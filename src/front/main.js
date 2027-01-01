import { createInk, M, V } from './ink.js';
import { modelArm, LONG, SHORT } from './arm-model.js';
import { nodes as armNodes } from './arm.js';
import { THINGS, CRADLE } from './things.js';
import { makeBody, makeWorld, makeCradle, wall, corners, top, inside } from './physics.js';
import { Arm, go, wait, until, far, clamp, ease } from './hands.js';

const canvas = document.querySelector('canvas');
const main = document.querySelector('main');
const root = document.documentElement;
const links = [...document.querySelectorAll('nav a')];
const words = [document.querySelector('h1'), document.querySelector('header p')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const dusk = matchMedia('(prefers-color-scheme: dark)');

const DAY = { paper: '#f4f2ed', ink: '#1a237e', dusk: '#1a237e', night: 0, tones: ['#ffffff', '#e6e7ee', '#1a237e', '#ffffff', '#dde5f4', '#f5ead6', '#8f98c6', '#c8452b'] };
const NIGHT = { paper: '#101b2b', ink: '#efe9dc', dusk: '#050b15', night: 1, tones: ['#1a2938', '#243648', '#0a1420', '#2a3d52', '#2b4157', '#40392e', '#5d7186', '#f28d76'] };

let ink = null;
try { ink = createInk(canvas, { sun: [-0.45, 1, 0.55] }); } catch { /* The words and the links do without. */ }
const FAR = 12.5; // from the eye to the row of things
const FRONT = 1.5; // from the row to the edge of the table

/* The things, their bodies and what in them moves. What is white on them is a little lighter at night than the arms. */
const solid = (parts) => ink.solid(parts.map(({ tone = 3, ...part }) => ({ ...part, tone: tone || 3 })));
const things = ink ? links.map((a, j) => {
  const t = THINGS[a.dataset.thing]();
  return {
    ...t, a, j, name: a.dataset.thing, z: 0, warm: 0, spin: 0, turn: 0, by: null,
    body: makeBody({ w: t.w, h: t.h, mass: t.w * t.h * (t.heavy ?? 1) }),
    mesh: solid(t.still),
    mark: t.accent.length ? solid(t.accent) : null,
    fan: t.moving?.fan && solid(t.moving.fan.parts),
    ball: t.balls && solid(t.balls), bead: t.bead && solid(t.bead),
    cradle: t.balls && makeCradle(CRADLE),
  };
}) : [];
const world = makeWorld(things.map((t) => t.body));
const models = new Map();

let scene = null;
let arms = [];
let hover = null; // the thing pointed at, by pointer or keyboard
let pointer = null; // where the pointer is, in the table's measure
let press = null;
let carry = null; // the thing that is being brought, and its page
let calmFor = 0;

/* ---------- the page and the table, with one measure ---------- */

let em = 1; // how much larger than usual the reader has set their letters, as far as the names have room for it
function layout() {
  em = clamp(parseFloat(getComputedStyle(root).fontSize) / 16, 1, 1.2);
  const [W, H] = [canvas.clientWidth, canvas.clientHeight];
  return W / H < 0.9 ? upright_(W, H) : across(W, H);
}
/** Where a height on the front edge of a table is in the page, in units above the middle of things at `y`. */
const edge = (floor, high, front = FRONT) => high + ((floor - high) * FAR) / (FAR - front);

const EVEN = [-0.15, 0.03, 0, 0, 0.02, 0, -0.13]; // the things aren't equally wide, and it is the gaps between them that are to look even
/** The wide page: one table, an arm at each end, the words between and above. */
function across(W, H) {
  const u = Math.min(W / 15.2, H / 9);
  const spare = H / u - 9;
  const high = 3.2;
  const line = H - (u < 50 ? 1.84 + spare * 0.34 : 1.49 + spare * 0.2) * u;
  const half = Math.min(W / u / 2, Math.max(8.2, 276 / u + 1.9)); // room for names that are large beside the things
  const base = half - 0.3; // the page cuts the round base, and nothing else of the arm
  const pitch = clamp(80 / u, 1.53 + Math.max(0, half - 7.2) * 0.12, (base - 1.58) / 3);
  const name = 1.52 * u;
  const one = name > 118; // the sentence in one line, as wide as the name
  return {
    W, H, u, high, y: line + edge(0, high) * u, lines: [line], floors: [0], size: LONG, tall: false, half, pitch: [pitch],
    slots: links.map((_, j) => [(j - 3) * pitch + (u < 50 ? 0 : EVEN[j]), 0]),
    bolts: [[-base, 0, -0.75], [base, 0, -0.75]],
    rest: [-base + 3.95, 2.02, -0.75, 0.8, 0, 0.6], low: 1.75, meet: 2.75, show: 2.9, aside: 0.45,
    name, nameTop: H - (8.44 + spare * 0.66) * u, one, measure: one ? W : Math.max(6.6 * u, 27.6 * 16), text: one ? 0.128 * name : Math.max(u < 60 ? 14 : 16, 0.18 * u), label: em * clamp(0.18 * u, u < 60 ? 13 : 16, 30), gap: (one ? 0.27 : 0.16) * u, hint: 0.42 * u,
  };
}

/**
 * The tall page is a narrow window on the same stage: the arms stand beside it, so that only their forearms and hands
 * reach in under the words, and the things stand in two rows.
 */
function upright_(W, H) {
  const sky = clamp(W * 0.36, 150, 260); // what the words need
  const u = Math.min(W / 6.1, (H - sky) / 9.3);
  const spare = (H - sky) / u - 9.3;
  const half = W / u / 2;
  const high = 1.6;
  const drop = -2.66 - spare * 0.16;
  const last = H - Math.max(72, (1.2 + spare * 0.26) * u);
  const y = last + edge(drop, high) * u;
  const base = half + (half > 3.9 ? 0.15 : 1.35); // the base is in the picture or well out of it
  const [three, four] = [Math.min(1.85, half * 0.63), Math.min(1.5, (half * 2 - 0.24) / 4)];
  const name = Math.min((W - 2 * Math.max(20, 0.055 * W)) / 6.16, 1.5 * u);
  return {
    W, H, u, high, y, lines: [y - edge(0, high) * u, last], floors: [0, drop], size: base > 4.7 ? LONG : SHORT, tall: true, half, pitch: [three, four],
    slots: [[-three, 0], [0, 0], [three, 0], [-1.5 * four, 1], [-0.5 * four, 1], [0.5 * four, 1], [1.5 * four, 1]],
    bolts: [[-base, 0, -0.75], [base, 0, -0.75]],
    rest: [-0.5 - Math.max(0, half - 3.5) * 0.45, 2.62 + spare * 0.12, -0.75, 0.86, 0, 0.6], low: 1.75, meet: 2.9, show: 2.7, aside: 0,
    name, nameTop: clamp(0.075 * W, 20, 64), measure: W - 40, text: clamp(0.262 * u, 15, 24), label: em * clamp(0.272 * u, 13, 17), gap: 0.17 * u, hint: 0.3 * u, brief: H - last < 80, hidden: base - half > 1,
  };
}

/** The box of the letters themselves. */
function letters(el) {
  const r = document.createRange();
  r.selectNodeContents(el);
  const { left, right, top: t, bottom, width, height } = r.getBoundingClientRect();
  return { left, right, top: t + scrollY, bottom: bottom + scrollY, width, height };
}

/** The ink and paper of the theme that the head of the page has set. */
const dress = () => Object.assign(ink.look, root.dataset.theme === 'dark' ? NIGHT : DAY);

function place() {
  main.style.transform = ''; // the words are measured as they stand when nothing is held up
  push = 0;
  scene = layout();
  const { W, u, y, lines, floors, slots, pitch } = scene;
  const css = (k, v) => root.style.setProperty(k, v);
  css('--name', `${scene.name}px`);
  css('--name-top', `${scene.nameTop}px`);
  css('--line', `${scene.text}px`);
  css('--measure', `${scene.measure}px`);
  css('--gap', `${scene.gap}px`);
  css('--label', `${scene.label}px`);
  css('--small', `${Math.min(scene.label, Math.max(13, 0.14 * u))}px`);
  css('--hint', `${scene.hint}px`);
  root.classList.toggle('tall', scene.tall);
  root.classList.toggle('one', !!scene.one);
  root.classList.toggle('brief', !!scene.brief);
  root.classList.toggle('small', u < 68);
  css('--edge', `${lines[0]}px`);
  root.classList.add('set');
  root.classList.toggle('plain', !ink || ink.gl.isContextLost());
  if (scene.one) { const [a, b] = words.map((el) => letters(el).width); css('--line', `${(scene.text * a) / b}px`); }
  links.forEach((a, j) => {
    const [x, r] = slots[j];
    const w = pitch[r] * u;
    const head = y - (floors[r] + 1.25) * u;
    Object.assign(a.style, { left: `${W / 2 + x * u - w / 2}px`, width: `${w}px`, top: `${head}px`, height: `${lines[r] - head + (scene.tall ? scene.label * 1.3 + 14 : Math.max(0.5 * u, 30))}px` });
  });
  if (!ink) return;
  dress();
  ink.look.hatch = u / 3.7;
  ink.look.line = clamp(u / 100, 0.85, 1.2);

  // What an arm must not cross, in the table's measure, a little larger than the words.
  scene.words = words.map((el) => {
    const r = letters(el);
    const tight = el === words[0] ? [0.13, 0.02] : [0, 0];
    return { x0: (r.left - W / 2) / u - 0.13, x1: (r.right - W / 2) / u + 0.13, y0: (y - r.bottom + r.height * tight[1]) / u - 0.13, y1: (y - r.top - r.height * tight[0]) / u + 0.13 };
  });
  const { bolts, half } = scene;
  // The arms' round bases, where the eye sees them, and the sides of a narrow page.
  const wide = (bolts[1][0] * FAR) / (FAR - bolts[1][2]);
  const [foot, body] = [0.95, 0.62].map((r) => Math.min(wide - r, half + (scene.tall ? 0 : 9)));
  world.walls = [[foot, -5, 0.3], [body, 0, 40]].flatMap(([x, y0, y1]) => [wall(x, 30, y0, y1), wall(-30, -x, y0, y1)]);
  if (scene.tall) world.walls.push(wall(half, 30, -40, 40), wall(-30, -half, -40, 40));
  // The words are solid too: nothing flies over them.
  const [name, text] = scene.words;
  world.walls.push(wall(-30, 30, name.y0, name.y0 + 20, true), wall(scene.tall ? -30 : text.x0, scene.tall ? 30 : text.x1, text.y0, name.y0 + 1, true));
  scene.ceiling = text.y0;
  scene.tags = links.map((a) => { const r = a.firstElementChild.getBoundingClientRect(); return { x0: (r.left - W / 2) / u, x1: (r.right - W / 2) / u, y0: (y - r.bottom - scrollY) / u, y1: (y - r.top - scrollY) / u }; });

  if (!models.has(scene.size)) models.set(scene.size, modelArm(ink, scene.size));
  arms = [-1, 1].map((side, j) => new Arm(side, scene.bolts[j], scene.size, scene.swing));
  arms.forEach((a) => { a.set(restOf(a)); a.swivel = a.swing; });
  things.forEach(home);
  links.forEach((a) => a.classList.remove('back'));
  carry = null;
  world.pull = null;
}

const restOf = ({ side }) => { const [x, y, z, lean, roll, gap] = scene.rest; return [side < 0 ? x : -x, y, z, -side * lean, side * roll, gap]; };

/** Puts a thing in its place, upright. */
function home(t) {
  const [x, r] = scene.slots[t.j];
  const b = t.body;
  Object.assign(b, { x, y: scene.floors[r] + b.hh, a: 0, vx: 0, vy: 0, w: 0, mode: 'home', floor: scene.floors[r], still: 0 });
  Object.assign(t, { by: null, z: 0 });
}
const spot = (t) => { const [x, r] = scene.slots[t.j]; return [x, scene.floors[r] + t.body.hh]; };
const upright = (t) => Math.abs(Math.atan2(Math.sin(t.body.a), Math.cos(t.body.a))) < 0.12;

/* ---------- what a hand may and may not cross ---------- */

/** How far the hand would have to come down to be under the words. Their lower edge is taken to slope away at the ends. */
function above(s) {
  const [x, y, , lean, roll, gap] = s;
  const [ax, ay] = [Math.sin(lean), -Math.cos(lean)];
  const wide = 0.25 + 0.5 * Math.abs(Math.cos(roll));
  let over = 0;
  const at = (along, across, r) => {
    const [px, py] = [x + ax * along - ay * across, y + ay * along + ax * across];
    for (const w of scene.words) {
      const out = Math.max(0, w.x0 - px, px - w.x1);
      if (out < r * 0.5 + 3) over = Math.max(over, py + r - w.y0 - Math.max(0, out - r * 0.5) * 1.1);
    }
  };
  at(0.24, gap * 0.5 * Math.abs(Math.cos(roll)) + 0.16, 0.02);
  at(0.24, -gap * 0.5 * Math.abs(Math.cos(roll)) - 0.16, 0.02);
  at(-0.8, wide, 0.02);
  at(-0.8, -wide, 0.02);
  at(-1.66, 0, 0.3);
  return over;
}
const under = (goal) => { const o = above(goal); return o > 0 ? goal.map((v, j) => (j === 1 ? v - o : v)) : goal; };

/** How much too short the arm is for a goal. */
function short(arm, [x, y, z, lean]) {
  const { shoulder, upper, fore, hand } = arm.size;
  return Math.hypot(x - Math.sin(lean) * hand - arm.at[0], y + Math.cos(lean) * hand - arm.at[1] - shoulder, z - arm.at[2]) - (upper + fore) * 0.985;
}
/** The same goal with the hand leaning as much as it must to reach it and to stay under the words, and lower only if that isn't enough. */
function fit(arm, goal) {
  for (let k = 0; k < 9; k += 1) {
    const g = goal.slice();
    g[3] = -arm.side * k * 0.16;
    if (above(g) <= 0 && short(arm, g) <= 0) return g;
  }
  return under(goal);
}

/** How far into the words the two long links and the elbow are, as the eye sees them. */
function cross(arm, pose, pad = 0) {
  const points = [arm.out(pose.shoulder), arm.out(pose.elbow), arm.out(pose.wrist)];
  let over = 0;
  for (let link = 0; link < 2; link += 1) {
    for (let k = link ? 0 : 3; k <= 8; k += 1) {
      const p = V.mix(points[link], points[link + 1], k / 8);
      const s = FAR / (FAR - p[2]);
      const [x, y] = [p[0] * s, scene.high + (p[1] - scene.high) * s];
      const r = (link ? (k < 1 ? 0.42 : k > 7 ? 0.28 : 0.22) : k > 7 ? 0.42 : 0.28) * s + pad;
      for (const w of scene.words) {
        const d = Math.min(x + r - w.x0, w.x1 - x + r, y + r - w.y0, w.y1 - y + r);
        if (d > 0) over += Math.min(d, 1);
      }
    }
  }
  return over;
}

/** In the tall page a hand on its way to the lower row passes the names of the upper one. They step back until it has gone. */
function makeWay() {
  if (!scene.tall) return;
  const spots = [];
  const add = (p, r) => { const k = FAR / (FAR - p[2]); spots.push([p[0] * k, scene.high + (p[1] - scene.high) * k, r * k]); };
  arms.forEach((arm) => {
    const [e, w] = [arm.out(arm.pose.elbow), arm.out(arm.pose.wrist)];
    for (let k = 0; k <= 6; k += 1) { add(V.mix(arm.out(arm.pose.shoulder), e, k / 6), 0.3); add(V.mix(e, w, k / 6), 0.25); }
    for (let k = 0; k <= 4; k += 1) add(V.mix(w, arm.tip, k / 4), k < 2 ? 0.28 : 0.2 + 0.45 * Math.abs(Math.cos(arm.s[4])));
  });
  things.forEach((t) => { if (t.body.mode === 'held' || t.body.mode === 'drag' || t.body.mode === 'free') add([t.body.x, t.body.y, t.z], Math.hypot(t.body.hw, t.body.hh) * 0.85); });
  scene.tags.forEach((tag, j) => {
    const hid = spots.some(([x, y, r]) => x > tag.x0 - r - 0.04 && x < tag.x1 + r + 0.04 && y > tag.y0 - r - 0.04 && y < tag.y1 + r + 0.04);
    if (hid !== tag.hid) { tag.hid = hid; links[j].classList.toggle('back', hid); }
  });
}

/* ---------- jobs ---------- */

/** How a thing is to be taken as it lies: by its own grip if it stands, or pinched front and back in the middle. */
function hold(t) {
  const b = t.body;
  const g = t.grip;
  if (upright(t)) return { local: [g.at[0], g.at[1] - b.hh], z: g.at[2], roll: g.turn * (Math.PI / 2), gap: g.gap, rigid: !g.turn };
  return { local: [0, 0], z: 0, roll: Math.PI / 2, gap: t.pinch, rigid: false };
}
function tipOf(t, h) {
  const { x, y, a } = t.body;
  return [x + Math.cos(a) * h.local[0] - Math.sin(a) * h.local[1], y + Math.sin(a) * h.local[0] + Math.cos(a) * h.local[1], t.z + h.z];
}
const open = (gap) => Math.min(scene.size.open, gap + 0.24);
const near = (roll, now) => { const k = Math.round((now - roll) / Math.PI); return roll + k * Math.PI; }; // a hand turned half round is the same hand

/** How far a hand comes forward on its way to the lower row, so as to pass before the upper one. */
const bow = (y) => (scene.floors.length > 1 && y < scene.floors[0] ? 1.25 : 0);

/** From now on the thing goes where the hand goes. */
function take(arm, t, h) {
  const b = t.body;
  b.a = Math.atan2(Math.sin(b.a), Math.cos(b.a));
  t.by = { arm, local: h.local, z: h.z, rigid: h.rigid, lean: arm.s[3], a0: b.a, t: 0, w: 0, vx: arm.v[0] };
  arm.holds = t;
  Object.assign(b, { mode: 'held', vx: 0, vy: 0, w: 0 });
}
function drop(t, mode = 'free') {
  if (t.by) { Object.assign(t.body, { vx: t.by.arm.v[0], vy: t.by.arm.v[1], w: 0, mode, still: 0 }); t.by.arm.holds = null; }
  t.by = null;
  if (mode === 'free') t.z = 0;
}
function follows(t, dt) {
  const { by, body: b } = t;
  const { arm, local } = by;
  by.t += dt;
  const was = [b.x, b.y];
  if (by.rigid) {
    b.a = arm.s[3] - by.lean + by.a0 * (1 - ease(by.t, 0, 0.3));
  } else {
    // It hangs between the two pads, which turn: it swings as the hand speeds up and slows down.
    const push = (arm.v[0] - by.vx) / dt;
    by.vx = arm.v[0];
    const want = by.level ?? 0;
    b.w = (b.w || 0) + (-95 * (b.a - want) - 13 * b.w - clamp(push, -60, 60) * 0.55) * dt;
    b.a = clamp(b.a + b.w * dt, -Math.PI, Math.PI);
  }
  const [c, s] = [Math.cos(b.a), Math.sin(b.a)];
  b.x = arm.tip[0] - c * local[0] + s * local[1];
  b.y = arm.tip[1] - s * local[0] - c * local[1];
  t.z = arm.tip[2] - by.z;
  b.vx = (b.x - was[0]) / dt;
  b.vy = (b.y - was[1]) / dt;
}

/** The arm takes the thing where it stands or lies. */
function* pick(arm, t, quick, again_ = 2) {
  const h = hold(t);
  const roll = near(h.roll, arm.s[4]);
  const at = tipOf(t, h);
  const d = far(arm, at);
  const T = quick ? clamp(0.13 + 0.085 * d, 0.16, 0.4) : clamp(0.34 + 0.11 * d, 0.45, 0.85);
  const ahead = Math.hypot(arm.s[0] - at[0]) > 0.25;
  if (!quick && ahead) {
    yield* go(arm, fit(arm, [at[0], Math.max(at[1] + 0.7, t.body.floor + 1.6), at[2], 0, roll, open(h.gap)]), T, { 1: [0, 0.8], 5: [0.3, 1] }, bow(at[1]));
    yield* go(arm, fit(arm, [...at, 0, roll, open(h.gap)]), 0.3);
  } else {
    yield* go(arm, fit(arm, [...at, 0, roll, open(h.gap)]), T, ahead ? { 0: [0, 0.72], 1: [0.34, 1], 3: [0, 0.7], 4: [0, 0.6], 5: [0, 0.5] } : {}, ahead || d > 1.2 ? bow(at[1]) : 0);
  }
  const now = tipOf(t, h);
  if (t.by || t.body.mode === 'drag' || Math.hypot(now[0] - at[0], now[1] - at[1]) > 0.12) {
    // It has gone. If nobody has it, the hand goes after it.
    if (again_ && !t.by && t.body.mode !== 'drag' && short(arm, [...now, 0]) <= 0) yield* pick(arm, t, quick, again_ - 1);
    return;
  }
  yield* go(arm, [null, null, null, null, null, h.gap], quick ? 0.07 : 0.12);
  take(arm, t, h);
}

/** Where a thing changes hands: between the arms, as high as the words let it, a little before the row. */
function middle(t, from) {
  const h = hold(t);
  const low = scene.floors[0] + h.local[1] + t.body.hh + (scene.tall ? 1.6 : 1.3);
  return under([0, Math.max(scene.meet, low), 0.95, -from.side * (h.rigid ? 0.55 : 0.95), 0, h.gap]);
}

/** The second hand takes hold beside the first, both keep it for a moment, and the first lets go. */
function* give(arm, t, deal) {
  const goal = deal.at;
  yield* go(arm, [...goal.slice(0, 4), null, null], deal.T, { 0: [0.16, 1], 1: [0, 0.74], 2: [0, 0.5], 3: [0.3, 1] }, bow(arm.s[1]) * 0.5);
  deal.there = true;
  arm.next = null;
  yield* until(() => deal.taken, 1);
  yield* wait(deal.both);
  deal.free = true;
  arm.holds = null;
  const [ax, ay] = arm.aim();
  const s = arm.s;
  yield* go(arm, [null, null, null, null, null, scene.size.open], 0.06);
  yield* go(arm, under([s[0] - ax * 0.75 + arm.side * 0.25, s[1] - ay * 0.6, s[2] - 0.2, s[3], s[4], s[5]]), 0.22);
}
/** Where a hand is that has a thing by its foot, from below and from its own side, `out` from where it takes it. */
function below(arm, t, { x, y, z, a }, out = 0) {
  const [far_, up, , front] = t.foot;
  const local = [arm.side * (far_ + out), up - t.body.hh];
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [x + c * local[0] - s * local[1], y + s * local[0] + c * local[1], z + front];
}
/** `high` takes it by the side, for a thing that is to be set down; otherwise by the foot, so that nothing is before its face. */
function* get(arm, t, deal, then, high = false) {
  const b = t.body;
  const rest = deal.rest;
  const grip = (out) => {
    if (!high) return below(arm, t, rest, out);
    const local = [arm.side * (b.hw * 0.62 + out), -b.hh * 0.38];
    const [c, s] = [Math.cos(rest.a), Math.sin(rest.a)];
    return [rest.x + c * local[0] - s * local[1], rest.y + s * local[0] + c * local[1], rest.z];
  };
  const gap = high ? t.pinch : t.foot[2];
  const lean = -arm.side * (high ? 1.42 : 1.75) + rest.a;
  const roll = near(Math.PI / 2, arm.s[4]);
  yield* go(arm, [...grip(0.62), lean, roll, open(gap)], Math.max(0.2, deal.T + deal.before - 0.1), { 5: [0, 0.6], 4: [0, 0.7] });
  yield* go(arm, [...grip(0), lean, roll, null], 0.17);
  yield* until(() => deal.there, 1);
  yield* go(arm, [null, null, null, null, null, gap], 0.07);
  deal.taken = true;
  yield* until(() => deal.free, 1);
  const [c, s] = [Math.cos(b.a), Math.sin(b.a)];
  const [dx, dy] = [arm.tip[0] - b.x, arm.tip[1] - b.y];
  const turned = t.by ? t.by.w : 0;
  take(arm, t, { local: [c * dx + s * dy, -s * dx + c * dy], z: arm.tip[2] - t.z, rigid: false });
  b.w = turned;
  yield* then(arm);
}
/** What both hands need to know before they meet: where the thing will be, and when. */
function agree(t, from, before, T, both) {
  const h = hold(t);
  const at = middle(t, from);
  const a = h.rigid ? at[3] : 0;
  return { at, T, before, both, rest: { a, x: at[0] - Math.cos(a) * h.local[0] + Math.sin(a) * h.local[1], y: at[1] - Math.sin(a) * h.local[0] - Math.cos(a) * h.local[1], z: at[2] - h.z } };
}

const HELD = 2.05; // how a hand leans that holds a thing up by its foot
/** Where a thing is when it is held up to the reader, and the hand that has it: as far forward as the arm goes. */
function shown(me, t) {
  const { shoulder, upper, fore, hand } = scene.size;
  // Its head stays under the words, as the eye sees it.
  const y = Math.min(scene.show, scene.high + (scene.ceiling - 0.1 - scene.high) * (1 - 4.1 / FAR) - t.body.hh);
  const x = me.side * scene.aside;
  const tip = below(me, t, { x, y, z: 0, a: 0 });
  const wrist = Math.hypot(tip[0] + me.side * Math.sin(HELD) * hand - me.at[0], tip[1] + Math.cos(HELD) * hand - me.at[1] - shoulder);
  const z = clamp(Math.sqrt(Math.max(0.5, ((upper + fore) * 0.975) ** 2 - wrist ** 2)) + me.at[2] - tip[2], 1, 4.9);
  tip[2] += z;
  return { at: [x, y, z], tip };
}
/** The eye comes nearer while a thing is held up, on a wide page: how much larger all is then, about which place. */
const nearing = (z) => (scene.tall ? 0 : clamp((z - 0.95) / 3.05, 0, 1));
const about = (y, z) => scene.y - (scene.high + ((y - scene.high) * FAR) / (FAR - z)) * scene.u;
/** The part of a thing that its page opens out of, on the page, when the thing is at `x, y, z`: left, top, right, foot. */
function face(t, [x, y, z]) {
  const { hw, hh } = t.body;
  const [l, b, r, a, out] = t.face ?? [-hw, 0, hw, 2 * hh, 0];
  const k = FAR / (FAR - z - out);
  const { W, u, high } = scene;
  const [more, mid] = [1 + 0.2 * nearing(z), about(y, z)];
  const across = (v) => W / 2 + (x + v) * k * u * more;
  const down = (v) => mid + (scene.y - (high + (y - hh + v - high) * k) * u - mid) * more;
  return [across(l), down(a), across(r), down(b)].map(Math.round);
}
/** Fetches a thing, passes it over, holds it up, and opens its page. */
function bring(t, href) {
  stopAll();
  const x = t.body.x;
  const arm = arms[Math.abs(x) < 0.4 ? (pointer && pointer[0] > 0 ? 1 : 0) : x < 0 ? 0 : 1];
  const other = arms[arm === arms[0] ? 1 : 0];
  carry = { t, href, done: false };
  clearTimeout(bring.late);
  bring.late = setTimeout(() => leave(href), 2400);
  const deal = agree(t, arm, 0.24, 0.32, 0.04);
  const from = [...tipOf(t, hold(t)), 0, hold(t).roll, 0];
  arm.next = [0.4, 0.7, 1].map((k) => V.mix(from, deal.at, k));
  arm.job = (function* () {
    yield* pick(arm, t, true);
    if (arm.holds === t) yield* give(arm, t, deal);
    else leave(href);
  }());
  other.job = get(other, t, deal, function* (me) {
    const { at, tip } = shown(me, t);
    const up = go(me, [...tip, -me.side * HELD, null, null], 0.36, { 2: [0, 0.9] });
    up.next();
    for (let time = 0, done = false; !done;) {
      const dt = yield;
      time += dt;
      if (time > 0.22) leave(href, at); // the page takes a moment to come, so it is asked for before the thing is there
      done = up.next(dt).done;
    }
  });
  wake();
}
/** Opens the page, out of the thing where it is now, or where it is about to be. */
function leave(href, at) {
  if (!carry || carry.done) return;
  clearTimeout(bring.late);
  carry.done = true;
  // For the page that comes, and for this one when it is come back to (scripts/through.mjs).
  const { x, y } = carry.t.body;
  const back = Object.fromEntries(things.map((t) => [t.name, face(t, shown(holder(t), t).at)]));
  try { sessionStorage.setItem('held', JSON.stringify({ name: carry.t.name, w: innerWidth, h: innerHeight, on: face(carry.t, at ?? [x, y, carry.t.z]), back })); } catch { /* It opens as any page does. */ }
  location.href = href;
  bring.late = setTimeout(stay, 15000);
}
/** The page didn't come, or isn't wanted after all: the arm puts the thing back. */
function stay() {
  if (!carry) return;
  clearTimeout(bring.late);
  const { t } = carry;
  const arm = arms.find((a) => a.holds === t && a.job === null);
  carry = null;
  if (arm) takeBack(arm, t, 0);
  else stopAll();
  mark();
  wake();
}

/** The arm on the other side of the table holds a thing up. */
const holder = (t) => arms[scene.slots[t.j][0] > 0 ? 0 : 1];
/** The thing whose page the visitor comes from, if it is one of this site's. */
function cameFrom(back = performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
  const called = (name) => things.find((t) => t.name === name) ?? null;
  let url = window.navigation?.activation?.from?.url;
  // A browser that doesn't say: on the way back it is the one whose page was opened last.
  if (!url && back) try { return called(JSON.parse(sessionStorage.getItem('held')).name); } catch { return null; }
  url ??= document.referrer;
  if (!url || new URL(url).origin !== location.origin) return null;
  return called(new URL(url).pathname.split('/')[1]);
}
/** Coming back, one finds the thing still held up, and the arms take it back to its place the way it came. */
function putBack(t) {
  const arm = holder(t);
  const { at, tip } = shown(arm, t);
  Object.assign(t.body, { x: at[0], y: at[1], a: 0 });
  arm.set([...tip, -arm.side * HELD, Math.PI / 2, t.foot[2]]);
  arm.sit(cross);
  t.z = at[2];
  take(arm, t, { local: [tip[0] - at[0], tip[1] - at[1]], z: t.foot[3], rigid: false });
  push = nearing(t.z);
  mid = about(at[1], at[2]);
  hover = t;
  mark();
  takeBack(arm, t, 0.5);
  draw();
  wake();
}
function takeBack(arm, t, pause) {
  const other = arms[arm === arms[0] ? 1 : 0];
  const h = hold(t);
  const { at, rest } = agree(t, other, 0, 0, 0);
  const deal = {};
  const [dx, dy] = [Math.sin(at[3]), -Math.cos(at[3])];
  arm.task = t;
  other.task = t;
  arm.job = (function* () {
    yield* wait(pause);
    if (t.by) t.by.level = rest.a;
    yield* go(arm, [...below(arm, t, rest), -arm.side * 1.75 + rest.a, null, null], 0.5, { 2: [0.1, 1] });
    deal.there = true;
    yield* until(() => deal.taken, 2);
    arm.holds = null;
    yield* go(arm, [null, null, null, null, null, open(t.foot[2])], 0.07);
    const [ax, ay] = arm.aim();
    yield* go(arm, [arm.s[0] - ax * 0.7, arm.s[1] - ay * 0.7 - 0.1, null, null, null, null], 0.24);
  }());
  other.job = (function* () {
    yield* wait(pause);
    const roll = near(h.roll, other.s[4]);
    yield* go(other, under([at[0] - dx * 0.8, at[1] - dy * 0.8, at[2], at[3], roll, open(h.gap)]), 0.5);
    yield* until(() => deal.there, 2);
    yield* go(other, [...at.slice(0, 4), roll, null], 0.2);
    yield* go(other, [null, null, null, null, null, h.gap], 0.08);
    take(other, t, h);
    if (h.rigid) Object.assign(t.by, { lean: 0, a0: 0 });
    deal.taken = true;
    yield* wait(0.05);
    yield* put(other, t);
  }());
}

const reachOf = (b) => { const xs = corners(b).map((p) => p[0]); return [Math.min(...xs), Math.max(...xs)]; };
/** Is there room for a thing in its place? */
function room(t) {
  const [x] = spot(t);
  const half = t.body.hw + 0.015;
  return !things.some((o) => {
    if (o === t || o.body.mode === 'held' || o.body.mode === 'parked' || o.body.floor !== scene.floors[scene.slots[t.j][1]]) return false;
    const [l, r] = reachOf(o.body);
    return l < x + half && r > x - half;
  });
}
const claimed = (t) => arms.some((a) => a.task === t);
/** Does anything lie on it? */
const under_it = (t) => things.some((o) => {
  if (o === t || o.body.mode !== 'rest' || o.body.floor !== t.body.floor || o.body.y < t.body.y + 0.25) return false;
  const [[a, b], [c, d]] = [reachOf(o.body), reachOf(t.body)];
  return a < d - 0.05 && b > c + 0.05 && top(o.body) > top(t.body) + 0.1;
});

/** Sets a thing down in its place, or, if that is taken, before the row until it is free. */
function* put(arm, t) {
  const [x, y] = spot(t);
  const r = scene.slots[t.j][1];
  t.by.level = 0;
  const { local } = t.by;
  const clear = r ? 0.72 : 1.34;
  const to = (up, aside = 0, front = 0) => fit(arm, [x + aside + local[0], y + local[1] + up, t.by.z + front, 0, null, null]);
  const d = Math.abs(arm.s[0] - x);
  yield* go(arm, to(clear), clamp(0.42 + 0.12 * d, 0.5, 1), { 0: [0.18, 1], 1: [0, 0.7] }, r || t.body.floor !== scene.floors[0] ? 1.25 : 0);
  t.body.floor = scene.floors[r];
  yield* until(() => room(t), 0.25);
  const park = !room(t);
  if (park) yield* go(arm, to(clear, -Math.sign(x) * 0.35, 0.95), 0.3);
  yield* until(() => Math.abs(t.body.a) < 0.03 && Math.abs(t.body.w) < 0.3, 0.6);
  yield* go(arm, park ? to(0, -Math.sign(x) * 0.35, 0.95) : to(0), 0.4);
  yield* wait(0.04);
  if (park) {
    const at = t.body.x;
    drop(t, 'parked');
    Object.assign(t.body, { x: at, y, a: 0, vx: 0, vy: 0 });
  } else home(t);
  arm.holds = null;
  yield* go(arm, [null, null, null, null, null, open(arm.s[5])], 0.1);
  yield* go(arm, [null, arm.s[1] + 0.7, null, null, null, null], 0.26);
}
/** Takes a thing that has left its place back to it, by way of the other hand if it belongs on that side. */
function tidy(arm, t) {
  const x = spot(t)[0];
  const across = x * arm.side < -0.4;
  const other = arms[arm === arms[0] ? 1 : 0];
  if (across && other.job) return false;
  arm.task = t;
  arm.job = (function* () {
    yield* pick(arm, t);
    if (arm.holds !== t) return;
    if (!across) { yield* put(arm, t); return; }
    yield* until(() => !other.job, 4);
    if (other.job) { drop(t); return; }
    // From here it hangs from the middle, whichever way it lay.
    const { local } = t.by;
    const c = Math.cos(0);
    const at = under([0, Math.max(scene.meet - 0.3, scene.floors[0] + 1.3 + t.body.hh), 0.95, -arm.side * 0.9, 0, t.pinch]);
    const deal = { at, T: 0.62, before: 0, both: 0.16, rest: { a: 0, x: at[0] - c * local[0], y: at[1] - c * local[1], z: at[2] - t.by.z } };
    if (t.by.rigid) deal.rest.a = at[3];
    other.task = t;
    other.job = get(other, t, deal, (me) => put(me, t), true);
    yield* give(arm, t, deal);
  }());
  return true;
}
function stopAll() {
  arms.forEach((a) => { a.job = null; a.task = null; a.holds = null; a.next = null; });
  things.forEach((t) => { if (t.by) drop(t); else if (t.body.mode === 'parked') { t.body.mode = 'free'; t.z = 0; } });
}

/** Does it stand so near its place that no hand is needed? It slides the rest. */
const nearly = (t) => t.body.mode === 'rest' && upright(t) && Math.hypot(t.body.x - spot(t)[0], t.body.y - spot(t)[1]) < 0.12;

/** When all is still, sends the nearer arm to whatever isn't in its place, the topmost first. */
function housekeeping(dt) {
  if (carry || world.pull || loose) { calmFor = 0; return; }
  const astray = things.filter((t) => (t.body.mode === 'rest' || t.body.mode === 'parked') && !claimed(t));
  if (!astray.length) return;
  calmFor += dt;
  if (calmFor < 0.16) return;
  for (const t of astray) {
    if (t.body.mode !== 'rest' || !nearly(t)) continue;
    const [x] = spot(t);
    t.body.x += clamp(x - t.body.x, -0.4 * dt, 0.4 * dt);
    if (Math.abs(t.body.x - x) < 0.004) home(t);
  }
  arms.forEach((arm) => {
    if (arm.job) return;
    const other = arms.find((a) => a !== arm);
    const mine = astray.filter((t) => t.body.mode !== 'home' && !nearly(t) && !claimed(t) && t.body.x * arm.side > (other.job ? -0.3 : -1e-6) && !(t.body.mode === 'rest' && under_it(t)) && !(t.body.mode === 'parked' && !room(t)));
    mine.sort((p, q) => (room(q) ? 1 : 0) - (room(p) ? 1 : 0) || top(q.body) - top(p.body));
    for (const t of mine) if (tidy(arm, t)) break;
  });
}

/* ---------- where the hands want to be when there's nothing to do ---------- */

let lead = -1;
let loose = false;
function wish(arm) {
  const rest = restOf(arm);
  // While something flies about they keep behind it.
  if (world.pull || loose) return [rest[0], rest[1] + 0.1, -1.3, ...rest.slice(3)];
  if (carry && arm.holds) return arm.goal; // it is held up until the page is there
  if (carry) return [rest[0] + arm.side * (scene.tall ? 2.1 : 1.3), rest[1] + 0.3, -1, rest[3] * 0.4, rest[4], 0.2]; // its part is done
  const t = hover ?? (pointer ? null : things[0]);
  // After a finger there is no pointer, and then no arm stays over the lower row: it would hide names of the upper one.
  if (t && t.body.mode === 'home' && (pointer || !scene.slots[t.j][1])) {
    const x = t.body.x;
    const r = scene.slots[t.j][1];
    const mine = Math.abs(x) < 0.4 ? lead : Math.sign(x);
    if (arm.side !== mine) return rest;
    const h = hold(t);
    const at = tipOf(t, h);
    const off = ease(Math.abs(arm.s[0] - at[0]), 0.12, 0.7);
    const lift = t.h - t.grip.at[1] + 0.36 + (r ? 0.3 : 0.8) * off; // clear of its top, so that one sees it whole
    const nod = pointer ? clamp((pointer[0] - x) * 0.12, -0.07, 0.07) : 0;
    const goal = fit(arm, [at[0] + nod, at[1] + lift, at[2] + (r ? 1.25 * Math.max(off, ease(arm.s[1] - at[1], 0.6, 1.4)) : 0), 0, near(h.roll, arm.s[4]), open(h.gap)]);
    goal[1] += 0.3 * ease(Math.abs(goal[3]), 0.2, 0.7); // a hand that leans would lie on the thing
    return under(goal);
  }
  if (!pointer) return rest;
  if (pointer[0] * lead < -0.25) lead = Math.sign(pointer[0]);
  if (arm.side !== lead) return rest;
  const edge = Math.abs(arm.at[0]) - 1.6;
  const x = clamp(pointer[0], -edge, edge);
  const y = Math.max(pointer[1], scene.low);
  const lean = -arm.side * 1.3 * ease(y, 1.1, 4.2) * ease(Math.abs(arm.at[0]) - Math.abs(x), 0.6, 3.4);
  return under([x, y, 0.1, lean, near(0, arm.s[4]), 0.5 + 0.2 * ease(y, 1, 3)]);
}

/* ---------- time ---------- */

const STEP = 1 / 120;
let clock = 0;
function tick(dt) {
  clock += dt;
  let life = 0;
  const n = Math.max(1, Math.ceil(dt / STEP - 1e-6));
  const h = dt / n;
  for (let k = 0; k < n; k += 1) {
    if (k % 3 === 0) {
      arms.forEach((arm) => {
        // Down to the lower row an arm goes round the front of the upper table and of what stands there.
        if (scene.floors.length > 1) arm.swing = 1.15 * ease(scene.floors[0] + 1.1 - Math.min(arm.s[1], arm.goal?.[1] ?? 9), 0, 1.1);
        arm.choose(cross);
      });
    }
    arms.forEach((arm) => {
      const was = [arm.s.slice(), arm.v.slice()];
      if (arm.job) {
        life = 9;
        // While the elbow is late the hand goes slower.
        if (arm.job.next(h * clamp(1 - arm.late * 3, 0.2, 1)).done) { arm.job = null; arm.task = null; arm.path = null; }
      } else {
        life = Math.max(life, arm.follow(wish(arm), h));
      }
      // Whatever it is about, the hand goes round under the words.
      const o = above(arm.s);
      if (o > 0) { arm.s[1] -= o; arm.v[1] = Math.min(arm.v[1], 0); }
      if (arm.settle(cross, h) && !arm.job) {
        // The elbow isn't out of the way yet, and the hand waits for it.
        [arm.s, arm.v] = [was[0], was[1].map((v) => v * 0.8)];
        arm.pose = Object.assign(arm.reach(arm.swivel), { yaw: arm.yaw });
        arm.tip = arm.out(arm.pose.tip);
      }
      life = Math.max(life, arm.lively);
    });
    things.forEach((t) => { if (t.by) follows(t, h); });
  }
  loose = world.step(dt);
  if (loose) life = 9;
  housekeeping(dt);
  const near_ = things.find((t) => t.by && t.z > 0.95 && t.by.arm === holder(t));
  const to_ = near_ ? nearing(near_.z) : 0;
  if (near_) mid = about(near_.body.y, near_.z);
  if (push !== to_) { push += clamp(to_ - push, -8 * dt, 8 * dt); life = 9; }
  if (things.some((t) => t.body.mode === 'rest' || t.body.mode === 'parked')) life = 9;
  const lit = carry?.t ?? hover ?? things[0];
  things.forEach((t) => {
    const to = t === lit ? 1 : 0;
    if (t.warm !== to) { t.warm = Math.abs(t.warm - to) < 0.02 ? to : t.warm + (to - t.warm) * (1 - Math.exp(-dt * 14)); life = 9; }
    if (t.fan) {
      const want = t === carry?.t || (t === hover && clock < t.until) ? 15 : 0;
      t.spin += (want - t.spin) * (1 - Math.exp(-dt * (want ? 2.6 : 0.9)));
      if (t.spin < 0.05 && !want) t.spin = 0;
      t.turn = (t.turn + t.spin * dt) % (2 * Math.PI);
      if (t.spin) life = 9;
    }
    if (t.cradle) {
      const ax = clamp((t.body.vx - (t.was ?? 0)) / dt, -15, 15);
      t.was = t.body.vx;
      if (t.cradle.step(dt, t.body.a, t.body.mode === 'home' ? 0 : ax)) life = 9;
    }
  });
  return life;
}

/** Underlines the name of the thing that is pointed at, or being brought. */
const mark = () => links.forEach((a, j) => a.classList.toggle('on', things[j] && things[j] === (carry?.t ?? hover)));
/** Asks for a page while the arms are still busy, so that it is there when they are done. */
function fetchAhead(a) {
  if (a.asked || navigator.connection?.saveData) return;
  a.asked = true;
  document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: a.href }));
}
/** Pointing at a thing wakes what in it can move. */
function point(t) {
  if (t === hover) return;
  hover = t;
  if (t) {
    fetchAhead(t.a);
    t.until = clock + 4; // what turns in it, turns for a while
  }
  mark();
  if (t?.cradle && !calm.matches) {
    const right = !pointer || pointer[0] > t.body.x;
    if (t.cradle.w.every((w) => Math.abs(w) < 1.5)) t.cradle.w[right ? CRADLE.balls - 1 : 0] += right ? 3.3 : -3.3;
  }
  wake();
}

