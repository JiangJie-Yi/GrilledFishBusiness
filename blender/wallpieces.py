"""The signed pieces on the wall by the way in (item 1880, the owner's 「美食家簽名可以更細緻、自然、真實些」), and the sheet they're all served in
with the photographs: public/textures/wall/pieces.webp (decor/wallPics.ts's WALL_PICS says where each is on it) and, by blender/wallphotos.py,
outing.webp, opening.webp. Item 2036, the owner's 「簽名要正式、好看!」: each an autograph as such a wall's are, on clean card with a thin gold edge, who it's
for small down its right-hand side, the name large across the middle and climbing a little, its last stroke carried out long to stand it on, a small red
seal, the rest left bare (blender/wallsign.py: the names' own ways, the characters as a copybook writes them); no two put together alike, none dated (they
come one by one, and when's the game's to say); the names are made up. Two pixels a millimetre, painted at eight and brought down. What else is on that wall:
blender/wallvisitors.py.

Run after blender/wallphotos.py (its renders are in <work folder>), with Blender's own python (numpy and OpenImageIO):
    "<Blender>/5.2/python/bin/python.exe" blender/wallpieces.py <project> <work folder> [signed pieces to write again, or all]
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wallflow import BALL, Nib, brush, gilt, marker  # noqa: E402
from wallhand import Sheet, fbm, noise, ss  # noqa: E402
from wallsign import GLYPHS, KENYUI, MISAKI, SAKURA, SHIRO, autograph, line, way  # noqa: E402

SS = 4
PX = 2
K = SS * PX


def hexc(s):
    return np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


def grid(w, h):
    """x, y over a w by h (mm) piece, at the size it's painted"""
    return np.meshgrid((np.arange(int(w * K)) + 0.5) / K, (np.arange(int(h * K)) + 0.5) / K)


def mix(img, col, a):
    img[:] = img * (1 - a[..., None]) + np.asarray(col, np.float32) * a[..., None]


def fibres(img, w, h, seed, n, col, a, long=9.0, thick=0.09):
    """a paper's fibres: short curls laid every way"""
    rnd = np.random.default_rng(seed)
    S = Sheet(img)
    for _ in range(n):
        x, y, t, l = rnd.random() * w, rnd.random() * h, rnd.random() * math.tau, long * (0.35 + rnd.random())
        pts = [(x * K, y * K)]
        for _ in range(3):
            t += (rnd.random() - 0.5) * 1.3
            x += math.cos(t) * l / 3
            y += math.sin(t) * l / 3
            pts.append((x * K, y * K))
        S.stroke(pts, max(1.0, thick * 2 * K), 'fine', 'm', seed=int(rnd.integers(1e6)), col=col, alpha=a)


def paper(w, h, seed, base='#f5efdf', old=1.0):
    """paper a year or three on a wall over a grill: its tooth, its clouds, yellowed in from its edges, a spot or two"""
    X, Y = grid(w, h)
    img = np.ones(X.shape + (3,), np.float32) * hexc(base)
    img *= (1 + 0.035 * (fbm(X * 0.06, Y * 0.06, seed) - 0.5) + 0.05 * (noise(X * 2.6, Y * 2.6, seed + 1) - 0.5) + 0.035 * (noise(X * 6, Y * 6, seed + 2) - 0.5))[..., None]
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    yel = old * (0.2 * np.exp(-e / 9) + 0.13 * fbm(X * 0.02 + 4, Y * 0.02, seed + 3) * ss(30, 0, e) + 0.05)
    mix(img, hexc('#cfa765'), np.clip(yel, 0, 1))
    rnd = np.random.default_rng(seed)
    for _ in range(int(5 * old)):
        cx, cy, r = rnd.random() * w, rnd.random() * h, 0.4 + rnd.random() * 0.9
        mix(img, hexc('#a87840'), 0.22 * ss(r, r * 0.3, np.hypot(X - cx, Y - cy) + 0.3 * noise(X * 2, Y * 2, seed + 7)))
    fibres(img, w, h, seed, int(w * h / 420), (0.62, 0.5, 0.33), 0.2)
    fibres(img, w, h, seed + 1, int(w * h / 300), (1, 0.99, 0.95), 0.5)
    return img



GOLD = [hexc(c) for c in ('#8a5f1e', '#c8983f', '#f0d48a')]


def gold(X, Y, seed):
    """gold paper: its metal lit in broad bands, brushed fine across"""
    t = 0.5 + 0.32 * np.sin(X * 0.035 + Y * 0.05 + seed) + 0.5 * (fbm(X * 0.05, Y * 0.05, seed) - 0.5) + 0.22 * (noise(X * 1.7, Y * 1.7, seed + 1) - 0.5)
    t = np.clip(t, 0, 1)[..., None]
    return np.where(t < 0.5, GOLD[0] + (GOLD[1] - GOLD[0]) * t * 2, GOLD[1] + (GOLD[2] - GOLD[1]) * (t - 0.5) * 2)


def edged(img, w, h, seed, rim):
    """the gold paper folded over a board's edge, `rim` wide, its inner edge a hair proud of the face"""
    X, Y = grid(w, h)
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y)) + 0.12 * (noise(X * 0.5, Y * 0.5, seed) - 0.5)
    a = ss(rim + 0.12, rim - 0.12, e)
    img[:] = img * (1 - a[..., None]) + gold(X, Y, seed) * a[..., None]
    img *= (1 - 0.28 * np.exp(-np.clip(e - rim, 0, 9) / 0.5) * (e > rim))[..., None]
    img *= (1 - 0.3 * ss(0.5, 0, e))[..., None]


