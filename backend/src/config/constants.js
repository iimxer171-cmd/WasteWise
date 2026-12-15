// Largest request body accepted (photos arrive as base64 text).
export const MAX_BODY_SIZE = "12mb";

// Sign-in sessions: the browser keeps a random token in an HttpOnly cookie.
export const SESSION_COOKIE = "ww_session";
export const SESSION_DAYS = 7;

// "offline" (default): MobileNet scanner + built-in helper, no internet needed.
// "gemini": Google Gemini for both, needs internet and GEMINI_API_KEY.
export const AI_MODE = (process.env.AI_MODE || "offline").trim().toLowerCase() === "gemini" ? "gemini" : "offline";
