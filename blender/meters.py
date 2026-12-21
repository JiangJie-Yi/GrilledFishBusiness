"""The shop's two meters (items 1715 and 1716): the electricity meter on the front wall (the owner's: 「增加一個水表」「電表才對」) and the
water meter in the yard behind (「水表放後院」), both of the kinds a shop in Taiwan has, their readings the game's (game/money/utilities.ts).

elecMeter.glb (three's frame: y up, its front toward +z, its back on the wall at z = 0, its box's middle at the origin):
- (item 1817) "ElecBoard0-2" (three cedar boards), "ElecBatten0-1", "ElecHood", "ElecHoodLip", "ElecBracket0-1" (a little copper roof), "ElecBase",
  "ElecRing", "ElecDial" (the round face: the game's picture's upper two thirds), "ElecDome" (its glass), "ElecDisc" (the aluminium disc, its
  origin at its middle: the game turns it about y with the load; "ElecDiscMark" on it, red), "ElecTerm", "ElecSeal", "ElecSealWire", "ElecLink0-1",
  "ElecSwitchBox", "ElecLever", "ElecLeverSlot", "ElecPlate" (the notice: the picture's lower third), "ElecScrew0-3", "ElecConduit" (the pipe the
  cable comes down in from above, CONDUIT long), "ElecClip", "ElecOutPipe", "ElecWallBox" (the cable's way out under it, into the wall)
waterMeter.glb (item 1779: a box sunk in the earth, as a yard in Taiwan has one; the earth's level at y = 0, its middle at the origin, its
front toward +z):
- "WaterFrame" (the concrete box's rim, a few centimetres out of the earth, its outside on down into it a little: its top round the lid,
  the rebate the lid lies in and the ledge under it), "WaterPit" (its walls inside, down into the earth, darker), "WaterPitFloor" (the
  damp soil at its foot), "WaterHole" (a face over the pit at the earth's level, drawn by the game as depth only: the earth (drawn see-
  through, after everything solid) is kept out of the pit by it, so what's under the earth's level in there is seen)
- "WaterLid" (the blue plastic lid lying shut in the rebate, its origin on its hinge, the back edge of its top: the game swings it open
  about its own x; one picture of its own, the game's: its top the words cast in it, its underside the ribs, its edges plain blue)
- "WaterPipe" (the main through the pit, in at the one wall and out at the other), "WaterBodyPipe" (the brass meter's body on it),
  "WaterBody" (its register, up to the bezel round the dial), "WaterDial" (its face, the game's picture: the wheels and the marks, a little
  wider than the bezel's opening, its edge under it), "WaterPointer" (the red pointer, about its own middle (y): the game turns it with the
  water that runs)

Run:
    blender -b --factory-startup --python blender/meters.py -- <project path> [conduit length] [preview.png]
(the conduit's 0.419 by default: as the electricity meter was made and is drawn (item 1715), up its wall to the top)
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
# (item 1779: 0.419, the length elecMeter.glb was made with and is drawn at; run again with the 0.9 it had here, the conduit came out 0.48
# longer, up past the wall's top)
CONDUIT = float(argv[1]) if len(argv) > 1 else 0.419
PREVIEW = argv[2] if len(argv) > 2 else None


def P(x, y, z):
    """three's frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def mesh_of(name, bm, mat, smooth=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = smooth
    return o