def seal(img, chars, x, y, s, seed, white=True, tall=None):
    """a stone seal pressed in vermilion paste, `s` mm across (`tall` mm down): its characters cut out of it, their lines all of a thickness as a knife leaves them, or its border and
    characters standing"""
    t = tall or s
    X, Y = grid(img.shape[1] / K, img.shape[0] / K)
    a = np.zeros(X.shape + (3,), np.float32)
    S = Sheet(a)
    n = len(chars)
    pw, ph = s * (0.80 if white else 0.68), (t - s * (0.20 if white else 0.32)) / n
    pen = Nib(min(pw, ph) * K * (0.105 if n > 1 else 0.095), (1, 1, 1), 'ink', thin=0, dry=0, soft=1.0, pool=0)
    for i, ch in enumerate(chars):
        cy = y - t / 2 + s * (0.10 if white else 0.16) + ph * (i + 0.5)
        for g in GLYPHS[ch].split('|'):
            C = way(g.split(' ', 1)[1])[0] - 50
            pen.lay(S, np.stack([x + C[:, 0] / 100 * pw * 1.04, cy + C[:, 1] / 100 * ph * (1.0 if n == 1 else 0.94)], 1) * K, np.full(len(C), 0.5), seed=seed + i, alpha=1.1)
    cut = a[..., 0]
    q = np.stack([np.abs(X - x) - s / 2 + 0.9, np.abs(Y - y) - t / 2 + 0.9])
    e = np.where((q > 0).all(0), np.hypot(q[0], q[1]), q.max(0)) - 0.9 + 0.45 * (noise(X * 0.9, Y * 0.9, seed) - 0.5)
    face = ss(0.12, -0.12, e)
    ink = face * (1 - cut) if white else np.maximum(face * ss(-s * 0.085, -s * 0.06, e), cut * face)
    # (pressed unevenly, the paste thin here and there)
    ink *= 0.95 * ss(0.13, 0.36, fbm(X * 0.8, Y * 0.8, seed + 3)) * (0.88 + 0.12 * noise(X * 5, Y * 5, seed))
    mix(img, hexc('#bb2419'), np.clip(ink, 0, 1))


def address(S, x, y, size, nib, seed=4, text='火鉢居酒屋さん江', **k):
    """who it's for, down the card's side from (x, y) mm, `size` mm a character, in the signer's own pen: small and upright"""
    line(S, text, x * K, y * K, size * K, nib, seed=seed, **{**dict(gap=1.05, rise=0.05, drift=0.02), **k})


def shikishi():
    """黒川, who writes about grilled fish: four characters with a full brush, 炭火一途 (nothing but the charcoal), his name and his seal beside them"""
    w, h = 220, 245
    img = paper(w, h, 11, base='#f7f1e2', old=0.12)
    S = Sheet(img)
    B = brush(10.4, dry=0.40, hairs=15, thin=0.26)
    k = dict(rise=0.045, alpha=1.05, drift=0.0)
    line(S, '炭火', 146 * K, 66 * K, 88 * K, B, seed=5, gap=0.99, **k)
    line(S, '一途', 67 * K, 73 * K, 88 * K, B, seed=9, gap=0.96, load=0.9, **k)
    address(S, 205, 20, 9.2, brush(1.35, dry=0.15), seed=6)
    line(S, '黒川', 19.5 * K, 164 * K, 18 * K, brush(2.35, dry=0.25), seed=7, gap=0.98, slant=0.05, rise=0.09, alpha=1.05)
    seal(img, '黒川', 20, 212, 12, 3, tall=19)
    edged(img, w, h, 2, 2.4)
    return img


