import { box, clamp, lerp, move, ring } from '../geometry.js';

/**
 * Three sashes, three names, and the circuit that ties three qubits into one
 * shared state: a Hadamard, then two controlled-NOTs. After it the sashes run
 * on as an ordinary plait, which has the same habit as that state: draw one
 * strand out and the other two come apart, as they do here at the end.
 */
const NAMES = ['Gyanateet Dutta', 'Sid Iliyasu', 'Dat Chi Le'];
const TONES = [1, 0.67, 0.1];
const HALF = 31;
const PERIOD = 372;
const SWING = 98;
const lane = (k) => 200 + (k - 1) * 123;
/** Where each sash joins the plait, at its first turn, and how long it takes to get there. */
const JOIN = [0.5, 1 / 6, 1 / 3].map((share) => 364 + share * PERIOD);
const LEAD = [228, 124, 184];

const MOON = ring([497, 200], 172, 0, 2 * Math.PI, 90);

/** A cosine with broad shoulders, so that the inside of a turn does not pinch. */
const wave = (a) => (Math.cos(a) - 0.05 * Math.cos(3 * a)) / 0.95;

/** Where the two strands that are left come to lie, once the third is out. */
const APART = [{ y: lane(0), from: 310, over: 60 }, { y: 200 + SWING, from: JOIN[1], over: 50 }];
const TIED = 372;

function plaited(x, k) {
  const edge = 200 + (k < 2 ? SWING : -SWING);
  const past = x - JOIN[k];
  if (past >= 0) return lerp(200, edge, wave((2 * Math.PI * past) / PERIOD));
  return lerp(edge, lane(k), (1 - wave(Math.PI * clamp(-past / LEAD[k]))) / 2);
}

const height = (x, k, apart) => {
  if (!apart || k > 1) return plaited(x, k);
  const { y, from, over } = APART[k];
  return lerp(plaited(x, k), y, apart * move(x, from, over));
};

/** The point beside sash `k` at `x`, `u` out from its middle. */
function beside(x, k, u, apart) {
  const slope = height(x + 0.5, k, apart) - height(x - 0.5, k, apart);
  const long = Math.hypot(1, slope);
  return [x - (slope / long) * u, height(x, k, apart) + u / long];
}

/** Runs the pen beside sash `k` from `a` to `b`, in curves that carry on through every join. */
function run(pen, k, u, a, b, apart) {
  const steps = Math.ceil(Math.abs(b - a) / 24);
  const h = (b - a) / steps;
  for (let n = 0; n < steps; n += 1) {
    const ends = [a + n * h, a + (n + 1) * h].map((x, far) => {
      const [p, q, r] = [x, x - 0.5, x + 0.5].map((at) => beside(at, k, u, apart));
      const reach = (far ? -h : h) / 3;
      return [[p[0] + (r[0] - q[0]) * reach, p[1] + (r[1] - q[1]) * reach], p];
    });
    pen.bezierCurveTo(...ends[0][0], ...ends[1][0], ...ends[1][1]);
  }
}

/**
 * The sashes in the order they are laid down. In a plait a strand goes over on
 * its way out to the edge and under on its way back, so each is cut at every
 * quarter turn. The unders go down first, then the overs from right to left,
 * because each over tucks under the one before it.
 */
const PLAIT = NAMES.flatMap((_, k) => Array.from({ length: 5 }, (_, n) => {
  const from = JOIN[k] + ((n - 2) * PERIOD) / 4;
  return { k, from: n ? from : -30, to: from + PERIOD / 4, over: n % 2 };
})).filter(({ from }) => from < 650).sort((a, b) => a.over - b.over || b.from - a.from);

