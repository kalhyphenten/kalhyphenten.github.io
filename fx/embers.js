/* Embers rise upward. The cursor pushes them away. */
FX.register('embers', {
  init(w, h) {
    this.p = Array.from({ length: 70 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 1 + Math.random() * 2.5,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(0.4 + Math.random() * 1.2),
      ph: Math.random() * 6.28,
    }));
  },
  frame(ctx, t, w, h, mouse, color) {
    for (const p of this.p) {
      // push away from the cursor (within 150px)
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 150 && d > 1) {
        const f = (150 - d) / 150;
        p.x += (dx / d) * f * 5;
        p.y += (dy / d) * f * 5;
      }
      p.x += p.vx + Math.sin(t / 900 + p.ph) * 0.3;
      p.y += p.vy;
      if (p.y < -10) p.y = h + 10;
      if (p.y > h + 10) p.y = -10;
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
 
      ctx.fillStyle = `rgba(${color}, 0.6)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fill();
    }
  },
});
 