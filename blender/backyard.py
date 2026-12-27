"""The yard behind the shop and the few things put before it (item 1976, the owner's 「將垃圾桶往後院移動，所以門前與門後的深度須拉高，並在後院追加
路燈，路燈電費不算本店，晚上會自動亮。」): what guestbar/backyard.tsx, guestbar/yardLamp.tsx and guestbar/frontGarden.tsx stand there.

backyard.glb (three's frame, y up, in the room floor's own units: 0.59 of them a metre of the people's; built at the size it's drawn):
- "BackDoorFrame" (the stock room's back door's frame, its origin the middle of the doorway at the floor's level on the line of the house's
  base, +z into the room: two posts, the head (鴨居) over the doorway and the sill (敷居) out to where the leaf stands open, two grooves cut down
  each (item 2018, doorrail.py), the sill's brackets, the boards over the head and a small canopy of corrugated sheet on two arms), "BackDoorLeaf" (the sliding leaf, its origin the middle
  of its foot: a framed door, planks below with a galvanised kick plate, six panes over a rail; its foot goes on 7.5 mm under that, down in the sill's groove),
  "BackDoorGlass" (its panes, both sides: a material of its own, lit from the room by night)
- "BackSteps" (the landing and its three treads in cast concrete with steel nosings, a galvanised handrail on the dumpster's side; the origin the
  door's), made for the plan's own measure (game/world/yard.ts's BACK_STEPS, SLAB_Y)
- "YardWallA", "YardWallB" (the low wall's two runs of concrete blocks, stack bonded, a few of them the openwork kind, coping stones over, their
  ends at the opening with a striped guard; each one's origin its left end's near foot, along +x)
- "StreetLamp" (the pole with its band, bolts, crossarm, insulators, transformer, the lamp's arm and enamel shade), "StreetLampGlass" (its globe,
  the origin its middle: a material of its own), "StreetPlate" (its number plate: the game's own picture), "StreetWire" (the service drop to the
  house's front end); the origin the pole's middle at the floor's level
- "YardHose", "YardBucket", "YardOnions", "YardShiso", "YardAloe" (by the tap: each its foot's middle)
- "GardenStones", "GardenNandina" (before the shop, where the bins stood: each its foot's middle)
Everything but the glass, the globe and the plate in one material ("YardAtlas"): one picture (its colours neutral, tinted in the points' own
colours, darker toward the ground) and one of its relief.

Run:
    blender -b --factory-startup --python blender/backyard.py -- <project path>
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402
from common import *  # noqa: E402,F403
from doorrail import rail_sheet, section, timber  # noqa: E402
from foliage import Foliage  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---- the plan's measures (src/game/world/yard.ts, tests/bdd/backyard.test.ts holds the two together)
SLAB = -0.449
CLEAR, POST, HEAD, TOP = 0.56, 0.03, 1.36, 1.41
LANDING, TREAD, NTREAD, STEPW, FROM = 0.45, 0.16, 3, 0.75, 0.02
WALL_IN = 0.0713          # the wall's inside face from the base's line
RUN_A, RUN_B, WALL_T, WALL_H = 1.4192, 3.8785, 0.09, 0.27
POLE_TOP, HEAD_AT = 2.7, (0.55, 1.95, 0.02)
EARTH = -0.462
# ---- the picture: 1024 square, PPU pixels to a unit where it's laid at its own scale
A = 1024
PPU = 512.0
CELLS = {  # x, y (from its foot), w, h in pixels
    "pole": (832, 0, 192, 1024), "wood": (0, 512, 256, 512), "conc": (256, 512, 256, 256), "block": (512, 512, 256, 256),
    "grunge": (256, 768, 256, 256), "zinc": (512, 768, 256, 256), "terra": (0, 256, 256, 256), "leaf": (256, 256, 128, 256),
    "styro": (384, 256, 128, 128), "hazard": (384, 384, 64, 128), "soil": (512, 256, 128, 128), "moss": (512, 384, 128, 128),
    "granite": (0, 0, 256, 256), "rail": (256, 0, 256, 256), "white": (768, 768, 64, 64),
}
rgb = np.full((A, A, 3), 0.5, np.float32)
hgt = np.zeros((A, A), np.float32)


def put(cell, col, h=None):
    x, y, w, hh = CELLS[cell]
    rgb[y:y + hh, x:x + w] = col[:hh, :w]
    if h is not None:
        hgt[y:y + hh, x:x + w] = h[:hh, :w]


def spots(size, n, r0, r1, soft=1.0):
    """`n` soft round spots scattered (tiling), 0..1"""
    out = np.zeros((size, size), np.float32)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    for _ in range(n):
        cx, cy = common.rng.random() * size, common.rng.random() * size
        r = r0 + (r1 - r0) * common.rng.random() ** 2
        dx = np.minimum(np.abs(xx - cx), size - np.abs(xx - cx))
        dy = np.minimum(np.abs(yy - cy), size - np.abs(yy - cy))
        out = np.maximum(out, np.clip((r - np.hypot(dx, dy)) / soft + 0.5, 0, 1))
    return out


# cast concrete: a pale warm grey, the trowel's broad cloud, fine pores, a few darker stains
seed(19760)
cl, fine = fbm(256, 3, 3, 5), fbm(256, 24, 24, 4)
pores = spots(256, 170, 0.45, 1.2)
c = mix((0.60, 0.59, 0.555), (0.70, 0.69, 0.65), smooth(0.25, 0.8, cl)) * (0.93 + 0.12 * fine)[..., None]
c = c * (1 - 0.2 * pores)[..., None]
c = c * (1 - 0.12 * smooth(0.62, 0.9, fbm(256, 5, 4, 4)))[..., None]
put("conc", c, 0.35 * fine + 0.2 * cl - 0.45 * pores)

# the blocks' faces, eight of them: a coarser, sandier grey each its own shade, its edges a little worn, rain's dark down from the top in some
seed(19761)
b = np.zeros((256, 256, 3), np.float32)
bh = np.zeros((256, 256), np.float32)
grit, clb = fbm(256, 40, 40, 3), fbm(256, 4, 6, 5)
pits = spots(256, 520, 0.45, 1.3)
shade = [0.96, 1.04, 0.9, 1.0, 1.07, 0.93, 1.02, 0.88]
yy, xx = np.mgrid[0:256, 0:256]
for k in range(8):
    bx, by = (k % 2) * 128, (k // 2) * 64
    s = np.s_[by:by + 64, bx:bx + 128]
    base = mix((0.55, 0.545, 0.52), (0.64, 0.63, 0.60), smooth(0.2, 0.85, clb[s]))
    v = shade[k] * (0.9 + 0.2 * grit[s])
    ux, uy = (xx[s] - bx) / 128.0, (yy[s] - by) / 64.0
    edge = np.minimum(np.minimum(ux, 1 - ux) * 2, np.minimum(uy, 1 - uy))
    v = v * (0.86 + 0.14 * smooth(0.0, 0.06, edge))
    drip = smooth(0.55, 0.95, fbm(256, 14, 2, 3)[s]) * smooth(0.0, 1.0, uy) * (0.24 if k % 3 == 0 else 0.1)
    b[s] = base * (v * (1 - drip) * (1 - 0.24 * pits[s]))[..., None]
    bh[s] = 0.5 * grit[s] - 0.5 * pits[s]
put("block", b, bh)

# the pole's: spun concrete, smooth, fine streaks down it, a joint line, the band of black and yellow at a child's height over its foot
seed(19762)
W, H = 192, 1024
st = np.repeat(fbm(256, 48, 1, 3)[:1, :W], H, 0) * 0.5 + np.tile(fbm(256, 20, 3, 4), (4, 1))[:H, :W] * 0.5
cloud = np.tile(fbm(256, 3, 2, 4), (4, 1))[:H, :W]
p = mix((0.57, 0.57, 0.55), (0.69, 0.685, 0.66), smooth(0.2, 0.85, st)) * (0.92 + 0.12 * cloud)[..., None]
vv = (np.arange(H) / H)[:, None] * np.ones((1, W))
uu = (np.arange(W) / W)[None, :] * np.ones((H, 1))
# (the picture's height is the pole's 3.17 from EARTH down a hand to its top: the band from 0.18 to 0.62 over the earth)
y_of = vv * 3.17 - 0.47
band = ((y_of > EARTH + 0.16) & (y_of < EARTH + 0.56)).astype(np.float32)
stripe = (np.mod((y_of - EARTH) / 0.1 + uu * 2.0, 1.0) < 0.5).astype(np.float32)
paint = mix((0.115, 0.115, 0.12), (0.83, 0.64, 0.12), stripe)
wear = smooth(0.7, 0.92, np.tile(fbm(256, 16, 16, 4), (4, 1))[:H, :W])
k = band * (1 - 0.75 * wear)
p = p * (1 - k[..., None]) + paint * (0.93 + 0.1 * st)[..., None] * k[..., None]
p = p * (1 - 0.35 * smooth(EARTH + 0.14, EARTH - 0.02, y_of))[..., None]
for y0 in (1.12, 1.9):
    p = p * (1 - 0.25 * np.exp(-((y_of - y0) / 0.006) ** 2))[..., None]
put("pole", p, 0.25 * st)

# old timber: a neutral mid brown-grey, its grain up it, darker lines, a check here and there (tinted to the frame's dark or the leaf's own)
seed(19763)
g1 = np.repeat(fbm(256, 34, 1, 3)[:1], 512, 0)
wav = np.tile(fbm(256, 3, 2, 4), (2, 1))
cols = (np.arange(256)[None, :] + (wav * 14)).astype(int) % 256
gr = np.take_along_axis(g1, cols, 1)
gf = np.tile(fbm(256, 64, 5, 3), (2, 1))
wd = mix((0.61, 0.58, 0.54), (0.81, 0.77, 0.715), smooth(0.1, 0.9, gr)) * (0.92 + 0.15 * gf)[..., None]
chk = smooth(0.985, 1.0, np.take_along_axis(np.repeat(vnoise(256, 60, 1)[:1], 512, 0), cols, 1)) * smooth(0.45, 0.7, np.tile(fbm(256, 2, 5, 2), (2, 1)))
put("wood", wd * (1 - 0.5 * chk)[..., None], 0.35 * gr + 0.2 * gf - 0.9 * chk)
# (the same timber as the back door's sill and head have it, a strip for each face of a groove: a rail_sheet's right half)
put("rail", rail_sheet(np.concatenate([(wd * (1 - 0.5 * chk)[..., None])[:256]] * 2, 1))[:, 256:])

# paint gone a little dull, near white: scratches, a cloud (tinted: the transformer's grey-green, the bucket's blue, the rail)
seed(19764)
n1, n2 = fbm(256, 4, 4, 5), fbm(256, 30, 30, 3)
put("grunge", mix((0.80, 0.80, 0.79), (0.95, 0.95, 0.94), smooth(0.2, 0.75, n1)) * (0.95 + 0.07 * n2)[..., None], 0.15 * n2)

# zinc: the spangle, each crystal its own grey
seed(19765)
pt = common.rng.random((620, 2)) * 256
tone = common.rng.random(620)
d = np.full((256, 256), 1e9, np.float32)
own = np.zeros((256, 256), np.float32)
for (px, py), t in zip(pt, tone):
    dx = np.minimum(np.abs(xx - px), 256 - np.abs(xx - px))
    dy = np.minimum(np.abs(yy - py), 256 - np.abs(yy - py))
    dd = np.hypot(dx * (0.8 + 0.4 * t), dy)
    own = np.where(dd < d, t, own)
    d = np.minimum(d, dd)
put("zinc", mix((0.69, 0.71, 0.72), (0.79, 0.81, 0.815), own) * (0.93 + 0.10 * n1)[..., None], 0.04 * own)

# clay turned on a wheel, near white: fine lines round it, a bloom of white lime low down
seed(19766)
ln = np.repeat(fbm(256, 1, 60, 3)[:, :1], 256, 1)
put("terra", mix((0.80, 0.78, 0.76), (0.96, 0.95, 0.93), 0.5 * ln + 0.5 * n1), 0.5 * ln)

# a leaf, near white (tinted): lighter down its midrib, fine veins off it
u = (np.arange(128) + 0.5) / 128
v = (np.arange(256) + 0.5) / 256
U, V = np.meshgrid(u, v)
rib = np.exp(-((U - 0.5) / 0.035) ** 2)
vein = 0.5 + 0.5 * np.cos((V * 9 + np.abs(U - 0.5) * 5) * 2 * math.pi)
lf = 0.78 + 0.1 * V + 0.16 * rib + 0.07 * smooth(0.8, 1.0, vein)
put("leaf", np.repeat(lf[..., None], 3, 2).astype(np.float32), 0.4 * rib)

# foam: white beads pressed together
seed(19767)
pt = common.rng.random((900, 2)) * 128
d1 = np.full((128, 128), 1e9, np.float32)
d2 = np.full((128, 128), 1e9, np.float32)
for px, py in pt:
    dd = np.hypot(np.minimum(np.abs(xx[:128, :128] - px), 128 - np.abs(xx[:128, :128] - px)), np.minimum(np.abs(yy[:128, :128] - py), 128 - np.abs(yy[:128, :128] - py)))
    d2 = np.minimum(d2, np.maximum(dd, d1))
    d1 = np.minimum(d1, dd)
seam = np.clip(1 - (d2 - d1) / 1.1, 0, 1)
put("styro", mix((0.945, 0.945, 0.935), (0.87, 0.87, 0.855), seam * 0.6) * (0.96 + 0.05 * fbm(128, 3, 3, 3))[..., None], -0.10 * seam)

# the guard's stripes
hz = (np.mod((yy[:128, :64] + xx[:128, :64]) / 32.0, 1.0) < 0.5).astype(np.float32)
put("hazard", mix((0.12, 0.12, 0.125), (0.86, 0.68, 0.12), hz) * (0.9 + 0.12 * n2[:128, :64])[..., None])

# potting soil; moss
seed(19768)
so = fbm(128, 12, 12, 4)
put("soil", mix((0.13, 0.09, 0.06), (0.30, 0.22, 0.15), smooth(0.2, 0.9, so)), so)
ms, mf = fbm(128, 5, 5, 4), fbm(128, 26, 26, 3)
put("moss", mix((0.17, 0.25, 0.09), (0.42, 0.52, 0.20), 0.45 * ms + 0.55 * mf), mf)

# granite left as it came out of the ground: mid grey, dark and light flecks, a stain
seed(19769)
gc, gg = fbm(256, 4, 4, 5), fbm(256, 48, 48, 2)
fl = spots(256, 900, 0.4, 1.1)
fd = spots(256, 900, 0.4, 1.0)
gn = mix((0.43, 0.43, 0.42), (0.61, 0.605, 0.585), smooth(0.2, 0.85, gc)) * (0.9 + 0.2 * gg)[..., None]
put("granite", gn * (1 - 0.22 * fd)[..., None] + 0.10 * fl[..., None], 0.5 * gg + 0.4 * gc)
put("white", np.full((64, 64, 3), 0.97, np.float32))

M = {
    "atlas": pbr("YardAtlas", (1, 1, 1), tex=image("yardatlas", rgb), nrm=image("yardrelief", to_normal(hgt, 1.1), data=True), rough=0.85),
    "glass": pbr("BackDoorPane", (0.92, 0.9, 0.84), rough=0.35),
    "globe": pbr("StreetGlobe", (0.96, 0.97, 0.94), rough=0.2),
    "plate": pbr("StreetPlatePic", (1, 1, 1), rough=0.5),
}


# =====================================================================
# faces, each laid on its cell at the picture's own scale, its corners' colours the tint and the dark toward the ground
# =====================================================================
def lin(c):
    """a colour as it's seen (sRGB) into the light it is (the points' colours are linear in the .glb)"""
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c)


def P(p):
    return Vector((p[0], -p[2], p[1]))


class Piece:
    """a mesh put together face by face (three's frame), one picture over it. `ao`: (foot, reach, dark): the dark near `foot`, gone `reach` up"""

    def __init__(self, name, mat="atlas", ao=None, seed_=1):
        self.name, self.mat, self.ao = name, M[mat], ao
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.float_color.new("Col")
        self.rnd = np.random.default_rng(seed_)
        self.smooth = []

    def shade(self, p, tint):
        k = 1.0
        if self.ao:
            foot, reach, dark = self.ao
            t = min(1.0, max(0.0, (p[1] - foot) / reach))
            k = dark + (1 - dark) * t * (2 - t)
        return tuple(c * k for c in tint)

    def face(self, pts, cell="white", tint=(1, 1, 1), rot=False, uv=None, smooth=False, cols=None, fit=False, at=None):
        """a face (its corners counter-clockwise from its front); laid on its cell from a place of its own there (`at` px: that place), its first edge
        along the picture (`rot`: up it); `fit`: over the whole cell"""
        f = self.bm.faces.new([self.bm.verts.new(P(p)) for p in pts])
        f.smooth = smooth
        a = [Vector(p) for p in pts]
        if uv is None:
            e = (a[1] - a[0])
            ex = e.normalized() if e.length > 1e-9 else Vector((1, 0, 0))
            nn = (a[1] - a[0]).cross(a[2] - a[0])
            if nn.length < 1e-12 and len(a) > 3:
                nn = (a[2] - a[0]).cross(a[3] - a[0])
            ey = nn.normalized().cross(ex) if nn.length > 1e-12 else Vector((0, 1, 0))
            q = [((p - a[0]).dot(ex), (p - a[0]).dot(ey)) for p in a]
            if rot:
                q = [(-y, x) for x, y in q]
            x0, y0 = min(c[0] for c in q), min(c[1] for c in q)
            w, h = max(c[0] for c in q) - x0, max(c[1] for c in q) - y0
            cx, cy, cw, ch = CELLS[cell]
            m = 3
            if fit:
                sx, sy, ox, oy = (cw - 2 * m) / max(w, 1e-6), (ch - 2 * m) / max(h, 1e-6), 0.0, 0.0
            else:
                sx = min(PPU, (cw - 2 * m) / max(w, 1e-6))
                sy = min(PPU, (ch - 2 * m) / max(h, 1e-6))
                ox = self.rnd.random() * (cw - 2 * m - w * sx) if at is None else at[0]
                oy = self.rnd.random() * (ch - 2 * m - h * sy) if at is None else at[1]
            uv = [((cx + m + ox + (c[0] - x0) * sx) / A, (cy + m + oy + (c[1] - y0) * sy) / A) for c in q]
        t = lin(tint)
        for i, lp in enumerate(f.loops):
            lp[self.uv].uv = uv[i]
            lp[self.col] = (*self.shade(pts[i], cols[i] if cols else t), 1.0)
        return f

    def box(self, x0, x1, y0, y1, z0, z1, cell="grunge", tint=(1, 1, 1), bev=0.0, skip="", rot=None):
        """a box, its edges cut off `bev`; `skip`: faces nobody sees (of l r d u b f: -x +x -y +y -z +z); wood's grain along its length (rot)"""
        b = bev
        L = (x1 - x0, y1 - y0, z1 - z0)
        long = L.index(max(L))
        X0, X1, Y0, Y1, Z0, Z1 = x0 + b, x1 - b, y0 + b, y1 - b, z0 + b, z1 - b
        sides = {
            "f": ([(X0, Y0, z1), (X1, Y0, z1), (X1, Y1, z1), (X0, Y1, z1)], long == 0),
            "b": ([(X1, Y0, z0), (X0, Y0, z0), (X0, Y1, z0), (X1, Y1, z0)], long == 0),
            "r": ([(x1, Y0, Z1), (x1, Y0, Z0), (x1, Y1, Z0), (x1, Y1, Z1)], long == 2),
            "l": ([(x0, Y0, Z0), (x0, Y0, Z1), (x0, Y1, Z1), (x0, Y1, Z0)], long == 2),
            "u": ([(X0, y1, Z1), (X1, y1, Z1), (X1, y1, Z0), (X0, y1, Z0)], long == 0),
            "d": ([(X0, y0, Z0), (X1, y0, Z0), (X1, y0, Z1), (X0, y0, Z1)], long == 0),
        }
        wood = cell == "wood"
        for k, (pts, along) in sides.items():
            if k not in skip:
                self.face(pts, cell, tint, rot=(along if wood else False) if rot is None else rot)
        if b <= 0:
            return
        lit = tuple(min(1.0, c * 1.08) for c in tint)
        E = [
            ("fu", [(X0, Y1, z1), (X1, Y1, z1), (X1, y1, Z1), (X0, y1, Z1)]), ("bu", [(X1, Y1, z0), (X0, Y1, z0), (X0, y1, Z0), (X1, y1, Z0)]),
            ("fd", [(X0, y0, Z1), (X1, y0, Z1), (X1, Y0, z1), (X0, Y0, z1)]), ("bd", [(X1, y0, Z0), (X0, y0, Z0), (X0, Y0, z0), (X1, Y0, z0)]),
            ("fr", [(X1, Y0, z1), (x1, Y0, Z1), (x1, Y1, Z1), (X1, Y1, z1)]), ("fl", [(x0, Y0, Z1), (X0, Y0, z1), (X0, Y1, z1), (x0, Y1, Z1)]),
            ("br", [(x1, Y0, Z0), (X1, Y0, z0), (X1, Y1, z0), (x1, Y1, Z0)]), ("bl", [(X0, Y0, z0), (x0, Y0, Z0), (x0, Y1, Z0), (X0, Y1, z0)]),
            ("ur", [(x1, Y1, Z1), (x1, Y1, Z0), (X1, y1, Z0), (X1, y1, Z1)]), ("ul", [(x0, Y1, Z0), (x0, Y1, Z1), (X0, y1, Z1), (X0, y1, Z0)]),
        ]
        for k, pts in E:
            if not (set(k) & set(skip)):
                self.face(pts, cell, lit, rot=wood and abs(pts[1][1] - pts[0][1]) < 1e-9 and long in (0, 2))
        for sx, sz, key in ((1, 1, "fur"), (1, -1, "bur"), (-1, 1, "ful"), (-1, -1, "bul")):
            if set(key) & set(skip):
                continue
            px, pX, pz, pZ = (x1, X1, z1, Z1) if (sx, sz) == (1, 1) else (x1, X1, z0, Z0) if (sx, sz) == (1, -1) else (x0, X0, z1, Z1) if (sx, sz) == (-1, 1) else (x0, X0, z0, Z0)
            tri = [(pX, Y1, pz), (px, Y1, pZ), (pX, y1, pZ)]
            self.face(tri if sx * sz > 0 else [tri[1], tri[0], tri[2]], cell, lit)

    def rail(self, outline, x0, x1, tint, caps=(True, True)):
        """a sliding door's timber, grooved, along x from `x0` to `x1` (doorrail.py: `outline` across it in z, all its kinds the sheet's strips)"""
        cx, cy, cw, ch = CELLS["rail"]
        for f_ in timber(self.bm, self.uv, outline, x0, x1, lambda z, y, x: P((x, y, z)), tile=1.0, caps=caps):
            for lp in f_.loops:
                u, x = lp[self.uv].uv[0], lp.vert.co.x
                lp[self.uv].uv = ((cx + (2 * u - 1) * cw) / A, (cy + 3 + (x - x0) / (x1 - x0) * (ch - 6)) / A)
                lp[self.col] = (*lin(tint), 1.0)

    def ring(self, c, r, n, axis="y", start=0.0, ry=None):
        """n points round `c`, counter-clockwise seen from the axis's far end"""
        out = []
        for i in range(n):
            a = start + 2 * math.pi * i / n
            u, w = r * math.cos(a), (ry or r) * math.sin(a)
            out.append((c[0] + u, c[1], c[2] - w) if axis == "y" else (c[0], c[1] + u, c[2] + w) if axis == "x" else (c[0] + u, c[1] + w, c[2]))
        return out

    def cap(self, ring, cell, tint):
        """an end shut with a ladder (never a fan); the ring counter-clockwise from outside"""
        n = len(ring)
        lo, hi = 1, n - 1
        self.face([ring[0], ring[1], ring[n - 1]], cell, tint)
        while hi - lo > 2:
            self.face([ring[lo], ring[lo + 1], ring[hi - 1], ring[hi]], cell, tint)
            lo, hi = lo + 1, hi - 1
        if hi - lo == 2:
            self.face([ring[lo], ring[lo + 1], ring[hi]], cell, tint)

    def lathe(self, prof, segs, cell, tint, at=(0, 0, 0), axis="y", cap0=False, cap1=False, sm=True, vspan=None, tints=None, wrap=1.0):
        """turned about an axis through `at`: `prof` (radius, along) from one end; the cell once round it (`wrap` of it), `vspan` (v0, v1 of the cell)"""
        n = len(prof)
        rings = []
        for r, t in prof:
            c = (at[0], at[1] + t, at[2]) if axis == "y" else (at[0] + t, at[1], at[2]) if axis == "x" else (at[0], at[1], at[2] + t)
            rings.append(self.ring(c, max(r, 1e-5), segs, axis))
        ln = [0.0]
        for k in range(1, n):
            ln.append(ln[-1] + math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]))
        cx, cy, cw, ch = CELLS[cell]
        v0, v1 = vspan if vspan else (0.02, min(0.98, 0.02 + ln[-1] * PPU / ch))
        u0 = self.rnd.random() * (1 - wrap)
        for k in range(n - 1):
            if prof[k][0] < 1e-4 and prof[k + 1][0] < 1e-4:
                continue
            va, vb = v0 + (v1 - v0) * ln[k] / max(ln[-1], 1e-6), v0 + (v1 - v0) * ln[k + 1] / max(ln[-1], 1e-6)
            ta, tb = (tints[k], tints[k + 1]) if tints else (tint, tint)
            for i in range(segs):
                j = (i + 1) % segs
                ua, ub = u0 + wrap * i / segs, u0 + wrap * (i + 1) / segs
                pts = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]]
                uv = [(ua, va), (ub, va), (ub, vb), (ua, vb)]
                cs = [ta, ta, tb, tb]
                if prof[k][0] < 1e-4:
                    pts, uv, cs = [pts[0], pts[2], pts[3]], [uv[0], uv[2], uv[3]], [cs[0], cs[2], cs[3]]
                elif prof[k + 1][0] < 1e-4:
                    pts, uv, cs = pts[:3], uv[:3], cs[:3]
                # (along x: the ring runs the other way about it)
                uv = [((cx + 2 + q * (cw - 4)) / A, (cy + 2 + w * (ch - 4)) / A) for q, w in uv]
                self.face(pts, cell, tint, uv=uv, smooth=sm, cols=[lin(q) for q in cs])
        if cap0:
            self.cap(rings[0][::-1], cell, tints[0] if tints else tint)
        if cap1:
            self.cap(rings[-1], cell, tints[-1] if tints else tint)

    def tube(self, path, r, segs, cell, tint, caps=True, sm=True, tints=None):
        """a round bar along a path of points; `r` one radius or one a point"""
        pts = [Vector(p) for p in path]
        n = len(pts)
        rr = r if isinstance(r, (list, tuple)) else [r] * n
        up = Vector((0, 1, 0))
        d0 = (pts[1] - pts[0]).normalized()
        if abs(d0.dot(up)) > 0.95:
            up = Vector((1, 0, 0))
        rings = []
        s = d0.cross(up).normalized()
        for k in range(n):
            d = (pts[min(n - 1, k + 1)] - pts[max(0, k - 1)]).normalized()
            s = (s - d * s.dot(d)).normalized()
            t = s.cross(d)
            rings.append([tuple(pts[k] + s * (math.cos(2 * math.pi * i / segs) * rr[k]) + t * (math.sin(2 * math.pi * i / segs) * rr[k])) for i in range(segs)])
        cx, cy, cw, ch = CELLS[cell]
        ln = 0.0
        for k in range(n - 1):
            step = (pts[k + 1] - pts[k]).length
            a0, a1 = (ln * PPU) % (ch * 0.5), 0
            a1 = a0 + min(step * PPU, ch * 0.45)
            ln += step
            for i in range(segs):
                j = (i + 1) % segs
                uv = [((cx + 4 + 40 * q / segs) / A, (cy + 4 + w) / A) for q, w in ((i, a0), (i + 1, a0), (i + 1, a1), (i, a1))]
                cs = [lin(tints[k])] * 2 + [lin(tints[k + 1])] * 2 if tints else None
                self.face([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]][::-1], cell, tint, uv=uv[::-1], smooth=sm, cols=cs[::-1] if cs else None)
        if caps:
            self.cap(rings[0], cell, tint)
            self.cap(rings[-1][::-1], cell, tint)

    def blade(self, root, tip, width, bend, cell, tint, tipt=None, segs=2, up=(0, 1, 0)):
        """a leaf from `root` to `tip`, `width` at its widest, its middle lifted `bend`; both its sides"""
        a, b_ = Vector(root), Vector(tip)
        d = (b_ - a)
        s = d.cross(Vector(up))
        s = s.normalized() if s.length > 1e-6 else Vector((1, 0, 0))
        nrm = s.cross(d).normalized()
        rows = []
        for k in range(segs + 1):
            t = k / segs
            w = width * (0.35 if k == 0 else 0.0 if k == segs else math.sin(math.pi * (0.25 + 0.6 * t)))
            m = a + d * t + nrm * (bend * math.sin(math.pi * t) * d.length)
            rows.append((m - s * w / 2, m + s * w / 2, t))
        cx, cy, cw, ch = CELLS[cell]
        tt = tipt or tint
        for k in range(segs):
            (l0, r0, t0), (l1, r1, t1) = rows[k], rows[k + 1]
            c0 = lin(tuple(tint[i] + (tt[i] - tint[i]) * t0 for i in range(3)))
            c1 = lin(tuple(tint[i] + (tt[i] - tint[i]) * t1 for i in range(3)))
            end = k == segs - 1
            pts = [tuple(l0), tuple(r0), tuple((l1 + r1) / 2)] if end else [tuple(l0), tuple(r0), tuple(r1), tuple(l1)]
            uv = [(0.12, t0), (0.88, t0), (0.5, t1)] if end else [(0.12, t0), (0.88, t0), (0.88, t1), (0.12, t1)]
            uv = [((cx + 3 + q * (cw - 6)) / A, (cy + 3 + w * (ch - 6)) / A) for q, w in uv]
            cs = [c0, c0, c1] if end else [c0, c0, c1, c1]
            self.face(pts, cell, uv=uv, cols=cs, smooth=True)
            self.face(pts[::-1], cell, uv=uv[::-1], cols=[tuple(q * 0.8 for q in c) for c in cs[::-1]], smooth=True)

    def rock(self, at, size, sd, cell="granite", tint=(1, 1, 1), moss=0.0, sub=2):
        """a boulder set in the ground: an icosphere knocked about, flat of foot; moss over its top"""
        tmp = bmesh.new()
        bmesh.ops.create_icosphere(tmp, subdivisions=sub, radius=1.0)
        off = Vector((sd * 7.3, sd * 3.1, sd * 5.7))
        for v in tmp.verts:
            q = v.co.copy()
            k = 1 + 0.26 * noise.noise(q * 0.9 + off) + 0.12 * noise.noise(q * 2.1 + off)
            v.co = Vector((q.x * size[0] * k, q.y * size[2] * k, max(-0.25, q.z) * size[1] * k))
        tmp.normal_update()
        cx, cy, cw, ch = CELLS[cell]

        def film(v):
            """how much moss at a point: over what looks up and toward the shade (-z), in patches"""
            if moss <= 0:
                return 0.0
            n_ = v.normal
            k = (n_.z * 0.9 + n_.y * 0.25 - (0.72 - 0.35 * moss)) * 2.6 + 1.1 * noise.noise(v.co * 11 + off)
            return max(0.0, min(1.0, k))
        for f in tmp.faces:
            if all(v.co.z < -0.02 for v in f.verts):
                continue
            pts = [(at[0] + v.co.x, at[1] + v.co.z, at[2] - v.co.y) for v in f.verts]
            cs = []
            for v in f.verts:
                k = film(v)
                cs.append(lin(tuple(tint[i] * (1 - k) + (0.62, 0.78, 0.30)[i] * k for i in range(3))))
            ax = 0 if abs(f.normal.x) > max(abs(f.normal.y), abs(f.normal.z)) else 1 if abs(f.normal.y) > abs(f.normal.z) else 2
            pl = [((v.co.y, v.co.z) if ax == 0 else (v.co.x, v.co.z) if ax == 1 else (v.co.x, v.co.y)) for v in f.verts]
            X, Y, Wd, Hh = cx, cy, cw, ch
            K = 1.9
            uv = [((X + Wd * (0.5 + max(-0.48, min(0.48, K * u)))) / A, (Y + Hh * (0.5 + max(-0.48, min(0.48, K * w)))) / A) for u, w in pl]
            self.face(pts, cell, tint, uv=uv, smooth=True, cols=cs)
        tmp.free()

    def done(self, weld=True, sharp=None):
        if weld:
            bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts[:], dist=1e-5)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        me.materials.append(self.mat)
        if sharp:
            me.set_sharp_from_angle(angle=math.radians(sharp))
        return o


