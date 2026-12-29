import cv2
import numpy as np

from motion_kit import OUT, TAU, blur, inside, noise, over, smooth

SECONDS = 7.2
TURNS = 6  # How often the supplied loop goes round while the rest of the picture goes round once.
COARSER = 3

# The point the flocks whirl about, in pixels.
EYE = 737, 432
# How far out the next arm of the spiral lies, as a power of e, and how far round, in degrees. Read off the picture at five
# bearings from the eye, from the left over the top to the right (the rows), and at seven distances from it (across).
BEARINGS = np.radians(np.float32([175, 200, 225, 250, 275]))
DISTANCES = np.float32([4.1, 4.5, 4.9, 5.3, 5.75, 6.2, 6.6])
OUT_BY = np.float32([
    [0.27, 0.21, 0.14, 0.17, 0.20, 0.23, 0.25],
    [0.27, 0.21, 0.13, 0.15, 0.19, 0.24, 0.26],
    [0.27, 0.22, 0.16, 0.18, 0.22, 0.27, 0.29],
    [0.27, 0.23, 0.19, 0.20, 0.24, 0.27, 0.29],
    [0.27, 0.23, 0.20, 0.21, 0.24, 0.27, 0.29],
])
ROUND_BY = np.float32([
    [15.0, 10.0, 2.3, 1.2, 0.4, -0.2, -0.7],
    [15.0, 10.8, 3.9, 3.3, 2.1, 0.6, -0.2],
    [15.0, 10.0, 2.9, 3.7, 2.2, 0.4, -0.4],
    [15.0, 10.4, 3.3, 1.9, -0.3, -1.7, -2.0],
    [15.0, 9.6, 0.6, -1.7, -2.0, -2.0, -2.0],
])
LEFT, TOP, RIGHT, FOOT = 230, 150, 90, 60


def upstream(x, y, d):
    """Where what is now at (x, y) was `d` arms ago."""
    x, y = x - EYE[0], y - EYE[1]
    far, way = np.log(np.maximum(np.hypot(x, y), 1)), np.arctan2(y, x) % TAU

    def step(far, way):
        at = [np.interp(v, marks, np.arange(len(marks))).astype(np.float32) for v, marks in ((far, DISTANCES), (way, BEARINGS))]
        return [cv2.remap(field, *at, cv2.INTER_LINEAR) for field in (OUT_BY, np.radians(ROUND_BY))]

    a, b = step(far, way)
    a, b = step(far + a * d / 2, way + b * d / 2)
    far, way = np.exp(far + a * d), way + b * d
    return np.float32(EYE[0] + far * np.cos(way)), np.float32(EYE[1] + far * np.sin(way))


