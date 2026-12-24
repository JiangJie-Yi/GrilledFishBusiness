"""The signed pieces on the wall by the way in (item 1880, the owner's 「美食家簽名可以更細緻、自然、真實些」), and the sheet they're all served in
with the photographs: public/textures/wall/pieces.webp (decor/wallPics.ts's WALL_PICS says where each is on it) and, by blender/wallphotos.py,
outing.webp. Each signer has a hand and a pen of their own (item 1925, the owner's 「還有不少AI感」: blender/wallflow.py, a hand's own movement, its strokes
from blender/wallhand.py's table, not a font), each card laid out its own way; the names are made up. Two pixels a millimetre, painted at six and brought
down. What else is on that wall: blender/wallvisitors.py.

Run after blender/wallphotos.py (its renders are in <work folder>), with Blender's own python (numpy and OpenImageIO):
    "<Blender>/5.2/python/bin/python.exe" blender/wallpieces.py <project> <work folder> [signed pieces to write again, or all]
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wallflow import BALL, Nib, Scribe, brush, gilt, heart, marker, sign, swing  # noqa: E402
from wallhand import Sheet, fbm, noise, ss  # noqa: E402

SS = 3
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



def smoked(img, w, h, seed, much=1.0, spots=6):
    """years over a grill: browned from the top and in from its edges, a stain or two where a wet hand had it, a few rust-brown specks"""
    X, Y = grid(w, h)
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    a = much * (0.10 + 0.15 * ss(h, 0, Y) * (0.4 + 1.2 * fbm(X * 0.02, Y * 0.02, seed)) + 0.12 * np.exp(-e / 5) * (0.2 + 1.4 * fbm(X * 0.06, Y * 0.06, seed + 1)))
    img[:] = img * (1 - a[..., None] * np.array([0.32, 0.5, 0.86], np.float32))
    rnd = np.random.default_rng(seed)
    for _ in range(spots):
        cx, cy, r = rnd.random() * w, rnd.random() * h, 0.3 + rnd.random() ** 2 * 1.1
        d = np.hypot(X - cx, Y - cy) + 0.5 * noise(X * 1.5, Y * 1.5, seed + 7)
        img[:] = img * (1 - (0.3 * ss(r + 0.5, r * 0.3, d))[..., None] * np.array([0.35, 0.6, 0.9], np.float32))
    cx, cy, r = w * (0.2 + 0.6 * rnd.random()), h * (0.75 + 0.2 * rnd.random()), 9 + 8 * rnd.random()
    d = np.hypot(X - cx, (Y - cy) * 1.2) + 5 * (fbm(X * 0.08, Y * 0.08, seed + 9) - 0.5)
    img[:] = img * (1 - much * (0.035 * ss(r + 1, r - 1, d) + 0.05 * np.exp(-((d - r) / 0.8) ** 2))[..., None] * np.array([0.5, 0.8, 1.0], np.float32))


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


def curled(img, w, h, corners, reach=26):
    """corners come a little away from the wall: the face there turned off the light, a crease of shade where the bend starts"""
    X, Y = grid(w, h)
    for c, k in corners.items():
        cx, cy = (0 if 'l' in c else w), (0 if 't' in c else h)
        d = (np.abs(X - cx) + np.abs(Y - cy)) / reach + 0.05 * noise(X * 0.1, Y * 0.1, 5)
        up = -1 if 't' in c else 1
        img *= (1 + k * (0.10 * up * ss(1, 0.2, d) - 0.10 * np.exp(-((d - 1) / 0.13) ** 2) + 0.05 * np.exp(-((d - 1.3) / 0.12) ** 2)))[..., None]


def seal(img, chars, x, y, s, seed, white=True):
    """a stone seal pressed in vermilion paste, `s` mm a side: its characters cut out of it, or its border and characters standing"""
    X, Y = grid(img.shape[1] / K, img.shape[0] / K)
    a = np.zeros(X.shape + (3,), np.float32)
    S = Sheet(a)
    n = len(chars)
    k = s * (0.8 if n == 1 else 0.46)
    H = Scribe(seed, haste=0.8, rise=0.0, slant=0.0, kana=1.0, loose=0.01)
    for i, ch in enumerate(chars):
        cx, cy = (x, y) if n == 1 else (x, y + (i - (n - 1) / 2) * s * 0.47)
        H.write(S, ch, cx * K, cy * K, k * K, Nib(k * K * (0.085 if n > 1 else 0.095), (1, 1, 1), 'ink', thin=0, dry=0, soft=1.0, pool=0), alpha=1.1)
    cut = a[..., 0]
    e = np.maximum(np.abs(X - x), np.abs(Y - y)) - s / 2 + 0.5 * (noise(X * 0.9, Y * 0.9, seed) - 0.5)
    face = ss(0.12, -0.12, e)
    ink = face * (1 - cut) if white else np.maximum(face * ss(-s * 0.09, -s * 0.06, e), cut * face)
    # (pressed unevenly, the paste thin here and there)
    ink *= 0.92 * ss(0.16, 0.42, fbm(X * 0.8, Y * 0.8, seed + 3)) * (0.86 + 0.14 * noise(X * 5, Y * 5, seed))
    mix(img, hexc('#b8261c'), np.clip(ink, 0, 1))


# the autographs, each one hand's runs of the pen, where it's thrown at and how each swing bows (wallflow's `swing`)
KEN = [([(24, 8), (16, 50, .1), (8, 92, .1)], .7), ([(66, 6), (18, 52, .15), (38, 58, -.3), (74, 92, .1), (94, 58, -.7), (80, 44, -.9), (74, 74, -.9), (98, 84, -.5), (110, 52, -.4), (108, 84, .2), (126, 50, -.6), (132, 84, .3), (172, 44, -.3)], .55)]
YUI = [([(6, 6), (22, 46, .25), (54, 2, -.15), (18, 100, .1), (-8, 104, .7), (34, 70, .4), (56, 46, -.3), (54, 78, .7), (76, 74, .6), (80, 44, -.3), (84, 80, .5), (104, 46, -.3), (108, 80, .5), (156, 40, -.3)], .5), ([(110, 22), (112, 26)], .7)]
UNDER = [([(4, 12), (84, 2, .08), (188, -10, .05), (120, 8, .25), (40, 22, .05)], .6)]
# a fish drawn without lifting the pen, its eye and its gill after; a rice ball with a face
FISH = [([(92, 20), (74, 40, .1), (40, 22, .3), (8, 42, .3), (40, 64, .3), (74, 44, .3), (94, 66, .1), (87, 42, .1), (93, 21, .1)], .6), ([(22, 38), (24, 40)], .8), ([(34, 28), (37, 42, -.3), (33, 56, -.3)], .7),
        ([(47, 32), (50, 42, -.3), (46, 52, -.3)], .7), ([(58, 35), (60, 42, -.3), (57, 50, -.3)], .7)]
ONIGIRI = [([(50, 10), (18, 58, .12), (16, 84, .8), (80, 86, .15), (84, 60, .7), (52, 11, .12)], .7), ([(34, 86), (35, 62, 0), (65, 61, .02), (66, 86, 0)], .8), ([(38, 44), (39, 48)], .8), ([(60, 44), (61, 48)], .8), ([(43, 51), (50, 56, .5), (57, 51, .5)], .7)]


def shikishi():
    """黒川, who writes about grilled fish: four characters with a full brush, 炭火一途 (nothing but the charcoal), his name small beside them"""
    w, h = 220, 245
    img = paper(w, h, 11, base='#f3ead5', old=0.5)
    S = Sheet(img)
    B = Scribe(5, slant=0.05, rise=0.10, loose=0.028, haste=0.46, join=0.22)
    B.write(S, '炭火', 146 * K, 68 * K, 90 * K, brush(12.5, dry=0.62, hairs=17), vertical=True, gap=1.03, load=1.0)
    B.write(S, '一途', 73 * K, 74 * K, 78 * K, brush(12.0, dry=0.72, hairs=17), vertical=True, gap=1.0, load=0.86)
    Scribe(6, slant=0.05, haste=0.55, join=0.4).write(S, '火鉢さん江', 203 * K, 25 * K, 13.5 * K, brush(1.9), vertical=True, drift=0.05)
    Scribe(7, slant=0.06, haste=0.5, join=0.75).write(S, '黒川', 19 * K, 168 * K, 19 * K, brush(2.6), vertical=True, drift=0.05)
    Scribe(8, haste=0.55, join=0.4).write(S, '令和七年師走', 202 * K, 176 * K, 8.6 * K, brush(1.15), vertical=True, drift=0.05)
    seal(img, '黒川', 20, 218, 15, 3)
    smoked(img, w, h, 11, 1.0)
    curled(img, w, h, {'tr': 0.8, 'bl': 1})
    edged(img, w, h, 2, 3.0)
    return img


def round_board():
    """さくら, who's been to a hundred grills: an ink fish, a green slice of sudachi, a slim brush"""
    w, h = 180, 180
    img = paper(w, h, 23, old=0.8)
    X, Y = grid(w, h)
    S = Sheet(img)
    # the mackerel, rising to the right: `a` along it (0 its nose .. 1 its tail's root), `b` across it (-1 its back .. 1 its belly)
    ox, oy, tx, ty = 26, 106, 130, 66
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
    sx, sy, r = 56, 137, 13.5
    d = np.hypot(X - sx, (Y - sy) * 1.04) + 1.3 * (fbm(X * 0.16, Y * 0.16, 31) - 0.5)
    an = np.arctan2(Y - sy, X - sx)
    mix(img, hexc('#4c8a34'), 0.82 * ss(r + 0.3, r - 0.3, d) * ss(r - 3.2, r - 1.4, d) * (0.75 + 0.4 * fbm(X * 0.2, Y * 0.2, 7)))
    mix(img, hexc('#a9cc58'), 0.62 * ss(r - 2.6, r - 3.6, d) * (0.45 + 0.75 * np.abs(np.sin(an * 4.5)) ** 0.5) * (0.7 + 0.5 * fbm(X * 0.3, Y * 0.3, 8)))
    Scribe(21, slant=0.06, rise=0.12, haste=0.55, join=0.3, kana=0.9).write(S, '百軒目！', 40 * K, 45 * K, 15.5 * K, brush(2.0, dry=0.3), drift=0.06)
    Scribe(22, haste=0.6, join=0.3, kana=0.9).write(S, '火鉢さん江', 158 * K, 62 * K, 9 * K, brush(1.15, dry=0.2), vertical=True, drift=0.05)
    Scribe(23, slant=0.10, haste=0.48, join=0.95, kana=1.0, loose=0.03).write(S, 'さくら', 116 * K, 108 * K, 25 * K, brush(3.1, dry=0.45), vertical=True, gap=0.74, drift=0.08)
    seal(img, '桜', 136, 146, 9, 8, white=False)
    # the round's gold edge
    e = 90 - np.hypot(X - 90, Y - 90) + 0.12 * (noise(X * 0.5, Y * 0.5, 3) - 0.5)
    k = ss(3.1, 2.9, e)
    img[:] = img * (1 - k[..., None]) + gold(X, Y, 6) * k[..., None]
    img *= (1 - 0.28 * np.exp(-np.clip(e - 3, 0, 9) / 0.5) * (e > 3) - 0.3 * ss(0.5, 0, e))[..., None]
    return img


