"""The small wooden step before the till (paystep.glb; item 1953, the owner's 「我看客人都要身很長的手來結帳，看要不要上台階，如果還太遠就
加一個小台階。」): two treads; the one paying goes up it to the change tray.

A joiner's 踏み台, made to the place: the lower tread down in the genkan on its rush rug, the upper on over the edge of the room's floor to the
counter's foot, its sides cut to sit down over that edge. Two boards of keyaki, the nosing of each eased round and coming out a little over its
riser, three grooves routed along it for the soles; the sides and risers of walnut (the till's own), cut out in an arch at the foot; the treads
worn paler where the feet go. One picture for all of it. About 130 triangles.

The game's frame: its origin the middle of its back, as high as the rug; x along it (the till's own run), y up, z out into the genkan; the
bar's units, drawn as it is. Its sizes are game/world/payStep.ts's PAY_STEP (tests/bdd/pay-step holds the model to them).

Run:
    blender -b --factory-startup --python blender/paystep.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, fbm, grid01, image, mix, pbr, seed, smooth, vnoise  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)

# (its sizes: how wide; each tread's front and its top, the upper first; a board's thickness, a side's, how far a nosing's out over its riser)
W = 0.36
TREADS = ((0.41, 0.286), (0.58, 0.141))
# (the edge of the room's floor it sits down over: how far out from its back that is, how high the floor is there)
SILL, SILL_Y = 0.304, 0.093
T, SIDE, NOSE = 0.026, 0.024, 0.016
EASE = 0.009

# ---- one picture: the upper tread's top (v 0 to 0.34) and the lower's (0.34 to 0.5), both with their grain along u; the sides and risers in
# walnut (0.5 to 0.9), their grain along u too; the boards' edges and ends (0.9 to 1)
N = 512
seed(1953)
u, v = grid01(N)


def boards(vv, base, dark, wob, arcs, k, lines):
    """flat-sawn boards seen from above: nested arches along them, `lines` fine lines, pores; `vv` 0..1 across"""
    c = 0.5 + 0.2 * np.sin(2 * math.pi * (u * 0.8 + k)) + wob * 0.16
    ring = ((vv - c) * 2.0) ** 2 * arcs + u * 1.4 + wob * 1.1
    late = smooth(0.35, 0.98, np.sin(2 * math.pi * ring * 2.0))
    col = mix(base, dark, late * 0.34)
    fine = np.sin(2 * math.pi * (vv * lines + wob * 2.2))
    col = mix(col, dark, smooth(0.5, 1.0, fine) * 0.12)
    pores = smooth(0.70, 0.92, vnoise(N, 14, 120)) * smooth(0.35, 0.8, vnoise(N, 40, 40))
    return mix(col, col * np.float32(0.76), pores * 0.45)


wob = fbm(N, 2, 9, 4) - 0.5
keyaki = np.array((0.80, 0.56, 0.33), np.float32) * (0.93 + 0.14 * fbm(N, 2, 18, 3))[..., None]
walnut = np.array((0.40, 0.25, 0.155), np.float32) * (0.9 + 0.2 * fbm(N, 2, 20, 3))[..., None]
rgb = np.zeros((N, N, 3), np.float32)
for v0, v1, k, arcs, lines in ((0.0, 0.34, 0.13, 3.0, 15), (0.34, 0.5, 0.55, 1.1, 7)):
    s = np.clip((v - v0) / (v1 - v0), 0, 1)                  # (0 at its back, 1 at its nosing)
    col = boards(s, keyaki, keyaki * np.float32(0.62), wob, arcs, k, lines)
    # (worn paler in two soft patches where the feet come down, darker toward its ends and in at its back)
    feet = np.exp(-(((u - 0.36) / 0.13) ** 2 + ((s - 0.55) / 0.3) ** 2)) + np.exp(-(((u - 0.64) / 0.13) ** 2 + ((s - 0.55) / 0.3) ** 2))
    col = mix(col, np.array((0.90, 0.72, 0.50), np.float32), np.clip(feet, 0, 1) * 0.42)
    col = col * (1 - 0.2 * smooth(0.12, 0.0, np.minimum(u, 1 - u)) - 0.26 * smooth(0.16, 0.0, s))[..., None]
    # (the three grooves along the nosing: a dark line each, its far lip lit)
    # (as far in from the nosing on the one as on the other: `d` its depth in the game's units)
    d = 0.41 if v0 == 0.0 else 0.19
    for g in (0.026, 0.043, 0.060):
        ends = smooth(0.035, 0.06, np.minimum(u, 1 - u))
        off = (1 - s) * d - g
        col = mix(col, (0.25, 0.14, 0.07), np.exp(-(off / 0.0026) ** 2) * 0.85 * ends)
        col = mix(col, (0.95, 0.79, 0.56), np.exp(-((off + 0.0052) / 0.0024) ** 2) * 0.45 * ends)
    # (scuffs across it, faint)
    col = mix(col, (0.50, 0.36, 0.24), smooth(0.8, 0.92, vnoise(N, 16, 60)) * np.clip(feet, 0, 1) * 0.18)
    rgb = np.where(((v >= v0) & (v < v1))[..., None], col, rgb)
s = np.clip((v - 0.5) / 0.4, 0, 1)                           # (the walnut: 0 at the foot, 1 at its top)
col = boards(s, walnut, walnut * np.float32(0.55), wob, 2.2, 0.3, 13)
col = col * (0.74 + 0.26 * smooth(0.0, 0.22, s))[..., None]   # (the foot: shoes, the mop)
col = mix(col, (0.62, 0.47, 0.34), smooth(0.80, 0.93, vnoise(N, 30, 12)) * smooth(0.4, 0.05, s) * 0.3)
rgb = np.where(((v >= 0.5) & (v < 0.9))[..., None], col, rgb)
s = np.clip((v - 0.9) / 0.1, 0, 1)                           # (the boards' edges: the keyaki a shade down, its lines running along)
col = keyaki * np.float32(0.80)
col = mix(col, keyaki * np.float32(0.5), smooth(0.4, 0.95, np.sin(2 * math.pi * (s * 4 + wob * 1.5))) * 0.4)
rgb = np.where((v >= 0.9)[..., None], col, rgb)
MAT = pbr("PayStep", (1, 1, 1), tex=image("T_PayStep", np.clip(rgb, 0, 1).astype(np.float32)), rough=0.6)

bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")


def P(x, y, z):
    return Vector((x, -z, y))


def face(pts, uvs, smooth_=False):
    f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
    f.smooth = smooth_
    for loop, q in zip(f.loops, uvs):
        loop[uvl].uv = q
    return f


# ---- the treads: a board each, its front's top edge eased in two steps (its end grain's six-cornered), its underside only over the riser
prev = 0.0
for i, (front, top) in enumerate(TREADS):
    v0, v1 = ((0.004, 0.336), (0.344, 0.496))[i]
    back = 0.0 if i == 0 else TREADS[0][0] - NOSE - 0.004     # (the lower one goes in under the upper's riser)
    x0, x1 = -W / 2, W / 2
    low = top - T
    prof = [(back, top), (front - EASE, top), (front - EASE * 0.29, top - EASE * 0.29), (front, top - EASE), (front, low), (front - NOSE - 0.004, low)]
    vs = [v0, v1 - 0.012, v1 - 0.005, v1]
    for a in range(5):
        (za, ya), (zb, yb) = prof[a], prof[a + 1]
        if a < 3:
            q = [(0.004, vs[a]), (0.996, vs[a]), (0.996, vs[a + 1]), (0.004, vs[a + 1])]
        else:
            q = [(0.004, 0.92), (0.996, 0.92), (0.996, 0.98), (0.004, 0.98)]
        face([(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)], q)
    # (its two ends: the board's profile, closed at the back)
    ends = [(back, top), (front - EASE, top), (front - EASE * 0.29, top - EASE * 0.29), (front, top - EASE), (front, low), (back, low)]
    for x, flip in ((x0, True), (x1, False)):
        pts = [(x, y, z) for z, y in ends]
        q = [(0.1 + 0.8 * (z - back) / (front - back), 0.91 + 0.08 * (y - low) / T) for z, y in ends]
        # (as two four-sided pieces, not a fan)
        for idx in ((0, 1, 4, 5), (1, 2, 3, 4)):
            p_, q_ = [pts[j] for j in idx], [q[j] for j in idx]
            face(p_[::-1] if flip else p_, q_[::-1] if flip else q_)

# ---- the risers: a board of walnut each, in under the nosing
for i, (front, top) in enumerate(TREADS):
    z, y1 = front - NOSE, top - T
    y0 = 0.0 if i == 1 else TREADS[1][1]
    x0, x1 = -W / 2 + SIDE * 0.5, W / 2 - SIDE * 0.5
    a, b = 0.5 + 0.4 * (y0 / TREADS[0][1]), 0.5 + 0.4 * (y1 / TREADS[0][1])
    face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0.05, a + 0.004), (0.95, a + 0.004), (0.95, b), (0.05, b)])

# ---- the sides: cut in steps under the treads, the foot an arch between two feet; outer face, inner face and the arch's own underside
(D1, H1), (D2, H2) = TREADS
zf, zu, yu, yl = D2 - NOSE + 0.004, D1 - NOSE + 0.004, H1 - T, H2 - T
# (down on the rug from the floor's edge out: a foot either end of an arch; back over the floor, straight along it)
B0, FOOT, ARCH = SILL + 0.006, 0.055, 0.046
arch = [(zf - FOOT, 0.0), (zf - FOOT - 0.016, ARCH * 0.72), (zf - FOOT - 0.05, ARCH), (B0 + FOOT + 0.05, ARCH), (B0 + FOOT + 0.016, ARCH * 0.72), (B0 + FOOT, 0.0)]


def side_uv(z, y):
    return (0.03 + 0.94 * z / D2, 0.504 + 0.39 * y / H1)


for sx in (-1, 1):
    xo, xi = sx * (W / 2 - 0.004), sx * (W / 2 - 0.004 - SIDE)
    # (its outer face laid out in four-sided pieces: over the room's floor; the foot at its edge; over the arch up to under the treads; the front
    # foot. No inner face: nothing sees it but what's under the arch)
    ya = arch[1][1]
    quads = [
        [(0.0, SILL_Y), (B0, SILL_Y), (B0, yu), (0.0, yu)],
        [(B0, 0.0), arch[5], arch[4], (B0, ya)],
        [(B0, ya), arch[4], arch[3], (B0, ARCH)],
        [(B0, ARCH), arch[3], (arch[3][0], yu), (B0, yu)],
        [arch[3], (zu, ARCH), (zu, yu), (arch[3][0], yu)],
        [(zu, ARCH), arch[2], (arch[2][0], yl), (zu, yl)],
        [arch[2], (zf, ARCH), (zf, yl), (arch[2][0], yl)],
        [arch[2], arch[1], (zf, ya), (zf, ARCH)],
        [arch[1], arch[0], (zf, 0.0), (zf, ya)],
    ]
    for q in quads:
        f = face([(xo, y, z) for z, y in q], [side_uv(z, y) for z, y in q])
        f.normal_update()
        if f.normal.x * sx < 0:
            f.normal_flip()
    # (its front edges, a hair before the risers between them: from the foot up under the lower tread, and on up under the upper)
    for z_, y0, y1 in ((zf, 0.0, yl), (zu, H2, yu)):
        f = face([(xo, y0, z_), (xi, y0, z_), (xi, y1, z_), (xo, y1, z_)], [(uu, 0.504 + 0.39 * y / H1) for uu, y in ((0.30, y0), (0.36, y0), (0.36, y1), (0.30, y1))])
        f.normal_update()
        if -f.normal.y < 0:
            f.normal_flip()
    # (the board's own thickness round the arch, facing down into it)
    for i in range(len(arch) - 1):
        (za, y0), (zb, y1) = arch[i], arch[i + 1]
        f = face([(xo, y0, za), (xi, y0, za), (xi, y1, zb), (xo, y1, zb)], [(0.1, 0.51), (0.2, 0.51), (0.2, 0.55), (0.1, 0.55)])
        f.normal_update()
        mz, my = (arch[0][0] + arch[-1][0]) / 2 - (za + zb) / 2, -(y0 + y1) / 2
        if -f.normal.y * mz + f.normal.z * my < 0:
            f.normal_flip()

bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bmesh.ops.dissolve_degenerate(bm, dist=1e-6, edges=bm.edges)
me = bpy.data.meshes.new("PayStep")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("PayStep", me)
bpy.context.collection.objects.link(o)
o.data.materials.append(MAT)
print("PAYSTEP_TRIS", sum(len(p.vertices) - 2 for p in o.data.polygons), "FACES", len(o.data.polygons))
lo = [min(vv.co[k] for vv in o.data.vertices) for k in range(3)]
hi = [max(vv.co[k] for vv in o.data.vertices) for k in range(3)]
print("PAYSTEP_BOX x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f" % (lo[0], hi[0], lo[2], hi[2], -hi[1], -lo[1]))
root = bpy.data.objects.new("PayStepRoot", None)
bpy.context.collection.objects.link(root)
o.parent = root
if PREVIEW:
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.55, 0.62, 1.05)
    cam.rotation_euler = (P(0, 0.09, 0.2) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 60
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.2
    sun.rotation_euler = (0.7, 0.25, 0.5)
    bpy.context.collection.objects.link(sun)
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.52, 0.5, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    bpy.context.scene.world = w
export_dish(root, [o], os.path.join(PROJECT, "public", "models", "paystep.glb"), os.path.join(PROJECT, "blender", "paystep.blend"), PREVIEW)
