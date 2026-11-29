const CONFETTI_COLORS = [
  '#1CB0F6',
  '#58CC02',
  '#FF9600',
  '#FFC800',
  '#A55EEA',
  '#10B981',
  '#FF4B4B',
];

/**
 * Burst celebratory confetti on a temporary full-viewport canvas.
 * Respects prefers-reduced-motion and cleans up automatically.
 */
export function launchConfetti({ intensity = 'normal' } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '100';

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  document.body.appendChild(canvas);

  const totalCount = intensity === 'high' ? 110 : 80;
  const particles = [];

  const spawnBurst = (originX, originY, baseAngle, spread, count) => {
    for (let i = 0; i < count; i += 1) {
      const angle = baseAngle + (Math.random() - 0.5) * spread;
      const speed = 6 + Math.random() * 10;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 6 + Math.random() * 5,
        h: 4 + Math.random() * 4,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        tilt: Math.random() * Math.PI,
        vTilt: 0.08 + Math.random() * 0.1,
        alpha: 1,
      });
    }
  };

  const sideCount = Math.floor(totalCount * 0.35);
  const centerCount = totalCount - sideCount * 2;
  spawnBurst(width * 0.12, height * 0.72, -Math.PI * 0.32, 0.65, sideCount);
  spawnBurst(width * 0.88, height * 0.72, -Math.PI * 0.68, 0.65, sideCount);
  spawnBurst(width * 0.5, height * 0.22, Math.PI * 0.5, Math.PI * 0.9, centerCount);

  const startTime = performance.now();
  const durationMs = 2200;
  let rafId = null;

  const tick = (now) => {
    const elapsed = now - startTime;
    ctx.clearRect(0, 0, width, height);

    const fadeStart = durationMs * 0.6;
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.32;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot;
      p.tilt += p.vTilt;
      if (elapsed > fadeStart) {
        p.alpha = Math.max(0, 1 - (elapsed - fadeStart) / (durationMs - fadeStart));
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.scale(1, Math.cos(p.tilt));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (elapsed < durationMs) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      if (rafId) window.cancelAnimationFrame(rafId);
      canvas.remove();
    }
  };

  rafId = window.requestAnimationFrame(tick);
}