export default {
  id: 'three-names',
  seconds: 17,
  still: 10.7,
  beats: [
    { at: 0, say: 'Three wires, one for each of us.' },
    { at: 2.4, say: 'A Hadamard puts the first qubit halfway between 0 and 1.' },
    { at: 3.8, say: 'Two controlled-NOTs hand that on, to the second and then the third.' },
    { at: 6.4, say: 'Now the three share one state, and none has a state of its own.' },
    { at: 11, say: 'Take any strand out of the plait, and the other two come apart.' },
  ],

  draw(s, t) {
    const on = move(t, 0.1, 0.8) * (1 - move(t, 16, 0.9));
    const end = lerp(-20, 290, move(t, 0.5, 1.9)) + 62 * move(t, 3, 2.2) + 340 * move(t, 6.4, 4);

    // The third strand is drawn out to the right, and the others fall away from each other.
    const cut = lerp(TIED, 690, move(t, 11.2, 1.6));
    const parted = move(t, 11.9, 2.4);

    const lay = ({ k, from: a, to }, dark) => {
      const apart = dark && parted;
      // A hair of overlap, so that no seam shows where two pieces meet.
      const from = a - 1.5;
      const last = Math.min(to + 1.5, dark ? end : 680);
      if (last <= from) return;
      const beam = (us, style) => s.shape((pen) => {
        for (const u of us) {
          pen.moveTo(...beside(from, k, u, apart));
          run(pen, k, u, from, last, apart);
        }
      }, { cap: 'butt', ...style });
      beam([-HALF - 2, HALF + 2], { stroke: 'paper', w: 6 });
      s.shape((pen) => {
        pen.moveTo(...beside(from, k, -HALF, apart));
        run(pen, k, -HALF, from, last, apart);
        pen.lineTo(...beside(last, k, HALF, apart));
        run(pen, k, HALF, last, from, apart);
        pen.closePath();
      }, { fill: s.tint(TONES[k] * dark) });
      beam([-HALF, HALF], { stroke: s.mix('faint', 'ink', dark), w: 2.4 });
      if (dark) beam([7 - HALF, HALF - 7], { stroke: s.mix('paper', k < 2 ? 'paper' : 'ink', dark), w: 1.5 });
    };
    s.line(MOON, { close: true, stroke: 'faint', w: 1.2 });
    s.wash(MOON, [[0, 28], s.tint(0.5)], [[0, 372], s.tint(0.02)], { alpha: move(t, 6.4, 4) * on });
    // Pencil first; a piece that is altogether inked has no need of it. It stays
    // where the plait was when the strands leave.
    for (const piece of PLAIT) if (on < 1 || t > 11.2 || end < piece.to + 1.5) lay(piece, 0);
    if (on > 0) {
      for (const piece of PLAIT) {
        if (piece.k < 2 || t < 11.2) lay(piece, on);
        else {
          if (piece.from < TIED) lay({ ...piece, to: Math.min(piece.to, TIED) }, on);
          if (piece.to > cut) lay({ ...piece, from: Math.max(piece.from, cut) }, on);
        }
      }
    }
    NAMES.forEach((name, k) => {
      s.text(name, 22, lane(k) + 10, { size: 29, face: 'serif', italic: true, fill: k < 2 ? 'paper' : 'ink', alpha: move(t, 1.2 + 0.25 * k, 0.8) * on });
    });

    // The circuit is the tie, and the one red thing on the sheet.
    const stamp = move(t, 2.6, 0.5) * on;
    if (stamp > 0) {
      s.group({ at: [264, lane(0)], scale: 1.35 - 0.35 * stamp, alpha: stamp }, () => {
        s.fill(box(-17, -17, 34, 34), 'paper');
        s.line(box(-17, -17, 34, 34), { close: true, stroke: 'seal', w: 3 });
        s.text('H', -0.5, 9, { size: 27, face: 'serif', italic: true, anchor: 'middle', fill: 'seal', always: true });
      });
    }
    [0, 1].forEach((k) => {
      const [x, y] = [303 + 33 * k, height(303 + 33 * k, k, 0)];
      const foot = height(x, k + 1, 0);
      const down = move(t, 3.9 + 1.2 * k, 0.8);
      const caught = 14 * move(t, 4.6 + 1.2 * k, 0.4);
      if (down <= 0) return;
      s.dot([x, y], 11.5 * clamp(down * 4), 'paper', { alpha: on });
      s.line([[x, y], [x, foot]], { p: down, stroke: 'seal', w: 3.4, alpha: on });
      s.dot([x, y], 8 * clamp(down * 4), 'seal', { alpha: on });
      s.dot([x, foot], caught * 1.26, 'paper', { alpha: on });
      s.dot([x, foot], caught, null, { stroke: 'seal', w: 3, alpha: on });
      s.lines([[[x - caught, foot], [x + caught, foot]], [[x, foot - caught], [x, foot + caught]]], { stroke: 'seal', w: 3, cap: 'butt', alpha: on });
    });
  },
};
