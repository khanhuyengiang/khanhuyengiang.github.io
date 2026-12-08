// Close to hardware: slides. Plain script, no dependencies.
// Wide screens show one slide at a time (arrow keys, space, swipe, buttons); narrow screens scroll through all slides.
// Elements with data-step="n" inside a slide appear one by one before the next slide.
// A slide is addressed by its number in the hash, e.g. #6.

(function () {
  'use strict';

  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var N = slides.length;
  var body = document.body;
  var narrow = matchMedia('(max-width: 820px)');
  var cur = 0, step = 0, idleTimer = null;

  var el = function (id) { return document.getElementById(id); };
  var bar = el('bar'), menu = el('menu'), menuBtn = el('menu-btn'), count = el('count');
  var prevBtn = el('prev'), nextBtn = el('next'), live = el('live'), progress = el('progress');

  // ---------- drawings ----------
  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  // small seeded generator so the drawings look the same on every load
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); }

  function drawPulse() {
    var s = el('pulse'); if (!s) return;
    var x0 = 30, x1 = 500, y0 = 84, A = 62, mu = (x0 + x1) / 2, sig = 62, cyc = 17;
    var d = '', e1 = '', e2 = '';
    for (var x = x0; x <= x1; x += 1) {
      var env = Math.exp(-Math.pow(x - mu, 2) / (2 * sig * sig));
      var y = y0 - A * env * Math.sin(2 * Math.PI * cyc * (x - x0) / (x1 - x0));
      d += (x === x0 ? 'M' : 'L') + x + ' ' + y.toFixed(1);
      e1 += (x === x0 ? 'M' : 'L') + x + ' ' + (y0 - A * env).toFixed(1);
      e2 += (x === x0 ? 'M' : 'L') + x + ' ' + (y0 + A * env).toFixed(1);
    }
    svg('path', { d: e1, 'class': 'env' }, s);
    svg('path', { d: e2, 'class': 'env' }, s);
    svg('path', { d: d, 'class': 'carrier' }, s);
    svg('line', { x1: x0, y1: y0, x2: x1 + 10, y2: y0, 'class': 'ax', 'stroke-dasharray': '2 4' }, s);
    // time axis and pulse length
    svg('path', { d: 'M' + x0 + ' 198 H' + (x1 + 10) + ' m-6 -4 l6 4 l-6 4', 'class': 'ax' }, s);
    svg('text', { x: x1 + 10, y: 211, 'class': 'tk end' }, s).textContent = 'time';
    svg('path', { d: 'M' + (mu - 1.9 * sig) + ' 160 v8 H' + (mu + 1.9 * sig) + ' v-8', 'class': 'brk' }, s);
    svg('text', { x: mu, y: 185, 'class': 'tk mid ink b' }, s).textContent = '≈ 25 ns';
  }

  function drawIQ() {
    var s = el('iq'); if (!s) return;
    var r = rng(7), cx0 = 132, cx1 = 290, cy = 92, sd = 21;
    svg('path', { d: 'M20 172 H400 m-6 -4 l6 4 l-6 4 M20 172 V12 m-4 6 l4 -6 l4 6', 'class': 'ax' }, s);
    svg('text', { x: 400, y: 186, 'class': 'tk end' }, s).textContent = 'I';
    svg('text', { x: 28, y: 20, 'class': 'tk' }, s).textContent = 'Q';
    for (var i = 0; i < 70; i++) {
      svg('circle', { cx: (cx0 + sd * gauss(r)).toFixed(1), cy: (cy + sd * gauss(r)).toFixed(1), r: 3.1, 'class': 'p0' }, s);
      svg('circle', { cx: (cx1 + sd * gauss(r)).toFixed(1), cy: (cy + sd * gauss(r)).toFixed(1), r: 3.1, 'class': 'p1' }, s);
    }
    svg('line', { x1: 211, y1: 24, x2: 211, y2: 160, 'class': 'thr' }, s);
    svg('text', { x: 132, y: 40, 'class': 'tk mid ink b' }, s).textContent = 'reads 0';
    svg('text', { x: 290, y: 40, 'class': 'tk mid ink b' }, s).textContent = 'reads 1';
    svg('text', { x: 215, y: 156, 'class': 'tk' }, s).textContent = 'threshold';
  }

  // ---------- slide state ----------
  function maxStep(i) {
    var m = 0;
    slides[i].querySelectorAll('.step').forEach(function (n) { m = Math.max(m, +n.dataset.step || 0); });
    return m;
  }
  function render() {
    slides.forEach(function (s, i) {
      s.classList.toggle('active', i === cur);
      s.classList.toggle('before', i < cur);
      s.setAttribute('aria-hidden', i === cur ? 'false' : 'true');
    });
    slides[cur].querySelectorAll('.step').forEach(function (n) {
      n.classList.toggle('shown', (+n.dataset.step || 0) <= step);
    });
    count.textContent = (cur + 1) + ' / ' + N;
    prevBtn.disabled = cur === 0 && step === 0;
    nextBtn.disabled = cur === N - 1 && step >= maxStep(cur);
    progress.style.setProperty('--p', N > 1 ? (cur / (N - 1)).toFixed(3) : 0);
    live.textContent = 'Slide ' + (cur + 1) + ' of ' + N + ': ' + slides[cur].dataset.title;
    Array.prototype.forEach.call(menu.children, function (a, i) { if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    var h = '#' + (cur + 1);
    if (location.hash !== h) { try { history.replaceState(null, '', h); } catch (e) {} }
    document.title = (cur === 0 ? '' : slides[cur].dataset.title + ' · ') + 'Close to hardware';
  }
  function go(i, s) {
    cur = Math.max(0, Math.min(N - 1, i));
    step = s === 'last' ? maxStep(cur) : (s || 0);
    render();
  }
  function next() {
    if (step < maxStep(cur)) { step++; render(); } else if (cur < N - 1) go(cur + 1, 0);
  }
  function prev() {
    if (step > 0) { step--; render(); } else if (cur > 0) go(cur - 1, 'last');
  }
  function fromHash() {
    var n = parseInt(location.hash.slice(1), 10);
    if (!isNaN(n) && n >= 1 && n <= N) {
      if (narrow.matches) slides[n - 1].scrollIntoView({ behavior: 'instant', block: 'start' });
      else go(n - 1, 'last');
      return true;
    }
    return false;
  }

  // ---------- mode ----------
  function setMode() {
    body.classList.toggle('mode-present', !narrow.matches);
    body.classList.toggle('mode-scroll', narrow.matches);
    if (!narrow.matches) render();
  }

  // ---------- menu ----------
  slides.forEach(function (s, i) {
    var a = document.createElement('a');
    a.href = '#' + (i + 1);
    a.innerHTML = '<span>' + (i + 1) + '</span>' + s.dataset.title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    a.addEventListener('click', function (e) { e.preventDefault(); go(i, 'last'); toggleMenu(false); });
    menu.appendChild(a);
  });
  function toggleMenu(open) {
    if (open === undefined) open = menu.hidden;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) { var c = menu.querySelector('[aria-current]'); if (c) c.scrollIntoView({ block: 'nearest' }); }
    wake();
  }

  // ---------- full screen ----------
  function fullscreen() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(function () {});
    } catch (e) {}
  }

  // ---------- idle: controls fade while presenting ----------
  function wake() {
    body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { if (menu.hidden && !narrow.matches) body.classList.add('idle'); }, 3000);
  }
  ['mousemove', 'pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { document.addEventListener(ev, wake, { passive: true }); });
  document.addEventListener('focusin', wake);

  // ---------- input ----------
  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  menuBtn.addEventListener('click', function () { toggleMenu(); });
  el('fs-btn').addEventListener('click', fullscreen);
  document.addEventListener('click', function (e) {
    if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || narrow.matches) return;
    var t = e.target, tag = t && t.tagName;
    var onControl = tag === 'BUTTON' || tag === 'A';
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case 'ArrowDown': e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': case 'ArrowUp': e.preventDefault(); prev(); break;
      case ' ': case 'Enter': if (!onControl) { e.preventDefault(); e.shiftKey ? prev() : next(); } break;
      case 'Home': e.preventDefault(); go(0, 0); break;
      case 'End': e.preventDefault(); go(N - 1, 'last'); break;
      case 'f': case 'F': fullscreen(); break;
      case 'm': case 'M': toggleMenu(); break;
      case 'Escape': if (!menu.hidden) toggleMenu(false); break;
    }
  });
  var tx = null, ty = null;
  document.getElementById('stage').addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  document.getElementById('stage').addEventListener('touchend', function (e) {
    if (tx === null || narrow.matches) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    tx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { dx < 0 ? next() : prev(); }
  }, { passive: true });
  window.addEventListener('hashchange', fromHash);
  narrow.addEventListener('change', setMode);

  drawPulse(); drawIQ();
  // read the hash before the first render, which would otherwise overwrite it
  var start = parseInt(location.hash.slice(1), 10);
  if (!isNaN(start) && start >= 1 && start <= N) { cur = start - 1; step = maxStep(cur); }
  setMode();
  if (narrow.matches && cur > 0) slides[cur].scrollIntoView({ behavior: 'instant', block: 'start' });
  wake();
  // the key hint is only useful at the start
  setTimeout(function () { var h = el('hint'); if (h) h.style.display = 'none'; }, 8000);
})();
