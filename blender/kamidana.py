"""The household shrine (神棚) on the shelf by the door, and what's about it on its table: a three-bay shrine (三社造), the middle bay taller than
the two at its sides, in pale hinoki whose grain runs along each piece and differs from piece to piece; a thick, gently curved roof of cypress
bark laid in courses, each gable's bargeboards running up past the ridge as the crossed finials (千木), one piece of wood each, crossing as one;
its metal fittings in gold, plainly apart from the wood (the ridge, the ridge logs' caps (鰹木), the door crests and corner plates, the onion-domed
caps (擬宝珠) on the railing's posts, the steps' plates). Also the offering table under it (three boards of keyaki, their growth rings showing,
a dark lip, gold corners, an apron with arched openings), the mikan on a footed porcelain dish (高坏), and the book of prayers (大祓詞) between
brocade covers, its title on a slip, tied with a silk cord ending in a tassel.

Run:
    blender -b --factory-startup --python blender/kamidana.py -- <project path> [preview.png]
Writes public/models/kamidana.glb and blender/kamidana.blend.

Frame: the shrine's own, as the game stands it (DiningRoom's Kamidana, inside its shrine group): +y up, its front toward -x, its width along
z, the base's foot at y = 0. Nodes the game looks for: Kamidana (the shrine), KamiOranges, KamiSutra, KamiTable (each taken out and set where
it stands; the table in the altar's own frame and size: its top's surface at y = 0, its front at x = -D/2).
"""
import math
import os
import sys

import blf
import bpy
import imbuf
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

seed(31)
bpy.ops.wm.read_factory_settings(use_empty=True)
jit = np.random.default_rng(5)


# (item 1131: the shrine itself built as the game draws it, wider across its front (along the game's z) and shallower front to back (along
# x, about x = SHRINE_PIVOT, where the game's shrine group stands it, its back still to the wall). The game drew it so with a scale on its
# whole group (shrine.tsx's SHRINE_WIDE and SHRINE_DEEP, the owner's 1.1 and 0.72), which drew its round parts oval: the railing posts'
# onion caps, the ridge logs and their caps, the masakaki's mirror, its rods, the rope. Built so here, a round part keeps its round: its place
# and its length along x or z go with the rest (P, S, and the lengths that use KX, KZ), its radius doesn't. Only while `_K[0]` is on: from
# the base to the rope, less the Ebisu (the game sets him in his bay unsquashed, his own piece))
SHRINE_WIDE, SHRINE_DEEP, SHRINE_PIVOT = 1.1, 0.72, 0.14
_K = [False]


def KX():
    return SHRINE_DEEP if _K[0] else 1.0


def KZ():
    return SHRINE_WIDE if _K[0] else 1.0


def T(x, z):
    """a point's x and z (game frame) where the shrine built as the game draws it has it"""
    return (SHRINE_PIVOT + (x - SHRINE_PIVOT) * SHRINE_DEEP, z * SHRINE_WIDE) if _K[0] else (x, z)


def P(x, y, z):
    x, z = T(x, z)
    return (x, -z, y)


def P0(x, y, z):
    """P without the shrine's widening (a round part's own points about a middle already placed)"""
    return (x, -z, y)


def S(w, h, d):
    return (w * KX(), d * KZ(), h)


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# =====================================================================
# Textures
# =====================================================================
N = 512


def board(n, light, dark, line, rings=9.0, seed_u=0.5, fine_n=70, arch=0.5):
    """a board's face, its grain along v: fine lines of uneven spacing and strength that fade and come back, gently wavering, and through part
    of it the growth rings cut at a slant (nested arches and long ellipses along the board); soft streaks of tone; pores flecked along it.
    Low contrast: a pale wood stays pale."""
    uu, vv = grid01(n)
    warp = (fbm(n, 4, 1, 4) - 0.5) * 0.05 + (fbm(n, 1, 2, 3) - 0.5) * 0.04
    phase = (uu + warp) * fine_n + fbm(n, 1, 6, 3) * 2.2 + fbm(n, 1, 2, 2) * 3
    fine = smooth(0.45, 0.9, (np.sin(phase * math.pi * 2) * 0.5 + 0.5) * (0.4 + 0.6 * fbm(n, 2, 9, 3)))
    wob = fbm(n, 3, 3, 4) - 0.5
    d = np.sqrt(((uu - seed_u) * 3.0 + wob * 0.45) ** 2 + ((vv + 0.3) * 0.85 + wob * 0.25) ** 2)
    ring = (d * rings + fbm(n, 2, 6, 3) * 0.7) % 1.0
    late = smooth(0.74, 0.9, ring) * (1 - smooth(0.9, 1.0, ring))
    # (the rings only through a band of the board, fading out to its edges, where the grain runs straight)
    band = np.exp(-((uu - seed_u) / 0.3) ** 2) * arch
    streak = smooth(0.4, 0.85, fbm(n, 5, 1, 4))
    col = mix(light, dark, streak * 0.6 + smooth(0.2, 0.85, ring) * band * 0.3)
    col = mix(col, line, fine * 0.16 + late * band * 0.55)
    return mix(col, line, (fbm(n, 4, fine_n, 2) > 0.7).astype(np.float32) * 0.12)


# (hinoki: pale, warm, three boards of it so the pieces differ)
HINOKI = ((0.93, 0.8, 0.6), (0.86, 0.71, 0.5), (0.72, 0.56, 0.37))
hinoki_texs = [image(f"hinoki{k}", board(N, *HINOKI, rings=8 + k * 2, seed_u=0.3 + k * 0.2, fine_n=55 + k * 15)) for k in range(3)]
hinoki_dark_tex = image("hinokiDark", board(N, (0.78, 0.6, 0.4), (0.7, 0.52, 0.33), (0.52, 0.37, 0.22), rings=10, seed_u=0.6))
# (keyaki for the table: a warm mid brown, its rings bold, a board each)
KEYAKI = ((0.56, 0.36, 0.22), (0.47, 0.29, 0.17), (0.3, 0.17, 0.09))
keyaki_texs = [image(f"keyaki{k}", board(N, *KEYAKI, rings=7 + k * 2, seed_u=0.35 + k * 0.15, fine_n=50 + k * 12, arch=1.0)) for k in range(3)]
keyaki_dark_tex = image("keyakiDark", board(N, (0.3, 0.18, 0.1), (0.24, 0.14, 0.08), (0.14, 0.08, 0.04), rings=9, arch=0.7))


def bark_roof(n):
    """cypress bark laid in courses (檜皮葺): along the roof (u) the courses' lower edges step down the slope (v), each course its own tone and a
    soft shadow under its edge; down each course, fibres of bark in fine wavering lines; patches weathered paler"""
    uu, vv = grid01(n)
    rows = 16
    cv = vv * rows + (fbm(n, 6, 1, 3) - 0.5) * 0.35
    k = np.floor(cv)
    f = cv - k
    tone = (np.sin(k * 12.9898) * 43758.5453) % 1.0
    base = mix((0.43, 0.27, 0.16), (0.33, 0.2, 0.12), tone * 0.8)
    fib = np.sin((uu * 140 + fbm(n, 2, 12, 3) * 4 + k * 0.37) * math.pi * 2) * 0.5 + 0.5
    col = mix(base, (0.25, 0.15, 0.09), smooth(0.55, 0.95, fib) * 0.35)
    # (the shadow under each course's edge, and its edge catching light just above it)
    col = mix(col, (0.16, 0.09, 0.05), smooth(0.8, 1.0, f) * 0.55)
    col = mix(col, (0.55, 0.38, 0.25), (1 - smooth(0.0, 0.08, f)) * 0.3)
    return mix(col, (0.58, 0.48, 0.4), smooth(0.65, 0.95, fbm(n, 5, 5, 4)) * 0.25)


bark_tex = image("bark", bark_roof(N))

M = {
    "wood": [pbr(f"KamiWood{k}", (1, 1, 1), tex=t, rough=0.6) for k, t in enumerate(hinoki_texs)],
    "woodDark": pbr("KamiWoodDark", (1, 1, 1), tex=hinoki_dark_tex, rough=0.6),
    "roof": pbr("KamiRoof", (1, 1, 1), tex=bark_tex, rough=0.85),
    "roofEdge": pbr("KamiRoofEdge", lin("#6b4a30"), rough=0.85),
    "eaveLine": pbr("KamiEaveLine", lin("#3a2414"), rough=0.8),
    "gold": pbr("KamiGold", lin("#d9a93c"), rough=0.22, metal=1.0),
    "seam": pbr("KamiSeam", lin("#2a1a10"), rough=0.8),
    "inside": pbr("KamiInside", lin("#3a2818"), rough=0.9),
}
_w = [0]


def wood():
    """the hinoki boards in turn, so neighbouring pieces differ"""
    _w[0] += 1
    return M["wood"][_w[0] % 3]


def apply_mods(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def uv_grain(o, size=0.2):
    """UVs with the grain (v) along the piece's longest side on every face, the other way across (u), each piece shifted to its own part of
    the board, so no two show the same figure"""
    me_ = o.data
    lo = Vector([min(v.co[i] for v in me_.vertices) for i in range(3)])
    hi = Vector([max(v.co[i] for v in me_.vertices) for i in range(3)])
    ext = hi - lo
    long_ = max(range(3), key=lambda i: ext[i])
    ou, ov = float(jit.uniform(0, 1)), float(jit.uniform(0, 1))
    if not me_.uv_layers:
        me_.uv_layers.new()
    uvl = me_.uv_layers.active.data
    for poly in me_.polygons:
        nrm = poly.normal
        ax = max(range(3), key=lambda i: abs(nrm[i]))
        if ax == long_:
            # (an end of the piece: the end grain, across both ways)
            a, b = [i for i in range(3) if i != ax]
        else:
            a, b = [i for i in range(3) if i not in (ax, long_)][0], long_
        for li in poly.loop_indices:
            co = me_.vertices[me_.loops[li].vertex_index].co
            uvl[li].uv = (co[a] / size + ou, co[b] / size + ov)


def box(name, size, at, mat_, bev=0.0, rot=(0, 0, 0), uv=0.2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = active()
    o.scale = size
    apply_scale(o)
    finish(o, name, mat_, smooth_shade=False)
    if bev:
        # (its edges bevelled once (item 573): 44 triangles a box where two steps made 108, the shrine's every wall, post, beam and step, a
        # millimetre or two across, the same from the room; it took the roof's lightening for the boards and posts merged with it to come out
        # of optimize_glb.py's thinning (which thins only meshes of over 1,500 triangles) whole, at 108 each)
        bevel(o, bev, 1, angle=False)
        apply_mods(o)
    if uv:
        uv_grain(o, uv)
    return o


def cyl(name, r, depth, at, mat_, rot=(0, 0, 0), verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=at, rotation=rot)
    return finish(active(), name, mat_)


def mesh_obj(name, verts, faces, mat_, smooth_shade=False):
    me_ = bpy.data.meshes.new(name)
    me_.from_pydata([tuple(v) for v in verts], [], faces)
    me_.update()
    o = bpy.data.objects.new(name, me_)
    bpy.context.collection.objects.link(o)
    return finish(o, name, mat_, smooth_shade=smooth_shade)


def giboshi(name, at, r):
    """an onion-domed post cap (擬宝珠): a collar, the bulb, its pointed tip"""
    parts = [cyl(f"{name}Collar", r * 1.05, r * 0.6, Vector(at) + Vector((0, 0, r * 0.3)), M["gold"], verts=16)]
    # (an icosphere drawn up into the onion's point: round without poles (it was a 16 x 10 globe, sixteen triangles into each pole))
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=2, location=Vector(at) + Vector((0, 0, r * 1.4)))
    b = active()
    for vv in b.data.vertices:
        if vv.co.z > 0:
            vv.co.z *= 1 + vv.co.z / r * 0.5
    parts.append(finish(b, f"{name}Bulb", M["gold"]))
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=r * 0.3, radius2=0, depth=r * 0.9, location=Vector(at) + Vector((0, 0, r * 2.7)))
    parts.append(finish(active(), f"{name}Tip", M["gold"]))
    return parts


parts = []
_K[0] = True
# =====================================================================
# The base: two stepped plinths, gold plates along their fronts; three steps up the front to the middle bay, gold plates on their risers
# =====================================================================
RX_ = 0.083  # (the railing's half depth: its front posts stand at BX - RX_)
BX = 0.015  # (the base's middle, set back a little: the shrine is deeper than it was, all of it toward the back)
parts.append(box("KamiPlinth", S(0.2, 0.02, 0.36), P(BX, 0.01, 0), wood(), bev=0.002))
parts.append(box("KamiDeck", S(0.18, 0.02, 0.33), P(BX, 0.03, 0), wood(), bev=0.002))
# (the steps up to the deck between the front posts: three solid blocks standing on the table, each a tread lower and further out, a brass
# nosing along the whole top edge of each riser, flush on its face)
SW = 0.096            # (their width: from one front post to the other)
SD = 0.018            # (each tread's depth)
DF = BX - 0.09        # (the deck's front face)
for k in range(3):
    top = 0.03 - k * 0.01
    front = DF - (k + 1) * SD
    parts.append(box(f"KamiStep{k}", S(DF - front, top, SW), P((front + DF) / 2, top / 2, 0), wood(), bev=0.0008))
    parts.append(box(f"KamiStepGold{k}", S(0.0008, 0.0026, SW - 0.003), P(front - 0.0004, top - 0.0015, 0), M["gold"], uv=0))
# (a side board each side of the steps (袖), like a stair's string: from the front post's foot down to the table in front of the bottom step,
# its top edge sloping as the steps do, so the steps don't stand out as bare blocks)
FB = DF - 3 * SD
for sz in (-1, 1):
    pts = [(BX - RX_ + 0.004, 0.046), (BX - RX_ + 0.004, 0.0), (FB - 0.004, 0.0), (FB - 0.004, 0.012)]
    g_ = mesh_obj(f"KamiStepSide{sz}", [P(x, y, sz * (SW / 2 + 0.003)) for x, y in pts], [(0, 1, 2, 3)], M["woodDark"])
    sol = g_.modifiers.new("t", "SOLIDIFY"); sol.thickness = 0.006; sol.offset = 0
    bev_ = g_.modifiers.new("b", "BEVEL"); bev_.width = 0.0008; bev_.segments = 1
    apply_mods(g_)
    uv_grain(g_, 0.1)
    parts.append(g_)

# =====================================================================
# The railing round the deck's outside: a post with a gold cap at each corner, two rails and a row of balusters between, along the back
# and down the two sides; open across the front (the owner's: round the outside, so it's not in the doors' way: it ran before the side
# bays' doors, with a post each side of the steps, and the doors swung into it)
# =====================================================================
DY = 0.04
RX = 0.083
posts = [(BX + sx * RX, sz * 0.153) for sx in (-1, 1) for sz in (-1, 1)]
for i, (x, z) in enumerate(posts):
    parts.append(box(f"KamiPost{i}", S(0.012, 0.055, 0.012), P(x, DY + 0.0275, z), M["woodDark"], bev=0.0012))
    parts += giboshi(f"KamiCap{i}", P(x, DY + 0.055, z), 0.0058)
for y in (DY + 0.018, DY + 0.045):
    parts.append(box(f"KamiRailBack{int(y * 1000)}", S(0.007, 0.006, 0.306), P(BX + RX, y, 0), M["woodDark"]))
    for sz in (-1, 1):
        parts.append(box(f"KamiRailSide{sz}{int(y * 1000)}", S(2 * RX, 0.006, 0.007), P(BX, y, sz * 0.153), M["woodDark"]))
for z in np.linspace(-0.14, 0.14, 9):
    parts.append(box(f"KamiBalB{z:.3f}", S(0.004, 0.026, 0.004), P(BX + RX, DY + 0.0315, z), wood(), uv=0.1))
for x in np.linspace(-RX + 0.018, RX - 0.018, 6):
    for sz in (-1, 1):
        parts.append(box(f"KamiBalS{x:.3f}{sz}", S(0.004, 0.026, 0.004), P(BX + x, DY + 0.0315, sz * 0.153), wood(), uv=0.1))

RT = 0.016  # (the roof's thickness: bark laid deep)


