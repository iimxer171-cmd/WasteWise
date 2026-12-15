// Builds the Express app. Kept apart from server.js so tests can create it without opening a port.
import express from "express";
import { MAX_BODY_SIZE } from "./config/constants.js";
import { createContainer } from "./container.js";
import { createRoutes } from "./routes/index.js";
import { authenticate } from "./middleware/auth.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { serveWebsite, securityHeaders } from "./middleware/website.js";

export function createApp(overrides) {
  const container = createContainer(overrides);
  const app = express();
  app.disable("x-powered-by");
  app.use(securityHeaders);
  app.use(express.json({ limit: MAX_BODY_SIZE }));
  app.use("/api", authenticate(container.authService), createRoutes(container));
  app.use("/api", notFound);
  app.use(serveWebsite()); // the built website, if frontend/dist exists
  app.use(errorHandler);
  return app;
}
