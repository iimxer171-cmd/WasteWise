// Joins the 60 fps H.264 video (from edit.mjs video60: video.h264s + index.json + avcc.bin) and the music track
// (fragmented MP4 from edit.mjs audio) into one standard MP4. No re-encoding.
// Usage: node mux.cjs <video dir> <music.mp4> <lead seconds> <out.mp4>
const fs = require("fs"), path = require("path");
const [VDIR, AUDIO, LEAD, OUT] = process.argv.slice(2);

// ---------- video samples
const vi = JSON.parse(fs.readFileSync(path.join(VDIR, "index.json"), "utf8"));
const avcc = fs.readFileSync(path.join(VDIR, "avcc.bin"));
const vdata = fs.readFileSync(path.join(VDIR, "video.h264s"));
const VTS = 60000, vdur = Math.round(VTS / vi.fps);
let off = 0;
const vs = vi.chunks.map((c, i) => { const s = { off, size: c.s, sync: !!c.k, dur: vdur, cto: Math.round((c.t * VTS) / 1e6) - i * vdur }; off += c.s; return s; });
const hasCto = vs.some((s) => s.cto !== 0);

// ---------- audio samples (parse the fragmented MP4)
const a = fs.readFileSync(AUDIO);
function boxes(b, start, end) { const out = []; for (let o = start; o + 8 <= end; ) { let size = b.readUInt32BE(o), hdr = 8; const type = b.toString("latin1", o + 4, o + 8); if (size === 1) { size = Number(b.readBigUInt64BE(o + 8)); hdr = 16; } if (size === 0) size = end - o; out.push({ type, start: o, end: o + size, body: o + hdr }); o += size; } return out; }
const kids = (x) => boxes(a, x.body, x.end), child = (x, t) => kids(x).find((y) => y.type === t), pth = (x, ...ts) => ts.reduce((y, t) => y && child(y, t), x);
const top = boxes(a, 0, a.length), moov = top.find((x) => x.type === "moov"), trak = child(moov, "trak"), mdia = child(trak, "mdia"), mdhd = child(mdia, "mdhd");
const ATS = a.readUInt32BE(mdhd.body + (a[mdhd.body] ? 20 : 12));
const aStsd = pth(mdia, "minf", "stbl", "stsd"), aHdlr = child(mdia, "hdlr"), aSmhd = pth(mdia, "minf", "smhd"), aDinf = pth(mdia, "minf", "dinf");
const trex = pth(moov, "mvex", "trex"), def = trex ? { dur: a.readUInt32BE(trex.body + 12), size: a.readUInt32BE(trex.body + 16) } : { dur: 1024, size: 0 };
let as = [];
for (const moof of top.filter((x) => x.type === "moof")) for (const traf of kids(moof).filter((x) => x.type === "traf")) {
  const tfhd = child(traf, "tfhd"), tf = a.readUInt32BE(tfhd.body) & 0xffffff; let p = tfhd.body + 8, base = moof.start, dDur = def.dur, dSize = def.size;
  if (tf & 1) { base = Number(a.readBigUInt64BE(p)); p += 8; } if (tf & 2) p += 4; if (tf & 8) { dDur = a.readUInt32BE(p); p += 4; } if (tf & 0x10) { dSize = a.readUInt32BE(p); p += 4; }
  let end = null;
  for (const trun of kids(traf).filter((x) => x.type === "trun")) {
    const fl = a.readUInt32BE(trun.body) & 0xffffff, n = a.readUInt32BE(trun.body + 4); let q = trun.body + 8, o = end ?? base;
    if (fl & 1) { o = base + a.readInt32BE(q); q += 4; } if (fl & 4) q += 4;
    for (let i = 0; i < n; i++) { let dur = dDur, size = dSize; if (fl & 0x100) { dur = a.readUInt32BE(q); q += 4; } if (fl & 0x200) { size = a.readUInt32BE(q); q += 4; } if (fl & 0x400) q += 4; if (fl & 0x800) q += 4;
      as.push({ off: o, size, dur: dur || 1024 }); o += size; }
    end = o;
  }
}
// drop the silent lead-in before the song started, and anything past the video's end
let skip = Math.round(+LEAD * ATS), acc = 0; while (as.length && acc + as[0].dur <= skip) { acc += as[0].dur; as.shift(); }
const videoSecs = (vs.length * vdur) / VTS; let tot = 0; as = as.filter((s) => (tot += s.dur) / ATS <= videoSecs + 0.05);

