/* Shared by every page: menu, membership pricing, and the marketing source of each visit.
   Pricing matches the Command Center exactly (monthly membership, billed in advance on the 1st, Dec 2026). Change it there and here together. */
'use strict';
window.BM = (function () {
  const TIERS = [
    { id: 'silver', name: 'Silver', perFt: 8, washesYear: 12, freq: 'One wash a month', line: 'Essential monthly care', fit: 'For boats that are covered or used now and then.', step: 0, max: 1 },
    { id: 'gold', name: 'Gold', perFt: 7, washesYear: 26, freq: 'A wash every 14 days', line: 'Recommended', fit: 'For boats in the water and used regularly. Twice the care of Silver at a lower price per wash.', pop: true, step: 14, max: 3 },
    { id: 'platinum', name: 'Platinum', perFt: 6, washesYear: 48, freq: 'Four washes every calendar month', line: 'Our highest frequency', fit: 'For boats used often, or kept spotless at all times.', step: 7, max: 4 }
  ];
  const money = (n) => '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const r2 = (x) => Math.round(x * 100) / 100;
  const ONE_TIME = { classic: 10, premium: 15 };   // one-time washes, $/ft (Dec 2026)
  const save = (t) => Math.round((1 - t.perFt / ONE_TIME.classic) * 100);   // per wash, against a Classic one-time wash
  const price = (t, ft) => { const per = r2(t.perFt * ft); return { per, monthly: r2(per * t.washesYear / 12) }; };
  /* one plan card, used on the home page and as stage 1 of enrollment. `ft` 0 = no length yet. */
  function card(t, ft, o = {}) {
    const p = price(t, ft || 0); const sel = o.selected === t.id;
    const head = '<span class="pc-line">' + t.line + '</span><h3>' + t.name + '</h3><p class="pc-freq">' + t.freq + '</p>';
    const amt = ft ? '<p class="pc-price"><b>' + money(p.monthly) + '</b><span>/month</span></p><p class="pc-sub">' + money(p.per) + ' per wash · <span class="pc-save">save ' + save(t) + '%</span> vs a ' + money(ONE_TIME.classic * ft) + ' one-time wash</p>'
      : '<p class="pc-price"><b>$' + t.perFt + '</b><span>per foot, per wash</span></p><p class="pc-sub">Enter your boat length to see your monthly price.</p>';
    const act = o.button ? '<span class="pc-cta">' + (sel ? 'Selected' : 'Choose ' + t.name) + '</span>' : '<a class="btn ' + (t.pop ? 'btn-navy' : 'btn-line') + '" href="' + o.href(t) + '">Choose ' + t.name + '</a>';
    const inner = head + amt + '<p class="pc-fit">' + t.fit + '</p>' + act;
    return o.button ? '<button type="button" class="pc' + (t.pop ? ' rec' : '') + '" data-tier="' + t.id + '" aria-pressed="' + sel + '">' + inner + '</button>' : '<div class="pc' + (t.pop ? ' rec' : '') + '">' + inner + '</div>';
  }
  /* the first charge, collected before the first wash: the washes left in that calendar month on the plan's cadence,
     never more than one month's fee. The Command Center recalculates it from the date actually reserved. */
  function firstCharge(t, ft, firstIso) {
    const p = price(t, ft); if (!firstIso) return null;
    const d = new Date(firstIso + 'T12:00:00Z'); const m = d.getUTCMonth(); let n = 1;
    while (t.step && n < t.max) { d.setUTCDate(d.getUTCDate() + t.step); if (d.getUTCMonth() !== m) break; n++; }
    return { washes: n, amount: Math.min(p.monthly, r2(n * p.per)), month: new Date(firstIso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' }) };
  }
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
    /* mobile enrollment button: out of the way wherever a form or the footer is on screen */
    const m = document.getElementById('mcta');
    if (m) {
      const p = location.pathname.replace(/\.html$/, '');
      if (/^\/(cancel|manage|thanks|terms|privacy)$/.test(p) || (() => { try { return sessionStorage.getItem('bm-enrolled'); } catch (e) { return null; } })()) m.remove();
      else {
        if (/vessel-care$/.test(p)) { m.textContent = 'Choose my membership'; m.href = '#join'; }
        const hide = new Set(); const upd = () => m.classList.toggle('off', hide.size > 0 || scrollY < 200);
        try { const io = new IntersectionObserver((es) => { es.forEach((e) => e.isIntersecting ? hide.add(e.target) : hide.delete(e.target)); upd(); });
          document.querySelectorAll('#join, #estimate, footer, .hero .calc').forEach((x) => io.observe(x)); } catch (e) {}
        addEventListener('scroll', upd, { passive: true }); upd();
      }
    }
  });
  return { TIERS, ONE_TIME, save, money, price, card, firstCharge, esc, source, submit };
})();
