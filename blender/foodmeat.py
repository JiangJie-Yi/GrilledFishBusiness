"""The grill's meat on its sticks (items 1824, 1831; food.py's list, foodkit.py's surfaces)."""
import math

import numpy as np

from foodkit import (F32, TAU, Food, Lathe, Part, across, askew, cells, crc, cushion, fbm, finish, loft, mix, noise, ramp, round_rod, smooth, squircle, turned, unit, xyz)


# =====================================================================
# Yakitori (ねぎま): four great pieces of thigh, three of leek between
# =====================================================================

class Chunk:
    """a piece of chicken thigh, folded on itself as it's threaded: lumps of muscle, a fold, its fibres, a flap of skin crisped on one side"""

    def __init__(self, name, size, seed, skin_side, at, turn=0.0):
        self.name, self.size, self.seed, self.at = name, np.asarray(size, F32) / 2, seed, at
        r = np.random.RandomState(seed)
        self.d = unit(np.asarray(skin_side, F32))
        # (two folds, askew of each other: one of them's seen from whichever side it comes to lie on its plate, off its stick)
        self.fold = unit(np.asarray([0.25 + 0.3 * r.rand(), r.rand() - 0.5, 0.9], F32))
        self.off = (r.rand() - 0.5) * 0.25
        self.fold2 = unit(np.asarray([0.75, 0.55 * (1 if r.rand() < 0.5 else -1), 0.35 * (r.rand() - 0.5)], F32))
        self.off2 = (0.18 + 0.2 * r.rand()) * (1 if r.rand() < 0.5 else -1)
        self.fibre = unit(np.asarray([r.rand() * 0.6, r.rand() - 0.5, 1.0], F32))
        self.turn = turn

    def shape(self, c):
        # (a cut of thigh, cornered, not a ball: a rounded box lumped unevenly)
        s = squircle(c, 3.3)
        lump = (fbm(s, 1.15, self.seed, 2) - 0.5) * 0.46
        # (pinched where the folds run round it)
        f = (s * self.fold).sum(-1) - self.off
        g = (s * self.fold2).sum(-1) - self.off2
        lump = lump - 0.12 * np.exp(-(f / 0.24) ** 2) - 0.09 * np.exp(-(g / 0.24) ** 2)
        return s * (1 + lump)[..., None] * self.size * 1.06

    def relief(self, q):
        f, g = self.crease(q), self.crease(q, 1)
        h = -0.017 * np.exp(-(np.abs(f) / 0.2) ** 1.5) + 0.004 * np.exp(-((np.abs(f) - 0.4) / 0.2) ** 2)
        h += -0.012 * np.exp(-(np.abs(g) / 0.18) ** 1.5) + 0.003 * np.exp(-((np.abs(g) - 0.36) / 0.18) ** 2)
        skin = self.skin(q)
        along = (q.p * self.fibre).sum(-1)[..., None] * self.fibre
        lump_ = fbm(askew(q.p), 26, self.seed + 6, 3)
        str_ = fbm(askew((q.p - along) + along * 0.16 + 0.004 * lump_[..., None]), 66, self.seed + 5, 3) - 0.5
        h += (1 - skin) * (0.0085 * str_ + 0.0075 * (lump_ - 0.5))
        d1, _, who = cells(q.p, 44, self.seed + 7)
        h += skin * (0.0034 * smooth(0.6, 0.12, d1) * (0.4 + 0.6 * who) + 0.0045 * (fbm(q.p, 20, self.seed + 9, 2) - 0.5) + 0.002)
        return h

    def crease(self, q, k=0):
        """how far each point is from the fold it's threaded over on, or its other one (its own half sizes)"""
        s = q.p / self.size
        way, off = ((self.fold, self.off), (self.fold2, self.off2))[k]
        return (s * way).sum(-1) - off + 0.3 * (fbm(s, 1.5, self.seed + 3 + 4 * k, 2) - 0.5)

    def skin(self, q):
        s = unit(q.p / self.size)
        a = (s * self.d).sum(-1) + 0.42 * (fbm(q.p, 13, self.seed + 11, 3) - 0.5)
        return smooth(0.42, 0.52, a)

    def paint(self, q):
        k = self.skin(q)
        blot = fbm(q.p, 21, self.seed + 13, 4)
        big = fbm(q.p, 9, self.seed + 15, 2)
        meat = ramp(big, (0.25, (0.9, 0.67, 0.45)), (0.5, (0.96, 0.79, 0.59)), (0.75, (0.88, 0.63, 0.41)))
        along = (q.p * self.fibre).sum(-1)[..., None] * self.fibre
        str_ = fbm(askew((q.p - along) + along * 0.16 + 0.004 * fbm(askew(q.p), 26, self.seed + 6, 3)[..., None]), 66, self.seed + 5, 3)
        meat = mix(meat, meat * np.asarray((0.72, 0.55, 0.42), F32), smooth(0.54, 0.36, str_) * 0.6)
        meat = mix(meat, (0.98, 0.86, 0.68), smooth(0.58, 0.74, str_) * 0.45)
        crisp = ramp(blot, (0.3, (0.93, 0.68, 0.34)), (0.55, (0.85, 0.52, 0.2)), (0.8, (0.66, 0.34, 0.12)))
        col = mix(meat, crisp, k)
        # (its corners and what's proud of it scorched dark, its faces a deep gold, its fold the palest)
        corner = smooth(0.86, 0.62, np.abs(q.n).max(-1))
        burn = 0.45 + 0.75 * (blot - 0.5) + 0.32 * q.edge - 0.22 * q.cav + 0.14 * k + 0.38 * corner * smooth(0.36, 0.58, fbm(q.p, 12, self.seed + 21, 3)) + 0.08 * smooth(0.35, 0.95, np.abs(q.n[..., 1]))
        # (what's proud of its grain browns first: the grain's what's seen of it, done)
        burn = burn + (1 - k) * 0.55 * (str_ - 0.5) - 0.2 * np.exp(-(self.crease(q) / 0.18) ** 2) - 0.14 * np.exp(-(self.crease(q, 1) / 0.16) ** 2)
        # (wet with its own fat, not varnished: its glints broken by its grain, tight only on the skin)
        rough = np.clip(0.47 + 0.4 * (blot - 0.5) - 0.17 * k, 0.2, 0.8)
        return finish(q, col, warm=(0.5, 0.27, 0.17)), rough, np.clip(burn, 0, 1), np.clip(q.cav * 1.1 + 0.15 * (1 - q.ao), 0, 1)

    def part(self):
        n = [max(2, round(2 * t / 0.041)) for t in self.size]
        return Part(cushion(self.shape, *n, even=0.5), self.paint, self.relief, where=turned("x", self.turn, (self.at, 0, 0)), seed=self.seed, name=self.name,
                    raw=(1.02, 0.7, 0.68))


