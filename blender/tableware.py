"""
The shop's plates (item 1890, the owner's 「我看這邊的盤子都是圓型，但出餐都是方的? 然後我需要餐具更好看一些。」): one set, the same wherever it is
(the racks, the low rack, the plating place, a tray, before its customer, the sink, the washer, the draining basket), four shapes in four
glazes as an izakaya puts its ware together (器の取り合わせ):

  LongPlate0..3   長角皿, 織部: green poured over the end at its customer's left, running; iron painting on the cream
  WidePlate0..2   大皿,   刷毛目: white slip swept over a brown clay with a coarse brush
  RoundPlate0..3  丸皿,   粉引: white slip all over, warm and soft, its rim worn to the clay, iron specks
  MamePlate0..4   豆皿,   染付・鉄絵: cobalt or iron on white

Their sizes, floors, lips and feet are what they were (blender/longplate.py, roundplate.py till now; game/service/plateSize's PLATE_DIMS,
PLATE_LIP and STEP go by them, and the food lies by those): the long and the wide one in the bar's own metres, the round one and the little
one 0.26 across (the game draws them smaller: service's KIND_SCALE). By hand: each design's edge a little in from the true outline here and
there (2 mm at most, never out past it) and its lip a little lower (1 mm), so it's nowhere thicker than the plate the numbers are of, and a
stack of them nests as before. Under the glaze's edge on the outer face the clay's bare, as is the foot.

One picture for them all (2048 square: `CELLS`), its normals and its roughness at half that: every plate one material, any number of them one
draw. Their ink line is in the model too (a shell 1.8 mm out of the outer face, turned inside out, its colour one dark patch of the picture,
rough all over so it doesn't shine): not a second draw.

Low-poly (docs/MODELING.md; item 1927, the owner's 「而且盤子這樣面數太高了」: 436 to 516 each): 12 to 16 points round, a lip and an outer face, the floor and
the underside each a ladder of quads: 68 to 92, and two bands of ink round it. What's painted goes by that same outline. The foot it stands on, far
in under it and never seen, is only its ink's lower edge.

  blender -b --factory-startup --python blender/tableware.py -- <project>
"""
import math
import os
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish  # noqa: E402
from foodkit import askew, cells, crc, fbm, mix, noise, smooth  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F32 = np.float32
TAU = 2 * math.pi
S = 2048
bpy.ops.wm.read_factory_settings(use_empty=True)

