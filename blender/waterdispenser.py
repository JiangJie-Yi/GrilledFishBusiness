"""The water dispenser (飲水機, item 1717, the owner's: 「這邊放一個飲水機」「要給客人裝水及喝水的地方」): a standing hot-and-cold one of
the kind every shop in Taiwan has, for the customers to help themselves to a cup of water. White body on a dark plinth, a 20-litre bottle
upside down in the seat on its top (item 1777, the owner's: 「…放入飲水機上面做結合，記得他有容升數，是會用完。」: blender/waterbottle.py
makes the bottle; its water drawn from the bottle, not the shop's main, so no hose: its cord to a socket on the wall behind, for its heater
and its cooler), a recess in its front with two taps (hot, red, on the left; cold, blue, on the right) over a drip tray,
the panel over them painted by the game (scene: the words in the language on screen).
Item 1792 (the owner's 「飲水機細節再多一些，然後杯子要像台灣小吃那樣，從牆壁上取。」): the guests' cups paper ones, from a tube on the
wall beside it (blender/cuptube.py); and more to it: the taps' paddles rounded, a red child
lock by the hot one, a rubber ring round the well's mouth for the bottle's neck, and painted on (DispDetail, its picture made here, its
letters cut out where it has none): louvres low on its sides, a grille in its drip tray, the maker's badge over its panel, the energy label
on its right side.
Item 1808 (the owner's 「紙杯架位移、旁邊的箱子移除」, the stand crossed out on their picture): the wooden stand on its right (item 1717's, for
stainless tumblers; the shop's own since 1792), the tumblers and the tub on it taken away.
Item 1877 (the owner's 「飲水機再稍微大台一點，飲水機細節要做到，桶裝水也大一些」): drawn a tenth bigger (the game's DISP_SCALE 0.825, 0.75 before: made
so here, nothing stretched), its body 4 cm of its own shorter under the recess, so the taps and the tray are as high in the room as they were
(a customer's hands go there) and the bottle's foot stays under the picture over it; and what a real one has: its panels' seams and the
door's grip, louvres that stand off its sides, each tap a lever on its own hinge with a collar in its colour round its spout, three lamps, a
drip tray that's a basin with a barred grille over it (the game fills it as the water runs), the service record stuck on its door.

Nodes (three's frame: y up, its front toward +z, its foot's middle at the origin, its back at z = -D/2):
- "DispBody" (white enamel), "DispPlinth", "DispRecess" (the dark back of the recess), "DispTray" (the drip tray: a basin), "DispGrille" (its
  bars), "DispTrayWater" (what's standing in it, at its floor: the game raises it),
  "DispPanel" (the panel's face: the picture's top 60 %, the game's), "DispTapHot", "DispTapWarm", "DispTapCold" (the paddles: hot, warm,
  cold, left to right, each about its own hinge under the hood), "DispNozzleHot/Warm/Cold", "DispCollarHot/Warm/Cold", "DispLamps" (three on
  the panel, over the words), "DispSeams", "DispGrip" (the door's), "DispSeat" (the bottle's seat on its top: a grey collar, the bottle's shoulder on its
  rim, a funnel in it down to the well), "DispWell" (the dark well under the funnel the bottle's neck goes down into), "DispCord" and
  "DispSocket" (its cord and the double socket on the wall, WALL_GAP behind its back and to its left)
- "DispJug" (the bottle in its seat, upside down: its foot up, its neck down the well, its shoulder 1 mm over the seat's rim), in it
  "JugShell" and "JugWater" (blender/waterbottle.py's, its water full: the game drops its level for the litres left)
- (item 1792) "DispLockRing" and "DispLock" (the hot tap's child lock on the hood's face), "DispNeckRing" (the rubber ring round the well's
  mouth), "DispVentL", "DispVentR" (the louvres), "DispVentBackL/R" (the dark behind them), "DispBadge", "DispEnergy", "DispRecord" (the painted
  details, one material: DispDetail)
The game's picture (waterDispenser.tsx's PIC, 256 x 512): the panel its top 154 rows, 102 spare (the stand's signs, till item 1808), then the cup
bin's label (blender/cuptube.py) and the cup tube's (its left half) below them.

Run:
    blender -b --factory-startup --python blender/waterdispenser.py -- <project path> [preview.png]
(blender/waterbottle.py first: this takes the bottle from blender/waterbottle.blend)
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
import waterbottle as JUG  # noqa: E402  (its profile: the bottle's made by its own script, run first)

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

# (the body: as wide, deep and tall as the usual ones (30 x 33 x 95 cm), the bottle's collar on top; the recess in its front, the taps in it)
# (item 1877: 4 cm shorter, all of it from under the recess, drawn a tenth bigger)
W, D, H = 0.31, 0.33, 0.91
PLINTH = 0.05
REC_Y0, REC_Y1, REC_W, REC_D = 0.36, 0.58, 0.24, 0.07
PANEL_Y0, PANEL_Y1 = 0.62, 0.74
TAP_X = 0.07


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


def lathe(name, prof, segs, mat, at=(0.0, 0.0, 0.0), cap0=True, cap1=True, smooth=True, v_scale=1.0):
    """a turned piece about three's y through `at`: `prof` (radius, height) from its foot up, `segs` round (no more than 24); its ends shut
    with ladders (never a fan); u round it, v up its profile"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = []
    for (r, y) in prof:
        rings.append([bm.verts.new(P(at[0] + r * math.cos(2 * math.pi * i / segs), at[1] + y, at[2] + r * math.sin(2 * math.pi * i / segs)))
                      for i in range(segs)])
    run = [0.0]
    for k in range(1, len(prof)):
        run.append(run[-1] + math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]))
    tot = run[-1] or 1.0
    for k in range(len(rings) - 1):
        for i in range(segs):
            i2 = (i + 1) % segs
            f = bm.faces.new((rings[k][i], rings[k][i2], rings[k + 1][i2], rings[k + 1][i]))
            for lp, (u, v) in zip(f.loops, ((i / segs, run[k]), ((i + 1) / segs, run[k]), ((i + 1) / segs, run[k + 1]), (i / segs, run[k + 1]))):
                lp[uvl].uv = (u, v / tot * v_scale)
    for k, on in ((0, cap0), (len(rings) - 1, cap1)):
        if on and prof[k][0] > 1e-4:
            for f in ladder_fill(bm, rings[k]):
                for lp in f.loops:
                    lp[uvl].uv = (0.5, 0.02 if k == 0 else 0.98)
    o = mesh_of(name, bm, mat, smooth)
    # (the flat ends flat-shaded (item 901))
    for p in o.data.polygons:
        if abs(p.normal.z) > 0.999:
            p.use_smooth = False
    return o


