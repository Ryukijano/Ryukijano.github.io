/** Somebody else's work in the feed: where it stands, what it says, and that YouTube is asked for nothing until the reader asks. */
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { FEED } from '../../src/data/feed.js';

const { finds } = JSON.parse(readFileSync('public/gateway.json', 'utf8'));
const short = finds.filter(({ film, seconds }) => film && seconds < 300);
const clips = finds.filter(({ clip }) => clip);
const upright = finds.find(({ wide }) => wide < 1);
const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

/** What YouTube's player does that the page depends on. */
const PLAYER = `<!doctype html><body style="background:#123"><script>
  const say = (message) => parent.postMessage(JSON.stringify(message), '*');
  addEventListener('message', ({ data }) => {
    if (JSON.parse(data).event !== 'listening') return;
    const film = location.pathname.split('/').pop();
    if (film !== 'silentsilen') say(film === 'shutshutshu' ? { event: 'onError', info: 150 } : { event: 'onReady' });
    addEventListener('click', () => say({ event: 'onReady' }));
  });
</script>`;

/** The outside world, and everything it is asked for. */
async function world(page, list) {
  const asked = [];
  await page.route(/^https:\/\//, (route) => {
    const url = route.request().url();
    asked.push(url);
    if (url.startsWith('https://i.ytimg.com/')) return route.fulfill({ contentType: 'image/png', body: DOT });
    if (url.startsWith('https://www.youtube-nocookie.com/embed/')) return route.fulfill({ contentType: 'text/html', body: PLAYER });
    return route.abort();
  });
  if (list) await page.route('**/gateway.json', (route) => route.fulfill({ json: { finds: list } }));
  return asked;
}

const outside = (page) => page.locator('.reel--out');
const open = async (page, path = '/doomscroll') => {
  await page.goto(path);
  await expect(outside(page).first()).toBeAttached();
};
/** Brings a card in front of the reader, as if they had got there. */
const bring = async (card) => {
  await card.evaluate((el) => el.parentElement.scrollTo({ top: el.offsetTop, behavior: 'instant' }));
  await expect(card).toBeInViewport({ ratio: 0.95 });
};
const button = (card, name) => card.getByRole('button', { name });
const at = (page) => page.locator('.feed__scroll').evaluate((box) => box.scrollTop / box.clientHeight);

test('eight of somebody else’s among the owner’s, each saying so, and the count is still of the owner’s', async ({ page }) => {
  await world(page);
  await open(page);
  await expect(outside(page)).toHaveCount(8);
  await expect(page.locator('.reel')).toHaveCount(FEED.length + 8);
  for (const card of await outside(page).all()) {
    await expect(card.locator('.reel__bar')).toContainText('Someone else’s work');
    await expect(card.getByRole('link').first()).toHaveAttribute('target', '_blank');
  }
  await expect(page.locator('.reel:not(.reel--out) .reel__bar span')).toHaveText(FEED.map((_, k) => `${k + 1} / ${FEED.length}`));
  await expect(page.locator('[data-card="end"]').first()).toContainText('with more of other people’s work in between');
});

test('without a list the feed is the owner’s alone', async ({ page }) => {
  await world(page, []);
  await page.goto('/doomscroll?at=end');
  await expect(page.locator('.reel').nth(FEED.length)).toBeAttached();
  await expect(outside(page)).toHaveCount(0);
  await expect(page.locator('[data-card="end"]').first()).toContainText('it all comes round again');
});

test('the address stays with the owner’s card, and the coloured light goes down', async ({ page }) => {
  await world(page);
  await open(page);
  const before = FEED[8].id;
  await bring(outside(page).first());
  await expect(page).toHaveURL(new RegExp(`/doomscroll\\?at=${before}$`));
  await expect(page.locator('.feed__frame')).toHaveAttribute('data-out', '');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator(`[data-card="${FEED[9].id}"]`).first()).toBeFocused();
  await expect(page.locator('.feed__frame')).not.toHaveAttribute('data-out');
});

test('a reader who came in further down keeps the card, and none is laid above it', async ({ page }) => {
  await world(page);
  await open(page, '/doomscroll?at=rail');
  const k = FEED.findIndex(({ id }) => id === 'rail');
  await expect(page.locator('[data-card="rail"]')).toBeInViewport({ ratio: 0.95 });
  await expect.poll(() => at(page)).toBe(k);
  expect(await outside(page).evaluateAll((all) => all.map((el) => [...el.parentElement.children].indexOf(el)))).toEqual([expect.any(Number), expect.any(Number)]);
});

