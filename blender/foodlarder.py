"""What's kept cold under the cook's table (items 1824 and 1831: it was plain-coloured lathes and boxes, a carrot three centimetres round beside the
fat ones on the fire): whole daikon, carrots, leeks and mushrooms, the peppers, okra and asparagus before they're put on their rods, the meats cut
for them, rice cakes, tofu, pickled radishes; and the lemons. Made with the kit the grill's food is made with (foodkit.py), what's put on the fire as it is
taken from the grill's own (one piece of each, as big, the colour it is raw), and the crates, basket and plate it's kept in; one picture for all of
it ("Larder"). blender/cubbystock.py lets it fall into them (harvest()).

    blender -b --factory-startup --python blender/foodlarder.py -- <out dir> <names, commas between, or Larder>

draws them by themselves, to look at while they're made.

Sizes in the room's units (a metre each). A long thing stands along its own Y, its stalk's end up.
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import foodloose  # noqa: E402
import foodmeat  # noqa: E402
import foodveg  # noqa: E402
import foodkit  # noqa: E402
from foodkit import F32, TAU, Food, Lathe, Part, askew, cells, curve, cushion, fbm, finish, loft, mix, noise, ramp, smooth, squircle, turned, xyz  # noqa: E402
from foodraw import Grown, Lump, dashes, drops, ring, soil, stalk, wet  # noqa: E402

LEAFY = ((0.42, 0.56, 0.18), (0.66, 0.76, 0.36))


class Daikon(Grown):
    """a daikon, washed: white, green about its shoulder, its rootlets' scars in rows down two sides, its leaves cut short"""
    side, blunt, far = 0.036, (2.4, 3.4), (0.42, 0.7)
    beads = (0.2, 13.0)         # the water left standing on it (foodraw's drops: how many, how small)

    def stout(self, t):
        return curve((0, 0.08), (0.03, 0.24), (0.09, 0.5), (0.2, 0.78), (0.38, 0.93), (0.68, 1.0), (0.9, 0.98), (0.97, 0.84), (1, 0.7))(t)

    def girth(self, a, t):
        return 1 + 0.02 * np.cos(2 * a + 5 * t)

    def way(self, t):
        return 0.016 * (1 - t) ** 2, 0.006 * np.sin(4 * t)

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, (9, 14, 9), self.seed + 13, 4)
        col = mix((0.99, 0.985, 0.95), (0.9, 0.885, 0.8), smooth(0.45, 0.85, n))
        # (green where it stood out of the ground, running down into the white in streaks)
        streak = ring(a, 2.6, t, 2.2, self.seed + 3)
        col = mix(col, mix((0.8, 0.88, 0.58), (0.62, 0.75, 0.36), smooth(0.86, 1.0, t)), smooth(0.7, 0.96, t + 0.2 * (streak - 0.5)))
        # (its skin's faint rings, and its rootlets' scars: two rows, each a short dark dash across it)
        line = dashes(a, t * self.L, 44, 0.9, self.seed + 2, 0.2, 0.62) * smooth(0.95, 0.8, t)
        col = mix(col, (0.74, 0.7, 0.56), 0.4 * line)
        off = np.abs(np.mod(a + 0.5 * np.sin(5 * t), math.pi) - 0.5 * math.pi)
        c = t * 15 + 0.4 * np.sin(a * 3)
        some = noise(np.stack([np.round(c) * 3.7, np.floor(a / math.pi) * 5.1, 0 * c], -1), 1.0, self.seed + 21)
        scar = smooth(0.2, 0.06, off) * smooth(0.11, 0.03, np.abs(c - np.round(c))) * smooth(0.02, 0.1, t) * smooth(0.86, 0.72, t) * (some > 0.42)
        col = mix(col, (0.62, 0.54, 0.4), 0.5 * scar)
        crown = smooth(0.7, 0.92, q.n[..., 1])
        col = mix(col, (0.7, 0.78, 0.42), crown * 0.8)
        k, up = soil(q, self.seed, 0.12, 13)
        col = mix(col, (0.62, 0.5, 0.36), 0.35 * k)
        return wet(col, 0.24 + 0.15 * smooth(0.5, 0.8, n), 0.0016 * line - 0.0026 * scar + 0.0022 * (n - 0.5), drops(q, self.seed, *self.beads))

    def food(self):
        top = [stalk("leaf%d" % k, (0.62 * self.r * r * math.cos(a), self.L / 2 - 0.006, 0.62 * self.r * r * math.sin(a)), h, 0.0135, self.seed + 40 + k,
                     lean=(0.03 * math.cos(a), 0.03 * math.sin(a)), flare=1.35, green=LEAFY)
               for k, (a, r, h) in enumerate(((0.4, 0.75, 0.056), (1.75, 0.7, 0.046), (2.9, 0.8, 0.06), (4.1, 0.72, 0.05), (5.3, 0.8, 0.044)))]
        return Food(self.name, [self.part(), *top])


