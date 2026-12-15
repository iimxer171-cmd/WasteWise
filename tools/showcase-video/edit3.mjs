// Runs editor.html in headless Edge on a recording (take dir) + song.
//   node edit.mjs <take> <song.mp3> preview <out.jpg> [t1,t2,...]   → still frames at those seconds, as one sheet
//   node edit.mjs <take> <song.mp3> render <out.mp4>                 → the edited video with music (fragmented MP4)
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, appendFileSync, rmSync } from "node:fs";
const vIndex = [];
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [TAKE, SONG, MODE, OUT, TIMES] = process.argv.slice(2);
const HERE = dirname(fileURLToPath(import.meta.url));
const FONTS = "C:/Users/pc/Desktop/WasteWise/frontend/node_modules";
const PORT = 4214, CDP = 9336;
const tl = JSON.parse(readFileSync(join(TAKE, "timeline.json"), "utf8"));

// recording time → video time (AI waits sped up)
const segs = tl.segments.sort((a, b) => a.from - b.from);
const toVideo = (t) => { let v = t - tl.t0; for (const s of segs) { if (t <= s.from) break; const inside = Math.min(t, s.to) - s.from; v -= inside - inside * (s.seconds / (s.to - s.from)); } return v; };
const frames = tl.frames.map((f) => ({ name: f.name, v: toVideo(f.t) })).filter((f) => f.v >= 0);
const marks = tl.marks.map((m) => ({ ...m, v: Math.max(0, toVideo(m.t)) }));
const moment = (n) => marks.find((m) => m.name === n)?.v;
// scenes start when their page is actually on screen ("show:" marks), so transitions never reveal the old page
const SCENES = ["home", "signin", "scan", "dashboard", "rewards", "leaderboard", "chat", "help", "end"];
const scenes = SCENES.filter((n) => moment(n) !== undefined).map((n) => ({ name: n, from: n === "home" ? 0 : Math.max(0, (moment("show:" + n) ?? moment(n)) - 0.15) }));
// zoom points: punches.json next to this script, each relative to a mark ({ scene, ref, at, dur, zoom, cx, cy } in 1280x720 coordinates)
const punchSpec = JSON.parse(readFileSync(join(HERE, "punches.json"), "utf8"));
const data = {
  frames, end: toVideo(tl.end), scenes,
  captions: marks.filter((m) => m.name === "cap").map((m) => ({ text: m.text, t: m.v })),
  punches: punchSpec.filter((p) => moment(p.ref) !== undefined).map((p) => ({ ...p, v: moment(p.ref) + p.at })),
  marks: marks.filter((m) => SCENES.includes(m.name)),
  marksAll: marks.map((m) => ({ name: m.name, v: m.v })),
  events: (() => {
    const clicks = marks.filter((m) => m.name === "click").map((m) => ({ v: m.v, x: m.x, y: m.y, aimV: [...marks].reverse().find((a) => a.name === "aim" && a.v <= m.v && m.v - a.v < 2)?.v }));
    const starts = marks.filter((m) => m.name === "typeStart"), ends = marks.filter((m) => m.name === "typeEnd");
    const aims = marks.filter((m) => m.name === "aim").map((m) => ({ v: m.v, x: m.x, y: m.y }));
    return { aims, clicks, typing: starts.map((s, i) => ({ v0: s.v, v1: ends[i]?.v ?? s.v + 2, x: s.x, y: s.y })), scrolls: marks.filter((m) => m.name === "scroll").map((m) => ({ v: m.v, dur: m.dur })) };
  })(),
};
let page = readFileSync(join(HERE, "editor3.html"), "utf8");
if (MODE === "preview") page = page.replace("// ---------- record", `// ---------- preview
if (location.search.startsWith("?preview")) {
  (async () => { try {
    await loadAll(); makeCards(); layout();
    const ts = decodeURIComponent(location.search.slice(9)).split(",").map(Number);
    const sheet = document.createElement("canvas"); sheet.width = 4 * 480; sheet.height = Math.ceil(ts.length / 4) * 270; const g = sheet.getContext("2d");
    for (let i = 0; i < ts.length; i++) { await render(ts[i]); g.drawImage(document.getElementById("c"), (i % 4) * 480, Math.floor(i / 4) * 270, 480, 270);
      g.fillStyle = "#ff0"; g.font = "18px sans-serif"; g.fillText(ts[i].toFixed(1) + "s", (i % 4) * 480 + 6, Math.floor(i / 4) * 270 + 20); }
    await fetch("/upload?type=image", { method: "POST", body: sheet.toDataURL("image/jpeg", 0.85) });
  } catch (e) { log("ERROR " + (e.stack || e)); } })();
  throw "preview";
}
// ---------- record`);

