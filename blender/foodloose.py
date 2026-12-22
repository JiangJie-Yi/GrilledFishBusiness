"""What's grilled off a stick (items 1824, 1831): rice balls and rice cakes on the net, potatoes in foil in the ash; and the miso soup (food.py's
list, foodkit.py's surfaces). Each lies as it's served: X along its plate, Y up off it, Z across."""
import math

import numpy as np

from foodkit import (F32, TAU, Food, Lathe, Part, Patch, cells, crc, curve, cushion, fbm, finish, mix, noise, ramp, rice, slab, smooth, squircle, turned, unit, xyz)
from foodveg import net_marks


# =====================================================================
# The grilled rice ball (焼きおにぎり): thick, three-cornered, its faces crusted gold over the net, a band of seaweed at its foot
# =====================================================================

class RiceBall:
    R, HIGH = 0.108, 0.118
    BAND = (-0.018, 0.047)      # the seaweed: from where back, and how wide to either side

    def __init__(self, name):
        self.name, self.seed = name, crc(name)
        self.lathe = Lathe(slab(self.R, self.HIGH, 0.038, 0.005), out=self.girth, n=24, side=0.045)

    @staticmethod
    def girth(u, y):
        a = u * TAU
        return 1 + 0.1 * np.cos(3 * a) + 0.017 * np.cos(6 * a)

    def band(self, q):
        """how much of it's the seaweed (1), and how near its edge"""
        wob = 0.004 * (noise(q.p, 26, self.seed + 1) - 0.5)
        k = np.minimum(self.BAND[0] - q.p[..., 0], self.BAND[1] - np.abs(q.p[..., 2])) + wob
        return smooth(-0.0012, 0.0012, k), k

    # (its grains: 6 mm across at the bar, half again too big for rice, and still read as rice from a stool away; at 9 they were a giraffe's coat)
    GRAIN = 84.0

    def relief(self, q):
        g, who, up = rice(q, self.seed, self.GRAIN)
        on, k = self.band(q)
        lump = 0.011 * (fbm(q.p, 13, self.seed + 3, 2) - 0.5)
        fibre = fbm(q.p, (90, 90, 26), self.seed + 5, 2) - 0.5
        return lump + (1 - on) * 0.0052 * (up - 0.5) + on * (0.0042 + 0.0008 * (g - 0.4) + 0.0012 * fibre)

    def paint(self, q):
        g, who, _ = rice(q, self.seed, self.GRAIN)
        on, k = self.band(q)
        n = fbm(q.p, 12, self.seed + 13, 4)
        face = smooth(0.45, 0.85, np.abs(q.n[..., 1]))
        grain = mix((0.93, 0.88, 0.76), (1.0, 0.98, 0.93), who)
        col = mix((0.72, 0.6, 0.44), grain, smooth(0.02, 0.42, g))
        sea = mix((0.035, 0.06, 0.045), (0.1, 0.16, 0.09), smooth(0.35, 0.75, fbm(q.p, (60, 60, 20), self.seed + 7, 3)))
        sea = mix(sea, (0.2, 0.25, 0.14), smooth(0.0035, 0.0, np.abs(k)) * 0.6)
        col = mix(col, sea, on)
        # (crusted where it lay on the net: its faces, darkest along the wires and round their edge)
        rad = np.hypot(q.p[..., 0], q.p[..., 2]) / self.R
        wire = net_marks(q, 0.6, 0.06, 0.0062) * smooth(0.4, 0.62, fbm(q.p, 19, self.seed + 15, 3))
        burn = 0.17 + 0.26 * face + 0.62 * (n - 0.5) + face * (0.28 * wire + 0.17 * smooth(0.6, 0.92, rad)) + 0.24 * (g - 0.45) * (0.4 + 0.6 * who)
        rough = np.clip(mix(0.34 + 0.3 * (n - 0.4), 0.42, on), 0.18, 0.8)
        return finish(q, col, warm=(0.62, 0.45, 0.28), hollow=0.35), rough, np.clip(burn, 0, 1) * (1 - on), np.clip(0.55 * (1 - g) * (1 - on) + q.cav * 0.5, 0, 1)

    def food(self):
        # (its point to the plate's far side, the seaweed at its foot to its customer)
        return Food(self.name, [Part(self.lathe.patches(), self.paint, self.relief, where=turned("y", 90), seed=self.seed, name="ball", raw=(1.0, 1.0, 1.0))])


