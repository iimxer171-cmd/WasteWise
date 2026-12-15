// Offline scanner: runs an image model on this computer. No internet needed. Two models, picked at start-up:
//
// 1. Your trained model (backend/ai-models/wastewise_classifier), made by ml/train.py.
//    It was trained on our own 12 catalog items (+ "not_recyclable"), so it answers with an item directly.
//
// 2. Otherwise the generic MobileNet v2 (backend/ai-models/mobilenet_v2, 13 MB). It knows 1,000 everyday
//    objects (ImageNet), not our catalog, so what it sees ("water bottle", "beer bottle"...) is mapped to the
//    catalog items that could match.
//
// Either way: one clear item → points at once; a few likely items → the user picks; nothing → null.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as tf from "@tensorflow/tfjs";
import "@tensorflow/tfjs-backend-wasm";
import * as mobilenet from "@tensorflow-models/mobilenet";
import jpeg from "jpeg-js";
import { AppError } from "../errors/AppError.js";

const MODELS_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "ai-models");
const MODEL_DIR = join(MODELS_ROOT, "mobilenet_v2");
export const TRAINED_MODEL_DIR = process.env.SCANNER_MODEL_DIR || join(MODELS_ROOT, "wastewise_classifier");

// ImageNet class (as MobileNet names it) → catalog items it could be, most likely first.
const CLASS_TO_ITEMS = {
  "water bottle": ["water-bottle-medium", "water-bottle-large", "water-bottle-small", "metal-bottle"],
  "pop bottle, soda bottle": ["soda-bottle-2l", "water-bottle-large", "water-bottle-medium", "aluminum-can-small", "aluminum-can-large"],
  "water jug": ["water-bottle-large", "soda-bottle-2l", "plastic-container"],
  "pill bottle": ["plastic-container", "water-bottle-small"],
  "beer bottle": ["glass-bottle", "aluminum-can-small", "aluminum-can-large"],
  "wine bottle": ["glass-bottle"],
  "whiskey jug": ["glass-bottle"],
  "beer glass": ["glass-bottle", "aluminum-can-small"],
  "milk can": ["tin-can", "aluminum-can-large", "aluminum-can-small"],
  "can opener, tin opener": ["tin-can", "aluminum-can-small", "aluminum-can-large"],
  "bucket, pail": ["tin-can", "plastic-container"],
  "ashcan, trash can, garbage can, wastebin, ash bin, ash-bin, ashbin, dustbin, trash barrel, trash bin": ["tin-can", "aluminum-can-large"],
  "plastic bag": ["plastic-bag"],
  "mailbag, postbag": ["plastic-bag", "paper"],
  "carton": ["paper", "plastic-container"],
  "envelope": ["paper"],
  "packet": ["paper", "plastic-bag"],
  "paper towel": ["paper"],
  "toilet tissue, toilet paper, bathroom tissue": ["paper"],
  "comic book": ["paper"],
  "book jacket, dust cover, dust jacket, dust wrapper": ["paper"],
  "tray": ["plastic-container"],
  "cup": ["plastic-container", "aluminum-can-small"],
  "measuring cup": ["plastic-container"],
  "pitcher, ewer": ["plastic-container", "water-bottle-large"],
};

const AUTO_ACCEPT = 0.55; // one clear match at or above this confidence is awarded without asking
const MIN_PROBABILITY = 0.05; // guesses below this are noise and ignored
const MAX_CHOICES = 4;

// Thresholds for the trained model.
const TRAINED_AUTO_ACCEPT = 0.85; // top item at least this sure → award without asking
const TRAINED_MIN_CHOICE = 0.08;  // items below this aren't offered as choices
const NOT_RECYCLABLE = "not_recyclable";

/**
 * Centres the photo on a square canvas filled with the average colour of its edges (same as training's
 * pad_to_square). Squashing a tall photo into a square would distort the object, and the model would see the
 * photo's proportions instead of the object's real shape.
 */
