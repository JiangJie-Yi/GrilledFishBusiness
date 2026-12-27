"""The toilets' sliding doors (引き戸), in cedar, and the staff's: wcDoor.glb, six nodes.

- "WcDoorPanel": one sliding panel, a waist-high board shoji (腰高障子): a frame of straight-grained cedar (two stiles, a top rail, a deep bottom
  rail, a rail across at the waist), below it a board of figured cedar (板目, its grain in arches across it) and above a lattice of fine
  kumiko (four upright and four rows across, item 1113) over washi; on the board near the free edge a small brass plate for the lock's little
  window (the game lays 使用中 / 空き on it) and under it a sunk oval pull (引手), black lacquer in a brass rim. Its origin the middle of its
  foot, in the middle of its thickness; its face toward -x (the room), z across it, y up.
- "StaffDoorPanel" (item 1815, the owner's 「拉門應該朝外」): the staff's door's, the same, lapping its doorway's posts further.
- "WcDoorFrame": the doorway's two posts, dark cedar, in the doorway's frame (its middle at z = 0, the wall's face at x = 0, the room toward -x).
- "StaffDoorRail", "WcDoorRail" (the women's, sliding toward +z), "WcDoorRailM" (the men's, the other way round, toward -z): what each runs in,
  the panels' own light cedar, in the doorway's frame: the sill (敷居) in the floor, as long as the panel's run, ending in a piece across it, and the head
  (鴨居) as long over it, ending the same way (the men's over the doorway alone, on 10 cm past its post); two grooves down each (doorrail.py), the panel in the outer. The staff's have a post at the shut
  end for the panel to meet (戸当り); the toilets' two pairs meet between their doorways, one timber to look at.

(Item 2018, the owner's 「目前的拉門滑軌不太像」, with a photo of a real head from under, grooves cut down one timber and the door's top in its own:
item 1968's strip, brass rail and stop on the floor, and the head over the doorway alone, are gone. The doorway's raised sill too, 15 mm over the
boards: the sill's 8 runs through it. The men's head no further: the koi print hangs at its height on that wall, from 0.60 on. The staff's goes on in
front of the beauty scroll's cord, a gap of 3 mm behind it there; the women's under the loudspeaker's bracket, 4 mm.)

(Item 1968, the owner's 「滑輪統一改在地板，廁所也是，不用做的太明顯。」, his red box round the dark rail out over the wall past the staff's door,
over the beauty scroll: item 1815 had hung that door from it. All three doors one way since (下荷重のアウトセット引戸): they stand on the floor,
before the doorway's posts, lapping them.)

Every member's grain runs along it (its own UVs), the board's arches across the board. Run:
    blender -b --factory-startup --python blender/wcdoor.py -- <project path> [preview.png]
"""
import math
import os
import sys
import zlib

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
from doorrail import STRIPS, rail_sheet, section, timber  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
# (the doorway's opening as the game has it: WC_W 0.82 by WC_H 1.85; one repeat of the wood's picture over 0.4 of the wood)
# (item 1131, after item 1136's ellipse: built at the height it stands at in the game, K (bar.ts ROOM_K) of the 1.85 it was made for; drawn
# squashed to it (scale-y ROOM_K in wc.tsx and staffDoor.tsx) its round pull was an oval again, 0.75 as tall as wide (the owner's: round).
# What has a height of its own kept as it was seen (K of it); the pull round)
K = 0.75
OW, OH = 0.82, 1.85 * K
TILE = 0.4
# (item 2018) where the three doors run, in the doorway's frame. Across, from the wall out: the timbers' second groove (empty, as in any house: a
# pair's), the ridge the posts' faces come down in, the panels' groove (their thickness and 1.5 mm each side), the lip, to TIMBER_X; RUN_X the middle
# of a panel's thickness
RUN_X, TIMBER_X = 0.081, 0.109
GROOVES = [(-0.0965, -0.0655), (-0.0575, -0.0315)]
# up: the boards' top over the frame's floor; the sill's top (8 mm over them) and its grooves' floor (1.5 mm over them, so the boards don't come up
# through it); a panel's foot, down in its groove (dining/wc.tsx's DOOR_OUT, DOOR_LIFT); the head's height, its grooves' depth, a panel's top up in it
BOARDS = 0.004
SILL_Y, SILL_IN, FOOT_Y = BOARDS + 0.008, BOARDS + 0.0015, BOARDS + 0.003
HEAD_H, GROOVE, UP = 0.036, 0.018, 0.014
# how far a panel stops clear of the pieces at the two ends of its run, how wide the one across the sill's far end is, their faces 2 mm before the
# timbers'; how far the men's head goes on past the doorway's post (角柄)
CLEAR, END_W, POST_X, HORN = 0.004, 0.026, TIMBER_X + 0.002, 0.10
# where the staff's head stands off the wall, on from there: the beauty scroll's cord comes 6 mm out from it
CORD_X = -0.009
# how wide the toilets' panel is and the staff's (each side of the doorway 2 and 4 cm over its posts), and as tall as takes their tops into the groove
DW, STAFF_W, DH = OW + 0.04, OW + 0.08, OH + UP - FOOT_Y
# how far each slides (dining/wc.tsx's PANEL_SLIDE, dining/staffDoor.tsx's STAFF_SLIDE)
WC_GO, STAFF_GO = 0.75, 0.82


