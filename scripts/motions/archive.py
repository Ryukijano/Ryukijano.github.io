import cv2
import numpy as np

from motion_kit import TAU, blur, noise, over, smooth

SECONDS = 8
COARSER = 1

# Every printed label and tick, with some room round it: left, top, right, foot. Nothing in here ever moves.
LABELS = (
    (454, 0, 736, 45), (74, 5, 170, 26), (0, 21, 168, 26), (12, 28, 20, 37), (11, 56, 22, 144), (12, 164, 20, 174), (11, 338, 22, 409),
    (45, 400, 53, 409), (713, 162, 727, 253), (672, 382, 730, 409),
)
# The edge of the hill where the swarm goes by behind it, and the pictures that stand before the swarm on their own.
EDGE = (
    (437, -5), (437, 12), (429, 20), (429, 38), (437, 45), (441, 65), (443, 78), (442, 91), (474, 90), (474, 103), (464, 104), (456, 112),
    (458, 134), (463, 140), (475, 132), (486, 132), (487, 146), (495, 151), (487, 165), (479, 181), (470, 183), (474, 199), (494, 190),
    (506, 187), (509, 200), (529, 206), (528, 221), (512, 227), (500, 236), (500, 420), (300, 420), (300, -5),
)
ALONE = ((464, 66, 10, 14), (523, 135, 17, 17), (541, 111, 7, 7))
# The pictures that leave the hill: left, top, width, height.
LEAVE = (
    (36, 105, 11, 16), (46, 91, 11, 17), (58, 203, 13, 16), (160, 217, 13, 18), (165, 238, 17, 21), (52, 268, 20, 19), (59, 245, 11, 16),
    (70, 249, 11, 17), (132, 260, 21, 12), (137, 278, 18, 14), (112, 297, 11, 11), (362, 70, 15, 12), (363, 55, 12, 12), (428, 66, 13, 13),
    (335, 93, 11, 11), (348, 89, 11, 13), (368, 106, 16, 13), (387, 106, 13, 14), (403, 97, 16, 16), (354, 140, 12, 12), (359, 153, 11, 14),
    (377, 124, 11, 16), (396, 121, 12, 17), (408, 133, 11, 19), (419, 150, 11, 17), (476, 132, 11, 16), (326, 184, 11, 12), (359, 167, 21, 17),
    (368, 197, 14, 16), (387, 171, 14, 13), (401, 187, 12, 11), (426, 178, 11, 15), (452, 191, 19, 11), (470, 167, 11, 13), (336, 203, 13, 12),
    (354, 237, 16, 21), (415, 211, 11, 19), (427, 235, 11, 14), (470, 215, 11, 12), (328, 266, 12, 12), (522, 239, 20, 16), (370, 265, 13, 13),
    (389, 243, 11, 16), (406, 247, 11, 14), (439, 244, 20, 18), (502, 266, 11, 18), (515, 270, 14, 19), (533, 257, 11, 16), (542, 273, 11, 14),
    (558, 274, 12, 15), (491, 293, 11, 11), (545, 296, 12, 20), (561, 289, 11, 12), (565, 310, 15, 13), (584, 296, 12, 19), (483, 321, 12, 21),
    (545, 339, 16, 17), (562, 349, 11, 17), (574, 324, 13, 13), (595, 321, 18, 11), (612, 333, 11, 13), (602, 375, 12, 21),
)
# The way the flock goes: up the side of the hill, over, down through the middle, and round again at either end.
WAYS = (
    ((505, 212), (494, 186), (484, 160), (477, 130), (478, 100), (490, 76), (512, 64), (540, 64), (566, 76), (588, 98), (606, 124), (622, 146)),
    ((505, 212), (524, 204), (552, 186), (584, 168), (622, 156), (660, 156), (694, 146), (715, 122), (722, 92), (714, 66), (692, 55)),
    ((692, 55), (664, 54), (638, 60), (622, 74), (622, 96), (636, 118), (660, 128), (684, 120), (694, 100), (686, 82), (668, 78), (654, 88)),
    ((580, 140), (560, 156), (536, 162), (514, 152), (504, 130), (510, 108), (528, 96), (548, 104)),
)
PACE = 74  # How far the swarm goes in the loop, in pixels.
FLIGHT = 1.35  # How many loops a picture is on its way from the hill to the swarm.


