const fs = require("fs"); const b = fs.readFileSync(process.argv[2]);
let o = 10; // ID3v2.3 frames: 4-byte id, 4-byte size (plain), 2 flags
while (o + 10 < b.length && /^[A-Z0-9]{4}$/.test(b.toString("latin1", o, o + 4))) { const size = b.readUInt32BE(o + 4); console.log("frame", b.toString("latin1", o, o + 4), size); o += 10 + size; }
// skip padding, then find a run of valid MPEG audio frames
const rates = { 1: [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320] }; const srates = [44100, 48000, 32000];
function frameLen(i) { if (b[i] !== 0xff || (b[i+1] & 0xe0) !== 0xe0) return 0; const ver = (b[i+1] >> 3) & 3, layer = (b[i+1] >> 1) & 3; if (ver !== 3 || layer !== 1) return 0;
  const br = rates[1][(b[i+2] >> 4) & 15], sr = srates[(b[i+2] >> 2) & 3], pad = (b[i+2] >> 1) & 1; if (!br || !sr) return 0; return Math.floor(144000 * br / sr) + pad; }
let start = -1; for (let i = o; i < b.length - 4; i++) { let j = i, n = 0; while (n < 5) { const l = frameLen(j); if (!l) break; j += l; n++; } if (n === 5) { start = i; break; } }
const l = frameLen(start); console.log("audio starts at", start, "first frame", l, "bytes, bitrate", rates[1][(b[start+2]>>4)&15], "kbps");
fs.writeFileSync(process.argv[3], b.subarray(start)); console.log("wrote", process.argv[3], b.length - start, "bytes, about", ((b.length - start) * 8 / (rates[1][(b[start+2]>>4)&15] * 1000)).toFixed(1), "s");
