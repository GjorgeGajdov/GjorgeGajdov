// Generates assets/languages.svg (top languages as XP bars) and assets/stats.svg (player stats).
// Data: your PUBLIC GitHub repos (forks excluded) via the GitHub REST API. Only the public username
// is sent. Falls back to tools/.stats-cache.json when offline. Set GITHUB_TOKEN to lift the
// 60 requests/hour limit (the token is only sent to api.github.com).
// Usage: node tools/build-stats.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { C, FONT, root, rect, textW, textPath, p, notch, frame, panelFrame, wrap, write } from "./lib/pixel.mjs";

const CONFIG = {
  user: "gjorgegajdov",
  careerStart: "2015-11",   // first software job, from the CV -> LEVEL = full years since then
  topN: 5,
  colors: {
    TypeScript: "#5b8def", JavaScript: "#e6c453", CSS: "#e468b8", SCSS: "#c86bd8",
    HTML: "#ff7a4a", Shell: "#7ccf6f", Java: "#e5566b", Python: "#5ec8e8",
  },
  fallbackColor: "#9f8cff",
};
const cachePath = resolve(root, "tools", ".stats-cache.json");

// ---------- fetch ----------
async function gh(path) {
  const headers = { "user-agent": "profile-readme-builder", accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}
async function load() {
  try {
    const user = await gh(`/users/${CONFIG.user}`);
    const repos = (await gh(`/users/${CONFIG.user}/repos?per_page=100&type=owner`)).filter((r) => !r.fork && !r.archived);
    const bytes = {};
    for (const r of repos) {
      const langs = await gh(`/repos/${CONFIG.user}/${r.name}/languages`);
      for (const [k, v] of Object.entries(langs)) bytes[k] = (bytes[k] ?? 0) + v;
    }
    const data = { user: { created_at: user.created_at, public_repos: user.public_repos }, bytes, fetchedAt: new Date().toISOString() };
    writeFileSync(cachePath, JSON.stringify(data, null, 2));
    return data;
  } catch (e) {
    if (!existsSync(cachePath)) throw e;
    console.warn(`GitHub fetch failed (${e.message}); using cached data`);
    return JSON.parse(readFileSync(cachePath, "utf8"));
  }
}

const data = await load();
const total = Object.values(data.bytes).reduce((s, v) => s + v, 0);
const langs = Object.entries(data.bytes).sort((a, b) => b[1] - a[1]).slice(0, CONFIG.topN)
  .map(([name, b]) => ({ name, pct: (b / total) * 100 }));
const label = (s) => [...s.toUpperCase()].filter((c) => FONT[c]).join("").slice(0, 10);
const mix = (hex, t) => {
  const n = parseInt(hex.slice(1), 16), ch = (s) => Math.round(((n >> s) & 255) * (1 - t) + 255 * t);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
};

// ---------- shared panel header ----------
function panel(W, H, title) {
  const tpx = 4, tx = Math.round((W - textW(title, tpx)) / 2), tw = textW(title, tpx);
  return [
    panelFrame(0, 0, W, H, 6) + '<g transform="translate(0 10)">',
    p(C.dim, rect(60, 22, tx - 24 - 60, 4) + rect(tx + tw + 24, 22, W - 60 - (tx + tw + 24), 4)),
    p(C.amber, textPath(title, tx, 10, tpx)),
  ].join("\n");
}

// ---------- languages.svg ----------
{
  const W = 900, ROW = 44, TOP = 56, SEGS = 25, SEG_W = 16, SEG_GAP = 4, BAR_X = 250, BAR_H = 24;
  const H = TOP + langs.length * ROW + 36;
  let body = panel(W, H, "TOP LANGUAGES");
  langs.forEach((l, i) => {
    const y = TOP + i * ROW, color = CONFIG.colors[l.name] ?? CONFIG.fallbackColor;
    const filled = Math.max(1, Math.min(SEGS, Math.round((l.pct / 100) * SEGS)));
    let empty = "", full = "", shine = "", last = "";
    for (let s = 0; s < SEGS; s++) {
      const x = BAR_X + s * (SEG_W + SEG_GAP);
      if (s >= filled) empty += rect(x, y, SEG_W, BAR_H);
      else if (s === filled - 1) last = rect(x, y, SEG_W, BAR_H);
      else full += rect(x, y, SEG_W, BAR_H);
      if (s < filled) shine += rect(x, y, SEG_W, 4);
    }
    body += "\n" + [
      p(C.cream, textPath(label(l.name), 40, y + 2, 3)),
      p(C.fill, empty),
      p(color, full),
      `<path class="bl" fill="${color}" d="${last}"/>`,
      p(mix(color, 0.4), shine, ' opacity=".55"'),
      p(C.amber, textPath(`${l.pct.toFixed(1)}%`, 770, y + 2, 3)),
    ].join("\n");
  });
  write("languages.svg", wrap(W, H, "Top languages: " + langs.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(", "), body + "\n</g>"));
}

// ---------- stats.svg ----------
{
  const W = 900, TW = 206, TH = 104, GAP = 6, TOP = 56, u = 6;
  const H = TOP + TH + 36;
  const PAD = Math.round((W - (4 * TW + 3 * GAP)) / 2);
  const [y0, m0] = CONFIG.careerStart.split("-").map(Number);
  const now = new Date();
  const level = now.getFullYear() - y0 - (now.getMonth() + 1 < m0 ? 1 : 0);
  const tiles = [
    { k: "LEVEL", v: String(level), px: 6 },
    { k: "REPOS", v: String(data.user.public_repos), px: 6 },
    { k: "JOINED", v: String(new Date(data.user.created_at).getFullYear()), px: 6 },
    { k: "MAIN LANG", v: label(langs[0].name), px: 3 },
  ];
  let body = panel(W, H, "PLAYER STATS");
  tiles.forEach((t, i) => {
    const x = PAD + i * (TW + GAP), y = TOP;
    const kx = x + Math.round((TW - textW(t.k, 2)) / 2);
    const vx = x + Math.round((TW - textW(t.v, t.px)) / 2), vy = y + (t.px === 6 ? 40 : 52);
    body += "\n" + [
      frame(x, y, TW, TH, u),
      p(C.mute, textPath(t.k, kx, y + 18, 2)),
      p(C.ink, textPath(t.v, vx + (t.px === 6 ? 3 : 2), vy + (t.px === 6 ? 3 : 2), t.px), ' opacity=".55"'),
      p(C.amber, textPath(t.v, vx, vy, t.px)),
      `<path class="sp" style="animation-delay:-${(i * 0.8).toFixed(1)}s" fill="${C.cream}" d="${rect(x + TW - 30, y + 24, 6, 6)}"/>`,
    ].join("\n");
  });
  write("stats.svg", wrap(W, H, `Player stats: level ${level}, ${data.user.public_repos} public repos, main language ${langs[0].name}`, body + "\n</g>"));
}

console.log(langs.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(" | "));
