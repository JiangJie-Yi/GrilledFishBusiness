"""The beckoning cats' stand by the way in (招き猫の台): catStand.glb, node "CatStand", three steps of dark wood, each with a red felt
(緋毛氈) laid over its top and down its front, the next step standing on the felt. In metres, z up; the stand's back (against the wall) at
x 0.10, its front toward -x, its middle along the wall at y 0 (the game's frame: x out from the wall, y up, z along it; z here is the game's
y, -y the game's z).

The owner's (2026-11-27, item 736: 「招財貓台的模型有點怪」, with a wireframe of it): it was three rounded boxes in code, one unit box with
a 12 % round scaled to each step, so the rounds were stretched (5 by 4 by 10 cm on the lower step) and their light ran in bands down the
faces, the long faces two thin triangles each; the felt a flat sheet the steps' full size, its corners standing out past the rounded tops.
Now each step a plain box with its edges chamfered a little, all alike (6 mm, two steps, its normals hardened: flat faces shade flat), the
steps stacked as a stepped stand's are (each on the felt of the one under it, 2 mm into it); each felt one closed sheet, 12 mm thick, over
its step's whole top and rounded over its front edge, hanging 7.5 cm down the front, 4 mm past each end, its faces against the step 2 mm
inside it (no two faces in one plane), its edges eased. The steps' sizes, heights and places as they were (the cats, the koban and the
waving cat stand where they stood: genkan.tsx's DOOR_CATS, CAT_TOP, FELT_TOP).

Item 1330 (the owner's, 2026-12-08: 「紅布要有布料的皺褶質感、木箱也得有淡淡的木紋，且最下面有櫃門可開」):
- each felt hangs in soft folds: its drape stands out from the step and back along its length (the hem out by up to FOLD_OUT, a ring of the
  sheet at each fold's crest, trough and between), the folds' light and shade in its picture where they are, the felt's nap a fine
  mottle all over, and on its top, laid flat, the creases where it was smoothed down, its lie a little uneven;
- the wood a faint grain, one picture over all of it (repeated every GRAIN metres, its lines along each face's length), each step's shade
  on its points (one material for the whole stand's wood, one draw);
- the bottom step a low cupboard (地袋): its front open between a rail under the felt's hem and one along the floor, two sliding doors
  across it in their own tracks (引き違い), each a dark frame round a paler board, a round pull let into it at its outer edge (their relief
  in a normal map); inside, its walls a paler plain wood, a paulownia box (桐箱) tied with a purple cord behind the left door, a spare
  felt folded behind the right.
The pictures are worked out in linear light and kept as sRGB (srgb()), as common.image keeps what it's given and the game reads them; the
felt carries white on its points as the wood its shades, every piece of the stand with the same make-up (the game's batch puts their
outlines together, one material for them all: one piece without, and they were all left out).

Item 1397 (the owner's, 2026-12-09: 「底下塞滿金幣」, the cupboard's right half ringed): the cupboard stuffed full of koban (小判) from side to
side: a few layers flat along the front, their edges toward the doors, then up at some fifty degrees to near its ceiling, level from there
back; the paulownia box and the spare felt stay where they are, half buried, the box's cord and the felt's front edge showing. Each coin laid
by itself on what's under it (koban_heap: the lowest it can come to rest there, flat against it, through no other), the ones never seen
from in front left out (some 200 stay), under them a plain dark slope (no coins inside the heap). The game draws them as one: "CatKoban",
one coin (34 triangles, its picture the big koban's (blender/koban.py's unwrapping, its front)), and "CatKobanSpots", not drawn: a triangle for
each, its corners the coin's middle, 2 cm from there along its width, 3 cm along its length; its colour how much light comes to it there.

Item 1471 (the owner's, 2026-12-11: 「裡面僅需要金幣+寶箱，其他模型不用。 金幣你幫我另外畫，看能不能僅做一枚其他用 generation 的方法產出。」,
with a shot of the left door open on the koban): in the cupboard the koban and a treasure chest, nothing else. The paulownia box and the spare
felt are gone; behind the left door a senryo-bako (千両箱, the chest of the koban's own country): dark wood bound in black iron, two straps down
its front and its back and over its lid, its corners capped, a brass lock plate on its front, its lid open back toward the wall, heaped over its
rim with koban; those round it lower before it, so its front shows, and up to under its rim at its sides. The coin drawn by itself
(coin_picture: its own picture and relief, a koban's hammered lines (茣蓙目) straight across it inside its raised rim, a paulownia in a fan's frame
stamped at either end and the stamped marks between; the big koban's picture no longer), one coin, every one in there laid from it by
koban_heap, the game drawing them all at once from that one.

Nodes under "CatStand": everything that doesn't move; and "CatStandDoorA" (the front track, the right as you face it) and "CatStandDoorB"
(the back track, the left), each slid across before or behind the other to open its half (the game's genkan.tsx's CatStandDoors).

Run:
    blender -b --factory-startup --python blender/catstand.py -- <project path> [preview.png]
"""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)

# (the steps: x from its front to its back, its half length along the wall, its foot and its top; their woods a shade apart, as they were)
BACK = 0.10
STEPS = [
    (-0.34, 0.42, 0.0, 0.32, "#5a3a24"),
    (-0.14, 0.35, None, 0.60, "#4a2e1c"),
    (-0.10, 0.13, None, 0.74, "#3e2616"),
]
FELT_T, FELT_DROP, FELT_OVER = 0.012, 0.075, 0.004
# (the felt's round over the front edge, outside and in, and the steps' chamfer)
R_OUT, R_IN, CHAMFER = 0.016, 0.004, 0.006
# (item 1330: metres one repeat of the grain's picture covers; the felt's picture's span along a felt and up it from its hem)
GRAIN = 0.2
U_LEN, V_LEN = 1.05, 0.56
# (the folds: how far out the hem stands at a crest; the folds' length (a little longer and shorter along it); each felt's start in them)
FOLD_OUT, FOLD_LEN = 0.009, 0.15
FELT_FROM = (0.0, 0.07, 0.19)
# (the cupboard: its opening's half length and its floor and top (under the felt's hem, 0.245); the inside's back; the doors' tracks (the
# front one, A's, 3 mm in from the step's face; B's behind it), their length (overlapping 2 cm in the middle), thickness and height)
OPEN_Y, OPEN_Z, POCKET_BACK = 0.40, (0.045, 0.228), 0.08
TRACK_X = {"A": (-0.337, -0.326), "B": (-0.324, -0.313)}
DOOR_W = 0.41
DOOR_Z = (OPEN_Z[0] + 0.001, OPEN_Z[1] - 0.001)
FELT_RED, INSIDE_WOOD = "#b3241b", "#6f5236"
# (item 1471: the treasure chest (千両箱) behind the left door: its body's x from its front to its back, y along the wall; its height and its
# walls' thickness; its lid's thickness, how far it's over the body all round and how far it's open (degrees from shut); the iron straps' half
# width and where along it they are; how far the iron stands out from the wood; their colours, its wood's inside (plainer, lighter) too.
# Its front as far out as the doors' tracks let it, under the felt's edge as little as can be; as long as the half of the opening a door
# leaves; its lid near upright, the inside of it behind the coins heaped in it, its top under the cupboard's ceiling)
CHEST_X, CHEST_Y, CHEST_H, CHEST_WALL = (-0.29, -0.19), (0.07, 0.33), 0.068, 0.008
LID_T, LID_OVER, LID_OPEN = 0.013, 0.003, 98.0
STRAP_HALF, STRAPS, IRON_OUT = 0.007, (0.115, 0.285), 0.0025
CHEST_WOOD, CHEST_INSIDE, IRON, BRASS, KEYHOLE = "#6a3a20", "#8a5c38", "#2b2826", "#b48a3c", "#1a1410"


