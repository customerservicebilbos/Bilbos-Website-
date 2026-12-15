/* The new member offer card: first month free, the free washes per plan, and what the free month is worth once a length is typed.
   The length carries down to Your price (home) or the sign-up form (Vessel Care page). */
'use strict';
(function () {
  const inp = document.getElementById('offerFt'); if (!inp) return;
  const val = document.getElementById('offerVal'), go = document.getElementById('offerGo');
  const T = (id) => BM.TIERS.find((t) => t.id === id);
  let touched = false, plan = 'gold';
  const NAME = { silver: 'Silver', gold: 'Gold', platinum: 'Platinum' };
  try { const q = parseInt(new URLSearchParams(location.search).get('ft'), 10); if (q >= 10 && q <= 120) { inp.value = q; touched = true; } } catch (e) {}
  const draw = () => {
    const raw = parseFloat(inp.value), n = Math.round(raw);
    document.querySelectorAll('.ho-ex').forEach((x) => { if (n >= 10 && n <= 120) x.firstChild.textContent = x.firstChild.textContent.replace(/\d+ ft/, n + ' ft'); });
    if (!(n >= 10 && n <= 120)) { val.classList.remove('has'); val.innerHTML = inp.value ? 'Enter a length from 10 to 120 feet.' : 'Enter your length to see what your free month is worth.'; return; }
    const g = BM.price(T(plan), n).monthly;
    val.innerHTML = '<span class="oc-k">Your free month on ' + NAME[plan] + ', ' + n + ' ft</span><b class="oc-amt">' + BM.money(g) + '</b>';
    val.classList.add('has');
    document.querySelectorAll('[data-ho=pay],[data-ho=save]').forEach((x) => { x.textContent = BM.money(g); });
    go.href = '/vessel-care?plan=' + plan + '&ft=' + n + '#join';
    const mc = document.getElementById('mcta'); if (mc && !/#join$/.test(location.pathname) && mc.getAttribute('href').indexOf('/vessel-care') === 0) mc.href = '/vessel-care?plan=' + plan + '&ft=' + n + '#join';
    if (touched) ['ft', 'len'].forEach((id) => { const f = document.getElementById(id); if (f && f.value !== String(n)) { f.value = n; f.dispatchEvent(new Event('input')); } });
  };
  inp.addEventListener('input', () => { touched = true; draw(); });
  document.querySelectorAll('.oc-plans [data-plan]').forEach((b) => b.addEventListener('click', () => { plan = b.dataset.plan;
    document.querySelectorAll('.oc-plans [data-plan]').forEach((x) => { const on = x === b; x.setAttribute('aria-checked', String(on)); x.classList.toggle('g', on); });
    if (!inp.value) val.innerHTML = 'Enter your length to see what your free month on ' + NAME[plan] + ' is worth.'; draw(); }));
  document.querySelectorAll('[data-oc]').forEach((b) => b.addEventListener('click', () => { touched = true;
    inp.value = Math.max(10, Math.min(120, (parseInt(inp.value, 10) || 35) + parseInt(b.dataset.oc, 10))); draw(); }));
  try { if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem('bm-boot')) { document.getElementById('offer').classList.add('boot'); sessionStorage.setItem('bm-boot', '1'); } } catch (e) {}
  draw();
  go.addEventListener('click', (e) => {
    const j = document.getElementById('join'), len = document.getElementById('len'), plans = document.getElementById('plans');
    const t = j && len ? j : plans; if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation(); touched = true; draw();
    const land = () => { if (t === j) { const c = document.querySelector('#pick [data-tier=' + plan + ']'); if (c && c.getAttribute('aria-pressed') !== 'true') c.click(); }
      scrollTo({ top: t.getBoundingClientRect().top + scrollY - (t === j ? 72 : 0), behavior: window.BMwater ? 'instant' : 'smooth' }); };
    if (window.BMwater) window.BMwater(land); else land(); }, true);
})();
