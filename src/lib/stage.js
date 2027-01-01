/** The paper a canvas toy is drawn on: its size, the inks of the stock in use, and a new drawing when either changes. */
export function stage(canvas, draw) {
  const ctx = canvas.getContext('2d');
  const size = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  };
  const resize = new ResizeObserver(size);
  resize.observe(canvas);
  const stock = new MutationObserver(() => draw());
  stock.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const style = getComputedStyle(canvas);
  /** One of the palette's, by the end of its name. The canvas's own colour lags behind it where motion is off. */
  const colour = (name) => style.getPropertyValue(`--color-${name}`).trim();
  return {
    ctx,
    ink: () => colour('ink'),
    colour,
    destroy() {
      resize.disconnect();
      stock.disconnect();
    },
  };
}
