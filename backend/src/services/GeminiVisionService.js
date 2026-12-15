// Online scanner (AI_MODE=gemini): asks a Gemini vision model to match the photo to the catalog.
// Needs internet and GEMINI_API_KEY. The offline scanner is LocalVisionService.
import { AppError } from "../errors/AppError.js";
import { GeminiClient } from "./GeminiClient.js";

function parseDataUrl(dataUrl) {
  const m = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!m) throw new AppError("The image must be a base64 data URL (data:image/...;base64,...).", 400);
  return { mimeType: m[1], data: m[2] };
}

function buildPrompt(catalog) {
  const list = catalog.map((c) => `- ${c.item_key}: ${c.label} (material: ${c.material}, typical size: ${c.size})`).join("\n");
  return `Analyze this image. Decide whether it shows a RECYCLABLE waste item from the catalog below.

CATALOG:
${list}

RULES:
1. Identify the main object from its material, shape and branding.
2. If it is not in the catalog (a phone, a person, furniture, food, etc.), use "unknown" as itemKey.
3. Otherwise pick the closest itemKey.
4. Give your confidence from 0.0 to 1.0.
5. Estimate its length in cm and volume in ml (0 if volume does not apply).

Reply with JSON only:
{"itemKey": string, "confidence": number, "estimatedLengthCm": number, "estimatedVolumeMl": number, "briefReasoning": string}`;
}

/** Keeps a number only if it is finite and within range. */
const within = (v, fallback, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};

export class GeminiVisionService {
  /**
   * @param {string} imageDataUrl  data:image/...;base64,...
   * @param {object[]} catalog     rows from CatalogModel.findAll()
   * @returns {{itemKey, confidence, lengthCm, volumeMl} | null}  null when it isn't a catalog item
   */
  async detect(imageDataUrl, catalog) {
    const { mimeType, data } = parseDataUrl(imageDataUrl);
    const client = GeminiClient.fromEnv("Scanning");

    const response = await client.generate(
      {
        contents: [{ role: "user", parts: [{ text: buildPrompt(catalog) }, { inline_data: { mime_type: mimeType, data } }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
      },
      { retries: 2 },
    );

    const match = GeminiClient.textOf(response).match(/\{[\s\S]*\}/);
    if (!match) throw new AppError("The AI did not return a detection. Try another photo.", 502);
    let parsed;
    try {
      parsed = JSON.parse(match[0]);
    } catch {
      throw new AppError("Could not read the AI's answer. Try another photo.", 502);
    }

    const entry = catalog.find((c) => c.item_key === parsed.itemKey);
    if (!entry) return null; // "unknown" or anything outside the catalog

    return {
      itemKey: entry.item_key,
      confidence: within(parsed.confidence, 0.9, 0, 1),
      lengthCm: Math.round(within(parsed.estimatedLengthCm, entry.length_cm, 1, 200)),
      volumeMl: Math.round(within(parsed.estimatedVolumeMl, entry.volume_ml, 0, 10_000)),
    };
  }
}
