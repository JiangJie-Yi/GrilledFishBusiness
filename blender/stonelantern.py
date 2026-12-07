"""The stone lantern before the door (stoneLantern.glb, node "StoneLantern"; item 1260, the owner's, 2026-12-07: 「我在 `public/models` 有新增
`japanese_stone_lantern.glb`，幫我放置在紅圈這，然後把文字「春日社」拿掉，記得重新拓鋪後改檔名。」): the owner's model ("Japanese Stone
Lantern" by Sahir Virmani, Sketchfab, CC BY 4.0: 3,140 triangles, thirteen 1024 pictures; kept in blender/sources/stonelantern/, out of
public/ and out of git) made again as the shop's models are: a clean low-poly mesh of quads over its measured shape, its colour baked from it
into one 1024 picture (as the shop's own beckoning cat is, ownluckycat.py).

Its shape, measured off the original (metres, its axis at 0, its foot at 0; 1.46 tall): a square stone foot and a second step on it, a
cushion sloping up to a square post that narrows to a waist and flares to a rounded head, a square platform; on that a wooden fire box,
a crossed frame (井桁) at its foot and at its head whose bars run on past the corners, a post at each crossing and four paper windows between
them (the lattice is the picture's); a thin square roof whose eaves lift toward the corners, rising gently to a round finial. 19 square
rings make the stone from the foot to the platform, the box only its faces that can be seen (its frames, posts, jambs and papers: built
first as a solid frame round windows set into it, where the original has none, half its faces found nothing to bake), the roof four rings
of 16 (the eave's lift along each side kept), the finial a lathe of 8 closed by a ladder, never a fan. 558 triangles, quads cut so that no
point is in more than 9.

Its foot drawn in (item 1317, the owner's, 2026-12-07: 「石燈籠下盤瘦一些」): the foot, the step on it and the cushion up to the post a quarter
narrower than the original's (SLIM), after the bake, so the picture's the original's, each point's colour going with it; the post and all
above it as they were.

The 春日社 cut down the post's four faces: painted out of the stone's picture before the bake (the cut found in the stone's normal map,
inside the post's text column; filled with the stone round it, its broad colour from a blur that leaves the cut out and its grain from a
stretch of the same face below the writing and of the next face), so none of it is baked.

Run:
    blender -b --factory-startup --python blender/stonelantern.py -- <project path> [source .glb] [folder for looks]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, ladder_fill  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = argv[1] if len(argv) > 1 else os.path.join(PROJECT, "blender", "sources", "stonelantern", "japanese_stone_lantern.glb")
LOOK = argv[2] if len(argv) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- the owner's model, in metres: its axis at 0, its foot at 0 (it's in centimetres)
bpy.ops.import_scene.gltf(filepath=SRC)
src = [o for o in bpy.data.objects if o.type == "MESH"]
world = {o: o.matrix_world.copy() for o in src}
pts = [world[o] @ v.co for o in src for v in o.data.vertices]
lo = Vector([min(p[i] for p in pts) for i in range(3)])
hi = Vector([max(p[i] for p in pts) for i in range(3)])
to_m = Matrix.Scale(0.01, 4) @ Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))
for o in src:
    o.parent = None
    o.data.transform(to_m @ world[o])
    o.matrix_world = Matrix.Identity(4)
for o in [o for o in bpy.data.objects if o.type != "MESH"]:
    bpy.data.objects.remove(o)
print("SOURCE", [o.name for o in src], "tall", round((hi.z - lo.z) * 0.01, 4))


sc = bpy.context.scene
# ---- looks (with a folder for them): the original's post with the writing painted out, and the low-poly, textured
def shot(name, objs, target, az, el, scale, light="STUDIO"):
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.hide_render = o not in objs
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = light
    sc.display.shading.color_type = "TEXTURE"
    sc.display.shading.show_backface_culling = True
    sc.render.resolution_x, sc.render.resolution_y = 700, 900
    cam = bpy.data.objects.get("look") or bpy.data.objects.new("look", bpy.data.cameras.new("look"))
    if cam.name not in sc.collection.objects:
        sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = scale
    a, e = math.radians(az), math.radians(el)
    tv = Vector(target)
    cam.location = tv + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * 4
    cam.rotation_euler = (tv - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(LOOK, name)
    bpy.ops.render.render(write_still=True)


if LOOK:
    os.makedirs(LOOK, exist_ok=True)
    shot("orig-post-before.png", src, (0, 0, 0.45), 0, 0, 0.5, "FLAT")
    shot("orig-post-before-side.png", src, (0, 0, 0.45), 90, 0, 0.5, "FLAT")


# ---- 春日社 painted out of the stone's picture
def picture(img):
    a = np.empty(img.size[0] * img.size[1] * 4, np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(img.size[1], img.size[0], 4)[::-1].copy()   # (rows top first, as the picture is)


def box(a, r, axis):
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis, dtype=np.float64)
    n = a.shape[axis]
    return ((np.take(c, np.arange(2 * r + 1, n + 2 * r + 1), axis=axis) - np.take(c, np.arange(0, n), axis=axis)) / (2 * r + 1)).astype(np.float32)


def blur(a, r, passes=3):
    for _ in range(passes):
        a = box(box(a, r, 0), r, 1)
    return a


def nblur(img, w, r):
    """a blur that only takes from where `w` is (the stone round a hole, the hole left out)"""
    w3 = w[..., None].astype(np.float32)
    return blur(img * w3, r) / np.maximum(blur(w3, r), 1e-6)


def grow(m, r):
    return blur(m.astype(np.float32), r, 1) > 1e-4


def pieces(m):
    """the 8-connected pieces of a (sparse) mask: each its rows and columns"""
    ys, xs = np.nonzero(m)
    at = {(y, x): i for i, (y, x) in enumerate(zip(ys.tolist(), xs.tolist()))}
    seen = np.zeros(len(ys), bool)
    out = []
    for s0 in range(len(ys)):
        if seen[s0]:
            continue
        seen[s0] = True
        stack, got = [s0], []
        while stack:
            i = stack.pop()
            got.append(i)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    j = at.get((int(ys[i]) + dy, int(xs[i]) + dx))
                    if j is not None and not seen[j]:
                        seen[j] = True
                        stack.append(j)
        out.append((ys[got], xs[got]))
    return out


stone = next(o for o in src if "stone" in o.name)
snt = stone.active_material.node_tree
base_img = next(n.image for n in snt.nodes if n.type == "TEX_IMAGE" and any(l.to_socket.name == "Base Color" for l in n.outputs["Color"].links))
nrm_img = next(n.image for n in snt.nodes if n.type == "TEX_IMAGE" and any(l.to_node.type == "NORMAL_MAP" for l in n.outputs["Color"].links))
W, H = base_img.size
# (which of the picture is on the stone at all: its UV triangles filled in)
on = np.zeros((H, W), bool)
sme = stone.data
sme.calc_loop_triangles()
suv = sme.uv_layers.active.data
for t in sme.loop_triangles:
    P = np.array([[suv[li].uv[0] * W, (1 - suv[li].uv[1]) * H] for li in t.loops])
    x0, y0 = np.floor(P.min(0)).astype(int)
    x1, y1 = np.ceil(P.max(0)).astype(int)
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W - 1), min(y1, H - 1)
    if x1 < x0 or y1 < y0:
        continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    (ax, ay), (bx, by), (qx, qy) = P
    d = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy)
    if abs(d) < 1e-12:
        continue
    l1 = ((by - qy) * (gx - qx) + (qx - bx) * (gy - qy)) / d
    l2 = ((qy - ay) * (gx - qx) + (ax - qx) * (gy - qy)) / d
    on[y0:y1 + 1, x0:x1 + 1] |= (l1 >= -0.02) & (l2 >= -0.02) & (1 - l1 - l2 >= -0.02)
col = picture(base_img)
nrm = picture(nrm_img)[..., :3] * 2 - 1
cut_depth = np.sqrt(nrm[..., 0] ** 2 + nrm[..., 1] ** 2)   # (how far the surface turns from flat: the cut's walls)
# (the post's four faces are four strips side by side in the picture, the writing upside down down each one's middle: its column, the cut's
# rows, and the rows below it that are plain stone)
POST_FACES = [(40, 220), (295, 475), (550, 730), (805, 985)]
MIDS = [(a + b) // 2 for a, b in POST_FACES]
TEXT_ROWS, PLAIN_ROWS = (688, 852), (860, 970)
cut = np.zeros((H, W), bool)
boxes = []
# (the cut looked for a little in from the island's edge: the normal map jumps at its seams, read as cut, and the hole reached the edge)
inner = on & ~grow(~on, 4)
for cx in MIDS:
    xa, xb = cx - 34, cx + 34
    plain = cut_depth[PLAIN_ROWS[0]:PLAIN_ROWS[1], xa:xb][on[PLAIN_ROWS[0]:PLAIN_ROWS[1], xa:xb]]
    thr = max(0.3, float(np.percentile(plain, 99.5)) * 1.1)   # (over the granite's own grain)
    m = np.zeros((H, W), bool)
    band_mask = np.zeros((H, W), bool)
    band_mask[TEXT_ROWS[0]:TEXT_ROWS[1], xa:xb] = True
    # (the strokes, not the granite's own bumps: those are specks of a few texels, a stroke's piece is 20 or more)
    m[:] = False
    for py, px_ in pieces(m0 := ((cut_depth > thr) & inner & band_mask)):
        if len(py) >= 20:
            m[py, px_] = True
    ys, xs = np.nonzero(m)
    boxes.append((int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())))
    cut |= m
hole = grow(cut, 9) & on   # (the cut and the shading round it)
alpha = np.clip(blur(hole.astype(np.float32), 2, 2) * 1.6, 0, 1) * on
# (the broad colour from well clear of the cut: its shading reaches some 15 texels round it, and taken in, it left a dark ghost of the
# writing)
# (and from the post's own face only: in the picture the face runs on into the cushion below it, a darker stone (rows above 694), and the
# next island over is a dark one; both taken in, the writing's place came out a dark cloud)
post_face = np.zeros((H, W), bool)
for cx in MIDS:
    post_face[694:992, cx - 50:cx + 51] = True
keep = on & post_face & ~grow(cut, 20)
near, far = nblur(col[..., :3], keep, 18), nblur(col[..., :3], keep, 45)
sure = np.clip(blur(keep[..., None].astype(np.float32), 18) / 0.15, 0, 1)   # (how much stone the near blur had to go on)
broad = near * sure + far * (1 - sure)
grain = col[..., :3] - nblur(col[..., :3], on, 14)
fill = col[..., :3].copy()


def grain_from(a, row, cols, mid):
    """`a` (the grain, or the normals) along a row at `cols`; where that's off the stone (near its edge: smooth streaks there), the column
    mirrored about the face's middle; off it too, none (nan)"""
    alt = np.clip(2 * mid - cols, 0, W - 1)
    ok, ok2 = inner[row, cols], inner[row, alt]
    return np.where(ok[:, None], a[row, cols], np.where(ok2[:, None], a[row, alt], np.nan))


