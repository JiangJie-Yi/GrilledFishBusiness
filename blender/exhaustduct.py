"""The exhaust duct over the hearth (排煙ダクト; exhaustDuct.glb): a yakiniku shop's hood and duct, down from the room's top to over the
coals, the hearth's warm lamp in the hood (the game's spot hangs in its bulb, as it did in the copper lamp's).

Item 1564 (the owner's, 2026-12-13: 「改成抽油煙管」, a red box round the copper lamp hung over the fire on a thin rod, item 1338's): a
copper hood and a straight telescoping duct of three sections. Item 1620 (the owner's, 2026-12-13: 「抽油煙管要銀色，稍微大一些、不規則。」, a
close shot of that copper duct, its three sections one straight run, each with a bead, the flared hood under it):
    silver: galvanized sheet steel (亜鉛メッキ鋼板, 鍍鋅鐵皮), the matte silver a shop's ducts are put up in, its spangle faint in it (the
        zinc's crystals, each a hair brighter or darker and tilted its own way), soot round the hood's mouth and grease run down from a few
        of the joints painted into its colour
    bigger: the hood and the duct K (1.18) times item 1564's: the hood 48.7 cm across its mouth (41.3 it was), the duct 17.1 to 19.5 cm across
        (14.4 to 16.8); the mouth where it was (the lamp's bulb in it where it was, 1.56 over the kitchen's floor)
    put up by hand, as a real one is, a piece at a time: five pieces of different lengths, each a little wider than the one it's slid over
        (3.5, 2, 4 and 2.5 mm), two gored elbows (two mitres of 16 degrees each) leaning it 32 degrees and back to jog it 17 cm aside on its
        way up, the beads of its joints at uneven heights, two or three sheet-metal screws at each, unevenly round it, each straight piece's
        lock seam somewhere else round it, a knock or two in it; the hood beaten out by hand: a little out of round, its rolled rim rising and
        falling a few millimetres round it, its faces faintly uneven from the mallet, a few dents, a riveted lap seam up its side, its
        collar's rivets uneven
Item 1643 (the owner's, 2026-12-13: 「你還是改直的好了，要銀色」「量的」(亮的), a shot of item 1620's: a dark grey duct jogging up in an S):
    straight: the duct straight up from the hood's collar to its plate, no jog (BEND 0): its five pieces all straight, no elbows (no gored
        seams), a lock seam up each, the plate right over the hood; the joints' beads still at uneven heights, the pieces' widths uneven
    bright silver: stainless steel (不鏽鋼), polished, as a yakiniku shop's hood is: a bright cool steel in its colour, no zinc spangle, a faint
        hairline grain (along each of the duct's pieces, round the hood as it was spun), only a thin ring of soot under the hood's rolled
        rim, a faint film of smoke low on it, no grease run down it; no knocks and no mallet's marks (a spun hood is smooth: they'd break up
        what it reflects); the game's material shinier (hearthLamp's STEEL), its shut-in shade lighter in its colour
Item 1655 (the owner's, 2026-12-13: 「都稍微放大些，抽油煙管放大1.15倍」, a shot of the whole shop from over it, the duct ringed): the whole of
    it GROW (1.15) times as big, made at item 1643's size and grown about its mouth before it's written (its pictures, baked at that size,
    as they were: a uniform growth keeps the relief's tangent normals and the shut-in shade true); the hood 56.0 cm across its rolled
    mouth (48.7 it was), the duct 19.7 to 22.4 cm across (17.1 to 19.5), the plate's top 1.129 m over the mouth (0.982): the game
    hangs it from the same place under the room's top, its mouth 14.7 cm lower, still 22 cm over the tallest cook's head (hearthLamp's
    MOUTH_AT)

Made as the shop's turned things are (docs/MODELING.md): quads, no fan of faces into a point (the ceiling plate's top and the grease filter
laddered), each piece's faces round its own axis 24 (the hood), 16 (the duct) or 20 (the plate) round; the detail baked into a normal map
and the shut-in shade (ambient occlusion) into the colour (docs/BAKING.md stage A: a smooth copy of each piece, its beads, mitres and rolled
rim true curves, with its seams, screws, rivets, dents and the mallet's marks, baked onto the low one by Cycles, the copy then let go).

The pieces (z up here, the game's y; the hood's mouth, its rolled rim's foot, at the origin; this model's -y toward the grill view's camera
once the game's turned it, hearthLamp's TURN):
    the hood (集煙フード): a wide shallow funnel, its edge rolled over a wire into a bead, a short upright skirt, a rounded shoulder, a cone up
        to a collar that holds the duct, a clamp band round that
    the duct: a, the lowest, straight up out of the hood's collar; e1, an elbow of two mitres leaning it toward J; b, straight, leaning 32
        degrees; e2, an elbow of two mitres standing it up again; c, straight up into the ceiling plate. Each slid over the one under it,
        its foot rolled into a bead (its joint, the rings the eye counts it by), the one under it on up inside it out of sight
    the ceiling plate: a round flange where the duct goes into the room's top, its top 2 mm under it (the room's open over: seen from the
        overview, a closed disc), over the top of the jog; four screws under it
    the inside (drawn by the game with the lamp's lit inside: one picture-less colour, lit by the bulb or the room's unlit grey): the
        hood's inner face, the grease filter across its throat, the bulb's stem down from it and the opal bulb, its middle 3.4 cm up in the
        mouth (the spot's place); its faces turned so the game draws them from behind (the lamp's inside's program)

Nodes: ExhaustDuct (the root, at the mouth), DuctBody (stainless since item 1643, its pictures), DuctInside.

Run:
    blender -b --factory-startup --python blender/exhaustduct.py -- <project path> [preview.png]
Writes public/models/exhaustDuct.glb and blender/exhaustduct.blend. DUCT_TOP (env, metres over the mouth, before it's grown GROW times)
sets the plate's top: item 1643's, the room's top (2.51 in the kitchen's frame) less the mouth's height (1.526 then) less 2 mm; grown, it's
1.129 over the mouth, the game's mouth 1.379 (hearthLamp's MOUTH_AT: the room's top less 2 mm less that).
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, ladder_fill, smooth  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 and argv[1] else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rng = np.random.default_rng(1620)

TOP = float(os.environ.get("DUCT_TOP", "0.982"))
K = 1.18                    # (item 1620) the hood and the duct this much bigger than item 1564's
GROW = 1.15                 # (item 1655) and the whole of it this much bigger again, grown about its mouth as it's written
N_HOOD, N_DUCT, N_PLATE, N_BULB, N_STEM = 24, 16, 20, 10, 8
HI_HOOD, HI = 512, 128      # the smooth copies, round (the hood's finer: its mallet marks)
SIZE = 1024                 # the pictures, square
PAD = 8                     # texels between places in them

# ---- which way the duct jogs on its way up: 25 degrees back off +x (the game's grill view sees this model from -y, the overview from
# (0.77, -0.63): the jog across both, to the right in both, a little away from the grill view's camera, a little toward the overview's)
JOG = math.radians(25)
J = Vector((math.cos(JOG), math.sin(JOG), 0.0))
UP = Vector((0.0, 0.0, 1.0))
KV = UP.cross(J)            # across the bends' plane: every ring's first axis (round each piece from it: its picture's seam, back and left)
SEAM = math.atan2(KV.y, KV.x)

# ---- the hood's profile (radius, height), from the rolled rim's inside foot up (item 1564's, K times)
HOOD = [(r * K, z * K) for r, z in (
    (0.1940, 0.0040),   # the rolled rim's inside foot (the inside's face goes up from here)
    (0.1997, 0.0004),   # its foot: the mouth
    (0.2065, 0.0072),   # its outside
    (0.1975, 0.0145),   # its top, into the skirt
    (0.1965, 0.0450),   # the skirt, near upright
    (0.1730, 0.0690),   # the shoulder
    (0.0920, 0.1310),   # the cone, up to the neck
    (0.0835, 0.1470),   # into the collar
    (0.0835, 0.1760),   # the collar
    (0.0880, 0.1815),   # its clamp band
    (0.0695, 0.1880),   # folded in over the duct (its edge inside the duct's faces: no crack to see through)
)]
INNER = [(r * K, z * K) for r, z in ((0.1940, 0.0040), (0.1925, 0.0440), (0.1705, 0.0660), (0.0905, 0.1280), (0.0815, 0.1420))]
FILTER_Z = INNER[-1][1]
SKIRT_TOP, SHOULDER, COLLAR = HOOD[3][1], HOOD[5][1], HOOD[7][1]
# (the bulb as the lamp's was: the spot's place, BULB_AT in the game)
BULB_MID = 0.034
BULB = [(0.0100, 0.0730), (0.0100, 0.0620), (0.0240, 0.0560), (0.0300, 0.0360), (0.0230, 0.0140), (0.0080, 0.0050)]
STEM = [(0.0090, FILTER_Z + 0.002), (0.0090, 0.0650)]


def hood_wob(th):
    """the hood out of round, beaten out by hand: its radius's share more or less by the angle round it (no turn of the whole: 2, 3, 5 round)"""
    return 0.011 * np.sin(2 * th + 0.7) + 0.006 * np.sin(3 * th + 2.1) + 0.003 * np.sin(5 * th + 0.4)


