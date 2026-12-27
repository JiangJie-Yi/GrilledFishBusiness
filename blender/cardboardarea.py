"""The cardboard's corner of the yard and the roof over the recycling (item 2011, the owner's 「增加紙箱回收區域然後把側邊的紙箱與種菜區對調，並且資源回收區
有遮雨棚。」): what guestbar/paperArea.tsx stands beside the bins, where the kitchen's pots were.

cardboardArea.glb (three's frame, y up, in the room floor's own units, 0.59 of them a metre of the people's; built at the size it's drawn; every node's
origin the area's corner by the food drum, on the slab, on the line of the bins' backs (game/world/yard's YardPlan.paper), +x along the house, -z out to
the lane):
- "PaperPile": a low pallet with a flat stack of folded cartons on it, tied crosswise with jute (a cat's nest: its top PILE_TOP over the slab), and a
  bundle of taller ones stood on edge behind it against the rail, tied the same; a ball of the twine on the big carton
- "PaperDen": a big carton laid on its side, its mouth to the lane: walls inside and out; "PaperDenFlap": the lid that hangs over its mouth (its origin
  its fold, along the mouth's top), all of the mouth shut by it
- "RoofFrame": six posts on stone footings in the gaps between the bins (nothing of it in anyone's way), their beams, rafters and battens, the rail the
  cardboard leans on, a copper gutter along the low edge with a rain chain down to a stone bowl, a hanging board for the sign
- "RoofSheet": the clear corrugated sheets over it (a material of its own: see-through, so the bins, the cats and the toilets behind are all still seen)
- "RoofSignWords": what's on the board, in each of the page's languages (common's LangDecalAtlas)
All but the sheets and the words in one material ("CardboardAreaAtlas"): one picture, its colours tinted in the points' own.

Run:
    blender -b --factory-startup --python blender/cardboardarea.py -- <project path>
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- the plan's measures (src/game/world/yard.ts's PAPER and ROOF; tests/bdd/yard-roof.test.ts holds the two together)
PILE = dict(x=(0.016, 0.446), z=(-0.125, -0.462), top=0.165)
DEN = dict(x=(1.0205, 1.380), z=(-0.03, -0.515), h=0.285, t=0.007)
POSTS_X, FRONT_Z, REAR_Z, POST = (-1.629, -0.052, 1.418), -0.407, -0.007, 0.025
DRIP_Z, BACK_Z, DRIP_Y, FALL = -0.677, 0.063, 1.50, 0.243
ROOF_X = (-1.690, 1.466)
SIGN = dict(x=(0.42, 0.96), y=(1.292, 1.412), z=-0.407)


def sheet_y(z):
    """the sheets' middle line at z"""
    return DRIP_Y + (z - DRIP_Z) * FALL


# ---- the picture: PPU pixels to a unit where it's laid at its own scale; cells x, y (from its foot), w, h
AW, AH, PPU = 1024, 512, 512.0
CELLS = {
    "kraft": (0, 0, 256, 256), "marks": (256, 0, 256, 256), "fish": (512, 0, 256, 256), "greens": (768, 0, 256, 256),
    "plies": (0, 256, 256, 96), "inside": (0, 352, 256, 160), "wood": (256, 256, 128, 256), "stone": (384, 256, 128, 128), "copper": (384, 384, 128, 128),
    "jute": (512, 256, 64, 128), "white": (512, 384, 64, 64), "pebble": (576, 256, 128, 128),
}
rgb = np.full((AH, AW, 3), 0.5, np.float32)


