"""The rice corner's screen (item 2019, the owner's 「這邊增加日式合式小隔板，看起來像是小儲藏間」, his red box along the straw mat's edge toward the willow, from the
outer wall to the mat's outer corner): the back of a little store for the rice and the sake. A square post at its outer corner, a tie through the post's
head back to the wall (its nose out past the post, wedged), and between them, breast high, a low screen: a sill, a wainscot of upright cedar boards, a
rail, an upright lattice (千本格子) that lets what's behind it through, and a top rail; from the tie hangs a tag of pale wood: 「米・酒」. The way in stays open.

In the bar's units (y up; the game stands it: src/shops/grill/dining/riceScreen.tsx): x = 0 the post's middle, x = LONG the wall's face, z = 0 the
screen's middle, +z the store's side (what's seen from the whole shop's view). One mesh, one picture with its relief.

Run:
    blender -b --factory-startup --python blender/ricescreen.py -- <project path> [preview.png]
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
HERE = os.path.dirname(os.path.abspath(__file__))
RNG = np.random.default_rng(2019)
bpy.ops.wm.read_factory_settings(use_empty=True)

LONG = float(os.environ.get("LONG", "1.262"))      # from the post's middle to the wall's face (game: RICE_SCREEN)
POST_W, POST_H = 0.046, 0.94
TIE = (0.846, 0.88)                                # the tie's foot and top
SILL, WAIST, RAIL, TOP = 0.032, 0.2, 0.222, (0.43, 0.456)
BARS = 19
TAG = (0.215, 0.108, 0.61, 0.818)                  # the tag's middle along, its width, its foot and its top

NW, NH = 1024, 512
COL = np.zeros((NH, NW, 3), np.float32) + 0.2
NRM = np.zeros((NH, NW, 3), np.float32) + np.array([0.5, 0.5, 1.0], np.float32)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def noise(w, h, cx, cy, octaves=4):
    """soft noise `w` by `h`, `cx` by `cy` lumps over it (0..1)"""
    out, amp, tot = np.zeros((h, w), np.float32), 1.0, 0.0
    for o in range(octaves):
        a, b = max(1, int(cx * 2 ** o)), max(1, int(cy * 2 ** o))
        if a > w or b > h:
            break
        g = RNG.random((b + 2, a + 2)).astype(np.float32)
        x, y = np.linspace(0, a, w, endpoint=False), np.linspace(0, b, h, endpoint=False)
        i, j = x.astype(int), y.astype(int)
        fx, fy = (x - i)[None, :], (y - j)[:, None]
        fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        v = (g[np.ix_(j, i)] * (1 - fx) + g[np.ix_(j, i + 1)] * fx) * (1 - fy) + (g[np.ix_(j + 1, i)] * (1 - fx) + g[np.ix_(j + 1, i + 1)] * fx) * fy
        out += v * amp
        tot += amp
        amp *= 0.55
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


def timber(w, h, tone, dark, rings=9, seed=0.0, plain=False):
    """a face `w` by `h`, its grain up it: the year's rings, a flame of them in its middle unless `plain`, pores all over; and its relief"""
    u, v = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    x = (u - 0.5 - 0.16 * math.sin(seed * 7)) * 2
    ring = x * (1.0 + 0.35 * v) * rings * 0.5 + 0.8 * noise(w, h, 2, 3, 3) + (0 if plain else 0.55 * np.exp(-(x / 0.35) ** 2) * v * 4)
    saw = ring - np.floor(ring)
    g = smooth(0.0, 0.75, saw) * (1 - smooth(0.86, 1.0, saw))
    pore = noise(w, h, max(2, w // 2), 8, 1)
    a, b = np.array(tone, np.float32), np.array(dark, np.float32)
    col = b + (a - b) * (0.25 + 0.75 * g)[..., None]
    return col * (0.86 + 0.18 * noise(w, h, 2, 4, 3) + 0.08 * (pore - 0.5))[..., None], 0.7 * g + 0.35 * pore


def put(c, rgb, h=None, k=1.0):
    x, y, W, H = c
    COL[y:y + H, x:x + W] = np.clip(rgb, 0, 1)
    if h is not None:
        gx, gy = np.gradient(h, axis=1) * k, np.gradient(h, axis=0) * k
        n = np.stack([-gx, -gy, np.ones_like(h)], -1)
        NRM[y:y + H, x:x + W] = n / np.linalg.norm(n, axis=-1, keepdims=True) * 0.5 + 0.5


# ---- the cells (x, y, w, h; y from the picture's foot)
RAILS = [(0, i * 40, 1024, 40) for i in range(3)]          # along u: the rails, the sill, the tie
BOARDS = (0, 120, 1024, 192)                               # the wainscot, whole
POSTS = [(0, 312 + i * 25, 512, 25) for i in range(4)]     # along u from its foot to its head: the post's four faces
LATS = [(i * 128, 412, 128, 24) for i in range(4)]         # along u from their foot
FACE, SIDE, CORD = (512, 312, 104, 200), (616, 312, 12, 200), (628, 312, 12, 60)
ZELKOVA, SHADE = (0.47, 0.25, 0.128), (0.21, 0.098, 0.056)
CEDAR, UMBER = (0.67, 0.42, 0.225), (0.45, 0.255, 0.13)

for i, c in enumerate(RAILS):
    col, h = timber(c[3], c[2], ZELKOVA, SHADE, 5, 1.7 + i, True)
    e = np.abs((np.arange(c[3]) + 0.5) / c[3] - 0.5) * 2
    # (a line of light along both its arrises, worn)
    col = col * (1 + 0.5 * np.exp(-((1 - e) / 0.09) ** 2))[None, :, None]
    put(c, col.transpose(1, 0, 2), h.T, 0.9)
for i, c in enumerate(POSTS):
    col, h = timber(c[3], c[2], ZELKOVA, SHADE, 4, 0.6 + i, i % 2 == 1)
    e = np.abs((np.arange(c[3]) + 0.5) / c[3] - 0.5) * 2
    up = (np.arange(c[2]) + 0.5) / c[2]
    col = col * (1 + 0.5 * np.exp(-((1 - e) / 0.12) ** 2))[None, :, None] * (0.62 + 0.38 * smooth(0.0, 0.07, up))[:, None, None]
    put(c, col.transpose(1, 0, 2), h.T, 0.9)
for i, c in enumerate(LATS):
    col, h = timber(c[3], c[2], (0.56, 0.32, 0.165), (0.33, 0.17, 0.09), 3, 0.3 + i, True)
    up = (np.arange(c[2]) + 0.5) / c[2]
    col = col * (0.55 + 0.45 * smooth(0.0, 0.1, up) * (1 - smooth(0.86, 1.0, up)))[:, None, None]
    put(c, col.transpose(1, 0, 2), h.T, 0.8)
# the wainscot: upright boards, each its own tone, a dark groove between each two; the rail's shadow along its top, swept dust and scuffs at its foot
n, bw = 12, BOARDS[2] / 12
wc, wh = np.zeros((BOARDS[3], BOARDS[2], 3), np.float32), np.zeros((BOARDS[3], BOARDS[2]), np.float32)
for i in range(n):
    x0, x1 = round(i * bw), round((i + 1) * bw)
    col, h = timber(x1 - x0, BOARDS[3], CEDAR, UMBER, 6 + (i % 3), 0.9 * i, i % 3 == 1)
    d = np.minimum(np.arange(x1 - x0) + 0.5, x1 - x0 - np.arange(x1 - x0) - 0.5)
    col = col * (0.9 + 0.18 * RNG.random())
    groove = 1 - np.exp(-(d / 1.9) ** 2)
    col = col * (0.16 + 0.84 * groove)[None, :, None] * (1 + 0.16 * np.exp(-((d - 5) / 1.6) ** 2))[None, :, None]
    wc[:, x0:x1], wh[:, x0:x1] = col, h + 3.2 * groove[None, :]
v = (np.arange(BOARDS[3]) + 0.5) / BOARDS[3]
wc *= (1 - 0.5 * smooth(0.86, 1.0, v))[:, None, None] * (0.72 + 0.28 * smooth(0.0, 0.16, v))[:, None, None]
scuff = noise(BOARDS[2], BOARDS[3], 40, 6, 3) * (1 - smooth(0.0, 0.22, v))[:, None]
wc = wc * (1 - 0.2 * scuff[..., None]) + np.array([0.5, 0.42, 0.32], np.float32) * 0.2 * scuff[..., None]
put(BOARDS, wc, wh, 0.9)


def glyph(text, w, h, font):
    """`text` as big as fits `w` by `h` pixels, its middle in theirs: how much of each pixel it covers (rows from the foot)"""
    bpy.ops.object.text_add()
    o = bpy.context.active_object
    o.data.body, o.data.font, o.data.resolution_u = text, bpy.data.fonts.load(font, check_existing=True), 6
    bpy.ops.object.convert(target="MESH")
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    tris = np.array([[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm.faces], np.float32)
    bm.free()
    bpy.data.objects.remove(o)
    lo, hi, SS = tris.reshape(-1, 2).min(0), tris.reshape(-1, 2).max(0), 4
    k = min(w / (hi[0] - lo[0]), h / (hi[1] - lo[1])) * SS
    tris = (tris - (lo + hi) / 2) * k + np.array([w, h]) * SS / 2
    m = np.zeros((h * SS, w * SS), np.float32)
    yy, xx = np.mgrid[0:h * SS, 0:w * SS].astype(np.float32) + 0.5
    for q in tris:
        x0, y0 = np.maximum(0, np.floor(q.min(0)).astype(int))
        x1, y1 = np.ceil(q.max(0)).astype(int) + 1
        X, Y = xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]
        d = [(q[(i + 1) % 3][0] - q[i][0]) * (Y - q[i][1]) - (q[(i + 1) % 3][1] - q[i][1]) * (X - q[i][0]) for i in range(3)]
        inside = ((d[0] >= 0) & (d[1] >= 0) & (d[2] >= 0)) | ((d[0] <= 0) & (d[1] <= 0) & (d[2] <= 0))
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], inside)
    return m.reshape(h, SS, w, SS).mean(axis=(1, 3))