DARK = (0.36, 0.235, 0.15)      # the shop's own frame's dark timber
LEAF = (0.60, 0.42, 0.27)       # the leaf's older, paler cedar
ZINC = (0.92, 0.94, 0.95)
CONC = (1.0, 0.99, 0.96)
parts = []

# =====================================================================
# the back door
# =====================================================================
hc = CLEAR / 2
# the leaf: how wide, high and thick, its middle shut and how far it slides (backyard.tsx's, yard.ts's door.slide), where it runs out from the base and
# how high it stands (backyard.tsx's RAIL); its foot, under its origin
LW, LH, LT = CLEAR + 0.03, 1.372, 0.026
LEAF_AT, SLIDE, LEAF_Z, LEAF_Y = 0.0, CLEAR + POST, -0.054, 0.0105
LEAF_TOP, FOOT = LEAF_Y + LH, 0.003 - LEAF_Y
f = Piece("BackDoorFrame", seed_=3)
# its posts: through the wall, 6 mm proud of its inside face; on up outside to carry the canopy
for s in (-1, 1):
    a, b_ = (hc, hc + POST) if s > 0 else (-hc - POST, -hc)
    f.box(a, b_, 0.0, TOP, -0.032, WALL_IN + 0.006, "wood", DARK, bev=0.004, skip="d")
    f.box(a, b_, TOP - 0.002, 1.56, -0.032, 0.022, "wood", DARK, bev=0.004, skip="d")
