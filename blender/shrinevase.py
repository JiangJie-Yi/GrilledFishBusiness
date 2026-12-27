"""A shrine vase (榊立て) for either side of the household shrine: a white porcelain bottle, slender necked, a cobalt band of waves round its
shoulder and a fine line at its foot, holding a spray of sakaki with a few flowers. About 18 cm tall in the shrine's units, standing on
y = 0, its middle at x = z = 0.

Its flowers and leaves (item 2006, the owner's 「所有的葉子、花、草，都統一做法，看起來一片一片的」; since item 57 they were pictures on crossed cards):
every leaf a folded one of its own, every bloom its petals one by one, two or three triangles each (blender/foliage.py), one mesh,
"VaseCards", in the game's one material for all its plants. The vase is a model as before.

Item 1661 (the owner's, 2026-12-13: 「小菊的口會穿插到瓶口」): the stems were rooted on the vase's axis 2 cm under its mouth and leaned
straight out from there, so the leaning ones ran out through its neck and lip, and their lowest leaves through the lip. Now each goes down
into the mouth as a bunch stands in a vase: its foot down the neck's bore, up through the mouth inside its inner rim (GATHER of the middle),
splayed a little, out over the rim bare till its leaves are clear of the lip (QUIET), then on to its tip or its bloom where it was. Every
leaf's points checked against the vase's turned profile before it's kept (off_lip).

Three arrangements, by the variant given: 2 the plain one, sakaki with a few small chrysanthemums (public/models/shrineVase.glb, root
"ShrineVase"); 0 white and gold chrysanthemums (shrineVase0.glb, "ShrineVase0"); 1 pink, crimson and violet blooms (shrineVase1.glb,
"ShrineVase1").

Run:
    blender -b --factory-startup --python blender/shrinevase.py -- <project path> [preview.png] [variant]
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
PREVIEW = argv[1] if len(argv) > 1 and argv[1] else None
# (which arrangement: 0 white and gold chrysanthemums, 1 pink, crimson and violet blooms with white, 2 sakaki with small chrysanthemums)
VARIANT = int(argv[2]) if len(argv) > 2 else 0
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(5 + 11 * VARIANT)
prng = random.Random(77)   # (the picture: the same for every variant)


def P(x, y, z):
    return (x, -z, y)


# =====================================================================
# The porcelain's picture: white, a cobalt band of seigaiha round the shoulder (v 0.62..0.78), a double line under it and at the foot
# =====================================================================
N = 512
u, v = grid01(N)
pc = np.ones((N, N, 3), np.float32) * np.array([0.95, 0.94, 0.9], np.float32)
band = (v > 0.62) & (v < 0.78)
cu, cv = (u * 18) % 1.0, ((v - 0.62) / 0.16 * 3) % 1.0
d = np.sqrt((cu - 0.5) ** 2 + (cv * 0.9) ** 2)
waves = (np.sin(d * 2 * math.pi * 4) > 0.2) & band
cobalt = np.array([0.12, 0.2, 0.52], np.float32)
pc[waves] = cobalt
for y0, w in ((0.6, 0.008), (0.585, 0.004), (0.8, 0.006), (0.06, 0.008), (0.045, 0.004)):
    pc[np.abs(v - y0) < w] = cobalt

M = {
    "porcelain": pbr("VasePorcelain", (1, 1, 1), tex=image("vase_porcelain", pc), rough=0.12, coat=0.8),
}
parts = []


def fin(o, name, mat, smooth=True):
    o.name = name
    o.data.materials.clear()
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = smooth
    parts.append(o)
    return o


# =====================================================================
# The vase: turned from a profile (radius, height), its foot, belly, shoulder, slender neck and flared lip; hollow at the mouth (no points
# on the axis: its foot and the floor down its mouth closed flat across their rings, laddered on export. 24 round)
# =====================================================================
prof = [(0.024, 0.0), (0.026, 0.004), (0.03, 0.018), (0.034, 0.04), (0.033, 0.058), (0.026, 0.07), (0.016, 0.08),
        (0.012, 0.092), (0.012, 0.104), (0.015, 0.112), (0.018, 0.116), (0.0165, 0.117), (0.011, 0.112)]
seg = 24
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
rings = [[bm.verts.new(P(r * math.cos(2 * math.pi * j / seg), y, r * math.sin(2 * math.pi * j / seg))) for j in range(seg)] for r, y in prof]
H = 0.117
for i in range(len(rings) - 1):
    for j in range(seg):
        j2 = (j + 1) % seg
        f = bm.faces.new((rings[i][j], rings[i][j2], rings[i + 1][j2], rings[i + 1][j]))
        for lp, (uu, vv) in zip(f.loops, ((j / seg, prof[i][1]), ((j + 1) / seg, prof[i][1]), ((j + 1) / seg, prof[i + 1][1]), (j / seg, prof[i + 1][1]))):
            lp[uvl].uv = (uu, vv / H)
for ring in (rings[0], rings[-1]):
    f = bm.faces.new(ring)
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = (0.5 + co.x / 0.07, 0.5 - co.y / 0.07)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("Vase")
bm.to_mesh(me)
bm.free()
vase = bpy.data.objects.new("Vase", me)
bpy.context.collection.objects.link(vase)
fin(vase, "VaseBody", M["porcelain"])

# =====================================================================
# The sprays (Blender's frame, z up): every leaf and petal a piece of its own (item 2006, blender/foliage.py), all one mesh
# =====================================================================
MOUTH = Vector(P(0, 0.112, 0))
UPV = Vector((0, 0, 1))
spray, tone = Foliage("VaseCards", up=(0, 0, 1)), random.Random(2006 + VARIANT)
C = {k: leaf_lin(v) for k, v in {
    "twig": "#5a4426", "twigTip": "#6f7a34", "stem": "#4f7a30", "stemTip": "#7ba046", "leaf": "#173f1c", "leafTip": "#4b8436", "mumLeaf": "#3a6b2a",
    "mumLeafTip": "#7fa552", "white": "#f7f3e6", "whiteIn": "#d9d2a8", "yellow": "#f6cf3e", "yellowIn": "#d99a1c", "gold": "#eeb02c", "goldIn": "#b8741a",
    "pink": "#f3b7c4", "pinkIn": "#cf6f8c", "blush": "#f8dcdc", "blushIn": "#e39aa8", "red": "#d3283c", "redIn": "#8c1024", "violet": "#7d63c4",
    "violetIn": "#4b3a8c", "heart": "#b3a02e", "heartUp": "#e2c64a", "bud": "#5f8a3a", "budTip": "#a8c46a"}.items()}
# (each bloom: its rings of petals, each so many, how far its petals lean from the way it faces (rad), how long and wide (of its half size),
# how far their ends turn up; round-ended (4 faces) or pointed (2); its petals' colours, foot and end; its heart)
BLOOMS = {
    "mumWhite": ([(11, 1.32, 1.12, 0.44, 0.1, 2)], "whiteIn", "white", 0.28), "mumYellow": ([(11, 1.32, 1.12, 0.44, 0.1, 2)], "yellowIn", "yellow", 0.28),
    "ballWhite": ([(9, 1.35, 0.98, 0.5, 0.35, 2), (7, 0.85, 0.86, 0.46, 0.3, 2), (5, 0.35, 0.72, 0.42, 0.25, 2)], "whiteIn", "white", 0),
    "ballGold": ([(9, 1.35, 0.98, 0.5, 0.35, 2), (7, 0.85, 0.86, 0.46, 0.3, 2), (5, 0.35, 0.72, 0.42, 0.25, 2)], "goldIn", "gold", 0),
    "spiderGold": ([(12, 1.3, 1.05, 0.13, 0.34, 2), (8, 0.75, 0.75, 0.13, 0.3, 2)], "goldIn", "gold", 0.16),
    "spiderYellow": ([(12, 1.3, 1.05, 0.13, 0.34, 2), (8, 0.75, 0.75, 0.13, 0.3, 2)], "yellowIn", "yellow", 0.16),
    "peony": ([(6, 1.3, 0.98, 0.92, 0.25, 4), (5, 0.85, 0.8, 0.8, 0.25, 4), (3, 0.4, 0.62, 0.66, 0.2, 4)], "pinkIn", "pink", 0.16),
    "peonyBlush": ([(6, 1.3, 0.98, 0.92, 0.25, 4), (5, 0.85, 0.8, 0.8, 0.25, 4), (3, 0.4, 0.62, 0.66, 0.2, 4)], "blushIn", "blush", 0.16),
    "camellia": ([(5, 1.2, 0.96, 0.95, 0.25, 4), (3, 0.6, 0.66, 0.7, 0.2, 4)], "redIn", "red", 0.22),
    "bell": ([(5, 1.05, 0.98, 0.72, 0.28, 2)], "violetIn", "violet", 0.12),
}


def bloom(at, face, size, kind):
    """a bloom at `at` facing `face`, `size` across: its petals one by one, ring in ring"""
    # (looking up at most 40 degrees, and out some way: one right over the mouth faced straight up lay flat, a line from the front)
    flat = Vector((face[0], face[1], 0))
    if flat.length < 1e-3:
        a_ = random.uniform(0, 2 * math.pi)
        flat = Vector((math.cos(a_), math.sin(a_), 0))
    flat.normalize()
    rise = min(math.atan2(face[2], math.hypot(face[0], face[1])), math.radians(40))
    fwd = (flat * math.cos(rise) + UPV * math.sin(rise)).normalized()
    right = fwd.cross(UPV).normalized()
    up = right.cross(fwd).normalized()
    R = size * 0.47
    if kind.startswith("bud"):
        tip = C["violet"] if kind == "budViolet" else C["budTip"]
        spray.berry(at, size * 0.3, tip, C["bud"], up=flat * 0.3 + UPV, tall=1.7)
        return
    if kind == "breath":
        # (baby's breath: a little cloud of white dots on hair-thin stalks)
        for i in range(8):
            a_ = i * 2.4
            r = R * (0.25 + 0.75 * math.sqrt((i + 0.5) / 8))
            q = at + right * (r * math.cos(a_)) + up * (r * math.sin(a_)) + fwd * tone.uniform(-0.3, 0.3) * R
            if i % 2:
                spray.thread([at - up * R * 0.9, q], 0.0007, 0.0, C["stem"], C["stemTip"], side=right)
            k = R * 0.115
            spray.face([q - right * k, q - up * k, q + right * k, q + up * k], [(0, 0), (0, 1), (1, 1), (1, 0)], [C["white"]] * 4, "plain")
        return
    rings, c0, c1, heart = BLOOMS[kind]
    for m, (n_, lean, L, W, cup, faces) in enumerate(rings):
        for i in range(n_):
            a_ = 2 * math.pi * (i + 0.5 * (m % 2)) / n_ + tone.uniform(-0.08, 0.08)
            o = right * math.cos(a_) + up * math.sin(a_)
            g = 0.9 + 0.1 * m + tone.uniform(-0.06, 0.06)
            along = o * math.sin(lean) + fwd * math.cos(lean)
            spray.petal(at + o * R * 0.05, along, fwd * math.sin(lean) - o * math.cos(lean), R * L * tone.uniform(0.94, 1.04), R * W,
                        tuple(min(1, q * g) for q in C[c0]), tuple(min(1, q * g) for q in C[c1]), n=faces, cup=cup, blunt=0.6)
    if heart:
        spray.berry(at + fwd * R * 0.06, R * heart, C["heartUp"], C["heart"], up=fwd, tall=0.8)


def stalk_path(at, steps=4):
    """a stem's line from the water to a bloom: rising near upright out of the mouth, leaning out and curving over to meet it from under"""
    span = at - MOUTH
    out = Vector((span.x, span.y, 0))
    reach = out.length
    out = out.normalized() if reach > 1e-6 else Vector((1, 0, 0))
    h = span.z
    p0, p3 = MOUTH - Vector((0, 0, 0.02)), at
    p1 = MOUTH + Vector((0, 0, h * 0.6)) + out * reach * 0.08
    p2 = at - out * reach * (0.3 + 0.25 * min(1.0, reach / 0.06)) - Vector((0, 0, h * 0.18))
    return [p0 * (1 - t) ** 3 + p1 * 3 * (1 - t) ** 2 * t + p2 * 3 * (1 - t) * t * t + p3 * t ** 3 for t in (k / steps for k in range(steps + 1))]