export function padToSquare(img) {
  return tf.tidy(() => {
    const [h, w] = img.shape;
    if (h === w) return img.clone();
    const edges = tf.concat([img.slice([0, 0, 0], [1, w, 3]).reshape([w, 3]), img.slice([h - 1, 0, 0], [1, w, 3]).reshape([w, 3]),
      img.slice([0, 0, 0], [h, 1, 3]).reshape([h, 3]), img.slice([0, w - 1, 0], [h, 1, 3]).reshape([h, 3])]);
    const colour = edges.mean(0).round(); // [3]
    const fill = (rows, cols) => tf.ones([rows, cols, 1]).mul(colour);
    if (h > w) {
      const left = Math.floor((h - w) / 2);
      return tf.concat([fill(h, left), img, fill(h, h - w - left)], 1);
    }
    const top = Math.floor((w - h) / 2);
    return tf.concat([fill(top, w), img, fill(w - h - top, w)], 0);
  });
}

/**
 * Shrinks a photo to size×size the way training did. Training resizes with Pillow, which smooths (anti-aliases)
 * while shrinking; a plain bilinear resize skips that and turns fine detail into noise, so the model saw a
 * different picture. Averaging blocks of pixels first, then a bilinear resize, matches Pillow closely.
 */
export function toModelInput(pixels, size) {
  return tf.tidy(() => {
    let x = padToSquare(pixels.toFloat());
    const [h, w] = x.shape;
    const kh = Math.max(1, Math.floor(h / size));
    const kw = Math.max(1, Math.floor(w / size));
    if (kh > 1 || kw > 1) x = tf.avgPool(x.expandDims(0), [kh, kw], [kh, kw], "valid").squeeze([0]);
    return tf.image.resizeBilinear(x, [size, size], false, true).expandDims(0);
  });
}

/** Reads a TensorFlow.js model (model.json + weight files) from a folder into memory. */
function readModelFiles(dir) {
  const json = JSON.parse(readFileSync(join(dir, "model.json"), "utf8"));
  const weightSpecs = json.weightsManifest.flatMap((g) => g.weights);
  const all = Buffer.concat(json.weightsManifest.flatMap((g) => g.paths).map((p) => readFileSync(join(dir, p))));
  return { json, weightSpecs, weightData: all.buffer.slice(all.byteOffset, all.byteOffset + all.byteLength) };
}

/**
 * Turns the trained model's probabilities into a scan decision. Pure function, so it is easy to test.
 * @param {number[]} probs      one probability per class
 * @param {string[]} classes    class names in model order (labels.json)
 * @param {Set<string>} valid   catalog item keys
 */
export function decideFromTrainedModel(probs, classes, valid, itemMap = null) {
  if (itemMap) return decideFromMaterialModel(probs, classes, valid, itemMap);
  const ranked = classes.map((c, i) => ({ c, p: probs[i] })).sort((a, b) => b.p - a.p);
  const top = ranked[0];
  const confidence = Math.round(top.p * 100) / 100;
  if (top.c === NOT_RECYCLABLE && top.p >= 0.6) return null;
  if (top.c !== NOT_RECYCLABLE && valid.has(top.c) && top.p >= TRAINED_AUTO_ACCEPT) return { itemKey: top.c, confidence };
  const choices = ranked.filter((r) => r.c !== NOT_RECYCLABLE && valid.has(r.c) && r.p >= TRAINED_MIN_CHOICE).slice(0, MAX_CHOICES);
  if (!choices.length) return null;
  return { choices: choices.map((r) => r.c), guess: choices[0].c.replace(/-/g, " "), confidence: Math.round(choices[0].p * 100) / 100 };
}

