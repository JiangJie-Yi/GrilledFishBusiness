"""What those living upstairs have about the room and what they do with it (item 1960, the owner's 「員工在2樓，沒事的時候也會做做其它事，看看書、看看漫畫或電視、幫忙打掃
…一起打遊戲(新增一台PS5主機)，整體很生活化」): a low shelf of comics and books under the window with the snacks, the phones on their charger and
the pads on their stand on it; a games console (烤站 YakiStation, the shop's own name; a tall white one with two flared sides) by the television; a
towels' rack and a basket of washing in the front corner; a stick vacuum in its dock; the cleaning rota on the wall; and the things they take
in their hands: a comic, a book, a notebook and its pen, a mug each, a cloth, crisps, cup noodles and chopsticks, a rice ball in four stages
of being eaten, a fish to hug, a pad, the washing being folded and a towel being hung; for what they're seen at by how it stands between them, a stick of
dango in three stages, a hair dryer, a towel held out to somebody; and a box half packed by the stair, one of them about to move out.

Built in the room's own frame (blender/dorm.py's: metres, y up, the back wall's face at z = -1.35, the mats' top at 0.055) where they stand; what's
held, about its own middle (what faces its reader to +z, its top to +y). All of it in the one material, off the one sheet scripts/dorm-life-art.mjs
draws (run it first): one draw for all that stays put.

Run:
    node scripts/dorm-life-art.mjs
    blender -b --factory-startup --python blender/dormlife.py -- <project path>
"""
import json
import math
import os
import random
import sys

import bpy
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
ART = os.path.join(PROJECT, "shots", "dorm-life-art")
sheet = bpy.data.images.load(os.path.join(ART, "sheet.png"))
sheet.pack()
MAT = pbr("LifeSheet", (1, 1, 1), tex=sheet, rough=0.7)
SIDE = 1024
rng = random.Random(1960)

# ---------------------------------------------------------------- the sheet's places (px: left, top, width, height)
C = {
    "manga": (0, 0, 256, 176), "novel": (256, 0, 256, 176), "mangaCover": (512, 0, 256, 176), "novelCover": (768, 0, 256, 176),
    "rowManga": (0, 176, 512, 128), "rowNovel": (0, 304, 512, 128), "chips": (512, 176, 160, 256), "cup": (672, 176, 192, 96),
    "notes": (672, 272, 192, 96), "phone": (864, 176, 80, 160), "bar": (944, 176, 80, 53), "cracker": (944, 229, 80, 53), "gummy": (944, 282, 80, 54),
    "mug0": (864, 336, 160, 48), "mug1": (864, 384, 160, 48), "mug2": (672, 368, 192, 64),
    "towel0": (0, 432, 128, 208), "towel1": (128, 432, 128, 208), "towel2": (256, 432, 128, 208), "towel3": (384, 432, 128, 208),
    "fish": (512, 432, 208, 208), "tee": (720, 432, 88, 104), "apron": (808, 432, 88, 104), "stripe": (720, 536, 88, 104), "dots": (808, 536, 88, 104),
    "wicker": (896, 432, 128, 104), "wood": (896, 536, 128, 104), "fin": (0, 640, 192, 192), "pad": (192, 640, 256, 192),
    "vacCup": (448, 640, 128, 96), "vacBody": (448, 736, 128, 96), "soup": (576, 640, 96, 96), "rice": (576, 736, 96, 96), "nori": (672, 640, 64, 96),
    "box": (0, 896, 192, 128), "card": (192, 896, 128, 128), "salmon": (672, 736, 64, 96), "mag": (736, 640, 144, 192), "rota": (880, 640, 144, 96), "photo": (880, 736, 144, 96),
}
PLAIN = ["white", "black", "grey", "pale", "red", "orange", "yellow", "green", "teal", "blue", "indigo", "pink", "paper", "brown", "dark", "bamboo",
         "cream", "umber", "noodle", "slate", "light", "led", "wood1", "wood2", "linen", "stone", "plum", "page", "silver", "ink", "rust", "tea"]


def uv(cell, u, v):
    """a place on a part of the sheet (u across, v up, 0..1), half a pixel in from its edges"""
    x, y, w, h = C[cell]
    return ((x + 0.7 + u * (w - 1.4)) / SIDE, 1 - (y + 0.7 + (1 - v) * (h - 1.4)) / SIDE)


# (item 2031: a third row of them, beside the first two)
MORE = ["brass", "can", "lacquer", "water", "caramel", "custard", "bag", "bagshade", "senbei", "crust"]


