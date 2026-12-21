"""The takeaway's set bento (setbento.glb; item 1783, with 1780, the owner's, 2026-12-21: 「free_japanese_bento_box___3d_food_model.glb
外帶便當盒，可以拿來用」): the black plastic compartment tray a set goes out in (its rice ball, its grilled fish or meat and its grilled
vegetables, each in a cell of its own), under a clear lid pressed on; beside the cedar 折箱 of what's grilled on its own and the pulp clamshell
of the kitchen's dishes.

Made from the owner's model ("FREE Japanese Bento Box - 3D Food Model" by Halabalo067, Sketchfab, CC BY 4.0, credited with the shop's other
downloaded models; its file kept out of public/ and out of git, at blender/sources/bento/): one generated mesh of 47,588 triangles, the tray
and its food in one (teriyaki chicken, salmon, rice, broccoli, a salad, a soup cup), 1.0 by 0.71 by 0.21 in no units, a colour, a
metal-roughness and a normal picture of 1024, no occlusion. Laid out again clean and low (docs/MODELING.md, the owner's low-poly rule): the
tray rounded rectangles of 16 points (4 to a corner) joined in quads, its floor closed in a ladder (common.ladder_fill), never fanned into a
point; its cells parted by moulded ridges; no lid in the source: one made, a clear dome pressed over the rim. The food of its own is not
kept: what lies in the cells is the order's, laid in from the fire as the cedar box's is (Roasting), its rice ball in the rice cell, its
fish in the long one, its vegetables on the salad. Kept from the source, baked (docs/BAKING.md stage A: Cycles, selected to active): its
salad (shredded cabbage, carrot, red cabbage, spinach), as a low bed in the vegetables' cell; the tray's own plastic (its colour, outside and
in), under this tray's own occlusion. Added, painted: a bamboo leaf (a kumazasa's, its edges pale) along the long cell, as a Japanese bento's
fish is laid on one: a fillet of salmon, 12 cm of its 51, isn't lost on bare black plastic.

The cells (the tray's own frame, below): along its front the long cell, the length of the tray (a whole saury lies in it, as in the cedar
box); behind it, the rice cell on the left and the vegetables' on the right, on their salad. Its size the cedar box's (shops/grill/roasting/
takeout: 0.58 by 0.36, a lid's overhang over that), in the same units: it stands where that does, in its tiers.

- node "dynamic_SetTray": the tray, its origin on the middle of its foot; the salad bed part of it.
- node "dynamic_SetLid": the clear lid, a child of the tray, its origin the tray's: pressed on at 0 (the game lifts it, tilts it and
  presses it down as the set's packed). Its colour is the game's (a clear plastic shared by every lid).

The game's frame (three's): y up, the tray's long way along x, its back row (the rice's) toward -z.

Run:
    blender -b --factory-startup --python blender/setbento.py -- <project path>
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, image, ladder_fill, pbr  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(PROJECT, "blender", "sources", "bento", "bento_source.glb")
OUT = os.path.join(PROJECT, "public", "models", "setbento.glb")
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- the rings, in Blender's frame (x along the tray, its back row toward +y, z up), in the cedar box's units: (half its length, half its
# depth, its corners' round, its height)
# the tray: up its outside from its foot, out under its lip, up the lip's edge, in over its rim, down its inside to its floor
T_FOOT = (0.276, 0.166, 0.040, 0.000)
T_BELLY = (0.284, 0.174, 0.045, 0.050)
T_LIPO = (0.292, 0.182, 0.050, 0.054)
T_LIPT = (0.292, 0.182, 0.050, 0.060)
T_RIMI = (0.280, 0.170, 0.044, 0.062)
T_FLOOR = (0.268, 0.158, 0.036, 0.008)
# the lid: its skirt round the outside of the lip (5 mm off it, from 3 mm under the lip to 6 over it), in over the rim (6 mm over it), up
# its dome to its flat top, 3 mm under the next tier's foot (the cedar box's BOX_TIER, 0.1: a set stacked on a set sits on its lid)
L_SKIRT = (0.297, 0.187, 0.053, 0.051)
L_BRIM = (0.297, 0.187, 0.053, 0.066)
L_STEP = (0.284, 0.174, 0.046, 0.068)
L_DOME = (0.272, 0.162, 0.039, 0.097)
PER_CORNER = 4
# the cells' ridges: the long one between the front row and the back (at y), the short one between the rice and the vegetables (at x); each
# a ridge 12 mm across at its foot (a hair under the floor) and 5 mm at its top, 12 mm under the rim. Placed for what the game lays in them
# (game/guests/takeoutPack's SET_TRAY, its cells 5 mm in from these): the front one 14 cm deep, for a fish lying on its side (a mackerel 12
# cm across); the back row 16.4, for a skewer of shishito lying across it (15.5); the rice ball's 11 cm long, for one lying on its side (10),
# the vegetables' 38 for two skewers end to end. (The source's own were a third of it each way: its front row 19 cm deep and its back 11, a
# skewer of shishito fitted none of it.)
Y_SPLIT = -0.012
X_SPLIT = -0.135
RIDGE = dict(foot=0.006, top=0.0025, z0=0.006, z1=0.050)
# the salad's bed in the vegetables' cell, wall to wall (a millimetre off the ridges' faces and the tray's own walls, its far corner drawn in
# by the tray's rounded one): its edge 2 mm over the floor, its middle heaped, uneven, 21 mm up at the most (what's laid on it 22)
BED = dict(x0=X_SPLIT + 0.0068, x1=0.267, y0=Y_SPLIT + 0.0068, y1=0.157, nx=7, ny=3, edge=0.010, top=0.021, corner=0.012)
# the bamboo leaf along the long cell: its middle, its length and half its width, how far it's turned; how high its midrib and its edges
# lie (over the floor's 8 mm; what's laid on it 11.5); its width along it, from its stem to its point
LEAF = dict(at=(0.0, -0.088), long=0.450, half=0.040, turn=math.radians(-4.0), rib=0.0092, edge=0.0104,
            wide=((0.0, 0.0), (0.05, 0.50), (0.16, 0.88), (0.32, 1.0), (0.5, 0.97), (0.67, 0.80), (0.82, 0.54), (0.93, 0.25), (1.0, 0.0)))
# where the source's salad lies, seen from above (its own units: shredded cabbage, carrot and red cabbage on the left, spinach on the right;
# clear of the chicken in front of it and the cell's walls)
SALAD = dict(x0=-0.45, x1=-0.03, y0=-0.062, y1=0.058, z=0.12)
BAKE = 512
UP, DOWN = Vector((0, 0, 1)), Vector((0, 0, -1))


def ring_pts(spec):
    """a rounded rectangle's points, anticlockwise from above, from the front-right corner's first"""
    hx, hy, r, z = spec
    corners = [((hx - r, -hy + r), -90.0), ((hx - r, hy - r), 0.0), ((-hx + r, hy - r), 90.0), ((-hx + r, -hy + r), 180.0)]
    pts = []
    for (cx, cy), a0 in corners:
        for k in range(PER_CORNER):
            a = math.radians(a0 + 90.0 * k / (PER_CORNER - 1))
            pts.append(Vector((cx + r * math.cos(a), cy + r * math.sin(a), z)))
    return pts


def facing(f, way):
    """turn a new face the way it should face: "out" of the tray's middle line, "in" toward it, or a direction"""
    f.normal_update()
    c = f.calc_center_median()
    want = Vector((c.x, c.y, 0.0)) if way == "out" else Vector((-c.x, -c.y, 0.0)) if way == "in" else way
    if f.normal.dot(want) < 0:
        f.normal_flip()


