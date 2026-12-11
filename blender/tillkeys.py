"""The keys left on the till's marble top (tillKeys.glb: nodes TillKeyDoor, TillKeyTag, TillKeySet, TillKeyBike under TillKeys; item 1405,
the owner's, 2026-12-10: 「我有在C:\\Users\\augus\\Projects\\JapaneseGrillSimulator\\public\\models\\keys放一些key，都先幫我放在收銀台桌上(紅圈)」).

The owner's four models, read where the owner put them (public/models/keys, out of git) and never written to; all CC BY 4.0, from Sketchfab,
named in src/data/credits.ts and README.md:
    door_key.glb       "Door Key" by GUIBEL                 694 triangles
    key_with_tag.glb   "Key with Tag" by AxonFXDesigns      3,404 triangles: its key, its ring, its tag
    keys.glb           "Keys" by stfuaahil                  14,642 triangles: three keys, a ring, a name tag
    motorbike_key.glb  "Motorbike key" by sheffrator        1,048 triangles: its head, its blade
each brought to its size (SCALE: the door key 58 mm long, the set's longest key 56, the motorbike's 68; the tagged key is in metres already)
and made again as the shop's small things are. Each flat part laid down its thinnest way up and seen square on: rays cast at it from both
sides on a 0.1 mm grid (RES) give where it is and how thick; where it's thicker in one place than another (a key's head and its blade, a
tag's rim round the window its label's in) it's two plates, a thickness each, centred on its middle as it is, the thinner run a little in
under the thicker (TUCK) so they never meet face to face. Each plate's outline is traced off the grid and thinned to the points that keep
its shape within TOL (the bow's round, the teeth, the hole), its top filled with triangles joined into quads, its sides a quad an edge; no
bottom (it's lying on something). The rings are made round (RING: 16 sides, a 4-sided wire). Its colour, its hollows' shade (ambient
occlusion: the stamped code, the blade's grooves) and its relief (a normal map) are baked from the original onto its own (Cycles, the
original selected to it), and what's steel and what's plastic (the original's own metallic and roughness) into a third picture: three
pictures of SIZE for them all, each part's place in them packed. The motorbike key's maker's name across its head is painted out (its
window's colour, flat).

Laid down as keys are left lying on a counter (SETS): each piece put where it goes, its own way round, and let down onto what's under it,
the marble and the pieces put down before it (a grid of heights at DROP: the tilt that rests it lowest, GAP above everything under it), so
none goes into another; a ring last, round over its keys' bows, through their holes as seen from above.

Run (the owner's models read from <project path>/public/models/keys):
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
from common import export_dish  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOOK = argv[1] if len(argv) > 1 and argv[1] else None
OUT = argv[2] if len(argv) > 2 else os.path.join(PROJECT, "public", "models", "tillKeys.glb")
SRC = os.path.join(PROJECT, "public", "models", "keys")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

RES = 0.0001        # the grid rays are cast on, in metres
TOL = 0.00022       # how far an outline's thinned points may stray from it
CAP = 30            # the most points an outline keeps (a hole's HOLE_CAP)
HOLE_CAP = 10
TUCK = 3            # grid steps the thinner plate runs in under the thicker
TD = 4600           # texels to a metre (a 58 mm key, 267 across)
SIZE = 512          # the pictures, square
PAD = 6             # texels between parts in them
GAP = 0.00012       # between a piece and what it rests on
DROP = 0.0002       # the grid a set is let down on
RING = 16           # a ring's sides round

# (the file, its scale to metres, and its parts: the original's mesh, what it's called here and how it's made: a plate traced off it, or a
# ring; parts flattened together keep their places to one another (the motorbike key's blade in its head))
MODELS = [
    ("door_key.glb", 0.058 / 1.8884, [("Key 3 lp_Material.003_0", "door", "plate", "door")]),
    ("key_with_tag.glb", 1.0, [("SM_Key_Key_0", "tagKey", "plate", "tagKey"), ("SM_KeyTag_KeyTag_0", "tag", "plate", "tag"),
                               ("SM_Ring_Ring_0", "tagRing", "ring", "tagRing")]),
    ("keys.glb", 0.056 / 552.7712, [("Key_1_key_1_0", "setKey1", "plate", "setKey1"), ("key_2_key_2_0", "setKey2", "plate", "setKey2"),
                                     ("Key_3_key_3_0", "setKey3", "plate", "setKey3"), ("name_name_0", "setTag", "plate", "setTag"),
                                     ("ring_ring_0", "setRing", "ring", "setRing")]),
    ("motorbike_key.glb", 0.068 / 2.0, [("defaultMaterial", "bikeBlade", "plate", "bike"), ("defaultMaterial.001", "bikeHead", "plate", "bike")]),
]
# (the face that's up, where it's the other one: turned over about its length)
FLIP = {"tag": False, "setTag": False}
# (the parts thicker in one place than another, as seen in the thickness of each laid flat: the tags' rims round their windows, the two keys
# of the set with a plastic head, the motorbike key's head round its window; the rest a thickness, their hollows (the door key's grooves) left
# to the normal map)
SPLIT = {"tag", "setKey1", "setKey2", "setTag", "bikeHead"}
# (a part that goes into another: its run under it cut back to TUCK in)
INTO = {"bikeBlade": "bikeHead"}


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


def lay_flat(objs, flip=False):
    """`objs` turned together to lie their thinnest way up, their longest along x, their middle over the origin, their foot on z 0"""
    V = np.vstack([np.array([v.co[:] for v in o.data.vertices]) for o in objs])
    c = V.mean(0)
    _, _, Wt = np.linalg.svd(V - c, full_matrices=False)
    x, y = Wt[0], Wt[1]
    if flip:
        y = -y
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


def cast(o, x0, y0, nx, ny):
    """rays down and up at `o` on the grid from (x0, y0): its top and its bottom where it is (nan where it isn't)"""
    bpy.context.view_layer.update()
    bvh = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    V = np.array([v.co[:] for v in o.data.vertices])
    zt, zb = V[:, 2].max() + 0.01, V[:, 2].min() - 0.01
    top = np.full((ny, nx), np.nan, np.float32)
    bot = np.full((ny, nx), np.nan, np.float32)
    dn, up = Vector((0, 0, -1)), Vector((0, 0, 1))
    for i in range(ny):
        y = y0 + (i + 0.5) * RES
        for j in range(nx):
            x = x0 + (j + 0.5) * RES
            h = bvh.ray_cast(Vector((x, y, zt)), dn)
            if h[0] is None:
                continue
            top[i, j] = h[0].z
            h2 = bvh.ray_cast(Vector((x, y, zb)), up)
            bot[i, j] = h2[0].z if h2[0] is not None else h[0].z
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
    """the cut between a thing's two thicknesses (Otsu's), and how far apart they are (their means' ratio), its two shares"""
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
    a, b = v[v <= cut], v[v > cut]
    return cut, (b.mean() / max(a.mean(), 1e-9)) if len(a) and len(b) else 1.0, len(a) / len(v), len(b) / len(v)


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
        tol *= 1.2


def area(P):
    x, y = P[:, 0], P[:, 1]
    return 0.5 * float(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))