def strip(name, pts, h, z0, th, mat_):
    """a board of height `h` (across its centreline) and thickness `th` (along z, centred on z0) whose centreline runs through `pts` (x, y)"""
    vs, fs = [], []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        a = pts[max(0, i - 1)]
        b = pts[min(n - 1, i + 1)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        ln = math.hypot(tx, ty)
        nx, ny = -ty / ln, tx / ln
        for sy in (-1, 1):
            for sz in (-1, 1):
                vs.append(P(x + nx * h / 2 * sy, y + ny * h / 2 * sy, z0 + sz * th / 2))
    # (4 verts per section: 0 (-h,-z), 1 (-h,+z), 2 (+h,-z), 3 (+h,+z))
    for i in range(n - 1):
        a, b = i * 4, (i + 1) * 4
        fs += [(a + 0, b + 0, b + 1, a + 1), (a + 2, a + 3, b + 3, b + 2), (a + 0, a + 2, b + 2, b + 0), (a + 1, b + 1, b + 3, a + 3)]
    e = (n - 1) * 4
    fs += [(0, 1, 3, 2), (e, e + 2, e + 3, e + 1)]
    o = mesh_obj(name, vs, fs, mat_)
    o.data.validate()
    o.data.update()
    # (outward faces whichever way they were wound)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    uv_grain(o, 0.12)
    return o


M["plaque"] = pbr("KamiPlaque", lin("#141210"), rough=0.35)


def crest_half(name, at, rad, sd):
    """the family crest (三つ柏: three oak leaves in a ring, gold on a black lacquer disc) facing out of the doors at at (game frame), rad its
    radius; only the half on door leaf sd's side of the meeting line, so each leaf carries its half and they part when the doors open"""
    x, y, z = at
    # (item 1131: its middle where the shrine built wide puts it, the crest itself round about it (the game had narrowed it back so))
    x, z = T(x, z)
    f = rad / 0.0105
    objs = []
    # (item 574: low, as it's seen: some 25 pixels across in the shrine's view; a disc of 24, its ring 32 round (its outline the first to
    # show corners, close to) and 4 about, the leaves balls of quads (a UV sphere's poles fan their triangles into a point): 802 triangles a
    # half before, the ring 48 by 6, the leaves 16 by 8)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=rad, depth=0.0016, location=P0(x, y, z), rotation=(0, math.pi / 2, 0))
    objs.append((active(), M["plaque"]))
    bpy.ops.mesh.primitive_torus_add(major_radius=rad * 0.86, minor_radius=0.0006 * f, major_segments=32, minor_segments=4, location=P0(x - 0.0009, y, z),
                                     rotation=(0, math.pi / 2, 0))
    objs.append((active(), M["gold"]))
    for j in range(3):
        a_ = math.pi / 2 + j * 2 * math.pi / 3
        bpy.ops.mesh.primitive_cube_add(size=2, location=P0(x - 0.0009, y + math.sin(a_) * 0.0046 * f, z + math.cos(a_) * 0.0046 * f))
        lf = active()
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.subdivide(number_cuts=2)
        bpy.ops.object.mode_set(mode="OBJECT")
        for vv in lf.data.vertices:
            vv.co = vv.co.normalized()
        lf.scale = (0.0004, 0.0028 * f, 0.005 * f)
        lf.rotation_euler = (a_ - math.pi / 2, 0, 0)
        objs.append((lf, M["gold"]))
        # (its midrib, cut dark down the leaf from the middle out)
        bpy.ops.mesh.primitive_cube_add(size=1, location=P0(x - 0.0014, y + math.sin(a_) * 0.0042 * f, z + math.cos(a_) * 0.0042 * f))
        vn = active()
        vn.scale = (0.0003, 0.0003 * f, 0.0084 * f)
        vn.rotation_euler = (a_ - math.pi / 2, 0, 0)
        objs.append((vn, M["plaque"]))
    out_ = []
    for k_, (o, m_) in enumerate(objs):
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.bisect(plane_co=P0(x, y, z), plane_no=(0, -sd, 0), clear_inner=True, use_fill=True)
        bpy.ops.object.mode_set(mode="OBJECT")
        # (the cut closed with a ladder here, not left as the fill's one face (a leaf's cut is a 12-gon) for the export to cut as it may: its
        # test for a convex face reads a few millimetres' turns at the edge of what it can tell)
        bm_ = bmesh.new()
        bm_.from_mesh(o.data)
        pc, pn = Vector(P0(x, y, z)), Vector((0, -sd, 0))
        uvl_ = bm_.loops.layers.uv.active
        for fc in [fc for fc in bm_.faces if len(fc.verts) > 4 and all(abs((v.co - pc).dot(pn)) < 1e-6 for v in fc.verts)]:
            ring, mat_ = [lp.vert for lp in fc.loops], fc.material_index
            uvs_ = {lp.vert: lp[uvl_].uv.copy() for lp in fc.loops} if uvl_ else None
            bm_.faces.remove(fc)
            for nf in ladder_fill(bm_, ring):
                nf.material_index = mat_
                if uvl_:
                    for lp in nf.loops:
                        lp[uvl_].uv = uvs_[lp.vert]
        bm_.to_mesh(o.data)
        bm_.free()
        out_.append(finish(o, f"{name}{k_}", m_))
    return out_


def face_uv(o):
    """UVs straight across its face (u along game z, v up), the whole picture once over it"""
    me_ = o.data
    if not me_.uv_layers:
        me_.uv_layers.new()
    ys = [-v.co.y for v in me_.vertices]; zs = [v.co.z for v in me_.vertices]
    y0_, y1_, z0_, z1_ = min(ys), max(ys), min(zs), max(zs)
    for poly in me_.polygons:
        for li in poly.loop_indices:
            co = me_.vertices[me_.loops[li].vertex_index].co
            me_.uv_layers.active.data[li].uv = ((-co.y - y0_) / (y1_ - y0_), (co.z - z0_) / (z1_ - z0_))


# (gold leaf: squares of leaf each a shade off its neighbours, their overlapping edges a little darker, and over it the waves (青海波) traced
# faintly in a deeper gold)
_gu, _gv = grid01(512)
_n = 9
_cell = (np.floor(_gu * _n) * 7 + np.floor(_gv * _n) * 13) % 5 / 5.0
leaf = mix((0.86, 0.66, 0.3), (0.95, 0.78, 0.4), _cell * 0.8 + fbm(512, 20, 20, 3) * 0.2)
_edge = np.minimum((_gu * _n) % 1, (_gv * _n) % 1)
leaf = mix(leaf, (0.62, 0.44, 0.18), (_edge < 0.025).astype(np.float32) * 0.5)
_Rw = 1.0 / 7
_d = np.full(_gu.shape, 9.0, np.float32)
_rows = int(1 / (_Rw / 2)) + 3
for r in range(_rows, -2, -1):
    cy = 1 - r * _Rw / 2
    off = (_Rw if r % 2 else 0)
    for i in range(-1, 9):
        cx = i * 2 * _Rw + off
        dd = np.sqrt((_gu - cx) ** 2 + (_gv - cy) ** 2)
        cover = (dd < _Rw) & (_gv > cy - _Rw)
        _d = np.where(cover, dd, _d)
_wave = (((_d / _Rw) * 4) % 1 < 0.13) & (_d < _Rw)
leaf = mix(leaf, (0.55, 0.38, 0.14), _wave.astype(np.float32) * 0.45)
# (and pressed into the leaf, large, high behind the god's head: the house's crest (三つ柏), a ring with three oak leaves, each with its midrib,
# darkened into the gold as a multiply would, and stamped in (the relief a normal map))
cu_, cv_, R_ = 0.5, 0.74, 0.3
dx_, dy_ = (_gu - cu_) / R_, (_gv - cv_) / R_
rr_ = np.sqrt(dx_ ** 2 + dy_ ** 2)
crest = ((rr_ > 0.86) & (rr_ < 1.0)).astype(np.float32)
for j in range(3):
    a_ = math.pi / 2 + j * 2 * math.pi / 3
    cx_, cy_ = math.cos(a_) * 0.42, math.sin(a_) * 0.42
    # (a leaf: an ellipse along its own direction, pointed outward)
    px_, py_ = dx_ - cx_, dy_ - cy_
    along_ = px_ * math.cos(a_) + py_ * math.sin(a_)
    across_ = -px_ * math.sin(a_) + py_ * math.cos(a_)
    lf_ = ((along_ / 0.4) ** 2 + (across_ / 0.22) ** 2 < 1).astype(np.float32)
    rib_ = ((np.abs(across_) < 0.025) & (np.abs(along_) < 0.36)).astype(np.float32)
    crest = np.maximum(crest, lf_ * (1 - rib_))
crest = crest * (rr_ < 1.0)
leaf = leaf * (1 - 0.48 * crest[..., None])
leaf_n = image("goldleafN", to_normal((-crest).astype(np.float32), 6.0), data=True)
M["goldLeaf"] = pbr("KamiGoldLeaf", (1, 1, 1), tex=image("goldleaf", leaf), nrm=leaf_n, nrm_strength=1.0, rough=0.35, metal=0.75)


# (item 573: what the bays' gables are baked from (GABLE_HI) and onto (GABLE_LO), and what's made only so all after it is made as it was,
# then taken away (ROOF_DROP))
GABLE_HI, GABLE_LO, ROOF_DROP = [], [], []


def bay(tag, zc, width, body_h, ridge_h, depth=0.13):
    """one bay of the shrine: its body with a post at each corner, its pair of doors with the gold crest and corner plates, and its roof: two
    curved slopes of bark laid deep, each gable's bargeboards running up past the ridge as the crossed finials (one board each, the pair one
    piece where they cross), the gold ridge on top with the ridge logs across it"""
    out = []
    y0 = DY
    cx0 = BX + 0.005
    # (the body: a hollow box of boards, its inside a shadowed dark wood, a doorway cut in its front (the doors open into it))
    T_ = 0.005
    out.append(box(f"Kami{tag}WallBack", S(T_, body_h, width), P(cx0 + depth / 2 - T_ / 2, y0 + body_h / 2, zc), wood(), bev=0.001))
    for sz in (-1, 1):
        out.append(box(f"Kami{tag}WallSide{sz}", S(depth, body_h, T_), P(cx0, y0 + body_h / 2, zc + sz * (width / 2 - T_ / 2)), wood(), bev=0.001))
    out.append(box(f"Kami{tag}Floor", S(depth, T_, width), P(cx0, y0 + T_ / 2, zc), wood(), bev=0.0008))
    out.append(box(f"Kami{tag}Ceiling", S(depth, T_, width), P(cx0, y0 + body_h - T_ / 2, zc), wood(), bev=0.0008))
    OW, OH, OY = width * 0.66, body_h * 0.74, y0 + body_h * 0.46     # (the doorway: its width, height and middle)
    fzx = cx0 - depth / 2 + T_ / 2
    for sz in (-1, 1):
        sw = (width - OW) / 2
        out.append(box(f"Kami{tag}WallFront{sz}", S(T_, body_h, sw), P(fzx, y0 + body_h / 2, zc + sz * (OW / 2 + sw / 2)), wood(), bev=0.0008))
    out.append(box(f"Kami{tag}WallFrontTop", S(T_, y0 + body_h - (OY + OH / 2), OW), P(fzx, (OY + OH / 2 + y0 + body_h) / 2, zc), wood()))
    out.append(box(f"Kami{tag}WallFrontLow", S(T_, OY - OH / 2 - y0, OW), P(fzx, (OY - OH / 2 + y0) / 2, zc), wood()))
    # (inside, shadowed: dark boards behind and either side)
    out.append(box(f"Kami{tag}Inside", S(0.001, body_h - 2 * T_, width - 2 * T_), P(cx0 + depth / 2 - T_ - 0.0006, y0 + body_h / 2, zc), M["inside"], uv=0))
    if tag == "M":
        # (behind the god in the middle bay: a gilt back panel, gold leaf laid in squares with the waves (青海波) drawn faintly over it)
        gp = box(f"Kami{tag}GoldBack", S(0.001, body_h - 2 * T_ - 0.004, width - 2 * T_ - 0.004), P(cx0 + depth / 2 - T_ - 0.0012, y0 + body_h / 2, zc),
                 M["goldLeaf"], uv=0)
        face_uv(gp)
        out.append(gp)

    # (the posts at its corners, standing a little proud of the walls)
    for sx in (-1, 1):
        for sz in (-1, 1):
            out.append(box(f"Kami{tag}Pillar{sx}{sz}", S(0.009, body_h, 0.009), P(cx0 + sx * (depth / 2 - 0.002), y0 + body_h / 2, zc + sz * (width / 2 - 0.002)),
                           M["woodDark"], bev=0.001))
    # (a tie beam round it under the roof)
    out.append(box(f"Kami{tag}Beam", S(depth + 0.006, 0.008, width + 0.006), P(cx0, y0 + body_h - 0.006, zc), M["woodDark"], bev=0.001))
    # (the doors: two leaves in a frame on the front, a dark seam, the gold crest where they meet, a gold plate at each corner)
    fx = cx0 - depth / 2 - 0.0012
    # (the doorway's frame: four dark bars round it)
    for sz in (-1, 1):
        out.append(box(f"Kami{tag}DoorJamb{sz}", S(0.006, OH + 0.008, 0.006), P(fx, OY, zc + sz * (OW / 2 + 0.003)), M["woodDark"], bev=0.0006))
    for sv in (-1, 1):
        out.append(box(f"Kami{tag}DoorSill{sv}", S(0.006, 0.006, OW + 0.012), P(fx, OY + sv * (OH / 2 + 0.003), zc), M["woodDark"], bev=0.0006))
    # (the two door leaves, each hung from its outer edge (a hinge the game turns it about): the leaf, a gold plate at each corner, and half the
    # crest where they meet)
    DW = OW / 2
    for sd in (-1, 1):
        hinge = Vector(P(fx - 0.0025, OY, zc + sd * OW / 2))
        leaf = bpy.data.objects.new(f"Kami{tag}DoorLeaf{sd}", None)
        bpy.context.collection.objects.link(leaf)
        leaf.location = hinge
        kids = [box(f"Kami{tag}Door{sd}", S(0.0025, OH - 0.001, DW - 0.0006), P(fx - 0.0025, OY, zc + sd * (OW / 2 - DW / 2)), wood())]
        for sv in (-1, 1):
            # (square, as the game had kept them when it drew the doors wider (item 1131))
            kids.append(box(f"Kami{tag}DoorPlate{sd}{sv}", S(0.0012, 0.009, 0.009 / KZ()), P(fx - 0.0045, OY + sv * OH * 0.44, zc + sd * (OW / 2 - 0.006)), M["gold"], uv=0))
        # (the crest's half on this leaf: on the big middle doors the family crest, on the side bays a gold half disc at its meeting edge)
        if tag == "M":
            kids += crest_half(f"Kami{tag}Crest{sd}_", (fx - 0.0045, OY, zc), width * 0.085, sd)
        else:
            bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=width * 0.07, depth=0.002, location=P(fx - 0.0045, OY, zc), rotation=(0, math.pi / 2, 0))
            cr = active()
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
            # (kept: the half on this leaf's side of the meeting line)
            bpy.ops.mesh.bisect(plane_co=P(fx, OY, zc), plane_no=(0, -sd, 0), clear_inner=True)
            bpy.ops.object.mode_set(mode="OBJECT")
            kids.append(finish(cr, f"Kami{tag}Crest{sd}", M["gold"]))
        for k_ in kids:
            mw = k_.matrix_world.copy()
            k_.parent = leaf
            k_.matrix_world = mw
        out.append(leaf)
        out += kids
    out.append(box(f"Kami{tag}Lintel", S(0.012, 0.01, width * 0.9), P(fx - 0.004, y0 + body_h - 0.018, zc), M["woodDark"], bev=0.001))
    out.append(box(f"Kami{tag}LintelGold", S(0.002, 0.003, width * 0.9), P(fx - 0.0105, y0 + body_h - 0.022, zc), M["gold"], uv=0))

    # (the roof: the top surface down each slope from the ridge, sagging a little in the middle so its eaves sweep up (照り), laid deep. Item 573
    # (the owner's 「神棚的屋頂也可用Backing，不用用到太多面」): eight sections down each slope where it had twelve (the curve's chords 0.2 mm
    # off it, turning 3 degrees at each), and the faces where the two slopes' slabs meet back to back under the gold ridge taken off. The bark's
    # courses were tried in relief too (a normal map with the colour): in the room's toon light their painted edges came out fainter and broken
    # where they'd been crisp lines, so the slopes keep the colour alone)
    top = y0 + body_h
    run = depth / 2 + 0.03
    rise = ridge_h - top
    sag = rise * 0.14
    W = width + 0.04

    def y_top(s):
        return ridge_h + 0.012 - rise * s - sag * math.sin(math.pi * s)

    NS = 12
    NL = 8
    for sx in (-1, 1):
        vs, fs = [], []
        for i in range(NL + 1):
            s = i / NL
            for zz in (-W / 2, W / 2):
                vs.append(P(cx0 + sx * run * s, y_top(s), zc + zz))
        for i in range(NL):
            a = i * 2
            fs.append((a, a + 1, a + 3, a + 2) if sx > 0 else (a, a + 2, a + 3, a + 1))
        o = mesh_obj(f"Kami{tag}Roof{sx}", vs, fs, M["roof"], smooth_shade=True)
        me_ = o.data
        uvl = me_.uv_layers.new().data
        L = math.hypot(run, rise)
        for poly in me_.polygons:
            for li in poly.loop_indices:
                vi = me_.loops[li].vertex_index
                uvl[li].uv = (((vi % 2) - 0.5) * W / 0.12, (vi // 2) / NL * L / 0.12)
        # (the up side up, then made deep: the bark's thickness downward, its cut edge a paler brown)
        if me_.polygons[0].normal.z < 0:
            for poly in me_.polygons:
                poly.flip()
        o.data.materials.append(M["roofEdge"])
        sol = o.modifiers.new("t", "SOLIDIFY")
        sol.thickness = RT
        sol.offset = -1
        sol.material_offset_rim = 1
        sol.use_rim = True
        apply_mods(o)
        # (the rim along the ridge (both its upper corners there): back to back with the other slope's, inside the roof under the ridge; the
        # ridge's x where the shrine built wide has it, item 1131)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == 1 and sum(abs(v.co.x - T(cx0, 0)[0]) < 1e-6 for v in f.verts) >= 2],
                         context="FACES")
        bm.to_mesh(o.data)
        bm.free()
        # (item 901: its cut edges hard, the eaves' and the gable ends' (square to the slope), its run down the slope smooth (3 degrees a
        # section): smooth with its cuts, every point of it on an edge (two to a section), it leaned 45 to 55 degrees toward the gable ends and
        # the eaves; in the room's lights of the day it draws the same, its normals now right for any other)
        o.data.set_sharp_from_angle(angle=math.radians(45))
        out.append(o)

    # (the gable ends: wood up under the roof, following its curve. Item 573: all of it (the hinoki boards, the beam along its foot, the round
    # logs laid one on another) made only to be baked from: a panel at each gable where the logs' faces were takes their relief and colour
    # (gable_bake, once the three bays are up), and they're taken away. A side bay's inner gable has no panel: it's inside the middle bay's
    # body and under its roof, where it can't be seen. Each made as it was, so the boards' turn of the three hinokis (wood()) and the grain's
    # offsets (jit) after them fall as they did)
    for sz in (-1, 1):
        inner = zc != 0 and sz * zc < 0
        zz = zc + sz * (width / 2 - 0.004)
        pts = [(cx0 - run * 0.92, top), (cx0 + run * 0.92, top)]
        for i in range(NS, -1, -1):
            s = i / NS * 0.92
            pts.append((cx0 + run * s, max(top + 0.001, y_top(s) - RT - 0.002)))
        for i in range(1, NS + 1):
            s = i / NS * 0.92
            pts.append((cx0 - run * s, max(top + 0.001, y_top(s) - RT - 0.002)))
        g_ = mesh_obj(f"Kami{tag}Gable{sz}", [P(x, y, zz) for x, y in pts[:-1]], [tuple(range(len(pts) - 1))], wood())
        sol = g_.modifiers.new("t", "SOLIDIFY"); sol.thickness = 0.005; sol.offset = 0
        apply_mods(g_)
        uv_grain(g_, 0.15)
        ROOF_DROP.append(g_)
        # (and out under the bargeboards, the gable's face filled with round logs laid across it, a darker wood, one on another from the tie
        # beam up to the ridge, each as long as the roof's underside lets it be at its height, so the whole triangle is filled)
        zf = zc + sz * (W / 2 - 0.001)
        hi_ = [box(f"Kami{tag}GableBeam{sz}", S(2 * run * 0.98, 0.007, 0.006), P(cx0, top + 0.0035, zf), M["woodDark"], bev=0.0006)]
        under = lambda s_: y_top(s_) - RT * 0.55  # noqa: E731

        def reach(y):
            # (how far out from the middle the roof's underside comes down to y: the s where it's at y)
            lo, hi = 0.0, 1.0
            if under(0) <= y:
                return 0.0
            for _ in range(30):
                mid_ = (lo + hi) / 2
                if under(mid_) > y:
                    lo = mid_
                else:
                    hi = mid_
            return lo
        BH = 0.0075
        y = top + 0.007
        i = 0
        while y + BH * 0.5 < under(0):
            hw = run * reach(min(y + BH, under(0) - 0.0005))
            if hw < 0.002:
                break
            lg_ = cyl(f"Kami{tag}GableLog{sz}{i}", BH / 2, 2 * hw * KX(), P(cx0, y + BH / 2, zf), M["woodDark"], rot=(0, math.pi / 2, 0), verts=12)
            uv_grain(lg_, 0.08)
            hi_.append(lg_)
            y += BH
            i += 1
        if inner:
            ROOF_DROP.extend(hi_)
            continue
        # (the panel: its face at the logs' outer line (2.8 mm past the roof's end), its outline up to where they meet the roof's underside,
        # in bands across it (a triangle at its peak, never a fan); and behind the logs for the bake a board of the shadowed dark, so the gaps
        # between their cut ends and the roof bake dark as they showed)
        lv = [0.0] + [i_ / NL for i_ in range(1, NL)] + [0.98]
        za, zb_ = zc + sz * (W / 2 + 0.0028), zc + sz * (W / 2 - 0.0048)
        for zp, kind in ((za, "panel"), (zb_, "back")):
            vs_ = [P(cx0, under(0), zp)]
            for s_ in lv[1:]:
                vs_ += [P(cx0 - run * s_, under(s_), zp), P(cx0 + run * s_, under(s_), zp)]
            vs_ += [P(cx0 - run * 0.98, top, zp), P(cx0 + run * 0.98, top, zp)]
            fs_ = [(0, 1, 2)] + [(1 + 2 * j, 3 + 2 * j, 4 + 2 * j, 2 + 2 * j) for j in range(len(lv) - 1)]
            o_ = mesh_obj(f"Kami{tag}Gable{kind}{sz}", vs_, fs_, M["inside"] if kind == "back" else M["woodDark"])
            # (facing out from the gable)
            if (o_.data.polygons[0].normal.y * -sz) < 0:
                for pl in o_.data.polygons:
                    pl.flip()
                o_.data.update()
            if kind == "back":
                hi_.append(o_)
            else:
                GABLE_LO.append({"obj": o_, "box": (T(cx0 - run * 0.98, 0)[0], T(cx0 + run * 0.98, 0)[0], top, under(0))})
        GABLE_HI.extend(hi_)
    # (the bargeboards and the crossed finials (千木): at each gable, each slope's board runs from the eave up along the roof's edge and on
    # past the ridge, straight, as one finial; the two cross over the ridge as one piece of wood (joined where they cross))
    tan0 = -(rise + sag * math.pi)  # (the slope's rise per unit of s at the ridge)
    CH = 0.032  # (how far each finial reaches past the ridge, along x: a short crossing, not a tall one)
    # (a side bay's inner gable tucks under the middle bay's roof: no finials there, they'd come up through it)
    # (item 573: down the slope in its eight sections, and past the ridge in one, straight as it was (it had four there, on one line); their
    # inside face half a millimetre off the roof's end, not on it)
    for sz in ((-1, 1) if zc == 0 else (1 if zc > 0 else -1,)):
        zg = zc + sz * (W / 2 + 0.003)
        boards = []
        for sx in (-1, 1):
            pts = []
            for i in range(NL, -1, -1):
                s = i / NL
                pts.append((cx0 + sx * run * s, y_top(s) - RT * 0.35))
            # (on past the ridge, straight on along the slope's line there)
            e = CH / run
            pts.append((cx0 - sx * run * e, y_top(0) - RT * 0.35 - tan0 * e))
            boards.append(strip(f"Kami{tag}Chigi{sz}{sx}", pts, 0.014, zg, 0.005, wood()))
        a, b = boards
        mod = a.modifiers.new("u", "BOOLEAN")
        mod.operation = "UNION"
        mod.object = b
        mod.solver = "EXACT"
        apply_mods(a)
        if len(a.data.vertices) > 8:
            bpy.data.objects.remove(b)
            a.name = f"Kami{tag}Chigi{sz}"
            uv_grain(a, 0.12)
            out.append(a)
        else:
            out += [a, b]
    # (the gold ridge on the roof's top, the logs across it with gold caps)
    # (item 573: its edges bevelled once, not in two steps: 44 triangles, it was 108)
    rg_ = box(f"Kami{tag}Ridge", S(0.016, 0.01, W + 0.004), P(cx0, ridge_h + 0.014, zc), M["gold"], uv=0)
    bevel(rg_, 0.002, 1, angle=False)
    apply_mods(rg_)
    out.append(rg_)
    # (the ridge logs (鰹木): spaced well apart along the ridge, each a log swelling in the middle and tapering to its ends like a cigar, its
    # grain running along it, a gold cap on each end)
    n = 3 if width > 0.12 else 2
    gap = width * (0.32 if n == 3 else 0.55)
    LL = 0.05 * KX()   # (item 1131: as long as the shallower roof is deep, round across)
    for k in range(n):
        z = zc + (k - (n - 1) / 2) * gap
        # (item 573: eight round (twelve), three cuts along it (four), its ends taken off inside the gold caps: 64 triangles, it was 140)
        lg = cyl(f"Kami{tag}Katsuogi{k}", 0.0068, LL, P(cx0, ridge_h + 0.025, z), M["woodDark"], rot=(0, math.pi / 2, 0), verts=8)
        bpy.ops.object.select_all(action="DESELECT"); lg.select_set(True); bpy.context.view_layer.objects.active = lg
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT")
        bpy.ops.mesh.select_mode(type="EDGE")
        bpy.ops.object.mode_set(mode="OBJECT")
        for e in lg.data.edges:
            v0, v1 = lg.data.vertices[e.vertices[0]].co, lg.data.vertices[e.vertices[1]].co
            e.select = abs(v0.x - v1.x) > LL * 0.5
        # (three cuts along it for its swell: eight with twenty round made each log 396 triangles, four with twelve 140)
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.subdivide(number_cuts=3); bpy.ops.object.mode_set(mode="OBJECT")
        for vt in lg.data.vertices:
            u_ = vt.co.x / (LL / 2)
            k_ = 1 - 0.2 * u_ * u_
            vt.co.y *= k_
            vt.co.z *= k_
        lg.data.update()
        bm = bmesh.new()
        bm.from_mesh(lg.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(abs(v.co.x) > LL / 2 - 1e-6 for v in f.verts)], context="FACES")
        bm.to_mesh(lg.data)
        bm.free()
        for poly in lg.data.polygons:
            poly.use_smooth = True
        uv_grain(lg, 0.06)
        out.append(lg)
        for sx in (-1, 1):
            # (item 573: eight round (twelve), the face against the log taken off: 22 triangles, they were 44)
            cp_ = cyl(f"Kami{tag}KatsuogiCap{k}{sx}", 0.0058, 0.0045 * KX(), P0(T(cx0, z)[0] + sx * (LL / 2 - 0.0005 * KX()), ridge_h + 0.025, T(cx0, z)[1]), M["gold"], rot=(0, math.pi / 2, 0), verts=8)
            bm = bmesh.new()
            bm.from_mesh(cp_.data)
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z * sx < -0.9], context="FACES")
            bm.to_mesh(cp_.data)
            bm.free()
            out.append(cp_)
    return out


