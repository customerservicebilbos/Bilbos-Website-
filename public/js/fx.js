/* Site experience layer (Dec 14): bubble pop on taps, sections that glide in, rising bubbles in the hero.
   Purely visual: never changes forms, links or data. Everything is skipped when the visitor prefers reduced motion. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  document.documentElement.classList.add('fx');

  /* 1. bubble pop wherever a button, plan, billing option or link-card is tapped */
  var TAPPABLE = '.btn, button, .pc, .bs span, .divs a, .lc-btn, .hdr nav a, .faq summary, .date, .ch span, .ck span';
  function pop(x, y) {
    var n = 9;
    for (var i = 0; i < n; i++) {
      var b = document.createElement('span'); b.className = 'fx-bub';
      var ang = (Math.PI * 2 * i) / n + Math.random() * 0.6, dist = 34 + Math.random() * 38, size = 6 + Math.random() * 12;
      b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = b.style.height = size + 'px';
      b.style.setProperty('--dx', Math.cos(ang) * dist + 'px'); b.style.setProperty('--dy', Math.sin(ang) * dist - 18 + 'px');
      b.style.animationDelay = (Math.random() * 60) + 'ms';
      document.body.appendChild(b); setTimeout(function (el) { return function () { el.remove(); }; }(b), 900);
    }
    var r = document.createElement('span'); r.className = 'fx-ring'; r.style.left = x + 'px'; r.style.top = y + 'px';
    document.body.appendChild(r); setTimeout(function () { r.remove(); }, 650);
  }
  document.addEventListener('pointerdown', function (e) {
    var t = e.target.closest && e.target.closest(TAPPABLE); if (!t) return;
    pop(e.clientX, e.clientY);
  }, { passive: true });
  document.addEventListener('keydown', function (e) {   // keyboard users get the same pop at the focused control
    if (e.key !== 'Enter' && e.key !== ' ') return; var t = document.activeElement; if (!t || !t.matches || !t.matches(TAPPABLE)) return;
    var r = t.getBoundingClientRect(); pop(r.left + r.width / 2, r.top + r.height / 2);
  });

  /* 2. sections and cards glide in as they scroll into view */
  var items = document.querySelectorAll('main section .wrap > *, .pc, .divs > a, .po, .steps3 li, .faq details');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('fx-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el, i) {
      var r = el.getBoundingClientRect(); if (r.top < window.innerHeight) return;   // already on screen: show as is
      el.classList.add('fx-up'); el.style.transitionDelay = ((i % 4) * 70) + 'ms'; io.observe(el);
    });
  }

  /* 3. bubbles drifting up through the hero */
  var hero = document.querySelector('.hero, .vc-hero, .dv-hero, .pg-h');
  if (hero) {
    var layer = document.createElement('div'); layer.className = 'fx-rise'; layer.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 16; i++) {
      var b = document.createElement('span'); var s = 6 + Math.random() * 22;
      b.style.width = b.style.height = s + 'px'; b.style.left = (45 + Math.random() * 55) + '%';
      b.style.animationDuration = (9 + Math.random() * 10) + 's'; b.style.animationDelay = (-Math.random() * 18) + 's';
      layer.appendChild(b);
    }
    hero.insertBefore(layer, hero.firstChild);
  }
})();