class Carrot(Grown):
    """a carrot, washed: its rings, its rootlets' scars, its shoulder a little green, its leaves cut short"""
    side, blunt, far = 0.04, (2.4, 4.6), (0.4, 0.6)

    def __init__(self, name, long, thick, seed, bow):
        self.bow = bow
        super().__init__(name, long, thick, seed)

    def stout(self, t):
        return curve((0, 0.1), (0.04, 0.27), (0.12, 0.48), (0.3, 0.71), (0.6, 0.89), (0.86, 1.0), (0.96, 0.94), (1, 0.74))(t)

    def girth(self, a, t):
        return 1 + 0.03 * np.cos(3 * a + 6 * t + self.seed)

    def way(self, t):
        return self.bow * (2 * t - 1) ** 2, 0 * t

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, (15, 9, 15), self.seed + 13, 4)
        thread = ring(a, 4.2, t, 2.0, self.seed + 5)
        col = ramp(0.7 * n + 0.3 * thread, (0.22, (0.86, 0.33, 0.06)), (0.52, (0.965, 0.47, 0.1)), (0.8, (1.0, 0.62, 0.22)))
        line = np.maximum(dashes(a, t * self.L, 70, 0.8, self.seed + 2, 0.25, 0.4), 0.6 * dashes(a, t * self.L, 120, 1.1, self.seed + 3, 0.22, 0.5)) * smooth(1.0, 0.9, t)
        col = mix(col, (0.68, 0.25, 0.05), 0.5 * line)
        col = mix(col, (0.66, 0.6, 0.2), smooth(0.93, 1.0, t + 0.05 * (thread - 0.5)) * 0.7)
        return wet(col, 0.24 + 0.2 * (n - 0.4), 0.0028 * (thread - 0.5) - 0.0024 * line + 0.0016 * (n - 0.5), drops(q, self.seed, 0.26, 17.0))

    def food(self):
        x = float(self.way(np.float32(1.0))[0])
        top = [stalk("leaf%d" % k, (x + 0.4 * self.r * math.cos(a), self.L / 2 - 0.005, 0.4 * self.r * math.sin(a)), h, 0.0088, self.seed + 40 + k,
                     lean=(0.016 * math.cos(a), 0.016 * math.sin(a)), green=LEAFY) for k, (a, h) in enumerate(((0.7, 0.042), (2.8, 0.034), (4.9, 0.046)))]
        return Food(self.name, [self.part(), *top])


