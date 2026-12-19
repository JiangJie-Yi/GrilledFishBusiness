"""The menu board out in front of the door (item 1498, the owner's, 2026-12-11: 「門口外可以放一個菜單」), menuBoard.glb, node "MenuBoard", in
the street's units (the people 1.5 to 1.7, the stone lantern beside the steps 1.02): a roofed A-frame chalkboard (屋根付き立て看板) as small
izakaya put out on the street, the menu chalked on it. Two framed boards leaning together, their feet spread, a little gabled roof of
copper over where they meet (it keeps the rain off the chalk), a folding iron stay each side between them low down so they can't spread
(item 1658, the owner's 「關節處需做出」: two flat straps riveted where they lap at the middle, the joint it folds at, each pinned to the
inner side of its board's stile).

  MenuWood    all its wood, copper and iron, one picture for all of it (one draw): its left half hinoki, plain and honey-coloured, its
              grain along each piece (the stiles', the rails', the ridge beam's, the roof boards' undersides); its right half the roof's
              copper gone green (緑青): the field between the battens (their shadows painted in it), the battens' and the ridge cap's, the
              edges' browner; a corner of that dark iron (the stays' straps, rivets and pins). Each wooden piece's faces fitted into its own part of the
              picture, a window of it of its own (no two pieces' grain alike), the grain along its length; nothing repeats past its part.
  MenuSlate   the boards' slates, set 8 mm back in their frames: the game draws on them (item 1657, the owner's 「背面不該顯示」: the
              front's outer face over the picture's left half, the menu, the back's over its right half, a slate wiped clean; u left to
              right and v up as it's read from in front of it). Plywood painted as a chalkboard on its face only: their backs and edges
              (the inside of the A) bare hinoki, MenuWood (「內側用木板」)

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
#: (item 1583) the roof's battens (瓦棒) down each slope: how many, how far apart, how wide, how high over the copper (their feet sunk into
#: it), how far past the eaves; its ridge cap (棟包み): how far down each slope, how far past the gable ends, its foot down in the boards
RIB_N, RIB_GAP, RIB_W, RIB_H, RIB_SINK, RIB_PAST = 7, 0.08, 0.010, 0.0075, 0.0015, 0.002
CAP_RUN, CAP_OVER, CAP_SINK = 0.032, 0.005, 0.002
#: the ridge beam under it (棟木): its width, how far in from the roof's gable ends
BEAM_W, BEAM_IN = 0.022, 0.008
#: the stiles' feet: built this far down their length, then cut level at FOOT_DOWN under the ground
FOOT_IN, FOOT_DOWN = 0.012, 0.003
#: the stays: how high (between the stiles)
STAY_Y = 0.3
#: (item 1658) their straps: thickness, height, the gap between the two where they lap; how far past the middle each runs, how far along
#: its stile's side its end lies (behind the slate: its back's 12 mm in from the board's back, the strap's top corner 9.6 mm, its pin's
#: boss 8); the rivet's radius and how far its heads stand out, the pins' radius and heads, the back strap's boss
STRAP_T, STRAP_H, STRAP_GAP = 0.003, 0.016, 0.0008
STRAP_LAP, STRAP_GRIP, STRAP_OFF = 0.016, 0.008, 0.0003
RIVET_R, RIVET_HEAD, PIN_R, PIN_HEAD, BOSS_R = 0.0035, 0.0016, 0.0028, 0.0014, 0.004
#: (item 1657) where the slates' picture parts: the front's page (the menu) left of it, the back's (plain slate) right of it
SLATE_PAGE = 0.5

TILT = math.atan2(S, H)
L = math.hypot(S, H)

# ---- its one picture (512 x 256): hinoki on the left half; the roof's copper on the right (the field between the battens over 148 rows,
# the battens' and the cap's patina over the 76 above, the edges' browner copper in the 32 rows at its foot); the iron's corner (its last
# 64 x 32) in that
PIC_W, PIC_H = 512, 256
#: the parts of it (u0, v0, u1, v1), each kept 4 pixels in from its neighbours' (the picture's smaller copies not bleeding one into another)
PAD_U, PAD_V = 4 / PIC_W, 4 / PIC_H
WOOD_AT = (0.0 + PAD_U, 0.0 + PAD_V, 0.5 - PAD_U, 1.0 - PAD_V)
FIELD_ROWS, PATINA_ROWS = (32, 180), (180, 256)
FIELD_AT = (0.5 + PAD_U, FIELD_ROWS[0] / PIC_H + PAD_V, 1.0 - PAD_U, FIELD_ROWS[1] / PIC_H - PAD_V)
PATINA_AT = (0.5 + PAD_U, PATINA_ROWS[0] / PIC_H + PAD_V, 1.0 - PAD_U, 1.0 - PAD_V)
EDGE_AT = (0.5 + PAD_U, 0.0 + PAD_V, 0.875 - PAD_U, 0.125 - PAD_V)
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


#: the copper's colours: its patina (緑青) as it mostly is, deeper where it's thick, chalky where the rain runs, and the copper's own brown
#: where it shows through; the battens' shadow on it
PATINA, PATINA_DEEP, PATINA_PALE = (0.38, 0.60, 0.52), (0.22, 0.40, 0.35), (0.58, 0.76, 0.67)
COPPER, COPPER_SHADE = (0.45, 0.28, 0.17), (0.13, 0.20, 0.17)
ROOF_X = W / 2 + ROOF_OVER


def batten_x():
    """the battens' middles across the roof (x), evenly apart about its middle"""
    return [(i - (RIB_N - 1) / 2) * RIB_GAP for i in range(RIB_N)]


