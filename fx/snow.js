/* Snow falls and sways. Moving the cursor sweeps nearby flakes along with it. */
FX.register('snow', {
  init(w, h) {
    this.p = Array.from({ length: 90 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 1 + Math.random() * 2.5,
      vy: 0.4 + Math.random(),
      ph: Math.random() * 6.28,
      dx: 0,                         // extra sideways speed from the cursor
    }));
  },
  frame(ctx, t, w, h, mouse, color) {
    for (const p of this.p) {
      const dx = p.x - mouse.x, dy = p.y - mouse.y;
      if (dx * dx + dy * dy < 14400) {          // within 120px of the cursor
        p.dx += mouse.vx * 0.08;
        p.y += mouse.vy * 0.08;
      }
      p.dx *= 0.95;                              // the push fades out
      p.x += p.dx + Math.sin(t / 1000 + p.ph) * 0.4;
      p.y += p.vy;
      if (p.y > h + 10) p.y = -10;
      if (p.y < -10) p.y = h + 10;
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
 
      ctx.fillStyle = `rgba(${color}, 0.7)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fill();
    }
  },
});
 