def plain(name):
    if name in MORE:
        return ((512 + MORE.index(name) * 32 + 16) / SIDE, 1 - (832 + 16) / SIDE)
    i = PLAIN.index(name)
    return (((i % 16) * 32 + 16) / SIDE, 1 - (832 + (i // 16) * 32 + 16) / SIDE)


# ---------------------------------------------------------------- a shape put together a face at a time, in the game's frame (y up)
class Shape:
    def __init__(self, name, at=(0, 0, 0)):
        self.name, self.at, self.f, self.m = name, Vector(at), [], Matrix.Identity(4)

    def face(self, pts, uvs, smooth=False):
        if isinstance(uvs, str):
            uvs = [plain(uvs)] * len(pts)
        self.f.append(([self.m @ Vector(p) for p in pts], uvs, smooth))

    def quad(self, pts, cell, smooth=False, r=(0, 0, 1, 1), turn=0):
        """a quad (from its lower left, against the clock) with a part of the sheet across it (`r`: which part of that: u0, v0, u1, v1)"""
        if cell in C:
            q = [uv(cell, r[0], r[1]), uv(cell, r[2], r[1]), uv(cell, r[2], r[3]), uv(cell, r[0], r[3])]
            q = q[turn:] + q[:turn]
        else:
            q = cell
        self.face(pts, q, smooth)

    def box(self, lo, hi, look="wood", ch=0.0, **sides):
        """a box, its edges cut by `ch`; `look` its colour or a part of the sheet, `front`, `back`, `left`, `right`, `top`, `under` their own"""
        (x0, y0, z0), (x1, y1, z1) = lo, hi
        if look == "wood":
            def of(k, a, b):
                L = max(a, b)
                j = 0.1 + 0.55 * rng.random()
                q = [uv("wood", 0, j), uv("wood", min(1, L * 1.6), j), uv("wood", min(1, L * 1.6), min(1, j + min(a, b) * 1.6)), uv("wood", 0, min(1, j + min(a, b) * 1.6))]
                return q if a >= b else [q[1], q[2], q[3], q[0]]
        else:
            def of(k, a, b):
                return look
        W_, H_, D_ = x1 - x0, y1 - y0, z1 - z0
        c = ch
        F = {
            "front": ([(x0 + c, y0 + c, z1), (x1 - c, y0 + c, z1), (x1 - c, y1 - c, z1), (x0 + c, y1 - c, z1)], W_, H_),
            "back": ([(x1 - c, y0 + c, z0), (x0 + c, y0 + c, z0), (x0 + c, y1 - c, z0), (x1 - c, y1 - c, z0)], W_, H_),
            "right": ([(x1, y0 + c, z1 - c), (x1, y0 + c, z0 + c), (x1, y1 - c, z0 + c), (x1, y1 - c, z1 - c)], D_, H_),
            "left": ([(x0, y0 + c, z0 + c), (x0, y0 + c, z1 - c), (x0, y1 - c, z1 - c), (x0, y1 - c, z0 + c)], D_, H_),
            "top": ([(x0 + c, y1, z1 - c), (x1 - c, y1, z1 - c), (x1 - c, y1, z0 + c), (x0 + c, y1, z0 + c)], W_, D_),
            "under": ([(x0 + c, y0, z0 + c), (x1 - c, y0, z0 + c), (x1 - c, y0, z1 - c), (x0 + c, y0, z1 - c)], W_, D_),
        }
        for k, (pts, a, b) in F.items():
            s = sides.get(k, None)
            if s == "none":
                continue
            if isinstance(s, tuple):
                self.quad(pts, s[0], r=s[1] if len(s) > 1 else (0, 0, 1, 1), turn=s[2] if len(s) > 2 else 0)
            elif s is not None:
                self.quad(pts, s) if s in C else self.face(pts, s)
            else:
                q = of(k, a, b)
                self.face(pts, q) if not (isinstance(q, str) and q in C) else self.quad(pts, q)
        if c <= 0:
            return
        e = sides.get("edge", None) or (look if look not in C and look != "wood" else ("wood1" if look == "wood" else "white"))
        X, Y, Z = (x0, x1), (y0, y1), (z0, z1)
        sx, sy, sz = (c, -c), (c, -c), (c, -c)

        def cn(i, j, k, ax):
            """the corner's point on the face square to axis `ax`"""
            return (X[i] + (0 if ax == 0 else sx[i]), Y[j] + (0 if ax == 1 else sy[j]), Z[k] + (0 if ax == 2 else sz[k]))
        ctr = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))

        def out(pts):
            n = (Vector(pts[1]) - Vector(pts[0])).cross(Vector(pts[2]) - Vector(pts[0]))
            mid = sum((Vector(p) for p in pts), Vector()) / len(pts)
            self.face(pts if n.dot(mid - ctr) > 0 else pts[::-1], e, False)
        for j in (0, 1):
            for k in (0, 1):
                out([cn(0, j, k, 1), cn(1, j, k, 1), cn(1, j, k, 2), cn(0, j, k, 2)])
        for i in (0, 1):
            for k in (0, 1):
                out([cn(i, 0, k, 0), cn(i, 1, k, 0), cn(i, 1, k, 2), cn(i, 0, k, 2)])
            for j in (0, 1):
                out([cn(i, j, 0, 0), cn(i, j, 1, 0), cn(i, j, 1, 1), cn(i, j, 0, 1)])
        for i in (0, 1):
            for j in (0, 1):
                for k in (0, 1):
                    out([cn(i, j, k, 0), cn(i, j, k, 1), cn(i, j, k, 2)])

    def turned(self, rows, n=16, looks=None, close=(True, True), inner=False):
        """a turned thing: `rows` of (radius, height), `looks` what's round each band (a colour, or a part of the sheet and the bands of it it has: (cell, v0, v1,
        repeats)); its ends closed with ladders"""
        rings = [[(r * math.cos(2 * math.pi * i / n), y, -r * math.sin(2 * math.pi * i / n)) for i in range(n)] for r, y in rows]
        for b in range(len(rows) - 1):
            lk = looks[b] if looks else "white"
            for i in range(n):
                j = (i + 1) % n
                pts = [rings[b][i], rings[b][j], rings[b + 1][j], rings[b + 1][i]]
                if isinstance(lk, tuple):
                    c, v0, v1, rep = lk
                    a0, a1 = (i * rep / n) % 1, ((i + 1) * rep / n) % 1 or 1
                    q = [uv(c, a0, v0), uv(c, a1, v0), uv(c, a1, v1), uv(c, a0, v1)]
                    self.face(pts, q, True)
                else:
                    self.face(pts, lk, True)
        for end, ring, up in ((close[0], rings[0], False), (close[1], rings[-1], True)):
            if end:
                self.cap(ring, looks[0] if up is False and looks and isinstance(looks[0], str) else end if isinstance(end, str) else "white", up)

    def cap(self, ring, look, up=True, smooth=False, pic=None):
        """a round's flat end: a ladder of quads across it (`pic`: (part of the sheet) laid flat on it)"""
        n = len(ring)
        r = max(math.hypot(p[0], p[2]) for p in ring) or 1
        g = (lambda p: uv(pic, 0.5 + p[0] / r / 2, 0.5 - p[2] / r / 2)) if pic else (lambda p: plain(look))

        def put(pts):
            pts = pts if up else pts[::-1]
            self.face(pts, [g(p) for p in pts], smooth)
        put([ring[0], ring[1], ring[n - 1]])
        lo, hi = 1, n - 1
        while hi - lo > 2:
            put([ring[lo], ring[lo + 1], ring[hi - 1], ring[hi]])
            lo, hi = lo + 1, hi - 1
        if hi - lo == 2:
            put([ring[lo], ring[lo + 1], ring[hi]])

    def tube(self, pts, r, look, n=6, close=True, side=None):
        """a rod or a cord along a run of points (`side`: square to the plane it's bent in, or its section turns over on the way round)"""
        P_ = [Vector(p) for p in pts]
        rings = []
        for i, p in enumerate(P_):
            d = ((P_[i + 1] if i < len(P_) - 1 else p) - (P_[i - 1] if i else p)).normalized()
            a = d.cross(Vector(side) if side else Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))).normalized()
            b = d.cross(a)
            rr = r[i] if isinstance(r, (list, tuple)) else r
            rings.append([p + (a * math.cos(2 * math.pi * k / n) + b * math.sin(2 * math.pi * k / n)) * rr for k in range(n)])
        for i in range(len(rings) - 1):
            for k in range(n):
                self.face([rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]][::-1], look, True)
        if close:
            for ring, flip in ((rings[0], False), (rings[-1], True)):
                if n == 4:
                    self.face(ring if flip is False else ring[::-1], look)
                else:
                    pts_ = ring if not flip else ring[::-1]
                    half = n // 2
                    self.face(pts_[:half + 1], look)
                    self.face([pts_[0]] + pts_[half:], look)

    def pillow(self, fn, nu, nv, look, back=None):
        """a stuffed thing: `fn(u, v, side)` its point (u, v 0..1; side 1 its front, -1 its back), closed round its edge"""
        for side, lk in ((1, look), (-1, back or look)):
            for i in range(nu):
                for j in range(nv):
                    q = [(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]
                    pts = [fn(a, b, side) for a, b in q]
                    uvs = [uv(lk, a, b) for a, b in q] if lk in C else [plain(lk)] * 4
                    if side < 0:
                        pts, uvs = pts[::-1], uvs[::-1]
                    self.face(pts, uvs, True)

    def make(self, weld=1e-5):
        import bmesh
        bm = bmesh.new()
        lay = bm.loops.layers.uv.new("UVMap")
        seen = {}

        def vert(p):
            q = p - self.at
            k = (round(q.x / weld), round(q.y / weld), round(q.z / weld))
            if k not in seen:
                seen[k] = bm.verts.new((q.x, -q.z, q.y))
            return seen[k]
        for pts, uvs, smooth in self.f:
            vs, us = [], []
            for p, u in zip(pts, uvs):
                w = vert(p)
                if w not in vs:
                    vs.append(w)
                    us.append(u)
            if len(vs) < 3:
                continue
            try:
                f = bm.faces.new(vs)
            except ValueError:
                continue
            f.smooth = smooth
            for lp, u in zip(f.loops, us):
                lp[lay].uv = u
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        me.materials.append(MAT)
        # (smooth across a soft fold, split at a hard one)
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        me.set_sharp_from_angle(angle=math.radians(48))
        o.location = (self.at.x, -self.at.z, self.at.y)
        return o


def turn(x=0, y=0, z=0, rx=0.0, ry=0.0, rz=0.0, s=1.0):
    return Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4() @ Matrix.Scale(s, 4)


FLOOR = 0.055
made = []
# ---------------------------------------------------------------- the shelf under the window: two rows, what's on it
X0, X1, Z0, Z1, TOP = -0.72, 0.08, -1.34, -1.1, 0.435
S = Shape("LifeShelf")
S.box((X0, FLOOR, Z0), (X0 + 0.022, TOP - 0.018, Z1), back="none", under="none")
S.box((X1 - 0.022, FLOOR, Z0), (X1, TOP - 0.018, Z1), back="none", under="none")
S.box((X0 - 0.012, TOP - 0.018, Z0), (X1 + 0.012, TOP, Z1 + 0.012), ch=0.004, back="none")
S.box((X0 + 0.022, 0.232, Z0), (X1 - 0.022, 0.247, Z1 - 0.004), left="none", right="none", back="none")
S.box((X0 + 0.022, 0.072, Z0), (X1 - 0.022, 0.086, Z1 - 0.004), left="none", right="none", back="none", under="none")
S.box((X0 + 0.022, FLOOR, Z1 - 0.02), (X1 - 0.022, 0.072, Z1 - 0.014), "wood2", left="none", right="none", back="none", under="none", top="none")
# (its back a panel, item 2031: it stands free, seen from where they sleep behind it)
S.box((X0, FLOOR, Z0 - 0.008), (X1, TOP - 0.018, Z0 + 0.002), left="wood1", right="wood1", front="dark", under="none", top="none")
S.face([(X0 + 0.022, 0.086, Z0 + 0.004), (X1 - 0.022, 0.086, Z0 + 0.004), (X1 - 0.022, TOP - 0.018, Z0 + 0.004), (X0 + 0.022, TOP - 0.018, Z0 + 0.004)], "dark")
# (the comics: three runs of them, each pushed in a little more or less, one pulled half out)
RM = 0.56 / 512
x = X0 + 0.026
for a, b, dz in ((0, 192, 0.0), (192, 256, -0.007), (256, 272, 0.022), (272, 336, -0.004), (336, 512, -0.002)):
    top = 0.086 + (128 - 6) * RM
    S.box((x + a * RM, 0.086, -1.27), (x + b * RM, top, Z1 - 0.018 + dz), "page", back="none", under="none", front=("rowManga", (a / 512, 0, b / 512, 122 / 128)), left="orange", right="teal")
# (and three laid down on their sides on one another at the end of the row)
for i, (cell, w_) in enumerate((("orange", 0.108), ("teal", 0.1), ("indigo", 0.112))):
    S.box((0.058 - w_ - 0.004 * i, 0.086 + i * 0.022, -1.27), (0.054 - 0.004 * i, 0.107 + i * 0.022, -1.122 - 0.005 * i), "page", back="none", under="none", top=cell, front=cell)
# (the books: each as tall as it's drawn; the last leant on the rest)
RN = 0.6 / 512
for i, (a, b, t) in enumerate(json.load(open(os.path.join(ART, "row.json")))):
    dz = (-0.004, 0.003, -0.01, 0.0, 0.006)[i % 5]
    S.box((x + a * RN, 0.247, -1.26), (x + b * RN, 0.247 + (128 - t) * RN, Z1 - 0.018 + dz), "page", back="none", under="none", front=("rowNovel", (a / 512, 0, b / 512, (128 - t) / 128)), left="cream", right="cream")
# (a photo of the three of them, stood at the row's end)
S.m = turn(-0.012, 0.247, -1.15, rx=-0.16, ry=-0.25)
S.box((-0.055, 0, -0.006), (0.055, 0.084, 0.006), "wood2", ch=0.003, front=("photo", (0, 0, 1, 1)), under="none")
S.m = Matrix.Identity(4)
# (item 2031: a low stool at the shelf's end, a blanket folded on it, the fish (HeldFish) asleep on that: it lay on the safe, that stood there)
for x_ in (-0.932, -0.758):
    S.box((x_, FLOOR, -1.318), (x_ + 0.016, 0.326, -1.004), "wood1", under="none", top="none")
S.box((-0.916, 0.12, -1.17), (-0.758, 0.135, -1.15), "wood2", left="none", right="none")
S.box((-0.938, 0.326, -1.325), (-0.736, 0.342, -0.997), "wood1", ch=0.004)
S.box((-0.93, 0.342, -1.315), (-0.744, 0.361, -1.007), "teal", ch=0.007, under="none")
S.box((-0.928, 0.361, -1.312), (-0.747, 0.379, -1.011), "teal", ch=0.007, under="none")
# (the snack basket: wicker, a bag of crisps, noodles, rice crackers, gummies stood up in it)
BX0, BX1, BZ0, BZ1, BH = -0.665, -0.455, -1.3, -1.145, 0.075
low = [(BX0 + 0.012, TOP, BZ1 - 0.01), (BX1 - 0.012, TOP, BZ1 - 0.01), (BX1 - 0.012, TOP, BZ0 + 0.01), (BX0 + 0.012, TOP, BZ0 + 0.01)]
high = [(BX0, TOP + BH, BZ1), (BX1, TOP + BH, BZ1), (BX1, TOP + BH, BZ0), (BX0, TOP + BH, BZ0)]
IN = [(BX0 + 0.012, TOP + BH, BZ1 - 0.012), (BX1 - 0.012, TOP + BH, BZ1 - 0.012), (BX1 - 0.012, TOP + BH, BZ0 + 0.012), (BX0 + 0.012, TOP + BH, BZ0 + 0.012)]
for i in range(4):
    j = (i + 1) % 4
    S.quad([low[i], low[j], high[j], high[i]], "wicker", r=(0, 0, 1 if i % 2 == 0 else 0.75, 0.5))
    S.face([high[i], high[j], IN[j], IN[i]], "wood2")
    S.face([IN[i], IN[j], (IN[j][0], TOP + 0.02, IN[j][2]), (IN[i][0], TOP + 0.02, IN[i][2])], "dark")


def crisps(sh, w=0.13, h=0.18, d=0.05, open_=True):
    """a bag of crisps: blown up, its two ends pinched, its top torn open"""
    def fn(u, v, sd):
        k = (1 - abs(2 * u - 1) ** 2.6) * (1 - abs(2 * v - 1) ** 5)
        top_ = open_ and v > 0.999
        x_ = (u - 0.5) * w * (1 - 0.07 * math.sin(math.pi * v))
        z_ = sd * (d / 2 * max(0.0, k) + (0.012 * (1 - abs(2 * u - 1)) if top_ else 0))
        return (x_, (v - 0.5) * h, z_)
    sh.pillow(fn, 4, 6, "chips")


for (bx, by, bz, rx_, ry_, rz_, what) in ((-0.62, 0.062, -1.262, 0.12, 0.1, 0.12, "chips"), (-0.51, 0.055, -1.262, 0.1, -0.2, -0.1, "bar"), (-0.555, 0.05, -1.205, -0.12, 0.05, 0.03, "cracker"),
                                          (-0.49, 0.045, -1.18, -0.2, -0.1, -0.16, "gummy")):
    S.m = turn(bx, TOP + by, bz, rx_, ry_, rz_)
    if what == "chips":
        crisps(S, 0.1, 0.15, 0.036, False)
    else:
        w_, h_ = (0.075, 0.1) if what == "bar" else (0.08, 0.075)
        S.box((-w_ / 2, -h_ / 2, -0.014), (w_ / 2, h_ / 2, 0.014), "paper", ch=0.004, front=(what,), back=(what,), top="red" if what == "bar" else "paper")
S.m = Matrix.Identity(4)


def noodles(sh, open_):
    """a cup of noodles, its lid on or peeled back"""
    r0, r1, h = 0.034, 0.046, 0.084
    n = 16
    look = [("cup", 0, 1, 1), "white", "paper"]
    rows = [(r0, 0), (r1, h - 0.004), (r1 + 0.0025, h - 0.002), (r1 + 0.0025, h)]
    sh.turned(rows, n, look, close=(True, False))
    if open_:
        ring = [((r1 - 0.002) * math.cos(2 * math.pi * i / n), h, -(r1 - 0.002) * math.sin(2 * math.pi * i / n)) for i in range(n)]
        deep = [((r1 - 0.005) * math.cos(2 * math.pi * i / n), h - 0.014, -(r1 - 0.005) * math.sin(2 * math.pi * i / n)) for i in range(n)]
        out_ = [((r1 + 0.0025) * math.cos(2 * math.pi * i / n), h, -(r1 + 0.0025) * math.sin(2 * math.pi * i / n)) for i in range(n)]
        for i in range(n):
            j = (i + 1) % n
            sh.face([out_[i], out_[j], ring[j], ring[i]], "paper", True)
            sh.face([ring[i], ring[j], deep[j], deep[i]], "paper", True)
        sh.cap(deep, "noodle", True, pic="soup")
        # (the lid folded back at the far side, its silver under)
        lid = [(-0.032, h, 0.035), (0.032, h, 0.035), (0.03, h + 0.03, 0.057), (-0.03, h + 0.03, 0.057)]
        sh.face(lid, "silver")
        sh.face([(p[0], p[1] - 0.001, p[2] + 0.0016) for p in lid][::-1], "red")
    else:
        ring = [((r1 + 0.0025) * math.cos(2 * math.pi * i / n), h, -(r1 + 0.0025) * math.sin(2 * math.pi * i / n)) for i in range(n)]
        sh.cap(ring, "yellow", True)


S.m = turn(-0.415, TOP, -1.25)
noodles(S, False)
# (the phones' stand at the front, where they charge: stood in it leaning back on its rest; its cord up behind to the wall)
S.m = Matrix.Identity(4)
S.box((-0.385, TOP, -1.2), (-0.095, TOP + 0.015, -1.112), "slate", ch=0.003, under="none")
S.box((-0.38, TOP + 0.014, -1.1255), (-0.1, TOP + 0.026, -1.1165), "slate", ch=0.003, under="none")
S.box((-0.38, TOP + 0.014, -1.177), (-0.1, TOP + 0.072, -1.1605), "slate", ch=0.003, under="none")
S.tube([(-0.36, TOP + 0.006, -1.2), (-0.385, TOP + 0.006, -1.25), (-0.38, TOP + 0.02, -1.33), (-0.38, 0.62, -1.343)], 0.0035, "white", n=4, close=False)
S.box((-0.405, 0.6, -1.349), (-0.355, 0.66, -1.336), "white", ch=0.004, back="none")
# (the pads' stand behind it: two sloped rests)
S.box((-0.35, TOP, -1.32), (-0.1, TOP + 0.02, -1.235), "black", ch=0.004, under="none")
S.box((-0.34, TOP + 0.02, -1.318), (-0.11, TOP + 0.075, -1.3), "black", ch=0.004, under="none")
made.append(S.make())

# ---------------------------------------------------------------- 烤站 YakiStation: a black heart between two tall white sides flared out at their edges
G = Shape("LifeConsole", (-0.025, TOP, -1.21))
CX, CZ, CY, HZ, HY = -0.025, -1.21, TOP + 0.148, 0.088, 0.136
G.box((CX - 0.022, TOP + 0.016, CZ - HZ + 0.012), (CX + 0.022, TOP + 0.268, CZ + HZ - 0.01), "black", ch=0.005)
G.box((CX - 0.045, TOP, CZ - 0.05), (CX + 0.045, TOP + 0.014, CZ + 0.05), "black", ch=0.004, under="none")
for s in (-1, 1):
    def fin(u, v, out, s=s):
        """a side's plate: a tall rounded sheet, flared out toward its top and its front"""
        a, b = 2 * u - 1, 2 * v - 1
        z = CZ + HZ * a * math.sqrt(1 - 0.14 * b * b)
        y = CY + HY * b * math.sqrt(1 - 0.1 * a * a)
        flare = 0.0235 + 0.011 * max(0, b) ** 2 + 0.006 * max(0, -b) ** 2 + 0.004 * max(0, a) ** 2
        return (CX + s * (flare + (0.0065 if out else 0)), y, z)
    nu, nv = 4, 8
    for out in (True, False):
        for i in range(nu):
            for j in range(nv):
                q = [(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]
                pts = [fin(a, b, out) for a, b in q]
                us = [uv("fin", a if s < 0 else 1 - a, b) for a, b in q] if out else [plain("silver")] * 4
                if (s > 0) == out:
                    pts, us = pts[::-1], us[::-1]
                G.face(pts, us, True)
    edge = [(i / nu, 0) for i in range(nu)] + [(1, j / nv) for j in range(nv)] + [(1 - i / nu, 1) for i in range(nu)] + [(0, 1 - j / nv) for j in range(nv)]
    for i, (a, b) in enumerate(edge):
        c, d = edge[(i + 1) % len(edge)]
        pts = [fin(a, b, False), fin(c, d, False), fin(c, d, True), fin(a, b, True)]
        G.face(pts if s < 0 else pts[::-1], "white", True)
made.append(G.make())
# (its light: a thin line either side of the heart, lit as it's on (the game's own unlit material))
LT = Shape("LifeConsoleLight", (-0.025, TOP, -1.21))
for s in (-1, 1):
    x_ = CX + s * 0.0228
    LT.box((min(x_, x_ - s * 0.003), TOP + 0.03, CZ + HZ - 0.0105), (max(x_, x_ - s * 0.003), TOP + 0.258, CZ + HZ - 0.0075), "light", back="none")
made.append(LT.make())


def pad(sh):
    """a pad: two grips and the plate between them, its face to +z (its cross to -x), its edges rounded over"""
    st = [(-0.084, 0.016, -0.03), (-0.069, 0.037, -0.067), (-0.053, 0.0405, -0.0625), (-0.039, 0.04, -0.047), (-0.02, 0.0385, -0.045), (0, 0.038, -0.045)]
    st = st + [(-x, a, b) for x, a, b in st[-2::-1]]
    ring = [(x, a) for x, a, b in st] + [(x, b) for x, a, b in st[::-1]]
    cx, cy = 0, 0.004

    def at(p, k, z):
        # (drawn in from the edge a set way, not in proportion: the grips keep their width)
        return (p[0] - math.copysign(k, p[0]) if abs(p[0]) > 0.075 else p[0], p[1] - k * (1 if p[1] > cy else -1) * (0.5 if abs(p[0]) > 0.075 else 1), z)
    n = len(st)
    lv = [(0.006, 0.017), (0.0, 0.005), (0.005, -0.02)]

    def u_(p):
        return uv("pad", 0.5 + p[0] / 0.168, 1 - (0.0405 - p[1]) * 256 / 0.168 / 192)
    for a in range(len(lv) - 1):
        for i in range(len(ring)):
            j = (i + 1) % len(ring)
            p = [at(ring[i], *lv[a]), at(ring[j], *lv[a]), at(ring[j], *lv[a + 1]), at(ring[i], *lv[a + 1])]
            sh.face(p, "white", True)
    for z_i, up in ((0, True), (2, False)):
        k, z = lv[z_i]
        for i in range(n - 1):
            x0, a0, b0 = st[i]
            x1, a1, b1 = st[i + 1]
            pts = [at((x0, b0), k, z), at((x1, b1), k, z), at((x1, a1), k, z), at((x0, a0), k, z)]
            sh.face(pts if up else pts[::-1], [u_(p) for p in pts] if up else "white", True)
    # (its two sticks, its shoulders' keys)
    for s in (-1, 1):
        keep = sh.m.copy()
        sh.m = sh.m @ turn(s * 0.0236, -0.0325, 0.0168, rx=math.pi / 2)
        sh.turned([(0.005, 0), (0.0088, 0.008), (0.0085, 0.012)], 8, ["black", "black"], close=(False, "slate"))
        sh.m = keep
        sh.box((min(s * 0.036, s * 0.068), 0.034, -0.014), (max(s * 0.036, s * 0.068), 0.0465, 0.002), "black", under="none", back="none")


# (the two on their stand, and the one in someone's hands)
for i, x_ in enumerate((-0.288, -0.162)):
    q = Shape(f"LifePad{i}", (x_, TOP + 0.062, -1.262))
    q.m = turn(x_, TOP + 0.062, -1.262, rx=-0.62, rz=0.0, s=0.72)
    pad(q)
    made.append(q.make())
q = Shape("HeldPad")
pad(q)
made.append(q.make())


# (their phones as they charge: as big as in the hand (scene/people/phoneLook's PHONE, in the room's metres), a battery filling on the glass; in anyone's hand it's the shop's own phone)
LEAN = 0.3
for i, (x_, col) in enumerate(((-0.334, "pink"), (-0.24, "teal"), (-0.146, "yellow"))):
    q = Shape(f"LifePhone{i}", (x_, TOP + 0.016, -1.135))
    q.m = turn(x_, TOP + 0.016 + 0.0866 * math.cos(LEAN) + 0.0017, -1.135 - 0.0866 * math.sin(LEAN), rx=-LEAN, s=0.823)
    q.box((-0.053, -0.10525, -0.00675), (0.053, 0.10525, 0.00675), col, ch=0.0045, front=("phone",))
    made.append(q.make())

# ---------------------------------------------------------------- the towels' rack along the low right wall by the washing machine (item 2031: it stood in the front left corner); the washing
RX0, RX1, RZ, BAR = -1.765, -1.355, 1.26, 0.6
R_ = Shape("LifeRack")
R_.m = turn(1.72, 0, 2.19, ry=math.pi / 2) @ turn(-(RX0 + RX1) / 2, 0, -RZ)
for x_ in (RX0, RX1):
    R_.tube([(x_, FLOOR + 0.02, RZ), (x_, BAR + 0.03, RZ)], 0.011, "wood1", n=8)
    R_.box((x_ - 0.014, FLOOR, RZ - 0.075), (x_ + 0.014, FLOOR + 0.024, RZ + 0.075), ch=0.004, under="none")
for y_ in (BAR, 0.34):
    R_.tube([(RX0, y_, RZ), (RX1, y_, RZ)], 0.008, "bamboo", n=8, close=False)
# (the basket of washing: wicker, turned; its rim)
n = 16
keep = Matrix.Identity(4)
R_.m = turn(-0.86, FLOOR, 1.17)
R_.turned([(0.118, 0), (0.146, 0.185), (0.152, 0.188), (0.152, 0.2), (0.14, 0.2), (0.108, 0.02)], n, [("wicker", 0, 1, 4), "wood2", "wood1", "wood2", ("wicker", 0, 1, 4)], close=("wood2", False))
R_.cap([(0.108 * math.cos(2 * math.pi * i / n), 0.02, -0.108 * math.sin(2 * math.pi * i / n)) for i in range(n)], "wood2", True)
R_.m = keep
# (the vacuum's dock on the left wall between the chest of drawers and the fridge: a foot and a post to hang it on)
R_.box((-2.585, FLOOR, -0.84), (-2.455, FLOOR + 0.018, -0.68), "pale", ch=0.005, under="none")
R_.box((-2.585, FLOOR + 0.018, -0.785), (-2.565, FLOOR + 0.5, -0.735), "pale", ch=0.004, under="none")
# (the cleaning rota's a board of its own now, over the chest of drawers (item 2031, blender/dorm.py's TgDuty); a magazine left out by the television's stand)
R_.m = turn(0.7, FLOOR, -0.78, ry=0.35)
R_.box((-0.075, 0, -0.1), (0.075, 0.008, 0.1), "page", top=("mag",), under="none")
R_.m = turn(0.71, FLOOR + 0.008, -0.79, ry=-0.15)
R_.box((-0.072, 0, -0.098), (0.072, 0.007, 0.098), "page", top="teal", under="none")
R_.m = keep
made.append(R_.make())


def disc(u, v, soft=1.0):
    """a square's place on a round (0..1 each way to -1..1): no point all its faces run into; `soft` under 1 leaves its corners a little out, as cloth's are"""
    a, b = 2 * u - 1, 2 * v - 1
    x_, y_ = a * math.sqrt(1 - b * b / 2), b * math.sqrt(1 - a * a / 2)
    return x_ * soft + a * 0.86 * (1 - soft), y_ * soft + b * 0.86 * (1 - soft)


def lump(sh, cell, rx, ry, rz, n=4, seed=1, under=True):
    """a piece of washing dropped in a heap: a crumpled lump of it"""
    r2 = random.Random(seed)
    bumps = [(r2.uniform(-0.6, 0.6), r2.uniform(-0.6, 0.6), r2.uniform(0.3, 0.55), r2.uniform(-0.5, 0.6)) for _ in range(5)]

    def at(u, v, sd):
        a, b = disc(u, v, 0.55)
        k = max(0.0, (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2))
        h = ry * (k ** 0.45 + sum(w * math.exp(-((a - x) ** 2 + (b - y) ** 2) / (s * s)) for x, y, s, w in bumps) * min(1, k * 2) * 0.55)
        return (a * rx, h if sd > 0 else -0.3 * h, -b * rz)
    for sd in ((1, -1) if under else (1,)):
        for i in range(n):
            for j in range(n):
                q = [(i / n, j / n), ((i + 1) / n, j / n), ((i + 1) / n, (j + 1) / n), (i / n, (j + 1) / n)]
                pts, us = [at(a, b, sd) for a, b in q], [uv(cell, a, b) for a, b in q]
                sh.face(pts if sd > 0 else pts[::-1], us if sd > 0 else us[::-1], True)


def heap(sh, base, parts, under=True, first=0):
    """`parts` of a heap: (what, x, y, z, how big across, how tall, turned, tipped each way)"""
    for i, (cell, x_, y_, z_, r_, h_, ry_, rx_, rz_) in enumerate(parts, first):
        sh.m = base @ turn(x_, y_, z_, rx_, ry_, rz_)
        lump(sh, cell, r_, h_, r_ * 0.86, seed=i * 7 + 3, under=under)


# (a lump at a time, the lowest first: the game shows as much of it as is left)
for i, one in enumerate([("apron", -0.035, 0.0, -0.03, 0.1, 0.05, 0.4, 0.1, 0.1), ("stripe", 0.045, 0.012, -0.02, 0.092, 0.05, -0.7, 0.0, -0.22), ("tee", -0.02, 0.018, 0.045, 0.096, 0.052, 2.8, 0.25, 0.12), ("dots", 0.03, 0.05, 0.0, 0.062, 0.04, 1.2, 0.2, -0.2)]):
    q = Shape(f"LifeWash{i}", (-0.86, FLOOR + 0.15, 1.17))
    heap(q, turn(-0.86, FLOOR + 0.15, 1.17), [one], under=False, first=i)
    made.append(q.make())
# (a sleeve of it over the rim)
q = Shape("LifeWashSleeve", (-0.86, FLOOR + 0.15, 1.17))
q.m = turn(-0.86, FLOOR + 0.15, 1.17, ry=0.62)
x0, x1 = -0.03, 0.024
out_ = [(0.05, 0.062), (0.064, 0.145), (0.052, 0.17), (0.0, 0.178), (-0.05, 0.172)]
in_ = [(0.043, 0.063), (0.056, 0.141), (0.047, 0.162), (0.0, 0.17), (-0.05, 0.164)]
for k in range(4):
    for run, flip in ((out_, False), (in_, True)):
        (y0, z0), (y1, z1) = run[k], run[k + 1]
        c4 = [(x0, y1, z1), (x1, y1, z1), (x1, y0, z0), (x0, y0, z0)]
        us = [uv("stripe", 0.2, 1 - (k + 1) / 4), uv("stripe", 0.75, 1 - (k + 1) / 4), uv("stripe", 0.75, 1 - k / 4), uv("stripe", 0.2, 1 - k / 4)]
        q.face(c4[::-1] if flip else c4, us[::-1] if flip else us, True)
    for x_, flip in ((x0, False), (x1, True)):
        c4 = [(x_, *in_[k + 1]), (x_, *out_[k + 1]), (x_, *out_[k]), (x_, *in_[k])]
        q.face(c4[::-1] if flip else c4, "pale")
q.face([(x0, *in_[4]), (x1, *in_[4]), (x1, *out_[4]), (x0, *out_[4])], "pale")
made.append(q.make())
q = Shape("HeldHeap")
heap(q, turn(0, 0, 0), [("tee", -0.03, 0.0, 0.0, 0.082, 0.052, 0.3, 0.05, 0.12), ("stripe", 0.036, 0.004, 0.004, 0.076, 0.05, -0.5, 0.0, -0.16), ("apron", 0.004, 0.03, -0.004, 0.066, 0.042, 1.3, 0.1, 0.05)])
made.append(q.make())


def folded(sh, cell, w=0.19, h=0.026, d=0.135):
    """a piece folded and laid flat: its folds down its near side"""
    sh.box((-w / 2, 0, -d / 2), (w / 2, h, d / 2), "linen", ch=0.006, top=(cell, (0, 0.2, 1, 0.9)), under="none", edge={"tee": "linen", "apron": "slate", "stripe": "pale", "dots": "yellow"}[cell],
           front={"tee": "linen", "apron": "slate", "stripe": "teal", "dots": "yellow"}[cell], left={"tee": "linen", "apron": "slate", "stripe": "pale", "dots": "yellow"}[cell],
           right={"tee": "linen", "apron": "slate", "stripe": "pale", "dots": "yellow"}[cell])


KINDS = ("tee", "stripe", "apron", "dots", "tee")
# (the pile, a piece at a time from the lowest: the game shows as many as have been folded)
for i, cell in enumerate(KINDS):
    q = Shape(f"LifePile{i}")
    q.m = turn(-1.19 + (0.004, -0.005, 0.003, -0.002, 0.004)[i], FLOOR + 0.0265 * i, 1.18, ry=(0.03, -0.05, 0.02, -0.04, 0.05)[i])
    folded(q, cell)
    made.append(q.make())
for i, cell in enumerate(("tee", "stripe", "apron", "dots")):
    q = Shape(f"HeldFolded{i}")
    # (as it's held: lying in the hands, its face to its folder)
    q.m = turn(rx=math.pi / 2)
    folded(q, cell)
    made.append(q.make())


def drape(sh, w, front, back, cell, nx=3, wave=0.006, thick=0.013, top=0.0125):
    """a cloth hung over a rod (its middle at the origin): down before it and behind it, a soft fold or two in it, closed at its sides"""
    prof = [(-front, thick * 0.55), (-front * 0.66, thick * 0.8), (-front * 0.3, thick), (0.002, thick * 0.95), (top, 0.0), (0.002, -thick * 0.95), (-back * 0.35, -thick), (-back * 0.7, -thick * 0.8), (-back, -thick * 0.55)]
    L = [0]
    for a, b in zip(prof, prof[1:]):
        L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))

    def pt(i, k):
        y, z = prof[k]
        u = i / nx
        d = max(0, -y)
        s = 1 if z > 0 else -1 if z < 0 else 0
        return ((u - 0.5) * w * (1 - 0.05 * d / max(front, 1e-6)), y, z + s * wave * math.sin(u * math.pi * 2.4 + 0.6) * min(1, d / 0.1))
    for k in range(len(prof) - 1):
        for i in range(nx):
            sh.face([pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1)], [uv(cell, a / nx, b / L[-1]) for a, b in ((i, L[k]), (i + 1, L[k]), (i + 1, L[k + 1]), (i, L[k + 1]))], True)
    m = len(prof) - 1
    for k in range(4):
        for i, flip in ((0, True), (nx, False)):
            p = [pt(i, k), pt(i, m - k), pt(i, m - k - 1), pt(i, k + 1)]
            sh.face(p[::-1] if flip else p, [uv(cell, 0.02 if i == 0 else 0.98, L[k] / L[-1])] * 4)
    for i in range(nx):
        sh.face([pt(i + 1, 0), pt(i, 0), pt(i, m), pt(i + 1, m)], [uv(cell, 0.5, 0.01)] * 4)


