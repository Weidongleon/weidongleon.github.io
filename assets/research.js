(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('yr').textContent = new Date().getFullYear();
  try {
    var d = new Date(document.lastModified);
    if (!isNaN(d)) document.getElementById('updated').textContent = 'Updated ' + d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  } catch (e) {}

  /* ---------- Research animation: needle tip beacon tracked by a probe array ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('scan');
  function paint(n, k, v) {
    if (k === 'fill' || k === 'stroke') n.style.setProperty(k, v); else n.setAttribute(k, v);
  }
  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) paint(n, k, attrs[k]);
    (parent || svg).appendChild(n); return n;
  }
  // Theme-tuned animation strength (stronger pulses on dark backgrounds)
  var PK = 1;
  function readTheme() { PK = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pulse-k')) || 1; }
  readTheme();
  document.addEventListener('themechange', readTheme);
  var W = 600, H = 380, top = 56, mmPerPx = 0.12;
  // tissue texture
  for (var i = 0; i < 9; i++) el('line', { x1: 0, x2: W, y1: top + 30 + i * 36, y2: top + 30 + i * 36, stroke: 'var(--line)', 'stroke-width': 1 });
  // probe
  el('rect', { x: 110, y: 14, width: 380, height: 30, rx: 8, fill: 'var(--ink)', opacity: .9 });
  var elems = [];
  for (var j = 0; j < 16; j++) {
    var x = 124 + j * 23.2;
    elems.push({ x: x + 6, y: top - 10, node: el('rect', { x: x, y: 38, width: 12, height: 8, rx: 1.5, fill: 'var(--faint)' }) });
  }
  var rings = el('g', {});
  var rays = el('g', {});
  var needle = el('line', { x1: -20, y1: 120, x2: 0, y2: 0, stroke: 'var(--ink)', 'stroke-width': 2.4, 'stroke-linecap': 'round' });
  var halo = el('circle', { r: 9, fill: 'var(--sage)', opacity: .15 });
  var tip = el('circle', { r: 4, fill: 'var(--sage)' });
  var cross = el('g', { stroke: 'var(--clay)', 'stroke-width': 1, opacity: .85 });
  el('line', { x1: -14, x2: -6, y1: 0, y2: 0 }, cross); el('line', { x1: 6, x2: 14, y1: 0, y2: 0 }, cross);
  el('line', { x1: 0, x2: 0, y1: -14, y2: -6 }, cross); el('line', { x1: 0, x2: 0, y1: 6, y2: 14 }, cross);

  var readout = document.getElementById('readout');
  var start = null, lastPulse = -1e9, pulses = [];
  var entry = { x: 40, y: top + 20 };

  function tipAt(t) {
    // slow advance and partial retreat, with a slight lateral drift
    var p = (1 - Math.cos(Math.min(t, 1) * Math.PI)) / 2;
    return { x: 130 + p * 300 + Math.sin(t * 6.283) * 6, y: top + 60 + p * 200 };
  }

  function frame(now) {
    if (!start) start = now;
    var t = ((now - start) / 9000) % 2; t = t > 1 ? 2 - t : t;
    var p = tipAt(t);
    var dx = p.x - entry.x, dy = p.y - entry.y, len = Math.hypot(dx, dy);
    needle.setAttribute('x1', p.x - dx / len * 520); needle.setAttribute('y1', p.y - dy / len * 520);
    needle.setAttribute('x2', p.x); needle.setAttribute('y2', p.y);
    tip.setAttribute('cx', p.x); tip.setAttribute('cy', p.y);
    halo.setAttribute('cx', p.x); halo.setAttribute('cy', p.y);
    cross.setAttribute('transform', 'translate(' + p.x + ',' + p.y + ')');

    if (now - lastPulse > 1100) {
      lastPulse = now;
      pulses.push({ x: p.x, y: p.y, t0: now, node: el('circle', { cx: p.x, cy: p.y, r: 4, fill: 'none', stroke: 'var(--sage)', 'stroke-width': 1.2 }, rings), hit: {} });
    }
    pulses = pulses.filter(function (q) {
      var r = (now - q.t0) * 0.22;
      if (r > 520) { q.node.remove(); return false; }
      q.node.setAttribute('r', r);
      q.node.setAttribute('opacity', Math.min(1, Math.max(0, 0.75 - r / 600) * PK));
      elems.forEach(function (e, k) {
        if (!q.hit[k] && Math.hypot(e.x - q.x, e.y - q.y) <= r) {
          q.hit[k] = 1; paint(e.node, 'fill', 'var(--sage)'); e.lit = now;
        }
      });
      return true;
    });
    elems.forEach(function (e) { if (e.lit && now - e.lit > 260) { paint(e.node, 'fill', 'var(--faint)'); e.lit = 0; } });

    // triangulation rays to three elements
    while (rays.firstChild) rays.firstChild.remove();
    [1, 8, 14].forEach(function (k) {
      el('line', { x1: p.x, y1: p.y, x2: elems[k].x, y2: elems[k].y + 8, stroke: 'var(--clay)', 'stroke-width': .8, 'stroke-dasharray': '2 5', opacity: .7 }, rays);
    });

    readout.innerHTML = 'tracking · <b>x ' + ((p.x - 300) * mmPerPx).toFixed(1) + ' mm</b> · <b>depth ' + ((p.y - top) * mmPerPx).toFixed(1) + ' mm</b>';
    if (!reduce && visible) requestAnimationFrame(frame); else running = false;
  }
  var visible = false, running = false;
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !running) { running = true; requestAnimationFrame(frame); }
  }).observe(svg);
  if (reduce) requestAnimationFrame(frame);


  /* ---------- Fermat-spiral sparse array: elements light as the tip's pulse arrives ---------- */
  (function () {
    var sv = document.getElementById('spiral'); if (!sv) return;
    var N = 256, cx = 220, cy = 214, R = 150, GA = Math.PI * (3 - Math.sqrt(5));
    function mk(n, a, parent) { var e = document.createElementNS(NS, n); for (var k in a) paint(e, k, a[k]); (parent || sv).appendChild(e); return e; }
    mk('rect', { x: cx - R - 22, y: cy - R - 22, width: 2 * R + 44, height: 2 * R + 44, rx: 26, fill: 'none', stroke: 'var(--line)', 'stroke-width': 1.2 });
    mk('line', { x1: cx - R - 22, x2: cx + R + 22, y1: cy, y2: cy, stroke: 'var(--line)', 'stroke-width': 1 });
    mk('line', { x1: cx, x2: cx, y1: cy - R - 22, y2: cy + R + 22, stroke: 'var(--line)', 'stroke-width': 1 });
    // faint spiral guide through the first elements
    var d = '';
    for (var t = 0; t <= 40; t += 0.05) { var rr = R * Math.sqrt(t / 40) ; d += (t ? 'L' : 'M') + (cx + rr * Math.cos(t * 2.4)).toFixed(1) + ' ' + (cy + rr * Math.sin(t * 2.4)).toFixed(1); }
    mk('path', { d: d, fill: 'none', stroke: 'var(--line)', 'stroke-width': 1 });
    var els = [];
    for (var n = 1; n <= N; n++) {
      var r = R * Math.sqrt(n / N), th = n * GA;
      var x = cx + r * Math.cos(th), y = cy + r * Math.sin(th);
      els.push({ x: x, y: y, lvl: 0, node: mk('circle', { cx: x, cy: y, r: 3.2, fill: 'var(--faint)' }) });
    }
    var ring = mk('circle', { r: 0, fill: 'none', stroke: 'var(--sage)', 'stroke-width': 1, opacity: 0 });
    var mark = mk('g', { stroke: 'var(--clay)', 'stroke-width': 1.4 });
    mk('circle', { r: 7, fill: 'none' }, mark); mk('line', { x1: -13, x2: 13, y1: 0, y2: 0 }, mark); mk('line', { x1: 0, x2: 0, y1: -13, y2: 13 }, mark);
    var ro = document.getElementById('spiral-readout');
    var t0 = null, pulseAt = 0, src = { x: cx, y: cy, z: 60 }, PERIOD = 2400, SPEED = 0.16;
    var vis = false, run = false;
    function tipAt(ms) {
      var a = ms / 7000;
      return { x: cx + 70 * Math.cos(a * 2.1), y: cy + 55 * Math.sin(a * 2.9), z: 50 + 30 * Math.sin(a * 1.3) };
    }
    function step(now) {
      if (!t0) t0 = now;
      var el = now - t0;
      if (el - pulseAt > PERIOD || pulseAt === 0) { pulseAt = el || 1; src = tipAt(el); }
      var dt = el - pulseAt, front = dt * SPEED;
      els.forEach(function (e) {
        var arrive = Math.sqrt(Math.pow(e.x - src.x, 2) + Math.pow(e.y - src.y, 2) + src.z * src.z) - src.z;
        var lvl = front >= arrive ? Math.max(0, 1 - (front - arrive) / 70) : 0;
        if (Math.abs(lvl - e.lvl) > 0.02) {
          e.lvl = lvl;
          paint(e.node, 'fill', lvl > 0.05 ? 'var(--sage)' : 'var(--faint)');
          e.node.setAttribute('r', (3.2 + lvl * 1.8).toFixed(2));
          e.node.setAttribute('opacity', lvl > 0.05 ? (0.45 + 0.55 * lvl).toFixed(2) : 1);
        }
      });
      ring.setAttribute('cx', src.x); ring.setAttribute('cy', src.y); ring.setAttribute('r', Math.max(0, front));
      ring.setAttribute('opacity', Math.min(1, Math.max(0, 0.5 - front / 500) * PK).toFixed(2));
      var settled = front > 260;
      mark.setAttribute('transform', 'translate(' + src.x.toFixed(1) + ',' + src.y.toFixed(1) + ')');
      mark.setAttribute('opacity', settled ? 1 : 0.25);
      ro.innerHTML = '256 elements · golden angle <b>137.5°</b>' + (settled ? ' · tip <b>' + ((src.x - cx) * 0.1).toFixed(1) + ', ' + ((src.y - cy) * 0.1).toFixed(1) + ', ' + (src.z * 0.4).toFixed(1) + ' mm</b>' : ' · <b>listening…</b>');
      if (!reduce && vis) requestAnimationFrame(step); else run = false;
    }
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !run) { run = true; requestAnimationFrame(step); } }).observe(sv);
    if (reduce) requestAnimationFrame(step);
  })();

  /* ---------- CV gate: press-and-hold human check, then decrypt and download ---------- */
  var gate = document.getElementById('gate'), hold = document.getElementById('hold'),
      prog = document.getElementById('prog'), statusEl = document.getElementById('gate-status'),
      holdText = document.getElementById('hold-text'), hp = gate.querySelector('.hp');
  var C = 377, HOLD_MS = 1600, openedAt = 0, moved = false, holdStart = 0, raf = 0, done = false;

  document.querySelectorAll('[data-cv]').forEach(function (b) {
    b.addEventListener('click', function () {
      openedAt = performance.now(); moved = false; done = false; reset();
      statusEl.textContent = ''; holdText.textContent = 'Hold';
      gate.showModal();
    });
  });
  document.getElementById('gate-close').addEventListener('click', function () { gate.close(); });
  gate.addEventListener('click', function (e) { if (e.target === gate) gate.close(); });
  ['pointermove', 'keydown', 'touchstart'].forEach(function (ev) { gate.addEventListener(ev, function () { moved = true; }, { passive: true }); });

  function reset() { cancelAnimationFrame(raf); holdStart = 0; prog.style.transition = 'stroke-dashoffset .4s ease'; prog.style.strokeDashoffset = C; }
  function begin(e) {
    if (done) return;
    if (e && e.type === 'keydown') { if (e.key !== ' ' && e.key !== 'Enter') return; if (e.repeat) return; e.preventDefault(); }
    prog.style.transition = 'none'; holdStart = performance.now();
    (function tick(now) {
      var k = Math.min(1, (now - holdStart) / HOLD_MS);
      prog.style.strokeDashoffset = C * (1 - k);
      if (k < 1) raf = requestAnimationFrame(tick); else complete();
    })(holdStart);
  }
  function end() { if (!done && holdStart) reset(); }
  hold.addEventListener('pointerdown', function (e) { hold.setPointerCapture(e.pointerId); begin(e); });
  hold.addEventListener('pointerup', end); hold.addEventListener('pointercancel', end); hold.addEventListener('pointerleave', end);
  hold.addEventListener('keydown', begin); hold.addEventListener('keyup', end);
  hold.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  function complete() {
    done = true; holdStart = 0;
    if (hp.value || !moved || performance.now() - openedAt < 1500) {
      statusEl.textContent = 'Could not verify. Please try again.'; done = false; reset(); return;
    }
    holdText.textContent = '✓'; statusEl.textContent = 'Preparing your download…';
    decryptCV().then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'CV_Weidong_James_Liang.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      statusEl.textContent = 'Thank you. Your download has started.';
    }).catch(function () {
      statusEl.innerHTML = 'Something went wrong. Please <a class="link" href="mailto:james.liang.sser@gmail.com?subject=CV%20request">email me</a>.';
    });
  }

  // The CV is stored encrypted (AES-256-CBC, PBKDF2-SHA256) so it is not directly linkable or indexable.
  function decryptCV() {
    var pass = ['beacon', 'b1076dc2', 'e30d00ed', '25396f83'];
    pass = pass[0] + '-' + pass.slice(1).join('');
    return fetch('assets/cv.bin').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (buf) {
      var bytes = new Uint8Array(buf), salt = bytes.slice(8, 16), data = bytes.slice(16);
      return crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits'])
        .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: 120000, hash: 'SHA-256' }, k, 384); })
        .then(function (bits) {
          var b = new Uint8Array(bits);
          return crypto.subtle.importKey('raw', b.slice(0, 32), 'AES-CBC', false, ['decrypt'])
            .then(function (key) { return crypto.subtle.decrypt({ name: 'AES-CBC', iv: b.slice(32, 48) }, key, data); });
        });
    }).then(function (pdf) { return new Blob([pdf], { type: 'application/pdf' }); });
  }
})();
