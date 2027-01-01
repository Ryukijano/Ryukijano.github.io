/** The feed: one card at a time by wheel, key, button and thumb, and round again at the end. */
import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { FEED } from '../../src/data/feed.js';

const count = FEED.length;
const at = (page) => page.locator('.feed__scroll').evaluate((box) => box.scrollTop / box.clientHeight);
const arrives = (page, k) => expect.poll(() => at(page)).toBe(k);
const card = (page, id) => page.locator(`[data-card="${id}"]`).first();
/** The keys are listened to once this is known, which takes the script. */
const awake = (page) => expect(card(page, 'end')).toContainText('metres');
const here = (page) => page.evaluate(() => location.pathname + location.search);
const desktop = ({ project }) => project.name === 'desktop';

// The owner's cards alone. Somebody else's between them have doors.spec.js.
test.beforeEach(({ page }) => page.route('**/gateway.json', (route) => route.fulfill({ json: { finds: [] } })));

test.describe('the switch in the header', () => {
  test('turns the site into the feed, and back to the page it was turned on from', async ({ page }) => {
    await page.goto('/research');
    const doom = page.getByRole('switch', { name: 'Doomscroll' });
    await expect(doom).toHaveAttribute('aria-checked', 'false');
    await doom.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Doomscroll');
    await expect(doom).toHaveAttribute('aria-checked', 'true');
    await doom.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Research');
  });

  test('gives the Work page back with its filter on', async ({ page }) => {
    await page.goto('/work?subject=graphics');
    const doom = page.getByRole('switch', { name: 'Doomscroll' });
    await doom.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Doomscroll');
    await doom.click();
    await expect.poll(() => here(page)).toBe('/work?subject=graphics');
  });

  test('answers the space bar, as a switch should', async ({ page }) => {
    await page.goto('/about');
    await page.getByRole('switch', { name: 'Doomscroll' }).focus();
    await page.keyboard.press('Space');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Doomscroll');
  });

  test('opens on the project it was turned on from', async ({ page }) => {
    await page.goto('/work/branchrt');
    await page.getByRole('switch', { name: 'Doomscroll' }).click();
    await expect(card(page, 'branchrt')).toBeInViewport({ ratio: 0.95 });
  });

  for (const width of [320, 360, 390, 721, 744, 768, 820, 821, 900]) {
    test(`leaves the name one line to itself at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto('/doomscroll');
      await page.evaluate(() => document.fonts.ready);
      const [name, doom, theme] = await Promise.all(['wordmark', 'doom', 'theme'].map((part) => page.locator(`.site-nav__${part}`).boundingBox()));
      expect(doom.x - (name.x + name.width)).toBeGreaterThanOrEqual(6);
      expect(theme.x + theme.width).toBeLessThanOrEqual(width);
      expect(name.height).toBeLessThan(40);
      if (width <= 720) return;
      const links = await page.locator('.site-nav__links').boundingBox();
      expect(links.x - (name.x + name.width)).toBeGreaterThanOrEqual(16);
      expect(doom.x - (links.x + links.width)).toBeGreaterThanOrEqual(12);
    });
  }
});

test.describe('going from card to card', () => {
  test('one notch of the wheel is one card, wherever the pointer is', async ({ page }, info) => {
    test.skip(!desktop(info), 'a phone has no wheel');
    await page.goto('/doomscroll');
    await awake(page);
    await page.mouse.move(60, 500);
    await page.mouse.wheel(0, 100);
    await arrives(page, 1);
    await page.waitForTimeout(500);
    await page.mouse.wheel(0, -100);
    await arrives(page, 0);
  });

  test('the keys go one card at a time, and take the reader’s place with them', async ({ page }) => {
    await page.goto('/doomscroll');
    await awake(page);
    for (const [key, k] of [['ArrowDown', 1], ['j', 2], ['Space', 3], ['PageDown', 4], ['ArrowUp', 3], ['k', 2]]) {
      await page.keyboard.press(key);
      await arrives(page, k);
    }
    await expect(card(page, FEED[2].id)).toBeFocused();
  });

  test('the keys still work the slider on a card that has one', async ({ page }) => {
    await page.goto('/doomscroll?at=warpphysics');
    await awake(page);
    const slider = card(page, 'warpphysics').getByRole('slider');
    const before = await slider.inputValue();
    await slider.press('ArrowUp');
    expect(await slider.inputValue()).not.toBe(before);
    await arrives(page, FEED.findIndex(({ id }) => id === 'warpphysics'));
  });

  test('a slider keeps the keys only while its card is in view', async ({ page }, info) => {
    test.skip(!desktop(info), 'a phone has no wheel');
    const start = FEED.findIndex(({ drawing }) => drawing);
    const { id } = FEED[start];
    await page.goto(`/doomscroll?at=${id}`);
    await awake(page);
    const slider = card(page, id).locator('.run__rule input');
    await expect(slider).toBeEnabled();
    await slider.focus();
    await page.mouse.move(60, 500);
    await page.mouse.wheel(0, 100);
    await arrives(page, start + 1);
    await page.keyboard.press('ArrowDown');
    await arrives(page, start + 2);
  });

  test('a link followed while a card is still moving is followed', async ({ page }, info) => {
    test.skip(!desktop(info), 'a phone has no wheel');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.route(/ResearchPage/, async (route) => {
      await new Promise((go) => setTimeout(go, 500));
      await route.continue();
    });
    await page.goto('/doomscroll');
    await awake(page);
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(60);
    await page.getByRole('link', { name: 'Research', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Research');
    expect(await here(page)).toBe('/research');
  });

  test('a reader who starts before the script keeps the place', async ({ page }) => {
    let wake;
    const woken = new Promise((go) => (wake = go));
    await page.route(/FeedPage/, async (route) => {
      await woken;
      await route.continue();
    });
    await page.goto('/doomscroll', { waitUntil: 'commit' });
    await expect(card(page, FEED[4].id)).toBeAttached();
    await page.locator('.feed__scroll').evaluate((box) => (box.scrollTop = 4 * box.clientHeight));
    wake();
    await awake(page);
    await page.keyboard.press('ArrowDown');
    await arrives(page, 5);
  });

  test('Tab comes to the buttons before the cards', async ({ page }, info) => {
    test.skip(!desktop(info), 'the thumb does it on a phone');
    await page.goto('/doomscroll');
    await awake(page);
    await page.locator('.site-nav__theme').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
  });

  test('Tab goes from the header to the card in view, and not back to the first', async ({ page }, info) => {
    await page.goto('/doomscroll?at=branchrt');
    await awake(page);
    const k = await at(page);
    if (desktop(info)) await page.getByRole('button', { name: 'Next' }).focus();
    else await page.locator('.site-nav__theme').focus();
    await page.keyboard.press('Tab');
    await expect(card(page, 'branchrt').locator('.reel__bar button').first()).toBeFocused();
    expect(await at(page)).toBe(k);
  });

  test('the buttons do it too', async ({ page }, info) => {
    test.skip(!desktop(info), 'the thumb does it on a phone');
    await page.goto('/doomscroll');
    await expect(page.getByRole('button', { name: 'Previous' })).toBeHidden();
    await page.getByRole('button', { name: 'Next' }).click();
    await arrives(page, 1);
    await page.getByRole('button', { name: 'Previous' }).click();
    await arrives(page, 0);
  });

  test('the address follows, and Back returns to the card', async ({ page }) => {
    await page.goto('/doomscroll');
    await awake(page);
    for (const k of [1, 2]) {
      await page.keyboard.press('ArrowDown');
      await arrives(page, k);
    }
    const { id, title } = FEED[2];
    await expect.poll(() => here(page)).toBe(`/doomscroll?at=${id}`);
    await card(page, id).getByRole('link', { name: title }).click();
    await expect(page).toHaveURL(new RegExp(`/work/${id}$`));
    await page.goBack();
    await expect(card(page, id)).toBeInViewport({ ratio: 0.95 });
  });

  test('a window that changes shape keeps the card', async ({ page }) => {
    await page.goto('/doomscroll?at=branchrt');
    await awake(page);
    await page.setViewportSize({ width: 700, height: 500 });
    await expect(card(page, 'branchrt')).toBeInViewport({ ratio: 0.95 });
  });
});

test('a toy’s title leads to that toy, and nothing is read aloud before the reader comes to one', async ({ page }) => {
  await page.goto('/doomscroll');
  await awake(page);
  await expect(card(page, 'factor').locator('.toy__result')).toContainText('From one red to the next');
  await expect(card(page, 'factor').locator('.toy__result')).not.toHaveAttribute('role', 'status');
  await page.goto('/doomscroll?at=factor');
  await card(page, 'factor').locator('input').press('ArrowRight');
  await expect(card(page, 'factor').locator('.toy__result')).toHaveAttribute('role', 'status');
  await card(page, 'factor').getByRole('link').click();
  await expect(page.getByRole('heading', { name: 'Factor 143' })).toBeInViewport();
  await expect.poll(() => page.getByRole('heading', { name: 'Factor 143' }).evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(80);
  await page.goBack();
  await expect(card(page, 'factor')).toBeInViewport({ ratio: 0.95 });
});

test('Pause ends an untangling at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/playground');
  const toy = page.getByRole('region', { name: 'Untangle a route' });
  await toy.getByRole('button', { name: 'Untangle' }).click();
  await expect(toy.getByRole('status')).toHaveText(/^Swap/);
  await page.getByRole('region', { name: 'Pay a driver' }).getByRole('button', { name: 'Pause' }).click();
  await expect(toy.getByRole('status')).toHaveText(/shorter\.$/, { timeout: 1000 });
});

test('at the end it says how far that was, and goes round again', async ({ page }) => {
  await page.goto('/doomscroll?at=end');
  await expect(card(page, 'end').getByRole('heading')).toHaveText('You’ve reached the bottom');
  await expect(card(page, 'end')).toContainText(/about \d+ metres/);
  await expect.poll(() => page.locator('.reel').count()).toBeGreaterThan(count);
  await page.keyboard.press('ArrowDown');
  await arrives(page, count);
  await expect(page.locator('.reel').nth(count).locator('.reel__bar')).toContainText(`1 / ${count - 1}`);
});

test('moves by itself, stops at Pause, and stands still for a reader who asked for that', async ({ page }) => {
  await page.goto('/doomscroll');
  await expect(page.locator('.reel video')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Play' }).first()).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  await expect(page.locator('.reel').first().locator('video, img.ink__reel')).toHaveCount(1);
  await page.getByRole('button', { name: 'Pause' }).first().click();
  await expect(page.locator('.reel video')).toHaveCount(0);
});

const cut = (page) => page.evaluate(() => {
  const inside = [...document.querySelectorAll('.reel')].map((reel) => {
    const box = reel.getBoundingClientRect();
    const words = reel.querySelector('.reel__words');
    const show = reel.querySelector('.reel__show');
    const over = words ? words.getBoundingClientRect().bottom - box.bottom : 0;
    const fits = show && words ? show.scrollHeight - show.clientHeight : 0;
    // A drawing's timeline stands clear of it, and a live picture is as wide as its place.
    const [drawing, rule, optic] = ['.drawing', '.run__rule', '.optic__void'].map((part) => reel.querySelector(part)?.getBoundingClientRect());
    const lap = drawing && rule ? Math.round(drawing.bottom - rule.top) : 0;
    const narrow = optic ? Math.round(show.clientWidth - optic.width) : 0;
    return { id: reel.dataset.card, over: Math.round(over), fits, lap, narrow };
  });
  return inside.filter(({ over, fits, lap, narrow }) => over > 1 || fits > 1 || lap > 1 || narrow > 1);
});

for (const [w, h] of [[320, 568], [375, 667], [390, 664], [390, 844], [844, 390], [667, 331], [640, 360], [768, 1024], [960, 527], [1024, 500], [1280, 620], [1280, 720], [1366, 650], [1440, 900]]) {
  test(`no card is taller than its place at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/doomscroll');
    await page.evaluate(() => document.fonts.ready);
    expect(await cut(page)).toEqual([]);
    // Those that bring a program have more under them once it is there.
    for (const { id } of FEED.filter(({ drawing, optic, show }) => drawing || optic || show)) {
      await card(page, id).evaluate((el) => el.scrollIntoView());
      const rule = card(page, id).locator('.run__rule input');
      if (await rule.count()) await expect(rule).toBeEnabled();
      expect(await cut(page), id).toEqual([]);
    }
  });
}

test('zoomed in on four times, a card is read to its end and then the next one comes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.goto('/doomscroll?at=gemma-le-vla-policy');
  await awake(page);
  const end = () => card(page, 'gemma-le-vla-policy').evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
  expect(await end()).toBeGreaterThan(1);
  const start = await at(page);
  for (let k = 0; k < 9 && (await end()) > 1; k += 1) {
    await page.keyboard.press('ArrowDown');
    expect(await at(page)).toBe(start);
  }
  expect(await end()).toBeLessThanOrEqual(1);
  await page.keyboard.press('ArrowDown');
  await arrives(page, start + 1);
});

