"""The owner's futon (futon.glb; item 444, the owner's, 2026-11-21: 「老闆也有體力值，累了也會在一樓打地舖睡」): what he lays down on the shop's
floor by the staff's door the nights he's too tired for the stair, gets into, and folds away in the morning.

Nodes, each its own (the game unrolls, unfolds and folds them, each from its foot end):
- "FutonShiki": the mattress (shikibuton), a cotton-wadded slab with its edges rounded over, its cover pale ecru with a fine blue stripe
  along it; its foot end's middle at its origin, its length along +z.
- "FutonKake": the quilt (kakebuton), thicker, in indigo with white fish printed over it in rows, white all round its edges (a hem down
  its sides and across its foot, a white collar, the eri, at its head: item 1357); its middle swelling over the one lying under it, its
  sides falling to the mattress, its head's end at his neck; its foot end's middle at its origin.
- "FutonMakura": the buckwheat pillow (item 1351, the owner's 「枕頭要方的」: it was a round-ended roll), a soft oblong box, its corners and
  its edges rounded and its sides puffed out a little, flat on top, in white with a blue band across its middle; its foot's middle at its
  origin.

The game's frame, in the bar's units (the owner stands about 1.0 tall in them): y up, z along the futon from its foot to its head.
Low-poly: rounded quads, every cap a ladder, about 560 triangles all told (the quilt 354 of them, the pillow 92).

Run:
    blender -b --factory-startup --python blender/futon.py -- <project path> [preview.png]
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
bpy.ops.wm.read_factory_settings(use_empty=True)
seed(444)


def P(x, y, z):
    return Vector((x, -z, y))


# (sizes: the mattress, the quilt (from the foot to his neck, a little wider), its swell over him, the pillow. Item 1352, the owner's
# 「避免棉被穿過身體」: 0.95 long, its head's end stood over his face and through it; 0.74, it stops 1.2 cm short of his chin)
SW, SL, ST = 0.62, 1.25, 0.07
KW, KL, KT, HUMP = 0.78, 0.74, 0.035, 0.44
MW, MD, MH = 0.30, 0.17, 0.085


# ---------------------------------------------------------------- the quilt's shape (its picture's laid out by its surface: first)
def kake_top(x, z):
    # (across: a rounded swell over his body, its sides down to the mattress's top; along: up from the foot, highest at his belly, easing
    # to his shoulders at its head end, down by a fifth there (by a third, it's 0.4 cm off his chest at 0.74 long; by a fifth, 4.1 cm))
    a = max(0.0, 1 - (abs(x) / (KW / 2)) ** 2) ** 0.6
    t = z / KL
    along = math.sin(min(1.0, t / 0.6) * math.pi / 2) * (1 - 0.2 * max(0.0, (t - 0.6) / 0.4))
    return ST + 0.004 + KT + HUMP * a * along


def kake_arc(z, n=400):
    """over the quilt's top at z, from its middle to n + 1 points out to its edge (x 0 .. KW / 2): (x, how far over its surface)"""
    xs = np.linspace(0.0, KW / 2, n + 1)
    ys = np.array([kake_top(x, z) for x in xs])
    return xs, np.concatenate([[0.0], np.cumsum(np.hypot(np.diff(xs), np.diff(ys)))])


# (its rows along it: across its foot's hem, six over its middle, across its collar; across each: ten quads over its middle, two down each
# side for its hem, each placed by how far over its surface it is (the hem an even width of cloth, steep where the swell falls), so the
# white's edge is an edge of the mesh, wherever it is: (x, how far over its surface from its middle, how far to its edge))
K_HEM, K_COLLAR, K_IN = 0.045, 0.10, 10
K_ROWS = [0.0, K_HEM] + [K_HEM + (KL - K_COLLAR - K_HEM) * k / 6 for k in range(1, 7)] + [KL]
K_WALL = KT + 0.001


def kake_cols(z):
    xs, s = kake_arc(z)
    edge = float(s[-1])
    mid = edge - K_HEM
    ss = [-edge, -(edge - K_HEM / 2)] + [-mid + 2 * mid * i / K_IN for i in range(K_IN + 1)] + [edge - K_HEM / 2, edge]
    return [(math.copysign(float(np.interp(abs(q), s, xs)), q), q, edge) for q in ss]


