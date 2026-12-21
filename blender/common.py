"""Shared helpers for the GrilledFishBusiness dish scripts: procedural textures, materials and mesh utilities.

Import from a dish script run with `blender -b --python blender/<dish>.py`:
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from common import *
"""
import math
import os
import random

import bmesh
import bpy
import numpy as np

rng = np.random.default_rng(11)


def seed(n):
    global rng
    random.seed(n)
    rng = np.random.default_rng(n)


# =====================================================================
# Procedural textures (numpy -> packed images, exported into the .glb)
# =====================================================================

def vnoise(size, cx, cy):
    """Tileable value noise with cx x cy cells."""
    g = rng.random((cy, cx)).astype(np.float32)
    ux = np.arange(size) * cx / size
    uy = np.arange(size) * cy / size
    ix0, iy0 = ux.astype(int), uy.astype(int)
    fx, fy = ux - ix0, uy - iy0
    ix1, iy1 = (ix0 + 1) % cx, (iy0 + 1) % cy
    fx = (fx * fx * (3 - 2 * fx))[None, :]
    fy = (fy * fy * (3 - 2 * fy))[:, None]
    a, b = g[np.ix_(iy0, ix0)], g[np.ix_(iy0, ix1)]
    c, d = g[np.ix_(iy1, ix0)], g[np.ix_(iy1, ix1)]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(size, cx=4, cy=4, octaves=5):
    out = np.zeros((size, size), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        mx, my = cx * 2 ** o, cy * 2 ** o
        if mx > size or my > size:
            break
        out += amp * vnoise(size, mx, my)
        tot += amp
        amp *= 0.5
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def mix(c1, c2, m):
    c1 = np.broadcast_to(np.asarray(c1, np.float32), m.shape + (3,)) if np.ndim(c1) == 1 else c1
    c2 = np.broadcast_to(np.asarray(c2, np.float32), m.shape + (3,)) if np.ndim(c2) == 1 else c2
    return c1 * (1 - m[..., None]) + c2 * m[..., None]


def to_normal(h, strength):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.stack([-gx, -gy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def image(name, rgb, data=False, alpha=None):
    """Packed image from an (h, w, 3) array; pass an (h, w) `alpha` for a transparent texture."""
    h, w = rgb.shape[:2]
    a = np.ones((h, w, 1), np.float32) if alpha is None else np.clip(alpha, 0, 1)[..., None]
    rgba = np.concatenate([np.clip(rgb, 0, 1), a], -1).astype(np.float32)
    img = bpy.data.images.new(name, w, h, alpha=alpha is not None)
    if data:
        img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(rgba.ravel())
    img.file_format = "PNG"
    img.pack()
    return img


def grid01(size):
    u = np.tile((np.arange(size) + 0.5) / size, (size, 1))
    return u, u.T.copy()   # u along columns, v along rows (row 0 = bottom)


# ---- the five Edo patterns (item 793, the owner's 「這些花紋可以加入到員工或是客人的衣服上」 with a sheet of them, "Patterns of Edo"; the
# game's own, drawn on a canvas for the mats, are src/scene/props/edoPatterns.ts): 七宝 shippou, the striped blocks, 麻の葉 asanoha, 梅 ume,
# 青海波 seigaiha, painted into a picture
def _line_aa(d, hw):
    """how much of a line a pixel `d` from its middle is, the line `hw` either side of it: soft over a pixel"""
    return np.clip(hw + 0.5 - d, 0.0, 1.0)


def _seg_dist(px, py, ax, ay, bx, by):
    """each pixel's distance to the segment from a to b"""
    vx, vy = bx - ax, by - ay
    t = np.clip(((px - ax) * vx + (py - ay) * vy) / np.maximum(vx * vx + vy * vy, 1e-9), 0, 1)
    return np.hypot(px - (ax + t * vx), py - (ay + t * vy))


def edo_pattern(kind, w, h, unit, bg, line, flower=None, lw=None, aspect=1.0, rings=4, stripes=4):
    """one of the five on a (h, w) picture (row 0 at its foot, as image() takes it): `unit` a repeat's width (px), fitted so a whole number
    go across w (and down h, where it repeats down too), `aspect` how many pixels down make one across (a picture stretched where it's laid:
    a folk's outfit 1.19), `bg` the ground, `line` the lines' colour, `lw` their half width (px), `flower` the flowers' (shippou's four petals,
    ume's plum); the colours as painted (sRGB 0..1), or factors over 1 to lay over another picture. Returns (h, w, 3) float32."""
    X = np.tile(np.arange(w, dtype=np.float32) + 0.5, (h, 1))
    Y = np.tile((np.arange(h, dtype=np.float32) + 0.5)[:, None], (1, w)) / aspect
    H = h / aspect
    bg, line = np.asarray(bg, np.float32), np.asarray(line, np.float32)
    flower = line if flower is None else np.asarray(flower, np.float32)
    lw = max(0.6, unit / 40) if lw is None else lw
    out = np.broadcast_to(bg, (h, w, 3)).copy()

    def paint(mask, col):
        m = np.clip(mask, 0, 1)[..., None]
        out[:] = out * (1 - m) + col * m

    if kind == "shippou":
        # (rings on a square grid, each over its four neighbours by a quarter of its round; a four-petalled flower in each, a dot where four meet)
        a = w / max(1, round(w / unit))
        b = H / max(1, round(H / unit))
        r = math.hypot(a, b) / 2
        ix, iy = np.floor(X / a), np.floor(Y / b)
        d = np.full(X.shape, 1e9, np.float32)
        for ox in (0, 1):
            for oy in (0, 1):
                d = np.minimum(d, np.abs(np.hypot(X - (ix + ox) * a, Y - (iy + oy) * b) - r))
        paint(_line_aa(d, lw), line)
        px, py = X - np.round(X / a) * a, Y - np.round(Y / b) * b
        bloom = np.zeros_like(X)
        for k in range(4):
            t = math.pi / 4 + k * math.pi / 2
            qx, qy = px - math.cos(t) * 0.17 * r, py - math.sin(t) * 0.17 * r
            along, across = qx * math.cos(t) + qy * math.sin(t), -qx * math.sin(t) + qy * math.cos(t)
            bloom = np.maximum(bloom, np.clip((1 - np.hypot(along / (0.15 * r), across / (0.123 * r))) * 0.15 * r + 0.5, 0, 1))
        bloom = np.maximum(bloom, np.clip(0.07 * r + 0.5 - np.hypot(X - (ix + 0.5) * a, Y - (iy + 0.5) * b), 0, 1))
        paint(bloom, flower)
    elif kind == "seigaiha":
        # (rows of fans of rings, each half a fan over from the last and a quarter of a fan down, the lower in front)
        u = w / max(1, round(w / unit))
        R = u / 2
        rows = 2 * max(1, round(H / R))
        rh = H / rows
        dist = np.full(X.shape, np.inf, np.float32)
        j0 = np.floor(Y / rh)
        for dj in range(-2, 4):
            j = j0 + dj
            off = np.mod(j, 2) * R
            cx = np.round((X - off) / u) * u + off
            dd = np.hypot(X - cx, Y - j * rh)
            dist = np.where(np.isinf(dist) & (dd < R), dd, dist)
        for k in range(rings):
            rr = R * (1 - k / rings) - lw
            if rr > lw:
                paint(_line_aa(np.abs(dist - rr), lw), line)
    elif kind == "asanoha":
        # (a grid of equal triangles, their sides and each one's corners to its middle: the hemp leaf's stars round every point of it)
        s = w / max(1, round(w / unit))
        rows = 2 * max(1, round(H / (s * math.sqrt(3))))
        hh = H / rows
        b = Y / hh
        a = X / s - b / 2
        ia, ib = np.floor(a), np.floor(b)
        up = (a - ia) + (b - ib) < 1

        def at(A, B):
            return (A + B / 2) * s, B * hh
        p0 = at(np.where(up, ia, ia + 1), ib)
        p1 = at(ia + 1, np.where(up, ib, ib + 1))
        p2 = at(ia, ib + 1)
        gx, gy = (p0[0] + p1[0] + p2[0]) / 3, (p0[1] + p1[1] + p2[1]) / 3
        d = np.minimum.reduce([_seg_dist(X, Y, *p0, *p1), _seg_dist(X, Y, *p1, *p2), _seg_dist(X, Y, *p2, *p0),
                               _seg_dist(X, Y, *p0, gx, gy), _seg_dist(X, Y, *p1, gx, gy), _seg_dist(X, Y, *p2, gx, gy)])
        paint(_line_aa(d, lw), line)
    elif kind == "ume":
        # (five-petalled plum blossoms in columns, each column half a step down from the next, dotted lines between the columns)
        a = w / max(1, round(w / unit))
        b = H / max(1, round(H / unit))
        lx = np.mod(X, a / 2)
        lx = np.minimum(lx, a / 2 - lx)
        ly = (np.mod(Y / (b / 12), 1.0) - 0.5) * (b / 12)
        paint(np.clip(lw * 0.7 + 0.5 - np.hypot(lx, ly), 0, 1), line)
        pr, pd = 0.085 * a, 0.088 * a
        for (f0, g0) in ((0.25, 0.25), (0.75, 0.75)):
            px = X - (np.floor(X / a - f0 + 0.5) + f0) * a
            py = Y - (np.floor(Y / b - g0 + 0.5) + g0) * b
            pet = np.zeros_like(X)
            for k in range(5):
                t = math.pi / 2 + k * 2 * math.pi / 5
                pet = np.maximum(pet, np.clip(pr + 0.5 - np.hypot(px - math.cos(t) * pd, py - math.sin(t) * pd), 0, 1))
            paint(pet, flower)
            heart = np.clip(0.028 * a + 0.5 - np.hypot(px, py), 0, 1)
            for k in range(5):
                t = math.pi / 2 + math.pi / 5 + k * 2 * math.pi / 5
                heart = np.maximum(heart, np.clip(0.009 * a + 0.5 - np.hypot(px - math.cos(t) * 0.05 * a, py - math.sin(t) * 0.05 * a), 0, 1))
            paint(heart, bg)
    elif kind == "blocks":
        # (a honeycomb of upright hexagons, each three rhombi round its middle (a block seen from a corner), each filled with lines along one
        # of its sides, the three each their own way round)
        sx = w / max(1, round(w / unit))
        rows = 2 * max(1, round(H / (sx / math.sqrt(3) * 1.5)))
        sy = H / rows
        hy = sy / 1.5
        best = np.full(X.shape, np.inf, np.float32)
        cxs, cys = np.zeros_like(X), np.zeros_like(X)
        j0 = np.round(Y / sy)
        for dj in (-1, 0, 1):
            j = j0 + dj
            off = np.mod(j, 2) * sx / 2
            cx = np.round((X - off) / sx) * sx + off
            cy = j * sy
            dd = np.hypot(X - cx, Y - cy)
            take = dd < best
            best, cxs, cys = np.where(take, dd, best), np.where(take, cx, cxs), np.where(take, cy, cys)
        px, py = X - cxs, Y - cys
        UL, UR, BT = (-sx / 2, hy / 2), (sx / 2, hy / 2), (0.0, -hy)
        d = np.full(X.shape, np.inf, np.float32)
        for (U_, V_, along) in ((UL, UR, "u"), (UL, BT, "v"), (UR, BT, "u")):
            det = U_[0] * V_[1] - U_[1] * V_[0]
            al = (px * V_[1] - py * V_[0]) / det
            be = (U_[0] * py - U_[1] * px) / det
            inside = (al >= -1e-4) & (al <= 1 + 1e-4) & (be >= -1e-4) & (be <= 1 + 1e-4)
            t, e = (be, al) if along == "u" else (al, be)
            tn = t * stripes - 0.5
            k = np.round(tn)
            dl = np.abs(tn - k) / stripes * abs(det) / math.hypot(*(U_ if along == "u" else V_))
            ok = inside & (e > 0.08) & (e < 0.92) & (k >= 0) & (k <= stripes - 1)
            d = np.where(ok, np.minimum(d, dl), d)
        paint(_line_aa(d, lw), line)
    else:
        raise ValueError(kind)
    return out.astype(np.float32)


def oil_broth(size, base_dark, base_light, oil_color, droplets=170):
    """Broth surface with floating oil droplets; returns (color, height)."""
    base = mix(base_dark, base_light, fbm(size, 3, 3))
    oil = np.zeros((size, size), np.float32)
    height = np.zeros((size, size), np.float32)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    for _ in range(droplets):
        r = rng.uniform(2.5, 12)
        cx, cy = rng.uniform(0, size, 2)
        x0, x1 = int(max(0, cx - r - 2)), int(min(size, cx + r + 2))
        y0, y1 = int(max(0, cy - r - 2)), int(min(size, cy + r + 2))
        d = np.sqrt((xx[y0:y1, x0:x1] - cx) ** 2 + (yy[y0:y1, x0:x1] - cy) ** 2)
        m = np.clip((r - d) / 1.3, 0, 1)
        oil[y0:y1, x0:x1] = np.maximum(oil[y0:y1, x0:x1], m)
        height[y0:y1, x0:x1] = np.maximum(height[y0:y1, x0:x1], np.clip(1 - (d / r) ** 2, 0, 1) * min(1, r / 6))
    return mix(base, oil_color, oil * 0.85), height


# =====================================================================
# Materials
# =====================================================================

def pbr(name, color=(1, 1, 1), tex=None, nrm=None, nrm_strength=1.0, rough=0.5, metal=0.0,
        coat=0.0, coat_rough=0.05, emit=None, emit_strength=0.0, emit_tex=None, blend=False):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except AttributeError:
        pass
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]

    def setin(key, val):
        if key in bsdf.inputs:
            bsdf.inputs[key].default_value = val

    setin("Base Color", (*color, 1))
    setin("Roughness", rough)
    setin("Metallic", metal)
    setin("Coat Weight", coat)
    setin("Coat Roughness", coat_rough)
    if emit:
        setin("Emission Color", (*emit, 1))
    if emit or emit_tex:
        setin("Emission Strength", emit_strength)
    if emit_tex:
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = emit_tex
        nt.links.new(n.outputs["Color"], bsdf.inputs["Emission Color"])
    if tex:
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = tex
        nt.links.new(n.outputs["Color"], bsdf.inputs["Base Color"])
        if blend:
            # texture alpha drives transparency (exported as glTF alphaMode BLEND)
            nt.links.new(n.outputs["Alpha"], bsdf.inputs["Alpha"])
            for attr, value in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
                try:
                    setattr(m, attr, value)
                except (AttributeError, TypeError):
                    pass
    if nrm:
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = nrm
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = nrm_strength
        nt.links.new(n.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    m.diffuse_color = (*color, 1)
    return m


# =====================================================================
# Mesh helpers
# =====================================================================

def active():
    return bpy.context.view_layer.objects.active


def finish(obj, name, mat, smooth_shade=True):
    obj.name = name
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = smooth_shade
    return obj


def bevel(obj, width, segments=3, angle=True):
    b = obj.modifiers.new("Bevel", "BEVEL")
    b.width = width
    b.segments = segments
    if angle:
        b.limit_method = "ANGLE"
    return b


def chunky_box(name, x0, x1, y0, y1, z0, z1, bw, segs, top_mat, side_mat, bottom=False, uv_scale=0.16):
    """(docs/MODELING.md's 造型感, item 379) a box with its edges well rounded (`bw` wide, `segs` steps; its bottom's left square unless
    `bottom`) and its normals hardened: the flat faces shade flat, the rounds smooth, as a chunky made thing reads. Its top in `top_mat`, its
    sides and rounds in `side_mat`; pictures laid on each face by which way it faces (`uv_scale` metres a picture: u along the side, v up
    it; the top along x and y). Returns the object (linked, the bevel applied); the caller keeps it with its parts."""
    import bmesh
    from mathutils import Matrix
    bm_ = bmesh.new()
    bmesh.ops.create_cube(bm_, size=1.0)
    bmesh.ops.transform(bm_, matrix=Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) @ Matrix.Diagonal((x1 - x0, y1 - y0, z1 - z0, 1)),
                        verts=bm_.verts)
    for f in bm_.faces:
        f.material_index = 0 if f.normal.z > 0.5 else 1
    wl = bm_.edges.layers.float.get("bevel_weight_edge") or bm_.edges.layers.float.new("bevel_weight_edge")
    for e in bm_.edges:
        e[wl] = 0.0 if (not bottom and all(v.co.z < z0 + 1e-6 for v in e.verts)) else 1.0
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(top_mat)
    o.data.materials.append(side_mat)
    # (its foot flat when its edges there aren't rounded (`bottom` false): smooth with the sides and nothing rounding the corner between,
    # the sides' normals were bent 45 degrees down at their foot and every side shaded darker down its height, 30 degrees on average
    # (item 901: the cats' steps, the bamboo's planter, the sake stand's shoji box; tests/e2e/_bentflat901.mjs, outside git))
    for pg in o.data.polygons:
        pg.use_smooth = bottom or pg.normal.z > -0.5
    mod = o.modifiers.new("Bevel", "BEVEL")
    mod.width = bw
    mod.segments = segs
    mod.limit_method = "WEIGHT"
    mod.harden_normals = True
    mod.material = 1
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)
    me = o.data
    uvl_ = me.uv_layers.new(name="UVMap") if not me.uv_layers else me.uv_layers[0]
    for pg in me.polygons:
        n = pg.normal
        for li in pg.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            if abs(n.z) > 0.7:
                uvl_.data[li].uv = (c.x / uv_scale, c.y / uv_scale)
            elif abs(n.y) >= abs(n.x):
                uvl_.data[li].uv = ((c.x if n.y < 0 else -c.x) / uv_scale, c.z / uv_scale)
            else:
                uvl_.data[li].uv = ((-c.y if n.x < 0 else c.y) / uv_scale, c.z / uv_scale)
    return o


def flat_ends(o, axis=(0.0, 0.0, 1.0)):
    """(item 901) a piece's flat faces square to `axis` (its own frame; Blender's up by default: a lid's top, a turned piece's ends) shaded
    flat. Smooth with the rounds or sides about them, the sides' normals were carried across them and the whole face shaded as a dome, in
    bands in the toon light (tests/e2e/_bentflat901.mjs, outside git). As wc.py's flat_ends and sakestand.py's flat_level, which came
    first. Returns the object."""
    from mathutils import Vector
    ax = Vector(axis)
    for p in o.data.polygons:
        if abs(p.normal.dot(ax)) > 0.999:
            p.use_smooth = False
    return o


def apply_scale(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


def cyl_uv(obj):
    """Cylindrical UVs around local Z (u = angle, v = height)."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv = bm.loops.layers.uv.verify()
    zs = [v.co.z for v in bm.verts]
    z0, z1 = min(zs), max(zs)
    for f in bm.faces:
        us = [(math.atan2(l.vert.co.y, l.vert.co.x) / (2 * math.pi)) % 1 for l in f.loops]
        if max(us) - min(us) > 0.5:
            us = [x + 1 if x < 0.5 else x for x in us]
        for l, x in zip(f.loops, us):
            l[uv].uv = (x, (l.vert.co.z - z0) / (z1 - z0 + 1e-6))
    bm.to_mesh(obj.data)
    bm.free()


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = active()
    o.name = name
    return o


def leaf(x, y, z, rot, length, width, mat, name, cup=0.05, thickness=0.006):
    """Tapered, ruffled leaf on a grid; u runs stem -> tip."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=18, y_subdivisions=10, size=1, location=(x, y, z),
                                    rotation=(0, 0, rot))
    o = active()
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for vtx in bm.verts:
        t = vtx.co.x + 0.5
        w = 0.35 + 0.65 * math.sin(math.pi * min(1.0, t * 0.95 + 0.05))
        vtx.co.y *= w
        vtx.co.z = 0.012 * math.sin(t * 14) * math.sin(vtx.co.y * 20) * t - cup * (2 * vtx.co.y) ** 2 + 0.01
        vtx.co.x *= length
        vtx.co.y *= width
    bm.to_mesh(o.data)
    bm.free()
    s = o.modifiers.new("Solidify", "SOLIDIFY")
    s.thickness = thickness
    return finish(o, name, mat)


def ladder_fill(bm, ring):
    """close a ring of verts (in order round it, convex) with a ladder of quads straight across it (each vert joined to the one opposite),
    a triangle at either end: never a fan of triangles into one point (the owner's: those shade in dark blotches, and a cap's N-gon is cut
    into one on export)"""
    n = len(ring)
    faces = [bm.faces.new((ring[0], ring[1], ring[n - 1]))]
    lo, hi = 1, n - 1
    while hi - lo > 2:
        faces.append(bm.faces.new((ring[lo], ring[lo + 1], ring[hi - 1], ring[hi])))
        lo += 1
        hi -= 1
    if hi - lo == 2:
        faces.append(bm.faces.new((ring[lo], ring[lo + 1], ring[hi])))
    return faces


def ladder_ngons(obj):
    """every convex face of more than four sides (a cylinder's cap, a lathe's end) cut into a ladder (ladder_fill), its material, shading
    and UVs kept; a face that isn't convex (a letter's outline) is left as it is. And first, what has no size let go of (item 843: a
    bevel clamped against itself, a frame's corners met in one point, left faces of no area, 16 to a rounded panel, 73 in the till desk:
    scripts/topo-audit.mjs's dead)"""
    if obj.type != "MESH":
        return 0
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-7, edges=bm.edges[:])
    uv = bm.loops.layers.uv.active
    done = 0
    for f in [f for f in bm.faces if len(f.verts) > 4]:
        vs = [v.co for v in f.verts]
        k = len(vs)
        if any((vs[(i + 1) % k] - vs[i]).cross(vs[(i + 2) % k] - vs[(i + 1) % k]).dot(f.normal) < -1e-12 for i in range(k)):
            continue
        ring = [lp.vert for lp in f.loops]
        uvs = {lp.vert: lp[uv].uv.copy() for lp in f.loops} if uv else None
        mat, smooth = f.material_index, f.smooth
        bm.faces.remove(f)
        for nf in ladder_fill(bm, ring):
            nf.material_index = mat
            nf.smooth = smooth
            if uv:
                for lp in nf.loops:
                    lp[uv].uv = uvs[lp.vert]
        done += 1
    bm.to_mesh(obj.data)
    bm.free()
    return done


