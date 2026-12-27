"""Makes the menu bar's moving logo (src/assets/logo-moving.webp) from films/navlogo.js.

  python scripts/home-video/logo-moving.py <out.webp> [quality] [frames per second] [width] [folder of frames]

An animated WebP and not a video: iPhones put a play button over videos in Low
Power Mode. The film is drawn at 768 x 288 and scaled down. While nothing moves
one frame is kept for the whole time, so the file is mostly movement.
Needs Python with Pillow, Node and Chrome.
"""
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, _webp

HERE = Path(__file__).parent
OUT = Path(sys.argv[1])
QUALITY = int(sys.argv[2]) if len(sys.argv) > 2 else 30  # of the moving frames
STILL_QUALITY = 78  # of the frames that stand still, which are the ones looked at
FPS = float(sys.argv[3]) if len(sys.argv) > 3 else 20
W = int(sys.argv[4]) if len(sys.argv) > 4 else 288
LOGO_MS = 2000  # the logo stands still this long, each time round

film = (HERE / "films/navlogo.js").read_text(encoding="utf-8")
end = float(re.search(r"DURATION = ([\d.]+)", film)[1])
holds = [(float(a), float(b)) for a, b in re.findall(r"\[([\d.]+), ([\d.]+)\]", re.search(r"HOLDS = (.*);", film)[1])]

# When each frame is taken, and how long it stays (ms).
frames = [(0.0, LOGO_MS)]
t = 0.0
for a, b in [*holds, (end, None)]:
    n = max(1, round((a - t) * FPS))
    step = (a - t) / n
    frames += [(t + step * i, round(step * 1000)) for i in range(1, n)]
    if b is not None:
        frames.append((a, round((b - a) * 1000)))
        t = b

if len(sys.argv) > 5:
    folder = Path(sys.argv[5])
    folder.mkdir(parents=True, exist_ok=True)
else:
    folder = Path(tempfile.mkdtemp())
if not any(folder.glob("still-*.png")):
    times = ",".join(f"{at:.4f}" for at, _ in frames)
    subprocess.run(
        ["node", str(HERE / "render.mjs"), "stills", str(folder), "navlogo", "tall", times],
        check=True,
        env={**os.environ, "SCALE": "2", "SAMPLES": "16", "DIGITS": "4"},
    )
pictures = []
for file in sorted(folder.glob("still-*.png")):
    im = Image.open(file).convert("RGB").resize((W, round(W * 144 / 384)), Image.LANCZOS)
    # Almost white is white, so the still parts of the picture cost nothing.
    white = im.convert("L").point(lambda v: 255 if v >= 252 else 0)
    im.paste((255, 255, 255), mask=white)
    pictures.append(im)
assert len(pictures) == len(frames), (len(pictures), len(frames))
# Pillow's own save() has one quality for all frames, so its encoder is used directly.
enc = _webp.WebPAnimEncoder(pictures[0].size, 0xFFFFFFFF, 0, True, 3, 5, False, False)
at = 0
for im, (_, ms) in zip(pictures, frames):
    enc.add(im.getim(), at, False, STILL_QUALITY if ms > 200 else QUALITY, 100, 6)
    at += ms
enc.add(None, at, False, QUALITY, 100, 0)
OUT.write_bytes(enc.assemble("", b"", b""))
print(f"{OUT}: {OUT.stat().st_size:,} bytes, {len(frames)} frames, {sum(ms for _, ms in frames) / 1000:.1f} s")