def hx(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def put(cell, col):
    x, y, w, h = CELLS[cell]
    rgb[y:y + h, x:x + w] = col[:h, :w]


KRAFT, PRINT, GREEN, RED = hx("#bd8b5b"), hx("#4a2e1c"), hx("#3f6b3c"), hx("#a83a28")


def board(sd, pale=0.0):
    """a carton's face: its brown, the flutes showing through as faint lines up it, a cloud, a few scuffs"""
    seed(20110 + sd)
    cl, fine = fbm(256, 3, 3, 4), fbm(256, 32, 32, 3)
    xx = (np.arange(256)[None, :] + 0.5) * np.ones((256, 1), np.float32)
    flute = 0.5 + 0.5 * np.cos(xx * 2 * math.pi / 6.4)
    c = mix(KRAFT * (0.93 + pale), np.minimum(KRAFT * (1.10 + pale), 1), smooth(0.2, 0.85, cl)) * (0.955 + 0.03 * flute + 0.045 * fine)[..., None]
    scuff = smooth(0.74, 0.9, fbm(256, 5, 5, 4))
    return c * (1 + 0.10 * scuff)[..., None]


def aa(d):
    return np.clip(0.5 - d, 0, 1)


yy, xx = np.mgrid[0:256, 0:256].astype(np.float32) + 0.5


def seg(ax, ay, bx, by, hw):
    dx, dy = bx - ax, by - ay
    t = np.clip(((xx - ax) * dx + (yy - ay) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1)
    return aa(np.hypot(xx - ax - t * dx, yy - ay - t * dy) - hw)


def poly(pts):
    """a filled convex shape's cover (its corners counter-clockwise)"""
    d = np.full((256, 256), -1e9, np.float32)
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        n = math.hypot(bx - ax, by - ay)
        d = np.maximum(d, ((xx - ax) * (by - ay) - (yy - ay) * (bx - ax)) / n)
    return aa(d)


def ink(c, m, col, k=0.86):
    wear = 0.75 + 0.25 * smooth(0.25, 0.6, fbm(256, 20, 20, 3))
    a = (m * k * wear)[..., None]
    return c * (1 - a) + col * a


def tape(c, y0, y1):
    """the strip of brown tape that shut it, its shine, torn at one end"""
    m = aa(np.abs(yy - (y0 + y1) / 2) - (y1 - y0) / 2) * aa((9 + 3 * np.sin(yy * 1.3)) - xx)
    m2 = aa(np.abs(yy - (y0 + y1) / 2) - (y1 - y0) / 2)
    c = c * (1 - 0.55 * m2)[..., None] + np.array((0.66, 0.47, 0.28), np.float32) * (0.55 * m2)[..., None]
    return c * (1 - 0.18 * m)[..., None]


put("kraft", tape(board(1), 118, 138))
# (this way up, keep dry, glass: the marks every carton has, drawn here)
c = board(2)
for ax in (52, 88):
    c = ink(c, np.maximum(seg(ax, 146, ax, 186, 5), poly([(ax - 16, 184), (ax + 16, 184), (ax, 210)])), PRINT)
c = ink(c, seg(36, 136, 104, 136, 3), PRINT)
gl = np.maximum(poly([(140, 208), (147, 172), (165, 172), (172, 208)]), np.maximum(seg(156, 172, 156, 148, 3), seg(143, 146, 169, 146, 3)))
c = ink(c, gl, PRINT)
um = aa(np.hypot(xx - 212, (yy - 180) * 1.05) - 26) * (yy > 180)
c = ink(c, np.maximum(um, np.maximum(seg(212, 182, 212, 150, 2.5), seg(212, 150, 204, 146, 2.5))), PRINT)
for k in range(17):
    c = ink(c, poly([(40 + k * 5.4, 40), (41.2 + k * 5.4 + (k * 7 % 3), 40), (41.2 + k * 5.4 + (k * 7 % 3), 78), (40 + k * 5.4, 78)]), PRINT)
c = c * (1 - 0.85 * aa(np.maximum(np.abs(xx - 184) - 38, np.abs(yy - 62) - 26)))[..., None] + np.array((0.93, 0.91, 0.86), np.float32) * (0.85 * aa(np.maximum(np.abs(xx - 184) - 38, np.abs(yy - 62) - 26)))[..., None]
for k in range(4):
    c = ink(c, seg(156, 78 - k * 10, 200 - 9 * (k % 3), 78 - k * 10, 1.3), hx("#6a6258"))
put("marks", c)
# (the fish market's: a round stamp with a fish in it, a band above and below)
c = board(3)
c = ink(c, aa(np.abs(np.hypot(xx - 128, yy - 132) - 64) - 5), RED)
fishy = aa((np.hypot((xx - 120) / 44, (yy - 132) / 21) - 1) * 21)
c = ink(c, np.maximum(fishy, poly([(150, 132), (184, 112), (178, 132)]) + poly([(150, 132), (178, 132), (184, 152)])), RED)
c = c * (1 - 0.8 * aa(np.hypot(xx - 98, yy - 138) - 3.6))[..., None] + KRAFT * (0.8 * aa(np.hypot(xx - 98, yy - 138) - 3.6))[..., None]
for y in (36, 226):
    c = ink(c, seg(18, y, 238, y, 7), RED)
put("fish", c)
# (the greengrocer's: a broad green band, a white radish and its leaves on it)
c = board(4)
c = ink(c, aa(np.abs(yy - 128) - 58), GREEN, 0.9)
c = ink(c, aa((np.hypot((xx - 112) / 56, (yy - 118) / 17) - 1) * 17), np.array((0.95, 0.94, 0.88), np.float32), 1.0)
for a in (-0.55, -0.1, 0.35, 0.75):
    c = ink(c, seg(164, 120, 164 + 44 * math.cos(a), 120 + 44 * math.sin(a), 5.5), np.array((0.72, 0.84, 0.50), np.float32), 1.0)
put("greens", c)
# the cut edges of a stack of them: each a pale liner, the flutes' zigzag in its own shade, a pale liner, the dark between two
seed(20116)
X, Y = np.meshgrid(np.arange(256) + 0.5, np.arange(96) + 0.5)
ply = np.mod(Y, 12.0)
zig = np.abs(np.mod(X + 3.0 * np.floor(Y / 12), 8.0) - 4.0) * 1.9 + 2.2
pl = mix(KRAFT * 0.62, KRAFT * 1.05, smooth(1.6, 0.6, np.abs(ply - zig)).astype(np.float32))
liner = np.clip(1.1 - np.minimum(np.abs(ply - 1.2), np.abs(ply - 10.4)), 0, 1).astype(np.float32)
pl = pl * (1 - liner[..., None]) + np.minimum(KRAFT * 1.18, 1) * liner[..., None]
put("plies", pl * (1 - 0.55 * np.clip(1 - np.abs(ply - 11.8), 0, 1))[..., None])
ins = board(5, 0.06)[:160]
for v in (30, 128):
    ins = ins * (1 - 0.16 * np.exp(-((yy[:160] - v) / 1.6) ** 2))[..., None]
put("inside", ins)
# old timber: near neutral, its grain up it (tinted: the pallet's grey, the frame's dark)
seed(20117)
g1 = np.repeat(fbm(256, 34, 1, 3)[:1], 256, 0)
cols = (np.arange(256)[None, :] + fbm(256, 3, 2, 4) * 14).astype(int) % 256
gr = np.take_along_axis(g1, cols, 1)
wd = mix((0.61, 0.58, 0.54), (0.83, 0.79, 0.735), smooth(0.1, 0.9, gr)) * (0.92 + 0.15 * fbm(256, 64, 5, 3))[..., None]
put("wood", wd[:, :128])
n1, n2 = fbm(128, 4, 4, 5), fbm(128, 24, 24, 3)
put("stone", mix((0.56, 0.555, 0.53), (0.72, 0.71, 0.68), smooth(0.2, 0.8, n1)) * (0.9 + 0.18 * n2)[..., None])
# (copper: brown, a bloom of green here and there)
put("copper", mix(mix((0.80, 0.56, 0.42), (0.95, 0.72, 0.55), smooth(0.2, 0.8, n1)), (0.62, 0.74, 0.64), 0.65 * smooth(0.62, 0.85, fbm(128, 5, 7, 4))) * (0.93 + 0.1 * n2)[..., None])
xj, yj = np.meshgrid(np.arange(64) + 0.5, np.arange(128) + 0.5)
tw = 0.5 + 0.5 * np.sin((yj + xj * 0.9) * 2 * math.pi / 9.0)
put("jute", mix((0.52, 0.40, 0.25), (0.86, 0.73, 0.50), tw.astype(np.float32)))
put("white", np.full((64, 64, 3), 0.97, np.float32))
pb = np.zeros((128, 128, 3), np.float32) + 0.16
for _ in range(120):
    cx, cy, r = common.rng.random() * 128, common.rng.random() * 128, 5 + 5 * common.rng.random()
    d = np.hypot((np.arange(128)[None, :] - cx), (np.arange(128)[:, None] - cy) * 1.2)
    k = np.clip(r - d, 0, 1)[..., None]
    pb = pb * (1 - k) + (0.42 + 0.34 * common.rng.random()) * np.array((1, 0.99, 0.95)) * (1 - 0.35 * np.clip(d / r, 0, 1))[..., None] * k
put("pebble", pb.astype(np.float32))

ATLAS = pbr("CardboardAreaAtlas", (1, 1, 1), tex=image("cardboardarea", rgb), rough=0.9)
SHEET = pbr("RoofSheetClear", (0.86, 0.93, 0.95), rough=0.35)


def lin(c):
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c)


class Piece:
    """a mesh put together face by face (three's frame), one picture over it; `T` turns what's laid next; `ao` (foot, reach, dark): darker near the slab"""

    def __init__(self, name, mat=ATLAS, ao=None, sd=1):
        self.name, self.mat, self.ao, self.T = name, mat, ao, Matrix.Identity(4)
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.float_color.new("Col")
        self.rnd = np.random.default_rng(sd)

    def face(self, pts, cell="white", tint=(1, 1, 1), rot=False, uv=None, smooth_=False, cols=None, fit=False):
        """a face, its corners counter-clockwise from its front; laid on its cell at the picture's scale from a place of its own there, its first edge along
        the picture (`rot`: up it); `fit`: over the whole cell; `cols` a tint a corner"""
        q = [self.T @ Vector(p) for p in pts]
        f = self.bm.faces.new([self.bm.verts.new((p.x, -p.z, p.y)) for p in q])
        f.smooth = smooth_
        if uv is None:
            e = q[1] - q[0]
            ex = e.normalized()
            nn = e.cross(q[2] - q[0])
            ey = nn.normalized().cross(ex) if nn.length > 1e-12 else Vector((0, 1, 0))
            r = [((p - q[0]).dot(ex), (p - q[0]).dot(ey)) for p in q]
            if rot:
                r = [(-b, a) for a, b in r]
            x0, y0 = min(c[0] for c in r), min(c[1] for c in r)
            w, h = max(c[0] for c in r) - x0, max(c[1] for c in r) - y0
            cx, cy, cw, ch = CELLS[cell]
            m = 3
            sx, sy = (cw - 2 * m) / max(w, 1e-6), (ch - 2 * m) / max(h, 1e-6)
            ox = oy = 0.0
            if not fit:
                sx, sy = min(PPU, sx), min(PPU, sy)
                ox, oy = self.rnd.random() * (cw - 2 * m - w * sx), self.rnd.random() * (ch - 2 * m - h * sy)
            uv = [((cx + m + ox + (a - x0) * sx) / AW, (cy + m + oy + (b - y0) * sy) / AH) for a, b in r]
        for i, lp in enumerate(f.loops):
            k = 1.0
            if self.ao:
                t = min(1.0, max(0.0, (q[i].y - self.ao[0]) / self.ao[1]))
                k = self.ao[2] + (1 - self.ao[2]) * t * (2 - t)
            lp[self.uv].uv = uv[i]
            lp[self.col] = (*(v * k for v in lin(cols[i] if cols else tint)), 1.0)
        return f

    def box(self, x, y, z, cell="wood", tint=(1, 1, 1), bev=0.0, skip="", top=None, sides=None, low=1.0, fit=False):
        """a box over x, y, z (each low, high), its edges cut off `bev`; `skip` faces nobody sees (l r d u b f: -x +x -y +y -z +z); `top` its top's own cell,
        `sides` its sides'; `low` how dark its sides' feet are"""
        (x0, x1), (y0, y1), (z0, z1), b = x, y, z, bev
        L = (x1 - x0, y1 - y0, z1 - z0)
        long = L.index(max(L))
        X0, X1, Y0, Y1, Z0, Z1 = x0 + b, x1 - b, y0 + b, y1 - b, z0 + b, z1 - b
        S = {"f": ([(X0, Y0, z1), (X1, Y0, z1), (X1, Y1, z1), (X0, Y1, z1)], long == 0), "b": ([(X1, Y0, z0), (X0, Y0, z0), (X0, Y1, z0), (X1, Y1, z0)], long == 0),
             "r": ([(x1, Y0, Z1), (x1, Y0, Z0), (x1, Y1, Z0), (x1, Y1, Z1)], long == 2), "l": ([(x0, Y0, Z0), (x0, Y0, Z1), (x0, Y1, Z1), (x0, Y1, Z0)], long == 2),
             "u": ([(X0, y1, Z1), (X1, y1, Z1), (X1, y1, Z0), (X0, y1, Z0)], long == 0), "d": ([(X0, y0, Z0), (X1, y0, Z0), (X1, y0, Z1), (X0, y0, Z1)], long == 0)}
        dk = tuple(c * low for c in tint)
        for k, (pts, along) in S.items():
            if k in skip:
                continue
            q = (top or cell) if k in "ud" else (sides or cell)
            self.face(pts, q, tint, rot=along and q == "wood", cols=[dk, dk, tint, tint] if k in "lrfb" and low < 1 else None, fit=fit or q in ("marks", "fish", "greens"))
        if b <= 0:
            return
        lit = tuple(min(1.0, c * 1.1) for c in tint)
        for k, pts in (("fu", [(X0, Y1, z1), (X1, Y1, z1), (X1, y1, Z1), (X0, y1, Z1)]), ("bu", [(X1, Y1, z0), (X0, Y1, z0), (X0, y1, Z0), (X1, y1, Z0)]),
                       ("fd", [(X0, y0, Z1), (X1, y0, Z1), (X1, Y0, z1), (X0, Y0, z1)]), ("bd", [(X1, y0, Z0), (X0, y0, Z0), (X0, Y0, z0), (X1, Y0, z0)]),
                       ("fr", [(X1, Y0, z1), (x1, Y0, Z1), (x1, Y1, Z1), (X1, Y1, z1)]), ("fl", [(x0, Y0, Z1), (X0, Y0, z1), (X0, Y1, z1), (x0, Y1, Z1)]),
                       ("br", [(x1, Y0, Z0), (X1, Y0, z0), (X1, Y1, z0), (x1, Y1, Z0)]), ("bl", [(X0, Y0, z0), (x0, Y0, Z0), (x0, Y1, Z0), (X0, Y1, z0)]),
                       ("ur", [(x1, Y1, Z1), (x1, Y1, Z0), (X1, y1, Z0), (X1, y1, Z1)]), ("ul", [(x0, Y1, Z0), (x0, Y1, Z1), (X0, y1, Z1), (X0, y1, Z0)])):
            if not (set(k) & set(skip)):
                self.face(pts, cell, lit, rot=cell == "wood" and long in (0, 2))

    def cap(self, ring, cell, tint):
        """an end shut with a ladder (never a fan); the ring counter-clockwise from outside"""
        n, lo, hi = len(ring), 1, len(ring) - 1
        self.face([ring[0], ring[1], ring[n - 1]], cell, tint)
        while hi - lo > 2:
            self.face([ring[lo], ring[lo + 1], ring[hi - 1], ring[hi]], cell, tint)
            lo, hi = lo + 1, hi - 1
        if hi - lo == 2:
            self.face([ring[lo], ring[lo + 1], ring[hi]], cell, tint)

    def lathe(self, prof, n, cell, tint, at=(0, 0, 0), cap1=False, sm=True, start=0.0):
        """turned about the upright through `at`: `prof` (radius, height) upward along its outside"""
        rings = [[(at[0] + r * math.cos(start + 2 * math.pi * i / n), at[1] + t, at[2] - r * math.sin(start + 2 * math.pi * i / n)) for i in range(n)] for r, t in prof]
        cx, cy, cw, ch = CELLS[cell]
        for k in range(len(prof) - 1):
            va, vb = 0.05 + 0.9 * k / (len(prof) - 1), 0.05 + 0.9 * (k + 1) / (len(prof) - 1)
            for i in range(n):
                j = (i + 1) % n
                uv = [((cx + 2 + u * (cw - 4)) / AW, (cy + 2 + v * (ch - 4)) / AH) for u, v in ((i / n, va), ((i + 1) / n, va), ((i + 1) / n, vb), (i / n, vb))]
                self.face([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]], cell, tint, uv=uv, smooth_=sm)
        if cap1:
            self.cap(rings[-1], cell, tint)

    def tube(self, path, r, n, cell, tint, caps=False, sm=True):
        """a round bar along a path of points"""
        pts = [Vector(p) for p in path]
        up = Vector((0, 1, 0)) if abs((pts[1] - pts[0]).normalized().y) < 0.95 else Vector((1, 0, 0))
        s = (pts[1] - pts[0]).normalized().cross(up).normalized()
        rings = []
        for k in range(len(pts)):
            a, b = (pts[k] - pts[max(0, k - 1)]), (pts[min(len(pts) - 1, k + 1)] - pts[k])
            d = ((a.normalized() if a.length > 0 else a) + (b.normalized() if b.length > 0 else b)).normalized()
            s = (s - d * s.dot(d)).normalized()
            t = s.cross(d)
            rings.append([tuple(pts[k] + s * (math.cos(2 * math.pi * i / n) * r) + t * (math.sin(2 * math.pi * i / n) * r)) for i in range(n)])
        cx, cy, cw, ch = CELLS[cell]
        ln = 0.0
        for k in range(len(pts) - 1):
            step = (pts[k + 1] - pts[k]).length
            v0 = (ln * PPU) % (ch * 0.4)
            v1 = v0 + min(step * PPU, ch * 0.55)
            ln += step
            for i in range(n):
                j = (i + 1) % n
                uv = [((cx + 3 + (cw - 6) * u / n) / AW, (cy + 3 + v) / AH) for u, v in ((i, v0), (i + 1, v0), (i + 1, v1), (i, v1))]
                self.face([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]][::-1], cell, tint, uv=uv[::-1], smooth_=sm)
        if caps:
            self.cap(rings[0], cell, tint)
            self.cap(rings[-1][::-1], cell, tint)

    def done(self, at=None):
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts[:], dist=1e-5)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        me.materials.append(self.mat)
        if at:
            o.location = (at[0], -at[2], at[1])
        return o


