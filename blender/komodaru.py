"""A stack of straw-wrapped sake barrels (菰樽): komodaru.glb, node "Komodaru", three barrels, two on the floor and one sat in the hollow
between them on top, as they're piled by a shop's door. A barrel 0.5 across and 0.47 tall (its straw 0.44, its lid's dome on that), in
metres, z up, the stack's middle at the origin.

Its pictures are from the owner's scan (item 1280, the owner's, 2026-12-07: 「我有在"public/models"新增一個"kazaridaru_sake_barrels_lowpoly_remesh.glb"
貼圖拿來用，直接取代掉原本的圖，模型依然是用原本的，如果不太像就就微幅調整，都改完後合併這兩個檔。」): "Kazaridaru Sake Barrels (Lowpoly Remesh)"
by Dawnstar-Chronicles (sketchfab.com, CC BY 4.0: credited in the game's About tab and the README), a stack of three like ours. The scan is
cut into its three barrels; each is laid over one of ours (its middle on ours, its radius and height ours, turned so its label is at our
front) and its colour baked onto our barrel's body (Cycles, selected to active). The scan itself isn't shipped: it lies with the
reference pictures (public/textures/ReferenceTexture/sake-barrels/, not in git), read only when this is run; what's taken from it goes out
in komodaru.glb, the one file. The baked picture is then mended: where the scan had nothing (where its barrels touched each other or the
floor) filled from the same barrel's straw at the same height, a patch at a time, feathered in; the brewers' names, seals, marks and
addresses (real ones; docs/MODELING.md: no real brands) taken off the print (each ink judged against the paper or the straw right round
it), their inks' colours kept, and made-up ones printed in their places in those inks (八雲泉, 瑞雲錦, 霧ノ松, as before; none a real
brewer's nor the shop's own name: item 399).

It's all then painted again from that as a cartoon (item 1296, the owner's, 2026-12-07, with a picture of the stack: 「材質質感能調成卡通嗎?
然後這底下黑黑的是?」: the black under each was the scan's own, the floor's shadow and the hollow each stood in, baked in with its straw),
flat, all of it white (item 1324, the owner's, 2026-12-08: 「清酒這模型要全白，不要褐色」: till then the scan's colours made lighter and a
little more vivid, the straw's and the rope's tan, the middle of each, its shadows and glints left out; its brown print black) but its
ropes, its cord and the cord's ends, light brown again (item 1375, the owner's, 2026-12-09: 「且唯獨繩子是淡褐色」: the scan's rope's
own tone, as they were till item 1324): the straw a
mat of rows, a darker line binding each and the straws standing in them as short strokes,
gathered under each foot to a clean edge and rolled over at its shoulder; each label's paper flat and white (item 1315, the owner's
「這要全白」: till then the scan's cream, the straw's rows faint through it), the scan's own pine and chrysanthemums
kept on it (their light made even, their grain smoothed), its small print (登録商標, 地酒, the frame of the name's four squares, 芳醇清酒 on
the back) drawn again crisp where it was, ours over it; the ropes and the thin cord twists of two tones with a dark line along them, the
knot a bound bundle; the lid's picture painted too (a mat in rows, the straw pleated round it; item 1375 took off the thin cord laced in
and out round the pleats, the owner's 「那一圈綁得很像星星」, and the top one's ropes painted crossing over it: the ropes go on over each
lid themselves). The normal maps from the painting's own heights: the rows' grooves, the roll, the ropes'
round and twist; the labels flat.

The model is still ours (item 72, the owner's, 2026-11-13: "far too many faces; it could be wrapped in a picture alone": a squat cask of
20 sides, its pictures doing the detail), changed a little toward the scan's: a touch taller (0.42 to 0.44 and its dome 0.016 to 0.03 over
that: the scan's barrels are about as tall as they're wide), its shoulder rounded in to the lid as the scan's straw is rolled; its ropes
where the scan's are (four thick ones up each and a thin one round near its head, at each barrel's own heights), drawn with the sides'
own picture, so the painted rope is what's on them; the lid's rope ring gone (the scan's lid has its own ropes, in its picture)
and the straw frayed over the rims (the scan's straw is rolled clean); the thin cord's two loose ends hanging from its knot (where the
scan's hang), cut out of a card's picture in the rope's two tones.

Its thick ropes go on over each lid (item 1375, the owner's, 2026-12-09, with a picture of the top one's lid: 「那一圈綁得很像星星、繩子
的模型應延伸到上方，比較一致」: they had stopped at the lid's edge, sunk into it, their way over it only painted on the lid's picture):
each two one rope, up the one side, straight over the lid and down the other (its second and fourth, its first and third, as the scan's
go), on the lid's own faces, laid with a stretch of the sides' painted rope; the two crossing, the second and fourth's over the other,
lifted a little, that one pressed into the straw under it (pressed in more than the other's lifted: the one on top sits on those over
the two under it, lifted till none of it is in them and a hair, and a crossing's the most it's lifted by; with the one over lifted half
a rope's thickness, as at first, it sat 19.5 mm up on one crossing, 12 mm over the ropes elsewhere).

Run:
    blender -b --factory-startup --python blender/komodaru.py -- <project path> [preview.png]
(KOMO_BAKED=<folder>: the bake kept there and read back on the next run, and the painted pictures saved there to look at, to work on
them without baking again)
"""
import math
import os
import random
import sys

import blf
import bmesh
import bpy
import imbuf
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
SCAN = os.path.join(PROJECT, "public", "textures", "ReferenceTexture", "sake-barrels", "kazaridaru_sake_barrels_lowpoly_remesh.glb")
BAKED = os.environ.get("KOMO_BAKED")
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(4)
rng = np.random.default_rng(3)


def active():
    return bpy.context.view_layer.objects.active


R, HT = 0.25, 0.44
NA = 20                       # (round the barrel: 16 showed its corners on the outline)
FRONT_U = 0.75                # (where round the picture its front is (toward -y); u grows to the right seen from the front)
# (the body's rings: (height as a share of HT, radius as a share of R): drawn in a little at the foot, full up its middle, its shoulder
# rounding in to the lid as the scan's straw is rolled over its head)
PROFILE = ((0.0, 0.94), (0.05, 0.97), (0.35, 1.0), (0.75, 1.0), (0.9, 0.97), (1.0, 0.82))
# (the lid's rings in from the rim: (share of the rim's radius, height over HT)), its middle the highest, as the scan's
DOME = ((0.8, 0.02), (0.5, 0.03))
TOP = HT + DOME[-1][1]


def r_at(t):
    """the body's radius at a share t of its height (at its vertices)"""
    for (t0, r0), (t1, r1) in zip(PROFILE, PROFILE[1:]):
        if t <= t1:
            return R * (r0 + (r1 - r0) * (t - t0) / (t1 - t0))
    return R * PROFILE[-1][1]


def n_at(t):
    """the body's outward normal at a share t of its height, as (out, up): its two faces' either side of a ring averaged"""
    def seg(j):
        (t0, r0), (t1, r1) = PROFILE[j], PROFILE[j + 1]
        dr, dz = R * (r1 - r0), HT * (t1 - t0)
        ln = math.hypot(dr, dz)
        return dz / ln, -dr / ln
    lid0 = (DOME[0][1], (1 - DOME[0][0]) * R * PROFILE[-1][1])           # (the lid's first face, out and up, as (dz, -dr))
    lid0 = (lid0[0] / math.hypot(*lid0), lid0[1] / math.hypot(*lid0))
    js = [j for j in range(len(PROFILE) - 1) if PROFILE[j][0] <= t <= PROFILE[j + 1][0]]
    ns = [seg(j) for j in js] + ([lid0] if t >= 1.0 else [])
    o, u = sum(n[0] for n in ns) / len(ns), sum(n[1] for n in ns) / len(ns)
    ln = math.hypot(o, u)
    return o / ln, u / ln


def lid_share(p):
    """how far out a point (x, y) over the lid is, as a share of its rim's 20-gon there (1 at the rim, the dome's rings at their DOME
    shares: the lid's faces between them flat, so its height goes straight with this)"""
    a = math.atan2(p[1], p[0]) % (2 * math.pi)
    sg = 2 * math.pi / NA
    return math.hypot(p[0], p[1]) * math.cos(a - (math.floor(a / sg) + 0.5) * sg) / (math.cos(sg / 2) * R * PROFILE[-1][1])


# (the ropes, where the scan's are (as u round each barrel, its picture's): four thick ones up it, none across the label; a thin one round
# it near its head (as a share of HT up it; the scan has none near the foot), knotted on its second thick one, its two ends hanging there)
ROPES = ((0.146, 0.312, 0.552, 0.949), (0.142, 0.305, 0.566, 0.936), (0.151, 0.348, 0.566, 0.941))
BANDS = (0.744, 0.711, 0.832)
ROPE_R, BAND_R = 0.02, 0.007
KNOT = 1

# =====================================================================
# The pictures: the sides' three rows (a barrel each, row 0 the foot of barrel 0; in a row u round the barrel once, v up it) and the lid's
# =====================================================================
SW, RH = 2048, 512
PPM_X, PPM_Y = SW / (2 * math.pi * R), RH / HT        # (pixels a metre, round and up)
ASPECT = PPM_Y / PPM_X                                 # (a character square on the barrel: its height in pixels over its width)
LN = 512
TURNS = (32.0, 47.0, 45.0)     # (degrees each of the scan's barrels is turned, laid over ours, to bring its label to our front)


