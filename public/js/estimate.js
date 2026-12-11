/* Estimate requests (Detailing & Ceramic Coating, Bottom Painting & Haul-Outs). Sent through Netlify Forms; the
   Command Center reads the payload, checks it and adds the request to Growth as a new lead. */
(function () {
  const f = document.getElementById('est'); if (!f) return;
  const err = f.querySelector('.err'), btn = f.querySelector('button[type=submit]'); btn.dataset.label = btn.textContent;
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); if (f['bot-field'].value) return;
    const v = (n) => (f[n] && f[n].value || '').trim();
    const services = [...f.querySelectorAll('input[name=svc]:checked')].map((x) => x.value);
    const phone = v('phone').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''), email = v('email');
    const say = (t) => { err.textContent = t; return false; };
    if (!services.length) return say('Choose at least one service.');
    if (!v('first_name')) return say('Please add your name.');
    if (phone.length !== 10) return say('Please enter a 10-digit phone number.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return say('That email doesn\'t look right.');
    const len = v('length'); if (!(+len >= 8 && +len <= 150)) return say('Enter your boat length in feet.');
    const d = { division: f.dataset.division, services, first_name: v('first_name'), last_name: v('last_name'), phone, email, length: len, boat_make: v('boat_make'), boat_year: v('boat_year'),
      kept: v('kept'), address: v('address'), city: v('city'), timing: v('timing'), last_paint: v('last_paint'), condition: v('condition'), contact_pref: v('contact_pref'), notes: v('notes').slice(0, 1000),
      submitted_at: new Date().toISOString() };
    Object.assign(d, BM.source());
    const fields = Object.assign({}, d, { services: services.join(', ') }); fields.payload = JSON.stringify(Object.assign({ v: 'BMQE1' }, d));
    btn.disabled = true; btn.textContent = 'Sending…'; err.textContent = '';
    try { await BM.submit(f.getAttribute('name'), fields); f.style.display = 'none'; const done = f.parentNode.querySelector('.done'); done.style.display = 'block'; done.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    catch (x) { btn.disabled = false; btn.textContent = btn.dataset.label; say('That didn\'t go through. Please try again, or call (561) 810-9890.'); }
  });
})();