def hood_wave(th):
    """its rolled rim's rise and fall (m) round it"""
    return 0.0026 * np.sin(2 * th + 1.3) + 0.0014 * np.sin(3 * th + 4.0) + 0.0007 * np.sin(7 * th + 2.2)


def hood_xyz(r, z, th):
    """(x, y, z) of the hood's profile point (r, z) at the angle th, as beaten: out of round up to its shoulder, less up its cone, round at
    its collar (clamped on the duct); its rim's wave down its skirt, none by its shoulder (numpy or plain numbers)"""
    w = 1 - smooth(SHOULDER, COLLAR, z)
    wz = 1 - smooth(0.0, SHOULDER, z)
    rr = r * (1 + hood_wob(th) * w)
    return rr * np.cos(th), rr * np.sin(th), z + hood_wave(th) * wz


def hood_at(r, z, th):
    return Vector([float(c) for c in hood_xyz(r, z, th)])


def plain_at(r, z, th, at=(0.0, 0.0)):
    return Vector((at[0] + r * math.cos(th), at[1] + r * math.sin(th), z))


# ---- the duct's centre line: its runs' leans from the upright toward J, corners at the elbows' mitres (s: metres up the line from its foot,
# inside the hood's collar)
BEND = 0.0      # (item 1643, the owner's 「你還是改直的好了」: straight up; item 1620's elbows leant it 16 degrees a mitre)
ANG = [0.0, BEND, 2 * BEND, BEND, 0.0]
FOOT_Z = 0.200
S_J = [0.130, 0.285, 0.460, 0.617]      # the joints: each the bead of the piece slid over the one under it (uneven: 13, 15.5, 17.5, 15.7 cm)
S_M = [0.170, 0.250, 0.492, 0.572]      # the elbows' mitres (each elbow's gore 8 cm up its middle)
LIP, BEAD, BODY = 0.003, 0.0047, 0.011  # a joint: the bead's lip tucked in under it, how proud it is, its wall's start over it


def dir_of(a):
    return UP * math.cos(a) + J * math.sin(a)


corners = [Vector((0.0, 0.0, FOOT_Z))]
for k, sm in enumerate(S_M):
    corners.append(corners[-1] + dir_of(ANG[k]) * (sm - ([0.0] + S_M)[k]))
S_TOP = S_M[-1] + (TOP - 0.022 - corners[-1].z)
corners.append(corners[-1] + UP * (S_TOP - S_M[-1]))
CS = [0.0] + S_M + [S_TOP]
PLATE_AT = (corners[-1].x, corners[-1].y)
R = {"a": 0.0855, "e1": 0.0890, "b": 0.0910, "e2": 0.0950, "c": 0.0975}
KEYS = ["a", "e1", "b", "e2", "c"]
# (a piece: from its lip (the lowest from the hood's collar) to its top inside the one over it (the highest inside the plate), its mitres)
SPAN = {"a": (0.0, S_J[0] + 0.02), "e1": (S_J[0] - LIP, S_J[1] + 0.02), "b": (S_J[1] - LIP, S_J[2] + 0.015),
        "e2": (S_J[2] - LIP, S_J[3] + 0.02), "c": (S_J[3] - LIP, S_TOP)}
MITRES = {"a": [], "e1": [], "b": [], "e2": [], "c": []}     # (item 1643: no elbows, e1 and e2 straight pieces too; item 1620's [0, 1], [2, 3])
PLATE = [(R["c"] - 0.0035, TOP - 0.032), (0.138, TOP - 0.030), (0.1457, TOP - 0.023), (0.1457, TOP - 0.010), (0.1392, TOP)]


def run_of(s):
    for k in range(len(CS) - 1):
        if s <= CS[k + 1] or k == len(CS) - 2:
            return k
    return len(CS) - 2


def centre(s, k=None):
    """the centre line's point at s (on run k, past its ends if asked), and that run's direction"""
    k = run_of(s) if k is None else k
    t = dir_of(ANG[k])
    return corners[k] + t * (s - CS[k]), t


def stations(key):
    """a piece's rings: (s, radius, mitre or None, sharp): its lip, bead and wall's start over the joint under it (the lowest piece: none, its
    foot in the hood's collar), a ring at each of its mitres, its top"""
    s0, s1 = SPAN[key]
    r = R[key]
    i = KEYS.index(key)
    out = [(s0, r, None, False)] if i == 0 else [(s0, R[KEYS[i - 1]] - 0.001, None, False), (S_J[i - 1], r + BEAD, None, False),
                                                 (S_J[i - 1] + BODY, r, None, True)]
    out += [(S_M[m], r, m, True) for m in MITRES[key]]
    out.append((s1, r, None, False))
    return out


def ring_axes(s, mitre=None):
    """a ring's middle and its two axes: KV and the other (its run's t x KV; in a mitre's plane, stretched to the ellipse the two runs meet in)"""
    if mitre is None:
        c, t = centre(s)
        return c, KV, t.cross(KV)
    t_in, t_out = dir_of(ANG[mitre]), dir_of(ANG[mitre + 1])
    n = (t_in + t_out).normalized()
    e2 = t_in.cross(KV)
    return corners[mitre + 1], KV, e2 - t_in * (e2.dot(n) / t_in.dot(n))


def length(prof):
    return sum(math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]) for i in range(len(prof) - 1))


def acc_of(prof):
    acc = [0.0]
    for i in range(len(prof) - 1):
        acc.append(acc[-1] + math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]))
    return acc


# ---- where each piece's picture goes (u0, v0, u1, v1 of the square): the hood the whole width, its profile up it; the duct's pieces round
# them across, up their centre line up; the plate's band and its top. All at D texels a metre (the hood's up its profile; round it, its mouth
# 1.53 m in the width)
D = 830
px = lambda t: t / SIZE  # noqa: E731
ISL = {}
y = PAD
hood_h = length(HOOD) * D
ISL["hood"] = (px(PAD), px(y), px(SIZE - PAD), px(y + hood_h)); y += hood_h + 2 * PAD
w = {k: 2 * math.pi * R[k] * D for k in KEYS}
h = {k: (SPAN[k][1] - SPAN[k][0]) * D for k in KEYS}
plate_w, plate_h, cap_w = 2 * math.pi * PLATE[2][0] * D, length(PLATE) * D, 2 * PLATE[-1][0] * D
x = PAD
for row in (("a", "e1"), ("b", "e2")):
    x = PAD
    for k in row:
        ISL[k] = (px(x), px(y), px(x + w[k]), px(y + h[k])); x += w[k] + 2 * PAD
    assert x - PAD <= SIZE, "a row of the pictures' places doesn't fit"
    y += max(h[k] for k in row) + 2 * PAD