def bake_scan(bodies):
    """the scan's three barrels' colour on our three bodies (the sides' picture, a row each): float RGBA, rows up as Blender's pictures
    are, alpha 0 where the scan had nothing there"""
    if BAKED and os.path.exists(os.path.join(BAKED, "side.npy")):
        return np.load(os.path.join(BAKED, "side.npy"))
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=SCAN)
    fresh = [o for o in bpy.data.objects if o not in before]
    scan = next(o for o in fresh if o.type == "MESH" and o.data.materials and o.data.materials[0].name.startswith("Default_OBJ"))
    mw = scan.matrix_world.copy()
    for o in fresh:
        if o is not scan:
            bpy.data.objects.remove(o)
    scan.parent = None
    scan.data.transform(mw)
    scan.matrix_world = Matrix.Identity(4)
    sv = np.array([v.co[:] for v in scan.data.vertices], np.float64)
    # (its three barrels: the one on top its points over 0.5 up and those out round its side down to 0.445; the two under it apart by
    # k-means on x, y, from where they stand)
    up, low = sv[:, 2] > 0.5, sv[:, 2] < 0.4
    tq = sv[up]
    tc = np.array([(tq[:, 0].min() + tq[:, 0].max()) / 2, (tq[:, 1].min() + tq[:, 1].max()) / 2])
    tr = float(np.percentile(np.hypot(tq[:, 0] - tc[0], tq[:, 1] - tc[1]), 60))
    bc = np.array([[0.05, 0.1], [0.48, -0.2]])
    for _ in range(25):
        lb = ((sv[low][:, None, :2] - bc[None]) ** 2).sum(-1).argmin(1)
        bc = np.array([sv[low][lb == j][:, :2].mean(0) for j in range(2)])
    lab = np.sqrt(((sv[:, None, :2] - bc[None]) ** 2).sum(-1)).argmin(1)
    dt = np.hypot(sv[:, 0] - tc[0], sv[:, 1] - tc[1])
    lab[up] = 2
    lab[~up & ~low & (sv[:, 2] >= 0.445) & (dt > 0.8 * tr) & (dt < 1.15 * tr)] = 2
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 4
    bake_mat = bpy.data.materials.new("KomoBake")
    bake_mat.use_nodes = True
    node = bake_mat.node_tree.nodes.new("ShaderNodeTexImage")
    bake_mat.node_tree.nodes.active = node
    side = np.zeros((3 * RH, SW, 4), np.float32)
    for k in range(3):
        q = sv[lab == k]
        foot, top = np.percentile(q[:, 2], 1.0), np.percentile(q[:, 2], 99.5)
        mid = q[(q[:, 2] > foot + (top - foot) * 0.3) & (q[:, 2] < foot + (top - foot) * 0.7)]
        cx, cy = (mid[:, 0].min() + mid[:, 0].max()) / 2, (mid[:, 1].min() + mid[:, 1].max()) / 2
        rr = float(np.percentile(np.hypot(mid[:, 0] - cx, mid[:, 1] - cy), 60))
        print("SCAN_BARREL", k, "middle", round(cx, 3), round(cy, 3), "radius", round(rr, 3), "height", round(top - foot, 3))
        # (its faces alone, its middle on ours, its radius ours, its foot to its top ours, turned; then set where ours stands)
        me = scan.data.copy()
        bm = bmesh.new()
        bm.from_mesh(me)
        bm.verts.ensure_lookup_table()
        keep = lab == k
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep[v.index]], context="VERTS")
        a = math.radians(TURNS[k])
        c, s = math.cos(a), math.sin(a)
        sxy, sz = R / rr, TOP / (top - foot)
        for v in bm.verts:
            x, y, z = v.co.x - cx, v.co.y - cy, v.co.z - foot
            v.co = Vector(((x * c - y * s) * sxy, (x * s + y * c) * sxy, z * sz))
        bm.to_mesh(me)
        bm.free()
        src = bpy.data.objects.new(f"ScanLaid{k}", me)
        bpy.context.collection.objects.link(src)
        src.matrix_world = bodies[k].matrix_world.copy()
        # (each baked into a picture of its own, its row then taken: the bake's margin runs out past a row's edge, over the next one's)
        tgt, w, h = bodies[k], SW, 3 * RH
        img = bpy.data.images.new(f"komo_bake_{tgt.name}", w, h, alpha=True)
        img.pixels.foreach_set(np.zeros(w * h * 4, np.float32))
        node.image = img
        tgt.data.materials.clear()
        tgt.data.materials.append(bake_mat)
        bpy.ops.object.select_all(action="DESELECT")
        src.select_set(True)
        tgt.select_set(True)
        bpy.context.view_layer.objects.active = tgt
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_selected_to_active=True, cage_extrusion=0.045,
                            max_ray_distance=0.1, margin=8, use_clear=False)
        px = np.empty(w * h * 4, np.float32)
        img.pixels.foreach_get(px)
        side[k * RH:(k + 1) * RH] = px.reshape(h, w, 4)[k * RH:(k + 1) * RH]
        bpy.data.images.remove(img)
        print("BAKED", tgt.name)
        bpy.data.objects.remove(src)
        bpy.data.meshes.remove(me)
    # (the scan and all it brought taken out again, so none of it is saved in the .blend)
    me = scan.data
    bpy.data.objects.remove(scan)
    bpy.data.meshes.remove(me)
    bpy.data.materials.remove(bake_mat)
    for coll in (bpy.data.materials, bpy.data.images, bpy.data.textures):
        for d in [d for d in coll if d.users == 0]:
            coll.remove(d)
    if BAKED:
        os.makedirs(BAKED, exist_ok=True)
        np.save(os.path.join(BAKED, "side.npy"), side)
    return side


# ---- mending the pictures (worked on as their files run: rows down, x to the right; the sides' row of barrel 2 at the top)
def _box1(a, r, axis):
    n = a.shape[axis]
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis, dtype=np.float64)
    return ((np.take(c, np.arange(2 * r + 1, n + 2 * r + 1), axis=axis) - np.take(c, np.arange(n), axis=axis)) / (2 * r + 1)).astype(np.float32)


def blur(a, r):
    """a box blur `r` pixels each way, three times over (near a gaussian); its edges held"""
    for _ in range(3):
        a = _box1(_box1(a, r, 0), r, 1)
    return a


def dilate(m, n=1):
    for _ in range(n):
        p = np.pad(m, 1, mode="edge")
        m = (p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
             | p[:-2, :-2] | p[2:, 2:] | p[:-2, 2:] | p[2:, :-2])
    return m


def grow_fill(rgb, known, steps=80):
    """unknown pixels filled from their known neighbours, a ring at a time (small holes); any left after `steps` the known ones' mean"""
    rgb, known = rgb.copy(), known.copy()
    for _ in range(steps):
        if known.all():
            break
        pk = np.pad(known, 1, mode="edge").astype(np.float32)
        pc = np.pad(rgb * known[..., None], ((1, 1), (1, 1), (0, 0)), mode="edge")
        acc = np.zeros_like(rgb)
        cnt = np.zeros(known.shape, np.float32)
        for dy in (0, 1, 2):
            for dx in (0, 1, 2):
                if dy == 1 and dx == 1:
                    continue
                acc += pc[dy:dy + known.shape[0], dx:dx + known.shape[1]]
                cnt += pk[dy:dy + known.shape[0], dx:dx + known.shape[1]]
        new = ~known & (cnt > 0)
        rgb[new] = acc[new] / cnt[new][:, None]
        known |= new
    if (~known).any():
        rgb[~known] = rgb[known].mean(0)
    return rgb