parts += bay("M", 0.0, 0.15, 0.165, 0.28)
for sz in (-1, 1):
    parts += bay(f"S{sz}", sz * 0.112, 0.07, 0.125, 0.215, depth=0.112)


def gable_bake():
    """(item 573) the four gables' panels given the logs laid across them: their relief (a normal map) and their colour, darkened in the
    grooves between the logs as the relief turns away, baked from the pieces at each gable onto one picture for the four, all at one scale
    (2.6 pixels to a millimetre of the shrine's: a log 19 across); those pieces then taken away, and the panels made as deep as the logs were,
    back from their faces (their rim along the top, inside the roof, taken off). Some 40 triangles a gable, where its boards, beam and logs
    were near 700"""
    GW, GH, K = 1024, 512, 2600.0
    for i, g in enumerate(GABLE_LO):
        x0, x1, ya, yb = g["box"]
        u0 = (i % 2) * 0.5 + (0.5 - (x1 - x0) * K / GW) / 2
        v0 = (i // 2) * 0.5 + (0.5 - (yb - ya) * K / GH) / 2
        me_ = g["obj"].data
        uvl = me_.uv_layers.new().data
        for pl in me_.polygons:
            for li in pl.loop_indices:
                co = me_.vertices[me_.loops[li].vertex_index].co
                uvl[li].uv = (u0 + (co.x - x0) * K / GW, v0 + (co.z - ya) * K / GH)
    lo = join([g["obj"] for g in GABLE_LO], "KamiGablePanels")
    img_c = bpy.data.images.new("KamiGableColor", GW, GH)
    img_n = bpy.data.images.new("KamiGableNormal", GW, GH)
    img_n.colorspace_settings.name = "Non-Color"
    bm_ = bpy.data.materials.new("KamiGableBake")
    bm_.use_nodes = True
    tn = bm_.node_tree.nodes.new("ShaderNodeTexImage")
    lo.data.materials.clear()
    lo.data.materials.append(bm_)
    sc_ = bpy.context.scene
    sc_.render.engine = "CYCLES"
    sc_.cycles.device = "CPU"
    sc_.cycles.samples = 16
    bpy.ops.object.select_all(action="DESELECT")
    for o in GABLE_HI:
        # (each log round about its length and its ends flat: smoothed across its ends too, its every side's shading leant along it, end to end)
        if "GableLog" in o.name:
            for pl in o.data.polygons:
                pl.use_smooth = abs(pl.normal.z) < 0.9
        o.select_set(True)
    lo.select_set(True)
    bpy.context.view_layer.objects.active = lo

    def bake(kind, img, **kw):
        tn.image = img
        bm_.node_tree.nodes.active = tn
        # (from a millimetre out from each panel's face, in as far as the dark board behind the logs (7.6 mm))
        bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=0.001, max_ray_distance=0.01, margin=8, **kw)

    bake("NORMAL", img_n, normal_space="TANGENT")
    sc_.render.bake.use_pass_direct = False
    sc_.render.bake.use_pass_indirect = False
    sc_.render.bake.use_pass_color = True
    bake("DIFFUSE", img_c, pass_filter={"COLOR"})
    # (each log darkening as it turns away from the face toward the next, and along its top and bottom edges a dark line, as the room's ink drew
    # round each log when they were pieces of their own (some 0.8 mm of its 7.5 across, three pixels))
    nrm_ = np.array(img_n.pixels[:], np.float32).reshape(GH, GW, 4)
    col_ = np.array(img_c.pixels[:], np.float32).reshape(GH, GW, 4)
    nz_ = np.clip(nrm_[..., 2] * 2 - 1, 0, 1)
    edge_ = 1 - smooth(0.42, 0.62, nz_)
    col_[..., :3] *= (0.55 + 0.45 * smooth(0.6, 0.98, nz_))[..., None]
    col_[..., :3] = col_[..., :3] * (1 - 0.9 * edge_[..., None]) + np.array(lin("#1a120c"), np.float32) * 0.9 * edge_[..., None]
    img_c.pixels.foreach_set(col_.ravel())
    img_c.pack()
    img_n.pack()
    M["gable"] = pbr("KamiRoofGable", (1, 1, 1), tex=img_c, nrm=img_n, nrm_strength=1.0, rough=0.6)
    lo.data.materials.clear()
    lo.data.materials.append(M["gable"])
    sc_.render.engine = "BLENDER_EEVEE"
    for o in GABLE_HI + ROOF_DROP:
        bpy.data.objects.remove(o)
    sol = lo.modifiers.new("t", "SOLIDIFY")
    sol.thickness = 0.0075
    sol.offset = -1
    apply_mods(lo)
    tops = [ga["box"][2] for ga in GABLE_LO]
    bm = bmesh.new()
    bm.from_mesh(lo.data)
    # (the rim along each one's top (none of its corners on a panel's foot): inside the roof)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.normal.y) < 0.5 and all(min(abs(v.co.z - t_) for t_ in tops) > 1e-5 for v in f.verts)],
                     context="FACES")
    bm.to_mesh(lo.data)
    bm.free()
    for pl in lo.data.polygons:
        pl.use_smooth = False
    return lo


parts.append(gable_bake())

_su2, _sv2 = grid01(256)
straw = mix((0.9, 0.8, 0.6), (0.78, 0.66, 0.47), fbm(256, 60, 2, 3))
straw = mix(straw, (0.58, 0.5, 0.38), (np.sin((_su2 * 160 + fbm(256, 6, 2, 3) * 3) * math.pi * 2) > 0.7).astype(np.float32) * 0.25)
straw = mix(straw, (0.95, 0.92, 0.84), (np.sin((_su2 * 230 + 0.3) * math.pi * 2) > 0.85).astype(np.float32) * 0.2)
M["straw"] = pbr("KamiStraw", (1, 1, 1), tex=image("straw", straw), rough=0.8)
M["shide"] = pbr("KamiShide", lin("#fbfaf4"), rough=0.75)

# (a pair of gohei (御幣) standing either side of the god in the middle bay: a plain wooden wand on a small black stand, the white paper
# folded in zigzags hanging both sides from its top)
GX = BX + 0.005 + 0.13 / 2 - 0.022
for sz in (-1, 1):
    gz = sz * 0.052
    parts.append(box(f"KamiGoheiStand{sz}", S(0.012, 0.004, 0.012), P(GX, DY + 0.002, gz), M["woodDark"], bev=0.0006, uv=0))
    parts.append(cyl(f"KamiGoheiWand{sz}", 0.0011, 0.112, P(GX, DY + 0.004 + 0.056, gz), M["wood"][0]))
    for side in (-1, 1):
        for j in range(4):
            parts.append(box(f"KamiGoheiShide{sz}{side}{j}", S(0.0004, 0.0085, 0.0055),
                             P(GX - 0.0012, DY + 0.104 - 0.0045 - j * 0.0073, gz + side * (0.0036 + (0.0024 if j % 2 else 0))), M["shide"], uv=0))

_K[0] = False
# =====================================================================
# Inside: in the middle bay a little stone Ebisu (恵比寿), seated, round and smiling under his folded eboshi, a sea bream under his left arm
# and his fishing rod over his right shoulder, carved from one grey granite; in each side bay a talisman (御札) in its paper wrapper,
# stood against the back wall
# =====================================================================
_gu, _gv = grid01(512)
# (granite: grey with black and white grains, weathered: paler where it's been rubbed smooth, a little lichen green-grey low down, its face
# pitted (the relief a normal map))
_gr = fbm(512, 14, 14, 5)
granite = mix((0.62, 0.61, 0.58), (0.5, 0.49, 0.47), _gr)
granite = mix(granite, (0.22, 0.21, 0.2), (fbm(512, 110, 110, 2) > 0.66).astype(np.float32) * 0.65)
granite = mix(granite, (0.86, 0.84, 0.8), (fbm(512, 130, 130, 2) > 0.73).astype(np.float32) * 0.55)
granite = mix(granite, (0.52, 0.55, 0.47), smooth(0.62, 0.85, fbm(512, 5, 5, 4)) * 0.3)
pits = fbm(512, 90, 90, 3)
M["stone"] = pbr("KamiStone", (1, 1, 1), tex=image("granite", granite), nrm=image("graniteN", to_normal((pits * 0.6 + _gr * 0.4).astype(np.float32), 5.0), data=True),
                 nrm_strength=0.9, rough=0.82)
M["stoneDark"] = pbr("KamiStoneDark", lin("#34312d"), rough=0.9)
eb = []
carve = []


def blob(name, at, r, rot=(0, 0, 0), seg=32, rings=20, into=None):
    """an ellipsoid of the stone, at (game frame), radii (x, y, z), turned (Blender euler)"""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=seg, ring_count=rings, location=P(*at), rotation=rot)
    o = active()
    o.scale = S(*r)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    (carve if into is None else into).append(o)
    return o


def ebtube(name, pts, r, mat_, ring=8):
    """a thin rod through pts (game frame), r thick: one smooth sweep along a curve through them, its ends rounded off"""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for i, q in enumerate(pts):
        sp.points[i].co = (*P(*q), 1)
    sp.use_endpoint_u = True
    sp.order_u = min(3, len(pts))
    cu.bevel_depth = r
    # (eight round and two steps a span: a crescent a few millimetres long was 764 triangles at twelve and six)
    cu.bevel_resolution = 1
    cu.resolution_u = 2
    cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return finish(active(), name, mat_)


# ---- the figure, modelled in rounded parts, then fused and smoothed into one carving (as cut from one stone, no seams)
# (the rock he sits on: low, rough, wider than him)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1, location=P(0, 0.006, 0))
rk = active()
rk.scale = S(0.036, 0.009, 0.034)
bpy.ops.object.transform_apply(scale=True)
_rr = np.random.default_rng(8)
for vt in rk.data.vertices:
    vt.co += vt.co.normalized() * float(_rr.normal(0, 0.0012))
    vt.co.z = max(vt.co.z, -0.0055 + 0.006)
carve.append(rk)
# (his legs under the robe: the left folded flat across, the right knee raised in front, its bare foot planted on the rock, toes and all)
blob("LegL", (-0.008, 0.016, 0.006), (0.024, 0.009, 0.022))
blob("KneeR", (-0.019, 0.03, -0.013), (0.011, 0.012, 0.01))
blob("ShinR", (-0.026, 0.02, -0.015), (0.007, 0.012, 0.0075))
blob("FootR", (-0.031, 0.012, -0.015), (0.009, 0.0045, 0.008))
for _k in range(5):
    blob(f"Toe{_k}", (-0.0395, 0.0125, -0.0195 + _k * 0.0022), (0.0016, 0.0016, 0.0013))
# (the round belly and chest under the robe, its hem flaring over the legs)
blob("Belly", (-0.004, 0.034, 0), (0.021, 0.02, 0.024))
blob("Chest", (0.002, 0.046, 0), (0.018, 0.014, 0.021))
# (wide sleeves hanging at his sides)
blob("SleeveL", (-0.002, 0.034, 0.022), (0.012, 0.016, 0.009), rot=(0.25, 0, 0))
blob("SleeveR", (-0.004, 0.04, -0.022), (0.012, 0.014, 0.009), rot=(-0.3, 0, 0))
# (his hands: the left under the fish, holding it up at his chest; the right at his side gripping the rod)
blob("HandL", (-0.02, 0.04, 0.014), (0.005, 0.0045, 0.005))
blob("HandR", (-0.019, 0.04, -0.024), (0.0048, 0.0052, 0.0048))
# (the head: round and full, heavy cheeks, a little nose, long earlobes (福耳), a hint of chin)
blob("Head", (-0.002, 0.066, 0), (0.0145, 0.0148, 0.0155))
# (as the stone Ebisu by a shrine's gate: big round cheeks pushed up by his laugh, puffed under the eyes, a round nose, a full jowl; no
# beard)
blob("CheekL", (-0.0118, 0.0605, 0.0079), (0.0074, 0.0068, 0.0069))
blob("CheekR", (-0.0118, 0.0605, -0.0079), (0.0074, 0.0068, 0.0069))
for sz_ in (-1, 1):
    blob(f"UnderEye{sz_}", (-0.0148, 0.0655, sz_ * 0.0058), (0.0026, 0.0016, 0.0034))
blob("Nose", (-0.0162, 0.0637, 0), (0.0031, 0.0029, 0.0033))
blob("Chin", (-0.0105, 0.0525, 0), (0.0078, 0.0045, 0.0095))
for sz in (-1, 1):
    blob(f"Ear{sz}", (0.0, 0.064, sz * 0.0155), (0.0032, 0.0075, 0.0022))
    blob(f"Lobe{sz}", (-0.001, 0.057, sz * 0.0158), (0.0034, 0.0034, 0.0026))
# (the eboshi: tall, folded, leaning back off the crown, its crease and its tip turned forward)
blob("Hat", (0.006, 0.082, 0), (0.015, 0.012, 0.0115), rot=(0, -0.35, 0))
blob("HatTop", (0.008, 0.093, 0), (0.009, 0.007, 0.0095), rot=(0, -0.5, 0))
blob("HatTip", (-0.004, 0.097, 0), (0.006, 0.0045, 0.0075))
# (the sea bream held up at his chest in his left hand, head up and out: plump, its back fin, its tail fanned below)
tai_parts = []
blob("Tai", (-0.022, 0.052, 0.015), (0.0048, 0.017, 0.0095), rot=(0.25, 0, 0), into=tai_parts)
blob("TaiFin", (-0.022, 0.054, 0.0255), (0.0016, 0.011, 0.003), rot=(0.25, 0, 0), into=tai_parts)
blob("TaiTail", (-0.021, 0.035, 0.0105), (0.0018, 0.0045, 0.0085), rot=(0.25, 0, 0), into=tai_parts)
carve += tai_parts
# (fused: a mesh by voxels round all of it, smoothed, then thinned to a sensible count)
for o in carve:
    finish(o, o.name, M["stone"])
fig = join(carve, "KamiEbisuFigure")
# ---- the carving made twice: a fine one, every detail cut into it (the eyes, brows and smile, the collar, the beard's strands, the robe's
# folds, the hat's crease, the fish's scales and gill, the toes), and a light one for the game; the fine one's relief and its shadowed hollows
# are baked into the light one's pictures (a normal map, and its colour darkened in the cuts), so it looks carved but costs little
fig.data.remesh_voxel_size = 0.00045
bpy.ops.object.select_all(action="DESELECT"); fig.select_set(True); bpy.context.view_layer.objects.active = fig
bpy.ops.object.voxel_remesh()
sm = fig.modifiers.new("s", "SMOOTH"); sm.factor = 0.6; sm.iterations = 8
apply_mods(fig)
FX = -0.0163


def arcpts(cz, cy, w, h, n=9, up=True, x=FX):
    return [(x - 0.0006 * (1 - u * u), cy + (h * (1 - u * u) if up else -h * (1 - u * u)), cz + u * w / 2) for u in [-1 + 2 * i / (n - 1) for i in range(n)]]


# (each cut: a line through the game frame, how wide and how deep)
CUTS = []
for sz in (-1, 1):
    CUTS.append((arcpts(sz * 0.006, 0.0675, 0.0072, 0.0024), 0.0009, 0.0015))       # (closed, laughing eyes: deep crescents)
    CUTS.append((arcpts(sz * 0.006, 0.0668, 0.0068, -0.0008), 0.0004, 0.0005))      # (the lower lid's crease under each)
    CUTS.append((arcpts(sz * 0.0062, 0.0728, 0.0074, 0.0021, x=FX + 0.0012), 0.0009, 0.0011))   # (high arched brows)
    # (the laugh lines: from beside the nose round the cheeks to the corners of the mouth)
    CUTS.append(([(-0.0162, 0.0632, sz * 0.0035), (-0.0158, 0.0598, sz * 0.0072), (-0.0148, 0.0565, sz * 0.0082)], 0.0005, 0.0006))
    CUTS.append(([(-0.0168, 0.0515, sz * 0.0085), (-0.0205, 0.0435, sz * 0.0025), (-0.0238, 0.0365, -sz * 0.0035)], 0.0006, 0.0006))  # (the collar)
# (the wide open laugh: its upper lip a broad curve, the lower a deeper one, the mouth cut in between them)
CUTS.append((arcpts(0.0, 0.0592, 0.0148, 0.0018, up=False, x=FX + 0.0006), 0.0008, 0.0012))
CUTS.append((arcpts(0.0, 0.0576, 0.0118, 0.0034, up=False, x=FX + 0.0008), 0.0011, 0.0016))
CUTS.append(([(-0.004, 0.088, 0.0), (0.006, 0.096, 0.0), (0.012, 0.093, 0.0)], 0.0008, 0.00035))   # (the eboshi's crease, shallow)
for k in range(4):                                       # (folds of the robe over the knee and the lap, curving down)
    z0 = -0.004 + k * 0.006
    CUTS.append(([(-0.012, 0.03 - k * 0.002, z0), (-0.021, 0.022 - k * 0.002, z0 - 0.004), (-0.028, 0.017 - k * 0.001, z0 - 0.006)], 0.0005, 0.0006))
for sd in (-1, 1):                                       # (and down the sleeves)
    for k in range(3):
        CUTS.append(([(-0.004 + k * 0.004, 0.044, sd * 0.024), (-0.006 + k * 0.004, 0.034, sd * 0.027), (-0.008 + k * 0.004, 0.026, sd * 0.026)], 0.0005, 0.0005))
CUTS.append(([(-0.0272, 0.06, 0.0125), (-0.0276, 0.058, 0.0165), (-0.0272, 0.0585, 0.021)], 0.00035, 0.0005))   # (the fish's gill)
for k in range(4):                                       # (between the toes)
    zz = -0.0184 + k * 0.0022
    CUTS.append(([(-0.0405, 0.0135, zz), (-0.036, 0.0125, zz)], 0.00025, 0.00035))


def seg_dist(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-12)))
    return (p - (a + ab * t)).length


cut_segs = []
for pts, w, d in CUTS:
    vv = [Vector(P(*q)) for q in pts]
    for i in range(len(vv) - 1):
        cut_segs.append((vv[i], vv[i + 1], w, d))
fig.data.update()
me_ = fig.data
nv = len(me_.vertices)
co_ = np.empty(nv * 3, np.float32); me_.vertices.foreach_get("co", co_); co_ = co_.reshape(nv, 3)
nr_ = np.empty(nv * 3, np.float32); me_.vertices.foreach_get("normal", nr_); nr_ = nr_.reshape(nv, 3)
push = np.zeros(nv, np.float32)
for a_, b_, w, d in cut_segs:
    A = np.array(a_, np.float32); B = np.array(b_, np.float32); AB = B - A
    t_ = np.clip(((co_ - A) @ AB) / max(float(AB @ AB), 1e-12), 0, 1)
    dd = np.linalg.norm(co_ - (A + t_[:, None] * AB), axis=1)
    push = np.maximum(push, np.where(dd < w, d * (1 - (dd / w) ** 2), 0))
