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
- "BarTissuePull": a tissue as it's pulled out of the box: a soft sheet hanging from where it's held (its top edge at the origin).
- "BarWalnutSwatch0".."3": four little hidden squares, each in one of the walnut's four boards (BarWalnut0..3: chocolate cathedral figure, a
  darker straight-grained one, a warmer one with a pale streak of sapwood, a cooler wavy one), for the game to give each place's drawer
  its own.
- "BarCondRack", "BarShoyu", "BarShichimi": what each two places share, hung on the bar's lip between them (item 1870, the owner's 「醬料感的吊架欠缺設計感」): a
  thin board on two bent bamboo culms, a soy-sauce pot (醤油差し: white porcelain, an indigo band of waves, a little spout and a lidded top with a
  knob) and a green jar of seven spice (七味) sat down in its two round holes, a wooden tag under it; the pot and the jar pieces of their own, taken up
  by the customers.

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


def drawer_pull(name, segs=10):
    """a little brass bar pull on two posts, across the front's middle"""
    cy, z = -DH / 2, -0.002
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


def shoyu_glaze(N=512):
    """the soy pot's glaze, wrapped round it (u round, v up its height): white porcelain, a band of indigo waves (seigaiha) round its belly
    between two fine lines, its neck, lid and spout (the top of the picture) a deeper indigo"""
    u, v = grid01(N)
    col = np.broadcast_to(np.array((0.95, 0.95, 0.93), np.float32), (N, N, 3)).copy()
    ind = np.array((0.14, 0.22, 0.5), np.float32)
    lo, hi = 0.3, 0.62
    band = ((v > lo) & (v < hi)).astype(np.float32)
    m = seigaiha(u * 14, (v - lo) / (hi - lo) * 3.2, 0.07) * band
    m = np.maximum(m, smooth(0.006, 0.0, np.abs(v - lo + 0.008)) + smooth(0.006, 0.0, np.abs(v - hi - 0.008)))
    m = np.maximum(m, smooth(0.84, 0.88, v))
    return mix(col, ind, np.clip(m, 0, 1) * 0.92)


# the condiment shelf's one picture (item 1870), a corner of it each: (u0, v0, u1, v1)
COND_UV = {"culm": (0.0, 0.0, 0.24, 1.0), "jar": (0.26, 0.56, 1.0, 0.84), "cap": (0.26, 0.86, 0.62, 1.0), "holes": (0.66, 0.86, 0.80, 1.0),
           "tag": (0.26, 0.335, 0.84, 0.54), "end": (0.86, 0.335, 1.0, 0.54), "cord": (0.26, 0.22, 0.34, 0.31), "plain": (0.38, 0.22, 0.7, 0.31)}
# where the culms' nodes come along them (a share of their length), dark round
CULM_NODES = (0.064, 0.331)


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