# ---- (item 1661) into the mouth: the vase's mouth as turned (prof): the rim's top and its inner edge, the floor down the mouth and its edge
RIM_Y, RIM_IN = prof[-2][1], prof[-2][0]
FLOOR_Y, FLOOR_IN = prof[-1][1], prof[-1][0]
OUT_R = [(r, y) for r, y in prof[:-1]]
GATHER = 0.007        # (each stem's line through the rim's top within this of the middle: a bunch gathered at the mouth, 9.5 mm in)
BORE_Y = 0.1          # (each stem's foot down the neck's bore, under the mouth's floor, unseen)
BORE_R = 0.009        # (the bore a stem stands in down the neck: inside its 12 mm, a real neck's wall)
CLEAR = 0.0015        # (every leaf and petal this far over the rim's top at the least, or down the mouth, or OFF_VASE out from it)
IN_EDGE = 0.0015      # (a stem down the mouth this far inside its inner wall at the least)
OFF_VASE = 0.004      # (anything below the rim's top outside the vase this far off its outside at the least: nothing touching it)
QUIET = {"sakaki": 0.124, "mumstem": 0.122, "stem": 0.12}   # (where its leaves may begin at the lowest, tried upward from there)
STEMS = []
gather = random.Random(1661 + VARIANT)   # (the stems' places in the mouth: a draw of their own, so every bloom and sprig is where it was)