def rings(bm, kind, specs, bands, caps):
    """the rings `specs`, `bands` (a, b, way, kind) of quads from ring a to ring b, `caps` (ring, way, kind) closed in ladders; the edges
    round every ring hard and cut (seams), each band cut open at two opposite corners as well (two strips each, laid out flat)"""
    rs = [[bm.verts.new(p) for p in ring_pts(s)] for s in specs]
    for a, b, way, k in bands:
        ra, rb = rs[a], rs[b]
        n = len(ra)
        for i in range(n):
            j = (i + 1) % n
            f = bm.faces.new((ra[i], ra[j], rb[j], rb[i]))
            facing(f, way)
            f[kind] = k
            f.smooth = True
    for c, way, k in caps:
        # (the ladder started from a corner's middle: its rungs all one way)
        for f in ladder_fill(bm, rs[c][1:] + rs[c][:1]):
            facing(f, way)
            f[kind] = k
            f.smooth = True
    for r in rs:
        for i in range(len(r)):
            e = bm.edges.get((r[i], r[(i + 1) % len(r)]))
            if e is not None:
                e.smooth = False
                e.seam = True
    for a, b, _, _ in bands:
        for i in (1, len(rs[a]) // 2 + 1):
            e = bm.edges.get((rs[a][i], rs[b][i]))
            if e is not None:
                e.seam = True
    return rs


def lerp(a, b, t):
    return a + (b - a) * t


def inside_at(z, axis):
    """how far the tray's inside reaches along x (axis 0) or y (1) at a height, on its straight walls"""
    t = (z - T_FLOOR[3]) / (T_RIMI[3] - T_FLOOR[3])
    return lerp(T_FLOOR[axis], T_RIMI[axis], t)


def ridge(bm, kind, a, b, along):
    """a cell's ridge from a to b (each (x, y) of its line's two ends at its foot and its top: ((foot_end), (top_end))), `along` 0 for x,
    1 for y: its two sides and its top, flat; its ends inside the tray's wall or the long ridge, no face there"""
    R = RIDGE
    side = 1 - along
    vs = {}
    for e, (end_foot, end_top) in enumerate((a, b)):
        for s, w_foot, w_top in ((-1, R["foot"], R["top"]), (1, R["foot"], R["top"])):
            p0 = list(end_foot) + [R["z0"]]
            p1 = list(end_top) + [R["z1"]]
            p0[side] += s * w_foot
            p1[side] += s * w_top
            vs[(e, s, 0)] = bm.verts.new(Vector(p0))
            vs[(e, s, 1)] = bm.verts.new(Vector(p1))
    n_side = [0.0, 0.0, 0.0]
    for s in (-1, 1):
        f = bm.faces.new((vs[(0, s, 0)], vs[(1, s, 0)], vs[(1, s, 1)], vs[(0, s, 1)]))
        n_side[side] = s
        facing(f, Vector((n_side[0], n_side[1], 0.3)))
        f[kind] = 1
        f.smooth = False
    f = bm.faces.new((vs[(0, -1, 1)], vs[(1, -1, 1)], vs[(1, 1, 1)], vs[(0, 1, 1)]))
    facing(f, UP)
    f[kind] = 1
    f.smooth = False


def fan(loop):
    """the faces round a corner's point that shade with it: from its face round the point both ways, stopping at a hard edge"""
    v = loop.vert
    out = [loop.face]
    for e0 in (loop.edge, loop.link_loop_prev.edge):
        f, e = loop.face, e0
        while e.smooth and len(e.link_faces) == 2:
            g = e.link_faces[0] if e.link_faces[1] is f else e.link_faces[1]
            if g in out:
                break
            out.append(g)
            nxt = [x for x in g.edges if x is not e and v in x.verts]
            if not nxt:
                break
            f, e = g, nxt[0]
    return out


def finish_part(name, bm):
    """the part made a mesh, each corner's normal set: a face shading flat keeps its own; a smooth one where a side (the biggest face round
    the point, twice any other) meets the corner the side's own, across a corner its faces' mean, weighted by their size"""
    bm.normal_update()
    nrm = []
    for f in bm.faces:
        for l in f.loops:
            if not f.smooth:
                nrm.append(f.normal.copy())
                continue
            fs = fan(l)
            big = max(fs, key=lambda g: g.calc_area())
            if all(g is big or g.calc_area() * 2.0 < big.calc_area() for g in fs):
                nrm.append(big.normal.copy())
            else:
                s = Vector()
                for g in fs:
                    s += g.normal * g.calc_area()
                nrm.append(s.normalized())
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.normals_split_custom_set([tuple(n) for n in nrm])
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


# ---- the tray: 0 foot, 1 belly, 2 the lip's underside edge, 3 the lip's top edge, 4 the rim's inner edge, 5 the floor; its faces' kind 0
# outside (and the rim's top), 1 inside (its walls, its floor, its ridges), 2 the salad, 3 the bamboo leaf
bm = bmesh.new()
kind = bm.faces.layers.int.new("kind")
rings(bm, kind, [T_FOOT, T_BELLY, T_LIPO, T_LIPT, T_RIMI, T_FLOOR],
      [(0, 1, "out", 0), (1, 2, DOWN, 0), (2, 3, "out", 0), (3, 4, UP, 0), (4, 5, "in", 1)], [(5, UP, 1)])
# (the ridges' ends 3 mm into the tray's wall, following its slant; the short one's front end in the long one's middle)
ex0, ex1 = inside_at(RIDGE["z0"], 0) + 0.003, inside_at(RIDGE["z1"], 0) + 0.003
ridge(bm, kind, ((-ex0, Y_SPLIT), (-ex1, Y_SPLIT)), ((ex0, Y_SPLIT), (ex1, Y_SPLIT)), 0)
ey0, ey1 = inside_at(RIDGE["z0"], 1) + 0.003, inside_at(RIDGE["z1"], 1) + 0.003
ridge(bm, kind, ((X_SPLIT, Y_SPLIT), (X_SPLIT, Y_SPLIT)), ((X_SPLIT, ey0), (X_SPLIT, ey1)), 1)
tray = finish_part("dynamic_SetTray", bm)

# ---- the salad's bed: a grid, its edge low, its middle row mounded
bm = bmesh.new()
kind = bm.faces.layers.int.new("kind")
B = BED
grid = {}
for i in range(B["nx"] + 1):
    for j in range(B["ny"] + 1):
        x = lerp(B["x0"], B["x1"], i / B["nx"])
        y = lerp(B["y0"], B["y1"], j / B["ny"])
        rim = i in (0, B["nx"]) or j in (0, B["ny"])
        if i == B["nx"] and j == B["ny"]:
            x, y = x - B["corner"], y - B["corner"]
        elif not rim:
            x, y = x + 0.007 * math.sin(i * 2.3 + j * 4.1), y + 0.006 * math.sin(i * 3.7 + j * 1.9)
        z = B["edge"] if rim else B["top"] - 0.005 * abs(math.sin(i * 1.7 + j * 2.6))
        grid[(i, j)] = bm.verts.new(Vector((x, y, z)))
for i in range(B["nx"]):
    for j in range(B["ny"]):
        f = bm.faces.new((grid[(i, j)], grid[(i + 1, j)], grid[(i + 1, j + 1)], grid[(i, j + 1)]))
        facing(f, UP)
        f[kind] = 2
        f.smooth = True
bed = finish_part("SetBed", bm)

# ---- the bamboo leaf: two strips of quads along its midrib, its edges a little higher, a point at either end


def leaf_half(t):
    """half the leaf's width at t along it (0 its stem's end, 1 its point)"""
    w = LEAF["wide"]
    for (t0, w0), (t1, w1) in zip(w, w[1:]):
        if t <= t1:
            return LEAF["half"] * lerp(w0, w1, (t - t0) / (t1 - t0))
    return 0.0


def leaf_at(a, b):
    """a point `a` along the leaf from its middle and `b` across it, on the tray's floor plan"""
    c, s = math.cos(LEAF["turn"]), math.sin(LEAF["turn"])
    return LEAF["at"][0] + a * c - b * s, LEAF["at"][1] + a * s + b * c


bm = bmesh.new()
kind = bm.faces.layers.int.new("kind")
rows = []
for t, _ in LEAF["wide"]:
    a, h = (t - 0.5) * LEAF["long"], leaf_half(t)
    if h == 0.0:
        rows.append([bm.verts.new(Vector((*leaf_at(a, 0.0), LEAF["edge"])))])
    else:
        rows.append([bm.verts.new(Vector((*leaf_at(a, k * h), LEAF["edge"] if k else LEAF["rib"]))) for k in (-1, 0, 1)])
for r0, r1 in zip(rows, rows[1:]):
    for k in (0, 1):
        side0 = [r0[0]] if len(r0) == 1 else [r0[k], r0[k + 1]]
        side1 = [r1[0]] if len(r1) == 1 else [r1[k + 1], r1[k]]
        f = bm.faces.new(side0 + side1)
        facing(f, UP)
        f[kind] = 3
        f.smooth = True
leaf = finish_part("SetLeaf", bm)

# ---- the lid
bm = bmesh.new()
kind = bm.faces.layers.int.new("kind")
rings(bm, kind, [L_SKIRT, L_BRIM, L_STEP, L_DOME], [(0, 1, "out", 0), (1, 2, UP, 0), (2, 3, "out", 0)], [(3, UP, 0)])
lid = finish_part("dynamic_SetLid", bm)

tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (tray, bed, leaf, lid)}
print("SETBENTO_TRIS", tris, "total", sum(tris.values()))