def patch(rgb, region, dx, dy, mirror=None, ref=None, feather=8):
    """`region`'s pixels taken from (dx, dy) away (x round the barrel, so wrapping; `mirror`: x taken from `mirror` - x instead, the
    donor turned left for right, so two patches side by side don't repeat), feathered over `feather` px into what's round it, never past
    its own barrel's row; `ref`: a box (x0, y0, x1, y1) of the barrel's own straw whose colour the patch is brought to (a patch from
    another barrel)"""
    ys, xs = np.nonzero(region)
    if not len(ys):
        return
    H_, W_ = region.shape
    lo = (ys.min() // RH) * RH
    y0, y1 = max(lo, ys.min() - feather), min(lo + RH, ys.max() + feather + 1)
    x0, x1 = max(0, xs.min() - feather), min(W_, xs.max() + feather + 1)
    m = region[y0:y1, x0:x1]
    w = m.astype(np.float32)
    cur = m.copy()
    for d in range(1, feather + 1):
        grown = dilate(cur)
        w[grown & ~cur] = 1 - d / (feather + 1)
        cur = grown
    sy = np.clip(np.arange(y0, y1) + dy, 0, H_ - 1)
    sx = ((mirror - np.arange(x0, x1)) if mirror is not None else (np.arange(x0, x1) + dx)) % W_
    src = rgb[sy][:, sx].copy()
    if ref is not None:
        rx0, ry0, rx1, ry1 = ref
        src += rgb[ry0:ry1, rx0:rx1].reshape(-1, 3).mean(0) - src[m].mean(0)
    rgb[y0:y1, x0:x1] = rgb[y0:y1, x0:x1] * (1 - w[..., None]) + src * w[..., None]


def box_mask(shape, x0, y0, x1, y1):
    m = np.zeros(shape, bool)
    m[y0:y1, x0:x1] = True
    return m


def soft_mean(a, ok, r):
    """`a`'s mean over the `ok` pixels within about `r` of each (a blur that takes in nothing else)"""
    k = ok.astype(np.float32)
    den = np.maximum(blur(k, r), 1e-4)
    if a.ndim == 3:
        return blur(a * k[..., None], r) / den[..., None]
    return blur(a * k, r) / den


def harmonic(img, known, its=30):
    """the unknown pixels of `img` (h, w, c) filled smoothly from the known ones round them (each the mean of its four neighbours: a
    membrane stretched over the hole), solved coarse to fine"""
    h, w = known.shape
    if min(h, w) >= 8:
        h2, w2 = (h + 1) // 2, (w + 1) // 2
        pad = ((0, 2 * h2 - h), (0, 2 * w2 - w))
        kw = np.pad(known.astype(np.float32), pad, mode="edge")
        iw = np.pad(img * known[..., None], pad + ((0, 0),), mode="edge")
        n = kw.reshape(h2, 2, w2, 2).sum((1, 3))
        s = iw.reshape(h2, 2, w2, 2, -1).sum((1, 3))
        coarse = harmonic(s / np.maximum(n, 1e-6)[..., None], n > 0, its)
        init = np.repeat(np.repeat(coarse, 2, 0), 2, 1)[:h, :w]
    else:
        init = np.broadcast_to(img[known].mean(0) if known.any() else img.mean((0, 1)), img.shape)
    k3 = known[..., None]
    out = np.where(k3, img, init).astype(np.float32)
    for _ in range(its):
        p = np.pad(out, ((1, 1), (1, 1), (0, 0)), mode="edge")
        out = np.where(k3, img, (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) * 0.25)
    return out


def fibre(h, w):
    """a noise like the straw's and the paper's grain: long along the rows, thin across them; its spread one"""
    n = rng.standard_normal((h, w)).astype(np.float32)
    n = _box1(_box1(n, 5, 1), 5, 1)
    n = 0.5 * n + 0.5 * _box1(n, 1, 0)
    return n / max(float(n.std()), 1e-6)


def leafy_of(sub):
    """the flowers' and the pine's green (green over red: the straw in shade is olive, its green no higher than its red) and yellow"""
    r, g, b = sub[..., 0], sub[..., 1], sub[..., 2]
    return ((g > r + 0.04) & (g > b + 0.08)) | ((r > b + 0.28) & (g > b + 0.22))


def _ext(a, r, fn):
    """the max (or min: `fn`) of `a` over a square 2r+1 across round each pixel, its edges held"""
    n0, n1 = a.shape
    p = np.pad(a, ((r, r), (0, 0)), mode="edge")
    out = p[0:n0].copy()
    for s in range(1, 2 * r + 1):
        fn(out, p[s:s + n0], out=out)
    p = np.pad(out, ((0, 0), (r, r)), mode="edge")
    out = p[:, 0:n1].copy()
    for s in range(1, 2 * r + 1):
        fn(out, p[:, s:s + n1], out=out)
    return out


def _close(a, r):
    """dark marks narrower than 2r taken out (the lightest within r, then the darkest of those within r)"""
    return _ext(_ext(a, r, np.maximum), r, np.minimum)


def _open(a, r):
    """light marks narrower than 2r taken out"""
    return _ext(_ext(a, r, np.minimum), r, np.maximum)


def ink_mask(sub, r=32):
    """a piece of the print's inks, each judged against the paper right round it (white paper, paper tinged red, or straw, shaded as it
    is): the paper's own light (dark strokes and light cords narrower than 2r taken out), its redness and its green the same way; the
    dark ink well under the paper's light (the more so the coarser the paper's grain: straw's woven rows are dark between), the red
    well redder than the paper and its green well under the paper's; the flowers' and the pine's green and yellow never ink; and what's
    well lighter than the paper (a cord over it)"""
    L = sub.mean(-1)
    q, g = sub[..., 0] - sub[..., 1], sub[..., 1]
    leafy = leafy_of(sub)
    level = blur(_open(_close(L, r), r), 3)
    grain = float(np.median(np.abs(L - blur(L, 2))))
    red = (q > blur(_open(q, r), 3) + 0.12) & (g < blur(_close(g, r), 3) - 0.12) & ~leafy
    dark = (L < level - 0.13 - 2.0 * max(0.0, grain - 0.015)) & ~leafy & ~red
    light = L > level + 0.08
    return red, dark, leafy, light


def erase(rgb, x0, y0, x1, y1, what="ink", grow=3, keep_rows=(), inks=None, tag="black", margin=24):
    """the print taken off a box: its ink found (`what`: "red", "dark", both ("ink"), or the whole box ("all")), grown a little over
    its soft edge, and the hole filled from what's round it in its own barrel's row: its colour a smooth membrane from the clean pixels
    round it (none of the other print's, nor the flowers', nor a cord's), then the grain laid back on: each row's own light or dark (the straw's woven
    rows and the paper's fibres run along the rows) and a fine noise as strong as the rows' own. `keep_rows`: rows (a thin cord across
    the print) where only the darkest ink and the red go; `inks`: the inks' own colours gathered (the red, and the dark as `tag`), for
    the new print"""
    H_, W_ = rgb.shape[:2]
    lo = (y0 // RH) * RH
    X0, Y0, X1, Y1 = max(0, x0 - margin), max(lo, y0 - margin), min(W_, x1 + margin), min(lo + RH, y1 + margin)
    reg = rgb[Y0:Y1, X0:X1]
    h, w = reg.shape[:2]
    red, dark, leafy, light = ink_mask(reg)
    L = reg.mean(-1)
    bx = np.zeros((h, w), bool)
    bx[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = True
    if what == "all":
        tgt = bx.copy()
    else:
        tgt = {"red": red, "dark": dark, "ink": red | dark}[what] & bx
        for ka, kb in keep_rows:
            ra, rb = max(0, ka - Y0), max(0, min(Y1, kb) - Y0)
            tgt[ra:rb] &= (L[ra:rb] < 0.3) | red[ra:rb]
        if inks is not None:
            if what in ("red", "ink"):
                inks.setdefault("red", []).append(reg[red & bx & ~dilate(~red, 2)])
            if what in ("dark", "ink"):
                inks.setdefault(tag, []).append(reg[dark & bx & ~dilate(~dark, 2)])
        tgt = dilate(tgt, grow) & dilate(bx, grow)
        if what != "red":
            tgt &= ~dilate(leafy, 2)          # (the flowers' and the pine's black outlines, on them, kept)
    if not tgt.any():
        return
    src = ~tgt & ~dilate(red | dark | leafy | light, 2)
    if src.sum() < 50:
        src = ~tgt
    base = harmonic(soft_mean(reg, src, 3), src)
    Lb = np.maximum(base.mean(-1), 0.03)
    hp = np.where(src, L - soft_mean(L, src, 3), 0.0)
    cnt = src.sum(1)
    row = np.where(cnt >= 12, hp.sum(1) / np.maximum(cnt, 1), 0.0).astype(np.float32)
    res = (hp - row[:, None])[src]
    amp = float(res.std()) if len(res) > 50 else 0.02
    grain = row[:, None] + fibre(h, w) * amp
    out = base * (1 + grain / Lb)[..., None]
    reg[tgt] = out[tgt]


SS = 2
FONT = "C:/Windows/Fonts/kaiu.ttf"            # (標楷體: a brush's regular hand, every character wanted, kana too)
GLYPH_EM = 640                                # (a character drawn this many pixels to its em, to be sampled from)
# (the middle of a character's em as the text object had it (align CENTER both ways), where the print's places were measured to: from
# blf's pen, in ems; measured on kana, which the font's program leaves as they are: ノ キ リ マ ツ all 0.5 and 0.301)
GLYPH_MID = (0.5, 0.301)
_glyphs = {}
_fonts = {}


def glyph(ch, font=FONT):
    """a character as the font draws it: how much of each pixel it covers (rows up), GLYPH_EM pixels to its em, cut to its ink, and where
    its em's middle is in that picture (x right, y up). kaiu (DFKai-SB) is one of the fonts FreeType calls tricky: its strokes are put in
    their places by the font's own program as it's drawn. Till item 1315 its characters were the text object's outlines (Blender's
    filled mesh of them), read without that program: strokes left out or out of place (瑞's 王 without its upright and its 山 without its
    middle, the owner's 「有一個字糊掉」; 地's upright lost, drawn in by hand; 一's stroke 0.04 of its em short, 口's sides apart). blf
    draws with FreeType, the program run"""
    key = (ch, font)
    if key in _glyphs:
        return _glyphs[key]
    if font not in _fonts:
        _fonts[font] = blf.load(font)
    fid, E = _fonts[font], GLYPH_EM
    n = 2 * E
    ib = imbuf.new((n, n))
    blf.size(fid, E)
    with blf.bind_imbuf(fid, ib):
        blf.color(fid, 1, 1, 1, 1)
        blf.position(fid, E / 2, E / 2, 0)
        blf.draw_buffer(fid, ch)
    path = os.path.join(bpy.app.tempdir, "komodaru_glyph.png")         # (this run's own, cleared as Blender quits)
    imbuf.write(ib, filepath=path)
    ib.free()
    img = bpy.data.images.load(path)
    cov = np.array(img.pixels[:], np.float32).reshape(n, n, 4)[..., 0]
    bpy.data.images.remove(img)
    ys, xs = np.nonzero(cov > 0.01)
    if not len(xs):
        _glyphs[key] = None
        return None
    y0, y1, x0, x1 = max(0, ys.min() - 2), min(n, ys.max() + 3), max(0, xs.min() - 2), min(n, xs.max() + 3)
    g = (cov[y0:y1, x0:x1].copy(), E / 2 + GLYPH_MID[0] * E - x0, E / 2 + GLYPH_MID[1] * E - y0)
    _glyphs[key] = g
    return g


def fill_glyph(mask, g, cx, cy, sx, sy):
    """a character (glyph()) filled into `mask` where it covers at least half of the pixel's middle (its picture's pixels between
    weighed), its em's middle at pixel (cx, cy), scaled `sx`, `sy` pixels an em (`sy` less than nothing: the mask's rows run down)"""
    if g is None:
        return
    cov, ex, ey = g
    h, w = cov.shape
    E = GLYPH_EM
    H_, W_ = mask.shape
    xa, xb = sorted((cx + (0 - ex) / E * sx, cx + (w - ex) / E * sx))
    ya, yb = sorted((cy + (0 - ey) / E * sy, cy + (h - ey) / E * sy))
    c0, c1 = max(0, int(math.floor(xa))), min(W_ - 1, int(math.ceil(xb)))
    r0, r1 = max(0, int(math.floor(ya))), min(H_ - 1, int(math.ceil(yb)))
    if c1 < c0 or r1 < r0:
        return
    gy, gx = np.mgrid[r0:r1 + 1, c0:c1 + 1].astype(np.float64) + 0.5
    bx = ex + (gx - cx) / sx * E - 0.5
    by = ey + (gy - cy) / sy * E - 0.5
    ix, iy = np.floor(bx).astype(np.int64), np.floor(by).astype(np.int64)
    fx, fy = bx - ix, by - iy

    def at(yy, xx):
        ok = (yy >= 0) & (yy < h) & (xx >= 0) & (xx < w)
        return np.where(ok, cov[np.clip(yy, 0, h - 1), np.clip(xx, 0, w - 1)], 0.0)
    v = (at(iy, ix) * (1 - fx) * (1 - fy) + at(iy, ix + 1) * fx * (1 - fy)
         + at(iy + 1, ix) * (1 - fx) * fy + at(iy + 1, ix + 1) * fx * fy)
    mask[r0:r1 + 1, c0:c1 + 1] |= v >= 0.5


def fatten(m, rx, ry):
    """thickened as a broad brush writes: an ellipse `rx` by `ry` (pixels of the mask) stamped along every stroke"""
    if rx < 1 and ry < 1:
        return m
    out = m.copy()
    for dy in range(-ry, ry + 1):
        for dx in range(-rx, rx + 1):
            if (dx / max(rx, 1)) ** 2 + (dy / max(ry, 1)) ** 2 <= 1:
                out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out


class Ink:
    """the new print over the sides' picture (as its file runs: x right, y down), in its pixels; a character `w` pixels across, its
    height ASPECT of that (square on the barrel)"""

    def __init__(self):
        self.layers = []

    def _canvas(self, x0, y0, x1, y1):
        x0, y0, x1, y1 = int(math.floor(x0)), int(math.floor(y0)), int(math.ceil(x1)), int(math.ceil(y1))
        return x0, y0, np.zeros(((y1 - y0) * SS, (x1 - x0) * SS), bool)

    def text(self, chars, x, y, w, colour, vertical=True, gap=1.0, bold=0.0, font=FONT, tall=1.0):
        """`chars` from (x, y) (its first character's middle), down if `vertical`, else to the right; `bold`: a brush's thickening, as a
        share of `w`; `tall`: drawn that much taller than square"""
        sx, sy = w, w * ASPECT * tall
        cs = [(x, y + i * sy * gap) if vertical else (x + i * sx * gap, y) for i in range(len(chars))]
        pad = 0.8 * max(sx, sy) + 4
        ox, oy, m = self._canvas(min(c[0] for c in cs) - pad, min(c[1] for c in cs) - pad,
                                 max(c[0] for c in cs) + pad, max(c[1] for c in cs) + pad)
        for (cx, cy), ch in zip(cs, chars):
            if ch != " ":
                fill_glyph(m, glyph(ch, font), (cx - ox) * SS, (cy - oy) * SS, sx * SS, -sy * SS)
        if bold:
            m = fatten(m, int(round(sx * SS * bold)), int(round(sy * SS * bold * 0.7)))
        self.layers.append((ox, oy, m, colour))

    def shape(self, x0, y0, x1, y1, fn, colour):
        """a shape over a box, from a function of (x, y) in the picture's pixels (boolean)"""
        ox, oy, m = self._canvas(x0, y0, x1, y1)
        yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]].astype(np.float32)
        m[:] = fn(ox + (xx + 0.5) / SS, oy + (yy + 0.5) / SS)
        self.layers.append((ox, oy, m, colour))

    def ring(self, x, y, rw, line, colour):
        """a round seal's ring, `rw` pixels across its middle, its line `line` of that"""
        def fn(px, py):
            d = np.sqrt(((px - x) / rw) ** 2 + ((py - y) / (rw * ASPECT)) ** 2)
            return np.abs(d - 1) < line
        self.shape(x - rw * 1.2, y - rw * 1.2, x + rw * 1.2, y + rw * 1.2, fn, colour)

    def frame(self, x0, y0, x1, y1, line, colour):
        """a square frame, its line `line` pixels across (its height's ASPECT of that)"""
        ly = line * ASPECT

        def fn(px, py):
            inside = (px > x0) & (px < x1) & (py > y0) & (py < y1)
            core = (px > x0 + line) & (px < x1 - line) & (py > y0 + ly) & (py < y1 - ly)
            return inside & ~core
        self.shape(x0 - 2, y0 - 2, x1 + 2, y1 + 2, fn, colour)

    def onto(self, rgb):
        """laid on flat (item 1296: no longer the straw's grain in it), each ink one colour, its edges a pixel soft"""
        H_, W_ = rgb.shape[:2]
        for ox, oy, m, colour in self.layers:
            h, w = m.shape[0] // SS, m.shape[1] // SS
            cov = m.reshape(h, SS, w, SS).mean(axis=(1, 3)).astype(np.float32)
            y0, x0, y1, x1 = max(0, oy), max(0, ox), min(H_, oy + h), min(W_, ox + w)
            c = cov[y0 - oy:y1 - oy, x0 - ox:x1 - ox][..., None]
            sl = (slice(y0, y1), slice(x0, x1))
            rgb[sl] = rgb[sl] * (1 - c) + np.asarray(colour, np.float32)[None, None, :] * c


# ---- what's mended where, in the sides' picture's pixels (as its file runs: rows down; barrel 2's row 0-512, 1's 512-1024, 0's 1024-1536)
# (where the scan had nothing, or a smear: (a box; all of it replaced, or only what wasn't baked; taken from dx, dy away; and the patch's
# options: `mirror`, `ref`, as patch()'s))
FILLS = [
    # (barrel 1's back, turned to barrel 0 in the scan, never seen: a smear and nothing; barrel 2's straw at the same height, the second
    # half turned left for right; then the left of its third rope from barrel 2's, there at the same place)
    ((655, 512, 905, 1024), True, -290, -512, {"ref": (330, 600, 600, 950)}),
    ((905, 512, 1128, 1024), True, 0, -512, {"mirror": 1520, "ref": (330, 600, 600, 950)}),
    ((1128, 512, 1190, 1024), False, 0, -512, {}),
    # (barrel 0's shoulder at its back, where barrel 1 and the one on top stood: barrel 2's at the same height)
    ((0, 1024, 262, 1110), False, 0, -1024, {"ref": (20, 1110, 250, 1172)}),
    ((690, 1050, 960, 1140), False, 60, -1024, {"ref": (720, 1140, 960, 1178)}),
    # (holes on its knotted rope and by its third rope: the same rope from below and above)
    ((545, 1222, 690, 1335), False, 0, 100, {}),
    ((995, 1370, 1105, 1445), False, 0, -70, {}),
    # (its right side, where it stood against barrel 1: barrel 1's own right side, its rope just past the label)
    ((1928, 1024, 2048, 1536), True, -25, -512, {}),
    # (barrel 2's foot under its label, sat in the scan's hollow: barrel 1's foot there)
    ((1150, 455, 1800, 512), False, 0, 512, {"ref": (1200, 446, 1780, 470)}),
]
# (the brewers' print taken off: (box, which ink, rows a thin cord crosses, whose ink it is (gathered for the new print)))
ERASE = [
    # (barrel 2: its red verse, its round seal (the brewer's name), its red seal of the place, the brushed name; on its right side
    # across the picture's seam, the brewer's name and its place in a frame)
    ((1185, 105, 1325, 270), "ink", (), "black"),
    ((1200, 268, 1352, 404), "ink", (), "black"),
    ((1785, 130, 1895, 352), "red", (), "black"),
    ((1350, 70, 1762, 402), "dark", ((76, 94),), "black"),
    ((1975, 160, 2048, 420), "ink", (), "black"),
    ((0, 165, 108, 420), "ink", (), "black"),
    # (barrel 1: the name's three characters in their frame's squares (the frame kept), its red seal, the brewer's line beside it in grey,
    # and the brewer's name and address on its back)
    ((1379, 667, 1544, 800), "dark", ((650, 674),), "black"),
    ((1555, 667, 1717, 800), "dark", ((650, 674),), "black"),
    ((1555, 812, 1717, 944), "dark", (), "black"),
    ((1405, 830, 1515, 935), "red", (), "black"),
    ((1218, 668, 1284, 966), "dark", ((650, 674),), "grey"),
    ((0, 650, 205, 935), "dark", (), "brown"),
    # (its back's second handle, the first's turned left for right by its fill: two side by side looked like a face)
    ((975, 738, 1092, 812), "all", (), None),
    # (barrel 0: its red verse, its seal (the brewer's name), the name and its reading, its red line of the place; on its back, the seal
    # and the line by it, and the brand's big round seal)
    ((1195, 1160, 1342, 1330), "red", (), "black"),
    ((1218, 1330, 1350, 1468), "ink", (), "black"),
    ((1485, 1140, 1664, 1462), "ink", ((1172, 1208),), "black"),
    ((1843, 1160, 1900, 1405), "red", (), "black"),
    ((0, 1160, 215, 1382), "dark", (), "brown"),
    ((785, 1135, 1070, 1405), "ink", (), "brown"),
]


def print_names(ink, col):
    """our own made-up print in the places the brewers' was, in the scan's inks (`col`: "black", "red", "grey"), laid out as theirs was"""
    black, red, grey = col["black"], col["red"], col["grey"]
    # (barrel 2, 八雲泉: 八雲 down the right where its first two characters were, 泉 big at the lower left where its third was; a red verse
    # (百藥之長, "the best of all medicines"), a round seal 謹醸 and a tall one 吟醸清酒 where theirs were)
    ink.text("八雲", 1660, 152, 136, black, bold=0.025)
    ink.text("泉", 1475, 300, 215, black, bold=0.025)
    ink.text("百藥", 1289, 136, 36, red, gap=1.05, bold=0.03)
    ink.text("之長", 1233, 172, 42, red, gap=1.05, bold=0.03)
    ink.ring(1278, 334, 63, 0.08, red)
    ink.text("謹醸", 1278, 313, 46, red, bold=0.02)
    ink.frame(1792, 146, 1852, 336, 4, red)
    ink.text("吟醸清酒", 1822, 172, 40, red, gap=1.1, bold=0.02)
    # (barrel 1, 瑞雲錦: 瑞 雲 down the right of the frame, 錦 at the top left, a small red seal 瑞雲之印 under it; a line in grey down
    # the left)
    ink.text("瑞雲", 1636, 734, 122, black, gap=1.33, bold=0.03)
    ink.text("錦", 1461, 734, 122, black, bold=0.03)
    ink.frame(1420, 842, 1502, 930, 3.5, red)
    ink.text("瑞雲", 1481, 864, 30, red, gap=1.12, bold=0.02)
    ink.text("之印", 1442, 864, 30, red, gap=1.12, bold=0.02)
    ink.text("伝統手造り純米酒", 1251, 688, 33, grey, gap=1.08, bold=0.02)
    # (barrel 0, 霧ノ松: down the middle between the chrysanthemums, its reading in red under it; a red verse, a round seal 特撰, a red line
    # down the right)
    ink.text("霧", 1578, 1226, 124, black, bold=0.025)
    ink.text("ノ", 1578, 1312, 74, black, bold=0.03)
    ink.text("松", 1578, 1398, 124, black, bold=0.025)
    ink.text("キリノマツ", 1530, 1468, 26, red, vertical=False, bold=0.02)
    ink.text("霧深き", 1281, 1182, 27, red, gap=1.05, bold=0.02)
    ink.text("山の松に", 1252, 1182, 27, red, gap=1.05, bold=0.02)
    ink.text("酒香る", 1222, 1182, 27, red, gap=1.05, bold=0.02)
    ink.ring(1284, 1399, 56, 0.08, black)
    ink.text("特撰", 1284, 1380, 40, black, bold=0.02)
    ink.text("雪国に酒あり", 1871, 1186, 38, red, gap=1.06, bold=0.02)


def print_kept(ink, col):
    """the scan's own small print that's kept, drawn again crisp where it was (the scan's was soft and grainy, and the paper under it is
    painted flat now): 登録商標 over each label (barrel 2's in red, barrel 1's either side of its pine in brown, barrel 0's black), 地酒
    down barrel 1's right in brown, the frame of its name's four squares, and on barrel 2's back 芳醇清酒 and 三六立詰 by it, a line
    between, in a frame with round corners"""
    black, red, brown = col["black"], col["red"], col["grey"]
    for ch, x in zip("登録商標", (1421, 1489, 1587, 1650)):
        ink.text(ch, x, 50, 48, red, tall=0.8, bold=0.02)
    for ch, x in zip("登録商標", (1228, 1291, 1798, 1854)):
        ink.text(ch, x, 601, 46, brown, tall=0.9, bold=0.02)
    ink.text("地酒", 1822, 710, 80, brown, gap=1.3, tall=1.1, bold=0.04)
    ink.frame(1372, 657, 1725, 957, 5, black)
    ink.shape(1544, 657, 1554, 957, lambda px, py: np.abs(px - 1549) < 2.5, black)
    ink.shape(1372, 803, 1725, 813, lambda px, py: np.abs(py - 808) < 2.5 * ASPECT, black)
    for ch, x in zip("登録商標", (1491, 1554, 1617, 1676)):
        ink.text(ch, x, 1100, 46, black, tall=0.93, bold=0.02)
    ink.text("芳醇清酒", 1029, 202, 50, black, gap=47 / (50 * ASPECT), bold=0.03)
    ink.text("三六立詰", 958, 265, 30, black, gap=30 / (30 * ASPECT), bold=0.03)
    ink.shape(984, 188, 993, 362, lambda px, py: np.abs(px - 988.5) < 1.75, black)

    def rounded(px, py, x0=924, y0=171, x1=1082, y1=378, rad=16.0, line=4.5):
        qx = np.abs(px - (x0 + x1) / 2) - ((x1 - x0) / 2 - rad)
        qy = (np.abs(py - (y0 + y1) / 2) - (y1 - y0) / 2) / ASPECT + rad
        sd = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - rad
        return (sd < 0) & (sd > -line)
    ink.shape(920, 167, 1086, 382, rounded, black)


# =====================================================================
# The cartoon (item 1296): the sides' picture and the lid's painted again, flat, from the mended scan's colours, its pine and
# chrysanthemums, and its print's places (see the head of this file)
# =====================================================================
NROW = 22                          # (the mat's rows up a barrel, each bound by a line across)
VF, VS = 0.045, 0.95               # (its straw gathered under its foot below VF, rolled over its shoulder above VS: shares of its height)
PAPER_LO = 0.075                   # (the label's paper from here up to the roll)
PAPER = (1.0, 1.0, 1.0)            # (its colour: white, as white as the picture goes (item 1315, the owner's 「這要全白」: the scan's cream,
#                                    made lighter, had been taken); in the shop's warm light it comes out as a white card hung there does)
WHITE = (1.0, 1.0, 1.0)            # (item 1324, the owner's 「清酒這模型要全白，不要褐色」, his 「這要全白」 again: the straw, the ropes, the lid and
#                                    the cards white too, as the labels' paper (item 1315 had made the labels alone white, the straw and
#                                    ropes left the scan's tan); their rows, straws, twists and pleats in the lines painted over it and the
#                                    normal map, its print black (no brown ink: col's "black" and "grey" each a grey as dark as it was)
#                                    (item 1375: but for its ropes, light brown again, the owner's 「唯獨繩子是淡褐色」: toon_colours)
NORMAL = 2.5                       # (the normal maps' strength over the painting's heights)
# (the scan's own pictures on the labels, kept: (box as the picture's file runs, rows where only its greens are taken: a chrysanthemum's
# top, where the scan's cord lay over its bud and stem (ours a little higher, over the bud: its stem goes up behind ours)))
ART = (
    ((1338, 557, 1776, 650), ()),
    ((1325, 1120, 1550, 1450), (1120, 1215)),
    ((1610, 1122, 1840, 1450), (1122, 1215)),
)


def hsh(a, s):
    """a number in [0, 1) for each of `a`, the same every run"""
    return (np.sin(a * 12.9898 + s * 78.233) * 43758.5453) % 1.0


def line_cov(d, w):
    """how much of a pixel a line `w` px across covers, `d` px from its middle"""
    return np.clip(w / 2 + 0.5 - np.abs(d), 0, 1)


def soft1(a):
    """a pixel soft (a 3 by 3 box)"""
    return _box1(_box1(a, 1, 0), 1, 1)


def lift(c, light, vivid):
    """a colour's hue kept, made `light` (its mean) and `vivid` times as far from its grey"""
    c = np.asarray(c, np.float32)
    m = float(c.mean())
    return np.clip(light + (c - m) * (light / m) * vivid, 0, 1).astype(np.float32)


def toon_colours(S):
    """the cartoon's flat colours: its straw (each barrel's), the labels' paper (PAPER), its rope's. The straw white since item 1324
    (WHITE), as the paper; the rope the scan's own (the middle of its lighter strands), its hue kept, lighter and a little more vivid:
    white from item 1324, light brown again since item 1375 (the owner's 「唯獨繩子是淡褐色」). The straw the scan's too till item 1324,
    each the middle of the scan's own (its shadows and glints left out): still worked out, and printed, to compare"""
    straw = []
    X = np.arange(SW)[None, :]
    vp = (RH - np.arange(RH) - 0.5)[:, None]
    for k in range(3):
        b = 2 - k
        sub = S[b * RH:(b + 1) * RH]
        xa, xb = ROPES[k][2] * SW, ROPES[k][3] * SW
        near = np.zeros((RH, SW), bool)
        for u in ROPES[k]:
            near |= np.abs(((X - u * SW + SW / 2) % SW) - SW / 2) < 40
        near |= np.abs(vp - BANDS[k] * RH) < 14
        body = (vp > 0.12 * RH) & (vp < 0.88 * RH)
        st = sub[~near & body & ((X < xa - 40) | (X > xb + 40))]
        L = st.mean(-1)
        lo, hi = np.percentile(L, (35, 75))
        straw.append(np.median(st[(L >= lo) & (L <= hi)], 0))
    straw = np.array(straw, np.float32)
    sm = straw.mean(0)
    # (the three the scan's one straw (its barrels' differ by how they were lit), each a shade apart)
    straw = np.array([lift(sm, 0.62 * (float(s.mean()) / float(sm.mean())) ** 0.2, 1.25) for s in straw])
    rp = []
    for k in range(3):
        b = 2 - k
        for u in ROPES[k]:
            x = int(u * SW)
            rp.append(S[b * RH + int(RH * 0.3):b * RH + int(RH * 0.7), max(0, x - 8):x + 8].reshape(-1, 3))
    rp = np.concatenate(rp)
    lum = rp.mean(-1)
    rope = np.median(rp[lum >= np.percentile(lum, 70)], 0)
    print("SCAN_TONES", [[round(float(c), 3) for c in s] for s in straw], [round(float(c), 3) for c in lift(rope, 0.8, 1.3)])
    # (item 1324: the straw white as the paper, the scan's tones above printed to compare; item 1375: the ropes the scan's own again)
    return np.array([WHITE] * 3, np.float32), np.asarray(PAPER, np.float32), lift(rope, 0.8, 1.3)


def median3(a):
    """each pixel the middle of the 3 by 3 round it (each channel alone)"""
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode="edge")
    return np.median(np.stack([p[dy:dy + a.shape[0], dx:dx + a.shape[1]] for dy in range(3) for dx in range(3)]), 0)


