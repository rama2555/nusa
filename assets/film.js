/* Nusa scroll film: while the stage stays put, scrolling walks the notch through Music, Lyrics, Widgets
   and To-do, then Ask Nusa types, thinks and answers. Scroll sets the chapter; the app's own springs
   (stiffness & damping from main.rs) carry every change, so fast or slow scrolling always looks smooth.
   Draws only while on screen; reduced motion shows one calm frame. */
(() => {
  const root = document.querySelector(".film"), story = document.querySelector(".fstory");
  const capEls = story ? [...story.querySelectorAll(".fcap")] : [];
  if (!root) return;
  const amb = [...root.querySelectorAll(".fm-amb i")], lit = [...root.querySelectorAll(".fm-light i")];
  const petEyes = root.querySelector('.fm-pg[data-p="pet"] .eyes');
  const lid = root.querySelector(".fm-lid"), bez = root.querySelector(".fm-bez"), cam = root.querySelector(".fm-cam"), scr = root.querySelector(".fm-scr"), rim = root.querySelector(".fm-rim"), rimg = root.querySelector(".fm-rimg");
  // camera: starts as a close-up on the eyes, eases out to the feature view
  const ZOOM0 = 3.1, Z_END = 0.92, Z_A = 0.95, Z_B = 1.9;
  if (!root) return;
  const $ = (s, el = root) => el.querySelector(s), $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const CX = 600, GAP = 10;
  // phones: the camera frames each page to the narrow screen (follows the notch width, so it glides between pages)
  const narrow = () => innerWidth < 640;
  let K0 = 1.6;
  // keep the whole screen and its soft fade inside the sticky area, also in tall or full-screen windows
  function sizeStage() {
    const fit = root.querySelector(".fit"); if (!fit || !story) return;
    const st = story.querySelector(".fstage"), pad = st ? parseFloat(getComputedStyle(st).paddingTop) || 0 : 0;
    const vw = innerWidth, key = vw < 640 ? "m" : vw < 1100 ? "t" : "";
    const w = +(key ? fit.dataset["w" + key] : fit.dataset.w), base = { m: 560, t: 680, "": 780 }[key];
    const sc = (fit.parentElement.clientWidth || vw) / w;
    const room = innerHeight - 64 - pad - (key === "m" ? 130 : 30);
    const h = Math.round(Math.max(key === "m" ? 380 : 440, Math.min(base, room / sc)));
    fit.dataset["h" + key] = h;
    if (!key && fit.firstElementChild) fit.firstElementChild.style.height = h + "px";
  }
  sizeStage(); addEventListener("resize", sizeStage);
  let K = K0;   // notch scale; the camera zoom multiplies it so shapes and text are drawn sharp at their real size
  const spring = (x, k, d) => ({ x, v: 0, k, d, t: x });
  const step = (s, dt) => { const a = -s.k * (s.x - s.t) - s.d * s.v; s.v += a * dt; s.x += s.v * dt; };
  const W = spring(150, 230, 19), H = spring(0.01, 230, 19), AK = spring(0, 300, 30), DET = spring(0, 170, 15.5);
  const FOOT = spring(0, 160, 25.3), MERGE = spring(0, 260, 27), SMILE = spring(0, 240, 26), GLOW = spring(0, 90, 19), LOOK = spring(0, 200, 26), BL = spring(0, 900, 60);
  const pages = {}; $$(".fm-pg").forEach(p => pages[p.dataset.p] = { el: p, w: +p.dataset.w, a: p.dataset.p === "pet" ? spring(0, 24, 9.8) : spring(0, 110, 21) });
  const shape = $(".fm-shape"), cp = $(".fm-cp"), clip = $(".fm-clip"), wall = $(".fm-wall");
  const wr = $(".fm-wr"), g1 = $(".fm-g1"), g2 = $(".fm-g2"), mr = $(".fm-mr"), grad = $("#fmgrad"), wave = $(".fm-wave");
  // Ask parts
  const A = { tx: $(".fa-tx"), caret: $(".fa-caret"), ph: $(".fa-ph"), wait: $(".fa-wait"), sep: $(".fa-sep"), bub: $(".fa-bub"), ans: $(".fa-ans"), foot: $(".fa-foot"),
    eyes: $$(".fa-e"), spin: $(".fa-spin"), petals: $$(".fa-spin ellipse") };
  const Q = "Plan a weekend in Bandung";
  // answer: one span per character so the colour wave can sweep each sentence like the app
  const ansText = A.ans.textContent; A.ans.textContent = "";
  const chars = [...ansText].map(c => { const s = document.createElement("span"); s.textContent = c; A.ans.appendChild(s); return s; });
  const sents = []; { let a = 0; for (let i = 0; i < ansText.length; i++) { if (".!?".includes(ansText[i]) && (i + 1 >= ansText.length || ansText[i + 1] === " ")) { let b = i + 1; while (ansText[b] === " ") b++; sents.push([a, b]); a = b; i = b - 1; } } if (a < ansText.length) sents.push([a, ansText.length]); }
  const WAVE = ["rgba(168,107,255,.30)", "rgba(138,97,255,.62)", "rgba(92,117,255,.85)", "rgba(51,158,255,.95)", "rgb(97,204,255)", "rgb(189,230,255)"];

  // ---- chapters (scroll units) ----
  // 0..1.8 dark → eyes → zoom out · Music · Lyrics · Widgets · To-do · 5.8..7.8 Ask (capsule, typing, thinking, answer) · hold
  const CH = 8.6, ASK0 = 6, ASKN = 2;
  if (story) story.style.setProperty("--chap", CH);
  let T = 0, P = 0, PV = 0, PT = 0, page = "", mode = "", rc = -1, bubH = 0, rhKey = -1, rhVal = 0, cap = -1;
  const go = (p, w, h) => { page = p; W.t = w; H.t = h; };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  // Nusa AI petals while thinking: open, turn and fold like the app (bloom in fx.rs)
  const bloom = p => {
    if (p < 0.12) return [1, 8, 1];
    if (p < 0.55) { const q = (p - 0.12) / 0.43; return [1 - sm(q), 8 + 50 * sm(q), 1 - 0.82 * Math.sin(Math.PI * Math.min(q / 0.75, 1))]; }
    if (p < 0.66) return [0, 58, 1];
    const q = (p - 0.66) / 0.34, o = 1 - Math.pow(1 - q, 3); return [o, 58 - 50 * o, 1];
  };
  const petal = (el, i, m, u) => {   // u: seconds since thinking began
    const [bc, tq, sx] = bloom((u / 2.5 + 0.6) % 1), me = sm(m), b = bc * me, r = 0.9 + 3.5 * b;
    el.setAttribute("transform", `translate(26 24) scale(${(0.72 + 0.58 * m).toFixed(3)}) rotate(${(u * 137.5 + i * 60).toFixed(2)}) translate(0 ${(-r).toFixed(2)}) rotate(${(tq * me).toFixed(2)}) scale(${Math.max(sx, 0.08).toFixed(3)} ${(0.78 + 0.22 * b).toFixed(3)})`);
    el.style.opacity = (m * (0.55 + 0.09 * i)).toFixed(3);
  };
  let think0 = 0, wasThinking = false, lyI = -1;
  const lyOl = $('.fm-pg[data-p="lyrics"] .ly14 ol'), lyLi = lyOl ? [...lyOl.children] : [];
  const U = () => clamp((P - ASK0) / ASKN);           // progress inside Ask
  // Ask phases (fractions of the Ask chapter)
  const A_TYPE = 0.1, A_SEND = 0.36, A_ANS = 0.46, A_DONE = 0.9;
  function plan() {
    wall.style.opacity = sm((P - 0.58) / 0.42).toFixed(3);
    mode = P >= ASK0 ? "ask" : "notch";
    if (P < 0.14) go("", 150, 30);
    else if (P < 2) go("pet", 150, 30);
    else if (P < 3) go("music", 396, 172);
    else if (P < 4) go("lyrics", 520, 172);
    else if (P < 5) go("widgets", 396, 172);
    else if (P < ASK0) go("todo", pages.todo.w, +pages.todo.el.dataset.h);
    else go("ask", 460, askH());
    if (lyLi.length) { const li = Math.min(4, Math.max(1, 1 + Math.floor((P - 3) * 4))); if (li !== lyI) { lyI = li; lyLi.forEach((e, i) => e.classList.toggle("on", i === li)); lyOl.style.transform = `translateY(${41 - 30 * li}px)`; } }
    AK.t = DET.t = mode === "ask" ? 1 : 0;
    const c = Math.min(capEls.length - 1, Math.max(0, P < 2 ? 0 : Math.floor(P - 1)));
    if (c !== cap) { capEls.forEach((e, i) => e.classList.toggle("on", i === c)); cap = c; }
  }
  function askH() {
    const u = U();
    if (u < A_SEND) return 48;
    if (!bubH) bubH = A.bub.offsetHeight;
    return 48 + 10 + bubH + (u < A_ANS ? 0 : 10 + revealH()) + 8 + 40 * FOOT.x;
  }
  function revealPos() { // characters shown so far, scrubbed by scroll
    const u = U(); if (u < A_ANS) return -1;
    const f = clamp((u - A_ANS) / (A_DONE - A_ANS));
    return f >= 1 ? ansText.length + 99 : f * (ansText.length + 12);
  }
  function revealH() {
    const p = Math.min(chars.length - 1, Math.max(0, Math.floor(revealPos())));
    if (p !== rhKey) { const c = chars[p]; rhKey = p; rhVal = c ? c.offsetTop + c.offsetHeight : 0; }
    return rhVal;
  }

  // ---- geometry: same rules as the app's notch path (ears, bottom radius, Ask capsule & detach) ----
  function path() {
    const w = W.x, h = Math.max(0.01, H.x), t = Math.min(1, Math.max(0, (h - 30) / 110));
    let r = Math.min(14 + 18 * t, h / 2, w / 2);
    r = r + (Math.min(h / 2, 24, w / 2) - r) * Math.min(1, Math.max(0, AK.x));
    let e = Math.min(10 + 12 * t, Math.max(0, h - r));
    const d = Math.max(0, DET.x), p1 = Math.min(1, d * 2), q0 = Math.min(1.1, Math.max(0, (d - 0.5) * 2)), qs = Math.min(1, q0);
    const q = qs * qs * (3 - 2 * qs) + (q0 - qs);
    const dy = GAP * q * K, x0 = CX - w * K / 2, x1 = CX + w * K / 2, H_ = h * K, R = r * K;
    let s;
    if (q > 0.001) {
      const rc = Math.min(Math.max(r, h / 2 * (1 - t)), h / 2, w / 2), rt = Math.max(0.01, Math.min(rc * q, h / 2, w / 2)) * K;
      s = `M${x0 + rt} ${dy}H${x1 - rt}A${rt} ${rt} 0 0 1 ${x1} ${dy + rt}V${dy + H_ - R}A${R} ${R} 0 0 1 ${x1 - R} ${dy + H_}H${x0 + R}A${R} ${R} 0 0 1 ${x0} ${dy + H_ - R}V${dy + rt}A${rt} ${rt} 0 0 1 ${x0 + rt} ${dy}Z`;
    } else {
      const E = Math.max(0.01, e * (1 - p1)) * K;
      s = `M${x0 - E} 0H${x1 + E}A${E} ${E} 0 0 0 ${x1} ${E}V${H_ - R}A${R} ${R} 0 0 1 ${x1 - R} ${H_}H${x0 + R}A${R} ${R} 0 0 1 ${x0} ${H_ - R}V${E}A${E} ${E} 0 0 0 ${x0 - E} 0Z`;
    }
    return { s, dy, x0, x1, H_ };
  }

  let eyeT = 2.5;
  function drawAsk(t, dt) {
    const u = U(), typing = u >= A_TYPE && u < A_SEND;
    const typed = typing ? Math.min(Q.length, Math.round(Q.length * (u - A_TYPE) / (A_SEND - A_TYPE - 0.04))) : 0;
    if (A.tx._n !== typed) { A.tx.textContent = Q.slice(0, typed); A.tx._n = typed; }
    const thinking = u >= A_SEND && u < A_ANS, answered = u >= A_ANS;
    A.ph.style.opacity = thinking || typed > 0 ? 0 : 1;
    A.wait.style.opacity = thinking ? (0.35 + 0.2 * (0.5 + 0.5 * Math.sin(t * 2.4))) / 0.45 : 0;
    // caret: soft fade, at the end of the typed text
    const k0 = 0.5 + 0.5 * Math.cos(t * Math.PI * 2 / 1.15), kc = k0 * k0 * (3 - 2 * k0);
    const cx = 50 + (typed ? A.tx.offsetWidth + 1 : 0);
    A.caret.style.transform = `translateX(${cx}px)`; A.caret.style.opacity = thinking ? 0 : kc;
    // eyes: blink, look while typing, merge into a spinner while thinking, smile when the answer is done
    LOOK.t = typing ? 1 : 0; MERGE.t = thinking ? 1 : 0; GLOW.t = thinking ? 1 : 0;
    const allShown = revealPos() > ansText.length; SMILE.t = allShown ? 1 : 0; FOOT.t = allShown ? 1 : 0;
    eyeT -= dt; if (eyeT <= 0) { BL.t = 1; if (eyeT < -0.09) { BL.t = 0; eyeT = 2.2 + Math.random() * 2.6; } }
    const m = Math.min(1, Math.max(0, MERGE.x)), sm = Math.min(1, Math.max(0, SMILE.x)) * (1 - m), lk = Math.min(1, Math.max(0, LOOK.x));
    const shut = 1 - 0.9 * Math.min(1, Math.max(0, BL.x)), Kk = 0.85 * (1 - 0.35 * m), rx = 4.2 * Kk, ry = Math.max(0.9, 6.2 * Kk * shut), open = ry / (6.2 * Kk);
    A.eyes.forEach((g, i) => {
      const side = i ? 1 : -1, ex = 26 + side * 11 * Kk + lk * 1.6;
      g.setAttribute("transform", `translate(${ex} 24)`); g.style.opacity = 1 - m;
      const [hh, o, smp] = g.children;
      hh.setAttribute("rx", rx * 2.4); hh.setAttribute("ry", ry * 1.9 + 2); hh.style.opacity = 0.35 + 0.65 * open;
      o.setAttribute("rx", rx); o.setAttribute("ry", ry); o.style.opacity = 1 - sm;
      smp.style.opacity = sm; smp.setAttribute("transform", `scale(${(0.8 + 0.2 * sm) * Kk})`);
    });
    A.spin.style.opacity = m;
    if (thinking && !wasThinking) think0 = t; wasThinking = thinking;
    if (m > 0.01) A.petals.forEach((p, i) => petal(p, i, m, t - think0));
    // card: separator, question bubble, answer with colour wave, footer
    const card = u >= A_SEND;
    if (!A.ans._top && bubH) { A.ans.style.top = (60 + bubH + 10) + "px"; A.ans._top = 1; }
    A.sep.style.opacity = A.bub.style.opacity = card ? 1 : 0;
    A.ans.style.opacity = answered ? 1 : 0;
    const ri = revealPos();
    if (answered && (ri !== rc)) {
      rc = ri; let si = sents.findIndex(([a, b]) => ri < b + (b - a) * 0.5); if (si < 0) si = sents.length - 1;
      const [a0, b0] = sents[si], bs = Math.max(1, Math.ceil((b0 - a0) * 0.5 / 6)), r = Math.max(a0, Math.floor(ri));
      for (let i = 0; i < chars.length; i++) {
        let c = "rgba(255,255,255,.94)";
        if (i >= b0 || (i >= r && i >= a0)) c = "transparent";
        else if (i >= a0) { const band = Math.floor((r - 1 - i) / bs); c = band < 6 ? WAVE[band] : "rgba(255,255,255,.94)"; }
        if (chars[i]._c !== c) { chars[i].style.color = c; chars[i]._c = c; }
      }
    }
    if (!answered && rc !== -1) { rc = -1; chars.forEach(c => { c.style.color = "transparent"; c._c = "transparent"; }); }
    const fa = Math.min(1, Math.max(0, FOOT.x));
    A.foot.style.opacity = fa; A.foot.style.top = (H.x - 20) + "px";
  }

  function target() {
    if (!story) return 0;
    const r = story.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
    return clamp(-r.top / span) * CH;
  }
  function tick(dt) {
    T += dt;
    PT = target();
    // follow the scroll softly (critically damped): wheel steps & trackpad flicks both glide
    const n0 = Math.max(1, Math.ceil(dt / (1 / 240)));
    for (let i = 0; i < n0; i++) { const a = -60 * (P - PT) - 2 * Math.sqrt(60) * PV; PV += a * dt / n0; P += PV * dt / n0; }
    if (Math.abs(P - PT) < 0.0005 && Math.abs(PV) < 0.001) { P = PT; PV = 0; }
    plan();
    for (const k in pages) pages[k].a.t = k === page ? 1 : 0;
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));   // sub-steps keep the stiff springs stable at any refresh rate
    for (let i = 0; i < n; i++) {
      for (const s of [W, H, AK, DET, FOOT, MERGE, SMILE, GLOW, LOOK, BL]) step(s, dt / n);
      for (const k in pages) step(pages[k].a, dt / n);
    }
    render(dt);
  }
  let ambKey = "", zKey = "";
  function lights() {
    // one Nusa purple, thin, breathing a little and drifting with the scroll
    const on = sm((P - 0.5) / 0.7), key = (P * 500 | 0) + "|" + (T * 20 | 0);
    if (key !== ambKey) {
      ambKey = key;
      for (let k = 0; k < amb.length && k < 3; k++) {   // three Nusa-purple glows drifting on their own and with the scroll
        const ph = k * 2.09, el = amb[k];
        const m = on * (0.7 + 0.3 * Math.sin(T * 0.45 + ph));
        const x = Math.sin(T * 0.16 + ph) * 22 + Math.sin(P * 0.6 + ph) * 10 + (k - 1) * 14;
        const y = Math.cos(T * 0.13 + ph * 1.3) * 7 + Math.cos(P * 0.45 + ph) * 4;
        const sc = 0.9 + 0.18 * Math.sin(T * 0.21 + ph * 0.7);
        el.style.opacity = m.toFixed(3);
        el.style.transform = `translate(${x.toFixed(2)}vw, ${y.toFixed(2)}vw) scale(${sc.toFixed(3)})`;
      }
    }
    // camera zoom (smoothstep) and the faint chin outline while the screen is still dark
    let z = clamp((P - Z_A) / (Z_B - Z_A)); z = z * z * z * (z * (z * 6 - 15) + 10);
    const za = sm((P - (ASK0 - 0.35)) / 0.6);   // Ask's taller card: step back a little
    const Z = (ZOOM0 + (Z_END - ZOOM0) * z) * (1 - za) + 0.86 * za, zk = Z.toFixed(4);
    K0 = narrow() ? Math.min(1.6, 545 / (Math.max(396, W.x) * Z_END)) : 1.6;
    K = K0 * Z;
    if (zk !== zKey) {
      zKey = zk;   // bezel & camera scale as simple shapes; the screen edge moves down with them
      bez.style.transform = cam.style.transform = `scale(${zk})`;
      const r = (14 * Z).toFixed(1);
      scr.style.top = (2 + 15 * Z).toFixed(2) + "px"; scr.style.borderRadius = `${r}px ${r}px 0 0`;
      wall.style.transform = `scale(${(Z / Z_END).toFixed(4)})`;
    }
    // black → eyes (page fade) → outline traces in → wallpaper → zoom out; outline leaves as the light comes up
    const rin = sm((P - 0.3) / 0.26) * (1 - sm((P - 0.7) / 0.45));
    // nothing but darkness at first: the screen (edge, bezel, camera) comes up with the wallpaper,
    // the eyes open from closed, softly
    const wo = sm((P - 0.58) / 0.42);
    lid.style.setProperty("--lid", wo.toFixed(3));
    if (petEyes) { const op = sm((P - 0.03) / 0.24); petEyes.style.transform = `scaleY(${(0.06 + 0.94 * op).toFixed(3)})`; }
    const draw = sm((P - 0.26) / 0.34).toFixed(4);   // the line traces the notch from ear to ear
    rim.setAttribute("stroke-dashoffset", 1 - draw); rimg.setAttribute("stroke-dashoffset", 1 - draw);
    rim.setAttribute("opacity", (0.75 * rin).toFixed(3));
    rimg.setAttribute("opacity", (0.22 * rin).toFixed(3));
  }
  function render(dt) {
    lights();
    const g = path();
    shape.setAttribute("d", g.s); cp.setAttribute("d", g.s); rim.setAttribute("d", g.s); rimg.setAttribute("d", g.s);
    clip.style.clipPath = `path('${g.s}')`;
    for (const k in pages) {
      const p = pages[k];
      const a = Math.min(1, Math.max(0, p.a.x));
      if (a < 0.003 && p.a.t === 0) { if (p.on) { p.el.style.visibility = "hidden"; p.on = false; } continue; }
      if (!p.on) { p.el.style.visibility = "visible"; p.on = true; }
      const sc = (0.94 + 0.06 * a) * K;
      p.el.style.opacity = a * a;
      p.el.style.transform = `translate(${CX - p.w / 2}px, ${g.dy + (k === "ask" ? 0 : -6 * (1 - a))}px) scale(${sc})`;
      p.el.style.transformOrigin = `${p.w / 2}px 0`;
    }
    if (pages.ask.on) drawAsk(T, dt);
    // Ask wave at the base of the capsule / card (brighter while thinking), like Ask::draw_wave
    const ak = Math.min(1, Math.max(0, AK.x)), gl = Math.min(1, Math.max(0, GLOW.x));
    wave.style.opacity = ak;
    if (ak > 0.01) {
      const w = g.x1 - g.x0, band = Math.min(36 + 34 * gl, H.x) * K, gh = band + 6 * K, kk = 0.3 + 0.7 * gl, bottom = g.dy + g.H_;
      const br = 0.5 - 0.5 * Math.cos(Math.PI * 2 * T / (gl > 0.5 ? 1.4 : 2.8)), b = (0.62 + 0.28 * br + 0.2 * gl) * kk;
      const flow = w * 0.35 * Math.sin(T * (0.9 + 0.8 * gl));
      grad.setAttribute("x1", g.x0 - w * 0.5 + flow); grad.setAttribute("x2", g.x1 + w * 0.5 + flow);
      wr.setAttribute("x", g.x0); wr.setAttribute("width", w); wr.setAttribute("y", bottom - gh); wr.setAttribute("height", gh); wr.style.opacity = Math.min(1, 0.85 * b);
      mr.setAttribute("y", bottom - band); mr.setAttribute("height", band);
      const fade = $("#fmfade"); fade.setAttribute("y1", bottom); fade.setAttribute("y2", bottom - band);
      [[g1, 0, 0.34], [g2, 2.6, 0.24]].forEach(([el, ph, op]) => {
        el.setAttribute("cx", g.x0 + w * (0.5 + 0.42 * Math.sin(T * (0.7 + 0.6 * gl) + ph))); el.setAttribute("cy", bottom);
        el.setAttribute("rx", w * 0.3); el.setAttribute("ry", gh * 0.9); el.style.opacity = op * (0.6 + 0.4 * b) * kk;
      });
    }
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) { // no motion: each scroll position shows its settled frame
    const all = () => [W, H, AK, DET, FOOT, MERGE, SMILE, GLOW, LOOK, BL, ...Object.values(pages).map(p => p.a)];
    const now = () => {
      P = PT = target(); plan();
      for (const k in pages) pages[k].a.t = k === page ? 1 : 0;
      for (let i = 0; i < 3; i++) { FOOT.t = FOOT.t; all().forEach(s => { s.x = s.t; s.v = 0; }); plan(); }
      render(0);
    };
    addEventListener("scroll", now, { passive: true }); addEventListener("resize", now); now();
    return;
  }
  let vis = false, last = 0, raf = 0;
  const loop = now => {
    raf = 0; if (!vis || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    tick(dt);
    raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (vis && !raf && !document.hidden) raf = requestAnimationFrame(loop); };
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; kick(); }, { threshold: 0.05 }).observe(root);
  else { vis = true; kick(); }
  document.addEventListener("visibilitychange", kick);
  tick(0);
})();