# ---- the source, as it comes
bpy.ops.import_scene.gltf(filepath=SRC)
src = [o for o in bpy.data.objects if o.type == "MESH" and o not in (tray, bed, leaf, lid)]
assert len(src) == 1, [o.name for o in src]
src = src[0]
src.data.transform(src.matrix_world)
src.parent = None
src.matrix_world = Matrix.Identity(4)
for o in [o for o in bpy.data.objects if o.type == "EMPTY"]:
    bpy.data.objects.remove(o, do_unlink=True)
src_mat = src.data.materials[0]

# ---- the tray, its bed and its leaf unwrapped together (one picture), the bed's and the leaf's islands made bigger (their detail), packed
bpy.ops.object.select_all(action="DESELECT")
for o in (tray, bed, leaf):
    o.select_set(True)
bpy.context.view_layer.objects.active = tray
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.unwrap(method="CONFORMAL", margin=0.0)
bpy.ops.object.mode_set(mode="OBJECT")
for o in (bed, leaf):
    uvb = o.data.uv_layers.active.data
    cu = sum(d.uv.x for d in uvb) / len(uvb)
    cv = sum(d.uv.y for d in uvb) / len(uvb)
    for d in uvb:
        d.uv = ((d.uv.x - cu) * 1.8 + cu, (d.uv.y - cv) * 1.8 + cv)