def kept_art(S, out, box, greens):
    """the scan's own picture in `box` (the pine, a chrysanthemum) kept, cleaned, over `out`: its grain smoothed (each pixel the middle of
    those round it), its light made even (over the scan's paper's own (grey, not dark), blurred: a shadowed leaf the same green as a lit
    one, shadowed paper paper), a little more vivid; laid on where it isn't paper (grey and light), its edge a pixel soft, the paper left
    as painted. `greens`: rows (as the file runs) where only its greens are taken"""
    x0, y0, x1, y1 = box
    sub = median3(S[y0:y1, x0:x1])
    L = sub.mean(-1)
    grey = sub.max(-1) - sub.min(-1) < 0.1
    pm = (grey & (L > np.median(L[grey]) - 0.12)).astype(np.float32)
    wt = blur(pm, 20)
    ref = np.median(sub[pm > 0], 0)
    level = np.stack([blur(sub[..., c] * pm, 20) for c in range(3)], -1) / np.maximum(wt, 1e-4)[..., None]
    level = mix(np.broadcast_to(ref, sub.shape), level, smooth(0.01, 0.05, wt))
    sub = np.clip(sub / np.maximum(level, 0.05) * 0.86, 0, 1)
    L = sub.mean(-1)
    ch = sub.max(-1) - sub.min(-1)
    a = np.maximum(smooth(0.14, 0.22, ch), smooth(0.55, 0.42, L))
    if greens:
        r0, r1 = greens[0] - y0, greens[1] - y0
        s = sub[r0:r1]
        a[r0:r1] *= smooth(0.04, 0.1, s[..., 1] - np.maximum(s[..., 0], s[..., 2]))
    a = smooth(0.3, 0.7, soft1(a))
    col = np.clip(L[..., None] + (sub - L[..., None]) * 1.25, 0, 1)
    o = out[y0:y1, x0:x1]
    o[:] = mix(o, col, a)


