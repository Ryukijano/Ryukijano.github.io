/** The sheet on /playground that is wiped with colour, and the memory that finds a picture for it. */
import { INKS } from '../data/inks';
import { ACROSS, HELD, PIECE, SHEET, WIPES } from '../data/memory';
import { H, W, bare, cells, hold, rgb, wipe } from './hopfield';
import { stage } from './stage';

const IDS = Object.keys(HELD);
/** One picture has won when it has this much of the mix. */
const WON = 0.9;
/** Steps a second, and the most of them. */
const RATE = 60;
const MOST = 400;
/** Milliseconds to add another colour in, and before it takes up the wipe it opens on. */
const PATIENCE = 2200;
const OPENING = 900;
/** How far down the bands go that are laid by key, one after another. */
const BANDS = [0.2, 0.8, 0.5];

const paper = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
const corner = (n) => [(n % ACROSS) * PIECE.w, Math.floor(n / ACROSS) * PIECE.h];

/** Fetched once, however many of these there are. */
let held;
async function fetchHeld() {
  const all = Object.assign(new Image(), { src: SHEET });
  await all.decode();
  const ctx = paper(all.naturalWidth, all.naturalHeight).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(all, 0, 0);
  const pixels = ctx.getImageData(0, 0, all.naturalWidth, all.naturalHeight);
  return { all, net: hold(IDS.map((_, n) => cells(pixels, ...corner(n), PIECE.w / W))) };
}
const ready = () => (held ??= fetchHeld().catch((error) => {
  held = null;
  throw error;
}));

/** `report` hears { text, found }: what there is to say, and the picture it has settled on, if it has. */
export function memory(canvas, report) {
  const small = paper(W, H);
  const mix = paper(PIECE.w, PIECE.h);
  let sheet = bare();
  let moving = false;
  let task = 0;
  let timer = 0;
  let raf = 0;
  /** What it is on: the shares of the mix, and how far the picture has come up over the ink. */
  let share = null;
  let shown = 0;
  let pieces = null;
  let turn = 0;
  let untouched = true;
  /** Whether the wipe on the sheet is the example, and not the reader's own. */
  let ours = true;
  let settled = false;
  let bands = 0;
  let view = null;

  function draw() {
    if (!view) return;
    const { ctx } = view;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    ctx.clearRect(0, 0, w, h);
    if (shown < 1) {
      const s = small.getContext('2d');
      const image = s.createImageData(W, H);
      sheet.forEach((colour, k) => colour && image.data.set([...colour.map((x) => x * 255), 255], 4 * k));
      s.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, w, h);
    }
    if (!share) return;
    // An average, one picture at a time: each is laid on at its share of what is down so far.
    const m = mix.getContext('2d');
    let down = 0;
    for (const [part, n] of share.map((part, n) => [part, n]).sort(([a], [b]) => b - a)) {
      if (part < 0.006) break;
      down += part;
      m.globalAlpha = part / down;
      m.drawImage(pieces, ...corner(n), PIECE.w, PIECE.h, 0, 0, PIECE.w, PIECE.h);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = shown;
    ctx.drawImage(mix, 0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  const stop = () => {
    task += 1;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
  };

  /** Takes the picture off, and leaves the ink. */
  const lift = () => {
    stop();
    untouched = false;
    settled = false;
    share = null;
    shown = 0;
  };

  const clear = () => {
    lift();
    sheet = bare();
    ours = false;
    bands = 0;
    report({});
  };

  async function recall() {
    if (!sheet.some(Boolean)) return;
    const own = task;
    untouched = false;
    report({ text: 'Remembering.' });
    let net;
    try {
      ({ net, all: pieces } = await ready());
    } catch {
      if (own === task) report({ text: 'The pictures didn’t arrive, so it has nothing to remember.' });
      return;
    }
    if (own !== task) return;
    const state = net.see(sheet);
    let n = 0;
    let spare = 0;
    let last = 0;
    const resting = () => n >= MOST || Math.max(...share) > WON;
    const end = () => {
      shown = 1;
      settled = true;
      draw();
      const [[most, first], [, second]] = share.map((part, k) => [part, IDS[k]]).sort(([a], [b]) => b - a);
      report(most > WON ? { text: `It settled on ${HELD[first]}.`, found: first } : { text: `It’s stuck between ${HELD[first]} and ${HELD[second]}.` });
    };
    const step = () => {
      share = net.step(state, n);
      n += 1;
    };
    step();
    const frame = (now) => {
      const due = last ? Math.min(0.1, (now - last) / 1000) * RATE : 1;
      last = now;
      spare += due;
      for (; spare >= 1 && !resting(); spare -= 1) step();
      spare %= 1;
      shown = Math.min(1, shown + 0.05 * due);
      if (!moving) while (!resting()) step();
      if (resting() && (shown === 1 || !moving)) end();
      else {
        draw();
        raf = requestAnimationFrame(frame);
      }
    };
    raf = requestAnimationFrame(frame);
  }

  const example = () => {
    for (const [ink, down, from = 0.1, to = 0.9] of WIPES[turn % WIPES.length]) wipe(sheet, [from, down], [to, down], rgb(INKS[ink]));
    turn += 1;
    ours = true;
    draw();
  };

  view = stage(canvas, draw);
  example();

  /** Waits for another colour, and starts over each time there is one. */
  const listen = () => {
    report({ text: 'Add another colour, or wait.' });
    timer = setTimeout(recall, PATIENCE);
  };

  // The pictures are fetched a screen ahead.
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    ready().catch(() => {});
  }, { rootMargin: '100%', scrollMargin: '100%' });
  // It takes up the wipe it opens on once half of the sheet can be seen, or it fills half of a low window, and the reader stays.
  const seen = new IntersectionObserver(([{ intersectionRatio, intersectionRect, rootBounds }]) => {
    if (!untouched) {
      seen.disconnect();
      return;
    }
    clearTimeout(timer);
    if (intersectionRatio >= 0.5 || intersectionRect.height >= 0.5 * (rootBounds?.height ?? Infinity)) timer = setTimeout(recall, moving ? OPENING : 0);
  }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] });
  near.observe(canvas);
  seen.observe(canvas);

  let from = null;
  let ink = null;
  return {
    run(_on, mayMove) {
      moving = mayMove;
    },
    /** A wipe begins at a place, goes on to each that it is given, and ends. A sheet with a picture on it is cleaned first. */
    start(at, colour) {
      if (settled || ours) clear();
      else {
        lift();
        report({});
      }
      from = at;
      ink = rgb(colour);
      this.move(at);
    },
    move(at) {
      if (!from) return;
      wipe(sheet, from, at, ink);
      from = at;
      draw();
    },
    end() {
      if (!from) return;
      from = null;
      listen();
    },
    /** Another ink has been picked up, so there is more to come. */
    pick() {
      if (ours || settled || !sheet.some(Boolean)) return;
      lift();
      draw();
      listen();
    },
    /** A whole band of a colour, for a reader without a pointer. */
    band(colour) {
      const down = BANDS[(settled || ours ? 0 : bands) % BANDS.length];
      this.start([0.1, down], colour);
      this.move([0.9, down]);
      bands += 1;
      this.end();
    },
    example() {
      clear();
      example();
      timer = setTimeout(recall, moving ? OPENING : 0);
    },
    clear() {
      clear();
      draw();
    },
    destroy() {
      stop();
      near.disconnect();
      seen.disconnect();
      view.destroy();
    },
  };
}
