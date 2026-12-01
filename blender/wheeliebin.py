"""The recycling bins before the shop, made after the owner's own (items 1123 to 1125: 「這三張紙拿掉，然後我需要複刻一份 就是3個垃圾桶 用
hover 也能辨別的出差異。」「也能互動打開」「複刻候取代掉它」; item 1114 had his trash_can.glb, Sketchfab's, each bin one mesh with its lid, so
no lid could lift): one wheelie bin, its lid its own piece hinged along its back: wheeliebin.glb.

Its nodes, in the game's frame (y up, its front toward +z, its foot's middle at the origin; metres, a real 240-litre bin's size: 0.56
across at its rim, 0.61 deep with its handle, 1.06 tall with its lid shut):
- "WheelieBody": the moulded tub, narrower at its foot, flared out at its shoulder two thirds up to its rim; a channel down the lower front
  with the lift bar across it (in WheelieSteel); a lip round its rim; open at the top, its walls folded in over the rim and down to its
  floor under it, so what's in it shows with the lid up.
- "WheelieInside0" to "WheelieInside2": what's in it, a little over that floor: PET bottles, cans, glass bottles (the game keeps each
  bin's own).
- "WheelieLid": its lid, its origin on the hinge's line along its back (along x): a slab over the rim and its lip, a raised panel on its
  top, a lip down along its front to lift it by.
- "WheelieWheels" (rubber, their hubs grey), "WheelieSteel" (the axle, the lift bar), "WheelieDark" (the handle bar behind the top and
  its two brackets, the axle's two brackets, the front feet).
The body's picture is a light grey plastic (the game tints it by what goes in, as the old cart's bins were: PET bottles navy, cans mustard,
glass green), the chasing arrows and RECYCLE moulded into the front's upper band (raised: the normal map), a little grime toward its foot;
no paper on it.

Run:
    blender -b --factory-startup --python blender/wheeliebin.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1125)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


# ---------------------------------------------------------------- sizes (metres)
FOOT_Y = 0.05                        # the tub's floor over the ground (the wheels and the front feet under it)
# (its outline at each height: across, deep, from its foot up its taper, out at its shoulder, to its rim)
LEVELS = [  # (y, across, deep)
    (FOOT_Y, 0.462, 0.500),
    (0.620, 0.500, 0.540),
    (0.700, 0.552, 0.582),
    (0.975, 0.560, 0.590),
]
CORNER_R = 0.05                      # its corners' round seen from above (three points a corner)
CH_IN, CH_OUT = 0.10, 0.122          # the front channel: its floor's half width, and where its slanted sides meet the front
CH_DEPTH = 0.024                     # how deep it's let in
CH_Y = (0.09, 0.12, 0.55, 0.60)      # its foot's slope (0.09 to 0.12) and its head's (0.55 to 0.60)
LIP = 0.012                          # the rim's lip out past the body each side
RIM_Y = 1.000                        # the rim's top
WALL = 0.012                         # the walls' thickness at the rim (the inner wall in from it)
FLOOR_Y = 0.86                       # the inside's floor (what's in it a little over it)
LID_T = 0.036                        # the lid's slab
LID_OVER = 0.010                     # past the lip each side
LID_FRONT = 0.030                    # and farther at the front, its lifting lip down it
HINGE_Y = RIM_Y + 0.012              # the hinge's line: over the rim, along the back
WHEEL_R, WHEEL_W = 0.095, 0.046
AXLE_R = 0.012

ROWS = []                            # (y, across, deep, front inset)


def size_at(y):
    """across and deep at a height, along the outline's levels"""
    for (y0, w0, d0), (y1, w1, d1) in zip(LEVELS, LEVELS[1:]):
        if y <= y1:
            k = (y - y0) / (y1 - y0)
            return w0 + (w1 - w0) * k, d0 + (d1 - d0) * k
    return LEVELS[-1][1], LEVELS[-1][2]


for y in (FOOT_Y, CH_Y[0], CH_Y[1], CH_Y[2], CH_Y[3], LEVELS[1][0], LEVELS[2][0], LEVELS[3][0]):
    w, d = size_at(y)
    ROWS.append((y, w, d, CH_DEPTH if CH_Y[1] <= y <= CH_Y[2] else 0.0))


def outline(w, d, r, inset):
    """the outline seen from above at one height: a rounded rectangle w x d, the front's channel let in `inset` (its points there all the
    same at every height, flat where there's no channel); from the front's middle round toward +x (the front at +z)"""
    hw, hd = w / 2, d / 2
    pts = [(0.0, hd - inset), (CH_IN, hd - inset), (CH_OUT, hd)]
    for cx, cz, a0 in ((hw - r, hd - r, math.pi / 2), (hw - r, -hd + r, 0.0), (-hw + r, -hd + r, -math.pi / 2), (-hw + r, hd - r, math.pi)):
        for k in range(3):
            a = a0 - k * math.pi / 4
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    pts += [(-CH_OUT, hd), (-CH_IN, hd - inset)]
    return pts


