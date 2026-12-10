"""The cockroach (roach.glb, node "Roach"; items 1390 and 1408, the owner's, 2026-12-09 and 12-10: a cockroach.glb put in public/models,
「取代掉原本的蟑螂」, then 「蟑螂 1,500 面 也太多，100面即可，然後看能不能一隻模型 多用，有點像是特效的用法，省資源」): the owner's model ("Cockroach"
by CK, Sketchfab, CC BY 4.0: 29,454 triangles on 31 bones, three 1024 pictures; read where the owner put it, never written to) made again
as 96 triangles and one 256 picture, its colours the original's own.

Its shape, measured off the original in its rest pose (its units: 2.19 long from its head to its wings' tips): a shell of nine sections of
four points (head, shield, wings; flat between the shoulders, as its folded wings are), its belly under it a shallow hull closed at both
ends, six legs of two quads and a point each, flat ribbons over the original's legs as seen from above, two feelers, the two
spikes at its tail. It stands lower than the original does (LOWER): running, a cockroach's belly is all but on the floor.

Its picture: the original drawn straight down, its shell alone and its left legs alone (its own picture's colours, no light on them), each
in a corner of the 256, spread out past its edges so nothing of the background comes in. The right legs use the left ones'. A soft sheen is
painted along the wings, on the shield and the head: the original's gloss (its roughness picture), which the game's toon shading hasn't.

Each leg and each feeler is a node of its own, its origin at its root, so the game can swing it there (guestbar/pests.tsx: every cockroach
about is written into one mesh, one draw for them all).

Run:
    blender -b --factory-startup --python blender/roach.py -- <project path> [the owner's .glb] [folder for looks]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = argv[1] if len(argv) > 1 else os.path.join(PROJECT, "public", "models", "cockroach.glb")
LOOK = argv[2] if len(argv) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---- the owner's, as it rests (its head toward -y, its feet on z 0), in its loose parts
bpy.ops.import_scene.gltf(filepath=SRC)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
arm.data.pose_position = "REST"
skin = next(o for o in bpy.data.objects if o.type == "MESH" and len(o.data.polygons) > 1000)
bpy.context.view_layer.update()
ev = skin.evaluated_get(bpy.context.evaluated_depsgraph_get())
rest = bpy.data.meshes.new_from_object(ev)
rest.transform(ev.matrix_world)
groups = [g.name for g in skin.vertex_groups]
held = [groups[max(v.groups, key=lambda q: q.weight).group] if v.groups else "" for v in skin.data.vertices]
par = list(range(len(rest.vertices)))


def find(a):
    while par[a] != a:
        par[a] = par[par[a]]
        a = par[a]
    return a


at = {}
for v in rest.vertices:   # (points at one place are one: the .glb splits them at its picture's seams)
    k = tuple(round(c, 5) for c in v.co)
    if k in at:
        par[find(v.index)] = find(at[k])
    else:
        at[k] = v.index
for e in rest.edges:
    par[find(e.vertices[0])] = find(e.vertices[1])
parts = {}
for v in rest.vertices:
    parts.setdefault(find(v.index), []).append(v.index)
shell_v, legs_v = set(), set()
for vs in parts.values():
    co = np.array([rest.vertices[i].co[:] for i in vs])
    lo, hi = co.min(0), co.max(0)
    legs = sum("leg" in held[i] for i in vs) > len(vs) / 2
    if legs:
        if lo[0] > 0:
            legs_v.update(vs)
    elif hi[2] > 1.0 or lo[1] < -0.40 or (lo[1] > 1.5 and len(vs) < 600):
        pass   # (its feelers, its mouth's, its tail's spikes: none of them in the shell's picture)
    else:
        shell_v.update(vs)
print("SOURCE", len(rest.polygons), "faces,", len(parts), "parts; the shell's points", len(shell_v), "the left legs'", len(legs_v))


def only(name, keep):
    me = rest.copy()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in keep], context="VERTS")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    return o


shell_src, legs_src = only("shell", shell_v), only("legs", legs_v)
src_all = only("all", set(range(len(rest.vertices))))
for o in bpy.data.objects:
    o.hide_render = True

# ---- the picture: each straight down, its own picture's colours alone
SIZE = 256
PX = 111.0   # (texels to one of the original's units: the shell 249 long)
OVER = 4     # (drawn so many times finer, then brought down)
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.light = "FLAT"
sc.display.shading.color_type = "TEXTURE"
sc.display.render_aa = "8"
sc.view_settings.view_transform = "Standard"
sc.render.film_transparent = True
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGBA"
cam = bpy.data.objects.new("down", bpy.data.cameras.new("down"))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.type = "ORTHO"
TMP = LOOK or bpy.app.tempdir
os.makedirs(TMP, exist_ok=True)


def down(obj, x0, x1, y0, y1, name):
    """`obj` from straight above, x0..x1 by y0..y1, PX texels to a unit: its colours (rows from y1 down, sRGB) and how much of each texel it's in"""
    obj.hide_render = False
    w, h = round((x1 - x0) * PX), round((y1 - y0) * PX)
    sc.render.resolution_x, sc.render.resolution_y = w * OVER, h * OVER
    cam.data.ortho_scale = max(w, h) / PX
    cam.location = (x0 + w / PX / 2, y1 - h / PX / 2, 10)
    cam.rotation_euler = (0, 0, 0)
    sc.render.filepath = os.path.join(TMP, "down-" + name + ".png")
    bpy.ops.render.render(write_still=True)
    obj.hide_render = True
    im = bpy.data.images.load(sc.render.filepath)
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], 4)[::-1]
    bpy.data.images.remove(im)
    al = a[..., 3:4]
    s = (a[..., :3] ** 2.2 * al).reshape(h, OVER, w, OVER, 3).sum((1, 3))
    k = al.reshape(h, OVER, w, OVER, 1).sum((1, 3))
    return np.where(k > 0, (s / np.maximum(k, 1e-6)) ** (1 / 2.2), 0).astype(np.float32), k[..., 0] / (OVER * OVER)