def uv_cover(objs):
    tot = 0.0
    for o in objs:
        uv = o.data.uv_layers.active.data
        for pg in o.data.polygons:
            pts = [uv[i].uv for i in pg.loop_indices]
            tot += abs(sum(pts[k].x * pts[k - 1].y - pts[k - 1].x * pts[k].y for k in range(len(pts)))) / 2
    return tot


best = None
for kw in ({"rotate_method": "ANY", "shape_method": "CONCAVE"}, {"rotate_method": "CARDINAL", "shape_method": "CONCAVE"},
           {"rotate_method": "AXIS_ALIGNED", "shape_method": "CONCAVE"}, {"rotate_method": "ANY", "shape_method": "AABB"}):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    try:
        bpy.ops.uv.pack_islands(udim_source="CLOSEST_UDIM", rotate=True, margin_method="FRACTION", margin=0.008, **kw)
    except TypeError:
        bpy.ops.uv.pack_islands(rotate=True, margin=0.008)
    bpy.ops.object.mode_set(mode="OBJECT")
    cover = uv_cover((tray, bed, leaf))
    print("SETBENTO_PACK", kw, round(cover, 3))
    if best is None or cover > best[0]:
        best = (cover, [[tuple(d.uv) for d in o.data.uv_layers.active.data] for o in (tray, bed, leaf)])
