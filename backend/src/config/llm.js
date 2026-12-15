// Starts the offline AI model (llama.cpp's llama-server + a .gguf model file from runtime/) next to the website,
// and stops it when the website stops. Everything is optional: with no model files, the rule-based helper answers.
import { spawn } from "node:child_process";
import { existsSync, readdirSync, openSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RUNTIME_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../../../runtime");

// LLM_URL=off (or empty) in backend/.env turns the model off.
const raw = process.env.LLM_URL ?? "http://127.0.0.1:8081";
export const LLM_URL = /^(off|none|false|0)?$/i.test(raw.trim()) ? null : raw.trim();

// Model folders, first found wins:
//   runtime/llm-model-vl  Qwen3-VL 8B + its vision part (mmproj-*.gguf): answers chat AND looks at scan photos
//   runtime/llm-model     Qwen3 8B, text only (the earlier model, kept as a backup: delete llm-model-vl to use it)
const MODEL_DIRS = ["llm-model-vl", "llm-model"];
const ggufs = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".gguf")).sort() : []);

export function llmFiles() {
  const server = process.env.LLM_SERVER || join(RUNTIME_DIR, "llama", "llama-server.exe");
  let model = process.env.LLM_MODEL;
  if (!model) {
    for (const d of MODEL_DIRS) {
      const found = ggufs(join(RUNTIME_DIR, d)).filter((f) => !f.startsWith("mmproj"));
      if (found.length) {
        model = join(RUNTIME_DIR, d, found[0]);
        break;
      }
    }
  }
  // The vision part sits next to the model; without it the model reads text only and scans use the trained model alone.
  const mmproj = process.env.LLM_MMPROJ || (model ? ggufs(dirname(model)).filter((f) => f.startsWith("mmproj")).map((f) => join(dirname(model), f))[0] : undefined);
  return { server, model, mmproj, vision: !!mmproj && existsSync(mmproj), ok: existsSync(server) && !!model && existsSync(model) };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function healthy(url) {
  try {
    return (await fetch(`${url}/health`, { signal: AbortSignal.timeout(1500) })).ok;
  } catch {
    return false;
  }
}

/** One tiny answer right after loading, so the graphics card is set up before the first real question. */
async function warmUp(url) {
  try {
    await fetch(`${url}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(120_000),
      body: JSON.stringify({ messages: [{ role: "user", content: "Say OK." }], max_tokens: 4, chat_template_kwargs: { enable_thinking: false } }),
    });
  } catch {
    // Not fatal: the first question is just slower.
  }
}

/**
 * Starts llama-server unless one is already answering at LLM_URL. Resolves with a status message once the
 * model is loaded (or with why it isn't available). Never throws: the website runs either way.
 */
export async function startLlm({ log = console.log } = {}) {
  if (!LLM_URL) return "AI helper: rule-based (LLM_URL=off).";
  if (await healthy(LLM_URL)) return `AI helper: language model already running at ${LLM_URL}.`;
  if (/^(0|false|no)$/i.test(process.env.LLM_AUTOSTART ?? "")) return `AI helper: rule-based until a model answers at ${LLM_URL}.`;

  const files = llmFiles();
  if (!files.ok) return "AI helper: rule-based (no model in runtime/llm-model-vl or runtime/llm-model; see README).";

  const port = new URL(LLM_URL).port || "80";
  const logFile = join(RUNTIME_DIR, "llama.log");
  const out = openSync(logFile, "w");
  const child = spawn(
    files.server,
    [
      "-m", files.model,
      "--host", "127.0.0.1", "--port", port,
      "-c", process.env.LLM_CONTEXT || "6144", // the facts, up to 3 full help articles and a short conversation
      "-ctk", "q8_0", "-ctv", "q8_0", // store the conversation memory at 8 bits: half the graphics memory, same answers
      "-np", "1", // one conversation at a time keeps memory use low
      "--fit", "on", // put as much of the model on the graphics card as fits; the rest runs on the processor
      "--jinja", "--reasoning-budget", "0", // Qwen3: answer directly
      "--no-webui",
      ...(files.vision ? ["--mmproj", files.mmproj] : []), // lets the model look at scan photos
    ],
    { cwd: dirname(files.server), stdio: ["ignore", out, out], windowsHide: true },
  );
  let exited = null;
  child.on("exit", (code) => (exited = code ?? "signal"));
  const stop = () => {
    if (exited === null) child.kill();
  };
  process.on("exit", stop);
  for (const sig of ["SIGINT", "SIGTERM", "SIGBREAK", "SIGHUP"]) process.on(sig, stop); // SIGHUP: the window was closed

  log(`AI helper: loading ${files.model.split(/[\\/]/).pop()} (takes a few seconds)...`);
  for (let i = 0; i < 240; i++) {
    if (exited !== null) return `AI helper: the model could not start (see runtime/llama.log); using the rule-based helper.`;
    if (await healthy(LLM_URL)) {
      await warmUp(LLM_URL);
      return files.vision
        ? "AI helper: offline vision-language model ready (Qwen3-VL on this computer, no internet); it also checks scans."
        : "AI helper: offline language model ready (Qwen3 on this computer, no internet).";
    }
    await sleep(500);
  }
  return "AI helper: the model is still loading; the rule-based helper answers until it's ready.";
}
