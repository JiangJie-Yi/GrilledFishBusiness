"""The grill's vegetables and mushrooms (items 1824, 1831; food.py's list, foodkit.py's surfaces)."""
import math

import numpy as np

from foodkit import (F32, SIDE, TAU, Food, Lathe, Part, across, cells, crc, curve, cushion, fbm, finish, loft, mix, noise, ramp, round_rod, slab, smooth, squircle, turned, xyz)
from foodmeat import Leek


# =====================================================================
# Shiitake: three fat caps, two their backs out with a star cut in them, one its gills
# =====================================================================

class Shiitake:
    def __init__(self, name, r, high, seed, at, face, turn, star):
        self.name, self.r, self.high, self.seed, self.at, self.face, self.turn, self.star = name, r, high, seed, at, face, turn, star

    # (its profile, from the middle of its stem's cut end (0) down the stub, out over the gills, round the rim and up over the dome to the crown
    # (1): how far out and how high)
    PROFILE_R = staticmethod(curve((0, 0), (0.08, 0.2), (0.11, 0.245), (0.2, 0.25), (0.26, 0.36), (0.36, 0.72), (0.43, 0.92), (0.5, 0.995), (0.55, 1.0), (0.63, 0.96),
                                   (0.74, 0.82), (0.86, 0.55), (1, 0)))
    PROFILE_Y = staticmethod(curve((0, -0.5), (0.08, -0.495), (0.11, -0.46), (0.2, -0.16), (0.26, -0.12), (0.36, -0.18), (0.43, -0.25), (0.5, -0.17), (0.55, -0.03),
                                   (0.63, 0.2), (0.74, 0.46), (0.86, 0.66), (1, 0.75)))

    def body(self, u, w):
        a = u * TAU
        c, s = np.cos(a), np.sin(a)
        wob = 1 + (0.09 * (noise(np.stack([c, 0 * c + 0.3, s], -1), 1.4, self.seed) - 0.5) * 2 + 0.03 * np.cos(2 * a + self.seed)) * smooth(0.2, 0.5, w)
        r = self.PROFILE_R(w) * self.r * wob
        y = self.PROFILE_Y(w) * self.high + 0.09 * self.high * (noise(np.stack([c, 0 * c, s], -1), 1.1, self.seed + 4) - 0.5) * 2 * self.PROFILE_R(w)
        return xyz(r * c, y, -r * s)

    def cap_at(self, p):
        rad = np.hypot(p[..., 0], p[..., 2]) / self.r
        return rad, np.arctan2(p[..., 2], p[..., 0])

    def cuts(self, p):
        """the star (飾り切り): three cuts across the crown, how deep in one of them (0..1) and how far along"""
        best = np.zeros(p.shape[:-1], F32)
        for k in range(3):
            a = math.radians(self.star + 60 * k)
            al = p[..., 0] * math.cos(a) + p[..., 2] * math.sin(a)
            ac = -p[..., 0] * math.sin(a) + p[..., 2] * math.cos(a)
            half = 0.0145 * np.clip(1 - (np.abs(al) / (self.r * 0.7)) ** 2, 0, 1)
            best = np.maximum(best, np.where(half > 1.2e-3, np.clip(1 - np.abs(ac) / np.maximum(half, 1e-4), 0, 1), 0))
        return best

    def cracks(self, q, rad):
        """the skin split here and there over its paler flesh: how far in a crack each point is, how proud on its plate, its plate's number.
        In a few patches only, the rest smooth (cracked all over it read as a tortoise's back)"""
        p = q.p + 0.022 * np.stack([noise(q.p, 21, self.seed + k) - 0.5 for k in (31, 32, 33)], -1)
        d1, d2, who = cells(p, (40, 40, 40), self.seed + 5)
        open_ = smooth(0.54, 0.74, fbm(q.p, 11, self.seed + 37, 2)) * smooth(1.0, 0.75, rad)
        width = 0.03 + 0.15 * open_
        return smooth(width, width * 0.3, d2 - d1) * open_, smooth(0.0, 0.5, d2 - d1) * open_, who

    def relief(self, q):
        rad, ang = self.cap_at(q.p)
        top = smooth(-0.25, 0.0, q.n[..., 1]) * (1 - self.stub(q)[0])
        h = 0.006 * (fbm(q.p, 12, self.seed + 1, 3) - 0.5)
        crack, plate, _ = self.cracks(q, rad)
        h += top * (0.0016 * plate - 0.0028 * crack)
        if self.star is not None:
            h -= top * 0.0125 * smooth(0.0, 0.75, self.cuts(q.p))
        gill = np.cos(ang * 46 + 1.4 * np.sin(rad * 9 + self.seed))
        stub, t = self.stub(q)
        under = (1 - top) * smooth(0.93, 0.85, rad) * (1 - stub)
        h += under * 0.0024 * gill
        h += stub * (0.0014 * np.cos(ang * 13 + 5 * noise(q.p, 20, self.seed + 2)) * (1 - smooth(0.8, 1.0, t)) + 0.0025 * (fbm(q.p, 30, self.seed + 4, 2) - 0.5))
        return h

    def paint(self, q):
        rad, ang = self.cap_at(q.p)
        top = smooth(-0.25, 0.0, q.n[..., 1]) * (1 - self.stub(q)[0])
        n = fbm(q.p, 16, self.seed + 7, 4)
        # (darkest at its crown, running out in fine threads to a pale rim)
        thread = fbm(np.stack([ang * 5.2, rad * 1.1, 0 * rad], -1), (3.0, 2.2, 1), self.seed + 41, 3)
        cap = ramp(n * 0.55 + rad * 0.34 + 0.3 * (thread - 0.5), (0.2, (0.27, 0.155, 0.09)), (0.42, (0.42, 0.265, 0.16)), (0.66, (0.6, 0.42, 0.27)))
        cap = mix(cap, (0.84, 0.7, 0.51), smooth(0.8, 1.02, rad) * 0.75)
        crack, plate, who = self.cracks(q, rad)
        cap = cap * (1 + 0.16 * plate * (who - 0.4))[..., None]
        cap = mix(cap, (0.96, 0.88, 0.72), crack * 0.85)
        # (soft darker spots pressed in it)
        cap = mix(cap, cap * 0.78, smooth(0.56, 0.72, fbm(q.p, 19, self.seed + 43, 2)) * 0.6)
        # (a down on it, catching the light at its edge)
        cap = mix(cap, cap * 1.18, noise(q.p, 170, self.seed + 9) * 0.5)
        burn = mix(0.2 + 0.7 * (n - 0.5) + 0.22 * smooth(0.6, 1, rad) + 0.12 * plate, 0.07, crack * 0.8)
        rough = np.full(rad.shape, 0.66, F32) - 0.26 * smooth(0.5, 0.72, fbm(q.p, 8, self.seed + 3, 2))
        if self.star is not None:
            c = self.cuts(q.p)
            flesh = mix((1.0, 0.965, 0.86), (0.93, 0.83, 0.64), smooth(0.5, 0.0, c))
            on = smooth(0.02, 0.1, c) * top
            cap = mix(cap, flesh, on)
            burn = mix(burn, 0.02 + 0.2 * smooth(0.35, 0.04, c), on)
            rough = mix(rough, 0.4, on)
        gill = 0.5 + 0.5 * np.cos(ang * 46 + 1.4 * np.sin(rad * 9 + self.seed))
        under = mix((0.8, 0.66, 0.47), (1.0, 0.95, 0.83), smooth(0.1, 0.75, gill))
        under = mix(under, (0.9, 0.76, 0.56), smooth(0.7, 1.0, rad) * 0.5)
        rim = smooth(0.86, 0.95, rad)
        under = mix(under, (0.9, 0.78, 0.6), rim)
        # (the stem's stub: pale and stringy, its cut end a little browned)
        stub, t = self.stub(q)
        f = 0.5 + 0.5 * np.cos(ang * 13 + 5 * noise(q.p, 20, self.seed + 2))
        st = mix((0.88, 0.76, 0.58), (1.0, 0.95, 0.83), f)
        st = mix(st, (0.96, 0.87, 0.7), smooth(0.85, 1.0, t))
        under = mix(under, st, stub)
        col = mix(under, cap, top)
        burn = mix(0.045 + 0.32 * smooth(0.52, 0.8, n) + 0.34 * smooth(0.72, 1.0, rad) + 0.1 * stub * smooth(0.8, 1.0, t), burn, top)
        rough = mix(0.5, rough, top)
        white = 0.0 if self.star is None else smooth(0.02, 0.1, self.cuts(q.p)) * top
        return finish(q, col, warm=(0.46, 0.3, 0.2), hollow=0.55 - 0.42 * white), np.clip(rough, 0.2, 0.95), np.clip(burn, 0, 1), np.clip(q.cav * (1 - white), 0, 1)

    def stub(self, q):
        """how much of it's the stem's stub (1), not the gills round it (0); and how far down it"""
        rad = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r
        return smooth(0.37, 0.29, rad) * (q.p[..., 1] < 0.05 * self.high), np.clip((-0.14 - q.p[..., 1] / self.high) / 0.34, 0, 1)

    def parts(self):
        w = turned([("y", self.turn), ("x", 0 if self.face > 0 else 180)], 0, (self.at, 0.012 * self.face, 0))
        return [Part(loft(self.body, [8, 8, 16, 16, 16, 16], [0.09, 0.225, 0.37, 0.52, 0.65, 0.84]), self.paint, self.relief, where=w, seed=self.seed, name=self.name,
                     raw=(0.94, 0.94, 0.98))]