for i in range(4):
    # (its place on the bar's game/staff/dormPoses' hungAt)
    q = Shape(f"LifeTowel{i}")
    drape(q, 0.092, 0.225, 0.185, f"towel{i}")
    made.append(q.make())
# (a piece of the washing held out by its two corners: a hand's width across each way about its top edge's middle; the game sizes it to the hands)
for i, cell in enumerate(("tee", "stripe", "apron", "dots")):
    q = Shape(f"HeldSheet{i}")

    def fn(u, v, sd):
        return ((u - 0.5), -v * 0.27, sd * 0.0035 + 0.018 * math.sin(u * 7.5 + v * 2) * v + 0.012 * v)
    for sd in (1, -1):
        for a in range(4):
            for b in range(3):
                c4 = [(a / 4, (b + 1) / 3), ((a + 1) / 4, (b + 1) / 3), ((a + 1) / 4, b / 3), (a / 4, b / 3)]
                pts = [fn(u, v, sd) for u, v in c4]
                us = [uv(cell, u, 1 - v) for u, v in c4]
                q.face(pts if sd > 0 else pts[::-1], us if sd > 0 else us[::-1], True)
    rim = [(a / 4, 0) for a in range(4)] + [(1, b / 3) for b in range(3)] + [(1 - a / 4, 1) for a in range(4)] + [(0, 1 - b / 3) for b in range(3)]
    for k, (u, v) in enumerate(rim):
        u2, v2 = rim[(k + 1) % len(rim)]
        q.face([fn(u, v, 1), fn(u2, v2, 1), fn(u2, v2, -1), fn(u, v, -1)], [uv(cell, 0.5, 0.95)] * 4)
    made.append(q.make())
