/* Storm: fast rectangular rain, slow fog, random lightning.
   Cursor: moving it blows the rain sideways, parts the fog,
   and lightning often strikes near where your cursor is. */
FX.register('storm', {
  /* ---- tweak these ---- */
  rainAmount: 1,            // 1 = normal, 2 = downpour, 0.5 = drizzle
  strikeGap: [2500, 9000],  // random wait between lightning strikes (milliseconds)
  fogBlobs: 7,
 
  newDrop(w, h, anywhere) {
    const z = 0.4 + Math.random() * 0.6;            // depth: small = far away, 1 = close
    return {
      x: Math.random() * (w + 200) - 100,
      y: anywhere ? Math.random() * h : -40,
      z,
      len: (14 + Math.random() * 18) * z,           // rectangle length
      wd: 1 + z * 1.2,                              // rectangle width
      vy: (20 + Math.random() * 12) * z,            // fall speed (pixels per frame)
    };
  },
 
  init(w, h) {
    const count = Math.min(240, Math.round((w / 8) * this.rainAmount));
    this.drops = Array.from({ length: count }, () => this.newDrop(w, h, true));
    this.fog = Array.from({ length: this.fogBlobs }, () => ({
      x: Math.random() * w,
      y: h * (0.3 + Math.random() * 0.7),
      r: 200 + Math.random() * 250,
      vx: (Math.random() - 0.5) * 0.3,
    }));
    this.wind = 2;
    this.flash = 0;
    this.bolt = null;
    this.next = null;      // time of the next strike (set on the first frame)
    this.echo = null;      // time of the quick second flicker
  },
 
  makeBolt(w, h, mouse) {
    const nearCursor = mouse.x > -999 && Math.random() < 0.6;
    let x = nearCursor ? mouse.x + (Math.random() - 0.5) * 200 : w * (0.15 + Math.random() * 0.7);
    const endY = h * (0.55 + Math.random() * 0.3);
    const lines = [], main = [[x, 0]];
    let y = 0;
    while (y < endY) {
      y += 20 + Math.random() * 30;
      x += (Math.random() - 0.5) * 70;
      main.push([x, y]);
      if (Math.random() < 0.2) {                     // occasionally split off a branch
        const br = [[x, y]];
        let bx = x, by = y;
        for (let k = 0; k < 3 + Math.random() * 4; k++) {
          by += 15 + Math.random() * 20;
          bx += (Math.random() - 0.3) * 60;
          br.push([bx, by]);
        }
        lines.push({ pts: br, width: 1.2 });
      }
    }
    lines.push({ pts: main, width: 2.5 });
    return lines;
  },
 
  frame(ctx, t, w, h, mouse, color) {
    const active = mouse.x > -999;
 
    /* ---- fog: big soft blobs that drift and part around the cursor ---- */
    for (const f of this.fog) {
      f.x += f.vx;
      if (f.x < -f.r) f.x = w + f.r;
      if (f.x > w + f.r) f.x = -f.r;
      if (active) {
        const dx = f.x - mouse.x, dy = f.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < f.r && d > 1) { f.x += (dx / d) * 0.8; f.y += (dy / d) * 0.4; }
      }
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, 'rgba(210, 220, 230, 0.10)');
      g.addColorStop(1, 'rgba(210, 220, 230, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
 
    /* ---- rain: thin rectangles, tilted by the wind ---- */
    const target = 2 + (active ? (mouse.x / w - 0.5) * 14 : 0) + Math.max(-6, Math.min(6, mouse.vx * 0.3));
    this.wind += (target - this.wind) * 0.05;
    for (let i = 0; i < this.drops.length; i++) {
      const p = this.drops[i];
      const vx = this.wind * p.z;
      p.x += vx;
      p.y += p.vy;
      if (p.y > h + 40) { this.drops[i] = this.newDrop(w, h, false); continue; }
 
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-Math.atan2(vx, p.vy));             // lean in the direction it's falling
      ctx.fillStyle = `rgba(${color}, ${0.25 + p.z * 0.35})`;
      ctx.fillRect(-p.wd / 2, -p.len, p.wd, p.len);
      ctx.restore();
    }
 
    /* ---- lightning: random timing, bolt + screen flash + quick second flicker ---- */
    if (this.next === null) this.next = t + 1500 + Math.random() * 3000;
    if (t >= this.next) {
      this.flash = 1;
      this.bolt = this.makeBolt(w, h, mouse);
      this.echo = t + 90 + Math.random() * 120;
      this.next = t + this.strikeGap[0] + Math.random() * (this.strikeGap[1] - this.strikeGap[0]);
    }
    if (this.echo !== null && t >= this.echo) { this.flash = 0.75; this.echo = null; }
 
    if (this.flash > 0.02) {
      ctx.fillStyle = `rgba(248, 248, 248, ${this.flash * 0.45})`;
      ctx.fillRect(0, 0, w, h);
 
      if (this.bolt) {
        ctx.save();
        ctx.shadowColor = 'rgba(190, 210, 255, 1)';
        ctx.shadowBlur = 22;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, this.flash * 1.3)})`;
        for (const l of this.bolt) {
          ctx.lineWidth = l.width;
          ctx.beginPath();
          l.pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
        }
        ctx.restore();
      }
      this.flash *= 0.87;                            // fade out
    } else {
      this.flash = 0;
      this.bolt = null;
    }
  },
});
 