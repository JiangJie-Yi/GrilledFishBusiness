"""What's laid at each place along the bar, at its true size (a bar unit is about a metre: the customers' plates are 26 cm across):

- "BarSoyDish": a little soy dish (醤油皿) of porcelain, 9 cm across, shallow, on a low foot ring, its rim turned up a touch; its picture laid
  flat from above, as the plates' are (the game gives each place one of the plates' designs).
- "BarChopstick": one of a pair of lacquered chopsticks (塗り箸), 22 cm, square at the top tapering to a fine rounded tip: black lacquer over
  the top third with a thin gold band, a deep red-brown below.
- "BarHashioki": a chopstick rest (箸置き) of indigo-glazed porcelain, 4.5 cm, a little pillow drawn in at its waist.
- "BarTissue": a box of tissues in a walnut case, 24 x 12 cm and 7.5 high, its edges rounded, a slot along its top and a tissue puffed up out
  of it.
- "BarDrawerCase", "BarDrawer", "BarTissueLow": each place's drawer under the top on the customers' side (the owner's: a box of tissues to
  each place, in its own drawer): a walnut case open at the front hanging under the top, 17 cm across (the owner's: half what it was), 12.5
  deep (down) and 26 back; the drawer that runs in it, its front a little proud, a brass bar pull; and the box of tissues that lives in it,
  a compact one lying lengthways in the drawer, its tissue only just pulled up (a full puff would be squashed under the top), and the next
  tissue as it's left once one's been pulled, standing up out of the slot ("BarTissueLowPop": the game shows it once the box has been
  used, the flat one before; the owner's: a box that's been pulled from shows it). The case's and
  the drawer's origin is the middle of the case's front edge along its top (the top's underside): the case runs back into +z and down, the
  drawer slides out toward -z.
- "BarTrayCase", "BarTray": the shallow drawer beside it (item 1966, the owner's 「座位底下新增一個抽屜，供客人放置menu或是手機」): 19 cm across, 4 deep, 26 back, right under the
  top at the customer's right hand, for a menu lying in it with their phone on it; the same walnut, a small brass bar to pull it by; the same origin and way as the other's;
  "BarTrayFelt": the red felt its floor's lined with, by itself (nothing's to be seen of it while it's shut).
- "BarTissuePull": a tissue as it's pulled out of the box: a soft sheet hanging from where it's held (its top edge at the origin).
- "BarWalnutSwatch0".."3": four little hidden squares, each in one of the walnut's four boards (BarWalnut0..3: chocolate cathedral figure, a
  darker straight-grained one, a warmer one with a pale streak of sapwood, a cooler wavy one), for the game to give each place's drawer
  its own.
- "BarCondTray", "BarShoyu", "BarShichimi", "BarWasabi", "BarWasabiSpoon", "BarWasabiDab": what each two places share (item 1967, the owner's 「增加芥末選項，並優化美感…很少有用掛的」;
  they hung on a shelf, items 334 and 1870): a little lacquer tray, black with a vermilion floor, stood on the rail between them, and on it three
  things nobody takes for one another: a white pitcher of soy sauce with its spout, handle and lid, indigo waves round it (醤油); a gourd of seven spice in
  vermilion lacquer, its name in gold, a wooden stopper hinged at its back (七味); a small open pot heaped with grated wasabi (山葵), a bamboo spoon
  stood in it. The pitcher, the gourd and the spoon are pieces of their own, taken up by the customers; the dab's what the spoon takes, and what's
  let down in their soy.

Each piece stands at its own origin (on y = 0, its middle over the origin; the chopstick and the rest lie along x). Low in triangles.

Run:
    blender -b --factory-startup --python blender/barsetting.py -- <project path> [preview.png]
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


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


# =====================================================================
# The pictures
# =====================================================================
def sometsuke(N=256):
    """the soy dish's default picture (the game gives each place a plate's design instead): white glaze, a cobalt ring inside the rim and a
    little fish in the well"""
    u, v = grid01(N)
    x, y = (u - 0.5) * 2, (v - 0.5) * 2
    r = np.sqrt(x * x + y * y)
    col = np.broadcast_to(np.array((0.95, 0.95, 0.93), np.float32), (N, N, 3)).copy()
    blue = np.array((0.16, 0.24, 0.55), np.float32)
    ring = smooth(0.035, 0.0, np.abs(r - 0.78)) + smooth(0.02, 0.0, np.abs(r - 0.7)) * 0.7
    fish = smooth(0.06, 0.0, np.abs(((x + 0.05) / 0.32) ** 2 + (y / 0.15) ** 2 - 1)) + smooth(0.05, 0.0, np.abs(x - 0.32) + np.abs(y) * 1.6 - 0.12) * (x > 0.25)
    m = np.clip(ring + fish, 0, 1)
    return mix(col, blue, m * 0.9)


def lacquer(W=32, H=256):
    """the chopstick's lacquer along it (v from its top to its tip): black over the top third, a fine gold band, then a deep red-brown"""
    v = (np.arange(H, dtype=np.float32) + 0.5) / H
    col = np.zeros((H, W, 3), np.float32)
    black = np.array((0.07, 0.05, 0.045), np.float32)
    red = np.array((0.36, 0.12, 0.08), np.float32)
    gold = np.array((0.78, 0.6, 0.28), np.float32)
    for j in range(H):
        t = v[j]
        c = black if t < 0.33 else red
        if 0.33 <= t < 0.345 or 0.355 <= t < 0.362:
            c = gold
        col[j, :, :] = c
    # (a faint sheen streak along it)
    col *= (0.92 + 0.12 * np.sin(np.linspace(0, math.pi, W, dtype=np.float32)))[None, :, None]
    return col


WALNUTS = (
    # (its two browns (the board's streaks wander between them); how far the pith was below the face (0: quartered, straight stripes), how
    # much the log tapered (how tall the arches), how many rings across, how much darker the late wood, a pale streak of sapwood, a dark
    # mineral streak)
    # (a lighter walnut than it was, oiled, warm (the owner's: a little brighter): its browns a quarter or so up on what they were)
    dict(base=(0.5, 0.335, 0.215), alt=(0.43, 0.29, 0.2), d=0.14, taper=0.24, rings=34, late=0.3, sap=0.0, streak=0.0),
    dict(base=(0.42, 0.28, 0.185), alt=(0.37, 0.25, 0.18), d=0.0, taper=0.0, rings=44, late=0.28, sap=0.0, streak=0.0),
    dict(base=(0.53, 0.36, 0.225), alt=(0.47, 0.32, 0.21), d=0.09, taper=0.3, rings=28, late=0.28, sap=1.0, streak=0.0),
    dict(base=(0.47, 0.32, 0.215), alt=(0.41, 0.28, 0.205), d=0.2, taper=0.17, rings=38, late=0.27, sap=0.0, streak=1.0),
)


# (how strongly the rings' late wood shows, over each board's own: half, the owner finding the grain too heavy)
GRAIN = 0.5