def round_board():
    """さくら, who's been to a hundred grills: an ink fish, a green slice of sudachi, her name down beside them in one breath of a slim brush"""
    w, h = 180, 180
    img = paper(w, h, 23, base='#f9f5ea', old=0.12)
    X, Y = grid(w, h)
    S = Sheet(img)
    # the mackerel, rising to the right: `a` along it (0 its nose .. 1 its tail's root), `b` across it (-1 its back .. 1 its belly)
    ox, oy, tx, ty = 23, 101, 121, 64
    L = math.hypot(tx - ox, ty - oy)
    ex, ey = (tx - ox) / L, (ty - oy) / L
    a = ((X - ox) * ex + (Y - oy) * ey) / L
    half = np.where(a < 0.36, np.sqrt(np.clip(a / 0.36, 0, 1)) ** 1.1, 1 - 0.86 * np.clip((a - 0.36) / 0.64, 0, 1) ** 1.5) * 17.5
    b = (-(X - ox) * ey + (Y - oy) * ex + 5 * np.sin(np.clip(a, 0, 1) * math.pi) * 0.5) / np.maximum(half, 0.4)
    wob = 0.16 * (fbm(X * 0.12, Y * 0.12, 4) - 0.5)
    body = ss(1.04, 0.94, np.abs(b) + wob) * (a > 0) * (a < 1.0)
    # (the wash: heavy along the back, lifted out to paper at the belly, blooming where it ran wet into wet)
    wash = body * np.clip(0.9 * ss(0.35, -0.95, b + 0.5 * (fbm(X * 0.09, Y * 0.09, 9) - 0.5)) + 0.1, 0, 1) * (0.74 + 0.4 * fbm(X * 0.2, Y * 0.2, 14))
    wash = wash * (1 + 0.35 * np.exp(-((np.abs(b) - 0.96) / 0.05) ** 2))
    mix(img, hexc('#23282e'), np.clip(wash * 0.86, 0, 0.95))
    mix(img, hexc('#6f98a8'), 0.16 * body * ss(0.5, -0.2, np.abs(b - 0.05)))

    def fish(t, u):
        hh = (np.sqrt(max(0, min(1, t / 0.36))) ** 1.1 if t < 0.36 else 1 - 0.86 * min(1, (t - 0.36) / 0.64) ** 1.5) * 17.5
        v = u * hh - 5 * math.sin(max(0, min(1, t)) * math.pi) * 0.5
        return ((ox + ex * t * L - ey * v) * K, (oy + ey * t * L + ex * v) * K)
    rnd = np.random.default_rng(4)
    # its back's stripes, wavy, each a flick of the tip
    for i in range(15):
        t = 0.27 + i * 0.046
        S.stroke([fish(t, -0.92), fish(t + 0.022 + rnd.random() * 0.01, -0.62), fish(t - 0.006, -0.36), fish(t + 0.02, -0.12 + rnd.random() * 0.12)], (2.3 - 0.07 * i) * K, 'brush', 'r', seed=200 + i, alpha=0.9)
    S.stroke([fish(0.0, 0.1), fish(0.06, -0.86), fish(0.3, -1.02), fish(0.7, -1.0), fish(1.0, -0.9)], 1.5 * K, 'brush', 'r', seed=301, load=0.9)
    S.stroke([fish(0.0, 0.1), fish(0.07, 0.9), fish(0.34, 1.03), fish(0.72, 1.02), fish(1.0, 0.9)], 1.1 * K, 'brush', 'r', seed=302, load=0.8, fast=1.25)
    S.stroke([fish(0.25, -0.8), fish(0.285, 0.0), fish(0.23, 0.82)], 1.7 * K, 'brush', 'r', seed=303)
    S.stroke([fish(0.0, 0.12), fish(0.06, 0.32), fish(0.1, 0.36)], 1.0 * K, 'brush', 't', seed=304)
    S.stroke([fish(0.31, 0.12), fish(0.39, 0.34), fish(0.45, 0.62)], 2.6 * K, 'brush', 'r', seed=305, alpha=0.75)
    # fins and tail: dry, thrown out
    for u, d in ((-1, 9), (-1, 7)):
        t0 = 0.36 if d == 9 else 0.66
        for j in range(4):
            p = fish(t0 + j * 0.028, u)
            S.stroke([p, (p[0] + (4 + j * 1.6) * K, p[1] - (d - j * 1.7) * K)], 1.5 * K, 'brush', 'r', seed=310 + j + d * 5, fast=1.4)
    p = fish(1.0, 0)
    for j, (dx, dy) in enumerate([(20, -23), (18, -15), (14, -7), (13, 2), (17, 9), (23, 14)]):
        S.stroke([p, (p[0] + dx * 0.45 * K, p[1] + dy * 0.36 * K), (p[0] + dx * K, p[1] + dy * K)], 3.2 * K, 'brush', 'r', seed=330 + j, fast=1.35)
    e = np.hypot(X - fish(0.1, -0.2)[0] / K, Y - fish(0.1, -0.2)[1] / K)
    mix(img, hexc('#f4eedf'), ss(3.0, 2.6, e))
    mix(img, hexc('#15171a'), np.maximum(ss(1.9, 1.5, e), 0.8 * np.exp(-((e - 2.9) / 0.25) ** 2)))
    mix(img, hexc('#ffffff'), ss(0.62, 0.4, np.hypot(X - fish(0.1, -0.2)[0] / K + 0.6, Y - fish(0.1, -0.2)[1] / K + 0.6)))
    # the sudachi, in two greens let run
    sx, sy, r = 52, 132, 13
    d = np.hypot(X - sx, (Y - sy) * 1.04) + 1.3 * (fbm(X * 0.16, Y * 0.16, 31) - 0.5)
    an = np.arctan2(Y - sy, X - sx)
    mix(img, hexc('#4c8a34'), 0.82 * ss(r + 0.3, r - 0.3, d) * ss(r - 3.2, r - 1.4, d) * (0.75 + 0.4 * fbm(X * 0.2, Y * 0.2, 7)))
    mix(img, hexc('#a9cc58'), 0.62 * ss(r - 2.6, r - 3.6, d) * (0.45 + 0.75 * np.abs(np.sin(an * 4.5)) ** 0.5) * (0.7 + 0.5 * fbm(X * 0.3, Y * 0.3, 8)))
    line(S, '百軒目', 47 * K, 41 * K, 15.5 * K, brush(1.9, dry=0.2), seed=21, down=False, gap=1.02, rise=0.07, slant=0.04, alpha=1.05)
    address(S, 158, 55, 7.4, brush(1.0, dry=0.1), seed=22)
    autograph(S, SAKURA, 118, 91, 0.30, brush(3.3, dry=0.34, flat=0.62, thin=0.42), K, seed=23, slant=0.08, unit=30, lean=0.2)
    seal(img, '桜', 141, 140, 9.5, 8)
    # the round's gold edge
    e = 90 - np.hypot(X - 90, Y - 90) + 0.12 * (noise(X * 0.5, Y * 0.5, 3) - 0.5)
    k = ss(3.1, 2.9, e)
    img[:] = img * (1 - k[..., None]) + gold(X, Y, 6) * k[..., None]
    img *= (1 - 0.28 * np.exp(-np.clip(e - 3, 0, 9) / 0.5) * (e > 3) - 0.3 * ss(0.5, 0, e))[..., None]
    return img


