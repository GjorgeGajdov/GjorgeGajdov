// Generates the pixel-art UI pieces that match the night-room palette:
//   assets/btn-website.svg, assets/btn-linkedin.svg, assets/btn-email.svg  (menu buttons)
//   assets/inventory.svg                                                   (skills as inventory slots)
// Usage: node tools/build-badges.mjs
import { C, rect, textW, textPath, spritePath, p, notch, frame, panelFrame, wrap, write } from "./lib/pixel.mjs";

// =============== menu buttons ===============
const ICONS = {
  globe: ["..XXX..", ".X.X.X.", "XXXXXXX", "X..X..X", "XXXXXXX", ".X.X.X.", "..XXX.."],
  linkedin: ["XXXXXXX", "X.XXXXX", "XXXXXXX", "X.X...X", "X.X.X.X", "X.X.X.X", "XXXXXXX"].map((r) => r.replace(/\./g, "_")),
  mail: ["XXXXXXX", "X_XXX_X", "XX_X_XX", "XXX_XXX", "XXXXXXX", "XXXXXXX", "XXXXXXX"],
};
function button(file, icon, label, alt, phase) {
  const W = 200, H = 54, u = 3, px = 3;
  const content = 21 + 12 + textW(label, px);
  const x0 = Math.round((W - content) / 2 / u) * u;
  const rows = ICONS[icon];
  let iconSvg;
  if (icon === "globe") iconSvg = p(C.amber, spritePath(rows, x0, 15, u));
  else iconSvg = p(C.amber, spritePath(rows, x0, 15, u)); // "_" cells are the cut-outs (left empty)
  const body = [
    frame(0, 0, W, H, u),
    iconSvg,
    p(C.cream, textPath(label, x0 + 33, 15, px)),
    `<path class="sp" style="animation-delay:-${phase}s" fill="${C.cream}" d="${rect(W - 11, 9, 3, 3)}"/>`,
  ].join("\n");
  write(file, wrap(W, H, alt, body));
}
button("btn-website.svg", "globe", "WEBSITE", "Website: gjorgegajdov.com", 0);
button("btn-linkedin.svg", "linkedin", "LINKEDIN", "LinkedIn profile", 1.1);
button("btn-email.svg", "mail", "EMAIL", "Send an email", 2.2);

// =============== inventory (skills) ===============
const SKILLS = [
  { mono: "RE", label: "REACT", c: "#5ec8e8", t: "#17394d" },
  { mono: "NG", label: "ANGULAR", c: "#e5566b", t: "#4a1d2c" },
  { mono: "TS", label: "TYPESCRIPT", c: "#5b8def", t: "#1c2c5e" },
  { mono: "RX", label: "RXJS", c: "#e468b8", t: "#4a1f45" },
  { mono: "NO", label: "NODE", c: "#7ccf6f", t: "#1d3d2a" },
  { mono: "NE", label: "NESTJS", c: "#ff7a4a", t: "#4a2619" },
  { mono: "PG", label: "POSTGRES", c: "#8b9cf0", t: "#262b66" },
];
{
  const W = 900, SW = 112, SH = 96, GAP = 10, u = 6, TOP = 56;
  const PAD = Math.round((W - (7 * SW + 6 * GAP)) / 2);
  const H = TOP + SH + 8 + 14 + 16 + 20;
  const title = "INVENTORY", tpx = 4;
  const tx = Math.round((W - textW(title, tpx)) / 2);
  let body = [
    panelFrame(0, 0, W, H, u) + '<g transform="translate(0 10)">',
    p(C.dim, rect(60, 22, tx - 24 - 60, 4) + rect(tx + textW(title, tpx) + 24, 22, W - 60 - (tx + textW(title, tpx) + 24), 4)),
    p(C.amber, textPath(title, tx, 10, tpx)),
  ].join("\n");
  SKILLS.forEach((s, i) => {
    const x = PAD + i * (SW + GAP), y = TOP;
    const bx = x + 18, by = y + 18, bw = SW - 36, bh = 60;
    const mw = textW(s.mono, 6), mx = bx + Math.round((bw - mw) / 2 / 3) * 3, my = by + 9;
    body += "\n" + [
      frame(x, y, SW, SH, u),
      p(s.t, notch(bx, by, bw, bh, u)),
      p(C.ink, textPath(s.mono, mx + 3, my + 3, 6), ' opacity=".55"'),
      p(s.c, textPath(s.mono, mx, my, 6)),
      p(C.cream, textPath(s.label, x + Math.round((SW - textW(s.label, 2)) / 2), y + SH + 8, 2)),
      `<path class="sp" style="animation-delay:-${(i * 0.7).toFixed(1)}s" fill="${C.cream}" d="${rect(x + SW - 30, y + 24, 6, 6)}"/>`,
    ].join("\n");
  });
  write("inventory.svg", wrap(W, H, "Inventory of skills: " + SKILLS.map((s) => s.label).join(", "), body + "\n</g>"));
}

