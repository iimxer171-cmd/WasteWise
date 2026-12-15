// Accounts: sign up, sign in, sign out, and who owns a session token.
// Passwords are hashed with scrypt and a random salt; sessions are random tokens stored only as SHA-256 hashes.
import { scrypt, randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { AppError } from "../errors/AppError.js";
import { SESSION_DAYS } from "../config/constants.js";
import { UserModel } from "../models/UserModel.js";

const scryptAsync = promisify(scrypt);
const SCRYPT = { N: 16384, r: 8, p: 1 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_FAILED_LOGINS = 10; // per email per 15 minutes
const LOCK_WINDOW_MS = 15 * 60 * 1000;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64, SCRYPT);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export async function verifyPassword(password, stored) {
  const [kind, saltB64, hashB64] = String(stored ?? "").split("$");
  if (kind !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await scryptAsync(password, Buffer.from(saltB64, "base64"), expected.length, SCRYPT);
  return timingSafeEqual(actual, expected);
}

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

export class AuthService {
  constructor({ userModel, sessionModel }) {
    this.userModel = userModel;
    this.sessionModel = sessionModel;
    this.failedLogins = new Map(); // email → { count, since }
  }

  /** @returns {{ user, token }} */
  async register({ name, email, password, city }) {
    name = typeof name === "string" ? name.trim() : "";
    email = typeof email === "string" ? email.trim().toLowerCase() : "";
    city = typeof city === "string" && city.trim() ? city.trim().slice(0, 60) : "Cairo, Egypt";
    if (name.length < 2 || name.length > 50) throw new AppError("Enter your name (2 to 50 characters).", 400);
    if (!EMAIL.test(email) || email.length > 255) throw new AppError("Enter a valid email address.", 400);
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      throw new AppError("Choose a password of at least 8 characters.", 400);
    }
    if (this.userModel.emailExists(email)) throw new AppError("An account with this email already exists. Sign in instead.", 409);

    const id = this.userModel.create({ name, email, passwordHash: await hashPassword(password), city });
    return { user: UserModel.toDto(this.userModel.findById(id)), token: this.#startSession(id) };
  }

  /** @returns {{ user, token }} */
  async login({ email, password }) {
    email = typeof email === "string" ? email.trim().toLowerCase() : "";
    const attempts = this.failedLogins.get(email);
    if (attempts && Date.now() - attempts.since < LOCK_WINDOW_MS && attempts.count >= MAX_FAILED_LOGINS) {
      throw new AppError("Too many wrong passwords. Wait 15 minutes and try again.", 429);
    }

    const row = email ? this.userModel.findByEmailWithPassword(email) : undefined;
    const ok = row?.password_hash && typeof password === "string" && (await verifyPassword(password, row.password_hash));
    if (!ok) {
      const fresh = !attempts || Date.now() - attempts.since >= LOCK_WINDOW_MS;
      this.failedLogins.set(email, fresh ? { count: 1, since: Date.now() } : { ...attempts, count: attempts.count + 1 });
      throw new AppError("Wrong email or password.", 401);
    }
    this.failedLogins.delete(email);
    return { user: UserModel.toDto(this.userModel.findById(row.id)), token: this.#startSession(row.id) };
  }

  logout(token) {
    if (token) this.sessionModel.delete(hashToken(token));
  }

  /** The signed-in user for a token, or null. */
  userForToken(token) {
    if (!token) return null;
    const userId = this.sessionModel.findUserId(hashToken(token));
    return userId ? UserModel.toDto(this.userModel.findById(userId)) : null;
  }

  #startSession(userId) {
    this.sessionModel.deleteExpired();
    const token = randomBytes(32).toString("base64url");
    this.sessionModel.create(hashToken(token), userId, Date.now() + SESSION_DAYS * 86_400_000);
    return token;
  }
}
