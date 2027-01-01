/**
 * The cat that lives on the pages. It sits, washes, sleeps, comes to where the pointer rests,
 * and can be picked up, thrown, petted and driven. This is what it does and when. How it holds
 * itself is in body.js, what it can stand on in ledges.js, how it decides in plan.js, what it
 * sees of that in dream.js, and what the reader does in hand.js.
 */
import { createBody } from './body';
import { MIND } from '../lib/mind';
import { createDream } from './dream';
import { createHand } from './hand';
import { gather, mark, nearest, same } from './ledges';
import { PULL, SPRING, heightAt, search, think, within } from './plan';
import { createSlip } from './slip';

/** Seconds: a look before the first jump and before one that follows on, how long a pointer has to rest, and the cat before it washes and sleeps. */
const LOOK = 1.25;
const NEXT = 0.55;
const RESTED = 0.4;
const WASHES = 7;
const SLEEPS = 15;
/** How often on one page it comes to where the pointer rests. After that it stays put until it is called or touched. */
const TRIPS = 3;
/** Jumps that bring it no nearer, after which it never wanted to go there. */
const VAIN = 2;
/** Seconds it takes to climb up from behind something, and how far up it is by then: first the eyes, then the rest. */
const CLIMB = 1.2;
const risen = (t) => 0.42 * smooth(t / 0.3) + 0.58 * smooth((t - 0.85) / 0.35);
const smooth = (t) => {
  const s = clamp(t, 0, 1);
  return s * s * (3 - 2 * s);
};

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

