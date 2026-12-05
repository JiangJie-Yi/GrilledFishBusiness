"""The shop's dumpster (item 1162, the owner's 「我有新增一個 commercial_dumpster.glb 請幫我放在紅框處，原有的資源回收移置旁邊」 and
「commercial_dumpster.glb 等等放上候，就用 python 重畫一份，然後就移除原本的。」): his model (a Sketchfab front-load dumpster: a green steel
body, its front sloped out toward the top, two black plastic lids ribbed front to back, a steel bar along the front, fork pockets on its
sides, four casters; a hazard label, a CAUTION sticker and a graffiti tag on it) drawn again our own way: commercialDumpster.glb.

As a real two-yard front-load container: 1.80 across, 1.10 deep at its top (its front leaning out 18 cm over its height), its body 1.04
tall on casters 14 cm high, its lids over it to 1.33. Its stickers in the shop's own words (a shop in Taiwan, item 1137's judgement): a
yellow 注意 sticker (請勿丟棄危險物品) and a white label (一般事業廢棄物); no graffiti (the shop's own bin, kept clean).

Item 1182, the owner's 「改成子母垃圾桶，且環境是日本。」: made over as the container of a 子母車 (the 子車: a steel container on casters that
the collection truck, the 母車, takes by the pins on its sides and turns over into its hopper; Japan's コンテナ収集 the same): the US
front-loader's fork pockets gone for a lifting pin on each side (a round steel pin, a flange at its end, on a plate welded on), its black
plastic lids for pressed steel painted as the body (two beads across each, a grey steel grab handle near its front edge), two pressed bands
round its body; its words in Japanese (the shop's in Japan, Yu Gothic Bold): 可燃ごみ stencilled big on its front and its size (容量 1.5m³)
small, a label (事業系一般廃棄物, 火鉢居酒屋 専用) and a sticker (無断投棄禁止, 関係者以外使用禁止). Its size, its lids' hinges and swing as they were.

Nodes, in the game's frame (y up, its front toward +z, the middle of its foot on the ground at the origin; metres):
- "DumpsterBody": its steel body, the lip round its top, its bands and its pins' plates (item 1182); open at its top (item 1168, the owner's 「這也要可以開」), its
  inside's walls in from the outside's by the steel's thickness at the rim, down to a floor over its foot: one picture (the steel's green
  with its wear and the stickers, the inside's grime, the lids' painted steel (item 1182; black plastic before)).
- "DumpsterLidL", "DumpsterLidR": the two lids, each with its two beads and its grab handle (item 1182), the same picture; each object's origin on its hinge's line (the
  lid's back edge, underneath), so the game lifts it by turning it about its own x.
- "DumpsterBags": the rubbish inside, tied black bags and a white one, lumpy, on its floor and on one another (a picture of their own).
- "DumpsterMetal": the bar along its front and its two brackets, the casters' forks, the lifting pins (item 1182) (grey steel).
- "DumpsterRubber": the casters' wheels.

Run:
    blender -b --factory-startup --python blender/dumpster.py -- <project path> [preview.png]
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

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1162)
rng = np.random.default_rng(1162)


def P(x, y, z):
    """the game's frame into Blender's"""
    return Vector((x, -z, y))


def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


# ---------------------------------------------------------------- sizes (metres)
FOOT_Y, TOP_Y = 0.14, 1.18                 # the body's floor over the ground (on its casters) and its top
HALF_FOOT, HALF_TOP = 0.88, 0.90           # half across at its foot and at its top
BACK_FOOT, BACK_TOP = -0.48, -0.50         # its back at its foot and its top
FRONT_FOOT, FRONT_TOP = 0.40, 0.58         # its front at its foot, leaning out to its top
LIP = 0.025                                # the lip round its top, out past the body
LIP_Y = (1.12, 1.19)
LID_BACK_Y, LID_FRONT_Y, LID_T = 1.245, 1.195, 0.05   # the lids' undersides at the back and at the front, their thickness
WHEEL_R, WHEEL_W = 0.06, 0.04
WALL = 0.02                                # (item 1168) the inside's walls in from the outside's at the rim (the steel and its turned edge)
IN_FLOOR = FOOT_Y + 0.05                   # the inside's floor, over the body's foot
# (item 1182: a 子車's lifting pins, one on each side, and the pressed bands round its body)
PIN_Y, PIN_Z = 0.88, 0.03                  # the pins' height and their place front to back (the load's middle, a little forward)
PIN_R, PIN_OUT = 0.03, 0.045               # a pin's radius and how far it stands out from its plate
FLANGE_R, FLANGE_T = 0.045, 0.012          # the flange at its end (the truck's arm can't slip off it)
PLATE, PLATE_T = 0.16, 0.012               # the plate it's welded on: square, how far it stands out of the side
BAND_Y, BAND_H = (0.34, 0.72), 0.04        # the two bands round the body: their heights, how tall each
BAND_OUT, BAND_IN = 0.015, 0.008           # how far a band stands out of the steel, and how far into it (no face in one plane with the steel's)


def front_z(y):
    """the front's z at a height (leaning out toward the top)"""
    return FRONT_FOOT + (FRONT_TOP - FRONT_FOOT) * (y - FOOT_Y) / (TOP_Y - FOOT_Y)


