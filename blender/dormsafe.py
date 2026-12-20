"""The safe upstairs (item 1639, the owner's 「下班後老闆會把錢都收走不會留...都會把錢拿到2樓保險箱儲(紅框位置)」): a small floor safe (金庫) in the
owner's room, in the corner of the back wall between the chest of drawers and the window (blender/dorm.py: the chest x -1.78..-1.22 against
the back wall, the window from x -1.15 over its sill at 0.745), under the window's left end, its back off the wall and its side off the chest.

Built in the room's own frame (dorm.py's: y up, the back wall's face at z = -1.35, the mats' top at 0.055), as the room is, so it stands where
it's drawn with no placing in the game (rooms/DormRoom adds it to the room as it does the wastebasket).

A real one's size: 42 cm wide, 37 deep, 50 tall (a 50 kg household safe); a dark green-grey steel body, its edges rounded, on a black plinth;
its door a panel standing proud of the front, a chrome dial and a lever handle on it, a keyhole's brass plate under the dial.

Nodes: "DormSafe" (the body, the plinth and, behind the door, the dark of its inside and a shelf's edge: one mesh, its parts each its own
material); "DormSafeDoor" under the root (the door's panel, the keyhole's plate and the handle), its origin on its hinge (its left edge, at its
front), so the game swings it open about y; "DormSafeDial" under the door, its origin at the dial's middle, so the game turns it about z
(item 1639: the owner putting the night's money in, rooms/DormRoom).

Run:
    blender -b --factory-startup --python blender/dormsafe.py -- <project path> [preview.png]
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
bpy.ops.wm.read_factory_settings(use_empty=True)


def P(x, y, z):
    """the game's frame into Blender's"""
    return Vector((x, -z, y))


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# ---------------------------------------------------------------- where (the room's frame, metres)
Z0 = -1.35                       # the back wall's face (dorm.py's Z0)
FLOOR = 0.055                    # the mats' top
X0, X1 = -1.18, -0.76            # 4 cm off the chest (its right side x -1.22), under the window's left end
ZB, ZF = Z0 + 0.03, Z0 + 0.40    # its back 3 cm off the wall (clear of the skirting's 1.2 cm), its front
PLINTH = 0.03                    # the black plinth under it
Y0, Y1 = FLOOR + PLINTH, FLOOR + 0.50   # the body (its top 19 cm under the window's sill)
R = 0.018                        # the body's edges rounded

M = {
    "steel": pbr("DormSafeSteel", lin("#3f4d46"), rough=0.45, metal=0.3),
    "door": pbr("DormSafeDoor", lin("#46564e"), rough=0.4, metal=0.3),
    "plinth": pbr("DormSafePlinth", lin("#1d1f1e"), rough=0.6),
    "chrome": pbr("DormSafeChrome", lin("#c9ccc8"), rough=0.25, metal=0.8),
    "brass": pbr("DormSafeBrass", lin("#b8913e"), rough=0.35, metal=0.7),
    "dark": pbr("DormSafeDark", lin("#141414"), rough=0.7),
}
MATS = list(M.values())
MI = {k: i for i, k in enumerate(M)}

bm = bmesh.new()


def box(lo, hi, mat):
    """an axis-aligned box from lo to hi (the game's frame), its faces its material"""
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    v = [bm.verts.new(P(x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        face = bm.faces.new([v[i] for i in f])
        face.material_index = MI[mat]
    return v


def disc(cx, cy, z0, z1, r, segs, mat, cap_mat=None):
    """a round on the front (+z), its axis along z: its side and its face (laddered), from z0 out to z1"""
    rings = [[bm.verts.new(P(cx + r * math.cos(2 * math.pi * j / segs), cy + r * math.sin(2 * math.pi * j / segs), z)) for j in range(segs)]
             for z in (z0, z1)]
    for j in range(segs):
        f = bm.faces.new((rings[0][j], rings[0][(j + 1) % segs], rings[1][(j + 1) % segs], rings[1][j]))
        f.material_index = MI[mat]
    for f in ladder_fill(bm, rings[1]):
        f.material_index = MI[cap_mat or mat]
    return rings


# (the body: rounded on its upright edges and its top's, by a bevel on it alone)
body = bmesh.new()
bm_main = bm
bm = body
box((X0, Y0, ZB), (X1, Y1, ZF), "steel")
bm = bm_main
me_b = bpy.data.meshes.new("DormSafeBody")
body.to_mesh(me_b)
body.free()
ob_b = bpy.data.objects.new("DormSafeBody", me_b)
bpy.context.collection.objects.link(ob_b)
for m in MATS:
    me_b.materials.append(m)
bv = ob_b.modifiers.new("round", "BEVEL")
bv.width = R
bv.segments = 2
bv.limit_method = "ANGLE"
bpy.context.view_layer.objects.active = ob_b
bpy.ops.object.modifier_apply(modifier="round")

# (the plinth, 1.5 cm in all round, from the mats up into the body's underside)
box((X0 + 0.015, FLOOR + 0.0005, ZB + 0.015), (X1 - 0.015, Y0 + 0.004, ZF - 0.015), "plinth")
# (the door: a panel 4.5 cm in from the body's front edges, standing 1.2 cm proud of it (its back 4 mm into the body, closed))
DX0, DX1, DY0, DY1 = X0 + 0.045, X1 - 0.045, Y0 + 0.045, Y1 - 0.045
FZ = ZF + 0.012
# (behind it, seen only with it open: its inside's dark, 1.2 cm in from the door's edges, 2 mm proud of the body's front (inside the closed
# door's 1.6 cm, so never seen through it), and the edge of a shelf across it at two thirds up)
box((DX0 + 0.012, DY0 + 0.012, ZF - 0.002), (DX1 - 0.012, DY1 - 0.012, ZF + 0.002), "dark")
SH = DY0 + (DY1 - DY0) * 0.6
box((DX0 + 0.012, SH - 0.006, ZF + 0.002), (DX1 - 0.012, SH + 0.006, ZF + 0.005), "steel")

me = bpy.data.meshes.new("DormSafeParts")
bm.to_mesh(me)
bm.free()
ob = bpy.data.objects.new("DormSafeParts", me)
bpy.context.collection.objects.link(ob)
for m in MATS:
    me.materials.append(m)

# (the body's: one mesh, its parts each its own material)
bpy.ops.object.select_all(action="DESELECT")
ob.select_set(True)
ob_b.select_set(True)
bpy.context.view_layer.objects.active = ob_b
bpy.ops.object.join()
safe = bpy.context.view_layer.objects.active
safe.name = "DormSafe"
safe.data.name = "DormSafe"
bpy.ops.object.shade_flat()


def part(name, build, origin):
    """a part of its own: `build` draws it into a fresh bmesh (the game's frame), its origin moved to `origin` (the game's frame)"""
    global bm
    keep, bm = bm, bmesh.new()
    build()
    me_p = bpy.data.meshes.new(name)
    bm.to_mesh(me_p)
    bm.free()
    bm = keep
    o = P(*origin)
    for v in me_p.vertices:
        v.co -= o
    obj = bpy.data.objects.new(name, me_p)
    bpy.context.collection.objects.link(obj)
    for m in MATS:
        me_p.materials.append(m)
    obj.location = o
    return obj


MX, DY = (X0 + X1) / 2, DY1 - 0.11
KY = DY - 0.1
HX, HY = DX1 - 0.06, KY
HINGE = (DX0, (DY0 + DY1) / 2, FZ)


def door_parts():
    box((DX0, DY0, ZF - 0.004), (DX1, DY1, FZ), "door")
    # (the keyhole's brass plate under the dial, its slot dark)
    box((MX - 0.018, KY - 0.028, FZ - 0.002), (MX + 0.018, KY + 0.028, FZ + 0.004), "brass")
    box((MX - 0.003, KY - 0.014, FZ + 0.002), (MX + 0.003, KY + 0.01, FZ + 0.0055), "dark")
    # (the handle: a hub to the right of the keyhole and a lever off it, down and to the right)
    disc(HX, HY, FZ - 0.002, FZ + 0.022, 0.016, 10, "chrome")
    lv = box((HX - 0.008, HY - 0.085, FZ + 0.012), (HX + 0.008, HY, FZ + 0.024), "chrome")
    for v in lv:
        # (leant a little out from the hub, as a handle at rest hangs)
        d = v.co.copy()
        v.co = Vector((HX + (d.x - HX) * math.cos(0.35) - (d.z - HY) * math.sin(0.35), d.y, HY + (d.x - HX) * math.sin(0.35) + (d.z - HY) * math.cos(0.35)))


def dial_parts():
    # (the dial, upper middle; its knob; a notch at its top, to see it turn)
    disc(MX, DY, FZ - 0.002, FZ + 0.014, 0.046, 16, "chrome")
    disc(MX, DY, FZ + 0.012, FZ + 0.03, 0.017, 10, "chrome")
    box((MX - 0.0025, DY + 0.05, FZ - 0.002), (MX + 0.0025, DY + 0.062, FZ + 0.006), "brass")


door = part("DormSafeDoor", door_parts, HINGE)
dial = part("DormSafeDial", dial_parts, (MX, DY, FZ))
for o in (door, dial):
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.ops.object.shade_flat()

tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (safe, door, dial)}
print("DormSafe", tris, sum(tris.values()))

root = bpy.data.objects.new("DormSafeRoot", None)
bpy.context.collection.objects.link(root)
safe.parent = root
door.parent = root
# (the dial on the door: its place the door's own (from its hinge), so it swings with it)
dial.parent = door
dial.location = P(MX, DY, FZ) - P(*HINGE)
export_dish(root, [safe, door, dial], os.path.join(PROJECT, "public", "models", "dormSafe.glb"), os.path.join(PROJECT, "blender", "dormsafe.blend"), PREVIEW)
