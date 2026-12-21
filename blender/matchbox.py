"""
The matchbox kept in the stone lantern's fire box, beside its candle (item 1652, the owner's 「如果手動的話就是打開後，旁邊有火柴盒可以點，細節要做到」;
guestbar/stoneLantern.tsx): a small household box of the shop's own (広告マッチ: 火鉢 on its label in a brush hand, a flame over it, a vermilion
frame), its two long sides the brown striking strips, a kraft drawer that slides out of its sleeve with a bed of match heads in it, and a
match (a fresh one and a spent one, its head burnt black, its stick charred near it) to be taken out, struck and laid down.

In the lantern model's own units, as the candle is (0.017 round, 0.094 high): 0.07 long, 0.044 deep, 0.021 high (a little larger than a real
box beside a big 和ろうそく, to be seen through the window). Blender's x its length (the drawer slides out toward +x, its match heads at that
end), y its depth (the game's -z: its -y side the one toward the window), z up; its origin at the middle of its foot. Low-poly
(docs/MODELING.md): the sleeve a tube of card (outside, inside and the rims at its two open ends: 16 quads), the drawer a tray (outside,
inside, its rim: 14 quads), the bed of matches one quad, a match 11 (its stick and head), all boxes: 86 triangles for the box and a match,
the spent match 22 more. One picture (256 square) for all of it: the label, the striking strips, the card, the bed, the stick and the heads.

And (item 1811, the owner's 「他要有小燭台」) the little brass candlestick (手燭) its candle stands on: a dish with its rim turned up to catch the
wax, a cup round the candle's foot, a ring at its side to carry it by; turned about its height 16 round, the dish's faces 5 deep, the ring 8
long and 4 round. Its own node, `CandleDish`, its foot at the origin, the cup's floor DISH["seat"] up from it (the candle's foot stands there).

  blender -b --factory-startup --python blender/matchbox.py -- <project> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, image, pbr  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(1652)

# ---- sizes (the lantern model's units)
L, W, H, T = 0.070, 0.044, 0.021, 0.0012           # the sleeve: long, deep, high, its card
LD, WD, HD, TD = 0.068, W - 2 * T - 0.0006, H - 2 * T - 0.0006, 0.0009   # the drawer inside it
ZD = T + 0.0003                                     # the drawer's foot over the sleeve's
BED = 0.0105                                        # the matches' top over the drawer's floor
MATCH_L, STICK, HEAD_L, HEAD = 0.060, 0.0025, 0.0065, 0.0042

# =====================================================================
# The picture: 256 square, rows from its foot (v up)
# =====================================================================
S = 256
RECT = {
    "label": (4, 140, 164, 240),     # the sleeve's top: 160 x 100, as 0.070 x 0.044
    "strike": (4, 100, 164, 132),    # its long sides: the striking strip
    "card": (172, 100, 252, 240),    # card: the sleeve inside and its rims, the drawer
    "bed": (4, 4, 132, 92),          # the bed of matches seen from above, their heads at its right (+x)
    "stick": (140, 4, 200, 20),      # a stick, pale wood
    "char": (140, 26, 200, 42),      # a spent one's stick: charred at its head's end (its right), pale at its other
    "head": (206, 4, 222, 20),       # a head: a dark red
    "burnt": (228, 4, 244, 20),      # a spent one's head: black
    "brass": (140, 48, 252, 92),     # the candlestick: round it along x, from its foot's middle out over the rim to the cup's floor up y
}
px = np.zeros((S, S, 3), np.float32)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) + 0.5


def srgb(*c):
    """an sRGB colour (0..255) as the picture's linear value"""
    c = np.asarray(c, np.float32) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def fill(r, col, grain=0.0, streak=0.0):
    x0, y0, x1, y1 = r
    n = rng.normal(0, 1, (y1 - y0, x1 - x0)).astype(np.float32)
    k = 1 + grain * n + streak * np.sin(np.arange(x1 - x0, dtype=np.float32)[None, :] * 0.9 + rng.uniform(0, 6, (y1 - y0, 1)))
    px[y0:y1, x0:x1] = np.clip(srgb(*col)[None, None, :] * k[..., None], 0, 1)