def walnut(variant=0, N=512):
    """a board of walnut, its grain along u, drawn as the wood is: the growth rings where the face cuts them, long narrow arches up the
    board where it's flat-sawn (the log's taper: each arch's peak toward +u), straight stripes where it's quartered; each ring's late wood
    a little darker, soft-edged, the rings' spacing uneven; the colour drifting in long streaks along the grain between two browns; the
    open pores as fine dark flecks drawn out along it, and a silky sheen of fibre; in one a pale streak of sapwood along an edge, in
    another a dark mineral streak"""
    w = WALNUTS[variant]
    seed(31 + variant * 7)
    u, v = grid01(N)
    wob = fbm(N, 2, 3, 4) - 0.5
    # (the grain wandering as a tree's does: long slow bends along the board, and finer ripples on them)
    bend = (fbm(N, 1, 3, 4) - 0.5) * 0.09 + (fbm(N, 3, 9, 3) - 0.5) * 0.018
    vv = v + bend
    # (the rings: the distance from the pith, the pith wandering a little under the board, less the taper along it)
    vc = 0.5 + 0.16 * np.sin(2 * math.pi * (u * 0.45 + 0.21 * variant)) + wob * 0.07
    if w["d"] > 0:
        ring = (np.sqrt((vv - vc) ** 2 + w["d"] ** 2) - w["taper"] * u) * w["rings"]
    else:
        ring = (vv + wob * 0.05 + 0.012 * np.sin(2 * math.pi * u)) * w["rings"]
    # (rings unevenly wide: good years and lean ones, a run of narrow ones here and there)
    ring = ring + (fbm(N, 2, 7, 3) - 0.5) * 1.6 + np.sin(ring * 0.37 + wob * 3) * 0.35
    ph = ring - np.floor(ring)
    # (each ring: the early wood pale and open, darkening through the year to a sharp edge where the next year starts)
    # (its edge eased, not a hard line: the owner found the grain heavy, each ring a sharp dark stroke)
    late = smooth(0.35, 0.9, ph) ** 1.6 * (1 - smooth(0.82, 1.0, ph))
    # (each ring's late wood its own depth: a hard year's darker)
    seed(41 + variant)
    late = late * (0.78 + 0.35 * vnoise(N, 2, 16))
    # (the colour drifting along the grain: long streaks across, between the board's two browns)
    seed(53 + variant)
    drift = smooth(0.25, 0.75, vnoise(N, 2, 9) * 0.65 + vnoise(N, 3, 23) * 0.35)
    col = mix(np.array(w["base"], np.float32), np.array(w["alt"], np.float32), drift)
    # (the late wood only a shade darker: the grain soft, as oiled walnut's is (the owner's: lighter, more natural))
    col = col * (1 - late * w["late"] * GRAIN)[..., None]
    # (the pores: fine dark flecks, long along the grain, a few more in the late wood)
    seed(77 + variant)
    pore = vnoise(N, 12, 190) * vnoise(N, 40, 270)
    flecks = smooth(0.36, 0.56, pore) * (0.6 + 0.4 * late)
    col = col * (1 - flecks * 0.15)[..., None]
    # (and a silky sheen of fibre along it, with walnut's cool grey-violet in the darkest streaks)
    fibre = vnoise(N, 5, 310)
    col = col * (0.96 + 0.08 * fibre)[..., None]
    cool = np.array((0.3, 0.24, 0.24), np.float32)
    col = mix(col, cool, (late * (1 - drift) * 0.08).astype(np.float32))
    if w["sap"]:
        # (the sapwood: a creamy streak along one edge, its border soft and wandering)
        edge = 0.14 + 0.035 * np.sin(2 * math.pi * u * 1.3) + wob * 0.05
        sap = smooth(edge + 0.012, edge - 0.025, v)
        cream = np.array((0.64, 0.5, 0.36), np.float32) * (0.94 + 0.1 * fibre)[..., None]
        col = mix(col, cream * (1 - late * 0.12)[..., None], sap * 0.9)
    if w["streak"]:
        # (a dark mineral streak along the grain, fading in and out)
        line = smooth(0.03, 0.0, np.abs(v - (0.68 + 0.02 * np.sin(2 * math.pi * u)) - wob * 0.03)) * smooth(0.1, 0.4, u) * smooth(0.95, 0.7, u)
        col = col * (1 - line * 0.2)[..., None]
    return np.clip(col, 0, 1)


DRAWER_WALNUTS = (
    # (the drawers' and their cases' walnut as it was before it was brightened (the owner's: the drawer as the old one, a little lighter and
    # more natural; the tissue box in it the new): its browns a shade lighter than they were, the same four boards)
    dict(base=(0.4, 0.26, 0.17), alt=(0.335, 0.22, 0.162), d=0.14, taper=0.24, rings=36, late=0.2, sap=0.0, streak=0.0),
    dict(base=(0.31, 0.2, 0.135), alt=(0.27, 0.178, 0.14), d=0.0, taper=0.0, rings=48, late=0.2, sap=0.0, streak=0.0),
    dict(base=(0.44, 0.29, 0.178), alt=(0.4, 0.265, 0.172), d=0.09, taper=0.3, rings=30, late=0.18, sap=1.0, streak=0.0),
    dict(base=(0.37, 0.25, 0.19), alt=(0.315, 0.222, 0.19), d=0.2, taper=0.17, rings=40, late=0.17, sap=0.0, streak=1.0),
)


def drawer_walnut(variant=0, N=512):
    """the drawers' walnut, drawn as it was (walnut() before it was brightened): the rings' late wood soft, the colour drifting along the
    grain; made a little more natural: the grain bending slowly along the board as a tree's does, its late wood and pores a little fainter"""
    w = DRAWER_WALNUTS[variant]
    seed(31 + variant * 7)
    u, v = grid01(N)
    wob = fbm(N, 2, 3, 4) - 0.5
    bend = (fbm(N, 1, 3, 4) - 0.5) * 0.07 + (fbm(N, 3, 9, 3) - 0.5) * 0.012
    vv = v + bend
    vc = 0.5 + 0.16 * np.sin(2 * math.pi * (u * 0.45 + 0.21 * variant)) + wob * 0.07
    if w["d"] > 0:
        ring = (np.sqrt((vv - vc) ** 2 + w["d"] ** 2) - w["taper"] * u) * w["rings"]
    else:
        ring = (vv + wob * 0.05 + 0.012 * np.sin(2 * math.pi * u)) * w["rings"]
    ring = ring + (fbm(N, 2, 7, 3) - 0.5) * 1.6
    ph = ring - np.floor(ring)
    late = smooth(0.5, 0.78, ph) * (1 - smooth(0.86, 1.0, ph))
    seed(53 + variant)
    drift = smooth(0.25, 0.75, vnoise(N, 2, 9) * 0.65 + vnoise(N, 3, 23) * 0.35)
    col = mix(np.array(w["base"], np.float32), np.array(w["alt"], np.float32), drift)
    col = col * (1 - late * w["late"] * 0.75)[..., None]
    seed(77 + variant)
    pore = vnoise(N, 12, 190) * vnoise(N, 40, 270)
    flecks = smooth(0.36, 0.56, pore) * (0.6 + 0.4 * late)
    col = col * (1 - flecks * 0.2)[..., None]
    fibre = vnoise(N, 5, 310)
    col = col * (0.96 + 0.08 * fibre)[..., None]
    if w["sap"]:
        edge = 0.14 + 0.035 * np.sin(2 * math.pi * u * 1.3) + wob * 0.05
        sap = smooth(edge + 0.012, edge - 0.025, v)
        cream = np.array((0.64, 0.5, 0.36), np.float32) * (0.94 + 0.1 * fibre)[..., None]
        col = mix(col, cream * (1 - late * 0.12)[..., None], sap * 0.9)
    if w["streak"]:
        line = smooth(0.03, 0.0, np.abs(v - (0.68 + 0.02 * np.sin(2 * math.pi * u)) - wob * 0.03)) * smooth(0.1, 0.4, u) * smooth(0.95, 0.7, u)
        col = col * (1 - line * 0.25)[..., None]
    return np.clip(col, 0, 1)


def glaze(N=64):
    """the rest's indigo glaze, a little paler where it pools thin"""
    seed(4)
    n = fbm(N, 4, 4, 3)
    return mix((0.13, 0.2, 0.42), (0.28, 0.38, 0.62), n * 0.6)


# =====================================================================
# Meshes
# =====================================================================
def mesh_obj(name, bm, smooth_shade=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for f in o.data.polygons:
        f.use_smooth = smooth_shade
    return o


def soy_dish(name, segs=16):
    """turned on the wheel: the profile (radius, height) from the middle of its underside out round the foot, up the outside, over the rim and
    back in across the well; its picture laid flat from above (u, v from x, z over its 9 cm)"""
    # (eight points, sixteen round (the owner's low-poly rule: it was eleven, twenty-four round, 600 triangles a place); the foot, the wall, the rim, the well)
    prof = [(0.0245, 0.002), (0.0295, 0.0), (0.0315, 0.005), (0.0442, 0.0165), (0.0452, 0.0188), (0.0405, 0.0158), (0.031, 0.0092), (0.016, 0.0066)]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = []
    for (r, y) in prof:
        rings.append([bm.verts.new(P(r * math.cos(2 * math.pi * j / segs), y, r * math.sin(2 * math.pi * j / segs))) if r > 1e-6 else None
                      for j in range(segs)])
    centre = {}
    for i, (r, y) in enumerate(prof):
        if r <= 1e-6:
            centre[i] = bm.verts.new(P(0, y, 0))
    D = 0.09

    def uv_of(co):
        return (co.x / D + 0.5, -co.y / D + 0.5)
    for i in range(len(prof) - 1):
        for j in range(segs):
            j2 = (j + 1) % segs
            a = rings[i][j] or centre[i]
            b = rings[i][j2] or centre[i]
            c = rings[i + 1][j2] or centre[i + 1]
            d = rings[i + 1][j] or centre[i + 1]
            vs = [a, b, c, d]
            uniq = []
            for vv in vs:
                if vv not in uniq:
                    uniq.append(vv)
            if len(uniq) < 3:
                continue
            f = bm.faces.new(uniq)
            for lp in f.loops:
                lp[uvl].uv = uv_of(lp.vert.co)
    # (its underside's middle and its well's floor closed flat across the rings next to the axis, laddered on export: they were fans of
    # triangles into a point at the middle, 24 of them (the owner's low-poly rule))
    for ring in (rings[0], rings[-1]):
        if ring[0] is None:
            continue
        f = bm.faces.new(ring)
        for lp in f.loops:
            lp[uvl].uv = uv_of(lp.vert.co)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm)