def spread(rgb, have):
    """its colours out past its edges: each empty texel its filled neighbours' mean, a ring at a time"""
    c, have = rgb.copy(), have.copy()
    for _ in range(SIZE * 2):
        pc, ph = np.pad(c, ((1, 1), (1, 1), (0, 0))), np.pad(have, 1)
        acc, cnt = np.zeros_like(c), np.zeros(have.shape, np.float32)
        for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
            h = ph[dy:dy + have.shape[0], dx:dx + have.shape[1]]
            acc += pc[dy:dy + have.shape[0], dx:dx + have.shape[1]] * h[..., None]
            cnt += h
        g = ~have & (cnt > 0)
        if not g.any():
            break
        c[g] = acc[g] / cnt[g][:, None]
        have |= g
    return c


# (each piece's x0, x1, y0, y1 in the original's units, and where its top left texel goes)
REG = {"shell": (-0.425, 0.425, -0.42, 1.82), "back": (0.24, 1.04, 0.86, 2.06), "front": (0.06, 0.76, -0.57, 0.02), "middle": (0.16, 1.05, 0.27, 0.64)}
AT = {"shell": (3, 3), "back": (104, 3), "front": (104, 142), "middle": (104, 212)}
atlas, cover = np.zeros((SIZE, SIZE, 3), np.float32), np.zeros((SIZE, SIZE), bool)
for key, (x0, x1, y0, y1) in REG.items():
    rgb, al = down(shell_src if key == "shell" else legs_src, x0, x1, y0, y1, key)
    h, w = al.shape
    if key == "shell":
        yy, xx = np.mgrid[0:h, 0:w]
        X, Y = x0 + (xx + 0.5) / PX, y1 - (yy + 0.5) / PX
        # (the sheen: along each wing's crown, on the shield, on the head: x, y, how wide, how long, how strong)
        sheen = np.zeros((h, w), np.float32)
        for sx, sy, rx, ry, k in ((0.17, 0.90, 0.055, 0.42, 0.30), (-0.17, 0.90, 0.055, 0.42, 0.30), (0.13, 0.03, 0.06, 0.05, 0.20),
                                  (-0.13, 0.03, 0.06, 0.05, 0.20), (0.0, -0.20, 0.06, 0.04, 0.30)):
            sheen += k * np.exp(-(((X - sx) / rx) ** 2 + ((Y - sy) / ry) ** 2))
        rgb = rgb * (1 - sheen[..., None]) + np.array([1.0, 0.84, 0.72], np.float32) * sheen[..., None]
        # (and darker in toward its edge, where the shell turns down)
        m, dist = al > 0.5, np.zeros((h, w), np.float32)
        for _ in range(8):
            dist += m
            p = np.pad(m, 1)
            m = m & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        rgb = rgb * (0.70 + 0.30 * dist / 8)[..., None]
    ax, ay = AT[key]
    assert ax + w <= SIZE and ay + h <= SIZE and not cover[ay:ay + h, ax:ax + w].any(), (key, ax + w, ay + h)
    atlas[ay:ay + h, ax:ax + w] = spread(rgb, al > 0.5)
    cover[ay:ay + h, ax:ax + w] = True
    print("PICTURE", key, w, "x", h, "at", ax, ay, "of it", round(float((al > 0.5).mean()), 3))