def shiitake():
    out, x = [], -0.296
    for k, (r, face, star) in enumerate(((0.096, 1, 12), (0.099, -1, 40), (0.094, 1, 75))):
        x += r
        out += Shiitake("cap%d" % k, r, 0.105, 301 + 41 * k, x, face, 25 * k, star).parts()
        x += r + 0.004
    return Food("GrilledShiitake", out)


def scorch(q, seed, most=0.85, at=0.56, f=10.0, face=0.35):
    """where a green thing's caught by the fire: blisters and patches gone brown, most on the sides turned to it, the rest as fresh as it was"""
    n = fbm(q.p, f, seed, 4)
    d, _, who = cells(q.p, 40, seed + 1)
    k = smooth(at, at + 0.14, n + 0.1 * face * (np.abs(q.n[..., 1]) - 0.5))
    k = np.maximum(k, 0.8 * smooth(0.42, 0.2, d) * (who > 0.55) * smooth(at - 0.12, at + 0.02, n))
    return most * k, n


def row(name, n, pitch, make):
    """`n` of a thing side by side across the stick: make(i, x along the stick, its own random numbers) each"""
    r = np.random.RandomState(crc(name))
    return Food(name, [make(i, (i - (n - 1) / 2) * pitch, r) for i in range(n)])


# =====================================================================
# Pods: okra, green peppers (shishito), asparagus, little carrots, burdock: whole ones run through side by side
# =====================================================================

class Pod:
    """a long thing lying across the stick: its shape along it (0 its stalk's end .. 1 its tip), a bow in it; `look(self, q, t, a)` its
    colour, roughness, what browns and its skin's height, `a` the angle round it. `marks`: how far along it its shape turns, a row of its
    quads there. `cut`: cut through on the slant, its tip gone: (how far along, how steep), its open face out of the fire"""

    def __init__(self, name, seed, where, long, thick, shape, look, bow=0.0, blunt=(2.4, 2.0), flat=1.0, wrinkle=0.0, n=8, raw=(1, 1, 1), pts=None,
                 side=SIDE, turn=0.72, slant=0.0, marks=(), cut=None):
        self.name, self.seed, self.where, self.L, self.r, self.look, self.bow, self.raw = name, seed, where, long, thick / 2, look, bow, raw
        # (its ends cut on the slant: how far up its length each step across it goes)
        self.slant, self.cut = slant, cut
        self.flat, self.wrinkle, self.shape = flat, wrinkle, shape
        rims = pts is not None
        pts = pts or round_rod(long, thick, shape, blunt)
        on = lambda t: min(pts, key=lambda p: abs(p[1] - (t - 0.5) * long))         # noqa: E731
        marks = [on(t) for t in marks]
        if cut:
            end = on(cut[0])
            pts = pts[:pts.index(end)] + [end, (end[0] - 0.003, end[1] + 0.0012), (0.0, end[1] + 0.0012)]
            rims = [on(0.012), *marks, end]
        self.lathe = Lathe(pts, out=self.girth if wrinkle else None, bend=self.bend, n=n, side=side, rims=rims, slim=0 if rims else turn, marks=marks)

    def girth(self, u, y):
        a, t = u * TAU, y / self.L + 0.5
        return 1 + self.wrinkle * (np.sin(2 * a + 9 * t + self.seed) * 0.6 + np.sin(3 * a - 14 * t + 2 * self.seed) * 0.5) * smooth(0.1, 0.25, t)

    def lean(self, y):
        """how much of the cut's slant there's in it, so far up it: all of it at the cut, none a pod's width from it"""
        return 0 if self.cut is None else self.cut[1] * smooth(self.cut[0] - 0.42, self.cut[0], y / self.L + 0.5)

    def bend(self, p):
        t = 2 * p[..., 1] / self.L
        return xyz(p[..., 0] + self.bow * (1 - t * t) - self.bow * 0.5, p[..., 1] + self.slant * p[..., 0] - self.lean(p[..., 1]) * p[..., 2], p[..., 2] * self.flat)

    def own(self, q):
        y = at = q.p[..., 1] - self.slant * q.p[..., 0]
        for _ in range(6 if self.cut else 0):
            y = at + self.lean(y) * q.p[..., 2] / self.flat
        t = np.clip(y / self.L + 0.5, 0, 1)
        x = q.p[..., 0] - self.bow * (1 - (2 * t - 1) ** 2) + self.bow * 0.5
        return t, np.arctan2(q.p[..., 2] / self.flat, x)

    def relief(self, q):
        return self.look(self, q, *self.own(q))[3]

    def paint(self, q):
        col, rough, burn, _ = self.look(self, q, *self.own(q))
        return finish(q, col, warm=(0.55, 0.42, 0.26), hollow=0.45), np.clip(rough, 0.13, 0.9), np.clip(burn, 0, 1), np.clip(q.cav, 0, 1)

    def part(self):
        return Part(self.lathe.patches(), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=self.raw)


def _okra(s, q, t, a):
    n = fbm(q.p, 16, s.seed + 1, 3)
    # (five flat sides, a ridge between each two: 0 on a ridge, 0.5 halfway across a side)
    m = (2.5 * a + 0.9 * t) / math.pi
    off = np.abs(m - np.round(m))
    ridge = np.exp(-(off / 0.055) ** 2)
    pod = smooth(0.15, 0.19, t)
    body = mix(mix((0.17, 0.36, 0.09), (0.31, 0.53, 0.15), smooth(0.3, 0.7, n)), (0.38, 0.6, 0.2), smooth(0.2, 0.5, off) * 0.35)
    body = mix(body, (0.55, 0.73, 0.32), ridge * 0.85)
    # (its stalk cut short, the cap it swells out of, paler, and the line where the cap ends)
    col = mix(mix((0.5, 0.64, 0.27), (0.68, 0.77, 0.42), smooth(0.35, 0.65, n)), body, pod)
    lip = np.exp(-((t - 0.158) / 0.011) ** 2)
    line = np.exp(-((t - 0.183) / 0.009) ** 2)
    col = mix(mix(col, (0.84, 0.88, 0.6), lip * 0.8), (0.14, 0.29, 0.07), line * 0.75)
    end = smooth(0.02, 0.006, t)
    col = mix(col, (0.62, 0.5, 0.3), end * 0.85)
    # (green to the last: browned only where the fire's caught it, its ridges first)
    burn, _ = scorch(q, s.seed + 21, at=0.585)
    burn = np.maximum(burn, 0.55 * ridge * pod * smooth(0.5, 0.62, fbm(q.p, 12, s.seed + 23, 3)))
    # (a five-sided bar's own skin, inside the round one it's laid on)
    side = np.cos(math.pi / 5) / np.cos((0.5 - off) * TAU / 5) - 1
    h = s.r * s.shape(t).astype(F32) * 0.9 * side * pod * smooth(1.0, 0.9, t) + 0.0012 * ridge * pod + 0.0032 * lip - 0.0024 * line + (n - 0.5) * 0.002
    rough = 0.44 - 0.1 * ridge
    if s.cut:
        # (the cut: a rind, pale flesh, five chambers toward the ridges, a seed in each, the star between them)
        k = smooth(0.55, 0.8, (q.n[..., 1] + s.cut[1] * q.n[..., 2]) / math.hypot(1, s.cut[1]))
        x, z = q.p[..., 0] - s.bow * 0.5 + s.bow * (2 * s.cut[0] - 1) ** 2, q.p[..., 2]
        rad = np.hypot(x, z) / (s.r * float(s.shape(s.cut[0]))) / (1 + 0.9 * side)
        turn = off * TAU / 5
        # (a chamber: broad at its foot in the rind, drawn in to the middle)
        along, over = rad * np.cos(turn), rad * np.sin(turn)
        room = smooth(1.0, 0.78, over / (0.03 + 0.4 * smooth(0.14, 0.7, along))) * smooth(0.15, 0.22, along) * smooth(0.84, 0.77, rad)
        seed_ = smooth(1.0, 0.7, np.hypot(over / 0.15, (along - 0.56) / 0.13))
        star = mix((0.84, 0.92, 0.62), (0.96, 0.98, 0.84), smooth(0.7, 0.3, rad))
        star = mix(star, (0.3, 0.52, 0.15), smooth(0.86, 0.97, rad))
        star = mix(star, mix((0.2, 0.36, 0.1), (0.42, 0.56, 0.2), smooth(0.5, 0.8, rad)), room * 0.92)
        star = mix(star, (0.98, 0.95, 0.8), seed_)
        col, rough = mix(col, star, k), mix(rough, 0.26, k)
        burn = mix(burn, 0.015 + 0.3 * smooth(0.86, 1.0, rad) * smooth(0.45, 0.65, n), k)
        h = mix(h, -0.0042 * room * (1 - seed_) + 0.0012 * seed_, k)
    return col, rough, 0.016 + burn, h


