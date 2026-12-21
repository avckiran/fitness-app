// Confetti: one short burst on a full-screen canvas that removes itself. No library.
// colours come from the active theme (--confetti), so the burst matches the look
const colors = () => getComputedStyle(document.documentElement).getPropertyValue('--confetti').split(',').map((c) => c.trim()).filter(Boolean);

export function confetti(count = 140) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const COLORS = colors();
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  const dpr = window.devicePixelRatio || 1;
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  document.body.appendChild(cv);
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  const bits = Array.from({ length: count }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.55,
    vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 5, w: 6 + Math.random() * 6, h: 4 + Math.random() * 5,
    r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: COLORS[Math.floor(Math.random() * COLORS.length)],
  }));
  let frames = 0;
  (function tick() {
    g.clearRect(0, 0, innerWidth, innerHeight);
    bits.forEach((b) => {
      b.vy += 0.38; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.globalAlpha = Math.max(0, 1 - frames / 150);
      g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); g.restore();
    });
    if (++frames < 150) requestAnimationFrame(tick); else cv.remove();
  })();
}