def black_card():
    """健 and 結衣, a couple who eat their way round: a gold paint pen on black card, two hands, his square, hers quick and round"""
    w, h = 170, 120
    X, Y = grid(w, h)
    img = np.ones(X.shape + (3,), np.float32) * hexc('#17171b')
    img *= (1 + 0.16 * (noise(X * 3.2, Y * 3.2, 1) - 0.5) + 0.16 * (noise(X * 0.6, Y * 5, 2) - 0.5) + 0.3 * (fbm(X * 0.03, Y * 0.03, 3) - 0.5))[..., None]
    # (rubbed grey at its edges, a scuff or two)
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    img += (0.09 * ss(1.2, 0, e) * noise(X * 1.1, Y * 1.1, 6))[..., None]
    for y0, x0, x1 in ((88, 20, 70), (33, 110, 158)):
        img += (0.035 * np.exp(-((Y - y0 - (X - x0) * 0.1) / 0.18) ** 2) * ss(x0, x0 + 15, X) * ss(x1, x1 - 20, X))[..., None]
    # (a printed line of gold round it)
    f = np.abs(e - 5.2)
    a = ss(0.42, 0.2, f)
    img[:] = img * (1 - a[..., None]) + gold(X, Y, 9) * 0.8 * a[..., None]
    S = Sheet(img)
    sign(S, KEN, 12, 24, 0.52, gilt(2.7), seed=80, tilt=-0.08)
    sign(S, YUI, 96, 43, 0.40, gilt(2.0, col=(0.90, 0.74, 0.44)), seed=90, tilt=-0.10)
    Scribe(33, haste=0.6).write(S, '&', 87 * K, 33 * K, 13 * K, gilt(1.2))
    H = Scribe(31, slant=0.10, rise=0.05, haste=0.6, join=0.2, kana=0.9)
    H.write(S, '一周年おめでとう！', 18 * K, 97 * K, 12 * K, gilt(1.5), drift=0.06)
    H.write(S, '2026.11.8', 122 * K, 17 * K, 7.4 * K, gilt(1.0), drift=0.05)
    heart(S, 150, 94, 11, gilt(1.4), 9, 0.2)
    return img