def colour(hexstr):
    h = hexstr.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def lin(hexstr):
    """a colour as the game draws it: linear"""
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in colour(hexstr))


def srgb(a):
    """a picture worked out in linear light as it's kept (and the game reads it): sRGB. (common.image keeps the numbers as they're given, as
    sRGB: the linear ones kept as they were drew the felt a dark #73 red, not its #b3, and the grain's lines near three times as dark)"""
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(a, 1 / 2.4) - 0.055).astype(np.float32)


def blur(a, r):
    """a box blur r pixels round, down the rows then along them, wrapping (so a repeating picture still repeats)"""
    k = 2 * r + 1
    c = np.cumsum(np.pad(a, ((r + 1, r), (0, 0)), mode="wrap"), 0)
    a = (c[k:] - c[:-k]) / k
    c = np.cumsum(np.pad(a, ((0, 0), (r + 1, r)), mode="wrap"), 1)
    return (c[:, k:] - c[:, :-k]) / k


def unit(a):
    return a / (np.abs(a).max() + 1e-6)


def soft(d):
    """a shape's cover of a pixel from its signed distance (pixels, inside negative): a pixel's width of edge"""
    return np.clip(0.5 - d, 0, 1)


def normal_map(hf, strength=6.0):
    gy, gx = np.gradient(hf)
    nx, ny, nz = -gx * strength, -gy * strength, np.ones_like(hf)
    L = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / L * 0.5 + 0.5, ny / L * 0.5 + 0.5, nz / L * 0.5 + 0.5], -1).astype(np.float32)


# =====================================================================
# The pictures (rows go up from v 0)
# =====================================================================
def grain_picture(n=512, seed=4):
    """the wood's grain, near white (each step's shade on its points), repeating every GRAIN both ways: its rings' lines along u (each face's
    length), wavering a little, the late wood a narrow darker line; a streak or two along it, a fine noise. Faint: its lines a fifth darker (in light) at most"""
    r = np.random.default_rng(seed)
    a = (np.arange(n) + 0.5)[None, :] / n
    b = (np.arange(n) + 0.5)[:, None] / n
    # (every sine whole over the repeat, so it meets itself at the edges)
    ph = b * 9 + 0.1 * np.sin(2 * np.pi * (a * 2 + b)) + 0.035 * np.sin(2 * np.pi * (a * 5 - b * 3))
    late = (0.5 + 0.5 * np.sin(2 * np.pi * ph)) ** 4
    fine = unit(blur(r.normal(0, 1, (n, n)), 1))
    streak = unit(blur(np.repeat(r.normal(0, 1, (n, 1)), n, 1), 3))
    k = 0.97 - 0.2 * late + 0.015 * fine + 0.05 * streak
    return np.repeat(srgb(k)[..., None], 3, 2)


def fold_phase(s):
    """the folds' phase s metres along a felt (from FELT_FROM's start): FOLD_LEN a fold, a little longer and shorter along it"""
    return 2 * np.pi * s / FOLD_LEN + 0.35 * np.sin(2 * np.pi * s / 0.53)


def fold_out(s):
    """how far out from its step a felt's hem stands, s metres along it: 0 at a fold's trough, FOLD_OUT and less at its crest (each fold a
    little deeper or shallower than the next)"""
    depth = 0.75 + 0.25 * np.sin(2 * np.pi * s / 0.41 + 1.3)
    return FOLD_OUT * depth * (0.5 + 0.5 * np.sin(fold_phase(s)))


# (how far up from its hem a felt's drape goes, to the round over the step's edge)
DRAPE_V = FELT_DROP - R_OUT


def felt_picture(w=1024, h=512, seed=11):
    """the red felt, U_LEN along it by V_LEN up it from its hem: its nap a fine mottle; down its drape the folds' light (a crest lighter, a
    trough darker, the folds' sides a shade apart), more of it toward the hem; on its top the creases where it was laid and smoothed, and
    its lie a little uneven, broad soft patches a shade apart"""
    r = np.random.default_rng(seed)
    s = (np.arange(w) + 0.5)[None, :] / w * U_LEN
    v = (np.arange(h) + 0.5)[:, None] / h * V_LEN
    nap = 0.1 * unit(blur(r.normal(0, 1, (h, w)), 1)) + 0.1 * unit(blur(r.normal(0, 1, (h, w)), 14)) + 0.12 * unit(blur(r.normal(0, 1, (h, w)), 45))
    crest = 2 * fold_out(s) / FOLD_OUT - 1
    side = np.cos(fold_phase(s))
    down = np.clip((DRAPE_V + 0.012 - v) / (DRAPE_V + 0.012), 0, 1) ** 0.7
    k = 1 + nap + (0.32 * crest + 0.14 * side) * down
    # (the creases on its top: long soft lines, a shade darker, the light along one side of each)
    px_m = w / U_LEN
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    for _ in range(24):
        x0, y0 = r.uniform(0, w), r.uniform((DRAPE_V + 0.04) / V_LEN * h, h)
        ang, half = r.uniform(-0.6, 0.6) + (math.pi / 2 if r.random() < 0.3 else 0), r.uniform(0.05, 0.16) * px_m
        dx, dy = math.cos(ang), math.sin(ang)
        along, across = (xx - x0) * dx + (yy - y0) * dy, -(xx - x0) * dy + (yy - y0) * dx
        fade = np.clip(1 - np.abs(along) / half, 0, 1) ** 0.6
        k += fade * (-0.18 * np.exp(-(across / 3.0) ** 2) + 0.1 * np.exp(-((across - 4.5) / 3.0) ** 2))
    return srgb(np.clip(k, 0, 1.3)[..., None] * np.array(lin(FELT_RED), np.float32)[None, None, :])


def door_picture(w=512, h=256, seed=21):
    """a door's face, its DOOR_W by its height: a dark frame (its stiles' grain up them, its rails' along) round a paler board (its grain along
    it), a shadow line where the board meets the frame, a round pull (引手) let into the board by its outer edge (the right: the left door's
    picture mirrored); and its relief (the frame proud, the board back, the pull's dish down) for a normal map"""
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xc, yc = xx + 0.5, yy + 0.5
    mx, my = w / DOOR_W, h / (DOOR_Z[1] - DOOR_Z[0])
    st, rl = 0.016 * mx, 0.016 * my

    def wood(tone, lines, along_u):
        a = xc / w if along_u else yc / h
        b = yc / h if along_u else xc / w
        g = (0.5 + 0.5 * np.sin(2 * np.pi * (b * lines + 0.25 * np.sin(2 * np.pi * (a * 1.5 + b * 0.7))))) ** 3
        k = 0.95 - 0.12 * g + 0.02 * unit(blur(r.normal(0, 1, (h, w)), 1))
        return k[..., None] * np.array(lin(tone), np.float32)[None, None, :]
    frame = (xc < st) | (xc > w - st) | (yc < rl) | (yc > h - rl)
    stile = (xc < st) | (xc > w - st)
    img = wood("#6e4a2e", 9, True)
    img[stile] = wood("#4e3220", 3, False)[stile]
    img[frame & ~stile] = wood("#4e3220", 3, True)[frame & ~stile]
    height = np.where(frame, 1.0, 0.72).astype(np.float32)
    # (the shadow where the board goes in under the frame's inner edge)
    inner = np.minimum.reduce([xc - st, (w - st) - xc, yc - rl, (h - rl) - yc])
    line = np.where(~frame, np.exp(-np.clip(inner, 0, None) / 2.0), 0)
    img *= (1 - 0.35 * line)[..., None]
    # (the pull: a bronze rim, its dish dark, the light along its rim's upper side)
    cx, cy = w - st - 0.034 * mx, h / 2
    pd = np.hypot((xc - cx) / mx, (yc - cy) / my)
    rim, dish = soft((pd - 0.0125) * mx), soft((pd - 0.0085) * mx)
    bronze = np.array(lin("#8a6a34"), np.float32)[None, None, :] * (1 + 0.5 * np.cos(np.arctan2(yc - cy, xc - cx) - math.pi * 0.6))[..., None]
    img = img * (1 - rim[..., None]) + bronze * rim[..., None]
    img = img * (1 - dish[..., None]) + np.array(lin("#1e140c"), np.float32)[None, None, :] * dish[..., None]
    height = height * (1 - rim) + 0.82 * rim
    height = height * (1 - dish) + 0.35 * dish
    return srgb(img), height