def field_picture(h, w):
    """(item 1583) the copper between the battens, as roof_uv lays it: u across the roof (x, its gable end to the other), v up the slope (row
    0 the eaves, the last row the ridge). Patina mottled in two sizes, streaked down the slope where the rain runs (paler and deeper by
    turns), the copper's brown showing in a few worn spots; each batten's shadow either side of it, darker up under the ridge cap"""
    blot, fine = fbm(256, 6, 4, 5)[:h, :w], fbm(256, 24, 20, 3)[:h, :w]
    streak = fbm(256, 36, 2, 3)[:h, :w]
    f0, g0, f1, g1 = FIELD_AT
    col = (np.arange(w) + 0.5)[None, :].repeat(h, 0)
    row = (np.arange(h) + 0.5)[:, None].repeat(w, 1)
    x = ((256 + col) / PIC_W - f0) / (f1 - f0) * 2 * ROOF_X - ROOF_X
    down = (g1 - (FIELD_ROWS[0] + row) / PIC_H) / (g1 - g0)
    rgb = mix(PATINA, PATINA_DEEP, smooth(0.35, 0.80, blot) * 0.55)
    rgb = mix(rgb, PATINA_PALE, smooth(0.55, 0.90, streak) * 0.40)
    rgb = mix(rgb, PATINA_DEEP, smooth(0.55, 0.95, 1.0 - streak) * 0.25)
    rgb = mix(rgb, COPPER, smooth(0.78, 0.95, fine * 0.55 + blot * 0.45) * 0.55)
    shade = np.zeros((h, w), np.float32)
    for xb in batten_x():
        shade = np.maximum(shade, np.clip(1.0 - (np.abs(x - xb) - RIB_W / 2) / 0.006, 0, 1))
    # (darker up under the ridge cap's edge: it covers the top CAP_RUN of the slope)
    shade = np.maximum(shade * 0.55, smooth(CAP_RUN / ROOF_RUN + 0.10, CAP_RUN / ROOF_RUN - 0.01, down) * 0.45)
    return mix(rgb, COPPER_SHADE, shade).astype(np.float32)


def patina_picture(h, w):
    """the battens' and the ridge cap's copper: the patina a little paler (out in the weather on top), mottled, a few dark specks"""
    blot, fine = fbm(256, 8, 3, 5)[:h, :w], fbm(256, 32, 12, 3)[:h, :w]
    rgb = mix(mix(PATINA, PATINA_PALE, 0.25 * np.ones((h, w), np.float32)), PATINA_DEEP, smooth(0.40, 0.85, blot) * 0.45)
    return mix(rgb, COPPER_SHADE, smooth(0.80, 0.95, fine) * 0.35).astype(np.float32)


def edge_picture(h, w):
    """the copper folded over the eaves and the gable ends: browner (the patina thin where it's folded and wiped), green in blooms"""
    blot = fbm(256, 10, 4, 4)[:h, :w]
    rgb = mix(COPPER, PATINA_DEEP, smooth(0.30, 0.75, blot) * 0.75)
    return mix(rgb, COPPER_SHADE, 0.25 * np.ones((h, w), np.float32)).astype(np.float32)