def outlines(mask, x0, y0):
    """the mask's outlines in metres (x, y), thinned: the outer ones round with it on their left, its holes the other way; specks dropped"""
    out = []
    for L in trace(mask):
        P = np.column_stack([x0 + L[:, 1] * RES, y0 + L[:, 0] * RES])
        a = area(P)
        if abs(a) < 1.2e-6:   # (under 1.2 mm square: a speck)
            continue
        out.append(thin(P, TOL, CAP if a > 0 else HOLE_CAP))
    return out


def plate(bm, loops, z0, z1, uv, uvl, hidden=None):
    """a plate of `loops` from z0 up to z1 into `bm`: its top filled (joined into quads), its sides (but where `hidden` says an edge is in under
    another plate); its points' places in the picture from `uv`"""
    tops, edges = [], []
    for P in loops:
        vs = [bm.verts.new((x, y, z1)) for x, y in P]
        tops.append(vs)
        edges += [bm.edges.new((vs[k], vs[(k + 1) % len(vs)])) for k in range(len(vs))]
    res = bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
    faces = [f for f in res["geom"] if isinstance(f, bmesh.types.BMFace)]
    for f in faces:
        f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()
    j = bmesh.ops.join_triangles(bm, faces=faces, angle_face_threshold=math.radians(2), angle_shape_threshold=math.radians(45))
    faces = [f for f in bm.faces if f.is_valid and all(v.co.z == z1 for v in f.verts) and f.normal.z > 0.5]
    for vs in tops:
        n = len(vs)
        bots = [bm.verts.new((v.co.x, v.co.y, z0)) for v in vs]
        for k in range(n):
            a, b = vs[k], vs[(k + 1) % n]
            if hidden is not None and hidden((a.co.x + b.co.x) / 2, (a.co.y + b.co.y) / 2):
                continue
            f = bm.faces.new((b, a, bots[k], bots[(k + 1) % n]))
            faces.append(f)
        for v in bots:
            if not v.link_faces:
                bm.verts.remove(v)
    for f in faces:
        for lp in f.loops:
            lp[uvl].uv = uv(lp.vert.co.x, lp.vert.co.y)
    return j