class Leek(Grown):
    """a leek (長葱), its roots and its leaves' ends cut off: white a long way up, then green, flattening where its leaves part"""
    side, blunt, far = 0.05, (9.0, 11.0), (0.8, 0.8)

    def stout(self, t):
        return curve((0, 1.0), (0.04, 0.98), (0.3, 0.92), (0.62, 0.95), (0.8, 1.06), (1, 1.12))(t)

    def girth(self, a, t):
        return 1 + smooth(0.62, 0.95, t) * 0.24 * np.cos(2 * a)

    def way(self, t):
        return 0.003 * np.sin(5 * t + self.seed), 0.004 * np.sin(4 * t)

    def look(self, q):
        t, a = self.own(q)
        n = ring(a, 3.4, t, 5.0, self.seed + 13)
        rib = np.cos(a * 22 + 2.5 * np.sin(4 * t))
        col = mix((0.99, 0.985, 0.93), (0.92, 0.93, 0.8), smooth(0.4, 0.8, n))
        green = smooth(0.42, 0.66, t + 0.16 * (n - 0.5) + 0.03 * rib)
        deep = mix((0.42, 0.62, 0.24), (0.16, 0.38, 0.15), smooth(0.62, 0.86, t + 0.12 * (n - 0.5)))
        col = mix(col, mix((0.76, 0.86, 0.5), deep, smooth(0.5, 0.74, t)), green)
        # (the leaves' seams, one over another up its green)
        s = np.sin(a - 9.0 * (t - 0.6))
        seam = smooth(0.09, 0.02, np.abs(s)) * smooth(0.6, 0.72, t)
        col = mix(col, (0.1, 0.24, 0.1), 0.5 * seam)
        col = mix(col, (0.72, 0.82, 0.62), 0.22 * smooth(0.6, 0.9, rib) * green)
        cut = smooth(0.6, 0.86, np.abs(q.n[..., 1])) * smooth(0.975, 0.99, np.abs(2 * t - 1))
        x, z = self.way(t)
        r = np.hypot(q.p[..., 0] - x, q.p[..., 2] - z) / self.r
        rings = 0.5 + 0.5 * np.cos(r * 26)
        end = np.where((t > 0.5)[..., None], mix((0.8, 0.88, 0.58), (0.45, 0.62, 0.28), rings), mix((0.97, 0.95, 0.84), (0.8, 0.77, 0.58), rings))
        col = mix(col, end, cut)
        return wet(col, 0.26 + 0.12 * green, (1 - cut) * (0.0009 * rib + 0.0028 * (n - 0.5) - 0.003 * seam) - cut * 0.002 * rings, drops(q, self.seed, 0.14, 16.0) * (1 - cut))


class Eringi(Grown):
    """a king oyster mushroom, whole: its stem fat at the foot, its cap no wider than a lid, its gills run down under it"""
    side, blunt, far, n = 0.032, (3.4, 2.6), (0.8, 0.86), 8
    warm = (0.6, 0.47, 0.32)

    def stout(self, t):
        return curve((0, 0.62), (0.05, 0.74), (0.2, 0.8), (0.45, 0.64), (0.68, 0.6), (0.78, 0.7), (0.845, 0.98), (0.9, 1.0), (0.96, 0.82), (1, 0.6))(t)

    def girth(self, a, t):
        return 1 + 0.045 * np.cos(2 * a + self.seed) + 0.03 * np.cos(3 * a + 5 * t)

    def way(self, t):
        return 0.018 * (t - 0.4) ** 2, 0.008 * np.sin(4 * t)

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, 13, self.seed + 13, 4)
        thread = ring(a, 5.0, t, 1.6, self.seed + 5)
        stem = mix((1.0, 0.975, 0.9), (0.9, 0.82, 0.66), smooth(0.45, 0.85, 0.6 * thread + 0.4 * n))
        stem = mix(stem, (0.78, 0.66, 0.48), smooth(0.06, 0.0, t) * 0.7)
        crown = mix((0.44, 0.31, 0.21), (0.68, 0.52, 0.37), smooth(0.3, 0.75, n))
        crown = mix(crown, (0.82, 0.68, 0.5), smooth(0.9, 0.85, t) * 0.6)
        cap = smooth(0.835, 0.865, t)
        gill = np.exp(-((t - 0.8) / 0.045) ** 2) * (1 - cap)
        rib = 0.5 + 0.5 * np.cos(a * 34)
        col = mix(mix(stem, mix((0.86, 0.74, 0.55), (0.98, 0.93, 0.8), rib), gill), crown, cap)
        return col, 0.62 - 0.2 * cap, 0.0016 * (thread - 0.5) + 0.002 * gill * rib + 0.0028 * (n - 0.5), 0


