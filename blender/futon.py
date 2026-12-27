"""The owner's futon (futon.glb; item 444, the owner's, 2026-11-21: 「老闆也有體力值，累了也會在一樓打地舖睡」): what he lays down on the shop's
floor by the staff's door the nights he's too tired for the stair, gets into, and folds away in the morning.

Nodes, each its own (the game unrolls, unfolds and folds them, each from its foot end):
- "FutonShiki": the mattress (shikibuton), a cotton-wadded slab with its edges rounded over, its cover pale ecru with a fine blue stripe
  along it; its foot end's middle at its origin, its length along +z.
- "FutonKake": the quilt (kakebuton), in indigo with a white kasuri cross scattered over it (item 1384: the white fish of item 1357 put
  back to them), white all round its edges (a hem down its sides and across its foot, a white collar, the eri, at its head: item 1357) and
  under it (its lining). Item 2030: a cloth laid out flat here, cut to lie over him (futon_quilt.json, worked out from the game's own rules
  by scripts/quilt-flat.mjs: narrow at his feet, wide over his chest, its edge round), puffed up a little, its collar a plump roll; the
  game bends it (src/shops/grill/roasting/quiltCloth.ts), reading off each point of it where on the cloth it is ("Cloth", its second UV
  layer; its third, "Staff", is where each is in the pictures of theirs upstairs, who are slimmer: cut narrower). It was a solid slab
  swelling over him, a white wall of it standing before his chin; its foot end's middle at its origin.
- "FutonMakura": the buckwheat pillow (item 1351, the owner's 「枕頭要方的」: it was a round-ended roll), a soft oblong box, its corners and
  its edges rounded and its sides puffed out a little, flat on top, in white with a blue band across its middle; its foot's middle at its
  origin.

The game's frame, in the bar's units (the owner stands about 1.0 tall in them): y up, z along the futon from its foot to its head.
Low-poly: rounded quads, every cap a ladder, about 1,020 triangles all told (the quilt 816 of them: 13 points across by 18 along, top and lining,
enough for it to be folded in three and turned back without corners; the pillow 92).

Run:
    blender -b --factory-startup --python blender/futon.py -- <project path> [preview.png]
"""
import json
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


# (sizes: the mattress, the pillow; the quilt's are its own, below)
SW, SL, ST = 0.62, 1.25, 0.07
MW, MD, MH = 0.30, 0.17, 0.085


# ---------------------------------------------------------------- the quilt, laid out flat (its picture's laid out by it: first)
# (item 2030, the owner's 「棉被會蓋到鬍子以上一點」「應該會看到身體」「棉被被拉動的樣子很怪」: its columns from its middle to its hem, its rows from its
# foot to its edge, and where each is on the flat, from futon_quilt.json: cut so that what's printed on it is as little stretched or squeezed as it
# can be as he sleeps under it, whatever shape it's bent to; and for theirs upstairs, slimmer than he is)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "futon_quilt.json"), encoding="utf-8") as fh:
    FLAT = json.load(fh)
Q_ACROSS, Q_ALONG = FLAT["across"], FLAT["along"]
OWNERS, STAFFS = [(np.array(FLAT[who]["x"]), np.array(FLAT[who]["z"])) for who in ("owner", "staff")]
Q_X, Q_Z = OWNERS
Q_LONG = float(Q_Z[-1][0])
K_HEM, K_COLLAR = 0.045, 0.10
# (how puffed up it is: half its thickness over its middle, its collar's roll that much more, thinner by its hems; none at its very edge)
K_PUFF, K_ROLL, K_THIN = 0.019, 0.011, 0.35