def chopstick(name, L=0.22, w0=0.0068, r1=0.0016, segs=6):
    """one chopstick along +x from its top (x 0) to its tip (x L): square at the top, its corners easing round as it tapers to a fine tip"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    n = 4
    loops = []
    for k in range(n + 1):
        t = k / n
        x = t * L
        # (from a square (half-width w0/2) to a circle (r1) by the tip)
        hw = w0 / 2 * (1 - t) + r1 * t
        sq = 1 - t ** 0.7
        ring = []
        for j in range(segs):
            a = 2 * math.pi * (j + 0.5) / segs
            cx, cz = math.cos(a), math.sin(a)
            # (a square's point in that direction, eased toward the circle)
            m = max(abs(cx), abs(cz))
            px, pz = cx / m * sq + cx * (1 - sq), cz / m * sq + cz * (1 - sq)
            ring.append(bm.verts.new(P(x, hw * pz + hw, hw * px)))
        loops.append(ring)
    for k in range(n):
        for j in range(segs):
            j2 = (j + 1) % segs
            f = bm.faces.new((loops[k][j], loops[k][j2], loops[k + 1][j2], loops[k + 1][j]))
            for lp, (kk, jj) in zip(f.loops, ((k, j), (k, j + 1), (k + 1, j + 1), (k + 1, j))):
                lp[uvl].uv = (jj / segs, kk / n)
    for ring, rev in ((loops[0], True), (loops[-1], False)):
        f = bm.faces.new(list(reversed(ring)) if rev else ring)
        for lp in f.loops:
            lp[uvl].uv = (0.5, 0.0 if rev else 1.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm)


def hashioki(name, L=0.045, r0=0.0062, rw=0.0044, segs=10, n=6):
    """a pillow of porcelain along x, drawn in at its waist, its underside flattened to sit"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    loops = []
    for k in range(n + 1):
        t = k / n
        x = (t - 0.5) * L
        r = rw + (r0 - rw) * (2 * t - 1) ** 2
        ring = []
        for j in range(segs):
            a = 2 * math.pi * j / segs
            y, z = math.sin(a) * r, math.cos(a) * r
            y = max(y, -r * 0.55)
            ring.append(bm.verts.new(P(x, y + r * 0.55, z)))
        loops.append(ring)
    for k in range(n):
        for j in range(segs):
            j2 = (j + 1) % segs
            f = bm.faces.new((loops[k][j], loops[k][j2], loops[k + 1][j2], loops[k + 1][j]))
            for lp, (kk, jj) in zip(f.loops, ((k, j), (k, j + 1), (k + 1, j + 1), (k + 1, j))):
                lp[uvl].uv = (jj / segs, kk / n)
    for ring, rev in ((loops[0], True), (loops[-1], False)):
        f = bm.faces.new(list(reversed(ring)) if rev else ring)
        for lp in f.loops:
            lp[uvl].uv = (0.5, 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm)


def tissue_case(name, W=0.24, H=0.075, D=0.12, r=0.008):
    """the case, made as a joiner would (the owner's: it was a plain rounded block): a body with its corners rounded, and a lid board laid on
    it, a fine shadow line of a seam between them, the lid's edges chamfered; through the lid a long slot with rounded ends, its sides
    going down into the box. Its grain along it"""
    LT = min(0.009, H * 0.15)          # the lid's thickness
    SW, SD = W * 0.56, 0.016           # the slot: long, narrow
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(0, (H - LT) / 2, 0))
    body = bpy.context.view_layer.objects.active
    body.scale = (W, D, H - LT - 0.0012)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    mod = body.modifiers.new("round", "BEVEL")
    mod.width = r
    mod.segments = 1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    # (the seam's shadow: the body's top a hair under the lid, and the lid a hair in from its edges)
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(0, H - LT / 2, 0))
    lid = bpy.context.view_layer.objects.active
    lid.scale = (W - 0.002, D - 0.002, LT)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    mod = lid.modifiers.new("chamfer", "BEVEL")
    mod.width = 0.0022
    mod.segments = 1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    # (the slot: a stadium cut down through the lid and on into the box)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=SD / 2, depth=0.05, location=P(0, H, 0))
    cut = bpy.context.view_layer.objects.active
    cut.scale = ((SW + SD) / SD, 1.0, 1.0)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    # (squared off into a stadium: its middle part's sides flattened)
    for vtx in cut.data.vertices:
        if abs(vtx.co.x) < SW / 2:
            vtx.co.y = math.copysign(SD / 2, vtx.co.y) if abs(vtx.co.y) > 1e-6 else vtx.co.y
    for target in (lid, body):
        b = target.modifiers.new("slot", "BOOLEAN")
        b.operation = "DIFFERENCE"
        b.solver = "EXACT"
        b.object = cut
        bpy.context.view_layer.objects.active = target
        bpy.ops.object.modifier_apply(modifier=b.name)
    bpy.data.objects.remove(cut, do_unlink=True)
    # (the faces the slot was cut through, left as one face round a hole each: cut into triangles evenly here, not fanned from one corner on
    # export)
    for target in (lid, body):
        tb = bmesh.new()
        tb.from_mesh(target.data)
        bmesh.ops.triangulate(tb, faces=[f for f in tb.faces if len(f.verts) > 4], quad_method="BEAUTY", ngon_method="BEAUTY")
        tb.to_mesh(target.data)
        tb.free()
    o = joined(name, [body, lid])
    o.name = name
    # (its picture laid along it: u along x, v round it, at one scale)
    me = o.data
    uvl = me.uv_layers.new(name="UVMap") if not me.uv_layers else me.uv_layers[0]
    for poly in me.polygons:
        nrm = poly.normal
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            if abs(nrm.z) > 0.6:
                uvl.data[li].uv = (co.x / 0.3 + 0.5, co.y / 0.3 + 0.5)
            elif abs(nrm.y) > 0.6:
                uvl.data[li].uv = (co.x / 0.3 + 0.5, co.z / 0.3)
            else:
                uvl.data[li].uv = (co.y / 0.3 + 0.5, co.z / 0.3)
    # (smooth round its rounded corners and edges, flat across its faces: smoothed all over, the long triangles of the lid's top round the
    # slot shaded in broad streaks)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return o


def tissue_sheet(name, h=0.045, fan=0.05, y0=0.075):
    """the tissue pulled up out of the slot: a soft sheet, its foot in the slot, its top fanned and folded over (`h` how far up it stands)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    nu, nv = 5, 4
    vs = []
    for j in range(nv + 1):
        t = j / nv
        row = []
        for i in range(nu + 1):
            s = i / nu - 0.5
            w = 0.05 + fan * t
            x = s * w * 2
            y = y0 + t * h - (s * 2) ** 2 * 0.012 * t * h / 0.045
            z = 0.012 * math.sin(math.pi * t) * (1 - abs(s)) - 0.008 * t * t + 0.004 * math.sin(s * 6 + t * 3)
            row.append(bm.verts.new(P(x, y, z)))
        vs.append(row)
    for j in range(nv):
        for i in range(nu):
            f = bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uvl].uv = (ii / nu, jj / nv)
    return mesh_obj(name, bm)


def board(name, x0, x1, y0, y1, z0, z1, ease=0.0015):
    """a piece of wood between those bounds, its edges eased a little, its picture laid on each face at one scale (grain along x)"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.scale = (x1 - x0, z1 - z0, y1 - y0)
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=True)
    if ease:
        mod = o.modifiers.new("ease", "BEVEL")
        mod.width = ease
        mod.segments = 1
        bpy.ops.object.modifier_apply(modifier=mod.name)
    me = o.data
    uvl = me.uv_layers.new(name="UVMap") if not me.uv_layers else me.uv_layers[0]
    for poly in me.polygons:
        nrm = poly.normal
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            if abs(nrm.z) > 0.6:
                uvl.data[li].uv = (co.x / 0.3 + 0.5, co.y / 0.3 + 0.5)
            elif abs(nrm.y) > 0.6:
                uvl.data[li].uv = (co.x / 0.3 + 0.5, co.z / 0.3)
            else:
                uvl.data[li].uv = (co.y / 0.3 + 0.5, co.z / 0.3)
    for f in me.polygons:
        f.use_smooth = False
    return o


