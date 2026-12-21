"""The shop's two meters (items 1715 and 1716): the electricity meter on the front wall (the owner's: 「增加一個水表」「電表才對」) and the
water meter in the yard behind (「水表放後院」), both of the kinds a shop in Taiwan has, their readings the game's (game/money/utilities.ts).

elecMeter.glb (three's frame: y up, its front toward +z, its back on the wall at z = 0, its box's middle at the origin):
- "ElecBox" (the grey steel cabinet, its edges rounded), "ElecHood" (its rain hood, sloping to the front), "ElecFrame" (the window's black
  frame), "ElecFace" (the smart meter seen through it: UVs 0..1, its picture the game's: the digits, the words), "ElecGlass" (the window's
  glass, a pale sheen in front), "ElecLed" (the pulse light, its own material: the game blinks it with the load), "ElecLatch", "ElecSeal"
  (a lead seal on its wire at the latch), "ElecConduit" (the grey pipe the cable comes down in from above, CONDUIT long), "ElecClip" (its
  saddle on the wall), "ElecOutPipe" and "ElecWallBox" (the cable's way out under it, into the wall)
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


def tris(parts):
    return {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts if o.type == "MESH"}


bpy.ops.wm.read_factory_settings(use_empty=True)
M = {
    "steel": pbr("MeterSteel", (0.6, 0.62, 0.6), rough=0.5, metal=0.4),
    "dark": pbr("MeterDark", (0.1, 0.1, 0.11), rough=0.55),
    "face": pbr("ElecFacePic", (1, 1, 1), rough=0.4),
    "glass": pbr("MeterGlass", (0.75, 0.85, 0.9), rough=0.08),
    "led": pbr("ElecLedRed", (0.9, 0.08, 0.05), rough=0.3),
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
}

# =====================================================================
# The electricity meter: a grey steel cabinet on the wall, the smart meter in it seen through its window
# =====================================================================
EW, EH, ED = 0.30, 0.40, 0.13
elec = []
# (chunky_box takes Blender's frame: x, then y (three's -z), then z (three's y): its back on the wall at three's z = 0)
elec.append(chunky_box("ElecBox", -EW / 2, EW / 2, -ED, 0.0, -EH / 2, EH / 2, 0.012, 2, M["steel"], M["steel"], bottom=True))
# (the rain hood over it: deeper and wider than the box by a little, its top sloping down to its front edge, its foot 2 mm over the box's
# top (never in its plane))
hy, hx, hz = EH / 2 + 0.002, EW / 2 + 0.015, ED + 0.035
elec.append(hexa("ElecHood", [(-hx, hy, 0.0), (hx, hy, 0.0), (hx, hy, hz), (-hx, hy, hz),
                              (-hx, hy + 0.04, 0.0), (hx, hy + 0.04, 0.0), (hx, hy + 0.012, hz), (-hx, hy + 0.012, hz)], M["steel"]))
# (the window: a black frame of four bars standing 8 mm out of the door, the meter's face 2 mm out (in front of the door, never in its
# plane), the glass 6 mm in front of that, inside the frame)
wx0, wx1, wy0, wy1 = -0.1, 0.1, -0.02, 0.15
fz0, fz1, t = ED, ED + 0.01, 0.012
for nm, a in (("L", (wx0 - t, wx0, wy0 - t, wy1 + t)), ("R", (wx1, wx1 + t, wy0 - t, wy1 + t)),
              ("B", (wx0, wx1, wy0 - t, wy0)), ("T", (wx0, wx1, wy1, wy1 + t))):
    elec.append(box(f"ElecFrame{nm}", a[0], a[1], a[2], a[3], fz0 - 0.002, fz1, M["dark"]))
elec.append(quad("ElecFace", [(wx0, wy0, ED + 0.002), (wx1, wy0, ED + 0.002), (wx1, wy1, ED + 0.002), (wx0, wy1, ED + 0.002)], M["face"]))
elec.append(quad("ElecGlass", [(wx0, wy0, ED + 0.008), (wx1, wy0, ED + 0.008), (wx1, wy1, ED + 0.008), (wx0, wy1, ED + 0.008)], M["glass"]))
# (the pulse light: a small square 2 mm in front of the face, under the glass, at the face's lower right (the picture leaves it room))
lx, ly = 0.07, 0.005
elec.append(quad("ElecLed", [(lx - 0.006, ly - 0.006, ED + 0.004), (lx + 0.006, ly - 0.006, ED + 0.004), (lx + 0.006, ly + 0.006, ED + 0.004),
                             (lx - 0.006, ly + 0.006, ED + 0.004)], M["led"]))
# (the door's latch at its right, and the lead seal hanging from it on its wire: a little disc facing out)
elec.append(box("ElecLatch", EW / 2 - 0.045, EW / 2 - 0.02, -0.07, -0.02, ED, ED + 0.012, M["dark"]))
elec.append(box("ElecSealWire", EW / 2 - 0.0335, EW / 2 - 0.0315, -0.1, -0.07, ED + 0.004, ED + 0.006, M["lead"]))
elec.append(lathe("ElecSeal", [(0.009, ED + 0.002), (0.009, ED + 0.008)], 10, M["lead"], at=(EW / 2 - 0.0325, -0.108, 0.0), axis="z"))
# (the conduit: a grey pipe down the wall from above into the hood's top, 4.5 cm off the wall; its saddle at its top screwed to the wall)
cz, cr = 0.045, 0.016
top = EH / 2 + 0.002 + 0.04 - (0.028 * cz / hz)
elec.append(lathe("ElecConduit", [(cr, top - 0.004), (cr, top + CONDUIT)], 12, M["pvc"], at=(-0.08, 0.0, cz), cap0=False))
elec.append(box("ElecClip", -0.08 - 0.03, -0.08 + 0.03, top + 0.1, top + 0.125, 0.0, cz + cr + 0.004, M["pvc"]))
# (the cable's way out: a short pipe down from the box's foot into a fitting on the wall)
elec.append(lathe("ElecOutPipe", [(0.014, -EH / 2 - 0.1), (0.014, -EH / 2 + 0.004)], 12, M["pvc"], at=(0.08, 0.0, 0.05), cap0=False, cap1=False))
elec.append(box("ElecWallBox", 0.08 - 0.035, 0.08 + 0.035, -EH / 2 - 0.17, -EH / 2 - 0.1, 0.0, 0.085, M["pvc"]))

eroot = bpy.data.objects.new("ElecMeter", None)
bpy.context.collection.objects.link(eroot)
for o in elec:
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
water.append(ring_bands("WaterFrame", [rect(ox, oz, -SUNK), rect(ox, oz, RH), rect(ux, uz, RH), rect(ux, uz, LEDGE), rect(ix, iz, LEDGE)],
                        [1, 0, -1, 0], M["concrete"]))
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

wroot = bpy.data.objects.new("WaterMeter", None)
bpy.context.collection.objects.link(wroot)
for o in water:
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