# (the normal map's the same way: the cut's walls taken out of it too, or the bake would carry the writing's relief over the painted stone;
# its holes filled with the same stretches' bumps as they are (a normal has no broad colour to keep: it's the granite's grain all through))
npx = picture(nrm_img)
nfill = npx[..., :3].copy()
for i, (bx0, by0, bx1, by1) in enumerate(boxes):
    cx, cn = MIDS[i], MIDS[(i + 1) % 4]
    xs = np.arange(bx0 - 12, bx1 + 13)
    top = by0 - 12
    for y in range(top, by1 + 13):
        k = y - top
        # (the grain from below the writing: the hole's first rows from this face's, read upward from where it's widest, toward its waist;
        # the rest from the next face's the same way; the two faded into each other over 25 rows)
        f = (k - 95) / 25.0
        for src_a, dst, flat in ((grain, fill, 0.0), (npx[..., :3], nfill, None)):
            ga = grain_from(src_a, PLAIN_ROWS[1] - min(k, 110), xs, cx) if k < 120 else None
            gb = grain_from(src_a, PLAIN_ROWS[1] - max(k - 95, 0), xs - cx + cn, cn) if k >= 95 else None
            if ga is not None and gb is not None:
                g = np.where(np.isnan(ga), gb, np.where(np.isnan(gb), ga, ga * (1 - f) + gb * f))
            else:
                g = ga if ga is not None else gb
            if flat is None:   # (the normals: as they are, flat where neither stretch is on the stone)
                dst[y, xs] = np.where(np.isnan(g), np.array([0.5, 0.5, 1.0], np.float32), g)
            else:
                dst[y, xs] = broad[y, xs] + np.nan_to_num(g, nan=flat)
