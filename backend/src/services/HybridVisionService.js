// Offline scanner with a second opinion: our trained material model + the vision-language model (Qwen3-VL).
//
// 1. The trained model (LocalVisionService) looks first, in about 0.2 s.
// 2. If it is at least 99% sure, its answer is used as it is.
// 3. Otherwise Qwen3-VL, the same model that answers the chat, looks at the photo too. It reads labels and brands,
//    so it knows a Fury or Pepsi bottle is plastic even when the bottle looks like glass. Its material goes first.
// 4. If the vision model is off, busy or fails, the trained model's answer is used: scanning always works.
//
// Measured on 277 test photos neither model trained on (ml/README.md): trained model 87.0%, vision model 92.4%,
// this combination 94.6%. As before, the user always confirms the exact item, and points come from the catalog.
import jpeg from "jpeg-js";
import { decideFromMaterialModel } from "./LocalVisionService.js";

export const SCANNER_SURE = 0.99; // the trained model alone decides at or above this
const VISION_SIZE = 512; // longest side of the photo sent to the vision model (more pixels = slower, not better)
const VISION_TIMEOUT_MS = 30_000;

// The prompt measured in the test above (one word, from this list).
export const VISION_PROMPT =
  "You are the scanner of a recycling app. Look at the main object in the photo and say what material it is made of.\n" +
  "Answer with exactly one word from this list:\n" +
  "cardboard (boxes, corrugated board)\n" +
  "glass (glass bottles and jars)\n" +
  "metal (drink cans, tin cans, foil, metal bottles)\n" +
  "paper (newspaper, magazines, office paper, paper bags)\n" +
  "plastic (plastic bottles, containers, cups, plastic bags)\n" +
  "trash (not recyclable: wrappers, food waste, tissues, mixed materials)\n" +
  "Read any brand or label: most soft-drink, water and energy-drink bottles with a plastic cap and a light, thin body are plastic (PET).";

/**
 * Combines the two models. Pure function, so it is easy to test.
 * @param {{probs:number[], classes:string[], itemMap:object}} trained   the trained model's answer
 * @param {{material:string, confidence:number} | null} vision         the vision model's answer (null: not available)
 * @param {Set<string>} valid                                           catalog item keys
 */
export function combineWithVision(trained, vision, valid) {
  const { probs, classes, itemMap } = trained;
  const scannerOnly = () => {
    const d = decideFromMaterialModel(probs, classes, valid, itemMap);
    return d && { ...d, checkedBy: "scanner" };
  };
  if (Math.max(...probs) >= SCANNER_SURE || !vision || !classes.includes(vision.material)) return scannerOnly();
  if (!(itemMap[vision.material] ?? []).length) return null; // the vision model says it isn't recyclable → full list

  // The vision model's material leads; the trained model's other likely materials and the look-alikes follow.
  const mixed = classes.map((c, i) => (c === vision.material ? 0.8 : 0) + 0.2 * probs[i]);
  const d = decideFromMaterialModel(mixed, classes, valid, itemMap);
  return d && { ...d, guess: vision.material, confidence: Math.round(vision.confidence * 100) / 100, checkedBy: "vision" };
}

/** Shrinks a decoded photo so its longest side is at most VISION_SIZE and encodes it as a JPEG data URL. */
export function visionJpeg(image) {
  const scale = Math.min(1, VISION_SIZE / Math.max(image.width, image.height));
  const w = Math.max(1, Math.round(image.width * scale));
  const h = Math.max(1, Math.round(image.height * scale));
  // Box average: each output pixel is the mean of the source pixels it covers (smooth, like a photo editor's resize).
  const src = image.data;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor((y * image.height) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * image.height) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * image.width) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * image.width) / w));
      let r = 0, g = 0, b = 0;
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * image.width + xx) * 4;
          r += src[i]; g += src[i + 1]; b += src[i + 2];
        }
      }
      const n = (y1 - y0) * (x1 - x0), o = (y * w + x) * 4;
      data[o] = r / n; data[o + 1] = g / n; data[o + 2] = b / n; data[o + 3] = 255;
    }
  }
  const out = jpeg.encode({ data, width: w, height: h }, 90);
  return "data:image/jpeg;base64," + Buffer.from(out.data).toString("base64");
}

export class HybridVisionService {
  /**
   * @param local    LocalVisionService (the trained model)
   * @param url      llama-server address (LLM_URL); null turns the vision check off
   * @param fetch    replaceable for tests
   */
  constructor({ local, url, fetch = globalThis.fetch, timeoutMs = VISION_TIMEOUT_MS }) {
    this.local = local;
    this.url = url;
    this.fetch = fetch;
    this.timeoutMs = timeoutMs;
  }

  /** Asks the vision model for the material. Returns { material, confidence } or null if it can't answer. */
  async askVision(image, classes) {
    if (!this.url) return null;
    try {
      const res = await this.fetch(`${this.url}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(this.timeoutMs),
        body: JSON.stringify({
          messages: [{ role: "user", content: [
            { type: "image_url", image_url: { url: visionJpeg(image) } },
            { type: "text", text: VISION_PROMPT },
          ] }],
          temperature: 0,
          max_tokens: 8,
          logprobs: true, // how sure it was of the first word = the confidence shown to the user
          chat_template_kwargs: { enable_thinking: false },
        }),
      });
      if (!res.ok) return null; // e.g. a text-only model that can't take photos
      const choice = (await res.json()).choices?.[0];
      const text = (choice?.message?.content ?? "").toLowerCase();
      const material = classes.find((c) => text.includes(c));
      if (!material) return null;
      const lp = choice.logprobs?.content?.[0]?.logprob;
      return { material, confidence: typeof lp === "number" ? Math.exp(lp) : 0.9 };
    } catch {
      return null; // off, busy for too long, or unreachable: the trained model's answer is used
    }
  }

  async detect(imageDataUrl, catalog) {
    const trained = await this.local.analyze(imageDataUrl);
    if (!trained) return this.local.detect(imageDataUrl, catalog); // not a material model: nothing to combine
    const valid = new Set(catalog.map((c) => c.item_key));
    const vision = Math.max(...trained.probs) >= SCANNER_SURE ? null : await this.askVision(trained.image, trained.classes);
    return combineWithVision(trained, vision, valid);
  }
}