# =====================================================================
# Where each is in the picture (pixels, from its top left): x, y, wide, high
# =====================================================================
LONG_N, WIDE_N, ROUND_N, MAME_N = 4, 3, 4, 5
CELLS = {}
for k in range(LONG_N):
    CELLS[f"LongPlate{k}"] = (1024 * (k % 2), 384 * (k // 2), 1024, 384)
for k in range(WIDE_N):
    CELLS[f"WidePlate{k}"] = (682 * k, 768, 682, 400)
for k in range(ROUND_N):
    CELLS[f"RoundPlate{k}"] = (512 * k, 1168, 512, 496)
for k in range(MAME_N):
    CELLS[f"MamePlate{k}"] = (288 * k, 1664, 288, 288)
CLAY = (1448, 1672, 440, 272)          # the bare clay (the foot, the underside)
INK = (1928, 1704, 80, 200)            # the ink's
PAD = 7                                # from a cell's edge to the plate's outline
NAMES = list(CELLS)
STRIP_H = 12
STRIPS = {n: (1024 * (i % 2), 1952 + STRIP_H * (i // 2), 1024, STRIP_H) for i, n in enumerate(NAMES)}

COL = np.zeros((S, S, 3), F32) + np.asarray((0.5, 0.42, 0.34), F32)
HIGH = np.zeros((S, S), F32)           # (metres, over the glaze's own face)
ROUGH = np.full((S, S), 0.6, F32)

# =====================================================================
# The shapes: their outlines
# =====================================================================
# (half its length, half its width, its corners' round, how far its long sides bow out)
CORNERED = {"Long": (0.195, 0.075, 0.030, 0.003, 3), "Wide": (0.205, 0.1225, 0.050, 0.0, 4)}
BOWED = ("Long",)                       # (a point in the middle of each long side)
ROUND_POINTS = {"Round": 16, "Mame": 12}
R = 0.13
# (each ring in from the outline at a height: the floor's edge, the lip, its outer face's foot, which the underside is level with; and how far in the
# foot ring is: the numbers of plateSize's PLATE_LIP and PLATE_FOOT)
PROFILE = [(0.0100, 0.0105), (0.0, 0.0158), (0.0008, 0.0087)]
ROUND_PROFILE = [(0.0124, 0.0090), (0.0, 0.0155), (0.0010, 0.0071)]
FOOT, ROUND_FOOT = 0.0235, 0.0396


def half_of(kind):
    return CORNERED[kind][:2] if kind in CORNERED else (R, R)


def points(kind):
    """the outline's points and the way in from each (unit), anticlockwise from above"""
    out = []
    if kind not in CORNERED:
        m = ROUND_POINTS[kind]
        for i in range(m):
            t = TAU * i / m
            out.append(((R * math.cos(t), R * math.sin(t)), (-math.cos(t), -math.sin(t))))
        return out
    a, b, r, bow, per = CORNERED[kind]
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        cx, cy = sx * (a - r), sy * (b - bow - r)
        for i in range(per):
            t = (k + i / (per - 1)) * math.pi / 2
            out.append(((cx + r * math.cos(t), cy + r * math.sin(t)), (-math.cos(t), -math.sin(t))))
        if k % 2 == 0 and kind in BOWED:
            out.append(((0.0, sy * b), (0.0, -sy)))
    return out


def inset(kind, x, y):
    """how far in from its outline a point is (metres; under 0 outside): from the nearest of its straight edges, as it's made; on a round one, from 1.2
    cm in to 2.4 less and less so, a true round from there on (its bare middle and its rings had corners)"""
    p = [q for q, _ in points(kind)]
    e = None
    for (ax, ay), (bx, by) in zip(p, p[1:] + p[:1]):
        long_ = math.hypot(bx - ax, by - ay)
        d = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long_
        e = d if e is None else np.minimum(e, d)
    if kind not in CORNERED:
        t = np.clip((e - 0.012) / 0.012, 0.0, 1.0)
        e = e + (min(math.hypot(ax, ay) for ax, ay in p) * math.cos(math.pi / len(p)) - np.hypot(x, y) - e) * t * t * (3 - 2 * t)
    return e


# =====================================================================
# Painting: every colour as it's seen (sRGB), every length in metres
# =====================================================================
class Face:
    """a plate's face from above: x along it (its customer's right), y away from its customer, `e` in from its outline"""

    def __init__(self, name):
        self.name, self.kind = name, name[:name.index("Plate")]
        self.seed = crc(name) % 9973
        _, _, w, h = CELLS[name]
        self.w, self.h = w * 2, h * 2        # (twice as fine, for the lines)
        a, b = half_of(self.kind)
        self.a, self.b = a, b
        sx, sy = 2 * a / (w - 2 * PAD), 2 * b / (h - 2 * PAD)
        self.px = max(sx, sy) / 2
        xs = ((np.arange(self.w) + 0.5) / 2 - w / 2) * sx
        ys = -((np.arange(self.h) + 0.5) / 2 - h / 2) * sy
        self.x, self.y = np.meshgrid(xs.astype(F32), ys.astype(F32))
        self.e = inset(self.kind, self.x, self.y).astype(F32)
        # (the drawn sizes: the round ones' picture is 0.26 across whatever size they're drawn)
        self.k = {"Round": 1.24, "Mame": 1.79}.get(self.kind, 1.0)
        # (`z` each plate's own part of the noise)
        self.p = np.stack([self.x, self.y, np.full_like(self.x, self.seed * 0.01)], -1)
        self.col = np.zeros((self.h, self.w, 3), F32)
        self.up = np.zeros((self.h, self.w), F32)
        self.rough = np.full((self.h, self.w), 0.35, F32)

    def n(self, f, s=0, o=4):
        return fbm(self.p, f, self.seed + s, o)

    def crackle(self, f, s=0):
        """the glaze's fine cracks (貫入), 0..1"""
        q = self.p + 0.0018 * (np.stack([noise(self.p, 160, self.seed + 71), noise(self.p, 160, self.seed + 73), 0 * self.x], -1) - 0.5)
        d1, d2, who = cells(q * np.asarray((1, 1, 0), F32), f, self.seed + s)
        return smooth(0.045, 0.0, d2 - d1) * (0.35 + 0.65 * noise(self.p, f * 0.4, self.seed + s + 3))

    def line(self, pts, w0, w1=None, belly=0.0):
        """a brush's stroke through `pts`, `w0` wide at its start to `w1` at its end, fuller between by `belly`: how much of each pixel it covers"""
        w1 = w0 if w1 is None else w1
        pts = np.asarray(pts, np.float64)
        out = np.zeros((self.h, self.w), F32)
        n = len(pts) - 1
        most = max(w0, w1) + abs(belly) + 2 * self.px
        for i in range(n):
            (ax, ay), (bx, by) = pts[i], pts[i + 1]
            x0, x1, y0, y1 = min(ax, bx) - most, max(ax, bx) + most, min(ay, by) - most, max(ay, by) + most
            cx = np.searchsorted(self.x[0], (x0, x1))
            cy = np.searchsorted(-self.y[:, 0], (-y1, -y0))
            if cx[0] >= cx[1] or cy[0] >= cy[1]:
                continue
            sl = (slice(cy[0], cy[1]), slice(cx[0], cx[1]))
            px, py = self.x[sl] - ax, self.y[sl] - ay
            dx, dy = bx - ax, by - ay
            t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy + 1e-12), 0, 1)
            d = np.hypot(px - dx * t, py - dy * t)
            q = (i + t) / n
            w = (w0 + (w1 - w0) * q + belly * np.sin(math.pi * q)) / 2
            out[sl] = np.maximum(out[sl], np.clip((w - d) / self.px + 0.5, 0, 1))
        return out

    def leaf(self, x, y, long, way, fat=0.36):
        """a leaf in one press of the brush, from its stem's end"""
        c, s = math.cos(way), math.sin(way)
        return self.line([(x + long * t * c, y + long * t * s) for t in np.linspace(0, 1, 7)], long * 0.06, long * 0.02, long * fat)

    def dot(self, x, y, r):
        return np.clip((r - np.hypot(self.x - x, self.y - y)) / self.px + 0.5, 0, 1)

    def lay(self, colour, cover):
        self.col = mix(self.col, colour, np.clip(cover, 0, 1))

    def iron(self, cover, s=0):
        """iron painted (鉄絵): nearly black where it's thick, rusty where the brush ran thin, a breath of it soaked out into the glaze"""
        thick = self.n(150, 40 + s, 3)
        run = blur(cover, 5)
        self.lay((0.62, 0.44, 0.28), run * 0.32)
        self.lay(mix((0.37, 0.195, 0.10), (0.165, 0.085, 0.05), smooth(0.2, 0.62, thick)), cover * (0.80 + 0.18 * smooth(0.2, 0.6, thick)))

    def cobalt(self, cover, s=0, wash=0.0):
        """cobalt under the glaze (呉須): deep where the brush rested, watery where it moved"""
        thick = self.n(130, 50 + s, 3)
        deep, thin = np.asarray((0.075, 0.135, 0.36), F32), np.asarray((0.25, 0.37, 0.64), F32)
        self.lay((0.55, 0.66, 0.84), blur(cover, 4) * 0.25)
        self.lay(mix(mix(thin, deep, 0.35 + 0.65 * smooth(0.2, 0.62, thick)), (0.52, 0.63, 0.83), wash), cover * (0.92 - 0.2 * wash))

    def lip(self, colour, wide, most, ragged=0.5):
        """the glaze worn or run thin over its edge: the clay's brown coming through, raggedly"""
        r = self.n(46 / self.k, 80, 3)
        self.lay(colour, smooth(wide * (1 + ragged * (r - 0.5) * 2), 0.0, self.e) * most)

    def rings(self, step, deep):
        """the potter's fingers' lines, a slow spiral from the wheel"""
        r, a = np.hypot(self.x, self.y), np.arctan2(self.y, self.x)
        return deep * np.sin(TAU * (r / step + a / TAU) + 1.6 * (self.n(20 / self.k, 90, 2) - 0.5))


def blur(a, r):
    """a soft edge `r` pixels wide (three boxes)"""
    for axis in (0, 1):
        for _ in range(2):
            c = np.cumsum(np.concatenate([np.zeros_like(np.take(a, [0], axis)), a], axis), axis)
            n = a.shape[axis]
            i = np.arange(n)
            lo, hi = np.maximum(i - r, 0), np.minimum(i + r + 1, n)
            shape = [1, 1]
            shape[axis] = n
            a = ((np.take(c, hi, axis) - np.take(c, lo, axis)) / (hi - lo).reshape(shape)).astype(F32)
    return a


def bend(x0, y0, x1, y1, x2, y2, n=14):
    return [((1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2) for t in np.linspace(0, 1, n)]


# ---- 織部: the long ones
def oribe(f, i):
    r = np.random.default_rng(4100 + i)
    m = 0.001
    cream = mix((0.835, 0.775, 0.625), (0.925, 0.885, 0.775), smooth(0.25, 0.72, f.n(28, 1)))
    f.col = cream.astype(F32)
    f.up = 0.00016 * (f.n(60, 2) - 0.5)
    ck = f.crackle(165, 5)
    f.lay((0.52, 0.40, 0.26), ck * 0.42)
    f.up -= 0.00007 * ck
    # (the iron painting, on the cream from its middle to its right: round its edges, a fish lies along the middle)
    x0, x1, top, low = 0.045, f.a - 0.017, f.b - 0.014, -f.b + 0.014
    ink = np.zeros_like(f.x)
    if i == 0:
        # (格子に丸: a lattice drawn by hand, a ring in every other square)
        step = 0.0205
        xs = [x1 - step * k for k in range(5)]
        for x in xs:
            ink = np.maximum(ink, f.line([(x + r.normal(0, 0.5) * m, top + 2 * m), (x + r.normal(0, 0.9) * m, 0), (x + r.normal(0, 0.5) * m, low - 2 * m)], 1.7 * m, 1.1 * m))
        ys = np.linspace(top, low, 7)
        for y in ys:
            ink = np.maximum(ink, f.line([(xs[-1] - 3 * m, y + r.normal(0, 0.5) * m), (sum(xs[1:3]) / 2, y + r.normal(0, 0.9) * m), (x1 + 3 * m, y + r.normal(0, 0.5) * m)], 1.1 * m, 1.7 * m))
        for a in range(4):
            for b in range(6):
                if (a + b) % 2 == 0:
                    cx, cy, q = xs[a] - step / 2, (ys[b] + ys[b + 1]) / 2, 5.6 * m
                    ink = np.maximum(ink, f.line([(cx + q * math.cos(t), cy + q * math.sin(t)) for t in np.linspace(0.4, 0.2 + TAU, 16)], 2.0 * m, 1.1 * m))
    elif i == 1:
        # (千鳥と波: three lines of water, plovers over them)
        for k, y in enumerate((-0.034, -0.045, -0.056)):
            xs = np.linspace(x0 - 0.03 + 0.016 * k, x1, 34)
            ink = np.maximum(ink, f.line([(x, y + 3.4 * m * math.sin(x * 190 + k * 1.7)) for x in xs], 1.0 * m, 2.0 * m, 0.8 * m))
        for bx, by, q, way in ((0.074, 0.036, 1.0, 1), (0.118, 0.049, 0.82, 1), (0.158, 0.030, 1.1, 1)):
            u = 9.5 * m * q
            ink = np.maximum(ink, f.line([(bx - u * way, by - 0.1 * u), (bx + 0.1 * u, by - 0.42 * u), (bx + 0.95 * u * way, by + 0.05 * u)], 2 * m * q, 3 * m * q, 6.5 * m * q))
            ink = np.maximum(ink, f.dot(bx + 1.05 * u * way, by + 0.32 * u, 2.9 * m * q))
            ink = np.maximum(ink, f.line([(bx + 1.2 * u * way, by + 0.3 * u), (bx + 1.65 * u * way, by + 0.12 * u)], 1.5 * m * q, 0.5 * m))
            ink = np.maximum(ink, f.line([(bx - 0.1 * u, by - 0.2 * u), (bx - 0.75 * u * way, by + 1.05 * u)], 3.6 * m * q, 0.6 * m, 1.6 * m * q))
    elif i == 2:
        # (梅: a branch in from the corner, its flowers in outline)
        br = bend(x1 + 6 * m, low + 2 * m, 0.150, -0.006, 0.078, top - 1 * m, 18)
        ink = np.maximum(f.line(br, 5.6 * m, 1.5 * m), f.line(bend(*br[7], 0.112, -0.012, 0.088, low + 6 * m, 9), 2.8 * m, 0.9 * m))
        for t, ox, oy, q in ((4, 6, 9, 1.05), (9, 10, 10, 1.15), (13, -4, -10, 0.95), (16, 12, 3, 0.85)):
            cx, cy = br[t][0] + ox * m, br[t][1] + oy * m
            for p in range(5):
                a, u = TAU * p / 5 + t, 4.0 * m * q
                ink = np.maximum(ink, f.line([(cx + 1.12 * u * math.cos(a) + u * 0.72 * math.cos(v), cy + 1.12 * u * math.sin(a) + u * 0.72 * math.sin(v)) for v in np.linspace(a - 2.2, a + 2.2, 11)], 1.3 * m, 0.9 * m))
            ink = np.maximum(ink, f.dot(cx, cy, 1.1 * m))
        for k in range(9):
            j = 2 + int(r.integers(14))
            ink = np.maximum(ink, f.dot(br[j][0] + r.normal(0, 7) * m, br[j][1] + r.normal(0, 7) * m, (0.9 + r.random()) * m))
    else:
        # (木賊: horsetails standing in a clump, a joint every so often)
        for k in range(8):
            bx = 0.074 + k * 0.0145 + r.normal(0, 1.5) * m
            h = (0.075 + 0.05 * r.random()) * (1 if k % 2 else 0.82)
            tip = (bx + r.normal(0, 4) * m, low + h)
            ink = np.maximum(ink, f.line([(bx, low - 5 * m), tip], 3.2 * m, 2.4 * m) * (0.62 + 0.38 * f.n(90, 60 + k, 2)))
            for y in np.arange(low + 0.012 + 0.006 * r.random(), low + h, 0.0165):
                q = (y - low) / h
                x = bx + (tip[0] - bx) * q
                ink = np.maximum(ink, f.line([(x - 2.4 * m, y), (x + 2.4 * m, y)], 2.4 * m))
    f.iron(ink)
    # (a line in iron round it, just in from the lip)
    f.iron(np.clip((0.75 * m - np.abs(f.e - (0.0125 + 0.0012 * (f.n(30, 9, 2) - 0.5)))) / f.px + 0.5, 0, 1) * 0.8, 3)
    # (the green, poured over its left end, a third of the way in: a slow edge and two or three runs out of it with fat round ends)
    reach = -f.a + 2 * f.a * (0.305 + (0.0, 0.03, -0.02, 0.045)[i])
    edge = reach + 0.013 * np.sin(f.y * 44 + i * 2.1) + 0.006 * np.sin(f.y * 101 + i) + 0.007 * (f.n(40, 11, 3) - 0.5)
    t = edge - f.x
    runs = {0: ((0.036, 0.030, 9), (-0.030, 0.016, 7)), 1: ((0.006, 0.026, 10), (-0.050, 0.012, 7)), 2: ((-0.038, 0.032, 9), (0.034, 0.013, 8)), 3: ((0.024, 0.020, 9), (-0.034, 0.028, 8))}[i]
    for y, long, w in runs:
        off = (f.y - y - 0.0016 * np.sin(f.x * 80 + y * 90)) / (w * m)
        t = t + long * np.exp(-np.abs(off) ** 2.2 * (1.0 + 1.6 * smooth(0.0, long, f.x - reach)))
    on = smooth(-0.0005, 0.0009, t)
    # (thick where it pooled along its edge and in its low places, thin over the lip and in streaks the way it ran)
    streak = 0.6 * fbm(f.p * np.asarray((1, 3.2, 1), F32), 30, f.seed + 13, 4) + 0.4 * f.n(85, 17, 3)
    pool = np.clip(0.56 + 1.0 * (streak - 0.5) + 0.36 * np.exp(-((t - 0.0024) / 0.0024) ** 2) + 0.75 * (f.n(15, 14, 3) - 0.5), 0, 1)
    thin = smooth(0.0062, 0.0012, f.e)
    green = mix(mix((0.40, 0.50, 0.27), (0.125, 0.285, 0.165), smooth(0.14, 0.5, pool)), (0.035, 0.115, 0.08), smooth(0.52, 0.95, pool))
    # (a milky blue where it's thickest, a rust brown where it's thin on the lip)
    green = mix(green, (0.23, 0.42, 0.40), smooth(0.56, 0.8, f.n(36, 15, 3)) * smooth(0.45, 0.8, pool) * 0.5)
    green = mix(green, (0.47, 0.42, 0.20), thin * 0.75)
    f.lay((0.70, 0.71, 0.50), smooth(-0.0042, 0.0, t) * 0.5 * (1 - on))
    f.lay(green, on)
    f.up += on * (0.00042 * smooth(0, 0.003, t) + 0.0003 * (pool - 0.5))
    f.rough = mix(0.33 + 0.10 * (f.n(50, 16, 2) - 0.5), 0.15, on)
    f.lip((0.45, 0.285, 0.165), 0.0036, 0.88)


# ---- 刷毛目: the wide ones
SWEEPS = [  # (each stroke: where its middle runs at each end and between, how wide, which way, how far along the brush starts running dry)
    [(0.27, 0.02, 0.24, 0.62, 1, 0.66), (0.75, -0.02, 0.77, 0.62, -1, 0.72)],
    [(0.36, -0.13, 0.33, 0.66, 1, 0.76), (0.86, -0.12, 0.83, 0.62, -1, 0.66)],
    [(0.5, 0.04, 0.47, 1.12, 1, 0.6)]]


def hakeme(f, i):
    clay = mix((0.36, 0.265, 0.19), (0.52, 0.405, 0.30), smooth(0.25, 0.75, f.n(24, 1)))
    d1, _, who = cells(f.p * np.asarray((1, 1, 0), F32), 210, f.seed + 2)
    clay = mix(clay, mix((0.22, 0.15, 0.10), (0.66, 0.54, 0.42), who), smooth(0.24, 0.12, d1) * 0.6)
    f.col = clay.astype(F32)
    u, v = (f.x / f.a + 1) / 2, (1 - f.y / f.b) / 2
    thick = np.zeros_like(f.x)
    comb = np.zeros_like(f.x)
    for j, (a, bow, b, wide, way, dry) in enumerate(SWEEPS[i]):
        across = (v - (a + (b - a) * u + bow * 4 * u * (1 - u))) / wide + 0.5
        t = u if way > 0 else 1 - u
        q = np.stack([across * 1.0, t * 0.16, np.full_like(t, j * 3.1 + i)], -1)
        h = 0.42 * noise(q, 30, f.seed + 5) + 0.36 * noise(q, 84, f.seed + 6) + 0.22 * noise(q, 190, f.seed + 7)
        side = np.clip(np.minimum(across, 1 - across) * 9, 0, 1)
        late = np.clip((t - dry) / (1 - dry), 0, 1)
        k = np.where((across > 0) & (across < 1), 0.86 + 2.0 * (h - 0.45) - 0.7 * (1 - side) - 1.15 * late ** 1.6, 0)
        comb = np.where(k > thick, h, comb)
        thick = np.maximum(thick, k)
    k = smooth(0.02, 0.92, thick)
    slip = mix((0.80, 0.755, 0.68), (0.955, 0.935, 0.885), smooth(0.35, 0.95, thick))
    f.lay(slip, k * 0.985)
    ck = f.crackle(120, 9) * k
    f.lay((0.55, 0.44, 0.33), ck * 0.22)
    f.up = 0.00042 * k * (0.6 + 0.8 * comb) - 0.00006 * ck
    if i == 1:
        # (芦: reeds at the back right, bending in over it)
        r = np.random.default_rng(77)
        ink = np.zeros_like(f.x)
        for j in range(7):
            x0 = 0.112 + 0.0115 * j + r.normal(0, 0.002)
            h, lean = 0.062 + 0.04 * r.random(), -0.024 - 0.03 * r.random()
            ink = np.maximum(ink, f.line(bend(x0, 0.020 - 0.004 * j % 3, x0 + lean * 0.1, 0.020 + h * 0.62, x0 + lean, 0.020 + h, 16), 0.0031, 0.0006, 0.0008))
            if j % 2 == 0:
                for q in range(4):
                    ink = np.maximum(ink, f.leaf(x0 + lean * (0.42 + 0.13 * q), 0.020 + h * (0.72 + 0.075 * q), 0.0125, 2.35 + 0.32 * q, 0.2))
        f.iron(ink)
    f.rough = mix(0.62, 0.36, k)
    f.lip((0.40, 0.27, 0.175), 0.0048, 0.92)


# ---- 粉引: the round ones
def kohiki(f, i):
    r = np.random.default_rng(5200 + i)
    k = f.k
    white = mix((0.875, 0.835, 0.765), (0.965, 0.945, 0.90), smooth(0.22, 0.7, f.n(15 / k, 1)))
    f.col = white.astype(F32)
    ring = f.rings(0.0125, 1.0)
    f.col *= (1 + 0.004 * ring)[..., None]
    f.up = 0.00007 * ring + 0.00014 * (f.n(70, 2) - 0.5)
    # (雨漏り: where years of soy and sake have crept in under the glaze: soft patches, a shade darker at their edges)
    blot = f.n(21 / k, 3, 4) + 0.10 * smooth(0.02, 0.10, np.hypot(f.x, f.y))
    f.lay((0.83, 0.755, 0.655), (smooth(0.57, 0.68, blot) * 0.42 + np.exp(-((blot - 0.58) / 0.010) ** 2) * 0.24))
    # (iron in the clay come through as specks, a few pinholes)
    d1, _, who = cells(f.p * np.asarray((1, 1, 0), F32), 58 / k, f.seed + 4)
    f.lay((0.42, 0.27, 0.16), smooth(0.055, 0.02, d1) * (who > 0.72) * 0.85)
    f.lay((0.74, 0.62, 0.48), smooth(0.13, 0.04, d1) * (who > 0.72) * 0.35)
    ck = f.crackle(75 / k, 6)
    f.lay((0.60, 0.48, 0.36), ck * 0.2)
    m = 0.001 * k
    if i == 0:
        # (one quick turn of a brush in iron near its edge, begun wet and run dry, and three drops thrown off it)
        a0 = 2.2
        arc = [((0.099 - 0.004 * t) * math.cos(a0 + 2.5 * t), (0.099 - 0.004 * t) * math.sin(a0 + 2.5 * t)) for t in np.linspace(0, 1, 30)]
        s = f.line(arc, 2.4 * m, 2.2 * m, 8.5 * m)
        a = (np.arctan2(f.y, f.x) - a0) % TAU / 2.5
        hair = noise(np.stack([np.hypot(f.x, f.y) * 900, a * 6, 0 * a], -1), 1.0, 31)
        f.iron(s * smooth(a * 0.95 - 0.12, a * 0.95 + 0.12, hair + 0.22))
        for t, d, q in ((2.62, 0.092, 1.6), (2.72, 0.097, 1.0), (2.80, 0.090, 0.7)):
            f.iron(f.dot(d * math.cos(a0 + t), d * math.sin(a0 + t), q * m), 7)
    elif i == 1:
        # (火間: where the dipping fingers held it the slip never took, the clay bare and warm)
        c = (0.128 * math.cos(-0.75), 0.128 * math.sin(-0.75))
        along = (f.x - c[0]) * math.sin(0.75) + (f.y - c[1]) * math.cos(0.75)
        into = -(f.x - c[0]) * math.cos(0.75) + (f.y - c[1]) * math.sin(0.75)
        d = np.hypot(along * 0.55, into) - 0.021 * (0.55 + 0.95 * f.n(30 / k, 7, 4))
        bare = smooth(0.0012, -0.0012, d)
        f.lay((0.93, 0.80, 0.66), smooth(0.011, 0.0, d) * 0.55 * (1 - bare))
        f.lay(mix((0.47, 0.30, 0.19), (0.63, 0.43, 0.28), f.n(60, 8, 3)), bare * 0.96)
        f.up -= bare * 0.0003
    elif i == 2:
        # (秋草: a few grasses up one side)
        ink = np.zeros_like(f.x)
        for j in range(6):
            x0 = -0.105 + 0.011 * j + r.normal(0, 0.002)
            h, lean = 0.075 + 0.045 * r.random(), 0.012 + 0.04 * r.random()
            y0 = -0.058 - 0.004 * j
            ink = np.maximum(ink, f.line(bend(x0, y0, x0 + lean * 0.1, y0 + h * 0.62, x0 + lean, y0 + h, 14), 3.2 * m, 0.5 * m, 0.8 * m))
            for q in range(5 if j % 2 else 0):
                ink = np.maximum(ink, f.dot(x0 + lean * (0.62 + 0.1 * q) + 2.6 * m, y0 + h * (0.74 + 0.065 * q), 1.4 * m))
        f.iron(ink * smooth(0.012, 0.016, f.e))
    else:
        # (a pour of ash glaze (灰釉), a watery green-blue, over a quarter of its edge)
        a = np.arctan2(f.y, f.x)
        away = np.abs((a - 2.35 + math.pi) % TAU - math.pi)
        d = f.e - 0.034 * smooth(0.86, 0.1, away) ** 0.8 * (0.75 + 0.6 * f.n(26 / k, 9, 3))
        on = smooth(0.0006, -0.0010, d) * smooth(0.88, 0.8, away)
        f.lay(mix((0.60, 0.72, 0.64), (0.36, 0.55, 0.50), smooth(0.3, 0.7, f.n(40 / k, 10, 3) + 0.4 * np.exp(-((d + 0.003) / 0.0028) ** 2))), on * 0.92)
        f.up += on * 0.00035
    f.rough = 0.40 + 0.12 * (f.n(40 / k, 12, 3) - 0.5)
    f.lip((0.50, 0.345, 0.225), 0.0066, 0.9, 0.9)


# ---- 染付・鉄絵: the little ones
def mame(f, i):
    k, m = f.k, 0.001 * f.k
    r, a = np.hypot(f.x, f.y), np.arctan2(f.y, f.x)
    f.col = mix((0.885, 0.90, 0.905), (0.955, 0.962, 0.955), smooth(0.25, 0.7, f.n(14 / k, 1))).astype(F32)
    f.up = f.rings(0.02, 0.00008)
    f.rough = np.full_like(f.x, 0.16)
    ring = lambda at_, w: np.clip((w / 2 - np.abs(r - at_ - 0.0012 * (noise(np.stack([np.cos(a) * 2, np.sin(a) * 2, 0 * a], -1), 1.3, 21 + i) - 0.5))) / f.px + 0.5, 0, 1)        # noqa: E731
    if i == 0:
        # (網目: a fisher's net, its meshes smaller to the middle)
        ink = np.zeros_like(r)
        n, deep, at_ = 18, 0.125, 0.1185
        for j in range(9):
            wave = at_ * (1 - deep * np.abs(np.sin(n / 2 * a + (math.pi / 2 if j % 2 else 0))) ** 0.75)
            ink = np.maximum(ink, np.clip((m * (0.80 - 0.045 * j) - np.abs(r - wave)) / f.px + 0.5, 0, 1))
            at_ *= 1 - deep
        f.cobalt(ink)
        f.cobalt(ring(0.122, 1.6 * m), 2)
    elif i == 1:
        # (蛸唐草: the octopus' vine, eight curls round its edge)
        f.cobalt(np.clip((0.0125 - np.abs(r - 0.101)) / f.px, 0, 1), 5, wash=1.0)
        ink = np.maximum(ring(0.1165, 1.5 * m), ring(0.0855, 1.2 * m))
        n = 10
        vine = lambda t: 0.101 + 0.0068 * math.sin(n / 2 * t)        # noqa: E731
        ink = np.maximum(ink, f.line([(vine(t) * math.cos(t), vine(t) * math.sin(t)) for t in np.linspace(0, TAU, 150)], 1.5 * m))
        for q in range(n):
            t0, way = TAU * (q + 0.5) / n, 1 if q % 2 else -1
            # (a curl out of the vine's hollow, wound in on itself)
            c0 = 0.101 + 0.0058 * way
            pts = []
            for s in np.linspace(0, 1, 26):
                u, w = 0.0088 * (1 - 0.86 * s), way * (-1.5 + s * 10.5)
                pts.append(((c0 + u * math.sin(w)) * math.cos(t0 + u * math.cos(w) / 0.101), (c0 + u * math.sin(w)) * math.sin(t0 + u * math.cos(w) / 0.101)))
            ink = np.maximum(ink, f.line(pts, 1.4 * m, 2.6 * m))
            for s in (-0.17, 0.17):
                c, x = t0 + s, 0.101 - way * 0.0072
                ink = np.maximum(ink, f.leaf(x * math.cos(c), x * math.sin(c), 0.0085, c + (math.pi / 2 if s > 0 else -math.pi / 2), 0.5))
        f.cobalt(ink)
        ink = np.zeros_like(r)
        for p in range(5):
            c = TAU * p / 5 + 0.3
            ink = np.maximum(ink, f.leaf(0.004 * math.cos(c), 0.004 * math.sin(c), 0.020, c, 0.62))
        f.cobalt(ink, 4)
    elif i == 2:
        # (麦藁手: lines from its middle to its edge, two of cobalt to one of rust, as straw)
        ink, rust = np.zeros_like(r), np.zeros_like(r)
        for q in range(36):
            c = TAU * (q + 0.12 * math.sin(q * 7.3)) / 36
            s = f.line([(0.026 * math.cos(c), 0.026 * math.sin(c)), (0.121 * math.cos(c), 0.121 * math.sin(c))], 1.0 * m, 3.4 * m if q % 3 else 5.2 * m)
            if q % 3:
                ink = np.maximum(ink, s)
            else:
                rust = np.maximum(rust, s)
        f.lay((0.66, 0.31, 0.17), rust * (0.72 + 0.28 * f.n(120, 8, 2)))
        f.cobalt(np.maximum(ink, ring(0.024, 1.3 * m)))
    elif i == 3:
        # (千鳥: plovers over three lines of sea)
        ink = np.maximum(ring(0.119, 2.4 * m), ring(0.1125, 0.9 * m))
        for j, y in enumerate((-0.036, -0.052, -0.068)):
            half = math.sqrt(0.104 ** 2 - y * y)
            ink = np.maximum(ink, f.line([(x, y + 3.6 * m * math.sin(x * 105 + j * 1.9)) for x in np.linspace(-half, half, 44)], 1.1 * m, 1.6 * m, 0.8 * m))
        f.cobalt(ink)
        ink = np.zeros_like(r)
        for bx, by, q in ((-0.050, 0.030, 0.95), (0.006, 0.062, 0.8), (0.046, 0.012, 1.1)):
            u = 15 * 0.001 * q
            ink = np.maximum(ink, f.line([(bx - u, by), (bx + 0.1 * u, by - 0.36 * u), (bx + 0.95 * u, by + 0.08 * u)], 3 * 0.001, 4 * 0.001, 9.5 * 0.001 * q))
            ink = np.maximum(ink, f.dot(bx + 1.0 * u, by + 0.36 * u, 0.0044 * q))
            ink = np.maximum(ink, f.line([(bx + 1.2 * u, by + 0.34 * u), (bx + 1.7 * u, by + 0.14 * u)], 0.0024, 0.0008))
            ink = np.maximum(ink, f.line([(bx, by - 0.1 * u), (bx - 0.75 * u, by + 1.05 * u)], 0.0058 * q, 0.001, 0.0024))
        f.cobalt(ink, 4)
    else:
        # (鉄絵: on the round ones' white slip, a ring in iron and three reeds)
        f.col = mix((0.875, 0.835, 0.765), (0.96, 0.935, 0.885), smooth(0.22, 0.7, f.n(12 / k, 11))).astype(F32)
        f.rough[:] = 0.36
        ink = ring(0.110, 2.4 * m)
        for x0, h, lean in ((-0.030, 0.105, 0.030), (-0.010, 0.130, 0.046), (0.012, 0.090, 0.040)):
            ink = np.maximum(ink, f.line(bend(x0, -0.066, x0 + lean * 0.1, -0.066 + h * 0.6, x0 + lean, -0.066 + h, 14), 3.0 * m, 0.7 * m, 0.7 * m))
        for x, y, w, q in ((-0.022, -0.010, 2.3, 0.034), (0.006, 0.004, 0.75, 0.038), (0.026, -0.016, 0.55, 0.030)):
            ink = np.maximum(ink, f.leaf(x, y, q, w, 0.17))
        f.iron(ink)
    f.lip((0.47, 0.30, 0.18), 0.0052, 0.88, 0.3)


PAINT = {"Long": oribe, "Wide": hakeme, "Round": kohiki, "Mame": mame}


def halved(a):
    h, w = a.shape[:2]
    return a.reshape(h // 2, 2, w // 2, 2, -1).mean(axis=(1, 3)).reshape((h // 2, w // 2) + a.shape[2:])


def spread(col, e):
    """what's outside its outline the colour of its edge, so a smaller copy of the picture doesn't bring the next cell's in"""
    h, w = e.shape
    out, on = col.copy(), e > 0
    for _ in range(PAD * 2 + 6):
        near = np.zeros_like(out)
        n = np.zeros((h, w, 1), F32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            q = np.roll(on, (dy, dx), (0, 1))[..., None]
            near += np.roll(out, (dy, dx), (0, 1)) * q
            n += q
        new = (~on) & (n[..., 0] > 0)
        out[new] = (near / np.maximum(n, 1))[new]
        on = on | new
    return out


def clay_of(p, s):
    """the bare clay: a red-brown stoneware, sandy"""
    n = fbm(askew(p), 26, s, 4)
    d1, _, who = cells(p * np.asarray((1, 1, 0), F32), 240, s + 3)
    c = mix((0.44, 0.285, 0.19), (0.615, 0.43, 0.30), smooth(0.25, 0.75, n))
    return mix(c, mix((0.28, 0.17, 0.11), (0.78, 0.66, 0.53), who), smooth(0.26, 0.1, d1) * 0.55)


def painted(name):
    f = Face(name)
    PAINT[f.kind](f, int(name[-1]))
    return f


# (a few at a time: numpy lets go of the interpreter as it works)
FACES = dict(zip(NAMES, ThreadPoolExecutor(6).map(painted, NAMES)))
for name in NAMES:
    f = FACES.pop(name)
    x, y, w, h = CELLS[name]
    f.col = np.clip(f.col, 0, 1).astype(F32)
    small, inside = halved(f.col), halved(f.e)
    COL[y:y + h, x:x + w] = spread(small, inside)
    HIGH[y:y + h, x:x + w] = halved(f.up)
    ROUGH[y:y + h, x:x + w] = halved(f.rough)
    # ---- its outer face: the edge's own colour run down it, ending in a wavering line a little darker, the clay bare under it
    sx, sy, sw, sh = STRIPS[name]
    pts = np.asarray([p for p, _ in points(f.kind)] + [points(f.kind)[0][0]])
    into = np.asarray([q for _, q in points(f.kind)] + [points(f.kind)[0][1]])
    t = np.linspace(0, len(pts) - 1 - 1e-6, sw)
    j = t.astype(int)
    q = (t - j)[:, None]
    at_ = pts[j] * (1 - q) + pts[j + 1] * q + (into[j] * (1 - q) + into[j + 1] * q) * 0.0062
    a, b = half_of(f.kind)
    px = np.clip(((at_[:, 0] / (2 * a)) * (w - 2 * PAD) + w / 2).astype(int), 0, w - 1)
    py = np.clip(((-at_[:, 1] / (2 * b)) * (h - 2 * PAD) + h / 2).astype(int), 0, h - 1)
    glaze = small[py, px]
    p = np.stack([np.cos(t / (len(pts) - 1) * TAU), np.sin(t / (len(pts) - 1) * TAU), np.full(sw, f.seed * 0.1)], -1).astype(F32)
    end = 7.4 + 3.2 * (fbm(p, 9, 5, 3) - 0.5) + 1.8 * (noise(p, 34, 7) - 0.5)
    for row in range(sh):
        # (darker toward what it stands on, the light kept from it there)
        shade = 1 - 0.22 * smooth(6.5, 11.5, row)
        c = mix(glaze, glaze * 0.62, np.exp(-((row - end + 1.0) / 1.0) ** 2) * 0.8)
        q3 = np.stack([np.arange(sw) * 0.0004, np.full(sw, row * 0.0006), np.full(sw, f.seed * 0.01)], -1).astype(F32)
        COL[sy + row, sx:sx + sw] = mix(c, clay_of(q3, 9), smooth(end - 0.5, end + 0.5, row)) * shade
        ROUGH[sy + row, sx:sx + sw] = mix(0.3, 0.88, smooth(end - 0.5, end + 0.5, row))
        HIGH[sy + row, sx:sx + sw] = 0
    print("PAINTED", name)
x, y, w, h = CLAY
COL[y - 8:y + h + 8, x - 8:x + w + 8] = clay_of(np.stack(list(np.meshgrid(np.arange(w + 16) * 0.0005, np.arange(h + 16) * 0.0005)) + [np.full((h + 16, w + 16), 0.3)], -1).astype(F32), 9)
ROUGH[y - 8:y + h + 8, x - 8:x + w + 8] = 0.9
x, y, w, h = INK
COL[y - 24:y + h + 24, x - 24:x + w + 24] = (0.135, 0.09, 0.07)
ROUGH[y - 24:y + h + 24, x - 24:x + w + 24] = 1.0

# ---- the normals at half its size, off the heights (each cell's own metres a pixel)
NORMAL = np.zeros((S // 2, S // 2, 3), F32) + np.asarray((0.5, 0.5, 1.0), F32)
for name in NAMES:
    x, y, w, h = (v // 2 for v in CELLS[name])
    a, b = half_of(name[:name.index("Plate")])
    up = halved(HIGH[y * 2:(y + h) * 2, x * 2:(x + w) * 2])
    gy, gx = np.gradient(up)
    sx, sy = 2 * a / (w - PAD), 2 * b / (h - PAD)
    v = np.stack([-gx / sx, gy / sy, np.ones_like(up)], -1) * np.asarray((1.5, 1.5, 1), F32)
    v /= np.linalg.norm(v, axis=-1, keepdims=True)
    NORMAL[y:y + h, x:x + w] = v * 0.5 + 0.5


def picture(name, a, data=False, quality=90):
    """a picture packed as it goes out"""
    h, w = a.shape[:2]
    raw = bpy.data.images.new(name + "_raw", w, h)
    if data:
        raw.colorspace_settings.name = "Non-Color"
    raw.pixels.foreach_set(np.concatenate([np.clip(a[::-1], 0, 1), np.ones((h, w, 1), F32)], -1).astype(F32).ravel())
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, name + ".webp")
        raw.filepath_raw, raw.file_format = path, "WEBP"
        raw.save(quality=quality)
        bpy.data.images.remove(raw)
        img = bpy.data.images.load(path)
        img.name = name
        if data:
            img.colorspace_settings.name = "Non-Color"
        img.pack()
    return img


rough = halved(halved(ROUGH))
MASK = np.stack([np.ones_like(rough), rough, np.zeros_like(rough)], -1)
mat = bpy.data.materials.new("PlateWare")
mat.use_nodes = True
mat.use_backface_culling = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]


def tex(img):
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = img
    return n


nt.links.new(tex(picture("T_PlateWare", COL)).outputs[0], bsdf.inputs["Base Color"])
nm = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(tex(picture("T_PlateWareN", NORMAL, True)).outputs[0], nm.inputs["Color"])
nt.links.new(nm.outputs[0], bsdf.inputs["Normal"])
sep = nt.nodes.new("ShaderNodeSeparateColor")
nt.links.new(tex(picture("T_PlateWareR", MASK, True)).outputs[0], sep.inputs[0])
nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

# =====================================================================
# The plates
# =====================================================================
INK_WIDE = 0.0018                       # (the bar's metres, whatever size it's drawn)
DRAWN = {"Round": 0.21 / 0.26, "Mame": 0.145 / 0.26}


def by_hand(kind, i, n):
    """how far in its edge is at each point (0..1 of 2 mm) and how much lower its lip (0..1 of 1 mm), going slowly round it"""
    r = np.random.default_rng(crc(f"{kind}{i}"))
    t = np.arange(n) / n * TAU
    w = lambda: 0.5 + 0.5 * (0.55 * np.sin(t + r.random() * TAU) + 0.3 * np.sin(2 * t + r.random() * TAU) + 0.15 * np.sin(3 * t + r.random() * TAU))        # noqa: E731
    return w(), w()


def plate(name):
    kind, i = name[:name.index("Plate")], int(name[-1])
    prof = PROFILE if kind in CORNERED else ROUND_PROFILE
    pts = points(kind)
    n = len(pts)
    a, b = half_of(kind)
    grow = 1 / DRAWN.get(kind, 1.0)
    inn, low = by_hand(kind, i, n)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")

    def ring(d, h, k):
        # (the wavering all in its edge and its lip, none in its floor or its foot; the corners' own round drawn in by the way in from each)
        edge = (0.0, 1.0, 1.0, 0.0)[k]
        out = []
        for j, ((x, y), (dx, dy)) in enumerate(pts):
            q = d + 0.002 * grow * inn[j] * edge
            drop = 0.001 * grow * low[j] * (0.0, 1.0, 0.0, 0.0)[k]
            out.append((x + dx * q, y + dy * q, h - drop))
        return out
    rings = [[bm.verts.new(p) for p in ring(d, h, k)] for k, (d, h) in enumerate(prof)]
    cx, cy, cw, ch = CELLS[name]
    sx, sy, sw, sh = STRIPS[name]
    kx, ky, kw, kh = CLAY

    def top(co):
        return ((cx + cw / 2 + co.x / (2 * a) * (cw - 2 * PAD)) / S, 1 - (cy + ch / 2 - co.y / (2 * b) * (ch - 2 * PAD)) / S)

    def bare(co):
        return ((kx + kw / 2 + co.x / 0.42 * kw) / S, 1 - (ky + kh / 2 - co.y / 0.27 * kh) / S)
    for k, (ra, rb) in enumerate(zip(rings, rings[1:])):
        for j in range(n):
            f = bm.faces.new((ra[j], ra[(j + 1) % n], rb[(j + 1) % n], rb[j]))
            for lp, (u, v) in zip(f.loops, ((j, 0), (j + 1, 0), (j + 1, 1), (j, 1))):
                if k == 1:
                    lp[uv].uv = ((sx + 0.5 + u / n * (sw - 1)) / S, 1 - (sy + 0.6 + v * (sh - 1.4)) / S)
                else:
                    lp[uv].uv = top(lp.vert.co)
    # (the floor and the recess, each a ladder of quads straight across its length)
    for r_, how in ((rings[0], top), (rings[-1], bare)):
        for j in range(n // 2 - 1):
            f = bm.faces.new((r_[j], r_[j + 1], r_[n - 2 - j], r_[n - 1 - j]))
            for lp in f.loops:
                lp[uv].uv = how(lp.vert.co)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.smooth = abs(f.normal.z) < 0.98
    tris = sum(len(f.verts) - 2 for f in bm.faces)
    # ---- the ink's shell: out from the lip and from its outer face's foot, then in to the foot ring, inside out
    w = INK_WIDE * grow
    ix, iy, iw, ih = INK
    spot = ((ix + iw / 2) / S, 1 - (iy + ih / 2) / S)
    shell = []
    for k, (out, up) in ((1, (0.85, 0.6)), (2, (0.85, -0.55)), (3, (0.0, 0.0))):
        d, h = [*prof, (FOOT if kind in CORNERED else ROUND_FOOT, 0.0)][k]
        shell.append([bm.verts.new((x - dx * w * out, y - dy * w * out, max(z + w * up, -0.0004 if k == 3 else -1))) for (x, y, z), (_, (dx, dy)) in zip(ring(d, h, k), pts)])
    made = []
    for ra, rb in zip(shell, shell[1:]):
        for j in range(n):
            made.append(bm.faces.new((ra[j], rb[j], rb[(j + 1) % n], ra[(j + 1) % n])))
    bmesh.ops.recalc_face_normals(bm, faces=made)
    bm.normal_update()
    # (inside out: facing in, toward the plate)
    f = made[1]
    c = f.calc_center_median()
    if f.normal.x * c.x + f.normal.y * c.y > 0:
        bmesh.ops.reverse_faces(bm, faces=made)
    for f in made:
        f.smooth = True
        for lp in f.loops:
            lp[uv].uv = spot
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    print("PLATE", name, "TRIS", tris, "+", len(made) * 2, "ink")
    return o


plates = [plate(n) for n in NAMES]
root = bpy.data.objects.new("PlateWareRoot", None)
bpy.context.collection.objects.link(root)
for o in plates:
    o.parent = root
export_dish(root, [*plates, root], os.path.join(PROJECT, "public", "models", "plateWare.glb"), os.path.join(PROJECT, "blender", "tableware.blend"), None, ladder=False)
print("TABLEWARE_DONE", os.path.getsize(os.path.join(PROJECT, "public", "models", "plateWare.glb")))
