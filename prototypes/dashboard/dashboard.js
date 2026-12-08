/* ==========================================================
   Sagh dashboard: clickable prototype (SAG-125).
   Everything here is FAKE demo data held in memory: reload resets it.
   No network calls, no storage, no framework.
   ========================================================== */
"use strict";

/* ---------- Fixed "today" so the demo always reads the same ---------- */
const TODAY = "2026-12-08";
const THIS_MONTH = TODAY.slice(0, 7);

/* ---------- Targets (Sagh priorities v3, 90-day window) ---------- */
const TARGETS = { collected: 20000, quotes: 6, signed: 2, winRate: 30, qualified: 5 };

/* ---------- Words ---------- */
const I18N = {
  ar: {
    title: "لوحة صاغ (نموذج تجريبي)",
    skip: "تخطَّ إلى المحتوى", navLabel: "القائمة", brand: "صاغ", brandSub: "لوحة الإدارة",
    "nav.report": "التقرير", "nav.leads": "العملاء المحتملين", "nav.pipeline": "الصفقات", "nav.products": "المنتجات",
    sidebarNote: "نموذج محلي. البيانات وهمية وتُمسح عند إعادة التحميل.",
    searchPlaceholder: "ابحث في العملاء والصفقات", demo: "بيانات تجريبية", langOther: "English",
    printTitle: "تقرير المبيعات",
    "report.title": "التقرير", "report.sub": "أهداف 90 يومًا: 16 نوفمبر 2026 إلى 14 فبراير 2027",
    "report.print": "اطبع التقرير", "report.quota": "نسبة تحقيق الهدف", "report.monthly": "المحصّل شهريًا",
    "kpi.collected": "المحصّل", "kpi.quotes": "عروض أسعار مرسلة", "kpi.signed": "عقود موقّعة",
    "kpi.winRate": "نسبة الفوز", "kpi.qualified": "عملاء مؤهلون هذا الشهر",
    target: "الهدف", met: "تحقق الهدف", notMet: "باقي", of: "من",
    gaugeCaption: "المحصّل من هدف 20,000 ر.س",
    legendDone: "محصّل", legendNow: "الشهر الحالي", legendPace: "الوتيرة المطلوبة شهريًا",
    barsLabel: "أعمدة المحصّل لكل شهر",
    best: "أفضل صفقة", bestOpen: "افتح في الصفقات", bestNone: "لا توجد صفقات بعد",
    "leads.title": "العملاء المحتملين", "leads.search": "ابحث", "leads.searchPh": "ابحث بالاسم أو الخطوة التالية",
    "leads.filter": "الحالة", "leads.all": "كل الحالات", "leads.newStatus": "الحالة الجديدة",
    "leads.assign": "عيّن الحالة", "leads.clearSel": "ألغِ التحديد", "leads.caption": "قائمة العملاء المحتملين",
    "leads.count": (n, t) => `${n} من ${t} عميل`, "leads.selected": (n) => `تم تحديد ${n}`,
    "leads.selectAll": "حدد الكل الظاهر", "leads.selectRow": (name) => `حدد ${name}`, "leads.empty": "لا نتائج. جرّب كلمة أخرى أو حالة أخرى.",
    "leads.changed": (n) => `تغيّرت حالة ${n} عميل`, "leads.undone": "تم التراجع",
    "col.name": "الاسم", "col.source": "المصدر", "col.date": "التاريخ", "col.status": "الحالة", "col.next": "الخطوة التالية",
    "status.new": "جديد", "status.contacted": "تم التواصل", "status.qualified": "مؤهل", "status.lost": "غير مناسب",
    "source.whatsapp": "واتساب", "source.instagram": "إنستغرام", "source.referral": "توصية", "source.website": "الموقع",
    "pipe.title": "الصفقات", "pipe.viewMode": "طريقة العرض", "pipe.board": "لوحة", "pipe.list": "قائمة",
    "pipe.hint": "اسحب البطاقة بين الأعمدة، أو ركّز على مقبضها واضغط مسافة ثم الأسهم ثم مسافة.",
    "pipe.sum": (n, v) => `${n} صفقة مفتوحة بقيمة ${v}`, "pipe.grip": (name) => `انقل ${name}`,
    "pipe.moved": (name, st) => `نُقلت ${name} إلى ${st}`, "pipe.picked": (name, st) => `التقطت ${name} في ${st}. الأسهم للنقل، مسافة للإفلات، Esc للإلغاء.`,
    "pipe.cancel": "أُلغي النقل", "pipe.stageOf": (name) => `مرحلة ${name}`, "pipe.empty": "اسحب صفقة هنا",
    "col.client": "العميل", "col.package": "الباقة", "col.value": "القيمة", "col.stage": "المرحلة",
    "stage.lead": "عميل محتمل", "stage.quote": "عرض مرسل", "stage.negotiating": "تفاوض", "stage.signed": "موقّع", "stage.paid": "مدفوع",
    "pkg.identity": "هوية بصرية", "pkg.landing": "صفحة هبوط", "pkg.website": "موقع إلكتروني", "pkg.mvp": "تطبيق MVP",
    "prod.title": "المنتجات", "prod.sub": "منتجات صاغ الخاصة", "prod.name": "حفظتها",
    "prod.placeholder": "أرقام مؤقتة", "prod.users": "المستخدمون", "prod.subs": "المشتركون", "prod.saves": "الحفظ",
    "prod.spark": "الحفظ اليومي، آخر 30 يومًا", "prod.sparkLabel": "خط الحفظ اليومي لآخر 30 يومًا (أرقام مؤقتة)",
    "prod.note": "هذه الأرقام وهمية. في نسخة لاحقة تُقرأ من واجهة «حفظتها» للقراءة فقط بعد الموافقة.",
    "prod.daysAgo": "قبل 30 يومًا", "prod.today": "اليوم",
    "cmdk.label": "بحث سريع", "cmdk.ph": "اكتب اسم عميل أو صفقة", "cmdk.results": "النتائج",
    "cmdk.leads": "العملاء المحتملين", "cmdk.deals": "الصفقات", "cmdk.none": "لا نتائج",
    undo: "تراجع", example: "مثال",
  },
  en: {
    title: "Sagh dashboard (prototype)",
    skip: "Skip to content", navLabel: "Menu", brand: "Sagh", brandSub: "Admin dashboard",
    "nav.report": "Report", "nav.leads": "Leads", "nav.pipeline": "Pipeline", "nav.products": "Products",
    sidebarNote: "Local prototype. Data is fake and resets on reload.",
    searchPlaceholder: "Search leads and deals", demo: "Demo data", langOther: "العربية",
    printTitle: "Sales report",
    "report.title": "Report", "report.sub": "90-day goals: 16 Nov 2026 to 14 Feb 2027",
    "report.print": "Print report", "report.quota": "Quota attainment", "report.monthly": "Collected per month",
    "kpi.collected": "Collected", "kpi.quotes": "Quotes sent", "kpi.signed": "Contracts signed",
    "kpi.winRate": "Win rate", "kpi.qualified": "Qualified leads this month",
    target: "Target", met: "Target met", notMet: "To go", of: "of",
    gaugeCaption: "Collected of the SAR 20,000 target",
    legendDone: "Collected", legendNow: "This month", legendPace: "Required monthly pace",
    barsLabel: "Bars of collected revenue per month",
    best: "Best deal", bestOpen: "Open in pipeline", bestNone: "No deals yet",
    "leads.title": "Leads", "leads.search": "Search", "leads.searchPh": "Search by name or next step",
    "leads.filter": "Status", "leads.all": "All statuses", "leads.newStatus": "New status",
    "leads.assign": "Assign status", "leads.clearSel": "Clear selection", "leads.caption": "List of leads",
    "leads.count": (n, t) => `${n} of ${t} leads`, "leads.selected": (n) => `${n} selected`,
    "leads.selectAll": "Select all shown", "leads.selectRow": (name) => `Select ${name}`, "leads.empty": "No results. Try another word or status.",
    "leads.changed": (n) => `Status changed for ${n} lead${n === 1 ? "" : "s"}`, "leads.undone": "Undone",
    "col.name": "Name", "col.source": "Source", "col.date": "Date", "col.status": "Status", "col.next": "Next step",
    "status.new": "New", "status.contacted": "Contacted", "status.qualified": "Qualified", "status.lost": "Not a fit",
    "source.whatsapp": "WhatsApp", "source.instagram": "Instagram", "source.referral": "Referral", "source.website": "Website",
    "pipe.title": "Pipeline", "pipe.viewMode": "View", "pipe.board": "Board", "pipe.list": "List",
    "pipe.hint": "Drag a card between columns, or focus its handle and press Space, the arrow keys, then Space.",
    "pipe.sum": (n, v) => `${n} open deals worth ${v}`, "pipe.grip": (name) => `Move ${name}`,
    "pipe.moved": (name, st) => `${name} moved to ${st}`, "pipe.picked": (name, st) => `Picked up ${name} in ${st}. Arrows move, Space drops, Esc cancels.`,
    "pipe.cancel": "Move cancelled", "pipe.stageOf": (name) => `Stage of ${name}`, "pipe.empty": "Drop a deal here",
    "col.client": "Client", "col.package": "Package", "col.value": "Value", "col.stage": "Stage",
    "stage.lead": "Lead", "stage.quote": "Quote sent", "stage.negotiating": "Negotiating", "stage.signed": "Signed", "stage.paid": "Paid",
    "pkg.identity": "Brand identity", "pkg.landing": "Landing page", "pkg.website": "Website", "pkg.mvp": "MVP app",
    "prod.title": "Products", "prod.sub": "Sagh's own products", "prod.name": "Hafiztha",
    "prod.placeholder": "Placeholder numbers", "prod.users": "Users", "prod.subs": "Subscribers", "prod.saves": "Saves",
    "prod.spark": "Daily saves, last 30 days", "prod.sparkLabel": "Line of daily saves over the last 30 days (placeholder numbers)",
    "prod.note": "These numbers are fake. A later version reads them from a read-only Hafiztha endpoint, after approval.",
    "prod.daysAgo": "30 days ago", "prod.today": "Today",
    "cmdk.label": "Quick search", "cmdk.ph": "Type a lead or deal name", "cmdk.results": "Results",
    "cmdk.leads": "Leads", "cmdk.deals": "Deals", "cmdk.none": "No results",
    undo: "Undo", example: "Example",
  },
};