# the head between them
f.box(-hc - 0.001, hc + 0.001, HEAD, TOP, -0.031, WALL_IN + 0.005, "wood", DARK, skip="lr")
# (item 2018, the owner's 「目前的拉門滑軌不太像」 with a photo of a real head from under: the beam with a black line for its groove, the zinc rail and
# the leaf's two wheels are gone.) Outside it what the leaf runs in, of the leaf's own cedar: the head over the doorway and 11 cm on past its post, no
# further over the wall; the sill, out over the plinth's top, as long as the leaf's run, a piece across each end. In each a groove for the leaf,
# 1.5 mm clear of it each side, and before it a narrow one, a screen door's (網戸)
GX1 = LEAF_AT + SLIDE + LW / 2 + 0.030
CUTS = [(-0.0885, -0.0745), (LEAF_Z - LT / 2 - 0.0015, LEAF_Z + LT / 2 + 0.0015)]
f.rail(section(-0.094, -0.0312, CUTS, HEAD, LEAF_TOP + 0.003, TOP + 0.004, bevel=0.003, deep=True, whole=True, skin="lip"), -hc - POST - 0.005, hc + POST + 0.11, LEAF)
# the threshold across the doorway between the posts, and before it the sill
f.box(-hc, hc, -0.004, 0.012, -0.030, WALL_IN + 0.004, "wood", DARK, skip="lrd")
f.rail(section(-0.094, -0.0295, CUTS, 0.007, 0.0015, -0.022, bevel=0.003, whole=True, skin="lip"), -LW / 2 - 0.014, GX1 - 0.016, LEAF, caps=(False, False))
for a, b_ in ((-LW / 2 - 0.030, -LW / 2 - 0.004), (GX1 - 0.026, GX1)):
    f.box(a, b_, -0.023, 0.013, -0.0955, -0.031, "wood", LEAF, bev=0.002)
