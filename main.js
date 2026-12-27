/* صاغ — interactions (no dependencies) */

// ضع رقم واتساب هنا بالصيغة الدولية بدون + أو أصفار بادئة، مثل: 9665XXXXXXXX
// إذا تُرك فارغاً، يفتح واتساب ويطلب من الزائر اختيار جهة الاتصال.
const WHATSAPP_NUMBER = "966558000321";

const root = document.documentElement;
root.classList.remove("no-js");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(pointer: fine)");
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/* ---------- Splash ---------- */
(() => {
  const splash = document.getElementById("splash");
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    splash.classList.add("is-done");
    document.body.classList.remove("is-loading");
    window.removeEventListener("keydown", finish);
  };
  if (reducedMotion.matches) return finish();
  splash.addEventListener("click", finish);
  window.addEventListener("keydown", finish);
  setTimeout(finish, 2000);
})();

/* ---------- Hero + companion ---------- */
(() => {
  const section = document.querySelector(".flip-section");
  const stage = section.querySelector(".stage");
  const captions = [...section.querySelectorAll(".caption")];
  const pill = document.getElementById("scrollPill");
  const selSize = document.getElementById("selSize");

  // One companion state per caption (layouts live in CSS under .stage[data-step]).
  const sizes = ["120 × 120", "240 × 148", "1440 × 900", "390 × 844", "Ship ✓"];
  const last = captions.length - 1;

  let ticking = false;

  function update() {
    ticking = false;
    const rect = section.getBoundingClientRect();
    const travel = section.offsetHeight - window.innerHeight;
    const p = clamp(-rect.top / travel);
    const t = p * last; // 0..last

    const step = String(Math.round(t));
    if (stage.dataset.step !== step) {
      stage.dataset.step = step;
      selSize.textContent = sizes[step];
    }

    // In the hero the companion sits lower; it rises to centre as the hero fades.
    const rise = smooth(clamp(t / 0.6));
    const sy = lerp(window.innerHeight * 0.17, 0, rise);
    stage.style.setProperty("--sy", sy.toFixed(1) + "px");
    stage.style.setProperty("--ss", lerp(0.92, 1, rise).toFixed(3));

    // Captions cross-fade by distance from their step.
    const nearest = Math.round(t);
    captions.forEach((el, i) => {
      const d = t - i;
      const o = reducedMotion.matches
        ? (i === nearest ? 1 : 0)
        : clamp(1 - (Math.abs(d) - 0.15) / 0.25);
      el.style.setProperty("--o", o.toFixed(3));
      el.style.setProperty("--shift", reducedMotion.matches ? 0 : (d * -40).toFixed(1));
      el.style.visibility = o > 0.01 ? "visible" : "hidden";
      el.setAttribute("aria-hidden", o > 0.5 ? "false" : "true");
    });

    pill.classList.toggle("is-hidden", window.scrollY > 40);
  }

  const request = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  };
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
  reducedMotion.addEventListener?.("change", request);
  update();

  /* Mouse parallax — fine pointers only, eased toward the target */
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const loop = () => {
    cx = lerp(cx, tx, 0.08);
    cy = lerp(cy, ty, 0.08);
    stage.style.setProperty("--px", cx.toFixed(4));
    stage.style.setProperty("--py", cy.toFixed(4));
    raf = Math.abs(cx - tx) + Math.abs(cy - ty) > 0.001 ? requestAnimationFrame(loop) : 0;
  };
  window.addEventListener("pointermove", (e) => {
    if (!finePointer.matches || reducedMotion.matches || e.pointerType !== "mouse") return;
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / window.innerHeight) * 2 - 1;
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
})();

