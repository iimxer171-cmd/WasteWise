// Writes index.html and compositions/*.html for the WasteWise feature tour from the shot list below (see SPEC.md).
// Run: node build.mjs   (then: hyperframes check / snapshot / render)
// Times are film seconds (before card lengthening); F is the time in assets/walkthrough.mp4 (60 fps recording);
// points are 1920x1080 px. v2: 3D laptop intro, 3D chapter titles with the site's own icons, 3D result cards,
// a 3D carousel of the pages and a 3D logo end card.
import { writeFileSync, mkdirSync } from "node:fs";

const FILM = 69.0, MUSIC_FROM = 8.65, OPEN_EXTRA = 3.2, CAROUSEL = 6.0, END_LEN = 5.6;
const GRAD = "linear-gradient(135deg, #5ef08a 0%, #2fd8e6 100%)", INK = "#062a1c", END_GROUND = "#062a1c";
const STUDIO = "radial-gradient(ellipse 80% 70% at 50% 28%, #11573a 0%, #073523 52%, #031b11 100%)";

// the site's own lucide icons (frontend/node_modules/lucide-react)
const ICONS = {
  scan: `<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>`,
  dashboard: `<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>`,
  gift: `<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>`,
  trophy: `<path d="M10 14.66v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 21.978"/><path d="M14 14.66v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 21.978"/><path d="M18 9h1.5a1 1 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6 9H4.5a1 1 0 0 1 0-5H6"/>`,
  chat: `<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>`,
  help: `<circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/><circle cx="12" cy="12" r="4"/>`,
};

// camera key: [film t, zoom, x, y, duration, ease]   (first key of a shot = its starting framing)
// pop: a real result lifted out of the screen as a 3D card: { at, dur, x, y, big, label, sub }
const SCENES = [
  { id: "open", start: 0, end: 4.0, custom: "intro3d", shots: [], exit: { at: 4.0 } },
  { id: "scan", start: 4.0, end: 16.8, card: { line: "Snap *any* bottle, can or box", until: 5.65, enter: "grow", icon: "scan" },
    shots: [
      { t0: 5.65, t1: 7.05, F: 26.95, cam: [[5.65, 1, 960, 540], [5.85, 1.7, 915, 540, 0.55, "power3.out"]] },
      { t0: 7.05, t1: 11.2, F: 32.45, cam: [[7.05, 1.35, 1300, 420], [7.2, 1.85, 1330, 300, 0.6, "power3.out"]] },
      { t0: 11.2, t1: 15.2, F: 36.6, cam: [[11.2, 1.85, 1330, 300], [11.35, 1.15, 1100, 460, 0.6, "power2.inOut"]] },
      { t0: 15.2, t1: 16.8, F: 40.6, cam: [[15.2, 1, 960, 540], [15.45, 2.0, 789, 50, 0.6, "power2.inOut"]] },
    ],
    pops: [{ at: 11.95, dur: 2.9, x: 700, y: 560, big: "+5", label: "points earned", sub: "Plastic Water Bottle (500ml / 600ml)" }],
    exit: { kind: "zoomthrough", at: 16.4, x: 789, y: 50, to: "card" } },
  { id: "dashboard", start: 16.8, end: 27.15, card: { line: "Watch your *impact* add up", until: 18.45, enter: "slide", icon: "dashboard" },
    shots: [{ t0: 18.45, t1: 27.15, F: 42.55, cam: [[18.45, 1.12, 960, 540], [18.45, 1, 960, 540, 0.5, "power3.out"], [18.95, 1.4, 640, 440, 0.6, "power3.out"],
      [21.9, 1, 960, 540, 0.6, "power2.inOut"], [25.3, 1.5, 945, 560, 0.6, "power3.out"]] }],
    pops: [{ at: 19.4, dur: 2.5, x: 1270, y: 720, big: "7.08", count: 7.08, unit: " kWh", label: "energy saved", sub: "by recycling instead of making new" }],
    exit: { kind: "whip", at: 26.89, to: "card" } },
  { id: "rewards", start: 27.15, end: 37.8, card: { line: "Spend points on *real* rewards", until: 28.8, enter: "circle", icon: "gift" },
    shots: [
      { t0: 28.8, t1: 35.05, F: 54.4, cam: [[28.8, 1, 960, 540], [30.95, 1.8, 540, 684, 0.6, "power3.out"], [32.2, 1, 960, 540, 0.5, "power2.inOut"], [33.7, 1.8, 1700, 110, 0.6, "power3.out"]] },
      { t0: 35.05, t1: 37.8, F: 61.25, iris: { x: 1824, y: 105 }, cam: [[35.05, 1, 960, 540], [35.4, 1.3, 960, 600, 0.6, "power3.out"]] },
    ],
    pops: [{ at: 35.4, dur: 2.05, x: 960, y: 560, big: "WW-EFFF30", label: "Free Coffee", sub: "GreenBean Café · 50 pts", code: true }],
    exit: { kind: "flood", at: 37.38, to: "card" } },
  { id: "leaderboard", start: 37.8, end: 44.8, card: { line: "Climb the *Cairo* leaderboard", until: 39.45, enter: "blur", icon: "trophy" },
    shots: [
      { t0: 39.45, t1: 43.7, F: 66.2, cam: [[39.45, 1, 960, 540], [39.55, 1.3, 880, 520, 2.2, "power2.inOut"]] },
      { t0: 43.7, t1: 44.8, F: 73.9, cam: [[43.7, 1, 960, 540], [43.75, 2.0, 1848, 1008, 0.55, "power2.inOut"]] },
    ],
    pops: [{ at: 40.5, dur: 2.7, x: 1400, y: 640, big: "#1", label: "TA Salma Maher", sub: "3,120 pts · Cairo, Egypt" }],
    exit: { kind: "zoomthrough", at: 44.4, x: 1848, y: 1008, to: "card" } },
  { id: "chat", start: 44.8, end: 56.25, card: { line: "Ask the AI helper *anything*", until: 46.45, enter: "grow", icon: "chat" },
    shots: [
      { t0: 46.45, t1: 52.05, F: 75.3, cam: [[46.45, 1, 960, 540], [47.6, 1.7, 1570, 820, 0.6, "power3.out"]] },
      { t0: 52.05, t1: 56.25, F: 81.3, cam: [[52.05, 1.7, 1605, 600]] },
    ],
    exit: { kind: "blurswap", at: 56.05, to: "card" } },
  { id: "help", start: 56.25, end: 63.4, card: { line: "Help is *one click* away", until: 57.9, enter: "slide", icon: "help" },
    shots: [{ t0: 57.9, t1: 63.4, F: 93.1, cam: [[57.9, 1, 960, 540], [58.1, 1.6, 960, 380, 0.6, "power3.out"], [60.4, 1, 960, 540, 0.6, "power2.inOut"]] }],
    exit: { kind: "carry", at: 62.85, to: "end" } },
];

