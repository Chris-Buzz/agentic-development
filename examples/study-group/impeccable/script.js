(() => {
  const form = document.getElementById('join');
  if (!form) return;

  const $ = (id) => document.getElementById(id);
  const show = (el, on) => { el.hidden = !on; };
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

  const fields = {
    nights: { err: $('err-nights'), row: $('q-nights') },
    goal: { input: $('goal'), err: $('err-goal') },
    name: { input: $('name'), err: $('err-name') },
    email: { input: $('email'), err: $('err-email') },
  };

  const listJoin = (items) =>
    items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items.at(-1);

  // Clear an error as soon as the answer is fixed
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'nights') { show(fields.nights.err, false); fields.nights.row.classList.remove('has-error'); }
    for (const key of ['goal', 'name', 'email']) {
      const f = fields[key];
      if (t === f.input) { show(f.err, false); f.input.classList.remove('is-invalid'); f.input.removeAttribute('aria-invalid'); }
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nights = [...form.querySelectorAll('input[name="nights"]:checked')].map((i) => i.value);
    const goal = fields.goal.input.value.trim();
    const name = fields.name.input.value.trim();
    const email = fields.email.input.value.trim();

    const problems = [];
    const nightsBad = nights.length === 0;
    show(fields.nights.err, nightsBad);
    fields.nights.row.classList.toggle('has-error', nightsBad);
    if (nightsBad) problems.push(form.querySelector('input[name="nights"]'));

    const check = (f, bad) => {
      show(f.err, bad);
      f.input.classList.toggle('is-invalid', bad);
      bad ? f.input.setAttribute('aria-invalid', 'true') : f.input.removeAttribute('aria-invalid');
      if (bad) problems.push(f.input);
    };
    check(fields.goal, goal.length < 3);
    check(fields.name, name.length === 0);
    check(fields.email, !emailOk(email));

    if (problems.length) { problems[0].focus(); return; }

    // No backend yet: show the received state locally.
    const received = $('received');
    const text = $('received-text');
    text.textContent = '';
    text.append(`Thanks, ${name}. See you ${listJoin(nights)}. Bring your goal: `);
    const g = document.createElement('span');
    g.className = 'hand';
    g.textContent = goal;
    text.append(g);

    form.querySelectorAll('.row').forEach((r) => r.querySelectorAll('input, button').forEach((el) => { el.disabled = true; }));
    show(received, true);
    received.focus({ preventScroll: true });
    received.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  });
})();
