"""
What goes on a plate beside the grilled food (あしらい; item 1831, Commander's 「擺盤完整：白蘿蔔泥、檸檬、はじかみ（嫩薑）、紫蘇葉這類，照菜搭，不是每盤都一樣」):
twenty-odd small things, each a node of its own in one model, one material and one picture for all of them. The game puts them together by
the dish (shops/grill/guestbar/garnish.tsx: a mackerel's leaf, grated daikon and lemon; a yakitori's cabbage and shichimi), one draw a plate.

Made with the food's own kit (foodkit.py: the same paint, relief, shade and third picture) and drawn by the food's own shader, so what's wet
on the plate glints as the food does. A thing's frame is the plate's: X along it to its customer's right, Y up off its floor (0), Z toward
its customer; in the food's units (two to a metre at the bar: 0.02 a centimetre). Nothing has an underside: it's never seen.

Its ink's in it: a solid thing's hull a little out, turned inside out; a leaf's a copy of itself a little wider just under it; both on one
dark spot of the picture (the node "Ink").

  blender -b --factory-startup --python blender/garnish.py -- <project>            (the model)
  blender -b --factory-startup --python blender/garnish.py -- look <out dir>       (only drawn, to look at)
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foodkit import (F32, TAU, Food, Lathe, Part, Patch, askew, cells, crc, cushion, fbm, finish, lens, mix, noise, ramp, smooth, squircle, tube,  # noqa: E402
                     turned, unit, xyz)

INK = 0.0045        # how far out the ink stands: 2.2 mm at the bar, a little finer than the food's (3.5)


# =====================================================================
# The shapes: a heap, a leaf
# =====================================================================

class Heap:
    """something heaped or dabbed on the plate, `l` by `w` and `h` high, widest at its foot; `lump` how uneven; `peak` drawn up in its middle"""

    def __init__(self, name, l, w, h, look, n=(3, 3), lump=0.16, peak=0.0, f=1.7, power=2.2, tail=0.0, where=None, seed=None, rings=1):
        self.name, self.l, self.w, self.h, self.look_, self.n, self.lump, self.peak, self.f, self.power, self.tail = name, l, w, h, look, n, lump, peak, f, power, tail
        self.rings = rings
        self.where, self.seed = np.eye(4) if where is None else where, crc(name) if seed is None else seed

    def shape(self, c):
        t = np.clip((c[..., 1] + 1) / 2, 0, 1)
        s = squircle(xyz(c[..., 0], t, c[..., 2]), self.power)
        k = 1 + self.lump * 2 * (fbm(s, self.f, self.seed, 2) - 0.5)
        r = np.hypot(s[..., 0], s[..., 2])
        up = s[..., 1] * (1 - self.peak * 0.45 * smooth(0.0, 0.75, r)) * k
        drag = self.tail * smooth(0.1, 1.0, s[..., 0])
        return xyz(s[..., 0] * k * self.l / 2 * (1 + drag), np.maximum(up, 0) * self.h * (1 - 0.75 * drag), s[..., 2] * k * self.w / 2 * (1 - 0.6 * drag))

    def relief(self, q):
        return self.look_(self, q)[3]

    def paint(self, q):
        col, rough, burn, _ = self.look_(self, q)
        # (darker where it meets the plate)
        col = np.asarray(col, F32) * mix(0.8, 1.0, smooth(-0.05, 0.3, q.p[..., 1] / self.h))[..., None]
        return finish(q, col, warm=(0.62, 0.5, 0.36), hollow=0.45), np.clip(rough, 0.12, 0.95), np.broadcast_to(np.asarray(burn, F32), q.u.shape), np.clip(q.cav, 0, 1)

    def part(self):
        nx, nz = self.n
        patches = [p for p in cushion(self.shape, nx, self.rings, nz, even=0.5) if not p.tag.endswith("-y")]
        return Part(patches, self.paint, self.relief, where=self.where, seed=self.seed, name=self.name)

    def food(self):
        return Food(self.name, [self.part()])


class Leaf:
    """a leaf lying on the plate: `half(u)` its half width along it, by its corners `us` (its teeth cut in the shape itself), `rise(u, v)` how it
    lies up off the plate; `look(self, q, x, z, h)` its paint"""

    def __init__(self, name, long, us, half, rise, look, across=2, where=None):
        self.name, self.long, self.us, self.hs, self.rise, self.look_, self.across = name, long, np.asarray(us, F32), np.asarray(half, F32), rise, look, across
        self.where, self.seed = np.eye(4) if where is None else where, crc(name)

    def half(self, u):
        return np.interp(u, self.us, self.hs).astype(F32)

    def at(self, u, v):
        k = 2 * v - 1
        return xyz((u - 0.5) * self.long, 0.008 + self.rise(np.clip(u, 0, 1), np.clip(k, -1, 1)), -k * self.half(u))

    def relief(self, q):
        return self.look_(self, q)[3]

    def paint(self, q):
        col, rough, burn, _ = self.look_(self, q)
        return finish(q, col, warm=(0.45, 0.5, 0.3), hollow=0.5), np.clip(rough, 0.15, 0.95), np.broadcast_to(np.asarray(burn, F32), q.u.shape), np.zeros(q.u.shape, F32)

    def part(self):
        return Part([Patch(self.at, self.us, np.linspace(0, 1, self.across + 1), "leaf")], self.paint, self.relief, where=self.where, seed=self.seed, name=self.name)

    def food(self):
        f = Food(self.name, [self.part()])
        f.sheet = True
        return f


# =====================================================================
# Its leaves
# =====================================================================

def toothed(n, width, broad=0.43, tip=0.0062, deep=0.09):
    """a leaf's corners: `n` teeth down either side, each its notch and its point, leaning on toward its tip; broadest `broad` along it"""
    a = 0.92
    b = a * (1 - broad) / broad
    g = lambda u: width / 2 * (np.clip(u, 0, 1) / broad) ** a * (np.clip(1 - u, 0, 1) / (1 - broad)) ** b     # noqa: E731
    us, hs = [0.0], [tip]
    for k in range(n):
        a, b = 0.05 + 0.93 * (k + 0.02) / n, 0.05 + 0.93 * (k + 0.68) / n
        us += [a, b]
        hs += [max(tip, float(g(a)) * (1 - deep)), max(tip, float(g(b)) * (1 + deep * 0.5) + 0.0015)]
    return us + [1.0], hs + [tip]