def box(name, x0, x1, y0, y1, z0, z1, mat):
    """a plain box in three's frame (y up), its faces' UVs each 0..1"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    c = [P(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    v = [bm.verts.new(p) for p in c]
    # (index: x*4 + y*2 + z)
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        f = bm.faces.new([v[i] for i in q])
        for lp, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            lp[uvl].uv = uv
    return mesh_of(name, bm, mat)


def quad(name, pts, mat, v=(0.0, 1.0)):
    """one face (three's frame), UVs from its first corner: (0,0) (1,0) (1,1) (0,1), v squeezed into `v` (a strip of the picture)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
    for lp, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        lp[uvl].uv = (uv[0], v[0] + uv[1] * (v[1] - v[0]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


bpy.ops.wm.read_factory_settings(use_empty=True)
M = {
    "body": pbr("DispWhite", (0.93, 0.93, 0.91), rough=0.35),
    "plinth": pbr("DispGrey", (0.22, 0.23, 0.25), rough=0.6),
    "recess": pbr("DispRecessDark", (0.16, 0.17, 0.19), rough=0.5),
    "tray": pbr("DispTrayGrey", (0.55, 0.57, 0.6), rough=0.45, metal=0.3),
    "panel": pbr("DispPanelPic", (1, 1, 1), rough=0.4),
    "hot": pbr("DispHotRed", (0.82, 0.12, 0.1), rough=0.4),
    "cold": pbr("DispColdBlue", (0.1, 0.36, 0.8), rough=0.4),
    "nozzle": pbr("DispNozzleSteel", (0.75, 0.76, 0.78), rough=0.3, metal=1.0),
    "warm": pbr("DispWarmOrange", (0.95, 0.55, 0.12), rough=0.4),
    "seam": pbr("DispSeamGrey", (0.5, 0.51, 0.52), rough=0.6),
    "lamp": pbr("DispLampLight", (1, 1, 1), rough=0.3),
    "wet": pbr("DispTrayWet", (0.66, 0.85, 0.93), rough=0.2),
}
parts = []

# ---- the body: a chunky white box, its edges well rounded, on a dark plinth set in a little
body = chunky_box("DispBody", -W / 2, W / 2, -D / 2, D / 2, PLINTH, H, 0.03, 3, M["body"], M["body"], bottom=False)
parts.append(body)
parts.append(box("DispPlinth", -W / 2 + 0.012, W / 2 - 0.012, 0.0, PLINTH + 0.004, -D / 2 + 0.012, D / 2 - 0.02, M["plinth"]))

# ---- the recess in its front: its dark back 2 mm in front of the body's face (never in the same plane), its sides and top a dark lining
front = D / 2
parts.append(quad("DispRecess", [(-REC_W / 2, REC_Y0, front + 0.002), (REC_W / 2, REC_Y0, front + 0.002), (REC_W / 2, REC_Y1, front + 0.002),
                                 (-REC_W / 2, REC_Y1, front + 0.002)], M["recess"]))
# (its hood over the taps: a dark slab standing out of the face, the taps' nozzles under it)
parts.append(box("DispHood", -REC_W / 2, REC_W / 2, REC_Y1 - 0.035, REC_Y1, front, front + REC_D, M["recess"]))
# ---- the panel over the recess: its face 3 mm proud of the body, its picture the game's
parts.append(box("DispPanelBox", -0.12, 0.12, PANEL_Y0, PANEL_Y1, front - 0.01, front + 0.004, M["body"]))
parts.append(quad("DispPanel", [(-0.115, PANEL_Y0 + 0.005, front + 0.0055), (0.115, PANEL_Y0 + 0.005, front + 0.0055),
                                (0.115, PANEL_Y1 - 0.005, front + 0.0055), (-0.115, PANEL_Y1 - 0.005, front + 0.0055)], M["panel"], (0.7, 1.0)))
# (item 1877: a steel edge down each side of the recess, 3 mm proud of it)
for sd in (-1, 1):
    parts.append(box(f"DispTrim{'L' if sd < 0 else 'R'}", min(sd * REC_W / 2, sd * (REC_W / 2 - 0.006)), max(sd * REC_W / 2, sd * (REC_W / 2 - 0.006)), REC_Y0 + 0.02,
                     REC_Y1 - 0.035, front + 0.0005, front + 0.008, M["nozzle"]))


def sheet(name, quads, mat, smooth=False):
    """flat pieces in one mesh: each four corners (three's frame), facing the way they're wound (counterclockwise as they're looked at)"""
    bm = bmesh.new()
    for q in quads:
        bm.faces.new([bm.verts.new(P(*p)) for p in q])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = smooth
    return o


# ---- (item 1877) the drip tray at the recess's foot: a grey basin standing out, its front corners rounded, its floor 24 mm down; what water
# there is in it (the game's: raised from its floor as it runs in, over the bars when it brims); and over it the grille, bars from front to
# back on a rail at each end, their tops 1 mm under the rim: the water's seen between them. A cup stands on it
TRAY_W, TRAY_OUT, TRAY_RC = REC_W / 2 - 0.01, 0.09, 0.018
TRAY_TOP, TRAY_FLOOR = REC_Y0 + 0.02, REC_Y0 - 0.006


def tray_ring(d):
    """the tray's outline `d` in from its rim (three's x and z), from its back's left round by the front: its back on the body, square"""
    r, x, z0, z1 = max(0.004, TRAY_RC - d), TRAY_W - d, front + (d if d else 0.0), front + TRAY_OUT - d
    out = [(-x, z0)]
    out += [(-x + r - r * math.cos(t), z1 - r + r * math.sin(t)) for t in (0, math.pi / 6, math.pi / 3, math.pi / 2)]
    out += [(x - r + r * math.sin(t), z1 - r + r * math.cos(t)) for t in (0, math.pi / 6, math.pi / 3, math.pi / 2)]
    return out + [(x, z0)]


def tray_shell(name, levels, mat, cap_last):
    """rings of the tray's outline (in from its rim, height), one to the next: its foot, its side, its rim, the basin's wall, its floor"""
    bm = bmesh.new()
    rings = [[bm.verts.new(P(x, y, z)) for (x, z) in tray_ring(d)] for (d, y) in levels]
    n = len(rings[0])
    for a_, b_ in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a_[i], a_[j], b_[j], b_[i]))
    for ring, on in ((rings[0], not cap_last), (rings[-1], True)):
        if on:
            ladder_fill(bm, ring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


tray = tray_shell("DispTray", [(0.010, REC_Y0 - 0.014), (0.0, REC_Y0 - 0.004), (0.0, TRAY_TOP - 0.002), (0.002, TRAY_TOP), (0.006, TRAY_TOP), (0.008, TRAY_FLOOR)],
                  M["tray"], False)
parts.append(tray)
# (the water's own face, looked down on: its middle's the tray's; its node's height its own, 0 at the tray's floor)
bm = bmesh.new()
wring = [bm.verts.new(P(x, 0.0, z)) for (x, z) in tray_ring(0.0075)]
ladder_fill(bm, wring)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
if sum(f.normal.z for f in bm.faces) < 0:
    bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
me = bpy.data.meshes.new("DispTrayWater")
bm.to_mesh(me)
bm.free()
wet = bpy.data.objects.new("DispTrayWater", me)
bpy.context.collection.objects.link(wet)
wet.data.materials.append(M["wet"])
wet.location = P(0.0, TRAY_FLOOR, 0.0)
parts.append(wet)
BAR_N, BAR_W, BAR_H, BAR_TOP = 13, 0.0062, 0.005, TRAY_TOP - 0.001
bz0, bz1, bars = front + 0.0085, front + TRAY_OUT - 0.0085, []
for i in range(BAR_N):
    x = (i - (BAR_N - 1) / 2) * 0.0158
    x0, x1, y0, y1 = x - BAR_W / 2, x + BAR_W / 2, BAR_TOP - BAR_H, BAR_TOP
    bars += [[(x0, y1, bz1), (x1, y1, bz1), (x1, y1, bz0), (x0, y1, bz0)], [(x1, y0, bz1), (x1, y0, bz0), (x1, y1, bz0), (x1, y1, bz1)],
             [(x0, y0, bz0), (x0, y0, bz1), (x0, y1, bz1), (x0, y1, bz0)]]
# (the rail each end of them, a hair lower than their tops: no two faces in one plane)
for z0, z1 in ((bz0 - 0.001, bz0 + 0.005), (bz1 - 0.005, bz1 + 0.001)):
    y1, xw = BAR_TOP - 0.0006, 0.0975
    bars += [[(-xw, y1, z1), (xw, y1, z1), (xw, y1, z0), (-xw, y1, z0)], [(-xw, y1 - 0.005, z1), (xw, y1 - 0.005, z1), (xw, y1, z1), (-xw, y1, z1)],
             [(xw, y1 - 0.005, z0), (-xw, y1 - 0.005, z0), (-xw, y1, z0), (xw, y1, z0)]]
parts.append(sheet("DispGrille", bars, M["nozzle"]))
# ---- and the three taps: a steel spout down out of the hood, a collar in its colour round it; before it its lever, on its own hinge up under
# the hood: a rounded pad with a lip at its foot standing out to a finger (or a cup's rim), pushed back about the hinge
HINGE_Y, HINGE_Z = REC_Y1 - 0.0375, front + REC_D - 0.004
for sd, mat, kind in ((-1, "hot", "Hot"), (0, "warm", "Warm"), (1, "cold", "Cold")):
    x, nz = sd * TAP_X, front + REC_D - 0.032
    parts.append(lathe(f"DispNozzle{kind}", [(0.0075, REC_Y1 - 0.075), (0.0098, REC_Y1 - 0.0725), (0.0098, REC_Y1 - 0.034)], 10, M["nozzle"], at=(x, 0.0, nz), cap1=False))
    # (its mouth: a dark round in its foot, a hair under it)
    bm = bmesh.new()
    mring = [bm.verts.new(P(x + 0.0052 * math.cos(2 * math.pi * k / 8), REC_Y1 - 0.0754, nz + 0.0052 * math.sin(2 * math.pi * k / 8))) for k in range(8)]
    ladder_fill(bm, mring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.z for f in bm.faces) > 0:
        bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
    me = bpy.data.meshes.new(f"DispMouth{kind}")
    bm.to_mesh(me)
    bm.free()
    mo = bpy.data.objects.new(f"DispMouth{kind}", me)
    bpy.context.collection.objects.link(mo)
    mo.data.materials.append(M["recess"])
    parts.append(mo)
    parts.append(lathe(f"DispCollar{kind}", [(0.0099, REC_Y1 - 0.0560), (0.0124, REC_Y1 - 0.0545), (0.0124, REC_Y1 - 0.0485), (0.0099, REC_Y1 - 0.047)], 10, M[mat],
                       at=(x, 0.0, nz), cap0=False, cap1=False))
    pad = chunky_box(f"DispTap{kind}", x - 0.0195, x + 0.0195, -(HINGE_Z + 0.008), -(HINGE_Z - 0.005), REC_Y1 - 0.082, REC_Y1 - 0.0365, 0.004, 2, M[mat], M[mat], bottom=True)
    lip = chunky_box(f"DispLip{kind}", x - 0.0165, x + 0.0165, -(HINGE_Z + 0.017), -(HINGE_Z + 0.004), REC_Y1 - 0.0795, REC_Y1 - 0.0715, 0.0032, 1, M[mat], M[mat], bottom=True)
    bpy.ops.object.select_all(action="DESELECT")
    pad.select_set(True)
    lip.select_set(True)
    bpy.context.view_layer.objects.active = pad
    bpy.ops.object.join()
    h = P(x, HINGE_Y, HINGE_Z)
    pad.data.transform(Matrix.Translation(-h))
    pad.location = h
    parts.append(pad)
# (item 1792: the hot tap's child lock, as on the dispensers here: a red button in a white ring on the hood's face over the hot paddle (press
# it, then push the paddle); turned about its own axis out of the face, its foot 2 mm in the hood, no face in the hood's plane)
def lathe_out(name, prof, segs, mat, at, cap1=True):
    o = lathe(name, prof, segs, mat, cap0=False, cap1=cap1)
    o.data.transform(Matrix.Rotation(math.pi / 2, 4, "X"))   # (its axis, Blender's up, out of the face: three's +z)
    o.location = P(*at)
    return o


LOCK_AT = (-TAP_X, REC_Y1 - 0.0175, front + REC_D)
parts.append(lathe_out("DispLockRing", [(0.014, -0.002), (0.014, 0.003), (0.0105, 0.0042)], 8, M["body"], LOCK_AT, cap1=False))
parts.append(lathe_out("DispLock", [(0.0095, 0.0), (0.0095, 0.0065), (0.0055, 0.0088)], 8, M["hot"], LOCK_AT))
# (item 1877: a lamp over each tap's word, standing out of the panel: the game lights them (its power, heating, cooling))
lamps = [lathe_out(f"DispLamp{k}", [(0.0048, -0.001), (0.0048, 0.0014), (0.0028, 0.003)], 8, M["lamp"], (k * TAP_X, PANEL_Y1 - 0.005 - 0.11 * 30 / 153.6, front + 0.0055)) for k in (-1, 0, 1)]
bpy.ops.object.select_all(action="DESELECT")
for o in lamps:
    o.select_set(True)
bpy.context.view_layer.objects.active = lamps[1]
bpy.ops.object.join()
lamps[1].name = "DispLamps"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
parts.append(lamps[1])
# ---- (item 1877) its panels' seams: the door under the recess, and down each side where the front's shell meets the side's; the grip in the
# door's top edge (a dark slot under a lip); the louvres low on each side, blades standing off a dark back
SEAM, SF = 0.0009, front + 0.0006


def strip(x0, x1, y0, y1):
    return [(x0, y0, SF), (x1, y0, SF), (x1, y1, SF), (x0, y1, SF)]


DX, DY0, DY1 = 0.118, 0.078, REC_Y0 - 0.034
seams = [strip(-DX - SEAM, -DX + SEAM, DY0, DY1), strip(DX - SEAM, DX + SEAM, DY0, DY1), strip(-DX - SEAM, DX + SEAM, DY0 - SEAM * 2, DY0), strip(-DX - SEAM, DX + SEAM, DY1, DY1 + SEAM * 2)]
sx = W / 2 + 0.0006
for sd in (-1, 1):
    for z in (0.104,):
        q = [(sd * sx, PLINTH + 0.02, z + SEAM), (sd * sx, PLINTH + 0.02, z - SEAM), (sd * sx, H - 0.036, z - SEAM), (sd * sx, H - 0.036, z + SEAM)]
        seams.append(q if sd > 0 else q[::-1])
    q = [(sd * sx, REC_Y0 - 0.005, 0.104), (sd * sx, REC_Y0 - 0.005, -0.13), (sd * sx, REC_Y0 - 0.005 + SEAM * 2, -0.13), (sd * sx, REC_Y0 - 0.005 + SEAM * 2, 0.104)]
    seams.append(q if sd > 0 else q[::-1])
parts.append(sheet("DispSeams", seams, M["seam"]))
parts.append(sheet("DispGripSlot", [[(-0.028, DY1 - 0.024, SF), (0.028, DY1 - 0.024, SF), (0.028, DY1 - 0.010, SF), (-0.028, DY1 - 0.010, SF)]], M["recess"]))
parts.append(chunky_box("DispGrip", -0.031, 0.031, -(front + 0.0065), -(front - 0.002), DY1 - 0.012, DY1 - 0.0055, 0.0022, 1, M["body"], M["body"], bottom=True))
VY0, VY1, VZ0, VZ1, VN = 0.10, 0.30, -0.12, 0.06, 8
for sd, nm in ((-1, "L"), (1, "R")):
    face = W / 2
    def side(q):
        # (`q` wound as looked at from its right; the left's the other way about)
        pts = [(sd * x, y, z) for (x, y, z) in q]
        return pts if sd > 0 else pts[::-1]
    parts.append(sheet(f"DispVentBack{nm}", [side([(face + 0.0006, VY0, VZ1), (face + 0.0006, VY0, VZ0), (face + 0.0006, VY1, VZ0), (face + 0.0006, VY1, VZ1)])], M["recess"]))
    blades, step = [], (VY1 - VY0) / VN
    for i in range(VN):
        yt, yb = VY1 - i * step, VY1 - i * step - step * 0.72
        a0, a1 = face + 0.001, face + 0.0078
        blades += [side([(a1, yb, VZ1), (a1, yb, VZ0), (a0, yt, VZ0), (a0, yt, VZ1)]), side([(a0, yb - 0.002, VZ1), (a0, yb - 0.002, VZ0), (a1, yb, VZ0), (a1, yb, VZ1)]),
                   side([(a0, yb - 0.002, VZ1), (a1, yb, VZ1), (a0, yt, VZ1)]), side([(a0, yb - 0.002, VZ0), (a0, yt, VZ0), (a1, yb, VZ0)])]
    parts.append(sheet(f"DispVent{nm}", blades, M["body"]))

# ---- its top: the bottle's seat (item 1777). The body's own top let go of and a white plate in its place, its outer edge the body's (where
# its rounds stop: cut at 16 points round, the same as everything turned here, so no point of the one sits on an edge of the other), a
# round hole in it SEAT_R across; in the hole a grey collar standing up off the plate, its rim bevelled, a funnel inside it down to a dark
# well the bottle's neck goes down into. The bottle upside down in it, its shoulder resting on the rim (1 mm over it: never in it)
SEAT_R, RIM_Y, WELL_R, WELL_DEEP = 0.112, 0.030, 0.042, 0.065
# (three bands, 96 triangles: its side, the rim's bevel, the funnel straight down to the well; scripts/mesh-audit.mjs had the seven-point
# profile's 192 over a small part's hundred)
SEAT = [(SEAT_R, 0.0), (SEAT_R, 0.020), (0.096, RIM_Y), (WELL_R, 0.003)]
ang = [2 * math.pi * i / 16 for i in range(16)]


def seat_ring(bm, r, y):
    return [bm.verts.new(P(r * math.cos(a), y, r * math.sin(a))) for a in ang]


def turned_open(name, prof, mat, out=True, cap_foot=False):
    """a turned surface (16 round, three's y its axis): `prof` (radius, height) in the order it's walked, its faces turned to face away
    from the axis on its first stretch (`out`; the far side of it, the funnel, then faces in at the axis, the way one looks at it) or in
    at it; smooth (its rim's round too), a hard edge only where its profile turns 60 degrees or more; its first ring shut with a ladder
    (`cap_foot`: facing the way its faces do)"""
    bm = bmesh.new()
    rings = [seat_ring(bm, r, y) for (r, y) in prof]
    for k in range(len(rings) - 1):
        for i in range(16):
            i2 = (i + 1) % 16
            q = (rings[k][i], rings[k + 1][i], rings[k + 1][i2], rings[k][i2])
            f = bm.faces.new(q if out else q[::-1])
            f.smooth = True
    for k in range(1, len(prof) - 1):
        a0 = math.atan2(prof[k][1] - prof[k - 1][1], prof[k][0] - prof[k - 1][0])
        a1 = math.atan2(prof[k + 1][1] - prof[k][1], prof[k + 1][0] - prof[k][0])
        turn = abs((a1 - a0 + math.pi) % (2 * math.pi) - math.pi)
        if turn >= math.radians(60):
            for i in range(16):
                bm.edges.get((rings[k][i], rings[k][(i + 1) % 16])).smooth = False
    if cap_foot:
        for f in ladder_fill(bm, rings[0] if out else rings[0][::-1]):
            f.smooth = False
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


# (the body's top: its flat face inset 2 mm (a flat border round it, so the rounds along its edges keep their own corners and shading:
# cut with it, each was a seven-sided face laddered into triangles as it was exported, scripts/bentflat-audit.mjs's 9 and 20 degrees for
# their even 15), the inner face's four edges cut in four each, the face let go of, the plate from those 16 points to the hole's 16, flat)
bm = bmesh.new()
bm.from_mesh(body.data)
top = [f for f in bm.faces if f.normal.z > 0.999 and abs(f.calc_center_median().z - H) < 1e-5]
assert len(top) == 1, len(top)
bmesh.ops.inset_individual(bm, faces=top, thickness=0.002, depth=0.0, use_even_offset=True)
inner = top[0]
bmesh.ops.subdivide_edges(bm, edges=list(inner.edges), cuts=3, use_grid_fill=False)
top = [f for f in bm.faces if f.normal.z > 0.999 and abs(f.calc_center_median().z - H) < 1e-5 and len(f.verts) == 16]
assert len(top) == 1, len(top)
top = top[0]
edge_pts = sorted(top.verts, key=lambda v: (math.atan2(-v.co.y, v.co.x) + 1e-6) % (2 * math.pi))
assert len(edge_pts) == 16, len(edge_pts)
bmesh.ops.delete(bm, geom=[top], context="FACES_ONLY")
hole = [bm.verts.new(P(SEAT_R * math.cos(a), H, SEAT_R * math.sin(a))) for a in ang]
uvl = bm.loops.layers.uv.active
for i in range(16):
    i2 = (i + 1) % 16
    f = bm.faces.new((edge_pts[i], edge_pts[i2], hole[i2], hole[i]))
    f.normal_update()
    if f.normal.z < 0:
        f.normal_flip()
    f.smooth = False
    f.material_index = 0
    if uvl:
        for lp in f.loops:
            lp[uvl].uv = (lp.vert.co.x / 0.16, lp.vert.co.y / 0.16)
bm.to_mesh(body.data)
bm.free()
body.data.update()
# (its normals: the rounds' as the bevel hardened them, the plate's straight up (new corners have none of their own))
cn = [tuple(c.vector) for c in body.data.corner_normals]
for pg in body.data.polygons:
    if pg.normal.z > 0.999 and abs(pg.center.z - H) < 1e-5:
        for li in pg.loop_indices:
            cn[li] = (0.0, 0.0, 1.0)
body.data.normals_split_custom_set(cn)
bad = sum(1 for c in body.data.corner_normals if not (0.99 < c.vector.length < 1.01))
print("BODY_PLATE_FACES", sum(1 for pg in body.data.polygons if pg.normal.z > 0.999 and abs(pg.center.z - H) < 1e-5), "bad_normals", bad)
seat = turned_open("DispSeat", [(r, H + y) for (r, y) in SEAT], M["plinth"])
parts.append(seat)
well = turned_open("DispWell", [(WELL_R, H - WELL_DEEP), (WELL_R, H + 0.003)], M["recess"], out=False, cap_foot=True)
parts.append(well)
# (which way the seat's faces face: its outer wall away from the axis, its funnel in at it and up; the well's in at it, its floor up)
for o, probe in ((seat, ((SEAT_R, 0.01), (0.07, 0.015))), (well, ((WELL_R, -0.03),))):
    for (r, y) in probe:
        c = P(r, H + y, 0.0)
        pg = min(o.data.polygons, key=lambda p: (p.center - c).length)
        print("FACING", o.name, "at r", r, "radial", round(pg.normal.x, 2), "up", round(pg.normal.z, 2))

# ---- the bottle, upside down in its seat: its shoulder over the rim. Where its upper profile crosses the rim's radius (its own height
# there), its foot that far above the rim, and 1 mm more
prof = JUG.PROFILE
widest = max(range(len(prof)), key=lambda k: prof[k][0])
rim_r = 0.096
hit = None
for k in range(widest, len(prof) - 1):
    (r0, h0), (r1, h1) = prof[k], prof[k + 1]
    if (r0 - rim_r) * (r1 - rim_r) <= 0 and r0 != r1:
        hit = h0 + (h1 - h0) * (r0 - rim_r) / (r0 - r1)
        break
JUG_FOOT_Y = H + RIM_Y + 0.001 + hit
# (and the clearance all down its shoulder and neck to the seat's funnel and well: the bottle's surface at each radius above the
# funnel's there; its neck inside the well's wall)
def jug_y_at(r):
    for k in range(widest, len(prof) - 1):
        (r0, h0), (r1, h1) = prof[k], prof[k + 1]
        if (r0 - r) * (r1 - r) <= 0 and r0 != r1:
            return JUG_FOOT_Y - (h0 + (h1 - h0) * (r0 - r) / (r0 - r1))
    return None
gaps = []
for k in range(len(SEAT) - 1):
    (ra, ya), (rb, yb) = SEAT[k], SEAT[k + 1]
    for t in [j / 8 for j in range(9)]:
        r, y = ra + (rb - ra) * t, H + ya + (yb - ya) * t
        jy = jug_y_at(r)
        if jy is not None:
            gaps.append(jy - y)
# (what of it is down in the well (under the funnel's foot): its widest there, inside the well's wall (its flat faces, in from its round))
in_well = JUG_FOOT_Y - (H + 0.003)
neck_r = 0.0
for k in range(len(prof) - 1):
    (r0, h0), (r1, h1) = prof[k], prof[k + 1]
    for t in [j / 16 for j in range(17)]:
        if h0 + (h1 - h0) * t >= in_well:
            neck_r = max(neck_r, r0 + (r1 - r0) * t)
# (item 1792: the rubber ring round the well's mouth, on the funnel (a hair over its slope), its crest as high as the bottle leaves room
# for: the bottle's shoulder over it NECK_GAP at the least)
FUN_AT = lambda r: H + 0.003 + (r - WELL_R) * (RIM_Y - 0.003) / (0.096 - WELL_R)
NECK_R0, NECK_R1, NECK_GAP = WELL_R + 0.0008, 0.0545, 0.0015
room = min(jug_y_at(NECK_R0 + (NECK_R1 - NECK_R0) * j / 12) - FUN_AT(NECK_R0 + (NECK_R1 - NECK_R0) * j / 12) for j in range(13)
           if jug_y_at(NECK_R0 + (NECK_R1 - NECK_R0) * j / 12) is not None)
crest = max(0.0015, min(0.0045, room - NECK_GAP))
NECK_MID = (NECK_R0 + NECK_R1) / 2
neck = turned_open("DispNeckRing", [(NECK_R0, FUN_AT(NECK_R0) - H + 0.0004), (NECK_MID, FUN_AT(NECK_MID) - H + crest), (NECK_R1, FUN_AT(NECK_R1) - H + 0.0004)],
                   M["recess"], out=False)
neck.location = P(0.0, H, 0.0)
neck_gap = min(jug_y_at(NECK_R0 + (NECK_R1 - NECK_R0) * j / 12) - (FUN_AT(NECK_R0 + (NECK_R1 - NECK_R0) * j / 12) + crest) for j in range(13)
               if jug_y_at(NECK_R0 + (NECK_R1 - NECK_R0) * j / 12) is not None)
parts.append(neck)
print("NECK_RING room_mm", round(room * 1000, 2), "crest_mm", round(crest * 1000, 2), "gap_to_bottle_mm", round(neck_gap * 1000, 2))
print("JUG_FOOT_Y", round(JUG_FOOT_Y, 4), "top_in_room_units", round(JUG_FOOT_Y * 0.825, 4), "neck_tip_y", round(JUG_FOOT_Y - prof[-1][1], 4),
      "well_floor_y", round(H - WELL_DEEP, 4), "least_gap_to_seat_mm", round(min(gaps) * 1000, 2), "neck_to_well_wall_mm",
      round((WELL_R * math.cos(math.pi / 16) - neck_r) * 1000, 2))
with bpy.data.libraries.load(os.path.join(PROJECT, "blender", "waterbottle.blend"), link=False) as (src, dst):
    dst.objects = [n for n in src.objects if n in ("JugShell", "JugWater")]
jug = bpy.data.objects.new("DispJug", None)
bpy.context.collection.objects.link(jug)
jug.location = P(0.0, JUG_FOOT_Y, 0.0)
jug.rotation_euler = (math.pi, 0.0, 0.0)
for o in dst.objects:
    bpy.context.collection.objects.link(o)
    o.parent = jug
    o.location = (0.0, 0.0, 0.0)
    parts.append(o)
parts.append(jug)

# ---- its cord (item 1878, the owner's 「飲水機再往前移，並移動插座，避免被廁所門撞到」: the men's room's door slides open along the wall behind it,
# its face 11.2 cm of the room's out; it stood 5 out, its socket straight behind it, the door through them both). The body's back WALL_GAP off
# the wall now, 18.5 cm of its own; its socket on the wall in the corner to its left, past the end of the open door, over the cups' bin's back: a
# double one, its plate 2 mm off the wall, the lower in use, the upper's two slots open; the cord out of the body's back at its left, down to
# the floor, along it outside the door's way and up into the plug from under it; each end of it inside what it goes into, no two faces in one
# plane
# (item 1877: drawn a tenth bigger, 15 cm of the room's still)
WALL_GAP = 0.185
WALL_Z = -D / 2 - WALL_GAP
SOCK_X, SOCK_Y = -0.30, 0.17
parts.append(box("DispSocket", SOCK_X - 0.035, SOCK_X + 0.035, SOCK_Y, SOCK_Y + 0.11, WALL_Z + 0.002, WALL_Z + 0.01, M["body"]))
for k in (-1, 1):
    x = SOCK_X + 0.0085 * k
    parts.append(quad(f"DispSlot{k}", [(x - 0.002, SOCK_Y + 0.071, WALL_Z + 0.0115), (x + 0.002, SOCK_Y + 0.071, WALL_Z + 0.0115),
                                       (x + 0.002, SOCK_Y + 0.089, WALL_Z + 0.0115), (x - 0.002, SOCK_Y + 0.089, WALL_Z + 0.0115)], M["recess"]))
parts.append(box("DispPlug", SOCK_X - 0.015, SOCK_X + 0.015, SOCK_Y + 0.014, SOCK_Y + 0.048, WALL_Z + 0.008, WALL_Z + 0.036, M["tray"]))


def cable(name, pts, r, sides, mat, per=2):
    """a cord through `pts` (three's frame), `per` lengths between each two, `sides` round, open at its ends (inside what they go into)"""
    q = [Vector(p) for p in pts]
    way = []
    for i in range(len(q) - 1):
        a, b, c, d = q[max(0, i - 1)], q[i], q[i + 1], q[min(len(q) - 1, i + 2)]
        for s in range(per):
            t = s / per
            way.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    way.append(q[-1])
    bm = bmesh.new()
    rings, up = [], Vector((1.0, 0.0, 0.0))
    for i, p in enumerate(way):
        along = (way[min(len(way) - 1, i + 1)] - way[max(0, i - 1)]).normalized()
        up = (up - along * up.dot(along)).normalized()
        side = along.cross(up)
        rings.append([bm.verts.new(P(*(p + (up * math.cos(2 * math.pi * k / sides) + side * math.sin(2 * math.pi * k / sides)) * r))) for k in range(sides)])
    for a, b in zip(rings, rings[1:]):
        for k in range(sides):
            bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
    return mesh_of(name, bm, mat, True)


CORD_R = 0.0045
CORD_Z = WALL_Z + 0.024
parts.append(cable("DispCord", [(SOCK_X, SOCK_Y + 0.02, CORD_Z), (SOCK_X, 0.09, CORD_Z + 0.004), (SOCK_X + 0.004, 0.02, CORD_Z + 0.02), (SOCK_X + 0.02, CORD_R + 0.001, CORD_Z + 0.05),
                                (-0.245, CORD_R + 0.001, -0.225), (-0.195, CORD_R + 0.001, -0.192), (-0.15, 0.022, -0.184), (-0.128, 0.075, -0.18), (-0.122, 0.095, -0.158)],
                   CORD_R, 5, M["tray"]))

# ---- (item 1792) the painted details: one picture (512 square, its colour, its relief, its letters' and marks' alpha: cut out where it has
# none, the game's alphaTest), a quad 1.5 mm off each face it's on
DS = 512
dcol = np.zeros((DS, DS, 3), np.float32)
dalpha = np.zeros((DS, DS), np.float32)
dh = np.ones((DS, DS), np.float32)
YY, XX = np.mgrid[0:DS, 0:DS].astype(np.float32) + 0.5     # (row 0 the picture's foot: v up, as Blender's)


def rrect(x0, y0, x1, y1, r):
    """a rounded rectangle's coverage (pixels, soft at its edge)"""
    cx, cy, hx, hy = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 - r, (y1 - y0) / 2 - r
    qx, qy = np.abs(XX - cx) - hx, np.abs(YY - cy) - hy
    d = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
    return np.clip(0.5 - d, 0, 1)


def paint(mask, rgb, a=1.0):
    m = mask[..., None]
    dcol[:] = dcol * (1 - m) + np.asarray(rgb, np.float32) * m
    dalpha[:] = np.maximum(dalpha, mask * a)


def text_mask(body, font_path, x0, y0, x1, y1):
    """letters fitted into a box of the picture (pixels), kept to their own shape, centred: their triangles filled, 4 x 4 a pixel"""
    cu = bpy.data.curves.new("t_" + body, "FONT")
    cu.body = body
    if os.path.exists(font_path):
        cu.font = bpy.data.fonts.load(font_path, check_existing=True)
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    ob = bpy.data.objects.new("t_" + body, cu)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.update()
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    bm_ = bmesh.new()
    bm_.from_mesh(me)
    bmesh.ops.triangulate(bm_, faces=bm_.faces[:])
    tris = [[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm_.faces]
    bm_.free()
    ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
    bpy.data.objects.remove(ob)
    xs, ys = [q[0] for t in tris for q in t], [q[1] for t in tris for q in t]
    k = min((x1 - x0) / (max(xs) - min(xs)), (y1 - y0) / (max(ys) - min(ys)))
    ox, oy = (x0 + x1) / 2 - k * (max(xs) + min(xs)) / 2, (y0 + y1) / 2 - k * (max(ys) + min(ys)) / 2
    SS = 4
    m = np.zeros((DS * SS, DS * SS), np.float32)
    for t in tris:
        q = [((a * k + ox) * SS, (b * k + oy) * SS) for a, b in t]
        bx0, bx1 = int(max(0, min(p_[0] for p_ in q) - 1)), int(min(DS * SS, max(p_[0] for p_ in q) + 2))
        by0, by1 = int(max(0, min(p_[1] for p_ in q) - 1)), int(min(DS * SS, max(p_[1] for p_ in q) + 2))
        if bx1 <= bx0 or by1 <= by0:
            continue
        Y_, X_ = np.mgrid[by0:by1, bx0:bx1].astype(np.float32) + 0.5
        (ax, ay), (bx, by), (cx, cy) = q
        d1 = (bx - ax) * (Y_ - ay) - (by - ay) * (X_ - ax)
        d2 = (cx - bx) * (Y_ - by) - (cy - by) * (X_ - bx)
        d3 = (ax - cx) * (Y_ - cy) - (ay - cy) * (X_ - cx)
        inside = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
        m[by0:by1, bx0:bx1] = np.maximum(m[by0:by1, bx0:bx1], inside.astype(np.float32))
    return m.reshape(DS, SS, DS, SS).mean(axis=(1, 3))


# (item 1877: the louvres and the drip tray's grille are made now, not painted; in the louvres' place the service record: columns 8..248, rows
# 264..504: a white card, a blue head with its words, a table of what was seen to and when, a scrawl by each, a tape over its top corners)
FONT_ZH, FONT_EN = "C:/Windows/Fonts/msjhbd.ttc", "C:/Windows/Fonts/arialbd.ttf"
paint(rrect(8, 264, 248, 504, 8), (0.97, 0.97, 0.94))
paint(rrect(14, 456, 242, 498, 5), (0.12, 0.33, 0.66))
paint(text_mask("保養紀錄卡", FONT_ZH, 36, 463, 220, 491), (0.97, 0.97, 0.95))
for y in (446, 410, 374, 338, 302):
    paint(rrect(16, y - 1.2, 240, y + 1.2, 1), (0.45, 0.5, 0.58))
for x in (82, 184):
    paint(rrect(x - 1.2, 302, x + 1.2, 446, 1), (0.45, 0.5, 0.58))
for i, (when, what) in enumerate((("日期", "項目"), ("11/20", "濾心更換"), ("12/04", "水箱清洗"), ("12/18", "桶座消毒"))):
    y = 428 - i * 36
    ink = (0.2, 0.24, 0.3) if i == 0 else (0.1, 0.16, 0.42)
    paint(text_mask(when, FONT_ZH if i == 0 else FONT_EN, 22, y - 11, 76, y + 11), ink)
    paint(text_mask(what, FONT_ZH, 90, y - 12, 178, y + 12), ink)
    if i:
        # (initialled: a loop and a tail in blue ink)
        for t in np.linspace(0, 1, 60):
            px, py = 194 + 38 * t, y + 8 * math.sin(t * 9 + i) * (1 - t * 0.5) + 3 * math.cos(t * 21 + i * 2)
            paint(np.clip(1.6 - np.hypot(XX - px, YY - py), 0, 1), (0.1, 0.2, 0.62))
    else:
        paint(text_mask("簽名", FONT_ZH, 190, y - 11, 234, y + 11), ink)
paint(text_mask("下次保養：一個月後", FONT_ZH, 24, 274, 232, 294), (0.72, 0.16, 0.12))
# (the maker's badge: columns 264..504, rows 272..384: a white enamel plate, a blue rim, a blue drop and the name, an invented one
# (泉澄, "a clear spring": checked, no maker of the name), the Latin under it)
badge = rrect(266, 274, 502, 382, 22)
paint(badge, (0.12, 0.33, 0.66))
paint(rrect(271, 279, 497, 377, 18), (0.97, 0.97, 0.96))
drop_c = (318, 318)
dd = np.hypot(XX - drop_c[0], YY - drop_c[1])
drop = np.clip(0.5 - (dd - 26), 0, 1)
tip = np.clip(0.5 - (np.abs(XX - drop_c[0]) * 1.25 - (366 - YY) * 0.62), 0, 1) * (YY > drop_c[1]) * (YY < 364)
paint(np.maximum(drop, tip), (0.14, 0.42, 0.8))
paint(np.clip(0.5 - (np.hypot(XX - 309, YY - 309) - 7), 0, 1), (0.88, 0.94, 1.0))
paint(text_mask("泉澄", FONT_ZH, 356, 316, 486, 368), (0.12, 0.33, 0.66))
paint(text_mask("QUANCHENG", FONT_EN, 360, 288, 482, 306), (0.35, 0.37, 0.4))
# (the energy label: columns 8..120, rows 8..200: white, a green head with its words, five bars green to red, the first marked "1")
label = rrect(8, 8, 120, 200, 4)
paint(label, (0.97, 0.97, 0.95))
paint(rrect(12, 166, 116, 196, 3), (0.1, 0.55, 0.3))
paint(text_mask("能源效率", FONT_ZH, 18, 172, 110, 190), (0.97, 0.97, 0.95))
for i, rgb in enumerate(((0.1, 0.6, 0.3), (0.45, 0.72, 0.2), (0.95, 0.8, 0.1), (0.95, 0.55, 0.1), (0.86, 0.2, 0.12))):
    y0 = 136 - i * 24
    paint(rrect(16, y0, 50 + i * 10, y0 + 18, 2), rgb)
paint(rrect(78, 136, 112, 156, 3), (0.1, 0.1, 0.1))
paint(text_mask("1", FONT_EN, 86, 139, 104, 153), (0.97, 0.97, 0.95))
for i in range(3):
    paint(rrect(16, 16 + i * 10, 112 - i * 18, 21 + i * 10, 2), (0.6, 0.6, 0.6))
dcol[:] = np.clip(dcol, 0, 1)
detail = pbr("DispDetail", (1, 1, 1), tex=image("disp_detail", dcol, alpha=dalpha), nrm=image("disp_detail_n", to_normal(dh, 3.0), data=True),
             rough=0.45, blend=True)


def dquad(name, pts, out, u0, v0, u1, v1):
    """a decal: one quad (three's frame, its corners from its picture's (u0, v0) round), turned to face `out` (three's frame)"""
    bm_ = bmesh.new()
    uvl_ = bm_.loops.layers.uv.new()
    f = bm_.faces.new([bm_.verts.new(P(*q)) for q in pts])
    for lp, uv in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
        lp[uvl_].uv = uv
    f.normal_update()
    if f.normal.dot(P(*out)) < 0:
        bmesh.ops.reverse_faces(bm_, faces=[f], flip_multires=False)
    me_ = bpy.data.meshes.new(name)
    bm_.to_mesh(me_)
    bm_.free()
    o = bpy.data.objects.new(name, me_)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(detail)
    return o


A = 1 / DS
LIFT = 0.0015
# (the service record on the door, to its right: 8.4 cm square)
parts.append(dquad("DispRecord", [(0.022, 0.150, front + LIFT), (0.106, 0.150, front + LIFT), (0.106, 0.234, front + LIFT), (0.022, 0.234, front + LIFT)],
                   (0, 0, 1), 8 * A, 264 * A, 248 * A, 504 * A))
# (the badge over the panel: 11 cm by 5.1)
parts.append(dquad("DispBadge", [(-0.055, 0.79, front + LIFT), (0.055, 0.79, front + LIFT), (0.055, 0.841, front + LIFT), (-0.055, 0.841, front + LIFT)],
                   (0, 0, 1), 266 * A, 274 * A, 502 * A, 382 * A))
# (the energy label high on its right side, toward the front: 5.5 cm by 9.4)
ex = W / 2 + LIFT
parts.append(dquad("DispEnergy", [(ex, 0.625, 0.085), (ex, 0.625, 0.03), (ex, 0.719, 0.03), (ex, 0.719, 0.085)], (1, 0, 0), 8 * A, 8 * A, 120 * A, 200 * A))

root = bpy.data.objects.new("WaterDispenser", None)
bpy.context.collection.objects.link(root)
for o in parts:
    if o.parent is None:
        o.parent = root
tri = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts if o.type == "MESH"}
print("DISPENSER_TRIS", sum(tri.values()), tri)
if PREVIEW:
    target = P(0.15, 0.75, 0)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(1.3, 1.7, 2.8)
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
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "waterDispenser.glb"),
            os.path.join(PROJECT, "blender", "waterdispenser.blend"), PREVIEW)
print("DISPENSER_DONE")
