/** Rewards module: GET /api/rewards, POST /api/redeem and GET /api/redemptions (both signed in) */
export class RewardController {
  constructor({ rewardService, walletService, rewardModel }) {
    this.rewardService = rewardService;
    this.walletService = walletService;
    this.rewardModel = rewardModel;
  }

  list = (_req, res) => {
    res.json(this.rewardModel.findAll());
  };

  /** My rewards: everything the signed-in user redeemed, with the codes. */
  mine = (req, res) => {
    res.json(this.rewardModel.listForUser(req.user.id));
  };

  redeem = (req, res) => {
    const receipt = this.rewardService.redeem(req.user.id, req.body?.rewardId);
    res.json({ receipt, state: this.walletService.getState(req.user.id) });
  };
}
