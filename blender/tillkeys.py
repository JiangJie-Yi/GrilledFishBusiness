"""The shop's keys on their ring, hung on a little hook on the left side of the walnut stand under the till's tablet (tillKeys.glb; item 1589,
the owner's, 2026-12-13: 「public\\models\\keys key檔案有點大，記得重新拓完後都集中在側邊，像掛鑰匙圈那樣，然後統一由這支開啟或鎖這兩個抽屜。」;
first laid on the marble by item 1405).

The owner's four models, read from blender/sources/keys (out of git, not built into the site: they were 13 MB in public/) and never written
to; all CC BY 4.0, from Sketchfab, named in src/data/credits.ts and README.md:
    door_key.glb       "Door Key" by GUIBEL                 694 triangles
    key_with_tag.glb   "Key with Tag" by AxonFXDesigns      3,404 triangles: its key, its ring, its tag
    keys.glb           "Keys" by stfuaahil                  14,642 triangles: three keys, a ring, a name tag
    motorbike_key.glb  "Motorbike key" by sheffrator        1,048 triangles: its head, its blade
each brought to its size (SCALE: the door key 58 mm long, the set's longest key 56, the motorbike's 68; the tagged key is in metres already).

Made again as the shop's small things are (docs/MODELING.md): each key or tag a plate, its outline traced off the original (laid down its
thinnest way up, rays cast at it on a 0.1 mm grid, RES) and thinned to the points that keep its shape (the bow's round, the teeth, the tip;
TOL, at most CAP), its long runs cut so no face is a needle across it (MAX_EDGE), its ring hole real (the ring goes through it) and round
(HOLE points); its top filled and joined into quads, its sides a quad an edge, no fan anywhere. A key whose head is thicker than its blade
(STEP: the set's two plastic heads, the motorbike key's) is two heights with a step across it. The door key, the one that opens the stand's
drawers and goes to their locks, has its back too (its own place in the pictures: what's stamped on it isn't mirrored); the rest hang with
their back to the stand and have none. Their colour, their hollows' shade (ambient occlusion: the stamped code, the grooves, the teeth's
cuts) and their relief (a normal map) are baked from the original onto them (Cycles, the original selected to it), and what's steel and what's
plastic into a third picture: three pictures of SIZE for them all, each one's place packed; the motorbike key's maker's name painted out.

Hung (the owner's red line: the stand's left side): a brass arm (item 1979: seen from the till's own view, past the stand's front corner; an L hook 2 cm
off the side, behind it, till then) screwed to the side near its front (a 12-sided rosette, ROSE), out from it and round toward the front in one
sweep, tapering, its end along the side, its tip turned up, the ring on its end (round: RING sides, its wire RING_SIDES round), the keys and tags on the ring's
bottom, each flat to the side, one behind another as threaded (THREAD: outermost first), each turned a little its own way (its fan) so
each one's shape shows. The door key outermost, nearest the drawers.

Nodes (the game's axes: x across the stand, y up, z toward its front, where the drawers' locks are): TillKeys by the hook's end (the arm's foot on
the side at FOOT from it), TillKeyHook under it, TillKeySwing at the ring's hold on the hook's arm (the game swings it
about x), the ring and the hanging pieces under that (TillKeyRing, TillKeyTag, TillKeyTagKey, TillKeySetKey1..3, TillKeySetTag,
TillKeyBike), and TillKeyDoor, the door key, its own node: its origin on its blade's middle line where the blade leaves the bow (it goes
into a lock that far), its blade along its +x, its teeth up its +y, its stamped face to its +z.

Run (the owner's models read from <project path>/blender/sources/keys):
    blender -b --factory-startup --python blender/tillkeys.py -- <project path> [folder for looks] [the .glb made, elsewhere]
Writes public/models/tillKeys.glb and blender/tillkeys.blend (with the third argument: that .glb, its .blend beside it, or in its project's
blender folder if it's a project's public/models).
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, ladder_fill  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOOK = argv[1] if len(argv) > 1 and argv[1] else None
OUT = argv[2] if len(argv) > 2 else os.path.join(PROJECT, "public", "models", "tillKeys.glb")
SRC = os.path.join(PROJECT, "blender", "sources", "keys")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

RES = 0.0001        # the grid rays are cast on, in metres
TOL = 0.0003        # how far an outline's thinned points may stray from it (grown till there are CAP or fewer)
HOLE = 6            # a ring hole's points round
TD = 3900           # texels to a metre (a 58 mm key, 226 across)
SIZE = 512          # the pictures, square
PAD = 6             # texels between places in them
RING = 16           # the ring's sides round
RING_SIDES = 3      # and its wire's (a corner in toward its middle, where it hangs on the hook and goes through the holes)
ROSE = 12           # the hook's rosette's sides round

# (the file, its scale to metres, and its parts: the original's mesh, what it's called here, which piece it's of: parts of one piece are laid
# flat together and made one (the motorbike key's blade in its head))
MODELS = [
    ("door_key.glb", 0.058 / 1.8884, [("Key 3 lp_Material.003_0", "door", "door")]),
    ("key_with_tag.glb", 1.0, [("SM_Key_Key_0", "tagKey", "tagKey"), ("SM_KeyTag_KeyTag_0", "tag", "tag")]),
    ("keys.glb", 0.056 / 552.7712, [("Key_1_key_1_0", "setKey1", "setKey1"), ("key_2_key_2_0", "setKey2", "setKey2"),
                                     ("Key_3_key_3_0", "setKey3", "setKey3"), ("name_name_0", "setTag", "setTag")]),
    ("motorbike_key.glb", 0.068 / 2.0, [("defaultMaterial", "bikeBlade", "bike"), ("defaultMaterial.001", "bikeHead", "bike")]),
]
# (the node each piece is)
NODE = {"door": "TillKeyDoor", "tagKey": "TillKeyTagKey", "tag": "TillKeyTag", "setKey1": "TillKeySetKey1", "setKey2": "TillKeySetKey2",
        "setKey3": "TillKeySetKey3", "setTag": "TillKeySetTag", "bike": "TillKeyBike"}
# (the most points each one's outline keeps: a key's bow round, its teeth and tip; a tag's rounded corners), and the longest an edge of it may
# be (a long straight run cut so its top's faces aren't needles across it)
# (the door key and the motorbike key's runs left whole: the one has two faces and the other its step, and each would be over 100 triangles;
# a long thin triangle on a flat face shades as any other)
CAP = {"door": 18, "tagKey": 20, "tag": 14, "setKey1": 18, "setKey2": 18, "setKey3": 18, "setTag": 14, "bike": 18}
MAX_EDGE = {"door": 0.05, "tagKey": 0.011, "tag": 0.016, "setKey1": 0.011, "setKey2": 0.011, "setKey3": 0.011, "setTag": 0.013, "bike": 0.05}
# (a ring hole a little bigger than the original's, where the ring has to go through a thick plate at a slant; none so far)
HOLE_GROW = {}
# (two heights: the piece's head, thicker than its blade (the set's two keys with plastic heads, the motorbike key's head round its window),
# on the side its hole's on)
STEP = {"setKey1", "setKey2", "bike"}
# (the one with its back: it goes to the locks, and turns in them)
BOTH = {"door"}


def load(file, scale):
    """the model's meshes in metres, each an object of its own (its place put into its points), named as the original's"""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, file))
    bpy.context.view_layer.update()
    new = [o for o in bpy.data.objects if o not in before]
    out = {}
    for o in new:
        if o.type != "MESH":
            continue
        me = o.data.copy()
        me.transform(Matrix.Scale(scale, 4) @ o.matrix_world)
        p = bpy.data.objects.new("hi_" + o.name, me)
        sc.collection.objects.link(p)
        out[o.name] = p
    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
    return out


def lay_flat(objs):
    """`objs` turned together to lie their thinnest way up, their longest along x, their middle over the origin, their foot on z 0"""
    V = np.vstack([np.array([v.co[:] for v in o.data.vertices]) for o in objs])
    c = V.mean(0)
    _, _, Wt = np.linalg.svd(V - c, full_matrices=False)
    x, y = Wt[0], Wt[1]
    z = np.cross(x, y)
    R = Matrix(((*x, 0), (*y, 0), (*z, 0), (0, 0, 0, 1))) @ Matrix.Translation(Vector(-c))
    for o in objs:
        o.data.transform(R)
    V = np.vstack([np.array([v.co[:] for v in o.data.vertices]) for o in objs])
    lo, hi = V.min(0), V.max(0)
    T = Matrix.Translation(Vector((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    for o in objs:
        o.data.transform(T)
        o.data.update()


def cast(objs, x0, y0, nx, ny):
    """rays down and up at `objs` on the grid from (x0, y0): their top and their bottom where they are (nan where they aren't)"""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    top = np.full((ny, nx), np.nan, np.float32)
    bot = np.full((ny, nx), np.nan, np.float32)
    dn, up = Vector((0, 0, -1)), Vector((0, 0, 1))
    for o in objs:
        bvh = BVHTree.FromObject(o, dg)
        V = np.array([v.co[:] for v in o.data.vertices])
        zt, zb = V[:, 2].max() + 0.01, V[:, 2].min() - 0.01
        for i in range(ny):
            y = y0 + (i + 0.5) * RES
            for j in range(nx):
                x = x0 + (j + 0.5) * RES
                h = bvh.ray_cast(Vector((x, y, zt)), dn)
                if h[0] is None:
                    continue
                h2 = bvh.ray_cast(Vector((x, y, zb)), up)
                b = h2[0].z if h2[0] is not None else h[0].z
                top[i, j] = h[0].z if np.isnan(top[i, j]) else max(top[i, j], h[0].z)
                bot[i, j] = b if np.isnan(bot[i, j]) else min(bot[i, j], b)
    return top, bot


def grow(m, n):
    """the mask grown by n steps (its 8 neighbours each step)"""
    for _ in range(n):
        p = np.pad(m, 1)
        m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:] | p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:]
    return m


