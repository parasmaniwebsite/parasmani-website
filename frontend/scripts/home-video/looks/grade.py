"""Develops a rendered look like a photo: exposure, tone curve, slight glow
round bright spots, darker corners, fine grain.

  python grade.py <in.f32> <out.png> [exposure] [corners] [glow]
"""
import sys

import numpy as np
from PIL import Image

src, out = sys.argv[1:3]
exposure, corners, glow = (float(a) for a in (sys.argv[3:6] + ["1", "0.35", "0.06"][len(sys.argv[3:6]):]))
raw = np.fromfile(src, np.float32)
w, h = int(raw[0]), int(raw[1])
c = np.maximum(raw[2:].reshape(h, w, 3), 0) * exposure

if glow > 0:
    b = np.maximum(c - 0.9, 0)
    b = np.minimum(b, 6)
    m = w // 6  # room round the picture, so the glow cannot wrap round it
    b = np.pad(b, ((m, m), (m, m), (0, 0)))
    H, W = b.shape[:2]
    total = np.zeros_like(b)
    f = np.fft.rfft2(b, axes=(0, 1))
    fy, fx = np.fft.fftfreq(H)[:, None], np.fft.rfftfreq(W)[None]
    for r in (w * 0.004, w * 0.014, w * 0.045):
        total += np.fft.irfft2(f * np.exp(-2 * (np.pi * r) ** 2 * (fx**2 + fy**2))[..., None], s=(H, W), axes=(0, 1)) / 3
    c = c + np.maximum(total[m : m + h, m : m + w], 0) * glow * 6

y, x = np.mgrid[0:h, 0:w]
d = np.hypot((x / w - 0.5) * 1.0, (y / h - 0.5) * 0.9) / 0.67
c *= (1 - corners * np.clip(d, 0, 1) ** 2.4)[..., None]

# Same Neutral curve as the website's 3D viewer, so the copper keeps its hue.
low = c.min(-1, keepdims=True)
c = c - np.where(low < 0.08, low - 6.25 * low * low, 0.04)
p = c.max(-1, keepdims=True)
n = 1 - 0.0576 / (np.maximum(p, 0.76) + 0.24 - 0.76)
k = 1 / (0.15 * (p - n) + 1)
c = np.where(p >= 0.76, n * (1 - k) + c * n / np.maximum(p, 1e-6) * k, c)
c = np.clip(c, 0, 1)
s = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
g = np.random.default_rng(1).normal(0, 1, (h, w, 1))
s += g * 0.006 * (0.4 + s.mean(-1, keepdims=True))
Image.fromarray((np.clip(s, 0, 1) * 255 + 0.5).astype(np.uint8)).save(out)
print(out, w, h, "mean", round(float(s.mean()), 3))
