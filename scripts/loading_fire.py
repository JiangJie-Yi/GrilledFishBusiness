"""Writes the fire under the loading screens' fish, public/textures/loading-fire.webp: FRAMES pictures of it in a sheet, COLS to a row, that the
emblem steps through (scripts/fish-emblem.py reads the sheet's layout from here). Item 1450, the owner's 「火的品質可以再提升」: it was three
drops of two flat colours, each squeezed and leant by itself. It's light to be added to what's behind it (mix-blend-mode: screen): black is
nothing, and the picture needs no alpha.

Tongues of noise carried up from the coals: sharp-crested ridges, a coarse set and a fine one, torn the more the higher they go, the whole of
it leaning about and drawn in toward its middle. Every noise comes round in a whole number of its own lengths, so the last picture runs on into
the first. (A fluid worked out cell by cell was tried first: at this size it rolled up into mushroom heads, not flames.)

Lengths are in the emblem's own units (its viewBox, 300 by 220). Needs numpy, and node with the project's sharp for the WebP.
Run: python scripts/loading_fire.py"""
import os
import struct
import subprocess
import tempfile
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'textures', 'loading-fire.webp')

# the sheet: how many pictures, how many to a row, and how long once through them takes (s)
FRAMES, COLS, SECS = 40, 8, 1.7
ROWS = FRAMES // COLS
# what a picture shows: the medallion's inside across (its well, 97 round (150, 110)), from over the flames' tips to under the coals
X0, X1, Y0, Y1 = 53, 247, 70, 207
# pixels to a unit (the emblem's 1 px to a unit at its largest; a fire's soft, so a screen of twice the pixels wants no more than this)
PX = 1.25
SEED = 5


def sheet():
    import numpy as np

    def ss(a, b, x):
        t = np.clip((x - a) / (b - a), 0, 1)
        return t * t * (3 - 2 * t)

    class Noise:
        """gradient noise over three ways (across, up, its own change), coming round after `py` cells up and `pz` of change; about -1 to 1"""

        def __init__(self, seed):
            r = np.random.default_rng(seed)
            self.p = np.concatenate([r.permutation(256)] * 3).astype(np.int32)
            g = r.normal(size=(256, 3))
            self.g = (g / np.linalg.norm(g, axis=1, keepdims=True)).astype(np.float32)

        def __call__(self, x, y, z, py, pz):
            xi, yi, zi = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32), int(np.floor(z))
            xf, yf, zf = x - xi, y - yi, z - zi
            u, v, w = (t * t * t * (t * (t * 6 - 15) + 10) for t in (xf, yf, zf))
            out = 0
            for dz in (0, 1):
                for dy in (0, 1):
                    for dx in (0, 1):
                        g = self.g[self.p[self.p[self.p[(xi + dx) & 255] + ((yi + dy) % py)] + ((zi + dz) % pz)]]
                        d = g[..., 0] * (xf - dx) + g[..., 1] * (yf - dy) + g[..., 2] * (zf - dz)
                        out = out + d * (u if dx else 1 - u) * (v if dy else 1 - v) * (w if dz else 1 - w)
            return out * 1.55

    def colour(h):
        """how hot to what light: deep red at its edge, orange, yellow, a pale heart"""
        h = np.clip(h, 0, 1.3)
        r = 0.80 * ss(0.10, 0.34, h) + 0.20 * ss(0.30, 0.50, h)
        g = 0.14 * ss(0.12, 0.34, h) + 0.34 * ss(0.30, 0.52, h) + 0.32 * ss(0.50, 0.74, h) + 0.15 * ss(0.8, 1.1, h)
        b = 0.02 * ss(0.12, 0.34, h) + 0.06 * ss(0.34, 0.55, h) + 0.16 * ss(0.55, 0.8, h) + 0.44 * ss(0.82, 1.15, h)
        return np.stack([r, g, b], -1)

    w, h = round((X1 - X0) * PX), round((Y1 - Y0) * PX)
    X, Y = np.meshgrid((X0 + (np.arange(w) + 0.5) / PX).astype(np.float32), (Y0 + (np.arange(h) + 0.5) / PX).astype(np.float32))
    coarse, fine, broad, lean = (Noise(SEED + i) for i in range(4))
    # (the coals' top, its middle the higher; how far over it and under it; how wide the fire is either way; how high it may go, the middle most)
    bed = 192 - 5 * np.cos(np.clip((X - 150) / 72, -1, 1) * np.pi / 2)
    up, under, half = np.maximum(0, bed - Y), np.maximum(0, Y - bed), 69.0
    top = 96 * np.clip(1 - np.abs((X - 150) / half) ** 3.0 * 0.50, 0.05, 1)
    u = up / top
    # (faster the higher: the noise stretched out along its way up)
    s = 46 * ((up + 14) / 46) ** 0.78
    S = np.zeros((ROWS * h, COLS * w, 3), np.float32)
    for k in range(FRAMES):
        a = k / FRAMES
        # leaning about as one, and drawn in toward its middle as it goes up (the air coming in from its sides)
        x = X + lean(X * 0 + 3.3, up / 70 - a * 2, a * 2, 2, 2) * 13 * u ** 1.3 + lean(X / 60 + 9, up / 40 - a * 3, a * 2 + 0.5, 3, 2) * 9 * u
        x = 150 + (x - 150) * (1 + 0.16 * np.clip(u, 0, 1.4) ** 1.2)
        # the tongues
        r1 = 1 - np.abs(coarse(x / 25, s / 30 - a * 4, a * 2, 4, 2)) * 1.9
        r2 = 1 - np.abs(fine(x / 12.5 + 7, s / 17 - a * 7, a * 3, 7, 3)) * 1.9
        tongues = 0.62 * r1 + 0.30 * r2 + 0.40 * broad(x / 34 + 3, s / 26 - a * 5, a * 2, 5, 2)
        # the whole of it: solid at the coals, torn the higher, ragged at its sides; out under the coals
        edge = 1 - ss(0.62, 1.12, np.abs((x - 150) / half) + 0.16 * lean(X / 22 + 5, up / 24 - a * 6, a * 2, 6, 2))
        heat = (0.98 - 1.10 * u ** 0.86) * (0.62 + 0.38 * edge) + (tongues - 0.66) * (0.62 + 0.80 * np.clip(u, 0, 1)) - (1 - edge) * 0.72
        r, c = divmod(k, COLS)
        S[r * h:(r + 1) * h, c * w:(c + 1) * w] = colour(heat - ss(2, 10, under) * 1.6)
    return np.clip(S * 255 + 0.5, 0, 255).astype(np.uint8)


def png(path, a):
    h, w, _ = a.shape
    part = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + part(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
                + part(b'IDAT', zlib.compress(b''.join(b'\0' + a[y].tobytes() for y in range(h)), 6)) + part(b'IEND', b''))


if __name__ == '__main__':
    a = sheet()
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, 'fire.png')
        png(src, a)
        subprocess.run(['node', '-e', "require('sharp')(process.argv[1]).webp({ quality: 55, effort: 6, smartSubsample: true }).toFile(process.argv[2])"
                        ".catch((e) => { console.error(e); process.exit(1) })", src, OUT], check=True, cwd=ROOT)
    print('ok', f'{a.shape[1]} x {a.shape[0]},', f'{os.path.getsize(OUT) / 1024:.0f} KB')