/* ---------- the picture ---------- */

function thingNodes(t) {
  const b = t.body;
  const m = M.chain(M.move(b.x, b.y, t.z), M.turnZ(b.a), M.move(0, -b.hh, 0));
  // What is carried above both tables throws its shadow on the upper one.
  const ground = b.mode === 'held' && b.y > scene.floors[0] ? scene.floors[0] : b.floor;
  const o = [{ mesh: t.mesh, m, ground, off: t.j * 31 }];
  if (t.mark) o.push({ mesh: t.mark, m, warm: t.warm, ground, off: t.j });
  if (t.fan) o.push({ mesh: t.fan, m: M.chain(m, M.move(...t.moving.fan.at), M.turnZ(-t.turn)) });
  if (t.ball) {
    t.cradle.t.forEach((a, k) => {
      const at = M.chain(m, M.move((k - 2) * 2 * CRADLE.r, CRADLE.high, 0), M.turnZ(a));
      o.push({ mesh: t.ball, m: at, ground, off: k * 7 }, { mesh: t.bead, m: at, ground, off: k * 7 + 3, warm: k === 4 ? t.warm : 0 });
    });
  }
  return o.map((node) => ({ ...node, bare: true }));
}

let push = 0; // how near the eye has come, from 0 to 1, and the height in the page it looks at
let mid = 0;
function draw() {
  const { W, H, floors } = scene;
  const k = 1 + 0.2 * push;
  const u = scene.u * k;
  const y = mid + (scene.y - mid) * k;
  const lines = scene.lines.map((l) => mid + (l - mid) * k);
  main.style.transform = push ? `scale(${k})` : '';
  main.style.transformOrigin = push ? `50% ${mid}px` : '';
  const model = models.get(scene.size);
  const nodes = [
    ...things.flatMap(thingNodes),
    ...arms.flatMap((arm, j) => armNodes(model, arm.place, arm.pose, arm.s[5], { ground: scene.hidden ? null : floors[0], off: j * 97 })),
  ];
  ink.draw({ nodes, ...M.stage({ u, x: W / 2, y, high: scene.high, far: FAR, width: W, height: H }), far: FAR, edges: lines, front: FRONT, band: 0.8 * u });
  draw.count = nodes.reduce((s, n) => s + n.mesh.count / 3, 0);
}

