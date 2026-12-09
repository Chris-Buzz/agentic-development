/*
  Office Hours menu: progressive enhancement.
  The menu itself lives in index.html, which is the single source of truth.
  This script reads the page and adds bubble filling, the score box, filters,
  the open-now status and today's hours. Without it the page is still a complete,
  readable menu.
*/
(() => {
  const STORE_KEY = "officehours-sheet";
  const $ = (id) => document.getElementById(id);
  const money = (n) => "$" + n.toFixed(2);

  /* ---------- Read the menu from the page ---------- */

  const rows = [...document.querySelectorAll(".row[data-id]")];
  const items = {}; // id -> { name, number, row, sizes: [{ size, price, el }] }

  rows.forEach((row) => {
    const bubbles = [...row.querySelectorAll(".bubble")];
    items[row.dataset.id] = {
      name: row.querySelector(".row__name").textContent.trim(),
      number: Number(row.querySelector(".row__num").textContent),
      row,
      sizes: bubbles.map((el) => ({ size: el.dataset.size || "", price: parseFloat(el.dataset.price), el })),
    };
    bubbles.forEach((el, i) => {
      el.dataset.item = row.dataset.id;
      el.dataset.index = String(i);
      el.setAttribute("aria-pressed", "false");
      el.removeAttribute("tabindex"); // bubbles are inert in the static page; now they work
    });
  });

  /* ---------- State ---------- */

  const state = { picks: {}, filters: new Set(), name: "" };

  // Picks are saved as "size|price" so an edited menu can't remap a saved pick to a different size.
  const sig = (s) => `${s.size}|${s.price.toFixed(2)}`;

  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {};
    if (saved.picks && typeof saved.picks === "object") {
      Object.entries(saved.picks).forEach(([id, value]) => {
        // Keep only picks that still match an item, size and price on the page.
        const i = items[id] ? items[id].sizes.findIndex((s) => sig(s) === value) : -1;
        if (i >= 0) state.picks[id] = i;
      });
    }
    if (typeof saved.name === "string") state.name = saved.name;
  } catch (_) { /* a broken save just means a clean sheet */ }

  const save = () => {
    const picks = {};
    Object.entries(state.picks).forEach(([id, i]) => { picks[id] = sig(items[id].sizes[i]); });
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ picks, name: state.name })); }
    catch (_) { /* private mode: the sheet still works, it just won't persist */ }
  };

  let announceTimer;
  const announce = (msg) => {
    const el = $("announce");
    clearTimeout(announceTimer);
    el.textContent = "";
    announceTimer = setTimeout(() => { el.textContent = msg; }, 60);
  };

  /* ---------- Rendering ---------- */

  function syncBubbles() {
    Object.entries(items).forEach(([id, item]) => {
      item.sizes.forEach((s, i) => s.el.setAttribute("aria-pressed", String(state.picks[id] === i)));
    });
  }

  function renderScore(changed) {
    const ids = Object.keys(state.picks).sort((a, b) => items[a].number - items[b].number);
    let total = 0;
    $("score-list").innerHTML = ids.map((id) => {
      const item = items[id];
      const { size, price } = item.sizes[state.picks[id]];
      total += price;
      return `
        <li class="score__line">
          <span class="score__num">${item.number}</span>
          <span class="score__item">${item.name}${size ? ` <span class="score__size">${size}</span>` : ""}</span>
          <span class="score__price">${money(price)}</span>
          <button class="score__remove" type="button" data-item="${id}" aria-label="Remove ${item.name}">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </li>`;
    }).join("");

    const n = ids.length;
    const count = `${n} item${n === 1 ? "" : "s"}`;
    $("score-empty").hidden = n > 0;
    $("erase").disabled = n === 0;
    $("score-count").textContent = n;
    $("score-total").textContent = money(total);
    $("score-count-mini").textContent = count;
    $("score-total-mini").textContent = money(total);
    $("score-who").textContent = state.name.trim() ? `${state.name.trim()}'s order` : "Your order";

    if (changed) {
      announce(n ? `${count}, total ${money(total)}` : "Sheet is empty");
      const el = $("score");
      el.classList.remove("is-bumped");
      void el.offsetWidth; // restart the tick animation
      el.classList.add("is-bumped");
    }
  }

  function applyFilters(speak) {
    let total = 0;
    document.querySelectorAll(".part").forEach((sec) => {
      let shown = 0;
      sec.querySelectorAll(".row").forEach((row) => {
        const tags = (row.dataset.tags || "").split(" ");
        const ok = [...state.filters].every((f) => tags.includes(f));
        row.hidden = !ok;
        if (ok) shown += 1;
        // Stripe only the visible rows, so filtering never leaves two shaded rows touching.
        row.classList.toggle("is-shaded", ok && shown % 2 === 0);
      });
      const empty = sec.querySelector(".part__empty");
      if (empty) empty.hidden = shown > 0;
      total += shown;
    });
    if (speak) announce(`${total} item${total === 1 ? "" : "s"} shown`);
  }

  /* ---------- Hours and status ---------- */

  const days = [...document.querySelectorAll(".day[data-day]")].map((el) => ({
    el,
    name: el.querySelector(".day__name").textContent.trim(),
    open: parseFloat(el.dataset.open),
    close: parseFloat(el.dataset.close),
  }));

  function fmtHour(h) {
    const hr = Math.floor(h);
    const min = Math.round((h - hr) * 60);
    const suffix = hr >= 12 && hr < 24 ? "PM" : "AM";
    const h12 = ((hr + 11) % 12) + 1;
    return min ? `${h12}:${String(min).padStart(2, "0")} ${suffix}` : `${h12} ${suffix}`;
  }

  function renderStatus() {
    if (days.length !== 7) return;
    const now = new Date();
    const d = now.getDay();
    const t = now.getHours() + now.getMinutes() / 60;
    const today = days[d];

    days.forEach((day, i) => {
      const isToday = i === d;
      day.el.classList.toggle("day--today", isToday);
      if (isToday) day.el.setAttribute("aria-current", "date"); else day.el.removeAttribute("aria-current");
    });

    let value, detail, open = false;
    if (t >= today.open && t < today.close) {
      open = true; value = "Open now"; detail = `Until ${fmtHour(today.close)}`;
    } else if (t < today.open) {
      value = "Closed"; detail = `Opens today at ${fmtHour(today.open)}`;
    } else {
      const next = days[(d + 1) % 7];
      value = "Closed"; detail = `Opens ${next.name} at ${fmtHour(next.open)}`;
    }
    // Only touch the live region when the status actually changes.
    if ($("status-value").textContent === value && $("status-detail").textContent === detail) return;
    $("status").classList.toggle("is-open", open);
    $("status-value").textContent = value;
    $("status-detail").textContent = detail;
  }

  /* ---------- Events ---------- */

  document.addEventListener("click", (e) => {
    const bubble = e.target.closest(".bubble");
    if (bubble) {
      const id = bubble.dataset.item;
      const i = Number(bubble.dataset.index);
      if (state.picks[id] === i) delete state.picks[id]; else state.picks[id] = i;
      syncBubbles(); renderScore(true); save();
      return;
    }
    const chip = e.target.closest(".chip");
    if (chip) {
      const f = chip.dataset.filter;
      if (state.filters.has(f)) state.filters.delete(f); else state.filters.add(f);
      chip.setAttribute("aria-pressed", String(state.filters.has(f)));
      applyFilters(true);
      return;
    }
    const remove = e.target.closest(".score__remove");
    if (remove) {
      const at = [...document.querySelectorAll(".score__remove")].indexOf(remove);
      delete state.picks[remove.dataset.item];
      syncBubbles(); renderScore(true); save();
      // Keep keyboard focus inside the score box after the list re-renders.
      const left = document.querySelectorAll(".score__remove");
      (left[Math.min(at, left.length - 1)] || $("score-body")).focus();
    }
  });

  $("erase").addEventListener("click", () => {
    state.picks = {};
    syncBubbles(); renderScore(true); save();
    $("score-body").focus(); // the Erase button just disabled itself
  });

  const name = $("name");
  name.value = state.name;
  name.addEventListener("input", () => { state.name = name.value; renderScore(false); save(); });

  // The score bar only collapses on narrow screens; on desktop the box is always open.
  const toggle = $("score-toggle");
  const narrow = window.matchMedia("(max-width: 960px)");
  const syncToggle = () => { toggle.inert = !narrow.matches; };
  narrow.addEventListener("change", syncToggle);
  syncToggle();
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    $("score").classList.toggle("is-open", open);
  });

  /* ---------- Start ---------- */

  applyFilters(false);
  renderStatus();
  syncBubbles();
  renderScore(false);
  setInterval(renderStatus, 60_000);
})();