def _to_srgb(c):
    """a linear colour (a material's) as the picture's sRGB value"""
    return tuple(1.055 * max(0.0, x) ** (1 / 2.4) - 0.055 if x > 0.0031308 else 12.92 * max(0.0, x) for x in c)


class DecalAtlas:
    """Printing that was letters of mesh (hundreds of triangles a word: the low-poly rule's worst) drawn into one picture instead. Each text
    (or flat mark) object's triangles are filled into its own corner of the atlas in its material's colour, the object let go, and a quad of
    two triangles laid in its place, a hair proud of its plane, showing it. add() each (it hands back the quad, named as the object was, to be
    moved and parented as it would have been); finish() once, after them all, packs the corners into the picture, paints them and gives every
    quad the atlas's material (`name`, its alpha the letters'). `size` is the picture's side, or its (width, height)."""

    def __init__(self, name, ppm=3000, size=1024, rough=0.8):
        self.name, self.ppm, self.size, self.rough = name, ppm, size, rough
        self.items = []

    def add(self, obj, pad=0.0015, lift=0.0002):
        bpy.context.view_layer.update()
        mats = obj.data.materials
        rgb = _to_srgb(mats[0].diffuse_color[:3]) if len(mats) and mats[0] else (0.0, 0.0, 0.0)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        # (in the object's own frame: its letters lie in its x-y plane)
        tris = [[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm.faces]
        bm.free()
        ss = [p[0] for t in tris for p in t]
        ts = [p[1] for t in tris for p in t]
        s0, s1, t0, t1 = min(ss) - pad, max(ss) + pad, min(ts) - pad, max(ts) + pad
        name, mw = obj.name, obj.matrix_world.copy()
        me_old = obj.data
        bpy.data.objects.remove(obj)
        if me_old.users == 0:
            bpy.data.meshes.remove(me_old)
        me = bpy.data.meshes.new(name)
        me.from_pydata([(s0, t0, lift), (s1, t0, lift), (s1, t1, lift), (s0, t1, lift)], [], [(0, 1, 2, 3)])
        me.update()
        quad = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(quad)
        quad.matrix_world = mw
        self.items.append({"quad": quad, "rgb": rgb, "tris": tris, "box": (s0, t0, s1, t1)})
        return quad

    @staticmethod
    def _pack(rects, nw, nh, gap):
        order = sorted(range(len(rects)), key=lambda i: -rects[i][1])
        pos, x, y, row = [None] * len(rects), 0, 0, 0
        for i in order:
            w, h = rects[i]
            if w + 2 * gap > nw:
                return None
            if x + w + 2 * gap > nw:
                x, y, row = 0, y + row, 0
            if y + h + 2 * gap > nh:
                return None
            pos[i] = (x + gap, y + gap)
            x += w + 2 * gap
            row = max(row, h + 2 * gap)
        return pos

    def finish(self):
        NW, NH = self.size if isinstance(self.size, tuple) else (self.size, self.size)
        G, SS = 3, 4
        ppm = self.ppm
        while True:
            rects = [(max(2, math.ceil((it["box"][2] - it["box"][0]) * ppm)), max(2, math.ceil((it["box"][3] - it["box"][1]) * ppm)))
                     for it in self.items]
            pos = self._pack(rects, NW, NH, G)
            if pos:
                break
            ppm *= 0.92
        print("DECAL_ATLAS", self.name, len(self.items), "items at", round(ppm), "px a metre")
        A = np.zeros((NH, NW), np.float32)
        C = np.zeros((NH, NW, 3), np.float32)
        for it, (x, y), (w, h) in zip(self.items, pos, rects):
            s0, t0 = it["box"][0], it["box"][1]
            m = np.zeros((h * SS, w * SS), np.float32)
            yy, xx = np.mgrid[0:h * SS, 0:w * SS].astype(np.float32) + 0.5
            k = ppm * SS
            for tri in it["tris"]:
                q = [((s - s0) * k, (t - t0) * k) for s, t in tri]
                x0, x1 = int(max(0, min(p[0] for p in q) - 1)), int(min(w * SS, max(p[0] for p in q) + 2))
                y0, y1 = int(max(0, min(p[1] for p in q) - 1)), int(min(h * SS, max(p[1] for p in q) + 2))
                if x1 <= x0 or y1 <= y0:
                    continue
                X, Y = xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]
                (ax, ay), (bx, by), (cx, cy) = q
                d1 = (bx - ax) * (Y - ay) - (by - ay) * (X - ax)
                d2 = (cx - bx) * (Y - by) - (cy - by) * (X - bx)
                d3 = (ax - cx) * (Y - cy) - (ay - cy) * (X - cx)
                inside = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
                m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], inside.astype(np.float32))
            A[y:y + h, x:x + w] = m.reshape(h, SS, w, SS).mean(axis=(1, 3))
            # (its colour over its whole corner and the gutter round it, so filtering at the letters' rims never pulls in another's)
            C[max(0, y - G):y + h + G, max(0, x - G):x + w + G] = it["rgb"]
        mat = pbr(self.name, (1, 1, 1), tex=image(self.name, C, alpha=A), rough=self.rough, blend=True)
        for it, (x, y), (w, h) in zip(self.items, pos, rects):
            s0, t0, s1, t1 = it["box"]
            u0, v0 = x / NW, y / NH
            u1, v1 = (x + (s1 - s0) * ppm) / NW, (y + (t1 - t0) * ppm) / NH
            me = it["quad"].data
            uvl = me.uv_layers.new()
            for li, uv in zip(me.polygons[0].loop_indices, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                uvl.data[li].uv = uv
            me.materials.append(mat)
        return mat


# (item 1703) the fonts for each of the page's languages: Traditional Chinese, Japanese, English (each falls back to the one before it)
LANG_FONTS = {"zh": "C:/Windows/Fonts/msjhbd.ttc", "ja": "C:/Windows/Fonts/YuGothB.ttc", "en": "C:/Windows/Fonts/arialbd.ttf"}
_INK_MATS = {}


def ink_mat(srgb):
    """a plain material of a colour as written (sRGB hex), for a text's colour in a LangDecalAtlas (it reads diffuse_color, linear)"""
    if srgb not in _INK_MATS:
        h = srgb.lstrip("#")
        c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        m = bpy.data.materials.new("Ink" + h)
        m.diffuse_color = tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)
        _INK_MATS[srgb] = m
    return _INK_MATS[srgb]


