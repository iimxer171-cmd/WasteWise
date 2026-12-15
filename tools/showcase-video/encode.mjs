// Turns a recording (frames + timeline.json from record.mjs) into an MP4 using headless Edge's own video encoder
// (canvas → MediaRecorder). Nothing to install. Usage: node encode.mjs <take dir> <out.mp4>
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const TAKE = process.argv[2], OUT = process.argv[3];
const FPS = 30, W = 1280, H = 720, PORT = 4211, CDP_PORT = 9334;
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const tl = JSON.parse(readFileSync(join(TAKE, "timeline.json"), "utf8"));

// Real time → video time, with the AI waits sped up.
const segs = tl.segments.sort((a, b) => a.from - b.from);
const toVideo = (t) => {
  let v = t - tl.t0;
  for (const s of segs) {
    if (t <= s.from) break;
    const inside = Math.min(t, s.to) - s.from;
    v -= inside - inside * (s.seconds / (s.to - s.from));
  }
  return v;
};
const frames = tl.frames.map((f) => ({ name: f.name, v: toVideo(f.t) })).filter((f) => f.v >= 0);
const total = toVideo(tl.end) ;
const plan = []; // one frame name per output frame
let j = 0;
for (let k = 0; k < Math.floor(total * FPS); k++) {
  const T = k / FPS;
  while (j + 1 < frames.length && frames[j + 1].v <= T) j++;
  plan.push(frames[j].name);
}
console.log(`video ${total.toFixed(1)} s, ${plan.length} frames at ${FPS} fps (from ${frames.length} captured)`);

const PAGE = `<!doctype html><html><body style="margin:0;background:#000"><canvas id="c" width="${W}" height="${H}"></canvas><script>
(async () => {
  const plan = await (await fetch("/plan.json")).json();
  const c = document.getElementById("c"), g = c.getContext("2d");
  const mime = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9"].find((m) => MediaRecorder.isTypeSupported(m));
  const stream = c.captureStream(${FPS});
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 10_000_000 });
  const chunks = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const cache = new Map();
  const load = (n) => { if (!cache.has(n)) cache.set(n, fetch("/frames/" + n).then((r) => r.blob()).then(createImageBitmap)); return cache.get(n); };
  for (let i = 0; i < 20 && i < plan.length; i++) load(plan[i]);
  g.drawImage(await load(plan[0]), 0, 0, ${W}, ${H});
  rec.start(1000);
  const start = performance.now();
  for (let k = 0; k < plan.length; k++) {
    for (let a = k + 1; a < k + 20 && a < plan.length; a++) load(plan[a]);
    const bmp = await load(plan[k]);
    const due = start + (k * 1000) / ${FPS};
    while (performance.now() < due) await new Promise((r) => setTimeout(r, Math.max(0, due - performance.now() - 1)));
    g.drawImage(bmp, 0, 0, ${W}, ${H});
    // free bitmaps no longer needed
    if (k > 0 && plan[k - 1] !== plan[k]) { const old = cache.get(plan[k - 1]); cache.delete(plan[k - 1]); old?.then((b) => b.close()); }
  }
  await new Promise((r) => setTimeout(r, 300));
  rec.stop();
  await new Promise((r) => (rec.onstop = r));
  const blob = new Blob(chunks, { type: mime });
  await fetch("/upload?type=" + encodeURIComponent(mime), { method: "POST", body: blob });
  document.title = "DONE " + mime;
})().catch((e) => { document.title = "ERROR " + e; });
</script></body></html>`;

let finished;
const done = new Promise((r) => (finished = r));
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/") return res.end(PAGE);
  if (url.pathname === "/plan.json") return res.end(JSON.stringify(plan));
  if (url.pathname.startsWith("/frames/")) return res.end(readFileSync(join(TAKE, "frames", url.pathname.slice(8))));
  if (url.pathname === "/upload") {
    const parts = []; req.on("data", (d) => parts.push(d));
    req.on("end", () => { const buf = Buffer.concat(parts); writeFileSync(OUT, buf); res.end("ok"); finished({ type: url.searchParams.get("type"), bytes: buf.length }); });
    return;
  }
  res.statusCode = 404; res.end();
}).listen(PORT, "127.0.0.1");

const profile = join(TAKE, "..", "edge-encode-" + Date.now());
mkdirSync(profile, { recursive: true });
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
  "--no-first-run", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", `http://127.0.0.1:${PORT}/`], { stdio: "ignore" });
const t = Date.now();
const timer = setInterval(async () => {
  try {
    const page = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json()).find((p) => p.type === "page");
    if (page?.title?.startsWith("ERROR")) { console.log(page.title); process.exit(1); }
  } catch {}
}, 3000);
const result = await done;
clearInterval(timer);
console.log(`wrote ${OUT}: ${(result.bytes / 1048576).toFixed(1)} MB, ${result.type}, encoding took ${((Date.now() - t) / 1000).toFixed(0)} s`);
edge.kill(); server.close(); process.exit(0);
