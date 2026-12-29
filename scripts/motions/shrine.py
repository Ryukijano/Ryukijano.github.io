import cv2
import numpy as np

from motion_kit import OUT, TAU, noise, over, smooth, supplied

SECONDS = 7
TURNS = 5  # How often the supplied loop goes round while the rest of the picture goes round once.


def panes(p):
    """Finds the rectangles the picture is laid in: it is cut in two along a drawn line, and each half again, down to single panes."""
    light = p.still @ np.float32([0.11, 0.59, 0.3])
    ways = []
    for axis in (1, 0):
        near = lambda k: np.roll(light, k, axis)
        line = np.clip((np.maximum(np.minimum(near(1), near(-1)), np.minimum(near(2), near(-2))) - light - 3) / 15, 0, 1)
        plain = (1 - line) * np.clip((light - 40) / 35, 0, 1)
        ways.append([np.pad(v.cumsum(1 - axis), ((1, 0), (0, 0)) if axis else ((0, 0), (1, 0))) for v in (line, plain)])
    found, queue = [], [(0, 0, p.w, p.h, -1)]
    for x0, y0, x1, y1, parent in queue:
        best = (0, -1, 0)
        for axis, low, high, long in ((0, x0, x1, y1 - y0), (1, y0, y1, x1 - x0)):
            at = np.arange(low + 2, high - 2)
            if len(at):
                line, plain = (v[y1, at] - v[y0, at] if axis == 0 else v[at, x1] - v[at, x0] for v in ways[axis])
                share = line / (line + plain + 0.1 * long + 0.5)
                best = max(best, (float(share.max()), axis, int(at[share.argmax()])))
        whole = max(x1 - x0, y1 - y0) < 30 or light[y0:y1, x0:x1].std() < 30
        share, axis, at = best if best[0] > (0.38 if whole else 0.12) else (0, -1, 0)
        found.append((x0, y0, x1, y1, parent, axis, at, share))
        here = len(found) - 1
        if axis == 0:
            queue += [(x0, y0, at, y1, here), (at + 1, y0, x1, y1, here)]
        elif axis == 1:
            queue += [(x0, y0, x1, at, here), (x0, at + 1, x1, y1, here)]
    return found


