import cv2
import numpy as np

from motion_kit import TAU, blur, noise, over, smooth

SECONDS = 8
COARSER = -8

# Everything below is in pixels of the picture, 736 across.
LEAF = (152, 314, 163, 321)  # A red leaf between the tails.
# The scraps in the sky, each cut out by one or more boxes: left, top, right, foot.
SCRAPS = [
    [(94, 0, 215, 53), (64, 9, 96, 15)], [(203, 34, 230, 50)], [(175, 57, 250, 71)], [(26, 0, 64, 11)], [(66, 63, 132, 98)], [(139, 90, 172, 106)],
    [(207, 80, 238, 96)], [(191, 87, 201, 96)], [(266, 8, 305, 40)], [(258, 60, 287, 95)], [(293, 48, 311, 66)], [(330, 23, 358, 52)],
    [(0, 68, 25, 91)], [(13, 86, 38, 100)], [(22, 100, 38, 113)], [(20, 115, 40, 128)], [(38, 98, 70, 131)], [(0, 91, 13, 111)],
    [(69, 104, 188, 158)], [(182, 116, 211, 141)], [(174, 156, 203, 175)], [(252, 143, 280, 178)], [(328, 171, 344, 193)], [(324, 221, 338, 232)],
    [(128, 166, 163, 199)], [(0, 168, 123, 224)], [(123, 204, 146, 226)], [(97, 218, 109, 229)], [(286, 126, 321, 154)], [(321, 127, 337, 149)],
    [(346, 204, 359, 222)], [(356, 172, 384, 194)], [(384, 183, 403, 203)], [(359, 194, 397, 223)], [(387, 214, 411, 240)], [(411, 224, 425, 244)], [(424, 211, 453, 238)],
    [(400, 179, 429, 194)], [(369, 259, 385, 277)], [(437, 298, 453, 313)], [(412, 313, 424, 324)], [(421, 317, 437, 333)],
    [(452, 320, 467, 332)], [(42, 234, 61, 248)], [(31, 259, 55, 270)], [(20, 268, 52, 289)], [(40, 269, 99, 303)], [(103, 284, 117, 298)],
    [(706, 205, 735, 231)], [(712, 168, 726, 183)], [(676, 0, 703, 14)], [(714, 0, 736, 12)], [(472, 2, 500, 27)], [(29, 138, 76, 168)],
    [(230, 309, 253, 319)], [(255, 311, 273, 321)], [(226, 0, 243, 14)], [(131, 246, 152, 259)], [LEAF],
]
# Two pods that hang from the heap by their stalks.
PODS = [
    [(463, 267), (470, 269), (493, 283), (494, 288), (484, 297), (479, 295), (480, 285), (463, 274)],
    [(474, 273), (481, 277), (467, 297), (467, 317), (450, 315), (450, 304), (455, 296), (466, 288)],
]
# The heap and all that stands on it, by a rough line round them. What the sky shows between stays sky.
HEAP = [
    (312, 118), (330, 118), (340, 58), (378, 58), (378, -9), (745, -9), (745, 379), (462, 379), (466, 350), (480, 336), (484, 318), (481, 298), (488, 274), (470, 264),
    (420, 264), (420, 250), (446, 246), (454, 238), (450, 212), (434, 206), (424, 184), (408, 174), (384, 182), (384, 172), (372, 150), (320, 146),
]
# Poles, lamps, roofs and masts in front of the sky, in boxes, the tails by their colour, and the wires as lines.
BOARD = (30, 329, 46, 345)
TAILS = (131, 310, 206, 370)
FRONT = [
    (289, 232, 299, 370), (237, 258, 294, 283), (298, 294, 326, 304), (297, 304, 336, 316), (296, 324, 309, 330), (326, 325, 350, 332), (304, 330, 322, 370),
    BOARD, (44, 330, 56, 370), (62, 333, 68, 370), (0, 353, 480, 370), (188, 348, 246, 370), (90, 345, 115, 370),
    (384, 316, 398, 370), (396, 344, 480, 370), (298, 346, 312, 370), (454, 260, 460, 272),
]
WIRES = [
    [(0, 303), (10, 303), (22, 307), (30, 309), (42, 308), (50, 310), (59, 313), (75, 313), (90, 319), (102, 318), (117, 324), (132, 324), (148, 329), (158, 328), (172, 333)],
    [(130, 268), (197, 268)], [(296, 289), (304, 293), (313, 296)], [(196, 334), (206, 338), (220, 338), (234, 343), (248, 342)], [(238, 360), (256, 358), (274, 353), (292, 353)],
    [(4, 341), (52, 341)], [(4, 346), (52, 345)],
]

