/**
 * The way from the front page into the site, and back: the next page opens out of the thing the robot holds up,
 * first small in its place and then as large as the window. Going back, the page closes into the thing again.
 * It has to run before a page is first drawn, so it stands in the head of each. A browser without view transitions
 * between pages, or a visitor who wants stillness, changes page as ever.
 */
function through() {
  // A page that was kept, and comes back, is shown more than once.
  let fresh = true;
  addEventListener('pagereveal', ({ viewTransition: change }) => {
    const first = fresh;
    fresh = false;
    if (!change) return;
    const quiet = () => {};
    change.ready.catch(quiet);
    change.finished.catch(quiet);
    const here = location.pathname === '/';
    const from = window.navigation?.activation?.from?.url
      ?? (!here && first && performance.getEntriesByType('navigation')[0]?.type === 'navigate' && document.referrer);
    const past = from && new URL(from).pathname;
    let held;
    try { held = JSON.parse(sessionStorage.getItem('held')); } catch { held = null; }
    const box = held && past && (here ? held.back[past.split('/')[1]] : past === '/' && held.on);
    const [w, h] = [innerWidth, innerHeight];
    if (!box || held.w !== w || Math.abs(held.h - h) > 120 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change.skipTransition();
      return;
    }
    const root = document.documentElement;
    root.dataset.through = here ? 'out' : 'in';
    // It waits a moment until the page it opens, or the robot it closes into, is there.
    const there = new Promise((go) => {
      if (here ? root.classList.contains('drawn') : document.readyState !== 'loading') go();
      document.addEventListener(here ? 'drawn' : 'DOMContentLoaded', go, { once: true });
      setTimeout(go, 700);
    });
    change.ready.then(() => {
      // On a phone the picture of the page also covers the browser's bar above it, and the boxes are measured from below that.
      const tall = parseFloat(getComputedStyle(root, '::view-transition-group(root)').height) || h;
      const [l0, t0, r0, b0] = box;
      const small = [l0, t0 + tall - h, r0, b0 + tall - h];
      const frames = [];
      for (let k = 0; k <= 30; k += 1) {
        const t = here ? 1 - k / 30 : k / 30;
        const e = t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
        const [l, a, r, b] = small.map((v, j) => v + ([0, 0, w, tall][j] - v) * e);
        frames.push({ transform: `translate(${l}px, ${a}px)`, width: `${r - l}px`, height: `${b - a}px`, borderWidth: `${Math.min(1.5, 9 - 9 * e)}px`, opacity: Math.min(1, t * 9) });
      }
      const open = root.animate(frames, { pseudoElement: `::view-transition-${here ? 'old' : 'new'}(root)`, duration: here ? 460 : 620, fill: 'both' });
      open.pause();
      there.then(() => open.play());
    }, quiet);
    change.finished.then(() => { delete root.dataset.through; }, quiet);
  });
}

// The page that opens lies over the page it opens from, with a rim of ink. It is seen there at once: the fade a page
// comes in with is over before it starts.
const STYLE = `@view-transition { navigation: auto }
[data-through]::view-transition-old(root), [data-through]::view-transition-new(root) { animation: none; mix-blend-mode: normal }
[data-through=in]::view-transition-new(root), [data-through=out]::view-transition-old(root) { z-index: 1; inset: 0 auto auto 0; box-sizing: border-box; border: 0 solid #1a237e; object-fit: cover; object-position: top; overflow: clip }
[data-through=in][data-theme=dark]::view-transition-new(root), [data-through=out][data-theme=dark]::view-transition-old(root) { border-color: #efe9dc }
[data-through] .route { animation-duration: 1ms }`;

export const THROUGH = `<style>${STYLE.replace(/\n/g, '')}</style>\n    <script>(${through.toString().replace(/^\s*\/\/.*$/gm, '').replace(/\n\s*/g, ' ')})();</script>`;
