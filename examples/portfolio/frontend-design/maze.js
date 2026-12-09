// Hero maze: generate with a randomized depth-first search, then solve it
// with breadth-first search from the top-left entrance to the bottom-right exit.
(() => {
  const canvas = document.getElementById("maze");
  const button = canvas.closest("button");
  const stats = document.getElementById("maze-stats");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(name).trim();
  const INK = color("--ink");
  const VISITED = color("--visited");
  const FRONTIER = color("--frontier");

  const N = 1, E = 2, S = 4, W = 8;
  const DIRS = [
    { bit: N, dx: 0, dy: -1, opp: S },
    { bit: E, dx: 1, dy: 0, opp: W },
    { bit: S, dx: 0, dy: 1, opp: N },
    { bit: W, dx: -1, dy: 0, opp: E },
  ];

  let cols, rows, cell, offX, offY, width, height;
  let open;      // Uint8Array of open-wall bits per cell
  let state;     // 0 unseen, 1 frontier, 2 visited
  let parent;    // Int32Array of BFS parents
  let path = []; // indices from start to goal
  let pathProgress = 0;
  let frame = 0;

  function size() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cell = width < 640 ? 14 : 18;
    cols = Math.max(4, Math.floor((width - 2) / cell));
    rows = Math.max(4, Math.floor((height - 2) / cell));
    offX = 1; // keep the maze flush with the name's left edge
    offY = Math.floor((height - rows * cell) / 2);
  }

  function generate() {
    const total = cols * rows;
    open = new Uint8Array(total);
    const seen = new Uint8Array(total);
    const stack = [0];
    seen[0] = 1;
    while (stack.length) {
      const i = stack[stack.length - 1];
      const x = i % cols, y = (i / cols) | 0;
      const options = DIRS.filter(d => {
        const nx = x + d.dx, ny = y + d.dy;
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx];
      });
      if (!options.length) { stack.pop(); continue; }
      const d = options[(Math.random() * options.length) | 0];
      const j = (y + d.dy) * cols + (x + d.dx);
      open[i] |= d.bit;
      open[j] |= d.opp;
      seen[j] = 1;
      stack.push(j);
    }
    open[0] |= W;           // entrance
    open[total - 1] |= E;   // exit
  }

  function* bfs() {
    const total = cols * rows;
    state = new Uint8Array(total);
    parent = new Int32Array(total).fill(-1);
    const queue = new Int32Array(total);
    let head = 0, tail = 0;
    queue[tail++] = 0;
    state[0] = 1;
    let visited = 0;
    while (head < tail) {
      const i = queue[head++];
      state[i] = 2;
      visited++;
      if (i === total - 1) break;
      const x = i % cols, y = (i / cols) | 0;
      for (const d of DIRS) {
        if (!(open[i] & d.bit)) continue;
        const nx = x + d.dx, ny = y + d.dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const j = ny * cols + nx;
        if (state[j]) continue;
        state[j] = 1;
        parent[j] = i;
        queue[tail++] = j;
      }
      yield;
    }
    path = [];
    for (let i = total - 1; i !== -1; i = parent[i]) path.push(i);
    path.reverse();
    return visited;
  }

  function center(i) {
    return [offX + (i % cols) * cell + cell / 2, offY + ((i / cols) | 0) * cell + cell / 2];
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < state.length; i++) {
      if (!state[i]) continue;
      ctx.fillStyle = state[i] === 1 ? FRONTIER : VISITED;
      ctx.fillRect(offX + (i % cols) * cell, offY + ((i / cols) | 0) * cell, cell, cell);
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineCap = "square";
    ctx.beginPath();
    for (let i = 0; i < open.length; i++) {
      const x = offX + (i % cols) * cell, y = offY + ((i / cols) | 0) * cell;
      if (!(open[i] & N)) { ctx.moveTo(x, y); ctx.lineTo(x + cell, y); }
      if (!(open[i] & W)) { ctx.moveTo(x, y); ctx.lineTo(x, y + cell); }
      if ((i / cols | 0) === rows - 1 && !(open[i] & S)) { ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y + cell); }
      if (i % cols === cols - 1 && !(open[i] & E)) { ctx.moveTo(x + cell, y); ctx.lineTo(x + cell, y + cell); }
    }
    ctx.stroke();

    const shown = Math.floor(path.length * pathProgress);
    if (shown > 1) {
      ctx.lineWidth = Math.max(3, cell * 0.32);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      const [sx, sy] = center(path[0]);
      ctx.moveTo(sx - cell / 2, sy);
      for (let k = 0; k < shown; k++) ctx.lineTo(...center(path[k]));
      if (shown === path.length) {
        const [ex, ey] = center(path[path.length - 1]);
        ctx.lineTo(ex + cell / 2, ey);
      }
      ctx.stroke();
    }
  }

  function report(visited) {
    const total = cols * rows;
    stats.textContent =
      `Visited ${visited.toLocaleString()} of ${total.toLocaleString()} cells. ` +
      `Shortest path: ${(path.length - 1).toLocaleString()} steps.`;
  }

  function run() {
    cancelAnimationFrame(frame);
    size();
    generate();
    path = [];
    pathProgress = 0;
    stats.textContent = "";

    const search = bfs();
    if (reduceMotion.matches) {
      let r;
      do { r = search.next(); } while (!r.done);
      pathProgress = 1;
      draw();
      report(r.value);
      return;
    }

    const perFrame = Math.max(1, Math.ceil((cols * rows) / 150)); // about 2.5s
    let visited = 0;
    const searchStep = () => {
      for (let k = 0; k < perFrame; k++) {
        const r = search.next();
        if (r.done) { visited = r.value; draw(); return traceStep(performance.now()); }
      }
      draw();
      frame = requestAnimationFrame(searchStep);
    };
    const traceStep = (start) => {
      const tick = (now) => {
        pathProgress = Math.min(1, (now - start) / 700);
        draw();
        if (pathProgress < 1) frame = requestAnimationFrame(tick);
        else report(visited);
      };
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(searchStep);
  }

  button.addEventListener("click", run);

  let lastWidth = 0, resizeTimer;
  new ResizeObserver(([entry]) => {
    const w = Math.round(entry.contentRect.width);
    if (w === lastWidth) return;
    lastWidth = w;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(run, lastWidth ? 200 : 0);
  }).observe(canvas);
})();
