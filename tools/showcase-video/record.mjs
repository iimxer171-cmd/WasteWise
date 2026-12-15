// Records a scripted walkthrough of the WasteWise demo site (http://127.0.0.1:4100) in headless Edge via the
// DevTools protocol. Saves screencast frames + timestamps + "speed up" segments to OUT for encode.mjs.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const OUT = process.argv[2];
const SITE = "http://127.0.0.1:4100";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const FURY = "C:/Users/pc/Desktop/WasteWise/ml/dataset/collected/water-bottle-medium/2026-12-11_confirmed_570412a3-f56c-4667-8e44-61a9ff9f6e01.jpg";
const W = 1280, H = 720, PORT = 9333;
const readme = readFileSync("C:/Users/pc/Desktop/WasteWise/README.md", "utf8");
const EMAIL = "demo@wastewise.local";
const PASSWORD = new RegExp("`" + EMAIL.replace(/\./g, "\\.") + "`[^`]*`([^`]+)`").exec(readme)[1];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "frames"), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- start Edge and connect
const profile = join(OUT, "..", "edge-profile-" + Date.now());
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  "--hide-scrollbars", "--force-device-scale-factor=1", "--no-first-run", "--mute-audio", "about:blank"], { stdio: "ignore" });
let targets;
for (let i = 0; i < 50; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (targets.some((t) => t.type === "page")) break; } catch {}
  await sleep(200);
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let nextId = 1;
const pending = new Map(), listeners = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); }
  else if (m.method) listeners.forEach((f) => f(m));
});
const cdp = (method, params = {}) => new Promise((resolve, reject) => { const id = nextId++; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => (await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;

// ---- frames
const frames = [];
let frameNo = 0;
listeners.push((m) => {
  if (m.method !== "Page.screencastFrame") return;
  const name = String(frameNo++).padStart(5, "0") + ".jpg";
  writeFileSync(join(OUT, "frames", name), Buffer.from(m.params.data, "base64"));
  frames.push({ name, t: m.params.metadata.timestamp });
  cdp("Page.screencastFrameAck", { sessionId: m.params.sessionId });
});
let chooser = null;
listeners.push((m) => { if (m.method === "Page.fileChooserOpened") chooser = m.params; });
const marks = []; // scene starts and key moments, for the editor
const mark = (name) => marks.push({ name, t: Date.now() / 1000 });
const segments = []; // parts of real time to speed up: { from, to, seconds }
const now = () => Date.now() / 1000;

// Overlay: a pointer that glides to what is clicked, and a caption bar. Injected into every page load.
const OVERLAY = `
(() => {
  const add = () => {
    if (document.getElementById("__cur")) return;
    const s = document.createElement("style");
    s.textContent = \`#__cur{position:fixed;left:640px;top:420px;width:26px;height:26px;z-index:2147483647;pointer-events:none;
      transition:left .7s cubic-bezier(.4,.1,.2,1),top .7s cubic-bezier(.4,.1,.2,1),transform .15s;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))}
      #__cur.down{transform:scale(.8)}
      #__cap{position:fixed;left:50%;bottom:34px;transform:translate(-50%,12px);opacity:0;z-index:2147483646;pointer-events:none;
      padding:12px 22px;border-radius:999px;background:rgba(6,20,14,.82);border:1px solid rgba(74,222,128,.45);color:#eafff2;
      font:600 20px 'Bricolage Grotesque Variable','Manrope Variable',sans-serif;letter-spacing:.2px;box-shadow:0 8px 30px rgba(0,0,0,.45),0 0 24px rgba(34,197,94,.25);
      transition:opacity .45s, transform .45s;white-space:nowrap}
      #__cap.on{opacity:1;transform:translate(-50%,0)}\`;
    document.head.appendChild(s);
    const c = document.createElement("div"); c.id = "__cur";
    c.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l16 9-7 2-3 7z" fill="#fff" stroke="#0b2b1c" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(c);
    const cap = document.createElement("div"); cap.id = "__cap"; document.body.appendChild(cap);
  };
  window.__cur = (x, y) => { add(); const c = document.getElementById("__cur"); c.style.left = x + "px"; c.style.top = y + "px"; };
  window.__press = (on) => { add(); document.getElementById("__cur").classList.toggle("down", on); };
  window.__cap = (t) => { add(); const c = document.getElementById("__cap");
    if (!t) { c.classList.remove("on"); return; }
    c.classList.remove("on"); setTimeout(() => { c.textContent = t; c.classList.add("on"); }, c.textContent ? 300 : 0); };
  window.__find = (sel, text, within) => {
    const root = within ? [...document.querySelectorAll(within)].find((e) => e.offsetParent) : document;
    const els = [...(root || document).querySelectorAll(sel)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === "fixed");
    return text ? els.find((e) => (e.innerText || e.value || e.getAttribute("aria-label") || "").trim().includes(text)) : els[0];
  };
  if (document.readyState !== "loading") add(); else document.addEventListener("DOMContentLoaded", add);
})();`;

let cur = { x: 640, y: 420 };
async function caption(text) { await ev(`window.__cap(${JSON.stringify(text)})`); }
async function waitFor(expr, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await ev(expr)) return true; await sleep(150); }
  console.log("  (timed out waiting for", expr.slice(0, 80) + ")");
  return false;
}
/** Scrolls the element into view, glides the pointer to it, and clicks it with real mouse events. */
async function click(sel, text = "", within = "") {
  const args = [sel, text, within].map((a) => JSON.stringify(a)).join(",");
  await waitFor(`!!window.__find(${args})`, 15000);
  await ev(`(() => { const e = window.__find(${args}); const r = e.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight - 90) e.scrollIntoView({ behavior: "smooth", block: "center" }); })()`);
  await sleep(500);
  const r = await ev(`(() => { const r = window.__find(${args}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await ev(`window.__cur(${r.x}, ${r.y})`);
  for (let i = 1; i <= 8; i++) {
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: cur.x + ((r.x - cur.x) * i) / 8, y: cur.y + ((r.y - cur.y) * i) / 8 });
    await sleep(80);
  }
  cur = r;
  await sleep(150);
  await ev("window.__press(true)");
  await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x, y: r.y, button: "left", clickCount: 1 });
  await sleep(90);
  await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x, y: r.y, button: "left", clickCount: 1 });
  await ev("window.__press(false)");
  await sleep(250);
}
async function type(text, delay = 45) {
  for (const ch of text) { await cdp("Input.insertText", { text: ch }); await sleep(delay); }
}
async function scrollTo(y, wait = 1600) {
  await ev(`window.scrollTo({ top: ${y}, behavior: "smooth" })`);
  await sleep(wait);
}
/** Runs fn and speeds that stretch of time up to `seconds` in the video (for AI waits). */
async function fast(seconds, fn) {
  const from = now();
  await fn();
  const to = now();
  if (to - from > seconds) segments.push({ from, to, seconds }); // only ever speeds up
}

// ---- set up the page
await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("DOM.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await cdp("Page.addScriptToEvaluateOnNewDocument", { source: OVERLAY });
await cdp("Page.setInterceptFileChooserDialog", { enabled: true });
await cdp("Page.navigate", { url: SITE + "/" });
await waitFor(`document.readyState === "complete" && !!document.querySelector("h1")`);
await sleep(1500); // fonts and first paint
await cdp("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
const t0 = now();

// ---- 1. Home
console.log("scene: home"); mark("home");
await cdp("Page.reload"); // replay the hero animations on camera
await waitFor(`!!document.querySelector("h1")`);
await sleep(900);
await caption("WasteWise: snap a photo of your waste, earn rewards");
await sleep(3800);
await scrollTo(720, 2600);
await caption("Runs completely offline: the website and its AI live on this laptop");
await scrollTo(1500, 2800);
await scrollTo(2350, 2600);
await scrollTo(0, 1500);

// ---- 2. Sign in
console.log("scene: sign in"); mark("signin");
await caption("Sign in");
await click("a,button", "Sign in", "header");
await waitFor(`location.pathname === "/login" && !!document.querySelector("input[type=email]")`);
await sleep(600);
await click("input[type=email]");
await type(EMAIL);
await click("input[type=password]");
await type(PASSWORD, 30);
await click("button[type=submit]");
await waitFor(`location.pathname !== "/login"`);
await sleep(1500);

// ---- 3. Scan
console.log("scene: scan"); mark("scan");
await caption("Scan an item: our trained AI model looks first");
await click("a", "Scan", "header nav");
await waitFor(`location.pathname === "/scan"`);
await sleep(1800);
chooser = null;
await click("button", "Upload photo");
await waitFor("true", 300);
for (let i = 0; i < 30 && !chooser; i++) await sleep(100);
if (chooser) await cdp("DOM.setFileInputFiles", { files: [FURY], backendNodeId: chooser.backendNodeId });
else {
  const { root } = await cdp("DOM.getDocument");
  const { nodeId } = await cdp("DOM.querySelector", { nodeId: root.nodeId, selector: "input[type=file]" });
  await cdp("DOM.setFileInputFiles", { files: [FURY], nodeId });
}
await sleep(800);
await caption("Not sure? The vision AI (Qwen3-VL) reads the label too");
await fast(2.5, () => waitFor(`document.body.innerText.includes("Which item is it?")`, 90000));
// bring the "The vision AI read this as ..." line near the top, so the zoom-in shows it
await ev(`(() => { const e = [...document.querySelectorAll("p")].find((p) => p.innerText.includes("Which item is it?"));
  if (e) window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 110, behavior: "smooth" }); })()`);
await sleep(900);
mark("scanResult");
await sleep(3200);
await caption("You confirm the exact item: points are added");
await click("button", "Plastic Water Bottle (500ml / 600ml)");
await sleep(3800);

// ---- 4. Dashboard
console.log("scene: dashboard"); mark("dashboard");
await caption("Your dashboard: points, history and real environmental impact");
await click("a", "Dashboard", "header nav");
await waitFor(`location.pathname === "/dashboard"`);
await sleep(3200);
await scrollTo(560, 2600);
await scrollTo(1150, 2600);
await scrollTo(0, 1200);

// ---- 5. Rewards
console.log("scene: rewards"); mark("rewards");
await caption("Spend your points on rewards from local partners");
await click("a", "Rewards", "header nav");
await waitFor(`location.pathname === "/rewards"`);
await sleep(2600);
await ev(`(() => { const card = [...document.querySelectorAll("div")].filter((d) => d.innerText.startsWith("Free Coffee") || d.innerText.includes("Free Coffee"))
  .sort((a, b) => a.innerText.length - b.innerText.length).find((d) => d.querySelector("button")); card?.querySelector("button")?.setAttribute("data-demo", "redeem"); })()`);
await click("button[data-demo=redeem]");
await sleep(1600);
await caption("Every reward code is kept in My rewards");
await click("button", "View");
await waitFor(`location.pathname === "/my-rewards"`, 5000);
await sleep(3400);

// ---- 6. Leaderboard
console.log("scene: leaderboard"); mark("leaderboard");
await caption("Climb the leaderboard");
await click("a", "Leaderboard", "header nav");
await waitFor(`location.pathname === "/leaderboard"`);
await sleep(4200);
await scrollTo(520, 2200);
await scrollTo(0, 1000);

// ---- 7. AI helper
console.log("scene: chat"); mark("chat");
await caption("Ask the offline AI helper anything about WasteWise");
await click("button[aria-label='Open chat']");
await sleep(1200);
await click("input[placeholder='Ask a question…'],textarea[placeholder='Ask a question…']");
await type("How many points do I have, and which rewards can I afford?", 35);
await sleep(400);
await click("button[aria-label=Send]");
const before = await ev(`document.body.innerText.length`);
await fast(3, async () => {
  await sleep(1500);
  await waitFor(`!document.body.innerText.includes("Checking the articles") && !document.querySelector("button[aria-label=Send]")?.closest("form")?.querySelector("input:disabled,textarea:disabled")`, 120000);
});
mark("chatAnswer");
await caption("It answers from your real data, in English or Arabic");
await sleep(5200);
await click("button[aria-label='Close chat']");
await sleep(900);

// ---- 8. Help Center
console.log("scene: help"); mark("help");
await caption("Help Center and support tickets, all on this computer");
await click("a", "Contact", "header nav");
await sleep(2600);
await scrollTo(600, 2400);
await scrollTo(0, 1200);

// ---- 9. End
console.log("scene: end"); mark("end");
await click("a", "Home", "header nav");
await waitFor(`location.pathname === "/"`);
await sleep(800);
await caption("WasteWise: trained scanner + Qwen3-VL, 100% offline");
await sleep(4200);
await caption("");
await sleep(800);

await cdp("Page.stopScreencast");
await sleep(500);
writeFileSync(join(OUT, "timeline.json"), JSON.stringify({ t0, end: now(), frames, segments, marks }, null, 1));
console.log(`frames ${frames.length}, real time ${(now() - t0).toFixed(1)} s, sped-up parts ${segments.map((s) => (s.to - s.from).toFixed(1) + "s→" + s.seconds + "s").join(", ")}`);
ws.close();
edge.kill();
process.exit(0);