# the tag: pale cypress, 米 over 酒 in a brush's hand, a red dot between them; its corners a little dark, two holes for its cord
BRUSH = os.path.join(HERE, "fonts", "YujiBoku-Regular.ttf")
col, h = timber(FACE[2], FACE[3], (0.93, 0.79, 0.56), (0.8, 0.61, 0.38), 7, 0.5)
u, v = np.meshgrid((np.arange(FACE[2]) + 0.5) / FACE[2], (np.arange(FACE[3]) + 0.5) / FACE[3])
ed = np.minimum(np.minimum(u, 1 - u) * FACE[2], np.minimum(v, 1 - v) * FACE[3])
col = col * (0.66 + 0.34 * smooth(0.0, 5.0, ed))[..., None]
ink = np.zeros((FACE[3], FACE[2]), np.float32)
for ch, y in (("米", 103), ("酒", 12)):
    ink[y:y + 78, 13:13 + 78] = np.maximum(ink[y:y + 78, 13:13 + 78], glyph(ch, 78, 78, BRUSH))
col = col * (1 - ink[..., None]) + np.array([0.085, 0.062, 0.05], np.float32) * ink[..., None]
X, Y = u * FACE[2], v * FACE[3]
dot = np.clip(4.6 - np.hypot(X - 52, Y - 96.5), 0, 1)[..., None]
col = col * (1 - dot) + np.array([0.7, 0.12, 0.08], np.float32) * dot
for x in (18, 86):
    hole = np.clip(4.0 - np.hypot(X - x, Y - 190), 0, 1)[..., None]
    col = col * (1 - hole) + np.array([0.14, 0.08, 0.05], np.float32) * hole
