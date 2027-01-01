/**
 * The figures that draw themselves. Each is a picture first: there without a
 * script, and at rest for a reader who has asked for less motion. Then it
 * plays, and can be stopped, dragged and turned.
 */
import { expect, test } from '@playwright/test';
import { drawSvg } from '../../scripts/draw-svg.mjs';
import { DRAWINGS } from '../../src/data/drawings.js';
import { PLATE } from '../../src/data/plate.js';
import walk from '../../src/kinetic/scenes/quantum-walk.js';
import { SAME, hold, off, picture, settle, since, stepAt, transport } from './live.js';
import { SELECTED } from '../../src/data/selected.js';
import { allProjects, findProject, projectFigures } from '../../src/data/portfolio.js';

/** The picks whose figure is a drawing rather than a recording. */
const DRAWN_PICKS = SELECTED.filter(
  ({ slug, figure = 1 }) => projectFigures(findProject(slug))[figure - 1]?.kind === 'drawing',
);

/** Every project with a drawing, and which. */
const CASES = allProjects().flatMap((project) =>
  projectFigures(project)
    .filter(({ kind }) => kind === 'drawing')
    .map(({ scene }) => [`/work/${project.slug}`, scene]),
);
const caseFor = (id) => CASES.find(([, scene]) => scene === id)[0];

const CASE = caseFor('quantum-walk');
const WALK = DRAWINGS['quantum-walk'].name;

const drawing = (page, id) => page.locator(`[data-drawing="${id}"]`);
const live = (page, id) => drawing(page, id).locator('canvas.drawing__live');
const loaded = (still) => expect.poll(() => still.evaluate((img) => img.complete && img.naturalWidth)).toBe(640);
/** Waits for a canvas to show what the program draws at `t`. */
const shows = (canvas, scene, t, options) =>
  expect.poll(() => off(canvas, drawSvg(scene, t, options)), `it is not the picture of ${t} s`).toBeLessThan(SAME);
/** Waits for a canvas to have moved on from the picture it shows now. */
const runs = async (canvas) => {
  const now = await picture(canvas);
  await expect.poll(() => since(canvas, now), { timeout: 10_000 }).toBeGreaterThan(2 * SAME);
};
/** And that it has not, in half a second. */
const rests = async (canvas) => {
  const now = await picture(canvas);
  await canvas.page().waitForTimeout(500);
  expect(await since(canvas, now), 'it is still moving').toBe(0);
};

/** The drawings whose playhead moves within the next half second. */
const moving = (page) =>
  page.evaluate(async () => {
    const rails = [...document.querySelectorAll('.run__rule input')];
    const before = rails.map(({ value }) => value);
    await new Promise((done) => setTimeout(done, 500));
    return rails.filter(({ value }, k) => value !== before[k]).map((rail) => rail.getAttribute('aria-label').replace('Drag through: ', ''));
  });

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const [route, count] of [['/', DRAWN_PICKS.length], [CASE, 1]]) {
    test(`${route} has its stills, and no transport that would do nothing`, async ({ page }) => {
      await page.goto(route);
      const drawings = page.locator('.drawing[data-drawing]');
      await expect(drawings).toHaveCount(count);
      for (const each of await drawings.all()) {
        const still = each.locator('.ink__still--light');
        await still.scrollIntoViewIfNeeded();
        await expect(still).toBeVisible();
        await loaded(still);
        await expect(each.locator('.ink__still--dark')).toBeHidden();
      }
      await expect(page.locator('canvas:not(.lamp, .cat canvas)')).toHaveCount(0);
      await expect(page.locator('.run').filter({ visible: true })).toHaveCount(0);
      for (const button of await page.locator('.ledge button').all()) await expect(button).toBeHidden();
    });
  }
});