def okra():
    """okra (秋葵): seven pods, green, five-sided, their stalks cut short; the last one on the stick (the last laid on its plate, on top of the
    others) cut through on the slant, its star showing"""
    shape = curve((0, 0.27), (0.1, 0.3), (0.125, 0.5), (0.155, 0.84), (0.19, 0.9), (0.3, 1.0), (0.47, 0.96), (0.67, 0.77), (0.85, 0.49), (1, 0.24))

    def make(i, x, r):
        skew, tilt, side, long, thick, bow = 7 * (r.rand() - 0.5), 60 * r.rand(), 0.01 * (r.rand() - 0.5), 0.285 + 0.02 * r.rand(), 0.084 + 0.006 * r.rand(), 0.014 * (r.rand() - 0.3)
        cut = (0.62, 1.0) if i == 6 else None
        return Pod("pod%d" % i, 3101 + 31 * i, across(x, i % 2 == 1, skew, 0 if cut else tilt, 0, side + (0.034 if cut else 0)), long, thick, shape, _okra, bow=bow,
                   blunt=(5, 2.2), raw=(0.92, 1.05, 0.8), side=0.039, turn=0.5, marks=(0.16,), cut=cut).part()
    return row("Okra", 7, 0.083, make)


def _shishito(s, q, t, a):
    n = fbm(q.p, 13, s.seed + 1, 3)
    d1, _, who = cells(q.p, 36, s.seed + 3)
    col = ramp(n, (0.25, (0.2, 0.42, 0.1)), (0.5, (0.33, 0.56, 0.14)), (0.8, (0.52, 0.7, 0.24)))
    # (its skin blistered up pale where the heat's got under it)
    blister = smooth(0.2 + 0.4 * who, 0.1, d1) * (who > 0.42) * smooth(0.46, 0.6, fbm(q.p, 9, s.seed + 5, 2))
    col = mix(col, (0.7, 0.76, 0.4), blister * 0.4)
    stem = smooth(0.185, 0.165, t)
    cap = np.exp(-((t - 0.185) / 0.02) ** 2)
    col = mix(col, mix((0.45, 0.6, 0.22), (0.62, 0.72, 0.34), smooth(0.4, 0.6, n)), np.clip(stem + cap, 0, 1))
    burn, _ = scorch(q, s.seed + 21, at=0.55)
    groove = np.cos(3 * a + 5 * t + s.seed)
    h = 0.0036 * (fbm(q.p, (22, 13, 22), s.seed + 6, 3) - 0.5) * (1 - stem) + 0.0024 * blister + 0.003 * groove * smooth(0.2, 0.34, t) * smooth(1.0, 0.7, t) + 0.003 * cap
    return col, 0.2 + 0.2 * stem + 0.2 * (n - 0.5), 0.04 + burn * (1 - 0.6 * stem), h


def shishito():
    """shishito (獅子唐): seven of them, wrinkled, shining, their skins blistered, their stalks on"""
    shape = curve((0, 0.24), (0.15, 0.21), (0.18, 0.5), (0.22, 0.86), (0.34, 1.0), (0.56, 0.97), (0.78, 0.8), (0.93, 0.56), (1, 0.42))
    return row("Shishito", 7, 0.087, lambda i, x, r: Pod("pepper%d" % i, 3301 + 37 * i, across(x, i % 2 == 0, 9 * (r.rand() - 0.5), 70 * r.rand(), 0, 0.012 * (r.rand() - 0.5)),
                                                         0.3 + 0.02 * r.rand(), 0.084 + 0.007 * r.rand(), shape, _shishito, bow=0.03 * (r.rand() - 0.35), wrinkle=0.07, blunt=(5, 2.2),
                                                         raw=(0.9, 1.04, 0.8), side=0.037).part())


def _asparagus(s, q, t, a):
    n = fbm(q.p, (30, 9, 30), s.seed + 1, 3)
    col = mix((0.36, 0.55, 0.17), (0.6, 0.74, 0.32), smooth(0.3, 0.75, n))
    col = mix(col, (0.86, 0.86, 0.6), smooth(0.2, 0.0, t) * 0.8)

    # its scales: a few up its stalk, packed close about its tip
    def scale(turn, t0, wide, high):
        d = np.abs((a - turn + math.pi) % TAU - math.pi)
        v = (t - t0) / high
        return smooth(1.0, 0.86, d / (wide * np.sqrt(np.clip(1 - np.clip(v, 0, 1), 0, 1)) + 1e-3)) * (v > 0) * (v < 1), v
    lift, dark = np.zeros(t.shape, F32), np.zeros(t.shape, F32)
    rr = np.random.RandomState(s.seed)
    tip = smooth(0.74, 0.84, t)
    plan = [(0.22 + 0.13 * k, 2.4 * k + rr.rand(), 0.62, 0.085) for k in range(4)] + [(0.75 + 0.021 * k, 2.4 * k, 0.8, 0.085) for k in range(11)]
    for t0, turn, wide, high in plan:
        on, v = scale(turn % TAU, t0, wide, high)
        lift = np.where(on > 0.5, 0.25 + 0.75 * np.clip(v, 0, 1), lift)
        dark = np.where(on > 0.5, np.clip(v, 0, 1), dark)
    col = mix(col, mix((0.45, 0.6, 0.25), (0.4, 0.34, 0.33), dark), np.clip(lift * 2.4, 0, 1) * 0.85)
    col = mix(col, (0.42, 0.42, 0.24), tip * 0.3)
    burn, _ = scorch(q, s.seed + 21, at=0.59, f=9.0)
    end = smooth(0.985, 1.0, np.abs(2 * t - 1)) * (t < 0.5)
    col = mix(col, (0.9, 0.88, 0.66), end)
    h = 0.0028 * lift + (n - 0.5) * 0.0018
    return col, 0.33 + 0.12 * (n - 0.5), 0.04 + burn + 0.18 * tip, h


def asparagus():
    """asparagus (蘆筍): eight stout spears, a raft of them"""
    shape = curve((0, 0.98), (0.2, 1.0), (0.6, 0.86), (0.72, 0.84), (0.81, 0.96), (0.9, 0.84), (0.97, 0.56), (1, 0.42))
    return row("Asparagus", 8, 0.06, lambda i, x, r: Pod("spear%d" % i, 3501 + 41 * i, across(x, False, 4 * (r.rand() - 0.5), 360 * r.rand(), 0, 0.024 * (r.rand() - 0.5)),
                                                         0.315 + 0.02 * r.rand(), 0.058 + 0.004 * r.rand(), shape, _asparagus, bow=0.008 * (r.rand() - 0.5), blunt=(9, 2.2), raw=(0.92, 1.05, 0.82), side=0.036).part())


def _carrot(s, q, t, a):
    n = fbm(q.p, (12, 26, 12), s.seed + 1, 3)
    col = ramp(n, (0.25, (0.93, 0.42, 0.1)), (0.55, (0.98, 0.54, 0.15)), (0.8, (1.0, 0.68, 0.28)))
    # (the fine creases round it)
    ring = noise(np.stack([np.cos(a) * 1.1, np.sin(a) * 1.1, t * 30 + 0.4 * np.cos(a)], -1), 1.0, s.seed + 2)
    line = smooth(0.7, 0.86, ring) * smooth(0.12, 0.2, t)
    col = mix(col, (0.75, 0.3, 0.08), line * 0.55)
    top = smooth(0.105, 0.09, t)
    col = mix(col, mix((0.42, 0.55, 0.17), (0.66, 0.74, 0.32), smooth(0.35, 0.65, noise(q.p, (60, 20, 60), s.seed + 3))), top)
    burn, _ = scorch(q, s.seed + 21, most=0.75, at=0.57, f=9.0)
    h = -0.0026 * line + (n - 0.5) * 0.003 + 0.0016 * top * np.cos(6 * a)
    return col, 0.3 + 0.2 * (n - 0.5), 0.2 + 0.25 * (n - 0.5) + burn * (1 - 0.5 * top), h


