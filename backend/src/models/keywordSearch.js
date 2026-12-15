// Keyword search used by the catalog and help-article models.
// Splits the query into words, scores each row by how many words it contains, and returns the best first.
// Words are passed as parameters, never pasted into the SQL. Table and column names come from our own code.
export function keywordSearch(db, { table, columns, select, query, limit }) {
  const words = String(query ?? "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1)
    .slice(0, 6);
  if (!words.length) return [];
  const text = columns.map((c) => `lower(${c})`).join(" || ' ' || ");
  const score = words.map(() => `(${text} LIKE ?)`).join(" + ");
  return db
    .prepare(`SELECT ${select} FROM (SELECT *, ${score} AS score FROM ${table}) WHERE score > 0 ORDER BY score DESC LIMIT ${Number(limit)}`)
    .all(...words.map((w) => `%${w}%`));
}
