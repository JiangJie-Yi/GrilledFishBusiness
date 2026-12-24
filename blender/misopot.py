"""The miso soup's pot on the warming counter's well (misoPot.glb, node "MisoPot"), in the game's units, its foot at y 0, its middle over the origin.

(Item 1882, the owner's 「味僧湯鍋還太粗糙」: its hammering was nine hundred dimples of any size strewn about, deep enough to read as a dented bucket; its
handles bent wire; its lid a flat disc.) A hammered two-handled stockpot (打ち出しの両手鍋) as it's really made: one small hammer's marks in even rows,
each a shallow facet meeting its neighbours in a fine edge; a plain polished band under the rolled rim; handles of round bar flattened into
a pad at each end, two rivets through each; soot and the brown of the heat round its foot. Inside, brushed, a tide line of old soup.
Its lid three boards of hinoki with a thick bar across them to take hold of, the wood darkened round where it sits in the steam.

In it (all of it set out and moved by the game, Decor's MisoPot): the soup's face as two pictures, the broth (MisoBroth) and the miso's clouds over
it (MisoClouds, see-through between them: turned slowly against one another they roll as miso does in hot dashi); and what floats on it, one of
each, a cube of tofu, a leaf of wakame, a ring of green onion (MisoTofu, MisoWakame, MisoNegi), put in as many times as there are to be.

Run:
    blender -b --factory-startup --python blender/misopot.py -- <project path>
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
seed(17)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], np.float32)


bpy.ops.wm.read_factory_settings(use_empty=True)

R, H = 0.3, 0.38           # (the pot's radius and height)
SOUP_R = 0.2885            # (the soup's face)
VH = H * 1.08              # (how high the side's picture goes)


def bands(N):
    """rows from the foot (0) up the side (1): the picture's first row is its foot"""
    u, v = grid01(N)
    return u, v


def hammered(N=512):
    """a third of the way round the pot, its foot to its rim: the hammer's marks in rows, soot at the foot"""
    u, v = bands(N)
    cols, rows = 21, 14
    top, foot = 0.845, 0.035
    gy = (v - foot) / (top - foot) * rows
    rng_ = np.random.default_rng(5)
    jit = rng_.random((rows + 4, cols, 3))
    d1 = np.full((N, N), 9.0, np.float32)
    d2 = np.full((N, N), 9.0, np.float32)
    who = np.zeros((N, N), np.float32)
    k = np.floor(gy).astype(int)
    for dr in (-1, 0, 1):
        row = k + dr
        gx = u * cols + 0.5 * (row % 2)
        c = np.floor(gx).astype(int)
        for dc in (-1, 0, 1):
            j = jit[(row + 2) % (rows + 4), (c + dc) % cols]
            dx = gx - (c + dc + 0.5 + 0.20 * (j[..., 0] - 0.5))
            dy = (gy - (row + 0.5 + 0.20 * (j[..., 1] - 0.5))) * 0.98
            d = np.sqrt(dx * dx + dy * dy)
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d))
            who = np.where(near, j[..., 2], who)
            d1 = np.where(near, d, d1)
    on = smooth(top + 0.012, top - 0.012, v)
    edge = smooth(0.11, 0.0, d2 - d1)
    h = ((d1 * d1) * 0.55 + 0.10 * edge) * on
    # (turned on a lathe before it was hammered: fine lines round it, on the plain band most)
    n1, n2 = fbm(N, 5, 5), fbm(N, 14, 14)
    lines = np.sin(v * 2 * math.pi * 150 + 3 * (n1 - 0.5))
    h = h + lines * 0.006 * (1 - 0.7 * on)
    col = mix(lin("#c6c8c8"), lin("#dcdcd8"), smooth(0.2, 0.8, 0.16 * who + 0.84 * n1))
    col *= (1 + 0.10 * edge * on - 0.07 * smooth(0.5, 0.0, d1) * on)[..., None]
    col *= (0.965 + 0.07 * n2)[..., None]
    # (the heat's brown, then the soot under it, creeping up unevenly)
    creep = 0.055 * (fbm(N, 6, 3) - 0.5) + 0.03 * (fbm(N, 22, 8) - 0.5)
    col = mix(col, col * np.asarray((0.80, 0.64, 0.46), np.float32), smooth(0.30, 0.13, v + creep) * 0.75)
    col = mix(col, lin("#2a2320"), smooth(0.165, 0.05, v + creep) * (0.80 + 0.2 * n2))
    # (old drips down the side, wiped and not quite gone)
    for cx, lo, w in ((0.23, 0.52, 0.008), (0.27, 0.70, 0.005), (0.71, 0.60, 0.007)):
        d = np.abs(u - cx - 0.004 * np.sin(v * 21 + cx * 40)) / w
        col = mix(col, col * np.asarray((0.80, 0.66, 0.48), np.float32), smooth(1.4, 0.4, d) * smooth(lo - 0.02, lo + 0.05, v) * 0.55)
    return col, to_normal(h, 2.1)