def savanna_sky(p, art):
    """The sky on a sheet wider than the picture, as it is behind the tree, below the land and beyond the frame."""
    # Behind the tree, the flocks from further right. Low down there is only blue.
    aside = np.roll(art, -285, 1)
    low = 446 + 12 * smooth(p.px, 40, 280)
    aside = over(aside, np.broadcast_to(p.plain, aside.shape), smooth(p.py - low, 0, 13))
    out = over(art, aside, p.behind)
    out = over(out, cv2.remap(art, *p.about, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT), p.corner)
    # Below the land, a mirror image.
    out = cv2.remap(out, p.px, p.mirror, cv2.INTER_LINEAR)
    # Beyond the frame the arms go on, each like the next one in.
    wide = cv2.copyMakeBorder(out, TOP, FOOT, LEFT, RIGHT, cv2.BORDER_REFLECT)
    for _ in range(3):
        next_in = cv2.remap(wide, *p.next_in, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        wide = np.where(p.join[..., None], next_in, wide)
    return np.clip(wide, 0, 255) * p.whole[..., None]


def seam(cost):
    """Where to cut each row of `cost`, from the top down, so that the cut goes where the two sides are most alike."""
    across = np.cumsum(cost, 1)
    total, came = cost[0], []
    for k in range(1, len(cost)):
        go = total + abs(across[k][:, None] - across[k][None]) + 2 * (across[k][:, None] != across[k][None])
        came.append(go.argmin(1))
        total = go.min(1) + cost[k]
    cut = [total.argmin()]
    for back in came[::-1]:
        cut.append(back[cut[-1]])
    return np.array(cut[::-1])


def prepare_savanna(p):
    p.still = still = cv2.imread(str(OUT / "savanna.webp")).astype(np.float32)
    b, r = still[..., 0], still[..., 2]
    shape = lambda soft, *s: inside(p, soft, *[np.float32(q) / p.w for q in s])
    # What stands before the sky. The land: all that lies below the last blue in each column.
    blue = (b > 105) & (b > r + 40)
    edge = np.array([np.flatnonzero(blue[:500, x]).max(initial=0) for x in range(p.w)], np.float32)
    edge[60:150] = np.interp(np.arange(60, 150), [60, 150], [edge[50:60].max(), edge[150:160].max()])
    edge = cv2.morphologyEx(edge[None], cv2.MORPH_CLOSE, np.ones((1, 5)))
    p.land = np.clip(p.py - edge + 0.5, 0, 1)
    dim = np.clip((168 - b) / 120, 0, 1)
    hem = smooth(p.py - edge, -7, -3) * dim * (still.max(-1) - still.min(-1) < 90)
    tree = shape(0.002, [(-20, 398), (14, 386), (44, 373), (132, 369), (168, 384), (206, 394), (244, 414), (286, 424), (290, 470), (226, 490), (150, 484), (140, 520), (-20, 520)],
                 [(714, 420), (760, 414), (760, 470), (720, 470), (712, 448)])
    p.front = np.maximum(np.maximum(p.land, hem), tree * dim)
    p.crown = tree * smooth(-p.py, -482, -430)
    p.behind = shape(0.006, [(-20, 392), (14, 382), (44, 370), (132, 366), (172, 380), (210, 390), (250, 410), (285, 420), (285, 476), (228, 495), (-20, 540)])
    p.corner = shape(0.003, [(711, 417), (780, 411), (780, 475), (711, 475)])
    # Behind the small tree on the right, close to the eye, the sky from the other side of it.
    far, way = np.hypot(p.px - EYE[0], p.py - EYE[1]), np.arctan2(p.py - EYE[1], p.px - EYE[0]) % TAU
    way = way + np.where(way < 2.62, 2.06, 1.05)
    p.about = np.float32(EYE[0] + far * np.cos(way)), np.float32(EYE[1] + far * np.sin(way))
    p.plain = np.float32(np.median(still[474:486, 140:320].reshape(-1, 3), 0))
    p.mirror = np.float32(np.where(p.py > edge - 3, 2 * (edge - 3) - p.py, p.py))
    yy, xx = np.mgrid[-TOP : p.h + FOOT, -LEFT : p.w + RIGHT].astype(np.float32)
    sx, sy = upstream(xx, yy, -1)
    p.next_in = sx + LEFT, sy + TOP
    p.join, p.whole = (xx < 1) | (yy < 1), np.ones(xx.shape, np.float32)
    # On the left the join winds between the tiles and round the flocks.
    wide = savanna_sky(p, still)
    next_in = cv2.remap(wide, *p.next_in, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    cut = seam(blur(abs(wide - next_in)[:, LEFT + 2 : LEFT + 46].max(-1), 1))
    p.join |= xx <= cut[:, None] + 2
    # On the right, a tile above the frame that would end flat at its edge, with black below it, is left out.
    lit = np.uint8(blur(savanna_sky(p, still)[..., 0], 1) > 45) * (yy < 1) * (xx > 400)
    _, name = cv2.connectedComponents(lit)
    for k in np.unique(name[TOP, LEFT:]):
        ends = np.flatnonzero(name[TOP] == k)
        if k and (still[3, np.clip(ends - LEFT, 0, p.w - 1), 0] < 45).mean() > 0.6:
            p.whole *= 1 - cv2.dilate(np.uint8(name == k), np.ones((17, 17))) * (yy < 4)
    # The tiles without the flocks that fly over them.
    wide = savanna_sky(p, still)
    gold = (wide[..., 2] > 0.42 * wide[..., 0] + 9) & (wide[..., 2] > 36)
    tiles = cv2.inpaint(np.uint8(wide), cv2.dilate(np.uint8(gold), np.ones((3, 3))), 3, cv2.INPAINT_TELEA)
    tiles = cv2.morphologyEx(cv2.medianBlur(tiles, 3), cv2.MORPH_CLOSE, np.ones((7, 7)))
    p.tiles = cv2.medianBlur(tiles, 5).astype(np.float32)
    # A patch of sky is handed over at about the same time, so that the wisps keep their shape, but each fleck has its own moment
    # in it. Where there is a tile now and none after, or the other way round, the whole of it comes or goes at once.
    p.patch = 0.5 + np.clip(0.42 * noise(xx.shape, 8, 12) + 0.10 * noise(xx.shape, 17, 13), -0.3, 0.3)
    after = cv2.remap(p.tiles, *p.next_in, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    odd = cv2.morphologyEx(np.uint8(abs(p.tiles - after).max(-1) > 40), cv2.MORPH_OPEN, np.ones((3, 3)))
    _, name = cv2.connectedComponents(odd, connectivity=4)
    far, near = cv2.distanceTransformWithLabels(1 - odd, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    owner = np.zeros(near.max() + 1, np.int32)
    owner[near[odd > 0]] = name[odd > 0]
    size = np.maximum(np.bincount(name.ravel()), 1)
    p.tile = np.where(far < 6, (np.bincount(name.ravel(), p.patch.ravel()) / size)[owner[near]], p.patch).astype(np.float32)
    peak = blur(wide[..., 2], 0.8)
    seeds = (peak >= cv2.dilate(peak, np.ones((5, 5)))) & (abs(wide - p.tiles).max(-1) > 28)
    _, near = cv2.distanceTransformWithLabels(np.uint8(~seeds), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    rng = np.random.default_rng(7)
    p.moment = rng.uniform(-0.09, 0.09, near.max() + 1).astype(np.float32)[near]
    # A flock that stops at the join on the left thins out towards it.
    fleck, off = smooth(abs(wide - p.tiles).max(-1), 10, 42), xx - cut[:, None] - 2
    dense = [blur(((fleck * (abs(off - side) < 9)).sum(1) / 17)[:, None], 5) for side in (-10, 10)]
    more = smooth(np.where(off < 0, dense[0] - dense[1], dense[1] - dense[0]), 0.02, 0.2)
    p.kept = np.ones(xx.shape, np.float32)
    gone = near[seeds][rng.random(seeds.sum()) < (1.15 * more * (1 - abs(off) / 46))[seeds]]
    p.kept[np.isin(near, gone)] = 0


def savanna(p, t):
    """The flocks and the tiles they fly over stream along the spiral into its eye. In one loop each arm goes as far as the
    next one in, which it resembles, and hands over to it. The supplied loop flutters the flecks as they go."""
    if not hasattr(p, "front"):
        prepare_savanna(p)
    wide = savanna_sky(p, p.art)
    fleck = smooth(abs(wide - p.tiles).max(-1), 10, 42) * p.kept
    colour = wide * fleck[..., None]
    a = t % 1
    ways = [upstream(p.px, p.py, d) for d in (a, a - 1)]
    look = lambda sheet, k, how=cv2.INTER_LINEAR: cv2.remap(sheet, ways[k][0] + LEFT, ways[k][1] + TOP, how, borderMode=cv2.BORDER_REFLECT)
    out = over(look(p.tiles, 0), look(p.tiles, 1), look(smooth(a - p.tile, -0.13, 0.13), 0))
    patch = look(p.tile, 0, cv2.INTER_NEAREST)
    for k in (0, 1):
        gone = smooth(a - patch - look(p.moment, k, cv2.INTER_NEAREST) - 0.08 * k + 0.04, -0.04, 0.04)
        seen = (1 - gone, gone)[k][..., None]
        out = out * (1 - look(fleck, k)[..., None] * seen) + look(colour, k) * seen
    # The tree gives a little in the wind. Its foot, the grass and the hills do not.
    lean = p.crown * p.ripple(t, [(0.8, 0.6, 1, 1, 0), (3.1, -2.0, 2, 0.4, 0.3)])
    rustle = p.crown * p.ripple(t, [(17, 9, 3, 1, 0), (-13, 21, 4, 0.7, 0.4)])
    dx, dy = (1.3 * lean + 0.35 * rustle) / p.w, 0.35 * rustle / p.w
    front = np.clip(np.maximum(p.moved(dx, dy, p.front), p.land), 0, 1)
    return over(out, p.moved(dx, dy, p.still), front)