ISL["c"] = (px(PAD), px(y), px(PAD + w["c"]), px(y + h["c"]))
ISL["cap"] = (px(PAD + w["c"] + 2 * PAD), px(y), px(PAD + w["c"] + 2 * PAD + cap_w), px(y + cap_w))
assert PAD + w["c"] + 4 * PAD + cap_w <= SIZE
y += max(h["c"], cap_w) + 2 * PAD
ISL["plate"] = (px(PAD), px(y), px(PAD + plate_w), px(y + plate_h)); y += plate_h + PAD
print("EXHAUST_UV_ROWS_USED", round(y), "of", SIZE)
assert y <= SIZE, "the pictures' places don't fit"


def mesh_obj(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def lathe(bm, uvl, prof, n, at, island=None, seam=SEAM):
    """the profile turned n round (each point placed by `at(r, z, angle)`) into `bm`: rings of quads (their faces out as the profile runs up,
    in as it runs down), each corner's place in the picture `island` (round it along u from `seam`, up its profile along v by length)"""
    rings = [[bm.verts.new(at(r, z, seam + 2 * math.pi * j / n)) for j in range(n)] for (r, z) in prof]
    acc = acc_of(prof)
    for i in range(len(prof) - 1):
        for j in range(n):
            j2 = (j + 1) % n
            f = bm.faces.new((rings[i][j], rings[i][j2], rings[i + 1][j2], rings[i + 1][j]))
            f.smooth = True
            if island and uvl is not None:
                u0, v0, u1, v1 = island
                for lp, (u, v) in zip(f.loops, ((j / n, acc[i]), ((j + 1) / n, acc[i]), ((j + 1) / n, acc[i + 1]), (j / n, acc[i + 1]))):
                    lp[uvl].uv = (u0 + (u1 - u0) * u, v0 + (v1 - v0) * v / acc[-1])
    return rings


def tube(bm, uvl, sts, n, island=None):
    """a piece of the duct: a ring at each of its stations (s, radius, mitre), quads between, each corner's place in its picture (round it
    from KV along u, up the centre line along v)"""
    rings = []
    for (s, r, mitre, _) in sts:
        c, e1, e2 = ring_axes(s, mitre)
        rings.append([bm.verts.new(c + (e1 * math.cos(2 * math.pi * j / n) + e2 * math.sin(2 * math.pi * j / n)) * r) for j in range(n)])
    s0, s1 = sts[0][0], sts[-1][0]
    for i in range(len(rings) - 1):
        for j in range(n):
            j2 = (j + 1) % n
            f = bm.faces.new((rings[i][j], rings[i][j2], rings[i + 1][j2], rings[i + 1][j]))
            f.smooth = True
            if island and uvl is not None:
                u0, v0, u1, v1 = island
                corners_uv = ((j / n, sts[i][0]), ((j + 1) / n, sts[i][0]), ((j + 1) / n, sts[i + 1][0]), (j / n, sts[i + 1][0]))
                for lp, (u, s) in zip(f.loops, corners_uv):
                    lp[uvl].uv = (u0 + (u1 - u0) * u, v0 + (v1 - v0) * (s - s0) / (s1 - s0))
    return rings


def cap(bm, uvl, ring, island=None, at=(0.0, 0.0)):
    """a ring closed flat by a ladder of quads straight across it (ladder_fill: no fan), facing up; its picture laid flat"""
    faces = ladder_fill(bm, ring)
    R_ = max(math.hypot(v.co.x - at[0], v.co.y - at[1]) for v in ring)
    for f in faces:
        f.smooth = False
        if island and uvl is not None:
            u0, v0, u1, v1 = island
            for lp in f.loops:
                xx, yy = lp.vert.co.x - at[0], lp.vert.co.y - at[1]
                lp[uvl].uv = (u0 + (u1 - u0) * (xx / R_ * 0.5 + 0.5), v0 + (v1 - v0) * (yy / R_ * 0.5 + 0.5))
    return faces


def sharpen(bm, ring):
    n = len(ring)
    for j in range(n):
        e = bm.edges.get((ring[j], ring[(j + 1) % n]))
        if e:
            e.smooth = False


# ---- the low one: the body (galvanized), a piece at a time (each baked from its own smooth copy alone: baked together, the rays off a
# piece's lip, tucked in against the one it's over, found that one's wall), and the inside
low = {}
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
rings = lathe(bm, uvl, HOOD, N_HOOD, hood_at, ISL["hood"])
sharpen(bm, rings[7])
low["hood"] = mesh_obj("LowHood", bm)
for key in KEYS:
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    sts = stations(key)
    rings = tube(bm, uvl, sts, N_DUCT, ISL[key])
    for ring, st in zip(rings, sts):
        if st[3]:
            sharpen(bm, ring)
    low[key] = mesh_obj("Low" + key.title(), bm)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
rings = lathe(bm, uvl, PLATE, N_PLATE, lambda r, z, th: plain_at(r, z, th, PLATE_AT), ISL["plate"])
sharpen(bm, rings[1])
cap(bm, uvl, rings[-1], ISL["cap"], PLATE_AT)
low["plate"] = mesh_obj("LowPlate", bm)

bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
inner = lathe(bm, uvl, INNER, N_HOOD, hood_at)
# (the grease filter across the throat: faced up, so drawn from behind it's seen from under the hood)
cap(bm, uvl, inner[-1])
bulb = lathe(bm, uvl, BULB, N_BULB, plain_at)
cap(bm, uvl, bulb[-1])
lathe(bm, uvl, STEM, N_STEM, plain_at)
inside = mesh_obj("DuctInside", bm)
for p in inside.data.polygons:
    p.use_smooth = True

tris = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)  # noqa: E731
print("EXHAUST_TRIS", {k: tris(o) for k, o in low.items()}, "body", sum(tris(o) for o in low.values()), "inside", tris(inside))
print("EXHAUST_PLATE_AT", [round(v, 4) for v in PLATE_AT], "jog", round(math.hypot(*PLATE_AT), 4), "S_TOP", round(S_TOP, 4))


# ---- the smooth copies, for the bake only
def catmull(prof, step=0.002):
    P = [np.array(p, float) for p in prof]
    out = []
    for i in range(len(P) - 1):
        p0 = P[i - 1] if i > 0 else P[i]
        p1, p2 = P[i], P[i + 1]
        p3 = P[i + 2] if i + 2 < len(P) else P[i + 1]
        n = max(2, int(math.ceil(np.linalg.norm(p2 - p1) / step)))
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1])
    return [tuple(p) for p in out]


