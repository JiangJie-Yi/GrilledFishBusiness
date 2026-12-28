"""The market's rare fish (item 2032, the owner's 「有機會在市集採買到較划算or特殊的魚種，特殊魚貨可拿來料理自己吃、烤給員工犒賞、拿來當高級料理賣」): the eight of src/data/specialFish.ts,
made as the grill's own food is (docs/MODELING.md, foodkit.py, foodfish.py) and drawn by the same shader (roasting/foodLook), so that each of them is raw, golden, glazed or
burnt as any other; in a file of their own, to be taken into the hearth's model as the game loads it (roasting/marketFish).

    blender -b -t 4 --factory-startup --python blender/marketfish.py -- <project>              -> public/models/marketFish.glb
    blender -b -t 4 --factory-startup --python blender/marketfish.py -- <out dir> look [names] -> how they come out, without the game

A whole fish of 0.7 (35 cm at the bar), no more than 400 triangles each, one page of 1024 between the eight.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np                                                                   # noqa: E402

from foodfish import AWAY, Fillet, Fish, Opened, fin                                 # noqa: E402
from foodkit import (F32, TAU, Food, Page, Part, cells, crc, curve, cushion, even_rings, fbm, finish, loft, mix, noise, ramp, smooth, turned, xyz)  # noqa: E402

SIDE = 0.041


class Rare(Fish):
    """a whole one of them: its body's quads a little bigger than the everyday ones', eight round it as soon as they'll do"""

    def __init__(self, *a, side=SIDE, turn=1.25, fan=0, **k):
        super().__init__(*a, side=side, tail_at=(1, 0.5), **k)
        self.rings, self.fan = k.get("rings") or even_rings(self.body, *self.ends(), side=side, thin=True, turn=turn), fan

    def tail_fin(self):
        """(a tail with a round edge, not a fork: `fan` quads across it, one out)"""
        if not self.fan:
            return super().tail_fin()
        tl, ts, _ = self.tail
        xr = self.x0 + self.Lb - 0.012
        zr = float(self.zc(np.float32(xr)))

        def sheet(a, b):
            t = 2 * a - 1
            return xyz(xr + b * tl * np.sqrt(1 - 0.42 * t * t), 0.004 * np.sin(b * 3) * b, zr + t * (self.root * 0.42 + (ts - self.root * 0.42) * b ** 0.7))
        return self.fin(sheet, self.fan, 1, "tail", 0.007, rays=9)


# ---- 午仔魚 (four-finger threadfin): a blunt clear snout out over its mouth, a deep forked tail, all of it silver with gold on its fins

def threadfin_skin(fish, q, w, k, over, who):
    p = q.p
    wob = fbm(p, 15, q.seed + 1, 3) - 0.5
    back = smooth(0.18, 0.78, k + wob * 0.2)
    flank = ramp((k + 1) / 2, (0.0, (0.98, 0.94, 0.85)), (0.3, (0.95, 0.94, 0.89)), (0.55, (0.86, 0.88, 0.86)), (0.75, (0.72, 0.76, 0.74)), (1, (0.55, 0.6, 0.58)))
    deep = ramp((k + 1) / 2, (0.55, (0.55, 0.62, 0.62)), (0.8, (0.36, 0.44, 0.46)), (1.0, (0.24, 0.31, 0.34)))
    col = mix(flank, deep, back)
    # (its fat's gold along its side, and at the root of its fins)
    col = mix(col, (0.96, 0.8, 0.46), np.exp(-((k + 0.3) / 0.24) ** 2) * 0.34)
    line = 0.5 + 0.5 * np.cos(k * 30 + wob)
    col = mix(col, col * 0.86, smooth(0.7, 1.0, line) * smooth(0.3, 0.42, w) * 0.4)
    col = mix(col, col * 0.82, over ** 3 * 0.55)
    return np.clip(col, 0, 1), 0.8 * (1 - back * 0.35)


