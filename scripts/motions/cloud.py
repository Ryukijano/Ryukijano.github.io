import cv2
import numpy as np

from motion_kit import OUT, TAU, blur, cells, inside, noise, over, smooth

SECONDS = 8
TURNS = 5  # How often the supplied loop goes round while the rest of the picture goes round once.
COARSER = -7


def roam(p, art, a, dx, dy):
    """Always on the way along (dx, dy), in pixels: two copies half a turn apart. `a` may differ from place to place,
    so that one hands over to the other here and there and never everywhere at once."""
    a = a % 1
    b = (a + 0.5) % 1
    share = smooth(abs(2 * a - 1), 0.25, 0.75)
    how = dict(interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    one, two = (cv2.remap(art, np.float32(p.px - dx * (k - 0.5)), np.float32(p.py - dy * (k - 0.5)), **how) for k in (a, b))
    # A blend of two is flatter than either, so its contrast is given back.
    mixed = over(one, two, share)
    soft = blur(mixed, 5)
    return soft + (mixed - soft) * (1.4 - 0.4 * abs(2 * share - 1))[..., None]


def box_at(p, x0, y0, x1, y1, soft=1.0):
    """1 in a rectangle whose edges may fall between pixels."""
    across = np.clip((p.px[0] - x0) / soft + 0.5, 0, 1) * np.clip((x1 - p.px[0]) / soft + 0.5, 0, 1)
    down = np.clip((p.py[:, 0] - y0) / soft + 0.5, 0, 1) * np.clip((y1 - p.py[:, 0]) / soft + 0.5, 0, 1)
    return np.float32(down[:, None] * across[None])


# Small squares and strips that slide on their own: left, top, right, foot; how far across and down; when.
LOOSE = (
    (292, 51, 301, 61, 14, 0, 0.1), (591, 54, 615, 72, -22, 0, 0.3), (324, 38, 361, 111, -9, 0, 0.0), (496, 86, 592, 110, 16, 0, 0.55),
    (489, 91, 496, 122, 0, 9, 0.2), (500, 126, 521, 142, 12, 0, 0.8), (511, 190, 520, 199, 10, 0, 0.35),
    (226, 213, 242, 232, -13, 0, 0.6), (251, 189, 264, 212, 0, -9, 0.15), (172, 229, 191, 246, 11, 0, 0.9), (174, 223, 181, 231, -7, 0, 0.2), (166, 254, 176, 262, -12, 0, 0.4),
    (215, 291, 225, 301, 15, 0, 0.7), (192, 349, 204, 361, -14, 0, 0.05), (597, 212, 605, 220, 12, 0, 0.5), (646, 335, 655, 346, 14, 0, 0.25),
    (607, 369, 619, 382, 0, -13, 0.75), (398, 401, 418, 413, 20, 0, 0.45), (22, 406, 32, 414, 60, 0, 0.0), (167, 405, 176, 413, 40, 0, 0.6),
)
# Bars and hairlines that lie over the clouds and stay where they are.
BARS = ((632, 233, 736, 240), (648, 390, 736, 393), (0, 362, 128, 366), (694, 240, 697, 257), (534, 250, 537, 263), (668, 229, 678, 257))
# Panes of glass that come, slide past and go: width, height, where from, how far across and down, colour taken at, how strong, when.
GLASS = (
    (92, 74, 120, 196, 74, 0, (430, 90), 0.34, 0.00),
    (58, 58, 330, 168, 62, 0, (500, 300), 0.45, 0.13),
    (120, 66, 505, 236, 96, 0, (620, 330), 0.34, 0.31),
    (48, 40, 56, 258, 56, 0, (330, 230), 0.30, 0.45),
    (34, 70, 262, 214, 0, 46, (345, 270), 0.38, 0.22),
    (70, 52, 215, 262, 84, 0, (260, 300), 0.45, 0.62),
    (26, 26, 640, 252, -40, 0, (603, 63), 0.55, 0.08),
    (104, 58, 372, 296, -70, 0, (300, 220), 0.40, 0.76),
    (40, 88, 555, 176, 34, 0, (520, 225), 0.40, 0.55),
    (30, 30, 432, 330, 56, 0, (340, 90), 0.45, 0.90),
    (54, 40, 18, 172, 60, 0, (700, 160), 0.26, 0.70),
    (76, 36, 610, 292, 58, 0, (500, 220), 0.40, 0.82),
    (72, 46, 42, 312, 78, 0, (120, 425), 0.30, 0.27),
    (22, 22, 300, 330, 70, 0, (650, 340), 0.6, 0.36),
    (18, 18, 470, 200, 60, 0, (600, 62), 0.6, 0.66),
)


def prepare_cloud(p):
    p.still = cv2.imread(str(OUT / "cloud.webp")).astype(np.float32)
    away = np.zeros(p.shape, np.uint8)
    for x0, y0, x1, y1, *_ in LOOSE + BARS:
        away[max(y0 - 3, 0) : y1 + 3, max(x0 - 3, 0) : x1 + 3] = 1
    away[256:332, 691:700] = 1  # The rest of a hairline that would bend with the cloud.
    # The picture without them, so that what is behind can move and they can slide.
    p.bare = cv2.inpaint(p.still.astype(np.uint8), away, 4, cv2.INPAINT_TELEA).astype(np.float32)
    p.gone = np.clip(blur(away, 1.2) * 2, 0, 1)
    p.bars = sum(box_at(p, *b) for b in BARS).clip(0, 1)
    # Where there is cloud and nothing built: this rolls. Between the panes it rolls less, and not at all at their edges.
    px = lambda *s: [np.float32(q) / p.w for q in s]
    left = inside(p, 0.014, *px([(-40, 60), (292, 60), (330, 100), (338, 136), (285, 150), (270, 186), (238, 186), (214, 206), (160, 212), (156, 300), (180, 310), (176, 334), (150, 342), (100, 350), (-40, 350)]))
    dark = inside(p, 0.012, *px([(98, 352), (175, 345), (172, 378), (112, 392)]))
    right = inside(p, 0.014, *px([(532, 130), (780, 130), (780, 385), (692, 385), (690, 298), (572, 298), (572, 345), (476, 350), (478, 296), (536, 282)]))
    pane = inside(p, 0.010, *px([(592, 320), (668, 320), (668, 352), (592, 352)], [(402, 292), (450, 292), (450, 368), (402, 368)], [(408, 218), (468, 218), (468, 258), (408, 258)]))
    p.free = np.clip(left + right + dark + 0.7 * pane, 0, 1)
    p.low = inside(p, 0.008, *px([(-40, 416), (140, 416), (140, 452), (-40, 452)], [(652, 396), (780, 396), (780, 452), (652, 452)]))
    # Bright heads of cloud swell over the dark folds between them.
    height = blur(cv2.cvtColor(np.uint8(p.bare), cv2.COLOR_BGR2GRAY), 9)
    gx, gy = cv2.Sobel(height, cv2.CV_32F, 1, 0) / 8, cv2.Sobel(height, cv2.CV_32F, 0, 1) / 8
    steep = np.hypot(gx, gy) + 1.2
    p.out_x, p.out_y = blur(-gx / steep, 5), blur(-gy / steep, 5)
    # Where cloud stands against blue it does not roll but billows, so that its outline is always one line.
    blue = np.uint8(blur((p.bare[..., 0] > p.bare[..., 2] + 38).astype(np.float32), 1.5) > 0.5)
    far = cv2.distanceTransform(blue, cv2.DIST_L2, 5) + cv2.distanceTransform(1 - blue, cv2.DIST_L2, 5)
    p.rim = blur(1 - smooth(far, 12, 40), 3)
    p.late = 0.5 * noise(p.shape, 9, 3) + 0.2 * noise(p.shape, 17, 4)
    # The middle is laid in squares of two sizes, and each slides in its own frame.
    big, small = cells(p.shape, 64, 5), cells(p.shape, 32, 6)
    pick = cells(p.shape, 64, 7) < 0.45
    p.tile = np.where(pick, small, big)
    p.tile_far = np.where(pick, cells(p.shape, 32, 8), cells(p.shape, 64, 9))
    p.heart = np.exp(-(((p.px - 365) / 34) ** 2) - (((p.py - 312) / 46) ** 2))
    # Threads down to the fields: what stands out from its left and right, and goes on up and down.
    fine = p.still - cv2.GaussianBlur(p.still, (0, 0), 5, sigmaY=0.1)
    p.thread = cv2.GaussianBlur(fine, (0, 0), 0.5, sigmaY=16) * (smooth(p.py, 396, 420) * smooth(-p.py, -548, -520))[..., None]
    # The land, as seen from above it: cloud shadows get smaller and slower towards the horizon.
    p.land = smooth(p.py, 456, 470)
    depth = np.maximum(p.py - 448, 1) + 26
    p.over_x, p.over_y = (p.px - 368) / depth, 5.5 * np.log(depth)
    p.patchy = 0.55 * noise(p.shape, 4, 35)
    p.near = 0.35 + 0.65 * smooth(p.py, 462, 540)
    light = blur(p.bare @ np.float32([0.11, 0.59, 0.3]), 1.5)
    p.fair = smooth(light, 60, 180) * smooth(-p.py, -455, -430)
    p.room = smooth(-light, -250, -200)  # White cloud is not to be lit until it has no shape.
    p.built = inside(p, 0.012, *px([(300, 185), (440, 185), (520, 225), (520, 280), (460, 290), (460, 400), (420, 425), (215, 425), (205, 300), (240, 240), (300, 235)])) * (1 - pane.clip(0, 1))


def drifting(p, t, wide, seed):
    """Smooth noise on the land that comes round again after `wide`, and goes that far in the loop."""
    grid = np.random.default_rng(seed).uniform(-1, 1, (36, 3)).astype(np.float32)
    grid = np.pad(grid, ((0, 0), (3, 3)), mode="wrap")
    u, v = (p.over_x / wide - t) % 1 * 3 + 2.5, p.over_y
    return cv2.remap(cv2.resize(grid, None, fx=16, fy=16, interpolation=cv2.INTER_CUBIC), np.float32(u * 16 + 8), np.float32(v * 16 + 8), cv2.INTER_LINEAR)


def cloud(p, t):
    """The cloud rolls and sets to the right, panes of it slide by at their own depths, and its shadow goes over the fields."""
    if not hasattr(p, "bare"):
        prepare_cloud(p)
    # The supplied loop leans the panes over, so it stays in the speckled heart, which has no edges to bend.
    film = over(p.bare, p.art, p.heart * (1 - p.gone))
    # The heads of cloud swell and roll, the whole bank sets to the right, and the far clouds go by low over the land.
    roll = p.free * (1 - p.rim)
    dx = roll * (22 + 22 * p.out_x)
    dy = roll * (-5 + 22 * p.out_y)
    rolling = roam(p, p.bare, 2 * t + p.late, dx, dy)
    breath = p.free * p.rim * (5 * np.sin(TAU * (t + 1.6 * p.late)) + 1.8 * np.sin(TAU * (2 * t + 3 * p.late)))
    rolling = p.moved(breath * p.out_x / p.w, breath * p.out_y / p.w, np.float32(rolling))
    out = over(film, rolling, np.clip(p.free * 6, 0, 1))
    out = over(out, roam(p, p.bare, t + p.late, 18 * p.low, 0 * p.low), np.clip(p.low * 6, 0, 1))
    # In the middle each square slides in its own frame, across or down.
    down = p.tile_far > 0.6
    slide = (8 + 10 * p.tile) * np.where(p.tile_far * 7 % 1 > 0.5, 1, -1)
    laid = roam(p, film, t + p.tile, np.where(down, 0, slide), np.where(down, slide, 0))
    out = over(out, laid, p.built)
    # Panes of tinted glass slide past at their own depths. What is behind one takes on its colour and a small shift,
    # and both come and go with it, so that nothing is ever seen twice.
    for w, h, x, y, far, fall, at, strong, when in GLASS:
        a = (t + when) % 1
        seen = float(smooth(min(a, 1 - a), 0, 0.24))
        x0, y0 = x + far * a, y + fall * a
        pane = box_at(p, x0, y0, x0 + w, y0 + h)
        tint = p.still[at[1] - 3 : at[1] + 4, at[0] - 3 : at[0] + 4].mean((0, 1))
        behind = p.moved(-0.12 * far * seen / p.w, -0.012 * seen, np.float32(out))
        mean = (behind * pane[..., None]).sum((0, 1)) / pane.sum()
        glass = behind + ((tint - mean) * 0.85 + (mean - behind) * 0.3) * strong * seen
        rim = pane - box_at(p, x0 + 1, y0 + 1, x0 + w - 1, y0 + h - 1)
        lit = rim * np.where((p.px - x0) / w + (p.py - y0) / h < 1, 11, -9) * seen
        out = over(out, glass + lit[..., None], pane)
    # Sun and shade go over the cloud and, below it, over the fields.
    sun = p.ripple(t, [(1.3, 0.7, 1, 1, 0.25 * noise(p.shape, 5, 21)), (2.4, -1.1, 1, 0.5, 0.3)])
    sun = 0.08 * sun - 0.01
    out = out * (1 + (np.minimum(sun, 0) + np.maximum(sun, 0) * p.room) * p.fair)[..., None]
    shade = smooth(drifting(p, t, 1.0, 31) + 0.8 * drifting(p, t, 1.55, 32) + p.patchy, -0.1, 0.75) * p.near
    out = out * (1 + p.land * (0.09 - 0.32 * shade))[..., None]
    # Something runs down the threads.
    fall = (0.5 + 0.5 * np.sin(TAU * (p.y * 7 - 3 * t + cells(p.shape, 9, 33)[:1] * 3))) ** 4
    out = out + p.thread * (1.7 * fall - 0.25)[..., None]
    out = over(out, p.still, p.bars)
    for x0, y0, x1, y1, far, fall, when in LOOSE:
        sway = np.sin(TAU * (t + when))
        at = np.float32([[1, 0, far * sway], [0, 1, fall * sway]])
        piece = cv2.warpAffine(p.still, at, (p.w, p.h), borderMode=cv2.BORDER_REPLICATE)
        out = over(out, piece, box_at(p, x0 + 1 + far * sway, y0 + 1 + fall * sway, x1 - 1 + far * sway, y1 - 1 + fall * sway))
    return out