def black_card():
    """健 and 結衣, who have a programme about eating out: a gold paint pen on black card, the two names signed in one line, what they came to say over them"""
    w, h = 170, 120
    X, Y = grid(w, h)
    img = np.ones(X.shape + (3,), np.float32) * hexc('#17171b')
    img *= (1 + 0.16 * (noise(X * 3.2, Y * 3.2, 1) - 0.5) + 0.12 * (noise(X * 0.6, Y * 5, 2) - 0.5) + 0.2 * (fbm(X * 0.03, Y * 0.03, 3) - 0.5))[..., None]
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    img += (0.07 * ss(0.9, 0, e) * noise(X * 1.1, Y * 1.1, 6))[..., None]
    # (two printed lines of gold round it, a broad and a hair)
    a = np.maximum(ss(0.52, 0.3, np.abs(e - 4.6)), 0.9 * ss(0.26, 0.1, np.abs(e - 6.6)))
    img[:] = img * (1 - a[..., None]) + gold(X, Y, 9) * 0.86 * a[..., None]
    S = Sheet(img)
    line(S, '祝', 23.5 * K, 24.5 * K, 15.5 * K, gilt(1.75, thin=0.2), seed=31, down=False, rise=0.05, alpha=1.05)
    line(S, '開店百日', 44 * K, 25.5 * K, 10.6 * K, gilt(1.25, thin=0.2), seed=33, down=False, gap=1.12, rise=0.05, alpha=1.05)
    autograph(S, KENYUI, 21, 82, 0.348, gilt(2.5, thin=0.3, dry=0.12), K, seed=80, tilt=-0.09, slant=0.17, unit=26, lean=0.22)
    return img


def wood_board():
    """阿翔, a regular: a slip of hinoki he planed himself, 商売繁盛 on it with a brush as a shop's are written, his name under; the ink crept a little along the grain"""
    w, h = 190, 120
    X, Y = grid(w, h)
    yy = Y + 5 * (fbm(X * 0.008, Y * 0.02, 2) - 0.5) + 26 * np.exp(-(((X - 27) / 34) ** 2 + ((Y - 97) / 13) ** 2)) * np.sign(Y - 97) * 0.35
    rings = np.sin(yy * 0.95 + 5 * fbm(X * 0.004, yy * 0.07, 3)) * 0.5 + 0.5
    img = hexc('#e3c48e') + (hexc('#c39a5c') - hexc('#e3c48e')) * (rings ** 3 * 0.75)[..., None]
    img *= (1 + 0.1 * (noise(X * 0.12, yy * 5.5, 4) - 0.5) + 0.05 * (noise(X * 0.5, yy * 12, 5) - 0.5) + 0.1 * (fbm(X * 0.02, Y * 0.02, 6) - 0.5))[..., None]
    d = np.hypot((X - 27) / 1.35, Y - 97) + 0.5 * noise(X * 0.5, Y * 0.5, 9)
    mix(img, hexc('#7a4a22'), 0.85 * ss(4.4, 3.2, d) * (0.6 + 0.4 * np.sin(d * 6)))
    mix(img, hexc('#4a2a12'), 0.6 * np.exp(-((d - 4.3) / 0.5) ** 2))
    # (its edges handled brown)
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    mix(img, hexc('#8a6234'), 0.35 * ss(3.5, 0, e))
    base = img.copy()
    S = Sheet(img)
    line(S, '商売繁盛', 30.5 * K, 47 * K, 41.5 * K, brush(4.7, dry=0.24, thin=0.24), seed=41, down=False, gap=1.03, rise=0.04, alpha=1.05)
    line(S, '阿翔', 128 * K, 94 * K, 21 * K, brush(2.5, dry=0.24), seed=42, down=False, gap=1.02, rise=0.08, slant=0.07, alpha=1.05)
    seal(img, '翔', 171.5, 97, 10, 5)
    # (bled along the grain)
    bleed = S.ink.copy()
    for s in (2, 4, 7):
        bleed = np.maximum(bleed, 0.55 * np.maximum(np.roll(S.ink, s, 1), np.roll(S.ink, -s, 1)) * (noise(X * 0.4, yy * 7, 8) > 0.62))
    img[:] = np.minimum(img, base * (1 - 0.5 * np.clip(bleed - S.ink, 0, 1))[..., None])
    return img


