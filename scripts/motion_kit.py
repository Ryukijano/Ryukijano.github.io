"""What the motions in make-motion.py and in motions/ are made with."""
import importlib.util
import subprocess
from pathlib import Path

import cv2
import numpy as np

OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "prints"
RATE = 20
TAU = 2 * np.pi


def smooth(a, low, high):
    t = np.clip((a - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, by):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), by)


def noise(shape, cells, seed):
    """Smooth noise, -1 to 1, about `cells` lumps across."""
    h, w = shape
    grid = np.random.default_rng(seed).uniform(-1, 1, (max(2, round(cells * h / w)) + 1, cells + 1)).astype(np.float32)
    return cv2.resize(grid, (w, h), interpolation=cv2.INTER_CUBIC)


def cells(shape, side, seed):
    """One number, 0 to 1, for each square of `side` pixels."""
    h, w = shape
    grid = np.random.default_rng(seed).random((h // side + 1, w // side + 1)).astype(np.float32)
    return np.repeat(np.repeat(grid, side, 0), side, 1)[:h, :w]


class Picture:
    def __init__(self, name, art=None):
        self.name = name
        self.art = (cv2.imread(str(OUT / f"{name}.webp")) if art is None else art).astype(np.float32)
        self.h, self.w = self.art.shape[:2]
        self.shape = (self.h, self.w)
        self.py, self.px = np.mgrid[0 : self.h, 0 : self.w].astype(np.float32)
        self.x, self.y = self.px / self.w, self.py / self.w
        self.b, self.g, self.r = np.moveaxis(self.art, -1, 0)
        self.light = self.b * 0.11 + self.g * 0.59 + self.r * 0.3
        self.span = self.art.max(-1) - self.art.min(-1)

    def moved(self, dx, dy, art=None):
        """The picture with what stood at (x, y) shown at (x + dx, y + dy), in widths."""
        how = dict(interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
        return cv2.remap(self.art if art is None else art, self.px - np.float32(dx * self.w), self.py - np.float32(dy * self.w), **how)

    def flowing(self, t, dx, dy, turns=1, art=None):
        """Always on the way along (dx, dy): two copies, half a turn apart, each seen while it is near home."""
        a = (t * turns) % 1
        b = (a + 0.5) % 1
        share = abs(2 * a - 1)
        one, two = (self.moved(dx * (k - 0.5), dy * (k - 0.5), art) for k in (a, b))
        # A blend of two is flatter than either, so its contrast is given back.
        mixed = one * (1 - share) + two * share
        soft = blur(mixed, 6)
        return soft + (mixed - soft) * (1 + 0.45 * (1 - abs(2 * share - 1)))

    def ripple(self, t, waves):
        """A sum of travelling waves: (across, down, turns, size, phase) each, in cycles a width."""
        return sum(size * np.sin(TAU * (kx * self.x + ky * self.y - turns * t + at)) for kx, ky, turns, size, at in waves)


def inside(p, soft, *shapes):
    """1 inside the shapes and 0 outside, with an edge `soft` widths wide. Points are in widths."""
    field = np.zeros(p.shape, np.float32)
    for shape in shapes:
        cv2.fillPoly(field, [np.round(np.float32(shape) * p.w).astype(np.int32)], 1)
    return blur(field, soft * p.w)


def over(base, top, mask):
    return base + (top - base) * mask[..., None]


def water(p, t, size, lie=1.0):
    """The wobble of a reflection. `lie` is how much further it goes across than down."""
    bend = 0.35 * noise(p.shape, 5, 1)
    dx = p.ripple(t, [(2.1, 9, 1, 1, bend), (-3.4, 15, 2, 0.55, bend * 2), (5, 27, 3, 0.25, bend)])
    dy = p.ripple(t, [(5, 6, 1, 0.8, bend), (-9, 11, 2, 0.4, bend)])
    return size * lie * dx, size * dy


def grain(p, toward, by):
    """The way the picture's own lines run at each point, taken whichever way is nearer to `toward`."""
    if not hasattr(p, "lines"):
        grey = blur(p.light, 1)
        gx, gy = cv2.Sobel(grey, cv2.CV_32F, 1, 0), cv2.Sobel(grey, cv2.CV_32F, 0, 1)
        xx, yy, xy = (blur(v, by) for v in (gx * gx, gy * gy, gx * gy))
        angle = 0.5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2
        dx, dy = np.cos(angle), np.sin(angle)
        way = np.where(dx * toward[0] + dy * toward[1] < 0, -1, 1)
        p.lines = blur(dx * way, by), blur(dy * way, by)
    return p.lines


def supplied(name, size):
    """The frames of the loop that came with a picture, as scripts/make-loops.py rebuilds them."""
    spec = importlib.util.spec_from_file_location("loops", Path(__file__).with_name("make-loops.py"))
    loops = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loops)
    trim = loops.TRIM
    frames = []
    for frame, each in loops.rebuild(name):
        top = round(frame.shape[0] * loops.TOP.get(name, 0))
        cut = loops.resize(frame[top + trim : -trim, trim:-trim], size)
        frames.append(np.clip(cut[..., ::-1], 0, 255).astype(np.uint8))
    return frames, each / 1000 * len(frames)


def save(raw, w, h, path, webm, mp4):
    """Frames to a video in both formats. The last two are how hard to press each."""
    take = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}", "-r", str(RATE), "-i", "-"]
    take += ["-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"]
    take += ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-g", "999"]
    kinds = {
        "webm": ["-c:v", "libvpx-vp9", "-crf", str(webm), "-b:v", "0", "-row-mt", "1", "-cpu-used", "3"],
        "mp4": ["-c:v", "libx264", "-crf", str(mp4), "-preset", "slow", "-movflags", "+faststart"],
    }
    for kind, how in kinds.items():
        out = path.with_name(f"{path.name}.{kind}")
        subprocess.run([*take, *how, str(out)], input=raw, check=True)
        print(f"{out.name}  {w}x{h}  {out.stat().st_size / 1000:.0f} kB", flush=True)