q = Shape("HeldCloth")


def cloth(u, v, sd):
    a, b = disc(u, v)
    return (0.062 * a, sd * 0.0045 + 0.005 * math.sin(a * 5 + b * 3), -0.045 * b)


for sd in (1, -1):
    for i in range(4):
        for j in range(4):
            c4 = [(i / 4, j / 4), ((i + 1) / 4, j / 4), ((i + 1) / 4, (j + 1) / 4), (i / 4, (j + 1) / 4)]
            pts = [cloth(a, b, sd) for a, b in c4]
            us = [uv("towel1", a, b * 0.6) for a, b in c4]
            q.face(pts if sd > 0 else pts[::-1], us if sd > 0 else us[::-1], True)
rim = [(i / 4, 0) for i in range(4)] + [(1, i / 4) for i in range(4)] + [(1 - i / 4, 1) for i in range(4)] + [(0, 1 - i / 4) for i in range(4)]
for k, (u, v) in enumerate(rim):
    u2, v2 = rim[(k + 1) % 16]
    q.face([cloth(u, v, -1), cloth(u2, v2, -1), cloth(u2, v2, 1), cloth(u, v, 1)], "pink", True)
made.append(q.make())

# ---------------------------------------------------------------- the stick vacuum: its origin at the handle's grip, down to the head's joint 0.58 under it
VL = 0.58
q = Shape("LifeVac")
q.tube([(0, -0.066, -0.004), (0, -0.045, -0.026), (0, 0.03, -0.03), (0, 0.05, 0.0), (0, 0.03, 0.03), (0, -0.045, 0.028), (0, -0.066, 0.006)], 0.0105, "slate", n=6, side=(1, 0, 0))
q.m = turn(0, -0.2, 0.0)
q.turned([(0.03, 0), (0.036, 0.01), (0.036, 0.06), (0.034, 0.064), (0.034, 0.115), (0.024, 0.135)], 12, ["slate", ("vacCup", 0, 1, 1), "slate", ("vacBody", 0, 1, 1), "white"], close=("slate", "white"))
q.m = Matrix.Identity(4)
q.tube([(0, -0.195, 0), (0, -VL + 0.015, 0)], 0.0125, "red", n=8)
q.tube([(0, -VL + 0.03, 0), (0, -VL, 0)], 0.016, "slate", n=8)
made.append(q.make())
q = Shape("LifeVacHead")
q.box((-0.095, -0.03, -0.022), (0.095, 0.01, 0.052), "pale", ch=0.009, front="slate", under="slate")
q.box((-0.02, -0.02, -0.036), (0.02, 0.016, -0.02), "slate", ch=0.004)
made.append(q.make())