def gold_shikishi():
    """美咲, an actress: her name in one flowing line of kana, on paper strewn with gold"""
    w, h = 136, 150
    img = paper(w, h, 53, base='#fbf6ee', old=0.08)
    X, Y = grid(w, h)
    # (砂子: dust and torn squares of leaf, thick at two corners)
    rnd = np.random.default_rng(9)
    g = gold(X, Y, 12)
    dust = np.zeros(X.shape, np.float32)
    dens = np.maximum(np.exp(-(X + Y) / 40), np.exp(-((w - X) + (h - Y)) / 30))
    dust = np.maximum(dust, (noise(X * 2.3, Y * 2.3, 61) > 1 - 0.5 * dens) * ss(0.6, 0.9, noise(X * 5, Y * 5, 62) + 0.35))
    for _ in range(150):
        cx, cy = rnd.random() * w, rnd.random() * h
        if rnd.random() > 1.5 * max(math.exp(-(cx + cy) / 46), math.exp(-((w - cx) + (h - cy)) / 34)):
            continue
        s, t = 0.8 + rnd.random() ** 2 * 4.2, rnd.random() * 1.6
        i0, i1, j0, j1 = [int(max(0, v * K)) for v in (cx - 5, cx + 5, cy - 5, cy + 5)]
        xx, yv = X[j0:j1, i0:i1] - cx, Y[j0:j1, i0:i1] - cy
        q = np.maximum(np.abs(xx * math.cos(t) + yv * math.sin(t)), np.abs(-xx * math.sin(t) + yv * math.cos(t)) * (1 + rnd.random() * 0.8)) + 0.7 * (noise(xx * 1.1 + cx, yv * 1.1 + cy, 63) - 0.5)
        dust[j0:j1, i0:i1] = np.maximum(dust[j0:j1, i0:i1], ss(s / 2 + 0.1, s / 2 - 0.1, q))
    img[:] = img * (1 - 0.9 * dust[..., None]) + g * 0.9 * dust[..., None]
    S = Sheet(img)
    ink = (0.075, 0.065, 0.085)
    pen = marker(2.95, col=ink, thin=0.34, dry=0.24, swell=0)
    autograph(S, MISAKI, 16, 90, 0.375, pen, K, seed=5, tilt=-0.09, slant=0.10, unit=30, lean=0.28)
    address(S, 122.5, 15, 6.5, marker(0.86, col=ink, thin=0.2, dry=0.1, swell=0), seed=54)
    line(S, 'また来ます', 24 * K, 126 * K, 8.8 * K, marker(1.05, col=ink, thin=0.2, dry=0.1, swell=0), seed=53, down=False, gap=1.0, rise=0.07, slant=0.05, sizes=[.94, .92, 1.08, .94, .94])
    seal(img, '美', 111, 122, 10.5, 15)
    edged(img, w, h, 7, 2.2)
    return img


def tanzaku():
    """青嵐, who writes haiku: a slim brush down the slip in one breath, the big characters and the small ones by turns"""
    w, h = 56, 320
    img = paper(w, h, 71, base='#f8f2e3', old=0.15)
    X, Y = grid(w, h)
    # (打曇り: the clouds dyed in at its head and foot, indigo and violet, their edges the fibres')
    for col, at, up, sd in (('#2b4a86', 54, 1, 1), ('#6a4a8c', 262, -1, 2)):
        lim = at + 11 * (fbm(X * 0.05, Y * 0.02 + sd, sd) - 0.5) * 2 + 5 * np.sin(X * 0.16 + sd * 2)
        d = (lim - Y) * up
        a = ss(-1.5, 20, d + 4 * (fbm(X * 0.25, Y * 0.25, sd + 5) - 0.5)) * 0.72 + 0.1 * ss(-2, 1, d)
        mix(img, hexc(col), np.clip(a * (0.8 + 0.4 * fbm(X * 0.3, Y * 0.06, sd + 9)), 0, 1))
    rnd = np.random.default_rng(2)
    g = gold(X, Y, 3)
    for _ in range(46):
        cx, cy, s = rnd.random() * w, (rnd.random() * 70 if rnd.random() < 0.5 else 250 + rnd.random() * 70), 0.5 + rnd.random() ** 2 * 2
        a = ss(s / 2 + 0.1, s / 2 - 0.1, np.maximum(np.abs(X - cx), np.abs(Y - cy)) + 0.6 * (noise(X * 1.3, Y * 1.3, 4) - 0.5))
        img[:] = img * (1 - 0.85 * a[..., None]) + g * 0.85 * a[..., None]
    S = Sheet(img)
    # (炭の香に / 箸を忘れて / 夜半の雨: the charcoal's scent, the chopsticks forgotten, rain at midnight)
    B, k = brush(2.55, dry=0.36, hairs=11), dict(slant=0.06, rise=0.09, alpha=1.05, drift=0.03)
    line(S, '炭の香に箸を忘れて', 38.6 * K, 42.5 * K, 20.6 * K, B, seed=29, gap=1.03, sizes=[1.08, .80, 1.06, .80, 1.12, .84, 1.02, .84, .88], **k)
    line(S, '夜半の雨', 16.2 * K, 119 * K, 20 * K, B, seed=31, gap=1.03, sizes=[1.06, 1.0, .80, 1.04], load=0.92, **k)
    line(S, '青嵐', 16.8 * K, 212 * K, 13 * K, brush(1.6, dry=0.25), seed=33, gap=1.02, slant=0.06, rise=0.09, alpha=1.05)
    seal(img, '青嵐', 16.8, 242, 8.5, 5, tall=14)
    edged(img, w, h, 11, 1.4)
    return img


PIECES = {'shikishi': shikishi, 'round': round_board, 'black': black_card, 'wood': wood_board, 'gold': gold_shikishi, 'tanzaku': tanzaku}


