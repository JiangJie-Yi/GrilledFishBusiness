"""The little waste basket on the bar (item 1869, the owner's 「垃圾桶可以在大一些且應符合比例，材質感更美化些。」), tableBasket.glb, in the bar's own
units at the size it's drawn at (never scaled in the game):

  TableBasket     split bamboo woven two over and two under, turning its way four times round (網代編み), a smoked strip here and there; its mouth and
                  its foot bound round with rattan (籐の巻き縁), the bindings standing out of it, the mouth's laced on with crossed strands; inside, its
                  weave going dark to its floor; the strip of washi with ごみ on its front (-z, the customers' side), its edges rubbed.
                  TOP is the mouth's height, OUT how far out its binding stands (roasting/bins.tsx's BASKET_TOP; bar.ts's PLACE.basket)
  TableBasketInk  its ink line: its outside a hair bigger, faces turned in

It was cylinders in the game's own code, 0.053 round and 0.080 tall, its weave flat colour (466 triangles); now 1.3 times that. One picture for its
colour and one for its relief (1024 x 512).

    blender -b --factory-startup --python blender/tablebasket.py -- <project path> [preview.png]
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
from textmask import lathe, text_mask  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
BRUSH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "YujiBoku-Regular.ttf")
seed(1869)
bpy.ops.wm.read_factory_settings(use_empty=True)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


SEG = 20
FOOT, MOUTH = 0.0585, 0.069         # the woven wall's outside at its foot and its mouth
TOP, OUT = 0.1045, 0.0735
W, H = 1024, 512
# the picture's strips, in pixels up it: (from, to)
WALL, RIM, KNOT, IN = (4, 206), (216, 282), (292, 326), (338, 508)
IN_U, TAG, FLOOR = (0, 640), (668, 338, 96, 170), (800, 338, 170)      # inside across; the washi (x, y, w, h); the floor (x, y, side)


def v_of(strip, t):
    return (strip[0] + (strip[1] - strip[0]) * t) / H


# ---------------------------------------------------------------- the picture
def weave(w, h, across, up, dark=0.0):
    """w x h px of the twill, `across` strips round it (a multiple of 16) and `up` up it: its colour and its relief (0..1)"""
    s = 3
    X, Y = np.meshgrid((np.arange(w * s) + 0.5) / (w * s) * across, (np.arange(h * s) + 0.5) / (h * s) * up)
    i, j, fx, fy = np.floor(X).astype(int), np.floor(Y).astype(int), X % 1, Y % 1
    # (its slant turns round: up to the right, then to the left, four times)
    n = across // 4
    k = i % (2 * n)
    slant = np.where(k < n, k, 2 * n - 1 - k)
    m = (slant + j) % 4
    over = m < 2                                                    # (a strip going round lies over, else one going up)
    side, along, end = np.where(over, fy, fx), np.where(over, fx, fy), None
    # (how far along the two cells it lies over: it dives under at either end)
    first = np.where(over, np.where(k < n, m == 0, m == 1), (j % 2 == 0) & False)
    run = np.where(over, (along + np.where(first, 0, 1)) / 2, (along + ((slant + j) % 4 - 2)) / 2)
    arch = np.sin(np.clip(run, 0, 1) * math.pi) ** 0.45
    prof = np.clip(1 - np.abs(side - 0.5) / 0.46, 0, 1)
    body = smooth(0.0, 0.34, prof)
    hgt = body * (0.42 + 0.58 * arch)
    # (each strip its own colour, all its way; a smoked one now and then; its fibres run along it)
    rnd = np.random.default_rng(7)
    up_tone, go_tone = 0.86 + 0.24 * rnd.random(across), 0.88 + 0.2 * rnd.random(up)
    smoked = rnd.random(across) < 0.13
    tone = np.where(over, go_tone[j], up_tone[i])
    fibre = rnd.random((97, 41))[(i * 13 + j * 0 + np.where(over, j * 29, 0)) % 97, np.minimum(40, (side * 9).astype(int) + np.where(over, j, i) * 5 % 32)]
    pale, honey, brown = np.array((0.93, 0.71, 0.42)), np.array((0.80, 0.53, 0.27)), np.array((0.45, 0.26, 0.12))
    col = np.where(over[..., None], pale, honey) * tone[..., None] * (0.9 + 0.17 * fibre)[..., None]
    col = np.where((~over & smoked[i])[..., None], brown * (0.95 + 0.3 * fibre)[..., None], col)
    gap = np.array((0.17, 0.095, 0.045))
    col = gap + (col - gap) * (body * (0.5 + 0.5 * arch))[..., None]
    # (the bamboo's skin catching the light along the middle of each strip)
    col = col + (np.array((0.16, 0.14, 0.09)) * (smooth(0.55, 1.0, prof) * arch * 0.75)[..., None])
    return [a.reshape(h, s, w, s, -1).mean(axis=(1, 3)).squeeze() for a in (col, hgt)]


def binding(w, h, turns, lean):
    """w x h px of rattan wound round and round, `turns` of it, leaning by `lean` turns from its foot to its top"""
    X, Y = np.meshgrid((np.arange(w) + 0.5) / w * turns, (np.arange(h) + 0.5) / h)
    x = X + Y * lean
    i, f = np.floor(x).astype(int) % turns, x % 1
    rnd = np.random.default_rng(3)
    tone = (0.82 + 0.34 * rnd.random(turns))[i]
    body = smooth(0.0, 0.3, np.clip(1 - np.abs(f - 0.5) / 0.48, 0, 1))
    col = mix((0.13, 0.065, 0.03), (0.42, 0.235, 0.115), body) * tone[..., None]
    col = col + np.array((0.22, 0.15, 0.09)) * (smooth(0.35, 0.1, np.abs(f - 0.42)) * smooth(0.0, 0.35, Y) * smooth(1.0, 0.6, Y))[..., None] * 0.8
    return col, body


pic, rel = np.full((H, W, 3), 0.2, np.float32), np.full((H, W), 0.5, np.float32)
wall_c, wall_h = weave(W, WALL[1] - WALL[0], 80, 16)
gu, gv = np.meshgrid((np.arange(W) + 0.5) / W, (np.arange(WALL[1] - WALL[0]) + 0.5) / (WALL[1] - WALL[0]))
# (handled and wiped: darker toward its foot, and in patches; drawn tight and dark under the mouth's binding)
patch = fbm(W, 6, 3, 4)[:gv.shape[0]]
wall_c = wall_c * (0.68 + 0.32 * smooth(0.0, 0.42, gv))[..., None] * (0.9 + 0.18 * patch)[..., None] * (1 - 0.45 * smooth(0.9, 1.0, gv))[..., None]
# (the lacing: crossed strands of the rattan, down off the binding into the weave)
lace = np.zeros_like(gv)
for sgn in (1, -1):
    x = (gu * 36 + sgn * (1 - gv) * 6.5) % 1
    lace = np.maximum(lace, smooth(0.16, 0.09, np.abs(x - 0.5)) * smooth(0.845, 0.86, gv))
wall_c = mix(wall_c, np.array((0.40, 0.22, 0.105)) * (0.9 + 0.25 * patch)[..., None], lace)
wall_h = np.maximum(wall_h * (1 - lace), lace * 1.25)
pic[WALL[0]:WALL[1]], rel[WALL[0]:WALL[1]] = wall_c, wall_h
for strip, turns, lean in ((RIM, 64, 1.4), (KNOT, 58, 0.9)):
    c, h_ = binding(W, strip[1] - strip[0], turns, lean)
    pic[strip[0]:strip[1]], rel[strip[0]:strip[1]] = c, h_
# (inside: the same weave, going to dark at its foot)
hh, ww = IN[1] - IN[0], IN_U[1] - IN_U[0]
in_c, in_h = weave(ww, hh, 80, 16)
deep = smooth(0.0, 1.0, np.linspace(0, 1, hh))[:, None, None]
pic[IN[0]:IN[1], IN_U[0]:IN_U[1]] = in_c * (0.15 + 0.6 * deep) * np.array((1.0, 0.88, 0.76))
rel[IN[0]:IN[1], IN_U[0]:IN_U[1]] = in_h
x, y, s = FLOOR
fc, fh = weave(s, s, 32, 20)
fy, fx = np.mgrid[0:s, 0:s] / (s - 1) - 0.5
pic[y:y + s, x:x + s] = fc * (0.24 + 0.12 * smooth(0.5, 0.1, np.hypot(fx, fy)))[..., None] * np.array((1.0, 0.86, 0.72))
rel[y:y + s, x:x + s] = fh
# (the washi: its fibres, a little yellowed, browner and rubbed at its edges, a crease across a corner; ごみ in the brush, its seal in red)
x, y, w, h = TAG
ty, tx = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
fib = fbm(256, 30, 5, 3)[:h, :w]
paper = np.array((0.93, 0.88, 0.75)) * (0.93 + 0.12 * fib)[..., None]
edge = np.minimum.reduce([tx, w - tx, ty, h - ty])
worn = smooth(9, 0, edge + (fbm(256, 14, 14, 3)[:h, :w] - 0.5) * 9)
paper = mix(paper, (0.62, 0.46, 0.27), worn * 0.75)
paper = paper * (1 - 0.14 * smooth(1.6, 0.3, np.abs((tx - 60) * 0.7 + (ty - 148))))[..., None]
stain = smooth(0.62, 0.8, fbm(256, 5, 5, 3)[h:2 * h if 2 * h <= 256 else 256, :w]) if 2 * h <= 256 else smooth(0.6, 0.78, fbm(256, 5, 5, 3)[:h, 100:100 + w])
paper = mix(paper, (0.74, 0.58, 0.36), stain * 0.35)
ink = np.maximum(text_mask(h, w, "ご", BRUSH, 48, 124, 50, 66), text_mask(h, w, "み", BRUSH, 48, 70, 46, 66))
paper = mix(paper, (0.10, 0.075, 0.06), ink * (0.86 + 0.14 * fib))
seal = ((np.abs(tx - 49) < 12) & (np.abs(ty - 24) < 12)).astype(np.float32)
paper = mix(paper, (0.66, 0.13, 0.09), seal * (0.8 + 0.2 * fib))
paper = mix(paper, (0.95, 0.88, 0.76), text_mask(h, w, "屑", BRUSH, 49, 24, 18, 18) * seal)
pic[y:y + h, x:x + w] = paper
rel[y:y + h, x:x + w] = 0.5 + 0.12 * fib
MAT = pbr("TableBasket", (1, 1, 1), tex=image("table_basket", np.clip(pic, 0, 1)), nrm=image("table_basket_n", to_normal(rel, 1.15).astype(np.float32), data=True), rough=0.6)
INK = pbr("TableBasketInk", (0.044, 0.024, 0.014), rough=1.0)

# ---------------------------------------------------------------- the shapes
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
FOOT_BAND, RIM_BAND = 0.0105, 0.0915                # where the bindings stop and start up the wall
prof = [(FOOT, 0.0, v_of(KNOT, 0.0)), (FOOT + 0.0028, 0.0050, v_of(KNOT, 0.5)), (FOOT + 0.0006, FOOT_BAND, (v_of(KNOT, 1.0), v_of(WALL, 0.0))),
        (0.0655, 0.055, v_of(WALL, 0.56)), (MOUTH, RIM_BAND, (v_of(WALL, 1.0), v_of(RIM, 0.0))),
        (OUT, 0.0980, v_of(RIM, 0.4)), (0.0702, TOP, v_of(RIM, 0.75)), (0.0660, 0.0990, v_of(RIM, 1.0))]
lathe(bm, uvl, P, prof, SEG, start=math.pi)
u1 = IN_U[1] / W
rings = lathe(bm, uvl, P, [(0.0660, 0.0990, v_of(IN, 0.97)), (0.0550, 0.0045, v_of(IN, 0.0))], SEG, 0.0, u1, start=math.pi)
x, y, s = FLOOR
for f in ladder_fill(bm, rings[-1]):
    f.smooth = False
    for lp in f.loops:
        c = lp.vert.co
        lp[uvl].uv = ((x + s / 2 + c.x / 0.0565 * (s / 2 - 1)) / W, (y + s / 2 + c.y / 0.0565 * (s / 2 - 1)) / H)
# (the washi, laid round its front over three of its faces a hair off it; upside up, read from before it (-z))
TW, TH = 0.031, 0.055
x, y, w, h = TAG
rows = (0.0215, 0.0215 + TH)
rad = lambda yy: (0.0591 + (0.0655 - 0.0591) * (yy - 0.0105) / 0.0445 if yy < 0.055 else 0.0655 + (MOUTH - 0.0655) * (yy - 0.055) / (RIM_BAND - 0.055))  # noqa: E731
rows = (rows[0], 0.055, rows[1])
grid = []
for yy in rows:
    r = rad(yy) + 0.0011
    grid.append([bm.verts.new(P(r * math.sin(math.pi + a), yy, r * math.cos(math.pi + a))) for a in [(-TW / 2 + TW * k / 2) / 0.066 for k in range(3)]])
for i in range(2):
    for k in range(2):
        f = bm.faces.new((grid[i][k], grid[i][k + 1], grid[i + 1][k + 1], grid[i + 1][k]))
        f.smooth = True
        for lp, (a, b) in zip(f.loops, ((k, i), (k + 1, i), (k + 1, i + 1), (k, i + 1))):
            lp[uvl].uv = ((x + 0.5 + (w - 1) * a / 2) / W, (y + 0.5 + (h - 1) * (rows[b] - rows[0]) / TH) / H)


def made(name, bm_, mat):
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    print("TRIS", name, sum(len(p.vertices) - 2 for p in me.polygons))
    return o


bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
basket = made("TableBasket", bm, MAT)
# (the ink: round its outside from its foot to its mouth, turned in)
ib = bmesh.new()
iuv = ib.loops.layers.uv.new("UVMap")
G = 0.0021
ring = lathe(ib, iuv, P, [(FOOT + 0.0010 + G, 0.0002, 0), (0.0655 + G, 0.055, 0), (OUT + G, 0.0985, 0), (0.0695, TOP + G, 0)], SEG, start=math.pi)
for f in ib.faces:
    f.normal_flip()
hull = made("TableBasketInk", ib, INK)
root = bpy.data.objects.new("TableBasketRoot", None)
bpy.context.collection.objects.link(root)
parts = [basket, hull]
for o in parts:
    o.parent = root
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "tableBasket.glb"), os.path.join(PROJECT, "blender", "tablebasket.blend"), None)
print("TABLEBASKET_DONE")
if PREVIEW:
    hull.hide_render = True
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from textmask import picture  # noqa: E402
    picture(PREVIEW, P(0, 0.05, 0), [P(0.10, 0.17, -0.30), P(-0.22, 0.26, -0.08)])
