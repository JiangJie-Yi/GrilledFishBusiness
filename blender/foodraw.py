"""The raw vegetables of the row at the cook's left (item 1834, the owner's 「老闆左邊那一排蔬果區，也請做得飽滿一些，現在看起來都還太虛」): the
potatoes, sweet potatoes and onions in their sacks, the summer vegetables and the burdock in their crates, the greens in the basket. Made with
the kit the grill's food is made with (foodkit.py: even quads of the same density, the skin worked out at every texel, its normals and its shade
baked), one picture for all of them ("Produce"), so whatever's in a container is one draw; blender/produce.py lets them fall into the sacks,
the crates and the basket and exports them.

    blender -b --factory-startup --python blender/foodraw.py -- <out dir> <names, commas between, or Produce>

draws them by themselves, to look at while they're made.

Sizes in the room's units (a metre each), the same in every container: a potato 17 cm long beside a tomato 12 across, some three quarters of what
each is on the grill. A long thing stands along its own Y, its stalk's end up.
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from foodkit import (F32, SIDE, TAU, Food, Lathe, Part, cells, crc, cushion, curve, fbm, finish, lens, loft, mix, noise, ramp, round_rod, smooth,  # noqa: E402
                     squircle, tube, turned, unit, xyz)


# =====================================================================
# What the field and the washing leave on them
# =====================================================================

def soil(q, seed, much=0.5, f=11.0):
    """earth dried on it, in patches: how much of each point's under it, and how it stands"""
    n = fbm(q.p, f, seed + 51, 4)
    k = smooth(0.66 - 0.2 * much, 0.74 - 0.16 * much, n)
    return k, k * (0.0012 + 0.0022 * (fbm(q.p, 62, seed + 53, 2) - 0.4))


def earth(q, seed):
    """its colour"""
    return mix((0.33, 0.235, 0.15), (0.56, 0.42, 0.28), smooth(0.3, 0.7, fbm(q.p, 46, seed + 55, 3)))


def drops(q, seed, much=0.26, f=15.0):
    """water standing on it in drops: how far up its drop each point is (0: off them all)"""
    d, _, who = cells(q.p, f, seed + 71, 0.7)
    r = 0.12 + 0.2 * np.mod(who * 7.31, 1.0)
    return np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1)) * (who < much)


def wet(col, rough, h, k):
    """a skin with its drops on it: each clear, a little darker round its rim, smooth as glass"""
    on = smooth(0.0, 0.25, k)
    rim = on * smooth(0.75, 0.3, k)
    col = mix(col, np.asarray(col, F32) * 0.72, rim * 0.8)
    col = mix(col, np.minimum(np.asarray(col, F32) * 1.16 + 0.05, 1), smooth(0.6, 1.0, k) * 0.7)
    return col, mix(rough, 0.12, on), h + 0.0042 * k


class Skin:
    """what each vegetable's painted by: `look(q)` its colour, its roughness and its skin's height at each point"""
    warm, hollow = (0.56, 0.42, 0.28), 0.45

    def relief(self, q):
        return np.asarray(self.look(q)[2], F32)

    def paint(self, q):
        col, rough, _ = self.look(q)
        zero = np.zeros(q.u.shape, F32)
        return finish(q, col, warm=self.warm, hollow=self.hollow), np.clip(rough, 0.12, 0.95), zero, np.clip(q.cav, 0, 1)


class Lump(Skin):
    """a round one: a cube's six faces drawn onto it, `shape(c)`; `grid` how many quads along its sides"""
    grid, even = (3, 3, 3), 1.0

    def part(self):
        return Part(cushion(self.shape, *self.grid, even=self.even), self.paint, self.relief, seed=self.seed, name=self.name)