def straw_band(vp, X, base, seed):
    """a barrel's straw mat, flat: its rows, each bound by a darker line across, the straws standing in each as short upright strokes;
    gathered a shade darker under its foot (close upright strokes, a line where it turns under), rolled over at its head (a shade lighter,
    its straw slanting round it, a line under the roll); and its heights (a groove along each line, the roll's round)"""
    P = RH / NROW
    f = vp / P
    i = np.floor(f)
    fr = f - i
    d = np.minimum(fr, 1 - fr) * P
    col = np.broadcast_to(np.asarray(base, np.float32), vp.shape + (3,))
    sp = 10.0 + 4.0 * hsh(i, seed + 1)
    ph = sp * hsh(i, seed + 2)
    j = np.floor((X - ph) / sp)
    jit = (hsh(j + i * 131.0, seed + 3) - 0.5) * sp * 0.5
    dx = X - ph - (j + 0.5) * sp - jit
    half = 0.22 + 0.18 * hsh(j * 7.0 + i, seed + 4)
    tick = line_cov(dx, 1.3) * smooth(half * P + 0.6, half * P - 0.6, np.abs(fr - 0.5) * P)
    col = col * (1 - 0.08 * tick)[..., None]
    col = col * (1 - 0.18 * line_cov(d, 2.0))[..., None]
    h = 0.6 - 0.6 * np.exp(-(d / 2.4) ** 2)
    VFp, VSp = VF * RH, VS * RH
    fs = 6.0
    fj = np.floor(X / fs)
    fdx = X - (fj + 0.5) * fs - (hsh(fj, seed + 5) - 0.5) * 2.0
    fcol = np.asarray(base, np.float32)[None, None, :] * (0.88 * (1 - 0.1 * line_cov(fdx, 1.4)))[..., None]
    foot = smooth(VFp + 0.6, VFp - 0.6, vp)
    col = mix(col, fcol, foot)
    col = col * (1 - 0.25 * line_cov(vp - VFp, 2.2))[..., None]
    col = col * (1 - 0.18 * smooth(3.0, 0.0, vp))[..., None]
    h = h * (1 - foot) + 0.3 * foot
    sd = ((X + (vp - VSp) * 0.9) % 12.0) - 6.0
    rcol = np.asarray(base, np.float32)[None, None, :] * (1.05 * (1 - 0.1 * line_cov(sd, 1.4)))[..., None]
    roll = smooth(VSp - 0.6, VSp + 0.6, vp)
    col = mix(col, rcol, roll)
    col = col * (1 - 0.25 * line_cov(vp - VSp, 2.2))[..., None]
    h = h * (1 - roll) + roll * (0.6 + 0.7 * np.sin(np.clip((vp - VSp) / (RH - VSp), 0, 1) * math.pi))
    return col, h, d