M = {
    "wood": pbr("CatStandWood", (1, 1, 1), tex=image("catstand_grain", grain_picture()), rough=0.6),
    "felt": pbr("CatStandFelt", (1, 1, 1), tex=image("catstand_felt", felt_picture()), rough=0.95),
}
_door_rgb, _door_h = door_picture()
M["door"] = pbr("CatStandDoor", (1, 1, 1), tex=image("catstand_door", _door_rgb), nrm=image("catstand_door_nrm", normal_map(_door_h, 4.0), data=True),
                nrm_strength=0.8, rough=0.6)


# =====================================================================
# Helpers: each face's picture by which way it faces, the points' shade
# =====================================================================
def planar_uv(o, su=GRAIN, sv=GRAIN, ou=0.0, ov=0.0):
    """each face's picture laid on it by which way it faces (as chunky_box's: u along the side, v up it; the top along x and y), su and sv
    metres a repeat, shifted by (ou, ov)"""
    me = o.data
    uvl = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap")
    for pg in me.polygons:
        n = pg.normal
        for li in pg.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            if abs(n.z) > 0.7:
                u, v = c.x, c.y
            elif abs(n.y) >= abs(n.x):
                u, v = (c.x if n.y < 0 else -c.x), c.z
            else:
                u, v = (-c.y if n.x < 0 else c.y), c.z
            uvl.data[li].uv = (u / su + ou, v / sv + ov)


def shade(o, hexstr, inside=None, inside_hex=None):
    """its points' colour (its step's shade over the grain), the faces `inside` picks in another; the game's COLOR_0 (export_dish)"""
    me = o.data
    a = me.color_attributes.get("Col") or me.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")
    c, ci = (*lin(hexstr), 1.0), (*lin(inside_hex or hexstr), 1.0)
    for pg in me.polygons:
        cc = ci if inside is not None and inside(pg) else c
        for li in pg.loop_indices:
            a.data[li].color = cc


def plain_box(name, x0, x1, y0, y1, z0, z1, mat, hexstr=None, uv=None):
    """a plain box (six quads), its picture laid by planar_uv (`uv`: its arguments), its points `hexstr`"""
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
    for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for pg in me.polygons:
        pg.use_smooth = False
    planar_uv(o, *(uv or ()))
    if hexstr:
        shade(o, hexstr)
    return o


# =====================================================================
# The felts
# =====================================================================
def felt(name, x_front, half, top, mat, s0):
    """one felt: its section (x, z) as pairs (outside, inside) from its back edge over the front's round to its hem, swept along y in rings
    at each fold's crest, trough and halfway between (the hem out by fold_out there, the inside with it); its picture U_LEN along it from
    s0 (its place in the folds) by V_LEN up it from its hem"""
    xb = BACK + FELT_OVER
    zt, zi = top + FELT_T, top - 0.002
    xf, xi = x_front - FELT_T, x_front + 0.002
    zb = top - FELT_DROP
    co, ci = (xf + R_OUT, zt - R_OUT), (xi + R_IN, zi - R_IN)
    pairs = [((xb, zt), (xb, zi))]
    # (the round over the step's edge in three points: its rings' faces are many now, along the folds)
    for k in range(3):
        a = math.pi / 2 + (math.pi / 2) * k / 2
        pairs.append(((co[0] + R_OUT * math.cos(a), co[1] + R_OUT * math.sin(a)), (ci[0] + R_IN * math.cos(a), ci[1] + R_IN * math.sin(a))))
    pairs.append(((xf, zb), (xi, zb)))
    n = len(pairs)
    # (each point's way up from the hem along the outside: its picture's v)
    vs = [0.0] * n
    for k in range(n - 2, -1, -1):
        vs[k] = vs[k + 1] + math.hypot(pairs[k][0][0] - pairs[k + 1][0][0], pairs[k][0][1] - pairs[k + 1][0][1])
    y0, y1 = -(half + FELT_OVER), half + FELT_OVER
    # (the rings: its ends, and wherever the folds' phase is a quarter turn on (crest, between, trough, between), none within 1 cm of an end)
    L = y1 - y0
    ss = np.linspace(0, L, 4000)
    ph = fold_phase(ss + s0)
    ys = [y0]
    q = math.ceil(ph[0] / (math.pi / 2))
    for i in range(1, len(ss)):
        while ph[i] >= q * math.pi / 2:
            if 0.01 < ss[i] < L - 0.01:
                ys.append(y0 + ss[i])
            q += 1
    ys.append(y1)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rings = []
    for y in ys:
        out = float(fold_out(y - y0 + s0))
        # (the drape out from the step by the fold at its hem, the round's last point where it leaves the step not moved; the hem a hair
        # higher at a crest)
        ring = []
        for k, (o_, i_) in enumerate(pairs):
            dx, dz = (-out, 0.25 * out) if k == n - 1 else (0.0, 0.0)
            ring.append((bm.verts.new((o_[0] + dx, y, o_[1] + dz)), bm.verts.new((i_[0] + dx, y, i_[1] + dz))))
        rings.append((y, ring))

    def face(vs_, uvs):
        f = bm.faces.new(vs_)
        for lp, uv in zip(f.loops, uvs):
            lp[uvl].uv = uv
        return f
    U = lambda y: (y - y0 + s0) / U_LEN
    for (ya, a), (yb, b) in zip(rings, rings[1:]):
        for k in range(n - 1):
            # (outside, inside: a quad each, between this ring and the next)
            face((a[k][0], a[k + 1][0], b[k + 1][0], b[k][0]), ((U(ya), vs[k] / V_LEN), (U(ya), vs[k + 1] / V_LEN), (U(yb), vs[k + 1] / V_LEN), (U(yb), vs[k] / V_LEN)))
            face((a[k][1], b[k][1], b[k + 1][1], a[k + 1][1]), ((U(ya), vs[k] / V_LEN), (U(yb), vs[k] / V_LEN), (U(yb), vs[k + 1] / V_LEN), (U(ya), vs[k + 1] / V_LEN)))
        # (its back edge and its hem)
        face((a[0][0], b[0][0], b[0][1], a[0][1]), ((U(ya), vs[0] / V_LEN), (U(yb), vs[0] / V_LEN), (U(yb), vs[0] / V_LEN - 0.01), (U(ya), vs[0] / V_LEN - 0.01)))
        face((a[n - 1][0], a[n - 1][1], b[n - 1][1], b[n - 1][0]), ((U(ya), 0.0), (U(ya), 0.01), (U(yb), 0.01), (U(yb), 0.0)))
    # (its two ends)
    for (y, ring), flip in ((rings[0], False), (rings[-1], True)):
        for k in range(n - 1):
            q4 = (ring[k][0], ring[k][1], ring[k + 1][1], ring[k + 1][0])
            uvs = ((U(y), vs[k] / V_LEN), (U(y) + 0.01, vs[k] / V_LEN), (U(y) + 0.01, vs[k + 1] / V_LEN), (U(y), vs[k + 1] / V_LEN))
            face(tuple(reversed(q4)) if flip else q4, tuple(reversed(uvs)) if flip else uvs)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    # (smooth over the folds and round its edge, its edges (the hem, its back, its ends) kept sharp: no strip of bevel along each, its rings
    # are many now (item 1330))
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50), keep_sharp_edges=True)
    return o