test.describe('before it is asked for anything', () => {
  test('the still for the stock in use is fetched, and the other only when it is wanted', async ({ page }) => {
    const fetched = [];
    page.on('request', (r) => {
      const still = r.url().match(/\/drawings\/(.+)\.svg$/);
      if (still) fetched.push(still[1]);
    });
    await page.goto(CASE);
    const box = drawing(page, 'quantum-walk');
    await box.scrollIntoViewIfNeeded();
    await loaded(box.locator('.ink__still--light'));
    expect(fetched).toEqual(['quantum-walk-light']);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await loaded(box.locator('.ink__still--dark'));
    await expect(box.locator('.ink__still--dark')).toBeVisible();
    await expect(box.locator('.ink__still--light')).toBeHidden();
    expect(fetched).toEqual(['quantum-walk-light', 'quantum-walk-dark']);
  });

  for (const route of ['/', CASE, caseFor('crossover'), '/tools']) {
    test(`${route} lays no canvas over a still under reduced motion`, async ({ page }) => {
      await page.goto(route);
      await settle(page);
      await page.waitForTimeout(500);
      await expect(page.locator('canvas:not(.lamp, .cat canvas)')).toHaveCount(0);
    });
  }

  test('the still stays up until the face a drawing is lettered in is here', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const { send } = await hold(page, /\/fonts\/ibm-plex-mono-400\.woff2$/);
    await page.goto(CASE);
    await drawing(page, 'quantum-walk').scrollIntoViewIfNeeded();
    await expect(transport(page, WALK).slider).toBeEnabled();
    await page.waitForTimeout(500);
    expect(await live(page, 'quantum-walk').count(), 'it is up in a stand-in').toBe(0);
    send();
    await expect(live(page, 'quantum-walk')).toBeVisible();
  });

  for (const [id, what] of [['burgers', 'steps'], ['quantum-walk', 'steps and a knob']]) {
    test(`a transport has its full size before its ${what} arrive`, async ({ page }) => {
      const { send } = await hold(page, new RegExp(`/assets/${id}-[\\w-]+\\.js$`));
      await page.goto(caseFor(id));
      await page.evaluate(() => document.fonts.ready);
      const run = page.locator('.run');
      await run.scrollIntoViewIfNeeded();
      const rail = run.locator('.run__rule input');
      await expect(rail).toBeDisabled();
      const before = (await run.boundingBox()).height;
      send();
      await expect(rail).toBeEnabled();
      await expect(run.locator('.run__say')).not.toBeEmpty();
      const after = (await run.boundingBox()).height;
      expect(after - before, `everything under it moved by ${after - before}px`).toBe(0);
    });
  }
});