class Grown(Skin):
    """a long one, about its own Y, its stalk's end up: `stout(t)` how thick it is from its foot (0) to its stalk (1); `girth(a, t)` its girth
    round it (1: a true round); `way(t)` how far its middle's off a straight line (x, z)"""
    n, side, blunt, slim, far = 8, SIDE, (2.2, 2.2), 0.0, (0.74, 0.74)

    def __init__(self, name, long, thick, seed=None):
        self.name, self.L, self.r, self.seed = name, long, thick / 2, crc(name) if seed is None else seed
        self.lathe = Lathe(round_rod(long, thick, self.stout, self.blunt), out=lambda u, y: self.girth(u * TAU, y / long + 0.5), bend=self.bent, n=self.n, side=self.side,
                           rims=False, slim=self.slim)

    def stout(self, t):
        return np.ones_like(t)

    def girth(self, a, t):
        return np.ones_like(a * t)

    def way(self, t):
        return 0 * t, 0 * t

    def bent(self, p):
        x, z = self.way(p[..., 1] / self.L + 0.5)
        return xyz(p[..., 0] + x, p[..., 1], p[..., 2] + z)

    def own(self, q):
        """how far up it each point is, and round it"""
        t = np.clip(q.p[..., 1] / self.L + 0.5, 0, 1)
        x, z = self.way(t)
        return t, np.arctan2(-(q.p[..., 2] - z), q.p[..., 0] - x)

    def patches(self):
        """its quads: as many round it all the way up, its rows as far apart as they're wide, each end's grid out to where it's nearly as stout
        as it gets (or as far as its quads want, if that's sooner)"""
        if self.slim:
            return self.lathe.patches()
        W = np.linspace(0, 1, 2001)
        r = self.lathe.R(W)
        lo, hi = (min(k * float(r.max()), math.sqrt((self.n // 4) ** 2 * self.side ** 2 / math.pi)) for k in self.far)
        a, b = float(W[np.argmax(r >= lo)]), float(1 - W[np.argmax(r[::-1] >= hi)])
        k = max(1, round((b - a) * self.lathe.long / self.side))
        return loft(self.lathe.body, self.n, np.linspace(a, b, k + 1))

    def part(self):
        return Part(self.patches(), self.paint, self.relief, seed=self.seed, name=self.name)


def ring(a, f, t, g, seed, s=1.0):
    """noise wrapped round it, `f` times as fine round as `g` along"""
    return noise(np.stack([np.cos(a) * f, np.sin(a) * f, t * g], -1), s, seed)


def dashes(a, y, g, f, seed, wide, some):
    """short dashes round it, `g` rows of them to a unit of its length `y`, each some 1 / f of a radian long, over `some` (0 to 1) of its cells: 1 along each,
    0 between"""
    d, _, who = cells(np.stack([np.cos(a) * f, np.sin(a) * f, y * g + 0.5 * np.sin(3 * a + 40 * y + seed)], -1), 1.0, seed, 0.9)
    return smooth(wide, 0.3 * wide, d) * (who > some)


def stalk(name, at, long, r, seed, lean=(0.012, 0.004), flare=1.25, green=((0.3, 0.42, 0.14), (0.52, 0.62, 0.26))):
    """a stub of stalk standing up out of it at `at`, cut across"""
    def line(t):
        t = np.asarray(t, F32)
        return xyz(at[0] + lean[0] * t * t, at[1] + long * t, at[2] + lean[1] * t * t)

    def stout(t):
        t = np.asarray(t, F32)
        return r * (flare + (1 - flare) * smooth(0.0, 0.4, t) + 0.12 * smooth(0.7, 1.0, t))

    def paint(q):
        n = noise(q.p, (90, 24, 90), seed + 3)
        end = smooth(0.6, 0.9, q.n[..., 1]) * smooth(0.6, 0.85, (q.p[..., 1] - at[1]) / long)
        col = mix(mix(green[0], green[1], smooth(0.25, 0.75, n)), (0.74, 0.72, 0.46), end)
        return finish(q, col, warm=(0.5, 0.46, 0.28)), 0.5 + 0.2 * (n - 0.5), np.zeros(q.u.shape, F32), q.cav
    return Part(tube(line, stout, n=4, blunt=(8, 5), up=(1, 0, 0), rows=1), paint, lambda q: 0.002 * (noise(q.p, (90, 24, 90), seed + 3) - 0.5), seed=seed, name=name)


# =====================================================================
# The sacks': potatoes, sweet potatoes, onions
# =====================================================================

class Potato(Lump):
    """a potato as it's dug: a few eyes in it, each under its brow; its skin fine, flaking, earth dried in its hollows"""

    def __init__(self, name, half, seed, eyes=8):
        self.name, self.half, self.seed = name, np.asarray(half, F32), seed
        r = np.random.RandomState(seed)
        self.eyes = []
        while len(self.eyes) < eyes:
            e = r.randn(3)
            e /= np.linalg.norm(e)
            if all(e @ o[0] < 0.6 for o in self.eyes):
                self.eyes.append((e.astype(F32), 0.8 + 0.5 * r.rand()))

    def shape(self, c):
        s = squircle(c, 2.15)
        lump = 1 + 0.17 * (fbm(s, 1.35, self.seed, 2) - 0.5)
        return s * self.half * lump[..., None] + xyz(0, 0.01 * s[..., 0] ** 2, 0.008 * np.sin(2.2 * s[..., 0] + self.seed))

    def look(self, q):
        s = unit(q.p / self.half)
        n = fbm(q.p, 13, self.seed + 13, 4)
        eye, brow = np.zeros(n.shape, F32), np.zeros(n.shape, F32)
        for e, k in self.eyes:
            side = unit(np.cross(e, np.asarray((0.3, 0.9, 0.2), F32)))
            up = np.cross(side, e)
            x, y = (s * side).sum(-1) / (0.2 * k), (s * up).sum(-1) / (0.13 * k)
            on = (s @ e) > 0.5
            eye = np.maximum(eye, np.exp(-(x * x + y * y)) * on)
            brow = np.maximum(brow, np.exp(-((np.hypot(x, y) - 1.25) / 0.42) ** 2) * smooth(-0.1, 0.8, y) * on)
        d1, d2, _ = cells(q.p * np.asarray((0.8, 1, 1), F32), 58, self.seed + 21)
        flake = smooth(0.14, 0.02, d2 - d1) * smooth(0.44, 0.7, fbm(q.p, 15, self.seed + 23, 2))
        dot, _, who = cells(q.p, 88, self.seed + 25)
        dot = smooth(0.3, 0.14, dot) * (who > 0.6)
        col = ramp(n, (0.22, (0.66, 0.465, 0.25)), (0.5, (0.82, 0.635, 0.38)), (0.78, (0.93, 0.79, 0.53)))
        col = mix(col, (0.52, 0.35, 0.19), 0.45 * flake)
        col = mix(col, (0.55, 0.38, 0.22), 0.5 * dot)
        col = mix(col, (0.44, 0.28, 0.16), 0.75 * smooth(0.25, 0.9, eye))
        col = mix(col, (0.95, 0.83, 0.6), 0.4 * brow)
        k, up = soil(q, self.seed, 0.5)
        k = np.maximum(k, 0.55 * smooth(0.45, 0.9, eye))
        col = mix(col, earth(q, self.seed), 0.55 * k)
        h = 0.006 * (fbm(q.p, 21, self.seed + 9, 2) - 0.5) - 0.0062 * eye + 0.003 * brow - 0.0006 * flake + up
        return col, 0.62 + 0.25 * k + 0.2 * (n - 0.5), h


class SweetPotato(Grown):
    """a sweet potato: stout in its middle, drawn out to a root at either end, its skin a purple red, its rootlets' scars in rows"""
    n, side, blunt, far = 12, 0.0415, (4.0, 4.0), (0.6, 0.6)

    def __init__(self, name, long, thick, seed, bow):
        self.bow = bow
        super().__init__(name, long, thick, seed)

    def stout(self, t):
        return curve((0, 0.44), (0.05, 0.56), (0.16, 0.82), (0.36, 1.0), (0.58, 1.0), (0.78, 0.86), (0.93, 0.58), (1, 0.42))(t)

    def girth(self, a, t):
        return 1 + 0.05 * np.cos(2 * a + 5 * t + self.seed) + 0.03 * np.cos(3 * a - 8 * t + 2 * self.seed)

    def way(self, t):
        k = 2 * t - 1
        return self.bow * (0.4 - k * k), 0.006 * np.sin(5 * t + self.seed)

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, (15, 9, 15), self.seed + 13, 4)
        thread = ring(a, 5.5, t, 2.2, self.seed + 5, 1.6)
        col = ramp(0.6 * n + 0.4 * thread, (0.25, (0.35, 0.085, 0.155)), (0.5, (0.51, 0.14, 0.23)), (0.75, (0.67, 0.27, 0.33)))
        # (its scars: short dashes round it, each a rootlet's, a little sunk; between them its skin's fine creases)
        scar = dashes(a, t * self.L, 34, 1.5, self.seed + 7, 0.26, 0.72)
        line = dashes(a, t * self.L, 88, 0.9, self.seed + 9, 0.2, 0.66) * smooth(0.36, 0.6, n)
        col = mix(col, (0.3, 0.09, 0.13), np.maximum(0.72 * scar, 0.34 * line))
        tip = np.maximum(smooth(0.12, 0.02, t), smooth(0.9, 0.98, t))
        col = mix(col, (0.55, 0.36, 0.24), tip * 0.8)
        k, up = soil(q, self.seed, 0.34)
        col = mix(col, earth(q, self.seed), 0.7 * k)
        h = 0.005 * (n - 0.5) + 0.0016 * (thread - 0.5) - 0.0038 * scar - 0.0018 * line + up
        return col, 0.42 + 0.35 * k + 0.2 * (n - 0.5) + 0.2 * tip, h


class Onion(Lump):
    """an onion in its skin: papery, copper brown, its veins from its root to its neck, torn here and there down to the paler skin under it; its
    neck dried to a twist, a beard of roots"""

    def __init__(self, name, r, high, seed):
        self.name, self.r, self.high, self.seed = name, r, high, seed

    def shape(self, c):
        s = squircle(c, 2.05)
        rad = np.hypot(s[..., 0], s[..., 2])
        a = np.arctan2(s[..., 2], s[..., 0])
        top = smooth(0.0, 0.5, s[..., 1])
        k = 1 - 0.5 * np.exp(-(rad / 0.42) ** 2) * top + 0.022 * np.cos(2 * a + self.seed)
        y = s[..., 1] * self.high + top * 0.62 * self.r * np.exp(-(rad / 0.4) ** 2) - 0.05 * self.r * np.exp(-(rad / 0.3) ** 2) * (s[..., 1] < 0)
        return xyz(s[..., 0] * k * self.r + top * 0.16 * self.r * np.exp(-(rad / 0.4) ** 2), y, s[..., 2] * k * self.r)

    def look(self, q):
        a = np.arctan2(q.p[..., 2], q.p[..., 0])
        rad, y = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r, q.p[..., 1] / self.high
        n = fbm(q.p, 10, self.seed + 13, 4)
        vein = noise(np.stack([np.cos(a) * 8, np.sin(a) * 8, y * 0.6], -1), 1.7, self.seed + 5)
        fine = noise(np.stack([np.cos(a) * 21, np.sin(a) * 21, y * 1.1], -1), 1.7, self.seed + 6)
        col = ramp(n, (0.22, (0.71, 0.35, 0.12)), (0.5, (0.85, 0.5, 0.2)), (0.78, (0.95, 0.68, 0.34)))
        col = mix(col, (0.55, 0.23, 0.09), 0.62 * smooth(0.6, 0.86, vein) + 0.2 * smooth(0.6, 0.9, fine))
        # (torn: the skin under it paler, clear, faintly green)
        tear = fbm(q.p + 0.02 * vein[..., None], 7.5, self.seed + 31, 3)
        off = smooth(0.605, 0.625, tear) * smooth(0.98, 0.75, np.abs(y))
        edge = np.exp(-((tear - 0.605) / 0.012) ** 2) * smooth(0.98, 0.75, np.abs(y))
        col = mix(col, mix((0.97, 0.83, 0.55), (0.93, 0.7, 0.38), smooth(0.4, 0.8, vein)), off * 0.85)
        col = mix(col, (0.99, 0.88, 0.62), edge * 0.6)
        # (its neck, dry; its roots)
        neck = smooth(1.0, 1.24, y)
        col = mix(col, mix((0.5, 0.34, 0.18), (0.84, 0.68, 0.43), smooth(0.3, 0.7, fine)), neck * 0.9)
        root = smooth(0.34, 0.2, rad) * (y < 0)
        col = mix(col, mix((0.42, 0.33, 0.22), (0.88, 0.79, 0.6), smooth(0.35, 0.65, noise(np.stack([np.cos(a) * 9, np.sin(a) * 9, rad * 3], -1), 1.6, self.seed + 8))), root)
        h = 0.0014 * (0.5 - smooth(0.6, 0.86, vein)) + 0.0007 * (fine - 0.5) - 0.0022 * off + 0.0016 * edge + 0.004 * (fbm(q.p, 12, self.seed + 9, 2) - 0.5)
        return col, 0.26 + 0.12 * (n - 0.5) + 0.4 * np.maximum(neck, root) + 0.05 * off, h + 0.004 * root * (fine - 0.5)


# =====================================================================
# The crates': tomatoes, sweet peppers, aubergines, green peppers; corn, burdock
# =====================================================================

class Tomato(Lump):
    """a big ripe tomato: its skin tight, softly ribbed about its stalk, the star of its calyx on it, washed"""
    grid = (3, 2, 3)

    def __init__(self, name, r, high, seed):
        self.name, self.r, self.high, self.seed = name, r, high, seed

    def shape(self, c):
        s = squircle(c, 2.1)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        rad, a = np.hypot(x, z), np.arctan2(z, x)
        up = smooth(-0.3, 0.7, y)
        k = 1 + 0.035 * np.cos(5 * a + self.seed) * up + 0.02 * np.cos(2 * a + self.seed)
        y = y - 0.2 * np.exp(-(rad / 0.3) ** 2) * (y > 0)
        return xyz(x * k * self.r, y * self.high, z * k * self.r)

    def star(self, q):
        rad, a = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r, np.arctan2(q.p[..., 2], q.p[..., 0])
        k = np.clip(np.cos(5 * a + 1.3 * self.seed + 0.5 * np.sin(2 * a)), 0, 1)
        return smooth(1.0, 0.86, rad / (0.2 + 0.5 * k ** 1.5)) * (q.p[..., 1] > 0), rad, a

    def look(self, q):
        star, rad, a = self.star(q)
        n = fbm(q.p, 9, self.seed + 13, 4)
        up = smooth(0.1, 0.9, q.p[..., 1] / self.high)
        col = ramp(n, (0.25, (0.78, 0.07, 0.035)), (0.55, (0.9, 0.14, 0.055)), (0.8, (0.96, 0.27, 0.1)))
        # (its shoulders not quite as ripe)
        col = mix(col, (0.98, 0.56, 0.16), up * smooth(0.85, 0.25, rad) * (0.35 + 0.5 * smooth(0.4, 0.7, n)))
        d, _, who = cells(q.p, 74, self.seed + 17)
        col = mix(col, (1.0, 0.62, 0.3), smooth(0.22, 0.1, d) * (who > 0.62) * 0.4)
        leaf = noise(np.stack([np.cos(a) * 9, np.sin(a) * 9, rad * 3], -1), 1.4, self.seed + 3)
        green = mix((0.2, 0.36, 0.1), (0.45, 0.6, 0.2), smooth(0.25, 0.75, leaf))
        # (its light and its shade painted on, as it stands, stalk up (produce.py lays them near enough so): a broad bright shoulder, its foot a deep
        # wine red. The kitchen's light is dim and red: all a red skin sends back of it is one flat red, and it was a disc cut out of paper. The foot
        # not so dark that one lying over looks burnt: at 0.3, 0.012, 0.016 half of it was black)
        y = q.p[..., 1] / self.high
        side = 0.72 + 0.28 * np.cos(a - self.seed)
        col = mix(col, (0.5, 0.02, 0.02), smooth(0.2, -0.75, y) * 0.8)
        col = mix(col, (1.0, 0.5, 0.3), np.exp(-(((y - 0.52) / 0.24) ** 2)) * side * 0.72)
        col = mix(col, (1.0, 0.86, 0.72), smooth(0.86, 0.97, side) * np.exp(-(((y - 0.56) / 0.1) ** 2)) * 0.85)
        col = mix(col, (0.45, 0.05, 0.03), smooth(1.0, 0.0, np.abs(star - 0.4) / 0.4) * 0.35)
        col = mix(col, green, star)
        h = 0.0052 * star * (0.7 + 0.5 * leaf) + 0.003 * (n - 0.5)
        return wet(col, 0.15 + 0.4 * star + 0.06 * (n - 0.5), h, drops(q, self.seed) * (1 - star))

    def food(self):
        return Food(self.name, [self.part(), stalk("stalk", (0, self.high * 0.72, 0), 0.034, 0.0075, self.seed)])


class Paprika(Lump):
    """a sweet pepper: four lobes standing up round its stalk, its skin thick and shining"""

    def __init__(self, name, r, high, seed, skin):
        self.name, self.r, self.high, self.seed, self.skin = name, r, high, seed, skin

    def shape(self, c):
        s = squircle(c, 2.7)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        rad, a = np.hypot(x, z), np.arctan2(z, x)
        k = 1 - 0.1 * np.abs(np.cos(2 * a + 0.12 * np.sin(self.seed))) ** 3 + 0.03 * np.cos(a + self.seed)
        k = k * (1 - 0.13 * smooth(0.2, -1.0, y))
        y = y - 0.26 * np.exp(-(rad / 0.4) ** 2) * (y > 0) + 0.16 * np.exp(-(rad / 0.36) ** 2) * (y < 0)
        return xyz(x * k * self.r, y * self.high, z * k * self.r)

    def look(self, q):
        a = np.arctan2(q.p[..., 2], q.p[..., 0])
        rad, y = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r, q.p[..., 1] / self.high
        n = fbm(q.p, 9, self.seed + 13, 4)
        d, m, l = self.skin
        col = ramp(n, (0.25, d), (0.52, m), (0.8, l))
        crease = np.abs(np.cos(2 * a + 0.12 * np.sin(self.seed))) ** 10
        col = mix(col, d, crease * 0.65)
        cup = smooth(0.42, 0.2, rad) * (y > 0)
        col = mix(col, mix((0.45, 0.56, 0.16), m, 0.35), cup * 0.75)
        h = -0.006 * crease * smooth(0.1, 0.5, rad) + 0.004 * (fbm(q.p, 13, self.seed + 5, 2) - 0.5)
        return wet(col, 0.14 + 0.08 * (n - 0.5) + 0.3 * cup, h, drops(q, self.seed))

    def food(self):
        return Food(self.name, [self.part(), stalk("stalk", (0, self.high * 0.62, 0), 0.056, 0.0125, self.seed, (0.02, 0.008), 1.6)])


RED = ((0.66, 0.045, 0.035), (0.84, 0.09, 0.055), (0.95, 0.25, 0.11))
ORANGE = ((0.86, 0.33, 0.02), (0.96, 0.47, 0.055), (1.0, 0.64, 0.18))
YELLOW = ((0.88, 0.58, 0.03), (0.97, 0.75, 0.09), (1.0, 0.88, 0.3))


class Eggplant(Grown):
    """an aubergine: its skin a purple near to black, polished, paler where its cap's points lie on it"""
    slim, blunt = 0.62, (3.0, 4.0)

    def __init__(self, name, long, thick, seed, bow):
        self.bow = bow
        super().__init__(name, long, thick, seed)

    def stout(self, t):
        return curve((0, 0.62), (0.1, 0.84), (0.27, 1.0), (0.45, 0.97), (0.65, 0.8), (0.82, 0.62), (0.92, 0.5), (1, 0.34))(t)

    def way(self, t):
        return self.bow * (0.35 - (2 * t - 1) ** 2), 0 * t

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, (12, 7, 12), self.seed + 13, 4)
        point = np.abs(np.cos(2.5 * a + self.seed)) ** 1.7
        edge = 0.835 - 0.12 * point + 0.02 * np.sin(5 * a)
        cap = smooth(-0.006, 0.006, t - edge)
        near = smooth(-0.085, -0.005, t - edge) * (1 - cap)
        col = ramp(n, (0.25, (0.085, 0.03, 0.12)), (0.55, (0.17, 0.06, 0.225)), (0.82, (0.31, 0.13, 0.36)))
        col = mix(col, (0.6, 0.38, 0.6), near * 0.6)
        col = mix(col, (0.42, 0.2, 0.42), smooth(0.1, 0.0, t) * 0.5)
        fib = ring(a, 9, t, 4, self.seed + 5, 1.5)
        green = mix((0.26, 0.31, 0.13), (0.5, 0.54, 0.25), smooth(0.25, 0.75, fib))
        green = mix(green, (0.3, 0.16, 0.24), smooth(0.45, 0.75, n) * 0.6)
        col = mix(col, green, cap)
        h = 0.0055 * cap * (0.8 + 0.3 * fib) + 0.003 * (n - 0.5) * (1 - cap)
        return wet(col, 0.13 + 0.42 * cap + 0.05 * (n - 0.5), h, drops(q, self.seed, 0.2) * (1 - cap))

    def food(self):
        x, z = (float(v) for v in self.way(np.float32(0.97)))
        return Food(self.name, [self.part(), stalk("stalk", (x, self.L * 0.47, z), 0.042, 0.0125, self.seed, (0.012, 0.004), 1.35, ((0.27, 0.34, 0.15), (0.46, 0.5, 0.24)))])


class Piman(Grown):
    """a green pepper: longer than a sweet one, its sides creased and dented, its skin shining"""
    blunt = (3.6, 6.0)

    def __init__(self, name, long, thick, seed):
        super().__init__(name, long, thick, seed)

    def stout(self, t):
        return curve((0, 0.6), (0.12, 0.74), (0.4, 0.88), (0.74, 1.0), (0.9, 0.98), (1, 0.84))(t)

    def furrow(self, a, t):
        return np.abs(np.cos(1.5 * a + 0.5 * np.sin(4 * t + self.seed) + self.seed)) ** 6

    def girth(self, a, t):
        return 1 - 0.13 * self.furrow(a, t) + 0.05 * np.cos(2 * a + 7 * t + self.seed)

    def way(self, t):
        return 0.006 * np.sin(4 * t + self.seed), 0.005 * np.cos(5 * t + self.seed)

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, 11, self.seed + 13, 4)
        f = self.furrow(a, t)
        col = ramp(n, (0.22, (0.16, 0.43, 0.06)), (0.52, (0.3, 0.6, 0.12)), (0.8, (0.53, 0.77, 0.26)))
        col = mix(col, (0.09, 0.3, 0.045), f * 0.6)
        cup = smooth(0.965, 1.0, t + 0.012 * np.cos(5 * a))
        col = mix(col, (0.62, 0.74, 0.33), cup * 0.75)
        h = -0.004 * f + 0.005 * (fbm(q.p, (17, 12, 17), self.seed + 5, 2) - 0.5)
        return wet(col, 0.14 + 0.08 * (n - 0.5) + 0.3 * cup, h, drops(q, self.seed, 0.2))

    def food(self):
        x, z = (float(v) for v in self.way(np.float32(1.0)))
        return Food(self.name, [self.part(), stalk("stalk", (x, self.L * 0.475, z), 0.042, 0.0115, self.seed, (0.016, 0.006), 1.75)])


class Corn(Grown):
    """an ear of corn in its husk: its leaves wrapped one over another round it, its silk out at its end, its stalk cut; `open_`: the husk torn
    down off one side of it, its kernels showing, the torn leaves curled back"""
    n, side, blunt, far = 12, 0.039, (6.0, 9.0), (0.6, 0.5)
    ROUND, PITCH = 16, 0.0165

    def __init__(self, name, long, thick, seed, open_=False):
        self.open_ = open_
        super().__init__(name, long, thick, seed)

    def stout(self, t):
        return curve((0, 0.36), (0.045, 0.42), (0.12, 0.82), (0.3, 1.0), (0.55, 0.98), (0.76, 0.8), (0.9, 0.46), (0.945, 0.3), (1, 0.42))(t)

    def way(self, t):
        return 0.012 * np.sin(2.6 * t + self.seed), 0.006 * np.sin(5 * t + 2 * self.seed)

    def torn(self, t, a):
        """how far each point is inside where the husk's gone (a round-ended window up its side; less than nothing: under it)"""
        if not self.open_:
            return np.full(np.shape(a), -1.0, F32)
        half = 1.75 * smooth(0.2, 0.5, t) * smooth(1.02, 0.93, t) + 0.12 * np.sin(23 * t + self.seed) * smooth(0.3, 0.5, t)
        return half - np.abs(np.arctan2(np.sin(a), np.cos(a)))

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, (13, 6, 13), self.seed + 13, 4)
        # (five leaves round it, each over the one before it, their edges running up it in a slow turn)
        k = a / TAU * 5 + 0.55 * t + 0.1 * np.sin(6 * t + self.seed)
        x = k - np.floor(k)
        lip = smooth(0.1, 0.0, x)
        vein = 0.5 + 0.5 * np.cos(a * 34 + 7 * t)
        husk = ramp(0.7 * n + 0.3 * x, (0.25, (0.44, 0.6, 0.18)), (0.5, (0.63, 0.76, 0.32)), (0.75, (0.83, 0.89, 0.55)))
        husk = mix(husk, (0.93, 0.93, 0.72), smooth(0.28, 0.05, t) * 0.8)
        husk = mix(husk, (0.36, 0.5, 0.14), 0.35 * vein * smooth(0.12, 0.3, t))
        husk = mix(husk, (0.3, 0.42, 0.12), 0.6 * lip)
        husk = mix(husk, (0.78, 0.68, 0.4), smooth(0.68, 0.88, t) * smooth(0.45, 0.7, n) * 0.7)
        h = 0.0042 * x + 0.0012 * vein - 0.0032 * lip + 0.004 * (n - 0.5)
        rough = 0.46 + 0.2 * (n - 0.5)
        # (its silk, brown, spilling out of its end)
        silk = smooth(0.925, 0.955, t + 0.012 * np.sin(11 * a))
        hair = ring(a, 13, t, 3.5, self.seed + 7, 1.7)
        husk = mix(husk, mix((0.36, 0.17, 0.06), (0.86, 0.64, 0.3), smooth(0.25, 0.75, hair)), silk)
        h = h * (1 - silk) + silk * 0.006 * (hair - 0.3)
        # (its cut foot)
        foot = smooth(0.7, 0.92, -q.n[..., 1]) * smooth(0.05, 0.02, t)
        husk = mix(husk, mix((0.95, 0.94, 0.75), (0.74, 0.7, 0.42), smooth(0.4, 0.7, noise(q.p, 90, self.seed + 9))), foot)
        # (its kernels, in rows, each row a little on or back of the next)
        gone = smooth(0.0, 0.05, self.torn(t, a))
        b = a / TAU * self.ROUND
        i = np.floor(b)
        y = q.p[..., 1] / self.PITCH + 0.7 * noise(np.stack([np.mod(i, self.ROUND) * 3.7, 0 * i, 0 * i], -1), 1.0, self.seed + 1)
        j = np.floor(y)
        u, v = 2 * (b - i) - 1, 2 * (y - j) - 1
        who = noise(np.stack([np.mod(i, self.ROUND) * 7.3, j * 5.1, 0 * i], -1), 1.0, self.seed)
        g = np.clip(1 - (np.abs(u) ** 3 + np.abs(v) ** 3) ** (1 / 3), 0, 1)
        yellow = mix((0.97, 0.68, 0.1), (1.0, 0.89, 0.36), np.clip(0.4 + 0.8 * (who - 0.5) + 0.45 * g, 0, 1))
        yellow = mix((0.68, 0.38, 0.06), yellow, smooth(0.0, 0.22, g))
        col = mix(husk, yellow, gone)
        kernels = 0.0065 * (1 - (1 - np.clip(g / 0.5, 0, 1)) ** 2.2) - 0.006
        edge = np.exp(-(self.torn(t, a) / 0.05) ** 2) if self.open_ else 0.0
        col = mix(col, (0.93, 0.93, 0.72), edge * 0.6 * (1 - gone * 0.5))
        return col, mix(rough + 0.25 * silk, 0.22, gone), mix(h + 0.003 * edge, kernels, gone)

    def leaf(self, k, at, out, long, wide):
        """one of the torn leaves, its foot on the ear at `at` round it, curled back and out as far as `out`"""
        ca, sa = math.cos(at), -math.sin(at)
        side = np.asarray((sa, 0, -ca), F32)
        way = np.asarray((ca, 0, sa), F32)

        def front(a, b):
            w = wide / 2 * (0.62 + 0.38 * np.sin(np.clip(b, 0, 1) * math.pi * 0.62 + 0.35)) * smooth(1.12, 0.5, b)
            y = -self.L * 0.24 + long * (np.sin(b * 1.75) * 0.78 - 0.1 * b * b)
            r = self.r * 0.84 + out * b ** 1.5 - 0.024 * (2 * a - 1) ** 2 * (0.4 + b)
            return way * r[..., None] + side * ((2 * a - 1) * w)[..., None] + xyz(0 * b, y, 0 * b)

        def thick(a, b):
            return 0.0035 * np.clip(4 * a * (1 - a), 0, 1) ** 0.4 * np.clip(1 - b, 0, 1) ** 0.4

        def paint(q):
            a = np.where(q.tag.endswith("back"), 1 - q.u, q.u)
            n = fbm(q.p, 14, self.seed + 31 + k, 3)
            vein = 0.5 + 0.5 * np.cos(a * 46)
            col = mix(mix((0.6, 0.74, 0.3), (0.9, 0.92, 0.64), smooth(0.3, 0.72, n)), (0.45, 0.6, 0.2), 0.35 * vein)
            col = mix(col, (0.8, 0.7, 0.42), smooth(0.75, 1.0, q.v + 0.3 * (n - 0.5)) * 0.8)
            return finish(q, col, warm=(0.5, 0.48, 0.28)), 0.46 + 0.2 * (n - 0.5), np.zeros(q.u.shape, F32), np.zeros(q.u.shape, F32)
        return Part(lens(front, thick, 2, 4, "husk%d" % k), paint, lambda q: 0.0012 * np.cos(np.where(q.tag.endswith("back"), 1 - q.u, q.u) * 46), seed=self.seed + k, name="husk%d" % k)

    def food(self):
        parts = [self.part()]
        if self.open_:
            parts += [self.leaf(0, 1.5, 0.05, 0.3, 0.092), self.leaf(1, -1.45, 0.06, 0.28, 0.096)]
        return Food(self.name, parts)


