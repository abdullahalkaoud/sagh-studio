/* ==========================================================
   Sagh dashboard UI (SAG-125). No framework, no storage.
   Data comes from SaghData.load() (data.js): leads live or demo,
   deals/report demo, products not connected. Demo edits live in memory only.
   ========================================================== */
"use strict";

/* ---------- Targets (Sagh priorities v3, 90-day window) ---------- */
const TARGETS = { collected: 20000, quotes: 6, signed: 2, winRate: 30, qualified: 5 };

/* ---------- Words ---------- */
const I18N = {
  ar: {
    title: "لوحة صاغ",
    skip: "تخطَّ إلى المحتوى", navLabel: "القائمة", brandSub: "لوحة الإدارة",
    "nav.report": "التقرير", "nav.leads": "العملاء المحتملين", "nav.pipeline": "الصفقات", "nav.products": "المنتجات",
    searchPlaceholder: "ابحث في العملاء والصفقات", langOther: "EN", langOtherName: "English", signout: "خروج",
    loading: "نجيب الأرقام…",
    "sources.title": "من وين الأرقام", "sources.at": (time) => `آخر تحديث ${time}`,
    "src.briefs": "العملاء المحتملين", "src.deals": "الصفقات والتقرير", "src.hafiztha": "حفظتها", "src.kanban": "لوحة المهام",
    "mode.live": "مباشر", "mode.demo": "تجريبي", "mode.not_connected": "غير مربوط",
    "badge.live": "بيانات مباشرة", "badge.demo": "بيانات تجريبية", "badge.not_connected": "غير مربوط",
    "reason.not_configured": "الشيت ما انربط بالخادم بعد، فهذي أسماء وهمية.",
    "reason.error": "الشيت ما رد هالمرة، فهذي أسماء وهمية. جرّب تحدّث الصفحة بعد شوي.",
    "reason.offline": "ما قدرنا نوصل للخادم، فهذي أسماء وهمية.",
    "reason.forced": "وضع تجريبي: كل الأرقام وهمية.",
    "leads.readOnly": "الطلبات من الشيت للقراءة فقط. تعديلها يصير في الشيت.",
    printTitle: "تقرير المبيعات",
    "report.eyebrow": "أهداف 90 يوم", "report.title1": "وين", "report.title2": "وصلنا",
    "report.sub": "من 16 نوفمبر 2026 إلى 14 فبراير 2027",
    "report.print": "اطبع التقرير", "report.quota": "نسبة تحقيق الهدف", "report.monthly": "المحصّل شهريًا",
    "kpi.collected": "المحصّل", "kpi.quotes": "عروض أسعار مرسلة", "kpi.signed": "عقود موقّعة",
    "kpi.winRate": "نسبة الفوز", "kpi.qualified": "عملاء مؤهلون هالشهر",
    target: "الهدف", met: "تحقق الهدف", notMet: "باقي", of: "من",
    gaugeCaption: "المحصّل من هدف 20,000 ر.س",
    legendDone: "محصّل", legendNow: "الشهر الحالي", legendPace: "الوتيرة المطلوبة شهريًا",
    barsLabel: "أعمدة المحصّل لكل شهر",
    best: "أفضل صفقة", bestOpen: "افتحها في الصفقات", bestNone: "ما فيه صفقات بعد",
    "leads.eyebrow": "من نموذج الطلب", "leads.title1": "العملاء", "leads.title2": "المحتملين",
    "leads.search": "ابحث", "leads.searchPh": "ابحث بالاسم أو المشروع أو الخدمة",
    "leads.filter": "الحالة", "leads.all": "كل الحالات", "leads.newStatus": "الحالة الجديدة",
    "leads.assign": "عيّن الحالة", "leads.clearSel": "ألغِ التحديد", "leads.caption": "قائمة العملاء المحتملين",
    "leads.count": (n, t, m) => `${n} من ${t} طلب، منها ${m} هالشهر`, "leads.selected": (n) => `حددت ${n}`,
    "leads.selectAll": "حدد كل الظاهر", "leads.selectRow": (name) => `حدد ${name}`,
    "leads.empty": "ما فيه نتائج. جرّب كلمة ثانية أو حالة ثانية.", "leads.none": "ما وصلت طلبات بعد.",
    "leads.changed": (n) => `تغيّرت حالة ${n} عميل`, "leads.undone": "رجّعناها",
    "col.lead": "العميل", "col.services": "الخدمات", "col.budget": "الميزانية", "col.timeline": "الوقت",
    "col.date": "وصل", "col.status": "الحالة", "col.ref": "رقم الطلب",
    "status.new": "جديد", "status.contacted": "تواصلنا", "status.qualified": "مؤهل", "status.lost": "ما يناسب",
    "pipe.eyebrow": "من أول رسالة إلى الدفع", "pipe.title": "الصفقات", "pipe.viewMode": "طريقة العرض", "pipe.board": "لوحة", "pipe.list": "قائمة",
    "pipe.hint": "اسحب البطاقة بين الأعمدة، أو ركّز على مقبضها واضغط مسافة ثم الأسهم ثم مسافة.",
    "pipe.sum": (n, v) => `${n} صفقة مفتوحة بقيمة ${v}`, "pipe.grip": (name) => `انقل ${name}`,
    "pipe.moved": (name, st) => `انتقلت ${name} إلى ${st}`, "pipe.picked": (name, st) => `مسكت ${name} في ${st}. الأسهم للنقل، مسافة للإفلات، Esc للإلغاء.`,
    "pipe.cancel": "ألغينا النقل", "pipe.stageOf": (name) => `مرحلة ${name}`, "pipe.empty": "اسحب صفقة هنا",
    "col.client": "العميل", "col.package": "الباقة", "col.value": "القيمة", "col.stage": "المرحلة",
    "stage.lead": "عميل محتمل", "stage.quote": "عرض مرسل", "stage.negotiating": "تفاوض", "stage.signed": "موقّع", "stage.paid": "مدفوع",
    "pkg.identity": "هوية بصرية", "pkg.landing": "صفحة هبوط", "pkg.website": "موقع", "pkg.mvp": "تطبيق MVP",
    "prod.eyebrow": "منتجاتنا", "prod.title": "المنتجات", "prod.sub": "منتجات صاغ الخاصة", "prod.name": "حفظتها",
    "prod.users": "المستخدمين", "prod.subs": "المشتركين", "prod.saves": "الأماكن المحفوظة",
    "prod.waiting": "ننتظر الربط",
    "prod.note": "ما ربطنا «حفظتها» باللوحة بعد. أول ما تجهز واجهة القراءة وتوافق عليها، تطلع أرقامها هنا.",
    "cmdk.label": "بحث سريع", "cmdk.ph": "اكتب اسم عميل أو صفقة", "cmdk.results": "النتائج",
    "cmdk.leads": "العملاء المحتملين", "cmdk.deals": "الصفقات", "cmdk.none": "ما فيه نتائج",
    undo: "تراجع", example: "مثال",
  },
  en: {
    title: "Sagh dashboard",
    skip: "Skip to content", navLabel: "Menu", brandSub: "Admin",
    "nav.report": "Report", "nav.leads": "Leads", "nav.pipeline": "Pipeline", "nav.products": "Products",
    searchPlaceholder: "Search leads and deals", langOther: "ع", langOtherName: "العربية", signout: "Sign out",
    loading: "Loading the numbers…",
    "sources.title": "Where the numbers come from", "sources.at": (time) => `Updated ${time}`,
    "src.briefs": "Leads", "src.deals": "Deals and report", "src.hafiztha": "Hafiztha", "src.kanban": "Task board",
    "mode.live": "Live", "mode.demo": "Demo", "mode.not_connected": "Not connected",
    "badge.live": "Live data", "badge.demo": "Demo data", "badge.not_connected": "Not connected",
    "reason.not_configured": "The sheet isn't connected to the server yet, so these names are fake.",
    "reason.error": "The sheet didn't answer this time, so these names are fake. Try a refresh in a bit.",
    "reason.offline": "Couldn't reach the server, so these names are fake.",
    "reason.forced": "Demo mode: every number is fake.",
    "leads.readOnly": "Briefs from the sheet are read only. Edit them in the sheet.",
    printTitle: "Sales report",
    "report.eyebrow": "90-day goals", "report.title1": "Where", "report.title2": "we stand",
    "report.sub": "16 Nov 2026 to 14 Feb 2027",
    "report.print": "Print report", "report.quota": "Quota attainment", "report.monthly": "Collected per month",
    "kpi.collected": "Collected", "kpi.quotes": "Quotes sent", "kpi.signed": "Contracts signed",
    "kpi.winRate": "Win rate", "kpi.qualified": "Qualified leads this month",
    target: "Target", met: "Target met", notMet: "To go", of: "of",
    gaugeCaption: "Collected of the SAR 20,000 target",
    legendDone: "Collected", legendNow: "This month", legendPace: "Required monthly pace",
    barsLabel: "Bars of collected revenue per month",
    best: "Best deal", bestOpen: "Open in pipeline", bestNone: "No deals yet",
    "leads.eyebrow": "From the brief form", "leads.title1": "Leads", "leads.title2": "coming in",
    "leads.search": "Search", "leads.searchPh": "Search by name, project or service",
    "leads.filter": "Status", "leads.all": "All statuses", "leads.newStatus": "New status",
    "leads.assign": "Assign status", "leads.clearSel": "Clear selection", "leads.caption": "List of leads",
    "leads.count": (n, t, m) => `${n} of ${t} briefs, ${m} this month`, "leads.selected": (n) => `${n} selected`,
    "leads.selectAll": "Select all shown", "leads.selectRow": (name) => `Select ${name}`,
    "leads.empty": "No results. Try another word or status.", "leads.none": "No briefs yet.",
    "leads.changed": (n) => `Status changed for ${n} lead${n === 1 ? "" : "s"}`, "leads.undone": "Undone",
    "col.lead": "Lead", "col.services": "Services", "col.budget": "Budget", "col.timeline": "Timeline",
    "col.date": "Received", "col.status": "Status", "col.ref": "Ref",
    "status.new": "New", "status.contacted": "Contacted", "status.qualified": "Qualified", "status.lost": "Not a fit",
    "pipe.eyebrow": "From first message to paid", "pipe.title": "Pipeline", "pipe.viewMode": "View", "pipe.board": "Board", "pipe.list": "List",
    "pipe.hint": "Drag a card between columns, or focus its handle and press Space, the arrow keys, then Space.",
    "pipe.sum": (n, v) => `${n} open deals worth ${v}`, "pipe.grip": (name) => `Move ${name}`,
    "pipe.moved": (name, st) => `${name} moved to ${st}`, "pipe.picked": (name, st) => `Picked up ${name} in ${st}. Arrows move, Space drops, Esc cancels.`,
    "pipe.cancel": "Move cancelled", "pipe.stageOf": (name) => `Stage of ${name}`, "pipe.empty": "Drop a deal here",
    "col.client": "Client", "col.package": "Package", "col.value": "Value", "col.stage": "Stage",
    "stage.lead": "Lead", "stage.quote": "Quote sent", "stage.negotiating": "Negotiating", "stage.signed": "Signed", "stage.paid": "Paid",
    "pkg.identity": "Brand identity", "pkg.landing": "Landing page", "pkg.website": "Website", "pkg.mvp": "MVP app",
    "prod.eyebrow": "Our products", "prod.title": "Products", "prod.sub": "Sagh's own products", "prod.name": "Hafiztha",
    "prod.users": "Users", "prod.subs": "Subscribers", "prod.saves": "Saved places",
    "prod.waiting": "Waiting to connect",
    "prod.note": "Hafiztha isn't connected to the dashboard yet. Once its read-only endpoint is ready and approved, its numbers show here.",
    "cmdk.label": "Quick search", "cmdk.ph": "Type a lead or deal name", "cmdk.results": "Results",
    "cmdk.leads": "Leads", "cmdk.deals": "Deals", "cmdk.none": "No results",
    undo: "Undo", example: "Example",
  },
};