def joined(name, objs):
    """several pieces made one mesh (one material: one draw)"""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.data.name = name
    return o


# (each place's drawer: its case's outside, the drawer's front and box, in the game's frame from the middle of the case's front edge along the
# top's underside: x across, y up (all below 0), z back toward the cook)
DW, DH, DD, DT = 0.17, 0.125, 0.26, 0.012


def drawer_case(name):
    """the case: a top just under the counter's, a bottom, two sides and a back, open at the front"""
    x, y0 = DW / 2, -DH
    # (as it was first made (the owner's: the drawer the old one): its boards' edges not eased)
    return joined(name, [board(f"{name}Top", -x, x, -DT, 0, 0, DD), board(f"{name}Bottom", -x, x, y0, y0 + DT, 0, DD),
                         board(f"{name}L", -x, -x + DT, y0 + DT, -DT, 0, DD), board(f"{name}R", x - DT, x, y0 + DT, -DT, 0, DD),
                         board(f"{name}Back", -x + DT, x - DT, y0 + DT, -DT, DD - DT, DD)])


def drawer_body(name):
    """the drawer: its front (2 mm proud of the case), and the box behind it: a bottom, two sides, a back (the owner's: the drawer as it was
    first made, one plain board for its front; for a while a frame with a raised field in it)"""
    fy0, fy1 = -DH + 0.014, -0.014
    by0 = -DH + DT + 0.002
    fx = DW / 2 - DT - 0.002
    ix = fx - 0.008
    return joined(name, [board(f"{name}Front", -fx, fx, fy0, fy1, -0.002, 0.014, ease=0.002),
                         board(f"{name}Bottom", -ix - 0.006, ix + 0.006, by0, by0 + 0.006, 0.014, 0.236, ease=0),
                         board(f"{name}L", -ix - 0.006, -ix, by0, -0.035, 0.014, 0.236, ease=0),
                         board(f"{name}R", ix, ix + 0.006, by0, -0.035, 0.014, 0.236, ease=0),
                         board(f"{name}Back", -ix, ix, by0, -0.035, 0.23, 0.236, ease=0)])


def drawer_pull(name, segs=10, h=DH):
    """a little brass bar pull on two posts, across the front's middle"""
    cy, z = -h / 2, -0.002
    bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=0.0042, depth=0.056, location=P(0, cy, z - 0.013), rotation=(0, math.pi / 2, 0))
    bar = bpy.context.view_layer.objects.active
    posts = []
    for sx in (-0.021, 0.021):
        bpy.ops.mesh.primitive_cylinder_add(vertices=segs, radius=0.003, depth=0.013, location=P(sx, cy, z - 0.0065), rotation=(math.pi / 2, 0, 0))
        posts.append(bpy.context.view_layer.objects.active)
    o = joined(name, [bar] + posts)
    for f in o.data.polygons:
        f.use_smooth = True
    return o


# (item 1966: the shallow drawer for a menu and a phone, a menu lying in it head to the back: across, down, back, a board's thickness; to the other side of the place from the tissues'
# drawer, out past the customer sat there, not into them)
TW, TH, TD, TT = 0.186, 0.042, 0.262, 0.007


def tray_case(name):
    """its case: two sides, a bottom and a back, the counter's own underside its top"""
    x = TW / 2
    return joined(name, [board(f"{name}Bottom", -x, x, -TH, -TH + TT, 0, TD, ease=0), board(f"{name}L", -x, -x + TT, -TH + TT, 0, 0, TD, ease=0),
                         board(f"{name}R", x - TT, x, -TH + TT, 0, 0, TD, ease=0), board(f"{name}Back", -x + TT, x - TT, -TH + TT, 0, TD - TT, TD, ease=0)])


def tray_body(name):
    """the drawer in it: its front 2 mm proud of the case, a floor, two low sides, a back"""
    fx, by = TW / 2 - TT - 0.002, -TH + TT + 0.002
    ix = fx - 0.005
    return joined(name, [board(f"{name}Front", -fx, fx, -TH + TT + 0.0015, -0.003, -0.002, 0.011, ease=0.0015),
                         board(f"{name}Floor", -fx + 0.001, fx - 0.001, by, by + 0.004, 0.011, TD - 0.016, ease=0),
                         board(f"{name}L", -fx + 0.001, -ix, by + 0.004, -0.012, 0.011, TD - 0.016, ease=0),
                         board(f"{name}R", ix, fx - 0.001, by + 0.004, -0.012, 0.011, TD - 0.016, ease=0),
                         board(f"{name}Back", -ix, ix, by + 0.004, -0.012, TD - 0.021, TD - 0.016, ease=0)])


def tray_felt(name):
    """the felt on its floor, half a millimetre over the wood"""
    ix, y = TW / 2 - TT - 0.009, -TH + TT + 0.0065
    bm = bmesh.new()
    vs = [bm.verts.new(P(x, y, z)) for (x, z) in ((-ix, 0.013), (ix, 0.013), (ix, TD - 0.023), (-ix, TD - 0.023))]
    bm.faces.new(list(reversed(vs)))
    return mesh_obj(name, bm, smooth_shade=False)


def tissue_pull(name):
    """a tissue as it's pulled out: a soft sheet hanging from where it's held (its top edge's middle at the origin), its corners falling
    away, a crease or two down it"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    nu, nv = 6, 7
    W, H = 0.14, 0.17
    vs = []
    for j in range(nv + 1):
        t = j / nv
        row = []
        for i in range(nu + 1):
            s_ = i / nu - 0.5
            # (narrower where it's held, spreading below; folds across; its lower corners curling back)
            w = W * (0.35 + 0.65 * min(1.0, t * 1.6))
            x = s_ * w
            y = -t * H + 0.01 * math.sin(s_ * 9 + t * 2) * t
            z = 0.012 * math.sin(math.pi * s_ * 2 + t * 4) * t + 0.02 * t * t * abs(s_) * 2 - 0.008 * t
            row.append(bm.verts.new(P(x, y, z)))
        vs.append(row)
    for j in range(nv):
        for i in range(nu):
            f = bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uvl].uv = (ii / nu, jj / nv)
    return mesh_obj(name, bm)


def lathe(name, prof, segs=24, v_of=None):
    """turned: the profile (radius, height) round the y axis, from the middle of its underside out and up; its picture wrapped round it (u
    the way round, v from v_of(height), else its height over the profile's)"""
    # (a profile starting or ending on the axis: that point left out and the ring beside it closed flat instead, laddered on export; never a
    # fan of triangles into the middle)
    shut = [prof[0][0] <= 1e-6, prof[-1][0] <= 1e-6]
    prof = prof[1 if shut[0] else 0: len(prof) - (1 if shut[1] else 0)]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    top = max(y for _, y in prof) or 1.0
    rings = []
    for (r, y) in prof:
        rings.append([bm.verts.new(P(r * math.cos(2 * math.pi * j / segs), y, r * math.sin(2 * math.pi * j / segs))) if r > 1e-6 else None
                      for j in range(segs)])
    centre = {i: bm.verts.new(P(0, y, 0)) for i, (r, y) in enumerate(prof) if r <= 1e-6}
    for i in range(len(prof) - 1):
        for j in range(segs):
            j2 = (j + 1) % segs
            a = rings[i][j] or centre[i]
            b = rings[i][j2] or centre[i]
            c = rings[i + 1][j2] or centre[i + 1]
            d = rings[i + 1][j] or centre[i + 1]
            uniq = []
            for vv in (a, b, c, d):
                if vv not in uniq:
                    uniq.append(vv)
            if len(uniq) < 3:
                continue
            f = bm.faces.new(uniq)
            for lp in f.loops:
                co = lp.vert.co
                ang = (math.atan2(-co.y, co.x) / (2 * math.pi)) % 1.0
                lp[uvl].uv = (ang, v_of(co.z) if v_of else co.z / top)
    for ring, on in ((rings[0], shut[0]), (rings[-1], shut[1])):
        if not on:
            continue
        f = bm.faces.new(ring)
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = ((math.atan2(-co.y, co.x) / (2 * math.pi)) % 1.0, v_of(co.z) if v_of else co.z / top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm)


def tube(name, a, b, r0, r1, segs=10):
    """a tapered tube from a to b (the game's frame), its ends closed"""
    a, b = Vector(a), Vector(b)
    ax = (b - a).normalized()
    side = ax.cross(Vector((0, 1, 0)))
    if side.length < 1e-4:
        side = ax.cross(Vector((1, 0, 0)))
    side.normalize()
    up = side.cross(ax).normalized()
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = []
    for t, r in ((0.0, r0), (1.0, r1)):
        c = a.lerp(b, t)
        rings.append([bm.verts.new(P(*(c + side * (r * math.cos(2 * math.pi * j / segs)) + up * (r * math.sin(2 * math.pi * j / segs)))))
                      for j in range(segs)])
    for j in range(segs):
        j2 = (j + 1) % segs
        f = bm.faces.new((rings[0][j], rings[0][j2], rings[1][j2], rings[1][j]))
        for lp in f.loops:
            lp[uvl].uv = (0.5, 0.97)
    for ring, rev in ((rings[0], True), (rings[1], False)):
        f = bm.faces.new(list(reversed(ring)) if rev else ring)
        for lp in f.loops:
            lp[uvl].uv = (0.5, 0.97)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm)