def lang_word(name, text, lang, h, max_w, srgb, at, rot=(0.0, 0.0, 0.0)):
    """a text made mesh in `lang`'s font: its letters `h` tall (their own outline's height, not the font's size), no wider than `max_w`, its
    middle at `at` (Blender's frame), turned by `rot` (its letters' plane its local x, y; facing its local +z), coloured `srgb`"""
    path = LANG_FONTS.get(lang)
    for p in (path, LANG_FONTS["ja"], LANG_FONTS["zh"]):
        if p and os.path.exists(p):
            path = p
            break
    bpy.ops.object.text_add(location=(0.0, 0.0, 0.0))
    t = active()
    t.data.body = text
    t.data.size = 1.0
    t.data.space_line = 0.9
    t.data.align_x = "CENTER"
    t.data.align_y = "CENTER"
    t.data.resolution_u = 10
    t.data.font = bpy.data.fonts.load(path, check_existing=True)
    bpy.ops.object.convert(target="MESH")
    t = active()
    vs = [v.co for v in t.data.vertices]
    x0, x1 = min(v.x for v in vs), max(v.x for v in vs)
    y0, y1 = min(v.y for v in vs), max(v.y for v in vs)
    k = min(h / max(1e-6, y1 - y0), max_w / max(1e-6, x1 - x0))
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    for v in t.data.vertices:
        v.co = ((v.co.x - mx) * k, (v.co.y - my) * k, 0.0)
    t.location = at
    t.rotation_euler = rot
    t.name = name
    t.data.materials.clear()
    t.data.materials.append(ink_mat(srgb))
    return t


