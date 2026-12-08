// Cloudflare Worker: serves the built site (dist/, via the ASSETS binding) and
// handles GitHub login for the Decap CMS panel at /admin and for the dashboard at /admin/dashboard/.
//
//   /api/auth      → redirects to GitHub's OAuth screen (Decap CMS)
//   /api/callback  → swaps GitHub's code for a token and hands it to the CMS window
//                    (a state starting with "dash." belongs to the dashboard login instead, see below)
//
//   /admin/dashboard*  → the dashboard's static files, only with a valid sagh_dash session cookie
//   /api/dash/login    → GitHub login for the dashboard (scope read:user), then the session cookie
//   /api/dash/logout   → clears the session cookie
//   /api/dash/data     → the dashboard's numbers as JSON (session required)
//
// Needs two secrets on the Worker: GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET
// (from the "Sagh CMS" OAuth app on GitHub, whose redirect URI is <site>/api/callback).
// The dashboard also needs: DASH_SESSION_SECRET (32+ characters; missing = dashboard off),
// DASH_ALLOWED_USERS (GitHub logins, comma separated; empty = nobody), and for live leads
// BRIEF_READ_URL + BRIEF_READ_TOKEN (the client-brief Sheet's read endpoint). See admin/dashboard/README.md.

const STATE_COOKIE = "sagh_oauth_state";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/auth") return startLogin(url, env);
    if (url.pathname === "/api/callback") {
      if (isDashState(url.searchParams.get("state"))) return dashFinishLogin(request, url, env);
      return finishLogin(request, url, env);
    }
    if (isDashboardPath(url.pathname)) return dashPage(request, url, env);
    if (url.pathname === "/api/dash" || url.pathname.startsWith("/api/dash/")) return dashApi(request, url, env);
    return env.ASSETS.fetch(request);
  },
};

function startLogin(url, env) {
  if (!env.GITHUB_CLIENT_ID) return new Response("GITHUB_CLIENT_ID is not set on the Worker", { status: 500 });
  const state = crypto.randomUUID();
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", `${url.origin}/api/callback`);
  authorize.searchParams.set("scope", url.searchParams.get("scope") || "repo");
  authorize.searchParams.set("state", state);
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorize.toString(),
      "Set-Cookie": `${STATE_COOKIE}=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}

async function finishLogin(request, url, env) {
  const cookie = request.headers.get("Cookie") || "";
  const expected = cookie.match(new RegExp(`${STATE_COOKIE}=([^;]+)`))?.[1];
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");

  if (!code || !state || state !== expected) {
    return handoff("error", { message: "Login expired or was tampered with. Close this window and try again." });
  }

  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "sagh-cms" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/api/callback`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.access_token) {
    return handoff("error", { message: data.error_description || "GitHub did not return a token." });
  }
  return handoff("success", { token: data.access_token, provider: "github" });
}

// Decap's login popup protocol: announce "authorizing:github", wait for the CMS window
// to answer, then post "authorization:github:<status>:<json>" back to that origin only.
function handoff(status, payload) {
  const message = `authorization:github:${status}:${JSON.stringify(payload)}`;
  const html = `<!doctype html><meta charset="utf-8"><title>Sagh CMS</title>
<p style="font-family:system-ui;padding:24px">${status === "success" ? "Logged in. You can close this window." : "Login failed. Close this window and try again."}</p>
<script>
  (function () {
    var message = ${JSON.stringify(message)};
    function reply(e) {
      if (e.origin !== window.location.origin) return;
      window.opener.postMessage(message, e.origin);
      window.removeEventListener("message", reply);
    }
    window.addEventListener("message", reply);
    if (window.opener) window.opener.postMessage("authorizing:github", window.location.origin);
  })();
</script>`;
  return new Response(html, {
    status: status === "success" ? 200 : 400,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": `${STATE_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
    },
  });
}

// ---------------------------------------------------------------------------------------------
// Dashboard (card SAG-125). Same GitHub OAuth app and the same /api/callback as the CMS; the two
// logins are told apart by the OAuth state: the dashboard's starts with "dash." and is checked
// against its own cookie (sagh_dash_state), so the CMS flow above is untouched. The GitHub token
// is used once to read the login name and is then dropped; only a signed session cookie is kept.

