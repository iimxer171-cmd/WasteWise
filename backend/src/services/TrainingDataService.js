// Saves the photo of every awarded scan into ml/dataset/collected/<item>/, so the scanner can be retrained on
// real photos from real use. The item label comes from the scan: chosen by the user ("confirmed", "manual")
// or by the AI when it was sure ("ai"). The method is in the file name, so the team can review AI-labelled ones.
// Turn off with SAVE_TRAINING_PHOTOS=false in backend/.env.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const COLLECTED_DIR =
  process.env.TRAINING_PHOTOS_DIR || join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "ml", "dataset", "collected");

export class TrainingDataService {
  constructor({ enabled = process.env.SAVE_TRAINING_PHOTOS !== "false", dir = COLLECTED_DIR } = {}) {
    this.enabled = enabled;
    this.dir = dir;
  }

  /** @returns the saved file path, or null if saving is off or failed (a failed save never breaks a scan). */
  save({ itemKey, method, scanId, imageDataUrl }) {
    if (!this.enabled) return null;
    const m = /^data:image\/jpe?g;base64,(.+)$/.exec(imageDataUrl ?? "");
    if (!m || !/^[a-z0-9-]+$/.test(itemKey)) return null;
    try {
      const file = join(this.dir, itemKey, `${new Date().toISOString().slice(0, 10)}_${method}_${scanId}.jpg`);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(m[1], "base64"));
      return file;
    } catch (err) {
      console.error("[training-data] could not save photo:", err.message);
      return null;
    }
  }
}
