import { AppError } from "../errors/AppError.js";
import { SESSION_COOKIE, SESSION_DAYS } from "../config/constants.js";

/** Reads one cookie from the request. */
export function readCookie(req, name) {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function setSessionCookie(res, token) {
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`);
}

export function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
}

/** Sets req.user to the signed-in user, or null. Runs on every request. */
export function authenticate(authService) {
  return (req, _res, next) => {
    req.sessionToken = readCookie(req, SESSION_COOKIE);
    req.user = authService.userForToken(req.sessionToken);
    next();
  };
}

/** Stops the request with 403 unless a support staff member is signed in. */
export function requireStaff(req, _res, next) {
  if (!req.user) throw new AppError("Please sign in first.", 401);
  if (req.user.role !== "staff") throw new AppError("Only support staff can open this.", 403);
  next();
}

/** Stops the request with 401 unless someone is signed in. */
export function requireAuth(req, _res, next) {
  if (!req.user) throw new AppError("Please sign in first.", 401);
  next();
}