# The paint, roughly: two broad pours and the runs beside them.
PAINT = [[(538, 160), (596, 160), (612, 190), (612, 379), (496, 379), (496, 330), (508, 320), (500, 296), (494, 290), (510, 262), (504, 215), (520, 200), (538, 200)]]
# Eyes: the box each is in, where its plain colour is taken, the iris and the glint as middle and radius, how far it looks, and when.
EYES = [
    ((582, 86, 617, 122), (587, 104), (600.3, 104.3, 9.6), (607.3, 98.4, 4.7), 3.2, 0.0),
    ((402, 20, 474, 57), (412, 44), (440.6, 58.6, 21), (453.6, 44.6, 9.4), 5.5, 0.12),
]
# Red lamps: middle, half width, half height.
LAMPS = [(251, 265, 5.5, 5.5, 0.0), (314, 299, 4.5, 3.5, 0.5), (177, 363, 3, 3, 0.25)]


def fill(art, keep, across, down=None):
    """What is kept, spread smoothly over what is not."""
    keep = keep.astype(np.float32)
    out, left = np.zeros_like(art), np.ones(keep.shape, np.float32)
    for k in (1, 2, 4, 8, 16):
        by = dict(sigmaX=across * k, sigmaY=(down or across) * k)
        much = cv2.GaussianBlur(keep, (0, 0), **by)
        here = left * smooth(much, 0.02, 0.2) if k < 16 else left
        out += (cv2.GaussianBlur(art * keep[..., None], (0, 0), **by) / (much + 1e-5)[..., None]) * here[..., None]
        left = left - here
    return over(out, art, np.minimum(keep, 1))


def shape(p, points):
    field = np.zeros(p.shape, np.uint8)
    cv2.fillPoly(field, [np.int32(points)], 1)
    return field > 0


def boxes(p, many):
    field = np.zeros(p.shape, bool)
    for x0, y0, x1, y1 in many:
        field[y0:y1, x0:x1] = True
    return field


