"""
The plates with corners: the long one (長角皿, a yakizakana-zara; item 228), what a whole grilled fish, a squid or one stick's food with a
fillet are served on, and the wide platter (大皿, item 1831) for a fish and what goes with it, or three things. A rectangle with rounded
corners, its long sides bowed out a little (thrown by hand, not cut), its floor flat nearly to its edge, a low lip, a low foot. Made in the
bar's own units, the size the game draws them at, on game/service/plateSize's PLATE_DIMS: 0.39 by 0.15 and 0.41 by 0.245. Their pictures are
painted in the game (kitchen/wareGlazes: oribeLong, slipWide), laid flat from above: u along the plate, v across it, the outline from 0 to 1.

(Item 1831, the owner's 「食物看起來太虛、小小的，比例很不真實」: the long one was 0.30 by 0.115, its floor's flat 0.255 by 0.07 with a lip 1.75 cm
over it: a fish as long as a real one lay across its walls. Now what's on it comes to within 2 mm of its edge over a lip 5.5 mm high:
plateSize's PLATE_LIP has the same numbers, for what's laid against it.)

Low-poly (docs/MODELING.md): 4 points to a corner of the long one, 5 to the wide one's, one more to the middle of each long side; six bands
in the profile from the floor's edge up the lip, over its rounded shoulder, down an outer face 6 mm deep (the plate's thickness: item 251),
in flat under it to a foot ring (高台) with a shallow recess; the floor and the recess each a ladder of quads straight across, no triangle at
its ends (no fan into a point). The foot's 8.6 mm tall and stands 2.3 cm in from the edge all round, as a yakizakana-zara's does: both plates
are longer than a server's tray is wide, their feet stand on its floor and their ends hang over its rim, clear of it (game/service/obon).

  blender -b --factory-startup --python blender/longplate.py -- <project> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, pbr  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# (each plate: half its length and half its width, its corners' round, how far its long sides bow out, points to a corner)
PLATES = {"LongPlate": (0.195, 0.075, 0.030, 0.003, 4), "WidePlate": (0.205, 0.1225, 0.050, 0.004, 5)}
# (each ring in from the outline (d) at a height (h): the floor's edge, the lip's top inside, its rounded shoulder, its outer face (a band
# 6 mm deep), the flat under it, the foot ring's outer edge, the recess's edge under it)
PROFILE = [(0.0100, 0.0105), (0.0045, 0.0160), (0.0, 0.0149), (0.0, 0.0088), (0.0225, 0.0086), (0.0235, 0.0), (0.0285, 0.0026)]


def outline(a, b, round_, bow, per, d):
    """the outline drawn in by `d`, anticlockwise from above, from the corner on +x, +y (each corner's own round, less d), the bow's middle
    between the two corners of each long side"""
    pts, r = [], round_ - d
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        cx, cy = sx * (a - round_), sy * (b - bow - round_)
        for i in range(per):
            t = (k + i / (per - 1)) * math.pi / 2
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
        if k % 2 == 0:
            pts.append((0.0, sy * (b - d)))
    return pts


def across(bm, ring):
    """a ring closed with quads straight across it, each of its points joined to the one opposite over its length's line"""
    n = len(ring)
    for i in range(n // 2 - 1):
        bm.faces.new((ring[i], ring[i + 1], ring[n - 2 - i], ring[n - 1 - i]))


def plate_of(name, a, b, round_, bow, per):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    rings = [[bm.verts.new((x, y, h)) for x, y in outline(a, b, round_, bow, per, d)] for d, h in PROFILE]
    n = len(rings[0])
    for ra, rb in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((ra[i], ra[(i + 1) % n], rb[(i + 1) % n], rb[i]))
    # (the floor, seen from above; the underside)
    across(bm, rings[0])
    across(bm, rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        for lp in f.loops:
            lp[uv].uv = (0.5 + lp.vert.co.x / (2 * a), 0.5 + lp.vert.co.y / (2 * b))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    plate = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(plate)
    me.materials.append(GLAZE)
    # (flat where it's flat: the floor and the underside each a plane, their own normals; the lip and the walls round)
    for p in me.polygons:
        p.use_smooth = abs(p.normal.z) < 0.98
    print("PLATE", name, "FACES", len(me.polygons), "TRIS", sum(len(p.vertices) - 2 for p in me.polygons))
    return plate


GLAZE = pbr("LongPlateGlaze", (0.96, 0.95, 0.92), rough=0.3)
plates = [plate_of(name, *size) for name, size in PLATES.items()]

root = bpy.data.objects.new("LongPlateRoot", None)
bpy.context.collection.objects.link(root)
for o in plates:
    o.parent = root
if PREVIEW:
    plates[1].location.y = 0.23
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = (0.0, -0.42, 0.42)
    cam.rotation_euler = (math.radians(50), 0, 0)
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(40), math.radians(20), math.radians(30))
    bpy.context.collection.objects.link(sun)
    world = bpy.data.worlds.new("W")
    world.color = (0.35, 0.33, 0.3)
    bpy.context.scene.world = world
export_dish(root, [*plates, root], os.path.join(PROJECT, "public", "models", "longPlate.glb"), os.path.join(PROJECT, "blender", "longplate.blend"), PREVIEW, ladder=False)
print("LONGPLATE_DONE")
