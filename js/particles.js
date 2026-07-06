// Ambient starfield + light motes that rise from the word being recited.
// Single fixed canvas, one rAF loop; disabled under prefers-reduced-motion.

const Particles = (() => {
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let stars = [];
  let motes = [];
  const MAX_MOTES = 360;

  function resize() {
    canvas.width = innerWidth * devicePixelRatio;
    canvas.height = innerHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    stars = Array.from({ length: 90 }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: Math.random() * 1.2 + 0.3,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.8,
    }));
  }
  addEventListener('resize', resize);
  resize();

  // Burst of golden motes from a DOM rect (the active word).
  function burst(rect, count = 14) {
    if (reduced) return;
    for (let i = 0; i < count && motes.length < MAX_MOTES; i++) {
      motes.push({
        x: rect.left + Math.random() * rect.width,
        y: rect.top + rect.height * (0.3 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 0.5,
        vy: -(0.35 + Math.random() * 0.75),
        drift: Math.random() * Math.PI * 2,
        r: 0.8 + Math.random() * 1.9,
        life: 1,
        decay: 0.006 + Math.random() * 0.008,
      });
    }
  }

  function frame(t) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);

    // starfield
    for (const s of stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase + t * 0.0006 * s.speed));
      ctx.globalAlpha = tw * 0.5;
      ctx.fillStyle = '#e8d9ae';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // motes
    ctx.globalAlpha = 1;
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.drift += 0.05;
      m.x += m.vx + Math.sin(m.drift) * 0.25;
      m.y += m.vy;
      m.vy *= 0.995;
      m.life -= m.decay;
      if (m.life <= 0) { motes.splice(i, 1); continue; }

      ctx.globalAlpha = Math.min(1, m.life) * 0.9;
      ctx.fillStyle = '#e8c877';
      ctx.shadowColor = 'rgba(212, 175, 55, 0.9)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * (0.6 + 0.4 * m.life), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { burst };
})();
