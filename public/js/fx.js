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


  /* the sea layer: water with a foamy wake edge, and the boat riding that edge */
  function makeSea() {
    var sea = document.createElement('div'); sea.className = 'fx-sea'; sea.setAttribute('aria-hidden', 'true');
    sea.innerHTML = '<div class="fx-water"></div><div class="fx-wake"></div><img class="fx-boat" src="/assets/fx-boat.svg" alt="">';
    document.body.appendChild(sea); return sea;
  }
  function run(sea, from, to, dur, done) {   // move the wake edge (and boat) from x% to x%, covering or uncovering the water behind it
    var water = sea.querySelector('.fx-water'), wake = sea.querySelector('.fx-wake'), boat = sea.querySelector('.fx-boat');
    var covering = from === 0 && to === 100 && !sea.dataset.covered;
    var ease = 'cubic-bezier(.45,.05,.25,1)';
    var clipA = covering ? 'inset(0 100% 0 0)' : 'inset(0 0 0 0%)', clipB = covering ? 'inset(0 0% 0 0)' : 'inset(0 0 0 100%)';
    water.animate([{ clipPath: clipA }, { clipPath: clipB }], { duration: dur, easing: ease, fill: 'forwards' });
    var vw = window.innerWidth, bw = boat.getBoundingClientRect().width || 220;
    wake.animate([{ transform: 'translateX(' + (-40) + 'px)' }, { transform: 'translateX(' + (vw + 40) + 'px)' }], { duration: dur, easing: ease, fill: 'forwards' });
    var anim = boat.animate([{ transform: 'translateX(' + (-bw * 0.35) + 'px) rotate(-2deg)' }, { transform: 'translateX(' + (vw * 0.5 - bw * 0.35) + 'px) rotate(1deg)', offset: 0.5 }, { transform: 'translateX(' + (vw - bw * 0.35) + 'px) rotate(-1deg)' }],
      { duration: dur, easing: ease, fill: 'forwards' });
    anim.onfinish = done;
  }
  function sail(href, delay) {
    try { sessionStorage.setItem('fx-sea', '1'); } catch (er) {}
    setTimeout(function () {
      var sea = makeSea();
      run(sea, 0, 100, 620, function () { location.href = href; });
      setTimeout(function () { location.href = href; }, 1600);   // safety: never strand the visitor
    }, delay);
  }
  function arrive() {
    var root = document.documentElement; if (!root.classList.contains('fx-arrive')) return;
    try { sessionStorage.removeItem('fx-sea'); } catch (er) {}
    var sea = makeSea(); sea.dataset.covered = '1'; sea.querySelector('.fx-water').style.clipPath = 'inset(0 0 0 0%)';
    root.classList.remove('fx-arrive');
    requestAnimationFrame(function () { run(sea, 0, 100, 900, function () { sea.remove(); }); });
  }
  arrive();
  window.addEventListener('pageshow', function (ev) { if (ev.persisted) { document.querySelectorAll('.fx-sea').forEach(function (x) { x.remove(); }); document.documentElement.classList.remove('fx-arrive'); } });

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
