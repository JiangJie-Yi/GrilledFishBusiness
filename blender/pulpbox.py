"""The takeaway's pulp box (pulpbox.glb; item 1780, the owner's, 2026-12-21: 「也在...public\\models新增了compostable_burger_box_-_game_ready.glb，
做為不同種類便當的樣式，比方說玉子燒、小菜類..」「一樣要需要減面重新拓譜」): the moulded sugar-cane pulp clamshell the kitchen's dishes go out
in (the tamagoyaki, what's fried, the small plates), beside the cedar 折箱 of what's grilled.

Made from the owner's model ("Compostable Burger Box - game ready" by -Arthur-, Sketchfab, CC BY 4.0, credited with the shop's other
downloaded models; its file kept out of public/ and out of git, at blender/sources/burgerbox/): one surface of 4,920 triangles in 48 pieces,
no thickness to it, with a colour, an occlusion and a normal picture of 1024. Laid out again clean and low (docs/MODELING.md, the owner's
low-poly rule): each part rounded squares of 12 points (3 to a corner) joined in quads, its flat faces closed in ladders
(common.ladder_fill), never fanned into a point; a wall of 3 to 4.5 mm (the source has none: a rim seen from the side, and the inside once
it's open, wanted one); what it had of its own (the fibres, the five ribs on its lid, the rounded foot, the groove round the lid's rim)
baked onto it from the source (docs/BAKING.md stage A: Cycles, selected to active): its colour with the source's own occlusion multiplied
in (never under 0.6), lifted from the source's mid grey to the cream of sugar-cane pulp (BAGASSE), and a normal picture. The base baked from the source's base and the lid from its lid, apart: the two rims lie one
over the other 2 to 5 mm apart, and baked together the lid's underside caught the base's lip.

Its normals: a flat side's own all over it, a rounded corner's turned round it (where a side meets a corner, the side's; across the corner,
its two faces' mean), the rings between the walls, the rims and the floor hard: the sides shade flat, the corners round, as the made thing
reads.

- node "dynamic_PulpBox": the base, its origin on the middle of its foot.
- node "dynamic_PulpLid": the lid, a child of the base, its origin on the hinge (the back edge between the two rims, along x): turned about
  its x it opens (negative opens it, about -1.9 wide open), shut at 0. Its tab, the tongue at the middle of its front rim the box is opened
  and shut by, part of it.

The game's frame (three's): y up, the box's front (its tab) toward +z, x across; at its real size (15.6 by 16.3 by 8 cm): the game scales
it as it does the kitchen's dishes.

Run:
    blender -b --factory-startup --python blender/pulpbox.py -- <project path>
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
SRC = os.path.join(PROJECT, "blender", "sources", "burgerbox", "compostable_burger_box_-_game_ready.glb")
OUT = os.path.join(PROJECT, "public", "models", "pulpbox.glb")
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- the rings, in Blender's frame (x across, the front toward -y, z up), metres, off the source's sections through its middle both ways
# and its corner: (half its width, half its depth to the front, to the back, its corners' round, its height)
# the base: up its outside from its foot to under its rim, out under the rim to its edge, back in over the rim to its lip, down its inside
# to its floor
B_FOOT = (0.0545, 0.0545, 0.0545, 0.016, 0.000)
B_SHOULDER = (0.0660, 0.0660, 0.0660, 0.020, 0.0340)
B_EDGE = (0.0768, 0.0740, 0.0772, 0.024, 0.0388)
B_LIP = (0.0636, 0.0636, 0.0636, 0.019, 0.0370)
B_FLOOR = (0.0512, 0.0512, 0.0512, 0.014, 0.0034)
# the lid, shut: under its rim from its lip out to its edge, up its inside from the lip to its ceiling; over the rim from the edge in to its
# wall, up its outside to its top (its rim 1.9 mm over the base's at the edge and 2.6 at the lip: neither on it nor through it)
L_EDGE = (0.0778, 0.0750, 0.0780, 0.025, 0.0408)
L_LIP = (0.0648, 0.0648, 0.0648, 0.020, 0.0398)
L_CEIL = (0.0505, 0.0505, 0.0505, 0.014, 0.0770)
L_WALL = (0.0672, 0.0672, 0.0672, 0.021, 0.0442)
L_TOP = (0.0535, 0.0535, 0.0535, 0.016, 0.0800)
# the hinge: the back edge between the two rims, along x
HINGE = Vector((0.0, 0.0785, 0.0398))
# the tab: a tongue out of the middle of the lid's front rim, 1.8 mm thick, its root inside the rim (the rim 4.02 to 4.34 cm high where
# it starts, the tongue 4.08 to 4.26: its foot leaves the rim along its edge), 6.5 mm out past the rim's edge as the source's is
TAB = dict(x=0.014, y_root=-0.0690, y_tip=-0.0815, z0=0.0408, z1=0.0426)
PER_CORNER = 3
BAKE = 512
UP, DOWN = Vector((0, 0, 1)), Vector((0, 0, -1))


def ring_pts(spec):
    """a rounded rectangle's points, anticlockwise from above, from the front-right corner's first"""
    hx, hyf, hyb, r, z = spec
    corners = [((hx - r, -hyf + r), -90.0), ((hx - r, hyb - r), 0.0), ((-hx + r, hyb - r), 90.0), ((-hx + r, -hyf + r), 180.0)]
    pts = []
    for (cx, cy), a0 in corners:
        for k in range(PER_CORNER):
            a = math.radians(a0 + 90.0 * k / (PER_CORNER - 1))
            pts.append(Vector((cx + r * math.cos(a), cy + r * math.sin(a), z)))
    return pts


def facing(f, way):
    """turn a new face the way it should face: "out" of the box's middle line, "in" toward it, or a direction"""
    f.normal_update()
    c = f.calc_center_median()
    want = Vector((c.x, c.y, 0.0)) if way == "out" else Vector((-c.x, -c.y, 0.0)) if way == "in" else way
    if f.normal.dot(want) < 0:
        f.normal_flip()