def onigiri():
    return RiceBall("Onigiri").food()


# =====================================================================
# Rice cakes (切り餅): two of them side by side, toasted; over the coals each blows up through its split top
# =====================================================================

class RiceCake:
    """`by`: which of its sides the other one lies against (1 its +X)"""

    def __init__(self, name, seed, x, by, size=(0.101, 0.054, 0.142), lean=0.2):
        self.name, self.seed, self.half, self.lean, self.by = name, seed, np.asarray(size, F32) / 2, lean, by
        self.where = turned("y", 3 if x > 0 else -2.5, (x, 0, 0))

    def shape(self, c):
        s = squircle(c, 6.5)
        return s * self.half * (1 + 0.035 * (fbm(s, 1.1, self.seed, 2) - 0.5) + 0.02 * (1 - (s ** 4).max(-1)))[..., None]

    def puffed(self, p):
        """where each of its points goes as it's blown up: its foot a slab still, its middle a fat round bubble swelling up out of it and over its
        sides, its toasted top stretched over that, leaning to one end; not into the one beside it"""
        a, b, d = (p[..., k] / self.half[k] for k in range(3))
        t = np.clip((b + 1) / 2, 0, 1)
        dome = np.clip(1 - self.out(p) ** 2.4, 0, 1) ** 0.8
        fat = np.sin(math.pi * np.clip(t, 0, 1) ** 0.75)
        wide = np.where(a * self.by > 0, 0.03, 0.2) * fat * (1 - 0.3 * d * d) + 0.02 * t
        return xyz(p[..., 0] * (1 + wide), p[..., 1] + smooth(0.1, 1.0, t) * (0.01 + 0.052 * dome),
                   p[..., 2] * (1 + 0.14 * fat * (1 - 0.3 * a * a) + 0.02 * t) + 0.01 * self.lean * t)

    def out(self, p):
        """how far out from its bubble's middle (0) each point is, 1 where the slab's rim starts"""
        a, d = p[..., 0] / self.half[0], p[..., 2] / self.half[2]
        d = np.where(d > self.lean, (d - self.lean) / (1 - self.lean), (self.lean - d) / (1 + self.lean))
        return (np.abs(a) ** 2.4 + np.abs(d) ** 2.4) ** (1 / 2.4) / 0.96

    def crust(self, q):
        """the toasted skin on its top and its foot, over its shoulders, torn open along its crown where it's burst: how much of each point's under
        it, and how near its torn edge"""
        a, d = q.p[..., 0] / self.half[0], q.p[..., 2] / self.half[2]
        n = 0.8 * (fbm(q.p, 11, self.seed + 2, 2) - 0.5) + 0.25 * (fbm(q.p, 40, self.seed + 12, 2) - 0.5)
        e = (np.abs(a) ** 6 + np.abs(d) ** 6) ** (1 / 6) + 0.24 * n
        wide = 0.36 * (1 - ((d - self.lean) / 0.72) ** 2)
        t = np.where(q.p[..., 1] > 0, np.abs(a - 0.12 * np.sin(2.6 * d + self.seed) + 0.5 * n) - np.maximum(wide, -0.2), 9.0)
        flat = smooth(0.25, 0.55, np.abs(q.n[..., 1]))
        lip = np.maximum(np.exp(-((e - 1.0) / 0.04) ** 2), np.exp(-((t - 0.02) / 0.05) ** 2))
        return smooth(1.02, 0.95, e) * smooth(0.0, 0.07, t) * flat, lip * flat

    def look(self, q):
        k, lip = self.crust(q)
        d1, _, who = cells(q.p, 36, self.seed + 3)
        return k, lip, smooth(0.5, 0.12, d1) * (who > 0.5), fbm(q.p, 13, self.seed + 13, 4)

    def split(self, q, k):
        """the crust cracked where it's been stretched"""
        d1, d2, _ = cells(q.p + 0.02 * noise(q.p, 20, self.seed + 8)[..., None], (17, 17, 13), self.seed + 9)
        return smooth(0.075, 0.02, d2 - d1) * smooth(0.42, 0.6, noise(q.p, 14, self.seed + 10)) * k

    def relief(self, q):
        k, lip, blister, n = self.look(q)
        return ((fbm(q.p, 15, self.seed + 4, 2) - 0.5) * 0.004 + k * (0.002 + 0.003 * blister) - 0.0028 * lip - 0.0026 * self.split(q, k)
                + 0.0008 * (fbm(q.p, 80, self.seed + 5, 2) - 0.5))

    def paint(self, q):
        k, lip, blister, n = self.look(q)
        crack = self.split(q, k)
        col = mix((1.0, 0.985, 0.95), (0.97, 0.94, 0.87), smooth(0.4, 0.85, n))
        col = mix(col, (0.97, 0.83, 0.58), k * 0.45)
        col = mix(col, (1.0, 0.99, 0.96), np.maximum(lip * 0.8, crack))
        # (toasted in blisters, darkest where it bulged on the net's wires, whose marks are thin and broken)
        wire = net_marks(q, 0.35, 0.05, 0.0062) * smooth(0.4, 0.62, fbm(q.p, 21, self.seed + 15, 3))
        burn = 0.02 + k * (0.76 + 1.4 * (n - 0.5) + 0.34 * wire + 0.3 * blister) + 0.3 * smooth(0.6, 0.85, n) * (1 - k) * smooth(0.0, -0.8, q.p[..., 1] / self.half[1])
        rough = np.clip(0.5 + 0.12 * k - 0.2 * k * blister - 0.2 * lip, 0.25, 0.85)
        pale = np.maximum(lip * 0.8, crack)
        return finish(q, col, warm=(0.74, 0.58, 0.44), hollow=0.3), rough, np.clip(burn * (1 - pale), 0, 1), np.clip(q.cav, 0, 1)

    def part(self):
        return Part(cushion(self.shape, 3, 2, 4, even=0.15), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(1.0, 1.0, 1.0), puff=self.puffed)