def wood_board():
    """阿翔, a regular who draws: a fat marker on a slip of hinoki, the ink crept a little along the grain"""
    w, h = 190, 120
    X, Y = grid(w, h)
    yy = Y + 5 * (fbm(X * 0.008, Y * 0.02, 2) - 0.5) + 26 * np.exp(-(((X - 168) / 34) ** 2 + ((Y - 22) / 13) ** 2)) * np.sign(Y - 22) * 0.35
    rings = np.sin(yy * 0.95 + 5 * fbm(X * 0.004, yy * 0.07, 3)) * 0.5 + 0.5
    img = hexc('#e3c48e') + (hexc('#c39a5c') - hexc('#e3c48e')) * (rings ** 3 * 0.75)[..., None]
    img *= (1 + 0.1 * (noise(X * 0.12, yy * 5.5, 4) - 0.5) + 0.05 * (noise(X * 0.5, yy * 12, 5) - 0.5) + 0.1 * (fbm(X * 0.02, Y * 0.02, 6) - 0.5))[..., None]
    d = np.hypot((X - 168) / 1.35, Y - 22) + 0.5 * noise(X * 0.5, Y * 0.5, 9)
    mix(img, hexc('#7a4a22'), 0.85 * ss(4.4, 3.2, d) * (0.6 + 0.4 * np.sin(d * 6)))
    mix(img, hexc('#4a2a12'), 0.6 * np.exp(-((d - 4.3) / 0.5) ** 2))
    # (its edges handled brown)
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    mix(img, hexc('#8a6234'), 0.35 * ss(3.5, 0, e))
    base = img.copy()
    S = Sheet(img)
    H = Scribe(41, slant=0.08, rise=0.09, haste=0.6, join=0.12, loose=0.03, wide=1.02)
    H.write(S, '老闆加油！', 25 * K, 42 * K, 33 * K, marker(4.0), drift=0.05)
    Scribe(42, slant=0.14, rise=0.10, haste=0.5, join=0.6).write(S, '阿翔', 104 * K, 86 * K, 24 * K, marker(2.5), drift=0.05)
    sign(S, UNDER, 92, 106, 0.36, marker(1.9), seed=112)
    H.write(S, '2026.11.15', 14 * K, 108 * K, 8 * K, marker(1.2), drift=0.05)
    sign(S, FISH, 18, 62, 0.42, marker(1.7, col=(0.16, 0.3, 0.5)), seed=130, tilt=-0.08)
    # (bled along the grain)
    bleed = S.ink.copy()
    for s in (2, 4, 7):
        bleed = np.maximum(bleed, 0.55 * np.maximum(np.roll(S.ink, s, 1), np.roll(S.ink, -s, 1)) * (noise(X * 0.4, yy * 7, 8) > 0.62))
    img[:] = np.minimum(img, base * (1 - 0.5 * np.clip(bleed - S.ink, 0, 1))[..., None])
    return img