def veined(s, q, green, vein, back, slant=0.62, count=6.0, rib=0.0026):
    """a leaf's paint: its midrib and the veins off it, the blade swollen between them"""
    x, z = q.p[..., 0] / s.long + 0.5, np.abs(q.p[..., 2])
    n = fbm(q.p, 22, s.seed + 3, 3)
    c = (x - slant * z / s.long * 1.0) * count + 0.08 * (n - 0.5)
    d = np.abs(c - np.round(c)) / count * s.long
    side = smooth(0.0021, 0.0007, d) * smooth(0.001, 0.004, z)
    mid = smooth(rib, rib * 0.4, z * (0.7 + 0.6 * x))
    puff = np.clip(d / (0.5 / count * s.long), 0, 1) ** 0.6
    col = mix(green[0], green[1], smooth(0.3, 0.75, n))
    col = mix(col, back, 0.35 * (1 - puff))
    col = mix(col, vein, np.maximum(side * 0.75, mid * 0.9))
    edge = smooth(0.8, 1.0, z / np.maximum(s.half(x), 1e-4))
    col = mix(col, back, edge * 0.45)
    return col, 0.5 + 0.2 * (n - 0.5), 0.0, 0.0034 * puff - 0.0022 * mid - 0.0014 * side + 0.0012 * (n - 0.5)


def shiso():
    """green perilla (大葉): broad, its edge in deep teeth"""
    us, hs = toothed(5, 0.136, deep=0.11, tip=0.0088)
    return Leaf("Leaf", 0.168, us, hs, lambda u, k: 0.007 * np.abs(k) ** 1.4 + 0.016 * u * u - 0.004 * np.sin(u * 9) * np.abs(k),
                lambda s, q: veined(s, q, ((0.2, 0.42, 0.12), (0.34, 0.56, 0.17)), (0.6, 0.74, 0.38), (0.13, 0.3, 0.09)), across=4).food()


def sasa():
    """a bamboo leaf (熊笹) laid under a whole fish, out past it at one end: long, its veins all along it, its edge withered pale"""
    us = [0.0, 0.03, 0.1, 0.2, 0.32, 0.46, 0.6, 0.74, 0.87, 0.96, 1.0]
    hs = [0.006, 0.02, 0.046, 0.059, 0.062, 0.059, 0.051, 0.038, 0.022, 0.0095, 0.004]

    def look(s, q):
        x, z = q.p[..., 0] / s.long + 0.5, q.p[..., 2]
        r = np.abs(z) / np.maximum(s.half(x), 1e-4)
        n = fbm(q.p * np.asarray((0.35, 1, 1), F32), 30, s.seed + 3, 3)
        c = r * np.maximum(s.half(np.clip(x, 0.12, 0.8)), 0.02) / 0.0068
        vein = smooth(0.32, 0.08, np.abs(c - np.round(c)))
        mid = smooth(0.0034, 0.0014, np.abs(z))
        col = mix(mix((0.13, 0.33, 0.12), (0.27, 0.5, 0.17), smooth(0.3, 0.72, n)), (0.42, 0.62, 0.27), vein * 0.4)
        col = mix(col, (0.66, 0.75, 0.42), mid * 0.9)
        pale = smooth(0.84, 0.95, r + 0.12 * (fbm(q.p, 34, s.seed + 5, 2) - 0.5))
        return mix(col, mix((0.8, 0.76, 0.52), (0.92, 0.88, 0.68), n), pale * 0.9), 0.42 + 0.2 * (n - 0.5) + 0.2 * pale, 0.0, 0.0016 * (1 - vein) - 0.002 * mid + 0.0012 * (n - 0.5)
    f = Leaf("Sasa", 0.66, us, hs, lambda u, k: 0.004 * np.abs(k) ** 1.6 + 0.003 + 0.003 * np.sin(u * 7 + 1), look).food()
    f.look["texels"] = 0.62
    return f


def lettuce():
    """a curl of leaf lettuce: its rib pale, its edge frilled"""
    us = np.asarray((0.0, 0.1, 0.23, 0.36, 0.49, 0.62, 0.75, 0.88, 1.0))
    hs = 0.079 * np.asarray((0.2, 0.6, 0.82, 1.0, 0.9, 1.04, 0.86, 0.72, 0.3))

    def rise(u, k):
        return 0.03 * np.abs(k) ** 2.2 * (0.55 + 0.45 * np.sin(u * 15 + 2.2 * np.sign(k))) + 0.012 * u

    def look(s, q):
        x, z = q.p[..., 0] / s.long + 0.5, np.abs(q.p[..., 2])
        r = z / np.maximum(s.half(x), 1e-4)
        n = fbm(q.p, 26, s.seed + 3, 3)
        rib = smooth(0.34, 0.05, r / (1.25 - 0.9 * x))
        col = ramp(r + 0.35 * (n - 0.5), (0.1, (0.93, 0.95, 0.74)), (0.45, (0.72, 0.86, 0.38)), (0.95, (0.4, 0.66, 0.16)))
        col = mix(col, (0.97, 0.97, 0.85), rib * 0.8)
        crimp = noise(np.stack([x * 34, r * 7, q.p[..., 1] * 30], -1), 1.0, s.seed + 9)
        return mix(col, np.asarray(col) * 0.8, smooth(0.5, 0.2, crimp) * smooth(0.3, 0.8, r) * 0.7), 0.34 + 0.2 * (n - 0.5), 0.0, 0.005 * (crimp - 0.5) * smooth(0.15, 0.7, r) + 0.002 * rib
    return Leaf("Lettuce", 0.19, us, hs, rise, look, across=4).food()


def coriander():
    """two leaves of coriander, each in three lobes"""
    us = [0.0, 0.14, 0.3, 0.42, 0.56, 0.7, 0.8, 1.0]
    hs = [0.003, 0.008, 0.03, 0.017, 0.029, 0.02, 0.017, 0.005]
    look = lambda s, q: veined(s, q, ((0.22, 0.46, 0.1), (0.4, 0.64, 0.18)), (0.62, 0.78, 0.36), (0.14, 0.32, 0.07), slant=0.9, count=4.0, rib=0.0022)       # noqa: E731
    rise = lambda u, k: 0.004 + 0.007 * np.abs(k) + 0.012 * np.sin(u * 3.1)     # noqa: E731
    f = Food("Coriander", [Leaf("Coriander", 0.075, us, hs, rise, look, where=turned("y", 24, (0.012, 0, 0.004))).part(),
                           Leaf("CorianderB", 0.066, us, [h * 0.92 for h in hs], rise, look, where=turned([("x", 9), ("y", 152)], 0, (-0.03, 0.004, -0.008))).part()])
    f.sheet = True
    return f


