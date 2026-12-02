"""The recycling bins before the shop, made after the owner's own (items 1123 to 1125: 「這三張紙拿掉，然後我需要複刻一份 就是3個垃圾桶 用
hover 也能辨別的出差異。」「也能互動打開」「複刻候取代掉它」; item 1114 had his trash_can.glb, Sketchfab's, each bin one mesh with its lid, so
no lid could lift): one wheelie bin, its lid its own piece hinged along its back: wheeledRecyclingBins.glb.

Its nodes, in the game's frame (y up, its front toward +z, its foot's middle at the origin; metres, a real 240-litre bin's size: 0.56
across at its rim, 0.61 deep with its handle, 1.06 tall with its lid shut):
- "WheelieBody": the moulded tub, narrower at its foot, flared out at its shoulder two thirds up to its rim; a channel down the lower front
  with the lift bar across it (in WheelieSteel); a lip round its rim; open at the top, its walls folded in over the rim and down to its
  floor under it, so what's in it shows with the lid up.
- "WheelieInside0" to "WheelieInside2": what's in it, on that floor: its tied bags (item 1153, the owner's 「貼圖不太像，記得有垃圾袋」:
  what's put out is bagged, items 208 and 318), three a bin, the film showing what's in them through it (PET bottles, cans, glass bottles;
  the game keeps each bin's own), squeezed in by its walls, under its lid shut.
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
mcx, mcy, mr = 0.0, 0.815, 0.055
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
g = glyphs("RECYCLE", FONT_GOTHIC)
if g:
    ys = [p[1] for t in g for p in t]
    xs = [p[0] for t in g for p in t]
    k = 0.042 / max(1e-6, max(ys) - min(ys))
    k = min(k, 0.30 / max(1e-6, max(xs) - min(xs)))
    mark_h = np.maximum(mark_h, raster([to_px([(x * k, 0.705 + y * k) for x, y in t]) for t in g], fh, fw))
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

# ---- what's in each: its tied bags (item 1153: the old picture of its things lying loose on its floor didn't look it). One picture four
# across, a cell each: a bag's film over what's in it (PET bottles, cans, glass bottles), seen from above round the bag's middle (its
# neck): its things pressed against the film, the film milky over them, gathered in pleats in to the neck, a crinkle's sheen across it,
# its sides down into the shade at its edge; the fourth cell the knot's twisted film (its upper half) and its ears' (its lower)
BS = 512                                   # a cell as painted (kept at half: 256 a cell, the picture 1024 x 256)
rng = np.random.default_rng(1153)
_yy, _xx = np.mgrid[0:BS, 0:BS].astype(np.float32) + 0.5
NX, NZ = _xx / BS * 2 - 1, _yy / BS * 2 - 1   # (-1 to 1 across a cell: the bag's own frame, its neck at the middle)
RR, TH = np.hypot(NX, NZ), np.arctan2(NZ, NX)
FILM = np.array(hx("#e2e8eb"), np.float32)


def crinkle(cx, cy, oct_=4):
    """a crinkled film's lines: thin ridges along the middle contour of a noise (1 on a ridge, 0 off it)"""
    n = fbm(BS, cx, cy, oct_)
    return 1 - np.abs(2 * n - 1)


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


