"""The menu board out in front of the door (item 1498, the owner's, 2026-12-11: 「門口外可以放一個菜單」), menuBoard.glb, node "MenuBoard", in
the street's units (the people 1.5 to 1.7, the stone lantern beside the steps 1.02): a roofed A-frame chalkboard (屋根付き立て看板) as small
izakaya put out on the street, the menu chalked on it. Two framed boards leaning together, their feet spread, a little gabled roof of
charred cedar over where they meet (it keeps the rain off the chalk), an iron stay each side between them low down so they can't spread.

  MenuWood    all its wood and iron, one picture for all of it (one draw): its left half hinoki, plain and honey-coloured, its grain along
              each piece (the stiles' and the rails'); its right half charred cedar (焼杉, the roof's two boards and its ridge), black-brown,
              its grain paler and raised in it; a corner of that dark iron (the stays). Each piece's faces fitted into its own part of the
              picture, a window of it of its own (no two pieces' grain alike), the grain along its length; nothing repeats past its part.
  MenuSlate   the boards' slates, set 8 mm back in their frames: the game draws on them (both outer faces run 0..1 across their slate, u
              left to right and v up as it's read from in front of it; their edges and backs at a corner of it, plain slate)

Built with its foot at y 0 (Blender's z), its middle over the origin, one board toward +z (the game's front, Blender's -y) and one toward
-z; its width across x. Its feet cut level with the ground (leaned, a square-cut foot stood on one edge) and 3 mm into it. Low-poly: boxes,
their edges rounded one step where they're handled (the stiles, the roof's boards), no fans into a point.

Run:
    blender -b --factory-startup --python blender/menuboard.py -- <project path> [preview.png]
"""
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
seed(1498)
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# ---- its size (the street's metres)
#: each board's frame across; its stiles' and rails' face width and depth
W, B, T = 0.48, 0.042, 0.028
#: the boards' tops (where their back edges meet, under the roof); their feet this far out either side; the legs under the lower rail
H, S, LEG = 0.9, 0.2, 0.15
#: the slate: set back in its frame, its thickness
SLATE_BACK, SLATE_T = 0.008, 0.008
#: the roof: its ridge over the boards' tops (its boards' undersides 1.7 mm down into the boards' outer top corners: sat on them, no slit of
#: light between), its boards' pitch, how far down the slope each runs, thickness, overhang past the frames
RIDGE, PITCH, ROOF_RUN, ROOF_T, ROOF_OVER = 0.044, math.radians(31), 0.15, 0.02, 0.04
#: the stiles' feet: built this far down their length, then cut level at FOOT_DOWN under the ground
FOOT_IN, FOOT_DOWN = 0.012, 0.003
#: the stays: how high (between the stiles) and how thick
STAY_Y, STAY_R = 0.3, 0.006

TILT = math.atan2(S, H)
L = math.hypot(S, H)

# ---- its one picture (512 x 256): hinoki on the left half, charred cedar on the right, the iron's corner (its last 64 x 32) in that
PIC_W, PIC_H = 512, 256
#: the parts of it (u0, v0, u1, v1), each kept 4 pixels in from its neighbours' (the picture's smaller copies not bleeding one into another)
PAD_U, PAD_V = 4 / PIC_W, 4 / PIC_H
WOOD_AT = (0.0 + PAD_U, 0.0 + PAD_V, 0.5 - PAD_U, 1.0 - PAD_V)
CHAR_AT = (0.5 + PAD_U, 0.125 + PAD_V, 1.0 - PAD_U, 1.0 - PAD_V)
IRON_UV = (0.9375, 0.0625)


def wood_picture(n=256):
    """hinoki: a warm honey, its grain fine lines along v (the pieces lay it along their length), a few darker late-wood lines, a soft
    blush; edges and the end grain left to the ink"""
    u, v = grid01(n)
    warp = fbm(n, 3, 2, 4) * 0.35
    lines = np.abs(np.sin((u * 9.0 + warp) * math.pi * 2))
    late = smooth(0.92, 0.99, np.abs(np.sin((u * 2.0 + warp * 1.6) * math.pi * 2)))
    blush = fbm(n, 2, 6, 4)
    base = np.array((0.80, 0.62, 0.40), np.float32)
    rgb = base[None, None, :] * (0.94 + 0.08 * blush[..., None])
    rgb = mix(rgb, (0.62, 0.44, 0.26), smooth(0.55, 0.98, lines) * 0.35)
    rgb = mix(rgb, (0.52, 0.35, 0.20), late * 0.55)
    return rgb.astype(np.float32)


