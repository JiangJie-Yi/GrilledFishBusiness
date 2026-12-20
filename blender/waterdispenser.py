"""The water dispenser (飲水機, item 1717, the owner's: 「這邊放一個飲水機」「要給客人裝水及喝水的地方」): a standing hot-and-cold one of
the kind every shop in Taiwan has, for the customers to help themselves to a cup of water. White body on a dark plinth, a 20-litre bottle
upside down in the seat on its top (item 1777, the owner's: 「…放入飲水機上面做結合，記得他有容升數，是會用完。」: blender/waterbottle.py
makes the bottle; its water drawn from the bottle, not the shop's main, so no hose: its cord to a socket on the wall behind, for its heater
and its cooler), a recess in its front with two taps (hot, red, on the left; cold, blue, on the right) over a drip tray,
the panel over them painted by the game (scene: the words in the language on screen). Beside it on its right a little wooden stand for the
cups (item 1717, Origin's brief: clean cups beside it, and a place to put the used ones, stacked): stainless tumblers, the usual in a
Taiwanese eatery, washed and used again; on the stand's top a tray where the clean ones stand upside down in two stacks, and a tub the
used ones go into, nested; the stand's front says which is which (the game's picture). The cups themselves are drawn by the game (as many
as there are), from the one "Cup" here.

Nodes (three's frame: y up, its front toward +z, its foot's middle at the origin, its back at z = -D/2):
- "DispBody" (white enamel), "DispPlinth", "DispRecess" (the dark back of the recess), "DispTray" (the drip tray, its grille painted),
  "DispPanel" (the panel's face: the picture's top 60 %, the game's), "DispTapHot", "DispTapWarm", "DispTapCold" (the paddles: hot, warm,
  cold, left to right), "DispNozzleHot/Warm/Cold", "DispSeat" (the bottle's seat on its top: a grey collar, the bottle's shoulder on its
  rim, a funnel in it down to the well), "DispWell" (the dark well under the funnel the bottle's neck goes down into), "DispCord" and
  "DispSocket" (its cord and the socket on the wall, WALL_GAP behind its back)
- "DispJug" (the bottle in its seat, upside down: its foot up, its neck down the well, its shoulder 1 mm over the seat's rim), in it
  "JugShell" and "JugWater" (blender/waterbottle.py's, its water full: the game drops its level for the litres left)
- "CupStand" (the wooden stand beside it), "CupTray" (its tray for the clean cups), "CupTub" (the used cups' tub), "CupSignClean" and
  "CupSignUsed" (the words on the stand's front: the picture's next two fifths), "Cup" (one stainless tumbler, its foot at its origin)

Run:
    blender -b --factory-startup --python blender/waterdispenser.py -- <project path> [preview.png]
(blender/waterbottle.py first: this takes the bottle from blender/waterbottle.blend)
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
import waterbottle as JUG  # noqa: E402  (its profile: the bottle's made by its own script, run first)

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

# (the body: as wide, deep and tall as the usual ones (30 x 33 x 95 cm), the bottle's collar on top; the recess in its front, the taps in it)
W, D, H = 0.31, 0.33, 0.95
PLINTH = 0.05
REC_Y0, REC_Y1, REC_W, REC_D = 0.40, 0.62, 0.24, 0.07
PANEL_Y0, PANEL_Y1 = 0.66, 0.78
TAP_X = 0.07
# (the cups' stand: beside it on its right, as deep as its body less its plinth's lip, to a little lower than its drip tray's top)
ST_X0, ST_X1, ST_Z0, ST_Z1, ST_H = W / 2 + 0.03, W / 2 + 0.39, -0.14, 0.14, 0.62
CUP_H = 0.085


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
    "cup": pbr("CupSteel", (0.8, 0.82, 0.84), rough=0.3, metal=1.0),
    "wood": pbr("CupStandWood", (0.42, 0.27, 0.15), rough=0.6),
    "tub": pbr("CupTubGrey", (0.5, 0.55, 0.58), rough=0.5),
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
                                (0.115, PANEL_Y1 - 0.005, front + 0.0055), (-0.115, PANEL_Y1 - 0.005, front + 0.0055)], M["panel"], (0.4, 1.0)))
# ---- the drip tray at the recess's foot: a grey slab standing out, its top's grille painted by the game too (on the panel's picture's
# foot); and the two taps: a steel nozzle down out of the hood each side, a paddle in its colour in front of it
parts.append(box("DispTray", -REC_W / 2 + 0.01, REC_W / 2 - 0.01, REC_Y0 - 0.012, REC_Y0 + 0.02, front, front + REC_D + 0.02, M["tray"]))
for sd, mat, kind in ((-1, "hot", "Hot"), (0, "warm", "Warm"), (1, "cold", "Cold")):
    x = sd * TAP_X
    parts.append(lathe(f"DispNozzle{kind}", [(0.01, REC_Y1 - 0.075), (0.01, REC_Y1 - 0.04), (0.014, REC_Y1 - 0.034)], 8,
                       M["nozzle"], at=(x, 0.0, front + REC_D - 0.032)))
    parts.append(box(f"DispTap{kind}", x - 0.02, x + 0.02, REC_Y1 - 0.085, REC_Y1 - 0.034, front + REC_D - 0.012, front + REC_D + 0.004, M[mat]))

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
print("JUG_FOOT_Y", round(JUG_FOOT_Y, 4), "top_in_room_units", round(JUG_FOOT_Y * 0.75, 4), "neck_tip_y", round(JUG_FOOT_Y - prof[-1][1], 4),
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

# ---- its cord: out of its back low down, straight back into the plug in a socket low on the wall behind (its plate 2 mm off the wall,
# the wall's face WALL_GAP behind the body's back); each end of it inside what it goes into, no two faces in one plane
WALL_GAP = 0.068
WALL_Z = -D / 2 - WALL_GAP
parts.append(box("DispSocket", 0.088 - 0.035, 0.088 + 0.035, 0.10, 0.17, WALL_Z + 0.002, WALL_Z + 0.012, M["body"]))
parts.append(box("DispPlug", 0.088 - 0.016, 0.088 + 0.016, 0.118, 0.152, WALL_Z + 0.010, WALL_Z + 0.03, M["recess"]))
parts.append(box("DispCord", 0.0845, 0.0915, 0.1315, 0.1385, WALL_Z + 0.025, -D / 2 + 0.006, M["recess"]))

# ---- the cups' stand (item 1717)
# (the cups' stand: a little wooden cabinet, its top's edge rounded; on it the clean cups' tray (left) and the used cups' tub (right))
parts.append(chunky_box("CupStand", ST_X0, ST_X1, -ST_Z1, -ST_Z0, 0.0, ST_H, 0.012, 2, M["wood"], M["wood"], bottom=False))
TRAY_X0, TRAY_X1 = ST_X0 + 0.015, ST_X0 + 0.185
parts.append(box("CupTray", TRAY_X0, TRAY_X1, ST_H, ST_H + 0.012, -0.075, 0.095, M["tub"]))
TUB_X = ST_X1 - 0.095
parts.append(lathe("CupTub", [(0.07, 0.0), (0.08, 0.075), (0.066, 0.008)], 16, M["tub"], at=(TUB_X, ST_H, 0.01)))
# (the words on its front, under each: 2 mm off the stand's face)
sz = ST_Z1 + 0.002
parts.append(quad("CupSignClean", [(TRAY_X0, 0.47, sz), (TRAY_X1, 0.47, sz), (TRAY_X1, 0.55, sz), (TRAY_X0, 0.47 + 0.08, sz)], M["panel"], (0.2, 0.4)))
parts.append(quad("CupSignUsed", [(TUB_X - 0.085, 0.47, sz), (TUB_X + 0.085, 0.47, sz), (TUB_X + 0.085, 0.55, sz), (TUB_X - 0.085, 0.55, sz)], M["panel"], (0.0, 0.2)))
# (one stainless tumbler, open at the top: out and up its side, over its lip, down inside to its floor)
cup = lathe("Cup", [(0.029, 0.0), (0.0385, CUP_H), (0.0345, CUP_H - 0.001), (0.027, 0.006)], 12, M["cup"])
cup.location = (0.0, 0.0, 0.0)
parts.append(cup)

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