def carrot():
    """little carrots (紅蘿蔔), whole, their tops cut short"""
    shape = curve((0, 0.34), (0.085, 0.36), (0.1, 0.66), (0.13, 0.92), (0.2, 1.0), (0.42, 0.9), (0.7, 0.66), (0.9, 0.42), (1, 0.26))
    return row("Carrot", 6, 0.093, lambda i, x, r: Pod("carrot%d" % i, 3701 + 43 * i, across(x, i % 2 == 1, 6 * (r.rand() - 0.5), 360 * r.rand(), 0, 0.012 * (r.rand() - 0.5)),
                                                       0.292 + 0.026 * r.rand(), 0.1 + 0.008 * r.rand(), shape, _carrot, bow=0.012 * (r.rand() - 0.5), blunt=(5, 1.9), raw=(1.04, 0.92, 0.8), side=0.036).part())


def _gobo(s, q, t, a):
    end = smooth(0.5, 0.8, np.abs(q.n[..., 1] - s.slant * q.n[..., 0]) / math.hypot(1, s.slant))
    n = fbm(q.p, (18, 9, 18), s.seed + 1, 3)
    # (its skin scrubbed thin, pale where it's off: threads down its length, fine rings round it, broken, a rootlet's scar here and there)
    thread = fbm(np.stack([np.cos(a) * 4.4, np.sin(a) * 4.4, t * 1.6], -1), 1.6, s.seed + 5, 3)
    skin = ramp(0.55 * n + 0.45 * thread, (0.3, (0.4, 0.27, 0.165)), (0.5, (0.6, 0.44, 0.28)), (0.7, (0.83, 0.68, 0.48)))
    ring = noise(np.stack([np.cos(a) * 1.3, np.sin(a) * 1.3, t * 27], -1), 1.0, s.seed + 2)
    line = smooth(0.66, 0.82, ring) * smooth(0.35, 0.6, fbm(np.stack([np.cos(a) * 1.5, np.sin(a) * 1.5, t * 6], -1), 1.0, s.seed + 3, 2))
    skin = mix(skin, (0.27, 0.17, 0.11), line * 0.45)
    # (a rootlet's scar: a short dark dash across it, its lip pale)
    scar, _, sw = cells(np.stack([np.cos(a) * 1.5, np.sin(a) * 1.5, t * 9], -1), 1.0, s.seed + 6)
    lip = smooth(0.34, 0.2, scar) * (sw > 0.86)
    scar = smooth(0.2, 0.1, scar) * (sw > 0.86)
    skin = mix(mix(skin, (0.8, 0.66, 0.47), lip * 0.5), (0.2, 0.12, 0.08), scar * 0.8)
    # (cut across: pale, its rays and its ring, dark just under the skin)
    rad = np.hypot(q.p[..., 0], q.p[..., 2]) / s.r
    ray = smooth(0.45, 0.95, np.cos(a * 17 + 2 * noise(q.p, 30, s.seed + 7))) * smooth(0.12, 0.4, rad)
    cut = mix((1.0, 0.95, 0.8), (0.86, 0.72, 0.5), np.clip(ray * 0.5 + smooth(0.55, 0.62, rad) * smooth(0.74, 0.67, rad), 0, 1))
    col = mix(skin, mix(cut, (0.55, 0.38, 0.24), smooth(0.86, 0.96, rad)), end)
    # (sesame scattered over them)
    d, _, who = cells(q.p, 38, s.seed + 9)
    seed_ = smooth(0.27, 0.19, d) * (who > 0.56) * (1 - end)
    col = mix(col, (0.99, 0.92, 0.74), seed_)
    b = fbm(q.p, 13, s.seed + 21, 3)
    h = (1 - end) * (0.0026 * (thread - 0.5) - 0.0016 * line + 0.0016 * lip - 0.0026 * scar) + (n - 0.5) * 0.003 + 0.0036 * seed_ + end * 0.0012 * ray
    burn = mix(0.12 + 0.75 * (b - 0.5) + 0.1 * thread, 0.1 + 0.6 * (b - 0.5), end)
    return col, mix(0.3 + 0.3 * (n - 0.4), 0.34, end), burn * (1 - 0.85 * seed_), h


def gobo():
    """burdock (牛蒡): seven stout lengths cut on the slant, glazed, sesame on them"""
    def make(i, x, r):
        long, thick = 0.19 + 0.02 * r.rand(), 0.072 + 0.006 * r.rand()
        where = across(x, i % 2 == 1, 7 * (r.rand() - 0.5), 360 * r.rand(), 0, 0.016 * (r.rand() - 0.5))
        return Pod("root%d" % i, 3901 + 47 * i, where, long, thick, None, _gobo, bow=0.008 * (r.rand() - 0.5), pts=slab(thick / 2, long, 0.009, 0.001, thick / 2 * 0.92),
                   slant=0.62, raw=(0.98, 0.95, 0.95)).part()
    return row("Gobo", 7, 0.074, make)


def negi():
    """leek (大蔥): six stout lengths of it, white to green, across the stick"""
    greens = (0.0, 0.3, 0.9, 0.0, 0.8, 0.2)
    return row("Negi", 6, 0.104, lambda i, x, r: Leek("leek%d" % i, 0.186 + 0.014 * r.rand(), 0.1 + 0.004 * r.rand(), 4101 + 29 * i, x, 5 * (r.rand() - 0.5), green=greens[i], side=0.035).part())


# =====================================================================
# Thick rounds: onion, daikon, cucumber
# =====================================================================

class Round:
    """a thick round of something, its cut faces out of the fire: `face(self, q, rad, a)` and `side(self, q, a)` each its colour, roughness, what
    browns and height. `outline`: its own, and the points of it there's a row of quads on (Lathe's `rims`), for one that's more than a round
    with soft rims; `flat`: from how level on it's its face, not its side"""

    def __init__(self, name, r, high, seed, where, face, side, edge=0.012, out=None, dome=0.0, raw=(1, 1, 1), n=None, outline=None, flat=(0.45, 0.8)):
        self.name, self.r, self.high, self.seed, self.where, self.face, self.side_, self.out, self.raw = name, r, high, seed, where, face, side, out, raw
        self.flat = flat
        pts, rims = outline or (slab(r, high, edge, dome), True)
        self.lathe = Lathe(pts, out=None if out is None else lambda u, y: out(u * TAU), n=n, rims=rims)

    def look(self, q):
        a = np.arctan2(-q.p[..., 2], q.p[..., 0])
        rad = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r / (1 if self.out is None else self.out(a))
        k = smooth(*self.flat, np.abs(q.n[..., 1]))
        f, s = self.face(self, q, rad, a), self.side_(self, q, a)
        return [mix(s[0], f[0], k)] + [mix(s[i], f[i], k) for i in (1, 2, 3)]

    def relief(self, q):
        return self.look(q)[3]

    def paint(self, q):
        col, rough, burn, _ = self.look(q)
        return finish(q, col, warm=(0.58, 0.42, 0.28), hollow=0.5), np.clip(rough, 0.13, 0.9), np.clip(burn + 0.2 * q.edge, 0, 1), np.clip(q.cav, 0, 1)

    def part(self):
        return Part(self.lathe.patches(), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=self.raw)


def net_marks(q, turn, pitch, wide):
    """the grill net's wires burnt across a flat face, two ways"""
    c, s = math.cos(turn), math.sin(turn)
    x, z = q.p[..., 0] * c + q.p[..., 2] * s, -q.p[..., 0] * s + q.p[..., 2] * c
    d = np.minimum(np.abs(x / pitch - np.round(x / pitch)), np.abs(z / pitch - np.round(z / pitch))) * pitch
    return smooth(wide, wide * 0.35, d)


