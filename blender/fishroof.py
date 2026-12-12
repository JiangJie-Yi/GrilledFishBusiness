"""The little roof each of the two side fish lanterns hangs under (item 1590, the owner's 「燈籠都拿掉，除了魚燈改放中間，然後另外把魚加到
門兩旁」 with a photograph of a shrine's two big lanterns, each under a small gabled roof of its own: the door's paper lanterns gone, its fish
lantern moved to the middle under the swept-up eave, and one more fish either side of the doorway, out past the eave's ends, each under one
of these). In the game's frame (GuestBar3D's `look-door`: x along the shop's front, y up, z out to the street), at the size it's drawn:
its origin is the top of the arm it stands on (the arm's the game's: a timber out of the head beam's end, the fish hung under it), right
over the fish.

- "FishRoofWood": the timber, stained dark as the front's rafters: a short post (束) standing on the arm, tenoned 4 mm into it; the ridge
  beam (棟木) along it, front to back, its top cut to the roof's pitch; and at each gable a bargeboard (破風板), a board down either slope
  from the apex, mitred there, standing 6 mm proud of the tiles and on 8 mm past the eaves.
- "FishRoofTiles": the roof, a gable (切妻) facing the street, 26 degrees, as small roofs over a gate or a wall are tiled: small tiles
  (豆瓦), five rolls (丸瓦) down each slope over their pans (平瓦) in two courses, each one's end at the eave a round end tile with its swirl,
  all in the front's smoked grey, the relief in the picture and its normal map, not in faces; the ridge capped (棟), rounded; the boards
  under it seen from below between the bargeboards.

Clean quads, few of them (about 120 triangles); every face apart from its neighbours' (the ridge beam's pitched top 1.5 mm into the boards
it carries, the post 4 mm into the arm and the beam, the bargeboards 2 mm over the boards' ends): nothing on the same plane as anything.

Run:
    blender -b --factory-startup --python blender/fishroof.py -- <project path> [preview.png]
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
seed(1590)
# (its own stream of numbers for what's drawn here (`from common import *` took common's before seed() made it anew: fbm's is that one))
RNG = np.random.default_rng(1590)


def P(x, y, z):
    """the game's frame (y up, z out to the street) into Blender's (z up)"""
    return Vector((x, -z, y))


# --- its measures (metres, the game's frame) ------------------------------------------------------------------------------------
W2 = 0.11                         # half its width, ridge to eave (along the front)
D2 = 0.17                         # half its depth, gable to gable (out to the street)
PITCH = math.radians(26)
TAN = math.tan(PITCH)
POST = 0.04                       # the post's height over the arm: the arm under the eave where it leaves the roof (the game's arms run
#                                   back to the head beam's ends, slantwise: under the back eave's corner, 3 cm clear of it)
BEAM_W, BEAM_H = 0.024, 0.022     # the ridge beam's width and its height at its sides
U0 = POST + BEAM_H                # the boards' underside at the ridge
T = 0.016 / math.cos(PITCH)       # the boards and tiles, how thick (upright)
BARGE_UP, BARGE_H, BARGE_T = 0.006, 0.03, 0.008


def under(x):
    """the boards' underside at x"""
    return U0 - abs(x) * TAN


def top(x):
    """the tiles' top at x"""
    return under(x) + T


# =====================================================================
# The pictures
# =====================================================================
TW, TH = 512, 256
# (the tiles' picture: v 0.25..1 the slope (u along the rolls' row, five rolls; v down it, its top the ridge, two courses), v 0.125..0.25
# the eave's edge (the round ends, five), v 0..0.125 the ridge's cap (u 0..0.5) and the boards' underside (u 0.5..1))
ROLLS, COURSES = 5, 2