def net_mochi():
    s = crc("NetMochi")
    return Food("NetMochi", [RiceCake("left", s, -0.0525, 1).part(), RiceCake("right", s + 77, 0.0525, -1, (0.1, 0.053, 0.138), -0.3).part()])


# =====================================================================
# Potatoes roasted in the ash, in foil: split open on top as they're unwrapped, their flesh burst up out of the skin
# =====================================================================

class Tuber:
    """a tuber with its top split and pressed open: its skin roasted dry, the flesh standing up out of it in crumbs, steaming, butter on it.
    `half` its half sizes, `hull(s)` how far each direction reaches (1 its half size), `slit` how far its opening goes along it and across"""

    def __init__(self, name, half, slit, seed, skin, flesh, butter=True, knob=0.06, long=False):
        self.name, self.half, self.slit, self.seed, self.skin, self.flesh_, self.butter, self.knob, self.long = name, np.asarray(half, F32), slit, seed, skin, flesh, butter, knob, long

    TAPER = staticmethod(curve((-1, 0.36), (-0.92, 0.6), (-0.7, 0.88), (-0.35, 1.0), (0.1, 0.99), (0.45, 0.88), (0.75, 0.66), (0.93, 0.42), (1, 0.26)))

    def hull(self, s):
        lump = 1 + self.knob * 2 * (fbm(s, 1.5, self.seed, 2) - 0.5)
        if not self.long:
            return s * self.half * lump[..., None]
        w = self.TAPER(s[..., 0]) / np.sqrt(np.clip(1 - 0.8 * s[..., 0] ** 2, 0.12, 1))
        return xyz(s[..., 0], s[..., 1] * w, s[..., 2] * w) * self.half * lump[..., None] + xyz(0, 0, 0.014 * (1 - 2 * s[..., 0] ** 2))

    def open(self, p):
        """how far in its opening each point of the top is (1 its middle, 0 its torn edge, less outside)"""
        ex, ez = p[..., 0] / self.slit[0], (p[..., 2] - (0.014 * (1 - 2 * (p[..., 0] / self.half[0]) ** 2) if self.long else 0)) / self.slit[1]
        ang = np.arctan2(ez, ex)
        r = np.hypot(ex, ez) * (1 + 0.07 * np.sin(5 * ang + self.seed) + 0.05 * np.sin(9 * ang + 2 * self.seed))
        return np.where(p[..., 1] > 0, 1 - r, -1.0)

    def valley(self, p):
        """the cut itself: a cross in a round one, one down its length in a long one"""
        x, z = p[..., 0] + 0.004 * np.sin(p[..., 2] * 60), p[..., 2] + 0.004 * np.sin(p[..., 0] * 50 + 1)
        d = np.abs(z) if self.long else np.minimum(np.abs(x * 0.78 + z * 0.62), np.abs(z * 0.78 - x * 0.62))
        return np.exp(-(d / (0.017 if self.long else 0.013)) ** 2)

    def shape(self, c):
        p = self.hull(squircle(c, 2.2 if not self.long else 2.3))
        k = self.open(p)
        up = smooth(-0.05, 0.4, k)
        # (its foot pressed a little flat; its flesh swelling out of the opening, parted along the cut)
        y = np.where(p[..., 1] < 0, p[..., 1] * (1 - 0.12 * smooth(0.5, 1.0, -p[..., 1] / self.half[1])), p[..., 1])
        y = y + up * (0.034 - 0.036 * self.valley(p) * smooth(0.05, 0.4, k) * (1 if self.long else 1 - 0.9 * np.exp(-(np.hypot(p[..., 0], p[..., 2]) / 0.03) ** 4)))
        return xyz(p[..., 0], y, p[..., 2])

    def inside(self, q):
        k = self.open(q.p) + 0.13 * (fbm(q.p, 30, self.seed + 3, 3) - 0.5)
        return smooth(-0.02, 0.03, k), np.exp(-((k + 0.03) / 0.045) ** 2) * (q.p[..., 1] > 0), k

    def pat(self, q):
        """the pat of butter in its middle: how much of each point's on it, and its melting round it"""
        if not self.butter:
            z = np.zeros(q.p.shape[:-1], F32)
            return z, z
        c, s = math.cos(0.5), math.sin(0.5)
        x, z = q.p[..., 0] * c + q.p[..., 2] * s, q.p[..., 2] * c - q.p[..., 0] * s
        e = (np.abs(x / 0.029) ** 4 + np.abs(z / 0.024) ** 4) ** 0.25
        top = q.p[..., 1] > 0
        run = np.hypot(q.p[..., 0], q.p[..., 2] * 1.1) / 0.062 + 0.5 * (fbm(q.p, 24, self.seed + 31, 2) - 0.5) - 0.35 * self.valley(q.p)
        return smooth(1.02, 0.95, e) * top, smooth(1.0, 0.55, run) * top

    def relief(self, q):
        i, lip, k = self.inside(q)
        crumb = fbm(q.p, (34, 40, 34) if not self.long else (16, 40, 46), self.seed + 5, 4) - 0.5
        d1, _, who = cells(q.p, 34, self.seed + 7)
        on, run = self.pat(q)
        skin = (fbm(q.p, 20, self.seed + 9, 3) - 0.5) * 0.004 - 0.003 * smooth(0.25, 0.1, d1) * (who > 0.72)
        if self.long:
            skin = skin - 0.0022 * smooth(0.7, 0.9, noise(q.p, (60, 9, 9), self.seed + 10))
        lump = cells(q.p, 26 if not self.long else (17, 26, 30), self.seed + 6)[0]
        h = mix(skin + 0.006 * lip, (0.02 * crumb + 0.011 * (0.55 - lump)) * (1 - 0.6 * run), i)
        return h * (1 - on) + on * 0.0085

    def paint(self, q):
        i, lip, k = self.inside(q)
        n = fbm(q.p, 12, self.seed + 13, 4)
        d1, _, who = cells(q.p, 34, self.seed + 7)
        a, b, c = self.skin
        skin = ramp(n, (0.25, a), (0.55, b), (0.8, c))
        skin = mix(skin, np.asarray(a, F32) * 0.6, smooth(0.3, 0.12, d1) * (who > 0.72) * 0.7)
        if not self.long:
            net = cells(q.p * np.asarray((0.8, 1, 1), F32), 96, self.seed + 21)
            skin = mix(skin, np.asarray(a, F32) * 0.86, smooth(0.16, 0.02, net[1] - net[0]) * smooth(0.48, 0.74, fbm(q.p, 15, self.seed + 23, 2)) * 0.4)
        # (ash still on it here and there)
        skin = mix(skin, (0.8, 0.77, 0.72), 0.28 * smooth(0.58, 0.75, fbm(q.p, 26, self.seed + 15, 3)))
        f0, f1 = self.flesh_
        crumb = fbm(q.p, (34, 40, 34) if not self.long else (16, 40, 46), self.seed + 5, 4)
        flesh = mix(f0, f1, smooth(0.34, 0.66, crumb))
        col = mix(skin, flesh, i)
        col = mix(col, np.asarray(b, F32) * 0.72, lip * 0.55 * (1 - i))
        on, run = self.pat(q)
        e_ = np.maximum(np.abs(q.p[..., 0] * 0.878 + q.p[..., 2] * 0.479) / 0.029, np.abs(q.p[..., 2] * 0.878 - q.p[..., 0] * 0.479) / 0.024)
        col = mix(col, (1.0, 0.86, 0.36), run * i * (0.62 if self.butter else 0))
        col = mix(col, mix((1.0, 0.95, 0.66), (0.98, 0.84, 0.42), smooth(0.72, 0.98, e_) * 0.8), on)
        burn = mix(0.3 + 0.9 * (n - 0.5) + 0.35 * lip, 0.05 + 0.3 * smooth(0.6, 0.85, crumb) * (1 - run), i) * (1 - on)
        rough = mix(0.6 + 0.3 * (n - 0.5), 0.58, i)
        rough = np.where(on > 0.5, 0.14, mix(rough, 0.18, run * i))
        if self.long:
            # (its own honey, where the flesh is drawn into threads)
            honey = i * smooth(0.45, 0.7, fbm(q.p, (9, 20, 24), self.seed + 17, 3))
            col, rough = mix(col, (0.98, 0.6, 0.12), honey * 0.4), mix(rough, 0.2, honey)
            seed_, _, w2 = cells(q.p, 40, self.seed + 19)
            sesame = smooth(0.2, 0.13, seed_) * (w2 > 0.66) * i
            col, burn = mix(col, (0.09, 0.07, 0.07), sesame), burn * (1 - sesame)
        return finish(q, col, warm=(0.62, 0.42, 0.24), hollow=mix(0.5, 0.32, i)), np.clip(rough, 0.13, 0.9), np.clip(burn, 0, 1), np.clip(q.cav + run * 0.4, 0, 1)

    def grid(self):
        return (8, 4, 4) if self.long else (5, 4, 4)

    def food(self):
        return Food(self.name, [Part(cushion(self.shape, *self.grid(), even=0.8 if not self.long else 0.45), self.paint, self.relief, seed=self.seed, name="tuber", raw=(1.0, 1.0, 1.0))])

    def foil(self):
        """the sheet it's wrapped in, shut over it, standing off its flesh and its butter however it's crushed: its patches"""
        def shape(c):
            p = self.hull(squircle(c, 2.6))
            r = np.hypot(c[..., 0], c[..., 2])
            over = smooth(-0.45, 0.1, self.open(p)) * (c[..., 1] > 0)
            # (its corners each pushed its own way along it: crushed anyhow, not in rows)
            rough = np.stack([noise(p, 33, self.seed + 61 + k) - 0.5 for k in range(3)], -1)
            return p * 1.1 + rough * 0.026 + xyz(0, 0.046 * over + (c[..., 1] > 0) * 0.02 * np.exp(-(r / 0.3) ** 2) - 0.004 * (c[..., 1] < 0), 0)
        return cushion(shape, *self.grid(), even=0.7)

    def sheet(self):
        """the same sheet opened and pressed down round it: a cup up to its middle, its rim folded back in pleats, no farther out than its
        plate; open underneath, where it lies on it"""
        n = 22 if not self.long else 28

        def at(u, v):
            a = u * TAU
            up = -1.12 + 1.3 * np.minimum(v / 0.72, 1)
            s = xyz(np.cos(up) * np.cos(a), np.sin(up), -np.cos(up) * np.sin(a))
            p = self.hull(s)
            out = np.clip((v - 0.6) / 0.4, 0, 1)
            pleat = np.cos(a * n / 2) * (0.35 + 0.65 * noise(np.stack([np.cos(a), np.sin(a), 0 * a], -1), 2.2, self.seed + 51))
            wave = noise(np.stack([np.cos(a), np.sin(a), 0 * a + 3], -1), 1.7, self.seed + 52) - 0.5
            # (its ends are near its plate's rim already: folded back up there, not out)
            end = 1 - (0.75 if self.long else 0.85) * smooth(0.75 if self.long else 0.5, 1.0, np.abs(np.cos(a)))
            far = (0.0115 if self.long else 0.0095) + out * (0.0115 * end + 0.006 * pleat * (0.4 + 0.6 * end))
            d = np.hypot(p[..., 0], p[..., 2])
            k = 1 + far / np.maximum(d, 1e-3)
            low = -self.half[1] * 0.9
            y = np.maximum(p[..., 1], low) + smooth(0.45, 0.8, v) * (0.03 * wave + 0.008 * pleat) - 0.008 * out ** 2
            return xyz(p[..., 0] * k, y, p[..., 2] * k)
        return [Patch(at, np.linspace(0, 1, n + 1), np.asarray((0.0, 0.3, 0.55, 0.78, 1.0)), "sheet")]

    # (how much of the crinkles' picture goes round the opened sheet and up it: as big on it as on the shut one)
    SHEET_LAY = (4, 0.6)