test('words on a picture can be read on a white one', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [w, h] of [[390, 844], [320, 568], [844, 390], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/doomscroll');
    await page.evaluate(() => document.fonts.ready);
    // The longest words on a picture, with the picture taken away and the words made clear.
    const id = FEED.filter(({ print, end }) => print && !end).sort((a, b) => (b.line?.length ?? 0) - (a.line?.length ?? 0))[0].id;
    await card(page, id).evaluate((el) => el.scrollIntoView());
    await page.addStyleTag({ content: '.reel--over .reel__sheet { background: #fff } .reel--over .reel__sheet > * { visibility: hidden } .reel--over * { color: transparent !important; text-decoration-color: transparent !important }' });
    const boxes = await card(page, id).evaluate((el) => {
      const range = document.createRange();
      return [...el.querySelectorAll('.reel__bar > *, .reel__words > *')].flatMap((part) => {
        range.selectNodeContents(part);
        return [...range.getClientRects()].map(({ x, y, width, height }) => ({ x, y, width, height }));
      });
    });
    const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const light = (r, g, b) => 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);
    let worst = 99;
    for (const { x, y, width, height } of boxes) {
      for (let j = Math.ceil(y); j < y + height; j += 2) {
        const i = 3 * (j * info.width + Math.round(x + width / 2));
        worst = Math.min(worst, (light(244, 242, 237) + 0.05) / (light(data[i], data[i + 1], data[i + 2]) + 0.05));
      }
    }
    expect(worst, `${id} at ${w}x${h}`).toBeGreaterThanOrEqual(4.5);
  }
});

