"""
The round plates (丸皿, and the little 豆皿 the game draws the same shape smaller; item 228 and the owner's, 2026-11-17: 「盤子造型再精美些有點太簡陋，
厚度感要出來」「但模型要簡易」「碗盤面數太密」): made 0.26 across the rim (the game's PLATE_R = 0.13), drawn at the size of its kind (service's
KIND_SCALE: 0.21 / 0.26 the round one, 0.145 / 0.26 the little one). Its picture is painted in the game (wareGlazes' roundGlaze, mameGlaze),
laid flat from above: u = x / 0.26 + 0.5, v = y / 0.26 + 0.5 (Blender's y is the game's -z), the rim's edge at 0 and 1.

(Item 1831: its floor was flat to 0.07 of its 0.13 and its well's side rose 3 cm to the lip, a soup plate's: a heap as wide as a real
portion lay through its sides. Now flat to 0.1176, 1 cm in from its edge at the size it's drawn, with a lip 5.5 mm high there, as the plates
with corners have (longplate.py): plateSize's PLATE_LIP has the same numbers, for what's laid against it.)

Low-poly (docs/MODELING.md): 24 round it, six bands in its profile from the floor's edge up a low lip (a rounded shoulder, an outer face
6 mm deep: the plate's thickness), down and in along the outside to a foot ring (高台) with a shallow recess under it; the floor and the
recess each closed with a ladder of quads straight across (no fan into a point): 168 faces, 332 triangles.

  blender -b --factory-startup --python blender/roundplate.py -- <project> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, ladder_fill, pbr  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

R = 0.13
SEG = 24
# (radius, height): the floor's edge, the lip's top inside, its rounded shoulder, its outer face, the belly drawn in under it, the foot
# ring's outer edge, the recess's edge under it; 0.808 of these on the counter
PROFILE = [(0.1176, 0.0090), (0.1244, 0.0158), (0.1300, 0.0145), (0.1300, 0.0071), (0.1226, 0.0035), (0.0904, 0.0), (0.0817, 0.0025)]

bm = bmesh.new()
uv = bm.loops.layers.uv.new()
rings = [[bm.verts.new((r * math.cos(2 * math.pi * i / SEG), r * math.sin(2 * math.pi * i / SEG), h)) for i in range(SEG)] for r, h in PROFILE]
for ra, rb in zip(rings, rings[1:]):
    for i in range(SEG):
        bm.faces.new((ra[i], ra[(i + 1) % SEG], rb[(i + 1) % SEG], rb[i]))
# (the well's floor, seen from above; the recess under it)
ladder_fill(bm, rings[0])
ladder_fill(bm, list(reversed(rings[-1])))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
for f in bm.faces:
    f.smooth = True
    for l in f.loops:
        l[uv].uv = (0.5 + l.vert.co.x / (2 * R), 0.5 + l.vert.co.y / (2 * R))
me = bpy.data.meshes.new("RoundPlate")
bm.to_mesh(me)
bm.free()
plate = bpy.data.objects.new("RoundPlate", me)
bpy.context.collection.objects.link(plate)
plate.data.materials.append(pbr("RoundPlateGlaze", (0.96, 0.95, 0.92), rough=0.3))
# (flat where it's flat: the floor and the recess each a plane, their own normals; the well, lip and walls round)
for p in plate.data.polygons:
    p.use_smooth = abs(p.normal.z) < 0.98
print("ROUNDPLATE_FACES", len(plate.data.polygons), "TRIS", sum(len(p.vertices) - 2 for p in plate.data.polygons))

root = bpy.data.objects.new("RoundPlateRoot", None)
bpy.context.collection.objects.link(root)
plate.parent = root
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = (0.0, -0.3, 0.22)
    cam.rotation_euler = (math.radians(56), 0, 0)
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(40), math.radians(20), math.radians(30))
    bpy.context.collection.objects.link(sun)
    world = bpy.data.worlds.new("W")
    world.color = (0.35, 0.33, 0.3)
    bpy.context.scene.world = world
export_dish(root, [plate, root], os.path.join(PROJECT, "public", "models", "roundPlate.glb"), os.path.join(PROJECT, "blender", "roundplate.blend"), PREVIEW, ladder=False)
print("ROUNDPLATE_DONE")