N_OUT = len(outline(0.5, 0.5, CORNER_R, 0))


def tub_fill(bm, ring, flip=False):
    """close one of the tub's rings (outline's order: the front's middle, its channel's two points right, the four corners' three each
    round from the front right, the channel's two left) straight across, front to back: each corner two quads to its mirror across the
    back, and between the corners the front's points (in a line, the channel not let in at the floor or the foot) each joined to the back's
    nearer corner (item 1125: ladder_fill begun at the front's middle joined the front's points in a line to each other, five triangles with
    no size and six caps, shaded in streaks: scripts/topo-audit.mjs)"""
    F0, F1, F2, FR1, FR2, FR3, BR1, BR2, BR3, BL1, BL2, BL3, FL1, FL2, FL3, Fm2, Fm1 = ring
    faces = [(FR1, FR2, BR2, BR3), (FR2, FR3, BR1, BR2), (BL1, BL2, FL2, FL3), (BL2, BL3, FL1, FL2),
             (F2, FR1, BR3), (F1, F2, BR3), (F0, F1, BR3), (F0, BR3, BL1), (BL1, Fm1, F0), (BL1, Fm2, Fm1), (BL1, FL3, Fm2)]
    return [bm.faces.new(tuple(reversed(f)) if flip else f) for f in faces]


def mirror_fill(bm, ring, start):
    """close a ring that's the same front and back (turned to begin at `start`, its k-th point the mirror of its (n-1-k)-th) with quads
    straight across between each point and its mirror, no triangles"""
    r = ring[start:] + ring[:start]
    n = len(r)
    return [bm.faces.new((r[k], r[k + 1], r[n - 2 - k], r[n - 1 - k])) for k in range(n // 2 - 1)]


# ---------------------------------------------------------------- the pictures
AW = 1024
grain = fbm(AW, 26, 26, 4)
streak = fbm(AW, 3, 30, 3)
_GLYPHS = {}
FONT_GOTHIC = "C:/Windows/Fonts/YuGothB.ttc"


def glyphs(text, path):
    """a text's letters as triangles (y up), centred on their middle (none if the font isn't here)"""
    key = (text, path)
    if key in _GLYPHS:
        return _GLYPHS[key]
    tris = []
    if os.path.exists(path):
        cu = bpy.data.curves.new("glyphs", "FONT")
        cu.body = text
        cu.font = bpy.data.fonts.load(path, check_existing=True)
        cu.size = 1.0
        cu.align_x, cu.align_y = "CENTER", "CENTER"
        ob = bpy.data.objects.new("glyphs", cu)
        bpy.context.collection.objects.link(ob)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ev.to_mesh()
        me.calc_loop_triangles()
        vs = [(v.co.x, v.co.y) for v in me.vertices]
        tris = [[vs[i] for i in lt.vertices] for lt in me.loop_triangles]
        ev.to_mesh_clear()
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        if tris:
            xs, ys = [p[0] for t in tris for p in t], [p[1] for t in tris for p in t]
            mx, my = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
            tris = [[(x - mx, y - my) for x, y in t] for t in tris]
    _GLYPHS[key] = tris
    return tris


def raster(tris, h, w, ss=3):
    """how much of each pixel of an h x w picture the triangles (pixels: x a column, y a row) cover"""
    m = np.zeros((h * ss, w * ss), np.float32)
    for tri in tris:
        q = [(x * ss, y * ss) for x, y in tri]
        x0, x1 = max(0, int(min(p[0] for p in q)) - 1), min(w * ss, int(max(p[0] for p in q)) + 2)
        y0, y1 = max(0, int(min(p[1] for p in q)) - 1), min(h * ss, int(max(p[1] for p in q)) + 2)
        if x1 <= x0 or y1 <= y0:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
        (ax, ay), (bx, by), (cx, cy) = q
        d1 = (bx - ax) * (yy - ay) - (by - ay) * (xx - ax)
        d2 = (cx - bx) * (yy - by) - (cy - by) * (xx - bx)
        d3 = (ax - cx) * (yy - cy) - (ay - cy) * (xx - cx)
        ins = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], ins)
    return m.reshape(h, ss, w, ss).mean(axis=(1, 3))


def blur(a, n=1):
    """a little softening (a 3 x 3 box, n times)"""
    for _ in range(n):
        p = np.pad(a, 1, mode="edge")
        a = sum(p[i:i + a.shape[0], j:j + a.shape[1]] for i in range(3) for j in range(3)) / 9
    return a


