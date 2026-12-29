/* Nusa website · small, no frameworks. Only transform & opacity animate. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Release facts (one place) -------------------------------------------------------------
  const STORE_URL = "https://apps.microsoft.com/detail/9NQMSXF0N0WM";
  const STORE_VER = "1.4";
  const EXE_VER = "1.4.0";
  const EXE_URL = "https://github.com/rama2555/nusa/releases/download/v1.4.0/NusaSetup.zip";
  const EXE_SHA = "4002a83482d8ccafa2a3225413bed5b2286d05773ab05eb1c61cfd7f996c3e6b";
  const QRIS_URL = "https://nusa-labs.myr.id/pl/nusa-pro"; // Mayar (Indonesia)
  const STORE_IDR = ""; // sengaja kosong: harga Store bisa berubah, website tidak bisa membacanya (aplikasi menghitung sendiri)
  const LICENSE_API = "https://license.nusalabs.app"; // 6 Des 2026: domain sendiri (workers.dev diblokir sebagian jaringan)
  const DONATE = { yapp: "https://yapp.ink/ramagstynt" };
  const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwrsu5rGlcaSi77gCB-_jLgVdytjtRnCSCrprfbFmDwOU95-PrtflpVFmZdacPWm27s/exec";
  $$(".js-store").forEach(a => { a.href = STORE_URL; a.target = "_blank"; a.rel = "noopener"; });
  $$(".js-storever").forEach(e => e.textContent = STORE_VER);
  $$(".js-exever").forEach(e => e.textContent = EXE_VER);
  $$(".js-exe").forEach(a => a.href = EXE_URL);
  $$(".js-sha").forEach(e => { e.textContent = EXE_SHA; if (!EXE_SHA) e.parentElement.hidden = true; });
  $$(".js-vt").forEach(a => { if (!EXE_SHA) a.parentElement.hidden = true; });
  $$(".js-vt").forEach(a => a.href = "https://www.virustotal.com/gui/file/" + EXE_SHA);
  $$(".js-qris").forEach(a => { a.href = QRIS_URL; a.target = "_blank"; a.rel = "noopener"; });
  $$(".js-storeidr").forEach(e => { if (STORE_IDR) e.textContent = STORE_IDR; else e.remove(); });
  $$(".js-donate").forEach(a => { const u = DONATE[a.dataset.k]; if (u) a.href = u; else a.remove(); });
  // ---- Downloads so far (GitHub Releases, as on the first site) ------------------------------
  if ($(".js-dlcount")) fetch("https://api.github.com/repos/rama2555/nusa/releases")
    .then(r => r.ok ? r.json() : [])
    .then(list => {
      let n = 0; (Array.isArray(list) ? list : []).forEach(rel => (rel.assets || []).forEach(a => n += Number(a.download_count) || 0));
      if (n > 0) $$(".js-dlcount").forEach(e => { $(".js-dln", e).textContent = n.toLocaleString("en-US"); e.hidden = false; });
    }).catch(() => {});

  // ---- Language: English / Bahasa Indonesia (text nodes keyed by their English text) ---------
  const ID = window.NUSA_ID || {};
  const orig = new Map();
  const nodes = () => {
    const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.parentElement && !n.parentElement.closest("script,style,code,.notr") && n.nodeValue.trim()) ? 1 : 3 });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  };
  const attrs = ["placeholder", "aria-label"];
  const setLang = l => {
    document.documentElement.lang = l === "id" ? "id" : "en";
    nodes().forEach(n => {
      if (!orig.has(n)) orig.set(n, n.nodeValue);
      const en = orig.get(n), k = en.trim(), tr = l === "id" ? ID[k] : null;
      n.nodeValue = tr ? en.replace(k, tr) : en;
    });
    $$("[placeholder],[aria-label]").forEach(e => attrs.forEach(a => {
      if (!e.hasAttribute(a)) return;
      const key = "data-en-" + a;
      if (!e.hasAttribute(key)) e.setAttribute(key, e.getAttribute(a));
      const en = e.getAttribute(key); e.setAttribute(a, l === "id" && ID[en] ? ID[en] : en);
    }));
    $$(".lang").forEach(g => { g.classList.toggle("id", l === "id"); $$("button", g).forEach(b => b.setAttribute("aria-pressed", b.dataset.l === l ? "true" : "false")); });
    try { localStorage.setItem("nusa-lang", l); } catch (e) {}
  };
  let lang = "en";
  try { lang = localStorage.getItem("nusa-lang") || (navigator.language || "").toLowerCase().startsWith("id") && "id" || "en"; } catch (e) {}
  if (lang === "id") setLang("id");
  else $$(".lang").forEach(g => g.classList.remove("id"));
  $$(".lang button").forEach(b => b.addEventListener("click", () => { if (b.dataset.l !== lang) { lang = b.dataset.l; setLang(lang); } }));

  // ---- Nav: solid after scrolling; menu on small screens --------------------------------------
  const nav = $(".nav");
  const onScroll = () => nav && nav.classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  $(".menu") && $(".menu").addEventListener("click", () => nav.classList.toggle("open"));

  // ---- Fit: Nusa UI is drawn at a fixed size and scaled to its column ------------------------
  const fit = () => $$(".fit").forEach(f => {
    // phones and tablets crop closer to the notch (data-wm / data-wt), desktops show the wide view
    const k = innerWidth < 640 && f.dataset.wm ? "m" : innerWidth < 1100 && f.dataset.wt ? "t" : "";
    const w = +(k ? f.dataset["w" + k] : f.dataset.w), h = +(k ? f.dataset["h" + k] : f.dataset.h), avail = f.parentElement.clientWidth;
    if (f.dataset.wm) { const i = f.firstElementChild; i.style.width = w + "px"; i.style.height = h + "px"; }
    const s = f.dataset.up ? avail / w : Math.min(1, avail / w);
    f.style.width = w * s + "px"; f.style.height = h * s + "px"; f.style.setProperty("--fs", s);
  });
  fit(); addEventListener("resize", fit);
  // ---- Notch replicas: play only while on screen; Widgets cards change in turn ---------------
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seen = new WeakMap();
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
    const el = e.target; seen.set(el, e.isIntersecting);
    if (e.isIntersecting) el.classList.add("on"); else if (el.classList.contains("prn")) el.classList.remove("on");
  }), { threshold: .35 }) : null;
  $$(".anim, .wgn").forEach(el => io ? io.observe(el) : el.classList.add("on"));
  $$(".wgn").forEach(n => {
    n.classList.add("anim");
    const slots = $$(".wgs", n); let tick = 0;
    const step = () => {
      if (document.hidden || seen.get(n) === false || (io && !seen.get(n))) return;
      tick++;
      slots.forEach((sl, k) => setTimeout(() => {
        const cs = $$(".wgc", sl), cur = cs.findIndex(c => c.classList.contains("on")), nx = (cur + 1) % cs.length;
        cs[cur].classList.remove("on"); cs[cur].classList.add("out");
        setTimeout(() => cs[cur].classList.remove("out"), 520);
        cs[nx].classList.add("on");
      }, k * 160));
    };
    // the cards now change only while the Widgets card is hovered (assets/cards.js)
  });

  if ("ResizeObserver" in window) { const ro = new ResizeObserver(fit); $$(".fit").forEach(f => ro.observe(f.parentElement)); }

  // ---- Reveal once; live bits move only while on screen --------------------------------------
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".r").forEach(e => io.observe(e));
    const live = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("paused", !e.isIntersecting)), { rootMargin: "60px" });
    $$(".live").forEach(e => { e.classList.add("paused"); live.observe(e); });
    document.body.classList.add("live-ok");
  } else $$(".r").forEach(e => e.classList.add("in"));

  // ---- Story: the hero screen stays put while the notch shows Ask, then Translate -----------
  const story = $(".story");
  if (story && !reduce) {
    const frames = $$(".frame", story), caps = $$(".cap", story);
    let raf = 0, on = false;
    const ease = t => t * t * (3 - 2 * t);
    const draw = () => {
      raf = 0;
      if (innerWidth <= 860) return;
      const r = story.getBoundingClientRect(), span = r.height - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, span))) * (frames.length - 1);
      frames.forEach((f, i) => {
        const d = p - i, v = ease(Math.max(0, 1 - Math.abs(d) * 1.6));
        f.style.opacity = v.toFixed(3);
        f.style.transform = `translateY(${(d * -26).toFixed(1)}px) scale(${(0.94 + 0.06 * v).toFixed(4)})`;
      });
      caps.forEach((c, i) => {
        const d = p - i, v = ease(Math.max(0, 1 - Math.abs(d) * 2.2));
        c.style.opacity = v.toFixed(3); c.style.transform = `translateY(${(d * -14).toFixed(1)}px)`;
      });
    };
    const req = () => { if (on && !raf) raf = requestAnimationFrame(draw); };
    new IntersectionObserver(es => { on = es[0].isIntersecting; req(); }).observe(story);
    addEventListener("scroll", req, { passive: true }); addEventListener("resize", req);
  }

  // ---- Download page: count from GitHub Releases ---------------------------------------------
  const cnt = $(".js-count");
  if (cnt) fetch("https://api.github.com/repos/rama2555/nusa/releases").then(r => r.json()).then(list => {
    let n = 0; (Array.isArray(list) ? list : []).forEach(rel => (rel.assets || []).forEach(a => n += +a.download_count || 0));
    if (n > 0) cnt.textContent = n.toLocaleString("en-US");
  }).catch(() => {});

  // ---- Feedback (Help page) ------------------------------------------------------------------
  const fb = $("form.fb");
  if (fb) fb.addEventListener("submit", async ev => {
    ev.preventDefault();
    const m = $(".msg", fb), btn = $("button", fb), msg = fb.msg.value.trim(), t = k => (lang === "id" && ID[k]) || k;
    m.className = "msg";
    if (msg.length < 3) { m.textContent = t("Write a few words first."); m.classList.add("err"); fb.msg.focus(); return; }
    btn.disabled = true; m.textContent = t("Sending…");
    try {
      const q = new URLSearchParams({ action: "feedback", msg, contact: fb.contact.value.trim(), website: fb.website.value });
      const d = await (await fetch(SCRIPT_URL + "?" + q)).json();
      if (!d.ok) throw new Error(d.error || "failed");
      fb.reset(); m.textContent = t("Thanks! Your message reached me."); m.classList.add("ok");
    } catch (e) { m.textContent = t("Couldn't send right now. Please try again in a moment."); m.classList.add("err"); }
    finally { btn.disabled = false; }
  });

  // ---- Nusa Pro: reset every PC on a QRIS license key (once every 30 days) --------------------
  const rf = $("#resetForm");
  if (rf) {
    const msg = $(".msg", rf), btn = $("button", rf);
    const tr = s => (document.documentElement.lang === "id" && (window.NUSA_ID || {})[s]) || s;
    const say = (s, ok) => { msg.textContent = tr(s); msg.className = "msg " + (ok ? "ok" : "err"); };
    rf.addEventListener("submit", async ev => {
      ev.preventDefault();
      const key = rf.key.value.replace(/\s+/g, ""), email = rf.email.value.trim();
      if (!/^[A-Za-z0-9-]{8,64}$/.test(key) || !/^[^@\s]+@[^@\s]+$/.test(email)) { say("Check the key and email, then try again."); return; }
      btn.disabled = true; msg.textContent = tr("Resetting…"); msg.className = "msg";
      try {
        const r = await fetch(LICENSE_API + "/v1/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, email }) });
        let d = {}; try { d = await r.json(); } catch (e) {}
        if (r.ok && d.ok) say("All PCs were removed. Open Nusa and activate your key again.", true);
        else if (r.status === 404) say("The key or email doesn’t match. Check both and try again.");
        else if (r.status === 429 && d.error === "too_soon" && d.next) {
          const when = new Date(d.next * 1000).toLocaleDateString(document.documentElement.lang === "id" ? "id-ID" : undefined, { day: "numeric", month: "long", year: "numeric" });
          msg.textContent = tr("You can reset again on") + " " + when + "."; msg.className = "msg err";
        }
        else if (r.status === 429) say("Too many tries. Please wait a few minutes.");
        else if (r.status === 403) say("This license was refunded or turned off.");
        else if (r.status === 400) say("Check the key and email, then try again.");
        else say("Can’t reach the license server right now. Please try again later.");
      } catch (e) { say("Can’t reach the license server right now. Please try again later."); }
      btn.disabled = false;
    });
  }
})();