def off_lip(p):
    """whether a leaf's point keeps clear of the vase: over its rim, or out from its outside below it"""
    r = math.hypot(p.x, p.y)
    if p.z >= RIM_Y + CLEAR:
        return True
    return r >= np.interp(p.z, [y for _, y in OUT_R], [q for q, _ in OUT_R]) + OFF_VASE


def leaves_on(kind, path, width, side):
    """the leaves of a stem along `path` from where it's out of the mouth: (root, tip, width, foot's colour, end's), by turns either side of it"""
    pts = path[1:]
    n = len(pts) - 1
    own = random.Random(int(abs(pts[-1].x * 1e6 + pts[-1].y * 1e5)) + VARIANT)
    out = []
    spots = [(0.1 + 0.125 * m, 1 if m % 2 else -1, 0.5) for m in range(7)] + [(1.0, 0, 0.52)] if kind == "sakaki" else [(0.25, 1, 0.42), (0.45, -1, 0.44), (0.64, 1, 0.38)] if kind == "mumstem" else []
    for s, sd, L in spots:
        k = min(n - 1, int(s * n))
        at, d = pts[k].lerp(pts[k + 1], s * n - k), (pts[k + 1] - pts[k]).normalized()
        a_ = own.uniform(-0.6, 0.6)
        o = (side * math.cos(a_) + d.cross(side) * math.sin(a_)) * sd
        g = own.uniform(0.85, 1.2)
        way = (o * 0.82 + d * 0.62 - UPV * 0.1).normalized() if sd else d
        c0, c1 = ("leaf", "leafTip") if kind == "sakaki" else ("mumLeaf", "mumLeafTip")
        big = 1.25 if kind == "sakaki" else 1.15
        out.append((at, at + way * (L * width * big * own.uniform(0.9, 1.1)), L * width * big * (0.46 if kind == "sakaki" else 0.55), tuple(q * g for q in C[c0]), tuple(q * g for q in C[c1])))
    return out


