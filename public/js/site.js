/* Shared by every page: menu, membership pricing, and the marketing source of each visit.
   Pricing matches the Command Center exactly (Operations → Vessel Care → Tiers, Dec 2026). Change it there and here together. */
'use strict';
window.BM = (function () {
  const TIERS = [
    { id: 'silver', name: 'Silver', perFt: 8, washesYear: 12, freq: 'One wash a month', short: 'Monthly' },
    { id: 'gold', name: 'Gold', perFt: 7, washesYear: 26, freq: 'A wash every 14 days', short: 'Every 2 weeks', pop: true },
    { id: 'platinum', name: 'Platinum', perFt: 6, washesYear: 48, freq: 'Four washes a calendar month', short: 'Weekly' }
  ];
  const money = (n) => '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const price = (t, ft) => { const per = Math.round(t.perFt * ft * 100) / 100; return { per, monthly: Math.round(per * t.washesYear / 12 * 100) / 100 }; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* where this visitor came from: kept for the session so an enrollment carries its original source */
  function source() {
    let s = null; try { s = JSON.parse(sessionStorage.getItem('bm-src') || 'null'); } catch (e) {}
    const q = new URLSearchParams(location.search); const pick = (k) => (q.get(k) || '').slice(0, 80);
    if (!s || q.get('utm_source') || q.get('src')) {
      let ref = ''; try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
      if (ref && /bilbosmarine\.com$|netlify\.app$/.test(ref)) ref = '';
      s = { utm_source: pick('utm_source') || pick('src'), utm_medium: pick('utm_medium'), utm_campaign: pick('utm_campaign'), gclid: q.get('gclid') ? 'yes' : '', referrer: ref, landing: location.pathname, at: new Date().toISOString() };
      try { sessionStorage.setItem('bm-src', JSON.stringify(s)); } catch (e) {}
    }
    return s;
  }
  async function submit(form, data) {   // Netlify Forms: a URL-encoded POST to the site itself
    const body = new URLSearchParams(Object.assign({ 'form-name': form }, data)).toString();
    const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
    if (!r.ok) throw new Error('The form could not be sent (' + r.status + ').');
    return true;
  }
  document.addEventListener('DOMContentLoaded', () => {
    source();
    const b = document.querySelector('.menu-btn'), n = document.querySelector('.hdr nav');
    if (b && n) b.addEventListener('click', () => { const o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
    document.querySelectorAll('[data-year]').forEach((x) => { x.textContent = new Date().getFullYear(); });
  });
  return { TIERS, money, price, esc, source, submit };
})();