def nori():
    """a strip of toasted seaweed"""
    def look(s, q):
        n = fbm(q.p, (70, 70, 26), s.seed + 1, 3)
        return mix((0.035, 0.055, 0.04), (0.1, 0.15, 0.085), smooth(0.35, 0.75, n)), 0.36 + 0.2 * (n - 0.5), 0.0, 0.0016 * (n - 0.5)
    return Leaf("Nori", 0.118, np.linspace(0, 1, 5), [0.031] * 5, lambda u, k: 0.006 * np.sin(u * 5 + 0.4) + 0.002 * k, look, across=2).food()


# =====================================================================
# Its heaps and dabs
# =====================================================================

def fibres(s, q, f, thin=0.2):
    """something grated: short wet fibres every way"""
    w = 0.014 * np.stack([fbm(q.p, 30, s.seed + 41 + k, 2) - 0.5 for k in range(3)], -1)
    p = askew(q.p + w)
    a = fbm(p * np.asarray((1, thin, 1), F32), f, s.seed + 5, 2)
    b = fbm(p * np.asarray((thin, 1, 1), F32), f, s.seed + 6, 2)
    return np.maximum(a, b)


def bits(q, f, seed, long=0.5):
    """something grated: little wet bits lying every way, one against another: how far up on its bit each point is (0 between them .. 1), its own number"""
    p = q.p + 0.012 * np.stack([fbm(q.p, 26, seed + 31 + k, 2) - 0.5 for k in range(3)], -1)
    # (three lots of them, each drawn out its own way; whichever stands highest there is what's seen)
    top, who = np.zeros(q.u.shape, F32), np.zeros(q.u.shape, F32)
    for k, way in enumerate(((long, 1, 1), (1, 1, long), (1, long, 1))):
        d, _, n = cells(askew(p) * np.asarray(way, F32), f, seed + 7 * k)
        h = np.sqrt(np.clip(1 - (d / 0.82) ** 2, 0, 1)) * (0.72 + 0.28 * n)
        top, who = np.where(h > top, h, top), np.where(h > top, n, who)
    return top, who


def daikon(name="Daikon", size=(0.096, 0.088, 0.054), soy=True, peak=0.36):
    """grated daikon (大根おろし), squeezed into a peaked heap: small wet bits, white on their backs and glassy grey between; soy run into its
    top (`soy`), the more the browner, bled out pale among them"""
    def look(s, q):
        h, who = bits(q, 168, s.seed)
        n = fbm(askew(q.p), 31, s.seed + 12, 3)
        col = ramp(h, (0.1, (0.66, 0.74, 0.69)), (0.5, (0.88, 0.92, 0.885)), (0.85, (0.99, 0.995, 0.975)))
        r = np.hypot(q.p[..., 0] - 0.004, q.p[..., 2] - 0.002) / (s.l / 2)
        wet = smooth(0.72, 0.2, r + 0.95 * (n - 0.5) + 0.16 * (h - 0.6)) * smooth(0.1, 0.5, q.p[..., 1] / s.h) * F32(soy)
        run = ramp(wet, (0.0, (1.0, 1.0, 0.98)), (0.25, (0.98, 0.87, 0.66)), (0.6, (0.82, 0.56, 0.28)), (1.0, (0.55, 0.29, 0.11)))
        col = col * run * (0.93 + 0.07 * who)[..., None]
        return col, 0.24 + 0.2 * (1 - h) - 0.08 * wet, 0.0, 0.0065 * (h - 0.5) + 0.009 * (n - 0.5)
    return Heap(name, *size, look, lump=0.26, peak=peak, f=2.2).food()


def ginger_paste():
    """grated ginger (おろし生姜)"""
    def look(s, q):
        g = fibres(s, q, 74)
        return mix((0.76, 0.62, 0.28), (0.98, 0.9, 0.6), smooth(0.34, 0.66, g)), 0.32 + 0.2 * (g - 0.5), 0.0, 0.006 * (g - 0.5) + 0.004 * (fbm(q.p, 30, s.seed + 9, 2) - 0.5)
    return Heap("GingerPaste", 0.052, 0.046, 0.026, look, n=(2, 2), lump=0.2, peak=0.3).food()


def shreds(s, q, f, count=6):
    """something cut in shreds, heaped: threads one over another every way; how high each point stands, its thread's own number, how near its
    thread's edge it is"""
    top, who, rim = np.zeros(q.u.shape, F32), np.full(q.u.shape, 0.5, F32), np.zeros(q.u.shape, F32)
    r = np.random.RandomState(s.seed + 77)
    for k in range(count):
        a, tilt = r.rand() * math.pi, (r.rand() - 0.5) * 0.9
        d = np.asarray((math.cos(a), tilt, math.sin(a)), F32)
        e = unit(np.cross(d, unit(np.asarray((r.rand() - 0.5, 1.0, r.rand() - 0.5), F32))))
        along = (q.p * d).sum(-1)
        c = (q.p * e).sum(-1) * f + 0.02 * f * (noise(q.p, 14, s.seed + 11 * k) - 0.5) + 7 * k
        i = np.floor(c)
        x = np.abs(c - i - 0.5) * 2
        own = noise(np.stack([i * 3.7 + k, np.full_like(i, k * 1.9), np.zeros_like(i)], -1), 1.0, s.seed + 3)
        # (only where it runs along the heap's face: across it, a thread's a blot)
        there = noise(np.stack([i * 5.3, along * 13 + 3 * k, np.full_like(i, k)], -1), 1.0, s.seed + 5 + k) + (0.0 if k else 0.3) - 0.5 * smooth(0.45, 0.8, np.abs((q.n * e).sum(-1)))
        # (each layer laid over those before it, its threads' edges soft: a hard one shows the picture's own squares)
        on = smooth(0.98, 0.86, x) * smooth(0.5, 0.54, there)
        h = 0.1 * k / count + 0.75 * np.sqrt(np.clip(1 - x * x, 0, 1)) + 0.3 * own
        top, who, rim = mix(top, h, on), mix(who, own, on), mix(rim, x, on)
    return np.clip(top, 0, 1.2), who, rim