# (item 1703, the owner's 「然後上面的貼圖也會根據語系做切換」: what's printed on the bins before the shop in each of the page's languages)
LANGS = ("zh", "ja", "en")


def lang_stack(bands):
    """three pictures (or alphas) of one size, in LANGS' order, into one three times as tall: the zh one its top third (Blender's rows go
    up: its last rows), ja the middle, en the bottom. A quad's uv laid on the zh band (band_v) shows it as exported (glTF's v runs down: zh
    0 to 1/3); the game moves its picture's offset.y to k/3 for LANGS[k] (src/game/world/printLang's bandOffset), the same quad showing
    that band, no other material, no shader of its own"""
    return np.concatenate([bands[2], bands[1], bands[0]], 0)


def band_v(v):
    """a v in a band (0 its foot .. 1 its top) as the stacked picture's v, on the zh band"""
    return 2.0 / 3.0 + v / 3.0


def thicken(m, r):
    """a cover grown by `r` pixels all round (its letters bolder): the most of it within r of each pixel"""
    if r <= 0:
        return m
    out = m.copy()
    ri = int(math.ceil(r))
    for dy in range(-ri, ri + 1):
        for dx in range(-ri, ri + 1):
            if dx * dx + dy * dy > r * r:
                continue
            sh = np.roll(np.roll(m, dy, 0), dx, 1)
            out = np.maximum(out, sh)
    return out


class LangDecalAtlas(DecalAtlas):
    """DecalAtlas's printing in each of the page's languages (item 1703): each slot's three texts (LANGS' order) drawn in their own band of
    one picture (lang_stack), at the same place in it, centred on one another; one quad showing them (the zh band's uv), laid where the
    first was. add_lang([zh, ja, en] text objects already made mesh, each where the quad goes); `quad=False` for one its caller lays on a
    curved face itself: after finish(), .slots[i]['uv'] (u0, v0, u1, v1, the zh band's) and ['box'] (s0, t0, s1, t1, metres in its own
    frame) for it. `bold`: the letters grown this many of the picture's pixels all round."""

    def __init__(self, name, ppm=1500, size=(1024, 1536), rough=0.8, bold=0.0):
        super().__init__(name, ppm=ppm, size=size, rough=rough)
        self.bold = bold
        self.slots = []

    def add_lang(self, objs, pad=0.004, lift=0.0002, quad=True):
        bpy.context.view_layer.update()
        each = []
        for obj in objs:
            mats = obj.data.materials
            rgb = _to_srgb(mats[0].diffuse_color[:3]) if len(mats) and mats[0] else (0.0, 0.0, 0.0)
            bm = bmesh.new()
            bm.from_mesh(obj.data)
            bmesh.ops.triangulate(bm, faces=bm.faces[:])
            tris = [[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm.faces]
            bm.free()
            each.append({"rgb": rgb, "tris": tris})
        ss = [p[0] for e in each for t in e["tris"] for p in t]
        ts = [p[1] for e in each for t in e["tris"] for p in t]
        box = (min(ss) - pad, min(ts) - pad, max(ss) + pad, max(ts) + pad)
        name, mw = objs[0].name, objs[0].matrix_world.copy()
        for obj in objs:
            me_old = obj.data
            bpy.data.objects.remove(obj)
            if me_old.users == 0:
                bpy.data.meshes.remove(me_old)
        slot = {"each": each, "box": box, "quad": None, "name": name}
        if quad:
            s0, t0, s1, t1 = box
            me = bpy.data.meshes.new(name)
            me.from_pydata([(s0, t0, lift), (s1, t0, lift), (s1, t1, lift), (s0, t1, lift)], [], [(0, 1, 2, 3)])
            me.update()
            q = bpy.data.objects.new(name, me)
            bpy.context.collection.objects.link(q)
            q.matrix_world = mw
            slot["quad"] = q
        self.slots.append(slot)
        return slot

    def finish(self):
        NW, NH = self.size if isinstance(self.size, tuple) else (self.size, self.size)
        BH = NH // 3
        G, SS, MARG = 6, 4, 16
        ppm = self.ppm
        while True:
            rects = [(max(2, math.ceil((s["box"][2] - s["box"][0]) * ppm)), max(2, math.ceil((s["box"][3] - s["box"][1]) * ppm))) for s in self.slots]
            pos = self._pack(rects, NW - 2 * MARG, BH - 2 * MARG, G)
            if pos:
                break
            ppm *= 0.92
        # (kept off each band's edges: a picture made smaller far off (its mipmaps) takes in a little of the next band; only empty there)
        pos = [(x + MARG, y + MARG) for x, y in pos]
        print("LANG_DECAL_ATLAS", self.name, len(self.slots), "slots at", round(ppm), "px a metre")
        bands_a = [np.zeros((BH, NW), np.float32) for _ in LANGS]
        bands_c = [np.zeros((BH, NW, 3), np.float32) for _ in LANGS]
        for s, (x, y), (w, h) in zip(self.slots, pos, rects):
            s0, t0 = s["box"][0], s["box"][1]
            k = ppm * SS
            yy, xx = np.mgrid[0:h * SS, 0:w * SS].astype(np.float32) + 0.5
            for li, e in enumerate(s["each"]):
                m = np.zeros((h * SS, w * SS), np.float32)
                for tri in e["tris"]:
                    q = [((a - s0) * k, (b - t0) * k) for a, b in tri]
                    x0, x1 = int(max(0, min(p[0] for p in q) - 1)), int(min(w * SS, max(p[0] for p in q) + 2))
                    y0, y1 = int(max(0, min(p[1] for p in q) - 1)), int(min(h * SS, max(p[1] for p in q) + 2))
                    if x1 <= x0 or y1 <= y0:
                        continue
                    X, Y = xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]
                    (ax, ay), (bx, by), (cx, cy) = q
                    d1 = (bx - ax) * (Y - ay) - (by - ay) * (X - ax)
                    d2 = (cx - bx) * (Y - by) - (cy - by) * (X - bx)
                    d3 = (ax - cx) * (Y - cy) - (ay - cy) * (X - cx)
                    inside = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
                    m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], inside.astype(np.float32))
                m = thicken(m, self.bold * SS)
                bands_a[li][y:y + h, x:x + w] = m.reshape(h, SS, w, SS).mean(axis=(1, 3))
                bands_c[li][max(0, y - G):y + h + G, max(0, x - G):x + w + G] = e["rgb"]
        A, C = lang_stack(bands_a), lang_stack(bands_c)
        if NH > 3 * BH:
            A = np.concatenate([np.zeros((NH - 3 * BH, NW), np.float32), A], 0)
            C = np.concatenate([np.zeros((NH - 3 * BH, NW, 3), np.float32), C], 0)
        mat = pbr(self.name, (1, 1, 1), tex=image(self.name, C, alpha=A), rough=self.rough, blend=True)
        for s, (x, y), (w, h) in zip(self.slots, pos, rects):
            s0, t0, s1, t1 = s["box"]
            # (the zh band's: its rows the picture's top BH, as lang_stack lays them; the picture's rows past 3 BH, if any, at its foot)
            base = NH - BH
            u0, v0 = x / NW, (base + y) / NH
            u1, v1 = (x + (s1 - s0) * ppm) / NW, (base + y + (t1 - t0) * ppm) / NH
            s["uv"] = (u0, v0, u1, v1)
            if s["quad"] is None:
                continue
            me = s["quad"].data
            uvl = me.uv_layers.new()
            for li, uv in zip(me.polygons[0].loop_indices, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                uvl.data[li].uv = uv
            me.materials.append(mat)
        self.mat = mat
        return mat


def export_dish(root, parts, glb_path, blend_path, preview=None, ladder=True):
    """Optionally render a preview, export the dish (root + parts) to GLB and save the .blend. Every part's convex N-gons (caps) are cut
    into ladders first (`ladder`: ladder_ngons), so none comes out a fan."""
    if ladder:
        n = sum(ladder_ngons(o) for o in parts if getattr(o, "type", None) == "MESH")
        if n:
            print("LADDERED_NGONS", n)
    # (a part's own colours in its points (a bmesh's "Col" layer) made its mesh's active and default colour, so they go out as COLOR_0, the
    # set the game reads: left as they were, the exporter wrote a white COLOR_0 of its own and the colours as COLOR_1, which nothing reads
    # (item 443: the stone steps' tints and moss, the liquor's glass, all white))
    for o in parts:
        me = getattr(o, "data", None) if getattr(o, "type", None) == "MESH" else None
        if me is None or not len(me.color_attributes):
            continue
        name = "Col" if "Col" in me.color_attributes else me.color_attributes[0].name
        try:
            me.color_attributes.active_color = me.color_attributes[name]
            me.color_attributes.render_color_index = list(me.color_attributes).index(me.color_attributes[name])
        except (AttributeError, TypeError):
            pass
        try:
            me.attributes.active_color_name = name
            me.attributes.default_color_name = name
        except (AttributeError, TypeError):
            pass
    scene = bpy.context.scene
    if preview:
        for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
            try:
                scene.render.engine = engine
                break
            except TypeError:
                continue
        try:
            scene.view_settings.view_transform = "AgX"
            for look in ("AgX - Punchy", "Punchy"):
                try:
                    scene.view_settings.look = look
                    break
                except TypeError:
                    continue
        except TypeError:
            pass
        scene.render.resolution_x = 1280
        scene.render.resolution_y = 900
        scene.render.filepath = preview
        bpy.ops.render.render(write_still=True)

    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for o in parts:
        o.select_set(True)
    try:
        bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=True, export_apply=True,
                                  export_image_format="WEBP", export_vertex_color="ACTIVE")
    except TypeError:
        bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=True, export_apply=True)
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)