# (the fish's scales: a lattice of little round bumps over its side)
gx, gy, gz = co_[:, 0], co_[:, 2], -co_[:, 1]
on = (gx > -0.03) & (gx < -0.016) & (gy > 0.04) & (gy < 0.068) & (gz > 0.006) & (gz < 0.027)
u_ = gy / 0.0024
v_ = gz / 0.0024 + np.where(np.floor(u_).astype(int) % 2 == 1, 0.5, 0.0)
push = push - np.where(on, 0.00018 * (np.cos(2 * np.pi * u_) * 0.5 + 0.5) * (np.cos(2 * np.pi * v_) * 0.5 + 0.5), 0)
co_ = co_ - nr_ * push[:, None]
me_.vertices.foreach_set("co", co_.ravel())
me_.update()
hi = fig
hi.name = "KamiEbisuHigh"
# (the light one: the same carving thinned to a few thousand triangles, unwrapped flat for its own pictures (item 584, the owner's, 2026-11-22:
# 「惠比壽石像幫我回到前一版本」: as it was before item 552, which thinned it from a copy remade by voxels first, his back whole: it came out
# rounder and duller, his outline broken up round the fish and his arm)
lo = hi.copy(); lo.data = hi.data.copy(); bpy.context.collection.objects.link(lo)
# (item 610, the owner's, 2026-11-23: 「惠比壽的模型還沒修，能否回到一開始的版本，高模版本」: the fine carving itself, thinned only as far as
# its look holds (EBISU_TRIS triangles), his back whole. Thinned to 1,800 (item 59) it came out with points and holes where the carving's folded
# faces collapsed, and with his back taken off the ink's shell showed through it in black shards from the side (items 552, 584 tried other
# ways round that and the owner said it still wasn't right). He's drawn only with the shrine's doors open (item 567), so his cost is paid
# only then; the colour, the relief and the hollows' shadow still baked from the fine one, so his stone and his cuts read as before)
EBISU_TRIS = 24000
dc = lo.modifiers.new("d", "DECIMATE"); dc.ratio = EBISU_TRIS / max(1, sum(len(p.vertices) - 2 for p in hi.data.polygons))
apply_mods(lo)
lo.data.update()
print("EBISU_LOW", len(lo.data.polygons), "faces", sum(len(p.vertices) - 2 for p in lo.data.polygons), "tris")
bpy.ops.object.select_all(action="DESELECT"); lo.select_set(True); bpy.context.view_layer.objects.active = lo
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(55), island_margin=0.012)
bpy.ops.object.mode_set(mode="OBJECT")
for pl in lo.data.polygons:
    pl.use_smooth = True
# (the fine one wears the granite as it would (cube-projected), so its colour can be baked across too)
bpy.ops.object.select_all(action="DESELECT"); hi.select_set(True); bpy.context.view_layer.objects.active = hi
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.cube_project(cube_size=0.06); bpy.ops.object.mode_set(mode="OBJECT")
# (only the granite's colour, not its pitting: the normal map is to carry the carving, the stone's grain is left to the colour)
_hm = pbr("EbisuHiBake", (1, 1, 1), tex=bpy.data.images["granite"], rough=0.85)
# (laid on by a blended box projection from the object's own coordinates: no seam where one face of the box gives way to the next)
for _n in _hm.node_tree.nodes:
    if _n.type == "TEX_IMAGE":
        _n.projection = "BOX"; _n.projection_blend = 0.35
        _tc = _hm.node_tree.nodes.new("ShaderNodeTexCoord"); _mp = _hm.node_tree.nodes.new("ShaderNodeMapping")
        _mp.inputs["Scale"].default_value = (1 / 0.06, 1 / 0.06, 1 / 0.06)
        _hm.node_tree.links.new(_tc.outputs["Object"], _mp.inputs["Vector"]); _hm.node_tree.links.new(_mp.outputs["Vector"], _n.inputs["Vector"])
hi.data.materials.clear(); hi.data.materials.append(_hm)
BK = 2048
img_n = bpy.data.images.new("EbisuNormal", BK, BK, float_buffer=False); img_n.colorspace_settings.name = "Non-Color"
img_c = bpy.data.images.new("EbisuColor", BK, BK)
img_a = bpy.data.images.new("EbisuAO", BK, BK); img_a.colorspace_settings.name = "Non-Color"
bake_mat = bpy.data.materials.new("EbisuBake"); bake_mat.use_nodes = True
tn = bake_mat.node_tree.nodes.new("ShaderNodeTexImage")
lo.data.materials.clear(); lo.data.materials.append(bake_mat)
sc_ = bpy.context.scene
sc_.render.engine = "CYCLES"; sc_.cycles.device = "CPU"; sc_.cycles.samples = 24
# (the shadow in the hollows from the carving alone, within a few millimetres: not the whole shrine darkening it from round about)
if sc_.world is None:
    sc_.world = bpy.data.worlds.new("EbisuBakeWorld")
sc_.world.light_settings.distance = 0.006
bpy.ops.object.select_all(action="DESELECT"); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo


def bake(kind, img, **kw):
    tn.image = img
    bake_mat.node_tree.nodes.active = tn
    bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=0.003, max_ray_distance=0.012, margin=8, **kw)


bake("NORMAL", img_n, normal_space="TANGENT")
sc_.render.bake.use_pass_direct = False; sc_.render.bake.use_pass_indirect = False; sc_.render.bake.use_pass_color = True
# (the face drawn in dark lines over the carving, so it reads from across the room and not only up close in the relief: closed smiling eyes,
# brows, the wide smile; and the fish's eye. Item 610 (the owner's: 「回到一開始的版本，高模版本」): tubes over the carving again, as he was
# first made, with their ink round them: item 59 had painted them into his colour from tubes made only to be baked from, and on the fine
# carving (its eyes and smile cut deep) the tubes stood in front of the cuts and baked faint)
_lines = []
_lm = pbr("KamiEbisuLine", lin("#161412"), rough=0.9)
for sz in (-1, 1):
    _lines.append(ebtube(f"KamiEbisuEye{sz}", arcpts(sz * 0.006, 0.0675, 0.0072, 0.0024, x=FX - 0.0004), 0.0006, _lm, ring=6))
    _lines.append(ebtube(f"KamiEbisuBrow{sz}", arcpts(sz * 0.0062, 0.0728, 0.0074, 0.0021, x=FX + 0.0008), 0.0005, _lm, ring=6))
_lines.append(ebtube("KamiEbisuSmile", arcpts(0.0, 0.0576, 0.0118, 0.0034, up=False, x=FX + 0.0003), 0.0008, _lm, ring=6))
_lines.append(cyl("KamiEbisuTaiEye", 0.0016, 0.001, P(-0.027, 0.064, 0.018), _lm, rot=(0, math.pi / 2, 0), verts=10))
bpy.ops.object.select_all(action="DESELECT")
hi.select_set(True)
lo.select_set(True); bpy.context.view_layer.objects.active = lo
bake("DIFFUSE", img_c, pass_filter={"COLOR"})
bpy.ops.object.select_all(action="DESELECT"); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo


def _shrine_as_modelled(back):
    """(item 1131) the shrine built so far (its every mesh, in the world) taken back to the size it was modelled at before it was built as wide
    as the game draws it (back=True), or out to that again (back=False): his hollows' shadow (the AO bake, the one bake that sees what's
    round him) is baked with the shrine about him as it always was, so his colour comes out as it was (built wide, the bay's front wall stood
    where he's baked, and darkened 6% of his picture by up to a third)"""
    for o in parts:
        if o.type != "MESH":
            continue
        mw = o.matrix_world.copy()
        inv = mw.inverted()
        for vt in o.data.vertices:
            w = mw @ vt.co
            if back:
                w.x, w.y = SHRINE_PIVOT + (w.x - SHRINE_PIVOT) / SHRINE_DEEP, w.y / SHRINE_WIDE
            else:
                w.x, w.y = SHRINE_PIVOT + (w.x - SHRINE_PIVOT) * SHRINE_DEEP, w.y * SHRINE_WIDE
            vt.co = inv @ w
        o.data.update()


_shrine_as_modelled(True)
bake("AO", img_a)
_shrine_as_modelled(False)
# (the colour darkened where the shadows gather in the cuts and hollows, so they read as carved even under flat light)
col = np.array(img_c.pixels[:], np.float32).reshape(BK, BK, 4)
ao = np.array(img_a.pixels[:], np.float32).reshape(BK, BK, 4)[..., :1]
# (no darker than 60% (item 60, 2026-11-14): down to 35% the groove where the chest's ball meets the belly's baked into a dark band across
# him, the owner saw it; the carved hollows still read at 60%)
col[..., :3] *= 0.6 + 0.4 * np.clip(ao, 0, 1) ** 1.4
# (item 799: baked at BK, kept at EB_OUT, each four pixels averaged into one (the normals' directions averaged and made whole again): he's
# some 60 to 160 pixels tall where the shrine's view shows him, half behind a door leaf, and two pictures of 2048 were 42 MB on the card
# as they're drawn in dev, two of 1024 are a quarter of it; up close (the editor's camera) he reads as before)
EB_OUT = 1024
_f = BK // EB_OUT
col = col.reshape(EB_OUT, _f, EB_OUT, _f, 4).mean(axis=(1, 3))
nrm = np.array(img_n.pixels[:], np.float32).reshape(EB_OUT, _f, EB_OUT, _f, 4)
nv = (nrm[..., :3] * 2 - 1).mean(axis=(1, 3))
nv /= np.maximum(np.linalg.norm(nv, axis=-1, keepdims=True), 1e-6)
nrm = np.concatenate([nv * 0.5 + 0.5, np.ones((EB_OUT, EB_OUT, 1), np.float32)], axis=-1)
img_c.scale(EB_OUT, EB_OUT); img_n.scale(EB_OUT, EB_OUT)
img_c.pixels.foreach_set(col.ravel())
img_n.pixels.foreach_set(nrm.ravel())
img_c.pack(); img_n.pack()
M["ebisuStone"] = pbr("KamiEbisuStone", (1, 1, 1), tex=img_c, nrm=img_n, nrm_strength=1.0, rough=0.85)
lo.data.materials.clear(); lo.data.materials.append(M["ebisuStone"])
sc_.render.engine = "BLENDER_EEVEE"
bpy.data.objects.remove(hi)
fig = lo
fig.name = "KamiEbisuFigure"
eb.append(fig)
# (the face's lines and the fish's eye: tubes over the carving (item 610), made above)
eb.extend(_lines)
# (the rod: from his raised hand up past his shoulder, bending a little, its line hanging from the tip)
# (the rod: upright in his right hand, from the rock up past his hat, a little bent; its line hanging from the tip)
eb.append(ebtube("KamiEbisuRod", [(-0.019, 0.008, -0.025), (-0.019, 0.04, -0.025), (-0.017, 0.08, -0.026), (-0.012, 0.112, -0.027)], 0.0011, M["stone"], ring=7))
eb.append(ebtube("KamiEbisuLine", [(-0.012, 0.112, -0.027), (-0.016, 0.09, -0.03), (-0.018, 0.07, -0.031)], 0.00025, M["stoneDark"], ring=4))
# (a straw rope tied round his waist, its ends and a paper streamer hanging at the front, as at a shrine)
eb.append(ebtube("KamiEbisuRope", [(-0.022 * math.cos(a_), 0.03 + 0.002 * math.sin(a_ * 2), 0.0245 * math.sin(a_)) for a_ in [i * 2 * math.pi / 16 for i in range(17)]], 0.0012, M["straw"], ring=6))
eb.append(ebtube("KamiEbisuRopeEnd", [(-0.022, 0.03, 0.002), (-0.0235, 0.022, 0.003), (-0.0245, 0.016, 0.004)], 0.0008, M["straw"], ring=5))
for _j in range(3):
    eb.append(box(f"KamiEbisuShide{_j}", S(0.0004, 0.0048, 0.0036), P(-0.0236, 0.025 - _j * 0.0042, 0.006 + (0.0016 if _j % 2 else -0.0016)), M["shide"], uv=0))
# ---- the pedestal: a round drum of the same granite under him, its rim softened, its base flat on the floor of the bay
PED = 0.016
bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.036, depth=PED, location=P(0, -PED / 2, 0))
_ped = bpy.context.view_layer.objects.active
_bv = _ped.modifiers.new("b", "BEVEL"); _bv.width = 0.0014; _bv.segments = 2
bpy.ops.object.modifier_apply(modifier="b")
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.cylinder_project(direction="ALIGN_TO_OBJECT", scale_to_bounds=True)
bpy.ops.object.mode_set(mode="OBJECT")
_ped.name = "KamiEbisuPedestal"
# (its back half against the bay's back wall, unseen, taken off as his back is (item 59; whole round in item 552, back as it was in item 584))
_bk = bmesh.new(); _bk.from_mesh(_ped.data)
bmesh.ops.delete(_bk, geom=[f for f in _bk.faces if f.normal.dot(Vector(P(-1, 0, 0))) < -0.6], context="FACES")
_bk.to_mesh(_ped.data); _bk.free()
_ped.data.materials.append(M["stone"])
for _p in _ped.data.polygons:
    _p.use_smooth = True
eb.append(_ped)
ebisu = bpy.data.objects.new("KamiEbisu", None)
bpy.context.collection.objects.link(ebisu)
for o in eb:
    mw = o.matrix_world.copy()
    o.parent = ebisu
    o.matrix_world = mw
# (item 1131: where the game had him, in the shrine it drew shallower: it took his place back with the shrine about its pivot and then
# undid that for him alone, so he stood SHRINE_PIVOT * (1 - SHRINE_DEEP) further back than the bay's floor's own shift)
ebisu.location = P(BX + 0.012 + SHRINE_PIVOT * (1 - SHRINE_DEEP), DY + 0.005 + 0.016, 0)
parts += eb + [ebisu]
_K[0] = True
# (the talismans in the side bays, against their back walls; before each a masakaki (真榊), the pair of them flanking the god (the owner's: the
# bays had held two little vases of sakaki and a stand of rice cakes with an orange). Each a black-lacquered stand, a wooden pole with a
# gilt cap and a sprig of sakaki at its top, the five colours of silk (五色絹: green, yellow, red, white, purple) hanging from a gilt
# crossbar under it, and before the silk, as is the rule, the mirror and the jewel (鏡, 勾玉) on the right one as one faces the shrine, the
# sword (剣) on the left. Some 300 triangles each; the small parts unlined (their names carry NO_INK's words))
M["fuda"] = pbr("KamiFuda", lin("#f3eedd"), rough=0.8)
M["fudaSeal"] = pbr("KamiFudaSeal", lin("#b8261c"), rough=0.6)
M["sideLeaf"] = pbr("KamiSideLeaf", lin("#2f6a24"), rough=0.3)
M["jade"] = pbr("KamiJade", lin("#3d9a6a"), rough=0.3)
M["blade"] = pbr("KamiBlade", lin("#d6dbe0"), rough=0.25)
_ku, _kv = grid01(128)
_band = np.clip((_ku * 5).astype(int), 0, 4)
_five = np.array([[0.18, 0.49, 0.29], [0.91, 0.73, 0.2], [0.78, 0.2, 0.17], [0.96, 0.95, 0.91], [0.43, 0.23, 0.55]], np.float32)
# (each band hangs in a soft fold: lighter down its middle, a fine darker seam between them, a little darker toward the hem)
goshiki = _five[_band] * (0.84 + 0.16 * np.sin((_ku * 5 % 1) * math.pi))[..., None] * (0.9 + 0.1 * _kv)[..., None]
goshiki = goshiki * (1 - 0.35 * (np.abs((_ku * 5 % 1) - 0.5) > 0.47))[..., None]
M["goshiki"] = pbr("KamiGoshiki", (1, 1, 1), tex=image("goshiki", goshiki), rough=0.6)


def leaf6(name, base, dirv, sidev, length, width, thick, mat_):
    """a small leaf: a long, flat octahedron from `base` along `dirv`, widest four tenths along, `sidev` across its face (eight faces)"""
    base, dirv, sidev = Vector(base), Vector(dirv).normalized(), Vector(sidev).normalized()
    nrm = dirv.cross(sidev).normalized()
    mid = base + dirv * length * 0.4
    pts = [base, base + dirv * length, mid + sidev * width / 2, mid - sidev * width / 2, mid + nrm * thick / 2, mid - nrm * thick / 2]
    faces = [(0, 3, 4), (3, 1, 4), (1, 2, 4), (2, 0, 4), (3, 0, 5), (1, 3, 5), (2, 1, 5), (0, 2, 5)]
    return mesh_obj(name, [P(*q) for q in pts], faces, mat_)


def masakaki(tag, x, zc, right):
    """a masakaki on a side bay's floor at (x, zc), facing the doors (-x); `right`: the right one as one faces the shrine (+z), the mirror
    and the jewel on it, else the sword"""
    out = []
    y = DY + 0.005
    out.append(box(f"Kami{tag}Stand", S(0.016, 0.004, 0.016), P(x, y + 0.002, zc), M["woodDark"], bev=0.0006, uv=0))
    out.append(cyl(f"Kami{tag}SocketCap", 0.0028, 0.006, P(x, y + 0.007, zc), M["woodDark"], verts=8))
    top = y + 0.072   # (low enough that its sakaki shows under the doorway's lintel)
    out.append(cyl(f"Kami{tag}Rod", 0.001, top - y - 0.008, P(x, (y + 0.008 + top) / 2, zc), M["wood"][0], verts=6))
    out.append(cyl(f"Kami{tag}Cap", 0.0017, 0.003, P(x, top + 0.0015, zc), M["gold"], verts=8))
    # (the sprig of sakaki over the cap: five glossy leaves fanned up and out, the middle one tallest, tipped a little toward the front)
    for k in range(5):
        a = (k - 2) * 0.5
        d = Vector((-0.25, math.cos(a), math.sin(a)))
        out.append(leaf6(f"Kami{tag}LeafStem{k}", (x, top + 0.002, zc), d, Vector((0, -math.sin(a), math.cos(a))), 0.012 - abs(k - 2) * 0.0012, 0.0045, 0.0008, M["sideLeaf"]))
    # (no crossbar (item 585, the owner's 「這一根都拿掉」: the gilt bar the silk hung from ran across the bay behind the sprig, its two ends out
    # past the leaves either side like a rod through them); the silk tied to the pole a little under the cap instead, gathered there and
    # spreading a little as it hangs (gathered to a point it stood like a tent), and what hung from the bar's middle hung from the pole,
    # just before it)
    bar = top - 0.006
    # (the silk: the five colours across, from where it's tied to below the middle; a face to the front and one to the back)
    # (the silk and what hangs before it as far in front of the pole as they were, not drawn in with the shallower shrine (item 1131: at 0.72
    # of 1.2 mm the silk cut into the pole, and lay a quarter of a millimetre off the mirror's back))
    W_, L_, xs, G_ = 0.026, 0.044, x - 0.0012 / KX(), 0.005
    # (bound to the pole where it's tied by a gilt band, its five strips a centimetre across there, spreading to their full width below)
    out.append(cyl(f"Kami{tag}SilkBand", 0.0019, 0.0022, P(x, bar - 0.0004, zc), M["gold"], verts=8))
    q = [P(xs, bar - 0.0007, zc - G_), P(xs, bar - 0.0007, zc + G_), P(xs, bar - L_, zc + W_ / 2), P(xs, bar - L_, zc - W_ / 2)]
    silk = mesh_obj(f"Kami{tag}SilkFringe", q + [tuple(v) for v in q], [(0, 3, 2, 1), (4, 5, 6, 7)], M["goshiki"])
    uvl = silk.data.uv_layers.new().data
    for poly in silk.data.polygons:
        for li in poly.loop_indices:
            vi = silk.data.loops[li].vertex_index % 4
            uvl[li].uv = ((0, 1, 1, 0)[vi], (1, 1, 0, 0)[vi])
    out.append(silk)
    hx = x - 0.0024 / KX()
    if right:
        # (the mirror, a gilt disc on its cord from the pole; the jewel, a green bead, hung under it)
        out.append(box(f"Kami{tag}Cord", S(0.0005, 0.005, 0.0005), P(hx, bar - 0.0025, zc), M["shide"], uv=0))
        out.append(cyl(f"Kami{tag}MirrorPlate", 0.0075, 0.0012, P(hx, bar - 0.0125, zc), M["gold"], rot=(0, math.pi / 2, 0), verts=16))
        out.append(box(f"Kami{tag}JewelCord", S(0.0005, 0.006, 0.0005), P(hx, bar - 0.023, zc), M["shide"], uv=0))
        out.append(leaf6(f"Kami{tag}JewelBal", (hx, bar - 0.0255, zc), Vector((0, -1, 0)), Vector((0, 0, 1)), 0.0062, 0.0042, 0.0028, M["jade"]))
    else:
        # (the sword, hilt up: a gilt pommel and guard, the grip, the straight two-edged blade to its point)
        out.append(cyl(f"Kami{tag}SwordCap", 0.0013, 0.002, P(hx, bar - 0.002, zc), M["gold"], verts=8))
        out.append(cyl(f"Kami{tag}SwordCore", 0.0009, 0.007, P(hx, bar - 0.0065, zc), M["woodDark"], verts=6))
        out.append(box(f"Kami{tag}SwordGold", S(0.0012, 0.0012, 0.0066), P(hx, bar - 0.0106, zc), M["gold"], uv=0))
        out.append(box(f"Kami{tag}SwordEdge", S(0.0006, 0.026, 0.0036), P(hx, bar - 0.0242, zc), M["blade"], uv=0))
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.0018, radius2=0, depth=0.004, location=P(hx, bar - 0.0392, zc))
        t_ = active(); t_.rotation_euler = (math.pi, 0, 0); t_.scale = (0.167, 1.0, 1.0); apply_scale(t_)
        out.append(finish(t_, f"Kami{tag}SwordTipEdge", M["blade"], smooth_shade=False))
    return out