# (card: a light kraft, its fibres a fine grain)
fill(RECT["card"], (196, 160, 112), grain=0.05)
fill(RECT["stick"], (226, 196, 148), streak=0.04)
fill(RECT["head"], (146, 38, 26), grain=0.08)
fill(RECT["burnt"], (34, 30, 28), grain=0.1)
# (the striking strip: a red-brown grit on card, its edges the card's)
x0, y0, x1, y1 = RECT["strike"]
fill(RECT["strike"], (196, 160, 112), grain=0.05)
g = srgb(92, 46, 36)[None, None, :] * (1 + 0.25 * rng.normal(0, 1, (y1 - y0 - 8, x1 - x0, 1)).astype(np.float32))
px[y0 + 4:y1 - 4, x0:x1] = np.clip(g, 0, 1)
# (a spent stick: charred black at its head's end, browned, then its own pale wood)
x0, y0, x1, y1 = RECT["char"]
u = (np.arange(x1 - x0, dtype=np.float32) + 0.5) / (x1 - x0)
burn = np.clip((u - 0.55) / 0.35, 0, 1)[None, :, None]
pale, brown, black = srgb(226, 196, 148), srgb(120, 78, 40), srgb(30, 26, 24)
col = np.where(burn < 0.5, pale + (brown - pale) * (burn * 2), brown + (black - brown) * (burn * 2 - 1))
px[y0:y1, x0:x1] = np.broadcast_to(col, (y1 - y0, x1 - x0, 3))
# (the bed: matches side by side across it, sticks along it, their heads a row of dark red bulbs at its right)
x0, y0, x1, y1 = RECT["bed"]
bw, bh = x1 - x0, y1 - y0
X, Y = xx[y0:y1, x0:x1] - x0, yy[y0:y1, x0:x1] - y0
n = 13
row = (Y / bh) * n
fr = row - np.floor(row)
gap = np.clip(1 - np.abs(fr - 0.5) * 2.4, 0, 1) ** 0.6
wood = srgb(222, 190, 140)[None, None, :] * (0.72 + 0.28 * gap[..., None]) * (1 + 0.04 * rng.normal(0, 1, (bh, bw, 1)).astype(np.float32))
jit = rng.uniform(-3, 3, n).astype(np.float32)
hx = bw - 9 + jit[np.clip(np.floor(row).astype(int), 0, n - 1)]
d = np.hypot((X - hx) / 6.0, (fr - 0.5) / 0.5)
head = np.clip((1.05 - d) * 4, 0, 1)
hc = srgb(150, 40, 24)[None, None, :] * (0.75 + 0.35 * np.clip(1 - d, 0, 1)[..., None])
px[y0:y1, x0:x1] = np.clip(wood * (1 - head[..., None]) + hc * head[..., None], 0, 1)

# (the candlestick's brass: a warm gold, brown where it's darkened in the crease at the cup's foot and under the dish, worn bright along its rim)
x0, y0, x1, y1 = RECT["brass"]
v = (np.arange(y1 - y0, dtype=np.float32) + 0.5) / (y1 - y0)
stops = [(0.0, (112, 78, 34)), (0.30, (150, 106, 48)), (0.42, (236, 196, 112)), (0.50, (206, 158, 78)), (0.66, (178, 130, 60)), (0.74, (122, 84, 38)),
         (0.80, (196, 148, 70)), (0.90, (240, 202, 120)), (1.0, (116, 80, 36))]
col = np.stack([np.interp(v, [s for s, _ in stops], [srgb(*c)[k] for _, c in stops]) for k in range(3)], -1)
worn = 1 + 0.07 * rng.normal(0, 1, (y1 - y0, x1 - x0, 1)).astype(np.float32) + 0.05 * np.sin(np.arange(x1 - x0, dtype=np.float32) * 0.34)[None, :, None]
px[y0:y1, x0:x1] = np.clip(col[:, None, :] * worn, 0, 1)

# (the label: a vermilion frame round a cream field, a flame over 火鉢 in a brush hand: the shop's own matches)
x0, y0, x1, y1 = RECT["label"]
fill(RECT["label"], (198, 52, 38), grain=0.03)
fill((x0 + 7, y0 + 7, x1 - 7, y1 - 7), (240, 228, 200), grain=0.025)


