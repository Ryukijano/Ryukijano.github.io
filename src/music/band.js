/**
 * Five players and one desk: a dry kit, a thick bass, a sequencer, a polyphonic synth and a lead that would rather be a guitar. They
 * share a phaser, an echo, a room and a tape, and the kick has a way out of its own.
 */
import { buffer, filter, gain, hz, room } from './kit.js';

const { sin, cos, exp, tanh, floor, abs, log2, max, min, atan2 } = Math;
const TURN = 2 * Math.PI;

/** A saw with its top rolled off by `a`: the closed form of a sin x + a² sin 2x / 2 + ..., so there is nothing to alias. */
const saw = (x, a) => atan2(a * sin(x), 1 - a * cos(x));
/** A knob glides to a value and, a little later, on to another. Nothing clicks. */
const steer = (param, time, value, fast, later, then, slow) => {
  param.setTargetAtTime(value, time, fast);
  if (later) param.setTargetAtTime(then, time + later, slow);
};

export default function band(ctx, out, random, sixteenth) {
  const rate = ctx.sampleRate;
  /** The tape and the valves make the players later than the kit, so they start this much sooner. */
  const EARLY = 0.009;
  const noise = () => random() * 2 - 1;

  // The tools.
  const unit = (kind, to, values) => {
    const node = ctx[`create${kind}`]();
    for (const name in values) node[name].value = values[name];
    if (to) node.connect(to);
    return node;
  };
  const send = (from, to, amount) => from.connect(gain(ctx, amount, to));
  const pan = (side, to) => unit('StereoPanner', to, { pan: side });
  const delay = (seconds, to) => unit('Delay', to, { delayTime: seconds });
  /** A valve: it bends, a little to one side. Only where much goes in is it worth the finer, slower sums. */
  const valve = (drive, level, to, lean = 0.15, oversample = 'none') => {
    const node = unit('WaveShaper', to);
    node.curve = Float32Array.from({ length: 2049 }, (_, i) => level * (tanh(drive * (i / 1024 - 1) + lean) - tanh(lean)));
    node.oversample = oversample;
    return node;
  };
  const wave = (type, frequency, detune, to) => {
    const node = unit('Oscillator', to, { frequency, detune });
    node.type = type;
    node.start();
    return node;
  };

  // The master. The band is pushed into a valve, the kit goes past it through one of its own, and they meet at the door,
  // where a third one rounds off what the two add up to.
  const door = gain(ctx, 0.8, valve(2, 0.84, out, 0));
  const shine = filter(ctx, 'peaking', 3000, 0.7, filter(ctx, 'highpass', 34, 0, valve(3, 0.8, door, 0, '2x')));
  shine.gain.value = 6;
  const push = gain(ctx, 0.3, shine);
  const sum = unit('DynamicsCompressor', push, { threshold: -20, ratio: 2.5, attack: 0.02, release: 0.18 });
  const tape = delay(0.006, sum);
  wave('sine', 0.43, 0, gain(ctx, 0.0004, tape.delayTime));
  const hall = filter(ctx, 'highpass', 180, 0, room(ctx, 1.1, random, tape));
  const stage = gain(ctx, 1, tape);
  send(stage, hall, 0.24);
  // The chords and the bass lean against the kick, the other two hardly.
  const lean = gain(ctx, 1, stage);

  // The phaser: six allpasses and one slow hand. The left ear hears four of them, the right ear all six.
  const passes = [];
  const phaser = (to) => {
    const way = gain(ctx, 0.75, to);
    let turned = way;
    for (let n = 1; n < 7; n++) {
      const pass = filter(ctx, 'allpass', 150 * 1.6 ** n, 0.6);
      pass.detune.automationRate = 'k-rate'; // slow enough, and a good deal cheaper
      turned.connect(pass);
      turned = pass;
      if (n === 4 || n > 5) send(pass, pan((n - 5) * 0.8, to), 0.7);
      passes.push(pass.detune);
    }
    return way;
  };
  const swirl = phaser(lean);
  const sway = gain(ctx, 1500);
  wave('sine', 0.055, 0, sway);
  for (const knob of passes) sway.connect(knob);

  // A dotted eighth to one side and then to the other, darker every time.
  const right = delay(3 * sixteenth, pan(0.7, stage));
  const left = delay(3 * sixteenth, pan(-0.7, stage));
  const echo = filter(ctx, 'bandpass', 1100, -3, left);
  left.connect(right);
  send(right, echo, 0.45);
  const throwing = gain(ctx, 0.3, echo);

  /** One voice of an old synthesiser: oscillators that never stop, a valve, two filters in a row and an amplifier. Notes only move its knobs. */
  const synth = (to, Q, waves, calm = 'k-rate') => {
    const amp = gain(ctx, 0, to);
    const cut = [filter(ctx, 'lowpass', 300, Q, amp)];
    cut.push(filter(ctx, 'lowpass', 300, 0, cut[0]));
    for (const { frequency } of cut) frequency.automationRate = calm;
    const hot = valve(1.5, 0.7, cut[1]);
    const all = waves.map(([type, detune, loud]) => wave(type, 220, detune, gain(ctx, loud, hot)));
    return {
      all,
      note(time, note, loud, long, bright, dark, fall, attack = 0.002, fade = 0.02, glide = 0.001) {
        for (const { frequency } of all) steer(frequency, time, hz(note + 0.03 * noise()), glide);
        for (const { frequency } of cut) steer(frequency, time, bright, attack, attack * 3, dark, fall);
        steer(amp.gain, time, loud, attack, long, 0, fade);
      },
    };
  };
  const row = gain(ctx, 0.6, stage);
  send(row, swirl, 0.5);
  row.connect(throwing);
  const first = synth(row, 5, [['sawtooth', 0, 0.55], ['square', -1200, 0.06]], 'a-rate');
  // The visitor's own voice: the same sound, most of it in the echo.
  const own = gain(ctx, 0.2, stage);
  send(own, echo, 3);
  const hand = synth(own, 5, [['sawtooth', 4, 0.6]]);

  // The workshop.
  /** A sound of our own, filled channel by channel and brought to full scale. */
  const bake = (seconds, channels, fill) => {
    const made = ctx.createBuffer(channels, floor(seconds * rate), rate);
    for (let c = 0; c < channels; c++) {
      const x = made.getChannelData(c);
      fill(x, c);
      const peak = x.reduce((a, b) => max(a, abs(b)), 0);
      for (let i = 0; i < x.length; i++) x[i] *= min(1, (x.length - i) / 400) / peak;
    }
    return made;
  };
  /** Adds things that ring when they are struck: [frequency, loudness, how fast it dies away]. */
  const ring = (x, list) => {
    for (const [f, loud, die] of list) {
      const r = exp(-die / rate);
      const k = 2 * r * cos((TURN * f) / rate);
      let [a, b] = [0, loud * r * sin((TURN * f) / rate)];
      for (let i = 0; i < x.length; i++) {
        x[i] += a;
        [a, b] = [b, k * b - r * r * a];
      }
    }
  };
  /** Noise that dies away, brighter than white or, below nought, darker. */
  const hiss = (x, shape, thin = 0.75) => {
    for (let i = 0, was = 0; i < x.length; i++) {
      const now = noise();
      x[i] += (now - thin * was) * shape(i / rate);
      was = now;
    }
  };
  const crush = (x, hard) => x.forEach((v, i) => (x[i] = tanh(hard * v)));
  /** Plays a sound so many semitones from where it was made, and takes the hand off at the end. */
  const play = (sound, to, time, pitch, loud, long, fade = 0.03, attack = 0.001, from) => {
    const env = gain(ctx, 0, to);
    const source = unit('BufferSource', env, { playbackRate: 2 ** (pitch / 12) });
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(loud, time + attack);
    env.gain.setTargetAtTime(0, time + max(attack, long), fade / 5);
    source.buffer = sound;
    source.loop = from >= 0;
    source.start(time, from ?? 0);
    source.stop(time + max(attack, long) + fade * 1.6);
    source.onended = () => env.disconnect();
  };

  // The lead goes through an amplifier and its cabinet.
  const horn = gain(ctx, 0.27, stage);
  send(horn, swirl, 0.3);
  send(horn, echo, 0.35);
  send(horn, hall, 0.3);
  const cabinet = unit('Convolver', horn);
  cabinet.normalize = false;
  cabinet.buffer = bake(0.01, 1, (x) => {
    for (let f = 50; f < 7000; f += 50) {
      const near = (at, wide) => exp(-((log2(f / at) / wide) ** 2));
      const loud = ((1 - 0.4 * near(420, 0.4)) * (1 + 0.5 * near(1700, 0.5))) / (1 + (110 / f) ** 4) / (1 + (f / 2800) ** 8);
      for (let i = 0; i < x.length; i++) x[i] += loud * cos(TURN * f * (i / rate - 0.005)) * sin((Math.PI * i) / x.length) ** 2;
    }
  });
  const solo = synth(valve(2.5, 0.5, cabinet, 0.3, '2x'), 1, [['sawtooth', -6, 0.35], ['sawtooth', 6, 0.35], ['square', -1200, 0.06]]);
  const shake = gain(ctx, 0);
  wave('sine', 5.1, 0, shake);
  for (const { detune } of solo.all) shake.connect(detune);

  // The chords: three players to a note, in whole waves, so that the sound goes round after a second. Then a valve and two filters.
  const old = { sampleRate: 22050, createBuffer: (...all) => ctx.createBuffer(...all) }; // half the work, and nobody hears the rest
  const reel = buffer(old, 1, (t, c) => {
    let v = 0;
    for (const f of [219 - c, 220, 221 + c]) v += saw(TURN * f * (t + 0.00008 * sin(TURN * t * (f % 3 + 1) + f)), 0.95);
    return 0.28 * v;
  }, 2);
  const veil = [filter(ctx, 'lowpass', 900, 1, gain(ctx, 1.2, swirl))];
  veil.push(filter(ctx, 'lowpass', 900, 0, veil[0]));
  for (const { frequency } of veil) frequency.automationRate = 'k-rate';
  const keys = filter(ctx, 'highpass', 340, 0, valve(1.2, 0.8, veil[1], 0.2));

  // The bass: a string that is picked near the middle, a saw that closes, and a sine that goes straight down.
  const deep = gain(ctx, 0.87, lean);
  const growl = filter(ctx, 'peaking', 700, 0.5, valve(3, 0.78, filter(ctx, 'lowpass', 2200, 0, deep), 0.3));
  growl.gain.value = 12;
  const string = bake(0.5, 1, (x) => {
    const f = hz(36);
    for (let i = 0; i < x.length; i++) {
      const t = i / rate;
      const w = TURN * f * t;
      const a = 0.82 + 0.15 * exp(-9 * t);
      x[i] = (0.7 * (saw(w, a) - 0.6 * saw(w + 1.3, a)) + 0.55 * sin(w)) * exp(-0.9 * t) * min(1, 600 * t);
    }
    hiss(x, (t) => 0.1 * exp(-250 * t), -0.5);
  });

  // The kit. Every piece is struck several times over, and the saturation is part of the sound.
  const some = (n, low, high, die) => Array.from({ length: n }, () => [low * (high / low) ** random(), 0.5 + random(), die * (0.6 + random())]);
  const takes = (n, seconds, channels, fill) => Array.from({ length: n }, () => bake(seconds, channels, fill));
  const kit = {
    kick: takes(1, 0.34, 1, (x) => {
      for (let i = 0; i < x.length; i++) {
        const t = i / rate;
        x[i] = 0.6 * sin(TURN * (58.3 * t - 0.9 * exp(-40 * t) - 0.3 * exp(-300 * t) + 0.05)) * exp(-((12 * t) ** 1.5));
      }
      ring(x, [[117, 0.5, 30], [175, 0.15, 34], [466, 0.6, 45], [932, 0.4, 80], [2700, 1.8, 200]]);
      hiss(x, (t) => 1.2 * exp(-300 * t), -0.5);
      crush(x, 2.6);
    }),
    // The snare and the clap are one sound.
    snare: takes(2, 0.28, 2, (x, c) => {
      const tune = 1 + 0.003 * noise();
      ring(x, [[185 * tune, 0.7, 34], [370 * tune, 0.6, 42], [740, 0.4, 60]]);
      let [lo, mid] = [0, 0];
      for (let i = 0; i < x.length; i++) {
        const t = i / rate;
        lo += 0.16 * mid;
        const hi = noise() * (t < 0.022 ? exp(-200 * ((t + 0.0007 * c) % 0.011)) : exp(-24 * (t - 0.022)) + 0.1 * exp(-9 * t)) - lo - 0.8 * mid;
        mid += 0.16 * hi;
        x[i] += 1.5 * mid + 0.45 * hi;
      }
      crush(x, 1.4);
    }),
    hat: takes(3, 0.08, 1, (x) => {
      ring(x, some(10, 3800, 12500, 70).map(([f, loud, die]) => [f, 0.3 * loud, die]));
      hiss(x, (t) => 3 * exp(-75 * t) * (1 - exp(-2500 * t)));
    }),
    open: takes(1, 0.3, 2, (x) => {
      ring(x, some(12, 3600, 12500, 12).map(([f, loud, die]) => [f, 0.5 * loud, die]));
      hiss(x, (t) => 3 * exp(-11 * t));
    }),
  };
  const past = valve(1.6, 0.62, door, 0.1);
  const squash = unit('DynamicsCompressor', past, { threshold: -18, ratio: 4, attack: 0.008, release: 0.1 });
  const drums = gain(ctx, 0.6, squash);
  const tins = filter(ctx, 'highpass', 5000, 0, gain(ctx, 1, drums));
  // Nothing above the top of a real snare: that is only peaks.
  const clap = filter(ctx, 'lowpass', 11000, 0, gain(ctx, 2, drums));
  send(clap, hall, 0.2);
  const to = { kick: gain(ctx, 0.46, drums), snare: clap, hat: pan(0.15, tins), open: pan(-0.15, tins) };
  let take = 0;

  return {
    /** The kick was made in b flat and the snare in f sharp, and both are tuned to the song. */
    drum: (kind, time, loud, long = 9, pitch = 0) => play(kit[kind][take++ % kit[kind].length], to[kind], time, pitch, loud, min(long, kit[kind][0].duration / 2 ** (pitch / 12))),
    duck: (time, depth) => steer(lean.gain, time, 1 - depth, 0.008, 0.07, 1, 0.09),
    bass: (time, note, loud, long) => play(string, growl, time - EARLY, note - 36, loud, long, 0.04),
    row: (time, note, loud, long, bright) => first.note(time - EARLY, note, loud, long, bright, bright * 0.3, long * 0.7),
    hand: (time, note, loud, bright) => hand.note(time, note, loud, 0.12, bright, bright * 0.3, 0.08, 0.003, 0.05),
    chord: (time, notes, loud, long) => notes.forEach((note, i) => play(reel, keys, time - EARLY + 0.012 * i, note - 57, loud, long, 0.5, 0.12, random() * 0.9)),
    lead(time, note, loud, long, bright, glide) {
      time -= EARLY;
      solo.note(time, note, loud, long, bright, bright * 0.6, 0.4, 0.015, 0.07, glide);
      steer(shake.gain, time, 0, 0.02, 0.35, 13, 0.25);
    },
    /** One hand on everything: how far the filters of the chords are open, how hard the desk is pushed, how hard the kit is hit. */
    desk(time, energy, open) {
      for (const { frequency } of veil) steer(frequency, time, open, 0.3);
      steer(push.gain, time, 0.05 + 0.085 * energy, 0.2);
      steer(throwing.gain, time, 0.12 + 0.25 * energy, 0.3);
      steer(drums.gain, time, 0.18 + 0.42 * energy, 0.2);
    },
    blink(time, dir) {
      for (const knob of passes) steer(knob, time, 700 * dir, 0.08, 0.25, 0, 0.4);
    },
  };
}