atlas = np.zeros((PIC_H, PIC_W, 3), np.float32)
atlas[:, :256] = wood_picture(256)
atlas[FIELD_ROWS[0]:FIELD_ROWS[1], 256:] = field_picture(FIELD_ROWS[1] - FIELD_ROWS[0], 256)
atlas[PATINA_ROWS[0]:PATINA_ROWS[1], 256:] = patina_picture(PATINA_ROWS[1] - PATINA_ROWS[0], 256)
atlas[:32, 256:448] = edge_picture(32, 192)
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


def board(name, page):
    """one board (`page` 0 the front, 1 the back: which half of the slates' picture its face shows) as it stands at the front, built upright in its own frame (x across, z up its length from its foot at 0, its face toward -y,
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
    # (item 1657, the owner's 「背面不該顯示」「內側用木板」: plywood painted as a chalkboard on its face. Its outer face on its page of the
    # game's picture (the front's the menu, the back's a slate wiped clean), read from in front of it; its back (the inside of the A) and its
    # edges bare hinoki, a window of the wood's picture of their own, the grain up the board (its own random, the other pieces' windows kept
    # as they were))
    slate.data.materials.append(WOOD)
    u0, u1 = (0.0, SLATE_PAGE) if page == 0 else (SLATE_PAGE, 1.0)
    rw = random.Random(1657 + page)
    wu, wv = (WOOD_AT[2] - WOOD_AT[0]) * 0.8, (WOOD_AT[3] - WOOD_AT[1]) * 0.9
    su, sv = WOOD_AT[0] + rw.random() * (WOOD_AT[2] - WOOD_AT[0] - wu), WOOD_AT[1] + rw.random() * (WOOD_AT[3] - WOOD_AT[1] - wv)
    uvl = slate.data.uv_layers[0]
    for pg in slate.data.polygons:
        face = pg.normal.y < -0.7
        pg.material_index = 0 if face else 1
        for li in pg.loop_indices:
            c = slate.data.vertices[slate.data.loops[li].vertex_index].co
            s, q = (c.x - sx0) / (sx1 - sx0), (c.z - sz0) / (sz1 - sz0)
            uvl.data[li].uv = (u0 + s * (u1 - u0), q) if face else (su + s * wu, sv + q * wv)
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


front = board("MenuFront", 0)
back = board("MenuBack", 1)
back.matrix_world = Matrix.Rotation(math.pi, 4, "Z") @ back.matrix_world
for o in (front, back):
    applied(o)
    # (the feet cut level, FOOT_DOWN into the ground: leaned, the square-cut foot stood on its back edge, its front edge 6 mm up)
    for v in o.data.vertices:
        if v.co.z < 0.004:
            v.co.z = -FOOT_DOWN

# ---- the roof (item 1583, the owner's 「門口菜單的小屋頂在優化一下，看起來不自然」: it was two charred planks in a V with a square block
# standing on the ridge like a chimney): a little copper roof as the small eaves over shop doors have (銅板瓦棒葺き), light enough to
# carry in at night. Two boards pitched from the ridge, the copper over them with its battens (瓦棒) down the slope, folded over the eaves
# and the gable ends (no board along those: the copper's own edge shows); a folded copper cap along the ridge (棟包み) over the battens'
# tops; the boards' undersides bare hinoki; under the ridge a hinoki beam (棟木) the two boards hang from, its ends showing under the gables
roof = []
top_z = H + RIDGE


def slope(k):
    """a slope's own frame: x across, y down the slope from the ridge line, z out of the roof (the copper's face at z 0)"""
    return Matrix.Translation((0.0, 0.0, top_z)) @ Matrix.Rotation(math.pi if k < 0 else 0.0, 4, "Z") @ Matrix.Rotation(-PITCH, 4, "X")


def roof_uv(o):
    """a roof board's faces, in its slope's frame: its top the whole field picture (u across, v up the slope; the battens' shadows where
    the battens stand), its underside a window of hinoki (the grain along x), its edges and their rounds the edge copper"""
    me = o.data
    uvl = me.uv_layers[0]
    f0, g0, f1, g1 = FIELD_AT
    w0, h0, w1, h1 = WOOD_AT
    ww, wh = (w1 - w0) * 0.55, (h1 - h0) * 0.65
    su, sv = w0 + random.random() * (w1 - w0 - ww), h0 + random.random() * (h1 - h0 - wh)
    e0, d0, e1, d1 = EDGE_AT
    for pg in me.polygons:
        n = pg.normal
        for li in pg.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            s, t, q = (c.x + ROOF_X) / (2 * ROOF_X), c.y / ROOF_RUN, (c.z + ROOF_T) / ROOF_T
            if n.z > 0.9:
                uvl.data[li].uv = (f0 + s * (f1 - f0), g1 - t * (g1 - g0))
            elif n.z < -0.9:
                uvl.data[li].uv = (su + t * ww, sv + s * wh)
            else:
                uvl.data[li].uv = (e0 + (t if abs(n.x) > abs(n.y) else s) * (e1 - e0), d0 + q * (d1 - d0))


def mesh_of(name, verts, quads):
    """a mesh of its own from points and quads, each quad turned to face away from the middle of all the points (flat shaded)"""
    import bmesh
    bm_ = bmesh.new()
    vs = [bm_.verts.new(p) for p in verts]
    mid = sum((Vector(p) for p in verts), Vector()) / len(verts)
    for q in quads:
        f = bm_.faces.new([vs[i] for i in q])
        f.normal_update()
        if f.normal.dot(f.calc_center_median() - mid) < 0:
            f.normal_flip()
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(WOOD)
    me.uv_layers.new(name="UVMap")
    return o


def batten(name, x):
    """one batten in its slope's frame: from up inside the ridge cap down RIB_PAST past the eaves, its foot RIB_SINK down in the copper;
    its top, sides and the end at the eaves (its foot and its upper end are inside the board and the cap: not made)"""
    x0, x1, y0, y1, z0, z1 = x - RIB_W / 2, x + RIB_W / 2, CAP_RUN - 0.012, ROOF_RUN + RIB_PAST, -RIB_SINK, RIB_H - RIB_SINK
    pts = [(xx, yy, zz) for xx in (x0, x1) for yy in (y0, y1) for zz in (z0, z1)]
    o = mesh_of(name, pts, [(1, 3, 7, 5), (0, 2, 3, 1), (4, 5, 7, 6), (2, 6, 7, 3)])
    fit_uv(o, PATINA_AT, "y")
    return o


def ridge_cap():
    """the copper folded over the ridge: each side CAP_RUN down its slope, cut square to it there; its foot CAP_SINK down in the boards
    (the battens' upper ends up inside it), its top 5 mm over the battens' tops; CAP_OVER past the gable ends. Its two sides meet in a
    mitre over the ridge line (its ends one six-sided face each, two quads)"""
    zt, zb = RIB_H - RIB_SINK + 0.005, -CAP_SINK
    cp, sp = math.cos(PITCH), math.sin(PITCH)

    def at(k, y, z):
        return k * (y * cp + z * sp), top_z - y * sp + z * cp
    prof = [(0.0, top_z + zt / cp), at(1, CAP_RUN, zt), at(1, CAP_RUN, zb), (0.0, top_z + zb / cp), at(-1, CAP_RUN, zb), at(-1, CAP_RUN, zt)]
    cx = ROOF_X + CAP_OVER
    pts = [(-cx, y, z) for y, z in prof] + [(cx, y, z) for y, z in prof]
    quads = [(0, 1, 2, 3), (0, 3, 4, 5), (6, 7, 8, 9), (6, 9, 10, 11)] + [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)]
    o = mesh_of("MenuRidgeCap", pts, quads)
    fit_uv(o, PATINA_AT, "x")
    return o


for k in (-1, 1):
    plank = chunky_box(f"MenuRoof{k}", -ROOF_X, ROOF_X, 0.0, ROOF_RUN, -ROOF_T, 0.0, 0.003, 1, WOOD, WOOD, bottom=True)
    roof_uv(plank)
    plank.matrix_world = slope(k)
    roof.append(plank)
    for i, x in enumerate(batten_x()):
        rib = batten(f"MenuBatten{k}{i}", x)
        rib.matrix_world = slope(k)
        roof.append(rib)
# (the ridge beam: under the ridge between the boards' tops, its foot 1 mm into the stiles' tops, its top up inside the roof boards; its
# ends BEAM_IN in from the roof's gable ends, in the roof's shadow, out past the boards' stiles)
foot = max(v.co.z for o in (front, back) for v in o.data.vertices if abs(v.co.y) < BEAM_W / 2) - 0.001
beam = box("MenuRidgeBeam", -ROOF_X + BEAM_IN, ROOF_X - BEAM_IN, -BEAM_W / 2, BEAM_W / 2, foot, top_z - 0.012, WOOD)
fit_uv(beam, WOOD_AT, "x")
roof += [ridge_cap(), beam]
for o in roof:
    applied(o)
print("MENUBOARD_ROOF_TRIS", sum(len(p.vertices) - 2 for o in roof for p in o.data.polygons), "BEAM_FOOT", round(foot, 4))


# ---- the stays (item 1658, the owner's 「關節處需做出」: one plain bar ran from board to board): a folding stay each side at STAY_Y, as
# such boards have. Two flat iron straps, each lying along the inner side of its board's stile, its end pinned to it there; lapped at the
# middle, side by side, and riveted through there: the joint it folds at. The back board's strap stands off its stile by the front one's
# thickness, on a round boss under its pin. All on the picture's iron corner; the caps of the round parts laddered as they're exported
def lean_y(z_up):
    """where a board's back face is (its y, toward the front's foot) at a height over the ground"""
    return -S + (z_up / math.cos(TILT)) * math.sin(TILT)


def rod_x(name, x0, x1, y, z, r, segs):
    """a short round rod along x from x0 to x1, its ends flat, its middle at (y, z): a rivet, a pin, a boss"""
    import bmesh
    bm_ = bmesh.new()
    bmesh.ops.create_cone(bm_, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=r, depth=abs(x1 - x0))
    bmesh.ops.transform(bm_, matrix=Matrix.Translation(((x0 + x1) / 2, y, z)) @ Matrix.Rotation(math.pi / 2, 4, "Y"), verts=bm_.verts)
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(WOOD)
    me.uv_layers.new(name="UVMap")
    iron_uv(o)
    return o


stays = []
y0 = lean_y(STAY_Y)
for k in (-1, 1):
    # (the stiles' inner sides, the board's middle toward -k from them; the front strap 0.3 mm off its stile's side, the back one beside it)
    xi, d = k * (W / 2 - B), -k
    xs = lambda a: xi + d * a  # noqa: E731
    f0, f1 = xs(STRAP_OFF), xs(STRAP_OFF + STRAP_T)
    b0, b1 = xs(STRAP_OFF + STRAP_T + STRAP_GAP), xs(STRAP_OFF + 2 * STRAP_T + STRAP_GAP)
    # (each strap's end along its stile's side for STRAP_GRIP, its pin halfway along that; the back one's 0.6 mm lower at top and foot:
    # no faces of the two in one plane)
    pin_y = y0 - STRAP_GRIP / 2
    strap_f = box(f"MenuStayF{k}", min(f0, f1), max(f0, f1), y0 - STRAP_GRIP, STRAP_LAP, STAY_Y - STRAP_H / 2, STAY_Y + STRAP_H / 2, WOOD)
    strap_b = box(f"MenuStayB{k}", min(b0, b1), max(b0, b1), -STRAP_LAP, -y0 + STRAP_GRIP, STAY_Y - STRAP_H / 2 + 0.0006,
                  STAY_Y + STRAP_H / 2 - 0.0006, WOOD)
    for o in (strap_f, strap_b):
        iron_uv(o)
    # (the rivet through both at the middle, its heads standing out either side; the front strap's pin, 2 mm into its stile; the back
    # strap's boss (stile to strap) and its pin through it, their ends in the stile half a millimetre apart: no two in one plane)
    rivet = rod_x(f"MenuStayRivet{k}", xs(STRAP_OFF - RIVET_HEAD), xs(STRAP_OFF + 2 * STRAP_T + STRAP_GAP + RIVET_HEAD), 0.0, STAY_Y,
                  RIVET_R, 8)
    pin_f = rod_x(f"MenuStayPinF{k}", xs(-0.002), xs(STRAP_OFF + STRAP_T + PIN_HEAD), pin_y, STAY_Y, PIN_R, 6)
    boss = rod_x(f"MenuStayBoss{k}", xs(-0.0015), xs(STRAP_OFF + STRAP_T + STRAP_GAP + 0.0002), -pin_y, STAY_Y, BOSS_R, 8)
    pin_b = rod_x(f"MenuStayPinB{k}", xs(-0.0025), xs(STRAP_OFF + 2 * STRAP_T + STRAP_GAP + PIN_HEAD), -pin_y, STAY_Y, PIN_R, 6)
    stays += [strap_f, strap_b, rivet, pin_f, boss, pin_b]
print("MENUBOARD_STAY_TRIS", sum(len(p.vertices) - 2 for o in stays for p in o.data.polygons))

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
