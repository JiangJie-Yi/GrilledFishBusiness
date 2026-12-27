# The treasure chest's things (item 1979, the owner's 「這邊要叫藏寶箱…請參考Diablo的道具格式…老闆可能會隨機獲得或是有客人、好友贈與的一些小道具」):
# each built as it is in the hand (the daruma, the abacus, a fishing float, a bear carved with a salmon in its mouth ...), lit and rendered on
# nothing, as many squares wide and high as it takes in the chest; and once more for where its edges are, for the ink line round it
# (scripts/treasure-art.mjs pack). What's written and painted on them is that script's too (`decals`).
#   blender -b -t 4 --factory-startup --python blender/treasures.py -- <project> [ids ...]
import math
import os
import sys
import zlib

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

ARGV = sys.argv[sys.argv.index("--") + 1:]
ROOT, ONLY = ARGV[0], ARGV[1:]
ART = os.path.join(ROOT, "shots", "treasure-art")
OUT = os.path.join(ROOT, "blender", "treasures")
MODELS = os.path.join(ROOT, "public", "models")
os.makedirs(OUT, exist_ok=True)
CELL = 256
TAU = 2 * math.pi


def rng(name):
    return np.random.default_rng(zlib.crc32(name.encode()))


# =====================================================================
# Materials
# =====================================================================
def lin(h):
    if not isinstance(h, str):
        return tuple(h)[:3]
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def picture(name, data=False):
    img = bpy.data.images.load(os.path.join(ART, name + ".png"), check_existing=True)
    if data:
        img.colorspace_settings.name = "Non-Color"
    return img


def mat(colour="#888888", rough=0.6, metal=0.0, img=None, bump=None, bump_k=0.4, bump_d=0.02, coat=0.0, sheen=0.0, grain=None, noise=0.0, noise_s=40.0,
        emit=None, sss=0.0, mask=None, points=False, wave=None):
    """a surface: its colour (or its picture `img`, by its uv), how rough, whether metal; relief from a grey picture (`bump`) or a fine noise; `grain`
    (light, dark, how fine) wood; `mask` (picture, colour, roughness) lacquer in a carving"""
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    nt, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(colour), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.12
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Subsurface Weight"].default_value = sss
    new, link = nt.nodes.new, nt.links.new
    col = None
    if points:
        n = new("ShaderNodeVertexColor")
        n.layer_name = "col"
        col = n.outputs["Color"]
    if img:
        t = new("ShaderNodeTexImage")
        t.image = picture(img) if isinstance(img, str) else img
        t.extension = "EXTEND"
        col = t.outputs["Color"]
    if grain:
        light, dark, fine = grain[:3]
        tc = new("ShaderNodeTexCoord")
        mp = new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = grain[3] if len(grain) > 3 else (fine, fine, fine * 0.07)
        ns = new("ShaderNodeTexNoise")
        ns.inputs["Scale"].default_value = 3.0
        ns.inputs["Detail"].default_value = 5
        ns.inputs["Distortion"].default_value = 0.6
        rp = new("ShaderNodeValToRGB")
        rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = 0.36, 0.66
        rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (*lin(dark), 1), (*lin(light), 1)
        link(tc.outputs["Object"], mp.inputs["Vector"])
        link(mp.outputs["Vector"], ns.inputs["Vector"])
        link(ns.outputs["Fac"], rp.inputs["Fac"])
        if col is None:
            col = rp.outputs["Color"]
        else:
            mx = new("ShaderNodeMix")
            mx.data_type, mx.blend_type = "RGBA", "MULTIPLY"
            mx.inputs["Factor"].default_value = 1
            link(col, mx.inputs["A"])
            link(rp.outputs["Color"], mx.inputs["B"])
            col = mx.outputs["Result"]
    if mask:
        pic, mc, mr = mask
        t = new("ShaderNodeTexImage")
        t.image = picture(pic, True)
        t.extension = "EXTEND"
        mx = new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.inputs["A"].default_value = (*lin(mc), 1)
        link(t.outputs["Color"], mx.inputs["Factor"])
        if col is None:
            mx.inputs["B"].default_value = (*lin(colour), 1)
        else:
            link(col, mx.inputs["B"])
        col = mx.outputs["Result"]
        r = new("ShaderNodeMapRange")
        r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = mr, rough
        link(t.outputs["Color"], r.inputs["Value"])
        link(r.outputs["Result"], b.inputs["Roughness"])
    if col is not None:
        link(col, b.inputs["Base Color"])
    if emit:
        k = emit if isinstance(emit, (int, float)) else emit[1]
        if col is not None and isinstance(emit, (int, float)):
            link(col, b.inputs["Emission Color"])
        else:
            b.inputs["Emission Color"].default_value = (*lin(colour if isinstance(emit, (int, float)) else emit[0]), 1)
        b.inputs["Emission Strength"].default_value = k
    up = None
    if bump:
        t = new("ShaderNodeTexImage")
        t.image = picture(bump, True)
        t.extension = "EXTEND"
        up = t.outputs["Color"]
    if noise:
        tc = new("ShaderNodeTexCoord")
        ns = new("ShaderNodeTexNoise")
        ns.inputs["Scale"].default_value = noise_s
        ns.inputs["Detail"].default_value = 4
        link(tc.outputs["Object"], ns.inputs["Vector"])
        if up is None:
            up, bump_k = ns.outputs["Fac"], noise
        else:
            ad = new("ShaderNodeMath")
            ad.operation = "MULTIPLY_ADD"
            ad.inputs[1].default_value = noise
            link(ns.outputs["Fac"], ad.inputs[0])
            link(up, ad.inputs[2])
            up = ad.outputs["Value"]
    if up is not None:
        bn = new("ShaderNodeBump")
        bn.inputs["Strength"].default_value = bump_k
        bn.inputs["Distance"].default_value = bump_d
        link(up, bn.inputs["Height"])
        link(bn.outputs["Normal"], b.inputs["Normal"])
    return m


def glass(colour="#d8f0f4", see=0.86, decal=None, rough=0.02, edge=0.55):
    """thin glass: seen through (its film's too), its edges and what it mirrors kept; `decal` a picture with its own alpha painted on it"""
    m = bpy.data.materials.new("glass")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    new, link = nt.nodes.new, nt.links.new
    out, tr, gl, mx, lw = (new(x) for x in ("ShaderNodeOutputMaterial", "ShaderNodeBsdfTransparent", "ShaderNodeBsdfPrincipled", "ShaderNodeMixShader", "ShaderNodeLayerWeight"))
    tr.inputs["Color"].default_value = (*lin(colour), 1)
    gl.inputs["Base Color"].default_value = (*lin(colour), 1)
    gl.inputs["Roughness"].default_value = rough
    gl.inputs["Coat Weight"].default_value = 1
    lw.inputs["Blend"].default_value = 0.35
    mr = new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = 1 - see, edge
    link(lw.outputs["Facing"], mr.inputs["Value"])
    fac = mr.outputs["Result"]
    if decal:
        t = new("ShaderNodeTexImage")
        t.image = picture(decal)
        t.extension = "CLIP"
        c = new("ShaderNodeMix")
        c.data_type = "RGBA"
        c.inputs["A"].default_value = (*lin(colour), 1)
        link(t.outputs["Alpha"], c.inputs["Factor"])
        link(t.outputs["Color"], c.inputs["B"])
        link(c.outputs["Result"], gl.inputs["Base Color"])
        a = new("ShaderNodeMath")
        a.operation = "MAXIMUM"
        k = new("ShaderNodeMath")
        k.operation = "MULTIPLY"
        k.inputs[1].default_value = 0.95
        link(t.outputs["Alpha"], k.inputs[0])
        link(fac, a.inputs[0])
        link(k.outputs["Value"], a.inputs[1])
        fac = a.outputs["Value"]
    link(fac, mx.inputs["Fac"])
    link(tr.outputs[0], mx.inputs[1])
    link(gl.outputs[0], mx.inputs[2])
    link(mx.outputs[0], out.inputs["Surface"])
    return m


# =====================================================================
# Shapes (x across, z up, the camera from -y; in centimetres or so: each is brought to its size as it's framed)
# =====================================================================
def add(name, me):
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def mesh(name, verts, faces, m, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    me.materials.append(m)
    me.validate()
    if smooth:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(38 if smooth is True else smooth))
    return add(name, me)


def front_uv(o, x0, x1, z0, z1, axes=(0, 2)):
    """its picture put on it from the front (or along other axes): x from x0 to x1 across it, z from z0 to z1 up it"""
    me = o.data
    uv = me.uv_layers.new(name="uv") if not me.uv_layers else me.uv_layers.active
    a, b = axes
    for lp in me.loops:
        c = me.vertices[lp.vertex_index].co
        uv.data[lp.index].uv = ((c[a] - x0) / (x1 - x0), (c[b] - z0) / (z1 - z0))
    return o


def curve(pts, n=60):
    """a smooth line through a few points (a spline, passing through each of them)"""
    p = np.array(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for k in np.linspace(0, len(pts) - 1, n):
        i = min(int(k), len(pts) - 2)
        t = k - i
        a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
        out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)))
    return out


def lathe(name, prof, m, seg=72, smooth=42, at=(0, 0, 0), caps=True):
    vs, fs = [], []
    for r, z in prof:
        for k in range(seg):
            a = TAU * k / seg
            vs.append((at[0] + r * math.sin(a), at[1] - r * math.cos(a), at[2] + z))
    n = len(prof)
    for i in range(n - 1):
        for k in range(seg):
            k2 = (k + 1) % seg
            fs.append((i * seg + k, i * seg + k2, (i + 1) * seg + k2, (i + 1) * seg + k))
    for i, flip in ((0, True), (n - 1, False)):
        if caps and prof[i][0] > 1e-5:
            ring = [i * seg + k for k in range(seg)]
            fs.append(ring[::-1] if flip else ring)
    return mesh(name, vs, fs, m, smooth)


def box(name, sx, sy, sz, m, bevel=0.0, at=(0, 0, 0), seg=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx + at[0], v.co.y * sy + at[1], v.co.z * sz + at[2]))
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(35))
    return add(name, me)