def onion():
    """onion (洋蔥): one thick round, round-bellied, its layers of skin parting one after another up its side, its rings above; browned sweet"""
    # (its rings' edges, as shares of its own reach)
    edges, r = (0.0, 0.12, 0.28, 0.46, 0.64, 0.82, 1.0), 0.104
    pts = [(0.0, -0.044)] + [(k * r, y) for k, y in ((0.8, -0.0435), (0.9, -0.038), (0.97, -0.024), (1.0, -0.005), (0.985, 0.015), (0.94, 0.032), (0.9, 0.038))] + [(0.0, 0.0465)]

    def face(s, q, rad, a):
        # (its two hearts, side by side: rings all about one middle, and it's a sawn log)
        x, z = rad * np.cos(a - 0.7), rad * np.sin(a - 0.7)
        two = np.minimum(np.hypot((x - 0.15) * 0.92, z), np.hypot((x + 0.17) * 0.86, z - 0.03))
        ring = mix(two + 0.02, rad / 0.93, smooth(0.16, 0.62, rad))
        w = np.interp(ring + 0.016 * np.sin(2 * a + 1) + 0.012 * np.sin(3 * a + rad * 5) + 0.03 * (fbm(q.p, 9, s.seed + 1, 2) - 0.5), edges, range(7))
        k = np.floor(np.clip(w, 0, 5.999))
        f = w - k
        n = fbm(q.p, 13, s.seed + 13, 4)
        line = smooth(0.13, 0.03, np.minimum(f, 1 - f)) * smooth(1.0, 0.9, rad)
        # (each ring clear and faintly green in its middle, a white skin either side of the parting between it and the next)
        col = mix((1.0, 1.0, 0.97), (0.92, 0.945, 0.8), np.sin(f * math.pi) ** 1.2 * 0.9)
        col = mix(col, (0.99, 0.95, 0.8), smooth(0.5, 0.85, n + 0.12 * np.sin(k * 2.3)) * 0.35)
        col = mix(col, (0.6, 0.68, 0.36), line * 0.75)
        col = mix(col, (0.84, 0.93, 0.64), smooth(0.35, 0.0, ring) * 0.6)
        thread = noise(np.stack([np.cos(a) * 9, np.sin(a) * 9, rad * 2], -1), 1.6, s.seed + 5)
        col = mix(col, col * 0.93, thread * 0.6)
        # (every other ring stands a little out of the ones beside it)
        lift = np.where(np.mod(k, 2) > 0, 0.6, -0.5) + 0.3 * np.sin(k * 2.7 + 1.3)
        # (the net's own bars and a blush here and there; its rings' own white kept between, or it's a sawn log)
        burn = 0.018 + 0.5 * smooth(0.55, 0.8, n) + 0.62 * net_marks(q, 0.5, 0.07, 0.0085) * smooth(0.28, 0.5, n) + 0.08 * smooth(0.0, 0.6, lift) * smooth(0.45, 0.6, n)
        return col, 0.2 + 0.2 * (n - 0.4), burn * (1 - 0.85 * line), 0.004 * lift * (1 - line) - 0.007 * line + 0.001 * thread

    def side(s, q, a):
        # (its skins, each ending at an edge of its own part of the way up: the outermost the lowest; wet and clear, fine veins up them)
        y, n = q.p[..., 1], fbm(q.p, (8, 14, 8), s.seed + 7, 3)
        ends = (-0.012 + 0.008 * np.sin(2 * a + 0.6) + 0.004 * np.sin(5 * a + 2), 0.0115 + 0.006 * np.sin(2 * a + 3.6) + 0.003 * np.sin(7 * a))
        col = mix((0.97, 0.965, 0.84), (1.0, 0.99, 0.93), smooth(0.25, 0.75, n))
        h, burn = np.zeros(y.shape, F32), np.zeros(y.shape, F32)
        k = np.zeros(y.shape, F32)
        for i, e in enumerate(ends):
            d = e - y
            on, lip, under = smooth(-0.0006, 0.0006, d), np.exp(-((d - 0.0022) / 0.002) ** 2), smooth(-0.009, 0.0, d) * (d < 0)
            col = mix(col, (0.62, 0.62, 0.36), under * 0.65)
            col = mix(mix(col, mix((0.86, 0.88, 0.62), (0.95, 0.94, 0.75), smooth(0.3, 0.7, n)), on * (0.75 - 0.2 * i)), (1.0, 0.99, 0.93), lip * 0.9)
            h = h + 0.0042 * on + 0.0012 * lip
            burn = np.maximum(burn, 0.4 * lip * smooth(0.45, 0.65, fbm(q.p, 11, s.seed + 17 + i, 3)))
            k = k + on
        vein = np.abs(np.sin(a * 13 + 1.3 * k + 0.35 * np.sin(y * 30 + 2 * k))) ** 26
        col = mix(col, (0.7, 0.76, 0.42), vein * 0.5)
        return col, 0.16, 0.014 + burn + 0.35 * smooth(0.022, 0.036, y) * smooth(0.4, 0.62, n), h - 0.0008 * vein

    def out(a):
        return 1 + 0.02 * np.cos(2 * a + 1) + 0.012 * np.cos(3 * a)
    return Food("Onion", [Round("round", r, 0.0905, 5601, np.eye(4), face, side, out=out, raw=(1.0, 1.0, 0.98), n=20, outline=(pts, [pts[2], pts[4], pts[7]])).part()])


def daikon():
    """daikon (白蘿蔔, 大根ステーキ): a deep round, its edges pared off (面取り), stewed till it's clear, scored in a lattice, then seared till each
    little square's edges catch; its side smooth and pale, light in it"""
    r, h, cut = 0.104, 0.052, 0.019
    pts = [(0.0, -h), (r - cut, -h), (r, cut - h), (r, h - cut), (r - cut, h), (0.0, h + 0.002)]

    def face(s, q, rad, a):
        n = fbm(q.p, 12, s.seed + 13, 4)
        thread = noise(np.stack([np.cos(a) * 17, np.sin(a) * 17, rad * 1.2], -1), 1.5, s.seed + 5) * smooth(0.06, 0.3, rad)
        # (its ring of vessels, and its heart a little clearer than the rest of it)
        ring = np.exp(-((rad - 0.7 - 0.012 * np.cos(5 * a)) / 0.022) ** 2)
        col = mix((0.99, 0.955, 0.84), (0.95, 0.87, 0.66), smooth(0.3, 0.75, n))
        col = mix(col, (1.0, 0.99, 0.94), thread * 0.55)
        col = mix(col, (0.9, 0.78, 0.52), 0.5 * ring + 0.35 * smooth(0.72, 0.5, rad) * smooth(0.45, 0.75, n))
        # (the knife's lattice, a little off true)
        c, w = math.cos(0.62), math.sin(0.62)
        x, z = q.p[..., 0] * c + q.p[..., 2] * w, -q.p[..., 0] * w + q.p[..., 2] * c
        gap = [np.abs(v - np.round(v)) * 0.05 for v in (x / 0.05 + 0.5 + 0.05 * np.sin(z * 31 + 1), z / 0.05 + 0.5 + 0.05 * np.sin(x * 27))]
        on = smooth(0.8, 0.77, rad)
        d = np.minimum(gap[0], gap[1])
        cut = smooth(0.0042, 0.0014, d) * on
        lip = np.exp(-((d - 0.0068) / 0.0034) ** 2) * on
        col = mix(col, (0.97, 0.9, 0.7), cut * 0.6)
        # (seared gold in patches, deepest along the cuts' lips and toward its rim)
        burn = 0.14 + 0.95 * (n - 0.5) + 0.26 * lip + 0.12 * smooth(0.6, 0.8, rad) + 0.1 * (thread - 0.5)
        return col, 0.22 + 0.2 * (n - 0.4), burn * (1 - 0.75 * cut), 0.0011 * thread - 0.0062 * cut + 0.0016 * lip + 0.0008 * ring

    def side(s, q, a):
        # (stewed: wet, near white, the light gone a little way in: clearer and warmer toward its foot, where the stock's drawn up; the pared
        # edges the palest of it, their corners just caught)
        n = fbm(q.p, (6, 9, 6), s.seed + 7, 3)
        v, bevel = q.p[..., 1] / h, smooth(0.35, 0.6, np.abs(q.n[..., 1]))
        col = mix((0.965, 0.945, 0.84), (0.995, 0.985, 0.93), smooth(0.3, 0.7, n))
        col = mix(col, (0.93, 0.89, 0.7), smooth(0.35, -0.9, v) * 0.6)
        col = mix(mix(col, (0.9, 0.93, 0.74), smooth(0.1, 0.6, v) * 0.35), (1.0, 0.99, 0.95), bevel * 0.75)
        return col, 0.15, 0.012 + 0.3 * bevel * (v > 0) * smooth(0.52, 0.7, fbm(q.p, 16, s.seed + 11, 3)), 0.0004 * (n - 0.5)
    return Food("Daikon", [Round("round", r, 2 * h, 5701, np.eye(4), face, side, raw=(1.0, 1.0, 1.0), n=16, outline=(pts, pts[1:-1]), flat=(0.8, 0.93)).part()])