bags_pic = np.zeros((BS, BS * 4, 3), np.float32)
SC = 1.3                                   # (the things' sizes as the old picture had them, 985 px a metre, at this one's 1,280)
for kind in range(3):
    # (what's in the bag, close against its film (a bag's 0.4 m across the cell: 1,280 px a metre as painted): heaped every way over the
    # bag's dim inside)
    cell = np.zeros((BS, BS, 3), np.float32) + np.array(hx("#3d4349"), np.float32)
    n = (30, 44, 22)[kind]
    for _ in range(n):
        cx, cy, ang = rng.uniform(0, BS), rng.uniform(0, BS), rng.uniform(0, math.pi)
        if kind == 0:
            # (a PET bottle: clear with a blue cast, a label band round it, its cap at one end)
            band = [hx("#d9473c"), hx("#3a8c4e"), hx("#f2f2ee"), hx("#2b6fb5")][rng.integers(4)]
            cap = [hx("#2b6fb5"), hx("#f2f2ee"), hx("#e8922c")][rng.integers(3)]

            def pet(p, t, a, band=band, cap=cap):
                p = np.where(((t > 0.30) & (t < 0.58))[:, :, None], np.array(band, np.float32) * (0.8 + 0.3 * (1 - np.abs(a)))[:, :, None], p)
                return np.where((t > 0.94)[:, :, None], np.array(cap, np.float32) * (0.85 + 0.2 * (1 - np.abs(a)))[:, :, None], p)
            lying(cell, cx, cy, ang, SC * rng.uniform(160, 190), SC * rng.uniform(48, 58), PET, hx("#cfe2ec"), pet)
        elif kind == 1:
            # (a can: aluminium, its maker's colour round most of it, its ends a ring of bare metal lighter)
            band = [hx("#c8302b"), hx("#2a5fa8"), hx("#3e8a44"), hx("#d4a52a"), hx("#e8e6e0")][rng.integers(5)]

            def can(p, t, a, band=band):
                p = np.where(((t > 0.12) & (t < 0.88))[:, :, None], np.array(band, np.float32) * (0.75 + 0.35 * (1 - np.abs(a)))[:, :, None], p)
                return np.where(((t < 0.05) | (t > 0.95))[:, :, None], p * 1.15, p)
            lying(cell, cx, cy, ang, SC * rng.uniform(100, 116), SC * rng.uniform(56, 62), CAN, hx("#c4c8cc"), can)
        else:
            # (a glass bottle: brown, green or clear, a paper label round its body, its long neck to the mouth)
            col = [hx("#6a3b18"), hx("#2f6a3a"), hx("#cfdcd6")][rng.integers(3)]
            label = [hx("#efe6cf"), hx("#e9e2d2"), hx("#d8c9a3")][rng.integers(3)]

            def glass(p, t, a, label=label):
                return np.where(((t > 0.18) & (t < 0.48))[:, :, None], np.array(label, np.float32) * (0.8 + 0.25 * (1 - np.abs(a)))[:, :, None], p)
            lying(cell, cx, cy, ang, SC * rng.uniform(176, 206), SC * rng.uniform(56, 64), GLASS, col, glass)
    # (the film over it: milky, more so where it's folded; gathered in to the neck, nothing seen through it there, its pleats running in to
    # it light and dark; a crinkle's sheen across it and its fine dark creases; its sides down into the shade at its edge)
    f = 0.38 + 0.2 * fbm(BS, 5, 5, 4)
    pleat = smooth(0.60, 0.12, RR)
    f = np.clip(f + 0.55 * pleat, 0, 0.94)
    out = cell * (1 - f[..., None]) + FILM * f[..., None]
    ribs = 0.5 + 0.5 * np.sin(TH * 13 + 2.5 * fbm(BS, 3, 3, 3))
    out *= (1 + 0.32 * pleat * (ribs - 0.5))[..., None]
    sheen = smooth(0.90, 0.985, crinkle(7, 7)) * (1 - 0.6 * pleat)
    crease = smooth(0.93, 0.99, crinkle(11, 11))
    out = out * (1 - 0.22 * crease)[..., None]
    out = out + 0.55 * sheen[..., None] * (1 - out)
    out *= (1 - 0.42 * smooth(0.68, 1.0, RR))[..., None]
    bags_pic[:, kind * BS:(kind + 1) * BS] = out