def step(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def quilt_puff(j, i):
    """half its thickness at row j, column i (from its middle)"""
    if j in (0, len(Q_ALONG) - 1) or i == len(Q_ACROSS) - 1:
        return 0.0
    foot, edge = Q_ALONG[j] * Q_LONG, (1 - Q_ALONG[j]) * Q_LONG
    round_of = lambda d, r: math.sqrt(1 - (1 - d / r) ** 2) if d < r else 1.0
    return (K_PUFF + K_ROLL * step(0.13, 0.055, edge)) * round_of(edge, 0.055) * round_of(foot, K_HEM) * (1 - K_THIN * step(0.7, 1, Q_ACROSS[i]))


# (its picture: one half of it, from its middle out (its crosses are the same either side of it), Q_PAD under its foot, KUW across by KVH up; white
# past its edges, its lining out there where there's room for it (Q_LINING: from where, how much across and along), small: plain white cotton)
KUW, KVH, Q_PAD = 0.74, 1.12, 0.03
Q_LINING = (0.52, 0.0, 0.19, 0.19)

# ---------------------------------------------------------------- pictures
N = 512
u, v = grid01(N)
# (the mattress's cover: ecru cotton, a fine blue stripe along it every 6 cm, the weave)
stripe = smooth(0.0, 0.004, np.abs(((u * SW) % 0.06) - 0.03) - 0.026)
eggshell = mix((0.90, 0.87, 0.80), (0.84, 0.81, 0.74), fbm(N, 6, 6, 4))
shiki = mix(eggshell, (0.36, 0.48, 0.66), stripe * 0.85)
shiki = shiki * (0.95 + 0.06 * fbm(N, 64, 64, 2))[..., None]
SHIKI_TEX = image("futon_shiki", np.clip(shiki, 0, 1).astype(np.float32))
# (the quilt: indigo, a white kasuri cross every 8 cm in a staggered grid, each a little ragged (item 1384, the owner's 「棉被花紋改回原本樣式」:
# item 1357 (「棉被應該都是白邊，然後棉被是"魚"的花紋。」) had white fish printed over it; ten across its width, a row every 8 cm, every other row
# half a cross on), white all round its edges: K_HEM down its sides and across its foot, K_COLLAR over its head's, an even width of cloth all along.
# 768 across, 1024 up (10 to the cm across, 9 up); the white's edge drawn at twice that and halved for a soft edge)
KTW, KTH = 768, 1024


def quilt_white(cut, n, w, h):
    """where it's white, cut as `cut` is, for a picture w by h, drawn `n` times as fine and brought down (0 .. 1)"""
    x = np.tile((np.arange(w * n) + 0.5) / (w * n) * KUW, (h * n, 1))
    z = np.tile(((np.arange(h * n) + 0.5) / (h * n) * KVH - Q_PAD)[:, None], (1, w * n))

    def off(px, pz):
        """how far each place is from the line through these points"""
        far = np.full(x.shape, 9.0)
        for a in range(len(px) - 1):
            dx, dz = px[a + 1] - px[a], pz[a + 1] - pz[a]
            t = np.clip(((x - px[a]) * dx + (z - pz[a]) * dz) / (dx * dx + dz * dz), 0, 1)
            far = np.minimum(far, np.hypot(x - px[a] - t * dx, z - pz[a] - t * dz))
        return far

    side, sidez, head, headz = cut[0][:, -1], cut[1][:, -1], cut[0][-1], cut[1][-1]
    out = ((z < sidez[-1]) & (x > np.interp(z, sidez, side))) | (z > np.interp(x, head, headz))
    white = out | (off(side, sidez) < K_HEM) | (off(head, headz) < K_COLLAR) | (z < K_HEM)
    return white.astype(np.float32).reshape(h, n, w, n).mean(axis=(1, 3))


K_WHITE = (0.94, 0.93, 0.90)
hem = quilt_white(OWNERS, 2, KTW, KTH)
X_ACROSS, X_ALONG = 0.078, 0.08
gx = np.tile((np.arange(KTW) + 0.5) / KTW * KUW, (KTH, 1)) / X_ACROSS
gy = np.tile(((np.arange(KTH) + 0.5) / KTH * KVH - Q_PAD)[:, None], (1, KTW)) / X_ALONG - 0.5
row = np.floor(gy)
cx = (gx + (row % 2) * 0.5) % 1.0 - 0.5
cy = gy % 1.0 - 0.5
# (none of them cut by the white: each only where the middle of it and the end of each of its arms are clear of it)
whole = np.ones((KTH, KTW), dtype=bool)
for ax, ay in ((0, 0), (0.27, 0), (-0.27, 0), (0, 0.27), (0, -0.27)):
    px = np.clip(np.abs((gx - cx + ax) * X_ACROSS) / KUW * KTW, 0, KTW - 1).astype(np.int32)
    py = np.clip(((gy - cy + ay + 0.5) * X_ALONG + Q_PAD) / KVH * KTH, 0, KTH - 1).astype(np.int32)
    whole &= hem[py, px] < 0.01
# (their raggedness from a generator of their own: the pictures after this one (the pillow's) come out as they did)
import common  # noqa: E402
_rng, common.rng = common.rng, np.random.default_rng(1384)
rag = (fbm(KTH, 40, 40, 3)[:, :KTW] - 0.5) * 0.05
common.rng = _rng
cross = np.maximum(smooth(0.06 + rag, 0.03 + rag, np.abs(cx)) * smooth(0.22, 0.18, np.abs(cy)),
                   smooth(0.06 + rag, 0.03 + rag, np.abs(cy)) * smooth(0.22, 0.18, np.abs(cx))) * whole
ind = mix((0.10, 0.16, 0.33), (0.14, 0.21, 0.40), fbm(KTH, 5, 5, 4)[:, :KTW])
kake = mix(ind, (0.88, 0.88, 0.84), cross * 0.9)
kake = mix(kake, K_WHITE, hem)
kake = kake * (1 - (0.06 - 0.045 * hem) + (0.08 - 0.06 * hem) * fbm(KTH, 48, 48, 2)[:, :KTW])[..., None]
KAKE_TEX = image("futon_kake", np.clip(kake, 0, 1).astype(np.float32))
del gx, gy, row, cx, cy, rag, cross, hem, whole, px, py



def living_in():
    """(item 2030) and the quilts of those living in upstairs (src/shops/grill/rooms/DormRoom.tsx), blue and pink: cut from the same cloth, their own prints
    on it (blender/dorm.py's, off its model as it's exported, at the repeat they have on the ones laid out and folded in the closet there: its Q_TILE),
    white all round its edges and its lining as his is (it was the print's whole picture squeezed over it, none of its edges white). Smaller pictures than
    his: flecks and little flowers, as fine as they are there"""
    w, h, tile = 576, 768, 0.8
    kinds = [bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.collections, bpy.data.lights, bpy.data.cameras]
    was = [set(kind) for kind in kinds]
    bpy.ops.import_scene.gltf(filepath=os.path.join(PROJECT, "public", "models", "dorm.glb"))
    room = [set(kind) - had for kind, had in zip(kinds, was)]
    x = np.tile((np.arange(w) + 0.5) / w * KUW, (h, 1)) / tile
    z = np.tile(((np.arange(h) + 0.5) / h * KVH - Q_PAD)[:, None], (1, w)) / tile
    white, out = quilt_white(STAFFS, 2, w, h), {}
    for name, of in (("Blue", "dorm_futon_b"), ("Pink", "dorm_futon_p")):
        im = next(i for i in bpy.data.images if i.name.startswith(of))
        iw, ih = im.size
        px = np.empty(iw * ih * 4, dtype=np.float32)
        im.pixels.foreach_get(px)
        px = px.reshape(ih, iw, 4)[:, :, :3]
        # (each place between its four nearest points of the print, on round past its ends)
        fx, fz = (x % 1) * iw - 0.5, (z % 1) * ih - 0.5
        x0, z0 = np.floor(fx).astype(np.int32), np.floor(fz).astype(np.int32)
        tx, tz = (fx - x0)[..., None], (fz - z0)[..., None]
        at = lambda i, j: px[(z0 + j) % ih, (x0 + i) % iw]
        cloth = (at(0, 0) * (1 - tx) + at(1, 0) * tx) * (1 - tz) + (at(0, 1) * (1 - tx) + at(1, 1) * tx) * tz
        out[name] = image("futon_kake_" + name.lower(), np.clip(mix(cloth, K_WHITE, white), 0, 1).astype(np.float32))
    for kind, came in zip(kinds, room):
        for d in came:
            kind.remove(d)
    return out


PRINTS = living_in()
# (the pillow: white cotton, a blue band round its middle)
pil = mix((0.93, 0.92, 0.88), (0.86, 0.85, 0.80), fbm(N, 8, 8, 3))
pil = mix(pil, (0.30, 0.44, 0.66), smooth(0.0, 0.01, 0.1 - np.abs(u - 0.5)))
PIL_TEX = image("futon_pillow", np.clip(pil, 0, 1).astype(np.float32))
M = {"shiki": pbr("FutonShiki", (1, 1, 1), tex=SHIKI_TEX, rough=0.9),
     "kake": pbr("FutonKake", (1, 1, 1), tex=KAKE_TEX, rough=0.9),
     "pillow": pbr("FutonMakura", (1, 1, 1), tex=PIL_TEX, rough=0.85)}
for _name, _tex in PRINTS.items():
    M["kake" + _name] = pbr("FutonKake" + _name, (1, 1, 1), tex=_tex, rough=0.9)
# (the picture's one half of a quilt from its middle out: mirrored past its edge there, or the white at its other side bled in along the quilt's middle, a pale line down it)
for _mat in (M["kake"], *(M["kake" + _name] for _name in PRINTS)):
    for _node in _mat.node_tree.nodes:
        if _node.type == "TEX_IMAGE":
            _node.extension = "MIRROR"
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


# ---------------------------------------------------------------- the quilt: its top and its lining, joined round its edges
def quilt(bm, uvl):
    """laid out flat, puffed up: its rows by its columns either side of its middle, its lining under it, one line of points round its edge.
    "Cloth": where on the cloth each point is (across: 0 its one hem .. 1 the other, its lining's 2 more; up: 0 its foot .. 1 its edge); "Staff":
    where each is in the pictures of theirs upstairs"""
    layers = bm.loops.layers.uv
    for name in ("Cloth", "Staff"):
        layers.new(name)
    uvl, cloth, staff = (layers[name] for name in ("UVMap", "Cloth", "Staff"))
    last, half = len(Q_ALONG) - 1, len(Q_ACROSS) - 1
    cols = [(-1, i) for i in range(half, 0, -1)] + [(1, i) for i in range(half + 1)]
    where = {}

    def points(side):
        rows = []
        for j in range(last + 1):
            line = []
            for k, (sg, i) in enumerate(cols):
                h = quilt_puff(j, i)
                if side < 0 and h == 0:
                    line.append(tops[j][k])
                    continue
                vt = bm.verts.new(P(sg * Q_X[j][i], side * h, Q_Z[j][i]))
                where[vt] = (sg, i, j)
                line.append(vt)
            rows.append(line)
        return rows

    tops = points(1)
    unders = points(-1)
    faces = []
    for grid, side in ((tops, 1), (unders, -1)):
        for j in range(last):
            for k in range(len(cols) - 1):
                q = (grid[j][k], grid[j][k + 1], grid[j + 1][k + 1], grid[j + 1][k])
                f = bm.faces.new(q[::-1] if side > 0 else q)
                for lp in f.loops:
                    sg, i, jj = where[lp.vert]
                    for layer, (cx, cz) in ((uvl, OWNERS), (staff, STAFFS)):
                        x, z = float(cx[jj][i]), float(cz[jj][i])
                        if side > 0:
                            lp[layer].uv = (x / KUW, (z + Q_PAD) / KVH)
                        else:
                            lx, lz, w, l = Q_LINING
                            lp[layer].uv = ((lx + w * x / float(cx.max())) / KUW, (lz + l * z / float(cz.max()) + Q_PAD) / KVH)
                    lp[cloth].uv = (0.5 + sg * Q_ACROSS[i] / 2 + (0 if side > 0 else 2), Q_ALONG[jj])
                faces.append(f)
    return faces


make("FutonKake", "kake", quilt)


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


def swatch(bm, uvl):
    """a scrap of one of their prints, a centimetre of it, to carry it in the file (taken off it as it's loaded: roasting/bossBed.tsx's makeFuton)"""
    vs = [bm.verts.new(P(x, 0.03, 0.6 + z)) for x, z in ((-0.005, -0.005), (-0.005, 0.005), (0.005, 0.005), (0.005, -0.005))]
    f = bm.faces.new(vs)
    for lp, uv in zip(f.loops, ((0, 0), (0, 1), (1, 1), (1, 0))):
        lp[uvl].uv = uv


for _name in PRINTS:
    make("FutonPrint" + _name, "kake" + _name, swatch)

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
print("FUTON_TRIS", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons if not o.name.startswith("FutonPrint")))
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
