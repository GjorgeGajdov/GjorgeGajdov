// Builds assets/room.svg from the pixel-art room (assets/room.png, produced by tools/pixelize.mjs)
// and layers tiny code-driven animations on top:
//   twinkling stars, scrolling code on the laptop, flickering lamp glow, dog breathing, floating Zs.
// The result gets the same 1-pixel corner cuts and ink/lilac frame as every other panel.
// Usage: node tools/build-room.mjs
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { root } from "./lib/pixel.mjs";
import { readPng8 } from "./lib/png8.mjs";

const pngPath = resolve(root, "assets", "room.png");
const img = readPng8(pngPath);
const W = img.w, H = img.h;                    // logical pixels
const SCALE = 1.5;                             // display = 1.5 x logical (888 px wide for 592)
const N = Math.round((6 * W) / 900);           // one UI "pixel" (6px at 900px wide) in logical units
const b64 = readFileSync(pngPath).toString("base64");

const px = (x, y, w = 1, h = 1) => `M${x} ${y}h${w}v${h}h${-w}z`;
const poly = (x, y, w, h, n) =>
  `M${x + n} ${y}H${x + w - n}V${y + n}H${x + w}V${y + h - n}H${x + w - n}V${y + h}H${x + n}V${y + h - n}H${x}V${y + n}H${x + n}Z`;

let seed = 5;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------- twinkling stars (positions inside the window sky, clear of the moon) ----------
// Most stars stay put and only vary in brightness; a few stronger ones get a pulsing plus-shaped glow;
// two fade completely in and out now and then.
const steady = [[205, 46], [262, 41], [290, 84], [340, 100], [222, 92], [300, 114], [470, 96], [335, 40], [192, 74]];
const strong = [[236, 62], [318, 50], [455, 64]];
const blink = [[250, 106], [356, 66]];
const dly = (i, k) => `animation-delay:-${((i * 1.37) % k).toFixed(2)}s;animation-duration:${(3 + (i % 4) * 0.9).toFixed(1)}s`;
const starSvg = [
  ...steady.map(([x, y], i) => `<path class="st" style="${dly(i, 4)}" d="${px(x, y, 2, 2)}"/>`),
  ...strong.map(([x, y], i) =>
    `<g style="${dly(i + 3, 4)}" class="sg"><path class="st" style="${dly(i + 3, 4)}" d="${px(x, y, 2, 2)}"/>` +
    `<path class="ga" style="${dly(i + 3, 4)}" d="${px(x - 2, y, 2, 2)}${px(x + 2, y, 2, 2)}${px(x, y - 2, 2, 2)}${px(x, y + 2, 2, 2)}"/></g>`),
  ...blink.map(([x, y], i) => `<path class="tw" style="animation-delay:-${(i * 5.3).toFixed(1)}s;animation-duration:${(9 + i * 3).toFixed(0)}s" d="${px(x, y, 2, 2)}"/>`),
].join("");

// ---------- an occasional comet across the sky (left of the moon) ----------
const FRAMES = 12, DX = 120, DY = 52, CYCLE = 14;
const cometSteps = Array.from({ length: FRAMES }, (_, i) => {
  const t = (1 + (i * 7) / FRAMES).toFixed(2); // visible between 1% and 8% of the cycle
  return `${t}%{opacity:1;transform:translate(${Math.round((i * DX) / (FRAMES - 1))}px,${Math.round((i * DY) / (FRAMES - 1))}px)}`;
}).join("");
const cometTail = [[0, 0, 3], [-5, -2, 3], [-10, -4, 2], [-15, -6, 2], [-20, -8, 1.5], [-25, -10, 1.5]]
  .map(([x, y, s], i) => `<path fill="#e8e4ff" opacity="${(1 - i * 0.15).toFixed(2)}" d="${px(212 + x, 40 + y, s, s)}"/>`).join("");

// ---------- steam rising from the mug ----------
const wisp = [".X.", "X..", ".X.", "..X", ".X."];
const wispPath = (ox, oy) => wisp.flatMap((r, y) => [...r].map((c, x) => (c === "X" ? px(ox + x * 2, oy + y * 2, 2, 2) : ""))).join("");
const steam = [[226, 195, 0], [234, 193, 1.4]].map(([x, y, d]) =>
  `<path class="sm" style="animation-delay:-${d}s" d="${wispPath(x, y)}"/>`).join("");

// ---------- laptop screen: redraw the code so it can scroll ----------
const SC = { x: 93, y: 176, w: 90, h: 48 };
const screenBg = img.modeColor(SC.x + 2, SC.y + 2, SC.x + SC.w - 2, SC.y + SC.h - 2);
const colors = ["#5fae7d", "#4a7fd6", "#e8826a", "#e0c455", "#8d86d9"];
const codeLines = Array.from({ length: 9 }, () => {
  let x = Math.floor(rnd() * 3) * 5; const segs = [];
  for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) {
    const len = 7 + Math.floor(rnd() * 18);
    if (x + len > SC.w - 24) break;
    segs.push([x, len, colors[Math.floor(rnd() * colors.length)]]);
    x += len + 3;
  }
  return segs;
});
function codeFrame(offset) {
  const byColor = {};
  const add = (c, d) => (byColor[c] = (byColor[c] ?? "") + d);
  [["#e8826a", 3], ["#e0c455", 7], ["#5fae7d", 11]].forEach(([c, dx]) => add(c, px(SC.x + dx, SC.y + 2, 2, 2)));
  for (let k = 0; k < 6; k++) {
    const y = SC.y + 9 + k * 6;
    add("#5a5486", px(SC.x + 4, y, 3, 3));
    codeLines[(k + offset) % codeLines.length].forEach(([x, len, c]) => add(c, px(SC.x + 14 + x, y, len, 3)));
  }
  return Object.entries(byColor).map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("");
}
const cursor = px(SC.x + 14 + 38, SC.y + 9 + 5 * 6, 3, 3);