test('nothing is asked of YouTube’s player until Play, and then the next short one starts by itself until Stop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const asked = await world(page, short);
  await open(page);
  const [first, second, third, fourth] = [0, 1, 2, 3].map((k) => outside(page).nth(k));
  await bring(first);
  await expect(first.locator('.reel__ask')).toContainText('This loads YouTube (terms), which stores data on your device (privacy). After it, short ones start by themselves.');
  await page.waitForTimeout(700);
  expect(asked.filter((url) => url.includes('youtube'))).toEqual([]);

  await button(first, /^Play: /).click();
  await expect(first.locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?autoplay=1&mute=1/);
  await expect(button(first, /^Stop: /)).toBeVisible();

  // A tap meant for Play that lands just after the film has started doesn't stop it.
  await second.evaluate((card) => {
    const watch = new MutationObserver(() => {
      if (!card.querySelector('iframe')) return;
      watch.disconnect();
      card.querySelector('.reel__ask button').click();
    });
    watch.observe(card, { childList: true, subtree: true });
  });
  await bring(second);
  await expect(second.locator('iframe')).toBeVisible();
  await page.waitForTimeout(700);
  await expect(page.locator('iframe')).toHaveCount(1);
  await button(second, /^Stop: /).click();
  await expect(page.locator('iframe')).toHaveCount(0);

  await bring(third);
  await page.waitForTimeout(700);
  await expect(page.locator('iframe')).toHaveCount(0);

  // And nobody is played to who asked for less motion, unless they press it.
  await button(third, /^Play: /).click();
  await expect(third.locator('iframe')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await bring(fourth);
  await expect(fourth.locator('.reel__ask')).not.toContainText('start by themselves');
  await page.waitForTimeout(700);
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('a film that may not play here says so, and leads to where it does', async ({ page }) => {
  await world(page, [{ ...short[0], film: 'shutshutshu' }]);
  await open(page);
  const card = outside(page).first();
  await bring(card);
  await button(card, /^Play: /).click();
  await expect(card.getByText('It can’t be played outside YouTube.')).toBeVisible();
  await expect(card.getByRole('link', { name: 'Watch on YouTube' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=shutshutshu');
  await expect(card.locator('iframe')).toHaveCount(0);
});

test('a player that is slow to answer stays, with the way to YouTube beside it', async ({ page }) => {
  await world(page, [{ ...short[0], film: 'silentsilen', start: 8 }]);
  await open(page);
  const card = outside(page).first();
  await bring(card);
  await button(card, /^Play: /).click();
  await expect(card.locator('iframe')).toHaveAttribute('src', /[?&]start=8(&|$)/);
  await expect(card.getByRole('status')).toContainText('YouTube hasn’t answered yet. Watch it there', { timeout: 15_000 });
  await expect(card.getByRole('link', { name: 'Watch it there' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=silentsilen');
  await expect(card.locator('iframe')).toBeVisible();
  // It answers after all.
  await card.locator('iframe').click();
  await expect(card.getByRole('status')).toContainText('It starts without sound');
});

test('who follows a link and comes Back meets others, and keeps their place', async ({ page }) => {
  await world(page);
  await open(page);
  const ids = () => outside(page).evaluateAll((all) => all.map(({ dataset }) => dataset.card));
  const first = await ids();
  await bring(outside(page).first());
  await bring(outside(page).nth(1));
  const own = page.locator('[data-card="bradford-quantum-hackathon-2025"]');
  await bring(own);
  await own.getByRole('link').first().click();
  await expect(page).toHaveURL(/\/work\/bradford-quantum-hackathon-2025$/);
  await page.goBack();
  await expect(outside(page).first()).toBeAttached();
  await expect(own).toBeInViewport({ ratio: 0.95 });
  const then = await ids();
  expect(then.length).toBeGreaterThan(0);
  expect(then).not.toContain(first[0]);
  expect(then).not.toContain(first[1]);
});

test('a reader who saves data is asked before a clip plays', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
    window.played = 0;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes('huggingface')) window.played += 1;
      return Promise.resolve();
    };
  });
  await world(page, [clips[0]]);
  await open(page);
  const card = outside(page).first();
  await bring(card);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.played)).toBe(0);
  await button(card, 'Play').click();
  await expect(button(card, 'Pause')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.played)).toBeGreaterThan(0);
});