def cabbage():
    """cabbage in shreds (千切りキャベツ), heaped"""
    def look(s, q):
        h, who, rim = shreds(s, q, 92, 14)
        col = ramp(who, (0.25, (0.97, 0.985, 0.88)), (0.5, (0.88, 0.94, 0.66)), (0.72, (0.66, 0.83, 0.36)))
        col = mix((0.42, 0.55, 0.2), col, smooth(0.0, 0.6, h))
        return col, 0.34 + 0.15 * who, 0.0, 0.0075 * (h - 0.5)
    return Heap("Cabbage", 0.152, 0.112, 0.062, look, n=(4, 3), lump=0.24, f=2.1).food()


def grains(q, f, seed, of):
    """a heap of grains: each its own colour out of `of` ((share, colour) one after another, up to 1)"""
    d1, d2, who = cells(q.p, f, seed)
    col = np.broadcast_to(np.asarray(of[-1][1], F32), who.shape + (3,)).copy()
    for share, c in reversed(of[:-1]):
        col = np.where((who < share)[..., None], np.asarray(c, F32), col)
    round_ = smooth(0.62, 0.1, d1)
    return col * mix(0.62, 1.06, round_)[..., None], round_, who


def pinches():
    """what's in a pinch by itself: shichimi, salt, black sesame and salt, chopped scallion; and peanut powder with a little sugar"""
    def shichimi(s, q):
        c, r, _ = grains(q, 150, s.seed, ((0.5, (0.76, 0.14, 0.05)), (0.68, (0.9, 0.45, 0.08)), (0.8, (0.09, 0.07, 0.06)), (0.9, (0.9, 0.78, 0.5)), (1.0, (0.36, 0.46, 0.14))))
        return c, 0.75, 0.0, 0.0042 * r

    def salt(s, q):
        # (coarse sea salt: crystals each its own bit of light, some grey, some catching the lamp, shaded down between them)
        d1, d2, who = cells(q.p, 205, s.seed)
        face = smooth(0.0, 0.34, d2 - d1)
        col = mix((0.76, 0.73, 0.72), mix((0.88, 0.88, 0.89), (1.0, 1.0, 1.0), smooth(0.2, 0.7, who)), face)
        return col, 0.55 - 0.35 * (who > 0.75), 0.0, 0.004 * face * (0.3 + 0.7 * who)

    def sesame(s, q):
        c, r, _ = grains(q, 120, s.seed, ((0.62, (0.085, 0.07, 0.065)), (0.78, (0.24, 0.18, 0.14)), (1.0, (0.98, 0.98, 0.96))))
        return c, 0.5, 0.0, 0.0048 * r

    def powder(s, q):
        c, r, who = grains(q, 170, s.seed, ((0.62, (0.88, 0.69, 0.42)), (0.84, (0.94, 0.79, 0.53)), (0.93, (0.74, 0.5, 0.26)), (1.0, (0.99, 0.95, 0.86))))
        return mix(c, (0.9, 0.72, 0.45), 0.55 * (who < 0.84)), 0.85, 0.0, 0.0022 * r + 0.006 * (fbm(q.p, 26, s.seed + 3, 3) - 0.5)

    def scallion(s, q):
        d1, d2, who = cells(q.p, 84, s.seed)
        ring = np.exp(-((d1 - 0.33) / 0.13) ** 2)
        col = mix((0.45, 0.62, 0.2), mix((0.2, 0.46, 0.1), (0.62, 0.8, 0.34), who), ring)
        col = mix(col, (0.93, 0.96, 0.78), smooth(0.2, 0.05, d1) * 0.75)
        return mix(col, (0.12, 0.26, 0.06), smooth(0.1, 0.0, d2 - d1) * 0.7), 0.35, 0.0, 0.0062 * ring - 0.004 * smooth(0.12, 0.0, d2 - d1)
    return [Heap("Shichimi", 0.05, 0.044, 0.014, shichimi, n=(2, 2), peak=0.6, lump=0.12, power=2.0),
            Heap("Salt", 0.054, 0.05, 0.04, salt, n=(2, 2), peak=1.0, lump=0.12, power=2.0, rings=2),
            Heap("Sesame", 0.054, 0.046, 0.016, sesame, n=(2, 2), peak=0.6, lump=0.12, power=2.0),
            Heap("Powder", 0.118, 0.088, 0.028, powder, n=(3, 3), peak=0.5, lump=0.16, power=2.0),
            Heap("Scallion", 0.05, 0.045, 0.018, scallion, n=(2, 2), peak=0.35, lump=0.2)]