def rope_on(col, h, along, across, half, pitch, slant, hi, mid, edge):
    """a twisted rope over `col` where |across| < `half` px: its strands slanting across it, each lit on one half, a dark line between
    them and along its edges; and its heights (its round and each strand's)"""
    a = np.abs(across)
    on = np.clip(half + 0.5 - a, 0, 1)
    k_ = pitch / math.sqrt(1 + slant * slant)
    ph = (along + across * slant) / pitch
    fr = ph - np.floor(ph)
    lit = 1 - smooth(0.5 - 0.6 / k_, 0.5 + 0.6 / k_, fr)
    rc = mix(mid, hi, lit)
    rc = rc * (1 - 0.38 * line_cov(np.minimum(fr, 1 - fr) * k_, 1.6))[..., None]
    rc = mix(rc, edge, 0.85 * line_cov(half - a - 0.8, 1.6))
    col[:] = mix(col, rc, on)
    hr = 0.9 * np.sqrt(np.clip(1 - (a / half) ** 2, 0, 1)) + 0.3 * np.sin(fr * math.pi)
    h[:] = h * (1 - on) + (1.0 + hr) * on


def paint_sides(S, ink, straw, paper, rope_hi):
    """the sides' picture painted again (as its file runs: rows down; barrel 2's row at the top): each barrel's straw, its label's paper
    between its third and fourth ropes (from a little over its foot up to the roll; one white all over, the straw's rows not through it:
    item 1315), the scan's pine and chrysanthemums on it, the print over that (`ink`: ours and the scan's kept), then its thin cord round
    it, its four thick ropes up it and the cord's knot; and its heights for the normal map (the label flat)"""
    out = np.zeros((3 * RH, SW, 3), np.float32)
    hgt = np.zeros((3 * RH, SW), np.float32)
    X = np.broadcast_to((np.arange(SW, dtype=np.float32) + 0.5)[None, :], (RH, SW))
    vp = np.broadcast_to((RH - np.arange(RH, dtype=np.float32) - 0.5)[:, None], (RH, SW))
    for k in range(3):
        b = 2 - k
        col, h, _ = straw_band(vp, X, straw[k], 10 * k)
        xa, xb = ROPES[k][2] * SW, ROPES[k][3] * SW
        lo, top = PAPER_LO * RH, VS * RH
        across = smooth(xa - 0.6, xa + 0.6, X) * smooth(xb + 0.6, xb - 0.6, X)
        pan = across * smooth(lo - 0.6, lo + 0.6, vp) * smooth(top + 0.6, top - 0.6, vp)
        col = mix(col, paper, pan)
        col = col * (1 - 0.2 * line_cov(vp - lo, 1.8) * across)[..., None]
        out[b * RH:(b + 1) * RH] = col
        hgt[b * RH:(b + 1) * RH] = h * (1 - pan)
    for box, greens in ART:
        kept_art(S, out, box, greens)
    ink.onto(out)
    hi = np.asarray(rope_hi, np.float32)
    mid, edge = hi * 0.84, hi * 0.55
    for k in range(3):
        b = 2 - k
        col, h = out[b * RH:(b + 1) * RH], hgt[b * RH:(b + 1) * RH]
        vc = BANDS[k] * RH
        rope_on(col, h, X, vp - vc, BAND_R / HT * RH, 11.0, -0.9, hi, mid, edge)
        for u in ROPES[k]:
            rope_on(col, h, vp, ((X - u * SW + SW / 2) % SW) - SW / 2, ROPE_R / (2 * math.pi * R) * SW, 20.0, 0.9, hi, mid, edge)
        # (the cord's knot on its second thick rope: a bound bundle, two turns round it)
        ex = ((X - ROPES[k][KNOT] * SW + SW / 2) % SW) - SW / 2
        dd = np.sqrt((ex / 19.0) ** 2 + ((vp - vc) / 13.0) ** 2)
        on = np.clip((1 - dd) * 13.0 + 0.5, 0, 1)
        kc = mix(np.broadcast_to(mid, col.shape), hi, smooth(0.7, 0.2, dd))
        kc = kc * (1 - 0.4 * (line_cov(ex - 6.0, 1.6) + line_cov(ex + 6.0, 1.6)))[..., None]
        kc = mix(kc, edge, 0.85 * np.clip((dd - 0.88) * 13.0 + 0.5, 0, 1))
        col[:] = mix(col, kc, on)
        h[:] = h * (1 - on) + on * (1.6 + 0.6 * np.sqrt(np.clip(1 - dd ** 2, 0, 1)))
    return out, hgt


def paint_lid(straw):
    """the lids' picture painted again (as its file runs, the barrel's +y up it): a mat across the middle, its rows straight; the straw
    pleated round it out to the rim, a ring between; the rim rolled; and its heights. Item 1375 (the owner, 2026-12-09, with a picture of
    the top one's lid: 「那一圈綁得很像星星、繩子的模型應延伸到上方，比較一致」): the thin cord that was laced in and out round the
    pleats taken off (fourteen times round, its points a star), and the thick ropes no longer painted crossing over it: they go on over
    each lid themselves (barrel()), each lid its own barrel's way"""
    n = LN
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) + 0.5
    px, py = xx - n / 2, n / 2 - yy
    rr = np.hypot(px, py) / (n / 2)
    th = np.arctan2(py, px)
    base = np.asarray(straw, np.float32) * 1.03
    P = 20.0
    fr = yy / P - np.floor(yy / P)
    d = np.minimum(fr, 1 - fr) * P
    mat = base[None, None, :] * (1 - 0.18 * line_cov(d, 2.0))[..., None]
    hm = 0.6 - 0.6 * np.exp(-(d / 2.4) ** 2)
    NP = 40
    fa = (th / (2 * math.pi) + 1.0) * NP
    fra = fa - np.floor(fa)
    da = np.minimum(fra, 1 - fra) * (2 * math.pi / NP) * rr * (n / 2)
    plt = base[None, None, :] * np.where(np.floor(fa) % 2 == 0, 1.0, 0.96)[..., None].astype(np.float32)
    plt = plt * (1 - 0.18 * line_cov(da, 2.0))[..., None]
    hp = 0.6 - 0.6 * np.exp(-(da / 2.4) ** 2)
    RI = 0.6
    inner = smooth(RI + 0.6 / 256, RI - 0.6 / 256, rr)
    col = mix(plt, mat, inner)
    h = hp * (1 - inner) + hm * inner
    col = col * (1 - 0.25 * line_cov((rr - RI) * (n / 2), 2.2))[..., None]
    RO = 0.95
    sd = ((th * (n / 2) + (rr - RO) * (n / 2) * 0.9) % 12.0) - 6.0
    rcol = base[None, None, :] / 1.03 * 1.05 * (1 - 0.1 * line_cov(sd, 1.4))[..., None]
    rim = smooth(RO - 0.6 / 256, RO + 0.6 / 256, rr)
    col = mix(col, rcol, rim)
    col = col * (1 - 0.25 * line_cov((rr - RO) * (n / 2), 2.2))[..., None]
    h = h * (1 - rim) + rim * 0.8
    return col, h


