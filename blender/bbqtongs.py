"""The owner's own grill tongs (item 1732, the owner's 「老闆要給一個燒烤夾做使用，高級的那種」): long stainless steel tongs, their tips
fine-toothed, their back half in black walnut scales, each with a copper ferrule where the wood ends; and the walnut rest they lie on by
the fire when he's not got them in his hand. What makes them the good sort is what they're made of and how they're made (the bright steel
against the dark wood, the copper between), not how many faces: one small picture holds the three, each face of the model on its own
colour of it.

Built in the frame of the old tongs in his model (blender/boss.py's BossTongs: x across, y up, z forward, the tips at +z), its origin where
his hand holds them (the middle of the wood):

- "BbqTongsArmL", "BbqTongsArmR": one arm each, its steel strip, its teeth, its wood and its ferrule; its origin the hinge, so the game opens
  and shuts them by turning each about y. Modelled a little open (the tips 12 mm apart); the hinge's pin with the left one.
- "BbqTongsRest": the rest, a walnut block with a groove along its top, origin on the table under its middle. Where the tongs' origin is on
  it, and how they're turned, lying in the groove with their wood's end down on the table, is printed (the 'onrest' line) for
  src/shops/grill/staff/bossTongs.tsx's ON_REST (an empty isn't exported).

Clean quads, few of them. Run:
    blender -b --factory-startup --python blender/bbqtongs.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)


def P(x, y, z):
    """the game's frame (y up, z forward) into Blender's (z up)"""
    return Vector((x, -z, y))


# (the old tongs ran from 0.02 behind his grip to 0.2 before it: these a little longer, 0.235 before it, for the good long sort)
GRIP = 0.043          # the wood's middle (where his hand holds them), in the build frame below: made the origin
HINGE_Z = -0.078      # the hinge, in the build frame (the wood's back end just behind it)
WOOD = (-0.080, -0.006)
FERRULE = (-0.009, -0.001)
TIP_Z = 0.192
H_BACK, H_TIP = 0.0105, 0.0062   # the strip's height (y) at the hinge and at the tip
T = 0.0026                        # its thickness (x)


def arm_x(sd, z):
    """where an arm's strip is across (its middle), along it: out from the hinge, straight, and bent in at its tip to meet the other"""
    if z <= 0.15:
        return sd * (0.0036 + (z - HINGE_Z) / (0.15 - HINGE_Z) * 0.0072)
    k = (z - 0.15) / (TIP_Z - 0.15)
    return sd * (0.0108 - k * 0.0048)


def strip_h(z):
    return H_BACK + (H_TIP - H_BACK) * (z - HINGE_Z) / (TIP_Z - HINGE_Z)


# ---- the picture: five swatches across a small strip (steel, the steel's shade, walnut with its grain, copper, the rest's walnut); each face on its own
W, Hh = 80, 16
img = np.zeros((Hh, W, 3), np.float32)
SW = {"steel": 0, "steeldark": 1, "walnut": 2, "copper": 3, "rest": 4}
img[:, 0:16] = (0.80, 0.82, 0.85)
img[:, 16:32] = (0.52, 0.55, 0.60)
img[:, 32:48] = (0.30, 0.175, 0.11)
for y in range(Hh):
    img[y, 32:48] *= 0.9 + 0.2 * (0.5 + 0.5 * math.sin(y * 1.9 + math.sin(y * 0.7) * 2.0))
img[:, 48:64] = (0.78, 0.42, 0.22)
# (the rest's walnut a shade lighter than the grips' (from over the table it read as a black block), the same grain)
img[:, 64:80] = img[:, 32:48] * 1.55
tex = image("BbqTongsSwatch", img[::-1])
MAT = pbr("BbqTongs", tex=tex, rough=0.4)


def uv_of(kind, v=0.5):
    return ((SW[kind] * 16 + 8) / W, v)


def mesh_obj(name, bm, smooth=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for f in o.data.polygons:
        f.use_smooth = smooth
    o.data.materials.append(MAT)
    return o


def paint(bm, faces, kind, v=0.5):
    uvl = bm.loops.layers.uv.verify()
    for f in faces:
        for lp in f.loops:
            lp[uvl].uv = uv_of(kind, v)


def tube(bm, rings, kind, caps=(True, True), side_kind=None):
    """rings of points (each in order round it, the same count) joined by quads; closed across at the ends asked (ladders)"""
    vs = [[bm.verts.new(p) for p in r] for r in rings]
    n = len(rings[0])
    sides = []
    for a, b in zip(vs, vs[1:]):
        for j in range(n):
            sides.append(bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j])))
    paint(bm, sides, side_kind or kind)
    ends = []
    if caps[0]:
        ends += ladder_fill(bm, list(reversed(vs[0])))
    if caps[1]:
        ends += ladder_fill(bm, vs[-1])
    paint(bm, ends, kind)
    return vs