THREADFIN = dict(
    name="Threadfin", length=0.74, height=0.205, thick=0.136,
    top=[(0, 0.3), (0.045, 0.5), (0.12, 0.72), (0.25, 0.94), (0.37, 1.0), (0.54, 0.88), (0.72, 0.58), (0.87, 0.3), (1, 0.2)],
    under=[(0, 0.2), (0.045, 0.42), (0.12, 0.72), (0.26, 0.96), (0.4, 1.0), (0.56, 0.88), (0.72, 0.58), (0.87, 0.3), (1, 0.2)],
    wide=[(0, 0.34), (0.05, 0.56), (0.14, 0.82), (0.27, 0.98), (0.42, 1.0), (0.6, 0.84), (0.76, 0.54), (0.9, 0.28), (1, 0.06)],
    tail=(0.185, 0.132, 0.62), root=0.034, wave=0.014, eye=(0.085, 0.13, 0.0215), gill=0.242, mouth=(0.075, -0.62), scale=0.0165, scale_h=0.0009,
    cuts=[(0.45, 0.08, 0.135, 0.034, 62), (0.585, 0.04, 0.12, 0.032, 62)],
    fins=[("edge_fin", ("dorsal", 0.28, 0.4, 0.062), dict(spines=6, nu=2)), ("edge_fin", ("dorsal2", 0.55, 0.72, 0.05), dict(spines=6, nu=2, peak=0.16)),
          ("edge_fin", ("anal", 0.55, 0.72, 0.048), dict(spines=6, nu=2, peak=0.16, under=True)), ("edge_fin", ("pelvic", 0.32, 0.4, 0.04), dict(spines=3, nu=1, under=True, rake=1.0))],
    pectoral=(0.275, -0.52, 0.14, 0.04, 8), raw=(0.92, 1.0, 1.06), salt=0.76, blistered=1.1, cool=0.1, skin=threadfin_skin)


# ---- 白帶魚 (largehead hairtail): a ribbon of polished silver, its fin all down its back, its jaw full of teeth, its tail run out to a thread

def tachiuo_skin(fish, q, w, k, over, who):
    p = q.p
    wob = fbm(p, 12, q.seed + 1, 3) - 0.5
    col = ramp((k + wob * 0.2 + 1) / 2, (0.0, (0.95, 0.94, 0.9)), (0.35, (0.93, 0.94, 0.94)), (0.62, (0.84, 0.88, 0.92)), (0.86, (0.66, 0.74, 0.82)), (1, (0.5, 0.58, 0.66)))
    # (the light along its side in long streaks: it's a mirror; where the fire's had it, straw)
    streak = noise(p * np.asarray((0.16, 1, 1), F32), 90, q.seed + 5)
    col = mix(col, (1.0, 1.0, 1.0), smooth(0.6, 0.86, streak) * 0.5)
    col = mix(col, (0.7, 0.77, 0.84), smooth(0.4, 0.14, streak) * 0.34)
    col = mix(col, (0.95, 0.84, 0.6), smooth(0.5, 0.74, fbm(p, 9, q.seed + 7, 3)) * 0.4)
    col = mix(col, (0.45, 0.5, 0.56), smooth(0.05, 0.0, w) * 0.5)
    return np.clip(col, 0, 1), 1.0


TACHIUO = dict(
    name="Tachiuo", length=0.8, height=0.098, thick=0.052,
    top=[(0, 0.02), (0.03, 0.16), (0.08, 0.5), (0.16, 0.9), (0.3, 1.0), (0.5, 0.92), (0.7, 0.64), (0.86, 0.32), (0.95, 0.13), (1, 0.05)],
    under=[(0, 0.16), (0.03, 0.4), (0.08, 0.7), (0.16, 0.95), (0.3, 1.0), (0.5, 0.92), (0.7, 0.64), (0.86, 0.32), (0.95, 0.13), (1, 0.05)],
    wide=[(0, 0.12), (0.04, 0.44), (0.1, 0.8), (0.2, 1.0), (0.45, 0.96), (0.7, 0.7), (0.88, 0.36), (1, 0.08)],
    tail=(0.03, 0.01, 0.0), root=0.01, wave=0.054, eye=(0.082, 0.16, 0.0165), gill=0.178, mouth=(0.1, -0.16), scale=0.03, scale_h=0.0, snout=0.03,
    cuts=[(0.3, 0.0, 0.07, 0.02, 68), (0.41, 0.0, 0.07, 0.02, 68), (0.52, 0.0, 0.062, 0.02, 68)],
    fins=[("edge_fin", ("dorsal", 0.13, 0.9, 0.03), dict(spines=34, nu=10, peak=0.1, rake=0.3))],
    rings=[(0.012, 4), (0.05, 8), (0.095, 8), (0.145, 8), (0.2, 8), (0.255, 8), (0.31, 8), (0.365, 8), (0.42, 8), (0.475, 8), (0.535, 8), (0.595, 8), (0.66, 8), (0.73, 8),
           (0.8, 4), (0.875, 4), (0.96, 4)],
    pectoral=(0.2, -0.2, 0.05, 0.02, -20), raw=(0.96, 1.0, 1.05), salt=0.82, blister=90, blistered=0.8, cool=0.0, skin=tachiuo_skin)