def glyph(ch, font):
    bpy.ops.object.text_add(location=(0, 0, 0))
    tx = bpy.context.view_layer.objects.active
    tx.data.body = ch
    tx.data.font = bpy.data.fonts.load(font, check_existing=True)
    tx.data.size = 1.0
    tx.data.align_x = "CENTER"
    tx.data.align_y = "CENTER"
    tx.data.resolution_u = 6
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.view_layer.objects.active
    bm_ = bmesh.new()
    bm_.from_mesh(o.data)
    bmesh.ops.triangulate(bm_, faces=bm_.faces[:])
    tris = [[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm_.faces]
    bm_.free()
    bpy.data.objects.remove(o)
    return tris


SS = 4


def fill_tris(mask, tris, cx, cy, s):
    """triangles (a glyph's, about a unit high) set in `mask` (SS samples a pixel each way: a union, no seams between them) at (cx, cy)
    pixels, `s` pixels a unit"""
    Hm, Wm = mask.shape
    for t in tris:
        P = [((cx + x * s) * SS, (cy + y * s) * SS) for x, y in t]
        x0_, x1_ = int(max(0, min(p[0] for p in P))), int(min(Wm - 1, max(p[0] for p in P) + 1))
        y0_, y1_ = int(max(0, min(p[1] for p in P))), int(min(Hm - 1, max(p[1] for p in P) + 1))
        if x1_ < x0_ or y1_ < y0_:
            continue
        gy, gx = np.mgrid[y0_:y1_ + 1, x0_:x1_ + 1].astype(np.float32) + 0.5
        (ax, ay), (bx, by), (qx, qy) = P
        d1 = (gx - bx) * (ay - by) - (ax - bx) * (gy - by)
        d2 = (gx - qx) * (by - qy) - (bx - qx) * (gy - qy)
        d3 = (gx - ax) * (qy - ay) - (qx - ax) * (gy - ay)
        mask[y0_:y1_ + 1, x0_:x1_ + 1] |= ~(((d1 < 0) | (d2 < 0) | (d3 < 0)) & ((d1 > 0) | (d2 > 0) | (d3 > 0)))


BRUSH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "YujiBoku-Regular.ttf")
FONT = BRUSH if os.path.exists(BRUSH) else "C:/Windows/Fonts/msjhbd.ttc"
# (火鉢 large across the label's middle, a little right of it; the flame to its left, as a mark)
big = np.zeros((S * SS, S * SS), bool)
my = y0 + 48
fill_tris(big, glyph("火", FONT), x0 + 77, my, 48)
fill_tris(big, glyph("鉢", FONT), x0 + 124, my, 48)
# (the brush's strokes made a little bolder: the label's seen small through the window)
for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (-1, -1)):
    big = big | np.roll(np.roll(big, dy, 0), dx, 1)
ink = big.reshape(S, SS, S, SS).mean(axis=(1, 3)).astype(np.float32)
# (a flame to their left: a teardrop, its tip up, red outside and gold in it)
fy, fx = y0 + 44, x0 + 34
d_out = np.hypot((xx - fx) / 13.0, np.where(yy > fy, (yy - fy) / 26.0, (yy - fy) / 13.0))
d_in = np.hypot((xx - fx) / 6.5, np.where(yy > fy - 3, (yy - fy + 3) / 13.0, (yy - fy + 3) / 6.5))
flame = np.clip((1 - d_out) * 8, 0, 1)
core = np.clip((1 - d_in) * 8, 0, 1)
lab = np.zeros((S, S), bool)
lab[y0 + 7:y1 - 7, x0 + 7:x1 - 7] = True
px[lab] = px[lab] * (1 - flame[lab, None]) + srgb(206, 58, 34)[None, :] * flame[lab, None]
px[lab] = px[lab] * (1 - core[lab, None]) + srgb(250, 196, 70)[None, :] * core[lab, None]
px[lab] = px[lab] * (1 - ink[lab, None]) + srgb(30, 24, 22)[None, :] * ink[lab, None]
# (a fine line just in from the frame)
line = np.zeros((S, S), bool)
line[y0 + 10:y1 - 10, x0 + 10:x1 - 10] = True
line[y0 + 11:y1 - 11, x0 + 11:x1 - 11] = False
px[line] = srgb(198, 52, 38)

MAT = pbr("Matchbox", (1, 1, 1), tex=image("MatchboxPicture", px), rough=0.85)

# =====================================================================
# Shapes
# =====================================================================


def uvmap(rect, a, ar, b, br, flip_a=False, flip_b=False):
    """a point's place in `rect` (pixels): along its axis `a` over `ar`, `b` over `br`"""
    x0_, y0_, x1_, y1_ = rect

    def f(co):
        s = (co[a] - ar[0]) / (ar[1] - ar[0])
        t = (co[b] - br[0]) / (br[1] - br[0])
        s, t = (1 - s if flip_a else s), (1 - t if flip_b else t)
        return ((x0_ + s * (x1_ - x0_)) / S, (y0_ + t * (y1_ - y0_)) / S)
    return f