before, nbefore = col[..., :3].copy(), npx[..., :3].copy()
col[..., :3] = np.clip(col[..., :3] * (1 - alpha[..., None]) + fill * alpha[..., None], 0, 1)
npx[..., :3] = npx[..., :3] * (1 - alpha[..., None]) + nfill * alpha[..., None]
nrm_img.pixels.foreach_set(npx[::-1].astype(np.float32).ravel())
nrm_img.update()
if LOOK:
    # (each face's strip: before, after, and where it's on the stone (grey), the cut (white), the hole's edge (red), twice the size)
    for i, (a, b) in enumerate(POST_FACES):
        ov = np.dstack([on * 0.3 + cut * 0.7 + (alpha > 0) * (alpha < 0.99) * 0.6, on * 0.3 + cut * 0.7, on * 0.3 + cut * 0.7])
        pan = np.concatenate([before[620:900, a:b], col[620:900, a:b, :3], np.clip(ov[620:900, a:b], 0, 1),
                              nbefore[620:900, a:b], npx[620:900, a:b, :3]], axis=1)
        pan = np.repeat(np.repeat(pan, 2, 0), 2, 1).astype(np.float32)
        pi = bpy.data.images.new("paint_look", pan.shape[1], pan.shape[0])
        pi.pixels.foreach_set(np.dstack([pan, np.ones(pan.shape[:2], np.float32)])[::-1].ravel())
        pi.filepath_raw = os.path.join(LOOK, "paint-%d.png" % i)
        pi.file_format = "PNG"
        pi.save()
        bpy.data.images.remove(pi)