def slab(name, pts, thick, m, bevel=0.0, y=0.0, seg=3):
    """a flat piece cut to an outline (x, z), `thick` from its face at -y back"""
    bm = bmesh.new()
    f = [bm.verts.new((p[0], y - thick / 2, p[1])) for p in pts]
    b = [bm.verts.new((p[0], y + thick / 2, p[1])) for p in pts]
    n = len(pts)
    bm.faces.new(f)
    bm.faces.new(b[::-1])
    for i in range(n):
        bm.faces.new((f[i], b[i], b[(i + 1) % n], f[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        rim = [e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6]
        bmesh.ops.bevel(bm, geom=rim, offset=bevel, segments=seg, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(35))
    return add(name, me)


def tube(name, pts, r, m, shut=False, res=10, smooth=True, taper=None):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", r, 3, True
    c.resolution_u = res
    s = c.splines.new("NURBS" if smooth else "POLY")
    s.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        s.points[i].co = (*p, 1)
        s.points[i].radius = taper(i / max(1, len(pts) - 1)) if taper else 1
    s.use_cyclic_u = shut
    if smooth:
        s.use_endpoint_u, s.order_u = not shut, 4
    c.materials.append(m)
    return add(name, c)


def ball(name, r, at, m, scale=(1, 1, 1), seg=48, rot=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    M = Matrix.Translation(at) @ (Euler(rot).to_matrix().to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*scale, 1))
    bm.transform(M)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    me.shade_smooth()
    return add(name, me)


def pillow(name, outline, puff, m, n=64, back=True):
    """a soft bag: a grid over its outline (`outline(u, v)` for u, v -1 to 1: x, z), swelled out by `puff(u, v)` toward the camera, and back"""
    vs, fs, W = [], [], n + 1
    for side in ((-1, 1) if back else (-1,)):
        o = len(vs)
        for j in range(W):
            for i in range(W):
                u, v = 2 * i / n - 1, 2 * j / n - 1
                x, z = outline(u, v)
                vs.append((x, side * puff(u, v), z))
        for j in range(n):
            for i in range(n):
                q = [o + j * W + i, o + j * W + i + 1, o + (j + 1) * W + i + 1, o + (j + 1) * W + i]
                fs.append(q if side < 0 else q[::-1])
    return mesh(name, vs, fs, m, 60)


def join(objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    return bpy.context.view_layer.objects.active


# =====================================================================
# Light and camera
# =====================================================================
def studio():
    """a room of its own round it: a big soft window up on the left, a warm lantern low on the right, a dark floor (what metal and glass mirror)"""
    w, h = 512, 256
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    az, el = (xx / w * 360 - 180), (yy / h * 180 - 90)      # (Blender's world: row 0 at the bottom; 0 azimuth toward -y with the turn below)
    up = np.clip((el + 20) / 90, 0, 1)
    img = np.ones((h, w, 4), np.float32)
    base = np.stack([0.30 + 0.36 * up, 0.27 + 0.36 * up, 0.24 + 0.38 * up], -1)
    base[el < -8] *= 0.45

    def soft(a0, a1, e0, e1, c, f=7.0):
        k = np.clip((az - a0) / f, 0, 1) * np.clip((a1 - az) / f, 0, 1) * np.clip((el - e0) / f, 0, 1) * np.clip((e1 - el) / f, 0, 1)
        return k[..., None] * np.array(c, np.float32)[None, None, :]
    base = base + soft(-78, -22, 18, 66, (5.2, 5.0, 4.6)) + soft(58, 96, -6, 40, (2.6, 1.7, 0.9)) + soft(-10, 26, 72, 88, (2.2, 2.2, 2.1)) + soft(-150, -120, 0, 50, (1.2, 1.3, 1.5))
    img[..., :3] = base
    im = bpy.data.images.new("studio", w, h, float_buffer=True)
    im.pixels.foreach_set(img.reshape(-1))
    wd = bpy.data.worlds.new("w")
    bpy.context.scene.world = wd
    wd.use_nodes = True
    nt = wd.node_tree
    e = nt.nodes.new("ShaderNodeTexEnvironment")
    e.image = im
    tc, mp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(-90))
    nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], e.inputs["Vector"])
    nt.links.new(e.outputs["Color"], nt.nodes["Background"].inputs[0])
    nt.nodes["Background"].inputs[1].default_value = 0.78
    for el_, az_, power, ang in ((50, -36, 2.3, 5), (16, 118, 1.3, 8)):
        s = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
        bpy.context.collection.objects.link(s)
        s.data.energy, s.data.angle = power, math.radians(ang)
        s.data.color = (1, 0.95, 0.87) if az_ < 0 else (1, 0.74, 0.46)
        s.rotation_euler = Euler((math.radians(90 - el_), 0, math.radians(az_)))


def shoot(name, w, h, yaw=16, pitch=12, roll=0, fill=0.93, samples=80):
    """`name` as `w` by `h` squares: seen from `yaw` round and `pitch` up, turned `roll` in the picture, as big as its squares take"""
    sc = bpy.context.scene
    studio()
    bpy.context.view_layer.update()
    y, p = math.radians(yaw), math.radians(pitch)
    d = Vector((math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p)))
    q = (-d).to_track_quat("-Z", "Y").to_matrix() @ Matrix.Rotation(math.radians(roll), 3, "Z")
    inv = q.inverted()
    dg = bpy.context.evaluated_depsgraph_get()
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for o in list(bpy.data.objects):
        if o.type not in ("MESH", "CURVE") or o.hide_render:
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        a = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get("co", a)
        a = a.reshape(-1, 3)
        M = np.array(inv.to_4x4() @ o.matrix_world)
        a = a @ M[:3, :3].T + M[:3, 3]
        if len(a):
            lo = Vector(np.minimum(lo, a.min(0)))
            hi = Vector(np.maximum(hi, a.max(0)))
        ev.to_mesh_clear()
    size = max((hi.x - lo.x) / (w * fill), (hi.y - lo.y) / (h * fill))      # one square's width in the world
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = size * max(w, h)
    mid = (lo + hi) / 2
    cam.matrix_world = q.to_4x4()
    cam.location = q @ Vector((mid.x, mid.y, hi.z + 10 * size))
    cam.data.clip_start, cam.data.clip_end = 0.01 * size, (hi.z - lo.z) + 60 * size
    sc.camera = cam
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.transparent_max_bounces = 16
    sc.render.resolution_x, sc.render.resolution_y = CELL * w, CELL * h
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.image_settings.file_format = "WEBP"
    sc.render.image_settings.quality = 94
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.filepath = os.path.join(OUT, f"{name}.webp")
    bpy.ops.render.render(write_still=True)
    # (which way every point faces and how far off it is, as colours: where they jump, there's an edge to ink)
    em = bpy.data.materials.new("line")
    em.use_nodes = True
    nt = em.node_tree
    nt.nodes.clear()
    new, link = nt.nodes.new, nt.links.new
    geo, vt, mad, cd, mr, sp, cb, e, o = (new(x) for x in ("ShaderNodeNewGeometry", "ShaderNodeVectorTransform", "ShaderNodeVectorMath", "ShaderNodeCameraData", "ShaderNodeMapRange",
                                                           "ShaderNodeSeparateXYZ", "ShaderNodeCombineXYZ", "ShaderNodeEmission", "ShaderNodeOutputMaterial"))
    vt.vector_type, vt.convert_from, vt.convert_to = "NORMAL", "WORLD", "CAMERA"
    mad.operation = "MULTIPLY_ADD"
    mad.inputs[1].default_value = mad.inputs[2].default_value = (0.5, 0.5, 0.5)
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = 10 * size, 10 * size + (hi.z - lo.z)
    link(geo.outputs["Normal"], vt.inputs[0])
    link(vt.outputs[0], mad.inputs[0])
    link(mad.outputs[0], sp.inputs[0])
    link(cd.outputs["View Z Depth"], mr.inputs["Value"])
    link(sp.outputs["X"], cb.inputs["X"])
    link(sp.outputs["Y"], cb.inputs["Y"])
    link(mr.outputs["Result"], cb.inputs["Z"])
    link(cb.outputs[0], e.inputs["Color"])
    link(e.outputs[0], o.inputs["Surface"])
    sc.view_layers[0].material_override = em
    sc.view_settings.view_transform = "Raw"
    sc.cycles.samples = 12
    sc.cycles.use_denoising = False
    sc.render.image_settings.quality = 100
    sc.render.filepath = os.path.join(OUT, f"{name}-line.webp")
    bpy.ops.render.render(write_still=True)
    sc.view_layers[0].material_override = None
    print("SHOT", name, w, h)


# =====================================================================
# Each thing
# =====================================================================
GOLD, BRASS, STEEL = dict(colour="#f0b93a", rough=0.27, metal=1), dict(colour="#d6a24a", rough=0.3, metal=1), dict(colour="#c9ccd0", rough=0.2, metal=1)


def cord(name, pts, r, colour, shut=False, **kw):
    """a twisted cord: two strands round one another"""
    m = mat(colour, 0.75, noise=0.25, noise_s=60)
    return tube(name, pts, r, m, shut, **kw)


def koban():
    n = 96
    pts = [(2.0 * math.copysign(abs(math.sin(TAU * k / n)) ** 0.93, math.sin(TAU * k / n)), 3.7 * math.copysign(abs(math.cos(TAU * k / n)) ** 0.93, math.cos(TAU * k / n))) for k in range(n)]
    o = slab("koban", pts, 0.34, mat("#f3b62c", 0.3, 1, bump="koban_h", bump_k=1.0, bump_d=0.085, noise=0.08, noise_s=7), 0.1)
    front_uv(o, -2.03, 2.03, -3.74, 3.74)
    shoot("koban", 1, 2, 14, 8, roll=-7)


def omamori():
    def outline(u, v):
        # (its top corners cut in: a bag gathered at its mouth)
        k = max(0.0, (v - 0.62) / 0.38)
        return 2.15 * u * (1 - 0.42 * k ** 1.15), 3.1 * v
    def puff(u, v):
        return 0.05 + 0.5 * (1 - abs(u) ** 3.2) ** 0.7 * (1 - abs(v) ** 4) ** 0.6 + 0.02 * math.sin(u * 9 + v * 2) * (v > 0.5)
    o = pillow("bag", outline, puff, mat(img="omamori", rough=0.52, sheen=0.6, noise=0.12, noise_s=70, bump_d=0.02))
    front_uv(o, -2.15, 2.15, -3.1, 3.1)
    white = "#f5ecd6"
    # (its cord: a loop to hang it by, tied in a double knot at its mouth, two tails)
    z = 2.5
    for s in (-1, 1):
        cord("loop", [(0, -0.42, z), (0.3 * s, -0.42, z + 0.8), (0.95 * s, -0.25, z + 2.1), (0.7 * s, -0.12, z + 3.2), (0, -0.1, z + 3.5)], 0.105, white)
        cord("ear", [(0, -0.5, z), (0.7 * s, -0.62, z + 0.42), (1.3 * s, -0.66, z + 0.2), (1.25 * s, -0.66, z - 0.36), (0.55 * s, -0.6, z - 0.24), (0, -0.55, z)], 0.1, white)
        cord("tail", [(0.05 * s, -0.56, z - 0.05), (0.2 * s, -0.66, z - 0.6), (0.5 * s, -0.66, z - 1.3), (0.42 * s, -0.64, z - 2.05)], 0.095, white)
        lathe("tassel", [(0.0, 0.0), (0.13, -0.02), (0.15, -0.3), (0.2, -0.62), (0.0, -0.62)], mat(white, 0.9, noise=0.5, noise_s=30), 24, at=(0.42 * s, -0.64, z - 2.0))
    ball("knot", 0.3, (0, -0.58, z), mat(white, 0.8, noise=0.3, noise_s=50), (1.25, 0.8, 0.95))
    shoot("omamori", 1, 2, 13, 8, roll=4, fill=0.95)