class Burdock(Grown):
    """burdock in its earth: a long root, never quite straight, its rings and its rootlets' scars, its top cut across"""
    blunt, slim, side = (3.6, 16.0), 0.6, 0.036

    def __init__(self, name, long, thick, seed):
        super().__init__(name, long, thick, seed)

    def stout(self, t):
        return curve((0, 0.36), (0.12, 0.56), (0.4, 0.8), (0.75, 0.95), (1, 1.0))(t)

    def girth(self, a, t):
        return 1 + 0.06 * np.cos(2 * a + 9 * t + self.seed) + 0.05 * np.cos(3 * a - 13 * t)

    def way(self, t):
        return 0.009 * np.sin(6.5 * t + self.seed), 0.008 * np.sin(5 * t + 2.3 * self.seed)

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, (22, 9, 22), self.seed + 13, 4)
        thread = fbm(np.stack([np.cos(a) * 4, np.sin(a) * 4, t * 3], -1), 1.6, self.seed + 5, 3)
        col = ramp(0.55 * n + 0.45 * thread, (0.28, (0.3, 0.195, 0.12)), (0.5, (0.47, 0.33, 0.21)), (0.74, (0.66, 0.5, 0.335)))
        line = np.maximum(dashes(a, t * self.L, 62, 0.7, self.seed + 2, 0.24, 0.45), 0.6 * dashes(a, t * self.L, 105, 1.0, self.seed + 3, 0.22, 0.5))
        col = mix(col, (0.2, 0.125, 0.08), 0.5 * line)
        d, _, who = cells(np.stack([np.cos(a) * 1.6, np.sin(a) * 1.6, t * self.L * 27], -1), 1.0, self.seed + 6)
        scar = smooth(0.24, 0.08, d) * (who > 0.7)
        col = mix(col, (0.76, 0.62, 0.44), scar * 0.8)
        k, up = soil(q, self.seed, 0.72, 15)
        col = mix(col, earth(q, self.seed), 0.8 * k)
        # (its cut: pale, its rays, a brown ring under its skin)
        end = smooth(0.55, 0.85, q.n[..., 1]) * smooth(0.96, 0.985, t)
        x, z = self.way(np.float32(1.0))
        rad = np.hypot(q.p[..., 0] - x, q.p[..., 2] - z) / self.r
        cut = mix((0.95, 0.88, 0.7), (0.76, 0.62, 0.42), np.clip(0.5 * smooth(0.4, 0.95, np.cos(a * 15)) * smooth(0.15, 0.4, rad) + np.exp(-((rad - 0.62) / 0.07) ** 2), 0, 1))
        col = mix(col, mix(cut, (0.42, 0.28, 0.17), smooth(0.8, 0.94, rad)), end)
        h = (1 - end) * (0.0024 * (thread - 0.5) - 0.002 * line + 0.002 * scar + 1.4 * up) + 0.002 * (n - 0.5)
        return col, 0.72 + 0.2 * k - 0.25 * end, h