class Ribbon(Rare):
    def tail_fin(self):
        """no fin at its tail: only its last run, a thread"""
        xr = self.x0 + self.Lb * 0.95

        def sheet(a, b):
            x = xr + b * 0.115
            return xyz(x, 0 * x, self.zc(x) + (2 * a - 1) * (0.0064 - 0.0046 * b))
        return self.fin(sheet, 1, 3, "tail", 0.0062, rays=2, salt=0.0, tone=(0.86, 0.88, 0.9))


# ---- 櫻鯛 (red sea bream in spring): deep, rose over its back, sprinkled with sky blue

def sakuradai_skin(fish, q, w, k, over, who):
    p = q.p
    wob = fbm(p, 13, q.seed + 1, 3) - 0.5
    col = ramp((k + wob * 0.2 + 1) / 2, (0.0, (0.99, 0.93, 0.87)), (0.28, (0.98, 0.84, 0.76)), (0.5, (0.96, 0.66, 0.57)), (0.74, (0.89, 0.42, 0.34)), (1, (0.72, 0.24, 0.2)))
    col = mix(col, (1.0, 0.88, 0.8), (who > 0.6) * 0.22)
    col = mix(col, col * np.asarray((0.8, 0.62, 0.58), F32), over ** 3 * 0.62)
    # (its blue spots, thick over its back, few under it)
    d, _, n = cells(p, 36, q.seed + 5)
    col = mix(col, (0.42, 0.78, 0.98), smooth(0.4, 0.25, d) * (n > 0.34 + 0.3 * smooth(0.3, -0.5, k)) * smooth(-0.5, 0.0, k) * smooth(0.2, 0.3, w) * 0.95)
    on = smooth(0.31, 0.23, w)
    col = mix(col, (0.86, 0.38, 0.3), on * smooth(-0.5, 0.3, k) * 0.45)
    return np.clip(col, 0, 1), 0.66


SAKURADAI = dict(
    name="Sakuradai", length=0.7, height=0.278, thick=0.16, side=0.0455,
    top=[(0, 0.06), (0.04, 0.3), (0.11, 0.68), (0.21, 0.96), (0.32, 1.02), (0.5, 0.87), (0.7, 0.55), (0.86, 0.28), (1, 0.17)],
    under=[(0, 0.3), (0.05, 0.5), (0.13, 0.7), (0.27, 0.83), (0.42, 0.84), (0.58, 0.75), (0.73, 0.52), (0.87, 0.28), (1, 0.17)],
    wide=[(0, 0.26), (0.05, 0.5), (0.14, 0.8), (0.27, 0.99), (0.4, 1.0), (0.57, 0.84), (0.73, 0.54), (0.88, 0.28), (1, 0.05)],
    tail=(0.165, 0.138, 0.5), root=0.036, wave=0.012, eye=(0.125, 0.17, 0.0255), gill=0.285, mouth=(0.085, -0.34), scale=0.017, scale_h=0.001,
    cuts=[(0.48, 0.1, 0.17, 0.038, 60), (0.62, 0.04, 0.14, 0.034, 60)],
    fins=[("edge_fin", ("dorsal", 0.27, 0.78, 0.062), dict(spines=11, nu=5, peak=0.24)), ("edge_fin", ("anal", 0.61, 0.78, 0.046), dict(spines=5, nu=2, under=True))],
    pectoral=(0.31, -0.3, 0.17, 0.05, 12), raw=(1.0, 0.86, 0.92), skin=sakuradai_skin)


# ---- 馬頭魚／甘鯛 (red tilefish): the horse's head its name is, square before its eyes; grilled in its scales (鱗燒), every one stood up crisp