class Leek:
    """a length of white leek run through its side, across the stick (Z): its cut ends in rings, its outside caught by the fire"""

    def __init__(self, name, long, thick, seed, at, turn=0.0, green=0.0, side=0.042):
        self.name, self.long, self.r, self.seed, self.at, self.turn, self.green, self.side = name, long, thick / 2, seed, at, turn, green, side

    def body(self, u, w):
        # (w: its lower cut face out from the middle, up its side, its upper face in to the middle)
        a, b = 0.12, 0.88
        r = np.where(w < a, w / a, np.where(w > b, (1 - w) / (1 - b), 1.0))
        z = np.where(w < a, 0.0, np.where(w > b, 1.0, (w - a) / (b - a)))
        # (its edges eased by a hair; its ends a little domed as its middle's pushed up by the heat)
        ease = np.clip((r - 0.86) / 0.14, 0, 1) ** 2 * 0.05
        z = np.where(w < a, ease - 0.05 * (1 - r * r), np.where(w > b, 1 - ease + 0.05 * (1 - r * r), z * 0.9 + 0.05))
        # (pressed a little flat, waisted where the stick goes through)
        c, s = np.cos(u * TAU), np.sin(u * TAU)
        rr = self.r * r * (1 + 0.05 * (2 * z - 1) ** 2 - 0.02)
        return xyz(rr * c, rr * s * 0.94, (z - 0.5) * self.long)

    def part(self):
        a = 0.12
        rings = np.concatenate([[a], a + (0.76) * np.linspace(0, 1, max(2, round(self.long / self.side)) + 1)[1:-1], [1 - a]])
        return Part(loft(self.body, 8, rings), self.paint, self.relief, where=turned([("z", self.turn), ("x", 0)], 0, (self.at, 0, 0)), seed=self.seed, name=self.name)

    def ends(self, q):
        return smooth(0.9, 0.97, np.abs(q.p[..., 2]) / (self.long / 2) + 0.0) * smooth(0.5, 0.8, np.abs(q.n[..., 2]))

    def relief(self, q):
        e = self.ends(q)
        r = np.hypot(q.p[..., 0], q.p[..., 1] / 0.94) / self.r
        r = r + 0.05 * (fbm(q.p, 14, self.seed, 2) - 0.5)
        ring = np.mod(r * 4.6, 1.0)
        h = e * (0.0042 * smooth(0.0, 0.35, ring) * smooth(1.0, 0.82, ring) - 0.0026)
        ang = np.arctan2(q.p[..., 1], q.p[..., 0])
        rib = np.cos(ang * 22 + 2 * (noise(q.p, 9, self.seed + 1) - 0.5) * 3)
        h += (1 - e) * (0.0011 * rib + 0.004 * (fbm(q.p, (24, 24, 8), self.seed + 2, 3) - 0.5))
        # (its outer coat split and curled a little at one end)
        return h

    def paint(self, q):
        e = self.ends(q)
        r = np.hypot(q.p[..., 0], q.p[..., 1] / 0.94) / self.r + 0.05 * (fbm(q.p, 14, self.seed, 2) - 0.5)
        ring = np.mod(r * 4.6, 1.0)
        ang = np.arctan2(q.p[..., 1], q.p[..., 0])
        z = q.p[..., 2] / self.long + 0.5
        streak = noise(np.stack([np.cos(ang) * 3, np.sin(ang) * 3, z * 0.8], -1), 4.2, self.seed + 3)
        white = mix((0.95, 0.94, 0.8), (0.82, 0.86, 0.6), smooth(0.4, 0.75, streak))
        grn = mix((0.55, 0.7, 0.32), (0.34, 0.55, 0.2), smooth(0.35, 0.8, streak))
        side = mix(white, grn, np.clip(self.green * smooth(0.0, 0.9, z + self.green - 0.5 + 0.2 * (streak - 0.5)), 0, 1))
        cut = mix((0.97, 0.95, 0.8), (0.79, 0.83, 0.5), smooth(0.3, 0.0, ring) + smooth(0.8, 1.0, ring))
        cut = mix(cut, (0.86, 0.88, 0.62), smooth(0.3, 0.0, r) * 0.6)
        col = mix(side, cut, e)
        blot = fbm(q.p, (18, 18, 11), self.seed + 13, 4)
        # (scorched in streaks along it where it lay to the fire, its cut ends pale)
        str2 = noise(np.stack([np.cos(ang) * 3, np.sin(ang) * 3, z * 0.9], -1), 2.3, self.seed + 8)
        mid = 0.32 + 0.36 * (self.seed * 0.618 % 1)
        band = np.exp(-((z - mid - 0.3 * (noise(q.p, 13, self.seed + 9) - 0.5)) / 0.19) ** 2)
        burn = 0.24 + 0.9 * (blot - 0.5) + 0.3 * q.edge + 0.56 * smooth(0.4, 0.8, str2 + 0.25 * (blot - 0.5)) * band * (1 - e) * smooth(0.2, 0.9, np.abs(q.n[..., 1])) - 0.08 * e
        rough = np.clip(0.36 + 0.35 * (blot - 0.5), 0.15, 0.8)
        return finish(q, col, warm=(0.6, 0.5, 0.3), hollow=0.5), rough, np.clip(burn, 0, 1), np.clip(q.cav + e * 0.2, 0, 1)


