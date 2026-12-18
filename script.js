/* Card tilt (your code) */
const cards = document.querySelectorAll('.card');
const maxTilt = 7; // degrees
 
cards.forEach(card => {
  card.addEventListener('mousemove', e => {
    if (card.closest('.dragging')) return;   // NEW: don't tilt while spinning the carousel
 
    const rect = card.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
 
    card.style.transition = 'none';   // follow the mouse instantly
    card.style.transform =
      `perspective(800px) rotateX(${-ny * maxTilt}deg) rotateY(${nx * maxTilt}deg) scale(1.03)`;
  });
 
  card.addEventListener('mouseleave', () => {
    card.style.transition = 'transform 0.4s ease-out';  // ease back to flat
    card.style.transform = '';
  });
});

/* Fade out before following a link to another page */
document.querySelectorAll('a[href]').forEach(a => {
  a.addEventListener('click', e => {
    const url = new URL(a.href);
    const sameSiteLink = url.origin === location.origin;
    const justAnchor = url.pathname === location.pathname && url.hash;
    if (!sameSiteLink || justAnchor || a.target === '_blank' || e.metaKey || e.ctrlKey) return;

    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(() => { location.href = a.href; }, 300);   // wait for the fade, then go
  });
});

/* If the user hits Back, don't leave the page stuck faded out */
window.addEventListener('pageshow', e => {
  if (e.persisted) document.body.classList.remove('leaving');
});
 