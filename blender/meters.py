"""The shop's two meters (items 1715 and 1716): the electricity meter on the front wall (the owner's: 「增加一個水表」「電表才對」) and the
water meter in the yard behind (「水表放後院」), both of the kinds a shop in Taiwan has, their readings the game's (game/money/utilities.ts).

elecMeter.glb (three's frame: y up, its front toward +z, its back on the wall at z = 0, its box's middle at the origin):
- "ElecBox" (the grey steel cabinet, its edges rounded), "ElecHood" (its rain hood, sloping to the front), "ElecFrame" (the window's black
  frame), "ElecFace" (the smart meter seen through it: UVs 0..1, its picture the game's: the digits, the words), "ElecGlass" (the window's
  glass, a pale sheen in front), "ElecLed" (the pulse light, its own material: the game blinks it with the load), "ElecLatch", "ElecSeal"
  (a lead seal on its wire at the latch), "ElecConduit" (the grey pipe the cable comes down in from above, CONDUIT long), "ElecClip" (its
  saddle on the wall), "ElecOutPipe" and "ElecWallBox" (the cable's way out under it, into the wall)
waterMeter.glb (its foot's middle on the ground at the origin, its front toward +z):
- "WaterBox" (a small concrete box standing on the ground), "WaterBoxFloor" (its dark inside), "WaterLid" (its lid, propped open against
  the back, its face the picture's lower half: the words cast in it), "WaterPipe" (the main through it), "WaterBody" (the brass meter on
  the main), "WaterDial" (its face, the picture's upper half: the digits the game draws), "WaterPointer" (the red pointer, about its own
  middle (y): the game turns it with the water that runs), "WaterRim" (the brass ring round the dial's glass)

Run:
    blender -b --factory-startup --python blender/meters.py -- <project path> [conduit length] [preview.png]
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
CONDUIT = float(argv[1]) if len(argv) > 1 else 0.9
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
# The water meter: a small concrete box standing on the ground, its lid propped open, the brass meter on the main in it
# =====================================================================
BW, BD, BH, BT = 0.42, 0.3, 0.14, 0.035
water = []
water.append(box("WaterBoxBack", -BW / 2, BW / 2, 0.0, BH, -BD / 2, -BD / 2 + BT, M["concrete"]))
water.append(box("WaterBoxFront", -BW / 2, BW / 2, 0.0, BH - 0.01, BD / 2 - BT, BD / 2, M["concrete"]))
water.append(box("WaterBoxL", -BW / 2, -BW / 2 + BT, 0.0, BH, -BD / 2 + BT + 0.001, BD / 2 - BT - 0.001, M["concrete"]))
water.append(box("WaterBoxR", BW / 2 - BT, BW / 2, 0.0, BH, -BD / 2 + BT + 0.001, BD / 2 - BT - 0.001, M["concrete"]))
# (its inside's dark floor, 2 cm up (the ground's plane far below it))
water.append(quad("WaterBoxFloor", [(-BW / 2 + BT, 0.02, BD / 2 - BT), (BW / 2 - BT, 0.02, BD / 2 - BT), (BW / 2 - BT, 0.02, -BD / 2 + BT),
                                    (-BW / 2 + BT, 0.02, -BD / 2 + BT)], M["dark"]))
# (the lid: hinged on the back wall's top edge and propped open, leaning back 12 degrees past standing; its face (toward the yard once
# open) the picture's lower half, the words cast in it)
LW, LD, LT = BW - 0.01, BD - 0.01, 0.018
a = math.radians(12)
hy0, hz0 = BH, -BD / 2
up = (0.0, math.cos(a), -math.sin(a))
out = (0.0, math.sin(a), math.cos(a))


def lid_pt(x, s, n):
    """a point on the lid: `s` up it from its hinge, `n` out of its face (toward the yard)"""
    return (x, hy0 + s * up[1] + n * out[1], hz0 + s * up[2] + n * out[2])


lid = hexa("WaterLid", [lid_pt(-LW / 2, 0, -LT), lid_pt(LW / 2, 0, -LT), lid_pt(LW / 2, 0, 0.0), lid_pt(-LW / 2, 0, 0.0),
                        lid_pt(-LW / 2, LD, -LT), lid_pt(LW / 2, LD, -LT), lid_pt(LW / 2, LD, 0.0), lid_pt(-LW / 2, LD, 0.0)], M["concrete"])
water.append(lid)
# (its face, 2 mm out of the lid's own (its picture: the lid's iron-grey with the words); its top edge the picture's v = 0.5)
water.append(quad("WaterLidFace", [lid_pt(-LW / 2 + 0.01, 0.01, 0.002), lid_pt(LW / 2 - 0.01, 0.01, 0.002), lid_pt(LW / 2 - 0.01, LD - 0.01, 0.002),
                                   lid_pt(-LW / 2 + 0.01, LD - 0.01, 0.002)], M["pic"], uvs=((0, 0), (1, 0), (1, 0.5), (0, 0.5))))
# (the main: in through the left wall, out through the right, 6 cm up; the brass meter on it, its dial looking up)
py, pr = 0.06, 0.016
water.append(lathe("WaterPipe", [(pr, -BW / 2 - 0.02), (pr, BW / 2 + 0.02)], 12, M["iron"], at=(0.0, py, 0.02), axis="x"))
water.append(lathe("WaterBodyPipe", [(0.024, -0.075), (0.026, -0.06), (0.026, 0.06), (0.024, 0.075)], 12, M["brass"], at=(0.0, py, 0.02), axis="x"))
water.append(lathe("WaterBody", [(0.03, py + 0.012), (0.05, py + 0.03), (0.05, py + 0.055)], 16, M["brass"], at=(0.0, 0.0, 0.02), cap0=False, cap1=False))
water.append(lathe("WaterRim", [(0.05, py + 0.055), (0.052, py + 0.06), (0.042, py + 0.062)], 16, M["brass"], at=(0.0, 0.0, 0.02), cap0=False, cap1=False))
dy = py + 0.057
water.append(disc("WaterDial", 0.043, 16, dy, M["pic"], at=(0.0, 0.02), uv=(0.0, 0.5, 1.0, 1.0)))
# (the pointer: a red needle 2 mm over the dial, its middle at the dial's own (the origin's x, z: the game sets it there and turns it))
pointer = hexa("WaterPointer", [(-0.004, 0.0, 0.004), (0.004, 0.0, 0.004), (0.002, 0.0, -0.03), (-0.002, 0.0, -0.03),
                                (-0.004, 0.002, 0.004), (0.004, 0.002, 0.004), (0.002, 0.002, -0.03), (-0.002, 0.002, -0.03)], M["red"])
pointer.location = P(0.0, dy + 0.002, 0.02)
water.append(pointer)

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