test.describe('in the reader’s hands', () => {
  test('it plays when asked, stops where it is, and goes on from there', async ({ page }) => {
    await page.goto(CASE);
    await settle(page);
    const { button, said, at } = transport(page, WALK);
    const canvas = live(page, 'quantum-walk');
    // It waits at the still, which is the moment with the whole idea in it.
    expect(await at()).toBe(walk.still);
    await expect(said).toHaveText(stepAt(walk, walk.still));
    await expect(button).toHaveAccessibleName(`Play: ${WALK}`);
    await button.click();
    await expect(canvas).toBeVisible();
    await expect.poll(at).not.toBe(walk.still);
    await expect(button).toHaveAccessibleName(`Pause: ${WALK}`);

    await button.click();
    await expect(button).toHaveAccessibleName(`Play: ${WALK}`);
    const stopped = await at();
    await rests(canvas);
    expect(await at()).toBe(stopped);

    await button.click();
    await expect.poll(at).not.toBe(stopped);
    const gone = ((await at()) - stopped + walk.seconds) % walk.seconds;
    expect(gone, 'it did not go on from where it stopped').toBeLessThan(walk.seconds / 2);
  });

  test('it can be dragged to any moment, and says which step that is', async ({ page }) => {
    await page.goto(CASE);
    await settle(page);
    const { slider, button, said, at } = transport(page, WALK);
    const canvas = live(page, 'quantum-walk');
    const rail = await slider.boundingBox();
    // The marker is 10px wide, so its middle runs from 5px in to 5px short.
    const x = (t) => rail.x + 5 + (t / walk.seconds) * (rail.width - 10);
    const y = rail.y + rail.height / 2;
    await page.mouse.move(x(walk.still), y);
    await page.mouse.down();
    for (const { at: begins, say } of walk.beats.toReversed()) {
      await page.mouse.move(x(begins + 0.8), y, { steps: 8 });
      await expect.poll(async () => Math.abs((await at()) - begins - 0.8)).toBeLessThan(0.1);
      await expect(said).toHaveText(say);
      // The same words for whoever has the slider read out.
      await expect(slider).toHaveAttribute('aria-valuetext', say);
      await shows(canvas, walk, await at());
    }
    await page.mouse.up();
    const left = await at();
    await page.waitForTimeout(400);
    expect(await at(), 'it should stay where it was put').toBe(left);
    await expect(button).toHaveAccessibleName(`Play: ${WALK}`);
    // A step begins on its tick, and not a moment later.
    for (const { at: begins, say } of walk.beats) {
      await slider.fill(String(begins));
      await expect(said).toHaveText(say);
    }
  });

  test('an arrow key moves it a quarter of a second, and Home and End to the ends', async ({ page }) => {
    await page.goto(CASE);
    await settle(page);
    const { slider, said, at } = transport(page, WALK);
    await slider.focus();
    let t = walk.still;
    for (const [key, next] of [
      ['ArrowRight', () => t + 0.25],
      ['ArrowUp', () => t + 0.25],
      ['ArrowLeft', () => t - 0.25],
      ['ArrowDown', () => t - 0.25],
      ['Home', () => 0],
      ['ArrowLeft', () => 0],
      ['ArrowRight', () => 0.25],
      ['End', () => walk.seconds],
      ['ArrowRight', () => walk.seconds],
    ]) {
      t = next();
      await page.keyboard.press(key);
      await expect.poll(at, key).toBeCloseTo(t, 5);
      await expect(said, key).toHaveText(stepAt(walk, t));
    }
    await expect(live(page, 'quantum-walk')).toBeVisible();
    // Held down, a key repeats faster than the page is drawn, and none is lost.
    await page.keyboard.press('Home');
    for (let k = 0; k < 8; k += 1) await page.keyboard.press('ArrowRight');
    await expect.poll(at).toBeCloseTo(2, 5);
  });

  test('a knob redraws it where it stands', async ({ page }) => {
    await page.goto(CASE);
    await settle(page);
    const { run, at } = transport(page, WALK);
    const canvas = live(page, 'quantum-walk');
    const knob = run.getByRole('slider', { name: /^Quantum coin/ });
    const [{ id, min, max, value }] = walk.knobs;
    await expect(knob).toHaveValue(String(value));
    for (const to of [min, max, value]) {
      await knob.fill(String(to));
      await expect(knob).toHaveAccessibleName(`Quantum coin, ${to}°`);
      await shows(canvas, walk, walk.still, { knobs: { [id]: to } });
      expect(await at(), 'turning a knob should not move the playhead').toBe(walk.still);
    }
  });

  test('it takes the other stock with the page, wherever it has got to', async ({ page }) => {
    await page.goto(CASE);
    await settle(page);
    const { slider, at } = transport(page, WALK);
    const canvas = live(page, 'quantum-walk');
    await slider.fill('6');
    await shows(canvas, walk, 6);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await shows(canvas, walk, 6, { stock: 'dark' });
    expect(await at()).toBe(6);
  });

  test('the page keeps still while the steps change', async ({ page }) => {
    // The sentence has room for the longest of them. Where it has not, a figure
    // that plays by itself moves everything under it up and down.
    const moved = [];
    const { width: own, height } = page.viewportSize();
    for (const route of ['quantum-walk', 'period', 'burgers', 'warps', 'branches'].map(caseFor)) {
      for (const width of own < 400 ? [own, 320] : [own]) {
        await page.setViewportSize({ width, height });
        await page.goto(route);
        for (const run of await page.locator('.run').all()) {
          await run.scrollIntoViewIfNeeded();
          const rail = run.locator('.run__rule input');
          await expect(rail).toBeEnabled();
          const [name, ends] = await rail.evaluate((el) => [el.getAttribute('aria-label').replace('Drag through: ', ''), Number(el.max)]);
          const { default: scene } = await import(`../../src/kinetic/scenes/${Object.keys(DRAWINGS).find((id) => DRAWINGS[id].name === name)}.js`);
          expect(ends).toBe(scene.seconds);
          const heights = [];
          for (const { at, say } of scene.beats) {
            await rail.fill(String(at));
            await expect(run.locator('.run__say')).toHaveText(say);
            heights.push(Math.round((await run.boundingBox()).height));
          }
          const by = Math.max(...heights) - Math.min(...heights);
          if (by > 1) moved.push(`${route} at ${width}px: “${name}” by ${by}px`);
        }
      }
    }
    expect(moved).toEqual([]);
  });
});