class Lemon(Lump):
    """a lemon: its oil glands in pits all over it, a nipple at its flower's end, a green button at its stalk's; its long way along Y"""
    warm, hollow = (0.82, 0.62, 0.12), 0.3

    def __init__(self, name, long, thick, seed):
        self.name, self.half, self.r, self.seed = name, long / 2, thick / 2, seed

    def shape(self, c):
        s = squircle(c, 2.15)
        rad = np.hypot(s[..., 0], s[..., 2])
        up = s[..., 1]
        tip = np.where(up > 0, 0.15, 0.3) * np.exp(-(rad / np.where(up > 0, 0.3, 0.36)) ** 2)
        k = 1 + 0.03 * np.cos(3 * np.arctan2(s[..., 2], s[..., 0]) + self.seed)
        return xyz(s[..., 0] * self.r * k, (up * 0.82 + np.sign(up) * tip) * self.half, s[..., 2] * self.r * k)

    def look(self, q):
        n = fbm(q.p, 12, self.seed + 13, 3)
        d, _, who = cells(q.p, 62, self.seed + 3)
        pit = smooth(0.42, 0.12, d) * (0.4 + 0.6 * who)
        col = ramp(n, (0.25, (0.95, 0.79, 0.07)), (0.55, (0.99, 0.89, 0.15)), (0.85, (1.0, 0.95, 0.42)))
        col = mix(col, (0.93, 0.77, 0.07), 0.25 * pit)
        y = q.p[..., 1] / self.half
        col = mix(col, (0.7, 0.72, 0.16), smooth(0.8, 0.98, np.abs(y)) * 0.55)
        rad = np.hypot(q.p[..., 0], q.p[..., 2])
        col = mix(col, (0.4, 0.45, 0.16), smooth(0.013, 0.009, rad) * (y > 0.8))
        return col, 0.24 + 0.1 * pit, -0.0012 * pit + 0.003 * (n - 0.5), 0


class Takuan(Grown):
    """a whole pickled radish (沢庵): hung up to dry before it was pickled, so wrinkled along its length, yellow, its leaves cut off"""
    side, blunt, far = 0.044, (2.6, 3.6), (0.45, 0.7)
    warm = (0.8, 0.5, 0.09)

    def stout(self, t):
        return curve((0, 0.4), (0.04, 0.56), (0.12, 0.74), (0.3, 0.9), (0.6, 1.0), (0.88, 0.97), (0.97, 0.86), (1, 0.7))(t)

    def girth(self, a, t):
        return 1 + 0.035 * np.cos(2 * a + 4 * t + self.seed) + 0.02 * np.cos(5 * a + 3 * np.sin(5 * t))

    def way(self, t):
        return 0.014 * (2 * t - 1) ** 2, 0.005 * np.sin(4 * t)

    def look(self, q):
        t, a = self.own(q)
        n = fbm(q.p, (15, 9, 15), self.seed + 13, 4)
        fold = 0.55 * ring(a + 0.08 * np.sin(5 * t), 11.0, t, 2.2, self.seed + 5) + 0.45 * ring(a, 23.0, t, 3.5, self.seed + 6)
        col = ramp(0.6 * n + 0.4 * fold, (0.25, (0.93, 0.7, 0.1)), (0.5, (0.975, 0.8, 0.17)), (0.75, (1.0, 0.89, 0.36)))
        line = dashes(a, t * self.L, 34, 0.9, self.seed + 2, 0.22, 0.66) * smooth(0.96, 0.85, t)
        col = mix(col, (0.74, 0.5, 0.06), 0.45 * line)
        cut = smooth(0.7, 0.92, q.n[..., 1]) * smooth(0.97, 0.99, t)
        col = mix(col, (1.0, 0.93, 0.56), cut * 0.8)
        return wet(col, 0.2 + 0.14 * n, (1 - cut) * 0.0042 * (fold - 0.5) - 0.0018 * line + 0.0014 * (n - 0.5), drops(q, self.seed, 0.24, 15.0))