def build(specs, bands, caps, rims, ribbed=False):
    """a part: the rings `specs`, `bands` (a, b, way) of quads from ring a to ring b, `caps` (ring, way) closed in ladders; each face
    turned the way given; the edges round every ring hard. Each face marked by its "kind", for its normal picture: 1 the bands numbered in
    `rims` (its rim's top and underside: left flat), 2 its caps if `ribbed` (the lid's top and ceiling: the ribs kept whole), 0 the rest
    (the walls and the floor: the source's dents and fibres kept faint)"""
    bm = bmesh.new()
    rim = bm.faces.layers.int.new("kind")
    rs = [[bm.verts.new(p) for p in ring_pts(s)] for s in specs]
    for bi, (a, b, way) in enumerate(bands):
        ra, rb = rs[a], rs[b]
        n = len(ra)
        for i in range(n):
            j = (i + 1) % n
            f = bm.faces.new((ra[i], ra[j], rb[j], rb[i]))
            facing(f, way)
            f[rim] = 1 if bi in rims else 0
    for k, way in caps:
        # (the ladder started from a corner's middle: its rungs all one way, square to that corner's diagonal)
        for f in ladder_fill(bm, rs[k][1:] + rs[k][:1]):
            facing(f, way)
            f[rim] = 2 if ribbed else 0
    for f in bm.faces:
        f.smooth = True
    for r in rs:
        for i in range(len(r)):
            e = bm.edges.get((r[i], r[(i + 1) % len(r)]))
            if e is not None:
                e.smooth = False
                e.seam = True
    # (each band cut open at two opposite corners, its halves laid out flat as two strips: smart projection left the rims as hollow rings
    # and the packer never put anything inside them, a third of the picture used)
    for a, b, _ in bands:
        for i in (0, len(rs[a]) // 2):
            e = bm.edges.get((rs[a][i], rs[b][i]))
            if e is not None:
                e.seam = True
    return bm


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


# the base: 0 foot, 1 shoulder, 2 edge, 3 lip, 4 floor (no face under its foot: it stands on the counter, a box or a bag, never seen from
# below)
base = finish_part("dynamic_PulpBox", build([B_FOOT, B_SHOULDER, B_EDGE, B_LIP, B_FLOOR],
                                            [(0, 1, "out"), (1, 2, DOWN), (3, 2, UP), (4, 3, "in")], [(4, UP)], rims=(1, 2)))
# the lid: 0 edge, 1 lip, 2 ceiling, 3 wall, 4 top; and its tab
bm_lid = build([L_EDGE, L_LIP, L_CEIL, L_WALL, L_TOP], [(1, 0, DOWN), (1, 2, "in"), (0, 3, UP), (3, 4, "out")], [(2, DOWN), (4, UP)],
               rims=(0, 2), ribbed=True)
t = TAB
v = {}
for i, x in enumerate((-t["x"], t["x"])):
    for j, y in enumerate((t["y_root"], t["y_tip"])):
        for k, z in enumerate((t["z0"], t["z1"])):
            v[(i, j, k)] = bm_lid.verts.new(Vector((x, y, z)))
mid = Vector((0.0, (t["y_root"] + t["y_tip"]) / 2, (t["z0"] + t["z1"]) / 2))
# (its top, under, tip and two sides: its root inside the rim, no face there)
for q in ((v[0, 0, 1], v[1, 0, 1], v[1, 1, 1], v[0, 1, 1]), (v[0, 1, 0], v[1, 1, 0], v[1, 0, 0], v[0, 0, 0]),
          (v[0, 1, 1], v[1, 1, 1], v[1, 1, 0], v[0, 1, 0]), (v[1, 0, 1], v[1, 0, 0], v[1, 1, 0], v[1, 1, 1]),
          (v[0, 0, 0], v[0, 0, 1], v[0, 1, 1], v[0, 1, 0])):
    f = bm_lid.faces.new(q)
    f.normal_update()
    if f.normal.dot(f.calc_center_median() - mid) < 0:
        f.normal_flip()
    f.smooth = False
    f[bm_lid.faces.layers.int["kind"]] = 1
    for e in f.edges:
        e.smooth = False
lid = finish_part("dynamic_PulpLid", bm_lid)
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (base, lid)}
print("PULPBOX_TRIS", tris, "total", sum(tris.values()))

