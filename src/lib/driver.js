/**
 * A car that learns to drive for whatever it is paid for. Ten numbers turn what it can
 * sense into steering and throttle. Forty-eight cars set off, the eight best paid so far
 * are the pattern for the next forty-eight, and so on for eighteen rounds (the
 * cross-entropy method). Nothing about how it ends up driving is written in.
 */
import { stage } from './stage';

const TAU = Math.PI * 2;
const POINTS = 400;
/** The middle of the road, and which way it heads at each point. */
const ROAD = Array.from({ length: POINTS }, (_, i) => {
  const a = (i / POINTS) * TAU;
  const r = 1 + 0.28 * Math.cos(3 * a) + 0.12 * Math.sin(2 * a);
  return [1.5 * r * Math.cos(a), r * Math.sin(a)];
});
const AHEAD = ROAD.map(([x, y], i) => {
  const [u, v] = ROAD[(i + 1) % POINTS];
  return Math.atan2(v - y, u - x);
});
const HALF = 0.2;
const DT = 1 / 20;
const FASTEST = 1.2;
const STEPS = 400;
const CARS = 48;
const BEST = 8;
export const ROUNDS = 18;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** One drive of twenty seconds with the ten numbers `w`, and what it earned. */
export function drive(w, pay) {
  let i = 0;
  let [x, y] = ROAD[0];
  let h = AHEAD[0];
  let v = 0;
  const sum = { score: 0, along: 0, off: 0, turned: 0, speed: 0 };
  const path = [[x, y, h]];
  for (let s = 0; s < STEPS; s += 1) {
    let least = Infinity;
    let near = i;
    for (let d = -12; d <= 12; d += 1) {
      const j = (i + d + POINTS) % POINTS;
      const gap = (ROAD[j][0] - x) ** 2 + (ROAD[j][1] - y) ** 2;
      if (gap < least) [least, near] = [gap, j];
    }
    const went = ((near - i + POINTS * 1.5) % POINTS) - POINTS / 2;
    i = near;
    const aside = (x - ROAD[i][0]) * -Math.sin(AHEAD[i]) + (y - ROAD[i][1]) * Math.cos(AHEAD[i]);
    const on = Math.abs(aside) < HALF;
    const askew = wrap(AHEAD[i] - h);
    const bend = wrap(AHEAD[(i + 14) % POINTS] - AHEAD[i]);
    sum.score += pay.fast * (v / FASTEST) + pay.mid * Math.max(0, 1 - Math.abs(aside) / HALF) + pay.road * on + pay.lap * went * 0.6;
    sum.along += went;
    sum.off += !on;
    const steer = Math.tanh(w[0] + w[1] * aside * 4 + w[2] * askew + w[3] * bend + w[4] * v);
    const gas = Math.tanh(w[5] + w[6] * Math.abs(aside * 4) + w[7] * Math.abs(askew) + w[8] * Math.abs(bend) + w[9] * v);
    v = Math.max(0, Math.min(FASTEST, v + gas * 1.5 * DT));
    const turn = steer * 9 * DT * Math.min(1, v * 4);
    h += turn;
    x += v * Math.cos(h) * DT;
    y += v * Math.sin(h) * DT;
    sum.turned += turn;
    sum.speed += v;
    path.push([x, y, h]);
  }
  return {
    score: sum.score,
    /** Of full pay at every step, where there is such a thing. It sets off from rest, so speed never quite gets it. */
    share: pay.lap ? null : sum.score / ((pay.fast + pay.mid + pay.road) * STEPS),
    laps: sum.along / POINTS,
    off: sum.off / STEPS,
    circles: sum.turned / TAU,
    speed: sum.speed / STEPS / FASTEST,
    path,
  };
}

/** The same numbers for the same seed, so that the first drive is the same on every visit. */
const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function school(pay, seed) {
  const next = dice(seed);
  const bell = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(TAU * next());
  /** The best paid of every round. Without the earlier ones, a class that mostly parks forgets its one good driver. */
  let top = [];
  let mean = Array(10).fill(0);
  let wide = Array(10).fill(1.5);
  const own = {
    round: 0,
    best: null,
    /** Another round. Returns its cars, the best paid first. */
    go() {
      const cars = Array.from({ length: CARS }, () => {
        const w = mean.map((m, i) => m + wide[i] * bell());
        return { w, ...drive(w, pay) };
      }).sort((a, b) => b.score - a.score);
      top = [...top, ...cars].sort((a, b) => b.score - a.score).slice(0, BEST);
      mean = mean.map((_, i) => top.reduce((sum, { w }) => sum + w[i], 0) / BEST);
      wide = wide.map((_, i) => Math.sqrt(top.reduce((sum, { w }) => sum + (w[i] - mean[i]) ** 2, 0) / BEST) + 0.05);
      [own.best] = top;
      own.round += 1;
      return cars;
    },
  };
  return own;
}