def potato_():
    return Tuber("Potato", (0.119, 0.08, 0.1), (0.099, 0.08), crc("Potato"), ((0.5, 0.34, 0.2), (0.66, 0.48, 0.29), (0.8, 0.63, 0.42)), ((0.96, 0.8, 0.46), (1.0, 0.94, 0.7)))


def sweet_():
    return Tuber("SweetPotato", (0.187, 0.082, 0.098), (0.158, 0.066), crc("SweetPotato"), ((0.36, 0.12, 0.16), (0.52, 0.2, 0.24), (0.66, 0.33, 0.33)), ((0.93, 0.55, 0.1), (1.0, 0.82, 0.32)),
                 butter=False, knob=0.05, long=True)


def potato():
    return potato_().food()


def sweet_potato():
    return sweet_().food()


# =====================================================================
# The miso soup set on the table to taste with the shop shut (the one that's served: stovefood.py's wan_soup and its bowl)
# =====================================================================

MISO_LEVEL = 0.124      # how high its face stands in its bowl (item 1556: 1.8 cm under the rim)


def miso_soup():
    """its bowl, 17 cm across: black lacquer, red within"""
    import stovefood as V
    pts = [(0.0, 0.0), (0.064, 0.0), (0.072, 0.018), (0.098, 0.031), (0.134, 0.06), (0.159, 0.102), (0.1695, 0.1385), (0.1668, 0.1425), (0.1612, 0.1405),
           (0.1515, 0.106), (0.127, 0.069), (0.082, 0.0415), (0.0, 0.034)]
    return V.ware("MisoSoup", pts, (1, 2, 3, 4, 5, 6, 8, 9, 10, 11), [12, 12, 24, 24, 24, 24, 24, 24, 24, 12], V.lacquer(0.126, 0.002), texels=0.55)