# ---------------------------------------------------------------- the picture: 1024 square. The steel's green: the front at the lower left
# (u 0 to 0.68, v 0 to 0.48: across its 1.8, up its 1.04), its back above it (v 0.5 to 0.98), its sides, lip and pockets at the lower right
# (u 0.7 to 0.99, v 0 to 0.48); the lids' black plastic at the upper right (u 0.7 to 0.99, v 0.5 to 0.98)
S = 1024
pic = np.zeros((S, S, 3), np.float32)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) + 0.5
U, V = xx / S, yy / S                      # (rows from the bottom as Blender keeps them: v up)
GREEN = np.array(hx("#3f7f3b"), np.float32)
grain = fbm(S, 8, 8, 5)
mott = fbm(S, 3, 3, 4)
streak = fbm(S, 40, 2, 3)                  # (long and thin up and down: the grime run down from the top)
steel = GREEN[None, None, :] * (0.86 + 0.22 * mott[..., None]) * (0.94 + 0.08 * grain[..., None])
# (grime run down from the top, darker toward the foot of each face's region, rust at its foot and a few spots; item 1182: the grime's
# darkening kept (GRIME) for the paint stencilled on it, weathered with the steel)
def region_v(v0, v1):
    return np.clip((V - v0) / (v1 - v0), 0, 1)
GRIME = np.ones((S, S), np.float32)
for (u0, u1, v0, v1) in ((0.0, 0.68, 0.0, 0.48), (0.0, 0.68, 0.5, 0.98), (0.7, 0.99, 0.0, 0.48)):
    m = (U >= u0) & (U < u1) & (V >= v0) & (V < v1)
    up = region_v(v0, v1)
    grime = (1 - 0.30 * smooth(0.55, 0.95, streak) * (0.4 + 0.6 * (1 - up))) * (1 - 0.18 * smooth(0.25, 0.0, up))
    rust = smooth(0.18, 0.0, up) * smooth(0.45, 0.8, fbm(S, 12, 12, 4))
    col = steel * grime[..., None]
    col = mix(col, (0.42, 0.25, 0.13), rust * 0.75)
    pic[m] = col[m]
    GRIME[m] = grime[m]
# (its scratches: thin lighter lines here and there)
for _ in range(18):
    x0, y0 = rng.uniform(0.01, 0.98), rng.uniform(0.01, 0.97)
    if x0 > 0.69 and y0 > 0.49:
        continue
    ang, ln = rng.uniform(0, math.pi), rng.uniform(0.01, 0.05)
    t = np.clip(((U - x0) * math.cos(ang) + (V - y0) * math.sin(ang)) / ln, 0, 1)
    d = np.hypot(U - (x0 + t * ln * math.cos(ang)), V - (y0 + t * ln * math.sin(ang)))
    pic = mix(pic, (0.55, 0.62, 0.53), smooth(0.0010, 0.0, d) * 0.35)
# (item 1168: the inside's grime: dark green gone near black, streaked down from the rim, darker toward its floor; in the strip between the
# front's place and the sides' (u 0.682 to 0.698, v 0.02 to 0.46), across a wall along u, up it along v)
INSIDE_U, INSIDE_V = (0.682, 0.698), (0.02, 0.46)
m = (U >= INSIDE_U[0]) & (U < INSIDE_U[1]) & (V >= INSIDE_V[0]) & (V < INSIDE_V[1])
up_in = region_v(*INSIDE_V)
inside = GREEN[None, None, :] * 0.36 * (0.78 + 0.44 * streak[..., None]) * (0.65 + 0.35 * up_in[..., None])
pic[m] = inside[m]
# (item 1182: the lids pressed steel painted as the body, not a front-loader's black plastic: a little paler for the sun on them, dust
# settled toward their backs (their v runs from the back to the front); and a patch of grey steel (u 0.681 to 0.699, v 0.466 to 0.498, by
# the inside's strip) for their grab handles)
up_l = region_v(0.5, 0.98)
lid = GREEN[None, None, :] * 1.08 * (0.88 + 0.2 * mott[..., None]) * (0.94 + 0.08 * grain[..., None])
lid = mix(lid, (0.50, 0.52, 0.48), smooth(0.62, 0.9, fbm(S, 10, 10, 5)) * (0.18 + 0.25 * (1 - up_l)))
m = (U >= 0.7) & (V >= 0.5)
pic[m] = lid[m]
HANDLE_UV = (0.69, 0.482)
m = (U >= 0.681) & (U < 0.699) & (V >= 0.466) & (V < 0.498)
pic[m] = (np.array(hx("#a3a9ad"), np.float32)[None, None, :] * (0.9 + 0.15 * grain[..., None]))[m]

