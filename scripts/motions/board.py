import cv2
import numpy as np

from motion_kit import TAU, blur, over, smooth

SECONDS = 7
COARSER = 4

# Everything below is in pixels of the picture, 736 across.
FIGURE = [
    (371, 476), (378, 473), (386, 474), (393, 478), (397, 486), (400, 494), (401, 503), (400, 512), (398, 521), (395, 526), (393, 535), (391, 548),
    (389, 560), (391, 572), (391, 580), (388, 590), (384, 600), (382, 608), (381, 615), (383, 625), (385, 640), (385, 655), (385, 664), (388, 660),
    (391, 655), (390, 650), (396, 647), (401, 645), (406, 645), (407, 650), (404, 660), (398, 670), (392, 681), (391, 690), (398, 687), (404, 690),
    (403, 698), (396, 701), (383, 699), (380, 702), (380, 712), (379, 720), (382, 730), (387, 735), (390, 742), (391, 752), (392, 760), (396, 763),
    (402, 771), (407, 777), (415, 783), (425, 788), (435, 795), (446, 802), (456, 806), (466, 808), (475, 812), (482, 819), (492, 829), (500, 835),
    (508, 841), (516, 846), (524, 845), (532, 848), (538, 852), (541, 858), (537, 866), (528, 868), (518, 867), (513, 859), (510, 852), (503, 848),
    (494, 845), (486, 843), (478, 838), (468, 832), (458, 826), (450, 819), (440, 812), (430, 806), (424, 800), (421, 812), (420, 822), (414, 829),
    (406, 834), (397, 835), (390, 832), (384, 828), (378, 823), (372, 818), (370, 811), (365, 805), (360, 798), (356, 800), (350, 802), (343, 806),
    (335, 810), (320, 812), (300, 817), (286, 821), (278, 826), (270, 831), (260, 836), (250, 842), (240, 847), (233, 852), (229, 858), (222, 860),
    (205, 859), (199, 857), (199, 850), (205, 844), (210, 840), (214, 837), (224, 837), (232, 838), (240, 833), (250, 825), (260, 816), (268, 810),
    (274, 806), (281, 802), (293, 799), (302, 795), (312, 790), (322, 786), (327, 779), (330, 770), (332, 760), (334, 748), (334, 738), (336, 728),
    (338, 715), (337, 705), (336, 695), (333, 686), (324, 685), (321, 678), (324, 671), (331, 670), (332, 664), (334, 655), (333, 647), (336, 640),
    (339, 630), (341, 620), (343, 608), (344, 598), (344, 585), (346, 570), (350, 560), (355, 550), (360, 543), (363, 535), (366, 526), (369, 516),
    (372, 508), (374, 500), (372, 495), (374, 490), (370, 483), (369, 478),
]
# The big square chips, by the outer edge of their pins: left, top, right, foot, and how wide the row of pins is.
CHIPS = [
    (233, 746, 334, 825, 14), (419, 674, 518, 749, 13), (561, 722, 635, 817, 13), (409, 840, 498, 914, 12), (233, 865, 334, 946, 14),
    (419, 543, 521, 624, 14), (193, 268, 263, 366, 14),
]
# Traces the eye finds and a threshold does not. Each runs the way the current does, from a chip or a plug outwards.
TRACES = [
    [(0, 780), (17, 780)], [(47, 795), (47, 868), (52, 873), (100, 873), (125, 874), (128, 876), (137, 876), (148, 887)], [(47, 879), (99, 879), (112, 891)],
    [(3, 891), (68, 891), (72, 883), (97, 883), (108, 895)], [(135, 884), (147, 896), (175, 897)], [(142, 682), (106, 682)],
    [(92, 693), (93, 685), (110, 685), (111, 694)], [(43, 721), (79, 721)], [(72, 713), (88, 713)], [(105, 771), (145, 771)], [(149, 774), (184, 774)],
    [(140, 783), (104, 783)], [(80, 832), (64, 832)], [(229, 827), (164, 827)], [(228, 861), (196, 861)], [(226, 873), (190, 873)], [(232, 880), (192, 880)],
    [(103, 868), (124, 868)], [(108, 864), (123, 863)], [(153, 862), (157, 867), (162, 873), (166, 873)], [(130, 862), (147, 862), (154, 869), (162, 877), (175, 877)],
    [(130, 866), (143, 866), (150, 873), (159, 880)], [(140, 867), (155, 881)], [(139, 869), (152, 882)], [(124, 866), (132, 871), (137, 871), (150, 884)],
    [(211, 818), (195, 818)], [(231, 771), (226, 767), (217, 759), (200, 759)], [(222, 766), (200, 766)], [(216, 672), (186, 672)], [(218, 686), (200, 686)],
    [(218, 695), (200, 695)], [(256, 709), (244, 709), (232, 710), (205, 710)], [(247, 713), (212, 713)], [(237, 718), (219, 718)],
    [(251, 721), (247, 724), (236, 724), (205, 723)], [(222, 725), (219, 728), (200, 728)], [(214, 733), (199, 733)], [(239, 738), (236, 741), (208, 741)],
    [(310, 671), (308, 669), (295, 656)], [(310, 677), (305, 677), (295, 667)], [(311, 684), (303, 680), (294, 670)], [(315, 705), (335, 705)],
    [(308, 699), (301, 692), (283, 692)], [(306, 702), (297, 693)], [(303, 704), (297, 697), (283, 697)], [(301, 710), (296, 704), (287, 704)],
    [(301, 716), (290, 716), (286, 712)], [(302, 721), (288, 721)], [(303, 711), (310, 718)], [(439, 750), (439, 772)], [(437, 750), (435, 756), (411, 757)],
    [(466, 750), (467, 765), (469, 774), (477, 775)], [(497, 750), (497, 760), (494, 767)], [(518, 692), (572, 692)], [(518, 696), (574, 696)],
    [(518, 710), (547, 710), (556, 703), (567, 700), (574, 694)], [(518, 718), (547, 718), (556, 710)], [(518, 726), (538, 726)], [(518, 732), (545, 732)],
    [(561, 756), (511, 756)], [(561, 763), (545, 778)], [(561, 800), (521, 798), (514, 801), (480, 803)], [(435, 664), (411, 664)],
    [(496, 666), (527, 665), (535, 672), (543, 673), (543, 690)], [(540, 789), (512, 789)], [(540, 806), (545, 811), (544, 826), (549, 830)],
    [(540, 803), (546, 809), (546, 823), (551, 829)], [(543, 802), (549, 808), (549, 823), (553, 826)], [(569, 842), (562, 848)], [(563, 869), (556, 876)],
    [(561, 863), (556, 867)], [(600, 817), (600, 843), (596, 847)], [(563, 856), (604, 856)], [(604, 859), (617, 847)], [(634, 850), (645, 840), (647, 832)],
    [(634, 742), (644, 742)], [(635, 753), (656, 753)], [(632, 771), (641, 771)], [(632, 800), (640, 799), (641, 786), (652, 785)], [(688, 818), (688, 828)],
    [(708, 837), (726, 837)], [(704, 862), (716, 854), (726, 850)], [(417, 841), (417, 832), (446, 831)], [(393, 835), (362, 835)], [(320, 831), (358, 831)],
    [(322, 853), (350, 853)], [(497, 878), (508, 878), (509, 887)],
]
# Straight rows of pins that a light runs along: from, to.
ROWS = [
    (219, 655, 219, 704), (312, 535, 312, 697), (568, 868, 568, 920), (604, 868, 604, 920), (558, 640, 558, 688), (623, 640, 623, 688), (31, 660, 31, 735),
    (30, 884, 30, 776), (384, 922, 384, 842), (367, 308, 367, 462), (453, 462, 453, 308), (536, 475, 536, 292), (599, 292, 599, 475), (663, 475, 663, 292), (718, 292, 718, 475),
]
# The long glossy resistor packs, which a highlight slides along: left, top, right, foot.
PACKS = [
    (91, 693, 103, 777), (91, 785, 103, 868), (109, 696, 120, 767), (127, 696, 138, 767), (110, 787, 120, 859), (127, 787, 138, 859), (147, 686, 159, 769),
    (147, 777, 159, 861), (347, 842, 364, 925), (387, 841, 410, 925), (493, 812, 536, 825), (537, 832, 550, 880), (291, 284, 304, 366), (308, 284, 321, 366),
    (472, 384, 485, 465), (489, 384, 502, 465), (594, 503, 608, 586), (640, 503, 654, 586), (686, 503, 700, 586), (259, 996, 271, 1080), (275, 1004, 286, 1080),
    (292, 1000, 304, 1080), (353, 996, 365, 1080), (365, 1004, 376, 1080), (385, 998, 397, 1080), (510, 82, 523, 162), (510, 172, 523, 252), (657, 174, 669, 256),
]
# Small parts that glow from within and dim: middle, half width, half height, times in the loop, when, how far they dim, how far they glow.
LAMPS = [
    (660, 863, 9, 9, 2, 0.1, 0.35, 0.6), (587, 846, 6, 5, 3, 0.5, 0.3, 0.7), (623, 851, 8, 5, 3, 0.8, 0.3, 0.7), (485, 773, 12, 4, 3, 0.3, 0.25, 0.6),
    (170, 681, 3, 5, 2, 0.00, 0.5, 0.35), (165, 731, 3, 5, 2, 0.12, 0.5, 0.35), (168, 783, 3, 6, 2, 0.24, 0.5, 0.35), (168, 836, 3, 6, 2, 0.36, 0.5, 0.35),
    (192, 682, 3, 5, 2, 0.50, 0.5, 0.1), (185, 731, 3, 5, 2, 0.62, 0.5, 0.1), (184, 783, 3, 6, 2, 0.74, 0.5, 0.1), (182, 836, 3, 6, 2, 0.86, 0.5, 0.1),
    (92, 672, 6, 9, 2, 0.6, 0.3, 0.6), (598, 708, 11, 5, 2, 0.7, 0.25, 0.5), (580, 490, 8, 4, 2, 0.0, 0.3, 0.7), (625, 490, 8, 4, 2, 0.2, 0.3, 0.7),
    (671, 490, 8, 4, 2, 0.4, 0.3, 0.7), (720, 490, 8, 4, 2, 0.6, 0.3, 0.7), (235, 627, 8, 5, 2, 0.3, 0.3, 0.7), (242, 1115, 8, 5, 2, 0.1, 0.3, 0.7),
    (278, 1115, 8, 5, 2, 0.5, 0.3, 0.7), (650, 995, 8, 4, 2, 0.9, 0.3, 0.7), (649, 1030, 8, 4, 2, 0.4, 0.3, 0.7), (698, 1046, 12, 4, 2, 0.7, 0.3, 0.6),
    (696, 1130, 12, 4, 2, 0.2, 0.3, 0.6), (293, 415, 5, 12, 2, 0.8, 0.3, 0.6),
]
# The bright round tops of the capacitors: middle and radius.
CAPS = [
    (68, 783, 14), (69, 817, 7), (67, 854, 15), (163, 408, 9), (201, 409, 8), (191, 526, 10), (125, 581, 11), (215, 1243, 12), (254, 1246, 16), (428, 1216, 10),
]
LENGTH = 350  # How far the current runs in a loop.