def shrink(m, n):
    return ~grow(~m, n)


def blobs(m):
    """the mask's 4-connected pieces, as labels (0 none) and their sizes"""
    lab = np.zeros(m.shape, np.int32)
    sizes = [0]
    k = 0
    for i, j in zip(*np.nonzero(m)):
        if lab[i, j]:
            continue
        k += 1
        st = [(i, j)]
        lab[i, j] = k
        n = 0
        while st:
            a, b = st.pop()
            n += 1
            for da, db in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                c, d = a + da, b + db
                if 0 <= c < m.shape[0] and 0 <= d < m.shape[1] and m[c, d] and not lab[c, d]:
                    lab[c, d] = k
                    st.append((c, d))
        sizes.append(n)
    return lab, sizes


def otsu(vals):
    """the cut between a thing's two thicknesses (Otsu's)"""
    v = np.sort(vals)
    best, cut = -1.0, v[len(v) // 2]
    for q in np.linspace(0.05, 0.95, 91):
        t = np.quantile(v, q)
        a, b = v[v <= t], v[v > t]
        if not len(a) or not len(b):
            continue
        s = len(a) * len(b) * (a.mean() - b.mean()) ** 2
        if s > best:
            best, cut = s, t
    return cut


# ---- an outline off a mask: marching squares, each run with what's in on its left (outlines round, holes the other way)
SEG = {1: [(0, 3)], 2: [(1, 0)], 3: [(1, 3)], 4: [(2, 1)], 5: [(0, 3), (2, 1)], 6: [(2, 0)], 7: [(2, 3)], 8: [(3, 2)], 9: [(0, 2)],
       10: [(1, 0), (3, 2)], 11: [(1, 2)], 12: [(3, 1)], 13: [(0, 1)], 14: [(3, 0)]}
EDGE = {0: (0, 1), 1: (1, 2), 2: (2, 1), 3: (1, 0)}


def trace(mask):
    m = np.pad(mask, 1).astype(np.int8)
    case = m[:-1, :-1] + 2 * m[:-1, 1:] + 4 * m[1:, 1:] + 8 * m[1:, :-1]
    nxt = {}
    for i, j in zip(*np.nonzero((case > 0) & (case < 15))):
        for e0, e1 in SEG[int(case[i, j])]:
            a, b = EDGE[e0], EDGE[e1]
            nxt[(2 * i + a[0], 2 * j + a[1])] = (2 * i + b[0], 2 * j + b[1])
    loops = []
    while nxt:
        s, t = nxt.popitem()
        loop = [s]
        while t != s:
            loop.append(t)
            t = nxt.pop(t)
        # (half steps of the padded grid to the grid's own: a point's row and column)
        loops.append(np.array([(r / 2 - 1 + 0.5, c / 2 - 1 + 0.5) for r, c in loop], np.float64))
    return loops


def dp(P, tol):
    keep = np.zeros(len(P), bool)
    keep[0] = keep[-1] = True
    st = [(0, len(P) - 1)]
    while st:
        i, j = st.pop()
        if j <= i + 1:
            continue
        a, b = P[i], P[j]
        ab = b - a
        L = math.hypot(*ab)
        s = P[i + 1:j] - a
        d = np.hypot(s[:, 0], s[:, 1]) if L < 1e-12 else np.abs(s[:, 0] * ab[1] - s[:, 1] * ab[0]) / L
        k = int(np.argmax(d))
        if d[k] > tol:
            keep[i + 1 + k] = True
            st += [(i, i + 1 + k), (i + 1 + k, j)]
    return P[keep]


def thin(P, tol, cap):
    """a closed outline thinned to the points that keep it within `tol` (grown till it's `cap` or fewer)"""
    j = int(np.argmax(np.hypot(*(P - P[0]).T)))
    while True:
        a = dp(P[:j + 1], tol)
        b = dp(np.vstack([P[j:], P[:1]]), tol)
        out = np.vstack([a[:-1], b[:-1]])
        if len(out) <= cap:
            return out
        tol *= 1.15


def area(P):
    x, y = P[:, 0], P[:, 1]
    return 0.5 * float(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))


def round_hole(P, n, grow_by=1.0):
    """a hole's outline made round again with `n` points evenly along it (its own shape kept: a slot stays a slot), grown about its middle,
    still the other way round (what's in on its left)"""
    Q = np.vstack([P, P[:1]])
    seg = np.hypot(*np.diff(Q, axis=0).T)
    s = np.concatenate([[0], np.cumsum(seg)])
    # (from its top point, so a round hole's points sit the same way on each piece)
    k0 = int(np.argmax(P[:, 1]))
    at = (s[k0] + np.arange(n) * s[-1] / n) % s[-1]
    out = np.column_stack([np.interp(at, s, Q[:, 0]), np.interp(at, s, Q[:, 1])])
    c = out.mean(0)
    return c + (out - c) * grow_by


def split_long(P, longest):
    """a closed outline with every edge longer than `longest` cut evenly into as many as it takes"""
    out = []
    for k in range(len(P)):
        a, b = P[k], P[(k + 1) % len(P)]
        n = max(1, int(math.ceil(math.hypot(*(b - a)) / longest)))
        for i in range(n):
            out.append(a + (b - a) * (i / n))
    return np.array(out)


