/* ==========================================================
   Sagh dashboard, data module (SAG-125).
   One entry point, SaghData.load(), with two adapters:
     api  : GET /api/dash/data (the Worker; session cookie required)
     demo : the fake data below (fictional names, marked "demo" in the UI)
   Leads use api when sources.briefs.status === "live"; otherwise demo.
   Deals, pipeline and report money are demo until a store is decided.
   Products (Hafiztha) are a placeholder: not connected.
   Nothing real lives in this file: the repo is public.
   ========================================================== */
(function () {
  "use strict";

  const API_URL = "/api/dash/data";
  const LOGIN_URL = "/api/dash/login";
  const TIMEOUT_MS = 10000;

  /* ---------- Demo adapter: fake data, held in memory ---------- */
  const T = (ar, en) => ({ ar, en });
  const SV = {
    identity: T("هوية بصرية", "Brand identity"), website: T("موقع", "Website"), store: T("متجر إلكتروني", "Online store"),
    app: T("تطبيق جوال", "Mobile app"), uiux: T("تصميم واجهات UI/UX", "UI/UX design"), social: T("تصاميم سوشيال ميديا", "Social media design"),
  };
  const BUDGET = {
    lt3: T("أقل من 3 آلاف ريال", "Under SAR 3,000"), "3to7": T("من 3 إلى 7 آلاف ريال", "SAR 3,000–7,000"),
    "7to15": T("من 7 إلى 15 ألف ريال", "SAR 7,000–15,000"), unsure: T("مو متأكد، أبي اقتراحكم", "Not sure, I'd like your suggestion"),
  };
  const TIME = {
    asap: T("بأسرع وقت", "As soon as possible"), "1m": T("خلال شهر", "Within a month"),
    "1to3m": T("من شهر إلى 3 أشهر", "In 1 to 3 months"), flex: T("مرن، الأهم الجودة", "Flexible, quality matters more"),
  };
  const svc = (...keys) => T(keys.map((k) => SV[k].ar).join("، "), keys.map((k) => SV[k].en).join(", "));
  const demoLead = (id, date, name, project, services, budget, timeline, status) => ({
    id, ref: `SB-${date.slice(2).replace(/-/g, "")}-${id.replace("L", "X").padStart(3, "0")}`,
    date, time: "", name, project, services, budget: BUDGET[budget], timeline: TIME[timeline], status, live: false,
  });

  function demoData() {
    const leads = [
      demoLead("L1", "2026-11-18", T("سارة", "Sara"), T("مخبز السنبلة", "Sunbula Bakery"), svc("identity"), "3to7", "1m", "qualified"),
      demoLead("L2", "2026-11-20", T("د. نوف", "Dr Nouf"), T("عيادات ندى للأسنان", "Nada Dental Clinics"), svc("website"), "3to7", "1m", "qualified"),
      demoLead("L3", "2026-11-24", T("فهد", "Fahad"), T("مقهى درب الحرير", "Silk Road Café"), svc("identity", "website"), "7to15", "1to3m", "qualified"),
      demoLead("L4", "2026-12-01", T("أبو خالد", "Abu Khalid"), T("متجر نخلة للتمور", "Nakhla Dates Store"), svc("store"), "3to7", "asap", "qualified"),
      demoLead("L5", "2026-12-02", T("ريم", "Reem"), T("مكتب رواسي للمحاماة", "Rawasi Law Office"), svc("website"), "3to7", "flex", "qualified"),
      demoLead("L6", "2026-12-03", T("عبدالرحمن", "Abdulrahman"), T("أكاديمية مدار", "Madar Academy"), svc("website"), "lt3", "1m", "contacted"),
      demoLead("L7", "2026-12-04", T("ماجد", "Majed"), T("شركة جسور اللوجستية", "Jusoor Logistics"), svc("identity", "social"), "unsure", "flex", "new"),
      demoLead("L8", "2026-12-05", T("هيا", "Haya"), T("مطعم سفرة نجد", "Sufrat Najd Restaurant"), svc("identity"), "3to7", "1m", "contacted"),
      demoLead("L9", "2026-12-06", T("لمى", "Lama"), T("استوديو لمسة للتصوير", "Lamsa Photo Studio"), svc("social"), "lt3", "asap", "new"),
      demoLead("L10", "2026-12-06", T("تركي", "Turki"), T("نادي خطوة الرياضي", "Khatwa Sports Club"), svc("app"), "3to7", "1to3m", "qualified"),
      demoLead("L11", "2026-12-07", T("جود", "Joud"), T("عطور عنبر", "Anbar Perfumes"), svc("identity", "store"), "7to15", "1to3m", "new"),
      demoLead("L12", "2026-11-27", T("سلطان", "Sultan"), T("مزرعة الريف الأخضر", "Green Rif Farm"), svc("store"), "lt3", "asap", "lost"),
      demoLead("L13", "2026-11-29", T("نورة", "Noura"), T("منصة تعلّم", "Taallam Platform"), svc("app", "uiux"), "unsure", "1to3m", "lost"),
      demoLead("L14", "2026-12-08", T("خالد", "Khalid"), T("صيدلية شفاء", "Shifa Pharmacy"), svc("website"), "3to7", "1m", "new"),
    ];
    return {
      today: "2026-12-08", // fixed so the demo always reads the same
      leads,
      deals: [
        { id: "D1", lead: "L1", pkg: "identity", value: 4500, stage: "paid", paidMonth: "2026-12" },
        { id: "D2", lead: "L2", pkg: "landing", value: 3000, stage: "paid", paidMonth: "2026-11" },
        { id: "D3", lead: "L3", pkg: "website", value: 6500, stage: "signed" },
        { id: "D4", lead: "L4", pkg: "mvp", value: 4000, stage: "negotiating" },
        { id: "D5", lead: "L5", pkg: "website", value: 3500, stage: "quote" },
        { id: "D6", lead: "L10", pkg: "mvp", value: 4000, stage: "lead" },
        { id: "D7", lead: "L6", pkg: "landing", value: 2500, stage: "lead" },
        { id: "D8", lead: "L8", pkg: "identity", value: 3800, stage: "lead" },
        { id: "D9", lead: "L11", pkg: "identity", value: 5200, stage: "lead" },
      ],
      months: ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"],
      history: { "2026-09": 1200, "2026-10": 2400 }, // collected before the deals above
    };
  }

  /* ---------- API adapter ---------- */
  // Resolves to { kind: "ok", body } | { kind: "auth" } | { kind: "unreachable" }. Never throws.
  async function fetchApi() {
    if (location.protocol === "file:") return { kind: "unreachable" };
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), TIMEOUT_MS) : 0;
    try {
      const res = await fetch(API_URL, {
        credentials: "same-origin", cache: "no-store", redirect: "manual",
        headers: { Accept: "application/json" }, signal: ctrl ? ctrl.signal : undefined,
      });
      if (res.status === 401 || res.type === "opaqueredirect") return { kind: "auth" };
      if (!res.ok) return { kind: "unreachable" };
      const body = await res.json();
      if (!body || typeof body !== "object" || !body.sources) return { kind: "unreachable" };
      return { kind: "ok", body };
    } catch (_) {
      return { kind: "unreachable" };
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------- Lead shape from /api/dash/data ----------
     Each item: { ref, received_at, name, project, services, budget, timeline, status }
     (project_name / company accepted as fallbacks; services may be a string or a list).
     Values are user-typed text from the brief form: the UI escapes all of them. */
  const joinList = (a) => a.map((x) => String(x).trim()).filter(Boolean).join(a.some((x) => /[\u0600-\u06FF]/.test(x)) ? "، " : ", ");
  const text = (v) => (v == null ? "" : String(Array.isArray(v) ? joinList(v) : v).trim().slice(0, 300));
  function splitDate(v) {
    const s = text(v);
    const m = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(s);
    if (!m) return { date: "", time: "" };
    // ISO with a zone (e.g. ...Z): show the Riyadh day, like the sheet does.
    if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(s) && s.length > 16) {
      const d = new Date(s);
      if (!isNaN(d)) {
        const r = new Date(d.getTime() + 3 * 3600 * 1000).toISOString();
        return { date: r.slice(0, 10), time: r.slice(11, 16) };
      }
    }
    return { date: m[1], time: m[2] || "" };
  }
  function normalizeLead(raw, i) {
    const r = raw && typeof raw === "object" ? raw : {};
    const { date, time } = splitDate(r.received_at);
    return {
      id: `R${i + 1}`,
      ref: text(r.ref),
      date, time,
      name: text(r.name),
      project: text(r.project ?? r.project_name ?? r.company),
      services: text(r.services),
      budget: text(r.budget),
      timeline: text(r.timeline),
      status: text(r.status),
      live: true,
    };
  }

  /* ---------- Entry point ---------- */
  // ?demo=1 forces the demo adapter (for screenshots and checks).
  async function load() {
    const demo = demoData();
    const forceDemo = new URLSearchParams(location.search).get("demo") === "1";
    const res = forceDemo ? { kind: "unreachable" } : await fetchApi();
    if (res.kind === "auth") {
      const next = location.pathname + location.search;
      location.assign(`${LOGIN_URL}?next=${encodeURIComponent(next)}`);
      return new Promise(() => {}); // the page is leaving
    }
    const body = res.kind === "ok" ? res.body : null;
    const src = (k) => (body && body.sources && body.sources[k] && typeof body.sources[k].status === "string" ? body.sources[k].status : "");
    const briefs = src("briefs");
    const leadsLive = briefs === "live" && Array.isArray(body.leads);
    return {
      generatedAt: body && typeof body.generated_at === "string" ? body.generated_at : "",
      reachable: !!body,
      sources: {
        // reason: why leads fell back to demo ("not_configured", "error", "offline")
        briefs: leadsLive ? { mode: "live" } : { mode: "demo", reason: forceDemo ? "forced" : body ? briefs || "error" : "offline" },
        deals: { mode: "demo" },
        hafiztha: { mode: "not_connected" },
        kanban: { mode: "not_connected" },
      },
      leads: leadsLive ? body.leads.map(normalizeLead) : demo.leads,
      demo,
    };
  }

  window.SaghData = { load, normalizeLead };
})();
