/* Site experience layer (Dec 14): pressed buttons burst like a bubble, cards squish, sections glide in, bubbles rise in the hero.
   Purely visual: never changes forms, links or data. Everything is skipped when the visitor prefers reduced motion. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  document.documentElement.classList.add('fx');

  /* 1. buttons: swell, then pop like a soap bubble (a thin film ring in the button's own shape), then re-form */
  var BURST = '.btn, .pc-cta';
  var SQUISH = '.pc, .bs span, .divs a, .lc-btn';
  function burst(btn) {
    if (btn.classList.contains('fx-burst')) return;
    var r = btn.getBoundingClientRect(), cs = getComputedStyle(btn);
    var ring = document.createElement('span'); ring.className = 'fx-film';
    ring.style.left = r.left + 'px'; ring.style.top = r.top + 'px'; ring.style.width = r.width + 'px'; ring.style.height = r.height + 'px';
    ring.style.borderRadius = cs.borderRadius;
    document.body.appendChild(ring); setTimeout(function () { ring.remove(); }, 950);
    btn.classList.add('fx-burst');
    setTimeout(function () { btn.classList.remove('fx-burst'); btn.classList.add('fx-reform'); setTimeout(function () { btn.classList.remove('fx-reform'); }, 620); }, 520);
  }
  function squish(el) {
    el.classList.remove('fx-press'); void el.offsetWidth; el.classList.add('fx-press');
    setTimeout(function () { el.classList.remove('fx-press'); }, 560);
  }
  /* page links: a boat runs across and its wake washes over the page, then reveals the next page */
  function pageLink(e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented) return null;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
    var href = a.getAttribute('href') || ''; if (!href || href.charAt(0) === '#' || /^(tel|mailto|sms|javascript):/i.test(href)) return null;
    var url; try { url = new URL(href, location.href); } catch (er) { return null; }
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return null;
    return url;
  }
  document.addEventListener('click', function (e) {
    var url = pageLink(e);
    if (url) { e.preventDefault(); var isBtn = e.target.closest(BURST); if (isBtn) burst(isBtn); sail(url.href, isBtn ? 260 : 0); return; }
    var b = e.target.closest && e.target.closest(BURST);
    if (b && !b.disabled) {
      burst(b);
      return;
    }
    var s = e.target.closest && e.target.closest(SQUISH); if (s) squish(s);
  });


  /* page transition: a small boat drives up the screen and the whole page ripples like water, then the next page settles */
  var turb = document.getElementById('fx-turb'), disp = document.getElementById('fx-disp');
  var RIPPLE = 'main, .hdr, .ftr';
  var filt = document.getElementById('fx-water'), flood = document.getElementById('fx-flood');
  /* only a band of the page ripples: the strip the wake is passing over (keeps it at full frame rate) */
  function band(topPx, heightPx, strength) {
    var m = document.querySelector('main'); if (!filt || !m || !disp || !turb) return;
    var r = m.getBoundingClientRect(), vh = window.innerHeight, w = String(Math.ceil(r.width + 40));
    filt.setAttribute('filterUnits', 'userSpaceOnUse'); filt.setAttribute('primitiveUnits', 'userSpaceOnUse');
    filt.setAttribute('x', '-20'); filt.setAttribute('width', w);                       // whole screen stays drawn
    filt.setAttribute('y', String(Math.floor(-r.top - 20))); filt.setAttribute('height', String(Math.ceil(vh + 40)));
    var by = String(Math.round(topPx - r.top)), bh = String(Math.max(1, Math.round(heightPx)));
    [turb, disp, flood].forEach(function (el) { if (!el) return; el.setAttribute('x', '-20'); el.setAttribute('width', w); el.setAttribute('y', by); el.setAttribute('height', bh); });   // only this strip ripples
    disp.setAttribute('scale', (Math.round(strength * 2) / 2).toFixed(1));
  }
  function setRipple(on) { var m = document.querySelector('main'); if (m) m.style.filter = on ? 'url(#fx-water)' : ''; }
  function boatRun(dur) {   // the boat and its wake, bottom to top
    var layer = document.createElement('div'); layer.className = 'fx-boatlayer'; layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = '<div class="fx-craft"><img class="fx-wakeimg" src="/assets/fx-wake.svg" alt=""><img class="fx-tboat" src="/assets/fx-boat-top.svg" alt=""></div>';
    document.body.appendChild(layer);
    var craft = layer.firstChild, vh = window.innerHeight;
    craft.style.left = (window.innerWidth < 700 ? 62 : 68) + '%';
    craft.animate([{ transform: 'translate(-50%,' + (vh + 40) + 'px) rotate(-3deg)' }, { transform: 'translate(-50%,' + (vh * 0.45) + 'px) rotate(2deg)', offset: .55 }, { transform: 'translate(-50%,' + (-vh * 0.9 - 260) + 'px) rotate(-2deg)' }],
      { duration: dur, easing: 'cubic-bezier(.4,.05,.3,1)', fill: 'forwards' });
    return layer;
  }
  function sail(href, delay) {
    try { sessionStorage.setItem('fx-sea', '1'); } catch (er) {}
    setTimeout(function () {
      var dur = 1250, layer = boatRun(dur), craft = layer.firstChild, vh = window.innerHeight, t0 = performance.now(), gone = false;
      setRipple(true);
      (function frame(now) {
        if (gone) return;
        var k = Math.min(1, (now - t0) / dur), cr = craft.getBoundingClientRect();
        var top = cr.top + cr.height * 0.6, h = Math.min(vh * 0.42, Math.max(0, vh - top));   // the strip just behind the boat
        band(top, h, 16 * Math.min(1, k * 3));
        if (k < 1) requestAnimationFrame(frame);
      })(t0);
      setTimeout(function () { gone = true; location.href = href; }, dur - 60);
    }, delay);
  }
  function arrive() {   // the tail of the wake rolls up through the new page and settles
    var root = document.documentElement; if (!root.classList.contains('fx-arrive')) return;
    try { sessionStorage.removeItem('fx-sea'); } catch (er) {}
    var vh = window.innerHeight, dur = 900, t0 = performance.now();
    band(vh * 0.55, vh * 0.45, 14); setRipple(true); root.classList.remove('fx-arrive');
    (function frame(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      band(vh * (0.55 - 0.95 * e), vh * 0.45, 14 * (1 - e));
      if (k < 1) requestAnimationFrame(frame); else setRipple(false);
    })(t0);
  }
  arrive();
  window.addEventListener('pageshow', function (ev) { if (ev.persisted) { document.querySelectorAll('.fx-boatlayer').forEach(function (x) { x.remove(); }); setRipple(false);  } });

  /* 2. sections and cards glide in as they scroll into view */
  var items = document.querySelectorAll('main section .wrap > *, .pc, .divs > a, .po, .steps3 li, .faq details');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('fx-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el, i) {
      var r = el.getBoundingClientRect(); if (r.top < window.innerHeight) return;
      el.classList.add('fx-up'); el.style.transitionDelay = ((i % 4) * 70) + 'ms'; io.observe(el);
    });
  }

  /* 3. bubbles drifting up across the whole page (a light fixed layer, transforms only) */
  var layer = document.createElement('div'); layer.className = 'fx-rise fx-rise-all'; layer.setAttribute('aria-hidden', 'true');
  var count = window.innerWidth < 700 ? 12 : 22;
  for (var i = 0; i < count; i++) {
    var bb = document.createElement('span'); var sz = 5 + Math.random() * 18;
    bb.style.width = bb.style.height = sz + 'px'; bb.style.left = (Math.random() * 100) + '%';
    bb.style.animationDuration = (12 + Math.random() * 14) + 's'; bb.style.animationDelay = (-Math.random() * 26) + 's';
    bb.style.opacity = (0.35 + Math.random() * 0.45).toFixed(2);
    layer.appendChild(bb);
  }
  document.body.appendChild(layer);
})();