# ---- the source, in metres as it comes, its base and its lid apart: where the rims lie one over the other (3.72 to 4.45 cm high), a face
# turned up is the lid's rim and one turned down the base's (the source's faces all face out of the shut box, the inside of its one
# surface its back); under that band the base's, over it the lid's
bpy.ops.import_scene.gltf(filepath=SRC)
src = [o for o in bpy.data.objects if o.type == "MESH" and o not in (base, lid)]
assert len(src) == 1, [o.name for o in src]
src = src[0]
src.data.transform(src.matrix_world)
src.parent = None
src.matrix_world = Matrix.Identity(4)
for o in [o for o in bpy.data.objects if o.type == "EMPTY"]:
    bpy.data.objects.remove(o, do_unlink=True)
src_mat = src.data.materials[0]
RIM_LO, RIM_HI = 0.0372, 0.0445


def lid_face(c, n):
    return c.z > RIM_HI or (c.z > RIM_LO and n.z > 0.0)


srcs = {}
for name, keep_lid in (("SrcLid", True), ("SrcBase", False)):
    me = src.data.copy()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    gone = [f for f in bm.faces if lid_face(f.calc_center_median(), f.normal) != keep_lid]
    bmesh.ops.delete(bm, geom=gone, context="FACES")
    bm.to_mesh(me)
    bm.free()
    srcs[name] = o
    print("PULPBOX_SRC", name, len(me.polygons), "faces")