base_img.pixels.foreach_set(col[::-1].ravel())
base_img.update()
print("WRITING_PAINTED_OUT", boxes, "texels", int((alpha > 0).sum()))


# ---- the low-poly lantern
bm = bmesh.new()
made = {}


def vert(co):
    key = tuple(round(c, 6) for c in co)
    v = made.get(key)
    if v is None:
        v = made[key] = bm.verts.new(co)
    return v


def square(h, z):
    """a square ring of `h` either side of the axis at `z`, its corners going round anticlockwise seen from above"""
    return [vert((x, y, z)) for x, y in ((h, -h), (h, h), (-h, h), (-h, -h))]


def band(A, B):
    """the faces between two rings of as many points (A first along the shape's profile; facing out)"""
    n = len(A)
    return [bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k])) for k in range(n)]


def turn(p0, p1, p2):
    """how far a profile turns at p1 (degrees)"""
    a = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    b = math.atan2(p2[1] - p1[1], p2[0] - p1[0])
    d = abs(math.degrees(b - a)) % 360
    return min(d, 360 - d)


def edges_of(ring):
    n = len(ring)
    return [bm.edges.get((ring[k], ring[(k + 1) % n])) for k in range(n)]


def sharp(es):
    for e in es:
        if e is not None:
            e.smooth = False


# (the stone, foot to platform: (half its width, height); the post's 9 rings from its foot to its head's rim follow its curve)
STONE = [(0.3201, 0.000), (0.3201, 0.117), (0.2425, 0.130), (0.2425, 0.224), (0.1852, 0.252), (0.1331, 0.270), (0.1331, 0.296),
         (0.1107, 0.419), (0.0918, 0.500), (0.0734, 0.580), (0.0625, 0.646), (0.0641, 0.698), (0.0795, 0.765), (0.1080, 0.836),
         (0.1294, 0.867), (0.1017, 0.908), (0.1601, 0.915), (0.1601, 0.961), (0.1499, 0.969)]
rings = [square(h, z) for h, z in STONE]
stone_faces = []
for i in range(len(rings) - 1):
    stone_faces += band(rings[i], rings[i + 1])
    for k in range(4):
        sharp([bm.edges.get((rings[i][k], rings[i + 1][k]))])   # (its corners)
for i, ring in enumerate(rings):
    if i in (0, len(rings) - 1) or turn(STONE[i - 1], STONE[i], STONE[i + 1]) > 30:
        sharp(edges_of(ring))
for f in stone_faces:
    f.smooth = True