# ---- the originals, each laid flat, cast, cut into plates
TMP = bpy.app.tempdir
parts = {}       # name -> dict(hi, lo objects, cell size, ...)
for file, scale, plist in MODELS:
    hi = load(file, scale)
    groups = {}
    for src, name, kind, group in plist:
        groups.setdefault(group, []).append((src, name, kind))
    for group, members in groups.items():
        objs = [hi[s] for s, _, _ in members]
        lay_flat(objs, FLIP.get(group, False))
        for (src, name, kind), o in zip(members, objs):
            o.name = "hi_" + name
            parts[name] = {"hi": o, "kind": kind, "group": group}

for name, P in parts.items():
    o = P["hi"]
    V = np.array([v.co[:] for v in o.data.vertices])
    lo, hi_ = V.min(0), V.max(0)
    P["box"] = (lo, hi_)
    if P["kind"] == "ring":
        continue
    x0, y0 = lo[0] - 4 * RES, lo[1] - 4 * RES
    nx, ny = int((hi_[0] - x0) / RES) + 5, int((hi_[1] - y0) / RES) + 5
    top, bot = cast(o, x0, y0, nx, ny)
    m = ~np.isnan(top)
    th = np.where(m, top - bot, 0)
    cut, ratio, sa, sb = otsu(th[m])
    plates = []
    if name in SPLIT:
        thick = m & (th > cut)
        thick = grow(shrink(thick, 2), 2)            # (the grooves' and the letters' edges out of it)
        lab, sizes = blobs(thick)
        # (its one thick run: the rim, the head; the raised lettering on the motorbike key's head, its own little runs, left out)
        thick = (lab == int(np.argmax(sizes))) & m
        core = m & ~grow(thick, 2)
        thin_ = m & ~shrink(thick, TUCK)
        # (each a thickness: its middle's top and bottom as they are over most of it)
        plates.append((thick, float(np.median(bot[shrink(thick, 2) & thick])), float(np.median(top[shrink(thick, 2) & thick]))))
        plates.append((thin_, float(np.median(bot[core])), float(np.median(top[core]))))
    else:
        plates.append((m, float(np.percentile(bot[m], 5)), float(np.percentile(top[m], 95))))
    P.update(grid=(x0, y0, nx, ny), top=top, bot=bot, plates=plates)
    print("PLATES", name, "ratio", round(ratio, 2), [(int(mk.sum()), round(a * 1000, 2), round(b * 1000, 2)) for mk, a, b in plates])

def mask_on(P, Q):
    """Q's whole mask as seen on P's grid (the same frame: they were laid flat together)"""
    x0, y0, nx, ny = P["grid"]
    qx0, qy0, qnx, qny = Q["grid"]
    qm = np.zeros((qny, qnx), bool)
    for mk, _, _ in Q["plates"]:
        qm |= mk
    yy, xx = np.mgrid[0:ny, 0:nx]
    qi = np.round((y0 + (yy + 0.5) * RES - qy0) / RES - 0.5).astype(int)
    qj = np.round((x0 + (xx + 0.5) * RES - qx0) / RES - 0.5).astype(int)
    ok = (qi >= 0) & (qi < qny) & (qj >= 0) & (qj < qnx)
    out = np.zeros((ny, nx), bool)
    out[ok] = qm[qi[ok], qj[ok]]
    return out