def seigaiha(x, y, line=0.05):
    """the blue waves (青海波), as lines: rows of fans, each of nested arcs, the rows half a fan apart and each lower row in front of the
    one above; x, y in fans (a fan's radius 1, rows half a radius apart, y up). How strongly each point is on a line, 0..1"""
    best = np.full(x.shape, 9.0, np.float32)
    base = np.floor(y * 2)
    # (the rows whose fans can reach here: the lowest last, as it's in front)
    for k in (0, 1, 2):
        j = base - k
        off = np.mod(j, 2)
        cx = np.round((x - off) / 2) * 2 + off
        cy = j * 0.5
        d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
        mine = (d < 1.0) & (y >= cy - 0.02)
        best = np.where(mine, d, best)
    rings = np.zeros(x.shape, np.float32)
    for r in (0.28, 0.52, 0.76, 0.98):
        rings = np.maximum(rings, smooth(line, 0.0, np.abs(best - r)))
    return rings * (best < 1.5)


# the condiments' one picture (items 1870, 1967), a corner of it each: (u0, v0, u1, v1) of 1024 by 512
COND_W, COND_H = 1024, 512
COND_UV = {k: (a / COND_W, b / COND_H, c / COND_W, d / COND_H) for k, (a, b, c, d) in {
    "soy": (0, 0, 512, 320), "gourd": (512, 0, 880, 320), "holes": (892, 0, 1020, 128), "mound": (892, 140, 1020, 268), "bamboo": (892, 276, 1020, 320),
    "pot": (0, 332, 432, 500), "wood": (444, 332, 636, 428), "trayout": (648, 332, 828, 428), "trayin": (840, 332, 1020, 500),
    "indigo": (444, 440, 500, 500), "cream": (512, 440, 568, 500), "cord": (580, 440, 700, 500)}.items()}


def brush_words(text, w, h, tall):
    """`text` in the brush font, one line in the middle of a w by h picture, `tall` of its height: how much of each pixel is ink"""
    font = bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "YujiBoku-Regular.ttf"), check_existing=True)
    cu = bpy.data.curves.new("CondWords", "FONT")
    cu.body, cu.font, cu.resolution_u = text, font, 6
    o = bpy.data.objects.new("CondWords", cu)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = o.to_mesh()
    me.calc_loop_triangles()
    pts = np.array([v.co[:2] for v in me.vertices], np.float32)
    tri = [tuple(t.vertices) for t in me.loop_triangles]
    lo, hi = pts.min(0), pts.max(0)
    SS = 4
    W, H = w * SS, h * SS
    k = min(H * tall / (hi[1] - lo[1]), W * 0.86 / (hi[0] - lo[0]))
    pts = (pts - (lo + hi) / 2) * k + np.array((W / 2, H / 2), np.float32)
    out = np.zeros((H, W), np.float32)
    for ia, ib, ic in tri:
        A, B, C = pts[ia], pts[ib], pts[ic]
        x0, x1 = max(0, int(min(A[0], B[0], C[0]))), min(W, int(max(A[0], B[0], C[0])) + 2)
        y0, y1 = max(0, int(min(A[1], B[1], C[1]))), min(H, int(max(A[1], B[1], C[1])) + 2)
        den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
        if x1 <= x0 or y1 <= y0 or abs(den) < 1e-6:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        l0 = ((B[1] - C[1]) * (gx - C[0]) + (C[0] - B[0]) * (gy - C[1])) / den
        l1 = ((C[1] - A[1]) * (gx - C[0]) + (A[0] - C[0]) * (gy - C[1])) / den
        out[y0:y1, x0:x1] = np.maximum(out[y0:y1, x0:x1], ((l0 >= -1e-3) & (l1 >= -1e-3) & (l0 + l1 <= 1.001)).astype(np.float32))
    o.to_mesh_clear()
    bpy.data.objects.remove(o, do_unlink=True)
    return out.reshape(h, SS, w, SS).mean((1, 3))


def stacked(text, w, h, tall):
    """`text` down a tall label, a letter under a letter, as it's read off a shop's jars: how much of each pixel is ink"""
    n, out = len(text), np.zeros((h, w), np.float32)
    for i, c in enumerate(text):
        y1, y0 = h - i * h // n, h - (i + 1) * h // n
        out[y0:y1] = brush_words(c, w, y1 - y0, tall)
    return out


