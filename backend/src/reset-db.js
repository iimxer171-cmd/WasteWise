// Deletes the database so the next start re-creates it from schema.sql + seed.sql.
import { rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "database");
for (const f of ["wastewise.db", "wastewise.db-wal", "wastewise.db-shm"]) {
  rmSync(join(dir, f), { force: true });
}
console.log("Database removed. It will be re-created with starting data on the next `npm start`.");