# (the body's picture: its rows from the bottom as Blender keeps them. Its front on the left half (x -0.30 to 0.30 across, y 0 to 1 up, rows
# 256 up), its sides and back on the right half (round them, the same height), the rim's top, its inner walls and the floor along the bottom
# quarter; all of it a grey to be tinted, the moulded arrows and RECYCLE a white over it (item 1125: over a light grey they were but a shade
# lighter, the word hardly to be read on the navy one; the grey a shade darker, the game's tints as much lighter, the plastic's the same))
BODY = np.zeros((AW, AW), np.float32)       # the grey (one channel: the game's tint gives the colour)
HEIGHT = np.zeros((AW, AW), np.float32)     # the moulding's height, for the normal map
FRONT_U, SIDE_U, TOP_V = (0, 512), (512, 1024), (0, 256)
FX0, FX1, FY0, FY1 = -0.30, 0.30, 0.0, 1.0  # the front's half: metres it covers


def front_px(x, y):
    return ((x - FX0) / (FX1 - FX0) * (FRONT_U[1] - FRONT_U[0]) + FRONT_U[0], (y - FY0) / (FY1 - FY0) * (AW - TOP_V[1]) + TOP_V[1])


# ---- the front: the plastic, its channel a shade darker in its depth, the arrows and RECYCLE moulded into the upper band
fw, fh = FRONT_U[1] - FRONT_U[0], AW - TOP_V[1]
X = ((np.arange(fw) + 0.5) / fw * (FX1 - FX0) + FX0)[None, :].repeat(fh, 0)
Y = ((np.arange(fh) + 0.5) / fh * (FY1 - FY0) + FY0)[:, None].repeat(fw, 1)
front = 0.68 + 0.05 * (Y / FY1) + 0.035 * (grain[TOP_V[1]:, :fw] - 0.5)
chan = (np.abs(X) < CH_OUT) & (Y > CH_Y[0]) & (Y < CH_Y[3])
front = np.where(chan, front * 0.93, front)
mark_h = np.zeros_like(front)
# (the chasing arrows: three, each a third of a ring bent round, its head on round; their middle 0.80 up)
mcx, mcy, mr = 0.0, 0.845, 0.055   # (item 1131: 3 cm higher, the word's label under them)
arrows = []
for j in range(3):
    a0 = math.pi / 2 + j * 2 * math.pi / 3
    steps = [a0 - t * (2 * math.pi / 3) * 0.72 / 6 for t in range(7)]
    w_ = mr * 0.17
    for a, b in zip(steps, steps[1:]):
        pa, pb = (mcx + mr * math.cos(a), mcy + mr * math.sin(a)), (mcx + mr * math.cos(b), mcy + mr * math.sin(b))
        na, nb = (math.cos(a) * w_, math.sin(a) * w_), (math.cos(b) * w_, math.sin(b) * w_)
        arrows += [[(pa[0] + na[0], pa[1] + na[1]), (pb[0] + nb[0], pb[1] + nb[1]), (pb[0] - nb[0], pb[1] - nb[1])],
                   [(pa[0] + na[0], pa[1] + na[1]), (pb[0] - nb[0], pb[1] - nb[1]), (pa[0] - na[0], pa[1] - na[1])]]
    e = steps[-1]
    tip = (mcx + mr * math.cos(e - 0.32), mcy + mr * math.sin(e - 0.32))
    hw_ = w_ * 2.3
    arrows.append([(mcx + (mr + hw_) * math.cos(e), mcy + (mr + hw_) * math.sin(e)), (mcx + (mr - hw_) * math.cos(e), mcy + (mr - hw_) * math.sin(e)), tip])
sx_, sy_ = fw / (FX1 - FX0), fh / (FY1 - FY0)
to_px = lambda t: [((x - FX0) * sx_, (y - FY0) * sy_) for x, y in t]
mark_h = np.maximum(mark_h, raster([to_px(t) for t in arrows], fh, fw))
# (item 1131/1137: no RECYCLE moulded here; each bin says in Japanese what goes in it, on a label of its own over this (LABEL below))
front = front * (1 - mark_h) + 1.0 * mark_h
# (grime toward its foot, and a scuff or two)
dirt = np.clip((0.16 - Y) / 0.16, 0, 1) * (0.35 + 0.4 * streak[TOP_V[1]:, :fw])
front = front * (1 - 0.35 * dirt)
BODY[TOP_V[1]:, FRONT_U[0]:FRONT_U[1]] = front
HEIGHT[TOP_V[1]:, FRONT_U[0]:FRONT_U[1]] = blur(mark_h, 1)
# ---- the sides and back: the plastic, upright moulding lines every so often, the grime at the foot
sw = SIDE_U[1] - SIDE_U[0]
U = ((np.arange(sw) + 0.5) / sw)[None, :].repeat(fh, 0)
side = 0.68 + 0.05 * (Y[:, :1] / FY1) + 0.035 * (grain[TOP_V[1]:, SIDE_U[0]:SIDE_U[1]] - 0.5)
rib = (np.abs(((U * 10) % 1.0) - 0.5) < 0.035) & (Y > 0.70)
side = np.where(rib, side * 0.9, side)
dirt = np.clip((0.16 - Y[:, :1]) / 0.16, 0, 1) * (0.35 + 0.4 * streak[TOP_V[1]:, SIDE_U[0]:SIDE_U[1]])
side = side * (1 - 0.35 * dirt)
BODY[TOP_V[1]:, SIDE_U[0]:SIDE_U[1]] = side
HEIGHT[TOP_V[1]:, SIDE_U[0]:SIDE_U[1]] = blur(rib.astype(np.float32), 1) * -0.6
# ---- the rim's top, its inner walls and floor (the bottom quarter): the rim as the body, the walls darker down into it
tv = TOP_V[1] - TOP_V[0]
V = ((np.arange(tv) + 0.5) / tv)[:, None].repeat(AW, 1)
BODY[:TOP_V[1], :] = 0.66 + 0.03 * (grain[:TOP_V[1], :] - 0.5)
BODY[:128, :] *= np.clip(0.30 + 0.62 * (V[:128] / 0.5) ** 1.5, 0.30, 0.92)   # (the inner walls: rows 0 to 128, darker down into it)