# =====================================================================
# One picture an area (docs/BAKING.md, stage B; item 574): the pictures themselves packed, not baked
# =====================================================================

def _mat_picture(m):
    """a material's picture (the image node feeding its base colour) or, without one, its colour (linear)"""
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type == "TEX_IMAGE" and n.image is not None and any(l.to_socket.name == "Base Color" for l in n.outputs["Color"].links):
                return n.image, None
        b = m.node_tree.nodes.get("Principled BSDF")
        if b is not None:
            return None, tuple(b.inputs["Base Color"].default_value[:3])
    return None, tuple(m.diffuse_color[:3])


def _mat_normal(m):
    """a material's normal map (the image node feeding its Normal Map node's colour), or None"""
    if m.use_nodes:
        for n in m.node_tree.nodes:
            if n.type == "NORMAL_MAP":
                for l in n.inputs["Color"].links:
                    if l.from_node.type == "TEX_IMAGE" and l.from_node.image is not None:
                        return l.from_node.image
    return None


def _lanczos_axis(px, n_out, axis, wrap, a=3):
    """one axis of a picture drawn again at n_out samples, through a Lanczos filter (a lobes; widened as it shrinks, so nothing finer than
    the new size aliases); `wrap`: the picture repeats, its far edge running into its near one"""
    n_in = px.shape[axis]
    scale = n_in / n_out
    s = max(1.0, scale)
    xs = (np.arange(n_out) + 0.5) * scale - 0.5
    r = int(math.ceil(a * s))
    idx = np.floor(xs).astype(int)[:, None] + np.arange(-r + 1, r + 1)[None, :]
    t = (idx - xs[:, None]) / s
    w = np.sinc(t) * np.sinc(t / a) * (np.abs(t) < a)
    w = (w / w.sum(1, keepdims=True)).astype(np.float32)
    idx = idx % n_in if wrap else np.clip(idx, 0, n_in - 1)
    g = np.moveaxis(px, axis, 0)[idx]
    return np.moveaxis((g * w.reshape(w.shape + (1,) * (g.ndim - 2))).sum(1), 0, axis)


def _resample(px, w, h, wrap):
    """a picture (h, w, 4) drawn again at w by h, through a Lanczos filter (item 574: a bilinear one, shrinking the brocade's weave by 3 %,
    took four tenths of its fine detail away, and the book's cover was seen blurred; this keeps eight); as it is when it's that size already"""
    if px.shape[0] == h and px.shape[1] == w:
        return px.astype(np.float32)
    return np.clip(_lanczos_axis(_lanczos_axis(px, h, 0, wrap), w, 1, wrap), 0, 1).astype(np.float32)


_REP_EPS = 1e-5   # (how near a whole number a UV counts as on it: UVs are kept in single precision)


def _crosses(vals):
    """whether these UVs (along u, or v) run over a whole number, from one repeat of a picture into the next"""
    return math.floor(min(vals) + _REP_EPS) != math.floor(max(vals) - _REP_EPS)


def _split_at_repeats(bm, uvl, faces):
    """the faces cut where their pictures repeat (u or v crossing a whole number), so each lies within one repeat: cut along that line
    across the face, again till none crosses one. The edges the line crosses are split where it meets them (their corners' UVs drawn between);
    a corner already on the line (a face as wide as the whole roof, its middle on 0) is used as it is. A face the line meets more than twice
    (its outline hollow in the picture) is cut in triangles first, each then cut as any other"""
    made = 0
    work = [f for f in faces if f.is_valid]
    while work:
        f = work.pop()
        if not f.is_valid:
            continue
        for axis in (0, 1):
            vals = [lp[uvl].uv[axis] for lp in f.loops]
            if _crosses(vals):
                k = math.floor(min(vals) + _REP_EPS) + 1
                break
        else:
            continue
        for e, v0, t in [(lp.edge, lp.vert, a / (a - b_)) for lp in f.loops
                         for a, b_ in [(lp[uvl].uv[axis] - k, lp.link_loop_next[uvl].uv[axis] - k)]
                         if (a < -_REP_EPS and b_ > _REP_EPS) or (a > _REP_EPS and b_ < -_REP_EPS)]:
            bmesh.utils.edge_split(e, v0, t)
        on = [lp for lp in f.loops if abs(lp[uvl].uv[axis] - k) <= _REP_EPS]
        res = None
        if len(on) == 2 and on[0].link_loop_next is not on[1] and on[1].link_loop_next is not on[0]:
            try:
                res = bmesh.utils.face_split(f, on[0].vert, on[1].vert)
            except ValueError:
                res = None
        if res is not None:
            made += 1
            work += [f, res[0]]
        elif len(f.verts) > 3:
            made += 1
            work += bmesh.ops.triangulate(bm, faces=[f], quad_method="BEAUTY", ngon_method="BEAUTY")["faces"]
        # (a triangle that can't be cut is left, and named as one out of its cell)
    return made


