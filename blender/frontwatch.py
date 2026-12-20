"""The shop front's security camera and the bins' floodlight (item 1368, the owner's 「紅色圈裝一台監視器，黃色裝一盞照明燈，照往垃圾桶的區域」):
securityCam.glb and floodLight.glb, both in the door's frame (look-door's: x along the front, the doorway's left -x, the bins' way; y up;
z out to the street).

securityCam.glb, a bullet camera (防犯カメラ) hung from the eave's underside at its front right corner (the owner's red circle, as the front's seen
from the street); the plate's middle, on the eave's boards, at the origin:
- "CamPlate": the bracket's plate on the boards (SOFFIT their slope), soft-cornered, ivory; "CamArm": the post straight down from it; "CamSwivel":
  the collar it ends in, the camera held by its back end in it.
- "CamBody": the camera's body, a bullet, ivory, and its hood (a sun shield) over its top and on past its front.
- "CamBezel": the black ring round its front; "CamGlass": its dark glass front, the whole of it; "CamLens": the lens in the glass's middle, a
  hair proud of it; "CamIR": the ring of infrared lights round the lens (dull red; the game lights it faintly by night).
Its body aimed back at the doorway and the way up to it, the bins beyond at the picture's left (CAM_YAW round from straight out to the street toward
the bins' way and on back to the shop, CAM_PITCH down). (Item 1395, the owner's 「增加一台掛壁電視，可以看門口監控。」: on the wall beside the door, as
item 1368 had it, aimed along the front at the bins, the big lantern hung half a metre before its lens, and none of the door was in its picture.)

floodLight.glb, an LED floodlight (LED投光器) on a U bracket (コの字金具), for the top of the shop front's left end (the band of little
lanterns over the eave), aimed down along the front at the bins; its foot on the band's top at y = 0, its middle at the origin:
- "FloodBase": its foot, and the swivel the bracket turns on (its aim along the front).
- "FloodYoke": the U bracket, its two arms up either side of the lamp to the bolts it tilts on; "FloodKnob": the bolts' knobs.
- "FloodBody": the die-cast housing, dark grey, its corners rounded, its cooling fins down its back.
- "FloodLens": its front, the glass over the LED board (the game draws the board, and lights it from dusk to dawn).
- the empties "FloodBeam" (its front's middle, where its light's thrown from) and "FloodAim" (a metre on along its aim), for the game's light.
Its lamp aimed FLOOD_YAW out toward the street from straight along the front (-x) and FLOOD_PITCH down.

Run:
    blender -b --factory-startup --python blender/frontwatch.py -- <project path>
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
bpy.ops.wm.read_factory_settings(use_empty=True)


def P(v):
    """the game's frame (y up, z out) to Blender's (z up, -y out)"""
    return Vector((v.x, -v.z, v.y))


def V(x, y, z):
    return Vector((x, y, z))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


M = {
    "ivory": pbr("CamIvory", lin("#e8e5dc"), rough=0.45),
    "black": pbr("CamBlack", lin("#1d1f21"), rough=0.4),
    "glass": pbr("CamGlass", lin("#0c1116"), rough=0.1),
    "lens": pbr("CamLens", lin("#050607"), rough=0.08),
    "ir": pbr("CamIR", lin("#4a1012"), rough=0.3),
    "metal": pbr("FloodMetal", lin("#3c4044"), rough=0.5, metal=0.3),
    "yoke": pbr("FloodYoke", lin("#2a2c2e"), rough=0.5, metal=0.3),
    "knob": pbr("FloodKnob", lin("#161718"), rough=0.4),
    "board": pbr("FloodLens", lin("#d9dcd6"), rough=0.2),
}


def frame_of(d):
    """a forward `d` (unit) and an up (the world's up, square to it) and a right (up x forward), as the camera's body has them"""
    d = d.normalized()
    up = (V(0, 1, 0) - d * d.y).normalized()
    right = up.cross(d).normalized()
    return d, up, right


def make(name, mat, build):
    """a mesh object from `build(bm, vert)`: vert(v) adds a vertex at the game-frame point v; returns the object, linked"""
    bm = bmesh.new()
    # (each face wound outward as it's made: no recalculating, which guesses on an open shell)
    build(bm, lambda v: bm.verts.new(P(v)))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def round_rect(w, h, r, steps):
    """a rectangle's outline, w by h about its middle, its corners rounded r in `steps` steps, anticlockwise"""
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(steps + 1):
            a = math.radians(a0 + 90 * k / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def circle(r, n, a0=0.0):
    return [(r * math.cos(a0 + 2 * math.pi * k / n), r * math.sin(a0 + 2 * math.pi * k / n)) for k in range(n)]


def prism(name, mat, outline, at, e1, e2, e3, d0, d1, smooth=False, caps=(True, True)):
    """an outline (u along e1, v along e2, about `at`) drawn out along e3 from d0 to d1; its sides smooth (a round) or flat, its ends flat (left
    as many-sided faces: export_dish cuts each into a ladder)"""
    if e1.cross(e2).dot(e3) < 0:
        outline = list(reversed(outline))
    def build(bm, vert):
        a = [vert(at + e1 * u + e2 * v + e3 * d0) for u, v in outline]
        b = [vert(at + e1 * u + e2 * v + e3 * d1) for u, v in outline]
        n = len(outline)
        for i in range(n):
            f = bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
            f.smooth = smooth
        if caps[0]:
            bm.faces.new(list(reversed(a))).smooth = False
        if caps[1]:
            bm.faces.new(b).smooth = False
    return make(name, mat, build)


def tube(name, mat, p0, p1, r, n, caps=(True, True), a0=None):
    """a round of n sides from p0 to p1, its first corner a0 round from e1 (half a side, a flat on e1's side, unless given)"""
    d = (p1 - p0)
    e3 = d.normalized()
    e1 = (V(0, 1, 0) if abs(e3.y) < 0.9 else V(1, 0, 0)).cross(e3).normalized()
    e2 = e3.cross(e1).normalized()
    return prism(name, mat, circle(r, n, math.pi / n if a0 is None else a0), p0, e1, e2, e3, 0.0, d.length, smooth=True, caps=caps)


def annulus(name, mat, at, e1, e2, r0, r1, n, a0=0.0):
    """a flat ring about `at` in the e1, e2 plane, r0 in to r1 out, facing e1 x e2 (its outer round first, so it does)"""
    def build(bm, vert):
        ring = lambda r: [vert(at + e1 * (r * math.cos(a0 + 2 * math.pi * k / n)) + e2 * (r * math.sin(a0 + 2 * math.pi * k / n))) for k in range(n)]
        a, b = ring(r1), ring(r0)
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])).smooth = False
    return make(name, mat, build)


