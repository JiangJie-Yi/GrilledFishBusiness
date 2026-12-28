"""The low cabinet the sake stand is on, under the shrine (item 2025, the owner's 「然後酒台移去其它地方，大改沒關係但功能要保留」: the hearth's salt goes right across the cook
table now, and the stand goes to the customers' wall, before them as they come in and from their stools): sakeCabinet.glb. A match for the helmet's cabinet beside it
(blender/kabutostand.py: its keyaki, its paler top): long and low, four doors sliding in two pairs, each a frame round a close upright lattice (千本格子) off washi paper,
a bronze pull let into its outer stile. Clean boxes, about 130 triangles: the grain, the lattice and the pulls in its picture (colour, their relief in a normal map).

Metres, the game's frame: y up from the floor, x along the wall (+ to the right as it's looked at), z out from it; its foot's middle at the origin.

Run:
    blender -b --factory-startup --python blender/sakecabinet.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, image, pbr  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)

W, D, H, TOP_T, OVER = 2.54, 0.725, 0.46, 0.04, 0.015
BACK, FRONT = -0.37, -0.37 + D
SIDE_T, PL_H = 0.032, 0.05
OPEN_Y = (0.074, 0.396)
DOOR_T = 0.016
BAY = (W - 3 * SIDE_T) / 2
DOOR_W = BAY / 2 + 0.012
TRACK_Z = (FRONT - 0.058, FRONT - 0.036)          # the back pair's, the front pair's (their backs)


def P(x, y, z):
    return Vector((x, -z, y))


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], np.float32)


# ---- its picture, 1024 square (u, v from its bottom left): a door's face (0..1, 0..0.5); the carcass's keyaki, its grain up it (0..0.25, 0.5..0.75); along it
# (0.25..1, 0.5..0.75); the top's paler board (0..1, 0.75..1)
N = 1024


def wood(h, w, tone, lines=30, seed=0, vertical=True, figure=0.8):
    """a wood's face (blender/kabutostand.py's), its grain along its length"""
    r = np.random.default_rng(seed)
    a = np.linspace(0, 1, w)[None, :] if vertical else np.linspace(0, 1, h)[:, None]
    b = np.linspace(0, 1, h)[:, None] if vertical else np.linspace(0, 1, w)[None, :]
    g = 0.5 + 0.5 * np.sin((a * lines + np.sin(b * 5 + a * 3) * figure + np.sin(b * 31) * 0.05) * math.pi * 2)
    k = 0.8 + 0.16 * g ** 1.7 - 0.07 * (r.random((1, w)) if vertical else r.random((h, 1))) + r.normal(0, 0.016, (h, w))
    return np.clip(k, 0, 1.2)[..., None] * lin(tone)[None, None, :]


def soft(d):
    """a shape's cover of a pixel from its signed distance (pixels, inside negative)"""
    return np.clip(0.5 - d, 0, 1)