def yakitori():
    parts, x = [], -0.33
    r = np.random.RandomState(crc("Yakitori"))
    plan = [("m", 0.118), ("n", 0.083), ("m", 0.114), ("n", 0.086), ("m", 0.12), ("n", 0.082), ("m", 0.112)]
    sides = [(0.1, 1, 0.3), (0.2, -1, 0.5), (-0.2, 0.9, -0.5), (0.1, -1, -0.2)]
    m = n = 0
    for kind, along in plan:
        x += along / 2
        if kind == "m":
            size = (along * 1.03, 0.108 + 0.012 * r.rand(), 0.122 + 0.014 * r.rand())
            parts.append(Chunk("meat%d" % m, size, 501 + 37 * m, sides[m], x, (r.rand() - 0.5) * 16).part())
            m += 1
        else:
            parts.append(Leek("leek%d" % n, 0.134 + 0.008 * r.rand(), along, 811 + 29 * n, x, 0, green=(0.0, 0.85, 0.25)[n]).part())
            n += 1
        x += along / 2 + 0.0005
    return Food("Yakitori", parts)


# =====================================================================
# Pork belly (豚バラ): thick folds of it, fat and lean in bands across the stick
# =====================================================================

class Belly:
    """a thick slice of pork belly: its bands of lean and fat running across the stick, its fat blistered and clear, its edges crisp"""

    def __init__(self, name, size, seed, at, turn=0.0, tilt=0.0):
        self.name, self.size, self.seed = name, np.asarray(size, F32) / 2, seed
        self.where = turned([("x", turn), ("y", tilt)], 0, (at, 0, 0))
        r = np.random.RandomState(seed)
        self.ph = r.rand(4) * TAU
        # (where its bands change along the stick, lean to fat to lean: each slice's own)
        self.bands = np.cumsum([0.0, 0.2 + 0.05 * r.rand(), 0.17 + 0.05 * r.rand(), 0.24 + 0.05 * r.rand(), 0.17 + 0.04 * r.rand()])

    def shape(self, c):
        s = squircle(c, 4.6)
        x, y, z = s[..., 0] * self.size[0], s[..., 1] * self.size[1], s[..., 2] * self.size[2]
        k = z / self.size[2]
        # (drawn up in the heat: bowed along the row, thinner at one end, its fat swollen)
        x = x + 0.012 * np.sin(k * 2.1 + self.ph[0]) * (0.6 + 0.4 * k)
        y = y * (1 + 0.1 * np.sin(k * 2.7 + self.ph[1])) + 0.009 * np.sin(k * 2.4 + self.ph[2])
        z = z * (1 + 0.06 * np.sin(s[..., 0] * 1.6 + self.ph[3]))
        return xyz(x, y, z)

    def layer(self, q):
        """which band each point's in: how much of it's fat (0..1), and how near a seam"""
        k = q.p[..., 2] / self.size[2]
        t = (q.p[..., 0] - 0.012 * np.sin(k * 2.1 + self.ph[0]) * (0.6 + 0.4 * k)) / self.size[0] / 2 + 0.5
        # (never ruled: the bands swell and thin along it, and break up at their edges)
        t = t + 0.34 * (fbm(q.p, (7, 9, 6), self.seed + 1, 2) - 0.5) + 0.12 * (fbm(q.p, (34, 34, 20), self.seed + 2, 2) - 0.5) + 0.05 * np.sin(k * 3 + self.ph[1])
        b = self.bands
        e = 0.04
        fat = smooth(b[1] - e, b[1] + e, t) * smooth(b[2] + e, b[2] - e, t) + smooth(b[3] - e, b[3] + e, t) * smooth(b[4] + e, b[4] - e, t)
        # (and threads of it through the lean)
        fat = np.maximum(fat, 0.75 * smooth(0.68, 0.78, noise(q.p, (44, 30, 11), self.seed + 3)))
        near = np.min([np.abs(t - v) for v in b[1:]], axis=0)
        return np.clip(fat, 0, 1), near

    def relief(self, q):
        fat, near = self.layer(q)
        grain = noise(q.p, (95, 95, 16), self.seed + 5) - 0.5
        h = (fbm(q.p, 13, self.seed + 6, 3) - 0.5) * 0.009
        h += (1 - fat) * (0.0026 * grain - 0.0012) + fat * (0.0032 + 0.0028 * (fbm(q.p, 34, self.seed + 7, 2) - 0.5))
        d1, _, who = cells(q.p, 50, self.seed + 8)
        h += fat * 0.0022 * smooth(0.5, 0.12, d1) * (who > 0.5)
        return h - 0.0022 * np.exp(-(near / 0.018) ** 2)

    def paint(self, q):
        fat, near = self.layer(q)
        blot = fbm(q.p, 19, self.seed + 13, 4)
        grain = noise(q.p, (95, 95, 16), self.seed + 5)
        lean = ramp(blot, (0.3, (0.86, 0.53, 0.38)), (0.55, (0.76, 0.42, 0.28)), (0.8, (0.6, 0.3, 0.19)))
        lean = mix(lean, lean * 0.76, smooth(0.5, 0.85, grain) * 0.7)
        white = ramp(fbm(q.p, 22, self.seed + 15, 3), (0.3, (1.0, 0.93, 0.78)), (0.6, (0.99, 0.84, 0.6)), (0.8, (0.96, 0.72, 0.42)))
        col = mix(lean, white, fat)
        corner = smooth(0.9, 0.62, np.abs(q.n).max(-1))
        burn = 0.38 + 0.95 * (blot - 0.5) + 0.3 * q.edge + 0.62 * corner * smooth(0.32, 0.56, fbm(q.p, 12, self.seed + 21, 3)) - 0.08 * fat + 0.1 * smooth(0.4, 0.95, np.abs(q.n[..., 1]))
        rough = np.clip(mix(0.44, 0.22, fat) + 0.35 * (blot - 0.5), 0.14, 0.8)
        return finish(q, col, warm=(0.5, 0.27, 0.17)), rough, np.clip(burn, 0, 1), np.clip(q.cav * 1.1, 0, 1)

    def part(self):
        n = [max(2, round(2 * t / 0.041)) for t in self.size]
        return Part(cushion(self.shape, *n, even=0.35), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(1.06, 0.74, 0.78))