# (the knot's twisted film in the fourth cell's upper half (its rows toward 0): ribs slanting round it; its ears' film in the lower:
# creased along their length, a little darker toward their ends; the crinkle's sheen over both)
twist = 0.5 + 0.5 * np.sin((NX * 2.0 + NZ * 6.0) * math.pi + 1.5 * fbm(BS, 3, 3, 3))
along = 0.5 + 0.5 * np.sin(NX * 9 * math.pi + 1.2 * fbm(BS, 4, 4, 3))
shade = np.where(NZ < 0, 0.70 + 0.24 * twist, 0.84 + 0.14 * along - 0.18 * smooth(0.5, 1.0, NZ))
knot = FILM[None, None, :] * shade[..., None]
knot = knot + 0.5 * smooth(0.90, 0.985, crinkle(9, 9))[..., None] * (1 - knot)
bags_pic[:, 3 * BS:] = knot
# (painted at 512 a cell, kept at 256: the game halves a picture over 1024 across before it's on the card (scene/render/textureCap))
bags_pic = bags_pic.reshape(BS // 2, 2, BS * 2, 2, 3).mean(axis=(1, 3))
BAGS_PIC = image("wheelie_bags", np.clip(bags_pic, 0, 1).astype(np.float32))

M = {
    "body": pbr("WheelieBody", (1, 1, 1), tex=BODY_PIC, nrm=BODY_NRM, nrm_strength=1.0, rough=0.6),
    "lid": pbr("WheelieLid", (1, 1, 1), tex=LID_PIC, rough=0.5),
    "bags": pbr("WheelieBags", (1, 1, 1), tex=BAGS_PIC, rough=0.4),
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

# ---------------------------------------------------------------- what's in it: its tied bags (each kind its own node, its cell of the
# picture), on the floor and up toward the rim, pressed in by the walls, under the lid shut
IN_FOOT = (w_f - 2 * WALL - 0.008, d_f - 2 * WALL - 0.008)   # the inner walls across and deep at the floor, and at the rim (the tub's rings)
IN_RIM = (w_r - 2 * WALL, d_r - 2 * WALL)
IN_R = CORNER_R - WALL * 0.5
FIT = 0.006                          # kept off the walls
BAG_TOP = RIM_Y - 0.014              # nothing over it: the lid shut lies on the rim, its underside 4 mm over it
BAG_SEG = 12                         # round a bag (10 showed its corners round its belly from above)
# (a bag's rings, foot to neck: of its foot's size out, of its height up: its foot a little into the floor, its belly out, its shoulder
# in, its neck gathered)
BAG_RINGS = [(1.00, -0.06), (1.05, 0.48), (0.66, 0.90), (0.13, 1.00)]
UV_K = 1.12                          # its foot's size, of its cell's half (its belly inside the cell)
# (each bin's three: its foot's middle (x, z) and half across and deep, its turn, its height over the floor, which way its knot leans; the
# two at the back side by side, the big one at the front leaning on them; the glass ones' less full, lower)
BAGS = [
    [((-0.120, -0.118), (0.160, 0.165), 0.35, 0.094, 0.8), ((0.130, -0.105), (0.148, 0.175), -0.45, 0.082, 2.6),
     ((-0.010, 0.140), (0.240, 0.150), 0.06, 0.100, -1.9)],
    [((0.115, -0.125), (0.165, 0.158), -0.30, 0.090, 2.2), ((-0.135, -0.090), (0.140, 0.185), 0.50, 0.096, 0.4),
     ((0.020, 0.150), (0.235, 0.140), -0.10, 0.086, -1.2)],
    [((-0.100, -0.060), (0.170, 0.215), 0.20, 0.088, 1.4), ((0.140, -0.020), (0.130, 0.250), -0.15, 0.078, -2.8),
     ((0.000, 0.190), (0.200, 0.100), 0.00, 0.066, -0.6)],
]


def fit_in(x, z, y):
    """a point pulled in to the inner walls (their rounded outline at its height, FIT off them): what's in it is pressed against them"""
    k = min(1.0, max(0.0, (y - FLOOR_Y) / (RIM_Y - FLOOR_Y)))
    hx_ = (IN_FOOT[0] + (IN_RIM[0] - IN_FOOT[0]) * k) / 2 - FIT
    hz_ = (IN_FOOT[1] + (IN_RIM[1] - IN_FOOT[1]) * k) / 2 - FIT
    ax, az, cx_, cz_ = abs(x), abs(z), hx_ - IN_R, hz_ - IN_R
    if ax > cx_ and az > cz_:
        dx, dz = ax - cx_, az - cz_
        d = math.hypot(dx, dz)
        if d > IN_R:
            ax, az = cx_ + dx * IN_R / d, cz_ + dz * IN_R / d
    else:
        ax, az = min(ax, hx_), min(az, hz_)
    return math.copysign(ax, x), math.copysign(az, z)


def bag(bm, uv_of, kind, mid, half, turn, height, lean, rnd):
    """one tied bag into `bm`: its body round its middle, BAG_RINGS up from its foot (a little lumpy: what's in it), its neck closed across
    (a ladder) under its knot; the knot a six-sided stub leaning `lean`'s way, its ends closed across; its two ears (the tied handles) out
    either side of it, laid down toward the bag. `uv_of` takes each point's place in the picture"""
    cx, cz = mid
    ca, sa = math.cos(turn), math.sin(turn)
    faces = []
    rings = []
    for j, (k, up) in enumerate(BAG_RINGS):
        ring = []
        for s in range(BAG_SEG):
            a = 2 * math.pi * s / BAG_SEG
            lump = 1 + (rnd.uniform(-0.06, 0.06) if j in (1, 2) else 0)
            lx, lz = half[0] * k * lump * math.cos(a), half[1] * k * lump * math.sin(a)
            y = FLOOR_Y + height * up * (1 + (rnd.uniform(-0.08, 0.05) if j == 2 else 0))
            x, z = fit_in(cx + lx * ca - lz * sa, cz + lx * sa + lz * ca, y)
            v = bm.verts.new(P(x, min(y, BAG_TOP), z))
            uv_of[v] = ((kind + 0.5 + 0.5 * lx / (half[0] * UV_K)) / 4, 0.5 + 0.5 * lz / (half[1] * UV_K))
            ring.append(v)
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        for s in range(BAG_SEG):
            s2 = (s + 1) % BAG_SEG
            faces.append(bm.faces.new((r0[s], r0[s2], r1[s2], r1[s])))
    faces += ladder_fill(bm, rings[-1])
    axis_at = P(cx, FLOOR_Y + height * 0.5, cz)
    for f in faces:
        # (each facing out from the bag's middle, its neck's top up: a new face's normal is worked out first, it's nought till then)
        f.normal_update()
        if (f.calc_center_median() - axis_at).dot(f.normal) < 0:
            f.normal_flip()
    # (the knot: from the neck's top, leaning)
    tilt = 0.45
    ax_ = Vector((math.cos(lean) * math.sin(tilt), math.cos(tilt), math.sin(lean) * math.sin(tilt)))   # the game's frame
    side = Vector((-math.sin(lean), 0.0, math.cos(lean)))
    fwd_ = ax_.cross(side).normalized()
    base = Vector((cx, FLOOR_Y + height - 0.004, cz))
    knot_rings = []
    for e, r in ((0.0, 0.016), (0.024, 0.012)):
        ring = []
        for s in range(6):
            a = 2 * math.pi * s / 6
            p = base + ax_ * e + side * (r * math.cos(a)) + fwd_ * (r * math.sin(a))
            v = bm.verts.new(P(p.x, p.y, p.z))
            uv_of[v] = ((3 + 0.1 + 0.8 * s / 6) / 4, 0.05 + 0.35 * e / 0.024)
            ring.append(v)
        knot_rings.append(ring)
    kf = [bm.faces.new((knot_rings[0][s], knot_rings[0][(s + 1) % 6], knot_rings[1][(s + 1) % 6], knot_rings[1][s])) for s in range(6)]
    kf += ladder_fill(bm, knot_rings[1]) + ladder_fill(bm, list(reversed(knot_rings[0])))
    knot_mid = base + ax_ * 0.012
    for f in kf:
        f.normal_update()
        if (f.calc_center_median() - P(knot_mid.x, knot_mid.y, knot_mid.z)).dot(f.normal) < 0:
            f.normal_flip()
    # (the ears: from the stub's top out either side, flopped down toward the bag; each a leaf, its two faces back to back a hair apart)
    top = base + ax_ * 0.024
    for sgn in (-1, 1):
        d = Vector((math.cos(lean + sgn * 1.15), -0.30, math.sin(lean + sgn * 1.15))).normalized()
        across = d.cross(Vector((0.0, 1.0, 0.0))).normalized()
        pts = [top + across * 0.010, top - across * 0.010, top + d * 0.046 - across * 0.005, top + d * 0.046 + across * 0.005]
        lift = d.cross(across).normalized() * 0.0006
        for face_sgn in (1, -1):
            vs = []
            for q, (u, w) in zip(pts, ((0.1, 0.55), (0.9, 0.55), (0.7, 0.95), (0.3, 0.95))):
                q2 = q + lift * face_sgn
                v = bm.verts.new(P(q2.x, min(q2.y, BAG_TOP), q2.z))
                uv_of[v] = ((3 + u) / 4, w)
                vs.append(v)
            f = bm.faces.new(vs if face_sgn > 0 else list(reversed(vs)))
            f.normal_update()
            want = lift * face_sgn
            if f.normal.dot(P(want.x, want.y, want.z) - P(0, 0, 0)) < 0:
                f.normal_flip()


for kind in range(3):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    uv_of = {}
    rnd = __import__("random").Random(1153 + kind)
    for mid, half, turn, height, lean in BAGS[kind]:
        bag(bm, uv_of, kind, mid, half, turn, height, lean, rnd)
    for f in bm.faces:
        for lp in f.loops:
            lp[uvl].uv = uv_of[lp.vert]
    top_y = max(v.co.z for v in bm.verts)
    print("WHEELIEBIN_BAGS", kind, "tris", sum(len(f.verts) - 2 for f in bm.faces), "top", round(top_y, 4), "lid at", round(RIM_Y + 0.004, 4))
    assert top_y <= BAG_TOP + 1e-6, "a bag over the rim"
    o = link(f"WheelieInside{kind}", bm, M["bags"])
    o.data.set_sharp_from_angle(angle=math.radians(50))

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
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "wheeledRecyclingBins.glb"),
            os.path.join(PROJECT, "blender", "wheeliebin.blend"), PREVIEW)
if PREVIEW:
    # (and one with its lid up as the game lifts it, after it's out: what's in it, and the lid clear of the handle; only the PET bottles'
    # bags in)
    lid_o.rotation_euler.x = math.radians(-105)
    for o in parts:
        if o.name.startswith("WheelieInside") and o.name != "WheelieInside0":
            o.hide_render = True
    cam.location = P(0.95, 1.75, 1.35)
    cam.rotation_euler = (P(0, 0.85, -0.05) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.render.filepath = PREVIEW.replace(".png", "-open.png")
    bpy.ops.render.render(write_still=True)
print("WHEELIEBIN_DONE")