const STATUSES = ["new", "contacted", "qualified", "lost"];
const STAGES = ["lead", "quote", "negotiating", "signed", "paid"];

/* ---------- Fake data (fictional names, all marked as examples) ---------- */
const LEADS = [
  { id: "L1", ar: "مخبز السنبلة", en: "Sunbula Bakery", source: "referral", date: "2026-11-18", status: "qualified", next: { ar: "تم الدفع، اطلب رأيه", en: "Paid, ask for a review" } },
  { id: "L2", ar: "عيادات ندى للأسنان", en: "Nada Dental Clinics", source: "website", date: "2026-11-20", status: "qualified", next: { ar: "سلّم الملفات النهائية", en: "Hand over final files" } },
  { id: "L3", ar: "مقهى درب الحرير", en: "Silk Road Café", source: "instagram", date: "2026-11-24", status: "qualified", next: { ar: "اجتماع انطلاق الأحد", en: "Kick-off meeting Sunday" } },
  { id: "L4", ar: "متجر نخلة للتمور", en: "Nakhla Dates Store", source: "whatsapp", date: "2026-12-01", status: "qualified", next: { ar: "رد على طلب الخصم", en: "Answer the discount request" } },
  { id: "L5", ar: "مكتب رواسي للمحاماة", en: "Rawasi Law Office", source: "referral", date: "2026-12-02", status: "qualified", next: { ar: "متابعة العرض بعد 3 أيام", en: "Follow up on quote in 3 days" } },
  { id: "L6", ar: "أكاديمية مدار", en: "Madar Academy", source: "website", date: "2026-12-03", status: "contacted", next: { ar: "احجز مكالمة تعارف", en: "Book an intro call" } },
  { id: "L7", ar: "شركة جسور اللوجستية", en: "Jusoor Logistics", source: "whatsapp", date: "2026-12-04", status: "new", next: { ar: "رد خلال 48 ساعة", en: "Reply within 48 hours" } },
  { id: "L8", ar: "مطعم سفرة نجد", en: "Sufrat Najd Restaurant", source: "instagram", date: "2026-12-05", status: "contacted", next: { ar: "أرسل أمثلة أعمال", en: "Send portfolio examples" } },
  { id: "L9", ar: "استوديو لمسة للتصوير", en: "Lamsa Photo Studio", source: "instagram", date: "2026-12-06", status: "new", next: { ar: "اسأل عن الميزانية", en: "Ask about budget" } },
  { id: "L10", ar: "نادي خطوة الرياضي", en: "Khatwa Sports Club", source: "referral", date: "2026-12-06", status: "qualified", next: { ar: "جهّز عرض تطبيق MVP", en: "Prepare MVP app quote" } },
  { id: "L11", ar: "عطور عنبر", en: "Anbar Perfumes", source: "website", date: "2026-12-07", status: "new", next: { ar: "أرسل نموذج الموجز", en: "Send the brief form" } },
  { id: "L12", ar: "مزرعة الريف الأخضر", en: "Green Rif Farm", source: "whatsapp", date: "2026-11-27", status: "lost", next: { ar: "لا شيء، الميزانية غير كافية", en: "None, budget too small" } },
  { id: "L13", ar: "منصة تعلّم", en: "Taallam Platform", source: "website", date: "2026-11-29", status: "lost", next: { ar: "تطبيق كبير، خارج النطاق الآن", en: "Large app, out of scope now" } },
  { id: "L14", ar: "صيدلية شفاء", en: "Shifa Pharmacy", source: "referral", date: "2026-12-08", status: "new", next: { ar: "اتصل صباح الغد", en: "Call tomorrow morning" } },
];

