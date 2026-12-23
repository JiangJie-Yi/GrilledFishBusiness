"""Words as a picture's mask (items 1869, 1887): a text's own outline filled into an (h, w) array, for a label painted into a model's picture
(numpy, row 0 at the bottom, as common.py's image() takes it). No mesh of letters, no picture on the disk."""
import math

import bmesh
import bpy
import numpy as np

_FONTS = {}


def font(path):
    if path not in _FONTS:
        _FONTS[path] = bpy.data.fonts.load(path)
    return _FONTS[path]


def text_mask(h, w, body, path, cx, cy, height, width=None, ss=3):
    """`body` in the font at `path`, its own box `height` px tall (and no wider than `width`), its middle at (cx, cy) px, as an (h, w) mask"""
    bpy.ops.object.text_add(location=(0, 0, 0))
    o = bpy.context.view_layer.objects.active
    o.data.body = body
    o.data.font = font(path)
    o.data.size = 1.0
    o.data.resolution_u = 8
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.view_layer.objects.active
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    tris = np.array([[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm.faces], np.float32)
    bm.free()
    bpy.data.objects.remove(o)
    lo, hi = tris.reshape(-1, 2).min(0), tris.reshape(-1, 2).max(0)
    k = height / (hi[1] - lo[1])
    if width:
        k = min(k, width / (hi[0] - lo[0]))
    q = ((tris - (lo + hi) / 2) * k + (cx, cy)) * ss
    m = np.zeros((h * ss, w * ss), np.float32)
    for t in q:
        x0, x1 = int(max(0, t[:, 0].min() - 1)), int(min(w * ss, t[:, 0].max() + 2))
        y0, y1 = int(max(0, t[:, 1].min() - 1)), int(min(h * ss, t[:, 1].max() + 2))
        if x1 <= x0 or y1 <= y0:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        d = [(t[(i + 1) % 3, 0] - t[i, 0]) * (Y - t[i, 1]) - (t[(i + 1) % 3, 1] - t[i, 1]) * (X - t[i, 0]) for i in range(3)]
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], ((d[0] >= 0) & (d[1] >= 0) & (d[2] >= 0)) | ((d[0] <= 0) & (d[1] <= 0) & (d[2] <= 0)))
    return m.reshape(h, ss, w, ss).mean(axis=(1, 3))


def lathe(bm, uvl, P, prof, seg, u0=0.0, u1=1.0, start=0.0, mat=0, hard=()):
    """a turned shape, its wall one ring of `seg` a point of `prof` (radius, height, the picture's v), up its outside, over its lip and down
    its inside (each quad facing out from it as it's run along); u from u0 to u1 round it from `start` (radians from +z toward +x). A point
    with a third v given as (v, v2) starts a new part of the picture there (v the end of the last, v2 the start of the next). `hard`: which of its
    points are a crease all round (the flat wall beside a rib stays flat in the light). The rings back"""
    rings = [[bm.verts.new(P(r * math.sin(start + 2 * math.pi * j / seg), y, r * math.cos(start + 2 * math.pi * j / seg))) for j in range(seg)] for (r, y, _) in prof]
    for i in range(len(prof) - 1):
        a, b = rings[i], rings[i + 1]
        va, vb = prof[i][2], prof[i + 1][2]
        va = va[1] if isinstance(va, tuple) else va
        vb = vb[0] if isinstance(vb, tuple) else vb
        for j in range(seg):
            k = (j + 1) % seg
            f = bm.faces.new((a[j], a[k], b[k], b[j]))
            f.smooth = True
            f.material_index = mat
            for lp, (t, v) in zip(f.loops, ((j, va), (j + 1, va), (j + 1, vb), (j, vb))):
                lp[uvl].uv = (u0 + (u1 - u0) * t / seg, v)
    for i in hard:
        for j in range(seg):
            bm.edges.get((rings[i][j], rings[i][(j + 1) % seg])).smooth = False
    return rings


def picture(path, target, cams, side=700):
    """a look at what's in the scene without the game: one picture from each of `cams`, side by side at `path`"""
    sc = bpy.context.scene
    names = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    sc.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in names else "BLENDER_EEVEE"
    sc.view_settings.view_transform = "Standard"
    for rot, energy in (((0.7, 0.25, 0.5), 2.6), ((1.0, -0.3, 3.4), 1.2)):
        lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
        lt.data.energy = energy
        lt.rotation_euler = rot
        bpy.context.collection.objects.link(lt)
    world = bpy.data.worlds.new("Look")
    world.color = (0.32, 0.31, 0.3)
    sc.world = world
    sc.render.resolution_x = sc.render.resolution_y = side
    cam = bpy.data.objects.new("Look", bpy.data.cameras.new("Look"))
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 60
    shots = []
    for i, at in enumerate(cams):
        cam.location = at
        cam.rotation_euler = (target - at).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = path + ".%d.png" % i
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(sc.render.filepath)
        px = np.zeros(side * side * 4, np.float32)
        im.pixels.foreach_get(px)
        shots.append(px.reshape(side, side, 4))
    out = np.concatenate(shots, 1)
    im = bpy.data.images.new("look", out.shape[1], side)
    im.pixels.foreach_set(out.ravel())
    im.filepath_raw = path
    im.file_format = "PNG"
    im.save()