K_COLS = [kake_cols(z) for z in K_ROWS]
# (its picture in metres: across, how far over its surface from its middle, as far as its middle reaches at its highest (S_IN), white past
# that down both sides; along, from its foot. The game shows of it what's unfolded, from its foot (bossBed.tsx: the map's repeat and offset
# by how far it's pulled up), so a white drawn across it (a collar, a hem) would come and go as it's pulled up: its collar, its foot's hem
# and its edges are laid in the white down its sides instead, white at any length)
S_IN = max(row[0][2] for row in K_COLS) - K_HEM
UW = 2 * (S_IN + K_HEM + K_WALL + 0.012)
V0 = 0.01
VL = V0 + KL - K_COLLAR + 0.02

# ---------------------------------------------------------------- pictures
N = 512
u, v = grid01(N)
# (the mattress's cover: ecru cotton, a fine blue stripe along it every 6 cm, the weave)
stripe = smooth(0.0, 0.004, np.abs(((u * SW) % 0.06) - 0.03) - 0.026)
eggshell = mix((0.90, 0.87, 0.80), (0.84, 0.81, 0.74), fbm(N, 6, 6, 4))
shiki = mix(eggshell, (0.36, 0.48, 0.66), stripe * 0.85)
shiki = shiki * (0.95 + 0.06 * fbm(N, 64, 64, 2))[..., None]
SHIKI_TEX = image("futon_shiki", np.clip(shiki, 0, 1).astype(np.float32))
# (the quilt (item 1357, the owner's 「棉被應該都是白邊，然後棉被是"魚"的花紋。」: it was indigo with white kasuri crosses, and down its sides
# to the mattress and over its head's end the indigo ran on): indigo, white fish printed over it, 7.5 cm long, in rows along it 8 cm apart,
# a fish every 12 cm, each row the other way and half a fish on, each a little askew; white down its sides. 1024 across, 512 along (about
# 7 to the cm each way), drawn at twice that and halved for soft edges)
def fish_mask(x, y):
    """a fish in white in its own frame (nose at -x, about 1 long), as the owner's tenugui's (blender/boss.py): its body, tail, fins, eye,
    gill and a line down its side left in the cloth's indigo, as a stencil leaves them"""
    t = (x + 0.5)
    half = 0.2 * np.sin(np.pi * np.clip(t / 0.85, 0, 1)) ** 0.75
    body = (t > 0) & (t < 0.85) & (np.abs(y) < half)
    tail = (t >= 0.78) & (t < 1.05) & (np.abs(y) < (t - 0.78) * 1.25 + 0.02) & ~((t > 0.98) & (np.abs(y) < (t - 0.98) * 3))
    dorsal = (t > 0.3) & (t < 0.62) & (y > 0) & (y < half + 0.07 * np.sin(np.pi * (t - 0.3) / 0.32))
    belly = (t > 0.45) & (t < 0.62) & (y < 0) & (-y < half + 0.04 * np.sin(np.pi * (t - 0.45) / 0.17))
    white = body | tail | dorsal | belly
    eye = np.hypot(t - 0.12, y - 0.04) < 0.028
    gill = np.abs(np.hypot(t - 0.05, y) - 0.17) < 0.012
    gill &= (t > 0.15) & (np.abs(y) < 0.14)
    line = (t > 0.22) & (t < 0.8) & (np.abs(y - 0.01 * np.sin(t * 9)) < 0.008)
    return (white & ~eye & ~gill & ~line).astype(np.float32)


KTW, KTH = 1024, 512
ks = np.tile(((np.arange(KTW * 2) + 0.5) / (KTW * 2) - 0.5) * UW, (KTH * 2, 1))
kz = np.tile(((np.arange(KTH * 2) + 0.5) / (KTH * 2) * VL - V0)[:, None], (1, KTW * 2))
F_LEN, F_ACROSS, F_ALONG = 0.075, 0.08, 0.12
fcol = np.round(ks / F_ACROSS)
fshift = (fcol % 2) * F_ALONG / 2
frow = np.round((kz - fshift) / F_ALONG)


def fish_cell(k):
    """each fish's own 0..1, the k-th"""
    return (np.sin(fcol * 12.9898 + frow * 78.233 + k * 37.719) * 43758.5453) % 1.0