def dome(name, at, r, normal, squash=0.55):
    """a rivet's or a screw's head: half a ball, its flat against the surface"""
    bmd = bmesh.new()
    bmesh.ops.create_uvsphere(bmd, u_segments=12, v_segments=8, radius=r)
    o = mesh_obj(name, bmd)
    o.location = at
    o.rotation_euler = Vector(normal).to_track_quat("Z", "Y").to_euler()
    o.scale = (1, 1, squash)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def strap(name, pts):
    """a strip lying on a surface (a lock seam's fold, the hood's lap): pts, up it, each (middle, across it, out of the surface, half width,
    how proud); its cross-section a low trapezoid, its edges a hair under the surface"""
    bms = bmesh.new()
    rows = []
    for (c, a, o, hw, t) in pts:
        rows.append([bms.verts.new(c + a * (-hw) + o * (-0.0004)), bms.verts.new(c + a * (-hw * 0.7) + o * t),
                     bms.verts.new(c + a * (hw * 0.7) + o * t), bms.verts.new(c + a * hw + o * (-0.0004))])
    for i in range(len(rows) - 1):
        for j in range(3):
            f = bms.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]))
            f.smooth = True
    return mesh_obj(name, bms)


def seam_ridge(name, mitre, r, rho=0.0016, n=HI, m=8):
    """the crimped seam a gored elbow's two pieces are locked by, round the ellipse its two runs meet in: a little tube half sunk in it"""
    c, e1, e2 = ring_axes(0.0, mitre)
    t_in, t_out = dir_of(ANG[mitre]), dir_of(ANG[mitre + 1])
    nm = (t_in + t_out).normalized()
    bmr = bmesh.new()
    rings_ = []
    for j in range(n):
        ph = 2 * math.pi * j / n
        p = c + (e1 * math.cos(ph) + e2 * math.sin(ph)) * r
        out = (e1 * math.cos(ph) + t_in.cross(KV) * math.sin(ph) + e1 * math.cos(ph) + t_out.cross(KV) * math.sin(ph)).normalized()
        rings_.append([bmr.verts.new(p + (out * math.cos(2 * math.pi * i / m) + nm * math.sin(2 * math.pi * i / m)) * rho) for i in range(m)])
    for j in range(n):
        for i in range(m):
            f = bmr.faces.new((rings_[j][i], rings_[j][(i + 1) % m], rings_[(j + 1) % n][(i + 1) % m], rings_[(j + 1) % n][i]))
            f.smooth = True
    # (its faces out: the bake reads the smooth copy's normals)
    bmesh.ops.recalc_face_normals(bmr, faces=bmr.faces[:])
    return mesh_obj(name, bmr)


def surface_point(key, s, ph):
    """a point on a piece's face (s up its centre line, ph round it from KV) and the face's outward direction there"""
    c, t = centre(s)
    out = KV * math.cos(ph) + t.cross(KV) * math.sin(ph)
    return c + out * R[key], out, t


def dents_at(co, dents):
    """how far in (m) the dents push a point: each a soft hollow (its middle the deepest, nothing at its edge)"""
    d = 0.0
    for (c, rad, depth) in dents:
        q = (co - c).length / rad
        if q < 1:
            d += depth * (1 - q * q) ** 2
    return d


# (the knocks it's had: in the hood (degrees round it, how high, how wide, how deep), and in the duct (piece, s, degrees round from KV, ...))
# (item 1643: none, polished steel: a dent breaks up what it reflects; item 1620's five in the hood, three in the duct)
HOOD_DENTS = []
DUCT_DENTS = []
SKIRT_Z = [HOOD[i][1] for i in range(3, 8)]
SKIRT_R = [HOOD[i][0] for i in range(3, 8)]


def hood_r_at(z):
    return float(np.interp(z, SKIRT_Z, SKIRT_R))


hood_dents = []
for (deg, z, rad, depth) in HOOD_DENTS:
    hood_dents.append((hood_at(hood_r_at(z), z, math.radians(deg)), rad, depth))
duct_dents = {k: [] for k in KEYS}
for (key, s, deg, rad, depth) in DUCT_DENTS:
    duct_dents[key].append((surface_point(key, s, math.radians(deg))[0], rad, depth))

hi = {}
# (the hood: its profile through the low one's points, 1.2 mm a step, HI_HOOD round, beaten as the low one is (hood_at), then its faces
# pushed in and out along their normals: the mallet's dishes (a cell of a scatter of points about 1.6 cm apart, a quarter of a millimetre
# deep at its middle, some deeper than others, the cells' edges the ridges between), a few long shallow waves, the dents)
bmh = bmesh.new()
lathe(bmh, None, catmull(HOOD, 0.0012), HI_HOOD, hood_at)
bmh.normal_update()
marks = []
acc = acc_of(HOOD)
s_lo, s_hi = float(np.interp(SKIRT_TOP + 0.005, [p[1] for p in HOOD[3:8]], acc[3:8])), acc[7]
s = s_lo
while s < s_hi:
    r_ = float(np.interp(s, acc, [p[0] for p in HOOD]))
    z_ = float(np.interp(s, acc, [p[1] for p in HOOD]))
    n_round = max(6, round(2 * math.pi * r_ / 0.016))
    for j in range(n_round):
        th = 2 * math.pi * (j + rng.uniform(-0.45, 0.45)) / n_round
        marks.append(hood_at(r_, z_ + rng.uniform(-0.006, 0.006), th))
    s += 0.016 * rng.uniform(0.8, 1.2)
kd = KDTree(len(marks))
for i, p in enumerate(marks):
    kd.insert(p, i)
kd.balance()
DEEP = rng.uniform(0.45, 1.25, len(marks))
WAVES = [(Vector(rng.normal(size=3)).normalized() * (2 * math.pi / rng.uniform(0.06, 0.12)), rng.uniform(0, 6.3)) for _ in range(5)]
MALLET, WAVY = 0.0, 0.3     # (item 1643: spun steel, no mallet's marks; its long waves a third as deep, what it reflects a little alive)
for v in bmh.verts:
    z = v.co.z
    beat = smooth(SKIRT_TOP, SKIRT_TOP + 0.012, z) * (1 - smooth(COLLAR - 0.012, COLLAR, z))
    d = 0.0
    if beat > 0:
        _, i_, dist = kd.find(v.co)
        d -= MALLET * 0.00024 * DEEP[i_] * (1 - min(1.0, (dist / 0.0105) ** 2)) * beat
        d += sum(0.00016 * WAVY * math.sin(kv.dot(v.co) + ph) for kv, ph in WAVES) * beat
    d -= dents_at(v.co, hood_dents)
    v.co += v.normal * d
hi["hood"] = [mesh_obj("HiHood", bmh)]
# (its lap seam: the sheet's end lapped over its start, up its side from the skirt to the collar, four rivets in it, unevenly)
LAP_TH = math.radians(-128)
line = [(hood_at(r_, z_, LAP_TH), hood_at(r_, z_, LAP_TH + 0.002)) for (r_, z_) in catmull(HOOD[3:8], 0.003)]
lap = []
for q, (p, p2) in enumerate(line):
    a = (p2 - p).normalized()
    up_it = (line[min(q + 1, len(line) - 1)][0] - line[max(q - 1, 0)][0]).normalized()
    lap.append((p + a * 0.006, a, a.cross(up_it).normalized(), 0.0062, 0.0006))
hi["hood"].append(strap("HiLap", lap))
for k, z_ in enumerate((0.034, 0.071, 0.104, 0.148)):
    r_ = hood_r_at(z_)
    p = hood_at(r_, z_, LAP_TH + 0.006 / r_)
    hi["hood"].append(dome(f"HiLapRivet{k}", p + Vector((math.cos(LAP_TH), math.sin(LAP_TH), 0)) * 0.0006, 0.0030,
                           (math.cos(LAP_TH), math.sin(LAP_TH), 0.25)))
# (the collar's rivets, five, unevenly round it)
for k, a in enumerate((0.35, 1.55, 2.5, 3.95, 5.2)):
    th = SEAM + a
    hi["hood"].append(dome(f"HiRivet{k}", Vector((HOOD[7][0] * math.cos(th), HOOD[7][0] * math.sin(th), 0.1615 * K)), 0.0036,
                           (math.cos(th), math.sin(th), 0)))


