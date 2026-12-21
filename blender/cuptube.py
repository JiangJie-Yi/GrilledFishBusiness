"""The water dispenser's paper cups (item 1792, the owner's 「飲水機細節再多一些，然後杯子要像台灣小吃那樣，從牆壁上取。」; Origin's plan: a
clear tube on the wall beside the dispenser, the paper cups in it mouth down, the bottom one pulled out and the stack dropping a step; the
cup filled at the dispenser, drunk, and into a bin beside it). Makes public/models/cupTube.glb, in metres (the game draws them at the
dispenser's size, DISP_SCALE):

- "CupTube" (its back on the wall at z 0, the stack's foot (the bottom cup's rim) at y 0, its axis TUBE_Z out from the wall): "TubeShell"
  (the clear tube: the bottle's see-through blue plastic, blender/waterbottle.py's JugShellBlue, on a plain patch of its picture: the game
  draws it with the bottle's own two materials), "TubeCollar" (the grey ring at its foot, its lip inside holding the bottom cup's rim),
  "TubeCap" (its lid: lifted off to fill it, kept out of the batch by the game), "TubeBracket" (the plate on the wall, two clips round the
  tube), "TubeLabel" (its words, the game's picture)
- "PaperCup" (one cup, its foot's middle at its origin, mouth up: in a hand, at a place, the one pulled out, the stack's top one upturned)
- "CupStack" (the stack's body in the tube: open, 1 high from its foot, its picture's rims repeated as many times as there are cups)
- "CupSleeve" (a sleeve of twenty-five in its film as the stock keeper brings it: its middle at its origin (where it's held), the cups' rims
  toward -y, its feet toward +y, rims every step)
- "CupBin" (the used cups' bin, its foot's middle at its origin, its front toward +z): "BinBody" (blue, its bag's white fold over its rim,
  the bag inside), "BinLabel" (its word, the game's picture), "BinHeap" (the top of the cups in it: raised by the game as it fills)

Low-poly (docs/MODELING.md): every round thing 16 or 12 round, its ends ladders, never a fan; the cup 92 triangles, the stack 24.

Run:
    blender -b --factory-startup --python blender/cuptube.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

# (a 9 oz paper cup, about 0.25 l: its foot, its rim, its height; nested mouth down, one stands STEP over the next)
CUP_FOOT_R, CUP_RIM_R, CUP_H, STEP = 0.0262, 0.0390, 0.082, 0.007
# (the tube: a sleeve's twenty-five and five left in it; its wall's radius, its axis out from the wall; its foot (the collar's) over the bottom
# cup's rim. Thirty, not fifty-five: hung with the bottom cup's rim 0.74 up in the room (clear over the wainscot's rail, 0.656, by the cup's
# own height as it's pulled out, 0.062), its top's cap at 0.98, as high as the stock keeper's hands go up to feed it; a 55's top was 1.11)
MOST = 30
TUBE_R, TUBE_Z = 0.0445, 0.061
COLLAR_R, COLLAR_Y0, COLLAR_Y1, LIP_R, LIP_Y = 0.048, 0.010, 0.034, 0.0372, 0.014
TUBE_Y0 = COLLAR_Y1 - (COLLAR_Y1 - LIP_Y) * (COLLAR_R - TUBE_R) / (COLLAR_R - LIP_R)
# (the stack's body in the tube: a shade outside the cups' rims (0.0390, their roll 0.0388), from just over the collar's lip up)
STACK_R, STACK_Y0 = CUP_RIM_R + 0.0005, LIP_Y + 0.002
TUBE_Y1 = (MOST - 1) * STEP + CUP_H + 0.014
SLEEVE = 25
# (the bin: 20 cm square with rounded corners, 36 high; its bag folded over its rim's last 3 cm; its floor inside)
BIN_W, BIN_H, BIN_RC, BIN_FOLD, BIN_WALL, BIN_FLOOR = 0.20, 0.36, 0.03, 0.03, 0.012, 0.03


def P(x, y, z):
    """three's frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def link(name, bm, mats, smooth=None):
    """a bmesh made an object: its faces' shading as they were made, or all `smooth`"""
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for m in mats:
        o.data.materials.append(m)
    if smooth is not None:
        for p in o.data.polygons:
            p.use_smooth = smooth
    return o