def face(bm, uvl, cos, want, uv):
    vs = [bm.verts.new(c) for c in cos]
    f = bm.faces.new(vs)
    f.normal_update()
    if f.normal.dot(want) < 0:
        f.normal_flip()
    for lp in f.loops:
        lp[uvl].uv = uv(lp.vert.co)
    return f


def obj_of(bm, name):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(MAT)
    for p in o.data.polygons:
        p.use_smooth = False
    return o


from mathutils import Vector  # noqa: E402

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def tube(bm, uvl, x0, x1, y0, y1, z0, z1, t, out_uv, in_uv, rim_uv):
    """a tube of card along x, open at both ends: its outside (`out_uv`: top, bottom, front (-y), back (+y)), its inside, its two rims"""
    yi0, yi1, zi0, zi1 = y0 + t, y1 - t, z0 + t, z1 - t
    face(bm, uvl, [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], Z, out_uv["top"])
    face(bm, uvl, [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], -Z, out_uv["bottom"])
    face(bm, uvl, [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], -Y, out_uv["front"])
    face(bm, uvl, [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], Y, out_uv["back"])
    face(bm, uvl, [(x0, yi0, zi1), (x1, yi0, zi1), (x1, yi1, zi1), (x0, yi1, zi1)], -Z, in_uv)
    face(bm, uvl, [(x0, yi0, zi0), (x1, yi0, zi0), (x1, yi1, zi0), (x0, yi1, zi0)], Z, in_uv)
    face(bm, uvl, [(x0, yi0, zi0), (x1, yi0, zi0), (x1, yi0, zi1), (x0, yi0, zi1)], Y, in_uv)
    face(bm, uvl, [(x0, yi1, zi0), (x1, yi1, zi0), (x1, yi1, zi1), (x0, yi1, zi1)], -Y, in_uv)
    for x, n in ((x0, -X), (x1, X)):
        face(bm, uvl, [(x, y0, z1), (x, y1, z1), (x, yi1, zi1), (x, yi0, zi1)], n, rim_uv)
        face(bm, uvl, [(x, y0, z0), (x, y1, z0), (x, yi1, zi0), (x, yi0, zi0)], n, rim_uv)
        face(bm, uvl, [(x, y0, z0), (x, y0, z1), (x, yi0, zi1), (x, yi0, zi0)], n, rim_uv)
        face(bm, uvl, [(x, y1, z0), (x, y1, z1), (x, yi1, zi1), (x, yi1, zi0)], n, rim_uv)


# ---- the sleeve
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
card_xy = uvmap(RECT["card"], 0, (-L / 2, L / 2), 1, (-W / 2, W / 2))
tube(bm, uvl, -L / 2, L / 2, -W / 2, W / 2, 0.0, H, T,
     {"top": uvmap(RECT["label"], 0, (-L / 2, L / 2), 1, (-W / 2, W / 2)), "bottom": card_xy,
      "front": uvmap(RECT["strike"], 0, (-L / 2, L / 2), 2, (0.0, H)), "back": uvmap(RECT["strike"], 0, (-L / 2, L / 2), 2, (0.0, H), flip_a=True)},
     card_xy, uvmap(RECT["card"], 1, (-W / 2, W / 2), 2, (0.0, H)))
sleeve = obj_of(bm, "MatchboxSleeve")

