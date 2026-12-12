"""The shop's TV over the way in (item 1598, the owner's 「這邊塞一台電視」, his red box round the dark board over the noren, inside, between the
exit sign and the lanterns): doorTv.glb, a flat panel on a tilting wall bracket, its top tipped out ten degrees so it looks down the room at the
seats. What's on it (the evening's ball game, the late news, the weather on the hour) is drawn by the game (shops/grill/dining/doorTvShows).

Made at the size it's drawn, in the bar's units (the door's frame: a person about 0.9 of them tall, the door 1.7). One frame for all its parts,
y up: x along it (its picture's right +x, as one before it sees it), z out at the one looking; its origin the middle of the bracket's back,
against the shop front's board (doorTv.tsx hangs it there, turned to face the room):
  - "TvCase": the panel, thin, its corners cut off small: its sides, its back, and the narrow black frame round its picture;
  - "TvScreen": its picture, a hair in from the frame's face (u 0..1 across it, v 0..1 up it);
  - "TvTicker": the strip over the foot of the picture the news' ticker runs along, a hair before the glass (u 0..1 across, v 0..1 up);
  - "TvChin": the strip under the picture, a shade lighter;
  - "TvBack": the box of its works on the panel's back, its edges cut on the slant;
  - "TvMount": the bracket: the plate on the board and its two arms out to the works' back.

Run:
    blender -b --factory-startup --python blender/doortv.py -- <project path>
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)

# the panel (its picture 16:9), its frame 8 mm round it, its chin under it
PIC_W, PIC_H = 0.640, 0.360
EDGE, CHIN, THICK = 0.008, 0.016, 0.018
W, H = PIC_W + 2 * EDGE, PIC_H + EDGE + CHIN
CUT = 0.006                            # its corners cut off
TICK_H = PIC_H / 8                     # the ticker's strip (36 of the picture's 288 rows)
# its top tipped out toward the room, about its middle; where its middle (on its back) is from the bracket's (the works' middle level with the
# plate's, the bracket's arms 12 mm from the plate's face to the works' at their nearest)
TILT = math.radians(10)
WORKS = 0.016                          # the works' box, how deep
WORKS_X, WORKS_V0, WORKS_V1 = 0.20, -0.04, 0.12
TY = -((WORKS_V0 + WORKS_V1) / 2) * math.cos(TILT)
TZ = 0.046
# the bracket: its plate on the board, its arms
PLATE_X, PLATE_Y, PLATE_T = 0.13, 0.06, 0.006
ARM_X, ARM_HALF, ARM_Y = 0.10, 0.004, 0.05


def P(v):
    """the game's frame (y up, z out) to Blender's (z up, -y out)"""
    return Vector((v[0], -v[2], v[1]))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def tipped(p):
    """a point in the panel's own frame (its back's middle at 0, v up it, w out of its face) where it hangs, tipped"""
    x, v, w = p
    c, s = math.cos(TILT), math.sin(TILT)
    return (x, v * c - w * s + TY, v * s + w * c + TZ)


M = {
    "case": pbr("TvBlack", lin("#1b1d20"), rough=0.35),
    "back": pbr("TvBack", lin("#2b2e32"), rough=0.6),
    "chin": pbr("TvChin", lin("#33373c"), rough=0.4),
    "metal": pbr("TvMetal", lin("#50555a"), rough=0.5, metal=0.3),
    "screen": pbr("TvScreen", lin("#0b0f13"), rough=0.15),
}
parts = []


def make(name, mat, faces, uvs=None, tip=True):
    """a mesh of `faces` (each its points in the panel's frame, or the bracket's if not `tip`, wound outward); `uvs`, each face's points' places
    on its picture"""
    import bmesh
    bm = bmesh.new()
    at = {}
    uvl = bm.loops.layers.uv.new("UVMap") if uvs else None
    for k, f in enumerate(faces):
        vs = []
        for p in f:
            q = tipped(p) if tip else p
            key = tuple(round(c, 6) for c in q)
            if key not in at:
                at[key] = bm.verts.new(P(q))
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
# (the ticker's strip: 0.8 mm before the glass, still behind the frame's face)
TK = GLASS + 0.0008
make("TvTicker", M["screen"], [[(-px, py0, TK), (px, py0, TK), (px, py0 + TICK_H, TK), (-px, py0 + TICK_H, TK)]], [[(0, 0), (1, 0), (1, 1), (0, 1)]])
# (the box of its works, where the bracket's arms take it)
make("TvBack", M["back"], frustum(-WORKS_X, WORKS_X, WORKS_V0, WORKS_V1, BACK - WORKS, BACK, 0.006))

# ---- the bracket: the plate on the board (its back 0.3 mm off it), its two arms from the plate's face to the works' back (their ends against
# them left open: nothing coplanar)
mount = box(-PLATE_X, PLATE_X, -PLATE_Y, PLATE_Y, 0.0003, PLATE_T, skip="K")
c, s = math.cos(TILT), math.sin(TILT)


def on_works(x, y):
    """the point of the works' back at height y (the bracket's frame) over x"""
    w = -WORKS
    v = (y - TY + w * s) / c
    return tipped((x, v, w))


for side in (-1, 1):
    x0, x1 = side * ARM_X - ARM_HALF, side * ARM_X + ARM_HALF
    b00, b10, b01, b11 = (x0, -ARM_Y, PLATE_T), (x1, -ARM_Y, PLATE_T), (x0, ARM_Y, PLATE_T), (x1, ARM_Y, PLATE_T)
    f00, f10, f01, f11 = on_works(x0, -ARM_Y), on_works(x1, -ARM_Y), on_works(x0, ARM_Y), on_works(x1, ARM_Y)
    mount += [
        [b00, f00, f01, b01],          # its left side (x0), out to -x
        [f10, b10, b11, f11],          # its right side
        [b01, f01, f11, b11],          # its top
        [f00, b00, b10, f10],          # its foot
    ]
make("TvMount", M["metal"], mount, tip=False)

root = bpy.data.objects.new("DoorTv", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
n = sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons)
print("DOORTV_TRIS", n, {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts})
lo = [min(v.co[i] for o in parts for v in o.data.vertices) for i in range(3)]
hi = [max(v.co[i] for o in parts for v in o.data.vertices) for i in range(3)]
# (in the game's frame: x, y up, z out)
print("DOORTV_BOX x", round(lo[0], 4), round(hi[0], 4), "y", round(lo[2], 4), round(hi[2], 4), "z", round(-hi[1], 4), round(-lo[1], 4))
print("DOORTV_SIZE", round(W, 4), round(H, 4), "PIC", PIC_W, PIC_H, "TY", round(TY, 5), "TZ", TZ, "GLASS", GLASS, "TICK", round(TICK_H, 4))
for name, p in (("works_low_back", tipped((0, WORKS_V0 + 0.006, -WORKS))), ("panel_low_back", tipped((0, -hh, 0))), ("panel_top_face", tipped((0, hh, F))),
                ("rail_zone_back", tipped((0, (-0.151 - TY) / c, 0)))):
    print("DOORTV_AT", name, [round(v, 4) for v in p])
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "doorTv.glb"), os.path.join(PROJECT, "blender", "doortv.blend"), None)
print("DOORTV_DONE")