def inner(N=256):
    """the inside, its floor to its rim: brushed round, a tide line where the soup stands"""
    u, v = bands(N)
    n = fbm(N, 6, 2)
    col = mix(lin("#a6a9a8"), lin("#c6c7c4"), smooth(0.25, 0.8, 0.5 * fbm(N, 1, 60) + 0.5 * n))
    line = 0.80 + 0.02 * (fbm(N, 7, 2) - 0.5)
    col = mix(col, lin("#8a5f36"), np.exp(-((v - line) / 0.022) ** 2) * (0.35 + 0.4 * n))
    col = mix(col, lin("#7d5a38"), smooth(line, line - 0.10, v) * 0.35)
    return col


def wood(N=512):
    """three boards of hinoki, their grain along the picture's u, seen from above: worn pale where it's scrubbed, dark round its edge from the steam"""
    seed(4)
    u, v = grid01(N)
    r = np.hypot(u - 0.5, v - 0.5) * 2
    board = np.where(v < 0.345, 0, np.where(v < 0.655, 1, 2))
    joint = np.minimum(np.abs(v - 0.345), np.abs(v - 0.655))
    n, fine, slow = fbm(N, 3, 7), fbm(N, 3, 96), fbm(N, 2, 5)
    ring = np.zeros((N, N), np.float32)
    for k, (at, f, bend) in enumerate(((0.10, 17, 0.55), (0.52, 13, -0.35), (0.93, 19, 0.45))):
        w = v + 0.05 * bend * np.sin(u * 3.1 + k) + 0.030 * (slow - 0.5) + 0.010 * (n - 0.5)
        ring = np.where(board == k, 0.5 + 0.5 * np.sin((w - at) * 2 * math.pi * f), ring)
    tone = np.asarray((0.00, 0.35, 0.12), np.float32)[board]
    col = mix(lin("#ead3ab"), lin("#d3b182"), np.clip(tone + 0.4 * (slow - 0.5), 0, 1))
    col = mix(col, lin("#b98a57"), smooth(0.58, 0.98, ring) * 0.55)
    col *= (0.93 + 0.14 * fine)[..., None]
    # (a knot in the middle board)
    kd = np.hypot((u - 0.73) * 1.0, (v - 0.47) * 1.9)
    col = mix(col, lin("#6e4324"), smooth(0.030, 0.014, kd) * 0.85)
    col = mix(col, lin("#8d5a30"), np.exp(-((kd - 0.036) / 0.007) ** 2) * 0.6)
    # (steam and soup in it: dark round its edge, a tide line, a stain where it's set down on the wet counter; scrubbed pale in its middle)
    wet = r + 0.10 * (fbm(N, 5, 5) - 0.5)
    col = mix(col, col * np.asarray((0.62, 0.52, 0.42), np.float32), smooth(0.78, 0.97, wet) * 0.8)
    col = mix(col, lin("#5e3a20"), np.exp(-((wet - 0.805) / 0.012) ** 2) * 0.30)
    col = mix(col, lin("#f2e2c4"), smooth(0.55, 0.1, wet) * 0.35)
    spot = np.hypot(u - 0.27, v - 0.71)
    col = mix(col, col * 0.62, np.exp(-((spot - 0.085) / 0.006) ** 2) * smooth(0.35, 0.6, fbm(N, 4, 4)) * 0.8)
    for x0, y0, x1, y1 in ((0.32, 0.30, 0.52, 0.26), (0.56, 0.83, 0.74, 0.80), (0.61, 0.38, 0.66, 0.29), (0.18, 0.46, 0.30, 0.52)):
        t = np.clip(((u - x0) * (x1 - x0) + (v - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)
        col = mix(col, lin("#7d5230"), smooth(0.0022, 0.0008, np.hypot(u - x0 - t * (x1 - x0), v - y0 - t * (y1 - y0))) * 0.5)
    return mix(col, lin("#4a2d18"), smooth(0.0045, 0.0015, joint) * 0.85)


def broth(N=512):
    """the broth, and the clouds the miso makes in it as it turns over: puffs risen in the middle of each cell, the clear broth sinking between them
    -> (the broth's colour), (the clouds' colour, how thick)"""
    u, v = grid01(N)
    r = np.hypot(u - 0.5, v - 0.5) * 2
    n, m = fbm(N, 4, 4), fbm(N, 9, 9)
    low = mix(lin("#c19560"), lin("#d6b07a"), smooth(0.25, 0.75, n))
    low = mix(low, lin("#e6cb9b"), smooth(0.55, 0.85, m) * 0.5)
    low = mix(low, lin("#ad8250"), smooth(0.86, 1.0, r) * 0.45)
    # (a little oil on it: small rings, bright at one side)
    rng_ = np.random.default_rng(8)
    for _ in range(46):
        a, q, o = rng_.random() * 2 * math.pi, math.sqrt(rng_.random()) * 0.43, 0.004 + 0.008 * rng_.random() ** 2
        d = np.hypot(u - 0.5 - q * math.cos(a), v - 0.5 - q * math.sin(a)) / o
        low = mix(low, lin("#ddb268"), smooth(1.0, 0.75, d) * 0.45)
        low = mix(low, lin("#f8e4b4"), np.exp(-((d - 0.92) / 0.16) ** 2) * 0.55)

    def puffs(count, seed_, roll):
        g = np.random.default_rng(seed_)
        pts = []
        while len(pts) < count:
            x, y = g.random(2) * 1.1 - 0.05
            if all((x - a) ** 2 + (y - b) ** 2 > (0.72 / math.sqrt(count)) ** 2 for a, b in pts):
                pts.append((x, y))
        wx, wy = u + roll * (fbm(N, 7, 7) - 0.5) + 0.3 * roll * (fbm(N, 20, 20) - 0.5), v + roll * (fbm(N, 7, 7) - 0.5) + 0.3 * roll * (fbm(N, 20, 20) - 0.5)
        e1 = np.full((N, N), 9.0, np.float32)
        e2 = np.full((N, N), 9.0, np.float32)
        for x, y in pts:
            d = np.hypot(wx - x, wy - y)
            e2 = np.where(d < e1, e1, np.minimum(e2, d))
            e1 = np.minimum(e1, d)
        return smooth(0.0, 0.62 / math.sqrt(count), e2 - e1)
    p = np.clip(0.75 * puffs(26, 3, 0.16) + 0.35 * puffs(70, 9, 0.12) + 0.45 * (m - 0.5), 0, 1)
    cloud = mix(lin("#dcb680"), lin("#f6e6c4"), smooth(0.25, 0.9, p))
    thick = np.clip(p * 0.95 - 0.06, 0, 1) * smooth(1.0, 0.90, r) * 0.88
    return low, cloud, thick


def bits(N=256):
    """what floats on it, a corner each: tofu (left foot), wakame (right foot), green onion (left top), the ink's (right top)"""
    u, v = grid01(N)
    n, m = fbm(N, 6, 6), fbm(N, 26, 26)
    col = mix(lin("#efe4cf"), lin("#fbf5e8"), smooth(0.3, 0.7, n))
    col = mix(col, lin("#e6d8bf"), smooth(0.74, 0.86, m) * 0.6)
    x, y = (u - 0.5) * 2, v * 2
    vein = np.abs(np.sin((y * 2.2 + np.abs(x - 0.5) * 2.4) * 2 * math.pi))
    leafy = mix(lin("#2c5233"), lin("#4c7d49"), smooth(0.2, 0.8, n))
    leafy = mix(leafy, lin("#86a970"), smooth(0.16, 0.0, vein) * 0.45)
    leafy = mix(leafy, lin("#a2bf86"), np.exp(-((x - 0.5) / 0.03) ** 2) * 0.55)
    col = np.where(((u >= 0.5) & (v < 0.5))[..., None], leafy, col)
    # (across the onion's ring: pale inside, green to its skin)
    t = (v - 0.5) * 2
    onion = mix(mix(lin("#eef3cf"), lin("#b9d67c"), smooth(0.15, 0.55, t)), lin("#4d8a35"), smooth(0.6, 0.95, t))
    onion = onion * (0.92 + 0.16 * m)[..., None]
    col = np.where(((u < 0.5) & (v >= 0.5))[..., None], onion, col)
    return np.where(((u >= 0.5) & (v >= 0.5))[..., None], np.broadcast_to(lin("#2c1d12"), (N, N, 3)), col)


AL, AL_N = hammered()
LOW, CLOUD, THICK = broth()
M = {
    "alu": pbr("MisoPotAlu", (1, 1, 1), tex=image("T_MisoPotAlu", AL), nrm=image("T_MisoPotAluN", AL_N, data=True), rough=0.32, metal=0.85),
    "inside": pbr("MisoPotInside", (1, 1, 1), tex=image("T_MisoPotInside", inner()), rough=0.4, metal=0.7),
    "lid": pbr("MisoPotLid", (1, 1, 1), tex=image("T_MisoPotLid", wood()), rough=0.6),
    "broth": pbr("MisoBroth", (1, 1, 1), tex=image("T_MisoBroth", LOW), rough=0.16),
    "clouds": pbr("MisoClouds", (1, 1, 1), tex=image("T_MisoClouds", CLOUD, alpha=THICK), rough=0.2),
    "bits": pbr("MisoBits", (1, 1, 1), tex=image("T_MisoBits", bits()), rough=0.3),
}
nt = M["clouds"].node_tree
tex_ = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
nt.links.new(tex_.outputs["Alpha"], nt.nodes["Principled BSDF"].inputs["Alpha"])
M["clouds"].surface_render_method = "BLENDED"
parts = []


def mesh(name, bm, mat, smooth_=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    for p in o.data.polygons:
        p.use_smooth = smooth_
    parts.append(o)
    return o


def lathe(name, prof, segs=24, high=VH, low=0.0):
    """turned round y: the profile (radius, height) pairs, its picture round it three times and up it (`low` to `high`). A point of it on the axis isn't
    made: the ring beside it is closed across in a ladder instead (a fan of triangles into the middle shades in a dark blotch: the owner's)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = [[bm.verts.new(P(r * math.cos(2 * math.pi * j / segs), y, r * math.sin(2 * math.pi * j / segs))) for j in range(segs)]
             if r > 1e-6 else None for (r, y) in prof]

    def uv(f, j=None):
        for n, lp in enumerate(f.loops):
            co = lp.vert.co
            if j is None:
                lp[uvl].uv = (co.x * 1.4 + 0.5, 0.02 + 0.02 * (co.y / R))
            else:
                lp[uvl].uv = ((j + (n in (2, 3))) / segs * 3, min(0.995, max(0.005, (co.z - low) / (high - low))))
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        if a is None or b is None:
            for f in ladder_fill(bm, a or b):
                uv(f)
            continue
        for j in range(segs):
            j2 = (j + 1) % segs
            uv(bm.faces.new((a[j], b[j], b[j2], a[j2])), j)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


# ---- the pot: its foot rounded into its sides, straight up, the rim rolled over outward; the inside its own duller grey (its numbers what they were: the
# ladle's worked out by them, GuestBar3D's potAt) ----
outside = [(0.0, 0.0), (R * 0.93, 0.0), (R * 0.975, 0.008), (R * 0.998, 0.03), (R * 1.0, 0.06), (R * 1.008, H - 0.026), (R * 1.016, H - 0.012), (R * 1.05, H - 0.008),
           (R * 1.066, H + 0.004), (R * 1.056, H + 0.016), (R * 1.03, H + 0.02), (R * 1.0, H + 0.018)]
mesh("MisoPotBody", lathe("MisoPotBody", outside), "alu")
inside = [(R * 1.0, H + 0.018), (R * 0.975, H - 0.01), (R * 0.965, 0.03), (R * 0.9, 0.012), (0.0, 0.012)]
bm_in = lathe("MisoPotInside", inside, high=H + 0.018, low=0.0)
# (the inside facing in, into the pot: its walls toward the middle and its floor up (item 393, the owner's 「湯鍋紅色加熱不應該穿透」):
# lathe() turns its faces out as an outside's are, and so the inside faced out and down, every face of it unseen from above; looking in,
# the warmer's red glow under the pot showed through its floor and the body's ink lines through its walls)
bmesh.ops.reverse_faces(bm_in, faces=bm_in.faces)
mesh("MisoPotInside", bm_in, "inside")
# ---- its two handles: round bar bent out and up, a flat pad at each end against the side with two rivets through it ----
PLAIN = 0.93               # (the plain band of the side's picture, for the handles)


def tube(bm, uvl, pts, rad, n=6):
    rings = []
    for i, c in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        up = Vector((0, 1, 0))
        a = t.cross(up)
        a = a.normalized() if a.length > 1e-4 else Vector((1, 0, 0))
        b2 = a.cross(t).normalized()
        q = rad[i] if isinstance(rad, (list, tuple)) else rad
        rings.append([bm.verts.new(P(*(c + a * q * math.cos(2 * math.pi * (k + 0.5) / n) + b2 * q * math.sin(2 * math.pi * (k + 0.5) / n)))) for k in range(n)])
    for i in range(len(rings) - 1):
        for k in range(n):
            f = bm.faces.new((rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]))
            for lp, (x, y) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                lp[uvl].uv = (x * 0.03, PLAIN - 0.02 + 0.04 * y / n)


for sd in (-1, 1):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    y0, out = H - 0.085, lambda d, z: sd * math.sqrt(max(0, (R * 1.004 + d) ** 2 - z * z))        # noqa: E731
    tube(bm, uvl, [Vector((out(0.008, z), y0 + dy, z)) + Vector((sd * d, 0, 0)) for z, d, dy in
                   ((-0.088, 0.0, 0.0), (-0.084, 0.030, 0.008), (-0.066, 0.058, 0.020), (-0.030, 0.071, 0.026), (0.030, 0.071, 0.026), (0.066, 0.058, 0.020), (0.084, 0.030, 0.008), (0.088, 0.0, 0.0))], 0.0125)
    for z in (-0.088, 0.088):
        # (the pad: eight-sided, bent to the pot's round, and its rivets)
        fr = [Vector((out(0.0085, z + 0.027 * math.cos(a)), y0 + 0.036 * math.sin(a), z + 0.027 * math.cos(a))) for a in np.linspace(0, 2 * math.pi, 9)[:8] + math.pi / 8]
        bk = [Vector((out(-0.002, z + 0.030 * math.cos(a)), y0 + 0.040 * math.sin(a), z + 0.030 * math.cos(a))) for a in np.linspace(0, 2 * math.pi, 9)[:8] + math.pi / 8]
        vf, vb = [bm.verts.new(P(*q)) for q in fr], [bm.verts.new(P(*q)) for q in bk]
        faces = [bm.faces.new((vf[k], vf[(k + 1) % 8], vb[(k + 1) % 8], vb[k])) for k in range(8)] + ladder_fill(bm, vf)
        for dy in (-0.021, 0.021):
            c = Vector((out(0.0085, z), y0 + dy, z))
            ro = [bm.verts.new(P(c.x - sd * 0.001, c.y + 0.0085 * math.sin(a), c.z + 0.0085 * math.cos(a))) for a in np.linspace(0, 2 * math.pi, 7)[:6]]
            ri = [bm.verts.new(P(c.x + sd * 0.0055, c.y + 0.0052 * math.sin(a), c.z + 0.0052 * math.cos(a))) for a in np.linspace(0, 2 * math.pi, 7)[:6]]
            faces += [bm.faces.new((ro[k], ro[(k + 1) % 6], ri[(k + 1) % 6], ri[k])) for k in range(6)] + ladder_fill(bm, ri)
        for f in faces:
            for lp in f.loops:
                lp[uvl].uv = (lp.vert.co.y * 0.5, PLAIN + 0.02 * lp.vert.co.z)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh(f"MisoPotHandle{sd}", bm, "alu")

# ---- the lid: three boards of hinoki, its edge rounded off, a thick bar across the boards to take hold of, hollowed under for the fingers ----
LR, LT, SEG = R * 1.06, 0.028, 28
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
prof = [(LR - 0.006, 0.0), (LR, 0.005), (LR, LT - 0.007), (LR - 0.007, LT)]
rings = [[bm.verts.new(P(r * math.cos(2 * math.pi * j / SEG), y, r * math.sin(2 * math.pi * j / SEG))) for j in range(SEG)] for r, y in prof]
flat_uv = lambda co: (co.x / (2 * LR) * 0.985 + 0.5, -co.y / (2 * LR) * 0.985 + 0.5)        # noqa: E731
for a, b in zip(rings, rings[1:]):
    for j in range(SEG):
        bm.faces.new((a[j], a[(j + 1) % SEG], b[(j + 1) % SEG], b[j]))
ladder_fill(bm, rings[-1])
ladder_fill(bm, list(reversed(rings[0])))
for f in bm.faces:
    for lp in f.loops:
        lp[uvl].uv = flat_uv(lp.vert.co)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
lid = mesh("MisoPotLid", bm, "lid")
flat_ends(lid)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
# (its section, foot to top: wide where it's let into the boards, in for the fingers, out again and rounded over; its ends sloped)
sect = [(0.023, 0.0), (0.0165, 0.013), (0.0175, 0.022), (0.0245, 0.034), (0.0225, 0.045), (0.013, 0.050)]
sect = sect + [(-x, y) for x, y in reversed(sect)]
ends = [(-0.148, 0.80), (-0.128, 1.0), (0.128, 1.0), (0.148, 0.80)]
rings = [[bm.verts.new(P(x * (1 if k_ == 1.0 else 0.9), LT - 0.001 + y * k_, z)) for x, y in sect] for z, k_ in ends]
n = len(sect)
for i in range(3):
    for k in range(n - 1):
        f = bm.faces.new((rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]))
for r_ in (rings[0], rings[-1]):
    for k in range(n // 2 - 1):
        bm.faces.new((r_[k], r_[k + 1], r_[n - 2 - k], r_[n - 1 - k]))
for f in bm.faces:
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = (0.30 + co.y * 1.3, 0.155 + (co.x + 0.6 * co.z) * 1.1)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
grip = mesh("MisoPotLidGrip", bm, "lid")
grip.parent = lid
# (pushed back off a third of the way and tipped up a little, resting on the rim at the back)
lid.location = P(0.0, H + 0.02, -R * 0.42)
lid.rotation_euler = (math.radians(-6), 0, 0)

# ---- the soup's face, twice: the broth, and the clouds over it ----
for name, r, mat in (("MisoBroth", SOUP_R, "broth"), ("MisoClouds", SOUP_R - 0.001, "clouds")):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    ladder_fill(bm, [bm.verts.new(P(r * math.cos(2 * math.pi * j / 24), 0, -r * math.sin(2 * math.pi * j / 24))) for j in range(24)])
    for f in bm.faces:
        if f.normal.z < 0:
            f.normal_flip()
        for lp in f.loops:
            lp[uvl].uv = (lp.vert.co.x / (2 * SOUP_R) + 0.5, lp.vert.co.y / (2 * SOUP_R) + 0.5)
    bm.normal_update()
    if next(iter(bm.faces)).normal.z < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    mesh(name, bm, mat, False)

# ---- what floats on it, each at the origin as it lies on the soup's face; their ink line in them, inside out, in the picture's dark corner ----
INK_AT = (0.75, 0.75)


def inked(bm, uvl, wide):
    bm.normal_update()
    was = list(bm.faces)
    out = {v: bm.verts.new(v.co + v.normal * wide) for v in list(bm.verts)}
    for f in was:
        g = bm.faces.new([out[v] for v in reversed(f.verts)])
        for lp in g.loops:
            lp[uvl].uv = INK_AT


bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
s, h = 0.0175, 0.0125
box = lambda k_, z: [bm.verts.new((x * s * k_, y * s * k_, z)) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))]        # noqa: E731
lo, hi, top = box(1.0, -0.012), box(1.0, h - 0.003), box(0.87, h)
for a, b in ((lo, hi), (hi, top)):
    for j in range(4):
        bm.faces.new((a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]))
bm.faces.new(top)
for f in bm.faces:
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = (0.25 + (co.x + 0.3 * co.z) * 5.5, 0.25 + (co.y + 0.8 * co.z) * 5.5)
inked(bm, uvl, 0.0014)
mesh("MisoTofu", bm, "bits", False)

bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
# (a leaf crumpled as it comes up in the soup: five across its length, three over its width)
rows_ = [(-0.030, 0.006, 0.0), (-0.017, 0.017, 0.0035), (0.0, 0.021, 0.0015), (0.016, 0.016, 0.0045), (0.029, 0.005, 0.001)]
grid = [[bm.verts.new((x + 0.003 * math.sin(j * 2.1 + i), w * (j - 1), 0.0008 + z + (0.0035 if j == 1 else 0.0) * math.cos(i * 1.9))) for j in range(3)] for i, (x, w, z) in enumerate(rows_)]
for i in range(4):
    for j in range(2):
        f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
        for lp, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
            lp[uvl].uv = (0.53 + 0.44 * b / 2, 0.03 + 0.44 * a / 4)
mesh("MisoWakame", bm, "bits")

bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
NEGI = [(0.0045, 0.0012), (0.0062, 0.0034), (0.0098, 0.0034), (0.0112, 0.0006)]
rings = [[bm.verts.new((r * math.cos(2 * math.pi * j / 8) * 1.08, r * math.sin(2 * math.pi * j / 8) * 0.94, z)) for j in range(8)] for r, z in NEGI]
for i in range(3):
    for j in range(8):
        f = bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][(j + 1) % 8], rings[i][(j + 1) % 8]))
        for lp, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
            lp[uvl].uv = (0.04 + 0.42 * b / 8, 0.54 + 0.42 * a / 3)
mesh("MisoNegi", bm, "bits")

root = bpy.data.objects.new("MisoPot", None)
bpy.context.collection.objects.link(root)
for o in parts:
    if o.parent is None:
        o.parent = root
print("MISOPOT_TRIS", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons), {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts})
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "misoPot.glb"), os.path.join(PROJECT, "blender", "misopot.blend"), None)
print("MISOPOT_DONE", os.path.getsize(os.path.join(PROJECT, "public", "models", "misoPot.glb")))