def pork_belly():
    r = np.random.RandomState(crc("PorkBelly"))
    along = [0.106, 0.112, 0.104, 0.11, 0.106, 0.112]
    parts, x = [], -sum(along) / 2
    for i, a in enumerate(along):
        x += a / 2
        parts.append(Belly("slice%d" % i, (a * 1.02, 0.108 + 0.014 * r.rand(), 0.158 + 0.02 * r.rand()), 1201 + 53 * i, x, (r.rand() - 0.5) * 26, (r.rand() - 0.5) * 10).part())
        x += a / 2
    return Food("PorkBelly", parts)


# =====================================================================
# Sausages (香腸): four fat ones run through side by side, cut across so they open
# =====================================================================

class Link:
    """a sausage: its skin taut, dark and glossy, three cuts across its face opened over the coals, its ends pinched where it was tied"""

    def __init__(self, name, long, thick, seed, where):
        self.name, self.seed, self.where, self.L, self.r = name, seed, where, long, thick / 2
        r = np.random.RandomState(seed)
        self.bow, self.at = 0.018 * (0.6 + 0.8 * r.rand()), 0.012 * (r.rand() - 0.5)
        self.lathe = Lathe(round_rod(long, thick, lambda t: 1 - 0.05 * np.cos(t * TAU * 2 + seed), m=(2.6, 2.6)), bend=self.bend, n=8, side=0.031, rims=False)

    def bend(self, p):
        return p + xyz(self.bow * (1 - (2 * p[..., 1] / self.L) ** 2) - self.bow * 0.5, 0, 0)

    def cut(self, q):
        """(on the face out of the fire, own +Z, and the one in) how deep in a cut each point is, and its lip"""
        x = q.p[..., 0] - self.bow * (1 - (2 * q.p[..., 1] / self.L) ** 2) + self.bow * 0.5
        s = (q.p[..., 1] + 0.42 * x - self.at) / 0.062
        k = np.round(np.clip(s, -1.4, 1.4))
        reach = np.clip(1 - (np.abs(x) / (self.r * 0.82)) ** 2.2, 0, 1)
        d = np.abs(s - k) * 0.062 / np.maximum(0.0105 * reach, 1e-4)
        face = smooth(0.25, 0.45, np.abs(q.n[..., 2]))
        return smooth(1.05, 0.7, d) * face, np.exp(-((d - 1.35) / 0.35) ** 2) * face * (reach > 0.02)

    def relief(self, q):
        c, lip = self.cut(q)
        end = smooth(0.86, 1.0, np.abs(q.p[..., 1]) / (self.L / 2))
        ang = np.arctan2(q.p[..., 0], q.p[..., 2])
        d1, _, who = cells(q.p, 46, self.seed + 3)
        h = (fbm(q.p, 13, self.seed + 1, 2) - 0.5) * 0.004 + 0.0018 * smooth(0.5, 0.12, d1) * (who > 0.45) * (1 - c)
        return h - c * (0.0085 - 0.0032 * noise(q.p, 74, self.seed + 6)) + 0.0036 * lip + end * 0.0026 * np.cos(ang * 9)

    def paint(self, q):
        c, lip = self.cut(q)
        blot = fbm(q.p, 15, self.seed + 13, 4)
        skin = ramp(blot, (0.25, (0.85, 0.36, 0.2)), (0.5, (0.76, 0.27, 0.15)), (0.75, (0.58, 0.17, 0.1)))
        # (the fat in it showing through its skin, pale)
        d, _, who = cells(q.p, 48, self.seed + 9)
        skin = mix(skin, (0.95, 0.62, 0.42), smooth(0.42, 0.2, d) * (who > 0.55) * 0.55)
        meat = mix((0.93, 0.52, 0.4), (1.0, 0.86, 0.74), smooth(0.5, 0.25, d) * (who > 0.4))
        meat = mix(meat, (0.7, 0.3, 0.2), smooth(0.6, 0.85, noise(q.p, 60, self.seed + 10)) * 0.6)
        col = mix(skin, meat, c)
        burn = 0.3 + 1.0 * (blot - 0.5) + 0.3 * q.edge + 0.2 * smooth(0.55, 1, np.abs(q.n[..., 2])) + 0.3 * smooth(0.9, 1.0, np.abs(q.p[..., 1]) / (self.L / 2))
        burn = np.maximum(burn * (1 - c) + c * 0.22, lip * (0.6 + 0.6 * (blot - 0.4)))
        rough = np.clip(0.2 + 0.25 * (blot - 0.4) + 0.14 * c, 0.12, 0.7)
        return finish(q, col, warm=(0.48, 0.24, 0.18), hollow=0.45), rough, np.clip(burn, 0, 1), np.clip(q.cav + 0.3 * c, 0, 1)

    def part(self):
        return Part(self.lathe.patches(), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(1.08, 0.72, 0.78))


