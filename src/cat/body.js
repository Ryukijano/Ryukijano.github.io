/** How the cat holds itself from one moment to the next: its stride, its tail, its eyes, and every pose run into the next. */
import { JOINTS, POSES, between, drawCat, tailAt } from './figure';

const TAU = Math.PI * 2;
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

/** Where in its step each paw is, walking and running: near hind, far hind, near fore, far fore. */
const WALKING = [0, 0.5, 0.25, 0.75];
const RUNNING = [0, 0.1, 0.48, 0.6];
const HOME = [-0.56, -0.5, 0.46, 0.4];
/** Cat heights a second at which it is flat out. */
const FLAT = 7;

/** Standing, with the paws where a stride at `speed` has them. */
function stride(beat, speed) {
  const run = clamp((speed - 3) / (FLAT - 3), 0, 1);
  const long = stretch(speed);
  const down = 0.62 - 0.24 * run;
  const paws = HOME.map((home, i) => {
    const t = (beat + WALKING[i] + (RUNNING[i] - WALKING[i]) * run) % 1;
    if (t < down) return [home + long * (0.5 - t / down), 0];
    const up = (t - down) / (1 - down);
    return [home + long * (up * up * (3 - 2 * up) - 0.5), Math.sin(up * Math.PI) * (0.14 + 0.16 * run)];
  });
  const bob = Math.sin(beat * TAU * (run > 0.5 ? 1 : 2)) * (0.016 + 0.05 * run);
  const gather = Math.cos(beat * TAU) * run;
  const { stand } = POSES;
  return {
    ...stand,
    hip: [stand.hip[0] + 0.07 * gather, stand.hip[1] - 0.07 * run + bob],
    chest: [stand.chest[0] - 0.07 * gather, stand.chest[1] - 0.08 * run - bob],
    arch: 0.02 + 0.09 * Math.max(0, gather),
    head: [stand.head[0] + 0.1 * run, stand.head[1] - 0.16 * run - bob * 0.5],
    paws,
    tail: stand.tail + 0.5 * run,
    curl: stand.curl + 0.16 * run,
  };
}
const stretch = (speed) => 0.46 + 0.1 * Math.min(speed, FLAT);