test.describe('left to play', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('it plays by itself in view, says the right step all the way, and stops on Pause', async ({ page }) => {
    await page.goto(CASE);
    await settle(page);
    const { button, at } = transport(page, WALK);
    await expect(live(page, 'quantum-walk')).toBeVisible();
    await expect(button).toHaveAccessibleName(`Pause: ${WALK}`);
    // From the still it runs off the end and starts again, so this sees the
    // last step and the first.
    const heard = await page.evaluate(async () => {
      const [rail, say] = ['.run__rule input', '.run__say'].map((name) => document.querySelector(name));
      const all = [];
      for (const until = performance.now() + 12_000; performance.now() < until; ) {
        await new Promise(requestAnimationFrame);
        all.push([Number(rail.value), say.textContent]);
        if (all.at(-1)[0] > 1 && all.at(-1)[0] < 5) break;
      }
      return all;
    });
    const times = heard.map(([t]) => t);
    expect(Math.min(...times), 'it never started again').toBeLessThan(1);
    // A step is React's to change, so it may come a frame or two after its time.
    const wrong = heard.filter(([t, say]) => say !== stepAt(walk, t) && say !== stepAt(walk, (t - 0.2 + walk.seconds) % walk.seconds));
    expect(wrong).toEqual([]);

    await button.click();
    const stopped = await at();
    expect(await moving(page)).toEqual([]);
    expect(await at()).toBe(stopped);
  });

  test('taking hold of it stops it', async ({ page }) => {
    await page.goto(CASE);
    await settle(page);
    const { slider, button } = transport(page, WALK);
    await expect.poll(() => moving(page)).toEqual([WALK]);
    await slider.press('ArrowLeft');
    await expect(button).toHaveAccessibleName(`Play: ${WALK}`);
    expect(await moving(page)).toEqual([]);
  });

  test('out of sight it rests, and it goes on when the reader comes back', async ({ page }) => {
    await page.goto(CASE);
    await settle(page);
    await expect.poll(() => moving(page)).toEqual([WALK]);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => moving(page)).toEqual([]);
    await drawing(page, 'quantum-walk').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect.poll(() => moving(page)).toEqual([WALK]);
  });

  test('Pause in the footer stops it, until it is asked or all are', async ({ page }) => {
    await page.goto(CASE);
    await settle(page);
    const { button } = transport(page, WALK);
    const go = () => drawing(page, 'quantum-walk').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect.poll(() => moving(page)).toEqual([WALK]);
    await page.getByRole('button', { name: 'Pause the pictures' }).click();
    await go();
    expect(await moving(page), 'Pause did not reach it').toEqual([]);

    await button.click();
    await expect.poll(() => moving(page)).toEqual([WALK]);
    await button.click();
    await expect.poll(() => moving(page)).toEqual([]);

    // The switch is about all of them, and takes back what was said before it.
    await page.getByRole('button', { name: 'Play the pictures' }).click();
    await go();
    await expect.poll(() => moving(page)).toEqual([WALK]);
  });

  test('the selected work runs on the home page, and Pause holds it', async ({ page }) => {
    await page.goto('/');
    const picks = page.locator('.pick__figure');
    // However many picks there are, each has a figure, and the ones that are
    // not drawings show something recorded.
    await expect(picks).toHaveCount(SELECTED.length);
    await expect(picks.locator('.drawing')).toHaveCount(DRAWN_PICKS.length);
    await expect(picks.locator('.run')).toHaveCount(0);
    const ids = await picks.locator('.drawing').evaluateAll((all) => all.map((el) => el.dataset.drawing));
    for (const id of ids) {
      await drawing(page, id).evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await expect(live(page, id)).toBeVisible();
      await runs(live(page, id));
    }
    await page.getByRole('button', { name: 'Pause the pictures' }).click();
    await live(page, ids[2]).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await rests(live(page, ids[2]));
  });

  test('every drawn pick on the home page runs when the reader comes to it', async ({ page }) => {
    // They have no transport, so one that never leads is never seen to move.
    // On a wide page they hang in pairs, and both of a pair are in full view.
    await page.goto('/');
    const still = [];
    for (const id of await page.locator('.pick__figure .drawing').evaluateAll((all) => all.map((el) => el.dataset.drawing))) {
      const pick = drawing(page, id);
      await pick.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const { x, y, width, height } = await pick.boundingBox();
      await page.mouse.move(x + width / 2, y + height / 2);
      const ran = await live(page, id).waitFor({ timeout: 3000 }).then(() => true, () => false);
      if (!ran) still.push(id);
    }
    expect(still).toEqual([]);
  });
});