for o, uvs in zip((tray, bed, leaf), best[1]):
    for d, uv in zip(o.data.uv_layers.active.data, uvs):
        d.uv = uv
print("SETBENTO_PACK kept", round(best[0], 3))

# ---- baked: the source's colour as light given off (its metal, fed from its picture, would have darkened a diffuse bake)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 8
nt = src_mat.node_tree
out_node = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
pics = [n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image]
col_tex = next(n for n in pics if any(l.to_socket.name == "Base Color" for l in n.outputs["Color"].links))
emit = nt.nodes.new("ShaderNodeEmission")
nt.links.new(col_tex.outputs["Color"], emit.inputs["Color"])
for l in list(out_node.inputs["Surface"].links):
    nt.links.remove(l)
nt.links.new(emit.outputs[0], out_node.inputs["Surface"])

MISS = np.array([1.0, 0.0, 1.0, 1.0], np.float32)
col_img = bpy.data.images.new("SetBakeColour", BAKE, BAKE, float_buffer=True)
col_img.pixels.foreach_set(np.tile(MISS, BAKE * BAKE))
ao_img = bpy.data.images.new("SetBakeAO", BAKE, BAKE, float_buffer=True)
ao_img.colorspace_settings.name = "Non-Color"
ao_img.pixels.foreach_set(np.tile(np.array([1.0, 1.0, 1.0, 1.0], np.float32), BAKE * BAKE))
bake_mat = bpy.data.materials.new("SetBake")
bake_mat.use_nodes = True
bn = bake_mat.node_tree.nodes.new("ShaderNodeTexImage")
bake_mat.node_tree.nodes.active = bn
for o in (tray, bed, leaf):
    o.data.materials.clear()
    o.data.materials.append(bake_mat)