class Tofu(Lump):
    """a block of silken tofu out of its water, as big as it's served (stovefood's TOFU), its cut edges a little soft"""
    grid, warm, hollow = (3, 1, 2), (0.72, 0.62, 0.48), 0.3
    size = (0.082, 0.033, 0.063)

    def __init__(self, name, seed):
        self.name, self.seed = name, seed

    def shape(self, c):
        s = squircle(c, 11.0)
        return xyz(s[..., 0] * self.size[0], s[..., 1] * self.size[1], s[..., 2] * self.size[2])

    def look(self, q):
        n = fbm(q.p, 17, self.seed + 1, 3)
        d, _, who = cells(q.p, 88, self.seed + 3)
        pore = smooth(0.2, 0.08, d) * (who > 0.6)
        col = mix(mix((0.95, 0.925, 0.86), (1.0, 0.99, 0.955), smooth(0.25, 0.7, n)), (0.86, 0.82, 0.73), pore * 0.6)
        return wet(col, 0.3, 0.0016 * (n - 0.5) - 0.0012 * pore, drops(q, self.seed, 0.2, 17.0))


def plain(look):
    """(a look of these takes a fourth thing it doesn't say)"""
    return lambda self, q: look(self, q)[:3]


for k in (Eringi, Lemon):
    k.look = plain(k.look)


def light(c):
    """a painted colour as light"""
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def raw_chicken(c, q):
    """a chunk of thigh (foodmeat's Chunk) as it's cut: pink and wet, pale threads and a little fat in it, its skin cream"""
    k = c.skin(q)
    big, blot = fbm(q.p, 9, c.seed + 15, 2), fbm(q.p, 21, c.seed + 13, 4)
    along = (q.p * c.fibre).sum(-1)[..., None] * c.fibre
    grain_ = fbm(askew((q.p - along) + along * 0.16 + 0.004 * fbm(askew(q.p), 26, c.seed + 6, 3)[..., None]), 66, c.seed + 5, 3)
    meat = ramp(big, (0.25, (0.86, 0.53, 0.48)), (0.5, (0.94, 0.66, 0.59)), (0.75, (0.98, 0.76, 0.68)))
    meat = mix(meat, (0.78, 0.4, 0.36), smooth(0.52, 0.34, grain_) * 0.4)
    meat = mix(meat, (1.0, 0.88, 0.81), smooth(0.58, 0.74, grain_) * 0.55)
    meat = mix(meat, (1.0, 0.93, 0.79), smooth(0.68, 0.78, noise(q.p, 24, c.seed + 31)) * 0.85)
    skin = ramp(blot, (0.3, (1.0, 0.93, 0.78)), (0.55, (0.98, 0.86, 0.66)), (0.8, (0.93, 0.75, 0.53)))
    return finish(q, mix(meat, skin, k), warm=(0.84, 0.52, 0.46), hollow=0.3), 0.3 + 0.3 * (blot - 0.5) - 0.05 * k, 0 * q.u, np.clip(q.cav, 0, 1)


def raw_rice(c, q, grain=None):
    """a rice ball (foodloose's RiceBall) before it's toasted: its grains white, what's between them hardly darker (or as `grain` paints them),
    its band of seaweed"""
    g, who, up = foodkit.rice(q, c.seed, c.GRAIN)
    on, k = c.band(q)
    col = grain(g, who, up) if grain else mix((0.87, 0.82, 0.71), mix((0.95, 0.925, 0.86), (1.0, 0.99, 0.96), who), smooth(0.02, 0.3, g))
    sea = mix((0.035, 0.06, 0.045), (0.1, 0.16, 0.09), smooth(0.35, 0.75, fbm(q.p, (60, 60, 20), c.seed + 7, 3)))
    col = mix(col, mix(sea, (0.2, 0.25, 0.14), smooth(0.0035, 0.0, np.abs(k)) * 0.6), on)
    return finish(q, col, warm=(0.8, 0.72, 0.6), hollow=0.25), mix(0.34, 0.42, on), 0 * q.u, 0.5 * (1 - g) * (1 - on)


