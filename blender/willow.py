"""A weeping willow (柳) in a tall glazed pot, by the sake barrels in the front corner (the owner's: its quality up, its faces not too many;
it was a pot, a stick, fourteen tubes and 140 little cones, 2,128 triangles): willow.glb, node "Willow".

The pot turned on 16 sides, its glaze a celadon green-grey run pale down from the rim in drips, its foot unglazed clay; dark soil in it. A
slender trunk with an easy S in it (6 sides), six branches arching out from its top and over (4 sides). From the branches hang the willow's
long twigs: each a thin thread with its narrow leaves alternating down it, every leaf a folded one of its own (blender/foliage.py, item 2006;
they were strips crossed, painted and cut out by their alpha). WillowLeaves: the game's own leaf material, no ink line.

Materials: WillowPot, WillowSoil, WillowBark, Foliage.

The game's frame (y up), the pot's foot's middle at the origin.

Run:
    blender -b --factory-startup --python blender/willow.py -- <project path> [preview.png]
"""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
from foliage import Foliage, lin as leaf_lin, mixed  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
rnd = random.Random(23)
npr = np.random.default_rng(23)
A_TWIG = 20          # (so many leaves down a twig)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


# =====================================================================
# Pictures
# =====================================================================
# (the glaze: a deep celadon grey-green, mottled; from the rim a paler glaze run down in drips of different lengths; the foot bare clay)
S = 256
gu, gv = grid01(S)            # (u round the pot, v up it: row 0 at the foot)
base = mix((0.1, 0.11, 0.115), (0.17, 0.18, 0.185), fbm(S, 5, 9, 4))     # (a dark ink-grey stoneware glaze (the owner's), mottled)
drip_len = np.array([0.18 + 0.32 * rnd.random() ** 2 for _ in range(S)], np.float32)
drip_len = np.convolve(np.concatenate([drip_len[-4:], drip_len, drip_len[:4]]), np.ones(5) / 5, mode="same")[4:-4]
run = smooth(0.0, 0.06, gv - (1 - drip_len[None, :]))           # (1 from where each drip reaches up to the rim)
glaze = mix(base, (0.27, 0.31, 0.33), run * 0.7)                 # (a blue-grey glaze run down from the rim)
glaze = mix(glaze, (0.07, 0.08, 0.08), smooth(0.02, 0.0, np.abs(gv - (1 - drip_len[None, :]))) * 0.5)   # (a darker bead where a drip ends)
glaze = mix(glaze, (0.42, 0.33, 0.25), smooth(0.06, 0.03, gv))   # (the foot's bare clay)
glaze = np.clip(glaze * (0.94 + 0.12 * fbm(S, 40, 40, 2)[..., None]), 0, 1)
pot_tex = image("WillowPotGlaze", glaze)

# (the bark: grey-brown, furrowed along the trunk, a few pale lenticels)
bu, bv = grid01(S)
furrow = np.abs(np.sin((bu * 9 + fbm(S, 3, 12, 3) * 1.4) * math.pi))
bark = mix((0.3, 0.25, 0.19), (0.46, 0.4, 0.31), smooth(0.25, 0.9, furrow) * (0.7 + 0.3 * fbm(S, 6, 30, 3)))
bark = mix(bark, (0.62, 0.58, 0.48), (fbm(S, 60, 20, 2) > 0.8).astype(np.float32) * 0.35)
bark_tex = image("WillowBarkPic", bark)

# (a hanging twig's leaves, down it from the branch, as they were drawn when they were a picture: how far down (0..1), which side, how long,
# how far off the twig it points, its green; A_TWIG of them, longer (item 2006))
GREENS = [(0.42, 0.58, 0.22), (0.5, 0.66, 0.27), (0.36, 0.52, 0.2), (0.56, 0.7, 0.32), (0.46, 0.6, 0.24)]
SPRAY = []
y = 18.0
while y < 984:
    L = 66 + 30 * rnd.random() * (0.6 + 0.4 * y / 1024)         # (a little longer toward the tip, as willow's are)
    rnd.random()
    ang = math.radians(28 + 16 * rnd.random())                  # (off the twig, down and out)
    g = np.array(GREENS[rnd.randrange(len(GREENS))]) * (0.9 + 0.2 * rnd.random())
    SPRAY.append((y / 1024, L, ang, g))
    y += 19 + 10 * rnd.random()