def rooted(kind, width, phi, splay, line_from, name, was):
    """a stem standing in the vase: its foot down the bore at `phi` round the middle, up through the mouth (within GATHER of the middle at
    the rim's top, leaning out `splay` from upright), out of it at q; then on along `line_from(q, dq)` (its points from q, q first, to its
    top), its leaves along that. q raised two millimetres at a time from QUIET till no leaf comes in or near the lip, neck or body
    (off_lip). `was` its line as it stood before item 1661 (rooted on the axis 2 cm under the mouth), for the printout"""
    out = Vector((math.cos(phi), math.sin(phi), 0))
    side = Vector((-math.sin(phi), math.cos(phi), 0))
    r_f = gather.uniform(0.0006, 0.0028)
    lean = min(math.tan(splay), (GATHER - r_f) / (RIM_Y - BORE_Y))
    foot = out * r_f + Vector((0, 0, BORE_Y))
    rise = (out * lean + Vector((0, 0, 1)))
    for k in range(16):
        q = foot + rise * (QUIET[kind] + 0.002 * k - BORE_Y)
        path = [foot] + line_from(q, rise.normalized())
        green = leaves_on(kind, path, width, side)
        bad = sum(not off_lip(p) for a, b, *_ in green for p in (a, a.lerp(b, 0.45), b))
        if bad == 0:
            break
    thick = {"sakaki": 0.0017, "mumstem": 0.0016, "stem": 0.0013}[kind]
    wood = kind == "sakaki"
    spray.thread([path[0], path[1], path[3], path[-1]] if len(path) > 4 else path, thick, thick * 0.6, C["twig" if wood else "stem"], C["twigTip" if wood else "stemTip"], side=side)
    for a, b, w, c0, c1 in green:
        spray.leaf(a, b, w, c0, c1, n=6 if kind == "sakaki" else 2, at=0.5, fold=0.16, arch=0.05)

    def cross(line, y):
        """where a line (its points foot to top) first comes up through the height y: its distance from the middle"""
        for a, b in zip(line, line[1:]):
            if (a.z - y) * (b.z - y) <= 0 and a.z != b.z:
                p = a + (b - a) * ((y - a.z) / (b.z - a.z))
                return math.hypot(p.x, p.y)
        return float("nan")
    STEMS.append((name, kind, round(cross(was, RIM_Y) * 1000, 1), round(cross(was, FLOOR_Y) * 1000, 1), round(cross(path, RIM_Y) * 1000, 1),
                  round(cross(path, FLOOR_Y) * 1000, 1), round(thick * 1000, 1), round((q.z - RIM_Y) * 1000, 1), bad))