def turned(name, prof, segs, mats, uv=None, cap0=False, cap1=False, mat_of=None, at=(0.0, 0.0, 0.0), arc=1.0, flat=(), closed=False, sharp=()):
    """a turned piece about three's y (`at` its foot's middle): `prof` (radius, height) in the order it's walked, its faces looking out
    from the axis on a stretch going up (and in, going down: the inside of a cup); `segs` round, all of it or `arc` of it (from the
    back round to the back, open at the front: a clip); its first and last rings shut with ladders (`cap0`, `cap1`; never a fan); u round
    it, v from `uv` (a function of the stretch's index and how far along it, 0..1) or up its length; `mat_of(k)` the material of stretch k;
    the stretches in `flat` shaded flat; `closed`: its last point joined back to its first (a ring's section), not repeated; the rings in
    `sharp` a crease (its normals split there: a collar's corners), the rest smooth round and along"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    full = arc >= 0.999
    n = segs if full else segs + 1
    a0 = 0.0 if full else math.pi / 2 + math.pi * (1 - arc)
    span = 2 * math.pi * arc
    rings = []
    for (r, y) in prof:
        rings.append([bm.verts.new(P(at[0] + r * math.cos(a0 + span * i / segs), at[1] + y, at[2] + r * math.sin(a0 + span * i / segs)))
                      for i in range(n)])
    run = [0.0]
    for k in range(1, len(prof)):
        run.append(run[-1] + math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]))
    tot = run[-1] or 1.0
    for k in range(len(rings) - (0 if closed else 1)):
        k1 = (k + 1) % len(rings)
        for i in range(segs):
            i2 = (i + 1) % n if full else i + 1
            q = (rings[k][i], rings[k][i2], rings[k1][i2], rings[k1][i])
            f = bm.faces.new(q)
            f.material_index = mat_of(k) if mat_of else 0
            f.smooth = k not in flat
            for lp, (u, t) in zip(f.loops, ((i / segs, 0.0), ((i + 1) / segs, 0.0), ((i + 1) / segs, 1.0), (i / segs, 1.0))):
                v = uv(k, t) if uv else (run[k] + (run[min(k + 1, len(run) - 1)] - run[k]) * t) / tot
                lp[uvl].uv = (u, v)
    for k, on in ((0, cap0), (len(rings) - 1, cap1)):
        if on and prof[k][0] > 1e-4:
            for f in ladder_fill(bm, rings[k]):
                f.material_index = mat_of(k if k == 0 else k - 1) if mat_of else 0
                f.smooth = False
                for lp in f.loops:
                    lp[uvl].uv = (0.5, uv(-1 if k == 0 else -2, 0.5)) if uv else (0.5, 0.5)
    for k in sharp:
        for i in range(segs if full else segs + 1):
            if full or i < segs:
                e = bm.edges.get((rings[k][i], rings[k][(i + 1) % n if full else i + 1]))
                if e:
                    e.smooth = False
    # (a shut one (a cup: its outside, its lip, its inside, its two ladders) turned to face out of itself; an open one by face_out after)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return link(name, bm, mats)


def face_out(o, axis_xy=(0.0, 0.0), inward=False):
    """an open surface's faces turned to look away from its axis (three's y through `axis_xy`, Blender's x, -z): recalc can't tell an open
    tube's inside from its outside"""
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    for f in bm.faces:
        c = f.calc_center_median()
        out = Vector((c.x - axis_xy[0], c.y - axis_xy[1], 0.0))
        if out.length < 1e-6:
            continue
        if (f.normal.dot(out) < 0) != inward:
            f.normal_flip()
    bm.to_mesh(me)
    bm.free()


bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1792)