export function createBody(size) {
  const own = { face: 1, tilt: 0, squash: 0 };
  let shape = POSES.sit;
  let tail = null;
  let beat = 0;
  let blink = 2;
  let clock = 0;
  const look = { yaw: 0.9, pitch: 0, eye: 1, pupil: 0.3 };

  /**
   * One moment further. `want` is a pose by name or, with `speed`, a stride; `see` the point it
   * looks at, from its feet and in its own heights; `ground` how far the ledge under a paw is from
   * the one it stands on.
   */
  own.step = (dt, { pose, speed = 0, way, see, eye = 1, pupil = 0.3, rate = 14, wiggle = 0, x, y, ground }) => {
    clock += dt;
    own.at = [x, y];
    own.face = clamp(own.face + Math.sign(way - own.face) * dt * 11, -1, 1);
    let want = POSES[pose];
    if (speed > 0.2) {
      beat = (beat + (dt * speed * 0.55) / stretch(speed)) % 1;
      want = stride(beat, speed);
      rate = 26;
    }
    shape = between(shape, want, 1 - Math.exp(-rate * dt));
    const breath = Math.sin(clock * (pose === 'sleep' ? 1.7 : 2.6)) * 0.012;
    own.shape = {
      ...shape,
      arch: shape.arch + breath,
      hip: [shape.hip[0] + Math.sin(clock * 26) * 0.035 * wiggle, shape.hip[1] + breath * 0.5],
      paws: shape.paws.map(([px, py], i) => {
        const wash = pose === 'wash' && i === 2 ? Math.sin(clock * 9) * 0.07 : 0;
        const swipe = pose === 'bat' && i === 2 ? Math.sin(clock * 17) * 0.26 : 0;
        // Each paw finds the letter that is under it.
        const under = py < 0.3 && ground ? clamp(ground(px * Math.sign(own.face)), -0.45, 0.45) : 0;
        return [px + swipe * 0.6, py + under + wash + swipe];
      }),
    };
    if (ground && !/sleep|loaf/.test(pose)) {
      const [a, b] = [own.shape.paws[0][1], own.shape.paws[3][1]].map((v) => clamp(v, -0.3, 0.1));
      own.shape.hip[1] += a * 0.5;
      own.shape.chest = [shape.chest[0], shape.chest[1] + b * 0.5];
    }

    // Eyes.
    blink -= dt;
    if (blink < 0) blink = 1.5 + Math.random() * 4;
    const [hx, hy] = shape.head;
    const turned = see ? [(see[0] * Math.sign(own.face) - hx), see[1] - hy] : [3, 0];
    look.yaw = ease(look.yaw, clamp(Math.atan2(turned[0], 2.6) * 1.15, -1.15, 1.15), 9, dt);
    look.pitch = ease(look.pitch, clamp(Math.atan2(turned[1], 2.6 + Math.abs(turned[0]) * 0.4), -0.7, 0.75), 9, dt);
    look.eye = ease(look.eye, blink < 0.11 ? 0 : eye, blink < 0.11 ? 60 : 22, dt);
    look.pupil = ease(look.pupil, pupil, 12, dt);

    // The tail is on the page and not on the cat, so it is late for everything the cat does.
    const lazy = pose === 'sleep' ? 0 : Math.sin(clock * 1.9) + 0.5 * Math.sin(clock * 3.1);
    const goal = tailAt(own.shape, wiggle ? Math.sin(clock * 11) * 1.6 : lazy).map((p) => own.place(p, x, y));
    tail ??= goal;
    tail = tail.map((p, i) => {
      const k = 1 - Math.exp(-dt * (i ? 46 / (1 + i * 0.42) : 1e3));
      return [p[0] + (goal[i][0] - p[0]) * k, p[1] + (goal[i][1] - p[1]) * k];
    });
    for (let i = 1; i < JOINTS; i += 1) {
      const [[ax, ay], [bx, by]] = [tail[i - 1], tail[i]];
      const far = Math.hypot(bx - ax, by - ay) || 1;
      const long = 0.125 * size;
      tail[i] = [ax + ((bx - ax) * long) / far, ay + ((by - ay) * long) / far];
    }
  };

  /** From the cat's own measure to the page's. It turns about the middle of its body. */
  own.place = ([px, py], x, y) => {
    const [c, s] = [Math.cos(own.tilt), Math.sin(own.tilt)];
    const [a, b] = [px * wide() * size, (py - 0.7) * size];
    return [x + a * c - b * s, y - 0.7 * size - (a * s + b * c)];
  };
  const wide = () => Math.sign(own.face || 1) * Math.max(0.22, Math.abs(own.face));

  /** Moves without the tail trailing behind: for a cat that comes in from somewhere else. */
  own.carry = () => {
    tail = null;
  };

  /** Draws it with its feet at (x, y) of the canvas, whose page place is (left, top). */
  own.draw = (ctx, x, y, inks) => {
    ctx.save();
    ctx.translate(x, y - 0.7 * size);
    ctx.rotate(-own.tilt);
    ctx.scale(size * wide(), -size);
    ctx.translate(0, -0.7);
    const [c, s] = [Math.cos(own.tilt), Math.sin(own.tilt)];
    const line = tail.map(([px, py]) => {
      const [dx, dy] = [(px - own.at[0]) / size, -(py - own.at[1]) / size - 0.7];
      return [(dx * c + dy * s) / wide(), dy * c - dx * s + 0.7];
    });
    ctx.lineJoin = 'round';
    const { paper } = inks;
    drawCat(ctx, own.shape, line, look, { ink: paper, paper, seal: paper, halo: 3 / size });
    drawCat(ctx, own.shape, line, look, inks);
    ctx.restore();
  };
  return own;
}