/* ---------- Statement: words light up as you scroll ---------- */
(() => {
  const section = document.querySelector(".statement");
  if (!section) return;   // the statement section was removed from the home (Abdullah, 2026-12-27)
  const strike = section.querySelector("s");
  const mark = section.querySelector(".statement__mark");

  // Wrap each word in a span (the <s> word is wrapped from inside).
  section.querySelectorAll("[data-words]").forEach((line) => {
    [...line.childNodes].forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.append(part);
          else {
            const w = document.createElement("span");
            w.className = "w";
            w.textContent = part;
            frag.append(w);
          }
        });
        node.replaceWith(frag);
      } else {
        node.innerHTML = `<span class="w">${node.textContent}</span>`;
      }
    });
  });
  const words = [...section.querySelectorAll(".w")];
  const firstLineCount = section.querySelector("[data-words]").querySelectorAll(".w").length;

  function update() {
    const rect = section.getBoundingClientRect();
    const travel = section.offsetHeight - window.innerHeight;
    // start lighting a little before the text is pinned
    const p = reducedMotion.matches ? 1 : clamp((-rect.top + window.innerHeight * 0.2) / (travel * 0.9));
    const lit = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle("is-on", i < lit));
    strike.classList.toggle("is-struck", lit >= firstLineCount);
    mark.classList.toggle("is-on", lit >= words.length);
  }
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); }
  }, { passive: true });
  update();
})();

/* ---------- Scroll reveal ---------- */
(() => {
  const els = document.querySelectorAll(".reveal");
  document.querySelectorAll(".steps .reveal").forEach((el, i) => {
    el.style.setProperty("--delay", `${i * 0.1}s`);
  });
  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  els.forEach((el) => io.observe(el));
})();