def cond_picture(N=512):
    """the condiment shelf's picture: the culm's skin, honey brown, with its nodes; the seven-spice jar's celadon, a red paper band round it with its
    name on a cream label; its cap's cherry wood; the shaker's holes; the hung tag's words; the dovetails' end grain; the cord's red"""
    img = np.full((N, N, 3), 0.5, np.float32)

    def put(key, paint):
        u0, v0, u1, v1 = COND_UV[key]
        x0, x1, y0, y1 = round(u0 * N), round(u1 * N), round(v0 * N), round(v1 * N)
        w, h = x1 - x0, y1 - y0
        u, v = np.meshgrid((np.arange(w, dtype=np.float32) + 0.5) / w, (np.arange(h, dtype=np.float32) + 0.5) / h)
        img[y0:y1, x0:x1] = paint(u, v, w, h)

    def culm(u, v, w, h):
        rnd = np.random.default_rng(5)
        line = np.interp(u[0] * 40, np.arange(41), rnd.random(41))[None, :]
        c = mix((0.60, 0.40, 0.17), (0.80, 0.60, 0.28), np.clip(0.25 + 0.55 * line + 0.2 * np.sin(v * 9), 0, 1))
        for n in CULM_NODES:
            d = v - n
            c = mix(c, (0.30, 0.18, 0.08), smooth(0.010, 0.003, np.abs(d)) * 0.85)
            c = mix(c, (0.88, 0.74, 0.46), smooth(0.022, 0.010, np.abs(d - 0.022)) * 0.55)
        # (smoked darker toward its cut foot)
        return mix(c, (0.40, 0.24, 0.10), smooth(0.07, 0.0, v) * 0.6)

    def jar(u, v, w, h):
        seed(12)
        n = fbm(256, 4, 4, 3)[:h, :][:, np.arange(w) * 256 // w] if h <= 256 else 0.5
        c = mix((0.50, 0.66, 0.54), (0.66, 0.79, 0.67), n * 0.8)
        # (a red paper band round its belly, a finer line over and under it; the cream label in the middle of its front, u 0.75)
        band = smooth(0.012, 0.0, np.abs(v - 0.60) - 0.17)
        c = mix(c, (0.70, 0.14, 0.10), band)
        c = mix(c, (0.93, 0.80, 0.50), smooth(0.012, 0.0, np.abs(np.abs(v - 0.60) - 0.138) - 0.006) * band)
        lx, ly = np.abs(u - 0.75) / 0.115, np.abs(v - 0.60) / 0.205
        c = mix(c, (0.96, 0.91, 0.78), smooth(1.02, 0.96, np.maximum(lx, ly)))
        c = mix(c, (0.70, 0.14, 0.10), smooth(1.0, 0.95, np.maximum(lx, ly)) * smooth(0.84, 0.90, np.maximum(lx, ly)) * 0.9)
        # (the picture's read from outside the jar: u runs the other way across its front)
        lw, lh = round(w * 0.19), round(h * 0.33)
        words = brush_words("七味", lw, lh, 0.8)[:, ::-1]
        x0, y0 = round(w * 0.75 - lw / 2), round(h * 0.60 - lh / 2)
        ink = np.zeros((h, w), np.float32)
        ink[y0:y0 + lh, x0:x0 + lw] = words
        return mix(c, (0.10, 0.07, 0.06), ink)

    def cap(u, v, w, h):
        return mix((0.42, 0.20, 0.11), (0.58, 0.31, 0.17), np.clip(0.5 + 0.3 * np.sin(u * 50 + 3 * np.sin(v * 5)) + 0.35 * np.sin(v * 22), 0, 1))

    def holes(u, v, w, h):
        x, y = (u - 0.5) * 2, (v - 0.5) * 2
        c = mix((0.40, 0.19, 0.10), (0.54, 0.28, 0.16), np.clip(0.5 + 0.4 * np.sin(x * 14), 0, 1))
        for hx, hy in [(0, 0)] + [(0.46 * math.cos(k * math.pi / 3), 0.46 * math.sin(k * math.pi / 3)) for k in range(6)]:
            c = mix(c, (0.08, 0.04, 0.03), smooth(0.15, 0.10, np.hypot(x - hx, y - hy)))
        return c

    def grain(u, v, base, alt, freq):
        return mix(base, alt, np.clip(0.5 + 0.35 * np.sin(v * freq + 2.4 * np.sin(u * 4.1)) + 0.18 * np.sin(v * freq * 2.7 + u * 6), 0, 1))

    def tag(u, v, w, h):
        c = grain(u, v, (0.86, 0.71, 0.48), (0.93, 0.81, 0.60), 24)
        edge = np.minimum(np.minimum(u, 1 - u) * w, np.minimum(v, 1 - v) * h)
        c = mix(c, (0.52, 0.34, 0.17), smooth(7.0, 0.0, edge) * 0.75)
        return mix(c, (0.09, 0.06, 0.05), brush_words("醤油・七味", w, h, 0.62) * 0.96)

    put("culm", culm)
    put("jar", jar)
    put("cap", cap)
    put("holes", holes)
    put("tag", tag)
    put("end", lambda u, v, w, h: mix((0.36, 0.19, 0.09), (0.52, 0.31, 0.16), np.clip(0.5 + 0.5 * np.sin(np.hypot(u + 0.4, v - 0.2) * 34), 0, 1)))
    put("cord", lambda u, v, w, h: mix((0.60, 0.10, 0.09), (0.78, 0.20, 0.16), np.clip(0.5 + 0.5 * np.sin((u + v) * 40), 0, 1)))
    put("plain", lambda u, v, w, h: grain(u, v, (0.78, 0.61, 0.38), (0.88, 0.74, 0.51), 16))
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


# (how tall the bar's raised lip stands over its top: bar.ts's LIP_H, item 416)
LIP_H = 0.3
# (how high the condiment shelf's top stands over the counter (item 446): its pot's lid (8.4 cm over the shelf) 4 mm under the lip's rail's
# ink (the rail 3 cm at the lip's top, its ink 4 mm round it))
SHELF_TOP = LIP_H - 0.03 - 0.004 - 0.004 - 0.084
# (item 1870) the shelf: how thick, how far each way, where its two round holes are (the soy's toward +x) and how wide, how far down through it each vessel
# goes till its side's held (game: shops/grill/guestbar/condiments' COND_AT, the same numbers)
COND = dict(t=0.011, x=0.080, z0=-0.084, z1=-0.009, hole_z=-0.0515, soy_x=0.040, soy_r=0.0256, soy_down=0.0125, spice_x=-0.040, spice_r=0.0186, spice_down=0.0175)


def holed_board(name):
    """the shelf's board, two round holes through it, a vessel's side held by each: quads from each hole's ring out to its half of the board, never a fan"""
    C = COND
    y1, y0 = SHELF_TOP, SHELF_TOP - C["t"]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()

    def quad(vs, axis):
        f = bm.faces.new(vs)
        f.smooth = axis == "hole"
        for lp in f.loops:
            x, y, z = lp.vert.co.x, lp.vert.co.z, -lp.vert.co.y
            lp[uvl].uv = (x / 0.3 + 0.5, (-z if axis == "top" else y) / 0.3 + (0.5 if axis == "top" else 0.0)) if axis != "side" else (-z / 0.3 + 0.5, y / 0.3)
        return f
    for (xa, xb, cx, r) in ((0.0, C["x"], C["soy_x"], C["soy_r"]), (-C["x"], 0.0, C["spice_x"], C["spice_r"])):
        za, zb, cz = C["z0"], C["z1"], C["hole_z"]
        rim = [(xa + (xb - xa) * k / 4, za) for k in range(4)] + [(xb, za + (zb - za) * k / 4) for k in range(4)] \
            + [(xb + (xa - xb) * k / 4, zb) for k in range(4)] + [(xa, zb + (za - zb) * k / 4) for k in range(4)]
        ang = [math.atan2(z - cz, x - cx) for x, z in rim]
        rows = {}
        for key, y, rr in (("t", y1, r + 0.0012), ("m", y1 - 0.0012, r), ("b", y0, r)):
            rows[key] = [bm.verts.new(P(cx + rr * math.cos(a), y, cz + rr * math.sin(a))) for a in ang]
        ot, ob = [bm.verts.new(P(x, y1, z)) for x, z in rim], [bm.verts.new(P(x, y0, z)) for x, z in rim]
        for i in range(16):
            j = (i + 1) % 16
            quad((ot[i], ot[j], rows["t"][j], rows["t"][i]), "top")
            quad((rows["t"][i], rows["t"][j], rows["m"][j], rows["m"][i]), "hole")
            quad((rows["m"][i], rows["m"][j], rows["b"][j], rows["b"][i]), "hole")
            quad((ob[j], ob[i], rows["b"][i], rows["b"][j]), "top")
            # (its back edge; the front's behind the rail, its ends in the cheeks)
            if rim[i][1] == zb and rim[j][1] == zb:
                quad((ot[j], ot[i], ob[i], ob[j]), "front")
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    # (recalc has no closed shape to go by: the top's faces up)
    for pg in me.polygons:
        if abs(pg.normal.z) > 0.9 and (pg.normal.z > 0) != (me.vertices[pg.vertices[0]].co.z > (y0 + y1) / 2):
            pg.flip()
    return o


def culm(name, x):
    """one of the two bamboo culms the shelf hangs by: a cut foot, the node its board sits on, up in front of the lip, a second node, bent over the lip's
    top (火曲げ) and a short way down its back"""
    z, top, back = -0.0155, 0.3105, 0.0697
    r, c = 0.0052, 0.0125 * (1 - math.sqrt(0.5))
    under = SHELF_TOP - COND["t"]
    # (y, z, how thick; the way it goes there)
    line = [(under - 0.019, z, r, 90), (under - 0.0045, z, r, 90), (under - 0.0022, z, 0.0078, 90), (under - 0.0002, z, 0.0062, 90), (SHELF_TOP, z, r, 90),
            (0.2325, z, r, 90), (0.2352, z, 0.0069, 90), (0.2380, z, r, 90), (top - 0.0125, z, 0.0050, 90), (top - c, z + c, 0.0050, 45), (top, z + 0.0125, 0.0050, 0),
            (top, back - 0.0125, 0.0048, 0), (top - c, back - c, 0.0048, -45), (top - 0.0125, back, 0.0047, -90), (0.2830, back, 0.0044, -90)]
    along = [0.0]
    for p, q in zip(line, line[1:]):
        along.append(along[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    SEG = 6
    rings = []
    for (y, zz, rr, way) in line:
        a = math.radians(way)
        ny, nz = math.cos(a), -math.sin(a)          # (across it, in the plane it bends in)
        rings.append([bm.verts.new(P(x + rr * math.cos(2 * math.pi * j / SEG), y + ny * rr * math.sin(2 * math.pi * j / SEG),
                                     zz + nz * rr * math.sin(2 * math.pi * j / SEG))) for j in range(SEG)])
    for i in range(len(rings) - 1):
        for j in range(SEG):
            f = bm.faces.new((rings[i][j], rings[i][(j + 1) % SEG], rings[i + 1][(j + 1) % SEG], rings[i + 1][j]))
            f.smooth = True
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))):
                lp[uvl].uv = into("culm", jj / SEG, along[ii] / along[-1])
    for ring in (rings[0], rings[-1]):
        f = bm.faces.new(ring)
        f.smooth = False
        for lp in f.loops:
            lp[uvl].uv = into("culm", 0.5, 0.002)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    print("CULM_NODES", [round(along[k] / along[-1], 3) for k in (2, 6)])
    return mesh_obj(name, bm)


