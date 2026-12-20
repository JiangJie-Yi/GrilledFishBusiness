"""The 20-litre bottle on the water dispenser (桶裝水, item 1777, the owner's: 「我在…public/models底下放了一個20l_blue_water_dispenser_bottle.glb，
幫我剪面重新拓鋪後，放入飲水機上面做結合，記得他有容升數，是會用完。」).

The owner's model ("20L Blue Water Dispenser Bottle" by adityarr, Sketchfab, CC BY 4.0: credited in src/data/credits.ts) is a turned bottle
of 138,112 triangles in two pieces (one surface, cut where its exporter ran out of points), its glass a transmission one (fixed rule 5: not
in this game). Here it's made again from scratch, low (docs/MODELING.md): one turned shell of 16 sides, quads round it, its two ends shut
with ladders (never a fan into a point), its profile the original's own (measured about its own axis: it's a little oval, 3 %, its mean
taken), scaled to hold 20 litres (the original as it comes holds 57.7: x 0.71, 44 cm tall, 29 cm across its ribs). What the low shell
hasn't the shape for (its three ribs and the band at its foot, the groove under its collar, the dimple in its foot) the original gives it,
baked (docs/BAKING.md stage A): its normals into a normal map, its occlusion into its colours. Its colours and how clear it is are painted
(a pale blue, clearer through its body, deeper in its ribs, its cap a solid blue), one picture of 512.

And the water in it: a turned piece inside the shell, a little in from its wall all the way (never out through it), its own rings as many
as the shell's, so the game can drop its level ring by ring (src/game/service/waterJug.ts says where it stands for the litres left).

Nodes (three's frame: y up, the bottle standing, its foot's middle at the origin):
- "JugShell": the bottle (its material "JugShellBlue": the picture, with how clear it is in its alpha, and its normal map)
- "JugWater": the water in it, full (its material "JugWaterBlue")

Saved as blender/waterbottle.blend (its pictures packed in it); blender/waterdispenser.py takes both from it onto the dispenser's seat,
upside down (so waterDispenser.glb has them: this makes no .glb of its own).

Run (the owner's model copied to blender/sources/waterbottle/, outside git):
    blender -b --factory-startup --python blender/waterbottle.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ladder_fill  # noqa: E402

# (the original's units to ours: 57.7 litres as it comes, 20.6 in all at this, its wall and a little air in that)
SCALE = 0.71
SEGS = 16
# (the water a little in from the shell's wall all the way: the shell's own faces flat between its points, the water's points in from
# them by this, the water's faces always inside the shell's)
GAP = 0.004
# (its profile, the original's measured about its own axis (radius, height, its units), from its foot up: the foot's edge and the round
# up from it, its body straight up (its ribs baked), the step at its shoulder's foot, the shoulder's dome in three, the neck, up to the
# collar, the cap)
SRC_PROFILE = [
    (0.1505, 0.0000),
    (0.1770, 0.0200),
    (0.1840, 0.4700),
    (0.1620, 0.4925),
    (0.1375, 0.5070),
    (0.0670, 0.5275),
    (0.0360, 0.5410),
    (0.0440, 0.5600),
    (0.0440, 0.6198),
]
# (the points a little out from the round's own: a 16-sided ring's faces are in from the circle through its points, 1.9 % at their
# middles; this puts the faces' mean on it)
OUT = 1.0 / math.cos(math.pi / SEGS / 2) ** 2
PROFILE = [(r * SCALE * (OUT if r > 0.05 else 1.0), h * SCALE) for (r, h) in SRC_PROFILE]
TOP = PROFILE[-1][1]
# (the rings where its profile turns hard (44 degrees or more): a hard edge each (turned's)
SHARP = (1, 2, 6)
# (the cap: from its collar up, solid blue)
CAP_FROM = 0.556 * SCALE
SIZE = 512
# (where each piece is in the picture: the side's strip up its profile, its foot's end and its cap's top in squares above it)
SIDE_V = (0.006, 0.79)
FOOT_SQ = (0.02, 0.81, 0.18)      # (u, v of its corner, its side)
CAP_SQ = (0.24, 0.85, 0.10)


def water_profile():
    """the water's profile: the shell's, in from it by GAP all the way (its line moved in along its own normal at each point, the two
    sides' normals met), its foot and its top in from the shell's by GAP"""
    pts = PROFILE
    out = []
    for k, (r, h) in enumerate(pts):
        ns = []
        for a, b in ((k - 1, k), (k, k + 1)):
            if a < 0 or b >= len(pts):
                continue
            dr, dh = pts[b][0] - pts[a][0], pts[b][1] - pts[a][1]
            ln = math.hypot(dr, dh) or 1.0
            # (the inward normal of the profile running up: (dh, -dr) points out of the solid; in is its opposite)
            ns.append((-dh / ln, dr / ln))
        nx = sum(n[0] for n in ns) / len(ns)
        ny = sum(n[1] for n in ns) / len(ns)
        ln = math.hypot(nx, ny) or 1.0
        # (the miter: the two sides' offsets met, so each face is GAP in)
        cosh = max(0.35, abs(ns[0][0] * nx / ln + ns[0][1] * ny / ln)) if ns else 1.0
        out.append([r + nx / ln * GAP / cosh, h + ny / ln * GAP / cosh])
    # (its ends: the foot GAP up off the shell's, the top GAP under the cap's top)
    out[0][1] = max(out[0][1], GAP)
    out[-1][1] = min(out[-1][1], TOP - GAP)
    for p in out:
        p[0] = max(p[0], 0.004)
    return [tuple(p) for p in out]


def P(x, y, z):
    """three's frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def turned(name, prof, mat, uv=True):
    """a turned piece about three's y: `prof` (radius, height) from its foot up, SEGS round, its ends shut with ladders; u round it, v up
    its profile (arc length) in SIDE_V, the ends planar in their squares (FOOT_SQ, CAP_SQ). Its rings in SHARP a hard edge (its normals
    split there): the round of its foot into its body, its body into its shoulder's step, its shoulder into its neck, each a turn of 44
    degrees or more (the rest, 8 to 23, smooth); its ends flat"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new() if uv else None
    rings = [[bm.verts.new(P(r * math.cos(2 * math.pi * i / SEGS), h, r * math.sin(2 * math.pi * i / SEGS))) for i in range(SEGS)]
             for (r, h) in prof]
    for k in SHARP:
        for i in range(SEGS):
            e = bm.edges.get((rings[k][i], rings[k][(i + 1) % SEGS])) or bm.edges.new((rings[k][i], rings[k][(i + 1) % SEGS]))
            e.smooth = False
    run = [0.0]
    for k in range(1, len(prof)):
        run.append(run[-1] + math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]))
    v_of = [SIDE_V[0] + (SIDE_V[1] - SIDE_V[0]) * x / run[-1] for x in run]
    for k in range(len(rings) - 1):
        for i in range(SEGS):
            i2 = (i + 1) % SEGS
            f = bm.faces.new((rings[k][i], rings[k][i2], rings[k + 1][i2], rings[k + 1][i]))
            f.smooth = True
            if uv:
                for lp, (u, v) in zip(f.loops, ((i / SEGS, v_of[k]), ((i + 1) / SEGS, v_of[k]), ((i + 1) / SEGS, v_of[k + 1]),
                                               (i / SEGS, v_of[k + 1]))):
                    lp[uvl].uv = (u, v)
    for k, sq in ((0, FOOT_SQ), (len(rings) - 1, CAP_SQ)):
        r = prof[k][0]
        for f in ladder_fill(bm, rings[k]):
            f.smooth = False
            if uv:
                for lp in f.loops:
                    c = lp.vert.co
                    # (Blender's x and y are three's x and -z: the square's u along x, v along three's z)
                    lp[uvl].uv = (sq[0] + sq[2] * (0.5 + c.x / (2 * r) * 0.96), sq[1] + sq[2] * (0.5 - c.y / (2 * r) * 0.96))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o, v_of


def load_original(path):
    """the owner's model, its pieces one mesh, stood up on its own axis (found by fitting circles round its body) at our size"""
    bpy.ops.import_scene.gltf(filepath=path)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    hi = bpy.context.view_layer.objects.active
    hi.name = "Original"
    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    co = np.empty(len(hi.data.vertices) * 3, np.float32)
    hi.data.vertices.foreach_get("co", co)
    V = co.reshape(-1, 3).astype(np.float64)
    z0 = V[:, 2].min()
    hgt = V[:, 2] - z0
    m = (hgt > 0.17) & (hgt < 0.33)
    Pp = V[m][:, :2]
    A = np.c_[2 * Pp, np.ones(len(Pp))]
    c, *_ = np.linalg.lstsq(A, (Pp ** 2).sum(1), rcond=None)
    print("ORIGINAL_AXIS", round(c[0], 5), round(c[1], 5), "foot", round(z0, 5), "points", len(V), "triangles",
          sum(len(p.vertices) - 2 for p in hi.data.polygons))
    V[:, 0] -= c[0]
    V[:, 1] -= c[1]
    V[:, 2] -= z0
    V *= SCALE
    hi.data.vertices.foreach_set("co", V.astype(np.float32).ravel())
    hi.data.update()
    hi.data.materials.clear()
    # (its wall is a solid one, for its glass: an outside and, 0.6 mm in from it (in its units), an inside facing the water. The bakes
    # want only the outside: every face facing in (in at the axis on its side, shoulder and neck; up off its floor inside its foot) let go)
    bm = bmesh.new()
    bm.from_mesh(hi.data)
    inner = []
    for f in bm.faces:
        cc = f.calc_center_median()
        rad = math.hypot(cc.x, cc.y)
        ox, oy = (cc.x / rad, cc.y / rad) if rad > 1e-5 else (0.0, 0.0)
        oz = -1.0 if cc.z < 0.02 else (1.0 if cc.z > TOP - 0.03 else 0.0)
        if f.normal.x * ox + f.normal.y * oy + f.normal.z * oz < 0:
            inner.append(f)
    kept = len(bm.faces) - len(inner)
    bmesh.ops.delete(bm, geom=inner, context="FACES")
    bm.to_mesh(hi.data)
    bm.free()
    # (its points' normals made again from its faces, all smooth: the ones it came with were for both its sides)
    bpy.ops.object.select_all(action="DESELECT")
    hi.select_set(True)
    bpy.context.view_layer.objects.active = hi
    try:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except RuntimeError:
        pass
    for p in hi.data.polygons:
        p.use_smooth = True
    hi.data.update()
    print("ORIGINAL_OUTSIDE_KEPT", kept, "inside_let_go", len(inner))
    return hi


def bake_target(name, data):
    img = bpy.data.images.new(name, SIZE, SIZE, alpha=True)
    if data:
        img.colorspace_settings.name = "Non-Color"
    return img


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    project = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    preview = argv[1] if len(argv) > 1 else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    hi = load_original(os.path.join(project, "blender", "sources", "waterbottle", "20l_blue_water_dispenser_bottle.glb"))

    # ---- the low shell, its material for the bakes (its pictures on image nodes, the one being baked into active)
    shell_mat = bpy.data.materials.new("JugShellBlue")
    shell_mat.use_nodes = True
    nt = shell_mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    low, v_of = turned("JugShell", PROFILE, shell_mat)
    img_n = bake_target("JugShellNormal", True)
    img_ao = bake_target("JugShellAO", True)
    tex_n = nt.nodes.new("ShaderNodeTexImage")
    tex_n.image = img_n
    tex_ao = nt.nodes.new("ShaderNodeTexImage")
    tex_ao.image = img_ao

    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 4
    sc.render.bake.margin = 6

    def select(active, *others):
        bpy.ops.object.select_all(action="DESELECT")
        for o in others:
            o.select_set(True)
        active.select_set(True)
        bpy.context.view_layer.objects.active = active

    # ---- its normals, the original's in its tangent space: the cage out past the ribs (1.1 cm out of the low shell), the rays far enough
    # to find the original where the low one's flat faces stand out of its rounds (4 mm), never as far as its other side
    img_n.pixels.foreach_set(np.tile(np.array([0.5, 0.5, 1.0, 1.0], np.float32), SIZE * SIZE))
    nt.nodes.active = tex_n
    select(low, hi)
    bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", use_selected_to_active=True, cage_extrusion=0.016, max_ray_distance=0.032,
                        margin=6, use_clear=False)

    # ---- its occlusion, the original's (the grooves by its ribs, under its collar, its foot's dimple): the low shell drawn in out of the
    # way first (inside the original all over, 1.4 cm in), so the rays out of the original never meet it; the cage out past it again
    co0 = np.empty(len(low.data.vertices) * 3, np.float32)
    low.data.vertices.foreach_get("co", co0)
    shrunk = co0.reshape(-1, 3).copy()
    for vi, v in enumerate(low.data.vertices):
        shrunk[vi] -= np.array(v.normal) * 0.014
    low.data.vertices.foreach_set("co", shrunk.ravel())
    low.data.update()
    for attr in ("visible_diffuse", "visible_glossy", "visible_shadow", "visible_transmission"):
        if hasattr(low, attr):
            setattr(low, attr, False)
    world = bpy.data.worlds.new("JugAO")
    world.light_settings.distance = 0.03
    sc.world = world
    sc.cycles.samples = 48
    img_ao.pixels.foreach_set(np.ones(SIZE * SIZE * 4, np.float32))
    nt.nodes.active = tex_ao
    select(low, hi)
    bpy.ops.object.bake(type="AO", use_selected_to_active=True, cage_extrusion=0.03, max_ray_distance=0.05, margin=6, use_clear=False)
    low.data.vertices.foreach_set("co", co0)
    low.data.update()
    for attr in ("visible_diffuse", "visible_glossy", "visible_shadow", "visible_transmission"):
        if hasattr(low, attr):
            setattr(low, attr, True)

    nrm = np.empty(SIZE * SIZE * 4, np.float32)
    img_n.pixels.foreach_get(nrm)
    nrm = nrm.reshape(SIZE, SIZE, 4)
    nrm[nrm[..., :3].max(axis=2) < 0.004] = (0.5, 0.5, 1.0, 1.0)
    nrm[..., 3] = 1.0
    ao = np.empty(SIZE * SIZE * 4, np.float32)
    img_ao.pixels.foreach_get(ao)
    ao = np.clip(ao.reshape(SIZE, SIZE, 4)[..., 0], 0.0, 1.0)
    # (the bottle is turned: all the way round it, at any height, it's the same. Each row of its side's strip made the middle (median) of
    # that row: what isn't the same round it let go of (the original's 3 % oval, the seam where its exporter cut it in two (a wavy line
    # round it), the bake's speckle); its foot's end and its cap's top, the occlusion the same at every radius from their middles)
    r0, r1 = max(0, int(SIDE_V[0] * SIZE) - 8), min(SIZE, int(math.ceil(SIDE_V[1] * SIZE)) + 8)
    nrm[r0:r1, :, :3] = np.median(nrm[r0:r1, :, :3], axis=1, keepdims=True)
    ao[r0:r1] = np.median(ao[r0:r1], axis=1, keepdims=True)
    for sq in (FOOT_SQ, CAP_SQ):
        cx, cy = (sq[0] + sq[2] / 2) * SIZE, (sq[1] + sq[2] / 2) * SIZE
        half = int(sq[2] / 2 * SIZE) + 8
        ys, xs = np.mgrid[int(cy) - half:int(cy) + half, int(cx) - half:int(cx) + half]
        ok = (ys >= 0) & (ys < SIZE) & (xs >= 0) & (xs < SIZE)
        ys, xs = ys[ok], xs[ok]
        rad = np.hypot(xs + 0.5 - cx, ys + 0.5 - cy).astype(int)
        vals = ao[ys, xs].copy()
        for k in np.unique(rad):
            m = rad == k
            ao[ys[m], xs[m]] = np.median(vals[m])
    tilt = np.abs(nrm[..., 0] - 0.5) + np.abs(nrm[..., 1] - 0.5)
    print("NORMALS_TILTED_OVER_8_DEGREES", round(float((tilt > 0.07).mean()), 4), "AO_MEAN", round(float(ao.mean()), 3),
          "AO_UNDER_0.7", round(float((ao < 0.7).mean()), 4))

    # ---- its colours and how clear it is, painted texel by texel by where it is on the bottle
    rows = (np.arange(SIZE) + 0.5) / SIZE          # (v of each row: Blender's rows from the bottom)
    cols = (np.arange(SIZE) + 0.5) / SIZE
    U, Vv = np.meshgrid(cols, rows)
    # (the height on the bottle of each row of the side's strip: its v back up the profile)
    hv = np.interp(Vv, v_of, [p[1] for p in PROFILE])
    side = (Vv >= SIDE_V[0] - 0.004) & (Vv <= SIDE_V[1] + 0.004)
    foot = (np.abs(U - (FOOT_SQ[0] + FOOT_SQ[2] / 2)) <= FOOT_SQ[2] / 2 + 0.01) & (np.abs(Vv - (FOOT_SQ[1] + FOOT_SQ[2] / 2)) <= FOOT_SQ[2] / 2 + 0.01)
    cap_top = (np.abs(U - (CAP_SQ[0] + CAP_SQ[2] / 2)) <= CAP_SQ[2] / 2 + 0.01) & (np.abs(Vv - (CAP_SQ[1] + CAP_SQ[2] / 2)) <= CAP_SQ[2] / 2 + 0.01)
    BODY, RIB, CAP = np.array((0.60, 0.80, 0.95)), np.array((0.50, 0.74, 0.93)), np.array((0.13, 0.36, 0.72))
    rgb = np.tile(BODY, (SIZE, SIZE, 1)).astype(np.float32)
    alpha = np.full((SIZE, SIZE), 0.40, np.float32)
    # (its ribs and the band at its foot (the original's heights), and the round of its foot: a deeper blue, less clear)
    src_h = hv / SCALE
    rib = np.zeros((SIZE, SIZE), np.float32)
    for (a, b) in ((0.055, 0.080), (0.125, 0.160), (0.340, 0.385), (0.425, 0.478)):
        mid, half = (a + b) / 2, (b - a) / 2
        rib = np.maximum(rib, np.clip(1.0 - np.abs(src_h - mid) / half, 0.0, 1.0))
    rib *= side
    rgb = rgb * (1 - rib[..., None] * 0.6) + RIB * (rib[..., None] * 0.6)
    alpha += rib * 0.10
    low_round = side & (src_h < 0.03)
    alpha[low_round] += 0.12
    alpha[foot] = 0.58
    rgb[foot] = RIB
    # (its shoulder a little less clear (the plastic bent round, thicker seen through), its neck more so, its cap solid)
    sh = side & (src_h > 0.48) & (src_h < 0.545)
    alpha[sh] += 0.08
    neck = side & (src_h >= 0.545) & (hv < CAP_FROM)
    alpha[neck] = 0.62
    cap = (side & (hv >= CAP_FROM)) | cap_top
    rgb[cap] = CAP
    alpha[cap] = 0.97
    # (the occlusion: darker in the grooves, a little less clear there)
    occ = np.where(side | foot | cap_top, ao, 1.0)
    rgb *= (0.62 + 0.38 * occ)[..., None]
    alpha = np.where(cap, alpha, alpha + (1.0 - occ) * 0.25)
    # (a shine down its body: two soft upright streaks, the light off it as the room's toon light can't give it; where it faces the
    # room on the dispenser (upside down there: its local -z the room's front, u 0.75), a little to one side)
    body = side & (src_h > 0.03) & (src_h < 0.48)
    for (u0, w, k) in ((0.70, 0.030, 0.55), (0.755, 0.010, 0.35)):
        du = np.minimum(np.abs(U - u0), 1 - np.abs(U - u0))
        s = np.clip(1.0 - du / w, 0.0, 1.0) ** 1.5 * body
        fade = np.clip((src_h - 0.03) / 0.06, 0, 1) * np.clip((0.47 - src_h) / 0.06, 0, 1)
        s = s * fade
        rgb = rgb * (1 - s[..., None] * k) + np.array((1.0, 1.0, 1.0)) * (s[..., None] * k)
        alpha = alpha + s * k * 0.45
    alpha = np.clip(alpha, 0.0, 1.0)
    col = bpy.data.images.new("JugShellColour", SIZE, SIZE, alpha=True)
    col.pixels.foreach_set(np.concatenate([np.clip(rgb, 0, 1), alpha[..., None]], -1).astype(np.float32).ravel())
    col.file_format = "PNG"
    col.pack()
    img_n.pixels.foreach_set(nrm.ravel())
    img_n.file_format = "PNG"
    img_n.pack()
    if preview:
        # (the pictures beside the preview, to be looked at)
        look = os.path.dirname(preview)
        aoi = bpy.data.images.new("JugAOLook", SIZE, SIZE)
        aoi.pixels.foreach_set(np.repeat(ao[..., None], 4, -1).astype(np.float32).ravel())
        for im, nm_ in ((col, "jug_colour.png"), (img_n, "jug_normal.png"), (aoi, "jug_ao.png")):
            im.filepath_raw = os.path.join(look, nm_)
            im.file_format = "PNG"
            im.save()
        bpy.data.images.remove(aoi)

    # ---- the shell's material for the export: the picture (its alpha how clear it is), the normal map
    for n in (tex_ao,):
        nt.nodes.remove(n)
    tex_c = nt.nodes.new("ShaderNodeTexImage")
    tex_c.image = col
    nt.links.new(tex_c.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_c.outputs["Alpha"], bsdf.inputs["Alpha"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(tex_n.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Roughness"].default_value = 0.2
    for attr, value in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
        try:
            setattr(shell_mat, attr, value)
        except (AttributeError, TypeError):
            pass
    shell_mat.use_backface_culling = False

    # ---- the water in it
    water_mat = bpy.data.materials.new("JugWaterBlue")
    water_mat.use_nodes = True
    water_mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.36, 0.66, 0.86, 1.0)
    water_mat.diffuse_color = (0.36, 0.66, 0.86, 1.0)
    wprof = water_profile()
    water, _ = turned("JugWater", wprof, water_mat, uv=False)
    # (every water face inside the shell: both turned at the same angles, so at any angle the one's radius is the other's in the same
    # ratio as at their points; at each of the water's points, the shell's radius at its height (its rings' between) more than the
    # water's. And between the water's rings, the shell's own rings too)
    sh_h, sh_r = [p[1] for p in PROFILE], [p[0] for p in PROFILE]
    wh, wr = [p[1] for p in wprof], [p[0] for p in wprof]
    worst = min([float(np.interp(h, sh_h, sh_r)) - r for (r, h) in wprof] +
                [r - float(np.interp(h, wh, wr)) for (r, h) in PROFILE if wh[0] <= h <= wh[-1]])
    print("WATER_INSIDE_BY_AT_LEAST_MM", round(worst * 1000, 2))
    bpy.data.objects.remove(hi)

    for o in (low, water):
        o.data.calc_loop_triangles()
    tri = {o.name: len(o.data.loop_triangles) for o in (low, water)}
    vol = 0.0
    for k in range(len(wprof) - 1):
        (r0, h0), (r1, h1) = wprof[k], wprof[k + 1]
        vol += math.pi * (h1 - h0) * (r0 * r0 + r0 * r1 + r1 * r1) / 3 * math.cos(math.pi / SEGS) ** 2
    print("WATERJUG_TRIS", sum(tri.values()), tri, "water_litres_full", round(vol * 1000, 2), "height", round(TOP, 4),
          "widest", round(max(p[0] for p in PROFILE) * 2, 4))
    print("WATER_PROFILE", [(round(r, 4), round(h, 4)) for (r, h) in wprof])

    if preview:
        cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
        bpy.context.collection.objects.link(cam)
        target = P(0, 0.22, 0)
        cam.location = P(0.55, 0.45, 0.9)
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = cam
        lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
        lt.data.energy = 3
        bpy.context.collection.objects.link(lt)
        lt.rotation_euler = (math.radians(50), 0, math.radians(30))
        world.color = (0.35, 0.33, 0.3)
        world.use_nodes = False
        for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
            try:
                sc.render.engine = engine
                break
            except TypeError:
                continue
        sc.render.resolution_x, sc.render.resolution_y = 700, 900
        sc.render.filepath = preview
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(cam)
        bpy.data.objects.remove(lt)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(project, "blender", "waterbottle.blend"))
    print("WATERJUG_DONE")


if __name__ == "__main__":
    main()