def cucumber():
    """cucumber (小黃瓜): fat slices cut on the slant, their peel in stripes, seared"""
    def face(s, q, rad, a):
        n = fbm(q.p, 15, s.seed + 13, 4)
        col = mix((0.86, 0.92, 0.6), (0.72, 0.84, 0.44), smooth(0.35, 0.75, n))
        col = mix(col, (0.93, 0.94, 0.7), smooth(0.62, 0.45, rad) * 0.7)
        # (its seeds in three lobes)
        lobe = 0.36 + 0.06 * np.cos(3 * a + 0.5)
        k = np.round(a / (TAU / 15))
        seed_ = smooth(1.0, 0.7, np.hypot((a - k * TAU / 15) * rad / 0.075, (rad - lobe - 0.05 * np.cos(k * 2.4)) / 0.1))
        col = mix(col, (0.98, 0.96, 0.78), seed_ * 0.85)
        col = mix(col, (0.68, 0.8, 0.42), np.exp(-((rad - 0.62) / 0.05) ** 2) * 0.4)
        col = mix(col, (0.3, 0.5, 0.17), smooth(0.9, 0.97, rad) * 0.8)
        bar = np.exp(-((np.mod((q.p[..., 0] * 0.8 + q.p[..., 2] * 0.6 + 0.01 * (s.seed % 5)) / 0.056 + 0.5, 1) - 0.5) / 0.13) ** 2)
        burn = 0.05 + 0.2 * smooth(0.5, 0.75, n) + 0.8 * bar * smooth(0.36, 0.56, n + 0.06) * smooth(0.98, 0.88, rad)
        return col, 0.22 + 0.15 * (n - 0.4), burn, 0.002 * seed_ - 0.0012 * bar + 0.001 * (n - 0.5)

    def side(s, q, a):
        n = fbm(q.p, (14, 14, 14), s.seed + 7, 3)
        stripe = smooth(-0.75, -0.5, np.cos(a * 6 + 0.4 * np.sin(q.p[..., 1] * 30)))
        col = mix((0.62, 0.75, 0.36), mix((0.13, 0.3, 0.08), (0.26, 0.46, 0.13), smooth(0.3, 0.7, n)), stripe)
        d, _, who = cells(q.p, 44, s.seed + 9)
        b, _ = scorch(q, s.seed + 21, at=0.6)
        return col, 0.24, 0.04 + b, 0.0014 * stripe + 0.0022 * smooth(0.4, 0.15, d) * (who > 0.5) * stripe

    def out(a):
        return 1 / np.sqrt((np.cos(a) / 0.98) ** 2 + (np.sin(a) / 1.3) ** 2)

    def make(i, x, r):
        w = turned([("y", 10 * (r.rand() - 0.5)), ("z", 14 * (1 if i % 2 else -1)), ("x", 8 * (r.rand() - 0.5))], 0, (x, 0.004 * (r.rand() - 0.5), 0))
        return Round("slice%d" % i, 0.063 + 0.003 * r.rand(), 0.076 + 0.006 * r.rand(), 4301 + 31 * i, w, face, side, 0.01, out, raw=(0.96, 1.03, 0.92), n=16).part()
    return row("Cucumber", 5, 0.128, make)


# =====================================================================
# Cherry tomatoes (小番茄): five, their skins split by the heat
# =====================================================================

class Tomato:
    """a small tomato: its skin tight and shining, torn down one side where it's burst, the star of its stalk wilted on it"""

    def __init__(self, name, r, seed, where):
        self.name, self.r, self.seed, self.where = name, r, seed, where

    def shape(self, c):
        s = squircle(c, 2.15)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        rad = np.hypot(x, z)
        # (a dimple where its stalk was)
        y = y - 0.14 * np.exp(-(rad / 0.24) ** 2) * (y > 0)
        k = 1 + 0.02 * np.cos(4 * np.arctan2(z, x) + self.seed)
        return xyz(x * k, y * 0.95, z * k) * self.r

    def split(self, q):
        """a tear in its skin, the wet flesh showing"""
        a = np.arctan2(q.p[..., 2], q.p[..., 0]) - self.seed
        y = q.p[..., 1] / self.r
        d = np.abs(np.sin(a / 2)) * 2 * np.hypot(q.p[..., 0], q.p[..., 2]) / self.r + 0.06 * (noise(q.p, 40, self.seed + 1) - 0.5)
        on = smooth(0.62, 0.3, np.abs(y - 0.12)) * (np.cos(a) > 0)
        wide = 0.13 * np.clip(1 - (np.abs(y - 0.12) / 0.62) ** 2, 0, 1)
        return smooth(1.0, 0.6, d / np.maximum(wide, 1e-3)) * on, np.exp(-((d / np.maximum(wide, 1e-3) - 1.25) / 0.3) ** 2) * on

    def relief(self, q):
        c, lip = self.split(q)
        wr = fbm(q.p, (24, 12, 24), self.seed + 3, 3) - 0.5
        rad = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r
        return -0.006 * c + 0.0032 * lip + 0.0035 * wr * smooth(0.15, 0.5, rad)

    def paint(self, q):
        c, lip = self.split(q)
        n = fbm(q.p, 12, self.seed + 13, 4)
        rad, up = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r, q.p[..., 1] / self.r
        col = ramp(n, (0.25, (0.9, 0.2, 0.08)), (0.55, (0.82, 0.11, 0.05)), (0.8, (0.68, 0.06, 0.04)))
        col = mix(col, (0.97, 0.52, 0.16), smooth(0.62, 0.12, rad) * (up > 0) * 0.6)
        a = np.arctan2(q.p[..., 2], q.p[..., 0])
        star = smooth(1.0, 0.8, rad / (0.17 + 0.42 * np.clip(np.cos(5 * a + self.seed), 0, 1) ** 1.6)) * (up > 0.3)
        col = mix(col, mix((0.27, 0.42, 0.13), (0.47, 0.6, 0.22), smooth(0.1, 0.5, rad)), star)
        flesh = mix((0.95, 0.36, 0.17), (1.0, 0.62, 0.32), smooth(0.3, 0.7, noise(q.p, 44, self.seed + 5)))
        col = mix(col, flesh, c)
        burn, _ = scorch(q, self.seed + 21, at=0.6, most=0.75, f=11)
        burn = np.maximum(0.05 + burn * (1 - c), 0.55 * lip * smooth(0.4, 0.6, n)) + 0.25 * star * smooth(0.35, 0.6, rad)
        rough = np.clip(0.15 + 0.1 * n + 0.1 * c + 0.35 * star, 0.12, 0.8)
        return finish(q, col, warm=(0.5, 0.24, 0.2), hollow=0.4), rough, np.clip(burn, 0, 1), np.clip(q.cav + c * 0.4, 0, 1)

    def part(self):
        return Part(cushion(self.shape, 3, 3, 3, even=1.0), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(1.05, 1.0, 0.95))


def tomato():
    def make(i, x, r):
        where = turned([("y", 360 * r.rand()), ("x", 50 * (r.rand() - 0.5) + (180 if i in (1, 4) else 0)), ("z", 24 * (r.rand() - 0.5))], 0, (x, 0, 0))
        return Tomato("tomato%d" % i, 0.069 + 0.003 * r.rand(), 5 + 7 * i, where).part()
    return row("Tomato", 5, 0.138, make)


# =====================================================================
# Peppers (青椒、甜椒): broad curved pieces of their walls, skin out
# =====================================================================

class Pepper:
    """a piece of a sweet pepper's wall: outside tight, glossy, blistered by the fire; inside pale, a rib down it; its cut edges showing how
    thick it is"""

    def __init__(self, name, w, h, seed, where, skin, flesh, bend=0.105, thick=0.044):
        self.name, self.w, self.h, self.seed, self.where, self.skin, self.flesh, self.B, self.T = name, w, h, seed, where, skin, flesh, bend, thick

    def shape(self, c):
        s = squircle(c, 7.0)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        # (its sides cut a little out of true, a lobe swelling across it)
        th = z * (self.h / 2 / self.B) * (1 + 0.05 * x)
        r = self.B + y * self.T / 2 + 0.008 * np.cos(x * 2.2 + self.seed) + 0.007 * np.cos(z * 3.1 + 2 * self.seed)
        return xyz(x * self.w / 2 * (1 + 0.05 * z), r * np.cos(th) - self.B * 0.86, r * np.sin(th))

    def out(self, q):
        """how much of it's the outside's skin (1), not the inside or a cut edge (0)"""
        c = xyz(0 * q.p[..., 0], q.p[..., 1] + self.B * 0.86, q.p[..., 2])
        r = np.hypot(c[..., 1], c[..., 2])
        k = (q.n * c).sum(-1) / np.maximum(r, 1e-5)
        return smooth(0.3, 0.62, k), smooth(-0.3, -0.62, k)

    def blister(self, q):
        d1, _, who = cells(q.p, 30, self.seed + 3)
        return smooth(0.55, 0.15, d1) * (who > 0.4) * smooth(0.42, 0.58, fbm(q.p, 8, self.seed + 4, 2))

    def rib(self, q):
        return np.exp(-((q.p[..., 2] - 0.012 * np.sin(q.p[..., 0] * 18)) / 0.011) ** 2)

    def relief(self, q):
        o, i = self.out(q)
        h = o * (0.0034 * self.blister(q) + 0.003 * (fbm(q.p, 13, self.seed + 5, 3) - 0.5))
        return h + i * (0.0055 * self.rib(q) + 0.0024 * (fbm(q.p, 26, self.seed + 6, 2) - 0.5))

    def paint(self, q):
        o, i = self.out(q)
        n = fbm(q.p, 10, self.seed + 13, 4)
        a, b, c = self.skin
        col = ramp(n, (0.25, a), (0.55, b), (0.8, c))
        col = mix(col, np.minimum(np.asarray(b, F32) * 1.25 + 0.14, 1), self.blister(q) * 0.45)
        fl = mix(self.flesh, np.minimum(np.asarray(self.flesh, F32) * 1.1, 1), smooth(0.4, 0.7, fbm(q.p, 30, self.seed + 7, 2)))
        fl = mix(fl, (0.97, 0.95, 0.82), self.rib(q) * i * 0.6)
        col = mix(fl, col, o)
        s, _ = scorch(q, self.seed + 21, at=0.56, f=8.0)
        burn = 0.05 + s * o + (1 - o) * 0.3 * smooth(0.5, 0.7, n)
        rough = np.clip(mix(0.34, 0.16, o) + 0.2 * (n - 0.5), 0.12, 0.8)
        return finish(q, col, warm=(0.5, 0.36, 0.24), hollow=0.4), rough, np.clip(burn, 0, 1), np.clip(q.cav, 0, 1)

    def part(self):
        patches = cushion(self.shape, max(3, round(self.w / 0.04)), 1, max(3, round(self.h / 0.04)))
        return Part(patches, self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(1.0, 1.02, 0.92))