const DEALS = [
  { id: "D1", lead: "L1", pkg: "identity", value: 4500, stage: "paid", paidMonth: "2026-12" },
  { id: "D2", lead: "L2", pkg: "landing", value: 3000, stage: "paid", paidMonth: "2026-11" },
  { id: "D3", lead: "L3", pkg: "website", value: 6500, stage: "signed" },
  { id: "D4", lead: "L4", pkg: "mvp", value: 4000, stage: "negotiating" },
  { id: "D5", lead: "L5", pkg: "website", value: 3500, stage: "quote" },
  { id: "D6", lead: "L10", pkg: "mvp", value: 4000, stage: "lead" },
  { id: "D7", lead: "L6", pkg: "landing", value: 2500, stage: "lead" },
  { id: "D8", lead: "L8", pkg: "identity", value: 3800, stage: "lead" },
  { id: "D9", lead: "L11", pkg: "identity", value: 5200, stage: "lead" },
];

/* Collected before the deals above (fake). Window months after this month are future. */
const MONTHS = ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"];
const HISTORY = { "2026-09": 1200, "2026-10": 2400 };

const PRODUCT = { users: 1240, subs: 86, saves: 9310, spark: [212, 230, 198, 260, 284, 251, 240, 302, 318, 290, 276, 330, 345, 312, 298, 356, 372, 340, 330, 388, 402, 371, 360, 415, 430, 398, 386, 444, 461, 452] };

/* ---------- State ---------- */
const state = {
  lang: "ar",
  view: "report",
  leadSort: { key: "date", dir: -1 },
  leadQuery: "",
  leadStatus: "all",
  selected: new Set(),
  pipeMode: "board",
  undo: null,
};

/* ---------- Helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const t = (key, ...args) => { const v = I18N[state.lang][key]; return typeof v === "function" ? v(...args) : (v ?? key); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = new Intl.NumberFormat("en-US");
const num = (n) => nf.format(Math.round(n));
// Percent kept as one left-to-right unit inside Arabic text (else it shows as "%30").
const pctTxt = (n) => (state.lang === "ar" ? `⁦${n}%⁩` : `${n}%`);
const pct = pctTxt;
const sar = (n) => (state.lang === "ar" ? `${num(n)} ر.س` : `SAR ${num(n)}`);
const leadById = (id) => LEADS.find((l) => l.id === id);
const leadName = (l) => l[state.lang];
const dealName = (d) => leadName(leadById(d.lead));
const exTag = () => `<span class="ex">${esc(t("example"))}</span>`;
const isRtl = () => state.lang === "ar";
function fmtDate(iso, opts = { day: "numeric", month: "short" }) {
  const loc = state.lang === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB";
  return new Intl.DateTimeFormat(loc, { ...opts, timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
}
function monthLabel(ym) { return fmtDate(ym + "-01", { month: "short" }); }
function announce(msg) { const a = $("#announcer"); a.textContent = ""; requestAnimationFrame(() => { a.textContent = msg; }); }
function norm(s) { return String(s).toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي"); }

/* ---------- Metrics (computed from the in-memory deals) ---------- */
function metrics() {
  const idx = (s) => STAGES.indexOf(s);
  const collected = DEALS.filter((d) => d.stage === "paid").reduce((a, d) => a + d.value, 0);
  const quotes = DEALS.filter((d) => idx(d.stage) >= idx("quote")).length;
  const signed = DEALS.filter((d) => idx(d.stage) >= idx("signed")).length;
  const winRate = quotes ? Math.round((signed / quotes) * 100) : 0;
  const qualified = LEADS.filter((l) => l.status === "qualified" && l.date.startsWith(THIS_MONTH)).length;
  return { collected, quotes, signed, winRate, qualified };
}
function monthlyCollected() {
  return MONTHS.map((m) => ({
    m,
    v: (HISTORY[m] || 0) + DEALS.filter((d) => d.stage === "paid" && d.paidMonth === m).reduce((a, d) => a + d.value, 0),
  }));
}

/* ==========================================================
   Static labels + language
   ========================================================== */
function applyLang() {
  const html = document.documentElement;
  html.lang = state.lang;
  html.dir = isRtl() ? "rtl" : "ltr";
  document.title = t("title");
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  const lt = $("#langToggle");
  lt.textContent = t("langOther");
  lt.lang = isRtl() ? "en" : "ar";
  $("#printDate").textContent = fmtDate(TODAY, { day: "numeric", month: "long", year: "numeric" });
  renderAll();
}