# (a dark patch for its belly, its feelers and its tail's spikes: the near-black of its head)
DK = (215, 152, 30, 46)
assert not cover[DK[1]:DK[1] + DK[3], DK[0]:DK[0] + DK[2]].any()
atlas[DK[1]:DK[1] + DK[3], DK[0]:DK[0] + DK[2]] = (0.16, 0.075, 0.05)
cover[DK[1]:DK[1] + DK[3], DK[0]:DK[0] + DK[2]] = True
atlas = np.clip(spread(atlas, cover), 0, 1)
DARK_UV = ((DK[0] + DK[2] / 2) / SIZE, 1 - (DK[1] + DK[3] / 2) / SIZE)


def uv_at(key, x, y):
    x0, x1, y0, y1 = REG[key]
    x, y = min(max(x, x0 + 0.01), x1 - 0.01), min(max(y, y0 + 0.01), y1 - 0.01)   # (a leg's root, in under the shell, is off its picture)
    ax, ay = AT[key]
    return ((ax + (x - x0) * PX) / SIZE, 1 - (ay + (y1 - y) * PX) / SIZE)


img = bpy.data.images.new("roach", SIZE, SIZE)
img.pixels.foreach_set(np.dstack([atlas, np.ones((SIZE, SIZE), np.float32)])[::-1].astype(np.float32).ravel())
img.pack()
mat = bpy.data.materials.new("Roach")
mat.use_nodes = True
tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = img
bsdf = mat.node_tree.nodes["Principled BSDF"]
mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.5
mat.use_backface_culling = False   # (its legs are flat: seen from either side)

# ---- the low one: in the original's units, then at the size it's drawn (the bar's units: 5.6 cm from its head to its wings' tips, as the
# one before was)
S = 0.056 / 2.185
LOWER = 0.30
tree = BVHTree.FromPolygons([v.co for v in shell_src.data.vertices], [p.vertices for p in shell_src.data.polygons])


def top_at(x, y):
    hit = tree.ray_cast(Vector((x, y, 5)), Vector((0, 0, -1)))[0]
    return None if hit is None else hit.z - LOWER


made, total = [], 0


def piece(name, pts, faces, uvs, facing, root=(0, 0, 0), smooth=False):
    """a node of `pts` (the original's units, its origin at `root`), each face turned to face `facing` (one way for all, or a list of each's)"""
    global total
    me = bpy.data.meshes.new(name)
    r = Vector(root)
    bm = bmesh.new()
    vs = [bm.verts.new((Vector(p) - r) * S) for p in pts]
    uvl = bm.loops.layers.uv.new("UVMap")
    for k, f in enumerate(faces):
        bf = bm.faces.new([vs[i] for i in f])
        bf.normal_update()
        if bf.normal.dot(Vector(facing[k] if isinstance(facing, list) else facing)) < 0:
            bf.normal_flip()
        bf.smooth = smooth
        for lp in bf.loops:
            lp[uvl].uv = uvs[vs.index(lp.vert)]
        total += len(f) - 2
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    o.location = r * S
    sc.collection.objects.link(o)
    made.append(o)
    return o


