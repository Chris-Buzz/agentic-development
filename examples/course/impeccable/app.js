(() => {
  "use strict";

  const THREADS = {
    saffron: "#f5b82e",
    pink: "#ef6a8a",
    white: "#f3f1ea",
    ink: "#1b2350",
    cobalt: "#2f4fd0",
  };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Python semantics: floor division and modulo take the sign of the divisor.
  const pyDiv = (a, b) => Math.floor(a / b);
  const pyMod = (a, b) => a - b * Math.floor(a / b);

  const EXPRESSIONS = {
    sum: (r, c) => r + c,
    diff: (r, c) => r - c,
    prod: (r, c) => r * c,
    blocks: (r, c) => pyDiv(r, 3) + pyDiv(c, 3),
    circle: (r, c) => r * r + c * c,
    col: (r, c) => c,
  };

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
    return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
  }

  /** Draw one square of cloth: the thread on top hides the one underneath. */
  function drawCell(ctx, x, y, s, top, under, weftOnTop) {
    const pad = s * 0.17;
    ctx.fillStyle = shade(under, -0.22);
    ctx.fillRect(x, y, s, s);
    if (weftOnTop) {
      // the under (warp) thread peeks out above and below
      ctx.fillStyle = shade(under, -0.08);
      ctx.fillRect(x + pad, y, s - pad * 2, s);
      ctx.fillStyle = top;
      roundRect(ctx, x + 0.4, y + pad, s - 0.8, s - pad * 2, s * 0.28);
      ctx.fillStyle = shade(top, 0.14);
      ctx.fillRect(x + s * 0.18, y + pad + s * 0.08, s * 0.64, Math.max(1, s * 0.09));
    } else {
      ctx.fillStyle = shade(under, -0.08);
      ctx.fillRect(x, y + pad, s, s - pad * 2);
      ctx.fillStyle = top;
      roundRect(ctx, x + pad, y + 0.4, s - pad * 2, s - 0.8, s * 0.28);
      ctx.fillStyle = shade(top, 0.14);
      ctx.fillRect(x + pad + s * 0.08, y + s * 0.18, Math.max(1, s * 0.09), s * 0.64);
    }
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.fill();
  }

  /**
   * A loom bound to one canvas. weave(rule) re-weaves row by row, like a shuttle passing.
   * rule(row, col) -> true when colour A sits on top.
   */
  function createLoom(canvas, { cell = 14, animate = true } = {}) {
    const ctx = canvas.getContext("2d");
    let rule = null, colorA = THREADS.saffron, colorB = THREADS.pink;
    let rows = 0, cols = 0, size = cell, raf = 0;

    function fit() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return false;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = w < 520 ? Math.max(9, cell - 4) : cell;
      cols = Math.ceil(w / size);
      rows = Math.ceil(h / size);
      return true;
    }

    function drawRow(r) {
      for (let c = 0; c < cols; c++) {
        const onTop = !!rule(r, c, rows);
        drawCell(ctx, c * size, r * size, size, onTop ? colorA : colorB, onTop ? colorB : colorA, onTop);
      }
    }

    function weave(nextRule, a, b, { instant = false } = {}) {
      rule = nextRule; colorA = a; colorB = b;
      cancelAnimationFrame(raf);
      if (!fit()) return;
      if (instant || !animate || reduceMotion.matches) {
        for (let r = 0; r < rows; r++) drawRow(r);
        return;
      }
      const duration = 520, start = performance.now();
      let done = 0;
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const target = Math.ceil(eased * rows);
        for (; done < target; done++) drawRow(done);
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }

    return { weave, redraw: () => rule && weave(rule, colorA, colorB, { instant: true }) };
  }

  /* ---------- Hero: the pattern card drives the cloth ---------- */
  const cloth = document.getElementById("cloth");
  const exprEl = document.getElementById("expr");
  const modEl = document.getElementById("mod");
  const widthEl = document.getElementById("width");
  const colorAEl = document.getElementById("colorA");
  const colorBEl = document.getElementById("colorB");
  const errorEl = document.getElementById("card-error");
  const heroLoom = createLoom(cloth, { cell: 16 });

  function readInt(el) {
    const raw = el.value.trim();
    if (!/^-?\d+$/.test(raw)) return null;
    return parseInt(raw, 10);
  }

  function describe(exprText, n, w) {
    return `Woven cloth: squares where (${exprText}) % ${n} < ${w} show ${colorAEl.value} thread on top; the rest show ${colorBEl.value}.`;
  }

  function update({ instant = false } = {}) {
    const n = readInt(modEl), w = readInt(widthEl);
    [modEl, widthEl].forEach((el) => el.classList.remove("is-error"));
    if (n === null || w === null) {
      if (n === null) modEl.classList.add("is-error");
      if (w === null) widthEl.classList.add("is-error");
      errorEl.textContent = "SyntaxError: invalid syntax. Type a whole number here.";
      if (instant) heroLoom.redraw();
      return;
    }
    if (n === 0) {
      modEl.classList.add("is-error");
      errorEl.textContent = "ZeroDivisionError: integer modulo by zero. Python can't divide by 0, so try 1 or more.";
      if (instant) heroLoom.redraw();
      return;
    }
    errorEl.textContent = "";
    const f = EXPRESSIONS[exprEl.value];
    const rule = (r, c) => pyMod(f(r, c), n) < w;
    heroLoom.weave(rule, THREADS[colorAEl.value], THREADS[colorBEl.value], { instant });
    cloth.setAttribute("aria-label", describe(exprEl.options[exprEl.selectedIndex].text, n, w));
  }

  [exprEl, colorAEl, colorBEl].forEach((el) => el.addEventListener("change", () => update()));
  [modEl, widthEl].forEach((el) => el.addEventListener("input", () => update()));

  /* ---------- Schedule: each week's swatch is woven by that week's program ---------- */
  // SAMPLE syllabus content.
  const WEEKS = [
    { topic: "Hello, Python", code: 'print("hello")', make: "A name badge printed in text art", a: "white", b: "cobalt", rule: (r, c) => pyMod(c, 8) < 1 || pyMod(r, 4) < 1 },
    { topic: "Repeating yourself", code: "for i in range(10):", make: "Striped cloth from a single loop", a: "pink", b: "cobalt", rule: (r, c) => pyMod(c, 4) < 2 },
    { topic: "Making decisions", code: "if … else …", make: "A checkerboard that changes with one number", a: "white", b: "ink", rule: (r, c) => pyMod(pyDiv(r, 2) + pyDiv(c, 2), 2) < 1 },
    { topic: "Functions", code: "def weave(row, col):", make: "Your own library of reusable patterns", a: "pink", b: "white", rule: (r, c) => pyMod(r + c, 6) < 3 },
    { topic: "Lists", code: "colors = [ … ]", make: "A palette picker that cycles through colours", a: "cobalt", b: "pink", rule: (r, c) => pyMod(pyDiv(c, 3), 3) === 0 },
    { topic: "Strings and text", code: "word.upper()", make: "A word counter for any book you choose", a: "ink", b: "white", rule: (r, c) => pyMod(r * c, 5) < 2 },
    { topic: "Reading errors", code: "Traceback (most recent…", make: "Five broken programs, fixed by you", a: "pink", b: "ink", rule: (r, c) => (c === 9 ? r > 6 : pyMod(r - c, 4) < 2) },
    { topic: "Dictionaries", code: '{"key": value}', make: "A flash-card quiz game", a: "white", b: "pink", rule: (r, c) => pyMod(r * r + c * c, 7) < 3 },
    { topic: "Files and data", code: 'open("data.csv")', make: "A bar chart from real weather data", a: "cobalt", b: "white", rule: (r, c, n) => r >= n - Math.ceil(n * [3, 5, 4, 7, 6, 8, 5, 9, 7, 6][pyDiv(c, 3) % 10] / 10) && pyMod(c, 3) < 2 },
    { topic: "Graphics and events", code: "on_key_press(…)", make: "A small game you can play with the arrow keys", a: "ink", b: "pink", rule: (r, c) => Math.abs(pyMod(c, 12) - 6) + Math.abs(pyMod(r, 12) - 6) < 4 },
  ];
  const PROJECT = { topic: "Final project", code: "your idea", make: "Anything you want, built over two weeks with a TA as your guide", a: "saffron", b: "pink", rule: (r, c) => pyMod(r + c, 6) < 3 !== pyMod(r - c, 6) < 3 };

  const list = document.getElementById("weeks");
  const swatchLooms = [];
  function weekItem(w, label, isProject) {
    const li = document.createElement("li");
    li.className = "week" + (isProject ? " week--project" : "");
    li.innerHTML = `
      <canvas class="week__swatch" aria-hidden="true"></canvas>
      <div class="week__num"><span>${isProject ? "Weeks" : "Week"}</span> ${label}</div>
      <div class="week__topic">${w.topic}<code></code></div>
      <p class="week__make"><strong>You'll make:</strong> ${w.make}</p>`;
    li.querySelector("code").textContent = w.code;
    list.appendChild(li);
    const loom = createLoom(li.querySelector("canvas"), { cell: 9, animate: false });
    swatchLooms.push(() => loom.weave(w.rule, THREADS[w.a], THREADS[w.b], { instant: true }));
  }
  WEEKS.forEach((w, i) => weekItem(w, String(i + 1).padStart(2, "0"), false));
  weekItem(PROJECT, "11–12", true);

  /* ---------- Closing cloth ---------- */
  const closeLoom = createLoom(document.getElementById("cloth-close"), { cell: 18, animate: false });
  const drawClose = () => closeLoom.weave((r, c) => pyMod(r * r + c * c, 9) < 4, THREADS.saffron, THREADS.cobalt, { instant: true });

  function drawAll(instant) {
    update({ instant });
    swatchLooms.forEach((fn) => fn());
    drawClose();
  }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => drawAll(true), 120);
  });

  drawAll(false);
  // Web fonts can shift layout; redraw only what changed size so the opening weave isn't cut short.
  const heroSize = () => `${cloth.clientWidth}x${cloth.clientHeight}`;
  const initialHero = heroSize();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      swatchLooms.forEach((fn) => fn());
      drawClose();
      if (heroSize() !== initialHero) update({ instant: true });
    });
  }
})();