GREEN = ((0.13, 0.36, 0.08), (0.24, 0.5, 0.12), (0.42, 0.64, 0.2)), (0.76, 0.86, 0.52)
RED = ((0.72, 0.07, 0.05), (0.86, 0.13, 0.07), (0.95, 0.3, 0.12)), (0.96, 0.5, 0.34)
YELLOW = ((0.93, 0.6, 0.06), (0.99, 0.74, 0.12), (1.0, 0.86, 0.32)), (1.0, 0.88, 0.5)


def _peppers(name, kinds, n, pitch):
    def make(i, x, r):
        w = turned([("y", 8 * (r.rand() - 0.5)), ("z", 16 * (0.5 if i % 2 else -0.5) + 6 * (r.rand() - 0.5)), ("x", 18 * (r.rand() - 0.5) + (180 if i % 3 == 1 else 0))], 0, (x, 0, 0))
        return Pepper("piece%d" % i, 0.142 + 0.01 * r.rand(), 0.172 + 0.012 * r.rand(), crc(name) % 997 + 23 * i, w, *kinds[i % len(kinds)]).part()
    return row(name, n, pitch, make)


def piman():
    """green peppers (青椒)"""
    return _peppers("Piman", (GREEN,), 5, 0.138)


def paprika():
    """red and yellow ones (甜椒)"""
    return _peppers("Paprika", (RED, YELLOW), 5, 0.138)


# =====================================================================
# King oysters (杏鮑菇): halved down their length, their cut faces scored and seared
# =====================================================================

class KingOyster:
    """half a king oyster, lying across the stick: its cut face out of the fire (own +Y), scored in a net of cuts; its cap at own +Z"""
    WIDE = staticmethod(curve((0, 0.72), (0.05, 0.86), (0.2, 0.92), (0.45, 0.76), (0.66, 0.72), (0.75, 0.84), (0.81, 1.22), (0.88, 1.34), (0.95, 1.12), (1, 0.8)))

    def __init__(self, name, long, wide, thick, seed, where):
        self.name, self.L, self.W, self.T, self.seed, self.where = name, long, wide, thick, seed, where

    def shape(self, c):
        s = squircle(c, 6.0)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        t = (z + 1) / 2
        w = self.WIDE(t) * self.W / 2
        cap = smooth(0.74, 0.84, t)
        # (its back round, its cut face flat)
        back = 1 - (0.62 - 0.1 * cap) * np.abs(x) ** 2.2
        Y = np.where(y > 0, y * self.T * 0.36, y * self.T * 0.64 * back) * (1 - 0.16 * cap)
        return xyz(x * w, Y, z * self.L / 2 + 0.01 * (1 - x * x) * smooth(0.8, 1.0, t))

    def own(self, q):
        t = np.clip(q.p[..., 2] / self.L + 0.5, 0, 1)
        return t, smooth(0.5, 0.82, q.n[..., 1]), smooth(0.76, 0.82, t + 0.02 * np.sin(q.p[..., 0] * 60))

    def scores(self, q):
        a, b = (q.p[..., 0] + q.p[..., 2]) / 0.047, (q.p[..., 0] - q.p[..., 2]) / 0.047
        d = np.minimum(np.abs(a - np.round(a)), np.abs(b - np.round(b))) * 0.047 / 1.414
        return smooth(0.0058, 0.002, d)

    def relief(self, q):
        t, cut, cap = self.own(q)
        line = self.scores(q) * cut * smooth(0.8, 0.74, t)
        thread = noise(q.p, (75, 75, 9), self.seed + 2) - 0.5
        gill = np.cos(q.p[..., 0] * 300) * np.exp(-((t - 0.77) / 0.022) ** 2)
        return -0.0055 * line + 0.0016 * thread + 0.0016 * gill + 0.004 * (fbm(q.p, 11, self.seed + 3, 2) - 0.5)

    def paint(self, q):
        t, cut, cap = self.own(q)
        n = fbm(q.p, 13, self.seed + 13, 4)
        thread = noise(q.p, (75, 75, 9), self.seed + 2)
        flesh = mix((1.0, 0.96, 0.85), (0.95, 0.85, 0.65), smooth(0.35, 0.8, n))
        flesh = mix(flesh, (0.85, 0.7, 0.48), smooth(0.6, 0.85, thread) * 0.4)
        crown = mix((0.5, 0.36, 0.24), (0.72, 0.56, 0.4), smooth(0.35, 0.75, n))
        col = mix(flesh, crown, cap * (1 - 0.88 * cut))
        gill = np.exp(-((t - 0.775) / 0.02) ** 2) * (1 - cut * 0.5)
        col = mix(col, (0.78, 0.62, 0.42), gill * 0.55)
        line = self.scores(q) * cut * smooth(0.8, 0.74, t)
        # (the squares between the cuts seared, each its own depth; the cuts themselves darkest)
        burn = 0.26 + 0.75 * (n - 0.5) + 0.12 * cut + 0.5 * line + 0.2 * smooth(0.9, 0.62, np.abs(q.n).max(-1)) + 0.25 * q.edge
        rough = np.clip(0.52 - 0.18 * cut + 0.3 * (n - 0.5), 0.2, 0.85)
        return finish(q, col, warm=(0.58, 0.42, 0.28), hollow=0.45), rough, np.clip(burn, 0, 1), np.clip(q.cav + 0.5 * line, 0, 1)

    def part(self):
        return Part(cushion(self.shape, 3, 2, round(self.L / 0.037)), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(0.98, 0.98, 1.0))


def king_oyster():
    def make(i, x, r):
        where = turned([("z", 10 * (r.rand() - 0.5)), ("y", (180 if i % 2 else 0) + 5 * (r.rand() - 0.5))], 0, (x, 0, 0.012 * (1 if i % 2 else -1)))
        return KingOyster("half%d" % i, 0.296 + 0.014 * r.rand(), 0.112 + 0.006 * r.rand(), 0.086 + 0.006 * r.rand(), 4701 + 37 * i, where).part()
    return row("KingOyster", 4, 0.128, make)


# =====================================================================
# Aubergine (茄子): halved, its cut face scored and golden, its skin purple
# =====================================================================

