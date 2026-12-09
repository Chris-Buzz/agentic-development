(() => {
  "use strict";

  const SVG = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(name, attrs = {}, parent) {
    const node = document.createElementNS(SVG, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }

  /* ───────────────────────────────────────────
     1. The network map
     ─────────────────────────────────────────── */
  const COLORS = { systems: "#E4402B", compilers: "#1F5FD6", data: "#0A8A5A", web: "#F2A900" };

  // Order matters: later lines are drawn on top.
  const LINES = [
    { id: "data",      pts: [[80, 540], [400, 540], [600, 340], [1060, 340]] },
    { id: "web",       pts: [[80, 180], [120, 180], [400, 460], [900, 460], [940, 420], [1060, 420]] },
    { id: "compilers", pts: [[240, 180], [320, 260], [1060, 260]] },
    { id: "systems",   pts: [[80, 100], [720, 100], [800, 180], [1060, 180]] },
  ];

  // Course stops are ticks; projects are named stations; interchanges are capsules.
  // side: which side of the line the tick and label sit on.
  const STOPS = [
    { line: "systems",   x: 400, y: 100, name: "Computer Systems",      side: "up" },
    { line: "systems",   x: 560, y: 100, name: "tidepool",               project: "tidepool", side: "up" },
    { line: "systems",   x: 680, y: 100, name: "Operating Systems",     side: "up" },
    { line: "systems",   x: 880, y: 180, name: "Distributed Systems",   side: "up" },
    { line: "compilers", x: 450, y: 260, name: "Programming Languages", side: "down" },
    { line: "compilers", x: 620, y: 260, name: "Kettle",                 project: "kettle", side: "down" },
    { line: "compilers", x: 780, y: 260, name: "Compilers",             side: "down" },
    { line: "data",      x: 240, y: 540, name: "Probability & Statistics", side: "down" },
    { line: "data",      x: 340, y: 540, name: "Bunching",               project: "bunching", side: "up" },
    { line: "data",      x: 840, y: 340, name: "Databases",             side: "down" },
    { line: "web",       x: 560, y: 460, name: "Web Programming",       side: "down" },
    { line: "web",       x: 700, y: 460, name: "Shelf Life",             project: "shelf-life", side: "down" },
    { line: "web",       x: 840, y: 460, name: "HCI", side: "down" },
  ];

  const INTERCHANGES = [
    { x: 80,  y1: 100, y2: 180, lines: "systems web",       name: "Intro to CS", lx: 80, ly: 68, anchor: "middle" },
    { x: 240, y1: 100, y2: 180, lines: "systems compilers", name: "Data Structures",      lx: 240, ly: 68, anchor: "middle" },
  ];

  function drawMap(host) {
    const svg = el("svg", {
      viewBox: "0 0 1160 600",
      role: "group",
      "aria-labelledby": "map-title map-desc",
    });
    el("title", { id: "map-title" }, svg).textContent = "Noor’s computer science network";
    el("desc", { id: "map-desc" }, svg).textContent =
      "Four lines (Systems, Compilers, Data and Web) run through courses and four projects, tidepool, Kettle, Bunching and Shelf Life, and all end at one station: a Summer 2027 internship. The legend below lists every stop.";

    const gLines = el("g", { class: "lines" }, svg);
    LINES.forEach((ln, i) => {
      const g = el("g", { class: "line", "data-line": ln.id, style: `--i:${i}` }, gLines);
      const d = ln.pts.map((p, j) => (j ? "L" : "M") + p[0] + " " + p[1]).join(" ");
      el("path", { d, stroke: COLORS[ln.id], pathLength: 1 }, g);
    });

    // Discrete Math: the terminal stop that starts the Data line
    const startTick = { line: "data", x: 80, y: 540, name: "Discrete Math", side: "up" };

    const gStations = el("g", { class: "stations" }, svg);
    const gLabels = el("g", { class: "labels" }, svg);

    [startTick, ...STOPS].forEach((s) => {
      const dir = s.side === "up" ? -1 : 1;
      if (s.project) {
        const a = el("a", { href: "#" + s.project, "data-line": s.line }, gStations);
        el("title", {}, a).textContent = s.name + " — project on the " + cap(s.line) + " line";
        el("circle", { class: "hit", cx: s.x, cy: s.y, r: 26 }, a);
        el("circle", { class: "station", cx: s.x, cy: s.y, r: 12, "data-line": s.line }, a);
        const t = el("text", {
          class: "label label--project", x: s.x, y: s.y + dir * 30 + (dir > 0 ? 8 : 0),
          "text-anchor": "middle", "data-line": s.line,
        }, a);
        t.textContent = s.name;
        a.addEventListener("mouseenter", () => setFocus(s.line));
        a.addEventListener("mouseleave", () => setFocus(""));
        a.addEventListener("focus", () => setFocus(s.line));
        a.addEventListener("blur", () => setFocus(""));
      } else {
        el("line", {
          class: "tick", x1: s.x, y1: s.y, x2: s.x, y2: s.y + dir * 15,
          stroke: COLORS[s.line], "data-line": s.line,
        }, gStations);
        const t = el("text", {
          class: "label", x: s.x, y: s.y + dir * 28 + (dir > 0 ? 8 : 0),
          "text-anchor": "middle", "data-line": s.line,
        }, gLabels);
        t.textContent = s.name;
      }
    });

    INTERCHANGES.forEach((c) => {
      el("rect", {
        class: "interchange", x: c.x - 15, y: c.y1 - 15, width: 30, height: c.y2 - c.y1 + 30, rx: 15,
      }, gStations);
      const t = el("text", {
        class: "label label--interchange", x: c.lx, y: c.ly, "text-anchor": c.anchor, "data-line": c.lines,
      }, gLabels);
      t.textContent = c.name;
    });

    // Terminus: every line ends here, and it carries the primary action.
    const gT = el("g", { class: "terminus-g" }, svg);
    el("rect", { class: "interchange", x: 1045, y: 165, width: 30, height: 270, rx: 15 }, gT);
    const l1 = el("text", { class: "term-label label", x: 1060, y: 126, "text-anchor": "middle", "data-line": "all" }, gT);
    l1.textContent = "Summer 2027";
    const l2 = el("text", { class: "term-label label", x: 1060, y: 149, "text-anchor": "middle", "data-line": "all" }, gT);
    l2.textContent = "internship";
    const btn = el("a", { class: "term-btn", href: "mailto:noor.halvorsen@example.com" }, gT);
    el("title", {}, btn).textContent = "Email Noor about a Summer 2027 internship";
    el("rect", { x: 995, y: 458, width: 130, height: 44, rx: 4 }, btn);
    const bt = el("text", { x: 1060, y: 486, "text-anchor": "middle" }, btn);
    bt.textContent = "Email Noor";

    host.appendChild(svg);

    if (!reduceMotion) {
      host.classList.add("is-drawing");
      // leave the drawn state as the resting state once the moment is over
      setTimeout(() => host.classList.remove("is-drawing"), 3000);
    }
  }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  const map = document.getElementById("map");
  const legend = document.querySelector(".legend");
  let pinned = "";

  function setFocus(line) {
    const value = line || pinned;
    if (map) {
      map.dataset.focus = value;
      // paint the isolated line above the others so crossings never hide it
      const g = value && !map.classList.contains("is-drawing") &&
        map.querySelector(`.lines .line[data-line="${value}"]`);
      if (g) g.parentNode.appendChild(g);
    }
    if (legend) {
      legend.classList.toggle("has-focus", Boolean(value));
      legend.querySelectorAll(".legend__line").forEach((li) => {
        li.classList.toggle("is-focus", li.dataset.line === value);
      });
    }
  }

  if (map) drawMap(map);

  if (legend) {
    legend.querySelectorAll(".legend__btn").forEach((b) => {
      const line = b.dataset.line;
      b.addEventListener("mouseenter", () => setFocus(line));
      b.addEventListener("mouseleave", () => setFocus(""));
      b.addEventListener("focus", () => setFocus(line));
      b.addEventListener("blur", () => setFocus(""));
      b.addEventListener("click", () => {
        pinned = pinned === line ? "" : line;
        legend.querySelectorAll(".legend__btn").forEach((o) =>
          o.setAttribute("aria-pressed", String(o.dataset.line === pinned)));
        setFocus(pinned);
      });
    });
  }

  /* ───────────────────────────────────────────
     2. Raft election demo (simplified)
     ─────────────────────────────────────────── */
  function raftDemo(root) {
    const svg = root.querySelector(".raft__svg");
    const gLinks = svg.querySelector(".raft__links");
    const gPulses = svg.querySelector(".raft__pulses");
    const gNodes = svg.querySelector(".raft__nodes");
    const status = root.querySelector("#raft-status");
    const button = root.querySelector("#raft-kill");

    const cx = 180, cy = 150, R = 105;
    const nodes = Array.from({ length: 5 }, (_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      return { id: "S" + (i + 1), x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), state: "follower", timeout: [0, 1500, 2300, 1900, 2700][i] };
    });

    const links = [];
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
      links.push({ i, j, node: el("line", { class: "link", x1: nodes[i].x, y1: nodes[i].y, x2: nodes[j].x, y2: nodes[j].y }, gLinks) });
    }

    nodes.forEach((n) => {
      n.g = el("g", { class: "node" }, gNodes);
      el("circle", { cx: n.x, cy: n.y, r: 30 }, n.g);
      const t = el("text", { class: "name", x: n.x, y: n.y + 6 }, n.g); t.textContent = n.id;
      n.role = el("text", { class: "role", x: n.x, y: n.y + (n.y > cy ? 50 : -40) }, n.g);
    });

    let term = 1, leader = 0, down = -1, timer = null, beat = null;
    let visible = !("IntersectionObserver" in window);

    function render() {
      nodes.forEach((n, i) => {
        n.g.setAttribute("class", "node is-" + n.state);
        n.role.textContent = n.state === "down" ? "stopped" : n.state;
      });
      links.forEach((l) => l.node.classList.toggle("is-live", leader >= 0 && (l.i === leader || l.j === leader) && l.i !== down && l.j !== down));
    }

    function heartbeat() {
      if (leader < 0 || reduceMotion) return;
      const from = nodes[leader];
      nodes.forEach((to, i) => {
        if (i === leader || i === down) return;
        const dot = el("circle", { class: "pulse", r: 5, cx: from.x, cy: from.y }, gPulses);
        const anim = dot.animate(
          [{ transform: "translate(0,0)" }, { transform: `translate(${to.x - from.x}px, ${to.y - from.y}px)` }],
          { duration: 650, easing: "cubic-bezier(.3,0,.2,1)" }
        );
        anim.onfinish = () => dot.remove();
      });
    }

    function startHeartbeats() {
      clearInterval(beat);
      heartbeat();
      beat = setInterval(heartbeat, 1100);
    }

    function stopLeader() {
      if (leader < 0) return;
      down = leader;
      nodes[down].state = "down";
      leader = -1;
      clearInterval(beat);
      gPulses.textContent = "";
      button.disabled = true;
      status.textContent = `Term ${term} · ${nodes[down].id} stopped. No heartbeats; waiting for a timeout…`;
      render();

      // the follower with the shortest election timeout runs first
      const cand = nodes.map((n, i) => i).filter((i) => i !== down)
        .sort((a, b) => nodes[a].timeout - nodes[b].timeout)[0];
      const wait = reduceMotion ? 300 : 1400;

      timer = setTimeout(() => {
        term += 1;
        nodes[cand].state = "candidate";
        status.textContent = `Term ${term} · ${nodes[cand].id} timed out first and asks for votes`;
        render();
        timer = setTimeout(() => {
          nodes[cand].state = "leader";
          leader = cand;
          status.textContent = `Term ${term} · ${nodes[cand].id} won 4 of 5 votes and is leader`;
          button.textContent = `Restart ${nodes[down].id}`;
          button.disabled = false;
          render();
          if (visible) startHeartbeats();
          // rotate timeouts so the next election picks someone else
          nodes[cand].timeout = 0;
          nodes.forEach((n, i) => { if (i !== cand && n.timeout === 0) n.timeout = 3100; });
        }, wait);
      }, wait);
    }

    function restart() {
      const n = nodes[down];
      n.state = "follower";
      status.textContent = `Term ${term} · ${n.id} rejoins as a follower of ${nodes[leader].id}`;
      down = -1;
      button.textContent = "Stop the leader";
      render();
    }

    button.addEventListener("click", () => {
      if (down >= 0 && leader >= 0) restart();
      else stopLeader();
    });

    nodes[0].state = "leader";
    render();

    // only send heartbeats while the figure is on screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          visible = e.isIntersecting;
          if (visible && leader >= 0) startHeartbeats();
          else clearInterval(beat);
        });
      }).observe(root);
    } else {
      startHeartbeats();
    }
  }

  const raft = document.getElementById("raft");
  if (raft) raftDemo(raft);

  /* ───────────────────────────────────────────
     3. Bus bunching time–distance chart (synthetic)
     ─────────────────────────────────────────── */
  function marey(host) {
    const STOPS_ = ["Depot", "Main & 1st", "Library", "Hospital", "Union", "Elm St", "Mill Rd", "Park & Ride"];
    const W = 640, H = 360, L = 92, Rr = 16, T = 34, B = 34;
    const minutes = 95; // 7:00 to 8:35
    const xs = (m) => L + (m / minutes) * (W - L - Rr);
    const ys = (s) => T + (s / (STOPS_.length - 1)) * (H - T - B);

    // Simulation: dwell grows with the gap ahead, which is what makes bunching self-reinforcing.
    const buses = [];
    const RUN = 3.2, BASE = 0.6, K = 0.18;
    for (let b = 0; b < 6; b++) {
      const dep = b * 10 + (b === 1 ? 4 : 0);
      const arr = [dep], leave = [dep];
      for (let s = 1; s < STOPS_.length; s++) {
        const a = leave[s - 1] + RUN;
        const prevLeave = b > 0 ? buses[b - 1].leave[s] : a - 10;
        const gap = Math.max(0, a - prevLeave);
        let dwell = BASE + K * gap;
        let l = a + dwell;
        if (b > 0) l = Math.max(l, prevLeave + 0.4); // cannot overtake: it queues behind
        arr.push(a); leave.push(l);
      }
      buses.push({ arr, leave });
    }

    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-labelledby": "marey-title" });
    el("title", { id: "marey-title" }, svg).textContent =
      "Time–distance chart of six buses on Route 6 (synthetic). The second bus leaves late, slows down as it picks up more riders, and the third bus catches it by the Hospital stop.";

    for (let m = 0; m <= minutes; m += 15) {
      el("line", { class: m % 60 === 0 ? "grid grid--hour" : "grid", x1: xs(m), x2: xs(m), y1: T, y2: H - B }, svg);
      const t = el("text", { class: "axis-label", x: xs(m), y: H - B + 20, "text-anchor": "middle" }, svg);
      const hh = 7 + Math.floor(m / 60), mm = m % 60;
      t.textContent = `${hh}:${String(mm).padStart(2, "0")}`;
    }
    STOPS_.forEach((name, s) => {
      el("line", { class: "grid", x1: L, x2: W - Rr, y1: ys(s), y2: ys(s) }, svg);
      const t = el("text", { class: "axis-label axis-label--stop", x: L - 10, y: ys(s) + 4, "text-anchor": "end" }, svg);
      t.textContent = name;
    });

    buses.forEach((bus, b) => {
      const pts = [];
      for (let s = 0; s < STOPS_.length; s++) {
        pts.push([xs(bus.arr[s]), ys(s)], [xs(bus.leave[s]), ys(s)]);
      }
      el("polyline", {
        class: "bus" + (b === 1 || b === 2 ? " is-key" : ""),
        points: pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "),
      }, svg);
      const lab = el("text", { class: "bus-label", x: xs(bus.arr[0]), y: T - 10, "text-anchor": "middle" }, svg);
      lab.textContent = String(b + 1);
    });
    const busWord = el("text", { class: "bus-label", x: L - 10, y: T - 10, "text-anchor": "end" }, svg);
    busWord.textContent = "Bus";

    // Where do buses 2 and 3 first run together?
    let meet = -1;
    for (let s = 1; s < STOPS_.length; s++) {
      if (buses[2].arr[s] - buses[1].leave[s] < 1.2) { meet = s; break; }
    }
    if (meet > 0) {
      const mx = xs(buses[2].arr[meet]), my = ys(meet);
      el("circle", { class: "meet", cx: mx, cy: my, r: 13 }, svg);
      // the label sits in the empty upper-right of the chart, with a leader line
      const lx = xs(64), ly = ys(1) + 4;
      el("line", { class: "meet", x1: mx + 12, y1: my - 6, x2: lx - 8, y2: ly - 4 }, svg);
      const t = el("text", { class: "meet-label", x: lx, y: ly }, svg);
      t.textContent = "Buses 2 and 3 together";
    }

    host.appendChild(svg);
  }

  const mareyHost = document.getElementById("marey");
  if (mareyHost) marey(mareyHost);
})();
