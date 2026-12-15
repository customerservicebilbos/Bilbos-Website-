/* Site effects (Dec 14): buttons burst like a bubble when clicked, cards squish.
   Purely visual: never changes forms, links or data. Skipped when the visitor prefers reduced motion. */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var BURST = '.btn, .pc-cta', SQUISH = '.pc, .bs span, .divs a, .lc-btn';
  function burst(btn) {
    if (btn.classList.contains('fx-burst')) return;
    var r = btn.getBoundingClientRect(), film = document.createElement('span'); film.className = 'fx-film';
    film.style.left = r.left + 'px'; film.style.top = r.top + 'px'; film.style.width = r.width + 'px'; film.style.height = r.height + 'px'; film.style.borderRadius = getComputedStyle(btn).borderRadius;
    document.body.appendChild(film); setTimeout(function () { film.remove(); }, 950);
    btn.classList.add('fx-burst');
    setTimeout(function () { btn.classList.remove('fx-burst'); btn.classList.add('fx-reform'); setTimeout(function () { btn.classList.remove('fx-reform'); }, 620); }, 520);
  }
  function squish(el) { el.classList.remove('fx-press'); void el.offsetWidth; el.classList.add('fx-press'); setTimeout(function () { el.classList.remove('fx-press'); }, 520); }
  /* Waterline (Dec 14): deep navy water rises from the bottom with the white logo, then keeps rising off the top.
     Transform-only animation (no blur), so it stays smooth on phones. */
  var wl = document.getElementById('wl'), RISE = 520;
  function water(dest) {   // dest: a URL to open, or a function to run while the screen is covered
    if (!wl) { if (typeof dest === 'function') dest(); else location.href = dest; return; }
    wl.classList.remove('out'); void wl.offsetWidth; wl.classList.add('up');
    setTimeout(function () {
      if (typeof dest === 'function') { dest(); setTimeout(ebb, 160); }
      else { try { sessionStorage.setItem('bm-wl', '1'); } catch (er) {} location.href = dest; }
    }, RISE);
  }
  function ebb() { wl.classList.add('out'); setTimeout(function () { wl.classList.remove('up', 'out'); }, 760); }
  window.BMwater = water;
  // a page that opened under the water: let it rise off the top
  if (document.documentElement.classList.contains('wl-on') && wl) {
    try { sessionStorage.removeItem('bm-wl'); } catch (er) {}
    wl.classList.add('up'); document.documentElement.classList.remove('wl-on'); void wl.offsetWidth; setTimeout(ebb, 120);
  }
  window.addEventListener('pageshow', function (ev) { if (ev.persisted && wl) wl.classList.remove('up', 'out'); });   // back button: never come back to a covered page
  // nav links (not buttons) also ride the waterline
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.hdr a, .ftr a, a.svc-c, .divs a');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var href = a.getAttribute('href') || '', url = null; if (!href || href.charAt(0) === '#' || /^(tel|mailto|sms):/i.test(href)) return;
    try { url = new URL(href, location.href); } catch (er) { return; }
    if (url.origin !== location.origin || (url.pathname === location.pathname)) return;
    e.preventDefault(); water(url.href);
  });
  // Claim buttons: ride the waterline to the price section (home) or the sign-up form (Vessel Care page)
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[data-wl]'); if (!c) return;
    var t = document.querySelector(c.getAttribute('data-wl')); if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    water(function () { scrollTo({ top: t.getBoundingClientRect().top + scrollY, behavior: 'instant' }); });
  }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest(BURST);
    if (b && !b.disabled) {
      burst(b);
      var a = b.tagName === 'A' ? b : null;   // a button that opens another page waits for the pop
      if (a && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && (!a.target || a.target === '_self')) {
        var href = a.getAttribute('href') || '', url = null;
        if (href && href.charAt(0) !== '#' && !/^(tel|mailto|sms):/i.test(href)) { try { url = new URL(href, location.href); } catch (er) {} }
        if (url && url.origin === location.origin && !(url.pathname === location.pathname && url.hash)) { e.preventDefault(); water(url.href); }
      }
      return;
    }
    var s = e.target.closest && e.target.closest(SQUISH); if (s) squish(s);
  });
})();
