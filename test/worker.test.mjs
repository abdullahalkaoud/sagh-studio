// Tests for worker.js (card SAG-125). Run from the repo root:  node --test
// No dependencies: Node 20+ has fetch, Request, Response and crypto.subtle built in.
// GitHub and the Google Sheet are never called: global fetch is replaced by a stub in every test.
// All values below are made up for the tests.

import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const workerPath = process.env.WORKER_PATH || new URL("../worker.js", import.meta.url).href;
const mod = await import(workerPath);
const worker = mod.default;

const ORIGIN = "https://example.test";
const SECRET = "test-session-secret-0123456789abcdef"; // 36 chars, test only
const SHEET_URL = "https://sheet.example.test/exec";
const SHEET_TOKEN = "test-read-token-not-real-000000";

const baseEnv = (extra = {}) => ({
  GITHUB_CLIENT_ID: "test-client-id",
  GITHUB_CLIENT_SECRET: "test-client-secret",
  DASH_SESSION_SECRET: SECRET,
  DASH_ALLOWED_USERS: "Alice-Test, bob-test",
  ASSETS: {
    calls: [],
    async fetch(req) {
      this.calls.push(new URL(req.url).pathname);
      return new Response("<!doctype html><title>asset</title>", {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" },
      });
    },
  },
  ...extra,
});

const req = (path, init = {}) => new Request(ORIGIN + path, init);
const withCookie = (path, cookie, init = {}) => req(path, { ...init, headers: { Cookie: cookie, ...(init.headers || {}) } });

let realFetch, realUUID, fetchCalls;
function stubFetch(handler) {
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    fetchCalls.push({ url, init });
    return handler(url, init);
  };
}

beforeEach(() => {
  realFetch = globalThis.fetch;
  realUUID = crypto.randomUUID;
  fetchCalls = [];
  crypto.randomUUID = () => "00000000-0000-4000-8000-000000000000";
  stubFetch(() => { throw new Error("unexpected network call"); });
  if (mod._resetDashCache) mod._resetDashCache();
});
afterEach(() => {
  globalThis.fetch = realFetch;
  crypto.randomUUID = realUUID;
});

// ---- helpers to make session cookies the same way the Worker does ---------------------------

const b64url = (buf) => Buffer.from(buf).toString("base64url");
async function makeSession(payload, secret = SECRET) {
  const body = b64url(JSON.stringify(payload));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return `sagh_dash=${body}.${b64url(new Uint8Array(sig))}`;
}
const inHours = (h) => Math.floor(Date.now() / 1000) + h * 3600;
const validSession = () => makeSession({ login: "alice-test", exp: inHours(1) });

function assertNoindex(res) {
  assert.equal(res.headers.get("X-Robots-Tag"), "noindex, nofollow");
  assert.equal(res.headers.get("Cache-Control"), "no-store");
}

// =============================================================================================
// 1. Decap CMS login: must behave exactly as before
// =============================================================================================

const CMS_STATE = "00000000-0000-4000-8000-000000000000";

function cmsHandoffBody(status, payload) {
  const message = `authorization:github:${status}:${JSON.stringify(payload)}`;
  return `<!doctype html><meta charset="utf-8"><title>Sagh CMS</title>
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
}

test("CMS /api/auth redirects to GitHub with scope repo and a plain UUID state", async () => {
  const res = await worker.fetch(req("/api/auth?provider=github&site_id=example.test&scope=repo"), baseEnv());
  assert.equal(res.status, 302);
  assert.equal(
    res.headers.get("Location"),
    "https://github.com/login/oauth/authorize?client_id=test-client-id&redirect_uri=https%3A%2F%2Fexample.test%2Fapi%2Fcallback&scope=repo&state=" + CMS_STATE,
  );
  assert.equal(res.headers.get("Set-Cookie"), `sagh_oauth_state=${CMS_STATE}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
  assert.equal(res.headers.get("X-Robots-Tag"), null, "CMS responses keep their old headers");
});

test("CMS /api/auth without a client id is a 500 as before", async () => {
  const res = await worker.fetch(req("/api/auth"), baseEnv({ GITHUB_CLIENT_ID: "" }));
  assert.equal(res.status, 500);
  assert.equal(await res.text(), "GITHUB_CLIENT_ID is not set on the Worker");
});

