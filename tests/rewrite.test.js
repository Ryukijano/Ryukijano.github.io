// @vitest-environment node
/**
 * The program on the Tools page that a reader may rewrite. Whatever they type
 * is run in their own tab, so what matters is that a mistake is named, a loop
 * without an end is stopped, and the drawing never goes blank.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { drawSvg } from '../scripts/draw-svg.mjs';
import { EXAMPLE } from '../src/data/tools.js';
import { compile } from '../src/kinetic/rewrite.js';
import { makeSheet } from '../src/kinetic/sheet.js';

const { default: scene } = await import(`../src/kinetic/scenes/${EXAMPLE.scene}.js`);
/** The shipped program, taken out of its file as the page takes it out. */
const source = readFileSync(new URL(`../src/kinetic/scenes/${EXAMPLE.scene}.js`, import.meta.url), 'utf8');
const SHIPPED = source.match(/\n {2}draw\(s, t\) \{\n([^]*?)\n {2}\},\n/)[1].replace(/^ {4}/gm, '');

/** What a compiled program prints at `t`, beside what the shipped drawing does. */
const print = (draw, t) => drawSvg({ ...scene, draw }, t);
const shipped = (t) => drawSvg(scene, t);
const never = () => {
  throw new Error('nothing should have gone wrong');
};

describe('a program that runs', () => {
  it('is the shipped one, to begin with, and it draws the same picture', () => {
    const { error, draw } = compile(SHIPPED, scene, never);
    expect(error).toBeNull();
    for (const t of [0, 0.4, 2.9, scene.still, 7.77, scene.seconds]) expect(print(draw, t), `at ${t} s`).toBe(shipped(t));
  });

  it('takes an edit, and the drawing follows', () => {
    const higher = SHIPPED.replace('330 - 150', '330 - 220');
    expect(higher).not.toBe(SHIPPED);
    const { error, draw } = compile(higher, scene, never);
    expect(error).toBeNull();
    expect(print(draw, scene.still)).not.toBe(shipped(scene.still));
    // The sun is down at the start of either, so there they agree.
    expect(print(draw, 0)).toBe(shipped(0));
  });

  it('has the shared arithmetic to hand, which the box does not import', () => {
    const { error } = compile("const rain = random(4);\ns.fill(ring([W / 2, H / 2], lerp(20, 90, rain()) * clamp(t)), 'seal');\ns.line(curve((x) => [x, 40], 0, W, 8));", scene, never);
    expect(error).toBeNull();
  });
});

describe('a program that does not', () => {
  it.each([
    ['a bracket left open', 's.dot([320, 200], 110', /missing \) after argument list/],
    ['a word that means nothing', 'sun(t);', /sun is not defined/],
    ['a sheet that has no such call', "s.sun([320, 200], 110, 'seal');", /s\.sun is not a function/],
    ['a name that was never declared', 'up = t / 10;', /up is not defined/],
  ])('says why: %s', (_, text, reason) => {
    const { error, draw } = compile(text, scene, never);
    expect(error).toMatch(/^It does not run yet: .+\.$/);
    expect(error).toMatch(reason);
    // With no drawing given back, the page keeps the last one that ran.
    expect(draw).toBeUndefined();
  });

  it('is stopped when a loop never ends', () => {
    // One digit out: the waves step down the sheet by 17, and here by nothing.
    const stuck = SHIPPED.replace('y += 17', 'y += 0');
    expect(stuck).not.toBe(SHIPPED);
    const began = performance.now();
    for (const text of [stuck, "for (;;) s.dot([1, 1], 1, 'ink');"]) {
      expect(compile(text, scene, never)).toEqual({ error: 'It does not run yet: that loop does not end.' });
    }
    expect(performance.now() - began).toBeLessThan(2000);
  });

  it('may still draw a great many marks without being taken for one that never ends', () => {
    expect(compile("for (let k = 0; k < 2000; k += 1) s.dot([k % 640, k % 400], 1, 'ink');", scene, never).error).toBeNull();
  });
});

describe('a program that fails later on', () => {
  // Fine at every moment that is tried when it is typed, and not at 5.7 s.
  const LATER = `if (t > 5.6 && t < 5.9) missing();\n${SHIPPED.replace('330 - 150', '330 - 220')}`;

  it('runs until it fails, says so once, and gives the sheet back to the shipped drawing', () => {
    const onFault = vi.fn();
    const { error, draw } = compile(LATER, scene, onFault);
    expect(error).toBeNull();
    expect(print(draw, 5)).not.toBe(shipped(5));
    expect(onFault).not.toHaveBeenCalled();

    expect(print(draw, 5.7)).toBe(shipped(5.7));
    expect(onFault).toHaveBeenCalledExactlyOnceWith('It does not run yet: missing is not defined.');

    // It does not come and go with the loop: it is off until the reader types.
    for (const t of [5, 5.8, 0, 9]) expect(print(draw, t), `at ${t} s`).toBe(shipped(t));
    expect(onFault).toHaveBeenCalledTimes(1);
  });

  it('stops one that draws nothing at all, however it is written', () => {
    const endless = ['while (true) {}', 'while(true);', 'do {} while (true);', 'for (;;) {}', 'for (let k = 0; k < 3; ) {}', 'let k = 0; for (k = 0; k < 9; k -= 1) { k += 0; }', "const f = (x) => x; for (let k = f('a;b'); f(true); f((k, 1))) {}"];
    for (const text of endless) {
      expect(compile(text, scene, never), text).toEqual({ error: 'It does not run yet: that loop does not end.' });
    }
  });

  it('counts only what is a loop, and leaves words about one alone', () => {
    const text = "// while (this) runs, for (that;;)\ns.text('while (a; b) for (;;)', 20, 30); /* for (a;b;c) */ for (const k of [1, 2]) s.dot([k, 9], 4, 'ink');";
    const { error, draw } = compile(text, scene, never);
    expect(error).toBeNull();
    const said = vi.fn();
    draw({ text: said, dot() {} }, 1);
    expect(said).toHaveBeenCalledExactlyOnceWith('while (a; b) for (;;)', 20, 30);
  });

  it('does the same for a loop that ends when it is tried, and not later', () => {
    const onFault = vi.fn();
    const { error, draw } = compile("for (let k = 0; k < (t > 5.6 && t < 5.9 ? Infinity : 3); k += 1) s.dot([k, 9], 4, 'ink');", scene, onFault);
    expect(error).toBeNull();
    print(draw, 5.7);
    expect(onFault).toHaveBeenCalledExactlyOnceWith('It does not run yet: that loop does not end.');
    expect(print(draw, 5.7)).toBe(shipped(5.7));
  });

  it('closes the groups it was inside, so nothing after it is drawn faded or cut', () => {
    // On a canvas an open group is a fade and a clip that every later frame is
    // drawn through, the shipped drawing's included, until the page is reloaded.
    let open = 0;
    const deaf = { path() {}, wash() {}, splat() {}, text() {}, measure: () => 0, open: () => (open += 1), close: () => (open -= 1) };
    const { error, draw } = compile(
      's.group({ alpha: 0.4 }, () => s.group({ clip: [[0, 0], [320, 0], [320, 400]] }, () => { if (t > 5.6 && t < 5.9) missing(); }));',
      scene,
      () => {},
    );
    expect(error).toBeNull();
    draw(makeSheet(deaf, 'light'), 5);
    expect(open).toBe(0);
    draw(makeSheet(deaf, 'light'), 5.7);
    expect(open).toBe(0);
  });
});