put(FACE, col, h, 0.6)
col, h = timber(SIDE[2], SIDE[3], (0.84, 0.66, 0.43), (0.7, 0.5, 0.3), 3, 0.2, True)
put(SIDE, col, h, 0.5)
tw = 0.5 + 0.5 * np.sin(((np.arange(CORD[2]) / CORD[2])[None, :] + (np.arange(CORD[3]) / CORD[3] * 9)[:, None]) * 2 * math.pi)
put(CORD, np.array([0.62, 0.5, 0.33], np.float32) * (0.6 + 0.5 * tw)[..., None], tw, 0.8)

# =====================================================================
# The mesh: square timber, a face a quad, only what's seen
# =====================================================================
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")


def at(c, s, t):
    """(s, t) of a cell, half a pixel in from its edge"""
    return ((c[0] + 0.5 + s * (c[2] - 1)) / NW, (c[1] + 0.5 + t * (c[3] - 1)) / NH)


def quad(pts, cell, uvs=((0, 0), (1, 0), (1, 1), (0, 1))):
    f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
    for lp, (s, t) in zip(f.loops, uvs):
        lp[uvl].uv = at(cell, s, t)


def beam(x0, x1, y0, y1, z, cells, long="x", faces="+z -z +y", span=None):
    """square timber between those bounds, `z` its half depth: the faces named; its grain along x or y, each face its own cell by turns; `span`: which
    part of the cell's length (0..1) it's cut from"""
    a, b = span or (0, 1)
    for i, f in enumerate(faces.split()):
        c = cells[i % len(cells)]
        if f == "+z":
            q = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
        elif f == "-z":
            q = [(x1, y0, -z), (x0, y0, -z), (x0, y1, -z), (x1, y1, -z)]
        elif f == "+y":
            q = [(x0, y1, z), (x1, y1, z), (x1, y1, -z), (x0, y1, -z)]
        elif f == "-y":
            q = [(x0, y0, -z), (x1, y0, -z), (x1, y0, z), (x0, y0, z)]
        elif f == "+x":
            q = [(x1, y0, z), (x1, y0, -z), (x1, y1, -z), (x1, y1, z)]
        else:
            q = [(x0, y0, -z), (x0, y0, z), (x0, y1, z), (x0, y1, -z)]
        if long == "x" and f[1] != "x":
            uv = [(b, 0), (a, 0), (a, 1), (b, 1)] if f == "-z" else [(a, 0), (b, 0), (b, 1), (a, 1)]
        elif long == "x":
            uv = [(0.02, 0), (0.05, 0), (0.05, 1), (0.02, 1)]
        else:
            uv = [(a, 0), (a, 1), (b, 1), (b, 0)]
        quad(q, c, uv)