/* ---------- Contact: sentence builder → WhatsApp ---------- */
(() => {
  const form = document.getElementById("contactForm");
  const hint = document.getElementById("formHint");
  const hintText = hint.textContent;
  const waBase = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : "https://wa.me/";

  // Contact links
  const fab = document.getElementById("fab");
  const phonePill = document.getElementById("phonePill");
  if (WHATSAPP_NUMBER) {
    fab.href = waBase;
    phonePill.href = waBase;
    // 966558000321 → +966 55 800 0321
    phonePill.textContent = "+" + WHATSAPP_NUMBER.replace(/^(\d{3})(\d{2})(\d{3})(\d{4})$/, "$1 $2 $3 $4");
  } else {
    fab.removeAttribute("target");
    phonePill.remove();
  }
  document.getElementById("year").textContent = new Date().getFullYear();

  // The highlighted words are dropdowns (SAG-220): the options come from content/<lang>.json via data-options.
  form.querySelectorAll(".token__select").forEach((select) => {
    const options = select.dataset.options.split("|");
    select.replaceChildren(...options.map((o) => new Option(o, o)));
    select.addEventListener("change", () => {
      const token = select.closest(".token");
      token.classList.remove("is-changed");
      void token.offsetWidth;
      token.classList.add("is-changed");
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const idea = form.idea.value.trim();
    if (!idea) {
      hint.textContent = form.dataset.error;
      hint.classList.add("is-error");
      form.idea.focus();
      return;
    }
    hint.textContent = hintText;
    hint.classList.remove("is-error");

    const type = form.querySelector('[data-token="type"]').value.trim();
    const timing = form.querySelector('[data-token="timing"]').value.trim();
    // Message parts come from the page language (content/<lang>.json via data-* attributes)
    const fill = (text) => text.replace("{type}", type).replace("{timing}", timing).replace("{idea}", idea);
    const message = [
      form.dataset.greeting,
      fill(form.dataset.sentence),
      fill(form.dataset.idea),
    ].join("\n");

    const url = `${waBase}?text=${encodeURIComponent(message)}`;
    // dataLayer event (consent.js): the source only, never the message or the number
    window.saghTrack?.("whatsapp_click", { wa_source: "contact_form" });
    // "noopener" in the features string makes open() return null, so detach manually.
    const win = window.open(url, "_blank");
    if (win) win.opener = null;
    else window.location.href = url;
  });
})();


/* ---------- Projects: endless horizontal snap scroller (SAG-220) ---------- */
(() => {
  document.querySelectorAll("[data-scroller]").forEach((scroller) => {
    const track = scroller.querySelector(".projects__track");
    const prev = scroller.querySelector('[data-dir="prev"]');
    const next = scroller.querySelector('[data-dir="next"]');
    if (!track) return;
    const originals = [...track.querySelectorAll(".project")];
    const n = originals.length;
    if (n < 2) return;
    // Endless loop: a copy of every card before and after the real ones. When the scroller reaches a copy it
    // jumps (instantly, invisibly) by one full set, so swiping or the arrows never hit an end.
    const clone = (card) => {
      const c = card.cloneNode(true);
      c.classList.add("project--clone", "is-in");
      c.setAttribute("aria-hidden", "true");
      c.querySelectorAll("a, button").forEach((el) => el.setAttribute("tabindex", "-1"));
      c.querySelectorAll("img[loading]").forEach((img) => img.removeAttribute("loading"));
      return c;
    };
    track.prepend(...originals.map(clone));
    track.append(...originals.map(clone));
    const cards = () => [...track.querySelectorAll(".project")];
    // In RTL, scrollLeft runs from 0 (start, right edge) to negative values; "logical" positions below are
    // always >= 0 and grow towards the end, whatever the direction.
    const rtl = () => getComputedStyle(track).direction === "rtl";
    const logical = () => Math.abs(track.scrollLeft);
    const setLogical = (x) => { track.scrollLeft = rtl() ? -x : x; };
    const stride = () => {
      const all = cards();
      const a = all[0].getBoundingClientRect(), b = all[1].getBoundingClientRect();
      return Math.abs(b.left - a.left); // card width + gap
    };
    const setWidth = () => stride() * n;
    // Logical scroll position that centres card i (index in the full, cloned list).
    const centreOf = (i) => {
      const all = cards();
      const c = all[i].getBoundingClientRect(), t = track.getBoundingClientRect();
      const offset = rtl() ? (t.right - c.right) : (c.left - t.left); // where the card sits now, from the start edge
      return logical() + offset - (track.clientWidth - c.width) / 2;
    };
    let jumping = false;
    const jumpBy = (delta) => {
      jumping = true;
      track.classList.add("is-jumping");
      setLogical(logical() + delta);
      // two frames so the browser settles before snapping is switched back on
      requestAnimationFrame(() => requestAnimationFrame(() => { track.classList.remove("is-jumping"); jumping = false; }));
    };
    const normalise = () => {
      if (jumping) return;
      const w = setWidth();
      const x = logical();
      const centre = x + track.clientWidth / 2;
      // the real set spans [w, 2w) in logical space (clones before and after); stay inside it
      if (centre < w) jumpBy(w);
      else if (centre >= 2 * w) jumpBy(-w);
    };
    const smooth = () => (reducedMotion.matches ? "auto" : "smooth");
    const go = (dir) => {
      // dir = +1 towards the end (visually: left in RTL, right in LTR)
      const target = logical() + dir * stride();
      track.scrollTo({ left: rtl() ? -target : target, behavior: smooth() });
    };
    prev?.addEventListener("click", () => go(-1));
    next?.addEventListener("click", () => go(1));
    track.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const visual = e.key === "ArrowRight" ? 1 : -1; // → always moves right on screen
      go(rtl() ? -visual : visual);
    });
    // Re-centre on the real set after every settled scroll (scrollend where supported, else a short debounce).
    let timer = 0;
    const settled = () => { clearTimeout(timer); timer = setTimeout(normalise, 90); };
    if ("onscrollend" in window) track.addEventListener("scrollend", normalise);
    track.addEventListener("scroll", settled, { passive: true });
    // Mouse drag on fine pointers (touch scrolls natively).
    let dragging = false, startX = 0, startScroll = 0, moved = false;
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true; moved = false; startX = e.clientX; startScroll = track.scrollLeft;
      track.setPointerCapture(e.pointerId);
    });
    track.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) { moved = true; track.classList.add("is-dragging"); }
      if (moved) track.scrollLeft = startScroll - dx;
    });
    const end = (e) => {
      if (!dragging) return;
      dragging = false;
      if (track.hasPointerCapture?.(e.pointerId)) track.releasePointerCapture(e.pointerId);
      if (!moved) return;
      track.classList.remove("is-dragging"); // snap-type comes back and the browser settles on a card
      track.addEventListener("click", (ev) => ev.preventDefault(), { capture: true, once: true });
    };
    track.addEventListener("pointerup", end);
    track.addEventListener("pointercancel", end);
    // Start on the first real card, centred.
    const init = () => { track.classList.add("is-jumping"); setLogical(centreOf(n)); requestAnimationFrame(() => track.classList.remove("is-jumping")); };
    init();
    let w = track.clientWidth;
    window.addEventListener("resize", () => { if (track.clientWidth !== w) { w = track.clientWidth; init(); } });
    if (document.fonts?.ready) document.fonts.ready.then(init);
  });
})();