def turn(axis, a, at):
    return Matrix.Translation(Vector(at)) @ Matrix.Rotation(a, 4, axis)


DARK, PALE, COPPER = (0.40, 0.265, 0.17), (0.98, 0.92, 0.82), (0.86, 0.62, 0.45)
parts = []

# =====================================================================
# the pallet, the flat stack, the bundle stood behind it
# =====================================================================
p = Piece("PaperPile", ao=(0.0, 0.05, 0.62), sd=11)
(x0, x1), (z1, z0) = PILE["x"], PILE["z"]
for x in (x0, (x0 + x1) / 2 - 0.016, x1 - 0.032):
    p.box((x, x + 0.032), (0.0, 0.036), (z0 + 0.004, z1 - 0.004), "wood", PALE, skip="ud")
w = (z1 - z0 - 3 * 0.018) / 4
for k in range(4):
    z = z0 + k * (w + 0.018)
    p.box((x0, x1), (0.036, 0.050), (z, z + w), "wood", tuple(c * (0.94 + 0.05 * (k % 3)) for c in PALE), skip="d", low=0.8)
N, TH = 6, (PILE["top"] - 0.050) / 6
cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
faces = ["kraft", "marks", "kraft", "greens", "kraft", "fish"]
for k in range(N):
    hw, hd = 0.203 - 0.006 * (k % 3), 0.158 - 0.005 * ((k + 1) % 3)
    p.T = turn("Y", (0.02, -0.035, 0.015, -0.01, 0.04, -0.015)[k], (cx + (0.004, -0.004, 0.003, 0, -0.005, 0.002)[k], 0, cz + (0.003, 0, -0.004, 0.004, 0, -0.002)[k]))
    y = 0.050 + k * TH
    t = (0.97, 1.0, 0.93, 1.03, 0.98, 1.02)[k]
    p.box((-hw, hw), (y, y + TH - 0.0015), (-hd, hd), "kraft", (t, t, t), skip="d", top=faces[k], sides="plies", low=0.72)