def ooiri():
    def outline(u, v):
        return 1.72 * u, 3.2 * v
    def puff(u, v):
        # (a coin in its foot)
        r = math.hypot((1.72 * u - 0.35) / 1.0, (3.2 * v + 1.55) / 1.0)
        return 0.03 + 0.12 * (1 - u ** 6) * (1 - v ** 8) + 0.1 * (1 / (1 + math.exp((r - 0.86) * 16))) - 0.075 * (1 / (1 + math.exp((r - 0.2) * 26)))
    o = pillow("bag", outline, puff, mat(img="ooiri", rough=0.62, noise=0.1, noise_s=50, bump_d=0.02), 96)
    front_uv(o, -1.72, 1.72, -3.2, 3.2)
    # (its flap turned over at the top, gold inside; a coin slid out of it)
    m = mat("#d8ae52", 0.45, 0.55)
    mesh("flap", [(-1.73, -0.1, 3.17), (1.73, -0.1, 3.17), (1.5, -0.19, 2.52), (-1.5, -0.19, 2.52), (-1.73, 0.06, 3.23), (1.73, 0.06, 3.23)], [(3, 2, 1, 0), (0, 1, 5, 4)], mat("#a81512", 0.6))
    ring = [(0.25, 0.0), (0.27, 0.07), (0.72, 0.07), (0.78, 0.1), (0.92, 0.1), (0.95, 0.05), (0.95, -0.05), (0.92, -0.1), (0.78, -0.1), (0.72, -0.07), (0.27, -0.07), (0.25, 0.0)]
    c = lathe("coin", ring, mat(**{**BRASS, "colour": "#e2ac3e"}, noise=0.1, noise_s=9), 64, 14, caps=False)
    c.rotation_euler = Euler((math.radians(90 - 16), 0, math.radians(-10)))
    c.location = (1.05, -0.5, -2.7)
    shoot("ooiri", 1, 2, 12, 7, roll=-6, fill=0.93)


def daruma():
    prof = [(0.0, -2.75), (1.5, -2.74), (2.05, -2.6), (2.5, -2.15), (2.86, -1.4), (3.0, -0.5), (2.96, 0.4), (2.74, 1.25), (2.32, 2.0), (1.7, 2.56), (0.95, 2.88), (0.0, 2.98)]
    o = lathe("body", [(max(0.0, r), z) for r, z in curve(prof, 72)], mat(img="daruma", rough=0.42, coat=0.35, noise=0.06, noise_s=9, bump_d=0.05), 96, 60)
    front_uv(o, -3.05, 3.05, -2.85, 3.15)
    shoot("daruma", 2, 2, 10, 6, fill=0.93)


def hundred():
    pts = [(-1.55, -3.2), (1.55, -3.2), (1.55, 2.3), (0.8, 3.2), (-0.8, 3.2), (-1.55, 2.3)]
    o = slab("tag", pts, 0.42, mat(img="hundred", rough=0.55, grain=("#e2b578", "#bf8646", 1.6, (1.8, 1.8, 0.12)), noise=0.08, noise_s=30, bump_d=0.02), 0.06)
    front_uv(o, -1.55, 1.55, -3.2, 2.98)
    lathe("hole", [(0.0, 0.0), (0.22, 0.0), (0.24, 0.02)], mat("#1a100a", 0.9), 32).matrix_world = Matrix.Translation((0, -0.225, 2.62)) @ Matrix.Rotation(math.radians(90), 4, "X")
    red = "#c3271f"
    for s in (-1, 1):
        cord("cord", [(0, -0.3, 2.6), (0.12 * s, -0.42, 2.95), (0.5 * s, -0.3, 3.6), (0.42 * s, -0.16, 4.25), (0, -0.12, 4.45)], 0.09, red)
        cord("tail", [(0.0, -0.34, 2.62), (0.22 * s, -0.5, 2.2), (0.36 * s, -0.42, 1.6)], 0.08, red)
    ball("knot", 0.2, (0, -0.38, 2.68), mat(red, 0.75, noise=0.3, noise_s=50), (1.2, 0.8, 0.9))
    shoot("hundred", 1, 2, 18, 9, roll=5)


def thousand():
    ribs = 15
    pr = []
    for i in range(ribs * 6 + 1):
        t = i / (ribs * 6)
        r = 1.35 + 1.65 * math.sin(math.pi * (0.1 + 0.8 * t)) ** 0.62
        pr.append((r + 0.05 * abs(math.sin(math.pi * t * ribs)) ** 0.6, -2.55 + 5.1 * t))
    o = lathe("paper", pr, mat(img="thousand", rough=0.75, emit=0.42, sss=0.0), 96, 80)
    front_uv(o, -3.0, 3.0, -2.62, 2.62)
    blk = mat("#1c1512", 0.35, coat=0.5)
    for z, s in ((-2.55, -1), (2.55, 1)):
        lathe("ring", [(1.5, z), (2.0, z), (2.04, z + 0.06 * s), (2.04, z + 0.52 * s), (1.98, z + 0.58 * s), (1.5, z + 0.58 * s), (1.5, z)], blk, 72)
    tube("bail", [(-1.98, 0, 2.95), (-1.98, 0, 3.5), (-1.2, 0, 4.0), (0, 0, 4.12), (1.2, 0, 4.0), (1.98, 0, 3.5), (1.98, 0, 2.95)], 0.07, blk)
    red = mat("#c3271f", 0.85, noise=0.5, noise_s=26)
    ball("bead", 0.24, (0, 0, -3.35), mat(**GOLD))
    lathe("tassel", [(0.0, 0.0), (0.16, 0.0), (0.24, -0.3), (0.34, -1.05), (0.0, -1.05)], red, 32, at=(0, 0, -3.5))
    shoot("thousand", 2, 2, 14, 7, fill=0.95)


def soroban():
    W, H = 9.6, 4.6
    wood = mat("#4a2413", 0.34, coat=0.4, grain=("#6b3a20", "#3a1a0d", 1.2, (0.35, 1.6, 1.6)))
    for z in (-H / 2 + 0.28, H / 2 - 0.28):
        box("rail", W - 1.0, 0.94, 0.56, wood, 0.06, (0, 0, z))
    for x in (-W / 2 + 0.26, W / 2 - 0.26):
        box("end", 0.52, 1.02, H, wood, 0.08, (x, 0, 0))
    beam = box("beam", W - 0.9, 0.7, 0.2, mat("#e9dcc0", 0.5), 0.04, (0, -0.12, 0.92))
    gold, rod = mat(**{**GOLD, "rough": 0.22}), mat("#8a5a30", 0.5)
    n = 11
    val = [0, 0, 3, 8, 6, 5, 0, 0, 1, 2, 0]
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.78
        tube("rod", [(x, 0, -H / 2 + 0.4), (x, 0, H / 2 - 0.4)], 0.06, rod, smooth=False)
        five, ones = val[i] >= 5, val[i] % 5
        zs = [1.3 if five else 1.6]
        for k in range(4):
            zs.append((0.58 - k * 0.46) if k < ones else (-1.78 + (3 - k) * 0.46))
        for z in zs:
            lathe("bead", [(0.07, -0.21), (0.13, -0.215), (0.36, -0.03), (0.36, 0.03), (0.13, 0.215), (0.07, 0.21)], gold, 32, 30, (x, 0, z))
    for i in (2, 5, 8):
        ball("dot", 0.05, ((i - (n - 1) / 2) * 0.78, -0.48, 0.92), mat("#1a1a1a"))
    shoot("soroban", 2, 1, -14, 14, roll=5, fill=0.95)


def stars():
    red, white = mat("#c3271f", 0.6, sheen=0.4, noise=0.18, noise_s=60), mat("#f4ead2", 0.6, sheen=0.4, noise=0.18, noise_s=60)
    # (its ribbon, two bands crossed over a bar, the medal hung from their fork)
    for s in (-1, 1):
        for k, (a, b, m) in enumerate(((-0.95, -0.42, red), (-0.42, 0.42, white), (0.42, 0.95, red))):
            top, foot = Vector((1.15 * s, 0, 3.6)), Vector((-0.12 * s, 0, 0.5))
            d = (foot - top).normalized()
            n = Vector((-d.z, 0, d.x)) * s
            y = -0.04 * (s > 0) - 0.02
            q = [top + n * a, top + n * b, foot + n * b * 0.62, foot + n * a * 0.62]
            mesh("band", [(p.x, y + 0.05 * math.sin(i), p.z) for i, p in enumerate(q)], [(0, 1, 2, 3)], m)
    box("bar", 4.4, 0.2, 0.3, mat(**GOLD), 0.06, (0, -0.05, 3.7))
    tube("hoop", [(0.42 * math.sin(a), 0.0, 0.42 + 0.42 * math.cos(a)) for a in np.linspace(0, TAU, 17)[:-1]], 0.09, mat(**GOLD), True)
    n = 96
    o = slab("medal", [(2.05 * math.sin(TAU * k / n), -1.95 + 2.05 * math.cos(TAU * k / n)) for k in range(n)], 0.36, mat("#ffc94a", 0.36, 0.86, bump="stars_h", bump_k=1.0, bump_d=0.15, noise=0.05, noise_s=6), 0.09, y=-0.05)
    front_uv(o, -2.05, 2.05, -4.0, 0.1)
    o.matrix_world = Matrix.Translation((0, 0, 0.1)) @ Matrix.Rotation(math.radians(-13), 4, "X") @ Matrix.Rotation(math.radians(-7), 4, "Z") @ Matrix.Translation((0, 0, -0.1))
    shoot("stars", 1, 2, 10, 6, roll=3, fill=0.95)


def choko():
    white = mat("#f7f6f0", 0.16, coat=0.6)
    blue = "#1d4fa3"
    pr = [(0.0, 0.05), (1.45, 0.05), (1.5, -0.1), (1.72, -0.1), (1.78, 0.12), (2.1, 0.9), (2.5, 2.2), (2.62, 3.0), (2.56, 3.06), (2.46, 3.0), (2.32, 2.2), (1.92, 1.0), (1.56, 0.42), (1.2, 0.3), (0.0, 0.3)]
    o = lathe("cup", pr, white, 96, 50)
    # (the two blue rings on its floor (蛇の目), the line round its lip, the shop's flame on its side)
    for r0, r1 in ((0.0, 0.42), (0.8, 1.2)):
        lathe("ring", [(max(r0, 0.001), 0.312), (r1, 0.312)], mat(blue, 0.15, coat=0.6), 72, caps=False)
    lathe("line", [(2.555, 2.42), (2.605, 2.7)], mat(blue, 0.15, coat=0.6), 96, caps=False)
    lathe("sake", [(0.001, 0.9), (1.86, 0.9)], glass("#fbf7e4", 0.9, edge=0.25), 72, caps=False)
    shoot("choko", 1, 1, 0, 47, fill=0.94)


