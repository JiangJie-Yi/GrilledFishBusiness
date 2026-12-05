"""The stock room's window: a 下地窓 (item 1176, the owner's 「有沒有其它樣式可套」 on the shoji window of items 1065 to 1109: four times it was a
wooden frame, a shoji or two and upright bars outside, and still not it). The window of a tea room's earthen wall: no frame at all, the
plaster left open where the wall's own lattice shows, its edge rounded into the opening (塗り回し); the lattice of the wall's insides, thin
bamboo upright and reeds across, uneven, bound with vine where they cross; inside, a shoji hung on two bent nails (掛障子 on 折釘), which is
how it's opened: lifted off and hung on the two nails beside it. Its parts (storeWindow.glb, node "StoreWindowWood"):
- StoreWinRim: the plaster's lip round the opening, from the opening's edge (just off the wall's face) up and over a rounded crest and down
  again onto the wall (the game colours it as the wall's plaster, by height, and its outer edge's normals as the wall's, so it melts into it:
  the wall is one face, nothing cut through it, so the opening's depth is the lip's height);
- StoreWinLattice: the bamboo (細竹) upright in front, the reeds (葭) across behind them, their ends tucked under the lip; the vine ties (藤)
  an X over a few of the crossings; the four bent nails (折釘) over it and beside it, out of the plaster and turned up at their ends;
- StoreShoji: the hanging shoji (掛障子), its outer face at x = 0 (the game hangs it): a frame of pale sugi, the lattice (組子) four by
  three, two iron eyes on its top rail that hang on the nails;
- StoreShojiPaper: its paper on its outer face (the game's picture of the day's light through it, the lattice's shadow on it).
One picture for the bamboo, the reeds, the vine, the iron and the pale sugi, in bands. In the game's frame (three's): x the wall's normal,
the room toward -x; y up; z along the wall; the opening's middle on the wall's face at the origin.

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
seed(1176)


def P(x, y, z):
    """three's frame (y up) into Blender's (z up)"""
    return Vector((x, -z, y))


# ---- its measures (storeRoom.tsx keeps the same: WIN_OW, WIN_OH, the shoji's, the canes' places for their shadows on the paper)
OW, OH = 0.58, 0.30       # the opening in the plaster, along the wall and up
R = 0.035                 # its corners' round
CORNER_SEG = 4
# (the lip's section from the opening's edge outward: (how far out, its depth: - toward the room); up the opening's side, over the crest, down
# onto the wall a hair off its face)
LIP = [(0.0, -0.001), (0.0, -0.017), (0.006, -0.028), (0.018, -0.030), (0.040, -0.018), (0.064, -0.0015)]
# (the bamboo upright: along the wall, its thickness; uneven, two in pairs; the reeds across: up the wall, their thickness)
CANES_V = [(-0.216, 0.010), (-0.2, 0.009), (-0.07, 0.010), (0.058, 0.010), (0.073, 0.009), (0.19, 0.010)]
CANES_H = [(-0.085, 0.007), (0.012, 0.007), (0.098, 0.007)]
# (the vine's X over these crossings: along, up)
TIES = [(-0.208, -0.085), (-0.208, 0.098), (-0.07, 0.012), (0.0655, -0.085), (0.0655, 0.098), (0.19, 0.012)]
SW, SH = OW + 0.06, OH + 0.06   # the hanging shoji
SD = 0.012                      # its thickness
STILE, RAIL = 0.013, 0.015
KUMI_W, KUMI_D = 0.004, 0.006
KUMI_COLS, KUMI_ROWS = 4, 3
SLIDE = SW + 0.05               # how far along it hangs aside, open (the game's WIN_ASIDE)
SX = -0.036                     # its outer face's depth, hung (the game's WIN_HANG_X)
NAIL_IN = 0.07                  # its eyes (and the nails) in from its ends
NAIL_Y = SH / 2 + 0.014         # the nails' shanks' middle: the eyes' bars rest on them
NAIL_OUT = 0.054                # how far they stand out of the wall

# ---- the picture: 512 square; v bands, u along the length
N = 512
u, v = grid01(N)
BANDS = {"bamboo": (0.02, 0.18), "reed": (0.22, 0.36), "vine": (0.40, 0.46), "iron": (0.50, 0.54), "pale": (0.60, 0.96)}
grain = (fbm(N, 3, 2, 4) - 0.5) * 1.6
# (aged bamboo: a dull straw brown, fine lines along it, a node (節) every 13 cm: a dark ring and a pale ridge by it)
along = u * 0.7
node = np.abs(((along / 0.13) % 1.0) - 0.5) * 2          # 1 at a node, 0 between
bamboo = mix((0.6, 0.5, 0.3), (0.47, 0.37, 0.21), smooth(0.4, 1.0, np.sin((v * 90 + grain) * 2 * np.pi) * 0.5 + 0.5) * 0.35)
bamboo = mix(bamboo, (0.3, 0.22, 0.12), smooth(0.975, 0.995, node))
bamboo = mix(bamboo, (0.72, 0.62, 0.42), smooth(0.93, 0.965, node) * (1 - smooth(0.975, 0.99, node)) * 0.6)
bamboo = bamboo * (0.92 + 0.12 * fbm(N, 6, 4, 3))[..., None]
reed = mix((0.76, 0.66, 0.45), (0.6, 0.5, 0.32), smooth(0.5, 1.0, np.sin((v * 140 + grain * 0.6) * 2 * np.pi) * 0.5 + 0.5) * 0.5)
reed = reed * (0.94 + 0.1 * fbm(N, 8, 3, 3))[..., None]
vine = mix((0.27, 0.17, 0.09), (0.16, 0.1, 0.05), smooth(0.4, 0.9, np.sin((u * 60 + v * 60) * 2 * np.pi) * 0.5 + 0.5))
iron = np.broadcast_to(np.array([0.11, 0.095, 0.085], np.float32), (N, N, 3))
lines = np.sin((v * 22 + grain) * 2 * np.pi) * 0.5 + 0.5
fine = np.sin((v * 71 + grain * 2.3) * 2 * np.pi) * 0.5 + 0.5
pale = mix((0.8, 0.63, 0.43), (0.66, 0.48, 0.3), smooth(0.55, 1.0, lines) * 0.6 + smooth(0.8, 1.0, fine) * 0.12) * (0.95 + 0.08 * fbm(N, 4, 12, 3))[..., None]
pic = np.where((v < 0.2)[..., None], bamboo, np.where((v < 0.38)[..., None], reed, np.where((v < 0.48)[..., None], vine,
      np.where((v < 0.57)[..., None], iron, pale))))
WOOD = pbr("StoreWinWood", (1, 1, 1), tex=image("store_window_wood", np.clip(pic, 0, 1).astype(np.float32)), rough=0.6)
PLASTER = pbr("StoreWinPlaster", (0.92, 0.87, 0.77), rough=0.95)
PAPER = pbr("StoreWinPaper", (0.95, 0.93, 0.88), rough=0.9)

parts = []
BARS = [0]


def orient(f, ref):
    """a face turned to face along `ref` (Blender's frame), if it faced against it"""
    f.normal_update()
    if f.normal.dot(ref) < 0:
        f.normal_flip()


def mesh_of(bm, name, mat, smooth_faces=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = smooth_faces
    return o


def bar(x, y, z, band, along, skip=()):
    """a box, x/y/z its (lo, hi) in three's frame, its picture's band; u along `along` ('x', 'y' or 'z', its length), v across it; the faces
    named in `skip` ('+x', '-x', ...) left off (against the wall, or never seen)"""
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
    for name, ids in faces.items():
        if name in skip:
            continue
        f = bm.faces.new([corners[c] for c in ids])
        orient(f, f.calc_center_median() - P((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2))
        other = [a for a in ("x", "y", "z") if a != name[1]]
        across = [a for a in other if a != along]
        across = across[0] if across else other[0]
        for loop, c in zip(f.loops, ids):
            pt = {"x": x[c[0]], "y": y[c[1]], "z": z[c[2]]}
            uu = (pt[along] - lo[along]) / 0.7 if along in other else (pt[other[0]] - lo[other[0]]) / 0.7
            vv = v0 + min(1.0, (pt[across] - lo[across]) / 0.06) * (v1 - v0)
            loop[uvl].uv = (uu + (0.137 * BARS[0]) % 0.25, vv)
    BARS[0] += 1
    return mesh_of(bm, "bar", WOOD)


def cane(axis, a, b, c_other, x_mid, d, sides, band):
    """a cane: a prism of `sides` round, `d` thick, along `axis` ('y' upright, 'z' across) from a to b, its middle at `c_other` (the other of
    y/z) and x_mid deep; no ends (they're under the lip). u along it (a random start), v round it across the band"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    v0, v1 = BANDS[band]
    r = d / 2
    off = float(rng.uniform(0, 1))
    rings = []
    for t in (a, b):
        ring = []
        for k in range(sides):
            ang = 2 * math.pi * k / sides
            dx, dc = math.cos(ang) * r, math.sin(ang) * r
            if axis == "y":
                ring.append(bm.verts.new(P(x_mid + dx, t, c_other + dc)))
            else:
                ring.append(bm.verts.new(P(x_mid + dx, c_other + dc, t)))
        rings.append(ring)
    for k in range(sides):
        k2 = (k + 1) % sides
        f = bm.faces.new([rings[0][k], rings[0][k2], rings[1][k2], rings[1][k]])
        c = f.calc_center_median()
        on_axis = P(x_mid, (a + b) / 2, c_other) if axis == "y" else P(x_mid, c_other, (a + b) / 2)
        ref = c - on_axis
        ref[2 if axis == "y" else 1] = 0.0
        orient(f, ref)
        for loop, (ti, kk) in zip(f.loops, ((0, k), (0, k + 1), (1, k + 1), (1, k))):
            loop[uvl].uv = (off + (0 if ti == 0 else (b - a) / 0.7), v0 + (v1 - v0) * kk / sides)
    return mesh_of(bm, "cane", WOOD, smooth_faces=True)


# ---- the plaster's lip round the opening: the rounded rectangle's edge (corners CORNER_SEG each), each point carried out along its normal
path = []
A, B = OW / 2, OH / 2
for (cz, cy, a0) in ((A - R, B - R, 0.0), (-(A - R), B - R, 90.0), (-(A - R), -(B - R), 180.0), (A - R, -(B - R), 270.0)):
    for k in range(CORNER_SEG + 1):
        ang = math.radians(a0 + 90.0 * k / CORNER_SEG)
        nz, ny = math.cos(ang), math.sin(ang)
        path.append((cz + nz * R, cy + ny * R, nz, ny))
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
grid = [[bm.verts.new(P(x, py + ny * d, pz + nz * d)) for (d, x) in LIP] for (pz, py, nz, ny) in path]
n = len(path)
for i in range(n):
    i2 = (i + 1) % n
    for j in range(len(LIP) - 1):
        f = bm.faces.new([grid[i][j], grid[i2][j], grid[i2][j + 1], grid[i][j + 1]])
        (d0, xa), (d1, xb) = LIP[j], LIP[j + 1]
        nd, nx = (xb - xa), -(d1 - d0)
        pz, py, nz, ny = path[i]
        orient(f, P(nx, nd * ny, nd * nz))
        for loop, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
            loop[uvl].uv = (ii / n, jj / (len(LIP) - 1))
rim = mesh_of(bm, "StoreWinRim", PLASTER, smooth_faces=True)
parts.append(rim)

# ---- the lattice: the bamboo upright in front, the reeds across behind them, their ends under the lip; the vine's X over a few crossings
lat = []
HX = -0.001 - 0.0035                      # the reeds' middle depth: just off the sky behind them
VX = HX - 0.0035 - 0.005                  # the bamboo's, in front of the reeds
for (zc, d) in CANES_V:
    lat.append(cane("y", -B - 0.012, B + 0.012, zc, VX, d, 6, "bamboo"))
for (yc, d) in CANES_H:
    lat.append(cane("z", -A - 0.012, A + 0.012, yc, HX, d, 5, "reed"))
for (zc, yc) in TIES:
    # (two strands crossed over the crossing: boxes turned a quarter round each way, in front of the bamboo)
    for s in (-1, 1):
        o = bar((VX - 0.0068, VX - 0.004), (-0.0015, 0.0015), (-0.013, 0.013), "vine", "z", skip=("+z", "-z"))
        o.rotation_mode = "XYZ"
        o.rotation_euler = (math.radians(45 * s), 0, 0)
        o.location = P(0, yc, zc)
        lat.append(o)
# (the bent nails (折釘): two over the opening where the shoji hangs, two beside it where it hangs aside; each a shank out of the plaster
# and its end turned up)
for zc in (-(SW / 2 - NAIL_IN), SW / 2 - NAIL_IN, -SLIDE - (SW / 2 - NAIL_IN), -SLIDE + (SW / 2 - NAIL_IN)):
    lat.append(bar((-NAIL_OUT, 0.0), (NAIL_Y - 0.002, NAIL_Y + 0.002), (zc - 0.002, zc + 0.002), "iron", "x", skip=("+x",)))
    # (turned up only a little: lifted 8 mm off them, the shoji's eyes clear the turn as it's drawn off toward the room (the game's path))
    lat.append(bar((-NAIL_OUT, -NAIL_OUT + 0.004), (NAIL_Y + 0.002, NAIL_Y + 0.006), (zc - 0.002, zc + 0.002), "iron", "y", skip=("-y",)))
for o in lat:
    bpy.context.view_layer.update()
lattice = join(lat, "StoreWinLattice")
parts.append(lattice)

# ---- the shoji, its outer face at x = 0 (the game hangs it at SX): stiles, rails, the lattice four by three, two iron eyes on its top
x0, x1 = -SD, 0.0
sh = []
for s in (-1, 1):
    sh.append(bar((x0, x1), (-SH / 2, SH / 2), sorted((s * SW / 2, s * (SW / 2 - STILE))), "pale", "y", skip=()))
sh.append(bar((x0, x1), (SH / 2 - RAIL, SH / 2), (-SW / 2 + STILE, SW / 2 - STILE), "pale", "z", skip=("+z", "-z")))
sh.append(bar((x0, x1), (-SH / 2, -SH / 2 + RAIL), (-SW / 2 + STILE, SW / 2 - STILE), "pale", "z", skip=("+z", "-z")))
p_lo, p_hi = -SH / 2 + RAIL, SH / 2 - RAIL
z_lo, z_hi = -SW / 2 + STILE, SW / 2 - STILE
for kk in range(1, KUMI_COLS):
    zc = z_lo + (z_hi - z_lo) * kk / KUMI_COLS
    sh.append(bar((-0.0015 - KUMI_D, -0.0015), (p_lo, p_hi), (zc - KUMI_W / 2, zc + KUMI_W / 2), "pale", "y", skip=("+y", "-y")))
for kk in range(1, KUMI_ROWS):
    yc = p_lo + (p_hi - p_lo) * kk / KUMI_ROWS
    sh.append(bar((-0.0015 - KUMI_D, -0.0015), (yc - KUMI_W / 2, yc + KUMI_W / 2), (z_lo, z_hi), "pale", "z", skip=("+z", "-z")))
# (its eyes: a small iron loop standing on the top rail where each nail takes it, the nail's shank through it)
for zc in (-(SW / 2 - NAIL_IN), SW / 2 - NAIL_IN):
    for s in (-1, 1):
        sh.append(bar((-SD / 2 - 0.0012, -SD / 2 + 0.0012), (SH / 2, SH / 2 + 0.019), sorted((zc + s * 0.004, zc + s * 0.0062)), "iron", "y", skip=("-y",)))
    sh.append(bar((-SD / 2 - 0.0012, -SD / 2 + 0.0012), (SH / 2 + 0.016, SH / 2 + 0.019), (zc - 0.004, zc + 0.004), "iron", "z", skip=("+z", "-z")))
shoji_o = join(sh, "StoreShoji")
for p in shoji_o.data.polygons:
    p.use_smooth = False
parts.append(shoji_o)

# ---- its paper: on its outer face, over the lattice's opening
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
px = -0.0008
q = [bm.verts.new(P(px, yy, zz)) for yy, zz in ((p_lo, z_lo), (p_lo, z_hi), (p_hi, z_hi), (p_hi, z_lo))]
f = bm.faces.new(q)
for loop, (uu, vv) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
    loop[uvl].uv = (uu, vv)
orient(f, P(-1, 0, 0))
paper = mesh_of(bm, "StoreShojiPaper", PAPER)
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
    cam.location = P(-1.3, 0.15, -0.35)
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (P(0, 0, -0.3) - cam.location).to_track_quat("-Z", "Y")
    cam.data.lens = 40
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 3.0
    sun.rotation_euler = (0.9, -0.6, 0.4)
    bpy.context.collection.objects.link(sun)
    wd = bpy.data.worlds.new("W")
    wd.use_nodes = True
    wd.node_tree.nodes["Background"].inputs[0].default_value = (0.85, 0.82, 0.76, 1)
    bpy.context.scene.world = wd
    # (the wall behind, and the shoji hung aside for the preview)
    bpy.ops.mesh.primitive_plane_add(size=1)
    wall = bpy.context.active_object
    wall.scale = (2.4, 1.0, 1.0)
    wall.rotation_euler = (math.radians(90), 0, math.radians(90))
    wall.location = P(0.0005, 0, -0.4)
    wall.data.materials.append(PLASTER)
    for src in (shoji_o, paper):
        c = src.copy()
        c.data = src.data.copy()
        bpy.context.collection.objects.link(c)
        c.location = P(SX, 0, -SLIDE)
    shoji_o.hide_render = True
    paper.hide_render = True
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "storeWindow.glb"), os.path.join(PROJECT, "blender", "storewindow.blend"), PREVIEW)
print("STOREWIN_DONE", len(parts))