def whole_pictures(p):
    """The pictures in the hill that nothing lies over, found by their four straight sides: left, top, width, height."""
    across, down = np.zeros(p.shape, np.float32), np.zeros(p.shape, np.float32)
    across[:, 1:-1] = np.abs(p.art[:, 2:] - p.art[:, :-2]).max(-1)
    down[1:-1] = np.abs(p.art[2:] - p.art[:-2]).max(-1)
    across, down = np.maximum(across, np.roll(across, 1, 1)), np.maximum(down, np.roll(down, 1, 0))
    across = np.cumsum(np.pad(np.clip(across / 45, 0, 1), ((1, 0), (0, 0))), 0)
    down = np.cumsum(np.pad(np.clip(down / 45, 0, 1), ((0, 0), (1, 0))), 1)
    found = []
    for w in range(11, 22):
        for h in range(11, 22):
            if 0.55 < w / h < 1.8:
                side, lid = (across[h:] - across[:-h]) / h, (down[:, w:] - down[:, :-w]) / w
                four = np.stack([side[:-1, : p.w - w], side[:-1, w:], lid[: p.h - h, :-1], lid[h:, :-1]])
                sure = four.min(0) + four.mean(0) / 4
                y, x = np.nonzero(sure > 1.04)
                found += zip(sure[y, x].tolist(), x.tolist(), y.tolist(), [w] * len(x), [h] * len(x))
    taken, kept = np.zeros(p.shape, bool), []
    for _, x, y, w, h in sorted(found, reverse=True):
        spot = (slice(y, y + h), slice(x, x + w))
        if taken[spot].mean() < 0.02 and p.light[spot].mean() > 45 and (p.light[spot] < 25).mean() < 0.3:
            taken[spot] = True
            kept.append((x, y, w, h))
    return kept


def cut(p, x, y, w, h):
    """A picture at full size, a half and a quarter, so that it stays clean as it shrinks."""
    piece = np.float32(p.art[y : y + h, x : x + w])
    sizes = [piece]
    for k in (2, 4):
        sizes.append(cv2.resize(piece, (max(round(w / k), 2), max(round(h / k), 2)), interpolation=cv2.INTER_AREA))
    return sizes