const STATUSES = ["new", "contacted", "qualified", "lost"];
const STAGES = ["lead", "quote", "negotiating", "signed", "paid"];

/* ---------- Data (filled by SaghData.load) ---------- */
let DATA = null;       // { sources, generatedAt, leads, demo }
let LEADS = [];        // leads shown in the Leads view (live or demo)
let DEMO_LEADS = [];   // the demo leads the demo deals point to
let DEALS = [];
let TODAY = "", THIS_MONTH = "", DEMO_MONTH = "";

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
const L = (v) => (v && typeof v === "object" ? v[state.lang] : v || ""); // demo text is {ar, en}; live text is as given
const nf = new Intl.NumberFormat("en-US");
const num = (n) => nf.format(Math.round(n));
// Percent kept as one left-to-right unit inside Arabic text (else it shows as "%30").
const pct = (n) => (state.lang === "ar" ? `⁦${n}%⁩` : `${n}%`);
const sar = (n) => (state.lang === "ar" ? `${num(n)} ر.س` : `SAR ${num(n)}`);
const demoLeadById = (id) => DEMO_LEADS.find((l) => l.id === id);
const leadById = (id) => LEADS.find((l) => l.id === id);
const leadTitle = (l) => L(l.project) || L(l.name) || l.ref || "—";
const dealName = (d) => L(demoLeadById(d.lead).project);
const exTag = () => `<span class="ex">${esc(t("example"))}</span>`;
const leadsLive = () => DATA && DATA.sources.briefs.mode === "live";
const isRtl = () => state.lang === "ar";
const dash = (s) => (s ? esc(s) : '<span class="muted">—</span>');
function fmtDate(iso, opts = { day: "numeric", month: "short" }) {
  if (!iso) return "";
  const loc = state.lang === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB";
  const d = new Date(iso + "T00:00:00Z");
  return isNaN(d) ? iso : new Intl.DateTimeFormat(loc, { ...opts, timeZone: "UTC" }).format(d);
}
function monthLabel(ym) { return fmtDate(ym + "-01", { month: "short" }); }
function announce(msg) { const a = $("#announcer"); a.textContent = ""; requestAnimationFrame(() => { a.textContent = msg; }); }
function norm(s) { return String(s).toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي"); }
function riyadhToday() { return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10); }

