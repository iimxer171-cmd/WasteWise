// Rewrites a fragmented MP4 (one H.264 video track, as Edge's MediaRecorder writes it) as a standard MP4 with a
// single index (moov) and the real duration, so every player can show the length and seek. No re-encoding.
// Usage: node remux.cjs in.mp4 out.mp4
const fs = require("fs");
const src = fs.readFileSync(process.argv[2]);

function boxes(buf, start, end) {
  const out = [];
  for (let o = start; o + 8 <= end; ) {
    let size = buf.readUInt32BE(o), hdr = 8;
    const type = buf.toString("latin1", o + 4, o + 8);
    if (size === 1) { size = Number(buf.readBigUInt64BE(o + 8)); hdr = 16; }
    if (size === 0) size = end - o;
    out.push({ type, start: o, end: o + size, body: o + hdr });
    o += size;
  }
  return out;
}
const child = (b, type) => boxes(src, b.body, b.end).find((x) => x.type === type);
const path = (b, ...types) => types.reduce((x, t) => x && child(x, t), b);

const top = boxes(src, 0, src.length);
const moov = top.find((b) => b.type === "moov");
const trak = child(moov, "trak");
const mdia = child(trak, "mdia");
const timescale = src.readUInt32BE(child(mdia, "mdhd").body + (src[child(mdia, "mdhd").body] === 1 ? 20 : 12));
const stsd = path(mdia, "minf", "stbl", "stsd");
const hdlr = child(mdia, "hdlr"), vmhd = path(mdia, "minf", "vmhd"), dinf = path(mdia, "minf", "dinf");
const tkhd = child(trak, "tkhd");
const trex = path(moov, "mvex", "trex");
const def = trex ? { dur: src.readUInt32BE(trex.body + 12), size: src.readUInt32BE(trex.body + 16), flags: src.readUInt32BE(trex.body + 20) } : { dur: 0, size: 0, flags: 0 };

// ---- collect every sample from the fragments
const samples = []; // { off, size, dur, sync, cto }
for (const moof of top.filter((b) => b.type === "moof")) {
  for (const traf of boxes(src, moof.body, moof.end).filter((b) => b.type === "traf")) {
    const tfhd = child(traf, "tfhd");
    const tf = src.readUInt32BE(tfhd.body) & 0xffffff;
    let p = tfhd.body + 8, base = moof.start;
    if (tf & 0x1) { base = Number(src.readBigUInt64BE(p)); p += 8; }
    if (tf & 0x2) p += 4;
    let dDur = def.dur, dSize = def.size, dFlags = def.flags;
    if (tf & 0x8) { dDur = src.readUInt32BE(p); p += 4; }
    if (tf & 0x10) { dSize = src.readUInt32BE(p); p += 4; }
    if (tf & 0x20) { dFlags = src.readUInt32BE(p); p += 4; }
    let dataEnd = null;
    for (const trun of boxes(src, traf.body, traf.end).filter((b) => b.type === "trun")) {
      const v = src[trun.body], fl = src.readUInt32BE(trun.body) & 0xffffff;
      const n = src.readUInt32BE(trun.body + 4);
      let q = trun.body + 8, off = dataEnd ?? base, firstFlags = null;
      if (fl & 0x1) { off = base + src.readInt32BE(q); q += 4; }
      if (fl & 0x4) { firstFlags = src.readUInt32BE(q); q += 4; }
      for (let i = 0; i < n; i++) {
        let dur = dDur, size = dSize, flags = i === 0 && firstFlags !== null ? firstFlags : dFlags, cto = 0;
        if (fl & 0x100) { dur = src.readUInt32BE(q); q += 4; }
        if (fl & 0x200) { size = src.readUInt32BE(q); q += 4; }
        if (fl & 0x400) { flags = src.readUInt32BE(q); q += 4; }
        if (fl & 0x800) { cto = v ? src.readInt32BE(q) : src.readUInt32BE(q); q += 4; }
        samples.push({ off, size, dur, sync: !(flags & 0x10000), cto });
        off += size;
      }
      dataEnd = off;
    }
  }
}
// The last sample's duration is sometimes 0: use the previous one.
for (let i = 0; i < samples.length; i++) if (!samples[i].dur) samples[i].dur = samples[i - 1]?.dur || Math.round(timescale / 30);
const mediaDur = samples.reduce((s, x) => s + x.dur, 0);

