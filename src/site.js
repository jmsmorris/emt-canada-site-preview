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

/* ---------- Calendar files (.ics) ---------- */
const emtICS = (events, filename) => {
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const esc = (s) => String(s).replace(/[\\,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EMT Canada//Certificate reminders//EN', 'CALSCALE:GREGORIAN'];
  events.forEach((e, i) => {
    const end = new Date(e.date); end.setDate(end.getDate() + 1);
    lines.push('BEGIN:VEVENT', `UID:${stamp}-${i}@emtcanada.ca`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${ymd(end)}`,
      `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.note)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:-PT0M', 'END:VALARM', 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
};
const emtMonth = new Intl.DateTimeFormat('en-CA', { month: 'long', year: 'numeric' });
const emtReminder = (expiry, kind, who) => {
  const date = new Date(expiry.getFullYear(), expiry.getMonth() - 3, 1);
  const name = kind === 'basic' ? 'Basic First Aid' : kind === 'intermediate' ? 'Intermediate First Aid' : 'First aid';
  const note = kind === 'basic'
    ? 'Basic First Aid has no recertification route: book the full course before it expires. emtcanada.ca/course-finder'
    : kind === 'intermediate'
      ? 'Intermediate First Aid can be recertified once, before it expires, with any WSIB-approved provider. emtcanada.ca/contact'
      : 'Check the expiry date on the certificate and book a course in time. emtcanada.ca/course-finder';
  return { date, title: `${who ? who + ': ' : ''}${name} expires ${emtMonth.format(expiry)}`, note };
};
document.querySelectorAll('[data-ics-single]').forEach((btn) => {
  const tool = btn.closest('[data-expiry]');
  const date = tool.querySelector('input[type="month"]'), kind = tool.querySelector('select');
  const months = Number(tool.dataset.months || 36);
  const sync = () => { btn.disabled = !date.value; };
  tool.addEventListener('input', sync); sync();
  btn.addEventListener('click', () => {
    if (!date.value) return;
    const [y, m] = date.value.split('-').map(Number);
    emtICS([emtReminder(new Date(y, m - 1 + months, 1), kind.value)], 'first-aid-certificate-reminder.ics');
  });
});

/* ---------- Shift coverage planner ---------- */
document.querySelectorAll('[data-planner]').forEach((planner) => {
  const shiftList = planner.querySelector('[data-shifts]');
  const aiderList = planner.querySelector('[data-aiders]');
  const out = planner.querySelector('[data-plan-out]');
  const summary = planner.querySelector('[data-plan-summary]');
  const shiftTpl = planner.querySelector('#tpl-shift'), aiderTpl = planner.querySelector('#tpl-aider');
  let uid = 0;
  const today = new Date(); today.setDate(1); today.setHours(0, 0, 0, 0);
  const soon = new Date(today.getFullYear(), today.getMonth() + 3, 1);
  const shifts = () => [...shiftList.querySelectorAll('[data-shift]')].map((r) => ({ id: r.dataset.shift, name: r.querySelector('[name="shift-name"]').value.trim() || 'Unnamed shift', people: Number(r.querySelector('[name="shift-people"]').value) || 0 }));
  const aiders = () => [...aiderList.querySelectorAll('[data-aider]')].map((r) => {
    const v = r.querySelector('[name="aider-expiry"]').value; let expiry = null;
    if (v) { const [y, m] = v.split('-').map(Number); expiry = new Date(y, m - 1, 1); }
    return { name: r.querySelector('[name="aider-name"]').value.trim() || 'Unnamed', kind: r.querySelector('[name="aider-kind"]').value, expiry,
      shifts: [...r.querySelectorAll('[data-on-shift]:checked')].map((c) => c.value) };
  });
  const addShift = (name = '', people = '') => {
    const row = shiftTpl.content.firstElementChild.cloneNode(true); const id = 's' + (++uid);
    row.dataset.shift = id;
    row.querySelectorAll('[data-id]').forEach((el) => { el.id = el.dataset.id + '-' + id; });
    row.querySelectorAll('label[data-for]').forEach((l) => { l.htmlFor = l.dataset.for + '-' + id; });
    row.querySelector('[name="shift-name"]').value = name; row.querySelector('[name="shift-people"]').value = people;
    shiftList.append(row); syncChips(); render(); return row;
  };
  const addAider = (name = '', kind = 'intermediate', expiry = '') => {
    const row = aiderTpl.content.firstElementChild.cloneNode(true); const id = 'a' + (++uid);
    row.dataset.aider = id;
    row.querySelectorAll('[data-id]').forEach((el) => { el.id = el.dataset.id + '-' + id; });
    row.querySelectorAll('label[data-for]').forEach((l) => { l.htmlFor = l.dataset.for + '-' + id; });
    row.querySelector('[name="aider-name"]').value = name; row.querySelector('[name="aider-kind"]').value = kind; row.querySelector('[name="aider-expiry"]').value = expiry;
    aiderList.append(row); syncChips(); render(); return row;
  };
  // Each first aider gets one checkbox per shift.
  const syncChips = () => {
    const list = shifts();
    aiderList.querySelectorAll('[data-aider]').forEach((row) => {
      const box = row.querySelector('[data-aider-shifts]');
      const was = new Set([...box.querySelectorAll('input:checked')].map((c) => c.value));
      box.querySelectorAll('input, label').forEach((n) => n.remove());
      list.forEach((s) => {
        const id = `on-${row.dataset.aider}-${s.id}`;
        const cb = Object.assign(document.createElement('input'), { type: 'checkbox', id, value: s.id, checked: was.has(s.id) }); cb.dataset.onShift = '';
        const lb = Object.assign(document.createElement('label'), { htmlFor: id, textContent: s.name });
        box.append(cb, lb);
      });
    });
  };
  const render = () => {
    const S = shifts(), A = aiders();
    let gaps = 0, warn = 0;
    out.innerHTML = '';
    S.forEach((s) => {
      const need = s.people >= 6 ? 'intermediate' : 'basic';
      const needName = need === 'intermediate' ? 'Intermediate First Aid' : 'Basic First Aid';
      const on = A.filter((a) => a.shifts.includes(s.id));
      const valid = on.filter((a) => a.expiry && a.expiry >= today && (need === 'basic' || a.kind === 'intermediate'));
      const lasting = valid.filter((a) => a.expiry >= soon);
      const card = document.createElement('article'); card.className = 'plan-card';
      let status, cls;
      if (!s.people) { status = 'Add how many people work this shift.'; cls = 'is-open'; }
      else if (!valid.length) { status = `Gap: no one on this shift holds a valid ${needName} certificate.`; cls = 'is-gap'; gaps++; }
      else if (!lasting.length) { status = `Covered for now, but every qualifying certificate expires within 3 months.`; cls = 'is-warn'; warn++; }
      else { status = valid.length === 1 ? 'Covered by one person. Plan a backup for breaks, sick days and holidays.' : `Covered by ${valid.length} people.`; cls = valid.length === 1 ? 'is-warn' : 'is-ok'; if (valid.length === 1) warn++; }
      card.classList.add(cls);
      const h = document.createElement('h3'); h.textContent = s.name;
      const meta = document.createElement('p'); meta.className = 'plan-card__need';
      meta.textContent = s.people ? `${s.people} ${s.people === 1 ? 'person' : 'people'} on shift, so at least one needs ${needName}.` : '';
      const st = document.createElement('p'); st.className = 'plan-card__status'; st.textContent = status;
      card.append(h, meta, st);
      if (valid.length) { const w = document.createElement('p'); w.className = 'plan-card__who'; w.textContent = 'Qualified: ' + valid.map((a) => `${a.name} (to ${emtMonth.format(a.expiry)})`).join(', '); card.append(w); }
      out.append(card);
    });
    const expired = A.filter((a) => a.expiry && a.expiry < today).length;
    const expiring = A.filter((a) => a.expiry && a.expiry >= today && a.expiry < soon).length;
    const parts = [];
    if (S.length) parts.push(gaps ? `${gaps} of ${S.length} shift${S.length === 1 ? '' : 's'} ha${gaps === 1 ? 's a gap' : 've gaps'}.` : `All ${S.length} shift${S.length === 1 ? ' is' : 's are'} covered.`);
    if (warn) parts.push(`${warn} need${warn === 1 ? 's' : ''} attention.`);
    if (expiring) parts.push(`${expiring} certificate${expiring === 1 ? '' : 's'} expire${expiring === 1 ? 's' : ''} within 3 months.`);
    if (expired) parts.push(`${expired} ha${expired === 1 ? 's' : 've'} already expired.`);
    summary.textContent = parts.join(' ');
    planner.dataset.summary = [summary.textContent, ...[...out.children].map((c) => c.querySelector('h3').textContent + ': ' + c.querySelector('.plan-card__status').textContent)].join('\n');
  };
  planner.addEventListener('input', (e) => { if (e.target.name === 'shift-name') syncChips(); render(); });
  planner.addEventListener('change', render);
  planner.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.matches('[data-add-shift]')) addShift().querySelector('input').focus();
    else if (t.matches('[data-add-aider]')) addAider().querySelector('input').focus();
    else if (t.matches('[data-remove]')) { t.closest('[data-shift], [data-aider]').remove(); syncChips(); render(); }
    else if (t.matches('[data-import]')) {
      const box = planner.querySelector('[data-import-text]'), help = planner.querySelector('[data-import-help]');
      let n = 0, skipped = 0;
      box.value.split(/\r?\n/).forEach((line) => {
        const [name, kind, exp] = line.split(/[,\t;]/).map((x) => (x || '').trim());
        if (!name) return;
        const k = /inter|standard|sfa/i.test(kind) ? 'intermediate' : /basic|emerg|efa/i.test(kind) ? 'basic' : '';
        const m = (exp || '').match(/^(\d{4})-(\d{1,2})/);
        if (!k || !m) { skipped++; return; }
        addAider(name, k, `${m[1]}-${m[2].padStart(2, '0')}`); n++;
      });
      help.textContent = `Added ${n} first aider${n === 1 ? '' : 's'}.` + (skipped ? ` Skipped ${skipped} line${skipped === 1 ? '' : 's'}: use Name, Basic or Intermediate, YYYY-MM.` : '') + (n ? ' Now tick the shifts each person works.' : '');
      if (n) box.value = '';
    }
    else if (t.matches('[data-plan-ics]')) {
      const ev = aiders().filter((a) => a.expiry).map((a) => emtReminder(a.expiry, a.kind, a.name));
      const help = planner.querySelector('[data-plan-help]');
      if (!ev.length) { help.textContent = 'Add at least one first aider with an expiry month first.'; return; }
      emtICS(ev, 'first-aid-team-reminders.ics'); help.textContent = `Downloaded ${ev.length} reminder${ev.length === 1 ? '' : 's'}, each 3 months before a certificate expires.`;
    }
    else if (t.matches('[data-plan-quote]')) {
      try { sessionStorage.setItem('emt-quote', 'From the shift coverage planner:\n' + planner.dataset.summary); } catch (err) { /* storage blocked: the form still opens */ }
      location.href = 'corporate-training.html#contact';
    }
    else if (t.matches('[data-plan-print]')) window.print();
  });
  planner.querySelector('[data-planner-live]').hidden = false;
  addShift('Day shift', 8); addShift('Evening shift', 4);
  addAider('', 'intermediate', '');
});

/* Prefill the group quote message from the planner. */
(() => {
  const msg = document.querySelector('#contact textarea#msg'); if (!msg) return;
  let v = null; try { v = sessionStorage.getItem('emt-quote'); sessionStorage.removeItem('emt-quote'); } catch (e) { /* storage blocked */ }
  if (v && !msg.value) msg.value = v;
})();

/* ---------- CPR rhythm trainer ---------- */
document.querySelectorAll('[data-cpr]').forEach((tool) => {
  const pad = tool.querySelector('[data-cpr-pad]'), rateEl = tool.querySelector('[data-cpr-rate]'), stat = tool.querySelector('[data-cpr-status]');
  const countEl = tool.querySelector('[data-cpr-count]'), beatBtn = tool.querySelector('[data-cpr-beat]'), resetBtn = tool.querySelector('[data-cpr-reset]');
  let taps = [], first = 0, count = 0, ctx = null, timer = null;
  const show = (rate, msg, cls) => { rateEl.textContent = rate; stat.textContent = msg; tool.dataset.state = cls; };
  const reset = () => { taps = []; first = 0; count = 0; countEl.textContent = '0 of 30'; show('0', 'Tap the pad, or press Space, at the speed you would push.', 'idle'); };
  const tap = () => {
    const now = performance.now();
    if (taps.length && now - taps[taps.length - 1] > 2000) { taps = []; count = 0; first = 0; }
    if (!first) first = now;
    taps.push(now); if (taps.length > 9) taps.shift(); count++;
    pad.classList.remove('is-hit'); void pad.offsetWidth; pad.classList.add('is-hit');
    if (count <= 30) countEl.textContent = `${count} of 30`;
    if (count === 30) { const s = (now - first) / 1000; countEl.textContent = `30 in ${s.toFixed(1)} seconds` + (s >= 15 && s <= 18 ? ': on target' : s < 15 ? ': a little quick (aim for 15 to 18)' : ': a little slow (aim for 15 to 18)'); }
    if (taps.length < 4) { show('…', 'Keep going.', 'idle'); return; }
    const gaps = taps.slice(1).map((t, i) => t - taps[i]);
    const rate = Math.round(60000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length));
    if (rate < 100) show(rate, 'Push faster: aim for 100 to 120 a minute.', 'slow');
    else if (rate > 120) show(rate, 'Ease off a little: aim for 100 to 120 a minute.', 'fast');
    else show(rate, 'Right on pace.', 'good');
  };
  // A tap focuses the pad (without scrolling) so the keyboard keeps working after a click.
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.focus({ preventScroll: true }); tap(); });
  // Space or Enter on the pad taps; it never scrolls or "clicks" the button.
  pad.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } });
  pad.addEventListener('keyup', (e) => { if (e.key === ' ') e.preventDefault(); });
  // Space anywhere on the page also taps while the pad is on screen, unless the visitor is typing or on another control.
  let padVisible = false;
  new IntersectionObserver(([en]) => { padVisible = en.isIntersecting; }, { threshold: 0.5 }).observe(pad);
  document.addEventListener('keydown', (e) => {
    if (e.key !== ' ' || e.defaultPrevented || !padVisible || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t !== document.body && t !== document.documentElement && t !== pad && !tool.contains(t)) return;
    if (t !== pad && t.closest && t.closest('button, a, input, select, textarea, summary, [contenteditable]')) return;
    e.preventDefault();
    if (!e.repeat) { if (document.activeElement !== pad) pad.focus({ preventScroll: true }); tap(); }
  });
  resetBtn.addEventListener('click', reset);
  const stopBeat = () => { clearInterval(timer); timer = null; beatBtn.textContent = 'Play the 110 a minute beat'; beatBtn.setAttribute('aria-pressed', 'false'); tool.classList.remove('is-beating'); };
  beatBtn.addEventListener('click', () => {
    if (timer) { stopBeat(); return; }
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch (e) { ctx = null; }
    const click = () => {
      tool.classList.remove('is-pulse'); void tool.offsetWidth; tool.classList.add('is-pulse');
      if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 880;
      g.gain.setValueAtTime(0.25, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
      o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.07);
    };
    click(); timer = setInterval(click, 60000 / 110);
    beatBtn.textContent = 'Stop the beat'; beatBtn.setAttribute('aria-pressed', 'true'); tool.classList.add('is-beating');
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) stopBeat(); });
  tool.querySelector('[data-cpr-live]').hidden = false;
  reset();
});

