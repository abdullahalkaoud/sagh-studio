/* صاغ — cookie consent bar + dataLayer events (no dependencies). Loaded on every page except /admin.
 *
 * Analytics only (Google Analytics 4 through Google Tag Manager), and only after the visitor accepts.
 * The <head> snippet written by build.js (from src/gtm.json) runs first: it sets Google Consent Mode v2 to
 * "denied" for ad_storage, analytics_storage, ad_user_data and ad_personalization, and defines SAGH_GTM.load().
 * Nothing is requested from Google until load() runs: on page load when a stored "granted" choice exists,
 * or at the moment the visitor presses «أوافق». The three advertising signals stay "denied" always, UNLESS
 * ads_measurement is true in src/gtm.json (card SAG-239, Google Ads trial): then «أوافق» also grants ad_storage and
 * ad_user_data (ad_personalization never), and the landing link's ?gclid= is kept first-party (localStorage
 * sagh_gclid, 90 days) only while consent is "granted", for the brief's hidden gclid field. Declining clears it.
 * TODO(SAG-239 Legal): when Legal's v2.0 bar text lands (legal/privacy/cookie-banner.md), replace T.ar.text and
 * T.en.text below, raise consent_version to 3 in src/gtm.json and set ads_measurement true there.
 * This file adds:
 *   1. the consent bar (Arabic / English from <html lang>), with «أوافق» and «أرفض» in the same weight;
 *   2. "Cookie settings" buttons ([data-cookie-settings]) that reopen the bar at any time;
 *   3. window.saghTrack(event, params): the ONLY way the site pushes events to the dataLayer;
 *   4. window.saghGclid(): the stored gclid, or "" (always "" when ads_measurement is off or consent is not granted).
 * Wording: legal/privacy/cookie-banner.md (Legal). If the text or the tools change, raise "consent_version"
 * in src/gtm.json so visitors are asked again.
 *
 * Events (all carry lang "ar" | "en" and page_type "home" | "brief" | "privacy" | "case_study" |
 * "landing_apps" | "landing_web" | "landing_identity"):
 *   whatsapp_click  wa_source: fab | phone_pill | contact_form | brief_retry | link
 *   cta_click       cta_name: the element's data-cta value (e.g. nav_contact, project_app_store)
 *   brief_start     first move from the brief's intro to question 1
 *   brief_submit    the brief was validated, the sheet copy sent and WhatsApp opened (success path only)
 *   sagh_consent    consent_state: granted | denied (on every page once a choice exists, and when it changes)
 * Events wait in the dataLayer; Google only receives them if GTM was loaded, i.e. after consent.
 * No personal data: saghTrack keeps only the parameters listed in ALLOWED, and only short code-like values
 * (a-z, 0-9, _ and -). Names, phone numbers, link URLs and brief answers can never pass.
 */
