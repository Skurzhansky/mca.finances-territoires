// Page « Réussites » : carrousel des témoignages (défilement natif avec
// accroche, boutons précédent / suivant et points de navigation). Défilement
// automatique toutes les 7 s comme sur l'accueil, en pause au survol, au focus
// et quand l'utilisateur a demandé à réduire les animations.
(function () {
  var root = document.querySelector('[data-rs-carousel]');
  if (!root) return;
  var track = root.querySelector('[data-rs-track]');
  var slides = track.children;
  var dots = root.querySelectorAll('[data-rs-dot]');
  function current() {
    return Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
  }
  function go(i) {
    var n = slides.length;
    i = (i + n) % n;
    track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
  }
  var prev = root.querySelector('[data-rs-prev]');
  var next = root.querySelector('[data-rs-next]');
  if (prev) prev.addEventListener('click', function () { go(current() - 1); });
  if (next) next.addEventListener('click', function () { go(current() + 1); });
  dots.forEach(function (d) {
    d.addEventListener('click', function () { go(Number(d.dataset.rsDot)); });
  });
  var timer = null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function stop() { clearInterval(timer); timer = null; }
  function start() {
    stop();
    if (reduce || slides.length < 2) return;
    timer = setInterval(function () { go(current() + 1); }, 7000);
  }
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);
  root.addEventListener('touchstart', stop, { passive: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  var raf;
  track.addEventListener('scroll', function () {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var i = current();
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === i); });
    });
  });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
  });
  start();
})();
