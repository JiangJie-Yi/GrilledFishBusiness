"""A stack of straw-wrapped sake barrels (菰樽): komodaru.glb, node "Komodaru", three barrels, two on the floor and one sat in the hollow
between them on top, as they're piled by a shop's door. A barrel 0.5 across and 0.47 tall (its straw 0.44, its lid's dome on that), in
metres, z up, the stack's middle at the origin.

Its pictures are the owner's scan's (item 1280, the owner's, 2026-12-07: 「我有在"public/models"新增一個"kazaridaru_sake_barrels_lowpoly_remesh.glb"
貼圖拿來用，直接取代掉原本的圖，模型依然是用原本的，如果不太像就就微幅調整，都改完後合併這兩個檔。」): "Kazaridaru Sake Barrels (Lowpoly Remesh)"
by Dawnstar-Chronicles (sketchfab.com, CC BY 4.0: credited in the game's About tab and the README), a stack of three like ours. The scan is
cut into its three barrels; each is laid over one of ours (its middle on ours, its radius and height ours, turned so its label is at our
front) and its colour baked onto our barrel's body (Cycles, selected to active), the top one's onto the lid's picture too (every lid's:
the scan's two under were never seen from above). The scan itself isn't shipped: it lies with the reference pictures
(public/textures/ReferenceTexture/sake-barrels/, not in git), read only when this is run; what's taken from it goes out in komodaru.glb,
the one file. The baked pictures are then mended: where the scan had nothing (where its barrels touched each other or the floor) filled
from the same barrel's straw at the same height, a patch at a time, feathered in; the brewers' names, seals, marks and addresses (real
ones; docs/MODELING.md: no real brands) taken off the print (each ink judged against the paper or the straw right round it, the hole
filled with a smooth membrane from what's round it and the rows' own grain laid back on) and made-up ones printed in their places in the
scan's own inks (八雲泉, 瑞雲錦, 霧ノ松, as before; none a real brewer's nor the shop's own name: item 399); the normal maps from the
pictures' own light and dark.

The model is still ours (item 72, the owner's, 2026-11-13: "far too many faces; it could be wrapped in a picture alone": a squat cask of
20 sides, its pictures doing the detail), changed a little toward the scan's: a touch taller (0.42 to 0.44 and its dome 0.016 to 0.03 over
that: the scan's barrels are about as tall as they're wide), its shoulder rounded in to the lid as the scan's straw is rolled; its ropes
where the scan's are (four thick ones up each and a thin one round near its head and its foot, at each barrel's own heights), drawn with
the sides' own picture, so the scan's rope is what's on them; the lid's rope ring gone (the scan's lid has its own ropes, in its picture)
and the straw frayed over the rims (the scan's straw is rolled clean); the thin cord's two loose ends hanging from its knot (where the
scan's hang), cut out of a card's picture tinted to the scan's rope.

Run:
    blender -b --factory-startup --python blender/komodaru.py -- <project path> [preview.png]
(KOMO_BAKED=<folder>: the bake kept there and read back on the next run, and the mended pictures saved there to look at, to work on the
mending without baking again)
"""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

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


def bake_scan(bodies, lid):
    """the scan's three barrels' colour on our three bodies (the sides' picture, a row each) and the top one's on the lid's picture: float
    RGBA, rows up as Blender's pictures are, alpha 0 where the scan had nothing there"""
    if BAKED and all(os.path.exists(os.path.join(BAKED, f)) for f in ("side.npy", "lid.npy")):
        return np.load(os.path.join(BAKED, "side.npy")), np.load(os.path.join(BAKED, "lid.npy"))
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
    lid_px = None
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
        jobs = [(bodies[k], SW, 3 * RH)] + ([(lid, LN, LN)] if k == 2 else [])
        for tgt, w, h in jobs:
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
            px = px.reshape(h, w, 4)
            if tgt is lid:
                lid_px = px
            else:
                side[k * RH:(k + 1) * RH] = px[k * RH:(k + 1) * RH]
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
        np.save(os.path.join(BAKED, "lid.npy"), lid_px)
    return side, lid_px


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
_glyphs = {}