for sz in (-1, 1):
    zc_ = sz * 0.112
    parts.append(box(f"KamiFuda{sz}", S(0.004, 0.075, 0.026), P(BX + 0.05, DY + 0.005 + 0.0375, zc_), M["fuda"], bev=0.0006, uv=0))
    parts.append(box(f"KamiFudaFold{sz}", S(0.0045, 0.012, 0.0265), P(BX + 0.05, DY + 0.005 + 0.068, zc_), M["fuda"], uv=0))
    parts.append(box(f"KamiFudaSeal{sz}", S(0.0008, 0.008, 0.008), P(BX + 0.0476, DY + 0.005 + 0.03, zc_), M["fudaSeal"], uv=0))
    parts += masakaki(f"Masakaki{sz}", BX + 0.007, zc_, sz > 0)

# =====================================================================
# The sacred rope (注連縄) across the shrine's front, over the doors: twisted green-gold straw, fat in the middle and tapering to its tied
# ends, hanging in a shallow sag; three straw tassels (〆の子) hanging from it, each bound with a gold band, and four zigzag paper streamers
# (紙垂) between and outside them
# =====================================================================
sn = []


def tube(name, pts, radii, mat_, ring=10):
    """a tube along pts (game frame), radius radii[i] at each; its UVs round it and along it. (Item 1131: its line where the shrine built
    wide puts it, the tube round about it)"""
    bm = bmesh.new() if False else None
    pts = [(T(q_[0], q_[2])[0], q_[1], T(q_[0], q_[2])[1]) for q_ in pts]
    vs, fs, uvs = [], [], []
    n = len(pts)
    for i, p_ in enumerate(pts):
        a = Vector(pts[max(0, i - 1)]); b = Vector(pts[min(n - 1, i + 1)])
        t_ = (b - a).normalized()
        u_ = t_.cross(Vector((0, 1, 0)))
        if u_.length < 1e-6:
            u_ = t_.cross(Vector((1, 0, 0)))
        u_.normalize()
        w_ = t_.cross(u_).normalized()
        for k in range(ring):
            ang = 2 * math.pi * k / ring
            q = Vector(p_) + (u_ * math.cos(ang) + w_ * math.sin(ang)) * radii[i]
            vs.append(P0(q.x, q.y, q.z))
            uvs.append((k / ring, i / (n - 1) * 6))
    for i in range(n - 1):
        for k in range(ring):
            k1 = (k + 1) % ring
            fs.append((i * ring + k, i * ring + k1, (i + 1) * ring + k1, (i + 1) * ring + k))
    o = mesh_obj(name, vs, fs, mat_, smooth_shade=True)
    uvl = o.data.uv_layers.new().data
    for poly in o.data.polygons:
        for li in poly.loop_indices:
            uvl[li].uv = uvs[o.data.loops[li].vertex_index]
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return o


RX0, RY0, RZ0, SAG = -0.0655, 0.192, 0.066, 0.006     # (over the middle bay's doors, in front of its lintel; half its span; its sag)


def rope_at(t):
    """the rope's middle line at t (0..1 from one end to the other), and how thick it is there"""
    z = -RZ0 + 2 * RZ0 * t
    return Vector((RX0, RY0 - SAG * math.sin(math.pi * t), z)), 0.0026 + 0.0042 * math.sin(math.pi * t) ** 0.7


# (item 551, the owner's 「這邊也是，面數都高到驚人」「很多都可以像花、草，做成一片一片的」: the rope's two strands with fewer faces; the
# tassels and the paper streamers cards, their shapes cut out of their pictures (alpha, as the money tree's leaves are). It was two
# strands 72 along, twenty little tubes at its ends, three tassels of fourteen tubes and a cone each, the streamers four boxes each:
# some 5,500 triangles for a rope 13 cm long. No draw from the shared random numbers here (the pictures are drawn from sines and a
# generator of their own), so what's made after it comes out as it did.)
_tw_rng = np.random.default_rng(551)
# (a tassel's picture: straws hanging from a bound neck, spreading a little, cut square at the foot; clear round them)
_TW2, _TH2 = 64, 128
_cx, _cy = np.meshgrid((np.arange(_TW2) + 0.5) / _TW2, (np.arange(_TH2) + 0.5) / _TH2)   # x across 0..1, y up 0..1 (row 0 the foot)
_half = 0.32 + 0.14 * (1 - _cy)                       # narrower at the neck (top), spread at the foot
_inside = (np.abs(_cx - 0.5) < _half) & (_cy > 0.02)
_strands = (0.86 + 0.1 * np.sin((_cx - 0.5) / np.maximum(_half, 1e-3) * 9 * math.pi + _tw_rng.random((1, _TW2)).astype(np.float32) * 6) + 0.06 * _tw_rng.random((1, _TW2)).astype(np.float32)) * (0.8 + 0.2 * _cy)
_tass = np.clip(np.stack([1.02 * _strands, 0.9 * _strands, 0.64 * _strands], -1), 0, 1).astype(np.float32)
_gaps = (np.sin((_cx - 0.5) / np.maximum(_half, 1e-3) * 17 * math.pi + 1.3) > 0.97) & (_cy < 0.55)   # a few gaps between the straws, below the neck
M["tassel"] = pbr("KamiTasselCutout", (1, 1, 1), tex=image("tasselCard", _tass, alpha=(_inside & ~_gaps).astype(np.float32)), rough=0.85, blend=True)
# (a streamer's picture: the paper cut and folded into four, each fold stepping across and down over the one above; clear round it)
_SW3, _SH3 = 64, 192
_sx, _sy = np.meshgrid((np.arange(_SW3) + 0.5) / _SW3, (np.arange(_SH3) + 0.5) / _SH3)   # y 0 the foot, 1 the top
_paper = np.zeros((_SH3, _SW3), np.float32)
_shade = np.ones((_SH3, _SW3), np.float32)
for _j in range(4):
    _top = 1.0 - _j * 0.22
    _bot = _top - (0.34 if _j == 3 else 0.29)
    _left = 0.08 if _j % 2 == 0 else 0.30
    _fold = (_sy <= _top) & (_sy >= _bot) & (_sx >= _left) & (_sx <= _left + 0.62)
    _paper = np.maximum(_paper, _fold.astype(np.float32))
    # (the fold's crease at its top a shade darker, where the paper turns over)
    _shade = np.where(_fold & (_sy > _top - 0.025), 0.82, _shade)
_shp = np.stack([0.985 * _shade, 0.98 * _shade, 0.955 * _shade], -1).astype(np.float32)
M["shideCard"] = pbr("KamiShideCutout", (1, 1, 1), tex=image("shideCard", _shp, alpha=_paper), rough=0.75, blend=True)


def card(name, centre, w, h, normal_axis, mat_):
    """a card (two triangles) standing upright, `w` across and `h` tall, its middle at `centre` (game frame), facing along `normal_axis`
    ('x' or 'z'); its picture across it"""
    cx, cy, cz = centre
    if normal_axis == "x":
        # (facing out of the shrine, toward -x, where it's seen from: drawn from its back it was lit as if from behind, a grey paper)
        vs = [P(cx, cy - h / 2, cz + w / 2), P(cx, cy - h / 2, cz - w / 2), P(cx, cy + h / 2, cz - w / 2), P(cx, cy + h / 2, cz + w / 2)]
    else:
        vs = [P(cx - w / 2, cy - h / 2, cz), P(cx + w / 2, cy - h / 2, cz), P(cx + w / 2, cy + h / 2, cz), P(cx - w / 2, cy + h / 2, cz)]
    o = mesh_obj(name, vs, [(0, 1, 2, 3)], mat_)
    uvl = o.data.uv_layers.new().data
    for li, uv in zip(o.data.polygons[0].loop_indices, ((0, 0), (1, 0), (1, 1), (0, 1))):
        uvl[li].uv = uv
    return o


# (the rope: its two strands twisted round the middle line as before, each 24 along its span and 6 round (72 by 8 before): one tube with
# the twist painted on it lost the strands' own outlines, the ink line down the groove between them, and looked a flat sausage close to)
NSEG = 24
for strand in range(2):
    pts, rad = [], []
    for i in range(NSEG + 1):
        t = i / NSEG
        c, r = rope_at(t)
        ang = t * 2.7 * 2 * math.pi + strand * math.pi
        pts.append((c.x + math.cos(ang) * r * 0.5, c.y + math.sin(ang) * r * 0.5, c.z))
        rad.append(r * 0.62)
    sn.append(tube(f"KamiShimenawa{strand}", pts, rad, M["straw"], ring=6))
# (the ends bound and cut: a band of straw round each, and the ends splaying a little past it, a short cone)
for sd in (0, 1):
    c, r = rope_at(sd * 1.0)
    out_ = -1 if sd == 0 else 1
    sn.append(cyl(f"KamiShimenawaTie{sd}", 0.0034, 0.003, P(c.x, c.y, c.z - out_ * 0.002), M["straw"], rot=(math.pi / 2, 0, 0), verts=8))
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.0022, radius2=0.0034, depth=0.007, location=P(c.x, c.y, c.z + out_ * 0.0035),
                                    rotation=(math.pi / 2, 0, 0))
    sn.append(finish(active(), f"KamiShimenawaEnd{sd}", M["straw"]))
# (the three tassels (〆の子): a knot where each is tied on, a gold band, then the bundle of straws: two cards crossed)
for k, t in enumerate((0.25, 0.5, 0.75)):
    c, r = rope_at(t)
    top = c.y - r * 0.85
    L = 0.024 if k != 1 else 0.028
    # (the knot a ball of quads, a cube's faces cut in four (item 574: a UV sphere 8 by 5 fanned its triangles into its poles), 48 triangles)
    bpy.ops.mesh.primitive_cube_add(size=0.0056, location=P(c.x, top, c.z))
    kn_ = active()
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.subdivide(number_cuts=1)
    bpy.ops.object.mode_set(mode="OBJECT")
    for v_ in kn_.data.vertices:
        v_.co = v_.co.normalized() * 0.0028
    sn.append(finish(kn_, f"KamiShimenawaKnob{k}", M["straw"]))
    sn.append(cyl(f"KamiShimenawaBand{k}", 0.0031, 0.0026, P(c.x, top - 0.0028, c.z), M["gold"], verts=8))
    mid = (c.x, top - 0.004 - L / 2, c.z)
    sn.append(card(f"KamiShimenawaTasselA{k}", mid, 0.0105, L, "x", M["tassel"]))
    sn.append(card(f"KamiShimenawaTasselB{k}", mid, 0.0105, L, "z", M["tassel"]))
# (the paper streamers (紙垂): a card each, the zigzag of its four folds its picture, hung over the rope, a hair in front of it)
SW, SH_ = 0.0052, 0.0092
for k, t in enumerate((0.07, 0.375, 0.625, 0.93)):
    c, r = rope_at(t)
    y = c.y - r * 0.4
    h = 3 * (SH_ - 0.0022) + SH_ * 1.15
    sn.append(card(f"KamiShide{k}", (c.x - r * 1.1 - 0.0004, y - h / 2, c.z), SW * 1.6, h, "x", M["shideCard"]))
parts += sn
_K[0] = False

root = bpy.data.objects.new("Kamidana", None)
bpy.context.collection.objects.link(root)
for o in parts:
    if o.parent is None:
        o.parent = root


def lathe(name, prof, mat_, segs=64, smooth_shade=True, ends=False):
    """a turned piece: the profile (r, y) swept round the vertical, from its foot's middle round to its top's (`ends`: from its first ring
    to its last, each closed by a face of its own, flat, a ladder on export, not drawn into one point in the middle (item 901))"""
    vs, fs = [], []
    n = len(prof)
    for j in range(segs):
        a = j / segs * 2 * math.pi
        for r, y in prof:
            vs.append(P(r * math.cos(a), y, r * math.sin(a)))
    for j in range(segs):
        j2 = (j + 1) % segs
        for i in range(n - 1):
            fs.append((j * n + i, j * n + i + 1, j2 * n + i + 1, j2 * n + i))
    if ends:
        fs += [tuple(j * n for j in range(segs - 1, -1, -1)), tuple(j * n + n - 1 for j in range(segs))]
    o = mesh_obj(name, vs, fs, mat_, smooth_shade=smooth_shade)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=1e-6)
    bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
    if ends:
        flat_ends(o)
    me_ = o.data
    uvl = me_.uv_layers.new().data
    for poly in me_.polygons:
        for li in poly.loop_indices:
            co = me_.vertices[me_.loops[li].vertex_index].co
            uvl[li].uv = (math.atan2(co.y, co.x) / (2 * math.pi) + 0.5, co.z / 0.06)
    return o


# =====================================================================
# The mikan on a footed porcelain dish (高坏): a flared foot ring, a waisted stem, a shallow bowl with a rolled rim, white glaze with a cobalt
# line round the rim and one round the foot; four mikan heaped on it, each a little flattened, its peel dimpled, a calyx and stem stub on top,
# two glossy leaves on the top one
# =====================================================================
ox = []
peel = mix((0.96, 0.46, 0.04), (0.86, 0.34, 0.02), fbm(256, 6, 6, 4))
pores = fbm(256, 46, 46, 2)
peel = mix(peel, (0.74, 0.28, 0.02), smooth(0.62, 0.8, pores) * 0.45)          # (the pits of the big oil pores, a little darker)
peel = mix(peel, (1.0, 0.6, 0.16), smooth(0.25, 0.08, pores) * 0.4)           # (the skin between them catching the light)
peel_tex = image("peel", peel)
M["peel"] = pbr("KamiPeel", (1, 1, 1), tex=peel_tex, rough=0.45)
# (the sepals and the stem: only baked into the peel now (item 574), drawn in its glossier light, where they came out darker than they
# were as pieces of their own in the room's toon light: a fresher green, so they read as they did)
M["calyx"] = pbr("KamiCalyx", lin("#6f9b30"), rough=0.6)
M["leaf"] = pbr("KamiLeaf", lin("#2f6a24"), rough=0.3)
glz = mix((0.96, 0.95, 0.92), (0.9, 0.9, 0.88), fbm(256, 8, 8, 3) * 0.6)
M["dish"] = pbr("KamiDish", (1, 1, 1), tex=image("glaze", glz), rough=0.25)
M["cobalt"] = pbr("KamiCobalt", lin("#1f3c8a"), rough=0.25)
PROF = [(0.0, 0.0005), (0.036, 0.0005), (0.046, 0.0015), (0.048, 0.005), (0.042, 0.009), (0.03, 0.013), (0.022, 0.018), (0.02, 0.026),
        (0.026, 0.032), (0.05, 0.038), (0.075, 0.044), (0.088, 0.049), (0.092, 0.053), (0.091, 0.056), (0.087, 0.0565), (0.08, 0.054),
        (0.06, 0.049), (0.03, 0.0465), (0.0, 0.046)]
# (item 901: 24 round, its foot and its well's middle each closed by a flat face (a ladder on export), from the first ring to the last of
# the profile: it was 64 round and drawn into a point at each end, 2,176 triangles, thinned by optimize_glb.py (over 1,500) to 760 in shards
# with a fan in its well; now 812, clean, under the tool's floor so left as made. (The game's one plate of oranges is the bare one on its
# stand: this dish and its lines aren't drawn there (shrine.tsx's OrangePlate))
DISH_SEGS = 24
ox.append(lathe("KamiDish", PROF[1:-1], M["dish"], segs=DISH_SEGS, ends=True))


# (the cobalt lines: round the rim's top, round the foot. Item 901: rings of square section, a corner at each of the dish's 24, so each lies
# along its facets as it would round it (they were tori 72 round and 6 about, 1,728 triangles, thinned to 604 in shards); the square's
# half-width the hexagon's flat (rr cos 30), its top where that was; its corners hard, its run round smooth: 384 triangles)
def _dish_line(name, r, y, h):
    vs, fs = [], []
    for j in range(DISH_SEGS):
        a = j / DISH_SEGS * 2 * math.pi
        for dr, dy in ((h, h), (-h, h), (-h, -h), (h, -h)):
            vs.append(P((r + dr) * math.cos(a), y + dy, (r + dr) * math.sin(a)))
    for j in range(DISH_SEGS):
        j2 = (j + 1) % DISH_SEGS
        for k in range(4):
            fs.append((j * 4 + k, j * 4 + (k + 1) % 4, j2 * 4 + (k + 1) % 4, j2 * 4 + k))
    o = mesh_obj(name, vs, fs, M["cobalt"], smooth_shade=True)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
    o.data.set_sharp_from_angle(angle=math.radians(45))
    return o


for nm, r, y, rr in (("Rim", 0.0895, 0.0555, 0.0012), ("Foot", 0.0475, 0.004, 0.001)):
    ox.append(_dish_line(f"KamiDishLine{nm}", r, y, rr * math.cos(math.pi / 6)))
# (where each comes to rest, as they would if set down and let go: the three below each sitting in the dish's well (its surface under its
# middle), the fourth on top settling down until it touches the three (its height the highest at which it meets any of them))
WELL = [(0.0, 0.046), (0.03, 0.0465), (0.06, 0.049), (0.08, 0.054), (0.087, 0.0565)]


def well_at(d):
    for (r0, y0), (r1, y1) in zip(WELL, WELL[1:]):
        if d <= r1:
            return y0 + (y1 - y0) * (d - r0) / (r1 - r0)
    return WELL[-1][1]


FLAT = 0.82
LOW = [(0.0, -0.023, 0.03), (-0.021, 0.0125, 0.029), (0.021, 0.0125, 0.03)]
rest = []
for x, z, r in LOW:
    d = math.hypot(x, z)
    # (its underside on the well: the lowest point of the flattened ball, a touch above the curve at its edge too)
    rest.append((x, max(well_at(d), well_at(d + r * 0.5) - 0.0015) + r * FLAT, z, r))
tx, tz, tr = 0.0, 0.0, 0.027
ty = 0.0
for x, y, z, r in rest:
    dd = math.hypot(tx - x, tz - z)
    reach = (r + tr) * 0.93
    if dd < reach:
        ty = max(ty, y + math.sqrt(reach * reach - dd * dd) * FLAT)
rest.append((tx, ty, tz, tr))
TOP_Y = ty


def ponkan(co, r, ph_, rnd=None):
    """a ponkan's shape where a point of a ball of radius r round its middle goes (its own frame: z up): a little flattened, a few soft
    lobes round it, the knob (its neck) pushed up round the stem; with `rnd`, its loose, pebbly peel besides"""
    n_ = co.normalized()
    co.z *= FLAT
    a_ = math.atan2(n_.y, n_.x)
    lobe = 0.03 * math.sin(5 * a_ + ph_[0]) * (1 - abs(n_.z))
    knob = 0.22 * max(0.0, n_.z - 0.82) / 0.18
    co += n_ * r * (lobe + (float(rnd.normal(0, 0.016)) if rnd is not None else 0.0))
    co.z += r * knob * 0.35


# (item 574, the shrine area's second batch: each orange a ball of quads, three by three on each of a cube's faces, its top cut to the knob's
# peak (110 triangles, no point where a fan of them meets: the decimator had made them heaps of slivers, 615 triangles for the four, their
# outlines lumpy), its stem a little five-sided stub of the same mesh; what made them look ripe, the pebbly peel, the calyx's five sepals and
# the stem, made fine only to be baked onto them, their relief and colour, and taken away; the four on one 512 picture)
_or_hi, _or_lo = [], []


def ball_of_quads(r, cuts, at):
    """a cube's faces cut into (cuts + 1) by (cuts + 1) quads, pushed out to a ball of radius r round `at` (no poles: a ball's own fans its
    triangles into one point at each pole)"""
    bpy.ops.mesh.primitive_cube_add(size=2 * r, location=at)
    o_ = active()
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.subdivide(number_cuts=cuts)
    bpy.ops.object.mode_set(mode="OBJECT")
    return o_