def kokeshi():
    m = mat(img="kokeshi", rough=0.3, coat=0.6, grain=("#ffffff", "#e8cfa8", 1.0, (0.5, 0.5, 5)))
    body = [(0.0, -4.0), (1.35, -4.0), (1.45, -3.9), (1.36, -2.8), (1.2, -1.4), (1.16, -0.2), (1.28, 0.5), (0.95, 0.78), (0.6, 0.9), (0.0, 0.9)]
    o = lathe("body", body, m, 72, 50)
    front_uv(o, -1.48, 1.48, -4.08, 5.5)
    head = [(1.86 * math.sin(a), 2.2 - 1.62 * math.cos(a)) for a in np.linspace(0.32, math.pi, 40)]
    h = lathe("head", [(0.0, head[0][1])] + head[:-1] + [(0.0, 3.82)], m, 72, 60)
    # (her head on the picture's own head: hair to chin over its upper half)
    front_uv(h, -1.9, 1.9, 0.62 - (3.82 - 0.62) / (470 / 1040) * (1 - 470 / 1040), 3.82)
    shoot("kokeshi", 1, 2, 9, 6, roll=-4, fill=0.94)


def ledger():
    W, H, T = 5.2, 7.7, 1.7
    paper = mat("#efe2c2", 0.85)
    # (its leaves: a block with lines down its edge)
    o = box("leaves", W - 0.24, T - 0.2, H - 0.2, paper, 0.03)
    for i in range(16):
        y = -T / 2 + 0.16 + (T - 0.32) * i / 15
        box("leaf", W - 0.2 + 0.03 * (i % 3), 0.035, H - 0.17 + 0.03 * (i % 2), mat("#d9c79c" if i % 2 else "#f7eed6", 0.9), 0, (0.0, y, 0))
    c = box("cover", W, 0.1, H, mat(img="ledger", rough=0.7, noise=0.2, noise_s=24, bump_d=0.03), 0.03, (0, -T / 2, 0))
    front_uv(c, -W / 2, W / 2, -H / 2, H / 2)
    box("back", W, 0.1, H, mat("#c9ab70", 0.8), 0.03, (0, T / 2, 0))
    hemp = "#8a5a2c"
    # (bound through two holes at its head, hung by the cord)
    for x in (-1.25, 1.25):
        cord("bind", [(x, -T / 2 - 0.1, 3.0), (x, -T / 2 - 0.12, H / 2 + 0.06), (x, 0, H / 2 + 0.16), (x, T / 2 + 0.1, H / 2 + 0.06)], 0.12, hemp)
        ball("hole", 0.17, (x, -T / 2 - 0.08, 3.0), mat(hemp, 0.8), (1, 0.5, 1))
    cord("across", [(-1.25, -T / 2 - 0.13, 3.0), (-0.5, -T / 2 - 0.17, 2.96), (0.5, -T / 2 - 0.17, 2.96), (1.25, -T / 2 - 0.13, 3.0)], 0.12, hemp)
    cord("hang", [(-1.25, 0, H / 2 + 0.12), (-1.3, 0, H / 2 + 0.7), (-0.5, 0, H / 2 + 1.35), (0.5, 0, H / 2 + 1.35), (1.3, 0, H / 2 + 0.7), (1.25, 0, H / 2 + 0.12)], 0.12, hemp)
    shoot("ledger", 2, 3, -24, 13, roll=3, fill=0.95)


def ticket():
    W, H = 5.7, 3.08
    n = []
    r = 0.12
    for cx, cz, a0 in ((W / 2 - r, -H / 2 + r, 0), (W / 2 - r, H / 2 - r, 90), (-W / 2 + r, H / 2 - r, 180), (-W / 2 + r, -H / 2 + r, 270)):
        for k in range(4):
            a = math.radians(a0 - 90 + k * 30)
            n.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    # (punched at its foot: the notch of the conductor's pliers)
    i = next(k for k, p in enumerate(n) if p[0] < 0 and p[1] < 0 and k >= 12)
    notch = [(1.35, -H / 2), (1.35, -H / 2 + 0.34), (1.52, -H / 2 + 0.2), (1.7, -H / 2 + 0.34), (1.7, -H / 2)]
    n = n[:] + notch
    o = slab("ticket", n, 0.12, mat(img="ticket", rough=0.78, noise=0.12, noise_s=30, bump_d=0.02), 0.02)
    front_uv(o, -W / 2, W / 2, -H / 2, H / 2)
    # (another of its kind under it, its back)
    b = slab("under", [(p[0] * 1.0, p[1]) for p in n[:16]], 0.12, mat("#cdb482", 0.8, noise=0.15, noise_s=30), 0.02, y=0.16)
    b.rotation_euler = Euler((0, math.radians(24), 0))
    b.location = (0.1, 0, -0.1)
    shoot("ticket", 1, 1, 8, 10, roll=20, fill=0.95)


def coaster():
    cream, indigo, red = mat("#f1e6cc", 0.9, noise=0.5, noise_s=22, bump_d=0.03), mat("#27477c", 0.9, noise=0.5, noise_s=22, bump_d=0.03), mat("#b72c22", 0.9, noise=0.5, noise_s=22, bump_d=0.03)
    rows = [(0.45, 6, red), (0.98, 12, red), (1.52, 18, cream), (2.06, 24, cream), (2.6, 30, indigo), (3.14, 36, cream)]
    disc = lathe("disc", [(0.001, 0.0), (3.2, 0.0), (3.2, -0.16), (0.001, -0.16)], cream, 72)
    for r, n, m in rows:
        for ph in (0, math.pi):
            pts = [((r + 0.2 * math.sin(n * a / 1 + ph)) * math.cos(a), (r + 0.2 * math.sin(n * a + ph)) * math.sin(a), 0.1 + 0.11 * math.cos(n * a + ph)) for a in np.linspace(0, TAU, n * 8 + 1)[:-1]]
            tube("row", pts, 0.15, m, True, 3)
    # (its scalloped edge, crocheted on last)
    k = 14
    for i in range(k):
        a = TAU * i / k
        pts = []
        for t in np.linspace(-0.5, 0.5, 9):
            b = a + t * TAU / k
            rr = 3.35 + 0.82 * math.cos(math.pi * t) ** 0.8
            pts.append((rr * math.cos(b), rr * math.sin(b), 0.06 + 0.04 * math.cos(math.pi * t)))
        tube("scallop", pts, 0.17, indigo, False, 5)
        tube("scallop2", [(p[0] * 0.93, p[1] * 0.93, p[2] + 0.05) for p in pts[1:-1]], 0.12, cream, False, 5)
    for o in list(bpy.data.objects):
        o.matrix_world = Matrix.Rotation(math.radians(90), 4, "X") @ o.matrix_world
    shoot("coaster", 1, 1, 10, 14, fill=0.95)


def float_():
    # (turned of light wood, lacquered: a red head, a white shoulder, a black line, its foot bare; a long bright tip and a stem)
    segs = [((0.0, -2.0), (0.24, -1.9), (0.5, -1.4), (0.78, -0.7)), ((0.78, -0.7), (0.92, -0.2), (0.95, 0.1)), ((0.95, 0.1), (0.95, 0.24)), ((0.95, 0.24), (0.9, 0.65), (0.76, 1.1)), ((0.76, 1.1), (0.72, 1.2)), ((0.72, 1.2), (0.5, 1.65), (0.24, 1.98), (0.1, 2.1), (0.0, 2.1))]
    cols = [mat("#e0b477", 0.3, coat=0.8, grain=("#ecc78c", "#c99552", 1.5)), mat("#f7f1e2", 0.25, coat=0.8), mat("#1c1814", 0.3, coat=0.8), mat("#f7f1e2", 0.25, coat=0.8), mat("#1c1814", 0.3, coat=0.8), mat("#d2281d", 0.22, coat=0.9)]
    for pr, m in zip(segs, cols):
        lathe("part", [p for p in pr], m, 64, 70)
    for z0, z1, c in ((2.05, 2.6, "#f7e14a"), (2.6, 3.0, "#d2281d"), (3.0, 3.55, "#f7e14a"), (3.55, 3.95, "#d2281d"), (3.95, 4.3, "#f7e14a")):
        tube("tip", [(0, 0, z0), (0, 0, z1)], 0.085, mat(c, 0.35, emit=0.12), smooth=False)
    tube("stem", [(0, 0, -1.9), (0, 0, -4.2)], 0.06, mat("#2b211a", 0.4), smooth=False)
    tube("eye", [(0.17 * math.sin(a), 0, -4.35 + 0.17 * math.cos(a)) for a in np.linspace(0, TAU, 13)[:-1]], 0.04, mat(**STEEL), True)
    # (its line, wound loosely round it)
    line = [(1.05 * math.sin(t) * (1 + 0.12 * math.sin(3 * t)), -1.05 * math.cos(t), -2.9 + 0.12 * t + 0.1 * math.sin(2 * t)) for t in np.linspace(0, 5 * TAU / 2, 60)]
    tube("line", [(0, 0, -4.3), (0.4, -0.4, -3.7)] + line, 0.03, mat("#3f7f9c", 0.3), False, 4)
    shoot("float", 1, 2, 10, 10, roll=-14, fill=0.95)


def capsule():
    # (the shop's own lucky cat, small, in a capsule from a machine)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, "ownLuckyCat.glb"))
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.name.startswith("Icosphere"):
            o.hide_render = True
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" and not o.hide_render for c in o.bound_box]
    lo, hi = Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])
    k = 3.0 / (hi.z - lo.z)
    M = Matrix.Translation((0, 0, -1.35)) @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))
    for o in new:
        if o.parent is None:
            o.matrix_world = M @ o.matrix_world
    R = 2.5
    red = mat("#e2572b", 0.22, coat=0.7, sss=0.0)
    foot = [(R * math.sin(a), -R * math.cos(a)) for a in np.linspace(0.0, math.pi / 2 - 0.06, 32)]
    inner = [(p[0] * 0.95, p[1] * 0.95) for p in foot[::-1]]
    lathe("foot", [(0.0, -R)] + foot[1:] + [(R + 0.09, -0.12), (R + 0.09, 0.02), (R * 0.95, 0.02)] + inner[1:-1] + [(0.0, -R * 0.95)], red, 96, 50)
    top = [(R * math.cos(a), R * math.sin(a)) for a in np.linspace(0.02, math.pi / 2, 36)]
    lathe("top", [(R + 0.06, 0.04), (R + 0.06, 0.16)] + top[2:-1] + [(0.0, R)], glass("#e9f4f6", 0.9, edge=0.62), 96, 70)
    for a in (-0.5, 0.55):
        ball("vent", 0.11, (R * 0.72 * math.sin(a), -R * 0.72 * math.cos(a) * 0.9, R * 0.71), mat("#8fa3a8", 0.4))
    shoot("capsule", 1, 1, 12, 14, fill=0.95)


