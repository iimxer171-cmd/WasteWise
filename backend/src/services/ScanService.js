// Scanning rules: identify the item, award its points once per photo, and save the scan.
//
// The vision service (offline: trained model + vision-language model; online: Gemini) answers in one of three ways:
//   one item             → points are awarded at once            → status "awarded"
//   a few likely items   → the user picks the right one          → status "choose", then confirm()
//   nothing recognisable → the user may pick from the full list  → status "unrecognised", then confirm()
// Points always come from the catalog table, never from the AI.
import { createHash, randomUUID } from "node:crypto";
import { AppError } from "../errors/AppError.js";

const PENDING_MS = 10 * 60 * 1000; // a photo waiting for the user's choice expires after 10 minutes

export class ScanService {
  constructor({ db, catalogModel, scanModel, userModel, visionService, trainingDataService = null }) {
    this.db = db;
    this.catalogModel = catalogModel;
    this.scanModel = scanModel;
    this.userModel = userModel;
    this.visionService = visionService;
    this.trainingDataService = trainingDataService; // saves photos of awarded scans for retraining
    this.pending = new Map(); // scanId → { userId, imageHash, imageDataUrl, choices, confidence, method, expires }
  }

  async scan(userId, imageDataUrl) {
    const imageHash = createHash("sha256").update(imageDataUrl).digest("hex");

    // Same photo scanned before → show the earlier result, award nothing.
    const previous = this.scanModel.findByImageHash(userId, imageHash);
    if (previous) return { status: "already", detection: { ...previous, points: 0 } };

    const catalog = this.catalogModel.findAll();
    const found = await this.visionService.detect(imageDataUrl, catalog);

    if (found?.itemKey) {
      const entry = catalog.find((c) => c.item_key === found.itemKey);
      return this.#award(userId, imageHash, imageDataUrl, entry, { ...found, method: "ai" });
    }

    this.#dropExpired();
    const scanId = randomUUID();
    if (found?.choices?.length) {
      this.pending.set(scanId, { userId, imageHash, imageDataUrl, choices: found.choices, confidence: found.confidence, method: "confirmed", expires: Date.now() + PENDING_MS });
      return {
        status: "choose",
        scanId,
        guess: found.guess,
        confidence: found.confidence,
        checkedBy: found.checkedBy ?? "scanner", // "vision" when the vision-language model gave the material
        choices: found.choices.map((k) => ScanService.#choice(catalog.find((c) => c.item_key === k))),
      };
    }

    const all = catalog.map((c) => c.item_key);
    this.pending.set(scanId, { userId, imageHash, imageDataUrl, choices: all, confidence: 0, method: "manual", expires: Date.now() + PENDING_MS });
    return { status: "unrecognised", scanId, choices: catalog.map(ScanService.#choice) };
  }

  /** The user picked which item the photo shows. */
  confirm(userId, scanId, itemKey) {
    const p = typeof scanId === "string" ? this.pending.get(scanId) : undefined;
    if (!p || p.userId !== userId || p.expires < Date.now()) {
      throw new AppError("This scan has expired. Please scan the item again.", 410);
    }
    if (!p.choices.includes(itemKey)) throw new AppError("Pick one of the items shown.", 400);
    this.pending.delete(scanId);

    const previous = this.scanModel.findByImageHash(userId, p.imageHash);
    if (previous) return { status: "already", detection: { ...previous, points: 0 } };

    const entry = this.catalogModel.findByKey(itemKey);
    return this.#award(userId, p.imageHash, p.imageDataUrl, entry, {
      confidence: p.confidence,
      lengthCm: entry.length_cm,
      volumeMl: entry.volume_ml,
      method: p.method,
    });
  }

  #award(userId, imageHash, imageDataUrl, entry, { confidence, lengthCm, volumeMl, method }) {
    const scan = {
      id: randomUUID(),
      itemKey: entry.item_key,
      itemName: entry.label,
      material: entry.material,
      size: entry.size,
      points: entry.points,
      confidence,
      method,
      lengthCm,
      volumeMl,
      timestamp: Date.now(),
    };
    try {
      this.db.transaction(() => {
        this.scanModel.create(userId, scan, imageHash);
        this.userModel.addPoints(userId, scan.points);
      });
    } catch (err) {
      // Two identical uploads at the same moment: the unique index lets only one through.
      if (/UNIQUE/i.test(err.message)) {
        return { status: "already", detection: { ...this.scanModel.findByImageHash(userId, imageHash), points: 0 } };
      }
      throw err;
    }
    this.trainingDataService?.save({ itemKey: scan.itemKey, method, scanId: scan.id, imageDataUrl });
    return { status: "awarded", detection: scan };
  }

  #dropExpired() {
    const now = Date.now();
    for (const [id, p] of this.pending) if (p.expires < now) this.pending.delete(id);
  }

  static #choice(c) {
    return { itemKey: c.item_key, label: c.label, material: c.material, points: c.points };
  }
}