hw = POST_W / 2
beam(-hw, hw, 0, POST_H, hw, POSTS, "y", "+z -z +x -x")
# (its head: cut to a low point, so rain never sat on such a one)
tip = 0.012
for a, b in (((-hw, hw), (hw, hw)), ((hw, hw), (hw, -hw)), ((hw, -hw), (-hw, -hw)), ((-hw, -hw), (-hw, hw))):
    quad([(a[0], POST_H, a[1]), (b[0], POST_H, b[1]), (b[0] * 0.3, POST_H + tip, b[1] * 0.3), (a[0] * 0.3, POST_H + tip, a[1] * 0.3)], POSTS[0], ((0.9, 0), (0.9, 1), (0.99, 1), (0.99, 0)))
quad([(-hw * 0.3, POST_H + tip, hw * 0.3), (hw * 0.3, POST_H + tip, hw * 0.3), (hw * 0.3, POST_H + tip, -hw * 0.3), (-hw * 0.3, POST_H + tip, -hw * 0.3)], POSTS[1], ((0.9, 0.2), (0.9, 0.8), (0.95, 0.8), (0.95, 0.2)))
# the tie: from the wall to the post, and its nose out past it
beam(hw, LONG, TIE[0], TIE[1], 0.012, [RAILS[0], RAILS[1], RAILS[2], RAILS[1]], "x", "+z -z +y -y")
beam(-hw - 0.034, -hw, TIE[0] + 0.003, TIE[1] - 0.003, 0.009, [RAILS[0], RAILS[1], RAILS[2], RAILS[1], RAILS[0]], "x", "+z -z +y -y -x", (0.0, 0.03))
# the screen: sill, rail, top rail, the boards, the stiles
beam(hw, LONG, 0.001, SILL, 0.019, RAILS, "x", "+z -z +y")
beam(hw, LONG, WAIST, RAIL, 0.015, [RAILS[1], RAILS[2], RAILS[0], RAILS[2]], "x", "+z -z +y -y")
beam(hw, LONG, TOP[0], TOP[1], 0.021, [RAILS[2], RAILS[0], RAILS[1], RAILS[0]], "x", "+z -z +y -y")
quad([(hw, SILL, 0.007), (LONG, SILL, 0.007), (LONG, WAIST, 0.007), (hw, WAIST, 0.007)], BOARDS)
quad([(LONG, SILL, -0.007), (hw, SILL, -0.007), (hw, WAIST, -0.007), (LONG, WAIST, -0.007)], BOARDS)
mid = (hw + LONG) / 2
beam(mid - 0.011, mid + 0.011, RAIL, TOP[0], 0.012, LATS, "y", "+z -z +x -x")
beam(LONG - 0.022, LONG, RAIL, TOP[0], 0.012, LATS, "y", "+z -z -x")
# the lattice
half = (BARS - 1) // 2
for sd, (a, b) in enumerate(((hw, mid - 0.011), (mid + 0.011, LONG - 0.022))):
    for i in range(half):
        x = a + (b - a) * (i + 1) / (half + 1)
        beam(x - 0.0062, x + 0.0062, RAIL, TOP[0], 0.0075, [LATS[(i * 3 + sd + j) % 4] for j in range(4)], "y", "+z -z +x -x")
# (and a slip of wood through them all, half way up)
mid_y = (RAIL + TOP[0]) / 2
beam(hw, LONG - 0.022, mid_y - 0.0045, mid_y + 0.0045, 0.0045, [RAILS[1], RAILS[0], RAILS[2]], "x", "+z -z +y")
# the tag on its two cords
tx, tw_, t0, t1 = TAG
for z, fl in ((0.0055, 1), (-0.0055, -1)):
    x0, x1 = tx - fl * tw_ / 2, tx + fl * tw_ / 2
    quad([(x0, t0, z), (x1, t0, z), (x1, t1, z), (x0, t1, z)], FACE)