def amadai_skin(fish, q, w, k, over, who):
    p = q.p
    wob = fbm(p, 13, q.seed + 1, 3) - 0.5
    col = ramp((k + wob * 0.2 + 1) / 2, (0.0, (1.0, 0.95, 0.86)), (0.3, (0.99, 0.87, 0.74)), (0.55, (0.97, 0.73, 0.57)), (0.8, (0.91, 0.55, 0.42)), (1, (0.79, 0.4, 0.32)))
    # (each scale stood up off it: pale gold at its free edge, the shade of the next behind it)
    on = smooth(fish.gill_at(k) + 0.005, fish.gill_at(k) + 0.04, w)
    col = mix(col, (1.0, 0.87, 0.58), smooth(0.5, 0.86, over) * on * 0.72)
    col = mix(col, col * np.asarray((0.62, 0.42, 0.34), F32), smooth(0.9, 1.0, over) * on * 0.7)
    # (a stripe of yellow under its eye, silver before it)
    x, z = w - 0.1, k - 0.16
    col = mix(col, (0.99, 0.95, 0.86), smooth(0.03, 0.01, np.abs(x + 0.02 + z * 0.05)) * smooth(0.0, -0.2, z) * smooth(-0.9, -0.6, z) * 0.7)
    col = mix(col, (0.98, 0.78, 0.26), np.exp(-(((k + 0.02) / 0.1) ** 2)) * smooth(0.5, 0.96, w) * 0.5)
    return np.clip(col, 0, 1), 0.5 + 0.2 * (1 - on)


AMADAI = dict(
    name="Amadai", length=0.73, height=0.212, thick=0.15,
    top=[(0, 0.46), (0.03, 0.72), (0.08, 0.95), (0.16, 1.0), (0.32, 0.98), (0.52, 0.86), (0.72, 0.62), (0.87, 0.36), (1, 0.24)],
    under=[(0, 0.4), (0.03, 0.62), (0.09, 0.82), (0.2, 0.95), (0.36, 1.0), (0.54, 0.88), (0.72, 0.62), (0.87, 0.36), (1, 0.24)],
    wide=[(0, 0.42), (0.04, 0.68), (0.11, 0.9), (0.22, 1.0), (0.4, 0.98), (0.58, 0.82), (0.75, 0.54), (0.9, 0.29), (1, 0.06)],
    tail=(0.15, 0.108, 0.14), root=0.04, wave=0.013, eye=(0.098, 0.36, 0.0215), gill=0.242, mouth=(0.068, -0.62), scale=0.0225, scale_h=0.0038, snout=0.05,
    fins=[("edge_fin", ("dorsal", 0.24, 0.86, 0.036), dict(spines=13, nu=6, peak=0.12)),
          ("edge_fin", ("anal", 0.55, 0.84, 0.034), dict(spines=8, nu=3, peak=0.15, under=True)), ("edge_fin", ("pelvic", 0.28, 0.37, 0.042), dict(spines=3, nu=1, under=True, rake=1.0))],
    pectoral=(0.27, -0.3, 0.13, 0.05, 6), raw=(1.0, 0.9, 0.96), salt=0.84, char=0.02, skin=amadai_skin)


# ---- 九繪 (longtooth grouper): heavy, brown, six dark bands slanting down it, its great mouth, its tail round

def kue_skin(fish, q, w, k, over, who):
    p = q.p
    wob = fbm(p, 11, q.seed + 1, 3) - 0.5
    col = ramp((k + wob * 0.24 + 1) / 2, (0.0, (0.95, 0.86, 0.72)), (0.28, (0.86, 0.72, 0.55)), (0.55, (0.7, 0.54, 0.38)), (0.8, (0.54, 0.4, 0.28)), (1, (0.4, 0.29, 0.21)))
    b = (w + 0.13 * k + 0.05 * wob) / 0.142 + 0.18
    band = smooth(0.24, 0.42, np.abs(b - np.floor(b) - 0.5)) * 0.0 + smooth(0.27, 0.15, np.abs(b - np.floor(b) - 0.5)) * smooth(-0.75, -0.2, k) * smooth(0.1, 0.16, w)
    col = mix(col, (0.27, 0.18, 0.13), band * (0.72 + 0.3 * wob))
    d, _, n = cells(p, 30, q.seed + 5)
    col = mix(col, (0.93, 0.82, 0.64), smooth(0.26, 0.12, d) * (n > 0.62) * 0.4)
    col = mix(col, col * 0.78, over ** 3 * 0.5)
    # (its thick pale lips)
    col = mix(col, (0.86, 0.68, 0.52), smooth(0.035, 0.01, w) * 0.6)
    return np.clip(col, 0, 1), 0.55