def char_picture(n=256):
    """焼杉: charred cedar, black-brown, the soft wood burnt out between the grain so the grain stands paler and raised in it"""
    u, v = grid01(n)
    warp = fbm(n, 2, 3, 4) * 0.5
    grain = np.abs(np.sin((u * 6.0 + warp) * math.pi * 2))
    ridge = smooth(0.80, 0.97, grain)
    soot = fbm(n, 4, 8, 5)
    rgb = mix((0.07, 0.055, 0.045), (0.16, 0.12, 0.09), soot * 0.6)
    rgb = mix(rgb, (0.30, 0.22, 0.15), ridge * 0.7)
    return rgb.astype(np.float32)


atlas = np.zeros((PIC_H, PIC_W, 3), np.float32)
atlas[:, :256] = wood_picture(256)
atlas[:, 256:] = char_picture(256)
# (the iron's corner: dark iron, a little cold, a faint mottle; rows from the picture's foot, v 0 up)
atlas[:32, 448:] = np.array((0.15, 0.15, 0.16), np.float32)[None, None, :] * (0.92 + 0.12 * fbm(64, 4, 4, 3)[:32, :, None])
WOOD = pbr("MenuWood", (1, 1, 1), tex=image("menu_board", atlas), rough=0.75)
SLATE = pbr("MenuSlate", (0.12, 0.16, 0.14), rough=0.9)


# ---- parts
def box(name, x0, x1, y0, y1, z0, z1, mat):
    """a plain box"""
    import bmesh
    bm_ = bmesh.new()
    bmesh.ops.create_cube(bm_, size=1.0)
    bmesh.ops.transform(bm_, matrix=Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) @ Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1)),
                        verts=bm_.verts)
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    me.uv_layers.new(name="UVMap")
    return o


def fit_uv(o, part, along):
    """its faces' picture fitted into `part` (u0, v0, u1, v1) of the one picture, a window of it of its own (55% of it across, 65% of it
    along, placed at random): v along `along` ("x", "y" or "z", its long way, the grain), u across each face; an end (square to the grain)
    its two other ways. Over its own box, as built (before it's leaned or turned)."""
    me = o.data
    pts = [v.co for v in me.vertices]
    lo = [min(c[i] for c in pts) for i in range(3)]
    hi = [max(c[i] for c in pts) for i in range(3)]
    ax = "xyz".index(along)
    u0, v0, u1, v1 = part
    wu, wv = (u1 - u0) * 0.55, (v1 - v0) * 0.65
    su, sv = u0 + random.random() * (u1 - u0 - wu), v0 + random.random() * (v1 - v0 - wv)
    uvl = me.uv_layers[0]
    others = [i for i in range(3) if i != ax]
    for pg in me.polygons:
        n = pg.normal
        if abs(n[ax]) > 0.7:
            ua, va = others
        else:
            ua, va = min(others, key=lambda i: abs(n[i])), ax
        for li in pg.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            s = (c[ua] - lo[ua]) / max(hi[ua] - lo[ua], 1e-6)
            t = (c[va] - lo[va]) / max(hi[va] - lo[va], 1e-6)
            uvl.data[li].uv = (su + s * wu, sv + t * wv)


def iron_uv(o):
    """all of it on the picture's iron corner"""
    for d in o.data.uv_layers[0].data:
        d.uv = IRON_UV


def board(name):
    """one board as it stands at the front, built upright in its own frame (x across, z up its length from its foot at 0, its face toward -y,
    its back at y 0), then leaned: its foot out at -S, its top at the middle"""
    parts = []
    for k in (-1, 1):
        x0, x1 = (-W / 2, -W / 2 + B) if k < 0 else (W / 2 - B, W / 2)
        st = chunky_box(f"{name}Stile{k}", x0, x1, -T, 0.0, -FOOT_IN, L, 0.006, 1, WOOD, WOOD, bottom=False)
        fit_uv(st, WOOD_AT, "z")
        parts.append(st)
    # (the rails 3 mm back from the stiles' faces both sides, their ends 4 mm into the stiles (past the stiles' rounded corners, 3 mm deep where
    # the rails' faces are); the top one 3 mm under the stiles' tops: none of their faces in one plane with the stiles')
    for zc in (LEG + B / 2, L - B / 2 - 0.003):
        rail = box(f"{name}Rail{zc:.2f}", -W / 2 + B - 0.004, W / 2 - B + 0.004, -T + 0.003, -0.003, zc - B / 2, zc + B / 2, WOOD)
        fit_uv(rail, WOOD_AT, "x")
        parts.append(rail)
    # (the slate in its frame: 8 mm back from the frame's face, 2 mm into the stiles and the rails all round)
    sx0, sx1 = -W / 2 + B - 0.002, W / 2 - B + 0.002
    sz0, sz1 = LEG + B - 0.002, L - B - 0.003 + 0.002
    slate = box(f"{name}Slate", sx0, sx1, -T + SLATE_BACK, -T + SLATE_BACK + SLATE_T, sz0, sz1, SLATE)
    # (its outer face's picture 0..1 over the slate, read from in front of it; the rest of it a corner of plain slate)
    uvl = slate.data.uv_layers[0]
    for pg in slate.data.polygons:
        for li in pg.loop_indices:
            c = slate.data.vertices[slate.data.loops[li].vertex_index].co
            uvl.data[li].uv = (((c.x - sx0) / (sx1 - sx0), (c.z - sz0) / (sz1 - sz0)) if pg.normal.y < -0.7 else (0.002, 0.002))
    parts.append(slate)
    o = join(parts, name)
    # (leaned: the foot out at -S, the top in at the middle)
    o.matrix_world = Matrix.Translation((0.0, -S, 0.0)) @ Matrix.Rotation(-TILT, 4, "X")
    return o