def hi_run(name, key, k, s_a, s_b, rfun, cut_lo=None, cut_hi=None, n=HI, step=0.0015):
    """one straight run (k) of a piece's smooth copy: rings round its axis from s_a to s_b, its radius rfun(s); cut at a mitre's plane at
    either end (the mitre's index), the part past it let go; its dents pressed in"""
    t = dir_of(ANG[k])
    e2 = t.cross(KV)
    m = max(2, int(math.ceil((s_b - s_a) / step)))
    bmr = bmesh.new()
    rings_ = []
    for i in range(m + 1):
        s_ = s_a + (s_b - s_a) * i / m
        c = corners[k] + t * (s_ - CS[k])
        r_ = rfun(s_)
        rings_.append([bmr.verts.new(c + (KV * math.cos(2 * math.pi * j / n) + e2 * math.sin(2 * math.pi * j / n)) * r_) for j in range(n)])
    for i in range(m):
        for j in range(n):
            f = bmr.faces.new((rings_[i][j], rings_[i][(j + 1) % n], rings_[i + 1][(j + 1) % n], rings_[i + 1][j]))
            f.smooth = True
    for mi, keep_below in ((cut_hi, True), (cut_lo, False)):
        if mi is None:
            continue
        nm = (dir_of(ANG[mi]) + dir_of(ANG[mi + 1])).normalized()
        bmesh.ops.bisect_plane(bmr, geom=bmr.verts[:] + bmr.edges[:] + bmr.faces[:], dist=1e-7, plane_co=corners[mi + 1], plane_no=nm,
                               clear_outer=keep_below, clear_inner=not keep_below)
    bmr.normal_update()
    if duct_dents[key]:
        for v in bmr.verts:
            v.co -= v.normal * dents_at(v.co, duct_dents[key])
    return mesh_obj(name, bmr)


# (each piece: its runs between its mitres, its foot's bead (the lip, bead and wall through Catmull-Rom), the ridges of its mitres' seams)
for key in KEYS:
    sts = stations(key)
    foot = [(st[0], st[1]) for st in sts if st[2] is None and st[0] <= SPAN[key][0] + LIP + BODY + 1e-6]
    # (the foot's radius by s: the bead's curve through its three rings, then the wall's)
    if len(foot) > 1:
        cur = catmull([(r_, s_) for s_, r_ in foot], 0.0006)
        fs, fr = [p[1] for p in cur], [p[0] for p in cur]
    else:
        fs, fr = [SPAN[key][0]], [R[key]]

    def rfun(s_, fs=fs, fr=fr, r=R[key]):
        return float(np.interp(s_, fs, fr)) if s_ <= fs[-1] else r

    cuts = MITRES[key]
    bounds = [SPAN[key][0]] + [S_M[m] for m in cuts] + [SPAN[key][1]]
    hi[key] = []
    for i in range(len(bounds) - 1):
        lo_m = cuts[i - 1] if i > 0 else None
        hi_m = cuts[i] if i < len(cuts) else None
        over = R[key] * math.tan(BEND / 2) + 0.006
        s_a = bounds[i] - (over if lo_m is not None else 0.0)
        s_b = bounds[i + 1] + (over if hi_m is not None else 0.0)
        k = run_of(bounds[i] + 1e-4)
        hi[key].append(hi_run(f"Hi{key.title()}{i}", key, k, s_a, s_b, rfun, lo_m, hi_m))
    for m in cuts:
        hi[key].append(seam_ridge(f"HiSeam{key.title()}{m}", m, R[key]))
# (each straight piece's lock seam, a fold 8 mm wide, 1.3 proud, up it somewhere else round it (from KV, degrees); none in the elbows)
LOCK = {"a": 62, "e1": 171, "b": 128, "e2": 304, "c": 236}    # (item 1643: the elbows straight pieces, so theirs too)
for key, deg in LOCK.items():
    i = KEYS.index(key)
    s_a = (S_J[i - 1] + BODY + 0.004) if i else 0.0218 + 0.004
    s_b = (S_J[i] - LIP - 0.004) if i < len(S_J) else S_TOP - 0.012
    pts = []
    for q in range(25):
        s_ = s_a + (s_b - s_a) * q / 24
        p, out, t = surface_point(key, s_, math.radians(deg))
        across = t.cross(out).normalized()
        pts.append((p, across, out, 0.0040, 0.0013))
    hi[key].append(strap(f"HiLock{key.title()}", pts))
# (the sheet-metal screws at each joint, on the piece over it a little over its bead: two or three, unevenly round it (degrees from KV))
SCREWS = {"e1": [118, 205, 312], "b": [40, 171], "e2": [96, 188, 262], "c": [14, 140, 221]}
for key, degs in SCREWS.items():
    i = KEYS.index(key)
    for q, deg in enumerate(degs):
        p, out, t = surface_point(key, S_J[i - 1] + BODY + 0.008 + 0.004 * ((q * 7) % 3 - 1), math.radians(deg))
        hi[key].append(dome(f"HiScrew{key.title()}{q}", p, 0.0042, out, 0.5))

# (the ceiling plate: its turned face, its top flat, four screws under it unevenly round)
bmh = bmesh.new()
rings = lathe(bmh, None, catmull(PLATE, 0.0015), HI, lambda r, z, th: plain_at(r, z, th, PLATE_AT))
cap(bmh, None, rings[-1], None, PLATE_AT)
hi["plate"] = [mesh_obj("HiPlate", bmh)]
for k, a in enumerate((0.6, 2.25, 3.4, 5.05)):
    th = SEAM + a
    hi["plate"].append(dome(f"HiPlateScrew{k}", Vector((PLATE_AT[0] + 0.1215 * math.cos(th), PLATE_AT[1] + 0.1215 * math.sin(th),
                                                         TOP - 0.031)), 0.0052, (0, 0, -1)))
ALL_HI = [o for os_ in hi.values() for o in os_]
for o in ALL_HI:
    for m in o.modifiers:
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=m.name)


# ---- the bake: the relief (tangent-space normals, OpenGL's +y, as the game reads them) off the smooth copy, the shut-in shade off the low
# one itself (its own beads, lips and joints: the smooth copy lies on it and would shade it all)
def image(name, data=False, fill=(0.5, 0.5, 1.0, 1.0)):
    img = bpy.data.images.new(name, SIZE, SIZE, float_buffer=False)
    if data:
        img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(np.tile(np.array(fill, np.float32), SIZE * SIZE))
    return img


mat = bpy.data.materials.new("DuctGalv")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
tex = nt.nodes.new("ShaderNodeTexImage")
for o in low.values():
    o.data.materials.append(mat)
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 8
sc.render.bake.margin = 4

img_n = image("DuctNormal", data=True)
tex.image = img_n
nt.nodes.active = tex
for i, (key, o) in enumerate(low.items()):
    bpy.ops.object.select_all(action="DESELECT")
    for hh in hi[key]:
        hh.select_set(True)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    # (each piece into its own place in the one picture: the first clears it, the rest leave what's there)
    bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", use_selected_to_active=True, cage_extrusion=0.007, max_ray_distance=0.016,
                        margin=4, use_clear=(i == 0))
# (then the pieces one mesh: the body)
bpy.ops.object.select_all(action="DESELECT")
for o in low.values():
    o.select_set(True)
bpy.context.view_layer.objects.active = low["hood"]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active
body.name = "DuctBody"
body.data.name = "DuctBody"

for o in ALL_HI:
    o.hide_render = True
