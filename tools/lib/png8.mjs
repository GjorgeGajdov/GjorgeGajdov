// Minimal reader for indexed (palette) 8-bit PNGs, like the ones tools/pixelize.mjs writes.
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

export function readPng8(path) {
  const b = readFileSync(path);
  let o = 8, w = 0, h = 0, palette = [];
  const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString("latin1", o + 4, o + 8), data = b.subarray(o + 8, o + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      if (data[8] !== 8 || data[9] !== 3 || data[12] !== 0) throw new Error("expected non-interlaced 8-bit indexed PNG");
    } else if (type === "PLTE") {
      for (let i = 0; i < data.length; i += 3) palette.push([data[i], data[i + 1], data[i + 2]]);
    } else if (type === "IDAT") idat.push(data);
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const idx = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (w + 1)], row = raw.subarray(y * (w + 1) + 1, (y + 1) * (w + 1));
    for (let x = 0; x < w; x++) {
      const a = x ? idx[y * w + x - 1] : 0, up = y ? idx[(y - 1) * w + x] : 0, ul = x && y ? idx[(y - 1) * w + x - 1] : 0;
      let v = row[x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - ul, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - ul); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : ul; }
      idx[y * w + x] = v & 255;
    }
  }
  const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  return {
    w, h, palette, idx,
    // most common color inside a rectangle (inclusive-exclusive), as "#rrggbb"
    modeColor(x0, y0, x1, y1) {
      const n = new Map();
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) n.set(idx[y * w + x], (n.get(idx[y * w + x]) ?? 0) + 1);
      return hex(palette[[...n].sort((a, b) => b[1] - a[1])[0][0]]);
    },
  };
}