def ellipse(cx, cy, z, rx, ry, n):
    return [P(cx + rx * math.cos(2 * math.pi * j / n), cy + ry * math.sin(2 * math.pi * j / n), z) for j in range(n)]


def build_arm(sd):
    bm = bmesh.new()
    # (the steel strip: a flat bar on its edge, from the hinge to the tip, narrowing)
    rings = []
    for z in (HINGE_Z, FERRULE[1], 0.07, 0.15, 0.172, TIP_Z):
        x, h = arm_x(sd, z), strip_h(z)
        rings.append([P(x - T / 2, -h / 2, z), P(x + T / 2, -h / 2, z), P(x + T / 2, h / 2, z), P(x - T / 2, h / 2, z)])
    tube(bm, rings, "steel", side_kind="steel")
    # (its teeth: three little ridges up the inside of its tip, toward the other arm, as fine teeth seen from the side)
    for zt in (0.1755, 0.1818, 0.1881):
        x, h = arm_x(sd, zt), strip_h(zt) * 0.9
        face = x - sd * T / 2
        sunk = face + sd * 0.0007   # (their backs inside the strip, not on its face)
        tri = lambda yy: [P(sunk, yy, zt - 0.0026), P(face - sd * 0.0019, yy, zt), P(sunk, yy, zt + 0.0026)]
        tube(bm, [tri(-h / 2), tri(h / 2)], "steeldark")
    # (the wood: a six-sided scale round the strip's back half, its back end rounded in a step)
    x0, x1 = arm_x(sd, WOOD[0]), arm_x(sd, WOOD[1])
    rx, ry = 0.0046, 0.0088
    tube(bm, [ellipse(x0, 0, WOOD[0] - 0.005, rx * 0.65, ry * 0.7, 6), ellipse(x0, 0, WOOD[0], rx, ry, 6),
              ellipse(x1, 0, WOOD[1], rx, ry, 6)], "walnut")
    # (the copper ferrule where the wood ends, a little proud of it)
    xf0, xf1 = arm_x(sd, FERRULE[0]), arm_x(sd, FERRULE[1])
    tube(bm, [ellipse(xf0, 0, FERRULE[0], rx * 1.16, ry * 1.1, 6), ellipse(xf1, 0, FERRULE[1], rx * 1.12, ry * 1.07, 6)], "copper")
    if sd < 0:
        # (the hinge's pin through both arms, its heads proud of them)
        n = 8
        tube(bm, [[P(xx, 0.0045 * math.cos(2 * math.pi * j / n), HINGE_Z + 0.0045 * math.sin(2 * math.pi * j / n)) for j in range(n)]
                  for xx in (-0.0072, 0.0072)], "steeldark")
    bmesh.ops.translate(bm, verts=bm.verts, vec=-P(0, 0, HINGE_Z))
    o = mesh_obj("BbqTongsArm" + ("L" if sd < 0 else "R"), bm)
    o.location = P(0, 0, HINGE_Z + GRIP)
    return o


armL, armR = build_arm(-1), build_arm(1)
tongs = bpy.data.objects.new("BbqTongs", None)
bpy.context.collection.objects.link(tongs)
for o in (armL, armR):
    o.parent = tongs

# ---- the rest: a walnut block with a groove along its top (the tongs' length), the tongs lying in it on their side's edge, their wood's
# back end down on the table behind it
RW, RH, RD, GW, GF, GD = 0.028, 0.018, 0.016, 0.0135, 0.0108, 0.006   # half width, height, half depth, the groove's half width at its top and its floor, its depth
prof = [(-RW, 0), (-GW, 0), (GW, 0), (RW, 0), (RW, RH), (GW, RH), (GF, RH - GD), (-GF, RH - GD), (-GW, RH), (-RW, RH)]
bm = bmesh.new()
front = [bm.verts.new(P(x, y, RD)) for x, y in prof]
back = [bm.verts.new(P(x, y, -RD)) for x, y in prof]
n = len(prof)
# (no bottom: it stands on the table, unseen, and a face there would lie in the table's top)
sides = [bm.faces.new((back[j], back[(j + 1) % n], front[(j + 1) % n], front[j])) for j in range(3, n)]
paint(bm, sides, "rest")
caps = []
for ring, flip in ((front, False), (back, True)):
    for q in ((0, 1, 8, 9), (1, 2, 6, 7), (2, 3, 4, 5), (2, 5, 6), (1, 7, 8)):
        f = [ring[i] for i in q]
        caps.append(bm.faces.new(f[::-1] if flip else f))