/* ---------- Metrics (demo deals; computed in memory) ---------- */
function metrics() {
  const idx = (s) => STAGES.indexOf(s);
  const collected = DEALS.filter((d) => d.stage === "paid").reduce((a, d) => a + d.value, 0);
  const quotes = DEALS.filter((d) => idx(d.stage) >= idx("quote")).length;
  const signed = DEALS.filter((d) => idx(d.stage) >= idx("signed")).length;
  const winRate = quotes ? Math.round((signed / quotes) * 100) : 0;
  const qualified = DEMO_LEADS.filter((l) => l.status === "qualified" && l.date.startsWith(DEMO_MONTH)).length;
  return { collected, quotes, signed, winRate, qualified };
}
function monthlyCollected() {
  return DATA.demo.months.map((m) => ({
    m,
    v: (DATA.demo.history[m] || 0) + DEALS.filter((d) => d.stage === "paid" && d.paidMonth === m).reduce((a, d) => a + d.value, 0),
  }));
}

/* ==========================================================
   Sources: sidebar list + a badge on each section
   ========================================================== */
function renderSources() {
  const s = DATA.sources;
  $("#sources").innerHTML = ["briefs", "deals", "hafiztha", "kanban"].map((k) => `
    <li class="sources__item"><span>${esc(t("src." + k))}</span><span class="dot dot--${s[k].mode}">${esc(t("mode." + s[k].mode))}</span></li>`).join("");
  const at = DATA.generatedAt ? new Date(DATA.generatedAt) : null;
  $("#sourcesTime").textContent = at && !isNaN(at)
    ? t("sources.at", new Intl.DateTimeFormat(isRtl() ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB", { hour: "numeric", minute: "2-digit", day: "numeric", month: "short", timeZone: "Asia/Riyadh" }).format(at))
    : "";
  $$("[data-src-for]").forEach((el) => {
    const mode = s[el.dataset.srcFor].mode;
    el.className = `src src--${mode}`;
    el.textContent = t("badge." + mode);
  });
  const note = $("#leadsNote");
  if (leadsLive()) { note.textContent = t("leads.readOnly"); note.hidden = false; }
  else { note.textContent = t("reason." + (s.briefs.reason || "offline")); note.hidden = false; }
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
  lt.setAttribute("aria-label", t("langOtherName"));
  if (DATA) {
    $("#printDate").textContent = fmtDate(TODAY, { day: "numeric", month: "long", year: "numeric" });
    renderAll();
  }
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
   Report (demo deals)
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
      <div class="meter" role="img" aria-label="${esc(`${Math.round(Math.min(c.ratio, 9.99) * 100)}% ${t("of")} ${t("target")}`)}"><span style="width:${Math.min(100, c.ratio * 100).toFixed(1)}%"></span></div>
      <p class="kpi-foot"><span>${esc(t("target"))}: <span class="num">${esc(c.target)}</span></span>
        <span class="kpi-state">${c.met ? esc(t("met")) : `${esc(t("notMet"))}: <span class="num">${esc(c.left)}</span>`}</span></p>
    </article>`).join("");

  renderGauge(m.collected / TARGETS.collected, m.collected);
  renderBars();
  renderBest();
}

function renderGauge(ratio, collected) {
  const p = Math.round(ratio * 100);
  const shown = Math.min(1, ratio) * 100;
  // Semicircle from left to right. In RTL it starts from the right (reading direction).
  const flip = isRtl() ? ' transform="translate(200 0) scale(-1 1)"' : "";
  const ticks = [0, 25, 50, 75, 100].map((q) => {
    const a = Math.PI * (1 - q / 100);
    const x1 = 100 + 70 * Math.cos(a), y1 = 100 - 70 * Math.sin(a);
    const x2 = 100 + 62 * Math.cos(a), y2 = 100 - 62 * Math.sin(a);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="rgba(26,26,23,.35)" stroke-width="1.5"/>`;
  }).join("");
  $("#gauge").innerHTML = `
    <div class="gauge-wrap">
      <svg viewBox="0 0 200 112" role="img" aria-label="${esc(`${p}% — ${t("gaugeCaption")}`)}">
        <g${flip}>
          <path d="M 18 100 A 82 82 0 0 1 182 100" fill="none" stroke="#f4f2ee" stroke-width="20" stroke-linecap="round"/>
          <path d="M 18 100 A 82 82 0 0 1 182 100" fill="none" stroke="#a6c41a" stroke-width="20" stroke-linecap="round" pathLength="100" stroke-dasharray="${shown} 100" transform="translate(0 3)"/>
          <path d="M 18 100 A 82 82 0 0 1 182 100" fill="none" stroke="#d1ff33" stroke-width="20" stroke-linecap="round" pathLength="100" stroke-dasharray="${shown} 100"/>
          ${ticks}
        </g>
      </svg>
      <p class="gauge-value num">${esc(pct(p))}</p>
      <p class="gauge-caption"><span class="num">${esc(sar(collected))}</span><br>${esc(t("gaugeCaption"))}</p>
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
    const isNow = d.m === DEMO_MONTH;
    const future = d.m > DEMO_MONTH;
    const h = Math.max(2, (d.v / max) * plotH);
    const rect = future
      ? `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(top + plotH - 2).toFixed(1)}" width="${bw.toFixed(1)}" height="2" fill="rgba(26,26,23,.25)"/>`
      : `${isNow ? `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(top + plotH - h + 3).toFixed(1)}" width="${bw.toFixed(1)}" height="${(h - 3).toFixed(1)}" rx="8" fill="#a6c41a"/>` : ""}<rect x="${(cx - bw / 2).toFixed(1)}" y="${(top + plotH - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${(isNow ? h - 3 : h).toFixed(1)}" rx="8" fill="${isNow ? "#d1ff33" : "#1a1a17"}"/>`;
    const val = future ? "" : `<text class="bar-val" x="${cx.toFixed(1)}" y="${(top + plotH - h - 8).toFixed(1)}" text-anchor="middle">${esc(num(d.v))}</text>`;
    return `<g><title>${esc(`${monthLabel(d.m)}: ${sar(d.v)}`)}</title>${rect}${val}<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(monthLabel(d.m))}</text></g>`;
  }).join("");
  const py = y(pace).toFixed(1);
  const summary = data.filter((d) => d.m <= DEMO_MONTH).map((d) => `${monthLabel(d.m)} ${sar(d.v)}`).join(isRtl() ? "، " : ", ");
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
  const d = DEALS.slice().sort((a, b) => b.value - a.value || STAGES.indexOf(b.stage) - STAGES.indexOf(a.stage))[0];
  if (!d) { $("#bestDeal").innerHTML = `<p>${esc(t("bestNone"))}</p>`; return; }
  $("#bestDeal").innerHTML = `
    <h2 class="best-eyebrow">${esc(t("best"))}</h2>
    <p class="best-name">${esc(dealName(d))}${exTag()}</p>
    <p class="best-value num">${esc(sar(d.value))}</p>
    <p class="best-meta">${esc(t("pkg." + d.pkg))} · ${esc(t("stage." + d.stage))}</p>
    <button class="btn-outline" type="button" data-goto-deal="${d.id}">${esc(t("bestOpen"))}</button>`;
}