def flat_quad(name, pts, key, uvs=((0, 0), (1, 0), (1, 1), (0, 1))):
    """one flat piece, its corners given (the game's frame), its corner of the picture on it"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
    for lp, uv in zip(f.loops, uvs):
        lp[uvl].uv = into(key, *uv)
    return mesh_obj(name, bm, smooth_shade=False)


def tag_block(name, x0, x1, y0, y1, z0, z1):
    """the hung tag: its words on its front (toward the places), plain wood round it"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    v = {(i, j, k): bm.verts.new(P((x0, x1)[i], (y0, y1)[j], (z0, z1)[k])) for i in (0, 1) for j in (0, 1) for k in (0, 1)}
    # (from the places, looking toward +z, +x is on the left)
    for vs, key in (((v[1, 0, 0], v[0, 0, 0], v[0, 1, 0], v[1, 1, 0]), "tag"), ((v[0, 0, 1], v[1, 0, 1], v[1, 1, 1], v[0, 1, 1]), "plain"),
                    ((v[1, 0, 1], v[1, 0, 0], v[1, 1, 0], v[1, 1, 1]), "plain"), ((v[0, 0, 0], v[0, 0, 1], v[0, 1, 1], v[0, 1, 0]), "plain"),
                    ((v[1, 1, 0], v[0, 1, 0], v[0, 1, 1], v[1, 1, 1]), "plain"), ((v[1, 0, 1], v[0, 0, 1], v[0, 0, 0], v[1, 0, 0]), "plain")):
        f = bm.faces.new(vs)
        for lp, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            lp[uvl].uv = into(key, *uv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm, smooth_shade=False)


