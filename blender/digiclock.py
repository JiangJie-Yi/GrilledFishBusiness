"""The wall's digital clock (digiClock.glb; item 1909, the owner's, 2026-12-24: 「然後在旁邊加入電子鐘，呈現時間與溫溼度，時間與現實生活重疊即可。」): our
own, a slim LED clock in a walnut frame, a black glass face set back in it. Hung on the back wall right of the cat clock, under the frieze.

Nodes:
- "DigiClock": the frame (rounded corners, its front edge eased round, an inner lip down to the glass) and the glass, "DigiClockFace": the
  game paints what it shows on it (the hour, the date, how warm and how damp the room is), the picture over the whole of the glass.

The frame: metres; y up; x across; z out of the wall, its back on the wall at z = 0; the origin at its middle.
Low-poly (docs/MODELING.md): 5 points a corner, the glass a ladder (no fan).

Run:
    blender -b --factory-startup --python blender/digiclock.py -- <project path> [preview.png]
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
    """the game's frame (y up, z out of the wall) to Blender's (z up)"""
    return Vector((x, -z, y))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# ---- the measures: across, up, out of the wall; its corners' round; the frame's face, and how far back the glass is
W, H, D = 0.46, 0.186, 0.034
CORNER, RIM, SET = 0.026, 0.015, 0.006
EASE = 0.005                            # (the front edge's round, one step)
CORNER_PTS = 5

WOOD = pbr("DigiClockWood", lin("#6b4227"), rough=0.6)
FACE = pbr("DigiClockFace", (1, 1, 1), rough=0.3)


def outline(w, h, r):
    """a rounded oblong's points round it (against the clock from the bottom right corner's start), CORNER_PTS a corner"""
    pts = []
    for (cx, cy, a0) in ((w / 2 - r, -h / 2 + r, -90), (w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180)):
        for k in range(CORNER_PTS):
            a = math.radians(a0 + 90 * k / (CORNER_PTS - 1))
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
back = [bm.verts.new(P(x, y, 0)) for x, y in outline(W, H, CORNER)]
side = [bm.verts.new(P(x, y, D - EASE)) for x, y in outline(W, H, CORNER)]
front = [bm.verts.new(P(x, y, D)) for x, y in outline(W - 2 * EASE, H - 2 * EASE, CORNER - EASE)]
IW, IH, IR = W - 2 * RIM, H - 2 * RIM, CORNER - RIM * 0.6
inner = [bm.verts.new(P(x, y, D)) for x, y in outline(IW, IH, IR)]
sunk = [bm.verts.new(P(x, y, D - SET)) for x, y in outline(IW, IH, IR)]
n = len(back)
for a, b in ((back, side), (side, front), (front, inner), (inner, sunk)):
    for k in range(n):
        f = bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
        f.material_index = 0
        f.smooth = True
# (the glass on points of its own: the lip's edge into it stays sharp, and its picture's its own)
glass = [bm.verts.new(v.co) for v in sunk]
# (rung by rung across it, top to bottom: from the middle of the right side's points)
start = n // 4 + (CORNER_PTS - 1) // 2 - CORNER_PTS // 2
ring = glass[start:] + glass[:start]
for f in ladder_fill(bm, ring):
    f.material_index = 1
    f.smooth = False
    for lp in f.loops:
        lp[uvl].uv = ((lp.vert.co.x + IW / 2) / IW, (lp.vert.co.z + IH / 2) / IH)
bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if f.material_index == 0])
for f in bm.faces:
    if f.material_index == 1 and f.normal.y > 0:
        f.normal_flip()
me = bpy.data.meshes.new("DigiClockBody")
bm.to_mesh(me)
bm.free()
body = bpy.data.objects.new("DigiClockBody", me)
bpy.context.collection.objects.link(body)
me.materials.append(WOOD)
me.materials.append(FACE)
# (the frame's flat sides, its face and its lip meet at edges: soft only round the corners and over the eased front)
bpy.context.view_layer.objects.active = body
me.set_sharp_from_angle(angle=math.radians(50))

root = bpy.data.objects.new("DigiClock", None)
bpy.context.collection.objects.link(root)
body.parent = root
outward = sum(1 for p in me.polygons if p.material_index == 0 and abs(p.center.y) < D - EASE and p.normal.dot(Vector((p.center.x, 0, p.center.z))) < 0 and abs(p.normal.y) < 0.3 and abs(p.center.x) > W / 2 - 0.002)
print("DIGICLOCK_TRIS", sum(len(p.vertices) - 2 for p in me.polygons), "INWARD_SIDES", outward)
export_dish(root, [body, root], os.path.join(PROJECT, "public", "models", "digiClock.glb"), os.path.join(PROJECT, "blender", "digiclock.blend"), PREVIEW)
print("DIGICLOCK_DONE")
