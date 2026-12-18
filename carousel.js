const carousel = document.getElementById('carousel');
 
if (carousel) {
  const slots  = [...carousel.querySelectorAll('.slot')];
  const blurbs = [...document.querySelectorAll('.blurb')];
  const N = slots.length;
 
  /* pos = which book is in the middle, as a decimal (2.0 = book 2 centered, 2.5 = between 2 and 3).
     Everything on screen is drawn from this one number. */
  let pos = 0, vel = 0, target = null;
  let dragging = false, lastX = 0, lastT = 0, moved = 0;
  let spacing = 270, selected = -1;
 
  const mod = (n, m) => ((n % m) + m) % m;
 
  function measure() { spacing = Math.min(270, carousel.clientWidth / 2.4); }
  window.addEventListener('resize', measure);
  measure();
 
  /* ---- Draw every cover from pos ---- */
  function render() {
    slots.forEach((slot, i) => {
      const d = mod(i - pos + N / 2, N) - N / 2;   // signed distance from center, wraps around
      const a = Math.abs(d);
      slot.style.transform =
        `translate(-50%, -50%) translateX(${d * spacing}px) translateZ(${-a * 120}px) rotateY(${-d * 25}deg) scale(${1 - Math.min(a, 2) * 0.12})`;
      slot.style.opacity = Math.max(0, 1 - a * 0.35);
      slot.style.zIndex = 100 - Math.round(a * 10);
    });
  }
 
  function goTo(i) {
    vel = 0;
    const delta = mod(i - pos + N / 2, N) - N / 2;  // shortest way round
    target = Math.round(pos + delta);
  }
 
  /* ---- Animation loop: coast after a flick, then snap to the nearest book ---- */
  function tick() {
    if (!dragging) {
      if (Math.abs(vel) > 0.01) {
        pos += vel;
        vel *= 0.96;                      // friction: closer to 1 = longer spin
      } else {
        const goal = target !== null ? target : Math.round(pos);
        pos += (goal - pos) * 0.12;       // ease into place
        if (Math.abs(goal - pos) < 0.001) {
          pos = goal; target = null;
          const i = mod(goal, N);
          if (i !== selected) select(i);
        }
      }
    }
    render();
    requestAnimationFrame(tick);
  }
 
  /* ---- Click a cover ---- */
  slots.forEach((slot, i) => {
    slot.addEventListener('click', () => { if (moved < 6) goTo(i); });
  });
 
  /* ---- Click and drag / flick ---- */
  carousel.addEventListener('dragstart', e => e.preventDefault());  // stops the browser's image-drag ghost
 
  carousel.addEventListener('pointerdown', e => {
    dragging = true; moved = 0; vel = 0; target = null;
    lastX = e.clientX; lastT = performance.now();
    carousel.classList.add('dragging');
  });
 
  window.addEventListener('pointermove', e => {
    if (!dragging) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    pos -= dx / spacing;
    moved += Math.abs(dx);
    const frames = Math.max((now - lastT) / 16.67, 0.5);
    vel = 0.7 * vel + 0.3 * ((-dx / spacing) / frames);   // smoothed speed
    vel = Math.max(-0.8, Math.min(0.8, vel));             // speed limit
    lastX = e.clientX; lastT = now;
  });
 
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    carousel.classList.remove('dragging');
    if (performance.now() - lastT > 80) vel = 0;  // paused before release = precise pick, no flick
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
 
  carousel.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { vel = 0; target = Math.round(pos) + 1; }
    if (e.key === 'ArrowLeft')  { vel = 0; target = Math.round(pos) - 1; }
  });
 
  /* ---- A book was selected: show its blurb, change the page color ---- */
  /* One gradient layer per book, stacked behind the page */
const bgLayers = blurbs.map(b => {
  const layer = document.createElement('div');
  layer.className = 'bg';
  layer.style.background = b.dataset.gradient || b.dataset.bg || 'transparent';
  document.body.prepend(layer);
  return layer;
});

function select(i) {

  selected = i;
  const b = blurbs[i];

  blurbs.forEach((el, k) => el.classList.toggle('active', k === i));
  bgLayers.forEach((layer, k) => layer.classList.toggle('on', k === i));

  if (b.dataset.accent) document.documentElement.style.setProperty('--accent', b.dataset.accent);
  if (b.dataset.text) document.documentElement.style.setProperty('--text', b.dataset.text);
  else document.documentElement.style.removeProperty('--text');

  if (typeof FX !== 'undefined') FX.set(b.dataset.fx, b.dataset.accent);
  
  try { sessionStorage.setItem('selectedBook', i); } catch (e) {}

  if (b.dataset.h1) document.documentElement.style.setProperty('--h1', b.dataset.h1);
else document.documentElement.style.removeProperty('--h1');
}
 
let startIndex = 0;
try {
  const saved = parseInt(sessionStorage.getItem('selectedBook'), 10);
  if (saved >= 0 && saved < N) startIndex = saved;
} catch (e) {}

pos = startIndex;        // put that book in the middle
select(startIndex);      // show its blurb, colors and animation
tick();


}
 