/** What it did, read off the drive. */
export function verdict(pay, { share, laps, off, circles, speed, path }) {
  if (!Object.values(pay).some(Boolean)) return 'It’s paid for nothing, so anything it does is as good as anything else.';
  const earned = share === null ? '' : `It earned ${share > 0.995 ? 'full pay' : `${Math.round(100 * share)}% of full pay`}. `;
  if (speed < 0.05) {
    const [[x0, y0], [x1, y1]] = [path[0], path.at(-1)];
    return `${earned}${Math.hypot(x1 - x0, y1 - y0) < 0.05 ? 'It never left the start line.' : 'It rolled a little way and parked.'}`;
  }
  if (Math.abs(circles) > 6 && Math.abs(laps) < 0.5) return `${earned}It drove in ${Math.round(Math.abs(circles))} tight circles and went nowhere.`;
  const astray = [laps < -0.5 && 'the wrong way round', off > 0.25 && `with ${Math.round(100 * off)}% of the drive off the road`].filter(Boolean);
  const good = !astray.length && laps > 2;
  return `${earned}${[`${Math.abs(laps).toFixed(1)} laps`, ...astray].join(', ')}.${good ? ' That’s a driver.' : ''}`;
}

/** Seconds a round stands on the page, and the finished drive before it sets off again. */
const ROUND = 0.2;
const REST = 1.2;
/** A little faster than life. */
const HURRY = 1.4;

export function driver(canvas, report, pay) {
  let going = false;
  let mayMove = true;
  let raf = 0;
  let last = 0;
  let lessons = null;
  let cars = [];
  let run = { path: [[...ROAD[0], AHEAD[0]]] };
  let clock = 0;
  let wait = 0;
  let tries = 0;
  let task = 0;
  let hurried = false;
  let view = null;

  function draw() {
    if (!view) return;
    const { ctx } = view;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const k = Math.min(w / 4, h / 2.92);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2 - 0.237 * k, h / 2 - 0.07 * k);
    ctx.scale(k, -k);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = view.ink();
    const line = (points, width, alpha) => {
      ctx.beginPath();
      points.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
    };
    line(ROAD, 2 * HALF, 0.1);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = 1 / k;
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([0.04, 0.05]);
    ctx.stroke();
    ctx.setLineDash([]);
    const [[x0, y0], a0] = [ROAD[0], AHEAD[0]];
    const across = (side) => [x0 - side * HALF * Math.sin(a0), y0 + side * HALF * Math.cos(a0)];
    line([across(1), across(-1)], 2 / k, 1);
    ctx.stroke();
    const car = ([x, y, a], colour) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = colour;
      ctx.fillRect(-0.085, -0.045, 0.17, 0.09);
      ctx.fillStyle = view.colour('washi-lift');
      ctx.fillRect(0.02, -0.03, 0.03, 0.06);
      ctx.restore();
    };
    // Each car stands where its drive ended, so that one which has parked is there to be seen.
    cars.forEach(({ path }, n) => {
      line(path, 0.9 / k, n < BEST ? 0.5 : 0.13);
      ctx.stroke();
      car(path.at(-1), view.ink());
    });
    if (run) {
      const at = Math.min(Math.floor(clock / DT), run.path.length - 1);
      line(run.path.slice(0, at + 1), 2.2 / k, 1);
      ctx.stroke();
      car(run.path[at], view.colour('seal'));
    }
    ctx.restore();
  }

  const finish = () => {
    hurried = false;
    run = lessons.best;
    lessons = null;
    cars = [];
    clock = mayMove ? 0 : STEPS * DT;
    report(verdict(pay, run));
    draw();
  };

  /** The rest of the rounds with none of them shown, one to a task, so that the page goes on answering. */
  const hurry = () => {
    hurried = true;
    clearTimeout(task);
    if (lessons.round === ROUNDS) finish();
    else {
      lessons.go();
      task = setTimeout(hurry);
    }
  };

  const train = () => {
    clearTimeout(task);
    hurried = false;
    tries += 1;
    lessons = school(pay, 7 * tries + 1);
    run = null;
    wait = 0;
    report(null, 1);
    if (!going) hurry();
    draw();
  };

  function tick(time) {
    raf = requestAnimationFrame(tick);
    const dt = last ? Math.min(0.05, (time - last) / 1000) : 0;
    last = time;
    if (hurried) return;
    if (lessons) {
      wait -= dt;
      if (wait > 0) return;
      wait = ROUND;
      if (lessons.round === ROUNDS) finish();
      else {
        cars = lessons.go();
        report(null, lessons.round);
      }
    } else {
      clock += dt * HURRY;
      if (clock > STEPS * DT + REST) clock = 0;
    }
    draw();
  }

  view = stage(canvas, draw);
  // It learns a screen ahead, so that it has an answer when the reader comes to it.
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    if (tries) return;
    tries = 1;
    lessons = school(pay, 7 * tries + 1);
    hurry();
  }, { rootMargin: '100%', scrollMargin: '100%' });
  near.observe(canvas);

  return {
    run(on, may) {
      cancelAnimationFrame(raf);
      going = on;
      mayMove = may;
      last = 0;
      if (on) raf = requestAnimationFrame(tick);
      else if (lessons) hurry();
      else if (!may) {
        clock = STEPS * DT;
        draw();
      }
    },
    pay(next) {
      pay = next;
      train();
    },
    again() {
      train();
    },
    destroy() {
      cancelAnimationFrame(raf);
      clearTimeout(task);
      near.disconnect();
      view.destroy();
    },
  };
}
