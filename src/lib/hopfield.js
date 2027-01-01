/**
 * A Hopfield network of the modern kind (Ramsauer et al., 2020). It holds pictures as
 * rows of numbers. Given a state, it compares it with every one of them, takes a soft
 * maximum, and moves towards that mix, which is the sum a Transformer's attention does.
 * Every step lowers an energy, so it always comes to rest somewhere.
 */

/** Cells across and down the sheet, each with a red, a green and a blue. */
export const W = 24;
export const H = 32;
export const SIZE = W * H * 3;

/** How sharply it prefers the nearest. At half of this it often stops between pictures. */
const SHARP = 30;

/** How far step `n` goes towards the mix: a little at first, so that it can be seen making up its mind. */
const pace = (n) => 0.006 * (0.08 / 0.006) ** Math.min(1, n / 90);

const dot = (a, b) => {
  let sum = 0;
  for (let i = 0; i < SIZE; i += 1) sum += a[i] * b[i];
  return sum;
};

const unit = (v) => {
  const length = Math.sqrt(dot(v, v)) || 1;
  return v.map((x) => x / length);
};

/** Takes in pictures as cells from 0 to 1. What they have in common, their average colour, is left out of all of them. */
export function hold(pictures) {
  const mean = [0, 0, 0];
  for (const v of pictures) v.forEach((x, i) => (mean[i % 3] += x / (W * H * pictures.length)));
  const store = pictures.map((v) => unit(v.map((x, i) => x - mean[i % 3])));

  const compare = (state) => {
    const score = store.map((v) => SHARP * dot(v, state));
    const top = Math.max(...score);
    const raised = score.map((s) => Math.exp(s - top));
    return { top, raised, sum: raised.reduce((a, b) => a + b) };
  };

  return {
    /** The state for a wiped sheet: a colour for each cell, or nothing where it is bare. */
    see(sheet) {
      const state = new Float32Array(SIZE);
      sheet.forEach((colour, k) => colour?.forEach((x, c) => (state[3 * k + c] = x - mean[c])));
      return unit(state);
    },
    /** Step `n` downhill, in place. Returns each picture's share of what it moved towards. */
    step(state, n) {
      const { raised, sum } = compare(state);
      const share = raised.map((r) => r / sum);
      const far = pace(n);
      for (let i = 0; i < SIZE; i += 1) {
        let to = 0;
        for (let k = 0; k < share.length; k += 1) if (share[k] > 1e-4) to += share[k] * store[k][i];
        state[i] += far * (to - state[i]);
      }
      return share;
    },
    energy(state) {
      const { top, sum } = compare(state);
      return dot(state, state) / 2 - (top + Math.log(sum)) / SHARP;
    },
  };
}

/** The cells of one picture, out of the pixels of a larger one. `box` is how many pixels a cell is on a side. */
export function cells({ data, width }, left, top, box) {
  const v = new Float32Array(SIZE);
  for (let k = 0; k < W * H; k += 1) {
    const x = left + (k % W) * box;
    const y = top + Math.floor(k / W) * box;
    for (let j = 0; j < box * box; j += 1) {
      const at = 4 * ((y + Math.floor(j / box)) * width + x + (j % box));
      for (let c = 0; c < 3; c += 1) v[3 * k + c] += data[at + c] / (255 * box * box);
    }
  }
  return v;
}

/** Lays an ink on the cells within two of (x, y), which are shares of the sheet. */
export function dab(sheet, x, y, colour) {
  const [cx, cy] = [x * W, y * H];
  for (let r = Math.max(0, Math.floor(cy - 2)); r < Math.min(H, cy + 2); r += 1) {
    for (let c = Math.max(0, Math.floor(cx - 2)); c < Math.min(W, cx + 2); c += 1) {
      if ((c + 0.5 - cx) ** 2 + (r + 0.5 - cy) ** 2 < 4) sheet[r * W + c] = colour;
    }
  }
}

export function wipe(sheet, [x, y], [u, v], colour) {
  const n = Math.ceil(Math.hypot(x - u, y - v) * 40) + 1;
  for (let k = 0; k <= n; k += 1) dab(sheet, x + ((u - x) * k) / n, y + ((v - y) * k) / n, colour);
}

export const bare = () => new Array(W * H).fill(null);
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