# ---- (item 1131/1137) the words each bin says what it takes in Japanese, as a Japanese shop's bins do (ペットボトル, かん, びん: the moulded
# RECYCLE was the same on all three, and English): a label over the front where RECYCLE was, its picture the front's own plastic there
# (copied, so it can't be told from the front round it) with the word moulded white over it, as the arrows are; the three side by side in
# the middle of the rows the level faces have (rows 128 to 256), where only the foot's underside fell, never seen
LABEL = {"x": (-0.15, 0.15), "y": (0.705, 0.772), "lift": 0.0015, "cols": (176, 224), "rows": (168, 50)}
LABEL_WORDS = ("ペットボトル", "かん", "びん")
lx0, lx1 = LABEL["x"]
ly0, ly1 = LABEL["y"]
c0, cw = LABEL["cols"]
r0, rh = LABEL["rows"]
fi = lambda y: int(round((y - FY0) / (FY1 - FY0) * fh - 0.5))
fj = lambda x: int(round((x - FX0) / (FX1 - FX0) * fw - 0.5))
under = front[fi(ly0):fi(ly1) + 1, fj(lx0):fj(lx1) + 1]
cell_bg = under[np.linspace(0, under.shape[0] - 1, rh).round().astype(int)][:, np.linspace(0, under.shape[1] - 1, cw).round().astype(int)]
for k, word in enumerate(LABEL_WORDS):
    gw = glyphs(word, FONT_GOTHIC)
    mask = np.zeros((rh, cw), np.float32)
    if gw:
        ys = [p[1] for t in gw for p in t]
        xs = [p[0] for t in gw for p in t]
        # (the letters 4.5 cm high, no wider than 27 cm: the label's px a metre across it)
        ppm = cw / (lx1 - lx0)
        sc = min(0.045 * ppm / max(1e-6, max(ys) - min(ys)), 0.27 * ppm / max(1e-6, max(xs) - min(xs)))
        mask = raster([[(cw / 2 + x * sc, rh / 2 + y * sc) for x, y in t] for t in gw], rh, cw)
    cs = slice(c0 + k * cw, c0 + (k + 1) * cw)
    BODY[r0:r0 + rh, cs] = cell_bg * (1 - mask) + 1.0 * mask
    HEIGHT[r0:r0 + rh, cs] = blur(mask, 1)

# (all of it as a colour picture, the grey in each channel; its normals from the moulding's height)
body_rgb = np.repeat(np.clip(BODY, 0, 1)[:, :, None], 3, axis=2)
BODY_PIC = image("wheelie_body", body_rgb.astype(np.float32))
BODY_NRM = image("wheelie_body_n", to_normal(HEIGHT, 2.5), data=True)

# ---- the lid's picture (512 square, its top seen from above over x -0.32 to 0.32 and z -0.34 to 0.36): a dark charcoal plastic, the
# raised panel's edge a line darker, a fine grain
LW = 512
lid = 0.16 + 0.02 * (grain[:LW, :LW] - 0.5)
LX = ((np.arange(LW) + 0.5) / LW * 0.64 - 0.32)[None, :].repeat(LW, 0)
LZ = ((np.arange(LW) + 0.5) / LW * 0.70 - 0.34)[:, None].repeat(LW, 1)
edge = (np.abs(np.maximum(np.abs(LX) - 0.20, np.abs(LZ - 0.0) - 0.19)) < 0.006)
lid = np.where(edge, lid * 0.7, lid)
lid_rgb = np.stack([lid * 1.0, lid * 1.02, lid * 1.06], axis=2)
LID_PIC = image("wheelie_lid", np.clip(lid_rgb, 0, 1).astype(np.float32))

