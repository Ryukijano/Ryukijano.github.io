"""Makes the Kanagawa plate roll: public/assets/images/kanagawa-loop.webm, .mp4 and -small.webp.

    pip install numpy opencv-python-headless    (and ffmpeg on the path)
    python3 scripts/make-wave.py [--look out.png]

One swell passes under all three thirds, and each takes it in its own way. In
the print the water goes round as water in a swell does, forward on the crest
and back in the trough, and climbs the hollow of the wave. The pixels stay on
their grid and hand their colours on. The wires bend, and a light runs along
them. The first frame is the still itself, so the film can start over it.
"""
import importlib.util
import re
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
IMAGES = HERE.parent / "public" / "assets" / "images"
spec = importlib.util.spec_from_file_location("motion", HERE / "make-motion.py")
motion = importlib.util.module_from_spec(spec)
spec.loader.exec_module(motion)
smooth, blur, noise, inside, over, TAU, RATE = (getattr(motion, name) for name in ("smooth", "blur", "noise", "inside", "over", "TAU", "RATE"))

WIDE, HIGH, SECONDS = 1200, 660, 7


def grid(p):
    """The column and row of the grid of pixels at each point, from the measurements in src/lib/press.js."""
    source = (HERE.parent / "src" / "lib" / "press.js").read_text()
    rows = re.findall(r"^  \[([-\d., ]+)\],$", source, re.M)[:2]
    x, y = p.px / p.w - 0.45, p.py / p.h - 0.5
    terms = [1, x, y, x * x, x * y, y * y, x**3, x * x * y, x * y * y, y**3]
    return [sum(float(c) * term for c, term in zip(row.split(","), terms)) for row in rows]


def prepare(p):
    plan = cv2.imread(str(IMAGES / "kanagawa-build.webp"))[..., 2]
    code = cv2.resize(plan, (p.w, p.h), interpolation=cv2.INTER_NEAREST)
    p.dots = (code == 16).astype(np.float32)
    p.dots = smooth(blur(p.dots, 2), 0.35, 0.65)
    p.wires = blur((code > 16).astype(np.float32), 3)

    # The middle of every cell, and its colour.
    across, down = grid(p)
    heart = (np.maximum(abs(across % 1 - 0.5), abs(down % 1 - 0.5)) < 0.3) + 1e-3
    column, row = np.floor(across).astype(int), np.floor(down).astype(int)
    column -= column.min()
    row -= row.min()
    p.cell = row * (column.max() + 1) + column
    size = np.bincount(p.cell.ravel(), heart.ravel()).clip(1e-3)
    mean = lambda a: np.bincount(p.cell.ravel(), (a * heart).ravel()) / size
    p.tone = np.stack([mean(p.art[..., k]) for k in range(3)], -1).astype(np.float32)
    p.midx, p.midy = mean(p.px)[p.cell], mean(p.py)[p.cell]

    # How far the swell carries each place: none in the sky or at the lettering, most in front.
    tall = p.h / p.w
    sky = inside(p, 0.012, [(0, 0), (0.33, 0), (0.33, 0.10), (0.245, 0.055), (0.19, 0.055), (0.13, 0.085), (0.075, 0.15), (0, 0.165)])
    slip = inside(p, 0.012, [(0.015, 0.05), (0.062, 0.05), (0.062, 0.165), (0.015, 0.165)])
    p.free = (1 - 0.8 * sky) * (1 - slip) * (0.75 + 0.35 * smooth(p.y, 0.2, 0.42))
    p.sidex = smooth(p.x, -0.01, 0.11) * smooth(-p.x, -1.01, -0.89)
    p.sidey = smooth(p.y, -0.01, 0.11) * smooth(-p.y, -tall - 0.01, -tall + 0.11)

    # Round the hollow of each wave: up its face, and over at the top.
    p.climb = np.zeros((*p.shape, 2), np.float32)
    for cx, cy, reach in ((0.285, 0.215, 0.13), (0.10, 0.27, 0.08), (0.905, 0.14, 0.10), (0.66, 0.20, 0.06)):
        dx, dy = p.x - cx, p.y - cy
        near = np.exp(-((dx * dx + dy * dy) / reach**2))
        far = np.sqrt(dx * dx + dy * dy) + 0.02
        p.climb += (near / far)[..., None] * np.stack([-dy, dx], -1)



def swell(p, t):
    """Where the water has gone since the start, in widths: each part of it round a circle."""
    dx = dy = 0
    for across, down, turns, size, phase in ((1.15, 0.5, 1, 0.016, 0.1), (2.3, -0.9, 1, 0.0045, 0.55), (4.1, 1.7, 2, 0.0022, 0.3)):
        at = TAU * (across * p.x + down * p.y + phase)
        now = at - TAU * turns * t
        dx = dx + size * (np.sin(now) - np.sin(at))
        dy = dy + size * (np.cos(now) - np.cos(at))
    # Each crest leans over and falls back.
    curl = 0.017 * (np.sin(np.pi * t) ** 2)
    dx, dy = dx + curl * p.climb[..., 0], dy + curl * p.climb[..., 1]
    return np.float32(dx * p.free * p.sidex), np.float32(dy * p.free * p.sidey)


def frame(p, t, tick):
    dx, dy = swell(p, t)
    still = p.art
    out = p.moved(dx, dy)

    # A light along the wires, and in the cells they hold.
    along = p.x * 1.6 - p.y * 0.9 + 0.12 * noise(p.shape, 5, 3)
    glow = np.maximum(np.sin(TAU * (along - t)), 0) ** 5
    out = out * (1 + 0.9 * p.wires * glow * np.sin(np.pi * t))[..., None]

    # Each pixel takes the colour that has come to it, ten times a second.
    dx, dy = swell(p, tick)
    at_x = np.clip(np.round(p.midx - cv2.blur(dx, (5, 5)) * p.w), 0, p.w - 1).astype(int)
    at_y = np.clip(np.round(p.midy - cv2.blur(dy, (5, 5)) * p.w), 0, p.h - 1).astype(int)
    gone = smooth(np.hypot(dx, dy) * p.w, 0, 6)[..., None]
    pixels = p.tone[p.cell[at_y, at_x]] + (still - p.tone[p.cell]) * (1 - 0.6 * gone)
    return over(out, pixels, p.dots)


if __name__ == "__main__":
    master = cv2.imread(str(HERE.parent / "media" / "assets" / "images" / "kanagawa-master-3923.jpg"))
    p = motion.Picture("kanagawa", cv2.resize(master, (WIDE, HIGH), interpolation=cv2.INTER_AREA))
    prepare(p)
    count = SECONDS * RATE
    take = lambda t: np.clip(frame(p, t, t * count // 2 * 2 / count), 0, 255).astype(np.uint8)
    if "--look" in sys.argv:
        cv2.imwrite(sys.argv[-1], np.concatenate([np.concatenate([take(a), take(b)], 1) for a, b in ((0, 0.25), (0.5, 0.75))]))
        sys.exit()
    path = IMAGES / "kanagawa-loop"
    motion.save(b"".join(take(k / count).tobytes() for k in range(count)), WIDE, HIGH, path, 57, 34)
    small = ["-vf", "fps=8,scale=400:-2:flags=lanczos", "-c:v", "libwebp_anim", "-q:v", "10", "-compression_level", "6", "-loop", "0"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{path}.webm", *small, f"{path}-small.webp"], check=True)
