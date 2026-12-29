"""Makes loops for the pictures that came without one, and gives more to those
whose own loop barely moves.

    pip install numpy opencv-python-headless    (and ffmpeg on the path)
    python3 scripts/make-motion.py [print ...]

Each picture moves the way what it shows would move: water ripples, clouds drift,
flowers sway, light runs along a circuit. Hardly anything is drawn that is not in
the picture: a glint on water, a lit cell on a board. Every motion takes a whole
number of turns in the loop, so the last frame leads into the first. It reads the
deployed stills, and writes over what scripts/make-loops.py writes, so run it
after that.
"""
import importlib.util
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "prints"
RATE = 20
TAU = 2 * np.pi


def smooth(a, low, high):
    t = np.clip((a - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, by):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), by)


def noise(shape, cells, seed):
    """Smooth noise, -1 to 1, about `cells` lumps across."""
    h, w = shape
    grid = np.random.default_rng(seed).uniform(-1, 1, (max(2, round(cells * h / w)) + 1, cells + 1)).astype(np.float32)
    return cv2.resize(grid, (w, h), interpolation=cv2.INTER_CUBIC)


def cells(shape, side, seed):
    """One number, 0 to 1, for each square of `side` pixels."""
    h, w = shape
    grid = np.random.default_rng(seed).random((h // side + 1, w // side + 1)).astype(np.float32)
    return np.repeat(np.repeat(grid, side, 0), side, 1)[:h, :w]


class Picture:
    def __init__(self, name, art=None):
        self.name = name
        self.art = (cv2.imread(str(OUT / f"{name}.webp")) if art is None else art).astype(np.float32)
        self.h, self.w = self.art.shape[:2]
        self.shape = (self.h, self.w)
        self.py, self.px = np.mgrid[0 : self.h, 0 : self.w].astype(np.float32)
        self.x, self.y = self.px / self.w, self.py / self.w
        self.b, self.g, self.r = np.moveaxis(self.art, -1, 0)
        self.light = self.b * 0.11 + self.g * 0.59 + self.r * 0.3
        self.span = self.art.max(-1) - self.art.min(-1)

    def moved(self, dx, dy, art=None):
        """The picture with what stood at (x, y) shown at (x + dx, y + dy), in widths."""
        how = dict(interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        return cv2.remap(self.art if art is None else art, self.px - np.float32(dx * self.w), self.py - np.float32(dy * self.w), **how)

    def flowing(self, t, dx, dy, turns=1, art=None):
        """Always on the way along (dx, dy): two copies, half a turn apart, each seen while it is near home."""
        a = (t * turns) % 1
        b = (a + 0.5) % 1
        share = abs(2 * a - 1)
        one, two = (self.moved(dx * (k - 0.5), dy * (k - 0.5), art) for k in (a, b))
        # A blend of two is flatter than either, so its contrast is given back.
        mixed = one * (1 - share) + two * share
        soft = blur(mixed, 6)
        return soft + (mixed - soft) * (1 + 0.45 * (1 - abs(2 * share - 1)))

    def ripple(self, t, waves):
        """A sum of travelling waves: (across, down, turns, size, phase) each, in cycles a width."""
        return sum(size * np.sin(TAU * (kx * self.x + ky * self.y - turns * t + at)) for kx, ky, turns, size, at in waves)


def inside(p, soft, *shapes):
    """1 inside the shapes and 0 outside, with an edge `soft` widths wide. Points are in widths."""
    field = np.zeros(p.shape, np.float32)
    for shape in shapes:
        cv2.fillPoly(field, [np.round(np.float32(shape) * p.w).astype(np.int32)], 1)
    return blur(field, soft * p.w)


def over(base, top, mask):
    return base + (top - base) * mask[..., None]


def water(p, t, size, lie=1.0):
    """The wobble of a reflection. `lie` is how much further it goes across than down."""
    bend = 0.35 * noise(p.shape, 5, 1)
    dx = p.ripple(t, [(2.1, 9, 1, 1, bend), (-3.4, 15, 2, 0.55, bend * 2), (5, 27, 3, 0.25, bend)])
    dy = p.ripple(t, [(5, 6, 1, 0.8, bend), (-9, 11, 2, 0.4, bend)])
    return size * lie * dx, size * dy


def harbour(p, t):
    dx, dy = water(p, t, 0.011)
    return p.moved(dx * 1.2, dy * 1.4)


def reeds(p, t):
    dx, dy = water(p, t, 0.012)
    return p.moved(dx * 1.2, dy)


def canal(p, t):
    dx, dy = water(p, t, 0.009, 1.5)
    return p.moved(dx, dy)


def tower(p, t):
    sky = blur(((p.b > 95) & (p.r < 75) & (p.g < 95)).astype(np.float32), 0.8)
    above = smooth(-p.y, -0.86, -0.84)
    if not hasattr(p, "cloud"):
        # The great cloud, cut out of its sky, and the sky as it is without it.
        white = (1 - sky) * (p.x < 0.36) * (p.y > 0.33) * (p.y < 0.82) * (blur((p.b > p.r + 40).astype(np.float32) * (p.light < 90), 3) < 0.9)
        stone = smooth(p.x, 0.30, 0.33) * (p.y > 0.55)
        p.cloud = np.clip(white * (1 - stone), 0, 1)
        patch = p.art[10 : int(0.24 * p.w), int(0.70 * p.w) : -10]
        tiles = np.tile(np.concatenate([patch, patch[:, ::-1]], 1), (12, 3, 1))
        p.blue = np.concatenate([tiles[: patch.shape[0]], tiles[: patch.shape[0]][::-1]] * 5)[: p.h, : p.w]
        box = (slice(int(0.33 * p.w), int(0.60 * p.w)), slice(0, int(0.34 * p.w)))
        p.cut, p.cutmask = p.art[box], p.cloud[box] * smooth(-p.py[box] - 0.03 * p.w * np.sin(p.x[box] * 60), -0.60 * p.w, -0.50 * p.w)
    out = p.art.copy()
    front = 1 - np.clip(sky + p.cloud, 0, 1)
    out = over(out, p.blue, np.clip(sky + p.cloud, 0, 1) * above)
    for size, top, copies, turns, flip, start in ((0.66, 0.03, 2, 1, False, 0.1), (0.34, 0.27, 2, 1, True, 0.62), (0.26, 0.13, 3, 1, True, 0.35), (0.48, 0.40, 2, 1, True, 0.45)):
        ch, cw = (round(v * size) for v in p.cut.shape[:2])
        cut, mask = cv2.resize(p.cut, (cw, ch), interpolation=cv2.INTER_AREA), cv2.resize(p.cutmask, (cw, ch), interpolation=cv2.INTER_AREA)
        if flip:
            cut, mask = cut[:, ::-1], mask[:, ::-1]
        round_trip = p.w + 1.6 * cw
        for k in range(copies):
            at = (((k + t * turns) / copies + start) % 1) * round_trip - 1.3 * cw
            shift = np.float32([[1, 0, at], [0, 1, top * p.w]])
            here = cv2.warpAffine(cut.copy(), shift, (p.w, p.h), flags=cv2.INTER_LINEAR)
            seen = cv2.warpAffine(mask.copy(), shift, (p.w, p.h), flags=cv2.INTER_LINEAR)
            out = over(out, here, seen * (1 - front) * above)
    puff = blur(noise(p.shape, 9, 3), 4)
    rolling = p.moved(0.006 * p.ripple(t, [(6, 7, 1, 1, puff)]), 0.007 * p.ripple(t, [(5, -8, 1, 1, puff + 0.3)]))
    seen = cv2.remap(p.cloud, p.px, p.py, cv2.INTER_LINEAR)
    out = over(out, rolling, blur(seen, 1) * above)
    # Wind in the poppies and the trees, and light on the pools.
    grass = blur(((p.g > p.b + 15) | (p.r > p.g + 60)).astype(np.float32) * (p.y > 1.0) * (abs(p.x - 0.66) > 0.13), 5)
    wind = p.ripple(t, [(1.6, 2.2, 2, 1, 0), (3.7, -1.5, 3, 0.4, 0.2)])
    out = over(out, p.moved(0.006 * wind, 0.0015 * wind), grass)
    pool = blur(((p.b > 120) & (p.r < 90)).astype(np.float32) * (p.y > 0.88) * (p.y < 1.4), 2)
    glint = p.ripple(t, [(4, 60, 2, 1, noise(p.shape, 8, 5)), (-6, 95, 3, 1, 0)])
    return out + (pool * 34 * np.maximum(glint - 0.5, 0))[..., None]


def river(p, t):
    side = round(p.w / 21)
    pale = blur(((p.light > 135) & (p.span < 40)).astype(np.float32), 7)
    drift = 0.02 + 0.008 * noise(p.shape, 6, 2)
    clouds = p.flowing(t, drift, 0.004 + 0 * drift, 1)
    out = over(p.art, clouds, np.clip(pale * 1.6, 0, 1))
    stream = blur(((p.b > p.g + 14) & (p.b > p.r + 40) & (p.y > 0.35)).astype(np.float32), 1.6)
    along = p.y * 9 + 0.8 * np.sin(p.y * 24) + 0.35 * noise(p.shape, 40, 8)
    run = np.sin(TAU * (along - 3 * t)) * 0.5 + 0.5
    out = out + (stream * (run**4) * 95)[..., None] * np.float32([1.0, 0.86, 0.6])
    # The squares it is laid in come and go: each shows its neighbour's weather for a while.
    when = cells(p.shape, side, 11)
    chosen = (cells(p.shape, side, 12) < 0.34) * (p.y > 0.24)
    up = smooth(np.cos(TAU * (t + when)), 0.45, 0.8) * chosen
    return over(out, np.roll(clouds, (side * 2, side * 3), (0, 1)), up)


def shore(p, t):
    edge = 0.26 + 0.10 * np.sin(p.y * 4.2 + 0.6) + 0.28 * smooth(p.y, 0.35, 1.3)
    near = np.exp(-(((p.x - edge) / 0.17) ** 2))
    wash = p.ripple(t, [(3, 5, 1, 1, 0.3 * noise(p.shape, 6, 4)), (6, -9, 2, 0.5, 0)])
    out = p.moved(near * 0.017 * wash, near * 0.008 * p.ripple(t, [(4, 7, 1, 1, 0.25)]))
    # The columns of code run down into the sea.
    side = round(p.w / 70)
    lane = cells(p.shape, side, 21)[0][None].repeat(p.h, 0)
    sea = smooth(p.x, 0.36, 0.5) * smooth(-p.light, -75, -45)
    fall = (p.y * 2.2 - (1 + np.floor(lane * 2)) * t + lane * 7) % 1
    glyph = (cells(p.shape, max(3, side // 3), 22) > 0.45).astype(np.float32)
    band = blur(out, 1)
    streak = np.maximum(0, 1 - (1 - fall) * 3.2) ** 1.6 * (lane > 0.38) * glyph * sea
    out = out + streak[..., None] * np.float32([235, 150, 95]) * (0.35 + 0.65 * smooth(p.x, 1.05, 0.4))[..., None]
    dark = blur((p.light < 70).astype(np.float32), 2) * smooth(-abs(p.x - edge - 0.05), -0.16, -0.08)
    blink = cells(p.shape, side, 23)
    lit = smooth(np.sin(TAU * (2 * t + blink)), 0.3, 0.9) * dark
    return np.clip(out, 0, 255) + (band * lit[..., None] * 1.5)


def agate(p, t):
    stone = smooth(-(p.x - 0.42 - 0.20 * p.y - 0.05 * np.sin(p.y * 7)), -0.02, 0.10)
    swell = p.ripple(t, [(5, 2.5, 1, 1, 0.5 * noise(p.shape, 5, 6)), (9, -4, 2, 0.4, 0)])
    out = p.moved(stone * 0.009 * swell, stone * 0.006 * swell)
    # Current along the gold and the traces, out from the stone.
    fine = np.clip(p.light - blur(p.light, 5), 0, 60) / 60
    warm = smooth(p.r - p.b, 18, 60)
    away = p.x - 0.42 - 0.20 * p.y
    pulse = (0.5 + 0.5 * np.sin(TAU * (away * 3.2 - 2 * t + 0.35 * noise(p.shape, 7, 9)))) ** 5
    board = 1 - stone
    glow = fine * pulse * (0.4 + 0.6 * np.maximum(warm, board))
    out = out + (glow * 150)[..., None] * np.float32([0.45, 0.85, 1.0]) + blur(glow, 5)[..., None] * np.float32([60, 150, 190])
    lamp = cells(p.shape, round(p.w / 46), 31)
    on = (lamp > 0.955) * smooth(np.sin(TAU * (2 * t + lamp * 40)), 0.2, 0.7) * board
    return out + blur(on, 2)[..., None] * np.float32([70, 190, 120])


def meadow(p, t):
    grass = blur(((p.g > p.b + 12) | ((p.light < 60) & (p.y > 0.72))).astype(np.float32) * (p.y > 0.60), 2)
    person = np.exp(-(((p.x - 0.52) / 0.24) ** 4) - (((p.y - 0.90) / 0.24) ** 4))
    wind = p.ripple(t, [(1.2, 1.6, 2, 1, 0.15 * noise(p.shape, 4, 7)), (3.1, -1, 3, 0.35, 0.3)])
    out = over(p.art, p.moved(0.011 * wind, 0.003 * wind), grass * (1 - 0.92 * person))
    gust = smooth(p.ripple(t, [(1.2, 1.6, 2, 1, 0.12)]), 0.3, 1)
    out = out * (1 + 0.24 * gust * grass * (1 - person))[..., None]
    sky = (1 - grass) * smooth(-p.y, -0.68, -0.60)
    weave = p.flowing(t, 0.05, 0)
    out = over(out, blur(p.art, 12) + (weave - blur(weave, 12)) * 2.2, sky)
    glass = smooth(-np.maximum(abs(p.x - 0.757) / 0.055, abs(p.y - 0.812) / 0.058), -1.05, -0.85) * (p.b > p.r + 30)
    line = (0.5 + 0.5 * np.sin(TAU * (p.y * 60 - 4 * t))) * 0.4 + (np.sin(TAU * (p.y * 7 - 2 * t)) > 0.75) * 0.8
    return out + (glass * line * 80)[..., None]


def moon(p, t):
    petal = blur(((p.r > p.b + 45) & (p.b > 70) & (p.r > p.g + 60)).astype(np.float32), 6)
    disc = np.hypot(p.x - 0.64, p.y - 0.80)
    sway = p.ripple(t, [(0.9, 0.8, 1, 1, 0), (2.1, -1.3, 2, 0.4, 0.2)])
    near = np.clip(petal * 1.5, 0, 1)
    out = p.moved(0.013 * sway * blur(near, 14), 0.006 * sway * blur(near, 14))
    weave = smooth(-disc, -0.33, -0.315)
    drift = p.flowing(t, 0.02, 0.012)
    air = (1 - weave) * (1 - blur(near, 3)) * (p.y < 1.25)
    ring = np.sin(TAU * (disc * 5 - 2 * t))
    out = over(out, drift, air * 0.8) * (1 + 0.16 * ring * air + 0.10 * weave * np.sin(TAU * t))[..., None]
    if not hasattr(p, "blossom"):
        y0, x0 = int(1.105 * p.w), int(0.40 * p.w)
        box = (slice(int(0.955 * p.w), int(1.09 * p.w)), slice(int(0.565 * p.w), int(0.70 * p.w)))
        side = box[0].stop - box[0].start
        yy, xx = np.mgrid[-1 : 1 : side * 1j, -1 : 1 : side * 1j]
        p.blossom, p.bloom = p.art[box][:side, :side], (smooth(-np.hypot(xx * 1.7, yy), -1, -0.85)).astype(np.float32)[:, : p.art[box].shape[1]]
    for k in range(9):  # Petals let go and fall right through.
        rng = np.random.default_rng(100 + k)
        fall = (t + rng.random()) % 1
        size, spin = rng.uniform(0.35, 0.62), rng.choice([-1, 1])
        x = rng.uniform(0.0, 0.95) + 0.10 * np.sin(TAU * (fall + rng.random())) + 0.12 * fall
        y = -0.12 + fall * (p.h / p.w + 0.24)
        turn = cv2.getRotationMatrix2D((p.blossom.shape[1] / 2, p.blossom.shape[0] / 2), 360 * spin * fall + 50 * k, size)
        turn[:, 2] += [x * p.w - p.blossom.shape[1] / 2, y * p.w - p.blossom.shape[0] / 2]
        out = over(out, cv2.warpAffine(p.blossom.copy(), turn, (p.w, p.h)), cv2.warpAffine(p.bloom, turn, (p.w, p.h)))
    return out


def offline(p, t):
    leaves = blur(((p.y > 0.90) & ~((p.b > p.r + 25) & (p.b > p.g + 10))).astype(np.float32), 5)
    figure = np.exp(-(((p.x - 0.52) / 0.36) ** 6) - (((p.y - 1.30) / 0.40) ** 6))
    wind = p.ripple(t, [(1.4, 1.8, 2, 1, 0.2 * noise(p.shape, 5, 5)), (3.3, -1.4, 3, 0.4, 0.3)])
    out = over(p.art, p.moved(0.012 * wind, 0.004 * wind), leaves * (1 - 0.9 * figure))
    sky = smooth(-p.y, -0.92, -0.80) * (p.b > p.r + 30)
    weave = p.flowing(t, 0.05, 0.01)
    out = over(out, blur(p.art, 9) + (weave - blur(weave, 9)) * 1.7, blur(sky, 2))
    glass = smooth(-np.maximum(abs(p.x - 0.535 - 0.05 * (p.y - 0.98)) / 0.10, abs(p.y - 0.99) / 0.105), -1.0, -0.9) * (p.light < 60)
    words = (np.abs(p.x - 0.475) < 0.05) & (np.abs(p.y - 0.921) < 0.018)
    out = out * np.where(words & ((2 * t) % 1 > 0.6), 0.25, 1)[..., None]
    scan = (np.sin(TAU * (p.y * 55 - 5 * t)) * 0.5 + 0.5) * 0.35 + smooth(np.sin(TAU * (p.y * 3.2 - 1 * t)), 0.86, 1)
    return out + (glass * scan)[..., None] * np.float32([105, 45, 22])


def street(p, t):
    cx, cy = 0.55, 0.56
    dx, dy = p.x - cx, p.y - cy
    far = np.hypot(dx, dy)
    wave = blur(((p.y > 0.24) & (p.y < 1.30) & (p.x > 0.17)).astype(np.float32) * ((p.g > p.b) | (p.light > 185)), 9)
    ring = np.exp(-(((far - 0.29) / 0.17) ** 2)) * (p.y < 0.86)
    curl = p.flowing(t, -dy * 0.20 * ring, dx * 0.20 * ring)
    out = over(p.art, curl, np.clip(wave * ring * 1.6, 0, 1))
    low = wave * smooth(p.y, 0.72, 0.84)
    row = cells(p.shape, 6, 41)[:, :1]
    out = over(out, p.flowing(t, 0.05 + 0.16 * row + 0 * p.x, 0 * p.x), low)
    side = round(p.w / 46)
    when = cells(p.shape, side, 42)
    spray = np.exp(-(((far - 0.24) / 0.12) ** 2)) * (cells(p.shape, side, 43) < 0.4) * (p.y < 0.95)
    up = smooth(np.sin(TAU * (2 * t + when)), 0.1, 0.8) * spray
    return out + (up * 85)[..., None]


def tiles(p, t):
    side = max(6, round(p.w / 84))
    when, kind = cells(p.shape, side, 51), cells(p.shape, side, 52)
    far = np.hypot(p.x - 0.42, p.y - 0.58)
    beat = np.sin(TAU * (far * 3.4 - 2 * t + 0.10 * when))
    colour = smooth(p.span, 40, 110)
    out = p.art * (1 + 0.55 * beat * colour)[..., None]
    marks = (1 - colour) * smooth(p.light, 70, 130)
    twist = p.moved(0.006 * np.sin(TAU * (t + when)) , 0.006 * np.cos(TAU * (t + when)))
    out = over(out, twist, blur((p.light < 60).astype(np.float32), 5) * 0.9 * (1 - colour))
    # Squares trade places with the ones beside them, and come back.
    swap = smooth(np.sin(TAU * (t + when)), 0.35, 0.6) * (kind < 0.30)
    out = over(out, np.roll(p.art, side * 3, 1), swap)
    return out + (marks * np.maximum(beat, 0) * 60)[..., None]


def crossing(p, t):
    solid = smooth(p.y, 0.62, 0.70)
    lump = noise(p.shape, 7, 61)
    dx = 0.030 * lump + 0.012
    paint = p.flowing(t, dx, 0.030 * noise(p.shape, 6, 62))
    out = over(p.art, paint, (1 - solid) * blur((p.light > 34).astype(np.float32), 9))
    # The crowd shifts on its feet, and the signs come on and go off.
    crowd = np.exp(-(((p.y - 0.63) / 0.05) ** 2))
    step = p.ripple(t, [(14, 0, 2, 1, 0.4 * noise(p.shape, 20, 63)), (-23, 2, 3, 0.6, 0)])
    out = over(out, p.moved(0.004 * step, 0.003 * abs(step)), crowd)
    lamp = blur((p.span > 60).astype(np.float32), 1.5)
    out = out * (1 + 0.8 * lamp * np.sin(TAU * (2 * t + noise(p.shape, 16, 64))))[..., None]
    band = cells(p.shape, round(p.w / 40), 65)[:, :1]
    jolt = (band > 0.84) * smooth(np.sin(TAU * (2 * t + band * 9)), 0.55, 0.75)
    return over(out, p.moved(0.05 * (band - 0.92) * 12 * jolt + 0 * p.x, 0 * p.x, out.astype(np.float32)), np.broadcast_to(jolt, p.shape))


def inward(p, t, cx, cy, how_far, keep=None):
    """Always walking in: the picture grows about where its lines meet, and hands over to one that has not yet."""
    frames = []
    for a in (t % 1, (t + 0.5) % 1):
        grown = how_far ** (a - 0.5)
        frames.append(cv2.remap(p.art, (cx + (p.x - cx) / grown) * p.w, (cy + (p.y - cy) / grown) * p.w, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT))
    share = smooth(abs(2 * (t % 1) - 1), 0.25, 0.75)
    return frames[0] * (1 - share) + frames[1] * share


def torii(p, t):
    cx, cy = 0.345, 1.18
    far = np.hypot((p.x - cx) * 1.3, p.y - cy)
    beat = (0.5 + 0.5 * np.sin(TAU * (np.log(far + 0.03) * 1.9 - 2 * t))) ** 3
    out = p.art * (0.90 + 0.42 * beat)[..., None]
    pool = blur(((p.light > 165) & (p.span < 50) & (p.y > 1.2)).astype(np.float32), 1.5)
    glint = p.ripple(t, [(7, 40, 2, 1, noise(p.shape, 9, 71)), (-9, 66, 3, 1, 0)])
    out = over(out, p.moved(0.012 * glint, 0 * glint), blur(pool, 4))
    return out + (blur((p.light > 235).astype(np.float32) * (far < 0.12), 9) * (60 + 60 * np.sin(TAU * t)))[..., None]


def hall(p, t):
    cx, cy = 0.49, 0.72
    square = np.maximum(abs(p.x - cx), abs(p.y - cy) * 0.72)
    beat = (0.5 + 0.5 * np.sin(TAU * (np.log(square + 0.012) * 1.5 - 2 * t))) ** 3
    deep = smooth(square, 0.40, 0.26)
    out = p.art * (0.86 + 0.40 * beat)[..., None]
    stone = blur(((p.b > p.r + 4) & (p.light > 55) & (p.light < 150)).astype(np.float32), 3)
    slow = p.flowing(t, 0.02 * noise(p.shape, 6, 81), 0.02 * noise(p.shape, 6, 82))
    return over(out, slow * (0.86 + 0.40 * beat)[..., None], stone * 0.7 * (1 - deep * 0.6))


# The rest have a loop of their own, supplied with the picture, in which only
# something small moves. What follows moves the picture under it: `p.art` is the
# supplied frame of the moment.


def grain(p, toward, by):
    """The way the picture's own lines run at each point, taken whichever way is nearer to `toward`."""
    if not hasattr(p, "lines"):
        grey = blur(p.light, 1)
        gx, gy = cv2.Sobel(grey, cv2.CV_32F, 1, 0), cv2.Sobel(grey, cv2.CV_32F, 0, 1)
        xx, yy, xy = (blur(v, by) for v in (gx * gx, gy * gy, gx * gy))
        angle = 0.5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2
        dx, dy = np.cos(angle), np.sin(angle)
        way = np.where(dx * toward[0] + dy * toward[1] < 0, -1, 1)
        p.lines = blur(dx * way, by), blur(dy * way, by)
    return p.lines


def ridges(p, t):
    bend = 0.3 * noise(p.shape, 4, 4)
    dy = p.ripple(t, [(1.4, 2.2, 1, 1, bend), (-2.6, 3.1, 1, 0.6, bend * 2)])
    return p.moved(0.007 * p.ripple(t, [(1.1, 1.7, 1, 1, bend + 0.25)]), 0.016 * dy)


def palms(p, t):
    height = smooth(-p.y, -1.75, -0.75)
    lean = p.ripple(t, [(0.7, 0.5, 1, 1, 0), (4, 2, 2, 0.3, 0.2)])
    rustle = p.ripple(t, [(16, 7, 3, 1, 0), (-11, 19, 2, 0.8, 0.4)])
    return p.moved((0.014 * lean + 0.0022 * rustle) * height, 0.0022 * rustle * height)


def rail(p, t):
    dx, dy = grain(p, (1, 1), 7)
    return p.flowing(t, 0.055 * dx, 0.055 * dy)


def orbit(p, t):
    dx, dy = grain(p, (-1, 1), 6)
    return p.flowing(t, 0.07 * dx, 0.07 * dy)


def contact(p, t):
    bend = 0.25 * noise(p.shape, 3, 6)
    out = p.moved(0.010 * p.ripple(t, [(0.8, 1.1, 1, 1, bend)]), 0.012 * p.ripple(t, [(1.2, 0.7, 1, 1, bend + 0.25)]))
    # Now and then a band of it slips sideways, as parts of it already have.
    band = np.floor(p.y * 26)
    pick = np.random.default_rng(3).random(80)[band.astype(int)]
    slip = (pick > 0.8) * smooth(np.sin(TAU * (t + pick * 7)), 0.72, 0.78)
    return p.moved(0.035 * slip * np.sign(pick - 0.9), 0, out)


def paint(p, t):
    turn = noise(p.shape, 5, 8)
    return p.flowing(t, 0.030 * np.sin(2.4 * turn), 0.034 * np.cos(2.4 * turn))


def wires(p, t):
    slack = smooth(abs(p.x - 0.62), 0.02, 0.4)
    bend = 0.3 * noise(p.shape, 4, 2)
    swing = p.ripple(t, [(1.2, 0.8, 1, 1, bend), (2.7, -1.6, 2, 0.4, bend)])
    return p.moved(0.006 * swing * (0.35 + slack), 0.017 * swing * (0.2 + slack))


def dusk(p, t):
    sky = smooth(-p.y, -0.50, -0.46) * smooth(p.x, 0.22, 0.34) * smooth(-p.x, -0.84, -0.72)
    sea = smooth(p.y, 0.525, 0.54) * smooth(-p.y, -0.70, -0.66)
    palm = 1 - smooth(p.x, 0.2, 0.3) * smooth(-p.x, -0.88, -0.78)
    out = over(p.art, p.flowing(t, 0.07, 0), sky)
    dx = p.ripple(t, [(3, 26, 1, 1, 0), (-5, 44, 2, 0.6, 0.3)])
    dy = p.ripple(t, [(4, 18, 1, 1, 0.1), (-7, 31, 2, 0.5, 0)])
    out = over(out, p.moved(0.011 * dx, 0.0055 * dy) * (1 + 0.16 * np.maximum(dy, 0))[..., None], sea)
    lean = p.ripple(t, [(1, 1, 1, 1, 0), (9, 6, 2, 0.3, 0.2)]) * smooth(-p.y, -0.62, -0.2)
    return over(out, p.moved(0.009 * lean, 0.003 * lean), palm * (1 - sea))


def signal(p, t):
    out = p.art
    # The screens and the moving walkway: left, top, right, foot, and which way each runs.
    for x0, y0, x1, y1, dx, dy in (
        (0.03, 0.17, 0.165, 0.56, 0, -0.10),
        (0.17, 0.17, 0.27, 0.56, 0.05, 0),
        (0.655, 1.37, 0.885, 1.46, 0, 0.06),
        (0.74, 0.76, 0.99, 1.12, -0.05, 0.06),
        (0.30, 1.08, 0.50, 1.20, 0, -0.035),
        (0.62, 1.05, 0.80, 1.24, 0, -0.035),
        (0.60, 0.04, 0.70, 0.13, 0.03, 0),
    ):
        inside = smooth(p.x, x0, x0 + 0.012) * smooth(-p.x, -x1, -x1 + 0.012) * smooth(p.y, y0, y0 + 0.012) * smooth(-p.y, -y1, -y1 + 0.012)
        out = over(out, p.flowing(t, dx, dy) * 1.12, inside)
    # A light passes over all of it.
    sweep = np.maximum(p.ripple(t, [(0.55, 0.4, 1, 1, 0)]), 0) ** 6
    return out * (1 + 0.5 * sweep)[..., None]


def garden(p, t):
    # What is built stands still: the balcony, the windows behind the blossom, the wall on the right.
    house = np.maximum(smooth(p.x, 0.42, 0.5) * smooth(-p.y, -1.0, -0.92) * smooth(p.x + 2 * (0.62 - p.y), 0.5, 0.58), smooth(p.y, 0.34, 0.4) * smooth(-p.y, -0.66, -0.6))
    bend = 0.6 * noise(p.shape, 9, 5)
    wind = p.ripple(t, [(1.3, 0.9, 1, 1, bend), (3.4, -2.2, 2, 0.45, bend * 2)])
    out = over(p.art, p.moved(0.008 * wind, 0.004 * wind), 1 - house)
    pond = blur(((p.b > p.r + 60) & (p.b > p.g + 45)).astype(np.float32) * (p.y > 0.9), 2)
    glint = p.ripple(t, [(5, 42, 1, 1, bend), (-8, 65, 2, 0.8, 0)])
    return out + (pond * 60 * np.maximum(glint - 0.5, 0))[..., None]


def canopy(p, t):
    leaves = blur((p.span > 40).astype(np.float32), 5) ** 1.5
    bend = 0.5 * noise(p.shape, 8, 9)
    wind = p.ripple(t, [(1.5, 1.0, 1, 1, bend), (4.2, -2.6, 2, 0.45, bend * 2)])
    lift = p.ripple(t, [(2.1, -1.2, 1, 1, bend + 0.25)])
    return over(p.art, p.moved(0.011 * wind, 0.007 * lift), leaves)


def pine(p, t):
    """The sea rolls, the branches and the grass sway, the moon glows. The figure keeps still, and the sword straight."""
    if not hasattr(p, "sea"):
        p.sea = inside(
            p, 0.006,
            [(0.64, 1.108), (1.01, 1.108), (1.01, 1.79), (0.90, 1.79), (0.80, 1.60), (0.72, 1.49), (0.62, 1.44), (0.53, 1.34), (0.46, 1.25), (0.52, 1.215), (0.63, 1.205)],
            [(0.105, 1.12), (0.24, 1.115), (0.215, 1.27), (0.17, 1.35), (0.155, 1.46), (0.115, 1.46), (0.10, 1.30)],
        ) * smooth(p.y, 1.10, 1.13)
        p.grass = inside(p, 0.01, [(0, 1.49), (0.14, 1.52), (0.22, 1.62), (0.42, 1.68), (0.62, 1.70), (0.72, 1.80), (0, 1.80)])
        p.needles = smooth(-p.y, -0.80, -0.55) * (1 - inside(p, 0.01, [(0.91, 0), (1.01, 0), (1.01, 0.36), (0.91, 0.36)]))
        p.moon = np.exp(-(((p.x - 0.632) ** 2 + (p.y - 0.869) ** 2) / 0.085**2))
    near = smooth(p.y, 1.1, 1.6)
    swell = p.ripple(t, [(1.6, 5.0, 1, 1, 0), (-2.4, 8.0, 1, 0.5, 0.3)]) * (0.3 + near)
    sea = p.flowing(t, -0.030 - 0.035 * near, 0.004 + 0.012 * near)
    p.art, still = sea, p.art
    sea = p.moved(0.008 * swell + 0.004 * p.ripple(t, [(3, 24, 2, 1, 0)]), 0.009 * swell)
    p.art = still
    out = over(still, sea, p.sea)
    wind = p.ripple(t, [(0.9, 0.6, 1, 1, 0), (2.6, -1.4, 2, 0.4, 0.2)])
    rustle = p.ripple(t, [(13, 8, 3, 1, 0), (-17, 11, 2, 0.7, 0.4)])
    out = over(out, p.moved((0.010 * wind + 0.002 * rustle), 0.004 * wind + 0.002 * rustle), p.needles)
    blades = p.ripple(t, [(3.2, 1, 2, 1, 0), (9, 4, 3, 0.4, 0.3)])
    out = over(out, p.moved(0.007 * blades, 0.001 * blades), p.grass)
    glow = p.moon * (0.55 + 0.45 * np.sin(TAU * t))
    return out + glow[..., None] * np.float32([8, 24, 110])


def cove(p, t):
    """The supplied surf, with the cloud drifting behind the headland. The boats and the rocks keep still."""
    if not hasattr(p, "still"):
        p.still = cv2.imread(str(OUT / "cove.webp")).astype(np.float32)
        headland = inside(p, 0.003, [(0.28, 0.68), (0.36, 0.645), (0.47, 0.60), (0.60, 0.53), (0.72, 0.485), (0.86, 0.475), (0.92, 0.44), (1.01, 0.41), (1.01, 0.68)])
        p.sky = smooth(-p.y, -0.665, -0.655) * smooth(p.y, 0.10, 0.25) * (1 - headland)
        # The sky as it is behind the headland, so that what drifts there is cloud.
        behind = cv2.dilate((headland > 0.02).astype(np.uint8), np.ones((9, 9)))
        p.air = cv2.inpaint(p.still.astype(np.uint8), behind, 5, cv2.INPAINT_TELEA).astype(np.float32)
        p.boats = inside(p, 0.01, [(0.34, 1.42), (0.90, 1.40), (1.01, 1.45), (1.01, 1.80), (0, 1.80), (0, 1.63), (0.30, 1.56), (0.36, 1.50)], [(0.78, 1.30), (1.01, 1.28), (1.01, 1.45), (0.88, 1.38)])
    film, p.art = p.art, p.still
    out = over(film, p.still, p.boats)
    bend = 0.3 * noise(p.shape, 5, 7)
    billow = p.ripple(t, [(2.2, 1.5, 1, 1, bend)]), p.ripple(t, [(1.7, -2.4, 1, 1, bend + 0.25)])
    out = over(out, p.moved(0.030 * np.sin(TAU * t) + 0.007 * billow[0], 0.007 * billow[1], p.air), p.sky)
    sea = smooth(p.y, 0.675, 0.69) * smooth(-p.y, -0.88, -0.84)
    glint = np.maximum(p.ripple(t, [(3, 38, 2, 1, 0.8 * noise(p.shape, 14, 4)), (-5, 57, 3, 0.8, noise(p.shape, 6, 3))]) - 1.25, 0)
    p.art = film
    return out + (sea * 110 * glint)[..., None]


def supplied(name, size):
    """The frames of the loop that came with a picture, as scripts/make-loops.py rebuilds them."""
    spec = importlib.util.spec_from_file_location("loops", Path(__file__).with_name("make-loops.py"))
    loops = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loops)
    trim = loops.TRIM
    frames = []
    for frame, each in loops.rebuild(name):
        top = round(frame.shape[0] * loops.TOP.get(name, 0))
        cut = loops.resize(frame[top + trim : -trim, trim:-trim], size)
        frames.append(np.clip(cut[..., ::-1], 0, 255).astype(np.uint8))
    return frames, each / 1000 * len(frames)


def save(raw, w, h, path, webm, mp4):
    """Frames to a video in both formats. The last two are how hard to press each."""
    take = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", str(RATE), "-i", "-"]
    take += ["-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"]
    take += ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-g", "999"]
    kinds = {
        "webm": ["-c:v", "libvpx-vp9", "-crf", str(webm), "-b:v", "0", "-row-mt", "1", "-cpu-used", "3"],
        "mp4": ["-c:v", "libx264", "-crf", str(mp4), "-preset", "slow", "-movflags", "+faststart"],
    }
    for kind, how in kinds.items():
        out = path.with_name(f"{path.name}.{kind}")
        subprocess.run([*take, *how, str(out)], input=raw, check=True)
        print(f"{out.name}  {w}x{h}  {out.stat().st_size / 1000:.0f} kB", flush=True)


SECONDS = dict(tower=8, river=6, moon=8, pine=6, meadow=5, offline=5, shore=6, torii=4, hall=4)
# How often a supplied loop goes round while the rest of the picture goes round once.
TURNS = dict(cove=4)
# How much harder to press the ones that are all fine detail.
COARSER = dict(garden=3, harbour=5, canal=9, ridges=9, rail=4, tower=6, tiles=6, agate=4, moon=4, reeds=3, meadow=3, river=2, shore=2)

if __name__ == "__main__":
    SUPPLIED = [canopy, contact, cove, dusk, garden, orbit, paint, palms, rail, ridges, signal, wires]
    ALL = [agate, canal, crossing, hall, harbour, meadow, moon, offline, reeds, river, shore, street, tiles, torii, tower, pine, *SUPPLIED]
    chosen = [f for f in ALL if f.__name__ in sys.argv[1:]] or ALL
    for make in chosen:
        name = make.__name__
        p = Picture(name)
        w, h = p.w // 2 * 2, p.h // 2 * 2
        film, seconds = supplied(name, (p.w, p.h)) if make in SUPPLIED else (None, SECONDS.get(name, 5))
        turns = TURNS.get(name, 1)
        count = round(seconds * turns * RATE)
        raw = bytearray()
        for k in range(count):
            if film:
                p.art = film[k * turns * len(film) // count % len(film)].astype(np.float32)
            raw += np.clip(make(p, k / count)[:h, :w], 0, 255).astype(np.uint8).tobytes()
        raw = bytes(raw)
        save(raw, w, h, OUT / name, 42 + 2 * COARSER.get(name, 0), 29 + COARSER.get(name, 0))
