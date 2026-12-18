/* Background animation engine.
   Owns the canvas, the animation loop, and the cursor position.
   Each effect lives in its own file and registers itself with FX.register(). */
const FX = (() => {
  const effects = {};
  const mouse = { x: -9999, y: -9999, vx: 0, vy: 0 };   // cursor position + speed (pixels per event)
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 
  const canvas = document.createElement('canvas');
  canvas.id = 'fx';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
 
  let w = 0, h = 0, current = null, color = '255, 255, 255', fade = 0;
 
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (current) current.init(w, h);
  }
  window.addEventListener('resize', resize);
  resize();
 
  /* ---- cursor tracking (shared by every effect) ---- */
  window.addEventListener('pointermove', e => {
    if (mouse.x > -999) {
      mouse.vx = mouse.vx * 0.5 + (e.clientX - mouse.x) * 0.5;
      mouse.vy = mouse.vy * 0.5 + (e.clientY - mouse.y) * 0.5;
    }
    mouse.x = e.clientX; mouse.y = e.clientY;
  });
  function hideMouse() { mouse.x = mouse.y = -9999; mouse.vx = mouse.vy = 0; }
  document.documentElement.addEventListener('pointerleave', hideMouse);
  window.addEventListener('pointerup', e => { if (e.pointerType === 'touch') hideMouse(); });
 
  function hexToRgb(hex) {
    const n = parseInt(hex.replace('#', ''), 16);
    return `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
  }
 
  function loop(t) {
    ctx.clearRect(0, 0, w, h);
    if (current) {
      fade = Math.min(1, fade + 0.02);              // fade the new effect in
      ctx.globalAlpha = fade;
      current.frame(ctx, t, w, h, mouse, color);
      ctx.globalAlpha = 1;
    }
    mouse.vx *= 0.9; mouse.vy *= 0.9;               // cursor speed settles to 0 when you stop
    requestAnimationFrame(loop);
  }
  if (!reduce) requestAnimationFrame(loop);
 
  return {
    register(name, effect) { effects[name] = effect; },
    set(name, accentHex) {                          // called by carousel.js when a book is selected
      color = hexToRgb(accentHex || '#ffffff');
      current = effects[name] || null;
      fade = 0;
      if (current) current.init(w, h);
    },
  };
})();
 