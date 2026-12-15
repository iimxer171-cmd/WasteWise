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
const sleep0 = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- start Edge and connect
const profile = join(OUT, "..", "edge-profile-" + Date.now());
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  "--hide-scrollbars", "--no-first-run", "--mute-audio", "about:blank"], { stdio: "ignore" });
let targets;
for (let i = 0; i < 200; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (targets.some((t) => t.type === "page")) break; } catch {}
  await sleep0(200);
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
const cdp = (method, params = {}) => new Promise((resolve, reject) => { const id = nextId++; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params }));
  setTimeout(() => { if (pending.has(id)) console.log(`  STILL WAITING after 10 s: ${method} ${JSON.stringify(params).slice(0, 160)}`); }, 10000); });
const ev = async (expr) => (await cdp("Runtime.evaluate", { expression: expr, returnByValue: true })).result?.value; // no awaitPromise: it hangs while the clock is paused

// ---- frames: Edge's clock is paused and advanced exactly 1/60 s per frame, then a 1920x1080 screenshot is taken.
// Smooth however busy the computer is.
const FRAME_MS = 1000 / 60;
const frames = [];
let frameNo = 0, hidden = false;
const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));
let budgetDone = null;
listeners.push((m) => { if (m.method === "Emulation.virtualTimeBudgetExpired" && budgetDone) { const f = budgetDone; budgetDone = null; f(); } });
const advance = (ms) => new Promise((res) => { budgetDone = res; const tm = setTimeout(() => { if (budgetDone === res) console.log("  BUDGET NEVER EXPIRED at frame " + frameNo); }, 10000); cdp("Emulation.setVirtualTimePolicy", { policy: "pauseIfNetworkFetchesPending", budget: ms }); });
async function shoot() {
  const s = await cdp("Page.captureScreenshot", { format: "jpeg", quality: 90 });
  const name = String(frameNo).padStart(5, "0") + ".jpg";
  writeFileSync(join(OUT, "frames", name), Buffer.from(s.data, "base64"));
  frames.push({ name, t: frameNo / 60 }); frameNo++;
  if (frameNo % 600 === 0) console.log(`  ${frameNo} frames (${(frameNo / 60).toFixed(0)} s of video)`);
}
/** Lets `ms` of page time pass, one captured frame per 1/60 s (or uncaptured while hidden). */
async function tick(ms) {
  const n = Math.max(1, Math.round(ms / FRAME_MS));
  for (let i = 0; i < n; i++) { await advance(FRAME_MS); if (!hidden) await shoot(); }
}
const sleep = tick;
const now = () => frameNo / 60;
const segments = [];
const marks = [];
const mark = (name) => marks.push({ name, t: now() });
let chooser = null;
listeners.push((m) => { if (m.method === "Page.fileChooserOpened") chooser = m.params; });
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
// Captions are drawn later by the editor (animated); here we only note when each one belongs.
async function caption(text) { marks.push({ name: "cap", text, t: now() }); }
async function waitFor(expr, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await ev(expr)) return true;
    if (hidden) { await advance(FRAME_MS); await realSleep(15); } else await tick(FRAME_MS);
  }
  console.log("  (timed out waiting for", expr.slice(0, 80) + ")");
  return false;
}
/** Scrolls to y with an eased motion over ms, one step per frame. */
async function scrollY(y, ms = 900) {
  const from = await ev("scrollY"), n = Math.max(1, Math.round(ms / FRAME_MS));
  if (Math.abs(y - from) > 40) marks.push({ name: "scroll", t: now(), dur: ms / 1000 });
  for (let i = 1; i <= n; i++) {
    const p = i / n, e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    await ev(`window.scrollTo({ top: ${from + (y - from) * e}, behavior: "instant" })`);
    await tick(FRAME_MS);
  }
}
async function scrollTo(y, wait = 1600) {
  const target = await ev(`Math.max(0, Math.min(${y}, document.documentElement.scrollHeight - innerHeight))`);
  const ms = Math.min(1000, wait * 0.6);
  await scrollY(target, ms);
  await tick(Math.max(0, wait - ms));
}
/** Scrolls the element into view if needed, glides the pointer to it, and clicks it with real mouse events. */
async function click(sel, text = "", within = "") {
  const args = [sel, text, within].map((a) => JSON.stringify(a)).join(",");
  await waitFor(`!!window.__find(${args})`, 15000);
  const need = await ev(`(() => { const r = window.__find(${args}).getBoundingClientRect();
    return (r.top < 70 || r.bottom > innerHeight - 90) ? Math.max(0, r.top + scrollY - innerHeight / 2 + r.height / 2) : null; })()`);
  if (need !== null) await scrollY(need, 600);
  const r = await ev(`(() => { const r = window.__find(${args}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  marks.push({ name: "aim", t: now(), x: r.x, y: r.y }); // the pointer starts moving to its target
  await ev(`window.__cur(${r.x}, ${r.y})`);
  for (let i = 1; i <= 8; i++) {
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: cur.x + ((r.x - cur.x) * i) / 8, y: cur.y + ((r.y - cur.y) * i) / 8 });
    await tick(85);
  }
  cur = r;
  await tick(150);
  marks.push({ name: "click", t: now(), x: r.x, y: r.y });
  await ev("window.__press(true)");
  await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x, y: r.y, button: "left", clickCount: 1 });
  await tick(90);
  await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x, y: r.y, button: "left", clickCount: 1 });
  await ev("window.__press(false)");
  await tick(250);
}
async function type(text, delay = 45) {
  marks.push({ name: "typeStart", t: now(), x: cur.x, y: cur.y });
  for (const ch of text) { await cdp("Input.insertText", { text: ch }); await tick(delay); }
  marks.push({ name: "typeEnd", t: now(), x: cur.x, y: cur.y });
}
/** Shows `seconds` of the wait, then waits for the AI without filming (the video skips the rest of the wait). */
async function fast(seconds, fn) {
  await tick(seconds * 1000);
  hidden = true;
  try { await fn(); } finally { hidden = false; }
}

// ---- set up the page
await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("DOM.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1.5, mobile: false }); // 1920x1080 pixels, same layout
await cdp("Page.addScriptToEvaluateOnNewDocument", { source: OVERLAY + `;document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.scrollBehavior = "auto"; });` });
await cdp("Page.setInterceptFileChooserDialog", { enabled: true });
await cdp("Page.navigate", { url: SITE + "/" });
for (let i = 0; i < 100 && !(await ev(`document.readyState === "complete" && !!document.querySelector("h1")`)); i++) await realSleep(100);
await realSleep(1500); // fonts and first paint
await cdp("Page.reload"); // replay the hero animations on camera
await realSleep(30);
await cdp("Emulation.setVirtualTimePolicy", { policy: "pause" });
const t0 = 0;

// ---- 1. Home
console.log("scene: home"); mark("home");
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
await waitFor(`location.pathname === "/login" && !!document.querySelector("input[type=email]")`); mark("show:signin");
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
await waitFor(`location.pathname === "/scan"`); mark("show:scan");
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
await scrollY(await ev(`(() => { const e = [...document.querySelectorAll("p")].find((p) => p.innerText.includes("Which item is it?"));
  return e ? Math.max(0, e.getBoundingClientRect().top + scrollY - 110) : scrollY; })()`), 800);
await sleep(300);
mark("scanResult");
await sleep(3200);
await caption("You confirm the exact item: points are added");
await click("button", "Plastic Water Bottle (500ml / 600ml)");
await sleep(3800);

// ---- 4. Dashboard
console.log("scene: dashboard"); mark("dashboard");
await caption("Your dashboard: points, history and real environmental impact");
await click("a", "Dashboard", "header nav");
await waitFor(`location.pathname === "/dashboard"`); mark("show:dashboard");
await sleep(3200);
await scrollTo(560, 2600);
await scrollTo(1150, 2600);
await scrollTo(0, 1200);

// ---- 5. Rewards
console.log("scene: rewards"); mark("rewards");
await caption("Spend your points on rewards from local partners");
await click("a", "Rewards", "header nav");
await waitFor(`location.pathname === "/rewards"`); mark("show:rewards");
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
await waitFor(`location.pathname === "/leaderboard"`); mark("show:leaderboard");
await sleep(4200);
await scrollTo(520, 2200);
await scrollTo(0, 1000);

// ---- 7. AI helper
console.log("scene: chat"); mark("chat");
await caption("Ask the offline AI helper anything about WasteWise");
await click("button[aria-label='Open chat']"); mark("show:chat");
await sleep(1200);
await click("input[placeholder='Ask a question…'],textarea[placeholder='Ask a question…']");
await type("How many points do I have, and which rewards can I afford?", 35);
await sleep(400);
await click("button[aria-label=Send]");
const before = await ev(`document.body.innerText.length`);
await fast(3, async () => {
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
await waitFor(`location.pathname !== "/leaderboard"`); mark("show:help");
await sleep(2600);
await scrollTo(600, 2400);
await scrollTo(0, 1200);

// ---- 9. End
console.log("scene: end"); mark("end");
await click("a", "Home", "header nav");
await waitFor(`location.pathname === "/"`); mark("show:end");
await sleep(800);
await caption("WasteWise: trained scanner + Qwen3-VL, 100% offline");
await sleep(4200);
await caption("");
await sleep(800);

writeFileSync(join(OUT, "timeline.json"), JSON.stringify({ t0, end: now(), frames, segments, marks }, null, 1));
console.log(`frames ${frames.length}, video ${now().toFixed(1)} s`);
ws.close();
edge.kill();
process.exit(0);