def P(x, y, z):
    """the game's frame (y up) into Blender's (z up)"""
    return Vector((x, -z, y))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# =====================================================================
# Textures: the wood's grain runs along v
# =====================================================================
def wood(base, dark, figure, N=512, sd=7):
    """cedar: `figure` 0 straight-grained (the frame's members, quarter-sawn), 1 flame-figured (a flat-sawn board, arches nested along it)"""
    seed(sd)
    u, v = grid01(N)
    wob = fbm(N, 3, 2, 4) - 0.5
    straight = u * 9.0 + 0.1 * np.sin(2 * math.pi * v) + wob * 0.5
    # (a flat-sawn board: the log's rings cut through at a slant, so arches nest one inside the next climbing the board (cathedral), the
    # centre line wandering; drawn once over the whole board, not repeated)
    centre = 0.5 + 0.08 * np.sin(2 * math.pi * v * 0.7 + 1.1) + wob * 0.06
    arches = ((u - centre) * 2.0) ** 2 * 5.0 - v * 5.5 + wob * 0.35
    ring = straight * (1 - figure) + arches * figure
    late = smooth(0.6, 0.97, np.sin(2 * math.pi * ring * (2.2 if not figure else 1.0)))
    col = mix(np.broadcast_to(np.asarray(base, np.float32), u.shape + (3,)).copy(), dark, late * (0.7 if not figure else 0.5))
    # (the fine lines between, and the soft streaks along)
    fine = np.sin(2 * math.pi * (u * 40 + wob * 4 + fbm(N, 5, 2, 3)))
    col = mix(col, np.asarray(dark, np.float32), smooth(0.8, 1.0, fine) * 0.25)
    col = col * (0.9 + 0.2 * fbm(N, 8, 2, 3))[..., None]
    # (a knot or two in the figured board)
    if figure:
        for cx, cy, r in ((0.78, 0.22, 0.014),):
            d = np.sqrt(((u - cx) * 1.0) ** 2 + ((v - cy) * 0.5) ** 2)
            col = mix(col, np.asarray(dark, np.float32) * 0.8, smooth(r, r * 0.4, d) * 0.85)
    return col


def washi():
    """the paper: warm white, its fibres showing, a little uneven"""
    seed(3)
    N = 256
    u, v = grid01(N)
    col = mix((0.95, 0.92, 0.85), (0.91, 0.87, 0.78), fbm(N, 6, 6, 4) * 0.6)
    fib = smooth(0.82, 0.95, vnoise(N, 60, 14)) * smooth(0.4, 0.9, vnoise(N, 10, 10))
    return mix(col, (0.82, 0.76, 0.64), fib * 0.5)


M = {"cedar": pbr("WcDoorCedar", (1, 1, 1), tex=image("wcdoorcedar", wood((0.5, 0.32, 0.19), (0.33, 0.19, 0.1), 0)), rough=0.6),
     "board": pbr("WcDoorBoard", (1, 1, 1), tex=image("wcdoorboard", wood((0.64, 0.43, 0.27), (0.42, 0.25, 0.13), 1, sd=9)), rough=0.6),
     # (the doorways' posts the room's dark wood; the timbers the doors run in the doors' own, as light as the floor's boards they lie on: in
     # the posts' they went black, their grooves with them)
     "frame": pbr("WcDoorFrameWood", (1, 1, 1), tex=image("wcdoorframe", rail_sheet(wood((0.3, 0.18, 0.1), (0.18, 0.1, 0.05), 0, sd=11), wood((0.6, 0.4, 0.245), (0.42, 0.26, 0.145), 0, sd=11))), rough=0.6),
     "paper": pbr("WcDoorPaper", (1, 1, 1), tex=image("wcdoorpaper", washi()), rough=0.9),
     "brass": pbr("WcDoorBrass", lin("#c49a48"), rough=0.35, metal=1.0),
     "lacquer": pbr("WcDoorLacquer", lin("#141010"), rough=0.3)}


