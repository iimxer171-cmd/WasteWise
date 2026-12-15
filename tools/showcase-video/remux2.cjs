// Rewrites a fragmented MP4 from Edge's MediaRecorder (H.264 video + AAC audio, or video only) as a standard MP4:
// one index (moov, before the data, so it starts playing at once), real durations, every player can seek.
// No re-encoding. Usage: node remux2.cjs in.mp4 out.mp4
const fs = require("fs");
const src = fs.readFileSync(process.argv[2]);
function boxes(start, end) {
  const out = [];
  for (let o = start; o + 8 <= end; ) {
    let size = src.readUInt32BE(o), hdr = 8; const type = src.toString("latin1", o + 4, o + 8);
    if (size === 1) { size = Number(src.readBigUInt64BE(o + 8)); hdr = 16; } if (size === 0) size = end - o;
    out.push({ type, start: o, end: o + size, body: o + hdr }); o += size;
  }
  return out;
}
const kids = (b) => boxes(b.body, b.end);
const child = (b, t) => kids(b).find((x) => x.type === t);
const path = (b, ...ts) => ts.reduce((x, t) => x && child(x, t), b);
const raw = (b) => src.subarray(b.start, b.end);

const top = boxes(0, src.length), moov = top.find((b) => b.type === "moov");
const trexById = {};
for (const t of kids(path(moov, "mvex") || { body: 0, end: 0 }).filter((b) => b.type === "trex"))
  trexById[src.readUInt32BE(t.body + 4)] = { dur: src.readUInt32BE(t.body + 12), size: src.readUInt32BE(t.body + 16), flags: src.readUInt32BE(t.body + 20) };
const tracks = kids(moov).filter((b) => b.type === "trak").map((trak) => {
  const tkhd = child(trak, "tkhd"), v = src[tkhd.body], id = src.readUInt32BE(tkhd.body + (v ? 20 : 12));
  const mdia = child(trak, "mdia"), mdhd = child(mdia, "mdhd"), mv = src[mdhd.body];
  const hdlr = child(mdia, "hdlr"), kind = src.toString("latin1", hdlr.body + 8, hdlr.body + 12);
  const minf = child(mdia, "minf");
  return { id, tkhd, mdhd, hdlr, kind, timescale: src.readUInt32BE(mdhd.body + (mv ? 20 : 12)), mediaHdr: child(minf, "vmhd") || child(minf, "smhd"),
    dinf: child(minf, "dinf"), stsd: path(minf, "stbl", "stsd"), def: trexById[id] || { dur: 0, size: 0, flags: 0 }, samples: [] };
});
const byId = Object.fromEntries(tracks.map((t) => [t.id, t]));

for (const moof of top.filter((b) => b.type === "moof")) {
  for (const traf of kids(moof).filter((b) => b.type === "traf")) {
    const tfhd = child(traf, "tfhd"), tf = src.readUInt32BE(tfhd.body) & 0xffffff, tr = byId[src.readUInt32BE(tfhd.body + 4)];
    let p = tfhd.body + 8, base = moof.start;
    if (tf & 0x1) { base = Number(src.readBigUInt64BE(p)); p += 8; }
    if (tf & 0x2) p += 4;
    let dDur = tr.def.dur, dSize = tr.def.size, dFlags = tr.def.flags;
    if (tf & 0x8) { dDur = src.readUInt32BE(p); p += 4; } if (tf & 0x10) { dSize = src.readUInt32BE(p); p += 4; } if (tf & 0x20) { dFlags = src.readUInt32BE(p); p += 4; }
    let dataEnd = null;
    for (const trun of kids(traf).filter((b) => b.type === "trun")) {
      const v = src[trun.body], fl = src.readUInt32BE(trun.body) & 0xffffff, n = src.readUInt32BE(trun.body + 4);
      let q = trun.body + 8, off = dataEnd ?? base, firstFlags = null;
      if (fl & 0x1) { off = base + src.readInt32BE(q); q += 4; } if (fl & 0x4) { firstFlags = src.readUInt32BE(q); q += 4; }
      for (let i = 0; i < n; i++) {
        let dur = dDur, size = dSize, flags = i === 0 && firstFlags !== null ? firstFlags : dFlags, cto = 0;
        if (fl & 0x100) { dur = src.readUInt32BE(q); q += 4; } if (fl & 0x200) { size = src.readUInt32BE(q); q += 4; }
        if (fl & 0x400) { flags = src.readUInt32BE(q); q += 4; } if (fl & 0x800) { cto = v ? src.readInt32BE(q) : src.readUInt32BE(q); q += 4; }
        tr.samples.push({ off, size, dur, sync: !(flags & 0x10000), cto }); off += size;
      }
      dataEnd = off;
    }
  }
}