let running = false;
let last = 0;
const gaps = [];
let before = 0; // how long a frame took before the last step down
/** A machine that can't keep up gets a coarser drawing rather than a halting one. Where that doesn't help, it isn't the drawing, and it goes back. */
function spare(gone) {
  if (gone > 1000) gaps.length = 0; // it was asleep
  else gaps.push(gone);
  if (gaps.length < 20) return;
  const mid = gaps.sort((a, b) => a - b)[10];
  gaps.length = 0;
  if (before && mid > before * 0.9) {
    ink.look.coarse /= 0.75;
    spare.over = true;
  } else if (mid > 20 && ink.look.coarse > 0.5 && !spare.over) {
    before = mid;
    ink.look.coarse *= 0.75;
    return;
  }
  before = 0;
}
function frame(now) {
  spare(now - last);
  const dt = clamp((now - last) / 1000, 0.001, 0.1);
  last = now;
  const life = tick(dt);
  makeWay();
  draw();
  running = life > 0.012;
  root.classList.toggle('still', !running);
  if (running) requestAnimationFrame(frame);
}
function wake() {
  if (running || !ink || !scene || calm.matches) return; // the keyboard may be there before the letters are
  running = true;
  last = performance.now() - 16;
  requestAnimationFrame(frame);
}
/** One picture with everything where it belongs. */
function still() {
  if (!scene) return;
  arms.forEach((a) => { a.set(restOf(a)); a.set(wish(a)); a.set(wish(a)); a.sit(cross); });
  things.forEach((t) => { t.warm = t === (hover ?? things[0]) ? 1 : 0; });
  draw();
  root.classList.toggle('still', !running);
}

