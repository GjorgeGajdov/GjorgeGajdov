// Quantize a raw BGR image dump to an indexed (PNG-8) pixel-art PNG. Zero dependencies.
// Usage: node tools/pixelize.mjs <in.bgr> <width> <height> <colors> <out.png>
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { deflateSync, crc32 } from "node:zlib";

const [, , inPath, wStr, hStr, nStr, outPath] = process.argv;
const w = +wStr, h = +hStr, N = +nStr;
const raw = readFileSync(inPath);
if (raw.length !== w * h * 3) throw new Error(`size mismatch: ${raw.length} vs ${w * h * 3}`);

// pixels as RGB triples
const px = new Uint8Array(w * h * 3);
for (let i = 0; i < w * h; i++) { px[i * 3] = raw[i * 3 + 2]; px[i * 3 + 1] = raw[i * 3 + 1]; px[i * 3 + 2] = raw[i * 3]; }

// ---- median cut on a color histogram ----
const hist = new Map();
for (let i = 0; i < w * h; i++) {
  const k = (px[i * 3] << 16) | (px[i * 3 + 1] << 8) | px[i * 3 + 2];
  hist.set(k, (hist.get(k) ?? 0) + 1);
}
const colors = [...hist].map(([k, n]) => ({ r: k >> 16, g: (k >> 8) & 255, b: k & 255, n }));
function boxOf(list) {
  let lo = [255, 255, 255], hi = [0, 0, 0];
  list.forEach((c) => [c.r, c.g, c.b].forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }));
  const range = hi.map((v, i) => v - lo[i]);
  const total = list.reduce((s, c) => s + c.n, 0);
  return { list, range, total, axis: range.indexOf(Math.max(...range)) };
}
let boxes = [boxOf(colors)];
while (boxes.length < N) {
  boxes.sort((a, b) => b.range[b.axis] * Math.sqrt(b.total) - a.range[a.axis] * Math.sqrt(a.total));
  const b = boxes.shift();
  if (b.list.length < 2) { boxes.push(b); break; }
  const key = ["r", "g", "b"][b.axis];
  b.list.sort((x, y) => x[key] - y[key]);
  let acc = 0, cut = 0;
  for (; cut < b.list.length - 1; cut++) { acc += b.list[cut].n; if (acc >= b.total / 2) break; }
  cut = Math.max(1, Math.min(cut + 1, b.list.length - 1));
  boxes.push(boxOf(b.list.slice(0, cut)), boxOf(b.list.slice(cut)));
}
const palette = boxes.map((b) => {
  const t = b.total;
  return [
    Math.round(b.list.reduce((s, c) => s + c.r * c.n, 0) / t),
    Math.round(b.list.reduce((s, c) => s + c.g * c.n, 0) / t),
    Math.round(b.list.reduce((s, c) => s + c.b * c.n, 0) / t),
  ];
});

// ---- map pixels to nearest palette color (cached) ----
const cache = new Map();
const idx = new Uint8Array(w * h);
for (let i = 0; i < w * h; i++) {
  const r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2], k = (r << 16) | (g << 8) | b;
  let j = cache.get(k);
  if (j === undefined) {
    let best = 1e12;
    palette.forEach((p, pi) => {
      const d = 2 * (r - p[0]) ** 2 + 4 * (g - p[1]) ** 2 + 3 * (b - p[2]) ** 2;
      if (d < best) { best = d; j = pi; }
    });
    cache.set(k, j);
  }
  idx[i] = j;
}

// ---- PNG-8 writer with adaptive filters (none/sub/up) ----
function chunk(type, data) {
  const t = Buffer.from(type), len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])) >>> 0);
  return Buffer.concat([len, t, data, crc]);
}
const scan = Buffer.alloc((w + 1) * h);
for (let y = 0; y < h; y++) {
  const cur = idx.subarray(y * w, (y + 1) * w), prev = y ? idx.subarray((y - 1) * w, y * w) : new Uint8Array(w);
  const cands = [
    Array.from(cur),
    Array.from(cur, (v, x) => (v - (x ? cur[x - 1] : 0)) & 255),
    Array.from(cur, (v, x) => (v - prev[x]) & 255),
  ];
  const score = cands.map((a) => a.reduce((s, v) => s + (v > 127 ? 256 - v : v), 0));
  const f = score.indexOf(Math.min(...score));
  scan[y * (w + 1)] = f;
  Buffer.from(cands[f]).copy(scan, y * (w + 1) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 3;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("PLTE", Buffer.from(palette.flat())),
  chunk("IDAT", deflateSync(scan, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
writeFileSync(outPath, png);
console.log(`${w}x${h}, ${palette.length} colors -> ${outPath} (${statSync(outPath).size} bytes)`);