bpy.data.objects.remove(src, do_unlink=True)
if os.environ.get("PULP_SPLIT"):
    # (only the source's two halves, to look at how it was cut)
    bpy.ops.wm.save_as_mainfile(filepath=os.environ["PULP_SPLIT"])
    sys.exit(0)

# ---- unwrapped together (one picture for both): each band two strips, each flat face one piece, the tab one; islands kept 1.2% of the
# picture apart (4 texels: the two bakes' margins of 2 never reach the other's)
bpy.ops.object.select_all(action="DESELECT")
for o in (base, lid):
    o.select_set(True)
bpy.context.view_layer.objects.active = base
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.unwrap(method="CONFORMAL", margin=0.0)
bpy.ops.object.mode_set(mode="OBJECT")


def uv_cover():
    """how much of the picture the two parts' faces take"""
    tot = 0.0
    for o in (base, lid):
        uv = o.data.uv_layers.active.data
        for pg in o.data.polygons:
            pts = [uv[i].uv for i in pg.loop_indices]
            tot += abs(sum(pts[k].x * pts[k - 1].y - pts[k - 1].x * pts[k].y for k in range(len(pts)))) / 2
    return tot


# (the packer's answer swings with its settings, so a few tried and the fullest kept)
best = None
for kw in ({"rotate_method": "ANY", "shape_method": "CONCAVE"}, {"rotate_method": "CARDINAL", "shape_method": "CONCAVE"},
           {"rotate_method": "ANY", "shape_method": "CONVEX"}, {"rotate_method": "AXIS_ALIGNED", "shape_method": "CONCAVE"},
           {"rotate_method": "ANY", "shape_method": "AABB"}):
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    try:
        bpy.ops.uv.pack_islands(udim_source="CLOSEST_UDIM", rotate=True, margin_method="FRACTION", margin=0.008, **kw)
    except TypeError:
        bpy.ops.uv.pack_islands(rotate=True, margin=0.008)
    bpy.ops.object.mode_set(mode="OBJECT")
    cover = uv_cover()
    print("PULPBOX_PACK", kw, round(cover, 3))
    if best is None or cover > best[0]:
        best = (cover, [[tuple(d.uv) for d in o.data.uv_layers.active.data] for o in (base, lid)])
for o, uvs in zip((base, lid), best[1]):
    for d, uv in zip(o.data.uv_layers.active.data, uvs):
        d.uv = uv
print("PULPBOX_PACK kept", round(best[0], 3))

# ---- baked: the colour (the source's own occlusion multiplied in, never under 0.6) as light given off (its metal, fed from its picture,
# would have darkened a diffuse bake), then the normal through the source's own normal picture
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 8
nt = src_mat.node_tree
bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
out_node = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
pics = [n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image]
print("PULPBOX_SOURCE_PICTURES", [(n.image.name, n.image.size[0], n.image.colorspace_settings.name,
                                   [l.to_socket.name for l in n.outputs["Color"].links]) for n in pics])
col_tex = next(n for n in pics if any(l.to_socket.name == "Base Color" for l in n.outputs["Color"].links))
orm_tex = next(n for n in pics if n.image.name == "Image_1")
sep = nt.nodes.new("ShaderNodeSeparateColor")
nt.links.new(orm_tex.outputs["Color"], sep.inputs["Color"])
ao = nt.nodes.new("ShaderNodeMapRange")
ao.inputs["From Min"].default_value, ao.inputs["From Max"].default_value = 0.0, 1.0
ao.inputs["To Min"].default_value, ao.inputs["To Max"].default_value = 0.6, 1.0
nt.links.new(sep.outputs["Red"], ao.inputs["Value"])
mul = nt.nodes.new("ShaderNodeMix")
mul.data_type = "RGBA"
mul.blend_type = "MULTIPLY"
mul.inputs[0].default_value = 1.0
sock_in = {s.identifier: s for s in mul.inputs}
sock_out = {s.identifier: s for s in mul.outputs}
nt.links.new(col_tex.outputs["Color"], sock_in["A_Color"])
nt.links.new(ao.outputs["Result"], sock_in["B_Color"])
emit = nt.nodes.new("ShaderNodeEmission")
nt.links.new(sock_out["Result_Color"], emit.inputs["Color"])


