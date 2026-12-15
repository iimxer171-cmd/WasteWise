// Serves the built website (frontend/dist) from the same server as the API, so everything runs on one address.
// Build it with `npm run build` in frontend/ (start.bat uses the build that ships in the folder).
import express from "express";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const WEBSITE_DIR = process.env.WEBSITE_DIR || join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "frontend", "dist");

export function websiteAvailable() {
  return existsSync(join(WEBSITE_DIR, "index.html"));
}

/** Static files + "any other page → index.html" so links like /dashboard work when opened directly. */
export function serveWebsite() {
  const router = express.Router();
  if (!websiteAvailable()) return router;

  router.use(
    express.static(WEBSITE_DIR, {
      index: false,
      setHeaders(res, path) {
        // Built files have a content hash in their name, so they can be cached for good.
        if (/[\\/]assets[\\/]/.test(path)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      },
    }),
  );
  // Page addresses (no file extension) get the app; a missing file like /assets/x.js gets a real 404.
  router.get(/^(?!\/api(\/|$))(?!.*\.[a-z0-9]+$).*/i, (req, res, next) => {
    if (!req.accepts("html")) return next();
    res.setHeader("Cache-Control", "no-cache"); // always pick up a new build
    res.sendFile(join(WEBSITE_DIR, "index.html"));
  });
  return router;
}

/** Small set of safe browser defaults. */
export function securityHeaders(_req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
}
