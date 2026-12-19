"""The water dispenser (飲水機, item 1717, the owner's: 「這邊放一個飲水機」「要給客人裝水及喝水的地方」): a standing hot-and-cold one of
the kind every shop in Taiwan has, for the customers to help themselves to a cup of water. White body on a dark plinth, plumbed in (a
hose from its back to a stop valve on the wall: its water through the shop's meter), a grey lid on top, a recess in its front with two taps (hot, red, on the left; cold, blue, on the right) over a drip tray,
the panel over them painted by the game (scene: the words in the language on screen); a tube of paper cups at its right side, a bin for
the used ones beside it, and one paper cup on its own for a hand to hold.

Nodes (three's frame: y up, its front toward +z, its foot's middle at the origin, its back at z = -D/2):
- "DispBody" (white enamel), "DispPlinth", "DispRecess" (the dark back of the recess), "DispTray" (the drip tray, its grille painted),
  "DispPanel" (the panel's face: UVs 0..1 over it, its picture the game's), "DispTapHot", "DispTapCold" (the paddles), "DispNozzle",
  "DispLid", "DispFeed" and "DispValve" (the hose and the stop valve on the wall, WALL_GAP behind its back), "DispCupTube" (clear), "DispCupStack" (the cups in it), "DispBracket"
- "CupBin" (the used cups' bin, beside it, its own foot at the origin's level) and "PaperCup" (a cup on its own, foot at its origin)

Run:
    blender -b --factory-startup --python blender/waterdispenser.py -- <project path> [preview.png]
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
PREVIEW = argv[1] if len(argv) > 1 else None

# (the body: as wide, deep and tall as the usual ones (30 x 33 x 95 cm), the bottle's collar on top; the recess in its front, the taps in it)
W, D, H = 0.31, 0.33, 0.95
PLINTH = 0.05
REC_Y0, REC_Y1, REC_W, REC_D = 0.40, 0.62, 0.24, 0.07
PANEL_Y0, PANEL_Y1 = 0.66, 0.78
TAP_X = 0.055
BIN_X = W / 2 + 0.17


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


def quad(name, pts, mat):
    """one face (three's frame), UVs from its first corner: (0,0) (1,0) (1,1) (0,1)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
    for lp, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        lp[uvl].uv = uv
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
    "clear": pbr("DispTubeClear", (0.85, 0.92, 0.97), rough=0.15),
    "cup": pbr("DispPaperCup", (0.97, 0.97, 0.95), rough=0.7),
    "bin": pbr("DispBinGrey", (0.42, 0.45, 0.48), rough=0.55),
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
                                (0.115, PANEL_Y1 - 0.005, front + 0.0055), (-0.115, PANEL_Y1 - 0.005, front + 0.0055)], M["panel"]))
# ---- the drip tray at the recess's foot: a grey slab standing out, its top's grille painted by the game too (on the panel's picture's
# foot); and the two taps: a steel nozzle down out of the hood each side, a paddle in its colour in front of it
parts.append(box("DispTray", -REC_W / 2 + 0.01, REC_W / 2 - 0.01, REC_Y0 - 0.012, REC_Y0 + 0.02, front, front + REC_D + 0.02, M["tray"]))
for sd, mat, name in ((-1, "hot", "DispTapHot"), (1, "cold", "DispTapCold")):
    x = sd * TAP_X
    parts.append(lathe(f"DispNozzle{'Hot' if sd < 0 else 'Cold'}", [(0.011, REC_Y1 - 0.075), (0.011, REC_Y1 - 0.04), (0.016, REC_Y1 - 0.034)], 8,
                       M["nozzle"], at=(x, 0.0, front + REC_D - 0.032)))
    # (the paddle: pushed back to pour; a rounded slab hanging from the hood's lip, in front of the nozzle)
    parts.append(box(name, x - 0.022, x + 0.022, REC_Y1 - 0.085, REC_Y1 - 0.034, front + REC_D - 0.012, front + REC_D + 0.004, M[mat]))

# ---- its top: plumbed in (no bottle on it: every cup drawn goes through the shop's water meter, item 1716), a grey lid over the tanks set
# into the body's top, 2 mm proud of it, its front edge rounded down a little
parts.append(chunky_box("DispLid", -W / 2 + 0.03, W / 2 - 0.03, -D / 2 + 0.03, D / 2 - 0.05, H - 0.01, H + 0.022, 0.01, 2, M["plinth"], M["plinth"]))
# ---- the feed: a white hose out of its back low down, bent round into a stop valve on the wall behind (its plate 2 mm off the wall, the
# wall's face WALL_GAP behind the body's back)
WALL_GAP = 0.068
parts.append(box("DispFeed", 0.083, 0.097, 0.113, 0.127, -D / 2 - WALL_GAP + 0.012, -D / 2 + 0.01, M["body"]))
parts.append(box("DispValve", 0.09 - 0.025, 0.09 + 0.025, 0.12 - 0.03, 0.12 + 0.03, -D / 2 - WALL_GAP + 0.002, -D / 2 - WALL_GAP + 0.014, M["nozzle"]))

# ---- the paper cups: a clear tube on a bracket at its right side, the cups stacked in it (their lips a ring each, painted on the stack)
tx, tz, ty0, ty1 = W / 2 + 0.05, 0.06, 0.46, 0.8
parts.append(box("DispBracket", W / 2 - 0.002, tx - 0.03, ty1 - 0.05, ty1 - 0.02, tz - 0.012, tz + 0.012, M["plinth"]))
parts.append(lathe("DispCupTube", [(0.042, ty0), (0.042, ty1)], 16, M["clear"], at=(tx, 0.0, tz), cap0=False, cap1=False))
parts.append(lathe("DispCupStack", [(0.031, ty0 + 0.012), (0.036, ty0 + 0.02), (0.036, ty1 - 0.03), (0.033, ty1 - 0.02)], 12, M["cup"],
                   at=(tx, 0.0, tz), v_scale=12))

# ---- the bin for the used cups, standing beside it on the floor: a grey drum, its lid a shallow dome with a round mouth
parts.append(lathe("CupBin", [(0.1, 0.0), (0.11, 0.025), (0.11, 0.37), (0.085, 0.39), (0.045, 0.385)], 16, M["bin"],
                   at=(BIN_X, 0.0, 0.0), cap1=False))
# (the dark of its mouth, a little in from the lid's rim (in front of the inside, never in a face's plane))
parts.append(lathe("CupBinMouth", [(0.045, 0.374)], 16, M["recess"], at=(BIN_X, 0.0, 0.0), cap0=True, cap1=False))

# ---- a paper cup on its own (for a hand, and the ones left about): 12 round, its rolled lip, its foot shut
cup = lathe("PaperCup", [(0.026, 0.0), (0.035, 0.075), (0.037, 0.078), (0.036, 0.081)], 12, M["cup"], cap1=False)
cup.location = (0.0, 0.0, 0.0)
parts.append(cup)

root = bpy.data.objects.new("WaterDispenser", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
tri = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("DISPENSER_TRIS", sum(tri.values()), tri)
if PREVIEW:
    target = P(0.08, 0.7, 0)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(1.1, 1.3, 2.2)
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
