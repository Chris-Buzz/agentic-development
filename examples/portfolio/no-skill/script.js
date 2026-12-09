// ---------- Theme toggle (persists in localStorage) ----------
const root = document.documentElement;
const savedTheme =
  localStorage.getItem("theme") ||
  (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
root.setAttribute("data-theme", savedTheme);

document.querySelector(".theme-toggle").addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);
});

// ---------- Mobile nav ----------
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", open);
});
navLinks.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  })
);

// ---------- Typing effect ----------
const phrases = ["web apps.", "ML models.", "operating systems.", "developer tools.", "cool stuff."];
const typedEl = document.querySelector(".typed");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (reduceMotion) {
  typedEl.textContent = phrases[0];
} else {
  let phraseIdx = 0, charIdx = 0, deleting = false;
  (function type() {
    const phrase = phrases[phraseIdx];
    typedEl.textContent = phrase.slice(0, charIdx);
    let delay = deleting ? 45 : 90;

    if (!deleting && charIdx === phrase.length) {
      deleting = true;
      delay = 1600;
    } else if (deleting && charIdx === 0) {
      deleting = false;
      phraseIdx = (phraseIdx + 1) % phrases.length;
      delay = 400;
    }
    charIdx += deleting ? -1 : 1;
    if (charIdx < 0) charIdx = 0;
    setTimeout(type, delay);
  })();
}

// ---------- Project filters ----------
const filterButtons = document.querySelectorAll(".filter");
const projects = document.querySelectorAll(".project");
filterButtons.forEach((btn) =>
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const f = btn.dataset.filter;
    projects.forEach((p) =>
      p.classList.toggle("hidden", f !== "all" && p.dataset.category !== f)
    );
  })
);

// ---------- Scroll reveal ----------
const revealTargets = document.querySelectorAll(".section-title, .card, .timeline > li, .about-grid");
revealTargets.forEach((el) => el.classList.add("reveal"));
const observer = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("visible");
        observer.unobserve(e.target);
      }
    }),
  { threshold: 0.12 }
);
revealTargets.forEach((el) => observer.observe(el));

// ---------- Contact form (client-side only) ----------
const form = document.getElementById("contact-form");
const status = form.querySelector(".form-status");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const { name, email, message } = form.elements;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value);

  if (!name.value.trim() || !message.value.trim() || !emailOk) {
    status.textContent = "Please fill in all fields with a valid email.";
    status.className = "form-status error";
    return;
  }
  // Hook up a service like Formspree or a backend endpoint here.
  status.textContent = `Thanks, ${name.value.trim()}! I'll get back to you soon.`;
  status.className = "form-status success";
  form.reset();
});

// ---------- Footer year ----------
document.getElementById("year").textContent = new Date().getFullYear();