def sausage():
    r = np.random.RandomState(crc("Sausage"))
    n, pitch = 4, 0.114
    return Food("Sausage", [Link("link%d" % i, 0.292 + 0.014 * r.rand(), 0.108 + 0.004 * r.rand(), 1501 + 61 * i,
                                 across((i - (n - 1) / 2) * pitch, i % 2 == 1, 4 * (r.rand() - 0.5), 20 * (r.rand() - 0.5), 0.004 * (r.rand() - 0.5), 0.012 * (r.rand() - 0.5))).part()
                            for i in range(n)])


# =====================================================================
# Pig's blood cake (米血): thick blocks of black rice cake lacquered with sauce
# =====================================================================

class Cake:
    """a block of it: nearly black, the grains of rice standing in it, its corners soft, a glaze of soy paste run over it"""

    def __init__(self, name, size, seed, at, turn=0.0, tilt=0.0):
        self.name, self.size, self.seed = name, np.asarray(size, F32) / 2, seed
        self.where = turned([("x", turn), ("y", tilt)], 0, (at, 0, 0))

    def shape(self, c):
        s = squircle(c, 6.5)
        return s * self.size * (1 + 0.05 * (fbm(s, 1.2, self.seed, 2) - 0.5) + 0.03 * (1 - (s ** 4).max(-1)))[..., None]

    def grains(self, q):
        d1, d2, who = cells(q.p * np.asarray((1, 1, 0.62), F32), 66, self.seed + 3, 0.8)
        return smooth(0.62, 0.3, d1), who

    def relief(self, q):
        g, who = self.grains(q)
        return (fbm(q.p, 12, self.seed + 4, 2) - 0.5) * 0.006 + 0.003 * (g - 0.5) * (0.5 + 0.7 * who)

    def paint(self, q):
        g, who = self.grains(q)
        blot = fbm(q.p, 14, self.seed + 13, 4)
        col = mix((0.2, 0.09, 0.075), mix((0.32, 0.17, 0.14), (0.5, 0.31, 0.25), who), g)
        # (the sauce: thick over its upper faces, run down its sides)
        sauce = smooth(0.42, 0.62, fbm(q.p, (9, 9, 7), self.seed + 15, 3) + 0.12 * np.abs(q.n[..., 1]))
        col = mix(col, (0.36, 0.15, 0.06), sauce * 0.55)
        burn = 0.18 + 0.7 * (blot - 0.5) + 0.3 * q.edge + 0.2 * smooth(0.9, 0.66, np.abs(q.n).max(-1))
        rough = np.clip(mix(0.46, 0.17, sauce) + 0.2 * (blot - 0.5), 0.13, 0.7)
        return finish(q, col, warm=(0.5, 0.3, 0.25), hollow=0.4, ridge=0.1), rough, np.clip(burn, 0, 1), np.clip(q.cav + sauce * 0.3, 0, 1)

    def part(self):
        n = [max(2, round(2 * t / 0.038)) for t in self.size]
        return Part(cushion(self.shape, *n, even=0.2), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(0.94, 0.9, 0.95))


def blood_cake():
    r = np.random.RandomState(crc("BloodCake"))
    n, pitch = 5, 0.13
    return Food("BloodCake", [Cake("block%d" % i, (0.121, 0.112 + 0.008 * r.rand(), 0.17 + 0.012 * r.rand()), 1801 + 47 * i, (i - (n - 1) / 2) * pitch, 14 * (r.rand() - 0.5), 5 * (r.rand() - 0.5)).part()
                              for i in range(n)])
