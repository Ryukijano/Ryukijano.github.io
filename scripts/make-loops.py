"""Rebuilds the supplied loops at the size of the deployed stills.

    pip install numpy pillow opencv-python-headless    (and ffmpeg on the path)
    python3 scripts/make-loops.py [print ...]

The loops in redesign/loops are 180 to 460 px wide and the prints are shown at
several times that. Their motion is read out of them and given to the full
picture in redesign/source-images. It comes in two kinds:

  - The picture itself moves (surf, sky, grids). Optical flow from each frame
    back to the picture says where every pixel came from, and the full picture is
    pulled the same way. A frame is added between each two, at half the way.
  - Something moves over a picture at rest (birds, petals, sparks, a trace on a
    screen). What differs from the picture is laid over it.

Whatever the first leaves unexplained is treated as the second. Each loop is
written as VP9 for most browsers and H.264 for older ones, with no sound.
"""
import json
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
LOOPS = ROOT / "redesign" / "loops"
SOURCES = ROOT / "redesign" / "source-images"
OUT = ROOT / "public" / "assets" / "prints"

# print: (loop, source image)
PAIRS = {
    "cove": ("ukiyoe_cove", "1000492121"),
    "pine": ("samurai", "1000492230"),
    "shrine": ("quadtree_shrine", "1000492126"),
    "cloud": ("monolith_cloud", "1000492118"),
    "isoline": ("wireframe_surfer", "1000420392"),
    "savanna": ("tiled_savanna", "1000492117"),
    "blossom": ("blossom_rabbit", "1000492116"),
    "dusk": ("dusk", "1000492120"),
    "palms": ("palms", "1000492122"),
    "canopy": ("canopy", "1000492125"),
    "wires": ("current", "1000492127"),
    "ridges": ("flow", "1000492129"),
    "orbit": ("orbit", "1000492130"),
    "rail": ("rail", "1000492198"),
    "signal": ("signal", "1000492199"),
    "contact": ("contact", "1000492200"),
    "frames": ("frames", "1000492201"),
    "paint": ("memory", "1000492202"),
    "garden": ("garden", "1000492203"),
}
# The pictures that move themselves.
PULLED = {"cove", "pine", "isoline", "savanna", "blossom", "cloud", "frames"}
# How far a pixel must differ, of 255, before it counts as something laid over.
OVER_REST = (14, 40)
OVER_PULLED = (60, 110)
FAINT = {"blossom": (34, 64), "frames": (26, 56)}
# The same cuts as scripts/make-prints.mjs: a trim all round, and the top of the dusk.
TRIM = 5
TOP = {"dusk": 0.55}
# VP9 quality, coarser where fine lines cost the most.
QUALITY = {"isoline": 45, "savanna": 41, "blossom": 40}


def resize(image, size, how=cv2.INTER_CUBIC):
    return cv2.resize(image, size, interpolation=how)


def read_loop(name):
    """Its frames, and how long each is shown, in milliseconds."""
    film = Image.open(LOOPS / f"{name}.webp")
    frames = []
    for k in range(film.n_frames):
        film.seek(k)
        frames.append(np.asarray(film.convert("RGB")).astype(np.float32))
    return np.stack(frames), film.info["duration"]


def flows(picture, frames):
    """For each frame, and halfway to the next, where its pixels came from."""
    n, h, w = frames.shape[:3]
    big = (w * 2, h * 2)
    grey = lambda a: cv2.GaussianBlur(cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY), (0, 0), 1.2)
    here = grey(resize(picture, big, cv2.INTER_AREA if big[0] < picture.shape[1] else cv2.INTER_CUBIC))
    seek = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    seek.setFinestScale(0)
    found = [cv2.GaussianBlur(seek.calc(grey(resize(f, big)), here, None), (0, 0), 3) for f in frames]
    # A loop has no first frame, so the smoothing goes round.
    calm = [(found[i - 1] + 2 * found[i] + found[(i + 1) % n]) / 4 for i in range(n)]
    scale = np.float32([picture.shape[1] / big[0], picture.shape[0] / big[1]])
    for i in range(n):
        yield i, calm[i] * scale
        yield i, (calm[i] + calm[(i + 1) % n]) / 2 * scale


def rebuild(name):
    loop, source = PAIRS[name]
    frames, each = read_loop(loop)
    picture = np.asarray(Image.open(SOURCES / f"{source}.jpg").convert("RGB")).astype(np.float32)
    n, h, w = frames.shape[:3]
    H, W = picture.shape[:2]
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    rest = np.median(frames, 0)
    pulled = name in PULLED
    low, high = FAINT.get(name, OVER_PULLED if pulled else OVER_REST)

    for k, flow in flows(picture, frames) if pulled else ((k, None) for k in range(n)):
        frame = frames[k]
        if name == "shrine":  # Whole panes brighten and dim, and keep their detail.
            yield picture + resize(cv2.GaussianBlur(frame - rest, (0, 0), 1), (W, H)), each
            continue
        base, like = picture, rest
        if pulled:
            flow = resize(flow, (W, H))
            base = cv2.remap(picture, x + flow[..., 0], y + flow[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
            like = resize(base, (w, h), cv2.INTER_AREA)
        over = np.clip((np.abs(frame - like).max(-1) - low) / (high - low), 0, 1)
        over = np.clip(resize(cv2.GaussianBlur(over, (0, 0), 0.6), (W, H)), 0, 1)[..., None]
        yield base * (1 - over) + resize(frame, (W, H)) * over, each / (2 if pulled else 1)


def encode(name, size):
    w, h = (side // 2 * 2 for side in size)  # Both codecs want even sides.
    raw = bytearray()
    for frame, each in rebuild(name):
        top = round(frame.shape[0] * TOP.get(name, 0))
        cut = frame[top + TRIM : -TRIM, TRIM:-TRIM]
        raw += np.clip(resize(cut, (w, h)), 0, 255).astype(np.uint8).tobytes()
    take = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", f"1000/{each}", "-i", "-"]
    take += ["-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"]
    take += ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-g", "999"]
    vp9 = ["-c:v", "libvpx-vp9", "-crf", str(QUALITY.get(name, 36)), "-b:v", "0", "-row-mt", "1", "-cpu-used", "2"]
    h264 = ["-c:v", "libx264", "-crf", "25", "-preset", "veryslow", "-movflags", "+faststart"]
    for kind, how in (("webm", vp9), ("mp4", h264)):
        path = OUT / f"{name}.{kind}"
        subprocess.run([*take, *how, str(path)], input=bytes(raw), check=True)
        print(f"{name}.{kind}  {w}x{h}  {path.stat().st_size / 1000:.0f} kB", flush=True)


if __name__ == "__main__":
    table = "import('./src/data/prints.js').then(({ PRINTS }) => console.log(JSON.stringify(PRINTS)))"
    prints = json.loads(subprocess.run(["node", "-e", table], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    for name in sys.argv[1:] or PAIRS:
        encode(name, (prints[name]["w"], prints[name]["h"]))