def ready(p):
    """Takes the picture apart: sky with its chart, scraps, what stands still in front, and the paint."""
    b, g, r = p.b, p.g, p.r
    pale = (np.minimum(b, r) > 238) & (g > 185)
    near = fill(p.art, pale, 3)
    ink = (abs(p.art - near).max(-1) > 9) | ~pale
    heap = shape(p, HEAP)
    front = np.zeros(p.shape, np.uint8)
    for line in WIRES:
        cv2.polylines(front, [np.int32(line)], False, 1, 2)
    wires = cv2.dilate(front, np.ones((3, 3))) > 0
    tails = boxes(p, [TAILS]) & ~boxes(p, [LEAF]) & ((b < 120) | (g < 200) & (p.py > 335))
    label, size = cv2.connectedComponentsWithStats(tails.astype(np.uint8))[1:3]
    tails &= size[label, 4] > 12
    front = (front > 0) | (boxes(p, FRONT) & ((b < 232) | (g < 200) & (p.py > 345))) | tails
    front = cv2.morphologyEx(front.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3)))
    front = cv2.dilate(front, np.ones((3, 3))) > 0

    # Each scrap with its own outline filled in; the small specks between them are gathered up by nearness.
    # Low down only what is dark belongs to a scrap, and not the bank of cloud it floats before.
    cloud = (p.py > 312) & ((p.px > 400) | (p.px < 200)) & (g > 170)
    taken, parts = front.copy(), []
    pods = shape(p, PODS[0]) | shape(p, PODS[1])
    for where in [pods] + [boxes(p, s) & ~cloud for s in SCRAPS]:
        part = ink & where & ~taken
        taken |= part
        parts.append(part)
    # The rim of a scrap goes with it, even where it reaches out of its box.
    for _ in range(3):
        for k, part in enumerate(parts):
            rim = (cv2.dilate(part.astype(np.uint8), np.ones((3, 3))) > 0) & ink & ~taken & ~heap & (p.py < 164)
            taken |= rim
            parts[k] = part | rim
    specks = ink & ~taken & ~heap & (p.py < 164)
    # What grows out of the heap stays on it.
    label = cv2.connectedComponents((specks | ink & heap & ~taken).astype(np.uint8))[1]
    rooted = specks & np.isin(label, np.unique(label[ink & heap & ~taken]))
    specks &= ~rooted
    specks &= ~((p.px > 196) & (p.px < 236) & (p.py > 160))  # The tip of the chart is no speck.
    count, label = cv2.connectedComponents(cv2.dilate(specks.astype(np.uint8), np.ones((7, 7))))
    named = len(parts)
    parts += [specks & (label == k) for k in range(1, count)]
    solid = []
    for k, part in enumerate(parts):
        whole = cv2.dilate(part.astype(np.uint8), np.ones((3, 3)))
        if k < named:  # Between loose specks the sky is seen, and whatever floats behind them.
            rings = cv2.findContours(whole, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]
            cv2.drawContours(whole, rings, -1, 1, -1)
        solid.append(whole > 0)
    stay = (ink & heap | rooted) & ~np.any(solid, axis=0)
    # White spots inside the heap, such as the glint of an eye, belong to it and not to the sky.
    count, label, size = cv2.connectedComponentsWithStats((heap & ~stay).astype(np.uint8), connectivity=4)[:3]
    stay |= heap & (size[label, 4] < 420) & ~np.any(solid, axis=0)
    gone = cv2.dilate((np.any(solid, axis=0) | front | stay).astype(np.uint8), np.ones((3, 3))) > 0
    # The chart is closed up across the wires, from above and below; the rest of the sky from all round.
    alone = wires & ~cv2.dilate((boxes(p, FRONT) & front | tails).astype(np.uint8), np.ones((3, 3))).astype(bool)
    brown = cv2.dilate(tails.astype(np.uint8), np.ones((5, 5))) > 0
    p.bare = fill(p.art, ~alone & ~brown, 0.5, 2)
    keep = (~gone | (cv2.dilate(alone.astype(np.uint8), np.ones((3, 3))) > 0)) & ~brown
    # By the heap only clean sky is spread, and none of the heap's own edge.
    by_heap = cv2.dilate((stay | solid[0]).astype(np.uint8), np.ones((13, 13))) > 0
    clean = pale | (np.minimum(b, g) > 215) & (p.py > 318)
    p.bare = np.where(keep[..., None], p.bare, fill(p.bare, keep & (clean | ~by_heap), 1.2))
    # Behind the dark board the streak of the chart runs on down, nearly to its foot.
    x0, y0, x1, y1 = BOARD
    p.bare[y1 - 2 : y1 + 1, x0 - 1 : x1 + 1] = p.bare[y1 + 1 : y1 + 3, x0 - 1 : x1 + 1].mean(0)
    p.bare[y0 - 1 : y1 - 2, x0 - 1 : x1 + 1] = p.bare[y0 - 4 : y0 - 1, x0 - 1 : x1 + 1].mean(0)
    # What stands in front brings no rim of its own sky with it.
    core = cv2.erode(front.astype(np.uint8), np.ones((5, 5)))
    p.front = np.clip(blur(front, 0.7) * 1.3, 0, 1) * np.maximum(core, smooth(abs(p.art - p.bare).max(-1), 5, 24))
    thin = np.zeros(p.shape, np.float32)
    for line in WIRES:
        cv2.polylines(thin, [np.int32(line)], False, 0.45, 1, cv2.LINE_AA)
    # A wire is as strong as it darkens the sky, so no pale rim of it lies on the chart when that rises behind it.
    clear = p.bare @ np.float32((0.11, 0.59, 0.3))
    wire = np.clip((clear - p.light) / np.maximum(clear - 125, 1), 0, 1)
    p.front = np.where(alone, np.maximum(wire, thin * smooth(-clear, -240, -215)), p.front)
    p.still = np.where(alone[..., None], np.float32(125), p.art)
    p.stay = np.clip(blur(cv2.dilate(stay.astype(np.uint8), np.ones((3, 3))), 0.7) * 1.2, 0, 1)

    # The chart rises and falls between the open sky and the roofs, and hardly at all where the sea of cloud begins.
    p.rise = smooth(p.py, 100, 190) * (1 - 0.7 * smooth(p.py, 318, 346)) * (1 - smooth(p.py, 350, 369))
    p.high = 1 - smooth(p.py, 105, 185)
    p.late = 0.5 * noise(p.shape, 7, 3)[:1] + 0.1 * noise(p.shape, 5, 4)

    ready_paint(p)
    ready_blocks(p)
    rng = np.random.default_rng(8)
    p.scraps = []
    for k, whole in enumerate(solid):
        ys, xs = np.nonzero(whole)
        if not len(ys):
            continue
        box = slice(max(ys.min() - 12, 0), ys.max() + 13), slice(max(xs.min() - 14, 0), xs.max() + 15)
        core = cv2.erode(whole[box].astype(np.uint8), np.ones((3, 3)))
        edge = blur(whole[box], 0.6) * smooth(abs(p.art[box] - p.bare[box]).max(-1), 3, 26)
        see = np.maximum(edge, np.clip(blur(core, 0.6), 0, 1))
        # The colour of the edge without the sky that is mixed into it.
        own = p.bare[box] + (p.art[box] - p.bare[box]) / np.maximum(see, 0.25)[..., None]
        size = np.sqrt(len(ys))
        far = np.interp(size, (4, 20, 70), (6.5, 6, 3.5)) * (0.6 if xs.max() > 312 and ys.min() > 60 else 1)  # Less room by the heap.
        lean = np.interp(size, (4, 20, 70), (9, 6, 1.6))
        go = dict(x=far * rng.uniform(0.7, 1.3), y=far * rng.uniform(0.6, 1.0), lean=lean * rng.uniform(0.6, 1.2) * rng.choice((-1, 1)))
        go.update(at=rng.random(3), turns=(1, rng.integers(1, 3), 1), mid=(float(xs.mean() - box[1].start), float(ys.mean() - box[0].start)), top=ys.min() < 2, rank=0 if k == 0 else 1 if k >= named else 2)  # The larger scraps go over the specks.
        if k == 0:
            go.update(x=0, y=0, lean=3.2, mid=(float(478 - box[1].start), float(262 - box[0].start)))
        p.scraps.append((box, np.clip(own, 0, 255), see, go))
    p.scraps.sort(key=lambda s: s[-1]["rank"])