/* ==========================================================
   Leads (live from the sheet, or demo)
   ========================================================== */
const LEAD_COLS = ["lead", "services", "budget", "timeline", "date", "status"];
const statusLabel = (s) => (STATUSES.includes(s) ? t("status." + s) : s);
function leadStatuses() {
  if (!leadsLive()) return STATUSES;
  return Array.from(new Set(LEADS.map((l) => l.status).filter(Boolean))).sort((a, b) => a.localeCompare(b));
}
function sortValue(l, key) {
  if (key === "lead") return leadTitle(l);
  if (key === "date") return `${l.date} ${l.time}`;
  if (key === "status") return STATUSES.includes(l.status) ? String(STATUSES.indexOf(l.status)) : l.status || "~";
  return L(l[key]);
}
function visibleLeads() {
  const q = norm(state.leadQuery.trim());
  const { key, dir } = state.leadSort;
  return LEADS
    .filter((l) => state.leadStatus === "all" || l.status === state.leadStatus)
    .filter((l) => !q || norm([l.ref, L(l.name), L(l.project), L(l.services), L(l.budget), L(l.timeline), statusLabel(l.status),
      l.name?.ar, l.name?.en, l.project?.ar, l.project?.en].filter(Boolean).join(" ")).includes(q))
    .sort((a, b) => String(sortValue(a, key)).localeCompare(String(sortValue(b, key)), state.lang) * dir || a.id.localeCompare(b.id));
}