// =============== greeting (RPG dialogue box) ===============
// Variants: "none" (text only), "mug" (coffee mug with </>), "moon" (crescent moon).
function portraitRows(kind) {
  const g = Array.from({ length: 14 }, () => Array(14).fill("."));
  const set = (x, y, c) => { if (g[y]?.[x] !== undefined) g[y][x] = c; };
  if (kind === "moon") {
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
      const a = (x - 6.5) ** 2 + (y - 7) ** 2 <= 6.3 ** 2, b = (x - 9.2) ** 2 + (y - 5.6) ** 2 <= 5.2 ** 2;
      if (a && !b) set(x, y, "Y");
    }
    [[11, 2], [12, 8], [10, 12]].forEach(([x, y]) => set(x, y, "C"));
  } else {
    for (let y = 2; y <= 11; y++) for (let x = 1; x <= 10; x++) set(x, y, y === 2 || y === 11 || x === 1 || x === 10 ? "K" : "N");
    [[11, 4], [12, 4], [13, 5], [13, 6], [13, 7], [12, 8], [11, 8]].forEach(([x, y]) => set(x, y, "K"));
    [[3, 4], [2, 5], [3, 6], [6, 4], [5, 5], [4, 6], [7, 4], [8, 5], [7, 6]].forEach(([x, y]) => set(x, y, "L"));
    [[4, 0], [5, 1], [4, 1], [7, 0], [8, 1]].forEach(([x, y]) => set(x, y, "W"));
  }
  return g.map((r) => r.join(""));
}
function greeting(file, kind) {
  const W = 900, H = 132, u = 6;
  const line1 = "HI THERE, I'M GJORGE!", line2 = "SENIOR SOFTWARE ENGINEER";
  const hasIcon = kind !== "none";
  const px1 = hasIcon ? 5 : 6, px2 = 3, tx = hasIcon ? 150 : 42, y1 = hasIcon ? 34 : 26, y2 = hasIcon ? 82 : 84;
  const w1 = textW(line1, px1), w2 = textW(line2, px2);
  const col = { K: "#120d1a", N: "#2a2f6a", L: "#9f8cff", W: "#c9bdd9", Y: "#ffd35a", C: "#fff1cf" };
  const by = {};
  if (hasIcon) portraitRows(kind).forEach((row, ry) => [...row].forEach((c, cx) => {
    if (c !== ".") (by[c] ??= []).push(rect(30 + cx * u, 24 + ry * u, u, u));
  }));
  const iconSvg = Object.entries(by).map(([k, v]) => p(col[k], v.join(""), k === "W" || k === "C" ? ' class="bl"' : "")).join("");
  const arrow = ["XXXXX", ".XXX.", "..X.."];
  const arrowPath = arrow.flatMap((r, ry) => [...r].map((c, cx) => (c === "X" ? rect(W - 54 + cx * 5, 94 + ry * 5, 5, 5) : ""))).join("");
  const extraCss = `<style>
.t1{animation:t1 1.4s steps(21) .3s 1 both}.t2{animation:t2 1.2s steps(24) 1.8s 1 both}
@keyframes t1{from{width:0}}@keyframes t2{from{width:0}}
</style>`;
  const body = [
    frame(0, 0, W, H, u),
    hasIcon ? frame(18, 12, 108, 108, u) : "",
    iconSvg,
    `<clipPath id="c1"><rect class="t1" x="${tx}" y="0" width="${w1}" height="${H}"/></clipPath>`,
    `<clipPath id="c2"><rect class="t2" x="${tx}" y="0" width="${w2}" height="${H}"/></clipPath>`,
    `<g clip-path="url(#c1)">${p("#000", textPath(line1, tx + 3, y1 + 3, px1), ' opacity=".4"')}${p(C.cream, textPath(line1, tx, y1, px1))}</g>`,
    `<g clip-path="url(#c2)">${p(C.lilac, textPath(line2, tx, y2, px2))}</g>`,
    p(C.amber, arrowPath, ' class="bl"'),
  ].join("\n");
  write(file, wrap(W, H, "Hi there, I'm Gjorge! Senior Software Engineer.", body).replace("</style>", "</style>\n" + extraCss));
}
greeting("greeting.svg", "none");