# ---------------------------------------------------------------- a fish to hug: half a metre of it, its head up, asleep
q = Shape("HeldFish")
FL = 0.52
prof = [(0.0, 0.012, 0.012), (0.06, 0.05, 0.038), (0.16, 0.078, 0.058), (0.32, 0.088, 0.066), (0.5, 0.08, 0.06), (0.66, 0.058, 0.044), (0.79, 0.034, 0.028), (0.86, 0.03, 0.022), (0.93, 0.066, 0.016), (1.0, 0.088, 0.008)]
n = 12
rings = []
for t, hw, hd in prof:
    y = FL / 2 - t * FL
    rings.append([(hw * math.cos(2 * math.pi * i / n), y - (0.02 * abs(math.cos(2 * math.pi * i / n)) if t > 0.9 else 0), hd * math.sin(2 * math.pi * i / n)) for i in range(n)])
for k in range(len(rings) - 1):
    for i in range(n):
        j = (i + 1) % n
        pts = [rings[k + 1][i], rings[k][i], rings[k][j], rings[k + 1][j]]
        q.face(pts, [uv("fish", 0.5 + p[0] / 0.18, 0.5 + p[1] / FL * 0.97) for p in pts], True)
for ring, up in ((rings[0], True), (rings[-1], False)):
    m_ = [(p[0], p[1], p[2]) for p in ring]
    half = n // 2
    for a in range(half - 1):
        pts = [m_[a], m_[a + 1], m_[(n - a - 1) % n], m_[(n - a) % n]] if a else [m_[0], m_[1], m_[n - 1]]
        q.face(pts if not up else pts[::-1], [uv("fish", 0.5 + p[0] / 0.18, 0.99 if up else 0.01) for p in pts], True)
    q.face([m_[half - 1], m_[half], m_[half + 1]] if not up else [m_[half + 1], m_[half], m_[half - 1]], [uv("fish", 0.1, 0.99 if up else 0.01)] * 3, True)