def shrine(p, t):
    """The rectangles are alive: along the street they close up into larger ones and open again, and the lines between them slide."""
    if not hasattr(p, "still"):
        p.still = cv2.imread(str(OUT / "shrine.webp")).astype(np.float32)
        p.rest = np.median(supplied("shrine", (p.w, p.h))[0], 0).astype(np.float32)
        found = np.float32(panes(p))
        p.box, p.parent, p.axis, p.cut, p.sure = found[:, :4], found[:, 4].astype(int), found[:, 5].astype(int), found[:, 6], found[:, 7]
        n = len(found)
        p.kids = np.zeros((n, 2), int)
        rank = np.zeros(n, int)
        for i in range(1, n):
            up = p.parent[i]
            rank[i] = rank[up] + 1
            p.kids[up, int(p.kids[up, 0] > 0)] = i
        p.ranks = [np.flatnonzero((rank == d) & (p.axis >= 0)) for d in range(rank.max() + 1)]
        p.own = np.zeros(p.shape, int)
        wide, high = p.box[:, 2] - p.box[:, 0], p.box[:, 3] - p.box[:, 1]
        p.area, p.size = wide * high, np.log2(np.sqrt(wide * high))
        # The colour of each: a single pane's own, without its lines, and of the rest the mean of what is in them.
        p.tone = np.zeros((n, 3), np.float32)
        for i in range(n - 1, -1, -1):
            x0, y0, x1, y1 = p.box[i].astype(int)
            if p.axis[i] < 0:
                p.own[y0:y1, x0:x1] = i
                inner = p.still[y0:y1, x0:x1].reshape(-1, 3)
                p.tone[i] = np.median(inner, 0) if inner.std(0).max() < 22 else inner.mean(0)
            else:
                # Light panes count for a little more, or the street would go grey as it closes up.
                p.tone[i] = np.average(p.tone[p.kids[i]], 0, p.area[p.kids[i]] * (60 + p.tone[p.kids[i]].mean(1)))
        for i in np.flatnonzero(p.axis >= 0):
            x0, y0, x1, y1 = p.box[i].astype(int)
            spot = (slice(y0, y1), int(p.cut[i])) if p.axis[i] == 0 else (int(p.cut[i]), slice(x0, x1))
            p.own[spot] = i
        # What lies on either side of each line, and where it is not drawn at all.
        upright = (p.axis[p.own] == 0)[..., None]
        p.sides = lambda art: [np.where(upright, np.roll(art, k, 1), np.roll(art, k, 0)) for k in (1, -1)]
        p.bare = smooth(-np.max([np.abs(side - p.still).max(-1) for side in p.sides(p.still)], 0), -26, -10)
        # Halves of one broad pane, cut where there is no line, are to be lit as one.
        p.one = np.arange(n)
        drawn = p.axis[p.own] >= 0
        a, b = (side[..., 0][drawn] for side in p.sides(p.own[..., None]))
        pairs, back = np.unique(a * n + b, return_inverse=True)
        bare = np.bincount(back, p.bare[drawn]) / np.bincount(back) > 0.6
        p.bare[drawn], p.lit = bare[back], p.own.copy()
        p.lit[drawn] = np.where(bare[back], a, p.own[drawn])
        for pair in pairs[bare]:
            a, b = p.one[pair // n], p.one[pair % n]
            if p.axis[a] < 0 and p.axis[b] < 0:
                p.one[p.one == max(a, b)] = min(a, b)
        # Where each is, in widths, and what it belongs to.
        p.at = np.stack([p.box[:, 0] + p.box[:, 2], p.box[:, 1] + p.box[:, 3]], 1) / 2 / p.w
        x, y = p.at.T
        p.crowd = smooth(y, 1.05, 1.10)
        p.float = smooth(-abs(x - 0.485), -0.15, -0.115) * smooth(y, 0.60, 0.66) * (1 - p.crowd)
        p.tree = smooth(-abs(x - 0.475), -0.15, -0.10) * smooth(-y, -0.68, -0.62)
        p.house = (1 - p.crowd) * (1 - p.float) * (1 - p.tree)
        p.luck = np.random.default_rng(5).random((n, 3)).astype(np.float32)
        p.feet = np.float32([noise(p.shape, 11, 6)[min(int(v * p.w), p.h - 1), int(u * p.w)] for u, v in p.at])
    x, y = p.at.T
    wave = lambda turns, at: np.sin(TAU * (turns * t + at))

    # How far each has closed up: the small first, the large after, in a swell that comes up the street from the float to us.
    away = np.abs(x - 0.485)
    swell = smooth(np.sin(TAU * (away * 1.9 + 0.22 * y - t)), -0.2, 0.95)
    most = 4.0 * p.house + 2.2 * (p.float + p.tree) + 2.7 * p.crowd
    shut = smooth(0.4 + (most - 0.4) * swell - p.size + 0.5 * (p.luck[:, 0] - 0.5), -0.3, 0.3)
    for ranked in p.ranks:
        shut[p.kids[ranked]] = np.maximum(shut[p.kids[ranked]], shut[ranked][:, None])

    # Light over the facades, pane by pane, and the light of the supplied loop, which each pane takes as one.
    glow = cv2.integral(p.art - p.rest)
    x0, y0, x1, y1 = p.box.astype(int).T
    film = ((glow[y1, x1] - glow[y0, x1] - glow[y1, x0] + glow[y0, x0]) / p.area[:, None]).astype(np.float32)
    whole = np.bincount(p.one, p.area, len(p.one))[p.one]
    film = np.stack([np.bincount(p.one, film[:, c] * p.area, len(p.one))[p.one] for c in range(3)], 1).astype(np.float32) / whole[:, None].astype(np.float32)
    sun = np.sin(TAU * (0.9 * x - 0.35 * y - t + 0.10 * p.luck[:, 1]))[p.one]
    gain = 1 + (0.09 + 0.11 * p.house) * (0.5 * sun - 0.2) * (1 - 0.6 * smooth(p.size[p.one], 4.5, 6))
    art = p.still * gain[p.lit][..., None] + 0.8 * film[p.lit]
    tone = p.tone * gain[:, None] + 0.8 * film
    for i in np.flatnonzero((shut > 0) & (p.axis >= 0))[::-1]:
        a, b, c, d = x0[i], y0[i], x1[i], y1[i]
        art[b:d, a:c] += (tone[i] - art[b:d, a:c]) * shut[i]
    # The lines between closed panes are drawn plain, for in the picture they still hold the ends of the finer ones.
    # On the float there is none where there was none, or its red beam would be crossed out.
    single = p.axis < 0
    closed = np.where(single, shut[p.parent], 0)[p.own].astype(np.float32)
    ink = cv2.dilate(closed, np.ones((3, 3))) * (~single * (1 - shut))[p.own]
    one, two = p.sides(art)
    bare = p.bare * smooth(-np.abs(one - two).max(-1), -24, -8) * (1 - p.house)[p.own]
    art = over(art, (one + two) * (0.22 + 0.28 * bare)[..., None], ink)

    # Where the lines go. The float rocks, the tree leans after it, the crowd shifts on its feet.
    line = p.axis >= 0
    u, v = np.where(p.axis == 0, (p.cut + 0.5) / p.w, x), np.where(p.axis == 1, (p.cut + 0.5) / p.w, y)
    rock = 0.011 * wave(2, 0)
    lean = 0.010 * np.clip(1 - v / 0.65, 0, 1) ** 1.4 * (wave(1, 0.1) + 0.35 * wave(3, 2 * u + v)) + 0.0016 * wave(3, 5 * u + 4 * v)
    dx = (p.float + p.tree) * rock * (1.07 - v) + p.tree * lean + 0.0045 * p.crowd * wave(2, p.feet)
    dy = (p.float + p.tree) * rock * (u - 0.485) * -1 + 0.0025 * p.crowd * wave(2, p.feet * 1.3 + 0.25)
    field = np.where(p.axis == 0, dx, dy) * p.w
    # In the houses every line has its own slow way to and fro.
    low, high = np.where(p.axis == 0, p.box[:, 0], p.box[:, 1]), np.where(p.axis == 0, p.box[:, 2], p.box[:, 3])
    room = np.minimum(p.cut - low, high - 1 - p.cut)
    play = np.minimum(0.32 * room, 3.2) * p.house * (p.sure > 0.5) * smooth(-p.size, -6, -5)
    own = play * wave(1 + (p.luck[:, 2] > 0.6), p.luck[:, 1] + 2 * away)
    box, drift = p.box.copy(), np.zeros((len(p.box), 4), np.float32)
    lines = np.zeros(len(p.box), np.float32)
    for ranked in p.ranks:
        k = p.axis[ranked]
        lo, hi, cut = low[ranked], high[ranked], p.cut[ranked]
        share = (cut - lo) / np.maximum(hi - lo - 1, 1)
        slip = drift[ranked, k] * (1 - share) + drift[ranked, k + 2] * share + own[ranked]
        now = np.clip(cut + field[ranked] + slip, box[ranked, k] + 1, np.maximum(box[ranked, k + 2] - 2, box[ranked, k] + 1))
        end = np.where(share < 0.5, box[ranked, k], box[ranked, k + 2] - 1)
        now = now + (end - now) * shut[ranked]
        one, two = p.kids[ranked].T
        for kid in (one, two):
            box[kid], drift[kid] = box[ranked], drift[ranked]
        box[one, k + 2], box[two, k] = now, now + 1
        drift[one, k + 2] = drift[two, k] = slip
        lines[ranked] = now

    # Every pane and every line is drawn from its own place in the picture to where it is now.
    fx, fy = p.px.copy(), p.py.copy()
    old, new = p.box.copy(), box
    at = np.flatnonzero(line)
    k = p.axis[at]
    old[at, k], old[at, k + 2] = p.cut[at], p.cut[at] + 1
    new[at, k], new[at, k + 2] = lines[at], lines[at] + 1
    first = np.ceil(new - 0.5).astype(int)
    grow = (old[:, 2:] - old[:, :2]) / np.maximum(new[:, 2:] - new[:, :2], 1e-3)
    start = old[:, :2] + (0.5 - new[:, :2]) * grow - 0.5
    along = np.arange(max(p.shape), dtype=np.float32)
    for (a, b, c, d), (gx, gy), (sx, sy) in zip(first.tolist(), grow.tolist(), start.tolist()):
        if c > a and d > b:
            fx[b:d, a:c] = along[a:c] * gx + sx
            fy[b:d, a:c] = (along[b:d] * gy + sy)[:, None]
    return cv2.remap(np.clip(art, 0, 255), fx, fy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