# ---- the pictures
# (the paper cup's, 256 square; v up from its foot: the heap's crumpled cups (the bin's), the inside's plain paper, the lip, then its outside
# from its foot to its rim: white paper, a band of blue seigaiha (青海波) waves round it a little over halfway up, a blue line above and
# below it, the seam where the paper's glued a little darker)
S = 256
u, v = grid01(S)
grain = fbm(S, 24, 24, 4) * 0.035
paper = np.ones((S, S, 3), np.float32) * np.array([0.965, 0.962, 0.95], np.float32)
paper -= grain[..., None]
img = paper.copy()
BLUE = np.array([0.16, 0.38, 0.72], np.float32)
# (the outside: v 0.30 at its foot to 1.0 at its rim)
side = v >= 0.30
h = (v - 0.30) / 0.70
band = side & (h > 0.54) & (h < 0.80)
# (seigaiha: rows of half-circles, three rings each, offset every other row)
cw, ch = 1 / 10, 0.26 / 3
row = np.floor((h - 0.54) / ch)
sx = (u + (row % 2) * cw / 2) % cw - cw / 2
sy = ((h - 0.54) % ch)
rr = np.sqrt((sx / cw) ** 2 + (sy / (ch * 1.15)) ** 2)
waves = band & (((rr > 0.18) & (rr < 0.26)) | ((rr > 0.34) & (rr < 0.42)) | (rr < 0.10))
img[waves] = img[waves] * 0.25 + BLUE * 0.75
for y0, y1 in ((0.505, 0.525), (0.815, 0.835)):
    ln = side & (h > y0) & (h < y1)
    img[ln] = BLUE * 0.9 + 0.04
seam = side & (u < 0.018)
img[seam] *= 0.93
# (its foot's last 4 mm a little shadowed where its bottom's folded in)
img[side & (h < 0.05)] *= 0.9
# (the lip: v 0.25..0.30, a soft roll)
lip = (v >= 0.25) & (v < 0.30)
roll = np.sin((v - 0.25) / 0.05 * math.pi)
img[lip] = (paper[lip] * (0.8 + 0.2 * roll[lip][..., None]))
# (the inside: v 0.125..0.25, plain, a little greyer, darker down at its floor)
inside = (v >= 0.125) & (v < 0.25)
img[inside] = paper[inside] * (0.86 + 0.1 * ((v[inside] - 0.125) / 0.125))[..., None]
# (the heap: v 0..0.125, crumpled cups: creases (ridges of noise), a scrap of blue band here and there, shadow between them)
heap = v < 0.125
n1, n2 = fbm(S, 14, 14, 4), fbm(S, 5, 5, 3)
crease = np.abs(np.sin(n1 * 14.0))
hp = paper * (0.62 + 0.38 * crease[..., None]) * (0.85 + 0.2 * n2[..., None])
blue_bits = (n2 > 0.62) & (np.abs(np.sin(n1 * 30)) > 0.7)
hp[blue_bits] = hp[blue_bits] * 0.4 + BLUE * 0.55
img[heap] = hp[heap]
cup_pic = image("paper_cup", np.clip(img, 0, 1))
# (its relief: the waves pressed a hair, the lip's roll, the heap's creases)
height = np.zeros((S, S), np.float32)
height[waves] = 0.25
height[lip] = roll[lip] * 0.8
height[heap] = crease[heap] * 0.9 + n2[heap] * 0.4
cup_nrm = image("paper_cup_n", to_normal(height, 2.5), data=True)

# (the stack's rims, repeated: one step of a nested stack, 32 high: the next cup's lip (a grey roll) at its foot, a soft shadow over it,
# the paper above; tiled up the stack and the sleeve)
T = 32
ts = np.ones((T, T, 3), np.float32) * np.array([0.955, 0.952, 0.94], np.float32)
for y in range(T):
    k = y / T
    if k < 0.16:
        ts[y] *= 0.70 + 0.25 * math.sin(k / 0.16 * math.pi)
    elif k < 0.34:
        ts[y] *= 0.84 + 0.16 * (k - 0.16) / 0.18