// ---------- lengths: the 3D intro is longer than the old opening; chapter cards hold 0.5 s + 0.3 s a word
const CARD_BASE = 1.65; let shift = 0, FILM_T = FILM;
for (const sc of SCENES) {
  const before = shift;
  let extra = 0;
  if (sc.custom === "intro3d") extra = OPEN_EXTRA;
  if (sc.card) { const n = sc.card.line.replace(/\*/g, "").split(" ").filter(Boolean).length; extra = Math.max(0, Math.round((0.5 + 0.3 * n + 0.95 - CARD_BASE) * 100) / 100); }
  const mv = (t) => t + before + (t > sc.start + 0.001 ? extra : 0);
  for (const s of sc.shots) { s.t0 = mv(s.t0); s.t1 = mv(s.t1); s.cam = s.cam.map((k) => [mv(k[0]), ...k.slice(1)]); }
  for (const p of sc.pops ?? []) p.at = mv(p.at);
  if (sc.exit) sc.exit.at = mv(sc.exit.at);
  sc.start += before; sc.end = sc.end + before + extra;
  if (sc.card) sc.card.until += before + extra;
  shift += extra;
}
FILM_T += shift + CAROUSEL + END_LEN - 5.6; // the old 5.6 s end card is replaced by carousel + end card

// ---------- helpers
const r3 = (n) => Math.round(n * 1000) / 1000;
/** wrapper transform that puts point (px, py) at the frame centre at zoom z, never showing past the page edges */
function framing(z, px, py) {
  let x = -z * (px - 960), y = -z * (py - 540);
  const mx = (z - 1) * 960, my = (z - 1) * 540;
  if (z >= 1) { x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); }
  return { scale: r3(z), x: r3(x), y: r3(y) };
}
const tokens = (line) => line.split(/(\*[^*]+\*)/).filter(Boolean).flatMap((part) => {
  const acc = part.startsWith("*"); return part.replace(/\*/g, "").split(" ").filter(Boolean).map((w) => ({ w, acc }));
});
const FONTS = `@font-face { font-family: "Bricolage"; src: url("assets/fonts/bricolage.woff2") format("woff2"); font-weight: 200 800; }
    @font-face { font-family: "ManropeV"; src: url("assets/fonts/manrope.woff2") format("woff2"); font-weight: 200 800; }`;