// ---- write the standard MP4
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const i32 = (n) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b; };
const box = (type, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(body.length + 8), Buffer.from(type, "latin1"), body]); };
const full = (type, v, f, ...parts) => box(type, Buffer.from([v, (f >> 16) & 255, (f >> 8) & 255, f & 255]), ...parts);
const raw = (b) => src.subarray(b.start, b.end);
const matrix = Buffer.concat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));
const width = src.readUInt32BE(tkhd.end - 8), height = src.readUInt32BE(tkhd.end - 4); // 16.16 fixed
const durMs = Math.round((mediaDur / timescale) * 1000);

const stts = []; for (const s of samples) { const l = stts[stts.length - 1]; if (l && l[1] === s.dur) l[0]++; else stts.push([1, s.dur]); }
const hasCto = samples.some((s) => s.cto);
const ctts = []; for (const s of samples) { const l = ctts[ctts.length - 1]; if (l && l[1] === s.cto) l[0]++; else ctts.push([1, s.cto]); }
const syncs = samples.map((s, i) => (s.sync ? i + 1 : 0)).filter(Boolean);

function buildMoov(mdatDataStart) {
  // one chunk per original fragment-run is unnecessary: samples are written back to back, so a single chunk works.
  const stbl = box("stbl",
    raw(stsd),
    full("stts", 0, 0, u32(stts.length), ...stts.flatMap(([c, d]) => [u32(c), u32(d)])),
    ...(hasCto ? [full("ctts", 1, 0, u32(ctts.length), ...ctts.flatMap(([c, o]) => [u32(c), i32(o)]))] : []),
    full("stss", 0, 0, u32(syncs.length), ...syncs.map(u32)),
    full("stsc", 0, 0, u32(1), u32(1), u32(samples.length), u32(1)),
    full("stsz", 0, 0, u32(0), u32(samples.length), ...samples.map((s) => u32(s.size))),
    full("stco", 0, 0, u32(1), u32(mdatDataStart)));
  const minf = box("minf", raw(vmhd), raw(dinf), stbl);
  const mdhd = full("mdhd", 0, 0, u32(0), u32(0), u32(timescale), u32(mediaDur), Buffer.from([0x55, 0xc4, 0, 0]));
  const tk = full("tkhd", 0, 3, u32(0), u32(0), u32(1), u32(0), u32(durMs), Buffer.alloc(8), Buffer.alloc(4), Buffer.alloc(4), matrix, u32(width), u32(height));
  const mvhd = full("mvhd", 0, 0, u32(0), u32(0), u32(1000), u32(durMs), u32(0x10000), Buffer.from([1, 0]), Buffer.alloc(10), matrix, Buffer.alloc(24), u32(2));
  return box("moov", mvhd, box("trak", tk, box("mdia", mdhd, raw(hdlr), minf)));
}
const ftyp = box("ftyp", Buffer.from("isom"), u32(512), Buffer.from("isomiso2avc1mp41"));
const dataLen = samples.reduce((s, x) => s + x.size, 0);
let moovOut = buildMoov(0);
const mdatStart = ftyp.length + moovOut.length + 8; // moov before mdat ("fast start": plays while loading)
moovOut = buildMoov(mdatStart);
const out = fs.openSync(process.argv[3], "w");
fs.writeSync(out, ftyp); fs.writeSync(out, moovOut); fs.writeSync(out, Buffer.concat([u32(dataLen + 8), Buffer.from("mdat")]));
for (const s of samples) fs.writeSync(out, src, s.off, s.size);
fs.closeSync(out);
console.log(`${samples.length} frames, ${(mediaDur / timescale).toFixed(1)} s, ${syncs.length} keyframes, ${(dataLen / 1048576).toFixed(1)} MB of video -> ${process.argv[3]}`);
