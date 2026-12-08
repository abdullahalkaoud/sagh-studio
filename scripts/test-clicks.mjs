// «صفحتي» test (SAG-120): read-only report of page visits and button clicks per test page.
// Reads the D1 database "sagh-clicks" through wrangler with Abdullah's own `npx wrangler login`:
// no API token or secret lives in this repo. Nothing is written.
//
//   node scripts/test-clicks.mjs            → last 14 days, from Cloudflare (remote)
//   node scripts/test-clicks.mjs 30         → last 30 days
//   node scripts/test-clicks.mjs 14 --local → the local copy used by `npx wrangler dev`

import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const local = args.includes("--local");
const days = Math.min(365, Math.max(1, parseInt(args.find((a) => /^\d+$/.test(a)) || "14", 10)));
const since = new Date(Date.now() + 3 * 3600_000 - (days - 1) * 86400_000).toISOString().slice(0, 10);

const sql = `SELECT slug, button, SUM(count) AS n FROM clicks WHERE day >= '${since}' GROUP BY slug, button ORDER BY slug, button`;
const npx = process.platform === "win32" ? "npx.cmd" : "npx";
let out;
try {
  out = execFileSync(npx, ["wrangler", "d1", "execute", "sagh-clicks", local ? "--local" : "--remote", "--json", "--command", sql], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    shell: process.platform === "win32",
  });
} catch (e) {
  console.error("wrangler failed. Did you run `npx wrangler login` and create the database (docs/test-pages-counter-ar.md)?");
  console.error(String(e.stderr || e.message).slice(0, 800));
  process.exit(1);
}
const rows = JSON.parse(out.slice(out.indexOf("[")))[0]?.results ?? [];
if (!rows.length) {
  console.log(`لا توجد أرقام منذ ${since}.`);
  process.exit(0);
}
const bySlug = new Map();
for (const r of rows) {
  if (!bySlug.has(r.slug)) bySlug.set(r.slug, {});
  bySlug.get(r.slug)[r.button] = r.n;
}
console.log(`آخر ${days} يوم (من ${since}، بتوقيت الرياض)\n`);
for (const [slug, b] of bySlug) {
  const views = b.view || 0;
  const clicks = Object.entries(b).filter(([k]) => k !== "view");
  const total = clicks.reduce((s, [, n]) => s + n, 0);
  const rate = views ? ` (${Math.round((total / views) * 100)}% من الزيارات)` : "";
  console.log(`/p/${slug}: ${views} زيارة، ${total} ضغطة${rate}`);
  for (const [k, n] of clicks) console.log(`   ${k}: ${n}`);
}