def gold_shikishi():
    """美咲, up from Osaka: a pink brush pen, round and quick, on paper strewn with gold"""
    w, h = 136, 150
    img = paper(w, h, 53, base='#fbf3ea', old=0.6)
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
    pink = (0.83, 0.17, 0.42)
    H = Scribe(53, slant=0.06, rise=0.12, haste=0.62, join=0.2, kana=0.98, wide=1.02)
    H.write(S, 'また来ます！', 21 * K, 44 * K, 20.5 * K, marker(2.4, col=pink, thin=0.25), drift=0.07)
    H.write(S, '大阪より', 17 * K, 68 * K, 9.6 * K, marker(1.2, col=pink), drift=0.05)
    Scribe(54, slant=0.12, rise=0.12, haste=0.48, join=0.95, kana=1.0, loose=0.03).write(S, 'みさき', 38 * K, 101 * K, 29 * K, marker(2.8, col=pink, thin=0.3), gap=0.86, drift=0.06)
    sign(S, UNDER, 26, 121, 0.40, marker(2.0, col=pink), seed=141)
    H.write(S, '2026.10.21', 66 * K, 137 * K, 7.4 * K, marker(1.0, col=pink), drift=0.05)
    heart(S, 119, 92, 11, marker(1.5, col=pink), 15, 0.15)
    sign(S, ONIGIRI, 90, 56, 0.21, marker(1.0, col=(0.2, 0.16, 0.16)), seed=160)
    curled(img, w, h, {'tl': 0.7, 'br': 0.9}, 18)
    edged(img, w, h, 7, 2.4)
    return img