# (the fire box, as the owner's is made: a crossed frame (井桁) at its foot and another at its head, two pairs of bars 2.4 cm square in
# plan and 2.5 cm deep that cross at the corners and run on 2.5 cm past them; a 2.4 cm post standing at each crossing; and between the
# posts, the lattice and its paper, 1 cm in from the posts' outsides. Only what can be seen is built: nothing inside the paper, nothing
# under the posts, no underside to the foot's bars (they stand on the platform's top, which is closed under them) and no top to the
# head's (they go up into the roof))
P0, P1, LAT, REACH = 0.0990, 0.1233, 0.1130, 0.1480
SILL_Z0, SILL_Z1, HEAD_Z0, HEAD_Z1 = 0.969, 0.994, 1.285, 1.310
SIDES = [(Vector((1, 0, 0)), Vector((0, 1, 0))), (Vector((0, 1, 0)), Vector((-1, 0, 0))),
         (Vector((-1, 0, 0)), Vector((0, -1, 0))), (Vector((0, -1, 0)), Vector((1, 0, 0)))]
UP = Vector((0, 0, 1))


def face(pts, facing):
    f = bm.faces.new(pts)
    f.normal_update()
    if f.normal.dot(facing) < 0:
        f.normal_flip()
    return f


box_faces, paper_faces = [bm.faces.new(rings[-1])], []   # (the platform's top)
for j, (n, t) in enumerate(SIDES):
    def at(u, d, z, n=n, t=t):
        """a point `u` along this side, `d` out from the axis, at height `z`"""
        return vert(tuple(n * d + t * u + Vector((0, 0, z))))

    def wall(u0, u1, d0, d1, z0, z1, facing):
        return face([at(u0, d0, z0), at(u1, d1, z0), at(u1, d1, z1), at(u0, d0, z1)], facing)

    def cap(u0, u1, d0, d1, z, facing):
        return face([at(u0, d0, z), at(u1, d0, z), at(u1, d1, z), at(u0, d1, z)], facing)

    for z0, z1, zc, fz in ((SILL_Z0, SILL_Z1, SILL_Z1, UP), (HEAD_Z0, HEAD_Z1, HEAD_Z0, -UP)):
        # (this side's bar: its middle outside the paper and its two ends past the posts, then its outside between the posts, the ends'
        # outsides, insides and ends)
        box_faces += [cap(-P0, P0, LAT, P1, zc, fz), cap(P1, REACH, P0, P1, zc, fz), cap(-REACH, -P1, P0, P1, zc, fz),
                      wall(-P0, P0, P1, P1, z0, z1, n), wall(P1, REACH, P1, P1, z0, z1, n), wall(-REACH, -P1, P1, P1, z0, z1, n),
                      wall(P1, REACH, P0, P0, z0, z1, -n), wall(-REACH, -P1, P0, P0, z0, z1, -n),
                      wall(REACH, REACH, P0, P1, z0, z1, t), wall(-REACH, -REACH, P0, P1, z0, z1, -t)]
    # (the two corner posts' outsides on this side, the jambs either side of its window, and the window's paper)
    box_faces += [wall(P0, P1, P1, P1, SILL_Z1, HEAD_Z0, n), wall(-P1, -P0, P1, P1, SILL_Z1, HEAD_Z0, n),
                  wall(P0, P0, LAT, P1, SILL_Z1, HEAD_Z0, -t), wall(-P0, -P0, LAT, P1, SILL_Z1, HEAD_Z0, t)]
    paper_faces.append(wall(-P0, P0, LAT, LAT, SILL_Z1, HEAD_Z0, n))
for f in box_faces + paper_faces:
    f.smooth = False


# (the roof: rings of 16, four to a side, their heights lifting toward the corners as the eave does (0 at a side's middle, 1 at a corner:
# its lift is the corner's to the power 2.1, as measured along the eave's lower edge))
def lift(s):
    return s ** 2.1


def roof_ring(h, z):
    out = []
    for n, t in SIDES:
        for jj in range(4):
            u = -h + jj * h / 2
            out.append(vert(tuple(n * h + t * u + Vector((0, 0, z(abs(u) / h))))))
    return out


under = roof_ring(0.090, lambda s: 1.300)   # (in over the box's head, whose bars go up through it: what's inward of them is over the paper)
eave_lo = roof_ring(0.162, lambda s: 1.2955 + 0.0245 * lift(s))
eave_hi = roof_ring(0.162, lambda s: 1.3450 + 0.0245 * lift(s))
slope = roof_ring(0.0954, lambda s: 1.3581 + 0.0148 * lift(s))
crown = roof_ring(0.030, lambda s: 1.3928 + 0.0051 * lift(s))
roof_faces = band(under, eave_lo) + band(eave_lo, eave_hi) + band(eave_hi, slope) + band(slope, crown)
roof_faces += ladder_fill(bm, crown)
for f in roof_faces:
    f.smooth = True
