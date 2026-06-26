/* Site backdrop — deep space + stylized gas giant (remake) */

(() => {
  'use strict';

  const canvas = document.getElementById('site-space-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let dpr = 1;
  let t = 0;
  let scrollY = 0;
  let mx = 0.5;
  let my = 0.5;
  let starsFar = [];
  let starsNear = [];

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function buildStars() {
    const area = w * h;
    starsFar = Array.from({ length: Math.max(90, Math.floor(area / 6500)) }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: rand(0.35, 1.1),
      a: rand(0.15, 0.55),
      ph: rand(0, Math.PI * 2),
    }));
    starsNear = Array.from({ length: Math.max(45, Math.floor(area / 14000)) }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: rand(0.8, 2.2),
      a: rand(0.35, 1),
      ph: rand(0, Math.PI * 2),
      flare: Math.random() < 0.12,
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
  }

  function layout() {
    const wide = w >= 920;
    const r = Math.min(w * (wide ? 0.22 : 0.34), h * (wide ? 0.38 : 0.28));
    const px = wide ? w * 0.74 + (mx - 0.5) * 16 : w * 0.5 + (mx - 0.5) * 10;
    const py = h * (wide ? 0.48 : 0.58) + scrollY * 0.08 + (my - 0.5) * 12;
    return { px, py, r, wide };
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#03040c');
    g.addColorStop(0.55, '#070818');
    g.addColorStop(1, '#0a0512');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const nebA = ctx.createRadialGradient(w * 0.18, h * 0.12, 0, w * 0.18, h * 0.12, w * 0.55);
    nebA.addColorStop(0, 'rgba(88, 40, 140, 0.22)');
    nebA.addColorStop(0.45, 'rgba(40, 20, 80, 0.08)');
    nebA.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nebA;
    ctx.fillRect(0, 0, w, h);

    const nebB = ctx.createRadialGradient(w * 0.82, h * 0.72, 0, w * 0.82, h * 0.72, w * 0.5);
    nebB.addColorStop(0, 'rgba(30, 90, 140, 0.16)');
    nebB.addColorStop(0.55, 'rgba(20, 40, 90, 0.06)');
    nebB.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nebB;
    ctx.fillRect(0, 0, w, h);
  }

  function drawStarLayer(list, parallax, twinkle) {
    list.forEach(s => {
      const flicker = twinkle ? 0.65 + Math.sin(t * 1.8 + s.ph) * 0.35 : 1;
      const px = s.x * w + (mx - 0.5) * parallax;
      const py = s.y * h + scrollY * (parallax * 0.015) + (my - 0.5) * parallax * 0.35;
      ctx.fillStyle = `rgba(235, 242, 255, ${s.a * flicker})`;
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.flare) {
        ctx.fillRect(px - s.r * 2.2, py - 0.5, s.r * 4.4, 1);
        ctx.fillRect(px - 0.5, py - s.r * 2.2, 1, s.r * 4.4);
      }
    });
  }

  function drawRingArc(cx, cy, r, rot, front) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(1, 0.19);

    const start = front ? 0.15 : Math.PI + 0.15;
    const end = front ? Math.PI - 0.15 : Math.PI * 2 - 0.15;
    const grad = ctx.createLinearGradient(-r * 1.7, 0, r * 1.7, 0);
    grad.addColorStop(0, 'rgba(200, 220, 255, 0)');
    grad.addColorStop(0.15, 'rgba(210, 230, 255, 0.22)');
    grad.addColorStop(0.42, 'rgba(255, 230, 180, 0.55)');
    grad.addColorStop(0.58, 'rgba(180, 210, 255, 0.35)');
    grad.addColorStop(0.85, 'rgba(160, 190, 240, 0.12)');
    grad.addColorStop(1, 'rgba(160, 190, 240, 0)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = r * 0.11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.48, start, end);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = r * 0.04;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.34, start, end);
    ctx.stroke();
    ctx.restore();
  }

  function drawGasGiant(cx, cy, r) {
    const rot = t * 0.06;

    const halo = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * 2.1);
    halo.addColorStop(0, 'rgba(120, 80, 220, 0.35)');
    halo.addColorStop(0.35, 'rgba(60, 40, 120, 0.12)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    const base = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.38, r * 0.05, cx + r * 0.2, cy + r * 0.15, r * 1.15);
    base.addColorStop(0, '#c878e8');
    base.addColorStop(0.25, '#7a48b8');
    base.addColorStop(0.5, '#482878');
    base.addColorStop(0.78, '#281848');
    base.addColorStop(1, '#120820');
    ctx.fillStyle = base;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    for (let i = 0; i < 14; i++) {
      const lat = -r * 0.88 + (i / 13) * r * 1.76;
      const bandH = r * (0.045 + (i % 3) * 0.018);
      const drift = Math.sin(rot + i * 0.55) * r * 0.025;
      const alpha = 0.05 + (i % 4) * 0.025;
      ctx.fillStyle = i % 2 ? `rgba(255, 210, 140, ${alpha})` : `rgba(180, 120, 220, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(cx + drift, cy + lat, r * 0.94, bandH, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const stormX = cx - r * 0.18 + Math.sin(rot * 0.4) * r * 0.04;
    const stormY = cy + r * 0.08;
    const storm = ctx.createRadialGradient(stormX, stormY, 0, stormX, stormY, r * 0.28);
    storm.addColorStop(0, 'rgba(255, 220, 120, 0.85)');
    storm.addColorStop(0.35, 'rgba(220, 140, 80, 0.55)');
    storm.addColorStop(0.7, 'rgba(120, 60, 100, 0.15)');
    storm.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = storm;
    ctx.beginPath();
    ctx.ellipse(stormX, stormY, r * 0.22, r * 0.14, -0.35, 0, Math.PI * 2);
    ctx.fill();

    const night = ctx.createLinearGradient(cx - r * 0.1, cy, cx + r * 1.05, cy);
    night.addColorStop(0, 'rgba(0,0,0,0)');
    night.addColorStop(0.58, 'rgba(0,0,0,0.08)');
    night.addColorStop(1, 'rgba(0,0,0,0.88)');
    ctx.fillStyle = night;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    const lights = ctx.createLinearGradient(cx + r * 0.15, cy, cx + r, cy);
    lights.addColorStop(0, 'rgba(0,0,0,0)');
    lights.addColorStop(0.72, 'rgba(255, 200, 120, 0.04)');
    lights.addColorStop(1, 'rgba(255, 180, 80, 0.14)');
    ctx.fillStyle = lights;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    const spec = ctx.createRadialGradient(cx - r * 0.42, cy - r * 0.4, 0, cx - r * 0.28, cy - r * 0.25, r * 0.55);
    spec.addColorStop(0, 'rgba(255, 255, 255, 0.38)');
    spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = spec;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    ctx.strokeStyle = 'rgba(200, 160, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, -Math.PI * 0.38, Math.PI * 0.42);
    ctx.stroke();
  }

  function drawMoon(cx, cy, r, lit) {
    const g = ctx.createRadialGradient(cx - r * lit, cy - r * lit, 0, cx, cy, r);
    g.addColorStop(0, '#e8ecf4');
    g.addColorStop(0.55, '#98a0b8');
    g.addColorStop(1, '#404058');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    [[0.2, 0.1, 0.18], [-0.15, -0.12, 0.12], [0.05, -0.22, 0.08]].forEach(([ox, oy, cr]) => {
      ctx.fillStyle = 'rgba(50, 50, 70, 0.35)';
      ctx.beginPath();
      ctx.arc(cx + r * ox, cy + r * oy, r * cr, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawVignette() {
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
  }

  function frame() {
    if (document.body.classList.contains('in-game')) {
      requestAnimationFrame(frame);
      return;
    }

    ctx.clearRect(0, 0, w, h);
    drawSky();
    drawStarLayer(starsFar, 12, false);
    drawStarLayer(starsNear, 28, true);

    const { px, py, r } = layout();
    const ringRot = -0.42;

    drawRingArc(px, py, r, ringRot, false);
    drawGasGiant(px, py, r);
    drawRingArc(px, py, r, ringRot, true);
    drawMoon(px + r * 1.65, py - r * 0.72, r * 0.11, 0.35);
    drawMoon(px - r * 1.35, py + r * 0.55, r * 0.07, 0.5);

    drawVignette();
    t += 0.008;
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });
  window.addEventListener('mousemove', e => {
    mx = e.clientX / Math.max(1, w);
    my = e.clientY / Math.max(1, h);
  });

  resize();
  requestAnimationFrame(frame);
})();
