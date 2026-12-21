"""The stock room's rack for the water dispenser's spare bottles (item 1810, the owner's 「倉庫若有飲水機水桶，要實際畫上」): on its back wall
over the milk crates, its foot off the floor (there's none free there), the bottles lying in it with their necks to the room, as many as
there are in stock (drawn by the game: decor/jugRack). Makes public/models/jugRack.glb, in the room's own metres (drawn at its own size):

- "JugRack" (its back on the wall at z 0, y up from the floor, its middle at x 0, the room toward +z): "RackFrame" (square steel tube: a strip
  on the wall at each end, an arm out from it on a strut, two bars across; under it to the right, over the lower crate, a short second tier
  hung from the bars), "RackRails" (two round rails a bottle lies between, one pair a place), "RackCaps" (a blue rubber cap on each rail's end)

Where the bottles lie (PLACES, their axis x and height) is game/stock/jugRack.ts's too: the same numbers there.
Low-poly (docs/MODELING.md): boxes and six-sided rails, their ends quads, no fans; the faces against the wall left off.

Run:
    blender -b --factory-startup --python blender/jugrack.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

# (a bottle as the room has it: blender/waterbottle.py's at the dispenser's size, its widest ribs' radius)
BOTTLE_R = 0.10755
# (where they lie: the axis's x, its height; three over, one under)
PLACES = [(-0.265, 0.845), (0.0, 0.845), (0.265, 0.845), (0.1425, 0.58)]
RAIL_R, RAIL_X, RAIL_Z = 0.008, 0.05, (0.012, 0.258)
CAP_R, CAP_Z = 0.0105, (0.250, 0.272)
# (a rail's middle under a bottle's axis: its ribs on the caps, the rails a hair under it)
DROP = math.sqrt((BOTTLE_R + CAP_R + 0.0003) ** 2 - RAIL_X ** 2)
TUBE = 0.016
BACK_Z, FRONT_Z = (0.030, 0.046), (0.222, 0.238)
END_X = 0.372


def P(x, y, z):
    """three's frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def box(bm, x0, x1, y0, y1, z0, z1, skip=()):
    """a box (three's frame) without the faces named in `skip` (x0, x1, y0, y1, z0, z1)"""
    v = [bm.verts.new(P(x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    for name, q in (("x0", (0, 1, 3, 2)), ("x1", (4, 6, 7, 5)), ("y0", (0, 4, 5, 1)), ("y1", (2, 3, 7, 6)), ("z0", (0, 2, 6, 4)), ("z1", (1, 5, 7, 3))):
        if name not in skip:
            bm.faces.new([v[k] for k in q])


def strut(bm, x0, x1, a, b, t):
    """a flat bar between two points (y, z) in the plane across the wall, `t` thick, its ends inside what they meet: left open"""
    dy, dz = b[0] - a[0], b[1] - a[1]
    ln = math.hypot(dy, dz)
    ny, nz = -dz / ln * t / 2, dy / ln * t / 2
    ring = lambda p: [bm.verts.new(P(x, p[0] + s * ny, p[1] + s * nz)) for x, s in ((x0, -1), (x1, -1), (x1, 1), (x0, 1))]
    r0, r1 = ring(a), ring(b)
    for i in range(4):
        bm.faces.new((r0[i], r0[(i + 1) % 4], r1[(i + 1) % 4], r1[i]))


def rod(bm, x, y, z0, z1, r, n=6, front=False):
    """a round bar out from the wall, `n` round; its front end shut with two quads if it's seen"""
    rings = [[bm.verts.new(P(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z)) for i in range(n)] for z in (z0, z1)]
    for i in range(n):
        f = bm.faces.new((rings[0][i], rings[0][(i + 1) % n], rings[1][(i + 1) % n], rings[1][i]))
        f.smooth = True
    if front:
        bm.faces.new((rings[1][0], rings[1][1], rings[1][2], rings[1][3]))
        bm.faces.new((rings[1][3], rings[1][4], rings[1][5], rings[1][0]))


def link(name, bm, mat):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


reset = globals().get("clear_scene") or globals().get("reset_scene")
if reset:
    reset()
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
STEEL = pbr("RackSteel", (0.62, 0.67, 0.71), rough=0.45, metal=0.0)
RUBBER = pbr("RackCap", (0.05, 0.19, 0.46), rough=0.6, metal=0.0)

frame = bmesh.new()
rails = bmesh.new()
caps = bmesh.new()
top_y, low_y = PLACES[0][1], PLACES[3][1]
rail_top, rail_low = top_y - DROP, low_y - DROP
# ---- the three over: the bars across under the rails, an arm at each end on the wall's strip and its strut
bar1 = rail_top - RAIL_R + 0.001
bar0 = bar1 - TUBE
for z in (BACK_Z, FRONT_Z):
    box(frame, -0.39, 0.39, bar0, bar1, z[0], z[1])
for sd in (-1, 1):
    x0, x1 = sorted((sd * END_X - 0.009, sd * END_X + 0.009))
    # (the strip on the wall, its back left off)
    box(frame, x0 - 0.004, x1 + 0.004, 0.555, 0.80, 0.001, 0.013, ("z0",))
    # (the arm: 2 mm up into the bars, its back end in the strip)
    box(frame, x0, x1, bar0 - 0.016, bar0 + 0.002, 0.010, 0.252, ("z0",))
    strut(frame, x0 + 0.002, x1 - 0.002, (0.585, 0.008), (bar0 - 0.010, 0.215), 0.010)
# ---- the one under, over the lower crate: hung from the bars by four posts, bars across its foot
lx = PLACES[3][0]
low1 = rail_low - RAIL_R + 0.001
low0 = low1 - TUBE
for z in (BACK_Z, FRONT_Z):
    for sd in (-1, 1):
        x = lx + sd * 0.1305
        box(frame, x - 0.0075, x + 0.0075, low0 + 0.003, bar0 + 0.002, z[0] + 0.0005, z[1] - 0.0005, ("y0", "y1"))
    box(frame, lx - 0.1425, lx + 0.1425, low0, low1, z[0], z[1])
for sd in (-1, 1):
    x = lx + sd * 0.1305
    box(frame, x - 0.0065, x + 0.0065, low0 + 0.002, low1 - 0.002, BACK_Z[1] - 0.004, FRONT_Z[0] + 0.004, ("z0", "z1"))
# ---- the rails, two a place, and their caps
for (px, py) in PLACES:
    for sd in (-1, 1):
        rod(rails, px + sd * RAIL_X, py - DROP, RAIL_Z[0], RAIL_Z[1], RAIL_R)
        rod(caps, px + sd * RAIL_X, py - DROP, CAP_Z[0], CAP_Z[1], CAP_R, front=True)
objs = [link("RackFrame", frame, STEEL), link("RackRails", rails, STEEL), link("RackCaps", caps, RUBBER)]
root = bpy.data.objects.new("JugRack", None)
bpy.context.collection.objects.link(root)
for o in objs:
    o.parent = root
tri = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs}
print("JUGRACK_TRIS", sum(tri.values()), tri)
print("JUGRACK rail", round(rail_top, 4), round(rail_low, 4), "bars", round(bar0, 4), round(bar1, 4), round(low0, 4), round(low1, 4),
      "bottle foot-most", round(top_y - BOTTLE_R, 4), round(low_y - BOTTLE_R, 4))
if PREVIEW:
    target = P(0.0, 0.66, 0.1)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.55, 1.15, 1.25)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3
    bpy.context.collection.objects.link(lt)
    lt.location = P(1, 2, 2)
    lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.3, 0.3, 0.32)
    bpy.context.scene.world = world
    sc = bpy.context.scene
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = engine
            break
        except TypeError:
            continue
    sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath = 960, 640, PREVIEW
    bpy.ops.render.render(write_still=True)
export_dish(root, objs + [root], os.path.join(PROJECT, "public", "models", "jugRack.glb"), os.path.join(PROJECT, "blender", "jugrack.blend"), None)
print("JUGRACK_DONE")