/* ---------- Nearest provider ---------- */
document.querySelectorAll('[data-near]').forEach((tool) => {
  const data = JSON.parse(tool.querySelector('script[type="application/json"]').textContent);
  const input = tool.querySelector('input'), list = tool.querySelector('[data-near-out]'), help = tool.querySelector('[data-near-help]'), locBtn = tool.querySelector('[data-near-locate]');
  const km = (a, b) => { const r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const show = (pt, label) => {
    const ranked = data.providers.map((p) => ({ ...p, d: km(pt, p.at) })).sort((a, b) => a.d - b.d);
    list.innerHTML = '';
    ranked.forEach((p, i) => {
      const li = document.createElement('li'); if (i === 0) li.className = 'is-nearest';
      const d = p.d < 5 ? 'under 5 km' : `about ${Math.round(p.d / 5) * 5} km`;
      li.innerHTML = `<h3></h3><p class="near__dist"></p><p class="near__area"></p><p class="near__contact"><a class="textlink"></a></p>`;
      li.querySelector('h3').textContent = p.name;
      li.querySelector('.near__dist').textContent = `${d} from ${label}, in a straight line. ${p.address}`;
      li.querySelector('.near__area').textContent = 'Serves: ' + p.area;
      const a = li.querySelector('a'); a.href = 'tel:' + p.phone.replace(/\D/g, ''); a.textContent = 'Call ' + p.phone;
      list.append(li);
    });
    help.textContent = `Closest to ${label}: ${ranked[0].name}.`;
  };
  const lookup = () => {
    const q = input.value.trim().toLowerCase(); if (!q) { help.textContent = 'Type a town or city in Ontario.'; return; }
    const town = data.towns.find((t) => t[0].toLowerCase() === q) || data.towns.find((t) => t[0].toLowerCase().startsWith(q));
    if (!town) { help.textContent = `We don’t have “${input.value.trim()}” in the list yet. Try the nearest larger town, or use your location.`; list.innerHTML = ''; return; }
    show([town[1], town[2]], town[0]);
  };
  tool.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); lookup(); });
  input.addEventListener('change', lookup);
  if (locBtn) {
    if (!('geolocation' in navigator)) locBtn.hidden = true;
    locBtn.addEventListener('click', () => {
      help.textContent = 'Finding your location…';
      navigator.geolocation.getCurrentPosition((p) => show([p.coords.latitude, p.coords.longitude], 'you'), () => { help.textContent = 'We couldn’t get your location. Type your town instead.'; }, { maximumAge: 600000, timeout: 10000 });
    });
  }
  tool.querySelector('[data-near-live]').hidden = false;
});
