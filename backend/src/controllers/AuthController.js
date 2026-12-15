import { setSessionCookie, clearSessionCookie } from "../middleware/auth.js";

/** Accounts module: POST /api/auth/register, /login, /logout, GET /api/auth/me */
export class AuthController {
  constructor({ authService }) {
    this.authService = authService;
  }

  register = async (req, res) => {
    const { user, token } = await this.authService.register(req.body ?? {});
    setSessionCookie(res, token);
    res.status(201).json({ user });
  };

  login = async (req, res) => {
    const { user, token } = await this.authService.login(req.body ?? {});
    setSessionCookie(res, token);
    res.json({ user });
  };

  logout = (req, res) => {
    this.authService.logout(req.sessionToken);
    clearSessionCookie(res);
    res.json({ ok: true });
  };

  me = (req, res) => {
    res.json({ user: req.user });
  };
}
