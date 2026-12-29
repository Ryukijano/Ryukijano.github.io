import cv2
import numpy as np

from motion_kit import TAU, blur, inside, smooth

SECONDS = 8

# How many lines go by in the loop, how many sets of stars drift, and the margin kept round the wave.
LINES = 7
STARS = 14
PAD = 40


def along(v, by):
    """Smoothed along a line, which stops at its ends."""
    return cv2.GaussianBlur(np.float32(v).reshape(-1, 1), (1, 2 * round(3 * by) + 1), by, borderType=cv2.BORDER_REPLICATE).reshape(v.shape)


def even(line, wide, spare=10, n=320):
    """A line as `n` even steps, carried on straight a little past both sides of the picture."""
    far = np.linspace(0, 1, 40)[:, None] * 90
    line = line[3:-3]  # Smoothing has pulled the very ends in.
    a, b = line[0] - line[4], line[-1] - line[-5]
    line = np.vstack([line[0] + (a / np.hypot(*a) * far)[:0:-1], line, line[-1] + (b / np.hypot(*b) * far)[1:]])
    keep = np.flatnonzero((line[:, 0] > -spare) & (line[:, 0] < wide + spare))
    line = line[keep[0] : keep[-1] + 1]
    run = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    here = np.linspace(0, run[-1], n)
    return np.stack([np.interp(here, run, line[:, k]) for k in (0, 1)], 1)


def across(line):
    """At each point of a line, one pixel towards the crest."""
    d = np.gradient(line, axis=0)
    d /= np.hypot(d[:, 0], d[:, 1])[:, None]
    return np.stack([d[:, 1], -d[:, 0]], 1)


def at(field, points):
    x, y = np.moveaxis(np.float32(points), -1, 0)
    return cv2.remap(np.float32(field), np.atleast_2d(x), np.atleast_2d(y), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT).reshape(x.shape)


def held(p, v, line):
    """What is read along a line, kept as it was where the line leaves the picture."""
    seen = np.flatnonzero((line[:, 0] > 1) & (line[:, 0] < p.w - 2) & (line[:, 1] < p.h - 2))
    return np.interp(np.arange(len(v)), seen, v[seen]) if len(seen) else v * 0 + 170


def trace(p, hole):
    """Every line of the wave, from the nearest to beyond the crest, each looked for a little past the last."""
    lines = [even(np.stack([np.arange(0, p.w, 2.0), along(960 + p.light[960:996, ::2].argmax(0), 4)], 1), p.w)]
    gap, shrink = np.full(len(lines[0]), 37.0), np.full(len(lines[0]), 0.93)
    tries = np.linspace(0.65, 1.35, 71)[:, None]
    for _ in range(62):
        last, out = lines[-1], across(lines[-1])
        guess = np.maximum(gap * shrink, 1.4)
        light = blur(at(p.light, last + out * (guess * tries)[..., None]), 0.8)
        best = (light * np.exp(-(((tries - 1) / 0.22) ** 2))).argmax(0)
        # Trusted where it stands out. Behind the surfer, and where the lines are too close to tell, it goes as the ones beside it.
        there = last + out * guess[:, None]
        sure = np.clip(np.ptp(light, 0) / 80, 0, 1) ** 2 * np.clip(guess - 2.2, 0, 1) * (abs(best - 35) < 33)
        sure = sure * (1 - np.clip(3 * at(hole, there), 0, 1)) * (there[:, 0] > 0) * (there[:, 0] < p.w - 1)
        step = (along(sure * tries[best, 0], 2.5) + 1e-3) / (along(sure, 2.5) + 1e-3)
        gap = guess * step
        shrink = np.clip(along(shrink * step, 12), 0.86, 0.99)
        lines.append(even(np.stack([along(v, 1) for v in (last + out * gap[:, None]).T], 1), p.w))
    for grow in (1.1, 1.2):  # Two more below the frame, to come up as the others climb.
        lines.insert(0, even(lines[0] - (lines[1] - lines[0]) * grow, p.w))
    return np.float32([even(line, p.w, PAD + 4) for line in lines])


def wave_lines(line, lit):
    """The lines, one wherever `line` is a whole number, running into grey where they are too close to tell apart."""
    gy, gx = np.gradient(line)
    gap = 1 / np.maximum(np.hypot(gx, gy), 1e-3)
    wide = np.minimum(1.0, 0.5 + 0.045 * gap * gap)
    light = lambda off: sum(np.exp(-(((off - k) * gap) ** 2) / wide) for k in (-2, -1, 0, 1, 2))
    clear = smooth(gap, 1.6, 2.4)
    return lit * (1 - clear + clear * light(line - np.round(line)) / light(0))