def ready_paint(p):
    b, g, r = p.b, p.g, p.r
    vivid = np.maximum(np.minimum(b, g) - r, np.minimum(b, r) - g)
    area = np.any([shape(p, s) for s in PAINT], axis=0)
    # Low down the paint is dark as well as bright, and nothing lies on it.
    deep = shape(p, [(550, 262), (602, 262), (602, 379), (550, 379)])
    wet = area & ((vivid > 60) | deep)
    wet = cv2.morphologyEx(wet.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 2)))
    count, label, size = cv2.connectedComponentsWithStats(wet)[:3]
    wet = (label > 0) & (size[label, 4] > 110)
    p.wet = smooth(blur(wet, 0.6), 0.3, 0.85)
    p.paint = fill(p.art, cv2.erode(wet.astype(np.uint8), np.ones((3, 3))) * ((vivid > 55) | (p.art.max(-1) < 100)) * (p.py < 362), 0.8, 4)
    # Pale dots at the edges of what was cut away would run down with it, so each column is evened out a little.
    p.paint = np.median([np.roll(p.paint, k, 0) for k in range(-3, 4)], axis=0).astype(np.float32)
    # Strands of the pour, each with its own pace: how often each pattern goes by in the loop, its height, and its grain.
    rng = np.random.default_rng(12)
    p.strands = []
    for turns, high, wide, rows in ((1, 170, 11, 4), (2, 130, 6, 3), (3, 110, 3, 2)):
        across = int(p.w / wide)
        grid = rng.uniform(-1, 1, (rows, across)).astype(np.float32)
        grid = cv2.resize(np.pad(grid, ((3, 3), (0, 0)), mode="wrap"), (p.w, (rows + 6) * 40), interpolation=cv2.INTER_CUBIC)
        shift = np.interp(p.px[0], np.linspace(0, p.w, across), rng.random(across)).astype(np.float32)
        p.strands.append((turns, high, rows, grid, shift))