def beam(name, x, y, z, mat, parts, fit=False, along=None, sheet=None):
    """a box from x[0]..x[1], y[0]..y[1], z[0]..z[1] (the game's frame), its UVs on each face from the face's own two axes, the box's
    longest axis along v, so the grain runs along the member (`along`: that axis given, 0 x, 1 y, 2 z; `sheet`: the picture a rail_sheet: its
    "plain" left half, or its strip of that name, as wide as the widest of the box's faces)"""
    lo, hi = (x[0], y[0], z[0]), (x[1], y[1], z[1])
    size = [hi[i] - lo[i] for i in range(3)]
    long_ax = along if along is not None else max(range(3), key=lambda i: size[i])
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    corners = {}
    for ix in (0, 1):
        for iy in (0, 1):
            for iz in (0, 1):
                corners[(ix, iy, iz)] = bm.verts.new(P(x[ix], y[iy], z[iz]))
    # (each face: the axis it faces along, which side, and its four corners in turn)
    for ax in range(3):
        for side in (0, 1):
            others = [a for a in range(3) if a != ax]
            quad = []
            for (p, q) in ((0, 0), (1, 0), (1, 1), (0, 1)):
                key = [0, 0, 0]
                key[ax] = side
                key[others[0]] = p
                key[others[1]] = q
                quad.append(tuple(key))
            if side == 0:
                quad.reverse()
            f = bm.faces.new([corners[k] for k in quad])
            # (u across the grain, v along it: the face's other axis that's the box's long one goes to v)
            a_u, a_v = (others[1], others[0]) if others[0] == long_ax else (others[0], others[1])
            for lp, k in zip(f.loops, quad):
                co = (x[k[0]], y[k[1]], z[k[2]])
                if fit:
                    # (the picture laid once over the whole face, as a board's own figure is)
                    lp[uvl].uv = ((co[a_u] - lo[a_u]) / (size[a_u] or 1), (co[a_v] - lo[a_v]) / (size[a_v] or 1))
                elif sheet == "plain":
                    lp[uvl].uv = ((co[a_u] - lo[a_u]) / TILE + 0.02 + 0.16 * (zlib.crc32(name.encode()) % 97) / 97, co[a_v] / TILE)
                elif sheet:
                    (s0, s1), wide = STRIPS[sheet], max(size[i] for i in range(3) if i != long_ax)
                    lp[uvl].uv = (s0 + (s1 - s0) * min(1, (co[a_u] - lo[a_u]) / wide), co[a_v] / TILE)
                else:
                    lp[uvl].uv = (co[a_u] / TILE + (zlib.crc32(name.encode()) % 97) / 97, co[a_v] / TILE)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    m = o.modifiers.new("b", "BEVEL"); m.width = min(0.0025, min(size) * 0.2); m.segments = 1
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier="b")
    o.select_set(False)
    parts.append(o)
    return o


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    return o


# =====================================================================
# The panel
# =====================================================================
T = 0.014                        # (half its thickness)
SW = 0.045                       # (each stile's width)