p.T = Matrix.Identity(4)
top = PILE["top"]


def tie(a, b, foot, over, r=0.0042):
    """a turn of jute over a stack, from under one side over its top and down under the other"""
    a, b = Vector(a), Vector(b)
    m = (a + b) / 2
    p.tube([a + Vector((0, foot, 0)), a + Vector((0, over - 0.004, 0)), m + Vector((0, over + 0.001, 0)), b + Vector((0, over - 0.004, 0)), b + Vector((0, foot, 0))], r, 4, "jute", (1, 1, 1))


tie((cx - 0.210, 0, cz), (cx + 0.210, 0, cz), 0.050, top)
tie((cx, 0, cz + 0.163), (cx, 0, cz - 0.163), 0.050, top)


def bow(q, u, v, n, s=1.0):
    """a bow where the two cross: its knot, two loops, two ends; `u`, `v` along the face, `n` off it"""
    q, u, v, n = Vector(q), Vector(u), Vector(v), Vector(n)
    p.tube([q - u * 0.011 * s, q + n * 0.004 + u * 0.0, q + u * 0.011 * s], 0.0085 * s, 5, "jute", (0.94, 0.94, 0.94), caps=True)
    for d in (1, -1):
        p.tube([q + n * 0.005, q + (u * d * 0.030 + v * 0.020) * s + n * 0.014, q + (u * d * 0.052 + v * 0.004) * s + n * 0.009, q + (u * d * 0.030 - v * 0.010) * s + n * 0.006, q + n * 0.004], 0.0032 * s, 4, "jute", (1, 1, 1))
        p.tube([q + n * 0.003, q + (u * d * 0.022 - v * 0.028) * s + n * 0.005, q + (u * d * 0.034 - v * 0.052) * s + n * 0.003], 0.0030 * s, 4, "jute", (0.96, 0.96, 0.96))