bn.image = col_img


def bake_onto(lo, hi, **kw):
    bpy.ops.object.select_all(action="DESELECT")
    hi.select_set(True)
    lo.select_set(True)
    bpy.context.view_layer.objects.active = lo
    bpy.ops.object.bake(type="EMIT", use_selected_to_active=True, margin=2, margin_type="EXTEND", use_clear=False, **kw)


# (the bed: laid flat over the source's salad as it lies, at its own size, and looked down on from over it all; then back in its cell)
home = [v.co.copy() for v in bed.data.vertices]
S = SALAD
for v in bed.data.vertices:
    v.co = Vector((lerp(S["x0"], S["x1"], (v.co.x - BED["x0"]) / (BED["x1"] - BED["x0"])),
                   lerp(S["y0"], S["y1"], (v.co.y - BED["y0"]) / (BED["y1"] - BED["y0"])), S["z"]))
bed.data.update()
bake_onto(bed, src, cage_extrusion=0.0, max_ray_distance=0.3)
for v, p in zip(bed.data.vertices, home):
    v.co = p
bed.data.update()
# (the tray: the source brought to its size (its rim's top to this one's, its foot to its foot) and baked from where they meet: the
# outside and the inside walls' tops; what lies elsewhere (its food, its cells where these aren't) found by no ray, given the plastic's own)
SRC_FOOT, SRC_RIM = -0.1035, 0.046
src.data.transform(Matrix.Diagonal((2 * T_LIPO[0] / 1.0, 2 * T_LIPO[1] / 0.708, (T_RIMI[3] - 0.0) / (SRC_RIM - SRC_FOOT), 1.0))
                   @ Matrix.Translation((0.0, 0.0, -SRC_FOOT)))
src.data.update()
bake_onto(tray, src, cage_extrusion=0.004, max_ray_distance=0.012)
me = src.data
bpy.data.objects.remove(src, do_unlink=True)
bpy.data.meshes.remove(me)

# ---- the bed and the leaf joined to the tray, and the tray's own occlusion (its walls, its ridges, its salad: the lid kept out of it, clear)
bpy.ops.object.select_all(action="DESELECT")
bed.select_set(True)
leaf.select_set(True)
tray.select_set(True)
bpy.context.view_layer.objects.active = tray
bpy.ops.object.join()
world = bpy.data.worlds.new("SetAO")
sc.world = world
world.light_settings.distance = 0.05
sc.cycles.samples = 64
lid.hide_render = True
bn.image = ao_img
bpy.ops.object.select_all(action="DESELECT")
tray.select_set(True)
bpy.context.view_layer.objects.active = tray
bpy.ops.object.bake(type="AO", margin=2, margin_type="EXTEND", use_clear=False)
lid.hide_render = False


def islands(k=None):
    """which texels the tray's faces cover (their UV triangles filled in); with `k`, only the faces of that kind"""
    isl = np.zeros((BAKE, BAKE), bool)
    me = tray.data
    me.calc_loop_triangles()
    luv = me.uv_layers.active.data
    kinds = me.attributes["kind"].data
    for tri in me.loop_triangles:
        if k is not None and kinds[tri.polygon_index].value != k:
            continue
        P = np.array([[luv[li].uv[0] * BAKE, luv[li].uv[1] * BAKE] for li in tri.loops])
        x0, y0 = np.maximum(np.floor(P.min(0)).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(P.max(0)).astype(int), BAKE - 1)
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        (ax, ay), (bx, by), (qx, qy) = P
        d = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy)
        if abs(d) < 1e-12:
            continue
        l1 = ((by - qy) * (gx - qx) + (qx - bx) * (gy - qy)) / d
        l2 = ((qy - ay) * (gx - qx) + (ax - qx) * (gy - qy)) / d
        isl[y0:y1 + 1, x0:x1 + 1] |= (l1 >= 0) & (l2 >= 0) & (1 - l1 - l2 >= 0)
    return isl


