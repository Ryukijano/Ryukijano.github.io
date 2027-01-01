/**
 * What moves an arm. A hand is seven numbers, [x, y, z, lean, roll, gap], each with a speed. It either follows a goal
 * like a mass on a spring, or is led through a job by a generator that is given the time that has passed.
 */
import { V } from './ink.js';
import { solve } from './arm.js';

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SPRING = [[7.8, 0.72], [8.4, 0.76], [8, 0.9], [6.8, 0.68], [9.5, 0.8], [15, 0.75]];
const MOST = 11; // the fastest a hand goes of itself, in units a second
const TURN = 5.2; // and an elbow, in radians a second

export class Arm {
  /** `side` is -1 for the one on the left. `at` is where it is bolted, `size` its lengths, and `swing` the swivel its
   * elbow falls back to. */
  constructor(side, at, size, swing = 0) {
    Object.assign(this, { side, at, size, swing, s: new Array(6).fill(0), v: new Array(6).fill(0), swivel: 0, turn: 0, yaw: 0, spin: 0, want: 0, late: 0, over: 0, stuck: 0, goal: null, path: null, job: null, next: null, holds: null, pose: null });
    this.d = [-side, 1, 1];
    this.place = [this.d[0], 0, 0, 0, 0, this.d[1], 0, 0, 0, 0, 1, 0, ...at, 1];
  }

  set(goal) {
    goal.forEach((g, j) => { this.s[j] = g; this.v[j] = 0; });
  }

  aim() { return [Math.sin(this.s[3]), -Math.cos(this.s[3]), 0]; }

  /** One small step towards a goal, as a spring would take it. Returns how lively it still is. */
  follow(goal, dt) {
    let life = 0;
    this.goal = goal;
    this.path = null;
    for (let j = 0; j < 6; j += 1) {
      const [om, z] = SPRING[j];
      this.v[j] += (om * om * (goal[j] - this.s[j]) - 2 * z * om * this.v[j]) * dt;
      if (j < 2) this.v[j] = clamp(this.v[j], -MOST, MOST);
      this.s[j] += this.v[j] * dt;
      life = Math.max(life, Math.abs(this.v[j]), 4 * Math.abs(goal[j] - this.s[j]));
    }
    return life;
  }

  /** Where the joints are for the hand as it stands, in the arm's own axes, with the elbow swung by `swivel`. */
  reach(swivel) {
    const { d, at, s } = this;
    const own = (p) => p.map((v, j) => d[j] * (v - at[j]));
    const aim = this.aim();
    return solve({ tip: own(s.slice(0, 3)), aim: aim.map((v, j) => v * d[j]), roll: s[4], swivel }, this.size);
  }
  /** The same at once, for a picture that starts from nothing. */
  sit(cost) {
    this.swivel = Math.max(this.swing, this.need(this.s, cost, 0.1));
    this.want = this.swivel;
    this.turn = 0;
    this.late = 0;
    this.pose = this.reach(this.swivel);
    this.yaw = this.pose.yaw;
    this.spin = 0;
    this.tip = this.out(this.pose.tip);
  }
  /** The shoulder turns no faster than a shoulder can. With the upper arm upright any turn will do, and half a turn
   * looks the same, so it takes the nearest. */
  round(dt) {
    const d = Math.atan(Math.tan(this.pose.yaw - this.yaw));
    this.spin = clamp(this.spin + (900 * d - 60 * this.spin) * dt, -11, 11);
    this.yaw += this.spin * dt;
    this.pose.yaw = this.yaw;
  }
  /** From the arm's own axes to the table's. */
  out(p) { return p.map((v, j) => this.at[j] + this.d[j] * v); }