// Materials that the model mixes up most (test-set confusion matrix + real photos: a clear plastic bottle was read
// as 88% glass). When one is the top guess, the other's items are always offered too.
const LOOK_ALIKES = { glass: ["plastic"], plastic: ["glass"], metal: ["glass", "plastic"] };
const MATERIAL_MIN_CHOICE = 0.03; // materials below this aren't offered (unless a look-alike of the top guess)
const MATERIAL_MAX_CHOICES = 12; // every catalog item fits

/**
 * For a material-level model (e.g. trained on TrashNet): labels.json has an itemMap saying which catalog items
 * each class can be. [] means not recyclable.
 *
 * This model only learned from photos on a plain background and can be confidently wrong on real photos, so it
 * never awards points by itself: it always suggests, best guess first, and the user taps the exact item.
 * Those confirmations are saved as correctly-labelled training photos, so retraining fixes the mistakes.
 */
export function decideFromMaterialModel(probs, classes, valid, itemMap) {
  const ranked = classes.map((c, i) => ({ c, p: probs[i], items: (itemMap[c] ?? []).filter((k) => valid.has(k)) })).sort((a, b) => b.p - a.p);

  const notRecyclable = ranked.filter((r) => !(itemMap[r.c] ?? []).length).reduce((s, r) => s + r.p, 0);
  if (notRecyclable >= 0.6) return null;

  const top = ranked.find((r) => r.items.length);
  if (!top) return null;
  const choices = [];
  const add = (keys) => keys.forEach((k) => valid.has(k) && !choices.includes(k) && choices.push(k));
  // Likely materials first, most likely first; then the top guess's look-alikes if they aren't listed yet.
  for (const r of ranked) if (r.p >= MATERIAL_MIN_CHOICE) add(r.items);
  for (const m of LOOK_ALIKES[top.c] ?? []) add(itemMap[m] ?? []);
  return { choices: choices.slice(0, MATERIAL_MAX_CHOICES), guess: top.c, confidence: Math.round(top.p * 100) / 100 };
}

export class LocalVisionService {
  static #modelPromise = null;

  /** Which model the scanner uses: "trained" if ml/train.py has exported one, otherwise "mobilenet". */
  static modelKind() {
    return existsSync(join(TRAINED_MODEL_DIR, "model.json")) && existsSync(join(TRAINED_MODEL_DIR, "labels.json")) ? "trained" : "mobilenet";
  }