col = np.array(col_img.pixels[:], np.float32).reshape(BAKE, BAKE, 4)[..., :3].copy()
ao = np.array(ao_img.pixels[:], np.float32).reshape(BAKE, BAKE, 4)[..., 0].copy()
missed = np.all(np.abs(col - MISS[:3]) < 1e-4, axis=2)
masks = {k: islands(k) for k in (0, 1, 2, 3)}
allm = masks[0] | masks[1] | masks[2] | masks[3]
print("SETBENTO_BAKE islands", round(float(allm.mean()) * 100, 1), "% of the picture")
for k, name in ((0, "outside"), (1, "inside"), (2, "salad")):
    m = masks[k]
    hit = m & ~missed
    print("SETBENTO_BAKE", name, "texels", int(m.sum()), "found", int(hit.sum()))
# (the plastic: the source's own grey, its median where a ray found it (what's brighter or more coloured than that left out: the source's
# white tag on its corner, a grain of its rice or a fleck of its salmon caught by a wall), laid even over the whole tray: baked as it was,
# its walls were blotched light and dark, the source's own shadows baked into its colour where the food stood against them, not the
# plastic's; the tray's shading its own occlusion, below)
lum = col @ np.array([0.2126, 0.7152, 0.0722], np.float32)
sat = col.max(axis=2) - col.min(axis=2)
found = (masks[0] | masks[1]) & ~missed
base = np.median(col[found], axis=0)
odd = found & ((lum > float(base @ np.array([0.2126, 0.7152, 0.0722])) * 2.2 + 0.01) | (sat > 0.06))
plastic = np.median(col[found & ~odd], axis=0)
print("SETBENTO_PLASTIC median", [round(float(c), 4) for c in plastic], "of", int((found & ~odd).sum()), "texels;", int(odd.sum()),
      "left out (brighter or coloured)")
salad = masks[2]
if (salad & missed).any():
    col[salad & missed] = col[salad & ~missed].mean(axis=0)
col[~salad] = plastic


def paint_leaf():
    """the bamboo leaf painted where its faces lie in the picture (and 2 texels round them): a kumazasa's, dark green, its veins fine and
    lengthwise, its midrib and its edges pale, its point dried a little"""
    me = tray.data
    me.calc_loop_triangles()
    luv, kinds = me.uv_layers.active.data, me.attributes["kind"].data
    c, s = math.cos(LEAF["turn"]), math.sin(LEAF["turn"])
    green, pale, rib = (np.array(v, np.float32) for v in ((0.040, 0.130, 0.022), (0.33, 0.34, 0.13), (0.11, 0.24, 0.05)))
    done = np.full((BAKE, BAKE), np.inf)
    for tri in me.loop_triangles:
        if kinds[tri.polygon_index].value != 3:
            continue
        P = np.array([[luv[li].uv[0] * BAKE, luv[li].uv[1] * BAKE] for li in tri.loops])
        W = np.array([me.vertices[me.loops[li].vertex_index].co[:2] for li in tri.loops]) - np.array(LEAF["at"])
        x0, y0 = np.maximum(np.floor(P.min(0) - 2).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(P.max(0) + 2).astype(int), BAKE - 1)
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        (ax, ay), (bx, by), (qx, qy) = P
        d = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy)
        if abs(d) < 1e-12:
            continue
        l1 = ((by - qy) * (gx - qx) + (qx - bx) * (gy - qy)) / d
        l2 = ((qy - ay) * (gx - qx) + (ax - qx) * (gy - qy)) / d
        # (how far outside the face a texel is, in texels: the nearest face's own paint)
        size = max(np.hypot(*(P[0] - P[1])), np.hypot(*(P[1] - P[2])), np.hypot(*(P[2] - P[0])))
        out = np.maximum(0, -np.minimum(np.minimum(l1, l2), 1 - l1 - l2)) * size
        wx = l1 * W[0][0] + l2 * W[1][0] + (1 - l1 - l2) * W[2][0]
        wy = l1 * W[0][1] + l2 * W[1][1] + (1 - l1 - l2) * W[2][1]
        a, b = wx * c + wy * s, -wx * s + wy * c
        t = np.clip(a / LEAF["long"] + 0.5, 0, 1)
        half = np.maximum(np.vectorize(leaf_half)(t), 1e-4)
        v = np.abs(b) / half
        tone = 1.0 + 0.16 * np.cos(2 * math.pi * b / 0.0062) + 0.10 * np.sin(a * 41 + 3 * b / LEAF["half"]) + 0.07 * np.sin(a * 97 + 1.3)
        px = green[None, None, :] * tone[..., None]
        mid = np.clip(1.6 - np.abs(b) / 0.0011, 0, 1)[..., None]
        px = px * (1 - mid) + rib * mid
        edge = np.clip((v - (0.86 + 0.05 * np.sin(a * 63) + 0.03 * np.sin(a * 171))) / 0.07, 0, 1)
        edge = np.maximum(edge, np.clip((t - 0.95) / 0.05, 0, 1))[..., None]
        px = px * (1 - edge) + pale * edge
        sub = done[y0:y1 + 1, x0:x1 + 1]
        take = (out < np.minimum(sub, 2.5)) & ~(masks[0] | masks[1] | masks[2])[y0:y1 + 1, x0:x1 + 1]
        col[y0:y1 + 1, x0:x1 + 1][take] = px[take]
        sub[take] = out[take]