def cond_rack(name, M, ps):
    """the condiment shelf hung on the bar's raised lip (item 334, the owner's 「醬料用掛的、垃圾桶在它下面」; made again for item 1870, his 「醬料感的吊架欠缺
    設計感」): two bamboo culms bent over the lip, each held up under the board by its own node; a thin board of the lip's own wood on them, two round holes
    in it that the soy pot and the seven-spice jar sit down in, held by their sides (nothing to knock over, and the holes seen as they're taken up); a low
    rail dovetailed to its two ends; a wooden tag hung under it on red cords, 「醤油・七味」. The origin on the lip's customer face at the bar's top, +z into
    the lip (toward the cook), -z out over the counter. The lip stands 0 to 0.06 in z and up to LIP_H, its ink a few millimetres round it"""
    C = COND
    out = []
    y0, y1 = SHELF_TOP - C["t"] - 0.0045, SHELF_TOP + 0.0045
    xe = C["x"] + 0.009
    zf = C["z0"] - 0.007
    wood = [holed_board(f"{name}Board"), board(f"{name}Rail", -xe, xe, y0, y1, zf, C["z0"], ease=0.0013)]
    for s in (-1, 1):
        a, b = sorted((s * C["x"], s * xe))
        wood.append(board(f"{name}Cheek", a, b, y0, y1 - 0.002, C["z0"], C["z1"] - 0.012, ease=0))
    out.append(fin(joined(f"{name}Wood", wood), M["rackwood"], ps))
    bits = [culm(f"{name}Culm{k}", x) for k, x in enumerate((-0.068, 0.068))]
    tx, ty0, ty1 = 0.039, 0.1285, 0.1560
    bits.append(tag_block(f"{name}Tag", -tx, tx, ty0, ty1, zf + 0.001, zf + 0.0055))
    out.append(fin(joined(f"{name}Culms", bits), M["cond"], ps))
    # (the dovetails' ends in the rail's face, a hair proud of it, and the tag's cords: no ink of their own)
    marks = []
    for s in (-1, 1):
        for k in range(2):
            ym = y0 + (y1 - y0) * (0.28 + 0.44 * k)
            xi, xo = s * (C["x"] - 0.0012), s * (xe - 0.0013)
            q = [(xi, ym - 0.0026, zf - 0.0004), (xo, ym - 0.0043, zf - 0.0004), (xo, ym + 0.0043, zf - 0.0004), (xi, ym + 0.0026, zf - 0.0004)]
            marks.append(flat_quad(f"{name}Tail", q if s < 0 else q[::-1], "end"))
        cx, w = s * 0.026, 0.0011
        for ya, yb, zc in ((ty1 - 0.0065, y1 + 0.0006, zf - 0.0007), ):
            marks.append(flat_quad(f"{name}Cord", [(cx + w, ya, zc), (cx - w, ya, zc), (cx - w, yb, zc), (cx + w, yb, zc)], "cord"))
    out.append(fin(joined(f"{name}DecalMarks", marks), M["cond"], ps))
    return out