def cond_picture():
    """the condiments' picture: the soy pitcher's white porcelain, indigo waves round its foot, 「醤油」 on a framed label to the places and to the kitchen; the
    gourd's vermilion lacquer, 「七味」 in gold; the wasabi pot's cream glaze with its rim dipped in iron, 「山葵」; the grated wasabi; and the woods and the
    lacquer (`u` runs round each from its left as it faces the kitchen; read from outside it runs the other way, so the words are laid mirrored)"""
    img = np.full((COND_H, COND_W, 3), 0.5, np.float32)

    def put(key, paint):
        u0, v0, u1, v1 = COND_UV[key]
        x0, x1, y0, y1 = round(u0 * COND_W), round(u1 * COND_W), round(v0 * COND_H), round(v1 * COND_H)
        # (out over the gaps between one and the next, for the smaller sizes of it)
        g = 5
        X0, X1, Y0, Y1 = max(0, x0 - g), min(COND_W, x1 + g), max(0, y0 - g), min(COND_H, y1 + g)
        w, h = x1 - x0, y1 - y0
        c = paint(*np.meshgrid((np.arange(w, dtype=np.float32) + 0.5) / w, (np.arange(h, dtype=np.float32) + 0.5) / h), w, h)
        img[Y0:Y1, X0:X1] = c[np.clip(np.arange(Y0, Y1) - y0, 0, h - 1)][:, np.clip(np.arange(X0, X1) - x0, 0, w - 1)]

    def words(c, w, h, text, u, v, ww, hh, ink, down):
        """`text` on it, its middle at u, v, ww by hh of it"""
        lw, lh = round(w * ww), round(h * hh)
        k = (stacked(text, lw, lh, 0.9) if down else brush_words(text, lw, lh, 0.9))[:, ::-1]
        x0, y0 = round(w * u - lw / 2), round(h * v - lh / 2)
        m = np.zeros((h, w), np.float32)
        m[y0:y0 + lh, x0:x0 + lw] = k
        return mix(c, ink, m)

    def soy(u, v, w, h):
        c = np.broadcast_to(np.array((0.955, 0.95, 0.925), np.float32), (h, w, 3)).copy()
        ind = np.array((0.11, 0.19, 0.45), np.float32)
        lo, hi = 0.055, 0.335
        band = ((v > lo) & (v < hi)).astype(np.float32)
        m = seigaiha(u * 14, (v - lo) / (hi - lo) * 3.0, 0.08) * band
        for at in (lo - 0.014, hi + 0.014):
            m = np.maximum(m, smooth(0.0085, 0.004, np.abs(v - at)))
        c = mix(c, ind, np.clip(m, 0, 1) * 0.9)
        # (its neck, lid, spout and handle all indigo)
        c = mix(c, ind, smooth(0.665, 0.685, v))
        for lu in SOY_FACES:
            # (how far in from the label's edge, in its pixels: its paper, a fine line a little in from it)
            e = np.minimum((0.064 - np.abs(u - lu)) * w, (0.235 - np.abs(v - 0.345)) * h)
            c = mix(c, (0.975, 0.965, 0.93), smooth(-0.8, 0.8, e))
            c = mix(c, ind, smooth(1.8, 3.0, e) * smooth(5.6, 4.4, e) * 0.9)
            c = words(c, w, h, "醤油", lu, 0.345, 0.092, 0.40, (0.07, 0.08, 0.16), True)
        return c

    def gourd(u, v, w, h):
        seed(21)
        n = fbm(256, 5, 4, 3)
        n = n[np.arange(h) * 256 // h][:, np.arange(w) * 256 // w]
        c = mix((0.60, 0.075, 0.045), (0.76, 0.14, 0.075), n)
        gold = (0.93, 0.76, 0.37)
        # (a gold line round its foot and its shoulder, gold dust thrown up from the lower one)
        rnd = np.random.default_rng(9)
        dust = np.zeros((h, w), np.float32)
        for _ in range(150):
            x, y = rnd.integers(0, w), int(h * (0.045 + 0.16 * rnd.random() ** 2.2))
            dust[max(0, y - 1):y + 1, max(0, x - 1):x + 1] = 0.85
        c = mix(c, gold, dust)
        for at in (0.035, 0.75):
            c = mix(c, gold, smooth(0.011, 0.005, np.abs(v - at)))
        for lu in (0.25, 0.75):
            c = words(c, w, h, "七味", lu, 0.255, 0.155, 0.335, gold, True)
        return c

    def pot(u, v, w, h):
        seed(33)
        n = fbm(256, 6, 4, 3)
        n = n[np.arange(h) * 256 // h][:, np.arange(w) * 256 // w]
        c = mix((0.87, 0.83, 0.70), (0.95, 0.92, 0.82), n)
        # (its rim dipped in iron, run down a little here and there; its foot left bare clay)
        run = 0.86 + 0.035 * np.sin(u * 2 * np.pi * 7 + 1.3) + 0.03 * np.sin(u * 2 * np.pi * 3)
        c = mix(c, (0.30, 0.17, 0.09), smooth(-0.02, 0.03, v - run))
        c = mix(c, (0.62, 0.45, 0.30), smooth(0.13, 0.10, v))
        for lu in (0.25, 0.75):
            c = words(c, w, h, "山葵", lu, 0.5, 0.21, 0.46, (0.12, 0.09, 0.06), False)
        return c

    def mound(u, v, w, h):
        seed(44)
        n = fbm(128, 9, 9, 4)[np.arange(h) * 128 // h][:, np.arange(w) * 128 // w]
        c = mix((0.45, 0.61, 0.21), (0.74, 0.85, 0.44), np.clip((n - 0.25) * 1.9, 0, 1))
        rnd = np.random.default_rng(3)
        for _ in range(46):
            x, y = rnd.integers(1, w - 2), rnd.integers(1, h - 2)
            c[y:y + 2, x:x + 2] = (0.36, 0.52, 0.17) if rnd.random() < 0.5 else (0.86, 0.92, 0.62)
        return c

    def grain(u, v, base, alt, freq):
        return mix(base, alt, np.clip(0.5 + 0.35 * np.sin(v * freq + 2.4 * np.sin(u * 4.1)) + 0.18 * np.sin(v * freq * 2.7 + u * 6), 0, 1))

    def holes(u, v, w, h):
        x, y = (u - 0.5) * 2, (v - 0.5) * 2
        c = mix((0.52, 0.34, 0.18), (0.66, 0.46, 0.27), np.clip(0.5 + 0.4 * np.sin(x * 14), 0, 1))
        for hx, hy in [(0, 0)] + [(0.46 * math.cos(k * math.pi / 3), 0.46 * math.sin(k * math.pi / 3)) for k in range(6)]:
            c = mix(c, (0.08, 0.04, 0.03), smooth(0.15, 0.10, np.hypot(x - hx, y - hy)))
        return c

    def trayin(u, v, w, h):
        # (vermilion, worn a little lighter along the middle, darker in by the wall)
        e = np.minimum(np.minimum(u, 1 - u) * 2.87, np.minimum(v, 1 - v))
        c = mix((0.62, 0.10, 0.055), (0.74, 0.15, 0.08), smooth(0.02, 0.30, e))
        return mix(c, (0.36, 0.05, 0.03), smooth(0.075, 0.0, e) * 0.7)

    flat = lambda col: (lambda u, v, w, h: np.broadcast_to(np.array(col, np.float32), (h, w, 3)).copy())  # noqa: E731
    put("soy", soy)
    put("gourd", gourd)
    put("pot", pot)
    put("mound", mound)
    put("holes", holes)
    put("bamboo", lambda u, v, w, h: grain(v, u, (0.72, 0.56, 0.30), (0.86, 0.72, 0.44), 9))
    put("wood", lambda u, v, w, h: grain(u, v, (0.58, 0.39, 0.21), (0.72, 0.52, 0.31), 22))
    put("trayout", lambda u, v, w, h: mix((0.045, 0.032, 0.03), (0.13, 0.09, 0.08), smooth(0.55, 1.0, v)))
    put("trayin", trayin)
    put("indigo", flat((0.11, 0.19, 0.45)))
    put("cream", flat((0.90, 0.87, 0.76)))
    put("cord", lambda u, v, w, h: mix((0.10, 0.13, 0.26), (0.24, 0.29, 0.48), np.clip(0.5 + 0.5 * np.sin((u * 18 + v * 3) * 2 * np.pi), 0, 1)))
    return img


def into(key, u, v):
    """a point (0 to 1 each way) of one of the picture's corners, a hair in from its edge"""
    u0, v0, u1, v1 = COND_UV[key]
    e = 0.004
    return (u0 + e + (u1 - u0 - 2 * e) * u, v0 + e + (v1 - v0 - 2 * e) * v)


def in_corner(o, key):
    """an object's picture (laid out 0 to 1) moved into its corner of the shelf's"""
    for d in o.data.uv_layers[0].data:
        d.uv = into(key, min(1.0, max(0.0, d.uv.x)), min(1.0, max(0.0, d.uv.y)))
    return o


# where the pitcher's label is round it, a share of the way: to the places, and to the kitchen, as it's stood on the tray (its spout out to the tray's near corner on its own
# side, an eighth of a turn: guestbar/condiments' SOY_TURN)
SOY_FACES = (0.625, 0.125)
# (item 1967) the tray: half as long, half as deep, how high its wall, its floor, how round its corners, how thick its wall
TRAY = dict(hx=0.1075, hz=0.0375, h=0.0115, floor=0.0045, r=0.012, wall=0.0032)


def cond_tray(name, M, ps):
    """the tray (item 1967): a small lacquer one (長手盆), black, its floor vermilion, its corners round; its foot's middle at the origin, long along x"""
    T = TRAY

    def ring(bm, inset, y):
        hx, hz, r = T["hx"] - inset, T["hz"] - inset, max(0.002, T["r"] - inset)
        pts = []
        for q, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for k in range(4):
                a = math.pi / 2 * (q + k / 3)
                pts.append((sx * (hx - r) + r * math.cos(a), y, sz * (hz - r) + r * math.sin(a)))
        return [bm.verts.new(P(*p)) for p in pts]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    o0, o1 = ring(bm, 0.0022, 0.0), ring(bm, 0.0, T["h"])
    i1, i0 = ring(bm, T["wall"], T["h"]), ring(bm, T["wall"] + 0.0012, T["floor"])
    n = len(o0)
    for a, b, key, va, vb in ((o0, o1, "trayout", 0.0, 0.8), (o1, i1, "trayout", 0.85, 1.0), (i1, i0, "trayin", None, None)):
        for j in range(n):
            k = (j + 1) % n
            f = bm.faces.new((a[j], a[k], b[k], b[j]))
            for lp, (t, v) in zip(f.loops, ((j, va), (j + 1, va), (j + 1, vb), (j, vb))):
                co = lp.vert.co
                lp[uvl].uv = into(key, t / n, v) if va is not None else into(key, co.x / (2 * T["hx"]) + 0.5, -co.y / (2 * T["hz"]) + 0.5)
    f = bm.faces.new(i0)
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = into("trayin", co.x / (2 * T["hx"]) + 0.5, -co.y / (2 * T["hz"]) + 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj(f"{name}Body", bm, smooth_shade=False)
    # (nothing under it, so no way for the normals to be told from: its floor up)
    top = max(o.data.polygons, key=lambda pg: len(pg.vertices))
    if top.normal.z < 0:
        o.data.flip_normals()
    return [fin(o, M["cond"], ps)]


def bent(name, line, segs, key, uv=(0.5, 0.5)):
    """a round bar bent along `line` ((x, y, z, how thick) each), its ends closed; all of it the one colour, `uv` of `key`'s corner"""
    pts = [Vector(p[:3]) for p in line]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = []
    for i, p in enumerate(pts):
        way = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        side = Vector((1, 0, 0)) if abs(way.x) < 0.9 else Vector((0, 1, 0))
        side = (side - way * side.dot(way)).normalized()
        up = way.cross(side)
        rings.append([bm.verts.new(P(*(p + side * (line[i][3] * math.cos(2 * math.pi * j / segs)) + up * (line[i][3] * math.sin(2 * math.pi * j / segs)))))
                      for j in range(segs)])
    faces = [(rings[i][j], rings[i][(j + 1) % segs], rings[i + 1][(j + 1) % segs], rings[i + 1][j]) for i in range(len(rings) - 1) for j in range(segs)]
    for vs in faces + [tuple(rings[0]), tuple(rings[-1])]:
        f = bm.faces.new(vs)
        for lp in f.loops:
            lp[uvl].uv = into(key, *uv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm)


def soy_pitcher(name, M, ps):
    """the soy pitcher (醤油差し), its foot's middle at the origin, its spout toward -z, its handle behind: a bell of white porcelain narrowing to a collar, a lid with a knob"""
    top = 0.0785
    prof = [(0.0, 0.0), (0.0212, 0.0), (0.0262, 0.0045), (0.0290, 0.0165), (0.0278, 0.0300), (0.0225, 0.0435), (0.0178, 0.0520), (0.0172, 0.0565)]
    body = in_corner(lathe(f"{name}Body", prof, segs=14, v_of=lambda y: y / top), "soy")
    lid = in_corner(lathe(f"{name}Lid", [(0.0172, 0.0562), (0.0186, 0.0582), (0.0160, 0.0620), (0.0050, 0.0668), (0.0072, 0.0730), (0.0054, 0.0774), (0.0, top)],
                          segs=10, v_of=lambda y: 0.9), "soy")
    spout = bent(f"{name}Spout", ((0, 0.0270, -0.0230, 0.0084), (0, 0.0400, -0.0335, 0.0060), (0, 0.0545, -0.0400, 0.0042), (0, 0.0580, -0.0440, 0.0036)), 7, "indigo")
    hold = bent(f"{name}Hold", ((0, 0.0480, 0.0170, 0.0036), (0, 0.0545, 0.0290, 0.0040), (0, 0.0470, 0.0400, 0.0042), (0, 0.0310, 0.0405, 0.0040), (0, 0.0185, 0.0270, 0.0036)), 6, "indigo")
    return [fin(joined(f"{name}Pot", [body, lid, spout, hold]), M["cond"], ps)]


# the gourd's stopper hinges at its back: up its height, back from its middle
SPICE_HINGE = (0.0585, 0.0112)


def spice_gourd(name, M, ps):
    """the seven spice (七味) in a gourd of vermilion lacquer, a cord round its waist, a shaker's holes at its neck under a wooden stopper hinged at its back (`Cap`, a
    part of its own, its origin the hinge: the game flips it open); its foot's middle at the origin"""
    H = 0.0595
    body = in_corner(lathe(f"{name}Body", [(0.0, 0.0), (0.0135, 0.0), (0.0190, 0.0045), (0.0215, 0.0140), (0.0192, 0.0245), (0.0106, 0.0350), (0.0112, 0.0410),
                                           (0.0146, 0.0480), (0.0134, 0.0548), (0.0100, H)], segs=14, v_of=lambda y: y / H), "gourd")
    cord = in_corner(lathe(f"{name}Cord", [(0.0106, 0.0345), (0.0130, 0.0368), (0.0106, 0.0394)], segs=10, v_of=lambda y: (y - 0.0345) / 0.0049), "cord")
    # (the shaker's top across its neck, its holes painted)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    f = bm.faces.new([bm.verts.new(P(0.0100 * math.cos(2 * math.pi * j / 14), H, -0.0100 * math.sin(2 * math.pi * j / 14))) for j in range(14)])
    for lp in f.loops:
        lp[uvl].uv = into("holes", 0.5 + lp.vert.co.x / 0.0204, 0.5 + lp.vert.co.y / 0.0204)
    lidtop = mesh_obj(f"{name}Holes", bm, smooth_shade=False)
    for pg in lidtop.data.polygons:
        if pg.normal.z < 0:
            pg.flip()
    out = [fin(joined(f"{name}Jar", [body, cord, lidtop]), M["cond"], ps)]
    cap = in_corner(lathe(f"{name}Cap", [(0.0112, H - 0.0010), (0.0122, H + 0.0018), (0.0112, H + 0.0056), (0.0050, H + 0.0090), (0.0060, H + 0.0118),
                                         (0.0, H + 0.0134)], segs=10, v_of=lambda y: (y - H + 0.0010) / 0.0144), "wood")
    hy, hz = SPICE_HINGE
    cap.data.transform(__import__("mathutils").Matrix.Translation(-P(0, hy, hz)))
    cap.location = P(0, hy, hz)
    out.append(fin(cap, M["cond"], ps))
    return out


def blob(name, rings, segs, wob, rnd, key="mound"):
    """a heap of something grated: rings ((how far out, how high) each, the last a small flat top), every point of them a little out of place"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    got = []
    for i, (r, y) in enumerate(rings):
        k = wob if 0 < i else 0
        got.append([bm.verts.new(P((r * (1 + k * (rnd.random() - 0.5))) * math.cos(2 * math.pi * (j + 0.5 * (i % 2)) / segs), y * (1 + 0.35 * k * (rnd.random() - 0.5)),
                                   (r * (1 + k * (rnd.random() - 0.5))) * math.sin(2 * math.pi * (j + 0.5 * (i % 2)) / segs))) for j in range(segs)])
    R = rings[0][0]
    for i in range(len(got) - 1):
        for j in range(segs):
            bm.faces.new((got[i][j], got[i][(j + 1) % segs], got[i + 1][(j + 1) % segs], got[i + 1][j]))
    bm.faces.new(got[-1])
    for f in bm.faces:
        for lp in f.loops:
            lp[uvl].uv = into(key, 0.5 + 0.48 * lp.vert.co.x / R, 0.5 + 0.48 * lp.vert.co.y / R)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj(name, bm)
    if max(o.data.polygons, key=lambda pg: pg.center.z).normal.z < 0:
        o.data.flip_normals()
    return o


def wasabi_pot(name, M, ps):
    """the wasabi (山葵): a small open pot, cream with its rim dipped in iron, heaped with it fresh off the grater; its foot's middle at the origin"""
    top = 0.0272
    pot = lathe(f"{name}Pot", [(0.0, 0.0), (0.0128, 0.0), (0.0134, 0.0034), (0.0222, 0.0086), (0.0272, 0.0184), (0.0282, 0.0264), (0.0258, top), (0.0234, 0.0200)],
                segs=14, v_of=lambda y: y / top)
    pot = in_corner(pot, "pot")
    heap = blob(f"{name}Heap", ((0.0240, 0.0205), (0.0205, 0.0262), (0.0128, 0.0318), (0.0048, 0.0352)), 10, 0.30, np.random.default_rng(1967))
    return [fin(joined(f"{name}Body", [pot, heap]), M["cond"], ps)]


def wasabi_spoon(name, M, ps):
    """its spoon: a sliver of bamboo, a little scoop at its end; the scoop's middle at the origin, its handle up (+y), its mouth toward -z"""
    stick = bent(f"{name}Stick", ((0, 0.0030, 0.0006, 0.0021), (0, 0.0300, 0.0032, 0.0019), (0, 0.0730, 0.0020, 0.0024)), 5, "bamboo")
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    # (the scoop: a leaf of it, hollowed toward -z, its edges a little forward)
    rows = ((-0.0085, 0.0030, 0.0), (-0.0045, 0.0062, 0.0014), (0.0010, 0.0064, 0.0016), (0.0062, 0.0030, 0.0008))
    got = [[bm.verts.new(P(sx * hw, y, 0.0 if sx else deep)) for sx in (-1, 0, 1)] for y, hw, deep in rows]
    for a, b in zip(got, got[1:]):
        for k in range(2):
            f = bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
            for lp in f.loops:
                lp[uvl].uv = into("bamboo", 0.5 + lp.vert.co.x * 40, 0.6)
    # (and its back, a hair behind)
    back = [[bm.verts.new(P(sx * hw * 0.92, y, (0.0012 if sx else deep + 0.0014))) for sx in (-1, 0, 1)] for y, hw, deep in rows]
    for a, b in zip(back, back[1:]):
        for k in range(2):
            f = bm.faces.new((a[k + 1], a[k], b[k], b[k + 1]))
            for lp in f.loops:
                lp[uvl].uv = into("bamboo", 0.5 + lp.vert.co.x * 40, 0.4)
    scoop = mesh_obj(f"{name}Scoop", bm)
    for pg in scoop.data.polygons:
        if (pg.normal.y > 0) != (pg.index < 6):
            pg.flip()
    return [fin(joined(f"{name}Body", [stick, scoop]), M["cond"], ps)]


def wasabi_dab(name, M, ps):
    """what the spoon takes of it: a little lump, sat on its foot at the origin"""
    return [fin(blob(f"{name}Lump", ((0.0066, 0.0), (0.0074, 0.0028), (0.0046, 0.0060), (0.0016, 0.0076)), 7, 0.28, np.random.default_rng(7)), M["cond"], ps)]


def swatch(name):
    """a little square (the walnut's boards are kept on these, for the game to take)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    vs = [bm.verts.new(P(x, 0, z)) for (x, z) in ((0, 0), (0.01, 0), (0.01, 0.01), (0, 0.01))]
    f = bm.faces.new(vs)
    for lp, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        lp[uvl].uv = uv
    return mesh_obj(name, bm, smooth_shade=False)


def slot(name, W=0.13, D=0.014, y=0.0752):
    """the dark inside seen down the slot: a floor a little way under the lid (the tissues' top, in shadow)"""
    bm = bmesh.new()
    y = y - 0.012
    vs = [bm.verts.new(P(x, y, z)) for (x, z) in ((-W / 2, -D / 2), (W / 2, -D / 2), (W / 2, D / 2), (-W / 2, D / 2))]
    bm.faces.new(list(reversed(vs)))
    return mesh_obj(name, bm, smooth_shade=False)


def fin(o, mat, parts):
    o.data.materials.clear()
    o.data.materials.append(mat)
    parts.append(o)
    return o


def tris(parts):
    return sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons)


bpy.ops.wm.read_factory_settings(use_empty=True)
M = {
    "dish": pbr("BarDishGlaze", (1, 1, 1), tex=image("bardish", sometsuke()), rough=0.25, coat=0.4),
    "lacquer": pbr("BarChopLacquer", (1, 1, 1), tex=image("barchop", lacquer()), rough=0.3, coat=0.5),
    "rest": pbr("BarRestGlaze", (1, 1, 1), tex=image("barrest", glaze()), rough=0.2, coat=0.5),
    "walnut": pbr("BarTissueWalnut", (1, 1, 1), tex=image("bartissuewood", walnut(0)), rough=0.45, coat=0.2),
    # (the four boards the game gives the drawers and their cases, seat by seat: the old walnut (drawer_walnut); the tissue box the new one)
    **{f"walnut{k}": pbr(f"BarWalnut{k}", (1, 1, 1), tex=image(f"barwalnut{k}", drawer_walnut(k)), rough=0.45, coat=0.2) for k in range(4)},
    "cond": pbr("BarCondPaint", (1, 1, 1), tex=image("barcond", cond_picture()), rough=0.45, coat=0.2),
    "paper": pbr("BarTissuePaper", (0.97, 0.96, 0.94), rough=0.9),
    "slot": pbr("BarTissueSlot", (0.05, 0.04, 0.03), rough=0.9),
    "brass": pbr("BarDrawerBrass", (0.78, 0.6, 0.3), rough=0.35, metal=0.8),
    "felt": pbr("BarTrayFelt", (0.27, 0.035, 0.025), rough=1.0),
}
roots, allparts = [], []
for name, build, offset in (
        ("BarSoyDish", lambda ps: [fin(soy_dish("BarSoyDishBody"), M["dish"], ps)], (0, 0, 0)),
        ("BarChopstick", lambda ps: [fin(chopstick("BarChopstickBody"), M["lacquer"], ps)], (0.15, 0, 0)),
        ("BarHashioki", lambda ps: [fin(hashioki("BarHashiokiBody"), M["rest"], ps)], (0.45, 0, 0)),
        ("BarTissue", lambda ps: [fin(tissue_case("BarTissueCase"), M["walnut"], ps), fin(slot("BarTissueSlot"), M["slot"], ps),
                                  fin(tissue_sheet("BarTissueSheet"), M["paper"], ps)], (0.7, 0, 0)),
        ("BarTissueLow", lambda ps: [fin(tissue_case("BarTissueLowCase", W=0.2, H=0.06, D=0.11), M["walnut"], ps),
                                     fin(slot("BarTissueLowSlot", W=0.1, y=0.0602), M["slot"], ps),
                                     fin(tissue_sheet("BarTissueLowSheet", h=0.01, fan=0.02, y0=0.06), M["paper"], ps),
                                     fin(tissue_sheet("BarTissueLowPop", h=0.04, fan=0.04, y0=0.06), M["paper"], ps)], (0.7, 0, 0.3)),
        ("BarTissuePull", lambda ps: [fin(tissue_pull("BarTissuePullSheet"), M["paper"], ps)], (0.95, 0.2, 0.3)),
        ("BarDrawerCase", lambda ps: [fin(drawer_case("BarDrawerCaseBody"), M["walnut"], ps)], (0.1, 0.2, 0.3)),
        ("BarDrawer", lambda ps: [fin(drawer_body("BarDrawerBody"), M["walnut"], ps), fin(drawer_pull("BarDrawerPull"), M["brass"], ps)], (0.5, 0.2, 0.3)),
        ("BarTrayCase", lambda ps: [fin(tray_case("BarTrayCaseBody"), M["walnut"], ps)], (0.1, 0.2, 0.7)),
        ("BarTray", lambda ps: [fin(tray_body("BarTrayBody"), M["walnut"], ps), fin(drawer_pull("BarTrayPull", segs=6, h=TH - 0.003), M["brass"], ps)], (0.5, 0.2, 0.7)),
        ("BarTrayFelt", lambda ps: [fin(tray_felt("BarTrayFeltSheet"), M["felt"], ps)], (0.75, 0.2, 0.7)),
        ("BarShoyu", lambda ps: soy_pitcher("BarShoyu", M, ps), (0.3, 0, -0.3)),
        ("BarShichimi", lambda ps: spice_gourd("BarShichimi", M, ps), (0.4, 0, -0.3)),
        ("BarWasabi", lambda ps: wasabi_pot("BarWasabi", M, ps), (0.5, 0, -0.3)),
        ("BarWasabiSpoon", lambda ps: wasabi_spoon("BarWasabiSpoon", M, ps), (0.57, 0.01, -0.3)),
        ("BarWasabiDab", lambda ps: wasabi_dab("BarWasabiDab", M, ps), (0.61, 0, -0.3)),
        ("BarCondTray", lambda ps: cond_tray("BarCondTray", M, ps), (0.75, 0, -0.3)),
        *[(f"BarWalnutSwatch{k}", (lambda k: lambda ps: [fin(swatch(f"BarWalnutSwatchMesh{k}"), M[f"walnut{k}"], ps)])(k), (1.2 + 0.05 * k, 0, 0))
          for k in range(4)]):
    parts = []
    build(parts)
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    for o in parts:
        o.parent = root
    root.location = P(*offset)
    if name == "BarTissueLow":
        # (lengthways in the drawer: its long side front to back)
        root.rotation_euler = (0, 0, math.pi / 2)
    roots.append(root)
    allparts += parts
    print(name, tris(parts))
# (the tissue's paper seen from both sides)
M["paper"].use_backface_culling = False
top = bpy.data.objects.new("BarSetting", None)
bpy.context.collection.objects.link(top)
for r in roots:
    r.parent = top
if PREVIEW:
    target = P(0.42, 0.02, 0)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.42, 0.5, -0.62)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 40
    bpy.context.scene.camera = cam
    for nm, loc, energy in (("Key", P(-1.0, 2.0, -1.5), 5.0), ("Fill", P(1.5, 1.0, 1.0), 2.0)):
        lt = bpy.data.objects.new(nm, bpy.data.lights.new(nm, "SUN"))
        lt.data.energy = energy
        bpy.context.collection.objects.link(lt)
        lt.location = loc
        lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.4, 0.38, 0.36)
    bpy.context.scene.world = world
export_dish(top, allparts + roots + [top], os.path.join(PROJECT, "public", "models", "barSetting.glb"), os.path.join(PROJECT, "blender", "barsetting.blend"), PREVIEW)
print("BARSETTING_DONE", tris(allparts))