for k, (x, y, z, r) in enumerate(rest):
    rng_ = np.random.default_rng(k + 3)
    ph_ = rng_.uniform(0, 6.28, 3)
    # (turned about the vertical only, so it sits on its flattened underside; the turn drawn before the peel's, so it's the fine one's too)
    turn_ = float(rng_.uniform(0, 6.28))
    # (the fine one, to bake from: a ball of quads 24 by 24 a face (a ball's poles had baked into a star of streaks), its shape smooth, the
    # peel's oil glands dimpled into it, faint (the pebbles each point of it was jittered by at this fineness baked into a wrinkled, darkened
    # skin, a dried mandarin's); so the light one's shading is a smooth ball's and its peel's pores show close to)
    o = ball_of_quads(r, 23, P(x, y, z))
    for vv in o.data.vertices:
        vv.co = vv.co.normalized() * r
        ponkan(vv.co, r, ph_)
    tx_ = bpy.data.textures.get("KamiPeelPores") or bpy.data.textures.new("KamiPeelPores", "VORONOI")
    tx_.noise_scale = 0.0011
    dsp = o.modifiers.new("pores", "DISPLACE")
    dsp.texture = tx_
    dsp.texture_coords = "LOCAL"
    dsp.strength = 0.00022
    dsp.mid_level = 0.0
    apply_mods(o)
    o.rotation_euler = (0, 0, turn_)
    finish(o, f"KamiOrangeHi{k}", M["peel"])
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.sphere_project(); bpy.ops.object.mode_set(mode="OBJECT")
    hi_ = [o]
    # (on the knob round the stem; to be baked from, its sepals thin (0.6 mm: at 1.5 their steep sides baked in as dark creases round a grey
    # blot) and lifted onto the peel, sunk into it only at the middle)
    topv = Vector(P(x, y + r * (0.82 + 0.077), z))
    for j in range(5):
        a_ = j * 2 * math.pi / 5
        sp = box(f"KamiCalyx{k}{j}", S(0.007, 0.0006, 0.004), tuple(topv + Vector(P(math.cos(a_) * 0.0035, 0.0002, math.sin(a_) * 0.0035))), M["calyx"], uv=0)
        sp.rotation_euler = (0, 0, -a_)
        hi_.append(sp)
    # (the stem as the light one's: five-sided, a little narrower at its top, its sides smooth round and its top flat (smoothed across its
    # ends, every side's shading leant along it))
    stl = cyl(f"KamiStem{k}", 0.0012, 0.006, tuple(topv + Vector((0, 0, 0.0018))), M["calyx"], verts=5)
    for pl in stl.data.polygons:
        pl.use_smooth = abs(pl.normal.z) < 0.9
    hi_.append(stl)
    _or_hi.append(hi_)
    # (the light one: three by three a face, the quad on its top cut to a point at its middle (the knob's peak: no point of the three-by-three
    # is there), then given the same shape without the pebbles)
    lo_ = ball_of_quads(r, 2, P(x, y, z))
    bm = bmesh.new()
    bm.from_mesh(lo_.data)
    bmesh.ops.poke(bm, faces=[max(bm.faces, key=lambda f: f.calc_center_median().z)])
    # (each face unwrapped as the cube's face it's on, laid flat as it was before the cube was pushed out to the ball (the islands the unwrapper
    # made of it were dozens of scraps, a seam along each): six squares to an orange, each in a cell of a 5 by 5 grid, the four oranges' 24
    # and their stems in the last, 5 pixels clear all round each)
    uvl_ = bm.loops.layers.uv.verify()
    for f in bm.faces:
        c_ = f.calc_center_median()
        ax = max(range(3), key=lambda i: abs(c_[i]))
        a_, b_ = [i for i in range(3) if i != ax]
        sg = 1 if c_[ax] > 0 else -1
        cell = k * 6 + ax * 2 + (sg > 0)
        cu, cv = (cell % 5) * 0.2 + 0.01, (cell // 5) * 0.2 + 0.01
        for lp in f.loops:
            u_, v_ = lp.vert.co[a_] / r * sg, lp.vert.co[b_] / r
            lp[uvl_].uv = (cu + (u_ * 0.5 + 0.5) * 0.18, cv + (v_ * 0.5 + 0.5) * 0.18)
    for v in bm.verts:
        v.co = v.co.normalized() * r
        ponkan(v.co, r, ph_)
    # (its stem: a five-sided stub up from the knob's top, its top closed (a ladder on export), a strip of its own in the picture)
    top_ = max(v.co.z for v in bm.verts)
    ring0 = [bm.verts.new((math.cos(a) * 0.0013, math.sin(a) * 0.0013, top_ - 0.0012)) for a in [i * 2 * math.pi / 5 for i in range(5)]]
    ring1 = [bm.verts.new((math.cos(a) * 0.0011, math.sin(a) * 0.0011, top_ + 0.0048)) for a in [i * 2 * math.pi / 5 for i in range(5)]]
    st_ = []
    for i in range(5):
        st_.append(bm.faces.new((ring0[i], ring0[(i + 1) % 5], ring1[(i + 1) % 5], ring1[i])))
    st_.append(bm.faces.new(ring1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for i, f in enumerate(st_[:5]):
        for lp, (du, dv) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            lp[uvl_].uv = (0.81 + (i + du) * 0.025, 0.812 + k * 0.045 + dv * 0.025)
    for lp in st_[5].loops:
        lp[uvl_].uv = (0.955 + (lp.vert.co.x / 0.0011) * 0.012, 0.8245 + k * 0.045 + (lp.vert.co.y / 0.0011) * 0.012)
    bm.to_mesh(lo_.data)
    bm.free()
    lo_.rotation_euler = (0, 0, turn_)
    finish(lo_, f"KamiOrange{k}", M["peel"])
    _or_lo.append(lo_)
OB = 512
img_oc = bpy.data.images.new("KamiOrangeColor", OB, OB)
img_on = bpy.data.images.new("KamiOrangeNormal", OB, OB)
img_on.colorspace_settings.name = "Non-Color"
_obm = bpy.data.materials.new("KamiOrangeBake")
_obm.use_nodes = True
_otn = _obm.node_tree.nodes.new("ShaderNodeTexImage")
for _o in _or_lo:
    _o.data.materials.clear()
    _o.data.materials.append(_obm)
    for pl in _o.data.polygons:
        pl.use_smooth = True
_sc = bpy.context.scene
_sc.render.engine = "CYCLES"
_sc.cycles.device = "CPU"
_sc.cycles.samples = 16
# (each orange baked into the same pictures in turn: what the ones before wrote kept)
_sc.render.bake.use_clear = False


def _obake(lo_, hi_, kind, img, **kw):
    """one orange's light one baked from its own fine one, sepals and stem only (baked with all four at once, where they touch each took
    rings of the next one's relief)"""
    bpy.ops.object.select_all(action="DESELECT")
    for _o in hi_:
        _o.select_set(True)
    lo_.select_set(True)
    bpy.context.view_layer.objects.active = lo_
    _otn.image = img
    _obm.node_tree.nodes.active = _otn
    # (from 4 mm out in as far again: the peel's pebbles stand up to 2 mm off the light one in places (from 2 mm out, those were missed, black
    # spots), the sepals 1.5 mm; with each orange baked from its own, nothing of the next one's is in reach)
    bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=0.004, max_ray_distance=0.008, margin=6, **kw)


for _k in range(len(_or_lo)):
    _obake(_or_lo[_k], _or_hi[_k], "NORMAL", img_on, normal_space="TANGENT")
_sc.render.bake.use_pass_direct = False
_sc.render.bake.use_pass_indirect = False
_sc.render.bake.use_pass_color = True
for _k in range(len(_or_lo)):
    _obake(_or_lo[_k], _or_hi[_k], "DIFFUSE", img_oc, pass_filter={"COLOR"})
img_oc.pack()
img_on.pack()
_sc.render.bake.use_clear = True
_sc.render.engine = "BLENDER_EEVEE"
M["peel"].name = "KamiPeelHiBake"
M["peel"] = pbr("KamiPeel", (1, 1, 1), tex=img_oc, nrm=img_on, nrm_strength=1.0, rough=0.45)
for _hs in _or_hi:
    for _o in _hs:
        bpy.data.objects.remove(_o)
# (the four light ones as one)
_lo = join(_or_lo, "KamiOrangesLow")
bpy.ops.object.select_all(action="DESELECT"); _lo.select_set(True); bpy.context.view_layer.objects.active = _lo
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
_lo.data.materials.clear()
_lo.data.materials.append(M["peel"])
ox.append(_lo)
# (the two leaves on the top one (item 574): each a leaf's outline, pointed at both ends, folded a little along its midrib and curling up
# toward its tip, made as thin as it was with both its faces, 56 triangles (they were flattened balls, 224 each))
for j, (rz, lean) in enumerate(((0.4, 0.5), (2.6, 0.4))):
    L_, W_ = 0.022, 0.009
    us_ = [-1.0, -0.6, -0.2, 0.2, 0.6, 1.0]
    vs_, fs_ = [], []
    for u_ in us_:
        hw_ = W_ * math.sqrt(max(0.0, 1 - u_ * u_)) * (1 - 0.15 * u_)
        lift = (u_ * L_ / L_) ** 2 * 0.003
        for sgn in (-1, 0, 1):
            vs_.append((u_ * L_, sgn * hw_, lift + (0.0 if sgn else 0.0006)))
    for i_ in range(len(us_) - 1):
        a, b = i_ * 3, (i_ + 1) * 3
        fs_ += [(a, b, b + 1, a + 1), (a + 1, b + 1, b + 2, a + 2)]
    lf = mesh_obj(f"KamiOrangeLeaf{j}", vs_, fs_, M["leaf"], smooth_shade=True)
    bm = bmesh.new()
    bm.from_mesh(lf.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bm.to_mesh(lf.data)
    bm.free()
    # (a leaf's own thickness: as thin as it was, both its faces drawn)
    sol = lf.modifiers.new("t", "SOLIDIFY")
    sol.thickness = 0.0008
    sol.offset = 0
    apply_mods(lf)
    lf.location = Vector(P(0, TOP_Y + 0.027 * (FLAT + 0.077) + 0.002, 0.0)) + Vector((math.cos(rz) * 0.014, math.sin(rz) * 0.014, 0.001))
    lf.rotation_euler = (lean * 0.3, -lean * 0.4, rz)
    ox.append(lf)
oranges = bpy.data.objects.new("KamiOranges", None)
bpy.context.collection.objects.link(oranges)
for o in ox:
    if o.parent is None:
        o.parent = oranges

# =====================================================================
# The writing (item 1320): the book's title and the flask's name in 標楷體 (kaiu, DFKai-SB), each character as the font draws it, painted
# into a picture. kaiu is one of the fonts FreeType calls tricky: its strokes are put in their places by the font's own program as it's
# drawn, and Blender's text object reads its outlines without that program: 詞's 司 lost its hook (a sliver of it left under it), 御's 卩
# came out bent and short, 神's 申 its middle stroke short, 酒's 酉 splinters at its foot, 大's and 祓's strokes a little short (the title
# was the text object's letters of mesh, the flask's name baked from them). blf draws with
# FreeType, the program run (as blender/komodaru.py's barrels' labels, item 1315): each character drawn GLYPH_EM pixels an em, then each
# pixel of the picture the mean of what it covers over that pixel, the middle of its em where the text object (centred both ways) had it:
# blf's pen and GLYPH_MID of an em (measured on kana, which the font's program leaves as they are)
# =====================================================================
FONT = next((fp for fp in ("C:/Windows/Fonts/kaiu.ttf", "C:/Windows/Fonts/msmincho.ttc", "C:/Windows/Fonts/YuGothM.ttc") if os.path.exists(fp)), None)
INK = "#141010"
GLYPH_EM = 640
GLYPH_MID = (0.5, 0.301)
_glyph_cov = {}


def srgb(hexs):
    """a colour as a picture's (sRGB) values"""
    return tuple(int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5))


def glyph_cover(ch):
    """a character as FONT draws it: how much of each pixel it covers (rows up), GLYPH_EM pixels to its em, in a picture two ems square,
    its pen (on its baseline, at its left) at (GLYPH_EM / 2, GLYPH_EM / 2); None without the font"""
    if ch in _glyph_cov:
        return _glyph_cov[ch]
    if FONT is None:
        _glyph_cov[ch] = None
        return None
    if "fid" not in _glyph_cov:
        _glyph_cov["fid"] = blf.load(FONT)
    fid, E = _glyph_cov["fid"], GLYPH_EM
    ib = imbuf.new((2 * E, 2 * E))
    blf.size(fid, E)
    with blf.bind_imbuf(fid, ib):
        blf.color(fid, 1, 1, 1, 1)
        blf.position(fid, E / 2, E / 2, 0)
        blf.draw_buffer(fid, ch)
    tmp = os.path.join(bpy.app.tempdir, "kamidana_glyph.png")         # (this run's own, cleared as Blender quits)
    imbuf.write(ib, filepath=tmp)
    ib.free()
    img = bpy.data.images.load(tmp)
    cov = np.array(img.pixels[:], np.float32).reshape(2 * E, 2 * E, 4)[..., 0]
    bpy.data.images.remove(img)
    _glyph_cov[ch] = cov
    return cov


def box_mean(cov, xa, xb, ya, yb):
    """the mean of a picture (rows up) over each box [xa, xb] x [ya, yb] (its pixels' units: pixel (i, j) the square from (j, i) to
    (j + 1, i + 1); nothing outside it), exactly: its sums from the corner bilinear between pixels' corners, as they are for pixels each
    of one value"""
    Sm = np.zeros((cov.shape[0] + 1, cov.shape[1] + 1), np.float64)
    Sm[1:, 1:] = cov.astype(np.float64).cumsum(0).cumsum(1)
    H, W = cov.shape

    def F(x, y):
        x, y = np.clip(x, 0, W), np.clip(y, 0, H)
        i, j = np.minimum(np.floor(y), H - 1).astype(np.int64), np.minimum(np.floor(x), W - 1).astype(np.int64)
        fy, fx = y - i, x - j
        return (Sm[i, j] * (1 - fx) * (1 - fy) + Sm[i, j + 1] * fx * (1 - fy) + Sm[i + 1, j] * (1 - fx) * fy + Sm[i + 1, j + 1] * fx * fy)
    return (F(xb, yb) - F(xa, yb) - F(xb, ya) + F(xa, ya)) / np.maximum(1e-12, (xb - xa) * (yb - ya))


def print_glyphs(h, w, chars, at, em):
    """how much of each pixel of an h by w picture (rows up) the characters cover: `chars[i]` upright in it, the middle of its em at
    `at[i]` (pixels across and up from the picture's corner), `em` its em's (pixels across, up)"""
    cov = np.zeros((h, w), np.float32)
    E = GLYPH_EM
    gx, gy = E / 2 + GLYPH_MID[0] * E, E / 2 + GLYPH_MID[1] * E
    xs, ys = np.arange(w, dtype=np.float64), np.arange(h, dtype=np.float64)
    kx, ky = E / em[0], E / em[1]
    for ch, (cx, cy) in zip(chars, at):
        g = glyph_cover(ch)
        if g is None:
            continue
        xa, xb = gx + (xs - cx) * kx, gx + (xs + 1 - cx) * kx
        ya, yb = gy + (ys - cy) * ky, gy + (ys + 1 - cy) * ky
        cov = np.maximum(cov, box_mean(g, xa[None, :], xb[None, :], ya[:, None], yb[:, None]).astype(np.float32))
    return cov


# =====================================================================
# The book of prayers (大祓詞), a folded book (折本): its accordion-folded pages, gilt along their edges, between two boards covered in a deep
# purple brocade woven with gold (七宝, interlocking rings), a cream title slip edged in gold with its name written down it in black, tied
# round with a purple silk cord, a bow on top, its two ends running off the book to a tassel (房) lying on the table
# =====================================================================
sx_ = []
W2, D2, H2 = 0.105, 0.24, 0.022
M["paper"] = pbr("KamiPaper", lin("#f3ecd8"), rough=0.8)
pages = box("KamiSutraPages", S(W2 - 0.004, H2 - 0.006, D2 - 0.004), P(0, H2 / 2, 0), M["paper"], uv=0)
sx_.append(pages)
# (the folds' edges, gilt, every leaf)
for k in range(10):
    yy = 0.004 + (H2 - 0.008) * (k + 0.5) / 10
    for sz in (-1, 1):
        sx_.append(box(f"KamiSutraFold{k}{sz}", S(W2 - 0.006, 0.0004, 0.0012), P(0, yy, sz * (D2 / 2 - 0.0015)), M["gold"], uv=0))
uu, vv = grid01(N)
# (七宝: rings on a grid, each overlapping its neighbours, in gold on deep purple; a fainter woven texture under it)
gx, gy = (uu * 20) % 1.0, (vv * 44) % 1.0
ring_ = lambda cx, cy: np.abs(np.sqrt((gx - cx) ** 2 + (gy - cy) ** 2) - 0.5) < 0.035  # noqa: E731
shippo = (ring_(0, 0) | ring_(1, 0) | ring_(0, 1) | ring_(1, 1) | ring_(0.5, 0.5)).astype(np.float32)
weave = (np.sin(uu * math.pi * 2 * 220) * np.sin(vv * math.pi * 2 * 220) > 0).astype(np.float32)
bro = mix(mix((0.2, 0.07, 0.24), (0.26, 0.1, 0.3), fbm(N, 8, 8, 3)), (0.14, 0.05, 0.17), weave * 0.25)
brocade_tex = image("brocade", mix(bro, (0.78, 0.62, 0.28), shippo * 0.7))
M["brocade"] = pbr("KamiBrocade", (1, 1, 1), tex=brocade_tex, rough=0.45)
M["cord"] = pbr("KamiCord", lin("#5a2068"), rough=0.5)
for y, nm in ((0.0015, "Back"), (H2 - 0.0015, "Front")):
    cov = box(f"KamiSutra{nm}", S(W2, 0.003, D2), P(0, y, 0), M["brocade"], bev=0.0008, uv=0)
    # (the brocade's pattern laid square on the cover, written over the cube's own unwrap, its one layer (item 1339): till then into a
    # layer added beside it, which neither the atlas nor the export takes, so the cover wore the cube's unwrap, a quarter of the picture
    # on its top, the rings four times their size and the picture's pixels a millimetre across)
    me_ = cov.data
    uvl = me_.uv_layers.active.data
    for poly in me_.polygons:
        for li in poly.loop_indices:
            co = me_.vertices[me_.loops[li].vertex_index].co
            uvl[li].uv = (co.x / W2 + 0.5, co.y / D2 + 0.5)
    sx_.append(cov)
# (the title slip: cream, gold edged, its name written down it in black: painted into its own picture (item 1320; the docs' rule, letters
# into pictures, not of mesh: till then its three letters were the text object's, 530 points of mesh 0.4 mm over the slip, and short of
# strokes, print_glyphs), which the shrine's atlas takes in as any other)
SLZ, SLL, SLW = -0.035, 0.15, 0.026
TITLE, TITLE_EM = "大祓詞", 0.019      # (its characters' em, metres)
SLIP_PX = (80, 464)                    # (its picture: across the slip, along it; some 3,080 pixels a metre, 58 an em)
sx_.append(box("KamiSutraSlipGold", S(0.03, 0.0005, SLL + 0.006), P(0.022, H2 + 0.0002, SLZ), M["gold"], uv=0))
# (written down the slip, top to bottom from its far end, each upright with its top toward the slip's far end: across its picture (u) the
# game's +x, up it (v) toward the far end (the game's -z); each character's em's middle where its letter had it, down the slip's middle from
# 3 cm in from its far end, 3 cm apart)
_sw, _sh = SLIP_PX
_title = print_glyphs(_sh, _sw, TITLE, [(_sw / 2, (SLL - 0.03 - k * 0.03) / SLL * _sh) for k in range(len(TITLE))],
                      (TITLE_EM / SLW * _sw, TITLE_EM / SLL * _sh))
M["slip"] = pbr("KamiSlip", (1, 1, 1), tex=image("KamiSlipTitle", mix(srgb("#f4ecd4"), srgb(INK), _title)), rough=0.7)
slip = box("KamiSutraSlip", S(SLW, 0.0005, SLL), P(0.022, H2 + 0.0005, SLZ), M["slip"], uv=0)
# (its top the picture, from its corner; its sides and underside a point of the plain paper by its near end; written over the cube's own
# unwrap, its one layer: a layer added beside it isn't the one the atlas moves or the export gives the game, which drew a quarter of the
# picture over the slip)
me_ = slip.data
uvl = me_.uv_layers.active.data
for poly in me_.polygons:
    for li in poly.loop_indices:
        co = me_.vertices[me_.loops[li].vertex_index].co
        uvl[li].uv = (co.x / SLW + 0.5, co.y / SLL + 0.5) if poly.normal.z > 0.5 else (0.5, 0.06)
sx_.append(slip)
# (the cord round its middle, a bow on top)
CZ = 0.07
# (item 574, batch 5: the cord, its bow, its ends and the tassel as lean as they're seen, the book some 60 pixels across in the shrine's
# view: the cord 24 round and 4 about (was 40 by 6), the bow's loops 10 by 3 (16 by 6), the ends 4 sided (8), the tassel's knot a ball of
# quads (a UV sphere 14 by 8, its poles fans), its band 10 sided (14), its threads three sided and open at their ends (5, closed), under a
# millimetre and a pixel across: all of it 588 triangles, under the 600 optimize_glb.py thinned it to when it came to 1,700)
bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.04, major_segments=24, minor_segments=4, location=P(0, H2 / 2, CZ))
cord = active()
cord.scale = (W2 / 2 + 0.0015, H2 / 2 + 0.0015, 0.08)
apply_scale(cord)
cord.rotation_euler = (math.pi / 2, 0, 0)
sx_.append(finish(cord, "KamiSutraCord", M["cord"]))
for sd in (-1, 1):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.008, minor_radius=0.0013, major_segments=10, minor_segments=3, location=P(sd * 0.008, H2 + 0.002, CZ))
    sx_.append(finish(active(), f"KamiSutraBow{sd}", M["cord"]))