for a, b in INTO.items():
    under = mask_on(parts[a], parts[b])
    parts[a]["under"] = under
    parts[a]["plates"] = [(mk & ~shrink(under, TUCK), z0, z1) for mk, z0, z1 in parts[a]["plates"]]
    print("TUCKED", a, "into", b, "cells under it", int((under & ~shrink(under, TUCK)).sum()))

# ---- the low ones: each part's plates (or its ring) one mesh, its own picture's places 0..1 over its box
for name, P in parts.items():
    lo, hi_ = P["box"]
    me = bpy.data.meshes.new("lo_" + name)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    if P["kind"] == "plate":
        X0, Y0 = lo[0] - 0.0006, lo[1] - 0.0006
        X1, Y1 = hi_[0] + 0.0006, hi_[1] + 0.0006
        P["cell"] = (max(8, int(math.ceil((X1 - X0) * TD))), max(8, int(math.ceil((Y1 - Y0) * TD))))
        uv = lambda x, y, X0=X0, Y0=Y0, X1=X1, Y1=Y1: ((x - X0) / (X1 - X0), (y - Y0) / (Y1 - Y0))
        x0, y0 = P["grid"][:2]
        P["loops"] = []
        # (what's over a plate's edge, hiding its side: the part's thicker plate (its own first), or what it goes into)
        over = np.zeros(P["top"].shape, bool)
        if name in SPLIT:
            over |= shrink(P["plates"][0][0], 1)
        if "under" in P:
            over |= shrink(P["under"], 1)
        nx_, ny_ = P["grid"][2:]
        hid = lambda x, y, x0=x0, y0=y0, over=over: bool(over[min(ny_ - 1, max(0, int((y - y0) / RES))), min(nx_ - 1, max(0, int((x - x0) / RES)))])
        for k, (mk, z0, z1) in enumerate(P["plates"]):
            L = outlines(mk, x0, y0)
            P["loops"].append((L, z0, z1))
            plate(bm, L, z0, z1, uv, uvl, hid if (k > 0 or "under" in P) else None)
            print("  OUTLINES", name, k, [len(q) for q in L])
    else:
        # (a ring round: its middle as the original's, its wire as wide and as tall as the original's is over most of it)
        c = (lo + hi_) / 2
        Vv = np.array([v.co[:] for v in P["hi"].data.vertices])
        r = np.hypot(Vv[:, 0] - c[0], Vv[:, 1] - c[1])
        r_out, r_in = float(np.percentile(r, 99)), float(np.percentile(r, 1))
        w = max(0.0008, min(0.0016, (r_out - r_in) * 0.9))
        R = (r_out + r_in) / 2
        h = max(0.0011, min(0.0018, hi_[2] - lo[2]))
        z0 = (lo[2] + hi_[2]) / 2 - h / 2
        P["ring"] = (c[0], c[1], R, w, h)
        P["cell"] = (64, 16)
        sec = [(R - w / 2, z0), (R + w / 2, z0), (R + w / 2, z0 + h), (R - w / 2, z0 + h)]
        rows = []
        for k in range(RING):
            a = 2 * math.pi * k / RING
            rows.append([bm.verts.new((c[0] + rr * math.cos(a), c[1] + rr * math.sin(a), zz)) for rr, zz in sec])
        for k in range(RING):
            A, B = rows[k], rows[(k + 1) % RING]
            for s in range(4):
                f = bm.faces.new((A[s], B[s], B[(s + 1) % 4], A[(s + 1) % 4]))
                for lp, (u, v) in zip(f.loops, ((k, s), (k + 1, s), (k + 1, s + 1), (k, s + 1))):
                    lp[uvl].uv = (u / RING, v / 4)
        bm.normal_update()
        for f in bm.faces:
            if f.normal.dot(Vector((f.calc_center_median().x - c[0], f.calc_center_median().y - c[1], 0))) < 0 and abs(f.normal.z) < 0.5:
                pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    lo_ = bpy.data.objects.new("lo_" + name, me)
    sc.collection.objects.link(lo_)
    P["lo"] = lo_
    print("LOW", name, "faces", len(me.polygons), "tris", sum(len(q.vertices) - 2 for q in me.polygons), "cell", P["cell"])