def clip(P, x, keep_left):
    """the outline's part on one side of the line x (Sutherland-Hodgman: the cut along the line itself, its two ends added)"""
    inside = (lambda p: p[0] <= x + 1e-12) if keep_left else (lambda p: p[0] >= x - 1e-12)
    out = []
    for k in range(len(P)):
        a, b = P[k], P[(k + 1) % len(P)]
        ia, ib = inside(a), inside(b)
        if ia:
            out.append(a)
        if ia != ib:
            t = (x - a[0]) / (b[0] - a[0])
            out.append(np.array([x, a[1] + t * (b[1] - a[1])]))
    # (points the cut left on top of each other, one)
    Q = [out[0]]
    for p in out[1:]:
        if math.hypot(*(p - Q[-1])) > 1e-7:
            Q.append(p)
    if math.hypot(*(Q[0] - Q[-1])) < 1e-7:
        Q.pop()
    return np.array(Q)


# ---- the originals, each laid flat, cast as one piece
TMP = bpy.app.tempdir
pieces = {}      # name -> dict(hi objects, grid, top, bot, ...)
for file, scale, plist in MODELS:
    hi = load(file, scale)
    groups = {}
    for src, name, group in plist:
        groups.setdefault(group, []).append((src, name))
    for group, members in groups.items():
        objs = [hi[s] for s, _ in members]
        lay_flat(objs)
        for (src, name), o in zip(members, objs):
            o.name = "hi_" + name
        pieces[group] = {"hi": objs, "parts": [n for _, n in members]}
    for s, o in hi.items():
        if not any(o in P["hi"] for P in pieces.values()):
            bpy.data.objects.remove(o, do_unlink=True)

for name, P in pieces.items():
    V = np.vstack([np.array([v.co[:] for v in o.data.vertices]) for o in P["hi"]])
    lo, hi_ = V.min(0), V.max(0)
    P["box"] = (lo, hi_)
    x0, y0 = lo[0] - 4 * RES, lo[1] - 4 * RES
    nx, ny = int((hi_[0] - x0) / RES) + 5, int((hi_[1] - y0) / RES) + 5
    top, bot = cast(P["hi"], x0, y0, nx, ny)
    m = ~np.isnan(top)
    th = np.where(m, top - bot, 0)
    P.update(grid=(x0, y0, nx, ny), top=top, bot=bot, mask=m, th=th)
    # (its outline and its ring hole (the biggest; specks of the cast dropped))
    outer, holes = None, []
    for L in trace(m):
        Q = np.column_stack([x0 + L[:, 1] * RES, y0 + L[:, 0] * RES])
        a = area(Q)
        if a > 0 and (outer is None or a > area(outer)):
            outer = Q
        elif a < -1.2e-6:
            holes.append(Q)
    hole = min(holes, key=area)      # (the most negative: the biggest)
    P["outer"] = split_long(thin(outer, TOL, CAP[name]), MAX_EDGE[name])
    P["hole"] = round_hole(thin(hole, TOL * 0.5, 40), HOLE, HOLE_GROW.get(name, 1.0))
    P["hole_c"] = P["hole"].mean(0)
    # (its thicknesses: one, or a head and a blade either side of where the head ends, the head on its hole's side)
    if name in STEP:
        cut = otsu(th[m])
        thick = m & (th > cut)
        lab, sizes = blobs(grow(shrink(thick, 2), 2))
        thick = (lab == int(np.argmax(sizes))) & m
        cols = np.nonzero(thick.any(0))[0]
        head_left = P["hole_c"][0] < (lo[0] + hi_[0]) / 2
        # (where the head ends: past the hole, the first column across the piece mostly thin)
        share = thick.sum(0) / np.maximum(1, m.sum(0))
        hc = int((P["hole_c"][0] - x0) / RES)
        run = range(hc, nx) if head_left else range(hc, -1, -1)
        edge = next(j for j in run if m[:, j].any() and share[j] < 0.5)
        xs = x0 + edge * RES
        # (not within 0.6 mm of a point the outline already has, or the cut leaves a sliver of an edge there: moved on toward the blade)
        pts = np.vstack([P["outer"], P["hole"]])
        while np.min(np.abs(pts[:, 0] - xs)) < 0.0006:
            xs += 0.0001 if head_left else -0.0001
        assert (P["hole"][:, 0] < xs).all() if head_left else (P["hole"][:, 0] > xs).all(), name + ": its hole across its step"
        head = thick
        blade = m & ~grow(thick, 2) & ((np.arange(nx)[None, :] > edge + 4) if head_left else (np.arange(nx)[None, :] < edge - 4))
        P["step"] = (xs, head_left)
        P["z"] = {"head": (float(np.median(bot[shrink(head, 2)])), float(np.median(top[shrink(head, 2)]))),
                  "blade": (float(np.median(bot[blade])), float(np.median(top[blade])))}
    else:
        P["z"] = {"head": (float(np.percentile(bot[m], 5)), float(np.percentile(top[m], 95)))}
    print("PIECE", name, "outline", len(P["outer"]), "hole", len(P["hole"]), "hole mm", tuple(np.round((P["hole"].max(0) - P["hole"].min(0)) * 1000, 1)),
          "z mm", {k: tuple(round(v * 1000, 2) for v in z) for k, z in P["z"].items()}, "step", P.get("step"))


# ---- the low ones
def region_fill(bm, loops, z, uvl, uv):
    """`loops` (an outline and its hole, in order with what's in on their left) at height z, its top filled and joined into quads; the
    verts of each loop, and the faces"""
    vlists, edges = [], []
    for L in loops:
        vs = [bm.verts.new((float(x), float(y), z)) for x, y in L]
        vlists.append(vs)
        edges += [bm.edges.new((vs[k], vs[(k + 1) % len(vs)])) for k in range(len(vs))]
    res = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges, normal=(0, 0, 1))
    faces = [f for f in res["geom"] if isinstance(f, bmesh.types.BMFace)]
    for f in faces:
        f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()
    bmesh.ops.beautify_fill(bm, faces=faces, edges=list({e for f in faces for e in f.edges if not e.is_boundary}), use_restrict_tag=False)
    faces = [f for f in bm.faces if f.is_valid and all(abs(v.co.z - z) < 1e-9 for v in f.verts) and any(v in vlists[0] for v in f.verts)]
    bmesh.ops.join_triangles(bm, faces=faces, angle_face_threshold=math.radians(2), angle_shape_threshold=math.radians(40))
    bm.normal_update()
    faces = [f for f in bm.faces if f.is_valid and all(abs(v.co.z - z) < 1e-9 for v in f.verts) and f.normal.z > 0.5 and any(v in vlists[0] for v in f.verts)]
    for f in faces:
        for lp in f.loops:
            lp[uvl].uv = uv(lp.vert.co.x, lp.vert.co.y)
    return vlists, faces


def walls(bm, vs, z0, uvl, uv, skip=None, bottoms=None):
    """a loop's sides down from its top verts `vs` to z0 (a quad an edge, facing out of what it's round), but the edges `skip` says are
    inside the piece; the bottom verts shared through `bottoms` (keyed by place)"""
    bottoms = {} if bottoms is None else bottoms
    n = len(vs)

    def low(v):
        k = (round(v.co.x, 7), round(v.co.y, 7), round(z0, 7))
        if k not in bottoms:
            bottoms[k] = bm.verts.new((v.co.x, v.co.y, z0))
        return bottoms[k]
    out = []
    for k in range(n):
        a, b = vs[k], vs[(k + 1) % n]
        if skip is not None and skip(a, b):
            continue
        f = bm.faces.new((b, a, low(a), low(b)))
        for lp in f.loops:
            lp[uvl].uv = uv(lp.vert.co.x, lp.vert.co.y)
        out.append(f)
    return out