def one(food, k, name, fresh=None, turn=None):
    """piece `k` of one of the grill's foods by itself, as it was made, before it was laid along its rod (or turned `turn`); as it's put on the
    fire: raw, what the grill's own have in their corners (Part's `raw`, a multiplier of light) painted into its colour, or painted anew (`fresh`,
    of what made it, its skin softer)"""
    p = food.parts[k]
    done, raw = p.paint, np.asarray((1, 1, 1) if p.raw is None else p.raw, F32)
    if fresh:
        done, raw, skin = (lambda q, c=done.__self__: fresh(c, q)), np.ones(3, F32), p.relief
        p.relief = lambda q: 0.6 * skin(q)

    def paint(q):
        col, *rest = done(q)
        c = np.clip(light(np.asarray(col, F32)) * raw, 0, 1)
        return (np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055).astype(F32), *rest)
    p.where, p.name, p.puff, p.raw, p.paint = np.eye(4, dtype=F32) if turn is None else np.asarray(turn, F32), name, None, None, paint
    return Food(name, [p])


def whole(v):
    """a thing that's one piece"""
    return Food(v.name, [v.part()])


def cap(name, r, high, seed, star):
    """a shiitake, the star cut in its cap already (uncut, brown and round, it read as a chestnut)"""
    return Food(name, foodveg.Shiitake(name, r, high, seed, 0, 1, 0, star).parts())


# =====================================================================
# What it's kept in
# =====================================================================

def board(l, h, t, where, name, look, n=(1, 1, 1), r=0.0035, seen="+x -x +y +z -z"):
    """a board, `l` along its own x (its grain), `h` up, `t` thick, its edges eased; only those of its faces that are `seen`"""
    half = np.asarray((l / 2, h / 2, t / 2), F32)

    def shape(c):
        p = c * half
        d = p - np.clip(p, -(half - r), half - r)
        far = np.linalg.norm(d, axis=-1, keepdims=True)
        return p - d + d * np.where(far > 1e-9, r / np.maximum(far, 1e-9), 1)
    seed = foodkit.crc(name)
    faces = [p for p in cushion(shape, *n) if p.tag in seen.split()]
    return Part(faces, lambda q: (*look(q, seed), 0 * q.u, np.clip(q.cav, 0, 1)), lambda q: 0.0012 * (grain(q, seed)[0] - 0.5), where=where, seed=seed, name=name)


def grain(q, seed):
    """a cedar board's grain: how pale each point is in it (its rings cut along, a knot's eye now and then), and its fine threads"""
    p = q.p + np.asarray((0.17 * (seed % 13), 0.31 * (seed % 7), 0), F32)
    wave = fbm(p, (2.4, 9, 9), seed, 2)
    rings = 0.5 + 0.5 * np.sin((p[..., 1] + p[..., 2]) * 150 + 13 * wave)
    return 0.6 * rings + 0.4 * noise(p, (7, 160, 160), seed + 3), noise(p, (10, 240, 240), seed + 5)


def cedar(q, seed):
    """pale cedar, a crate's: planed, handled, its ends' grain dark"""
    pale, thread = grain(q, seed)
    n = fbm(q.p, 6, seed + 9, 3)
    col = ramp(pale, (0.1, (0.72, 0.5, 0.29)), (0.5, (0.86, 0.66, 0.42)), (0.95, (0.95, 0.79, 0.56)))
    col = mix(col, (0.62, 0.42, 0.25), 0.35 * smooth(0.55, 0.85, n) + 0.12 * thread)
    end = np.abs(q.n[..., 0]) > 0.8
    col = np.where(end[..., None], mix((0.66, 0.45, 0.27), (0.8, 0.6, 0.38), thread), col)
    return finish(q, col, (0.56, 0.4, 0.3), 0.3, 0.3), 0.62 + 0.1 * (n - 0.5)