def dabs():
    """what's squeezed or spread: mustard, mayonnaise under a little shichimi, a pat of butter as it melts, a tuft of parsley"""
    def mustard(s, q):
        n = fbm(q.p, 34, s.seed + 1, 3)
        return mix((0.8, 0.52, 0.06), (0.95, 0.74, 0.18), smooth(0.3, 0.7, n)), 0.28, 0.0, 0.005 * (fbm(q.p, (22, 40, 60), s.seed + 2, 3) - 0.5)

    def mayo(s, q):
        a, r = np.arctan2(q.p[..., 2], q.p[..., 0]), np.hypot(q.p[..., 0], q.p[..., 2]) / (s.l / 2)
        turn = np.cos((r * 2.6 - a / TAU) * TAU)
        d1, _, who = cells(q.p, 120, s.seed + 5)
        fleck = smooth(0.36, 0.24, d1) * (who > 0.62) * smooth(0.95, 0.3, r) * smooth(0.25, 0.6, q.p[..., 1] / s.h)
        col = mix((0.97, 0.87, 0.62), (1.0, 0.965, 0.84), smooth(-0.6, 0.6, turn))
        return mix(col, mix((0.78, 0.14, 0.05), (0.32, 0.4, 0.12), who > 0.9), fleck), 0.2 + 0.5 * fleck, 0.0, 0.0052 * turn * smooth(1.1, 0.7, r) + 0.0015 * fleck

    def butter(s, q):
        n = fbm(q.p, 26, s.seed + 1, 3)
        d1, _, who = cells(q.p, 105, s.seed + 5)
        fleck = smooth(0.4, 0.26, d1) * (who > 0.8) * smooth(0.5, 0.9, q.n[..., 1])
        return mix(mix((0.99, 0.85, 0.42), (1.0, 0.93, 0.64), smooth(0.25, 0.75, n)), (0.26, 0.48, 0.12), fleck), 0.16 + 0.4 * fleck, 0.0, 0.0022 * (n - 0.5) + 0.0012 * fleck

    def parsley(s, q):
        d1, d2, who = cells(q.p + 0.008 * (fbm(q.p, 60, s.seed + 9, 2) - 0.5)[..., None], 96, s.seed)
        n = fbm(q.p, 40, s.seed + 3, 3)
        frill = smooth(0.0, 0.5, d2 - d1)
        col = mix((0.1, 0.27, 0.05), mix((0.24, 0.5, 0.1), (0.46, 0.7, 0.22), who), frill)
        return mix(col, (0.66, 0.84, 0.36), smooth(0.35, 0.05, d1) * 0.45), 0.55, 0.0, 0.0085 * frill + 0.007 * (n - 0.5)

    def pat(c, s=None):
        t = np.clip((c[..., 1] + 1) / 2, 0, 1)
        q = squircle(c, 6.0)
        run = 1 + 0.42 * smooth(0.5, 0.0, t) * (1 + 0.25 * np.sin(np.arctan2(q[..., 2], q[..., 0]) * 3 + 1))
        return xyz(q[..., 0] * 0.024 * run, t * 0.024 * (1 - 0.06 * (q[..., 0] + q[..., 2])), q[..., 2] * 0.024 * run)
    b = Heap("Butter", 0.048, 0.048, 0.024, butter, n=(2, 2))
    b.shape = pat
    return [Heap("Mustard", 0.05, 0.04, 0.019, mustard, n=(3, 2), lump=0.12, tail=0.5), Heap("Mayo", 0.074, 0.068, 0.03, mayo, lump=0.08, peak=0.25), b,
            Heap("Parsley", 0.066, 0.054, 0.036, parsley, n=(3, 2), lump=0.34, f=2.6)]


def bonito():
    """bonito shavings (鰹節): a loose, light heap of them, the ones on top lying across it every way, waved and curled up at an end, none out
    past its side (four of them standing up out of it and off all round made a starfish of it)"""
    L_, W_, H_ = 0.108, 0.09, 0.034

    def flake(s, q):
        h, who, rim = shreds(s, q, 30, 12)
        n = fbm(q.p, 60, s.seed + 3, 3)
        col = ramp(who + 0.35 * (n - 0.5), (0.3, (0.78, 0.5, 0.38)), (0.48, (0.95, 0.74, 0.59)), (0.68, (1.0, 0.9, 0.78)))
        col = mix(col, (0.6, 0.33, 0.24), smooth(0.66, 0.95, rim) * 0.6)
        return mix((0.52, 0.29, 0.2), col, smooth(0.0, 0.35, h)), 0.5, 0.0, 0.009 * (h - 0.5) + 0.002 * (n - 0.5)

    def shaving(s, q):
        # (one of them by itself: thin enough to glow, its grain down its length, its skin's side a red-brown edge)
        n = fbm(q.p, (26, 60, 110), s.seed + 3, 3)
        col = ramp(n, (0.3, (0.9, 0.62, 0.48)), (0.5, (1.0, 0.82, 0.68)), (0.7, (1.0, 0.94, 0.85)))
        edge = q.u + 0.05 * (noise(q.p, 90, s.seed) - 0.5)
        return mix(col, (0.62, 0.32, 0.22), smooth(0.8, 0.95, edge) * 0.8 + smooth(0.1, 0.02, edge) * 0.35), 0.42, 0.0, 0.0016 * (n - 0.5)
    heap = Heap("Bonito", L_, W_, H_, flake, lump=0.24, f=2.8)
    parts = [heap.part()]
    # (each: its middle on the heap, which way it lies, how long and broad, its waves and where they begin, how far it's curled up at its end)
    for k, (x, z, turn, long, wide, waves, at, up) in enumerate((
            (-0.012, 0.02, 14, 0.07, 0.03, 1.3, 0.2, 0.008), (0.014, -0.016, -28, 0.07, 0.033, 1.2, 2.2, 0.011),
            (-0.02, -0.012, 62, 0.058, 0.028, 1.1, 4.0, 0.014), (0.022, 0.014, 98, 0.054, 0.027, 1.2, 1.0, 0.016),
            (0.0, 0.0, 142, 0.062, 0.03, 1.3, 3.0, 0.012))):
        c, s_ = math.cos(math.radians(turn)), math.sin(math.radians(turn))

        def front(u, v, x=x, z=z, c=c, s_=s_, long=long, wide=wide, waves=waves, at=at, up=up, k=k):
            a = (v - 0.5) * long
            b = (u - 0.5) * wide * (0.7 + 0.3 * np.sin(math.pi * np.clip(0.1 + 0.8 * v, 0, 1))) + 0.004 * np.sin(5 * v + at)
            px, pz = x + a * c + b * s_, z - a * s_ + b * c
            on = np.sqrt(np.clip(1 - (px / (L_ / 2)) ** 2 - (pz / (W_ / 2)) ** 2, 0.0, 1))
            wave = np.sin(TAU * waves * v + at + 0.7 * (u - 0.5))
            return xyz(px, on * H_ * 0.92 + 0.004 + 0.0022 * k + 0.0058 * (wave + 1) / 2 + up * smooth(0.72, 1.0, v), pz)
        curl = Heap("Curl", 1, 1, 0.05, shaving, seed=900 + k)
        parts.append(Part(lens(front, lambda u, v: 0.0012 * np.clip(4 * u * (1 - u), 0, 1) ** 0.5 * np.clip(4 * v * (1 - v), 0, 1) ** 0.5, 2, 5, "curl"), curl.paint, curl.relief, seed=900 + k, name="curl%d" % k))
    f = Food("Bonito", parts)
    f.line = 0.003      # (finer round what's as thin as this)
    return f


# =====================================================================
# Its citrus, its pickles
# =====================================================================