world = bpy.data.worlds.new("DuctAO")
sc.world = world
world.light_settings.distance = 0.045 * K
sc.cycles.samples = 48
img_ao = image("DuctAO", data=True, fill=(1, 1, 1, 1))
tex.image = img_ao
nt.nodes.active = tex
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.bake(type="AO", margin=4)
ao = np.array(img_ao.pixels[:], np.float32).reshape(SIZE, SIZE, 4)[..., 0]
nrm = np.array(img_n.pixels[:], np.float32).reshape(SIZE, SIZE, 4)


# ---- every texel's place: which piece, round it, up it, where it is (x, y, z here), for the hidden rows and the painting
def rect(island, grow=PAD // 2):
    u0, v0, u1, v1 = island
    c0, c1 = max(0, int(u0 * SIZE) - grow), min(SIZE, int(math.ceil(u1 * SIZE)) + grow)
    r0, r1 = max(0, int(v0 * SIZE) - grow), min(SIZE, int(math.ceil(v1 * SIZE)) + grow)
    cols, rows = np.arange(c0, c1), np.arange(r0, r1)
    fu = np.clip(((cols + 0.5) / SIZE - u0) / (u1 - u0), 0, 1)
    fv = np.clip(((rows + 0.5) / SIZE - v0) / (v1 - v0), 0, 1)
    FU, FV = np.meshgrid(fu, fv)
    return (slice(r0, r1), slice(c0, c1)), FU, FV, rows, fv


PIECE = np.full((SIZE, SIZE), -1, np.int8)      # (0 hood, 1..5 the duct's a..c, 6 plate, 7 its top)
PX, PY, PZ = (np.zeros((SIZE, SIZE), np.float32) for _ in range(3))
NZ = np.zeros((SIZE, SIZE), np.float32)         # (how much the face there looks up: its normal's z)
AROUND = np.zeros((SIZE, SIZE), np.float32)     # (metres round it from its seam)
ALONG = np.zeros((SIZE, SIZE), np.float32)      # (metres up it: the hood's profile from its rim, a piece's centre line)
SEEN = np.zeros((SIZE, SIZE), bool)
HACC = acc_of(HOOD)
HR, HZ = [p[0] for p in HOOD], [p[1] for p in HOOD]


def put(idx, key_i, X, Y, Z, around, along):
    PIECE[idx] = key_i
    PX[idx], PY[idx], PZ[idx] = X, Y, Z
    AROUND[idx], ALONG[idx] = around, along


def up_of(S, acc, rs, zs):
    """a turned profile's face's normal's z at S along it (its outward normal (dz, -dr) by length)"""
    dr = np.interp(S + 0.0005, acc, rs) - np.interp(S - 0.0005, acc, rs)
    dz = np.interp(S + 0.0005, acc, zs) - np.interp(S - 0.0005, acc, zs)
    return -dr / np.maximum(np.hypot(dr, dz), 1e-9)


idx, FU, FV, rows, fv = rect(ISL["hood"])
S = FV * HACC[-1]
r_, z_ = np.interp(S, HACC, HR), np.interp(S, HACC, HZ)
th = SEAM + 2 * np.pi * FU
put(idx, 0, *hood_xyz(r_, z_, th), 2 * np.pi * FU * r_, S)
NZ[idx] = up_of(S, HACC, HR, HZ)
for i, key in enumerate(KEYS):
    idx, FU, FV, rows, fv = rect(ISL[key])
    s0, s1 = SPAN[key]
    S = s0 + FV * (s1 - s0)
    sts = stations(key)
    rr = np.interp(S, [st[0] for st in sts], [st[1] for st in sts])
    ph = 2 * np.pi * FU
    X, Y, Z = np.zeros_like(S), np.zeros_like(S), np.zeros_like(S)
    up = np.zeros_like(S)
    slope = (np.interp(S + 0.0005, [st[0] for st in sts], [st[1] for st in sts]) -
             np.interp(S - 0.0005, [st[0] for st in sts], [st[1] for st in sts])) / 0.001
    for k in range(len(CS) - 1):
        m = (S >= (CS[k] if k else -1)) & ((S < CS[k + 1]) if k < len(CS) - 2 else True)
        t = dir_of(ANG[k])
        e2 = t.cross(KV)
        for arr, c in ((X, 0), (Y, 1), (Z, 2)):
            arr[m] = (corners[k][c] + t[c] * (S[m] - CS[k]) + rr[m] * (KV[c] * np.cos(ph[m]) + e2[c] * np.sin(ph[m])))
        # (the face's normal: out from the axis, leaned back up it as the radius falls (a bead's top))
        up[m] = (e2[2] * np.sin(ph[m]) - t[2] * slope[m]) / np.sqrt(1 + slope[m] ** 2)
    put(idx, i + 1, X, Y, Z, ph * rr, S)
    NZ[idx] = up
idx, FU, FV, rows, fv = rect(ISL["plate"])
PACC = acc_of(PLATE)
S = FV * PACC[-1]
r_, z_ = np.interp(S, PACC, [p[0] for p in PLATE]), np.interp(S, PACC, [p[1] for p in PLATE])
th = SEAM + 2 * np.pi * FU
put(idx, 6, PLATE_AT[0] + r_ * np.cos(th), PLATE_AT[1] + r_ * np.sin(th), z_, 2 * np.pi * FU * r_, S)
NZ[idx] = up_of(S, PACC, [p[0] for p in PLATE], [p[1] for p in PLATE])
idx, FU, FV, rows, fv = rect(ISL["cap"])
RC = PLATE[-1][0]
put(idx, 7, PLATE_AT[0] + (FU * 2 - 1) * RC, PLATE_AT[1] + (FV * 2 - 1) * RC, np.full_like(FU, TOP), FU * 2 * RC, FV * 2 * RC)
NZ[idx] = 1.0


# ---- what's never seen, made plain: each piece's rows up it that are inside another piece (a piece's top inside the one over it, a lip's
# edge inside the wall it's tucked in against, the hood's collar's fold inside the duct) given flat normals and the shade of the nearest
# row that's seen (left as baked, all shut in and their rays lost, they ran a dark ragged line into the seen face beside them through the
# picture's filtering); a lip's underside (seen from under it only) its relief flat
FLAT = np.array([0.5, 0.5, 1.0, 1.0], np.float32)


def hidden_of(key):
    if key == "hood":
        return lambda s: float(np.interp(s, HACC, HR)) < R["a"] * math.cos(math.pi / N_DUCT), lambda s: False
    if key == "plate":
        return lambda s: float(np.interp(s, PACC, [p[0] for p in PLATE])) < R["c"] + 0.0004, lambda s: False
    i = KEYS.index(key)
    lo = 0.0218 if i == 0 else S_J[i - 1] - 0.0002
    top = (S_J[i] - LIP + 0.0002) if i < len(S_J) else S_TOP - 0.0102
    lip = S_J[i - 1] if i else -1.0
    return (lambda s: s < (lo if i == 0 else -1) or s > top), (lambda s: s < lip)


for key in ["hood"] + KEYS + ["plate"]:
    (rs, cs), FU, FV, rows, fv = rect(ISL[key])
    if key == "hood":
        L0, L1 = 0.0, HACC[-1]
    elif key == "plate":
        L0, L1 = 0.0, PACC[-1]
    else:
        L0, L1 = SPAN[key]
    hidden, lipped = hidden_of(key)
    vis = [not hidden(L0 + f * (L1 - L0)) for f in fv]
    keep = [r for r, v in zip(rows, vis) if v]
    for r, v, f in zip(rows, vis, fv):
        s_ = L0 + f * (L1 - L0)
        if v:
            SEEN[r, cs] = True
            if lipped(s_):
                nrm[r, cs] = FLAT
            continue
        near = min(keep, key=lambda q: abs(q - r))
        ao[r, cs] = ao[near, cs]
        nrm[r, cs] = FLAT
    print("EXHAUST_HIDDEN_ROWS", key, sum(1 for v in vis if not v), "of", len(rows))
(rs, cs), *_ = rect(ISL["cap"])
SEEN[rs, cs] = True


# ---- the zinc's spangle: a cell of crystals about the place (3D, so no seam in it), each its own brightness and tilt; and noise
def hash3(ix, iy, iz, k):
    h = (ix.astype(np.int64) * 73856093) ^ (iy.astype(np.int64) * 19349663) ^ (iz.astype(np.int64) * 83492791) ^ (k * 2654435761)
    h = (h ^ (h >> 13)) * 1274126177
    h = h ^ (h >> 16)
    return ((h & 0xFFFFFF).astype(np.float32) / float(0x1000000))


def cells3(X, Y, Z, size, seed=0):
    """each point's cell (jittered grid, `size` apart): (its own three numbers 0..1, how far the point is inside it from its edge, m)"""
    gx, gy, gz = np.floor(X / size).astype(np.int64), np.floor(Y / size).astype(np.int64), np.floor(Z / size).astype(np.int64)
    best, second = np.full(X.shape, 9.0, np.float32), np.full(X.shape, 9.0, np.float32)
    bx, by, bz = gx.copy(), gy.copy(), gz.copy()
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                cx, cy, cz = gx + dx, gy + dy, gz + dz
                fx = (cx + hash3(cx, cy, cz, seed + 1)) * size
                fy = (cy + hash3(cx, cy, cz, seed + 2)) * size
                fz = (cz + hash3(cx, cy, cz, seed + 3)) * size
                d = np.sqrt((X - fx) ** 2 + (Y - fy) ** 2 + (Z - fz) ** 2)
                closer = d < best
                second = np.where(closer, best, np.minimum(second, d))
                best = np.where(closer, d, best)
                bx, by, bz = np.where(closer, cx, bx), np.where(closer, cy, by), np.where(closer, cz, bz)
    return (hash3(bx, by, bz, seed + 4), hash3(bx, by, bz, seed + 5), hash3(bx, by, bz, seed + 6)), (second - best) / 2


def vnoise3(X, Y, Z, f, seed):
    x, y, z = X * f, Y * f, Z * f
    ix, iy, iz = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64), np.floor(z).astype(np.int64)
    tx, ty, tz = x - ix, y - iy, z - iz
    tx, ty, tz = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty), tz * tz * (3 - 2 * tz)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                wgt = (tx if dx else 1 - tx) * (ty if dy else 1 - ty) * (tz if dz else 1 - tz)
                out = out + wgt * hash3(ix + dx, iy + dy, iz + dz, seed)
    return out