def mend(side):
    """the baked picture mended, then all painted again from it as a cartoon (see the head of this file): the sides' and the lid's colour
    and normal maps (rows up), and the rope's two tones (for the cards)"""
    S = side[::-1, :, :3].copy()
    known = side[::-1, :, 3] > 0.5
    print("UNBAKED_SIDE", int((~known).sum()))
    for place, whole, dx, dy, opts in FILLS:
        m = box_mask(S.shape[:2], *place)
        patch(S, m if whole else (m & ~known), dx, dy, **opts)
        known |= m
    # (what's left: small, filled in from round it, a barrel's row at a time)
    for k in range(3):
        sl = slice(k * RH, (k + 1) * RH)
        S[sl] = grow_fill(S[sl], known[sl])
    inks = {}
    for (x0, y0, x1, y1), what, keep, tag in ERASE:
        erase(S, x0, y0, x1, y1, what, keep_rows=keep, inks=inks, tag=tag)
    col = {}
    for nm, dflt in (("black", (0.12, 0.1, 0.09)), ("red", (0.62, 0.14, 0.1)), ("grey", (0.4, 0.36, 0.32))):
        px = np.concatenate(inks[nm]) if inks.get(nm) else np.zeros((0, 3), np.float32)
        col[nm] = tuple(float(c) for c in np.median(px, 0)) if len(px) > 50 else dflt
        print("INK", nm, len(px), [round(c, 3) for c in col[nm]])
    # (item 1324, the owner's 「不要褐色」: the scan's black (a warm one) and its brown print (地酒, 伝統手造り純米酒, barrel 1's 登録商標) each a
    # neutral grey as dark as it was; the red seals kept red)
    for nm in ("black", "grey"):
        g = sum(col[nm]) / 3
        col[nm] = (g, g, g)
    print("INK_NEUTRAL", {nm: [round(c, 3) for c in col[nm]] for nm in col})
    straw, paper, rope_hi = toon_colours(S)
    print("TOON_COLOURS", [[round(float(c), 3) for c in s] for s in straw], [round(float(c), 3) for c in paper],
          [round(float(c), 3) for c in rope_hi])
    ink = Ink()
    print_names(ink, col)
    print_kept(ink, col)
    side_t, side_h = paint_sides(S, ink, straw, paper, rope_hi)
    lid_t, lid_h = paint_lid(straw.mean(0))
    if BAKED:
        image_out(side_t, os.path.join(BAKED, "side_done.png"))
        image_out(lid_t, os.path.join(BAKED, "lid_done.png"))
    side_col = np.clip(side_t[::-1], 0, 1).astype(np.float32)
    lid_col = np.clip(lid_t[::-1], 0, 1).astype(np.float32)
    side_nrm = to_normal(blur(side_h, 1)[::-1], NORMAL).astype(np.float32)
    lid_nrm = to_normal(blur(lid_h, 1)[::-1], NORMAL).astype(np.float32)
    return side_col, side_nrm, lid_col, lid_nrm, (rope_hi * 0.84, rope_hi)