# ---- the three pictures: the parts' places packed in rows, tallest first
order = sorted(parts, key=lambda n: -parts[n]["cell"][1])
while True:
    x = y = rowh = 0
    place = {}
    ok = True
    for n in order:
        w, h = parts[n]["cell"]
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
    for n in parts:
        w, h = parts[n]["cell"]
        parts[n]["cell"] = (max(8, int(w * 0.92)), max(8, int(h * 0.92)))
    print("REPACK smaller")
# ---- baked: each part's colour, its hollows' shade, its relief, and its steel or plastic, from the original onto its own picture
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
    """which texels of its picture are on it (a ring's all are): its plates' grid as seen from its picture (the bake writes the rest too)"""
    w, h = P["cell"]
    if P["kind"] == "ring":
        return np.ones((h, w), bool)
    lo, hi_ = P["box"]
    X0, Y0, X1, Y1 = lo[0] - 0.0006, lo[1] - 0.0006, hi_[0] + 0.0006, hi_[1] + 0.0006
    x0, y0, nx, ny = P["grid"]
    m = np.zeros((ny, nx), bool)
    for mk, _, _ in P["plates"]:
        m |= mk
    yy, xx = np.mgrid[0:h, 0:w]
    gi = np.clip(np.round((Y0 + (yy + 0.5) / h * (Y1 - Y0) - y0) / RES - 0.5).astype(int), 0, ny - 1)
    gj = np.clip(np.round((X0 + (xx + 0.5) / w * (X1 - X0) - x0) / RES - 0.5).astype(int), 0, nx - 1)
    return m[gi, gj]


def spread(a, have, rings=6):
    """`a`'s texels on the part spread out past its edge, a ring at a time (its neighbours' mean), so nothing off it comes in as it's drawn small"""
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
    # (only it and its own original seen: the parts all lie about the origin, in one another)
    for o in sc.objects:
        o.hide_render = o not in (P["hi"], P["lo"])
    bpy.ops.object.select_all(action="DESELECT")
    P["hi"].select_set(True)
    P["lo"].select_set(True)
    bpy.context.view_layer.objects.active = P["lo"]
    sc.cycles.samples = samples
    if kind == "normal":
        bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", use_selected_to_active=True, cage_extrusion=0.0006, max_ray_distance=0.006)
    else:
        undo = emit_from([s.material for s in P["hi"].material_slots if s.material], kind)
        try:
            bpy.ops.object.bake(type="EMIT", use_selected_to_active=True, cage_extrusion=0.0006, max_ray_distance=0.006)
        finally:
            unemit(undo)
    return pixels(img)


for name, P in parts.items():
    P["px"] = {k: bake(P, k, s, cs) for k, s, cs in (("Base Color", 1, "sRGB"), ("AO", 8, "Non-Color"), ("normal", 4, "Non-Color"),
                                                      ("Metallic", 1, "Non-Color"), ("Roughness", 1, "Non-Color"))}
    P["px"]["colour"] = P["px"].pop("Base Color")
    P["px"]["ao"] = P["px"].pop("AO")
    P["have"] = covered(P)
    print("BAKED", name, "texels on it", int(P["have"].sum()), "of", P["have"].size)
for o in sc.objects:
    o.hide_render = False

