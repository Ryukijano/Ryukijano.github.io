/**
 * The Last Warm Road. One tune of eight bars and the row of notes it was found in. It falls a step and leaps, three times, and is let
 * down. Everything else holds still under it or turns very slowly, and a round of the whole takes six minutes.
 */
import players from './band.js';

const bpm = 106;
const sixteenth = 15 / bpm;
const { sin, floor } = Math;
const digit = (c) => parseInt(c, 36);

/**
 * Three songs, one of them a night. Notes are digits in base 36, in semitones above the tonic of a minor key. A chord lasts two bars: a
 * bass note, four voices that move by step, and sometimes a ninth that only the tune touches. The tune is notes and lengths, and z is air.
 * Each song has a verse and a lift, and the lift climbs with the same few notes.
 */
const SONGS = [
  ['037ae 837ac 337ae5 a25aec', 'f6e4jcza f6c4jcza f6a4j6maz6 h6e4cez8', '5358c7 725ae 837ac a27ae5c', 'k6j4ocza m6j4qcza o6m4rcza q6o4tez8'],
  ['837ac a27ae5 037ae 725ae', 'f6c4jcza h6e4jcza f6e4j6maz6 h6e4aez8', '337ae5 5379c5 837ac a27ae5c', 'j6h4mcza l6j4ocza o6m4rcza q6o4tez8'],
  ['037ae 725ae 837ac 5358c', 'f6e4jcza h6e4jcza f6c4j6maz6 h6f4cez8', '837ac a27ae5c 037ae 357ae', 'o6m4rcza q6o4tcza r6q4vcza v6t4qez8'],
];
/** The bridge stands on one note. */
const PEDAL = '037ac 025ac 0038c 025ac';
/** The sequence: steps on the ladder of the chord that sounds. Steps 4, 3, 5 are the tune. */
const ROWS = ['0.42.35.1.42.3..', '0.2.43.5.2.43.1.', '04.2.35..41.3.5.'];
/** Bass over two bars, above the root: it waits for the kick and rolls between one and the next, and now and then it is upside down. */
const BASS = ['..0-..c0..0-..c0..0-..c0..0-..c0', '..0-..c0..0-..c0..0-..c0..0-..c-'];
const HATS = '4253425342534253';

/**
 * The journey, twice: the second time the parts come in another order. Each word is a stretch: how many times four bars, the verse, the
 * lift or the pedal, then kit, bass, chords, row, lead, and how far the filters have opened by its end.
 */
const FORMS = [
  '1A001102 1A201102 2A311103 2A411105 4A411116 2B411105 2B411117 2A411005 2A421106 2P311103 4A001108 1P201109 1P211109 4A411129 2B411129 2A421107 2A411005 2A301103 1A101102 1A001102',
  '1A011102 1A211103 2A311104 2B411106 4A411116 2B421107 2A411005 2P311103 4B001108 2P211109 2B411129 4A411129 2P411107 4A421106 2A301104 2A211103 1A201102 1A001102',
].map((form) => form.split(' ').flatMap((word) => Array.from({ length: word[0] * 4 }, (_, i) => [word[1], ...[...word.slice(2)].map(Number), i, word[0] * 4])));
const ROUND = 160;

/** A tune as [note, length] by the sixteenth it begins on. */
const score = (text) => {
  const notes = [];
  for (let i = 0, t = 0, s = text.replaceAll(' ', ''); i < s.length; t += digit(s[i + 1]), i += 2) if (s[i] !== 'z') notes[t] = [digit(s[i]), digit(s[i + 1])];
  return notes;
};