# (its fins)
for s, u0 in ((1, 0.95), (-1, 0.1)):
    a = [(s * 0.082, 0.06, 0), (s * 0.115, 0.0, 0), (s * 0.075, -0.045, 0)]
    for z, fl in ((0.008, s < 0), (-0.008, s > 0)):
        tri = [(p[0], p[1], z if i != 1 else z * 0.4) for i, p in enumerate(a)]
        q.face(tri[::-1] if not fl else tri, [uv("fish", u0, 0.5)] * 3, True)
made.append(q.make())

# ---------------------------------------------------------------- a mug each
for i in range(3):
    q = Shape(f"LifeMug{i}")
    q.turned([(0.03, 0), (0.0345, 0.006), (0.0345, 0.07), (0.036, 0.073), (0.032, 0.073), (0.029, 0.054)], 14, ["white", (f"mug{i}", 0, 1, 1), "white", "white", "white"], close=("white", False))
    q.cap([(0.029 * math.cos(2 * math.pi * k / 14), 0.054, -0.029 * math.sin(2 * math.pi * k / 14)) for k in range(14)], ("rust", "umber", "tea")[i], True)
    q.tube([(-0.032, 0.058, 0), (-0.052, 0.056, 0), (-0.058, 0.038, 0), (-0.05, 0.02, 0), (-0.032, 0.018, 0)], 0.0055, "white", n=6, close=False, side=(0, 0, 1))
    made.append(q.make())


# ---------------------------------------------------------------- what's read: open at a spread, a leaf of it turning
def reading(name, w, h, t, pages, cover, spine):
    a = math.radians(14)
    q = Shape(name)
    for s in (-1, 1):
        keep_ = q.m
        q.m = turn(ry=-s * a)
        u0, u1 = (0, 0.5) if s < 0 else (0.5, 1)
        # (the pages' block and the cover under it, a little wider)
        x0, x1 = (-w, 0.0) if s < 0 else (0.0, w)
        q.box((x0, -h / 2, 0), (x1, h / 2, t), "page", front=(pages, (u0, 0, u1, 1)), back="none", left="page" if s < 0 else "none", right="page" if s > 0 else "none")
        cw, ch_ = w + 0.004, h / 2 + 0.003
        x0, x1 = (-cw, 0.0) if s < 0 else (0.0, cw)
        # (seen from outside, the front cover's on the reader's left (it opens to the right); its picture the same way up)
        q.box((x0, -ch_, -0.0025), (x1, ch_, 0), spine, back=(cover, (0.5, 0, 1, 1) if s < 0 else (0, 0, 0.5, 1)), front=spine, left=spine if s < 0 else "none", right=spine if s > 0 else "none")
        q.m = keep_
    made.append(q.make())
    # (the leaf, its foot at the spine: lying on the left-hand page, over to the right as it's turned about y)
    q = Shape(name + "Leaf")
    for sd in (1, -1):
        for i in range(3):
            c4 = [(i / 3, 0), ((i + 1) / 3, 0), ((i + 1) / 3, 1), (i / 3, 1)]
            pts = [(-w * 0.985 * (1 - u), (v - 0.5) * h * 0.985, sd * 0.0008 + 0.006 * math.sin((1 - u) * math.pi)) for u, v in c4]
            us = [uv(pages, (u * 0.5) if sd > 0 else (1 - u * 0.5), v) for u, v in c4]
            q.face(pts if sd > 0 else pts[::-1], us if sd > 0 else us[::-1], True)
    made.append(q.make())


reading("HeldManga", 0.112, 0.156, 0.012, "manga", "mangaCover", "red")
reading("HeldBook", 0.104, 0.15, 0.011, "novel", "novelCover", "bamboo")
q = Shape("HeldDiary")
for s in (-1, 1):
    x0, x1 = (-0.098, 0) if s < 0 else (0, 0.098)
    q.box((x0, -0.068, 0.002), (x1, 0.068, 0.0075), "page", front=("notes", (0, 0, 0.5, 1) if s < 0 else (0.5, 0, 1, 1)), back="none")
q.box((-0.103, -0.072, 0), (0.103, 0.072, 0.002), "teal", front="teal")
made.append(q.make())
q = Shape("HeldPen")
q.tube([(0, -0.062, 0), (0, -0.05, 0)], [0.0012, 0.0042], "silver", n=6)
q.tube([(0, -0.05, 0), (0, 0.062, 0)], 0.0048, "blue", n=6)
q.box((0.0035, 0.03, -0.0016), (0.0065, 0.06, 0.0016), "silver")
made.append(q.make())

# ---------------------------------------------------------------- what's eaten
q = Shape("HeldChips")
crisps(q)
made.append(q.make())
q = Shape("HeldNoodle")
noodles(q, True)
made.append(q.make())
q = Shape("HeldSticks")
for s in (-1, 1):
    q.m = turn(x=s * 0.004, rz=s * 0.02)
    q.tube([(0, 0.085, 0), (0, -0.09, 0)], [0.0042, 0.0026], "rust", n=4)
made.append(q.make())
# (the noodles between the cup and the mouth: a hand long from their top down)
q = Shape("HeldSlurp")
for k in range(4):
    x_ = -0.012 + k * 0.008
    q.tube([(x_ * 0.5, 0, 0), (x_ + 0.003, -0.35, 0.004), (x_ - 0.002, -0.7, 0), (x_, -1, 0.003)], 0.0032, "noodle", n=4, close=False)
made.append(q.make())
for k in range(4):
    # (a rice ball: whole; bitten once at the top; down to the salmon; the last of it; in rows from its foot up, each a point either side)
    q = Shape(f"HeldOnigiri{k}")
    side = [(0.027, -0.0405), (0.042, -0.029), (0.0405, -0.011), (0.031, 0.009), (0.0195, 0.027), (0.0095, 0.0405)]
    cut = (1, 0.022, 0.003, -0.016)[k]
    if k:
        low_ = [p for p in side if p[1] < cut - 0.006]
        nxt = next(p for p in side if p[1] >= cut - 0.006)
        t_ = (cut - low_[-1][1]) / max(1e-6, nxt[1] - low_[-1][1])
        side = low_ + [(low_[-1][0] + (nxt[0] - low_[-1][0]) * t_, cut)]
    # (its outline: up its right side, over its top (the bite's dip in it), down its left)
    dip = [(side[-1][0] * 0.4, cut - 0.0055), (-side[-1][0] * 0.4, cut - 0.0055)] if k else []
    ring = side + dip + [(-x_, y_) for x_, y_ in side[::-1]]
    N, n_ = len(ring), len(side)
    cy_ = (side[0][1] + side[-1][1]) / 2
    th = 0.0185
    lv = [(0.82, -th), (1.0, -th * 0.55), (1.0, th * 0.55), (0.82, th)]
    pt = lambda p, l: (p[0] * l[0], cy_ + (p[1] - cy_) * l[0], l[1])
    for a in range(3):
        for i in range(N):
            j = (i + 1) % N
            top_ = k > 0 and n_ - 1 <= i <= n_ + 1
            nori = not top_ and max(ring[i][1], ring[j][1]) < -0.012
            c_ = "salmon" if top_ and k > 1 else "nori" if nori else "rice"
            pts = [pt(ring[i], lv[a]), pt(ring[j], lv[a]), pt(ring[j], lv[a + 1]), pt(ring[i], lv[a + 1])]
            q.face(pts, [uv(c_, max(0, min(1, 0.5 + (p[0] if top_ or nori else p[1]) * 9)), max(0, min(1, 0.5 + p[2] * 20))) for p in pts], True)
    for l, up in ((lv[3], True), (lv[0], False)):
        def put(ps, c_):
            pts = [pt(p, l) for p in ps]
            pts = pts if up else pts[::-1]
            q.face(pts, [uv(c_, max(0, min(1, 0.5 + p[0] * 10)), max(0, min(1, 0.5 + p[1] * 10))) for p in pts], True)
        for i in range(n_ - 1):
            (x0, y0), (x1, y1) = side[i], side[i + 1]
            c_ = "nori" if y1 < -0.012 else "rice"
            if k and i == n_ - 2:
                put([(-x0, y0), (x0, y0), dip[0], dip[1]], c_)
                put([(x0, y0), (x1, y1), dip[0]], c_)
                put([(-x0, y0), dip[1], (-x1, y1)], c_)
            else:
                put([(-x0, y0), (x0, y0), (x1, y1), (-x1, y1)], c_)
    made.append(q.make())