KUE = dict(
    name="Kue", length=0.76, height=0.252, thick=0.196,
    top=[(0, 0.2), (0.05, 0.42), (0.14, 0.68), (0.27, 0.92), (0.38, 1.0), (0.54, 0.92), (0.72, 0.68), (0.87, 0.44), (1, 0.32)],
    under=[(0, 0.36), (0.05, 0.6), (0.14, 0.82), (0.28, 0.97), (0.4, 1.0), (0.56, 0.9), (0.72, 0.68), (0.87, 0.44), (1, 0.32)],
    wide=[(0, 0.34), (0.05, 0.58), (0.14, 0.86), (0.27, 1.0), (0.42, 0.98), (0.58, 0.84), (0.74, 0.58), (0.89, 0.34), (1, 0.08)],
    tail=(0.14, 0.09, 0.0), fan=4, side=0.0485, root=0.052, wave=0.01, eye=(0.128, 0.3, 0.02), gill=0.292, mouth=(0.15, -0.5), scale=0.0125, scale_h=0.0006,
    cuts=[(0.47, 0.1, 0.165, 0.042, 60), (0.61, 0.05, 0.145, 0.038, 60)],
    fins=[("edge_fin", ("dorsal", 0.27, 0.86, 0.05), dict(spines=13, nu=5, peak=0.2)),
          ("edge_fin", ("anal", 0.66, 0.84, 0.046), dict(spines=4, nu=2, peak=0.4, under=True))],
    pectoral=(0.32, -0.34, 0.125, 0.085, 10), raw=(0.92, 0.9, 0.94), salt=0.74, char=0.02, skin=kue_skin)


# ---- 黑鮪魚下巴 (bluefin collar): the great wedge behind its gills, its fin still on it: red, marbled, its skin steel over the outside

def tuna_flesh(c, q, x, z, s, f):
    wob = fbm(q.p, 11, c.seed + 11, 3)
    col = mix((0.7, 0.4, 0.3), (0.86, 0.59, 0.45), smooth(0.25, 0.75, wob))
    # (its fat in it: broad seams between its muscle, and a fine net in those)
    fat = smooth(0.42, 0.12, f)
    net, _, _ = cells(q.p * np.asarray((1, 0.7, 1.8), F32), 34, c.seed + 13)
    col = mix(col, (1.0, 0.93, 0.8), np.clip(fat * 0.9 + smooth(0.56, 0.78, net) * 0.5, 0, 0.95))
    # (the collar's bone, along its inner edge)
    bone = np.exp(-((z + 0.7 + 0.12 * x) / 0.13) ** 2) * smooth(0.95, 0.75, np.abs(x))
    return mix(col, (0.97, 0.9, 0.76), bone * 0.8), 0.28 - 0.06 * fat


def tuna_skin(c, q, x, z):
    n = fbm(q.p, 30, c.seed + 17, 3)
    col = mix((0.13, 0.16, 0.2), (0.3, 0.35, 0.4), smooth(0.35, 0.75, n))
    return mix(col, (0.74, 0.78, 0.8), smooth(0.0, 0.7, x + 0.7 * (n - 0.5)) * 0.8)


class Collar(Fillet):
    def tint(self, p):
        raw = np.asarray(self.raw, F32)
        return mix(raw, 1, smooth(0.5, 0.9, self.coords(p)[1]))

    def food(self):
        n = dict(nx=9, ny=3, nz=5)
        z0 = 0.93 * float(self.narrow(np.float32(0.55))[0]) * self.H / 2 + self.bend

        def sheet(a, b):
            # (its long fin, laid back along it from the middle of its skin)
            t = 2 * a - 1
            wide = 0.05 * (1 - b) ** 0.62 + 0.011
            return xyz(-0.03 + 0.24 * b + t * wide * 0.7, 0.012 + 0.045 * b, z0 - 0.034 + 0.13 * np.sin(b * 1.75) - t * wide * 0.72)
        breast = fin(self.name, sheet, 2, 3, "breast", 0.02, rays=4, salt=0.12, tone=(0.44, 0.47, 0.5))
        breast.where = np.asarray(AWAY, F32)
        return Food(self.name, [Part(cushion(self.shape, **n), self.paint, self.relief, where=AWAY, seed=self.seed, name="collar", raw=self.tint), breast])


def tuna_kama():
    return Collar("TunaKama", tuna_flesh, tuna_skin, length=0.47, height=0.232, thick=0.142, waves=7.0, bend=0.105, taper=(0.34, 0.46), n=3.6, raw=(1.14, 0.42, 0.42), sear=0.26, char=0.3,
                  wrap=0.24, bars=0.9, lines=1.2).food()


# ---- 天然鰻 (wild eel): opened, boned, laid out flat along the stick for the tare (蒲燒): pale and faintly blue raw, amber under its glaze