UP = (0, 0, 1)
# (the shell: each section's place along it, half its width; its shoulders at SH of that; the head's two lower than the original's, bent down)
SECT = [(-0.395, 0.062), (-0.215, 0.166), (-0.105, 0.152), (0.085, 0.312), (0.345, 0.282), (0.720, 0.388), (1.250, 0.378), (1.620, 0.250), (1.790, 0.092)]
HEAD = {0: (0.30, 0.18), 1: (0.50, 0.30)}
SH = 0.56
pts, uvs, faces, tops = [], [], [], []
for i, (y, w) in enumerate(SECT):
    z = [top_at(s * SH * w, y) for s in (-1, 1)] + [top_at(s * 0.94 * w, y) for s in (-1, 1)]
    zt = max([q for q in z[:2] if q is not None] or [0.5])
    ze = min([q for q in z[2:] if q is not None] or [zt - 0.06])
    if i in HEAD:
        zt, ze = HEAD[i]
    ze = min(ze, zt - 0.05)
    tops.append((zt, ze))
    pts += [(-w, y, ze), (-SH * w, y, zt), (SH * w, y, zt), (w, y, ze)]
    uvs += [uv_at("shell", -w * 0.98, y), uv_at("shell", -SH * w, y), uv_at("shell", SH * w, y), uv_at("shell", w * 0.98, y)]
    print("SECTION", y, w, "top", round(zt, 3), "edge", round(ze, 3))
for i in range(len(SECT) - 1):
    faces += [(4 * i + k, 4 * i + k + 1, 4 * i + k + 5, 4 * i + k + 4) for k in range(3)]
body = piece("RoachShell", pts, faces, uvs, UP, smooth=True)
# (its face; its belly, a shallow hull hung inside the shell's edge: its rim's six points, its keel's two, closed at its front and its back;
# its tail's spikes: all dark)
pts = [(-0.062, -0.396, 0.18), (0.062, -0.396, 0.18), (0.035, -0.396, 0.30), (-0.035, -0.396, 0.30)]
faces, ways = [(0, 1, 2, 3)], [(0, -1, 0)]
RIM = [(0.115, -0.17, 0.40), (0.25, 0.36, tops[4][1] + 0.02), (0.225, 1.60, tops[7][1] + 0.01)]
n = len(pts)
pts += [(s * x, y, z) for s in (-1, 1) for x, y, z in RIM] + [(0, 0.06, 0.07), (0, 1.22, 0.07)]
K1, K2 = n + 6, n + 7
for s, a in ((-1, n), (1, n + 3)):
    faces += [(a, a + 1, K1), (a + 1, a + 2, K2, K1)]
    ways += [(s, 0, -0.5), (s, 0, -0.5)]
faces += [(n, n + 3, K1), (n + 2, n + 5, K2)]
ways += [(0, -1, -0.5), (0, 1, -0.5)]
for s in (-1, 1):
    n = len(pts)
    pts += [(s * 0.14, 1.56, tops[7][1] - 0.02), (s * 0.20, 1.52, tops[7][1] - 0.02), (s * 0.43, 1.91, 0.30)]
    faces.append((n, n + 1, n + 2))
    ways.append(UP)
piece("RoachUnder", pts, faces, [DARK_UV] * len(pts), ways)


def ribbon(name, line, half, uv):
    """a flat strip along `line` (its points' x, y and height, the last its tip), `half` as wide at each but the tip, its width level"""
    p = [Vector(q) for q in line]
    out, faces = [], []
    for i in range(len(p) - 1):
        a = p[i] - p[i - 1] if i > 0 else p[1] - p[0]
        b = p[i + 1] - p[i]
        d = Vector((a.x, a.y, 0)).normalized() + Vector((b.x, b.y, 0)).normalized()
        n = Vector((-d.y, d.x, 0)).normalized()
        out += [tuple(p[i] + n * half[i]), tuple(p[i] - n * half[i])]
    out.append(tuple(p[-1]))
    for i in range(len(p) - 2):
        faces.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    n = len(p) - 2
    faces.append((2 * n, 2 * n + 1, 2 * n + 2))
    uvs = [uv(q) for q in out]
    for side, s in (("L", 1), ("R", -1)):
        piece(name + side, [(s * q[0], q[1], q[2]) for q in out], faces, uvs, UP, root=(s * line[0][0], line[0][1], line[0][2]))