test('starts without a word in the console', async ({ page }) => {
  const problems = [];
  page.on('console', (m) => (m.type() === 'error' || /hydrat/i.test(m.text())) && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  await page.goto('/doomscroll?at=water');
  await expect(card(page, 'water')).toBeInViewport({ ratio: 0.95 });
  await page.getByRole('switch', { name: 'Doomscroll' }).click();
  await expect(page.locator('.hero__name')).toBeVisible();
  expect(problems.filter((p) => !/favicon/i.test(p))).toEqual([]);
});

test.describe('by thumb', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('a swipe that starts on a slider leaves it as it was, and a tap or a drag across moves it', async ({ page }) => {
    const k = FEED.findIndex(({ id }) => id === 'wave');
    await page.goto('/doomscroll?at=wave');
    await awake(page);
    await arrives(page, k);
    const touch = await page.context().newCDPSession(page);
    const slider = card(page, 'wave').getByRole('slider');
    const label = card(page, 'wave').locator('.toy__range');
    /** From a share of the slider's length, so many pixels across and up. */
    const finger = async (from, across, up) => {
      const box = await slider.boundingBox();
      const spot = (share) => [{ x: box.x + box.width * from + across * share, y: box.y + box.height / 2 - up * share }];
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: spot(0) });
      for (let n = 1; n <= 8 && (across || up); n += 1) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: spot(n / 8) });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await expect(label).toContainText('0.005');

    await finger(0.8, 8, 500);
    await arrives(page, k + 1);
    await expect(slider).toHaveValue('5');
    await expect(label).toContainText('0.005');

    await page.goto('/doomscroll?at=wave');
    await awake(page);
    await arrives(page, k);
    await finger(0.8, 0, 0);
    await expect(label).toContainText(/0\.06\d/);
    await finger(0.8, -150, 10);
    await expect(label).toContainText(/0\.0[23]\d/);
  });
});