def down(img, k=SS):
    """brought down `k` times, in light (not in its sRGB numbers)"""
    a = np.clip(img, 0, 1) ** 2.2
    h, w = a.shape[0] // k * k, a.shape[1] // k * k
    a = a[:h, :w].reshape(h // k, k, w // k, k, 3).mean((1, 3)) ** (1 / 2.2)
    # (a touch of sharpening: the pen's edges crisp at the size it's seen)
    b = (np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 4
    return np.clip(a + 0.35 * (a - b), 0, 1)


# ---- the photographs' prints
def read(path, w, h):
    """a render brought down to the size it's printed at"""
    import OpenImageIO as oiio
    b = oiio.ImageBuf(path)
    b = oiio.ImageBufAlgo.resize(b, filtername='lanczos3', roi=oiio.ROI(0, w, 0, h, 0, 1, 0, 3))
    return np.clip(b.get_pixels(oiio.FLOAT)[..., :3], 0, 1).astype(np.float32)


def blur(a, r):
    """a soft blur `r` pixels wide (three boxes)"""
    n = max(1, int(r))
    for _ in range(3):
        for ax in (0, 1):
            p = [(0, 0)] * a.ndim
            p[ax] = (n + 1, n)
            c = np.cumsum(np.pad(a, p, mode='edge'), axis=ax)
            m = a.shape[ax]
            a = (np.take(c, np.arange(2 * n + 1, 2 * n + 1 + m), ax) - np.take(c, np.arange(0, m), ax)) / (2 * n + 1)
    return a


def film(img, seed, fade=0.05, warm=0.0, sat=0.94, vig=0.22, grain=0.03, light=1.0, yellow=0.0):
    """what the film and the years do to it: blacks that never quite close, the greens gone out of the shadows, its corners darker, its bright
    edges bleeding a little red, its grain"""
    h, w = img.shape[:2]
    a = np.clip(img * light, 0, 1)
    glow = blur(np.clip(a - 0.72, 0, 1), max(2, w / 110))
    a = a + glow * np.array([0.5, 0.26, 0.16], np.float32)
    lum = (a @ np.array([0.3, 0.59, 0.11], np.float32))[..., None]
    a = lum + (a - lum) * sat
    # (a print's soft toe and shoulder)
    a = np.clip(a, 0, 1.2)
    a = a / (1 + 0.16 * a ** 3) * 1.03
    a = fade * np.array([1.05, 0.92, 0.86], np.float32) + a * (1 - fade * 1.35)
    a = a * (np.array([1 + 0.05 * warm, 1, 1 - 0.09 * warm], np.float32))
    a = a + (1 - lum) * lum * np.array([-0.02, 0.012, 0.02], np.float32) * 1.6
    if yellow:
        a = a * (1 - yellow) + a * np.array([1.06, 0.95, 0.7], np.float32) * yellow + yellow * np.array([0.09, 0.05, 0.0], np.float32)
    Y, X = np.mgrid[0:h, 0:w]
    r = np.hypot((X / w - 0.5) * 1.05, (Y / h - 0.5) * 0.95) / 0.7
    a = a * (1 - vig * ss(0.45, 1.08, r))[..., None]
    rnd = np.random.default_rng(seed)
    g = rnd.normal(0, 1, (h, w, 1)) * 0.7 + rnd.normal(0, 1, (h, w, 3)) * 0.4
    g = g * 0.6 + 0.9 * (g + np.roll(g, 1, 0) + np.roll(g, 1, 1) + np.roll(g, (1, 1), (0, 1))) / 4
    l2 = np.clip(a.mean(2, keepdims=True), 0, 1)
    a = a + g * grain * (0.35 + 1.5 * l2 * (1 - l2))
    return np.clip(a, 0, 1).astype(np.float32)


def framed(prints, W, H, rail, mount, k, wood='#3a2416', seed=1, edge=2.2):
    """a print in its mount and its frame, W by H mm at `k` pixels a mm: `prints` (w, h) -> the print, that many pixels. The frame's rails
    mitred at its corners, each its own length of dark wood, the mount's bevel cut showing its white core, the print's white edge"""
    w, h = round(W * k), round(H * k)
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    X, Y = (X + 0.5) / k, (Y + 0.5) / k
    e = [Y, W - X, H - Y, X]
    side = np.argmin(np.stack(e), 0)
    d = np.min(np.stack(e), 0)
    along, over = np.where(side % 2 == 0, X, Y), d
    g = fbm(along * 0.012 + side * 7, over * 0.55 + side * 3, seed, 4) * 0.7 + 0.3 * noise(along * 0.05, over * 4.5 + side * 5, seed + 2)
    c = hexc(wood)
    img = c * (0.72 + 0.62 * g[..., None])
    # (the light along each rail, over its rounded back: from above)
    t = np.clip(over / rail, 0, 1)
    top = np.choose(side, [1.0, 0.1, -0.7, 0.25])
    img = img * (1 + 0.32 * np.cos((t - 0.28) * math.pi) * top)[..., None] + (0.05 * np.exp(-((t - 0.3) / 0.12) ** 2) * (0.6 + 0.4 * top))[..., None]
    # (its corners' joints)
    s2 = np.sort(np.stack(e), 0)
    joint = np.exp(-((s2[1] - s2[0]) / 0.28) ** 2) * (d < rail)
    img = img * (1 - 0.5 * joint)[..., None]
    img = np.where((d >= rail)[..., None], hexc('#efe9dc') * (1 + 0.03 * (noise(X * 2.4, Y * 2.4, seed) - 0.5))[..., None], img)
    sh = np.exp(-np.clip(Y - rail, 0, 99) / 2.6) * 0.42 + np.exp(-np.clip(X - rail, 0, 99) / 1.7) * 0.16 + np.exp(-np.clip(W - rail - X, 0, 99) / 1.2) * 0.1
    img = np.where((d >= rail)[..., None], img * (1 - np.clip(sh, 0, 0.6))[..., None], img)
    m = rail + mount
    img = np.where(((d > m - 0.9) & (d <= m) & (d >= rail))[..., None], np.choose(side, [0.78, 0.97, 1.0, 0.86])[..., None] * hexc('#fdfbf4'), img)
    i = round(m * k)
    pw, ph = w - 2 * i, h - 2 * i
    b = round(edge * k)
    img[i:i + ph, i:i + pw] = hexc('#f3efe4')
    img[i + b:i + ph - b, i + b:i + pw - b] = prints(pw - 2 * b, ph - 2 * b)
    # (the mount's own shade on the print)
    y, x = np.mgrid[0:ph, 0:pw] / k
    img[i:i + ph, i:i + pw] *= (1 - 0.3 * np.exp(-y / 0.8) - 0.16 * np.exp(-x / 0.7))[..., None]
    return np.clip(img, 0, 1).astype(np.float32)


def written(img, k, draw):
    """something written on a print by hand, painted large and brought down over it: `draw(sheet, scale)`, its scale the pixels a unit of `k`"""
    h, w = img.shape[:2]
    big = np.repeat(np.repeat(img, SS, 0), SS, 1)
    S = Sheet(big)
    draw(S, k * SS)
    a = S.ink.reshape(h, SS, w, SS).mean((1, 3))
    m = (big ** 2.2).reshape(h, SS, w, SS, 3).mean((1, 3)) ** (1 / 2.2)
    return np.where((a > 0.002)[..., None], m, img).astype(np.float32)


SILVER = (0.93, 0.93, 0.96)


def outing_picture(work, k=1024 / 650):
    def p(name):
        return lambda w, h: film(read(os.path.join(work, name), w, h), 7, fade=0.06, warm=0.5, sat=1.0, vig=0.18, grain=0.024, light=1.12)
    full = framed(p('raw_outing.png'), 650, 510, 26, 22, k, seed=3, edge=3.2)
    # (the board in Japanese: that much of the picture again, from the second render)
    x0, y0, x1, y1 = [float(v) for v in open(os.path.join(work, 'raw_outing_ja.txt')).read().split()]
    ja = framed(p('raw_outing_ja.png'), 650, 510, 26, 22, k, seed=3, edge=3.2)
    i = round(48 * k) + round(3.2 * k)
    pw, ph = full.shape[1] - 2 * i, full.shape[0] - 2 * i
    r = [int(i + x0 * pw) + 3, int(i + y0 * ph) + 3, int(i + x1 * pw) - 3, int(i + y1 * ph) - 3]
    return full, ja[r[1]:r[3], r[0]:r[2]], [r[0], r[1], r[2] - r[0], r[3] - r[1]]


def opening_print(work, w, h, words, size, at, light, **k):
    """the first evening's photograph, `w` by `h` pixels, what it was written on its sky in white paint pen (`size` a character, `at` the first one's middle)"""
    # (the render's own shape: as wide as the print, what's over at its foot and its head left off alike)
    tall = max(h, round(w * 764 / 1024))
    top = (tall - h) // 2
    a = film(read(os.path.join(work, 'raw_opening.png'), w, tall)[top:top + h], 11, light=light, **k)

    def draw(S, s):
        line(S, words, at[0] * s, at[1] * s, size * s, Nib(size * 0.085 * s, (0.99, 0.98, 0.94), 'ink', thin=0.2, dry=0.08, pool=0), seed=61, down=False, gap=1.06, rise=0.07, slant=0.05, alpha=1.05)
    return written(a, 1, draw)


def opening_picture(work, words):
    """the small print of it, faded a little"""
    return framed(lambda w, h: opening_print(work, w, h, words, 21, (21, 23), 1.24, fade=0.1, warm=0.5, sat=0.86, vig=0.2, grain=0.026, yellow=0.12), 200, 150, 6, 5, PX, wood='#2e1c10', seed=9, edge=1.4)


def big_opening(work, k=1024 / 650):
    """the big one (public/textures/wall/opening.webp; items 2034, 2036), in the outing's frame and mount; and the part of it that's another word in Japanese (記念, not 紀念), and where that goes"""
    zh, ja = (framed(lambda w, h: opening_print(work, w, h, t, 47, (46, 50), 1.14, fade=0.04, warm=0.3, sat=1.0, vig=0.16, grain=0.02), 650, 510, 26, 22, k, seed=4, edge=3.2) for t in ('開店紀念', '開店記念'))
    ys, xs = np.nonzero(np.abs(zh - ja).max(2) > 1 / 255)
    x, y, r, b = int(xs.min()) - 3, int(ys.min()) - 3, int(xs.max()) + 4, int(ys.max()) + 4
    return zh, ja[y:b, x:r], [x, y, r - x, b - y]


def celebrity_picture(work):
    """Shiro, who sings, in for a late supper after a show: signed in silver along the print's foot on his own side, clear of both faces"""
    def f(w, h):
        a = film(read(os.path.join(work, 'raw_celebrity.png'), w, h), 13, fade=0.05, warm=0.35, sat=1.0, vig=0.26, grain=0.026, light=1.45)

        def draw(S, s):
            # (its own shade under it first: silver over a light sleeve reads as well as over the dark)
            for d, col, w_, al in ((0.8, (0.08, 0.06, 0.05), 4.9, 0.45), (0, SILVER, 3.9, 1.05)):
                pen = Nib(w_, col, 'ink', dry=0.16 if al > 1 else 0, thin=0.28, hairs=9, soft=1.2 if al > 1 else 9, pool=0)
                autograph(S, SHIRO, w * 0.36 + d, h - 27 + d, 0.70, pen, s, seed=5, tilt=-0.09, slant=0.18, unit=26, lean=0.2, w=s, alpha=al)
        return written(a, 1, draw)
    return framed(f, 200, 150, 6, 5, PX, wood='#2e1c10', seed=17, edge=1.4)


def instant(work, w=92, h=110, pw=80, ph=74):
    """小雨's polaroid: its print a little green in the shadows, her words along its foot in ball-point"""
    X, Y = grid(w, h)
    img = np.ones(X.shape + (3,), np.float32) * hexc('#f6f3ea')
    img *= (1 + 0.03 * (noise(X * 3, Y * 3, 4) - 0.5) + 0.05 * (fbm(X * 0.03, Y * 0.03, 5) - 0.5))[..., None]
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    img *= (1 - 0.14 * np.exp(-e / 0.7))[..., None]
    a = down(img)
    x0, y0 = round((w - pw) / 2 * PX), round(6 * PX)
    p = film(read(os.path.join(work, 'raw_polaroid.png'), pw * PX, ph * PX), 19, fade=0.1, warm=0.5, sat=0.9, vig=0.26, grain=0.022, light=1.45)
    a[y0:y0 + ph * PX, x0:x0 + pw * PX] = p
    a[y0 - 1:y0, x0:x0 + pw * PX] *= 0.8
    a[y0:y0 + ph * PX, x0 - 1:x0] *= 0.86

    def draw(S, s):
        pen, k = Nib(0.95 * s, BALL, 'dye', thin=0.26, dry=0.06, hairs=5, soft=0.9), dict(down=False, rise=0.05, loose=0.008, wide=0.98)
        line(S, '好吃到想哭！', 14.5 * s, 91.5 * s, 11.4 * s, pen, seed=23, gap=1.07, slant=0.05, drift=0.03, **k)
        line(S, '小雨', 67 * s, 102.6 * s, 8.6 * s, pen, seed=24, gap=1.04, slant=0.08, **k)
    return written(a, PX, draw)


def small(work, name, w, h, **k):
    return film(read(os.path.join(work, 'raw_%s.png' % name), w, h), len(name) * 7, **k)


# where each goes on the sheet (pixels): decor/wallPics.ts's WALL_PICS says the same
SHEET = (1024, 1072)
AT = {'round': (0, 0), 'wood': (364, 0), 'gold': (748, 0), 'polaroid': (364, 244), 'outingJa': (552, 244), 'shikishi': (552, 337), 'tanzaku': (0, 364), 'openingJa': (116, 364), 'bigOpeningJa': (864, 836), 'opening': (116, 468),
      'celebrity': (116, 772), 'black': (520, 831)}
# the opening's words, on its picture (x, y, w, h)
OPENING_WORDS = (28, 28, 204, 42)


def save_webp(path, img, quality):
    import OpenImageIO as oiio
    h, w = img.shape[:2]
    spec = oiio.ImageSpec(w, h, 3, oiio.UINT8)
    spec.attribute('Compression', 'webp:%d' % quality)
    b = oiio.ImageBuf(spec)
    b.set_pixels(oiio.ROI(0, w, 0, h, 0, 1, 0, 3), np.ascontiguousarray(np.clip(img, 0, 1), np.float32))
    b.write(path)
    print(os.path.basename(path), w, 'x', h, '%.0f KB' % (os.path.getsize(path) / 1024))


def main(project, work, fresh):
    from wallhand import write_png
    out = os.path.join(project, 'public', 'textures', 'wall')
    os.makedirs(out, exist_ok=True)
    kept = os.path.join(work, 'pieces')
    os.makedirs(kept, exist_ok=True)
    pics = {}
    for name, f in PIECES.items():
        p = os.path.join(kept, name + '.png')
        if name in fresh or 'all' in fresh or not os.path.exists(p):
            write_png(p, down(f()))
        w, h = {'shikishi': (440, 490), 'round': (360, 360), 'black': (340, 240), 'wood': (380, 240), 'gold': (272, 300), 'tanzaku': (112, 640)}[name]
        pics[name] = read(p, w, h)
    pics['opening'] = opening_picture(work, '開店紀念')
    x, y, w, h = OPENING_WORDS
    pics['openingJa'] = opening_picture(work, '開店記念')[y:y + h, x:x + w]
    pics['celebrity'] = celebrity_picture(work)
    pics['polaroid'] = instant(work)
    # (the four photographs on the cork board: blender/wallnotes.py prints them, on their own cards)
    full, ja, at = outing_picture(work)
    pics['outingJa'] = ja
    first, pics['bigOpeningJa'], there = big_opening(work)
    sheet = np.full((SHEET[1], SHEET[0], 3), 0.5, np.float32)
    used = np.zeros(sheet.shape[:2], bool)
    for name, p in pics.items():
        x, y = AT[name]
        h, w = p.shape[:2]
        assert not used[y:y + h, x:x + w].any() and y + h <= SHEET[1] and x + w <= SHEET[0], (name, x, y, w, h)
        used[y:y + h, x:x + w] = True
        sheet[y:y + h, x:x + w] = p
        print("  %s: [%d, %d, %d, %d]," % (name, x, y, w, h))
    print('  // the outing\'s board in Japanese goes on it at', at, 'the opening\'s words at', OPENING_WORDS, 'the big one\'s at', there)
    save_webp(os.path.join(out, 'pieces.webp'), sheet, 90)
    save_webp(os.path.join(out, 'outing.webp'), full, 90)
    save_webp(os.path.join(out, 'opening.webp'), first, 90)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3].split(',') if len(sys.argv) > 3 else [])