const DASH_STATE_PREFIX = "dash.";
const DASH_STATE_COOKIE = "sagh_dash_state";
const SESSION_COOKIE = "sagh_dash";
const SESSION_SECONDS = 8 * 60 * 60;
const DASH_HOME = "/admin/dashboard/";
const SHEET_TIMEOUT_MS = 8000;
const SHEET_CACHE_MS = 60 * 1000;
const SHEET_DAYS = 180; // leads received in the last 180 days
const SHEET_PAGE = 200; // the read endpoint's maximum per call
const SHEET_MAX_PAGES = 5;
const DASH_HEADERS = { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" };

const isDashState = (state) => typeof state === "string" && state.startsWith(DASH_STATE_PREFIX);

// Decoded, lower-cased, repeated slashes collapsed, so /admin//Dashboard or %64 tricks still count.
function isDashboardPath(pathname) {
  let p = pathname;
  try { p = decodeURIComponent(pathname); } catch { /* keep the raw path */ }
  p = p.replace(/\\/g, "/").replace(/\/{2,}/g, "/").toLowerCase();
  return p.startsWith("/admin/dashboard");
}

function dashSecret(env) {
  const s = env.DASH_SESSION_SECRET;
  return typeof s === "string" && s.length >= 32 ? s : null;
}

function allowedUsers(env) {
  return String(env.DASH_ALLOWED_USERS || "")
    .split(",").map((u) => u.trim().toLowerCase()).filter(Boolean);
}

const isAllowed = (env, login) => typeof login === "string" && allowedUsers(env).includes(login.toLowerCase());

const withDashHeaders = (headers = {}) => ({ ...DASH_HEADERS, ...headers });

const jsonResponse = (status, body, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: withDashHeaders({ "Content-Type": "application/json; charset=utf-8", ...headers }),
  });

const textPage = (status, html, headers = {}) =>
  new Response(`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Sagh dashboard</title>
<p style="font-family:system-ui;padding:24px">${html}</p>`, {
    status,
    headers: withDashHeaders({ "Content-Type": "text/html; charset=utf-8", ...headers }),
  });

const offResponse = (url) =>
  url.pathname.startsWith("/api/dash/")
    ? jsonResponse(503, { error: "dashboard_off" })
    : textPage(503, "The dashboard is switched off.");