# ---------------------------------------------------------------- held out to somebody: a stick of dango (three, two, one left on it, pushed up to its end; the bare stick), a folded towel, a hair dryer
for k in range(4):
    q = Shape(f"HeldDango{k}")
    q.tube([(0, 0.206, 0), (0, -0.055, 0)], 0.0036, "bamboo", n=4)
    for i, col in enumerate(("tea", "white", "pink")[:3 - k]):
        # (the lowest first: green, white, pink)
        y_, r_ = 0.178 - 0.0515 * (2 - k - i), 0.0275
        lv = [(r_ * math.cos(a), r_ * math.sin(a)) for a in (-1.13, -0.4, 0.4, 1.13)]
        q.turned([(r, y_ + h) for r, h in lv], 8, [col] * 3, close=(False, False))
        for (r, h), up in ((lv[0], False), (lv[-1], True)):
            q.cap([(r * math.cos(2 * math.pi * j / 8), y_ + h, -r * math.sin(2 * math.pi * j / 8)) for j in range(8)], col, up, True)
    made.append(q.make())
q = Shape("HeldTowel")
q.box((-0.1, -0.012, -0.066), (0.1, 0.02, 0.066), "white", ch=0.007, top=("towel0", (0, 0.1, 1, 0.55)), front=("towel0", (0, 0.02, 1, 0.12)))
made.append(q.make())
# (its barrel along to its mouth at +z, its grip down through the hand; the grille behind)
q = Shape("HeldDryer")
q.m = turn(rx=math.pi / 2)
q.turned([(0.031, -0.08), (0.044, -0.058), (0.044, 0.014), (0.033, 0.05), (0.034, 0.1), (0.0265, 0.084)], 10, ["slate", "pink", "pink", "white", "black"], close=("slate", "black"))
q.m = turn(z=-0.03, rx=0.14)
q.box((-0.017, -0.148, -0.021), (0.017, -0.03, 0.021), "pink", ch=0.006, top="none")
q.box((-0.009, -0.078, 0.0195), (0.009, -0.052, 0.0245), "white", ch=0.002, back="none")
q.m = Matrix.Identity(4)
made.append(q.make())
# ---------------------------------------------------------------- the room's own things in somebody's hands (item 2031): the kettle and the plant's can (as big as they stand there, blender/dorm.py's; from the top
# of their handle, their spout to +z), what runs out of each (a unit long, from its top down), a pudding (whole, half of it, the empty cup) and its spoon (from the hand, its bowl to +z), a rice cracker
# (whole, bitten, the last of it), the rubbish in its bag (from its tied top down)
KET = 1 / 0.823
q = Shape("HeldKettle")
q.m = turn(ry=-math.pi / 2, s=KET) @ turn(0, -0.16, 0)
q.turned([(0.062, 0.0), (0.082, 0.02), (0.078, 0.062), (0.05, 0.092), (0.03, 0.096)], 14, ["brass"] * 4, close=("brass", "brass"))
q.turned([(0.034, 0.095), (0.03, 0.103), (0.012, 0.107), (0.013, 0.121)], 10, ["brass"] * 3, close=(False, "lacquer"))
q.tube([(0.066, 0.034, 0), (0.102, 0.056, 0), (0.122, 0.09, 0)], [0.013, 0.011, 0.009], "brass", n=6, side=(0, 0, 1))
q.tube([(-0.06, 0.074, 0), (-0.052, 0.139, 0), (0, 0.16, 0), (0.052, 0.139, 0), (0.06, 0.074, 0)], 0.0065, "lacquer", n=6, side=(0, 0, 1))
made.append(q.make())
q = Shape("HeldCan")
q.m = turn(ry=math.pi / 2, s=KET) @ turn(0, -0.165, 0)
q.turned([(0.058, 0.0), (0.062, 0.008), (0.058, 0.11), (0.05, 0.116), (0.046, 0.108), (0.05, 0.08)], 12, ["can"] * 5, close=("can", "water"))
q.tube([(-0.05, 0.03, 0), (-0.105, 0.09, 0), (-0.122, 0.135, 0)], [0.012, 0.0095, 0.009], "can", n=6, side=(0, 0, 1))
q.m = q.m @ turn(-0.126, 0.132, 0, rz=0.35)
q.turned([(0.011, 0.0), (0.02, 0.016), (0.019, 0.02)], 8, ["can"] * 2, close=("can", "silver"))
q.m = turn(ry=math.pi / 2, s=KET) @ turn(0, -0.165, 0)
q.tube([(-0.03, 0.112, 0), (-0.015, 0.165, 0), (0.045, 0.15, 0), (0.06, 0.05, 0)], 0.006, "can", n=6, side=(0, 0, 1))
made.append(q.make())
q = Shape("HeldStream")
q.tube([(0, 0, 0), (0, -0.5, 0.002), (0, -1, 0)], [0.0062, 0.005, 0.0038], "water", n=5, close=False)
made.append(q.make())
q = Shape("HeldShower")
for k in range(7):
    a, r_ = k * 2.399963, 0.006 + 0.0045 * k
    x_, z_ = math.cos(a), math.sin(a)
    q.tube([(x_ * r_ * 0.5, 0, z_ * r_ * 0.5), (x_ * r_ * 1.5, -0.5, z_ * r_ * 1.5), (x_ * r_ * 2, -1 + 0.05 * (k % 3), z_ * r_ * 2)], [0.0026, 0.0022, 0.0016], "water", n=4, close=False)
made.append(q.make())
for k in range(3):
    # (its clear cup: what's seen of the pudding through it, the caramel at its foot; its top with the scoops out of it)
    q = Shape(f"HeldPudding{k}")
    n_ = 10
    top_ = (0.049, 0.029, 0.006)[k]
    q.turned([(0.0316, 0.0), (0.0345, 0.018), (0.0413, 0.0605), (0.0437, 0.063), (0.0405, 0.0628), (0.0325 + 0.0085 * top_ / 0.063, top_)], n_, ["caramel" if k < 2 else "pale", "custard" if k == 0 else "pale", "white", "white", "white"], close=("caramel", False))
    q.cap([((0.0325 + 0.0085 * top_ / 0.063) * math.cos(2 * math.pi * i / n_), top_, -(0.0325 + 0.0085 * top_ / 0.063) * math.sin(2 * math.pi * i / n_)) for i in range(n_)], ("caramel", "custard", "caramel")[k], True)
    if k == 1:
        q.turned([(0.026, top_ - 0.001), (0.02, top_ + 0.013), (0.009, top_ + 0.018)], 8, ["custard", "custard"], close=(False, "caramel"))
    made.append(q.make())
q = Shape("HeldSpoon")
q.box((-0.0035, -0.0015, -0.03), (0.0035, 0.0015, 0.062), "silver")
q.m = turn(z=0.074) @ Matrix.Diagonal((1, 1, 1.45, 1))
q.turned([(0.0075, -0.0035), (0.0125, 0.0015)], 8, ["silver"], close=("silver", "white"))
q.m = Matrix.Identity(4)
made.append(q.make())
for k in range(3):
    # (round, a band of seaweed over its middle; each bite out of its top, in rows across from its foot up)
    q = Shape(f"HeldSnack{k}")
    r_, cut, th = 0.044, (1.0, 0.35, -0.25)[k], 0.0065
    ys = [r_ * v for v in (-0.98, -0.72, -0.3, 0.2, 0.62, 0.9, 0.995) if v < cut - 0.06] + ([r_ * cut] if k else [])
    side = [(math.sqrt(max(0, r_ * r_ - y_ * y_)), y_) for y_ in ys]
    ring = side + ([(side[-1][0] * 0.35, side[-1][1] - 0.007), (-side[-1][0] * 0.35, side[-1][1] - 0.007)] if k else []) + [(-x_, y_) for x_, y_ in side[::-1]]
    for i, (p, q_) in enumerate(zip(ring, ring[1:] + ring[:1])):
        bitten = k > 0 and len(side) - 1 <= i <= len(side) + 1
        q.face([(p[0], p[1], -th), (q_[0], q_[1], -th), (q_[0], q_[1], th), (p[0], p[1], th)], "custard" if bitten else "crust", True)
    for z_, up in ((th, True), (-th, False)):
        for (x0, y0), (x1, y1) in zip(side, side[1:]):
            put = lambda pts: q.face([(x_, y_, z_) for x_, y_ in (pts if up else pts[::-1])], "senbei")
            if k and y1 == side[-1][1]:
                d0, d1 = ring[len(side)], ring[len(side) + 1]
                put([(-x0, y0), (x0, y0), d0, d1])
                put([(x0, y0), (x1, y1), d0])
                put([(-x0, y0), d1, (-x1, y1)])
            else:
                put([(-x0, y0), (x0, y0), (x1, y1), (-x1, y1)])
    q.box((-0.024, -r_ * 0.985, -0.0082), (0.024, -0.017 if k < 2 else -0.022, 0.0082), "ink", ch=0.0015)
    made.append(q.make())
q = Shape("HeldBag")
rows_ = [(0.055, -0.272), (0.098, -0.262), (0.122, -0.215), (0.125, -0.165), (0.106, -0.115), (0.066, -0.07), (0.026, -0.036), (0.016, -0.022), (0.03, -0.006), (0.044, 0.018), (0.03, 0.026)]
nb = 12
bag = [[(r_ * (1 + (0.07 * math.sin(3 * t_ + i) + 0.05 * math.sin(5 * t_ - 2 * i)) * (0.5 if i in (6, 7) else 1)) * math.cos(t_), y_, -r_ * (1 + (0.07 * math.sin(3 * t_ + i) + 0.05 * math.sin(5 * t_ - 2 * i)) * (0.5 if i in (6, 7) else 1)) * math.sin(t_)) for t_ in (2 * math.pi * j / nb for j in range(nb))] for i, (r_, y_) in enumerate(rows_)]
for i in range(len(bag) - 1):
    for j in range(nb):
        k = (j + 1) % nb
        q.face([bag[i][j], bag[i][k], bag[i + 1][k], bag[i + 1][j]], "red" if i == 6 else "bagshade" if (i * 5 + j * 3) % 7 == 0 else "bag", True)
