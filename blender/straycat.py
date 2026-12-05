"""A stray cat (item 1192, the owner's 「外面偶爾會有野貓經過」): one low-poly cat in parts, each its own piece with its joint (an empty
"Pivot<Part>") for the game to turn (scene/people/rigidSkin: all of it one mesh and one ink line, its parts the bones): strayCat.glb.

Its frame: y up, its nose toward +z, its left toward +x, its feet on y 0 under its middle; metres (a grown cat: 45 cm from its nose to its
rump, 26 cm to its shoulders, its tail 26 cm more).
Pieces (each "Cat<Part>", turned about "Pivot<Part>"):
- Body: its trunk from its rump to its neck, rings of a squashed oval along it (its belly fuller than its back), closed in ladders (no fan);
  its pivot at its hips.
- Head: its skull (fuller at its cheeks, flatter at its face), its muzzle, its nose, its two ears (each a pyramid, its inside to the
  front); its pivot at its neck. Eyes: its two eyes, almond discs on its face (drawn flat in the game: unlit, they show in the dark), on
  the head's pivot.
- Tail1 to Tail3: its tail in three, each a tube tapering, its ends rounded and run on into the next (it bends at its joints).
- FL1, FL2, FR1, FR2: its front legs, the upper from the shoulder to the elbow, the lower from it to the paw (the paw with it); BL1, BL2,
  BR1, BR2: its hind legs, the thigh from the hip to the knee, the rest (the shank to the hock, the foot, the paw) from the knee.
Its picture (1024 square): four coats in its quarters, the pieces' UVs in the first, the game picks one by the picture's offset: 茶トラ (a
ginger tabby), キジトラ (a brown tabby), 三毛 (a calico), ハチワレ (a black-and-white): each painted from where each point of it is on the
cat (a solid texture baked: a tabby's stripes round its trunk and legs, rings down its tail, an M on its brow; a calico's patches by waves
in space; the white of a belly, a chest, a chin, a muzzle, paws), its ears' insides pink, its nose, its eyes (yellow to green, a slit).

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

# ---------------------------------------------------------------- its joints (the game's frame, metres; the left side's, the right's mirrored)
HIP = V(0.0, 0.19, -0.10)
NECK = V(0.0, 0.252, 0.168)
TAIL = [V(0.0, 0.214, -0.156), V(0.0, 0.214, -0.244), V(0.0, 0.214, -0.332)]
TAIL_END = V(0.0, 0.214, -0.414)
SHOULDER, ELBOW, WRIST = V(0.036, 0.205, 0.112), V(0.036, 0.106, 0.116), V(0.036, 0.026, 0.121)
HIPJ, KNEE, HOCK, ANKLE = V(0.041, 0.188, -0.104), V(0.043, 0.108, -0.072), V(0.041, 0.05, -0.126), V(0.041, 0.024, -0.112)
HEAD_C, HEAD_R = V(0.0, 0.288, 0.205), (0.051, 0.046, 0.049)
EYE_Y, EYE_X = 0.297, 0.021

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


def tube(name, isl, centres, radii, n=10, cap0=True, cap1=True, frames=None):
    """a tube along `centres` (the game's frame), a ring at each (radius r, or (across, up, down) for an oval fuller below), n round it;
    closed at either end in a ladder (no fan); each corner's place on its island: round it (s, its seam under it) and along it (t)"""
    bm, il, st = piece(name)
    rings = []
    prev = None
    for j, c in enumerate(centres):
        if frames:
            e1, e2 = frames[j]
        else:
            # (each ring's frame carried on from the last, turned only as far as the tube bends (no twist where it bends past upright: a
            # hock's tube twisted round there, pinched in black streaks))
            d = (centres[min(j + 1, len(centres) - 1)] - centres[max(j - 1, 0)]).normalized()
            if prev is None:
                e1, e2 = frame_of(d)
            else:
                e1 = (prev - d * prev.dot(d)).normalized()
                e2 = d.cross(e1).normalized()
            prev = e1
        r = radii[j]
        rx, ru, rd = (r, r, r) if not isinstance(r, tuple) else r
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n
            ry = ru if math.cos(a) >= 0 else rd
            q = c + e1 * (rx * math.sin(a)) + e2 * (ry * math.cos(a))
            ring.append(bm.verts.new(P(q.x, q.y, q.z)))
        rings.append(ring)
    m = len(rings)
    for j in range(m - 1):
        for i in range(n):
            i2 = (i + 1) % n
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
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
        caps += [(f, 0.0) for f in ladder_fill(bm, list(reversed(rings[0])))]
    if cap1:
        caps += [(f, 1.0) for f in ladder_fill(bm, rings[-1])]
    for f, t in caps:
        f[il] = isl
        for lp in f.loops:
            i = rings[0 if t == 0.0 else -1].index(lp.vert)
            lp[st].uv = (((i / n) + 0.5) % 1.0, t)
    return rings


def ellipsoid(name, isl, c, r, axis="y", n=10, rows=7, squash=None):
    """an ellipsoid (radii along x, y, z) as a tube along an axis through it, its poles closed in ladders (no fan); `squash(v, a)` how
    much to widen a ring (v -1 at its foot to 1 at its top, a round it): its cheeks"""
    vs = [-0.93 + 1.86 * k / (rows - 1) for k in range(rows)]
    centres, radii, frames = [], [], []
    for v in vs:
        k = math.sqrt(max(0.0, 1 - v * v))
        if axis == "y":
            centres.append(c + V(0, r[1] * v, 0))
            radii.append((r[0] * k * (squash(v) if squash else 1.0), r[2] * k, r[2] * k))
            frames.append((V(1, 0, 0), V(0, 0, 1)))
        else:
            centres.append(c + V(0, 0, r[2] * v))
            radii.append((r[0] * k, r[1] * k, r[1] * k))
            frames.append((V(-1, 0, 0), V(0, 1, 0)))
    return tube(name, isl, centres, radii, n=n, frames=frames)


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


# ---- the trunk: its rings from its rump to its neck (z, its middle's height, across, over its middle, under it)
TRUNK = [(-0.170, 0.198, 0.020, 0.022, 0.022), (-0.156, 0.196, 0.044, 0.046, 0.048), (-0.122, 0.193, 0.060, 0.062, 0.066),
         (-0.066, 0.190, 0.065, 0.064, 0.071), (0.000, 0.192, 0.063, 0.063, 0.069), (0.062, 0.198, 0.060, 0.063, 0.066),
         (0.110, 0.208, 0.056, 0.061, 0.063), (0.146, 0.222, 0.047, 0.051, 0.049), (0.170, 0.236, 0.034, 0.037, 0.034),
         (0.186, 0.247, 0.020, 0.021, 0.020)]
tube("Body", island("body", 300, 236), [V(0, y, z) for z, y, _, _, _ in TRUNK], [(rx, ru, rd) for _, _, rx, ru, rd in TRUNK], n=12,
     frames=[(V(1, 0, 0), V(0, 1, 0))] * len(TRUNK))


# ---- the head: its skull, fuller at its cheeks below, its face a little flat
def cheeks(v):
    return 1.0 + 0.11 * max(0.0, -v) ** 0.8


skull = ellipsoid("Head", island("skull", 250, 118), HEAD_C, HEAD_R, axis="y", n=12, rows=8, squash=cheeks)
bm_h = PIECES["Head"][0]
for ring in skull:
    for v in ring:
        g = G(v.co)
        if g.z > HEAD_C.z:
            g.z = HEAD_C.z + (g.z - HEAD_C.z) * 0.9
            v.co = P(g.x, g.y, g.z)
ellipsoid("Head", island("muzzle", 70, 46), V(0, 0.268, 0.242), (0.027, 0.019, 0.02), axis="z", n=8, rows=5)
ellipsoid("Head", island("nose", 22, 14), V(0, 0.2795, 0.2615), (0.0085, 0.0052, 0.005), axis="z", n=6, rows=4)


def ear(side):
    """an ear: a pyramid on its skull, its apex out and up, its inside (its face to the front) its own island"""
    bm, il, st = piece("Head")
    sx = 1 if side == "L" else -1
    base_c = V(sx * 0.030, 0.318, 0.196)
    w, d = 0.019, 0.010
    out = V(sx * 0.94, 0.0, -0.34).normalized()     # (along its base, turned a little back)
    apex = V(sx * 0.043, 0.362, 0.188)
    fwd = (V(0, 0, 1) - out * out.dot(V(0, 0, 1))).normalized()
    b = [base_c + out * w + fwd * d, base_c - out * w + fwd * d, base_c - out * w - fwd * d, base_c + out * w - fwd * d]
    vb = [bm.verts.new(P(p.x, p.y, p.z)) for p in b]
    va = bm.verts.new(P(apex.x, apex.y, apex.z))
    front = island(f"ear{side}in", 44, 44)
    back = island(f"ear{side}out", 44, 44)
    faces = [(vb[0], vb[1], va, front), (vb[1], vb[2], va, back), (vb[2], vb[3], va, back), (vb[3], vb[0], va, back)]
    lo = min(p.y for p in b)
    for a_, b_, c_, isl in faces:
        f = bm.faces.new((a_, b_, c_))
        f[il] = isl
        f.normal_update()
        mid = (G(a_.co) + G(b_.co) + G(c_.co)) / 3
        if f.normal.dot(P(*(mid - (base_c + V(0, 0.01, 0))))) < 0:
            f.normal_flip()
        for lp in f.loops:
            g = G(lp.vert.co)
            lp[st].uv = (0.5 + (g - base_c).dot(out) / (2.4 * w) * sx, (g.y - lo) / (apex.y - lo + 1e-6))
    fb = bm.faces.new(tuple(reversed(vb)))
    fb[il] = back
    fb.normal_update()
    if fb.normal.dot(P(0, -1, 0)) < 0:
        fb.normal_flip()
    for lp in fb.loops:
        lp[st].uv = (0.5, 0.0)


ear("L")
ear("R")


# ---- the eyes: almond discs on the face, along its surface there, a hair proud of it
def eye(side):
    sx = 1 if side == "L" else -1
    rx, ry, rz = HEAD_R
    x, y = sx * EYE_X, EYE_Y
    # (the skull's front surface there, its face flattened as the skull's is)
    k = 1 - (x / (rx * cheeks((y - HEAD_C.y) / ry))) ** 2 - ((y - HEAD_C.y) / ry) ** 2
    z = HEAD_C.z + rz * 0.9 * math.sqrt(max(0.0, k))
    nrm = V(x / rx ** 2, (y - HEAD_C.y) / ry ** 2, (z - HEAD_C.z) / (rz * 0.9) ** 2).normalized()
    c = V(x, y, z) + nrm * 0.0016
    e1 = V(0, 1, 0).cross(nrm).normalized()
    e2 = nrm.cross(e1).normalized()
    a, b = 0.0105, 0.0074
    pts = []
    for i in range(10):
        t = 2 * math.pi * i / 10
        # (an almond: its ends a little pointed, its outer corner a little up)
        px, py = a * math.cos(t), b * math.sin(t) * (1 - 0.22 * abs(math.cos(t)))
        py += 0.0012 * (math.cos(t) * sx)
        pts.append(c + e1 * px + e2 * py)
    flat("Eyes", island("eye", 56, 40), pts, nrm, lambda g, c=c, e1=e1, e2=e2: (0.5 + (g - c).dot(e1) / (2.2 * a), 0.5 + (g - c).dot(e2) / (2.2 * b)))


eye("L")
eye("R")


# ---- the legs (the left's; the right's mirrored): each a tube from its joint to the next, its ends rounded, run past its joint
def m(v, sx):
    return V(v.x * sx, v.y, v.z)


def leg(name, isl, pts, rs, n=8):
    """a tube along its points, with a ring a little past each end (rounded) """
    a, b = pts[0], pts[-1]
    d0 = (pts[1] - pts[0]).normalized()
    d1 = (pts[-1] - pts[-2]).normalized()
    centres = [a - d0 * rs[0] * 0.55] + pts + [b + d1 * rs[-1] * 0.55]
    radii = [rs[0] * 0.62] + rs + [rs[-1] * 0.62]
    tube(name, isl, centres, radii, n=n)


for side, sx in (("L", 1), ("R", -1)):
    s, e, w = m(SHOULDER, sx), m(ELBOW, sx), m(WRIST, sx)
    # (its top in under the chest's side, clear of its outside: a cylinder's rim stood out over the shoulder)
    leg(f"F{side}1", island(f"F{side}1", 80, 72), [s + V(-sx * 0.004, 0.006, 0), (s + e) / 2, e], [0.024, 0.021, 0.0175])
    leg(f"F{side}2", island(f"F{side}2", 68, 72), [e, (e + w) / 2, w], [0.0168, 0.0148, 0.0134])
    ellipsoid(f"F{side}2", island(f"F{side}paw", 56, 40), m(V(0.036, 0.0125, 0.129), sx), (0.019, 0.0125, 0.023), axis="z", n=8, rows=5)
    h, k_, hk, an = m(HIPJ, sx), m(KNEE, sx), m(HOCK, sx), m(ANKLE, sx)
    leg(f"B{side}1", island(f"B{side}1", 100, 80), [h + V(0, 0.012, -0.006), (h + k_) / 2, k_], [0.032, 0.028, 0.0205])
    leg(f"B{side}2", island(f"B{side}2", 68, 96), [k_, hk, an], [0.018, 0.0128, 0.0128])
    ellipsoid(f"B{side}2", island(f"B{side}paw", 56, 40), m(V(0.041, 0.0125, -0.104), sx), (0.019, 0.0125, 0.025), axis="z", n=8, rows=5)

# ---- the tail: three tubes, each run past its joint into the next, the last to a rounded tip
TAIL_R = [0.0172, 0.0152, 0.0132, 0.0082]
for i in range(3):
    a, b = TAIL[i], TAIL[i + 1] if i < 2 else TAIL_END
    leg(f"Tail{i + 1}", island(f"tail{i + 1}", 84, 64), [a, (a + b) / 2, b], [TAIL_R[i], (TAIL_R[i] + TAIL_R[i + 1]) / 2, TAIL_R[i + 1]], n=8)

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
    if part == "nose":
        return np.repeat(pal["nose"][None, :], n, 0)
    if part.endswith("in"):
        put(np.ones(n), pal["ear"])
        put(sm(0.55, 0.95, ST[:, 1]) * 0.6, pal["base"] if coat != "mike" else (pal["dark"] if part == "earLin" else pal["orange"]))
        return col
    # (its underside, chest, chin and muzzle: light)
    under = np.zeros(n)
    if part == "body":
        under = np.maximum(sm(-0.25, -0.7, ny), sm(0.1, 0.16, z) * sm(0.215, 0.19, y))
    elif part == "skull":
        under = sm(HEAD_C.y - 0.006, HEAD_C.y - 0.028, y) * sm(-0.2, 0.3, nz)
    elif part == "muzzle":
        under = sm(0.274, 0.262, y) * 0.8 + 0.2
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
        elif part == "skull":
            front = sm(0.2, 0.5, nz) * sm(HEAD_C.y + 0.008, HEAD_C.y + 0.02, y)
            dark = front * sm(0.45, 0.75, np.sin(2 * np.pi * x / 0.0155))
            back = sm(-0.1, -0.45, nz)
            dark = np.maximum(dark, back * sm(0.3, 0.6, np.sin(2 * np.pi * y / 0.019)))
            side = sm(0.5, 0.75, np.abs(nx)) * sm(-0.2, 0.2, nz)
            line = np.maximum(sm(0.0035, 0.0015, np.abs(y - (EYE_Y - 0.004) + 0.12 * (np.abs(x) - 0.03))),
                              sm(0.0035, 0.0015, np.abs(y - (EYE_Y - 0.016) + 0.1 * (np.abs(x) - 0.03))))
            dark = np.maximum(dark, side * line)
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
        if part == "skull":
            # (a patch over one eye and its ear black, over the other orange: as calicos so often are)
            orange = np.maximum(orange, sm(-0.004, 0.006, x) * sm(HEAD_C.y - 0.004, HEAD_C.y + 0.012, y) * (1 - sm(0.3, 0.7, nz) * sm(0.018, 0.006, np.abs(x))))
            black = np.maximum(black * (1 - orange), sm(0.004, -0.006, x) * sm(HEAD_C.y - 0.002, HEAD_C.y + 0.014, y) * (1 - sm(0.3, 0.7, nz) * sm(0.018, 0.006, np.abs(x))))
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
        elif part == "skull":
            v = (y - HEAD_C.y) - (0.03 - 1.6 * np.abs(x))
            white = np.maximum(white, sm(0.003, -0.003, v) * sm(0.0, 0.4, nz))
        elif part == "muzzle":
            white = np.ones(n)
        elif part.startswith("F"):
            white = np.maximum(white, sm(0.075, 0.06, y))
        elif part.startswith("B"):
            white = np.maximum(white, sm(0.05, 0.035, y))
        elif part.startswith("tail"):
            white = np.zeros(n)
        put(white, pal["light"])
    # (its fur: a fine grain, a little lighter along the light's side of each part)
    g = np.sin(x * 900 + np.sin(y * 700) * 2) * np.sin(z * 820 + x * 300)
    col = col * (1 + 0.035 * g)[:, None] * (0.96 + 0.06 * np.clip(ny, 0, 1))[:, None]
    return np.clip(col, 0, 1)


def part_of(name, isl_name):
    if name == "Body":
        return "body"
    if isl_name in ("skull", "muzzle", "nose", "eye"):
        return isl_name
    if isl_name.startswith("ear"):
        return isl_name
    if isl_name.startswith("tail"):
        return "tail"
    return isl_name[:2] + ("paw" if "paw" in isl_name else "")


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
          "FL1": SHOULDER, "FL2": ELBOW, "FR1": m(SHOULDER, -1), "FR2": m(ELBOW, -1),
          "BL1": HIPJ, "BL2": KNEE, "BR1": m(HIPJ, -1), "BR2": m(KNEE, -1)}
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
