"""The hearth's own things (item 2025, the owner's 「整個照影片改」「照他的擺法調整」: a robatayaki in Hakata, a whole table's worth of salt in a low black iron
frame, a clear guard before the customers, an iron pipe up through the middle for the fire's air): hearth.glb. Its salt isn't here: it changes under every tool he
takes to it (game/kitchen/saltField, drawn by shops/grill/roasting/hearthBed).

The fire's own frame, metres: the fire's middle on the table's top at the origin, x along the table (+ toward the third cook's bay), y up, z across it (+ toward the
owner's side). Its measures are game/kitchen/hearthBox.ts's: change them there and here together (tests/bdd/hearth-box reads the model's).

- HearthFrame: the frame: one band of quads round, mitred at its corners: its outer face, an eased edge, its flat top, an eased edge, its inner face down into the salt;
  blackened iron, rubbed a little brighter along its two top edges by the years of hands and cloths (its picture), a flat strap over each corner with a bolt either
  side of it, all of it drawn from the one picture (the straps' and the bolts' iron on the part of it that's down under the salt).
- HearthPipe: the air pipe, open at the top: its foot's middle the origin (the game stands it in the salt, lifts it, knocks it clean).
- HearthGuard: the guard's steel: a rail along the top, a foot and a clip at each post. HearthPane: its pane, the glass its own.

Run:
    blender -b --factory-startup --python blender/hearth.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, fbm, grid01, image, mix, pbr, smooth  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- hearthBox.ts's numbers
U0, U1, V0, V1, RIM, TOP, SALT = -1.2, 1.09, -2.0, 0.744, 0.07, 0.215, 0.19
PIPE_R, PIPE_LONG = 0.085, 0.36
GUARD_UP, GUARD_V = 0.36, V0 + RIM / 2


def P(x, y, z):
    """the game's frame into Blender's"""
    return Vector((x, -z, y))


def iron(n):
    """blackened iron, v across the frame's face from its foot outside, over its top, to the salt inside: near black, faintly mottled where it was hammered and oiled, its two top
    edges rubbed to a soft grey, a breath of salt along the inside"""
    u, v = grid01(n)
    m = fbm(n, 6, 6, 4)
    col = mix((0.030, 0.028, 0.027), (0.062, 0.057, 0.053), smooth(0.3, 0.75, m))
    col = mix(col, (0.018, 0.016, 0.016), smooth(0.62, 0.9, fbm(n, 14, 14, 3)) * 0.6)
    worn = fbm(n, 24, 10, 3)
    for at in (EDGE_V[1], EDGE_V[2]):
        col = mix(col, (0.20, 0.19, 0.18), np.exp(-(((v - at) / 0.022) ** 2)) * (0.35 + 0.65 * smooth(0.35, 0.8, worn)) * 0.75)
    col = mix(col, (0.62, 0.60, 0.56), smooth(EDGE_V[2] + 0.015, EDGE_V[2] + 0.03, v) * smooth(0.45, 0.85, fbm(n, 30, 30, 3)) * 0.3)
    # (the straps' iron, a shade lighter and browner; the bolts', rubbed)
    col = mix(col, mix((0.050, 0.044, 0.040), (0.095, 0.083, 0.074), smooth(0.3, 0.8, m)), smooth(STRAP_V[0] - 0.02, STRAP_V[0] - 0.01, v))
    col = mix(col, (0.17, 0.155, 0.14), smooth(BOLT_V - 0.025, BOLT_V - 0.015, v))
    return col


# the frame's section, from its foot outside round to the salt inside: (how far in from the outside, how high)
B = 0.012
SECTION = [(0.0, 0.0), (0.0, TOP - B), (B, TOP), (RIM - B, TOP), (RIM, TOP - B), (RIM, SALT - 0.09)]
LONG = [0.0]
for (a0, b0), (a1, b1) in zip(SECTION, SECTION[1:]):
    LONG.append(LONG[-1] + math.hypot(a1 - a0, b1 - b0))
EDGE_V = [(LONG[1] + LONG[2]) / 2 / LONG[-1]] * 2 + [(LONG[3] + LONG[4]) / 2 / LONG[-1]]
# (what's under the salt of the inner face, from there down: the straps' and the bolts' places on the picture)
UNDER = 1 - (0.09 - 0.03) / LONG[-1]
STRAP_V, BOLT_V = (UNDER, 0.945), 0.975
M = {
    "iron": pbr("HearthIron", tex=image("T_HearthIron", iron(512)), rough=0.5, metal=0.0),
    "pipe": pbr("HearthPipeIron", (0.13, 0.12, 0.115), rough=0.45),
    "bore": pbr("HearthPipeBore", (0.012, 0.011, 0.011), rough=0.9),
    "steel": pbr("HearthGuardSteel", (0.62, 0.64, 0.66), rough=0.3),
    "pane": pbr("HearthPaneGlass", (0.85, 0.93, 0.96), rough=0.05),
}
ROOTS, PARTS = {}, []


def new_root(name):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    ROOTS[name] = o
    return o


def mesh(name, verts, faces, mat, root, uvs=None, smooth_=False, flip=False, out=False):
    """`uvs` by face, as the faces' corners go; `out`: a shut thing's faces turned outward"""
    bm = bmesh.new()
    vs = [bm.verts.new(P(*v)) for v in verts]
    uvl = bm.loops.layers.uv.verify()
    for k, f in enumerate(faces):
        bf = bm.faces.new([vs[i] for i in (reversed(f) if flip else f)])
        if uvs:
            for lp, uv in zip(bf.loops, (list(reversed(uvs[k])) if flip else uvs[k])):
                lp[uvl].uv = uv
    if not uvs or out:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(M[mat])
    for p in me.polygons:
        p.use_smooth = smooth_
    o.parent = ROOTS[root]
    PARTS.append(o)
    return o


def box(name, x0, x1, y0, y1, z0, z1, mat, root):
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)]
    return mesh(name, v, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], mat, root)


# ---------------------------------------------------------------- the frame
new_root("HearthFrame")
corners = [(U0, V0, 1, 1), (U1, V0, -1, 1), (U1, V1, -1, -1), (U0, V1, 1, -1)]
verts, faces, uvs = [], [], []
for cx, cz, dx, dz in corners:
    verts += [(cx + dx * i, h, cz + dz * i) for i, h in SECTION]
n = len(SECTION)
run = 0.0
for k in range(4):
    a, b = corners[k], corners[(k + 1) % 4]
    side = math.hypot(b[0] - a[0], b[1] - a[1])
    for j in range(n - 1):
        faces.append((k * n + j, k * n + j + 1, ((k + 1) % 4) * n + j + 1, ((k + 1) % 4) * n + j))
        i0, i1 = SECTION[j][0], SECTION[j + 1][0]
        v0, v1 = LONG[j] / LONG[-1], LONG[j + 1] / LONG[-1]
        # (the picture a metre of the frame long; drawn in at the mitres as the face is)
        uvs.append([(run + i0, v0), (run + i1, v1), (run + side - i1, v1), (run + side - i0, v0)])
    run += side
mesh("Frame", verts, faces, "iron", "HearthFrame", uvs)
# (a strap over each corner: a flat L on the top and down both outer faces, 3 mm proud; a bolt's head either side of the corner)
S, T = 0.2, 0.0035
for k, (cx, cz, dx, dz) in enumerate(corners):
    out = [(cx - dx * T, cz - dz * T), (cx + dx * S, cz - dz * T), (cx + dx * S, cz + dz * 0), (cx, cz), (cx, cz + dz * S), (cx - dx * T, cz + dz * S)]
    y0, y1 = 0.05, TOP - 0.05
    v = [(x, y0, z) for x, z in out] + [(x, y1, z) for x, z in out]
    # (its outer two faces, its top's and foot's thin edges, its ends)
    f = [(0, 1, 7, 6), (5, 0, 6, 11), (6, 7, 8, 9), (6, 9, 10, 11), (0, 3, 2, 1), (0, 5, 4, 3), (1, 2, 8, 7), (4, 5, 11, 10)]
    # (its picture: up the strap's height across its strip, round it along)
    at = [0.0, S + T, S, 0.0, S, S + T]
    uv = [[((at[i % 6]) * 1.0 + 0.23 * k, STRAP_V[0] + (STRAP_V[1] - STRAP_V[0]) * ((0.15 if i < 6 else 0.85) + (0.1 if (i % 6) in (2, 3, 4) else 0.0) - 0.05)) for i in q] for q in f]
    mesh(f"Strap{k}", v, f, "iron", "HearthFrame", uv, out=True)
    for along in (0, 1):
        ox, oz = (cx + dx * S * 0.66, cz - dz * T) if along == 0 else (cx - dx * T, cz + dz * S * 0.66)
        nx, nz = (0, -dz) if along == 0 else (-dx, 0)
        ring = []
        for i in range(8):
            a = 2 * math.pi * i / 8
            ring.append((math.cos(a) * 0.014, math.sin(a) * 0.014))
        vb = []
        for up, r in ((0.0, 1.0), (0.006, 0.8)):
            for c, s in ring:
                vb.append((ox + (c * r if along == 0 else 0) + nx * up, (y0 + y1) / 2 + s * r, oz + (c * r if along == 1 else 0) + nz * up))
        fb = [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)] + [tuple(range(8, 16))]
        mesh(f"Bolt{k}{along}", vb, fb, "iron", "HearthFrame", [[(0.13 * k + 0.31 * along + vb[i][1] * 0.2, BOLT_V + 0.004 * (i % 3 - 1)) for i in q] for q in fb], out=True)

# ---------------------------------------------------------------- the pipe
new_root("HearthPipe")
SEG, WALL = 18, 0.009
rings = [(PIPE_R, 0.0), (PIPE_R, PIPE_LONG - 0.003), (PIPE_R - 0.003, PIPE_LONG), (PIPE_R - WALL + 0.003, PIPE_LONG), (PIPE_R - WALL, PIPE_LONG - 0.003), (PIPE_R - WALL, 0.0)]


def lathe(name, rs, mat, root):
    vv = [(r * math.cos(2 * math.pi * i / SEG), y, r * math.sin(2 * math.pi * i / SEG)) for r, y in rs for i in range(SEG)]
    ff = [(j * SEG + i, j * SEG + (i + 1) % SEG, (j + 1) * SEG + (i + 1) % SEG, (j + 1) * SEG + i) for j in range(len(rs) - 1) for i in range(SEG)]
    return mesh(name, vv, ff, mat, root, smooth_=True)


lathe("PipeOut", rings[:4], "pipe", "HearthPipe")
inner = lathe("PipeIn", rings[4:], "bore", "HearthPipe")
bm = bmesh.new()
bm.from_mesh(inner.data)
# (its faces to the inside: seen down its mouth)
for f in bm.faces:
    c = f.calc_center_median()
    if f.normal.dot(Vector((c.x, c.y, 0))) > 0:
        f.normal_flip()
bm.to_mesh(inner.data)
bm.free()

# ---------------------------------------------------------------- the guard
new_root("HearthGuard")
x0, x1 = U0 + 0.02, U1 - 0.02
box("GuardRail", x0, x1, TOP + GUARD_UP - 0.008, TOP + GUARD_UP + 0.008, GUARD_V - 0.011, GUARD_V + 0.011, "steel", "HearthGuard")
box("GuardFoot", x0, x1, TOP, TOP + 0.014, GUARD_V - 0.011, GUARD_V + 0.011, "steel", "HearthGuard")
for k, x in enumerate((x0 + 0.011, (x0 + x1) / 2, x1 - 0.011)):
    box(f"GuardPost{k}", x - 0.011, x + 0.011, TOP + 0.014, TOP + GUARD_UP - 0.008, GUARD_V - 0.013, GUARD_V + 0.013, "steel", "HearthGuard")
new_root("HearthPane")
for k, (a, b) in enumerate(((x0 + 0.022, (x0 + x1) / 2 - 0.011), ((x0 + x1) / 2 + 0.011, x1 - 0.022))):
    lo, hi = TOP + 0.014, TOP + GUARD_UP - 0.008
    v = [(a, lo, GUARD_V), (b, lo, GUARD_V), (b, hi, GUARD_V), (a, hi, GUARD_V)]
    # (its picture over the whole guard's length: u along it, v up it)
    uv = [[((x - x0) / (x1 - x0), (y - lo) / (hi - lo)) for x, y, _ in v]]
    mesh(f"Pane{k}", v, [(0, 1, 2, 3)], "pane", "HearthPane", uv)

tris = {}
for o in PARTS:
    o.data.calc_loop_triangles()
    tris[o.parent.name] = tris.get(o.parent.name, 0) + len(o.data.loop_triangles)
print("HEARTH", tris, sum(tris.values()))

if PREVIEW:
    bpy.ops.object.light_add(type="AREA", location=P(-1.5, 3.2, 1.5))
    bpy.context.object.data.energy = 160
    bpy.context.object.data.size = 3
    bpy.ops.object.camera_add(location=P(1.9, 1.9, 2.3))
    cam = bpy.context.object
    cam.rotation_euler = (P(-0.1, 0.0, -0.7) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
root = bpy.data.objects.new("Hearth", None)
bpy.context.collection.objects.link(root)
for r in ROOTS.values():
    r.parent = root
export_dish(root, PARTS + list(ROOTS.values()), os.path.join(PROJECT, "public", "models", "hearth.glb"), os.path.join(PROJECT, "blender", "hearth.blend"), PREVIEW)