// One program and two pens: SVG for the still, and a canvas for everything else.
// Where they part, the figure jumps as the canvas takes over. In four parts, so
// that they can run side by side.
for (const part of [0, 1, 2, 3]) {
  test(`each is the same picture live as it is printed, part ${part + 1} of 4`, async ({ page }) => {
    test.setTimeout(60_000);
    const jumps = [];
    for (const [route, id] of CASES.filter((_, k) => k % 4 === part)) {
      const { default: scene } = await import(`../../src/kinetic/scenes/${id}.js`);
      const { name } = DRAWINGS[id];
      await page.goto(route);
      await drawing(page, id).scrollIntoViewIfNeeded();
      const { slider, at } = transport(page, name);
      await expect(slider).toBeEnabled();
      for (const t of [0, scene.still]) await slider.fill(String(t));
      await expect.poll(at).toBe(scene.still);
      const by = () => off(live(page, id), drawSvg(scene, scene.still));
      // A moment for its lettering, and then it is as near as it will get.
      await expect.poll(by, { timeout: 1500 }).toBeLessThan(SAME).catch(() => {});
      if ((await by()) >= SAME) jumps.push(`${name}, by ${Math.round(await by())} of 255`);
    }
    expect(jumps).toEqual([]);
  });
}

test.describe('the Kanagawa plate', () => {
  const { build } = PLATE;
  const NAME = 'the Kanagawa plate';
  const canvas = (page) => page.locator('.story__plate canvas');
  const go = (page) => page.locator('.story__plate .drawing').evaluate((el) => el.scrollIntoView({ block: 'center' }));

  test('is the finished picture until it is asked, and then any moment of its making', async ({ page }) => {
    await page.goto('/');
    await go(page);
    const { slider, said, at } = transport(page, NAME);
    await page.waitForTimeout(500);
    await expect(canvas(page)).toHaveCount(0);
    await expect(page.locator('.story__plate img')).toBeVisible();
    expect(await at()).toBe(build.still);
    await expect(said).toHaveText(build.beats.at(-1).say);
    // The press is warmed up on the first touch, which takes a while with no
    // graphics card.
    await slider.fill('3');
    await expect(canvas(page)).toBeVisible({ timeout: 15_000 });
    await expect.poll(at, { timeout: 15_000 }).toBe(3);
    await expect(said).toHaveText(stepAt(build, 3));
  });

  test.describe('left to play', () => {
    test.use({ reducedMotion: 'no-preference' });

    const film = (page) => page.locator('.story__plate video');
    const where = (page) => film(page).evaluate((el) => el.currentTime);
    /** Its first showing takes half a minute, so a test drags to the end of it. */
    const toTheEnd = async (page) => {
      const { slider } = transport(page, NAME);
      await slider.fill('13');
      await slider.fill(String(build.seconds));
    };
    const whole = async (page) => {
      await page.goto('/');
      await go(page);
      const { at } = transport(page, NAME);
      await toTheEnd(page);
      await expect.poll(at, { timeout: 15_000 }).toBe(build.seconds);
      await expect(film(page)).toBeVisible({ timeout: 15_000 });
    };

    test('is made the first time it is seen, runs on into the film, and is not made again unasked', async ({ page }) => {
      test.setTimeout(120_000);
      await page.goto('/');
      const { button, at } = transport(page, NAME);
      const top = await page.locator('.story__plate .drawing').evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
      // The bare paper is down before the reader gets there.
      await page.evaluate((y) => window.scrollTo(0, y - 1.5 * window.innerHeight), top);
      await expect.poll(at, { timeout: 15_000 }).toBe(0);
      await expect(button).toHaveAccessibleName(`Play: ${NAME}`);
      await go(page);
      await expect(button).toHaveAccessibleName(`Pause: ${NAME}`, { timeout: 15_000 });
      await expect.poll(at, { timeout: 15_000 }).toBeGreaterThan(1);
      await expect(film(page)).toBeHidden();
      // Every moment is under the finished picture's, and the film starts on that.
      await expect.poll(at, { timeout: 80_000 }).toBe(build.seconds);
      await expect(film(page)).toBeVisible();
      await expect(button).toHaveAccessibleName(`Play: ${NAME}`);
      await expect.poll(() => where(page), { timeout: 15_000 }).toBeGreaterThan(0.3);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
      await go(page);
      await page.waitForTimeout(800);
      expect(await at()).toBe(build.seconds);
      await expect(film(page)).toBeVisible();
    });

    test('gone past half made, it is made again when they come back', async ({ page }) => {
      await page.goto('/');
      await go(page);
      const { button, at } = transport(page, NAME);
      await expect.poll(at, { timeout: 20_000 }).toBeLessThan(build.seconds);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect.poll(at).toBe(build.seconds);
      await go(page);
      await expect.poll(at, { timeout: 15_000 }).toBeLessThan(build.seconds);
      await expect(button).toHaveAccessibleName(`Pause: ${NAME}`);
    });

    test('rolls by itself, makes itself on Play, and rolls again', async ({ page }) => {
      test.setTimeout(90_000);
      await whole(page);
      const { button, slider, said, at } = transport(page, NAME);
      await expect.poll(() => where(page), { timeout: 15_000 }).toBeGreaterThan(0.3);
      expect(await at()).toBe(build.still);
      await expect(said).toHaveText(build.beats.at(-1).say);
      // A picture that moves by itself has Play, which is for the making of it.
      await button.click();
      await expect(button).toHaveAccessibleName(`Pause: ${NAME}`, { timeout: 15_000 });
      await expect(film(page)).toBeHidden();
      await expect(canvas(page)).toBeVisible();
      await slider.fill('13.9');
      await button.click();
      await expect.poll(at, { timeout: 30_000 }).toBe(build.still);
      await expect(film(page)).toBeVisible();
      await expect.poll(() => where(page), { timeout: 15_000 }).toBeGreaterThan(0.3);
    });

    test('left half made, it is whole again', async ({ page }) => {
      await page.goto('/');
      await go(page);
      const { slider, at } = transport(page, NAME);
      await slider.fill('3');
      await expect.poll(at, { timeout: 15_000 }).toBe(3);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect.poll(at).toBe(build.still);
    });

    test('moves as an image where video is refused', async ({ page }) => {
      await page.addInitScript(() => {
        HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
      });
      await page.goto('/');
      await go(page);
      await toTheEnd(page);
      await expect(page.locator('.story__plate img.ink__reel')).toHaveAttribute('src', `${PLATE.loop}-small.webp`, { timeout: 15_000 });
    });

    test('stops with the rest on Pause in the footer', async ({ page }) => {
      await whole(page);
      const { button } = transport(page, NAME);
      await expect.poll(() => film(page).evaluate((el) => !el.paused).catch(() => false), { timeout: 15_000 }).toBe(true);
      // Pressed where it is: scrolling down to it would take the plate out of
      // view, and it stops for that as well.
      await page.getByRole('button', { name: 'Pause the pictures' }).dispatchEvent('click');
      await page.waitForTimeout(200);
      const stopped = await where(page);
      await page.waitForTimeout(600);
      expect(await where(page)).toBe(stopped);
      await expect(button).toHaveAccessibleName(`Play: ${NAME}`);
    });

    test('still rolls, and offers no making of it, where there is no WebGL2', async ({ page }) => {
      await page.addInitScript(() => {
        const { getContext } = HTMLCanvasElement.prototype;
        HTMLCanvasElement.prototype.getContext = function get(kind, ...rest) {
          return kind === 'webgl2' ? null : getContext.call(this, kind, ...rest);
        };
      });
      await page.goto('/');
      await go(page);
      const { button, said, at } = transport(page, NAME);
      const finished = async () => {
        await page.waitForTimeout(600);
        await expect(canvas(page)).toHaveCount(0);
        await expect(page.locator('.story__plate img')).toBeVisible();
        expect(await at()).toBe(build.still);
        await expect(said).toHaveText(build.beats.at(-1).say);
      };
      await finished();
      await expect(film(page)).toBeVisible({ timeout: 15_000 });
      // Play cannot do anything here, and that is known by the time it is seen.
      await expect(button).toBeDisabled();
      await finished();
    });
  });
});