class Eel(Opened):
    OUT = staticmethod(curve((0, 0.86), (0.04, 0.95), (0.14, 1.0), (0.4, 1.0), (0.65, 0.92), (0.82, 0.76), (0.93, 0.56), (1, 0.38)))

    def shape(self, c):
        s = np.asarray(c, F32) / np.maximum(np.sum(np.abs(c) ** 7.0, axis=-1, keepdims=True) ** (1 / 7.0), 1e-6)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        t, a = (x + 1) / 2, np.abs(z)
        # (its loins either side of the furrow its bone left; its edges drawn up as its skin shrinks; a long slow wave in it)
        Y = y * self.T / 2 * (0.62 + 0.38 * np.maximum(np.sin(np.clip(a * 1.05, 0, 1) * math.pi), 0) ** 0.8) * (1 - 0.3 * smooth(0.6, 1.0, t))
        Y = Y - np.where(y > 0, 0.009 * np.exp(-(z / 0.11) ** 2), 0) + 0.017 * a ** 2.4 + 0.011 * np.sin(x * 4.4 + 0.5) + 0.003 * z
        return xyz(x * self.L / 2, Y, z * self.OUT(t) * self.W / 2 + 0.012 * np.sin(x * 2.3 + 0.4))

    def coords(self, p):
        x = np.clip(p[..., 0] / (self.L / 2), -1, 1)
        return x, np.clip((p[..., 2] - 0.012 * np.sin(x * 2.3 + 0.4)) / (self.OUT((x + 1) / 2) * self.W / 2), -1.05, 1.05)

    def ribs(self, q, x, z):
        """its fine bones' cuts (骨切り): close lines slanting back over each half, a little broken"""
        s = (q.p[..., 0] - 0.4 * np.abs(q.p[..., 2])) / 0.0185 + 0.35 * (fbm(q.p, 16, self.seed + 9, 3) - 0.5)
        return np.abs(s - np.floor(s) - 0.5) * 2

    def relief(self, q):
        x, z = self.coords(q.p)
        k, r = self.flesh(q), self.ribs(q, x, z)
        h = (fbm(q.p, 9, self.seed + 4, 3) - 0.5) * 0.007
        h += k * (0.0034 * (smooth(0.0, 0.5, r) - 0.7) + 0.0014 * (noise(q.p, (60, 30, 40), self.seed + 6) - 0.5))
        h -= k * 0.004 * np.exp(-(z / 0.045) ** 2)
        d1, _, who = cells(q.p, 40, self.seed + 3)
        return h + 0.0022 * smooth(0.6, 0.12, d1) * smooth(0.46, 0.66, fbm(q.p, 10, self.seed + 5, 2)) * (0.3 + 0.7 * who)

    def paint(self, q):
        x, z = self.coords(q.p)
        a, k, r = np.abs(z), self.flesh(q), self.ribs(q, x, z)
        blot, wob = fbm(q.p, 13, self.seed + 31, 4), fbm(q.p, 9, self.seed + 11, 3)
        col = mix((0.93, 0.7, 0.46), (0.99, 0.84, 0.63), smooth(0.25, 0.75, wob))
        col = mix(col, (0.76, 0.46, 0.27), smooth(0.34, 0.08, r) * 0.55)
        col = mix(col, (0.7, 0.4, 0.26), np.exp(-(z / 0.06) ** 2) * 0.72)
        sk = mix(mix((0.3, 0.32, 0.29), (0.46, 0.47, 0.4), smooth(0.35, 0.7, wob)), (0.86, 0.8, 0.66), smooth(0.55, 0.95, a + 0.25 * (blot - 0.5)))
        col = mix(sk, col, k)
        rim = smooth(0.7, 1.0, np.maximum(a, np.abs(x) * 0.99))
        burn = 0.4 + 1.1 * (blot - 0.5) + 0.34 * rim + 0.3 * q.edge + 0.12 * smooth(0.4, 0.9, r)
        d1, _, who = cells(q.p, 40, self.seed + 3)
        burn = np.maximum(burn, 0.85 * smooth(0.45, 0.15, d1) * smooth(0.46, 0.66, fbm(q.p, 10, self.seed + 5, 2)) * (who > 0.3))
        rough = np.clip(0.26 + 0.24 * (blot - 0.45) + 0.12 * (1 - k), 0.15, 0.7)
        return finish(q, col, hollow=0.45), rough, np.clip(burn, 0, 1), np.clip(q.cav + smooth(0.34, 0.1, r) * 0.45 * k, 0, 1)

    def tint(self, p):
        """raw, its flesh all but white with a cold blue in it; its skin nearly as it is"""
        x, z = self.coords(p)
        up = smooth(-0.004, 0.008, p[..., 1] - 0.017 * np.abs(z) ** 2.4 - 0.011 * np.sin(x * 4.4 + 0.5))
        return mix((0.86, 0.96, 1.02), (0.97, 1.16, 1.66), up)

    def food(self):
        body = Part(cushion(self.shape, nx=15, ny=1, nz=4), self.paint, self.relief, seed=self.seed, name="body", raw=self.tint)
        return Food(self.name, [body])