# (the two ends of the cord from the bow over the book's edge and down onto the table, to the tassel)
TX, TZ = W2 / 2 + 0.05, CZ + 0.03
for j, off in enumerate((-0.003, 0.003)):
    path = [(0.0, H2 + 0.002, CZ + off), (W2 / 2, H2 + 0.002, CZ + off * 1.5), (W2 / 2 + 0.008, H2 * 0.5, CZ + off * 2 + 0.004),
            (W2 / 2 + 0.018, 0.002, CZ + off * 2 + 0.012), (TX - 0.012, 0.002, TZ - 0.004)]
    for i in range(len(path) - 1):
        a, b = Vector(P(*path[i])), Vector(P(*path[i + 1]))
        mid, d = (a + b) / 2, b - a
        bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.0013, depth=d.length + 0.002, location=mid)
        c = active()
        c.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        sx_.append(finish(c, f"KamiSutraTail{j}{i}", M["cord"]))
# (the tassel, lying on the table: a knotted head, a gold band, a spray of silk threads)
tdir = Vector(P(1, 0, 0.35)).normalized()
head = Vector(P(TX - 0.008, 0.005, TZ - 0.003))
bpy.ops.mesh.primitive_cube_add(size=0.012, location=head)
_kn = active()
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.subdivide(number_cuts=1)
bpy.ops.object.mode_set(mode="OBJECT")
for _v in _kn.data.vertices:
    _v.co = _v.co.normalized() * 0.006
sx_.append(finish(_kn, "KamiSutraTasselHead", M["cord"]))
bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.0055, depth=0.005, location=head + tdir * 0.007)
band = active()
band.rotation_euler = tdir.to_track_quat("Z", "Y").to_euler()
sx_.append(finish(band, "KamiSutraTasselBand", M["gold"]))
frng = np.random.default_rng(9)
for i in range(22):
    a_ = i / 22 * 2 * math.pi
    spread = Vector((0, 0, 0))
    side = Vector(P(0, 0, 1)).cross(tdir).normalized()
    up = tdir.cross(side).normalized()
    r0 = 0.004
    p0 = head + tdir * 0.009 + side * math.cos(a_) * r0 + up * math.sin(a_) * r0 * 0.5
    ln = 0.03 + float(frng.uniform(-0.004, 0.004))
    p1 = head + tdir * (0.009 + ln) + side * math.cos(a_) * (r0 + 0.004) + up * math.sin(a_) * 0.001
    p1.z = max(p1.z, 0.0012)
    d = p1 - p0
    bpy.ops.mesh.primitive_cylinder_add(vertices=3, radius=0.0007, depth=d.length, location=(p0 + p1) / 2, end_fill_type="NOTHING")
    f_ = active()
    f_.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    sx_.append(finish(f_, f"KamiSutraFringe{i}", M["cord"]))
sutra = bpy.data.objects.new("KamiSutra", None)
bpy.context.collection.objects.link(sutra)
for o in sx_:
    if o.parent is None:
        o.parent = sutra

# =====================================================================
# The offering table (in the altar's own frame and size): its top three boards of keyaki side by side, their grain along the table and their
# rings showing, each board its own; a dark lip along the front and sides with a gold line inlaid inside it, gold caps on the two front corners,
# (no apron under it: it's a shelf hung on the wall now, on two cloud brackets, the owner's)
# =====================================================================
tx_ = []
# (item 1131: built at the size the game draws it, 0.36 deep and 0.837 long (it drew a 0.58 by 0.9 one scaled down to that, TABLE_DEEP and
# TABLE_LONG, its gold corners oblong, its nails oval, its front lip thinner than its sides): its corners square, its lips alike, its nails round)
TD, TL, TT = 0.36, 0.9 * 0.93, 0.034
M["keyaki"] = [pbr(f"KamiTable{k}", (1, 1, 1), tex=t, rough=0.45) for k, t in enumerate(keyaki_texs)]
M["keyakiDark"] = pbr("KamiTableDark", (1, 1, 1), tex=keyaki_dark_tex, rough=0.5)
for k in range(3):
    bw = TD / 3
    tx_.append(box(f"KamiTableBoard{k}", S(bw - 0.0015, TT, TL), P(-TD / 2 + bw * (k + 0.5), -TT / 2, 0), M["keyaki"][k], bev=0.001, uv=0.45))
# (a dark backing under the seams, so the joints read)
tx_.append(box("KamiTableCore", S(TD - 0.01, TT - 0.004, TL - 0.01), P(0, -TT / 2, 0), M["eaveLine"], uv=0))
LIP, LIP_H = 0.014, 0.012
tx_.append(box("KamiTableLipF", S(LIP, LIP_H, TL), P(-TD / 2 + LIP / 2, LIP_H / 2, 0), M["keyakiDark"], bev=0.001))
for sd in (-1, 1):
    tx_.append(box(f"KamiTableLip{sd}", S(TD - LIP, LIP_H, LIP), P(LIP / 2, LIP_H / 2, sd * (TL / 2 - LIP / 2)), M["keyakiDark"], bev=0.001))
tx_.append(box("KamiTableInlayF", S(0.004, 0.0006, TL - 2 * LIP - 0.024), P(-TD / 2 + LIP + 0.012, 0.0003, 0), M["gold"], uv=0))
for sd in (-1, 1):
    tx_.append(box(f"KamiTableInlay{sd}", S(TD - LIP - 0.024, 0.0006, 0.004), P(LIP / 2 + 0.006, 0.0003, sd * (TL / 2 - LIP - 0.012)), M["gold"], uv=0))
CAP = 0.042
for sd in (-1, 1):
    zc_ = sd * (TL / 2 - CAP / 2)
    tx_.append(box(f"KamiTableCapTop{sd}", S(CAP, 0.0024, CAP), P(-TD / 2 + CAP / 2, LIP_H + 0.0012, zc_), M["gold"], uv=0))
    tx_.append(box(f"KamiTableCapFront{sd}", S(0.0024, LIP_H + TT, CAP), P(-TD / 2 - 0.0012, (LIP_H - TT) / 2, zc_), M["gold"], uv=0))
    tx_.append(box(f"KamiTableCapSide{sd}", S(CAP, LIP_H + TT, 0.0024), P(-TD / 2 + CAP / 2, (LIP_H - TT) / 2, sd * (TL / 2 + 0.0012)), M["gold"], uv=0))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.004, segments=10, ring_count=6, location=P(-TD / 2 + CAP / 2 - 0.004, LIP_H + 0.0034, zc_ - sd * 0.004))
    tx_.append(finish(active(), f"KamiTableCapNail{sd}", M["gold"]))
table = bpy.data.objects.new("KamiTable", None)
bpy.context.collection.objects.link(table)
for o in tx_:
    if o.parent is None:
        o.parent = table

# =====================================================================
# The shelf's bracket (雲形の棚受け, the owner's, after their photo): one board of dark keyaki on edge, standing out from the wall under the
# shelf: along its top an arm under the shelf, its end a rounded cloud head; from it, back toward the wall and down, the cloud: a C curled up
# into it and two lobes more, each lower and further in, into the plate against the wall, which runs on down below them to a rounded end.
# Low (its outline 23 points, one board thick: 25 faces). In its own frame: the wall at x = 0, out to -x, its top (under the shelf) at y = 0
# =====================================================================
BR_D, BR_T = 0.26, 0.03
_bk = BR_D / 0.3
BR_PROFILE = [(0.0, 0.0), (BR_D, 0.0),
              (BR_D + 0.008, -0.014), (BR_D + 0.006, -0.042), (BR_D - 0.016, -0.066), (BR_D - 0.046, -0.07),
              (BR_D - 0.066 * _bk, -0.058),
              (BR_D - 0.084 * _bk, -0.07), (BR_D - 0.088 * _bk, -0.098),
              (BR_D - 0.104 * _bk, -0.128), (BR_D - 0.134 * _bk, -0.142), (BR_D - 0.162 * _bk, -0.136),
              (BR_D - 0.178 * _bk, -0.15), (BR_D - 0.184 * _bk, -0.176),
              (BR_D - 0.2 * _bk, -0.204), (BR_D - 0.228 * _bk, -0.214),
              (0.05, -0.236), (0.036, -0.262),
              (0.036, -0.33), (0.03, -0.35), (0.018, -0.36), (0.006, -0.356), (0.0, -0.35)]
_nb = len(BR_PROFILE)
# (item 1131: half as long down the wall as it was drawn first, the owner's (2026-11-11), built so here: the game had drawn it with half its
# height, a scale on it)
_bv = [P(-u, v * 0.5, -BR_T / 2) for u, v in BR_PROFILE] + [P(-u, v * 0.5, BR_T / 2) for u, v in BR_PROFILE]
_bf = [tuple(range(_nb))[::-1], tuple(range(_nb, 2 * _nb))] + [(i, (i + 1) % _nb, _nb + (i + 1) % _nb, _nb + i) for i in range(_nb)]
bracket_ = mesh_obj("KamiBracketBoard", _bv, _bf, M["keyakiDark"])
_bm = bmesh.new(); _bm.from_mesh(bracket_.data)
bmesh.ops.recalc_face_normals(_bm, faces=_bm.faces)
_bm.to_mesh(bracket_.data); _bm.free()
uv_grain(bracket_, 0.3)
bracket = bpy.data.objects.new("KamiBracket", None)
bpy.context.collection.objects.link(bracket)
bracket_.parent = bracket

# =====================================================================
# A little lantern for before the shrine (神前灯籠, the owner's: two, after their photo): hinoki, its foot, a square post, a little table
# on it, the firebox (火袋) of paper on a lattice lit from inside, a post at each of its corners, a hipped roof over it and a gold jewel on
# its top. Low: 71 faces. Its foot's middle at the origin
# =====================================================================
_lp = np.ones((64, 64, 3), np.float32) * np.array([0.98, 0.92, 0.78], np.float32)
_g = np.arange(64)
_line = (np.abs(_g - 31.5) < 1.6) | (_g < 3) | (_g > 60)
_lp[_line, :] = (0.42, 0.28, 0.16)
_lp[:, _line] = (0.42, 0.28, 0.16)
M["lanternPaper"] = pbr("KamiLanternPaper", (1, 1, 1), tex=image("T_KamiLanternPaper", _lp), emit=(1.0, 0.75, 0.42), emit_strength=2.0, rough=0.9)
lx_ = []
# (its foot thinner, a slab with a low slope up to the post on it, as a stone lantern's (the owner's, 2026-11-13, item 68: "the foot a little
# thinner, and some lines": the slope's hips the lines, toward the post's corners); it was one block 1.2 cm thick; then thicker again (the
# owner's, 2026-11-14, item 86: "the lamp's foot thicker"): the slab 0.4 -> 0.8 cm, the slope 0.4 -> 0.6 cm, its lines kept)
lx_.append(box("KamiLanternFoot", S(0.045, 0.008, 0.045), P(0, 0.004, 0), wood(), uv=0.1))
_slope = box("KamiLanternFootSlope", S(0.043, 0.006, 0.043), P(0, 0.011, 0), wood(), uv=0.1)
for _v in _slope.data.vertices:
    if _v.co.z > 0:
        _v.co.x *= 0.5; _v.co.y *= 0.5
_slope.data.update()
lx_.append(_slope)
lx_.append(box("KamiLanternPost", S(0.014, 0.05, 0.014), P(0, 0.033, 0), wood(), uv=0.1))
lx_.append(box("KamiLanternTable", S(0.036, 0.008, 0.036), P(0, 0.062, 0), wood(), uv=0.1))
_paper = box("KamiLanternBox", S(0.028, 0.034, 0.028), P(0, 0.083, 0), M["lanternPaper"], uv=0)
# (each of its sides the whole picture, its lattice)
for poly in _paper.data.polygons:
    n_ = poly.normal
    for li in poly.loop_indices:
        co = _paper.data.vertices[_paper.data.loops[li].vertex_index].co
        a_ = co.y if abs(n_.x) > 0.5 else co.x
        _paper.data.uv_layers.active.data[li].uv = (a_ / 0.028 + 0.5, co.z / 0.034 + 0.5)
lx_.append(_paper)
for lsx in (-1, 1):
    for lsz in (-1, 1):
        lx_.append(box(f"KamiLanternCorner{lsx}{lsz}", S(0.005, 0.036, 0.005), P(lsx * 0.0145, 0.083, lsz * 0.0145), M["woodDark"], uv=0.1))
lx_.append(box("KamiLanternLid", S(0.034, 0.004, 0.034), P(0, 0.102, 0), wood(), uv=0.1))
# (the roof: its eaves a square band, hipped up to a point)
_a, _y0, _y1, _ya = 0.033, 0.104, 0.109, 0.132
_rv = [P(lsx * _a, _y0, lsz * _a) for lsx, lsz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + \
      [P(lsx * _a, _y1, lsz * _a) for lsx, lsz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [P(0, _ya, 0)]
_rf = [(3, 2, 1, 0)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)] + [(4 + i, 4 + (i + 1) % 4, 8) for i in range(4)]
_roof = mesh_obj("KamiLanternRoof", _rv, _rf, M["woodDark"])
_bm = bmesh.new(); _bm.from_mesh(_roof.data)
bmesh.ops.recalc_face_normals(_bm, faces=_bm.faces)
_bm.to_mesh(_roof.data); _bm.free()
uv_grain(_roof, 0.1)
lx_.append(_roof)
# (the jewel on its top (宝珠, the owner's: the octahedron there was a sharp lump): a plump onion of gold, its point drawn up, on a low
# eight-sided seat; each ring closed with a ladder of quads, never a fan into one point)
def _ringed(name, prof, segs, mat_, y0):
    """a turned piece of rings (r, y), y over y0: smooth, its first and last rings each closed with a ladder of quads"""
    bm_ = bmesh.new()
    rings = []
    for r_, y_ in prof:
        rings.append([bm_.verts.new(P(r_ * math.cos(2 * math.pi * j / segs), y0 + y_, r_ * math.sin(2 * math.pi * j / segs))) for j in range(segs)])
    for a_, b_ in zip(rings, rings[1:]):
        for j in range(segs):
            bm_.faces.new((a_[j], a_[(j + 1) % segs], b_[(j + 1) % segs], b_[j]))
    ladder_fill(bm_, rings[0][::-1])
    ladder_fill(bm_, rings[-1])
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    me_ = bpy.data.meshes.new(name)
    bm_.to_mesh(me_); bm_.free()
    o_ = bpy.data.objects.new(name, me_)
    bpy.context.collection.objects.link(o_)
    return finish(o_, name, mat_, smooth_shade=True)


_hy = _ya - 0.0008
lx_.append(_ringed("KamiLanternCapSeat", [(0.0042, 0.0), (0.0046, 0.0012), (0.0034, 0.0021)], 8, M["gold"], _hy))
lx_.append(_ringed("KamiLanternCapJewel", [(0.0021, 0.0017), (0.0043, 0.0027), (0.0055, 0.0043), (0.0052, 0.006), (0.0037, 0.0077),
                                           (0.0018, 0.0092), (0.0006, 0.0103)], 10, M["gold"], _hy))
lantern = bpy.data.objects.new("KamiLantern", None)
bpy.context.collection.objects.link(lantern)
for o in lx_:
    o.parent = lantern

# =====================================================================
# The sake flask (御神酒徳利): white porcelain, a round belly narrowing to a long neck and a flared lip; a red cord tied round the neck with
# its knot, a folded paper streamer (紙垂) hanging from it, and a paper label down the belly with 御神酒 written on it inside a red border.
# Its foot's middle at the origin (it's tipped about it as it pours)
# =====================================================================
fx_ = []
M["redCord"] = pbr("KamiRedCord", lin("#c4302a"), rough=0.55)
FPROF = [(0.0, 0.0), (0.022, 0.0), (0.03, 0.003), (0.036, 0.01), (0.04, 0.026), (0.0395, 0.042), (0.036, 0.056), (0.028, 0.072), (0.019, 0.086),
         (0.0125, 0.1), (0.011, 0.114), (0.0108, 0.128), (0.0125, 0.138), (0.015, 0.145), (0.0148, 0.1495), (0.012, 0.15), (0.009, 0.147),
         (0.0085, 0.136)]
# (its glaze painted in cobalt (染付): a double line round the foot, a band of waves (青海波) round the shoulder between double lines, a line
# round the neck; UVs round it (u) and up it (v, the flask's height))
_fu, _fv = grid01(512)
fl = np.ones((512, 512, 3), np.float32) * np.asarray((0.95, 0.94, 0.9), np.float32)
COB = (0.12, 0.2, 0.5)
for lo_, hi_ in ((0.012, 0.022), (0.84, 0.848)):
    fl = mix(fl, COB, ((_fv >= lo_) & (_fv <= hi_)).astype(np.float32) * 0.9)
# (the sea round its foot: rows of nested arcs (青海波) from the foot up to about a third of its height, deeper blue toward the bottom, fading
# out as they rise)
SEA_TOP = 0.34
band = (_fv > 0.025) & (_fv < SEA_TOP)
wy = (_fv - 0.025) / (SEA_TOP - 0.025) * 4.0
row = np.floor(wy)
wx = _fu * 22 + row * 0.5
cx_ = np.floor(wx) + 0.5
dd = np.sqrt((wx - cx_) ** 2 + (wy - row) ** 2)
waves = (np.abs((dd * 5) % 1.0 - 0.5) < 0.17) & (dd < 0.62)
depth = np.clip(1.0 - (_fv - 0.025) / (SEA_TOP - 0.025), 0, 1)
SEA_DEEP, SEA_LIGHT = (0.06, 0.13, 0.42), (0.3, 0.48, 0.78)
sea = mix(np.broadcast_to(np.asarray(SEA_LIGHT, np.float32), _fv.shape + (3,)), SEA_DEEP, depth)
fl = mix(fl, sea, (band & waves).astype(np.float32) * (0.45 + 0.5 * depth))
# (a wash of pale blue under the waves, the water itself, strongest at the foot)
fl = mix(fl, (0.55, 0.68, 0.88), band.astype(np.float32) * depth * 0.35)
# (along the top of the sea, the crests breaking: a scalloped line of foam curling over)
crest_y = SEA_TOP - 0.012 + 0.012 * np.abs(np.sin(_fu * math.pi * 22))
crest = np.abs(_fv - crest_y) < 0.006
fl = mix(fl, COB, crest.astype(np.float32) * 0.85)
M["flaskGlaze"] = pbr("KamiFlaskGlaze", (1, 1, 1), tex=image("flaskGlaze", fl), rough=0.22)
fb_ = lathe("KamiFlaskBody", FPROF, M["flaskGlaze"], segs=48)
_me = fb_.data
_uvl = _me.uv_layers.active.data
for _poly in _me.polygons:
    for _li in _poly.loop_indices:
        _co = _me.vertices[_me.loops[_li].vertex_index].co
        _uvl[_li].uv = (math.atan2(_co.y, _co.x) / (2 * math.pi) + 0.5, _co.z / 0.15)
fx_.append(fb_)
# (14 round, 4 about (item 574: it was 24 by 6, 288 triangles of a cord a few millimetres thick); it stands out of the neck's outline, so it
# stays a ring of its own, in the knot's red)
bpy.ops.mesh.primitive_torus_add(major_radius=0.0122, minor_radius=0.0021, major_segments=14, minor_segments=4, location=P(0, 0.112, 0))
fx_.append(finish(active(), "KamiFlaskCord", M["redCord"]))
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0042, segments=10, ring_count=6, location=P(-0.0128, 0.112, 0))
fx_.append(finish(active(), "KamiFlaskKnot", M["redCord"]))
for j, (dz, ln) in enumerate(((-0.003, 0.03), (0.003, 0.026))):
    tail = box(f"KamiFlaskCordTail{j}", S(0.0018, ln, 0.0024), P(-0.0135 - 0.002, 0.112 - ln / 2, dz), M["redCord"], uv=0)
    tail.rotation_euler = (0, 0.08 * (1 if j else -1), 0)
    fx_.append(tail)