// ---------- floating Zs above the dog ----------
const Z3 = ["XXX", ".X.", "XXX"], Z4 = ["XXXX", "..X.", ".X..", "XXXX"], Z5 = ["XXXXX", "...X.", "..X..", ".X...", "XXXXX"];
const zu = 2;
const zPath = (g, ox, oy) => g.flatMap((r, y) => [...r].map((c, x) => (c === "X" ? px(ox + x * zu, oy + y * zu, zu, zu) : ""))).join("");
const zs = [[Z3, 0], [Z4, 1.6], [Z5, 3.2]].map(([g, d]) =>
  `<path class="zz" style="animation-delay:-${d}s" d="${zPath(g, 398, 186)}"/>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * SCALE}" height="${H * SCALE}" shape-rendering="crispEdges" role="img" aria-label="Pixel-art night room: a laptop with code and a mug on a desk under a lamp, a moonlit window, and a white dog sleeping on its bed.">
<style>
.tw{fill:#dfe3ff;opacity:0;animation:tw 9s steps(1) infinite}
@keyframes tw{0%{opacity:0}40%{opacity:.95}70%{opacity:0}}
.st{fill:#dfe3ff;opacity:.8;animation:st 4s steps(1) infinite}
@keyframes st{0%{opacity:.6}25%{opacity:1}45%{opacity:.7}70%{opacity:.45}85%{opacity:.9}}
.ga{fill:#dfe3ff;opacity:.35;animation:ga 3.2s steps(1) infinite}
@keyframes ga{0%{opacity:.25}30%{opacity:.55}60%{opacity:.18}80%{opacity:.42}}
.lamp{fill:url(#lg);animation:lf 3.4s steps(1) infinite}
@keyframes lf{0%{opacity:.5}20%{opacity:.8}45%{opacity:.45}70%{opacity:.75}85%{opacity:.6}}
.br{animation:br 3.6s steps(1) infinite}
@keyframes br{0%{transform:translateY(0)}50%{transform:translateY(-1px)}}
.zz{fill:#d9cff0;opacity:0;animation:zz 4.8s steps(8) infinite}
@keyframes zz{0%{opacity:0;transform:translate(0,0)}12%{opacity:.95}70%{opacity:.7}100%{opacity:0;transform:translate(14px,-26px)}}
.ca{animation:ca 1.8s steps(1) infinite}.cb{animation:cb 1.8s steps(1) infinite}
@keyframes ca{0%{opacity:1}50%{opacity:0}}@keyframes cb{0%{opacity:0}50%{opacity:1}}
.cu{fill:#e8e4ff;animation:ca .9s steps(1) infinite}
.sm{fill:#cfc8e6;opacity:0;animation:sm 2.8s steps(7) infinite}
@keyframes sm{0%{opacity:0;transform:translate(0,0)}15%{opacity:.85}45%{transform:translate(1px,-5px)}75%{transform:translate(-1px,-10px);opacity:.5}100%{opacity:0;transform:translate(0,-14px)}}
.cm{opacity:0;animation:cm ${CYCLE}s steps(1) infinite;animation-delay:-${CYCLE - 3}s}
@keyframes cm{0%{opacity:0;transform:translate(0,0)}${cometSteps}9%,100%{opacity:0;transform:translate(${DX}px,${DY}px)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.tw,.zz,.cb,.sm,.cm{opacity:0}.lamp{opacity:.5}}
</style>
<defs>
<image id="room" width="${W}" height="${H}" style="image-rendering:pixelated" href="data:image/png;base64,${b64}"/>
<radialGradient id="lg"><stop offset="0" stop-color="#ffb347" stop-opacity=".22"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<clipPath id="cut"><path d="${poly(0, 0, W, H, N)}"/></clipPath>
<clipPath id="dogclip"><rect x="436" y="204" width="132" height="68"/></clipPath>
</defs>
<g clip-path="url(#cut)">
<use href="#room"/>
<circle class="lamp" cx="72" cy="163" r="62"/>
<g>${starSvg}</g>
<g class="cm">${cometTail}</g>
<g>${steam}</g>
<rect x="${SC.x}" y="${SC.y}" width="${SC.w}" height="${SC.h}" fill="${screenBg}"/>
<g class="ca">${codeFrame(0)}</g>
<g class="cb">${codeFrame(1)}</g>
<path class="cu" d="${cursor}"/>
<g clip-path="url(#dogclip)"><g class="br"><use href="#room"/></g></g>
<g>${zs}</g>
</g>
<path fill-rule="evenodd" fill="#0a0a1f" d="${poly(0, 0, W, H, N)}${poly(N, N, W - 2 * N, H - 2 * N, N)}"/>
<path fill-rule="evenodd" fill="#3b3a7a" d="${poly(N, N, W - 2 * N, H - 2 * N, N)}${poly(2 * N, 2 * N, W - 4 * N, H - 4 * N, N)}"/>
</svg>
`;

const out = resolve(root, "assets", "room.svg");
writeFileSync(out, svg);
console.log(`wrote ${out} (${statSync(out).size} bytes), ${W}x${H}, corner cut ${N}, screen bg ${screenBg}`);