def slot_atlas(name, objects, width, height, skip=lambda m: False, cell=512, pad=8, rough=0.6, normals=None):
    """(docs/BAKING.md, stage B) the pieces of an area that never move given a few pictures, each a material of its own (pages: `name`,
    `name`2, ...; the game merges what shares a material, so a page is a draw), the materials' own pictures packed whole into them: a picture
    bigger than a cell's inside (`cell` less `pad` each side) shrunk into a cell of its own (or a row of them) through a Lanczos filter; a
    smaller one kept as it is, a few to a cell on shelves, with the plain colours' swatches; each inside a border of `pad` pixels drawn on
    from its far edges if it repeats, from its own edges if not, so neither the bilinear filter nor the first mipmaps reach the next. A page
    is at most `width` by `height`, cut down to the smallest power of two that holds what's on it. Each face's UVs moved by whole repeats
    (nothing changes on it) into its picture's place, after each piece's faces of a repeating picture are moved together (so its grain runs
    on across them) to where the fewest of them cross a repeat, and those that still do cut there (a picture drawn once, not repeating, is
    never moved). Every face is checked to lie within its place, and the build stops if one doesn't. Not baked: as sharp as the pictures were
    (the shrunk ones nearly), a few faces more (only the ones longer than a repeat). Materials for which `skip` is true are left as they are.
    `normals` (item 774: the stone steps' granite and pebble-wash have theirs), if given, a page of normals beside each of colours, laid out
    the same: each picture's material's normal map in its place (a flat normal where it has none), its strength there `normals[material's
    name]` (default 1: the game's, drawn in; the page's own is 1). Returns the pages' materials, and how many faces were cut"""
    objs, seen = [], set()
    for o in objects:
        if o.type == "MESH" and len(o.data.polygons):
            # (a mesh two pieces share is worked on once: its UVs moved twice would be moved wrong)
            if o.data.users > 1 and o.data in seen:
                o.data = o.data.copy()
            seen.add(o.data)
            objs.append(o)
    # ---- what's to be packed: each material's picture, or its colour
    mats = []
    for o in objs:
        for m in o.data.materials:
            if m is not None and not skip(m) and m not in mats:
                mats.append(m)
    pictures, colours = {}, {}
    for m in mats:
        img, col = _mat_picture(m)
        if img is not None:
            pictures.setdefault(img, []).append(m)
        else:
            colours[m] = col
    # ---- which pictures repeat: any face wearing one runs past its edge (the woods, the bark); the others (the silk's stripes) are drawn
    # once, and are never moved
    tiled = {img: False for img in pictures}
    for o in objs:
        me = o.data
        if not me.uv_layers:
            me.uv_layers.new()
        uv = me.uv_layers.active.data
        for pl in me.polygons:
            img = _mat_picture(me.materials[pl.material_index])[0] if me.materials[pl.material_index] in mats else None
            if img is not None and not tiled[img]:
                tiled[img] = any(not (-1e-4 <= uv[li].uv[0] <= 1 + 1e-4 and -1e-4 <= uv[li].uv[1] <= 1 + 1e-4) for li in pl.loop_indices)
    # ---- each piece's faces of each repeating picture moved together (the grain runs on across them as it did) to where the fewest of them
    # cross a repeat
    cut = 0
    for o in objs:
        me = o.data
        uv = me.uv_layers.active.data
        by_img = {}
        for pl in me.polygons:
            m = me.materials[pl.material_index]
            img = _mat_picture(m)[0] if m in mats else None
            if img is not None and tiled[img]:
                by_img.setdefault(img, []).append(pl)
        for img, polys in by_img.items():
            spans = [([uv[li].uv[0] for li in pl.loop_indices], [uv[li].uv[1] for li in pl.loop_indices]) for pl in polys]
            spans = [(min(us), max(us), min(vs), max(vs)) for us, vs in spans]
            best, at = None, (0.0, 0.0)
            for du in [i / 16 for i in range(16)]:
                for dv in [i / 16 for i in range(16)]:
                    n = sum(1 for u0, u1, v0, v1 in spans
                            if math.floor(u0 + du + _REP_EPS) != math.floor(u1 + du - _REP_EPS) or math.floor(v0 + dv + _REP_EPS) != math.floor(v1 + dv - _REP_EPS))
                    if best is None or n < best:
                        best, at = n, (du, dv)
                    if best == 0:
                        break
                if best == 0:
                    break
            for pl in polys:
                for li in pl.loop_indices:
                    uv[li].uv = (uv[li].uv[0] + at[0], uv[li].uv[1] + at[1])
        # ---- and those still crossing one cut where they do
        bm = bmesh.new()
        bm.from_mesh(me)
        uvl = bm.loops.layers.uv.active
        crossing = []
        for f in bm.faces:
            m = me.materials[f.material_index]
            img = _mat_picture(m)[0] if m in mats else None
            if img is not None and tiled[img] and (_crosses([lp[uvl].uv[0] for lp in f.loops]) or _crosses([lp[uvl].uv[1] for lp in f.loops])):
                crossing.append(f)
        if crossing:
            cut += _split_at_repeats(bm, uvl, crossing)
            bm.to_mesh(me)
        bm.free()
    # ---- where each goes: pages of cells; the small pictures and the swatches first, on shelves in cells of their own, then the big pictures
    # a cell (or a row of cells) each, the largest first
    cols_n, rows_n = width // cell, height // cell
    inner = cell - 2 * pad
    pages = []

    def take(nc):
        """nc cells side by side, on the first page with room: (page, x, y)"""
        for pi in range(len(pages) + 1):
            if pi == len(pages):
                pages.append(set())
            for r in range(rows_n):
                for c in range(cols_n - nc + 1):
                    if all((c + j, r) not in pages[pi] for j in range(nc)):
                        pages[pi].update((c + j, r) for j in range(nc))
                        return pi, c * cell, r * cell
        raise RuntimeError(f"slot_atlas {name}: no room")

    shelf = [None]

    def shelve(fw, fh):
        """a place fw by fh on the shelves, rounded up to 8 px (the first mipmaps' blocks kept within it): (page, x, y)"""
        fw, fh = -(-fw // 8) * 8, -(-fh // 8) * 8
        s = shelf[0]
        if s is not None:
            pi, cx, cy, ux, uy, rh = s
            if ux + fw > cx + cell:
                ux, uy, rh = cx, uy + rh, 0
            if uy + fh <= cy + cell:
                shelf[0] = (pi, cx, cy, ux + fw, uy, max(rh, fh))
                return pi, ux, uy
        pi, cx, cy = take(1)
        shelf[0] = (pi, cx, cy, cx + fw, cy, fh)
        return pi, cx, cy

    place = {}   # (picture: page, x, y, w, h of the picture itself, its border round it)
    big = sorted((i for i in pictures if i.size[0] > inner or i.size[1] > inner), key=lambda i: (-(i.size[0] * i.size[1]), i.name))
    small = sorted((i for i in pictures if i not in big), key=lambda i: (-i.size[1], -i.size[0], i.name))
    for img in small:
        pi, x, y = shelve(img.size[0] + 2 * pad, img.size[1] + 2 * pad)
        place[img] = (pi, x + pad, y + pad, img.size[0], img.size[1])
    SW = 16
    swatch = {}
    for m in colours:
        swatch[m] = shelve(SW, SW)
    for img in big:
        nc = max(1, round(img.size[0] / cell))
        if nc > cols_n or img.size[1] > cell * 1.5:
            raise RuntimeError(f"slot_atlas {name}: {img.name} ({img.size[0]}x{img.size[1]}) is bigger than its cells")
        pi, x, y = take(nc)
        place[img] = (pi, x + pad, y + pad, nc * cell - 2 * pad, inner)
    sizes = [(1 << ((max(c for c, _ in used) + 1) * cell - 1).bit_length(), 1 << ((max(r for _, r in used) + 1) * cell - 1).bit_length())
             for used in pages]
    # ---- the pages' pictures
    pix = []
    for pw, ph in sizes:
        a = np.zeros((ph, pw, 4), np.float32)
        a[..., 3] = 1.0
        pix.append(a)
    for img, (pi, x0, y0, w_, h_) in place.items():
        rep = tiled[img]
        pic = _resample(np.array(img.pixels[:], np.float32).reshape(img.size[1], img.size[0], 4), w_, h_, rep)
        ys = np.arange(-pad, h_ + pad)
        xs = np.arange(-pad, w_ + pad)
        ys = ys % h_ if rep else np.clip(ys, 0, h_ - 1)
        xs = xs % w_ if rep else np.clip(xs, 0, w_ - 1)
        pix[pi][y0 - pad:y0 + h_ + pad, x0 - pad:x0 + w_ + pad] = pic[ys][:, xs]
    for m, (pi, x0, y0) in swatch.items():
        # (the materials' colours are linear, the pictures sRGB, as the pictures packed into them are: the roof's edge, written as it was,
        # came out near black)
        c = np.clip(np.asarray(colours[m], np.float32), 0, 1)
        pix[pi][y0:y0 + SW, x0:x0 + SW, :3] = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)
    # ---- (item 774) and their normals, the same places: each drawn at its slot's size as its colour was, its tilt times its strength,
    # made a unit again; flat where there's none
    npix = None
    if normals is not None:
        npix = []
        for pw, ph in sizes:
            a = np.zeros((ph, pw, 4), np.float32)
            a[...] = (0.5, 0.5, 1.0, 1.0)
            npix.append(a)
        for img, (pi, x0, y0, w_, h_) in place.items():
            m0 = pictures[img][0]
            nimg = _mat_normal(m0)
            if nimg is None:
                continue
            rep = tiled[img]
            pic = _resample(np.array(nimg.pixels[:], np.float32).reshape(nimg.size[1], nimg.size[0], 4), w_, h_, rep)
            n = pic[..., :3] * 2 - 1
            k = normals.get(m0.name, 1.0)
            n[..., :2] *= k
            n /= np.maximum(1e-6, np.linalg.norm(n, axis=-1, keepdims=True))
            pic[..., :3] = n * 0.5 + 0.5
            ys = np.arange(-pad, h_ + pad)
            xs = np.arange(-pad, w_ + pad)
            ys = ys % h_ if rep else np.clip(ys, 0, h_ - 1)
            xs = xs % w_ if rep else np.clip(xs, 0, w_ - 1)
            npix[pi][y0 - pad:y0 + h_ + pad, x0 - pad:x0 + w_ + pad] = pic[ys][:, xs]
    out = []
    for pi, (pw, ph) in enumerate(sizes):
        nm = name if pi == 0 else f"{name}{pi + 1}"
        im = bpy.data.images.new(nm + "Color", pw, ph)
        im.pixels.foreach_set(pix[pi].ravel())
        im.pack()
        if npix is None:
            out.append(pbr(nm, (1, 1, 1), tex=im, rough=rough))
            continue
        nim = bpy.data.images.new(nm + "Normal", pw, ph)
        nim.colorspace_settings.name = "Non-Color"
        nim.pixels.foreach_set(npix[pi].ravel())
        nim.pack()
        out.append(pbr(nm, (1, 1, 1), tex=im, nrm=nim, nrm_strength=1.0, rough=rough))
    # ---- each face's UVs into its place, and its page's material
    spill = []
    for o in objs:
        me = o.data
        uv = me.uv_layers.active.data
        page_of = {}
        for pl in me.polygons:
            m = me.materials[pl.material_index]
            if m not in mats:
                continue
            if m in swatch:
                pi, sx, sy = swatch[m]
                pw, ph = sizes[pi]
                for li in pl.loop_indices:
                    uv[li].uv = ((sx + SW / 2) / pw, (sy + SW / 2) / ph)
                page_of[pl.index] = pi
                continue
            img = _mat_picture(m)[0]
            pi, x0, y0, w_, h_ = place[img]
            pw, ph = sizes[pi]
            us = [uv[li].uv[0] for li in pl.loop_indices]
            vs = [uv[li].uv[1] for li in pl.loop_indices]
            ku = math.floor(min(us) + _REP_EPS) if tiled[img] else 0
            kv = math.floor(min(vs) + _REP_EPS) if tiled[img] else 0
            if max(us) - ku > 1 + 1e-3 or max(vs) - kv > 1 + 1e-3 or min(us) - ku < -1e-3 or min(vs) - kv < -1e-3:
                spill.append((o.name, m.name, len(us), round(min(us), 3), round(max(us), 3), round(min(vs), 3), round(max(vs), 3)))
            for li in pl.loop_indices:
                uv[li].uv = ((x0 + (uv[li].uv[0] - ku) * w_) / pw, (y0 + (uv[li].uv[1] - kv) * h_) / ph)
            page_of[pl.index] = pi
        # (each merged as it would have been by its own material: the file's merges kept small, under optimize_glb.py's 1,500 triangles;
        # the game merges them all again, by page, as it loads)
        if not o.get("atlasFrom"):
            o["atlasFrom"] = "|".join(m.name for m in me.materials if m is not None)
        if not page_of:
            continue
        old = list(me.materials)
        slots = [m for m in old if m not in mats]
        used = sorted(set(page_of.values()))
        slot_of_page = {p: len(slots) + k for k, p in enumerate(used)}
        idx = [0] * len(me.polygons)
        me.polygons.foreach_get("material_index", idx)
        idx = [slot_of_page[page_of[i]] if i in page_of else slots.index(old[k]) for i, k in enumerate(idx)]
        me.materials.clear()
        for m in slots + [out[p] for p in used]:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", idx)
    for pi, (pw, ph) in enumerate(sizes):
        print("SLOT_PAGE", out[pi].name, f"{pw}x{ph}", len(pages[pi]), "cells")
    for img, (pi, x0, y0, w_, h_) in place.items():
        print("SLOT_CELL", out[pi].name, img.name, f"{img.size[0]}x{img.size[1]}", "at", x0, y0, "drawn", f"{w_}x{h_}",
              "tiled" if tiled[img] else "clamped", [m.name for m in pictures[img]])
    for m, (pi, x0, y0) in swatch.items():
        print("SLOT_SWATCH", out[pi].name, m.name, x0, y0, [round(c, 3) for c in colours[m]])
    for s in spill[:40]:
        print("SLOT_SPILL", name, *s)
    print("SLOT_ATLAS", name, len(objs), "pieces", len(pictures), "pictures", len(colours), "colours", len(out), "pages", cut, "faces cut",
          len(spill), "faces out of their places")
    if spill:
        raise RuntimeError(f"slot_atlas {name}: {len(spill)} faces out of their places (SLOT_SPILL above): they'd show the next one's picture")
    return out, cut


