/* Home page welcome: the offer card arrives grimy and a soapy wave washes it sparkling clean (about 3 seconds).
   Plays once per visit; with reduced motion, or on later visits, the clean card simply shows. Purely visual. */
(function () {
  'use strict';
  var stage = document.querySelector('.offer-stage'), offer = document.getElementById('offer'); if (!stage || !offer) return;
  var G = stage.querySelector('.wash-grime'), F = stage.querySelector('.wash-fx');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false;
  try { seen = sessionStorage.getItem('bm-wash') === '1'; } catch (e) {}
  function done() { if (G) G.remove(); if (F) F.remove(); stage.classList.remove('wash-run'); }
  if (reduce || seen || !G || !F || !G.getContext) { done(); return; }
  try { sessionStorage.setItem('bm-wash', '1'); } catch (e) {}
  stage.classList.add('wash-run');
  var g = G.getContext('2d'), f = F.getContext('2d'), W, H, DPR = Math.min(2, window.devicePixelRatio || 1), dirt;
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function setup() {
    W = offer.offsetWidth; H = offer.offsetHeight;
    [G, F].forEach(function (c) { c.width = W * DPR; c.height = H * DPR; c.style.width = W + 'px'; c.style.height = H + 'px'; c.getContext('2d').setTransform(DPR, 0, 0, DPR, 0, 0); });
    dirt = document.createElement('canvas'); dirt.width = W * DPR; dirt.height = H * DPR; var d = dirt.getContext('2d'); d.setTransform(DPR, 0, 0, DPR, 0, 0);
    var r = rng(42), i;
    d.fillStyle = 'rgba(122,112,96,.62)'; d.fillRect(0, 0, W, H);
    for (i = 0; i < 70; i++) { var x = r() * W, y = r() * H, rad = 20 + r() * 90, gr = d.createRadialGradient(x, y, 0, x, y, rad), c = r() < .5 ? '92,80,62' : '140,132,118';
      gr.addColorStop(0, 'rgba(' + c + ',' + (.18 + r() * .22) + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)'); d.fillStyle = gr; d.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    for (i = 0; i < 40; i++) { var sx = r() * W, sy = r() * H * .6, len = 30 + r() * 90, lg = d.createLinearGradient(sx, sy, sx, sy + len);
      lg.addColorStop(0, 'rgba(70,60,48,.28)'); lg.addColorStop(1, 'rgba(70,60,48,0)'); d.strokeStyle = lg; d.lineWidth = 1 + r() * 2.5; d.beginPath(); d.moveTo(sx, sy); d.lineTo(sx + (r() - .5) * 4, sy + len); d.stroke(); }
    for (i = 0; i < 55; i++) { d.strokeStyle = 'rgba(235,232,224,' + (.25 + r() * .35) + ')'; d.lineWidth = 1 + r(); d.beginPath(); d.arc(r() * W, r() * H, 3 + r() * 9, 0, Math.PI * 2); d.stroke(); }
    for (i = 0; i < 600; i++) { d.fillStyle = 'rgba(245,243,236,' + (.25 + r() * .5) + ')'; d.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.6); }
  }
  function edgeX(y, p, t) { return -70 + p * (W + 150) + (y - H / 2) * .28 + 12 * Math.sin(y / 24 + t * 6) + 6 * Math.sin(y / 9 - t * 9); }
  function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function render(t) {
    var p = ease(clamp((t - .55) / 1.5, 0, 1)), y;
    var a = clamp(t / .35, 0, 1); stage.style.opacity = a; stage.style.transform = 'translateY(' + ((1 - a) * 14).toFixed(1) + 'px)';
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.drawImage(dirt, 0, 0, W, H);
    if (p > 0) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-10, -10);
      for (y = -10; y <= H + 10; y += 4) g.lineTo(edgeX(y, p, t), y); g.lineTo(-10, H + 10); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; }
    f.clearRect(0, 0, W, H);
    if (p > 0 && p < 1) {
      for (y = 0; y <= H; y += 4) { var ex = edgeX(y, p, t), sg = f.createLinearGradient(ex - 70, 0, ex, 0); sg.addColorStop(0, 'rgba(190,225,255,0)'); sg.addColorStop(1, 'rgba(190,225,255,.45)'); f.fillStyle = sg; f.fillRect(ex - 70, y, 70, 4); }
      var rr = rng(7 + Math.floor(t * 24));
      for (y = -6; y <= H + 6; y += 5) { var e3 = edgeX(y, p, t);
        for (var b = 0; b < 3; b++) { var bx = e3 - 8 + rr() * 20, by = y + (rr() - .5) * 6, br = 2.5 + rr() * 8, bg = f.createRadialGradient(bx - br * .35, by - br * .35, br * .1, bx, by, br);
          bg.addColorStop(0, 'rgba(255,255,255,.98)'); bg.addColorStop(.7, 'rgba(238,246,255,.85)'); bg.addColorStop(1, 'rgba(131,201,237,.65)');
          f.fillStyle = bg; f.beginPath(); f.arc(bx, by, br, 0, Math.PI * 2); f.fill(); } }
      var rd = rng(99);
      for (var q = 0; q < 26; q++) { var ph = ((t * 1.6 + rd()) % 1), yy = rd() * H, e4 = edgeX(yy, p, t);
        f.fillStyle = 'rgba(131,201,237,' + (.9 * (1 - ph)).toFixed(2) + ')'; f.beginPath(); f.ellipse(e4 + 10 + ph * 60, yy - 20 * ph + 40 * ph * ph, 2.2, 3.2, 0, 0, Math.PI * 2); f.fill(); }
    }
    var s = clamp((t - 2.05) / .6, 0, 1);
    if (s > 0 && s < 1) { var sx = -120 + s * (W + 240), sh = f.createLinearGradient(sx - 60, 0, sx + 60, 0);
      sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.75)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
      f.save(); f.translate(sx, H / 2); f.rotate(-.35); f.translate(-sx, -H / 2); f.fillStyle = sh; f.fillRect(sx - 60, -H, 120, H * 3); f.restore(); }
    [[.14, .18, 2.1], [.86, .22, 2.25], [.72, .78, 2.4], [.30, .86, 2.55], [.55, .10, 2.35]].forEach(function (k) {
      var lt = clamp((t - k[2]) / .7, 0, 1); if (lt <= 0 || lt >= 1) return; var sc = Math.sin(lt * Math.PI), x = k[0] * W, y2 = k[1] * H, R = 14 * sc;
      f.save(); f.translate(x, y2); f.rotate(lt * 1.2); f.fillStyle = 'rgba(255,255,255,' + (.95 * sc).toFixed(2) + ')'; f.shadowColor = 'rgba(131,201,237,.95)'; f.shadowBlur = 10;
      f.beginPath(); f.moveTo(0, -R); f.quadraticCurveTo(R * .12, -R * .12, R, 0); f.quadraticCurveTo(R * .12, R * .12, 0, R); f.quadraticCurveTo(-R * .12, R * .12, -R, 0); f.quadraticCurveTo(-R * .12, -R * .12, 0, -R); f.fill(); f.restore(); });
  }
  function start() {
    setup(); var t0 = performance.now();
    (function fr(n) { var t = (n - t0) / 1000; render(t); if (t < 3.3) requestAnimationFrame(fr); else { stage.style.opacity = ''; stage.style.transform = ''; done(); } })(t0);
  }
  /* wait until the card is actually on screen (on phones it sits below the buttons) */
  var begun = false;
  function maybe() { if (begun) return; begun = true; if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start(); }
  stage.style.opacity = '0';
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.intersectionRatio >= 0.45; })) { io.disconnect(); maybe(); } }, { threshold: [0, 0.45, 1] });
    io.observe(stage);
  } else maybe();
})();