stack_pic = image("cup_stack", ts)

M = {
    "paper": pbr("PaperCupPaper", (1, 1, 1), tex=cup_pic, nrm=cup_nrm, nrm_strength=0.6, rough=0.7),
    "stack": pbr("PaperCupStack", (1, 1, 1), tex=stack_pic, rough=0.7),
    "clear": pbr("TubeClear", (0.75, 0.86, 0.95), rough=0.2),
    "grey": pbr("TubeGrey", (0.62, 0.65, 0.68), rough=0.5),
    "label": pbr("CupTubePic", (1, 1, 1), rough=0.6),
    "bin": pbr("CupBinBlue", (0.12, 0.36, 0.66), rough=0.55),
    "bag": pbr("CupBinBag", (0.9, 0.9, 0.88), rough=0.7),
}
parts = []

# ---- one paper cup (its foot at its origin, mouth up): out and up its side, over its rolled lip, down its inside to its floor; its foot
# and its floor laddered shut. 12 round: 3 stretches x 24 + 2 ladders of 10 = 92 triangles
CUP_PROF = [(CUP_FOOT_R, 0.0), (CUP_RIM_R, CUP_H), (CUP_RIM_R - 0.0024, CUP_H + 0.0012), (0.0251, 0.007)]
# (the lip's two little stretches as one band of the picture's; v: the outside 0.30..1, the lip 0.25..0.30, the inside 0.125..0.25)
def cup_uv(k, t):
    if k == -1:
        return 0.2
    if k == -2:
        return 0.13
    return (0.30 + 0.70 * t, 0.25 + 0.05 * t, 0.25 - 0.125 * t)[k]


cup = turned("PaperCup", CUP_PROF, 12, [M["paper"]], uv=cup_uv, cap0=True, cap1=True, flat=())
parts.append(cup)

# ---- the stack's body: one stretch, 12 round, open, 1 high (the game stretches it to the stack); a shade under the cups' rims' radius
stack = turned("CupStack", [(STACK_R, 0.0), (STACK_R, 1.0)], 12, [M["stack"]], uv=lambda k, t: t)
face_out(stack)
parts.append(stack)

# ---- a sleeve of twenty-five, as the stock keeper brings it (mouth down along +y from its foot: the bottom cup's rim at 0; the top cup's foot
# at its end), its rims every step (v 0..50 up the long stretch), its ends laddered shut
SL = (SLEEVE - 1) * STEP + CUP_H
sleeve = turned("CupSleeve", [(CUP_RIM_R + 0.0012, -SL / 2), (CUP_RIM_R + 0.0012, SL / 2 - CUP_H + 0.004), (CUP_FOOT_R + 0.001, SL / 2)], 12,
                [M["stack"]], uv=lambda k, t: (t * (SLEEVE - 1), SLEEVE - 1 + t * 2.0)[k] if k >= 0 else 0.5, cap0=True, cap1=True)
parts.append(sleeve)

# ---- the tube on the wall
tube_root = bpy.data.objects.new("CupTube", None)
bpy.context.collection.objects.link(tube_root)
ax = (0.0, 0.0, TUBE_Z)
# (its wall: one surface, open both ends; the bottle's plain patch of its picture (u 0.04..0.16, v 0.84..0.94 of waterbottle's jug_colour))
shell = turned("TubeShell", [(TUBE_R, TUBE_Y0), (TUBE_R, TUBE_Y1)], 16, [M["clear"]], at=ax, uv=lambda k, t: 0.84 + 0.1 * t)
face_out(shell, (0.0, -TUBE_Z))
for lp in shell.data.uv_layers[0].data:
    lp.uv = (0.04 + 0.12 * lp.uv[0], lp.uv[1])
