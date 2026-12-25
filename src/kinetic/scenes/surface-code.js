import { CHECKS, D, decode, syndrome } from '../../lib/surface.js';
import { clamp, curve, lerp, move } from '../geometry.js';

/**
 * A distance-5 surface code as a patched cloth. The knots are its twenty-five
 * data qubits. The paper tiles and half-moons are the checks that notice a
 * flipped qubit; the ink ones are the code's own patches, the sets of flips
 * that change nothing. The answer comes from `src/lib/surface.js`, which holds
 * the same code turned on its side, so a row here is a column there.
 */
const knot = (row, column) => column * D + row;
const SLIPS = [knot(1, 4), knot(3, 3), knot(3, 4)];

// Where the reader stands: turned a little, looking down, close enough for the
// near edge to be larger than the far one.
const TURN = 0.42;
const TILT = 0.6;
const AWAY = 9;
const SCALE = 838;

/** The cloth, `u` columns along and `v` rows down, lifted by two slow swells. */
const swell = (u, v, t) => 0.2 * Math.sin(1.25 * u - 0.7 * v + (Math.PI * t) / 4) + 0.12 * Math.sin(0.6 * u + 1.5 * v - (Math.PI * t) / 4);

export default {
  id: 'surface-code',
  seconds: 16,
  still: 11.6,
  beats: [
    { at: 0, say: 'A quantum memory, drawn as a cloth: twenty-five knots hold one bit between them.' },
    { at: 2, say: 'Three knots slip. Nobody may look at a knot, but the paper tiles around it notice.' },
    { at: 4.6, say: 'Four of them ring, and that is all the decoder is allowed to see.' },
    { at: 6.4, say: 'It picks three knots that would explain the ringing. Two are not the ones that slipped.' },
    { at: 9.2, say: 'What the two leave between them is the four corners of one patch, and a whole patch changes nothing.' },
    { at: 12.6, say: 'The tiles fall quiet, and the bit is as it was.' },
  ],

  setup: () => {
    const lit = syndrome(new Set(SLIPS));
    const mends = [...decode(lit)];
    return { lit: lit.map((i) => CHECKS[i].at), mends };
  },

  draw(s, t, { lit, mends }) {
    const on = move(t, 0.2, 1.4) * (1 - move(t, 15, 0.9));
    const put = (u, v) => {
      const [x, y, z] = [u - 2, v - 2, swell(u, v, t)];
      const [a, b] = [x * Math.cos(TURN) - y * Math.sin(TURN), x * Math.sin(TURN) + y * Math.cos(TURN)];
      const size = SCALE / (AWAY - b * Math.cos(TILT) - z * Math.sin(TILT));
      return [335 + a * size, 147 + (b * Math.sin(TILT) - z * Math.cos(TILT)) * size, size / 96];
    };

    /** The outline of a tile, or of a half-moon hung on an edge, drawn in by `inset`. */
    const outline = (r, c, inset = 0, chord = inset) => {
      const [u, v] = [c + 0.5, r + 0.5];
      const half = 0.5 - inset;
      if (r >= 0 && r < 4 && c >= 0 && c < 4) {
        const corners = [[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]];
        return corners.flatMap((a, k) => curve((p) => put(lerp(a[0], corners[(k + 1) % 4][0], p), lerp(a[1], corners[(k + 1) % 4][1], p)), 0, 5 / 6, 5));
      }
      const out = r < 0 || c < 0 ? -1 : 1;
      const from = Math.asin(chord / half);
      return curve((a) => {
        const [along, away] = [half * Math.cos(a), (out < 0 ? 0 : 4) + out * half * Math.sin(a)];
        return c < 0 || c > 3 ? put(away, v + along) : put(u + along, away);
      }, from, Math.PI - from, 14);
    };
    const here = (r, c) => clamp(on * 1.8 - (r + c + 2) / 12.5);
    const size = (r, c) => put(c + 0.5, r + 0.5)[2];
    const patch = move(t, 9.6, 0.9);
    const quiet = 1 - move(t, 12.6, 0.8);

    for (let r = -1; r < D; r += 1) {
      for (let c = -1; c < D; c += 1) {
        const edge = [r < 0 || r > 3, c < 0 || c > 3];
        if (edge[0] && edge[1]) continue;
        const check = (r + c) % 2 === 0;
        if ((edge[0] && check) || (edge[1] && !check)) continue;
        const shape = outline(r, c);
        const dark = here(r, c);
        if (!check) {
          // Lighter on the crests, like a sheen.
          const tone = (u, v) => s.tint(dark * clamp(0.84 - 0.55 * swell(u, v, t)));
          s.wash(shape, [put(c, r), tone(c, r)], [put(c + 1, r + 1), tone(c + 1, r + 1)]);
          if (r === 2 && c === 3 && patch > 0) s.fill(outline(r, c, 0.5 * (1 - patch)), 'seal', { alpha: on });
          s.line(outline(r, c, 0.1), { close: true, stroke: 'paper', w: 1.7 * size(r, c), dash: [6.5 * size(r, c), 5 * size(r, c)], cap: 'butt', alpha: dark });
        }
        s.line(shape, { close: true, stroke: s.mix('faint', 'ink', dark), w: 2 * size(r, c) });
      }
    }

    // The checks that ring, from the middle outwards.
    lit.forEach(([c, r], n) => {
      [0.38, 0.25, 0.12].forEach((inset, k) => {
        s.line(outline(r, c, inset, 0), { close: c > 0 && c < 4, w: 3 * size(r, c), alpha: move(t, 3 + n * 0.3 + k * 0.22, 0.4) * quiet });
      });
    });

    // The knots: a slip fills one in, a mend puts a ring around it.
    const hidden = move(t, 4.8, 0.7) * (1 - move(t, 8.4, 0.6));
    for (let q = 0; q < D * D; q += 1) {
      const [row, column] = [q % D, Math.floor(q / D)];
      const at = put(column, row);
      const slip = SLIPS.includes(q) ? move(t, 2 + SLIPS.indexOf(q) * 0.3, 0.4) * quiet : 0;
      const mend = mends.includes(q) ? move(t, 6.4 + mends.indexOf(q) * 0.45, 0.5) * quiet : 0;
      s.dot(at, at[2] * Math.max(13 * slip, 16 * mend), 'paper');
      s.dot(at, 11.4 * at[2] * mend, null, { stroke: 'ink', w: 4.4 * at[2] });
      s.dot(at, 5.6 * at[2], 'paper', { stroke: s.mix('faint', 'ink', on), w: 2 * at[2] });
      s.dot(at, 7.4 * at[2] * slip, s.mix('ink', 'faint', hidden));
    }
  },
};