export default {
  name: 'The Last Warm Road',
  bpm,
  swing: 0.08,
  make(ctx, out, random) {
    const play = players(ctx, out, random, sixteenth);
    const pick = (n) => floor(random() * n);
    const song = SONGS[pick(3)];
    // In every other round the tune comes off the first note sooner.
    const tunes = [(text) => text, (text) => text.replace(/6(.)4/g, '4$16')].map((way) => ({ A: score(way(song[1])), B: score(way(song[3])) }));
    const chords = { A: song[0].split(' '), B: song[2].split(' '), P: PEDAL.split(' ') };
    const [which, line] = [pick(3), pick(2)];
    // Every round is a fourth higher than the last or, where that would be too high, a tone lower.
    const homes = [53 + pick(8)];
    const home = (round) => {
      while (homes.length <= round) homes.push(homes.at(-1) + (homes.at(-1) < 56 ? 5 : -2));
      return homes[round];
    };
    let [before, last, count, sang] = [3, -9, 0, -99];

    /** What sounds at a step: where the journey is, the key, the bass and the voices. */
    const at = (step) => {
      const bar = step >> 4;
      const round = floor(bar / ROUND);
      const here = FORMS[round % 2][bar % ROUND];
      // The last two bars of a round stand on a chord that belongs to the next key as much as to this one.
      const over = bar % ROUND > ROUND - 3;
      const [root, ...voices] = [...(over ? '725ae' : chords[here[0]][(bar % 8) >> 1])].map(digit);
      const notes = voices.slice(0, 4);
      return { bar, round, here, key: home(round + over), root, notes, ladder: [...new Set([...notes, ...notes.map((n) => n + 12)])].sort((a, b) => a - b) };
    };

    return {
      step(step, time, energy) {
        const s = step % 16;
        const { bar, round, here, key, root, notes, ladder } = at(step);
        const [part, kit, bass, chord, row, lead, open, since, bars] = here;
        const human = 0.94 + 0.12 * random();
        if (s === 0 && since === 0) before = FORMS[round % 2][(bar + ROUND - 1) % ROUND][6];
        // How far everything is open: it moves through the stretch, breathes over 32 bars, and the visitor has a hand on it.
        const wide = (before + ((open - before) * (since + s / 16)) / bars) / 9 + 0.1 * sin((step * Math.PI) / 256);

        if (s % 4 === 0) play.desk(time, energy, 520 * 2 ** (2.3 * wide + 1.2 * energy));

        // The kit.
        const fill = kit > 2 && bar % 16 === 15 && s > 11;
        // Kick and snare are tuned to the tonic or the fifth, whichever comes first above a note.
        const above = (low, up = (key - low) % 12) => low + (up > 6 ? up - 5 : up);
        if (kit && s % 4 === 0) play.drum('kick', time, 1, 9, above(28) - 34);
        // The chords go on leaning when there is no kick, so that the beat is still there when nobody plays it.
        if (s % 4 === 0) play.duck(time, 0.45 + 0.25 * energy);
        // The open hat takes the place of the closed one, and every fourth bar ends in a gap.
        const shut = (kit > 3 && s % 4 === 2) || (bar % 4 === 3 && s > 12);
        if (kit > 1 && !shut) play.drum('hat', time, (HATS[s] / 5) * human * (0.35 + 0.65 * energy));
        if (kit > 3 && s % 4 === 2) play.drum('open', time, 0.55 * human * (0.3 + 0.7 * energy), 0.12);
        if (kit > 2) {
          if (s % 8 === 4) play.drum('snare', time, human, 9, above(51) - 54);
          else if (fill || s === 7) play.drum('snare', time, fill ? 0.25 + 0.15 * (s - 12) : 0.1 * human, fill ? 9 : 0.05, above(51) - 54);
        }

        const figure = BASS[line];
        const two = step % 32;
        if (bass && digit(figure[two]) >= 0) {
          const low = 29 + ((key + root - 29) % 12);
          const held = figure.slice(two + 1).match(/^-*/)[0].length + 0.85;
          play.bass(time, low + (bass > 1 ? 12 - digit(figure[two]) : digit(figure[two])), 0.8 * human, held * sixteenth);
        }

        // The chords come forward when the sequence is away.
        if (chord && step % 32 === 0) play.chord(time, notes.map((n) => key + n), row ? 0.24 : 0.3, 32 * sixteenth);

        const spot = digit(ROWS[(which + round) % 3][s]);
        if (row && spot >= 0) {
          const accent = 0.75 + 0.25 * sin(step * 0.39 + bar * 0.05);
          play.row(time, key + ladder[spot], (lead ? 0.7 : 1.4) * accent, sixteenth * (0.5 + 0.7 * wide), 500 * 2 ** (2.2 * wide + 1.1 * energy + 0.7 * accent));
        }

        const now = lead && tunes[round % 2][part]?.[step % 128];
        // The last time the verse is sung it is an octave up, in the keys where that is not too high.
        const up = lead > 1 && part === 'A' && since > 7 && key < 55 ? 12 : 0;
        if (now) {
          // It glides from note to note, but not from where it stopped half a minute ago.
          play.lead(time, key + now[0] + up, up ? 0.65 : 0.8, now[1] * sixteenth * 0.95, 1400 * 2 ** (0.9 * energy + 0.35 * lead), step - sang > 32 ? 0.002 : 0.04);
          sang = step;
        }
      },

      turn(step, time, { dir, energy }) {
        if (time - last < 0.1) return play.blink(time, dir);
        last = time;
        const { round, here, key, ladder } = at(step);
        // The next note of the tune, or the one nearest to it in this chord.
        const all = (tunes[round % 2][here[0]] ?? tunes[0].A).filter(Boolean);
        const wish = all[count++ % all.length][0];
        const note = [...ladder, ...ladder.map((n) => n + 12)].reduce((a, b) => (Math.abs(b - wish) < Math.abs(a - wish) ? b : a));
        play.hand(time, key + note, (here[1] ? 0.45 : 0.3) + 0.2 * energy, 900 * 2 ** (1.3 * energy));
        play.blink(time, dir);
      },
    };
  },
};