def disc(name, mat, at, e1, e2, r, n, a0=0.0):
    """a flat round about `at` in the e1, e2 plane, facing e1 x e2"""
    def build(bm, vert):
        bm.faces.new([vert(at + e1 * (r * math.cos(a0 + 2 * math.pi * k / n)) + e2 * (r * math.sin(a0 + 2 * math.pi * k / n))) for k in range(n)]).smooth = False
    return make(name, mat, build)


def tris(objs):
    return sum(len(p.vertices) - 2 for o in objs if o.type == "MESH" for p in o.data.polygons)


# ---------------------------------------------------------------------------------------------------------------------------------------
# the camera
# ---------------------------------------------------------------------------------------------------------------------------------------
CAM_YAW, CAM_PITCH = math.radians(125), math.radians(45)
D, U, R = frame_of(V(-math.sin(CAM_YAW) * math.cos(CAM_PITCH), -math.sin(CAM_PITCH), math.cos(CAM_YAW) * math.cos(CAM_PITCH)))
# (item 1667, the owner's 「監視器的長度做短一些。」: its length seven tenths of what it was (0.105 long, its black ring 0.008), its round,
# its lens and its bracket as they were)
BODY_R, BODY_L, BEZEL = 0.0205, 0.0735, 0.0056
# (the boards' underside: down 0.2 for every 1 out to the street, as measured, tests/e2e/_eave2_1395.mjs; the way out of it, down)
SOFFIT = V(0, -1, -0.2).normalized()
# (the collar's middle under the plate: the body under the gable board's foot, 4.5 cm down, seen from the street)
COLLAR = V(0.0, -0.066, 0.0)
COLLAR_R, COLLAR_L = 0.0115, 0.02
C = COLLAR + D * (COLLAR_L / 2 + BODY_L / 2)
cam = []
cam.append(prism("CamPlate", M["ivory"], round_rect(0.044, 0.044, 0.008, 1), SOFFIT * 0.0005, V(1, 0, 0), V(1, 0, 0).cross(SOFFIT), SOFFIT, 0.0, 0.007))
cam.append(tube("CamArm", M["ivory"], V(0, -0.004, 0), COLLAR, 0.0062, 6, caps=(False, False)))
# (its front's in the body's back end: no lid on it)
cam.append(tube("CamSwivel", M["ivory"], COLLAR - D * (COLLAR_L / 2), COLLAR + D * (COLLAR_L / 2 + 0.001), COLLAR_R, 8, caps=(True, False)))
# (the body: its ivory length, its rear end closed; the black ring at its front, its front face a ring round the glass, the glass the rest of it)
rear, ring0, front = C - D * (BODY_L / 2), C + D * (BODY_L / 2 - BEZEL), C + D * (BODY_L / 2)
cam.append(prism("CamBody", M["ivory"], circle(BODY_R, 12, math.pi / 12), rear, R, U, D, 0.0, BODY_L - BEZEL, smooth=True, caps=(True, False)))
cam.append(prism("CamBezel", M["black"], circle(BODY_R, 12, math.pi / 12), ring0, R, U, D, 0.0, BEZEL, smooth=True, caps=(False, False)))
# (the glass across the whole front, the black ring round it its edge; the lens and the lights' ring a hair proud of it)
cam.append(disc("CamGlass", M["glass"], front, R, U, BODY_R, 12, math.pi / 12))
cam.append(disc("CamLens", M["lens"], front + D * 0.0012, R, U, 0.0062, 8))
cam.append(annulus("CamIR", M["ir"], front + D * 0.0008, R, U, 0.0084, 0.0132, 8, math.pi / 8))
# (the hood: a shell over the top two fifths of the round, 2 mm off the body, from near its back (HOOD_IN in from it) to HOOD_OUT on past its
# front; item 1667: seven tenths of the 1.2 and 2.2 cm they were, with the body)
HOOD_R0, HOOD_R1, HOOD_A, HOOD_N = BODY_R + 0.002, BODY_R + 0.0042, (math.radians(22), math.radians(158)), 4
HOOD_IN, HOOD_OUT = 0.0084, 0.0154
def hood(bm, vert):
    a0, a1 = HOOD_A
    s0, s1 = -BODY_L / 2 + HOOD_IN, BODY_L / 2 + HOOD_OUT
    ring = lambda r, s: [vert(C + D * s + R * (r * math.cos(a0 + (a1 - a0) * k / HOOD_N)) + U * (r * math.sin(a0 + (a1 - a0) * k / HOOD_N))) for k in range(HOOD_N + 1)]
    ob, of, ib, inf = ring(HOOD_R1, s0), ring(HOOD_R1, s1), ring(HOOD_R0, s0), ring(HOOD_R0, s1)
    for k in range(HOOD_N):
        bm.faces.new((ob[k], ob[k + 1], of[k + 1], of[k])).smooth = True
        bm.faces.new((ib[k + 1], ib[k], inf[k], inf[k + 1])).smooth = True
        bm.faces.new((of[k], of[k + 1], inf[k + 1], inf[k])).smooth = False
        bm.faces.new((ob[k + 1], ob[k], ib[k], ib[k + 1])).smooth = False
    # (its two long edges: the first facing back round the arc, the last on round it)
    bm.faces.new((ob[0], of[0], inf[0], ib[0])).smooth = False
    bm.faces.new((ob[HOOD_N], ib[HOOD_N], inf[HOOD_N], of[HOOD_N])).smooth = False