test('zoomed in on four times, the card still has a place for the player', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await world(page, short);
  await open(page);
  const card = outside(page).first();
  await card.evaluate((el) => el.parentElement.scrollTo({ top: el.offsetTop, behavior: 'instant' }));
  await button(card, /^Play: /).click();
  const { width, height } = await card.locator('iframe').boundingBox();
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(200);
});

test('offline, it says that, and can be tried again', async ({ page, context }) => {
  await world(page, short);
  await open(page);
  const card = outside(page).first();
  await bring(card);
  await context.setOffline(true);
  await button(card, /^Play: /).click();
  await expect(card.getByText('You’re offline, so it won’t play.')).toBeVisible();
  await context.setOffline(false);
  await button(card, /^Play: /).click();
  await expect(card.locator('iframe')).toBeVisible();
});

test('a click on the player doesn’t keep the keys from the page', async ({ page }) => {
  await world(page, short);
  await open(page);
  const card = outside(page).first();
  await bring(card);
  const k = await at(page);
  await button(card, /^Play: /).click();
  await page.waitForTimeout(800);
  await card.locator('iframe').click();
  await expect(card).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => at(page)).toBe(k + 1);
});

test('a notch of the wheel over the player is one card too', async ({ page }, { project }) => {
  test.skip(project.name !== 'desktop', 'a phone has no wheel');
  await world(page, short);
  await open(page);
  const card = outside(page).first();
  await bring(card);
  const k = await at(page);
  await button(card, /^Play: /).click();
  await expect(card.locator('iframe')).toBeVisible();
  await card.locator('iframe').hover();
  await page.waitForTimeout(900);
  await page.mouse.wheel(0, 120);
  await expect.poll(() => at(page)).toBe(k + 1);
});

test('a clip that doesn’t come says so', async ({ page }) => {
  await world(page, clips);
  await open(page);
  const card = outside(page).first();
  await bring(card);
  await expect(card.getByText('The clip didn’t load here.')).toBeVisible();
});

const LONG = { by: 'Maximilian-Alexander Featherstonehaugh-Cholmondeley and 27 others', title: 'Towards Photorealistic Camera-Controllable Spatiotemporally Consistent Four-Dimensional Reconstruction of Dynamic Scenes from Sparse Unposed Views via Persistent Conditioning', facts: clips[0].facts };
for (const [w, h] of [[320, 568], [390, 664], [390, 844], [844, 390], [667, 331], [640, 360], [768, 1024], [1024, 500], [900, 602], [1024, 768], [1280, 720], [1440, 900], [2560, 1440]]) {
  test(`none is taller than its place at ${w}x${h}, with the longest names, and nothing lies on anything`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await world(page, [short[0], { ...upright, seconds: 30, from: 'a' }, { ...clips[0], from: 'b' }, { ...clips[1], ...LONG, from: 'c' }, { ...short[1], ...LONG, from: 'd' }, { ...upright, ...LONG, id: 'long', from: 'e' }, { ...short[2], ...LONG, wide: 1.3333, from: 'f' }]);
    await open(page);
    await page.evaluate(() => document.fonts.ready);
    const wrong = await outside(page).evaluateAll((cards) =>
      cards.flatMap((card) => {
        const parts = ['.reel__bar', '.hung > *', '.reel__words', '.reel__ask'].map((part) => card.querySelector(part)?.getBoundingClientRect()).filter(Boolean);
        const beside = matchMedia('(max-height: 600px) and (min-width: 560px)').matches;
        const lie = beside ? parts[2].left < parts[1].right - 1 : parts.some(({ top }, k) => k && top < parts[k - 1].bottom - 1);
        const box = card.getBoundingClientRect();
        const out = parts.some(({ left, right, bottom }) => left < box.left - 1 || right > box.right + 1 || bottom > box.bottom + 1);
        return card.scrollHeight > card.clientHeight + 1 || lie || out ? [`${card.dataset.card}: ${parts.map(({ top, bottom }) => `${Math.round(top - box.top)}-${Math.round(bottom - box.top)}`).join(' ')} of ${Math.round(box.height)}`] : [];
      }),
    );
    expect(wrong).toEqual([]);
    // The buttons beside it are in one place, clear of the widest.
    const steps = await page.locator('.feed__steps').boundingBox();
    if (!steps) return;
    const right = await outside(page).evaluateAll((cards) => Math.max(...cards.map((card) => card.getBoundingClientRect().right)));
    expect(steps.x).toBeGreaterThanOrEqual(right);
    expect(steps.x + steps.width).toBeLessThanOrEqual(w);
  });
}