bow((cx, top, cz), (1, 0, 0), (0, 0, 1), (0, 1, 0))
# (the bundle stood on edge: leant back on the rail, the tallest at the back)
p.T = turn("X", 0.155, (cx + 0.004, 0.0, -0.100))
z = 0.0
for k, (hw, h, c, t) in enumerate(((0.205, 0.475, "kraft", 0.95), (0.198, 0.44, "greens", 1.0), (0.205, 0.455, "kraft", 0.92), (0.19, 0.405, "marks", 1.02))):
    p.box((-hw, hw), (0.004, h), (z - 0.0185, z), "kraft", (t, t, t), skip="d" + ("" if k == 0 else "f"), sides=c, low=0.8)
    for s in (-1, 1):
        q = [(s * (hw + 0.0006), 0.004, z - (0.0185 if s < 0 else 0)), (s * (hw + 0.0006), 0.004, z - (0 if s < 0 else 0.0185)), (s * (hw + 0.0006), h, z - (0 if s < 0 else 0.0185)), (s * (hw + 0.0006), h, z - (0.0185 if s < 0 else 0))]
        p.face(q, "plies", (t, t, t), rot=True)
    p.face([(-hw, h + 0.0006, z), (hw, h + 0.0006, z), (hw, h + 0.0006, z - 0.0185), (-hw, h + 0.0006, z - 0.0185)], "plies", (t, t, t))
    z -= 0.0195
