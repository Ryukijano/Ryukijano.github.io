import cv2
import numpy as np

from motion_kit import OUT, TAU, blur, grain, inside, noise, over, smooth

SECONDS = 7
TURNS = 5  # How often the supplied loop goes round while the rest of the picture goes round once.

# How far the snow runs down the slope before it is taken up again, in pixels, and how often in the loop.
RUN = 56
RUNS = 3


def specks(p, where, size, low, seed):
    """The small bright specks inside `where`, each with a number of its own."""
    ring = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))
    seen = smooth(cv2.morphologyEx(p.light, cv2.MORPH_TOPHAT, ring), low, 2.5 * low) * where
    _, name, facts, _ = cv2.connectedComponentsWithStats((seen > 0.1).astype(np.uint8))
    return seen * (facts[:, 4] < 45)[name], np.random.default_rng(seed).random((len(facts), 2)).astype(np.float32)[name]


def blossom_parts(p):
    shape = lambda soft, *corners: inside(p, soft, *(np.float32(c) / p.w for c in corners))
    # The snow: what is white or blue inside a rough outline of it.
    rough = shape(0.002, [(215, 384), (250, 396), (294, 398), (375, 407), (417, 414), (467, 438), (508, 461), (554, 480), (579, 493), (617, 512), (667, 541), (745, 564), (745, 676), (667, 660), (583, 634), (505, 618), (488, 598), (470, 577), (492, 571), (486, 560), (462, 552), (433, 543), (380, 522), (335, 502), (372, 500), (345, 484), (322, 468), (296, 452), (262, 430), (262, 412), (240, 404), (215, 394)])
    pale = ((p.light > 72) | (p.b > p.r + 12)) & (p.r < p.g + 28) & (p.r < p.b + 52)
    p.snow = blur(cv2.morphologyEx(pale.astype(np.float32), cv2.MORPH_CLOSE, np.ones((5, 5))), 0.8) * rough
    # Its broad folds, and the strokes on them that run down.
    p.folds = blur(p.art * p.snow[..., None], 5) / np.maximum(blur(p.snow, 5), 0.02)[..., None]
    p.strokes = (p.art - p.folds) * p.snow[..., None]
    # Where each point of it was, four pixels at a time, up the slope and down.
    dx, dy = grain(p, (1, 0.6), 5)
    size = np.maximum(np.hypot(dx, dy), 1e-3)
    p.down = dx, dy = dx / size, dy / size
    p.path = {}
    for way in (-1, 1):
        x, y = p.px.copy(), p.py.copy()
        for k in range(RUN // 2 + 5):
            if k % 4 == 0:
                p.path[way * k // 4] = np.dstack([x - p.px, y - p.py])
            x, y = (a + way * cv2.remap(d, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for a, d in ((x, dx), (y, dy)))
    # What the wind moves: the blossom most, the moss and the far field less. The rabbit sits where nothing does.
    pink = ((p.r > p.g + 38) & (p.r > p.b + 12)).astype(np.float32)
    p.bloom = smooth(blur(cv2.dilate(blur(pink, 2.5), np.ones((9, 9))), 5), 0.10, 0.45)
    moss = ((p.g > p.b + 18) & (p.r < p.g + 30) & (p.y > 0.55)).astype(np.float32) * (1 - shape(0.004, [(570, 480), (745, 480), (745, 580), (667, 548)]))
    p.field = shape(0.008, [(600, 503), (660, 496), (745, 494), (745, 556), (667, 533)])
    calm = 1 - np.exp(-((np.hypot((p.px - 449) / 30, (p.py - 583) / 29)) ** 8))
    p.sway = np.maximum(p.bloom, 0.6 * smooth(blur(moss, 5), 0.15, 0.6)) * calm * (0.75 + 0.9 * smooth(p.y, 0.6, 1.35))
    p.sway *= smooth(np.minimum(p.px, p.w - p.px), -8, 44)  # Nothing is drawn in from outside the frame.
    # Low on the right the blossom stands before the snow, which there goes with it and does not swell.
    p.front = shape(0.016, [(478, 590), (500, 596), (583, 612), (667, 638), (760, 655), (760, 720), (478, 720)])
    p.heave = smooth(blur(p.snow, 8), 0.0, 0.6) * (1 - p.front) * calm * smooth(p.w - p.px, -8, 48)
    # And less along the bank on the left, where the flowers are close, and where the trees come down to it.
    bank = np.float32([(255, 408), (262, 430), (296, 452), (345, 484), (366, 500), (433, 543), (486, 560), (488, 598)])
    p.heave *= 1 - 0.65 * shape(0.008, np.vstack([bank + (-16, 14), (bank + (9, -9))[::-1]]), [(545, 470), (600, 482), (640, 512), (610, 530), (560, 505)])
    p.sky = shape(0.014, [(-20, -20), (760, -20), (760, 432), (640, 430), (560, 434), (515, 442), (470, 420), (417, 398), (300, 380), (215, 366), (0, 385)])
    p.sky *= smooth(np.minimum(p.px, p.w - p.px), 0, 50)
    p.cloud = p.sky * shape(0.035, [(-20, -20), (180, -20), (190, 100), (330, 110), (380, 180), (400, 300), (480, 350), (560, 400), (560, 470), (-20, 470)])
    p.high = shape(0.02, [(-20, -20), (760, -20), (760, 60), (560, 110), (330, 150), (190, 130), (190, -20)])
    # Snow in the air over the slope, and the stars.
    air = shape(0.01, [(-10, 215), (130, 235), (240, 330), (400, 395), (500, 445), (520, 472), (470, 440), (417, 412), (294, 396), (230, 382), (190, 404), (70, 398), (-10, 418)])
    p.flakes, p.flake = specks(p, air * (p.r < p.g + 25), 9, 12, 4)
    p.stars, p.star = specks(p, p.high * (p.light > 90), 9, 26, 5)
    opened = cv2.morphologyEx(p.art, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    bare = over(p.art, blur(opened, 0.8), np.clip(1.6 * blur(np.maximum(p.flakes, p.stars), 1), 0, 1))
    # The ground and the sky, carried on a little way under the edge of the snow.
    rest = 1 - np.clip(1.5 * blur(p.snow, 1.2), 0, 1)
    p.ground = over(blur(bare * rest[..., None], 3) / np.maximum(blur(rest, 3), 1e-3)[..., None], bare, rest)
    # Two petals and two whole flowers to carry, cut from the foreground.
    p.loose = []
    for x, y, r in ((505, 921, 8), (138, 919, 8), (508, 912, 17), (69, 897, 17)):
        cut = p.art[y - r : y + r + 1, x - r : x + r + 1]
        far = np.hypot(*(np.mgrid[-r : r + 1, -r : r + 1] / r))
        full = smooth(cut[..., 2], 120, 165) * smooth(-far, -1, -0.85)
        heart = smooth(-far, -0.30, -0.15)
        if r < 10:  # Only the petal in the middle, not the next one's edge.
            _, part = cv2.connectedComponents((full > 0.7).astype(np.uint8), connectivity=4)
            full = full * cv2.dilate((part == part[r, r]).astype(np.float32), np.ones((3, 3)))
        plain = cut[full > 0.9].mean(0)
        full = np.maximum(full, heart)
        p.loose.append(np.dstack([over(plain, cut, np.maximum(smooth(full, 0.8, 1), heart)), blur(full, 0.5)]))


def supplied_sway(p, film):
    """How far the supplied loop has each point swayed, in pixels. Only the broad sway: a speck going by does not count."""
    grey = lambda a: cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
    seek = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    small = cv2.resize(seek.calc(grey(film), grey(p.art), None), (p.w // 8, p.h // 8), interpolation=cv2.INTER_AREA)
    calm = blur(np.dstack([cv2.medianBlur(small[..., k].copy(), 5) for k in (0, 1)]), 1.5)
    sway = cv2.resize(calm, (p.w, p.h), interpolation=cv2.INTER_CUBIC)
    return -sway[..., 0], -sway[..., 1]


def downhill(p, t):
    """The strokes on the snow, always on the way down: two sets, half a turn apart, each seen while it is near home."""
    late = 0.35 * noise(p.shape, 7, 3)
    total, power = 0, 0
    for half in (0, 0.5):
        go = (RUNS * t + half + late) % 1
        step = (0.5 - go) * RUN / 4
        x, y = p.px.copy(), p.py.copy()
        for k in range(int(np.floor(step.min())), int(np.floor(step.max())) + 2):
            near = np.maximum(1 - abs(step - k), 0)
            x, y = x + p.path[k][..., 0] * near, y + p.path[k][..., 1] * near
        x, y = np.float32(x), np.float32(y)
        share = (0.5 - 0.5 * np.cos(TAU * go)) * cv2.remap(p.snow, x, y, cv2.INTER_LINEAR) * smooth(p.w - x, 0, 12)
        total = total + cv2.remap(p.strokes, x, y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT) * share[..., None]
        power = power + share**2
    return total / np.sqrt(np.maximum(power, 0.05))[..., None]


def blossom(p, t):
    """Wind goes over the blossom in slow gusts, the snow runs down off the ridge, the cloud rolls. The rabbit sits still."""
    film = p.art
    if not hasattr(p, "snow"):
        p.still = cv2.imread(str(OUT / "blossom.webp")).astype(np.float32)
        p.art = p.still
        p.b, p.g, p.r = np.moveaxis(p.art, -1, 0)
        p.light, p.span = p.b * 0.11 + p.g * 0.59 + p.r * 0.3, p.art.max(-1) - p.art.min(-1)
        blossom_parts(p)
    p.art = p.still
    sway_x, sway_y = supplied_sway(p, film)
    lump = noise(p.shape, 6, 5)
    # A gust leans everything over as it passes; between gusts it stands up again. The quick sway is the supplied one.
    gust = smooth(p.ripple(t, [(1.25, 0.8, 2, 1, 0.10 * lump)]), -0.5, 1)
    dx = p.sway * (9.0 * (gust - 0.4) + 0.5 * sway_x)
    dy = p.sway * (3.0 * (gust - 0.4) + 0.5 * sway_y)
    dx += p.field * 4 * (gust - 0.4)
    # The folds of the snow swell and sink as they come down.
    fall = 0.86 * p.x + 0.51 * p.y
    roll = TAU * (3.4 * fall - 2 * t + 0.12 * lump)
    swell, push = 4.5 * p.heave * np.sin(roll), 4.0 * p.heave * np.cos(roll)
    snow = np.dstack([p.folds + downhill(p, t), p.snow])
    along_x, along_y = p.down[0] * push + p.down[1] * swell, p.down[1] * push - p.down[0] * swell
    snow = p.moved((dx * p.front + along_x + 0.4 * p.heave * sway_x) / p.w, (dy * p.front + along_y + 0.4 * p.heave * sway_y) / p.w, snow)
    snow[..., :3] *= (1 + 0.06 * p.heave * np.sin(roll + 1))[..., None]
    # The cloud drifts and rolls over itself.
    billow = 0.25 * noise(p.shape, 8, 6)
    dx += p.sky * 13 * np.sin(TAU * (t - 0.35 * p.y)) + p.cloud * 5 * p.ripple(t, [(5.5, 6.5, 1, 1, billow)])
    dy += p.cloud * 5 * p.ripple(t, [(6.0, -5.0, 1, 1, billow + 0.25), (3, 8, 1, 0.4, 0)])
    out = p.moved(dx / p.w, dy / p.w, p.ground) * (1 + 0.16 * (gust - 0.4) * np.maximum(p.bloom, p.field))[..., None]
    out = over(out, snow[..., :3], np.clip(snow[..., 3], 0, 1))
    # Snow blown along the slope: each flake goes a little way, fades, and sets off again.
    ink = np.dstack([p.art * p.flakes[..., None], p.flakes])
    which = np.floor(p.flake[..., 0] * 10)
    for k in range(10):
        go = (2 * t + k / 10) % 1
        shift = np.float32([[1, 0, 84 * (go - 0.5)], [0, 1, 44 * (go - 0.5) + 3 * np.sin(TAU * (go + k / 7))]])
        flakes = cv2.warpAffine(ink * (which == k)[..., None], shift, (p.w, p.h)) * smooth(min(go, 1 - go), 0, 0.25)
        out = out * (1 - flakes[..., 3:]) + flakes[..., :3]
    twinkle = 0.62 + 0.38 * np.sin(TAU * (np.floor(2 + 2.99 * p.star[..., 0]) * t + p.star[..., 1]))
    out = over(out, p.art, np.clip(1.3 * p.stars, 0, 1) * twinkle)
    # Petals let go and are carried right across, tumbling. The supplied specks are left out: they fall in jumps.
    # Each takes two loops to cross, and where it stands at the end of the first another one starts.
    for k in range(18):
        rng = np.random.default_rng(300 + k // 2)
        go = ((t + k % 2) / 2 + rng.random()) % 1
        cut = p.loose[k // 2 % 4]
        half = cut.shape[0] / 2 - 0.5
        size = rng.uniform(0.9, 1.25) * (1 if len(cut) < 20 else 0.6)
        x = -30 + go * (p.w + 60)
        y = p.h * rng.uniform(0.18, 0.80) + (go - 0.5) * rng.uniform(120, 260) + 16 * np.sin(TAU * (2 * go + rng.random()))
        spin, tip = TAU * (rng.choice([-2, -1, 1, 2]) * go + rng.random()), TAU * (rng.integers(2, 4) * go + rng.random())
        c, s, flat = np.cos(spin), np.sin(spin), 0.55 + 0.45 * abs(np.cos(tip))
        turn = np.float32([[size * c, -size * s * flat, 0], [size * s, size * c * flat, 0]])
        turn[:, 2] = np.float32([x, y]) - turn[:, :2] @ np.float32([half, half])
        petal = cv2.warpAffine(cut, turn, (p.w, p.h), flags=cv2.INTER_LINEAR)
        out = over(out, petal[..., :3], petal[..., 3])
    return out