def unagi():
    return Eel("Unagi", length=0.72, width=0.168, thick=0.05).food()


# ---- 烏魚子 (bottarga, grey mullet's roe): the pair of them, salted, pressed and dried to amber, joined where the fish's own skin's left on

def karasumi():
    name, L = "Karasumi", 0.42
    sd = crc(name)
    out = curve((0, 0.32), (0.06, 0.62), (0.18, 0.92), (0.36, 1.0), (0.6, 0.93), (0.82, 0.7), (0.94, 0.42), (1, 0.2))

    def lobe(s):
        seed = sd + (17 if s > 0 else 0)

        def body(u, w):
            a, b = np.clip(w / 0.07, 0, 1), np.clip((1 - w) / 0.1, 0, 1)
            e = np.sqrt(np.maximum(1 - (1 - a) ** 2, 0)) * np.sqrt(np.maximum(1 - (1 - b) ** 2, 0))
            c, n = np.cos(u * TAU), -np.sin(u * TAU)
            half = out(w) * 0.064 * e
            mid = s * (0.034 + 0.034 * np.maximum(np.sin(np.clip(w * 1.15, 0, 1) * math.pi), 0) ** 0.8 + 0.016 * w)
            # (pressed between boards: its faces flat, its edges round)
            return xyz(-L / 2 + w * L, np.sign(n) * np.abs(n) ** 0.72 * 0.034 * e * (0.7 + 0.3 * out(w)) + 0.006 * np.sin(w * 3.4), mid + np.sign(c) * np.abs(c) ** 0.86 * half)

        def veins(q):
            p = q.p * np.asarray((0.42, 1, 1), F32)
            d0, d1, _ = cells(p + 0.02 * (fbm(q.p, 9, seed + 3, 3)[..., None] - 0.5), 17, seed + 5)
            return smooth(0.09, 0.02, d1 - d0)

        def relief(q):
            return (fbm(q.p, 12, seed + 4, 3) - 0.5) * 0.008 + 0.0024 * veins(q) + 0.001 * (noise(q.p, 90, seed + 6) - 0.5)

        def paint(q):
            wob, blot = fbm(q.p, 10, seed + 11, 3), fbm(q.p, 14, seed + 31, 4)
            t = (q.p[..., 0] + L / 2) / L
            col = mix((0.86, 0.43, 0.11), (0.98, 0.66, 0.24), smooth(0.25, 0.75, wob))
            col = mix(col, (1.0, 0.8, 0.42), smooth(0.4, 0.9, np.abs(q.n[..., 1])) * 0.25)
            col = mix(col, (0.6, 0.2, 0.07), veins(q) * 0.62)
            col = mix(col, (0.93, 0.8, 0.6), smooth(0.07, 0.0, t) * 0.8)
            # (seared over the coals till its skin whitens and blisters)
            d, _, who = cells(q.p, 48, seed + 3)
            burn = 0.34 + 1.0 * (blot - 0.5) + 0.3 * q.edge + 0.36 * smooth(0.4, 0.14, d) * (who > 0.5)
            return finish(q, col, hollow=0.4), np.clip(0.24 + 0.24 * (blot - 0.45), 0.14, 0.6), np.clip(burn, 0, 0.95), np.clip(q.cav, 0, 1)
        rings = [(0.05, 8), (0.16, 8), (0.28, 8), (0.4, 8), (0.52, 8), (0.64, 8), (0.76, 8), (0.86, 8), (0.945, 8)]
        return Part(loft(body, [n for _, n in rings], [w for w, _ in rings]), paint, relief, seed=seed, name="lobe%d" % s, raw=(1.02, 0.98, 1.0))
    # (its bit of skin at the join, and the string it hung by)
    def sheet(a, b):
        t = 2 * a - 1
        return xyz(-L / 2 + 0.03 - 0.066 * b, 0.006 + 0.01 * b, t * (0.046 - 0.022 * b))
    knot = fin(name, sheet, 2, 2, "skin", 0.012, rays=3, salt=0.4, tone=(0.9, 0.74, 0.52))
    return Food(name, [lobe(-1), lobe(1), knot])