fang = (fish_cell(1) - 0.5) * math.radians(24)
fdz = kz - (frow * F_ALONG + fshift + (fish_cell(3) - 0.5) * 0.016)
fds = ks - (fcol * F_ACROSS + (fish_cell(2) - 0.5) * 0.012)
fway = np.where(fcol % 2 == 0, 1.0, -1.0)
fish = fish_mask((fdz * np.cos(fang) + fds * np.sin(fang)) * fway / F_LEN, (fds * np.cos(fang) - fdz * np.sin(fang)) / F_LEN)
fish = fish.reshape(KTH, 2, KTW, 2).mean(axis=(1, 3))
hem = (np.abs(ks) >= S_IN).astype(np.float32).reshape(KTH, 2, KTW, 2).mean(axis=(1, 3))
ind = mix((0.10, 0.16, 0.33), (0.14, 0.21, 0.40), fbm(KTW, 5, 5, 4)[:KTH])
kake = mix(ind, (0.90, 0.89, 0.84), fish * 0.95)
kake = mix(kake, (0.94, 0.93, 0.90), hem)
kake = kake * (0.94 + 0.08 * fbm(KTW, 48, 48, 2)[:KTH])[..., None]
KAKE_TEX = image("futon_kake", np.clip(kake, 0, 1).astype(np.float32))
del ks, kz, fcol, fshift, frow, fang, fdz, fds, fway
# (the pillow: white cotton, a blue band round its middle)
pil = mix((0.93, 0.92, 0.88), (0.86, 0.85, 0.80), fbm(N, 8, 8, 3))
pil = mix(pil, (0.30, 0.44, 0.66), smooth(0.0, 0.01, 0.1 - np.abs(u - 0.5)))
PIL_TEX = image("futon_pillow", np.clip(pil, 0, 1).astype(np.float32))
M = {"shiki": pbr("FutonShiki", (1, 1, 1), tex=SHIKI_TEX, rough=0.9),
     "kake": pbr("FutonKake", (1, 1, 1), tex=KAKE_TEX, rough=0.9),
     "pillow": pbr("FutonMakura", (1, 1, 1), tex=PIL_TEX, rough=0.85)}
parts = []


def make(name, mat, build):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    build(bm, uvl)
    for f in bm.faces:
        f.smooth = True
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    parts.append(o)
    return o


def grid_slab(bm, uvl, w, l, top_of, bottom, nx, nz, uv_of):
    """a slab over x in [-w/2, w/2], z in [0, l]: its top a grid of nx x nz quads at top_of(x, z), rounded down its edges to `bottom` (the
    grid's outer ring), its foot a ladder; normals out"""
    xs = [-w / 2 + w * i / nx for i in range(nx + 1)]
    zs = [l * j / nz for j in range(nz + 1)]
    vt = [[bm.verts.new(P(x, top_of(x, z), z)) for x in xs] for z in zs]
    faces = []
    for j in range(nz):
        for i in range(nx):
            faces.append(bm.faces.new((vt[j][i], vt[j][i + 1], vt[j + 1][i + 1], vt[j + 1][i])))
    # (the ring round its foot)
    ring = [vt[0][i] for i in range(nx + 1)] + [vt[j][nx] for j in range(1, nz + 1)] + [vt[nz][i] for i in range(nx - 1, -1, -1)] + [vt[j][0] for j in range(nz - 1, 0, -1)]
    foot = [bm.verts.new(P(c.co.x, bottom, -c.co.y)) for c in ring]
    n = len(ring)
    for k in range(n):
        faces.append(bm.faces.new((ring[k], foot[k], foot[(k + 1) % n], ring[(k + 1) % n])))
    faces += ladder_fill(bm, foot[::-1])
    mid = Vector(P(0, bottom, l / 2))
    for f in faces:
        f.normal_update()
        c = f.calc_center_median()
        want = f.normal.dot(c - mid) > 0 if abs(f.normal.z) < 0.6 else (f.normal.z > 0) == (c.z > bottom + 0.004)
        if not want:
            f.normal_flip()
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = uv_of(co.x, -co.y, co.z)
    return faces


# ---------------------------------------------------------------- the mattress: flat, its edges rounded over (its outer quads lower)
def shiki_top(x, z):
    ex = min(abs(abs(x) - SW / 2), 0.04) / 0.04
    ez = min(min(z, SL - z), 0.04) / 0.04
    e = min(ex, ez)
    return ST * (0.55 + 0.45 * math.sin(e * math.pi / 2))


# (uv_of is given (x, along, height): grid_slab passes co.x, -co.y, co.z of P's (x, -along, height); item 474: the along was taken for the
# height, and the pictures ran by how high each point was)
make("FutonShiki", "shiki", lambda bm, uvl: grid_slab(bm, uvl, SW, SL, shiki_top, 0.002, 4, 6,
                                                     lambda x, along, h: ((x + SW / 2) / SW, along / SL)))