# =====================================================================
# The basket's: cucumbers, courgettes, a napa and a round cabbage, broccoli, radishes
# =====================================================================

class Cucumber(Grown):
    """a cucumber just picked: dark, pale lines up from its flower's end, its little thorns still on it"""
    side, blunt, far = 0.042, (7.0, 14.0), (0.74, 0.5)

    def __init__(self, name, long, thick, seed, bow):
        self.bow = bow
        super().__init__(name, long, thick, seed)

    def stout(self, t):
        return curve((0, 0.8), (0.12, 0.95), (0.4, 1.0), (0.75, 0.94), (0.91, 0.76), (0.97, 0.56), (1, 0.52))(t)

    def way(self, t):
        return self.bow * (0.4 - (2 * t - 1) ** 2), 0 * t

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, (14, 9, 14), self.seed + 13, 4)
        col = ramp(n, (0.22, (0.07, 0.2, 0.045)), (0.52, (0.135, 0.33, 0.075)), (0.8, (0.27, 0.48, 0.14)))
        line = smooth(0.72, 0.97, np.cos(a * 9 + 0.6 * np.sin(3 * t))) * smooth(0.62, 0.1, t + 0.25 * (n - 0.5))
        col = mix(col, (0.62, 0.74, 0.36), line * 0.75)
        col = mix(col, (0.66, 0.73, 0.4), smooth(0.05, 0.0, t) * 0.7 + smooth(0.93, 1.0, t) * 0.5)
        d, _, who = cells(q.p, 39, self.seed + 9)
        wart = smooth(0.42, 0.1, d) * (who > 0.42)
        col = mix(col, (0.74, 0.8, 0.52), smooth(0.17, 0.08, d) * (who > 0.42) * 0.85)
        bloom = smooth(0.5, 0.78, fbm(q.p, 7, self.seed + 15, 3))
        col = mix(col, (0.52, 0.64, 0.5), bloom * 0.22)
        cut = smooth(0.6, 0.85, q.n[..., 1]) * smooth(0.96, 0.985, t)
        col = mix(col, mix((0.9, 0.9, 0.66), (0.62, 0.7, 0.36), smooth(0.4, 0.75, noise(q.p, 95, self.seed + 19))), cut)
        return wet(col, 0.24 + 0.2 * bloom, 0.0036 * wart + 0.0012 * line + 0.002 * (n - 0.5), drops(q, self.seed, 0.2))

    def food(self):
        return Food(self.name, [self.part()])