# (the stickers on the front: a yellow 注意 sticker at its upper right, a white label at its upper left; their letters from the font. Item
# 1182: the shop's in Japan, its words Japanese: Yu Gothic Bold, Windows' own Japanese gothic)
FONT = "C:/Windows/Fonts/YuGothB.ttc"
_GLYPHS = {}


def glyphs(text):
    if text in _GLYPHS:
        return _GLYPHS[text]
    tris = []
    if os.path.exists(FONT):
        cu = bpy.data.curves.new("glyphs", "FONT")
        cu.body = text
        cu.font = bpy.data.fonts.load(FONT, check_existing=True)
        cu.align_x, cu.align_y = "CENTER", "CENTER"
        ob = bpy.data.objects.new("glyphs", cu)
        bpy.context.collection.objects.link(ob)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ev.to_mesh()
        me.calc_loop_triangles()
        vs = [(v.co.x, v.co.y) for v in me.vertices]
        tris = [[vs[i] for i in lt.vertices] for lt in me.loop_triangles]
        ev.to_mesh_clear()
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        if tris:
            xs, ys = [p[0] for t in tris for p in t], [p[1] for t in tris for p in t]
            mx, my = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
            tris = [[(x - mx, y - my) for x, y in t] for t in tris]
    _GLYPHS[text] = tris
    return tris


def write(img, text, cx, cy, h, col, max_w=1e9, sx=1.0):
    """the text's letters painted over the picture: middle (cx, cy) in pixels (row up), `h` pixels tall, no wider than `max_w`; `sx` the
    pixels a metre across over those up where it's painted (item 1182: the front's are fewer across, and its letters were drawn 22% wide)"""
    tris = glyphs(text)
    if not tris:
        return
    ys = [p[1] for t in tris for p in t]
    k = h / (max(ys) - min(ys))
    xs = [p[0] for t in tris for p in t]
    k = min(k, max_w / ((max(xs) - min(xs)) * sx))
    h = (max(ys) - min(ys)) * k
    w = (max(xs) - min(xs)) * k * sx
    x0, x1 = int(cx - w / 2) - 2, int(cx + w / 2) + 3
    y0, y1 = int(cy - h / 2) - 2, int(cy + h / 2) + 3
    ss = 3
    cov = np.zeros(((y1 - y0) * ss, (x1 - x0) * ss), np.float32)
    for t in tris:
        q = [((x * k * sx + cx - x0) * ss, (y * k + cy - y0) * ss) for x, y in t]
        a0, a1 = max(0, int(min(p[0] for p in q)) - 1), min(cov.shape[1], int(max(p[0] for p in q)) + 2)
        b0, b1 = max(0, int(min(p[1] for p in q)) - 1), min(cov.shape[0], int(max(p[1] for p in q)) + 2)
        if a1 <= a0 or b1 <= b0:
            continue
        gy, gx = np.mgrid[b0:b1, a0:a1].astype(np.float32) + 0.5
        (ax, ay), (bx, by), (qx, qy) = q
        d1 = (bx - ax) * (gy - ay) - (by - ay) * (gx - ax)
        d2 = (qx - bx) * (gy - by) - (qy - by) * (gx - bx)
        d3 = (ax - qx) * (gy - qy) - (ay - qy) * (gx - qx)
        ins = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
        cov[b0:b1, a0:a1] = np.maximum(cov[b0:b1, a0:a1], ins)
    cov = cov.reshape(y1 - y0, ss, x1 - x0, ss).mean(axis=(1, 3))
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - cov[..., None]) + np.array(col, np.float32) * cov[..., None]


def sticker(img, x0, y0, x1, y1, col, border):
    """a sticker: its paper, a border, a little worn at its corners (pixels, row up)"""
    img[y0:y1, x0:x1] = np.array(col, np.float32) * (0.92 + 0.08 * grain[y0:y1, x0:x1, None])
    b = 4
    for sl in ((slice(y0, y0 + b), slice(x0, x1)), (slice(y1 - b, y1), slice(x0, x1)), (slice(y0, y1), slice(x0, x0 + b)), (slice(y0, y1), slice(x1 - b, x1))):
        img[sl] = np.array(border, np.float32)


# (the front's region: 0.68 of 1024 across its 1.8 m (387 px a metre), 0.48 up its 1.04 (473 px a metre); the stickers over its upper part)
ppm_x, ppm_y = 0.68 * S / 1.8, 0.48 * S / (TOP_Y - FOOT_Y)
fx = lambda x: (x + HALF_TOP) * ppm_x                    # noqa: E731
fy = lambda y: (y - FOOT_Y) * ppm_y                      # noqa: E731
# (item 1182, the owner's 「改成子母垃圾桶，且環境是日本。」: its words as a Japanese shop's container has them, between the bands (BAND_Y) and
# under the bar: 可燃ごみ stencilled big across the front's middle and its size small at its lower right, in paint weathered with the steel
# (the grime's darkening over it, worn through here and there); a label at the upper left (white, a green border: 事業系一般廃棄物 over
# 火鉢居酒屋 専用), a sticker at the upper right (white, a red border: 無断投棄禁止 in red over 関係者以外使用禁止))
ASPECT = ppm_x / ppm_y