def applied(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


front = board("MenuFront")
back = board("MenuBack")
back.matrix_world = Matrix.Rotation(math.pi, 4, "Z") @ back.matrix_world
for o in (front, back):
    applied(o)
    # (the feet cut level, FOOT_DOWN into the ground: leaned, the square-cut foot stood on its back edge, its front edge 6 mm up)
    for v in o.data.vertices:
        if v.co.z < 0.004:
            v.co.z = -FOOT_DOWN

# ---- the roof: two boards pitched from a ridge over where the boards meet, a ridge piece along the top
roof = []
top_z = H + RIDGE
for k in (-1, 1):
    plank = chunky_box(f"MenuRoof{k}", -W / 2 - ROOF_OVER, W / 2 + ROOF_OVER, 0.0, ROOF_RUN, -ROOF_T, 0.0, 0.005, 1, WOOD, WOOD, bottom=True)
    fit_uv(plank, CHAR_AT, "x")
    plank.matrix_world = Matrix.Translation((0.0, 0.0, top_z)) @ Matrix.Rotation(math.pi if k < 0 else 0.0, 4, "Z") @ Matrix.Rotation(-PITCH, 4, "X")
    roof.append(plank)
# (the ridge's foot down into the boards: at its edges, 1.8 cm out from the middle, the boards' tops are 1.1 cm under the ridge line)
ridge = box("MenuRidge", -W / 2 - ROOF_OVER - 0.004, W / 2 + ROOF_OVER + 0.004, -0.018, 0.018, top_z - 0.016, top_z + 0.02, WOOD)
fit_uv(ridge, CHAR_AT, "x")
roof.append(ridge)
for o in roof:
    applied(o)


# ---- the stays: between the boards' stiles inside, at STAY_Y, a thin iron bar each side, 4 mm into each board's back
def lean_y(z_up):
    """where a board's back face is (its y, toward the front's foot) at a height over the ground"""
    return -S + (z_up / math.cos(TILT)) * math.sin(TILT)


stays = []
for k in (-1, 1):
    xm = k * (W / 2 - B / 2)
    y0 = lean_y(STAY_Y)
    bar = box(f"MenuStay{k}", xm - STAY_R, xm + STAY_R, y0 - 0.004, -y0 + 0.004, STAY_Y - STAY_R, STAY_Y + STAY_R, WOOD)
    iron_uv(bar)
    stays.append(bar)

whole = join([front, back] + roof + stays, "MenuBoard")
tris = sum(len(p.vertices) - 2 for p in whole.data.polygons)
print("MENUBOARD_TRIS", tris)
bb = [whole.matrix_world @ Vector(c) for c in whole.bound_box]
print("MENUBOARD_BOX", [round(min(c[i] for c in bb), 3) for i in range(3)], [round(max(c[i] for c in bb), 3) for i in range(3)])
# (the slate's outer faces: where the game's picture goes, for the probe)
print("MENUBOARD_SLATE", round(W - 2 * B + 0.004, 3), round(L - B - 0.003 + 0.002 - (LEG + B - 0.002), 3))

root = bpy.data.objects.new("MenuBoardRoot", None)
bpy.context.collection.objects.link(root)
whole.parent = root
export_dish(root, [whole, root], os.path.join(PROJECT, "public", "models", "menuBoard.glb"), os.path.join(PROJECT, "blender", "menuBoard.blend"), PREVIEW)