class Courgette(Grown):
    """a courgette: paler flecks all over its green, its sides a little faceted, its stalk's foot cut square"""
    blunt, far = (6.0, 22.0), (0.74, 0.5)

    def __init__(self, name, long, thick, seed, bow):
        self.bow = bow
        super().__init__(name, long, thick, seed)

    def stout(self, t):
        return curve((0, 0.84), (0.12, 1.0), (0.45, 0.97), (0.78, 0.84), (0.87, 0.64), (0.91, 0.56), (1, 0.62))(t)

    def girth(self, a, t):
        return 1 + 0.03 * np.cos(6 * a)

    def way(self, t):
        return self.bow * (0.4 - (2 * t - 1) ** 2), 0 * t

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, (13, 8, 13), self.seed + 13, 4)
        col = ramp(n, (0.22, (0.13, 0.33, 0.065)), (0.52, (0.23, 0.47, 0.11)), (0.8, (0.4, 0.62, 0.21)))
        d, _, who = cells(q.p * np.asarray((1, 0.62, 1), F32), 62, self.seed + 9)
        col = mix(col, (0.72, 0.83, 0.46), smooth(0.36, 0.2, d) * (who > 0.35) * 0.62)
        stem = smooth(0.875, 0.89, t + 0.012 * np.cos(5 * a))
        fib = ring(a, 8, t, 5, self.seed + 5, 1.5)
        col = mix(col, mix((0.46, 0.58, 0.24), (0.75, 0.82, 0.5), smooth(0.25, 0.75, fib)), stem)
        end = smooth(0.6, 0.85, q.n[..., 1]) * smooth(0.96, 0.98, t)
        col = mix(col, (0.86, 0.85, 0.6), end * 0.8)
        h = 0.003 * stem * (0.6 + 0.8 * np.cos(5 * a)) + 0.002 * (n - 0.5)
        return wet(col, 0.2 + 0.3 * stem, h, drops(q, self.seed, 0.2) * (1 - stem))

    def food(self):
        return Food(self.name, [self.part()])


