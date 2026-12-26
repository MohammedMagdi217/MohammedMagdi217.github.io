(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const small = matchMedia("(max-width: 760px), (max-aspect-ratio: 9/10)");

  /* ---------- easing ---------- */
  const bez = (a, b, c, d) => x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 22; i++) { const u = 1 - t, v = 3 * u * u * t * a + 3 * u * t * t * c + t * t * t; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    const u = 1 - t; return 3 * u * u * t * b + 3 * u * t * t * d + t * t * t;
  };
  const E = { io: bez(.65, 0, .35, 1), out: bez(.2, 0, .05, 1), in: bez(.55, 0, .9, .5), push: bez(.75, 0, .15, 1) };

  /* ---------- layouts: [x, y, w, h] in a 1320 x 595 frame (phone: 366 x 620) ---------- */
  const WIDE = { W: 1320, H: 595, S: [{},
    { photo: [0, 0, 290, 285], years: [0, 305, 290, 290], head: [310, 0, 1010, 345], flow: [310, 365, 1010, 230] },
    { flow: [0, 0, 870, 595], hand: [890, 0, 430, 595] },
    { auto: [0, 0, 430, 595], flow: [450, 0, 870, 345], steps: [450, 365, 870, 230] },
    { own: [0, 0, 430, 300], model: [0, 320, 430, 275], app: [450, 0, 870, 595] }] };
  const TALL = { W: 366, H: 620, S: [{},
    { photo: [0, 0, 160, 160], years: [170, 0, 196, 160], head: [0, 170, 366, 250], flow: [0, 430, 366, 190] },
    { flow: [0, 0, 366, 380], hand: [0, 390, 366, 230] },
    { auto: [0, 0, 366, 200], flow: [0, 210, 366, 130], steps: [0, 350, 366, 270] },
    { own: [0, 0, 366, 135], app: [0, 145, 366, 265], model: [0, 420, 366, 200] }] };

  /* Each move: [tile, start, end, easing, side it enters from or leaves to] */
  const MOVES = [null,
    [["photo", 0, .7, "out", "top"], ["head", .1, .82, "out", "top"], ["years", .16, .92, "out", "bottom"], ["flow", .24, 1, "out", "bottom"]],
    [["photo", 0, .45, "in", "top"], ["head", 0, .5, "in", "top"], ["years", 0, .5, "in", "bottom"], ["flow", .1, .9, "io"], ["hand", .4, 1, "out", "bottom"]],
    [["hand", 0, .42, "in", "bottom"], ["flow", .1, .85, "io"], ["auto", .4, 1, "out", "top"], ["steps", .45, 1, "out", "bottom"]],
    "left"];
  const SECS = [0, 1.15, 1.3, 1.3, 1.25], LAST = 4;
  const TYPED = { 1: [.45, 1], 2: [.6, 1], 3: [.6, 1], 4: [.55, 1] };
  /* Where the rows get sorted, as a share of the tile width: part-way, never, almost at once. */
  const FRONT = [.36, .36, 1.3, .1, .1];

  const hero = $(".hero"), clip = $(".clip"), gridbox = $(".gridbox");
  const tiles = Object.fromEntries($$(".tile").map(t => [t.dataset.id, t]));
  const typed = $$(".type").map(el => {
    const text = el.textContent, k = +el.dataset.type;
    el.setAttribute("aria-label", text); el.setAttribute("role", "text");
    return { el, text, k, shown: "" };
  });
  let pos = 0, F = WIDE, g, cw, ch, sx, sy;

  function measure() {
    F = small.matches ? TALL : WIDE;
    const c = clip.getBoundingClientRect(), b = gridbox.getBoundingClientRect();
    g = { x: b.left - c.left, y: b.top - c.top }; cw = c.width; ch = c.height;
    sx = b.width / F.W; sy = b.height / F.H;
  }
  const rect = (k, id) => { const r = F.S[k][id]; return r && { x: g.x + r[0] * sx, y: g.y + r[1] * sy, w: r[2] * sx, h: r[3] * sy }; };
  const off = (r, side) => side === "top" ? { ...r, y: -r.h - 6 } : side === "bottom" ? { ...r, y: ch + 6 } : r;
  const mix = (a, b, p) => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, w: a.w + (b.w - a.w) * p, h: a.h + (b.h - a.h) * p });

  /* pos is a number from 0 to 4. Whole numbers are the layouts; anything between is mid-move. */
  function draw(pos) {
    const k = Math.min(LAST, Math.max(1, Math.ceil(pos - 1e-6))), p = Math.min(1, Math.max(0, pos - (k - 1))), out = {}, mv = MOVES[k];
    if (typeof mv === "string") {
      const q = E.push(p), dx = mv === "left" ? cw : 0, dy = mv === "up" ? ch : 0;
      for (const id in F.S[k - 1]) { const r = rect(k - 1, id); out[id] = { ...r, x: r.x - dx * q, y: r.y - dy * q }; }
      for (const id in F.S[k]) { const r = rect(k, id); out[id] = { ...r, x: r.x + dx * (1 - q), y: r.y + dy * (1 - q) }; }
    } else {
      for (const [id, a, b, e, side] of mv) {
        const from = rect(k - 1, id) || off(rect(k, id), side), to = rect(k, id) || off(rect(k - 1, id), side);
        out[id] = mix(from, to, E[e]((p - a) / (b - a)));
      }
    }
    for (const id in tiles) {
      const r = out[id], t = tiles[id];
      if (!r || (p >= 1 && !F.S[k][id]) || r.w < 1 || r.h < 1 || r.x > cw || r.y > ch || r.x + r.w < 0 || r.y + r.h < 0) { t.style.visibility = "hidden"; continue; }
      t.style.visibility = "visible"; t.style.transform = `translate3d(${r.x}px,${r.y}px,0)`; t.style.width = r.w + "px"; t.style.height = r.h + "px";
    }
    for (const t of typed) {
      const [a, b] = TYPED[t.k], q = Math.min(1, Math.max(0, (pos - (t.k - 1) - a) / (b - a))), n = Math.round(q * t.text.length), mid = q > 0 && q < 1, key = n + (mid ? "c" : "");
      if (key !== t.shown) { t.shown = key; t.el.textContent = t.text.slice(0, n); if (mid) t.el.append(Object.assign(document.createElement("span"), { className: "caret" })); t.el.append(Object.assign(document.createElement("span"), { className: "rest", textContent: t.text.slice(n) })); }
    }
    flow(performance.now());
  }

  /* ---------- the moving rows ---------- */
  const from = $(".t-flow .from"), to = $(".t-flow .to"), cv = $(".t-flow canvas"), cx = cv.getContext("2d"), COL = [];
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bits = Array.from({ length: 64 }, (_, i) => ({ lane: i % 4, t: (i + rnd() * .6) / 64, y: rnd(), w: .6 + rnd() * .8, a: rnd() * 2 - 1 }));
  /* the left label is as loose as the rows above it; the right one sits still */
  const loose = [...from.textContent].map((c) => { if (c === " ") return c; const i = document.createElement("i"); i.textContent = c; return i; });
  from.replaceChildren(...loose); const letters = $$("i", from);
  function flow(now) {
    const w = tiles.flow.clientWidth, h = tiles.flow.clientHeight; if (tiles.flow.style.visibility !== "visible" || !w) return;
    const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h);
    const s = Math.min(1.5, Math.max(.62, h / 230)), top = 22 * s, area = Math.min(h - top * 2, from.offsetTop - top - 4), bw = Math.min(34 * s, (w + 80) / 16 * .72), bh = 9 * Math.min(2.4, s * Math.max(1, h / 420)), front = FRONT[Math.floor(pos)] + (FRONT[Math.ceil(pos)] - FRONT[Math.floor(pos)]) * E.io(pos % 1), time = still.matches ? .3 : now / 16000;
    from.classList.toggle("off", front < .2); to.classList.toggle("off", front > .8);
    letters.forEach((l, i) => { const p = i * 2.4 + (still.matches ? 0 : now / 1100); l.style.transform = `translateY(${(Math.sin(p) * .11).toFixed(3)}em) rotate(${(Math.sin(p * .8 + i) * 10).toFixed(2)}deg)`; });
    for (const b of bits) {
      const t = (b.t + time) % 1, x = t * (w + 80) - 40, q = E.io((t - front) / .26), laneY = top + area * (b.lane + .5) / 4, y = (top + b.y * area) * (1 - q) + laneY * q;
      cx.save(); cx.translate(x, y); cx.rotate(b.a * .7 * (1 - q)); cx.globalAlpha = .45 + .55 * q; cx.fillStyle = COL[b.lane];
      const ww = bw * (b.w * (1 - q) + q); cx.beginPath(); cx.roundRect(-ww / 2, -bh / 2, ww, bh, 3 * s); cx.fill(); cx.restore();
    }
  }

  /* ---------- scroll picks the layout, time plays the move ---------- */
  const dots = $(".dots"), names = ["Introduction", "By hand", "On its own", "Outside work"];
  names.forEach((n, i) => { const b = document.createElement("button"); b.setAttribute("aria-label", n); b.onclick = () => scrollTo({ top: hero.offsetTop + stops() * i / (LAST - 1), behavior: still.matches ? "auto" : "smooth" }); dots.append(b); });
  const stops = () => hero.offsetHeight - innerHeight;
  let target = 1, live = false, prev = 0, started = false, marked = 0;
  function aim() {
    target = 1 + Math.min(LAST - 1, Math.max(0, Math.round((scrollY - hero.offsetTop) / stops() * (LAST - 1))));
    if (target !== marked) { marked = target; $$("button", dots).forEach((b, i) => i === target - 1 ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")); }
    if (started && still.matches && pos !== target) { pos = target; draw(pos); }
    wake();
  }
  const near = () => scrollY < hero.offsetTop + hero.offsetHeight;
  function wake() { if (!live && started && !still.matches && near()) { live = true; prev = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    const gap = target - pos;
    if (gap) {
      const k = gap > 0 ? Math.floor(pos + 1e-6) + 1 : Math.ceil(pos - 1e-6), step = dt / SECS[Math.min(LAST, Math.max(1, k))] * Math.max(1, Math.abs(gap) * 1.15);
      const stop = gap > 0 ? Math.min(target, k) : Math.max(target, k - 1);
      pos = gap > 0 ? Math.min(stop, pos + step) : Math.max(stop, pos - step);
      draw(pos);
    } else flow(now);
    if (near() && !document.hidden) requestAnimationFrame(tick); else live = false;
  }
  addEventListener("scroll", aim, { passive: true });
  document.addEventListener("visibilitychange", wake);
  addEventListener("resize", () => { measure(); draw(pos); aim(); });

  const css = getComputedStyle(document.documentElement);
  [1, 2, 3, 4].forEach(i => COL.push(css.getPropertyValue("--f" + i).trim()));
  measure(); draw(0);
  const go = () => { if (started) return; started = true; measure(); aim(); if (still.matches || target > 1) { pos = target; draw(pos); } wake(); };
  Promise.all([document.fonts.ready, $("img", tiles.photo).decode().catch(() => {})]).then(go);
  setTimeout(go, 2000);

  /* ---------- matching diagram ---------- */
  const row = (x, y, w, cls = "") => `<g class="${cls}"><rect x="${x}" y="${y}" width="200" height="42" rx="12"/><rect class="b" x="${x + 16}" y="${y + 16}" width="${w}" height="10" rx="5"/><rect class="b" x="${x + 150}" y="${y + 16}" width="34" height="10" rx="5"/></g>`;
  const left = [92, 70, 104, 82, 60], order = [1, 0, 3, 2, -1]; let m = "";
  left.forEach((w, i) => { const y = 20 + i * 60; m += row(14, y, w, order[i] < 0 ? "odd" : ""); });
  [0, 1, 2, 3].forEach(i => { const from = order.indexOf(i); if (from >= 0) m += row(346, 20 + i * 60, left[from] || 70); });
  order.forEach((o, i) => { if (o >= 0) { const a = 41 + i * 60, b = 41 + o * 60; m += `<path pathLength="1" d="M220 ${a}C280 ${a} 280 ${b} 340 ${b}"/><circle cx="220" cy="${a}" r="4.5"/><circle cx="340" cy="${b}" r="4.5"/>`; } });
  m += `<text x="232" y="286">Issue identified</text>`;
  $("#match").innerHTML = m;
  /* ---------- below the opening: loose pieces settle into place as you scroll ---------- */
  const moves = [], vh = () => $(".stage").clientHeight, clamp = v => Math.min(1, Math.max(0, v));
  /* start and end: how far down the screen the anchor's top edge is, 1 = bottom edge, .5 = middle */
  const move = (el, paint, { at = el, start = 1, end = .66 } = {}) => el && moves.push({ el, paint, at, start, end, now: -1 });
  const ease = bez(.3, .25, .4, 1);
  const slide = (x, y, fade = 0, turn = 0) => (el, p) => {
    const q = 1 - ease(p);
    el.style.transform = q ? `translate3d(${(x * q).toFixed(2)}%,${(y * q).toFixed(1)}px,0) rotate(${(turn * q).toFixed(2)}deg)` : "";
    if (fade) el.style.opacity = q ? clamp(p * 2.2) : "";
  };
  const part = (p, i, n, len = .5) => clamp((p - (n > 1 ? i / (n - 1) : 0) * (1 - len)) / len);

  /* titles are typed, like the ones in the opening */
  $$(".open h2, .mid h3, .contact h2").forEach(el => {
    const text = el.textContent; let shown = -1;
    el.setAttribute("aria-label", text);
    move(el, (_, p) => {
      const n = Math.round(p * text.length); if (n === shown) return; shown = n;
      if (n === text.length) { el.textContent = text; return; }
      const span = (c, t = "") => Object.assign(document.createElement("span"), { className: c, textContent: t });
      el.replaceChildren(text.slice(0, n), ...(n ? [span("caret")] : []), span("rest", text.slice(n)));
    }, { start: .94, end: .58 });
  });
  $$(".open p, .mid p, .wrap > .sub").forEach(el => move(el, slide(0, 70, 1), { end: .7 }));
  /* dates and labels come from the left, details from the right */
  $$(".exp li, .rows a").forEach(el => { move(el.firstElementChild, slide(-45, 0, 1), { at: el, end: .6 }); move(el.lastElementChild, slide(24, 0, 1), { at: el, end: .6 }); });
  $$(".skills dt").forEach(el => { move(el, slide(-45, 0, 1), { end: .6 }); move(el.nextElementSibling, slide(24, 0, 1), { at: el, end: .6 }); });

  /* cards slide in from the sides and lock together, like the tiles in the opening */
  move($(".recon .scene"), slide(-34, 0), { end: .4 });
  move($(".recon .txt"), slide(34, 0), { end: .4 });
  $$(".demos article").forEach((el, i) => move(el, slide(i % 2 ? 46 : -46, 40), { end: .48 }));
  $$(".webapp figure").forEach((el, i) => move(el, slide(i ? (i % 2 ? -30 : 30) : 0, i ? 40 : 130), { end: .46 }));
  $$(".pair .feat").forEach((el, i) => move(el, slide(i ? 46 : -46, 40), { end: .48 }));

  /* matching: loose rows line up, the lines are drawn, the odd one is marked */
  const rows = $$("#match g"), lines = $$("#match path"), ends = $$("#match circle"), odd = $("#match text");
  move($(".recon .scene"), (_, p) => {
    rows.forEach((r, i) => {
      const q = 1 - E.io(clamp(p / .5 - i * .03));
      r.style.transform = q ? `translate(${Math.sin(i * 2.3) * 46 * q}px,${Math.cos(i * 1.7) * 58 * q}px) rotate(${Math.sin(i * 3.1) * 16 * q}deg)` : "";
    });
    lines.forEach((l, i) => {
      const q = E.io(part(clamp((p - .5) / .4), i, lines.length));
      l.style.strokeDashoffset = 1 - q; ends[i * 2].style.opacity = q > 0 ? 1 : 0; ends[i * 2 + 1].style.opacity = q > .95 ? 1 : 0;
    });
    odd.style.opacity = clamp((p - .9) / .1);
  }, { start: .85, end: .12 });

  /* the chat arrives message by message */
  const says = $$(".salma .chat p");
  move($(".salma .chat"), (_, p) => says.forEach((el, i) => {
    const q = E.out(part(p, i, says.length, .28));
    el.style.opacity = q < 1 ? q : ""; el.style.transform = q < 1 ? `translateY(${18 * (1 - q)}px) scale(${.94 + .06 * q})` : "";
  }), { start: .8, end: .3 });

  /* Kili walks in, then the results fill up */
  const kili = $(".kili .k"), found = $$(".kili .find > *");
  move($(".kili .scene"), (_, p) => {
    const w = clamp(p / .7), left = 1 - E.io(w), step = Math.sin(w * Math.PI * 4);
    kili.style.transform = left ? `translate(${left * 170}%,${-Math.abs(step) * 10}px) rotate(${step * 3 * left}deg)` : "";
    found.forEach((el, i) => { const q = E.out(part(clamp((p - .3) / .7), i, found.length)); el.style.transform = q < 1 ? `scaleX(${q})` : ""; el.style.opacity = q < .1 ? 0 : ""; });
  }, { start: .85, end: .25 });

  /* certificates start as a loose pile and end as a grid */
  $$(".certs > li").forEach((el, i) => move(el, slide(Math.sin(i * 2.4 + 1) * 38, 90 + Math.cos(i * 1.9) * 50, 0, Math.sin(i * 3.7 + 2) * 15), { end: .5 }));
  move($(".contact > div"), (el, p) => { const q = 1 - ease(p); el.style.clipPath = q ? `inset(0 ${q * 14}% round 20px)` : ""; el.style.transform = q ? `translateY(${q * 140}px)` : ""; }, { end: .5 });

  /* place in the page, ignoring any move in progress */
  const topOf = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
  function place() {
    const h = vh(), last = document.documentElement.scrollHeight - innerHeight;
    for (const m of moves) { const y = topOf(m.at); m.b = Math.min(y - h * m.end, last - 90); m.a = Math.min(y - h * m.start, m.b - h * .2); }
  }
  let rolling = false, before = 0;
  function settle(jump) {
    const now = performance.now(), pull = jump === true ? 1 : 1 - Math.exp(-Math.min(.05, (now - before) / 1000) * 11);
    before = now; let busy = false;
    for (const m of moves) {
      const goal = still.matches ? 1 : clamp((scrollY - m.a) / (m.b - m.a)); if (goal === m.now) continue;
      let v = m.now < 0 ? goal : m.now + (goal - m.now) * pull; if (Math.abs(goal - v) < .002) v = goal; else busy = true;
      m.now = v; m.paint(m.el, v);
    }
    if (busy) requestAnimationFrame(settle); else rolling = false;
  }
  const roll = () => { if (!rolling) { rolling = true; before = performance.now() - 16; requestAnimationFrame(settle); } };
  place(); settle(true);
  addEventListener("scroll", roll, { passive: true });
  still.addEventListener("change", roll);
  addEventListener("resize", () => { place(); roll(); });
  new ResizeObserver(() => { place(); roll(); }).observe($("main"));

  /* ---------- certificates ---------- */
  const box = $("#box"), pic = $("img", box);
  $$("[data-full]").forEach(b => b.onclick = () => { pic.src = b.dataset.full; pic.alt = "Certificate: " + b.dataset.t; box.showModal(); });
  box.onclick = e => { if (e.target === box || e.target.closest("button")) box.close(); };
})();
