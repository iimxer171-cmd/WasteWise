// URL → controller method. Every path here is served under /api.
// requireAuth marks the routes that need a signed-in user.
import { Router } from "express";
import { requireAuth, requireStaff } from "../middleware/auth.js";

export function createRoutes(c) {
  const router = Router();

  router.get("/health", c.walletController.health);
  router.get("/network", c.networkController.info);

  router.post("/auth/register", c.authController.register);
  router.post("/auth/login", c.authController.login);
  router.post("/auth/logout", c.authController.logout);
  router.get("/auth/me", c.authController.me);

  router.get("/state", requireAuth, c.walletController.getState);

  router.get("/catalog", c.scanController.catalog);
  router.post("/scan", requireAuth, c.scanController.scan);
  router.post("/scan/confirm", requireAuth, c.scanController.confirm);

  router.get("/rewards", c.rewardController.list);
  router.post("/redeem", requireAuth, c.rewardController.redeem);
  router.get("/redemptions", requireAuth, c.rewardController.mine);

  router.get("/leaderboard", c.leaderboardController.list);

  router.post("/contact", c.supportController.send);
  router.get("/tickets", requireAuth, c.supportController.mine);
  router.get("/tickets/unread", requireAuth, c.supportController.unread);
  router.get("/tickets/:ticketId", requireAuth, c.supportController.get);
  router.post("/tickets/:ticketId/replies", requireAuth, c.supportController.reply);
  router.post("/tickets/:ticketId/close", requireAuth, c.supportController.close);
  router.get("/support/tickets", requireStaff, c.supportController.inbox);

  router.get("/help", c.helpController.index);
  router.get("/help/:slug", c.helpController.article);

  router.post("/chat", c.chatController.ask);

  return router;
}