/* ==========================================================
   Navigation
   ========================================================== */
function showView(view, { focus = true } = {}) {
  state.view = view;
  $$(".nav-item").forEach((b) => { if (b.dataset.view === view) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  $$("[data-view-panel]").forEach((p) => { p.hidden = p.dataset.viewPanel !== view; });
  if (focus) $(`#view-${view} h1`).focus({ preventScroll: false });
  window.scrollTo(0, 0);
}

/* ==========================================================
   Report
   ========================================================== */
function renderReport() {
  const m = metrics();
  const cards = [
    { key: "collected", value: sar(m.collected), ratio: m.collected / TARGETS.collected, target: sar(TARGETS.collected), met: m.collected >= TARGETS.collected, left: sar(Math.max(0, TARGETS.collected - m.collected)) },
    { key: "quotes", value: num(m.quotes), ratio: m.quotes / TARGETS.quotes, target: num(TARGETS.quotes), met: m.quotes >= TARGETS.quotes, left: num(Math.max(0, TARGETS.quotes - m.quotes)) },
    { key: "signed", value: num(m.signed), ratio: m.signed / TARGETS.signed, target: num(TARGETS.signed), met: m.signed >= TARGETS.signed, left: num(Math.max(0, TARGETS.signed - m.signed)) },
    { key: "winRate", value: pct(m.winRate), ratio: m.winRate / TARGETS.winRate, target: pct(TARGETS.winRate), met: m.winRate >= TARGETS.winRate, left: pct(Math.max(0, TARGETS.winRate - m.winRate)) },
    { key: "qualified", value: num(m.qualified), ratio: m.qualified / TARGETS.qualified, target: num(TARGETS.qualified), met: m.qualified >= TARGETS.qualified, left: num(Math.max(0, TARGETS.qualified - m.qualified)) },
  ];
  $("#kpis").innerHTML = cards.map((c) => `
    <article class="card kpi${c.met ? " is-met" : ""}">
      <h2 class="kpi-label">${esc(t("kpi." + c.key))}</h2>
      <p class="kpi-value num">${esc(c.value)}</p>
      <p class="kpi-target">${esc(t("target"))}: <span class="num">${esc(c.target)}</span></p>
      <div class="meter" role="img" aria-label="${esc(`${Math.round(Math.min(c.ratio, 9.99) * 100)}% ${t("of")} ${t("target")}`)}"><span style="width:${Math.min(100, c.ratio * 100).toFixed(1)}%"></span></div>
      <p class="kpi-state">${c.met ? esc(t("met")) : `${esc(t("notMet"))}: <span class="num">${esc(c.left)}</span>`}</p>
    </article>`).join("");

  renderGauge(m.collected / TARGETS.collected);
  renderBars();
  renderBest();
}

function renderGauge(ratio) {
  const pct = Math.round(ratio * 100);
  const shown = Math.min(1, ratio) * 100;
  // Semicircle from left to right. In RTL it starts from the right (reading direction).
  const flip = isRtl() ? ' transform="translate(200 0) scale(-1 1)"' : "";
  const ticks = [0, 25, 50, 75, 100].map((p) => {
    const a = Math.PI * (1 - p / 100);
    const x1 = 100 + 70 * Math.cos(a), y1 = 100 - 70 * Math.sin(a);
    const x2 = 100 + 62 * Math.cos(a), y2 = 100 - 62 * Math.sin(a);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="rgba(26,26,23,.35)" stroke-width="1.5"/>`;
  }).join("");
  $("#gauge").innerHTML = `
    <div class="gauge-wrap">
      <svg viewBox="0 0 200 112" role="img" aria-label="${esc(`${pct}% — ${t("gaugeCaption")}`)}">
        <g${flip}>
          <path d="M 18 100 A 82 82 0 0 1 182 100" fill="none" stroke="#f4f2ee" stroke-width="20" stroke-linecap="round"/>
          <path d="M 18 100 A 82 82 0 0 1 182 100" fill="none" stroke="#a6c41a" stroke-width="20" stroke-linecap="round" pathLength="100" stroke-dasharray="${shown} 100" transform="translate(0 2)" opacity=".9"/>
          <path d="M 18 100 A 82 82 0 0 1 182 100" fill="none" stroke="#d1ff33" stroke-width="20" stroke-linecap="round" pathLength="100" stroke-dasharray="${shown} 100"/>
          ${ticks}
        </g>
      </svg>
      <p class="gauge-value num">${esc(pctTxt(pct))}</p>
      <p class="gauge-caption"><span class="num">${esc(sar(metrics().collected))}</span><br>${esc(t("gaugeCaption"))}</p>
    </div>`;
}

function renderBars() {
  const data = monthlyCollected();
  const W = 600, H = 230, top = 24, bottom = 32, left = 8, right = 8;
  const pace = TARGETS.collected / 3;
  const max = Math.max(pace, ...data.map((d) => d.v)) * 1.15;
  const plotH = H - top - bottom;
  const slot = (W - left - right) / data.length;
  const bw = Math.min(56, slot * 0.56);
  const y = (v) => top + plotH - (v / max) * plotH;
  const bars = data.map((d, i) => {
    const pos = isRtl() ? data.length - 1 - i : i; // RTL: time runs right to left
    const cx = left + slot * pos + slot / 2;
    const isNow = d.m === THIS_MONTH;
    const future = d.m > THIS_MONTH;
    const h = Math.max(2, (d.v / max) * plotH);
    const fill = isNow ? "#d1ff33" : "#1a1a17";
    const rect = future
      ? `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(top + plotH - 2).toFixed(1)}" width="${bw.toFixed(1)}" height="2" fill="rgba(26,26,23,.25)"/>`
      : `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(top + plotH - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="${fill}"${isNow ? ' stroke="#a6c41a" stroke-width="1.5"' : ""}/>`;
    const val = future ? "" : `<text class="bar-val" x="${cx.toFixed(1)}" y="${(top + plotH - h - 8).toFixed(1)}" text-anchor="middle">${esc(num(d.v))}</text>`;
    return `<g><title>${esc(`${monthLabel(d.m)}: ${sar(d.v)}`)}</title>${rect}${val}<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(monthLabel(d.m))}</text></g>`;
  }).join("");
  const py = y(pace).toFixed(1);
  const summary = data.filter((d) => d.m <= THIS_MONTH).map((d) => `${monthLabel(d.m)} ${sar(d.v)}`).join("، ");
  $("#bars").innerHTML = `
    <div class="bars">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${t("barsLabel")}: ${summary}`)}">
        <line x1="${left}" y1="${top + plotH}" x2="${W - right}" y2="${top + plotH}" stroke="rgba(26,26,23,.2)"/>
        <line x1="${left}" y1="${py}" x2="${W - right}" y2="${py}" stroke="#1a1a17" stroke-width="1.5" stroke-dasharray="5 5"/>
        ${bars}
      </svg>
      <div class="legend"><span><i class="l-done"></i>${esc(t("legendDone"))}</span><span><i class="l-now"></i>${esc(t("legendNow"))}</span><span><i class="l-pace"></i>${esc(t("legendPace"))}: <span class="num">${esc(sar(pace))}</span></span></div>
    </div>`;
}

function renderBest() {
  const open = DEALS.slice().sort((a, b) => b.value - a.value || STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage));
  const d = open[0];
  if (!d) { $("#bestDeal").innerHTML = `<p>${esc(t("bestNone"))}</p>`; return; }
  $("#bestDeal").innerHTML = `
    <h2 class="eyebrow">${esc(t("best"))}</h2>
    <p class="best-name">${esc(dealName(d))}${exTag()}</p>
    <p class="best-value num">${esc(sar(d.value))}</p>
    <p class="best-meta">${esc(t("pkg." + d.pkg))} · ${esc(t("stage." + d.stage))}</p>
    <button class="btn" type="button" data-goto-deal="${d.id}">${esc(t("bestOpen"))}</button>`;
}

/* ==========================================================
   Leads
   ========================================================== */
function visibleLeads() {
  const q = norm(state.leadQuery.trim());
  const { key, dir } = state.leadSort;
  return LEADS
    .filter((l) => state.leadStatus === "all" || l.status === state.leadStatus)
    .filter((l) => !q || norm(`${l.ar} ${l.en} ${l.next.ar} ${l.next.en} ${t("source." + l.source)}`).includes(q))
    .sort((a, b) => {
      const va = key === "name" ? leadName(a) : key === "next" ? a.next[state.lang] : key === "source" ? t("source." + a.source) : key === "status" ? STATUSES.indexOf(a.status) : a.date;
      const vb = key === "name" ? leadName(b) : key === "next" ? b.next[state.lang] : key === "source" ? t("source." + b.source) : key === "status" ? STATUSES.indexOf(b.status) : b.date;
      const c = typeof va === "number" ? va - vb : String(va).localeCompare(String(vb), state.lang);
      return c * dir || a.id.localeCompare(b.id);
    });
}

function renderLeadControls() {
  const f = $("#leadFilter");
  f.innerHTML = `<option value="all">${esc(t("leads.all"))}</option>` + STATUSES.map((s) => `<option value="${s}">${esc(t("status." + s))}</option>`).join("");
  f.value = state.leadStatus;
  $("#bulkStatus").innerHTML = STATUSES.map((s) => `<option value="${s}">${esc(t("status." + s))}</option>`).join("");
}

function renderLeads() {
  const rows = visibleLeads();
  const cols = ["name", "source", "date", "status", "next"];
  const allChecked = rows.length > 0 && rows.every((l) => state.selected.has(l.id));
  const someChecked = rows.some((l) => state.selected.has(l.id));
  $("#leadHead").innerHTML = `<th class="col-check" scope="col"><input type="checkbox" id="selAll" aria-label="${esc(t("leads.selectAll"))}" ${allChecked ? "checked" : ""}></th>` +
    cols.map((c) => {
      const sort = state.leadSort.key === c ? ` aria-sort="${state.leadSort.dir === 1 ? "ascending" : "descending"}"` : "";
      return `<th scope="col"${sort}><button type="button" class="sort-btn" data-sort="${c}">${esc(t("col." + c))}</button></th>`;
    }).join("");
  $("#selAll").indeterminate = someChecked && !allChecked;
  $("#leadBody").innerHTML = rows.length ? rows.map((l) => `
    <tr data-id="${l.id}"${state.selected.has(l.id) ? ' class="is-selected"' : ""}>
      <td class="col-check"><input type="checkbox" data-sel="${l.id}" aria-label="${esc(t("leads.selectRow", leadName(l)))}" ${state.selected.has(l.id) ? "checked" : ""}></td>
      <th scope="row" class="lead-name">${esc(leadName(l))}${exTag()}</th>
      <td>${esc(t("source." + l.source))}</td>
      <td class="num">${esc(fmtDate(l.date))}</td>
      <td><span class="pill pill-${l.status}">${esc(t("status." + l.status))}</span></td>
      <td>${esc(l.next[state.lang])}</td>
    </tr>`).join("") : `<tr><td colspan="6" class="empty">${esc(t("leads.empty"))}</td></tr>`;
  $("#leadsCount").textContent = t("leads.count", rows.length, LEADS.length);
  const n = state.selected.size;
  $("#bulkbar").hidden = n === 0;
  $("#bulkCount").textContent = t("leads.selected", n);
}

function assignStatus(status) {
  const ids = Array.from(state.selected);
  if (!ids.length) return;
  const before = ids.map((id) => ({ id, status: leadById(id).status }));
  ids.forEach((id) => { leadById(id).status = status; });
  state.selected.clear();
  showToast(t("leads.changed", ids.length), () => {
    before.forEach((b) => { leadById(b.id).status = b.status; });
    ids.forEach((id) => state.selected.add(id));
    renderLeads(); renderReport();
    announce(t("leads.undone"));
  });
  renderLeads(); renderReport();
}

/* ---------- Toast with Undo ---------- */
let toastTimer = 0;
function showToast(msg, undoFn) {
  state.undo = undoFn;
  $("#toastMsg").textContent = msg;
  $("#toastUndo").hidden = !undoFn;
  $("#toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 8000);
}
function hideToast() { $("#toast").hidden = true; state.undo = null; }

/* ==========================================================
   Pipeline
   ========================================================== */
const GRIP_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5" cy="3" r="1.4"/><circle cx="11" cy="3" r="1.4"/><circle cx="5" cy="8" r="1.4"/><circle cx="11" cy="8" r="1.4"/><circle cx="5" cy="13" r="1.4"/><circle cx="11" cy="13" r="1.4"/></svg>';

function renderPipeline() {
  const open = DEALS.filter((d) => d.stage !== "paid");
  $("#pipeSum").textContent = t("pipe.sum", open.length, sar(open.reduce((a, d) => a + d.value, 0)));
  $$(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === state.pipeMode)));
  $("#pipeBoard").hidden = state.pipeMode !== "board";
  $("#pipeList").hidden = state.pipeMode !== "list";
  $("#pipeHint").hidden = state.pipeMode !== "board";

  $("#pipeBoard").innerHTML = STAGES.map((s) => {
    const items = DEALS.filter((d) => d.stage === s);
    const total = items.reduce((a, d) => a + d.value, 0);
    return `
      <section class="col" data-stage="${s}" aria-labelledby="col-${s}">
        <div class="col-head"><h2 class="col-title" id="col-${s}">${esc(t("stage." + s))}</h2><span class="col-count num">${items.length}</span></div>
        <p class="col-total num">${esc(sar(total))}</p>
        <ul class="col-cards">
          ${items.map(dealCard).join("") || `<li class="hint" style="margin:0;padding:8px 4px">${esc(t("pipe.empty"))}</li>`}
        </ul>
      </section>`;
  }).join("");

  $("#pipeList").innerHTML = `
    <table class="table">
      <thead><tr><th scope="col">${esc(t("col.client"))}</th><th scope="col">${esc(t("col.package"))}</th><th scope="col">${esc(t("col.value"))}</th><th scope="col">${esc(t("col.stage"))}</th></tr></thead>
      <tbody>${DEALS.slice().sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage) || b.value - a.value).map((d) => `
        <tr data-deal-row="${d.id}">
          <th scope="row" class="lead-name">${esc(dealName(d))}${exTag()}</th>
          <td>${esc(t("pkg." + d.pkg))}</td>
          <td class="num">${esc(sar(d.value))}</td>
          <td><select class="stage-select" data-stage-for="${d.id}" aria-label="${esc(t("pipe.stageOf", dealName(d)))}">
            ${STAGES.map((s) => `<option value="${s}"${s === d.stage ? " selected" : ""}>${esc(t("stage." + s))}</option>`).join("")}
          </select></td>
        </tr>`).join("")}
      </tbody>
    </table>`;
}

function dealCard(d) {
  return `
    <li class="deal" data-deal="${d.id}">
      <span class="deal-name">${esc(dealName(d))}${exTag()}</span>
      <button type="button" class="grip" data-grip="${d.id}" aria-label="${esc(t("pipe.grip", dealName(d)))}" aria-describedby="pipeHint">${GRIP_SVG}</button>
      <span class="deal-meta"><span>${esc(t("pkg." + d.pkg))}</span><span class="deal-value num">${esc(sar(d.value))}</span></span>
    </li>`;
}

function moveDeal(id, stage, { silent = false } = {}) {
  const d = DEALS.find((x) => x.id === id);
  if (!d || d.stage === stage) return false;
  d.stage = stage;
  if (stage === "paid") d.paidMonth = d.paidMonth || THIS_MONTH;
  else delete d.paidMonth;
  renderPipeline(); renderReport();
  if (!silent) announce(t("pipe.moved", dealName(d), t("stage." + stage)));
  return true;
}

/* ---------- Pointer drag (mouse anywhere on the card, touch/pen on the handle) ---------- */
let drag = null;
function onPointerDown(e) {
  const card = e.target.closest(".deal");
  if (!card || e.button !== 0) return;
  const onGrip = !!e.target.closest(".grip");
  if (e.pointerType !== "mouse" && !onGrip) return; // touch: page scroll stays free outside the handle
  if (kbDrag) return;
  drag = { id: card.dataset.deal, card, x0: e.clientX, y0: e.clientY, ghost: null, over: null, pid: e.pointerId };
  card.setPointerCapture(e.pointerId);
  card.addEventListener("pointermove", onPointerMove);
  card.addEventListener("pointerup", onPointerUp);
  card.addEventListener("pointercancel", endDrag);
}
function onPointerMove(e) {
  if (!drag) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
    const r = drag.card.getBoundingClientRect();
    drag.ghost = drag.card.cloneNode(true);
    drag.ghost.classList.add("ghost");
    drag.ghost.style.width = r.width + "px";
    drag.ghost.setAttribute("aria-hidden", "true");
    drag.dx = e.clientX - r.left; drag.dy = e.clientY - r.top;
    document.body.appendChild(drag.ghost);
    drag.card.classList.add("is-dragging");
  }
  e.preventDefault();
  drag.ghost.style.left = e.clientX - drag.dx + "px";
  drag.ghost.style.top = e.clientY - drag.dy + "px";
  const col = document.elementFromPoint(e.clientX, e.clientY)?.closest(".col");
  if (col !== drag.over) { drag.over?.classList.remove("is-over"); col?.classList.add("is-over"); drag.over = col; }
  // Edge auto-scroll of the board (mobile: columns scroll sideways)
  const board = $("#pipeBoard"), br = board.getBoundingClientRect();
  if (e.clientX < br.left + 40) board.scrollLeft -= 14;
  else if (e.clientX > br.right - 40) board.scrollLeft += 14;
}
function onPointerUp() {
  if (!drag) return;
  const { id, over, ghost } = drag;
  endDrag();
  if (ghost && over) {
    moveDeal(id, over.dataset.stage);
    $(`[data-grip="${id}"]`)?.focus({ preventScroll: true });
    flash(`[data-deal="${id}"]`);
  }
}
function endDrag() {
  if (!drag) return;
  const { card, ghost, over } = drag;
  card.removeEventListener("pointermove", onPointerMove);
  card.removeEventListener("pointerup", onPointerUp);
  card.removeEventListener("pointercancel", endDrag);
  card.classList.remove("is-dragging");
  ghost?.remove();
  over?.classList.remove("is-over");
  drag = null;
}

/* ---------- Keyboard drag on the handle: Space pick/drop, arrows move, Esc cancels ---------- */
let kbDrag = null;
function onGripKey(e) {
  const grip = e.target.closest(".grip");
  if (!grip) return;
  const id = grip.dataset.grip;
  const d = DEALS.find((x) => x.id === id);
  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    if (!kbDrag) {
      kbDrag = { id, from: d.stage };
      grip.closest(".deal").classList.add("is-grabbed");
      grip.setAttribute("aria-pressed", "true");
      announce(t("pipe.picked", dealName(d), t("stage." + d.stage)));
    } else {
      kbDrag = null;
      refocusGrip(id, false);
      announce(t("pipe.moved", dealName(d), t("stage." + d.stage)));
    }
    return;
  }
  if (!kbDrag || kbDrag.id !== id) return;
  if (e.key === "Escape") {
    e.preventDefault();
    const from = kbDrag.from;
    kbDrag = null;
    moveDeal(id, from, { silent: true });
    refocusGrip(id, false);
    announce(t("pipe.cancel"));
    return;
  }
  const fwd = isRtl() ? "ArrowLeft" : "ArrowRight";
  const back = isRtl() ? "ArrowRight" : "ArrowLeft";
  if (e.key === fwd || e.key === back || e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    const step = e.key === fwd || e.key === "ArrowDown" ? 1 : -1;
    const i = Math.max(0, Math.min(STAGES.length - 1, STAGES.indexOf(d.stage) + step));
    if (moveDeal(id, STAGES[i], { silent: true })) announce(t("stage." + STAGES[i]));
    refocusGrip(id, true);
  }
}
function refocusGrip(id, grabbed) {
  const grip = $(`[data-grip="${id}"]`);
  if (!grip) return;
  grip.closest(".deal").classList.toggle("is-grabbed", grabbed);
  grip.setAttribute("aria-pressed", String(grabbed));
  grip.focus({ preventScroll: true });
  grip.closest(".deal").scrollIntoView({ block: "nearest", inline: "nearest" });
}

/* ==========================================================
   Products
   ========================================================== */
function renderProducts() {
  const s = PRODUCT.spark;
  const W = 600, H = 90, pad = 6;
  const max = Math.max(...s), min = Math.min(...s);
  const pts = s.map((v, i) => {
    const xi = isRtl() ? s.length - 1 - i : i;
    const x = pad + (xi / (s.length - 1)) * (W - pad * 2);
    const y = pad + (1 - (v - min) / (max - min)) * (H - pad * 2);
    return [x, y];
  });
  const line = pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
  const last = pts[pts.length - 1];
  const area = `${line} ${isRtl() ? `${pad},${H} ${(W - pad)},${H}` : `${(W - pad)},${H} ${pad},${H}`}`;
  $("#productCard").innerHTML = `
    <div class="product-head">
      <span class="product-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span>
      <h2 class="product-name">${esc(t("prod.name"))}</h2>
      <span class="placeholder-badge">${esc(t("prod.placeholder"))}</span>
    </div>
    <div class="stats">
      <div class="stat"><p class="stat-label">${esc(t("prod.users"))}</p><p class="stat-value num">${num(PRODUCT.users)}</p></div>
      <div class="stat"><p class="stat-label">${esc(t("prod.subs"))}</p><p class="stat-value num">${num(PRODUCT.subs)}</p></div>
      <div class="stat"><p class="stat-label">${esc(t("prod.saves"))}</p><p class="stat-value num">${num(PRODUCT.saves)}</p></div>
    </div>
    <div class="spark">
      <p class="stat-label">${esc(t("prod.spark"))}</p>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(t("prod.sparkLabel"))}">
        <polygon points="${area}" fill="rgba(209,255,51,.45)"/>
        <polyline points="${line}" fill="none" stroke="#1a1a17" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
        <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4" fill="#1a1a17"/>
      </svg>
      <div class="spark-caption"><span>${esc(t("prod.daysAgo"))}</span><span>${esc(t("prod.today"))}</span></div>
    </div>
    <p class="note">${esc(t("prod.note"))}</p>`;
}

/* ==========================================================
   Quick search (Ctrl/Cmd K)
   ========================================================== */
let cmdkItems = [], cmdkActive = 0, cmdkReturn = null;
function openCmdk() {
  const dlg = $("#cmdk");
  if (dlg.open) return;
  cmdkReturn = document.activeElement;
  $("#cmdkInput").value = "";
  renderCmdk();
  dlg.showModal();
  $("#cmdkInput").focus();
}
function renderCmdk() {
  const q = norm($("#cmdkInput").value.trim());
  const match = (s) => !q || norm(s).includes(q);
  const leads = LEADS.filter((l) => match(`${l.ar} ${l.en} ${l.next.ar} ${l.next.en}`)).slice(0, 6)
    .map((l) => ({ type: "lead", id: l.id, label: leadName(l), sub: t("status." + l.status) }));
  const deals = DEALS.filter((d) => { const l = leadById(d.lead); return match(`${l.ar} ${l.en} ${t("pkg." + d.pkg)}`); }).slice(0, 6)
    .map((d) => ({ type: "deal", id: d.id, label: dealName(d), sub: `${t("stage." + d.stage)} · ${sar(d.value)}` }));
  cmdkItems = [...leads, ...deals];
  cmdkActive = 0;
  const item = (it, i) => `<li class="cmdk-item" role="option" id="opt-${i}" data-i="${i}" aria-selected="${i === 0}"><span>${esc(it.label)}${exTag()}</span><span class="sub num">${esc(it.sub)}</span></li>`;
  let html = "", i = 0;
  if (leads.length) html += `<li class="cmdk-group" role="presentation">${esc(t("cmdk.leads"))}</li>` + leads.map((it) => item(it, i++)).join("");
  if (deals.length) html += `<li class="cmdk-group" role="presentation">${esc(t("cmdk.deals"))}</li>` + deals.map((it) => item(it, i++)).join("");
  $("#cmdkList").innerHTML = html || `<li class="cmdk-empty" role="presentation">${esc(t("cmdk.none"))}</li>`;
  setCmdkActive(0);
}
function setCmdkActive(i) {
  if (!cmdkItems.length) { $("#cmdkInput").removeAttribute("aria-activedescendant"); return; }
  cmdkActive = (i + cmdkItems.length) % cmdkItems.length;
  $$(".cmdk-item").forEach((el) => el.setAttribute("aria-selected", String(Number(el.dataset.i) === cmdkActive)));
  $("#cmdkInput").setAttribute("aria-activedescendant", `opt-${cmdkActive}`);
  $(`#opt-${cmdkActive}`)?.scrollIntoView({ block: "nearest" });
}
function chooseCmdk(i) {
  const it = cmdkItems[i];
  if (!it) return;
  cmdkReturn = null;
  $("#cmdk").close();
  if (it.type === "lead") gotoLead(it.id); else gotoDeal(it.id);
}
function gotoLead(id) {
  state.leadQuery = ""; state.leadStatus = "all";
  $("#leadSearch").value = "";
  renderLeadControls(); renderLeads();
  showView("leads", { focus: false });
  const row = $(`#leadBody tr[data-id="${id}"]`);
  if (row) { row.scrollIntoView({ block: "center" }); row.querySelector("input").focus({ preventScroll: true }); flash(`#leadBody tr[data-id="${id}"]`); }
}
function gotoDeal(id) {
  showView("pipeline", { focus: false });
  const sel = state.pipeMode === "board" ? `[data-deal="${id}"]` : `[data-deal-row="${id}"]`;
  const el = $(sel);
  if (el) {
    el.scrollIntoView({ block: "center", inline: "center" });
    (el.querySelector(".grip, select"))?.focus({ preventScroll: true });
    flash(sel);
  }
}
function flash(sel) {
  const el = $(sel);
  if (!el) return;
  el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
}

