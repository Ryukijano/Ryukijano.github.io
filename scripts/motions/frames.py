import cv2
import numpy as np

from motion_kit import TAU, smooth

SECONDS = 8
COARSER = -1


def frames(p, t):
    """Every stack is dealt out of the dark at the vanishing point and travels out to its photograph, which stays put."""
    # Six by six photographs, each with four copies behind it, a twelfth of the way in each and a fifth fainter.
    first, pitch, side, middle = 31.11, 122.7, 61.47, 368.4
    edge = lambda low, high, at: np.clip(np.minimum(at + 1, high) - np.maximum(at, low), 0, 1)

    def lay(out, left, top, wide, moved, much, shot=None, line=0):
        """A photograph, or only its outline, with its corner at (left, top) and its sides true to a fraction of a pixel."""
        x0, y0, n = int(left) - 1, int(top) - 1, int(wide) + 4
        x, y = np.arange(x0, x0 + n), np.arange(y0, y0 + n)
        cover = edge(top, top + wide, y)[:, None] * edge(left, left + wide, x)[None]
        if line:
            cover = cover - edge(top + line, top + wide - line, y)[:, None] * edge(left + line, left + wide - line, x)[None]
            face = np.float32([205, 205, 205])
        else:
            mx, my = np.meshgrid((x - moved[0]).astype(np.float32), (y - moved[1]).astype(np.float32))
            face = cv2.remap(shot, mx, my, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
        spot = out[y0 : y0 + n, x0 : x0 + n]
        spot += (face - spot) * (cover * much)[..., None]

    out = np.empty_like(p.art)
    out[:] = 14, 13, 14  # The black of the picture, the one that comes out of the film without a tint.
    homes = [(first + pitch * c, first + pitch * r) for r in range(6) for c in range(6)]
    # The point they come from wanders in a slow figure of eight, as if we shifted our head, and the stacks lean after it.
    cx, cy = middle + 42 * np.sin(TAU * t), middle + 24 * np.sin(2 * TAU * t)
    n = int(side)
    for k in range(5, 0, -1):
        depth = k - (5 * t) % 1
        for left, top in homes:
            x, y = round(left), round(top)
            dx, dy = ((c - v - side / 2) * depth / 12 for c, v in ((cx, left), (cy, top)))
            lay(out, left + dx, top + dy, side, (x + dx, y + dy), 1 - depth / 5, p.art[y : y + n, x : x + n])
    # The thin squares of the supplied loop run out along the same lines, and end on the edge of the photograph.
    start = np.random.default_rng(4).random(36)
    for (left, top), a in zip(homes, (start + t) % 1):
        near = 0.12 + 0.88 * a
        x, y = (c + (v + side / 2 - c) * near - side * near / 2 for c, v in ((cx, left), (cy, top)))
        lay(out, x, y, side * near, None, 0.55 * smooth(a, 0.05, 0.3) * smooth(-a, -1, -0.85), line=1.4)
    for left, top in homes:
        lay(out, left, top, side, (0, 0), 1, p.art)
    return out