def panel(root_name, DW, DH, tag=""):
    """a panel `DW` wide and `DH` tall (its middle z = 0, its foot y = 0, the middle of its thickness x = 0), its parts under `root_name`"""
    pp = []
    z0, z1 = -DW / 2, DW / 2
    y_foot, y_waist0, y_waist1, y_head = 0.075 * K, 1.0 * K, 1.04 * K, DH - 0.05 * K
    # (the frame: the stiles the whole height, the rails between them)
    for sd in (-1, 1):
        beam(f"{tag}WcStile{sd}", (-T, T), (0, DH), (sd * (DW / 2 - SW) if sd > 0 else z0, z1 if sd > 0 else z0 + SW), M["cedar"], pp)
    beam(tag + "WcRailFoot", (-T, T), (0, y_foot), (z0 + SW, z1 - SW), M["cedar"], pp)
    beam(tag + "WcRailWaist", (-T, T), (y_waist0, y_waist1), (z0 + SW, z1 - SW), M["cedar"], pp)
    beam(tag + "WcRailHead", (-T, T), (y_head, DH), (z0 + SW, z1 - SW), M["cedar"], pp)
    # (the board below: set back a little in the frame, its flame figure running up it)
    # (its figure up the board as it was made (item 1131: built K as high, the board's now wider than tall, and the longest side's grain ran across))
    beam(tag + "WcBoard", (-0.006, 0.006), (y_foot, y_waist0), (z0 + SW - 0.004, z1 - SW + 0.004), M["board"], pp, fit=True, along=1)
    # (the paper above, in the middle of the frame's thickness; the kumiko over it, close-set rows across and three uprights)
    bpy.ops.mesh.primitive_plane_add(size=1)
    paper = bpy.context.view_layer.objects.active
    paper.name = tag + "WcPaper"
    paper.scale = (DW - 2 * SW + 0.004, y_head - y_waist1 + 0.004, 1)
    paper.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    paper.location = P(0.0, (y_head + y_waist1) / 2, 0)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    paper.data.materials.append(M["paper"])
    pp.append(paper)
    kw, kd = 0.011, 0.016
    # (the uprights KR shallower on each face than the rows across, which pass in front of them. Flush, as they were, the two faces at each
    # crossing lay in one plane and fought for the depth, the rows' grain across and the uprights' grain up showing in turn (item 901,
    # batch 14); 2 mm as the pull's well below)
    KR = 0.002
    # (four uprights, as many as the rows across, five columns of panes: the owner's 「門應該是縱向也4條」 (item 1113; it had three). The light
    # through them on the floor before a toilet's shut door is drawn by src/shops/grill/dining/wc.tsx's WC_GRID_TEX: its WC_GRID_COLS is this NV)
    NV = 5
    for k in range(1, NV):
        z = z0 + SW + (DW - 2 * SW) * k / NV
        beam(f"{tag}WcKumikoV{k}", (-kd / 2 - 0.002 + KR, kd / 2 - 0.002 - KR), (y_waist1, y_head), (z - kw / 2, z + kw / 2), M["cedar"], pp)
    # (four rows across, evenly spaced: half what there were (the owner's))
    NR = 5
    for k in range(1, NR):
        y = y_waist1 + (y_head - y_waist1) * k / NR
        beam(f"{tag}WcKumikoH{k}", (-kd / 2 - 0.002, kd / 2 - 0.002), (y - kw / 2, y + kw / 2), (z0 + SW, z1 - SW), M["cedar"], pp)
    # (the lock's little brass plate near the free edge, its window the game's, and the pull under it: a black oval sunk in a brass rim)
    LZ = DW / 2 - 0.08
    lock = beam(tag + "WcLockPlate", (-0.0095, -0.006), (0.915 * K, 0.975 * K), (LZ - 0.048, LZ + 0.048), M["brass"], pp)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.03, depth=0.004, location=P(-0.0075, 0.8 * K, LZ))
    rim = bpy.context.view_layer.objects.active
    rim.rotation_euler = (0, math.pi / 2, 0)
    # (round, the owner's: it was an oval half again as tall as wide)
    rim.scale = (1, 1, 1)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    rim.name = tag + "WcPullRim"
    rim.data.materials.append(M["brass"])
    pp.append(rim)
    # (the black well 2 mm proud of the brass rim's face (they were 0.65 mm apart: from a distance they fought for the same depth, flickering at
    # the door's edge, the owner's))
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.024, depth=0.004, location=P(-0.0095, 0.8 * K, LZ))
    well = bpy.context.view_layer.objects.active
    well.rotation_euler = (0, math.pi / 2, 0)
    well.scale = (1, 1, 1)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    well.name = tag + "WcPullWell"
    well.data.materials.append(M["lacquer"])
    pp.append(well)
    for o in pp:
        for f in o.data.polygons:
            f.use_smooth = False
    panel_root = bpy.data.objects.new(root_name, None)
    bpy.context.collection.objects.link(panel_root)
    for o in pp:
        o.parent = panel_root
    return pp, panel_root


pp, panel_root = panel("WcDoorPanel", DW, DH)
sp, staff_root = panel("StaffDoorPanel", STAFF_W, DH, "S")

# =====================================================================
# The doorway's frame
# =====================================================================
fp = []
for sd in (-1, 1):
    zc = sd * (OW / 2 + 0.03)
    beam(f"WcPost{sd}", (-0.06, 0.0), (0.0, OH + HEAD_H - 0.012), (zc - 0.03, zc + 0.03), M["frame"], fp, sheet="plain")
frame_root = bpy.data.objects.new("WcDoorFrame", None)
bpy.context.collection.objects.link(frame_root)
for o in fp:
    o.parent = frame_root

