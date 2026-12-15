/** Leaderboard module: GET /api/leaderboard (marks you if signed in) */
export class LeaderboardController {
  constructor({ userModel }) {
    this.userModel = userModel;
  }

  list = (req, res) => {
    res.json(this.userModel.leaderboard(req.user?.id ?? null));
  };
}