def surface(to_emit):
    for l in list(out_node.inputs["Surface"].links):
        nt.links.remove(l)
    nt.links.new((emit if to_emit else bsdf).outputs[0], out_node.inputs["Surface"])


MISS = np.array([1.0, 0.0, 1.0, 1.0], np.float32)
FLAT = np.array([0.5, 0.5, 1.0, 1.0], np.float32)
col_img = bpy.data.images.new("PulpBakeColour", BAKE, BAKE, float_buffer=True)
nrm_img = bpy.data.images.new("PulpBakeNormal", BAKE, BAKE, float_buffer=True)
nrm_img.colorspace_settings.name = "Non-Color"
col_img.pixels.foreach_set(np.tile(MISS, BAKE * BAKE))
nrm_img.pixels.foreach_set(np.tile(FLAT, BAKE * BAKE))
bake_mat = bpy.data.materials.new("PulpBake")
bake_mat.use_nodes = True
bn = bake_mat.node_tree.nodes.new("ShaderNodeTexImage")
bake_mat.node_tree.nodes.active = bn
for o in (base, lid):
    o.data.materials.clear()
    o.data.materials.append(bake_mat)
for img, kind, kw, to_emit in ((col_img, "EMIT", {}, True), (nrm_img, "NORMAL", {"normal_space": "TANGENT"}, False)):
    bn.image = img
    surface(to_emit)
    for lo, hi in ((base, srcs["SrcBase"]), (lid, srcs["SrcLid"])):
        bpy.ops.object.select_all(action="DESELECT")
        hi.select_set(True)
        lo.select_set(True)
        bpy.context.view_layer.objects.active = lo
        bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=0.0035, max_ray_distance=0.011, margin=2,
                            margin_type="EXTEND", use_clear=False, **kw)


def islands(kind=None):
    """which texels the two parts' faces cover (their UV triangles filled in); with `kind`, only the faces of that kind"""
    isl = np.zeros((BAKE, BAKE), bool)
    for o in (base, lid):
        me = o.data
        me.calc_loop_triangles()
        luv = me.uv_layers.active.data
        kinds = me.attributes["kind"].data
        for tri in me.loop_triangles:
            if kind is not None and kinds[tri.polygon_index].value != kind:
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


isl = islands()
col = np.array(col_img.pixels[:], np.float32).reshape(BAKE, BAKE, 4)[..., :3].copy()
missed = np.all(np.abs(col - MISS[:3]) < 1e-4, axis=2)
print("PULPBOX_BAKE islands", round(float(isl.mean()) * 100, 1), "% of the picture; missed on them", int((missed & isl).sum()), "of",
      int(isl.sum()), "texels")
