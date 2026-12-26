// Builds the static site into dist/ (no dependencies; Cloudflare Workers Builds runs `node build.js`).
//   src/index.html + content/ar.json → dist/index.html
//   src/index.html + content/en.json → dist/en/index.html
//   content/projects.json            → the project cards (in place of <!--PROJECTS--> in the template), in a
//                                       horizontal snap-scrolling track with prev/next arrows (SAG-220)
//   content/packages.json            → the packages + care plan section (in place of <!--PACKAGES-->)
//   content/work/<slug>.json + src/work/index.html → case study pages at /work/<slug> and /en/work/<slug>
//   SEO: canonical, hreflang, og/twitter, JSON-LD in the built pages; dist/sitemap.xml and dist/robots.txt
//   src/brief/index.html + src/brief/{ar,en}.json → dist/brief/index.html, dist/en/brief/index.html (client brief)
//   src/brief/config.json            → Google Sheet endpoint + token for the brief (empty = off)
//   src/gtm.json                     → Google Tag Manager container + consent bar settings (container_id empty = off)
//   src/privacy/index.html + src/privacy/{ar,en}.md → dist/privacy/index.html, dist/en/privacy/index.html (privacy notice)
//   styles.css, main.js, consent.js, admin/, fonts/, assets/ → copied as-is
const fs = require("fs");
const path = require("path");

const root = __dirname;
const dist = path.join(root, "dist");

const languages = {
  ar: {
    dir: "rtl", out: "index.html", alt_lang: "en", alt_href: "/en/",
    a11y: {
      home: "صاغ — الصفحة الرئيسية", sections: "الأقسام", switch: "English",
      services: "خدماتنا", statement: "رؤيتنا", whatsapp: "تواصل عبر واتساب",
    },
  },
  en: {
    dir: "ltr", out: "en/index.html", alt_lang: "ar", alt_href: "/",
    a11y: {
      home: "Sagh — home", sections: "Sections", switch: "العربية",
      services: "Our services", statement: "Our view", whatsapp: "Chat on WhatsApp",
    },
  },
};

const escape = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function lookup(data, key, lang) {
  const value = key.split(".").reduce((v, part) => (v == null ? undefined : v[part]), data);
  if (value == null || value === "") throw new Error(`content/${lang}.json: missing "${key}"`);
  return value;
}

function render(template, data, lang) {
  return template.replace(/\{\{\s*([\w.]+)(\|pipe)?\s*\}\}/g, (_, key, pipe) => {
    const value = lookup(data, key, lang);
    if (pipe) {
      if (!Array.isArray(value)) throw new Error(`content/${lang}.json: "${key}" must be a list`);
      return escape(value.join("|"));
    }
    return escape(value);
  });
}