for x in (0.5, GX1 - 0.1):
    f.box(x, x + 0.03, -0.10, -0.021, -0.05, -0.032, "zinc", (0.6, 0.62, 0.63), skip="u")
    f.box(x, x + 0.03, -0.036, -0.021, -0.088, -0.05, "zinc", (0.6, 0.62, 0.63), skip="uf")
# the boards over the head, to the canopy's beam
for k in range(5):
    x0 = -hc - 0.0 + k * CLEAR / 5
    f.box(x0 + 0.0015, x0 + CLEAR / 5 - 0.0015, TOP - 0.01, 1.535, -0.018, -0.004, "wood", (0.33, 0.215, 0.14), skip="ud", rot=False)
f.box(-0.40, 0.40, 1.53, 1.565, -0.05, 0.012, "wood", DARK, bev=0.004)
# the canopy: two arms with a strut each, a beam across their ends, the sheet over them (its waves run down it), a flashing along the wall
YB, YF, ZB, ZF = 1.585, 1.475, 0.0, -0.52
for x in (-0.30, 0.30):
    f.tube([(x, 1.545, -0.03), (x, 1.462, -0.44)], 0.0125, 6, "wood", DARK, sm=False)
    # (its foot on the front of the sliding door's head (item 2018): it stood on the post under that, right across the leaf's way, its panes through it)
    f.tube([(x, (HEAD + TOP) / 2 + 0.002, -0.091), (x, 1.486, -0.30)], 0.0105, 6, "wood", DARK, sm=False)
f.box(-0.415, 0.415, 1.452, 1.474, -0.47, -0.444, "wood", DARK, bev=0.003)
NW, half = 13, 0.45
xs = [(-half + 2 * half * i / (NW * 4)) for i in range(NW * 4 + 1)]
wave = lambda i: 0.0085 * (0, 1, 0, -1)[i % 4]
SHEET = (0.70, 0.74, 0.74)
for i in range(NW * 4):
    (xa, ya), (xb, yb) = (xs[i], wave(i)), (xs[i + 1], wave(i + 1))
    q = [(xa, YF + ya, ZF), (xb, YF + yb, ZF), (xb, YB + yb, ZB), (xa, YB + ya, ZB)]
    k = 0.9 + 0.1 * (wave(i) + wave(i + 1)) / 0.0085
    t = tuple(c * k for c in SHEET)
    f.face(q[::-1], "zinc", t, rot=True)
    f.face([(p[0], p[1] - 0.002, p[2]) for p in q], "zinc", tuple(c * 0.55 for c in SHEET), rot=True)
f.box(-0.452, 0.452, YB + 0.001, YB + 0.022, -0.05, 0.0, "zinc", (0.55, 0.57, 0.57), bev=0.003, rot=True)
parts.append(f.done())

l_ = Piece("BackDoorLeaf", seed_=5)
z0, z1 = -LT / 2, LT / 2
ST = 0.052
for s in (-1, 1):
    a, b_ = (LW / 2 - ST, LW / 2) if s > 0 else (-LW / 2, -LW / 2 + ST)
    l_.box(a, b_, FOOT, LH, z0, z1, "wood", LEAF, bev=0.003, skip="u")