  /** The least swing of the elbow that keeps the arm clear of what it must not cross when the hand is at `s`, by `pad` more than it must. */
  need(s, cost, pad) {
    const here = this.s;
    this.s = s;
    const clear = (sw) => cost(this, this.reach(sw), pad) <= 0;
    let b = 0;
    while (b < 1.8 && !clear(b)) b += 0.12;
    if (b > 0 && b < 1.8) {
      let a = b - 0.12;
      for (let k = 0; k < 5; k += 1) { const m = (a + b) / 2; if (clear(m)) b = m; else a = m; }
    }
    this.s = here;
    return Math.min(b, 1.8);
  }
  /** Where the hand will be in `t` seconds, as far as it knows. */
  ahead(t) {
    if (this.path) return this.path(t);
    if (!this.goal) return this.s;
    return this.s.map((v, j) => {
      const [om, z] = SPRING[j];
      const [d, n] = [v - this.goal[j], om * Math.sqrt(1 - z * z)];
      const fall = Math.exp(-z * om * t);
      return this.goal[j] + fall * (d * Math.cos(n * t) + ((this.v[j] + z * om * d) / n) * Math.sin(n * t));
    });
  }
  /** Looks along its own way and swings the elbow early enough to be clear in time, at a speed an elbow can have. */
  choose(cost) {
    let want = this.swing;
    for (const t of [0, 0.06, 0.13, 0.21, 0.3, 0.42]) want = Math.max(want, this.need(this.ahead(t), cost, 0.1) - t * this.most * 0.8);
    // And as far ahead as the job knows, so that it is already on its way while the fingers close.
    for (const s of this.next ?? []) want = Math.max(want, this.need(s, cost, 0.1));
    this.want = want;
  }
  /** One small step of the elbow towards it, and where all the joints are then. True if the arm goes where it may not be,
   * and hasn't waited long for the elbow: a way that no elbow can clear would hold it for good. */
  settle(cost, dt) {
    const d = this.want - this.swivel;
    const om = this.job ? 24 : 15;
    this.turn += (om * om * d - 2 * om * this.turn) * dt;
    this.turn = clamp(this.turn, -this.most * 0.6, this.late > 0 ? this.most * 1.6 : this.most);
    this.swivel = clamp(this.swivel + this.turn * dt, 0, 1.8);
    this.pose = this.reach(this.swivel);
    this.round(dt);
    const over = cost(this, this.pose, 0);
    const worse = over > 0.05 && over > this.over - 1e-4;
    this.over = over;
    this.stuck = worse ? this.stuck + dt : Math.max(0, this.stuck - dt);
    this.late = over > 0 ? Math.max(0.02, this.need(this.s, cost, 0) - this.swivel) : 0;
    this.tip = this.out(this.pose.tip);
    return worse && this.stuck < 0.4;
  }
  get most() { return this.job ? TURN * 1.9 : TURN; }
  get lively() { return Math.max(Math.abs(this.spin), Math.abs(this.turn), 3 * Math.abs(this.want - this.swivel)); }
}

/**
 * Leads a hand to a goal in `T` seconds by the path of least jerk, from whatever speed it has. `null` in the goal
 * leaves a number alone. `when` gives some of the numbers a share of the time, such as { 0: [0.2, 1] }, and `bow`
 * takes the hand that far towards the reader on the way.
 */
export function* go(arm, goal, T, when = {}, bow = 0) {
  const [s0, v0] = [arm.s.slice(), arm.v.slice()];
  arm.goal = goal.map((g, j) => g ?? s0[j]);
  const at = (t) => {
    const full = Math.min(1, t / T);
    return goal.map((g, j) => {
      const to = g ?? s0[j];
      const [a, b] = when[j] ?? [0, 1];
      const k = clamp((full - a) / (b - a), 0, 1);
      return s0[j] + v0[j] * T * (full - 6 * full ** 3 + 8 * full ** 4 - 3 * full ** 5) + (to - s0[j]) * (10 * k ** 3 - 15 * k ** 4 + 6 * k ** 5)
        + (j === 2 ? bow * 16 * full * full * (1 - full) ** 2 : 0);
    });
  };
  let t = 0;
  arm.path = (more) => at(t + more);
  while (t < T) {
    const dt = yield;
    t = Math.min(T, t + dt);
    const was = arm.s;
    arm.s = at(t);
    arm.v = arm.s.map((v, j) => (v - was[j]) / Math.max(dt, 1e-5));
  }
  arm.path = () => arm.s;
  arm.v.fill(0);
}
export function* wait(T) { let t = 0; while (t < T) t += yield; }
export function* until(test, most = 2) { let t = 0; while (!test() && t < most) t += yield; }
export const far = (arm, p) => V.len(V.sub(arm.s.slice(0, 3), p));
