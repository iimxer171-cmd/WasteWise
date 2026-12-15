// Shared test setup: a throwaway database, a running app, and a small HTTP client that keeps cookies.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Call before importing anything from src/. */
export function useTempDatabase(name) {
  const dir = mkdtempSync(join(tmpdir(), `wastewise-${name}-`));
  process.env.DATABASE_FILE = join(dir, "test.db");
  process.env.TRAINING_PHOTOS_DIR = join(dir, "collected"); // never write test photos into ml/dataset
  process.env.GEMINI_API_KEY = "";
  process.env.LLM_URL = "off"; // tests use the rule-based helper, so answers are exact
  return dir;
}

export async function startApp(createApp, overrides) {
  const server = createApp(overrides).listen(0, "127.0.0.1"); // this computer only (no firewall prompt)
  await new Promise((r) => server.once("listening", r));
  return { server, base: `http://localhost:${server.address().port}/api` };
}

/** A browser-like client: remembers the session cookie between calls. */
export function client(base) {
  let cookie = "";
  const call = async (method, path, data) => {
    const res = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", ...(cookie && { Cookie: cookie }) },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0].endsWith("=") ? "" : set.split(";")[0];
    return { status: res.status, body: await res.json(), setCookie: set };
  };
  return {
    get: (p) => call("GET", p),
    post: (p, d = {}) => call("POST", p, d),
    get cookie() { return cookie; },
  };
}

export function cleanup(dir, Database) {
  Database.getInstance().close();
  rmSync(dir, { recursive: true, force: true });
}