KEYAKI, TOP, FRAME, KUMIKO, PAPER = "#7a4a2a", "#a8743f", "#8a5a32", "#a8784a", "#e6d8ba"
rgb = np.zeros((N, N, 3), np.float32)
height = np.ones((N, N), np.float32)
DH, DW = N // 2, N
yy, xx = np.mgrid[0:DH, 0:DW].astype(np.float32)
xc, yc = xx + 0.5, yy + 0.5
STX, RY = 40, 46
stile = (xc < STX) | (xc > DW - STX)
field = ~stile & (yc > RY) & (yc < DH - RY)
door = wood(DH, DW, FRAME, lines=9, seed=3, vertical=False)
door[stile] = wood(DH, DW, FRAME, lines=60, seed=4, vertical=True)[stile]
# (the paper: warm white, a soft mottle, dimmer up under the top rail where the lattice shades it)
r = np.random.default_rng(9)
paper = np.clip(1.0 + r.normal(0, 0.012, (DH, DW)) - 0.16 * np.clip((yc - (DH - RY - 60)) / 60, 0, 1), 0, 1.2)[..., None] * lin(PAPER)[None, None, :]
door[field] = paper[field]
dh = np.ones((DH, DW), np.float32)
dh[field] = 0.0
# (the lattice: an upright every 27 pixels, 11 wide; two thin bars across behind them)
n_bars = 34
pitch = (DW - 2 * STX) / n_bars
fx = (xc - STX) % pitch
up = np.where(field, soft(np.abs(fx - pitch / 2) - 5.6), 0)
cross = np.where(field, np.maximum(soft(np.abs(yc - DH * 0.35) - 4.5), soft(np.abs(yc - DH * 0.65) - 4.5)), 0)
shade = np.where(field, soft((np.abs(fx - pitch / 2 - 5) - 7) * 0.4), 0)
door *= (1 - 0.34 * shade * (1 - up))[..., None]
kum = wood(DH, DW, KUMIKO, lines=90, seed=8, vertical=True)
door = door * (1 - cross[..., None]) + kum * 0.72 * cross[..., None]
door = door * (1 - up[..., None]) + kum * up[..., None]
dh = np.maximum(dh, np.maximum(cross * 0.35, up * 0.6))
# (the pull: a tall bronze slot let into the outer stile (the left; the right-hand doors' picture turned over))
px, py = np.abs(xc - STX / 2 - 1), np.abs(yc - DH / 2)
slot = np.hypot(px, np.maximum(py - 42, 0))
rim, dish = soft(slot - 12.5), soft(slot - 8.5)
door = door * (1 - rim[..., None]) + lin("#8a6a38")[None, None, :] * rim[..., None]
door = door * (1 - dish[..., None]) + lin("#22170d")[None, None, :] * dish[..., None]
dh = dh * (1 - dish) + 0.2 * dish
rgb[0:DH, :] = door
height[0:DH, :] = dh
rgb[N // 2:3 * N // 4, 0:N // 4] = wood(N // 4, N // 4, KEYAKI, lines=9, seed=1, vertical=True)
rgb[N // 2:3 * N // 4, N // 4:N] = wood(N // 4, 3 * N // 4, KEYAKI, lines=7, seed=5, vertical=False)
rgb[3 * N // 4:N, :] = wood(N // 4, N, TOP, lines=11, seed=2, vertical=False, figure=1.3)


def normal_map(hf, strength=5.0):
    gy_, gx_ = np.gradient(hf)
    nx, ny, nz = -gx_ * strength, -gy_ * strength, np.ones_like(hf)
    L = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / L * 0.5 + 0.5, ny / L * 0.5 + 0.5, nz / L * 0.5 + 0.5], -1).astype(np.float32)


MAT = pbr("SakeCabinetWood", (1, 1, 1), tex=image("sakecabinet_wood", rgb), nrm=image("sakecabinet_nrm", normal_map(height), data=True), nrm_strength=0.8, rough=0.6)
DOORQ, UPQ, ALONGQ, TOPQ = (0, 0, 1, 0.5), (0, 0.5, 0.25, 0.75), (0.25, 0.5, 1, 0.75), (0, 0.75, 1, 1)
EDGE = 1.5 / N
parts = []


def slab(bm, uvl, x0, x1, y0, y1, z0, z1, quad, front=None, flip_u=False, skip=""):
    """a box; each face's picture its strip of `quad` (its grain along it), the front its own (`front`), turned over if `flip_u`; `skip`: faces never seen, left out"""
    faces = {
        "f": ((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)), "b": ((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)),
        "r": ((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)), "l": ((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)),
        "t": ((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)), "d": ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)),
    }
    for k, pts in faces.items():
        if k in skip:
            continue
        q = front if (k == "f" and front) else quad
        u0, v0, u1, v1 = q[0] + EDGE, q[1] + EDGE, q[2] - EDGE, q[3] - EDGE
        f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
        corners = ((1, 0), (0, 0), (0, 1), (1, 1)) if (front and k == "f" and flip_u) else ((0, 0), (1, 0), (1, 1), (0, 1))
        for lp, (a, b) in zip(f.loops, corners):
            lp[uvl].uv = (u0 + (u1 - u0) * a, v0 + (v1 - v0) * b)


bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
# the plinth, set back; the two sides and the post between; the floor's edge with the tracks; the rail over the doors; the dark behind them
slab(bm, uvl, -W / 2 + 0.03, W / 2 - 0.03, 0.0, PL_H, BACK + 0.01, FRONT - 0.03, ALONGQ, skip="bdt")
for x0 in (-W / 2, -SIDE_T / 2, W / 2 - SIDE_T):
    slab(bm, uvl, x0, x0 + SIDE_T, PL_H, H - TOP_T, BACK, FRONT, UPQ, skip="bdt")
for x0 in (-W / 2 + SIDE_T, SIDE_T / 2):
    slab(bm, uvl, x0, x0 + BAY, PL_H, OPEN_Y[0], TRACK_Z[0] - 0.01, FRONT - 0.004, ALONGQ, skip="bdlr")
    slab(bm, uvl, x0, x0 + BAY, OPEN_Y[1], H - TOP_T, TRACK_Z[0] - 0.01, FRONT - 0.004, ALONGQ, skip="btlr")
    for k, x in enumerate((x0, x0 + BAY - DOOR_W)):
        slab(bm, uvl, x, x + DOOR_W, OPEN_Y[0], OPEN_Y[1], TRACK_Z[k], TRACK_Z[k] + DOOR_T, UPQ, DOORQ, k == 1, skip="bdt" + ("l" if k == 0 else "r"))
# the top: a paler board over it all, its front and its ends eased
t0, t1, e = H - TOP_T, H, 0.007
x0, x1, z0, z1 = -W / 2 - OVER, W / 2 + OVER, BACK, FRONT + OVER
ring = lambda y, i: [(x0 + i, y, z0), (x0 + i, y, z1 - i), (x1 - i, y, z1 - i), (x1 - i, y, z0)]  # noqa: E731
low, mid, top = ring(t0, 0), ring(t1 - e, 0), ring(t1, e)
u = lambda x: EDGE + (1 - 2 * EDGE) * (x - x0) / (x1 - x0)  # noqa: E731
v = lambda z: 0.75 + EDGE + (0.25 - 2 * EDGE) * (z - z0) / (z1 - z0)  # noqa: E731
quads = [(top[0], top[1], top[2], top[3])]
for a, b in ((0, 1), (1, 2), (2, 3)):
    quads += [(low[a], low[b], mid[b], mid[a]), (mid[a], mid[b], top[b], top[a])]
quads.append((low[1], low[0], low[3], low[2]))
for q in quads:
    f = bm.faces.new([bm.verts.new(P(*p)) for p in q])
    up_ = abs(f.verts[0].co.z - f.verts[2].co.z) > 0.02
    for lp, p in zip(f.loops, q):
        lp[uvl].uv = (u(p[0]) if not up_ or q[0][2] == q[1][2] else 0.02 + 0.2 * (p[2] - z0), v(p[2]) if not up_ else 0.78 + 0.05 * (p[1] - t0) / TOP_T)
me = bpy.data.meshes.new("SakeCabinet")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("SakeCabinetBody", me)
bpy.context.collection.objects.link(o)
me.materials.append(MAT)
parts.append(o)
root = bpy.data.objects.new("SakeCabinet", None)
bpy.context.collection.objects.link(root)
o.parent = root
print("CABINET_TRIS", sum(len(p.vertices) - 2 for p in me.polygons))
if PREVIEW:
    target = P(0, 0.2, 0)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(1.4, 1.5, 2.9)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.location = P(1, 3, 2)
    lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "sakeCabinet.glb"), os.path.join(PROJECT, "blender", "sakecabinet.blend"), PREVIEW)
print("CABINET_DONE")