def stencil(text, cx, cy, h, max_w, col, worn):
    """painted letters: their cover (write's, in a layer of their own), worn through where `worn` (0..1 a pixel) is, darkened as the steel"""
    lay = np.zeros((S, S, 3), np.float32)
    write(lay, text, cx, cy, h, (1, 1, 1), max_w, ASPECT)
    paint = np.array(col, np.float32)[None, None, :] * GRIME[..., None] * (0.93 + 0.07 * grain[..., None])
    return mix(pic, paint, lay[..., 0] * (1 - worn))


worn = smooth(0.58, 0.8, fbm(S, 40, 40, 3)) * 0.7
PAINT = hx("#eeede6")
pic = stencil("可燃ごみ", fx(0.0), fy(0.53), 0.16 * ppm_y, 0.95 * ppm_x, PAINT, worn)
pic = stencil("容量 1.5m³", fx(0.58), fy(0.22), 0.036 * ppm_y, 0.3 * ppm_x, PAINT, worn)
sticker(pic, int(fx(-0.68)), int(fy(0.79)), int(fx(-0.30)), int(fy(0.97)), hx("#f4f3ee"), hx("#2c6e3a"))
write(pic, "事業系一般廃棄物", (fx(-0.68) + fx(-0.30)) / 2, fy(0.915), 0.038 * ppm_y, hx("#1d3a25"), (fx(-0.30) - fx(-0.68)) * 0.88, ASPECT)
write(pic, "火鉢居酒屋 専用", (fx(-0.68) + fx(-0.30)) / 2, fy(0.845), 0.03 * ppm_y, hx("#1d3a25"), (fx(-0.30) - fx(-0.68)) * 0.7, ASPECT)
sticker(pic, int(fx(0.30)), int(fy(0.79)), int(fx(0.70)), int(fy(0.97)), hx("#f6f5f0"), hx("#c62a22"))
write(pic, "無断投棄禁止", (fx(0.30) + fx(0.70)) / 2, fy(0.905), 0.06 * ppm_y, hx("#c62a22"), (fx(0.70) - fx(0.30)) * 0.84, ASPECT)
write(pic, "関係者以外使用禁止", (fx(0.30) + fx(0.70)) / 2, fy(0.83), 0.03 * ppm_y, hx("#1a1a1a"), (fx(0.70) - fx(0.30)) * 0.8, ASPECT)
PIC = image("dumpster", np.clip(pic, 0, 1).astype(np.float32))

