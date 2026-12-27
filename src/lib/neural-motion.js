export function trackField(element) {
  if (!window.matchMedia('(pointer: fine)').matches) return () => {};
  let raf = 0, x = 0, y = 0;
  function move(event) {
    x = (event.clientX / innerWidth - .5) * 42;
    y = (event.clientY / innerHeight - .5) * 30;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      element.style.setProperty('--field-x', x + 'px');
      element.style.setProperty('--field-y', y + 'px');
    });
  }
  window.addEventListener('pointermove', move, { passive: true });
  return () => {
    window.removeEventListener('pointermove', move);
    cancelAnimationFrame(raf);
  };
}
