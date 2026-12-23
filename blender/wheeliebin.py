"""The recycling bins before the shop, made after the owner's own (items 1123 to 1125: 「這三張紙拿掉，然後我需要複刻一份 就是3個垃圾桶 用
hover 也能辨別的出差異。」「也能互動打開」「複刻候取代掉它」; item 1114 had his trash_can.glb, Sketchfab's, each bin one mesh with its lid, so
no lid could lift): one wheelie bin, its lid its own piece hinged along its back: wheeledRecyclingBins.glb.

Its nodes, in the game's frame (y up, its front toward +z, its foot's middle at the origin; metres, a real 240-litre bin's size: 0.56
across at its rim, 0.61 deep with its handle, 1.06 tall with its lid shut):
- "WheelieBody": the moulded tub, narrower at its foot, flared out at its shoulder two thirds up to its rim; a channel down the lower front
  with the lift bar across it (in WheelieParts); a lip round its rim; open at the top, its walls folded in over the rim and down to its
  floor under it, so what's in it shows with the lid up.
- "WheelieInside0" to "WheelieInside2": what's in it (the game keeps each bin's own): a clear liner bag, its mouth turned out over the
  rim and hanging a little down outside it (item 1153, the owner's 「貼圖不太像，記得有垃圾袋」: what's put out is bagged, items 208 and
  318); in it, its things themselves (item 1177, the owner's 「看起來不太像」 on 1153's tied bags, their film over a picture of what was in
  them: from over the bin, white lumps with patches of colour): PET bottles (clear, a label round each, a coloured cap), cans (their makers'
  colours, bare metal at their ends) or glass bottles (brown, green, clear, a paper label, a long neck), lying every way on a layer of more
  of them (that layer a picture, its top a little over the floor), all under the lid shut.
- "WheelieLid": its lid, its origin on the hinge's line along its back (along x): a slab over the rim and its lip, a raised panel on its
  top, a lip down along its front to lift it by.
- "WheelieParts": the wheels (black tyres on pressed rims), the axle, the lift bar, the handle bar behind the top and its two brackets, the
  axle's two brackets, the front feet, the pedal's bearings.
- "WheelieLabel0" to "WheelieLabel2" (item 1191, the owner's 「這邊也得有圖示，畢竟環境是在日本」): the sticker on its front's upper band
  saying in Japanese what goes in, as a Japanese shop's sorted bins have: a band of its colour across its top with the word (ペットボトル,
  かん, びん), under it the thing's picture and the marks Japan prints on them (the PET bottle's triangle of arrows round its 1; the
  aluminium and steel cans' two-arrow rings round アルミ and スチール; glass bottles have none: a beer bottle, an isshōbin and a shōchū
  bottle), and a line of what to do first (caps and labels off, rinsed); each its own cell of the insides' picture, the game puts each
  bin's own on it.
The body's picture is a light grey plastic (the game tints it by what goes in, as the old cart's bins were: PET bottles navy, cans mustard,
glass grey), 資源ごみ moulded into its shoulder under the sticker (the chasing arrows and RECYCLE that were there gone, item 1191). Item
1279, the owner's 「注意一下，這邊也得是卡通材質」 over the bins and the dumpster beside them: all of it painted as the shop's cartoon
pictures are (flat tones, hard edges, ink lines): the plastic one flat grey (no grain, no grime at its foot), the moulded word white with its
edge's shade drawn down and right of it (no normal map: it was raised by one, shaded soft), the inside's walls darker in steps; what's in
each lying flat in two tones, a highlight stripe along it, an ink line round it and a hard shadow down and right (they were lit soft, round,
in soft shadows), the liner's film flat with crisp creases; the stickers clean (no wear, no grime toward their edges).
Item 1863 (the owner's, 2026-12-24: 「垃圾桶的材質感、舊化感得出來，輪子得黑色，整體須符合實際。」, a red ring round a wheel, grey): the wheels, the
feet and the handle were grey because their plain colours, written as a screen shows them, were taken for linear light (#202022 drawn as #636366);
painted now, they come out as written. Used bins, each its own way (binwear.py): the tub's, the lid's and the small parts' pictures one picture
(WheelieAtlas), a cell of it for each bin's tub in its own colour (the game moves the tub's places in the picture to its bin's cell: BODY_CELL,
LID_CELL), with the sun's bleach, mud up from the ground, rain down from the rim, white where it's rubbed; the stickers faded, scratched, a
corner of each come unstuck and curling. The tub: a taller rim, gussets under it, three ribs up each side; the wheels turned (a tyre, its rim let
in, a hub cap); a foot pedal under its front ("WheeliePedal", its origin on its pivot: the game treads it down as the lid goes up).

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
import binwear as bw  # noqa: E402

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
    (0.960, 0.560, 0.590),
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
PEDAL_PIVOT, PEDAL_W = (0.046, 0.236), 0.068       # (item 1863: the pedal's pivot (y, z) under the foot's front, its half width)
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


# (item 1863: the bins' one picture (WheelieAtlas, 1024 square), rows from the bottom as Blender keeps them: a cell of 512 for each bin's tub
# (BODY_CELL: its corner, px): its front at the cell's left (256 across x -0.30 to 0.30), its sides and back at its right (z, or x, -0.30 to
# 0.30), both 426 up y 0 to 1; under them the rim's top and what lies level (TOP_ROWS), the inner walls (IN_ROWS). In the fourth cell the
# three lids, 256 each (LID_CELL), and the small parts (TRIM: name: x, y, w, h))
BODY_CELL = [(0, 0), (512, 0), (0, 512)]
LID_CELL = [(512, 512), (768, 512), (512, 768)]
TRIM = {"tread": (770, 770, 252, 26), "wheel": (770, 802, 96, 96), "dark": (872, 802, 148, 44), "grip": (872, 852, 148, 44),
        "steel": (770, 904, 252, 32), "pedal": (770, 942, 104, 78)}
TINTS = ["#3e5fb4", "#ebb435", "#7f858b"]     # (PET bottles navy, cans mustard, glass grey: item 1169)
IN_ROWS, TOP_ROWS, UP_ROWS = (0, 40), (44, 82), (86, 512)
HALF = 0.30
ATLAS = np.zeros((AW, AW, 3), np.float32)
# (the plastic as the game drew it: the tint over a grey, .70 on the screen; so its darker and paler coats are measured from what it was)
plastic = lambda k: bw.to_srgb(bw.to_lin(bw.srgb(TINTS[k])) * float(bw.to_lin(np.float32(0.70))))      # noqa: E731
MUD, GRIT, PALE = bw.srgb("#7b6749"), bw.srgb("#4b4236"), bw.srgb("#e9e7e0")
# (each bin's own wear: how bleached, how high the mud's thrown and how thick, how many runs of rain, how scored, how rubbed)
WEAR = [dict(k=11, fade=0.30, high=0.24, mud=0.72, many=0.50, n=9, rub=0.55),
        dict(k=42, fade=0.62, high=0.40, mud=0.92, many=0.42, n=17, rub=0.95),
        dict(k=73, fade=0.42, high=0.30, mud=0.80, many=0.68, n=13, rub=0.72)]
MOULD_Y, MOULD_H = 0.664, 0.034               # (the moulded word's place on the shoulder's flare, its letters' height: its quad below)


def half_x(Y, i=1):
    """the tub's half width (i 1) or half depth (2) at each height"""
    return np.interp(Y, [l[0] for l in LEVELS], [l[i] / 2 for l in LEVELS]).astype(np.float32)