def feltcat():
    """a cat curled on a cushion's no shape for a pocket: its head and paws, poked out of the shop cat's own combed fur; hairs all over it"""
    r = rng("feltcat")
    parts = []
    def blob(at, s, rot=(0, 0, 0)):
        parts.append((Vector(at), Vector(s), Euler([math.radians(a) for a in rot]).to_matrix()))
    blob((0, 0, 0.45), (1.95, 1.5, 1.62))                       # head
    blob((0, 0.1, -1.75), (1.72, 1.4, 1.35))                    # body
    for s in (-1, 1):
        blob((0.78 * s, -1.05, -2.35), (0.62, 0.62, 0.5))       # front paws
        blob((0.5 * s, -1.28, 0.02), (0.6, 0.42, 0.42))         # muzzle
    blob((1.72, 0.25, -2.35), (0.95, 0.5, 0.42), (0, 28, 0))    # tail
    bm = bmesh.new()
    for at, s, rot in parts:
        b2 = bmesh.new()
        bmesh.ops.create_uvsphere(b2, u_segments=40, v_segments=24, radius=1)
        b2.transform(Matrix.Translation(at) @ rot.to_4x4() @ Matrix.Diagonal((*s, 1)))
        t = bpy.data.meshes.new("t")
        b2.to_mesh(t)
        b2.free()
        bm.from_mesh(t)
    for s in (-1, 1):
        # (its ears: soft three-cornered)
        t = bmesh.new()
        bmesh.ops.create_cone(t, cap_ends=True, segments=20, radius1=0.78, radius2=0.12, depth=1.35)
        t.transform(Matrix.Translation((1.12 * s, 0.05, 1.95)) @ Euler((0, math.radians(24 * s), 0)).to_matrix().to_4x4() @ Matrix.Diagonal((1, 0.5, 1, 1)))
        tm = bpy.data.meshes.new("t")
        t.to_mesh(tm)
        t.free()
        bm.from_mesh(tm)
    me = bpy.data.meshes.new("felt")
    bm.to_mesh(me)
    bm.free()
    o = add("felt", me)
    bpy.context.view_layer.objects.active = o
    md = o.modifiers.new("r", "REMESH")
    md.mode, md.voxel_size = "VOXEL", 0.07
    sm = o.modifiers.new("s", "SMOOTH")
    sm.factor, sm.iterations = 0.6, 9
    bpy.context.view_layer.update()
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me2 = bpy.data.meshes.new_from_object(ev)
    o.modifiers.clear()
    o.data = me2
    CREAM, GINGER, GREY = np.array(lin("#f7eedd")), np.array(lin("#df9040")), np.array(lin("#574a42"))
    def tint(p):
        # (a calico's patches: ginger over one eye and its flank, dark over the other ear)
        k = CREAM
        if math.hypot((p[0] + 1.15) / 1.2, (p[2] - 1.35) / 1.15) < 1 + 0.07 * math.sin(p[0] * 9) and p[2] > 0.3:
            k = GINGER
        if math.hypot((p[0] - 1.3) / 0.95, (p[2] - 1.75) / 1.0) < 1 + 0.07 * math.sin(p[2] * 8) and p[2] > 0.75:
            k = GREY
        if p[2] < -1.0 and math.hypot((p[0] - 1.75) / 1.25, (p[2] + 1.7) / 0.9) < 1 + 0.06 * math.sin(p[0] * 7) and p[1] > -0.95:
            k = GINGER
        return k
    vc = me2.color_attributes.new("col", "FLOAT_COLOR", "POINT")
    co = np.empty(len(me2.vertices) * 3)
    me2.vertices.foreach_get("co", co)
    no = np.empty(len(me2.vertices) * 3)
    me2.vertices.foreach_get("normal", no)
    co, no = co.reshape(-1, 3), no.reshape(-1, 3)
    cl = np.array([tint(p) for p in co])
    vc.data.foreach_set("color", np.c_[cl, np.ones(len(cl))].reshape(-1))
    me2.shade_smooth()
    wool = mat("#ffffff", 1.0, points=True, sheen=0.7, noise=0.9, noise_s=14, bump_d=0.05)
    me2.materials.clear()
    me2.materials.append(wool)
    # (the hairs)
    pick = r.integers(0, len(co), 17000)
    vs, fs, cs = [], [], []
    for i in pick:
        p, n = co[i], no[i]
        t = np.cross(n, r.normal(size=3))
        t /= np.linalg.norm(t) + 1e-9
        l = r.uniform(0.1, 0.3)
        a = p + r.normal(size=3) * 0.02 - n * 0.02
        b = a + n * l * 0.55 + t * l * 0.35
        c = b + n * l * 0.12 + t * l * 0.55
        w = np.cross(n, t) * 0.011
        k = len(vs)
        vs += [a - w, a + w, b + w * 0.7, b - w * 0.7, c]
        fs += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
        cs += [cl[i] * r.uniform(0.86, 1.12)] * 5
    h = mesh("hair", vs, fs, mat("#ffffff", 0.95, points=True, sheen=0.4))
    hc = h.data.color_attributes.new("col", "FLOAT_COLOR", "POINT")
    hc.data.foreach_set("color", np.c_[np.clip(np.array(cs), 0, 1), np.ones(len(cs))].reshape(-1))
    # (its eyes glass, its nose and whiskers thread, a red cord and a bell)
    for s in (-1, 1):
        ball("eye", 0.27, (0.76 * s, -1.42, 0.72), mat("#2a1a10", 0.08, coat=1.0), (1, 0.7, 1.12))
        ball("glint", 0.07, (0.76 * s - 0.09, -1.63, 0.83), mat("#ffffff", 0.3, emit=0.9))
        for k in (-1, 0, 1):
            tube("whisker", [(0.72 * s, -1.6, 0.05 + 0.1 * k), (1.35 * s, -1.75, 0.08 + 0.2 * k), (2.0 * s, -1.6, 0.05 + 0.32 * k)], 0.018, mat("#6d5a48", 0.6))
    ball("nose", 0.17, (0, -1.72, 0.26), mat("#d8786a", 0.6), (1.2, 0.6, 0.8))
    for s in (-1, 1):
        tube("mouth", [(0, -1.74, 0.12), (0.04 * s, -1.74, -0.05), (0.22 * s, -1.73, -0.16), (0.4 * s, -1.68, -0.08)], 0.03, mat("#5a3a2a", 0.7))
    cord("collar", [(1.62 * math.sin(a), -1.3 * math.cos(a) - 0.02, -0.92 - 0.1 * math.cos(a)) for a in np.linspace(0, TAU, 25)[:-1]], 0.13, "#c3271f", True)
    ball("bell", 0.3, (0, -1.44, -1.2), mat(**GOLD))
    shoot("feltcat", 1, 1, 14, 9, fill=0.97)


def postcard():
    W, H = 7.4, 4.93
    def card(name, m, sx=1):
        vs, fs, n = [], [], 24
        for j in range(n + 1):
            for i in range(n + 1):
                u, v = i / n - 0.5, j / n - 0.5
                vs.append((W * u, -0.32 * (2 * u) ** 2 * sx - 0.06 * (2 * v) ** 2, H * v))
        for j in range(n):
            for i in range(n):
                a = j * (n + 1) + i
                fs.append((a, a + 1, a + n + 2, a + n + 1))
        o = front_uv(mesh(name, vs, fs, m, 60), -W / 2, W / 2, -H / 2, H / 2)
        s = o.modifiers.new("s", "SOLIDIFY")
        s.thickness = 0.05
        return o
    card("card", mat(img="postcard", rough=0.45, coat=0.25))
    # (another under it, its written side: a stamp, its postmark, lines)
    b = card("back", mat("#f4ead0", 0.8, noise=0.1, noise_s=30), 0.4)
    b.matrix_world = Matrix.Translation((0.25, 0.55, 0.1)) @ Matrix.Rotation(math.radians(-13), 4, "Y")
    s = slab("stamp", [(-0.55, -0.68), (0.55, -0.68), (0.55, 0.68), (-0.55, 0.68)], 0.05, mat("#b8432f", 0.7), 0, y=0)
    s.matrix_world = b.matrix_world @ Matrix.Translation((W / 2 - 0.85, -0.2, H / 2 - 0.95))
    shoot("postcard", 2, 1, 6, 8, roll=3, fill=0.95)


def keyring():
    # (a little taiyaki of brass and enamel... baked brown: its outline, swelled toward its middle, scales and an eye)
    N = 170
    def inside(x, z):
        body = (x / 2.25) ** 2 + (z / 1.42) ** 2
        tail = max(abs(x - 2.75) / 0.95 - 0.0, abs(z) / (0.42 + 0.85 * max(0, x - 1.9)))
        fin = ((x + 0.1) / 0.8) ** 2 + ((z - 1.25) / 0.55) ** 2
        belly = ((x + 0.35) / 0.55) ** 2 + ((z + 1.3) / 0.4) ** 2
        return min(body, tail, fin, belly)
    xs, zs = np.linspace(-2.5, 3.9, N), np.linspace(-2.1, 2.1, int(N * 4.2 / 6.4))
    F = np.array([[inside(x, z) for x in xs] for z in zs])
    from math import sqrt
    vs, fs, idx = [], [], {}
    for j, z in enumerate(zs):
        for i, x in enumerate(xs):
            if F[j, i] <= 1:
                t = sqrt(max(0, 1 - F[j, i]))
                y = 0.18 + 0.62 * t ** 0.7
                # (scales over its flank, ribs on its tail, its gill)
                if -0.9 < x < 1.7 and F[j, i] < 0.8:
                    row = math.floor(z / 0.42)
                    cx = (math.floor((x + (row % 2) * 0.26) / 0.52) + 0.5) * 0.52 - (row % 2) * 0.26
                    q = math.hypot((x - cx) / 0.3, (z - (row + 0.9) * 0.42) / 0.42)
                    y += 0.09 * (1 - min(1, abs(q - 0.75) * 3))
                if x > 1.9:
                    y += 0.07 * math.sin(z * 13)
                g = math.hypot((x + 0.35) / 1.0, z / 1.15)
                if x < -0.6:
                    y += 0.1 * math.exp(-((g - 0.85) * 9) ** 2)
                idx[(j, i)] = len(vs)
                vs.append((x, -y, z))
    n = len(vs)
    for (j, i), a in list(idx.items()):
        q = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
        if all(k in idx for k in q):
            fs.append([idx[k] for k in q])
    bun = mat("#c9803a", 0.34, 0.75, noise=0.1, noise_s=6)
    o = mesh("fish", vs, fs, bun, 80)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness, s.offset = 0.3, -1
    ball("eye", 0.17, (-1.5, -0.68, 0.32), mat("#1c120b", 0.1, coat=1), (1, 0.6, 1))
    ball("glint", 0.05, (-1.55, -0.79, 0.38), mat("#ffffff", emit=0.9))
    tube("mouth", [(-2.14, -0.42, -0.2), (-1.9, -0.56, -0.36), (-1.65, -0.66, -0.34)], 0.045, mat("#5a2f12", 0.6))
    steel = mat(**STEEL)
    # (its chain from the back fin up to the split ring)
    pts = [(0.0, -0.25, 1.75), (0.12, -0.25, 2.2), (0.0, -0.25, 2.66), (0.12, -0.25, 3.1)]
    for k, p in enumerate(pts):
        a = [(p[0] + 0.2 * math.sin(t) * (1 if k % 2 else 0.35), p[1] - 0.2 * math.sin(t) * (0.35 if k % 2 else 1), p[2] + 0.3 * math.cos(t)) for t in np.linspace(0, TAU, 17)[:-1]]
        tube("link", a, 0.065, steel, True)
    for r in (1.18, 1.05):
        tube("ring", [(0.1 + r * math.sin(t), -0.25 - (0.1 if r > 1.1 else -0.02), 4.45 + r * math.cos(t)) for t in np.linspace(0, TAU, 33)[:-1]], 0.09, steel, True)
    shoot("keyring", 1, 1, 12, 8, roll=-26, fill=0.96)


