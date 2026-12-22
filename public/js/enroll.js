/* Vessel Care enrollment: three stages (membership, boat, first wash and enrollment), then one Netlify Forms submission that the Command Center reads from
   the business inbox (it books the first wash with the real scheduling rules and confirms by text or email).
   Personalized invitations: /vessel-care?i=<code> from the Sales Desk. The code carries only a first name, boat name,
   length, recommended plan and an invitation id; the contact details stay in the Command Center. */
'use strict';
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $('#wiz'); if (!form) throw new Error('no form');
  const TERMS_VERSION = window.BM_RULES.terms.current;   // the terms the visitor accepts, from the shared rules
  const SMS_TEXT = "Yes, text me about my Vessel Care service: scheduling, reminders and service updates from Bilbo's Marine Customer Care. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help.";
  const st = { step: 1, tier: null, kept: null, dates: [], invite: null, editContact: false, startedAt: new Date().toISOString(), reached: 0 };

  /* invitation links prefill a greeting, the boat length and the recommended plan. They prove nothing: the Command Center
     looks the invitation id up in its own records and uses the customer and contact details it already holds. */
  try {
    const q = new URLSearchParams(location.search); const code = q.get('i');
    if (code) { const j = JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g, '+').replace(/_/g, '/'))))); if (j && j.id && /^[A-Za-z0-9-]{6,40}$/.test(j.id)) st.invite = { id: j.id, first: String(j.f || '').slice(0, 30), boat: String(j.b || '').slice(0, 40), len: +j.l || null, tier: ['silver', 'gold', 'platinum'].includes(j.t) ? j.t : null, contact: !!j.c }; }
    if (!st.invite) { const f = +q.get('ft'); if (f >= 10 && f <= 120) $('#len').value = f; const pl = q.get('plan'); if (['silver', 'gold', 'platinum'].includes(pl)) { st.tier = pl; try { sessionStorage.setItem('bm-ev-plan', Date.now()); } catch (e) {} } }
  } catch (e) { st.invite = null; }
  if (st.invite) {
    const v = st.invite; const hi = $('#hi');
    hi.textContent = 'Welcome' + (v.first ? ', ' + v.first : '') + '. Your invitation is ready below' + (v.len ? ' for your ' + v.len + ' ft boat' : '') + '.';
    hi.style.display = 'block';
    if (v.len) $('#len').value = v.len;
    if (v.tier) st.tier = v.tier;
    if (v.boat) form.boat_name.value = v.boat;
    if (v.first) form.first_name.value = v.first;
  }
  $('#len').addEventListener('input', () => { drawPick(); const v = ft(); if (v >= 10 && v <= 120 && $('#len').getAttribute('aria-invalid') === 'true') err(''); });   // a fixed length clears its own error (only when the error shown is the length one)
  document.addEventListener('bm:billing', () => { if (st.step === 1) drawPick(); authText(); termsText(); });
  const term = () => BM.TERM[BM.getBilling()] || 1;
  const q = () => { const t = tierObj(); return t ? BM.quote(t, ft(), term()) : null; };   // monthly when the plan has no prepaid option
  /* prepaid wording by term (terms 12F: six months or a year; pause up to 30 days; a new boat may change the price) */
  const TW = (n) => n === 12 ? 'yearly' : 'six-month', TEND = (n) => n === 12 ? 'year' : 'term';
  const MOVE = 'If you sell or replace your boat, you can ask to move it to your new boat (the price may be adjusted for the new boat), and you can pause once for up to 30 days.';
  function authText() { const el = $('#authText'); if (!el) return; const x = q();
    el.textContent = x && x.term > 1 ? 'I authorize Bilbo\'s Marine to charge my payment method on file with Boatyard ' + BM.money(x.total) + ', once, for my ' + TW(x.term) + ' membership: ' + x.months + ' months of care, the first month free (' + x.washes + ' paid washes plus my free first month). This payment isn\'t refundable. Nothing renews or is charged automatically after that. If I join at regular price (no free month), I\'ll be asked to accept that price before any charge.' : 'I authorize Bilbo\'s Marine to charge my payment method on file with Boatyard one month\'s price to start (it pays for my second month; my first month is free), and then the monthly membership price, in advance on the 1st of each month, until I cancel. If I join at regular price (no free month), I\'ll be asked to accept that price before any charge.'; }
  /* the terms box by term; and who joins at regular price (the free month is once per customer; the Command Center checks and holds it) */
  function termsText() { const el = $('#termsText'); if (!el) return; const x = q();
    el.textContent = x && x.term > 1 ? 'Paid once for ' + x.months + ' months of care (' + (x.term === 12 ? 'a year' : 'six months') + ' after my free month); not refundable; one pause of up to 30 days; nothing renews or charges automatically.' : 'Monthly: no commitment; cancel anytime before your next billing date on the 1st.'; }
  const REG = (x, p) => '<br><b>Been a member before?</b> The free first month is once per customer, available again 12 months after a cancellation takes effect. If that\'s you, you join at regular price with no free month: ' +
    (x && x.term > 1 ? 'your ' + TW(x.term) + ' payment covers ' + x.term + ' months of care, starting with your first month' : 'your first payment, ' + BM.money(p.monthly) + ', pays for your first month, then you\'re billed on the 1st') + '. We\'ll confirm your price and ask you to accept it before anything is charged or your service starts.';
  if (location.hash === '#join') requestAnimationFrame(() => { const j = document.getElementById('join'); if (j) scrollTo({ top: j.getBoundingClientRect().top + scrollY - 72, behavior: 'instant' }); });

  /* steps */
  const names = $$('.step').map((s) => s.dataset.name);
  function show(n, quiet) {
    st.step = n; $$('.step').forEach((s) => s.classList.toggle('on', +s.dataset.step === n));
    $$('#prog i').forEach((b, i) => b.classList.toggle('on', i < Math.min(n, 3)));
    $('#stepName').textContent = n < 3 ? 'Next: ' + names[n].toLowerCase() : n === 3 ? 'Last step' : ''; if (n <= 3) $('#wizTitle').textContent = names[n - 1]; $('#stepNum').textContent = n <= 3 ? 'Step ' + n + ' of 3' : 'Complete';
    if (n === 1) drawPick(); if (n === 2) { drawContact(); miniSum(); } if (n === 3) { drawDates(); drawSum(); miniSum(); }
    if (quiet) return;
    const top = form.getBoundingClientRect().top + scrollY - 84; if (Math.abs(scrollY - top) > 200) scrollTo({ top, behavior: 'smooth' });
    const f = $('.step.on input:not([type=checkbox]):not(.hp), .step.on button.tier', form); if (f && n > 1) setTimeout(() => f.focus({ preventScroll: true }), 250);
  }
  /* errors: say what to fix, mark the field, and move to it */
  const inl = (el, m) => { document.querySelectorAll('.ferr').forEach((x) => x.remove()); if (!el || !m) return; const host = el.closest('label.f') || el.closest('fieldset.choice') || el.closest('.lenctl') || el.closest('.dates') || el.closest('label.agree') || el; const p = document.createElement('p'); p.className = 'ferr'; p.textContent = m; host.insertAdjacentElement('afterend', p); };
  const err = (m, field) => {
    $$('.step.on [aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid')); inl(null);
    const e = $('.step.on [data-err]'); if (e) e.textContent = m || '';
    if (m && field) { const el = typeof field === 'string' ? $('.step.on ' + field, form) : field; if (el) { el.setAttribute('aria-invalid', 'true'); inl(el, m); el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
    else if (m && e) e.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return !m;
  };
  const ft = () => parseFloat(form.length.value) || 0;
  const tierObj = () => BM.TIERS.find((t) => t.id === st.tier);
  const digits = (s) => String(s || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');

  function drawPick() {
    const n = ft() >= 10 && ft() <= 120 ? ft() : 0;
    $('#planSub').textContent = n ? 'Your price for a ' + n + ' ft boat is shown on each plan, and your first month is free. Choose the one that suits you.' : 'Tell us your boat length above to see your monthly price on each plan.';
    $('#pick').innerHTML = BM.TIERS.map((t) => BM.card(t, n, { button: true, selected: st.tier })).join('');
    if (n) $('#planSub').textContent = 'Your price for a ' + n + ' ft boat is shown on each plan' + (term() > 1 ? ', paid once for ' + term() + ' months' : ', billed monthly') + '. Choose the one that suits you.';
  }
  $('#pick').addEventListener('click', (e) => { const b = e.target.closest('[data-tier]'); if (!b) return; st.tier = b.dataset.tier; drawPick(); err(''); track('plan'); const nb = $('#pick [data-tier=' + st.tier + ']'); if (nb) nb.focus(); });
  function drawContact() {
    const known = st.invite && st.invite.contact && !st.editContact;
    $('#onfile').hidden = !known; $('#contactFields').hidden = known;
  }
  $('#editContact').addEventListener('click', () => { st.editContact = true; drawContact(); form.first_name.focus(); });
  form.addEventListener('change', (e) => { if (e.target.name === 'kept') { st.kept = e.target.value; err(''); } });
  BM.place(form);

  /* first-wash dates: weekdays from two business days out, up to one month from today (the same limit the Command Center
     applies), skipping the days closed every year (shared membership rules); Operations confirms against real capacity */
  /* the one availability record, read live from the Command Center (Operations): every closed day (yearly holidays and
     one-off closures) and every fully booked day. If it can't be read, the yearly holidays from the shared rules still apply. */
  const AV = /(^|\.)bilbosmarine\.com$/.test(location.hostname) ? { p: 'bilbos-marine-command-center', db: '(default)' } : { p: 'bilbos-cc-test', db: 'staging' };
  let avail = null;
  fetch('https://firestore.googleapis.com/v1/projects/' + AV.p + '/databases/' + encodeURIComponent(AV.db) + '/documents/public_availability/current')
    .then((r) => r.ok ? r.json() : null).then((d) => { const j = d && d.fields && d.fields.json && JSON.parse(d.fields.json.stringValue); if (j && j.v === 1) { avail = { closed: new Set(j.closed.map((x) => x.date)), full: new Set(j.full) }; if (document.querySelector('#dates [data-d]')) drawDates(); } }).catch(() => {});
  const unavailable = (k) => !!avail && (avail.closed.has(k) || avail.full.has(k));
  function holiday(d) {
    const m = d.getMonth() + 1, day = d.getDate(), w = d.getDay(), dim = new Date(d.getFullYear(), m, 0).getDate();
    return (window.BM_RULES.closedEveryYear || []).some((h) => h.month === m && (h.day ? h.day === day : h.weekday === w && (h.nth === -1 ? day + 7 > dim : Math.ceil(day / 7) === h.nth)));
  }
  function lastDay() {   // one month from today: the same date next month, or that month's last day
    const n = (window.BM_RULES.terms.versions[window.BM_RULES.terms.current] || {}).firstWashWithinMonths || 1;
    const t = new Date(); t.setHours(12, 0, 0, 0); const y = t.getFullYear(), mo = t.getMonth() + n; const dim = new Date(y, mo + 1, 0).getDate();
    return new Date(y, mo, Math.min(t.getDate(), dim), 12);
  }
  function choices() {
    const out = []; const d = new Date(); d.setHours(12, 0, 0, 0); let skip = 2; const end = lastDay();
    while (skip > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) skip--; }
    const no1 = (window.BM_RULES.terms.versions[window.BM_RULES.terms.current] || {}).noWashOnDayOfMonth;   // new members: never the 1st (billing day)
    while (d <= end && out.length < 23) { if (d.getDay() % 6 && !holiday(d) && !unavailable(iso(d)) && d.getDate() !== no1) out.push(new Date(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const nice = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  function drawDates() {
    $('#dates').innerHTML = choices().map((d) => { const k = iso(d); const i = st.dates.indexOf(k); return '<button type="button" class="date" data-d="' + k + '" aria-pressed="' + (i >= 0) + '"><span class="n" aria-hidden="true">' + (i + 1) + '</span><span class="sr">' + (i >= 0 ? 'Choice ' + (i + 1) + ': ' : '') + '</span><b>' + d.toLocaleDateString('en-US', { weekday: 'short' }) + '</b><span>' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</span></button>'; }).join('');
  }
  $('#dates').addEventListener('click', (e) => {
    const b = e.target.closest('[data-d]'); if (!b) return; const k = b.dataset.d; const i = st.dates.indexOf(k);
    if (i >= 0) st.dates.splice(i, 1); else if (st.dates.length < 3) st.dates.push(k); else return err('Pick up to three days. Tap one to remove it.');
    err(''); drawDates(); drawSum(); progress(3);
  });
  form.flexible.addEventListener('change', drawSum);

  function contact() {
    const known = st.invite && st.invite.contact && !st.editContact;
    return { first: form.first_name.value.trim(), last: form.last_name.value.trim(), phone: form.phone.value.trim(), email: form.email.value.trim(), known };
  }
  /* the selected membership, always visible on stages 2 and 3 */
  function miniSum() {
    const t = tierObj(); if (!t) return; const p = BM.price(t, ft()); const x = q();
    $$('[data-sum]').forEach((el) => { el.innerHTML = '<span><b>' + t.name + '</b> · ' + t.freq.toLowerCase() + ' · ' + ft() + ' ft' + (x.term > 1 ? ' · ' + TW(x.term) : ' · first month free') + '</span><span class="ms-p">' + (x.term > 1 ? BM.money(x.total) + '<small> ' + BM.forTerm(x.term) + '</small>' : BM.money(p.monthly) + '<small>/month</small>') + '</span><button type="button" class="ms-ch" data-change>Change</button>'; });
  }
  form.addEventListener('click', (e) => { if (e.target.closest('[data-change]')) show(1); });
  /* the dates, from the Command Center's own code (vessel-care.js) and the first day they picked: which washes are free,
     what the first payment covers and when the next payment is. Confirmed once the first wash is booked. */
  function planFor(t) { const V = window.VesselCare, d = st.dates[0]; if (!V || !d || !V.offerPlan) return null; return V.offerPlan(t.id, ft(), d, q().term > 1 ? q().term : 0); }
  const sd = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const ld = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const mn = (ym) => new Date(ym + '-15T12:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  function plannedRows(t, row) {   // amount due today, complimentary washes, paid washes in today's payment, next automatic payment
    const o = planFor(t); if (!o) return '';
    const n = o.freeWashes, w = n === 1 ? 'wash' : 'washes';
    return '<div class="rc-h"><span>What today\'s payment includes (first wash ' + sd(st.dates[0]) + ')</span></div>' +
      row('Amount due today', BM.money(o.initial.amount)) +
      row('Complimentary ' + w + ' (' + n + ')', o.freeDates.map(sd).join(', ')) +
      (o.prepaid ? row('Paid washes included', (n * o.prepaid.term) + ' over ' + o.prepaid.term + ' months, ' + n + ' every calendar month, through ' + ld(o.renewal)) + row('In all', (o.prepaid.term + 1) + ' months of care, ' + (n * (o.prepaid.term + 1)) + ' washes') + row('Next payment', 'None until then; we check in before ' + ld(o.renewal) + ', nothing renews by itself')
        : row('Paid ' + w + ' included (' + n + ')', o.firstPaidDates.map(sd).join(', ')) + row('Next automatic payment', BM.money(o.fee) + ' on ' + ld(o.nextBill) + ', then the 1st of each month (' + n + ' ' + w + ' every calendar month)'));
  }
  function drawSum() {
    const t = tierObj(); if (!t) return; const p = BM.price(t, ft()), c = contact();
    const row = (a, b, cls) => '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + a + '</span><span>' + BM.esc(b) + '</span></div>';
    $('#sum').innerHTML = row('Membership', t.name + ' · ' + t.freq) + row('Boat', [form.boat_name.value, form.boat_make.value].filter(Boolean).join(', ') + (form.boat_name.value || form.boat_make.value ? ' · ' : '') + ft() + ' ft') +
      row('Contact', c.known ? 'On file' + (c.first ? ' for ' + c.first : '') : [c.first + ' ' + c.last, digits(c.phone).replace(/(\d{3})(\d{3})(\d{4})/, '($1) $2-$3'), c.email].join(' · ')) +
      row('Location', [({ 'Marina': 'At a marina', 'Private dock': 'At my home dock', 'Boat lift': 'On a lift at home', 'Dry storage': 'In dry storage', 'Trailer': 'On a trailer' })[st.kept] || st.kept, form.address.value, form.city.value, form.slip.value && 'Slip ' + form.slip.value].filter(Boolean).join(', ')) +
      row('Preferred first wash days', (st.dates.map(nice).join(', ') || 'Choose above') + (form.flexible.checked ? ' (flexible)' : '')) +
      '<div class="rc-h"><span>Your savings</span></div>' +
      (q().term > 1
        ? row(q().months + ' months of care', BM.money(q().regular)) + row('Your first month, free', '−' + BM.money(q().free), 'off') + row('Paying ' + BM.forTerm(q().term), '−' + BM.money(q().save), 'off') +
          row('Your payment', BM.money(q().total), 'tot') + row('You save', BM.money(q().totalSave), 'win') + (BM.perks(t, q().term).length ? row('Member savings', BM.perks(t, q().term).join(' · ')) : '')
        : row('Your first two months', BM.money(2 * p.monthly)) + row('Your first month, free', '−' + BM.money(p.monthly), 'off') +
          row('Your first payment', BM.money(p.monthly) + ' (for your second month)', 'tot') + row('You save', BM.money(p.monthly), 'win') + row('Then', BM.money(p.monthly) + ' a month, billed on the 1st')) +
      plannedRows(t, row);
    authText(); termsText();
    if (q().term > 1) { const x = q(); $('#firstCharge').innerHTML = '<b>What happens next.</b> Nothing is charged today. We confirm your first wash date and send you a secure request from Boatyard, our payment provider. Your ' + TW(x.term) + ' payment of <b>' + BM.money(x.total) + '</b> covers ' + x.months + ' months of care: your free first month, then ' + x.washes + ' paid washes. Your first wash is confirmed once it\'s paid. We\'ll remind you 30 days before your ' + TEND(x.term) + ' ends; nothing renews or charges automatically. Your payment isn\'t refundable. ' + MOVE + REG(x); return; }
    $('#firstCharge').innerHTML = '<b>What happens next.</b> Nothing is charged today. We confirm your first wash date and send you a secure request from Boatyard, our payment provider. Your first payment is <b>' + BM.money(p.monthly) + '</b>: it includes your first ' + t.freeWashes + ' complimentary wash' + (t.freeWashes === 1 ? '' : 'es') + ' and your next ' + t.freeWashes + ' paid wash' + (t.freeWashes === 1 ? '' : 'es') + ', with no break in between (the dates are listed above). Your first wash is confirmed once it\'s paid. ' +
      'After that, ' + BM.money(p.monthly) + ' is billed in advance on the 1st of each month until you cancel. Payments aren\'t refunded: cancel anytime before your next billing date and you keep the month you\'ve paid for.' + REG(null, p);
  }

  function validate(n) {
    if (n === 1) { const v = ft(); if (!(v >= 10 && v <= 120)) return err('Please tell us how long your boat is, between 10 and 120 feet.', '#len'); if (!st.tier) return err('Please choose a membership: Silver, Gold or Platinum.', '#pick button'); }
    if (n === 2) {
      const c = contact();
      if (!c.known) {
        if (!c.first) return err('Please tell us your first name.', '[name=first_name]');
        if (!c.last) return err('Please tell us your last name.', '[name=last_name]');
        if (digits(c.phone).length !== 10) return err('Please enter a 10-digit phone number, for example (561) 555-0123.', '[name=phone]');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) return err('Please check your email address. It should look like name@example.com.', '[name=email]');
      }
    }
    if (n === 2) { if (!st.kept) return err('Please tell us where you keep your boat.', '[name=kept]'); if (form.address.value.trim().length < 3) return err(st.kept === 'Marina' ? 'Please tell us which marina.' : 'Please tell us where we\'ll find the boat.', '[name=address]'); }
    if (n === 3 && !st.dates.length && !form.flexible.checked) return err('Please pick at least one day for your first wash, or check "I\'m flexible".', '#dates button');
    if (n === 3 && !form.terms.checked) return err('Please check the box to accept the membership terms.', '[name=terms]');
    if (n === 3 && !form.billing_auth.checked) return err(term() > 1 ? 'Please check the box to authorize the prepaid payment.' : 'Please check the box to authorize the monthly billing.', '[name=billing_auth]');
    return err('');
  }

  function fields() {
    const t = tierObj(), p = BM.price(t, ft()), c = contact(), s = BM.source();
    const f = {
      invite: st.invite ? st.invite.id : '', tier: t.name, length: String(ft()), per_wash: p.per.toFixed(2), monthly_estimate: p.monthly.toFixed(2), billing: q().term > 1 ? 'prepaid_' + q().term : 'monthly', prepaid_total: q().term > 1 ? q().total.toFixed(2) : '',
      first_name: c.known ? (st.invite.first || '') : c.first, last_name: c.known ? '' : c.last, phone: c.known ? '' : digits(c.phone), email: c.known ? '' : c.email, contact_on_file: c.known ? 'yes' : 'no',
      boat_name: form.boat_name.value.trim(), boat_make: form.boat_make.value.trim(), kept: st.kept || '', address: form.address.value.trim(), city: form.city.value.trim(), slip: form.slip.value.trim(), access: form.access.value.trim(),
      preferred_dates: st.dates.join(','), flexible: form.flexible.checked ? 'yes' : 'no', terms: form.terms.checked ? 'accepted' : '', terms_version: TERMS_VERSION, billing_auth: form.billing_auth.checked ? 'authorized' : '',
      referred_by: (form.referred_by ? form.referred_by.value.trim().slice(0, 80) : ''), sms_consent: form.sms_consent.checked ? 'yes' : 'no', sms_consent_text: form.sms_consent.checked ? SMS_TEXT : '',
      source: st.invite ? 'invitation' : (s.utm_source || (s.gclid ? 'google_ads' : s.referrer ? 'referral:' + s.referrer : 'website')), utm_source: s.utm_source || '', utm_medium: s.utm_medium || '', utm_campaign: s.utm_campaign || '', referrer: s.referrer || '',
      submitted_at: new Date().toISOString()
    };
    f.payload = JSON.stringify(Object.assign({ v: 'BMVC1', started_at: st.startedAt, landing: s.landing || '' }, f));
    return f;
  }
  /* where an unfinished enrollment stopped: sent once contact details are in (stage 2 done) and again once they start choosing a first wash,
     so the Command Center can follow up personally and show where people leave. Nothing is sent before they give contact details. */
  function track(what) { try { const k = 'bm-ev-' + what; if (!sessionStorage.getItem(k)) sessionStorage.setItem(k, Date.now()); } catch (e) {} }
  async function progress(step) {
    if (st.reached >= step) return; st.reached = step;
    const c = contact(); const t = tierObj(); const s = BM.source();
    const f = { invite: st.invite ? st.invite.id : '', step: step === 2 ? 'boat' : 'summary', submitted_at: new Date().toISOString(), tier: t ? t.name : '', length: String(ft()), first_name: c.known ? (st.invite.first || '') : c.first, phone: c.known ? '' : digits(c.phone), email: c.known ? '' : c.email, source: st.invite ? 'invitation' : (s.utm_source || 'website'), started_at: st.startedAt };
    f.payload = JSON.stringify(Object.assign({ v: 'BMVP1', pricing_viewed: !!sessionStorage.getItem('bm-ev-pricing'), plan_selected: !!sessionStorage.getItem('bm-ev-plan') }, f));
    try { await BM.submit('vessel-care-progress', f); } catch (e) { st.reached = step - 1; }
  }
  /* pricing viewed: noted in this browser only, and reported only with an enrollment */
  try { new IntersectionObserver((es, o) => { if (es.some((x) => x.isIntersecting)) { track('pricing'); o.disconnect(); } }).observe($('#pick')); } catch (e) {}

  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-next]')) { if (!validate(st.step)) return; if (st.step === 2) progress(2); show(st.step + 1); }
    if (e.target.closest('[data-back]')) show(st.step - 1);
  });
  form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && st.step < 3) { e.preventDefault(); const b = $('.step.on [data-next]'); if (b) b.click(); } });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!validate(3)) return; if (form['bot-field'].value) return;
    const b = $('#send'); b.disabled = true; b.textContent = 'Sending…';
    const f = fields();
    try {
      await BM.submit('vessel-care-enrollment', f);
      const txt = f.sms_consent === 'yes' ? 'by text' : 'by email';
      { const dt = $('#doneTitle'); const sv = q(); if (dt && sv) dt.textContent = 'You\'re in. Your first month is on us, and you save ' + BM.money(sv.totalSave) + '.'; }
      $('#doneText').textContent = 'Your ' + f.tier + ' membership request is in. Next, we\'ll confirm your first wash date ' + txt + ' and send a secure request from Boatyard, our payment provider, to set up your payment. Your first wash is confirmed once your first payment is complete. Nothing has been charged.';
      try { sessionStorage.setItem('bm-enrolled', f.submitted_at); } catch (x) {}
      show(4);
    } catch (x) { b.disabled = false; b.textContent = 'Complete my enrollment'; err('We couldn\'t send that just now. Please try again, or call (561) 810-9890.'); }
  });
  drawPick();
  show(1, true);
}