let finish; const done = new Promise((r) => (finish = r));
const server = createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/") { res.setHeader("Content-Type", "text/html"); return res.end(page); }
  if (u.pathname === "/data.json") return res.end(JSON.stringify(data));
  if (u.pathname.startsWith("/frames/")) return res.end(readFileSync(join(TAKE, "frames", u.pathname.slice(8))));
  if (u.pathname.startsWith("/songpart/")) { const b = readFileSync(SONG), i = +u.pathname.slice(10), CH = 1 << 20; res.setHeader("Content-Type", "image/jpeg"); res.setHeader("X-Total", String(b.length)); return res.end(b.subarray(i * CH, (i + 1) * CH)); }
  if (u.pathname === "/song.bin") { const b = readFileSync(SONG); res.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": b.length }); return res.end(b); }
  if (u.pathname === "/font/bricolage.woff2") return res.end(readFileSync(FONTS + "/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2"));
  if (u.pathname === "/font/instrument-italic.woff2") return res.end(readFileSync(FONTS + "/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2"));
  if (u.pathname === "/log") { const p = []; req.on("data", (d) => p.push(d)); req.on("end", () => { const m = Buffer.concat(p).toString(); console.log("  [editor]", m); res.end(); if (m.startsWith("ERROR")) finish({ error: m }); }); return; }
  if (u.pathname === "/avcc") { const p = []; req.on("data", (d) => p.push(d)); req.on("end", () => { writeFileSync(join(OUT, "avcc.bin"), Buffer.concat(p)); res.end(); }); return; }
  if (u.pathname === "/vchunks") { const p = []; req.on("data", (d) => p.push(d)); req.on("end", () => { const b = Buffer.concat(p), hl = b.readUInt32BE(0), head = JSON.parse(b.subarray(4, 4 + hl).toString());
      let o = 4 + hl; for (const h of head) { vIndex.push(h); appendFileSync(join(OUT, "video.h264s"), b.subarray(o, o + h.s)); o += h.s; } res.end(); }); return; }
  if (u.pathname === "/vdone") { writeFileSync(join(OUT, "index.json"), JSON.stringify({ chunks: vIndex, fps: 60, width: 1920, height: 1080 })); res.end(); finish({ type: "video60", bytes: vIndex.reduce((s, h) => s + h.s, 0), frames: u.searchParams.get("frames"), late: "0" }); return; }
  if (u.pathname === "/upload") {
    const p = []; req.on("data", (d) => p.push(d));
    req.on("end", () => { const buf = Buffer.concat(p); res.end("ok");
      if (u.searchParams.get("type") === "image") writeFileSync(OUT, Buffer.from(buf.toString().split(",")[1], "base64")); else writeFileSync(OUT, buf);
      finish({ type: u.searchParams.get("type"), bytes: buf.length, late: u.searchParams.get("late"), frames: u.searchParams.get("frames") }); });
    return;
  }
  res.statusCode = 404; res.end();
}).listen(PORT, "127.0.0.1");

const profile = join(TAKE, "..", "edge-edit-" + Date.now()); mkdirSync(profile, { recursive: true });
if (MODE === "video60") { rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true }); }
const url = `http://127.0.0.1:${PORT}/` + (MODE === "preview" ? "?preview=" + encodeURIComponent(TIMES) : MODE === "video60" || MODE === "audio" ? "?mode=" + MODE : "");
const edge = spawn("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ["--headless=new", `--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`,
  "--window-size=1280,720", "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
  "--ignore-gpu-blocklist", url], { stdio: "ignore" });
const started = Date.now();
setTimeout(() => finish({ error: 'ERROR timed out (no result from the editor page)' }), MODE === 'preview' ? 150000 : 3600000);
const r = await done;
if (r.error) { console.log(r.error); process.exitCode = 1; }
else console.log(`wrote ${OUT}: ${(r.bytes / 1048576).toFixed(1)} MB ${r.type}${r.frames ? `, ${r.frames} frames, ${r.late} late` : ""}, took ${((Date.now() - started) / 1000).toFixed(0)} s`);
edge.kill(); server.close(); setTimeout(() => process.exit(), 300);