function renderLeadControls() {
  const statuses = leadStatuses();
  $("#leadFilterWrap").hidden = statuses.length === 0;
  if (!statuses.includes(state.leadStatus)) state.leadStatus = "all";
  const f = $("#leadFilter");
  f.innerHTML = `<option value="all">${esc(t("leads.all"))}</option>` + statuses.map((s) => `<option value="${esc(s)}">${esc(statusLabel(s))}</option>`).join("");
  f.value = state.leadStatus;
  $("#bulkStatus").innerHTML = STATUSES.map((s) => `<option value="${s}">${esc(t("status." + s))}</option>`).join("");
}

function statusPill(s) {
  if (!s) return '<span class="muted">—</span>';
  const cls = STATUSES.includes(s) ? s : "other";
  return `<span class="pill pill--${cls}">${esc(statusLabel(s))}</span>`;
}

function renderLeads() {
  const editable = !leadsLive(); // live briefs are read only
  const rows = visibleLeads();
  const allChecked = rows.length > 0 && rows.every((l) => state.selected.has(l.id));
  const someChecked = rows.some((l) => state.selected.has(l.id));
  $("#leadHead").innerHTML = (editable ? `<th class="col-check" scope="col"><input type="checkbox" id="selAll" aria-label="${esc(t("leads.selectAll"))}" ${allChecked ? "checked" : ""}></th>` : "") +
    LEAD_COLS.map((c) => {
      const sort = state.leadSort.key === c ? ` aria-sort="${state.leadSort.dir === 1 ? "ascending" : "descending"}"` : "";
      return `<th scope="col"${sort}><button type="button" class="sort-btn" data-sort="${c}">${esc(t("col." + c))}</button></th>`;
    }).join("");
  if (editable) $("#selAll").indeterminate = someChecked && !allChecked;
  const span = LEAD_COLS.length + (editable ? 1 : 0);
  const emptyMsg = LEADS.length ? t("leads.empty") : t("leads.none");
  $("#leadBody").innerHTML = rows.length ? rows.map((l) => {
    const project = L(l.project), name = L(l.name);
    return `
    <tr data-id="${esc(l.id)}"${state.selected.has(l.id) ? ' class="is-selected"' : ""}>
      ${editable ? `<td class="col-check"><input type="checkbox" data-sel="${esc(l.id)}" aria-label="${esc(t("leads.selectRow", leadTitle(l)))}" ${state.selected.has(l.id) ? "checked" : ""}></td>` : ""}
      <th scope="row" class="lead-cell">
        <span class="lead-name">${esc(project || name || "—")}${l.live ? "" : exTag()}</span>
        <span class="lead-sub">${project && name ? `${esc(name)} · ` : ""}<span class="ref" dir="ltr">${esc(l.ref)}</span></span>
      </th>
      <td class="wrap" data-label="${esc(t("col.services"))}"><span>${dash(L(l.services))}</span></td>
      <td class="wrap" data-label="${esc(t("col.budget"))}"><span>${dash(L(l.budget))}</span></td>
      <td class="wrap" data-label="${esc(t("col.timeline"))}"><span>${dash(L(l.timeline))}</span></td>
      <td class="num nowrap" data-label="${esc(t("col.date"))}"><span>${l.date ? `${esc(fmtDate(l.date))}${l.time ? `<span class="lead-sub" dir="ltr">${esc(l.time)}</span>` : ""}` : dash("")}</span></td>
      <td data-label="${esc(t("col.status"))}"><span>${statusPill(l.status)}</span></td>
    </tr>`;
  }).join("") : `<tr><td colspan="${span}" class="empty">${esc(emptyMsg)}</td></tr>`;
  const month = leadsLive() ? THIS_MONTH : DEMO_MONTH;
  $("#leadsCount").textContent = t("leads.count", rows.length, LEADS.length, LEADS.filter((l) => l.date.startsWith(month)).length);
  if (!editable) state.selected.clear();
  const n = state.selected.size;
  $("#bulkbar").hidden = n === 0;
  $("#bulkCount").textContent = t("leads.selected", n);
}