def soy_pot(name, M, ps):
    """the soy pot (醤油差し), its foot's middle at the origin, its spout toward the places (-z): a squat round body narrowing to a short neck, a lid with
    a knob; one shape (as it was on the tray and the old shelf, its size the same)"""
    top, lift = 0.096, 0.012

    def up_to(y):
        return (y + lift) / top
    at = lambda prof: [(r, y - lift) for r, y in prof]  # noqa: E731
    body = lathe(f"{name}Body", at([(0.0, 0.012), (0.02, 0.012), (0.022, 0.0135), (0.026, 0.024), (0.0275, 0.04), (0.025, 0.056),
                                    (0.017, 0.066), (0.0135, 0.071), (0.0135, 0.075), (0.0, 0.075)]), segs=14, v_of=up_to)
    lid = lathe(f"{name}Lid", at([(0.0, 0.074), (0.0158, 0.074), (0.0158, 0.078), (0.012, 0.083), (0.005, 0.085), (0.0042, 0.09),
                                  (0.0055, 0.094), (0.0, top)]), segs=12, v_of=up_to)
    spout = tube(f"{name}Spout", (0, 0.05 - lift, -0.02), (0, 0.066 - lift, -0.036), 0.0058, 0.0032, segs=6)
    return [fin(joined(f"{name}Pot", [body, lid, spout]), M["shoyu"], ps)]