(function () {
  "use strict";
  var KEY = "sagh_consent";          // localStorage: {"v":<consent_version>,"choice":"granted"|"denied","at":"<ISO date>"}
  var doc = document, html = doc.documentElement;
  var lang = html.lang === "en" ? "en" : "ar";
  var path = location.pathname.replace(/^\/en(?=\/|$)/, "");   // "/en/apps/" and "/apps/" are the same page type
  var landing = /^\/(apps|web|identity)\/?$/.exec(path);
  var pageType = landing ? "landing_" + landing[1] : /\/brief\/?$/.test(path) ? "brief" : /\/privacy\/?$/.test(path) ? "privacy" : /\/work\//.test(path) ? "case_study" : "home";
  var cfg = window.SAGH_GTM || null;  // set by the <head> snippet; null when GTM is off in src/gtm.json
  var ads = !!(cfg && cfg.ads);       // ads_measurement in src/gtm.json (card SAG-239)

  var T = {
    ar: {
      label: "موافقة الكوكيز",
      // TODO(SAG-239 Legal): replace with Legal's v2.0 AR bar text (analytics + ad measurement) when delivered.
      text: "نستخدم كوكيز Google Analytics عشان نعرف كيف يُستخدم الموقع ونحسّنه، وبياناتها تُعالج خارج المملكة. ما تشتغل إلا إذا وافقت.",
      privacy: "سياسة الخصوصية", accept: "أوافق", reject: "أرفض", settings: "إعدادات الكوكيز", more: "التفاصيل",
    },
    en: {
      label: "Cookie consent",
      // TODO(SAG-239 Legal): replace with Legal's v2.0 EN bar text (analytics + ad measurement) when delivered.
      text: "We use Google Analytics cookies to see how the site is used and improve it. The data is processed outside Saudi Arabia. They only run if you accept.",
      privacy: "Privacy policy", accept: "Accept", reject: "Decline", settings: "Cookie settings", more: "Details",
    },
  }[lang];

  /* ---------- dataLayer events ---------- */
  var ALLOWED = { wa_source: 1, cta_name: 1, consent_state: 1 };
  var CODE = /^[a-z0-9_-]{1,40}$/;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  function track(event, params) {
    if (!CODE.test(String(event))) return;
    var out = { event: event, lang: lang, page_type: pageType };
    Object.keys(params || {}).forEach(function (k) {
      var v = String(params[k]);
      if (ALLOWED[k] && CODE.test(v)) out[k] = v;
    });
    window.dataLayer.push(out);
  }
  window.saghTrack = track;

  /* ---------- Google click id (card SAG-239), first-party and consent-gated ---------- */
  // ?gclid= (or gbraid / wbraid) arrives on the landing page; the brief is a later page, so the id is kept in
  // localStorage for 90 days, but ONLY while ads_measurement is on and the visitor's choice is "granted".
  // The URL is never changed. Nothing is stored on "denied", and a later "denied" removes it.
  var GCLID_KEY = "sagh_gclid", GCLID_DAYS = 90, GCLID_RE = /^[A-Za-z0-9_-]{1,100}$/;
  var urlClick = (function () {
    try {
      var q = new URLSearchParams(location.search), kinds = ["gclid", "gbraid", "wbraid"];
      for (var i = 0; i < kinds.length; i++) { var v = q.get(kinds[i]); if (v && GCLID_RE.test(v)) return { id: v, kind: kinds[i] }; }
    } catch (err) { /* old browser: no URLSearchParams */ }
    return null;
  })();
  function readGclid() {
    try {
      var g = JSON.parse(localStorage.getItem(GCLID_KEY) || "null");
      if (!g || !GCLID_RE.test(String(g.id)) || Date.now() - Date.parse(g.at) > GCLID_DAYS * 864e5) return "";
      return String(g.id);
    } catch (err) { return ""; }
  }
  function storeGclid() {   // called only once consent is "granted"
    if (!ads || !urlClick) return;
    try { localStorage.setItem(GCLID_KEY, JSON.stringify({ id: urlClick.id, kind: urlClick.kind, at: new Date().toISOString() })); } catch (err) { /* private mode */ }
  }
  function dropGclid() { try { localStorage.removeItem(GCLID_KEY); } catch (err) { /* nothing to remove */ } }
  var consentGranted = false;   // set below from the stored or just-made choice
  window.saghGclid = function () { return ads && consentGranted ? readGclid() : ""; };

  // One listener for every link and button: [data-cta] → cta_click; a WhatsApp link → whatsapp_click.
  // Only the data-* code is read, never the link's URL or text (a wa.me link can carry the visitor's answers).
  doc.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    var cta = t.closest("[data-cta]");
    if (cta) track("cta_click", { cta_name: cta.getAttribute("data-cta") });
    var wa = t.closest('a[href*="wa.me"]');
    if (wa) track("whatsapp_click", { wa_source: wa.getAttribute("data-wa") || "link" });
  }, true);

  if (!cfg) return;   // GTM off: events still reach the dataLayer for testing, no bar is shown

  /* ---------- stored choice (version and lifetime come from src/gtm.json through the <head> snippet) ---------- */
  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!c || c.v !== cfg.v || (c.choice !== "granted" && c.choice !== "denied")) return null;
      if (Date.now() - Date.parse(c.at) > cfg.days * 864e5) return null;
      return c.choice;
    } catch (err) { return null; }
  }
  function save(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: cfg.v, choice: choice, at: new Date().toISOString() })); } catch (err) { /* private mode: asked again next visit */ }
  }
  // Removes Google Analytics cookies (_ga, _ga_<ID>) and, with ads_measurement, Google Ads ones (_gcl_*) left by an earlier "accept".
  function dropAnalyticsCookies() {
    try {
      var parts = location.hostname.split("."), domains = [""];
      for (var i = 0; i < parts.length - 1; i++) domains.push("; domain=." + parts.slice(i).join("."));
      doc.cookie.split(";").forEach(function (c) {
        var name = c.split("=")[0].trim();
        if (!/^_ga(_|$)/.test(name) && !/^_gcl_/.test(name)) return;
        domains.forEach(function (d) { doc.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d; });
      });
    } catch (err) { /* nothing to remove */ }
  }
  function apply(choice) {
    consentGranted = choice === "granted";
    if (consentGranted) { cfg.load(); storeGclid(); }   // analytics_storage (+ ads signals when ads_measurement) → granted, then the GTM loader (once)
    else {
      gtag("consent", "update", ads ? { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" } : { analytics_storage: "denied" });
      dropAnalyticsCookies(); dropGclid();
    }
    track("sagh_consent", { consent_state: consentGranted ? "granted" : "denied" });
  }

  /* ---------- the bar ---------- */
  var css =
    ".ck{position:fixed;z-index:60;inset-inline:0;bottom:0;display:flex;justify-content:center;padding:0 12px max(12px,env(safe-area-inset-bottom));pointer-events:none;font-family:var(--font-body,system-ui,sans-serif)}" +
    ".ck[hidden]{display:none}" +
    ".ck__box{pointer-events:auto;display:flex;align-items:center;gap:10px 20px;flex-wrap:wrap;width:100%;max-width:960px;padding:12px 14px 15px 18px;background:#fff;color:#1a1a17;border:1.5px solid #1a1a17;border-radius:20px;box-shadow:0 18px 40px -18px rgba(26,26,23,.45)}" +
    "[dir=rtl] .ck__box{padding:12px 18px 15px 14px}" +
    ".ck__text{flex:1 1 300px;margin:0;font-size:14px;line-height:1.6}" +
    ".ck__text a{color:#4f6200;font-weight:600;text-underline-offset:4px;white-space:nowrap}" +
    ".ck__btns{display:flex;gap:10px;flex:0 0 auto}" +
    /* the two choices are the same control: same size, colour and lip, so neither is pushed */
    ".ck__btn{flex:1 1 0;min-width:104px;min-height:44px;padding:0 20px;border:1.5px solid #1a1a17;border-radius:999px;background:#d1ff33;color:#1a1a17;box-shadow:0 3px 0 #a6c41a;font:700 15px/1 var(--font-body,system-ui,sans-serif);cursor:pointer;transition:transform .15s cubic-bezier(.22,1,.36,1),box-shadow .15s cubic-bezier(.22,1,.36,1)}" +
    ".ck__btn:hover{transform:translateY(-1px);box-shadow:0 4px 0 #a6c41a}" +
    ".ck__btn:active{transform:translateY(3px);box-shadow:0 0 0 #a6c41a}" +
    ".ck__btn:focus-visible,.ck__text a:focus-visible,.ck-open:focus-visible{outline:2px solid #4f6200;outline-offset:3px;border-radius:8px}" +
    ".ck__btn:focus-visible{border-radius:999px}" +
    ".ck-open{padding:6px 0;border:0;background:none;color:inherit;opacity:.7;font:500 13px/1.4 var(--font-body,system-ui,sans-serif);text-decoration:underline;text-underline-offset:4px;cursor:pointer}" +
    ".ck-open:hover{opacity:1}" +
    /* the bar takes its own room: the page, the WhatsApp button and the brief's action bar move up by its height */
    "html.has-ck body{padding-bottom:var(--ck-h,0px)}" +
    "html.has-ck .fab{bottom:calc(max(20px,env(safe-area-inset-bottom)) + var(--ck-h,0px))}" +
    "html.has-ck .actions{bottom:var(--ck-h,0px)}" +
    ".ck__more{display:none}" +
    /* phones (card SAG-119): a compact bar, about 1/8 of the screen. Legal's full text stays in the bar, clamped to
       two lines; «التفاصيل» opens it in place (with the privacy link). The two choices stay visible, same size and weight. */
    "@media (max-width:560px){.ck{padding-inline:8px;padding-bottom:max(8px,env(safe-area-inset-bottom))}.ck__box,[dir=rtl] .ck__box{gap:6px 10px;padding:9px 12px 11px;border-radius:16px}" +
    ".ck__text{flex-basis:100%;font-size:12.5px;line-height:1.5;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}" +
    ".ck.is-open .ck__text{display:block;-webkit-line-clamp:none;overflow:visible}" +
    ".ck__btns{flex:1 1 100%;align-items:center;gap:8px}" +
    ".ck__more{display:inline;margin-inline-end:auto;padding:6px 0;border:0;background:none;color:#4f6200;font:600 13px/1.2 var(--font-body,system-ui,sans-serif);text-decoration:underline;text-underline-offset:3px;cursor:pointer}" +
    ".ck.is-open .ck__more{display:none}" +
    ".ck__btn{flex:0 0 auto;min-width:78px;min-height:38px;padding:0 16px;font-size:14px}}" +
    "@media (prefers-reduced-motion:reduce){.ck__btn{transition:none}.ck__btn:hover,.ck__btn:active{transform:none}}" +
    "@media print{.ck,.ck-open{display:none}}";
  var style = doc.createElement("style");
  style.textContent = css;
  doc.head.appendChild(style);

  var bar = doc.createElement("div");
  bar.className = "ck"; bar.hidden = true;
  bar.setAttribute("role", "region"); bar.setAttribute("aria-label", T.label);
  var box = doc.createElement("div"); box.className = "ck__box";
  var p = doc.createElement("p"); p.className = "ck__text"; p.id = "ck-text";
  p.appendChild(doc.createTextNode(T.text + " "));
  var a = doc.createElement("a"); a.href = cfg.privacy || "/privacy"; a.textContent = T.privacy;
  p.appendChild(a);
  var btns = doc.createElement("div"); btns.className = "ck__btns";
  function button(label, choice) {
    var b = doc.createElement("button");
    b.type = "button"; b.className = "ck__btn"; b.textContent = label;
    b.addEventListener("click", function () { save(choice); apply(choice); close(true); });
    btns.appendChild(b); return b;
  }
  // phones only (CSS): shows the rest of the clamped text
  var more = doc.createElement("button");
  more.type = "button"; more.className = "ck__more"; more.textContent = T.more;
  more.setAttribute("aria-controls", "ck-text"); more.setAttribute("aria-expanded", "false");
  more.addEventListener("click", function () { bar.classList.add("is-open"); more.setAttribute("aria-expanded", "true"); a.focus(); measure(); });
  btns.appendChild(more);
  var acceptBtn = button(T.accept, "granted");
  button(T.reject, "denied");
  box.appendChild(p); box.appendChild(btns); bar.appendChild(box);

  var opener = null;
  function measure() { html.style.setProperty("--ck-h", bar.hidden ? "0px" : Math.ceil(bar.getBoundingClientRect().height) + "px"); }
  function open(from) {
    opener = from || null;
    bar.classList.remove("is-open"); more.setAttribute("aria-expanded", "false");
    bar.hidden = false; html.classList.add("has-ck"); measure();
    if (from) acceptBtn.focus();   // reopened by the visitor: move focus to the choices
  }
  function close(restore) {
    bar.hidden = true; html.classList.remove("has-ck"); measure();
    if (restore && opener && opener.focus) opener.focus();
    opener = null;
  }

  function start() {
    doc.body.appendChild(bar);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(bar);
    window.addEventListener("resize", measure);
    [].forEach.call(doc.querySelectorAll("[data-cookie-settings]"), function (b) {
      b.textContent = T.settings; b.classList.add("ck-open"); b.hidden = false;
      b.addEventListener("click", function () { open(b); });
    });
    var choice = read();
    consentGranted = choice === "granted";
    if (consentGranted) storeGclid();   // a new ?gclid= on this visit, consent already given
    else if (!ads) dropGclid();         // switch turned off later: forget any id kept before
    if (choice) track("sagh_consent", { consent_state: choice });   // "granted" was already applied by the <head> snippet
    else open(null);
  }
  if (doc.body) start(); else doc.addEventListener("DOMContentLoaded", start);
})();
