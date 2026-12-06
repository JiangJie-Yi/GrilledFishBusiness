"""A stray cat (item 1192, the owner's 「外面偶爾會有野貓經過」; retopologized in item 1203 on real cats' shapes): one low-poly cat in parts,
each its own piece with its joint (an empty "Pivot<Part>") for the game to turn (scene/people/rigidSkin: all of it one mesh and one ink line,
its parts the bones): strayCat.glb.

Its frame: y up, its nose toward +z, its left toward +x, its feet on y 0 under its middle; metres (a grown cat: 45 cm from its nose to its
rump, 26 cm to its shoulders, its tail 26 cm more).
Pieces (each "Cat<Part>", turned about "Pivot<Part>"):
- Body: its trunk from its rump to its neck, 13 rings of 16 along its spine, each cast from the references' skin (its belly floored where
  the legs' roots would run it down), closed in ladders (no fan); its pivot at its hips.
- Head: one tube from its nape over its skull, cheeks and muzzle to its nose (11 rings of 16, each cast from the references), its two
  ears (hollow pyramids, the tips from the references', their inside to the front); its pivot at its neck. Eyes: its two almond discs
  laid on the skin of the face (drawn flat in the game: unlit, they show in the dark), on the head's pivot.
- Tail1 to Tail3: its tail in three, each a tube along the first reference's tail, its ends rounded and run on into the next.
- FL1, FL2, FR1, FR2: its front legs, the upper from the shoulder to the elbow, the lower from it down the forearm to the wrist and on to
  the paw (one tube bent at the ankle); BL1, BL2, BR1, BR2: its hind legs, the thigh (the haunch) from the hip to the knee, the rest (the
  shank to the hock, the foot, the paw) from the knee.
Its shape: the references (public/models/cat/, shape only: imported here, never shipped, never loaded by the game) are laid in our frame
(nose-to-rump 45 cm, feet on 0) and kept as BVH trees; each ring of each part is where a ray out of its axis meets their skins (the two
weighed 0.6 / 0.4, the tail from the first alone), kept inside a cap, smoothed round the ring and along the part, its two sides the same.
CATDBG=<folder> shoots them laid over the cage (side, front, top, head, legs) instead of exporting.
Its picture (1024 square): four coats in its quarters, the pieces' UVs in the first, the game picks one by the picture's offset: 茶トラ (a
ginger tabby), キジトラ (a brown tabby), 三毛 (a calico), ハチワレ (a black-and-white): each painted from where each point of it is on the
cat (a solid texture baked: a tabby's stripes round its trunk and legs, rings down its tail, an M on its brow, lines back from its eyes; a
calico's patches by waves in space; the white of a belly, a chest, a chin, a muzzle, paws, a ハチワレ's blaze), its ears' insides pink, its
nose, its eyes (yellow to green, a slit).

References (CC-BY-4.0: the shapes' proportions, joints and sections taken from them; none of their geometry or textures is in the file):
- "Bicolor Cat" by kenchoo, https://sketchfab.com/3d-models/bicolor-cat-e623a618ca344a8393d7ba4d63ec23cf, CC-BY-4.0 (the main one)
- "Cat by Sumpitueslag" by photon (that one larry), https://sketchfab.com/3d-models/cat-by-sumpitueslag-93ea9cf8b1ea4f74ad5ee47447f336f1, CC-BY-4.0
- "3D Modelling my cat Fripouille" by guillaume bolis, https://sketchfab.com/3d-models/3d-modelling-my-cat-fripouille-0ab14bf98e754f8d90fe1bf1c84ca66c,
  CC-BY-4.0 (the Bicolor Cat's body is this same mesh: looked at for its proportions; credited as its source)

Run:
    blender -b --factory-startup --python blender/straycat.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1192)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def G(v):
    """Blender's frame back into the game's"""
    return Vector((v.x, v.z, -v.y))


def hx(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


V = lambda x, y, z: Vector((x, y, z))  # noqa: E731

# ---------------------------------------------------------------- the references (shape only: never shipped, never loaded by the game)
# Each is imported, laid into our cat's frame (nose +z, feet on y 0, its nose-to-rump length our 45 cm) and kept as a BVH tree to cast
# rays at: each ring of each part below takes its shape from where a ray out of the part's axis meets the references' skins.
REF_DIR = os.path.join(PROJECT, "public", "models", "cat")
CAT_LEN, NOSE_Z = 0.458, 0.2665
REFS = [  # (file, the meshes of its skin, where its rump ends in its own frame, weight, key)
    ("bicolor_cat.glb", ("mesh_0.001",), 0.190, 0.6, "B"),
    ("cat_by_sumpitueslag.glb", ("Object_7", "Object_8"), 0.200, 0.4, "S"),
]
REF_V, REF_F, REF_TREE = {}, {}, {}
for _fn, _names, _rump, _w, _key in REFS:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(REF_DIR, _fn))
    _dg = bpy.context.evaluated_depsgraph_get()
    _vs, _fs, _base = [], [], 0
    for _o in bpy.data.objects:
        if _o.type != "MESH" or _o.name not in _names:
            continue
        _me = _o.evaluated_get(_dg).to_mesh()
        _vs += [tuple(_o.matrix_world @ v.co) for v in _me.vertices]
        _me.calc_loop_triangles()
        _fs += [tuple(_base + i for i in t.vertices) for t in _me.loop_triangles]
        _base += len(_me.vertices)
    _V = np.array(_vs, np.float64)
    _s = CAT_LEN / (_rump - _V[:, 1].min())
    _V *= _s
    _V[:, 1] += -NOSE_Z - _V[:, 1].min()
    _V[:, 2] -= _V[:, 2].min()
    REF_V[_key], REF_F[_key] = _V, _fs
    REF_TREE[_key] = BVHTree.FromPolygons([Vector(v) for v in _V], _fs)
    print("STRAYCAT_REF", _key, "scale", round(_s, 3), "tris", len(_fs), "size", (_V.max(0) - _V.min(0)).round(3))
bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1192)
WEIGHT = {k: w for _, _, _, w, k in REFS}
TREES_ALL = [("B", 0.6), ("S", 0.4)]
TREES_B = [("B", 1.0)]


def cast(c, d, trees, far=0.2):
    """how far out from `c` along `d` (the game's frame) the references' skins are, weighted over the trees that are hit, or None"""
    tot, wsum = 0.0, 0.0
    for key, w in trees:
        h = REF_TREE[key].ray_cast(P(c.x, c.y, c.z), P(d.x, d.y, d.z), far)
        if h[0] is not None:
            tot += h[3] * w
            wsum += w
    return tot / wsum if wsum > 0 else None


def probe(c, e1, e2, n, cap, trees=TREES_ALL, scale=1.0, floor_y=None, dflt=0.02, fit=2, shift=0.012, rmin=0.006):
    """one ring: n points round `c` (in the plane of e1, e2; point 0 straight along e2, the next toward e1), each at the references' skin along
    its ray (from the ring's middle, which is moved to the middle of what it finds, twice), kept inside `cap` (a radius, or (across, up, down)
    an oval), smoothed along the ring, evened between its sides, never under `floor_y` (the belly line), all `scale`d about its middle.
    Returns (points, middle, radii)"""
    angs = [2 * math.pi * i / n for i in range(n)]
    dirs = [e1 * math.sin(a) + e2 * math.cos(a) for a in angs]
    if isinstance(cap, tuple):
        cx, cu, cd = cap
        caps = [1.0 / math.sqrt((math.sin(a) / cx) ** 2 + (math.cos(a) / (cu if math.cos(a) >= 0 else cd)) ** 2) for a in angs]
    else:
        caps = [cap] * n
    c0 = c.copy()
    for it in range(fit + 1):
        rs = []
        for d, cp in zip(dirs, caps):
            r = cast(c, d, trees, cp * 2.2)
            rs.append(min(cp, dflt if r is None else r))
        if it < fit:
            off = sum((d * r for d, r in zip(dirs, rs)), V(0, 0, 0)) / n
            if off.length > shift:
                off = off.normalized() * shift
            c = c + off * 0.8
            if (c - c0).length > 2 * shift:
                c = c0 + (c - c0).normalized() * 2 * shift
    # (the two sides of the cat the same: ring i with ring n-i)
    if n > 2:
        rs = [(rs[i] + rs[(n - i) % n]) * 0.5 for i in range(n)]
    rs = [0.25 * rs[i - 1] + 0.5 * rs[i] + 0.25 * rs[(i + 1) % n] for i in range(n)]
    pts = []
    for d, r in zip(dirs, rs):
        q = c + d * (max(rmin, r) * scale)
        if floor_y is not None and q.y < floor_y:
            q = c + d * ((max(rmin, r) * scale) * max(0.2, (c.y - floor_y) / max(1e-6, c.y - q.y)))
        pts.append(q)
    return pts, c, rs


def tube2(name, isl, rings, cap0=True, cap1=True):
    """a tube through given rings of points (the game's frame, each of n), closed at either end in a ladder (no fan); each corner's place on
    its island: round it (s, its seam under it) and along it (t)"""
    bm, il, st = piece(name)
    n, m = len(rings[0]), len(rings)
    vr = [[bm.verts.new(P(q.x, q.y, q.z)) for q in ring] for ring in rings]
    for j in range(m - 1):
        for i in range(n):
            i2 = (i + 1) % n
            f = bm.faces.new((vr[j][i], vr[j][i2], vr[j + 1][i2], vr[j + 1][i]))
            f[il] = isl
            # (round it from under it: s 0 at its seam below, a half over its top; the face across the seam given 1 at its far side)
            corners = ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))
            ss = [((ii % n) / n + 0.5) % 1.0 for ii, _ in corners]
            if max(ss) - min(ss) > 0.5:
                ss = [s_ + 1.0 if s_ < 0.5 else s_ for s_ in ss]
            for lp, s_, (_, jj) in zip(f.loops, ss, corners):
                lp[st].uv = (s_, jj / (m - 1))
    caps = []
    if cap0:
        caps += [(f, 0.0) for f in ladder_fill(bm, list(reversed(vr[0])))]
    if cap1:
        caps += [(f, 1.0) for f in ladder_fill(bm, vr[-1])]
    for f, t in caps:
        f[il] = isl
        for lp in f.loops:
            i = vr[0 if t == 0.0 else -1].index(lp.vert)
            lp[st].uv = (((i / n) + 0.5) % 1.0, t)
    return vr


def ring_smooth(R, keep=()):
    """each ring's radii evened with its neighbours' along the tube (the ends and `keep` left)"""
    out = [list(r) for r in R]
    for j in range(1, len(R) - 1):
        if j in keep:
            continue
        out[j] = [0.25 * a + 0.5 * b + 0.25 * c for a, b, c in zip(R[j - 1], R[j], R[j + 1])]
    return out


def path_tube(name, isl, pts, caps, n=8, trees=TREES_ALL, end0=0.62, end1=0.62, mirror=False, floor_y=None, scales=None):
    """a tube along a path (the game's frame): a ring at each point, its shape cast from the references (`caps` per point: how wide at most),
    and one more a little past either end, small (rounded: the ends run on past their joints); frames carried along it, turned only as far
    as it bends. `mirror` makes the right's from the left's"""
    k = len(pts)
    tans = [(pts[min(j + 1, k - 1)] - pts[max(j - 1, 0)]).normalized() for j in range(k)]
    rings, mids, radii, prev = [], [], [], None
    for j in range(k):
        d = tans[j]
        if prev is None:
            e1, e2 = frame_of(d)
        else:
            e1 = (prev - d * prev.dot(d)).normalized()
            e2 = d.cross(e1).normalized()
        prev = e1
        q, c, rs = probe(pts[j], e1, e2, n, caps[j], trees, scale=1.0 if scales is None else scales[j], floor_y=floor_y)
        rings.append(q)
        mids.append(c)
        radii.append(rs)
    # (rings evened along it, then each point set from its middle, its radius and its own frame)
    sm_r = ring_smooth(radii)
    out = []
    prev = None
    for j in range(k):
        d = tans[j]
        if prev is None:
            e1, e2 = frame_of(d)
        else:
            e1 = (prev - d * prev.dot(d)).normalized()
            e2 = d.cross(e1).normalized()
        prev = e1
        out.append([mids[j] + (e1 * math.sin(2 * math.pi * i / n) + e2 * math.cos(2 * math.pi * i / n)) * sm_r[j][i] for i in range(n)])
    r_a = sum(sm_r[0]) / n
    r_b = sum(sm_r[-1]) / n
    a_ring = [mids[0] - tans[0] * r_a * 0.55 + (q - mids[0]) * end0 for q in out[0]]
    b_ring = [mids[-1] + tans[-1] * r_b * 0.55 + (q - mids[-1]) * end1 for q in out[-1]]
    allr = [a_ring] + out + [b_ring]
    if mirror:
        allr = [[V(-q.x, q.y, q.z) for q in ring] for ring in allr]
    tube2(name, isl, allr)
    return allr


def flat(name, isl, pts, n_out, s_t):
    """a flat outline (points round it, the game's frame) closed in a ladder, each corner's place on its island by s_t(point)"""
    bm, il, st = piece(name)
    ring = [bm.verts.new(P(p.x, p.y, p.z)) for p in pts]
    faces = ladder_fill(bm, ring)
    for f in faces:
        f[il] = isl
        f.normal_update()
        if f.normal.dot(P(n_out.x, n_out.y, n_out.z)) < 0:
            f.normal_flip()
        for lp in f.loops:
            lp[st].uv = s_t(G(lp.vert.co))
    return faces


def mir(v):
    return V(-v.x, v.y, v.z)


# ---------------------------------------------------------------- its joints (the game's frame, metres; the left side's, the right's mirrored)
# (where each really is on the shape: the references' skeletons laid in our frame, eased toward the old joints where the poses of strayCat.tsx
# were made for them: the hips and the shoulders as far apart as before, since the sitting pose pitches the body about its hips)
HIP = V(0.0, 0.19, -0.10)
NECK = V(0.0, 0.252, 0.168)
TAIL = [V(0.0, 0.216, -0.160), V(0.0, 0.203, -0.244), V(0.0, 0.192, -0.326)]
TAIL_END = V(0.0, 0.181, -0.404)
SHOULDER, ELBOW, WRIST, ANKLE_F = V(0.036, 0.205, 0.114), V(0.034, 0.116, 0.114), V(0.032, 0.042, 0.117), V(0.031, 0.015, 0.118)
HIPJ, KNEE, HOCK, ANKLE = V(0.042, 0.188, -0.124), V(0.046, 0.134, -0.114), V(0.052, 0.078, -0.174), V(0.053, 0.024, -0.178)
EYE_Y, EYE_X = 0.296, 0.021

# ---------------------------------------------------------------- the pieces: each a bmesh, its faces' island and each corner's place on it
ATLAS = 1024
CELL = 512
ISLANDS = {}            # name -> requested size in px (w, h)
PIECES = {}             # name -> (bmesh, island layer, st layer)


def piece(name):
    if name not in PIECES:
        bm = bmesh.new()
        PIECES[name] = (bm, bm.faces.layers.int.new("island"), bm.loops.layers.uv.new("st"))
    return PIECES[name]


ISLAND_IDS = {}


def island(name, w, h):
    if name not in ISLAND_IDS:
        ISLAND_IDS[name] = len(ISLAND_IDS)
        ISLANDS[name] = (int(w), int(h))
    return ISLAND_IDS[name]


def frame_of(d):
    """two directions square to `d` (a ring's across and up): up as near the world's up as it can be (or its forward, along a near-upright d)"""
    d = d.normalized()
    ref = V(0, 1, 0) if abs(d.y) < 0.8 else V(0, 0, 1)
    e1 = ref.cross(d).normalized()
    e2 = d.cross(e1).normalized()
    return e1, e2


# ---- the trunk: its rings from its rump to its neck: z, its middle's height to start from, scale (the ends rounded off), its belly's floor,
# how wide at most (across, up, down)
TRUNK = [(-0.196, 0.205, 0.34, 0.185, (0.05, 0.05, 0.05)), (-0.184, 0.205, 0.68, 0.17, (0.06, 0.075, 0.075)),
         (-0.166, 0.200, 0.9, 0.15, (0.07, 0.085, 0.085)), (-0.138, 0.197, 1.0, 0.128, (0.075, 0.085, 0.085)),
         (-0.100, 0.195, 1.0, 0.118, (0.075, 0.085, 0.085)), (-0.058, 0.195, 1.0, 0.116, (0.072, 0.085, 0.085)),
         (-0.016, 0.196, 1.0, 0.115, (0.07, 0.085, 0.085)), (0.026, 0.198, 1.0, 0.115, (0.07, 0.085, 0.085)),
         (0.066, 0.203, 1.0, 0.118, (0.07, 0.085, 0.085)), (0.106, 0.212, 1.0, 0.124, (0.066, 0.085, 0.085)),
         (0.140, 0.222, 1.0, 0.125, (0.056, 0.085, 0.085)), (0.164, 0.236, 0.92, 0.14, (0.048, 0.07, 0.07)),
         (0.182, 0.246, 0.7, 0.17, (0.038, 0.05, 0.05))]
body_rings = []
for z, yc, k, fl, cap in TRUNK:
    q, c, _ = probe(V(0, yc, z), V(1, 0, 0), V(0, 1, 0), 16, cap, scale=k, floor_y=fl, fit=2, dflt=0.05)
    body_rings.append(q)
# (each ring's points eased toward its neighbours' along the trunk: the legs' roots in the references' skin left out of it)
tube2("Body", island("body", 300, 236), body_rings)

# ---- the head: one tube from its nape over its skull and cheeks and muzzle to its nose; rings across it, each cast from its middle
HEAD = [(0.128, 0.246, 1.0, (0.036, 0.040, 0.040)), (0.148, 0.254, 1.0, (0.040, 0.042, 0.042)), (0.166, 0.266, 1.0, (0.047, 0.046, 0.044)),
        (0.182, 0.278, 1.0, (0.052, 0.048, 0.046)), (0.198, 0.283, 1.0, (0.053, 0.048, 0.046)), (0.212, 0.282, 1.0, (0.053, 0.047, 0.046)),
        (0.226, 0.279, 1.0, (0.050, 0.045, 0.045)), (0.239, 0.275, 1.0, (0.040, 0.038, 0.040)), (0.250, 0.272, 1.0, (0.030, 0.030, 0.032)),
        (0.257, 0.270, 0.80, (0.024, 0.024, 0.026)), (0.2625, 0.265, 0.40, (0.02, 0.02, 0.02))]
head_rings = []
for z, yc, k, cap in HEAD:
    q, c, _ = probe(V(0, yc, z), V(1, 0, 0), V(0, 1, 0), 16, cap, scale=k, fit=2, dflt=0.03)
    head_rings.append(q)
tube2("Head", island("head", 270, 150), head_rings)
bmesh.ops.recalc_face_normals(PIECES["Head"][0], faces=list(PIECES["Head"][0].faces))
PIECES["Head"][0].normal_update()
HEAD_BVH = BVHTree.FromBMesh(PIECES["Head"][0])


def skin_y(x, z, y0=0.5):
    """the height of the head's skin above (x, z), cast down on the cage just made (the game's frame); None if there is none"""
    h = HEAD_BVH.ray_cast(P(x, y0, z), P(0, -1, 0), 1.0)
    return None if h[0] is None else G(h[0]).y


def ear(side):
    """an ear (from the references': its tip a little out, its root on the skull): a hollow pyramid in two stages, four sides, its front side its
    inside (its own island, pink), the rest its back; its root sunk a hair into the skull"""
    bm, il, st = piece("Head")
    sx = 1 if side == "L" else -1
    apex = V(sx * EAR_APEX[0], EAR_APEX[1], EAR_APEX[2])
    bc = V(sx * 0.031, 0.0, 0.196)
    out = V(sx * 0.94, 0.0, -0.34).normalized()     # (along its base, turned a little back)
    fwd = (V(0, 0, 1) - out * out.dot(V(0, 0, 1))).normalized()
    w, d = 0.0200, 0.0135
    corners = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    base = []
    for a, b in corners:
        q = bc + out * (w * a) + fwd * (d * b)
        y = skin_y(q.x, q.z)
        base.append(V(q.x, (y if y is not None else 0.30) - 0.004, q.z))
    bc.y = sum(q.y for q in base) / 4
    mc = bc.lerp(apex, 0.52)
    mid = []
    for (a, b), q in zip(corners, base):
        p = mc + (q - bc) * 0.58
        # (its inside hollowed: the front pair back toward the skull; its back a little proud)
        p = p + fwd * (-0.0035 if b > 0 else 0.0012)
        mid.append(p)
    vb = [bm.verts.new(P(q.x, q.y, q.z)) for q in base]
    vm = [bm.verts.new(P(q.x, q.y, q.z)) for q in mid]
    va = bm.verts.new(P(apex.x, apex.y, apex.z))
    front = island(f"ear{side}in", 44, 44)
    back = island(f"ear{side}out", 44, 44)
    lo = min(q.y for q in base)
    quads = []
    for i in range(4):
        i2 = (i + 1) % 4
        isl = front if i == 0 else back
        quads.append((bm.faces.new((vb[i], vb[i2], vm[i2], vm[i])), isl))
        quads.append((bm.faces.new((vm[i], vm[i2], va)), isl))
    quads.append((bm.faces.new(tuple(reversed(vb))), back))
    for f, isl in quads:
        f[il] = isl
        for lp in f.loops:
            g = G(lp.vert.co)
            lp[st].uv = (0.5 + (g - bc).dot(out) / (2.4 * w) * sx, (g.y - lo) / (apex.y - lo + 1e-6))


EAR_APEX = (0.0465, 0.3386, 0.2150)
ear("L")
ear("R")


# ---- the eyes: almond discs on the face, on the cage's surface there, a hair proud of it
def eye(side):
    sx = 1 if side == "L" else -1
    x, y = sx * EYE_X, EYE_Y
    h = HEAD_BVH.ray_cast(P(x, y, 0.4), P(0, 0, -1), 1.0)
    z = G(h[0]).z
    nrm = G(h[1]).normalized()
    if nrm.z < 0:
        nrm = -nrm
    # (turned out toward its side a little more: a cat's eyes look half out)
    c = V(x, y, z) + nrm * 0.0016
    e1 = V(0, 1, 0).cross(nrm).normalized()
    e2 = nrm.cross(e1).normalized()
    a, b = 0.0108, 0.0076
    pts = []
    for i in range(10):
        t = 2 * math.pi * i / 10
        # (an almond: its ends a little pointed, its outer corner a little up)
        px, py = a * math.cos(t), b * math.sin(t) * (1 - 0.22 * abs(math.cos(t)))
        py += 0.0012 * (math.cos(t) * sx)
        q = c + e1 * px + e2 * py
        # (each point back onto the skin, a hair proud of it, so the disc lies along the face)
        hh = HEAD_BVH.ray_cast(P(q.x, q.y, 0.4), P(0, 0, -1), 1.0)
        if hh[0] is not None:
            q = V(q.x, q.y, G(hh[0]).z + 0.0016)
        pts.append(q)
    flat("Eyes", island("eye", 56, 40), pts, nrm, lambda g, c=c, e1=e1, e2=e2: (0.5 + (g - c).dot(e1) / (2.2 * a), 0.5 + (g - c).dot(e2) / (2.2 * b)))


eye("L")
eye("R")

# ---- the legs (the left's built, the right's its mirror): each a tube along its path, its ends rounded and run past its joint
for side, sx in (("L", 1), ("R", -1)):
    mr = sx < 0

    def lp(*pts):
        return [V(p.x, p.y, p.z) for p in pts]
    s_, e_, w_, a_ = SHOULDER, ELBOW, WRIST, ANKLE_F
    path_tube(f"F{side}1", island(f"F{side}1", 80, 72), [s_ + V(-0.009, -0.004, 0), (s_ + e_) / 2, e_], [0.024, 0.024, 0.021], n=10, mirror=mr)
    path_tube(f"F{side}2", island(f"F{side}2", 70, 150),
              [e_, V(0.033, 0.078, 0.1145), w_, a_, V(0.031, 0.0125, 0.140), V(0.031, 0.0115, 0.160)],
              [0.019, 0.0165, 0.0138, 0.0145, 0.0175, 0.016], n=8, mirror=mr)
    h_, k_, o_, n_ = HIPJ, KNEE, HOCK, ANKLE
    path_tube(f"B{side}1", island(f"B{side}1", 90, 80), [h_ + V(0, 0.010, -0.004), (h_ + k_) / 2, k_], [0.046, 0.050, 0.036], n=10, mirror=mr)
    path_tube(f"B{side}2", island(f"B{side}2", 70, 170),
              [k_, (k_ + o_) / 2, o_, (o_ + n_) / 2, n_, V(0.053, 0.0125, -0.155), V(0.053, 0.0115, -0.134)],
              [0.030, 0.022, 0.0165, 0.0135, 0.0135, 0.017, 0.016], n=8, mirror=mr)

# ---- the tail: three tubes, each run past its joint into the next, the last to a rounded tip (from the first reference's only: the other's is cards)
TAIL_CAPS = [[0.024, 0.021, 0.019], [0.019, 0.017, 0.015], [0.015, 0.0135, 0.0115]]
for i in range(3):
    a, b = TAIL[i], TAIL[i + 1] if i < 2 else TAIL_END
    path_tube(f"Tail{i + 1}", island(f"tail{i + 1}", 84, 64), [a, (a + b) / 2, b], TAIL_CAPS[i], n=8, trees=TREES_B)




def debug_overlay(tag):
    """(a way to look: the references laid over our cage, from the side, the front, the top and a corner; nothing of it is exported)"""
    scn = bpy.context.scene
    scn.render.engine = "BLENDER_WORKBENCH"
    scn.display.shading.light = "STUDIO"
    scn.display.shading.color_type = "OBJECT"
    scn.render.resolution_x, scn.render.resolution_y = 1400, 900
    objs = []
    for key, col in (("B", (0.85, 0.7, 0.4, 1)), ("S", (0.5, 0.7, 0.9, 1))):
        if key not in SHOW:
            continue
        me = bpy.data.meshes.new("ref" + key)
        me.from_pydata([tuple(v) for v in REF_V[key]], [], [tuple(f) for f in REF_F[key]])
        o = bpy.data.objects.new("ref" + key, me)
        o.color = col
        bpy.context.collection.objects.link(o)
    for name, (bm, il, st) in PIECES.items():
        me = bpy.data.meshes.new("dbg" + name)
        bm.to_mesh(me)
        o = bpy.data.objects.new("dbg" + name, me)
        o.color = (0.9, 0.05, 0.05, 1)
        o.show_in_front = True
        md = o.modifiers.new("w", "WIREFRAME")
        md.thickness = 0.0007
        md.use_replace = True
        bpy.context.collection.objects.link(o)
    cam = bpy.data.objects.new("dc", bpy.data.cameras.new("dc"))
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    cam.data.type = "ORTHO"
    for name, d, up, ctr, sc in VIEWS:
        cam.data.ortho_scale = sc
        cam.location = P(*ctr) + P(*d).normalized() * 3
        cam.rotation_euler = (P(*ctr) - cam.location).to_track_quat("-Z", "Y" if up is None else "X").to_euler()
        if up == "top":
            cam.rotation_euler = (0, 0, math.pi)
        scn.render.filepath = f"{DBG}/{tag}_{name}.png"
        bpy.ops.render.render(write_still=True)


DBG = os.environ.get("CATDBG")        # (a folder: the references laid over the cage, shot from a few sides, and no export)
SHOW = os.environ.get("CATREF", "B")
VIEWS = [("side", (1, 0, 0), None, (0, 0.15, 0.0), 0.8), ("front", (0, 0, 1), None, (0, 0.15, 0.0), 0.5), ("top", (0, 1, 0), "top", (0, 0, 0), 0.8),
         ("headside", (1, 0, 0), None, (0, 0.27, 0.19), 0.25), ("hind", (1, 0, 0), None, (0, 0.11, -0.13), 0.3),
         ("fore", (1, 0, 0), None, (0, 0.11, 0.12), 0.3), ("headfront", (0, 0, 1), None, (0, 0.28, 0.19), 0.2), ("rear", (0, 0, -1), None, (0, 0.15, -0.15), 0.4)]
if DBG:
    debug_overlay(os.environ.get("TAG", "cat"))
    sys.exit(0)

# ---------------------------------------------------------------- its islands packed into a quarter (shelves, tallest first, each into the
# first shelf with room, 6 px apart), all of them made a little smaller till they fit
def pack(k):
    shelves, rects = [], {}
    for name in sorted(ISLANDS, key=lambda q: -ISLANDS[q][1]):
        w, h = int(ISLANDS[name][0] * k), int(ISLANDS[name][1] * k)
        for sh in shelves:
            if sh[1] >= h and sh[2] + w + 6 <= CELL:
                rects[name] = (sh[2], sh[0], w, h)
                sh[2] += w + 6
                break
        else:
            y0 = shelves[-1][0] + shelves[-1][1] + 6 if shelves else 6
            shelves.append([y0, h, 6 + w + 6])
            rects[name] = (6, y0, w, h)
    top = shelves[-1][0] + shelves[-1][1]
    return rects, top


K_PACK = 1.0
RECTS, TOP = pack(K_PACK)
while TOP > CELL - 6:
    K_PACK *= 0.96
    RECTS, TOP = pack(K_PACK)
ID_RECT = {ISLAND_IDS[k]: RECTS[k] for k in ISLANDS}
print("STRAYCAT_ISLANDS", len(RECTS), "scale", round(K_PACK, 3), "used to", TOP)

# ---------------------------------------------------------------- each piece: its UVs (its island's place in the first quarter), its object
M_CAT = None
OBJS = []
for name, (bm, il, st) in PIECES.items():
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        rx_, ry_, rw, rh = ID_RECT[f[il]]
        for lp in f.loops:
            s_, t_ = lp[st].uv
            # (round its tubes, s runs to 1 and a step past it at the seam's far side (a sixth at most): its island's width taken as all of that)
            lp[uv].uv = ((rx_ + min(1.0, s_ / 1.17) * rw) / ATLAS, (ry_ + t_ * rh) / ATLAS)
    if name != "Eyes":
        bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces])
OBJS_BY = {}

# ---------------------------------------------------------------- the coats, painted from where each point is on the cat (baked)
COATS = ["chatora", "kijitora", "mike", "hachiware"]
PAL = {
    "chatora": dict(base=hx("#d98b45"), dark=hx("#a95c2a"), light=hx("#f3ddb9"), nose=hx("#d9867b"), ear=hx("#e9a59b"), iris=hx("#e2b93f")),
    "kijitora": dict(base=hx("#8c785c"), dark=hx("#3a3027"), light=hx("#d3c09f"), nose=hx("#b66b5d"), ear=hx("#cf968b"), iris=hx("#b9cb4b")),
    "mike": dict(base=hx("#f3efe7"), dark=hx("#2e2825"), light=hx("#f3efe7"), orange=hx("#da8b3f"), nose=hx("#e39b93"), ear=hx("#e9aba3"),
                 iris=hx("#d8c54a")),
    "hachiware": dict(base=hx("#2b2725"), dark=hx("#1d1a19"), light=hx("#f2efe9"), nose=hx("#e09890"), ear=hx("#c98c85"), iris=hx("#9fc85c")),
}
WAVES = [(np.random.default_rng(1192 + k).normal(size=(6, 3)) * np.array([34, 30, 26]), np.random.default_rng(2192 + k).uniform(0, 6.3, 6))
         for k in range(2)]


def waves(Pp, k):
    K, ph = WAVES[k]
    return np.mean(np.sin(Pp @ K.T + ph), axis=1) * 1.9


def sm(a, b, x):
    return smooth(a, b, x)


def coat_colour(coat, part, Pp, Nn, ST):
    pal = PAL[coat]
    x, y, z = Pp[:, 0], Pp[:, 1], Pp[:, 2]
    nx, ny, nz = Nn[:, 0], Nn[:, 1], Nn[:, 2]
    n = len(x)
    col = np.repeat(pal["base"][None, :], n, 0)

    def put(mask, c):
        nonlocal col
        mk = np.clip(mask, 0, 1)[:, None]
        col = col * (1 - mk) + c[None, :] * mk
    if part == "eye":
        s, t = ST[:, 0] - 0.5, ST[:, 1] - 0.5
        r = np.hypot(s / 0.5, t / 0.5)
        col = np.repeat(pal["iris"][None, :], n, 0) * (1.12 - 0.3 * r)[:, None]
        put(np.clip(1 - np.abs(s) / (0.06 * (1 - np.clip(np.abs(t) * 1.7, 0, 1)) + 1e-4), 0, 1) * 4, hx("#121010"))
        put(sm(0.11, 0.06, np.hypot(s - 0.16, t - 0.18)), hx("#ffffff"))
        put(sm(0.42, 0.5, r), hx("#2a2320"))
        return col
    if part.endswith("in"):
        put(np.ones(n), pal["ear"])
        put(sm(0.55, 0.95, ST[:, 1]) * 0.6, pal["base"] if coat != "mike" else (pal["dark"] if part == "earLin" else pal["orange"]))
        return col
    # (its underside, chest, chin and muzzle: light)
    under = np.zeros(n)
    if part == "body":
        under = np.maximum(sm(-0.25, -0.7, ny), sm(0.1, 0.15, z) * sm(0.2, 0.17, y))
    elif part == "head":
        # (its chin and throat, and the muzzle's lower half)
        under = np.maximum(sm(0.262, 0.245, y) * sm(0.17, 0.23, z), sm(0.236, 0.226, y) * sm(0.14, 0.2, z))
        under = np.maximum(under, sm(0.2, 0.24, z) * sm(0.28, 0.255, y) * 0.8)
    elif part.startswith("F") or part.startswith("B"):
        inner = -nx * np.sign(x + 1e-9)
        under = sm(0.1, 0.9, inner) * 0.45
    elif part.startswith("tail"):
        under = sm(-0.3, -0.8, ny) * 0.4
    if coat in ("chatora", "kijitora"):
        dark = np.zeros(n)
        if part == "body":
            w = np.sin(2 * np.pi * z / 0.041 + 1.7 * np.sin(x * 26 + y * 13))
            dark = sm(0.25, 0.55, w) * sm(-0.35, 0.2, ny)
            dark = np.maximum(dark, sm(0.016, 0.006, np.abs(x)) * sm(0.6, 0.85, ny))
        elif part.startswith("F") or part.startswith("B"):
            dark = sm(0.35, 0.6, np.sin(2 * np.pi * y / 0.029 + 1.3)) * sm(0.2, -0.4, -nx * np.sign(x + 1e-9)) * sm(0.02, 0.05, y)
        elif part.startswith("tail"):
            dark = np.maximum(sm(0.1, 0.4, np.sin(2 * np.pi * (-z) / 0.031)), sm(-0.385, -0.405, z))
        elif part == "head":
            ax = np.abs(x)
            # (the M on its brow: three strokes up from between its eyes, the outer two leaning out; a few lines over its crown)
            brow = sm(0.19, 0.2, z) * sm(0.235, 0.225, z) * sm(0.298, 0.306, y) * sm(0.0, 0.5, ny)
            m = np.maximum(sm(0.0022, 0.0009, np.abs(ax - 0.0075 - 0.25 * (y - 0.3))), sm(0.0025, 0.001, ax))
            m = np.maximum(m, sm(0.0022, 0.0009, np.abs(ax - 0.0185 - 0.4 * (y - 0.3))))
            dark = brow * m
            crown = sm(0.17, 0.185, z) * sm(0.2, 0.19, z) * sm(0.31, 0.317, y)
            dark = np.maximum(dark, crown * sm(0.45, 0.75, np.sin(2 * np.pi * ax / 0.012)))
            back = sm(0.165, 0.15, z)
            dark = np.maximum(dark, back * sm(0.3, 0.6, np.sin(2 * np.pi * y / 0.019)))
            # (the lines running back from its eyes, and a stripe across each cheek)
            side = sm(0.4, 0.7, np.abs(nx)) * sm(0.2, 0.215, z)
            line = np.maximum(sm(0.0028, 0.0012, np.abs(y - (EYE_Y - 0.005) - 0.12 * (ax - 0.03))),
                              sm(0.0028, 0.0012, np.abs(y - (EYE_Y - 0.0145) - 0.1 * (ax - 0.03))))
            dark = np.maximum(dark, side * line * sm(0.255, 0.235, z) * 0.9)
            # (the nose's bridge a shade darker: a tabby's nose is outlined)
            dark = np.maximum(dark, 0.0)
        elif part.startswith("ear") and part.endswith("out"):
            dark = sm(0.6, 0.95, ST[:, 1]) * 0.6
        put(dark * (1 - under), pal["dark"])
        put(under * (0.85 if coat == "chatora" else 0.75), pal["light"])
    elif coat == "mike":
        n1, n2 = waves(Pp, 0), waves(Pp, 1)
        topish = 1 - under
        if part.startswith("F") or part.startswith("B"):
            topish = topish * sm(0.12, 0.17, y)
        orange = sm(0.15, 0.32, n1) * topish
        black = sm(0.25, 0.42, n2) * topish * (1 - orange)
        if part == "head":
            # (a patch over one eye and its ear black, over the other orange: as calicos so often are; the muzzle and chin white)
            keep = (1 - sm(0.3, 0.7, nz) * sm(0.018, 0.006, np.abs(x))) * sm(0.24, 0.225, z)
            orange = np.maximum(orange, sm(-0.004, 0.006, x) * sm(0.282, 0.296, y) * keep)
            black = np.maximum(black * (1 - orange), sm(0.004, -0.006, x) * sm(0.284, 0.298, y) * keep)
            orange, black = orange * (1 - sm(0.232, 0.242, z)), black * (1 - sm(0.232, 0.242, z))
        if part == "earLout":
            black, orange = np.ones(n), np.zeros(n)
        if part == "earRout":
            black, orange = np.zeros(n), np.ones(n)
        if part.startswith("tail"):
            orange = sm(0.0, 0.25, n1)
            black = sm(0.1, 0.3, n2) * (1 - orange)
        put(orange, pal["orange"])
        put(black, pal["dark"])
    else:
        # (a black-and-white: black over it, white under it, on its chest, its muzzle and the inverted V up its face, its feet)
        white = under
        if part == "body":
            white = np.maximum(sm(-0.05, -0.45, ny), sm(0.08, 0.13, z) * sm(0.23, 0.2, y))
        elif part == "head":
            # (the muzzle and the cheeks white, the blaze between its eyes the inverted V's apex; its cap and ears black)
            v = (y - 0.29) - (0.034 - 1.7 * np.abs(x))
            white = np.maximum(white, sm(0.003, -0.003, v) * sm(0.17, 0.2, z) * sm(0.0, 0.4, ny + 0.6))
            white = np.maximum(white, sm(0.232, 0.242, z))
            white = np.maximum(white, sm(0.268, 0.262, y) * sm(0.15, 0.2, z))
        elif part.startswith("F"):
            white = np.maximum(white, sm(0.075, 0.06, y))
        elif part.startswith("B"):
            white = np.maximum(white, sm(0.05, 0.035, y))
        elif part.startswith("tail"):
            white = np.zeros(n)
        put(white, pal["light"])
    if part == "head":
        # (its nose a small pink leather triangle on the front of its tip)
        hw = 0.0046 * np.clip((y - 0.2575) / (0.2728 - 0.2575), 0, 1)       # (an inverted triangle, about 9 mm across at its top)
        put(sm(hw + 0.0007, hw - 0.0007, np.abs(x)) * sm(0.2575, 0.2595, y) * sm(0.2535, 0.2555, z), pal["nose"])
        put(sm(0.0012, 0.0004, np.abs(x)) * sm(0.2625, 0.2575, z) * sm(0.2585, 0.2625, z) * sm(0.2715, 0.2655, y) * 0.0, pal["dark"])
    # (its fur: a fine grain, a little lighter along the light's side of each part)
    g = np.sin(x * 900 + np.sin(y * 700) * 2) * np.sin(z * 820 + x * 300)
    col = col * (1 + 0.035 * g)[:, None] * (0.96 + 0.06 * np.clip(ny, 0, 1))[:, None]
    return np.clip(col, 0, 1)


def part_of(name, isl_name):
    if name == "Body":
        return "body"
    if isl_name in ("head", "eye"):
        return isl_name
    if isl_name.startswith("ear"):
        return isl_name
    if isl_name.startswith("tail"):
        return "tail"
    return isl_name[:2]


NAME_OF = {v: k for k, v in ISLAND_IDS.items()}
pic = np.zeros((ATLAS, ATLAS, 3), np.float32)
filled = np.zeros((ATLAS, ATLAS), bool)
for k, coat in enumerate(COATS):
    ox, oy = (k % 2) * CELL, (k // 2) * CELL
    for name, (bm, il, st) in PIECES.items():
        bm.normal_update()
        uv = bm.loops.layers.uv["UVMap"]
        for f in bm.faces:
            isl_name = NAME_OF[f[il]]
            part = part_of(name, isl_name)
            loops = list(f.loops)
            for tri in ([loops[0], loops[i], loops[i + 1]] for i in range(1, len(loops) - 1)):
                U = np.array([[lp[uv].uv[0] * ATLAS + ox, lp[uv].uv[1] * ATLAS + oy] for lp in tri], np.float64)
                Pt = np.array([tuple(G(lp.vert.co)) for lp in tri], np.float64)
                Nt = np.array([tuple(G(lp.vert.normal)) for lp in tri], np.float64)
                St = np.array([tuple(lp[st].uv) for lp in tri], np.float64)
                x0, x1 = int(max(0, math.floor(U[:, 0].min()) - 1)), int(min(ATLAS, math.ceil(U[:, 0].max()) + 2))
                y0, y1 = int(max(0, math.floor(U[:, 1].min()) - 1)), int(min(ATLAS, math.ceil(U[:, 1].max()) + 2))
                if x1 <= x0 or y1 <= y0:
                    continue
                yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float64) + 0.5
                (ax, ay), (bx, by), (cx, cy) = U
                det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
                if abs(det) < 1e-9:
                    continue
                l1 = ((by - cy) * (xx - cx) + (cx - bx) * (yy - cy)) / det
                l2 = ((cy - ay) * (xx - cx) + (ax - cx) * (yy - cy)) / det
                l3 = 1 - l1 - l2
                # (a pixel's worth past its edges, so neighbouring faces meet with no gap)
                tol = 1.2 / max(1.0, math.sqrt(abs(det)))
                ins = (l1 >= -tol) & (l2 >= -tol) & (l3 >= -tol)
                if not ins.any():
                    continue
                L = np.stack([l1[ins], l2[ins], l3[ins]], 1)
                L = np.clip(L, 0, 1)
                L /= L.sum(1, keepdims=True)
                Pp, Nn, ST = L @ Pt, L @ Nt, L @ St
                Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
                c = coat_colour(coat, part, Pp, Nn, ST)
                ys, xs = yy[ins].astype(int), xx[ins].astype(int)
                pic[ys, xs] = c
                filled[ys, xs] = True
# (each island's edge carried out a few pixels, so the picture's smaller copies don't bring in the black between them)
for _ in range(4):
    nb = np.zeros_like(pic)
    cnt = np.zeros((ATLAS, ATLAS), np.float32)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sh = np.roll(np.roll(pic, dy, 0), dx, 1)
        sf = np.roll(np.roll(filled, dy, 0), dx, 1)
        nb += sh * sf[..., None]
        cnt += sf
    grow = (~filled) & (cnt > 0)
    pic[grow] = nb[grow] / cnt[grow][:, None]
    filled |= grow
CAT_PIC = image("stray_cat_coats", np.clip(pic, 0, 1))
M_CAT = pbr("CatCoat", (1, 1, 1), tex=CAT_PIC, rough=0.85)

# ---------------------------------------------------------------- the objects and their joints
parts = []
for name, (bm, il, st) in PIECES.items():
    bm.loops.layers.uv.remove(bm.loops.layers.uv["st"])
    bm.faces.layers.int.remove(il)
    me = bpy.data.meshes.new(f"Cat{name}")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(f"Cat{name}", me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M_CAT)
    for p in o.data.polygons:
        p.use_smooth = name != "Eyes"
    parts.append(o)
PIVOTS = {"Body": HIP, "Head": NECK, "Tail1": TAIL[0], "Tail2": TAIL[1], "Tail3": TAIL[2],
          "FL1": SHOULDER, "FL2": ELBOW, "FR1": mir(SHOULDER), "FR2": mir(ELBOW),
          "BL1": HIPJ, "BL2": KNEE, "BR1": mir(HIPJ), "BR2": mir(KNEE)}
for name, at in PIVOTS.items():
    e = bpy.data.objects.new(f"Pivot{name}", None)
    e.location = P(at.x, at.y, at.z)
    bpy.context.collection.objects.link(e)
    parts.append(e)
root = bpy.data.objects.new("StrayCat", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts if o.type == "MESH"}
print("STRAYCAT_TRIS", sum(tris.values()), tris)
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    target = P(0, 0.17, 0.02)
    cam.location = P(0.62, 0.42, 0.66)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 60
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3.5
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.7, 0.2, 0.6)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.5, 0.48, 0.45)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "strayCat.glb"), os.path.join(PROJECT, "blender", "straycat.blend"),
            PREVIEW)
if PREVIEW:
    # (the coats' picture to look at, and each coat on it in its turn: its image node's place moved to that quarter)
    sv = bpy.data.images.new("stray_cat_preview", ATLAS, ATLAS)
    sv.pixels.foreach_set(np.concatenate([np.clip(pic, 0, 1), np.ones((ATLAS, ATLAS, 1), np.float32)], -1).ravel())
    sv.filepath_raw = PREVIEW.replace(".png", "-coats.png")
    sv.file_format = "PNG"
    sv.save()
    nt = M_CAT.node_tree
    tex = next(nd for nd in nt.nodes if nd.type == "TEX_IMAGE")
    mp = nt.nodes.new("ShaderNodeMapping")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    for k in range(4):
        mp.inputs["Location"].default_value = ((k % 2) * 0.5, (k // 2) * 0.5, 0)
        bpy.context.scene.render.filepath = PREVIEW.replace(".png", f"-{COATS[k]}.png")
        bpy.ops.render.render(write_still=True)
print("STRAYCAT_DONE")