class Napa(Grown):
    """a napa cabbage: its leaves pressed one round another, their ribs broad and white up from its foot, their blades crinkled, frilled at its
    crown"""
    n, side, blunt = 16, 0.036, (6.0, 3.2)

    def __init__(self, name, long, thick, seed):
        super().__init__(name, long, thick, seed)

    def stout(self, t):
        return curve((0, 0.6), (0.08, 0.76), (0.3, 0.94), (0.6, 1.0), (0.82, 0.97), (0.95, 0.8), (1, 0.62))(t)

    def girth(self, a, t):
        return 1 + 0.04 * np.cos(3 * a + 3 * t) + smooth(0.55, 0.95, t) * (0.05 * np.cos(8 * a + self.seed) + 0.04 * np.cos(5 * a + 2))

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, 16, self.seed + 13, 4)
        crimp = cells(q.p + 0.012 * noise(q.p, 26, self.seed + 3)[..., None], (30, 24, 30), self.seed + 5)
        best = None
        # (three leaves over four over five: each its rib up its middle, its blade either side, its edge over the ones behind it)
        for count, turn, high, wide in ((5, 0.3, 1.2, 1.0), (4, 1.1, 0.9, 0.98), (3, 0.0, 0.76, 0.92)):
            k = a / TAU * count + turn
            x = (k - np.floor(k) - 0.5) * 2 / wide
            own = np.floor(np.mod(k, count))
            top = high * (1 - 0.16 * x * x) + 0.03 * np.sin(17 * x + 5 * own) - 0.05 * np.cos(3 * own)
            on = smooth(0.0, 0.012, top - t) * smooth(1.0, 0.96, np.abs(x) + 0.03 * np.sin(29 * t + own))
            rib = smooth(1.0, 0.7, np.abs(x) / (0.62 * np.clip(1 - t / top, 0, 1) ** 0.8 + 0.05))
            line = np.abs(((t - 0.47 * np.abs(x)) * 11) % 1 - 0.5) * 2
            side = smooth(0.86, 0.97, line) * (1 - rib) * smooth(0.1, 0.3, t)
            puff = smooth(0.6, 0.15, crimp[0])
            blade = ramp(t / top + 0.22 * (n - 0.5) + 0.12 * np.abs(x), (0.3, (0.93, 0.94, 0.68)), (0.62, (0.77, 0.87, 0.42)), (0.98, (0.47, 0.67, 0.2)))
            blade = mix(blade, np.asarray(blade) * 0.8, (1 - puff) * 0.5)
            col = mix(mix(blade, (0.95, 0.96, 0.8), 0.6 * side), mix((0.985, 0.985, 0.93), (0.9, 0.92, 0.78), smooth(0.4, 0.8, ring(a, 10, t, 2, self.seed + 7, 1.6))), rib)
            edge = np.exp(-((top - t) / 0.02) ** 2) + np.exp(-((1 - np.abs(x)) / 0.05) ** 2)
            h = 0.006 * rib + 0.0065 * (puff - 0.5) * (1 - rib) + 0.002 * side + 0.004
            if best is None:
                best = [col, h]
            else:
                col = mix(col, (0.88, 0.94, 0.6), np.clip(edge, 0, 1) * 0.45)
                dark = mix(np.asarray(best[0]) * 0.72, best[0], smooth(0.0, 0.07, t - top) if count != 5 else 1.0)
                best = [mix(np.where((on < 0.5)[..., None], dark, best[0]), col, on), mix(best[1], h + 0.0045, on)]
        col, h = best
        foot = smooth(0.7, 0.92, -q.n[..., 1])
        col = mix(col, mix((0.93, 0.9, 0.74), (0.72, 0.6, 0.4), smooth(0.45, 0.75, n)), foot * 0.8)
        return wet(col, 0.4 + 0.15 * (n - 0.5), h, drops(q, self.seed, 0.14))

    def food(self):
        return Food(self.name, [self.part()])


