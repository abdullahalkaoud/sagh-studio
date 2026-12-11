// node --test test/   (no dependencies)
import test from "node:test";
import assert from "node:assert/strict";
import { allowedTarget, goClick, testPage } from "../go-counter.mjs";

const UA = { "User-Agent": "Mozilla/5.0 (iPhone)" };

function fakeEnv({ pages = ["umsaad"], withDb = true } = {}) {
  const writes = [];
  const env = {
    ASSETS: {
      async fetch(req) {
        const p = new URL(req.url).pathname;
        const slug = p.split("/")[2];
        if (pages.includes(slug)) return new Response(req.method === "HEAD" ? null : "<html>ok</html>", { headers: { "Content-Type": "text/html" } });
        return new Response("nf", { status: 404 });
      },
    },
  };
  if (withDb)
    env.CLICKS = {
      prepare(sql) {
        return { bind: (...a) => ({ run: async () => writes.push(a) }) };
      },
    };
  const waits = [];
  const ctx = { waitUntil: (p) => waits.push(p) };
  return { env, ctx, writes, settle: () => Promise.all(waits) };
}

async function go(path, opts = {}, headers = UA) {
  const f = fakeEnv(opts);
  const req = new Request("https://sagh.co" + path, { headers });
  const res = await goClick(req, new URL(req.url), f.env, f.ctx);
  await f.settle();
  return { res, writes: f.writes };
}

test("allow-list: WhatsApp and Google Maps only", () => {
  assert.ok(allowedTarget("https://wa.me/966500000000?text=hi"));
  assert.ok(allowedTarget("https://api.whatsapp.com/send?phone=966500000000"));
  assert.ok(allowedTarget("https://maps.app.goo.gl/AbCd"));
  assert.ok(allowedTarget("https://www.google.com/maps/place/x"));
  assert.ok(allowedTarget("https://maps.google.com/?q=1,2"));
  for (const bad of [
    "https://evil.com",
    "http://wa.me/966500000000",
    "javascript:alert(1)",
    "https://wa.me.evil.com/966",
    "https://wa.me/abc",
    "https://user@wa.me/966500000000",
    "https://www.google.com/search?q=x",
    "https://google.com.evil.com/maps",
    "//evil.com",
    "",
    null,
  ])
    assert.equal(allowedTarget(bad), null, String(bad));
});

test("click on a known page: counts and redirects", async () => {
  const to = encodeURIComponent("https://wa.me/966500000000?text=hi");
  const { res, writes } = await go(`/go/umsaad/main?to=${to}`);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "https://wa.me/966500000000?text=hi");
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0].slice(1), ["umsaad", "main"]);
  assert.match(writes[0][0], /^\d{4}-\d\d-\d\d$/);
});

test("open redirect is refused", async () => {
  const { res, writes } = await go(`/go/umsaad/main?to=${encodeURIComponent("https://evil.com/")}`);
  assert.equal(res.status, 404);
  assert.equal(writes.length, 0);
});

test("unknown page or bad names: redirect still safe, nothing counted", async () => {
  const to = encodeURIComponent("https://wa.me/966500000000");
  assert.equal((await go(`/go/nope/main?to=${to}`)).writes.length, 0);
  assert.equal((await go(`/go/nope/main?to=${to}`)).res.status, 302);
  assert.equal((await go(`/go/UM_SAAD/main?to=${to}`)).res.status, 404);
  assert.equal((await go(`/go/umsaad/main/extra?to=${to}`)).res.status, 404);
});

test("bots and link previews are not counted", async () => {
  const to = encodeURIComponent("https://wa.me/966500000000");
  const { res, writes } = await go(`/go/umsaad/main?to=${to}`, {}, { "User-Agent": "WhatsApp/2.23" });
  assert.equal(res.status, 302);
  assert.equal(writes.length, 0);
});

test("works without the D1 binding", async () => {
  const to = encodeURIComponent("https://wa.me/966500000000");
  const { res } = await go(`/go/umsaad/main?to=${to}`, { withDb: false });
  assert.equal(res.status, 302);
});

test("/p/<slug>/ adds noindex and counts a view", async () => {
  const f = fakeEnv();
  const req = new Request("https://sagh.co/p/umsaad/", { headers: UA });
  const res = await testPage(req, new URL(req.url), f.env, f.ctx);
  await f.settle();
  assert.equal(res.status, 200);
  assert.match(res.headers.get("X-Robots-Tag"), /noindex/);
  assert.deepEqual(f.writes[0].slice(1), ["umsaad", "view"]);
  const r404 = await testPage(new Request("https://sagh.co/p/nope/", { headers: UA }), new URL("https://sagh.co/p/nope/"), f.env, f.ctx);
  assert.equal(r404.status, 404);
  assert.equal(f.writes.length, 1);
});