RAILS = [(FOOT, 0.095), (0.640, 0.694), (LH - 0.055, LH)]
for y0, y1 in RAILS:
    l_.box(-LW / 2 + ST, LW / 2 - ST, y0, y1, z0 + 0.001, z1 - 0.001, "wood", LEAF, bev=0.002, skip="lr")
# the planks below, three of them, set back; the kick plate over their foot and the rail's, outside and in, its screws
pw = (LW - 2 * ST) / 3
for k in range(3):
    xa = -LW / 2 + ST + k * pw
    t = tuple(c * (0.93, 1.03, 0.97)[k] for c in LEAF)
    l_.box(xa + 0.001, xa + pw - 0.001, 0.093, 0.642, z0 + 0.007, z1 - 0.007, "wood", t, skip="lrud", rot=False)
# (their tongues, dark in the joints: a sheet down the middle, or the lamp in the stock room, and the pointer, went through between them)
l_.box(-LW / 2 + ST - 0.002, LW / 2 - ST + 0.002, 0.093, 0.642, -0.001, 0.001, "wood", tuple(c * 0.4 for c in LEAF), skip="lrud", rot=False)
for s in (-1, 1):
    z = z0 - 0.0016 if s < 0 else z1 + 0.0016
    l_.box(-LW / 2 + 0.010, LW / 2 - 0.010, 0.020, 0.205, min(z, s * (LT / 2 - 0.001)), max(z, s * (LT / 2 - 0.001)), "zinc", (0.80, 0.82, 0.83), skip="f" if s < 0 else "b", rot=False)
    for x in (-0.262, 0.0, 0.262):
        for y in (0.035, 0.19):
            c = l_.ring((x, y, z + s * 0.0012), 0.0042, 6, "z")
            l_.cap(c if s > 0 else c[::-1], "zinc", (0.5, 0.51, 0.52))
# the panes' bars: a middle upright, two across
gx0, gx1, gy0, gy1 = -LW / 2 + ST, LW / 2 - ST, RAILS[1][1], RAILS[2][0]
l_.box(-0.0075, 0.0075, gy0, gy1, z0 + 0.004, z1 - 0.004, "wood", LEAF, skip="ud")
for k in (1, 2):
    y = gy0 + (gy1 - gy0) * k / 3
    l_.box(gx0, gx1, y - 0.0075, y + 0.0075, z0 + 0.0045, z1 - 0.0045, "wood", LEAF, skip="lr")
# the pulls: a steel cup let into each face at the edge that's drawn back (its -x one)
for s in (-1, 1):
    z = s * (LT / 2)
    cx_, cy_ = -LW / 2 + ST / 2, 0.60
    rim = [(cx_ + 0.013 * math.cos(2 * math.pi * i / 14), cy_ + 0.036 * math.sin(2 * math.pi * i / 14)) for i in range(14)]
    inn = [(cx_ + 0.0085 * math.cos(2 * math.pi * i / 14), cy_ + 0.030 * math.sin(2 * math.pi * i / 14)) for i in range(14)]
    for i in range(14):
        j = (i + 1) % 14
        q = [(*rim[i], z + s * 0.0004), (*rim[j], z + s * 0.0004), (*inn[j], z + s * 0.002), (*inn[i], z + s * 0.002)]
        l_.face(q if s > 0 else q[::-1], "zinc", (0.78, 0.76, 0.70))
    c = [(*p, z + s * 0.0006) for p in inn]
    l_.cap(c if s > 0 else c[::-1], "white", (0.09, 0.085, 0.08))
parts.append(l_.done())
gl = Piece("BackDoorGlass", mat="glass", seed_=6)
for s in (-1, 1):
    z = s * 0.0025
    for i in range(2):
        for j in range(3):
            xa, xb = (gx0, -0.0075) if i == 0 else (0.0075, gx1)
            ya, yb = gy0 + (gy1 - gy0) * j / 3 + (0.0075 if j else 0), gy0 + (gy1 - gy0) * (j + 1) / 3 - (0.0075 if j < 2 else 0)
            q = [(xa, ya, z), (xb, ya, z), (xb, yb, z), (xa, yb, z)]
            uv = [((p[0] - gx0) / (gx1 - gx0), (p[1] - gy0) / (gy1 - gy0)) for p in q]
            gl.face(q if s > 0 else q[::-1], uv=uv if s > 0 else uv[::-1])
parts.append(gl.done())

# =====================================================================
# the steps
# =====================================================================
s_ = Piece("BackSteps", ao=(SLAB, 0.09, 0.62), seed_=7)
edges = [-FROM - LANDING - TREAD * k for k in range(NTREAD + 1)]
ys = [SLAB * k / (NTREAD + 1) for k in range(NTREAD + 2)]
hw = STEPW / 2
ch = 0.007
zb = -FROM
for k, ze in enumerate(edges):
    y, yn = ys[k], ys[k + 1]
    # (the tread; the last 2.2 cm of it the steel nosing's)
    zn = ze + 0.024
    s_.face([(-hw, y, zb), (hw, y, zb), (hw, y, zn), (-hw, y, zn)], "conc", CONC, fit=(k == 0))
    s_.face([(-hw, y, zn), (hw, y, zn), (hw, y, ze + ch), (-hw, y, ze + ch)], "zinc", (0.62, 0.64, 0.64), rot=False)
    s_.face([(-hw, y, ze + ch), (hw, y, ze + ch), (hw, y - ch, ze), (-hw, y - ch, ze)], "zinc", (0.8, 0.82, 0.82))
    s_.face([(hw, yn, ze), (-hw, yn, ze), (-hw, y - ch, ze), (hw, y - ch, ze)], "conc", (0.88, 0.87, 0.84))
    for s in (-1, 1):
        q = [(s * hw, SLAB, zb), (s * hw, SLAB, ze), (s * hw, y - ch, ze), (s * hw, y, ze + ch), (s * hw, y, zb)]
        s_.face(q if s > 0 else q[::-1], "conc", (0.9, 0.89, 0.86), at=(0, 0) if zb - ze > 0.45 else None)
    zb = ze
# the handrail: two posts on the landing, one at the foot; the rail level along the landing, then down with the steps, its end turned down
RX, RR = hw - 0.026, 0.0105
top = 0.50
pts = [(RX, top, -0.075), (RX, top, edges[0] + 0.02), (RX, top - 0.012, edges[0] - 0.02), (RX, SLAB + top + 0.055, edges[-1] - 0.0), (RX, SLAB + top + 0.02, edges[-1] - 0.045), (RX, SLAB + top - 0.05, edges[-1] - 0.055)]
s_.tube(pts, RR, 8, "zinc", ZINC)
for z, yt, yb in ((-0.085, top, 0.0), (edges[0] + 0.03, top, 0.0), (edges[-1] + 0.03, SLAB + top + 0.085, ys[3])):
    s_.tube([(RX, yb - 0.002, z), (RX, yt - 0.004, z)], 0.0095, 8, "zinc", ZINC, caps=False)
    s_.lathe([(0.021, 0.0), (0.021, 0.005), (0.011, 0.0075)], 10, "zinc", (0.75, 0.77, 0.78), at=(RX, yb, z), sm=False)
s_.tube([(RX, 0.25, -0.085), (RX, 0.25, edges[0] + 0.03)], 0.0075, 6, "zinc", ZINC, caps=False)
parts.append(s_.done(sharp=40))