# ---- the drawer: a tray of card, open at its top
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
x0, x1, y0, y1, z0, z1 = -LD / 2, LD / 2, -WD / 2, WD / 2, ZD, ZD + HD
xi0, xi1, yi0, yi1, zi0 = x0 + TD, x1 - TD, y0 + TD, y1 - TD, z0 + TD
cxy = uvmap(RECT["card"], 0, (x0, x1), 1, (y0, y1))
cxz = uvmap(RECT["card"], 0, (x0, x1), 2, (z0, z1))
cyz = uvmap(RECT["card"], 1, (y0, y1), 2, (z0, z1))
face(bm, uvl, [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], -Z, cxy)
face(bm, uvl, [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], -Y, cxz)
face(bm, uvl, [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], Y, cxz)
face(bm, uvl, [(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], -X, cyz)
face(bm, uvl, [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], X, cyz)
face(bm, uvl, [(xi0, yi0, zi0), (xi1, yi0, zi0), (xi1, yi1, zi0), (xi0, yi1, zi0)], Z, cxy)
face(bm, uvl, [(xi0, yi0, zi0), (xi1, yi0, zi0), (xi1, yi0, z1), (xi0, yi0, z1)], Y, cxz)
face(bm, uvl, [(xi0, yi1, zi0), (xi1, yi1, zi0), (xi1, yi1, z1), (xi0, yi1, z1)], -Y, cxz)
face(bm, uvl, [(xi0, yi0, zi0), (xi0, yi1, zi0), (xi0, yi1, z1), (xi0, yi0, z1)], X, cyz)
face(bm, uvl, [(xi1, yi0, zi0), (xi1, yi1, zi0), (xi1, yi1, z1), (xi1, yi0, z1)], -X, cyz)
face(bm, uvl, [(x0, y0, z1), (x1, y0, z1), (xi1, yi0, z1), (xi0, yi0, z1)], Z, cxy)
face(bm, uvl, [(x0, y1, z1), (x1, y1, z1), (xi1, yi1, z1), (xi0, yi1, z1)], Z, cxy)
face(bm, uvl, [(x0, y0, z1), (x0, y1, z1), (xi0, yi1, z1), (xi0, yi0, z1)], Z, cxy)
face(bm, uvl, [(x1, y0, z1), (x1, y1, z1), (xi1, yi1, z1), (xi1, yi0, z1)], Z, cxy)
drawer = obj_of(bm, "MatchboxDrawer")

# ---- the bed of matches in it (its own: hidden once the box is empty)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
zb = zi0 + BED
face(bm, uvl, [(xi0, yi0, zb), (xi1, yi0, zb), (xi1, yi1, zb), (xi0, yi1, zb)], Z, uvmap(RECT["bed"], 0, (xi0, xi1), 1, (yi0, yi1)))
bed = obj_of(bm, "MatchboxBed")


def match(name, stick_rect, head_rect):
    """a match, its head's middle at the origin, its stick along -x from it: the stick's four sides and its end, the head a box over it"""
    bm_ = bmesh.new()
    uvl_ = bm_.loops.layers.uv.new()
    s, a, b = STICK / 2, -MATCH_L + HEAD_L / 2, -HEAD_L / 2 + 0.0008
    st = uvmap(stick_rect, 0, (a, b), 1, (-s, s))
    stz = uvmap(stick_rect, 0, (a, b), 2, (-s, s))
    face(bm_, uvl_, [(a, -s, s), (b, -s, s), (b, s, s), (a, s, s)], Z, st)
    face(bm_, uvl_, [(a, -s, -s), (b, -s, -s), (b, s, -s), (a, s, -s)], -Z, st)
    face(bm_, uvl_, [(a, -s, -s), (b, -s, -s), (b, -s, s), (a, -s, s)], -Y, stz)
    face(bm_, uvl_, [(a, s, -s), (b, s, -s), (b, s, s), (a, s, s)], Y, stz)
    face(bm_, uvl_, [(a, -s, -s), (a, s, -s), (a, s, s), (a, -s, s)], -X, uvmap(stick_rect, 1, (-s, s), 2, (-s, s)))
    h, e = HEAD / 2, HEAD_L / 2
    hd = uvmap(head_rect, 0, (-e, e), 1, (-h, h))
    hz = uvmap(head_rect, 0, (-e, e), 2, (-h, h))
    hy = uvmap(head_rect, 1, (-h, h), 2, (-h, h))
    face(bm_, uvl_, [(-e, -h, h), (e, -h, h), (e, h, h), (-e, h, h)], Z, hd)
    face(bm_, uvl_, [(-e, -h, -h), (e, -h, -h), (e, h, -h), (-e, h, -h)], -Z, hd)
    face(bm_, uvl_, [(-e, -h, -h), (e, -h, -h), (e, -h, h), (-e, -h, h)], -Y, hz)
    face(bm_, uvl_, [(-e, h, -h), (e, h, -h), (e, h, h), (-e, h, h)], Y, hz)
    face(bm_, uvl_, [(e, -h, -h), (e, h, -h), (e, h, h), (e, -h, h)], X, hy)
    face(bm_, uvl_, [(-e, -h, -h), (-e, h, -h), (-e, h, h), (-e, -h, h)], -X, hy)
    return obj_of(bm_, name)


fresh = match("Match", RECT["stick"], RECT["head"])
spent = match("MatchSpent", RECT["char"], RECT["burnt"])

# ---- (item 1811) the candlestick its candle stands on
# (its section from its foot's edge out under the dish, over its rim and in to the cup, up the cup and down inside to its floor: r, z, and how
# far up its picture; the foot's underside and the cup's floor under the candle not made: never seen)
DISH = {"foot": 0.026, "r": 0.045, "rim": 0.0125, "cup": 0.0305, "seat": 0.0045, "n": 16}
SECTION = [(0.026, 0.0, 0.02), (0.037, 0.003, 0.26), (0.045, 0.0125, 0.42), (0.0405, 0.0095, 0.50), (0.0335, 0.0045, 0.70), (0.0325, 0.0155, 0.86),
           (0.0292, 0.0155, 0.92), (0.0285, 0.0045, 1.0)]


def dish():
    bm_ = bmesh.new()
    uvl_ = bm_.loops.layers.uv.new()
    x0_, y0_, x1_, y1_ = RECT["brass"]
    n = DISH["n"]
    ring = [[bm_.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)] for r, z, _ in SECTION]

    def quad(vs, uvs):
        f = bm_.faces.new(vs)
        for lp, (u_, v_) in zip(f.loops, uvs):
            lp[uvl_].uv = ((x0_ + 1 + u_ * (x1_ - x0_ - 2)) / S, (y0_ + 1 + v_ * (y1_ - y0_ - 2)) / S)
        return f
    for k in range(len(SECTION) - 1):
        for i in range(n):
            j, u0_, u1_, va, vb = (i + 1) % n, i / n, (i + 1) / n, SECTION[k][2], SECTION[k + 1][2]
            quad([ring[k][i], ring[k][j], ring[k + 1][j], ring[k + 1][i]], [(u0_, va), (u1_, va), (u1_, vb), (u0_, vb)])
    # (the carrying ring: a loop of flat brass stood up at its +x side, from under the rim out and back in to the rim's top)
    m_, c_, rr, t_ = 8, (0.0535, 0.0, 0.0120), 0.0105, 0.0022
    loop = []
    for i in range(m_ + 1):
        a = math.radians(-152 + 304 * i / m_)
        out = Vector((math.cos(a), 0.0, math.sin(a)))
        p = Vector(c_) + out * rr
        loop.append([bm_.verts.new(p + out * (t_ / 2 * sx) + Y * (t_ * 0.9 * sy)) for sx, sy in ((1, -1), (1, 1), (-1, 1), (-1, -1))])
    for i in range(m_):
        for q in range(4):
            r_ = (q + 1) % 4
            quad([loop[i][q], loop[i][r_], loop[i + 1][r_], loop[i + 1][q]], [(i / m_, 0.44), (i / m_, 0.52), ((i + 1) / m_, 0.52), ((i + 1) / m_, 0.44)])
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    o_ = obj_of(bm_, "CandleDish")
    for p_ in o_.data.polygons:
        p_.use_smooth = True
    o_.data.set_sharp_from_angle(angle=math.radians(38))
    return o_