# ---- the motorbike key's head: its window's lettering (the maker's name) painted out, its colour and its relief flat there
hd = parts.get("bikeHead")
if hd and len(hd["plates"]) > 1:
    w, h = hd["cell"]
    lo, hi_ = hd["box"]
    X0, Y0 = lo[0] - 0.0006, lo[1] - 0.0006
    sx, sy = (w / ((hi_[0] + 0.0006) - X0)), (h / ((hi_[1] + 0.0006) - Y0))
    x0, y0, nx, ny = hd["grid"]
    win = hd["plates"][1][0] & shrink(hd["plates"][0][0] | hd["plates"][1][0], 6) & ~grow(hd["plates"][0][0], 3)
    # (the window, as texels of its picture)
    yy, xx = np.mgrid[0:h, 0:w]
    gx = ((X0 + (xx + 0.5) / sx) - x0) / RES - 0.5
    gy = ((Y0 + (yy + 0.5) / sy) - y0) / RES - 0.5
    gi, gj = np.clip(np.round(gy).astype(int), 0, ny - 1), np.clip(np.round(gx).astype(int), 0, nx - 1)
    tw = win[gi, gj]
    if tw.any():
        c = hd["px"]["colour"]
        c[tw, :3] = np.median(c[tw, :3], axis=0)
        hd["px"]["normal"][tw, :3] = (0.5, 0.5, 1.0)
        for k in ("ao", "Metallic", "Roughness"):
            hd["px"][k][tw, :3] = np.median(hd["px"][k][tw, :3], axis=0)
        print("PAINTED_OUT bikeHead texels", int(tw.sum()))

col = np.zeros((SIZE, SIZE, 4), np.float32)
nrm = np.tile(np.array([0.5, 0.5, 1.0, 1.0], np.float32), (SIZE, SIZE, 1))
orm = np.tile(np.array([1.0, 0.5, 0.0, 1.0], np.float32), (SIZE, SIZE, 1))
for n, (px, py) in place.items():
    P = parts[n]
    w, h = P["cell"]
    c, ao, nm, me_, ro = (P["px"][k] for k in ("colour", "ao", "normal", "Metallic", "Roughness"))
    have = P["have"]
    shade = 0.55 + 0.45 * np.clip(ao[..., :1], 0, 1)
    cc = c.copy()
    cc[..., :3] = np.clip(c[..., :3] * shade, 0, 1)
    # (what the bake missed (outside its islands, or no ray found it): the part's own middle colour, flat)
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
    uvl = P["lo"].data.uv_layers.active.data
    for d in uvl:
        d.uv = ((px + d.uv[0] * w) / SIZE, (py + d.uv[1] * h) / SIZE)
    P["metal"] = float(np.median(me_[have, 0])) if have.any() else 0.0
    print("PLACED", n, "at", (px, py), "size", (w, h), "metal", round(P["metal"], 2), "rough", round(float(np.median(ro[have, 0])), 2) if have.any() else None)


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
for P in parts.values():
    P["lo"].data.materials.clear()
    P["lo"].data.materials.append(mat)


# ---- laid down: each set's pieces where they go, let down one at a time onto the marble and what's under them
def footprint(P):
    """the piece's own grid of where it is, its bottom and its top over it (its lowest plate's bottom, its highest's top), from its plates"""
    if P["kind"] == "ring":
        cx, cy, R, w, h = P["ring"]
        lo, hi_ = P["box"]
        z0 = (lo[2] + hi_[2]) / 2 - h / 2
        n = int(2 * (R + w) / RES) + 4
        x0, y0 = cx - n * RES / 2, cy - n * RES / 2
        yy, xx = np.mgrid[0:n, 0:n]
        rr = np.hypot(x0 + (xx + 0.5) * RES - cx, y0 + (yy + 0.5) * RES - cy)
        m = np.abs(rr - R) <= w / 2
        return x0, y0, m, np.full(m.shape, z0, np.float32), np.full(m.shape, z0 + h, np.float32)
    x0, y0, nx, ny = P["grid"]
    m = np.zeros((ny, nx), bool)
    b = np.full((ny, nx), np.inf, np.float32)
    t = np.full((ny, nx), -np.inf, np.float32)
    for mk, z0, z1 in P["plates"]:
        m |= mk
        b = np.where(mk, np.minimum(b, z0), b)
        t = np.where(mk, np.maximum(t, z1), t)
    return x0, y0, m, b, t


def holes_of(P):
    """the middle of the piece's hole (where a ring goes through it): its smallest inner outline"""
    best = None
    for L, z0, z1 in P.get("loops", []):
        for Q in L:
            a = area(Q)
            if a < 0 and (best is None or -a < best[0]):
                best = (-a, Q.mean(0))
    return None if best is None else best[1]