# =====================================================================
# The figures' sleeves (boss.py's owner and staff, folk.py's customers)
# =====================================================================

# (item 1692's sleeve, as the owner's was made (items 1699, 1700, 1706); item 1729: every figure's, the staff's and the customers' too, each
# its own length and cuff for what they wear)
SLEEVE_SHAPE = {"end": 0.115, "r0": 0.058, "r1": 0.06, "cuff": 0.07, "thick": 0.01, "deep": 0.035, "deep_r": 0.054, "tip": 30.0}
SLEEVE_TOP = {"back": 0.03, "up": 0.04, "under": 0.002}
# (item 1730, the owner's 「袖口內給些暗面處理」: the sleeve's inside, from the lip in to its end, takes the dark band at the top of the body's
# picture (inside the head, never seen there) from SLEEVE_IN's first to its last; the band painted lighter at the lip, darker in (sleeve_band,
# through the middle's shade), so it shades off down the inside as the picture's read along it (no ring more: 48 quads, 92 triangles);
# item 1719's one flat 0.75 read as the outside's white, no opening)
SLEEVE_IN = (0.976, 0.986, 0.996)
# (item 1740, the owner's 「然後其他角色也把袖口黑拿掉」: as item 1735 had the owner's, everyone's inside the cloth's back alone, 0.92 all
# the way in; the opening shown by the sleeve's shape and the light in it)
SLEEVE_SHADE = (0.92, 0.92, 0.92)
SLEEVE_BAND = 0.972
# (item 1739: the turned-up cuff's patch's width round (u) and height (v) in the body's picture, its middle the sleeve's `fold_uv`)
FOLD_PATCH = (0.06, 0.012)
# (the owner's (blender/boss.py) at his back in that band, u 0.5: the sleeves' insides take u 0.1..0.4 and 0.6..0.9 there, v 0.976..0.996)
BOSS_FOLD_UV = (0.5, 0.988)


def sleeve_band(img, v, shade=SLEEVE_SHADE):
    """the dark band the sleeves' insides take their picture from: from SLEEVE_BAND up, the cloth shaded from `shade`'s first at the lip
    to its last deep in (img (h, w, 3), v its rows' heights 0..1, the bottom first)"""
    k = np.interp(v, (SLEEVE_BAND, *SLEEVE_IN), (shade[0], *shade)).astype(np.float32)
    return np.where((v > SLEEVE_BAND)[..., None], img * k[..., None], img)