# (each leg's line over the original's as seen from above: its hip in its belly, its knee, its ankle, its tip; their heights its own)
LEGS = {"front": [(0.05, -0.04, 0.30), (0.46, -0.175, 0.40), (0.505, -0.335, 0.17), (0.70, -0.51, 0.0)],
        "middle": [(0.09, 0.36, 0.28), (0.575, 0.366, 0.42), (0.705, 0.470, 0.19), (1.005, 0.558, 0.0)],
        "back": [(0.11, 0.79, 0.26), (0.63, 1.21, 0.42), (0.735, 1.595, 0.20), (0.99, 2.012, 0.0)]}
for key, name in (("front", "RoachLegF"), ("middle", "RoachLegM"), ("back", "RoachLegB")):
    ribbon(name, LEGS[key], (0.052, 0.056, 0.044), lambda q, key=key: uv_at(key, q[0], q[1]))
ribbon("RoachFeeler", [(0.115, -0.30, 0.40), (0.46, -0.80, 0.62), (0.95, -1.20, 0.58)], (0.024, 0.017), lambda q: DARK_UV)
co = [o.location + v.co for o in made for v in o.data.vertices]
print("ROACH_TRIS", total, "nodes", [o.name for o in made])
print("ROACH_BOUNDS", [round(min(c[i] for c in co), 4) for i in range(3)], [round(max(c[i] for c in co), 4) for i in range(3)])

# ---- looks: the original and the low one, the same camera
if LOOK:
    cp = bpy.data.images.new("atlas_look", SIZE, SIZE)
    cp.pixels.foreach_set(np.dstack([atlas, np.ones((SIZE, SIZE), np.float32)])[::-1].astype(np.float32).ravel())
    cp.filepath_raw = os.path.join(LOOK, "atlas.png")
    cp.file_format = "PNG"
    cp.save()
    sc.render.film_transparent = False
    sc.world = bpy.data.worlds.new("w")
    sc.display.shading.background_type = "VIEWPORT"
    sc.display.shading.background_color = (0.62, 0.60, 0.55)
    sc.render.resolution_x = sc.render.resolution_y = 700
    for name, d, up in (("top", (0, 0, 1), "Y"), ("quarter", (0.8, -1, 0.9), "Y"), ("side", (1, 0, 0.25), "Y"), ("behind", (-0.6, 1, 0.7), "Y"), ("front", (0.1, -1, 0.35), "Y")):
        for who, objs, k in (("orig", [src_all], 1.0), ("low", made, S)):
            for o in bpy.data.objects:
                o.hide_render = o not in objs
            sc.display.shading.light = "STUDIO" if name != "top" else "FLAT"
            c = Vector((0, 0.45, 0.55 if who == "orig" else 0.25)) * k
            cam.data.ortho_scale = 3.6 * k
            cam.data.clip_start, cam.data.clip_end = 0.0001, 100
            cam.location = c + Vector(d).normalized() * 6 * k
            cam.rotation_euler = (c - cam.location).to_track_quat("-Z", up).to_euler()
            sc.render.filepath = os.path.join(LOOK, "%s-%s.png" % (name, who))
            bpy.ops.render.render(write_still=True)

# ---- the original let go of, and out
for o in [o for o in bpy.data.objects if o not in made]:
    bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.armatures, bpy.data.actions, bpy.data.cameras):
    for d in list(coll):
        if d.users == 0:
            coll.remove(d)
for o in made:
    o.hide_render = False
root = bpy.data.objects.new("Roach", None)
sc.collection.objects.link(root)
for o in made:
    o.parent = root
export_dish(root, made + [root], os.path.join(PROJECT, "public", "models", "roach.glb"), os.path.join(PROJECT, "blender", "roach.blend"), None, ladder=False)
print("ROACH_DONE")