for x, fl in ((tx - tw_ / 2, 1), (tx + tw_ / 2, -1)):
    quad([(x, t0, -0.0055 * fl), (x, t0, 0.0055 * fl), (x, t1, 0.0055 * fl), (x, t1, -0.0055 * fl)], SIDE)
quad([(tx - tw_ / 2, t1, 0.0055), (tx + tw_ / 2, t1, 0.0055), (tx + tw_ / 2, t1, -0.0055), (tx - tw_ / 2, t1, -0.0055)], SIDE, ((0, 0), (0, 1), (1, 1), (1, 0)))
quad([(tx - tw_ / 2, t0, -0.0055), (tx + tw_ / 2, t0, -0.0055), (tx + tw_ / 2, t0, 0.0055), (tx - tw_ / 2, t0, 0.0055)], SIDE, ((0, 0), (0, 1), (1, 1), (1, 0)))
for x in (tx - 0.036, tx + 0.036):
    for z, fl in ((0.0022, 1), (-0.0022, -1)):
        quad([(x - 0.0022 * fl, t1, z), (x + 0.0022 * fl, t1, z), (x + 0.0022 * fl, TIE[0], z), (x - 0.0022 * fl, TIE[0], z)], CORD)
me = bpy.data.meshes.new("RiceScreen")
bm.to_mesh(me)
bm.free()
me.update()
root = bpy.data.objects.new("RiceScreenRoot", None)
bpy.context.collection.objects.link(root)
ob = bpy.data.objects.new("RiceScreen", me)
bpy.context.collection.objects.link(ob)
ob.parent = root
me.materials.append(pbr("RiceScreenWood", (1, 1, 1), tex=image("RiceScreenCol", COL), nrm=image("RiceScreenNrm", NRM, data=True), rough=0.7))
print("RICESCREEN", sum(len(f.vertices) - 2 for f in me.polygons), "tris,", len(me.polygons), "faces")

if PREVIEW:
    def slab(x0, x1, y0, y1, z0, z1, rgb):
        bpy.ops.mesh.primitive_cube_add(size=1)
        o = bpy.context.active_object
        o.scale, o.location = (x1 - x0, z1 - z0, y1 - y0), P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        o.data.materials.append(pbr("Slab", rgb, rough=0.8))
        return o
    shown = [slab(-0.8, LONG, -0.02, 0, -1, 1.6, (0.16, 0.09, 0.06)), slab(0.03, LONG, 0, 0.006, 0.06, 1.6, (0.62, 0.56, 0.3)), slab(LONG, LONG + 0.1, 0, 1.1, -1, 1.6, (0.55, 0.45, 0.34))]
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.235, depth=0.46, location=P(0.43, 0.23, 0.32))
    shown.append(bpy.context.active_object)
    shown[-1].data.materials.append(pbr("Tub", (0.75, 0.5, 0.3), rough=0.7))
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    sc = bpy.context.scene
    sc.camera = cam
    for nm, loc, energy, rgb in (("Key", P(-1.4, 2.6, 2.0), 3.2, (1, 0.9, 0.76)), ("Fill", P(-1.0, 1.6, -2.0), 1.6, (0.85, 0.9, 1))):
        lt = bpy.data.objects.new(nm, bpy.data.lights.new(nm, "SUN"))
        lt.data.energy, lt.data.color = energy, rgb
        bpy.context.collection.objects.link(lt)
        lt.rotation_euler = (P(0.6, 0.3, 0) - loc).to_track_quat("-Z", "Y").to_euler()
        shown.append(lt)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.2, 0.17, 0.15)
    sc.world = world
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = engine
            break
        except TypeError:
            continue
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x, sc.render.resolution_y = 760, 620
    for i, (eye, to, lens) in enumerate(((P(-0.35, 1.25, 2.3), P(0.55, 0.42, 0), 44), (P(-0.6, 0.75, -1.6), P(0.55, 0.42, 0), 36))):
        cam.location, cam.data.lens = eye, lens
        cam.rotation_euler = (to - eye).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = PREVIEW.replace(".png", f"{i}.png")
        bpy.ops.render.render(write_still=True)
    for o in shown + [cam]:
        bpy.data.objects.remove(o)

export_dish(root, [ob], os.path.join(PROJECT, "public", "models", "riceScreen.glb"), os.path.join(PROJECT, "blender", "ricescreen.blend"))
print("RICESCREEN_DONE")