SPRAY = [SPRAY[int(1 + m * (len(SPRAY) - 2) / (A_TWIG - 1))] for m in range(A_TWIG)]
# (the leaves deeper toward the branch and fresher toward the tips (the owner's): a dark ink green to a young yellow green down each twig)
DEEP, FRESH = np.array((0.24, 0.37, 0.165)), np.array((0.55, 0.7, 0.29))
# (the moss: speckled greens, a darker hollow here and there)
mu, mv = grid01(S)
moss = mix((0.16, 0.26, 0.1), (0.3, 0.45, 0.16), fbm(S, 18, 18, 3))
moss = mix(moss, (0.1, 0.16, 0.07), smooth(0.6, 0.8, fbm(S, 5, 5, 3)) * 0.5)
moss_tex = image("WillowMossPic", np.clip(moss * (0.85 + 0.3 * fbm(S, 60, 60, 2)[..., None]), 0, 1))

M = {
    "pot": pbr("WillowPot", (1, 1, 1), tex=pot_tex, rough=0.3),
    "soil": pbr("WillowSoil", (1, 1, 1), tex=moss_tex, rough=0.95),
    "bark": pbr("WillowBark", (1, 1, 1), tex=bark_tex, rough=0.85),
}
parts = []


def mesh_from(name, verts, faces, uvs, mat, smooth_shade=True):
    """a mesh in the game's frame: its vertices (game coords), faces, and each face's loops' UVs"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([P(*v) for v in verts], [], faces)
    me.update()
    uvl = me.uv_layers.new().data
    for poly, fu in zip(me.polygons, uvs):
        for li, uv in zip(poly.loop_indices, fu):
            uvl[li].uv = uv
        poly.use_smooth = smooth_shade
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


# =====================================================================
# The pot: turned from its profile on 16 sides, the soil's disc in it
# =====================================================================
SEG = 16
# (a wide-mouthed stoneware pot (the owner's): a foot ring, drawn in at the waist, swelling to a broad rim with a soft bevel)
PROFILE = [(0.1, 0.0), (0.108, 0.012), (0.12, 0.06), (0.113, 0.14), (0.122, 0.22), (0.142, 0.29), (0.154, 0.312), (0.158, 0.326),
           (0.152, 0.336), (0.14, 0.332), (0.136, 0.31)]
SOIL_Y = 0.31
verts, faces, uvs = [], [], []
n = len(PROFILE)
lens = [0.0]
for i in range(1, n):
    lens.append(lens[-1] + math.dist(PROFILE[i - 1], PROFILE[i]))
for i, (r, h) in enumerate(PROFILE):
    for k in range(SEG + 1):
        a = 2 * math.pi * k / SEG
        verts.append((r * math.cos(a), h, r * math.sin(a)))
for i in range(n - 1):
    for k in range(SEG):
        a0, a1 = i * (SEG + 1) + k, (i + 1) * (SEG + 1) + k
        faces.append((a0, a1, a1 + 1, a0 + 1))
        v0, v1 = lens[i] / lens[-1], lens[i + 1] / lens[-1]
        uvs.append([(k / SEG, v0), (k / SEG, v1), ((k + 1) / SEG, v1), ((k + 1) / SEG, v0)])
# (the foot closed by its own ring, laddered on export (never a fan into the middle): its UVs on the bare clay at the glaze's foot)
faces.append(tuple(range(SEG)))
uvs.append([(k / SEG, 0.01) for k in range(SEG)])
pot = mesh_from("WillowPotBody", verts, faces, uvs, M["pot"])
parts.append(pot)
# (the soil: a disc at the soil's level inside the rim, a ladder across it)
sv = [(0.135 * math.cos(2 * math.pi * k / SEG), SOIL_Y, 0.135 * math.sin(2 * math.pi * k / SEG)) for k in range(SEG)]
soil = mesh_from("WillowSoilTop", sv, [tuple(reversed(range(SEG)))], [[(0.5 + 0.5 * math.cos(2 * math.pi * k / SEG), 0.5 + 0.5 * math.sin(2 * math.pi * k / SEG)) for k in reversed(range(SEG))]], M["soil"], smooth_shade=False)
parts.append(soil)
# (moss over it: a few low cushions, flattened, here and there round the trunk)
for k in range(6):
    a = k / 6 * 2 * math.pi + rnd.uniform(-0.3, 0.3)
    rr = rnd.uniform(0.04, 0.1)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1, location=P(rr * math.cos(a), SOIL_Y, rr * math.sin(a)))
    mound = bpy.context.active_object
    sz = rnd.uniform(0.028, 0.045)
    mound.scale = (sz, sz, sz * 0.35)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mound.name = f"WillowMoss{k}"
    mound.data.materials.append(M["soil"])
    me = mound.data
    uvl = me.uv_layers.new().data
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uvl[li].uv = (0.5 + co.x * 4, 0.5 + co.y * 4)
    parts.append(mound)


# =====================================================================
# The trunk and the branches: tubes along curves
# =====================================================================
def tube(name, pts, r0, r1, sides, mat):
    """a tube along `pts` (game coords), its radius r0 at the start to r1 at the end, `sides` round, its far end left open (hidden in the
    leaves), its near end in the pot or the trunk"""
    verts, faces, uvs = [], [], []
    m = len(pts)
    for i, p in enumerate(pts):
        a = Vector(pts[max(0, i - 1)]); b = Vector(pts[min(m - 1, i + 1)])
        t = (b - a).normalized()
        u = t.cross(Vector((0, 1, 0)))
        if u.length < 1e-4:
            u = t.cross(Vector((1, 0, 0)))
        u.normalize()
        w = t.cross(u).normalized()
        r = r0 + (r1 - r0) * i / (m - 1)
        for k in range(sides + 1):
            ang = 2 * math.pi * k / sides
            q = Vector(p) + (u * math.cos(ang) + w * math.sin(ang)) * r
            verts.append(tuple(q))
    for i in range(m - 1):
        for k in range(sides):
            a0, a1 = i * (sides + 1) + k, (i + 1) * (sides + 1) + k
            faces.append((a0, a0 + 1, a1 + 1, a1))
            uvs.append([(k / sides, i / (m - 1) * 3), ((k + 1) / sides, i / (m - 1) * 3), ((k + 1) / sides, (i + 1) / (m - 1) * 3), (k / sides, (i + 1) / (m - 1) * 3)])
    return mesh_from(name, verts, faces, uvs, mat)


# (the trunk thicker at the foot, leaning and bending as a bunjin tree does (the owner's), not a straight stick)
TOP = Vector((0.03, 1.08, -0.006))
trunk_pts = [(0.0, 0.29, 0.0), (0.03, 0.44, 0.012), (0.008, 0.6, -0.008), (0.05, 0.78, -0.018), (0.046, 0.94, -0.012), tuple(TOP)]
parts.append(tube("WillowTrunk", trunk_pts, 0.036, 0.011, 8, M["bark"]))
TRUNK = [Vector(p) for p in trunk_pts]
hang = []   # (where twigs hang from: (point, outward direction))
# (four main branches from up the trunk at different heights, round it at uneven turns, reaching out different lengths: not one fan)
for b, (at, a, reach) in enumerate([(0.62, 0.3, 0.3), (0.76, 2.4, 0.26), (0.88, 4.2, 0.24), (1.0, 5.4, 0.2)]):
    a += rnd.uniform(-0.2, 0.2)
    d = Vector((math.cos(a), 0, math.sin(a)))
    i0 = max(1, min(len(TRUNK) - 1, int(at * (len(TRUNK) - 1))))
    start = TRUNK[i0 - 1].lerp(TRUNK[i0], at * (len(TRUNK) - 1) - (i0 - 1)) if at < 1 else TOP.copy()
    ctrl = [start, start + d * reach * 0.45 + Vector((0, 0.07, 0)), start + d * reach * 0.85 + Vector((0, 0.06, 0)),
            start + d * reach * 1.1 + Vector((0, 0.0, 0)), start + d * reach * 1.25 + Vector((0, -0.08, 0))]
    # (a smooth arch through those: a Catmull-Rom curve, 9 points)
    pts = []
    for i in range(9):
        f = i / 8 * (len(ctrl) - 1)
        k = min(int(f), len(ctrl) - 2)
        t = f - k
        p0, p1, p2, p3 = ctrl[max(0, k - 1)], ctrl[k], ctrl[k + 1], ctrl[min(len(ctrl) - 1, k + 2)]
        pts.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    parts.append(tube(f"WillowBranch{b}", [tuple(p) for p in pts], 0.011, 0.003, 5, M["bark"]))
    for f in (0.25, 0.4, 0.55, 0.7, 0.85, 1.0):
        # (along its outer part, and its tip)
        i = f * (len(pts) - 1)
        p = pts[int(i)].lerp(pts[min(len(pts) - 1, int(i) + 1)], i - int(i))
        hang.append((p, d))
    # (a twig or two from the trunk's top between the branches)
    hang.append((TOP + d.copy() * 0.05 + Vector((0, 0.02, 0)), d))


# =====================================================================
# The hanging twigs: each falling from where it hangs, curving out a little and swaying, its leaves off it by turns, round it too
# =====================================================================
leaves, tone = Foliage("WillowLeaves", to=P), random.Random(2006)
SEGS = 6
for j, (p, d) in enumerate(hang):
    # (those nearer the trunk shorter, filling the crown; the outer ones falling furthest)
    length = rnd.uniform(0.3, 0.5) if (p - TOP).length < 0.14 else rnd.uniform(0.45, 0.8)
    width = rnd.uniform(0.06, 0.075)
    out = rnd.uniform(0.03, 0.08)
    turn = rnd.uniform(-0.6, 0.6)
    dd = Vector((d.x * math.cos(turn) - d.z * math.sin(turn), 0, d.x * math.sin(turn) + d.z * math.cos(turn)))
    side = Vector((-dd.z, 0, dd.x))
    path = [p + dd * (out * math.sin(i / SEGS * math.pi * 0.6)) + Vector((0, -length * i / SEGS, 0)) + side * (0.015 * math.sin(i / SEGS * math.pi * 1.5 + j))
            for i in range(SEGS + 1)]
    twig = tuple(leaf_lin((0.36, 0.37, 0.17)))
    leaves.thread([path[0], path[2], path[4], path[6]], 0.0042, 0.0, twig, leaf_lin((0.5, 0.58, 0.27)), side=side + dd * tone.uniform(-0.8, 0.8))
    round_ = tone.uniform(0, math.pi)
    for m, (f, L, ang, g) in enumerate(SPRAY):
        k = min(SEGS - 1, int(f * SEGS))
        q = path[k].lerp(path[k + 1], f * SEGS - k)
        # (by turns to one side and the other, the pair's plane turning round the twig as it goes down: body from any side)
        a_ = round_ + m * math.pi + (m // 2) * 0.9 + tone.uniform(-0.35, 0.35)
        o = side * math.cos(a_) + dd * math.sin(a_)
        long_ = L / 128 * width * 1.9
        tip = q + (o * math.sin(ang) + Vector((0, -math.cos(ang), 0))) * long_
        green = np.clip(g * 0.45 + (DEEP * (1 - f) + FRESH * f) * 0.75, 0, 1)
        leaves.leaf(q, tip, long_ * 0.17, leaf_lin(green * 0.8), leaf_lin(np.clip(green * 1.12, 0, 1)), at=0.38, fold=0.2, twist=tone.uniform(-0.9, 0.9), row="blade")
leaves = leaves.done()
parts.append(leaves)

root = bpy.data.objects.new("Willow", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
print("WILLOW_TRIS", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons))
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    target = P(0, 0.7, 0)
    cam.location = P(1.4, 1.1, 1.9)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.2, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "willow.glb"), os.path.join(PROJECT, "blender", "willow.blend"), PREVIEW)
print("WILLOW_DONE")