parts.append(shell)
# (the collar: its outside, its top's ring (the tube stood on it), its inside down to the lip the bottom cup's rim catches on, its foot's
# ring: shut, 4 stretches)
collar = turned("TubeCollar", [(COLLAR_R, COLLAR_Y0), (COLLAR_R, COLLAR_Y1), (LIP_R, LIP_Y)], 16, [M["grey"]], at=ax, closed=True,
                sharp=(0, 1, 2))
parts.append(collar)
# (the cap: its skirt round the tube's top, its domed top laddered shut; open under (inside the tube's top))
cap = turned("TubeCap", [(COLLAR_R, TUBE_Y1 - 0.012), (COLLAR_R, TUBE_Y1 + 0.010), (COLLAR_R - 0.008, TUBE_Y1 + 0.018)], 16, [M["grey"]],
             at=ax, cap1=True)
face_out(cap, (0.0, -TUBE_Z))
parts.append(cap)
# (the bracket: a plate on the wall behind the tube, two clips three quarters round it (open at the front, where it's snapped in), each on a
# stub off the plate)
clip_r = TUBE_R + 0.0013
pieces = []
pl = bmesh.new()
CLIP_Y = (0.07, TUBE_Y1 - 0.06)
for (x0, x1, y0, y1, z0, z1) in [(-0.02, 0.02, 0.045, TUBE_Y1 - 0.035, 0.0005, 0.0065)] + [
        (-0.009, 0.009, y - 0.007, y + 0.007, 0.0065, TUBE_Z - clip_r + 0.0006) for y in CLIP_Y]:
    c = [pl.verts.new(P(x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        pl.faces.new([c[i] for i in q])
bmesh.ops.recalc_face_normals(pl, faces=pl.faces[:])
plate = link("TubeBracketPlate", pl, [M["grey"]], smooth=False)
clips = [turned(f"TubeClip{k}", [(clip_r, y - 0.007), (clip_r, y + 0.007)], 12, [M["grey"]], at=ax, arc=0.75) for k, y in enumerate(CLIP_Y)]
for c_ in clips:
    face_out(c_, (0.0, -TUBE_Z))
# (the clips their own pieces: joined to the plate, each of one's faces was in the plane of the other's, and the two read as one bent flat
# face (scripts/bentflat-audit.mjs); the game batches them all the same)
plate.name = plate.data.name = "TubeBracket"
parts.append(plate)
parts.extend(clips)
# (its words: a strip on the tube's front, bent round it in two, 1 mm off it, the game's picture's lower half (the bin's the upper))
LB_Y0, LB_Y1, LB_A, LB_N = 0.13, 0.18, 0.60, 3
lb = bmesh.new()
uvl = lb.loops.layers.uv.new()
cols = []
for j in range(LB_N + 1):
    a = math.pi / 2 + LB_A - 2 * LB_A * j / LB_N
    cols.append([lb.verts.new(P((TUBE_R + 0.001) * math.cos(a), y, TUBE_Z + (TUBE_R + 0.001) * math.sin(a))) for y in (LB_Y0, LB_Y1)])
for j in range(LB_N):
    f = lb.faces.new((cols[j][0], cols[j + 1][0], cols[j + 1][1], cols[j][1]))
    for lp, (uu, vv) in zip(f.loops, ((j / LB_N, 0.0), ((j + 1) / LB_N, 0.0), ((j + 1) / LB_N, 1.0), (j / LB_N, 1.0))):
        lp[uvl].uv = (0.5 * uu, 0.25 * vv)
label = link("TubeLabel", lb, [M["label"]])
face_out(label, (0.0, -TUBE_Z))
parts.append(label)
for o in (shell, collar, cap, plate, label, *clips):
    o.parent = tube_root

# ---- the bin
bin_root = bpy.data.objects.new("CupBin", None)
bpy.context.collection.objects.link(bin_root)


def rsq(half, rc):
    """a rounded square's outline (x, z, its normal's angle), `half` across, each corner `rc` round in three points (where it leaves one
    side, its middle, where it meets the next): 12 points, from the right side's front end round by the front"""
    pts = []
    for qd, (cx, cz) in enumerate(((half - rc, half - rc), (-(half - rc), half - rc), (-(half - rc), -(half - rc)), (half - rc, -(half - rc)))):
        for i in range(3):
            a = math.pi / 2 * qd + math.pi / 4 * i
            pts.append((cx + rc * math.cos(a), cz + rc * math.sin(a), a))
    return pts


def square_ring(bm, half, rc, y, normals=None, sign=1.0):
    """a rounded square's ring of verts at height y; each vert's level normal (out, or in for `sign` -1) noted in `normals`"""
    ring = []
    for (x, z, a) in rsq(half, rc):
        v = bm.verts.new(P(x, y, z))
        ring.append(v)
        if normals is not None:
            normals[v] = P(sign * math.cos(a), 0.0, sign * math.sin(a))
    return ring


def square_fill(bm, ring):
    """a rounded square's ring shut with a ladder that starts at a corner's middle (its ears there, 135 degrees: never a sliver cap)"""
    return ladder_fill(bm, ring[1:] + ring[:1])


bb = bmesh.new()
uvl = bb.loops.layers.uv.new()
H2 = BIN_W / 2
IN_H, IN_RC = H2 - BIN_WALL, BIN_RC - BIN_WALL * 0.6
lvl = {}
rings = [square_ring(bb, H2, BIN_RC, 0.0, lvl), square_ring(bb, H2, BIN_RC, BIN_H - BIN_FOLD, lvl),
         square_ring(bb, H2 + 0.002, BIN_RC + 0.002, BIN_H - BIN_FOLD + 0.001, lvl), square_ring(bb, H2 + 0.002, BIN_RC + 0.002, BIN_H, lvl),
         square_ring(bb, IN_H, IN_RC, BIN_H - 0.004, lvl, -1.0), square_ring(bb, IN_H, IN_RC, BIN_FLOOR, lvl, -1.0)]
# (its stretches: the blue side, the bag's fold stepping out a hair, the fold, over the rim (flat), down the bag inside; which of them
# shade round (their verts' level normals: the sides flat, the corners round) and which flat)
mats_of, round_of = [0, 1, 1, 1, 1], [True, False, True, False, True]
# (which way each stretch's faces look: out of the bin, out and down under the fold, up off the rim, into the bag; the floor up)
looks = ["out", "under", "out", "up", "in"]
rounds, look = set(), {}
for k in range(len(rings) - 1):
    n = len(rings[k])
    for i in range(n):
        i2 = (i + 1) % n
        f = bb.faces.new((rings[k][i], rings[k][i2], rings[k + 1][i2], rings[k + 1][i]))
        f.material_index = mats_of[k]
        f.smooth = True
        look[f] = looks[k]
        if round_of[k]:
            rounds.add(f)
for f in square_fill(bb, rings[-1]):
    f.material_index = 1
    f.smooth = True
    look[f] = "up"
for f in bb.faces:
    for lp in f.loops:
        lp[uvl].uv = (0.5, 0.5)
for f in bb.faces:
    f.normal_update()
    c = f.calc_center_median()
    out = Vector((c.x, c.y, 0.0)).normalized()
    want = {"out": out, "in": -out, "up": Vector((0, 0, 1)), "under": out - Vector((0, 0, 2))}[look[f]]
    if f.normal.dot(want) < 0:
        f.normal_flip()
# (the round stretches' corners take their verts' level normals (the sides flat, the corners round), the rest their faces' own)
bb.verts.index_update()
bb.faces.index_update()
round_idx = {f.index for f in rounds}
lvl_idx = {v.index: n.copy() for v, n in lvl.items()}
body = link("BinBody", bb, [M["bin"], M["bag"]])
cn = []
for pg in body.data.polygons:
    for li in pg.loop_indices:
        vi = body.data.loops[li].vertex_index
        cn.append(tuple(lvl_idx[vi]) if pg.index in round_idx else tuple(pg.normal))
body.data.normals_split_custom_set(cn)
parts.append(body)
# (its word on its front, 1 mm off the blue between its corners: the game's picture's upper half)
lw, l0, l1 = 0.064, 0.18, 0.244
label2 = bpy.data.meshes.new("BinLabel")
label2.from_pydata([P(-lw, l0, H2 + 0.001), P(lw, l0, H2 + 0.001), P(lw, l1, H2 + 0.001), P(-lw, l1, H2 + 0.001)], [], [(0, 1, 2, 3)])
label2.update()
lo = bpy.data.objects.new("BinLabel", label2)
bpy.context.collection.objects.link(lo)
uvl2 = label2.uv_layers.new()
for li, uv_ in zip(label2.polygons[0].loop_indices, ((0, 0.25), (1, 0.25), (1, 0.5), (0, 0.5))):
    uvl2.data[li].uv = uv_
lo.data.materials.append(M["label"])
parts.append(lo)
# (the heap's top: a lumpy rounded square just inside the bag, its middle up a little, laddered shut; its foot at its origin (the game
# raises it as the cups fill the bin); the paper's crumpled cups (v 0..0.125))
hb = bmesh.new()
uvl3 = hb.loops.layers.uv.new()
inner = IN_H - 0.003
# (at rest a hair over the bag's floor (never in its plane); the game raises it from there as the cups pile up)
HEAP_Y = BIN_FLOOR + 0.002
hr = [square_ring(hb, inner, IN_RC, HEAP_Y), square_ring(hb, inner * 0.62, IN_RC * 0.6, HEAP_Y + 0.022), square_ring(hb, inner * 0.3, 0.006, HEAP_Y + 0.03)]
for k in range(2):
    n = len(hr[k])
    for i in range(n):
        f = hb.faces.new((hr[k][i], hr[k][(i + 1) % n], hr[k + 1][(i + 1) % n], hr[k + 1][i]))
        f.smooth = True
# (its top's flat plateau shaded flat: smooth with the slopes round it, it was shaded as a dome (scripts/bentflat-audit.mjs))
for f in square_fill(hb, hr[2]):
    f.smooth = False
for f in hb.faces:
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl3].uv = (0.5 + co.x / (2 * inner), 0.0625 + 0.06 * co.y / inner)
print("BIN heap_y", HEAP_Y, "floor", BIN_FLOOR, "rim", BIN_H, "inner_half", round(IN_H, 4))
for f in hb.faces:
    f.normal_update()
    if f.normal.z < 0:
        f.normal_flip()
heap = link("BinHeap", hb, [M["paper"]])
parts.append(heap)
for o in (body, lo, heap):
    o.parent = bin_root

root = bpy.data.objects.new("CupTubeModel", None)
bpy.context.collection.objects.link(root)
for o in (tube_root, bin_root, cup, stack, sleeve):
    o.parent = root
SPREAD = {bin_root: P(-0.5, 0.0, 0.2), cup: P(0.25, 0.0, 0.25), stack: P(0.4, 0.0, 0.25), sleeve: P(0.55, 0.0, 0.25)}
tri = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts if o.type == "MESH"}
print("CUPTUBE_TRIS", sum(tri.values()), tri)
print("TUBE", "y0", TUBE_Y0, "y1", round(TUBE_Y1, 4), "z", TUBE_Z, "sleeve_len", round(SL, 4))
if PREVIEW:
    target = P(0.0, 0.3, 0.1)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.6, 0.9, 1.4)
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
    for o, at_ in SPREAD.items():
        o.location = at_
    sc = bpy.context.scene
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = engine
            break
        except TypeError:
            continue
    sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath = 1280, 900, PREVIEW
    bpy.ops.render.render(write_still=True)
    # (back where the game wants them: each at its own origin)
    for o in SPREAD:
        o.location = (0.0, 0.0, 0.0)
export_dish(root, parts + [root, tube_root, bin_root], os.path.join(PROJECT, "public", "models", "cupTube.glb"),
            os.path.join(PROJECT, "blender", "cuptube.blend"), None)
print("CUPTUBE_DONE")
