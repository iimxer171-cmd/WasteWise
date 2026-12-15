// Redeeming rules: only with enough points, all in one transaction. A reward can be redeemed again later.
import { randomUUID, randomInt } from "node:crypto";
import { AppError } from "../errors/AppError.js";

export class RewardService {
  constructor({ db, rewardModel, userModel }) {
    this.db = db;
    this.rewardModel = rewardModel;
    this.userModel = userModel;
  }

  /** @returns the receipt shown to the user (code, ticket, message preview). */
  redeem(userId, rewardId) {
    const reward = typeof rewardId === "string" ? this.rewardModel.findById(rewardId) : undefined;
    if (!reward) throw new AppError("Unknown reward.", 404);

    return this.db.transaction(() => {
      const { points } = this.userModel.findById(userId);
      if (points < reward.cost) throw new AppError("Not enough points for this reward.", 400);

      const code = "WW-" + randomUUID().slice(0, 6).toUpperCase();
      const ticketId = `WW-RWD-${randomInt(100000, 1000000)}`;
      this.userModel.deductPoints(userId, reward.cost);
      this.rewardModel.recordRedemption({ userId, rewardId: reward.id, code, ticketId, cost: reward.cost });

      console.info(`[email] reward ${reward.name}: code ${code}, ticket ${ticketId}`);
      return {
        ticketId,
        code,
        subject: `Your reward is ready — ${reward.name} | WasteWise`,
        sentAt: new Date().toISOString(),
        preview: `Your ${reward.name} from ${reward.partner} is confirmed. Code: ${code}. Points used: ${reward.cost}. Remaining: ${points - reward.cost}.`,
      };
    });
  }
}