# ---------------------------------------------------------------- the quilt: its middle swelling over him, its sides falling to the mattress
# (each face's picture by what it is (item 474, the owner's 「棉被被拉開的時候破圖了」: laid on from above, the picture was drawn out over the
# swell's steep sides; it's laid by how far over the surface each point is): its middle, the picture as it is; a side's hem and edge, down
# the white past S_IN, by how far past its middle's end; its collar, its foot's hem, its ends and its underside, across that white, by how
# far in from its middle's end (d) and how far across (s), squeezed into it; white, whatever's shown of the quilt as it's pulled up)
def kake_uv_mid(s, z):
    return (0.5 + s / UW, (V0 + z) / VL)


def kake_uv_side(s, past, z):
    return (0.5 + math.copysign(S_IN + 0.004 + past, s) / UW, min(0.99, (V0 + z) / VL))


def kake_uv_band(s, d):
    return (0.5 + (S_IN + 0.006 + 0.17 * d) / UW, 0.5 + 0.5 * s / VL)


def kake_slab(bm, uvl):
    """the quilt: its top over its swell (K_ROWS by K_COLS), its edges straight down to just over the mattress, its underside a ladder;
    normals out"""
    nz, nx = len(K_ROWS) - 1, len(K_COLS[0]) - 1
    bottom = ST + 0.003
    at = {}
    vt = []
    for j, (z, row) in enumerate(zip(K_ROWS, K_COLS)):
        line = []
        for i, (x, s, e) in enumerate(row):
            v = bm.verts.new(P(x, kake_top(x, z), z))
            at[v] = (j, s, e, 0.0)
            line.append(v)
        vt.append(line)
    tops = [(bm.faces.new((vt[j][i], vt[j][i + 1], vt[j + 1][i + 1], vt[j + 1][i])), i, j) for j in range(nz) for i in range(nx)]
    # (the ring round its foot, straight down to just over the mattress)
    ring = [vt[0][i] for i in range(nx + 1)] + [vt[j][nx] for j in range(1, nz + 1)] + [vt[nz][i] for i in range(nx - 1, -1, -1)] + [vt[j][0] for j in range(nz - 1, 0, -1)]
    foot = []
    for c in ring:
        j, s, e, _ = at[c]
        f = bm.verts.new(P(c.co.x, bottom, -c.co.y))
        at[f] = (j, s, e, c.co.z - bottom)
        foot.append(f)
    n = len(ring)
    walls = []
    for k in range(n):
        a, b = ring[k], ring[(k + 1) % n]
        ja, jb = at[a][0], at[b][0]
        walls.append((bm.faces.new((a, foot[k], foot[(k + 1) % n], b)), "foot" if ja == jb == 0 else "head" if ja == jb == nz else "side"))
    unders = ladder_fill(bm, foot[::-1])
    mid = Vector(P(0, bottom, KL / 2))
    for f in [t[0] for t in tops] + [w[0] for w in walls] + unders:
        f.normal_update()
        c = f.calc_center_median()
        want = f.normal.dot(c - mid) > 0 if abs(f.normal.z) < 0.6 else (f.normal.z > 0) == (c.z > bottom + 0.004)
        if not want:
            f.normal_flip()
    for f, i, j in tops:
        for lp in f.loops:
            jv, s, e, _ = at[lp.vert]
            z = K_ROWS[jv]
            if j == 0:
                uv = kake_uv_band(s, K_HEM - z)
            elif j == nz - 1:
                uv = kake_uv_band(s, z - (KL - K_COLLAR))
            elif i < 2 or i >= nx - 2:
                uv = kake_uv_side(s, abs(s) - (e - K_HEM), z)
            else:
                uv = kake_uv_mid(s, z)
            lp[uvl].uv = uv
    for f, kind in walls:
        for lp in f.loops:
            jv, s, e, drop = at[lp.vert]
            if kind == "side":
                lp[uvl].uv = kake_uv_side(s, K_HEM + drop, K_ROWS[jv])
            else:
                lp[uvl].uv = kake_uv_band(s, (K_HEM if kind == "foot" else K_COLLAR) + drop)
    for f in unders:
        for lp in f.loops:
            lp[uvl].uv = kake_uv_band(at[lp.vert][1], 0.3)
    return [t[0] for t in tops] + [w[0] for w in walls] + unders


make("FutonKake", "kake", kake_slab)


