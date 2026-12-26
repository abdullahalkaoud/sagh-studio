/* صاغ — cookie consent bar + dataLayer events (no dependencies). Loaded on every page except /admin.
 *
 * Google Analytics 4 (and, with ads_measurement, Google Ads conversion measurement) through Google Tag Manager,
 * and only after the visitor agrees. The <head> snippet written by build.js (from src/gtm.json) runs first: it sets
 * Google Consent Mode v2 to "denied" for ad_storage, analytics_storage, ad_user_data and ad_personalization, and
 * defines SAGH_GTM.load(). Nothing is requested from Google until load() runs: on page load when a stored choice
 * grants at least one purpose, or at the moment the visitor agrees in the bar.
 *
 * Two modes, chosen by ads_measurement in src/gtm.json (SAGH_GTM.ads), card SAG-239:
 *   false (v1, GA4 only): one «أوافق» grants analytics_storage; stored choice {"v","choice":"granted|denied","at"}.
 *         Exactly the behaviour before SAG-239; the three advertising signals stay "denied" always.
 *   true  (v2.0, legal/privacy/cookie-banner.md v2.0): a separate choice per purpose, «التحليلات» (analytics_storage)
 *         and «قياس الإعلانات» (ad_storage + ad_user_data). ad_personalization is never granted. Stored choice
 *         {"v","analytics":"granted|denied","ads":"granted|denied","at"}; a v1-shaped or older record is ignored, so
 *         the visitor is asked again. The landing link's ?gclid= is kept in memory until a choice is made and saved
 *         first-party (localStorage sagh_gclid, 90 days) ONLY when ads is granted; withdrawing ads deletes it and
 *         the _gcl_* cookies at once (PDPL IR Art. 12).
 * This file adds:
 *   1. the consent bar (Arabic / English from <html lang>); v2.0: «أوافق على الكل», «أرفض», «اختيار» + a panel with
 *      the two purposes and «احفظ اختياري»;
 *   2. "Cookie settings" buttons ([data-cookie-settings]) that reopen the bar (v2.0: the panel, ticked per choice);
 *   3. window.saghTrack(event, params): the ONLY way the site pushes events to the dataLayer;
 *   4. window.saghGclid(): the stored gclid, or "" (always "" when ads_measurement is off or ads is not granted);
 *   5. window.saghConsent(): {analytics, ads, version} of the current choice, or null (no choice yet / GTM off).
 * Wording: legal/privacy/cookie-banner.md (Legal). If the text or the tools change, raise "consent_version"
 * in src/gtm.json so visitors are asked again.
 *
 * Events (all carry lang "ar" | "en" and page_type "home" | "brief" | "privacy" | "case_study" |
 * "landing_apps" | "landing_web" | "landing_identity"):
 *   whatsapp_click  wa_source: fab | phone_pill | contact_form | brief_retry | link
 *   cta_click       cta_name: the element's data-cta value (e.g. nav_contact, project_app_store)
 *   brief_start     first move from the brief's intro to question 1
 *   brief_submit    the brief was validated, the sheet copy sent and WhatsApp opened (success path only)
 *   sagh_consent    consent_state: granted | denied (granted when at least one purpose is granted; on every page
 *                   once a choice exists, and when it changes). With ads_measurement also analytics_state and
 *                   ads_state: granted | denied.
 * Events wait in the dataLayer; Google only receives them if GTM was loaded, i.e. after consent.
 * No personal data: saghTrack keeps only the parameters listed in ALLOWED, and only short code-like values
 * (a-z, 0-9, _ and -). Names, phone numbers, link URLs and brief answers can never pass.
 */