def tiles_picture():
    u = (np.arange(TW) + 0.5) / TW
    v = (np.arange(TH) + 0.5) / TH
    U, V = np.meshgrid(u, v)
    h = np.zeros((TH, TW), np.float32)
    col = np.zeros((TH, TW, 3), np.float32)
    grey = np.array((0.36, 0.37, 0.40), np.float32)
    # (the slope: v 0.25 (the eave) .. 1 (the ridge))
    slope = V >= 0.25
    s = (V - 0.25) / 0.75                                   # 0 the eave, 1 the ridge
    cu = (U * ROLLS) % 1.0
    roll = np.clip(1 - ((cu - 0.5) / 0.2) ** 2, 0, 1)       # a roll down the middle of each, the pans either side
    pan = 0.25 * (1 - np.cos(cu * 2 * math.pi)) * 0.5 * (roll == 0)
    rv = (s * COURSES) % 1.0                                # down each course: 0 its lower edge, 1 its top
    lip = np.exp(-((rv - 0.04) / 0.03) ** 2) * 0.12
    tuck = smooth(0.0, 0.05, rv)
    hs = np.sqrt(roll) * 0.9 + (0.1 - pan) * (roll == 0) + lip
    hs = hs * (0.82 + 0.18 * tuck)
    h = np.where(slope, hs, h)
    # (lit from up the slope and the street's side, a silver sheen along the rolls' crests, each tile its own shade, a fired mottle)
    ri = np.floor(U * ROLLS).astype(int) % ROLLS
    ci = np.floor(s * COURSES).astype(int).clip(0, COURSES - 1)
    tone = (0.88 + 0.2 * RNG.random((COURSES, ROLLS)))[ci, ri]
    mott = 0.93 + 0.14 * fbm(TW, 24, 24, 3)[:TH]
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * TW / ROLLS * 0.05
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * TH / COURSES * 0.02
    n = np.stack([-gx, -gy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array([-0.4, 0.5, 0.77], np.float32)
    L /= np.linalg.norm(L)
    dif = np.clip((n * L).sum(-1), 0, 1)
    k = (0.5 + 0.7 * dif) * tone * mott
    ao = 1 - 0.35 * np.exp(-((cu - 0.29) / 0.05) ** 2) - 0.35 * np.exp(-((cu - 0.71) / 0.05) ** 2)
    k = k * ao * (1 - 0.3 * (1 - tuck))
    c_slope = grey[None, None, :] * k[..., None]
    c_slope = mix(c_slope, (0.72, 0.74, 0.78), np.clip(roll - 0.65, 0, 1) / 0.35 * 0.4 * (0.6 + 0.4 * dif))
    col = np.where(slope[..., None], c_slope, col)
    # (the eave's edge: v 0.125..0.25, the pans' ends a dark band, a round end over each roll with its swirl of three and its ring of beads)
    edge = (V >= 0.125) & (V < 0.25)
    ev = (V - 0.125) / 0.125
    c_edge = np.broadcast_to(grey * 0.62, (TH, TW, 3)).copy()
    he = np.zeros((TH, TW), np.float32)
    # (a round end's face is round on the edge: dx and dy in its radius, half the edge's height (T); a roll's width is 2 D2 / ROLLS)
    dx = (cu - 0.5) * (2 * D2 / ROLLS) / (T / 2)
    dy = (ev - 0.5) * 2
    r = np.hypot(dx, dy)
    a = np.arctan2(dy, dx)
    disc = r < 0.92
    sw = ((a + 3.0 * r) % (2 * math.pi / 3)) / (2 * math.pi / 3)
    tom = (sw < 0.45 - 0.35 * r) & (r < 0.55)
    beads = np.zeros_like(r, bool)
    for j in range(12):
        b = j * 2 * math.pi / 12
        beads |= np.hypot(dx - 0.72 * math.cos(b), dy - 0.72 * math.sin(b)) < 0.08
    k_e = np.where(disc, 0.95, 0.62)
    k_e = np.where(disc & (r > 0.82), 0.7, k_e)
    k_e = np.where(tom | beads, 1.3, k_e)
    he = np.where(disc, 0.6, 0.0) + np.where(tom | beads, 0.3, 0.0)
    c_edge = grey[None, None, :] * k_e[..., None] * (0.95 + 0.1 * mott[..., None])
    col = np.where(edge[..., None], c_edge, col)
    h = np.where(edge, he, h)
    # (the ridge's cap: the tiles' grey, a shade darker, a fine mottle; the boards under the roof: dark planks, their joints across them)
    cap = (V < 0.125) & (U < 0.5)
    col = np.where(cap[..., None], (grey * 0.82)[None, None, :] * mott[..., None], col)
    soffit = (V < 0.125) & (U >= 0.5)
    plank = ((U - 0.5) * 2 * 6) % 1.0
    k_s = 0.9 + 0.12 * fbm(TW, 40, 6, 3)[:TH] - 0.35 * (np.abs(plank - 0.5) > 0.46)
    col = np.where(soffit[..., None], np.array((0.26, 0.17, 0.10), np.float32)[None, None, :] * k_s[..., None], col)
    return np.clip(col, 0, 1).astype(np.float32), h.astype(np.float32)


def wood_picture(N=128):
    """the timber: stained dark as the front's rafters, the grain along u, a long streak or two"""
    u = (np.arange(N) + 0.5) / N
    U, V = np.meshgrid(u, u)
    g = np.zeros((N, N), np.float32)
    for _ in range(7):
        f = RNG.integers(5, 22)
        ph = RNG.random() * 6.28
        g += np.sin(V * f * 6.28 + np.sin(U * 6.28 * RNG.integers(1, 3) + ph) * 0.7 + ph) * RNG.random()
    g = (g - g.min()) / (g.max() - g.min())
    k = 0.84 + 0.3 * g
    base = np.array((0.30, 0.19, 0.11), np.float32)
    return np.clip(base[None, None, :] * k[..., None], 0, 1).astype(np.float32)


tiles_rgb, tiles_h = tiles_picture()
M = {
    "tiles": pbr("FishRoofTiles", (1, 1, 1), tex=image("fishrooftiles", tiles_rgb),
                 nrm=image("fishrooftilenormal", to_normal(tiles_h, 2.5), data=True), nrm_strength=1.0, rough=0.5),
    "wood": pbr("FishRoofWood", (1, 1, 1), tex=image("fishroofwood", wood_picture()), rough=0.75),
}


# =====================================================================
# The meshes
# =====================================================================
def mesh_obj(name, bm, mat):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for f in o.data.polygons:
        f.use_smooth = False
    o.data.materials.append(mat)
    return o


def quad(bm, uvl, pts, uvs):
    f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
    for lp, uv in zip(f.loops, uvs):
        lp[uvl].uv = uv
    return f


def prism(bm, uvl, ring, z0, z1, u_of, closed_ends=True):
    """a straight prism of the (x, y) `ring` (in order round it, outward), from z0 to z1: its sides, and its two ends closed as a ladder;
    `u_of(x, y, z)` the picture's (u, v) at a corner"""
    a = [bm.verts.new(P(x, y, z0)) for x, y in ring]
    b = [bm.verts.new(P(x, y, z1)) for x, y in ring]
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        f = bm.faces.new((a[i], a[j], b[j], b[i]))
        for lp, (x, y, z) in zip(f.loops, ((ring[i][0], ring[i][1], z0), (ring[j][0], ring[j][1], z0), (ring[j][0], ring[j][1], z1),
                                           (ring[i][0], ring[i][1], z1))):
            lp[uvl].uv = u_of(x, y, z)
    if closed_ends:
        for vs, z in ((a, z0), (b, z1)):
            for f in ladder_fill(bm, vs if z == z1 else vs[::-1]):
                for lp in f.loops:
                    co = lp.vert.co
                    lp[uvl].uv = u_of(co.x, co.z, -co.y)


# --- the wood: the post, the ridge beam, the two bargeboards ---
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
wuv = lambda x, y, z: (y / 0.12 + x * 3, z * 2 + x)                                     # (the post's grain up it)
pr = 0.012
prism(bm, uvl, [(-pr, -0.004), (pr, -0.004), (pr, POST + 0.004), (-pr, POST + 0.004)], -pr, pr, wuv)
# (the ridge beam: a pentagon, its top pitched as the roof is and 1.5 mm up into the boards it carries)
bw = BEAM_W / 2
apex = U0 + 0.0015
side_top = apex - bw * TAN
beam = [(-bw, POST), (bw, POST), (bw, side_top), (0.0, apex), (-bw, side_top)]
buv = lambda x, y, z: (z / 0.12, (x + y) * 4)                                            # (its grain along it)
prism(bm, uvl, beam, -(D2 - 0.016), D2 - 0.016, buv)
# (the bargeboards: at each gable, one board from eave to eave over the apex, mitred there; its top 6 mm over the tiles, on 8 mm past the
# eaves; 8 mm thick, standing 2 mm over the boards' ends)
for sz in (1, -1):
    z_in, z_out = sz * (D2 - 0.002), sz * (D2 + BARGE_T - 0.002)
    xs = [-(W2 + 0.008), 0.0, W2 + 0.008]
    tops = [top(x) + BARGE_UP for x in xs]
    tops[1] = top(0.0) + BARGE_UP
    hi = [(x, t) for x, t in zip(xs, tops)]
    lo = [(x, t - BARGE_H / math.cos(PITCH)) for x, t in hi]
    # (a strip: its upper edge and its lower one, each as a row of three, its faces wound outward)
    for (p0, p1), (q0, q1) in ((hi[0:2], lo[0:2]), (hi[1:3], lo[1:3])):
        for zz in (z_in, z_out):
            pts = [(p0[0], p0[1], zz), (p1[0], p1[1], zz), (q1[0], q1[1], zz), (q0[0], q0[1], zz)]
            quad(bm, uvl, pts, [(p0[0] * 6, 0.4), (p1[0] * 6, 0.4), (q1[0] * 6, 0.1), (q0[0] * 6, 0.1)])
        quad(bm, uvl, [(p0[0], p0[1], z_in), (p1[0], p1[1], z_in), (p1[0], p1[1], z_out), (p0[0], p0[1], z_out)],
             [(p0[0] * 6, 0.5), (p1[0] * 6, 0.5), (p1[0] * 6, 0.55), (p0[0] * 6, 0.55)])
        quad(bm, uvl, [(q0[0], q0[1], z_in), (q1[0], q1[1], z_in), (q1[0], q1[1], z_out), (q0[0], q0[1], z_out)],
             [(q0[0] * 6, 0.6), (q1[0] * 6, 0.6), (q1[0] * 6, 0.65), (q0[0] * 6, 0.65)])
    for (px, py), (qx, qy) in ((hi[0], lo[0]), (hi[2], lo[2])):
        quad(bm, uvl, [(px, py, z_in), (px, py, z_out), (qx, qy, z_out), (qx, qy, z_in)], [(0.7, 0.4), (0.75, 0.4), (0.75, 0.1), (0.7, 0.1)])
# (the strips' own corners stand apart: weld each board's row of corners where its two halves meet)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
wood = mesh_obj("FishRoofWood", bm, M["wood"])

# --- the tiles: the two slopes, each a slab from 6 mm past the ridge (under the cap, into the other's) to the eave; the ridge's cap ---
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
SLOPE_V = lambda x: 0.25 + 0.75 * (1 - abs(x) / W2)        # (the picture's v: the eave 0.25, the ridge 1)
for sx in (1, -1):
    xa, xb = -sx * 0.006, sx * W2
    ua, ub = under(xa) + 2 * 0.006 * TAN, under(xb)        # (past the ridge it rises on: its line, not the other side's)
    ta, tb = ua + T, ub + T
    z0, z1 = -D2, D2
    # (its eight corners, shared by its faces: a closed slab, its ridge end too (under the cap, in the other slope))
    c = {(e, k, z): bm.verts.new(P(xx, yy, z)) for e, (xx, ylo, yhi) in (("a", (xa, ua, ta)), ("b", (xb, ub, tb)))
         for k, yy in (("lo", ylo), ("hi", yhi)) for z in (z0, z1)}
    faces = [
        # (its top: u along the rows (z), v down from the ridge)
        ([("a", "hi", z0), ("b", "hi", z0), ("b", "hi", z1), ("a", "hi", z1)], [(0.0, 1.0), (0.0, 0.25), (1.0, 0.25), (1.0, 1.0)]),
        # (its underside: the boards)
        ([("a", "lo", z0), ("a", "lo", z1), ("b", "lo", z1), ("b", "lo", z0)], [(0.55, 0.02), (0.95, 0.02), (0.95, 0.1), (0.55, 0.1)]),
        # (its edge at the eave: the round ends)
        ([("b", "lo", z0), ("b", "lo", z1), ("b", "hi", z1), ("b", "hi", z0)], [(0.0, 0.125), (1.0, 0.125), (1.0, 0.25), (0.0, 0.25)]),
        # (its ridge end, hidden)
        ([("a", "lo", z0), ("a", "hi", z0), ("a", "hi", z1), ("a", "lo", z1)], [(0.6, 0.03), (0.6, 0.1), (0.9, 0.1), (0.9, 0.03)]),
    ] + [([("a", "lo", zz), ("b", "lo", zz), ("b", "hi", zz), ("a", "hi", zz)], [(0.6, 0.03), (0.9, 0.03), (0.9, 0.1), (0.6, 0.1)])
         for zz in (z0, z1)]  # (its two gable ends, behind the bargeboards)
    for keys, uvs in faces:
        f = bm.faces.new([c[k] for k in keys])
        for lp, uv in zip(f.loops, uvs):
            lp[uvl].uv = uv
# (the cap over the ridge: rounded on top, its foot 2 mm into the tiles either side, on 1.2 cm past the bargeboards' outer faces at each end)
cw = 0.016
c_foot = top(cw) - 0.002
c_top = top(0.0) + 0.02
cap = [(-cw, c_foot), (cw, c_foot), (cw, c_top - 0.012), (0.009, c_top - 0.003), (0.0, c_top), (-0.009, c_top - 0.003), (-cw, c_top - 0.012)]
cuv = lambda x, y, z: (0.05 + (z + D2) / (2 * D2) * 0.4, 0.02 + (y - c_foot) / (c_top - c_foot) * 0.09)
prism(bm, uvl, cap, -(D2 + BARGE_T + 0.004), D2 + BARGE_T + 0.004, cuv)
tiles = mesh_obj("FishRoofTiles", bm, M["tiles"])
# (the cap's rounded top shaded smooth, its sides and ends flat)
for p in tiles.data.polygons:
    nz = p.normal.z
    p.use_smooth = nz > 0.3 and abs(p.normal.y) < 0.5 and p.area < 0.004 and abs(p.center.x) < 0.02

parts = [tiles, wood]
root = bpy.data.objects.new("FishRoof", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
print("FishRoof", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}, "tris")

if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.35, 0.25, 0.6)
    cam.rotation_euler = (P(0, 0.04, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (0.7, 0.2, 0.5)
    world = bpy.data.worlds.new("W")
    world.color = (0.5, 0.5, 0.52)
    bpy.context.scene.world = world
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "fishRoof.glb"), os.path.join(PROJECT, "blender", "fishroof.blend"), PREVIEW)