sharp(edges_of(eave_lo) + edges_of(eave_hi))
for ring_a, ring_b in ((under, eave_lo), (eave_lo, eave_hi), (eave_hi, slope), (slope, crown)):
    for k in range(0, 16, 4):
        sharp([bm.edges.get((ring_a[k], ring_b[k]))])   # (its hips)

# (the finial: round, 8 round; its neck down into the roof, a ring, a bud to a little flat top closed by a ladder)
FINIAL = [(0.0326, 1.378), (0.0326, 1.416), (0.0356, 1.4225), (0.0110, 1.4500), (0.0055, 1.4590)]
fr = [[vert((r * math.cos(k * math.pi / 4), r * math.sin(k * math.pi / 4), z)) for k in range(8)] for r, z in FINIAL]
fin_faces = []
for i in range(len(fr) - 1):
    fin_faces += band(fr[i], fr[i + 1])
for f in fin_faces:
    f.smooth = True
for f in ladder_fill(bm, fr[-1]):   # (its top flat, not shaded round with the bud)
    f.smooth = False
sharp(edges_of(fr[-1]))
for i in range(1, len(FINIAL) - 1):
    if turn(FINIAL[i - 1], FINIAL[i], FINIAL[i + 1]) > 45:
        sharp(edges_of(fr[i]))
for f in paper_faces:
    f.material_index = 1


# (Blender cuts a quad corner 0 to corner 2: where six quads meet at the box's corners that could put eleven triangles at one point, so
# each quad is turned, where it helps, to be cut across the corners that are in fewer)
def at_point():
    c = {}
    for f in bm.faces:
        vs = list(f.verts)
        for k, v in enumerate(vs):
            c[v] = c.get(v, 0) + (len(vs) - 2 if len(vs) != 4 else (2 if k in (0, 2) else 1))
    return c


print("STONELANTERN_POLE before", max(at_point().values()))
for _ in range(3):
    c = at_point()
    for f in list(bm.faces):
        vs = list(f.verts)
        if len(vs) != 4:
            continue
        # (cut the other way, corners 1 and 3 are in one more of its triangles and 0 and 2 in one fewer)
        if max(c[vs[1]] + 1, c[vs[3]] + 1) < max(c[vs[0]], c[vs[2]]):
            mi, sm = f.material_index, f.smooth
            bm.faces.remove(f)
            nf = bm.faces.new(vs[1:] + vs[:1])
            nf.material_index, nf.smooth = mi, sm
            for v in vs:
                c[v] += 1 if v in (vs[1], vs[3]) else -1
print("STONELANTERN_POLE after", max(at_point().values()))
bm.normal_update()
me = bpy.data.meshes.new("StoneLanternMesh")
bm.to_mesh(me)
bm.free()
low = bpy.data.objects.new("StoneLanternMesh", me)
bpy.context.collection.objects.link(low)
tris = sum(len(p.vertices) - 2 for p in me.polygons)
print("STONELANTERN_FACES", len(me.polygons), "quads", sum(1 for p in me.polygons if len(p.vertices) == 4), "tris", tris)

# ---- unwrapped, its colours baked from the owner's
# (only it in edit mode: the imported meshes are still selected, and with them it was unwrapped as one, the original's UVs made over and
# the low-poly given a twentieth of the picture)
bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.objects.active = low
low.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.012)
bpy.ops.object.mode_set(mode="OBJECT")
SIZE = 1024
img = bpy.data.images.new("stonelantern_baked", SIZE, SIZE)
EMPTY = (1.0, 0.0, 1.0)
img.pixels.foreach_set(np.tile(np.array([*EMPTY, 1.0], np.float32), SIZE * SIZE))
# (and its normals, the granite's bumps and the wood's grain off the original's own normal maps, in the low one's tangent space, as the
# stone steps' beside it are (stonesteps.py): flat to start with)
FLAT = np.array([0.5, 0.5, 1.0, 1.0], np.float32)
nimg = bpy.data.images.new("stonelantern_normal", SIZE, SIZE)
nimg.colorspace_settings.name = "Non-Color"
nimg.pixels.foreach_set(np.tile(FLAT, SIZE * SIZE))
mats = []
for name in ("StoneLanternBody", "StoneLanternPaper"):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    tex = m.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = img
    ntex = m.node_tree.nodes.new("ShaderNodeTexImage")
    ntex.image = nimg
    m.node_tree.nodes.active = tex
    me.materials.append(m)
    mats.append((m, tex, ntex))