class Cabbage(Lump):
    """a round cabbage: its leaves wrapped over one another from its foot, their veins branching pale up over it"""
    grid = (4, 4, 4)

    def __init__(self, name, r, high, seed):
        self.name, self.r, self.high, self.seed = name, r, high, seed
        rnd = np.random.RandomState(seed)
        # (each leaf's own way up from the foot, how far over the top it reaches, how wide: the outermost first)
        self.leaves = [(0.4 + k * 2.2 + 0.3 * rnd.rand(), 0.62 + 0.42 * k / 4 + 0.1 * rnd.rand(), 0.98 + 0.1 * rnd.rand()) for k in range(5)]

    def shape(self, c):
        s = squircle(c, 2.15)
        k = 1 + 0.05 * (fbm(s, 1.6, self.seed, 2) - 0.5)
        return xyz(s[..., 0] * k * self.r, s[..., 1] * k * self.high, s[..., 2] * k * self.r)

    def look(self, q):
        s = unit(q.p / np.asarray((self.r, self.high, self.r), F32))
        n = fbm(q.p, 13, self.seed + 13, 4)
        col = np.broadcast_to(np.asarray((0.8, 0.89, 0.56), F32), n.shape + (3,)) * (0.94 + 0.12 * (n - 0.5))[..., None]
        h = np.zeros(n.shape, F32)
        for k, (way, reach, wide) in reversed(list(enumerate(self.leaves))):
            d = np.asarray((math.cos(way), 0, math.sin(way)), F32)
            e = np.asarray((-math.sin(way), 0, math.cos(way)), F32)
            # (up from the foot along the leaf's own middle: 0 .. 1 at the top of the head; `v` off it either way)
            u = np.arctan2((s * d).sum(-1), -s[..., 1]) / math.pi
            u = np.where((s * d).sum(-1) < 0, np.where(s[..., 1] > 0, 1 + (1 + u) * 0 + (np.arctan2(-(s * d).sum(-1), s[..., 1]) / math.pi), -1.0), u)
            v = np.arcsin(np.clip((s * e).sum(-1), -1, 1)) / (math.pi / 2)
            wave = 0.025 * np.sin(13 * v + 3 * k) + 0.015 * np.sin(29 * v + k)
            inside = np.minimum(reach + wave - np.hypot(u - 0.2, 0.75 * v / wide) - 0.02, 1.0) if k else np.minimum(reach + wave - np.hypot(u - 0.2, 0.75 * v / wide), 1.0)
            on = smooth(0.0, 0.012, inside) * (u > -0.5)
            rib = smooth(1.0, 0.35, np.abs(v) / (0.085 * (1.05 - np.clip(u, 0, 1)) + 0.008))
            c = (u - 0.95 * np.abs(v)) * 7.5 + 0.25 * (n - 0.5)
            branch = smooth(0.1, 0.03, np.abs(c - np.round(c)) * (1 + 1.5 * np.abs(v))) * smooth(0.02, 0.1, np.abs(v))
            d1, d2, _ = cells(q.p, 34, self.seed + 5 + k)
            fine = smooth(0.09, 0.02, d2 - d1)
            deep = k / 4
            leaf = mix(mix((0.38, 0.6, 0.2), (0.57, 0.76, 0.33), smooth(0.3, 0.75, n)), (0.76, 0.87, 0.5), 0.75 * deep)
            leaf = mix(leaf, (0.86, 0.93, 0.68), np.maximum(np.maximum(0.9 * rib, 0.75 * branch), 0.32 * fine))
            lip = np.exp(-(inside / 0.02) ** 2)
            leaf = mix(leaf, (0.8, 0.9, 0.55), 0.6 * lip)
            # (what's under the leaf's edge in its shade)
            col = mix(col, np.asarray(col) * 0.62, smooth(-0.06, 0.0, inside) * (1 - on) * (u > -0.5))
            col = mix(col, leaf, on)
            h = mix(h, 0.0042 * (4 - k) * 0.5 + 0.0045 * rib + 0.003 * branch + 0.004 * (n - 0.5) + 0.002 * lip, on)
        return wet(col, 0.36 + 0.15 * (n - 0.5), h, drops(q, self.seed, 0.14))

    def food(self):
        return Food(self.name, [self.part()])


class Broccoli(Lump):
    """a head of broccoli: its florets crowded into a dome, each a cushion of tight buds, on their stout stalk"""
    grid = (4, 3, 4)

    def __init__(self, name, r, high, seed):
        self.name, self.r, self.high, self.seed = name, r, high, seed
        rnd = np.random.RandomState(seed)
        self.heads = [(0.0, 0.0, 0.42)] + [(0.62 * math.cos(a), 0.62 * math.sin(a), 0.36 + 0.06 * rnd.rand()) for a in (TAU * (k + 0.3 * rnd.rand()) / 6 for k in range(6))]

    def floret(self, x, z):
        """how high its florets stand at each point across it (0..1), and how near the edge of one"""
        best, second = np.full(np.shape(x), -9.0, F32), np.full(np.shape(x), -9.0, F32)
        for cx, cz, w in self.heads:
            k = 1 - np.hypot(x - cx, z - cz) / w
            second = np.where(k > best, best, np.maximum(second, k))
            best = np.maximum(best, k)
        return np.sqrt(np.clip(best, 0, 1)), smooth(0.0, 0.32, best - second)

    def shape(self, c):
        s = squircle(c, 2.4)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        up, _ = self.floret(x, z)
        a = np.arctan2(z, x)
        k = 1 + 0.05 * np.cos(6 * a + 0.4)
        top = y * (0.86 + 0.2 * up)
        # (under it, drawn in to its stalk)
        under = -0.42 * np.abs(y) ** 0.8 - 0.35 * np.clip(1 - np.hypot(x, z) / 0.7, 0, 1) * (y < 0)
        return xyz(x * k * self.r, np.where(y > 0, top, under) * self.high, z * k * self.r)

    def look(self, q):
        x, z = q.p[..., 0] / self.r, q.p[..., 2] / self.r
        up, clear = self.floret(x, z)
        n = fbm(q.p, 14, self.seed + 13, 4)
        d1, _, who = cells(q.p, 78, self.seed + 5)
        bud = np.sqrt(np.clip(1 - (d1 / 0.62) ** 2, 0, 1))
        head = smooth(-0.32, -0.12, q.p[..., 1] / self.high + 0.08 * (n - 0.5))
        col = mix((0.1, 0.26, 0.1), mix((0.23, 0.46, 0.18), (0.46, 0.66, 0.31), who), bud)
        col = mix(col, (0.58, 0.74, 0.38), 0.4 * smooth(0.55, 0.95, up) * bud)
        col = mix(col, np.asarray(col) * 0.55, (1 - clear) * 0.8)
        a = np.arctan2(z, x)
        stem = mix((0.5, 0.65, 0.3), (0.74, 0.83, 0.5), smooth(0.3, 0.7, noise(np.stack([np.cos(a) * 6, np.sin(a) * 6, q.p[..., 1] * 20], -1), 1.5, self.seed + 7)))
        col = mix(stem, col, head)
        h = head * (0.0046 * bud - 0.011 * (1 - clear) + 0.008 * (fbm(q.p, 23, self.seed + 9, 2) - 0.5)) + (1 - head) * 0.004 * (n - 0.5)
        return col, mix(0.45, 0.74, head), h

    def food(self):
        def paint(q):
            a = np.arctan2(q.p[..., 2], q.p[..., 0])
            v = noise(np.stack([np.cos(a) * 6, np.sin(a) * 6, q.p[..., 1] * 12], -1), 1.5, self.seed + 17)
            end = smooth(0.7, 0.92, -q.n[..., 1])
            col = mix(mix((0.52, 0.67, 0.32), (0.77, 0.85, 0.54), smooth(0.3, 0.7, v)), mix((0.93, 0.94, 0.74), (0.75, 0.83, 0.5), smooth(0.4, 0.7, noise(q.p, 60, 3))), end)
            return finish(q, col, warm=(0.5, 0.48, 0.3)), 0.42, np.zeros(q.u.shape, F32), q.cav
        long = 0.13
        foot = Lathe(round_rod(long, 0.078, lambda t: 0.9 + 0.35 * smooth(0.5, 1.0, t), (9, 9)), n=8, rims=False)
        stem = Part(loft(foot.body, 8, (0.17, 0.4, 0.62, 0.83)), paint, lambda q: 0.003 * (noise(q.p, (50, 16, 50), self.seed + 18) - 0.5), where=turned("y", 0, (0, -0.42 * self.high - 0.052, 0)),
                    seed=self.seed + 1, name="stalk")
        return Food(self.name, [self.part(), stem])