# (the streamer: a strip of paper cut and folded back and forth, hanging in four steps)
zz_, yy_ = 0.0, 0.106
for k in range(4):
    w_ = 0.013
    fx_.append(box(f"KamiFlaskShide{k}", S(0.0006, 0.012, w_), P(-0.017 - k * 0.001, yy_ - 0.006, zz_ + (0.004 if k % 2 else -0.004)), M["paper"], uv=0))
    yy_ -= 0.012
# (the label down the belly, facing out from the flask's front (-x), a red border round it, its name written in black)
LX = -0.0402
fx_.append(box("KamiFlaskLabel", S(0.0008, 0.06, 0.03), P(LX, 0.04, 0), M["paper"], uv=0))
for nm, size, at in (("T", S(0.0006, 0.0015, 0.027), (0.067,)), ("B", S(0.0006, 0.0015, 0.027), (0.013,))):
    fx_.append(box(f"KamiFlaskLabelRed{nm}", size, P(LX - 0.0006, at[0], 0), M["redCord"], uv=0))
for sd in (-1, 1):
    fx_.append(box(f"KamiFlaskLabelRedS{sd}", S(0.0006, 0.055, 0.0015), P(LX - 0.0006, 0.04, sd * 0.0128), M["redCord"], uv=0))
# (its name, 御神酒, written down it: drawn onto the label's picture once it's baked (item 1320: till then letters of the text object's mesh
# baked in with the rest), each character's em's middle down the label's middle from 5.6 cm up, 1.6 cm apart, 1.45 cm an em)
FLASK_NAME, FLASK_EM = "御神酒", 0.0145
FLASK_AT = [(0.0, 0.056 - k * 0.016) for k in range(len(FLASK_NAME))]      # (the game's z and y, the label as it lies flat)
# (the label and all on it wrapped onto the belly: every point taken round the flask at its height, as far out from the glaze as it was from
# the label's flat back, so it lies on the curve, not off it)
OUT = [(r, y) for r, y in FPROF[1:10]]


def body_r(y):
    for (r0, y0), (r1, y1) in zip(OUT, OUT[1:]):
        if y0 <= y <= y1:
            return r0 + (r1 - r0) * (y - y0) / (y1 - y0)
    return OUT[-1][0]


def wrap(o, cuts=0):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if cuts:
        # (cut across its face both ways, as it bends round the flask and with its swell, but not through its paper's thickness: cut
        # every way, a label a few centimetres square was 1,452 triangles)
        bm_ = bmesh.new()
        bm_.from_mesh(o.data)
        round_ = [e for e in bm_.edges if e.calc_length() > 0.004]
        bmesh.ops.subdivide_edges(bm_, edges=round_, cuts=cuts, use_grid_fill=True)
        bm_.to_mesh(o.data)
        bm_.free()
    for vt in o.data.vertices:
        gx, gy, gz = vt.co.x, vt.co.z, -vt.co.y          # (the game's frame)
        r = body_r(gy)
        rad = r + 0.0004 + (LX - gx)
        a = gz / r
        vt.co = Vector(P(-rad * math.cos(a), gy, rad * math.sin(a)))
    o.data.update()


for o in fx_:
    if o.name.startswith("KamiFlaskLabel"):
        wrap(o, cuts=10)
# (item 574, the shrine area's third batch, redone after the Tester's check: the flask's body a clean low lathe, 24 round (16 showed
# straight runs along the shoulder in the shrine's view), its profile in 11 points, its foot closed by a ladder (the lathe was 48 round,
# 1,632 triangles fanned into its foot's middle, and the decimator made 600 slivers of it), wearing the glaze's own picture as the lathe did
# (round it, and up it by height). The label a thin sheet of paper on the belly, in the room's toon light as it was: baked into the glaze,
# it came out greyer than the body, its name thin and grey and its border dull, in the glaze's glossier light. Its paper and red border are
# baked from the pieces they were onto a picture of its own, sharp (8 pixels a millimetre), its name drawn onto that (item 1320: till then
# baked from the text object's letters, 739 triangles of text, strokes short); the paper streamer wears that picture's plain paper, so the
# two are one draw. The red cord, its knot and tails kept as they were (the cord 14 round, 4 about). It's picked up and poured from: stage A
# only)
_fl_hi = [o for o in fx_ if o.name == "KamiFlaskBody" or o.name.startswith("KamiFlaskLabel")]
FLOW = [(0.022, 0.0), (0.033, 0.005), (0.04, 0.026), (0.0385, 0.05), (0.028, 0.072), (0.016, 0.092), (0.011, 0.114), (0.0112, 0.13), (0.015, 0.145),
        (0.012, 0.15), (0.0085, 0.136)]
FSEG = 24
bm = bmesh.new()
_rings = [[bm.verts.new(P(r * math.cos(j / FSEG * 2 * math.pi), y, r * math.sin(j / FSEG * 2 * math.pi))) for j in range(FSEG)] for r, y in FLOW]
_uv = bm.loops.layers.uv.new()
for i in range(len(FLOW) - 1):
    for j in range(FSEG):
        j2 = (j + 1) % FSEG
        f = bm.faces.new((_rings[i][j], _rings[i][j2], _rings[i + 1][j2], _rings[i + 1][j]))
        # (the glaze's picture as the lathe wore it: round it (u), up it by height (v, over its 15 cm))
        for lp, (jj, ii) in zip(f.loops, ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))):
            lp[_uv].uv = (jj / FSEG, FLOW[ii][1] / 0.15)
# (its foot, closed (a ladder on export), in the glaze's plain white below the foot's line)
_foot = bm.faces.new(list(reversed(_rings[0])))
for lp in _foot.loops:
    lp[_uv].uv = (0.5, 0.003)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
_fme = bpy.data.meshes.new("KamiFlaskBodyLow")
bm.to_mesh(_fme)
bm.free()
_flo = bpy.data.objects.new("KamiFlaskBodyLow", _fme)
bpy.context.collection.objects.link(_flo)
for pl in _fme.polygons:
    pl.use_smooth = pl.index != len(_fme.polygons) - 1
_flo.data.materials.append(M["flaskGlaze"])
# (the label's sheet: 6 by 6 quads where the label's face was (by 2 it didn't follow the belly's swell, and where it sank under the paper
# the name baked away in bands), a fifth of a millimetre in from its edges (the edges' rays missed, black lines), a little proud of the paper
# it's baked from (0.9 mm off the glaze once laid on its curve, the paper's face 0.8, the name's 1.2), facing out; laid round the belly as
# the label was)
_lb = bmesh.new()
_lv = [[_lb.verts.new(P(LX - 0.0005, 0.0102 + 0.0596 * (r_ / 6), -0.0148 + 0.0296 * (c_ / 6))) for c_ in range(7)] for r_ in range(7)]
_luv = _lb.loops.layers.uv.new()
for r_ in range(6):
    for c_ in range(6):
        f = _lb.faces.new((_lv[r_][c_], _lv[r_][c_ + 1], _lv[r_ + 1][c_ + 1], _lv[r_ + 1][c_]))
        for lp, (cc, rr) in zip(f.loops, ((c_, r_), (c_ + 1, r_), (c_ + 1, r_ + 1), (c_, r_ + 1))):
            lp[_luv].uv = (cc / 6, rr / 6)
_lb.normal_update()
_lb.faces.ensure_lookup_table()
if _lb.faces[0].normal.x > 0:
    for f in _lb.faces:
        f.normal_flip()
_lme = bpy.data.meshes.new("KamiFlaskLabelSheet")
_lb.to_mesh(_lme)
_lb.free()
_lsh = bpy.data.objects.new("KamiFlaskLabelSheet", _lme)
bpy.context.collection.objects.link(_lsh)
wrap(_lsh)
FLB = (256, 512)
img_lc = bpy.data.images.new("KamiFlaskLabel", *FLB)
_lbm = bpy.data.materials.new("KamiFlaskLabelBake")
_lbm.use_nodes = True
_ltn = _lbm.node_tree.nodes.new("ShaderNodeTexImage")
_ltn.image = img_lc
_lbm.node_tree.nodes.active = _ltn
_lsh.data.materials.append(_lbm)
_sc = bpy.context.scene
_sc.render.engine = "CYCLES"
_sc.cycles.device = "CPU"
_sc.cycles.samples = 16
_sc.render.bake.use_clear = True
_sc.render.bake.use_pass_direct = False
_sc.render.bake.use_pass_indirect = False
_sc.render.bake.use_pass_color = True
bpy.ops.object.select_all(action="DESELECT")
for _o in _fl_hi:
    if _o.name.startswith("KamiFlaskLabel"):
        _o.select_set(True)
_lsh.select_set(True)
bpy.context.view_layer.objects.active = _lsh
# (from 5 mm out in as far again: only the label's pieces are there to be met)
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_selected_to_active=True, cage_extrusion=0.005, max_ray_distance=0.01, margin=4)
_lp = np.array(img_lc.pixels[:], np.float32).reshape(FLB[1], FLB[0], 4)
# (its name in its ink on the baked paper, where its letters were baked (their ink boxes' middles within 4 pixels of the old's, the old's
# short of strokes): the picture over the sheet as it lay flat, across it (u) the game's z from -0.0148, up it (v) y from 0.0102, which the
# wrap round the belly keeps)
_lp[..., :3] = mix(_lp[..., :3], srgb(INK), print_glyphs(FLB[1], FLB[0], FLASK_NAME,
                                                         [((z + 0.0148) / 0.0296 * FLB[0], (y - 0.0102) / 0.0596 * FLB[1]) for z, y in FLASK_AT],
                                                         (FLASK_EM / 0.0296 * FLB[0], FLASK_EM / 0.0596 * FLB[1])))
# (its name's strokes made pure black and two pixels bolder all round, its red border a pixel wider: drawn as a picture, a few pixels across
# in the shrine's view, they're shrunk with the paper round them and came out thin and grey, the border dull, where the pieces had been drawn
# sharp at the screen's own pixels; so bold, the shrine's view's label reads as dark and as red as it did)
_lum = _lp[..., 0] * 0.3 + _lp[..., 1] * 0.59 + _lp[..., 2] * 0.11
_ink = (_lum < 0.35) & ((_lp[..., 0] - _lp[..., 1]) < 0.12)
_red = (_lp[..., 0] - (_lp[..., 1] + _lp[..., 2]) / 2) > 0.25


def _grow(m_, n_):
    g_ = m_.copy()
    for dy_ in range(-n_, n_ + 1):
        for dx_ in range(-n_, n_ + 1):
            if dy_ * dy_ + dx_ * dx_ <= n_ * n_ + 1:
                g_ |= np.roll(np.roll(m_, dy_, 0), dx_, 1)
    return g_


_redc = _lp[_red, :3].mean(axis=0) if _red.any() else np.array(lin("#c4302a"), np.float32)
_lp[_grow(_red, 1) & ~_ink, :3] = _redc
_lp[_grow(_ink, 2), :3] = 0.012
img_lc.pixels.foreach_set(_lp.ravel())
img_lc.pack()
_sc.render.engine = "BLENDER_EEVEE"
M["flaskPaper"] = pbr("KamiFlaskPaper", (1, 1, 1), tex=img_lc, rough=0.8)
_lsh.data.materials.clear()
_lsh.data.materials.append(M["flaskPaper"])
# (the streamer in the label's plain paper: its top margin, above the red border)
for _o in fx_:
    if _o.name.startswith("KamiFlaskShide"):
        _o.data.materials.clear()
        _o.data.materials.append(M["flaskPaper"])
        _sl = _o.data.uv_layers.new()
        for d_ in _sl.data:
            d_.uv = (0.5, 0.985)
fx_ = [o for o in fx_ if o not in _fl_hi]
for _o in _fl_hi:
    bpy.data.objects.remove(_o)
_flo.name = "KamiFlaskBody"
fx_ += [_flo, _lsh]
flask = bpy.data.objects.new("KamiFlask", None)
bpy.context.collection.objects.link(flask)
for o in fx_:
    if o.parent is None:
        o.parent = flask

# =====================================================================
# The stand the three sake cups sit on (in the shrine's frame, before it): a long porcelain tray, its corners rounded and its rim curling up
# and out, on a low foot ring; glazed a deep cobalt (瑠璃釉) with emerald and turquoise running through it in flowing streaks, as a kiln
# leaves them; its well flat at 1.75 cm up, where the cups' feet are
# =====================================================================
cs_ = []
uu_, vv_ = grid01(512)
warp_ = (fbm(512, 3, 3, 4) - 0.5) * 0.35
flow = fbm(512, 6, 2, 5)
band = np.sin((uu_ * 7 + vv_ * 2 + warp_ * 3 + flow * 2.5) * math.pi * 2) * 0.5 + 0.5
glaze_ = mix((0.015, 0.035, 0.13), (0.025, 0.065, 0.2), fbm(512, 8, 8, 4))
glaze_ = mix(glaze_, (0.04, 0.26, 0.3), smooth(0.74, 0.93, band) * smooth(0.35, 0.7, flow) * 0.8)   # (turquoise runs)
glaze_ = mix(glaze_, (0.05, 0.24, 0.14), smooth(0.8, 0.95, fbm(512, 5, 5, 4)) * 0.6)              # (emerald pools)
glaze_ = mix(glaze_, (0.3, 0.42, 0.46), smooth(0.94, 0.995, band) * 0.25)                         # (paler where it thinned)
M["ruri"] = pbr("KamiRuri", (1, 1, 1), tex=image("ruri", glaze_), rough=0.08, coat=1.0)
# (item 1131: as long as the game draws it, 0.6 of the 0.128 it was modelled with (CUPSTAND_SHORT): the same rounded oblong, the game's scale
# on it taken off)
CST, RX_S, RZ_S = 0.0175, 0.029, 0.128 * 0.6
# (the section from the foot's middle out and round to the well's middle: (how far out, as a part of the outline), height)
SEC = [(0.0, 0.0), (0.78, 0.0), (0.82, 0.0015), (0.83, 0.0045), (0.8, 0.006), (0.86, 0.008), (0.94, 0.012), (1.0, 0.0165), (1.035, 0.021),
       (1.045, 0.0232), (1.025, 0.0238), (0.985, 0.0212), (0.95, 0.0185), (0.9, 0.0176), (0.0, CST)]
NA = 72
vs, fs, uvs = [], [], []
for j in range(NA):
    t = j / NA * 2 * math.pi
    # (a rounded oblong: a superellipse, square-ish with soft corners)
    ct, st_ = math.cos(t), math.sin(t)
    ex = 0.25
    ex_x = math.copysign(abs(ct) ** ex, ct) * RX_S
    ex_z = math.copysign(abs(st_) ** ex, st_) * RZ_S
    for k_, (f, y) in enumerate(SEC):
        vs.append(P(ex_x * f, y, ex_z * f))
        uvs.append((ex_x * f / 0.09 + 0.5, ex_z * f / 0.32 + 0.5 + y * 2))
n_ = len(SEC)
for j in range(NA):
    j2 = (j + 1) % NA
    for k_ in range(n_ - 1):
        fs.append((j * n_ + k_, j * n_ + k_ + 1, j2 * n_ + k_ + 1, j2 * n_ + k_))
me_ = bpy.data.meshes.new("KamiCupStand")
me_.from_pydata(vs, [], fs)
me_.update()
uvl = me_.uv_layers.new().data
for poly in me_.polygons:
    for li in poly.loop_indices:
        uvl[li].uv = uvs[me_.loops[li].vertex_index]
st_o = bpy.data.objects.new("KamiCupStandBody", me_)
bpy.context.collection.objects.link(st_o)
finish(st_o, "KamiCupStandBody", M["ruri"], smooth_shade=True)
bpy.ops.object.select_all(action="DESELECT"); st_o.select_set(True); bpy.context.view_layer.objects.active = st_o
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=1e-6)
bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
cs_.append(st_o)
cupstand = bpy.data.objects.new("KamiCupStand", None)
bpy.context.collection.objects.link(cupstand)
for o in cs_:
    if o.parent is None:
        o.parent = cupstand

oranges.parent = root
sutra.parent = root
table.parent = root
flask.parent = root
cupstand.parent = root
flask.location = (1.0, 0, 0)
cupstand.location = (1.3, 0, 0)
oranges.location = (0.4, 0, 0)
sutra.location = (0.7, 0, 0)
table.location = (0, 1.2, 0)
parts += ox + sx_ + tx_ + fx_ + cs_ + [oranges, sutra, table, flask, cupstand]

if PREVIEW:
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = (-0.75, -0.35, 0.3)
    cam.rotation_euler = (Vector((0, 0, 0.15)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 50
    bpy.context.scene.camera = cam
    for loc, e in (((-1, -1, 1.5), 300), ((1, 1, 1), 100)):
        L = bpy.data.objects.new("L", bpy.data.lights.new("L", "AREA"))
        L.data.energy = e
        L.data.size = 1.2
        L.location = loc
        L.rotation_euler = (Vector((0, 0, 0.1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(L)
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.45, 0.4, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    bpy.context.scene.world = world

# =====================================================================
# Item 574, stage B (the owner's pipeline for what never moves, docs/BAKING.md): the shrine area's still pieces (the shrine's own, the book
# of prayers, the little lanterns, the table and the shelf's brackets) on a few pictures, the pictures themselves packed into them
# (common.py's slot_atlas: as sharp as they were; baked onto one picture, the grain and the bark's courses blurred to under half, the first
# try): the hinoki, dark hinoki, bark, keyaki, straw, silk and plain colours, on two pages (2048 by 1024, 1024 by 512); the game merges
# what shares a material, a page a draw. Left as they were: the brocade (its weave, a pixel fine, blurs shrunk by any amount), the gold
# (metal, reflecting the studio), the cut-out cards (drawn both sides), the lanterns' paper (lit from inside), the gables (their relief in
# a normal map of their own), the glazes, and all that moves or is picked up (the doors, the Ebisu, the flask, the oranges, the cups' stand)
# =====================================================================
import re as _re
ATLAS_KEEP = _re.compile(r"^(KamiGold|KamiRuri|KamiEbisu.*|KamiLanternPaper|KamiPeel|KamiLeaf|KamiDish|KamiCobalt|KamiFlaskGlaze|KamiFlaskPaper|KamiGoldLeaf|KamiRoofGable|KamiPlaque|KamiBrocade)$|Cutout")


def _still_of(*nodes):
    return [c for nd in nodes for c in nd.children if c.type == "MESH" and not c.children and len(c.data.polygons)]


M["atlas"], _cut_a = slot_atlas("KamiAtlas", _still_of(root, sutra, lantern, table, bracket), 2048, 1024, skip=lambda m: bool(ATLAS_KEEP.search(m.name)))

# ---- for the game: under each node the many small pieces merged into a few meshes, one for each material (and apart, those the game's ink
# outline passes over (the same test as DiningRoom.tsx's inkModel skip), and on the doors the crest and the corner plates, which the game finds
# by name), so it draws a handful of meshes, not hundreds
NO_INK = _re.compile(r"Gold|Cap|Plate|Crest|Seam|Bal|Katsuogi|Fold|Char|Slip|Calyx|Stem|Bow|Cord|Tail|Tassel|Fringe|Line|Inlay|Nail|Core|Pillar|Beam|Shide|Label|Knot|Edge|Jamb|Sill|Inside|Fuda|Eye|Smile|Ear|Cheek|Rod")
# (the roof's pieces (item 573: made low and clean where they're made) in meshes of their own, apart from the rest in their material: so
# optimize_glb.py, which thins any mesh over 1,500 triangles to a third, doesn't thin them with the boards and posts they were merged with)
ROOF_PIECE = _re.compile(r"Chigi|Katsuogi|Ridge")
_jn = [0]


def merge_kids(node):
    groups = {}
    for c in [c for c in node.children if c.type == "MESH" and not c.children]:
        keep = "Crest" if "Crest" in c.name else "DoorPlate" if "DoorPlate" in c.name else ""
        # (by the material it had before its area's picture took its place (item 574))
        key = (c.get("atlasFrom") or (c.active_material.name if c.active_material else ""), bool(NO_INK.search(c.name)), keep, bool(ROOF_PIECE.search(c.name)))
        groups.setdefault(key, []).append(c)
    for (mat_name, no_ink, keep, _roof), objs in groups.items():
        _jn[0] += 1
        name = f"KamiJ{_jn[0]}" + (keep or ("Line" if no_ink else "Part"))
        if len(objs) == 1:
            objs[0].name = name
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        objs[0].name = name


bpy.ops.object.mode_set(mode="OBJECT") if bpy.context.object and bpy.context.object.mode != "OBJECT" else None
for nd in [o for o in bpy.data.objects if o.type == "EMPTY"]:
    merge_kids(nd)
parts = [o for o in bpy.data.objects if o != root and (o.type in ("MESH", "EMPTY"))]
_tri = sum(sum(len(pl.vertices) - 2 for pl in o.data.polygons) for o in parts if o.type == "MESH")
print("KAMI_MERGED", len([o for o in parts if o.type == "MESH"]), "meshes", _tri, "tris")
os.makedirs(os.path.join(PROJECT, "public", "models"), exist_ok=True)
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "kamidana.glb"), os.path.join(PROJECT, "blender", "kamidana.blend"), PREVIEW)
print("KAMIDANA_DONE", len(parts), "parts")