def rest(H, gx0, gy0, pieces):
    """`pieces` (each its footprint and its transform in the set: x, y, turn) let down as one onto H (the heights under them): the tilt
    that rests them lowest, GAP above all under them; H raised by them; their matrices"""
    pts, bots, tops = [], [], []
    for P, x, y, turn in pieces:
        x0, y0, m, b, t = footprint(P)
        ii, jj = np.nonzero(m)
        lx, ly = x0 + (jj + 0.5) * RES, y0 + (ii + 0.5) * RES
        cs, sn = math.cos(turn), math.sin(turn)
        pts.append(np.column_stack([x + cs * lx - sn * ly, y + sn * lx + cs * ly]))
        bots.append(b[ii, jj])
        tops.append(t[ii, jj])
    pts, bots, tops = np.vstack(pts), np.concatenate(bots), np.concatenate(tops)
    gj = np.clip(((pts[:, 0] - gx0) / DROP).astype(int), 0, H.shape[1] - 1)
    gi = np.clip(((pts[:, 1] - gy0) / DROP).astype(int), 0, H.shape[0] - 1)
    under = H[gi, gj]
    cx, cy = pts[:, 0].mean(), pts[:, 1].mean()
    dx, dy = pts[:, 0] - cx, pts[:, 1] - cy
    best = None
    for ax in np.linspace(-0.09, 0.09, 37):
        for ay in np.linspace(-0.09, 0.09, 37):
            c = float(np.max(under + GAP - bots - ax * dx - ay * dy))
            if best is None or c < best[0] - 1e-9:
                best = (c, ax, ay)
    c, ax, ay = best
    lift = c + ax * dx + ay * dy
    np.maximum.at(H, (gi, gj), lift + tops)
    # (the tilt as a turn about the pieces' middle, then each piece's own place and turn under it)
    n = Vector((-ax, -ay, 1.0)).normalized()
    tilt = Vector((0, 0, 1)).rotation_difference(n).to_matrix().to_4x4()
    mats = []
    for P, x, y, turn in pieces:
        M = Matrix.Translation(Vector((cx, cy, c))) @ tilt @ Matrix.Translation(Vector((x - cx, y - cy, 0))) @ Matrix.Rotation(turn, 4, "Z")
        mats.append(M)
    return mats, (math.degrees(math.atan(math.hypot(ax, ay))), c)


def around(P, at, angle, R):
    """where a piece goes for its hole to be on a ring of radius R about `at`, its length out from the ring at `angle`: x, y, turn"""
    h = holes_of(P)
    if h is None:
        h = np.array([P["box"][0][0], 0.0])
    lo, hi_ = P["box"]
    mid = np.array([(lo[0] + hi_[0]) / 2, (lo[1] + hi_[1]) / 2])
    d = mid - h
    turn = angle - math.atan2(d[1], d[0])
    cs, sn = math.cos(turn), math.sin(turn)
    hx, hy = cs * h[0] - sn * h[1], sn * h[0] + cs * h[1]
    return at[0] + R * math.cos(angle) - hx, at[1] + R * math.sin(angle) - hy, turn


SETS = {}
# (the door key alone, a little turned)
SETS["TillKeyDoor"] = [[(parts["door"], 0.0, 0.0, math.radians(18))]]
# (the motorbike key, its head and blade as one)
SETS["TillKeyBike"] = [[(parts["bikeBlade"], 0.0, 0.0, math.radians(-12)), (parts["bikeHead"], 0.0, 0.0, math.radians(-12))]]
# (the tagged key: its tag and its key out from their ring, the ring over both)
rT = parts["tagRing"]["ring"][2]
SETS["TillKeyTag"] = [[(parts["tag"], *around(parts["tag"], (0, 0), math.radians(-35), rT))],
                      [(parts["tagKey"], *around(parts["tagKey"], (0, 0), math.radians(-150), rT))]]
cxr, cyr = parts["tagRing"]["ring"][:2]
SETS["TillKeyTag"].append([(parts["tagRing"], -cxr, -cyr, 0.0)])
# (the set: its tag and three keys fanned out from their ring, one on another where they cross)
rS = parts["setRing"]["ring"][2]
SETS["TillKeySet"] = [[(parts["setTag"], *around(parts["setTag"], (0, 0), math.radians(-15), rS))],
                      [(parts["setKey3"], *around(parts["setKey3"], (0, 0), math.radians(112), rS))],
                      [(parts["setKey2"], *around(parts["setKey2"], (0, 0), math.radians(158), rS))],
                      [(parts["setKey1"], *around(parts["setKey1"], (0, 0), math.radians(-153), rS))]]
