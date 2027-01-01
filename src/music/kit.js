/** Small tools for making instruments. Everything takes a BaseAudioContext, so that it also renders offline. */
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** The same numbers every time for the same seed. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A buffer filled by a function of (time, channel). */
export function buffer(ctx, seconds, fill, channels = 1) {
  const made = ctx.createBuffer(channels, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
  for (let c = 0; c < channels; c++) {
    const data = made.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] = fill(i / ctx.sampleRate, c);
  }
  return made;
}

/** A gain, already connected. */
export function gain(ctx, value, to) {
  const node = ctx.createGain();
  node.gain.value = value;
  if (to) node.connect(to);
  return node;
}

export function filter(ctx, type, frequency, Q, to) {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = Q;
  if (to) node.connect(to);
  return node;
}

/** Up in `attack`, down to nothing in `decay`, and nothing clicks. */
export function strike(param, time, peak, attack, decay) {
  param.setValueAtTime(0, time);
  param.linearRampToValueAtTime(peak, time + attack);
  param.setTargetAtTime(0, time + attack, decay / 4);
}

/** A room, out of noise that dies away. */
export function room(ctx, seconds, random, to, bright = 1) {
  const node = ctx.createConvolver();
  node.buffer = buffer(ctx, seconds, (t) => (random() * 2 - 1) * (1 - t / seconds) ** 2 * Math.exp((-4 * t) / seconds) * bright, 2);
  if (to) node.connect(to);
  return node;
}
