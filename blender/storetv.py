"""The stock room's wall TV (item 1395, the owner's 「增加一台掛壁電視，可以看門口監控。」, his red circle round the corner of its far end wall and the
small wall over the fridges' backs, the white plaster beside its lamp): storeTv.glb, the picture of the front door's security camera
(frontwatch.py's) on it. Hung in the corner on a swivel arm, turned half way between the two walls: out to the room's open back, where the room's
looked into from.

Made at the size it's drawn, in the stock room's units (a person about 0.9 of them tall). Its parts are in two frames, y up in both, their middles
at the height of the set's own:
- the set's ("head"): x along it (its picture's right +x, as one before it sees it), z out at the one looking, its panel's back at z = 0:
  - "TvCase": the panel, thin, its corners cut off small: its sides, its back, and the narrow black frame round its picture;
  - "TvScreen": its picture, a hair in from the frame's face (u 0..1 across it, v 0..1 up it);
  - "TvChin": the strip under the picture, a shade lighter; "TvLed": the light on it at the right;
  - "TvBack": the box of its works on the panel's back, low down, its edges cut on the slant.
- the corner's: the end wall's face at z = 0, the small wall's at x = 0, the room toward -x and +z:
  - "TvArm": the plate on the end wall, the two halves of the arm with their joint between, and the plate on the panel's back (made for the set
    at HEAD_AT turned TURN: storeTv.tsx puts it there);
  - "TvDuct": the white cable cover down the end wall in the corner to the panelling's rail;
  - "TvCable": the cable from the set's back to it.

Run:
    blender -b --factory-startup --python blender/storetv.py -- <project path>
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

# the panel (its picture 16:9), its frame 7 mm round it
PIC_W, PIC_H = 0.446, 0.250875
EDGE, CHIN, THICK = 0.007, 0.014, 0.016
W, H = PIC_W + 2 * EDGE, PIC_H + EDGE + CHIN
CUT = 0.005                            # its corners cut off
# where the set is in the corner (its panel's back's middle), and how it's turned (about the upright, from facing straight out of the end wall): its
# back's ends 1.2 cm off either wall
GAP = 0.012
TURN = math.radians(-45)
HEAD_AT = (-(W / 2) * math.cos(TURN) - GAP, 0.0, (W / 2) * -math.sin(TURN) + GAP)
DUCT_TO = -0.5575                      # the panelling's rail's top (0.9125), under its middle (hung at 1.47)


def P(v):
    """the game's frame (y up, z out) to Blender's (z up, -y out)"""
    return Vector((v[0], -v[2], v[1]))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


M = {
    "case": pbr("TvBlack", lin("#1b1d20"), rough=0.35),
    "back": pbr("TvBack", lin("#2b2e32"), rough=0.6),
    "chin": pbr("TvChin", lin("#33373c"), rough=0.4),
    "metal": pbr("TvMetal", lin("#50555a"), rough=0.5, metal=0.3),
    "screen": pbr("TvScreen", lin("#0b0f13"), rough=0.15),
    "led": pbr("TvLed", lin("#c23a2c"), rough=0.3),
    "duct": pbr("TvDuct", lin("#dcd8cd"), rough=0.6),
}
parts = []


def make(name, mat, faces, uvs=None):
    """a mesh of `faces` (each its points in the game's frame, wound outward); `uvs`, each face's points' places on its picture"""
    bm = bmesh.new()
    at = {}
    uvl = bm.loops.layers.uv.new("UVMap") if uvs else None
    for k, f in enumerate(faces):
        vs = []
        for p in f:
            key = tuple(round(c, 6) for c in p)
            if key not in at:
                at[key] = bm.verts.new(P(p))
            vs.append(at[key])
        face = bm.faces.new(vs)
        face.smooth = False
        if uvs:
            for lp, t in zip(face.loops, uvs[k]):
                lp[uvl].uv = t
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    parts.append(o)
    return o


def box(x0, x1, y0, y1, z0, z1, skip=""):
    """a box's faces, less those `skip` names (L, R, B, T, K back, F front)"""
    q = {
        "F": [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
        "K": [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)],
        "L": [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)],
        "R": [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)],
        "T": [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)],
        "B": [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)],
    }
    return [f for k, f in q.items() if k not in skip]