candle_dish = dish()

parts = [sleeve, drawer, bed, fresh, spent, candle_dish]
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("MATCHBOX_TRIS", tris, "box and a match", tris["MatchboxSleeve"] + tris["MatchboxDrawer"] + tris["MatchboxBed"] + tris["Match"])

root = bpy.data.objects.new("Matchbox", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
if PREVIEW:
    # (laid out to be seen: the drawer half out, a match by it, the spent one beyond)
    drawer.location.x = 0.03
    bed.location.x = 0.03
    fresh.location = (0.02, -0.04, 0.003)
    spent.location = (0.02, -0.055, 0.003)
    candle_dish.location = (0.0, 0.085, 0.0)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = (0.03, -0.2, 0.16)
    cam.rotation_euler = (math.radians(52), 0, 0)
    cam.data.lens = 70
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(40), math.radians(20), math.radians(30))
    bpy.context.collection.objects.link(sun)
    world = bpy.data.worlds.new("W")
    world.color = (0.35, 0.33, 0.3)
    bpy.context.scene.world = world
    sc = bpy.context.scene
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = engine
            break
        except TypeError:
            continue
    sc.render.resolution_x, sc.render.resolution_y = 1000, 700
    sc.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
    for o in parts:
        o.location = (0.0, 0.0, 0.0)
# (the two matches laid out beside the box, apart, each on the ground: the game sets them where they are each moment)
fresh.location = (0.0, -W / 2 - 0.008, HEAD / 2)
spent.location = (0.0, -W / 2 - 0.016, HEAD / 2)
candle_dish.location = (0.0, W / 2 + 0.06, 0.0)
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "matchbox.glb"), os.path.join(PROJECT, "blender", "matchbox.blend"),
            None, ladder=False)
print("MATCHBOX_DONE")