def flower(at, face, size, kind, stem="stem", stem_w=0.014):
    span = at - MOUTH
    phi = math.atan2(span.y, span.x) if math.hypot(span.x, span.y) > 1e-4 else gather.uniform(0, 2 * math.pi)

    def line_from(q, dq):
        # (as stalk_path's, from where it's out of the mouth: rising near upright, leaning out, meeting the bloom from under it)
        sp = at - q
        o = Vector((sp.x, sp.y, 0))
        reach = o.length
        o = o.normalized() if reach > 1e-6 else Vector((math.cos(phi), math.sin(phi), 0))
        h = sp.z
        p1 = q + dq * (Vector((0, 0, h * 0.6)) + o * reach * 0.08).length
        p2 = at - o * reach * (0.3 + 0.25 * min(1.0, reach / 0.06)) - Vector((0, 0, h * 0.18))
        return [q * (1 - t) ** 3 + p1 * 3 * (1 - t) ** 2 * t + p2 * 3 * (1 - t) * t * t + at * t ** 3 for t in (0, 1 / 3, 2 / 3, 1)]
    reach = math.hypot(span.x, span.y)
    rooted(stem, stem_w, phi, 0.3 * math.atan2(reach, max(1e-3, span.z)), line_from, kind, stalk_path(at))
    bloom(at, face, size, kind)


def spot(i, n, rmin, rmax, hmin, hmax):
    """where the i-th of n blooms sits: spread round the mouth by the golden angle, the outer ones lower and leaning out"""
    a_ = i * 2.399 + random.uniform(-0.25, 0.25)
    rr = rmin + (rmax - rmin) * (i / max(1, n - 1)) ** 0.7 + random.uniform(-0.004, 0.004)
    h = hmax - (hmax - hmin) * (rr - rmin) / max(1e-6, rmax - rmin) + random.uniform(-0.006, 0.006)
    at = Vector(P(math.cos(a_) * max(0.0, rr), h, math.sin(a_) * max(0.0, rr)))
    out = at - MOUTH
    out.z = 0
    face = out * 12 + Vector((0, 0, 1))
    return at, face


# ---- the sakaki: seven sprigs out of the mouth, up and out, giving under their leaves' weight, each a stalk with its leaves by turns
NST = 7
for s in range(NST):
    ang = s * 2 * math.pi / NST + random.uniform(-0.3, 0.3)
    lean = random.uniform(0.35, 0.9)
    length = random.uniform(0.1, 0.15)
    d = Vector(P(math.cos(ang) * math.sin(lean), math.cos(lean), math.sin(ang) * math.sin(lean)))
    droop = random.uniform(0.012, 0.03) * (0.6 + lean)
    path = [MOUTH - Vector((0, 0, 0.02)) + d * length * t + UPV * (0.012 * math.sin(math.pi * t * 0.7)) - UPV * (droop * t * t) for t in (k / 4 for k in range(5))]
    width = random.uniform(0.055, 0.068)
    # (item 1661: up out of the mouth and curving over to its tip where it was, coming to it the way it did)
    tip, tipdir = path[-1], (path[-1] - path[-2]).normalized()

    def sprig_from(q, dq, tip=tip, tipdir=tipdir):
        span = (tip - q).length
        p1, p2 = q + dq * span * 0.4, tip - tipdir * span * 0.3
        return [q * (1 - t) ** 3 + p1 * 3 * (1 - t) ** 2 * t + p2 * 3 * (1 - t) * t * t + tip * t ** 3 for t in (0, 1 / 3, 2 / 3, 1)]
    rooted("sakaki", width, math.atan2(d.y, d.x), 0.3 * lean, sprig_from, f"sakaki{s}", path)