def sleeve(sd, T, W, rb, body_top, body_uv, u_side, shape=None, seg=8, body_seg=16):
    """one short sleeve from the shoulder at T toward the wrist at W (three's frame, Vectors), its side sd (-1 the figure's left, +x its
    right): its top ring lying on the body (rb its radius up it) 2 mm under its face, puffed out at the shoulder, an open cuff (the outside,
    a 1 cm lip, the inside back up it 3.5 cm, shut with a ladder). Its picture the body's own (body_uv: a point's place on it), the top ring
    there, the rest the body's at its side (u_side) as many pixels to the centimetre round it and down it as round and up the body, its
    inside SLEEVE_IN on the dark band; body_seg the body's sides (its corners at bearings 2 pi k / body_seg from +z toward +x: the top ring
    under its flat faces, not under the round through its corners, 7 mm out from a 12-sided one's middles). Returns the bmesh (Blender's
    frame) and its top ring's points (three's), for their normals the body's"""
    from mathutils import Vector
    s = {**SLEEVE_SHAPE, **(shape or {})}
    END, THICK, DEEP = s["end"], s["thick"], s["deep"]

    def B(q):
        return (q.x, -q.z, q.y)
    a = (W - T).normalized()
    e1 = a.cross(Vector((0, 0, 1))).normalized()
    e2 = a.cross(e1).normalized()
    # (three runs of rings, each its own vertices, so the cuff's edges are sharp: the outside (0), the lip (1), the inside (2))
    rows = [(0.0, s["r0"], 0), (0.05, s["r1"], 0), (END, s["cuff"], 0),
            (END, s["cuff"], 1), (END, s["cuff"] - THICK, 1),
            (END, s["cuff"] - THICK, 2), (END - DEEP, s["deep_r"] - THICK, 2)]
    if s.get("fold"):
        # (item 1735, the owner's own: its cuff turned up, as a cook rolls his sleeves: the last `fold` of it a band of the cloth standing
        # `fold_out` proud of the sleeve, a narrow step up to it (its own points: the crease a hard edge in the light), its foot the cuff
        # where it was (its round and the sleeve's length as they were: the sleeve to its top a little in); the lip and the inside as they
        # were. The ring at the shoulder's puff left out (5.8 cm round there, 6 by 5 cm down: all but straight) for the fold's band: still
        # 46 quads, 92 triangles)
        F, OUT = s["fold"], s["fold_out"]
        # (item 1739, the owner's 「袖口跟他上藍色，搭一下」: `fold_uv` (u, v) a patch of its own colour in the picture the turned-up band
        # and the lip take, round the patch's middle as round the sleeve, so the cuff's the colour painted there)
        rows = [(END - F, s["cuff"] - OUT - 0.001, 0),
                (END - F, s["cuff"] - OUT - 0.001, 3), (END - F + 0.002, s["cuff"] - 0.001, 3), (END, s["cuff"], 3),
                (END, s["cuff"], 1), (END, s["cuff"] - THICK, 1),
                (END, s["cuff"] - THICK, 2), (END - DEEP, s["deep_r"] - THICK, 2)]
    dirs = [e1 * math.cos(2 * math.pi * i / seg) + e2 * math.sin(2 * math.pi * i / seg) for i in range(seg)]
    tip_k = math.tan(math.radians(s["tip"]))
    pts = []
    for (d, r, _w) in rows:
        c = T + a * d
        tip = tip_k if d > END - DEEP - 1e-6 else 0.0
        pts.append([c + dirs[i] * r + a * (tip * r * math.sin(2 * math.pi * i / seg)) for i in range(seg)])
    # (its picture's rows down from its top, d 0, as the puffed ring there has it)
    ref = [T + dirs[i] * s["r0"] for i in range(seg)]
    top = []
    for i in range(seg):
        q = ref[i] - a * SLEEVE_TOP["back"] + Vector((-sd * 0.4, 1, 0)).normalized() * SLEEVE_TOP["up"] * max(0.0, dirs[i].y)
        h = math.hypot(q.x, q.z)
        ph = (math.atan2(q.x, q.z) % (2 * math.pi / body_seg)) - math.pi / body_seg
        on = rb(q.y) * math.cos(math.pi / body_seg) / math.cos(ph) - SLEEVE_TOP["under"]
        if h > on:
            q = Vector((q.x * on / h, q.y, q.z * on / h))
        top.append(q)
    pts.insert(0, top)
    rows.insert(0, (-SLEEVE_TOP["back"], 0.0, 0))
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = [[bm.verts.new(B(q)) for q in ring] for ring in pts]
    i_out = max(range(seg), key=lambda i: dirs[i].x * sd)
    back = 1 if dirs[(i_out + 1) % seg].z < 0 else -1
    r_side = rb(T.y - 0.03)
    span = (2 * math.pi * s["r1"]) / (2 * math.pi * r_side)
    inside = [j for j, r in enumerate(rows) if r[2] == 2]

    def turn_of(ii):
        return ((ii - i_out) / seg + 0.5) % 1.0 - 0.5

    def uv_of(ii, jj, t):
        i = ii % seg
        if jj == 0:
            return body_uv(pts[0][i])
        u = u_side + sd * back * t * span
        if rows[jj][2] == 2:
            return (u, SLEEVE_IN[0] if jj == inside[0] else SLEEVE_IN[-1])
        if s.get("fold_uv") and rows[jj][2] in (1, 3):
            return (s["fold_uv"][0] + t * FOLD_PATCH[0], s["fold_uv"][1])
        down = rows[jj][0] + (THICK if rows[jj][2] == 1 and rows[jj - 1][2] == 1 else 0.0)
        return (u, (ref[i].y - down) / body_top)
    bands, caps = [], []
    for j in range(len(rings) - 1):
        if rows[j][2] != rows[j + 1][2]:
            continue
        for i in range(seg):
            k = (i + 1) % seg
            f = bm.faces.new((rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]))
            ts = [turn_of(i), turn_of(i + 1)]
            if ts[1] < ts[0]:
                ts[1] += 1.0
            for lp, (ii, jj, t) in zip(f.loops, ((i, j, ts[0]), (i + 1, j, ts[1]), (i + 1, j + 1, ts[1]), (i, j + 1, ts[0]))):
                lp[uvl].uv = uv_of(ii, jj, t)
            bands.append((f, j))
    for ring, j in ((rings[0][::-1], 0), (rings[-1], len(rings) - 1)):
        for f in ladder_fill(bm, ring):
            for lp in f.loops:
                lp[uvl].uv = uv_of(rings[j].index(lp.vert), j, turn_of(rings[j].index(lp.vert)))
            caps.append((f, j))

    # (each face turned the way it's seen from: the outside out from the tube's line, the lip out of the cuff, the inside in to the line,
    # the top end in to the body, the inside's end out of the cuff)
    def want(f, j, cap):
        q = f.calc_center_median()
        q3 = Vector((q.x, q.z, -q.y))
        dd = (q3 - T).dot(a)
        off = q3 - (T + a * dd)
        if cap:
            return -a if j == 0 else a
        return {0: off, 1: a, 2: -off, 3: off}[rows[j][2]]
    for f, j in bands + [(f, j) for f, j in caps]:
        w = want(f, j, (f, j) in caps)
        if f.normal.dot(Vector(B(w))) < 0:
            f.normal_flip()
    return bm, top


# =====================================================================
# Hair (item 1734, the owner's 「模型頭髮的細節都需要提高，目前都太死板，然後老闆應該是微捲髮」)
# =====================================================================

def hair_picture(w, h, locks=32, wave=0.0, waves=10, seed=5, sheen=0.68, scatter=1.0, uv=None):
    """hair as locks laid side by side round the head (u round it, v up it, the bottom row first): each lock rounded (lighter down its
    middle, a soft groove where it meets the next), fine strands down it, a broken band of sheen across the locks at `sheen` of the way up;
    `wave` (of a lock's width) bends each lock from side to side `waves` times up the picture (a little curl), each lock's wave its own way
    by `scatter` (1: any; less, nearer its neighbours', so they wave together); each lock its own width and phase. Returns its shade (h, w:
    about 0.7 to 1.15, to multiply the hair's colour by) and its height (h, w: 0..1, for its normals).
    `uv` (item 1760): the same picture taken at these points of it (two arrays of one shape, u and v) instead of over a grid w by h"""
    rng = np.random.default_rng(seed)
    if uv is not None:
        u, v = uv
    else:
        u = np.tile((np.arange(w) + 0.5) / w, (h, 1))
        v = np.tile(((np.arange(h) + 0.5) / h)[:, None], (1, w))
    ph = rng.random(locks + 1) * 2 * np.pi
    k0 = np.floor(u * locks).astype(int) % locks
    uu = u * locks + wave * np.sin(v * 2 * np.pi * waves + ph[k0] * scatter)
    k = np.floor(uu).astype(int) % locks
    f = uu - np.floor(uu)
    # (each lock's own fullness and where its sheen falls)
    full = 0.75 + 0.5 * rng.random(locks)
    lift = (rng.random(locks) - 0.5) * 0.08
    prof = np.sin(np.pi * f) ** 0.7 * full[k]
    # (the strands: a few fine lines across each lock, fixed in it as it waves)
    st = np.zeros_like(u)
    for n, a in ((7, 0.5), (13, 0.3), (23, 0.2)):
        st += a * np.sin(2 * np.pi * (uu * n) + ph[(k + n) % (locks + 1)] * n)
    st = st / 1.0
    sh = np.exp(-((v - sheen - lift[k]) / 0.045) ** 2) * np.clip(prof, 0, 1) * (0.6 + 0.4 * np.sin(2 * np.pi * uu * 3 + ph[k]) ** 2)
    # (item 1784, the owner's 「老闆的貼圖有點不協調」 (his 「髮絲不順」 before it): the grooves between the locks a quarter darker than their
    # middles (they were two fifths, dark strokes), the strands down them half as strong, the locks' relief gentler)
    shade = 0.74 + 0.22 * np.clip(prof, 0, 1.2) + 0.03 * st + 0.16 * sh
    height = np.clip(0.6 * np.clip(prof, 0, 1) + 0.06 * st + 0.2, 0, 1)
    return shade.astype(np.float32), height.astype(np.float32)


def normals_of(height, k=4.0):
    """a tangent-space normal map (h, w, 3, 0..1) from a height (h, w; the bottom row first, as the pictures here are)"""
    gy, gx = np.gradient(height)
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(height)
    n = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / n * 0.5 + 0.5, ny / n * 0.5 + 0.5, nz / n * 0.5 + 0.5], axis=-1).astype(np.float32)


def scallop(o, centre, drop=0.008, out=0.0, every=2, keep_y=None):
    """a hair shell's open edges cut into locks: going round each edge, every `every`th point left where it is and the rest moved `drop`
    further down the head (round it from `centre`, Blender's frame) and `out` off it, so its edge comes to a row of lock tips; nothing added
    (its faces as they were). `keep_y`: points over that height (Blender's z) left alone (an edge under a cap, a band)"""
    from mathutils import Vector
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    edge = [e for e in bm.edges if e.is_boundary]
    seen, moved = set(), 0
    for e0 in edge:
        if e0 in seen:
            continue
        # (walk the loop this edge is on)
        loop, e, v = [], e0, e0.verts[0]
        while e is not None and e not in seen:
            seen.add(e)
            loop.append(v)
            v = e.other_vert(v)
            nxt = [x for x in v.link_edges if x.is_boundary and x not in seen]
            e = nxt[0] if nxt else None
        for i, vv in enumerate(loop):
            if i % every == 0:
                continue
            p = o.matrix_world @ vv.co
            if keep_y is not None and p.z > keep_y:
                continue
            d = p - centre
            r = d.length
            # (down the head: along its surface, away from its crown)
            down = (Vector((0, 0, -1)) - d.normalized() * (-d.normalized().z)).normalized()
            q = centre + (d + down * drop).normalized() * (r + out)
            vv.co = o.matrix_world.inverted() @ q
            moved += 1
    bm.to_mesh(o.data)
    bm.free()
    return moved