/* ---------- pointer, keys, links ---------- */

const spotAt = (e) => [(e.clientX - scene.W / 2) / scene.u, (scene.y - e.clientY - scrollY) / scene.u];
const under_ = (x, y) => [...things].sort((p, q) => top(q.body) - top(p.body)).find((t) => inside(t.body, x, y, 0.04));

function start() {
  place();
  if (!ink) return;
  try { still(); } catch { ink = null; place(); return; }
  const from = cameFrom();
  if (from && !calm.matches) putBack(from);
  else if (!calm.matches) {
    // On arrival the left arm is just setting down the first thing.
    const [arm, t] = [arms[0], things[0]];
    const h = hold(t);
    const at = tipOf(t, h);
    arm.set([at[0], at[1] + 0.85, at[2], 0, h.roll, h.gap]);
    arm.sit(cross);
    take(arm, t, h);
    follows(t, 0.01);
    arm.task = t;
    arm.job = (function* () {
      yield* wait(0.15);
      yield* go(arm, [...at, 0, null, null], 0.5);
      home(t);
      arm.holds = null;
      yield* go(arm, [null, null, null, null, null, open(h.gap)], 0.12);
      yield* go(arm, [null, at[1] + 0.55, null, null, null, null], 0.22);
    }());
    draw();
    wake();
  }
  root.classList.add('drawn');
  document.dispatchEvent(new Event('drawn'));
}