def tanzaku():
    """青嵐, who writes haiku: a slim brush down the slip in one breath, half the strokes run on into the next"""
    w, h = 56, 320
    img = paper(w, h, 71, base='#f7f0df', old=0.7)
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
    H = Scribe(29, slant=0.10, rise=0.09, haste=0.48, join=0.72, loose=0.03, kana=0.9)
    H.write(S, '串焼きの煙', 39 * K, 52 * K, 23.5 * K, brush(2.9, dry=0.5), vertical=True, drift=0.10)
    H.write(S, 'やさしき夜長かな', 15.5 * K, 86 * K, 18.6 * K, brush(2.3, dry=0.5), vertical=True, load=0.9, drift=0.10)
    Scribe(30, slant=0.10, haste=0.48, join=0.85).write(S, '青嵐', 38 * K, 214 * K, 17 * K, brush(1.9), vertical=True, drift=0.06)
    seal(img, '青嵐', 39, 256, 11, 5)
    edged(img, w, h, 11, 1.6)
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


SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}


def date_back(img, text, x, y, h):
    """the day burnt into the corner by the camera's back, as they did: `text` its right end at x, its foot at y (pixels), `h` tall"""
    H, W = img.shape[:2]
    Y, X = np.mgrid[0:H, 0:W] + 0.5
    a = np.zeros((H, W), np.float32)
    w = h * 0.52
    adv = {' ': 0.5, "'": 0.32}
    x0 = x - sum(adv.get(c, 0.78) * h for c in text)

    def bar(p, q, t):
        d = np.array(q, float) - p
        k = np.clip(((X - p[0]) * d[0] + (Y - p[1]) * d[1]) / (d @ d + 1e-6), 0, 1)
        np.maximum(a, ss(t / 2 + 0.55, t / 2 - 0.55, np.hypot(X - p[0] - k * d[0], Y - p[1] - k * d[1])), out=a)
    for c in text:
        if c == "'":
            bar((x0 + h * 0.12, y - h), (x0 + h * 0.08, y - h * 0.78), h * 0.13)
        elif c != ' ':
            s, g = h * 0.045, h * 0.08
            q = {'a': ((g, -h), (w - g, -h)), 'b': ((w, -h + g), (w, -h / 2 - g)), 'c': ((w, -h / 2 + g), (w, -g)), 'd': ((g, 0), (w - g, 0)), 'e': ((0, -h / 2 + g), (0, -g)), 'f': ((0, -h + g), (0, -h / 2 - g)),
                 'g': ((g, -h / 2), (w - g, -h / 2))}
            for k in SEG[c]:
                p, r = q[k]
                bar((x0 + p[0] - p[1] * 0.08, y + p[1]), (x0 + r[0] - r[1] * 0.08, y + r[1]), h * 0.12)
        x0 += adv.get(c, 0.78) * h
    halo = np.clip(blur(a, h * 0.16) * 0.9, 0, 1)
    # (its red light swamps what's under it: read as well on the pale ground as on the dark)
    img[:] = np.clip(img * (1 - 0.45 * halo[..., None]) + halo[..., None] * np.array([0.42, 0.08, 0.0], np.float32), 0, 1)
    mix(img, (1.0, 0.5, 0.1), np.clip(a, 0, 1))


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
STAR_NAME = [([(8, 62), (34, 4, -.4), (38, 62, .2), (22, 30, -.5), (72, 22, -.3), (60, 52, .5), (84, 34, -.5), (88, 54, .4), (106, 34, -.5), (112, 52, .4), (200, 6, -.2)], .5),
             ([(12, 86), (110, 66, .05), (192, 56, .05), (150, 74, .2), (92, 92, .05)], .6), ([(150, 2), (153, 6)], .7)]


