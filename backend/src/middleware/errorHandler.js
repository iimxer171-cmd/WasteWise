import { AppError } from "../errors/AppError.js";

/** Unknown /api path. */
export function notFound(_req, res) {
  res.status(404).json({ error: "Not found." });
}

/** Turns every thrown error into a JSON reply. Only AppError messages are shown to the user. */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "That photo is too large. Try a smaller one." });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid request body." });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server. Please try again." });
}