addEventListener('pointermove', (e) => {
  if (!scene) return;
  if (!ink || calm.matches) {
    const was = hover;
    point(things.find((t) => t.a === e.target.closest?.('nav a')) ?? null);
    if (ink && hover !== was) still();
    return;
  }
  pointer = spotAt(e);
  if (press && e.pointerId === press.id) {
    press.far = Math.max(press.far, Math.hypot(e.clientX - press.x, e.clientY - press.y));
    if (!press.drag && press.far > 6 && press.t) {
      press.drag = true;
      const { t } = press;
      // What one takes out of an arm's hand, or from under it, it lets go.
      if (claimed(t)) arms.forEach((a) => { if (a.task === t) { if (a.holds) drop(a.holds); a.job = null; a.task = null; } });
      Object.assign(t.body, { mode: 'drag', still: 0 });
      t.z = 0;
      world.pull = { body: t.body, at: press.at, x: pointer[0], y: pointer[1] };
      root.classList.add('holding');
    }
    if (press.drag) {
      const b = press.t.body;
      const { ceiling } = scene;
      if (scene.floors.length > 1) {
        const low = b.y - b.hw * Math.abs(Math.sin(b.a)) - b.hh * Math.abs(Math.cos(b.a));
        if (pointer[1] < scene.floors[0] - 0.1) [, b.floor] = scene.floors;
        else if (low > scene.floors[0] - 0.05) [b.floor] = scene.floors;
      }
      const edge = Math.abs(scene.bolts[1][0]) - (scene.tall ? 0 : 0.9);
      world.pull.x = clamp(pointer[0], -edge, edge);
      world.pull.y = clamp(pointer[1], b.floor + 0.1, ceiling - 0.1);
      wake();
      return;
    }
  }
  const over = under_(...pointer);
  const t = over ?? things.find((o) => o.a === e.target.closest?.('nav a')) ?? null;
  root.classList.toggle('over', !!over);
  point(t);
  wake();
}, { passive: true });

