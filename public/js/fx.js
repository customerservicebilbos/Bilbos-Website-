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
    document.body.appendChild(ring); setTimeout(function () { ring.remove(); }, 700);
    btn.classList.add('fx-burst');
    setTimeout(function () { btn.classList.remove('fx-burst'); btn.classList.add('fx-reform'); setTimeout(function () { btn.classList.remove('fx-reform'); }, 420); }, 380);
  }
  function squish(el) {
    el.classList.remove('fx-press'); void el.offsetWidth; el.classList.add('fx-press');
    setTimeout(function () { el.classList.remove('fx-press'); }, 560);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest(BURST);
    if (b && !b.disabled) {
      burst(b);
      /* a link to another page waits for the pop before the page changes */
      var a = b.tagName === 'A' ? b : null;
      if (a && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && (!a.target || a.target === '_self')) {
        var href = a.getAttribute('href') || '';
        if (href && href.charAt(0) !== '#' && !/^(tel|mailto|sms):/i.test(href)) {
          var url; try { url = new URL(href, location.href); } catch (er) { url = null; }
          if (url && url.origin === location.origin && !(url.pathname === location.pathname && url.hash)) { e.preventDefault(); setTimeout(function () { location.href = url.href; }, 340); }
        }
      }
      return;
    }
    var s = e.target.closest && e.target.closest(SQUISH); if (s) squish(s);
  });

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

  /* 3. bubbles drifting up through the hero */
  var hero = document.querySelector('.hero, .vc-hero, .dv-hero, .pg-h');
  if (hero) {
    var layer = document.createElement('div'); layer.className = 'fx-rise'; layer.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 16; i++) {
      var bb = document.createElement('span'); var sz = 6 + Math.random() * 22;
      bb.style.width = bb.style.height = sz + 'px'; bb.style.left = (45 + Math.random() * 55) + '%';
      bb.style.animationDuration = (9 + Math.random() * 10) + 's'; bb.style.animationDelay = (-Math.random() * 18) + 's';
      layer.appendChild(bb);
    }
    hero.insertBefore(layer, hero.firstChild);
  }
})();