def isoline_parts(p):
    hole = inside(p, 0.002, np.float32([[(355, 598), (410, 596), (412, 612), (402, 650), (362, 684), (354, 676), (378, 640), (358, 630)]])[0] / p.w)
    lines = trace(p, hole)
    n, m = lines.shape[:2]
    tall, wide = p.h + 2 * PAD, p.w + 2 * PAD
    # The crest is where the light stops, going out from a line well inside.
    inner = lines[n - 22]
    light = blur(at(p.light, inner + across(inner) * np.arange(0, 60, 0.25)[:, None, None]), 5)
    crest = inner + across(inner) * along(held(p, (light < 50).argmax(0) / 4, inner), 3)[:, None]
    big = np.zeros((tall * 4, wide * 4), np.uint8)
    cv2.fillPoly(big, [np.int32((np.vstack([crest, [wide, tall], [-PAD, tall]]) + PAD + 0.5) * 4)], 255)
    p.wave = cv2.resize(big, (wide, tall), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    # Every pixel is given the number of its line, which grows towards the crest, how bright that line is, and how far along it lies.
    read = lambda field, line: along(held(p, at(field, line), line), 12)
    glow = np.float32([read(p.light * (1 - hole), line) / np.maximum(read(1 - hole, line), 0.02) for line in lines])
    i, j = np.meshgrid(np.arange(0, n - 1, 1 / 64, np.float32), np.arange(0, m - 1, 1 / 4, np.float32), indexing="ij")
    x, y, lit = (cv2.remap(v, j, i, cv2.INTER_LINEAR).ravel() for v in (lines[..., 0] + PAD, lines[..., 1] + PAD, glow))
    ok = (x > 0) & (y > 0) & (x < wide - 2) & (y < tall - 2)
    x, y, lit, i, j = x[ok], y[ok], lit[ok], i.ravel()[ok], j.ravel()[ok] / m
    left, top = x.astype(int), y.astype(int)

    def lay(v):  # Shared out among the four pixels round each point.
        corners = ((a, b) for a in (0, 1) for b in (0, 1))
        return sum(np.bincount((top + b) * wide + left + a, v * abs(1 - a - x + left) * abs(1 - b - y + top), tall * wide) for a, b in corners).reshape(tall, wide)

    much = np.maximum(lay(np.ones_like(x)), 1e-6)
    p.line, p.lit, p.run = (np.float32(lay(v) / much) for v in (i, lit, j))
    home = slice(PAD, PAD + p.h), slice(PAD, PAD + p.w)
    # The surfer is where a line should be and is not.
    due = wave_lines(p.line, p.lit)[home]
    near = inside(p, 0.004, np.float32([(352, 592), (418, 592), (418, 640), (372, 690), (350, 688)]) / p.w)
    p.surfer = smooth(blur(np.maximum(due - p.light, 0) * due, 1.1) / (blur(due * due, 1.1) + 30), 0.18, 0.6) * near
    # The stars, each on its own, with more of them behind the wave, taken from the sky above it.
    wave = p.wave[home]
    sky = p.light * smooth(-cv2.dilate(wave, np.ones((7, 7))), -0.5, 0)
    sky[400:780] += p.light[400:20:-1] * (cv2.erode(wave, np.ones((5, 5))) > 0.5)[400:780]
    _, p.star, facts, _ = cv2.connectedComponentsWithStats((blur(sky, 0.6) > 12).astype(np.uint8))
    rng = np.random.default_rng(12)
    group = rng.integers(0, STARS, len(facts)) + STARS * (facts[:, 4] > 11)
    group[0] = -1
    p.group, p.when = group[p.star], rng.random(len(facts))
    p.sky = sky * smooth(sky, 8, 34)


def isoline(p, t):
    """The lines climb the wave one after another while the swell rolls through it. The surfer rides it in one piece."""
    if not hasattr(p, "line"):
        isoline_parts(p)
    # As in water, each point goes round in a circle.
    rolling = [(0.75, 0.55, 1, 1, 0.0), (1.9, -0.7, 2, 0.32, 0.3)]
    dx, dy = (0.017 * p.ripple(t, [(kx, ky, n, size, start + late) for kx, ky, n, size, start in rolling]) for late in (0, 0.25))
    from_x, from_y = p.px - dx * p.w + PAD, p.py - dy * p.w + PAD
    line, lit, run, wave = (cv2.remap(v, from_x, from_y, cv2.INTER_LINEAR) for v in (p.line, p.lit, p.run, p.wave))
    weave = 0.28 * np.clip(line / 18, 0.3, 1) * np.sin(TAU * (4 * run - 2 * t + 0.04 * line))
    sheen = 1 + 0.15 * np.sin(TAU * (2 * run - 2 * t + 0.02 * line))
    lines = wave_lines(line - LINES * t + weave, lit * sheen)
    # The surfer goes with the water under the board, leans as it leans, and slides a little down the face and up again.
    x, y = 388, 640
    slide = 6 * np.sin(TAU * (t + 0.1))
    lean = np.degrees((dy[y, x + 9] - dy[y, x - 9] - dx[y + 9, x] + dx[y - 9, x]) * p.w / 36)
    turn = cv2.getRotationMatrix2D((x, y), -float(lean) - 0.35 * slide, 1)
    turn[:, 2] += dx[y, x] * p.w - 0.6 * slide, dy[y, x] * p.w + 0.8 * slide
    lines = lines * (1 - np.clip(cv2.warpAffine(p.surfer, turn, (p.w, p.h), flags=cv2.INTER_CUBIC), 0, 1))
    # Each star drifts towards the wave, goes out, and comes on again where it set off, in its own time. The large ones are nearer.
    # Falling between pixels dims them, so they are drawn brighter than they are.
    twinkling = p.sky * (1.15 + 0.42 * np.sin(TAU * (3 * t + p.when)))[p.star]
    stars = np.zeros(p.shape, np.float32)
    for k in range(2 * STARS):
        go = (t + k / STARS + 0.03 * (k // STARS)) % 1
        far = (34 if k >= STARS else 20) * (go - 0.5)
        shift = np.float32([[1, 0, far], [0, 1, 0.3 * far]])
        stars += cv2.warpAffine(twinkling * (p.group == k), shift, (p.w, p.h), flags=cv2.INTER_CUBIC) * smooth(min(go, 1 - go), 0, 0.12)
    return (stars * (1 - wave) + lines * wave)[..., None].repeat(3, -1)
