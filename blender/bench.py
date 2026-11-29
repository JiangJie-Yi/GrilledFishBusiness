"""The waiting bench in the genkan (bench.glb; the owner's, 2026-11-09: somewhere for those who come in with every stool taken to sit and wait
their turn). Made over in bamboo (item 439, the owner's, 2026-11-21: 「候位長凳才是坐墊位置為竹蓆，也就是老闆後面那個小櫃原本的風格，骨架則是
竹子」: a hinoki bench as a joiner makes one before): its seat a mat of split bamboo woven 網代 (the serving counter's own weave of items 254
and 286), set in a frame of culms; four culm legs, culm stretchers low between them at the ends and along the back, a binding of rattan
round each leg's head where it meets the frame. Its size as before (the sitters sit where they did). Braced as a long bench must be (item
449, the owner's, 2026-11-21: 「你的等候椅底下太空了，會不會垮?」: four thin legs at its ends and the long middle bare under it): six
legs, a pair at its middle as at its ends, the front three set in from the seat's front edge (clear of the sitters' calves), three
bearers under the mat on them; under the frame a second rail along the front and the back from leg to leg, low down long stretchers (貫)
front and back and three across lower still (as a joiner offsets them), thicker culms; about 800 triangles.

The game's frame: y up from the floor, x along the bench, z across it; its middle at the origin; SEAT_H the seat's top, LENGTH long, DEPTH
deep (the people's units: the game draws it at the people's scale, the same every way).

Run:
    blender -b --factory-startup --python blender/bench.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import active, export_dish, fbm, grid01, image, mix, pbr, seed, smooth, vnoise  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)

# (its size as the owner set it (items 214, 379): 0.86 long, 0.24 deep against the wall at BACK, its seat's top 0.29)
LENGTH, DEPTH, SEAT_H = 0.86, 0.24, 0.29
BACK = -0.14
MID = BACK + DEPTH / 2
FR = 0.014                # the seat frame's culms' radius
LR = 0.018                # the legs'
SR = 0.011                # the stretchers' and the mat's bearers'
CULM_TILE = 0.3           # the culm's picture along a culm (two nodes to it)
MAT_TILE = 0.24           # the mat's weave: twenty strips across the picture


def P(x, y, z):
    return Vector((x, -z, y))


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


N = 512
seed(439)
u, v = grid01(N)
# ---- the culm's skin (the serving counter's, items 254 and 286: aged, yellow-brown, flaking here and there): round it (u), along it (v)
base = np.array((0.80, 0.64, 0.38), np.float32)
culm = base[None, None, :] * ((0.86 + 0.18 * fbm(N, 3, 10, 4)) * (0.95 + 0.05 * np.sin((u * 26 + (fbm(N, 4, 2, 3) - 0.5) * 1.2) * 2 * math.pi)))[..., None]
culm = mix(culm, (0.42, 0.3, 0.17), smooth(0.9, 0.96, vnoise(N, 180, 180)) * smooth(0.55, 0.8, fbm(N, 8, 8, 3)) * 0.8)
flake = fbm(N, 5, 14, 4)
culm = mix(culm, (0.88, 0.8, 0.62), smooth(0.76, 0.79, flake) * 0.85)
culm = mix(culm, (0.5, 0.37, 0.21), np.clip(smooth(0.73, 0.76, flake) - smooth(0.76, 0.79, flake), 0, 1) * 0.55)
for c0 in (0.25, 0.75):
    d = v - c0
    culm = mix(culm, (0.94, 0.86, 0.66), np.exp(-((d - 0.014) / 0.008) ** 2) * 0.55)
    culm = mix(culm, (0.55, 0.42, 0.25), np.exp(-((d + 0.02) / 0.016) ** 2) * 0.35)
    culm = mix(culm, (0.32, 0.22, 0.12), np.exp(-(d / 0.006) ** 2) * 0.9)
# ---- the mat (網代): split strips woven two over two under, each row a step on, so the weave runs in diagonals; each strip its own tone,
# rounded across (lit down its middle), fibres along it, the one on top over the crossing a shade lighter, a thin dark gap between strips
S_ = 20
fx, fy = u * S_, v * S_
ix, iy = np.floor(fx).astype(int), np.floor(fy).astype(int)
ax, ay = fx - ix, fy - iy
up = ((ix - iy) % 4) < 2                       # (the strip running up it on top here, else the one across)
rs = np.random.default_rng(439)
tone_c, tone_r = 0.84 + 0.22 * rs.random(S_ + 1), 0.84 + 0.22 * rs.random(S_ + 1)
t_ = np.where(up, tone_c[ix % S_], tone_r[iy % S_])
across = np.where(up, ax, ay)                 # (across the strip on top)
along = np.where(up, fy, fx)                  # (along it)
round_ = 0.72 + 0.28 * np.sin(np.pi * np.clip(across, 0, 1)) ** 0.7
gap = smooth(0.0, 0.08, across) * smooth(0.0, 0.08, 1 - across)
fib = 0.95 + 0.05 * np.sin((along * 6 + across * 0.5) * 2 * math.pi)
# (where the strip on top dives under the next crossing, a shade darker: the weave's relief)
dive = np.where(up, ay, ax)
shade = 0.86 + 0.14 * np.sin(np.pi * np.clip(dive, 0, 1))
mat_rgb = base[None, None, :] * (t_ * round_ * fib * shade * (0.35 + 0.65 * gap))[..., None]
mat_rgb = mix(mat_rgb, (0.88, 0.8, 0.62), smooth(0.8, 0.84, fbm(N, 6, 18, 4)) * 0.4 * gap)
# ---- (item 791, the owner's 「關節處都要有綁的痕跡，用貼圖表現即可」) the culms' skin an atlas, not the one tile repeated: each culm its own
# strip (SW columns round it, AH rows down STRIP_LEN of it), its skin the tile above shrunk round to SW columns (averaged: its fine stripes
# round it would only shimmer at 32), and wherever another culm meets it (a leg and a rail, a stretcher, an end, a bearer) a binding of
# rattan painted round it there, wound in a helix, each turn rounded and a dark seam between, darker at its two edges: drawn where each
# joint is on that culm, so no new faces and no other material (painted once all the culms are made: paint_atlas)
NSTRIP, SW, AH = 32, 32, 1024
STRIP_LEN = 0.9
culm_small = culm.reshape(N, SW, N // SW, 3).mean(axis=2)
strips = []
culm_img = image("bench_culm", np.zeros((AH, NSTRIP * SW, 3), np.float32))
BW, BH = 128, 512
REGIONS = ["A", "B", "coil"]
bind_img = image("bench_binding", np.zeros((BH, BW * len(REGIONS), 3), np.float32))
M = {
    "culm": pbr("BenchCulm", (1, 1, 1), tex=culm_img, rough=0.55),
    "mat": pbr("BenchMat", (1, 1, 1), tex=image("bench_mat", np.clip(mat_rgb, 0, 1).astype(np.float32)), rough=0.6),
    "rattan": pbr("BenchRattan", (1, 1, 1), tex=bind_img, rough=0.6),
}
parts = []


def culm_part(name, a, b, r, segs=8, turn=0.0, mat="culm", bands=()):
    """a round culm from a to b (the game's frame), capped; its picture round it and along it, turned round its length by `turn`; a culm's
    its own strip of the atlas (round it across the strip, along it down it from a), `bands` where it's bound (metres from a, (from, to))"""
    a, b = Vector(a), Vector(b)
    length = (b - a).length
    w = (b - a).normalized()
    t = Vector((0, 1, 0)) if abs(w.y) < 0.9 else Vector((1, 0, 0))
    e1 = w.cross(t).normalized()
    e2 = w.cross(e1).normalized()
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rings = [[bm.verts.new(P(*(end + (e1 * math.cos(2 * math.pi * k / segs + turn) + e2 * math.sin(2 * math.pi * k / segs + turn)) * r)))
              for k in range(segs)] for end in (a, b)]
    off = (turn * 0.37) % 1.0
    if mat == "culm":
        i = len(strips)
        assert i < NSTRIP and length < STRIP_LEN, (name, i, length)
        strips.append((i, length, tuple(bands), off))
        U = lambda f_: (i + f_) / NSTRIP  # noqa: E731
        v0, v1, uc = 0.0, length / STRIP_LEN, U(0.5)
    else:
        U = lambda f_: f_  # noqa: E731
        v0, v1, uc = off, off + length / CULM_TILE, 0.5
    for k in range(segs):
        k2 = (k + 1) % segs
        f = bm.faces.new((rings[0][k], rings[0][k2], rings[1][k2], rings[1][k]))
        u0, u1 = U(k / segs), U((k + 1) / segs)
        for loop, (uu, vv) in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
            loop[uvl].uv = (uu, vv)
    for ring, flip, vv in ((rings[0], True, v0), (rings[1], False, v1)):
        f = bm.faces.new(list(reversed(ring)) if flip else ring)
        for loop in f.loops:
            loop[uvl].uv = (uc, vv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    for p_ in o.data.polygons:
        p_.use_smooth = len(p_.vertices) == 4
    parts.append(o)
    return o


def slab(name, x0, x1, y0, y1, z0, z1, mat, tile):
    """a flat box, its top's picture at its true size"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for vv in bm.verts:
        vv.co = P((x0 + x1) / 2 + vv.co.x * (x1 - x0), (y0 + y1) / 2 + vv.co.z * (y1 - y0), (z0 + z1) / 2 - vv.co.y * (z1 - z0))
    uvl = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        for loop in f.loops:
            c = loop.vert.co
            loop[uvl].uv = (c.x / tile, c.y / tile)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    parts.append(o)
    return o


# ---- the seat: its frame of culms (along its front and back, across its ends between them), the woven mat set in it a little below
# their tops, on two bearers across under it
ZB, ZF = BACK + FR, BACK + DEPTH - FR
XE = LENGTH / 2 - FR
YF = SEAT_H - FR
# (where its parts are, and so where they meet (item 791: a binding painted round each culm at each): the legs (and the bearers over the front
# three) along it; the front three's line, the back three's (as near the wall as their bindings let them: none into it); the bearers'
# middle, under the mat; the second rail's height, the long stretchers', the cross stretchers' a little lower)
LX = LENGTH / 2 - 0.07
JX = (-LX, 0.0, LX)
ZFL = ZF - 0.03
ZBL = BACK + LR + 0.0026
YBR = SEAT_H - 0.017 - SR
YA = SEAT_H - 0.075
SY = 0.085


# (the rails: unbound (item 788, the owner's 「上面不用」, red rings round the six over its corners and its middle legs: item 791 had them bound
# where each end culm meets them and over each leg and bearer))
for k, zz in enumerate((ZB, ZF)):
    culm_part(f"BenchRail{k}", (-LENGTH / 2, YF, zz), (LENGTH / 2, YF, zz), FR, turn=0.4 + k)
END_L = (ZF - FR - 0.001) - (ZB + FR + 0.001)
for k, sx in enumerate((-1, 1)):
    culm_part(f"BenchEnd{k}", (sx * XE, YF, ZB + FR + 0.001), (sx * XE, YF, ZF - FR - 0.001), FR, turn=1.3 + k)
slab("BenchSeat", -XE + FR + 0.001, XE - FR - 0.001, SEAT_H - 0.017, SEAT_H - 0.007, ZB + FR + 0.001, ZF - FR - 0.001, "mat", MAT_TILE)
# ---- the legs: three pairs, at its ends a little in and at its middle; the back three under the back rail, up to it; the front three
# set in 3 cm from the seat's front edge (the sitters' calves hang there), up to the bearers
BEAR_L = (ZF - FR) - (ZB + FR)
for k, lx in enumerate(JX):
    culm_part(f"BenchBearer{k}", (lx, YBR, ZB + FR), (lx, YBR, ZF - FR), SR, segs=6, turn=2.2 + k)
legs_at = [(lx, ZBL, YF - FR * 0.5) for lx in JX] + [(lx, ZFL, YBR - SR * 0.5) for lx in JX]
for k, (lx, lz, top) in enumerate(legs_at):
    # (bound where the second rail crosses it, and once round both the low stretchers)
    culm_part(f"BenchLeg{k}", (lx, 0.0, lz), (lx, top, lz), LR, turn=0.7 * k + 0.3)
    # (its head's ring of rattan under the frame gone with the frame's bindings (item 788))
# (the legs' octagons (culm_part's 8 sides): their faces' middles R_IN from their axes)
OCT = 8
R_IN = LR * math.cos(math.pi / OCT)


# (item 1003, the owner's 「XX 有點怪，請考究一下綁法」: the stretchers had been laid against the legs' faces and a cross lashing put over each
# crossing, round the leg's front half only.) (Item 958, the owner's 「沒綁好」, circling the middle front leg's two crossings, then 「然後腳做要
# 照原本的釘進去，綁只是輔助」: from the front's left that lashing's right half was behind the leg and the joint stood there unbound, and a
# stretcher should go into the leg, as it did before (items 449, 789): the lashing a help to the joint, not what holds it.) The long ones run
# through the legs (貫), OVER past the end legs; the short ones across go into the back leg and the front one, their ends in the legs' middles;
# each joint wrapped round (item 964, below)
OVER = 0.02
# ---- a second rail under the frame, along the front and the back from end leg to end leg, through the middle one
for k, lz in enumerate((ZBL, ZFL)):
    culm_part(f"BenchApron{k}", (-LX - LR - OVER, YA, lz), (LX + LR + OVER, YA, lz), SR, segs=6, turn=5.0 + k)
# ---- the stretchers, low: along the front and the back through the legs, and across each end and the middle a little lower (offset, as a
# joiner makes them, so no two meet at one point)
for k, lz in enumerate((ZBL, ZFL)):
    culm_part(f"BenchStretchLong{k}", (-LX - LR - OVER, SY, lz), (LX + LR + OVER, SY, lz), SR, segs=6, turn=4.0 + k)
for k, lx in enumerate(JX):
    culm_part(f"BenchStretch{k}", (lx, SY - 0.025, ZBL), (lx, SY - 0.025, ZFL), SR, segs=6, turn=3.1 + k)
# ---- (item 964, the owner's 「候位長凳的綁法」 with his photograph of a rattan chair's joints, and item 1047, 「繩子的顏色可以深些，細節部份再綁的
# 仔細一些。然後做成貼圖。」) each joint below the seat wrapped as rattan furniture is, not the crossed strips of items 789 to 958: a band of
# rattan skin wound round and round the leg, close, a turn every TURN_W, the joint's height and a little more, the stretchers coming out
# through it; a coil of finer skin round each stretcher from the band out COIL_L; the feet bare (item 1066, below). The
# binding each a thin sleeve (BIND_GAP proud of the culm: the leg's band an octagon turned square to the room, its faces clear of
# the leg's corners however the leg is turned, so the one picture fits every leg; a stretcher's coil its own hexagon a little out), every
# turn painted in the binding's picture (paint_binding), a darker rattan than the culms. Its own material, BenchRattan (no ink shell:
# WaitingBench leaves it out); its caps' inner rings inside the culm, so nothing shows between
BIND_GAP, COIL_GAP = 0.0012, 0.0008
TURN_W, COIL_W = 0.003, 0.002
COIL_L = 0.035
BAND_SEGS, COIL_SEGS = 8, 10
BAND_R = (LR + BIND_GAP) / math.cos(math.pi / BAND_SEGS)
BAND_FACE = BAND_R * math.cos(math.pi / BAND_SEGS)
COIL_R = (SR + COIL_GAP) / math.cos(math.pi / COIL_SEGS)       # (rounder than the stretcher's hexagon: its faces clear its corners)
# (the bands: over the second rail's joint (A), and over the two low stretchers' (B: the long one through the leg at SY, the cross one
# into it at SY - 0.025), each a little past the stretchers either way; the leg under the joint bare down to the floor (item 1066, the
# owner's 「Waiting bench 這樣綁可以，但別綁到腳。」, the lowest turns boxed: it was wound right down to its foot, as the photograph's))
BAND_A = (YA - SR - 0.012, YA + SR + 0.012)
BAND_B = (SY - 0.025 - SR - 0.012, SY + SR + 0.012)
bind = bmesh.new()
bind_uv = bind.loops.layers.uv.new("UVMap")


def band_angle(k):
    """the band's k-th corner's angle round the leg (x = sin, z = cos, as the legs' faces were measured): pi/8 on from the room's axes, so
    a stretcher comes out of a face's middle (+z at u 15/16, +x at 3/16, -z at 7/16, -x at 11/16)"""
    return math.pi / 8 + k * 2 * math.pi / BAND_SEGS


def orient(f, out_):
    """the face turned to look along `out_` (the game's frame)"""
    f.normal_update()
    if f.normal.dot(P(*out_)) < 0:
        f.normal_flip()


def band(lx, lz, y0, y1, region, caps=(True, True)):
    """a band of turns round the leg at (lx, lz) from y0 up to y1; its picture the region's column, round it (u from the corner at pi/8) and
    up it (v 0 at y0); a cap at either end from inside the leg out to the band, its picture the band's end turn"""
    r0 = REGIONS.index(region)
    ring = lambda y, r: [bind.verts.new(P(lx + r * math.sin(band_angle(k)), y, lz + r * math.cos(band_angle(k)))) for k in range(BAND_SEGS)]  # noqa: E731
    lo, hi = ring(y0, BAND_R), ring(y1, BAND_R)
    U = lambda k: (r0 + k / BAND_SEGS) / len(REGIONS)  # noqa: E731
    for k in range(BAND_SEGS):
        k2 = (k + 1) % BAND_SEGS
        f = bind.faces.new((lo[k], lo[k2], hi[k2], hi[k]))
        for loop, uv in zip(f.loops, ((U(k), 0.0), (U(k + 1), 0.0), (U(k + 1), 1.0), (U(k), 1.0))):
            loop[bind_uv].uv = uv
        a = band_angle(k + 0.5)
        orient(f, Vector((math.sin(a), 0.0, math.cos(a))))
        f.smooth = True
    for (y, outer, up), on in zip(((y0, lo, False), (y1, hi, True)), caps):
        if not on:
            continue
        inner = ring(y, R_IN * 0.97)
        for k in range(BAND_SEGS):
            k2 = (k + 1) % BAND_SEGS
            f = bind.faces.new((inner[k], inner[k2], outer[k2], outer[k]))
            for loop in f.loops:
                loop[bind_uv].uv = (U(k + 0.5), 0.995 if up else 0.005)
            orient(f, Vector((0.0, 1.0 if up else -1.0, 0.0)))


def coil(a, w, axis, turn, far_cap=True):
    """a coil round a stretcher (its own length along `axis`, culm_part's a to b) from `a` out COIL_L along `w` (+axis or -axis), its
    ring of COIL_SEGS round it (culm_part's basis, turned `turn`), its faces COIL_GAP clear of the stretcher's corners; v 0 at the band;
    a cap at its outer end"""
    a, w, axis = Vector(a), Vector(w), Vector(axis)
    t = Vector((0, 1, 0)) if abs(axis.y) < 0.9 else Vector((1, 0, 0))
    e1 = axis.cross(t).normalized()
    e2 = axis.cross(e1).normalized()
    r0 = REGIONS.index("coil")
    dirs = [e1 * math.cos(2 * math.pi * k / COIL_SEGS + turn) + e2 * math.sin(2 * math.pi * k / COIL_SEGS + turn) for k in range(COIL_SEGS)]
    b = a + w * COIL_L
    near = [bind.verts.new(P(*(a + d * COIL_R))) for d in dirs]
    far = [bind.verts.new(P(*(b + d * COIL_R))) for d in dirs]
    U = lambda k: (r0 + k / COIL_SEGS) / len(REGIONS)  # noqa: E731
    for k in range(COIL_SEGS):
        k2 = (k + 1) % COIL_SEGS
        f = bind.faces.new((near[k], near[k2], far[k2], far[k]))
        for loop, uv in zip(f.loops, ((U(k), 0.0), (U(k + 1), 0.0), (U(k + 1), 1.0), (U(k), 1.0))):
            loop[bind_uv].uv = uv
        orient(f, dirs[k] + dirs[k2])
        f.smooth = True
    if far_cap:
        inner = [bind.verts.new(P(*(b + d * SR * math.cos(math.pi / 6) * 0.97))) for d in dirs]   # (inside the hexagon's faces)
        for k in range(COIL_SEGS):
            k2 = (k + 1) % COIL_SEGS
            f = bind.faces.new((inner[k], inner[k2], far[k2], far[k]))
            for loop in f.loops:
                loop[bind_uv].uv = (U(k + 0.5), 0.995)
            orient(f, w)


# (each leg: its two bands and its foot; a coil round the rail and the long stretcher where they come out of the band toward the next leg,
# from a middle leg both ways (the end legs' stubs past them bare, as a through tenon's end is); the cross stretcher's coil toward the
# other leg of its pair)
COIL_FROM = BAND_FACE - 0.0006
for k, (lx, lz, top) in enumerate(legs_at):
    back = lz < MID
    band(lx, lz, *BAND_A, "A")
    band(lx, lz, *BAND_B, "B")
    row = 0 if back else 1
    for sx in ((1.0, -1.0) if lx == 0.0 else ((1.0,) if lx < 0 else (-1.0,))):
        coil((lx + sx * COIL_FROM, YA, lz), (sx, 0.0, 0.0), (1.0, 0.0, 0.0), 5.0 + row)
        coil((lx + sx * COIL_FROM, SY, lz), (sx, 0.0, 0.0), (1.0, 0.0, 0.0), 4.0 + row)
    sz = 1.0 if back else -1.0
    coil((lx, SY - 0.025, lz + sz * COIL_FROM), (0.0, 0.0, sz), (0.0, 0.0, 1.0), 3.1 + JX.index(lx))
bind_me = bpy.data.meshes.new("BenchBinding")
bind.to_mesh(bind_me)
bind.free()
bind_o = bpy.data.objects.new("BenchBinding", bind_me)
bpy.context.collection.objects.link(bind_o)
bind_o.data.materials.append(M["rattan"])
parts.append(bind_o)


def paint_binding():
    """the binding's picture: a column for each kind of sleeve (REGIONS), each drawn at its true size round the sleeve (u) and along it (v,
    row 0 its v 0): turns of rattan skin wound in a helix (a turn's width on for each time round), rounded across, lit along the edge away
    from the sleeve's start, a dark seam between, each turn its own tone, fine fibres along it; the end turns darker, tucked under"""
    rng = np.random.default_rng(964)
    tone = 0.86 + 0.22 * rng.random(4096)
    base = np.array((0.6, 0.4, 0.2), np.float32)
    U_, V_ = np.meshgrid((np.arange(BW) + 0.5) / BW, (np.arange(BH) + 0.5) / BH)
    out = np.zeros((BH, BW * len(REGIONS), 3), np.float32)
    for r, name in enumerate(REGIONS):
        if name == "coil":
            C, L, W = COIL_SEGS * 2 * COIL_R * math.sin(math.pi / COIL_SEGS), COIL_L, COIL_W
        else:
            y0, y1 = {"A": BAND_A, "B": BAND_B}[name]
            C, L, W = BAND_SEGS * 2 * BAND_R * math.sin(math.pi / BAND_SEGS), y1 - y0, TURN_W
        x, y = U_ * C, V_ * L
        # (the turns straight round, as in the owner's photograph: where a stretcher comes out, its coil comes out of the band over them)
        phase = (y + x / C * W) / W
        t_idx = np.floor(phase).astype(int)
        f = phase - t_idx
        tt = tone[t_idx % 4096]
        round_ = 0.62 + 0.38 * np.sin(np.pi * np.clip(f, 0, 1)) ** 0.55
        seam = smooth(0.0, 0.1, f) * smooth(0.0, 0.1, 1 - f)
        shine = np.exp(-((f - 0.7) / 0.09) ** 2) * 0.14
        # (the skin's fibres along the strip: fine lines across it at their own places in each turn, and a slow change of tone round it)
        fib = (0.95 + 0.05 * np.sin((f * 3.0 + t_idx * 0.37) * 2 * math.pi)) * (0.96 + 0.04 * np.sin((x / C * 2.0 + t_idx * 0.13) * 2 * math.pi))
        k = tt * round_ * fib * (0.45 + 0.55 * seam) + shine
        k = k * (0.72 + 0.28 * smooth(0.0, W * 0.9, np.minimum(y, L - y)))
        out[:, r * BW:(r + 1) * BW] = np.clip(base[None, None, :] * k[..., None], 0, 1)
    rgba = np.concatenate([out, np.ones((BH, BW * len(REGIONS), 1), np.float32)], -1).astype(np.float32)
    bind_img.pixels.foreach_set(rgba.ravel())
    bind_img.pack()
    if os.environ.get("BIND_PNG"):
        bind_img.filepath_raw = os.environ["BIND_PNG"]
        bind_img.file_format = "PNG"
        bind_img.save()


paint_binding()




AO_LEAST, AO_DIST, AO_SAMPLES = 0.6, 0.035, 128


def bake_culm_ao():
    """(item 846, the owner's 「然後再進行烘焙」; docs/BAKING.md stage A) how shut in each spot of every culm's skin is by what's round it (a
    leg by the stretchers through it, under its crossed strips, the frame under the seat, the floor it stands on and the wall behind it),
    baked by Cycles into the culms' atlas (each culm its own strip of it, so none shares a texel with another): 0 shut in .. 1 open. Only
    the shut-in (ambient occlusion), not the light: the room's lights go on and off (docs/BAKING.md, the project's way)"""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = AO_SAMPLES
    world = bpy.data.worlds.new("BenchAOWorld")
    sc.world = world
    world.light_settings.distance = AO_DIST
    # (the floor under it and the wall behind it, there for the bake only)
    tmp = []
    bpy.ops.mesh.primitive_plane_add(size=3.0, location=P(0, -0.0005, MID))
    tmp.append(active())
    bpy.ops.mesh.primitive_plane_add(size=3.0, location=P(0, 0.5, BACK - 0.002), rotation=(math.pi / 2, 0, 0))
    tmp.append(active())
    ao_img = bpy.data.images.new("BenchAO", NSTRIP * SW, AH, float_buffer=True)
    nt = M["culm"].node_tree
    node = nt.nodes.new("ShaderNodeTexImage")
    node.image = ao_img
    nt.nodes.active = node
    culms = [o for o in parts if o.type == "MESH" and o.data.materials and o.data.materials[0] == M["culm"]]
    bpy.ops.object.select_all(action="DESELECT")
    for o in culms:
        o.select_set(True)
    bpy.context.view_layer.objects.active = culms[0]
    bpy.ops.object.bake(type="AO", margin=4, use_clear=True)
    px = np.array(ao_img.pixels[:], np.float32).reshape(AH, NSTRIP * SW, 4)[..., 0]
    nt.nodes.remove(node)
    for o in tmp:
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.images.remove(ao_img)
    # (what it came to over the culms' own texels only: each strip's rows down its own length)
    used = np.concatenate([px[:int(length / STRIP_LEN * AH), i * SW:(i + 1) * SW].ravel() for (i, length, _, _) in strips])
    print("BENCH_AO", len(culms), "culms, least", round(float(used.min()), 3), "5%", round(float(np.percentile(used, 5)), 3),
          "median", round(float(np.median(used)), 3))
    if os.environ.get("AO_PNG"):
        out_ = bpy.data.images.new("BenchAOOut", NSTRIP * SW, AH)
        out_.pixels.foreach_set(np.repeat(px[..., None], 4, -1).clip(0, 1).astype(np.float32).ravel())
        out_.filepath_raw = os.environ["AO_PNG"]
        out_.file_format = "PNG"
        out_.save()
    return px


def paint_atlas(ao=None):
    """each culm's strip: its skin (the tile, at its own place along it), darkened where it's shut in (`ao`, baked: down to AO_LEAST)"""
    s_px = ((np.arange(AH) + 0.5) / AH * STRIP_LEN)[:, None]
    out = np.zeros((AH, NSTRIP * SW, 3), np.float32)
    for (i, length, bands, off) in strips:
        rows = (((s_px[:, 0] / CULM_TILE + off) * N).astype(int)) % N
        strip = culm_small[rows].copy()
        # (item 847: the painted turns of rattan round each joint gone, the owner's 「原本候位椅的褐色部份拿掉」: the crossed strips bind them)
        if ao is not None:
            strip = strip * (AO_LEAST + (1 - AO_LEAST) * np.clip(ao[:, i * SW:(i + 1) * SW], 0, 1))[..., None]
        out[:, i * SW:(i + 1) * SW] = strip
    rgba = np.concatenate([np.clip(out, 0, 1), np.ones((AH, NSTRIP * SW, 1), np.float32)], -1).astype(np.float32)
    culm_img.pixels.foreach_set(rgba.ravel())
    culm_img.pack()
    print("BENCH_STRIPS", len(strips))


paint_atlas(bake_culm_ao())

# (two nodes, as the game had them: the seat and the rest)
bpy.ops.object.select_all(action="DESELECT")
seat_parts = [o for o in parts if o.name == "BenchSeat"]
rest = [o for o in parts if o.name != "BenchSeat"]
for o in rest:
    o.select_set(True)
bpy.context.view_layer.objects.active = rest[0]
bpy.ops.object.join()
bench_legs = active()
bench_legs.name = "BenchLegs"
bench_seat = seat_parts[0]
parts = [bench_seat, bench_legs]
root = bpy.data.objects.new("Bench", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
print("BENCH_TRIS", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons))
if PREVIEW:
    target = P(0, 0.15, 0)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.6, 0.55, 0.8)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.location = P(1, 3, 2)
    lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "bench.glb"), os.path.join(PROJECT, "blender", "bench.blend"), PREVIEW)
print("BENCH_DONE")
