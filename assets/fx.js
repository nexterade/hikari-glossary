/* Background canvas, parallax, tilt, spotlight, reveal. All of it respects the motion switch. */
(function (root) {
  'use strict';
  const doc = document.documentElement;
  const still = () => doc.dataset.motion === 'off';
  const canvas = document.getElementById('sky'), ctx = canvas.getContext('2d');
  const GLYPHS = ['a', 'é', 'ñ', 'あ', '字', 'ꦲ', '?', '“', '”', '▸', '_', 'π', 'ß', 'ع'];
  let W, H, dots = [], raf = 0, mx = -999, my = -999, rgb = '43,238,52', ink = '242,242,242';

  function size() {
    const r = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * r; canvas.height = H * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    const n = Math.min(90, Math.round(W * H / 17000));
    dots = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * W, y: Math.random() * H, z: .35 + Math.random() * .65,
      vx: (Math.random() - .5) * .25, vy: -.06 - Math.random() * .22,
      g: i % 3 === 0 ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : '',
    }));
  }
  function colors() {
    const s = getComputedStyle(doc);
    const hex = v => { const n = parseInt(s.getPropertyValue(v).trim().slice(1), 16); return `${n >> 16},${(n >> 8) & 255},${n & 255}`; };
    rgb = hex('--accent'); ink = hex('--text');
    if (still()) draw(false);
  }
  function draw(move) {
    ctx.clearRect(0, 0, W, H);
    const sy = scrollY;
    const pts = dots.map(d => {
      if (move) {
        d.x += d.vx * d.z; d.y += d.vy * d.z;
        const dx = d.x - mx, dy = (((d.y - sy * d.z * .15) % H) + H) % H - my, q = Math.hypot(dx, dy);
        if (q < 130 && q > 1) { d.x += dx / q * (130 - q) * .018; d.y += dy / q * (130 - q) * .018; }
        if (d.y < -20) d.y += H + 40;
        if (d.x < -20) d.x = W + 20; if (d.x > W + 20) d.x = -20;
      }
      return { x: d.x, y: (((d.y - sy * d.z * .15) % H) + H) % H, z: d.z, g: d.g };
    });
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], q = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        if (q < 11000) { ctx.strokeStyle = `rgba(${rgb},${(1 - q / 11000) * .14})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      if (a.g) { ctx.fillStyle = `rgba(${ink},${a.z * .2})`; ctx.font = `${Math.round(10 + a.z * 14)}px ui-monospace, monospace`; ctx.fillText(a.g, a.x, a.y); }
      else { ctx.fillStyle = `rgba(${rgb},${a.z * .55})`; ctx.fillRect(a.x, a.y, a.z * 2.4, a.z * 2.4); }
    }
  }
  function loop() { draw(true); raf = requestAnimationFrame(loop); }
  function start() { cancelAnimationFrame(raf); if (!still() && !document.hidden) loop(); else draw(false); }

  addEventListener('resize', () => { size(); start(); });
  document.addEventListener('visibilitychange', start);

  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    if (still() || e.pointerType === 'touch') return;
    doc.style.setProperty('--px', (mx / innerWidth - .5).toFixed(3));
    doc.style.setProperty('--py', (my / innerHeight - .5).toFixed(3));
    const card = e.target.closest?.('.tilt');
    if (card) {
      const r = card.getBoundingClientRect(), x = (mx - r.left) / r.width, y = (my - r.top) / r.height;
      card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
      card.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg'); card.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg');
    }
  }, { passive: true });
  addEventListener('pointerout', e => {
    const card = e.target.closest?.('.tilt');
    if (card && !card.contains(e.relatedTarget)) { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); }
  });
  addEventListener('scroll', () => {
    doc.style.setProperty('--sy', scrollY);
    doc.style.setProperty('--progress', scrollY / Math.max(1, doc.scrollHeight - innerHeight));
  }, { passive: true });

  const seen = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); seen.unobserve(x.target); } }), { rootMargin: '40px' });
  const reveal = scope => scope.querySelectorAll('.reveal:not(.in)').forEach(el => seen.observe(el));

  function count(el, to) {
    const from = Number(el.textContent) || 0;
    if (still() || from === to) { el.textContent = to; return; }
    const t0 = performance.now();
    (function step(t) { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); })(t0);
  }

  function burst(x, y) {
    if (still()) return;
    for (let i = 0; i < 22; i++) {
      const s = document.createElement('i'); s.className = 'spark';
      s.style.left = x + 'px'; s.style.top = y + 'px';
      document.body.append(s);
      const a = Math.random() * 6.28, d = 40 + Math.random() * 110;
      s.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(0)`, opacity: 0 }], { duration: 600 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => s.remove();
    }
  }

  size();
  root.FX = { start, colors, reveal, count, burst, still };
})(this);