FOODS = {
    "Threadfin": lambda: Rare(**THREADFIN).food(), "Tachiuo": lambda: Ribbon(side=0.036, turn=0.8, **TACHIUO).food(), "Karasumi": karasumi, "Sakuradai": lambda: Rare(**SAKURADAI).food(),
    "Amadai": lambda: Rare(**AMADAI).food(), "TunaKama": tuna_kama, "Unagi": unagi, "Kue": lambda: Rare(**KUE).food(),
}
PAGE = {"MarketFish": list(FOODS)}

# how big each is against what it was painted at: with any other dish off the grill beside it on a plate, neither's over its edge nor drawn smaller (game/service/plateSize's own rules, tests/bdd/plate-spot)
SIZE = {"Threadfin": 0.9, "Tachiuo": 0.9, "Karasumi": 0.92, "Sakuradai": 0.9, "Amadai": 0.92, "TunaKama": 0.83, "Unagi": 1, "Kue": 0.9}
# (each on a stick as the hearth's foods are, in its own frame: along X, its foot this side of the food's middle and its point beyond it: grilledfish.py's plain_stick for the mackerel)
FOOT, TIP = -0.757, 0.468


def export(project):
    import bmesh
    import bpy
    from mathutils import Matrix, Vector

    import foodkit
    from common import export_dish

    bpy.ops.wm.read_factory_settings(use_empty=True)
    foods = [FOODS[n]() for n in FOODS]
    page = Page("MarketFish", foods).bake()
    pics = (foodkit.to_image("T_MarketFish", page.colour), foodkit.to_image("T_MarketFish_N", page.normal, data=True), foodkit.to_image("T_MarketFish_M", foodkit.half(page.mask), data=True))
    wood = bpy.data.materials.new("BambooSkewer")
    wood.use_nodes = True
    wood.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.62, 0.44, 0.24, 1)
    parts = []
    for i, f in enumerate(foods):
        foodkit.stats(f)
        # (its raw tint halved, as the grill's food's: a glTF's point colours stop at 1; the game doubles it (roasting/foodLook))
        tint = f.me.color_attributes["Raw"].data
        c = np.empty(len(tint) * 4, np.float32)
        tint.foreach_get("color", c)
        c = c.reshape(-1, 4)
        c[:, :3] = np.clip(c[:, :3] * 0.5, 0, 1)
        tint.foreach_set("color", c.ravel())
        f.me.transform(Matrix.Scale(SIZE[f.name], 4))
        f.me.materials.append(foodkit.material(f.name, *pics))
        bm = bmesh.new()
        bm.from_mesh(f.me)
        deep = bm.verts.layers.float_color["Raw"]
        rings = [[bm.verts.new((x, r * a, r * b)) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for r, x in ((0.005, FOOT), (0.0015, TIP + 0.06))]
        faces = [bm.faces.new((rings[0][j], rings[0][(j + 1) % 4], rings[1][(j + 1) % 4], rings[1][j])) for j in range(4)] + [bm.faces.new(rings[0][::-1]), bm.faces.new(rings[1])]
        for g in faces:
            g.material_index = 1
        for v in rings[0] + rings[1]:
            v[deep] = (0.5, 0.5, 0.5, 1)
        bm.to_mesh(f.me)
        bm.free()
        f.me.materials.append(wood)
        o = bpy.data.objects.new(f.name, f.me)
        bpy.context.collection.objects.link(o)
        o.location = Vector((0, 0, 0.3 * i))
        # (standing in the file as it does on its stick: up it the length of the food)
        o.matrix_world = Matrix.Translation((0.32 * (i - 3.5), 0, 0.8)) @ Matrix.Rotation(-math.pi / 2, 4, "Y")
        parts.append(o)
    root = bpy.data.objects.new("MarketFish", None)
    bpy.context.collection.objects.link(root)
    for o in parts:
        o.parent = root
    export_dish(root, parts, os.path.join(project, "public", "models", "marketFish.glb"), os.path.join(project, "blender", "marketfish.blend"))
    print("MARKETFISH_DONE", len(parts), "parts")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:]
    if len(argv) > 1 and argv[1] == "look":
        import foodlook
        foodlook.main([argv[0], argv[2] if len(argv) > 2 else "MarketFish"] + argv[3:], FOODS, PAGE)
    else:
        export(argv[0])
