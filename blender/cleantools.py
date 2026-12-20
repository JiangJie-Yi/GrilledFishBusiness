"""The floor's long cleaning things (item 1710, the owner's 「增加等身高的掃把與拖把。」: the hand broom and the little dustpan the staff swept
with read as palm-sized toys from over the room): as tall as the people who use them (the seen size the target: the game scales them so the
broom's top is at a figure's head), every handle thick enough to read from across the room, plain colours (one program for all of them in the
game: each piece's colours go into its points there). Four pieces, each its own root, its foot's middle at the origin, up +y, its front +z:

- LongBroom: a palm-fibre broom (棕掃把) on a bamboo handle, its fibre bound into a lacquered block with a band of red cord, cut on a slant
  at its foot; 1.0 tall.
- LongPan: a long-handled dustpan with a lid (台灣店家常用的長柄畚箕): a blue plastic pan whose lid swings shut as it's lifted, an upright
  handle off its back up to a grip with a clip for the broom's handle; 0.6 tall.
- Mop: a wooden handle, a clamp at its foot, cotton strips hanging from it; 1.0 tall.
- MopBucket: a yellow plastic mop bucket with a wringer box on its rim, a lever on the wringer, a bail handle, grey water in it; and
  `MopLever`, the wringer's lever apart (the game turns it about its pivot as the mop's wrung).

Every part a band of quads; no fan to a centre point (caps laddered by export_dish). About 100 to 300 triangles a piece.

Run:
    blender -b --factory-startup --python blender/cleantools.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, pbr  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)


def P(x, y, z):
    return Vector((x, -z, y))


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


M = {k: pbr(f"Clean_{k}", lin(c), rough=r) for k, (c, r) in {
    "bamboo": ("#c9b26a", 0.5), "node": ("#9c8442", 0.5), "palm": ("#7b5233", 0.9), "block": ("#5a2e1c", 0.45), "cord": ("#b8261c", 0.7),
    "panBlue": ("#2f74b8", 0.45), "lidBlue": ("#3b86c9", 0.45), "grip": ("#1f3f66", 0.5), "steel": ("#a9b0b5", 0.35),
    "wood": ("#b07a45", 0.55), "clamp": ("#3a6f9e", 0.45), "cotton": ("#e7e2d4", 0.95),
    "yellow": ("#e8b923", 0.45), "wringer": ("#3a3d42", 0.5), "water": ("#6d7a78", 0.15),
}.items()}
ROOTS = {}
PARTS = []


def mesh(name, verts, faces, mat, root, smooth=True):
    bm = bmesh.new()
    vs = [bm.verts.new(P(*v)) for v in verts]
    for f in faces:
        bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    for p in o.data.polygons:
        p.use_smooth = smooth
    o.parent = ROOTS[root]
    PARTS.append(o)
    return o


def ring(y, rx, rz, seg, dx=0.0, dz=0.0, a0=0.0):
    return [(dx + rx * math.cos(a0 + 2 * math.pi * k / seg), y, dz + rz * math.sin(a0 + 2 * math.pi * k / seg)) for k in range(seg)]


def loft(name, rings, mat, root, cap0=False, cap1=False, smooth=True):
    """A band of quads through rings of points (each the same count), closed round; its ends capped with an n-gon (laddered on export)"""
    seg = len(rings[0])
    verts = [p for r in rings for p in r]
    faces = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(rings) - 1) for j in range(seg)]
    if cap0:
        faces.append(tuple(reversed(range(seg))))
    if cap1:
        faces.append(tuple((len(rings) - 1) * seg + j for j in range(seg)))
    return mesh(name, verts, faces, mat, root, smooth)


def box(name, x0, x1, y0, y1, z0, z1, mat, root):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    return mesh(name, v, f, mat, root, smooth=False)


def tube(name, a, b, r, seg, mat, root, cap0=True, cap1=True):
    """A straight round rod from a to b (points in the game's frame)"""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    side = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 0, 1))
    u = d.cross(side).normalized()
    w = d.cross(u).normalized()
    rings = []
    for c in (a, b):
        rings.append([tuple(c + (u * math.cos(2 * math.pi * k / seg) + w * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)])
    return loft(name, rings, mat, root, cap0, cap1)


def new_root(name):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    ROOTS[name] = o
    return o


# ---------------------------------------------------------------- the long broom (1.0 tall)
new_root("LongBroom")
HR = 0.019  # the handle's radius: thick enough to read from over the room
# (the palm fibre: a fan flat across, thick at its block, splayed and thinned to its foot, its foot cut on a slant (longer at +x))
fan_rings = []
for k, (y, hw, t) in enumerate(((0.0, 0.145, 0.026), (0.07, 0.138, 0.03), (0.14, 0.118, 0.032), (0.19, 0.1, 0.03))):
    pts = []
    for j in range(12):
        a = 2 * math.pi * j / 12
        x = hw * math.cos(a)
        # (its foot slanted: the +x end 3 cm lower, as a palm broom's is cut)
        yy = y + (0.03 * (0.5 - x / 0.29) if k == 0 else 0.0)
        pts.append((x, yy, t * math.sin(a) * (1 if abs(math.cos(a)) < 0.98 else 0.4)))
    fan_rings.append(pts)
loft("BroomPalm", fan_rings, "palm", "LongBroom", cap0=True)
# (the block the fibre is set in, lacquered dark, a band of red cord round the fibre under it)
loft("BroomBlock", [ring(0.185, 0.105, 0.036, 12), ring(0.215, 0.1, 0.036, 12), ring(0.24, 0.05, 0.03, 12)], "block", "LongBroom", cap1=True)
loft("BroomCord", [ring(0.15, 0.121, 0.036, 12), ring(0.17, 0.115, 0.036, 12)], "cord", "LongBroom")
# (the bamboo handle from in the block to the top, two nodes, its top closed)
loft("BroomHandle", [ring(y, HR, HR, 8) for y in (0.22, 0.6, 1.0)], "bamboo", "LongBroom", cap1=True)
for k, y in enumerate((0.48, 0.78)):
    loft(f"BroomNode{k}", [ring(y - 0.008, HR * 1.12, HR * 1.12, 8), ring(y, HR * 1.25, HR * 1.25, 8), ring(y + 0.008, HR * 1.12, HR * 1.12, 8)], "node", "LongBroom")

# ---------------------------------------------------------------- the long-handled dustpan (0.6 tall)
new_root("LongPan")
PW, PD, PB = 0.27, 0.2, 0.12  # its width, its depth (mouth to back), its back's height
# (the pan: a floor sloping down to a thin lip at its mouth (+z), its two sides and its back, one folded sheet 6 mm thick)
t = 0.012
floor = [(-PW / 2, 0.012, -PD / 2), (PW / 2, 0.012, -PD / 2), (PW / 2, 0.002, PD / 2), (-PW / 2, 0.002, PD / 2)]
pan_v = [(-PW / 2, 0.012, -PD / 2), (PW / 2, 0.012, -PD / 2), (PW / 2, 0.002, PD / 2), (-PW / 2, 0.002, PD / 2),
         (-PW / 2, 0.012 + t, -PD / 2 + t), (PW / 2, 0.012 + t, -PD / 2 + t), (PW / 2, 0.002 + t * 0.6, PD / 2 - 0.004), (-PW / 2, 0.002 + t * 0.6, PD / 2 - 0.004)]
mesh("PanFloor", pan_v, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "panBlue", "LongPan", smooth=False)
box("PanBack", -PW / 2, PW / 2, 0.012, PB, -PD / 2 - t, -PD / 2, "panBlue", "LongPan")
for sd in (-1, 1):
    x0 = sd * PW / 2
    mesh(f"PanSide{sd}", [(x0, 0.012, -PD / 2), (x0, PB, -PD / 2), (x0, 0.035, PD / 2 - 0.01), (x0, 0.003, PD / 2),
                          (x0 + sd * t, 0.012, -PD / 2), (x0 + sd * t, PB, -PD / 2), (x0 + sd * t, 0.035, PD / 2 - 0.01), (x0 + sd * t, 0.003, PD / 2)],
         [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "panBlue", "LongPan", smooth=False)
# (its lid: over the back half, hinged at the back's top, hanging shut a little open over the pan, a lighter blue)
lid = [(-PW / 2 + 0.006, PB + 0.004, -PD / 2 - 0.004), (PW / 2 - 0.006, PB + 0.004, -PD / 2 - 0.004), (PW / 2 - 0.006, 0.07, 0.01), (-PW / 2 + 0.006, 0.07, 0.01)]
lid_v = lid + [(x, y + 0.01, z) for x, y, z in lid]
mesh("PanLid", lid_v, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "lidBlue", "LongPan", smooth=False)
# (the handle: a steel tube up off the middle of the back, leaning back a little, a dark grip at its top with a clip for the broom)
GR = 0.016
tube("PanPole", (0, 0.05, -PD / 2 - t - GR), (0, 0.52, -PD / 2 - t - GR - 0.03), GR, 8, "steel", "LongPan")
tube("PanGrip", (0, 0.5, -PD / 2 - t - GR - 0.028), (0, 0.6, -PD / 2 - t - GR - 0.034), GR * 1.45, 8, "grip", "LongPan")
box("PanClip", -0.022, 0.022, 0.42, 0.455, -PD / 2 - t - GR * 2 - 0.036, -PD / 2 - t - GR * 2 - 0.006, "grip", "LongPan")

# ---------------------------------------------------------------- the mop (1.0 tall)
new_root("Mop")
loft("MopHandle", [ring(y, HR, HR, 8) for y in (0.17, 0.6, 1.0)], "wood", "Mop", cap1=True)
loft("MopCap", [ring(0.955, HR * 1.18, HR * 1.18, 8), ring(1.004, HR * 1.18, HR * 1.18, 8)], "clamp", "Mop", cap1=True)
loft("MopClamp", [ring(0.13, 0.045, 0.03, 12), ring(0.16, 0.045, 0.03, 12), ring(0.2, 0.024, 0.024, 12)], "clamp", "Mop", cap0=True, cap1=True)
# (the cotton strips: fourteen flat ribbons from under the clamp, splayed out and down to the floor, their ends ragged)
for k in range(14):
    a = 2 * math.pi * k / 14 + 0.3
    ox, oz = math.cos(a), math.sin(a)
    tx, tz = -oz, ox
    w = 0.014
    pts = []
    for s, (out, y) in enumerate(((0.028, 0.14), (0.06, 0.06), (0.095, 0.0 + 0.005 * (k % 3)))):
        cx, cz = ox * out, oz * out
        pts += [(cx - tx * w, y, cz - tz * w), (cx + tx * w, y, cz + tz * w)]
    # (a ribbon 3 mm thick: front and back faces, closed at its edges)
    back = [(x - ox * 0.003, y, z - oz * 0.003) for x, y, z in pts]
    v = pts + back
    n = len(pts)
    f = []
    for s in range(2):
        a0, a1, b0, b1 = 2 * s, 2 * s + 1, 2 * s + 2, 2 * s + 3
        f += [(a0, a1, b1, b0), (n + a0, n + b0, n + b1, n + a1), (a0, b0, n + b0, n + a0), (a1, n + a1, n + b1, b1)]
    f += [(n - 2, n - 1, 2 * n - 1, 2 * n - 2)]
    mesh(f"MopStrip{k}", v, f, "cotton", "Mop", smooth=False)

# ---------------------------------------------------------------- the mop bucket (0.26 tall with its wringer)
new_root("MopBucket")
BR0, BR1, BH = 0.1, 0.125, 0.2
loft("BucketWall", [ring(0.008, BR0, BR0, 16), ring(BH, BR1, BR1, 16), ring(BH, BR1 - 0.01, BR1 - 0.01, 16), ring(0.02, BR0 - 0.01, BR0 - 0.01, 16)], "yellow", "MopBucket", smooth=False)
loft("BucketFoot", [ring(0.0, BR0 - 0.004, BR0 - 0.004, 16), ring(0.008, BR0, BR0, 16)], "yellow", "MopBucket", cap0=True)
loft("BucketRim", [ring(BH - 0.012, BR1 + 0.008, BR1 + 0.008, 16), ring(BH, BR1 + 0.008, BR1 + 0.008, 16)], "yellow", "MopBucket")
# (the grey water, three fifths up, its edge against the wall)
wr = BR0 - 0.01 + (BR1 - BR0) * 0.6
loft("BucketWater", [ring(0.13, wr - 0.001, wr - 0.001, 16)], "water", "MopBucket", cap1=True)
# (the wringer: a dark box over the back half of the rim (-z), open at its top, its two side plates and its back; the press plate inside)
WX, WZ0, WZ1, WY0, WY1 = 0.075, -0.115, -0.015, BH - 0.03, BH + 0.06
box("WringerBack", -WX, WX, WY0, WY1, WZ0 - 0.01, WZ0, "wringer", "MopBucket")
box("WringerFront", -WX, WX, WY0, WY1 - 0.025, WZ1, WZ1 + 0.01, "wringer", "MopBucket")
for sd in (-1, 1):
    box(f"WringerSide{sd}", sd * WX - (0.01 if sd > 0 else 0), sd * WX + (0.01 if sd < 0 else 0), WY0, WY1, WZ0, WZ1, "wringer", "MopBucket")
# (the bail's two ears on its sides (the bail itself left off: over the bucket it crossed the mop's handle))
for sd in (-1, 1):
    tube(f"BailEar{sd}", (sd * (BR1 + 0.002), BH - 0.035, 0.0), (sd * (BR1 + 0.012), BH - 0.035, 0.0), 0.012, 8, "yellow", "MopBucket")

# (the lever: its own root, pivoted at its foot on the wringer's +x side, a dark bar up and a grip at its top; turned down toward the
# bucket's front as the mop's wrung)
new_root("MopLever")
tube("LeverArm", (0.0, 0.0, 0.0), (0.0, 0.17, -0.03), 0.009, 8, "wringer", "MopLever")
tube("LeverGrip", (-0.002, 0.16, -0.028), (-0.002, 0.2, -0.035), 0.014, 8, "grip", "MopLever")

for name, o in ROOTS.items():
    tris = sum(len(p.vertices) - 2 for c in o.children for p in c.data.polygons)
    print("TRIS", name, tris)
# (side by side for the preview)
for k, name in enumerate(("LongBroom", "LongPan", "Mop", "MopBucket")):
    ROOTS[name].location = P(-0.6 + 0.4 * k, 0, 0)
ROOTS["MopLever"].location = P(-0.6 + 1.2 + 0.085, BH, -0.065)
if PREVIEW:
    target = P(0, 0.45, 0)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.4, 1.0, 2.2)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.location = P(1, 3, 2)
    lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
for o in ROOTS.values():
    o.location = (0, 0, 0)
roots = list(ROOTS.values())
export_dish(roots[0], PARTS + roots, os.path.join(PROJECT, "public", "models", "cleantools.glb"), os.path.join(PROJECT, "blender", "cleantools.blend"), None)
if PREVIEW:
    for k, name in enumerate(("LongBroom", "LongPan", "Mop", "MopBucket")):
        ROOTS[name].location = P(-0.6 + 0.4 * k, 0, 0)
    ROOTS["MopLever"].location = P(-0.6 + 1.2 + 0.085, BH, -0.065)
    bpy.context.scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    bpy.context.scene.render.resolution_x = 1280
    bpy.context.scene.render.resolution_y = 900
    bpy.context.scene.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
print("CLEANTOOLS_DONE")