fz = z + 0.0008 - 0.0042
p.tube([(0.0, 0.475, 0.002), (0.0, 0.448, z + 0.012), (0.0, 0.40, fz), (0.0, 0.23, fz), (0.0, 0.01, fz)], 0.0042, 4, "jute", (1, 1, 1))
p.tube([(-0.207, 0.232, -0.004), (-0.200, 0.232, fz + 0.004), (-0.19, 0.232, fz), (0.0, 0.232, fz - 0.001), (0.19, 0.232, fz), (0.200, 0.232, fz + 0.004), (0.207, 0.232, -0.004)], 0.0042, 4, "jute", (1, 1, 1))
bow((0.0, 0.232, fz - 0.003), (-1, 0, 0), (0, 1, 0), (0, 0, -1), 1.1)
p.T = Matrix.Identity(4)
parts.append(p.done())

# =====================================================================
# the carton laid on its side, and the lid that hangs over its mouth
# =====================================================================
(x0, x1), (zb, zf), H, T = DEN["x"], DEN["z"], DEN["h"], DEN["t"]
d = Piece("PaperDen", ao=(0.0, 0.05, 0.62), sd=21)
d.face([(x0, 0, zf), (x0, 0, zb), (x0, H, zb), (x0, H, zf)], "marks", (0.98,) * 3, fit=True)
d.face([(x1, 0, zb), (x1, 0, zf), (x1, H, zf), (x1, H, zb)], "fish", (0.98,) * 3, fit=True)
d.face([(x1, 0, zb), (x0, 0, zb), (x0, H, zb), (x1, H, zb)][::-1], "kraft", (0.9,) * 3)
d.face([(x0, H, zb), (x1, H, zb), (x1, H, zf), (x0, H, zf)], "kraft", (1.04,) * 3, fit=True)
# (inside: darker the deeper)
IN, DP = (0.80,) * 3, (0.30,) * 3
X0, X1, Y0, Y1, ZB = x0 + T, x1 - T, T, H - T, zb - T
d.ao = None
d.face([(X0, Y0, zf), (X1, Y0, zf), (X1, Y0, ZB), (X0, Y0, ZB)], "inside", cols=[IN, IN, DP, DP], fit=True)
d.face([(X0, Y1, ZB), (X1, Y1, ZB), (X1, Y1, zf), (X0, Y1, zf)], "inside", cols=[DP, DP, IN, IN], fit=True)
d.face([(X0, Y0, ZB), (X0, Y1, ZB), (X0, Y1, zf), (X0, Y0, zf)][::-1], "inside", cols=[IN, IN, DP, DP], fit=True)
d.face([(X1, Y0, zf), (X1, Y1, zf), (X1, Y1, ZB), (X1, Y0, ZB)][::-1], "inside", cols=[DP, DP, IN, IN], fit=True)
d.face([(X1, Y0, ZB), (X0, Y0, ZB), (X0, Y1, ZB), (X1, Y1, ZB)], "inside", DP, fit=True)
# (the cut edge round its mouth)
E = (1.06,) * 3
d.face([(x1, 0, zf), (x0, 0, zf), (X0, Y0, zf), (X1, Y0, zf)], "plies", E)
d.face([(x0, H, zf), (x1, H, zf), (X1, Y1, zf), (X0, Y1, zf)], "plies", E)
d.face([(x0, 0, zf), (x0, H, zf), (X0, Y1, zf), (X0, Y0, zf)], "plies", E)
d.face([(x1, H, zf), (x1, 0, zf), (X1, Y0, zf), (X1, Y1, zf)], "plies", E)
# (what's left of the twine on it: its ball, an end hung over the side)
bx, bz = x0 + 0.11, zb - 0.20
d.lathe([(0.012, 0.0), (0.030, 0.012), (0.036, 0.032), (0.030, 0.052), (0.012, 0.064)], 10, "jute", (1, 1, 1), at=(bx, H, bz), cap1=True)
d.tube([(bx - 0.03, H + 0.012, bz - 0.02), (bx - 0.075, H + 0.004, bz - 0.05), (x0 - 0.003, H + 0.004, bz - 0.055), (x0 - 0.005, H - 0.05, bz - 0.06), (x0 - 0.004, H - 0.11, bz - 0.05)], 0.0032, 4, "jute", (1, 1, 1))
parts.append(d.done())
HW, FH, FT = (X1 - X0) / 2 - 0.0025, Y1 - Y0 - 0.004, 0.005
f = Piece("PaperDenFlap", sd=22)
f.face([(HW, -FH, -FT / 2), (-HW, -FH, -FT / 2), (-HW, 0, -FT / 2), (HW, 0, -FT / 2)], "kraft", (1.02,) * 3, fit=True)
f.face([(-HW, -FH, FT / 2), (HW, -FH, FT / 2), (HW, 0, FT / 2), (-HW, 0, FT / 2)], "inside", (0.7,) * 3, fit=True)
f.face([(HW, -FH, FT / 2), (-HW, -FH, FT / 2), (-HW, -FH, -FT / 2), (HW, -FH, -FT / 2)][::-1], "plies", E)
for s in (-1, 1):
    q = [(s * HW, -FH, -FT / 2), (s * HW, -FH, FT / 2), (s * HW, 0, FT / 2), (s * HW, 0, -FT / 2)]
    f.face(q if s < 0 else q[::-1], "plies", E, rot=True)