function assignStatus(status) {
  if (leadsLive()) return;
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
   Pipeline (demo deals)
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
      <section class="col col--${s}" data-stage="${s}" aria-labelledby="col-${s}">
        <div class="col-head"><h2 class="col-title" id="col-${s}">${esc(t("stage." + s))}</h2><span class="col-count num">${items.length}</span></div>
        <p class="col-total num">${esc(sar(total))}</p>
        <ul class="col-cards">
          ${items.map(dealCard).join("") || `<li class="col-empty">${esc(t("pipe.empty"))}</li>`}
        </ul>
      </section>`;
  }).join("");

  $("#pipeList").innerHTML = `
    <table class="table">
      <thead><tr><th scope="col">${esc(t("col.client"))}</th><th scope="col">${esc(t("col.package"))}</th><th scope="col">${esc(t("col.value"))}</th><th scope="col">${esc(t("col.stage"))}</th></tr></thead>
      <tbody>${DEALS.slice().sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage) || b.value - a.value).map((d) => `
        <tr data-deal-row="${d.id}">
          <th scope="row" class="lead-cell"><span class="lead-name">${esc(dealName(d))}${exTag()}</span></th>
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
  if (stage === "paid") d.paidMonth = d.paidMonth || DEMO_MONTH;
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
   Products: placeholder until the Hafiztha read endpoint exists
   ========================================================== */
function renderProducts() {
  $("#productCard").innerHTML = `
    <div class="product-head">
      <span class="logo-tile" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 27s-8-7-8-13a8 8 0 0 1 16 0c0 6-8 13-8 13z"/><circle cx="16" cy="14" r="3"/></svg></span>
      <h2 class="product-name">${esc(t("prod.name"))}</h2>
    </div>
    <div class="stats">
      ${["users", "subs", "saves"].map((k) => `<div class="stat"><p class="stat-label">${esc(t("prod." + k))}</p><p class="stat-value">—</p></div>`).join("")}
    </div>
    <div class="canvas" aria-hidden="true">
      <div class="canvas__bar"><i></i><i></i><i></i><span>hafiztha.stats</span></div>
      <div class="canvas__area">
        <div class="canvas__sel"><span class="canvas__size">— × —</span></div>
        <span class="canvas__cursor"><svg viewBox="0 0 16 16"><path d="M2 1.5l11 6.2-4.6 1.1L6.2 13z"/></svg><span class="canvas__tag">${esc(t("prod.waiting"))}</span></span>
      </div>
    </div>
    <p class="note">${esc(t("prod.note"))}</p>`;
}

/* ==========================================================
   Quick search (Ctrl/Cmd K)
   ========================================================== */
let cmdkItems = [], cmdkActive = 0, cmdkReturn = null;
function openCmdk() {
  const dlg = $("#cmdk");
  if (dlg.open || !DATA) return;
  cmdkReturn = document.activeElement;
  $("#cmdkInput").value = "";
  renderCmdk();
  dlg.showModal();
  $("#cmdkInput").focus();
}
function renderCmdk() {
  const q = norm($("#cmdkInput").value.trim());
  const match = (s) => !q || norm(s).includes(q);
  const leads = LEADS.filter((l) => match([l.ref, L(l.name), L(l.project), L(l.services), l.name?.ar, l.name?.en, l.project?.ar, l.project?.en].filter(Boolean).join(" "))).slice(0, 6)
    .map((l) => ({ type: "lead", id: l.id, label: leadTitle(l), sub: l.status ? statusLabel(l.status) : fmtDate(l.date), demo: !l.live }));
  const deals = DEALS.filter((d) => { const l = demoLeadById(d.lead); return match(`${l.project.ar} ${l.project.en} ${t("pkg." + d.pkg)}`); }).slice(0, 6)
    .map((d) => ({ type: "deal", id: d.id, label: dealName(d), sub: `${t("stage." + d.stage)} · ${sar(d.value)}`, demo: true }));
  cmdkItems = [...leads, ...deals];
  cmdkActive = 0;
  const item = (it, i) => `<li class="cmdk-item" role="option" id="opt-${i}" data-i="${i}" aria-selected="${i === 0}"><span>${esc(it.label)}${it.demo ? exTag() : ""}</span><span class="sub num">${esc(it.sub)}</span></li>`;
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
  const sel = `#leadBody tr[data-id="${CSS.escape(id)}"]`;
  const row = $(sel);
  if (row) {
    row.scrollIntoView({ block: "center" });
    (row.querySelector("input") || row.querySelector("th"))?.focus({ preventScroll: true });
    flash(sel);
  }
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
  renderSources();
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

  // Language (remembered for this tab only, in the URL hash: no storage)
  $("#langToggle").addEventListener("click", () => {
    state.lang = isRtl() ? "en" : "ar";
    history.replaceState(null, "", state.lang === "en" ? "#en" : location.pathname + location.search);
    applyLang();
  });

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
      renderLeads(); $("#selAll")?.focus(); return;
    }
    const id = e.target.dataset.sel;
    if (!id) return;
    if (e.target.checked) state.selected.add(id); else state.selected.delete(id);
    renderLeads();
    $(`[data-sel="${CSS.escape(id)}"]`)?.focus();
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

async function start() {
  if (location.hash === "#en") state.lang = "en";
  bind();
  applyLang();
  DATA = await window.SaghData.load();
  LEADS = DATA.leads;
  DEMO_LEADS = DATA.demo.leads;
  DEALS = DATA.demo.deals;
  TODAY = riyadhToday();
  THIS_MONTH = TODAY.slice(0, 7);
  DEMO_MONTH = DATA.demo.today.slice(0, 7);
  $("#loading").hidden = true;
  applyLang();
  showView("report", { focus: false });
}
start();
