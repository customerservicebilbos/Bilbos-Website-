/* Estimate requests (Detailing & Ceramic Coating, Bottom Painting & Haul-Outs). Sent through Netlify Forms; the
   Command Center reads the payload, checks it and adds the request to Growth as a new lead. */
(function () {
  const f = document.getElementById('est'); if (!f) return;
  BM.place(f);
  /* the hull / topside / full vessel question belongs to the three detailing packages only, not to Ceramic Coating */
  const PKGS = ['Clean & Protect', 'Correct & Protect', 'Restore & Protect']; const aq = document.getElementById('areaQ');
  const syncArea = () => { if (!aq) return; const v = (f.querySelector('input[name=pkg]:checked') || {}).value; const need = PKGS.includes(v); aq.hidden = !need; if (!need) aq.querySelectorAll('input').forEach((x) => { x.checked = false; }); };
  f.addEventListener('change', syncArea);
  f.addEventListener('change', () => { f.querySelectorAll('.ferr').forEach((x) => x.remove()); f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid')); f.querySelector('.err').textContent = ''; });
  /* a package chosen on the page (or in a link, ?pkg=Correct%20%26%20Protect) is already selected in the form */
  const pick = (name) => { const r = [...f.querySelectorAll('input[name=pkg]')].find((x) => x.value === name); if (r) { r.checked = true; syncArea(); } return !!r; };
  try { const q = new URLSearchParams(location.search); if (q.get('pkg')) pick(q.get('pkg')); const a = q.get('area'); if (a) { const r = [...f.querySelectorAll('input[name=area]')].find((x) => x.value === a); if (r) r.checked = true; } } catch (x) {}
  syncArea();
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-pkg]'); if (!b) return; e.preventDefault(); if (pick(b.dataset.pkg)) { const el = f.querySelector('input[name=pkg]:checked'); document.getElementById('estimate').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => el.focus({ preventScroll: true }), 400); } });
  const err = f.querySelector('.err'), btn = f.querySelector('button[type=submit]'); btn.dataset.label = btn.textContent;
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); if (f['bot-field'].value) return;
    const v = (n) => (f[n] && f[n].value || '').trim();
    const pkgEl = f.querySelector('input[name=pkg]'); const pkg = v('pkg'), area = v('area');
    const services = pkgEl ? (pkg ? [pkg] : []) : [...f.querySelectorAll('input[name=svc]:checked')].map((x) => x.value);
    const phone = v('phone').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''), email = v('email');
    const inl = (el, m) => { document.querySelectorAll('.ferr').forEach((x) => x.remove()); if (!el || !m) return; const host = el.closest('label.f') || el.closest('fieldset.choice') || el.closest('.lenctl') || el.closest('.dates') || el.closest('label.agree') || el; const p = document.createElement('p'); p.className = 'ferr'; p.textContent = m; host.insertAdjacentElement('afterend', p); };
    const say = (t, field) => { f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid')); err.textContent = t; inl(null);
      const el = field && f.querySelector(field); if (el) { el.setAttribute('aria-invalid', 'true'); inl(el, t); el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } return false; };
    const len = v('length');
    if (pkgEl && !pkg) return say('Please choose a service. If you\'re not sure, choose "Not sure yet".', '[name=pkg]');
    if (pkgEl && PKGS.includes(pkg) && !area) return say('Please choose the hull, the topside or the full vessel.', '[name=area]');
    if (!services.length) return say('Please choose at least one service you\'d like us to look at.', '[name=svc]');
    if (!(+len >= 8 && +len <= 150)) return say('Please tell us how long your boat is, in feet.', '[name=length]');
    if (!f.querySelector('[name=kept]:checked')) return say('Please tell us where you keep your boat.', '[name=kept]');
    if (!v('first_name')) return say('Please tell us your first name.', '[name=first_name]');
    if (phone.length !== 10) return say('Please enter a 10-digit phone number, for example (561) 555-0123.', '[name=phone]');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return say('Please check your email address. It should look like name@example.com.', '[name=email]');
    const d = { division: f.dataset.division, services, package: pkgEl ? pkg : '', area: pkgEl ? area : '', first_name: v('first_name'), last_name: v('last_name'), phone, email, length: len, boat_make: v('boat_make'), boat_year: v('boat_year'),
      kept: v('kept'), address: v('address'), city: v('city'), timing: v('timing'), last_paint: v('last_paint'), condition: v('condition'), contact_pref: v('contact_pref'), notes: v('notes').slice(0, 1000),
      submitted_at: new Date().toISOString() };
    Object.assign(d, BM.source());
    const fields = Object.assign({}, d, { services: services.join(', ') }); fields.payload = JSON.stringify(Object.assign({ v: 'BMQE1' }, d));
    btn.disabled = true; btn.textContent = 'Sending…'; err.textContent = '';
    try { await BM.submit(f.getAttribute('name'), fields); f.style.display = 'none'; const done = f.parentNode.querySelector('.done'); done.style.display = 'block'; done.focus({ preventScroll: true }); done.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    catch (x) { btn.disabled = false; btn.textContent = btn.dataset.label; say('That didn\'t go through. Please try again, or call (561) 810-9890.'); }
  });
})();
