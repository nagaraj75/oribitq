/* Lightweight motion hooks; no dependencies. */
(() => {
  const scene = document.querySelector('.universe');
  if (!scene) return;
  // Slight pointer parallax on desktop, disabled for reduced-motion users.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  scene.addEventListener('pointermove', (event) => {
    const rect = scene.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    scene.style.setProperty('--pointer-x', `${x * 8}px`);
    scene.style.setProperty('--pointer-y', `${y * 8}px`);
  });
  scene.addEventListener('pointerleave', () => {
    scene.style.setProperty('--pointer-x', '0px');
    scene.style.setProperty('--pointer-y', '0px');
  });
})();
