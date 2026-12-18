/* Stars: white four-point sparkles that slowly rotate around a pivot, like a night-sky timelapse.
   Cursor: the field shifts slightly with it (parallax), stars near it light up,
   and the closest few get "locked on" with tracking boxes, labels and a line back to the cursor. */
FX.register('stars', {
  /* ---- tweak these ---- */
  speed: 0.02,           // rotation in radians per second (negative = other direction, 0.05 = fast)
  pivot: [0.65, 0.2],    // what the sky turns around, as a fraction of the screen [x, y]
  trail: 0.04,           // length of each star's faint streak in radians (0 = no streaks)
  density: 6,            // stars per 100,000 square pixels
  trackRadius: 200,      // how close (px) a star must be to the cursor to get tracked
  maxBoxes: 3,           // how many tracking boxes at once
  labels: ['ERROR', 'UNKNOWN ENTITY', 'ERROR', 'SIGNAL LOST', 'NO DATA'],
 
  init(w, h) {
    this.px = w * this.pivot[0];
    this.py = h * this.pivot[1];
    // radius needed so the rotating sky always covers the whole screen
    const R = Math.max(
      Math.hypot(this.px, this.py), Math.hypot(w - this.px, this.py),
      Math.hypot(this.px, h - this.py), Math.hypot(w - this.px, h - this.py)
    ) + 60;
    const n = Math.min(450, Math.round(this.density * Math.PI * R * R / 100000));
 
    // each star is stored as an angle and distance from the pivot
    this.p = Array.from({ length: n }, () => ({
      a: Math.random() * 6.283,
      r: R * Math.sqrt(Math.random()),             // sqrt keeps stars evenly spread across the disc
      s: 2 + Math.random() ** 2 * 7,               // sparkle size: mostly small, a few big
      ph: Math.random() * 6.28,
      sx: 0, sy: 0,                                // where it's drawn this frame
    }));
    this.boxes = new Map();                        // star index -> tracking box
  },
 
  /* four-point sparkle with curved, pinched sides */
  sparkle(ctx, x, y, s) {
    const c = s * 0.2;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x + c, y - c, x + s, y);
    ctx.quadraticCurveTo(x + c, y + c, x, y + s);
    ctx.quadraticCurveTo(x - c, y + c, x - s, y);
    ctx.quadraticCurveTo(x - c, y - c, x, y - s);
    ctx.fill();
  },
 
  frame(ctx, t, w, h, mouse) {
    const active = mouse.x > -999;
    const ox = active ? (mouse.x - w / 2) / w : 0;   // -0.5 to 0.5
    const oy = active ? (mouse.y - h / 2) / h : 0;
    const rot = (t / 1000) * this.speed;             // how far the whole sky has turned
    const dir = this.speed < 0 ? -1 : 1;
 
    /* 1. work out where each star is drawn, and which are near the cursor */
    const near = [];
    this.p.forEach((p, i) => {
      const ang = p.a + rot;
      p.sx = this.px + Math.cos(ang) * p.r - ox * p.s * 6;   // rotate around the pivot, then parallax
      p.sy = this.py + Math.sin(ang) * p.r - oy * p.s * 6;
      if (active) {
        const d = Math.hypot(p.sx - mouse.x, p.sy - mouse.y);
        if (d < this.trackRadius) near.push({ i, d });
      }
    });
    near.sort((a, b) => a.d - b.d);
    const wanted = new Set(near.slice(0, this.maxBoxes).map(n => n.i));
 
    /* 2. draw the stars (white) and their faint trails */
    ctx.lineWidth = 1;
    for (const p of this.p) {
      if (p.sx < -30 || p.sx > w + 30 || p.sy < -30 || p.sy > h + 30) continue;   // off screen
 
      const tw = 0.6 + 0.4 * Math.abs(Math.sin(t / 700 + p.ph));
      const d = active ? Math.hypot(p.sx - mouse.x, p.sy - mouse.y) : 9999;
      const lit = d < this.trackRadius;
 
      if (this.trail > 0) {                          // streak along the star's circular path
        const ang = p.a + rot;
        const a0 = Math.min(ang, ang - dir * this.trail);
        const a1 = Math.max(ang, ang - dir * this.trail);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.12 + 0.1 * tw})`;
        ctx.beginPath();
        ctx.arc(this.px - ox * p.s * 6, this.py - oy * p.s * 6, p.r, a0, a1);
        ctx.stroke();
      }
 
      ctx.fillStyle = `rgba(255, 255, 255, ${lit ? 1 : 0.35 + 0.65 * tw})`;
      this.sparkle(ctx, p.sx, p.sy, p.s * (lit ? 1.4 : tw));
    }
 
    /* 3. tracking boxes: lock on to new targets, release old ones */
    for (const i of wanted) {
      if (!this.boxes.has(i)) {
        this.boxes.set(i, {
          x: mouse.x, y: mouse.y,                     // starts at the cursor and flies to the star
          size: 90, alpha: 0,                         // starts big and shrinks onto the target
          target: 14 + Math.random() * 20,
          aspect: 0.8 + Math.random() * 0.8,
          label: this.labels[Math.floor(Math.random() * this.labels.length)],
        });
      }
    }
 
    ctx.font = '700 10px "Helvetica Neue", Arial, sans-serif';
    ctx.textBaseline = 'bottom';
 
    for (const [i, b] of this.boxes) {
      const p = this.p[i];
      const keep = wanted.has(i);
      b.x += (p.sx - b.x) * 0.2;                      // boxes follow their drifting star
      b.y += (p.sy - b.y) * 0.2;
      b.size += (b.target - b.size) * 0.15;
      b.alpha += ((keep ? 1 : 0) - b.alpha) * (keep ? 0.15 : 0.2);
      if (!keep && b.alpha < 0.03) { this.boxes.delete(i); continue; }
 
      const bw = b.size, bh = b.size * b.aspect;
      ctx.strokeStyle = `rgba(255, 255, 255, ${b.alpha * 0.9})`;
      ctx.fillStyle = `rgba(255, 255, 255, ${b.alpha})`;
 
      ctx.strokeRect(b.x - bw, b.y - bh, bw * 2, bh * 2);          // the box
      ctx.fillText(b.label, b.x - bw, b.y - bh - 3);               // label above it
 
      if (active) {                                                 // line back to the cursor
        ctx.strokeStyle = `rgba(255, 255, 255, ${b.alpha * 0.3})`;
        ctx.beginPath();
        ctx.moveTo(mouse.x, mouse.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  },
});
 