# =====================================================================
# The cupboard in the bottom step
# =====================================================================
def open_front(o):
    """the bottom step's flat front opened into a cupboard: a hole OPEN_Y either side of its middle from OPEN_Z[0] up to OPEN_Z[1] (a frame
    of the step's own face round it), the hollow behind it back to POCKET_BACK (its walls, floor, top and back facing in)"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    front = max((f for f in bm.faces if f.normal.x < -0.99), key=lambda f: f.calc_area())
    bmesh.ops.inset_individual(bm, faces=[front], thickness=0.01, depth=0.0)
    mid_z = (OPEN_Z[0] + OPEN_Z[1]) / 2
    for v in front.verts:
        v.co.y = OPEN_Y if v.co.y > 0 else -OPEN_Y
        v.co.z = OPEN_Z[1] if v.co.z > mid_z else OPEN_Z[0]
    ext = bmesh.ops.extrude_face_region(bm, geom=[front])
    for g in ext["geom"]:
        if isinstance(g, bmesh.types.BMVert):
            g.co.x = POCKET_BACK
    if front.is_valid:
        bmesh.ops.delete(bm, geom=[front], context="FACES_ONLY")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    for pg in o.data.polygons:
        pg.use_smooth = False
    planar_uv(o)


def in_pocket(pg):
    """a face of the cupboard's inside: behind its front, within its opening"""
    c = pg.center
    return c.x > STEPS[0][0] + 0.001 and abs(c.y) < OPEN_Y + 0.0005 and OPEN_Z[0] - 0.0005 < c.z < OPEN_Z[1] + 0.0005


def door(name, track, y0, y1, mirror):
    """a sliding door: a plain board in its track, its face (-x) the whole of its picture read from the front (u along the way you face it,
    its pull by its outer edge: mirrored for the left one), its edges a strip of its frame"""
    x0, x1 = TRACK_X[track]
    z0, z1 = DOOR_Z
    o = plain_box(name, x0, x1, y0, y1, z0, z1, M["door"])
    me = o.data
    uvl = me.uv_layers[0]
    for pg in me.polygons:
        for li in pg.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            if pg.normal.x < -0.99:
                # (seen from the front, its right is -y)
                u = (c.y - y0) / (y1 - y0) if mirror else (y1 - c.y) / (y1 - y0)
                uvl.data[li].uv = (u, (c.z - z0) / (z1 - z0))
            else:
                uvl.data[li].uv = (0.004 + 0.02 * ((c.y - y0) / (y1 - y0) + (c.x - x0) / (x1 - x0)) / 2, (c.z - z0) / (z1 - z0))
    return o


# =====================================================================
# The stand
# =====================================================================
root = bpy.data.objects.new("CatStand", None)
bpy.context.collection.objects.link(root)
parts = []
foot = 0.0
for i, (x_front, half, z0, top, wood) in enumerate(STEPS):
    z_from = 0.0 if z0 is not None else foot
    step = chunky_box(f"CatStep{i + 1}", x_front, BACK, -half, half, z_from, top, CHAMFER, 2, M["wood"], M["wood"], bottom=False, uv_scale=GRAIN)
    if i == 0:
        open_front(step)
        shade(step, wood, in_pocket, INSIDE_WOOD)
    else:
        shade(step, wood)
    f = felt(f"CatFelt{i + 1}", x_front, half, top, M["felt"], FELT_FROM[i])
    # (white on its points, as the wood carries its shades: every piece of the stand with the same make-up, so the game's batch can put
    # their outlines (one material for all of them) together; one without, and the outlines were all left out)
    shade(f, "#ffffff")
    for o in (step, f):
        o.parent = root
        parts.append(o)
    # (the next step stands on this one's felt, 2 mm into it)
    foot = top + FELT_T - 0.002

# (item 1471, the owner's: in the cupboard only the koban and a chest (the paulownia box and the spare felt that were in it gone): behind the
# left door (+y) a senryo-bako, its lid open back toward the wall; its iron a hair out from its wood everywhere (no two faces in one plane), all of
# it the stand's wood with its shades on its points (one draw with the rest))
fl = OPEN_Z[0] + 0.0005
RIM = fl + CHEST_H