# ---- what's in each (one picture, three across: PET bottles, cans, glass bottles), seen from above over the floor's 0.52 x 0.56: each a
# heap of its things lying every way, each lit from one side, a dark gap between
IW, IH = 1536, 512
inside = np.zeros((IH, IW, 3), np.float32) + np.array(hx("#1a1b1d"), np.float32)
rng = np.random.default_rng(1125)
CW = IW // 3


def lying(cell, cx, cy, ang, length, width, profile, col, extra=None):
    """a thing lying on the heap, seen from above (`length` x `width` px, turned `ang`), its outline by `profile`: its half width along it
    ((t, k): t 0 at its foot to 1 at its mouth, k of its half width); painted over the cell lit from one side, a highlight along it, a soft
    shadow round it; `extra(paint, t, s)` may paint over it (t along it, s across it -1..1)"""
    h, w = cell.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
    c, s_ = math.cos(ang), math.sin(ang)
    lx = (xx - cx) * c + (yy - cy) * s_
    ly = -(xx - cx) * s_ + (yy - cy) * c
    t = (lx + length / 2) / length
    hw = np.interp(np.clip(t, 0, 1), [p[0] for p in profile], [p[1] for p in profile]) * width / 2
    d = np.maximum(np.abs(ly) - hw, np.maximum(-t, t - 1) * length)
    shadow = np.clip(1 - (d - 2) / 8, 0, 1) * 0.35
    cell *= (1 - shadow[:, :, None] * (d > 0)[:, :, None])
    cov = np.clip(0.5 - d, 0, 1)
    across = np.clip(ly / np.maximum(hw, 1e-3), -1, 1)
    lit = 0.75 + 0.18 * -across + 0.25 * np.exp(-((across + 0.45) ** 2) / 0.02)
    paint = np.array(col, np.float32)[None, None, :] * lit[:, :, None]
    if extra:
        paint = extra(paint, np.clip(t, 0, 1), across)
    cell[:] = cell * (1 - cov[:, :, None]) + paint * cov[:, :, None]


# (their outlines: a PET bottle's body, its shoulder in to the neck, the cap a little wider; a can straight, its ends barely round; a glass
# bottle's longer neck and the lip at its mouth)
PET = [(0.0, 0.82), (0.04, 1.0), (0.70, 1.0), (0.82, 0.42), (0.94, 0.42), (0.95, 0.5), (1.0, 0.5)]
CAN = [(0.0, 0.9), (0.02, 1.0), (0.98, 1.0), (1.0, 0.9)]
GLASS = [(0.0, 0.9), (0.03, 1.0), (0.60, 1.0), (0.74, 0.36), (0.96, 0.33), (0.97, 0.4), (1.0, 0.4)]


for kind in range(3):
    cell = inside[:, kind * CW:(kind + 1) * CW]
    n = (26, 34, 20)[kind]
    for _ in range(n):
        cx, cy, ang = rng.uniform(10, CW - 10), rng.uniform(10, IH - 10), rng.uniform(0, math.pi)
        if kind == 0:
            # (a PET bottle: clear with a blue cast, a label band round it, its cap at one end)
            band = [hx("#d9473c"), hx("#3a8c4e"), hx("#f2f2ee"), hx("#2b6fb5")][rng.integers(4)]
            cap = [hx("#2b6fb5"), hx("#f2f2ee"), hx("#e8922c")][rng.integers(3)]

            def pet(p, t, a, band=band, cap=cap):
                p = np.where(((t > 0.30) & (t < 0.58))[:, :, None], np.array(band, np.float32) * (0.8 + 0.3 * (1 - np.abs(a)))[:, :, None], p)
                return np.where((t > 0.94)[:, :, None], np.array(cap, np.float32) * (0.85 + 0.2 * (1 - np.abs(a)))[:, :, None], p)
            lying(cell, cx, cy, ang, rng.uniform(160, 190), rng.uniform(48, 58), PET, hx("#cfe2ec"), pet)
        elif kind == 1:
            # (a can: aluminium, its maker's colour round most of it, its ends a ring of bare metal lighter)
            band = [hx("#c8302b"), hx("#2a5fa8"), hx("#3e8a44"), hx("#d4a52a"), hx("#e8e6e0")][rng.integers(5)]

            def can(p, t, a, band=band):
                p = np.where(((t > 0.12) & (t < 0.88))[:, :, None], np.array(band, np.float32) * (0.75 + 0.35 * (1 - np.abs(a)))[:, :, None], p)
                return np.where(((t < 0.05) | (t > 0.95))[:, :, None], p * 1.15, p)
            lying(cell, cx, cy, ang, rng.uniform(100, 116), rng.uniform(56, 62), CAN, hx("#c4c8cc"), can)
        else:
            # (a glass bottle: brown, green or clear, a paper label round its body, its long neck to the mouth)
            col = [hx("#6a3b18"), hx("#2f6a3a"), hx("#cfdcd6")][rng.integers(3)]
            label = [hx("#efe6cf"), hx("#e9e2d2"), hx("#d8c9a3")][rng.integers(3)]

            def glass(p, t, a, label=label):
                return np.where(((t > 0.18) & (t < 0.48))[:, :, None], np.array(label, np.float32) * (0.8 + 0.25 * (1 - np.abs(a)))[:, :, None], p)
            lying(cell, cx, cy, ang, rng.uniform(176, 206), rng.uniform(56, 64), GLASS, col, glass)
