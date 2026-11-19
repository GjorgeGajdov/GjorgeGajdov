// Shared helpers for the pixel-art SVG generators (night-room palette, 5x7 font, bevel frames).
import { writeFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const assets = resolve(root, "assets");
mkdirSync(assets, { recursive: true });

export const C = {
  ink: "#0a0a1f", ring: "#3b3a7a", fill: "#1b1f4d", hi: "#2a2f6a", lo: "#12163d", panel: "#0f1233",
  amber: "#ffb347", cream: "#fff1cf", lilac: "#9f8cff", dim: "#6f68c9", mute: "#8d86ad",
};

// 5x7 pixel font
export const FONT = {
  A:["01110","10001","10001","11111","10001","10001","10001"],
  B:["11110","10001","10001","11110","10001","10001","11110"],
  C:["01110","10001","10000","10000","10000","10001","01110"],
  D:["11110","10001","10001","10001","10001","10001","11110"],
  E:["11111","10000","10000","11110","10000","10000","11111"],
  F:["11111","10000","10000","11110","10000","10000","10000"],
  G:["01110","10001","10000","10111","10001","10001","01110"],
  H:["10001","10001","10001","11111","10001","10001","10001"],
  I:["01110","00100","00100","00100","00100","00100","01110"],
  J:["00111","00010","00010","00010","00010","10010","01100"],
  K:["10001","10010","10100","11000","10100","10010","10001"],
  L:["10000","10000","10000","10000","10000","10000","11111"],
  M:["10001","11011","10101","10101","10001","10001","10001"],
  N:["10001","11001","10101","10011","10001","10001","10001"],
  O:["01110","10001","10001","10001","10001","10001","01110"],
  P:["11110","10001","10001","11110","10000","10000","10000"],
  Q:["01110","10001","10001","10001","10101","10010","01101"],
  R:["11110","10001","10001","11110","10100","10010","10001"],
  S:["01111","10000","10000","01110","00001","00001","11110"],
  T:["11111","00100","00100","00100","00100","00100","00100"],
  U:["10001","10001","10001","10001","10001","10001","01110"],
  V:["10001","10001","10001","10001","10001","01010","00100"],
  W:["10001","10001","10001","10101","10101","10101","01010"],
  X:["10001","10001","01010","00100","01010","10001","10001"],
  Y:["10001","10001","01010","00100","00100","00100","00100"],
  Z:["11111","00001","00010","00100","01000","10000","11111"],
  0:["01110","10001","10011","10101","11001","10001","01110"],
  1:["00100","01100","00100","00100","00100","00100","01110"],
  2:["01110","10001","00001","00010","00100","01000","11111"],
  3:["11110","00001","00001","01110","00001","00001","11110"],
  4:["00010","00110","01010","10010","11111","00010","00010"],
  5:["11111","10000","11110","00001","00001","10001","01110"],
  6:["00110","01000","10000","11110","10001","10001","01110"],
  7:["11111","00001","00010","00100","01000","01000","01000"],
  8:["01110","10001","10001","01110","10001","10001","01110"],
  9:["01110","10001","10001","01111","00001","00010","01100"],
  "%":["11001","11010","00010","00100","01000","01011","10011"],
  ".":["00000","00000","00000","00000","00000","01100","01100"],
  "+":["00000","00100","00100","11111","00100","00100","00000"],
  "-":["00000","00000","00000","11111","00000","00000","00000"],
  ",":["00000","00000","00000","00000","01100","00100","01000"],
  "'":["00100","00100","01000","00000","00000","00000","00000"],
  "!":["00100","00100","00100","00100","00100","00000","00100"],
  " ":["00000","00000","00000","00000","00000","00000","00000"],
};

export const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
export const textW = (s, px) => String(s).length * 6 * px - px;
export function textPath(str, x, y, px) {
  let d = "";
  [...String(str)].forEach((ch, i) => {
    const g = FONT[ch];
    if (!g) throw new Error(`missing glyph "${ch}"`);
    g.forEach((row, ry) => {
      for (let cx = 0; cx < 5; ) {
        if (row[cx] === "1") {
          let run = 1;
          while (row[cx + run] === "1") run++;
          d += rect(x + (i * 6 + cx) * px, y + ry * px, run * px, px);
          cx += run;
        } else cx++;
      }
    });
  });
  return d;
}
export const spritePath = (rows, x, y, u, ch = "X") =>
  rows.flatMap((r, ry) => [...r].map((c, cx) => (c === ch ? rect(x + cx * u, y + ry * u, u, u) : ""))).join("");
export const p = (color, d, extra = "") => `<path fill="${color}"${extra} d="${d}"/>`;
export const notch = (x, y, w, h, u) => rect(x + u, y, w - 2 * u, h) + rect(x, y + u, w, h - 2 * u);

// Pixel "bevel" frame: ink border, lilac ring, navy fill, light top edge, dark bottom edge.
export function frame(x, y, w, h, u) {
  return [
    p(C.ink, notch(x, y, w, h, u)),
    p(C.ring, notch(x + u, y + u, w - 2 * u, h - 2 * u, u)),
    p(C.fill, notch(x + 2 * u, y + 2 * u, w - 4 * u, h - 4 * u, u)),
    p(C.hi, rect(x + 3 * u, y + 2 * u, w - 6 * u, u)),
    p(C.lo, rect(x + 3 * u, y + h - 3 * u, w - 6 * u, u)),
  ].join("");
}

// Large dark panel with the shared ink + lilac border and cut corners (same border family as frame()).
export function panelFrame(x, y, w, h, u) {
  return [
    p(C.ink, notch(x, y, w, h, u)),
    p(C.ring, notch(x + u, y + u, w - 2 * u, h - 2 * u, u)),
    p(C.panel, notch(x + 2 * u, y + 2 * u, w - 4 * u, h - 4 * u, u)),
  ].join("");
}

export const STYLE = `<style>
.sp{fill:#fff1cf;opacity:0;animation:sp 3.2s steps(1) infinite}
@keyframes sp{0%{opacity:0}30%{opacity:1}45%{opacity:0}}
.bl{animation:bl 1.2s steps(1) infinite}
@keyframes bl{0%{opacity:1}50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`;
export const wrap = (w, h, label, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges" role="img" aria-label="${label}">\n${STYLE}\n${body}\n</svg>\n`;
export const write = (name, svg) => {
  const f = resolve(assets, name);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, svg);
  console.log(`wrote assets/${name} (${statSync(f).size} bytes)`);
};
