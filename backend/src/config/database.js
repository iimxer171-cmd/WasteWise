// Singleton: the whole back end shares one SQLite connection.
// Uses Node's built-in SQLite driver (no native build step needed).
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const DATABASE_DIR = join(here, "..", "..", "..", "database");
// Tests point DATABASE_FILE at a throwaway file so they never touch your real data.
export const DATABASE_FILE = process.env.DATABASE_FILE || join(DATABASE_DIR, "wastewise.db");

// Bump when schema.sql changes; add the steps that upgrade an existing database to MIGRATIONS.
const SCHEMA_VERSION = 6;

// The Help Center articles (also loaded into a fresh database after seed.sql).
const helpArticlesSql = () => readFileSync(join(DATABASE_DIR, "help_articles.sql"), "utf8");

// Upgrades applied in place, so accounts and scans survive. Key = the version the steps lead to.
const MIGRATIONS = {
  3: [
    "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'",
    "ALTER TABLE contact_messages ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE SET NULL",
    "ALTER TABLE contact_messages ADD COLUMN status TEXT NOT NULL DEFAULT 'open'",
    "ALTER TABLE contact_messages ADD COLUMN updated_at INTEGER",
    `INSERT OR IGNORE INTO users (name, email, password_hash, city, points, role) VALUES ('WasteWise Support',
     'support@wastewise.local', 'scrypt$5mW6pVTI9Gd3q5H6XHzBZg==$/Ky5xpMN8U3UzLghjIqnm0kDxrq7Et33kvSavoXgMCIfEVZ4ytulVinVtW+rX9FEAZZTlMsVflwVmEyVhVXaJQ==',
     'Cairo, Egypt', 0, 'staff')`,
  ],
  4: [
    "ALTER TABLE help_articles ADD COLUMN slug TEXT",
    "ALTER TABLE help_articles ADD COLUMN category TEXT NOT NULL DEFAULT 'getting-started'",
    "ALTER TABLE help_articles ADD COLUMN position INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE help_articles ADD COLUMN body TEXT NOT NULL DEFAULT ''",
    helpArticlesSql, // replaces the 6 short FAQ answers with the full articles
  ],
  // Version 5: rewards can be redeemed more than once (SQLite can't drop a UNIQUE constraint, so the table is rebuilt).
  5: [
    `CREATE TABLE redemptions_v5 (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
       reward_id TEXT NOT NULL REFERENCES rewards(id),
       code TEXT NOT NULL, ticket_id TEXT NOT NULL, cost INTEGER NOT NULL, created_at INTEGER NOT NULL)`,
    "INSERT INTO redemptions_v5 (id, user_id, reward_id, code, ticket_id, cost, created_at) SELECT id, user_id, reward_id, code, ticket_id, cost, created_at FROM redemptions",
    "DROP TABLE redemptions",
    "ALTER TABLE redemptions_v5 RENAME TO redemptions",
    helpArticlesSql, // the articles now say rewards can be redeemed again
  ],
  // Version 6: the 500 ml water bottle also covers 600 ml bottles, the most common size in Egypt.
  6: [
    "UPDATE catalog SET label = 'Plastic Water Bottle (500ml / 600ml)' WHERE item_key = 'water-bottle-medium'",
    "UPDATE scans SET item_name = 'Plastic Water Bottle (500ml / 600ml)' WHERE item_key = 'water-bottle-medium'",
    helpArticlesSql,
  ],
};
const OLDEST_UPGRADABLE = 2;

export class Database {
  static #instance = null;

  /** Returns the one shared Database, creating it on first use. */
  static getInstance() {
    if (!Database.#instance) Database.#instance = new Database();
    return Database.#instance;
  }

  constructor() {
    if (Database.#instance) throw new Error("Use Database.getInstance()");
    mkdirSync(dirname(DATABASE_FILE), { recursive: true });
    this.connection = new DatabaseSync(DATABASE_FILE);
    // WAL + synchronous=NORMAL: fast, and still safe against corruption if the computer loses power.
    this.connection.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 3000;");

    const hasTables = this.connection.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'users'").get().n > 0;
    const version = this.connection.prepare("PRAGMA user_version").get().user_version;
    if (hasTables && version < OLDEST_UPGRADABLE) {
      // Too old to upgrade safely (before accounts existed): ask for a reset instead of guessing.
      this.connection.close();
      throw new Error(
        `The database at ${DATABASE_FILE} is from an older version of WasteWise.\n` +
          "Run `npm run reset-db` in the backend folder to rebuild it with the sample data, then start again.",
      );
    }
    if (hasTables && version < SCHEMA_VERSION) this.#upgrade(version);

    this.connection.exec(readFileSync(join(DATABASE_DIR, "schema.sql"), "utf8"));
    this.connection.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);

    const { n } = this.connection.prepare("SELECT COUNT(*) AS n FROM users").get();
    if (n === 0) {
      this.connection.exec(readFileSync(join(DATABASE_DIR, "seed.sql"), "utf8"));
      this.connection.exec(helpArticlesSql());
      console.log("[db] Seeded a fresh database at", DATABASE_FILE);
    }
  }

  /** Runs the upgrade steps from `from` to SCHEMA_VERSION in one transaction. */
  #upgrade(from) {
    this.connection.exec("BEGIN IMMEDIATE");
    try {
      for (let v = from + 1; v <= SCHEMA_VERSION; v++) {
        for (const step of MIGRATIONS[v] ?? []) this.connection.exec(typeof step === "function" ? step() : step);
        this.connection.exec(`PRAGMA user_version = ${v}`);
      }
      this.connection.exec("COMMIT");
      console.log(`[db] Upgraded the database from version ${from} to ${SCHEMA_VERSION}; accounts and scans were kept.`);
    } catch (err) {
      this.connection.exec("ROLLBACK");
      throw err;
    }
  }

  /** Shortcut for connection.prepare(sql). */
  prepare(sql) {
    return this.connection.prepare(sql);
  }

  /** Closes the connection (used by tests before deleting their temporary database). */
  close() {
    this.connection.close();
    Database.#instance = null;
  }

  /** Runs fn inside a transaction; rolls back if it throws. */
  transaction(fn) {
    this.connection.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      this.connection.exec("COMMIT");
      return result;
    } catch (err) {
      this.connection.exec("ROLLBACK");
      throw err;
    }
  }
}
