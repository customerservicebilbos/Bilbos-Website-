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
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest(BURST);
    if (b && !b.disabled) {
      burst(b);
      var a = b.tagName === 'A' ? b : null;   // a button that opens another page waits for the pop
      if (a && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && (!a.target || a.target === '_self')) {
        var href = a.getAttribute('href') || '', url = null;
        if (href && href.charAt(0) !== '#' && !/^(tel|mailto|sms):/i.test(href)) { try { url = new URL(href, location.href); } catch (er) {} }
        if (url && url.origin === location.origin && !(url.pathname === location.pathname && url.hash)) { e.preventDefault(); setTimeout(function () { location.href = url.href; }, 430); }
      }
      return;
    }
    var s = e.target.closest && e.target.closest(SQUISH); if (s) squish(s);
  });
})();