def lay(out, sizes, x, y, wide, tall, lean=0.0, seen=1.0, light=1.0, shade=0.0, pale=0.0):
    """Lays a picture down with its middle at (x, y), so wide and so tall, leaning by an angle, with a shadow under it."""
    k = 0 if max(wide / sizes[0].shape[1], tall / sizes[0].shape[0]) > 0.6 else 1 if tall / sizes[0].shape[0] > 0.3 else 2
    piece = sizes[k]
    h, w = piece.shape[:2]
    room = int(np.hypot(wide, tall) / 2 + 3 + 6 * (shade > 0))
    x0, y0, x1, y1 = max(int(x) - room, 0), max(int(y) - room, 0), min(int(x) + room + 1, out.shape[1]), min(int(y) + room + 1, out.shape[0])
    if x1 <= x0 or y1 <= y0 or seen <= 0:
        return
    c, s = np.cos(lean), np.sin(lean)
    px, py = np.meshgrid(np.arange(x0, x1, dtype=np.float32) - x, np.arange(y0, y1, dtype=np.float32) - y)
    u, v = c * px + s * py, c * py - s * px
    spot = out[y0:y1, x0:x1]
    if shade > 0:
        far = np.maximum(np.abs(u - 2 * shade) - wide / 2, np.abs(v - 3 * shade) - tall / 2)
        spot *= 1 - (0.55 * min(shade, 1) * seen * smooth(-far, -3.5, 2))[..., None]
    mask = np.clip(wide / 2 - np.abs(u) + 0.5, 0, 1) * np.clip(tall / 2 - np.abs(v) + 0.5, 0, 1) * seen
    look = cv2.remap(piece, np.float32((u / wide + 0.5) * w - 0.5), np.float32((v / tall + 0.5) * h - 0.5), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    look += (look.mean(-1, keepdims=True) - look) * pale
    spot += (look * light - spot) * mask[..., None]


def at(field, x, y):
    """The value of a field at points between its pixels."""
    n = len(x)
    pad = -n % 256
    x, y = np.pad(np.float32(x), (0, pad)).reshape(-1, 256), np.pad(np.float32(y), (0, pad)).reshape(-1, 256)
    got = cv2.remap(field, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return got.reshape(-1, *field.shape[2:])[:n]


def prepare_swarm(p):
    chance = np.random.default_rng(4)
    p.hill = np.zeros(p.shape, np.float32)
    cv2.fillPoly(p.hill, [np.int32(EDGE)], 1)
    place = (p.px > 425) & (p.py < 232) & (p.px + 1.9 * p.py > 440) & (p.py < 400 - 0.36 * p.px)
    place &= p.hill < 0.5
    for x, y, w, h in ALONE:
        place[y - 1 : y + h + 1, x - 1 : x + w + 1] = False
    # A speck is wherever the picture is brighter than all round it.
    fine = blur(p.light, 0.7)
    top = (fine >= cv2.dilate(fine, np.ones((3, 3)))) & (fine > cv2.erode(blur(p.light, 0.7), np.ones((7, 7))) + 5) & (fine > 26) & place
    y, x = np.nonzero(top)
    p.specks = np.float32([x, y])
    seeds = np.ones(p.shape, np.uint8)
    seeds[y, x] = 0
    gap, owner = cv2.distanceTransformWithLabels(seeds, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    # How far to the nearest label: what is by one keeps still, what is near one goes slowly.
    held = p.near[y, x] < 2
    whose = np.zeros(owner.max() + 1, np.float32)
    whose[owner[y, x]] = held
    p.kept = np.clip(np.maximum(blur(whose[owner] * (gap < 5) * place, 0.5), smooth(-p.far, -2, 0)), 0, 1)
    for x, y, w, h in ALONE:
        place[y - 1 : y + h + 1, x - 1 : x + w + 1] = True
    # How close they stand, carried on a little way behind the hill, where those that come out from it start.
    # Not at the top, where the flock thins out into the black before it gets to the hill.
    lower = smooth(p.py, 45, 75)
    p.crowd = np.float32(blur(p.light * place, 5) / (1 - lower + lower * np.maximum(blur(place | (p.hill < 0.5), 5), 0.1)) + 3)
    start = place | ((p.hill > 0.5) & (blur(place, 9) > 0.06) & (p.py > 60))
    # What is left when the specks are gone.
    grey = cv2.erode(np.uint8(p.light * place), np.ones((5, 5)))
    grey = blur(grey, 4) * 0.8 * smooth(p.crowd, 45, 95)
    floor = np.maximum(grey[..., None] * np.float32([0.96, 1, 1.02]), np.median(p.art[60:100, 40:55], (0, 1)))
    room = np.clip(blur(place.astype(np.float32), 0.7), 0, 1)
    p.plate = over(p.art, floor, room)
    p.behind = room
    # The way it goes at each place, from the lines above.
    vx, vy, share = (np.zeros(p.shape, np.float32) + 1e-4 for _ in range(3))
    for way in WAYS:
        way = np.float32(way)
        for (ax, ay), (bx, by) in zip(way[:-1], way[1:]):
            run = np.hypot(bx - ax, by - ay)
            for k in np.arange(0.125, 1, 0.25):
                near = run * np.exp(-((p.px - ax - k * (bx - ax)) ** 2 + (p.py - ay - k * (by - ay)) ** 2) / (2 * 13**2))
                vx, vy, share = vx + near * (bx - ax) / run, vy + near * (by - ay) / run, share + near
    vx, vy = vx / share, vy / share
    calm = np.sqrt(np.hypot(vx, vy)) + 1e-3
    off_hill = cv2.distanceTransform(np.uint8(p.hill < 0.5), cv2.DIST_L2, 5)
    p.ease = smooth(p.near, 1, 30) ** 1.3
    speed = PACE * p.ease * (0.45 + 0.55 * smooth(off_hill, 0, 25)) / calm
    p.flow = np.dstack([vx * speed, vy * speed]).astype(np.float32)
    p.specks = p.specks[:, ~held]
    # They stand as close as the light of the picture says, evenly but in no pattern, and each takes the look of one near by.
    luck = chance.random(p.shape).astype(np.float32)
    apart = luck >= cv2.dilate(luck, np.uint8([[0, 1, 0], [1, 1, 1], [0, 1, 0]]))
    y, x = np.nonzero(apart & start & (p.near > 1) & (chance.random(p.shape) < (1 + 0.6 * smooth(p.near, 4, 30)) * smooth(p.crowd, 0, 85)))
    p.homes = np.float32([x, y])
    look = p.homes + chance.normal(0, 4, p.homes.shape)
    pick = ((look[:, :, None] - p.specks[:, None]) ** 2).sum(0).argmin(1)
    p.specks = p.specks[:, pick]
    # Each speck's own path, half of it before its home and half after.
    steps = 24
    path = np.zeros((2 * steps + 1, 2, p.homes.shape[1]), np.float32)
    path[steps] = p.homes
    for way in (-1, 1):
        spot = p.homes.copy()
        for k in range(1, steps + 1):
            half = spot + at(p.flow, *spot).T * way / (4 * steps)
            spot = spot + at(p.flow, *half).T * way / (2 * steps)
            path[steps + way * k] = spot
    p.path = path
    p.n = p.homes.shape[1]
    p.phase, p.depth, p.turn = chance.random(p.n), chance.random(p.n).astype(np.float32), chance.random(p.n)
    going = np.hypot(*(path[-1] - path[0]))
    p.going = smooth(going, 1, 9)
    # Smaller by the hill, and no two quite alike.
    p.big = np.float32((0.72 + 0.4 * chance.random(p.n) ** 1.5) * (0.74 + 0.26 * smooth(p.homes[0] + 0.3 * p.homes[1], 500, 590)))
    p.big = 1 - (1 - p.big) * at(smooth(p.near, 2, 26), *p.homes)
    p.own = np.float32(p.light[np.int32(p.specks[1]), np.int32(p.specks[0])])
    p.base_light = at(blur(cv2.erode(p.light, np.ones((5, 5))), 1.5), *p.specks)
    p.home_crowd = at(p.crowd, *p.homes)
    p.luck = np.random.default_rng(5).random(p.n).astype(np.float32)
    p.warp = 0.16 * noise(p.shape, 6, 8) + 0.07 * noise(p.shape, 14, 9)


def swarm(p, t):
    """Thousands of specks cut from the picture, each on its way along a curve. Waves of closeness run through them."""
    age = (t + p.phase) % 1
    k = age * (len(p.path) - 1)
    low = np.minimum(k.astype(int), len(p.path) - 2)
    part, each = np.float32(k - low), np.arange(p.n)
    x = p.path[low, 0, each] * (1 - part) + p.path[low + 1, 0, each] * part
    y = p.path[low, 1, each] * (1 - part) + p.path[low + 1, 1, each] * part
    ease, warp = at(p.ease, x, y) * smooth(734 - x, 0, 30), at(p.warp, x, y)
    one = TAU * (x / 150 + y / 210 - t + warp)
    two = TAU * (x / 260 - y / 120 - t + 0.4 + warp)
    x = x + ease * (7.5 * np.cos(one) + 3 * np.sin(two))
    y = y + ease * (5 * np.cos(one) + 6 * np.cos(two))
    # Where the picture is empty some of them go and the rest keep their size, so that the flock keeps its shape and does not turn to dust.
    thin = smooth(np.clip(at(p.crowd, x, y) / p.home_crowd, 0, 1) - 0.8 * p.luck, -0.02, 0.2) * smooth(732 - x - 5 * p.luck, 0, 5)
    life = smooth(age, 0, 0.1) * smooth(1 - age, 0, 0.1)
    size = (1 - p.going + p.going * life) * thin * p.big
    flap = 1 - 0.28 * p.going * (0.5 + 0.5 * np.sin(TAU * (t + p.turn)))
    light = 0.74 + 0.4 * p.depth + p.going * (0.12 * np.sin(one + 0.9) + 0.13 * np.sin(TAU * (t + p.turn)))
    # Every speck is drawn into nine by nine pixels. The nearer one hides the one behind it.
    ox, oy = (v.reshape(1, -1) for v in np.meshgrid(np.arange(-4, 5), np.arange(-4, 5)))
    ix, iy = np.round(x).astype(int)[:, None] + ox, np.round(y).astype(int)[:, None] + oy
    dx, dy = np.float32(ix - x[:, None]) / size[:, None].clip(0.2), np.float32(iy - y[:, None]) / (size * flap)[:, None].clip(0.2)
    sx, sy = np.float32(p.specks[0][:, None] + dx), np.float32(p.specks[1][:, None] + dy)
    look = cv2.remap(p.art, sx, sy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    bright = look @ np.float32([0.11, 0.59, 0.3])
    mask = smooth(np.hypot(dx / 1.25, dy), 2.9, 1.7)
    mask *= smooth((bright - p.base_light[:, None]) / (p.own - p.base_light)[:, None].clip(8), 0.05, 0.6) * (size > 0.22)[:, None] * smooth(size, 0.2, 0.5)[:, None]
    good = (ix >= 0) & (ix < p.w) & (iy >= 0) & (iy < p.h) & (mask > 0.01)
    spot = (iy * p.w + ix)[good]
    mask, look = mask[good], (look * light[:, None, None])[good]
    front = mask * np.exp(6 * np.broadcast_to(p.depth[:, None], ix.shape)[good])
    total = np.bincount(spot, front, p.w * p.h) + 1e-6
    colour = np.stack([np.bincount(spot, front * look[:, c], p.w * p.h) / total for c in range(3)], -1)
    clear = np.exp(np.bincount(spot, np.log(1 - 0.985 * mask), p.w * p.h))
    out = p.plate * clear.reshape(p.shape)[..., None] + (colour * (1 - clear)[:, None]).reshape(p.art.shape)
    return np.float32(out)


def prepare_loose(p):
    """The pictures that lie on their own on the black, each cut out with its own edge."""
    there = np.uint8(p.light > 20)
    there[(p.far < 1) | ((p.px > 425) & (p.py < 232))] = 0
    there = cv2.morphologyEx(there, cv2.MORPH_OPEN, np.ones((3, 3)))
    many, named, facts, middle = cv2.connectedComponentsWithStats(there, connectivity=4)
    p.loose, chance = [], np.random.default_rng(12)
    gone = np.zeros(p.shape, np.float32)
    for k in range(1, many):
        x, y, w, h, area = facts[k]
        if not 60 < area < 2600 or max(w, h) > 70:
            continue
        x0, y0, x1, y1 = max(x - 4, 0), max(y - 4, 0), min(x + w + 4, p.w), min(y + h + 4, p.h)
        mask = blur(cv2.dilate(np.uint8(named == k), np.ones((3, 3))), 0.6)[y0:y1, x0:x1]
        clear = p.far[y : y + h, x : x + w].min()
        reach = min(1, clear / 16)
        if reach < 0.15:
            continue
        gone[y0:y1, x0:x1] = np.maximum(gone[y0:y1, x0:x1], np.clip(mask * 3, 0, 1))
        p.loose.append((np.dstack([p.art[y0:y1, x0:x1], mask * 255]), x0, y0, middle[k], reach, chance.random(4)))
    p.black = np.float32(np.median(p.art[60:100, 40:55], (0, 1)))
    p.gone = gone


def prepare_archive(p):
    p.far = np.full(p.shape, 1, np.uint8)
    for x0, y0, x1, y1 in LABELS:
        p.far[y0:y1, x0:x1] = 0
    p.far = cv2.distanceTransform(p.far, cv2.DIST_L2, 5)
    # The edge of what rests is uneven, so that it is not seen as a line.
    p.near = p.far - 6 * (1 + np.clip(noise(p.shape, 22, 31) + 0.6 * noise(p.shape, 50, 32), -1, 1))
    prepare_swarm(p)
    prepare_loose(p)
    p.still = p.art.copy()
    chance = np.random.default_rng(21)
    taken = p.gone + (p.far < 6) + p.behind
    for x, y, w, h in LEAVE:
        taken[y + 1 : y + h - 1, x + 1 : x + w - 1] = 1
    whole = [r for r in whole_pictures(p) if taken[r[1] : r[1] + r[3], r[0] : r[0] + r[2]].mean() < 0.03]
    whole = [*LEAVE, *whole]
    middle = np.float32([(x + w / 2, y + h / 2) for x, y, w, h in whole])
    leave = chance.permutation(len(LEAVE)).tolist()
    ends = np.nonzero((p.ease[np.int32(p.homes[1]), np.int32(p.homes[0])] > 0.6) & (p.home_crowd > np.median(p.home_crowd)))[0]
    p.alone = [cut(p, *spot) for spot in ALONE]
    tone = [p.art[y : y + h, x : x + w].mean((0, 1)) for x, y, w, h in whole]
    # A picture with one dark side would look torn where it lies on its own.
    torn = [max(p.light[y : y + h, x : x + w].mean() - min(p.light[y : y + h, x : x + 2].mean(), p.light[y : y + h, x + w - 2 : x + w].mean(), p.light[y : y + 2, x : x + w].mean(), p.light[y + h - 2 : y + h, x : x + w].mean()), 0) for x, y, w, h in whole]
    p.flights = []
    for n, k in enumerate(leave):
        x, y, w, h = whole[k]
        start = middle[k]
        goal = p.homes[:, ends]
        # Papers from the left come in at the near end of the flock; the others go further in.
        fit = goal[0] < 540 if start[0] < 200 else (goal[0] > 560) & (goal[1] > 90) if start[0] > 480 and start[1] > 235 else goal[0] < 660
        end = goal[:, chance.choice(np.nonzero(fit)[0])]
        way = at(p.flow, end[:1], end[1:])[0]
        way /= np.hypot(*way) + 1e-3
        reach = np.hypot(*(end - start))
        if start[0] < 200:
            first, last = start + (0.22 * reach, -chance.uniform(0.2, 0.42) * reach), end - (0.45 * reach, chance.uniform(-0.12, 0.08) * reach)
            first[1], last[1] = max(first[1], 45), max(last[1], 56)
        else:
            side = chance.uniform(0.1, 0.4)
            first, last = start + (side * reach * 0.6, -0.45 * reach), end - way * 0.35 * reach
            last[1] = max(last[1], 66)
            first[1] = max(first[1], 66) if first[0] > 440 else max(first[1], 36)
        others = [j for j in range(len(whole)) if j not in leave]
        near = min(others, key=lambda j: abs(whole[j][2] - w) + abs(whole[j][3] - h) + 0.012 * np.hypot(*(middle[j] - start)) + 0.05 * np.abs(tone[j] - tone[k]).sum() + 3 * chance.random() + 0.15 * torn[j])
        p.flights.append((cut(p, *whole[k]), cut(p, *whole[near]), whole[k], np.float32([start, first, last, end]), (n + 0.6 * chance.random()) / len(leave), chance.random(3)))
    # The rest wait for the wave of attention: some are lifted, others only take the light.
    p.names = np.zeros(p.shape, np.int32)
    rest = [k for k in range(len(whole)) if k not in leave]
    p.when = np.zeros(len(rest) + 1)
    p.lifts = []
    for n, k in enumerate(rest, 1):
        x, y, w, h = whole[k]
        p.names[y : y + h, x : x + w] = n
        p.when[n] = ((x + 0.55 * y) / 900 + 0.12 * chance.random()) % 1
        if chance.random() < 0.55:
            p.lifts.append((cut(p, *whole[k]), whole[k], n))


def bump(a, long):
    """Up and down again, gently, within `long` of a loop."""
    a = np.asarray(a) % 1
    return np.where(a < long, np.sin(np.pi * np.clip(a / long, 0, 1)) ** 2, 0)


def archive(p, t):
    """The small pictures leave the hill one by one, rise, turn and shrink, and join a flock that never stands still."""
    if not hasattr(p, "far"):
        prepare_archive(p)
    out = over(swarm(p, t), p.still, np.clip(blur(p.hill, 0.5), 0, 1) * (p.px > 400))
    # Attention passes over the hill: a picture here and there takes the light, or is lifted towards us and laid back.
    lit = 1 + 0.2 * bump(t - p.when, 0.3)
    lit[0] = 1
    out *= blur(lit[p.names], 0.5)[..., None]
    out = over(out, p.black[None, None], p.gone)
    for sizes, other, (x, y, w, h), path, when, own in p.flights:
        # Another picture lies under the one that left, until that one is laid down again. It comes only once the first one covers it.
        a = (t + when) % 1
        back = float(smooth(a, 0.62, 0.84))
        if back < 1:
            lay(out, other, x + w / 2 - 0.5, y + h / 2 - 0.5, w, h, seen=float(smooth(a, 0.035, 0.05)))
            grown = 1 + 0.5 * (1 - back)
            lay(out, sizes, x + w / 2 - 0.5, y + h / 2 - 0.5, w * grown, h * grown, seen=float(smooth(back, 0, 0.6)), shade=1.5 * (1 - back))
    for sizes, (x, y, w, h), n in p.lifts:
        up = float(bump(t - p.when[n], 0.24))
        if up > 0.004:
            # It comes to the front softly, over whatever is already lifted beside it.
            lay(out, sizes, x + w / 2 - 0.5, y + h / 2 - 0.5 - 1.5 * up, w * (1 + 0.42 * up), h * (1 + 0.42 * up), seen=float(smooth(up, 0, 0.2)), light=1 + 0.12 * up, shade=1.3 * up)
    # The loose ones float.
    for n, (x, y, w, h) in enumerate(ALONE):
        swing = TAU * (t + 0.37 * n)
        lay(out, p.alone[n], x + w / 2 - 0.5 + 4 * np.sin(swing), y + h / 2 - 0.5 + 6 * np.sin(swing + 1.2), w, h, 0.12 * np.sin(swing + 2))
    for piece, x0, y0, (cx, cy), reach, own in p.loose:
        swing = TAU * (t + own[0])
        dx, dy = reach * (2 + 2.5 * own[1]) * np.sin(swing + 1.3), reach * (3.5 + 3.5 * own[2]) * np.sin(swing)
        lean = reach * 0.09 * np.sin(swing + TAU * own[3])
        c, s = np.cos(lean), np.sin(lean)
        x1, y1 = max(x0 - 9, 0), max(y0 - 9, 0)
        spot = out[y1 : y0 + piece.shape[0] + 9, x1 : x0 + piece.shape[1] + 9]
        turn = np.float32([[c, -s, dx + cx - x1 - c * (cx - x0) + s * (cy - y0)], [s, c, dy + cy - y1 - s * (cx - x0) - c * (cy - y0)]])
        got = cv2.warpAffine(piece, turn, spot.shape[1::-1], flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        inner = cv2.warpAffine(piece[..., 3], turn, spot.shape[1::-1], flags=cv2.INTER_LINEAR)
        spot += (got[..., :3] - spot) * np.clip(inner / 255, 0, 1)[..., None]
    # Those on their way.
    for sizes, other, (x, y, w, h), path, when, own in p.flights:
        for a in (when + t) % 1 + np.arange(2):
            u = a / FLIGHT
            if u >= 1:
                continue
            up = float(smooth(u, 0, 0.12))
            go = u**1.7 * (1 - u) + (1 - (1 - u) ** 1.25) * u
            q = np.float32([(1 - go) ** 3, 3 * go * (1 - go) ** 2, 3 * go * go * (1 - go), go**3]) @ path
            size = (1 + 0.2 * up) * (1 - float(smooth(go, 0.12, 1)) * 0.80)
            tilt = np.cos(TAU * (0.5 + 0.5 * round(own[0])) * float(smooth(go, 0.1, 0.9)))
            lean = (own[1] - 0.5) * 1.6 * np.sin(np.pi * go)
            seen = float(smooth(1 - u, 0, 0.1) * smooth(a, 0, 0.035))
            lay(out, sizes, q[0] - 0.5, q[1] - 0.5, w * size * (0.3 + 0.7 * abs(tilt)), h * size, lean, seen, 0.72 + 0.28 * abs(tilt) + 0.08 * up, 1.6 * up * (1 - go) ** 2, 0.7 * float(smooth(go, 0.5, 1)))
    return over(out, p.still, p.kept)