# (item 1168) the bags' plastic: a picture 256 by 128, the black bags' at its left half, the white one's at its right; each a sheen pulled
# into creases (long soft streaks one way, a few lighter folds), the white a little see-through grey where it's thin
BS = 256
by, bx = np.mgrid[0:BS // 2, 0:BS].astype(np.float32) + 0.5
bu, bv = bx / BS, by / (BS // 2)
crease = fbm(BS, 10, 3, 4)[:BS // 2, :]
folds = fbm(BS, 24, 6, 3)[:BS // 2, :]
black = np.array(hx("#1b1c1f"), np.float32)[None, None, :] * (0.8 + 0.5 * crease[..., None])
black = mix(black, (0.36, 0.37, 0.40), smooth(0.72, 0.9, folds) * 0.55)
white = np.array(hx("#dfe1dc"), np.float32)[None, None, :] * (0.86 + 0.16 * crease[..., None])
white = mix(white, (0.62, 0.64, 0.62), smooth(0.70, 0.9, folds) * 0.5)
bagpic = np.where((bu < 0.5)[..., None], black, white)
BAG_PIC = image("DumpsterBags", np.clip(bagpic, 0, 1).astype(np.float32))

M = {
    "body": pbr("Dumpster", (1, 1, 1), tex=PIC, rough=0.55),
    "bags": pbr("DumpsterBags", (1, 1, 1), tex=BAG_PIC, rough=0.35),
    "metal": pbr("DumpsterMetal", hx("#9aa1a6"), rough=0.35, metal=0.8),
    "rubber": pbr("DumpsterRubber", hx("#1c1c1e"), rough=0.85),
}
parts = []


def link(name, bm, mat, uv=None):
    """an object of the mesh, each face facing out from the middle of its own piece (`centre` per face set by the builder), flat"""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = False
    parts.append(o)
    return o


def quad_uv(f, uvl, fn):
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = fn(co.x, co.z, -co.y)


def box(bm, uvl, c, size, fn, skip=()):
    """a box (the game's frame: middle c, size (x, y, z)), each face's points' places in the picture by fn(x, y, z); `skip` its faces left out
    ('y0' its foot)"""
    hxs, hys, hzs = size[0] / 2, size[1] / 2, size[2] / 2
    vs = {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                vs[(sx, sy, sz)] = bm.verts.new(P(c[0] + sx * hxs, c[1] + sy * hys, c[2] + sz * hzs))
    faces = {'x0': [(-1, -1, -1), (-1, -1, 1), (-1, 1, 1), (-1, 1, -1)], 'x1': [(1, -1, -1), (1, 1, -1), (1, 1, 1), (1, -1, 1)],
             'y0': [(-1, -1, -1), (1, -1, -1), (1, -1, 1), (-1, -1, 1)], 'y1': [(-1, 1, -1), (-1, 1, 1), (1, 1, 1), (1, 1, -1)],
             'z0': [(-1, -1, -1), (-1, 1, -1), (1, 1, -1), (1, -1, -1)], 'z1': [(-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]}
    for k, corners in faces.items():
        if k in skip:
            continue
        f = bm.faces.new([vs[c_] for c_ in corners])
        if uvl is not None:
            quad_uv(f, uvl, fn)


# the places in the picture: the front's (across and up it), the back's, the sides' and the bits' (the lower right), the lids' (upper right)
def uv_front(x, y, z):
    return ((x + HALF_TOP) / (2 * HALF_TOP) * 0.68, (y - FOOT_Y) / (TOP_Y - FOOT_Y) * 0.48)


def uv_back(x, y, z):
    return ((x + HALF_TOP) / (2 * HALF_TOP) * 0.68, 0.5 + (y - FOOT_Y) / (TOP_Y - FOOT_Y) * 0.48)


def uv_side(x, y, z):
    return (0.7 + (z - BACK_TOP) / (FRONT_TOP - BACK_TOP) * 0.29, max(0.0, min(0.48, (y - FOOT_Y) / (TOP_Y - FOOT_Y) * 0.48)))


def uv_lid(x, y, z):
    return (0.7 + ((x + HALF_TOP + LIP) / (2 * (HALF_TOP + LIP))) * 0.29, 0.5 + (z - BACK_TOP) / (FRONT_TOP + 0.05 - BACK_TOP) * 0.48)


# ---------------------------------------------------------------- the body: its five outer faces, open at its top (item 1168), the rim round
# its mouth, its inside's walls and floor; the lip, the pockets
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
c = {}
for sx in (-1, 1):
    for top in (0, 1):
        for front in (0, 1):
            x = sx * (HALF_TOP if top else HALF_FOOT)
            y = TOP_Y if top else FOOT_Y
            z = (FRONT_TOP if top else FRONT_FOOT) if front else (BACK_TOP if top else BACK_FOOT)
            c[(sx, top, front)] = bm.verts.new(P(x, y, z))
for key, corners, fn in (
    ('front', [(-1, 0, 1), (1, 0, 1), (1, 1, 1), (-1, 1, 1)], uv_front),
    ('back', [(-1, 0, 0), (-1, 1, 0), (1, 1, 0), (1, 0, 0)], uv_back),
    ('left', [(-1, 0, 0), (-1, 0, 1), (-1, 1, 1), (-1, 1, 0)], uv_side),
    ('right', [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)], uv_side),
    ('foot', [(-1, 0, 0), (1, 0, 0), (1, 0, 1), (-1, 0, 1)], uv_side),
):
    f = bm.faces.new([c[k] for k in corners])
    quad_uv(f, uvl, fn)


# (item 1168: the inside: its walls in from the outside's by WALL at the rim, down to its floor IN_FLOOR over the foot; the outside's lean
# kept (the front out toward the top, the back a little); its corners' places in the grime's strip, across along u, up along v)
def half_at(y):
    return HALF_FOOT + (HALF_TOP - HALF_FOOT) * (y - FOOT_Y) / (TOP_Y - FOOT_Y)


def back_at(y):
    return BACK_FOOT + (BACK_TOP - BACK_FOOT) * (y - FOOT_Y) / (TOP_Y - FOOT_Y)


ic = {}
for sx in (-1, 1):
    for top in (0, 1):
        for front in (0, 1):
            y = TOP_Y if top else IN_FLOOR
            ic[(sx, top, front)] = bm.verts.new(P(sx * (half_at(y) - WALL), y, (front_z(y) - WALL) if front else (back_at(y) + WALL)))


def inside_quad(corners, across):
    """a face of the inside, its corners (key, how far across it 0..1) laid in the grime's strip by how far across and how high"""
    f = bm.faces.new([ic[k] for k in corners])
    for lp, a in zip(f.loops, across):
        y = lp.vert.co.z
        lp[uvl].uv = (INSIDE_U[0] + (INSIDE_U[1] - INSIDE_U[0]) * a, INSIDE_V[0] + (INSIDE_V[1] - INSIDE_V[0]) * (y - IN_FLOOR) / (TOP_Y - IN_FLOOR))
    return f


inside_quad([(-1, 0, 1), (-1, 1, 1), (1, 1, 1), (1, 0, 1)], [0, 0, 1, 1])
inside_quad([(-1, 0, 0), (1, 0, 0), (1, 1, 0), (-1, 1, 0)], [0, 1, 1, 0])
inside_quad([(-1, 0, 0), (-1, 1, 0), (-1, 1, 1), (-1, 0, 1)], [0, 0, 1, 1])
inside_quad([(1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)], [0, 1, 1, 0])
floor_f = bm.faces.new([ic[k] for k in [(-1, 0, 0), (-1, 0, 1), (1, 0, 1), (1, 0, 0)]])
for lp, (a, b) in zip(floor_f.loops, [(0, 0), (0, 1), (1, 1), (1, 0)]):
    lp[uvl].uv = (INSIDE_U[0] + (INSIDE_U[1] - INSIDE_U[0]) * a, INSIDE_V[0] + (INSIDE_V[1] - INSIDE_V[0]) * 0.08 * b)
# (the rim: the outside's top edge to the inside's, four strips, the steel's green)
for corners in ([(-1, 1, 1), (1, 1, 1)], [(1, 1, 0), (-1, 1, 0)], [(-1, 1, 0), (-1, 1, 1)], [(1, 1, 1), (1, 1, 0)]):
    a, b = corners
    f = bm.faces.new([c[a], c[b], ic[b], ic[a]])
    quad_uv(f, uvl, uv_side)
# (the lip round its top: four strips standing out past the body, from 1.12 up to 1.19)
ly0, ly1 = LIP_Y
mid = (ly0 + ly1) / 2
box(bm, uvl, (0, mid, front_z(mid) + LIP / 2), (2 * (HALF_TOP + LIP), ly1 - ly0, LIP), uv_side)
box(bm, uvl, (0, mid, BACK_TOP - LIP / 2), (2 * (HALF_TOP + LIP), ly1 - ly0, LIP), uv_side)
for sx in (-1, 1):
    box(bm, uvl, (sx * (HALF_TOP + LIP / 2), mid, (BACK_TOP + FRONT_TOP) / 2), (LIP, ly1 - ly0, FRONT_TOP - BACK_TOP), uv_side)
# (item 1182: no fork pockets (a US front-loader's sleeves): a 子車's, its lifting pins' plates welded on its sides (the pins themselves
# in the grey steel, below); two pressed bands round it, the front's and the back's across its whole width and round its corners, the
# sides' between them (each band's ends inside the next's, none of their faces in one plane with the steel's or another's))
for sx in (-1, 1):
    hp = half_at(PIN_Y)
    box(bm, uvl, (sx * (hp + PLATE_T / 2 - 0.002), PIN_Y, PIN_Z), (PLATE_T + 0.004, PLATE, PLATE), uv_side)
for yb in BAND_Y:
    hb, fz, bz = half_at(yb), front_z(yb), back_at(yb)
    box(bm, uvl, (0, yb, fz + (BAND_OUT - BAND_IN) / 2), (2 * (hb + BAND_OUT), BAND_H, BAND_OUT + BAND_IN), uv_front)
    box(bm, uvl, (0, yb, bz - (BAND_OUT - BAND_IN) / 2), (2 * (hb + BAND_OUT), BAND_H, BAND_OUT + BAND_IN), uv_back)
    for sx in (-1, 1):
        box(bm, uvl, (sx * (hb + (BAND_OUT - BAND_IN) / 2), yb, (fz + bz) / 2), (BAND_OUT + BAND_IN, BAND_H, (fz - BAND_IN) - (bz + BAND_IN)), uv_side)
body = link("DumpsterBody", bm, M["body"])

# (the lids: two slabs over the lip, the back higher, a seam between them; four ribs on each from back to front. Item 1168: each an object of
# its own, its origin on its hinge's line (its back edge, underneath: the game lifts it by turning it about its own x), its points built
# about that and its places in the picture from where they are on the dumpster)
lid_objs = []
for sx in (-1, 1):
    xa, xb = (sx * 0.004, sx * (HALF_TOP + LIP + 0.01))
    x0, x1 = min(xa, xb), max(xa, xb)
    zb, zf = BACK_TOP - LIP - 0.01, FRONT_TOP + LIP + 0.025
    yb, yf = LID_BACK_Y, LID_FRONT_Y
    hx_, hy_, hz_ = (x0 + x1) / 2, yb, zb
    lb = bmesh.new()
    luv = lb.loops.layers.uv.new()

    def at(x, y, z):
        return P(x - hx_, y - hy_, z - hz_)

    def lid_uv(x, y, z):
        return uv_lid(x + hx_, y + hy_, z + hz_)

    vs = {}
    for xi, x in ((0, x0), (1, x1)):
        for zi, z in ((0, zb), (1, zf)):
            yl = yb + (yf - yb) * zi
            vs[(xi, zi, 0)] = lb.verts.new(at(x, yl, z))
            vs[(xi, zi, 1)] = lb.verts.new(at(x, yl + LID_T, z))
    for corners in ([(0, 0, 1), (0, 1, 1), (1, 1, 1), (1, 0, 1)], [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [(0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)],
                    [(1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)], [(0, 0, 0), (0, 0, 1), (1, 0, 1), (1, 0, 0)], [(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)]):
        f = lb.faces.new([vs[k] for k in corners])
        quad_uv(f, luv, lid_uv)
    def on_top(xa, xb, za, zb_, lo, hi, uvf):
        """a block on the lid's top (which slopes down to its front): across xa..xb, front to back za..zb_, from `lo` to `hi` over it"""
        rv = {}
        for zi, z in ((0, za), (1, zb_)):
            yl = yb + (yf - yb) * (z - zb) / (zf - zb) + LID_T
            for xi, xr in ((0, xa), (1, xb)):
                rv[(xi, zi, 0)] = lb.verts.new(at(xr, yl + lo, z))
                rv[(xi, zi, 1)] = lb.verts.new(at(xr, yl + hi, z))
        for corners in ([(0, 0, 1), (0, 1, 1), (1, 1, 1), (1, 0, 1)], [(0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)], [(1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)],
                        [(0, 0, 0), (0, 0, 1), (1, 0, 1), (1, 0, 0)], [(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)], [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)]):
            f = lb.faces.new([rv[k_] for k_ in corners])
            quad_uv(f, luv, uvf)

    # (item 1182: pressed steel, not a front-loader's ribbed plastic: two beads across it, a third and two thirds of the way back from its
    # front; a grab handle near its front edge at its middle, two posts and a bar in the grey steel)
    for t in (0.36, 0.7):
        zc = zf - (zf - zb) * t
        on_top(x0 + 0.05, x1 - 0.05, zc - 0.03, zc + 0.03, -0.002, 0.012, lid_uv)
    hm, hz = (x0 + x1) / 2, zf - 0.08
    for px in (-0.09, 0.09):
        on_top(hm + px - 0.01, hm + px + 0.01, hz - 0.012, hz + 0.012, -0.002, 0.04, lambda *_: HANDLE_UV)
    on_top(hm - 0.11, hm + 0.11, hz - 0.01, hz + 0.01, 0.028, 0.046, lambda *_: HANDLE_UV)
    o = link("DumpsterLid" + ("L" if sx < 0 else "R"), lb, M["body"])
    o.location = P(hx_, hy_, hz_)
    lid_objs.append(o)


# (item 1168: the rubbish inside: tied bags, lumpy, on its floor and one on the others. Each a ball of 80 faces (an icosphere twice cut) drawn out to its size,
# pushed in and out a little at random, its underside flattened where it sits; on top its neck gathered up into a knot (shut: a short tube
# narrowing, a knot round it, ended in a ladder). Its places in the bags' picture laid on it from the front (no seam round it): across along
# u (the black ones in its left half, the white one in its right), up along v)
def bag(bm, uvl, c, size, white, k):
    r = np.random.default_rng(1168 + k)
    g = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    verts = g["verts"]
    sit = c[1] - size[1] * 0.72
    for v in verts:
        d = Vector((v.co.x, v.co.z, -v.co.y))            # (the ball's own point, the game's frame)
        lump = 1 + r.uniform(-0.1, 0.1)
        p = Vector((c[0] + d.x * size[0] * lump, c[1] + d.y * size[1] * lump, c[2] + d.z * size[2] * lump))
        p.y = max(p.y, sit)                              # (flat where it sits)
        v.co = P(*p)
    u0 = 0.5 if white else 0.0

    def uv_of(q):
        gx, gy = q.x - c[0], q.z - c[1]
        return (u0 + 0.02 + 0.46 * max(0.0, min(1.0, 0.5 + gx / (2.4 * size[0]))), max(0.0, min(1.0, 0.5 + gy / (2.4 * size[1]))))

    for f in {f for v in verts for f in v.link_faces}:
        for lp in f.loops:
            lp[uvl].uv = uv_of(lp.vert.co)
    # (its neck and knot: rings round its top, narrowing, a knot's swelling, shut at both ends in ladders (its foot inside the bag))
    top = c[1] + size[1] * 0.92
    rings = []
    for rr, dy in ((0.05, -0.04), (0.017, 0.07), (0.03, 0.10), (0.011, 0.125)):
        rings.append([bm.verts.new(P(c[0] + rr * math.cos(a), top + dy, c[2] + rr * math.sin(a))) for a in [2 * math.pi * i / 6 + 0.3 * k for i in range(6)]])
    for i in range(len(rings) - 1):
        for j in range(6):
            f = bm.faces.new((rings[i][j], rings[i][(j + 1) % 6], rings[i + 1][(j + 1) % 6], rings[i + 1][j]))
            for lp in f.loops:
                lp[uvl].uv = uv_of(lp.vert.co)
    for cap in (ladder_fill(bm, rings[-1]), ladder_fill(bm, list(reversed(rings[0])))):
        for f in cap or []:
            for lp in f.loops:
                lp[uvl].uv = uv_of(lp.vert.co)


bm = bmesh.new()
buv = bm.loops.layers.uv.new()
BAGS = [  # (its middle, its half-sizes across, up, deep; white or not): three along the back on the inside's floor, one before them, one
          # on top of two; each inside the walls by more than its own size (its lumps too), the knots under the rim
    ((-0.53, IN_FLOOR + 0.24, -0.19), (0.27, 0.25, 0.24), False),
    ((0.0, IN_FLOOR + 0.22, -0.19), (0.26, 0.23, 0.24), False),
    ((0.53, IN_FLOOR + 0.25, -0.18), (0.27, 0.26, 0.24), True),
    ((-0.38, IN_FLOOR + 0.2, 0.17), (0.24, 0.21, 0.19), False),
    ((0.26, IN_FLOOR + 0.6, -0.12), (0.26, 0.22, 0.23), False),
]
for k, (c_, size, white) in enumerate(BAGS):
    bag(bm, buv, c_, size, white, k)
bags = link("DumpsterBags", bm, M["bags"])
for poly in bags.data.polygons:
    poly.use_smooth = True



# ---------------------------------------------------------------- the bar along its front and its brackets; the casters' forks
def cylinder(bm, a, b, r, sides):
    """a round bar from a to b (the game's frame), its ends shut by ladders"""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    side = (Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))).cross(d).normalized()
    up = d.cross(side).normalized()
    rings = []
    for e in (a, b):
        rings.append([bm.verts.new(P(*(e + side * (r * math.cos(2 * math.pi * k / sides)) + up * (r * math.sin(2 * math.pi * k / sides))))) for k in range(sides)])
    for k in range(sides):
        k2 = (k + 1) % sides
        bm.faces.new((rings[0][k], rings[0][k2], rings[1][k2], rings[1][k]))
    ladder_fill(bm, rings[1])
    ladder_fill(bm, list(reversed(rings[0])))


bm = bmesh.new()
bar_y = 1.07
bar_z = front_z(bar_y) + 0.05
cylinder(bm, (-HALF_TOP + 0.04, bar_y, bar_z), (HALF_TOP - 0.04, bar_y, bar_z), 0.018, 8)
for sx in (-1, 1):
    box(bm, None, (sx * (HALF_TOP - 0.10), bar_y, front_z(bar_y) + 0.025), (0.03, 0.04, 0.05), None)
WHEELS = [(sx * 0.72, sz) for sx in (-1, 1) for sz in (BACK_FOOT + 0.12, FRONT_FOOT - 0.12)]
for wx, wz in WHEELS:
    # (the fork: two cheeks either side of the wheel, up to a plate under the body)
    for side in (-1, 1):
        box(bm, None, (wx + side * (WHEEL_W / 2 + 0.008), WHEEL_R + 0.02, wz), (0.008, 0.08, 0.05), None)
    box(bm, None, (wx, FOOT_Y - 0.008, wz), (WHEEL_W + 0.04, 0.016, 0.08), None)
# (item 1182: the lifting pins out of their plates (the body's), one each side: a round pin, a flange at its end; the truck's arms take
# them and turn it over into its hopper)
for sx in (-1, 1):
    hp = half_at(PIN_Y) + PLATE_T
    cylinder(bm, (sx * (hp - 0.003), PIN_Y, PIN_Z), (sx * (hp + PIN_OUT), PIN_Y, PIN_Z), PIN_R, 10)
    cylinder(bm, (sx * (hp + PIN_OUT - 0.002), PIN_Y, PIN_Z), (sx * (hp + PIN_OUT + FLANGE_T), PIN_Y, PIN_Z), FLANGE_R, 12)
link("DumpsterMetal", bm, M["metal"])
bm = bmesh.new()
for wx, wz in WHEELS:
    cylinder(bm, (wx - WHEEL_W / 2, WHEEL_R, wz), (wx + WHEEL_W / 2, WHEEL_R, wz), WHEEL_R, 10)
link("DumpsterRubber", bm, M["rubber"])

root = bpy.data.objects.new("Dumpster", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("DUMPSTER_TRIS", sum(tris.values()), tris)
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(2.1, 1.9, 2.9)
    cam.rotation_euler = (P(0, 0.6, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.2, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "commercialDumpster.glb"),
            os.path.join(PROJECT, "blender", "dumpster.blend"), PREVIEW)
print("DUMPSTER_DONE")