def bear():
    """carved out of one block, four feet on it, a salmon across its jaws: every face a knife's (a net of its shape thinned to a few faces, flat)"""
    r = rng("bear")
    def carve(name, blobs, faces, m, voxel=0.11, smooth=8):
        bm = bmesh.new()
        for at, s, rot in blobs:
            t = bmesh.new()
            bmesh.ops.create_uvsphere(t, u_segments=28, v_segments=18, radius=1)
            t.transform(Matrix.Translation(at) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1)))
            tm = bpy.data.meshes.new("t")
            t.to_mesh(tm)
            t.free()
            bm.from_mesh(tm)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        o = add(name, me)
        a = o.modifiers.new("r", "REMESH")
        a.mode, a.voxel_size = "VOXEL", voxel
        b = o.modifiers.new("s", "SMOOTH")
        b.factor, b.iterations = 0.5, smooth
        c = o.modifiers.new("d", "DECIMATE")
        bpy.context.view_layer.update()
        n = len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons) * 2
        c.ratio = min(1, faces / n)
        bpy.context.view_layer.update()
        me2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        o.modifiers.clear()
        o.data = me2
        me2.materials.clear()
        me2.materials.append(m)
        me2.shade_flat()
        return o
    dark = mat("#4a2a16", 0.42, coat=0.3, grain=("#74472a", "#3a1e0f", 0.9, (0.5, 0.5, 0.9)), noise=0.12, noise_s=9)
    blobs = [((0.6, 0, 0.2), (2.75, 1.45, 1.6), (0, 6, 0)), ((-0.9, 0, 1.0), (1.35, 1.2, 1.15), (0, 0, 0)), ((2.2, 0, -0.1), (1.35, 1.35, 1.35), (0, 0, 0)),
             ((-2.75, -0.1, 0.62), (1.15, 1.0, 0.98), (0, 0, 0)), ((-3.75, -0.12, 0.28), (0.8, 0.6, 0.55), (0, 14, 0)),
             ((-2.4, -0.78, 1.5), (0.44, 0.26, 0.5), (0, 0, 0)), ((-2.4, 0.62, 1.5), (0.44, 0.26, 0.5), (0, 0, 0))]
    for x, y, d in ((-1.5, -0.75, -8), (-1.0, 0.75, 8), (1.75, -0.8, 6), (2.5, 0.75, -4)):
        blobs += [((x, y, -1.35), (0.66, 0.6, 1.25), (0, d, 0)), ((x - 0.25, y, -2.35), (0.82, 0.6, 0.38), (0, 0, 0))]
    carve("bear", blobs, 1700, dark)
    pale = mat("#c98a50", 0.45, coat=0.25, grain=("#dba468", "#a96a36", 1.2, (0.6, 0.6, 1.2)), noise=0.1, noise_s=9)
    fish = [((0, 0, 0), (1.9, 0.42, 0.62), (0, 0, 0)), ((-1.5, 0, 0.02), (0.75, 0.38, 0.5), (0, 0, 0)), ((1.95, 0, 0.0), (0.42, 0.16, 0.3), (0, 0, 0)), ((2.55, 0, 0.42), (0.72, 0.13, 0.27), (0, -46, 0)), ((2.55, 0, -0.42), (0.72, 0.13, 0.27), (0, 46, 0)), ((0.2, 0, 0.66), (0.6, 0.11, 0.3), (0, -14, 0)), ((-0.3, 0, -0.6), (0.4, 0.1, 0.22), (0, 20, 0))]
    f = carve("salmon", fish, 620, pale, 0.07, 4)
    f.matrix_world = Matrix.Translation((-4.12, -0.2, -0.1)) @ Matrix.Rotation(math.radians(-68), 4, "Z") @ Matrix.Rotation(math.radians(5), 4, "Y") @ Matrix.Scale(1.0, 4)
    ball("fisheye", 0.1, f.matrix_world @ Vector((-1.75, -0.33, 0.16)), mat("#0f0805", 0.1, coat=1))
    eye = mat("#0f0805", 0.1, coat=1)
    for y in (-0.72, 0.5):
        ball("eye", 0.14, (-3.5, y, 0.98), eye)
    ball("nose", 0.24, (-4.47, -0.12, 0.55), eye, (0.8, 1.1, 0.7))
    # (the block it's cut from, left under its feet)
    b = box("block", 7.0, 3.1, 0.62, dark, 0.12, (0.35, 0, -2.95))
    shoot("bear", 2, 2, -46, 11, fill=0.97)


