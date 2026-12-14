/* Home page welcome: the Bilbo's truck backs the trailer down the ramp and pulls out the welcome offer (about 4 seconds).
   Plays once per visit; with reduced motion, or on later visits, the offer simply shows. Purely visual. */
(function () {
  'use strict';
  var root = document.querySelector('.hero.has-offer'), rig = document.getElementById('rig'); if (!root || !rig) return;
  var offer = document.getElementById('offer'), card = document.getElementById('rig-card'), splash = document.getElementById('splash');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false;
  try { seen = sessionStorage.getItem('bm-intro') === '1'; } catch (e) {}
  if (reduce || seen) { root.classList.add('intro-done'); return; }
  try { sessionStorage.setItem('bm-intro', '1'); } catch (e) {}
  root.classList.add('intro-run');
  var wheels = [].slice.call(rig.querySelectorAll('.wheel'));
  /* key moments (seconds): back in, pause in the water, pull out with the offer, offer pops into place */
  var K = [[0, 1300, 0], [1.75, 165, -7.3], [2.15, 165, -7.3], [3.35, 700, 0], [4.0, 1350, 0]];
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function at(t) {
    for (var i = 1; i < K.length; i++) if (t <= K[i][0]) {
      var a = K[i - 1], b = K[i], k = ease((t - a[0]) / (b[0] - a[0]));
      var ang = a[2] + (b[2] - a[2]) * (i === 1 ? Math.max(0, (k - .45) / .55) : i === 3 ? Math.min(1, k / .6) : k);
      return [a[1] + (b[1] - a[1]) * k, ang];
    }
    var l = K[K.length - 1]; return [l[1], l[2]];
  }
  var t0 = performance.now(), lastX = 1300, roll = 0, popped = false;
  function frame(now) {
    var t = (now - t0) / 1000, p = at(t), x = p[0];
    roll += (x - lastX) / 22 * 57.3; lastX = x;   // wheels turn with the distance travelled
    rig.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 150) rotate(' + p[1].toFixed(2) + ' 336 0)');
    wheels.forEach(function (w) { w.setAttribute('transform', 'rotate(' + roll.toFixed(1) + ' ' + w.dataset.cx + ' ' + w.dataset.cy + ')'); });
    if (t > 1.55 && t < 2.4) { var q = Math.min(1, (t - 1.55) / .55); card.setAttribute('opacity', q.toFixed(2)); card.setAttribute('transform', 'translate(0 ' + (26 * (1 - q)).toFixed(1) + ')');
      splash.setAttribute('opacity', (Math.sin(Math.min(1, (t - 1.55) / .8) * Math.PI) * .9).toFixed(2)); splash.setAttribute('transform', 'translate(330 161) scale(' + (1 + (t - 1.55)).toFixed(2) + ') translate(-330 -161)'); }
    if (t >= 3.35 && !popped) { popped = true; card.setAttribute('opacity', '0'); root.classList.add('intro-done'); root.classList.remove('intro-run'); offer.classList.add('fx-reform'); setTimeout(function () { offer.classList.remove('fx-reform'); }, 650); }
    if (t < 4.05) requestAnimationFrame(frame); else root.classList.remove('intro-run');
  }
  requestAnimationFrame(frame);
})();