def ready(p):
    """Where the traces run and how far along them each point is, the pins, and the figure's outline."""
    z = 2
    big = cv2.resize(p.art, None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC)
    b, g, r = np.moveaxis(big, -1, 0)
    soft = blur(g, 0.8 * z)
    xx, yy, xy = (cv2.Sobel(soft, cv2.CV_32F, *k, ksize=5) for k in ((2, 0), (0, 2), (1, 1)))
    lean = np.sqrt((xx - yy) ** 2 + 4 * xy**2)
    ridge = np.clip((lean - xx - yy) / 2 - 0.8 * abs(xx + yy + lean) / 2, 0, None) / 64

    figure = np.zeros(p.shape, np.float32)
    cv2.fillPoly(figure, [np.int32(FIGURE)], 1)
    p.figure, clear = blur(figure, 0.7), 1 - cv2.dilate(figure, np.ones((3, 3)))
    shut = cv2.dilate(figure, np.ones((5, 5)))
    for x0, y0, x1, y1, _ in CHIPS:
        shut[y0:y1, x0:x1] = 1
    shut = cv2.resize(shut, None, fx=z, fy=z, interpolation=cv2.INTER_NEAREST) > 0

    along, owner, places = np.zeros(shut.shape, np.float32), np.zeros(shut.shape, np.int32), [(0, 0)]
    for path in TRACES:
        s = 0
        for (x0, y0), (x1, y1) in zip(path, path[1:]):
            far = np.hypot(x1 - x0, y1 - y0)
            for k in np.arange(0, far, 0.5):
                x, y = (round(z * (a + (b - a) * k / far)) for a, b in ((x0, x1), (y0, y1)))
                box = slice(max(y - 3, 0), y + 4), slice(max(x - 3, 0), x + 4)
                along[box] = np.where(owner[box] == len(places), along[box], s + k)
                owner[box] = len(places)
            s += far
        places.append(path[0])
    hand = (owner > 0) & ~shut

    # The lettering must not light, so what is close to white is left out. The rest of the traces find their own way.
    pale = (np.minimum(np.minimum(b, g), r) > 165).astype(np.uint8)
    hand &= cv2.dilate(pale, np.ones((3, 3))) == 0
    live = (blur(g - np.maximum(b, r), 0.6 * z) > 4) & (ridge > 0.7) & ~shut & ~hand & (cv2.dilate(pale, np.ones((7, 7))) == 0)
    label, stats = cv2.connectedComponentsWithStats(live.astype(np.uint8), connectivity=8)[1:3]
    label = np.where(np.maximum(stats[:, 2], stats[:, 3])[label] > 11 * z, label, 0) * live
    down, across = np.mgrid[0 : p.h * z, 0 : p.w * z]

    def last(rank):
        """The point of each trace that comes last by `rank`."""
        ys, xs = np.nonzero(label)
        order = np.lexsort((-rank[ys, xs], label[ys, xs]))
        first = np.unique(label[ys, xs][order], return_index=True)[1]
        return ys[order][first], xs[order][first]

    def walk(ys, xs):
        """How many steps along its trace each point is from these."""
        far, step = np.full(label.shape, -1, np.int32), 0
        while len(ys):
            far[ys, xs] = step
            step += 1
            hops = [(0, 1), (0, -1), (1, 0), (-1, 0)] + [(1, 1), (1, -1), (-1, 1), (-1, -1)] * (step % 2)
            ys, xs = (np.concatenate([a + hop[k] for hop in hops]).clip(0, label.shape[k] - 1) for k, a in enumerate((ys, xs)))
            spot = np.unique((ys * label.shape[1] + xs)[(label[ys, xs] > 0) & (far[ys, xs] < 0)])
            ys, xs = spot // label.shape[1], spot % label.shape[1]
        return far

    start = last(walk(*last(-down - across)))
    along = np.where(label > 0, walk(*start) / z, along)
    turns, when = np.zeros(len(places) + len(stats)), np.zeros(len(places) + len(stats))
    rng = np.random.default_rng(5)
    for k, (x, y) in [*enumerate(places), *((len(places) + label[y, x], (x / z, y / z)) for y, x in zip(*start))]:
        turns[k] = 4 + (np.sin(x / 57 + y / 83) > 0.4) - (np.sin(x / 71 - y / 49) > 0.5)
        when[k] = x / 190 + y / 130 + rng.uniform(-0.05, 0.05)  # Neighbours in a bundle run one behind the other.
    ys, xs = np.nonzero((label > 0) | hand)
    who = np.where(label > 0, label + len(places), owner)[ys, xs]
    p.at = ys // z * p.w + xs // z
    p.lit = np.where(hand[ys, xs], smooth(ridge[ys, xs], 0.3, 2.2), smooth(ridge[ys, xs], 0.6, 3.2)) / z**2
    p.turns, p.gap = turns[who], LENGTH / turns[who]
    p.when = when[who] - along[ys, xs] / p.gap

    # A part at the end of a trace glows as the current reaches it.
    p.lamps = []
    for x, y, wide, high, times, at, dim, up in LAMPS:
        for k, path in enumerate(TRACES, 1):
            if np.hypot(path[-1][0] - x, path[-1][1] - y) < 13:
                times, at = turns[k], sum(np.hypot(c - a, d - b) for (a, b), (c, d) in zip(path, path[1:])) * turns[k] / LENGTH - when[k]
        p.lamps.append((x, y, wide, high, times, at, dim, up))

    # The pins, and how far round its chip or down its row each one stands.
    fine = smooth(p.light - blur(p.light, 2.2), -6, 22) * smooth(p.light, 60, 125) * clear
    p.pins, p.round = np.zeros(p.shape, np.float32), np.zeros(p.shape, np.float32)
    for k, (x0, y0, x1, y1, deep) in enumerate(CHIPS):
        w, h = x1 - x0, y1 - y0
        box = slice(y0, y1), slice(x0, x1)
        u, v = p.px[box] - x0, p.py[box] - y0
        top, right, foot, left = v < deep, u > w - deep, v > h - deep, u < deep
        p.round[box] = np.select([top, right, foot], [u, w + v, 2 * w + h - u], 2 * w + 2 * h - v) / (w + h) + 0.31 * k
        p.pins[box] = fine[box] * ((top | foot) ^ (left | right))
    for k, (x0, y0, x1, y1) in enumerate(ROWS):
        box = slice(min(y0, y1), max(y0, y1)), slice(x0 - 6, x0 + 7)
        p.round[box] = abs(p.py[box] - y0) / 150 + 0.37 * k
        p.pins[box] = np.maximum(p.pins[box], fine[box])