export function createCat(host) {
  const [plans, self, hold, paper] = host.children;
  const ink = self.getContext('2d');
  const dream = createDream(plans);
  const slip = createSlip(paper);
  const size = window.innerWidth < 721 ? 36 : 50;
  const g = PULL * size;
  const body = createBody(size);
  const own = { x: 0, y: 0, vx: 0, vy: 0, way: 1, mode: 'away', act: 'sit', ledge: null, through: null, for: 0, wait: 0.5 };
  let going = false;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let scrolled = 0;
  let trips = TRIPS;
  let under = null;
  let checked = 0;
  let inks = {};
  let ratio = 1;

  /** The header stays in the window on a wide screen and not on a narrow one. */
  const head = () => Math.max(0, document.querySelector('.site-nav')?.getBoundingClientRect().bottom ?? 0);
  const now = (act) => Object.assign(own, { act, for: 0 });
  /** What there is to stand on in the window, and a little `over`, since a jump may end there, or in what was the window `up` the page. */
  const world = (over = 0, up = 0) => ({
    ...gather(head() + size * 0.5 - up, window.innerHeight + over - up, size),
    size,
    g,
  });

  function colours() {
    const style = getComputedStyle(document.documentElement);
    const colour = (name) => style.getPropertyValue(`--color-${name}`).trim();
    inks = { ink: colour('ink'), paper: colour('washi'), seal: colour('seal') };
  }

  const far = ({ x, y }) => Math.hypot(x - own.x, 1.3 * (y - own.y));

  /** Makes up its mind about a place. */
  function set(goal, { ledges, words }) {
    const here = ledges.find((ledge) => same(ledge, own.ledge));
    if (!goal || !here) return;
    own.ledge = here;
    own.goal = goal;
    const choice = think(own, goal, { ledges, size, g: g * MIND.pull }, Math.min(54, MIND.many));
    if (!choice) return;
    own.trip = { ...choice, ledges, words };
    now('walk');
  }

  /** Gets down and runs through what it might do. The red one is the one it will do. */
  function crouch() {
    const { ledges, words, before } = own.trip;
    const felt = g * MIND.pull;
    const { seen, chain } = search({ x: own.x, y: own.y, ledge: own.ledge }, own.goal, { ledges, size, g: felt }, MIND.many, Math.random());
    if (!chain.length) return now('sit');
    own.count = seen.flat().length;
    slip.hide();
    dream.start({ seen, chain, words, span: before ? NEXT : LOOK, g: felt, all: own.ledge.thing?.tagName === 'I' }, ratio);
    own.way = Math.sign(chain[0].vx) || own.way;
    return now('crouch');
  }

  /** The link to what it stands on, if there is one. It is underlined, and Enter opens it. */
  function stand(ledge) {
    under?.removeAttribute('data-under');
    const on = ledge && (ledge.heading ?? ledge.thing);
    under = on && (on.closest('a') ?? on.closest('li')?.querySelector('a'));
    under?.setAttribute('data-under', '');
  }

  function arrive() {
    if (own.goal && own.count) slip.show(own, { ...world(), top: window.scrollY + head() });
    own.goal = null;
    now('stand');
  }

  function leap({ vx, vy, through = null }) {
    Object.assign(own, { mode: 'air', vx, vy, through, only: null, near: null });
    stand(null);
    now('leap');
  }

  function land(ledge, x) {
    const hard = own.vy > 1.25 * SPRING * size;
    Object.assign(own, { mode: 'ground', ledge, x, y: heightAt(ledge, x), vx: 0, vy: 0, through: null, spin: 0, hard });
    own.mark = mark(ledge);
    stand(ledge);
    now('land');
    if (ledge.thing?.tagName === 'I') {
      // A shelf gives under it. The words on a page never do.
      ledge.thing.animate({ translate: ['0', '0 4px', '0'] }, { duration: 170 });
      checked = 0.25;
    }
    if (own.goal) {
      const left = far(own.goal);
      own.vain = left > own.left - size / 2 ? own.vain + 1 : 0;
      own.left = Math.min(own.left, left);
    }
    own.missed = false;
    if (own.meant) {
      const hit = same(ledge, own.meant.ledge) && Math.abs(x - own.meant.x) < size;
      own.missed = !hit;
      if (MIND.learns) MIND.pull += (1 - MIND.pull) / 2;
      MIND.heard?.(hit);
      own.meant = null;
    }
  }

  /** Comes down on something that can be seen, where there is nothing to read on the way, and otherwise up from behind it. */
  function enter() {
    const { ledges, words } = world();
    const fit = ledges.filter(({ steps, night }) => !night && steps.at(-1)[1] - steps[0][0] > 2 * size);
    if (!fit.length) return false;
    const first = fit.find(({ heading, thing }) => heading?.tagName === 'H1' || thing?.tagName === 'I');
    const ledge = first ?? fit[Math.floor(Math.random() * Math.min(3, fit.length))];
    const [l, r] = [ledge.steps[0][0], ledge.steps.at(-1)[1]];
    const x = within(ledge, l + (r - l) * (0.6 + 0.3 * Math.random()), size);
    const y = heightAt(ledge, x);
    const top = window.scrollY + head();
    const clear = !words.some((box) => box[0] < x + size && box[2] > x - size && box[3] > top && box[3] < y);
    body.carry();
    own.way = x > window.innerWidth / 2 ? -1 : 1;
    if (clear) {
      Object.assign(own, { mode: 'air', x, y: top - size, vx: 0, vy: 0, through: null, only: ledge });
      now('fall');
    } else {
      Object.assign(own, { mode: 'ground', x, y, ledge, mark: mark(ledge) });
      stand(ledge);
      now('climb');
    }
    return true;
  }

  /** In the air. What falls here falls by the same rule as in its head. */
  function fly(dt) {
    const before = own.y;
    own.x += own.vx * dt;
    own.y += own.vy * dt + 0.5 * g * dt * dt;
    own.vy += g * dt;
    if (hand.drives) own.vy = Math.min(own.vy, 28 * size);
    const wide = document.documentElement.clientWidth;
    if ((own.x < size * 0.5 && own.vx < 0) || (own.x > wide - size * 0.5 && own.vx > 0)) own.vx *= -0.35;
    own.x = clamp(own.x, size * 0.3, wide - size * 0.3);
    if (own.vy <= 0) return;
    if (own.act === 'leap' && own.vy > 4 * size) now('fall');
    // A long way down, more of the page comes into view on the way.
    if (hand.drives && own.near && (own.looked -= dt) < 0) own.near = null;
    if (!own.near) Object.assign(own, { near: world(hand.drives ? window.innerHeight : size * 2).ledges, looked: 0.25 });
    for (const ledge of own.only ? [own.only] : own.near) {
      if (ledge === own.through || same(ledge, own.through)) continue;
      const [l, r] = [ledge.steps[0][0], ledge.steps.at(-1)[1]];
      if (own.x < l || own.x > r) continue;
      const top = heightAt(ledge, own.x);
      if (before <= top + 1 && own.y >= top) {
        land(ledge, own.x);
        break;
      }
    }
    if (own.y > window.scrollY + window.innerHeight * (hand.drives ? 2 : 1) + 3 * size) Object.assign(own, { mode: 'away', wait: 0.7, ledge: null, y: -1 });
  }

  function walk(dt, to, top) {
    const gap = to - own.x;
    const speed = Math.min(top, 1.6 + Math.abs(gap) / size);
    own.way = Math.sign(gap) || own.way;
    own.x += clamp(gap, -speed * size * dt, speed * size * dt);
    own.y = heightAt(own.ledge, own.x);
    return Math.abs(to - own.x) < 2 ? 0 : speed;
  }

  /** The ledge may have moved, as a page does while its pictures load, or gone, with the page it was on. */
  function steady() {
    const { heading, thing } = own.ledge;
    if (!(heading ?? thing).isConnected) {
      // The floor goes, and it falls on to the next page from where it was in the window.
      own.y += window.scrollY - scrolled;
      return leap({ vx: 0, vy: -4 * size, through: own.ledge });
    }
    const [left, top, bottom] = mark(own.ledge);
    const [dx, dy] = [left - own.mark[0], (own.ledge.edge === 'bottom' ? bottom - own.mark[2] : top - own.mark[1])];
    if (dx || dy) {
      own.x += dx;
      own.ledge.steps.forEach((step) => {
        step[0] += dx;
        step[1] += dx;
        step[2] += dy;
      });
      own.mark = [left, top, bottom];
      own.y = heightAt(own.ledge, own.x);
    }
    return null;
  }

  /** What it does when nobody is holding it or driving it. Gives back what its body needs to know. */
  function mind(dt) {
    const [px, py] = hand.at();
    const gap = Math.hypot(px - own.x, py - own.y + size);
    const fresh = !hand.answered || Math.hypot(px - hand.answered[0], py - hand.answered[1]) > 3 * size;
    const asked = hand.calls ? hand.still > 0.15 : trips > 0 && hand.seen && !hand.reads && fresh && hand.still > RESTED && hand.still < 5;
    switch (own.act) {
      case 'walk': {
        const { x, jump } = own.trip;
        const speed = walk(dt, x, Math.abs(own.goal.x - own.x) > 4 * size ? 7 : 3.4);
        if (speed) return { speed };
        if (jump) crouch();
        else arrive();
        return {};
      }
      case 'crouch':
        if (dream.thought.age > dream.thought.span) {
          [own.jump] = dream.thought.chain;
          leap(own.jump);
          own.meant = own.jump.end;
        }
        return { pose: 'crouch', pupil: 1, wiggle: dream.thought.age > dream.thought.span * 0.35 ? 1 : 0, rate: 18 };
      case 'climb':
        if (own.for > CLIMB) now('sit');
        return { pose: 'sit', pupil: 1, rate: 40 };
      case 'land':
        if (own.for > (own.hard ? 0.42 : 0.16)) {
          if (asked || own.vain >= VAIN) own.goal = null;
          if (own.missed) {
            // It meant to do that.
            now('wash');
            return { pose: 'wash', eye: 0.1 };
          }
          const more = own.goal && !same(own.goal.ledge, own.ledge);
          const near = !more && own.goal && Math.abs(own.goal.x - own.x) < size * 0.3;
          if (own.goal && !near) {
            const seen = world(size * 2);
            set(nearest([own.goal.x, own.goal.y - size], own, seen, 0), seen);
            if (own.act === 'walk') {
              own.trip.before = more;
              return {};
            }
          }
          arrive();
        }
        return { pose: 'land', rate: 30 };
      case 'purr':
        if (own.for > 1.8) now('sit');
        return { pose: 'sit', eye: 0.1, see: [own.way * 2, 2.6] };
      case 'bat':
        if (own.for > 0.75) now('sit');
        return { pose: 'bat', pupil: 1, rate: 22 };
      case 'sleep':
        if (gap < 2.4 * size && hand.still < 0.1) now('stand');
        return { pose: 'sleep', eye: 0, see: [own.way * 2, -0.9], rate: 5 };
      default:
    }
    if (asked && own.for > 0.3) {
      const seen = world(size * 2);
      const goal = nearest([px, py], own, seen);
      if (goal && far(goal) > 1.4 * size) {
        if (!hand.calls) trips -= 1;
        Object.assign(own, { left: far(goal), vain: 0, count: 0 });
        set(goal, seen);
      }
      hand.done();
      return {};
    }
    if (hand.still < 0.12 && gap < 2.3 * size && (px - own.x) * own.way > 0 && own.for > 0.6) {
      now('bat');
      return { pose: 'bat' };
    }
    if (Math.abs(px - own.x) > 0.8 * size && hand.still < 1 && (px - own.x) * own.way < 0) own.way *= -1;
    if (own.act === 'stand' && own.for > 0.5) now('sit');
    // Beside the one that is asleep there already, it does not hold out for long.
    if (own.act === 'sit' && own.ledge.night && own.for > 2.5) now('sleep');
    if (own.act === 'sit' && hand.still > WASHES && own.for > WASHES) now(hand.still > SLEEPS ? 'sleep' : 'wash');
    if (own.act === 'wash' && own.goal && own.for > 1.1) {
      own.missed = false;
      now('land');
      own.for = 1;
      return { pose: 'sit' };
    }
    if (own.act === 'wash' && own.for > 3.4) now('sit');
    return own.act === 'wash' ? { pose: 'wash', eye: 0.1, see: [own.way, 0.5] } : { pose: own.act, pupil: gap < 5 * size ? 0.8 : 0.3 };
  }

  /** Someone has the keys. */
  function driven(dt) {
    const to = (hand.keys.ArrowRight ? 1 : 0) - (hand.keys.ArrowLeft ? 1 : 0);
    if (own.mode === 'air') {
      own.vx = clamp(own.vx + to * 30 * size * dt, -12 * size, 12 * size);
      return {};
    }
    if (hand.keys.ArrowUp || hand.keys[' ']) {
      leap({ vx: to * 9 * size, vy: -0.95 * SPRING * size });
      return {};
    }
    if (hand.keys.ArrowDown) {
      leap({ vx: to * 4 * size, vy: -4 * size, through: own.ledge });
      return {};
    }
    const edge = to > 0 ? own.ledge.steps.at(-1)[1] : own.ledge.steps[0][0];
    if (to) {
      now('stand');
      if (Math.abs(edge - own.x) < 3) leap({ vx: to * 5 * size, vy: 0, through: own.ledge });
      else return { speed: walk(dt, clamp(own.x + to * 99, own.ledge.steps[0][0], own.ledge.steps.at(-1)[1]), 6.5) || 3 };
    }
    if (own.act !== 'land' || own.for > 0.16) own.act = 'stand';
    return { pose: own.act === 'land' ? 'land' : 'stand', rate: 24 };
  }

  function moment(dt) {
    clock += dt;
    own.for += dt;
    hand.still += dt;
    const [px, py] = hand.at();
    let wants = {};
    if (own.mode === 'away') {
      own.wait -= dt;
      if (own.wait < 0 && !enter()) own.wait = 0.5;
      if (own.mode === 'away') return;
    }
    if (own.mode === 'held') {
      const [x, y] = [px, py + size * 1.02];
      // It hangs from the hand and trails behind it.
      own.swing = (own.swing - (5.4 * (x - own.x)) / size - body.tilt * 90 * dt) * Math.exp(-dt * 3.2);
      body.tilt = clamp(body.tilt + own.swing * dt, -1.1, 1.1);
      Object.assign(own, { x, y });
      wants = { pose: 'held', rate: 16, pupil: 0.9 };
    } else if (own.mode === 'air') {
      if (hand.drives) driven(dt);
      fly(dt);
      // However it was thrown, it comes down on its feet.
      own.spin = (own.spin ?? 0) * Math.exp(-dt * 2.4);
      const righting = own.for > 0.12 || own.act === 'fall' ? 11 : 2;
      body.tilt = (body.tilt + own.spin * dt) * Math.exp(-dt * righting);
      if (own.act === 'leap' && Math.abs(own.spin) < 0.5) body.tilt = Math.atan2(-own.vy, Math.abs(own.vx) + 8 * size) * 0.55 * own.way;
      wants = { pose: own.act === 'leap' ? 'leap' : 'fall', rate: own.act === 'leap' ? 20 : 12, pupil: 0.9 };
    } else {
      body.tilt *= Math.exp(-dt * 24);
      if ((checked -= dt) < 0) {
        checked = 0.2;
        steady();
      }
      if (own.mode === 'ground') {
        wants = hand.drives ? driven(dt) : mind(dt);
        const y = own.y - window.scrollY;
        // Left behind, and the page has come to rest: it turns up where the reader is.
        if (!hand.drives && (y < head() || y > window.innerHeight + 0.6 * size) && clock - own.scroll > 0.5) {
          // Each time it takes a little longer, so that a page can be read.
          own.late = Math.min((own.late ?? 0) + 0.5, 3);
          Object.assign(own, { mode: 'away', wait: own.late, goal: null });
          stand(null);
          dream.forget();
        }
      }
    }
    scrolled = window.scrollY;
    if (hand.drives) follow(dt);
    slip.step(dt);
    if (/sit|wash|bat/.test(wants.pose) && own.ledge.low.some(([l, r]) => own.x > l && own.x < r)) wants.pose = 'loaf';
    const see = [(px - own.x) / size, -(py - own.y) / size];
    body.step(dt, {
      pose: 'stand',
      way: own.way,
      see: own.act === 'crouch' ? [(dream.thought.chain[0].end.x - own.x) / size, -(dream.thought.chain[0].end.y - own.y) / size + 0.8] : own.mode === 'air' ? [own.way * 9, 0.6] : hand.seen && hand.still < 12 ? see : null,
      ground: own.mode === 'ground' ? (dx) => (own.y - heightAt(own.ledge, own.x + dx * size)) / size : null,
      ...wants,
      x: own.x,
      y: own.y,
    });
  }

  /** The page keeps up with a cat that somebody is driving. */
  function follow(dt) {
    const y = own.y - window.scrollY;
    const [low, high] = [window.innerHeight * 0.35, window.innerHeight * 0.68];
    const off = y < low ? y - low : y > high ? y - high : 0;
    if (off) window.scrollBy({ top: off * (1 - Math.exp(-dt * 7)), behavior: 'instant' });
  }

  const W = 7;
  const H = 6;
  function draw() {
    const out = own.mode === 'away';
    self.hidden = out;
    hold.hidden = out || !going;
    if (out) return;
    const [left, top] = [Math.round(own.x - (W / 2) * size), Math.round(own.y - 4 * size)];
    self.style.transform = `translate(${left}px, ${top}px)`;
    hold.style.transform = `translate(${Math.round(own.x - 0.9 * size)}px, ${Math.round(own.y - 1.6 * size)}px)`;
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink.clearRect(0, 0, W * size, H * size);
    // The foot of every page is dark on both stocks.
    const night = own.y - window.scrollY > (document.querySelector('.ledge')?.getBoundingClientRect().top ?? Infinity) + size * 0.5;
    const low = own.act === 'climb' ? 1.9 * size * (1 - risen(own.for)) : 0;
    // It is behind the header, and behind what it climbs up from.
    const roof = window.scrollY + head() - top;
    ink.save();
    ink.beginPath();
    ink.rect(0, roof, W * size, (low ? own.y - top : H * size) - roof);
    ink.clip();
    body.draw(ink, own.x - left, own.y - top + low, night ? { ...inks, ink: '#f4f2ed', paper: '#104078' } : inks);
    ink.restore();
  }

  function frame(time) {
    raf = requestAnimationFrame(frame);
    // Asleep, it breathes, and that needs few pictures.
    if (own.act === 'sleep' && own.for > 1 && hand.still > 0.5 && time - last < 90) return;
    const dt = Math.min(0.25, (time - (last || time)) / 1000);
    last = time;
    // Two steps where the browser is slow, so that it does not fall through anything.
    for (let i = 0, n = Math.ceil(dt / 0.02); i < n; i += 1) moment(dt / n);
    dream.draw(dt, { leapt: own.act !== 'crouch', landed: own.mode === 'ground' && own.act !== 'crouch', missed: own.missed, inks, ratio });
    if (own.mode !== 'away' || !self.hidden) draw();
  }

  function fit() {
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    self.width = W * size * ratio;
    self.height = H * size * ratio;
    Object.assign(self.style, { width: `${W * size}px`, height: `${H * size}px` });
    Object.assign(hold.style, { width: `${1.8 * size}px`, height: `${1.7 * size}px` });
    colours();
  }

  const top = 2.2 * SPRING * size;
  const hand = createHand(hold, {
    pet() {
      trips = TRIPS;
      if (own.mode !== 'ground') return;
      now('purr');
      dream.forget();
      slip.show({ ...own, asked: true }, { ...world(), top: window.scrollY + head() });
    },
    lift() {
      Object.assign(own, { mode: 'held', goal: null, meant: null, swing: 0 });
      dream.forget();
      slip.hide();
      stand(null);
      now('held');
    },
    drop(vx, vy) {
      leap({ vx: clamp(vx, -top, top), vy: clamp(vy, -top, top) });
      own.spin = clamp(own.vx * 0.008, -9, 9);
      if (own.vy > 0) now('fall');
      trips = TRIPS;
    },
    drive() {
      dream.forget();
      slip.hide();
      Object.assign(own, { goal: null, meant: null });
    },
    enter: () => under?.click(),
  });
  const on = new AbortController();
  const listen = (name, does) => window.addEventListener(name, does, { signal: on.signal, passive: true });
  listen('scroll', () => {
    own.scroll = clock;
    hand.answered ??= hand.at();
  });
  listen('resize', () => {
    fit();
    dream.forget();
    if (own.mode === 'ground') leap({ vx: 0, vy: 0 });
    own.near = null;
  });

  MIND.call = () => {
    const shelves = world().ledges.filter((ledge) => ledge.thing?.tagName === 'I' && !same(ledge, own.ledge));
    const shelf = shelves[Math.floor(Math.random() * shelves.length)];
    if (!shelf) return;
    const [l, r] = [shelf.steps[0][0], shelf.steps[0][1]];
    Object.assign(hand, { x: (l + r) / 2, y: shelf.steps[0][2] - window.scrollY - size * 0.4, still: 0.2, seen: true, calls: true });
  };

  /** Where nothing may move it is asleep on whatever the page opens with. */
  function lie() {
    const { ledges } = world(0, window.scrollY);
    const ledge = ledges.find(({ heading }) => heading?.tagName === 'H1') ?? ledges[0];
    dream.forget();
    slip.hide();
    stand(null);
    Object.assign(own, { mode: 'away', goal: null, meant: null });
    if (ledge) {
      const x = within(ledge, ledge.steps.at(-1)[1] - size * 1.4, size);
      Object.assign(own, { mode: 'ground', act: 'sleep', ledge, x, y: heightAt(ledge, x), way: -1, mark: mark(ledge) });
      body.carry();
      body.tilt = 0;
      for (let i = 0; i < 40; i += 1) body.step(0.05, { pose: 'sleep', eye: 0, see: [-2, -0.9], way: -1, x, y: own.y });
    }
    draw();
  }
  const settle = new ResizeObserver(() => going || lie());

  const stock = new MutationObserver(() => {
    colours();
    if (!going) draw();
  });
  stock.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  fit();
  settle.observe(host);

  return {
    run(moves) {
      going = moves;
      Object.assign(own, { late: 0 });
      trips = TRIPS;
      cancelAnimationFrame(raf);
      last = 0;
      if (going) raf = requestAnimationFrame(frame);
      else lie();
    },
    destroy() {
      cancelAnimationFrame(raf);
      on.abort();
      hand.leave();
      stand(null);
      stock.disconnect();
      settle.disconnect();
      MIND.call = null;
    },
  };
}