def knife():
    # (a yanagiba worn short: thirty years on the stone; its tang in magnolia, a collar of black horn)
    L = 7.2
    top = [(0.0, 0.52), (L * 0.6, 0.5), (L * 0.88, 0.3), (L, -0.02)]
    foot = [(L * 0.9, -0.3), (L * 0.7, -0.5), (L * 0.4, -0.62), (0.35, -0.68), (0.0, -0.66)]
    vs, fs = [], []
    n = 60
    def at(p, x):
        return float(np.interp(x, [q[0] for q in p], [q[1] for q in p]))
    fo = foot[::-1]
    for i in range(n + 1):
        x = L * i / n
        a, b = at(top, x), min(at(top, x) - 0.01, at(fo + [(L, -0.02)], x))
        mid = a + (b - a) * 0.52
        for z, y in ((a, 0.1), (a, -0.1), (mid, -0.13), (b, 0.0), (mid, 0.06)):
            vs.append((x, y, z))
    for i in range(n):
        for k in range(5):
            a, b = i * 5 + k, i * 5 + (k + 1) % 5
            fs.append((a, b, b + 5, a + 5))
    steel = mat("#c4cace", 0.24, 0.55, noise=0.04, noise_s=3)
    edge = mat("#f3f6f8", 0.2, 0.35)
    o = mesh("blade", vs, fs, steel, 12)
    o.data.materials.append(edge)
    for p in o.data.polygons:
        if p.index % 5 == 2:
            p.material_index = 1
    box("neck", 0.55, 0.16, 0.6, steel, 0.03, (-0.2, 0, -0.02))
    def grip(name, x0, x1, r0, r1, m):
        vs, k = [], 8
        for x, r in ((x0, r0), (x1, r1)):
            for i in range(k):
                a = TAU * (i + 0.5) / k
                vs.append((x, r * 0.82 * math.cos(a), r * math.sin(a)))
        fs = [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [tuple(range(k))[::-1], tuple(range(k, 2 * k))]
        o = mesh(name, vs, fs, m, 20)
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments = 0.05, 2
        return o
    grip("collar", -0.4, -1.25, 0.66, 0.68, mat("#17120f", 0.22, coat=0.8))
    grip("handle", -1.25, -5.1, 0.68, 0.76, mat("#d8ab70", 0.55, grain=("#e4bd86", "#b98249", 1.2, (0.12, 1.6, 1.6)), noise=0.06, noise_s=12))
    # (the maker's mark, cut)
    for k, (x, z, w, h) in enumerate(((0.9, 0.12, 0.34, 0.05), (0.9, -0.06, 0.05, 0.36), (1.3, 0.1, 0.3, 0.05), (1.3, -0.08, 0.3, 0.05), (1.3, 0.0, 0.05, 0.34), (1.7, 0.02, 0.05, 0.3), (1.78, 0.12, 0.2, 0.05))):
        box("mark", w, 0.02, h, mat("#3a3f44", 0.5, 0.5), 0, (x, -0.135, z))
    shoot("knife", 2, 1, 4, 10, roll=15, fill=0.98)


def bag():
    # (the woven nylon market bag of home: its two faces, its sides folded in, two handles)
    m = mat(img="bag", rough=0.32, coat=0.3, bump="bag_h", bump_k=0.7, bump_d=0.035)
    zs = np.linspace(-2.5, 2.4, 12)
    vs, fs = [], []
    ring = [(-1, -1), (-0.5, -1.06), (0, -1.09), (0.5, -1.06), (1, -1), (0.9, 0), (1, 1), (0, 1.04), (-1, 1), (-0.9, 0)]
    for z in zs:
        t = (z + 2.5) / 4.9
        w, d = 2.75 + 0.28 * t + 0.05 * math.sin(t * 7), 1.05 - 0.28 * t
        for u, v in ring:
            k = 1 - 0.16 * t * (abs(v) < 0.5)
            vs.append((w * u * k, d * v + 0.03 * math.sin(z * 3 + u * 4), z + 0.05 * math.cos(u * 3) * t))
    k = len(ring)
    for j in range(len(zs) - 1):
        for i in range(k):
            a, b = j * k + i, j * k + (i + 1) % k
            fs.append((a, b, b + k, a + k))
    fs.append(tuple(range(k))[::-1])
    o = mesh("bag", vs, fs, m, 40)
    front_uv(o, -3.1, 3.1, -3.3, 2.9)
    uv = o.data.uv_layers.active.data
    for p in o.data.polygons:
        if abs(p.normal.x) > 0.7:
            for li in p.loop_indices:
                c = o.data.vertices[o.data.loops[li].vertex_index].co
                uv[li].uv = ((c.y + 3.0) / 6.2, (c.z + 3.3) / 6.2)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness = 0.06
    blue, red = mat("#2558a6", 0.35, coat=0.3, noise=0.2, noise_s=24), mat("#c62f2a", 0.35, coat=0.3, noise=0.2, noise_s=24)
    # (its lip bound in red; the handles)
    lip = [(3.03 * u, 0.79 * v, 2.42) for u, v in ring]
    tube("lip", lip + [lip[0]], 0.1, red, False, 4, smooth=False)
    for y, dz in ((-0.86, 0), (0.8, 0.35)):
        for q in (0,):
            pts = [(-1.35, y, 0.9), (-1.35, y - 0.03, 2.3), (-1.28, y, 3.4 + dz), (-0.6, y, 4.15 + dz), (0.6, y, 4.15 + dz), (1.28, y, 3.4 + dz), (1.35, y - 0.03, 2.3), (1.35, y, 0.9)]
            tube("handle", pts, 0.15, blue)
    shoot("bag", 2, 2, 18, 12, fill=0.96)


def chime():
    sky = "#dff2f6"
    R = 1.95
    pr = [(R * math.sin(a), 1.3 - R * math.cos(a) * 0.98) for a in np.linspace(0.62, math.pi, 60)]
    o = lathe("glass", pr[:-1] + [(0.0, pr[-1][1])], glass(sky, 0.8, "chime", edge=0.72), 96, 80)
    front_uv(o, -1.95, 1.95, -0.7, 3.2)
    tube("lip", [(1.14 * math.sin(a), -1.14 * math.cos(a), pr[0][1]) for a in np.linspace(0, TAU, 33)[:-1]], 0.055, mat("#8fc6d6", 0.1, coat=1), True)
    red = "#c3271f"
    cord("hang", [(0, 0, 3.2), (0, 0, 3.7), (0.35, 0, 4.4), (0, 0, 4.95), (-0.35, 0, 4.4), (0, 0, 3.7)], 0.07, red)
    ball("bead", 0.24, (0, 0, 3.34), mat("#f2c14b", 0.25, coat=0.6))
    tube("string", [(0, 0, 3.1), (0, 0, -2.1)], 0.035, mat("#f4ead2", 0.8), smooth=False)
    tube("clapper", [(-0.5, 0, 0.35), (0.5, 0, 0.35)], 0.09, mat("#eaf6f8", 0.1, coat=1), smooth=False)
    ball("bead2", 0.17, (0, 0, -0.6), mat(red, 0.3, coat=0.6))
    n = 18
    vs, fs = [], []
    for j in range(n + 1):
        z = -1.9 - 3.5 * j / n
        y = 0.22 * math.sin(j / n * 3.6)
        vs += [(-0.52 + 0.05 * math.sin(j / n * 2), y, z), (0.52 + 0.05 * math.sin(j / n * 2), y - 0.12 * j / n, z)]
    for j in range(n):
        fs.append((j * 2 + 2, j * 2 + 3, j * 2 + 1, j * 2))
    s = front_uv(mesh("strip", vs, fs, mat(img="chime_strip", rough=0.8), 60), -0.55, 0.6, -5.4, -1.9)
    m = s.modifiers.new("s", "SOLIDIFY")
    m.thickness = 0.03
    shoot("chime", 1, 2, 8, 6, roll=-3, fill=0.97)


def crane():
    m = mat(img="crane", rough=0.82, noise=0.06, noise_s=30, bump_d=0.02)
    plain = mat("#f1e6cd", 0.85)
    v = {"keel": (0, 0, -0.35), "bf": (-1.0, 0, 0.25), "bb": (1.0, 0, 0.25), "top": (0, 0, 1.05)}
    vs, fs, mi = [], [], []
    def tri(*p, back=False):
        k = len(vs)
        vs.extend(p)
        fs.append(tuple(range(k, k + len(p))))
        mi.append(1 if back else 0)
    for s in (-1, 1):
        a, b = (-0.72, 0.34 * s, 0.42), (0.72, 0.34 * s, 0.42)
        tri(v["keel"], v["bf"], a)
        tri(v["keel"], a, b)
        tri(v["keel"], b, v["bb"])
        tri(a, v["top"], b, back=True)
        # (its wings, each folded once down its middle, their tips up)
        tip, mid = (0.75, 2.35 * s, 3.25), (0.05, 0.42 * s, 0.62)
        tri(a, mid, tip, (-0.62, 1.1 * s, 2.0))
        tri(mid, b, (1.15, 1.15 * s, 1.75), tip, back=False)
        # (its neck and its tail, folded in two along their length)
        nk, hd = (-2.45, 0, 2.55), (-3.35, 0, 1.95)
        tri((-0.55, 0, 0.75), (-1.0, 0.26 * s, 0.35), nk)
        tri(v["bf"], (-1.0, 0.26 * s, 0.35), nk)
        tri(nk, (-2.5, 0.13 * s, 2.28), hd, back=True)
        tl = (2.85, 0, 2.85)
        tri((0.55, 0, 0.75), (1.0, 0.26 * s, 0.35), tl)
        tri(v["bb"], (1.0, 0.26 * s, 0.35), tl)
    o = mesh("crane", vs, fs, m)
    o.data.materials.append(plain)
    for p, k in zip(o.data.polygons, mi):
        p.material_index = k
    # (its print across its wings and along its body)
    me = o.data
    uv = me.uv_layers.new(name="uv")
    for lp in me.loops:
        c = me.vertices[lp.vertex_index].co
        uv.data[lp.index].uv = (0.5 + c.x * 0.155, 0.04 + abs(c.y) * 0.3 + max(0, abs(c.x) - 1.0) * 0.32)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness = 0.035
    shoot("crane", 1, 1, -24, 20, fill=0.98)


def marble():
    r = rng("marble")
    def one(at, R, g, bands, turn):
        ball("m", R, at, glass(g, 0.8, edge=0.8), seg=64)
        for k, c in enumerate(bands):
            vs, fs, n = [], [], 40
            for i in range(n + 1):
                t = i / n * 2 - 1
                w = R * 0.62 * math.sqrt(max(0, 1 - t * t))
                a = turn + k * TAU / (2 * len(bands)) + t * 1.9
                for s in (-1, 1):
                    vs.append((at[0] + s * w * math.cos(a), at[1] + s * w * math.sin(a), at[2] + t * R * 0.86))
            for i in range(n):
                fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
            mesh("band", vs, fs, mat(c, 0.35, emit=0.18), 80)
    one((0, 0, 0), 2.1, "#cfeaf2", ("#2a6fd0", "#f4d24a", "#e8552f"), 0.4)
    one((2.35, -0.5, -1.15), 1.05, "#d3f2dc", ("#2f9a55", "#fbf4dc"), 1.2)
    one((-2.0, -0.7, -1.35), 0.86, "#f7d9d2", ("#d23a2c", "#fbf4dc"), 0.2)
    shoot("marble", 1, 1, 6, 10, fill=0.94)


def hidariuma():
    H, B = 6.4, 2.75
    def piece(k, z):
        # (its outline at so far back: narrower and lower toward its top as it thins)
        return [(-B, 0), (B, 0), (B * 0.8, H * 0.76), (0, H), (-B * 0.8, H * 0.76)]
    bm = bmesh.new()
    t0, t1 = 1.05, 0.5
    f = [bm.verts.new((x, -(t0 + (t1 - t0) * z / H), z)) for x, z in piece(0, 0)]
    b = [bm.verts.new((x, (t0 + (t1 - t0) * z / H), z)) for x, z in piece(0, 0)]
    bm.faces.new(f)
    bm.faces.new(b[::-1])
    for i in range(5):
        bm.faces.new((f[i], b[i], b[(i + 1) % 5], f[(i + 1) % 5]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.09, segments=3, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new("piece")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat("#e6b765", 0.3, coat=0.5, grain=("#f0c67c", "#cf9440", 1.1, (1.5, 1.5, 0.09)), bump="hidariuma", bump_k=1.0, bump_d=0.12, mask=("hidariuma", "#140c08", 0.12)))
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(35))
    o = add("piece", me)
    front_uv(o, -B * 1.02, B * 1.02, -0.05, B * 2.04 * 960 / 880 - 0.05)
    # (its stand: black lacquer, a red cushion's edge)
    blk, red = mat("#16100d", 0.16, coat=1), mat("#b7221b", 0.8, sheen=0.5, noise=0.2, noise_s=40)
    box("cushion", 6.5, 3.0, 0.5, red, 0.22, (0, 0, -0.27), 5)
    box("top", 7.5, 3.7, 0.36, blk, 0.1, (0, 0, -0.68))
    for x in (-3.1, 3.1):
        box("leg", 0.7, 3.2, 0.7, blk, 0.12, (x, 0, -1.18))
    shoot("hidariuma", 2, 2, 20, 11, fill=0.95)


def matchbox():
    W, H, T = 5.2, 3.5, 1.25
    side, paper = mat("#5a2f22", 0.95, noise=0.8, noise_s=24), mat("#ead9b0", 0.8)
    # (lying on its back: its label up)
    s = box("sleeve", W, H, T, mat("#ead9b0", 0.7), 0.05, (0, 0, 0))
    o = box("label", W - 0.02, H - 0.02, 0.03, mat(img="matchbox", rough=0.62, noise=0.08, noise_s=24, bump_d=0.02), 0, (0, 0, T / 2 + 0.005))
    front_uv(o, -W / 2, W / 2, -H / 2, H / 2, (0, 1))
    box("strike", W - 0.3, 0.03, T - 0.3, side, 0, (0, -H / 2 - 0.005, 0))
    # (its drawer pushed out of one end, its matches in it, two struck out onto the cloth)
    X = W / 2 + 0.85
    for nm, sx, sy, at in (("a", 1.8, 0.08, (X, -H / 2 + 0.12, 0)), ("b", 1.8, 0.08, (X, H / 2 - 0.12, 0)), ("c", 0.08, H - 0.2, (X + 0.88, 0, 0))):
        box("tray" + nm, sx, sy, T - 0.16, paper, 0.015, at)
    box("floor", 1.8, H - 0.2, 0.06, paper, 0, (X, 0, -T / 2 + 0.1))
    stick, head = mat("#ecd09a", 0.7, grain=("#f2dbab", "#d3ac6a", 2.0, (0.2, 2, 2))), mat("#c42a1e", 0.7, noise=0.5, noise_s=20)
    r = rng("matchbox")
    def match(at, yaw, tilt=0):
        L = 4.0
        b = box("stick", L, 0.17, 0.17, stick, 0.01)
        h = ball("head", 0.19, (L / 2, 0, 0), head, (1.45, 1, 1), 20)
        M = Matrix.Translation(at) @ Euler((0, math.radians(tilt), math.radians(yaw))).to_matrix().to_4x4()
        b.matrix_world = M @ b.matrix_world
        h.matrix_world = M @ h.matrix_world
    for j in range(2):
        for i in range(13):
            match((X - 1.35 + r.uniform(-0.06, 0.06), -H / 2 + 0.32 + (H - 0.64) * i / 12, -0.24 + 0.2 * j), r.uniform(-1.2, 1.2))
    match((1.2, -2.7, -T / 2 + 0.1), 9)
    match((1.7, -3.2, -T / 2 + 0.1), -7)
    shoot("matchbox", 1, 1, 24, 48, fill=0.96)


def harmonica():
    W = 10.2
    chrome = mat("#dfe2e4", 0.14, 1, bump="harmonica_h", bump_k=0.9, bump_d=0.05, noise=0.02, noise_s=2)
    comb = mat("#7c2f1c", 0.35, coat=0.6, grain=("#97432a", "#5e1f11", 1.0, (0.2, 1.4, 1.4)))
    box("comb", W, 2.7, 1.0, comb, 0.08)
    dark = mat("#0d0806", 0.8)
    n = 14
    for i in range(n):
        for z in (-0.21, 0.21):
            x = (i - (n - 1) / 2) * (W - 1.1) / n
            box("hole", 0.48, 0.06, 0.33, dark, 0.0, (x, -1.34, z))
    # (its plates: curved over its top and under it, screwed on)
    for s in (-1, 1):
        vs, fs, k = [], [], 22
        for i in (-1, 1):
            for j in range(k + 1):
                t = j / k
                y = -1.12 + 2.45 * t
                z = 0.52 + 0.62 * math.sin(math.pi * min(1, t * 0.86 + 0.02)) ** 0.75
                vs.append((i * (W / 2 - 0.3), y, s * z))
        for j in range(k):
            q = (j, j + 1, k + 1 + j + 1, k + 1 + j)
            fs.append(q[::-1] if s > 0 else q)
        o = mesh("plate", vs, fs, chrome, 60)
        front_uv(o, -W / 2, W / 2, -1.2, 1.1, (0, 1))
        m = o.modifiers.new("s", "SOLIDIFY")
        m.thickness, m.offset = 0.07, 1
        for x in (-W / 2 + 0.16, W / 2 - 0.16):
            box("tab", 0.36, 1.6, 0.07, mat(**STEEL), 0.02, (x, 0.1, s * 0.53))
            ball("screw", 0.13, (x, 0.1, s * 0.57), mat(**BRASS), (1, 1, 0.5), 20)
    shoot("harmonica", 2, 1, -10, 34, roll=9, fill=0.96)


def owner():
    """the owner as he stood for the photo of the first night (blender/boss.py's figure; scripts/treasure-art.mjs sets him before the shop's front)"""
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, "boss.glb"))
    for o in list(bpy.data.objects):
        if any(o.name.startswith(n) for n in ("BossFan", "BossTongs", "BossHairNight")):
            o.hide_render = True
    face = bpy.data.objects["BossFace"]
    face.data.materials[0] = mat(img="owner_face", rough=0.6)
    shoot("owner", 2, 3, 14, 5, fill=0.98)


