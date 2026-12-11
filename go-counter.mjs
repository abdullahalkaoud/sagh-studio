// «صفحتي» two-week test (SAG-120): /p/<slug> static pages + /go/<slug>/<button>?to=… click counter.
// Used by worker.js; tested by test/go-counter.test.mjs (node --test).

// ---------- «صفحتي» test pages + click counter ----------

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const BUTTON_RE = /^[a-z0-9](?:[a-z0-9-]{0,18}[a-z0-9])?$/;
const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|preview|headless|lighthouse|curl|wget|python|monitor/i;

// Allow-list for redirect targets: WhatsApp chats and Google Maps only (no open redirect).
export function allowedTarget(raw) {
  if (!raw || raw.length > 2000) return null;
  let u;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
  const h = u.hostname.toLowerCase();
  const p = u.pathname;
  const ok =
    (h === "wa.me" && /^\/\d{6,15}\/?$/.test(p)) ||
    (h === "api.whatsapp.com" && p === "/send") ||
    h === "maps.google.com" ||
    h === "maps.app.goo.gl" ||
    ((h === "google.com" || h === "www.google.com") && p.startsWith("/maps")) ||
    (h === "goo.gl" && p.startsWith("/maps"));
  return ok ? u.toString() : null;
}

// Riyadh day (UTC+3, no DST)
export const riyadhDay = (ms = Date.now()) => new Date(ms + 3 * 3600_000).toISOString().slice(0, 10);

async function count(env, slug, button) {
  if (!env.CLICKS) return;
  await env.CLICKS.prepare(
    `INSERT INTO clicks (day, slug, button, count) VALUES (?1, ?2, ?3, 1)
     ON CONFLICT (day, slug, button) DO UPDATE SET count = count + 1`,
  )
    .bind(riyadhDay(), slug, button)
    .run();
}

function isBot(request) {
  const ua = request.headers.get("User-Agent") || "";
  return !ua || BOT_RE.test(ua);
}

// Does dist/p/<slug>/ exist? Stops random URLs from filling the table.
async function pageExists(env, url, slug) {
  const res = await env.ASSETS.fetch(new Request(new URL(`/p/${slug}/`, url.origin), { method: "HEAD" }));
  return res.ok;
}

export async function goClick(request, url, env, ctx) {
  const [, , slug, button, ...rest] = url.pathname.split("/");
  const dest = allowedTarget(url.searchParams.get("to"));
  if (rest.length || !SLUG_RE.test(slug || "") || !BUTTON_RE.test(button || "") || !dest) {
    return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
  }
  if (!isBot(request) && (await pageExists(env, url, slug))) {
    ctx.waitUntil(count(env, slug, button).catch((e) => console.error("count failed", e)));
  }
  return new Response(null, {
    status: 302,
    headers: { Location: dest, "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" },
  });
}

export async function testPage(request, url, env, ctx) {
  const res = await env.ASSETS.fetch(request);
  const out = new Response(res.body, res);
  out.headers.set("X-Robots-Tag", "noindex, nofollow");
  const slug = url.pathname.split("/")[2] || "";
  const isHtml = (res.headers.get("Content-Type") || "").includes("text/html");
  if (res.status === 200 && isHtml && request.method === "GET" && SLUG_RE.test(slug) && !isBot(request)) {
    ctx.waitUntil(count(env, slug, "view").catch((e) => console.error("count failed", e)));
  }
  return out;
}