def tub_cell(kind):
    w = WEAR[kind]
    k = w["k"]
    base = plastic(kind)
    cell = np.zeros((512, 512, 3), np.float32) + base
    h = UP_ROWS[1] - UP_ROWS[0]
    for side in (0, 1):
        X, Y = bw.grid(-HALF, HALF, 0.0, 1.0, h, 256)
        kk = k + side * 5
        edge = half_x(Y, 1 + side)
        pic = np.zeros((h, 256, 3), np.float32) + base
        # (its moulding's grain and where it cooled unevenly: a shade either way)
        pic *= (0.95 + 0.10 * bw.noise(X, Y, 0.16, kk, 4))[..., None]
        pic = bw.faded(pic, X, Y, kk + 1, much=w["fade"])
        dark = np.zeros_like(X)
        if side == 0:
            chan = (np.abs(X) < CH_OUT) & (Y > CH_Y[0]) & (Y < CH_Y[3])
            pic = np.where(chan[..., None], pic * 0.84, pic)
            dark = np.maximum(dark, chan * 0.38 * bw.shade(CH_OUT - np.abs(X), 0.010))
            dark = np.maximum(dark, chan * 0.42 * bw.shade(CH_Y[3] - Y, 0.020))
        else:
            # (beside each of its ribs, in its shade)
            for z in RIB_Z:
                dark = np.maximum(dark, (Y < RIB_Y[1]) * (Y > RIB_Y[0]) * 0.30 * bw.shade(np.abs(X - z) - RIB_W, 0.007))
        # (under the rim's lip; under the shoulder; toward the ground; round its corners)
        dark = np.maximum(dark, (Y < 0.96) * 0.52 * bw.shade(0.96 - Y, 0.016))
        dark = np.maximum(dark, (Y < 0.625) * 0.26 * bw.shade(0.625 - Y, 0.030))
        dark = np.maximum(dark, 0.42 * bw.shade(Y - FOOT_Y, 0.035))
        dark = np.maximum(dark, 0.16 * bw.shade(edge - np.abs(X), 0.016))
        pic *= (1 - dark)[..., None]
        # (rain: down from the rim, and from the shoulder's edge; grey on the lighter two, the navy one's paler than it: limescale)
        run = np.maximum(bw.rain(X, Y, 0.957, kk + 2, 0.42, 0.011, w["many"]), 0.8 * bw.rain(X, Y, 0.70, kk + 3, 0.34, 0.013, w["many"]))
        pic = bw.over(pic, bw.srgb("#aab0b4") if kind == 0 else GRIT, run * (0.30 if kind == 0 else 0.42))
        # (scored, mostly where it's dragged and stacked: its lower half and its shoulder)
        s_ = np.maximum(bw.scratches(X, Y, kk + 4, w["n"], (-0.24, 0.24, 0.10, 0.60)), bw.scratches(X, Y, kk + 6, w["n"] // 2, (-0.26, 0.26, 0.64, 0.78), lean=0.2))
        pic = bw.over(pic, PALE, s_ * 0.55)
        # (rubbed pale: the rim's edge, the shoulder's, its corners, the channel's edges (the truck's comb))
        rub = np.maximum(0.7 * bw.rubbed(Y - 0.999, X, Y, kk + 7, 0.005, w["rub"]), 0.8 * bw.rubbed(Y - 0.700, X, Y, kk + 8, 0.006, w["rub"]))
        rub = np.maximum(rub, 0.75 * bw.rubbed(edge - 0.007 - np.abs(X), X, Y, kk + 9, 0.006, w["rub"]))
        if side == 0:
            rub = np.maximum(rub, (Y > 0.12) * (Y < 0.56) * bw.rubbed(CH_OUT - np.abs(X), X, Y, kk + 10, 0.005, w["rub"]))
        else:
            for z in RIB_Z:
                rub = np.maximum(rub, 0.9 * (Y > RIB_Y[0]) * (Y < RIB_Y[1]) * (np.abs(X - z) < RIB_W + 0.001) * (bw.noise(X, Y, 0.05, kk + 12, 4) > 0.62 - 0.12 * w["rub"]))
        pic = bw.over(pic, base * 0.35 + PALE * 0.65, rub * 0.72)
        # (each its own marks)
        if kind == 0:
            pic = bw.over(pic, PALE, 0.5 * bw.stain(X, Y, -0.12 if side else 0.17, 0.46, 0.05, 0.012, kk) * (bw.noise(X, Y, 0.01, kk, 2) > 0.42))
        elif kind == 1:
            if side == 0:
                for cx, L in ((-0.085, 0.17), (0.07, 0.11), (0.092, 0.20)):       # (the lift bar's rust, washed down)
                    pic = bw.over(pic, bw.srgb("#8a4a1c"), 0.62 * bw.drip(X, Y, cx, 0.335, L, 0.0045, kk + cx * 100))
            pic = bw.over(pic, bw.srgb("#6a4a24"), 0.5 * bw.drip(X, Y, 0.19, 0.957, 0.23, 0.004, 3.1))
        else:
            for cx, L in ((-0.20, 0.30), (-0.17, 0.16), (0.23, 0.22)):            # (the last of the wine and the soy sauce, run down it)
                pic = bw.over(pic, bw.srgb("#3a1f1c"), 0.6 * bw.drip(X, Y, cx, 0.957, L, 0.0042, kk + cx * 60))
            pic = bw.over(pic, bw.srgb("#5d6b3a"), 0.6 * bw.ease(0.50, 0.62, bw.noise(X, Y, 0.06, kk + 20, 4)) * (1 - bw.ease(0.08, 0.20, Y)))
        pic = bw.over(pic, MUD, bw.mud(X, Y - FOOT_Y, kk + 30, w["high"], w["mud"]))
        # (the shade under the curled corner of its sticker, below)
        if side == 0:
            cx, cy = CURL_AT[kind]
            pic *= (1 - 0.35 * np.exp(-(np.hypot(X - cx, Y - cy) / 0.022) ** 2))[..., None]
        cell[UP_ROWS[0]:UP_ROWS[1], side * 256:(side + 1) * 256] = pic
    X, Y = bw.grid(-0.32, 0.32, -0.32, 0.32, TOP_ROWS[1] - TOP_ROWS[0], 512)
    top = np.zeros(X.shape + (3,), np.float32) + base
    top = bw.over(top, base * 0.4 + PALE * 0.6, 0.6 * bw.ease(0.45, 0.62, bw.noise(X, Y, 0.05, k + 50, 4)))
    cell[TOP_ROWS[0]:TOP_ROWS[1]] = bw.over(top, GRIT, 0.45 * bw.ease(0.5, 0.7, bw.noise(X, Y, 0.09, k + 51, 4)))
    # (the inner walls: darker down into it, stained)
    X, Y = bw.grid(0, 2.2, 0, 1, IN_ROWS[1] - IN_ROWS[0] + 4, 512)
    inn = np.zeros(X.shape + (3,), np.float32) + base * 0.9
    inn *= np.select([Y > 0.66, Y > 0.33], [0.95, 0.68], 0.42)[..., None].astype(np.float32)
    cell[:IN_ROWS[1] + 4] = bw.over(inn, GRIT, 0.6 * bw.ease(0.45, 0.65, bw.noise(X, Y * 0.3, 0.12, k + 52, 4)))
    return cell


# (the geometry the picture must know: the ribs up each side (their places along z, their height, half width), where each sticker curls)
RIB_Z, RIB_Y, RIB_W, RIB_OUT = (-0.145, 0.0, 0.145), (0.10, 0.585), 0.012, 0.009
CURL = [(1, 0), (0, 1), (0, 0)]               # (each kind's: right or left, top or foot)
CURL_AT = [((0.185 if a else -0.185), (0.925 if b else 0.755)) for a, b in CURL]
for kind in range(3):
    x0, y0 = BODY_CELL[kind]
    ATLAS[y0:y0 + 512, x0:x0 + 512] = tub_cell(kind)


# ---- the lids, 256 each (seen from above over x -0.32 to 0.32 and z -0.34 to 0.36): a charcoal plastic, the sun's grey and the dust on it,
# washed off in rings where the rain stood on the raised panel, clean where a hand takes its lip, scored by what's been put down on it
def lid_cell(kind):
    k = WEAR[kind]["k"] + 100
    X, Z = bw.grid(-0.32, 0.32, -0.34, 0.36, 256, 256)
    base = bw.srgb("#2b2c2f")
    pic = np.zeros((256, 256, 3), np.float32) + base
    pic *= (0.92 + 0.16 * bw.noise(X, Z, 0.2, k, 4))[..., None]
    box = np.maximum(np.abs(X) - 0.20, np.abs(Z) - 0.19)
    pic = np.where((np.abs(box) < 0.006)[..., None], pic * 0.62, pic)
    dust = bw.ease(0.36, 0.66, bw.noise(X, Z, 0.17, k + 1, 5)) * (0.55 + 0.45 * (box < 0))
    pic = bw.over(pic, bw.srgb("#9a9385"), dust * (0.26, 0.42, 0.33)[kind])
    # (where the rain stood: a tide line round each pool)
    for q in range(3):
        cx, cz, rr = (-0.09, 0.08, 0.02)[q] + 0.03 * kind, (0.05, -0.08, 0.12)[q], (0.075, 0.055, 0.04)[q]
        d = np.hypot((X - cx) * 0.8, Z - cz) - rr * (0.75 + 0.6 * bw.noise(X, Z, 0.08, k + 5 + q, 3))
        pic = np.where((d < -0.003)[..., None], pic * 0.86, pic)
        pic = bw.over(pic, bw.srgb("#a8a295"), 0.42 * (np.abs(d) < 0.0024) * bw.ease(0.34, 0.56, bw.noise(X, Z, 0.06, k + 15 + q, 3)))
    pic = bw.over(pic, bw.srgb("#8f8f90"), 0.7 * bw.scratches(X, Z, k + 9, 14 + 6 * kind, (-0.27, 0.27, -0.27, 0.3), (0.03, 0.14)))
    ex = np.minimum(LID_HALF - np.abs(X), np.minimum(Z + 0.31, 0.337 - Z))
    pic = bw.over(pic, bw.srgb("#84858a"), 0.75 * bw.rubbed(ex, X, Z, k + 10, 0.008, 0.8))
    # (its front edge, where it's taken hold of: rubbed smooth, dark with hands)
    pic = bw.over(pic, bw.srgb("#1d1e20"), 0.75 * np.exp(-((X - 0.05) / 0.09) ** 4 - ((Z - 0.318) / 0.030) ** 4))
    if kind == 1:
        # (a bird's been)
        b = bw.stain(X, Z, -0.12, -0.12, 0.022, 0.016, k)
        pic = bw.over(bw.over(pic, bw.srgb("#e6e4da"), (b > 0.01) * 0.95), bw.srgb("#5b5a4a"), (np.hypot(X + 0.118, Z + 0.121) < 0.006) * 0.9)
    return pic


LID_HALF = 0.302
for kind in range(3):
    x0, y0 = LID_CELL[kind]
    ATLAS[y0:y0 + 256, x0:x0 + 256] = lid_cell(kind)


# ---- the small parts: the tyres' tread and faces, the black plastic of the feet and brackets, the handle's grip, the steel of the axle and the
# lift bar, the pedal's top
def trim(name, pic):
    x0, y0, w, h = TRIM[name]
    ATLAS[y0 - 1:y0 + h + 1, x0 - 1:x0 + w + 1] = np.pad(pic, ((1, 1), (1, 1), (0, 0)), mode="edge")


def trim_uv(name, u, v):
    x0, y0, w, h = TRIM[name]
    return ((x0 + 0.5 + min(1.0, max(0.0, u)) * (w - 1)) / AW, (y0 + 0.5 + min(1.0, max(0.0, v)) * (h - 1)) / AW)


ATLAS[768:, 768:] = bw.srgb("#1e1e20")
trim("tread", bw.rubber(26, 252, 5))
X, Y = bw.grid(-0.1, 0.1, -0.1, 0.1, 96, 96)
R_ = np.hypot(X, Y)
wp = bw.tyre_side(X, Y, 0.060, WHEEL_R, 9)
hub = np.zeros_like(wp) + bw.srgb("#a4a7a9")
for q in range(5):      # (its rim, pressed steel let in: five holes, a hub cap, rust round the edge)
    a = 2 * math.pi * q / 5
    hub = bw.over(hub, bw.srgb("#1a1a1b"), (np.hypot(X - 0.036 * math.cos(a), Y - 0.036 * math.sin(a)) < 0.0095).astype(np.float32))
hub = bw.over(hub, bw.srgb("#7a4a26"), 0.75 * bw.ease(0.045, 0.060, R_) * bw.ease(0.35, 0.6, bw.noise(X, Y, 0.02, 8, 3)))
hub = np.where((R_ < 0.019)[..., None], bw.srgb("#6f7376"), hub)
trim("wheel", np.where((R_ < 0.060)[..., None], hub, wp))
X, Y = bw.grid(0, 0.30, 0, 0.09, 44, 148)
dk = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#262729")
trim("dark", bw.over(bw.over(dk, bw.srgb("#7d7468"), 0.35 * bw.ease(0.5, 0.7, bw.noise(X, Y, 0.05, 21, 4))), bw.srgb("#77787a"), 0.6 * bw.scratches(X, Y, 22, 9, (0, 0.3, 0, 0.09))))
X, Y = bw.grid(-0.21, 0.21, 0, 0.1, 44, 148)
# (the handle: black, its middle rubbed to a pale grey by the hands that wheel it)
gp = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#28292b")
gp = bw.over(gp, bw.srgb("#a5a5a2"), 0.85 * np.exp(-(X / 0.12) ** 4) * bw.ease(0.36, 0.62, bw.noise(X, Y, 0.035, 25, 4)))
trim("grip", gp)
X, Y = bw.grid(0, 0.5, 0, 0.06, 32, 252)
st_ = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#aeb2b4")
st_ = bw.over(st_, bw.srgb("#7c8184"), (Y < 0.02) * 0.6)
trim("steel", bw.over(st_, bw.srgb("#87502a"), 0.6 * bw.ease(0.58, 0.68, bw.noise(X, Y, 0.03, 27, 4))))
X, Y = bw.grid(-0.075, 0.075, 0, 0.1, 78, 104)
# (the pedal: black, its ribs across it, worn grey where the foot goes, mud in the grooves)
pd = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#232426")
rib = np.abs(((Y / 0.0145) % 1.0) - 0.5) < 0.24
pd = bw.over(pd, MUD, (~rib) * 0.5 * bw.ease(0.4, 0.6, bw.noise(X, Y, 0.03, 31, 3)))
pd = bw.over(pd, bw.srgb("#3d3e41"), rib * 1.0)
trim("pedal", bw.over(pd, bw.srgb("#b4b3ae"), rib * 0.8 * np.exp(-((X + 0.01) / 0.042) ** 4 - ((Y - 0.066) / 0.030) ** 4) * bw.ease(0.3, 0.55, bw.noise(X, Y, 0.02, 32, 3))))
BODY_PIC = image("wheelie_atlas", np.clip(ATLAS, 0, 1).astype(np.float32))

# ---- what's in each (item 1177): one picture 1024 x 512. Its top half: the layer of things under the solid ones, a 256 square cell for each
# bin (seen from above, the floor's inside to its walls), and the liner's film over each bin's colour (its last quarter, a strip each);
# its lower half: the things' skins, a 32 px strip each, along it from its foot (row 0) to its mouth (row 255). (Item 1191: the picture made
# twice as tall, all this its lower half (its UVs halved), the stickers over it: ATLAS_H)
AT_W, AT_H = 1024, 512
CELL = 256
rng = np.random.default_rng(1177)
_yy, _xx = np.mgrid[0:CELL, 0:CELL].astype(np.float32) + 0.5


def crinkle(cx, cy, oct_=4, size=CELL):
    """a crinkled film's lines: thin ridges along the middle contour of a noise (1 on a ridge, 0 off it)"""
    n = fbm(size, cx, cy, oct_)
    return 1 - np.abs(2 * n - 1)


THING_INK = np.array(hx("#25272b"), np.float32)


def lying(cell, cx, cy, ang, length, width, profile, col, extra=None):
    """a thing lying on the heap, seen from above (`length` x `width` px, turned `ang`), its outline by `profile`: its half width along it
    ((t, k): t 0 at its foot to 1 at its mouth, k of its half width); painted over the cell as the shop's cartoon pictures are (item 1279:
    it was lit soft and round, in a soft shadow): its shadow a hard step darker down and right of it, an ink line round it, flat in two
    tones (its shaded side a step darker, a hard edge along it), a highlight stripe along its lit side; `extra(paint, t, s, tone)` may paint
    over it (t along it, s across it -1..1, tone the step it's in there)"""
    h, w = cell.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
    c, s_ = math.cos(ang), math.sin(ang)

    def shape(ox, oy):
        lx = (xx - cx - ox) * c + (yy - cy - oy) * s_
        ly = -(xx - cx - ox) * s_ + (yy - cy - oy) * c
        t = (lx + length / 2) / length
        hw = np.interp(np.clip(t, 0, 1), [p[0] for p in profile], [p[1] for p in profile]) * width / 2
        return np.maximum(np.abs(ly) - hw, np.maximum(-t, t - 1) * length), t, ly, hw
    # (rows up: down and right is fewer rows, more columns)
    d_sh = shape(3.0, -3.0)[0]
    cell *= (1 - 0.32 * np.clip(0.5 - d_sh, 0, 1))[:, :, None]
    d, t, ly, hw = shape(0.0, 0.0)
    ink = np.clip(0.5 - (d - 1.6), 0, 1)
    cell[:] = cell * (1 - ink[:, :, None]) + THING_INK * ink[:, :, None]
    cov = np.clip(0.5 - d, 0, 1)
    across = np.clip(ly / np.maximum(hw, 1e-3), -1, 1)
    tone = np.where(across < 0.3, 1.0, 0.74).astype(np.float32)
    paint = np.array(col, np.float32)[None, None, :] * tone[:, :, None]
    if extra:
        paint = extra(paint, np.clip(t, 0, 1), across, tone)
    gleam = (np.abs(across + 0.5) < 0.16).astype(np.float32) * 0.55
    paint = paint + (1 - paint) * gleam[:, :, None]
    cell[:] = cell * (1 - cov[:, :, None]) + paint * cov[:, :, None]


# (their outlines from above: a PET bottle's body, its shoulder in to the neck, the cap a little wider; a can straight, its ends barely
# round; a glass bottle's longer neck and the lip at its mouth)
PET = [(0.0, 0.82), (0.04, 1.0), (0.62, 1.0), (0.80, 0.42), (0.88, 0.42), (0.885, 0.5), (1.0, 0.5)]
CAN = [(0.0, 0.85), (0.03, 1.0), (0.97, 1.0), (1.0, 0.85)]
GLASS = [(0.0, 0.92), (0.03, 1.0), (0.60, 1.0), (0.72, 0.43), (0.95, 0.4), (0.96, 0.47), (1.0, 0.47)]
# (each kind's skins: PET bottles clear with a label band and a cap; cans their maker's colour, bare at their ends; glass brown, green or
# clear, a paper label round its body)
PET_SKINS = [("#d9473c", "#f2f2ee"), ("#3a8c4e", "#2b6fb5"), ("#f2f2ee", "#e8922c"), ("#2b6fb5", "#f2f2ee")]
CAN_SKINS = ["#c8302b", "#2a5fa8", "#3e8a44", "#d4a52a", "#e8e6e0", "#222428"]
GLASS_SKINS = [("#6a3b18", "#efe6cf"), ("#2f6a3a", "#e9e2d2"), ("#cfdcd6", "#d8c9a3"), ("#6a3b18", None), ("#2f6a3a", "#d8c9a3")]
SKIN0 = {0: 0, 1: len(PET_SKINS), 2: len(PET_SKINS) + len(CAN_SKINS)}   # each kind's first strip
N_SKINS = {0: len(PET_SKINS), 1: len(CAN_SKINS), 2: len(GLASS_SKINS)}
PX_M = CELL / 0.55                       # the cells' pixels a metre (a cell's the floor's inside, 0.55 m)
pic = np.zeros((AT_H, AT_W, 3), np.float32)
# (row 0 of `pic` is the picture's top as image() lays it? image() takes row 0 as the bottom (grid01's v): kept so, v = row / AT_H)
for kind in range(3):
    cell = np.zeros((CELL, CELL, 3), np.float32) + np.array(hx("#2e3236"), np.float32)
    n = (26, 40, 22)[kind]
    for _ in range(n):
        cx, cy, ang = rng.uniform(0, CELL), rng.uniform(0, CELL), rng.uniform(0, math.pi)
        if kind == 0:
            band, cap = PET_SKINS[rng.integers(len(PET_SKINS))]
            band, cap = hx(band), hx(cap)

            def pet(pp, t, a, tone, band=band, cap=cap):
                pp = np.where(((t > 0.30) & (t < 0.56))[:, :, None], np.array(band, np.float32) * tone[:, :, None], pp)
                return np.where((t > 0.885)[:, :, None], np.array(cap, np.float32) * tone[:, :, None], pp)
            lying(cell, cx, cy, ang, PX_M * 0.205 * rng.uniform(0.95, 1.05), PX_M * 0.064, PET, hx("#cfe2ec"), pet)
        elif kind == 1:
            band = hx(CAN_SKINS[rng.integers(len(CAN_SKINS))])

            def can(pp, t, a, tone, band=band):
                pp = np.where(((t > 0.1) & (t < 0.9))[:, :, None], np.array(band, np.float32) * tone[:, :, None], pp)
                return np.where(((t < 0.04) | (t > 0.96))[:, :, None], pp * 1.15, pp)
            lying(cell, cx, cy, ang, PX_M * 0.122 * rng.uniform(0.97, 1.03), PX_M * 0.066, CAN, hx("#c4c8cc"), can)
        else:
            col, label = GLASS_SKINS[rng.integers(len(GLASS_SKINS))]
            col = hx(col)
            label = hx(label) if label else None

            def glass(pp, t, a, tone, label=label):
                if label is None:
                    return pp
                return np.where(((t > 0.18) & (t < 0.46))[:, :, None], np.array(label, np.float32) * tone[:, :, None], pp)
            lying(cell, cx, cy, ang, PX_M * 0.235 * rng.uniform(0.95, 1.05), PX_M * 0.062, GLASS, col, glass)
    # (under the solid ones, in their shade: a little darker, and the film of the liner faintly over it (flat, item 1279: it was mottled))
    film = 0.16
    cell = cell * 0.78
    cell = cell * (1 - film) + np.array(hx("#dfe6ea"), np.float32) * film
    pic[AT_H // 2:, kind * CELL:(kind + 1) * CELL] = cell
# (the liner's film over each bin's colour, as the bin's own plastic shows through it (recycleCart.tsx's tints: PET navy, cans mustard,
# glass grey): a strip each in the top half's last quarter, its crinkles' sheen and creases, darker toward its hanging edge (v up the strip
# from the bag's inside to its hanging edge))
FW = 256 // 3
cr = crinkle(6, 9)
# (item 1279: the crinkles' sheen and the creases hard lines, the fall toward its edge one step; they were soft)
sheen = (cr > 0.95).astype(np.float32)
crease = (crinkle(10, 13) > 0.965).astype(np.float32)
fv = (np.arange(CELL, dtype=np.float32) + 0.5)[:, None] / CELL
for kind, tint in enumerate(TINTS):
    base = np.array(hx(tint), np.float32) * 0.8
    film = base * 0.42 + np.array(hx("#eef2f4"), np.float32) * 0.58
    strip = np.broadcast_to(film, (CELL, FW, 3)).copy()
    strip *= (1 - 0.18 * crease[:, :FW])[..., None]
    strip = strip + 0.5 * sheen[:, :FW][..., None] * (1 - strip)
    strip *= (1 - 0.12 * (fv > 0.8))[..., None]
    pic[AT_H // 2:, 768 + kind * FW:768 + (kind + 1) * FW] = strip


def skin(col_of_t):
    """a 32 x 256 strip: each row its colour at that far along the thing (row 0 its foot)"""
    t = (np.arange(256, dtype=np.float32) + 0.5) / 256
    return np.broadcast_to(np.stack([col_of_t(x) for x in t])[:, None, :], (256, 32, 3)).astype(np.float32)


strips = []
for band, cap in PET_SKINS:
    clear, b_, c_ = np.array(hx("#cfe2ec")), np.array(hx(band)), np.array(hx(cap))
    strips.append(skin(lambda t, clear=clear, b_=b_, c_=c_: c_ if t > 0.885 else b_ if 0.30 < t < 0.56 else clear * (0.92 if t < 0.05 else 1.0)))
for band in CAN_SKINS:
    metal, b_ = np.array(hx("#c4c8cc")), np.array(hx(band))
    strips.append(skin(lambda t, metal=metal, b_=b_: b_ * (1.12 if 0.42 < t < 0.5 else 1.0) if 0.08 < t < 0.92 else metal))
for col, label in GLASS_SKINS:
    c_, l_ = np.array(hx(col)), (np.array(hx(label)) if label else None)
    strips.append(skin(lambda t, c_=c_, l_=l_: l_ if (l_ is not None and 0.18 < t < 0.46) else c_ * (1.15 if t > 0.95 else 1.0)))
for k, s in enumerate(strips):
    pic[:AT_H // 2, k * 32:(k + 1) * 32] = s
# ---- the stickers (item 1191): one for each kind, 512 x 256 (a 40 x 20 cm sticker) in the picture's top half (rows 512 up: 0 and 1 side by
# side, 2 over 0; the fourth cell blank paper). Each its paper a warm white, a band of its colour across its top with its word in white,
# under it the thing's picture and the marks Japan prints on it in its colour, along its foot what to do first in a dark grey; its colours a
# shade faded (item 1279: clean, as the shop's cartoon pictures are; it was worn a little: its paper's grain, grime toward its edges, a
# scratch or two)
ATLAS_W, ATLAS_H = AT_W, AT_H
SW, SH = 512, 256
LBL_W, LBL_H, LBL_Y, LBL_R, LBL_OUT = 0.40, 0.20, 0.84, 0.016, 0.003   # on the front: across, up, its middle's height, its corners, off it
STICKERS = [
    # (its colour, its word, what to do first): PET bottles blue, cans an orange, glass a bottle green
    ("#1f5fae", "ペットボトル", "キャップとラベルをはずしてください"),
    ("#d4682a", "か　ん", "中を軽くすすいでください"),
    ("#2e7a54", "び　ん", "キャップをはずし、中をすすいでください"),
]
# (item 1703, the owner's 「然後上面的貼圖也會根據語系做切換」: each sticker's words in each of the page's languages (the Japanese as they were);
# the cans' marks' metal names too; and the moulded word (MOULD))
STICKER_WORDS = {
    "zh": [("寶特瓶", "請取下瓶蓋與標籤"), ("鐵鋁罐", "請先稍微沖洗"), ("玻璃瓶", "請取下瓶蓋並沖洗乾淨")],
    "ja": [(w, n) for _, w, n in STICKERS],
    "en": [("PET Bottles", "Remove caps and labels"), ("Cans", "Rinse lightly"), ("Bottles", "Remove caps and rinse")],
}
METALS = {"zh": ("鋁", "鐵"), "ja": ("アルミ", "スチール"), "en": ("ALU", "STEEL")}
MOULD = {"zh": "資源回收", "ja": "資源ごみ", "en": "RECYCLING"}
PAPER, INK, WHITE = hx("#f4f2eb"), hx("#34343a"), (1.0, 1.0, 1.0)
HEAD_Y = 174                 # its band's foot (px up the sticker)


def t_text(text, cx, cy, em, max_w=None, font=FONT_GOTHIC):
    """a text's letters as triangles: `em` px a letter's size, its middle at (cx, cy), squeezed to `max_w` across"""
    g = glyphs(text, font)
    if not g:
        return []
    xs = [q[0] for t in g for q in t]
    k = em
    if max_w:
        k = min(k, max_w / max(1e-6, max(xs) - min(xs)))
    return [[(cx + x * k, cy + y * k) for x, y in t] for t in g]


def t_profile(cx, y0, prof):
    """a thing seen from the side, the same each side of x = cx: [(up from y0, half across)], a quad between each two"""
    out = []
    for (ya, ra), (yb, rb) in zip(prof, prof[1:]):
        a0, a1, b0, b1 = (cx - ra, y0 + ya), (cx + ra, y0 + ya), (cx - rb, y0 + yb), (cx + rb, y0 + yb)
        out += [[a0, a1, b1], [a0, b1, b0]]
    return out


def t_rect(x0, y0, x1, y1):
    return [[(x0, y0), (x1, y0), (x1, y1)], [(x0, y0), (x1, y1), (x0, y1)]]


def t_line(pts, w, closed=False):
    """a line `w` across along the points (each piece run on a little past its ends, so the joins close)"""
    out = []
    n = len(pts)
    for i in range(n if closed else n - 1):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        dx, dy = bx - ax, by - ay
        ln = math.hypot(dx, dy) or 1e-6
        ux, uy = dx / ln, dy / ln
        nx, ny = -uy * w / 2, ux * w / 2
        ax, ay, bx, by = ax - ux * w * 0.3, ay - uy * w * 0.3, bx + ux * w * 0.3, by + uy * w * 0.3
        out += [[(ax + nx, ay + ny), (bx + nx, by + ny), (bx - nx, by - ny)], [(ax + nx, ay + ny), (bx - nx, by - ny), (ax - nx, ay - ny)]]
    return out


def t_head(tip, ux, uy, length, width):
    """an arrow's head, its tip at `tip`, pointing (ux, uy)"""
    ln = math.hypot(ux, uy) or 1e-6
    ux, uy = ux / ln, uy / ln
    bx, by = tip[0] - ux * length, tip[1] - uy * length
    return [[tip, (bx - uy * width / 2, by + ux * width / 2), (bx + uy * width / 2, by - ux * width / 2)]]


def round_rect(x0, y0, x1, y1, r, n=6):
    """a rounded rectangle's outline (points round it)"""
    pts = []
    for cx, cy, a0 in ((x1 - r, y1 - r, 0.0), (x0 + r, y1 - r, math.pi / 2), (x0 + r, y0 + r, math.pi), (x1 - r, y0 + r, 1.5 * math.pi)):
        for k in range(n + 1):
            a = a0 + k * (math.pi / 2) / n
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def along(pts, s0, s1, step=2.0):
    """points along a closed path from s0 to s1 (lengths along it from its first point; s1 past s0, it may wrap round)"""
    n = len(pts)
    cum = [0.0]
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        cum.append(cum[-1] + math.hypot(bx - ax, by - ay))
    total = cum[-1]

    def at(s):
        s %= total
        for i in range(n):
            if cum[i + 1] >= s:
                t = (s - cum[i]) / max(1e-9, cum[i + 1] - cum[i])
                (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
                return (ax + (bx - ax) * t, ay + (by - ay) * t)
        return pts[0]
    m = max(2, int((s1 - s0) / step))
    return [at(s0 + (s1 - s0) * k / m) for k in range(m + 1)], total, cum


def chasing(pts, breaks, gap, w, head_l, head_w):
    """arrows chasing each other round a closed path: one from each break to the next (`gap` left between), its head on its end"""
    _, total, cum = along(pts, 0, 1)
    out = []
    for i, b in enumerate(breaks):
        nb = breaks[(i + 1) % len(breaks)]
        s0, s1 = b + gap / 2, (nb if nb > b else nb + total) - gap / 2
        line, _, _ = along(pts, s0, s1 - head_l * 0.85)
        out += t_line(line, w)
        tip, _, _ = along(pts, s1 - 1.0, s1, 0.5)
        out += t_head(tip[-1], tip[-1][0] - tip[0][0], tip[-1][1] - tip[0][1], head_l, head_w)
    return out


def mid_breaks(pts, idx):
    """lengths along a closed path to the middle of each segment from point idx[k] to the next"""
    n = len(pts)
    cum = [0.0]
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        cum.append(cum[-1] + math.hypot(bx - ax, by - ay))
    return [(cum[i] + cum[i + 1]) / 2 for i in idx]


def pet_mark(cx, cy, R):
    """the PET bottle's mark: three arrows chasing round a rounded triangle (its corners R from its middle), a 1 in it, PET under it"""
    rc, n_arc = R * 0.2, 8
    V = [(cx + R * math.cos(math.radians(90 - 120 * i)), cy + R * math.sin(math.radians(90 - 120 * i))) for i in range(3)]
    pts, ends = [], []
    for vx, vy in V:
        dx, dy = cx - vx, cy - vy
        ln = math.hypot(dx, dy)
        ax, ay = vx + dx / ln * 2 * rc, vy + dy / ln * 2 * rc
        out_a = math.atan2(-dy, -dx)
        for k in range(n_arc + 1):
            a = out_a + math.radians(60) - math.radians(120) * k / n_arc
            pts.append((ax + rc * math.cos(a), ay + rc * math.sin(a)))
        ends.append(len(pts) - 1)
    w = R * 0.24
    tris = chasing(pts, mid_breaks(pts, ends), R * 0.2, w, w * 1.7, w * 2.4)
    tris += t_text("1", cx, cy - R * 0.08, R * 0.82)
    tris += t_text("PET", cx, cy - R * 0.5 - w - R * 0.42, R * 0.62)
    return tris


def ring_mark(cx, cy, rx, ry, word, em, w=7.0, font=FONT_GOTHIC):
    """the cans' marks: two arrows chasing round a ring (rx x ry, its line w across), the metal's name in it"""
    pts = [(cx + rx * math.cos(a), cy + ry * math.sin(a)) for a in np.linspace(math.pi * 2, 0, 72, endpoint=False)]
    # (its breaks at its upper left and its lower right)
    _, total, cum = along(pts, 0, 1)
    b0 = cum[int(72 * (1 - 135 / 360)) % 72]
    tris = chasing(pts, [b0, (b0 + total / 2) % total], w * 1.7, w, w * 1.9, w * 2.6)
    tris += t_text(word, cx, cy, em, 2 * rx - 3 * w - 10, font)
    return tris


# (the things' pictures (px, from their foot up, their half across): a PET bottle, its foot, body, shoulder, neck, ring and cap; a can, its
# foot, body, neck and lid; a beer bottle, an isshōbin (一升瓶) and a shōchū bottle (四合瓶), each body, shoulder, long neck and lip)
PIC_PET = [(0, 19), (5, 24), (12, 25), (78, 25), (84, 24), (92, 21), (100, 16), (106, 12), (110, 11), (113, 11), (113, 14), (117, 14),
           (117, 12.5), (131, 12.5)]
PIC_CAN = [(0, 29), (4, 33), (8, 34), (96, 34), (102, 31), (108, 28), (112, 28)]
PIC_COFFEE = [(0, 22), (3, 25), (6, 26), (78, 26), (81, 24), (84, 24)]       # (a short steel coffee can)
PIC_BEER = [(0, 20), (4, 23), (8, 24), (66, 24), (74, 22), (82, 17), (88, 12), (92, 9.5), (118, 8.5), (118, 10), (126, 10)]
PIC_SHO = [(y * 0.89, r) for y, r in [(0, 22), (4, 25), (8, 26), (86, 26), (94, 24), (102, 18), (110, 12), (114, 10), (122, 9), (140, 8.5),
                                       (140, 10), (148, 10)]]
PIC_SHOCHU = [(0, 20), (4, 22), (8, 23), (62, 23), (68, 21), (76, 15), (82, 11), (86, 9), (104, 8.5), (104, 10), (110, 10)]


def sticker(kind, lang="ja"):
    """one sticker's picture (SH x SW, rows from its foot up), its words in `lang`"""
    col = STICKERS[kind][0]
    word, note = STICKER_WORDS[lang][kind]
    font = LANG_FONTS[lang] if os.path.exists(LANG_FONTS[lang]) else FONT_GOTHIC
    acc = np.array(hx(col), np.float32)
    st = np.zeros((SH, SW, 3), np.float32) + np.array(PAPER, np.float32)

    def lay(tris, c, a=1.0):
        nonlocal st
        if tris:
            m = raster(tris, SH, SW) * a
            st = st * (1 - m[..., None]) + np.array(c, np.float32) * m[..., None]
    light = tuple(acc * 0.55 + 0.45)
    # (its frame round it and its band across its top, its word white in the band)
    lay(t_line(round_rect(6, 6, SW - 6, SH - 6, 16), 5, closed=True), acc)
    lay(t_rect(0, HEAD_Y, SW, SH), acc)
    lay(t_text(word, SW / 2, (HEAD_Y + SH - 4) / 2, 64, SW - 60, font), WHITE)
    if kind == 0:
        # (a PET bottle: its grooves, a gleam down its body, the cap set off; the mark beside it)
        cx, y0 = 140, 36
        lay(t_profile(cx, y0, PIC_PET), acc)
        lay(t_rect(cx - 24, y0 + 30, cx + 24, y0 + 33) + t_rect(cx - 24, y0 + 58, cx + 24, y0 + 61) + t_rect(cx - 16, y0 + 116, cx + 16, y0 + 118),
            WHITE)
        lay(t_rect(cx - 16, y0 + 12, cx - 10, y0 + 78), WHITE, 0.45)
        lay(pet_mark(360, 118, 50), acc)
    elif kind == 1:
        # (a drink can and a short coffee can: their rims, a gleam, their lids seen a little from over them, the drink can's tab; the
        # aluminium and steel marks beside them, one over the other (side by side the two rings looked a pair of glasses from the street))
        for cx, prof, rx_, gleam in ((108, PIC_CAN, 28, (14, 92)), (186, PIC_COFFEE, 22, (12, 70))):
            y0, h_ = 40, prof[-1][0]
            half = max(r for _, r in prof)
            lay(t_profile(cx, y0, prof), acc)
            top = [(cx + rx_ * math.cos(a), y0 + h_ + 6 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)]
            lay([[top[0], top[i], top[i + 1]] for i in range(1, 23)], light)
            lay(t_rect(cx - half, y0 + 9, cx + half, y0 + 11) + t_rect(cx - half, y0 + h_ - 17, cx + half, y0 + h_ - 15), WHITE)
            lay(t_rect(cx - half + 9, y0 + gleam[0], cx - half + 15, y0 + gleam[1]), WHITE, 0.45)
        lay(t_rect(105, 40 + 110, 117, 40 + 114), WHITE)
        lay(ring_mark(380, 132, 70, 27, METALS[lang][0], 24, font=font), acc)
        lay(ring_mark(380, 70, 70, 27, METALS[lang][1], 22, font=font), acc)
    else:
        # (glass bottles have no mark: a beer bottle, an isshōbin and a shōchū bottle, each its paper label, a gleam)
        for cx, prof, lab in ((166, PIC_BEER, (16, 46)), (256, PIC_SHO, (22, 60)), (346, PIC_SHOCHU, (14, 46))):
            y0 = 36
            half = max(r for _, r in prof)
            lay(t_profile(cx, y0, prof), acc)
            lay(t_rect(cx - half + 3, y0 + lab[0], cx + half - 3, y0 + lab[1]), WHITE)
            lay(t_rect(cx - half + 6, y0 + lab[1] + 6, cx - half + 11, y0 + lab[1] + 26), WHITE, 0.45)
    lay(t_text(note, SW / 2, 22, 20, SW - 70, font), INK)
    return st * 0.95 + np.array(PAPER, np.float32) * 0.05


# (item 1703: the stickers a picture of their own, a band for each of the page's languages (common.py's lang_stack: the game shows the
# page's, game/world/printLang), each band the three stickers in three of its cells and the moulded word in the fourth (MOULD_CELL: white
# letters, their edge's shade a see-through dark down and right of them, nothing else there: the tub's own tinted plastic shows through);
# the insides' picture back to its own (it was these over it, item 1191))
MOULD_PPM = 1600                                  # (the moulding's pixels a metre)
MOULD_BOX = (0.25, 0.052)                         # (its quad: across, up)
MOULD_CELL = (SW + (SW - MOULD_BOX[0] * MOULD_PPM) / 2, SH + (SH - MOULD_BOX[1] * MOULD_PPM) / 2)   # (its quad's corner in the band, px)


def worn(st, kind):
    """(item 1863) a sticker that's been out in the weather, each kind its own: bleached (its red and blue paler, the paper yellowed), water
    drawn in at its foot, scored through to the paper, grime along its edges, its corners rounded and a nick or two out of its edge"""
    k = 300 + 17 * kind
    X, Y = bw.grid(0, LBL_W, 0, LBL_H, SH, SW)
    grey = st.mean(-1, keepdims=True)
    f = np.array((0.16, 0.36, 0.25))[kind] * (0.6 + 0.8 * bw.noise(X, Y, 0.16, k, 3))[..., None]
    st = st * (1 - f) + (grey * 0.45 + bw.srgb("#efe9d8") * 0.55) * f
    st = bw.over(st, bw.srgb("#d8c79c"), 0.30 * bw.ease(0.4, 0.75, bw.noise(X, Y, 0.09, k + 1, 4)))
    d = np.minimum(np.minimum(X, LBL_W - X), np.minimum(Y, LBL_H - Y))
    st = bw.over(st, bw.srgb("#6d614c"), 0.55 * np.exp(-d / 0.006) * bw.ease(0.3, 0.6, bw.noise(X, Y, 0.03, k + 2, 4)))
    st = bw.over(st, bw.srgb("#7d6f55"), 0.40 * bw.rain(X, Y, LBL_H, k + 3, 0.16, 0.012, 0.30 + 0.12 * kind))
    st = bw.over(st, bw.srgb("#f3f0e6"), 0.85 * bw.scratches(X, Y, k + 4, 7 + 4 * kind, (0.02, 0.38, 0.02, 0.19), (0.02, 0.10), 0.0009))
    rub = (bw.noise(X, Y, 0.028, k + 5, 4) > 0.735 - 0.02 * kind) * (d < 0.05)
    st = bw.over(st, bw.srgb("#efeadc"), rub * 0.9)
    r_ = LBL_R
    qx, qy = np.maximum(np.abs(X - LBL_W / 2) - (LBL_W / 2 - r_), 0), np.maximum(np.abs(Y - LBL_H / 2) - (LBL_H / 2 - r_), 0)
    a = np.clip((r_ - np.hypot(qx, qy)) / 0.0012 + 0.5, 0, 1)
    for q in range(2 + kind):      # (nicks torn out of its edge)
        rng_ = np.random.default_rng(k + 60 + q)
        nx, ny = rng_.uniform(0.05, 0.35), (0.0, LBL_H)[int(rng_.random() < 0.4)]
        a = a * np.clip((np.hypot((X - nx) / 1.7, Y - ny) - rng_.uniform(0.003, 0.008) * (0.7 + 0.9 * bw.noise(X, Y, 0.008, k + q, 2))) / 0.0012 + 0.5, 0, 1)
    return st.astype(np.float32), a.astype(np.float32)


def labels_band(lang):
    rgb = np.zeros((AT_H, ATLAS_W, 3), np.float32) + np.array(PAPER, np.float32)
    alpha = np.ones((AT_H, ATLAS_W), np.float32)
    for kind in range(3):
        r0, c0 = (kind // 2) * SH, (kind % 2) * SW
        rgb[r0:r0 + SH, c0:c0 + SW], alpha[r0:r0 + SH, c0:c0 + SW] = worn(sticker(kind, lang), kind)
    # (the moulding's cell: its letters MOULD_H tall, no wider than 0.20, in the middle of its quad's place)
    rgb[SH:, SW:] = 1.0
    alpha[SH:, SW:] = 0.0
    font = LANG_FONTS[lang] if os.path.exists(LANG_FONTS[lang]) else FONT_GOTHIC
    g = glyphs(MOULD[lang], font)
    if g:
        ys = [q[1] for t in g for q in t]
        xs = [q[0] for t in g for q in t]
        k = min(MOULD_H / max(1e-6, max(ys) - min(ys)), 0.20 / max(1e-6, max(xs) - min(xs))) * MOULD_PPM
        cx, cy = SW / 2, SH / 2
        mark = raster([[(cx + x * k, cy + y * k) for x, y in t] for t in g], SH, SW)
        mark = thicken(mark, 0.8)
        # (item 1279's edge: a step darker down and right of the letters (here 6 px, 4 mm), the letters white over it)
        edge = np.zeros_like(mark)
        edge[:-6, 6:] = mark[6:, :-6]
        shade = np.clip(edge - mark, 0, 1) * 0.2
        rgb[SH:, SW:] = (mark[..., None] * 1.0 + shade[..., None] * 0.0) / np.maximum(1e-6, mark + shade)[..., None]
        alpha[SH:, SW:] = np.clip(mark + shade, 0, 1)
    return rgb, alpha


bands = [labels_band(l) for l in LANGS]
labels_pic = lang_stack([b[0] for b in bands])
labels_alpha = lang_stack([b[1] for b in bands])
LABELS_PIC = image("wheelie_labels", np.clip(labels_pic, 0, 1).astype(np.float32), alpha=labels_alpha)
BAGS_PIC = image("wheelie_insides", np.clip(pic, 0, 1).astype(np.float32))
if PREVIEW:
    # (the stickers as they're painted, to look at)
    sv = bpy.data.images.new("wheelie_labels_preview", ATLAS_W, labels_pic.shape[0])
    sv.pixels.foreach_set(np.concatenate([np.clip(labels_pic, 0, 1), labels_alpha[..., None]], -1).astype(np.float32).ravel())
    sv.filepath_raw = PREVIEW.replace(".png", "-labels.png")
    sv.file_format = "PNG"
    sv.save()

M = {
    "body": pbr("WheelieBody", (1, 1, 1), tex=BODY_PIC, rough=0.6),
    "bags": pbr("WheelieInsides", (1, 1, 1), tex=BAGS_PIC, rough=0.4),
    "labels": pbr("WheelieLabels", (1, 1, 1), tex=LABELS_PIC, rough=0.5, blend=True),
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
    up = (UP_ROWS[0] + min(1.0, max(0.0, y)) * (UP_ROWS[1] - UP_ROWS[0])) / AW
    if inner:
        # (its inner walls: round them, from the floor (dark, deep in) up to the rim)
        return (u * 512 / AW, (1 + (y - FLOOR_Y) / (RIM_Y - FLOOR_Y) * (IN_ROWS[1] - 1)) / AW)
    if abs(n.z) > 0.7:
        # (what lies level: the rim's top, the lip's underside, the foot: from above)
        return ((x + 0.32) / 0.64 * 512 / AW, (TOP_ROWS[0] + 1 + (z + 0.32) / 0.64 * (TOP_ROWS[1] - TOP_ROWS[0] - 2)) / AW)
    if -n.y > 0.55:
        return ((x + HALF) / (2 * HALF) * 255.0 / AW + 0.5 / AW, up)
    # (its sides from beside them, its back (its own way round) as a side)
    a = z if abs(n.x) > 0.5 else x
    return ((256.5 + (a + HALF) / (2 * HALF) * 255.0) / AW, up)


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


def wedge(pts):
    """a solid of eight points (the game's frame; its outer face last: four round, then the four behind them), its back (in the wall) left out"""
    vs_ = [bm.verts.new(P(*q)) for q in pts]
    for f in ((0, 1, 2, 3), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)):
        bm.faces.new([vs_[i] for i in f])


# (item 1863: three ribs up each side, their foot and head sloped in; a row of gussets under the rim's lip, sides and back)
for sx in (-1, 1):
    for z in RIB_Z:
        (ya, yb), i_ = RIB_Y, 0.004
        xa, xb = size_at(ya)[0] / 2, size_at(yb)[0] / 2
        out = [(sx * (xa + RIB_OUT), ya + 0.012, z - RIB_W * 0.7), (sx * (xa + RIB_OUT), ya + 0.012, z + RIB_W * 0.7),
               (sx * (xb + RIB_OUT), yb - 0.012, z + RIB_W * 0.7), (sx * (xb + RIB_OUT), yb - 0.012, z - RIB_W * 0.7)]
        wedge(out + [(sx * (xa - i_), ya, z - RIB_W), (sx * (xa - i_), ya, z + RIB_W), (sx * (xb - i_), yb, z + RIB_W), (sx * (xb - i_), yb, z - RIB_W)])
    for z in (-0.20, -0.07, 0.07, 0.20):
        yt_, yb_ = LEVELS[-1][0] - 0.0006, LEVELS[-1][0] - 0.05
        xt, xf = size_at(yt_)[0] / 2, size_at(yb_)[0] / 2
        wedge([(sx * (xf + 0.001), yb_, z - 0.004), (sx * (xf + 0.001), yb_, z + 0.004), (sx * (xt + LIP - 0.003), yt_, z + 0.004), (sx * (xt + LIP - 0.003), yt_, z - 0.004),
               (sx * (xf - 0.004), yb_ - 0.003, z - 0.004), (sx * (xf - 0.004), yb_ - 0.003, z + 0.004), (sx * (xt - 0.004), yt_, z + 0.004), (sx * (xt - 0.004), yt_, z - 0.004)])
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

# ---------------------------------------------------------------- what's in it (item 1177): each kind its own node: the liner bag turned
# out over the rim, the layer of things (a picture) a little over the floor, the solid things lying on it; nothing over the lid shut
IN_FOOT = (w_f - 2 * WALL - 0.008, d_f - 2 * WALL - 0.008)   # the inner walls across and deep at the floor, and at the rim (the tub's rings)
IN_RIM = (w_r - 2 * WALL, d_r - 2 * WALL)
IN_R = CORNER_R - WALL * 0.5
LAYER_Y = FLOOR_Y + 0.040            # the layer's top: the solid things lie on it
TOP_MAX = RIM_Y - 0.03               # nothing over it: the liner's inside comes down to here round the walls, the lid's 3.4 cm over
LINER_DOWN = 0.035                   # how far the liner's turned-out mouth hangs below the rim outside, and comes down inside
# (the things: their outline along them (t from foot to mouth, radius m), how long, how many sides round)
SHAPES = {
    0: ([(0.0, 0.026), (0.05, 0.032), (0.62, 0.032), (0.80, 0.0135), (0.885, 0.0135), (0.885, 0.0165), (1.0, 0.0165)], 0.205, 6),
    1: ([(0.0, 0.028), (0.03, 0.033), (0.97, 0.033), (1.0, 0.028)], 0.122, 7),
    2: ([(0.0, 0.028), (0.04, 0.031), (0.60, 0.031), (0.72, 0.0135), (0.95, 0.0125), (0.955, 0.0145), (1.0, 0.0145)], 0.235, 6),
}
HOW_MANY = {0: 7, 1: 10, 2: 6}


def inner_half(y):
    """the inner walls' half across and deep at a height"""
    k = min(1.0, max(0.0, (y - FLOOR_Y) / (RIM_Y - FLOOR_Y)))
    return (IN_FOOT[0] + (IN_RIM[0] - IN_FOOT[0]) * k) / 2, (IN_FOOT[1] + (IN_RIM[1] - IN_FOOT[1]) * k) / 2


def inside_by(x, z, y, gap):
    """whether a point (from above) is inside the inner walls' rounded outline at a height, `gap` clear of them"""
    hx_, hz_ = inner_half(y)
    hx_, hz_ = hx_ - gap, hz_ - gap
    ax, az, r = abs(x), abs(z), max(IN_R - gap, 0.005)
    if ax > hx_ or az > hz_:
        return False
    cx_, cz_ = hx_ - r, hz_ - r
    return not (ax > cx_ and az > cz_ and math.hypot(ax - cx_, az - cz_) > r)


def seg_dist(a0, a1, b0, b1):
    """the least distance between two segments from above (each two (x, z) ends), by sampling: enough for laying things side by side"""
    best = 9.0
    for i in range(9):
        p = (a0[0] + (a1[0] - a0[0]) * i / 8, a0[1] + (a1[1] - a0[1]) * i / 8)
        for j in range(9):
            q = (b0[0] + (b1[0] - b0[0]) * j / 8, b0[1] + (b1[1] - b0[1]) * j / 8)
            best = min(best, math.hypot(p[0] - q[0], p[1] - q[1]))
    return best


def thing(bm, uvl, kind, skin_k, mid, yaw, tilt, flip):
    """one thing lying on the layer: its outline (SHAPES) round its axis, turned `yaw` from above and its axis tipped `tilt` (its high end
    resting on the layer or on another's edge), from its foot to its mouth (`flip` the other way along); its foot and mouth closed across
    (ladders); its picture its skin's strip, along it from its foot"""
    prof, length, sides = SHAPES[kind]
    rmax = max(r for _, r in prof)
    d = Vector((math.cos(yaw) * math.cos(tilt), math.sin(tilt), math.sin(yaw) * math.cos(tilt)))
    if flip:
        d = -d
    e1 = Vector((0.0, 1.0, 0.0)).cross(d).normalized()
    e2 = d.cross(e1).normalized()
    c = Vector(mid)
    u0 = (skin_k * 32 + 4) / AT_W
    u1 = (skin_k * 32 + 28) / AT_W
    rings = []
    for t, r in prof:
        at = c + d * ((t - 0.5) * length)
        ring = []
        for s in range(sides):
            a = 2 * math.pi * s / sides
            q = at + e1 * (math.cos(a) * r) + e2 * (math.sin(a) * r)
            ring.append(bm.verts.new(P(q.x, q.y, q.z)))
        rings.append((t, ring))
    def turn_to(f, ref):
        f.normal_update()
        if f.normal.dot(ref) < 0:
            f.normal_flip()
    for (ta, ra), (tb, rb) in zip(rings, rings[1:]):
        mid_t = c + d * (((ta + tb) / 2 - 0.5) * length)
        for s in range(sides):
            s2 = (s + 1) % sides
            f = bm.faces.new((ra[s], ra[s2], rb[s2], rb[s]))
            for lp, (tt, ss) in zip(f.loops, ((ta, s), (ta, s + 1), (tb, s + 1), (tb, s))):
                lp[uvl].uv = (u0 + (u1 - u0) * ss / sides, (0.002 + tt * 0.996) * 0.5)
            # (out from its axis)
            turn_to(f, f.calc_center_median() - P(mid_t.x, mid_t.y, mid_t.z))
    # (its foot and its mouth closed across: ladders of quads, never a fan; facing out along its axis)
    for (t, ring), sgn in ((rings[0], -1), (rings[-1], 1)):
        for f in ladder_fill(bm, ring):
            for lp in f.loops:
                lp[uvl].uv = ((u0 + u1) / 2, (0.002 + t * 0.996) * 0.5)
            turn_to(f, P(d.x * sgn, d.y * sgn, d.z * sgn))
    return rmax


for kind in range(3):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rnd = __import__("random").Random(1177 + kind)
    # (the liner: from inside, LINER_DOWN under the rim round the walls, up over the rim's top and out past its lip, down LINER_DOWN outside;
    # its film's strip, v from its inside to its hanging edge)
    ins_h = inner_half(RIM_Y - LINER_DOWN)
    rings_l = [
        [bm.verts.new(P(x, RIM_Y - LINER_DOWN, z)) for x, z in outline(2 * ins_h[0] - 0.003, 2 * ins_h[1] - 0.003, IN_R - 0.0015, 0)],
        [bm.verts.new(P(x, RIM_Y + 0.0015, z)) for x, z in outline(w_r - 2 * WALL - 0.004, d_r - 2 * WALL - 0.004, IN_R - 0.002, 0)],
        [bm.verts.new(P(x, RIM_Y + 0.0015, z)) for x, z in outline(w_r + 2 * LIP + 0.004, d_r + 2 * LIP + 0.004, CORNER_R + LIP + 0.002, 0)],
        [bm.verts.new(P(x, RIM_Y - LINER_DOWN, z)) for x, z in outline(w_r + 2 * LIP + 0.008, d_r + 2 * LIP + 0.008, CORNER_R + LIP + 0.004, 0)],
    ]
    fu0 = (768 + kind * FW + 3) / AT_W
    fu1 = (768 + (kind + 1) * FW - 3) / AT_W
    vs = [0.5 + 0.002, 0.5 + 0.2, 0.5 + 0.3, 0.998]
    liner_faces = []
    for j in range(3):
        a, b2 = rings_l[j], rings_l[j + 1]
        for i in range(N_OUT):
            i2 = (i + 1) % N_OUT
            f = bm.faces.new((a[i], a[i2], b2[i2], b2[i]))
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uvl].uv = (fu0 + (fu1 - fu0) * ii / N_OUT, vs[jj])
            liner_faces.append(f)
    # (facing up and out: inside the bin toward its middle, over the rim up, outside out)
    for f in liner_faces:
        f.normal_update()
        cm = f.calc_center_median()
        top = cm.z > RIM_Y + 0.001
        outside = math.hypot(cm.x, cm.y) > math.hypot(*inner_half(RIM_Y)) + 0.004 and not top
        ref = Vector((0, 0, 1)) if top else Vector((cm.x, cm.y, 0)) * (1 if outside else -1)
        if f.normal.dot(ref) < 0:
            f.normal_flip()
    # (the layer of things under the solid ones: its rounded outline at its height, a hair in from the walls, its cell of the picture)
    lh = inner_half(LAYER_Y)
    pts = outline(2 * lh[0] - 0.004, 2 * lh[1] - 0.004, IN_R - 0.002, 0)
    ring = [bm.verts.new(P(x, LAYER_Y, z)) for x, z in pts]
    layer_faces = ladder_fill(bm, ring)
    for f in layer_faces:
        f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()
        for lp in f.loops:
            x, z = lp.vert.co.x, -lp.vert.co.y
            lp[uvl].uv = ((kind * CELL + (x / (2 * lh[0]) + 0.5) * (CELL - 4) + 2) / AT_W, 0.5 + ((0.5 - z / (2 * lh[1])) * (CELL - 4) + 2) / AT_H)
    # (the solid things: laid one by one where they fit, inside the walls and clear of each other, lying on the layer (a few tipped, an end
    # up on another's edge); each its own skin)
    placed = []
    tries = 0
    while len(placed) < HOW_MANY[kind] and tries < 4000:
        tries += 1
        prof, length, sides = SHAPES[kind]
        rmax = max(r for _, r in prof)
        yaw = rnd.uniform(0, math.pi)
        cx, cz = rnd.uniform(-0.25, 0.25), rnd.uniform(-0.26, 0.26)
        half = length / 2
        e0 = (cx - math.cos(yaw) * half, cz - math.sin(yaw) * half)
        e1_ = (cx + math.cos(yaw) * half, cz + math.sin(yaw) * half)
        if not all(inside_by(px, pz, LAYER_Y + rmax, rmax + 0.006) for px, pz in (e0, e1_, (cx, cz))):
            continue
        if any(seg_dist(e0, e1_, q0, q1) < rmax + qr + 0.004 for (q0, q1, qr) in placed):
            continue
        tilt = rnd.uniform(-0.06, 0.06)
        y = LAYER_Y + rmax + abs(tilt) * half + 0.001
        if y + rmax + abs(tilt) * half > TOP_MAX:
            continue
        k = SKIN0[kind] + rnd.randrange(N_SKINS[kind])
        thing(bm, uvl, kind, k, (cx, y, cz), yaw, tilt, rnd.random() < 0.5)
        placed.append((e0, e1_, rmax))
    top_y = max(v.co.z for v in bm.verts if v not in set(rings_l[1]) | set(rings_l[2]))
    print("WHEELIEBIN_INSIDE", kind, "things", len(placed), "tris", sum(len(f.verts) - 2 for f in bm.faces), "top", round(top_y, 4), "lid at", round(RIM_Y + 0.004, 4))
    assert top_y <= TOP_MAX + 1e-6, "a thing over the liner's inside"
    # (item 1191: the picture twice as tall, all this in its lower half)
    for f in bm.faces:
        for lp in f.loops:
            lp[uvl].uv = (lp[uvl].uv.x, lp[uvl].uv.y * AT_H / ATLAS_H)
    o = link(f"WheelieInside{kind}", bm, M["bags"])
    o.data.set_sharp_from_angle(angle=math.radians(50))

# (item 1703: the moulded word, a quad over the shoulder's flare (one plane from LEVELS[1] to LEVELS[2]), 1.5 mm off it; its letters in the
# labels' picture, the zh band's fourth cell (MOULD_CELL), the game showing the page's band. Put in each sticker's mesh (the same picture:
# one draw a bin for both, see-through as they are, the room's merge leaves them out))
MOULD_OUT = 0.0015
mx0, mx1 = -MOULD_BOX[0] / 2, MOULD_BOX[0] / 2
my0, my1 = MOULD_Y - MOULD_BOX[1] / 2, MOULD_Y + MOULD_BOX[1] / 2
assert LEVELS[1][0] < my0 and my1 < LEVELS[2][0] and mx1 < size_at(my0)[0] / 2 - CORNER_R and my0 > CH_Y[3], "the moulding off the flare"


def add_mould(bm, uvl):
    vs = [bm.verts.new(P(x, y, size_at(y)[1] / 2 + MOULD_OUT)) for x, y in ((mx0, my0), (mx1, my0), (mx1, my1), (mx0, my1))]
    f = bm.faces.new(vs)
    for lp in f.loops:
        uu = (lp.vert.co.x - mx0) / (mx1 - mx0)
        vv = (lp.vert.co.z - my0) / (my1 - my0)
        lp[uvl].uv = ((MOULD_CELL[0] + uu * MOULD_BOX[0] * MOULD_PPM) / ATLAS_W, band_v((MOULD_CELL[1] + vv * MOULD_BOX[1] * MOULD_PPM) / AT_H))
    return f


# ---------------------------------------------------------------- the stickers (item 1191): each kind's own, all three on the front's upper
# band in the same place (the game puts each bin's own on it), LBL_OUT off it (its plane leans as the front does, 0.70 to 0.975 up), its
# corners rounded (three points each), quads straight up across it (no fan); its cell of the insides' picture
for kind in range(3):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    x0, x1, yb, yt, r = -LBL_W / 2, LBL_W / 2, LBL_Y - LBL_H / 2, LBL_Y + LBL_H / 2, LBL_R
    assert yb > LEVELS[2][0] and yt < LEVELS[3][0] - 0.015 and x1 < LEVELS[2][1] / 2 - CORNER_R, "the sticker off the front's flat"
    # (item 1863: its corners rounded in its picture, not its shape; one corner come unstuck, folded up off the bin over a line across it)
    a, b = CURL[kind]
    xc, yc = (x1 if a else x0), (yt if b else yb)
    sx, sy = (-1 if a else 1), (-1 if b else 1)
    fx, fy = xc + sx * 0.062, yc + sy * 0.050
    xo, yo = (x0 if a else x1), (yb if b else yt)
    at = lambda x, y, out=0.0: P(x, y, size_at(y)[1] / 2 + LBL_OUT + out)      # noqa: E731
    v = {k: bm.verts.new(at(*q)) for k, q in dict(o=(xo, yo), oy=(xo, yc), f=(fx, yc), fo=(fx, yo), s=(xc, fy), so=(xc, yo)).items()}
    # (the curl: lifted along its middle a little, its tip well up and back in over the sticker)
    mid = bm.verts.new(at(xc + sx * 0.031, yc, 0.004)), bm.verts.new(at(xc, yc + sy * 0.025, 0.004))
    tip = bm.verts.new(at(xc + sx * 0.008, yc + sy * 0.007, 0.017))
    flat = {v["o"]: (xo, yo), v["oy"]: (xo, yc), v["f"]: (fx, yc), v["fo"]: (fx, yo), v["s"]: (xc, fy), v["so"]: (xc, yo),
            mid[0]: (xc + sx * 0.031, yc), mid[1]: (xc, yc + sy * 0.025), tip: (xc, yc)}
    faces = [bm.faces.new(q) for q in ((v["o"], v["oy"], v["f"], v["fo"]), (v["fo"], v["f"], v["s"], v["so"]), (v["f"], mid[0], mid[1], v["s"]), (mid[0], tip, mid[1]))]
    c0, r0 = (kind % 2) * SW, (kind // 2) * SH
    for f in faces:
        f.normal_update()
        if f.normal.dot(P(0, 0, 1)) < 0:
            f.normal_flip()
        for lp in f.loops:
            fx_, fy_ = flat[lp.vert]
            uu, vv = (fx_ - x0) / (x1 - x0), (fy_ - yb) / (yt - yb)
            lp[uvl].uv = ((c0 + 2 + uu * (SW - 4)) / ATLAS_W, band_v((r0 + 2 + vv * (SH - 4)) / AT_H))
    add_mould(bm, uvl)
    link(f"WheelieLabel{kind}", bm, M["labels"], smooth=False)

# ---------------------------------------------------------------- the lid
LID_W = w_r + 2 * (LIP + LID_OVER)
LID_BACK = -(d_r / 2 + 0.016)              # its back edge, along the hinge
LID_FRONT_Z = d_r / 2 + 0.012 + LID_FRONT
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
    f.normal_update()
    for lp in f.loops:
        x, z = lp.vert.co.x, -lp.vert.co.y
        if abs(f.normal.z) < 0.5:
            # (its edges and its lip from beside, not run out of the top's edge in stripes: a strip of the plain top, along them and up them)
            x, z = (x if abs(f.normal.y) > 0.5 else z) * 0.8, 0.225 + (lp.vert.co.z - RIM_Y) * 0.8
        lp[uvl].uv = ((LID_CELL[0][0] + (x + 0.32) / 0.64 * 256) / AW, (LID_CELL[0][1] + (z + 0.34) / 0.70 * 256) / AW)
lid_o = link("WheelieLid", bm, M["body"])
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


def mapped(bm, uvl, n0, fn):
    """the faces made since the n0-th given their places in the picture by fn(x, y, z, the face's facing)"""
    bm.faces.ensure_lookup_table()
    for f in bm.faces[n0:]:
        f.normal_update()
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = fn(co.x, co.z, -co.y, f)


def wheel(bm, uvl, cx, out):
    """(item 1863) a wheel: its tyre round (its shoulders cut back), its outer face's wall down to the pressed rim let in 7 mm, the hub cap on
    it; its inner face flat; `out` which way its outer face looks along x"""
    n, h = 16, WHEEL_W / 2
    prof = [(-h, WHEEL_R - 0.008), (-h + 0.007, WHEEL_R), (h - 0.007, WHEEL_R), (h, WHEEL_R - 0.008), (h, 0.062), (h - 0.007, 0.057)]
    ring = lambda x, r_, m=n: [bm.verts.new(P(cx + out * x, WHEEL_R + r_ * math.cos(2 * math.pi * j / m), AXLE_Z + r_ * math.sin(2 * math.pi * j / m))) for j in range(m)]   # noqa: E731
    rs = [ring(x, r_) for x, r_ in prof]
    n0 = len(bm.faces)
    for i, (ra, rb) in enumerate(zip(rs, rs[1:])):
        for j in range(n):
            f = bm.faces.new((ra[j], ra[(j + 1) % n], rb[(j + 1) % n], rb[j]))
            if i < 3:
                for lp, (jj, q) in zip(f.loops, ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))):
                    lp[uvl].uv = trim_uv("tread", jj / n, (0.0, 0.16, 0.84, 1.0)[q])
    face_uv = lambda x, y, z, f: trim_uv("wheel", (z - AXLE_Z) / 0.2 + 0.5, (y - WHEEL_R) / 0.2 + 0.5)      # noqa: E731
    made = [f for i, f in enumerate(list(bm.faces)[n0:]) if i >= 3 * n]
    made += ladder_fill(bm, rs[-1]) + ladder_fill(bm, list(reversed(rs[0])))
    c0, c1 = ring(h - 0.0075, 0.0165, 8), ring(h + 0.002, 0.014, 8)
    made += [bm.faces.new((c0[j], c0[(j + 1) % 8], c1[(j + 1) % 8], c1[j])) for j in range(8)] + ladder_fill(bm, c1)
    for f in made:
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = face_uv(co.x, co.z, -co.y, f)


bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
for sx in (-1, 1):
    wheel(bm, uvl, sx * WHEEL_X, sx)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
wheels = link("WheelieWheels", bm, M["body"])
wheels.data.set_sharp_from_angle(angle=math.radians(40))
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
round_v = lambda y, z, cy, cz: (math.atan2(z - cz, y - cy) / (2 * math.pi)) % 1.0      # noqa: E731
cyl(bm, (0.0, WHEEL_R, AXLE_Z), AXLE_R, 2 * WHEEL_X - WHEEL_W, 8)
mapped(bm, uvl, 0, lambda x, y, z, f: trim_uv("steel", x / 0.6 + 0.5, abs(2 * round_v(y, z, WHEEL_R, AXLE_Z) - 1)))
# (the lift bar across the channel, a finger's room off its floor)
bar_y = 0.34
bar_z = size_at(bar_y)[1] / 2 - CH_DEPTH + 0.014
n0 = len(bm.faces)
cyl(bm, (0.0, bar_y, bar_z), 0.010, 2 * CH_IN + 0.008, 8)
mapped(bm, uvl, n0, lambda x, y, z, f: trim_uv("steel", x / 0.3 + 0.5, abs(2 * round_v(y, z, bar_y, bar_z) - 1)))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
steel = link("WheelieSteel", bm, M["body"])
steel.data.set_sharp_from_angle(angle=math.radians(50))
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
# (the handle bar behind the top, under the hinge, on two brackets out from the back)
back_z = -(size_at(0.95)[1] / 2)
cyl(bm, (0.0, 0.946, back_z - 0.048), 0.016, 0.42, 10)
mapped(bm, uvl, 0, lambda x, y, z, f: trim_uv("grip", x / 0.42 + 0.5, abs(2 * round_v(y, z, 0.946, back_z - 0.048) - 1)))
n0 = len(bm.faces)
for sx in (-1, 1):
    box(None, (sx * 0.17, 0.946, back_z - 0.022), (0.03, 0.05, 0.052), None, bm)
    # (the axle's brackets: from the foot's back corners down round the axle)
    box(None, (sx * (LEVELS[0][1] / 2 - 0.05), WHEEL_R + 0.012, AXLE_Z + 0.012), (0.034, 0.07, 0.05), None, bm)
    # (the front feet under the foot's front corners)
    box(None, (sx * 0.175, FOOT_Y / 2, LEVELS[0][2] / 2 - 0.05), (0.05, FOOT_Y, 0.05), None, bm)
    # (the pedal's bearings under the foot's front)
    box(None, (sx * (PEDAL_W + 0.012), PEDAL_PIVOT[0], PEDAL_PIVOT[1] - 0.004), (0.016, 0.030, 0.034), None, bm)
mapped(bm, uvl, n0, lambda x, y, z, f: trim_uv("dark", (x * 3.7 + z * 2.1) % 1.0 * 0.5 + 0.25, (y * 9.0 + z * 4.0) % 1.0 * 0.6 + 0.2))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
dark = link("WheelieDark", bm, M["body"])
dark.data.set_sharp_from_angle(angle=math.radians(50))
# (item 1863: the foot pedal: a plate out before the foot, bent up a little at its front, its arm back to its pivot under the tub; its origin
# on the pivot)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
py_, pz_ = PEDAL_PIVOT
T_ = 0.009
sec = [(0.0, 0.0), (0.028, -0.004), (0.082, -0.004), (0.095, 0.003)]           # (out from the pivot, up: its underside)
lo = [[bm.verts.new(P(sx * PEDAL_W, y, z)) for sx in (-1, 1)] for z, y in sec]
hi_ = [[bm.verts.new(P(sx * PEDAL_W, y + T_, z)) for sx in (-1, 1)] for z, y in sec]
for i in range(len(sec) - 1):
    for a_, b_ in ((lo, 0), (hi_, 1)):
        q = (a_[i][0], a_[i][1], a_[i + 1][1], a_[i + 1][0])
        bm.faces.new(q)
    for s_ in (0, 1):
        bm.faces.new((lo[i][s_], lo[i + 1][s_], hi_[i + 1][s_], hi_[i][s_]))
bm.faces.new((lo[0][0], lo[0][1], hi_[0][1], hi_[0][0]))
bm.faces.new((lo[-1][0], lo[-1][1], hi_[-1][1], hi_[-1][0]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
mapped(bm, uvl, 0, lambda x, y, z, f: trim_uv("pedal", x / 0.15 + 0.5, z / 0.1) if abs(f.normal.z) > 0.6 else trim_uv("dark", x / 0.2 + 0.5, y / 0.02 + 0.4))
pedal = link("WheeliePedal", bm, M["body"], smooth=False)
pedal.location = P(0.0, py_, pz_)
assert py_ - 0.095 * math.sin(math.radians(13)) - 0.004 > 0.012, "the pedal on the ground"
assert pz_ + 0.095 < LID_FRONT_Z, "the pedal past the lid's lip"

def joined(objs, name):
    """(item 1863) those objects one mesh (they're one material): one draw and one ink line, not one each"""
    bpy.ops.object.select_all(action="DESELECT")
    for o_ in objs:
        o_.select_set(True)
        if o_ is not objs[0]:
            parts.remove(o_)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = objs[0].data.name = name
    return objs[0]


joined([wheels, steel, dark], "WheelieParts")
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
    for turn_ in ((0.9, 0.0, -1.0), (1.0, 0.0, 3.4)):      # (item 1863: its shaded sides seen too)
        fl = bpy.data.objects.new("Fill", bpy.data.lights.new("Fill", "SUN"))
        fl.data.energy = 1.4
        bpy.context.collection.objects.link(fl)
        fl.rotation_euler = turn_
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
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
    # (item 1191: the front close, each sticker in its turn, the lid shut)
    lid_o.rotation_euler.x = 0.0
    cam.location = P(0.35, 0.9, 1.25)
    cam.rotation_euler = (P(0, 0.78, 0.2) - cam.location).to_track_quat("-Z", "Y").to_euler()
    for kind in range(3):
        for o in parts:
            if o.name.startswith("WheelieLabel"):
                o.hide_render = o.name != f"WheelieLabel{kind}"
        bpy.context.scene.render.filepath = PREVIEW.replace(".png", f"-front{kind}.png")
        bpy.ops.render.render(write_still=True)
# (item 1863: the three as the game stands them, each its own cell of the picture)
if PREVIEW:
    lid_o.rotation_euler.x = 0.0
    for kind in range(3):
        for o in parts:
            if o.name.startswith("WheelieLabel"):
                o.hide_render = o.name != f"WheelieLabel{kind}"
        for o, cell, was in ((body, BODY_CELL[kind], BODY_CELL[max(0, kind - 1)]), (lid_o, LID_CELL[kind], LID_CELL[max(0, kind - 1)])):
            for q in o.data.uv_layers[0].data:
                q.uv = (q.uv[0] + (cell[0] - was[0]) / AW, q.uv[1] + (cell[1] - was[1]) / AW)
        for tag, at_, to_ in (("a", (1.0, 1.15, 1.9), (0, 0.52, 0)), ("b", (-1.7, 0.9, -1.0), (0, 0.5, 0))):
            cam.location = P(*at_)
            cam.rotation_euler = (P(*to_) - cam.location).to_track_quat("-Z", "Y").to_euler()
            bpy.context.scene.render.filepath = PREVIEW.replace(".png", f"-worn{kind}{tag}.png")
            bpy.ops.render.render(write_still=True)
print("WHEELIEBIN_DONE")