def frustum(x0, x1, y0, y1, z0, z1, slant):
    """a box on the panel's back, its back (at z0) smaller by `slant` all round, its front (at z1, against the panel) open"""
    a = [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    b = [(x0 + slant, y0 + slant, z0), (x1 - slant, y0 + slant, z0), (x1 - slant, y1 - slant, z0), (x0 + slant, y1 - slant, z0)]
    fs = [list(reversed(b))]
    for i in range(4):
        j = (i + 1) % 4
        fs.append([b[i], b[j], a[j], a[i]])
    return fs


def out_of_head(p):
    """a point in the set's frame, in the corner's"""
    c, s = math.cos(TURN), math.sin(TURN)
    return (HEAD_AT[0] + c * p[0] + s * p[2], HEAD_AT[1] + p[1], HEAD_AT[2] - s * p[0] + c * p[2])


def bar(a, b, half, y0, y1):
    """a flat bar from a to b (x, z), `half` its thickness each side, from y0 up to y1: its two sides, its top and its foot (its ends in its joints)"""
    dx, dz = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dz)
    ex, ez = -dz / n * half, dx / n * half     # (to one side)
    l0, l1, r0, r1 = (a[0] + ex, a[1] + ez), (b[0] + ex, b[1] + ez), (a[0] - ex, a[1] - ez), (b[0] - ex, b[1] - ez)
    up = lambda p, y: (p[0], y, p[1])
    return [
        [up(l0, y0), up(l1, y0), up(l1, y1), up(l0, y1)],
        [up(r1, y0), up(r0, y0), up(r0, y1), up(r1, y1)],
        [up(l0, y1), up(l1, y1), up(r1, y1), up(r0, y1)],
        [up(l1, y0), up(l0, y0), up(r0, y0), up(r1, y0)],
    ]