def photo():
    W, H = 7.6, 5.78
    vs, fs, n = [], [], 26
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n - 0.5, j / n - 0.5
            # (curled a little at two corners)
            c = max(0, u + v - 0.42) * 1.5 + max(0, -u - v - 0.55) * 1.1
            vs.append((W * u, -0.12 * (2 * u) ** 2 - c ** 1.4, H * v))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            fs.append((a, a + 1, a + n + 2, a + n + 1))
    o = front_uv(mesh("photo", vs, fs, mat(img="photo", rough=0.28, coat=0.5), 60), -W / 2, W / 2, -H / 2, H / 2)
    s = o.modifiers.new("s", "SOLIDIFY")
    s.thickness = 0.05
    # (a strip of washi tape over its head)
    t = slab("tape", [(-1.05, -0.36), (1.0, -0.36), (1.08, -0.1), (0.98, 0.14), (1.06, 0.36), (-1.0, 0.36), (-1.08, 0.1), (-0.98, -0.14)], 0.03, mat("#4f7fa6", 0.8), 0)
    t.matrix_world = Matrix.Translation((0.1, -0.12, H / 2 - 0.06)) @ Matrix.Rotation(math.radians(5), 4, "Y")
    shoot("photo", 2, 2, 5, 7, roll=6, fill=0.94)


# =====================================================================
# The chest itself, seen into from above (the panel's own picture: ui/panels/TreasureBox lays the things on its lining, a square of it a unit here)
# =====================================================================
DEEP, HIGH, RIM = 1.15, 17.0, 0.56      # how deep it is, how high over its lining the camera, how thick its boards
FRAME = (13.9, 8.98)                     # what's in the picture, across and down, at its rim
MID = 0.12                               # (its middle a little under the picture's: the name's plate stands over its rim)


def safe():
    """(item 2013, the owner's 「保險箱要做的跟藏寶箱一樣」) the safe upstairs seen into, as the chest is: the same squares, in steel painted as it is, its dial where the
    chest's keyhole is (blender/dormsafe.py's colours)"""
    chest(True)


def chest(steel=False):
    W, H = 12.0, 7.0
    z = DEEP
    sewn = "baize" if steel else "cloth"
    lining = mat(img=sewn, rough=0.92, sheen=0.25, bump=sewn + "_h", bump_k=0.9, bump_d=0.035)
    o = mesh("lining", [(-W / 2 - 0.2, -H / 2 - 0.2, 0), (W / 2 + 0.2, -H / 2 - 0.2, 0), (W / 2 + 0.2, H / 2 + 0.2, 0), (-W / 2 - 0.2, H / 2 + 0.2, 0)], [(0, 1, 2, 3)], lining)
    front_uv(o, -W / 2, W / 2, -H / 2, H / 2, (0, 1))
    along, down = (dict(rough=0.36, coat=0.35, grain=("#8a5330", "#4a2612", 1.0, s), noise=0.05, noise_s=6, bump_d=0.03) for s in ((0.16, 2.2, 2.2), (2.2, 0.16, 2.2)))
    if steel:
        along = down = dict(colour="#54685e", rough=0.34, metal=0.35, coat=0.3, noise=0.1, noise_s=5, bump_d=0.012)
    a, b = W / 2 + 0.14, H / 2 + 0.14     # (inside its walls)
    for s in (-1, 1):
        box("long", 2 * a + 2 * RIM, RIM, z, mat(**along), 0.05, (0, s * (b + RIM / 2), z / 2))
        box("side", RIM, 2 * b - 0.01, z - 0.012, mat(**down), 0.05, (s * (a + RIM / 2), 0, z / 2 - 0.006))
    iron = mat("#8f9592", 0.3, 0.9, noise=0.12, noise_s=6, bump_d=0.012) if steel else mat("#46413c", 0.46, 0.75, noise=0.5, noise_s=7, bump_d=0.03)
    stud = mat("#d9dcd8", 0.22, 1) if steel else mat("#d3a24a", 0.3, 1)
    def plate(x0, x1, y0, y1, t=0.05):
        box("plate", x1 - x0, y1 - y0, t, iron, 0.02, ((x0 + x1) / 2, (y0 + y1) / 2, z + t / 2 - 0.005))
    def nail(x, y, r=0.085):
        ball("nail", r, (x, y, z + 0.045), stud, (1, 1, 0.62), 24)
    # (its corners in iron, and four straps over its boards; brass nails)
    for s in (-1, 1):
        for t in (-1, 1):
            x, y = s * (a + RIM), t * (b + RIM)
            L = 1.35
            plate(min(x, x - s * L), max(x, x - s * L), min(y, y - t * RIM), max(y, y - t * RIM), 0.06)
            plate(min(x, x - s * RIM), max(x, x - s * RIM), min(y - t * RIM, y - t * L), max(y - t * RIM, y - t * L), 0.055)
            for p, q in ((L - 0.2, RIM / 2), (RIM / 2, L - 0.2), (RIM / 2, RIM / 2), (0.82, RIM / 2), (RIM / 2, 0.82)):
                nail(x - s * p, y - t * q)
        for x in (-3.4, 3.4):
            y = s * (b + RIM / 2)
            plate(x - 0.24, x + 0.24, y - RIM / 2 - 0.02, y + RIM / 2 + 0.02, 0.055)
            nail(x, y - 0.14, 0.075)
            nail(x, y + 0.14, 0.075)
    # (the plate its name goes on, brass, over the middle of its back board; the hasp and its keyhole on its front one)
    box("name", 4.3, 0.74, 0.12, mat("#caa052", 0.34, 0.9, noise=0.16, noise_s=5, bump_d=0.02), 0.045, (0, b + RIM / 2 + 0.05, z + 0.06))
    box("ledge", 4.06, 0.5, 0.02, mat("#8f6a2c", 0.45, 0.85), 0.01, (0, b + RIM / 2 + 0.05, z + 0.122))
    box("face", 3.98, 0.44, 0.02, mat("#d9b266", 0.36, 0.85, noise=0.12, noise_s=5, bump_d=0.02), 0.008, (0, b + RIM / 2 + 0.05, z + 0.13))
    for x in (-2.02, 2.02):
        ball("screw", 0.075, (x, b + RIM / 2 + 0.05, z + 0.125), stud, (1, 1, 0.5), 20)
    y = -(b + RIM / 2)
    plate(-0.62, 0.62, y - RIM / 2 - 0.02, y + RIM / 2 + 0.02, 0.07)
    if steel:
        # (its dial: the ring, its marks, the knob to turn it by)
        lathe("boss", [(0.0, 0.0), (0.27, 0.0), (0.27, 0.05), (0.24, 0.08), (0.0, 0.08)], mat("#23282a", 0.4, 0.3), 64, at=(0, y, z + 0.06))
        for i in range(20):
            t = TAU * i / 20
            o = box("mark", 0.012, 0.05 if i % 5 else 0.075, 0.006, stud, 0, (0, 0.205, z + 0.143))
            o.location, o.rotation_euler = (0, y, 0), (0, 0, -t)
        lathe("knob", [(0.0, 0.0), (0.125, 0.0), (0.115, 0.1), (0.09, 0.125), (0.0, 0.125)], stud, 48, at=(0, y, z + 0.14))
    else:
        lathe("boss", [(0.0, 0.0), (0.24, 0.0), (0.24, 0.05), (0.18, 0.1), (0.0, 0.1)], stud, 48, at=(0, y, z + 0.06))
        lathe("hole", [(0.0, 0.0), (0.07, 0.0), (0.07, 0.012), (0.0, 0.012)], mat("#0c0805", 0.9), 24, at=(0, y + 0.03, z + 0.155))
        box("slot", 0.055, 0.15, 0.012, mat("#0c0805", 0.9), 0, (0, y - 0.05, z + 0.161))
    for x in (-0.46, 0.46):
        nail(x, y, 0.075)
    # (lit from its top left, warm; the soft light of a room round it)
    sc = bpy.context.scene
    studio()
    for o in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(o)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.62
    for d, power, ang, c in ((Vector((-0.62, 0.72, 1.05)), 3.1, 7, (1, 0.94, 0.84)), (Vector((0.9, -0.5, 1.6)), 0.7, 20, (1, 0.8, 0.58))):
        s = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
        bpy.context.collection.objects.link(s)
        s.data.energy, s.data.angle, s.data.color = power, math.radians(ang), c
        s.matrix_world = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = (0, 0, HIGH)
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.angle = 2 * math.atan(FRAME[0] / 2 / (HIGH - DEEP))
    cam.data.shift_y = MID / FRAME[0]
    sc.camera = cam
    sc.render.engine, sc.cycles.device, sc.cycles.samples, sc.cycles.use_denoising = "CYCLES", "CPU", 96, True
    sc.render.resolution_x, sc.render.resolution_y = 1668, round(1668 * FRAME[1] / FRAME[0])
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format, sc.render.image_settings.quality, sc.render.image_settings.color_mode = "WEBP", 95, "RGBA"
    sc.render.filepath = os.path.join(OUT, "safe.webp" if steel else "chest.webp")
    bpy.ops.render.render(write_still=True)
    k = (HIGH - DEEP) / HIGH            # (a square of the lining in the picture's units)
    print("SHOT chest: in squares of its lining, the picture", [round(v / k, 4) for v in FRAME], "its lining's top left at", [round((FRAME[0] / k - 12) / 2, 4), round((FRAME[1] / k - 7) / 2 + MID / k, 4)])


THINGS = {k: v for k, v in list(globals().items()) if callable(v) and k in (
    "koban", "omamori", "ooiri", "daruma", "hundred", "thousand", "soroban", "stars", "choko", "kokeshi", "ledger", "ticket", "coaster", "capsule", "feltcat",
    "postcard", "keyring", "bear", "knife", "bag", "chime", "crane", "marble", "hidariuma", "matchbox", "harmonica", "owner", "photo", "chest", "safe")}
THINGS["float"] = float_
for name, make in THINGS.items():
    if ONLY and name not in ONLY:
        continue
    if name == "photo" and not os.path.exists(os.path.join(ART, "photo.png")):
        print("SKIP photo")
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    make()
