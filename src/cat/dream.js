/** As many as can be told apart. It shows all of them on its own shelves, where that is what there is to see. */
const SHOWN = [44, 26, 16];

/** Draws what the cat thinks of before a jump: thin arcs for the futures it only tried, a red one for where it will go. */
export function createDream(canvas) {
  const air = canvas.getContext('2d');
  let thought = null;
  let top = 0;

  /** Part of one jump, as the curve it is. */
  const arc = ({ x, y, vx, vy, t }, part) => {
    const s = t * part;
    air.moveTo(x, y);
    air.quadraticCurveTo(x + (vx * s) / 2, y + (vy * s) / 2, x + vx * s, y + vy * s + 0.5 * thought.g * s * s);
  };
  const trace = (colour, width, alpha) => {
    Object.assign(air, { strokeStyle: colour, lineWidth: width, globalAlpha: alpha });
    air.stroke();
  };
  const wipe = () => {
    air.setTransform(1, 0, 0, 1, 0, 0);
    air.clearRect(0, 0, canvas.width, canvas.height);
  };

  return {
    get thought() {
      return thought;
    },
    /**
     * `span` is how long it takes over it, `g` how hard it thinks things fall, `all` whether to show every one,
     * and `words` the boxes on the page that the lines go behind.
     */
    start({ seen, all, ...next }, ratio) {
      const drawn = seen.map((tried, deep) => {
        const landed = tried.filter(({ end }) => end);
        const each = all ? 1 : Math.ceil(landed.length / SHOWN[deep]);
        return landed.filter((_, i) => i % each === 0);
      });
      thought = { ...next, seen: drawn, age: 0, gone: 0, after: 0 };
      const [wide, tall] = [document.documentElement.clientWidth, window.innerHeight];
      top = Math.min(window.scrollY, document.documentElement.scrollHeight - tall);
      Object.assign(canvas, { width: wide * ratio, height: tall * ratio });
      Object.assign(canvas.style, { width: `${wide}px`, height: `${tall}px`, transform: `translateY(${top}px)` });
    },
    forget() {
      thought = null;
      wipe();
    },
    draw(dt, { leapt, landed, missed, inks, ratio }) {
      if (!thought) return;
      thought.age += dt;
      if (leapt) thought.gone += dt;
      // Where it missed, the line stays long enough to see by how much.
      if (landed) thought.after += missed ? dt / 4 : dt;
      const { seen, chain, words, age, span, gone, after } = thought;
      wipe();
      if (after > 0.8) {
        thought = null;
        return;
      }
      air.setTransform(ratio, 0, 0, ratio, 0, -top * ratio);
      const grown = (from, long) => Math.max(0, Math.min(1, (age / span - from) / long));
      const faint = Math.exp(-gone * 5);
      seen.forEach((tried, deep) => {
        const part = grown(0.05 + deep * 0.16, 0.34);
        if (!part || faint < 0.02) return;
        air.beginPath();
        for (const jump of tried) arc(jump, part * (2 - part));
        // Bare paper on either side of each line, so that it can be seen on a picture too.
        trace(inks.paper, 3.4, [0.6, 0.35, 0.25][deep] * faint);
        trace(inks.ink, 1.1, [0.9, 0.5, 0.32][deep] * faint);
      });
      const part = grown(0.66, 0.2);
      if (part) {
        const left = Math.exp(-after * 6);
        air.beginPath();
        chain.forEach((jump, i) => arc(jump, Math.max(0, Math.min(1, part * chain.length - i))));
        trace(inks.paper, 6, 0.85 * left);
        trace(inks.seal, 2.6, left);
      }
      for (const [l, t, r, b] of words) air.clearRect(l - 2, t, r - l + 4, b - t);
    },
  };
}