lows = {}
for name, P in pieces.items():
    lo, hi_ = P["box"]
    me = bpy.data.meshes.new("lo_" + name)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    X0, Y0 = lo[0] - 0.0006, lo[1] - 0.0006
    X1, Y1 = hi_[0] + 0.0006, hi_[1] + 0.0006
    w, h = max(8, int(math.ceil((X1 - X0) * TD))), max(8, int(math.ceil((Y1 - Y0) * TD)))
    # (its place in the pictures: its top, and over it its back (mirrored, so it reads the right way round from behind) if it has one)
    H = 2 * h + PAD if name in BOTH else h
    P["cell"] = (w, H)
    P["split"] = (h / H, (h + PAD) / H)
    uv_top = lambda x, y, X0=X0, Y0=Y0, X1=X1, Y1=Y1, h=h, H=H: ((x - X0) / (X1 - X0), (y - Y0) / (Y1 - Y0) * h / H)
    uv_bot = lambda x, y, X0=X0, Y0=Y0, X1=X1, Y1=Y1, h=h, H=H: ((X1 - x) / (X1 - X0), (h + PAD + (y - Y0) / (Y1 - Y0) * h) / H)
    outer, hole = P["outer"], P["hole"]
    bottoms = {}
    if "step" in P:
        xs, head_left = P["step"]
        head_poly, blade_poly = clip(outer, xs, head_left), clip(outer, xs, not head_left)
        (zh0, zh1), (zb0, zb1) = P["z"]["head"], P["z"]["blade"]
        on_cut = lambda a, b, xs=xs: abs(a.co.x - xs) < 1e-7 and abs(b.co.x - xs) < 1e-7
        hv, _ = region_fill(bm, [head_poly, hole], zh1, uvl, uv_top)
        bv, _ = region_fill(bm, [blade_poly], zb1, uvl, uv_top)
        walls(bm, hv[0], zh0, uvl, uv_top, on_cut, bottoms)
        walls(bm, hv[1], zh0, uvl, uv_top, None, bottoms)
        bfeet = {}
        walls(bm, bv[0], zb0, uvl, uv_top, on_cut, bfeet)
        # (the step: the blade's top up to the head's, across where the head ends, facing the blade)
        hc = [v for v in hv[0] if abs(v.co.x - xs) < 1e-7]
        bc = [v for v in bv[0] if abs(v.co.x - xs) < 1e-7]
        for va in bc:
            vb = min(hc, key=lambda v: abs(v.co.y - va.co.y))
            va.co.y = vb.co.y
        bc.sort(key=lambda v: v.co.y)
        hc.sort(key=lambda v: v.co.y)
        for k in range(len(bc) - 1):
            lo_a, lo_b = bc[k], bc[k + 1]
            up_a = min(hc, key=lambda v: abs(v.co.y - lo_a.co.y))
            up_b = min(hc, key=lambda v: abs(v.co.y - lo_b.co.y))
            # (facing the blade: +x if the head's on the left)
            quad = (lo_a, lo_b, up_b, up_a) if head_left else (lo_b, lo_a, up_a, up_b)
            f = bm.faces.new(quad)
            for lp in f.loops:
                lp[uvl].uv = uv_top(lp.vert.co.x, lp.vert.co.y)
            # (and under the blade, its foot down to the head's: the head's end where the blade leaves it, closed)
            foot = lambda v, z, feet: feet[(round(v.co.x, 7), round(v.co.y, 7), round(z, 7))]
            fa, fb = foot(lo_a, zb0, bfeet), foot(lo_b, zb0, bfeet)
            ha, hb = foot(up_a, zh0, bottoms), foot(up_b, zh0, bottoms)
            quad = (ha, hb, fb, fa) if head_left else (hb, ha, fa, fb)
            f = bm.faces.new(quad)
            for lp in f.loops:
                lp[uvl].uv = uv_top(lp.vert.co.x, lp.vert.co.y)
        P["zmid"] = (zh0 + zh1) / 2
    else:
        z0, z1 = P["z"]["head"]
        tv, _ = region_fill(bm, [outer, hole], z1, uvl, uv_top)
        for vs in tv:
            walls(bm, vs, z0, uvl, uv_top, None, bottoms)
        if name in BOTH:
            # (its back: the same outline at its foot, filled facing down, its own place in the pictures)
            bv, bf = region_fill(bm, [outer, hole], z0 - 1e-5, uvl, uv_bot)
            for f in bf:
                f.normal_flip()
                for lp in f.loops:
                    lp[uvl].uv = uv_bot(lp.vert.co.x, lp.vert.co.y)
            # (its points one with the sides' feet)
            for vs in bv:
                for v in vs:
                    v.co.z = z0
            bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=2e-6)
        P["zmid"] = (z0 + z1) / 2
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-7)
    bm.normal_update()
    # (its quads cut the better way, so what's drawn is what's made)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="BEAUTY")
    for f in bm.faces:
        f.smooth = False
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("lo_" + name, me)
    sc.collection.objects.link(o)
    P["lo"] = o
    P["uv"] = (X0, Y0, X1, Y1)
    print("LOW", name, "tris", len(me.polygons), "cell", P["cell"])