// extruded type: stacked offsets in a darker shade, then a soft contact shadow
const extrude = (col, n = 9, soft = "rgba(2,20,12,0.35)") => Array.from({ length: n }, (_, i) => `0 ${i + 1}px 0 ${col}`).join(", ") + `, 0 ${n + 10}px 26px ${soft}`;
/** an icon as a solid 3D object: the same outline stacked in depth */
const icon3d = (id, name, size = 470) => `<div class="ico-wrap" style="width:${size}px;height:${size}px"><div id="${id}" class="ico">${
  Array.from({ length: 14 }, (_, i) => `<svg class="ico-l" viewBox="0 0 24 24" style="transform: translateZ(${-i * 2.4}px)" fill="none" stroke="${i === 0 ? "#ffffff" : i < 3 ? "#d9fff0" : "#0b5a43"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`).join("")}</div></div>`;
const COMMON_CSS = `
    .stage, .cam, .mask { position: absolute; inset: 0; transform-origin: 50% 50%; }
    .cam video { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }
    .card, .fill, .field, .fillin, .pop { position: absolute; inset: 0; }
    .field { background: ${GRAD}; }
    .line { position: absolute; left: 150px; right: 780px; top: 50%; transform: translateY(-50%); margin: 0; font-family: "Bricolage", sans-serif;
      font-weight: 800; font-size: 132px; line-height: 1.04; letter-spacing: -0.035em; color: ${INK}; perspective: 1300px; }
    .line .w { display: inline-block; text-shadow: ${extrude("#0d6b4d")}; }
    .line .acc { color: ${INK}; background: #ffffff; padding: 0 0.1em; margin: 0 -0.02em; border-radius: 0.06em; text-shadow: none; box-shadow: 0 9px 0 #0d6b4d, 0 20px 26px rgba(2,20,12,0.3); }
    .ico-wrap { position: absolute; right: 190px; top: 50%; margin-top: -235px; perspective: 1500px; }
    .ico { position: absolute; inset: 0; transform-style: preserve-3d; }
    .ico-l { position: absolute; inset: 0; width: 100%; height: 100%; }
    .pop { perspective: 1600px; }
    .pc { position: absolute; padding: 34px 50px 38px; border-radius: 30px; background: #0b2a1d; border: 2px solid #5ef08a;
      box-shadow: 0 36px 70px rgba(0,0,0,0.5), 0 10px 0 #06190f; transform-style: preserve-3d; white-space: nowrap; }
    .pc-big { font-family: "Bricolage", sans-serif; font-weight: 800; font-size: 120px; line-height: 1; letter-spacing: -0.03em;
      background: ${GRAD}; -webkit-background-clip: text; background-clip: text; color: transparent; }
    .pc-big.code { font-size: 96px; letter-spacing: 0.02em; }
    .pc-label { margin-top: 14px; font-family: "Bricolage", sans-serif; font-weight: 700; font-size: 44px; color: #eafff2; }
    .pc-sub { margin-top: 8px; font-family: "ManropeV", sans-serif; font-weight: 500; font-size: 28px; color: #a7f3c8; }`;