class Radish(Lump):
    """a red radish, its root a white thread, its leaves on it"""
    grid = (2, 2, 2)

    def __init__(self, name, r, high, seed):
        self.name, self.r, self.high, self.seed = name, r, high, seed

    def shape(self, c):
        s = squircle(c, 2.1)
        rad = np.hypot(s[..., 0], s[..., 2])
        y = s[..., 1] * self.high - 0.045 * np.exp(-(rad / 0.16) ** 2) * (s[..., 1] < 0)
        return xyz(s[..., 0] * self.r, y, s[..., 2] * self.r)

    def look(self, q):
        n = fbm(q.p, 15, self.seed + 13, 3)
        y = q.p[..., 1] / self.high
        col = ramp(n, (0.25, (0.64, 0.035, 0.15)), (0.55, (0.82, 0.075, 0.22)), (0.8, (0.94, 0.27, 0.38)))
        col = mix(col, (0.98, 0.93, 0.9), smooth(-0.72, -1.0, y + 0.1 * (n - 0.5)))
        col = mix(col, (0.6, 0.72, 0.35), smooth(0.86, 0.98, y))
        return wet(col, 0.17, 0.0024 * (n - 0.5), drops(q, self.seed, 0.24))

    def leaf(self, k, way, long, wide, over):
        """a leaf standing up out of it, bent over at its tip: a long rib, its blade in lobes"""
        d = np.asarray((math.cos(way), 0, math.sin(way)), F32)
        e = np.asarray((-math.sin(way), 0, math.cos(way)), F32)

        def front(a, b):
            w = wide / 2 * curve((0, 0.2), (0.22, 0.26), (0.42, 0.66), (0.54, 0.56), (0.74, 1.0), (0.9, 0.78), (1, 0.4))(b)
            y = self.high * 0.86 + long * (np.sin(b * 1.7) * 0.75)
            out = over * b ** 1.7 + 0.008
            return d * (out - 0.012 * (2 * a - 1) ** 2)[..., None] + e * ((2 * a - 1) * w)[..., None] + xyz(0 * b, y, 0 * b)

        def thick(a, b):
            return 0.0034 * np.clip(4 * a * (1 - a), 0, 1) ** 0.4 * np.clip(1 - b, 0, 1) ** 0.4 * (1 + 0.8 * smooth(0.4, 0.0, b))

        def paint(q):
            a = np.where(q.tag.endswith("back"), 1 - q.u, q.u)
            x = np.abs(2 * a - 1)
            n = fbm(q.p, 24, self.seed + 31 + k, 3)
            rib = smooth(0.32, 0.12, x * (0.35 + 0.65 * smooth(0.2, 0.6, q.v)))
            c = (q.v - 0.3 * x) * 9
            vein = smooth(0.12, 0.04, np.abs(c - np.round(c))) * smooth(0.3, 0.45, q.v)
            col = mix(mix((0.13, 0.33, 0.06), (0.33, 0.55, 0.14), smooth(0.28, 0.74, n)), (0.62, 0.77, 0.36), np.maximum(rib * 0.9, vein * 0.55))
            col = mix(col, (0.86, 0.55, 0.58), rib * smooth(0.25, 0.0, q.v) * 0.6)
            return finish(q, col, warm=(0.45, 0.48, 0.28)), 0.42 + 0.2 * (n - 0.5), np.zeros(q.u.shape, F32), np.zeros(q.u.shape, F32)
        return Part(lens(front, thick, 2, 3, "leaf%d" % k), paint, lambda q: 0.003 * (noise(q.p, 42, self.seed + 41 + k) - 0.5), seed=self.seed + k, name="leaf%d" % k)

    def food(self):
        return Food(self.name, [self.part(), self.leaf(0, 0.5, 0.15, 0.062, 0.05), self.leaf(1, 2.9, 0.17, 0.07, 0.034), self.leaf(2, 4.7, 0.13, 0.056, 0.056)])


# =====================================================================
# All of them, on one picture
# =====================================================================

def whole(v):
    """a vegetable that's one piece"""
    return Food(v.name, [v.part()])


FOODS = {
    "Potato0": lambda: whole(Potato("Potato0", (0.086, 0.068, 0.071), 11)),
    "Potato1": lambda: whole(Potato("Potato1", (0.078, 0.071, 0.067), 23, 7)),
    "Potato2": lambda: whole(Potato("Potato2", (0.094, 0.066, 0.069), 37, 9)),
    "Sweet0": lambda: whole(SweetPotato("Sweet0", 0.29, 0.116, 41, 0.014)),
    "Sweet1": lambda: whole(SweetPotato("Sweet1", 0.262, 0.124, 53, -0.01)),
    "Sweet2": lambda: whole(SweetPotato("Sweet2", 0.305, 0.108, 67, 0.02)),
    "Onion0": lambda: whole(Onion("Onion0", 0.077, 0.069, 71)),
    "Onion1": lambda: whole(Onion("Onion1", 0.073, 0.071, 83)),
    "Tomato0": lambda: Tomato("Tomato0", 0.0625, 0.054, 3).food(),
    "Tomato1": lambda: Tomato("Tomato1", 0.0605, 0.055, 8).food(),
    "PaprikaR": lambda: Paprika("PaprikaR", 0.0645, 0.061, 12, RED).food(),
    "PaprikaO": lambda: Paprika("PaprikaO", 0.063, 0.063, 19, ORANGE).food(),
    "PaprikaY": lambda: Paprika("PaprikaY", 0.065, 0.0595, 26, YELLOW).food(),
    "Eggplant0": lambda: Eggplant("Eggplant0", 0.235, 0.1, 31, 0.012).food(),
    "Eggplant1": lambda: Eggplant("Eggplant1", 0.225, 0.103, 44, -0.008).food(),
    "Piman0": lambda: Piman("Piman0", 0.178, 0.085, 5).food(),
    "Piman1": lambda: Piman("Piman1", 0.186, 0.083, 9).food(),
    "Corn0": lambda: Corn("Corn0", 0.35, 0.112, 2).food(),
    "Corn1": lambda: Corn("Corn1", 0.345, 0.11, 6, True).food(),
    "Gobo0": lambda: whole(Burdock("Gobo0", 0.47, 0.049, 14)),
    "Gobo1": lambda: whole(Burdock("Gobo1", 0.44, 0.046, 27)),
    "Cucumber0": lambda: Cucumber("Cucumber0", 0.27, 0.067, 15, 0.016).food(),
    "Zucchini0": lambda: Courgette("Zucchini0", 0.275, 0.084, 21, 0.01).food(),
    "Napa0": lambda: Napa("Napa0", 0.31, 0.156, 33).food(),
    "Cabbage0": lambda: Cabbage("Cabbage0", 0.095, 0.086, 18).food(),
    "Broccoli0": lambda: Broccoli("Broccoli0", 0.085, 0.08, 29).food(),
    "Radish0": lambda: Radish("Radish0", 0.048, 0.05, 10).food(),
}
PAGES = {"Produce": list(FOODS)}


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:]
    import foodlook
    foodlook.main(argv, FOODS, PAGES)
