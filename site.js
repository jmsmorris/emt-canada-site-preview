/* EMT Canada · shared interactions. Every tool works as plain content without this file. */
document.documentElement.classList.add('js');

/* ---------- Course finder ---------- */
document.querySelectorAll('[data-finder]').forEach((finder) => {
  const results = finder.querySelectorAll('[data-result]');
  const steps = finder.querySelectorAll('[data-step]');
  const live = finder.querySelector('[data-finder-live]');
  const empty = finder.querySelector('[data-finder-empty]');
  const value = (name) => { const el = finder.querySelector(`input[name="${name}"]:checked`); return el ? el.value : ''; };
  const sync = () => {
    const need = value('need'), shift = value('shift'), held = value('held');
    // Show a follow-up step only when its condition matches.
    steps.forEach((s) => { const show = !s.dataset.when || s.dataset.when.split(' ').includes(need); s.hidden = !show; });
    let key = need;
    if (need === 'work') key = shift ? (shift === 'small' ? 'work-basic' : 'work-intermediate') : '';
    let shown = 0;
    results.forEach((r) => { const on = key !== '' && r.dataset.result === key; r.hidden = !on; if (on) shown++; });
    finder.querySelectorAll('[data-recert]').forEach((n) => { n.hidden = !(held === 'yes' && (key === 'work-intermediate' || key === 'childcare')); });
    if (empty) empty.hidden = shown > 0;
    if (live) { const r = finder.querySelector('[data-result]:not([hidden]) h3'); live.textContent = r ? 'Recommended: ' + r.textContent : ''; }
  };
  finder.addEventListener('change', sync);
  sync();
});

/* ---------- Certificate expiry calculator ---------- */
document.querySelectorAll('[data-expiry]').forEach((tool) => {
  const date = tool.querySelector('input[type="month"]');
  const kind = tool.querySelector('select');
  const out = tool.querySelector('[data-expiry-out]');
  const months = Number(tool.dataset.months || 36);
  const fmt = new Intl.DateTimeFormat('en-CA', { month: 'long', year: 'numeric' });
  const sync = () => {
    if (!date.value) { out.textContent = 'Pick the month on your certificate to see when it runs out.'; return; }
    const [y, m] = date.value.split('-').map(Number);
    const end = new Date(y, m - 1 + months, 1);
    const now = new Date();
    const left = (end.getFullYear() - now.getFullYear()) * 12 + (end.getMonth() - now.getMonth());
    let line = `A certificate issued in ${fmt.format(new Date(y, m - 1, 1))} would run out around ${fmt.format(end)}`;
    line += left < 0 ? ', so it has likely expired. ' : left <= 3 ? `, in about ${left} month${left === 1 ? '' : 's'}. Book now. ` : `, in about ${left} months. `;
    if (kind.value === 'intermediate') line += left < 0 ? 'An expired Intermediate certificate cannot be recertified: take the full course again.' : 'You can recertify Intermediate once, before it expires, with any WSIB-approved provider.';
    else if (kind.value === 'basic') line += 'Basic First Aid has no recertification route: take the full course again.';
    else line += 'Check the date printed on your card: it is the one that counts.';
    out.textContent = line;
  };
  tool.addEventListener('input', sync);
  tool.addEventListener('change', sync);
  sync();
});

/* ---------- Forms that post nowhere yet ---------- */
document.querySelectorAll('form[data-endpoint]').forEach((form) => {
  const help = form.querySelector('[data-form-help]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = [...form.elements].find((el) => el.willValidate && !el.checkValidity());
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (bad) { bad.setAttribute('aria-invalid', 'true'); help.textContent = (bad.labels && bad.labels[0] ? bad.labels[0].textContent.replace('*', '').trim() : 'A field') + ' needs a value before this can be sent.'; bad.focus(); return; }
    if (!form.dataset.endpoint) { help.textContent = 'Nothing was sent: this form is not connected yet. Email info@emtcanada.ca or call (705) 363-0819 instead.'; return; }
    fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then((r) => { help.textContent = r.ok ? 'Thanks. We have it and will reply by email.' : 'That did not go through. Try again in a minute.'; })
      .catch(() => { help.textContent = 'That did not go through. Try again in a minute.'; });
  });
});

/* ---------- Readiness check ---------- */
document.querySelectorAll('[data-readiness]').forEach((check) => {
  const out = check.querySelector('[data-readiness-out]');
  const items = check.querySelectorAll('[data-gap]');
  const sync = () => {
    const answered = [...items].filter((i) => i.querySelector('input:checked'));
    const gaps = [...items].filter((i) => { const c = i.querySelector('input:checked'); return c && c.value === 'no'; });
    check.querySelectorAll('[data-gap-note]').forEach((n) => { n.hidden = !gaps.some((g) => g.dataset.gap === n.dataset.gapNote); });
    if (answered.length < items.length) { out.textContent = `${answered.length} of ${items.length} answered.`; return; }
    out.textContent = gaps.length === 0 ? 'You answered yes to everything. Preparamedicine will still sharpen you, and you can retake it free.' : `${gaps.length} area${gaps.length === 1 ? '' : 's'} to strengthen before day one. Here is how the program covers ${gaps.length === 1 ? 'it' : 'them'}:`;
  };
  check.addEventListener('change', sync);
  sync();
});