def miso_liquid():
    """its face, a thing of its own at the bowl's middle: the game lets it down and draws it in as it's drunk"""
    import stovefood as V
    seed = crc("MisoLiquid")
    rings = ((0.03, 0.03), (-0.02, 0.11), (0.11, 0.045), (0.104, -0.052), (0.02, -0.088), (-0.04, -0.1), (-0.12, 0.006), (-0.1, 0.072), (0.07, 0.105), (-0.03, 0.002))
    weed = ((0.058, -0.06, 0.036, 0.0155, 25), (-0.086, 0.012, 0.026, 0.0155, -50), (0.08, 0.066, 0.027, 0.016, 70), (-0.054, 0.09, 0.03, 0.0155, 12), (-0.006, -0.118, 0.027, 0.0135, -14))
    parts = [V.piece([V.disc(0.155, 8)], lambda q: V.miso(q, seed, 0.155, rings, weed, 1.7), seed=seed, name="soup", warm=(0.6, 0.4, 0.2), hollow=0.35)]
    for i, (x, z, turn, tip, big) in enumerate(((-0.054, 0.04, 18, 5, 0.02), (0.022, 0.078, 52, -4, 0.0185), (0.066, -0.006, 33, 6, 0.02), (-0.008, -0.032, 71, -6, 0.0195), (-0.084, -0.048, 8, 4, 0.0185))):
        cube = [p for p in cushion(lambda c, big=big: squircle(c, 12.0) * F32(big) * np.asarray((1, 0.9, 1), F32), 1, 1, 1) if not p.tag.endswith("-y")]
        parts.append(V.piece(cube, V.tofu, where=turned([("x", tip), ("y", turn)], 0, (x, big * 0.9 - 0.014, z)), seed=seed + 3 * i, name="tofu%d" % i, warm=(0.7, 0.5, 0.3), hollow=0.3, foot=0.01))
    return Food("MisoLiquid", parts, look={"texels": 0.8})