def crate(name, w, d, h, t):
    """a low open crate of five boards (its foot's middle the origin, `w` along x, `d` along z): its ends between its sides"""
    f = 0.012
    flat = [("x", 90)]
    return Food(name, [
        board(w - 2 * t, d - 2 * t, f, turned(flat, 0, (0, f / 2, 0)), "floor", cedar, n=(4, 4, 1), seen="-z"),
        *(board(w, h, t, turned("y", 0 if s > 0 else 180, (0, h / 2, s * (d - t) / 2)), "side%d" % s, cedar, n=(4, 1, 1)) for s in (1, -1)),
        *(board(d - 2 * t, h, t, turned("y", 90 * s, (s * (w - t) / 2, h / 2, 0)), "end%d" % s, cedar, n=(4, 1, 1)) for s in (1, -1))],
        look={"texels": 0.42})


def basket(name, r, h):
    """a round basket of split bamboo, shallow: woven over and under, its rim bound"""
    foot, wall = 0.76 * r, 0.006
    pts = [(0.0, 0.0), (foot, 0.0), (foot + 0.012, 0.004), (r - 0.012, h - 0.016), (r - 0.001, h - 0.009), (r, h - 0.002), (r - 0.006, h), (r - 0.013, h - 0.004),
           (r - 0.012 - wall, h - 0.016), (foot + 0.002, 0.004 + wall), (foot - 0.012, wall), (0.0, wall)]
    lathe = Lathe(pts)
    ws = [float(lathe.s[i]) for i in (1, 3, 5, 7, 10)]
    side, _, floor = loft(lathe.body, 16, ws)
    seed = foodkit.crc(name)

    def weave(q):
        """how high each point stands on the strand it's on, which strand (its own number), and how much of it's the rim"""
        x, y, z = q.p[..., 0], q.p[..., 1], q.p[..., 2]
        rad, a = np.hypot(x, z), np.arctan2(z, x)
        rim = smooth(h - 0.018, h - 0.014, y)
        if q.tag.endswith("end1"):
            i, j = x / 0.0165, z / 0.0165
        else:
            i, j = (y * 1.05 + rad) / 0.0125, a / TAU * 40
        fi, fj = i - np.floor(i) - 0.5, j - np.floor(j) - 0.5
        over = (np.floor(i) + np.floor(j)) % 2 < 0.5
        hi = np.where(over, np.sqrt(np.clip(1 - (2.1 * fi) ** 2, 0, 1)) * (0.55 + 0.45 * np.cos(math.pi * fj)), np.sqrt(np.clip(1 - (2.1 * fj) ** 2, 0, 1)) * (0.55 + 0.45 * np.cos(math.pi * fi)))
        own = np.where(over, np.floor(i) * 7.31, np.floor(j) * 3.17 + 91)
        # (bound round and round, slanting)
        b = a / TAU * 46 + y * 60
        fb = b - np.floor(b) - 0.5
        bound = np.sqrt(np.clip(1 - (2.05 * fb) ** 2, 0, 1))
        return mix(hi, bound, rim), np.where(rim > 0.5, np.floor(b) * 5.7 + 300, own), rim

    def paint(q):
        up, own, rim = weave(q)
        n = fbm(q.p, 30, seed + 4, 3)
        who = noise(np.stack([own, 0 * own, 0 * own + 0.5], -1), 1.0, seed + 6)
        col = ramp(0.6 * who + 0.4 * n, (0.2, (0.72, 0.5, 0.25)), (0.5, (0.87, 0.68, 0.38)), (0.85, (0.95, 0.82, 0.55)))
        col = mix(col, (0.36, 0.22, 0.11), smooth(0.42, 0.08, up) * 0.85)
        return finish(q, col, (0.5, 0.34, 0.22), 0.4, 0.3), 0.5 - 0.12 * up, 0 * q.u, np.clip(q.cav, 0, 1)
    return Food(name, [Part([side, floor], paint, lambda q: 0.0032 * weave(q)[0], seed=seed, name=name)], look={"texels": 0.62})