/* ==========================================================
   Render + events
   ========================================================== */
function renderAll() {
  renderReport();
  renderLeadControls();
  renderLeads();
  renderPipeline();
  renderProducts();
}

function bind() {
  // Nav
  $$(".nav-item").forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
  $$("[data-view-panel] h1").forEach((h) => h.setAttribute("tabindex", "-1"));

  // Language
  $("#langToggle").addEventListener("click", () => { state.lang = isRtl() ? "en" : "ar"; applyLang(); });

  // Print: always prints the report
  $("#printBtn").addEventListener("click", () => window.print());
  window.addEventListener("beforeprint", () => { $("#view-report").hidden = false; });
  window.addEventListener("afterprint", () => showView(state.view, { focus: false }));

  // Report: best deal link
  $("#bestDeal").addEventListener("click", (e) => { const b = e.target.closest("[data-goto-deal]"); if (b) gotoDeal(b.dataset.gotoDeal); });

  // Leads
  $("#leadSearch").addEventListener("input", (e) => { state.leadQuery = e.target.value; renderLeads(); });
  $("#leadFilter").addEventListener("change", (e) => { state.leadStatus = e.target.value; renderLeads(); });
  $("#leadHead").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sort]");
    if (!b) return;
    const k = b.dataset.sort;
    state.leadSort = { key: k, dir: state.leadSort.key === k ? -state.leadSort.dir : (k === "date" ? -1 : 1) };
    renderLeads();
    $(`[data-sort="${k}"]`).focus();
  });
  $("#leadTable").addEventListener("change", (e) => {
    if (e.target.id === "selAll") {
      const rows = visibleLeads();
      if (e.target.checked) rows.forEach((l) => state.selected.add(l.id)); else rows.forEach((l) => state.selected.delete(l.id));
      renderLeads(); $("#selAll").focus(); return;
    }
    const id = e.target.dataset.sel;
    if (!id) return;
    if (e.target.checked) state.selected.add(id); else state.selected.delete(id);
    renderLeads();
    $(`[data-sel="${id}"]`).focus();
  });
  $("#bulkApply").addEventListener("click", () => assignStatus($("#bulkStatus").value));
  $("#bulkClear").addEventListener("click", () => { state.selected.clear(); renderLeads(); $("#leadSearch").focus(); });
  $("#toastUndo").addEventListener("click", () => { const fn = state.undo; hideToast(); fn?.(); });

  // Pipeline
  $$(".seg-btn").forEach((b) => b.addEventListener("click", () => { state.pipeMode = b.dataset.mode; renderPipeline(); }));
  $("#pipeBoard").addEventListener("pointerdown", onPointerDown);
  $("#pipeBoard").addEventListener("keydown", onGripKey);
  $("#pipeBoard").addEventListener("focusout", (e) => {
    if (kbDrag && e.target.closest(".grip")?.dataset.grip === kbDrag.id && !e.relatedTarget?.closest?.(`[data-grip="${kbDrag.id}"]`)) {
      // Leaving the handle while grabbed keeps the card where it is.
      setTimeout(() => { if (kbDrag && document.activeElement?.dataset?.grip !== kbDrag.id) { const id = kbDrag.id; kbDrag = null; $(`[data-deal="${id}"]`)?.classList.remove("is-grabbed"); } }, 0);
    }
  });
  $("#pipeList").addEventListener("change", (e) => {
    const id = e.target.dataset.stageFor;
    if (!id) return;
    moveDeal(id, e.target.value);
    $(`[data-stage-for="${id}"]`)?.focus();
  });

  // Quick search
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $("#searchKbd").textContent = isMac ? "⌘ K" : "Ctrl K";
  $("#searchOpen").addEventListener("click", openCmdk);
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); openCmdk(); }
  });
  $("#cmdkInput").addEventListener("input", renderCmdk);
  $("#cmdkInput").addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCmdkActive(cmdkActive + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setCmdkActive(cmdkActive - 1); }
    else if (e.key === "Enter") { e.preventDefault(); chooseCmdk(cmdkActive); }
  });
  $("#cmdkList").addEventListener("click", (e) => { const li = e.target.closest(".cmdk-item"); if (li) chooseCmdk(Number(li.dataset.i)); });
  $("#cmdk").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  $("#cmdk").addEventListener("close", () => { cmdkReturn?.focus?.(); cmdkReturn = null; });
}

bind();
applyLang();
showView("report", { focus: false });