parts.append(f.done(((x0 + x1) / 2, Y1 - 0.001, zf + 0.004)))

# =====================================================================
# the roof
# =====================================================================
r = Piece("RoofFrame", ao=(0.0, 0.05, 0.7), sd=31)
RAFT, BAT, BEAM, AMP = 0.038, 0.014, 0.058, 0.011
under = lambda z: sheet_y(z) - AMP - BAT
for zz in (FRONT_Z, REAR_Z):
    top_ = under(zz) - RAFT + 0.004
    for x in POSTS_X:
        # (a stone footing, narrower at its top; the post on it)
        a, b, h = 0.036 if zz == FRONT_Z else 0.030, 0.029, 0.052
        lo, hi = [(x - a, 0, zz + a), (x + a, 0, zz + a), (x + a, 0, zz - a), (x - a, 0, zz - a)], [(x - b, h, zz + b), (x + b, h, zz + b), (x + b, h, zz - b), (x - b, h, zz - b)]
        for i in range(4):
            j = (i + 1) % 4
            r.face([lo[i], lo[j], hi[j], hi[i]], "stone", (1, 1, 1))
        r.face(hi, "stone", (1.0,) * 3)
        r.box((x - POST, x + POST), (h, top_ - BEAM + 0.002), (zz - POST, zz + POST), "wood", DARK, bev=0.005, skip="ud")
        # (its struts, out to the beam either way)
        if zz == FRONT_Z:
            for s in (-1, 1):
                if (x, s) in ((POSTS_X[0], -1), (POSTS_X[2], 1)):
                    continue
                r.T = turn("Z", s * -math.pi / 4, (x + s * (POST + 0.086), top_ - BEAM - 0.089, zz))
                r.box((-0.011, 0.011), (-0.125, 0.125), (-0.013, 0.013), "wood", DARK, skip="ud")
                r.T = Matrix.Identity(4)
    r.box((ROOF_X[0] + 0.02, ROOF_X[1] - 0.02), (top_ - BEAM, top_), (zz - 0.022, zz + 0.022), "wood", DARK, bev=0.004)
A = math.atan(FALL)
mid = (DRIP_Z + BACK_Z) / 2
NR = 10
for k in range(NR):
    x = ROOF_X[0] + 0.05 + (ROOF_X[1] - ROOF_X[0] - 0.10) * k / (NR - 1)
    r.T = turn("X", -A, (x, under(mid) - RAFT / 2, mid))
    L_ = (BACK_Z - DRIP_Z) / math.cos(A) / 2 - 0.012
    r.box((-0.0135, 0.0135), (-RAFT / 2, RAFT / 2), (-L_, L_), "wood", DARK)
r.T = Matrix.Identity(4)
for z in (DRIP_Z + 0.05, mid, BACK_Z - 0.05):
    r.T = turn("X", -A, ((ROOF_X[0] + ROOF_X[1]) / 2, under(z) + BAT / 2, z))
    hl = (ROOF_X[1] - ROOF_X[0]) / 2 - 0.006
    r.box((-hl, hl), (-BAT / 2, BAT / 2), (-0.012, 0.012), "wood", tuple(c * 1.15 for c in DARK))
# (a capping along the back edge and down both ends: the sheets' cut edges under it)
r.T = turn("X", -A, ((ROOF_X[0] + ROOF_X[1]) / 2, sheet_y(BACK_Z - 0.016) + 0.010, BACK_Z - 0.016))
hl = (ROOF_X[1] - ROOF_X[0]) / 2
r.box((-hl - 0.004, hl + 0.004), (-0.006, 0.010), (-0.020, 0.022), "copper", COPPER)
for s in (-1, 1):
    r.T = turn("X", -A, (s * (hl - 0.004) + (ROOF_X[0] + ROOF_X[1]) / 2, sheet_y(mid - 0.012), mid - 0.012))
    r.box((-0.009, 0.009), (-0.018, 0.0155), (-(BACK_Z - DRIP_Z) / math.cos(A) / 2 + 0.012, (BACK_Z - DRIP_Z) / math.cos(A) / 2 - 0.028), "copper", COPPER)
r.T = Matrix.Identity(4)
# (the rail the cardboard leans on, across the cardboard's bay; a lower one)
for y in (0.17, 0.43):
    r.box((POSTS_X[1] + POST - 0.002, POSTS_X[2] - POST + 0.002), (y, y + 0.045), (REAR_Z - 0.011, REAR_Z + 0.011), "wood", DARK, skip="lr")
# (the gutter: a half round of copper under the low edge, falling a little toward its far end, both its faces, its ends shut; its brackets)
GR, GZ, GX = 0.024, DRIP_Z - 0.010, (ROOF_X[0] - 0.006, ROOF_X[1] + 0.014)
gy = lambda x: DRIP_Y - AMP - 0.004 - 0.012 * (x - GX[0]) / (GX[1] - GX[0])
arc = [(GR * math.cos(math.pi * (1 + i / 6)), GR * math.sin(math.pi * (1 + i / 6))) for i in range(7)]
for i in range(6):
    (a, b), (c_, e) = arc[i], arc[i + 1]
    q = [(GX[0], gy(GX[0]) + b, GZ - a), (GX[0], gy(GX[0]) + e, GZ - c_), (GX[1], gy(GX[1]) + e, GZ - c_), (GX[1], gy(GX[1]) + b, GZ - a)]
    r.face(q[::-1], "copper", COPPER, smooth_=True, fit=True)
    n_ = 0.0022
    q = [(GX[0], gy(GX[0]) + b * 0.9, GZ - a * 0.9), (GX[0], gy(GX[0]) + e * 0.9, GZ - c_ * 0.9), (GX[1], gy(GX[1]) + e * 0.9, GZ - c_ * 0.9), (GX[1], gy(GX[1]) + b * 0.9, GZ - a * 0.9)]
    r.face(q, "copper", tuple(c * 0.55 for c in COPPER), smooth_=True, fit=True)
