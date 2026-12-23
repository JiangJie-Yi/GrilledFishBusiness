"""The stock room's rack for the water dispenser's spare bottles (item 1810, the owner's 「倉庫若有飲水機水桶，要實際畫上」; item 1820, the
owner's 「不會有人這樣架，請謹慎思考；需擺整齊」: it was hung on the back wall over the milk crates): a rack of its own standing on the floor
against a wall, two by two, the bottles lying in it with their necks to the room, the heavy ones low (the full ones go in the low two first),
as many as there are in stock (drawn by the game: decor/jugRack). Makes public/models/jugRack.glb, in the room's own metres (drawn at its own
size):

- "JugRack" (its back toward the wall at z 0, y up from the floor, its middle at x 0, the room toward +z): "RackFrame" (square steel tube: a
  post at each corner, two bars across under each tier's rails, front and back, a tie along each side under them; a shelf of sheet steel on
  the posts' tops, turned up at its back and its two ends, where the spare candles and the matches stand: decor in the game,
  dining/spareCandles), "RackRails" (two round rails a bottle lies between, one pair a place), "RackCaps" (a blue rubber cap on each rail's
  end, a rubber foot under each post)

Where the bottles lie (PLACES, their axis x and height) is game/stock/jugRack.ts's too: the same numbers there.
Low-poly (docs/MODELING.md): boxes and six-sided rails, their ends quads, no fans; the ends of bars inside the posts left off.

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
# (item 1877: a tenth bigger, the dispenser drawn so)
BOTTLE_R = 0.1183
# (where they lie: the axis's x, its height; the low two first, the two over them)
PLACES = [(-0.13, 0.158), (0.13, 0.158), (-0.13, 0.43), (0.13, 0.43)]
RAIL_R, RAIL_X, RAIL_Z = 0.008, 0.05, (0.012, 0.258)
CAP_R, CAP_Z = 0.0105, (0.250, 0.272)
# (a rail's middle under a bottle's axis: its ribs on the caps, the rails a hair under it)
DROP = math.sqrt((BOTTLE_R + CAP_R + 0.0003) ** 2 - RAIL_X ** 2)
TUBE = 0.016
BACK_Z, FRONT_Z = (0.030, 0.046), (0.222, 0.238)
# (its posts: square tube, 1.1 cm outside the bottles' sides (2.3 between two of them); up to the shelf; their rubber feet)
POST_X, POST, FOOT_H = 0.262, 0.018, 0.008
# (the shelf on top: its top's height (dining/spareCandles' SHELF: the same), its sheet's thickness, how far it reaches each way, its
# turned-up lip's height and thickness)
SHELF_Y, SHEET, SHELF_X, SHELF_Z, LIP_H, LIP_T = 0.591, 0.008, 0.272, (0.008, 0.252), 0.022, 0.006
POST_TOP = SHELF_Y - SHEET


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
mids = [(z[0] + z[1]) / 2 for z in (BACK_Z, FRONT_Z)]
# ---- the four posts on their feet
for sd in (-1, 1):
    x0, x1 = sd * POST_X - POST / 2, sd * POST_X + POST / 2
    for zc in mids:
        box(frame, x0, x1, FOOT_H, POST_TOP, zc - POST / 2, zc + POST / 2, ("y0",))
        box(caps, x0 - 0.003, x1 + 0.003, 0.0, FOOT_H, zc - POST / 2 - 0.003, zc + POST / 2 + 0.003)
inner = POST_X - POST / 2 - 0.001
bars = []
# ---- each tier: the bars across under its rails (front and back, their ends in the posts), a tie along each side between the posts
for py in sorted({py for _, py in PLACES}):
    bar1 = py - DROP - RAIL_R + 0.001
    bar0 = bar1 - TUBE
    bars.append((round(bar0, 4), round(bar1, 4)))
    for z in (BACK_Z, FRONT_Z):
        box(frame, -inner, inner, bar0, bar1, z[0], z[1], ("x0", "x1"))
    for sd in (-1, 1):
        box(frame, sd * POST_X - 0.007, sd * POST_X + 0.007, bar0 + 0.001, bar1 - 0.001, mids[0] + POST / 2 - 0.001, mids[1] - POST / 2 + 0.001, ("z0", "z1"))
# ---- the shelf on the posts' tops, turned up at its back and its two ends (its front open, to take things off it)
box(frame, -SHELF_X, SHELF_X, SHELF_Y - SHEET, SHELF_Y, SHELF_Z[0], SHELF_Z[1])
box(frame, -SHELF_X, SHELF_X, SHELF_Y, SHELF_Y + LIP_H, SHELF_Z[0], SHELF_Z[0] + LIP_T, ("y0",))
for sd in (-1, 1):
    x0, x1 = sorted((sd * SHELF_X, sd * (SHELF_X - LIP_T)))
    box(frame, x0, x1, SHELF_Y, SHELF_Y + LIP_H, SHELF_Z[0] + LIP_T, SHELF_Z[1], ("y0", "z0"))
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
print("JUGRACK shelf", SHELF_Y, "bars", bars, "bottles' lowest", [round(py - BOTTLE_R, 4) for _, py in PLACES], "rails", [round(py - DROP, 4) for _, py in PLACES])
if PREVIEW:
    target = P(0.0, 0.3, 0.12)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.7, 0.9, 1.2)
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