sc.render.engine = "CYCLES"
sc.cycles.samples = 4
sc.cycles.device = "CPU"
bpy.ops.object.select_all(action="DESELECT")
for o in src:
    o.select_set(True)
low.select_set(True)
bpy.context.view_layer.objects.active = low
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_selected_to_active=True, cage_extrusion=0.01, max_ray_distance=0.035, margin=6)
for m, tex, ntex in mats:
    m.node_tree.nodes.active = ntex
sc.cycles.samples = 8
bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", use_selected_to_active=True, cage_extrusion=0.01, max_ray_distance=0.035, margin=6)
npx2 = np.empty(SIZE * SIZE * 4, np.float32)
nimg.pixels.foreach_get(npx2)
npx2 = npx2.reshape(SIZE, SIZE, 4)
npx2[npx2[..., :3].max(axis=2) < 0.004] = FLAT   # (where no ray found it, if the bake left it black: flat)
npx2[..., 3] = 1
nimg.pixels.foreach_set(npx2.ravel())
nimg.pack()
tilt = np.abs(npx2[..., 0] - 0.5) + np.abs(npx2[..., 1] - 0.5)
print("NORMALS_TILTED_OVER_20_DEGREES", round(float((tilt > 0.17).mean()), 4), "over 8", round(float((tilt > 0.07).mean()), 4))
px = np.empty(SIZE * SIZE * 4, np.float32)
img.pixels.foreach_get(px)
px = px.reshape(SIZE, SIZE, 4)
# (which texels are on the lantern: its UV triangles filled in; the bake leaves the rest black)
isl = np.zeros((SIZE, SIZE), bool)
me.calc_loop_triangles()
luv = me.uv_layers.active.data
for t in me.loop_triangles:
    P = np.array([[luv[li].uv[0] * SIZE, luv[li].uv[1] * SIZE] for li in t.loops])   # (rows from the bottom, as Blender keeps them)
    x0, y0 = np.floor(P.min(0)).astype(int)
    x1, y1 = np.ceil(P.max(0)).astype(int)
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, SIZE - 1), min(y1, SIZE - 1)
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    (ax, ay), (bx, by), (qx, qy) = P
    d = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy)
    if abs(d) < 1e-12:
        continue
    l1 = ((by - qy) * (gx - qx) + (qx - bx) * (gy - qy)) / d
    l2 = ((qy - ay) * (gx - qx) + (ax - qx) * (gy - qy)) / d
    isl[y0:y1 + 1, x0:x1 + 1] |= (l1 >= 0) & (l2 >= 0) & (1 - l1 - l2 >= 0)
missed = isl & (px[..., :3].max(axis=2) < 0.004)   # (on the lantern, where a ray found nothing)
if LOOK:
    for t in me.loop_triangles:
        P = np.array([[luv[li].uv[0] * SIZE, luv[li].uv[1] * SIZE] for li in t.loops])
        x0, y0 = np.floor(P.min(0)).astype(int)
        x1, y1 = np.ceil(P.max(0)).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, SIZE - 1), min(y1, SIZE - 1)
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        (ax, ay), (bx, by), (qx, qy) = P
        d = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy)
        if abs(d) < 1e-12:
            continue
        l1 = ((by - qy) * (gx - qx) + (qx - bx) * (gy - qy)) / d
        l2 = ((qy - ay) * (gx - qx) + (ax - qx) * (gy - qy)) / d
        inside = (l1 >= 0) & (l2 >= 0) & (1 - l1 - l2 >= 0)
        nm = int((missed[y0:y1 + 1, x0:x1 + 1] & inside).sum())
        if nm > 40:
            pc = me.polygons[t.polygon_index]
            print("MISSED_ON face", t.polygon_index, "texels", nm, "of", int(inside.sum()), "at", tuple(round(c, 3) for c in pc.center), "facing", tuple(round(c, 2) for c in pc.normal))