function sceneFile(sc) {
  const L = (t) => r3(t - sc.start), dur = r3(sc.end - sc.start), id = sc.id;
  const tw = [], html = [];
  const cardEnd = sc.card ? L(sc.card.until) : 0;
  const enter = sc.card?.enter;
  const stageZ = enter === "grow" || enter === "circle" ? 3 : 1, cardZ = stageZ === 3 ? 2 : 3;

  const shotHtml = sc.shots.map((s, k) => {
    const v = `<video id="${id}-v${k}" class="clip" data-start="${L(s.t0)}" data-duration="${r3(s.t1 - s.t0)}" data-media-start="${s.F}" data-hf-media-start-basis="local" data-track-index="1" muted playsinline src="assets/walkthrough.mp4"></video>`;
    const cam = `<div id="${id}-cam${k}" class="cam">${v}</div>`;
    return s.iris ? `<div id="${id}-mask${k}" class="mask">${cam}</div>` : cam;
  }).join("\n      ");
  html.push(`<div id="${id}-stage" class="stage" style="z-index:${stageZ}" data-layout-allow-overflow>\n      ${shotHtml}\n    </div>`);

  sc.shots.forEach((s, k) => {
    tw.push(`tl.set("#${id}-cam${k}", ${JSON.stringify(framing(s.cam[0][1], s.cam[0][2], s.cam[0][3]))}, ${L(s.t0)});`);
    for (const [t, z, x, y, d, ease] of s.cam.slice(1)) tw.push(`tl.to("#${id}-cam${k}", { ...${JSON.stringify(framing(z, x, y))}, duration: ${d}, ease: "${ease}" }, ${L(t)});`);
    if (s.iris) tw.push(`tl.fromTo("#${id}-mask${k}", { clipPath: "circle(0px at ${s.iris.x}px ${s.iris.y}px)" }, { clipPath: "circle(2300px at ${s.iris.x}px ${s.iris.y}px)", duration: 0.38, ease: "power3.out" }, ${L(s.t0)});`);
  });

  // chapter card: gradient field, extruded words flipping up in 3D, the feature's icon as a 3D object
  if (sc.card) {
    const tk = tokens(sc.card.line);
    html.push(`<div id="${id}-card" class="clip card" data-start="0" data-duration="${r3(cardEnd + 0.7)}" data-track-index="2" style="z-index:${cardZ}">
      <div id="${id}-field" class="field" data-layout-allow-overflow></div>
      <h2 id="${id}-line" class="line" data-layout-allow-occlusion>${tk.map((o, i) => `<span class="w${o.acc ? " acc" : ""}" id="${id}-w${i}" data-layout-allow-occlusion>${o.w}</span>`).join(" ")}</h2>
      ${icon3d(`${id}-ico`, sc.card.icon)}
    </div>`);
    tk.forEach((_, i) => {
      tw.push(`tl.fromTo("#${id}-w${i}", { opacity: 0, rotationX: -96, transformOrigin: "50% 100%" }, { opacity: 1, rotationX: 0, duration: 0.62, ease: "back.out(1.15)" }, ${r3(0.12 + 0.085 * i)});`);
      tw.push(`tl.to("#${id}-w${i}", { opacity: 0, rotationX: 80, duration: 0.22, ease: "power2.in" }, ${r3(cardEnd - 0.78 + 0.035 * i)});`);
    });
    const spin = r3(Math.max(0.5, cardEnd - 0.78 - 1.15));
    tw.push(`tl.fromTo("#${id}-ico", { opacity: 0, scale: 0.45, rotationY: -160, rotationX: 18 }, { opacity: 1, scale: 1, rotationY: -26, rotationX: 9, duration: 1.0, ease: "back.out(1.2)" }, 0.08);`);
    tw.push(`tl.to("#${id}-ico", { rotationY: -6, duration: ${spin}, ease: "none" }, 1.1);`);
    tw.push(`tl.to("#${id}-ico", { opacity: 0, scale: 1.35, z: 260, duration: 0.28, ease: "power2.in" }, ${r3(cardEnd - 0.75)});`);
    const e0 = r3(cardEnd - 0.45);
    if (enter === "grow") { tw.push(`tl.set("#${id}-stage", { clipPath: "inset(50% 50% 50% 50% round 24px)" }, 0);`);
      tw.push(`tl.fromTo("#${id}-stage", { clipPath: "inset(45% 42% 45% 42% round 24px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 0.7, ease: "power3.inOut", immediateRender: false }, ${e0});`); }
    if (enter === "circle") { tw.push(`tl.set("#${id}-stage", { clipPath: "circle(0px at 960px 540px)" }, 0);`);
      tw.push(`tl.fromTo("#${id}-stage", { clipPath: "circle(0px at 960px 540px)" }, { clipPath: "circle(1200px at 960px 540px)", duration: 0.55, ease: "power2.inOut", immediateRender: false }, ${e0});`); }
    if (enter === "slide") { tw.push(`tl.fromTo("#${id}-field", { yPercent: 0 }, { yPercent: -100, duration: 0.5, ease: "power3.in" }, ${e0});`);
      tw.push(`tl.fromTo("#${id}-stage", { scale: 1.08 }, { scale: 1, duration: 0.7, ease: "power3.out" }, ${r3(e0 + 0.35)});`); }
    if (enter === "blur") tw.push(`tl.fromTo("#${id}-field", { opacity: 1, filter: "blur(0px)" }, { opacity: 0, filter: "blur(10px)", duration: 0.25, ease: "power2.in" }, ${r3(e0 + 0.2)});`);
  }

  // 3D result cards lifted out of the screen
  (sc.pops ?? []).forEach((p, k) => {
    const a = L(p.at);
    html.push(`<div id="${id}-pop${k}" class="clip pop" data-start="${a}" data-duration="${p.dur}" data-track-index="3" style="z-index:4" data-layout-allow-overflow>
      <div id="${id}-pc${k}" class="pc" style="left:${p.x}px;top:${p.y}px">
        <div class="pc-big${p.code ? " code" : ""}"><span id="${id}-pn${k}">${p.count ? "0.00" : p.big}</span>${p.unit ?? ""}</div>
        <div class="pc-label">${p.label}</div><div class="pc-sub">${p.sub}</div>
      </div>
    </div>`);
    tw.push(`tl.fromTo("#${id}-pc${k}", { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.72, z: -420, rotationY: -40, rotationX: 14 }, { xPercent: -50, yPercent: -50, opacity: 1, scale: 1, z: 0, rotationY: -11, rotationX: 5, duration: 0.7, ease: "back.out(1.15)" }, ${r3(a + 0.02)});`);
    if (p.count) tw.push(`tl.fromTo("#${id}-pn${k}", { textContent: 0 }, { textContent: ${p.count}, snap: { textContent: 0.01 }, duration: 1.1, ease: "power2.out", modifiers: { textContent: (v) => Number(v).toFixed(2) } }, ${r3(a + 0.15)});`);
    tw.push(`tl.to("#${id}-pc${k}", { opacity: 0, scale: 0.86, z: -300, rotationY: 22, duration: 0.3, ease: "power3.in" }, ${r3(a + p.dur - 0.34)});`);
  });

  const ex = sc.exit, xa = L(ex.at), xd = r3(dur - xa);
  const fillBg = ex.to === "end" ? END_GROUND : GRAD, fillZ = ex.kind === "carry" ? 0 : 5;
  html.push(`<div id="${id}-fill" class="clip fill" data-start="${xa}" data-duration="${xd}" data-track-index="3" style="z-index:${fillZ}"><div id="${id}-fillin" class="fillin" style="background:${fillBg}"></div></div>`);
  const last = `#${id}-cam${sc.shots.length - 1}`;
  if (ex.kind === "zoomthrough") { tw.push(`tl.to("${last}", { ...${JSON.stringify(framing(9, ex.x, ex.y))}, duration: ${xd}, ease: "power3.in" }, ${xa});`);
    tw.push(`tl.fromTo("#${id}-fillin", { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "power1.in" }, ${r3(dur - 0.17)});`); }
  if (ex.kind === "whip") { tw.push(`tl.fromTo("#${id}-stage", { x: 0 }, { x: -1920, duration: ${xd}, ease: "power3.in", immediateRender: false }, ${xa});`);
    tw.push(`tl.fromTo("#${id}-fillin", { x: 1920 }, { x: 0, duration: ${xd}, ease: "power3.out" }, ${xa});`); }
  if (ex.kind === "flood") tw.push(`tl.fromTo("#${id}-fillin", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: ${xd}, ease: "power2.inOut" }, ${xa});`);
  if (ex.kind === "blurswap") { tw.push(`tl.fromTo("#${id}-stage", { opacity: 1, filter: "blur(0px)" }, { opacity: 0, filter: "blur(8px)", duration: ${xd}, ease: "power2.in", immediateRender: false }, ${xa});`);
    tw.push(`tl.fromTo("#${id}-fillin", { opacity: 0 }, { opacity: 1, duration: ${xd}, ease: "power2.in" }, ${xa});`); }
  if (ex.kind === "carry") tw.push(`tl.fromTo("#${id}-stage", { scale: 1, opacity: 1, rotationY: 0 }, { scale: 0.45, opacity: 0, rotationY: -24, duration: ${xd}, ease: "power3.in", immediateRender: false, transformPerspective: 1600 }, ${xa});`);

  return `<template>
  <style>
    ${FONTS}
    #root { position: absolute; inset: 0; overflow: hidden; background: ${INK}; }${COMMON_CSS}
  </style>
  <div id="root" data-composition-id="${id}" data-width="1920" data-height="1080">
    ${html.join("\n    ")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${tw.join("\n    ")}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
}

// ---------- 3D intro: the name in extruded letters, the real site on a 3D laptop, then a dive into its screen
function introFile(sc) {
  const dur = r3(sc.end - sc.start), name = "WasteWise".split("");
  const DIVE = 4.25, SWITCH = 4.8, LAP_IN = 1.6, LAP_RATE = 0.5, LAP_F = 0.2, LAP_V0 = 0; // the screen plays from frame 0
  const fullF = r3(LAP_F + (SWITCH - LAP_V0) * LAP_RATE); // the full-frame clip continues the laptop screen exactly
  return `<template>
  <style>
    ${FONTS}
    #root { position: absolute; inset: 0; overflow: hidden; background: ${STUDIO}; }${COMMON_CSS}
    #open-title { position: absolute; left: 0; right: 0; top: 50%; margin-top: -150px; text-align: center; font-family: "Bricolage", sans-serif;
      font-weight: 800; font-size: 250px; line-height: 1; letter-spacing: -0.04em; color: #eafff2; perspective: 1400px; }
    #open-title .ch { display: inline-block; text-shadow: ${extrude("#1d9c65", 12, "rgba(0,0,0,0.45)")}; }
    #open-lapwrap { position: absolute; inset: 0; perspective: 2300px; }
    #open-lap { position: absolute; left: 50%; top: 50%; width: 1168px; height: 678px; margin-left: -584px; margin-top: -339px; transform-style: preserve-3d; }
    .lid { position: absolute; inset: 0; border-radius: 26px; background: #0c120f; border: 2px solid #26332d; transform-style: preserve-3d; }
    .screen { position: absolute; left: 24px; top: 24px; width: 1120px; height: 630px; overflow: hidden; border-radius: 6px; background: #000; }
    .screen video { position: absolute; left: 0; top: 0; width: 1120px; height: 630px; object-fit: cover; }
    .deck { position: absolute; left: -46px; top: 676px; width: 1260px; height: 740px; border-radius: 0 0 34px 34px;
      background: linear-gradient(180deg, #2a3530 0%, #151c19 60%, #0d1311 100%); transform-origin: 50% 0; transform: rotateX(84deg); }
    .keys { position: absolute; left: 110px; right: 110px; top: 60px; height: 360px; border-radius: 14px; background: repeating-linear-gradient(90deg, #0b100e 0 64px, #1a2420 64px 70px); opacity: 0.8; }
    .pad { position: absolute; left: 50%; width: 420px; margin-left: -210px; top: 470px; height: 220px; border-radius: 16px; background: #1e2924; }
    #open-floor { position: absolute; left: 50%; top: 78%; width: 1500px; height: 160px; margin-left: -750px; border-radius: 50%; background: radial-gradient(closest-side, rgba(0,0,0,0.55), rgba(0,0,0,0)); }
  </style>
  <div id="root" data-composition-id="open" data-width="1920" data-height="1080">
    <div id="open-floor"></div>
    <div id="open-lapwrap" data-layout-allow-overflow><div id="open-lap">
      <div class="deck"><div class="keys"></div><div class="pad"></div></div>
      <div class="lid"><div class="screen"><video id="open-lapv" class="clip" data-start="${LAP_V0}" data-duration="${r3(SWITCH - LAP_V0 + 0.2)}" data-media-start="${LAP_F}" data-playback-rate="${LAP_RATE}" data-hf-media-start-basis="local" data-track-index="1" muted playsinline src="assets/walkthrough.mp4"></video></div></div>
    </div></div>
    <h1 id="open-title" data-layout-allow-overflow data-layout-allow-overlap>${name.map((c, i) => `<span class="ch" id="open-c${i}">${c}</span>`).join("")}</h1>
    <div id="open-stage" class="stage" style="z-index:5" data-layout-allow-overflow>
      <div id="open-cam0" class="cam"><video id="open-v0" class="clip" data-start="${SWITCH}" data-duration="${r3(dur - SWITCH)}" data-media-start="${fullF}" data-hf-media-start-basis="local" data-track-index="1" muted playsinline src="assets/walkthrough.mp4"></video></div>
    </div>
    <div id="open-fill" class="clip fill" data-start="${r3(dur - 0.4)}" data-duration="0.4" data-track-index="3" style="z-index:6"><div id="open-fillin" class="fillin" style="background:${GRAD}"></div></div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${name.map((_, i) => `tl.fromTo("#open-c${i}", { opacity: 0, rotationX: -100, transformOrigin: "50% 100%" }, { opacity: 1, rotationX: 0, duration: 0.6, ease: "back.out(1.2)" }, ${r3(0.12 + 0.055 * i)});`).join("\n    ")}
    tl.to("#open-title", { opacity: 0, z: -900, rotationX: 38, transformPerspective: 1400, duration: 0.6, ease: "power3.in" }, 1.55);
    tl.set("#open-lap", { y: 600, rotationY: -36, rotationX: 24, scale: 0.78 }, 0); // already on screen at frame 0 (the thumbnail), low under the title
    tl.fromTo("#open-lap", { y: 600, rotationY: -36, rotationX: 24, scale: 0.78 }, { y: 30, rotationY: -14, rotationX: 11, scale: 0.92, duration: 1.4, ease: "power3.out", immediateRender: false }, ${LAP_IN});
    tl.fromTo("#open-floor", { opacity: 0.4, scale: 0.7 }, { opacity: 1, scale: 1, duration: 1.2, ease: "power2.out" }, ${LAP_IN + 0.2});
    tl.to("#open-lap", { y: 0, rotationY: 0, rotationX: 0, scale: 1, duration: 1.05, ease: "power2.inOut" }, ${LAP_IN + 1.5});
    tl.to("#open-lap", { scale: 1.74, y: 0, duration: ${r3(SWITCH - DIVE)}, ease: "power3.in" }, ${DIVE});
    tl.to("#open-floor", { opacity: 0, duration: 0.3, ease: "power2.in" }, ${DIVE});
    tl.set("#open-cam0", { scale: 1, x: 0, y: 0 }, ${SWITCH});
    tl.to("#open-cam0", { ...${JSON.stringify(framing(1.25, 500, 640))}, duration: 1.2, ease: "power2.inOut" }, ${r3(SWITCH + 0.35)});
    tl.fromTo("#open-fillin", { clipPath: "circle(0px at 180px 951px)" }, { clipPath: "circle(2300px at 180px 951px)", duration: 0.4, ease: "power3.in" }, ${r3(dur - 0.4)});
    window.__timelines["open"] = tl;
  </script>
</template>
`;
}

// ---------- end card: the logo tile as a 3D object, the wordmark flipping up letter by letter
function endFile() {
  const tag = "Snap. Recycle. Earn.".split(" "), word = "WasteWise".split("");
  const tile = (i) => `<svg class="tile-l" viewBox="0 0 32 32" style="transform: translateZ(${-i * 2.2}px)"><rect width="32" height="32" rx="8" fill="${i === 0 ? "url(#end-g)" : i < 2 ? "#2fd8b0" : "#0f6b4d"}"/>${i === 0 ? `<path d="M9 22c0-8 6-13 14-13-1 8-5 13-13 13m0 0 7-7" fill="none" stroke="#062a1c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</svg>`;
  return `<template>
  <style>
    ${FONTS}
    #root { position: absolute; inset: 0; overflow: hidden; background: ${STUDIO}; }
    #end-lockup { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%); display: flex; align-items: center; gap: 40px; perspective: 1500px; width: max-content; white-space: nowrap; }
    #end-tilewrap { width: 190px; height: 190px; perspective: 1200px; }
    #end-tile { position: relative; width: 190px; height: 190px; transform-style: preserve-3d; }
    .tile-l { position: absolute; inset: 0; width: 100%; height: 100%; }
    #end-word { font-family: "Bricolage", sans-serif; font-weight: 800; font-size: 150px; letter-spacing: -0.04em; color: #eafff2; line-height: 1; perspective: 1300px; }
    #end-word .ch { display: inline-block; text-shadow: ${extrude("#1d9c65", 10, "rgba(0,0,0,0.45)")}; }
    #end-tag { position: absolute; left: 0; right: 0; top: 60%; text-align: center; font-family: "Bricolage", sans-serif; font-weight: 700; font-size: 58px; letter-spacing: -0.015em; color: #5ef08a; }
    #end-tag span { display: inline-block; }
    #end-note { position: absolute; left: 0; right: 0; top: 70%; text-align: center; font-family: "ManropeV", sans-serif; font-weight: 500; font-size: 32px; color: #a7f3c8; }
  </style>
  <div id="root" data-composition-id="end" data-width="1920" data-height="1080">
    <svg width="0" height="0" style="position:absolute"><defs><linearGradient id="end-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ef08a"/><stop offset="1" stop-color="#2fd8e6"/></linearGradient></defs></svg>
    <div id="end-lockup">
      <div id="end-tilewrap"><div id="end-tile">${Array.from({ length: 12 }, (_, i) => tile(i)).reverse().join("")}</div></div>
      <div id="end-word">${word.map((c, i) => `<span class="ch" id="end-c${i}">${c}</span>`).join("")}</div>
    </div>
    <div id="end-tag">${tag.map((w, i) => `<span id="end-t${i}">${w}</span>`).join(" ")}</div>
    <div id="end-note">Runs fully offline, on one laptop</div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#end-tile", { opacity: 0, scale: 0.5, rotationY: 200, rotationX: 20 }, { opacity: 1, scale: 1, rotationY: -16, rotationX: 8, duration: 1.0, ease: "back.out(1.2)" }, 0.1);
    tl.to("#end-tile", { rotationY: 0, rotationX: 0, duration: 0.8, ease: "power2.inOut" }, 1.2);
    ${word.map((_, i) => `tl.fromTo("#end-c${i}", { opacity: 0, rotationX: -100, transformOrigin: "50% 100%" }, { opacity: 1, rotationX: 0, duration: 0.55, ease: "back.out(1.2)" }, ${r3(0.55 + 0.05 * i)});`).join("\n    ")}
    ${tag.map((_, i) => `tl.fromTo("#end-t${i}", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.16, ease: "power4.out" }, ${r3(1.45 + 0.1 * i)});`).join("\n    ")}
    tl.fromTo("#end-note", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.22, ease: "power4.out" }, 2.0);
    window.__timelines["end"] = tl;
  </script>
</template>
`;
}

// ---------- 3D ring of the real pages (replaces the library carousel, whose cards came out too small)
function ringFile(dur) {
  const N = 8, R = 1250, W = 900, H = 506;
  const cards = Array.from({ length: N }, (_, i) => `<div class="rc" style="transform: rotateY(${i * (360 / N)}deg) translateZ(${R}px)"><img src="assets/stills/page-${String([1, 4, 6, 8, 9, 10, 11, 12][i]).padStart(2, "0")}.jpg" alt=""></div>`).join("");
  const words = ["All", "of", "WasteWise,", "on", "one", "laptop"];
  return `<template>
  <style>
    ${FONTS}
    #root { position: absolute; inset: 0; overflow: hidden; background: ${STUDIO}; }
    #ring-view { position: absolute; inset: 0; perspective: 2400px; perspective-origin: 50% 38%; }
    #ring-wheel { position: absolute; left: 50%; top: 56%; width: ${W}px; height: ${H}px; margin-left: -${W / 2}px; margin-top: -${H / 2}px; transform-style: preserve-3d; }
    .rc { position: absolute; inset: 0; border-radius: 22px; overflow: hidden; border: 3px solid #5ef08a; background: #04140c; backface-visibility: hidden; box-shadow: 0 30px 60px rgba(0,0,0,0.45); }
    .rc img { width: 100%; height: 100%; object-fit: cover; display: block; }
    #ring-line { position: absolute; left: 0; right: 0; top: 70px; text-align: center; font-family: "Bricolage", sans-serif; font-weight: 800; font-size: 92px;
      letter-spacing: -0.035em; color: #eafff2; perspective: 1200px; }
    #ring-line span { display: inline-block; text-shadow: ${extrude("#1d9c65", 8, "rgba(0,0,0,0.45)")}; }
    #ring-line .acc { color: #5ef08a; }
  </style>
  <div id="root" data-composition-id="ring" data-width="1920" data-height="1080">
    <div id="ring-view" data-layout-allow-overflow><div id="ring-wheel">${cards}</div></div>
    <h2 id="ring-line" data-layout-allow-occlusion>${words.map((w, i) => `<span id="ring-w${i}"${i === 2 ? ' class="acc"' : ""} data-layout-allow-occlusion>${w}</span>`).join(" ")}</h2>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo("#ring-wheel", { z: -2600, rotationX: -10, rotationY: 40 }, { z: -1250, rotationX: -6, rotationY: -20, duration: 1.6, ease: "power3.out" }, 0);
    tl.to("#ring-wheel", { rotationY: -150, duration: ${r3(dur - 1.6)}, ease: "power1.inOut" }, 1.6);
    ${words.map((_, i) => `tl.fromTo("#ring-w${i}", { opacity: 0, rotationX: -96, transformOrigin: "50% 100%" }, { opacity: 1, rotationX: 0, duration: 0.6, ease: "back.out(1.15)" }, ${r3(0.6 + 0.085 * i)});`).join("\n    ")}
    ${words.map((_, i) => `tl.to("#ring-w${i}", { opacity: 0, filter: "blur(8px)", duration: 0.18, ease: "power2.in" }, ${r3(dur - 0.5 + 0.03 * i)});`).join("\n    ")}
    window.__timelines["ring"] = tl;
  </script>
</template>
`;
}

mkdirSync("compositions", { recursive: true });
for (const sc of SCENES) writeFileSync(`compositions/${sc.id}.html`, sc.custom === "intro3d" ? introFile(sc) : sceneFile(sc));
const carStart = SCENES[SCENES.length - 1].end, endStart = r3(carStart + CAROUSEL);
writeFileSync("compositions/end.html", endFile());
writeFileSync("compositions/ring.html", ringFile(CAROUSEL));

const stills = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`image${i + 1}`, `assets/stills/page-${String(i + 1).padStart(2, "0")}.jpg`]));
const carVars = JSON.stringify({ ...stills, background: "#062a1c", speed: 1 }).replace(/'/g, "&#39;");
const hosts = [...SCENES.map((s) => [s.id, s.start, s.end])].map(([id, a, b]) =>
  `<div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${a}" data-duration="${r3(b - a)}" data-track-index="0" data-track-kind="graphics" data-width="1920" data-height="1080"></div>`)
  .concat([`<div id="ring" data-composition-id="ring" data-composition-src="compositions/ring.html" data-start="${r3(carStart)}" data-duration="${CAROUSEL}" data-track-index="0" data-track-kind="graphics" data-width="1920" data-height="1080"></div>`,
    `<div id="end" data-composition-id="end" data-composition-src="compositions/end.html" data-start="${endStart}" data-duration="${r3(FILM_T - endStart)}" data-track-index="0" data-track-kind="graphics" data-width="1920" data-height="1080"></div>`]).join("\n      ");
writeFileSync("index.html", `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: ${INK}; }
      #root { width: 100%; height: 100%; position: relative; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${r3(FILM_T)}" data-fps="60" data-width="1920" data-height="1080" data-motion-blur="on">
      ${hosts}
      <audio id="music" class="clip" data-start="0" data-duration="${r3(FILM_T)}" data-media-start="${MUSIC_FROM}" data-track-index="4" data-volume="0.9" data-fade-in="0.6" data-fade-out="2" src="assets/music.mp3"></audio>
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log(`wrote index.html + ${SCENES.length + 2} scenes, ${r3(FILM_T)} s; starts: ${SCENES.map((s) => s.id + " " + r3(s.start)).join(", ")}, carousel ${r3(carStart)}, end ${endStart}`);
