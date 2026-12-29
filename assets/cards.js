/* Nusa bento demos: each card plays its feature on hover (or while in view on touch screens).
   The notch is drawn with the app's own geometry (ears, bottom radius, Ask capsule, detach) and
   springs (stiffness & damping from main.rs). Frames are drawn only while something moves. */
(() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const ease3 = x => 1 - Math.pow(1 - clamp(x), 3);
  const spring = (x, k, d) => ({ x, v: 0, k, d, t: x });
  const step = (s, dt) => { const a = -s.k * (s.x - s.t) - s.d * s.v; s.v += a * dt; s.x += s.v * dt; };
  const still = s => Math.abs(s.x - s.t) < 0.002 && Math.abs(s.v) < 0.01;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = matchMedia("(hover: hover)").matches;
  const CX = 600, GAP = 10;

  // ---------- frame loop shared by all demos ----------
  const live = new Set(); let raf = 0, last = 0;
  const loop = now => {
    raf = 0; const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    for (const d of [...live]) if (!d.tick(dt)) live.delete(d);
    if (live.size && !document.hidden) raf = requestAnimationFrame(loop); else last = 0;
  };
  const wake = d => { live.add(d); if (!raf) raf = requestAnimationFrame(loop); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && live.size && !raf) raf = requestAnimationFrame(loop); });

  // ---------- the notch shape (same rules as App::shape / the film) ----------
  function Notch(mc) {
    const $ = s => mc.querySelector(s);
    this.shape = $(".mc-shape"); this.cp = $(".mc-cp"); this.clip = $(".mc-clip");
    this.wave = $(".mc-wave"); this.wr = $(".mc-wr"); this.g1 = $(".mc-g1"); this.g2 = $(".mc-g2");
    this.mr = $(".mc-mr"); this.grad = $(".mc-grad"); this.fade = $(".mc-fade");
    this.W = spring(150, 230, 19); this.H = spring(30, 230, 19); this.AK = spring(0, 300, 30); this.DET = spring(0, 170, 15.5); this.GL = spring(0, 90, 19);
    this.waveOn = spring(0, 60, 15.5); this.waveKind = "ask";
    this.springs = [this.W, this.H, this.AK, this.DET, this.GL, this.waveOn];
    this.idle = mc.querySelector(".mc-idle"); this.glassEl = mc.querySelector(".mc-glass"); this.glass = 0; this.keepIdle = false;
  }
  Notch.prototype.geo = function () {
    const w = this.W.x, h = Math.max(0.01, this.H.x), t = clamp((h - 30) / 110);
    let r = Math.min(14 + 18 * t, h / 2, w / 2);
    r = r + (Math.min(h / 2, 24, w / 2) - r) * clamp(this.AK.x);
    const e = Math.min(10 + 12 * t, Math.max(0, h - r));
    const d = Math.max(0, this.DET.x), p1 = Math.min(1, d * 2), q0 = Math.min(1.1, Math.max(0, (d - 0.5) * 2)), qs = Math.min(1, q0);
    const q = qs * qs * (3 - 2 * qs) + (q0 - qs);
    const dy = GAP * q, x0 = CX - w / 2, x1 = CX + w / 2;
    let s;
    if (q > 0.001) {
      const rc = Math.min(Math.max(r, h / 2 * (1 - t)), h / 2, w / 2), rt = Math.max(0.01, Math.min(rc * q, h / 2, w / 2));
      s = `M${x0 + rt} ${dy}H${x1 - rt}A${rt} ${rt} 0 0 1 ${x1} ${dy + rt}V${dy + h - r}A${r} ${r} 0 0 1 ${x1 - r} ${dy + h}H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${dy + h - r}V${dy + rt}A${rt} ${rt} 0 0 1 ${x0 + rt} ${dy}Z`;
    } else {
      const E = Math.max(0.01, e * (1 - p1));
      s = `M${x0 - E} 0H${x1 + E}A${E} ${E} 0 0 0 ${x1} ${E}V${h - r}A${r} ${r} 0 0 1 ${x1 - r} ${h}H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${h - r}V${E}A${E} ${E} 0 0 0 ${x0 - E} 0Z`;
    }
    return { s, dy, x0, x1, h };
  };
  Notch.prototype.step = function (dt) { const n = Math.max(1, Math.ceil(dt * 240)); for (let i = 0; i < n; i++) this.springs.forEach(s => step(s, dt / n)); };
  Notch.prototype.moving = function () { return !this.springs.every(still); };
  Notch.prototype.draw = function (T) {
    const g = this.geo();
    if (this.idle) {   // ring · clock · bars: only while the notch is closed
      const a = clamp(1 - (this.W.x - 150) / 36) * (this.keepIdle ? 1 : clamp(1 - this.AK.x * 3)) * clamp(1 - Math.abs(this.H.x - 30) / 14);
      this.idle.style.opacity = a.toFixed(3); this.idle.style.transform = `translateX(${(CX - 75).toFixed(1)}px) translateY(${g.dy.toFixed(2)}px)`;
    }
    this.shape.setAttribute("d", g.s); this.cp.setAttribute("d", g.s); this.clip.style.clipPath = `path('${g.s}')`;
    if (this.glassEl) { this.glassEl.style.clipPath = `path('${g.s}')`; this.glassEl.style.opacity = this.glass.toFixed(3); this.shape.setAttribute("fill-opacity", (1 - 0.6 * this.glass).toFixed(3)); }
    const on = clamp(this.waveOn.x); this.wave.setAttribute("opacity", on.toFixed(3));
    if (on > 0.005) {   // Ask::draw_wave / Pray wave: blue→violet light at the base, flowing, brighter while working
      const w = g.x1 - g.x0, gl = clamp(this.GL.x), bottom = g.dy + g.h;
      const band = this.waveKind === "pray" ? g.h * 0.95 : Math.min(36 + 34 * gl, g.h), gh = this.waveKind === "pray" ? g.h * 0.95 : band + 6;
      const br = 0.5 - 0.5 * Math.cos(Math.PI * 2 * T / (gl > 0.5 ? 1.4 : 2.8)), kk = this.waveKind === "pray" ? 1 : 0.3 + 0.7 * gl;
      const b = this.waveKind === "pray" ? 0.5 + 0.35 * br : (0.62 + 0.28 * br + 0.2 * gl) * kk;
      const flow = w * 0.35 * Math.sin(T * (0.9 + 0.8 * gl));
      this.grad.setAttribute("x1", g.x0 - w * 0.5 + flow); this.grad.setAttribute("x2", g.x1 + w * 0.5 + flow);
      this.wr.setAttribute("x", g.x0); this.wr.setAttribute("width", w); this.wr.setAttribute("y", bottom - gh); this.wr.setAttribute("height", gh);
      this.wr.setAttribute("opacity", Math.min(1, (this.waveKind === "pray" ? 0.78 : 0.85) * b).toFixed(3));
      this.mr.setAttribute("y", bottom - band); this.mr.setAttribute("height", band);
      this.fade.setAttribute("y1", bottom); this.fade.setAttribute("y2", bottom - band);
      [[this.g1, 0, 0.34], [this.g2, 2.6, 0.24]].forEach(([el, ph, op]) => {
        el.setAttribute("cx", g.x0 + w * (0.5 + 0.42 * Math.sin(T * (0.7 + 0.6 * gl) + ph))); el.setAttribute("cy", bottom);
        el.setAttribute("rx", w * 0.3); el.setAttribute("ry", gh * 0.9); el.setAttribute("opacity", (op * (0.6 + 0.4 * b) * kk).toFixed(3));
      });
    }
    return g;
  };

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
  // ---------- Ask card parts (eyes, caret, sentence colour wave) ----------
  const WAVE = ["rgba(168,107,255,.30)", "rgba(138,97,255,.62)", "rgba(92,117,255,.85)", "rgba(51,158,255,.95)", "rgb(97,204,255)", "rgb(189,230,255)"];
  const WHITE = "rgba(255,255,255,.94)";
  function AskUI(el) {
    const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
    Object.assign(this, { el, tx: $(".fa-tx"), caret: $(".fa-caret"), ph: $(".fa-ph"), wait: $(".fa-wait"), sep: $(".fa-sep"), bub: $(".fa-bub"), ans: $(".fa-ans"), foot: $(".fa-foot"),
      eyes: $$(".fa-e"), spin: $(".fa-spin"), petals: $$(".fa-spin ellipse") });
    const text = this.ans.textContent; this.text = text; this.ans.textContent = "";
    this.chars = [...text].map(c => { const s = document.createElement("span"); s.textContent = c; this.ans.appendChild(s); return s; });
    this.sents = []; let a = 0;
    for (let i = 0; i < text.length; i++) if (".!?".includes(text[i]) && (i + 1 >= text.length || text[i + 1] === " ")) { let b = i + 1; while (text[b] === " ") b++; this.sents.push([a, b]); a = b; i = b - 1; }
    if (a < text.length) this.sents.push([a, text.length]);
    this.MERGE = spring(0, 260, 27); this.SMILE = spring(0, 240, 26); this.LOOK = spring(0, 200, 26); this.FOOT = spring(0, 160, 25.3); this.BL = spring(0, 900, 60); this.A = spring(0, 110, 21);
    this.springs = [this.MERGE, this.SMILE, this.LOOK, this.FOOT, this.BL, this.A];
    this.eyeT = 1.8; this.key = -9; this.typed = -1;
  }
  // u: time since the answer began (s). Returns characters revealed (the app sweeps one sentence per 0.7 s).
  AskUI.prototype.reveal = function (u) {
    if (u < 0) return -1;
    for (const [a, b] of this.sents) { if (u < 0.7) return a + (b - a) * (u / 0.7) * 1.5; u -= 0.82; }
    return this.text.length + 99;
  };
  AskUI.prototype.paint = function (ri) {
    const key = Math.floor(ri); if (key === this.key) return; this.key = key;
    if (ri < 0) { this.chars.forEach(c => { if (c._c !== "transparent") { c.style.color = "transparent"; c._c = "transparent"; } }); return; }
    let si = this.sents.findIndex(([a, b]) => ri < b + (b - a) * 0.5); if (si < 0) si = this.sents.length - 1;
    const [a0, b0] = this.sents[si], bs = Math.max(1, Math.ceil((b0 - a0) * 0.5 / 6)), r = Math.max(a0, Math.floor(ri));
    this.chars.forEach((c, i) => {
      let col = WHITE;
      if (i >= b0 || i >= r) col = "transparent";
      else if (i >= a0) { const band = Math.floor((r - 1 - i) / bs); col = band < 6 ? WAVE[band] : WHITE; }
      if (c._c !== col) { c.style.color = col; c._c = col; }
    });
  };
  AskUI.prototype.height = function (ri) {   // bottom of the last shown character
    const p = Math.min(this.chars.length - 1, Math.max(0, Math.floor(ri)));
    if (ri < 0) return 0;
    if (p !== this._hk) { const c = this.chars[p]; this._hk = p; this._hv = c.offsetTop + c.offsetHeight; }
    return this._hv;
  };
  AskUI.prototype.step = function (dt) { const n = Math.max(1, Math.ceil(dt * 240)); for (let i = 0; i < n; i++) this.springs.forEach(s => step(s, dt / n)); };
  AskUI.prototype.moving = function () { return !this.springs.every(still); };
  // st: { typed, q, thinking, done }
  AskUI.prototype.draw = function (T, dt, st, dy) {
    const A = this;
    A.el.style.opacity = (clamp(A.A.x) ** 2).toFixed(3);
    A.el.style.transform = `translate(${CX - 230}px, ${dy}px)`;
    if (st.typed !== A.typed) { A.tx.textContent = st.q.slice(0, st.typed); A.typed = st.typed; }
    A.ph.style.opacity = st.thinking || st.typed > 0 ? 0 : 1;
    A.wait.style.opacity = st.thinking ? ((0.35 + 0.2 * (0.5 + 0.5 * Math.sin(T * 2.4))) / 0.45).toFixed(3) : 0;
    const k0 = 0.5 + 0.5 * Math.cos(T * Math.PI * 2 / 1.15), kc = k0 * k0 * (3 - 2 * k0);
    A.caret.style.transform = `translateX(${50 + (st.typed ? A.tx.offsetWidth + 1 : 0)}px)`; A.caret.style.opacity = st.thinking ? 0 : kc.toFixed(3);
    A.LOOK.t = st.typed > 0 && st.typed < st.q.length + 1 && !st.sent ? 1 : 0; A.MERGE.t = st.thinking ? 1 : 0;
    A.SMILE.t = st.done ? 1 : 0; A.FOOT.t = st.done ? 1 : 0;
    A.eyeT -= dt; if (A.eyeT <= 0) { A.BL.t = 1; if (A.eyeT < -0.09) { A.BL.t = 0; A.eyeT = 2.2 + Math.random() * 2.6; } }
    const m = clamp(A.MERGE.x), smv = clamp(A.SMILE.x) * (1 - m), lk = clamp(A.LOOK.x);
    const shut = 1 - 0.9 * clamp(A.BL.x), Kk = 0.85 * (1 - 0.35 * m), rx = 4.2 * Kk, ry = Math.max(0.9, 6.2 * Kk * shut), open = ry / (6.2 * Kk);
    A.eyes.forEach((g, i) => {
      const side = i ? 1 : -1, ex = 26 + side * 11 * Kk + lk * 1.6;
      g.setAttribute("transform", `translate(${ex} 24)`); g.style.opacity = 1 - m;
      const [hh, o, smp] = g.children;
      hh.setAttribute("rx", rx * 2.4); hh.setAttribute("ry", ry * 1.9 + 2); hh.style.opacity = 0.35 + 0.65 * open;
      o.setAttribute("rx", rx); o.setAttribute("ry", ry); o.style.opacity = 1 - smv;
      smp.style.opacity = smv; smp.setAttribute("transform", `scale(${(0.8 + 0.2 * smv) * Kk})`);
    });
    A.spin.style.opacity = m;
    if (st.thinking && !A.wasT) A.t0 = T; A.wasT = st.thinking;
    if (m > 0.01) A.petals.forEach((p, i) => petal(p, i, m, T - (A.t0 || 0)));
    const card = st.card;
    A.sep.style.opacity = card ? 1 : 0; if (A.bub) A.bub.style.opacity = st.sent ? 1 : 0;
    A.ans.style.opacity = st.ri >= 0 ? 1 : 0; A.paint(st.ri);
    A.foot.style.opacity = clamp(A.FOOT.x).toFixed(3); A.foot.style.top = (st.h - 20) + "px";
  };

  // ---------- bind a card: hover on desktop, in-view on touch ----------
  function bind(card, demo) {
    if (canHover) {
      card.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") demo.play(); });
      card.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") demo.stop(); });
    } else if ("IntersectionObserver" in window) {
      new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? demo.play() : demo.stop()), { threshold: 0.6 }).observe(card);
    }
  }

  // ---------- Ask Nusa: type, think (eyes merge, light runs), answer flows in ----------
  function askDemo(card, kind) {
    const math = kind === "math", ocr = kind === true;
    const mc = card.querySelector(".mc"); if (!mc) return;
    const N = new Notch(mc), UI = new AskUI(mc.querySelector(".mc-ask"));
    const Q = ocr ? "" : math ? "(1250 + 750) × 12 =" : "Plan a weekend in Bandung";
    const RES = mc.querySelector(".fa-res");
    const win = card.querySelector(".ocr-win"), sel = card.querySelector(".ocr-sel"), cur = card.querySelector(".ocr-cur");
    let on = false, t = 0, T = 0, bubH = 0;
    // OCR: a Windows snip selects the note's two lines, then the notch reads them
    const S0 = { x: 378, y: 163 }, S1 = { x: 822, y: 226 }, C0 = { x: 760, y: 330 };
    const tl = ocr ? { open: 2.15, type: 99, send: 2.15, ans: 3.0 } : math ? { open: 0, type: 0.45, send: 99, ans: 99, res: 1.55 } : { open: 0, type: 0.45, send: 1.65, ans: 3.0 };
    function snip(t) {
      if (!sel) return;
      const ov = on ? sm((t - 0.1) / 0.3) * (1 - sm((t - 2.0) / 0.3)) : 0;
      const mv = ease3((t - 0.25) / 0.65), dr = sm((t - 1.0) / 0.85);
      const cx = on ? (t < 1.0 ? C0.x + (S0.x - C0.x) * mv : S0.x + (S1.x - S0.x) * dr) : C0.x;
      const cy = on ? (t < 1.0 ? C0.y + (S0.y - C0.y) * mv : S0.y + (S1.y - S0.y) * dr) : C0.y;
      const x0 = Math.min(S0.x, cx), y0 = Math.min(S0.y, cy), w = t >= 1.0 && on ? Math.abs(cx - S0.x) : 0, h = t >= 1.0 && on ? Math.abs(cy - S0.y) : 0;
      sel.style.opacity = ov.toFixed(3);
      sel.style.transform = `translate(${x0}px, ${y0}px)`; sel.style.width = w + "px"; sel.style.height = h + "px";
      sel.classList.toggle("drag", t >= 1.0 && t < 2.0 && on);
      sel.classList.toggle("flash", t >= 1.95 && t < 2.25 && on);
      cur.style.opacity = (on ? sm((t - 0.1) / 0.25) * (1 - sm((t - 2.0) / 0.25)) : 0).toFixed(3);
      cur.style.transform = `translate(${cx - 11}px, ${cy - 11}px) scale(${t > 0.95 && t < 2.0 && on ? 1.25 : 1.4})`;
    }
    const demo = {
      play() { if (reduce) return this.final(); on = true; t = 0; UI.key = -9; wake(demo); },
      stop() { on = false; wake(demo); },
      final() { on = true; t = 9; for (let i = 0; i < 300; i++) this.tick(1 / 60, true); this.tick(0); },
      tick(dt) {
        T += dt; if (on) t += dt;
        const open = on && t >= tl.open, sent = on && t >= tl.send && !ocr, thinking = on && t >= tl.send && t < tl.ans;
        const typed = !ocr && on && t >= tl.type ? Math.min(Q.length, Math.floor((t - tl.type) / 0.045)) : 0;
        const ri = on ? UI.reveal(t - tl.ans) : -1, done = ri > UI.text.length;
        if (sent && !bubH && UI.bub) bubH = UI.bub.offsetHeight;
        const card = sent || ri >= 0;
        const h = !open ? 30 : !card ? 48 : 48 + 10 + (ocr ? 0 : bubH + 10) + Math.max(0, ri >= 0 ? UI.height(ri) : 0) + 8 + 40 * clamp(UI.FOOT.x);
        N.W.t = open ? 460 : 150; N.H.t = h; N.AK.t = N.DET.t = open ? 1 : 0; N.GL.t = thinking ? 1 : 0; N.waveOn.t = open ? 1 : 0;
        if (math) {   // quick math: the result appears after "=", and the violet light pulses once (Ask::pulse)
          const u = on ? t - tl.res : -1, p = u >= 0 && u < 1.8 ? clamp((1 - Math.exp(-u * 9)) * Math.exp(-u * 2) * 1.35) : 0;
          N.GL.x = N.GL.t = p; N.GL.v = 0;
          if (RES) { RES.style.opacity = (u >= 0 ? ease3(u / 0.3) : 0).toFixed(3); RES.style.transform = `translate(${(60 + UI.tx.offsetWidth).toFixed(1)}px, -50%)`; }
        }
        UI.A.t = open ? 1 : 0;
        N.step(dt); UI.step(dt);
        const g = N.draw(T);
        UI.draw(T, dt, { typed: thinking || sent ? 0 : typed, q: Q, thinking, sent, done, card, ri, h: N.H.x }, g.dy);
        snip(t);
        if (!on && !N.moving() && !UI.moving()) { UI.paint(-1); UI.key = -9; bubH = 0; return false; }
        return true;
      }
    };
    demo.tick(0);
    bind(card, demo);
  }

  // ---------- Prayer reminder: idle notch → the pill pops like Pray::draw_pop ----------
  function prayDemo(card) {
    const mc = card.querySelector(".mc"); if (!mc) return;
    const N = new Notch(mc); N.waveKind = "pray";
    const pill = mc.querySelector(".mc-pray"), moon = pill.querySelector(".prp-moon"), txt = [...pill.querySelectorAll(".wt")];
    const A = spring(0, 110, 21); let on = false, t = 0, T = 0;
    const demo = {
      play() { on = true; t = 0; wake(demo); },
      stop() { on = false; wake(demo); },
      tick(dt) {
        T += dt; if (on) t += dt;
        const pop = on && t > 0.35;
        N.W.t = pop ? 310 : 150; N.H.t = pop ? 60 : 30; N.waveOn.t = pop ? 1 : 0; A.t = pop ? 1 : 0;
        const n = Math.max(1, Math.ceil(dt * 240)); for (let i = 0; i < n; i++) step(A, dt / n);
        N.step(dt); N.draw(T);
        const a = clamp(A.x);
        pill.style.opacity = (a * a).toFixed(3);
        pill.style.transform = `translate(${CX - 155}px, 0) scale(${(0.94 + 0.06 * a).toFixed(4)})`;
        // the crescent turns in (from -38°, 70 %) over 0.7 s with an ease-out
        const mo = pop ? ease3((t - 0.35) / 0.7) : clamp(A.x);
        moon.style.transform = `rotate(${(-38 * (1 - mo)).toFixed(2)}deg) scale(${(0.7 + 0.3 * mo).toFixed(3)})`;
        if (!on && !N.moving() && still(A)) return false;
        return on || N.moving() || !still(A);
      }
    };
    if (reduce) { on = true; t = 2; N.W.x = N.W.t = 310; N.H.x = N.H.t = 60; N.waveOn.x = 1; A.x = A.t = 1; demo.tick(0); on = false; return; }
    demo.tick(0); bind(card, demo);
  }

  // ---------- To-do: calendar opens (notch widens), then a task is added ----------
  function todoDemo(card) {
    const mc = card.querySelector(".mc"); if (!mc) return;
    const N = new Notch(mc); N.W.x = N.W.t = 396; N.H.x = N.H.t = 172;
    const box = mc.querySelector(".mc-todo"), L = box.querySelector(".td-l"), C = box.querySelector(".td-c"), D = box.querySelector(".td-d");
    const R3 = box.querySelector(".td-r3"), CNT = box.querySelector(".td-n"), LB = box.querySelector(".lb");
    const O = spring(0, 230, 19), A3 = spring(0, 200, 22); let on = false, t = 0, T = 0;
    const demo = {
      play() { if (reduce) return; on = true; t = 0; wake(demo); },
      stop() { on = false; wake(demo); },
      tick(dt) {
        T += dt; if (on) t += dt;
        O.t = on && t > 0.15 ? 1 : 0; A3.t = on && t > 1.35 ? 1 : 0;
        const n = Math.max(1, Math.ceil(dt * 240)); for (let i = 0; i < n; i++) { step(O, dt / n); step(A3, dt / n); }
        N.W.t = 396 + 248 * O.t; N.H.t = 172 + 27 * O.t;
        N.step(dt); N.draw(T);
        const o = O.x, oc = clamp(o);
        box.style.setProperty("--o", o.toFixed(4));
        if (LB) LB.setAttribute("height", (92 + 27 * o).toFixed(2));
        box.style.transform = `translate(${CX - 322}px, 0)`;
        L.style.transform = `translateX(${(132 * (1 - o)).toFixed(2)}px)`;
        C.style.opacity = (oc * oc).toFixed(3); C.style.transform = `translateX(${(24 * (1 - o)).toFixed(2)}px)`;
        D.style.opacity = (1 - oc).toFixed(3); D.style.transform = `translateY(${(-27 * (1 - (N.H.x - 172) / 27)).toFixed(2)}px)`;
        const a3 = A3.x;
        R3.style.opacity = clamp(a3).toFixed(3); R3.style.transform = `translateY(${(8 * (1 - a3)).toFixed(2)}px)`;
        CNT.classList.toggle("up", A3.t > 0);
        if (!on && still(O) && still(A3) && !N.moving()) return false;
        return true;
      }
    };
    demo.tick(0); bind(card, demo);
  }

  // ---------- Lyrics: the closed lyric pill (album art + current line); on hover the notch opens ----------
  // Open: OPEN_K 300 (ζ 0.74), close: CLOSE_K 420 (ζ 0.8). The album art glides from the pill to the
  // player (blurred only while it moves, like App::hero), the player content follows with blur 7 → 0.
  function lyricsDemo(card) {
    const mn = card.querySelector(".mn.lyx"); if (!mn) return;
    const pill = mn.querySelector(".l-pill"), ptx = mn.querySelector(".ptx"), hero = mn.querySelector(".lhero");
    const lays = [mn.querySelector(".l-lyrics")];
    const ol = mn.querySelector(".ly14 ol"), lis = [...ol.children], i0 = Math.max(0, lis.findIndex(l => l.classList.contains("on")));
    const base = parseFloat((ol.style.transform.match(/-?[\d.]+/) || [0])[0]) || 0;
    const O = spring(0, 300, 25.6);
    const lerp = (a, b, u) => a + (b - a) * u;
    let on = false, tOpen = 0, tLine = 0;
    const go = i => {
      lis.forEach((l, k) => l.classList.toggle("on", k === i));
      ol.style.transform = `translateY(${(base - (lis[i].offsetTop - lis[i0].offsetTop)).toFixed(1)}px)`;
      ptx.textContent = lis[i].textContent; cur = i;
    };
    let cur = i0;
    const draw = () => {
      const o = O.x, q = clamp(o, -0.1, 1.15);
      const w = 300 + 220 * q, h = Math.max(30, 34 + 138 * q), tt = clamp((h - 30) / 110);
      const r = Math.min(14 + 18 * tt, h / 2, w / 2), e = Math.min(10 + 12 * tt, Math.max(0, h - r));
      mn.style.setProperty("--w", w.toFixed(2) + "px"); mn.style.setProperty("--h", h.toFixed(2) + "px");
      mn.style.setProperty("--r", r.toFixed(2) + "px"); mn.style.setProperty("--e", e.toFixed(2) + "px");
      const pa = clamp(1 - o * 2.2); pill.style.opacity = (pa * pa).toFixed(3); pill.style.transform = "none"; pill.style.top = "0";
      const c = clamp((o - 0.35) / 0.65);
      lays.forEach(l => {
        l.style.opacity = c.toFixed(3);
        l.style.transform = `translateY(${(-5 * (1 - c)).toFixed(2)}px)`;
        l.style.filter = c > 0.001 && c < 0.999 ? `blur(${(7 * (1 - c)).toFixed(2)}px)` : "none";
      });
      const s = lerp(22, 62, q), bl = Math.min(2.4, Math.abs(O.v) * 0.35);
      hero.style.left = lerp(6, 22, q).toFixed(2) + "px"; hero.style.top = lerp(6, 24, q).toFixed(2) + "px";
      hero.style.width = hero.style.height = s.toFixed(2) + "px";
      hero.style.borderRadius = lerp(6, 13, clamp(q)).toFixed(2) + "px";
      hero.style.filter = bl > 0.05 ? `blur(${bl.toFixed(2)}px)` : "none";
    };
    const demo = {
      play() {
        if (reduce) return;
        on = true; clearTimeout(tOpen); clearTimeout(tLine);
        tOpen = setTimeout(() => { O.t = 1; O.k = 300; O.d = 25.6; wake(demo); }, 150);
        const next = () => { go(cur + 1 < lis.length ? cur + 1 : i0); tLine = setTimeout(next, 1700); };
        tLine = setTimeout(next, 1500);
      },
      stop() {
        on = false; clearTimeout(tOpen); clearTimeout(tLine);
        O.t = 0; O.k = 420; O.d = 32.8; wake(demo); // pil tetap menampilkan baris yang sedang diputar (tanpa lompat)
      },
      tick(dt) {
        const n = Math.max(1, Math.ceil(dt * 240)); for (let i = 0; i < n; i++) step(O, dt / n);
        draw();
        return !still(O);   // frames only while the notch moves
      }
    };
    if (reduce) { O.x = O.t = 1; draw(); return; }
    draw(); bind(card, demo);
  }

  // ---------- Widgets: the two cards change in turn while hovered ----------
  function widgetsDemo(card) {
    const slots = [...card.querySelectorAll(".wgs")]; if (!slots.length) return;
    let timer = 0;
    const turn = () => slots.forEach((sl, k) => setTimeout(() => {
      const cs = [...sl.querySelectorAll(".wgc")], c = cs.findIndex(x => x.classList.contains("on")), n = (c + 1) % cs.length;
      cs[c].classList.remove("on"); cs[c].classList.add("out"); setTimeout(() => cs[c].classList.remove("out"), 520); cs[n].classList.add("on");
    }, k * 160));
    const loop = () => { turn(); timer = setTimeout(loop, 2600); };
    bind(card, { play() { if (reduce) return; clearTimeout(timer); timer = setTimeout(loop, 120); }, stop() { clearTimeout(timer); } });
  }



  // ---------- Glass & Floating: the closed notch lifts off into a floating pill, then turns to frosted glass ----------
  function styleDemo(card) {
    const mc = card.querySelector(".mc"); if (!mc) return;
    const N = new Notch(mc); N.keepIdle = true;
    const tags = [...card.querySelectorAll(".st-tags i")];
    const G = spring(0, 120, 22); let on = false, t = 0, T = 0;
    const demo = {
      play() { if (reduce) return; on = true; t = 0; wake(demo); },
      stop() { on = false; wake(demo); },
      tick(dt) {
        T += dt; if (on) t += dt;
        const fl = on && t > 0.3, gl = on && t > 1.6;
        N.AK.t = N.DET.t = fl ? 1 : 0; G.t = gl ? 1 : 0;
        const n = Math.max(1, Math.ceil(dt * 240)); for (let i = 0; i < n; i++) step(G, dt / n);
        N.glass = clamp(G.x); N.step(dt); N.draw(T);
        const st = gl ? 2 : fl ? 1 : 0; tags.forEach((e, i) => e.classList.toggle("on", i === st));
        if (!on && !N.moving() && still(G)) return false;
        return true;
      }
    };
    demo.tick(0); bind(card, demo);
  }
  // ---------- Translate: "Translating…" pulses while the Ask light brightens, then the result lands ----------
  function translateDemo(card) {
    const p = card.querySelector(".tpn"); if (!p || reduce) return;
    let timer = 0, on = false;
    const run = () => {
      clearTimeout(timer); p.classList.remove("land"); p.classList.add("busy");
      timer = setTimeout(() => { p.classList.remove("busy"); void p.offsetWidth; p.classList.add("land"); timer = setTimeout(() => { if (on) run(); }, 2600); }, 1500);
    };
    bind(card, { play() { on = true; run(); }, stop() { on = false; } });
  }
  const all = k => document.querySelectorAll(`[data-demo="${k}"]`);
  all("ask").forEach(c => askDemo(c, false));
  all("ocr").forEach(c => askDemo(c, true));
  all("math").forEach(c => askDemo(c, "math"));
  all("pray").forEach(prayDemo);
  all("todo").forEach(todoDemo);
  all("lyrics").forEach(lyricsDemo);
  all("widgets").forEach(widgetsDemo);
  all("style").forEach(styleDemo);
  document.querySelectorAll(".tcard").forEach(translateDemo);
})();