def glyph(ch, font=FONT):
    """a character's triangles in its own plane, its em a unit, centred"""
    key = (ch, font)
    if key in _glyphs:
        return _glyphs[key]
    bpy.ops.object.text_add(location=(0, 0, 0))
    tx = active()
    tx.data.body = ch
    tx.data.font = bpy.data.fonts.load(font, check_existing=True)
    tx.data.size = 1.0
    tx.data.align_x = "CENTER"
    tx.data.align_y = "CENTER"
    tx.data.resolution_u = 5
    bpy.ops.object.convert(target="MESH")
    o = active()
    bm_ = bmesh.new()
    bm_.from_mesh(o.data)
    bmesh.ops.triangulate(bm_, faces=bm_.faces[:])
    tris = [[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm_.faces]
    bm_.free()
    me = o.data
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)
    _glyphs[key] = tris
    return tris


def fill_tris(mask, tris, cx, cy, sx, sy):
    """the triangles filled into `mask`, centred at pixel (cx, cy), scaled `sx`, `sy` pixels a unit"""
    H_, W_ = mask.shape
    for t in tris:
        P_ = [(cx + x * sx, cy + y * sy) for x, y in t]
        x0, x1 = int(max(0, min(p[0] for p in P_))), int(min(W_ - 1, max(p[0] for p in P_) + 1))
        y0, y1 = int(max(0, min(p[1] for p in P_))), int(min(H_ - 1, max(p[1] for p in P_) + 1))
        if x1 <= x0 or y1 <= y0:
            continue
        gy, gx = np.mgrid[y0:y1 + 1, x0:x1 + 1].astype(np.float32) + 0.5
        (ax, ay), (bx, by), (qx, qy) = P_
        d1 = (gx - bx) * (ay - by) - (ax - bx) * (gy - by)
        d2 = (gx - qx) * (by - qy) - (bx - qx) * (gy - qy)
        d3 = (gx - ax) * (qy - ay) - (qx - ax) * (gy - ay)
        neg = (d1 < 0) | (d2 < 0) | (d3 < 0)
        pos = (d1 > 0) | (d2 > 0) | (d3 > 0)
        mask[y0:y1 + 1, x0:x1 + 1] |= ~(neg & pos)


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
                fill_tris(m, glyph(ch, font), (cx - ox) * SS, (cy - oy) * SS, sx * SS, -sy * SS)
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

    def onto(self, rgb, grain):
        """laid on: each ink takes the straw's grain under it (`grain`: the picture's light over its blur), its edges a little soft"""
        H_, W_ = rgb.shape[:2]
        for ox, oy, m, colour in self.layers:
            h, w = m.shape[0] // SS, m.shape[1] // SS
            cov = m.reshape(h, SS, w, SS).mean(axis=(1, 3)).astype(np.float32)
            cov = 0.55 * cov + 0.45 * blur(cov, 1)
            y0, x0, y1, x1 = max(0, oy), max(0, ox), min(H_, oy + h), min(W_, ox + w)
            c = cov[y0 - oy:y1 - oy, x0 - ox:x1 - ox][..., None]
            sl = (slice(y0, y1), slice(x0, x1))
            ink = np.asarray(colour, np.float32)[None, None, :] * grain[sl][..., None]
            rgb[sl] = rgb[sl] * (1 - c) + ink * c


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


