/** When to draw, and how finely: nothing at rest, and fewer points while moving on a machine that can't keep up. */

/** `step(seconds)` moves everything on and answers whether anything still moves. `paint()` draws it. */
export function createPace({ ink, step, paint }) {
  let raf = 0;
  let last = 0;
  let before = 0; // the gap between frames before the last step down
  let over = false; // drawing fewer points was no help
  const gaps = [];
  function spare(gap) {
    if (gap > 500) gaps.length = 0;
    else gaps.push(gap);
    if (gaps.length < 6) return;
    const middle = gaps.sort((a, b) => a - b)[gaps.length >> 1];
    // One that is far behind is helped at once.
    if (gaps.length < 20 && middle < 60) return;
    gaps.length = 0;
    if (before && middle > before * 0.9) {
      ink.look.coarse /= 0.75;
      over = true;
    } else if (middle > 20 && ink.look.coarse > 0.5 && !over) {
      before = middle;
      ink.look.coarse *= 0.75;
      return;
    }
    before = 0;
  }
  function frame(now) {
    const gap = last ? now - last : 16;
    if (last) spare(gap);
    last = now;
    if (step(Math.min(0.1, Math.max(0.001, gap / 1000)))) {
      raf = requestAnimationFrame(frame);
      paint();
      return;
    }
    raf = 0;
    // The still picture is drawn with all of its points.
    const was = ink.look.coarse;
    ink.look.coarse = 1;
    paint();
    ink.look.coarse = was;
  }
  return {
    get asleep() { return !raf; },
    wake() {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