paint_leaf()
# (its own occlusion over it: the cells' corners and the ridges' feet darker, never under half)
shade = np.where(salad | masks[3], 0.65 + 0.35 * ao, 0.5 + 0.5 * ao)
col = np.clip(col * shade[..., None], 0, 1)
col = np.where(col <= 0.0031308, col * 12.92, 1.055 * np.power(col, 1 / 2.4) - 0.055).astype(np.float32)
for k, name in ((0, "outside"), (1, "inside"), (2, "salad"), (3, "leaf")):
    print("SETBENTO_COLOUR", name, "mean", [round(float(c), 3) for c in col[masks[k]].mean(axis=0)], "min",
          [round(float(c), 3) for c in col[masks[k]].min(axis=0)])
print("SETBENTO_AO mean", round(float(ao[allm].mean()), 3), "min", round(float(ao[allm].min()), 3))
if os.environ.get("SET_DEBUG"):
    dbg = image("set_dbg_col", col)
    dbg.filepath_raw = os.path.join(os.environ["SET_DEBUG"], "setbento_col.png")
    dbg.file_format = "PNG"
    dbg.save()
mat = pbr("SetTray", (1, 1, 1), tex=image("setbento_col", col), rough=0.38)
tray.data.materials.clear()
tray.data.materials.append(mat)
lid_mat = pbr("SetLid", (0.93, 0.95, 0.97), rough=0.08)
lid.data.materials.clear()
lid.data.materials.append(lid_mat)
for m in [m for m in bpy.data.materials if m.name not in ("SetTray", "SetLid")]:
    bpy.data.materials.remove(m)
for im in [im for im in bpy.data.images if not im.name.startswith("setbento_")]:
    bpy.data.images.remove(im)
for o in (tray, lid):
    if "kind" in o.data.attributes:
        o.data.attributes.remove(o.data.attributes["kind"])

# ---- the lid a child of the tray, pressed on
lid.parent = tray
bpy.context.view_layer.update()
for o in (tray, lid):
    ws = [o.matrix_world @ p.co for p in o.data.vertices]
    print("SETBENTO_BOUNDS", o.name, [round(min(w[i] for w in ws), 4) for i in range(3)], [round(max(w[i] for w in ws), 4) for i in range(3)])
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (tray, lid)}
print("SETBENTO_TRIS", tris, "total", sum(tris.values()))

export_dish(tray, [tray, lid], OUT, os.path.join(PROJECT, "blender", "setbento.blend"))
print("SETBENTO_DONE", OUT)