# (what no ray found, on the faces or off them, the pulp's own mean colour: no magenta seam where the picture is drawn smaller)
col[missed] = col[~missed & isl].mean(axis=0)
col = np.clip(col, 0, 1)
col = np.where(col <= 0.0031308, col * 12.92, 1.055 * np.power(col, 1 / 2.4) - 0.055).astype(np.float32)
# (item 1780, seen in the game: the source's base colour is a mid grey (0.6 on its mean, sRGB), lit white in its own renders by their
# exposure; under the shop's toon light at night it read a grey-brown block, darker than the paper on the cedar box beside it. Lifted to
# the cream of sugar-cane pulp: a curve on its brightness taking its mean to BAGASSE, its fibres and its occlusion kept where they lie,
# only gentler (its darkest 0.30 to 0.73, its lightest 0.71 to 0.95))
BAGASSE = np.array((0.894, 0.859, 0.784), np.float32)
lift = math.log(float(BAGASSE.mean())) / math.log(float(col[isl].mean()))
col = np.clip(np.power(col, lift) * (BAGASSE / BAGASSE.mean()), 0, 1).astype(np.float32)
print("PULPBOX_COLOUR lifted to the pulp's cream, power", round(lift, 3))
nrm = np.array(nrm_img.pixels[:], np.float32).reshape(BAKE, BAKE, 4)[..., :3].copy()
# (the inside, the floor and the rims' hidden sides found the source's surface from behind, its normal turned away from them: turned
# round, the same surface seen from the other side (none of the outside's faces turned more than square from the source's))
n3 = nrm * 2.0 - 1.0
back = n3[..., 2] < 0.0
print("PULPBOX_NORMALS found from behind", round(float(back[isl].mean()), 3), "of the faces' texels")
n3[back] *= -1.0
# (the walls' and the floor's normals a third as tilted: drawn at a texel a millimetre, the source's fibres were lost and what it had of
# dents and wobbles left the walls blotched (looked at close, colour and normal apart: the colour clean); the lid's ribs kept whole)
plain = ~islands(kind=2)
n3[plain, :2] *= 0.35
n3 /= np.linalg.norm(n3, axis=2, keepdims=True)
nrm = ((n3 + 1.0) * 0.5).astype(np.float32)
# (the rims' tops and undersides and the tab flat: the source's rims, a groove and a skirt each, lie 1 to 5 mm off these and were found
# edge on, their normals there a scatter of dark flecks along the rim (looked at close, colour and normal apart: the colour clean); the
# rims' own hard edges make their step)
rims = islands(kind=1)
for _ in range(3):
    rims = rims | np.roll(rims, 1, 0) | np.roll(rims, -1, 0) | np.roll(rims, 1, 1) | np.roll(rims, -1, 1)
nrm[rims] = FLAT[:3]
print("PULPBOX_NORMALS rims left flat", int((rims & isl).sum()), "texels")
tilt = np.abs(nrm[..., 0] - 0.5) + np.abs(nrm[..., 1] - 0.5)
print("PULPBOX_NORMALS tilted over 8 degrees", round(float((tilt[isl] > 0.07).mean()), 3), "over 20", round(float((tilt[isl] > 0.17).mean()), 3))
print("PULPBOX_COLOUR mean", [round(float(c), 3) for c in col[isl].mean(axis=0)], "min", [round(float(c), 3) for c in col[isl].min(axis=0)])
if os.environ.get("PULP_DEBUG"):
    for nm_, arr in (("col", col), ("nrm", nrm)):
        dbg = image(f"pulp_dbg_{nm_}", arr, data=nm_ == "nrm")
        dbg.filepath_raw = os.path.join(os.environ["PULP_DEBUG"], f"pulp_{nm_}.png")
        dbg.file_format = "PNG"
        dbg.save()
mat = pbr("PulpBox", (1, 1, 1), tex=image("pulpbox_col", col), nrm=image("pulpbox_nrm", nrm, data=True), rough=0.85)
for o in (base, lid):
    o.data.materials.clear()
    o.data.materials.append(mat)
for o in list(srcs.values()):
    me = o.data
    bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.meshes.remove(me)
for m in [m for m in bpy.data.materials if m.name != "PulpBox"]:
    bpy.data.materials.remove(m)
for im in [im for im in bpy.data.images if not im.name.startswith("pulpbox_")]:
    bpy.data.images.remove(im)

for o in (base, lid):
    o.data.attributes.remove(o.data.attributes["kind"])

# ---- the lid on its hinge, a child of the base
lid.data.transform(Matrix.Translation(-HINGE))
lid.location = HINGE
lid.parent = base
bpy.context.view_layer.update()
for o in (base, lid):
    ws = [o.matrix_world @ p.co for p in o.data.vertices]
    print("PULPBOX_BOUNDS", o.name, [round(min(w[i] for w in ws), 4) for i in range(3)], [round(max(w[i] for w in ws), 4) for i in range(3)])

export_dish(base, [base, lid], OUT, os.path.join(PROJECT, "blender", "pulpbox.blend"))
print("PULPBOX_DONE", OUT)
