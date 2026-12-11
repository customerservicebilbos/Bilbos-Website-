/* One-time washes on the Vessel Care page: Classic $10/ft and Premium $15/ft (Bryce, Dec 2026). The request goes through the
   existing Netlify "contact" form with a BMQW1 payload; the Command Center reserves a date on the real schedule, opens a
   Growth opportunity and an Operations work order (never a membership), and Bryce confirms the date. */
'use strict';
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const box = $('#owCards'), form = $('#owForm'); if (!box || !form) throw new Error('no one-time section');
  const WASH = {
    classic: { name: 'Classic Wash', rate: BM.ONE_TIME.classic, line: 'Clean, fresh and presentable',
      about: 'A professional one-time exterior wash that leaves your boat clean, fresh and presentable, with no membership.',
      inc: ['Thorough freshwater rinse', 'Hand wash of exterior surfaces', 'Decks and non-skid', 'Seating areas', 'Hatches and compartments', 'Final rinse and wipe-down'] },
    premium: { name: 'Premium Wash', rate: BM.ONE_TIME.premium, line: 'When your boat needs more attention',
      about: 'A comprehensive one-time cleaning for boats that need more attention than a standard washdown.',
      inc: ['Comprehensive exterior and compartment cleaning', 'Detailed cushion and vinyl cleaning', 'Attention to applicable stains, light rust and hard-water buildup', 'Careful drying to minimize water spots and streaking', 'Protective nano treatment on approved surfaces', 'Proper reinstallation of covers where applicable'] }
  };
  const SMS_TEXT = "Yes, text me about my Vessel Care service: scheduling, reminders and service updates from Bilbo's Marine Customer Care. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help.";
  const st = { wash: null, dates: [] };
  const len = $('#ow-len'), memberLen = $('#len');
  const ft = () => { const v = Math.round(parseFloat(len.value) || 0); return v >= 10 && v <= 120 ? v : 0; };
  if (memberLen && !len.value && memberLen.value) len.value = memberLen.value;   // the length they already gave for a membership
  function draw() {
    const n = ft();
    box.innerHTML = Object.entries(WASH).map(([k, w]) => '<div class="ow' + (st.wash === k ? ' sel' : '') + '"><span class="pc-line">' + w.line + '</span><h3>' + w.name + '</h3>' +
      (n ? '<p class="pc-price"><b>' + BM.money(w.rate * n) + '</b><span>for your ' + n + ' ft boat</span></p>' : '<p class="pc-price"><b>$' + w.rate + '</b><span>per foot</span></p>') +
      '<p class="ow-about">' + w.about + '</p><ul class="checks">' + w.inc.map((x) => '<li>' + x + '</li>').join('') + '</ul>' +
      '<button type="button" class="btn ' + (k === 'classic' ? 'btn-navy' : 'btn-line') + '" data-wash="' + k + '" aria-pressed="' + (st.wash === k) + '">' + (st.wash === k ? 'Selected' : 'Choose ' + w.name) + '</button></div>').join('');
    sum();
  }
  function sum() { const w = WASH[st.wash], n = ft(); if (!w) return;
    $('#owSum').innerHTML = '<span><b>' + w.name + '</b> · ' + (n ? n + ' ft' : 'boat length needed') + '</span><span class="ms-p">' + (n ? BM.money(w.rate * n) : '') + '</span><button type="button" class="ms-ch" data-owchange>Change</button>'; }
  len.addEventListener('input', draw);
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-wash]'); if (!b) return;
    if (!ft()) { len.focus(); len.closest('.lenctl').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    st.wash = b.dataset.wash; draw(); const r = $('#owReq'); r.hidden = false; r.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => { const k = form.querySelector('[name=kept]'); if (k) k.focus({ preventScroll: true }); }, 400);
    try { sessionStorage.setItem('bm-ev-onetime', Date.now()); } catch (x) {} });
  form.addEventListener('click', (e) => { if (e.target.closest('[data-owchange]')) $('#one-time').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  BM.place(form);
  /* the next ten weekdays (Mon–Fri), starting two days out */
  const days = []; { const d = new Date(); d.setDate(d.getDate() + 2); while (days.length < 10) { if (d.getDay() > 0 && d.getDay() < 6) days.push(new Date(d)); d.setDate(d.getDate() + 1); } }
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function drawDates() { $('#owDates').innerHTML = days.map((d) => { const k = iso(d); return '<button type="button" class="date" data-d="' + k + '" aria-pressed="' + st.dates.includes(k) + '"><span>' + d.toLocaleDateString('en-US', { weekday: 'short' }) + '</span><b>' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</b></button>'; }).join(''); }
  $('#owDates').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; const k = b.dataset.d; const i = st.dates.indexOf(k);
    if (i >= 0) st.dates.splice(i, 1); else if (st.dates.length < 3) st.dates.push(k); drawDates(); const nb = $('#owDates [data-d="' + k + '"]'); if (nb) nb.focus(); });
  drawDates(); draw();
  const err = form.querySelector('.err'), btn = form.querySelector('button[type=submit]');
  const inl = (el, m) => { document.querySelectorAll('.ferr').forEach((x) => x.remove()); if (!el || !m) return; const host = el.closest('label.f') || el.closest('fieldset.choice') || el; const p = document.createElement('p'); p.className = 'ferr'; p.textContent = m; host.insertAdjacentElement('afterend', p); };
  const say = (t, sel) => { form.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid')); err.textContent = t; inl(null);
    const el = sel && form.querySelector(sel); if (el) { el.setAttribute('aria-invalid', 'true'); inl(el, t); el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } return false; };
  form.addEventListener('change', () => { form.querySelectorAll('.ferr').forEach((x) => x.remove()); err.textContent = ''; });
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault(); if (form['bot-field'].value) return;
    const v = (n) => (form[n] && form[n].value || '').trim(); const w = WASH[st.wash], n = ft();
    const phone = v('phone').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''), email = v('email');
    if (!w) return say('Please choose Classic or Premium above.');
    if (!n) return say('Please tell us how long your boat is, in feet.');
    if (!form.querySelector('[name=kept]:checked')) return say('Please tell us where you keep your boat.', '[name=kept]');
    if (v('address').length < 3) return say('Please tell us where we\'ll find the boat.', '[name=address]');
    if (!st.dates.length && !form.flexible.checked) return say('Please pick at least one day, or check "I\'m flexible".', '#owDates button');
    if (!v('first_name')) return say('Please tell us your first name.', '[name=first_name]');
    if (phone.length !== 10) return say('Please enter a 10-digit phone number, for example (561) 555-0123.', '[name=phone]');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return say('Please check your email address. It should look like name@example.com.', '[name=email]');
    const d = { wash: st.wash, wash_name: w.name, rate: String(w.rate), length: String(n), price: (w.rate * n).toFixed(2), first_name: v('first_name'), last_name: v('last_name'), phone, email,
      kept: v('kept'), address: v('address'), city: v('city'), preferred_dates: st.dates.slice().sort().join(','), flexible: form.flexible.checked ? 'yes' : 'no', notes: v('notes').slice(0, 1000),
      sms_consent: form.sms_consent.checked ? 'yes' : 'no', sms_consent_text: form.sms_consent.checked ? SMS_TEXT : '', submitted_at: new Date().toISOString() };
    Object.assign(d, BM.source());
    const fields = { name: [d.first_name, d.last_name].filter(Boolean).join(' '), phone: d.phone, email: d.email, service: 'One-time wash', message: w.name + ' · ' + n + ' ft · ' + BM.money(w.rate * n) + (d.notes ? ' · ' + d.notes : ''), source: d.utm_source || 'website', payload: JSON.stringify(Object.assign({ v: 'BMQW1' }, d)) };
    btn.disabled = true; btn.textContent = 'Sending…'; err.textContent = '';
    try { await BM.submit('contact', fields); form.style.display = 'none'; const done = $('#owReq .done'); done.style.display = 'block'; done.focus({ preventScroll: true }); done.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    catch (x) { btn.disabled = false; btn.textContent = 'Request my wash'; say('That didn\'t go through. Please try again, or call (561) 810-9890.'); }
  });
}