print("BAKE_ISLANDS", int(isl.sum()), "texels (", round(isl.mean() * 100, 1), "% of the picture); missed", int(missed.sum()))
valid = ~missed & (isl | (px[..., :3].max(axis=2) >= 0.004))
c3 = px[..., :3].copy()
for _ in range(64):
    acc = np.zeros_like(c3)
    cnt = np.zeros(valid.shape, np.float32)
    for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sv = np.roll(valid, sh, axis=(0, 1))
        acc += np.roll(c3, sh, axis=(0, 1)) * sv[..., None]
        cnt += sv
    g = ~valid & (cnt > 0)
    if not g.any():
        break
    c3[g] = acc[g] / cnt[g][:, None]
    valid |= g
c3[~valid] = c3[valid].mean(axis=0)   # (what the spreading didn't reach, far from any island: the stone's mean, not black at a distance)
px[..., :3] = c3
px[..., 3] = 1
img.pixels.foreach_set(px.ravel())
img.pack()
if LOOK:
    cp = bpy.data.images.new("atlas_look", SIZE, SIZE)
    cp.pixels.foreach_set(px.ravel())
    cp.filepath_raw = os.path.join(LOOK, "atlas.png")
    cp.file_format = "PNG"
    cp.save()
    bpy.data.images.remove(cp)
    cp = bpy.data.images.new("normal_look", SIZE, SIZE)
    cp.pixels.foreach_set(npx2.ravel())
    cp.filepath_raw = os.path.join(LOOK, "atlas-normal.png")
    cp.file_format = "PNG"
    cp.save()
    bpy.data.images.remove(cp)
# (the stone and the frame with their normals; the paper without: lit from within, its glow's the picture's alone)
for m, tex, ntex in mats:
    bsdf = m.node_tree.nodes["Principled BSDF"]
    m.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.9
    if m.name == "StoneLanternBody":
        nm = m.node_tree.nodes.new("ShaderNodeNormalMap")
        nm.uv_map = me.uv_layers.active.name
        m.node_tree.links.new(ntex.outputs["Color"], nm.inputs["Color"])
        m.node_tree.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    else:
        m.node_tree.nodes.remove(ntex)

# (item 1317: the foot (0.64 square, twice the roof's width), the step on it and the cushion drawn in, each ring to its half-width here, the
# post's foot and all above it as they were. After the bake: it went by the original's shape, which these rings were measured off (drawn in
# first, its rays from them would have met the original's sides 2 to 8 cm out); the picture's points stay with each corner, the granite's
# colours and grain on them as they were, only closer across)
SLIM = {0.000: 0.235, 0.117: 0.235, 0.130: 0.185, 0.224: 0.185, 0.252: 0.157}
HALF = {z: h for h, z in STONE}
slimmed = 0
for v in me.vertices:
    for z, h in SLIM.items():
        if abs(v.co.z - z) < 1e-5:
            k = h / HALF[z]
            v.co.x *= k
            v.co.y *= k
            slimmed += 1
me.update()
print("STONELANTERN_SLIM", slimmed, "points")


if LOOK:
    shot("orig-post-front.png", src, (0, 0, 0.45), 0, 0, 0.5, "FLAT")
    shot("orig-post-side.png", src, (0, 0, 0.45), 90, 0, 0.5, "FLAT")
    shot("low-front.png", [low], (0, 0, 0.73), 0, 4, 1.6)
    shot("low-high.png", [low], (0, 0, 0.73), 35, 32, 1.6)
    shot("low-top.png", [low], (0, 0, 1.2), 20, 25, 0.6)
    shot("low-post.png", [low], (0, 0, 0.45), 0, 0, 0.5, "FLAT")
    for o in bpy.data.objects:
        o.hide_render = False

# ---- the original let go (not kept in the .blend), and out
for o in src:
    bpy.data.objects.remove(o)
for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
    for d in list(coll):
        if d.users == 0:
            coll.remove(d)
cam = bpy.data.objects.get("look")
if cam:
    bpy.data.objects.remove(cam)
root = bpy.data.objects.new("StoneLantern", None)
bpy.context.collection.objects.link(root)
low.parent = root
xs = [v.co for v in me.vertices]
print("STONELANTERN_BOUNDS", [round(min(v[i] for v in xs), 4) for i in range(3)], [round(max(v[i] for v in xs), 4) for i in range(3)])
print("STONELANTERN_TRIS", tris)
export_dish(root, [low, root], os.path.join(PROJECT, "public", "models", "stoneLantern.glb"), os.path.join(PROJECT, "blender", "stonelantern.blend"), None, ladder=False)
print("STONELANTERN_DONE")