class Eggplant:
    """half an aubergine lying across the stick, its cut face out of the fire (own +Y), its stalk and cap at own -Z"""
    WIDE = staticmethod(curve((0, 0.2), (0.07, 0.24), (0.1, 0.5), (0.16, 0.7), (0.3, 0.82), (0.52, 0.96), (0.7, 1.0), (0.86, 0.9), (0.96, 0.64), (1, 0.46)))

    def __init__(self, name, long, wide, thick, seed, where):
        self.name, self.L, self.W, self.T, self.seed, self.where = name, long, wide, thick, seed, where

    def shape(self, c):
        s = squircle(c, 5.0)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        k = self.WIDE((z + 1) / 2)
        back = np.sqrt(np.clip(1 - (np.abs(x) * 0.97) ** 2.1, 0, 1)) * 0.78 + 0.22
        Y = np.where(y > 0, y * self.T * 0.2 * (0.5 + 0.5 * k), y * self.T * 0.8 * back * k)
        # (its cut face a little sunk in the middle, as it softens)
        Y = Y - np.where(y > 0, 0.006 * (1 - x * x) * smooth(0.15, 0.4, (z + 1) / 2), 0)
        return xyz(x * k * self.W / 2 + 0.01 * np.sin(z * 1.5), Y, z * self.L / 2)

    def own(self, q):
        t = np.clip(q.p[..., 2] / self.L + 0.5, 0, 1)
        x = np.clip((q.p[..., 0] - 0.01 * np.sin((2 * t - 1) * 1.5)) / (self.WIDE(t) * self.W / 2), -1, 1)
        cap = smooth(0.17, 0.15, t + 0.05 * np.abs(np.sin(np.arctan2(q.p[..., 0], -q.p[..., 1] + 0.02) * 2.5)))
        return t, x, smooth(0.45, 0.75, q.n[..., 1]) * smooth(0.97, 0.86, np.abs(x)) * (1 - cap), cap

    def scores(self, q):
        a, b = (q.p[..., 0] * 1.1 + q.p[..., 2]) / 0.05, (q.p[..., 0] * 1.1 - q.p[..., 2]) / 0.05
        d = np.minimum(np.abs(a - np.round(a)), np.abs(b - np.round(b))) * 0.05 / 1.45
        return smooth(0.0066, 0.0026, d)

    def relief(self, q):
        t, x, cut, cap = self.own(q)
        line = self.scores(q) * cut
        return -0.0062 * line + 0.0035 * cut * (fbm(q.p, 26, self.seed + 2, 3) - 0.5) + 0.0045 * cap + (1 - cut) * 0.0024 * (fbm(q.p, (26, 26, 9), self.seed + 3, 3) - 0.5)

    def paint(self, q):
        t, x, cut, cap = self.own(q)
        n = fbm(q.p, 12, self.seed + 13, 4)
        skin = mix((0.16, 0.055, 0.2), (0.34, 0.15, 0.37), smooth(0.35, 0.8, n))
        flesh = mix((0.99, 0.9, 0.66), (0.93, 0.76, 0.44), smooth(0.3, 0.75, n))
        d, _, who = cells(q.p * np.asarray((1, 1, 0.6), F32), 58, self.seed + 5)
        seeds = smooth(0.32, 0.18, d) * (who > 0.45) * smooth(0.95, 0.5, np.abs(x)) * smooth(0.25, 0.4, t)
        flesh = mix(flesh, (0.72, 0.5, 0.24), seeds * 0.7)
        flesh = mix(flesh, (0.7, 0.44, 0.4), smooth(0.72, 0.95, np.abs(x)) * 0.35)
        col = mix(skin, flesh, cut)
        green = mix((0.3, 0.36, 0.16), (0.5, 0.5, 0.25), smooth(0.35, 0.7, noise(q.p, (50, 50, 14), self.seed + 6)))
        col = mix(col, green, cap)
        line = self.scores(q) * cut
        # (its skin keeps its purple, scorched dull here and there; browned like its flesh, it was gone brown all over)
        burn = mix(0.02 + 0.5 * smooth(0.62, 0.8, n), 0.36 + 0.85 * (n - 0.5) + 0.42 * line + 0.14 * smooth(0.6, 0.95, np.abs(x)), cut) + 0.2 * q.edge * cut
        rough = np.clip(mix(0.2, 0.25, cut) + 0.2 * (n - 0.5) + 0.35 * cap, 0.13, 0.85)
        return finish(q, col, warm=(0.52, 0.34, 0.24), hollow=0.45), rough, np.clip(burn, 0, 1), np.clip(q.cav + 0.5 * line, 0, 1)

    def part(self):
        return Part(cushion(self.shape, 4, 2, round(self.L / 0.037)), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(1.0, 0.98, 1.0))


def eggplant():
    def make(i, x, r):
        where = turned([("z", 8 * (r.rand() - 0.5)), ("y", (180 if i % 2 else 0) + 5 * (r.rand() - 0.5))], 0, (x, 0.012, 0.006 * (1 if i % 2 else -1)))
        return Eggplant("half%d" % i, 0.31 + 0.012 * r.rand(), 0.15 + 0.006 * r.rand(), 0.092 + 0.006 * r.rand(), 4901 + 41 * i, where).part()
    return row("Eggplant", 3, 0.158, make)


# =====================================================================
# Corn (玉米): three thick rounds of the cob, its kernels caught and glazed
# =====================================================================

class Corn:
    """a length of corn on the cob along the stick: kernels in rows round it, its cut ends showing the cob"""
    ROUND, PITCH = 16, 0.0262

    def __init__(self, name, r, long, seed, at, turn, narrow=1.0):
        self.name, self.r, self.L, self.seed = name, r, long, seed
        self.where = turned([("x", turn), ("z", -90)], 0, (at, 0, 0))
        self.lathe = Lathe(slab(r, long, 0.014, 0.002, r * narrow), n=12)

    def kernel(self, q):
        """each point's place in its kernel: how near its middle (1), and the kernel's own number"""
        a = np.arctan2(q.p[..., 2], q.p[..., 0]) / TAU * self.ROUND
        i = np.floor(a)
        # (each row set a little on or back of its neighbours)
        y = q.p[..., 1] / self.PITCH + 0.7 * noise(np.stack([np.mod(i, self.ROUND) * 3.7, 0 * i, 0 * i], -1), 1.0, self.seed + 1)
        j = np.floor(y)
        u, v = 2 * (a - i) - 1, 2 * (y - j) - 1
        who = noise(np.stack([np.mod(i, self.ROUND) * 7.3, j * 5.1, 0 * i], -1), 1.0, self.seed)
        return np.clip(1 - (np.abs(u) ** 3 + np.abs(v) ** 3) ** (1 / 3), 0, 1), who

    def end(self, q):
        return smooth(0.55, 0.85, np.abs(q.n[..., 1])), np.hypot(q.p[..., 0], q.p[..., 2]) / self.r

    def relief(self, q):
        e, rad = self.end(q)
        k, who = self.kernel(q)
        a = np.arctan2(q.p[..., 2], q.p[..., 0])
        h = (1 - e) * (0.0105 * (1 - (1 - np.clip(k / 0.5, 0, 1)) ** 2.2) - 0.0075 + 0.0028 * (who - 0.5) - 0.0016 * smooth(0.5, 0.95, k))
        spoke = np.abs(np.cos(a * self.ROUND / 2))
        return h + e * (0.0035 * smooth(0.56, 0.66, rad) * spoke - 0.003 * smooth(0.66, 0.6, rad) * smooth(0.52, 0.58, rad) + 0.003 * (noise(q.p, 70, self.seed + 2) - 0.5) * (rad < 0.56))

    def paint(self, q):
        e, rad = self.end(q)
        k, who = self.kernel(q)
        a = np.arctan2(q.p[..., 2], q.p[..., 0])
        n = fbm(q.p, 11, self.seed + 13, 4)
        col = mix((0.98, 0.67, 0.1), (1.0, 0.86, 0.3), np.clip(0.35 + 0.8 * (who - 0.5) + 0.4 * k, 0, 1))
        col = mix((0.66, 0.33, 0.06), col, smooth(0.0, 0.2, k))
        spoke = np.abs(np.cos(a * self.ROUND / 2))
        cut = mix(mix((0.98, 0.9, 0.68), (0.9, 0.77, 0.5), smooth(0.35, 0.75, fbm(q.p, 34, self.seed + 3, 3) + 0.25 * smooth(0.35, 0.55, rad))), mix((0.9, 0.62, 0.16), (1.0, 0.82, 0.32), spoke), smooth(0.56, 0.62, rad))
        cut = mix(cut, (0.7, 0.46, 0.22), np.exp(-((rad - 0.57) / 0.025) ** 2) * 0.6)
        col = mix(col, cut, e)
        # (whole kernels caught by the fire, not a stain across them)
        hot = smooth(0.46, 0.66, fbm(q.p, 7, self.seed + 21, 2) + 0.3 * (who - 0.5))
        burn = mix(0.16 + 0.3 * (n - 0.5) + 0.62 * hot * (0.7 + 0.3 * smooth(0.0, 0.4, k)), 0.24 + 0.7 * (n - 0.5), e)
        rough = np.clip(0.17 + 0.14 * n + 0.16 * e, 0.12, 0.7)
        return finish(q, col, warm=(0.62, 0.36, 0.14), hollow=0.45), rough, np.clip(burn, 0, 1), np.clip(q.cav * 1.1, 0, 1)

    def part(self):
        return Part(self.lathe.patches(), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(1.0, 1.0, 0.96))


def corn():
    parts, x = [], -0.3
    for i, (r, long, narrow) in enumerate(((0.079, 0.19, 0.99), (0.077, 0.188, 0.97), (0.074, 0.19, 0.88))):
        x += long / 2
        parts.append(Corn("cob%d" % i, r, long, 5101 + 29 * i, x, 40 * i, narrow).part())
        x += long / 2 + 0.012
    return Food("GrilledCorn", parts)