# the seven-spice jar's cap hinges at its back: up its height, back from its middle
SPICE_HINGE = (0.0470, 0.0140)


def spice_jar(name, M, ps):
    """the seven-spice jar (七味入れ): the small green celadon jar, a red paper band with its name, a shaker's holes at its neck under a turned cherry cap
    hinged at its back (`Cap`, a part of its own, its origin the hinge: the game flips it open), its foot's middle at the origin"""
    H = 0.0480
    jar = in_corner(lathe(f"{name}Body", [(0.0, 0.0), (0.0135, 0.0), (0.0160, 0.004), (0.0186, 0.0165), (0.0200, 0.026), (0.0192, 0.036), (0.0150, 0.0435),
                                          (0.0128, 0.0462), (0.0128, H)], segs=14, v_of=lambda y: y / H), "jar")
    # (the shaker's top: laddered flat across the neck, its holes painted)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    f = bm.faces.new([bm.verts.new(P(0.0128 * math.cos(2 * math.pi * j / 14), H, -0.0128 * math.sin(2 * math.pi * j / 14))) for j in range(14)])
    for lp in f.loops:
        lp[uvl].uv = into("holes", 0.5 + lp.vert.co.x / 0.0256, 0.5 + lp.vert.co.y / 0.0256)
    if f.normal.z < 0:
        f.normal_update()
    lidtop = mesh_obj(f"{name}Holes", bm, smooth_shade=False)
    for pg in lidtop.data.polygons:
        if pg.normal.z < 0:
            pg.flip()
    out = [fin(joined(f"{name}Jar", [jar, lidtop]), M["cond"], ps)]
    cap = in_corner(lathe(f"{name}Cap", [(0.0144, H - 0.0012), (0.0150, H + 0.0016), (0.0144, H + 0.0056), (0.0105, H + 0.0092), (0.0050, H + 0.0104), (0.0046, H + 0.0128),
                                         (0.0, H + 0.0142)], segs=12, v_of=lambda y: (y - H + 0.0012) / 0.0154), "cap")
    hy, hz = SPICE_HINGE
    cap.data.transform(__import__("mathutils").Matrix.Translation(-P(0, hy, hz)))
    cap.location = P(0, hy, hz)
    out.append(fin(cap, M["cond"], ps))
    return out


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
    # (the hung shelf's wood: the game lays the bar's lip's own wood on it, BarRackWood)
    "rackwood": pbr("BarRackWood", (0.86, 0.7, 0.5), rough=0.6),
    "shoyu": pbr("BarShoyuGlaze", (1, 1, 1), tex=image("barshoyu", shoyu_glaze()), rough=0.2, coat=0.5),
    "cond": pbr("BarCondPaint", (1, 1, 1), tex=image("barcond", cond_picture()), rough=0.45, coat=0.2),
    "paper": pbr("BarTissuePaper", (0.97, 0.96, 0.94), rough=0.9),
    "slot": pbr("BarTissueSlot", (0.05, 0.04, 0.03), rough=0.9),
    "brass": pbr("BarDrawerBrass", (0.78, 0.6, 0.3), rough=0.35, metal=0.8),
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
        ("BarShoyu", lambda ps: soy_pot("BarShoyu", M, ps), (0.3, 0, -0.3)),
        ("BarShichimi", lambda ps: spice_jar("BarShichimi", M, ps), (0.4, 0, -0.3)),
        ("BarCondRack", lambda ps: cond_rack("BarRack", M, ps), (0.6, 0, -0.3)),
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