def image_out(rgb, path):
    """a picture (rows down) saved as a PNG, to look at"""
    h, w = rgb.shape[:2]
    img = bpy.data.images.new("look", w, h)
    px = np.concatenate([np.clip(rgb[::-1], 0, 1), np.ones((h, w, 1), np.float32)], -1)
    img.pixels.foreach_set(px.astype(np.float32).ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


# =====================================================================
# The model
# =====================================================================
parts = []
KEY = {}


def fin(o, key, smooth_=True):
    for p in o.data.polygons:
        p.use_smooth = smooth_
    KEY[o.name] = key
    parts.append(o)
    return o


def mesh_obj(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def barrel(at, turn, k):
    """one komodaru at `at` (its foot's middle), turned `turn` about z; row k of the sides' picture"""
    start = len(parts)
    v0, v1 = (k * RH + 1) / (3 * RH), ((k + 1) * RH - 1) / (3 * RH)
    # (the body: its rings up its profile; its row of the sides' picture round it once)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = [[bm.verts.new((math.cos(2 * math.pi * i / NA) * R * rr, math.sin(2 * math.pi * i / NA) * R * rr, t * HT)) for i in range(NA)]
             for t, rr in PROFILE]
    for j in range(len(PROFILE) - 1):
        for i in range(NA):
            i2 = (i + 1) % NA
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            u0, u1 = i / NA, (i + 1) / NA
            va, vb = v0 + (v1 - v0) * PROFILE[j][0], v0 + (v1 - v0) * PROFILE[j + 1][0]
            for l, uvq in zip(f.loops, ((u0, va), (u1, va), (u1, vb), (u0, vb))):
                l[uvl].uv = uvq
    for f in ladder_fill(bm, rings[0][::-1]):
        for l in f.loops:
            l[uvl].uv = (0.5, v0 + 0.01)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    fin(mesh_obj(f"KomoBody{k}", bm), "straw")
    # (the lid: a low dome in from the shoulder, laddered across its top; its picture laid on from above)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rt = R * PROFILE[-1][1]
    rim = [bm.verts.new((math.cos(2 * math.pi * i / NA) * rt, math.sin(2 * math.pi * i / NA) * rt, HT)) for i in range(NA)]
    lid = [rim] + [[bm.verts.new((v.co.x * fr, v.co.y * fr, HT + up)) for v in rim] for fr, up in DOME]
    faces = []
    for a_, b_ in zip(lid, lid[1:]):
        for i in range(NA):
            i2 = (i + 1) % NA
            faces.append(bm.faces.new((a_[i], a_[i2], b_[i2], b_[i])))
    faces += ladder_fill(bm, lid[-1])
    for f in faces:
        for l in f.loops:
            co = l.vert.co
            l[uvl].uv = (0.5 + co.x / rt * 0.5, 0.5 + co.y / rt * 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    lid_tree = BVHTree.FromBMesh(bm)          # (to lay the ropes over it on its own faces)
    fin(mesh_obj(f"KomoLid{k}", bm), "lid")
    # (the ropes: half-rounds over the body, laid with the sides' own picture as the body is (round it and up it), so the scan's rope
    # painted there is what's on them)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()

    def rope(pts, ups, r, closed):
        """a half-round rope through `pts`, its round side toward `ups` (the surface's normal at each), radius r"""
        m_ = len(pts)
        rows = []
        for i in range(m_):
            a, b = pts[i - 1] if (closed or i) else pts[i], pts[(i + 1) % m_] if (closed or i < m_ - 1) else pts[i]
            t_ = (b - a).normalized()
            up = ups[i].normalized()
            side = t_.cross(up).normalized()
            up = side.cross(t_).normalized()
            rows.append([bm.verts.new(pts[i] + (side * math.cos(q) + up * math.sin(q)) * r)
                         for q in (math.radians(10), math.radians(62), math.radians(118), math.radians(170))])
        for i in range(m_ if closed else m_ - 1):
            j = (i + 1) % m_
            for q in range(3):
                f = bm.faces.new((rows[i][q], rows[j][q], rows[j][q + 1], rows[i][q + 1]))
                uvs = []
                for l in f.loops:
                    co = l.vert.co
                    uvs.append([(math.atan2(co.y, co.x) / (2 * math.pi)) % 1.0, v0 + (v1 - v0) * min(max(co.z / HT, 0.0), 1.0)])
                if max(p[0] for p in uvs) - min(p[0] for p in uvs) > 0.5:
                    for p in uvs:
                        if p[0] < 0.5:
                            p[0] += 1.0
                for l, p in zip(f.loops, uvs):
                    l[uvl].uv = p

    seg = 2 * math.pi / NA
    # (the thin ones round it at its vertices' angles, sunk a little so they sit on it)
    for tb in (BANDS[k],):
        o_, u_ = n_at(tb)
        rr = r_at(tb)
        angs = [seg * i for i in range(NA)]
        rope([Vector((math.cos(a) * (rr - o_ * 0.2 * BAND_R), math.sin(a) * (rr - o_ * 0.2 * BAND_R), tb * HT - u_ * 0.2 * BAND_R)) for a in angs],
             [Vector((math.cos(a) * o_, math.sin(a) * o_, u_)) for a in angs], BAND_R, True)
    # (the thick ones, on its faces (a face's chord in from the round between its corners): up it from its foot, over its shoulder, on
    # over the lid straight across it and down the far side, each two one rope (item 1375, the owner's 「繩子的模型應延伸到上方，比較一
    # 致」: they had ended at the lid's edge, sunk into it, their way over it only painted on the lid's picture): its second and fourth,
    # its first and third, as the scan's go; the two crossing on the lid, the second and fourth's over the other where they cross, lifted
    # a little (a fifth of the rope's round), that one pressed into the straw under it (three fifths): the one on top sits on them)
    QS = (math.radians(10), math.radians(62), math.radians(118), math.radians(170))

    def up_side(uc):
        """a thick rope's way up a side at u `uc`, its foot to the lid's edge: its points (sunk a little, to sit on it), the surface's
        normal at each, and where it comes over the lid's edge (x, y)"""
        a = 2 * math.pi * uc
        cs, sn = math.cos(a), math.sin(a)
        flat = math.cos(seg / 2) / math.cos(a - (math.floor(a / seg) + 0.5) * seg)
        pts, ups = [], []
        for t, _ in PROFILE:
            o_, u_ = n_at(t)
            rr = r_at(t) * flat
            z = max(t * HT, 0.004)
            pts.append(Vector((cs * (rr - o_ * 0.2 * ROPE_R), sn * (rr - o_ * 0.2 * ROPE_R), z - u_ * 0.2 * ROPE_R)))
            ups.append(Vector((cs * o_, sn * o_, u_)))
        return pts, ups, Vector((cs * rt * flat, sn * rt * flat, 0.0))

    def on_lid(p):
        """the lid under (x, y) `p`: the point on it and its face's normal"""
        hit = lid_tree.ray_cast(Vector((p.x, p.y, TOP + 0.5)), Vector((0.0, 0.0, -1.0)))
        return hit[0], hit[1]

    def thick(pts, ups, tops, ucs):
        """a thick rope through `pts`, a half-round, its round side toward `ups` (the surface's normal at each), laid with the sides'
        picture so the rope painted there is what's on it: up a side across from its own u (`ucs`, the rope's there) and up as the
        body is; over the lid (its rows tops[0] to tops[1]) across from its first rope's u (the knot's never on that one) and along a
        stretch of it, from the height it comes over the lid's edge at in the picture on (less a whole number of the twist's pitch, 20
        pixels: paint_sides), as long as up a side give or take a little, so its strands run on from the side and out into the far
        side's (that turned half round: the twist's lines the same, its light on the other half of each)"""
        m_ = len(pts)
        rows, sides = [], []
        for i in range(m_):
            t_ = ((pts[i + 1] if i < m_ - 1 else pts[i]) - (pts[i - 1] if i else pts[i])).normalized()
            up = ups[i].normalized()
            side = t_.cross(up).normalized()
            up = side.cross(t_).normalized()
            rows.append([bm.verts.new(pts[i] + (side * math.cos(q) + up * math.sin(q)) * ROPE_R) for q in QS])
            sides.append(side)
        run = [0.0]
        for i in range(1, m_):
            run.append(run[-1] + (pts[i] - pts[i - 1]).length)
        # (the picture's height (its pixels up the row, as painted) where it comes over the lid's edge and where it goes down the far side:
        # as the body's, its height up the barrel between its row's two edge pixels)
        vp_a = 1 + (RH - 2) * pts[tops[0]].z / HT
        vp_b = 1 + (RH - 2) * pts[tops[1]].z / HT
        ln = run[tops[1]] - run[tops[0]]
        span = ln * (RH - 2) / HT
        span += ((-(vp_a + span + vp_b)) % 20.0 + 10.0) % 20.0 - 10.0
        vp0 = vp_a - 20.0 * math.ceil(max(0.0, vp_a + span - (RH - 3)) / 20.0)
        ppm = span / ln

        def uv(i, q, top):
            co = rows[i][q].co
            if top:
                return (ROPES[k][0] + (co - pts[i]).dot(sides[i]) / (2 * math.pi * R),
                        v0 + (v1 - v0) * (vp0 + (run[i] - run[tops[0]]) * ppm - 1) / (RH - 2))
            az = math.atan2(pts[i].y, pts[i].x)
            return (ucs[i] + (co - pts[i]).dot(Vector((-math.sin(az), math.cos(az), 0.0))) / (2 * math.pi * R),
                    v0 + (v1 - v0) * min(max(co.z / HT, 0.0), 1.0))

        for i in range(m_ - 1):
            top = tops[0] <= i < tops[1]
            for q in range(3):
                f = bm.faces.new((rows[i][q], rows[i + 1][q], rows[i + 1][q + 1], rows[i][q + 1]))
                for l, (ii, qq) in zip(f.loops, ((i, q), (i + 1, q), (i + 1, q + 1), (i, q + 1))):
                    l[uvl].uv = uv(ii, qq, top)

    sides_ = [up_side(uc) for uc in ROPES[k]]
    ways = {}
    for i0, i1 in ((1, 3), (0, 2)):
        a2, b2 = sides_[i0][2], sides_[i1][2]
        ways[i0] = (a2, (b2 - a2).length, (b2 - a2).normalized())
    (pa, _, da), (pb, _, db) = ways[1], ways[0]
    den = da.x * db.y - da.y * db.x
    cross_at = {1: ((pb.x - pa.x) * db.y - (pb.y - pa.y) * db.x) / den, 0: ((pb.x - pa.x) * da.y - (pb.y - pa.y) * da.x) / den}
    # (how far along either it's over the other (their widths overlapping there): lifted or pressed in all that way, easing off past it)
    hold = 0.985 * ROPE_R * (1 + abs(da.dot(db))) / abs(den) + 0.2 * ROPE_R
    ease = 2.0 * ROPE_R
    for i0, i1, by in ((1, 3, 0.2 * ROPE_R), (0, 2, -0.6 * ROPE_R)):
        a2, ln, d2 = ways[i0]
        sx = cross_at[i0]
        # (where it's laid on the lid: where it crosses each of the dome's rings (its slope turning there), and over the crossing)
        fs = [ln * j / 400 for j in range(401)]
        sh = [lid_share(a2 + d2 * f) for f in fs]
        cuts = []
        for fr_, _ in DOME:
            for j in range(400):
                if (sh[j] - fr_) * (sh[j + 1] - fr_) < 0:
                    cuts.append(fs[j] + (fs[j + 1] - fs[j]) * (sh[j] - fr_) / (sh[j] - sh[j + 1]))
        cuts += [sx + sg_ * w_ for sg_ in (-1, 1) for w_ in (hold, hold + ease / 2, hold + ease)]
        keep = []
        for c in sorted(c for c in cuts if 0.008 < c < ln - 0.008):
            if not keep or c - keep[-1] > 0.005:
                keep.append(c)
        pts, ups = [], []
        for f in keep:
            loc, _ = on_lid(a2 + d2 * f)
            nrm = (on_lid(a2 + d2 * max(f - 0.003, 0.004))[1] + on_lid(a2 + d2 * min(f + 0.003, ln - 0.004))[1]).normalized()
            dd = abs(f - sx)
            e = 1.0 if dd <= hold else max(0.0, 1.0 - (dd - hold) / ease)
            e = e * e * (3 - 2 * e)
            pts.append(loc + nrm * (-0.2 * ROPE_R + by * e))
            ups.append(nrm)
        s0, s1 = sides_[i0], sides_[i1]
        n0 = len(s0[0]) - 1
        thick(s0[0] + pts + s1[0][::-1], s0[1] + ups + s1[1][::-1], (n0, n0 + len(pts) + 1),
              [ROPES[k][i0]] * len(s0[0]) + [None] * len(pts) + [ROPES[k][i1]] * len(s1[0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    fin(mesh_obj(f"KomoRopes{k}", bm), "straw")
    # (the thin cord's two loose ends, hanging from its knot either side of the thick rope it's tied on: each two crossed strips)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    tb = BANDS[k]
    for sd, ln in ((-1, 0.15), (1, 0.11)):
        a = 2 * math.pi * ROPES[k][KNOT] + sd * 0.11
        top = Vector((math.cos(a) * (r_at(tb) + 0.008), math.sin(a) * (r_at(tb) + 0.008), tb * HT + 0.01))
        foot = Vector((math.cos(a) * (r_at(tb - ln / HT) + 0.014), math.sin(a) * (r_at(tb - ln / HT) + 0.014), tb * HT - ln))
        outv = Vector((math.cos(a), math.sin(a), 0))
        for across in (Vector((-math.sin(a), math.cos(a), 0)), outv):
            w = 0.026
            vs = [bm.verts.new(p) for p in (foot - across * w / 2, foot + across * w / 2, top + across * w / 2, top - across * w / 2)]
            f = bm.faces.new(vs)
            for l, uvq in zip(f.loops, ((0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0))):
                l[uvl].uv = uvq
    fin(mesh_obj(f"KomoCards{k}", bm), "cards", smooth_=False)
    # (the whole barrel turned and set in place, a hair askew)
    tilt = Matrix.Rotation(random.uniform(-0.025, 0.025), 4, "X")
    for o in parts[start:]:
        o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ tilt @ o.matrix_world
    return parts[start:]


# (two on the floor side by side, the third sat on them in the hollow between, set back a touch, on their lids' tops; since item 1375 on
# the ropes over those: lifted till none of it is in the two under it, and a hair more)
lows = barrel(Vector((-R * 1.03, 0, 0)), 0.15, 0) + barrel(Vector((R * 1.03, 0.02, 0)), -0.2, 1)
top_one = barrel(Vector((0, 0.07, TOP + 0.005)), 0.05, 2)


def world_tree(objs, dz=0.0):
    """a BVH of `objs`' faces where they stand, lifted `dz`"""
    vs, fs = [], []
    for o in objs:
        mw = Matrix.Translation((0, 0, dz)) @ o.matrix_world
        base = len(vs)
        vs += [mw @ v.co for v in o.data.vertices]
        fs += [[base + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(vs, fs)


under_tree = world_tree(lows)
print("KOMO_TOUCHING", len(world_tree(top_one).overlap(under_tree)))
rise = 0.0
while rise < 0.05 and world_tree(top_one, rise).overlap(under_tree):
    rise += 0.0005
assert rise < 0.05, rise
rise += 0.0015
for o in top_one:
    o.matrix_world = Matrix.Translation((0, 0, rise)) @ o.matrix_world
print("KOMO_RISE", round(rise, 4))

side_col, side_nrm, lid_col, lid_nrm, (rope_lo, rope_hi) = mend(bake_scan([bpy.data.objects[f"KomoBody{k}"] for k in range(3)]))

# =====================================================================
# The cards' picture, cut out by its alpha: a cord's end, its frayed tassel below (its knot at the top), in the rope's two tones, flat
# =====================================================================
CW, CH = 128, 384
ccol = np.zeros((CH, CW, 3), np.float32)
cal = np.zeros((CH, CW), np.float32)
yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
rx = 64.0
rope_d = np.abs(xx - rx)
on = (yy >= 100) & (rope_d < 8)
tw = np.sin(((yy / 8) + rope_d / 8 * 2.2) * math.pi)
rope_c = mix(mix(rope_lo, rope_hi, smooth(-0.15, 0.15, tw)), rope_hi * 0.55, 0.85 * line_cov(8 - rope_d - 0.8, 1.6))
ccol[on] = rope_c[on]
cal[on] = 1
for _ in range(26):
    ang = rng.uniform(-0.45, 0.45)
    L_ = rng.uniform(50, 95)
    t = (100 - yy) / L_
    xc = rx + ang * (100 - yy)
    on = (t >= 0) & (t <= 1) & (np.abs(xx - xc) < 1.8)
    ccol[on] = mix(rope_lo, rope_hi, np.full(1, rng.uniform(0.45, 0.85), np.float32))[0]
    cal[on] = 1

M = {
    "straw": pbr("KomoStraw", (1, 1, 1), tex=image("komo_straw", side_col), nrm=image("komo_straw_n", side_nrm, data=True), nrm_strength=1.0, rough=0.85),
    "lid": pbr("KomoLid", (1, 1, 1), tex=image("komo_lid", lid_col), nrm=image("komo_lid_n", lid_nrm, data=True), nrm_strength=1.0, rough=0.85),
    "cards": pbr("KomoCards", (1, 1, 1), tex=image("komo_cards", np.clip(ccol, 0, 1), alpha=cal), rough=0.85, blend=True),
}
for o in parts:
    o.data.materials.clear()
    o.data.materials.append(M[KEY[o.name]])

# (all of each joined by material, to keep the draw calls down)
by = {}
for o in parts:
    by.setdefault(o.data.materials[0].name, []).append(o)
joined = []
for mname, os_ in by.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in os_:
        o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
    bpy.ops.object.join()
    os_[0].name = os_[0].data.name = mname
    joined.append(os_[0])
root = bpy.data.objects.new("Komodaru", None)
bpy.context.collection.objects.link(root)
for o in joined:
    o.parent = root
print("KOMODARU_TRIS", sum(len(p.vertices) - 2 for o in joined for p in o.data.polygons))
if PREVIEW:
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = (0.35, -1.7, 0.75)
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (Vector((0, 0, 0.4)) - cam.location).to_track_quat("-Z", "Y")
    cam.data.lens = 50
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 4
    sun.rotation_euler = (0.7, 0.2, 0.5)
    bpy.context.collection.objects.link(sun)
    w = bpy.data.worlds.new("W")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.45, 0.47, 0.5, 1)
    bpy.context.scene.world = w
export_dish(root, joined + [root], os.path.join(PROJECT, "public", "models", "komodaru.glb"), os.path.join(PROJECT, "blender", "komodaru.blend"), PREVIEW)
print("KOMODARU_DONE")
