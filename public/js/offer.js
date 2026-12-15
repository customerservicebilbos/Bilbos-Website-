/* The new member offer card: type a length, see the free month in dollars, claim it. Used on the home page and the Vessel Care page. */
'use strict';
(function () {
  if (!document.getElementById('offerFt')) return;
  let touched = false;   // the sign-up form is only filled once the visitor uses the card
  try { const q = parseInt(new URLSearchParams(location.search).get('ft'), 10); if (q >= 10 && q <= 120) document.getElementById('offerFt').value = q; } catch (e) {}

  const inp = document.getElementById('offerFt'), val = document.getElementById('offerVal'), all = document.getElementById('offerAll'), go = document.getElementById('offerGo');
  const T = (id) => BM.TIERS.find((t) => t.id === id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = 0, raf = 0, first = true;
  const roll = (to) => {   // the free month rolls up to its amount: from $0 on the first visit, then from the last amount
    cancelAnimationFrame(raf);
    let seen = false; try { seen = !!sessionStorage.getItem('bm-boot'); } catch (e) {}
    if (calm || (first && seen)) { shown = to; val.textContent = BM.money(to); first = false; return; }
    const from = first ? 0 : shown, dur = first ? 1100 : 420, t0 = performance.now(), delay = first ? 450 : 0; first = false;
    try { sessionStorage.setItem('bm-boot', '1'); } catch (e) {}
    const step = (now) => { const k = Math.min(1, Math.max(0, (now - t0 - delay) / dur)), e = 1 - Math.pow(1 - k, 3); shown = from + (to - from) * e;
      val.textContent = k < 1 ? '$' + shown.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : BM.money(to); if (k < 1) raf = requestAnimationFrame(step); else shown = to; };
    raf = requestAnimationFrame(step); };
  try { if (!calm && !sessionStorage.getItem('bm-boot')) document.getElementById('offer').classList.add('boot'); } catch (e) {}
  const draw = () => { const n = Math.max(10, Math.min(120, Math.round(parseFloat(inp.value) || 0)));
    if (!(parseFloat(inp.value) >= 10)) { val.textContent = '—'; all.textContent = 'Enter a length from 10 to 120 feet.'; return; }
    const target = BM.price(T('gold'), n).monthly; roll(target);
    document.querySelectorAll('[data-ho=pay],[data-ho=save]').forEach((x) => { x.textContent = BM.money(target); });
    document.querySelectorAll('.ho-ex').forEach((x) => { x.firstChild.textContent = x.firstChild.textContent.replace(/\d+ ft/, n + ' ft'); });
    all.textContent = 'On Silver ' + BM.money(BM.price(T('silver'), n).monthly) + ' · on Platinum ' + BM.money(BM.price(T('platinum'), n).monthly);
    go.href = '/vessel-care?plan=gold&ft=' + n + '#join';
    ['ft', 'len'].forEach((id) => { if (id === 'len' && !touched) return; const f = document.getElementById(id); if (f && f.value !== String(n)) { f.value = n; f.dispatchEvent(new Event('input')); } }); };
  inp.addEventListener('input', () => { touched = true; draw(); });
  document.querySelectorAll('[data-oc]').forEach((b) => b.addEventListener('click', () => { touched = true; inp.value = Math.max(10, Math.min(120, (parseInt(inp.value, 10) || 35) + parseInt(b.dataset.oc, 10))); draw(); }));
  draw();

  /* on the Vessel Care page the sign-up form is right below: fill it in and go there instead of reloading */
  go.addEventListener('click', (e) => {
    const j = document.getElementById('join'), len = document.getElementById('len'), plans = document.getElementById('plans');
    const t = j && len ? j : plans; if (!t) return;   // Vessel Care page: the sign-up form; home page: Your price
    e.preventDefault(); e.stopImmediatePropagation(); touched = true; draw();
    const land = () => { if (t === j) { const g = document.querySelector('#pick [data-tier=gold]'); if (g && g.getAttribute('aria-pressed') !== 'true') g.click(); }
      scrollTo({ top: t.getBoundingClientRect().top + scrollY - (t.id === 'join' ? 72 : 0), behavior: window.BMwater ? 'instant' : 'smooth' }); };
    if (window.BMwater) window.BMwater(land); else land(); }, true);
})();