def pour(p, t):
    """The paint, on its way down without a stop, strand by strand."""
    runs = []
    for turns, high, rows, grid, shift in p.strands:
        at = (p.py / high - turns * t + shift) % 1
        runs.append(cv2.remap(grid, p.px, (at * rows + 3) * 40 - 0.5, cv2.INTER_LINEAR))
    slow, mid, fine = runs
    # Light and dark are drawn down in tongues, and two copies half a turn apart carry the colour itself along.
    drawn = 15 * slow + 6 * mid
    late = p.strands[0][4] * 2
    a = (2 * t + late) % 1
    b = (a + 0.5) % 1
    share = smooth(abs(2 * a - 1), 0.1, 0.9)
    one, two = (cv2.remap(p.paint, p.px, np.float32(p.py - 52 * (k - 0.5) - drawn), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT) for k in (a, b))
    mixed = over(one, two, np.broadcast_to(share, p.shape))
    lit = 0.1 * slow + 0.18 * mid + 0.16 * fine
    return mixed * (1 + lit)[..., None] + (np.maximum(lit, 0) * 45)[..., None]


def ready_blocks(p):
    """Blocks and strips of the heap, and when each slips."""
    ground = shape(p, [
        (425, 64), (736, 64), (736, 128), (712, 146), (690, 156), (646, 175), (676, 205), (692, 232), (700, 262), (704, 300), (736, 312), (736, 344), (690, 348),
        (640, 362), (612, 366), (612, 300), (506, 340), (500, 330), (490, 318), (504, 278), (468, 262), (458, 236), (458, 206), (432, 180), (436, 140),
    ])
    wet = p.wet > 0.3
    pale = p.art.min(-1) > 225
    shut = boxes(p, [(484, 288, 512, 332), (432, 134, 482, 192), (580, 84, 618, 124), (640, 80, 672, 185), (672, 112, 736, 126)])
    rng = np.random.default_rng(21)
    p.blocks, tries = [], 0
    while len(p.blocks) < 72 and tries < 20000:
        tries += 1
        kind = rng.random()
        w, h = (rng.integers(26, 70), rng.integers(4, 9)) if kind < 0.35 else (rng.integers(14, 36), rng.integers(10, 24)) if kind < 0.85 else (rng.integers(40, 60), rng.integers(18, 30))
        x, y = int(rng.integers(425, p.w - w + 1)), int(rng.integers(60, p.h - h + 1))
        box = slice(y, y + h), slice(x, x + w)
        if ground[box].mean() < 0.97 or wet[box].mean() > 0.12 or shut[box].any() or pale[y : y + h, max(x - 13, 0) : x + w + 13].mean() > 0.22 or (p.stay[y : y + h, max(x - 13, 0) : x + w + 13] < 0.5).mean() > 0.03:
            continue
        far = float(rng.uniform(5, 13) * rng.choice((-1, 1)))
        when = float(rng.random())
        # Two blocks that overlap must not be out at once.
        if any(x < X + W and X < x + w and y < Y + H and Y < y + h and min((when - k) % 1, (k - when) % 1) < 0.42 for X, Y, W, H, _, k in p.blocks):
            continue
        p.blocks.append((x, y, int(w), int(h), far, when))