def mend(side, lid):
    """the baked pictures mended (see the head of this file): the sides' and the lid's colour and normal maps (rows up), and the scan's
    rope's darker and lighter colours (for the cards)"""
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
    L = S.mean(-1)
    grain = np.clip(L / np.maximum(blur(L, 6), 1e-3), 0.6, 1.35)
    ink = Ink()
    print_names(ink, col)
    ink.onto(S, grain)
    # (the lid: what wasn't baked (its corners, past its round) filled from round it)
    Lc = lid[::-1, :, :3].copy()
    Lc = grow_fill(Lc, lid[::-1, :, 3] > 0.5, steps=140)
    if BAKED:
        image_out(S, os.path.join(BAKED, "side_done.png"))
        image_out(Lc, os.path.join(BAKED, "lid_done.png"))
    side_col = np.clip(S[::-1], 0, 1).astype(np.float32)
    lid_col = np.clip(Lc[::-1], 0, 1).astype(np.float32)
    side_nrm = to_normal(relief(side_col), 4.0).astype(np.float32)
    lid_nrm = to_normal(relief(lid_col), 4.0).astype(np.float32)
    # (the rope's colours: under the thick ropes' middles, up their straight part)
    rp = []
    for k in range(3):
        for u in ROPES[k]:
            x = int(u * SW)
            rp.append(side_col[k * RH + int(RH * 0.3):k * RH + int(RH * 0.7), max(0, x - 8):x + 8].reshape(-1, 3))
    rp = np.concatenate(rp)
    lum = rp.mean(-1)
    rope = (rp[lum <= np.percentile(lum, 25)].mean(0), rp[lum >= np.percentile(lum, 85)].mean(0))
    print("ROPE_COLOURS", [round(float(c), 3) for c in rope[0]], [round(float(c), 3) for c in rope[1]])
    return side_col, side_nrm, lid_col, lid_nrm, rope


def relief(rgb):
    """heights from a picture's own light and dark: its fine detail (the weave, the twist of the rope), its broad shading left out"""
    L = rgb.mean(-1)
    return blur(L, 1) - blur(L, 6)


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
    # (the thick ones up it, on its faces (a face's chord in from the round between its corners), from its foot over the shoulder, their
    # ends sunk into the lid)
    for uc in ROPES[k]:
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
        fr, up = DOME[0]
        dz, dr = up, -(1 - fr) * rt
        ln = math.hypot(dz, dr)
        o_, u_ = dz / ln, -dr / ln
        rr = rt * fr * flat
        pts.append(Vector((cs * (rr - o_ * 1.2 * ROPE_R), sn * (rr - o_ * 1.2 * ROPE_R), HT + up - u_ * 1.2 * ROPE_R)))
        ups.append(Vector((cs * o_, sn * o_, u_)))
        rope(pts, ups, ROPE_R, False)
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


# (two on the floor side by side, the third sat on them in the hollow between, set back a touch, on their lids' tops)
barrel(Vector((-R * 1.03, 0, 0)), 0.15, 0)
barrel(Vector((R * 1.03, 0.02, 0)), -0.2, 1)
barrel(Vector((0, 0.07, TOP + 0.005)), 0.05, 2)

side_raw, lid_raw = bake_scan([bpy.data.objects[f"KomoBody{k}"] for k in range(3)], bpy.data.objects["KomoLid2"])
side_col, side_nrm, lid_col, lid_nrm, (rope_lo, rope_hi) = mend(side_raw, lid_raw)

# =====================================================================
# The cards' picture, cut out by its alpha: a cord's end, its frayed tassel below (its knot at the top), tinted to the scan's rope
# =====================================================================
CW, CH = 128, 384
ccol = np.zeros((CH, CW, 3), np.float32)
cal = np.zeros((CH, CW), np.float32)
yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
rx = 64.0
rope_d = np.abs(xx - rx)
on = (yy >= 100) & (rope_d < 8)
tw = np.sin(((yy / 8) + rope_d / 8 * 2.2) * math.pi)
rope_c = mix(rope_lo, rope_hi, smooth(-0.7, 0.9, tw)) * (0.62 + 0.38 * np.sqrt(np.clip(1 - (rope_d / 8) ** 2, 0, 1)))[..., None]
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