def open_box(name, x0, x1, y0, y1, z0, z1, w, mat, hexstr, inside_hex):
    """a box with no lid, its walls and its floor `w` thick: five quads outside, five in (`inside_hex`), four along its rim (one closed shell)"""
    bm = bmesh.new()
    out = [bm.verts.new(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
    a0, a1, b0, b1, c0 = x0 + w, x1 - w, y0 + w, y1 - w, z0 + w
    inn = [bm.verts.new(p) for p in ((a0, b0, c0), (a1, b0, c0), (a1, b1, c0), (a0, b1, c0), (a0, b0, z1), (a1, b0, z1), (a1, b1, z1), (a0, b1, z1))]
    for f in ((0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        bm.faces.new([out[i] for i in f])
    for f in ((0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        bm.faces.new([inn[i] for i in f])
    for k in range(4):
        q = (k + 1) % 4
        bm.faces.new((out[4 + k], out[4 + q], inn[4 + q], inn[4 + k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for pg in me.polygons:
        pg.use_smooth = False
    planar_uv(o)
    shade(o, hexstr, lambda pg: 5 <= pg.index < 10, inside_hex)
    return o


cx0, cx1 = CHEST_X
cy0, cy1 = CHEST_Y
cym = (cy0 + cy1) / 2
chest = [open_box("CatChest", cx0, cx1, cy0, cy1, fl, RIM, CHEST_WALL, M["wood"], CHEST_WOOD, CHEST_INSIDE)]
# (two straps down its front (its back's against the heap, under its lid: never seen); its four corners capped, each into its walls short of its
# inside; the lock's plate on its front between the straps, its keyhole in it)
for k, s in enumerate(STRAPS):
    chest.append(plain_box(f"CatChestStrap{k}", cx0 - IRON_OUT, cx0 + 0.001, s - STRAP_HALF, s + STRAP_HALF, fl + 0.0005, RIM + 0.0005, M["wood"], IRON))
for k, (x, y) in enumerate(((cx0, cy0), (cx0, cy1), (cx1, cy0), (cx1, cy1))):
    xs = (x - IRON_OUT, x + CHEST_WALL - 0.001) if x == cx0 else (x - CHEST_WALL + 0.001, x + IRON_OUT)
    ys = (y - IRON_OUT, y + CHEST_WALL - 0.001) if y == cy0 else (y - CHEST_WALL + 0.001, y + IRON_OUT)
    chest.append(plain_box(f"CatChestCorner{k}", *xs, *ys, fl + 0.0005, RIM + 0.0005, M["wood"], IRON))
chest.append(plain_box("CatChestLock", cx0 - IRON_OUT - 0.0012, cx0 + 0.001, cym - 0.013, cym + 0.013, RIM - 0.031, RIM - 0.008, M["wood"], BRASS))
chest.append(plain_box("CatChestKeyhole", cx0 - IRON_OUT - 0.0019, cx0 - IRON_OUT - 0.0008, cym - 0.0025, cym + 0.0025, RIM - 0.025, RIM - 0.014, M["wood"], KEYHOLE))
# (its lid, shut over the body, then turned open about its back edge's foot; its straps over its top and down its front edge with it)
lx0, lx1, ly0, ly1 = cx0 - LID_OVER, cx1 + LID_OVER, cy0 - LID_OVER, cy1 + LID_OVER
LID_TURN = Matrix.Translation((lx1, 0, RIM)) @ Matrix.Rotation(math.radians(LID_OPEN), 4, "Y") @ Matrix.Translation((-lx1, 0, -RIM))
lid = [plain_box("CatChestLid", lx0, lx1, ly0, ly1, RIM, RIM + LID_T, M["wood"])]
shade(lid[0], CHEST_WOOD, lambda pg: pg.normal.z < -0.5, CHEST_INSIDE)
for k, s in enumerate(STRAPS):
    lid.append(plain_box(f"CatChestLidStrap{k}", lx0 - IRON_OUT + 0.0003, lx1 + 0.0005, s - STRAP_HALF, s + STRAP_HALF, RIM + LID_T - 0.002, RIM + LID_T + IRON_OUT,
                         M["wood"], IRON))
    lid.append(plain_box(f"CatChestLidEdge{k}", lx0 - IRON_OUT, lx0 + 0.002, s - STRAP_HALF, s + STRAP_HALF, RIM + 0.0005, RIM + LID_T + IRON_OUT - 0.0003,
                         M["wood"], IRON))
for o in lid:
    o.data.transform(LID_TURN)
    o.data.update()
chest += lid
for o in chest:
    o.parent = root
    parts.append(o)
print("CHEST_FACES", sum(len(o.data.polygons) for o in chest))

# (the doors: A in the front track, the right as you face it (-y); B in the back one, the left; each a little over half, 2 cm over each other)
doorA = door("CatStandDoorA", "A", -OPEN_Y + 0.001, -OPEN_Y + 0.001 + DOOR_W, False)
doorB = door("CatStandDoorB", "B", OPEN_Y - 0.001 - DOOR_W, OPEN_Y - 0.001, True)
for o in (doorA, doorB):
    o.parent = root
    parts.append(o)


# =====================================================================
# The koban heaped in the cupboard (item 1397)
# =====================================================================
# (a coin: across, long, thick; the points round its ellipse)
COIN_W, COIN_L, COIN_T, COIN_N = 0.041, 0.0765, 0.0044, 12
# (where they can lie: from 9 mm behind the doors to the cupboard's back, a hair in from its sides and its ceiling)
HEAP_FRONT, HEAP_BACK, HEAP_HALF, HEAP_FLOOR, HEAP_TOP = -0.304, 0.079, 0.399, OPEN_Z[0] + 0.0005, 0.2235
# (item 1471: the chest's inside, x from, to, y from, to; its middle)
CHEST_IN = (cx0 + CHEST_WALL, cx1 - CHEST_WALL, cy0 + CHEST_WALL, cy1 - CHEST_WALL)
CHEST_MID = ((cx0 + cx1) / 2, cym)
# (how much coin there is over the slope inside the heap; that slope's points along x and y; the height field's cell)
HEAP_DEEP, BED_NX, BED_NY, CELL = 0.026, 5, 12, 0.001


def heap_top(x, y):
    """how high the heap's to come: some layers straight up behind the doors, then up, level at the back near the ceiling; uneven along it.
    (Item 1471) by the chest low at its sides, so its walls show, rising away from it; behind it a little over its rim, under its lid, rising
    further back; in it heaped over its rim, highest in its middle (its front's out by the doors: none before it)"""
    lump = 0.010 * np.sin(y * 15.0 + 0.9) + 0.006 * np.sin(y * 33.0 + x * 21.0 + 2.0)
    up = 0.026 + (x - HEAP_FRONT) * 1.2 + lump * np.clip((x - HEAP_FRONT) / 0.06, 0.35, 1)
    h = HEAP_FLOOR + np.minimum(0.164 + 0.3 * lump, np.maximum(0.0115, up))
    behind = x - CHEST_X[1]
    aside = np.maximum(CHEST_Y[0] - y, y - CHEST_Y[1])
    near = (aside < 0.1) & (behind < 0.1)
    h = np.where(near & (aside > 0), np.minimum(h, RIM - 0.035 + np.maximum(0, aside - 0.008) * 0.7 + 0.2 * lump), h)
    h = np.where(near & (aside <= 0) & (behind > 0), np.minimum(h, RIM + 0.004 + np.maximum(0, behind - 0.01) * 0.8), h)
    r2 = ((x - CHEST_MID[0]) / ((CHEST_X[1] - CHEST_X[0]) / 2)) ** 2 + ((y - CHEST_MID[1]) / ((CHEST_Y[1] - CHEST_Y[0]) / 2)) ** 2
    inside = (x > CHEST_IN[0]) & (x < CHEST_IN[1]) & (y > CHEST_IN[2]) & (y < CHEST_IN[3])
    return np.where(inside, RIM + 0.010 + 0.015 * np.clip(1 - r2, 0, 1) + 0.2 * lump, h)


BED_X = np.linspace(HEAP_FRONT + 0.056, HEAP_BACK + 0.0005, BED_NX + 1)
BED_Y = np.linspace(-HEAP_HALF - 0.0005, HEAP_HALF + 0.0005, BED_NY + 1)
_bx, _by = np.meshgrid(BED_X, BED_Y, indexing="ij")
BED_Z = np.maximum(HEAP_FLOOR - 0.002, np.minimum(heap_top(_bx, _by) - HEAP_DEEP, HEAP_FLOOR + (_bx - BED_X[0]) * 1.15))
BED_Z[0, :] = HEAP_FLOOR - 0.002
# (item 1471: under the chest and a cell round it the slope's down under the floor: drawn straight between its points, it'd go through the chest)
_cx, _cy = BED_X[1] - BED_X[0], BED_Y[1] - BED_Y[0]
BED_Z[(_bx > CHEST_X[0] - _cx) & (_bx < CHEST_X[1] + _cx) & (_by > CHEST_Y[0] - _cy) & (_by < CHEST_Y[1] + _cy)] = HEAP_FLOOR - 0.002


def bed_at(x, y):
    """the slope inside the heap, as it's drawn (straight between its points)"""
    i = np.clip((x - BED_X[0]) / (BED_X[1] - BED_X[0]), 0, BED_NX - 1e-6)
    j = np.clip((y - BED_Y[0]) / (BED_Y[1] - BED_Y[0]), 0, BED_NY - 1e-6)
    i0, j0 = i.astype(int), j.astype(int)
    u, v = i - i0, j - j0
    z = (BED_Z[i0, j0] * (1 - u) + BED_Z[i0 + 1, j0] * u) * (1 - v) + (BED_Z[i0, j0 + 1] * (1 - u) + BED_Z[i0 + 1, j0 + 1] * u) * v
    return np.where(x < BED_X[0], HEAP_FLOOR, np.maximum(HEAP_FLOOR, z))


COIN_EDGE = [(COIN_W / 2 * math.sin(2 * math.pi * (k + 0.5) / COIN_N), COIN_L / 2 * math.cos(2 * math.pi * (k + 0.5) / COIN_N)) for k in range(COIN_N)]
COIN_FACES = [list(range(COIN_N)), list(range(2 * COIN_N - 1, COIN_N - 1, -1))] + [
    [k, COIN_N + k, COIN_N + (k + 1) % COIN_N, (k + 1) % COIN_N] for k in range(COIN_N)]


def coin_points(c, ex, ey, n):
    """a coin's corners: its upper edge's, then its lower's"""
    return [c + ex * u + ey * v + n * w for w in (COIN_T / 2, -COIN_T / 2) for u, v in COIN_EDGE]


def koban_heap(seed=1397):
    """the coins as they lie: each one's middle, its width's way, its length's, its face's, and how much light comes to it (0..1)"""
    rnd = random.Random(seed)
    X, Y = np.meshgrid(np.arange(HEAP_FRONT + CELL / 2, HEAP_BACK, CELL), np.arange(-HEAP_HALF + CELL / 2, HEAP_HALF, CELL), indexing="ij")
    want = heap_top(X, Y)
    # (how high what's there stands now, place by place)
    H = bed_at(X, Y)
    # (item 1471: the chest: its walls and its iron as high as its rim, its inside down to its floor; it and its open lid in the way of every coin)
    m = (X > CHEST_X[0] - IRON_OUT - 0.0015) & (X < CHEST_X[1] + IRON_OUT) & (Y > CHEST_Y[0] - IRON_OUT) & (Y < CHEST_Y[1] + IRON_OUT)
    H[m] = np.maximum(H[m], RIM + 0.0005)
    m = (X > CHEST_IN[0]) & (X < CHEST_IN[1]) & (Y > CHEST_IN[2]) & (Y < CHEST_IN[3])
    H[m] = fl + CHEST_WALL
    laid, stood = [], []
    for o in chest:
        pts = [v.co.copy() for v in o.data.vertices]
        b = [f(q[k] for q in pts) for k in range(3) for f in (min, max)]
        stood.append((b, BVHTree.FromPolygons(pts, [list(p.vertices) for p in o.data.polygons])))

    def rests(cx, cy, a):
        """one let down at (cx, cy), its length turned `a`: the slopes it comes to rest at, the lowest its middle can come"""
        rr = COIN_L / 2 + 0.002
        i0, i1 = max(0, int((cx - rr - HEAP_FRONT) / CELL)), int((cx + rr - HEAP_FRONT) / CELL) + 1
        j0, j1 = max(0, int((cy - rr + HEAP_HALF) / CELL)), int((cy + rr + HEAP_HALF) / CELL) + 1
        x, y, h = X[i0:i1, j0:j1] - cx, Y[i0:i1, j0:j1] - cy, H[i0:i1, j0:j1]
        c, s = math.cos(a), math.sin(a)

        def under(gx, gy):
            # (what's under it, tipped so: shorter up its slope by that slope's cosine)
            g = math.hypot(gx, gy)
            px, py = x, y
            if g > 1e-5:
                al = (x * gx + y * gy) / g * (math.sqrt(1 + g * g) - 1) / g
                px, py = x + gx * al, y + gy * al
            return ((px * c + py * s) / (COIN_W / 2)) ** 2 + ((-px * s + py * c) / (COIN_L / 2)) ** 2 <= 1.0
        z = gx = gy = 0.0
        step = 0.6
        for _ in range(6):
            tries = []
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    tx, ty = gx + dx * step, gy + dy * step
                    m = under(tx, ty)
                    if tx * tx + ty * ty < 1.7 and m.any():
                        tries.append((float((h[m] - tx * x[m] - ty * y[m]).max()), tx, ty))
            z, gx, gy = min(tries)
            step *= 0.5
        m = under(gx, gy)
        return z, gx, gy, (slice(i0, i1), slice(j0, j1)), m, z + gx * x + gy * y + COIN_T * math.sqrt(1 + gx * gx + gy * gy)

    def put(cx, cy, a, level):
        """one there for good, if it's inside the cupboard, no steeper than `level` (its face's way up) and through none by it"""
        z, gx, gy, at, m, top = rests(cx, cy, a)
        n = Vector((-gx, -gy, 1)).normalized()
        if n.z < level:
            return False
        ey = Vector((-math.sin(a), math.cos(a), gy * math.cos(a) - gx * math.sin(a))).normalized()
        ex = ey.cross(n).normalized()
        ey = n.cross(ex)
        for up in range(9):
            c = Vector((cx, cy, z + up * 0.0007)) + n * (COIN_T / 2)
            p = coin_points(c, ex, ey, n)
            b = [f(q[k] for q in p) for k in range(3) for f in (min, max)]
            if b[0] < HEAP_FRONT or b[1] > HEAP_BACK or b[2] < -HEAP_HALF or b[3] > HEAP_HALF or b[5] > HEAP_TOP:
                return False
            tree = BVHTree.FromPolygons(p, COIN_FACES)
            if not any(q[0] <= b[1] and b[0] <= q[1] and q[2] <= b[3] and b[2] <= q[3] and q[4] <= b[5] and b[4] <= q[5] and t.overlap(tree) for q, t in stood):
                stood.append((b, tree))
                H[at][m] = np.maximum(H[at][m], top[m] + up * 0.0007)
                laid.append((c, ex, ey, n))
                return True
        return False

    def fill(xs, goal, look, places, ways, level, tired, ys=(-HEAP_HALF + 0.0215, HEAP_HALF - 0.0215)):
        """coins put where the heap's furthest under `goal`, till `tired` tries in a row come to nothing"""
        fails = 0
        while fails < tired:
            spots = []
            for _ in range(14):
                cx, cy = rnd.uniform(*xs), rnd.uniform(*ys)
                i, j = int((cx - HEAP_FRONT) / CELL), int((cy + HEAP_HALF) / CELL)
                sl = (slice(max(0, i - look[0]), i + look[0] + 1), slice(max(0, j - look[1]), j + look[1] + 1))
                spots.append((float((H[sl] - goal[sl]).max() if look[0] > 5 else (H[sl] - goal[sl]).mean()) + rnd.uniform(0, 0.003), cx, cy))
            spots.sort()
            done = any(low < -0.001 and any(put(cx, cy, a, level) for a in ways()) for low, cx, cy in spots[:places])
            fails = 0 if done else fails + 1
    # (first those along the front, flat on the floor and on each other, their edges toward the doors; some on the felt, or there's a hollow over it under
    # those that bridge it; then the rest, any way round)
    fill((HEAP_FRONT + 0.0212, HEAP_FRONT + 0.046), np.minimum(want, HEAP_FLOOR + 0.034), (10, 16), 5, lambda: (rnd.gauss(0, 0.4) + rnd.choice((0, math.pi)),), 0.93, 60)

    def any_way():
        a = rnd.uniform(0, 2 * math.pi)
        return [a + k * math.pi / 7 for k in range(7)]
    # (item 1471: the chest filled first, from its floor to over its rim; then the rest)
    fill((CHEST_IN[0] + 0.012, CHEST_IN[1] - 0.012), want, (4, 4), 5, any_way, 0.55, 90, (CHEST_IN[2] + 0.016, CHEST_IN[3] - 0.016))
    fill((HEAP_FRONT + 0.0215, HEAP_BACK - 0.03), want, (4, 4), 4, any_way, 0.6, 70)

    # (which of them are seen from in front: looked at through the opening from 35 ways)
    vs, fs, who = [], [], []
    for i, coin in enumerate(laid):
        b = len(vs)
        vs += coin_points(*coin)
        fs += [[b + q for q in f] for f in COIN_FACES]
        who += [i] * len(COIN_FACES)
    # (item 1471: the chest before them, or round them, as it is)
    for o in chest:
        b = len(vs)
        vs += [v.co.copy() for v in o.data.vertices]
        fs += [[b + q for q in p.vertices] for p in o.data.polygons]
        who += [-1] * len(o.data.polygons)
    tree = BVHTree.FromPolygons(vs, fs)
    seen = [0] * len(laid)
    for az in (-65, -45, -25, 0, 25, 45, 65):
        for el in (2, 12, 25, 40, 55):
            a, e = math.radians(az), math.radians(el)
            d = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), -math.sin(e)))
            for iy in range(160):
                for iz in range(40):
                    p = Vector((HEAP_FRONT - 0.006, HEAP_HALF * (2 * (iy + 0.5) / 160 - 1), HEAP_FLOOR + (OPEN_Z[1] - HEAP_FLOOR) * (iz + 0.5) / 40))
                    hit = tree.ray_cast(p, d, 1.2)
                    if hit[2] is not None and who[hit[2]] >= 0 and abs(hit[0].y) < HEAP_HALF:
                        seen[who[hit[2]]] += 1

    def light(c, ex, ey, n):
        """how much of what's before its face is the open front (the rest the cupboard's walls, the chest, other coins), from three places on it"""
        out = total = 0
        for u, v in ((0, 0), (0, 0.6), (0, -0.6)):
            p = c + ex * (u * COIN_W / 2) + ey * (v * COIN_L / 2) + n * (COIN_T / 2 + 0.0008)
            for k in range(40):
                q, t = (k + 0.5) / 40, k * 2.39996
                d = (ex * math.cos(t) + ey * math.sin(t)) * math.sqrt(q) + n * math.sqrt(1 - q)
                total += 1
                if d.x > -0.05:
                    continue
                s = (HEAP_FRONT - 0.03 - p.x) / d.x
                w = p + d * s
                if HEAP_FLOOR < w.z < OPEN_Z[1] and abs(w.y) < OPEN_Y and tree.ray_cast(p, d, s)[2] is None:
                    out += 1
        return out / total
    keep = [laid[i] for i in range(len(laid)) if seen[i] >= 8]
    print("KOBAN_LAID", len(laid), "SEEN", len(keep))
    return [(*coin, light(*coin)) for coin in keep]


def coin_picture(n=512):
    """(item 1471, the owner's 「金幣你幫我另外畫」) the coin's own picture and relief, drawn here: its face on the left half from v 0.08 up (u
    across its width, v along its length, as koban_coin lays it), a koban's: its rim raised, hammered lines (茣蓙目) straight across it inside the
    rim, a paulownia in a fan's frame stamped at either end opening outward, two stamped marks between (the one above for 壹両, the one below
    for 光次 and his mark: worn reliefs, not letters), the lines flattened under them; its side (the strip along the foot) plain. The rest of
    the picture its gold, so nothing darker comes in at its edges"""
    u = (np.arange(n) + 0.5)[None, :] / n
    v = (np.arange(n) + 0.5)[:, None] / n
    x = (u / 0.5 - 0.5) * COIN_W
    y = ((v - 0.08) / 0.92 - 0.5) * COIN_L
    x, y = np.broadcast_to(x, (n, n)), np.broadcast_to(y, (n, n))
    px = n * 0.5 / COIN_W
    r = np.sqrt((x / (COIN_W / 2)) ** 2 + (y / (COIN_L / 2)) ** 2)
    face = (u < 0.5) & (v > 0.08)

    def bar(x0, x1, y0, y1):
        """how much of each pixel a little upright bar covers (its corners eased)"""
        d = np.maximum(np.maximum(x0 - x, x - x1), np.maximum(y0 - y, y - y1))
        return soft(d * px)

    def ring(cx, cy, r0, r1, a0, a1):
        """a band of a fan's frame: between radii r0 and r1 from (cx, cy), its angle (from up, degrees) between a0 and a1"""
        dx, dy = x - cx, y - cy
        rr, a = np.sqrt(dx * dx + dy * dy), np.degrees(np.arctan2(dx, dy))
        return soft(np.maximum(np.maximum(r0 - rr, rr - r1), np.maximum(a0 - a, a - a1)) * px)

    def dot(cx, cy, rad):
        return soft((np.sqrt((x - cx) ** 2 + (y - cy) ** 2) - rad) * px)

    stamp = np.zeros((n, n))
    for sgn in (1, -1):
        # (the fan's frame: its arc, its two sides, its foot; opening outward toward its end of the coin)
        cy = sgn * 0.0205
        fy = lambda d: cy + sgn * d  # noqa: E731
        if sgn > 0:
            arc = ring(0, cy, 0.0098, 0.0109, -40, 40)
        else:
            dx, dy = x, cy - y
            rr, a = np.sqrt(dx * dx + dy * dy), np.degrees(np.arctan2(dx, dy))
            arc = soft(np.maximum(np.maximum(0.0098 - rr, rr - 0.0109), np.maximum(-40 - a, a - 40)) * px)
        sides = np.zeros((n, n))
        for side in (-1, 1):
            # (each side a short bar along its ray, drawn as dots along it)
            for k in range(6):
                d = 0.0042 + k * 0.00125
                sides = np.maximum(sides, dot(side * d * math.sin(math.radians(40)), fy(d * math.cos(math.radians(40))), 0.00055))
        foot = ring(0, cy, 0.0034, 0.0044, -40, 40) if sgn > 0 else soft(np.maximum(np.maximum(0.0034 - np.sqrt(x * x + (cy - y) ** 2), np.sqrt(x * x + (cy - y) ** 2) - 0.0044),
                                                                                     np.maximum(-40 - np.degrees(np.arctan2(x, cy - y)), np.degrees(np.arctan2(x, cy - y)) - 40)) * px)
        # (the paulownia in it: three flower heads in a row over three leaves)
        kiri = np.zeros((n, n))
        for k, (dx, d) in enumerate(((-0.0026, 0.0083), (0, 0.0089), (0.0026, 0.0083))):
            kiri = np.maximum(kiri, dot(dx, fy(d), 0.0008))
        for dx, d, w in ((-0.0024, 0.0062, 0.0013), (0, 0.006, 0.0014), (0.0024, 0.0062, 0.0013)):
            kiri = np.maximum(kiri, soft((np.sqrt(((x - dx) / w) ** 2 + ((y - fy(d)) / 0.0009) ** 2) - 1) * px * 0.0009))
        stamp = np.maximum(stamp, np.maximum(np.maximum(arc, sides), np.maximum(foot, kiri)))
    # (the marks between: each a frame and the strokes in it, a little apart; the lower one's mark (花押) a loop beside it)
    for y0, y1, strokes in ((0.0032, 0.0128, ((-0.0026, 0.0026, 0.0044, 0.0052), (-0.002, 0.002, 0.0066, 0.0072), (-0.0005, 0.0005, 0.0040, 0.0120),
                                                (-0.0026, 0.0026, 0.0088, 0.0095), (-0.0022, -0.0016, 0.0098, 0.0118), (0.0016, 0.0022, 0.0098, 0.0118))),
                            (-0.0128, -0.0032, ((-0.0026, 0.0026, -0.0052, -0.0045), (-0.0006, 0.0006, -0.0075, -0.0040), (-0.0024, 0.0024, -0.0082, -0.0076),
                                                (-0.0022, -0.0015, -0.0118, -0.0086), (0.0015, 0.0022, -0.0118, -0.0086)))):
        frame = np.maximum(np.maximum(bar(-0.0038, 0.0038, y0, y0 + 0.0007), bar(-0.0038, 0.0038, y1 - 0.0007, y1)),
                           np.maximum(bar(-0.0038, -0.0031, y0, y1), bar(0.0031, 0.0038, y0, y1)))
        marks = frame
        for s in strokes:
            marks = np.maximum(marks, bar(*s))
        stamp = np.maximum(stamp, marks)
    t = np.linspace(0, 2 * math.pi, 60)
    for k in range(60):
        stamp = np.maximum(stamp, dot(0.0062 + 0.0012 * math.cos(t[k]), -0.0085 + 0.0034 * math.sin(t[k] * 2) * 0.9, 0.00045))
    # (the hammered lines straight across, under the rim; the rim raised; the stamps raised over the lines, flattening them)
    lines = 0.5 + 0.5 * np.cos(2 * np.pi * y / 0.00105)
    inside = np.clip((0.86 - r) / 0.02, 0, 1)
    rim = np.clip((r - 0.87) / 0.03, 0, 1) * np.clip((1.0 - r) / 0.02, 0, 1)
    rng = np.random.default_rng(1471)
    wear = blur(rng.normal(0, 1, (n, n)), 2)
    wear = wear / (np.abs(wear).max() + 1e-6)
    hf = 0.55 * rim - 0.2 * lines ** 2 * inside * (1 - stamp) + 0.42 * stamp * inside + 0.03 * wear
    hf = np.where(face & (r <= 1.02), hf, 0.0)
    # (its gold, in light, in the big koban's colours (decor/Koban.tsx: the game deepens both alike): paler at its middle, deeper out to its rim;
    # darker down the lines; the rim and the stamps' tops rubbed brighter, a dark line round each stamp and inside the rim; the side's strip plain)
    t = np.clip(r, 0, 1)[..., None]
    pale, mid, deep = (np.array(lin(h), np.float32)[None, None, :] for h in ("#f8dc86", "#e4b24a", "#bf8833"))
    base = np.where(t < 0.6, pale + (mid - pale) * (t / 0.6), mid + (deep - mid) * ((t - 0.6) / 0.4))
    outline = np.clip(blur(stamp, 2) - stamp, 0, 1) * inside
    groove = np.exp(-((r - 0.862) / 0.012) ** 2)
    k = ((1 - 0.24 * lines ** 2 * inside * (1 - stamp)) * (1 + 0.12 * rim + 0.14 * stamp * inside) * (1 - 0.5 * outline) * (1 - 0.3 * groove)
         * (1 + 0.05 * wear))
    rgb = np.where(face[..., None], base * k[..., None], np.array(lin("#c99a3e"), np.float32)[None, None, :])
    return srgb(rgb), hf * px * 0.00018


def koban_coin():
    """one coin, its middle at the origin, its face up (z), its length along y: its upper face a ladder of quads straight across it and its
    side (its underside never seen), its picture its own (coin_picture, item 1471; the big koban's before), its side on that picture's plain strip"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    ring = [bm.verts.new((u, v, COIN_T / 2)) for u, v in COIN_EDGE]
    h = COIN_N // 2
    for k in range(h - 1):
        # (the points k and k + 1 down one side, their fellows down the other)
        f = bm.faces.new([ring[(q) % COIN_N] for q in (k, k + 1, COIN_N - k - 2, COIN_N - k - 1)])
        for lp in f.loops:
            lp[uvl].uv = (0.5 * (lp.vert.co.x / COIN_W + 0.5), 0.08 + 0.92 * (lp.vert.co.y / COIN_L + 0.5))
    top = [bm.verts.new((u, v, COIN_T / 2)) for u, v in COIN_EDGE]
    foot = [bm.verts.new((u, v, -COIN_T / 2)) for u, v in COIN_EDGE]
    for k in range(COIN_N):
        q = (k + 1) % COIN_N
        f = bm.faces.new((top[k], foot[k], foot[q], top[q]))
        f.smooth = True
        for lp, uv in zip(f.loops, ((k, 0.06), (k, 0.01), (k + 1, 0.01), (k + 1, 0.06))):
            lp[uvl].uv = (uv[0] / COIN_N, uv[1])
    bm.normal_update()
    for f in bm.faces:
        c = f.calc_center_median()
        if f.normal.dot(Vector((0, 0, 1)) if not f.smooth else Vector((c.x, c.y, 0))) < 0:
            f.normal_flip()
    me = bpy.data.meshes.new("CatKoban")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("CatKoban", me)
    bpy.context.collection.objects.link(o)
    pic, relief = coin_picture()
    o.data.materials.append(pbr("CatKobanGold", (1, 1, 1), tex=image("catstand_koban", pic), nrm=image("catstand_koban_nrm", normal_map(relief, 1.0), data=True),
                                nrm_strength=1.0, rough=0.35, metal=0.5))
    return o


def mesh_of(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.materials.append(mat)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


heap = koban_heap()
# (the slope inside the heap, what shows of it between them in their own dark gold)
bed = mesh_of("CatKobanBed", [(BED_X[i], BED_Y[j], BED_Z[i, j]) for i in range(BED_NX + 1) for j in range(BED_NY + 1)],
              [(i * (BED_NY + 1) + j, (i + 1) * (BED_NY + 1) + j, (i + 1) * (BED_NY + 1) + j + 1, i * (BED_NY + 1) + j + 1) for i in range(BED_NX) for j in range(BED_NY)], M["wood"])
planar_uv(bed)
shade(bed, "#7a5218")
bed.parent = root
parts.append(bed)
coin = koban_coin()
spots = mesh_of("CatKobanSpots", [p for c, ex, ey, n, k in heap for p in (c, c + ex * 0.02, c + ey * 0.03)], [(3 * k, 3 * k + 1, 3 * k + 2) for k in range(len(heap))], coin.data.materials[0])
_light = spots.data.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")
for pg in spots.data.polygons:
    for li in pg.loop_indices:
        _light.data[li].color = (heap[pg.index][4],) * 3 + (1.0,)
print("KOBAN_LIGHT", " ".join(f"{q:.2f}" for q in sorted(h[4] for h in heap)[::20]))
# (on their own beside the stand, not under it: neither drawn with it)
parts += [coin, spots]


def one_slot_each(o):
    """a material in one slot only (chunky_box gives its top and its sides a slot each: the same wood twice, two draws' worth of pieces in
    the game for one)"""
    me = o.data
    first = {}
    remap = [first.setdefault(m.name if m else None, i) for i, m in enumerate(me.materials)]
    for pg in me.polygons:
        pg.material_index = remap[pg.material_index]
    for i in range(len(me.materials) - 1, -1, -1):
        if remap[i] != i:
            me.materials.pop(index=i)


tris = 0
for o in parts:
    one_slot_each(o)
    o.data.calc_loop_triangles()
    tris += len(o.data.loop_triangles)
    print(f"PART {o.name}: {len(o.data.loop_triangles)} tris")
print("TOTAL_TRIS", tris)
out = os.path.join(PROJECT, "public", "models", "catStand.glb")
export_dish(root, parts, out, os.path.join(PROJECT, "blender", "catstand.blend"), preview=PREVIEW)
print("WROTE", out)