(function () {
  "use strict";
  var KEY = "sagh_consent";          // localStorage, see the two shapes above
  var doc = document, html = doc.documentElement;
  var lang = html.lang === "en" ? "en" : "ar";
  var path = location.pathname.replace(/^\/en(?=\/|$)/, "");   // "/en/apps/" and "/apps/" are the same page type
  var landing = /^\/(apps|web|identity)\/?$/.exec(path);
  var pageType = landing ? "landing_" + landing[1] : /\/brief\/?$/.test(path) ? "brief" : /\/privacy\/?$/.test(path) ? "privacy" : /\/work\//.test(path) ? "case_study" : "home";
  var cfg = window.SAGH_GTM || null;  // set by the <head> snippet; null when GTM is off in src/gtm.json
  var ads = !!(cfg && cfg.ads);       // ads_measurement in src/gtm.json (card SAG-239)

  // v1 wording (GA4 only). Kept as-is for ads_measurement false.
  var T1 = {
    ar: {
      label: "موافقة الكوكيز",
      text: "نستخدم كوكيز Google Analytics عشان نعرف كيف يُستخدم الموقع ونحسّنه، وبياناتها تُعالج خارج المملكة. ما تشتغل إلا إذا وافقت.",
      privacy: "سياسة الخصوصية", accept: "أوافق", reject: "أرفض", settings: "إعدادات الكوكيز", more: "التفاصيل",
    },
    en: {
      label: "Cookie consent",
      text: "We use Google Analytics cookies to see how the site is used and improve it. The data is processed outside Saudi Arabia. They only run if you accept.",
      privacy: "Privacy policy", accept: "Accept", reject: "Decline", settings: "Cookie settings", more: "Details",
    },
  };
  // v2.0 wording (legal/privacy/cookie-banner.md v2.0 §1–2, 2026-12-26). `text` and the panel labels are fixed
  // strings of ours with <b> only (no visitor input), so they may be set as HTML.
  var T2 = {
    ar: {
      label: "موافقة الكوكيز",
      text: "نستخدم كوكيز Google لغرضين، وتختار كل واحد لحاله: <b>التحليلات</b> (نعرف كيف يُستخدم الموقع ونحسّنه)، و<b>قياس الإعلانات</b> (نعرف أي إعلان من إعلاناتنا على Google جابك، ونربط طلبك بالإعلان اللي جيت منه). ما نستخدمها لإعادة استهدافك بإعلانات، وبياناتها تُعالج خارج المملكة. ما تشتغل إلا إذا وافقت.",
      privacy: "سياسة الخصوصية", accept: "أوافق على الكل", reject: "أرفض", choose: "اختيار", save: "احفظ اختياري",
      analytics: "<b>التحليلات</b> (Google Analytics): الصفحات اللي تفتحها ومدة الزيارة وضغطات الأزرار، بأرقام مجمّعة.",
      ads: "<b>قياس الإعلانات</b> (Google Ads): نعرف إذا وصلت من إعلان لنا وأرسلت طلب، ونحفظ معرّف النقرة مع طلبك. بدون إعادة استهداف.",
      settings: "إعدادات الكوكيز", more: "التفاصيل",
    },
    en: {
      label: "Cookie consent",
      text: "We use Google cookies for two purposes, and you choose each one: <b>Analytics</b> (to see how the site is used and improve it) and <b>Ad measurement</b> (to learn which of our Google ads brought you, and link your request to that ad). We do not use them to retarget you with ads. The data is processed outside Saudi Arabia. They only run if you agree.",
      privacy: "Privacy policy", accept: "Accept all", reject: "Decline", choose: "Choose", save: "Save my choice",
      analytics: "<b>Analytics</b> (Google Analytics): pages you open, visit length and button presses, in aggregate.",
      ads: "<b>Ad measurement</b> (Google Ads): whether you came from one of our ads and sent a request; we save the click identifier with your request. No retargeting.",
      settings: "Cookie settings", more: "Details",
    },
  };
  var T = (ads ? T2 : T1)[lang];

  /* ---------- dataLayer events ---------- */
  var ALLOWED = { wa_source: 1, cta_name: 1, consent_state: 1, analytics_state: 1, ads_state: 1 };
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

  /* ---------- the current choice, per purpose ---------- */
  // null = no valid choice yet. v1 mode: "granted" → analytics granted, ads always denied.
  var state = null;
  function adsGranted() { return ads && !!state && state.ads === "granted"; }
  window.saghConsent = function () { return cfg && state ? { analytics: state.analytics, ads: state.ads, version: cfg.v } : null; };

  /* ---------- Google click id (card SAG-239), first-party and consent-gated (cookie-banner.md §3.4) ---------- */
  // ?gclid= (or gbraid / wbraid) arrives on the landing page; the brief is a later page, so the id is kept in
  // localStorage for 90 days, but ONLY once the visitor granted «قياس الإعلانات» (ads_measurement on). Until then
  // it lives in this variable only. The URL is never changed. Withdrawing ads removes it.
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
  function storeGclid() {   // called only once ads is granted
    if (!adsGranted() || !urlClick) return;
    try { localStorage.setItem(GCLID_KEY, JSON.stringify({ id: urlClick.id, kind: urlClick.kind, at: new Date().toISOString() })); } catch (err) { /* private mode */ }
  }
  function dropGclid() { try { localStorage.removeItem(GCLID_KEY); } catch (err) { /* nothing to remove */ } }
  window.saghGclid = function () { return adsGranted() ? readGclid() : ""; };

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
  var OK = { granted: 1, denied: 1 };
  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!c || c.v !== cfg.v || Date.now() - Date.parse(c.at) > cfg.days * 864e5) return null;
      if (ads) return OK[c.analytics] && OK[c.ads] ? { analytics: c.analytics, ads: c.ads } : null;   // v1 shape → asked again
      return OK[c.choice] ? { analytics: c.choice, ads: "denied" } : null;
    } catch (err) { return null; }
  }
  function save(s) {
    var rec = ads ? { v: cfg.v, analytics: s.analytics, ads: s.ads, at: new Date().toISOString() }
                  : { v: cfg.v, choice: s.analytics, at: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch (err) { /* private mode: asked again next visit */ }
  }
  // Removes Google cookies on this domain whose name matches `re`: _ga, _ga_<ID> (Analytics) or _gcl_* (Ads Conversion Linker).
  function dropCookies(re) {
    try {
      var parts = location.hostname.split("."), domains = [""];
      for (var i = 0; i < parts.length - 1; i++) domains.push("; domain=." + parts.slice(i).join("."));
      doc.cookie.split(";").forEach(function (c) {
        var name = c.split("=")[0].trim();
        if (!re.test(name)) return;
        domains.forEach(function (d) { doc.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d; });
      });
    } catch (err) { /* nothing to remove */ }
  }
  var GA_RE = /^_ga(_|$)/, GCL_RE = /^_gcl_/;
  // Applies a choice now: Consent Mode update (always), GTM loader when something is granted, cookies and gclid
  // removed for what is denied, and the sagh_consent event.
  function apply(s) {
    state = s;
    var any = s.analytics === "granted" || s.ads === "granted";
    if (ads) {
      cfg.load(s);   // consent update per purpose (ad_personalization denied), then the GTM loader if any purpose is granted
      if (s.analytics !== "granted") dropCookies(GA_RE);
      if (s.ads === "granted") storeGclid(); else { dropCookies(GCL_RE); dropGclid(); }
      track("sagh_consent", { consent_state: any ? "granted" : "denied", analytics_state: s.analytics, ads_state: s.ads });
      return;
    }
    if (any) cfg.load();   // analytics_storage → granted, then the GTM loader (once)
    else {
      gtag("consent", "update", { analytics_storage: "denied" });
      dropCookies(/^_ga(_|$)|^_gcl_/); dropGclid();
    }
    track("sagh_consent", { consent_state: any ? "granted" : "denied" });
  }

  /* ---------- the bar ---------- */
  var css =
    ".ck{position:fixed;z-index:60;inset-inline:0;bottom:0;display:flex;justify-content:center;padding:0 12px max(12px,env(safe-area-inset-bottom));pointer-events:none;font-family:var(--font-body,system-ui,sans-serif)}" +
    ".ck[hidden]{display:none}" +
    ".ck__box{pointer-events:auto;display:flex;align-items:center;gap:10px 20px;flex-wrap:wrap;width:100%;max-width:960px;padding:12px 14px 15px 18px;background:#fff;color:#1a1a17;border:1.5px solid #1a1a17;border-radius:20px;box-shadow:0 18px 40px -18px rgba(26,26,23,.45)}" +
    "[dir=rtl] .ck__box{padding:12px 18px 15px 14px}" +
    ".ck__text{flex:1 1 300px;margin:0;font-size:14px;line-height:1.6}" +
    ".ck__text a{color:#4f6200;font-weight:600;text-underline-offset:4px;white-space:nowrap}" +
    ".ck__btns{display:flex;gap:10px;flex:0 0 auto;flex-wrap:wrap}" +
    /* the two choices are the same control: same size, colour and lip, so neither is pushed */
    ".ck__btn{flex:1 1 0;min-width:104px;min-height:44px;padding:0 20px;white-space:nowrap;border:1.5px solid #1a1a17;border-radius:999px;background:#d1ff33;color:#1a1a17;box-shadow:0 3px 0 #a6c41a;font:700 15px/1 var(--font-body,system-ui,sans-serif);cursor:pointer;transition:transform .15s cubic-bezier(.22,1,.36,1),box-shadow .15s cubic-bezier(.22,1,.36,1)}" +
    ".ck__btn:hover{transform:translateY(-1px);box-shadow:0 4px 0 #a6c41a}" +
    ".ck__btn:active{transform:translateY(3px);box-shadow:0 0 0 #a6c41a}" +
    /* «اختيار»: lighter (white, no lip, medium weight) but the same height, always visible */
    ".ck__btn--lite,.ck__btn--lite:hover,.ck__btn--lite:active{background:#fff;box-shadow:none;font-weight:600;transform:none}" +
    ".ck__btn:focus-visible,.ck__text a:focus-visible,.ck-open:focus-visible{outline:2px solid #4f6200;outline-offset:3px;border-radius:8px}" +
    ".ck__btn:focus-visible{border-radius:999px}" +
    /* the per-purpose panel (v2.0), inside the same box below the text */
    ".ck__panel{flex:1 1 100%;margin:2px 0 0;padding:12px 14px 14px;border:1.5px solid rgba(26,26,23,.25);border-radius:14px;background:#fafaf6}" +
    ".ck__panel[hidden]{display:none}" +
    ".ck__fs{margin:0 0 12px;padding:0;border:0;min-width:0}" +
    ".ck__legend{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
    ".ck__opt{display:flex;gap:12px;align-items:flex-start;margin:0 0 10px;font-size:14px;line-height:1.6;cursor:pointer}" +
    ".ck__opt:last-child{margin-bottom:0}" +
    ".ck__opt input{flex:0 0 auto;width:22px;height:22px;margin:4px 0 0;accent-color:#4f6200;cursor:pointer}" +
    ".ck__opt input:focus-visible{outline:2px solid #4f6200;outline-offset:3px}" +
    ".ck__panel .ck__btn{flex:0 0 auto}" +
    ".ck-open{padding:6px 0;border:0;background:none;color:inherit;opacity:.7;font:500 13px/1.4 var(--font-body,system-ui,sans-serif);text-decoration:underline;text-underline-offset:4px;cursor:pointer}" +
    ".ck-open:hover{opacity:1}" +
    /* the bar takes its own room: the page, the WhatsApp button and the brief's action bar move up by its height */
    "html.has-ck body{padding-bottom:var(--ck-h,0px)}" +
    "html.has-ck .fab{bottom:calc(max(20px,env(safe-area-inset-bottom)) + var(--ck-h,0px))}" +
    "html.has-ck .actions{bottom:var(--ck-h,0px)}" +
    ".ck__more{display:none}" +
    /* phones (card SAG-119): a compact bar, about 1/8 of the screen. Legal's full text stays in the bar, clamped to
       two lines; «التفاصيل» opens it in place (with the privacy link). The choices stay visible, same size and weight;
       «أرفض» and «اختيار» are never behind «التفاصيل». */
    "@media (max-width:560px){.ck{padding-inline:8px;padding-bottom:max(8px,env(safe-area-inset-bottom))}.ck__box,[dir=rtl] .ck__box{gap:6px 10px;padding:9px 12px 11px;border-radius:16px}" +
    ".ck__text{flex-basis:100%;font-size:12.5px;line-height:1.5;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}" +
    ".ck.is-open .ck__text{display:block;-webkit-line-clamp:none;overflow:visible}" +
    ".ck__btns{flex:1 1 100%;align-items:center;gap:8px}" +
    ".ck__more{display:inline;margin-inline-end:auto;padding:6px 0;border:0;background:none;color:#4f6200;font:600 13px/1.2 var(--font-body,system-ui,sans-serif);text-decoration:underline;text-underline-offset:3px;cursor:pointer}" +
    ".ck.is-open .ck__more{display:none}" +
    ".ck__btn{flex:0 0 auto;min-width:78px;min-height:38px;padding:0 14px;font-size:14px}" +
    ".ck__panel{padding:10px 12px 12px}.ck__opt{font-size:12.5px;line-height:1.5}}" +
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
  if (ads) p.innerHTML = T.text + " "; else p.appendChild(doc.createTextNode(T.text + " "));
  var a = doc.createElement("a"); a.href = cfg.privacy || "/privacy"; a.textContent = T.privacy;
  p.appendChild(a);
  var btns = doc.createElement("div"); btns.className = "ck__btns";
  function button(label, onClick, lite) {
    var b = doc.createElement("button");
    b.type = "button"; b.className = "ck__btn" + (lite ? " ck__btn--lite" : ""); b.textContent = label;
    b.addEventListener("click", onClick);
    btns.appendChild(b); return b;
  }
  function decide(s) { save(s); apply(s); close(true); }
  // phones only (CSS): shows the rest of the clamped text
  var more = doc.createElement("button");
  more.type = "button"; more.className = "ck__more"; more.textContent = T.more;
  more.setAttribute("aria-controls", "ck-text"); more.setAttribute("aria-expanded", "false");
  more.addEventListener("click", function () { bar.classList.add("is-open"); more.setAttribute("aria-expanded", "true"); a.focus(); measure(); });
  btns.appendChild(more);
  var acceptBtn = button(T.accept, function () { decide({ analytics: "granted", ads: ads ? "granted" : "denied" }); });
  button(T.reject, function () { decide({ analytics: "denied", ads: "denied" }); });
  box.appendChild(p); box.appendChild(btns);

  // v2.0 only: «اختيار» and the per-purpose panel
  var panel = null, cbAnalytics = null, cbAds = null, chooseBtn = null;
  function option(fs, id, htmlText) {
    var l = doc.createElement("label"); l.className = "ck__opt"; l.htmlFor = id;
    var i = doc.createElement("input"); i.type = "checkbox"; i.id = id;
    var s = doc.createElement("span"); s.innerHTML = htmlText;
    l.appendChild(i); l.appendChild(s); fs.appendChild(l); return i;
  }
  if (ads) {
    panel = doc.createElement("div"); panel.className = "ck__panel"; panel.id = "ck-panel"; panel.hidden = true;
    var fs = doc.createElement("fieldset"); fs.className = "ck__fs";
    var legend = doc.createElement("legend"); legend.className = "ck__legend"; legend.textContent = T.label;
    fs.appendChild(legend);
    cbAnalytics = option(fs, "ck-analytics", T.analytics);
    cbAds = option(fs, "ck-ads", T.ads);
    panel.appendChild(fs);
    var saveBtn = doc.createElement("button");
    saveBtn.type = "button"; saveBtn.className = "ck__btn"; saveBtn.textContent = T.save;
    saveBtn.addEventListener("click", function () {
      decide({ analytics: cbAnalytics.checked ? "granted" : "denied", ads: cbAds.checked ? "granted" : "denied" });
    });
    panel.appendChild(saveBtn);
    chooseBtn = button(T.choose, function () { showPanel(); cbAnalytics.focus(); }, true);
    chooseBtn.setAttribute("aria-controls", "ck-panel"); chooseBtn.setAttribute("aria-expanded", "false");
    box.appendChild(panel);
  }
  bar.appendChild(box);
  // Panel boxes: both unticked for a first choice; the current choice when reopened from «إعدادات الكوكيز».
  function showPanel() {
    if (!panel) return;
    cbAnalytics.checked = !!state && state.analytics === "granted";
    cbAds.checked = !!state && state.ads === "granted";
    panel.hidden = false; chooseBtn.setAttribute("aria-expanded", "true"); measure();
  }
  function hidePanel() { if (panel) { panel.hidden = true; chooseBtn.setAttribute("aria-expanded", "false"); } }

  var opener = null;
  function measure() { html.style.setProperty("--ck-h", bar.hidden ? "0px" : Math.ceil(bar.getBoundingClientRect().height) + "px"); }
  function open(from) {
    opener = from || null;
    bar.classList.remove("is-open"); more.setAttribute("aria-expanded", "false");
    hidePanel();
    bar.hidden = false; html.classList.add("has-ck"); measure();
    if (from && panel) { showPanel(); cbAnalytics.focus(); }   // settings (v2.0): the panel with the current choices ticked
    else if (from) acceptBtn.focus();                        // reopened by the visitor: move focus to the choices
  }
  function close(restore) {
    bar.hidden = true; hidePanel(); html.classList.remove("has-ck"); measure();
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
    state = read();
    if (adsGranted()) storeGclid();     // a new ?gclid= on this visit, ads consent already given
    else if (!ads) dropGclid();         // switch turned off later: forget any id kept before
    if (state) {   // the <head> snippet already applied the stored choice (loader when something is granted)
      var any = state.analytics === "granted" || state.ads === "granted";
      track("sagh_consent", ads ? { consent_state: any ? "granted" : "denied", analytics_state: state.analytics, ads_state: state.ads } : { consent_state: state.analytics });
    } else open(null);
  }
  if (doc.body) start(); else doc.addEventListener("DOMContentLoaded", start);
})();