# (the size of each: along x, along z, how high; its boards' thickness)
ROOTS = (0.565, 0.68, 0.085, 0.016)
CAPS = (0.56, 0.385, 0.08, 0.014)
ROUND = (0.1375, 0.075)

FOODS = {
    "Daikon0": lambda: Daikon("Daikon0", 0.46, 0.132, 15).food(),
    "Carrot0": lambda: Carrot("Carrot0", 0.275, 0.088, 7, 0.012).food(),
    "Carrot1": lambda: Carrot("Carrot1", 0.287, 0.083, 26, -0.01).food(),
    "Leek0": lambda: whole(Leek("Leek0", 0.78, 0.058, 9)),
    "Shiitake0": lambda: cap("Shiitake0", 0.08, 0.096, 611, 14),
    "Shiitake1": lambda: cap("Shiitake1", 0.077, 0.1, 652, 40),
    "Eringi0": lambda: whole(Eringi("Eringi0", 0.272, 0.126, 31)),
    "Asparagus0": lambda: one(foodveg.asparagus(), 2, "Asparagus0"),
    "Shishito0": lambda: one(foodveg.shishito(), 1, "Shishito0"),
    "Shishito1": lambda: one(foodveg.shishito(), 4, "Shishito1"),
    # (the slimmest of the seven: with the ridges they've got (item 1846) the stoutest no longer go three abreast in the basket)
    "Okra0": lambda: one(foodveg.okra(), 4, "Okra0"),
    "Chicken0": lambda: one(foodmeat.yakitori(), 0, "Chicken0", raw_chicken),
    "Chicken1": lambda: one(foodmeat.yakitori(), 4, "Chicken1", raw_chicken),
    "Pork0": lambda: one(foodmeat.pork_belly(), 1, "Pork0"),
    "Pork1": lambda: one(foodmeat.pork_belly(), 4, "Pork1"),
    "Sausage0": lambda: one(foodmeat.sausage(), 1, "Sausage0"),
    "Cake0": lambda: one(foodmeat.blood_cake(), 2, "Cake0"),
    "Tofu0": lambda: whole(Tofu("Tofu0", 23)),
    "Takuan0": lambda: whole(Takuan("Takuan0", 0.44, 0.094, 8)),
    "Mochi0": lambda: one(foodloose.net_mochi(), 0, "Mochi0"),
    "Lemon0": lambda: whole(Lemon("Lemon0", 0.17, 0.118, 5)),
    "RootCrate": lambda: crate("RootCrate", *ROOTS),
    "CapCrate": lambda: crate("CapCrate", *CAPS),
    "Basket": lambda: basket("Basket", *ROUND),
}
PAGES = {"Larder": list(FOODS)}


def harvest(name="Larder"):
    """all of them by name, a mesh each with the page's material on it, standing as the room does in Blender's frame (the kit's y up is z there)"""
    from mathutils import Matrix
    foods = [FOODS[k]() for k in PAGES[name]]
    page = foodkit.Page(name, foods).bake()
    mat = foodkit.material(name, foodkit.to_image("T_" + name, page.colour), foodkit.to_image(f"T_{name}_N", page.normal, data=True),
                           foodkit.to_image(f"T_{name}_M", foodkit.half(page.mask), data=True))
    for f in foods:
        f.me.transform(Matrix.Rotation(math.pi / 2, 4, "X"))
        while f.me.color_attributes:
            f.me.color_attributes.remove(f.me.color_attributes[0])
        f.me.materials.append(mat)
    return {f.name: f.me for f in foods}


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:]
    import foodlook
    foodlook.main(argv, FOODS, PAGES)