def fbm3(X, Y, Z, f, octaves=4, seed=0):
    out, amp, tot = 0, 1.0, 0.0
    for o in range(octaves):
        out = out + amp * vnoise3(X, Y, Z, f * 2 ** o, seed + o * 17)
        tot += amp
        amp *= 0.5
    return out / tot


# ---- the colour (item 1643): polished stainless steel (sRGB #dde1e5, a little cool), a faint hairline grain, a thin film of smoke low on
# it, soot only under the hood's rolled rim, no grease; the shut-in shade multiplied in (to 0.72 at its darkest: docs/BAKING.md). Item
# 1620's galvanized (#c7ccd1, its spangle, its smoke to 0.19, soot up the skirt to 0.72, grease run down seven joints, the shade to 0.6)
# read as a dark grey in the game
def lin(hx):
    c = [int(hx[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array([v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c], np.float32)


def to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


GALV, SMOKE, SOOT, GREASE, DUST = lin("#dde1e5"), lin("#8a7f72"), lin("#2b2622"), lin("#5e4426"), lin("#8f8268")
used = PIECE >= 0
(c1, c2, c3), edge = cells3(PX[used], PY[used], PZ[used], 0.011, 0)
grime = fbm3(PX[used], PY[used], PZ[used], 1 / 0.07, 4, 40)
col = np.tile(GALV, (SIZE, SIZE, 1))
tone = np.ones((SIZE, SIZE), np.float32)
tone[used] = 0.975 + 0.04 * grime
col *= tone[..., None]
# (its hairline: fine streaks along each of the duct's pieces, round the hood (spun), each a shade lighter or darker, 2% at most)
hair = np.zeros((SIZE, SIZE), np.float32)
for n_, key in enumerate(KEYS):
    m = PIECE == n_ + 1
    hair[m] = vnoise3(AROUND[m] / 0.0006, ALONG[m] / 0.09, np.full(int(m.sum()), 7.0 * n_, np.float32), 1.0, 300 + n_)
hm0 = PIECE == 0
hair[hm0] = vnoise3(PX[hm0] / 0.05, PY[hm0] / 0.05, ALONG[hm0] / 0.0006, 1.0, 290)     # (round it: slow round, fine up its profile)
col *= (1 + 0.04 * (hair - 0.5))[..., None]
# (a warm film of smoke over it all, the more the nearer the fire: the hood's mouth to the duct's top)
film = np.zeros((SIZE, SIZE), np.float32)
film[used] = (0.05 * (1 - smooth(0.0, 0.5, PZ[used])) + 0.01) * (0.7 + 0.6 * grime)     # (item 1620's 0.16, 0.75, 0.03)
col = col * (1 - film[..., None]) + SMOKE * film[..., None]
# (and greasy dust settled on what looks up: the collar's fold, the beads' tops, the leaning piece's upper side, the hood's cone a little,
# the plate's top)
dust = np.zeros((SIZE, SIZE), np.float32)
dust[used] = 0.08 * np.clip(NZ[used], 0, 1) ** 1.6 * (0.6 + 0.8 * grime)      # (item 1620's 0.26)
col = col * (1 - dust[..., None]) + DUST * dust[..., None]
# (soot round the hood's mouth: up its skirt from the rolled rim, in streaks where the smoke curled up round it, the rim's under edge the
# darkest; and grease gathered at a few of the rim's low places)
soot = np.zeros((SIZE, SIZE), np.float32)
hm = PIECE == 0
hx, hy, hz = PX[hm], PY[hm], PZ[hm]
streak = fbm3(hx * 1 / 0.012, hy * 1 / 0.012, hz * 1 / 0.09, 1.0, 3, 70)
reach = 0.006 + 0.006 * streak + 0.003 * fbm3(hx, hy, hz, 1 / 0.03, 3, 90)       # (item 1643: under the rolled rim only; 1620's 3 to 8.7 cm)
soot[hm] = 0.45 * (1 - smooth(0.0, 1.0, hz / reach)) * (0.75 + 0.25 * streak)
th_h = np.arctan2(hy, hx)
for deg, wid in ():     # (item 1643: no streaks of it up the skirt; 1620's five)
    d_around = np.abs((th_h - math.radians(deg) + np.pi) % (2 * np.pi) - np.pi) * np.hypot(hx, hy)
    soot[hm] = np.maximum(soot[hm], 0.72 * np.exp(-(d_around / wid) ** 2) * (1 - smooth(0.0, 0.016, hz)))
col = col * (1 - soot[..., None]) + SOOT * soot[..., None]
# (grease run down from a few of the joints (the duct's, by s; the hood's from its collar, down its profile): thin, a drop at each one's
# foot, a stain where it seeped out; (piece, from what s, degrees round, half width, how far down, how strong))
STREAKS, HOOD_STREAKS = [], []      # (item 1643: none, a kept steel hood; item 1620's seven down the duct's joints, four down the hood)
grease = np.zeros((SIZE, SIZE), np.float32)


def run_down(across, below, wid, L, strength, wig_seed):
    """a grease run's strength: across it (m), how far below its top (m)"""
    wig = 0.0016 * np.sin(below * 55 + wig_seed) + 0.0008 * np.sin(below * 140 + 2 * wig_seed)
    a = np.exp(-((across - wig) / (wid * (1 + 0.6 * below / L))) ** 2)
    along = (below >= 0) * (1 - smooth(0.55 * L, L, below)) * (0.75 + 0.4 * np.exp(-((below - 0.86 * L) / (0.1 * L)) ** 2))
    blot = np.exp(-(np.maximum(below, 0) / 0.008) ** 2) * np.exp(-(across / (2.6 * wid)) ** 2) * (below > -0.002)
    return strength * np.clip(a * along + 0.7 * blot, 0, 1)


for n_, (key, s_top, deg, wid, L, st) in enumerate(STREAKS):
    m = PIECE == KEYS.index(key) + 1
    rr = R[key]
    d_around = ((AROUND[m] / rr - math.radians(deg) + np.pi) % (2 * np.pi) - np.pi) * rr
    grease[m] = np.maximum(grease[m], run_down(d_around, s_top - ALONG[m], wid, L, st, n_ * 1.7))
s_collar = HACC[7]
for n_, (deg, wid, L, st) in enumerate(HOOD_STREAKS):
    d_around = np.abs((th_h - math.radians(deg) + np.pi) % (2 * np.pi) - np.pi) * np.hypot(hx, hy)
    grease[hm] = np.maximum(grease[hm], run_down(d_around, s_collar - ALONG[hm], wid, L, st, 5 + n_ * 2.3))
col = col * (1 - grease[..., None]) + GREASE * grease[..., None]
col *= (0.72 + 0.28 * np.clip(ao, 0, 1))[..., None]     # (item 1620's 0.6 + 0.4)
print("EXHAUST_AO least seen", round(float(ao[SEEN].min()), 3), "5%", round(float(np.percentile(ao[SEEN], 5)), 3), "median",
      round(float(np.median(ao[SEEN])), 3))

# (the spangle's tilt in the relief: each crystal a degree or so its own way; none since item 1643)
tilt_x, tilt_y = np.zeros((SIZE, SIZE), np.float32), np.zeros((SIZE, SIZE), np.float32)
tilt_x[used], tilt_y[used] = 0.0 * (c2 - 0.5), 0.0 * (c3 - 0.5)     # (item 1643: no spangle, so none; item 1620's 0.05)
nv = nrm[..., :3] * 2 - 1
nv[..., 0] += tilt_x * SEEN
nv[..., 1] += tilt_y * SEEN
nv /= np.linalg.norm(nv, axis=-1, keepdims=True)
nrm[..., :3] = nv * 0.5 + 0.5
img_n.pixels.foreach_set(nrm.ravel())
tilt = np.abs(nrm[..., 0] - 0.5) + np.abs(nrm[..., 1] - 0.5)
print("EXHAUST_NORMALS (seen texels) tilted over 8 deg", round(float((tilt[SEEN] > 0.07).mean()), 4), "over 20",
      round(float((tilt[SEEN] > 0.17).mean()), 4))
img_c = bpy.data.images.new("DuctColour", SIZE, SIZE)
img_c.pixels.foreach_set(np.concatenate([to_srgb(col), np.ones((SIZE, SIZE, 1), np.float32)], -1).astype(np.float32).ravel())
img_c.pack()
img_n.pack()

# ---- the material as it's exported (the game makes its own of it: its pictures, the studio in it)
nt.nodes.remove(tex)
tc = nt.nodes.new("ShaderNodeTexImage")
tc.image = img_c
nt.links.new(tc.outputs["Color"], bsdf.inputs["Base Color"])
tn = nt.nodes.new("ShaderNodeTexImage")
tn.image = img_n
nm_ = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(tn.outputs["Color"], nm_.inputs["Color"])
nt.links.new(nm_.outputs["Normal"], bsdf.inputs["Normal"])
bsdf.inputs["Metallic"].default_value = 0.85
bsdf.inputs["Roughness"].default_value = 0.2
inside_mat = bpy.data.materials.new("DuctInside")
inside_mat.diffuse_color = (1.0, 0.95, 0.86, 1)
inside.data.materials.append(inside_mat)
for o in ALL_HI:
    bpy.data.objects.remove(o, do_unlink=True)
bpy.data.images.remove(img_ao)

# (item 1655: grown GROW times about its mouth (the origin), the body and its inside alike: made, baked and painted at item 1643's size)
for o in (body, inside):
    o.data.transform(Matrix.Scale(GROW, 4))
    o.data.update()
# (its size, for the game: the mouth's radius inside its rim, the lowest of its rim, the duct's top's place)
lo_z = min(v.co.z for v in body.data.vertices)
print("EXHAUST_MOUTH_R", round(HOOD[0][0] * GROW, 4), "rim lowest", round(lo_z, 4), "outer r", round(HOOD[2][0] * GROW, 4),
      "plate top", round(max(v.co.z for v in body.data.vertices), 4), "bulb", round(BULB_MID * GROW, 4))
bb = [min(v.co[i] for v in body.data.vertices) for i in range(3)], [max(v.co[i] for v in body.data.vertices) for i in range(3)]
print("EXHAUST_BOX", [round(v, 4) for v in bb[0]], [round(v, 4) for v in bb[1]])

root = bpy.data.objects.new("ExhaustDuct", None)
bpy.context.collection.objects.link(root)
for o in (body, inside):
    o.parent = root
shots = []
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 50
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 2.5
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.7, 0.3, 0.6)
    pw = bpy.data.worlds.new("PreviewWorld")
    try:
        pw.use_nodes = True
    except (AttributeError, TypeError):
        pass
    hdri = os.path.join(os.path.dirname(bpy.app.binary_path), "%d.%d" % bpy.app.version[:2], "datafiles", "studiolights", "world",
                        "interior.exr")
    if os.path.exists(hdri):
        env = pw.node_tree.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(hdri)
        pw.node_tree.links.new(env.outputs["Color"], pw.node_tree.nodes["Background"].inputs["Color"])
        pw.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
    sc.world = pw
    # (as the grill view sees it: from -y, a little under its plate; as the overview does: from (0.77, -0.63), 30 degrees over it)
    shots = [((0.0, -2.9, 0.55), (0.06, 0.0, 0.45), ""), ((2.1, -1.7, 1.95), (0.08, 0.04, 0.45), "-over"),
             ((0.42, -0.5, -0.28), (0.0, 0.0, 0.06), "-under")]
    cam.location = Vector(shots[0][0])
    cam.rotation_euler = (Vector(shots[0][1]) - cam.location).to_track_quat("-Z", "Y").to_euler()
GLB = os.path.join(PROJECT, "public", "models", "exhaustDuct.glb")
export_dish(root, [body, inside, root], GLB, os.path.join(PROJECT, "blender", "exhaustduct.blend"), PREVIEW)
# (written again, its pictures at the quality the shop's other baked models' are (optimize_glb, kamidana_steps: 95): at the exporter's
# own 75 the mallet's marks and the spangle were smoothed out of them)
try:
    bpy.ops.export_scene.gltf(filepath=GLB, export_format="GLB", use_selection=True, export_apply=True, export_image_format="WEBP",
                              export_image_quality=95, export_vertex_color="ACTIVE")
except TypeError:
    pass
print("EXHAUST_GLB_BYTES", os.path.getsize(GLB))
for (at, look, tag) in shots[1:]:
    cam.location = Vector(at)
    cam.rotation_euler = (Vector(look) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = PREVIEW.replace(".png", tag + ".png")
    bpy.ops.render.render(write_still=True)
print("EXHAUST_DONE")