def segments(q, r, a, seed, n, pith, flesh, line):
    """a citrus fruit cut across: its segments, the skins between, the white under its rind"""
    s = a / TAU * n + 0.12 * np.sin(a * 2 + seed)
    d = np.abs(s - np.round(s)) / n * TAU * r
    skin = np.maximum(smooth(0.055, 0.015, d), smooth(0.14, 0.05, r))
    sac = noise(np.stack([np.cos(a) * r * 6, np.sin(a) * r * 6, r * 2], -1), 2.2, seed + 3)
    col = mix(flesh[0], flesh[1], smooth(0.25, 0.75, sac))
    col = mix(col, line, skin * 0.8)
    on = smooth(0.8, 0.86, r + 0.02 * np.sin(s * TAU))
    return mix(col, pith, on), skin, on, sac


def sudachi():
    """half a sudachi (酢橘), its cut face up"""
    r, h, seed = 0.034, 0.031, crc("Sudachi")
    pts = [(r * math.sin(b) ** 0.9, h * 0.93 * (1 - math.cos(b))) for b in np.linspace(0, math.pi / 2, 14)]
    pts += [(r - 0.0035 * (1 - math.cos(b)), h * 0.93 + 0.07 * h * math.sin(b)) for b in np.linspace(0, math.pi / 2, 6)[1:]] + [(r * k, h) for k in np.linspace(0.85, 0, 8)]
    lathe = Lathe(pts, n=12, side=0.022)

    def look(q):
        rad, a = np.hypot(q.p[..., 0], q.p[..., 2]) / r, np.arctan2(q.p[..., 2], q.p[..., 0])
        top = smooth(0.6, 0.85, q.n[..., 1]) * smooth(0.7, 0.9, q.p[..., 1] / h)
        cut, skin, on, sac = segments(q, rad, a, seed, 10, (0.95, 0.97, 0.8), ((0.78, 0.86, 0.36), (0.93, 0.95, 0.6)), (0.97, 0.98, 0.84))
        d1, _, who = cells(q.p, 105, seed + 5)
        n = fbm(q.p, 26, seed + 7, 3)
        rind = mix(mix((0.16, 0.38, 0.06), (0.32, 0.54, 0.11), smooth(0.3, 0.75, n)), (0.5, 0.66, 0.22), smooth(0.3, 0.1, d1) * 0.4)
        cut = mix(cut, (0.3, 0.52, 0.12), smooth(0.93, 0.985, rad))
        return mix(rind, cut, top), mix(0.3, 0.2 + 0.25 * on, top), mix(-0.0016 * smooth(0.35, 0.1, d1), 0.002 * skin + 0.0012 * (sac - 0.5) + 0.0016 * on, top)

    def paint(q):
        c, rough, _ = look(q)
        return finish(q, c, warm=(0.5, 0.55, 0.25), hollow=0.45), rough, np.zeros(q.u.shape, F32), np.clip(q.cav, 0, 1)
    return Food("Sudachi", [Part(lathe.patches(), paint, lambda q: look(q)[2], seed=seed, name="half")])


def lemon():
    """a wedge of lemon, a sixth of one, lying on a cut face"""
    R, L, half, seed = 0.058, 0.118, math.radians(33), crc("Lemon")
    r = lambda u: np.maximum(R * (1 - np.abs(2 * np.clip(u, 0, 1) - 1) ** 2.3) ** 0.62, 0.0095)       # noqa: E731
    us = [0, 0.1, 0.27, 0.5, 0.73, 0.9, 1]
    x = lambda u: (u - 0.5) * L                                                                                 # noqa: E731

    def on(u, v, th):
        return xyz(x(u), -v * r(u) * np.cos(th), v * r(u) * np.sin(th))
    faces = [Patch(lambda u, v: on(u, 1 - v, half), us, (0, 0.42, 1), "cutA"), Patch(lambda u, v: on(u, v, -half), us, (0, 0.58, 1), "cutB"),
             Patch(lambda u, v: on(u, np.ones_like(v), half * (2 * v - 1)), us, (0, 0.5, 1), "rind")]

    def look(q):
        u = q.p[..., 0] / L + 0.5
        rad = np.hypot(q.p[..., 1], q.p[..., 2]) / r(u)
        n = fbm(q.p, 30, seed + 7, 3)
        if q.tag == "rind":
            d1, _, _ = cells(q.p, 88, seed + 5)
            col = mix(mix((0.96, 0.7, 0.06), (1.0, 0.84, 0.2), smooth(0.3, 0.75, n)), (0.88, 0.6, 0.04), smooth(0.3, 0.1, d1) * 0.5)
            return col, 0.3 + 0.0 * n, -0.002 * smooth(0.36, 0.1, d1)
        # (cut down its length: its juice sacs run out from its core, a white core, white under its rind)
        way = seed + (3 if q.tag == "cutA" else 4)
        run = u * 64 + 26 * (rad - 0.4) * (u - 0.5) + 1.5 * (noise(q.p, 40, way + 7) - 0.5)
        sac = 0.65 * noise(np.stack([run, rad * 2.6 + 0.7 * np.floor(run * 0.5), np.zeros_like(u)], -1), 1.0, way) + 0.35 * noise(np.stack([run * 2.3, rad * 5, np.ones_like(u)], -1), 1.0, way)
        col = mix((0.99, 0.82, 0.34), (1.0, 0.96, 0.66), smooth(0.3, 0.7, sac))
        pith = np.maximum(smooth(0.82, 0.88, rad), smooth(0.13, 0.05, rad))
        col = mix(col, (1.0, 0.98, 0.88), pith)
        return mix(col, (0.99, 0.8, 0.14), smooth(0.945, 0.985, rad)), 0.17 + 0.3 * pith, 0.003 * (sac - 0.5) * (1 - pith) + 0.0014 * pith

    def paint(q):
        c, rough, _ = look(q)
        return finish(q, c, warm=(0.8, 0.6, 0.2), hollow=0.4), np.broadcast_to(np.asarray(rough, F32), q.u.shape), np.zeros(q.u.shape, F32), np.clip(q.cav, 0, 1)
    # (rolled over onto a cut face, the other up to its customer: its core at the back)
    roll = turned("x", 90 - math.degrees(half) - 4)
    low = min(float((p.at(p.uv[:, 0], p.uv[:, 1]) @ roll[:3, :3].T)[:, 1].min()) for p in faces)
    roll[1, 3] = -low
    return Food("Lemon", [Part(faces, paint, lambda q: look(q)[2], where=roll, seed=seed, name="wedge")])