# ---------------------------------------------------------------- the pillow: a soft oblong box
# (item 1351, the owner's 「枕頭要方的」: a round-ended roll it was, 176 triangles. Now its outline from above an oblong, its corners rounded
# (PIL_R), its sides puffed out PIL_PUFF at their middles; four rings of it up its side, each that outline drawn in by so much: pressed flat
# under it, out to its full size at its seam, in again at its shoulder and in more where its flat top begins, so its edges roll over;
# its top and its bottom a ladder each, every rung straight across it (z to -z, one point to its mirror), never a fan; 92 triangles)
PIL_R, PIL_PUFF = 0.04, 0.004
PIL_RINGS = ((0.0, 0.014), (0.036, 0.0), (0.072, 0.01), (MH, 0.03))
# (where the head goes: its top's middle rung (x = 0, its long sides' middles) pressed down PIL_DENT, its ends not at all (cos^2 along x),
# so its ladder dips to a soft groove across it under the blue band; its box's height as it was (the bed's fold measures it))
PIL_DENT = 0.008


def pillow_ring(d):
    """the pillow's outline from above, drawn in by d all round: twelve points (x, z), round from the middle of its +x end through +z,
    every point's mirror across z = 0 the same number of places from the end's"""
    a, b, r = MW / 2, MD / 2, PIL_R - d
    half = [(a + PIL_PUFF - d, 0.0)]
    for deg in (30, 60):
        t = math.radians(deg)
        half.append((a - PIL_R + r * math.cos(t), b - PIL_R + r * math.sin(t)))
    half.append((0.0, b + PIL_PUFF - d))
    for deg in (120, 150):
        t = math.radians(deg)
        half.append((-(a - PIL_R) + r * math.cos(t), b - PIL_R + r * math.sin(t)))
    half.append((-(a + PIL_PUFF - d), 0.0))
    return half + [(x, -z) for x, z in half[-2:0:-1]]


def pillow(bm, uvl):
    top = len(PIL_RINGS) - 1
    xmax = max(abs(x) for x, _ in pillow_ring(PIL_RINGS[top][1]))
    dip = lambda j, x: PIL_DENT * math.cos(math.pi / 2 * x / xmax) ** 2 if j == top else 0.0
    rings = [[bm.verts.new(P(x, y - dip(j, x), z)) for x, z in pillow_ring(d)] for j, (y, d) in enumerate(PIL_RINGS)]
    n = len(rings[0])
    faces = []
    for j in range(len(rings) - 1):
        for s in range(n):
            t = (s + 1) % n
            faces.append(bm.faces.new((rings[j][s], rings[j][t], rings[j + 1][t], rings[j + 1][s])))
    faces += ladder_fill(bm, rings[0]) + ladder_fill(bm, rings[-1])
    mid = Vector(P(0, MH / 2, 0))
    span = MW + 2 * PIL_PUFF
    for f in faces:
        f.normal_update()
        if f.normal.dot(f.calc_center_median() - mid) < 0:
            f.normal_flip()
        # (along it, its picture's band across its middle; round its girth, how far round from its back at half its height: one face
        # across that line (its back's seam to its shoulder) takes the far side's round past 1, not all the way back through the picture)
        uvs = [((lp.vert.co.x + span / 2) / span, 0.5 + math.atan2(lp.vert.co.z - MH / 2, -lp.vert.co.y) / (2 * math.pi)) for lp in f.loops]
        wrap = max(v for _, v in uvs) - min(v for _, v in uvs) > 0.5
        for lp, (uu, vv) in zip(f.loops, uvs):
            lp[uvl].uv = (uu, vv + 1 if wrap and vv < 0.5 else vv)
    return faces


make("FutonMakura", "pillow", pillow)

root = bpy.data.objects.new("FutonRoot", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
parts[1].location = P(0, 0, 0)
# (item 1351: pressed PIL_SINK into the mattress, as a buckwheat pillow lies: flat-bottomed, on the mattress's top as its grid has it (sloping
# down toward its head from 0.21 short of it) it touched only along its foot's edge, 2.6 cm of air under its head's (the round one was 0.9 off it
# all along), tests/e2e/_pillowlaid1351.mjs)
PIL_SINK = 0.008
parts[2].location = P(0, ST - PIL_SINK, SL - 0.16)
print("FUTON_TRIS", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons))
if PREVIEW:
    target = P(0, 0.15, 0.6)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(1.1, 1.0, -0.4)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3
    bpy.context.collection.objects.link(lt)
    lt.location = P(1, 3, 1)
    lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.4, 0.4, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "futon.glb"), os.path.join(PROJECT, "blender", "futon.blend"), PREVIEW)
print("FUTON_DONE")