def outing_picture(work, k=1024 / 650):
    def p(name):
        def f(w, h):
            a = read(os.path.join(work, name), w, h)
            a = film(a, 7, fade=0.06, warm=0.5, sat=1.0, vig=0.18, grain=0.024, light=1.12)
            date_back(a, "'26 10 12", w * 0.965, h * 0.955, h * 0.043)
            return a
        return f
    full = framed(p('raw_outing.png'), 650, 510, 26, 22, k, seed=3, edge=3.2)
    # (the board in Japanese: that much of the picture again, from the second render)
    x0, y0, x1, y1 = [float(v) for v in open(os.path.join(work, 'raw_outing_ja.txt')).read().split()]
    ja = framed(p('raw_outing_ja.png'), 650, 510, 26, 22, k, seed=3, edge=3.2)
    i = round(48 * k) + round(3.2 * k)
    pw, ph = full.shape[1] - 2 * i, full.shape[0] - 2 * i
    r = [int(i + x0 * pw) + 3, int(i + y0 * ph) + 3, int(i + x1 * pw) - 3, int(i + y1 * ph) - 3]
    return full, ja[r[1]:r[3], r[0]:r[2]], [r[0], r[1], r[2] - r[0], r[3] - r[1]]


def opening_picture(work, first):
    def f(w, h):
        def words(S, s):
            # (on the wall at the picture's left, in white paint pen: what, and when)
            H, pen = Scribe(61, slant=0.08, rise=0.08, haste=0.6), Nib(1.5 * s, (0.99, 0.98, 0.94), 'ink', thin=0.1, dry=0.1, pool=0)
            H.write(S, first, 20 * s, 22 * s, 20 * s, pen)
            H.write(S, '2024', 24 * s, 46 * s, 17 * s, pen)
        a = film(read(os.path.join(work, 'raw_opening.png'), w, h), 11, fade=0.1, warm=0.6, sat=0.82, vig=0.24, grain=0.028, yellow=0.14, light=1.3)
        return written(a, 1, words)
    return framed(f, 200, 150, 6, 5, PX, wood='#2e1c10', seed=9, edge=1.4)


