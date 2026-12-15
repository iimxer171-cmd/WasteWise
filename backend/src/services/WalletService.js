// A user's wallet: points balance, scan history and redeemed rewards, as one snapshot for the browser.
export class WalletService {
  constructor({ userModel, scanModel, rewardModel }) {
    this.userModel = userModel;
    this.scanModel = scanModel;
    this.rewardModel = rewardModel;
  }

  getState(userId) {
    return {
      points: this.userModel.findById(userId)?.points ?? 0,
      history: this.scanModel.findByUser(userId),
      redeemed: this.rewardModel.redeemedIds(userId),
    };
  }
}
