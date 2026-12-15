import { Database } from "../config/database.js";
import { keywordSearch } from "./keywordSearch.js";

/** Recyclable items the AI can detect and the points each is worth (table: catalog). */
export class CatalogModel {
  constructor(db = Database.getInstance()) {
    this.db = db;
  }

  /** Raw rows, highest points first. */
  findAll() {
    return this.db.prepare("SELECT * FROM catalog ORDER BY points DESC").all();
  }

  findByKey(itemKey) {
    return this.db.prepare("SELECT * FROM catalog WHERE item_key = ?").get(itemKey);
  }

  /** Items whose name or material matches the words in query. */
  search(query, limit = 5) {
    return keywordSearch(this.db, {
      table: "catalog",
      columns: ["label", "material"],
      select: "label, material, size, points",
      query,
      limit,
    });
  }

  /** Shape sent to the browser. */
  static toDto(row) {
    return {
      itemKey: row.item_key,
      label: row.label,
      material: row.material,
      size: row.size,
      lengthCm: row.length_cm,
      volumeMl: row.volume_ml,
      points: row.points,
    };
  }
}