cxr, cyr = parts["setRing"]["ring"][:2]
SETS["TillKeySet"].append([(parts["setRing"], -cxr, -cyr, 0.0)])

root = bpy.data.objects.new("TillKeys", None)
sc.collection.objects.link(root)
made = []
for sname, drops in SETS.items():
    n = 1600
    H = np.zeros((n, n), np.float32)
    g0 = -n * DROP / 2
    objs = []
    for pieces in drops:
        mats, how = rest(H, g0, g0, pieces)
        for (P, *_), M in zip(pieces, mats):
            me = P["lo"].data.copy()
            me.transform(M)
            o = bpy.data.objects.new(sname + "_" + P["lo"].name, me)
            sc.collection.objects.link(o)
            objs.append(o)
        print("REST", sname, [P["lo"].name for P, *_ in pieces], "tilt deg", round(how[0], 2), "lift mm", round(how[1] * 1000, 2))
    # (the set one mesh, its foot's middle on the origin)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    s = bpy.context.view_layer.objects.active
    s.name = s.data.name = sname
    V = np.array([v.co[:] for v in s.data.vertices])
    lo, hi_ = V.min(0), V.max(0)
    s.data.transform(Matrix.Translation(Vector((-(lo[0] + hi_[0]) / 2, -(lo[1] + hi_[1]) / 2, 0))))
    s.parent = root
    made.append(s)
    V = np.array([v.co[:] for v in s.data.vertices])
    print("SET", sname, "tris", sum(len(q.vertices) - 2 for q in s.data.polygons), "size mm", tuple(round(v * 1000, 1) for v in V.max(0) - V.min(0)),
          "foot z mm", round(float(V[:, 2].min()) * 1000, 3))

# (laid side by side to be seen together, for the looks; the game places each)
for k, s in enumerate(made):
    s.location = (0.09 * (k - 1.5), 0, 0)
for P in parts.values():
    bpy.data.objects.remove(P["lo"], do_unlink=True)
    bpy.data.objects.remove(P["hi"], do_unlink=True)

if LOOK:
    os.makedirs(LOOK, exist_ok=True)
    COL.save_render(os.path.join(LOOK, "colour.png"))
    NRM.save_render(os.path.join(LOOK, "normal.png"))
    ORM.save_render(os.path.join(LOOK, "steel.png"))
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 1400, 700
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    light = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    light.data.energy = 3.5
    light.rotation_euler = (math.radians(40), 0, math.radians(30))
    sc.collection.objects.link(light)
    sc.world = bpy.data.worlds.new("w")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
    floor = bpy.data.objects.new("floor", bpy.data.meshes.new("floor"))
    fb = bmesh.new()
    bmesh.ops.create_grid(fb, x_segments=1, y_segments=1, size=0.25)
    fb.to_mesh(floor.data)
    fb.free()
    fm = bpy.data.materials.new("marble")
    fm.diffuse_color = (0.92, 0.92, 0.9, 1)
    floor.data.materials.append(fm)
    sc.collection.objects.link(floor)
    for nm2, loc, rot in (("top", (0, 0, 0.5), (0, 0, 0)), ("low", (0, -0.32, 0.11), (math.radians(72), 0, 0))):
        cam.location = loc
        cam.rotation_euler = rot
        cam.data.type = "ORTHO" if nm2 == "top" else "PERSP"
        cam.data.ortho_scale = 0.38
        cam.data.lens = 50
        sc.render.filepath = os.path.join(LOOK, "keys-%s.png" % nm2)
        bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(floor, do_unlink=True)
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.objects.remove(light, do_unlink=True)
for s in made:
    s.location = (0, 0, 0)

print("TILLKEYS_TRIS", sum(sum(len(q.vertices) - 2 for q in s.data.polygons) for s in made))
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
            else os.path.splitext(OUT)[0] + ".blend", ladder=False)