def celebrity_picture(work):
    def f(w, h):
        a = film(read(os.path.join(work, 'raw_celebrity.png'), w, h), 13, fade=0.05, warm=0.35, sat=1.0, vig=0.26, grain=0.026, light=1.45)
        date_back(a, "'25 12 03", w * 0.965, h * 0.95, h * 0.055)

        def draw(S, s):
            for i, (aims, haste) in enumerate(STAR_NAME):
                C, v, _ = swing([((14 + q[0] * 0.82) * s, (h - 92 + q[1] * 0.72) * s) + tuple(q[2:]) for q in aims], haste, seed=300 + i)
                Nib(3.6 * s, SILVER, 'ink', thin=0.14, dry=0.3, hairs=9, pool=0).lay(S, C, v, seed=300 + i)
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
        H, pen = Scribe(23, slant=0.10, rise=0.07, haste=0.6, join=0.2), Nib(0.75 * s, BALL, 'dye', thin=0.2, dry=0.1, hairs=5, soft=0.9)
        H.write(S, '好吃到想哭！', 13 * s, 92 * s, 11.5 * s, pen, drift=0.05)
        H.write(S, '小雨 2026.6.12', 38 * s, 104 * s, 6.4 * s, pen, drift=0.05)
    return written(a, PX, draw)


def small(work, name, w, h, date=None, **k):
    a = film(read(os.path.join(work, 'raw_%s.png' % name), w, h), len(name) * 7, **k)
    if date:
        date_back(a, date, w * 0.965, h * 0.94, h * 0.085)
    return a


# where each goes on the sheet (pixels): decor/wallPics.ts's WALL_PICS says the same
SHEET = (1024, 1282)
AT = {'shikishi': (0, 0), 'round': (444, 0), 'polaroid': (808, 0), 'cat': (808, 224), 'tanzaku': (0, 494), 'opening': (116, 494), 'celebrity': (520, 494), 'gold': (116, 798), 'black': (392, 798), 'night': (736, 798),
      'fish': (776, 942), 'wood': (392, 1042), 'toast': (116, 1102), 'openingJa': (776, 1114), 'outingJa': (776, 1160)}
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
    pics['toast'] = small(work, 'toast', 244, 144, fade=0.07, warm=0.4, sat=0.92, vig=0.22, grain=0.03, light=1.35)
    pics['night'] = small(work, 'night', 236, 140, "'26 09 28", fade=0.05, warm=0.2, sat=1.0, vig=0.18, grain=0.03, light=1.7)
    pics['fish'] = small(work, 'fish', 172, 168, fade=0.05, warm=0.3, sat=1.02, vig=0.22, grain=0.026, light=1.1)
    pics['cat'] = small(work, 'cat', 148, 140, fade=0.07, warm=0.3, sat=0.95, vig=0.2, grain=0.028, light=1.6)
    full, ja, at = outing_picture(work)
    pics['outingJa'] = ja
    sheet = np.full((SHEET[1], SHEET[0], 3), 0.5, np.float32)
    used = np.zeros(sheet.shape[:2], bool)
    for name, p in pics.items():
        x, y = AT[name]
        h, w = p.shape[:2]
        assert not used[y:y + h, x:x + w].any() and y + h <= SHEET[1] and x + w <= SHEET[0], (name, x, y, w, h)
        used[y:y + h, x:x + w] = True
        sheet[y:y + h, x:x + w] = p
        print("  %s: [%d, %d, %d, %d]," % (name, x, y, w, h))
    print('  // the outing\'s board in Japanese goes on it at', at, 'the opening\'s words at', OPENING_WORDS)
    save_webp(os.path.join(out, 'pieces.webp'), sheet, 90)
    save_webp(os.path.join(out, 'outing.webp'), full, 90)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3].split(',') if len(sys.argv) > 3 else [])
