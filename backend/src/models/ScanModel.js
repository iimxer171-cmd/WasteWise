import { Database } from "../config/database.js";

/** Every successful scan (table: scans). image_hash stops one photo earning twice. */
export class ScanModel {
  constructor(db = Database.getInstance()) {
    this.db = db;
  }

  findByUser(userId) {
    return this.db.prepare("SELECT * FROM scans WHERE user_id = ? ORDER BY created_at DESC").all(userId).map(ScanModel.toDto);
  }

  countByUser(userId) {
    return this.db.prepare("SELECT COUNT(*) AS n FROM scans WHERE user_id = ?").get(userId).n;
  }

  /** The earlier scan of this exact photo by this user, if any. */
  findByImageHash(userId, imageHash) {
    const row = this.db.prepare("SELECT * FROM scans WHERE user_id = ? AND image_hash = ?").get(userId, imageHash);
    return row ? ScanModel.toDto(row) : null;
  }

  create(userId, scan, imageHash) {
    this.db
      .prepare(
        `INSERT INTO scans (id, user_id, item_key, item_name, material, size, points, confidence, method, length_cm, volume_ml, image_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(scan.id, userId, scan.itemKey, scan.itemName, scan.material, scan.size, scan.points,
        scan.confidence, scan.method, scan.lengthCm, scan.volumeMl, imageHash, scan.timestamp);
  }

  /** Shape sent to the browser. */
  static toDto(r) {
    return {
      id: r.id,
      itemKey: r.item_key,
      itemName: r.item_name,
      material: r.material,
      size: r.size,
      points: r.points,
      confidence: r.confidence,
      method: r.method,
      lengthCm: r.length_cm ?? undefined,
      volumeMl: r.volume_ml ?? undefined,
      timestamp: r.created_at,
    };
  }
}