# =====================================================================
# (item 2018) What each runs in: the sill, as long as its run, and the head over the doorway
# =====================================================================
def door_rail(root_name, half, go, post, mirror=False, head="long"):
    """a door's timbers: the panel `half` its width each side of the doorway's middle, sliding `go` toward +z (`mirror`: toward -z); `post` one at
    its shut end for it to meet (戸当り), else they end midway to the next doorway, that one's a hair on from them; `head` as
    long as the sill ("long"), so too and off the wall past the doorway ("off"), or over the doorway alone ("short")"""
    m = -1 if mirror else 1
    z0, z1 = -half - CLEAR - 0.01 if post else -(OW / 2 + 0.0597), go + half + CLEAR
    rp = []
    horn, far = OW / 2 + 0.06 + HORN, z1 + 0.01

    def over(back):
        return section(-TIMBER_X, back, GROOVES, OH, OH + GROOVE, OH + HEAD_H, deep=True, whole=True, skin="lip")
    # (each its lengths: outline, from, to, its two ends closed)
    for nm, runs in (("Sill", [(section(-TIMBER_X, 0.0015, GROOVES, SILL_Y, SILL_IN, 0.0, bevel=0.004, skin="lip"), z0, far, (not post, False))]),
                     ("Head", {"long": [(over(0.002), z0, far, (not post, False))], "short": [(over(0.002), z0, horn, (not post, True))],
                               "off": [(over(0.002), z0, horn, (not post, True)), (over(CORD_X), horn, far, (False, False))]}[head])):
        bm = bmesh.new()
        uvl = bm.loops.layers.uv.new()
        for line, a, b, caps in runs:
            timber(bm, uvl, line, a, b, lambda x, y, l: P(x, y, m * l), tile=TILE, caps=caps)
        me = bpy.data.meshes.new(root_name + nm)
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new(root_name + nm, me)
        bpy.context.collection.objects.link(o)
        o.data.materials.append(M["frame"])
        rp.append(o)
    # (the piece across the sill's far end, its grooves run into it and the panel stopped by it; and the long head's, down as far past its face)
    ends = [("End", z1, z1 + END_W, 0.0, SILL_Y + 0.006, 0)]
    if head != "short":
        ends.append(("HeadEnd", z1, z1 + END_W, OH - 0.006, OH + HEAD_H - 0.0015, 0))
    if post:
        ends.append(("Post", -(OW / 2 + 0.072), -half - CLEAR, 0.0, OH + HEAD_H + 0.002, 1))
    for nm, a, b, foot, top, up in ends:
        beam(root_name + nm, (-POST_X, 0.001), (foot, top), (min(m * a, m * b), max(m * a, m * b)), M["frame"], rp, sheet="lip", along=up)
    r = bpy.data.objects.new(root_name, None)
    bpy.context.collection.objects.link(r)
    for o in rp:
        for f in o.data.polygons:
            f.use_smooth = False
        o.parent = r
    return rp, r


rails = [door_rail("StaffDoorRail", STAFF_W / 2, STAFF_GO, True, head="off"), door_rail("WcDoorRail", DW / 2, WC_GO, False),
         door_rail("WcDoorRailM", DW / 2, WC_GO, False, mirror=True, head="short")]

if PREVIEW:
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(-2.6, 1.1, 0.9)
    cam.rotation_euler = (P(0, 0.95, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 45
    bpy.context.scene.camera = cam
    for nm, loc, e in (("Key", P(-3, 3, 1.5), 4.5), ("Fill", P(-2, 1, -2), 1.5)):
        lt = bpy.data.objects.new(nm, bpy.data.lights.new(nm, "SUN"))
        lt.data.energy = e
        bpy.context.collection.objects.link(lt)
        lt.location = loc
        lt.rotation_euler = (P(0, 1, 0) - loc).to_track_quat("-Z", "Y").to_euler()
    w = bpy.data.worlds.new("W")
    w.color = (0.35, 0.35, 0.37)
    bpy.context.scene.world = w
root = bpy.data.objects.new("WcDoor", None)
bpy.context.collection.objects.link(root)
panel_root.parent = root
frame_root.parent = root
staff_root.parent = root
for _, r in rails:
    r.parent = root
rp = [o for objs, _ in rails for o in objs]
export_dish(root, pp + fp + sp + rp + [panel_root, frame_root, staff_root, root] + [r for _, r in rails], os.path.join(PROJECT, "public", "models", "wcDoor.glb"),
            os.path.join(PROJECT, "blender", "wcdoor.blend"), PREVIEW)
print("WCDOOR_DONE", *(sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons) for objs in (pp, fp, sp, *(objs for objs, _ in rails))))
