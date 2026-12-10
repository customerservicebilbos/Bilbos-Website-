/* Vessel Care enrollment: six short steps, then one Netlify Forms submission that the Command Center reads from
   the business inbox (it books the first wash with the real scheduling rules and confirms by text or email).
   Personalized invitations: /vessel-care?i=<code> from the Sales Desk. The code carries only a first name, boat name,
   length, recommended plan and an invitation id; the contact details stay in the Command Center. */
'use strict';
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $('#wiz'); if (!form) throw new Error('no form');
  const TERMS_VERSION = 'VC-TERMS-2026-12B';
  const SMS_TEXT = "Yes, text me about my Vessel Care service: scheduling, reminders and service updates from Bilbo's Marine Customer Care. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help.";
  const st = { step: 1, tier: null, kept: null, dates: [], invite: null, editContact: false, startedAt: new Date().toISOString(), progressSent: false };

  /* invitation */
  try {
    const q = new URLSearchParams(location.search); const code = q.get('i');
    if (code) { const j = JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g, '+').replace(/_/g, '/'))))); if (j && j.id && /^[A-Za-z0-9-]{6,40}$/.test(j.id)) st.invite = { id: j.id, first: String(j.f || '').slice(0, 30), boat: String(j.b || '').slice(0, 40), len: +j.l || null, tier: ['silver', 'gold', 'platinum'].includes(j.t) ? j.t : null, contact: !!j.c, where: !!j.w }; }
    if (!st.invite && +q.get('ft')) $('#len').value = +q.get('ft');
  } catch (e) { st.invite = null; }
  if (st.invite) {
    const v = st.invite; const hi = $('#hi');
    hi.textContent = 'Welcome' + (v.first ? ', ' + v.first : '') + '! This invitation is set up for ' + (v.boat ? 'your ' + v.boat : 'your boat') + (v.len ? ' (' + v.len + ' ft)' : '') + '.';
    hi.style.display = 'block';
    $('#wizTitle').textContent = v.first ? v.first + ', join Vessel Care' : 'Join Vessel Care';
    if (v.len) { $('#len').value = v.len; $('#len0').value = v.len; }
    if (v.tier) st.tier = v.tier;
    if (v.boat) form.boat_name.value = v.boat;
    if (v.first) form.first_name.value = v.first;
  }

  /* pricing table above the form */
  const tierCard = (t, ft, opts = {}) => {
    const p = BM.price(t, ft || 0); const rec = st.invite && st.invite.tier === t.id;
    const monthFt = '$' + (Math.round(t.monthFt * 100) / 100) + ' per foot a month';
    return (opts.button ? '<button type="button" class="tier' + (t.pop ? ' pop' : '') + (rec ? ' recd' : '') + '" data-tier="' + t.id + '" aria-pressed="' + (st.tier === t.id) + '">' : '<div class="tier' + (t.pop ? ' pop' : '') + '">') +
      (t.pop ? '<span class="tag">Most popular</span>' : '') + (opts.button ? '<span class="rec">Recommended for you</span>' : '') +
      '<h3>' + t.name + '</h3><span class="freq">' + t.freq + '</span>' +
      '<span class="price">' + (ft ? BM.money(p.monthly) : '$' + (Math.round(t.monthFt * 100) / 100)) + ' <small>' + (ft ? '/month' : 'per ft / month') + '</small></span>' +
      '<span class="per">' + (ft ? t.washesYear / 12 > 1 ? 'Works out to ' + BM.money(p.per) + ' per wash' : 'Includes one maintenance wash' : 'Enter your length to see your monthly price') + '</span>' +
      (opts.button ? '' : '<ul><li>' + t.short + ' professional maintenance wash</li><li>Billed monthly on the 1st</li><li>Reminder the day before; text us to move a date</li><li>Cancel anytime before your next renewal</li></ul>') +
      (opts.button ? '</button>' : '</div>');
  };
  const len0 = $('#len0');
  const drawTop = () => { const ft = parseFloat(len0.value) || 0; $('#tiers0').innerHTML = BM.TIERS.map((t) => tierCard(t, ft)).join(''); };
  len0.addEventListener('input', () => { drawTop(); if (+len0.value) $('#len').value = len0.value; });
  if (!len0.value && $('#len').value) len0.value = $('#len').value;
  drawTop();

  /* steps */
  const names = $$('.step').map((s) => s.dataset.name);
  function show(n, quiet) {
    st.step = n; $$('.step').forEach((s) => s.classList.toggle('on', +s.dataset.step === n));
    $$('#prog i').forEach((b, i) => b.classList.toggle('on', i < Math.min(n, 6)));
    $('#stepName').textContent = names[n - 1]; $('#stepNum').textContent = n <= 6 ? 'Step ' + n + ' of 6' : 'Complete';
    if (n === 2) drawPick(); if (n === 3) drawContact(); if (n === 5) drawDates(); if (n === 6) drawSum();
    if (quiet) return;
    const top = form.getBoundingClientRect().top + scrollY - 84; if (Math.abs(scrollY - top) > 200) scrollTo({ top, behavior: 'smooth' });
    const f = $('.step.on input:not([type=checkbox]):not(.hp), .step.on button.tier', form); if (f && n > 1) setTimeout(() => f.focus({ preventScroll: true }), 250);
  }
  const err = (m) => { const e = $('.step.on [data-err]'); if (e) e.textContent = m || ''; return !m; };
  const ft = () => parseFloat(form.length.value) || 0;
  const tierObj = () => BM.TIERS.find((t) => t.id === st.tier);
  const digits = (s) => String(s || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');

  function drawPick() {
    $('#planSub').textContent = 'Monthly prices for your ' + ft() + ' ft boat. Billed on the 1st; cancel anytime before your next renewal.';
    $('#pick').innerHTML = BM.TIERS.map((t) => tierCard(t, ft(), { button: true })).join('');
  }
  $('#pick').addEventListener('click', (e) => { const b = e.target.closest('[data-tier]'); if (!b) return; st.tier = b.dataset.tier; $$('#pick [data-tier]').forEach((x) => x.setAttribute('aria-pressed', x === b)); err(''); });
  function drawContact() {
    const known = st.invite && st.invite.contact && !st.editContact;
    $('#onfile').hidden = !known; $('#contactFields').hidden = known;
  }
  $('#editContact').addEventListener('click', () => { st.editContact = true; drawContact(); form.first_name.focus(); });
  $('#kept').addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (!b) return; st.kept = b.dataset.v; $$('#kept .opt').forEach((x) => x.setAttribute('aria-pressed', x === b)); err(''); });

  /* first-wash dates: weekdays from two business days out, three weeks ahead; Operations confirms against real capacity */
  function choices() {
    const out = []; const d = new Date(); d.setHours(12, 0, 0, 0); let skip = 2;
    while (skip > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) skip--; }
    while (out.length < 15) { if (d.getDay() % 6) out.push(new Date(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const nice = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  function drawDates() {
    $('#dates').innerHTML = choices().map((d) => { const k = iso(d); const i = st.dates.indexOf(k); return '<button type="button" class="date" data-d="' + k + '" aria-pressed="' + (i >= 0) + '"><span class="n">' + (i + 1) + '</span><b>' + d.toLocaleDateString('en-US', { weekday: 'short' }) + '</b><span>' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</span></button>'; }).join('');
  }
  $('#dates').addEventListener('click', (e) => {
    const b = e.target.closest('[data-d]'); if (!b) return; const k = b.dataset.d; const i = st.dates.indexOf(k);
    if (i >= 0) st.dates.splice(i, 1); else if (st.dates.length < 3) st.dates.push(k); else return err('Pick up to three days. Tap one to remove it.');
    err(''); drawDates();
  });

  function contact() {
    const known = st.invite && st.invite.contact && !st.editContact;
    return { first: form.first_name.value.trim(), last: form.last_name.value.trim(), phone: form.phone.value.trim(), email: form.email.value.trim(), known };
  }
  function drawSum() {
    const t = tierObj(), p = BM.price(t, ft()), c = contact();
    const row = (a, b, cls) => '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + a + '</span><span>' + BM.esc(b) + '</span></div>';
    $('#sum').innerHTML = row('Membership', t.name + ' · ' + t.freq) + row('Boat', [form.boat_name.value, form.boat_make.value].filter(Boolean).join(', ') + (form.boat_name.value || form.boat_make.value ? ' · ' : '') + ft() + ' ft') +
      row('Contact', c.known ? 'On file' + (c.first ? ' for ' + c.first : '') : [c.first + ' ' + c.last, c.phone, c.email].join(' · ')) +
      row('Location', [st.kept, form.address.value, form.city.value, form.slip.value && 'Slip ' + form.slip.value].filter(Boolean).join(', ')) +
      row('First wash, preferred', st.dates.map(nice).join(', ') + (form.flexible.checked ? ' (flexible)' : '')) +
      row('Per-wash equivalent', BM.money(p.per)) + row('Membership', BM.money(p.monthly) + ' / month', 'tot');
    const fc = BM.firstCharge(t, ft(), st.dates.slice().sort()[0]);
    $('#firstCharge').innerHTML = '<b>Payment.</b> Nothing is charged today. Your first wash is reserved, then confirmed once your first payment is made through Boatyard, our secure payment provider (we\'ll send you the request). ' +
      (fc ? 'If your first wash is ' + nice(st.dates.slice().sort()[0]) + ', your first charge is <b>' + BM.money(fc.amount) + '</b>' + (fc.washes > 1 ? ' for the ' + fc.washes + ' washes left in ' + fc.month : ' for that wash') + ' (we confirm the exact amount with your reserved date). ' : 'Your first charge covers the washes left in the month of your first wash, never more than one month\'s fee. ') +
      'After that, ' + BM.money(p.monthly) + ' is billed in advance on the 1st of each month until you cancel.';
  }

  function validate(n) {
    if (n === 1) { const v = ft(); if (!(v >= 10 && v <= 120)) return err('Enter your boat length in feet (10 to 120).'); }
    if (n === 2 && !st.tier) return err('Choose Silver, Gold or Platinum.');
    if (n === 3) {
      const c = contact();
      if (!c.known) {
        if (!c.first || !c.last) return err('Please add your first and last name.');
        if (digits(c.phone).length !== 10) return err('Please enter a 10-digit mobile number.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) return err('Please enter a valid email address.');
      }
    }
    if (n === 4) { if (!st.kept) return err('Tell us where the boat is kept.'); if (form.address.value.trim().length < 3) return err('Add the marina name or street address.'); }
    if (n === 5 && !st.dates.length && !form.flexible.checked) return err('Pick at least one day, or tick "I\'m flexible".');
    if (n === 6 && !form.terms.checked) return err('Please accept the membership terms to continue.');
    if (n === 6 && !form.billing_auth.checked) return err('Please authorize the monthly membership billing to continue.');
    return err('');
  }

  function fields() {
    const t = tierObj(), p = BM.price(t, ft()), c = contact(), s = BM.source();
    const f = {
      invite: st.invite ? st.invite.id : '', tier: t.name, length: String(ft()), per_wash: p.per.toFixed(2), monthly_estimate: p.monthly.toFixed(2),
      first_name: c.known ? (st.invite.first || '') : c.first, last_name: c.known ? '' : c.last, phone: c.known ? '' : digits(c.phone), email: c.known ? '' : c.email, contact_on_file: c.known ? 'yes' : 'no',
      boat_name: form.boat_name.value.trim(), boat_make: form.boat_make.value.trim(), kept: st.kept || '', address: form.address.value.trim(), city: form.city.value.trim(), slip: form.slip.value.trim(), access: form.access.value.trim(),
      preferred_dates: st.dates.join(','), flexible: form.flexible.checked ? 'yes' : 'no', terms: form.terms.checked ? 'accepted' : '', terms_version: TERMS_VERSION, billing_auth: form.billing_auth.checked ? 'authorized' : '',
      sms_consent: form.sms_consent.checked ? 'yes' : 'no', sms_consent_text: form.sms_consent.checked ? SMS_TEXT : '',
      source: st.invite ? 'invitation' : (s.utm_source || (s.gclid ? 'google_ads' : s.referrer ? 'referral:' + s.referrer : 'website')), utm_source: s.utm_source || '', utm_medium: s.utm_medium || '', utm_campaign: s.utm_campaign || '', referrer: s.referrer || '',
      submitted_at: new Date().toISOString()
    };
    f.payload = JSON.stringify(Object.assign({ v: 'BMVC1', started_at: st.startedAt, landing: s.landing || '' }, f));
    return f;
  }
  async function progress() {   // once contact details are in, so an unfinished enrollment can be followed up
    if (st.progressSent) return; st.progressSent = true;
    const c = contact(); const t = tierObj(); const s = BM.source();
    const f = { invite: st.invite ? st.invite.id : '', step: 'contact', tier: t ? t.name : '', length: String(ft()), first_name: c.known ? (st.invite.first || '') : c.first, phone: c.known ? '' : digits(c.phone), email: c.known ? '' : c.email, source: st.invite ? 'invitation' : (s.utm_source || 'website'), started_at: st.startedAt };
    f.payload = JSON.stringify(Object.assign({ v: 'BMVP1' }, f));
    try { await BM.submit('vessel-care-progress', f); } catch (e) { st.progressSent = false; }
  }

  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-next]')) { if (!validate(st.step)) return; if (st.step === 3) progress(); show(st.step + 1); }
    if (e.target.closest('[data-back]')) show(st.step - 1);
  });
  form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && st.step < 6) { e.preventDefault(); const b = $('.step.on [data-next]'); if (b) b.click(); } });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (!validate(6)) return; if (form['bot-field'].value) return;
    const b = $('#send'); b.disabled = true; b.textContent = 'Sending…';
    const f = fields();
    try {
      await BM.submit('vessel-care-enrollment', f);
      const txt = f.sms_consent === 'yes' ? 'by text' : 'by email';
      $('#doneText').textContent = 'Your ' + f.tier + ' membership is reserved. We\'re holding your first wash on the crew schedule now and will send the details ' + txt + ' in a few minutes, along with a secure request from Boatyard to set up your payment. Your first wash is confirmed as soon as that\'s complete.';
      try { sessionStorage.setItem('bm-enrolled', f.submitted_at); } catch (x) {}
      show(7);
    } catch (x) { b.disabled = false; b.textContent = 'Complete enrollment'; err('We couldn\'t send that just now. Please try again, or call (561) 810-9890.'); }
  });
  if (st.invite && st.invite.len) show(2, true);   // an invitation already knows the boat: start at the plan
}