def post(c, r, n, y0, y1, a0=0.0):
    """an upright round of n sides about c (x, z), its top and foot a ladder across"""
    ring = [(c[0] + r * math.cos(a0 + 2 * math.pi * k / n), c[1] + r * math.sin(a0 + 2 * math.pi * k / n)) for k in range(n)]
    fs = []
    for k in range(n):
        p, q = ring[k], ring[(k + 1) % n]
        fs.append([(q[0], y0, q[1]), (p[0], y0, p[1]), (p[0], y1, p[1]), (q[0], y1, q[1])])
    for i in range(n // 2 - 1):
        q = [ring[i], ring[i + 1], ring[n - 2 - i], ring[n - 1 - i]]
        fs.append([(x, y1, z) for x, z in reversed(q)])
        fs.append([(x, y0, z) for x, z in q])
    return fs


# ---- the panel: an eight-sided outline (its corners cut), its sides, its back, the frame round the picture
hw, hh = W / 2, H / 2
BACK, FACE = 0.0, THICK
out = [(hw - CUT, -hh), (hw, -hh + CUT), (hw, hh - CUT), (hw - CUT, hh), (-hw + CUT, hh), (-hw, hh - CUT), (-hw, -hh + CUT), (-hw + CUT, -hh)]
py1 = hh - EDGE                        # the picture's top
py0 = py1 - PIC_H                      # and its foot (the chin's top)
px = PIC_W / 2
sides = []
for i in range(8):
    j = (i + 1) % 8
    (x0, y0), (x1, y1) = out[i], out[j]
    sides.append([(x0, y0, BACK), (x1, y1, BACK), (x1, y1, FACE), (x0, y0, FACE)])
# (its back: three strips across, no many-sided face)
back = [
    [(hw - CUT, -hh, BACK), (-hw + CUT, -hh, BACK), (-hw, -hh + CUT, BACK), (hw, -hh + CUT, BACK)],
    [(hw, -hh + CUT, BACK), (-hw, -hh + CUT, BACK), (-hw, hh - CUT, BACK), (hw, hh - CUT, BACK)],
    [(hw, hh - CUT, BACK), (-hw, hh - CUT, BACK), (-hw + CUT, hh, BACK), (hw - CUT, hh, BACK)],
]
# (the frame's face: either side and over the picture, its corners its outline's; and the picture's recess, its four sides in to the glass)
GLASS = FACE - 0.0016
F = FACE
frame = [
    [(px, py0, F), (hw, -hh + CUT, F), (hw, hh - CUT, F), (px, py1, F)],
    [(-hw, -hh + CUT, F), (-px, py0, F), (-px, py1, F), (-hw, hh - CUT, F)],
    [(-px, py1, F), (px, py1, F), (hw - CUT, hh, F), (-hw + CUT, hh, F)],
    [(px, py1, F), (hw, hh - CUT, F), (hw - CUT, hh, F)],
    [(-hw, hh - CUT, F), (-px, py1, F), (-hw + CUT, hh, F)],
]
recess = [
    [(-px, py0, F), (-px, py0, GLASS), (-px, py1, GLASS), (-px, py1, F)],
    [(px, py0, GLASS), (px, py0, F), (px, py1, F), (px, py1, GLASS)],
    [(-px, py1, GLASS), (px, py1, GLASS), (px, py1, F), (-px, py1, F)],
    [(-px, py0, F), (px, py0, F), (px, py0, GLASS), (-px, py0, GLASS)],
]
make("TvCase", M["case"], sides + back + frame + recess)
# (the chin: under the picture, the panel's face there)
make("TvChin", M["chin"], [
    [(-px, py0, F), (-hw, -hh + CUT, F), (-hw + CUT, -hh, F)],
    [(-px, py0, F), (-hw + CUT, -hh, F), (hw - CUT, -hh, F), (px, py0, F)],
    [(px, py0, F), (hw - CUT, -hh, F), (hw, -hh + CUT, F)],
])
make("TvScreen", M["screen"], [[(-px, py0, GLASS), (px, py0, GLASS), (px, py1, GLASS), (-px, py1, GLASS)]], [[(0, 0), (1, 0), (1, 1), (0, 1)]])
# (its light: on the chin at the right, 0.6 mm proud of it)
lx, ly = px - 0.015, (py0 - hh) / 2
make("TvLed", M["led"], [[(lx - 0.004, ly - 0.002, F + 0.0006), (lx + 0.004, ly - 0.002, F + 0.0006), (lx + 0.004, ly + 0.002, F + 0.0006), (lx - 0.004, ly + 0.002, F + 0.0006)]])
# (the box of its works, under the arm's plate)
WORKS = 0.014
make("TvBack", M["back"], frustum(-0.135, 0.135, -hh + 0.02, -0.012, BACK - WORKS, BACK, 0.006))

# ---- the arm, from above a bent elbow in the corner: a plate on the end wall, a bar out from it to the joint, a bar on to the plate on the panel's back
Y0, Y1, MID = 0.034, 0.052, 0.043      # the bars' foot and top, their middle's height
SET = 0.022                            # how far behind the panel its plate's knuckle is
wall = (-0.062, 0.022)                 # the wall's knuckle (x, z)
q = out_of_head((0, 0, -SET))
head = (q[0], q[2])
d = math.hypot(head[0] - wall[0], head[1] - wall[1])
ARM = 0.104                            # each half's length
h = math.sqrt(ARM * ARM - d * d / 4)
ux, uz = (head[0] - wall[0]) / d, (head[1] - wall[1]) / d
elbow = ((wall[0] + head[0]) / 2 + uz * h, (wall[1] + head[1]) / 2 - ux * h)
arm = box(wall[0] - 0.02, wall[0] + 0.02, MID - 0.045, MID + 0.045, 0.0003, 0.006, skip="K")
arm += box(wall[0] - 0.008, wall[0] + 0.008, Y0 - 0.005, Y1 + 0.005, 0.006, wall[1] + 0.008, skip="K")
arm += bar(wall, elbow, 0.0055, Y0, Y1)
arm += post(elbow, 0.0115, 6, Y0 - 0.004, Y1 + 0.004, a0=0.35)
arm += bar(elbow, head, 0.0055, Y0 + 0.0025, Y1 - 0.0025)
plate = box(-0.045, 0.045, MID - 0.045, MID + 0.045, -0.005, BACK, skip="F") + box(-0.008, 0.008, Y0 - 0.005, Y1 + 0.005, -SET - 0.008, -0.005, skip="F")
arm += [[out_of_head(p) for p in f] for f in plate]
make("TvArm", M["metal"], arm)

# ---- the cable's cover in the corner, down the end wall to the panelling's rail; and the cable to it from the set's works
DX = -0.026
make("TvDuct", M["duct"], box(DX - 0.008, DX + 0.008, DUCT_TO, -0.06, 0.0003, 0.0065, skip="KB"))
a = out_of_head((0.07, -0.05, -WORKS + 0.002))
b = (DX, -0.062, 0.0038)
pts = [Vector(a), Vector(a).lerp(Vector(b), 0.34) + Vector((0, -0.032, 0)), Vector(a).lerp(Vector(b), 0.74) + Vector((0, -0.03, 0)), Vector(b) + Vector((0, 0.004, 0))]
# (its end comes up and over into the cover's top)
R, rings = 0.0032, []
for i, p in enumerate(pts):
    t = (pts[min(i + 1, 3)] - pts[max(i - 1, 0)]).normalized()
    e1 = t.cross(Vector((0, 1, 0))).normalized()
    e2 = t.cross(e1).normalized()
    rings.append([p + e1 * (R * math.cos(2 * math.pi * k / 3 + 0.5)) + e2 * (R * math.sin(2 * math.pi * k / 3 + 0.5)) for k in range(3)])
cable = []
for i in range(3):
    for k in range(3):
        m = (k + 1) % 3
        cable.append([tuple(rings[i][k]), tuple(rings[i][m]), tuple(rings[i + 1][m]), tuple(rings[i + 1][k])])
make("TvCable", M["case"], cable)

root = bpy.data.objects.new("StoreTv", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
n = sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons)
print("STORETV_TRIS", n, {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts})
print("STORETV_AT", [round(v, 5) for v in HEAD_AT], "ELBOW", [round(v, 4) for v in elbow], "HEAD", [round(v, 4) for v in head], "SIZE", round(W, 4), round(H, 4), "PIC", PIC_W, PIC_H, "PIC_Y", round((py0 + py1) / 2, 5), "GLASS", GLASS)
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "storeTv.glb"), os.path.join(PROJECT, "blender", "storetv.blend"), None)
print("STORETV_DONE")