test("CMS /api/callback success hands the token to the CMS window (same page, same cookie)", async () => {
  stubFetch((url, init) => {
    assert.equal(url, "https://github.com/login/oauth/access_token");
    assert.deepEqual(JSON.parse(init.body), {
      client_id: "test-client-id", client_secret: "test-client-secret", code: "c1", redirect_uri: ORIGIN + "/api/callback",
    });
    assert.equal(init.headers["User-Agent"], "sagh-cms");
    return Response.json({ access_token: "gho_test_token" });
  });
  const res = await worker.fetch(withCookie(`/api/callback?code=c1&state=${CMS_STATE}`, `sagh_oauth_state=${CMS_STATE}`), baseEnv());
  assert.equal(res.status, 200);
  assert.equal(await res.text(), cmsHandoffBody("success", { token: "gho_test_token", provider: "github" }));
  assert.equal(res.headers.get("Content-Type"), "text/html; charset=utf-8");
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  assert.equal(res.headers.get("Set-Cookie"), "sagh_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  assert.equal(fetchCalls.length, 1, "CMS flow does not call api.github.com/user");
});

test("CMS /api/callback with a wrong state fails the same way and calls nobody", async () => {
  const res = await worker.fetch(withCookie(`/api/callback?code=c1&state=${CMS_STATE}`, "sagh_oauth_state=other"), baseEnv());
  assert.equal(res.status, 400);
  assert.equal(await res.text(), cmsHandoffBody("error", { message: "Login expired or was tampered with. Close this window and try again." }));
  assert.equal(fetchCalls.length, 0);
});

test("CMS /api/callback when GitHub returns no token", async () => {
  stubFetch(() => Response.json({ error_description: "bad code" }));
  const res = await worker.fetch(withCookie(`/api/callback?code=c1&state=${CMS_STATE}`, `sagh_oauth_state=${CMS_STATE}`), baseEnv());
  assert.equal(res.status, 400);
  assert.equal(await res.text(), cmsHandoffBody("error", { message: "bad code" }));
});

test("CMS flow works even when the dashboard is switched off", async () => {
  stubFetch(() => Response.json({ access_token: "gho_test_token" }));
  const env = baseEnv({ DASH_SESSION_SECRET: undefined, DASH_ALLOWED_USERS: undefined });
  const res = await worker.fetch(withCookie(`/api/callback?code=c1&state=${CMS_STATE}`, `sagh_oauth_state=${CMS_STATE}`), env);
  assert.equal(res.status, 200);
});

test("other paths (site, /admin CMS page) go straight to the assets", async () => {
  const env = baseEnv();
  for (const p of ["/", "/en/", "/admin/", "/admin/config.yml", "/admin/index.html"]) {
    const res = await worker.fetch(req(p), env);
    assert.equal(res.status, 200, p);
    assert.equal(res.headers.get("X-Robots-Tag"), null, p);
  }
  assert.deepEqual(env.ASSETS.calls, ["/", "/en/", "/admin/", "/admin/config.yml", "/admin/index.html"]);
});

// Strongest check: the CMS responses of this worker are byte-for-byte those of the worker on main
// before this change (commit a352903). Skipped when git or that commit is not available.
const BASE_COMMIT = "a352903";
let oldWorker = null;
try {
  const repo = fileURLToPath(new URL("..", import.meta.url));
  const src = execFileSync("git", ["show", `${BASE_COMMIT}:worker.js`], { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const file = join(mkdtempSync(join(tmpdir(), "sagh-worker-")), "worker-base.mjs");
  writeFileSync(file, src);
  oldWorker = (await import(pathToFileURL(file).href)).default;
} catch { /* no git: skip */ }

test("CMS responses are identical to the worker before SAG-125", { skip: !oldWorker && "git or base commit not available" }, async () => {
  const cases = [
    () => req("/api/auth?provider=github&site_id=example.test&scope=repo"),
    () => req("/api/auth"),
    () => withCookie(`/api/callback?code=c1&state=${CMS_STATE}`, `sagh_oauth_state=${CMS_STATE}`),
    () => withCookie(`/api/callback?code=c1&state=${CMS_STATE}`, "sagh_oauth_state=nope"),
    () => req("/api/callback"),
  ];
  for (const github of [{ access_token: "gho_test_token" }, { error: "bad_verification_code" }]) {
    for (const make of cases) {
      stubFetch(() => Response.json(github));
      const a = await oldWorker.fetch(make(), baseEnv());
      const b = await worker.fetch(make(), baseEnv());
      assert.equal(b.status, a.status);
      assert.deepEqual([...b.headers], [...a.headers]);
      assert.equal(await b.text(), await a.text());
    }
  }
});

// =============================================================================================
// 2. Dashboard pages: gated by the session cookie
// =============================================================================================

test("dashboard without a cookie: 302 to /api/dash/login with next, noindex, assets not touched", async () => {
  const env = baseEnv();
  const res = await worker.fetch(req("/admin/dashboard/?view=leads"), env);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "/api/dash/login?next=%2Fadmin%2Fdashboard%2F%3Fview%3Dleads");
  assertNoindex(res);
  assert.deepEqual(env.ASSETS.calls, []);
});

test("dashboard sub-files and path tricks are gated too", async () => {
  const env = baseEnv();
  for (const p of ["/admin/dashboard", "/admin/dashboard/js/data.js", "/admin/dashboard/index.html", "/admin//dashboard/", "/Admin/Dashboard/", "/admin/%64ashboard/"]) {
    const res = await worker.fetch(req(p), env);
    assert.equal(res.status, 302, p);
  }
  assert.deepEqual(env.ASSETS.calls, []);
});

test("dashboard with a valid session is served from assets with noindex and no-store", async () => {
  const env = baseEnv();
  const res = await worker.fetch(withCookie("/admin/dashboard/", "other=1; " + (await validSession())), env);
  assert.equal(res.status, 200);
  assertNoindex(res);
  assert.equal(res.headers.get("X-Frame-Options"), "DENY");
  assert.deepEqual(env.ASSETS.calls, ["/admin/dashboard/"]);
});

test("bad, forged, expired, tampered or off-list sessions are refused", async () => {
  const good = await validSession();
  const [body, sig] = good.slice("sagh_dash=".length).split(".");
  const forgedBody = b64url(JSON.stringify({ login: "alice-test", exp: inHours(1000) }));
  const cookies = {
    garbage: "sagh_dash=hello",
    empty: "sagh_dash=",
    "three parts": `sagh_dash=${body}.${sig}.x`,
    "wrong secret": await makeSession({ login: "alice-test", exp: inHours(1) }, "another-secret-0123456789abcdefXYZ"),
    "body swapped": `sagh_dash=${forgedBody}.${sig}`,
    "sig flipped": `sagh_dash=${body}.${sig.slice(0, -2)}${sig.endsWith("AA") ? "BA" : "AA"}`,
    expired: await makeSession({ login: "alice-test", exp: inHours(-1) }),
    "not on list": await makeSession({ login: "mallory-test", exp: inHours(1) }),
    "no login": await makeSession({ exp: inHours(1) }),
    "exp as text": await makeSession({ login: "alice-test", exp: String(inHours(1)) }),
  };
  for (const [name, cookie] of Object.entries(cookies)) {
    const env = baseEnv();
    const page = await worker.fetch(withCookie("/admin/dashboard/", cookie), env);
    assert.equal(page.status, 302, name);
    const data = await worker.fetch(withCookie("/api/dash/data", cookie), env);
    assert.equal(data.status, 401, name);
    assert.deepEqual(env.ASSETS.calls, [], name);
  }
});

test("a user removed from DASH_ALLOWED_USERS loses access at once", async () => {
  const cookie = await validSession();
  const res = await worker.fetch(withCookie("/api/dash/data", cookie), baseEnv({ DASH_ALLOWED_USERS: "bob-test" }));
  assert.equal(res.status, 401);
});

test("dashboard is off (503) when DASH_SESSION_SECRET is missing or shorter than 32", async () => {
  for (const secret of [undefined, "", "short-secret"]) {
    const env = baseEnv({ DASH_SESSION_SECRET: secret });
    for (const p of ["/admin/dashboard/", "/api/dash/login", "/api/dash/data"]) {
      const res = await worker.fetch(req(p), env);
      assert.equal(res.status, 503, `${p} with ${JSON.stringify(secret)}`);
      assertNoindex(res);
    }
    assert.deepEqual(env.ASSETS.calls, []);
  }
});

// =============================================================================================
// 3. Dashboard login
// =============================================================================================

const DASH_STATE = "dash.00000000-0000-4000-8000-000000000000";

test("/api/dash/login sends to GitHub with scope read:user and a dash. state in its own cookie", async () => {
  const res = await worker.fetch(req("/api/dash/login?next=%2Fadmin%2Fdashboard%2F%3Fview%3Dleads"), baseEnv());
  assert.equal(res.status, 302);
  const loc = new URL(res.headers.get("Location"));
  assert.equal(loc.origin + loc.pathname, "https://github.com/login/oauth/authorize");
  assert.equal(loc.searchParams.get("client_id"), "test-client-id");
  assert.equal(loc.searchParams.get("redirect_uri"), ORIGIN + "/api/callback");
  assert.equal(loc.searchParams.get("scope"), "read:user");
  assert.equal(loc.searchParams.get("state"), DASH_STATE);
  assert.equal(
    res.headers.get("Set-Cookie"),
    `sagh_dash_state=${DASH_STATE}|%2Fadmin%2Fdashboard%2F%3Fview%3Dleads; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
  );
  assertNoindex(res);
});

test("/api/dash/login ignores a next outside the dashboard (no open redirect)", async () => {
  for (const next of ["https://evil.test/", "//evil.test/admin/dashboard", "/admin/", "/admin/dashboard//evil.test", "/admin/dashboard/%2f%2fevil"]) {
    const res = await worker.fetch(req("/api/dash/login?next=" + encodeURIComponent(next)), baseEnv());
    assert.match(res.headers.get("Set-Cookie"), /^sagh_dash_state=dash\.[^|]+\|%2Fadmin%2Fdashboard%2F;/, next);
  }
});

test("/api/dash/login with a valid session skips GitHub", async () => {
  const res = await worker.fetch(withCookie("/api/dash/login?next=%2Fadmin%2Fdashboard%2F", await validSession()), baseEnv());
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "/admin/dashboard/");
});

function githubStub({ login = "Alice-Test", token = "gho_dash_token", userStatus = 200 } = {}) {
  stubFetch((url, init) => {
    if (url === "https://github.com/login/oauth/access_token") return Response.json(token ? { access_token: token } : { error: "bad_verification_code" });
    if (url === "https://api.github.com/user") {
      assert.equal(init.headers.Authorization, `Bearer ${token}`);
      return Response.json({ login, id: 1 }, { status: userStatus });
    }
    throw new Error("unexpected " + url);
  });
}
const dashCallback = (cookieState = DASH_STATE, next = "%2Fadmin%2Fdashboard%2F%3Fview%3Dleads", state = DASH_STATE) =>
  withCookie(`/api/callback?code=c2&state=${state}`, `sagh_dash_state=${cookieState}|${next}; sagh_oauth_state=${CMS_STATE}`);

test("dashboard callback: allowed user gets a signed 8 h session cookie, the token is not kept", async () => {
  githubStub();
  const env = baseEnv();
  const res = await worker.fetch(dashCallback(), env);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "/admin/dashboard/?view=leads");
  assertNoindex(res);
  const cookies = res.headers.getSetCookie();
  assert.equal(cookies.length, 2);
  const session = cookies.find((c) => c.startsWith("sagh_dash="));
  assert.match(session, /^sagh_dash=[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=28800$/);
  assert.ok(cookies.includes("sagh_dash_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0"));
  const all = [...res.headers].map((h) => h.join(": ")).join("\n") + (await res.text());
  assert.ok(!all.includes("gho_dash_token"), "GitHub token must not reach the browser");
  const payload = JSON.parse(Buffer.from(session.split("=")[1].split(";")[0].split(".")[0], "base64url").toString());
  assert.deepEqual(Object.keys(payload).sort(), ["exp", "login"]);
  assert.equal(payload.login, "Alice-Test");
  assert.ok(Math.abs(payload.exp - inHours(8)) <= 2);
  assert.deepEqual(fetchCalls.map((c) => c.url), ["https://github.com/login/oauth/access_token", "https://api.github.com/user"]);
  assert.equal(JSON.parse(fetchCalls[0].init.body).code, "c2");

  // the new cookie opens the dashboard
  const page = await worker.fetch(withCookie("/admin/dashboard/", session.split(";")[0]), env);
  assert.equal(page.status, 200);
});

test("dashboard callback: user not on the allow-list gets 403 and no session", async () => {
  githubStub({ login: "mallory-test" });
  const res = await worker.fetch(dashCallback(), baseEnv());
  assert.equal(res.status, 403);
  assert.ok(!res.headers.getSetCookie().some((c) => c.startsWith("sagh_dash=")));
  assertNoindex(res);
});

test("dashboard callback: empty allow-list lets nobody in", async () => {
  githubStub();
  const res = await worker.fetch(dashCallback(), baseEnv({ DASH_ALLOWED_USERS: " , " }));
  assert.equal(res.status, 403);
});

test("dashboard callback: state mismatch, missing cookie or missing code never calls GitHub", async () => {
  const cases = [
    dashCallback("dash.something-else"),
    req(`/api/callback?code=c2&state=${DASH_STATE}`),
    withCookie(`/api/callback?state=${DASH_STATE}`, `sagh_dash_state=${DASH_STATE}|%2Fadmin%2Fdashboard%2F`),
    // the CMS state cookie does not count for the dashboard flow
    withCookie(`/api/callback?code=c2&state=${DASH_STATE}`, `sagh_oauth_state=${DASH_STATE}`),
  ];
  for (const r of cases) {
    const res = await worker.fetch(r, baseEnv());
    assert.equal(res.status, 400);
    assertNoindex(res);
  }
  assert.equal(fetchCalls.length, 0);
});

test("dashboard callback: GitHub failures give 502 and no session", async () => {
  for (const opts of [{ token: "" }, { userStatus: 401 }]) {
    githubStub(opts);
    const res = await worker.fetch(dashCallback(), baseEnv());
    assert.equal(res.status, 502);
    assert.ok(!res.headers.getSetCookie().some((c) => c.startsWith("sagh_dash=")));
  }
});

test("dashboard callback: a tampered next in the state cookie falls back to the dashboard home", async () => {
  githubStub();
  const res = await worker.fetch(dashCallback(DASH_STATE, encodeURIComponent("https://evil.test/")), baseEnv());
  assert.equal(res.headers.get("Location"), "/admin/dashboard/");
});

test("/api/dash/logout clears the session cookie and goes home", async () => {
  const res = await worker.fetch(withCookie("/api/dash/logout", await validSession()), baseEnv());
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "/");
  assert.equal(res.headers.get("Set-Cookie"), "sagh_dash=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  assertNoindex(res);
});

test("unknown /api/dash path is a JSON 404 with noindex", async () => {
  const res = await worker.fetch(req("/api/dash/nope"), baseEnv());
  assert.equal(res.status, 404);
  assertNoindex(res);
});

// =============================================================================================
// 4. /api/dash/data
// =============================================================================================

const sheetRow = (n, extra = {}) => ({
  row: n + 1,
  received_at: `2026-12-0${n} 10:00:00`,
  ref: `SB-26120${n}-AB${n}`,
  lang: "ar",
  answers: {
    name: `Test Person ${n}`,
    project_name: `Test Project ${n}`,
    phone: "+966500000000",
    email: `person${n}@example.test`,
    city: "Test City",
    services: "Website",
    budget: "10-20k",
    timeline: "1-2 months",
    goal: "free text goal that must not leak",
    audience: "free text audience",
    references: "https://ref.example.test",
    other_desc: "free text other",
    source: "Instagram",
  },
  flags: "naming needed",
  source_ref: "ig",
  page_url: "https://example.test/brief",
  consent: "yes",
  consent_version: "v1",
  submitted_at: "2026-12-01T07:00:00Z",
  raw: { services: ["website"] },
  last_contact: n === 2 ? "2026-12-05" : "",
  ...extra,
});

const sheetEnv = (extra = {}) => baseEnv({ BRIEF_READ_URL: SHEET_URL, BRIEF_READ_TOKEN: SHEET_TOKEN, ...extra });

test("/api/dash/data without a session is a JSON 401", async () => {
  const res = await worker.fetch(req("/api/dash/data"), sheetEnv());
  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { error: "unauthorized" });
  assertNoindex(res);
  assert.equal(fetchCalls.length, 0);
});

test("/api/dash/data not_configured when the Sheet secrets are missing", async () => {
  const res = await worker.fetch(withCookie("/api/dash/data", await validSession()), baseEnv());
  assert.equal(res.status, 200);
  assertNoindex(res);
  assert.match(res.headers.get("Content-Type"), /^application\/json/);
  const body = await res.json();
  assert.ok(!Number.isNaN(Date.parse(body.generated_at)));
  assert.deepEqual(body.sources, {
    briefs: { status: "not_configured", count: 0 },
    deals: { status: "demo" },
    kanban: { status: "not_connected" },
    hafiztha: { status: "not_connected" },
  });
  assert.deepEqual(body.leads, []);
  assert.equal(fetchCalls.length, 0);
});

test("/api/dash/data live: contract shape, newest first, only allowed lead fields", async () => {
  stubFetch((url) => {
    const u = new URL(url);
    assert.equal(u.origin + u.pathname, SHEET_URL);
    assert.equal(u.searchParams.get("token"), SHEET_TOKEN);
    assert.equal(u.searchParams.get("limit"), "200");
    assert.match(u.searchParams.get("since"), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    return Response.json({ ok: true, count: 2, more: false, rows: [sheetRow(1), sheetRow(2)] });
  });
  const res = await worker.fetch(withCookie("/api/dash/data", await validSession()), sheetEnv());
  assert.equal(res.status, 200);
  assertNoindex(res);
  const text = await res.text();
  const body = JSON.parse(text);
  assert.deepEqual(Object.keys(body).sort(), ["generated_at", "leads", "sources"]);
  assert.deepEqual(body.sources.briefs, { status: "live", count: 2 });
  assert.deepEqual(body.leads[0], {
    ref: "SB-261202-AB2", received_at: "2026-12-02 10:00:00", lang: "ar",
    name: "Test Person 2", project_name: "Test Project 2", services: "Website", budget: "10-20k",
    timeline: "1-2 months", source: "Instagram", status: "contacted", last_contact: "2026-12-05",
  });
  assert.equal(body.leads[1].ref, "SB-261201-AB1");
  assert.equal(body.leads[1].status, "new");
  for (const leak of ["+966500000000", "@example.test", "free text", "ref.example.test", "Test City", "page_url", "consent", "raw", "naming needed", SHEET_TOKEN, SHEET_URL]) {
    assert.ok(!text.includes(leak), `response must not contain ${leak}`);
  }
});

test("/api/dash/data follows 'more' with after_ref, at most 5 pages", async () => {
  let page = 0;
  stubFetch((url) => {
    page++;
    const u = new URL(url);
    if (page === 1) assert.ok(u.searchParams.get("since"));
    else assert.equal(u.searchParams.get("after_ref"), `SB-26120${page - 1}-AB${page - 1}`);
    return Response.json({ ok: true, more: true, rows: [sheetRow(page)] });
  });
  const res = await worker.fetch(withCookie("/api/dash/data", await validSession()), sheetEnv());
  const body = await res.json();
  assert.equal(page, 5);
  assert.equal(body.sources.briefs.count, 5);
  assert.equal(body.leads[0].ref, "SB-261205-AB5");
});

test("/api/dash/data caches the Sheet for up to 60 s", async () => {
  stubFetch(() => Response.json({ ok: true, more: false, rows: [sheetRow(1)] }));
  const cookie = await validSession();
  await worker.fetch(withCookie("/api/dash/data", cookie), sheetEnv());
  await worker.fetch(withCookie("/api/dash/data", cookie), sheetEnv());
  assert.equal(fetchCalls.length, 1);
});

test("/api/dash/data errors become status error with no detail", async () => {
  const failures = [
    () => new Response("oops", { status: 500 }),
    () => Response.json({ ok: false, error: "bad_token" }),
    () => new Response("not json"),
    () => { throw new Error(`network down ${SHEET_TOKEN}`); },
    () => Response.json({ ok: true, rows: "nope" }),
  ];
  for (const fail of failures) {
    mod._resetDashCache();
    stubFetch(fail);
    const res = await worker.fetch(withCookie("/api/dash/data", await validSession()), sheetEnv());
    assert.equal(res.status, 200);
    const text = await res.text();
    const body = JSON.parse(text);
    assert.deepEqual(body.sources.briefs, { status: "error", count: 0 });
    assert.deepEqual(body.leads, []);
    assert.ok(!text.includes(SHEET_TOKEN) && !text.includes("bad_token") && !text.includes("network"));
  }
});

test("/api/dash/data refuses a non-https Sheet URL", async () => {
  const res = await worker.fetch(withCookie("/api/dash/data", await validSession()), sheetEnv({ BRIEF_READ_URL: "http://sheet.example.test/exec" }));
  assert.equal((await res.json()).sources.briefs.status, "error");
  assert.equal(fetchCalls.length, 0);
});

test("/api/dash/data gives up after 8 s", { timeout: 15000 }, async (t) => {
  const realTimeout = AbortSignal.timeout;
  let asked;
  AbortSignal.timeout = (ms) => { asked = ms; return realTimeout.call(AbortSignal, 50); };
  t.after(() => { AbortSignal.timeout = realTimeout; });
  stubFetch((url, init) => new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(init.signal.reason))));
  const res = await worker.fetch(withCookie("/api/dash/data", await validSession()), sheetEnv());
  assert.equal(asked, 8000);
  assert.equal((await res.json()).sources.briefs.status, "error");
});

test("/api/dash/data only answers GET", async () => {
  const res = await worker.fetch(withCookie("/api/dash/data", await validSession(), { method: "POST" }), sheetEnv());
  assert.equal(res.status, 405);
});
