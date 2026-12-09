// Footer year
document.getElementById("year").textContent = new Date().getFullYear();

// Mobile nav toggle
const toggle = document.querySelector(".nav__toggle");
const links = document.querySelector(".nav__links");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
links.addEventListener("click", (e) => {
  if (e.target.tagName === "A") {
    links.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  }
});

// Decorative countdown timer in the hero card
const timerEl = document.getElementById("timer");
let seconds = 25 * 60;
setInterval(() => {
  seconds = seconds > 0 ? seconds - 1 : 25 * 60;
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  timerEl.textContent = `${m}:${s}`;
}, 1000);

// Join form (client-side only — wire up to a real backend or form service)
const form = document.getElementById("join-form");
const msg = document.getElementById("form-msg");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = form.elements.name;
  const email = form.elements.email;
  let valid = true;

  [name, email].forEach((field) => {
    const ok = field.value.trim() !== "" && field.checkValidity();
    field.classList.toggle("invalid", !ok);
    if (!ok) valid = false;
  });

  if (!valid) {
    msg.textContent = "Please enter your name and a valid email.";
    msg.className = "form__msg err";
    return;
  }

  msg.textContent = `Thanks, ${name.value.trim().split(" ")[0]}! We'll be in touch soon. 🎉`;
  msg.className = "form__msg ok";
  form.reset();
});