if VARIANT == 2:
    # 平安 (the plain one, shrineVase.glb): the sakaki itself, with a few small chrysanthemums among its leaves, white and yellow
    for i in range(5):
        at, face = spot(i, 5, 0.025, 0.06, 0.15, 0.175)
        flower(at, face, 0.03, ("mumWhite", "mumYellow")[i % 2], "mumstem", 0.03)
    BUDS = ["budGreen"] * 3
elif VARIANT == 0:
    # 金運: big incurved ball chrysanthemums heaped at the top, white and gold; gold spider mums with long thread petals; small spray mums
    for i, kind in enumerate(["ballWhite", "ballGold", "ballWhite"]):
        at, face = spot(i, 3, 0.0, 0.03, 0.17, 0.19)
        flower(at, face, 0.066, kind, "mumstem", 0.034)
    for i in range(2):
        at, face = spot(i + 3, 5, 0.03, 0.05, 0.155, 0.17)
        flower(at, face, 0.07, ("spiderGold", "spiderYellow")[i], "mumstem", 0.03)
    for i in range(9):
        at, face = spot(i + 2, 11, 0.032, 0.058, 0.145, 0.172)
        flower(at, face, 0.028, ("mumYellow", "mumWhite")[i % 2])
    BUDS = ["budGreen"] * 6
else:
    # 良緣: full pink peonies, crimson camellias, violet bellflowers, clouds of baby's breath through them
    for i, kind in enumerate(["peony", "camellia", "peony", "camellia", "bell", "bell", "peonyBlush", "bell"]):
        at, face = spot(i, 8, 0.0, 0.055, 0.14, 0.19)
        flower(at, face, {"peony": 0.062, "peonyBlush": 0.058, "camellia": 0.054, "bell": 0.044}[kind], kind)
    for k in range(7):
        a_ = k * 0.9 + random.uniform(-0.3, 0.3)
        rr = random.uniform(0.05, 0.075)
        at = Vector(P(math.cos(a_) * rr, random.uniform(0.15, 0.2), math.sin(a_) * rr))
        out = at - MOUTH
        out.z = 0
        flower(at, out * 12 + Vector((0, 0, 1)), 0.05, "breath")
    BUDS = ["budViolet"] * 5
for i, kind in enumerate(BUDS):
    a_ = random.uniform(0, 2 * math.pi)
    rr = random.uniform(0.04, 0.065)
    at = Vector(P(math.cos(a_) * rr, random.uniform(0.15, 0.18), math.sin(a_) * rr))
    out = at - MOUTH
    out.z = 0
    flower(at, out * 12 + Vector((0, 0, 1)), 0.016, kind)

parts.append(spray.done())

# (the plain one keeps its old file and root name)
NAME = "shrinevase" if VARIANT == 2 else f"shrinevase{VARIANT}"
root = bpy.data.objects.new("ShrineVase" if VARIANT == 2 else f"ShrineVase{VARIANT}", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
if PREVIEW:
    # (a close look for checking it: a camera a little above, a sun and a grey world)
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.0, 0.24, 0.62)
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (Vector(P(0, 0.12, 0)) - cam.location).to_track_quat("-Z", "Y")
    cam.data.lens = 70
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 4
    sun.rotation_euler = (0.6, 0.3, 0.4)
    bpy.context.collection.objects.link(sun)
    w = bpy.data.worlds.new("W"); w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.45, 0.45, 0.45, 1)
    bpy.context.scene.world = w
os.makedirs(os.path.join(PROJECT, "public", "models"), exist_ok=True)
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", NAME.replace("shrinevase", "shrineVase") + ".glb"), os.path.join(PROJECT, "blender", f"{NAME}.blend"), PREVIEW)
print("SHRINEVASE_DONE", len(parts), "parts", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts), "tris")
# (item 1661: each stem where its line comes up through the rim's top and the mouth's floor (mm from the middle), as it was and now; the
# mouth's inner edge 16.5 and 11 there; its line's width at its foot; how high over the rim it's out of the mouth; points left near the lip)
print(f"SHRINEVASE_STEMS rim's top {RIM_Y * 1000:.0f} mm (inner edge {RIM_IN * 1000:.1f}), floor {FLOOR_Y * 1000:.0f} mm (edge {FLOOR_IN * 1000:.1f})")
for row in STEMS:
    print("SHRINEVASE_STEM {} ({}): was {} / {} mm, now {} / {} mm (line +{} mm), leaves from {} mm over the rim, near the lip {}".format(*row))