# =====================================================================
# the low wall
# =====================================================================
def wall(name, length, open_at, guard, sd):
    """a run of it from x 0 to `length`, its near face z 0 (toward the house), its far one -WALL_T; foot at y 0: two courses and the coping. `open_at`:
    the upper course's openwork blocks; `guard`: which end has the striped guard"""
    w = Piece(name, ao=(0.0, 0.11, 0.6), seed_=sd)
    n = max(1, round(length / 0.2425))
    bl, cap_h = length / n, 0.032
    bh = (WALL_H - cap_h) / 2
    J, C = 0.0028, 0.0055                 # half the joint, the arris
    zf, zk = 0.0, -WALL_T
    # (the mortar's own body behind the joints, 5.5 mm in from the blocks' faces)
    skipx = set(open_at)
    run0 = 0
    spans = []
    for i in range(n + 1):
        if i == n or i in skipx:
            if i > run0:
                spans.append((run0 * bl, i * bl))
            run0 = i + 1
    mort = (0.74, 0.73, 0.70)
    w.box(0.004, length - 0.004, 0.0, bh, zk + C, zf - C, "conc", mort, skip="ud")
    for a, b_ in spans:
        w.box(a + (0.004 if a == 0 else 0), b_ - (0.004 if b_ >= length - 1e-6 else 0), bh, 2 * bh, zk + C, zf - C, "conc", mort, skip="ud")
    for r in range(2):
        for i in range(n):
            x0, x1, y0, y1 = i * bl + J, (i + 1) * bl - J, r * bh + J, (r + 1) * bh - J
            v = int(w.rnd.integers(0, 8))
            at = ((v % 2) * 128, (v // 2) * 64)
            tone = 0.93 + 0.14 * w.rnd.random()
            tint = (tone, tone * 0.995, tone * 0.98)
            if r == 1 and i in skipx:
                # (the openwork kind (透かしブロック): its frame round three upright slots, seen through)
                fr_, bar = 0.016, 0.018
                cells = 3
                iw = (x1 - x0 - 2 * fr_ - (cells - 1) * bar) / cells
                xs_ = [x0] + [q for c_ in range(cells) for q in (x0 + fr_ + c_ * (iw + bar), x0 + fr_ + c_ * (iw + bar) + iw)] + [x1]
                yi0, yi1 = y0 + fr_, y1 - fr_
                for z, sgn in ((zf, 1), (zk, -1)):
                    def Q(xa, xb, ya, yb, tt=tint):
                        q = [(xa, ya, z), (xb, ya, z), (xb, yb, z), (xa, yb, z)]
                        w.face(q if sgn > 0 else q[::-1], "block", tt)
                    Q(x0, x1, y0, yi0)
                    Q(x0, x1, yi1, y1)
                    for c_ in range(cells + 1):
                        Q(xs_[2 * c_], xs_[2 * c_ + 1], yi0, yi1)
                dk = tuple(c_ * 0.6 for c_ in tint)
                for c_ in range(cells):
                    xa, xb = xs_[2 * c_ + 1], xs_[2 * c_ + 2]
                    w.face([(xa, yi0, zf), (xb, yi0, zf), (xb, yi0, zk), (xa, yi0, zk)], "block", tint)
                    w.face([(xa, yi1, zk), (xb, yi1, zk), (xb, yi1, zf), (xa, yi1, zf)], "block", dk)
                    w.face([(xa, yi0, zk), (xa, yi1, zk), (xa, yi1, zf), (xa, yi0, zf)][::-1], "block", dk)
                    w.face([(xb, yi0, zk), (xb, yi1, zk), (xb, yi1, zf), (xb, yi0, zf)], "block", dk)
                continue
            for z, sgn in ((zf, 1), (zk, -1)):
                zi = z - sgn * C
                q = [(x0 + C, y0 + C, z), (x1 - C, y0 + C, z), (x1 - C, y1 - C, z), (x0 + C, y1 - C, z)]
                e = [(x0, y0, zi), (x1, y0, zi), (x1, y1, zi), (x0, y1, zi)]
                w.face(q if sgn > 0 else [q[1], q[0], q[3], q[2]], "block", tint, at=at)
                for a_, b2 in ((0, 1), (1, 2), (2, 3), (3, 0)):
                    k_ = (0.72, 0.9, 1.1, 0.9)[a_]
                    t2 = tuple(min(1.0, c_ * k_) for c_ in tint)
                    g_ = [e[a_], e[b2], q[b2], q[a_]]
                    w.face(g_ if sgn > 0 else g_[::-1], "block", t2)
    # its ends: the last blocks' own ends
    for x, sgn in ((0.0, -1), (length, 1)):
        for r in range(2):
            q = [(x, r * bh + J, zf - C), (x, r * bh + J, zk + C), (x, (r + 1) * bh - J, zk + C), (x, (r + 1) * bh - J, zf - C)]
            w.face(q if sgn > 0 else q[::-1], "block", (0.96, 0.95, 0.93))
    # the coping: a stone over every two blocks, a little proud of the wall, its top fallen both ways
    m = max(1, n // 2)
    cl_ = length / m
    y0, y1 = 2 * bh, WALL_H
    for i in range(m):
        xa, xb = i * cl_ + (0.002 if i else -0.008), (i + 1) * cl_ - (0.002 if i < m - 1 else -0.008)
        t = 0.97 + 0.08 * w.rnd.random()
        tint = (t, t, t * 0.985)
        ov, dr = 0.011, 0.008
        zA, zB, zm = zf + ov, zk - ov, (zf + zk) / 2
        w.face([(xa, y0, zA), (xb, y0, zA), (xb, y1 - dr, zA), (xa, y1 - dr, zA)], "conc", tuple(c_ * 0.93 for c_ in tint))
        w.face([(xb, y0, zB), (xa, y0, zB), (xa, y1 - dr, zB), (xb, y1 - dr, zB)], "conc", tuple(c_ * 0.93 for c_ in tint))
        w.face([(xa, y1 - dr, zA), (xb, y1 - dr, zA), (xb, y1, zm), (xa, y1, zm)], "conc", tint)
        w.face([(xb, y1 - dr, zB), (xa, y1 - dr, zB), (xa, y1, zm), (xb, y1, zm)], "conc", tint)
        w.face([(xa, y0, zB), (xb, y0, zB), (xb, y0, zA), (xa, y0, zA)], "conc", tuple(c_ * 0.6 for c_ in tint))
        for x, s in ((xa, -1), (xb, 1)):
            q = [(x, y0, zA), (x, y0, zB), (x, y1 - dr, zB), (x, y1, zm), (x, y1 - dr, zA)]
            w.face(q if s > 0 else q[::-1], "conc", tuple(c_ * 0.8 for c_ in tint))
    # moss where the damp keeps: along the foot here and there
    for i in range(int(length / 0.42)):
        x = 0.06 + w.rnd.random() * (length - 0.36)
        L_ = 0.13 + w.rnd.random() * 0.15
        s = 1 if w.rnd.random() < 0.7 else -1
        z = zf if s > 0 else zk
        m_ = 7
        up_ = [0.004 + (0.010 + 0.016 * w.rnd.random()) * math.sin(math.pi * k / m_) for k in range(m_ + 1)]
        out_ = [0.003 + 0.017 * math.sin(math.pi * k / m_) * (0.7 + 0.5 * w.rnd.random()) for k in range(m_ + 1)]
        for k in range(m_):
            xa, xb = x + L_ * k / m_, x + L_ * (k + 1) / m_
            q = [(xa, 0.0012, z + s * out_[k]), (xb, 0.0012, z + s * out_[k + 1]), (xb, up_[k + 1], z + s * 0.0012), (xa, up_[k], z + s * 0.0012)]
            cs = [lin((0.80, 0.86, 0.72))] * 2 + [lin((1.0, 1.05, 0.9))] * 2
            w.face(q if s > 0 else q[::-1], "moss", cols=cs if s > 0 else cs[::-1], smooth=True)
    # the striped rubber guard round the end by the opening
    gx = length if guard > 0 else 0.0
    a, b_ = (gx - 0.045, gx + 0.007) if guard > 0 else (gx - 0.007, gx + 0.045)
    w.box(a, b_, 0.012, 2 * bh - 0.006, zk - 0.006, zf + 0.006, "hazard", (1, 1, 1), bev=0.003, skip="d" + ("l" if guard > 0 else "r"))
    return w.done()


parts.append(wall("YardWallA", RUN_A, (2,), 1, 11))
parts.append(wall("YardWallB", RUN_B, (3, 7, 11), -1, 12))

# =====================================================================
# the street lamp
# =====================================================================
q_ = Piece("StreetLamp", seed_=21)
R0, R1 = 0.085, 0.060
yf = [-0.47, -0.32, 0.12, 0.7, 1.3, 1.95, 2.45, POLE_TOP]
q_.lathe([(R0 + (R1 - R0) * (y + 0.47) / (POLE_TOP + 0.47), y) for y in yf], 16, "pole", (1, 1, 1), cap1=True, vspan=(0.002, 0.998))
rad = lambda y: R0 + (R1 - R0) * (y + 0.47) / (POLE_TOP + 0.47)
# the bolts one climbs it by, by turns either side, from over a man's reach up
for k in range(9):
    y = 0.92 + k * 0.145
    s = 1 if k % 2 else -1
    q_.tube([(0, y, s * (rad(y) - 0.004)), (0, y, s * (rad(y) + 0.052))], 0.0055, 6, "zinc", (0.6, 0.61, 0.62), sm=False)
# (a band of steel round it)
for y in (1.90, 2.02, 2.33, 2.52, 1.10):
    q_.lathe([(rad(y) + 0.0035, y - 0.009), (rad(y) + 0.0035, y + 0.009)], 16, "zinc", (0.62, 0.64, 0.65), cap0=False, cap1=False, sm=True)
# the crossarm near its top, three insulators on it, a strut
AY, AZ = 2.535, 0.075
q_.box(-0.34, 0.34, AY - 0.017, AY + 0.017, AZ - 0.0155, AZ + 0.0155, "zinc", (0.78, 0.80, 0.81), bev=0.002, rot=True)
for s in (-1, 1):
    q_.tube([(s * 0.21, AY - 0.012, AZ), (0.0, AY - 0.17, rad(2.36) + 0.002)], 0.006, 6, "zinc", (0.62, 0.64, 0.65), sm=False)
INS = [(-0.30, AZ), (0.12, AZ), (0.30, AZ)]
for x, z in INS:
    q_.lathe([(0.006, 0.0), (0.006, 0.018), (0.021, 0.022), (0.022, 0.034), (0.012, 0.040), (0.018, 0.045), (0.018, 0.054), (0.007, 0.062)], 10, "white", (0.93, 0.92, 0.88), at=(x, AY + 0.017, z), cap1=True)
# the transformer: a grey can on a bracket at its back, its lid, its cooling fins, two bushings
TX, TZ, TR, TY0, TY1 = -0.205, 0.0, 0.104, 2.03, 2.33
TG = (0.60, 0.64, 0.62)
q_.lathe([(TR * 0.94, TY0), (TR, TY0 + 0.012), (TR, TY1 - 0.02), (TR + 0.007, TY1 - 0.019), (TR + 0.007, TY1 - 0.004), (TR * 0.55, TY1 + 0.012)], 18, "grunge", TG, at=(TX, 0, TZ), cap0=True, cap1=True, vspan=(0.05, 0.75))
for a in (2.1, 2.62, 3.14, 3.66, 4.18):
    ca, sa = math.cos(a), math.sin(a)
    r0, r1, t = TR - 0.002, TR + 0.022, 0.0045
    b0 = [(TX + r * ca - s * t * sa, TZ - (r * sa + s * t * ca)) for r, s in ((r0, -1), (r1, -1), (r1, 1), (r0, 1))]
    ya, yb = TY0 + 0.045, TY1 - 0.055
    for i, j in ((0, 1), (1, 2), (2, 3)):
        q_.face([(b0[i][0], ya, b0[i][1]), (b0[j][0], ya, b0[j][1]), (b0[j][0], yb, b0[j][1]), (b0[i][0], yb, b0[i][1])], "grunge", tuple(c * (0.86, 1.0, 0.86)[i] for c in TG))
    q_.face([(p[0], yb, p[1]) for p in b0], "grunge", TG)
    q_.face([(p[0], ya, p[1]) for p in b0[::-1]], "grunge", tuple(c * 0.6 for c in TG))
for y in (TY0 + 0.06, TY1 - 0.06):
    q_.box(TX + TR - 0.012, -rad(y) + 0.006, y - 0.014, y + 0.014, -0.03, 0.03, "zinc", (0.6, 0.62, 0.63), skip="lr")
for dx, dz in ((-0.032, 0.03), (0.035, -0.02)):
    q_.lathe([(0.008, 0.0), (0.016, 0.006), (0.009, 0.013), (0.016, 0.02), (0.009, 0.027), (0.013, 0.033), (0.005, 0.042)], 8, "white", (0.90, 0.88, 0.82), at=(TX + dx, TY1 + 0.006, TZ + dz), cap1=True)
# its leads: from the insulators down to the bushings, slack; and the lamp's own cable
WIRE = (0.13, 0.13, 0.135)


def sag(a, b_, drop, n):
    out = []
    for i in range(n + 1):
        t = i / n
        out.append(tuple(a[j] + (b_[j] - a[j]) * t - (4 * drop * t * (1 - t) if j == 1 else 0) for j in range(3)))
    return out


q_.tube(sag((INS[0][0], AY + 0.075, AZ), (TX - 0.032, TY1 + 0.046, 0.03), 0.05, 6), 0.0036, 4, "white", WIRE, caps=False)
q_.tube(sag((INS[1][0], AY + 0.075, AZ), (TX + 0.035, TY1 + 0.046, -0.02), 0.07, 7), 0.0036, 4, "white", WIRE, caps=False)
q_.tube(sag((INS[0][0], AY + 0.072, AZ), (INS[1][0], AY + 0.072, AZ), 0.03, 6), 0.0036, 4, "white", WIRE, caps=False)
# the lamp's conduit down the pole to the ground's box, its clips
z = -0.071
q_.tube([(0.035, 1.90, -rad(1.90) + 0.004), (0.035, 1.5, -rad(1.5) + 0.000), (0.035, 0.30, -rad(0.3) - 0.002)], 0.0085, 8, "grunge", (0.66, 0.67, 0.66), caps=False)
q_.box(0.008, 0.062, 0.20, 0.315, -rad(0.25) - 0.026, -rad(0.25) + 0.012, "grunge", (0.70, 0.71, 0.69), bev=0.004, skip="f")
# the arm out over the yard and the lamp's enamel shade on its end, the light cell on top of the arm
HX, HY, HZ = HEAD_AT
q_.tube([(rad(1.9) - 0.01, 1.90, 0.0), (0.16, 1.985, 0.004), (0.30, 2.055, 0.01), (0.43, 2.085, 0.016), (0.515, 2.075, 0.02), (HX, 2.04, HZ), (HX, 2.005, HZ)], 0.0125, 8, "zinc", (0.74, 0.76, 0.77), caps=False)
q_.tube([(rad(2.02) - 0.006, 2.02, 0.0), (0.24, 2.028, 0.008)], 0.007, 6, "zinc", (0.6, 0.62, 0.63), caps=False, sm=False)
q_.lathe([(0.0, 2.098), (0.012, 2.095), (0.016, 2.086), (0.016, 2.078)], 8, "white", (0.55, 0.62, 0.66), at=(0.43, 0.0125, 0.016))
SH = (0.50, 0.60, 0.555)          # enamel, a grey green outside, white inside
prof = [(0.017, 0.062), (0.024, 0.056), (0.030, 0.036), (0.052, 0.022), (0.090, 0.004), (0.118, -0.014), (0.1205, -0.020)]
q_.lathe(prof[::-1], 20, "grunge", SH, at=(HX, HY, HZ), vspan=(0.1, 0.4))
q_.lathe([(0.026, 0.020), (0.050, 0.015), (0.088, -0.001), (0.116, -0.018), (0.1205, -0.020)], 20, "white", (0.97, 0.97, 0.94), at=(HX, HY, HZ), sm=True)
q_.lathe([(0.030, 0.020), (0.030, 0.000), (0.026, -0.004)], 12, "zinc", (0.5, 0.51, 0.52), at=(HX, HY, HZ), cap0=False)
parts.append(q_.done(sharp=45))
# (the shade's inside faces the other way: turned over so it's seen from under)
g_ = Piece("StreetLampGlass", mat="globe", seed_=22)
pr = [(0.0, -0.050)] + [(0.041 * math.sin(math.pi * k / 7), -0.009 - 0.041 * math.cos(math.pi * k / 7)) for k in range(1, 6)] + [(0.024, 0.030)]
g_.lathe(pr, 14, "white", (1, 1, 1))
parts.append(g_.done())
parts[-1].location = P((HX, HY - 0.028, HZ))
pl = Piece("StreetPlate", mat="plate", seed_=23)
r = rad(1.02) + 0.0015
n = 4
for i in range(n):
    a0, a1 = -0.62 + 1.24 * i / n, -0.62 + 1.24 * (i + 1) / n
    # (seen from the lane, -z: its left end at +x)
    p0, p1 = (r * math.sin(-a0), -r * math.cos(a0)), (r * math.sin(-a1), -r * math.cos(a1))
    pl.face([(p0[0], 0.94, p0[1]), (p1[0], 0.94, p1[1]), (p1[0], 1.09, p1[1]), (p0[0], 1.09, p0[1])], uv=[(i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1)], smooth=True)
parts.append(pl.done())
# the drop to the house: to a knob on a bracket at the near end of the flashing over the back door's canopy (never over the stock room, which is looked
# down into from that side: it ran along its open end to the front wall's post, a black line across the whole of that view)
wr = Piece("StreetWire", seed_=24)
DX, DZ = 0.812, 1.445
wr.tube(sag((INS[2][0], AY + 0.072, AZ), (DX, 1.655, DZ - 0.008), 0.09, 9), 0.0045, 4, "white", WIRE)
wr.tube([(DX, 1.592, DZ), (DX, 1.644, DZ)], 0.0055, 6, "zinc", (0.6, 0.62, 0.63), sm=False)
wr.lathe([(0.006, 0.0), (0.014, 0.004), (0.014, 0.012), (0.009, 0.017), (0.014, 0.022), (0.014, 0.029), (0.006, 0.034)], 8, "white", (0.92, 0.91, 0.87), at=(DX, 1.640, DZ), cap1=True)
parts.append(wr.done())

# =====================================================================
# by the tap: the hose, the bucket, the kitchen's herbs
# =====================================================================
h = Piece("YardHose", ao=(0.0, 0.03, 0.72), seed_=31)
path, tn = [], []
N = 15
for k in range(N * 3 + 1):
    a = 2 * math.pi * k / N
    turn = k / N
    r = 0.112 - 0.009 * abs(turn - 1.4) + 0.004 * math.sin(a * 2.3)
    path.append((r * math.cos(a), 0.0105 + 0.0165 * min(turn, 2.6), r * 0.93 * math.sin(a)))
path += [(0.150, 0.030, 0.045), (0.205, 0.0105, 0.060), (0.262, 0.0105, 0.045)]
h.tube(path, 0.0098, 5, "grunge", (0.16, 0.46, 0.33))
h.tube([(0.262, 0.0105, 0.045), (0.290, 0.0105, 0.036)], 0.0125, 6, "grunge", (0.86, 0.68, 0.16))
parts.append(h.done())

b2 = Piece("YardBucket", ao=(0.0, 0.05, 0.75), seed_=32)
BL_ = (0.20, 0.38, 0.62)
b2.lathe([(0.066, 0.0), (0.070, 0.004), (0.087, 0.124), (0.091, 0.126), (0.091, 0.137), (0.086, 0.139)], 16, "grunge", BL_, cap0=False, vspan=(0.05, 0.45))
# (its inside, from the lip down to its floor)
b2.lathe([(0.086, 0.139), (0.085, 0.137), (0.066, 0.010)], 16, "grunge", tuple(c * 0.8 for c in BL_), vspan=(0.95, 0.5), cap1=True)
b2.tube([(0.090, 0.131, 0.0), (0.100, 0.105, 0.030), (0.078, 0.072, 0.074), (0.0, 0.055, 0.106), (-0.078, 0.072, 0.074), (-0.100, 0.105, 0.030), (-0.090, 0.131, 0.0)], 0.0034, 5, "zinc", (0.6, 0.62, 0.63), caps=False)
parts.append(b2.done(sharp=40))

on = Piece("YardOnions", ao=(0.0, 0.05, 0.8), seed_=33)
W2, D2, H2, T2 = 0.175, 0.082, 0.112, 0.013
FO = (0.97, 0.97, 0.95)
on.box(-W2, W2, 0.0, H2, -D2, -D2 + T2, "styro", FO, bev=0.003, skip="d")
on.box(-W2, W2, 0.0, H2, D2 - T2, D2, "styro", FO, bev=0.003, skip="d")
on.box(-W2, -W2 + T2, 0.0, H2 - 0.0002, -D2 + T2, D2 - T2, "styro", FO, skip="dfb")
on.box(W2 - T2, W2, 0.0, H2 - 0.0002, -D2 + T2, D2 - T2, "styro", FO, skip="dfb")
on.face([(-W2 + T2, H2 - 0.018, D2 - T2), (W2 - T2, H2 - 0.018, D2 - T2), (W2 - T2, H2 - 0.018, -D2 + T2), (-W2 + T2, H2 - 0.018, -D2 + T2)], "soil", fit=True)
for k in range(13):
    x = -W2 + 0.034 + (k // 2) * 0.0505 + 0.006 * on.rnd.random() + (0.022 if k % 2 else 0)
    z = (-0.028 if k % 2 else 0.030) + 0.010 * (on.rnd.random() - 0.5)
    if x > W2 - 0.03:
        continue
    y0 = H2 - 0.02
    for j in range(3):
        a = on.rnd.random() * 6.28
        ln_ = (0.15 + 0.10 * on.rnd.random()) * (1.0 if j else 1.15)
        le = 0.028 + 0.05 * on.rnd.random()
        g0 = (0.80, 0.88, 0.66) if j == 0 else (0.33, 0.56, 0.24)
        m_ = (x + le * 0.35 * math.cos(a), y0 + ln_ * 0.55, z + le * 0.35 * math.sin(a))
        e = (x + le * math.cos(a), y0 + ln_, z + le * math.sin(a))
        on.tube([(x, y0, z), m_, e], [0.0052, 0.0048, 0.0012], 4, "leaf", (0.3, 0.55, 0.22), caps=False, tints=[(0.74, 0.84, 0.58), (0.30, 0.56, 0.22), (0.36, 0.62, 0.22)])
parts.append(on.done())


def clay(o, r0, r1, hh, tint):
    """a terracotta pot: its wall, its lip, inside down to the soil"""
    o.lathe([(r0, 0.0), (r1 - 0.006, hh * 0.76), (r1 + 0.004, hh * 0.77), (r1 + 0.006, hh), (r1 - 0.004, hh), (r1 - 0.008, hh * 0.86)], 18, "terra", tint, vspan=(0.02, 0.6), cap0=False)
    c = o.ring((0, hh * 0.87, 0), r1 - 0.0075, 18)
    o.cap(c, "soil", (1, 1, 1))


sh = Piece("YardShiso", ao=(0.0, 0.05, 0.78), seed_=34)
clay(sh, 0.056, 0.080, 0.125, (0.80, 0.44, 0.28))
for k in range(4):
    a = 1.4 * k + 0.4
    x, z = 0.026 * math.cos(a), 0.026 * math.sin(a)
    hh = 0.13 + 0.05 * sh.rnd.random()
    tip = (x * 2.2, 0.108 + hh, z * 2.2)
    sh.tube([(x, 0.105, z), tip], [0.0045, 0.0025], 4, "leaf", (0.36, 0.42, 0.20), caps=False)
    for j in range(3):
        y = 0.108 + hh * (0.42 + 0.29 * j)
        px, pz = x + (tip[0] - x) * (y - 0.105) / (tip[1] - 0.105), z + (tip[2] - z) * (y - 0.105) / (tip[1] - 0.105)
        for m2 in (0, 1):
            b_ = a + j * 1.57 + m2 * math.pi
            L_ = 0.070 - 0.012 * j
            red = 0.5 + 0.5 * math.sin(k * 2.0)
            t0 = (0.26 + 0.12 * red, 0.44 - 0.12 * red, 0.18 + 0.05 * red)
            sh.blade((px, y, pz), (px + L_ * math.cos(b_), y + 0.012, pz + L_ * math.sin(b_)), 0.056 - 0.008 * j, 0.16, "leaf", t0, tuple(min(1, c * 1.35) for c in t0), segs=3)
parts.append(sh.done())

al = Piece("YardAloe", ao=(0.0, 0.05, 0.78), seed_=35)
clay(al, 0.050, 0.070, 0.105, (0.66, 0.38, 0.27))
for k in range(11):
    a = k * 2.4
    t = k / 10
    le, up_ = 0.105 - 0.062 * t, 0.075 + 0.085 * t
    r = 0.012 + 0.010 * (1 - t)
    b0 = (0.012 * math.cos(a) * (1 - t), 0.092, 0.012 * math.sin(a) * (1 - t))
    m_ = (le * 0.62 * math.cos(a), 0.092 + up_ * 0.62, le * 0.62 * math.sin(a))
    e = (le * math.cos(a), 0.092 + up_ * (0.92 if t < 0.5 else 1.0), le * math.sin(a))
    al.tube([b0, m_, e], [r, r * 0.68, 0.001], 5, "leaf", (0.36, 0.55, 0.36), caps=False, tints=[(0.52, 0.66, 0.48), (0.33, 0.53, 0.35), (0.42, 0.58, 0.36)])
parts.append(al.done())

# =====================================================================
# before the shop, where the bins stood: three stones, moss about them, a clump of nandina
# =====================================================================
gs = Piece("GardenStones", ao=(0.0, 0.09, 0.62), seed_=41)
gs.rock((0.0, 0.004, 0.0), (0.200, 0.150, 0.125), 1.0, tint=(0.93, 0.93, 0.92), moss=0.8, sub=3)
gs.rock((0.285, 0.002, 0.045), (0.128, 0.072, 0.092), 2.0, tint=(1.0, 0.99, 0.96), moss=0.4)
gs.rock((-0.235, 0.000, 0.080), (0.086, 0.046, 0.066), 3.4, tint=(0.88, 0.88, 0.89), moss=0.0)
for (x, z, rx, rz, hh, sd) in ((0.120, 0.105, 0.150, 0.060, 0.020, 4), (-0.140, -0.040, 0.120, 0.085, 0.024, 5), (0.385, -0.030, 0.085, 0.060, 0.016, 6)):
    n = 14
    r0 = [(x + rx * (1 + 0.16 * math.sin(3 * a + sd)) * math.cos(a), 0.0008, z - rz * (1 + 0.16 * math.sin(3 * a + sd)) * math.sin(a)) for a in (2 * math.pi * i / n for i in range(n))]
    r1 = [(x + (p[0] - x) * 0.62, hh * 0.8, z + (p[2] - z) * 0.62) for p in r0]
    for i in range(n):
        j = (i + 1) % n
        gs.face([r0[i], r0[j], r1[j], r1[i]], "moss", (0.92, 0.95, 0.85), smooth=True)
    gs.cap(r1, "moss", (1.05, 1.08, 0.95))
parts.append(gs.done())

# (item 2006: the owner's own example of leaves done right. The same leaves where they were, in the one leaf material every plant has now
# (blender/foliage.py): one face for both its sides, two made before)
nd = Foliage("GardenNandina", to=lambda x, y, z: P((x, y, z)))
R = np.random.default_rng(42).random


def dim(p, c):
    """its colour there: darker toward the ground"""
    t = min(1.0, max(0.0, p[1] / 0.16))
    return tuple(q * (0.66 + 0.34 * t * (2 - t)) for q in lin(c))


def frond(a, b, w, c0, c1, **k):
    nd.leaf(a, b, w, dim(a, c0), dim(b, c1), **k)


for k in range(7):
    a = k * 0.9 + 0.3
    x0, z0_ = 0.034 * math.cos(a), 0.028 * math.sin(a)
    hh = (0.40, 0.31, 0.36, 0.25, 0.42, 0.29, 0.34)[k]
    tx, tz = x0 * 2.6 + 0.02 * (R() - 0.5), z0_ * 2.6
    cane = [(x0, 0.0, z0_), ((x0 + tx) / 2, hh * 0.5, (z0_ + tz) / 2), (tx, hh, tz)]
    nd.tube(cane, [0.0055, 0.0045, 0.0028], [dim(q, c) for q, c in zip(cane, ((0.36, 0.28, 0.21), (0.42, 0.33, 0.24), (0.46, 0.38, 0.24)))], sides=4)
    for j in range(5):
        # (its fronds, one over another round the cane, the lower ones longer and lying flatter, the top's own held up)
        t = 0.44 + 0.14 * j
        y = hh * t
        b_ = a + j * 2.4 + 0.5 * R()
        cx_, cz_ = x0 + (tx - x0) * t, z0_ + (tz - z0_) * t
        L_ = 0.112 - 0.012 * j
        rise = 0.004 + 0.012 * j
        ex, ey, ez = cx_ + L_ * math.cos(b_), y + rise, cz_ + L_ * math.sin(b_)
        young = R()
        g0 = (0.22 + 0.10 * young, 0.40 + 0.10 * young, 0.18)
        g1 = (0.62, 0.30, 0.17) if (k * 3 + j) % 5 == 0 else (0.36 + 0.10 * young, 0.55, 0.23)
        # (its stalk, thin and red; a leaflet at its end, three pairs back along it)
        nd.thread([(cx_, y, cz_), (ex, ey, ez)], 0.0028, 0.0014, dim((0, y, 0), (0.40, 0.22, 0.15)), dim((0, ey, 0), (0.46, 0.26, 0.17)))
        for m2, (t2, off) in enumerate(((1.0, 0.0), (0.78, 0.9), (0.78, -0.9), (0.55, 1.0), (0.55, -1.0), (0.32, 1.1), (0.32, -1.1))):
            px, py, pz = cx_ + (ex - cx_) * t2, y + (ey - y) * t2, cz_ + (ez - cz_) * t2
            c_ = b_ + off + 0.2 * (R() - 0.5)
            ll = (0.060 if m2 == 0 else 0.054 - 0.004 * (m2 // 2)) * (0.9 + 0.2 * R())
            frond((px, py, pz), (px + ll * math.cos(c_), py - 0.010 - 0.012 * R(), pz + ll * math.sin(c_)), 0.021, g0, g1, fold=0.25)
    if k in (0, 2, 4):
        # (its berries: a loose cone of them standing out of the top, its stalk through it)
        lean = a + 0.6
        top_ = (tx + 0.035 * math.cos(lean), hh + 0.052, tz + 0.035 * math.sin(lean))
        nd.thread([(tx, hh - 0.01, tz), top_], 0.003, 0.0014, lin((0.46, 0.30, 0.18)), lin((0.50, 0.30, 0.18)))
        for m2 in range(11):
            t = m2 / 10
            w_ = 0.024 * (1 - 0.75 * t)
            bx = tx + (top_[0] - tx) * t + w_ * math.cos(m2 * 2.4)
            bz = tz + (top_[2] - tz) * t + w_ * math.sin(m2 * 2.4)
            by = hh + 0.002 + 0.052 * t
            nd.berry((bx, by, bz), 0.0082, lin((0.86, 0.16, 0.10)), lin((0.50, 0.07, 0.06)))
parts.append(nd.done())

root = bpy.data.objects.new("BackyardRoot", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
n = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("BACKYARD_TRIS", sum(n.values()), n)
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "backyard.glb"), os.path.join(PROJECT, "blender", "backyard.blend"))
print("BACKYARD_DONE")
