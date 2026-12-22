/* Shared by every page: menu, membership pricing, and the marketing source of each visit.
   Every price, discount, offer and terms version comes from window.BM_RULES (/js/rules.js), which build.py generates from
   src/data/membership-rules.json, a copy of the Command Center's web/shared/membership-rules.json. The build refuses to run if
   the two differ. Change the rules in the Command Center only. */
'use strict';
window.BM = (function () {
  const R = window.BM_RULES; const RT = R.tiers; const CUR = R.terms.versions[R.terms.current];
  const TIERS = [
    { id: 'silver', name: 'Silver', perFt: RT.silver.perFt, washesYear: RT.silver.washesPerMonth * 12, freeWashes: RT.silver.freeWashes, freq: 'One wash every calendar month', line: 'Essential monthly care', fit: 'For boats that are covered or used now and then.', step: 0, max: 1 },
    { id: 'gold', name: 'Gold', perFt: RT.gold.perFt, washesYear: RT.gold.washesPerMonth * 12, freeWashes: RT.gold.freeWashes, freq: 'Two washes every calendar month', line: 'Recommended', fit: 'For boats in the water and used regularly. Twice the care of Silver at a lower price per wash.', pop: true, step: 14, max: 3 },
    { id: 'platinum', name: 'Platinum', perFt: RT.platinum.perFt, washesYear: RT.platinum.washesPerMonth * 12, freeWashes: RT.platinum.freeWashes, freq: 'Four washes every calendar month', line: 'Our highest frequency', fit: 'For boats used often, or kept spotless at all times.', step: 7, max: 4 }
  ];
  const money = (n) => '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const r2 = (x) => Math.round(x * 100) / 100;
  const ONE_TIME = R.oneTime;   // one-time washes, $/ft
  const save = (t) => Math.round((1 - t.perFt / ONE_TIME.classic) * 100);   // per wash, against a Classic one-time wash
  /* Prepaid terms (Bryce, Dec 11 2026): % off the standard price, paid once for the term. Platinum prepaid isn't offered at launch.
     12-month prepaid members also get % off eligible detailing and ceramic coating. Same numbers as the Command Center (shared/vessel-care.js). */
  const PREPAY = {}; TIERS.forEach((t) => { PREPAY[t.id] = {}; if (R.prepaidOffered[t.id]) CUR.prepaidTerms.forEach((n) => { PREPAY[t.id][n] = R.prepaidPct[t.id][String(n)]; }); });   // only the terms offered now
  const ANNUAL = { silver: R.annualBenefits.silver, gold: R.annualBenefits.gold };
  const TERM = { monthly: 1, prepaid_6: 6, prepaid_12: 12 };   // terms 12F (Bryce, Dec 21 2026): monthly, six months or a year
  const offered = (t, term) => term === 1 || PREPAY[t.id][term] != null;
  function quote(t, ft, term) {   // what this plan costs on this billing option
    const per = r2(t.perFt * ft), monthly = r2(per * t.washesYear / 12);
    /* Launch offer: every new member's first month is free; they pay for their second month to start. Prepaid = 6 or 12 paid months + the free month. */
    if (term === 1 || !offered(t, term)) return { term: 1, per, monthly, washes: null, total: null, save: 0, pct: 0, eff: per, free: monthly, first: monthly, totalSave: monthly };
    const pct = PREPAY[t.id][term], washes = Math.round(t.washesYear * term / 12), full = r2(per * washes), total = r2(full * (1 - pct / 100));
    return { term, pct, per, monthly, washes, full, total, save: r2(full - total), eff: r2(total / washes), eq: r2(total / term), free: monthly, months: term + 1, regular: r2(full + monthly), totalSave: r2(full - total + monthly), eqAll: r2(total / (term + 1)) };
  }
  let billing = 'monthly';   // monthly by default: no large upfront commitment is ever preselected   // the billing preference shown on every plan card (the selector changes it)
  try { const b = new URLSearchParams(location.search).get('bill'); if (TERM[b]) billing = b; } catch (e) {}
  const getBilling = () => billing;
  function setBilling(v) { if (!TERM[v]) return; billing = v; document.querySelectorAll('input[name=billing]').forEach((x) => { x.checked = x.value === v; }); document.dispatchEvent(new CustomEvent('bm:billing', { detail: v })); }
  /* the one billing selector */
  function billingSelector() {
    return '<fieldset class="bill-sel"><legend>How would you like to pay?</legend><div class="bs-opts">' +
      [['monthly', 'Monthly', 'First month free · cancel anytime'], ['prepaid_6', 'Six months', '7 months of care · one payment'], ['prepaid_12', 'Yearly', '13 months of care · one payment']].filter(([v]) => v === 'monthly' || CUR.prepaidTerms.indexOf(TERM[v]) >= 0)
        .map(([v, a, b]) => '<label class="bs' + (v === 'prepaid_12' ? ' best' : '') + '"><input type="radio" name="billing" value="' + v + '"' + (v === billing ? ' checked' : '') + '><span><b>' + a + '</b><small>' + b + '</small></span></label>').join('') + '</div></fieldset>';
  }
  document.addEventListener('change', (e) => { if (e.target.name === 'billing') setBilling(e.target.value); });
  /* what a plan and billing option includes, in one line each */
  function perks(t, term) {
    const out = [];
    if (term === 12 && ANNUAL[t.id]) out.push(ANNUAL[t.id].detailing + '% off eligible detailing', ANNUAL[t.id].ceramic + '% off ceramic coating');
    else out.push(term === 1 ? '5% off eligible detailing after 60 days' : '5% off eligible detailing');   // monthly: after 60 paid days; prepaid: right away
    return out;
  }
  const forTerm = (n) => n === 12 ? 'for the year' : 'for ' + n + ' months';
  const price = (t, ft) => { const per = r2(t.perFt * ft); return { per, monthly: r2(per * t.washesYear / 12) }; };
  /* one plan card, used on the home page and as stage 1 of enrollment. `ft` 0 = no length yet. */
  function card(t, ft, o = {}) {
    const p = price(t, ft || 0); const sel = o.selected === t.id; const term = TERM[o.billing || billing] || 1; const q = ft ? quote(t, ft, term) : null; const ok = offered(t, term);
    const FQ = { silver: { w: [1, 0, 0, 0], big: 'Once a month', sub: '1 wash a month' }, gold: { w: [1, 0, 1, 0], big: 'Twice a month', sub: '2 washes a month' }, platinum: { w: [1, 1, 1, 1], big: '4 times a month', sub: '4 washes a month' } }[t.id];
    const fq = FQ ? '<div class="pc-fq"><div class="fq-w" aria-hidden="true">' + FQ.w.map((x, i) => '<i class="' + (x ? 'on' : '') + '"><small>Wk ' + (i + 1) + '</small></i>').join('') + '</div><b>' + FQ.big + '</b><span>' + FQ.sub + '</span></div>' : '<p class="pc-freq">' + t.freq + '</p>';
    const head = '<span class="pc-line">' + t.line + '</span><h3>' + t.name + '</h3>' + fq;
    let amt;
    if (!ft) amt = '<p class="pc-price"><b>$' + t.perFt + '</b><span>per foot, per wash</span></p><div class="pc-win pc-win-s"><span>New members</span><b>First month free</b></div><p class="pc-sub">Enter your boat length to see your price and your savings.</p>';
    else if (q.term > 1) amt = '<p class="pc-price"><b>' + money(q.total) + '</b><span> ' + forTerm(q.term) + '</span></p>' +
      '<p class="pc-pay">' + q.months + ' months of care · ' + money(q.eqAll) + ' a month</p>' +
      '<div class="pc-win"><span>' + (t.id === 'gold' && q.term === 12 ? 'Best value · ' : '') + 'You save</span><b>' + money(q.totalSave) + '</b><small>First month free ' + money(q.free) + ' + paying ' + forTerm(q.term) + ' ' + money(q.save) + '</small></div>';
    else amt = '<p class="pc-price"><b>' + money(p.monthly) + '</b><span>/month</span></p><div class="pc-win"><span>First month free · you save</span><b>' + money(p.monthly) + '</b></div><p class="pc-sub">' + money(p.per) + ' a wash · one-time wash ' + money(ONE_TIME.classic * ft) + '</p>' +
      (term > 1 && !ok ? '<p class="pc-note">Billed monthly. Prepaid isn\'t offered on Platinum.</p>' : '') +
      (term === 1 && PREPAY[t.id][12] ? (() => { const a = quote(t, ft, 12), b = PREPAY[t.id][6] != null ? quote(t, ft, 6) : null; return '<p class="pc-note">' + (b ? 'Pay for six months and save <b>' + money(b.save) + '</b>, or for the year and save <b>' + money(a.save) + '</b>' : 'Pay for the year and save <b>' + money(a.save) + '</b> more') + '</p>'; })() : '');
    const pk = ok ? perks(t, term) : []; amt += pk.length ? '<ul class="pc-perks">' + pk.map((x) => '<li>' + x + '</li>').join('') + '</ul>' : '';
    const act = o.button ? '<span class="pc-cta">' + (sel ? 'Selected' : 'Choose ' + t.name) + '</span>' : '<a class="btn ' + (t.pop ? 'btn-navy' : 'btn-line') + '" href="' + o.href(t) + '">Choose ' + t.name + '</a>';
    const inner = head + amt + '<p class="pc-fit">' + t.fit + '</p>' + act;
    return o.button ? '<button type="button" class="pc' + (t.pop ? ' rec' : '') + '" data-tier="' + t.id + '" aria-pressed="' + sel + '">' + inner + '</button>' : '<div class="pc' + (t.pop ? ' rec' : '') + '">' + inner + '</div>';
  }
  /* where the boat is kept: show the questions that fit (marina name and slip, or a street address) */
  const PLACE = {
    'Marina': ['Which marina?', 'e.g. Boynton Harbor Marina', true],
    'Private dock': ['What\'s the address of your home dock?', 'Street address', false],
    'Boat lift': ['What\'s the address where the lift is?', 'Street address', false],
    'Dry storage': ['Which dry storage facility?', 'e.g. Boynton Dry Stack', false],
    'Trailer': ['Where is the trailer parked?', 'Street address', false]
  };
  function place(form) {
    const box = form.querySelector('.place-fields'); if (!box) return;
    const set = () => { const r = form.querySelector('[name=kept]:checked'); if (!r) return; const p = PLACE[r.value] || PLACE.Marina; box.hidden = false;
      box.querySelector('[data-for-address]').textContent = p[0]; const a = form.address; a.placeholder = p[1]; a.autocomplete = p[2] ? 'off' : 'street-address';
      const slip = box.querySelector('[data-slip]'); if (slip) slip.hidden = !p[2]; };
    form.addEventListener('change', (e) => { if (e.target.name === 'kept') set(); }); set();
  }
  /* the boat-length control: type it, use − / +, or slide; every change updates prices right away */
  function lengths() {
    document.querySelectorAll('.lenctl').forEach((w) => {
      const inp = w.querySelector('input[type=number]'), rng = w.querySelector('.lc-range'); const lo = +w.dataset.min, hi = +w.dataset.max;
      const fire = () => inp.dispatchEvent(new Event('input', { bubbles: true }));
      const sync = () => { const v = parseFloat(inp.value); if (v >= lo && v <= hi) rng.value = Math.round(v); w.classList.toggle('has', v >= lo && v <= hi); };
      w.querySelectorAll('.lc-btn').forEach((b) => b.addEventListener('click', () => { const v = parseFloat(inp.value); const n = isNaN(v) ? 30 : Math.round(v) + +b.dataset.d; inp.value = Math.min(hi, Math.max(lo, n)); sync(); fire(); }));
      rng.addEventListener('input', () => { inp.value = rng.value; sync(); fire(); });
      inp.addEventListener('input', sync); inp.addEventListener('blur', () => { const v = parseFloat(inp.value); if (!isNaN(v) && (v < lo || v > hi)) { inp.value = Math.min(hi, Math.max(lo, Math.round(v))); sync(); fire(); } });
      sync();
    });
  }
  /* the first charge, collected before the first wash: the washes left in that calendar month on the plan's cadence,
     never more than one month's price. The Command Center recalculates it from the date actually reserved. */
  function firstCharge(t, ft) {   // launch offer: the first payment is one month's price, for the second month; the first month is free
    const p = price(t, ft); return { amount: p.monthly, free: p.monthly };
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
  const fillSel = () => document.querySelectorAll('[data-billsel]').forEach((x) => { if (!x.firstChild) x.innerHTML = billingSelector(); });
  fillSel(); document.addEventListener('DOMContentLoaded', fillSel);
  document.addEventListener('DOMContentLoaded', () => {
    source(); lengths();
    const b = document.querySelector('.menu-btn'), n = document.querySelector('.hdr nav');
    if (b && n) b.addEventListener('click', () => { const o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
    document.querySelectorAll('[data-year]').forEach((x) => { x.textContent = new Date().getFullYear(); });
    /* mobile enrollment button: out of the way wherever a form or the footer is on screen */
    const m = document.getElementById('mcta');
    if (m) {
      const p = location.pathname.replace(/\.html$/, '');
      if (/^\/(cancel|manage|thanks|terms|privacy)$/.test(p) || (() => { try { return sessionStorage.getItem('bm-enrolled'); } catch (e) { return null; } })()) m.remove();
      else {
        if (/vessel-care$/.test(p)) { m.href = '#join'; m.setAttribute('data-wl', '#join'); }
        const hide = new Set(); const upd = () => m.classList.toggle('off', hide.size > 0 || scrollY < 200);
        try { const io = new IntersectionObserver((es) => { es.forEach((e) => e.isIntersecting ? hide.add(e.target) : hide.delete(e.target)); upd(); });
          document.querySelectorAll('#join, #estimate, #plans, footer').forEach((x) => io.observe(x)); } catch (e) {}
        addEventListener('scroll', upd, { passive: true }); upd();
      }
    }
  });
  /* simple scroll reveal: sections and cards rise in as they come into view (off for reduced motion) */
  try { if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    const go = () => document.querySelectorAll('.ho-steps li, .wg-grid li, .po, .svc-c, .care-phone').forEach((el) => {
      if (el.closest('.hero')) return; const sib = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
      el.classList.add('rv'); el.style.transitionDelay = Math.min(sib, 5) * 70 + 'ms'; io.observe(el); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  } } catch (e) {}
  return { TIERS, ONE_TIME, PREPAY, ANNUAL, TERM, forTerm, quote, offered, perks, getBilling, setBilling, billingSelector, save, money, price, card, place, lengths, firstCharge, esc, source, submit };
})();
