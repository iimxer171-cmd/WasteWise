// Adapter: the one place that talks to Google's Gemini API.
// The scanner and the AI helper both go through it, so the key, timeouts and error messages live here.
import { AppError } from "../errors/AppError.js";

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class GeminiClient {
  constructor({ apiKey, model }) {
    this.apiKey = apiKey;
    this.model = model;
  }

  /** Reads GEMINI_API_KEY and GEMINI_MODEL from backend/.env. */
  static fromEnv(featureName) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new AppError(`${featureName} needs an API key. Put it in backend/.env as GEMINI_API_KEY=... and restart the backend.`, 503);
    }
    return new GeminiClient({ apiKey, model: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash" });
  }

  static isConfigured() {
    return Boolean(process.env.GEMINI_API_KEY?.trim());
  }

  /**
   * Sends one generateContent request and returns the parsed JSON response.
   * Retries rate limits (429), server errors and network failures; other 4xx errors fail at once.
   */
  async generate(body, { retries = 0 } = {}) {
    let lastError;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await fetch(`${ENDPOINT}/${encodeURIComponent(this.model)}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(30_000),
        });
        if (res.ok) return await res.json();

        const detail = await res.text().catch(() => "");
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          throw new AppError(
            res.status === 400 && /API key/i.test(detail)
              ? "The API key in backend/.env was rejected. Check GEMINI_API_KEY."
              : res.status === 403
                ? "The API key does not have access to Gemini. Check GEMINI_API_KEY."
                : `The AI service refused the request (${res.status}).`,
            502,
          );
        }
        lastError = new Error(res.status === 429 ? "rate limited" : `AI service error ${res.status}`);
      } catch (err) {
        if (err instanceof AppError) throw err;
        lastError = err;
      }
      console.error(`[gemini] attempt ${attempt + 1} failed:`, lastError.message);
      if (attempt < retries) await sleep(1000 * 2 ** attempt);
    }
    throw new AppError(
      lastError?.message === "rate limited"
        ? "The AI service is busy. Try again in a minute."
        : "The AI service is unavailable right now. Try again shortly.",
      503,
    );
  }

  /** Joins the text parts of the first answer. */
  static textOf(response) {
    return (response?.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
  }
}