  /** Loads the model from disk once and reuses it. Restart the backend after training a new one. */
  static loadModel() {
    LocalVisionService.#modelPromise ??= (async () => {
      // WebAssembly is several times faster than plain JavaScript; fall back to plain if it can't start.
      try {
        await tf.setBackend("wasm");
      } catch {
        await tf.setBackend("cpu");
      }
      await tf.ready();

      if (LocalVisionService.modelKind() === "trained") {
        const { json, weightSpecs, weightData } = readModelFiles(TRAINED_MODEL_DIR);
        const labels = JSON.parse(readFileSync(join(TRAINED_MODEL_DIR, "labels.json"), "utf8"));
        const model = await tf.loadLayersModel(tf.io.fromMemory({ modelTopology: json.modelTopology, weightSpecs, weightData }));
        const size = labels.imageSize ?? 224;
        // Warm-up: the first prediction prepares the WebAssembly kernels, so do it now instead of on the first scan.
        tf.tidy(() => model.predict(tf.zeros([1, size, size, 3])).dataSync());
        return { kind: "trained", model, classes: labels.classes, size, info: labels };
      }
      const { json, weightSpecs, weightData } = readModelFiles(MODEL_DIR);
      const model = await mobilenet.load({ version: 2, alpha: 1.0, modelUrl: tf.io.fromMemory({ ...json, weightSpecs, weightData }), inputRange: [0, 1] });
      return { kind: "mobilenet", model };
    })().catch((err) => {
      LocalVisionService.#modelPromise = null;
      throw err;
    });
    return LocalVisionService.#modelPromise;
  }

  /** Decodes a JPEG data URL into { width, height, data (RGBA) }; a clear error if it isn't one. */
  static decodeJpeg(imageDataUrl) {
    const m = /^data:image\/jpe?g;base64,(.+)$/.exec(imageDataUrl);
    if (!m) throw new AppError("The offline scanner needs a JPEG photo.", 400);
    try {
      return jpeg.decode(Buffer.from(m[1], "base64"), { useTArray: true, maxMemoryUsageInMB: 256 });
    } catch {
      throw new AppError("That photo couldn't be read. Try taking it again.", 400);
    }
  }

  /**
   * The trained material model's raw answer, for HybridVisionService: { probs, classes, itemMap, image }.
   * null when the scanner isn't a material model (the generic MobileNet, or an item-level model).
   */
  async analyze(imageDataUrl) {
    const image = LocalVisionService.decodeJpeg(imageDataUrl);
    const loaded = await LocalVisionService.loadModel();
    if (loaded.kind !== "trained" || !loaded.info.itemMap) return null;
    const probs = tf.tidy(() => {
      const pixels = tf.tensor3d(image.data, [image.height, image.width, 4], "int32").slice([0, 0, 0], [-1, -1, 3]);
      return loaded.model.predict(toModelInput(pixels, loaded.size)).dataSync();
    });
    return { probs: Array.from(probs), classes: loaded.classes, itemMap: loaded.info.itemMap, image };
  }

  /**
   * @returns {{ itemKey, confidence, lengthCm, volumeMl } | { choices: string[], guess: string, confidence: number } | null}
   *   one item → award; choices → ask the user; null → not a recyclable it knows.
   */
  async detect(imageDataUrl, catalog) {
    const image = LocalVisionService.decodeJpeg(imageDataUrl);
    const loaded = await LocalVisionService.loadModel();
    const pixels = tf.tidy(() => tf.tensor3d(image.data, [image.height, image.width, 4], "int32").slice([0, 0, 0], [-1, -1, 3]));

    if (loaded.kind === "trained") {
      let probs;
      try {
        probs = tf.tidy(() => loaded.model.predict(toModelInput(pixels, loaded.size)).dataSync());
      } finally {
        pixels.dispose();
      }
      const decision = decideFromTrainedModel(Array.from(probs), loaded.classes, new Set(catalog.map((c) => c.item_key)), loaded.info.itemMap ?? null);
      if (decision?.itemKey) {
        const entry = catalog.find((c) => c.item_key === decision.itemKey);
        return { ...decision, lengthCm: entry.length_cm, volumeMl: entry.volume_ml };
      }
      return decision;
    }

    let top;
    try {
      top = await loaded.model.classify(pixels, 5);
    } finally {
      pixels.dispose();
    }

    // Add up how likely each catalog item is across the top 5 guesses.
    const scores = new Map();
    let bestClass = null;
    for (const p of top) {
      const items = CLASS_TO_ITEMS[p.className];
      if (!items || p.probability < MIN_PROBABILITY) continue;
      bestClass ??= p;
      items.forEach((key, i) => scores.set(key, (scores.get(key) ?? 0) + p.probability / (i + 1)));
    }
    if (!bestClass) return null;

    const valid = new Set(catalog.map((c) => c.item_key));
    const ranked = [...scores.entries()].filter(([k]) => valid.has(k)).sort((a, b) => b[1] - a[1]).map(([k]) => k);
    const guess = bestClass.className.split(",")[0];
    const confidence = Math.round(bestClass.probability * 100) / 100;

    const onlyOne = CLASS_TO_ITEMS[bestClass.className].length === 1;
    if (onlyOne && bestClass.probability >= AUTO_ACCEPT) {
      const entry = catalog.find((c) => c.item_key === ranked[0]);
      return { itemKey: entry.item_key, confidence, lengthCm: entry.length_cm, volumeMl: entry.volume_ml };
    }
    return { choices: ranked.slice(0, MAX_CHOICES), guess, confidence };
  }
}