q.cap(bag[0], "bagshade", False)
q.cap(bag[-1], "bagshade", True)
made.append(q.make())

# ---------------------------------------------------------------- the box half packed, by the wall at the back of the landing (out of everybody's way, and of the futons at night): open, a shirt and an
# apron over what's in it, a frame stuck in at the side
# (item 2015: against the balcony's door that stands still: it was by the stair's head, in the way out)
BX, BZ = 1.68, -1.0
q = Shape("LifeBox", (BX, FLOOR, BZ))
W2, HB, D2, TH = 0.095, 0.24, 0.14, 0.006
q.m = turn(BX, FLOOR, BZ, ry=-0.06)
q.box((-W2, 0, D2 - TH), (W2, HB, D2), "card", front=("box", (0.2, 0, 0.8, 1)), top="bamboo")
q.box((-W2, 0, -D2), (W2, HB, -D2 + TH), "card", top="bamboo")
q.box((-W2, 0, -D2 + TH), (-W2 + TH, HB, D2 - TH), "card", top="bamboo", front="none", back="none")
q.box((W2 - TH, 0, -D2 + TH), (W2, HB, D2 - TH), "card", top="bamboo", front="none", back="none")
base = q.m.copy()
# (its flaps: the wall's side and the back stood up, the other two tucked in)
q.m = base @ turn(W2 - 0.005, HB + 0.001, 0, rz=1.44)
q.box((0, 0, -D2 + 0.004), (0.092, 0.005, D2 - 0.004), "card")
q.m = base @ turn(0, HB + 0.001, -D2 + 0.005, rx=0.95)
q.box((-W2 + 0.004, 0, -0.092), (W2 - 0.004, 0.005, 0), "card")
heap(q, base, [("tee", -0.02, HB - 0.05, 0.055, 0.07, 0.06, 0.4, 0.05, 0.1), ("apron", 0.022, HB - 0.045, -0.04, 0.068, 0.062, -0.6, 0.0, -0.1), ("dots", -0.034, HB - 0.05, -0.075, 0.055, 0.055, 1.9, 0.0, 0.1)], under=False, first=40)
q.m = base @ turn(0.03, HB - 0.05, 0.1, rx=-0.16, rz=0.1)
q.box((-0.045, 0, -0.006), (0.045, 0.12, 0.006), "wood", ch=0.002, front=("photo",))
q.m = Matrix.Identity(4)
made.append(q.make())

# ---------------------------------------------------------------- (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」) the washing hung out: a shirt on its hanger, a towel pegged over the
# pole; the pole's middle at the origin, their front to +z
def garment(sh, cell, sleeves):
    back, edge = {"tee": "linen", "stripe": "stripe", "apron": "slate", "dots": "dots", "indigo": "indigo"}[cell], {"tee": "linen", "stripe": "pale", "apron": "slate", "dots": "yellow", "indigo": "ink"}[cell]
    N_, S_, A_, T_, B_ = (0.04, -0.06), (0.106, -0.078) if sleeves else (0.074, -0.068), (0.1, -0.148) if sleeves else (0.098, -0.14), (0.174, -0.15), (0.143, -0.194)
    # (the happi's sleeves are cut square, wide at the cuff)
    if cell == "indigo":
        A_, T_, B_ = (0.1, -0.19), (0.176, -0.1), (0.172, -0.205)
    CF, CB, HEM, HX_ = -0.09, -0.068, -0.385, 0.112
    # (how far out from its middle: full at the chest, drawn in at the hem's sides and the cuffs, a fold or two along the hem)
    D = {N_: 0.012, S_: 0.012, A_: 0.019, T_: 0.009, B_: 0.011}

    def pt(p, sd, d=None):
        x, y = p
        d = (D.get((abs(x), y)) if d is None else d) or 0.02
        return (x, y, sd * d + (0.012 * math.sin(x * 46 + 0.8) if y <= HEM + 1e-6 else 0))

    def at_(p):
        return (min(0.98, max(0.02, 0.5 + p[0] / 0.25)), min(1, max(0, (p[1] - HEM) / (-0.06 - HEM))))

    def put(ps, sd, look):
        pts = [pt(p, sd) for p in ps]
        us = [uv(look, *at_(p)) for p in ps] if look in C else [plain(look)] * len(ps)
        sh.face(pts if sd > 0 else pts[::-1], us if sd > 0 else us[::-1], True)
    for sd, look, neck in ((1, cell, CF), (-1, back, CB)):
        for m in (1, -1):
            def f(*ps):
                ps = [(p[0] * m, p[1]) for p in ps]
                put(ps if m > 0 else ps[::-1], sd, look)
            f((0, A_[1]), (0.04, A_[1]), N_, (0, neck))
            f((0.04, A_[1]), A_, S_, N_)
            f((0, HEM), (0.052, HEM), (0.04, A_[1]), (0, A_[1]))
            f((0.052, HEM), (HX_, HEM), A_, (0.04, A_[1]))
            if sleeves:
                f(A_, B_, T_, S_)
    rim = [(0, None), N_, S_, *([T_, B_] if sleeves else []), A_, (HX_, HEM), (0.052, HEM), (0, HEM)]
    for m in (1, -1):
        for p, q_ in zip(rim, rim[1:]):
            a1, a0 = (pt((0, CF), 1), pt((0, CB), -1)) if p[1] is None else (pt((p[0] * m, p[1]), 1), pt((p[0] * m, p[1]), -1))
            b1, b0 = pt((q_[0] * m, q_[1]), 1), pt((q_[0] * m, q_[1]), -1)
            pts = [a1, b1, b0, a0]
            sh.face(pts if m > 0 else pts[::-1], edge, False)
    sh.tube([(-0.024, -0.002, 0), (0, 0.0245, 0), (0.024, -0.002, 0), (0.002, -0.034, 0), (0, -0.07, 0)], 0.0042, "silver", n=4, side=(0, 0, 1))
    sh.tube([(-0.052, -0.074, 0), (0, -0.058, 0), (0.052, -0.074, 0)], 0.0042, "silver", n=4, side=(0, 0, 1))


for i, cell in enumerate(("tee", "stripe", "apron", "dots")):
    q = Shape(f"DryShirt{i}")
    garment(q, cell, cell != "apron")
    made.append(q.make())
# (the owner's own, nobody living in: his happi: indigo, its white collar down the front of it, a white band over the hem, a ring on its back)
q = Shape("DryShirt4")
garment(q, "indigo", True)


def on(x, y, sd, out=0.004):
    """a place on the happi's front or back (garment's own: straight from its hem's folds up to the chest, in from there to the neck), a little proud of it"""
    m, a, fold = (1 if x >= 0 else -1), abs(x), lambda v: 0.012 * math.sin(v * 46 + 0.8)
    lo, hi, e = (0, 0.052, a / 0.052) if a < 0.052 else (0.052, 0.112, (a - 0.052) / 0.06)
    up = min(1.0, max(0.0, (y + 0.385) / 0.195))
    d = 0.02 - 0.008 * max(0.0, (y + 0.19) / 0.13)
    return (x, y, sd * (d + out) + (1 - up) * (fold(m * lo) * (1 - e) + fold(m * hi) * e))


for m in (1, -1):
    # (the collar: from the neck's side down the open front to the hem, turned in a little at the chest)
    rail = [(0.04, 0.062, -0.0625), (0.005, 0.03, -0.19), (0.005, 0.03, -0.356)]
    for (a0, a1, ya), (b0, b1, yb) in zip(rail, rail[1:]):
        pts = [on(b0 * m, yb, 1), on(b1 * m, yb, 1), on(a1 * m, ya, 1), on(a0 * m, ya, 1)]
        q.face(pts if m > 0 else pts[::-1], "white", False)
    # (the band over its hem, front and back)
    for sd in (1, -1):
        xs = [0.0 if sd < 0 else 0.004, 0.052, 0.109]
        for x0, x1 in zip(xs, xs[1:]):
            pts = [on(x0 * m, -0.376, sd), on(x1 * m, -0.376, sd), on(x1 * m * 0.995, -0.356, sd), on(x0 * m, -0.356, sd)]
            q.face(pts if (m > 0) == (sd > 0) else pts[::-1], "white", False)
# (the ring on its back, twelve round)
RING = [(math.cos(k / 12 * math.tau), math.sin(k / 12 * math.tau)) for k in range(12)]
for (c0, s0), (c1, s1) in zip(RING, RING[1:] + RING[:1]):
    q.face([on(0.05 * c1, -0.215 + 0.05 * s1, -1), on(0.05 * c0, -0.215 + 0.05 * s0, -1), on(0.037 * c0, -0.215 + 0.037 * s0, -1), on(0.037 * c1, -0.215 + 0.037 * s1, -1)][::-1], "white", False)
made.append(q.make())
for i, peg in enumerate(("red", "yellow", "teal", "blue")):
    q = Shape(f"DryTowel{i}")
    drape(q, 0.235, 0.3, 0.25, f"towel{i}", wave=0.011, thick=0.022, top=0.0205)
    for x in (-0.09, 0.09):
        q.box((x - 0.008, -0.034, -0.027), (x + 0.008, 0.032, 0.027), peg, under="none")
    made.append(q.make())

# ---------------------------------------------------------------- out
root = bpy.data.objects.new("LifeRoot", None)
bpy.context.collection.objects.link(root)
for o in made:
    o.parent = root
tris = 0
for o in made:
    n_ = sum(len(p.vertices) - 2 for p in o.data.polygons)
    tris += n_
    print("LIFE", o.name, n_)
print("LIFE total", tris)
export_dish(root, made, os.path.join(PROJECT, "public", "models", "dormLife.glb"), os.path.join(PROJECT, "blender", "dormlife.blend"))