function readCookie(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  for (const part of cookie.split(";")) {
    const eq = part.indexOf("=");
    if (eq !== -1 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

// Only paths inside the dashboard are accepted as the place to return to after login.
function safeNext(next) {
  if (typeof next !== "string" || !next.startsWith("/admin/dashboard")) return DASH_HOME;
  if (/[\\\s]|\/\/|%2f|%5c/i.test(next) || next.length > 300) return DASH_HOME;
  return next;
}

// ---- session cookie: base64url(JSON {login, exp}) + "." + base64url(HMAC-SHA256 of the first part)

const enc = new TextEncoder();

function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(text) {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  try {
    const s = atob(text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4));
    return Uint8Array.from(s, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

const hmacKey = (secret) =>
  crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

async function signSession(secret, login, now = Date.now()) {
  const body = b64url(enc.encode(JSON.stringify({ login, exp: Math.floor(now / 1000) + SESSION_SECONDS })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(body)));
  return `${body}.${b64url(sig)}`;
}

// The login of a valid, unexpired session whose user is still on the allow-list; otherwise null.
async function readSession(request, env) {
  const secret = dashSecret(env);
  const value = readCookie(request, SESSION_COOKIE);
  if (!secret || !value) return null;
  const parts = value.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const sigBytes = fromB64url(sig);
  const bodyBytes = fromB64url(body);
  if (!sigBytes || !bodyBytes) return null;
  // crypto.subtle.verify compares in constant time
  if (!(await crypto.subtle.verify("HMAC", await hmacKey(secret), sigBytes, enc.encode(body)))) return null;
  let data;
  try { data = JSON.parse(new TextDecoder().decode(bodyBytes)); } catch { return null; }
  if (!data || typeof data.login !== "string" || typeof data.exp !== "number") return null;
  if (data.exp * 1000 <= Date.now()) return null;
  return isAllowed(env, data.login) ? data.login : null;
}

const sessionCookie = (value) =>
  `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`;
const clearSessionCookie = `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
const clearDashStateCookie = `${DASH_STATE_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

// ---- pages and endpoints ---------------------------------------------------------------------

async function dashPage(request, url, env) {
  if (!dashSecret(env)) return offResponse(url);
  if (!(await readSession(request, env))) {
    const next = safeNext(url.pathname + url.search);
    return new Response(null, {
      status: 302,
      headers: withDashHeaders({ Location: `/api/dash/login?next=${encodeURIComponent(next)}` }),
    });
  }
  const res = await env.ASSETS.fetch(request);
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(DASH_HEADERS)) out.headers.set(k, v);
  out.headers.set("X-Frame-Options", "DENY");
  out.headers.set("Referrer-Policy", "same-origin");
  return out;
}

async function dashApi(request, url, env) {
  const path = url.pathname;
  if (path === "/api/dash/logout") {
    return new Response(null, { status: 302, headers: withDashHeaders({ Location: "/", "Set-Cookie": clearSessionCookie }) });
  }
  if (!dashSecret(env)) return offResponse(url);
  if (path === "/api/dash/login") return dashStartLogin(request, url, env);
  if (path === "/api/dash/data") {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return jsonResponse(405, { error: "method_not_allowed" }, { Allow: "GET, HEAD" });
    }
    if (!(await readSession(request, env))) return jsonResponse(401, { error: "unauthorized" });
    return jsonResponse(200, await dashData(env));
  }
  return jsonResponse(404, { error: "not_found" });
}

async function dashStartLogin(request, url, env) {
  const next = safeNext(url.searchParams.get("next"));
  if (await readSession(request, env)) {
    return new Response(null, { status: 302, headers: withDashHeaders({ Location: next }) });
  }
  if (!env.GITHUB_CLIENT_ID) return textPage(500, "GITHUB_CLIENT_ID is not set on the Worker");
  const state = DASH_STATE_PREFIX + crypto.randomUUID();
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", `${url.origin}/api/callback`);
  authorize.searchParams.set("scope", "read:user");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("allow_signup", "false");
  return new Response(null, {
    status: 302,
    headers: withDashHeaders({
      Location: authorize.toString(),
      "Set-Cookie": `${DASH_STATE_COOKIE}=${state}|${encodeURIComponent(next)}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    }),
  });
}

async function dashFinishLogin(request, url, env) {
  const fail = (status, html) => textPage(status, html, { "Set-Cookie": clearDashStateCookie });
  const secret = dashSecret(env);
  if (!secret) return offResponse(url);

  const saved = readCookie(request, DASH_STATE_COOKIE) || "";
  const bar = saved.indexOf("|");
  const expected = bar === -1 ? saved : saved.slice(0, bar);
  let next = DASH_HOME;
  if (bar !== -1) {
    try { next = safeNext(decodeURIComponent(saved.slice(bar + 1))); } catch { /* keep the default */ }
  }
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (!code || !state || !expected || state !== expected) {
    return fail(400, 'Login expired or was tampered with. <a href="/api/dash/login">Try again</a>.');
  }

  let login = null;
  try {
    const res = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "sagh-dashboard" },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/callback`,
      }),
    });
    const token = (await res.json().catch(() => ({}))).access_token;
    if (token) {
      const user = await fetch("https://api.github.com/user", {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "sagh-dashboard" },
      });
      if (user.ok) {
        const who = (await user.json().catch(() => ({}))).login;
        login = typeof who === "string" && who ? who : null;
      }
    }
    // the token goes out of scope here: it is never stored or sent to the browser
  } catch {
    login = null;
  }
  if (!login) return fail(502, 'GitHub login did not complete. <a href="/api/dash/login">Try again</a>.');
  if (!isAllowed(env, login)) return fail(403, "This GitHub account is not allowed to open the dashboard.");

  const headers = new Headers(withDashHeaders({ Location: next }));
  headers.append("Set-Cookie", sessionCookie(await signSession(secret, login)));
  headers.append("Set-Cookie", clearDashStateCookie);
  return new Response(null, { status: 302, headers });
}

// ---- data ------------------------------------------------------------------------------------

let sheetCache = null; // { at, key, leads }: this isolate's memory only, for at most SHEET_CACHE_MS

async function dashData(env) {
  const briefs = await readBriefs(env);
  return {
    generated_at: new Date().toISOString(),
    sources: {
      briefs: { status: briefs.status, count: briefs.leads.length },
      deals: { status: "demo" },
      kanban: { status: "not_connected" },
      hafiztha: { status: "not_connected" },
    },
    leads: briefs.leads,
  };
}

async function readBriefs(env) {
  const base = env.BRIEF_READ_URL, token = env.BRIEF_READ_TOKEN;
  if (!base || !token) return { status: "not_configured", leads: [] };
  const key = `${base}\n${token}`;
  if (sheetCache && sheetCache.key === key && Date.now() - sheetCache.at < SHEET_CACHE_MS) {
    return { status: "live", leads: sheetCache.leads };
  }
  try {
    const leads = await fetchBriefRows(base, token);
    sheetCache = { at: Date.now(), key, leads };
    return { status: "live", leads };
  } catch {
    return { status: "error", leads: [] }; // no detail: a reason could carry the URL or the token
  }
}

// Riyadh is UTC+3 all year; the read endpoint compares "yyyy-MM-dd HH:mm:ss" text in Riyadh time.
const riyadhTime = (ms) => new Date(ms + 3 * 60 * 60 * 1000).toISOString().slice(0, 19).replace("T", " ");

async function fetchBriefRows(base, token) {
  const endpoint = new URL(base);
  if (endpoint.protocol !== "https:") throw new Error("not https");
  const signal = AbortSignal.timeout(SHEET_TIMEOUT_MS); // one budget for all pages together
  const since = riyadhTime(Date.now() - SHEET_DAYS * 24 * 60 * 60 * 1000);
  const rows = [];
  let afterRef = "";
  for (let page = 0; page < SHEET_MAX_PAGES; page++) {
    const u = new URL(endpoint);
    u.searchParams.set("token", token);
    u.searchParams.set("limit", String(SHEET_PAGE));
    if (afterRef) u.searchParams.set("after_ref", afterRef);
    else u.searchParams.set("since", since);
    // Apps Script answers with a redirect to googleusercontent.com, which fetch follows
    const res = await fetch(u.toString(), { signal, redirect: "follow", headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("http");
    const data = await res.json();
    if (!data || data.ok !== true || !Array.isArray(data.rows)) throw new Error("bad reply");
    rows.push(...data.rows);
    if (!data.more || !data.rows.length) break;
    afterRef = String(data.rows[data.rows.length - 1].ref || "");
    if (!afterRef) break;
  }
  return rows.map(toLead).reverse(); // the endpoint gives oldest first; the dashboard shows newest first
}

// Allow-list of fields: no phone, no email, no free-text answers, no raw payload, no page URL.
function toLead(row) {
  const r = row && typeof row === "object" ? row : {};
  const a = r.answers && typeof r.answers === "object" ? r.answers : {};
  const text = (v) => (typeof v === "string" ? v : v == null ? "" : String(v)).slice(0, 200);
  const lastContact = text(r.last_contact);
  return {
    ref: text(r.ref),
    received_at: text(r.received_at),
    lang: text(r.lang),
    name: text(a.name),
    project_name: text(a.project_name),
    services: text(a.services),
    budget: text(a.budget),
    timeline: text(a.timeline),
    source: text(a.source),
    status: lastContact ? "contacted" : "new",
    last_contact: lastContact,
  };
}

// For the tests: start a case with an empty cache.
export function _resetDashCache() {
  sheetCache = null;
}