def blocks(p, out, t):
    """Small blocks and strips of the heap slip sideways, wait there, and slip back."""
    for x, y, w, h, far, when in p.blocks:
        a = (t + when) % 1
        slip = far * float(smooth(a, 0.0, 0.13) - smooth(a, 0.27, 0.4))
        if abs(slip) < 0.02:
            continue
        rows = slice(y, y + h), slice(x, x + w)
        out[rows] = cv2.remap(p.art, p.px[rows] - slip, p.py[rows], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)


def scraps(p, out, t, which):
    """Every scrap bobs, drifts and leans by itself."""
    for box, own, see, go in which:
        a, b, c = (np.sin(TAU * (n * t + at)) for n, at in zip(go["turns"], go["at"]))
        dx, dy = go["x"] * a, go["y"] * b
        if go["top"]:
            dy = 0.6 * (dy - go["y"])  # Cut off by the edge of the picture, so it must not come down from it.
        turn = cv2.getRotationMatrix2D(go["mid"], go["lean"] * c, 1)
        turn[:, 2] += dx, dy
        h, w = see.shape
        how = dict(flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        out[box] = over(out[box], cv2.warpAffine(own, turn, (w, h), **how), np.clip(cv2.warpAffine(see, turn, (w, h), **how), 0, 1))


def sky(p, t):
    """The pale columns drift to the right, and a wave travels along the chart, whose peaks rise and fall."""
    x = p.px
    wave = 11 * np.sin(TAU * (x / 230 - t)) + 6 * np.sin(TAU * (x / 97 - 2 * t + 0.3)) + 2.2 * np.sin(TAU * (x / 33 - 4 * t))
    dy = p.rise * wave
    sway = 7 * np.sin(TAU * (t + p.py / 90)) * smooth(p.py, 325, 345) * smooth(x, 150, 210)
    a = (t + p.late) % 1
    b = (a + 0.5) % 1
    share = smooth(abs(2 * a - 1), 0.1, 0.9)
    one, two = (cv2.remap(p.bare, x - 46 * p.high * (k - 0.5) - sway, p.py - dy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT) for k in (a, b))
    return over(one, two, share)


def eyes(p, out, t):
    """The big eyes look slowly to one side and back."""
    for (x0, y0, x1, y1), (cx, cy), iris, glint, far, when in EYES:
        box = slice(y0, y1), slice(x0, x1)
        x, y = p.px[box], p.py[box]
        plain = np.broadcast_to(p.art[cy, cx], out[box].shape)
        look = far * float(smooth(np.sin(TAU * (t + when)), -0.8, 0.8) * 2 - 1)
        disc = lambda at, wider: np.clip(at[2] + wider + 0.5 - np.hypot(x - at[0] - look * (wider < 1), y - at[1]), 0, 1)
        was = np.maximum(disc(iris, 2.5) * smooth(p.r[box] - p.g[box], 30, 80), disc(glint, 2.5))
        now = np.maximum(disc(iris, 0), disc(glint, 0))
        # Whatever lies over the eye stays over it.
        eye = np.clip(was + smooth(-abs(p.art[box] - plain).max(-1), -60, -30), 0, 1)
        moved = cv2.remap(p.art, x - look, y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        out[box] = over(over(out[box], plain, was), moved, now * eye)


def glitch(p, t):
    """The paint pours, a wave runs along the chart, the scraps float, and blocks of the heap slip out of place and back."""
    if not hasattr(p, "bare"):
        ready(p)
    out = sky(p, t)
    scraps(p, out, t, p.scraps[1:])
    front = p.still.copy()
    blocks(p, front, t)
    eyes(p, front, t)
    front = over(front, pour(p, t), p.wet)
    for x, y, wide, high, when in LAMPS:
        box = slice(int(y - high - 3), int(y + high + 4)), slice(int(x - wide - 3), int(x + wide + 4))
        spot = smooth(-np.hypot((p.px[box] - x) / wide, (p.py[box] - y) / high), -1.2, -0.7) * smooth(p.r[box] - p.g[box], 15, 60)
        front[box] *= 1 + (spot * (-0.3 + 0.42 * np.sin(TAU * (2 * t + when))))[..., None]
    out = over(out, front, np.maximum(p.front, p.stay))
    scraps(p, out, t, p.scraps[:1])
    return out