def board(p, t):
    """Current runs along the traces and round the pins, small parts glow, and a light passes over the board and the silver. Nothing shifts."""
    if not hasattr(p, "pins"):
        ready(p)
    out = p.art.copy()
    # Light slides along the glossy packs, turns on the round metal tops, and goes round the rim of the battery and over its face.
    for k, (x0, y0, x1, y1) in enumerate(PACKS):
        box = slice(y0, y1), slice(x0, x1)
        far = p.py[box] - y0 if y1 - y0 > x1 - x0 else p.px[box] - x0
        size = max(y1 - y0, x1 - x0)
        at = (2 * t - (x0 + 0.6 * y0) / 260) % 1 * (size + 90) - 45
        shine = np.exp(-(((far - at) / 15) ** 2)) * smooth(p.span[box], 30, 60)
        out[box] *= 1 + 0.5 * shine[..., None]
    for x, y, r in CAPS:
        box = slice(y - r - 2, y + r + 3), slice(x - r - 2, x + r + 3)
        dx, dy = p.px[box] - x, p.py[box] - y
        turn = 0.5 + 0.5 * np.cos(2 * np.arctan2(dy, dx) - TAU * (t + x / 90))
        out[box] *= 1 - (0.42 * turn * smooth(-np.hypot(dx, dy), -r, 1 - r) * smooth(p.light[box], 110, 170))[..., None]
    dx, dy = p.px - 698, p.py - 773
    far = np.hypot(dx, dy)
    rim = smooth(-abs(far - 45), -4, -1) * (0.5 + 0.5 * np.cos(np.arctan2(dy, dx) - TAU * t)) ** 4
    face = smooth(-far, -44, -41) * np.exp(-(((dx * 0.8 + dy * 0.6 + 100 - 200 * t) / 16) ** 2))
    out *= 1 + (0.9 * rim * smooth(p.light, 60, 130) + 0.6 * face)[..., None]
    # The three windows catch it one after another.
    for k, x in enumerate((562, 626, 692)):
        box = slice(365, 406), slice(x - 14, x + 15)
        dx, dy = p.px[box] - x, p.py[box] - 385
        glass = smooth(-np.maximum(abs(dx) / 11, abs(dy) / 16), -1, -0.8)
        shine = np.exp(-(((dx + 0.6 * dy + 60 - 120 * ((2 * t - 0.16 * k) % 1)) / 8) ** 2))
        out[box] += (glass * shine)[..., None] * np.float32([95, 80, 70])
    # Small parts glow quickly and dim slowly.
    for x, y, wide, high, times, at, dim, up in p.lamps:
        box = slice(y - 2 * high - 6, y + 2 * high + 7), slice(x - 2 * wide - 6, min(x + 2 * wide + 7, p.w))
        since = (times * t - at) % 1
        glow = smooth(since, 0, 0.25) * (1 - smooth(since, 0.25, 0.95))
        far = np.hypot((p.px[box] - x) / wide, (p.py[box] - y) / high)
        out[box] *= 1 + (smooth(-far, -1.2, -0.8) * (glow * (up + dim) - dim))[..., None]
        out[box] += (np.exp(-((far / 1.3) ** 2)) * smooth(-far, -2.2, -1) * glow * up * 0.3)[..., None] * p.art[y, x]
    # Two lights go round the pins of each chip.
    since = (2 * t - p.round) % 1
    out += (p.pins * smooth(since, 0, 0.05) * np.exp(-since / 0.16) * 105)[..., None] * np.float32([0.9, 1.0, 0.92])
    # Each trace carries short runs of light, each with a tail that dies away behind it.
    behind = (p.turns * t + p.when) % 1 * p.gap
    run = np.bincount(p.at, smooth(behind, 0, 5) * np.exp(-behind / 23) * p.lit, p.w * p.h).reshape(p.shape).astype(np.float32)
    out += run[..., None] * np.float32([135, 185, 130]) + blur(run, 3)[..., None] * np.float32([38, 88, 36])
    # A broad light passes over the whole board. It is over the silver at the middle of the loop, as the gleam below is.
    way = p.px * 0.85 + p.py * 0.5 - 730
    out *= 0.94 + 0.5 * np.exp(-(((way - 1900 * (t - 0.5)) / 170) ** 2))[..., None]
    # One slow gleam over the silver. Its folds take the light a little before or after, by the way they face.
    if not hasattr(p, "facing"):
        p.facing = 20 * np.clip(cv2.Sobel(blur(p.light, 2), cv2.CV_32F, 1, 0) / 60, -1, 1)
    gleam = np.exp(-(((way - p.facing - 540 * (t - 0.5)) / 34) ** 2)) * p.figure * smooth(p.light, 25, 130)
    return over(out, out * (1 + 0.7 * gleam[..., None]), p.figure)