def lathe(name, prof, segs, mat, at=(0.0, 0.0, 0.0), cap0=True, cap1=True, smooth=True, axis="y"):
    """a turned piece about three's y (or x, or z: `axis`) through `at`: `prof` (radius, along) from its foot, `segs` round (no more than
    24); its ends shut with ladders (never a fan), flat-shaded"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()

    def pt(r, a, t):
        c, s = r * math.cos(a), r * math.sin(a)
        if axis == "y":
            return P(at[0] + c, at[1] + t, at[2] + s)
        if axis == "x":
            return P(at[0] + t, at[1] + c, at[2] + s)
        return P(at[0] + c, at[1] + s, at[2] + t)

    rings = [[bm.verts.new(pt(r, 2 * math.pi * i / segs, t)) for i in range(segs)] for (r, t) in prof]
    for k in range(len(rings) - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            f = bm.faces.new((rings[k][i], rings[k][i2], rings[k + 1][i2], rings[k + 1][i]))
            for lp, uv in zip(f.loops, ((i / segs, k), ((i + 1) / segs, k), ((i + 1) / segs, k + 1), (i / segs, k + 1))):
                lp[uvl].uv = (uv[0], uv[1] / max(1, len(prof) - 1))
    ends = []
    for k, on in ((0, cap0), (len(rings) - 1, cap1)):
        if on and prof[k][0] > 1e-4:
            for f in ladder_fill(bm, rings[k]):
                ends.append(f)
                for lp in f.loops:
                    lp[uvl].uv = (0.5, 0.5)
    o = mesh_of(name, bm, mat, smooth)
    n = len(o.data.polygons) - len(ends)
    for p in o.data.polygons[n:]:
        p.use_smooth = False
    return o


def disc(name, r, segs, y, mat, at=(0.0, 0.0), uv=(0.0, 0.0, 1.0, 1.0)):
    """a flat round face looking up (three's y) at height y, laddered; its UVs laid flat over it into the rectangle `uv` (u0, v0, u1, v1),
    for a picture on it"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    ring = [bm.verts.new(P(at[0] + r * math.cos(2 * math.pi * i / segs), y, at[1] - r * math.sin(2 * math.pi * i / segs))) for i in range(segs)]
    faces = ladder_fill(bm, ring)
    u0, v0, u1, v1 = uv
    for f in faces:
        for lp in f.loops:
            x, z = lp.vert.co.x - at[0], -lp.vert.co.y - at[1]
            # (looking down on it, its top (-z, away from the viewer at its front) the picture's top)
            lp[uvl].uv = (u0 + (x / r * 0.5 + 0.5) * (u1 - u0), v0 + (-z / r * 0.5 + 0.5) * (v1 - v0))
    o = mesh_of(name, bm, mat)
    return o


def hexa(name, pts, mat, uvs=None):
    """a six-faced block from its eight corners (three's frame): 0-3 its foot round, 4-7 its top over them"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    v = [bm.verts.new(P(*p)) for p in pts]
    for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        f = bm.faces.new([v[i] for i in q])
        for lp, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            lp[uvl].uv = uv
    return mesh_of(name, bm, mat)


def box(name, x0, x1, y0, y1, z0, z1, mat):
    return hexa(name, [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], mat)


def quad(name, pts, mat, uvs=((0, 0), (1, 0), (1, 1), (0, 1))):
    """one face (three's frame), its UVs `uvs` from its first corner"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
    for lp, uv in zip(f.loops, uvs):
        lp[uvl].uv = uv
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def flat_uv(o, size):
    """its UVs laid flat over each face from the side it looks to, `size` metres to the picture (the grain, the stone, no face stretching it)"""
    me = o.data
    uv = me.uv_layers.active or me.uv_layers.new()
    for f in me.polygons:
        n = f.normal
        for li in f.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            a = (c.x, c.y) if abs(n.z) >= max(abs(n.x), abs(n.y)) else ((c.y, c.z) if abs(n.x) > abs(n.y) else (c.x, c.z))
            uv.data[li].uv = (a[0] / size + 0.5, a[1] / size + 0.5)
    return o


def tris(parts):
    return {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts if o.type == "MESH"}


bpy.ops.wm.read_factory_settings(use_empty=True)
M = {
    "dark": pbr("MeterDark", (0.1, 0.1, 0.11), rough=0.55),
    "face": pbr("ElecFacePic", (1, 1, 1), rough=0.4),
    "glass": pbr("MeterGlass", (0.75, 0.85, 0.9), rough=0.08),
    "lead": pbr("MeterLead", (0.5, 0.5, 0.52), rough=0.45, metal=0.8),
    "pvc": pbr("ConduitGrey", (0.7, 0.71, 0.7), rough=0.45),
    "concrete": pbr("WaterConcrete", (0.55, 0.54, 0.51), rough=0.9),
    "pic": pbr("WaterMeterPic", (1, 1, 1), rough=0.5),
    "iron": pbr("WaterPipeIron", (0.38, 0.4, 0.42), rough=0.5, metal=0.6),
    "brass": pbr("WaterBrass", (0.72, 0.55, 0.25), rough=0.35, metal=1.0),
    "red": pbr("WaterPointerRed", (0.85, 0.1, 0.08), rough=0.4),
    "pitwall": pbr("WaterPitWall", (0.25, 0.245, 0.23), rough=0.95),
    "soil": pbr("WaterPitSoil", (0.12, 0.09, 0.065), rough=1.0),
    "lid": pbr("WaterLidPic", (0.18, 0.42, 0.7), rough=0.6),
    "hole": pbr("WaterHoleMask", (0.0, 0.0, 0.0), rough=1.0),
    "wood": pbr("MeterWood", (0.23, 0.13, 0.065), rough=0.8),
    "woodDark": pbr("MeterWoodDark", (0.1, 0.055, 0.03), rough=0.85),
    "patina": pbr("MeterPatina", (0.13, 0.32, 0.25), rough=0.7),
    "brassE": pbr("MeterBrass", (0.62, 0.42, 0.14), rough=0.4, metal=0.8),
    "alu": pbr("MeterAlu", (0.7, 0.72, 0.74), rough=0.3, metal=0.8),
    "cream": pbr("MeterCream", (0.66, 0.6, 0.47), rough=0.6),
    "woodE": pbr("WaterPostWood", (0.3, 0.19, 0.1), rough=0.8),
    "stone": pbr("WaterStonePic", (0.5, 0.49, 0.45), rough=0.9),
    "lever": pbr("WaterLeverBlue", (0.05, 0.2, 0.55), rough=0.5),
    "castiron": pbr("WaterCastIron", (0.05, 0.065, 0.08), rough=0.6),
}

# =====================================================================
# The electricity meter: a grey steel cabinet on the wall, the smart meter in it seen through its window
# =====================================================================
# (item 1817, the owner's 「水錶這樣做有點陽春，電錶也是」: the grey cabinet with a smart meter in it out, an old house's meter in: three cedar boards on
# the wall under a little copper roof gone green, on them the round meter under its glass dome, its aluminium disc turning in it with the
# load, its black terminal cover sealed, the main switch in its box under that, the cable down to both in its pipe)
EW, EH, ED = 0.30, 0.46, 0.022
DY, DR = 0.075, 0.078        # the dial's middle, its radius
elec = []


def cb(name, x0, x1, y0, y1, z0, z1, bev, mat, segs=1):
    """a block with its edges taken off (common.chunky_box), in three's frame"""
    return chunky_box(name, x0, x1, -z1, -z0, y0, y1, bev, segs, mat, mat, bottom=True)


def round_face(name, r, segs, z, mat, at, uv):
    """a flat round face looking out (three's +z), laddered; its UVs laid flat over it into the rectangle `uv` (u0, v0, u1, v1)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    ring = [bm.verts.new(P(at[0] + r * math.cos(2 * math.pi * i / segs), at[1] + r * math.sin(2 * math.pi * i / segs), z)) for i in range(segs)]
    u0, v0, u1, v1 = uv
    for f in ladder_fill(bm, ring):
        for lp in f.loops:
            lp[uvl].uv = (u0 + ((lp.vert.co.x - at[0]) / r * 0.5 + 0.5) * (u1 - u0), v0 + ((lp.vert.co.z - at[1]) / r * 0.5 + 0.5) * (v1 - v0))
    return mesh_of(name, bm, mat)


y0, y1 = -0.262, 0.198
for i in range(3):
    x = -EW / 2 + i * (EW + 0.003) / 3
    elec.append(cb(f"ElecBoard{i}", x, x + (EW - 0.006) / 3, y0 + (0.004 if i == 1 else 0.0), y1, 0.0, ED, 0.004, M["wood"]))
# (the two battens they're nailed to, seen at their ends)
for k, y in enumerate((-0.215, 0.165)):
    elec.append(box(f"ElecBatten{k}", -EW / 2 - 0.006, EW / 2 + 0.006, y - 0.012, y + 0.012, 0.0, 0.012, M["woodDark"]))
# (the roof: copper gone green, over the boards by 1.5 cm each side, sloping down to its front, its lip turned down; a bracket under each end)
hy, hx, hz = y1 + 0.004, EW / 2 + 0.015, 0.175
elec.append(hexa("ElecHood", [(-hx, hy, 0.0), (hx, hy, 0.0), (hx, hy, hz), (-hx, hy, hz),
                              (-hx, hy + 0.042, 0.0), (hx, hy + 0.042, 0.0), (hx, hy + 0.008, hz), (-hx, hy + 0.008, hz)], M["patina"]))
elec.append(box("ElecHoodLip", -hx, hx, hy - 0.012, hy + 0.0075, hz + 0.0005, hz + 0.005, M["patina"]))
for k, s in enumerate((-1, 1)):
    x = s * (EW / 2 - 0.018)
    elec.append(hexa(f"ElecBracket{k}", [(x - 0.007, hy - 0.05, ED), (x + 0.007, hy - 0.05, ED), (x + 0.007, hy - 0.05, ED + 0.012), (x - 0.007, hy - 0.05, ED + 0.012),
                                         (x - 0.007, hy - 0.001, ED), (x + 0.007, hy - 0.001, ED), (x + 0.007, hy - 0.001, ED + 0.1), (x - 0.007, hy - 0.001, ED + 0.1)], M["woodDark"]))
# (the meter: its black base, a brass ring round its glass, its dial, the glass's dome over it, the disc through the dial's slot)
elec.append(lathe("ElecBase", [(0.1, ED), (0.1, 0.04), (0.092, 0.05)], 20, M["dark"], at=(0.0, DY, 0.0), axis="z", cap0=False))
elec.append(lathe("ElecRing", [(0.094, 0.049), (0.096, 0.056), (0.0885, 0.061)], 20, M["brassE"], at=(0.0, DY, 0.0), axis="z", cap0=False, cap1=False))
elec.append(round_face("ElecDial", DR, 20, 0.058, M["face"], (0.0, DY), (0.0, 1 / 3, 1.0, 1.0)))
elec.append(lathe("ElecDome", [(0.087, 0.056), (0.087, 0.1), (0.078, 0.122), (0.056, 0.132)], 20, M["glass"], at=(0.0, DY, 0.0), axis="z", cap0=False))
rotor = lathe("ElecDisc", [(0.049, -0.002), (0.049, 0.002)], 20, M["alu"], axis="y")
rotor.location = P(0.0, DY - 0.0213, 0.058)
mark = box("ElecDiscMark", -0.006, 0.006, -0.0026, 0.0026, 0.036, 0.0498, M["red"])
mark.parent = rotor
elec += [rotor, mark]
# (its terminals' cover, black, sealed: the wire and the lead; two short pipes down to the switch's box, a lever on it, the notice)
elec.append(cb("ElecTerm", -0.062, 0.062, -0.09, -0.027, ED, 0.066, 0.006, M["dark"]))
elec.append(box("ElecSealWire", 0.0335, 0.0355, -0.112, -0.07, 0.067, 0.069, M["lead"]))
elec.append(lathe("ElecSeal", [(0.009, 0.0665), (0.009, 0.0725)], 10, M["lead"], at=(0.0345, -0.12, 0.0), axis="z"))
for k, x in enumerate((-0.03, 0.0)):
    elec.append(lathe(f"ElecLink{k}", [(0.007, -0.137), (0.007, -0.088)], 8, M["dark"], at=(x, 0.0, 0.042), cap0=False, cap1=False))
elec.append(cb("ElecSwitchBox", -0.062, 0.062, -0.24, -0.135, ED, 0.06, 0.007, M["cream"]))
elec.append(box("ElecLeverSlot", -0.012, 0.012, -0.176, -0.145, 0.06, 0.062, M["dark"]))
elec.append(box("ElecLever", -0.007, 0.007, -0.163, -0.147, 0.062, 0.082, M["red"]))
elec.append(quad("ElecPlate", [(-0.05, -0.231, 0.0612), (0.05, -0.231, 0.0612), (0.05, -0.183, 0.0612), (-0.05, -0.183, 0.0612)], M["face"],
                 uvs=((0.0, 0.0), (1.0, 0.0), (1.0, 0.32), (0.0, 0.32))))
for k, (x, y) in enumerate(((-0.135, -0.245), (0.135, -0.245), (-0.135, 0.12), (0.135, 0.12))):
    elec.append(lathe(f"ElecScrew{k}", [(0.006, ED), (0.005, ED + 0.003)], 8, M["brassE"], at=(x, y, 0.0), axis="z", cap0=False))
# (the conduit: down the wall from above into the roof's top, 4.5 cm off the wall, its saddle screwed to the wall)
cz, cr = 0.045, 0.016
top = hy + 0.042 - (0.034 * cz / hz)
elec.append(lathe("ElecConduit", [(cr, top - 0.004), (cr, 0.2328 + CONDUIT)], 12, M["pvc"], at=(-0.08, 0.0, cz), cap0=False))
elec.append(box("ElecClip", -0.08 - 0.03, -0.08 + 0.03, top + 0.1, top + 0.125, 0.0, cz + cr + 0.004, M["pvc"]))
# (the cable's way out: a short pipe down from the switch's box into a fitting on the wall)
elec.append(lathe("ElecOutPipe", [(0.014, -0.305), (0.014, -0.237)], 12, M["pvc"], at=(0.03, 0.0, 0.042), cap0=False, cap1=False))
elec.append(cb("ElecWallBox", 0.03 - 0.035, 0.03 + 0.035, -0.37, -0.303, 0.0, 0.075, 0.005, M["pvc"]))

for o in elec:
    if o.name.startswith("ElecBoard"):
        flat_uv(o, 0.5)
eroot = bpy.data.objects.new("ElecMeter", None)
bpy.context.collection.objects.link(eroot)
for o in elec:
    if o.parent is None:
        o.parent = eroot
et = tris(elec)
print("ELEC_TRIS", sum(et.values()), et)

# =====================================================================
# The water meter (item 1779, the owner's 「水表這樣很怪」 of item 1716's: a concrete box standing on the earth, its lid propped open): a
# box sunk in the earth as a yard in Taiwan has one, only its rim a few centimetres out of it, a blue plastic lid lying shut in the rim's
# rebate, the brass meter down in the pit under it on the main (the game swings the lid open as it's pointed at)
# =====================================================================
BW, BD = 0.42, 0.3           # the box's outside, across and front to back (as item 1716's: its place and its patch of bare earth kept)
RH = 0.035                   # its rim's top over the earth (2.6 cm at METER_K: about the gutter's curb's 2.4)
RIM = 0.022                  # the rim's top round the lid
WALL = 0.035                 # the wall's thickness under the lid's ledge
LEDGE = RH - 0.015           # the ledge the lid lies on, in the rim's rebate
SUNK = 0.02                  # the rim's outside on down into the earth: no gap at its foot from any side
FLOOR = -0.09                # the pit's floor (12.5 cm under the rim's top)
HOLE_Y = 0.004               # the earth's hole (WaterHole), 3 mm over the earth at METER_K (its shadow's plane at 1.5)
LT = 0.016                   # the lid's thickness: its top 2 mm proud of the rim's, its underside 1 mm over the ledge
ox, oz = BW / 2, BD / 2
ux, uz = ox - RIM, oz - RIM
ix, iz = ox - WALL, oz - WALL
water = []


def rect(x, z, y):
    """a rectangle's four corners round (three's frame) at height y, half `x` across and half `z` deep"""
    return [(-x, y, -z), (x, y, -z), (x, y, z), (-x, y, z)]


def ring_bands(name, rings, looks, mat):
    """bands of quads between successive rectangles (`rect`s), each band's faces turned the way `looks` has it: 1 away from the middle, -1
    toward it, 0 up. Its normals set face by face, not recalculated (the rim's an open shape: recalc_face_normals may turn it either way);
    flat-shaded"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    vs = [[bm.verts.new(P(*p)) for p in r] for r in rings]
    for k, look in enumerate(looks):
        for i in range(4):
            j = (i + 1) % 4
            f = bm.faces.new((vs[k][i], vs[k][j], vs[k + 1][j], vs[k + 1][i]))
            f.normal_update()
            c = f.calc_center_median()
            want = Vector((0.0, 0.0, 1.0)) if look == 0 else Vector((c.x, c.y, 0.0)).normalized() * look
            if f.normal.dot(want) < 0:
                f.normal_flip()
            for lp, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
                lp[uvl].uv = uv
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


# (the rim: its outside from under the earth up to its top, its top round the lid, the rebate's sides down to the ledge, the ledge in to
# the pit's walls; the pit's walls under it a mesh of their own, darker: the damp of a pit the light hardly reaches)
# (item 1817, the owner's 「水錶這樣做有點陽春」: dressed stone, not bare concrete: its outer edge taken off, the game's picture of stones and moss on it)
CH = 0.008
water.append(ring_bands("WaterFrame", [rect(ox, oz, -SUNK), rect(ox, oz, RH - CH), rect(ox - CH, oz - CH, RH), rect(ux, uz, RH), rect(ux, uz, LEDGE), rect(ix, iz, LEDGE)],
                        [1, 1, 0, -1, 0], M["stone"]))
# (the lid's hinge: two iron barrels at the back edge, on the axis it turns about)
for k, x in enumerate((-0.1, 0.1)):
    water.append(lathe(f"WaterHinge{k}", [(0.006, x - 0.026), (0.006, x + 0.026)], 8, M["castiron"], at=(0.0, RH + 0.002, -uz + 0.002), axis="x"))
# (the yard's tap by the box, on the same main: a post, the brass tap with its red wheel, its spout, a stone with a drain under it)
sx, sz = ox + 0.1, -0.02
water.append(chunky_box("WaterPost", sx - 0.024, sx + 0.024, -(sz + 0.024), -(sz - 0.024), -SUNK, 0.3, 0.005, 1, M["woodE"], M["woodE"], bottom=True))
water.append(chunky_box("WaterPostCap", sx - 0.029, sx + 0.029, -(sz + 0.029), -(sz - 0.029), 0.3005, 0.314, 0.004, 1, M["patina"], M["patina"], bottom=True))
water.append(lathe("WaterTap", [(0.017, sz + 0.0235), (0.017, sz + 0.029), (0.0105, sz + 0.031), (0.0105, sz + 0.074), (0.012, sz + 0.08)], 10, M["brass"], at=(sx, 0.245, 0.0), axis="z", cap0=False))
water.append(lathe("WaterTapSpout", [(0.0105, 0.2), (0.0095, 0.206), (0.0095, 0.24)], 10, M["brass"], at=(sx, 0.0, sz + 0.068)))
water.append(lathe("WaterTapStem", [(0.0115, 0.247), (0.0085, 0.262), (0.005, 0.272)], 8, M["brass"], at=(sx, 0.0, sz + 0.052), cap0=False))
water.append(lathe("WaterTapWheel", [(0.02, 0.2705), (0.0225, 0.274), (0.02, 0.2775)], 12, M["red"], at=(sx, 0.0, sz + 0.052)))
water.append(chunky_box("WaterDrain", sx - 0.06, sx + 0.06, -(sz + 0.125), -(sz + 0.005), -0.012, 0.014, 0.005, 1, M["concrete"], M["concrete"], bottom=True))
water.append(disc("WaterDrainHole", 0.02, 12, 0.0155, M["pitwall"], at=(sx, sz + 0.068)))
water.append(ring_bands("WaterPit", [rect(ix, iz, LEDGE), rect(ix, iz, FLOOR - 0.01)], [-1], M["pitwall"]))
# (its floor 1 cm over the walls' foot, 1 mm into them all round: no crack at its edge)
water.append(quad("WaterPitFloor", [(-ix - 0.001, FLOOR, iz + 0.001), (ix + 0.001, FLOOR, iz + 0.001), (ix + 0.001, FLOOR, -iz - 0.001),
                                    (-ix - 0.001, FLOOR, -iz - 0.001)], M["soil"]))
# (the hole: over the pit just above the earth, 5 mm into the walls all round (inside them, unseen), so none of the earth's left at the
# pit's sides; the game draws it as depth alone, after what's solid)
water.append(quad("WaterHole", [(-ix - 0.005, HOLE_Y, iz + 0.005), (ix + 0.005, HOLE_Y, iz + 0.005), (ix + 0.005, HOLE_Y, -iz - 0.005),
                                (-ix - 0.005, HOLE_Y, -iz - 0.005)], M["hole"]))
# (the main: in at the left wall, out at the right (its ends inside them), 4.5 cm under the earth; the brass body on it, its register up
# to the dial a centimetre over the earth, 11 mm under the shut lid: seen whole from in front over the near rim down to some 20 degrees)
PY, DIAL_Y = -0.045, 0.0095
water.append(lathe("WaterPipe", [(0.014, -ox + 0.012), (0.014, ox - 0.012)], 12, M["iron"], at=(0.0, PY, 0.0), axis="x", cap0=False, cap1=False))
water.append(lathe("WaterBodyPipe", [(0.021, -0.068), (0.021, 0.068)], 12, M["brass"], at=(0.0, PY, 0.0), axis="x"))
# (the register: from inside the body flaring out, up to its lip, the bezel's top in to its opening (r 0.040), 1.5 mm over the dial; the
# dial under it, wider (0.046, its wall's 0.047 round it), its edge under the bezel: seen past the bezel's edge into the register only
# from lower than some 14 degrees)
water.append(lathe("WaterBody", [(0.018, PY), (0.041, -0.02), (0.047, DIAL_Y + 0.0005), (0.040, DIAL_Y + 0.0015)], 16, M["brass"], cap0=False, cap1=False))
water.append(disc("WaterDial", 0.046, 16, DIAL_Y, M["pic"]))
# (item 1817: its union nuts either side of it, the stopcock on the main before it, its blue lever along the pipe: open)
for k, x in enumerate((-0.079, 0.079)):
    water.append(lathe(f"WaterNut{k}", [(0.0245, x - 0.011), (0.0245, x + 0.011)], 6, M["brass"], at=(0.0, PY, 0.0), axis="x"))
water.append(lathe("WaterValve", [(0.0185, PY - 0.012), (0.0185, PY + 0.012), (0.009, PY + 0.019), (0.009, PY + 0.027)], 10, M["brass"], at=(-0.132, 0.0, 0.0)))
water.append(chunky_box("WaterLever", -0.142, -0.098, -0.0065, 0.0065, PY + 0.0265, PY + 0.0325, 0.002, 1, M["lever"], M["lever"], bottom=True))
# (the pointer: a red needle 2 mm over the dial, its middle at the dial's own (the game turns it about its y))
pointer = hexa("WaterPointer", [(-0.004, 0.0, 0.004), (0.004, 0.0, 0.004), (0.002, 0.0, -0.03), (-0.002, 0.0, -0.03),
                                (-0.004, 0.002, 0.004), (0.004, 0.002, 0.004), (0.002, 0.002, -0.03), (-0.002, 0.002, -0.03)], M["red"])
pointer.location = P(0.0, DIAL_Y + 0.002, 0.0)
water.append(pointer)
# (the lid: a slab in the rebate, 2 mm clear of its sides, its origin on its hinge (the back edge of its top): the game turns it about its
# own x, front up. One picture (the game's, 512 square): its top the top 0.372 x 0.252 of it laid over the picture's whole width, the back
# (the hinge) at the picture's top, so its words read from the front; its underside, seen from the front with the lid stood up, the front
# edge at its picture's top (x 0-236, rows 350-510); its edges a plain patch (x 300-480, rows 410-450))
LX, LZ = ux - 0.002, 2 * (uz - 0.002)
HINGE = (0.0, RH + 0.002, -uz + 0.002)
TOP_ROWS = 512 * LZ / (2 * LX)


def lid_uv(face, x, y, z):
    """where a corner of the lid's `face` (its own frame: x across, y up from -LT to its top, z from the hinge forward) lies in its picture"""
    if face == "top":
        px, py = (x + LX) / (2 * LX) * 512, z / LZ * TOP_ROWS
    elif face == "under":
        px, py = (x + LX) / (2 * LX) * 236, 350 + (1 - z / LZ) * 160
    else:
        along = (x + LX) / (2 * LX) if face == "end" else z / LZ
        px, py = 300 + along * 180, 410 + (y + LT) / LT * 40
    return (px / 512, 1 - py / 512)


bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
lv = [bm.verts.new(P(*p)) for p in [(-LX, -LT, 0.0), (LX, -LT, 0.0), (LX, -LT, LZ), (-LX, -LT, LZ),
                                     (-LX, 0.0, 0.0), (LX, 0.0, 0.0), (LX, 0.0, LZ), (-LX, 0.0, LZ)]]
for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
    bm.faces.new([lv[i] for i in q])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
for f in bm.faces:
    n = f.normal
    # (Blender's z is three's y; its -y three's z)
    face = "top" if n.z > 0.9 else "under" if n.z < -0.9 else "end" if abs(n.y) > 0.9 else "side"
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = lid_uv(face, co.x, co.z, -co.y)
me = bpy.data.meshes.new("WaterLid")
bm.to_mesh(me)
bm.free()
lid = bpy.data.objects.new("WaterLid", me)
bpy.context.collection.objects.link(lid)
lid.data.materials.append(M["lid"])
lid.location = P(*HINGE)
water.append(lid)

ry, rz = 0.0035, LZ - 0.02
for k, (x0, x1, z0, z1) in enumerate(((-0.026, 0.026, rz + 0.004, rz + 0.0085), (-0.026, -0.0215, rz - 0.012, rz + 0.004), (0.0215, 0.026, rz - 0.012, rz + 0.004))):
    bar = box(f"WaterLidRing{k}", x0, x1, 0.0005, ry + 0.0015, z0, z1, M["brass"])
    bar.parent = lid
    water.append(bar)
for o in water:
    if o.name == "WaterFrame":
        flat_uv(o, 0.42)
wroot = bpy.data.objects.new("WaterMeter", None)
bpy.context.collection.objects.link(wroot)
for o in water:
    if o.parent is None:
        o.parent = wroot
wt = tris(water)
print("WATER_TRIS", sum(wt.values()), wt)

if PREVIEW:
    wroot.location = P(0.6, 0.0, 0.4)
    eroot.location = P(-0.3, 0.6, 0.0)
    target = P(0.1, 0.3, 0.2)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.9, 1.1, 1.8)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.location = P(1, 2, 2)
    lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.3, 0.3, 0.32)
    bpy.context.scene.world = world
    export_dish(eroot, elec + [eroot] + water + [wroot], os.path.splitext(PREVIEW)[0] + ".glb",
                os.path.join(PROJECT, "blender", "meters.blend"), PREVIEW)
    wroot.location = (0, 0, 0)
    eroot.location = (0, 0, 0)
export_dish(eroot, elec + [eroot], os.path.join(PROJECT, "public", "models", "elecMeter.glb"), os.path.join(PROJECT, "blender", "meters.blend"))
export_dish(wroot, water + [wroot], os.path.join(PROJECT, "public", "models", "waterMeter.glb"), os.path.join(PROJECT, "blender", "meters.blend"))
print("METERS_DONE")