def shoot(name, t0, long):
    """a pickled ginger shoot (はじかみ): white at its foot, a clear pink where it swells, fading up its stem; `t0` where along it it begins (what's
    left of one: its stem)"""
    seed = crc("Ginger")
    line = lambda t: xyz((t - 0.5) * long, 0.0115 - 0.003 * t + 0.012 * t * t, 0.016 * np.sin(t * 2.6) - 0.009)     # noqa: E731
    stout = lambda t: np.interp(t0 + (1 - t0) * np.asarray(t), (0, 0.06, 0.2, 0.4, 1), (0.0095, 0.0125, 0.0118, 0.0078, 0.006)).astype(F32)       # noqa: E731

    def paint(q):
        t = t0 + (1 - t0) * np.clip(q.p[..., 0] / long + 0.5, 0, 1)
        n = fbm(q.p, (18, 60, 60), seed + 1, 3)
        col = ramp(t + 0.07 * (n - 0.5), (0.02, (0.98, 0.9, 0.8)), (0.12, (0.97, 0.62, 0.6)), (0.26, (0.89, 0.27, 0.36)), (0.44, (0.96, 0.62, 0.62)), (0.66, (0.99, 0.9, 0.84)), (0.95, (0.86, 0.91, 0.66)))
        ring = np.exp(-((np.mod(t * 9, 1) - 0.5) / 0.07) ** 2) * smooth(0.36, 0.3, t)
        return finish(q, mix(col, np.asarray(col) * 0.82, ring * 0.7), warm=(0.8, 0.4, 0.4), hollow=0.4), 0.22 + 0.2 * (n - 0.5), np.zeros(q.u.shape, F32), np.clip(q.cav, 0, 1)
    return Food(name, [Part(tube(line, stout, 4, side=0.034, blunt=(2.4, 2.2)), paint, lambda q: 0.0016 * (fbm(q.p, (14, 70, 70), seed + 5, 2) - 0.5), seed=seed, name="shoot")])


def takuan():
    """pickled daikon (沢庵): three half rounds, one leaning on the next"""
    R, thick, seed = 0.046, 0.013, crc("Takuan")

    def shape(c):
        t = (c[..., 1] + 1) / 2
        k = (np.clip(c[..., 2], -1.2, 1) + 1) / 2
        b = k * math.radians(60)
        s = 1 - 0.1 * np.abs(2 * t - 1) ** 3
        return xyz(c[..., 0] * R * np.cos(b) * s, t * thick, (np.sin(b) * R + 0.16 * R * (1 - c[..., 0] ** 2) * k * k) * s - 0.4 * R)

    def look(q):
        z = q.p[..., 2] + 0.4 * R
        r = np.hypot(q.p[..., 0], z) / R
        a = np.arctan2(z, q.p[..., 0])
        thread = noise(np.stack([np.cos(a) * 12, np.sin(a) * 12, r * 1.4], -1), 1.4, seed + 3)
        n = fbm(q.p, 26, q.seed + 5, 3)
        col = mix((0.94, 0.7, 0.1), (1.0, 0.86, 0.3), smooth(0.25, 0.75, n))
        col = mix(col, (1.0, 0.93, 0.56), thread * 0.4 * smooth(0.2, 0.6, r))
        col = mix(col, (0.86, 0.58, 0.06), np.exp(-((r - 0.86) / 0.035) ** 2) * 0.55)
        return col, 0.24 + 0.2 * (n - 0.5), 0.0014 * thread

    def paint(q):
        c, rough, _ = look(q)
        return finish(q, c, warm=(0.8, 0.5, 0.1), hollow=0.4), rough, np.zeros(q.u.shape, F32), np.clip(q.cav, 0, 1)
    parts = []
    for k in range(3):
        patches = [p for p in cushion(shape, 2, 1, 2) if not p.tag.endswith("-y")]
        # (each lying up on the one before it)
        m = turned([("x", 4 - 3 * k), ("z", 0 if k == 0 else 17), ("y", -9 + 8 * k)], 0, (-0.04 + 0.041 * k, 0.0 if k == 0 else 0.0135, 0.004 * (k % 2)))
        parts.append(Part(patches, paint, lambda q: look(q)[2], where=m, seed=seed + k, name="slice%d" % k))
    return Food("Takuan", parts)


def ink():
    """the ink's own spot of the picture, all of it quite without a shine (its roughness 1, which no food's is: roasting/foodLook goes by that): dark
    on its one side for the lines round a thing (they look in at it), darker on its other for what lies flat under one, lit from above"""
    dark = lambda q: (mix((0.2, 0.135, 0.1), (0.1, 0.064, 0.045), smooth(0.45, 0.55, q.u)), np.full(q.u.shape, 1.0, F32), np.zeros(q.u.shape, F32), np.zeros(q.u.shape, F32))   # noqa: E731
    return Food("Ink", [Part([Patch(lambda u, v: xyz((u - 0.5) * 0.02, 0.0, (0.5 - v) * 0.012), (0, 1), (0, 1), "ink")], dark, None, name="ink")])


def spots(food):
    """where on the picture its two darks are"""
    uv = [tuple(d.uv) for d in food.me.uv_layers[0].data]
    pts, at = {i: uv[k] for k, i in enumerate(l.vertex_index for l in food.me.loops)}, food.me.vertices
    side = lambda s: [pts[i] for i in pts if (at[i].co.x > 0) == s]          # noqa: E731
    a, b = (np.mean(np.asarray(side(s)), axis=0) for s in (False, True))
    return tuple(a + (b - a) * 0.2), tuple(a + (b - a) * 0.8)


def everything():
    return [shiso(), sasa(), lettuce(), coriander(), nori(), daikon(), ginger_paste(), cabbage(), *[h.food() for h in pinches()], *[h.food() for h in dabs()], bonito(),
            sudachi(), lemon(), shoot("Ginger", 0.0, 0.232), shoot("GingerRest", 0.42, 0.13), takuan(), ink()]


# =====================================================================
# Their ink, and out
# =====================================================================