cam.append(make("CamHood", M["ivory"], hood))
cam_root = bpy.data.objects.new("SecurityCam", None)
bpy.context.collection.objects.link(cam_root)
for o in cam:
    o.parent = cam_root
print("CAM_TRIS", tris(cam))

# ---------------------------------------------------------------------------------------------------------------------------------------
# the floodlight
# ---------------------------------------------------------------------------------------------------------------------------------------
FLOOD_YAW, FLOOD_PITCH = math.radians(15), math.radians(33)
H = V(-math.cos(FLOOD_YAW), 0, math.sin(FLOOD_YAW))          # its aim's way along the ground
A = V(math.sin(FLOOD_YAW), 0, math.cos(FLOOD_YAW))           # the bolts' axis, across it
DF = (H * math.cos(FLOOD_PITCH) + V(0, -math.sin(FLOOD_PITCH), 0)).normalized()
VF = DF.cross(A).normalized()                                # the lamp's own up
BW, BH, BT = 0.13, 0.095, 0.032
STRAP, STRAP_W, GAP = 0.004, 0.014, 0.006
BASE_T, STEM_TOP = 0.006, 0.020
PIVOT = V(0, 0.082, 0)
flood = []
flood.append(prism("FloodBase", M["yoke"], round_rect(0.05, 0.05, 0.008, 1), V(0, 0.0005, 0), V(1, 0, 0), V(0, 0, -1), V(0, 1, 0), 0.0, BASE_T))
flood.append(tube("FloodStem", M["yoke"], V(0, BASE_T, 0), V(0, STEM_TOP + 0.001, 0), 0.008, 8, caps=(False, False)))
# (the U: one strap bent round under the lamp and up either side of it to the bolts and a little past, one mesh: its outline across the lamp
# (along A) and up, drawn out along H, each of its flat sides three quads (an arm, the foot, the other arm), no faces inside it)
half = BW / 2 + GAP + STRAP
U_BOT, U_TOP = STEM_TOP, PIVOT.y + 0.012
def yoke(bm, vert):
    out = [(-half, U_TOP), (-half, U_BOT), (half, U_BOT), (half, U_TOP),
           (half - STRAP, U_TOP), (half - STRAP, U_BOT + STRAP), (-half + STRAP, U_BOT + STRAP), (-half + STRAP, U_TOP)]
    side = lambda h: [vert(A * u + V(0, y, 0) + H * h) for u, y in out]
    # (A x up is H: the outline's anticlockwise seen from +H)
    a, b = side(-STRAP_W / 2), side(STRAP_W / 2)
    n = len(out)
    for i in range(n):
        bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])).smooth = False
    for q in ((0, 1, 6, 7), (1, 2, 5, 6), (2, 3, 4, 5)):
        bm.faces.new([b[k] for k in q]).smooth = False
        bm.faces.new([a[k] for k in reversed(q)]).smooth = False
