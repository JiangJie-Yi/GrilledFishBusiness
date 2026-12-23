"""The rain's things (item 623, the owner's 「進來的客人會穿雨衣或帶雨傘」), kasatate.glb, in the game's units (the bar's): three pieces the game
puts together, each its own node, its colours in its points (COLOR_0) so one material can tint the lot (the stand has its own pictures):

  KasaStand   the umbrella stand (傘立て) in the genkan by the shoe cupboard (item 1876, the owner's 「傘架桶再細緻些，有日式味道。」: it was an
              eight-sided jar of flat faces, a blue shading into brown, item 720's): a Shigaraki jar thrown round, its belly low, its thick lip
              turned out and rounded over; namako glaze (海鼠釉) run down it over its red-brown clay, a round of brushed white slip on its front (toward the hall: FACES)
              with a sea bream in indigo (stand_picture). Its foot at y 0, its middle over the origin. Its umbrellas stand in it (the game's), tips
              down on its floor (KASA_FLOOR) leaning out a little. Its colour, relief and roughness in pictures, none in its points.
  KasaCanopy  an umbrella's canopy, open: eight panels between eight ribs hung from its tip (the origin) down and out, a dome (each rib
              three straight runs, steeper toward the rim), the rim scalloped between the ribs; white (the game's colour tints it), the ribs
              a shade darker so the panels read. Furled, the game scales it about its tip: across by FURL_ACROSS, down by FURL_DOWN.
  KasaRod     the rest of the umbrella: the steel shaft from the grip (the origin, the middle of the handle's straight) up to the canopy's tip
              (ROD_TIP: the canopy hangs there), the ferrule (石突) over it, and the wooden crook handle (a J) under the grip, its hook toward +z.
  KasaBundle  a raincoat folded up small to carry (a customer's, taken off in the genkan): a soft rounded block, white (the game tints it),
              its middle at the origin, a crease across its top.

Low-poly: the jar 16 round, 206 triangles, the canopy 16 round (rib and mid-panel), the shaft and handle 6 round; no fans
into a point (ends in ladders).

Run:
    blender -b --factory-startup --python blender/kasatate.py -- <project path> [preview.png]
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
from textmask import lathe, picture  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
seed(62)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


bpy.ops.wm.read_factory_settings(use_empty=True)

M = {
    "glaze": pbr("KasaGlaze", (1, 1, 1), rough=0.3),
    "cloth": pbr("KasaCloth", (1, 1, 1), rough=0.6),
    "rod": pbr("KasaRodMat", (1, 1, 1), rough=0.45),
    "coat": pbr("KasaCoat", (1, 1, 1), rough=0.5),
}
parts = []


def finish(name, bm, mat, smooth_=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth_
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    parts.append(o)
    return o


def paint(bm, col, of):
    """every corner of every face its point's colour (`of(v)`: the point, in the game's frame, to a linear colour)"""
    for f in bm.faces:
        for lp in f.loops:
            c = of(Vector((lp.vert.co.x, lp.vert.co.z, -lp.vert.co.y)))
            lp[col] = (*c, 1.0)


# ---------------------------------------------------------------- the stand
SEG = 16
# (its shape up the outside, over the lip and down the inside to its floor: (radius, height): a foot cut in, a full belly low down, drawn in to its
# neck, a thick lip turned out and rounded over; its inside no narrower than the jar before's, the umbrellas in it as they stood)
STAND = [(0.0605, 0.0), (0.0748, 0.070), (0.0684, 0.214), (0.0775, 0.2385), (0.0738, 0.2510), (0.0628, 0.2465), (0.0580, 0.030)]
KASA_FLOOR = 0.03
# (its picture: the outside from its foot to the lip's inner edge in the first OUT_H rows, its inside in the rest; its front at the middle across)
SW, SH, OUT_H = 1024, 512, 452
# (round from -z, the room's side of the door, by this: toward whoever comes along the hall, past the shoe cupboard that hides its -z side)
FACES = 1.15


def stand_picture():
    """the jar's glaze and clay, their relief and how rough they are, over its outside (across: round it, its front in the middle; up: along its
    profile): Shigaraki's red-brown clay thrown on the wheel, its lines, its white grains and a scorch from the kiln's fire; over it from the lip
    namako glaze (海鼠釉), deep indigo with milky blue running down in it, thin and brown on the lip's edge, stopped in runs of uneven length, thick
    at their ends; on its front a round of white slip laid with a coarse brush (刷毛目), finely crazed (貫入), a fish on it in the same indigo.
    Beside them the length up the profile of each row (metres)"""
    h, w = OUT_H, SW
    ln = [0.0]
    for (r0, y0), (r1, y1) in zip(STAND[:5], STAND[1:6]):
        ln.append(ln[-1] + math.hypot(r1 - r0, y1 - y0))
    along = (np.arange(h) + 0.5) / h * ln[-1]
    yy = np.interp(along, ln, [p[1] for p in STAND[:6]])[:, None] * np.ones((1, w), np.float32)
    # (past the lip's top the height falls again: the picture's own way up it is `al`)
    al = along[:, None] * np.ones((1, w), np.float32)
    u = np.tile((np.arange(w) + 0.5) / w, (h, 1))
    def noise(cx, cy, o=4):                                                    # noqa: E306
        return fbm(1024, cx, cy, o)[:h]
    n1, n2, n3 = noise(5, 5), noise(24, 24, 3), noise(90, 90, 2)
    # --- the clay
    wheel = 0.5 + 0.5 * np.sin((al / 0.0072 + 0.35 * n1) * 2 * math.pi)
    clay = mix((0.47, 0.26, 0.155), (0.66, 0.42, 0.27), n1) * (0.86 + 0.2 * wheel * 0.6 + 0.12 * n2)[..., None]
    clay = mix(clay, (0.27, 0.14, 0.09), smooth(0.55, 0.85, noise(3, 4)) * smooth(0.075, 0.02, al))
    grain = smooth(0.80, 0.86, n3) * smooth(0.45, 0.6, n2)
    clay = mix(clay, (0.88, 0.82, 0.72), grain * 0.8)
    # --- where the glaze stops: its edge round the foot, waving, a run down here and there
    edge = 0.060 + 0.012 * (noise(6, 1, 3)[:1] - 0.5) * 2 + 0.004 * (noise(30, 1, 2)[:1] - 0.5) * 2
    rnd = np.random.default_rng(1876)
    for k in range(13):
        at, wide, long_ = (k + 0.2 + 0.6 * rnd.random()) / 13, 0.006 + 0.010 * rnd.random(), 0.008 + 0.036 * rnd.random() ** 1.6
        d = np.abs((u[:1] - at + 0.5) % 1 - 0.5)
        edge = np.minimum(edge, edge * 0 + 0.062 - long_ * np.sqrt(np.clip(1 - (d / wide) ** 2, 0, 1)) - 0.004 * (d < wide))
    over = al - edge                                                          # (metres up from its edge, less than 0 on the clay)
    cover = smooth(-0.0006, 0.0008, over)
    bead = np.exp(-((over - 0.0035) / 0.0032) ** 2)
    # --- the glaze: the milky blue drawn out down it, most under the lip, gathering in the runs' ends
    top = ln[3]
    run = fbm(1024, 46, 3, 4)[:h] * 0.62 + fbm(1024, 110, 5, 3)[:h] * 0.38
    milk = smooth(0.44, 0.90, run + 0.34 * smooth(0.10, top, al) - 0.10)
    deep = mix((0.095, 0.185, 0.315), (0.155, 0.295, 0.44), n1)
    glaze = mix(deep, (0.52, 0.66, 0.72), milk * 0.82)
    glaze = mix(glaze, (0.74, 0.80, 0.79), smooth(0.80, 0.98, milk * (0.7 + 0.5 * n2)) * 0.6)
    glaze = mix(glaze, (0.07, 0.13, 0.23), bead * 0.75)
    glaze = mix(glaze, (0.10, 0.075, 0.06), smooth(0.80, 0.9, n3) * smooth(0.5, 0.7, n1) * 0.55)
    lip = np.exp(-((al - (ln[3] + 0.004)) / 0.0042) ** 2) * (0.75 + 0.5 * (n2 - 0.5))
    glaze = mix(glaze, (0.40, 0.235, 0.125), np.clip(lip, 0, 1) * 0.9)
    # --- the round on its front and its fish
    sx, sy = (u - 0.5) * 2 * math.pi * 0.0715, al - 0.139
    rr = np.hypot(sx, sy)
    brush = fbm(1024, 14, 150, 2)[:h]
    slip = smooth(0.0372, 0.0352, rr + 0.0036 * (n2 - 0.5) + 0.0022 * (brush - 0.5)) * (0.80 + 0.2 * smooth(0.25, 0.5, brush))
    pale = mix((0.80, 0.77, 0.68), (0.90, 0.88, 0.81), brush)
    # (its crazing: the edges of a fine scatter of cells)
    pts = np.stack([(rnd.random(150) - 0.5) * 0.084, (rnd.random(150) - 0.5) * 0.084], 1)
    y0, y1, x0, x1 = np.where(slip.max(1) > 0)[0][[0]][0], np.where(slip.max(1) > 0)[0][-1], np.where(slip.max(0) > 0)[0][0], np.where(slip.max(0) > 0)[0][-1]
    box = (slice(y0, y1 + 1), slice(x0, x1 + 1))
    d = np.sort(np.hypot(sx[box][..., None] - pts[:, 0], sy[box][..., None] - pts[:, 1]), -1)
    craze = np.zeros_like(slip)
    craze[box] = smooth(0.00042, 0.00008, d[..., 1] - d[..., 0])
    pale = mix(pale, (0.50, 0.44, 0.36), craze * 0.5)
    # (the fish, a sea bream (鯛): curved like the round it's in, its tail up; its lines left out of the brush's stroke)
    t = np.arctan2(sy + 0.016, sx)                                             # (round a point under it)
    q, off = (math.pi / 2 - t) / 1.05, np.hypot(sx, sy + 0.016) - 0.0205       # (-1 its tail .. 1 its mouth; out from its back's middle line)
    q = q + 0.12
    half = 0.0125 * np.sqrt(np.clip(1 - np.abs((q - 0.18) / 0.80) ** np.where(q > 0.18, 1.7, 2.2), 0, 1))
    fish = smooth(0.0006, -0.0004, np.abs(off + 0.0008) - half) * (np.abs(q - 0.18) < 0.8)
    tail = smooth(0.0006, -0.0004, np.abs(off) - np.clip((-0.50 - q) * 0.034, 0, 1) - 0.0016) * (q < -0.50) * smooth(-0.95, -0.93, q - np.abs(off) * 14 * 0.6 + 0.06)
    fin = smooth(0.0005, -0.0004, np.abs(off - half - 0.0008) - 0.0026 * np.clip(1 - ((q - 0.10) / 0.5) ** 2, 0, 1)) * (np.abs(q - 0.10) < 0.5) * smooth(0.2, 0.45, np.abs((q * 9) % 1 - 0.5) * 2)
    shape = np.maximum.reduce([fish, tail, fin])
    gill = smooth(0.0009, 0.0003, np.abs(np.hypot((q - 0.92) * 0.0215, off) - 0.0098)) * (q < 0.62) * fish
    eye = np.hypot((q - 0.68) * 0.0215, off - 0.0022)
    scale_ = smooth(0.42, 0.30, np.abs(np.hypot((q * 7 + 0.5 * (np.floor(off / 0.0030) % 2)) % 1 - 0.9, (off / 0.0030) % 1 - 0.5) - 0.62)) * (q < 0.36) * (q > -0.45) * fish
    shape = shape * (1 - 0.92 * gill) * (1 - 0.85 * smooth(0.0030, 0.0024, eye) * smooth(0.0010, 0.0014, eye)) * (1 - 0.55 * scale_)
    pale = mix(pale, (0.10, 0.18, 0.33), shape * (0.80 + 0.2 * brush))
    glaze = mix(glaze, pale, slip)
    col = mix(clay, glaze, cover)
    # (dust and drips off the umbrellas in the join over its foot, and its foot in its own shade)
    col = col * (0.62 + 0.38 * smooth(0.0, 0.02, al))[..., None]
    rel = 0.35 * wheel * (1 - 0.65 * cover) + 0.12 * n2 * (1 - cover) + 0.9 * smooth(-0.0012, 0.0030, over) + 0.55 * bead + 0.10 * run * cover * (1 - slip) + 0.10 * brush * slip
    rough = 0.82 * (1 - cover) + (0.26 + 0.10 * milk + 0.12 * slip) * cover
    pic, hgt, rgh = np.zeros((SH, SW, 3), np.float32), np.full((SH, SW), 0.5, np.float32), np.full((SH, SW), 0.5, np.float32)
    pic[:h], hgt[:h], rgh[:h] = col, rel, rough
    # (inside: the glaze a hand's width down, the clay under it, going dark)
    m = SH - h - 6
    v = np.linspace(0, 1, m)[:, None] * np.ones((1, w))
    ins = mix((0.21, 0.125, 0.085), mix((0.11, 0.20, 0.32), (0.40, 0.52, 0.58), smooth(0.55, 0.8, run[:m] + 0.2 * v)), smooth(0.60, 0.66, v + 0.10 * (n1[:m] - 0.5)))
    pic[h + 6:] = ins * (0.12 + 0.75 * v ** 1.5)[..., None]
    pic[h:h + 6] = pic[h + 6]
    return pic, hgt, rgh, ln


def stand():
    pic, hgt, rgh, ln = stand_picture()
    nrm = to_normal(hgt, 1.0)
    nrm[OUT_H - 1:] = (0.5, 0.5, 1.0)
    nrm[0] = (0.5, 0.5, 1.0)
    mr = np.stack([np.ones_like(rgh), rgh, np.zeros_like(rgh)], -1)[::2, ::2]
    m = pbr("KasaGlaze", (1, 1, 1), tex=image("kasa_glaze", np.clip(pic, 0, 1).astype(np.float32)), nrm=image("kasa_glaze_n", nrm.astype(np.float32), data=True), rough=0.4)
    # (how rough: the glaze wet-smooth, the clay dry)
    nt = m.node_tree
    img, sep = nt.nodes.new("ShaderNodeTexImage"), nt.nodes.new("ShaderNodeSeparateColor")
    img.image = image("kasa_glaze_r", mr.astype(np.float32), data=True)
    nt.links.new(img.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], nt.nodes["Principled BSDF"].inputs["Roughness"])
    M["glaze"] = m
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    top = OUT_H / SH
    vs = [0.5 / SH + (top - 1.0 / SH) * a / ln[-1] for a in ln]
    prof = [(r, y, v) for (r, y), v in zip(STAND[:6], vs)]
    prof[-1] = (*prof[-1][:2], (prof[-1][2], 1 - 0.5 / SH))
    rings = lathe(bm, uvl, P, prof + [(*STAND[6], (OUT_H + 8) / SH)], SEG, start=FACES)
    for f in ladder_fill(bm, rings[-1]):    # (its floor inside; its foot sits on the stone, never seen)
        f.smooth = False
        for lp in f.loops:
            lp[uvl].uv = (0.5 + lp.vert.co.x, (OUT_H + 8) / SH)
    return finish("KasaStand", bm, "glaze")


# ---------------------------------------------------------------- the canopy
# (each rib from the tip: a short first run to the ring round the tip's hole, then three equal runs, each steeper toward the rim)
RIB_RUNS = [(0.015, 80), (0.113, 76), (0.113, 66), (0.113, 56)]
RIBS = 8


def canopy():
    bm = bmesh.new()
    col = bm.loops.layers.float_color.new("Col")
    pts, r, y = [], 0.0, 0.0
    for ln, ang in RIB_RUNS:
        r += ln * math.sin(math.radians(ang))
        y -= ln * math.cos(math.radians(ang))
        pts.append((r, y))
    n = RIBS * 2
    rings = []
    for i, (r, y) in enumerate(pts):
        ring = []
        for j in range(n):
            a = 2 * math.pi * j / n
            mid = j % 2 == 1
            # (between two ribs the cloth's drawn straight across: its point the chord's middle; at the rim a little higher, the scallop)
            rr = r * (math.cos(math.pi / n) if mid else 1.0)
            yy = y + (0.008 if mid and i == len(pts) - 1 else 0.0)
            ring.append(bm.verts.new(P(rr * math.sin(a), yy, rr * math.cos(a))))
        rings.append(ring)
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        for j in range(n):
            j2 = (j + 1) % n
            bm.faces.new((a[j], b[j], b[j2], a[j2]))
    # (the ribs a shade darker than the panels' middles)
    paint(bm, col, lambda p: (0.82, 0.82, 0.84) if abs(round(math.atan2(p.x, p.z) / (math.pi / RIBS)) % 2) == 0 else (1.0, 1.0, 1.0))
    print("CANOPY_OPEN radius %.4f drop %.4f" % (pts[-1][0], -pts[-1][1]))
    return finish("KasaCanopy", bm, "cloth")


# ---------------------------------------------------------------- the rod: shaft, ferrule, crook
ROD_TIP = 0.43
STEEL = lin("#9aa1aa")
TIPC = lin("#c9cdd3")
WOOD = lin("#6e4527")


def tube(bm, col, path, radius, colour, sides=6, cap_end=False):
    """a tube of `sides` along the points `path` (each a Vector in the game's frame), its rings square to the way it runs; its far end
    closed in a ladder if asked"""
    rings = []
    for i, p in enumerate(path):
        d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        side = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 0, 1))
        u = d.cross(side).normalized()
        v = d.cross(u).normalized()
        ring = []
        for j in range(sides):
            a = 2 * math.pi * j / sides
            q = p + (u * math.cos(a) + v * math.sin(a)) * radius
            ring.append(bm.verts.new(P(q.x, q.y, q.z)))
        rings.append(ring)
    made = []
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        for j in range(sides):
            j2 = (j + 1) % sides
            made.append(bm.faces.new((a[j], b[j], b[j2], a[j2])))
    if cap_end:
        made += ladder_fill(bm, rings[-1])
    for f in made:
        for lp in f.loops:
            lp[col] = (*colour, 1.0)
    return rings


def rod():
    bm = bmesh.new()
    col = bm.loops.layers.float_color.new("Col")
    # (the shaft: from inside the handle up into the ferrule)
    tube(bm, col, [Vector((0, 0.015, 0)), Vector((0, ROD_TIP + 0.01, 0))], 0.0045, STEEL)
    # (the ferrule over the canopy's tip: a little steel cap, its top closed)
    tube(bm, col, [Vector((0, ROD_TIP - 0.004, 0)), Vector((0, ROD_TIP + 0.025, 0))], 0.0062, TIPC, cap_end=True)
    # (the crook: the handle's straight from a little over the grip down, then round a half-circle toward +z, its end up, closed)
    HR, HOOK = 0.0085, 0.024
    path = [Vector((0, 0.028, 0)), Vector((0, -0.022, 0))]
    for k in range(1, 6):
        ph = math.pi * k / 5
        path.append(Vector((0, -0.022 - HOOK * math.sin(ph), HOOK - HOOK * math.cos(ph))))
    rings = tube(bm, col, path, HR, WOOD, cap_end=True)
    # (the handle's top end, where the shaft goes in: closed too)
    top = ladder_fill(bm, list(reversed(rings[0])))
    for f in top:
        for lp in f.loops:
            lp[col] = (*WOOD, 1.0)
    return finish("KasaRod", bm, "rod")


# ---------------------------------------------------------------- the raincoat folded up
def bundle():
    bm = bmesh.new()
    col = bm.loops.layers.float_color.new("Col")
    W, H, D, R = 0.12, 0.045, 0.09, 0.014
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * W, v.co.y * D, v.co.z * H))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=R, segments=1, affect="EDGES")
    # (a crease across its top, where it's folded over: the top's middle points pressed down a little)
    for v in bm.verts:
        if v.co.z > H / 2 - 0.001 and abs(v.co.x) < W / 2 - R - 0.001:
            v.co.z -= 0.004 * (1 - abs(v.co.x) / (W / 2))
    paint(bm, col, lambda p: (1.0, 1.0, 1.0) if p.y > -0.01 else (0.8, 0.8, 0.82))
    return finish("KasaBundle", bm, "coat", smooth_=False)


stand()
canopy()
rod()
bundle()
roots = []
for o in parts:
    print("TRIS", o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
# (each its own node at the origin: the game puts them where they go)
root = bpy.data.objects.new("Kasa", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "kasatate.glb"), os.path.join(PROJECT, "blender", "kasatate.blend"), None)
print("KASA_DONE")
if PREVIEW:
    # (a picture only, after the export: the stand from its front and from above; the rest put by)
    for o in parts[1:]:
        o.hide_render = True
    picture(PREVIEW, P(0, 0.125, 0), [P(-0.75, 0.45, -0.26), P(-0.45, 0.5, 0.30)])