const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const i32 = (n) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b; };
const box = (type, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(body.length + 8), Buffer.from(type, "latin1"), body]); };
const full = (type, v, f, ...parts) => box(type, Buffer.from([v, (f >> 16) & 255, (f >> 8) & 255, f & 255]), ...parts);
const matrix = Buffer.concat([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(u32));
const runs = (arr) => { const r = []; for (const x of arr) { const l = r[r.length - 1]; if (l && l[1] === x) l[0]++; else r.push([1, x]); } return r; };

for (const t of tracks) {
  for (let i = 0; i < t.samples.length; i++) if (!t.samples[i].dur) t.samples[i].dur = t.samples[i - 1]?.dur || 1024;
  t.mediaDur = t.samples.reduce((s, x) => s + x.dur, 0); t.durMs = Math.round((t.mediaDur / t.timescale) * 1000);
  t.bytes = t.samples.reduce((s, x) => s + x.size, 0);
}
const movieMs = Math.max(...tracks.map((t) => t.durMs));

function trakBox(t, chunkOffset) {
  const s = t.samples, isVideo = t.kind === "vide";
  const tables = [raw(t.stsd), full("stts", 0, 0, ...(() => { const r = runs(s.map((x) => x.dur)); return [u32(r.length), ...r.flatMap(([c, d]) => [u32(c), u32(d)])]; })())];
  if (s.some((x) => x.cto)) { const r = runs(s.map((x) => x.cto)); tables.push(full("ctts", 1, 0, u32(r.length), ...r.flatMap(([c, o]) => [u32(c), i32(o)]))); }
  if (isVideo) { const sy = s.map((x, i) => (x.sync ? i + 1 : 0)).filter(Boolean); tables.push(full("stss", 0, 0, u32(sy.length), ...sy.map(u32))); }
  tables.push(full("stsc", 0, 0, u32(1), u32(1), u32(s.length), u32(1)), full("stsz", 0, 0, u32(0), u32(s.length), ...s.map((x) => u32(x.size))), full("stco", 0, 0, u32(1), u32(chunkOffset)));
  const tk = Buffer.from(raw(t.tkhd)); const tv = tk[8]; // patch duration (movie timescale) in a copy of the original tkhd
  if (tv) tk.writeBigUInt64BE(BigInt(t.durMs), 8 + 28); else tk.writeUInt32BE(t.durMs, 8 + 20);
  tk[11] = tk[11] | 3; // enabled + in movie
  const md = Buffer.from(raw(t.mdhd)); if (md[8]) md.writeBigUInt64BE(BigInt(t.mediaDur), 8 + 24); else md.writeUInt32BE(t.mediaDur, 8 + 16);
  return box("trak", tk, box("mdia", md, raw(t.hdlr), box("minf", raw(t.mediaHdr), raw(t.dinf), box("stbl", ...tables))));
}
function moovBox(offsets) {
  const mvhd = full("mvhd", 0, 0, u32(0), u32(0), u32(1000), u32(movieMs), u32(0x10000), Buffer.from([1, 0]), Buffer.alloc(10), matrix, Buffer.alloc(24), u32(Math.max(...tracks.map((t) => t.id)) + 1));
  return box("moov", mvhd, ...tracks.map((t, i) => trakBox(t, offsets[i])));
}
const ftyp = box("ftyp", Buffer.from("isom"), u32(512), Buffer.from("isomiso2avc1mp41"));
const head = ftyp.length + moovBox(tracks.map(() => 0)).length + 8;
const offsets = []; let o = head; for (const t of tracks) { offsets.push(o); o += t.bytes; }
const out = fs.openSync(process.argv[3], "w");
fs.writeSync(out, ftyp); fs.writeSync(out, moovBox(offsets)); fs.writeSync(out, Buffer.concat([u32(o - head + 8), Buffer.from("mdat")]));
for (const t of tracks) for (const x of t.samples) fs.writeSync(out, src, x.off, x.size);
fs.closeSync(out);
for (const t of tracks) console.log(`${t.kind}: ${t.samples.length} samples, ${(t.mediaDur / t.timescale).toFixed(2)} s, ${(t.bytes / 1048576).toFixed(1)} MB`);
console.log("wrote", process.argv[3]);