# ---- the pictures' places: each piece's cell, and two little patches of plain metal for the ring and the hook, packed in rows, tallest first
PATCH = {"ring": ((0.74, 0.75, 0.77), 0.3, 1.0), "hook": ((0.86, 0.71, 0.34), 0.32, 0.8)}  # (the drawers' own pulls' brass as the room lights it: all metal, it was copper by them)
fit = 1.0
while True:
    cells = {n: (max(8, int(P["cell"][0] * fit)), max(8, int(P["cell"][1] * fit))) for n, P in pieces.items()}
    for n in PATCH:
        cells[n] = (16, 16)
    order = sorted(cells, key=lambda n: -cells[n][1])
    x = y = rowh = 0
    place = {}
    ok = True
    for n in order:
        w, h = cells[n]
        if x + w + PAD > SIZE:
            x, y, rowh = 0, y + rowh + PAD, 0
        if y + h + PAD > SIZE or w + PAD > SIZE:
            ok = False
            break
        place[n] = (x + PAD // 2, y + PAD // 2)
        x += w + PAD
        rowh = max(rowh, h)
    if ok:
        break
    fit *= 0.96
for n, P in pieces.items():
    P["cell"] = cells[n]
print("PACKED at", round(fit, 3), "of", TD, "texels a metre")

# ---- baked: each piece's colour, its hollows' shade, its relief, and its steel or plastic, from the original onto its own picture
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.render.bake.margin = 3


def target(o, img):
    m = bpy.data.materials.new("bake_" + img.name)
    m.use_nodes = True
    t = m.node_tree.nodes.new("ShaderNodeTexImage")
    t.image = img
    m.node_tree.nodes.active = t
    o.data.materials.clear()
    o.data.materials.append(m)


def emit_from(mats, what):
    """the originals' materials glowing with their own `what` (Base Color, Metallic or Roughness, as fed to it; AO: their own hollows' shade,
    of themselves alone), to be baked as it is (a metal's colour isn't in Cycles' diffuse colour: none of it is diffuse); undone with the result"""
    undo = []
    for m in mats:
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        made, ln = [], None
        if what == "AO":
            ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
            ao.only_local = True
            ao.samples = 24
            ao.inputs["Distance"].default_value = 0.004
            made.append(ao)
            ln = nt.links.new(ao.outputs["AO"], b.inputs["Emission Color"])
        elif b.inputs[what].is_linked:
            ln = nt.links.new(b.inputs[what].links[0].from_socket, b.inputs["Emission Color"])
        else:
            v = b.inputs[what].default_value
            b.inputs["Emission Color"].default_value = tuple(v) if what == "Base Color" else (v, v, v, 1)
        old = b.inputs["Emission Strength"].default_value
        b.inputs["Emission Strength"].default_value = 1.0
        undo.append((nt, b, ln, old, made))
    return undo


def unemit(undo):
    for nt, b, ln, old, made in undo:
        if ln is not None:
            nt.links.remove(ln)
        for n in made:
            nt.nodes.remove(n)
        b.inputs["Emission Color"].default_value = (0, 0, 0, 1)
        b.inputs["Emission Strength"].default_value = old


def pixels(img):
    a = np.empty(img.size[0] * img.size[1] * 4, np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(img.size[1], img.size[0], 4)


UNBAKED = np.array([1.0, 0.0, 1.0, 1.0], np.float32)   # (what a texel's left as where no bake reached it)


def covered(P):
    """which texels of its cell are on it: its mask as seen from its top's place (and its back's, over it, mirrored, if it has one)"""
    w, H = P["cell"]
    a, b = P["split"]
    h = max(1, int(round(H * a)))
    X0, Y0, X1, Y1 = P["uv"]
    x0, y0, nx, ny = P["grid"]
    m = P["mask"]
    yy, xx = np.mgrid[0:h, 0:w]
    gi = np.clip(np.round((Y0 + (yy + 0.5) / h * (Y1 - Y0) - y0) / RES - 0.5).astype(int), 0, ny - 1)
    gj = np.clip(np.round((X0 + (xx + 0.5) / w * (X1 - X0) - x0) / RES - 0.5).astype(int), 0, nx - 1)
    top = m[gi, gj]
    out = np.zeros((H, w), bool)
    out[:h] = top
    if b < 1:
        r0 = int(round(H * b))
        n = min(h, H - r0)
        out[r0:r0 + n] = top[:n, ::-1]
    return out


def spread(a, have, rings=6):
    """`a`'s texels on the piece spread out past its edge, a ring at a time (its neighbours' mean), so nothing off it comes in as it's drawn small"""
    a, have = a.copy(), have.copy()
    for _ in range(rings):
        acc = np.zeros_like(a)
        cnt = np.zeros(have.shape, np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            acc += np.roll(a * have[..., None], (dy, dx), (0, 1))
            cnt += np.roll(have, (dy, dx), (0, 1))
        g = ~have & (cnt > 0)
        a[g] = acc[g] / cnt[g][:, None]
        have = have | g
    return a, have


def bake(P, kind, samples, colour_space="sRGB"):
    w, h = P["cell"]
    img = bpy.data.images.new("%s_%s" % (P["lo"].name, kind), w, h, alpha=False, float_buffer=False)
    img.colorspace_settings.name = colour_space
    img.pixels.foreach_set(np.tile(UNBAKED, w * h))
    target(P["lo"], img)
    # (only it and its own original seen: the pieces all lie about the origin, in one another)
    for o in sc.objects:
        o.hide_render = o not in P["hi"] and o is not P["lo"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in P["hi"]:
        o.select_set(True)
    P["lo"].select_set(True)
    bpy.context.view_layer.objects.active = P["lo"]
    sc.cycles.samples = samples
    if kind == "normal":
        bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", use_selected_to_active=True, cage_extrusion=0.0006, max_ray_distance=0.006)
    else:
        mats = {s.material for o in P["hi"] for s in o.material_slots if s.material}
        undo = emit_from(list(mats), kind)
        try:
            bpy.ops.object.bake(type="EMIT", use_selected_to_active=True, cage_extrusion=0.0006, max_ray_distance=0.006)
        finally:
            unemit(undo)
    return pixels(img)


for name, P in pieces.items():
    P["px"] = {k: bake(P, k, s, cs) for k, s, cs in (("Base Color", 1, "sRGB"), ("AO", 8, "Non-Color"), ("normal", 4, "Non-Color"),
                                                      ("Metallic", 1, "Non-Color"), ("Roughness", 1, "Non-Color"))}
    P["px"]["colour"] = P["px"].pop("Base Color")
    P["px"]["ao"] = P["px"].pop("AO")
    P["have"] = covered(P)
    print("BAKED", name, "texels on it", int(P["have"].sum()), "of", P["have"].size)
for o in sc.objects:
    o.hide_render = False

# ---- the motorbike key's head: its window's lettering (the maker's name) painted out, its colour and its relief flat there
bk = pieces.get("bike")
if bk:
    x0, y0, nx, ny = bk["grid"]
    xs, head_left = bk["step"]
    m, th = bk["mask"], bk["th"]
    head = m & ((np.arange(nx)[None, :] * RES + x0 < xs) if head_left else (np.arange(nx)[None, :] * RES + x0 > xs))
    cut = otsu(th[head])
    thick = head & (th > cut)
    lab, sizes = blobs(grow(shrink(thick, 2), 2))
    rim = (lab == int(np.argmax(sizes))) & head
    win = head & ~rim & shrink(head, 6) & ~grow(rim, 3)
    w, h = bk["cell"]
    X0, Y0, X1, Y1 = bk["uv"]
    yy, xx = np.mgrid[0:h, 0:w]
    gi = np.clip(np.round((Y0 + (yy + 0.5) / h * (Y1 - Y0) - y0) / RES - 0.5).astype(int), 0, ny - 1)
    gj = np.clip(np.round((X0 + (xx + 0.5) / w * (X1 - X0) - x0) / RES - 0.5).astype(int), 0, nx - 1)
    tw = win[gi, gj]
    if tw.any():
        c = bk["px"]["colour"]
        c[tw, :3] = np.median(c[tw, :3], axis=0)
        bk["px"]["normal"][tw, :3] = (0.5, 0.5, 1.0)
        for k in ("ao", "Metallic", "Roughness"):
            bk["px"][k][tw, :3] = np.median(bk["px"][k][tw, :3], axis=0)
        print("PAINTED_OUT bike texels", int(tw.sum()))

col = np.zeros((SIZE, SIZE, 4), np.float32)
nrm = np.tile(np.array([0.5, 0.5, 1.0, 1.0], np.float32), (SIZE, SIZE, 1))
orm = np.tile(np.array([1.0, 0.5, 0.0, 1.0], np.float32), (SIZE, SIZE, 1))
for n, P in pieces.items():
    px, py = place[n]
    w, h = P["cell"]
    c, ao, nm, me_, ro = (P["px"][k] for k in ("colour", "ao", "normal", "Metallic", "Roughness"))
    have = P["have"]
    shade = 0.55 + 0.45 * np.clip(ao[..., :1], 0, 1)
    cc = c.copy()
    cc[..., :3] = np.clip(c[..., :3] * shade, 0, 1)
    # (what the bake missed (outside its islands, or no ray found it): the piece's own middle colour, flat)
    mid = np.median(cc[have, :3], axis=0) if have.any() else np.array([0.6, 0.6, 0.6])
    cc, got = spread(cc, have)
    cc[~got, :3] = mid
    cc[..., 3] = 1
    nn, got = spread(nm, have, 3)
    nn[~got] = (0.5, 0.5, 1.0, 1.0)
    oo = np.zeros_like(c)
    oo[..., 0] = 1.0
    rs, got = spread(ro, have)
    ms, _ = spread(me_, have)
    oo[..., 1] = np.where(got, np.clip(rs[..., 0], 0.08, 1.0), np.median(ro[have, 0]) if have.any() else 0.5)
    oo[..., 2] = np.where(got, np.clip(ms[..., 0], 0, 1), np.median(me_[have, 0]) if have.any() else 0.0)
    oo[..., 3] = 1
    col[py:py + h, px:px + w] = cc
    nrm[py:py + h, px:px + w] = nn
    orm[py:py + h, px:px + w] = oo
    # (and its points moved to its place there)
    for d in P["lo"].data.uv_layers.active.data:
        d.uv = ((px + d.uv[0] * w) / SIZE, (py + d.uv[1] * h) / SIZE)
    print("PLACED", n, "at", (px, py), "size", (w, h), "metal", round(float(np.median(me_[have, 0])), 2) if have.any() else None,
          "rough", round(float(np.median(ro[have, 0])), 2) if have.any() else None)
for n, (rgb, rough, metal) in PATCH.items():
    px, py = place[n]
    col[py - 2:py + 18, px - 2:px + 18, :3] = rgb
    col[py - 2:py + 18, px - 2:px + 18, 3] = 1
    orm[py - 2:py + 18, px - 2:px + 18, 1] = rough
    orm[py - 2:py + 18, px - 2:px + 18, 2] = metal
PATCH_UV = {n: ((place[n][0] + 8) / SIZE, (place[n][1] + 8) / SIZE) for n in PATCH}


def picture(name, a, data):
    img = bpy.data.images.new(name, SIZE, SIZE, alpha=False)
    img.colorspace_settings.name = "Non-Color" if data else "sRGB"
    img.pixels.foreach_set(a.ravel())
    img.pack()
    return img


COL, NRM, ORM = picture("TillKeysColour", col, False), picture("TillKeysNormal", nrm, True), picture("TillKeysSteel", orm, True)
mat = bpy.data.materials.new("TillKeys")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
tc = nt.nodes.new("ShaderNodeTexImage")
tc.image = COL
nt.links.new(tc.outputs["Color"], bsdf.inputs["Base Color"])
tn = nt.nodes.new("ShaderNodeTexImage")
tn.image = NRM
nm_ = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(tn.outputs["Color"], nm_.inputs["Color"])
nt.links.new(nm_.outputs["Normal"], bsdf.inputs["Normal"])
to = nt.nodes.new("ShaderNodeTexImage")
to.image = ORM
sep = nt.nodes.new("ShaderNodeSeparateColor")
nt.links.new(to.outputs["Color"], sep.inputs["Color"])
nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])
for P in pieces.values():
    P["lo"].data.materials.clear()
    P["lo"].data.materials.append(mat)


def look_setup():
    """a camera, a sun and a soft world for the looks (made once)"""
    if "cam" in bpy.data.objects:
        return bpy.data.objects["cam"]
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    light = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    light.data.energy = 3.5
    light.rotation_euler = (math.radians(50), 0, math.radians(-60))
    sc.collection.objects.link(light)
    sc.world = bpy.data.worlds.new("w")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
    return cam


if LOOK:
    # (the wiring: each piece laid flat in a row, a wireframe over it, seen from straight above)
    os.makedirs(LOOK, exist_ok=True)
    eng = sc.render.engine
    sc.render.engine = "BLENDER_EEVEE"
    cam = look_setup()
    hidden = [o for o in sc.objects if o.type == "MESH"]
    for o in hidden:
        o.hide_render = True
    wmat = bpy.data.materials.new("wire")
    wmat.diffuse_color = (0, 0, 0, 1)
    wmat.use_nodes = True
    wmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0, 0, 0, 1)
    sheet = []
    for k, name in enumerate(["door", "tag", "bike", "setKey2", "setKey3", "setKey1", "tagKey", "setTag"]):
        o = pieces[name]["lo"]
        for wire in (False, True):
            cp = bpy.data.objects.new("sheet_%s_%d" % (name, wire), o.data.copy())
            sc.collection.objects.link(cp)
            cp.location = (0.08 * (k % 4) - 0.12, 0.04 - 0.08 * (k // 4), 0.0 if not wire else 0.0001)
            if wire:
                mod = cp.modifiers.new("w", "WIREFRAME")
                mod.thickness = 0.00016
                cp.data.materials.clear()
                cp.data.materials.append(wmat)
            sheet.append(cp)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 0.34
    cam.location = (0.0, 0.0, 0.5)
    cam.rotation_euler = (0, 0, 0)
    cam.data.clip_start = 0.001
    sc.render.resolution_x, sc.render.resolution_y = 1600, 800
    sc.render.filepath = os.path.join(LOOK, "keys-wiring.png")
    bpy.ops.render.render(write_still=True)
    for o in sheet:
        bpy.data.objects.remove(o, do_unlink=True)
    for o in hidden:
        o.hide_render = False
    sc.render.engine = eng

# ---- hung. All of it worked out in the game's axes (x across the stand, y up, z toward its front), the hook's end 2 cm out along -x from the
# origin, the arm's foot on the stand's side at FOOT (the side's outside the plane x FOOT[0]), then turned into Blender's (x, -z, y) to be written
C = np.array([[1.0, 0, 0], [0, 0, -1.0], [0, 1.0, 0]])     # (a game direction as Blender's)
ROSE_R, ROSE_T, ROSE_OFF = 0.0072, 0.0018, 0.0002   # (the rosette: its radius, how thick, how far off the side its back is)
WIRE_R = 0.0011                                     # (the hook's wire, where the ring hangs on it)
FOOT = (0.040, -0.034)                              # (the arm's foot on the side: its x, z)
FOOT_R, ARM_SIDES = 0.0021, 6                       # (as thick there, and its sides round)
SHANK = 0.0205                                      # (how far its end's middle line is out from the origin)
UPTURN = 0.002                                      # (its tip's bend)
ARM_END = 0.0075                                    # (where its arm turns up, along it (z))
RING_R, RING_W = 0.0185, 0.0008                     # (the ring: its middle line's radius, its wire's)
RING_Z = 0.0055                                     # (where it hangs along the arm)
HOLD = WIRE_R + RING_W + 0.00015                    # (its wire's middle above the arm's at its top, a hair clear of it)
SWING = np.array([-SHANK, WIRE_R, RING_Z])          # (where it hangs from: the top of the arm under the ring; the game swings it about x)
RING_C = np.array([-SHANK, HOLD - RING_R, RING_Z])  # (its middle)
GAP = 0.00045                                       # (between one piece and the next along the ring)
# (threaded on the ring outermost first, each one's fan: its length from straight down toward the front (+z) by that many degrees)
THREAD = [("door", 10.0), ("tag", -26.0), ("bike", 3.0), ("setKey2", -14.0), ("setKey3", 20.0), ("setKey1", -5.0), ("tagKey", 28.0),
          ("setTag", -22.0)]
DOOR_AT = -33.0                                     # (how far round the ring from its foot the door key hangs, outward (degrees))


def half_thick(P):
    return (P["z"]["head"][1] - P["z"]["head"][0]) / 2


def hang(P, x, psi):
    """the matrix (4x4, game axes) that puts piece P (laid flat) hanging on the ring where its middle line is at depth x: its hole round the
    wire there, its top out from the stand (-x), its length down and turned `psi` degrees toward the front; and the wire's slant through it"""
    phi = math.asin((x - RING_C[0]) / RING_R)
    H = np.array([x, RING_C[1] - RING_R * math.cos(phi), RING_Z])
    c2 = np.array(P["hole_c"])
    # (its length: from its hole to the middle of what it covers)
    x0, y0, nx, ny = P["grid"]
    ii, jj = np.nonzero(P["mask"])
    mid = np.array([x0 + (jj.mean() + 0.5) * RES, y0 + (ii.mean() + 0.5) * RES])
    u = np.append((mid - c2) / np.linalg.norm(mid - c2), 0.0)
    n = np.array([0, 0, 1.0])
    v = np.cross(n, u)
    p = math.radians(psi)
    D = np.array([0, -math.cos(p), math.sin(p)])
    N = np.array([-1.0, 0, 0])
    Wd = np.cross(N, D)
    R = np.column_stack([D, Wd, N]) @ np.column_stack([u, v, n]).T
    t = H - R @ np.array([c2[0], c2[1], P["zmid"]])
    M = np.eye(4)
    M[:3, :3] = R
    M[:3, 3] = t
    return M, math.degrees(phi)


def apply(M, V):
    return V @ M[:3, :3].T + M[:3, 3]


# (each piece's place along the ring: the door key at DOOR_AT, each next one in by half of both their thicknesses and the gap)
lay = {}
xa = RING_C[0] + RING_R * math.sin(math.radians(DOOR_AT))
prev = None
for name, psi in THREAD:
    P = pieces[name]
    if prev is not None:
        xa += half_thick(prev) + half_thick(P) + GAP
    M, phi = hang(P, xa, psi)
    hole_mm = float(np.min(P["hole"].max(0) - P["hole"].min(0))) * 1000
    need = (2 * RING_W / math.cos(math.radians(phi)) + 2 * half_thick(P) * abs(math.tan(math.radians(phi)))) * 1000
    lay[name] = M
    print("HUNG", name, "depth mm", round(xa * 1000, 2), "round the ring deg", round(phi, 1), "fan", psi, "hole mm", round(hole_mm, 2),
          "the wire's slant through it takes mm", round(need, 2))
    prev = P

# ---- the door key's own frame: its origin on its blade's middle line where the blade leaves the bow
dk = pieces["door"]
x0, y0, nx, ny = dk["grid"]
m = dk["mask"]
cols = [np.nonzero(m[:, j])[0] for j in range(nx)]
ext = np.array([(c.max() - c.min() + 1) * RES if len(c) else 0.0 for c in cols])
hcol = int((dk["hole_c"][0] - x0) / RES)
blade_ext = np.median(ext[int(nx * 0.75):int(nx * 0.95)])
shoulder_j = next(j for j in range(hcol, nx) if ext[j] < blade_ext * 1.25)
blade_cols = range(shoulder_j + 5, int(nx * 0.9))
axis_y = float(np.median([y0 + (cols[j].min() + cols[j].max() + 1) / 2 * RES for j in blade_cols if len(cols[j])]))
SHOULDER = np.array([x0 + shoulder_j * RES, axis_y, dk["zmid"]])
print("DOOR shoulder mm", tuple(np.round(SHOULDER * 1000, 2)), "blade width mm", round(blade_ext * 1000, 2), "blade length mm",
      round((dk["box"][1][0] - SHOULDER[0]) * 1000, 2), "bow mm", round((SHOULDER[0] - dk["box"][0][0]) * 1000, 2))


# ---- the hook: a rosette on the side, its wire out, along, up
def tube(path, r, sides, start_angle=math.pi / 4):
    """a wire along `path` (game points), as thick at each as `r` says, `sides` round (its corners from start_angle), its rings turned along it
    without twisting; its end capped: verts (n x 3) and quads, and the cap's ring"""
    path = [np.array(p, float) for p in path]
    T = []
    for k in range(len(path)):
        a = path[max(0, k - 1)]
        b = path[min(len(path) - 1, k + 1)]
        t = b - a
        T.append(t / np.linalg.norm(t))
    # (a first normal square to the first tangent, carried along)
    up = np.array([0, 1.0, 0]) if abs(T[0][1]) < 0.9 else np.array([0, 0, 1.0])
    nrm = np.cross(np.cross(T[0], up), T[0])
    nrm /= np.linalg.norm(nrm)
    verts, rings = [], []
    for k, (p, t) in enumerate(zip(path, T)):
        if k:
            nrm = nrm - t * nrm.dot(t)
            nrm /= np.linalg.norm(nrm)
        b = np.cross(t, nrm)
        ring = []
        for s in range(sides):
            a = start_angle + 2 * math.pi * s / sides
            ring.append(len(verts))
            verts.append(p + r[k] * (math.cos(a) * nrm + math.sin(a) * b))
        rings.append(ring)
    quads = []
    for k in range(len(rings) - 1):
        A, B = rings[k], rings[k + 1]
        for s in range(sides):
            quads.append((A[s], A[(s + 1) % sides], B[(s + 1) % sides], B[s]))
    return np.array(verts), quads, rings[-1]


def mesh_from(name, V, faces, smooth, uv_at=None):
    """a mesh object of game-axes points V (as Blender's) and faces"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(C @ v) for v in V], [], [tuple(f) for f in faces])
    me.update()
    for p in me.polygons:
        p.use_smooth = smooth
    me.uv_layers.new(name="UVMap")
    if uv_at is not None:
        for d in me.uv_layers.active.data:
            d.uv = uv_at
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


ez = np.array([0, 0, 1.0])
# (the arm from inside the rosette out along -x, up a little as it goes, round in one sweep toward +z to its end (a cubic, its ends' ways its
# foot's and its hook's), its hook along +z, its tip turned up; as thick as its foot at its foot, its wire's at its hook)
ax, az = FOOT
c0, c1 = np.array([ax - 0.008, 0.0, az]), np.array([ax - 0.040, 0.0045, az])
c2, c3 = np.array([-SHANK, 0.0045, az + 0.010]), np.array([-SHANK, 0.0, -0.002])
arm = [((1 - t) ** 3) * c0 + 3 * ((1 - t) ** 2) * t * c1 + 3 * (1 - t) * t * t * c2 + (t ** 3) * c3 for t in (0, 0.2, 0.4, 0.58, 0.76, 1.0)]
path = [np.array([ax - (ROSE_OFF + ROSE_T) + 0.0003, 0, az])] + arm + [np.array([-SHANK, 0, ARM_END])]
path += [np.array([-SHANK, UPTURN - UPTURN * math.cos(th), ARM_END + UPTURN * math.sin(th)]) for th in (math.pi / 4, math.pi / 2)]
path += [np.array([-SHANK, UPTURN + 0.0016, ARM_END + UPTURN])]
thick = [FOOT_R] + [FOOT_R + (WIRE_R - FOOT_R) * (k / 5) for k in range(6)] + [WIRE_R] * 4
hv, hq, tip = tube(path, thick, ARM_SIDES, 0.0)
# (the rosette: a disc of ROSE sides on the side, its face a ladder of quads)
rose = []
for s in range(ROSE):
    a = 2 * math.pi * s / ROSE
    rose.append(np.array([ax, ROSE_R * math.cos(a), az + ROSE_R * math.sin(a)]))
base = len(hv)
rv = [p + np.array([-ROSE_OFF, 0, 0]) for p in rose] + [p + np.array([-(ROSE_OFF + ROSE_T), 0, 0]) for p in rose]
V = np.vstack([hv, np.array(rv)])
faces = list(hq)
# (the tip closed: its six as two quads across)
faces += [(tip[0], tip[1], tip[2], tip[3]), (tip[0], tip[3], tip[4], tip[5])]
for s in range(ROSE):
    q = (s + 1) % ROSE
    faces.append((base + s, base + ROSE + s, base + ROSE + q, base + q))
hook = mesh_from("TillKeyHook", V, faces, True, PATCH_UV["hook"])
# (its face: a ladder of quads, not a fan; its sides and face flat, the wire smooth)
bm = bmesh.new()
bm.from_mesh(hook.data)
bm.verts.ensure_lookup_table()
# (round it the way that faces it out from the side, -x)
ring_v = [bm.verts[base + ROSE + s] for s in range(ROSE)][::-1]
for f in ladder_fill(bm, ring_v):
    f.smooth = False
uvl = bm.loops.layers.uv.active
for f in bm.faces:
    for lp in f.loops:
        lp[uvl].uv = PATCH_UV["hook"]
bm.normal_update()
bm.to_mesh(hook.data)
bm.free()

# (the ring: round, its wire RING_SIDES round (its first corner in toward its middle: where it bears on the hook, and on the holes' tops),
# about the swing's hold)
rv, rq = [], []
n = RING_SIDES
for k in range(RING):
    a = 2 * math.pi * k / RING
    rad = np.array([math.sin(a), -math.cos(a), 0])        # (from its middle out; k 0 its foot)
    for s in range(n):
        b = math.pi + 2 * math.pi * s / n
        rv.append(RING_C + (RING_R + RING_W * math.cos(b)) * rad + RING_W * math.sin(b) * ez - SWING)
for k in range(RING):
    for s in range(n):
        a0, a1 = k * n + s, k * n + (s + 1) % n
        b0, b1 = ((k + 1) % RING) * n + s, ((k + 1) % RING) * n + (s + 1) % n
        rq.append((a0, b0, b1, a1))
ring = mesh_from("TillKeyRing", np.array(rv), rq, True, PATCH_UV["ring"])

# ---- the nodes
root = bpy.data.objects.new("TillKeys", None)
sc.collection.objects.link(root)
swing = bpy.data.objects.new("TillKeySwing", None)
sc.collection.objects.link(swing)
swing.parent = root
swing.location = tuple(C @ SWING)
hook.parent = root
ring.parent = swing
made = [hook, swing, ring]
game_of = {"TillKeyHook": (V, None), "TillKeyRing": (np.array(rv) + SWING, None)}
for name, P in pieces.items():
    lo_ = P["lo"]
    Vl = np.array([v.co[:] for v in lo_.data.vertices])
    M = lay[name]
    if name == "door":
        # (its points about its own origin, its frame as its node's; the node put where it hangs)
        Vc = Vl - SHOULDER
        for v, c in zip(lo_.data.vertices, Vc):
            v.co = tuple(C @ c)
        L = M.copy()
        L[:3, 3] = M[:3, :3] @ SHOULDER + M[:3, 3] - SWING
        Rb = C @ L[:3, :3] @ C.T
        Mb = Matrix([[*Rb[0], 0], [*Rb[1], 0], [*Rb[2], 0], [0, 0, 0, 1]])
        Mb.translation = Vector(tuple(C @ L[:3, 3]))
        lo_.matrix_basis = Mb
        game_of[NODE[name]] = (apply(M, Vl), lo_.data)
    else:
        Vg = apply(M, Vl)
        for v, c in zip(lo_.data.vertices, Vg - SWING):
            v.co = tuple(C @ c)
        game_of[NODE[name]] = (Vg, lo_.data)
    lo_.data.update()
    lo_.name = lo_.data.name = NODE[name]
    lo_.parent = swing
    made.append(lo_)
    print("ITEM_TRIS", NODE[name], len(lo_.data.polygons))
for o in (hook, ring):
    print("ITEM_TRIS", o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))

# ---- checked: nothing in anything else, all of it off the side, above the marble
trees = {}
for o in made:
    if o.type != "MESH":
        continue
    Vg, _ = game_of[o.name]
    polys = [tuple(p.vertices) for p in o.data.polygons]
    trees[o.name] = (BVHTree.FromPolygons([tuple(v) for v in Vg], polys), Vg)
names = list(trees)
clash = 0
for i in range(len(names)):
    for j in range(i + 1, len(names)):
        hits = trees[names[i]][0].overlap(trees[names[j]][0])
        if hits:
            clash += 1
            print("CLASH", names[i], names[j], len(hits))
allV = np.vstack([v for _, v in trees.values()])
print("CLASHES", clash, "x mm", round(float(allV[:, 0].min()) * 1000, 2), round(float(allV[:, 0].max()) * 1000, 2), "y mm",
      round(float(allV[:, 1].min()) * 1000, 2), round(float(allV[:, 1].max()) * 1000, 2), "z mm", round(float(allV[:, 2].min()) * 1000, 2),
      round(float(allV[:, 2].max()) * 1000, 2))
inside = [n for n, (_, Vg) in trees.items() if n != "TillKeyHook" and Vg[:, 0].max() > -0.0003]
print("OFF_THE_SIDE", "all" if not inside else "not: " + ", ".join(inside))

for P in pieces.values():
    for o in P["hi"]:
        bpy.data.objects.remove(o, do_unlink=True)

if LOOK:
    os.makedirs(LOOK, exist_ok=True)
    COL.save_render(os.path.join(LOOK, "colour.png"))
    NRM.save_render(os.path.join(LOOK, "normal.png"))
    ORM.save_render(os.path.join(LOOK, "steel.png"))
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 1000, 1000
    cam = look_setup()
    light = bpy.data.objects["sun"]
    # (the stand's side behind them: a walnut board, x 0, a hair back)
    side = bpy.data.objects.new("side", bpy.data.meshes.new("side"))
    sx, sy = FOOT[0] + 0.0004, 0.0
    side.data.from_pydata([(sx, sy, -0.12), (sx, 0.2, -0.12), (sx, 0.2, 0.012), (sx, sy, 0.012), (0.2, sy, -0.12), (0.2, sy, 0.012)], [], [(0, 1, 2, 3), (4, 0, 3, 5)])
    wm = bpy.data.materials.new("walnut")
    wm.diffuse_color = (0.25, 0.14, 0.08, 1)
    wm.use_nodes = True
    wm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.25, 0.14, 0.08, 1)
    side.data.materials.append(wm)
    side.parent = root
    sc.collection.objects.link(side)
    # (each look: from the side, square on; from the stand's front corner, as the till's camera sees it; the door key close)
    for nm2, loc, look_at, ortho in (("side", (-0.3, 0.02, -0.045), (0, 0.02, -0.045), 0.13),
                                      ("corner", (-0.16, -0.2, 0.06), (-0.02, 0.0, -0.045), None),
                                      ("door", (-0.09, -0.04, -0.03), (-0.03, 0.0, -0.05), None)):
        cam.location = loc
        d = Vector(look_at) - Vector(loc)
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        cam.data.type = "ORTHO" if ortho else "PERSP"
        if ortho:
            cam.data.ortho_scale = ortho
        cam.data.lens = 50 if nm2 != "door" else 70
        cam.data.clip_start = 0.001
        sc.render.filepath = os.path.join(LOOK, "keys-%s.png" % nm2)
        bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(side, do_unlink=True)
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.objects.remove(light, do_unlink=True)

print("TILLKEYS_TRIS", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) if o.type == "MESH" else 0 for o in made))
# (the owner's originals not kept in the .blend: whatever's left of them, their meshes, materials and pictures, let go; this script makes it
# all again from them)
for o in [o for o in bpy.data.objects if o.name not in sc.objects]:
    bpy.data.objects.remove(o, do_unlink=True)
for o in [o for o in sc.objects if o is not root and root not in o.children_recursive and o not in root.children_recursive]:
    bpy.data.objects.remove(o, do_unlink=True)
bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
print("KEPT", len(bpy.data.objects), "objects", len(bpy.data.meshes), "meshes", len(bpy.data.images), "pictures:", [i.name for i in bpy.data.images])
# (the .blend beside this script when the model's made where the game loads it (<project>/public/models), else beside the model made)
OUT = os.path.normpath(OUT)
_parts = OUT.split(os.sep)
export_dish(root, made, OUT, os.sep.join(_parts[:-3] + ["blender", "tillkeys.blend"]) if _parts[-3:-1] == ["public", "models"]
            else os.path.splitext(OUT)[0] + ".blend", ladder=True)