// Project cards. Each item carries both languages (title_ar / title_en, …); shared fields
// (year, url, image) are written once. An empty list removes the whole section.
function renderProjects(projects, section, lang, cardsOnly = false) {
  if (!projects.length) return "";
  const color = (c) => (/^#[0-9a-f]{3,8}$/i.test(c || "") ? c : "#f4f2ee");
  const cards = projects.map((p, i) => {
    const pick = (field) => p[`${field}_${lang}`] || p[`${field}_ar`] || "";
    const title = pick("title");
    if (!title) throw new Error(`content/projects.json: project ${i + 1} has no title`);
    // status: "live" shows the link (needs a URL); "soon" / "closed" show a tag instead.
    // Older entries without a status count as live when they have a URL.
    const status = ["live", "soon", "closed"].includes(p.status) ? p.status : "live";
    const url = status === "live" ? (p.url || "").trim() : "";
    // url_play: optional Google Play link for apps. When set, the card shows two store links
    // (url as "App Store", url_play as "Google Play") instead of "Visit project".
    const play = url ? (p.url_play || "").trim() : "";
    const link = url ? ` href="${escape(url)}" target="_blank" rel="noopener"` : "";
    // data-cta: the name consent.js sends with the cta_click dataLayer event
    const cta = (name) => ` data-cta="project_${name}"`;
    const media = p.image
      ? `<img src="${escape(p.image)}" alt="${escape(title)}" loading="lazy" decoding="async" />`
      : `<span class="project__initial">${escape(title.slice(0, 1))}</span>`;
    const tag = url ? "a" : "div";
    // case_study: slug of a page in content/work/<slug>.json → «اقرأ دراسة الحالة» link to /work/<slug> (/en/work/<slug>)
    const caseSlug = String(p.case_study || "").trim();
    if (caseSlug && !caseStudies[caseSlug]) throw new Error(`content/projects.json: "${title}" links to case study "${caseSlug}", but content/work/${caseSlug}.json does not exist`);
    const caseLink = caseSlug ? `<a class="project__link project__link--case" href="${lang === "ar" ? "" : "/en"}/work/${escape(caseSlug)}/" data-cta="project_case_study">${escape(section.case_study)}</a>` : "";
    const badge = status !== "live" ? `<span class="project__status" data-status="${status}">${escape(section[`status_${status}`])}</span>` : "";
    return `
          <article class="project reveal">
            <${tag} class="project__media" data-fit="${p.image_fit === "contain" ? "contain" : "cover"}" style="--media-bg: ${color(p.image_bg)}"${link}${url ? ` aria-label="${escape(title)}"` : ""}>${media}${badge}</${tag}>
            <div class="project__body">
              <p class="project__meta"><span>${escape(pick("category"))}</span>${p.year ? `<span class="project__year">${escape(p.year)}</span>` : ""}</p>
              <h3 class="project__title">${escape(title)}</h3>
              ${pick("summary") ? `<p class="project__text">${escape(pick("summary"))}</p>` : ""}
              ${caseLink || url ? `<p class="project__links">${caseLink}${url ? (play
                ? `<a class="project__link"${link}${cta("app_store")}>App Store</a><a class="project__link" href="${escape(play)}" target="_blank" rel="noopener"${cta("google_play")}>Google Play</a>`
                : `<a class="project__link"${link}${cta("visit")}>${escape(section.visit)}</a>`) : ""}</p>` : ""}
            </div>
          </article>`;
  }).join("");
  if (cardsOnly) return cards;   // landing pages (SAG-239) lay the same cards out in a plain grid
  return `
    <section class="projects" id="work" aria-labelledby="projectsTitle">
      <div class="container">
        <div class="section-head reveal">
          <p class="eyebrow">${escape(section.eyebrow)}</p>
          <h2 id="projectsTitle" class="section-title">${escape(section.title)}</h2>
          <p class="section-sub">${escape(section.text)}</p>
        </div>
        <div class="projects__scroller" data-scroller>
          <div class="projects__nav" aria-hidden="true">
            <button type="button" class="projects__arrow" data-dir="prev" aria-label="${escape(section.prev || "")}" tabindex="-1"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
            <button type="button" class="projects__arrow" data-dir="next" aria-label="${escape(section.next || "")}" tabindex="-1"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
          </div>
          <div class="projects__track" role="region" aria-label="${escape(section.title)}" tabindex="0">${cards}
          </div>
        </div>
      </div>
    </section>`;
}

function copy(from, to) {
  const src = path.join(root, from);
  const dest = path.join(dist, to);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

// ---------- SEO (card SAG-119) ----------
// SITE is the live origin: canonical, hreflang, og:url, sitemap and JSON-LD use absolute URLs.
const SITE = "https://sagh.co";
const OG_IMAGE = "/assets/og/sagh-og.png";   // 1200×630; source marketing/site-v2/og/og-card.html, re-render with render_og.py
const LEGAL_NAME = "مؤسسة صاغ الابتكارية";
const abs = (p) => SITE + p;
// JSON-LD as a <script> block; "<" escaped so no text can close the tag
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
// <head> tags for a page: canonical, hreflang pair, Open Graph + Twitter card. Inserted before </head> by withHead().
function seoHead({ path: p, alt, lang, title, description, type = "website", noOg = false }) {
  const tags = [`<link rel="canonical" href="${escape(abs(p))}" />`];
  if (alt) {
    const ar = lang === "ar" ? p : alt, en = lang === "ar" ? alt : p;
    tags.push(`<link rel="alternate" hreflang="ar" href="${escape(abs(ar))}" />`, `<link rel="alternate" hreflang="en" href="${escape(abs(en))}" />`, `<link rel="alternate" hreflang="x-default" href="${escape(abs(ar))}" />`);
  }
  if (!noOg) tags.push(
    `<meta property="og:site_name" content="${lang === "ar" ? "صاغ" : "Sagh"}" />`,
    `<meta property="og:locale" content="${lang === "ar" ? "ar_SA" : "en_US"}" />`,
    `<meta property="og:url" content="${escape(abs(p))}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:image" content="${abs(OG_IMAGE)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escape(title)}" />`,
    `<meta name="twitter:description" content="${escape(description)}" />`,
    `<meta name="twitter:image" content="${abs(OG_IMAGE)}" />`);
  return tags.map((t) => "  " + t).join("\n");
}
const withHead = (html, extra) => {
  if (html.split("</head>").length !== 2) throw new Error("page must contain </head> exactly once");
  return html.replace("</head>", () => extra + "\n</head>");
};
const sitemapUrls = [];   // [path, alt path] of every indexable page; /brief and /privacy are left out

// Packages section (content/packages.json): bilingual items like projects.json; the section's words are in
// content/<lang>.json "packages". Each card's button opens the brief with the package preselected:
// /brief?service=<brief service>&package=<id> (src/brief/index.html reads both). An empty list removes the section.
// id → the brief's service option it preselects (SAG-119 v2.1, Abdullah 2026-12-08).
const PACKAGE_SERVICE = { identity: "identity", "mvp-quick": "app", "mvp-advanced": "app", "ai-automation": "other" };
const PACKAGE_IDS = Object.keys(PACKAGE_SERVICE);
const packageHref = (id, lang) => `${lang === "ar" ? "" : "/en"}/brief/?service=${PACKAGE_SERVICE[id]}&package=${id}`;
// Western digits in both languages: Arabic-Indic digits render small in Alexandria (seen in the PDFs and on the cards).
const money = (n) => new Intl.NumberFormat("en-US").format(n);
function renderPackages(pk, section, lang, waNumber, cardsOnly = false) {
  const items = pk.items || [];
  if (!items.length) return "";
  const pick = (o, field) => o[`${field}_${lang}`] || "";
  const list = (o, field) => (Array.isArray(o[`${field}_${lang}`]) ? o[`${field}_${lang}`] : []).filter(Boolean);
  const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>';
  const bullets = (arr) => arr.map((b) => `<li>${check}<span>${escape(b)}</span></li>`).join("");
  const price = (n, per) => {
    if (!(Number(n) > 0)) throw new Error("content/packages.json: every price must be a number above 0");
    return `<span class="pkg__amount">${escape(money(Number(n)))}</span> <span class="pkg__cur">${escape(section.currency)}</span>${per ? ` <span class="pkg__per">${escape(per)}</span>` : ""}`;
  };
  const cards = items.map((it, i) => {
    const name = pick(it, "name");
    if (!name) throw new Error(`content/packages.json: package ${i + 1} has no name_${lang}`);
    if (!PACKAGE_IDS.includes(it.id)) throw new Error(`content/packages.json: package "${name}" needs an id from ${PACKAGE_IDS.join(", ")} (the brief preselects by it)`);
    const note = pick(it, "note"), badge = pick(it, "badge");
    const num = String(i + 1).padStart(2, "0");
    return `
          <article class="pkg reveal${badge ? " pkg--featured" : ""}">
            <div class="pkg__top"><span class="pkg__num">${num}</span>${badge ? `<span class="pkg__badge">${escape(badge)}</span>` : ""}</div>
            <h3 class="pkg__name">${escape(name)}</h3>
            <p class="pkg__price">${it.price_from ? `<span class="pkg__from">${escape(section.from)}</span> ` : ""}${price(it.price)}</p>
            <p class="pkg__for">${escape(pick(it, "best_for"))}</p>
            <ul class="pkg__list">${bullets(list(it, "bullets"))}</ul>
            <div class="pkg__foot">
              <p class="pkg__time">${escape(pick(it, "duration"))}</p>
              ${note ? `<p class="pkg__note">${escape(note)}</p>` : ""}
              <a class="btn pkg__cta" href="${escape(packageHref(it.id, lang))}" data-cta="package_${it.id}">${escape(section.cta)}</a>
            </div>
          </article>`;
  }).join("");
  if (cardsOnly) return cards;   // landing pages (SAG-239): the cards only, in their own section
  const care = pk.care;
  const careHtml = care && pick(care, "title") ? `
        <div class="care reveal">
          <div class="care__head">
            <h3 class="care__title">${escape(pick(care, "title"))}</h3>
            <p class="pkg__price care__price">${price(care.price, section.care_period)}</p>
            <p class="care__line">${escape(pick(care, "line"))}</p>
          </div>
          <ul class="pkg__list care__list">${bullets(list(care, "bullets"))}</ul>
          <a class="project__link care__cta" href="https://wa.me/${waNumber}?text=${encodeURIComponent(section.care_wa)}" target="_blank" rel="noopener" data-wa="care_plan" data-cta="care_plan">${escape(section.care_cta)}</a>
        </div>` : "";
  return `
    <section class="packages" id="packages" aria-labelledby="packagesTitle">
      <div class="container">
        <div class="section-head reveal">
          <p class="eyebrow">${escape(section.eyebrow)}</p>
          <h2 id="packagesTitle" class="section-title">${escape(section.title)}</h2>
          <p class="section-sub">${escape(section.sub)}</p>
        </div>
        <div class="pkg-grid">${cards}
        </div>
        <p class="packages__booking">${escape(section.booking)}</p>${careHtml}
        <p class="packages__foot">${escape(section.footnote)}</p>
      </div>
    </section>`;
}

// Google Analytics 4 through Google Tag Manager, with Consent Mode v2 (card SAG-44). The ONE place to set it is
// src/gtm.json; container_id empty = off. The snippet goes at the top of <head> in every template (<!--GTM_HEAD-->).
// Consent mode "basic": the snippet only sets the defaults (all four denied) and DEFINES the loader. Nothing is
// requested from Google until SAGH_GTM.load() runs: here when a stored "granted" choice exists, or from consent.js
// when the visitor presses «أوافق». load() grants analytics_storage (plus ad_storage and ad_user_data when ads_measurement
// is on in src/gtm.json, card SAG-239); ad_personalization stays denied always.
// No <noscript> iframe: it would call Google before any choice. admin/ is copied as-is and never gets GTM.
const gtm = JSON.parse(fs.readFileSync(path.join(root, "src/gtm.json"), "utf8"));
const gtmId = String(gtm.container_id || "").trim();
if (gtmId && !/^GTM-[A-Z0-9]{4,12}$/.test(gtmId)) throw new Error('src/gtm.json: container_id must look like "GTM-XXXXXXX" (or be empty to switch GTM off)');
const consentVersion = Number(gtm.consent_version), consentDays = Number(gtm.consent_days);
if (gtmId && !(Number.isInteger(consentVersion) && consentVersion > 0 && Number.isInteger(consentDays) && consentDays > 0))
  throw new Error("src/gtm.json: consent_version and consent_days must be whole numbers above 0");
// Google Ads conversion measurement (card SAG-239): the ONE switch is ads_measurement in src/gtm.json. false = analytics
// only, exactly as before. true = «accept» also grants ad_storage + ad_user_data (never ad_personalization) and
// consent.js keeps the landing link's gclid first-party for the brief. consent.js reads it as SAGH_GTM.ads.
// With true, consent.js shows Legal's v2.0 bar (legal/privacy/cookie-banner.md: a choice per purpose) and load() takes
// the per-purpose state {analytics, ads}; the stored choice is {v, analytics, ads, at} and must carry consent_version ≥ 3,
// so every visitor who answered the v1 bar (v2 record, {v, choice, at}) is asked again.
if (gtm.ads_measurement !== undefined && typeof gtm.ads_measurement !== "boolean") throw new Error("src/gtm.json: ads_measurement must be true or false");
const adsMeasurement = gtm.ads_measurement === true;
if (adsMeasurement && gtmId && !(consentVersion >= 3))
  throw new Error("src/gtm.json: ads_measurement true needs consent_version 3 or higher (Legal's v2.0 bar asks every visitor again; legal/privacy/cookie-banner.md §3.3)");
// Where "Privacy policy" links go, per language. Used by the consent bar, the footers and the brief.
const privacyLabel = { ar: "سياسة الخصوصية", en: "Privacy policy" };
const privacyHref = (lang) => {
  const href = String((gtm.privacy_href || {})[lang] || "").trim();
  if (!/^\/[\w\-/]*$/.test(href)) throw new Error(`src/gtm.json: privacy_href.${lang} must be a path on this site, like "/privacy"`);
  return href;
};
function gtmHead(lang) {
  if (!gtmId) return "";
  return `<script>
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag("consent","default",{ad_storage:"denied",analytics_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
gtag("set","ads_data_redaction",true);
window.SAGH_GTM={id:${JSON.stringify(gtmId)},privacy:${JSON.stringify(privacyHref(lang))},v:${consentVersion},days:${consentDays},ads:${adsMeasurement},on:false,load:function(${adsMeasurement ? "s" : ""}){
${adsMeasurement
    // v2.0: load({analytics, ads}) — Consent Mode per purpose (cookie-banner.md §3 table; ad_personalization never granted), GTM only when something is granted
    ? 's=s||{analytics:"granted",ads:"granted"};var a=s.analytics==="granted"?"granted":"denied",b=s.ads==="granted"?"granted":"denied";gtag("consent","update",{analytics_storage:a,ad_storage:b,ad_user_data:b,ad_personalization:"denied"});if(a!=="granted"&&b!=="granted")return;if(this.on)return;this.on=true;'
    : 'gtag("consent","update",{analytics_storage:"granted"});if(this.on)return;this.on=true;'}
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',this.id);}};
${adsMeasurement
    ? 'try{(function(c,g){if(c&&c.v===g.v&&(c.analytics==="granted"||c.ads==="granted")&&Date.now()-Date.parse(c.at)<g.days*864e5)g.load({analytics:c.analytics,ads:c.ads});})(JSON.parse(localStorage.getItem("sagh_consent")||"null"),SAGH_GTM);}catch(e){}'
    : 'try{(function(c,g){if(c&&c.v===g.v&&c.choice==="granted"&&Date.now()-Date.parse(c.at)<g.days*864e5)g.load();})(JSON.parse(localStorage.getItem("sagh_consent")||"null"),SAGH_GTM);}catch(e){}'}
</script>`;
}
const withGtm = (html, lang) => {
  if (html.split("<!--GTM_HEAD-->").length !== 2) throw new Error(`template for "${lang}" must contain <!--GTM_HEAD--> exactly once`);
  return html.replace("<!--GTM_HEAD-->", () => gtmHead(lang));
};
console.log(`Google Tag Manager: ${gtmId ? gtmId + " (loads after consent only)" + (adsMeasurement ? ", Google Ads measurement ON (ad_storage + ad_user_data after consent, gclid kept)" : ", analytics only (ads_measurement off)") : "off"}`);

// Privacy notice: a small Markdown subset (what Legal's text uses) → HTML. Everything is escaped first.
function markdown(md, file) {
  const inline = (t) => escape(t)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2">$1</a>')
    .replace(/(^|[\s:])(https:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener" dir="ltr">$2</a>');
  const out = [];
  let list = false;
  const closeList = () => { if (list) { out.push("</ul>"); list = false; } };
  for (const raw of md.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/)) {
    const line = raw.trim();
    if (/^[<>|`]/.test(line)) throw new Error(`${file}: unsupported Markdown: ${line.slice(0, 40)}`);
    if (!line) { closeList(); continue; }
    let m;
    if ((m = /^- (.+)$/.exec(line))) { if (!list) { out.push("<ul>"); list = true; } out.push(`<li>${inline(m[1])}</li>`); continue; }
    closeList();
    if ((m = /^# (.+)$/.exec(line))) out.push(`<h1 class="legal__title">${inline(m[1])}</h1>`);
    else if ((m = /^## (.+)$/.exec(line))) out.push(`<h2>${inline(m[1])}</h2>`);
    else if (/^#/.test(line)) throw new Error(`${file}: unsupported heading: ${line.slice(0, 40)}`);
    else out.push(`<p>${inline(line)}</p>`);
  }
  closeList();
  return out.map((l) => "      " + l).join("\n");
}

// WhatsApp number: one place, main.js. Used by the brief and the care plan link.
const waNumber = (fs.readFileSync(path.join(root, "main.js"), "utf8").match(/WHATSAPP_NUMBER\s*=\s*"(\d+)"/) || [])[1];
if (!waNumber) throw new Error('main.js: WHATSAPP_NUMBER not found (needed by src/brief/index.html)');

fs.rmSync(dist, { recursive: true, force: true });
const template = fs.readFileSync(path.join(root, "src/index.html"), "utf8");
const projects = JSON.parse(fs.readFileSync(path.join(root, "content/projects.json"), "utf8")).items || [];
const packages = JSON.parse(fs.readFileSync(path.join(root, "content/packages.json"), "utf8"));
// Case studies: one file per page in content/work/<slug>.json (both languages inside)
const caseStudies = Object.fromEntries(fs.readdirSync(path.join(root, "content/work")).filter((f) => /^[a-z0-9-]+\.json$/.test(f))
  .map((f) => [f.replace(/\.json$/, ""), JSON.parse(fs.readFileSync(path.join(root, "content/work", f), "utf8"))]));
// Arabic eyebrows are styled apart from the spaced-out Latin caps ones.
const arEyebrows = (html) => html.replace(/<p class="eyebrow">([^<]*[؀-ۿ][^<]*)<\/p>/g, '<p class="eyebrow eyebrow--ar">$1</p>');

for (const [lang, opts] of Object.entries(languages)) {
  const content = JSON.parse(fs.readFileSync(path.join(root, `content/${lang}.json`), "utf8"));
  const data = { ...content, lang, dir: opts.dir, alt_lang: opts.alt_lang, alt_href: opts.alt_href, a11y: opts.a11y, privacy: { href: privacyHref(lang), label: privacyLabel[lang] } };
  const projectsHtml = renderProjects(projects, lookup(data, "projects", lang), lang);
  const packagesHtml = renderPackages(packages, lookup(data, "packages", lang), lang, waNumber);
  const html = arEyebrows(render(template, data, lang).replace("<!--PROJECTS-->", () => projectsHtml).replace("<!--PACKAGES-->", () => packagesHtml));
  const pagePath = lang === "ar" ? "/" : "/en/";
  const org = {
    "@context": "https://schema.org", "@type": "ProfessionalService", "@id": abs("/#organization"),
    name: lang === "ar" ? "صاغ" : "Sagh", alternateName: lang === "ar" ? "Sagh" : "صاغ", legalName: LEGAL_NAME,
    url: abs(pagePath), description: content.meta.description, image: abs(OG_IMAGE), inLanguage: lang,
    telephone: "+" + waNumber, areaServed: { "@type": "Country", name: "Saudi Arabia" },
    address: { "@type": "PostalAddress", addressCountry: "SA" },
    hasOfferCatalog: {
      "@type": "OfferCatalog", name: content.packages.title,
      itemListElement: (packages.items || []).map((it) => ({
        "@type": "Offer", itemOffered: { "@type": "Service", name: it[`name_${lang}`] },
        priceSpecification: it.price_from
          ? { "@type": "PriceSpecification", minPrice: Number(it.price), priceCurrency: "SAR" }
          : { "@type": "PriceSpecification", price: Number(it.price), priceCurrency: "SAR" },
        url: abs(packageHref(it.id, lang)),
      })),
    },
  };
  const head = seoHead({ path: pagePath, alt: opts.alt_href, lang, title: content.meta.title, description: content.meta.description }) + "\n  " + jsonLd(org);
  const out = path.join(dist, opts.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, withHead(withGtm(html, lang), head));
  sitemapUrls.push([pagePath, opts.alt_href]);
  console.log(`built ${path.relative(root, out)}`);
}

// Case study pages (card SAG-119): src/work/index.html + content/work/<slug>.json → /work/<slug>, /en/work/<slug>
const workTemplate = fs.readFileSync(path.join(root, "src/work/index.html"), "utf8");
for (const [slug, cs] of Object.entries(caseStudies)) {
  for (const [lang, opts] of Object.entries(languages)) {
    const content = JSON.parse(fs.readFileSync(path.join(root, `content/${lang}.json`), "utf8"));
    const t = cs[lang];
    const where = `content/work/${slug}.json (${lang})`;
    if (!t) throw new Error(`${where}: missing`);
    const sections = (t.sections || []).map((sec) => {
      if (!sec.heading) throw new Error(`${where}: a section has no heading`);
      const lines = (sec.lines || []).filter(Boolean).map((l) => `<p>${escape(l)}</p>`).join("\n            ");
      const items = (sec.items || []).filter(Boolean).length ? `<ul class="case__list">${sec.items.filter(Boolean).map((x) => `<li>${escape(x)}</li>`).join("")}</ul>` : "";
      const note = sec.note ? `<p class="case__note">${escape(sec.note)}</p>` : "";
      return `
        <section class="case__block">
          <h2>${escape(sec.heading)}</h2>
          <div class="case__body">
            ${lines}${items}${note}
          </div>
        </section>`;
    }).join("");
    const homeHref = lang === "ar" ? "/" : "/en/";
    const pagePath = `${lang === "ar" ? "" : "/en"}/work/${slug}/`;   // trailing slash: Cloudflare redirects /work/x to /work/x/
    const altPath = `${lang === "ar" ? "/en" : ""}/work/${slug}/`;
    const refCode = "case_" + slug.replace(/-/g, "_");
    const data = {
      lang, dir: opts.dir, title: t.seo_title, description: t.seo_description,
      eyebrow: t.eyebrow, h1: t.title, summary: t.summary, meta_line: t.meta_line,
      image: cs.image, image_alt: t.image_alt, image_bg: /^#[0-9a-f]{3,8}$/i.test(cs.image_bg || "") ? cs.image_bg : "#f4f2ee",
      sections, cta_title: t.cta_title, cta_button: t.cta_button, cta_secondary: t.cta_secondary, cta_sub: t.cta_sub,
      brief_href: `${lang === "ar" ? "" : "/en"}/brief/?service=app&ref=${refCode}`,
      app_url: cs.app_url, back: t.back, back_href: homeHref + "#work",
      home_href: homeHref, home_aria: opts.a11y.home, sections_aria: opts.a11y.sections,
      alt_href: altPath, alt_lang: opts.alt_lang, switch_aria: opts.a11y.switch, switch_text: lookup(content, "nav.lang", lang),
      cta: lookup(content, "nav.cta", lang), rights: lookup(content, "footer.rights", lang), year: String(new Date().getFullYear()),
      privacy_href: privacyHref(lang), privacy_label: privacyLabel[lang],
    };
    const html = arEyebrows(workTemplate.replace(/\{\{(=?)(\w+)\}\}/g, (_, raw, key) => {
      if (data[key] == null || data[key] === "") throw new Error(`src/work/index.html: no value for "${key}" (${where})`);
      return raw ? data[key] : escape(data[key]);
    }));
    const ld = {
      "@context": "https://schema.org", "@type": "CreativeWork", name: t.seo_title, headline: t.title, description: t.seo_description,
      url: abs(pagePath), inLanguage: lang, image: abs(cs.image),
      author: { "@type": "Organization", "@id": abs("/#organization"), name: lang === "ar" ? "صاغ" : "Sagh", legalName: LEGAL_NAME, url: abs("/") },
      about: { "@type": "SoftwareApplication", name: cs.en.title, alternateName: cs.ar.title, applicationCategory: "BusinessApplication", operatingSystem: "iOS, Android", url: cs.app_url },
    };
    const head = seoHead({ path: pagePath, alt: altPath, lang, title: t.seo_title, description: t.seo_description, type: "article" }) + "\n  " + jsonLd(ld);
    const out = path.join(dist, pagePath.replace(/^\//, ""), "index.html");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, withHead(withGtm(html, lang), head));
    sitemapUrls.push([pagePath, altPath]);
    console.log(`built ${path.relative(root, out)}`);
  }
}

// Google Ads landing pages (card SAG-239): src/landing/index.html + content/landing/<slug>.json → /apps/, /web/,
// /identity/ and /en/<slug>/. Texts: marketing/google-ads-plan/landing-copy.md. One goal (the brief), logo only in
// the header, package cards and project cards reused from the home renderers (cardsOnly), FAQ in <details>.
// Only consent.js is loaded (main.js expects the home page's hero/statement/contact and is not needed here).
{
  const landingTemplate = fs.readFileSync(path.join(root, "src/landing/index.html"), "utf8");
  const landingDir = path.join(root, "content/landing");
  const slugs = fs.readdirSync(landingDir).filter((f) => /^[a-z]+\.json$/.test(f)).map((f) => f.replace(/\.json$/, "")).sort();
  // Words of the template that are not in content/<lang>.json. types: which contact.type_options entry this page's
  // WhatsApp link fills into the site's sentence («أبي تطبيق جوال ونبدأ الحين.»).
  const L = {
    ar: { faq: "أسئلة شائعة", all_work: "كل الأعمال", wa: "أو كلمنا على واتساب", types: { apps: 2, web: 1, identity: 0 } },
    en: { faq: "Common questions", all_work: "All work", wa: "Or message us on WhatsApp", types: { apps: 2, web: 1, identity: 0 } },
  };
  const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>';
  const briefServices = ["identity", "website", "store", "app", "uiux", "social", "other"];   // src/brief/index.html
  for (const slug of slugs) {
    const where = `content/landing/${slug}.json`;
    const page = JSON.parse(fs.readFileSync(path.join(landingDir, `${slug}.json`), "utf8"));
    if (!briefServices.includes(page.service)) throw new Error(`${where}: service must be one of ${briefServices.join(", ")}`);
    const pkgItems = (page.packages || []).map((id) => {
      const it = (packages.items || []).find((x) => x.id === id);
      if (!it) throw new Error(`${where}: package "${id}" is not in content/packages.json`);
      return it;
    });
    const projItems = (page.projects || []).map((title) => {
      const p = projects.find((x) => x.title_ar === title);
      if (!p) throw new Error(`${where}: project "${title}" is not in content/projects.json (match title_ar exactly)`);
      return p;
    });
    for (const [lang, opts] of Object.entries(languages)) {
      const content = JSON.parse(fs.readFileSync(path.join(root, `content/${lang}.json`), "utf8"));
      const t = page[lang];
      if (!t) throw new Error(`${where}: missing "${lang}"`);
      const need = (k) => { if (t[k] == null || t[k] === "") throw new Error(`${where} (${lang}): missing "${k}"`); return t[k]; };
      const en = lang === "en", pre = en ? "/en" : "";
      const pagePath = `${pre}/${slug}/`, altPath = `${en ? "" : "/en"}/${slug}/`, homeHref = en ? "/en/" : "/";
      const briefHref = `${pre}/brief/?service=${page.service}&ref=landing_${slug}`;
      const strip = (html) => html.replace(/ reveal"/g, '"');   // no main.js here → no scroll-reveal
      const section = (cls, inner, labelledby) => `
    <section class="${cls}"${labelledby ? ` aria-labelledby="${labelledby}"` : ""}>
      <div class="container">${inner}
      </div>
    </section>`;
      // «وش تاخذ»
      const bullets = (t.bullets || []).filter(Boolean);
      const bulletsHtml = bullets.length ? section("landing__bullets", `
        <h2 id="landingBulletsTitle" class="landing__h2">${escape(need("bullets_title"))}</h2>
        <ul class="pkg__list landing__list">${bullets.map((b) => `<li>${check}<span>${escape(b)}</span></li>`).join("")}</ul>`, "landingBulletsTitle") : "";
      // packages (or, on /web, the written-quote line and no price at all)
      const pk = lookup(content, "packages", lang);
      let packagesInner = `
        <div class="section-head"><h2 id="landingPackagesTitle" class="section-title">${escape(need("packages_title"))}</h2></div>`;
      if (pkgItems.length) {
        const cards = strip(renderPackages({ items: pkgItems }, pk, lang, waNumber, true)).replace(/data-cta="package_/g, 'data-cta="landing_pkg_');
        packagesInner += `
        <div class="pkg-grid landing__grid" data-count="${pkgItems.length}">${cards}
        </div>
        <p class="packages__foot">${escape(pk.footnote)}</p>`;
      } else {
        packagesInner += `
        <p class="landing__quote">${escape(need("price_note"))}</p>`;
      }
      const packagesHtml = section("packages landing__packages", packagesInner, "landingPackagesTitle");
      // «أعمالنا»: the named projects as plain cards + «كل الأعمال» → home #work
      const pj = lookup(content, "projects", lang);
      const workHtml = projItems.length ? section("landing__work", `
        <div class="section-head"><h2 id="landingWorkTitle" class="section-title">${escape(pj.eyebrow.trim())}</h2></div>
        <div class="landing__grid landing__grid--work" data-count="${projItems.length}">${strip(renderProjects(projItems, pj, lang, true))}
        </div>
        <p class="landing__more"><a class="project__link" href="${homeHref}#work" data-cta="landing_all_work">${escape(L[lang].all_work)}</a></p>`, "landingWorkTitle") : "";
      // FAQ: <details>, plus FAQPage JSON-LD
      const faq = (t.faq || []).filter((f) => f && f.q && f.a);
      const faqHtml = faq.length ? section("landing__faq", `
        <h2 id="landingFaqTitle" class="landing__h2">${escape(L[lang].faq)}</h2>
        <div class="landing__faq-list">${faq.map((f) => `
          <details class="landing__q"><summary>${escape(f.q)}</summary><p>${escape(f.a)}</p></details>`).join("")}
        </div>`, "landingFaqTitle") : "";
      // WhatsApp: the site's own sentence, with this page's project type and «الحين»
      const c = content.contact;
      const typeIdx = L[lang].types[slug] == null ? 0 : L[lang].types[slug];
      const waText = `${c.wa_greeting}\n${c.wa_sentence.replace("{type}", c.type_options[typeIdx]).replace("{timing}", c.timing_options[0])}`;
      const data = {
        lang, dir: opts.dir, title: need("meta_title"), description: need("meta_description"),
        h1: need("h1"), sub: need("sub"), closing: need("closing"),
        bullets: bulletsHtml, packages: packagesHtml, work: workHtml, faq: faqHtml,
        brief_href: briefHref, cta: lookup(content, "nav.cta", lang), reply: lookup(content, "hero.reply", lang),
        wa_href: `https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}`, wa_text: L[lang].wa,
        approach_eyebrow: lookup(content, "approach.eyebrow", lang), approach_title: lookup(content, "approach.title", lang),
        step_1_title: lookup(content, "approach.step_1.title", lang), step_1_text: lookup(content, "approach.step_1.text", lang),
        step_2_title: lookup(content, "approach.step_2.title", lang), step_2_text: lookup(content, "approach.step_2.text", lang),
        step_3_title: lookup(content, "approach.step_3.title", lang), step_3_text: lookup(content, "approach.step_3.text", lang),
        home_href: homeHref, home_aria: opts.a11y.home,
        alt_href: altPath, alt_lang: opts.alt_lang, switch_aria: opts.a11y.switch, switch_text: lookup(content, "nav.lang", lang),
        rights: lookup(content, "footer.rights", lang), year: String(new Date().getFullYear()),
        privacy_href: privacyHref(lang), privacy_label: privacyLabel[lang],
      };
      const html = arEyebrows(landingTemplate.replace(/\{\{(=?)(\w+)\}\}/g, (_, raw, key) => {
        if (data[key] == null) throw new Error(`src/landing/index.html: no value for "${key}" (${where} ${lang})`);
        if (!raw && data[key] === "") throw new Error(`src/landing/index.html: empty value for "${key}" (${where} ${lang})`);
        return raw ? data[key] : escape(data[key]);
      }));
      const org = { "@type": "Organization", "@id": abs("/#organization"), name: en ? "Sagh" : "صاغ", legalName: LEGAL_NAME, url: abs("/") };
      const service = {
        "@context": "https://schema.org", "@type": "Service", name: t.h1, description: t.meta_description, url: abs(pagePath), inLanguage: lang,
        provider: org, areaServed: { "@type": "Country", name: "Saudi Arabia" },
      };
      if (pkgItems.length) service.offers = pkgItems.map((it) => ({
        "@type": "Offer", name: it[`name_${lang}`], url: abs(packageHref(it.id, lang)),
        priceSpecification: it.price_from
          ? { "@type": "PriceSpecification", minPrice: Number(it.price), priceCurrency: "SAR" }
          : { "@type": "PriceSpecification", price: Number(it.price), priceCurrency: "SAR" },
      }));
      const ld = [jsonLd(service)];
      if (faq.length) ld.push(jsonLd({
        "@context": "https://schema.org", "@type": "FAQPage",
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      }));
      const head = seoHead({ path: pagePath, alt: altPath, lang, title: t.meta_title, description: t.meta_description }) + "\n  " + ld.join("\n  ");
      const out = path.join(dist, pagePath.replace(/^\//, ""), "index.html");
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, withHead(withGtm(html, lang), head));
      sitemapUrls.push([pagePath, altPath]);
      console.log(`built ${path.relative(root, out)}`);
    }
  }
}

// Client brief form at /brief (Arabic) and /en/brief (English), noindex; we send its link to leads.
// One template (src/brief/index.html) + one string table per language (src/brief/ar.json, en.json).
// On submit the page opens WhatsApp with the answers, so the number comes from main.js (one place to change it).
const briefTemplate = fs.readFileSync(path.join(root, "src/brief/index.html"), "utf8");
// Google Sheet copy of each brief: the ONE place to set it is src/brief/config.json (see its "_help").
// Both values empty = off. Checked here so a typo fails the build instead of silently losing rows.
const sheet = JSON.parse(fs.readFileSync(path.join(root, "src/brief/config.json"), "utf8"));
const sheetEndpoint = String(sheet.sheet_endpoint || "").trim(), sheetToken = String(sheet.sheet_token || "").trim();
if (!!sheetEndpoint !== !!sheetToken)
  throw new Error("src/brief/config.json: set both sheet_endpoint and sheet_token, or leave both empty");
if (sheetEndpoint && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(sheetEndpoint))
  throw new Error("src/brief/config.json: sheet_endpoint must look like https://script.google.com/macros/s/<id>/exec");
if (sheetToken && !/^[A-Za-z0-9_-]{16,128}$/.test(sheetToken))
  throw new Error("src/brief/config.json: sheet_token must be 16-128 letters, digits, - or _");
console.log(`brief → Google Sheet: ${sheetEndpoint ? "ON" : "off"}`);
const briefLangs = {
  ar: { dir: "rtl", out: "brief/index.html", fonts: ["ibm-plex-sans-arabic-400.woff2", "alexandria.woff2"] },
  en: { dir: "ltr", out: "en/brief/index.html", fonts: ["bricolage-grotesque.woff2", "jetbrains-mono.woff2"] },
};
// Both string tables must have the same keys, so an edit in one language cannot be forgotten in the other.
const keyPaths = (v, p = "") =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.keys(v).flatMap((k) => keyPaths(v[k], p ? `${p}.${k}` : k))
    : [Array.isArray(v) ? `${p}[${v.length}]` : p];
const briefStrings = Object.fromEntries(Object.keys(briefLangs).map((lang) =>
  [lang, JSON.parse(fs.readFileSync(path.join(root, `src/brief/${lang}.json`), "utf8"))]));
const arKeys = new Set(keyPaths(briefStrings.ar)), enKeys = new Set(keyPaths(briefStrings.en));
const keyDiff = [...arKeys].filter((k) => !enKeys.has(k)).concat([...enKeys].filter((k) => !arKeys.has(k)));
if (keyDiff.length) throw new Error(`src/brief/ar.json and en.json differ in: ${keyDiff.join(", ")}`);

for (const [lang, opts] of Object.entries(briefLangs)) {
  const strings = briefStrings[lang];
  const data = {
    lang, dir: opts.dir, meta: strings.meta, privacy_href: privacyHref(lang), privacy_label: privacyLabel[lang],
    preload: opts.fonts.map((f) => `<link rel="preload" href="/fonts/${f}" as="font" type="font/woff2" crossorigin>`).join("\n"),
  };
  // string table as a JS literal; "<" escaped so no text can close the <script> tag
  const json = JSON.stringify(strings).replace(/</g, "\\u003c");
  const html = briefTemplate
    .replace(/\{\{(=?)([\w.]+)\}\}/g, (_, raw, key) => {
      const value = key.split(".").reduce((v, part) => (v == null ? undefined : v[part]), data);
      if (value == null || value === "") throw new Error(`src/brief/${lang}.json: missing "${key}"`);
      return raw ? value : escape(value);
    })
    .replace("/*__STRINGS__*/{}", () => json)
    .replace(/__WHATSAPP_NUMBER__/g, waNumber)
    .replace('"__SHEET_ENDPOINT__"', () => JSON.stringify(sheetEndpoint))
    .replace('"__SHEET_TOKEN__"', () => JSON.stringify(sheetToken));
  const out = path.join(dist, opts.out);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const briefPath = lang === "ar" ? "/brief/" : "/en/brief/";
  fs.writeFileSync(out, withHead(withGtm(html, lang), seoHead({ path: briefPath, lang, title: strings.meta.title, description: strings.meta.description })));
  console.log(`built ${path.relative(root, out)}`);
}

// Privacy notice at /privacy and /en/privacy: src/privacy/index.html + src/privacy/<lang>.md (Legal's text).
const privacyTemplate = fs.readFileSync(path.join(root, "src/privacy/index.html"), "utf8");
const privacyDescription = { ar: "وش نجمع، وليش، ووين يروح، ومتى نحذفه، وكيف تتحكم فيه.", en: "What we collect, why, where it goes, when we delete it, and how you control it." };
for (const [lang, opts] of Object.entries(languages)) {
  const content = JSON.parse(fs.readFileSync(path.join(root, `content/${lang}.json`), "utf8"));
  const file = `src/privacy/${lang}.md`;
  const body = markdown(fs.readFileSync(path.join(root, file), "utf8"), file);
  const title = (/<h1[^>]*>(.*?)<\/h1>/.exec(body) || [])[1];
  if (!title) throw new Error(`${file}: the first line must be a "# " title`);
  const other = lang === "ar" ? "en" : "ar";
  const data = {
    lang, dir: opts.dir, content: body, title: `${title} — ${lang === "ar" ? "صاغ" : "Sagh"}`, description: privacyDescription[lang],
    home_href: lang === "ar" ? "/" : "/en/", home_aria: opts.a11y.home, sections_aria: opts.a11y.sections,
    alt_href: privacyHref(other), alt_lang: other, switch_aria: opts.a11y.switch, switch_text: lookup(content, "nav.lang", lang),
    cta: lookup(content, "nav.cta", lang), rights: lookup(content, "footer.rights", lang), year: String(new Date().getFullYear()),
    privacy_label: privacyLabel[lang],
  };
  const html = privacyTemplate.replace(/\{\{(=?)(\w+)\}\}/g, (_, raw, key) => {
    if (data[key] == null || data[key] === "") throw new Error(`src/privacy/index.html: no value for "${key}" (${lang})`);
    return raw ? data[key] : escape(data[key]);
  });
  const out = path.join(dist, privacyHref(lang).replace(/^\//, ""), "index.html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, withHead(withGtm(html, lang), seoHead({ path: privacyHref(lang) + "/", lang, title: data.title, description: data.description, noOg: true })));
  console.log(`built ${path.relative(root, out)}`);
}

copy("styles.css", "styles.css");
copy("main.js", "main.js");
copy("consent.js", "consent.js");
copy("admin", "admin");
copy("fonts", "fonts");
copy("assets", "assets");
console.log("copied styles.css, main.js, consent.js, admin/, fonts/, assets/");

// Product waitlist pages (cards SAG-48, SAG-49): static, no GTM, no cookies; the form posts to the waitlist Apps Script.
copy("src/hafiztha", "hafiztha");
console.log("copied src/hafiztha/ -> dist/hafiztha/");

// «تمَّت» coming-soon page (card SAG-181): one template, two languages, Arabic at /tammat/ and English at
// /tammat/en/. Static like the Hafiztha page: no form, no GTM, no cookies, no JS. The app's name is the
// "name" key of src/tammat/content.json. Indexable (canonical + hreflang), listed in the sitemap.
{
  const template = fs.readFileSync(path.join(root, "src/tammat/index.html"), "utf8");
  const all = JSON.parse(fs.readFileSync(path.join(root, "src/tammat/content.json"), "utf8"));
  const pages = { ar: { dir: "rtl", path: "/tammat/" }, en: { dir: "ltr", path: "/tammat/en/" } };
  for (const [lang, page] of Object.entries(pages)) {
    const data = { lang, dir: page.dir, ...all[lang] };
    const html = template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (data[key] == null || data[key] === "") throw new Error(`src/tammat/index.html: no value for "${key}" (${lang})`);
      return escape(data[key]);
    });
    const other = pages[lang === "ar" ? "en" : "ar"].path;
    const out = path.join(dist, page.path.replace(/^\//, ""), "index.html");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, withHead(html, seoHead({ path: page.path, alt: other, lang, title: data.title, description: data.description, noOg: true })));
    sitemapUrls.push([page.path, other]);
    console.log(`built ${path.relative(root, out)}`);
  }
  copy("src/tammat/shots", "tammat/shots");
  // Logo F finals (Design, SAG-181): favicon set, web manifest, OG image, the mark and the Arabic lockup.
  for (const f of ["favicon.ico", "favicon.svg", "favicon-16.png", "favicon-32.png", "favicon-48.png", "apple-touch-icon.png",
    "icon-192.png", "icon-512.png", "icon-512-maskable.png", "site.webmanifest", "og-1200x630.png", "mark.svg", "lockup-ar.svg"]) {
    copy(`src/tammat/${f}`, `tammat/${f}`);
  }
}

// «حفظتها» terms and privacy at /hafiztha/terms and /hafiztha/privacy (cards SAG-53, SAG-68): Legal's published
// text in src/hafiztha-legal/*.md + page.html. The app's sign-in and account screens link to these two paths.
// Static like the waitlist page: no GTM, no cookies.
{
  const legalTemplate = fs.readFileSync(path.join(root, "src/hafiztha-legal/page.html"), "utf8");
  // Arabic at /hafiztha/<page>, English at /hafiztha/en/<page> (Legal's translation; the Arabic text governs).
  const legalLangs = {
    ar: { dir: "rtl", suffix: "", base: "/hafiztha/", app_name: "حفظتها", home_aria: "حفظتها، الصفحة الرئيسية", footer: "تطبيق «حفظتها» من مؤسسة صاغ الابتكارية", alt_label: "English",
      pages: { privacy: { description: "وش يجمع تطبيق «حفظتها»، وليش، ووين ينحفظ، ومتى ينحذف، وكيف تتحكم فيه.", label: "سياسة الخصوصية" }, terms: { description: "شروط استخدام تطبيق «حفظتها».", label: "شروط الاستخدام", anchors: { "sharing-lists": "٧. مشاركة القوائم" } } } },
    en: { dir: "ltr", suffix: "-en", base: "/hafiztha/en/", app_name: "Hafiztha", home_aria: "Hafiztha, home page", footer: "Hafiztha is an app by Sagh Innovative Est., Riyadh", alt_label: "العربية",
      pages: { privacy: { description: "What the Hafiztha app collects, why, where it is stored, when it is deleted, and how you control it.", label: "Privacy policy" }, terms: { description: "Terms of use of the Hafiztha app.", label: "Terms of use", anchors: { "sharing-lists": "7. Sharing lists" } } } },
  };
  for (const [lang, L] of Object.entries(legalLangs)) {
    const otherLang = lang === "ar" ? "en" : "ar";
    for (const [name, page] of Object.entries(L.pages)) {
      const other = name === "privacy" ? "terms" : "privacy";
      const file = `src/hafiztha-legal/${name}${L.suffix}.md`;
      const body = markdown(fs.readFileSync(path.join(root, file), "utf8"), file).replace(/ class="legal__title"/g, "");
      const title = (/<h1[^>]*>(.*?)<\/h1>/.exec(body) || [])[1];
      if (!title) throw new Error(`${file}: the first line must be a "# " title`);
      if (/[\[\]]/.test(body.replace(/<[^>]+>/g, ""))) throw new Error(`${file}: a [bracket] is left in the text: it is not the final version`);
      // Headings the app links to (card SAG-95): «قواعد المشاركة» in the app's share confirmation opens
      // <terms>#sharing-lists. The heading is found by its words, so Legal's file stays as Legal wrote it;
      // if the heading is renamed or moved the build fails instead of the link landing at the top of the page.
      let content = body;
      for (const [id, heading] of Object.entries(page.anchors || {})) {
        const plain = `<h2>${escape(heading)}</h2>`;
        if (content.split(plain).length !== 2) throw new Error(`${file}: expected exactly one heading "${heading}" (the app links to #${id})`);
        content = content.replace(plain, `<h2 id="${id}">${escape(heading)}</h2>`);
      }
      const data = {
        lang, dir: L.dir, content, title: title.replace(/<[^>]+>/g, ""), description: page.description, app_name: L.app_name, home_aria: L.home_aria, footer: L.footer,
        other_href: `${L.base}${other}`, other_label: L.pages[other].label,
        alt_href: `${legalLangs[otherLang].base}${name}`, alt_lang: otherLang, alt_label: L.alt_label,
      };
      const html = legalTemplate.replace(/\{\{(=?)(\w+)\}\}/g, (_, raw, key) => {
        if (data[key] == null || data[key] === "") throw new Error(`src/hafiztha-legal/page.html: no value for "${key}" (${lang} ${name})`);
        return raw ? data[key] : escape(data[key]);
      });
      const out = path.join(dist, L.base.replace(/^\//, ""), name, "index.html");
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, withHead(html, `  <link rel="canonical" href="${abs(L.base + name + "/")}" />`));
      console.log(`built ${path.relative(root, out)}`);
    }
  }
}

// The waitlist page is copied as-is; give it a canonical too (only if it has none).
{
  const f = path.join(dist, "hafiztha/index.html");
  const html = fs.readFileSync(f, "utf8");
  if (!/rel="canonical"/.test(html)) fs.writeFileSync(f, withHead(html, `  <link rel="canonical" href="${abs("/hafiztha/")}" />`));
}

// sitemap.xml: home AR/EN + case studies, each with its language pair. /brief and /privacy are left out on purpose.
// robots.txt points to it. (If Cloudflare's "managed robots.txt" is switched on, it is prepended to this file.)
{
  const today = new Date().toISOString().slice(0, 10);
  const urls = sitemapUrls.map(([p, alt]) => {
    const ar = p.startsWith("/en") ? alt : p, en = p.startsWith("/en") ? p : alt;
    return `  <url>
    <loc>${abs(p)}</loc>
    <lastmod>${today}</lastmod>
    <xhtml:link rel="alternate" hreflang="ar" href="${abs(ar)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${abs(en)}"/>
  </url>`;
  }).join("\n");
  fs.writeFileSync(path.join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`);
  fs.writeFileSync(path.join(dist, "robots.txt"), `User-agent: *
Allow: /
Disallow: /admin/

Sitemap: ${abs("/sitemap.xml")}
`);
  console.log(`built dist/sitemap.xml (${sitemapUrls.length} pages) and dist/robots.txt`);
}