// ---------- write
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; }, u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16BE(n); return b; };
const box = (t, ...p) => { const body = Buffer.concat(p); return Buffer.concat([u32(body.length + 8), Buffer.from(t, "latin1"), body]); };
const full = (t, v, f, ...p) => box(t, Buffer.from([v, (f >> 16) & 255, (f >> 8) & 255, f & 255]), ...p);
const matrix = Buffer.concat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));
const runs = (arr) => { const r = []; for (const x of arr) { const l = r[r.length - 1]; if (l && l[1] === x) l[0]++; else r.push([1, x]); } return r; };
const vMediaDur = vs.length * vdur, aMediaDur = as.reduce((s, x) => s + x.dur, 0);
const vMs = Math.round((vMediaDur / VTS) * 1000), aMs = Math.round((aMediaDur / ATS) * 1000);
const stbl = (samples, stsd, withSync, chunkOff) => {
  const parts = [stsd, full("stts", 0, 0, ...(() => { const r = runs(samples.map((x) => x.dur)); return [u32(r.length), ...r.flatMap(([c, d]) => [u32(c), u32(d)])]; })())];
  if (withSync && hasCto) { const r = runs(samples.map((x) => x.cto)); parts.push(full("ctts", 1, 0, u32(r.length), ...r.flatMap(([c, o]) => { const b = Buffer.alloc(4); b.writeInt32BE(o); return [u32(c), b]; }))); }
  if (withSync) { const sy = samples.map((x, i) => (x.sync ? i + 1 : 0)).filter(Boolean); parts.push(full("stss", 0, 0, u32(sy.length), ...sy.map(u32))); }
  parts.push(full("stsc", 0, 0, u32(1), u32(1), u32(samples.length), u32(1)), full("stsz", 0, 0, u32(0), u32(samples.length), ...samples.map((x) => u32(x.size))), full("stco", 0, 0, u32(1), u32(chunkOff)));
  return box("stbl", ...parts);
};
const dinf = box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1)));
const avc1 = box("avc1", Buffer.alloc(6), u16(1), Buffer.alloc(16), u16(vi.width), u16(vi.height), u32(0x480000), u32(0x480000), u32(0), u16(1), Buffer.alloc(32), u16(0x18), Buffer.from([0xff, 0xff]), box("avcC", avcc));
const vStsd = full("stsd", 0, 0, u32(1), avc1);
const tkhd = (id, ms, audio) => full("tkhd", 0, 3, u32(0), u32(0), u32(id), u32(0), u32(ms), Buffer.alloc(8), u16(0), u16(audio ? 1 : 0), u16(audio ? 0x100 : 0), u16(0), matrix, u32(audio ? 0 : vi.width << 16), u32(audio ? 0 : vi.height << 16));
const mdhdB = (ts, dur) => full("mdhd", 0, 0, u32(0), u32(0), u32(ts), u32(dur), Buffer.from([0x55, 0xc4, 0, 0]));
const vHdlr = full("hdlr", 0, 0, u32(0), Buffer.from("vide"), Buffer.alloc(12), Buffer.from("VideoHandler\0"));
const raw = (x) => a.subarray(x.start, x.end);
function moovB(vOff, aOff) {
  const mvhd = full("mvhd", 0, 0, u32(0), u32(0), u32(1000), u32(Math.max(vMs, aMs)), u32(0x10000), u16(0x100), Buffer.alloc(10), matrix, Buffer.alloc(24), u32(3));
  const vt = box("trak", tkhd(1, vMs, false), box("mdia", mdhdB(VTS, vMediaDur), vHdlr, box("minf", full("vmhd", 0, 1, Buffer.alloc(8)), dinf, stbl(vs, vStsd, true, vOff))));
  const at = as.length ? [box("trak", tkhd(2, aMs, true), box("mdia", mdhdB(ATS, aMediaDur), raw(aHdlr), box("minf", raw(aSmhd), raw(aDinf), stbl(as, raw(aStsd), false, aOff))))] : [];
  return box("moov", mvhd, vt, ...at);
}
const ftyp = box("ftyp", Buffer.from("isom"), u32(512), Buffer.from("isomiso2avc1mp41"));
const vBytes = vs.reduce((s, x) => s + x.size, 0), aBytes = as.reduce((s, x) => s + x.size, 0);
const headLen = ftyp.length + moovB(0, 0).length + 8;
const fd = fs.openSync(OUT, "w");
fs.writeSync(fd, ftyp); fs.writeSync(fd, moovB(headLen, headLen + vBytes)); fs.writeSync(fd, Buffer.concat([u32(vBytes + aBytes + 8), Buffer.from("mdat")]));
fs.writeSync(fd, vdata, 0, vBytes); for (const s of as) fs.writeSync(fd, a, s.off, s.size);
fs.closeSync(fd);
console.log(`video ${vs.length} frames (${(vMediaDur / VTS).toFixed(2)} s, ${(vBytes / 1048576).toFixed(1)} MB, ${vs.filter((x) => x.sync).length} keyframes, reordered frames: ${hasCto}); music ${(aMediaDur / ATS).toFixed(2)} s; wrote ${OUT}`);