addEventListener('pointerdown', (e) => {
  if (press?.drag || !scene || !ink || calm.matches || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  pointer = spotAt(e);
  if (carry && !e.target.closest('a')) leave(carry.href);
  const t = carry ? null : under_(...pointer);
  press = { t, x: e.clientX, y: e.clientY, id: e.pointerId, drag: false, far: 0 };
  if (t) {
    const b = t.body;
    const [dx, dy] = [pointer[0] - b.x, pointer[1] - b.y];
    press.at = [Math.cos(b.a) * dx + Math.sin(b.a) * dy, -Math.sin(b.a) * dx + Math.cos(b.a) * dy];
    point(t);
  }
}, { passive: true });

let dragged = false;
/** The click that follows is not for the link under the pointer. */
function ignore() {
  dragged = true;
  setTimeout(() => { dragged = false; }, 60);
}
function letGo(e) {
  if (!press || e.pointerId !== press.id) return;
  const { t, drag, far: gone } = press;
  press = null;
  if (drag) {
    ignore();
    world.pull = null;
    root.classList.remove('holding');
    if (e.type === 'pointerup' && gone < (e.pointerType === 'touch' ? 24 : 16)) {
      // An unsteady hand meant a click.
      if (Math.hypot(t.body.x - spot(t)[0], t.body.y - spot(t)[1]) < 0.5) home(t);
      else t.body.mode = 'free';
      point(t);
      bring(t, t.a.href);
      return;
    }
    if (t.body.mode === 'drag') t.body.mode = 'free';
    t.body.still = 0;
    wake();
  } else if (t && e.type === 'pointerup' && e.target.closest?.('nav a') !== t.a) {
    t.a.click();
    if (e.target.closest?.('nav a')) ignore(); // it lies before the name of another, which isn't meant
  }
  if (e.pointerType === 'touch') { pointer = null; if (drag) point(null); }
}
addEventListener('pointerup', letGo);
addEventListener('pointercancel', letGo);
document.documentElement.addEventListener('pointerleave', () => { if (!press) { pointer = null; point(null); wake(); } });

document.querySelector('nav').addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  if (dragged) { e.preventDefault(); dragged = false; return; }
  if (!ink || !scene || calm.matches || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target) return;
  e.preventDefault();
  const t = things[links.indexOf(a)];
  if (carry) { // the second click: whoever is in a hurry doesn't wait for the arms
    if (!carry.done || t !== carry.t) { Object.assign(carry, { t, href: a.href, done: false }); mark(); leave(a.href); }
    return;
  }
  point(t);
  bring(t, a.href);
});
document.querySelector('nav').addEventListener('contextmenu', (e) => { if (e.pointerType === 'touch') e.preventDefault(); }); // a finger that stays on a thing is about to drag it
addEventListener('dragstart', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.key === 'Escape') stay(); });
links.forEach((a, j) => {
  a.draggable = false;
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { pointer = null; point(things[j] ?? null); if (calm.matches && ink) still(); } });
  a.addEventListener('blur', () => { if (!pointer) point(null); });
});

canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('plain'); });
canvas.addEventListener('webglcontextrestored', () => location.reload());

/** The theme chosen on the site's other pages, or else the system's. */
function theme() {
  let saved = null;
  try { saved = localStorage.getItem('site-theme'); } catch { /* As the system has it. */ }
  const night = saved === 'dark' || (saved !== 'light' && dusk.matches);
  root.dataset.theme = night ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = (night ? NIGHT : DAY).paper;
  if (scene && ink) { dress(); draw(); }
}

let size = '';
const measure = () => `${canvas.clientWidth} ${canvas.clientHeight}`; // the window also changes with a toolbar that slides away, the page doesn't
function again() {
  const now = measure();
  if (now === size) return;
  size = now;
  clearTimeout(bring.late);
  press = null;
  root.classList.remove('holding');
  const going = carry && !carry.done && carry.href;
  place();
  if (ink) { still(); wake(); }
  if (going) location.href = going;
}
addEventListener('resize', () => requestAnimationFrame(again));
dusk.addEventListener('change', theme);
calm.addEventListener('change', () => { size = ''; again(); });
addEventListener('pagehide', () => ink?.free()); // a page that is kept for the way back keeps no drawing surfaces
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  theme(); // It may have been changed on the page one comes back from.
  const was = carry?.t;
  [carry, hover, pointer, press] = [null, null, null, null];
  clearTimeout(bring.late);
  place();
  if (!ink) return;
  still();
  const from = cameFrom(true) ?? was;
  if (from && !calm.matches) putBack(from);
});

// The words are measured with their own letters, but on a slow line the arms don't wait for them.
const settled = () => { size = measure(); };
const theirs = document.fonts.ready.then(() => true);
Promise.race([theirs, new Promise((done) => { setTimeout(done, 900); })]).then((there) => {
  settled();
  start();
  if (!there) theirs.then(() => { size = ''; again(); });
});
if (import.meta.env?.DEV) window.stage = { get arms() { return arms; }, things, world, get scene() { return scene; }, draw, place, still, cross, tick, makeWay, bring, point, putBack, stay, get hover() { return hover; }, set pointer(p) { pointer = p; }, get count() { return draw.count; }, get carry() { return carry; }, get running() { return running; } };