flood.append(make("FloodYoke", M["yoke"], yoke))
def box(name, mat, at, ea, eb, ec, a, b, c, caps=(True, True)):
    """a box about `at`, a along ea, b along eb, c along ec"""
    return prism(name, mat, [(-a / 2, -b / 2), (a / 2, -b / 2), (a / 2, b / 2), (-a / 2, b / 2)], at - ec * (c / 2), ea, eb, ec, 0.0, c, caps=caps)
for s in (-1, 1):
    # (the bolt's knob outside the arm, its foot a millimetre and a half in it; a corner of its six, not a flat, toward the strap's faces:
    # no side of it in their planes)
    flood.append(tube(f"FloodKnob{'LR'[s > 0]}", M["knob"], PIVOT + A * (s * (half - 0.0015)), PIVOT + A * (s * (half + 0.006)), 0.0085, 6, a0=0.0))
# (the housing: tipped down about the bolts; its fins down its back)
# (its corners cut off on the slant, not rounded: a rounded end's many-sided face cuts into long blunt triangles (scripts/topo-audit's caps))
flood.append(prism("FloodBody", M["metal"], round_rect(BW, BH, 0.014, 1), PIVOT, A, VF, DF, -BT / 2, BT / 2))
for k in range(5):
    u = -0.048 + 0.024 * k
    # (its front's in the housing's back: no face there)
    flood.append(box(f"FloodFin{k}", M["metal"], PIVOT + A * u - DF * (BT / 2 + 0.006 - 0.0005), A, VF, DF, 0.004, 0.074, 0.012, caps=(True, False)))
# (the lens: the glass over the board, a millimetre proud of the housing's face, its picture's u across the lamp and v up it)
LW, LH = BW - 0.018, BH - 0.018
face = PIVOT + DF * (BT / 2 + 0.001)
def lens(bm, vert):
    corners = [face + A * (-LW / 2) + VF * (-LH / 2), face + A * (LW / 2) + VF * (-LH / 2), face + A * (LW / 2) + VF * (LH / 2), face + A * (-LW / 2) + VF * (LH / 2)]
    f = bm.faces.new([vert(c) for c in corners])
    f.smooth = False
    uv = bm.loops.layers.uv.new("UVMap")
    for lp, t in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        lp[uv].uv = t
flood.append(make("FloodLens", M["board"], lens))
# (its light's marks: its front's middle, a hair out, and a metre on along its aim)
beam = bpy.data.objects.new("FloodBeam", None)
aim = bpy.data.objects.new("FloodAim", None)
for o, p in ((beam, face + DF * 0.002), (aim, face + DF * 1.002)):
    bpy.context.collection.objects.link(o)
    o.location = P(p)
flood_root = bpy.data.objects.new("FloodLight", None)
bpy.context.collection.objects.link(flood_root)
for o in flood + [beam, aim]:
    o.parent = flood_root
print("FLOOD_TRIS", tris(flood))
print("FLOOD_AIM", tuple(round(x, 4) for x in DF), "BEAM", tuple(round(x, 4) for x in face))

models = os.path.join(PROJECT, "public", "models")
# (each its own file: the camera's parts only, then the floodlight's)
for o in flood + [beam, aim, flood_root]:
    o.hide_set(False)
export_dish(cam_root, cam + [cam_root], os.path.join(models, "securityCam.glb"), os.path.join(PROJECT, "blender", "frontwatch.blend"), None)
export_dish(flood_root, flood + [beam, aim, flood_root], os.path.join(models, "floodLight.glb"), os.path.join(PROJECT, "blender", "frontwatch.blend"), None)
print("FRONTWATCH_DONE", tris(cam), tris(flood))
