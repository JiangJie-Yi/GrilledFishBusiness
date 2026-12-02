"""The stock room's window (item 1065, the owner's 「窗太簡陋，日式風」: it was a dark frame of four boxes and two flat panes; storeWindow.glb,
node "StoreWindowWood"), a sliding shoji window as an old shop's back room has, its woodwork made here, its paper drawn by the game:
- StoreWinFrame: the frame on the plaster, dark-stained sugi: its head (鴨居) and sill (敷居) running out past the jambs at either end (角柄,
  the ears a Japanese frame has), the sill proud of the rest with a lip, the jambs between them; their faces against the wall left off;
- StoreWinRenji: a lattice of upright square bars (連子) across the opening, outside the shoji, seen with one slid open, the sky behind them;
- StoreShoji: one shoji (the game puts it on either track): a frame of pale sugi (框), the lattice (組子) over all of it between its rails,
  two uprights and three cross bars, its panes wider than they're tall, a small dark pull (引手) let into its stile (item 1093, the owner's
  「小窗戶看起來很像門」: a waist board (腰板) under a waist rail, the lattice over it two by four, a pair of sliding doors to look at);
- StoreShojiPaper: the shoji's paper, a plane just inside its outer face (the game's own picture of the light through it on it).
Under the sill a window board (膳板, item 1093) ran out into the room past the frame and its ears, the ledge a window has and a door hasn't;
its measures wider than tall (0.76 by 0.36, 0.62 by 0.4 it was) with it. (Item 1109, the owner's 「沒看過日式裝潢是這樣的。」 on it shut and
slid open: its frame heavy and near black, the thick board under it and the paper the round window's blue sky through it, it read as a
glazed sash in a western frame: the frame slim (its members 2.2 cm, the ears a hair), an aged sugi brown, flush along its sill and no
board under it; the shoji's members slimmer and its lattice finer, 横繁 (two uprights, five cross bars: its panes long and low); the paper
the game's own washi now, warm white lit from outside, not the sky's blue.)
All the wood one picture, in bands: the frame's and the lattice's dark grain, the shoji's pale, a black corner for the pull. In the game's frame
(three's): x the wall's normal, the room toward -x; y up; z along the wall; the window's middle on the wall's face at the origin.

Run:
    blender -b --factory-startup --python blender/storewindow.py -- <project path> [preview.png]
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
seed(1065)


def P(x, y, z):
    """three's frame (y up) into Blender's (z up)"""
    return Vector((x, -z, y))


# ---- its measures (the game's storeRoom.tsx keeps the same: WIN_W, WIN_H; the tracks' depths for its two shoji)
W, H = 0.76, 0.36         # the frame's outside, along the wall and up (item 1093: 0.62 by 0.4, its shoji as tall as wide, a door's)
FB = 0.022                # its members' width (item 1109: 0.03 it was)
FD = 0.032                # how far it stands off the wall
EAR = 0.008               # the head's and the sill's ears past the jambs (item 1109: 0.016)
IW, IH = W - 2 * FB, H - 2 * FB
PW, PH = IW / 2 + 0.012, IH - 0.004   # a shoji: half the opening and an overlap, the opening's height less a clearance
PD = 0.01                 # a shoji's thickness
STILE, RAIL = 0.011, 0.013       # (item 1109: 0.014, 0.016)
KUMI_W, KUMI_D = 0.0035, 0.005   # (item 1109: 0.005, 0.007)
KUMI_COLS, KUMI_ROWS = 3, 6       # (item 1109: 横繁, panes long and low; 3 by 4 it was)
N_RENJI = 13

# ---- the picture: 512 square; v bands: the dark sugi 0..0.48, the pale 0.5..0.96, the pull's black 0.97..1; u along the grain
N = 512
u, v = grid01(N)
warp = (fbm(N, 3, 2, 4) - 0.5) * 1.8 + (fbm(N, 8, 3, 3) - 0.5) * 0.5
lines = np.sin((v * 22 + warp) * 2 * np.pi) * 0.5 + 0.5
fine = np.sin((v * 71 + warp * 2.3) * 2 * np.pi) * 0.5 + 0.5
dark = mix((0.44, 0.29, 0.16), (0.3, 0.19, 0.1), smooth(0.5, 0.95, lines) * 0.7 + smooth(0.8, 1.0, fine) * 0.15) * (0.9 + 0.14 * fbm(N, 5, 3, 4))[..., None]
pale = mix((0.8, 0.63, 0.43), (0.66, 0.48, 0.3), smooth(0.55, 1.0, lines) * 0.6 + smooth(0.8, 1.0, fine) * 0.12) * (0.95 + 0.08 * fbm(N, 4, 12, 3))[..., None]
pic = np.where((v < 0.49)[..., None], dark, np.where((v < 0.965)[..., None], pale, np.array([0.05, 0.04, 0.035])))
WOOD = pbr("StoreWinWood", (1, 1, 1), tex=image("store_window_wood", np.clip(pic, 0, 1).astype(np.float32)), rough=0.55)
PAPER = pbr("StoreWinPaper", (0.95, 0.93, 0.88), rough=0.9)
BANDS = {"dark": (0.02, 0.47), "pale": (0.52, 0.94), "pull": (0.975, 0.995)}

parts = []
BARS = [0]


def bar(x, y, z, band, along, skip=()):
    """a box, x/y/z its (lo, hi) in three's frame, its picture's band; u along `along` ('y' or 'z', its length), v across it (its other
    size within a few cm of the band); the faces named in `skip` ('+x', '-x', ...) left off (against the wall, or never seen)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    v0, v1 = BANDS[band]
    lo = {"x": x[0], "y": y[0], "z": z[0]}
    corners = {}
    for i, xx in enumerate(x):
        for j, yy in enumerate(y):
            for k, zz in enumerate(z):
                corners[(i, j, k)] = bm.verts.new(P(xx, yy, zz))
    faces = {
        "+x": [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)], "-x": [(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)],
        "+y": [(0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)], "-y": [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)],
        "+z": [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)], "-z": [(0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)],
    }
    axes = {"x": 0, "y": 1, "z": 2}
    for name, ids in faces.items():
        if name in skip:
            continue
        f = bm.faces.new([corners[c] for c in ids])
        normal_axis = name[1]
        other = [a for a in ("x", "y", "z") if a != normal_axis]
        across = [a for a in other if a != along]
        across = across[0] if across else other[0]
        for loop, c in zip(f.loops, ids):
            pt = {"x": x[c[0]], "y": y[c[1]], "z": z[c[2]]}
            uu = (pt[along] - lo[along]) / 0.7 if along in other else (pt[other[0]] - lo[other[0]]) / 0.7
            vv = v0 + min(1.0, (pt[across] - lo[across]) / 0.06) * (v1 - v0)
            loop[uvl].uv = (uu + (0.137 * BARS[0]) % 0.25, vv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("bar")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("bar", me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(WOOD)
    BARS[0] += 1
    return o


def joined(objs, name):
    o = join(objs, name)
    for p in o.data.polygons:
        p.use_smooth = False
    return o


# ---- the frame: head and sill with their ears, the jambs between; nothing against the wall (x = 0)
frame = [
    # (the head (鴨居): its ears past the jambs, a little deeper than the jambs, its bottom the shoji's top track)
    bar((-FD - 0.004, 0.0), (H / 2 - FB, H / 2 + 0.004), (-W / 2 - EAR, W / 2 + EAR), "dark", "z", skip=("+x",)),
    # (the sill (敷居): its ears, as deep as the head (item 1109: no lip proud of it, no board under it), its top the tracks)
    bar((-FD - 0.004, 0.0), (-H / 2 - 0.004, -H / 2 + FB), (-W / 2 - EAR, W / 2 + EAR), "dark", "z", skip=("+x",)),
    # (the jambs)
    bar((-FD, 0.0), (-H / 2 + FB, H / 2 - FB), (-W / 2, -W / 2 + FB), "dark", "y", skip=("+x", "+y", "-y")),
    bar((-FD, 0.0), (-H / 2 + FB, H / 2 - FB), (W / 2 - FB, W / 2), "dark", "y", skip=("+x", "+y", "-y")),
]
parts.append(joined(frame, "StoreWinFrame"))

# ---- the lattice outside the shoji: upright square bars, head to sill, just off the wall's face
renji = []
for kk in range(N_RENJI):
    zc = -IW / 2 + IW * (kk + 0.5) / N_RENJI
    renji.append(bar((-0.009, -0.0012), (-IH / 2, IH / 2), (zc - 0.0045, zc + 0.0045), "dark", "y", skip=("+x", "+y", "-y")))
parts.append(joined(renji, "StoreWinRenji"))

# ---- a shoji, its outer face at x = 0 (the game sets it on a track): stiles, rails, the waist board under its rail, the lattice, the pull
x0, x1 = -PD, 0.0
sh = []
for s in (-1, 1):
    sh.append(bar((x0, x1), (-PH / 2, PH / 2), sorted((s * PW / 2, s * (PW / 2 - STILE))), "pale", "y", skip=("+y", "-y")))
sh.append(bar((x0, x1), (PH / 2 - RAIL, PH / 2), (-PW / 2 + STILE, PW / 2 - STILE), "pale", "z", skip=("+z", "-z")))
sh.append(bar((x0, x1), (-PH / 2, -PH / 2 + RAIL), (-PW / 2 + STILE, PW / 2 - STILE), "pale", "z", skip=("+z", "-z")))
# (the lattice over the paper between the rails, all of it (item 1093: no waist board): KUMI_COLS - 1 uprights, KUMI_ROWS - 1 cross bars, its
# panes wider than tall, as deep as KUMI_D from just inside the outer face)
p_lo, p_hi = -PH / 2 + RAIL, PH / 2 - RAIL
z_lo, z_hi = -PW / 2 + STILE, PW / 2 - STILE
for kk in range(1, KUMI_COLS):
    zc = z_lo + (z_hi - z_lo) * kk / KUMI_COLS
    sh.append(bar((-0.0015 - KUMI_D, -0.0015), (p_lo, p_hi), (zc - KUMI_W / 2, zc + KUMI_W / 2), "pale", "y", skip=("+y", "-y")))
for kk in range(1, KUMI_ROWS):
    yc = p_lo + (p_hi - p_lo) * kk / KUMI_ROWS
    sh.append(bar((-0.0015 - KUMI_D, -0.0015), (yc - KUMI_W / 2, yc + KUMI_W / 2), (z_lo, z_hi), "pale", "z", skip=("+z", "-z")))
# (the pull (引手): a small black plate let into the stile toward the middle at its middle's height, 0.4 mm proud of its face)
sh.append(bar((x0 - 0.0004, x0 + 0.001), (-0.013, 0.013), (PW / 2 - STILE + 0.004, PW / 2 - 0.004), "pull", "y", skip=("+x",)))
shoji_o = joined(sh, "StoreShoji")
parts.append(shoji_o)

# ---- its paper: just inside the outer face, over the lattice's opening
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
px = -0.0008
q = [bm.verts.new(P(px, yy, zz)) for yy, zz in ((p_lo, z_lo), (p_lo, z_hi), (p_hi, z_hi), (p_hi, z_lo))]
f = bm.faces.new(q)
for loop, (uu, vv) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
    loop[uvl].uv = (uu, vv)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("StoreShojiPaper")
bm.to_mesh(me)
bm.free()
paper = bpy.data.objects.new("StoreShojiPaper", me)
bpy.context.collection.objects.link(paper)
paper.data.materials.append(PAPER)
# (facing the room: -x in three's frame, so +x in Blender... its normal checked: toward the room)
nrm = paper.data.polygons[0].normal
if nrm.x > 0:
    paper.data.flip_normals()
parts.append(paper)

root = bpy.data.objects.new("StoreWindowWood", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
tris = 0
for o in parts:
    o.data.calc_loop_triangles()
    tris += len(o.data.loop_triangles)
    print("STOREWIN_PART", o.name, len(o.data.loop_triangles))
print("STOREWIN_TRIS", tris)
if PREVIEW:
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(-1.1, 0.12, 0.25)
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (P(0, 0, 0) - cam.location).to_track_quat("-Z", "Y")
    cam.data.lens = 50
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 3.0
    sun.rotation_euler = (0.9, -0.6, 0.4)
    bpy.context.collection.objects.link(sun)
    wd = bpy.data.worlds.new("W")
    wd.use_nodes = True
    wd.node_tree.nodes["Background"].inputs[0].default_value = (0.85, 0.82, 0.76, 1)
    bpy.context.scene.world = wd
    # (a shoji on each track for the preview: the far one at -z, the near one slid half over it)
    for zz, xx in ((-(IW / 4 - 0.006), -0.0102), (IW / 4 - 0.006 - 0.08, -0.0212)):
        for src in (shoji_o, paper):
            c = src.copy()
            c.data = src.data.copy()
            bpy.context.collection.objects.link(c)
            c.location = P(xx, 0, zz)
    shoji_o.hide_render = True
    paper.hide_render = True
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "storeWindow.glb"), os.path.join(PROJECT, "blender", "storewindow.blend"), PREVIEW)
print("STOREWIN_DONE", len(parts))