def longest(vs):
    """how long the worse of a four-cornered face's two halves is to its height, cut from its first corner to its third (glTF's way)"""
    worst = 0.0
    for a, b, c in ((vs[0], vs[1], vs[2]), (vs[0], vs[2], vs[3])):
        e = (b.co - a.co, c.co - b.co, a.co - c.co)
        worst = max(worst, max(x.length_squared for x in e) / max(e[0].cross(e[2]).length, 1e-12))
    return worst


def inked(me, spot, sheet, ink=INK, under=0.0042, unseen=None, footed=True):
    """a thing's ink put into its mesh: its own faces again, a line's width out and turned about (a leaf's: a little wider, under it), and where
    it's open below, a line round its foot flat on the plate; every corner on one of the picture's two darks (`spot`: `spots`). (A small thing's
    line is finer: as heavy as a big one's round a pinch of salt, it was all there was to see of it.) `unseen(face)`: none round this one;
    `footed`: it stands on something flat (no line round the foot of what stands in a bowl)"""
    import bmesh

    def cut(vs, always):
        """a face's corners from the one it's best cut in two from (its own way kept, unless that leaves a long thin one)"""
        if len(vs) != 4 or (not always and longest(vs) < 8):
            return vs
        return min((vs, vs[1:] + vs[:1]), key=longest)
    bm = bmesh.new()
    bm.from_mesh(me)
    at = np.asarray([v.co[:2] for v in bm.verts])
    width = ink * float(np.clip((at.max(0) - at.min(0)).max() / 0.09, 0.6, 1.0))
    uv = bm.loops.layers.uv.active
    bm.normal_update()

    def aside(v):
        """out from the rim at one of its corners, flat; nothing off it"""
        d = np.zeros(3)
        for e in v.link_edges:
            if not e.is_boundary:
                continue
            f = e.link_faces[0]
            a, b = e.verts
            n = np.asarray((b.co.y - a.co.y, a.co.x - b.co.x, 0.0))
            # (away from the face it's the edge of; from a thing's side that's upright, or leans out over its foot as a plate's does, the way that looks)
            side = np.asarray((f.normal.x, f.normal.y, 0.0))
            n = n if n @ (side if not sheet and (side @ side > 0.09 or f.normal.z < -0.02) else np.asarray(a.co - f.calc_center_median())) > 0 else -n
            d += n / max(np.linalg.norm(n), 1e-9)
        k = np.linalg.norm(d)
        # (as far out as keeps its width at a corner, a tooth's point no more than twice it)
        return d / k * min(2.0, 2.0 / k) * width if k > 1e-6 else d
    was, own = list(bm.verts), list(bm.faces)
    foot = [(e, e.link_faces[0]) for e in bm.edges if e.is_boundary] if footed and not sheet else []
    off = {v: aside(v) for v in was} if sheet or foot else {}
    out = {}
    for v in was:
        # (a leaf's goes on along the leaf's own slope at its edge: level, it went down into a plate's side)
        slope = (v.normal.x * off[v][0] + v.normal.y * off[v][1]) / max(v.normal.z, 0.4) if sheet else 0.0
        co = (v.co.x + off[v][0], v.co.y + off[v][1], v.co.z - under - slope) if sheet else v.co + v.normal * width
        out[v] = bm.verts.new(co)
    ring = {}
    for e, f in foot:
        for v in e.verts:
            if v not in ring:
                # (a hair over the plate; its inner edge in under the thing itself)
                ring[v] = [bm.verts.new((v.co.x + off[v][0] * k, v.co.y + off[v][1] * k, max(v.co.z, 0.0) + 0.003)) for k in (-0.35, 1.0)]
    for e, f in foot:
        a, b = e.verts
        g = bm.faces.new(cut([ring[a][0], ring[a][1], ring[b][1], ring[b][0]], True))
        g.normal_update()
        if g.normal.z < 0:
            g.normal_flip()
        g.smooth = True
        for lp in g.loops:
            lp[uv].uv = spot[1]
    for f in own:
        if unseen and unseen(f):
            continue
        # (turned about from the same first corner: cut in two the same way as its own)
        vs = [out[v] for v in f.verts]
        g = bm.faces.new(cut(vs if sheet else [vs[0], *vs[:0:-1]], sheet))
        g.smooth = True
        g.material_index = f.material_index
        for lp in g.loops:
            lp[uv].uv = spot[1 if sheet else 0]
    if unseen:
        bmesh.ops.delete(bm, geom=[v for v in out.values() if not v.link_faces], context="VERTS")
    bm.to_mesh(me)
    bm.free()


def main(argv):
    import bpy
    import foodkit as K
    look = argv[0] == "look"
    out = argv[1] if look else argv[0]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    foods = everything()
    page = K.Page("Garnish", foods, 1024).bake(ao_samples=32, ao_dist=0.05)
    for f in foods:
        K.stats(f)
    if look:
        import foodlook
        os.makedirs(out, exist_ok=True)
        foodlook.dump(foods, page, out)
        for nm, arr in (("colour", page.colour), ("normal", page.normal), ("mask", page.mask)):
            foodlook.png(os.path.join(out, nm + ".png"), arr[::-1])
        print("GARNISH_LOOK")
        return
    from common import export_dish
    from mathutils import Matrix
    pics = (K.to_image("T_Garnish", page.colour), K.to_image("T_Garnish_N", page.normal, data=True), K.to_image("T_Garnish_M", K.half(page.mask), data=True))
    mat = K.material("Garnish", *pics)
    spot = spots(foods[-1])
    root = bpy.data.objects.new("GarnishRoot", None)
    bpy.context.collection.objects.link(root)
    parts = []
    for k, f in enumerate(foods[:-1]):
        # (the kit's Y up is Z here)
        f.me.transform(Matrix.Rotation(math.pi / 2, 4, "X"))
        while f.me.color_attributes:
            f.me.color_attributes.remove(f.me.color_attributes[0])
        f.me.materials.append(mat)
        n = len(f.me.polygons)
        inked(f.me, spot, getattr(f, "sheet", False), getattr(f, "line", INK))
        o = bpy.data.objects.new(f.name, f.me)
        bpy.context.collection.objects.link(o)
        o.parent = root
        parts.append(o)
        print("GARNISH %-12s %3d faces, %3d with its ink" % (f.name, n, len(f.me.polygons)))
    export_dish(root, [*parts, root], os.path.join(out, "public", "models", "garnish.glb"), os.path.join(out, "blender", "garnish.blend"), ladder=False)
    print("GARNISH_DONE")


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1:])