def crinkles(size, seed, tilt=1.0):
    """crushed foil's relief, as a normal map that repeats: flat facets of every shape meeting in sharp creases, the big ones broken into small
    (a noise's soft bumps read as cloth, or as brushed steel where they were drawn out)"""
    r = np.random.RandomState(seed)
    y, x = (np.mgrid[0:size, 0:size] + 0.5) / size
    n = np.zeros((size, size, 3), F32)
    n[..., 2] = 1
    for k, lean in ((4, 0.4), (9, 0.2), (17, 0.07)):
        at, to = r.rand(k, k, 2), r.randn(k, k, 2) * lean * tilt
        # (each its own way drawn out: a facet's long one way)
        way, long = r.rand(k, k) * math.pi, 1 + 1.6 * r.rand(k, k)
        best, who = np.full((size, size), 9.0), np.zeros((size, size, 2), F32)
        cx, cy = (x * k).astype(int), (y * k).astype(int)
        for i in range(-2, 3):
            for j in range(-2, 3):
                a, b = (cy + i) % k, (cx + j) % k
                dx, dy = cx + j + at[a, b, 0] - x * k, cy + i + at[a, b, 1] - y * k
                c, s = np.cos(way[a, b]), np.sin(way[a, b])
                d = ((dx * c + dy * s) / long[a, b]) ** 2 + (dy * c - dx * s) ** 2
                on = d < best
                best = np.where(on, d, best)
                who[on] = to[a, b][on]
        n[..., :2] += who
    return unit(n)


# (what goes with each: its foil closed, and opened: blender/grilledfish.py puts them on it)
WRAPS = {"Potato": potato_, "SweetPotato": sweet_}
