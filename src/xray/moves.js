/**
 * How the robot moves, without a picture: where the lens is going, which arm holds it, and what is in it. Lengths on
 * the canvas are CSS pixels, all others metres. The same steps give the same poses.
 */
import { M, V } from './ink.js';
import { SHOULDER } from './robot.js';
import { ELBOW, REST, approach, joints, pose, think } from './policy.js';

const FAR = 3.2;
const EYE = 0.36;
const BASE = M.turnY(-0.36);
export const LEFT = 0; // the robot's left arm, on the right of the picture
export const RIGHT = 1;
const SIGN = [1, -1];
const SIDES = [LEFT, RIGHT];
const WEIGHT = [[58, 13], [58, 13], [64, 13.5], [80, 15], [110, 17], [130, 18], [130, 18]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** What the buttons ask for: which arm holds the lens, if not the one that has it, and how the other holds itself up to be
 * looked into. `tall` is for a tall picture, which is too narrow for a hand beside the head. */
const ASKED = {
  cameras: { hold: RIGHT },
  network: { hold: RIGHT },
  computer: {},
  battery: {},
  elbow: { hold: RIGHT, show: LEFT, aim: [-0.38, 0.16, 0.22] },
  hand: { hold: LEFT, show: RIGHT, aim: [-0.07, 0.12, 0.22], tall: [-0.06, -0.24, 0.12] },
};
/** Where the right hand waits, low, while the left one goes up to show its elbow. While that one comes down again it hangs. */
const WAIT = [0.1, -0.4, 0.2];
/** From the middle of the network to the middle of the lens at rest, in lens' widths: off it, so that it is seen to be a lens. */
const HOME = [0.1, 0.06];
/** How many moments of the joints' angles are kept, and the seconds at least between them: four seconds on any screen. */
const KEPT = 420;
const APART = 0.01;
/** Faster than this, in lens' widths a second, the pointer is on its way, and no arm reaches for the lens until it slows down. */
const HURRY = 1.2;
/** Radians a second. No joint turns faster, so that an arm that is sent for swings up and doesn't snap. */
const SWIFT = 3.2;

const spring = (x, k, c, most = Infinity) => ({ x, v: 0, to: x, k, c, most });
const distance = (p, a, b = a) => {
  const d = V.sub(b, a);
  const t = clamp(V.dot(V.sub(p, a), d) / (V.dot(d, d) || 1), 0, 1);
  return V.len(V.sub(p, V.add(a, V.mul(d, t))));
};
const along = (p, line) => Math.min(...line.slice(1).map((q, j) => distance(p, line[j], q)));
const back = (m, p) => { const d = V.sub(p, [m[12], m[13], m[14]]); return [0, 4, 8].map((c) => d[0] * m[c] + d[1] * m[c + 1] + d[2] * m[c + 2]); };
const rms = (layer) => Math.sqrt(layer.reduce((s, v) => s + v * v, 0) / layer.length);

export function createMoves(robot, net) {
  let eye = null;
  const lens = { x: spring(0, 150, 21), y: spring(0, 150, 21) };
  const body = { turn: spring(0.03, 40, 11), pan: spring(0, 74, 13.5), tilt: spring(0.04, 74, 13.5) };
  const parts = ['cameras', 'network', 'computer', 'battery', ...['shoulder', 'elbow', 'wrist', 'hand'].flatMap((k) => [`${k}0`, `${k}1`])];
  const warm = Object.fromEntries(parts.map((k) => [k, spring(0, 150, 25)]));
  const arms = SIDES.map(() => ({ mode: 'rest', aim: REST, q: WEIGHT.map(([k, c]) => spring(0, k, c, SWIFT)), grip: spring(0.055, 160, 22), layers: null }));
  const turns = [...Object.values(body), ...arms.flatMap((a) => a.q)];
  const all = [...Object.values(lens), ...turns, ...Object.values(warm), ...arms.map((a) => a.grip)];
  const wish = { kind: 'home', x: 0, y: 0 };
  const pull = { x: 0, y: 0, v: 0 }; // where the pointer was and how fast it goes
  const fan = { a: 0, v: 0 };
  /** Runs the network, and counts. */
  const ask = (aim) => { runs += 1; return think(net, aim); };
  const past = { n: 0, t: new Float32Array(KEPT), q: SIDES.map(() => new Float32Array(KEPT * 7)) };
  let holder = RIGHT;
  let reads = RIGHT; // the arm whose network the page shows: the one that holds the lens, unless the other is held up to be looked into
  let part = 'network';
  let made = null;
  let runs = 0;
  let clock = 0;
  let leap = -Infinity; // when it was last put somewhere and didn't move there
  let passing = false; // the left hand is on its way across the chest, and would go through the right one

  /* ---- the eye ---- */
  function camera(w, h) {
    const tall = h > w;
    const s = tall ? h / 0.95 : h / 0.875;
    const [cx, cy] = [w * 0.5, h - (tall ? 0.44 : 0.395) * s];
    const ey = cy - s * EYE;
    const was = eye;
    eye = { w, h, s, cx, cy, ey, tall, r: 0.145 * s, view: M.move(0, -EYE, -FAR), proj: [(2 * s * FAR) / w, 0, 0, 0, 0, (2 * s * FAR) / h, 0, 0, 1 - (2 * cx) / w, (2 * ey) / h - 1, -9 / 7, -1, 0, 0, -16 / 7, 0] };
    if (!was) return;
    // The lens stays over what it was over.
    const moved = ([x, y]) => [cx + ((x - was.cx) * s) / was.s, cy + ((y - was.cy) * s) / was.s];
    [lens.x.x, lens.y.x] = moved([lens.x.x, lens.y.x]);
    [wish.x, wish.y] = moved([wish.x, wish.y]);
    gaze();
    assign();
  }
  const seen = ([x, y, z]) => { const k = (eye.s * FAR) / (FAR - z); return [eye.cx + k * x, eye.ey - k * (y - EYE)]; };
  /** From a place on the canvas to the plane that `m` carries `z` metres in front of it. */
  function onto([x, y], m, z) {
    const from = [0, EYE, FAR];
    const way = V.sub([(x - eye.cx) / eye.s, EYE - (y - eye.ey) / eye.s, 0], from);
    const n = M.dir(m, [0, 0, 1]);
    return V.add(from, V.mul(way, V.dot(V.sub(M.at(m, [0, 0, z]), from), n) / V.dot(way, n)));
  }

  /* ---- the arms ---- */
  const torso = (turn) => M.mul(BASE, M.turnY(turn));
  const shoulder = (j, turn) => M.mul(torso(turn), M.move(SIGN[j] * SHOULDER[0], SHOULDER[1], SHOULDER[2]));
  /** The place for hand `j` at the rim of a lens at `p`, from its own shoulder, and how far that is from where it can go. */
  function rim(p, j, turn) {
    const root = shoulder(j, turn);
    const chest = torso(turn);
    // In front of the chest it stays well clear, and so does an arm that comes across it. Beside the chest its own arm may
    // come closer, most of all on its left, where an arm that comes forward would hide its own hand.
    const across = back(chest, onto(p, chest, 0.2))[0];
    const deep = SIGN[j] * across < 0 ? 0.215 : 0.15 + 0.1 * Math.exp(-((across / 0.2) ** 2)) - 0.05 * clamp((across - 0.24) / 0.16, 0, 1);
    const c = back(root, onto(p, chest, deep));
    c[0] *= SIGN[j];
    // The hand comes straight out from where the elbow is, and meets the rim on that side.
    const reach = eye.r / eye.s - 0.018;
    const way = approach(c);
    const wide = Math.hypot(way[0], way[1]);
    const t = [c[0] - (way[0] / wide) * reach, c[1] - (way[1] / wide) * reach, c[2]];
    const aim = [clamp(t[0], -0.47, 0.18), clamp(t[1], -0.46, 0.31), t[2]];
    // With the lens nearly over that place the hand has no side to come from.
    const room = Math.hypot(c[0] - ELBOW[0], c[1] - ELBOW[1]) - reach;
    const shy = V.len(V.sub(t, aim));
    return { aim, shy, off: shy + 1.5 * Math.max(0, 0.05 - room) };
  }
  /** Where the arm's joints will be once it has done what it is told: shoulder, elbow, wrist, fingertips. */
  function settled(j, aim, turn) {
    const root = shoulder(j, turn);
    const m = pose(joints(ask(aim)), SIGN[j]);
    return [[m[1]], [m[3]], [m[5]], [m[6], [0, -0.205, 0]]].map(([a, p = [0, 0, 0]]) => M.at(M.mul(root, a), p));
  }
  /** How far the fingertips would stay from the rim of a lens at `p`, by the network's own answer. */
  function short(j, p, turn) {
    const { aim, off } = rim(p, j, turn);
    const tip = back(shoulder(j, turn), settled(j, aim, turn)[3]);
    tip[0] *= SIGN[j];
    return off + V.len(V.sub(tip, aim));
  }

  /* ---- what is wanted ---- */
  /** The lens stays whole. Where the picture runs to the screen's edges a finger may take it over them a little. */
  const inside = ([x, y]) => { const more = eye.r + 3; const side = eye.tall && wish.kind === 'follow' ? 0.7 * eye.r : more; return [clamp(x, side, eye.w - side), clamp(y, more, eye.h - more)]; };
  const aimed = (kind) => (eye.tall && ASKED[kind]?.tall) || ASKED[kind]?.aim;
  function goal() {
    const { kind } = wish;
    if (kind === 'follow') return inside([wish.x, wish.y]);
    const { show } = ASKED[kind] ?? {};
    if (show === undefined) {
      const p = seen(made.spots[kind === 'home' ? 'network' : kind]);
      // The bar of the cameras is long, and most of it lies on the network's side.
      return inside(kind === 'home' ? V.add(p, V.mul(HOME, 2 * eye.r)) : kind === 'cameras' ? V.mix(p, seen(made.spots.network), 0.3) : p);
    }
    const line = settled(show, aimed(kind), body.turn.to).map(seen);
    return inside(kind === 'elbow' ? line[1] : V.mix(line[2], line[3], 0.66));
  }
  /**
   * Says what each arm is to do: 'hold' the lens, be looked into (`still`, `show`) or `rest`. It goes by where the lens is
   * sent, not by what it passes, so that an arm that goes through the lens changes nothing.
   */
  function assign() {
    const p = goal();
    const turn = body.turn.to;
    const { kind } = wish;
    if (kind !== 'follow') {
      const { hold = holder ?? RIGHT, show } = ASKED[kind] ?? { hold: RIGHT };
      const aim = aimed(kind);
      arms.forEach((a) => { a.mode = 'rest'; });
      if (show !== undefined && aim !== REST) Object.assign(arms[show], { mode: 'show', aim });
      holder = short(hold, p, turn) < 0.06 ? hold : null;
    } else {
      const { r } = eye;
      const busy = SIDES.map((j) => {
        const a = arms[j];
        const line = settled(j, a.aim, turn).map(seen);
        const over = along(p, line);
        const hangs = along(p, settled(j, REST, turn).map(seen));
        // One that is being looked into stays as it is, also where the pointer has jumped onto the arm that holds the lens.
        // But where it would be seen just as well hanging down it does that, out of the other's way.
        const on = a.mode === 'hold' ? over < 0.3 * r || along(p, line.slice(0, 3)) < 0.55 * r : over < 0.85 * r;
        if (a.mode !== 'rest' && on && hangs > r * 0.4) { a.mode = 'still'; return true; }
        a.mode = 'rest';
        return hangs < r * (j === holder ? 0.55 : 0.75);
      });
      // The arm that has it keeps it as long as it can. The other one waits for the lens to slow down before it comes.
      if (holder !== null && (busy[holder] || short(holder, p, turn) > 0.06)) holder = null;
      if (holder === null && pull.v < HURRY) {
        const x = (p[0] - eye.cx) / eye.s;
        const near = +(x < 0);
        holder = [near, 1 - near].find((j) => !busy[j] && short(j, p, turn) < 0.045) ?? null;
        // Out of reach beside it, the nearer arm stretches towards it.
        if (holder === null && !busy[near] && Math.abs(x) > 0.3) holder = near;
      }
    }
    // Nobody holds it where the two forearms would have to pass through each other.
    if (holder !== null && arms[1 - holder].mode === 'still' && meet(settled(holder, rim(p, holder, turn).aim, turn), settled(1 - holder, arms[1 - holder].aim, turn))) holder = null;
    if (holder !== null) arms[holder].mode = 'hold';
  }
  /** Whether two arms, each as `settled` gives it, come closer than they are thick, from the elbows on. */
  function meet(a, b) {
    for (let i = 1; i < 3; i += 1) for (let k = 0; k <= 6; k += 1) if (along(V.mix(a[i], a[i + 1], k / 6), b.slice(1)) < 0.09) return true;
    return false;
  }
  /** Says it again when the pointer has moved on, and once more when it has slowed down. */
  function watch(dt) {
    if (wish.kind !== 'follow') return;
    const went = Math.hypot(wish.x - pull.x, wish.y - pull.y) / (2 * eye.r);
    const was = pull.v;
    pull.v += (Math.min(went / dt, 3 * HURRY) - pull.v) * Math.min(1, 14 * dt);
    [pull.x, pull.y] = [wish.x, wish.y];
    if (went || (was >= HURRY && pull.v < HURRY)) { gaze(); assign(); }
  }
  /** Turns the head and the body to what the lens is over, never quite to the reader. */
  function gaze() {
    const { kind } = wish;
    const p = kind === 'follow' ? inside([wish.x, wish.y]) : null;
    const [x, y] = p ? [(p[0] - eye.cx) / eye.s, (eye.cy - p[1]) / eye.s] : { computer: [0.1, 0.1], battery: [0.1, -0.1], elbow: [0.12, 0.05], hand: [-0.2, 0.15] }[kind] ?? [0, 0.34];
    body.turn.to = 0.03 + clamp(x * 0.22, -0.12, 0.14);
    const face = clamp(-0.46 + x * 0.5, -0.9, -0.34);
    body.pan.to = face + 0.36 - body.turn.to;
    body.tilt.to = clamp((0.34 - y) * 0.55, -0.1, 0.34) + 0.02;
  }
  /** How far fingertips are from where they are sent. */
  function away(j) {
    const tip = back(shoulder(j, body.turn.x), made.spots[j ? 'right' : 'left'].tip);
    tip[0] *= SIGN[j];
    return V.len(V.sub(tip, arms[j].aim));
  }
  function decide() {
    [lens.x.to, lens.y.to] = goal();
    SIDES.forEach((j) => {
      const a = arms[j];
      if (a.mode === 'hold') ({ aim: a.aim, shy: a.shy } = rim([lens.x.x, lens.y.x], j, body.turn.x));
      else if (a.mode === 'rest') a.aim = REST;
      // The left one comes first, and has been told by now where it goes.
      if (j === RIGHT) passing = passing && away(LEFT) > 0.3;
      a.waits = passing && j === RIGHT;
      if (a.waits) a.aim = arms[LEFT].mode === 'rest' ? REST : WAIT;
      a.layers = ask(a.aim);
      joints(a.layers).forEach((q, n) => { a.q[n].to = q; });
      // The hand opens on its way and closes as it arrives.
      a.grip.to = a.mode === 'hold' ? clamp(0.03 + away(j) * 0.8, 0.045, 0.086) : a.mode === 'rest' ? 0.052 : 0.061;
    });
    for (const k of parts) warm[k].to = k === part ? 1 : 0;
  }

  /* ---- where it is ---- */
  const state = { base: BASE, arms: [[], []], grip: [0, 0], warm: {}, spin: 0 };
  function place() {
    Object.assign(state, { turn: body.turn.x, pan: body.pan.x, tilt: body.tilt.x, grip: arms.map((a) => a.grip.x), arms: arms.map((a) => a.q.map((q) => q.x)), spin: fan.a });
    for (const k of parts) state.warm[k] = clamp(warm[k].x, 0, 1);
    if (arms[reads].layers) robot.show(arms[reads].layers);
    made = robot.place(state);
  }
  /** What is nearest to the middle of the lens in the picture, or nothing. */
  function find() {
    const p = [lens.x.x, lens.y.x];
    // The larger a thing is, the sooner it is the one that is seen. The hand at the rim holds the lens and isn't in it.
    const far = (k) => {
      // As far as its last layer. On the other side are the cameras.
      if (k === 'network') return distance(p, ...made.spots.layers.map(seen));
      if (made.spots[k]) return distance(p, seen(made.spots[k])) / (k === 'computer' || k === 'battery' ? 1.35 : 1);
      const a = made.spots[+k.at(-1) ? 'right' : 'left'];
      if (k.startsWith('hand')) return distance(p, seen(a.palm), seen(a.tip)) * (+k.at(-1) === holder ? 1.3 : 1);
      return distance(p, seen(a[k.slice(0, -1)])) / (k.startsWith('shoulder') ? 1.3 : 1);
    };
    const list = parts.map((k) => [far(k) * (k === part ? 0.88 : 1), k]).sort(([a], [b]) => a - b);
    part = list[0][0] < eye.r * 1.05 ? list[0][1] : null;
    const own = whose();
    if (own !== null && (arms[own].mode === 'show' || arms[own].mode === 'still' || holder === null)) reads = own;
    else if (holder !== null) reads = holder;
  }
  /** The arm that the part in the lens belongs to, if it does to one. */
  const whose = () => (/\d$/.test(part ?? '') ? Number(part.at(-1)) : null);

  /** Moves everything on by `dt` seconds. False once nothing moves, and then it stands exactly where it was going. */
  function step(dt) {
    watch(dt);
    decide();
    const n = Math.max(1, Math.ceil(dt / 0.006));
    for (let e = 0; e < n; e += 1) for (const s of all) { s.v = clamp(s.v + ((s.to - s.x) * s.k - s.v * s.c) * (dt / n), -s.most, s.most); s.x += s.v * (dt / n); }
    // The fan cools what works: it turns while joints do, and runs down.
    const work = arms.reduce((t, a) => t + a.q.reduce((v, q) => v + Math.abs(q.v), 0), 0);
    fan.v = Math.max(0, fan.v + (Math.min(30, work * 9) - fan.v) * Math.min(1, dt * 5) - 3 * dt);
    fan.a += fan.v * dt;
    // Less than a quarter of a pixel, and not on its way anywhere.
    const still = (s, k) => Math.abs(s.to - s.x) * k < 0.25 && Math.abs(s.v) * k < 2.5;
    const quiet = Object.values(lens).every((s) => still(s, 1)) && turns.every((s) => still(s, 0.4 * eye.s)) && arms.every((a) => still(a.grip, eye.s)) && Object.values(warm).every((s) => still(s, 12)) && fan.v < 0.5;
    clock += dt;
    let on = !quiet || pull.v >= HURRY;
    if (!on) {
      // Now that the lens is there an arm may be told otherwise, and then it goes there as it always does.
      const was = told();
      assign();
      on = told() !== was;
    }
    if (on) place();
    else settle();
    find();
    keep();
    return on;
  }
  const told = () => arms.map((a) => a.mode).join();
  /** Goes straight to where everything is going. */
  function settle() {
    pull.v = 0;
    [pull.x, pull.y] = [wish.x, wish.y];
    gaze();
    assign();
    for (let n = 0; n < 4; n += 1) {
      decide();
      for (const s of all) [s.x, s.v] = [s.to, 0];
      fan.v = 0;
      place();
      if (n > 1) find();
    }
  }
  /** The same where motion is off: the strip steps to the new angles and stays at them for a moment. */
  function jump() {
    settle();
    leap = clock;
    for (const wait of [0.02, 0.6]) { clock += wait; keep(); }
  }
  function keep() {
    // The last one goes again if it came too soon after the one before.
    if (past.n > 1 && past.t[(past.n - 1) % KEPT] - past.t[(past.n - 2) % KEPT] < APART) past.n -= 1;
    const k = past.n % KEPT;
    past.t[k] = clock;
    arms.forEach((a, j) => a.layers.at(-1).forEach((_, i) => { past.q[j][k * 7 + i] = a.q[i].to; }));
    past.n += 1;
  }
  /** Sends the lens to a place on the canvas, to a part, or home; to the last two no faster than `pace`, in its own widths a second. */
  function send(kind, x = 0, y = 0, pace = 4) {
    if (kind !== 'follow' && kind === wish.kind) return;
    // It comes in from where the lens is.
    if (wish.kind !== 'follow') Object.assign(pull, { x: lens.x.x, y: lens.y.x, v: 0 });
    passing ||= kind === 'elbow' || wish.kind === 'elbow';
    Object.assign(wish, { kind, x, y });
    lens.x.most = lens.y.most = Infinity;
    if (kind === 'follow') return;
    gaze();
    assign();
    const way = V.sub(goal(), [lens.x.x, lens.y.x]);
    [lens.x.most, lens.y.most] = way.map((v) => (pace * 2 * eye.r * (Math.abs(v) + 2)) / (V.len(way) + 2));
  }

  const deg = (a) => (a * 180) / Math.PI;
  /**
   * What is measured now. Centimetres, degrees, and for the gripper centimetres between its fingers. `lit`: the joint in the
   * lens is one of those whose angles are shown.
   */
  function reading() {
    const name = part && part.replace(/\d$/, '');
    const at = whose();
    const q = arms[at ?? 0].q.map((s) => s.x);
    const own = made.spots[at ? 'right' : 'left'];
    const value = {
      cameras: () => deg(body.pan.x),
      network: () => net.w.flat(2).length + net.b.flat().length,
      computer: () => runs,
      shoulder: () => { const d = V.unit(V.sub(own.elbow, own.shoulder)); return deg(Math.acos(clamp(-d[1], -1, 1))); },
      elbow: () => deg(q[3]),
      wrist: () => deg(q[5]),
      hand: () => arms[at].grip.x * 100,
    }[name]?.();
    const a = arms[reads];
    return { part: name, value, arm: reads, lit: at === reads, mode: a.mode === 'hold' && a.shy > 0.015 ? 'reach' : a.waits ? 'wait' : a.mode, leapt: clock - leap < 4, told: a.aim.map((v) => v * 100), heard: a.layers.slice(1).map(rms), angles: a.q.map((s) => deg(s.to)), past, clock };
  }
  /** Picks the lens up from the chest with both arms down, so that the first picture is where that ends and its angles are what it took. */
  function begin(w, h) {
    camera(w, h);
    place();
    gaze();
    arms.forEach((a) => joints(ask(REST)).forEach((q, n) => { a.q[n].x = q; }));
    for (const s of Object.values(body)) s.x = s.to;
    place();
    [lens.x.x, lens.y.x] = seen(made.spots.computer);
    assign();
    for (let n = 0; n < 120 && step(1 / 30); n += 1);
    settle();
  }

  return {
    begin, camera, send, step, settle, jump, reading,
    get eye() { return eye; },
    get made() { return made; },
    get lens() { return { x: lens.x.x, y: lens.y.x, r: eye.r }; },
    /** For the tests. */
    get modes() { return arms.map((a) => a.mode); },
    get missing() { return holder === null ? null : V.len(V.sub(back(shoulder(holder, body.turn.x), made.spots[holder ? 'right' : 'left'].tip).map((v, n) => (n ? v : v * SIGN[holder])), arms[holder].aim)); },
  };
}