for s, x in ((-1, GX[0]), (1, GX[1])):
    ring = [(x, gy(x) + b, GZ - a) for a, b in arc]
    r.cap(ring[::-1] if s > 0 else ring, "copper", COPPER)
# (its rain chain: little cups on a line, down to a stone bowl of pebbles)
CX, CZ = POSTS_X[2] + 0.018, GZ
y1 = gy(CX) - GR
r.tube([(CX, y1 + 0.004, CZ), (CX, 0.03, CZ)], 0.0026, 4, "copper", COPPER)
NC = 10
for k in range(NC):
    y = y1 - 0.075 - k * (y1 - 0.075 - 0.10) / (NC - 1)
    r.lathe([(0.008, 0.0), (0.0195, 0.034), (0.004, 0.008)], 6, "copper", COPPER, at=(CX, y, CZ), sm=False, start=0.3 * (k % 2))
r.lathe([(0.052, 0.0), (0.070, 0.012), (0.074, 0.036), (0.062, 0.036), (0.058, 0.028)], 12, "stone", (0.92, 0.92, 0.9), at=(CX, 0, CZ))
ring = [(CX + 0.0585 * math.cos(2 * math.pi * i / 12), 0.028, CZ - 0.0585 * math.sin(2 * math.pi * i / 12)) for i in range(12)]
for i in range(1, 6):
    a, b, c_, e = ring[i], ring[(12 - i) % 12], ring[(12 - i - 1) % 12], ring[i + 1]
    uvq = lambda q: ((CELLS["pebble"][0] + 64 + (q[0] - CX) / 0.0585 * 58) / AW, (CELLS["pebble"][1] + 64 + (q[2] - CZ) / 0.0585 * 58) / AH)
    q = [b, c_, e, a] if i < 5 else [b, e, a]
    r.face(q[::-1], "pebble", (1, 1, 1), uv=[uvq(v) for v in q[::-1]])
r.face([ring[0], ring[1], ring[11]], "pebble", (1, 1, 1), uv=[uvq(v) for v in (ring[0], ring[1], ring[11])])
# (the board the sign's on, hung from the front beam on two irons)
(sx0, sx1), (sy0, sy1), sz = SIGN["x"], SIGN["y"], SIGN["z"]
r.box((sx0, sx1), (sy0, sy1), (sz - 0.011, sz + 0.011), "wood", (0.93, 0.80, 0.60), bev=0.004)
for x in (sx0 + 0.06, sx1 - 0.06):
    r.box((x - 0.004, x + 0.004), (sy1 - 0.004, under(FRONT_Z) - RAFT + 0.004 - BEAM + 0.003), (sz - 0.004, sz + 0.004), "white", (0.16, 0.15, 0.14), skip="ud")
parts.append(r.done())

# the sheets: waves across, down the fall; lighter along each crest
s = Piece("RoofSheet", SHEET, sd=41)
NW = 34
xs = [ROOF_X[0] + 0.006 + (ROOF_X[1] - ROOF_X[0] - 0.012) * i / (NW * 4) for i in range(NW * 4 + 1)]
wv = lambda i: AMP * (0, 1, 0, -1)[i % 4]
tone = lambda i: 0.80 + 0.20 * (wv(i) / AMP + 1) / 2
zs = (DRIP_Z, BACK_Z - 0.004)
for i in range(NW * 4):
    for za, zb_ in (zs,):
        q = [(xs[i], sheet_y(zb_) + wv(i), zb_), (xs[i + 1], sheet_y(zb_) + wv(i + 1), zb_), (xs[i + 1], sheet_y(za) + wv(i + 1), za), (xs[i], sheet_y(za) + wv(i), za)]
        g = [tone(i), tone(i + 1), tone(i + 1), tone(i)]
        s.face(q[::-1], "white", cols=[(min(1, v),) * 3 for v in g[::-1]], uv=[(0.5, 0.5)] * 4, smooth_=True)
parts.append(s.done())

# the words
at = Vector(((sx0 + sx1) / 2, -(sz - 0.0118), (sy0 + sy1) / 2))
words = LangDecalAtlas("RoofSignWords", ppm=1000, size=(640, 384), rough=0.9)
words.add_lang([lang_word("RoofSignWords", t, l, h, 0.47, "#3a2416", at, (math.pi / 2, 0, math.pi)) for t, l, h in (("紙箱回收區", "zh", 0.066), ("ダンボール回収", "ja", 0.058), ("CARDBOARD", "en", 0.056))])
words.finish()
parts.append(bpy.data.objects["RoofSignWords"])

root = bpy.data.objects.new("CardboardAreaRoot", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
n = {o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in parts}
print("CARDBOARDAREA_TRIS", sum(n.values()), n)
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "cardboardArea.glb"), os.path.join(PROJECT, "blender", "cardboardarea.blend"))
print("CARDBOARDAREA_DONE")