paint(bm, caps, "rest")
rest = mesh_obj("BbqTongsRest", bm)

# (lying on it, their arms shut: the strips' lower edges on the groove's floor a little before the ferrule, the wood's back end down on the
# table; the tongs turned about x, tips up, so both touch. In their own frame (origin the grip): a point (y, z) is at height
# oy + y cos a + z sin a and along oz + z cos a - y sin a)
gf = RH - GD
zb, lb = WOOD[0] + GRIP, 0.0088 * math.sin(math.pi / 3)   # where the wood's full section ends at its back, its lowest point's depth below its middle
zc = FERRULE[1] + RD + 0.004 + GRIP                    # where the groove carries them: the block's back face 4 mm before the ferrule
lc = strip_h(zc - GRIP) / 2
# (tipped up, they bear on the groove's floor at its back edge, the block's back face)
zk = zc - RD
lk = strip_h(zk - GRIP) / 2
a = 0.0
for _ in range(60):
    f = (zk - zb) * math.sin(a) + (lb - lk) * math.cos(a) - gf
    df = (zk - zb) * math.cos(a) - (lb - lk) * math.sin(a)
    a -= f / df
oy = lb * math.cos(a) - zb * math.sin(a)
oz = -(zc * math.cos(a) + lc * math.sin(a))
pose = bpy.data.objects.new("BbqTongsOnRest", None)
bpy.context.collection.objects.link(pose)
pose.parent = rest
pose.location = P(0, oy, oz)
pose.rotation_euler = Euler((-a, 0, 0), "XYZ")   # (tips up)

# (a check, printed: the tongs as they lie, in the rest's frame: their lowest point (the table's at 0), and over the block (its z), the lowest
# (the groove's floor at gf) and how far into the block's sides any point comes outside the groove; along their edges)
from mathutils import Matrix
lie = Matrix.Translation(P(0, oy, oz)) @ Euler((-a, 0, 0), "XYZ").to_matrix().to_4x4()
low, over, side = 1, 1, 0
for arm in (armL, armR):
    mw = lie @ Matrix.Translation(arm.location)
    pts = [mw @ (arm.data.vertices[e.vertices[0]].co.lerp(arm.data.vertices[e.vertices[1]].co, k / 12)) for e in arm.data.edges for k in range(13)]
    for w in pts:
        x, y, z = w.x, w.z, -w.y
        low = min(low, y)
        if -RD <= z <= RD:
            over = min(over, y - gf)
            if y < RH and abs(x) > GF + (GW - GF) * (y - gf) / GD:
                side = max(side, RH - y)
print("BbqTongs lying check: lowest", round(low, 5), "over the groove floor", round(over, 5), "into the block's sides", round(side, 5))

root = bpy.data.objects.new("BbqTongsModel", None)
bpy.context.collection.objects.link(root)
tongs.parent = root
rest.parent = root
rest.location = P(0.15, 0, 0)

parts = [armL, armR, rest]
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("BbqTongs tris", tris, "in all", sum(tris.values()))
print("BbqTongs onrest (staff/bossTongs.tsx ON_REST) pitch deg", round(math.degrees(a), 2), "origin y", round(oy, 4), "z", round(oz, 4))

if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.3, 0.32, 0.42)
    d = P(0.07, 0, 0.06) - cam.location
    world = bpy.data.worlds.new("W")
    world.color = (0.5, 0.5, 0.52)
    bpy.context.scene.world = world
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (0.6, 0.2, 0.4)
OUT = os.environ.get("BT_OUT", os.path.join(PROJECT, "public", "models", "bbqTongs.glb"))
export_dish(root, parts, OUT, os.path.join(PROJECT, "blender", "bbqtongs.blend"), PREVIEW)