# (painted at 512 a cell, kept at 256: the game halves a picture over 1024 across before it's on the card (scene/render/textureCap), so
# 1536 across was downloaded only to be drawn at 768)
inside = inside.reshape(IH // 2, 2, IW // 2, 2, 3).mean(axis=(1, 3))
INSIDE_PIC = image("wheelie_inside", np.clip(inside, 0, 1).astype(np.float32))

M = {
    "body": pbr("WheelieBody", (1, 1, 1), tex=BODY_PIC, nrm=BODY_NRM, nrm_strength=1.0, rough=0.6),
    "lid": pbr("WheelieLid", (1, 1, 1), tex=LID_PIC, rough=0.5),
    "inside": pbr("WheelieInside", (1, 1, 1), tex=INSIDE_PIC, rough=0.7),
    "rubber": pbr("WheelieRubber", hx("#202022"), rough=0.85),
    "steel": pbr("WheelieSteel", hx("#8d949a"), rough=0.35, metal=0.8),
    "dark": pbr("WheelieDark", hx("#2b2c30"), rough=0.6),
}
parts = []


def link(name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = smooth
    parts.append(o)
    return o


def body_uv(co, n, inner):
    """where a point of the body falls on its picture, by which way its whole face looks (each face all in one part of the picture: a face
    split between two parts was smeared across the picture between them); Blender's frame in, the game's worked out"""
    x, y, z = co.x, co.z, -co.y
    ang = math.atan2(x, z)
    u = (ang % (2 * math.pi)) / (2 * math.pi)
    if inner:
        # (its inner walls: rows 0 to 128, round them, from the floor (dark, deep in) up to the rim)
        return (u, (y - FLOOR_Y) / (RIM_Y - FLOOR_Y) * 128 / AW)
    if abs(n.z) > 0.7:
        # (what lies level: the rim's top, the lip's underside, the foot: rows 128 to 256, from above)
        return ((x + 0.32) / 0.64, (128 + (z + 0.32) / 0.64 * 128) / AW)
    if -n.y > 0.55:
        return front_uv(x, y)
    # (round the sides and back, by the angle round the middle)
    return ((SIDE_U[0] + u * (SIDE_U[1] - SIDE_U[0])) / AW, (TOP_V[1] + y / FY1 * (AW - TOP_V[1])) / AW)


def front_uv(x, y):
    px, py = front_px(x, y)
    return (px / AW, py / AW)


# ---------------------------------------------------------------- the body
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
rings = []
for y, w, d, inset in ROWS:
    rings.append([bm.verts.new(P(x, y, z)) for x, z in outline(w, d, CORNER_R, inset)])
# (the lip: out at the rim's foot, up its edge to the top; then the rim's top in to the inner wall, down it to the floor)
w_r, d_r = LEVELS[-1][1], LEVELS[-1][2]
rings.append([bm.verts.new(P(x, LEVELS[-1][0], z)) for x, z in outline(w_r + 2 * LIP, d_r + 2 * LIP, CORNER_R + LIP, 0)])
rings.append([bm.verts.new(P(x, RIM_Y, z)) for x, z in outline(w_r + 2 * LIP, d_r + 2 * LIP, CORNER_R + LIP, 0)])
rings.append([bm.verts.new(P(x, RIM_Y, z)) for x, z in outline(w_r - 2 * WALL, d_r - 2 * WALL, CORNER_R - WALL * 0.5, 0)])
w_f, d_f = size_at(FLOOR_Y)
rings.append([bm.verts.new(P(x, FLOOR_Y, z)) for x, z in outline(w_f - 2 * WALL - 0.008, d_f - 2 * WALL - 0.008, CORNER_R - WALL * 0.5, 0)])
for a, b in zip(rings, rings[1:]):
    for i in range(N_OUT):
        i2 = (i + 1) % N_OUT
        bm.faces.new((a[i], a[i2], b[i2], b[i]))
tub_fill(bm, rings[0], flip=True)
tub_fill(bm, rings[-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
# (its inner walls facing in to the middle and its floor up: the tub's a closed shell, so recalc_face_normals has them so already; made
# sure of)
inner_vs = set(rings[-2]) | set(rings[-1])
inner = [f for f in bm.faces if all(v in inner_vs for v in f.verts)]
for f in inner:
    want_in = f.calc_center_median()
    n = f.normal
    # (an inner wall faces toward the middle; the floor up)
    if (n.x * want_in.x + n.y * want_in.y) > 0 and abs(n.z) < 0.5:
        f.normal_flip()
    if abs(n.z) >= 0.5 and n.z < 0:
        f.normal_flip()
inner_set = set(inner)
for f in bm.faces:
    for lp in f.loops:
        lp[uvl].uv = body_uv(lp.vert.co, f.normal, f in inner_set)
body = link("WheelieBody", bm, M["body"])
body.data.set_sharp_from_angle(angle=math.radians(50))

# ---------------------------------------------------------------- what's in it: a slab of its things a little over the floor (each kind its
# own node, its third of the picture)
for kind in range(3):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    ring = [bm.verts.new(P(x, FLOOR_Y + 0.006, z)) for x, z in outline(w_f - 2 * WALL - 0.014, d_f - 2 * WALL - 0.014, CORNER_R - WALL * 0.5 - 0.003, 0)]
    faces = tub_fill(bm, ring)
    hw_, hd_ = (w_f - 2 * WALL) / 2, (d_f - 2 * WALL) / 2
    for f in bm.faces:
        for lp in f.loops:
            x, z = lp.vert.co.x, -lp.vert.co.y
            lp[uvl].uv = ((kind + (x / hw_ * 0.5 + 0.5)) / 3, z / hd_ * 0.5 + 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.z < 0:
            f.normal_flip()
    link(f"WheelieInside{kind}", bm, M["inside"], smooth=False)

# ---------------------------------------------------------------- (item 1131/1137) each bin's word: a label 1.5 mm proud of the front where
# RECYCLE was, its own node (the game puts each bin's on it), in the body's picture and material (tinted with its body, drawn with it)
for kind in range(len(LABEL_WORDS)):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    zf = lambda y: size_at(y)[1] / 2 + LABEL["lift"]
    pts = [(lx0, ly0), (lx1, ly0), (lx1, ly1), (lx0, ly1)]
    vs = [bm.verts.new(P(x, y, zf(y))) for x, y in pts]
    f = bm.faces.new(vs)
    f.normal_update()
    if f.normal.dot(P(0, 0, 1)) < 0:
        f.normal_flip()
    for lp in f.loops:
        x, y = lp.vert.co.x, lp.vert.co.z
        lp[uvl].uv = ((c0 + kind * cw + (x - lx0) / (lx1 - lx0) * cw) / AW, (r0 + (y - ly0) / (ly1 - ly0) * rh) / AW)
    link(f"WheelieLabel{kind}", bm, M["body"], smooth=False)

# ---------------------------------------------------------------- the lid
LID_W = w_r + 2 * (LIP + LID_OVER)
LID_BACK = -(d_r / 2 + LIP + 0.004)        # its back edge, along the hinge
LID_FRONT_Z = d_r / 2 + LIP + LID_FRONT
HINGE_Z = LID_BACK
y0, y1 = RIM_Y + 0.004, RIM_Y + 0.004 + LID_T


def slab(bm, x0, x1, ya, yb, z0, z1, r):
    """a slab's outline round-cornered (`r`) from above, from ya to yb, closed top and bottom"""
    pts = []
    for cx, cz, a0 in ((x1 - r, z1 - r, math.pi / 2), (x1 - r, z0 + r, 0.0), (x0 + r, z0 + r, -math.pi / 2), (x0 + r, z1 - r, math.pi)):
        for k in range(3):
            a = a0 - k * math.pi / 4
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    lo = [bm.verts.new(P(x, ya, z)) for x, z in pts]
    hi = [bm.verts.new(P(x, yb, z)) for x, z in pts]
    for i in range(len(pts)):
        i2 = (i + 1) % len(pts)
        bm.faces.new((lo[i], lo[i2], hi[i2], hi[i]))
    mirror_fill(bm, hi, 3)
    mirror_fill(bm, list(reversed(lo)), 3)


bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
slab(bm, -LID_W / 2, LID_W / 2, y0, y1, LID_BACK, LID_FRONT_Z - 0.012, 0.03)
# (the raised panel on its top)
slab(bm, -0.20, 0.20, y1 - 0.002, y1 + 0.014, -0.19, 0.19, 0.04)
# (the lifting lip down along its front: out a little past its front, down past the rim's lip)
slab(bm, -LID_W / 2 + 0.03, LID_W / 2 - 0.03, RIM_Y - 0.03, y1 - 0.004, LID_FRONT_Z - 0.026, LID_FRONT_Z, 0.008)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
for f in bm.faces:
    for lp in f.loops:
        x, z = lp.vert.co.x, -lp.vert.co.y
        lp[uvl].uv = ((x + 0.32) / 0.64, (z + 0.34) / 0.70)
lid_o = link("WheelieLid", bm, M["lid"])
lid_o.data.set_sharp_from_angle(angle=math.radians(50))
# (its origin on the hinge's line: the game lifts it there)
hinge = P(0.0, HINGE_Y, HINGE_Z)
lid_o.data.transform(__import__("mathutils").Matrix.Translation(-hinge))
lid_o.location = hinge


# ---------------------------------------------------------------- wheels, axle, handle, feet
def box(name, c, size, mat, bmx=None):
    """a box (the game's frame: centre c, size (x, y, z)) into `bmx` (or its own object), flat"""
    own = bmx is None
    b = bmesh.new() if own else bmx
    made = bmesh.ops.create_cube(b, size=1.0)
    for v in made["verts"]:
        v.co = P(c[0] + v.co.x * size[0], c[1] + v.co.z * size[1], c[2] - v.co.y * size[2])
    if own:
        return link(name, b, mat, smooth=False)
    return None


def cyl(bmx, c, r, length, sides=16):
    """a round along x (a wheel, the axle, a bar) centred at c, its ends closed in ladders"""
    rings_ = []
    for e in (-length / 2, length / 2):
        rings_.append([bmx.verts.new(P(c[0] + e, c[1] + r * math.cos(2 * math.pi * k / sides), c[2] + r * math.sin(2 * math.pi * k / sides))) for k in range(sides)])
    for k in range(sides):
        k2 = (k + 1) % sides
        bmx.faces.new((rings_[0][k], rings_[0][k2], rings_[1][k2], rings_[1][k]))
    ladder_fill(bmx, rings_[1])
    ladder_fill(bmx, list(reversed(rings_[0])))


AXLE_Z = -(LEVELS[0][2] / 2) - 0.022              # behind the foot's back, clear of it
WHEEL_X = LEVELS[0][1] / 2 + 0.008 + WHEEL_W / 2 + 0.006
bm = bmesh.new()
for sx in (-1, 1):
    cyl(bm, (sx * WHEEL_X, WHEEL_R, AXLE_Z), WHEEL_R, WHEEL_W, 16)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
wheels = link("WheelieWheels", bm, M["rubber"])
wheels.data.set_sharp_from_angle(angle=math.radians(50))
bm = bmesh.new()
cyl(bm, (0.0, WHEEL_R, AXLE_Z), AXLE_R, 2 * WHEEL_X + WHEEL_W * 0.6, 8)
# (the lift bar across the channel, a finger's room off its floor)
bar_y = 0.34
bar_z = size_at(bar_y)[1] / 2 - CH_DEPTH + 0.014
cyl(bm, (0.0, bar_y, bar_z), 0.009, 2 * CH_IN + 0.008, 8)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
steel = link("WheelieSteel", bm, M["steel"])
steel.data.set_sharp_from_angle(angle=math.radians(50))
bm = bmesh.new()
# (the handle bar behind the top, under the hinge, on two brackets out from the back)
back_z = -(size_at(0.95)[1] / 2)
cyl(bm, (0.0, 0.952, back_z - 0.048), 0.016, 0.42, 10)
for sx in (-1, 1):
    box(None, (sx * 0.17, 0.952, back_z - 0.022), (0.03, 0.05, 0.052), None, bm)
    # (the axle's brackets: from the foot's back corners down round the axle)
    box(None, (sx * (LEVELS[0][1] / 2 - 0.05), WHEEL_R + 0.012, AXLE_Z + 0.012), (0.034, 0.07, 0.05), None, bm)
    # (the front feet under the foot's front corners)
    box(None, (sx * 0.16, FOOT_Y / 2, LEVELS[0][2] / 2 - 0.05), (0.06, FOOT_Y, 0.05), None, bm)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
dark = link("WheelieDark", bm, M["dark"])
dark.data.set_sharp_from_angle(angle=math.radians(50))

root = bpy.data.objects.new("WheelieBin", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("WHEELIEBIN_TRIS", sum(tris.values()), tris)
print("WHEELIEBIN_SIZE", "rim", round(w_r + 2 * LIP, 3), "deep", round(d_r + 2 * LIP, 3), "hinge", round(HINGE_Z, 3), "axle", round(AXLE_Z, 3), "wheel x", round(WHEEL_X, 3))
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    target = P(0, 0.55, 0)
    cam.location = P(1.3, 1.45, 2.1)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.2, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
    # (the body tinted navy for the preview, as the game has it)
    M["body"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.18, 0.25, 0.45, 1)
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "wheeliebin.glb"),
            os.path.join(PROJECT, "blender", "wheeliebin.blend"), PREVIEW)
if PREVIEW:
    # (and one with its lid up as the game lifts it, after it's out: what's in it, and the lid clear of the handle; only the PET bottles in)
    lid_o.rotation_euler.x = math.radians(-105)
    for o in parts:
        if o.name.startswith("WheelieInside") and o.name != "WheelieInside0":
            o.hide_render = True
    cam.location = P(0.95, 1.75, 1.35)
    cam.rotation_euler = (P(0, 0.85, -0.05) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.render.filepath = PREVIEW.replace(".png", "-open.png")
    bpy.ops.render.render(write_still=True)
print("WHEELIEBIN_DONE")
