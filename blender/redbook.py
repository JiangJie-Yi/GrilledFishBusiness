"""The shop's red book (item 1405, the owner's 「底下紅圈放一本紅皮書，裏頭詳細記載著現場客人、外送訂單、外帶客人 的流程。」): an A5 book bound
in red leather, lying on a box on the till counter's low shelf. Clicked, it opens (ui/panels/RedBook: how the shop runs, data/redBook).

Made as the shop's small things are: boards a little bigger than the pages, a rounded spine (an arc, its ends closed in a ladder of quads, no
fan), the page block's edges, brass corners on the front, a ribbon out of its foot; about 70 faces. All of it one picture (1024 x 512): the
front cover's leather with its gold foil (a frame, the shop's name, the title, an emblem, what's in it) pressed in, the plain leather of the
back and spine, the pages' edges, the brass, the ribbon (the game draws it in toon, as the boxes it lies among: colour is all it takes). The
letters are drawn into the picture (the low-poly rule: no letters of mesh), from the font's own outlines.

Run:
    blender -b --factory-startup --python blender/redbook.py -- <project path> [preview.png] [out.glb]
Writes public/models/redBook.glb (or out.glb) and blender/redbook.blend.

Frame: the till's own (+y up, the cashier's side +z), as blender/tillboxes.py's; Blender gets (x, -z, y). The book's foot (its back cover's
underside) at the origin's height, its spine along -x, its head toward -z, the middle of its boards over the origin.
Node the game looks for: RedBook (the root; one mesh under it, RedBookBody)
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
PREVIEW = argv[1] if len(argv) > 1 and argv[1] else None
OUT = os.path.normpath(argv[2]) if len(argv) > 2 and argv[2] else os.path.join(PROJECT, "public", "models", "redBook.glb")

seed(14)
bpy.ops.wm.read_factory_settings(use_empty=True)

# the book: across (spine to fore edge), head to foot, thick; a board's thickness; how far the boards stand out past the pages
BW, BD, BT = 0.148, 0.21, 0.018
CB = 0.0026
OV = 0.0022
# the spine: its arc out SAG past the boards' edge on a round of SR; the boards from where it meets them (X0) to the fore edge (X1)
SAG = 0.003
SR = ((BT / 2) ** 2 + SAG ** 2) / (2 * SAG)
X0 = -BW / 2 + SAG
X1 = BW / 2
BEV = 0.0006


def P(x, y, z):
    return (x, -z, y)


def G(v):
    """a Blender point back in the till's frame"""
    return (v[0], v[2], -v[1])


# =====================================================================
# The picture: where each thing is in it (u0, v0, u1, v1 of 0..1; v up from its foot, as Blender's pictures are)
# =====================================================================
W, H = 1024, 512
FRONT = (0.0, 0.0, 0.7, 1.0)       # the front cover, its length along the picture: 717 x 512, 3.4 pixels a millimetre either way
LEATHER = (0.7, 0.5, 1.0, 1.0)     # the plain leather: the back cover, the spine, the boards' edges
PAGES = (0.7, 0.25, 1.0, 0.5)      # the page block's edges
BRASS = (0.7, 0.0, 0.85, 0.25)
RIBBON = (0.85, 0.0, 1.0, 0.25)
IN = 0.012                         # (every face's picture kept this far inside its place, so filtering never reaches the next place's colours)


def region_px(r):
    return int(r[0] * W), int(r[1] * H), int(r[2] * W), int(r[3] * H)


def in_region(r, s, t):
    """(s, t) of 0..1 put into region r of the picture"""
    return (r[0] + s * (r[2] - r[0]), r[1] + t * (r[3] - r[1]))


def leather(w, h, rng_seed, worn=True):
    """red leather: a deep red, its grain, faint creases, its pores; a little darker toward its edges, where hands have been"""
    seed(rng_seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = xx / max(1, w - 1), yy / max(1, h - 1)
    n = max(w, h)
    grain = fbm(n, 64, 64, 3)[:h, :w]
    crease = fbm(n, 9, 9, 4)[:h, :w]
    base = mix((0.55, 0.07, 0.055), (0.65, 0.105, 0.08), grain)
    base = base * (0.9 + 0.12 * smooth(0.35, 0.75, crease))[..., None]
    pores = np.random.default_rng(rng_seed).random((h, w)) < 0.035
    base[pores] *= 0.8
    if worn:
        edge = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
        base = base * (0.8 + 0.2 * smooth(0.0, 0.05, edge))[..., None]
    return base.astype(np.float32)


# (leather under everything: whatever filtering reaches past a place's edge is leather)
PIC = leather(W, H, 30, worn=False)
x0, y0, x1, y1 = region_px(FRONT)
PIC[y0:y1, x0:x1] = leather(x1 - x0, y1 - y0, 31)
# (the pages' edges: cream, a fine line between every few leaves, a little darker toward the boards)
x0, y0, x1, y1 = region_px(PAGES)
ph, pw = y1 - y0, x1 - x0
pv = (np.arange(ph, dtype=np.float32) / (ph - 1))[:, None]
lines = (np.arange(ph) % 3 == 0).astype(np.float32)[:, None]
pg = np.ones((ph, pw, 3), np.float32) * np.array((0.93, 0.9, 0.82), np.float32)
pg = pg * (1 - 0.07 * lines)[..., None] * (0.88 + 0.12 * np.sin(np.pi * pv))[..., None]
PIC[y0:y1, x0:x1] = pg
x0, y0, x1, y1 = region_px(BRASS)
PIC[y0:y1, x0:x1] = (0.8, 0.62, 0.3)
x0, y0, x1, y1 = region_px(RIBBON)
PIC[y0:y1, x0:x1] = (0.82, 0.62, 0.16)


def front_uv(x, z):
    """the front cover's leather: the book's length along the picture (its head at the left), across it up the picture (the spine at the
    foot)"""
    return in_region(FRONT, IN + (1 - 2 * IN) * (z + BD / 2) / BD, IN + (1 - 2 * IN) * (x - X0) / (X1 - X0))


LM = 0.22                    # (metres of the plain leather across its place)
LO = (X0 - SAG, 0.0, -BD / 2)


def leather_at(a, b):
    """the plain leather, `a` and `b` metres in from its place's corner"""
    return in_region(LEATHER, 2 * IN + (1 - 4 * IN) * a / LM, 2 * IN + (1 - 4 * IN) * b / LM)


def box_uv(ps):
    """the plain leather on a flat face: laid along its two widest ways"""
    ext = [max(p[i] for p in ps) - min(p[i] for p in ps) for i in range(3)]
    n = ext.index(min(ext))
    a, b = [i for i in range(3) if i != n]
    return [leather_at(p[a] - LO[a], p[b] - LO[b]) for p in ps]


# =====================================================================
# The mesh: every face built in the till's frame, a place in the picture for each of its corners, the way it faces
# =====================================================================
verts, faces, uvs, outs = [], [], [], []


def quad(ps, uv, out=None, away=None):
    """a face of the given points (the till's frame) and their places in the picture, turned to face `out` (a direction), or away from the
    point `away` (its part's middle)"""
    base = len(verts)
    verts.extend(P(*p) for p in ps)
    faces.append(tuple(range(base, base + len(ps))))
    uvs.append(uv)
    if out is None:
        c = [sum(p[i] for p in ps) / len(ps) for i in range(3)]
        out = [c[i] - away[i] for i in range(3)]
    outs.append(P(*out))


def board(y0_, y1_, front):
    """a board from the spine's edge (X0) to the fore edge, head to foot, y0_ to y1_ thick; the fore edge's and the ends' edges chamfered
    (BEV); its spine side left open, the spine over it"""
    b = BEV
    hz = BD / 2
    top = [(X0, y1_, -hz + b), (X0, y1_, hz - b), (X1 - b, y1_, hz - b), (X1 - b, y1_, -hz + b)]
    bot = [(X0, y0_, -hz + b), (X1 - b, y0_, -hz + b), (X1 - b, y0_, hz - b), (X0, y0_, hz - b)]
    sides = [
        # fore edge (+x), head (-z), foot (+z)
        [(X1, y0_ + b, -hz + b), (X1, y1_ - b, -hz + b), (X1, y1_ - b, hz - b), (X1, y0_ + b, hz - b)],
        [(X0, y0_ + b, -hz), (X0, y1_ - b, -hz), (X1 - b, y1_ - b, -hz), (X1 - b, y0_ + b, -hz)],
        [(X1 - b, y0_ + b, hz), (X1 - b, y1_ - b, hz), (X0, y1_ - b, hz), (X0, y0_ + b, hz)],
        # the chamfers along the top's rim (fore edge, head, foot) and the bottom's
        [(X1 - b, y1_, -hz + b), (X1 - b, y1_, hz - b), (X1, y1_ - b, hz - b), (X1, y1_ - b, -hz + b)],
        [(X0, y1_, -hz + b), (X1 - b, y1_, -hz + b), (X1 - b, y1_ - b, -hz), (X0, y1_ - b, -hz)],
        [(X1 - b, y1_, hz - b), (X0, y1_, hz - b), (X0, y1_ - b, hz), (X1 - b, y1_ - b, hz)],
        [(X1, y0_ + b, -hz + b), (X1, y0_ + b, hz - b), (X1 - b, y0_, hz - b), (X1 - b, y0_, -hz + b)],
        [(X1 - b, y0_ + b, -hz), (X1 - b, y0_, -hz + b), (X0, y0_, -hz + b), (X0, y0_ + b, -hz)],
        [(X0, y0_ + b, hz), (X0, y0_, hz - b), (X1 - b, y0_, hz - b), (X1 - b, y0_ + b, hz)],
        # the fore edge's two upright corners
        [(X1 - b, y0_ + b, -hz), (X1 - b, y1_ - b, -hz), (X1, y1_ - b, -hz + b), (X1, y0_ + b, -hz + b)],
        [(X1, y0_ + b, hz - b), (X1, y1_ - b, hz - b), (X1 - b, y1_ - b, hz), (X1 - b, y0_ + b, hz)],
        # and the little triangles where three chamfers meet, top and bottom
        [(X1 - b, y1_, -hz + b), (X1, y1_ - b, -hz + b), (X1 - b, y1_ - b, -hz)],
        [(X1 - b, y1_, hz - b), (X1 - b, y1_ - b, hz), (X1, y1_ - b, hz - b)],
        [(X1 - b, y0_, -hz + b), (X1 - b, y0_ + b, -hz), (X1, y0_ + b, -hz + b)],
        [(X1 - b, y0_, hz - b), (X1, y0_ + b, hz - b), (X1 - b, y0_ + b, hz)],
    ]
    quad(top, [front_uv(p[0], p[2]) for p in top] if front else box_uv(top), out=(0.0, 1.0, 0.0))
    quad(bot, box_uv(bot), out=(0.0, -1.0, 0.0))
    mid_ = ((X0 + X1) / 2, (y0_ + y1_) / 2, 0.0)
    for ps in sides:
        quad(ps, box_uv(ps), away=mid_)


board(BT - CB, BT, True)
board(0.0, CB, False)

# the spine: an arc from the top board's edge round to the bottom's, out SAG past them, the book's length; its ends closed in a ladder
N_ARC = 8
CX = X0 - SAG + SR
phi = math.asin((BT / 2) / SR)
arc = [(CX - SR * math.cos(a), BT / 2 + SR * math.sin(a)) for a in np.linspace(phi, -phi, N_ARC + 1)]
STEP = SR * 2 * phi / N_ARC
for i in range(N_ARC):
    (xa, ya), (xb, yb) = arc[i], arc[i + 1]
    sa, sb = i * STEP, (i + 1) * STEP
    quad([(xa, ya, -BD / 2), (xa, ya, BD / 2), (xb, yb, BD / 2), (xb, yb, -BD / 2)],
         [leather_at(0, sa), leather_at(BD, sa), leather_at(BD, sb), leather_at(0, sb)],
         out=((xa + xb) / 2 - CX, (ya + yb) / 2 - BT / 2, 0.0))
for z, s in ((-BD / 2, -1.0), (BD / 2, 1.0)):
    for i in range(N_ARC // 2):
        a, b_, c, d = arc[i], arc[i + 1], arc[N_ARC - i - 1], arc[N_ARC - i]
        pts = [a, b_, c, d] if i < N_ARC // 2 - 1 else [a, b_, d]
        ps = [(p[0], p[1], z) for p in pts]
        quad(ps, [leather_at(p[0] - LO[0], p[1]) for p in ps], out=(0.0, 0.0, s))

# the page block's edges: the fore edge, the head and the foot, between the boards, set back OV (its top and bottom against the boards'
# insides; its back in the spine, not made)
px0, px1, pz0, pz1, py0, py1 = X0, X1 - OV, -BD / 2 + OV, BD / 2 - OV, CB, BT - CB


def page_uv(along, y):
    return in_region(PAGES, 3 * IN + (1 - 6 * IN) * along, 3 * IN + (1 - 6 * IN) * (y - py0) / (py1 - py0))


quad([(px1, py0, pz0), (px1, py1, pz0), (px1, py1, pz1), (px1, py0, pz1)],
     [page_uv(0, py0), page_uv(0, py1), page_uv(1, py1), page_uv(1, py0)], out=(1.0, 0.0, 0.0))
quad([(px0, py0, pz0), (px0, py1, pz0), (px1, py1, pz0), (px1, py0, pz0)],
     [page_uv(0, py0), page_uv(0, py1), page_uv(1, py1), page_uv(1, py0)], out=(0.0, 0.0, -1.0))
quad([(px1, py0, pz1), (px1, py1, pz1), (px0, py1, pz1), (px0, py0, pz1)],
     [page_uv(0, py0), page_uv(0, py1), page_uv(1, py1), page_uv(1, py0)], out=(0.0, 0.0, 1.0))
# (and, between the pages' ends and the boards', at the spine: that end of the gap closed, so nothing's seen through into the spine)
for za, zb in ((-BD / 2, pz0), (pz1, BD / 2)):
    quad([(px0, py0, za), (px0, py1, za), (px0, py1, zb), (px0, py0, zb)],
         [page_uv(0.02, py0), page_uv(0.02, py1), page_uv(0.05, py1), page_uv(0.05, py0)], out=(1.0, 0.0, 0.0))

# brass corners on the front's fore edge: a flat triangle a hair over the leather, its legs CL along the edges
CL, CH = 0.016, 0.0007
for zs in (-1, 1):
    zc, xc = zs * (BD / 2 - BEV * 0.2), X1 - BEV * 0.2
    pa, pb, pc = (xc, BT + 0.0001, zc), (xc - CL, BT + 0.0001, zc), (xc, BT + 0.0001, zc - zs * CL)
    ta, tb, tc = [(p[0], p[1] + CH, p[2]) for p in (pa, pb, pc)]
    uv = in_region(BRASS, 0.5, 0.5)
    quad([ta, tb, tc], [uv] * 3, out=(0.0, 1.0, 0.0))
    cen = [(pa[i] + pb[i] + pc[i]) / 3 for i in range(3)]
    for p0_, p1_ in ((pa, pb), (pb, pc), (pc, pa)):
        t0_, t1_ = (p0_[0], p0_[1] + CH, p0_[2]), (p1_[0], p1_[1] + CH, p1_[2])
        quad([p0_, t0_, t1_, p1_], [uv] * 4, away=(cen[0], p0_[1] + CH / 2, cen[2]))

# the ribbon: from between the leaves out of the foot, over the back board's edge and down onto what the book lies on; its top and its
# underside (its edges, 0.4 mm, not made)
RBW, RBT, RBX = 0.0065, 0.0004, 0.036
path = [(pz1 - 0.005, 0.0088), (pz1 + 0.0006, 0.0078), (BD / 2 + 0.0012, CB + 0.0016), (BD / 2 + 0.006, 0.0011),
        (BD / 2 + 0.012, 0.0004), (BD / 2 + 0.042, 0.0004)]
uv = in_region(RIBBON, 0.5, 0.5)
xl, xr = RBX - RBW / 2, RBX + RBW / 2
for i in range(len(path) - 1):
    (za, ya), (zb, yb) = path[i], path[i + 1]
    up = (0.0, zb - za, -(yb - ya))
    quad([(xl, ya + RBT, za), (xl, yb + RBT, zb), (xr, yb + RBT, zb), (xr, ya + RBT, za)], [uv] * 4, out=up)
    quad([(xr, ya, za), (xr, yb, zb), (xl, yb, zb), (xl, ya, za)], [uv] * 4, out=(0.0, -up[1], -up[2]))

me = bpy.data.meshes.new("RedBookMesh")
me.from_pydata(verts, [], faces)
uvl = me.uv_layers.new(name="UVMap")
for f, fuv in zip(me.polygons, uvs):
    for li, c in zip(f.loop_indices, fuv):
        uvl.data[li].uv = c
me.validate()
me.update()
bm = bmesh.new()
bm.from_mesh(me)
bm.faces.ensure_lookup_table()
flipped = 0
for f, o in zip(bm.faces, outs):
    if f.normal.dot(Vector(o)) < 0:
        f.normal_flip()
        flipped += 1
print("FACES", len(bm.faces), "turned round", flipped)
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
bm.to_mesh(me)
bm.free()
# (smooth round the spine, sharp at every fold of the boards, their chamfers and the brass)
for p in me.polygons:
    p.use_smooth = True
me.set_sharp_from_angle(angle=math.radians(30))
book = bpy.data.objects.new("RedBookBody", me)
bpy.context.collection.objects.link(book)

# =====================================================================
# The foil: each line of the cover's printing made in the font and its triangles drawn into the front's place in the picture, the frame
# and the emblem's ring likewise; gold, the leather pressed darker in a soft rim round it
# =====================================================================
FONT_T = "C:/Windows/Fonts/kaiu.ttf"
FONT_J = "C:/Windows/Fonts/YuGothM.ttc"
KAI = bpy.data.fonts.load(FONT_T) if os.path.exists(FONT_T) else None
YUG = bpy.data.fonts.load(FONT_J) if os.path.exists(FONT_J) else KAI
SS = 4
fx0, fy0, fx1, fy1 = region_px(FRONT)
FW, FH = fx1 - fx0, fy1 - fy0
FOIL = np.zeros((FH * SS, FW * SS), np.float32)
yy_, xx_ = np.mgrid[0:FH * SS, 0:FW * SS].astype(np.float32) + 0.5


def to_px(x, z):
    u, v = front_uv(x, z)
    return (u - FRONT[0]) / (FRONT[2] - FRONT[0]) * FW * SS, (v - FRONT[1]) / (FRONT[3] - FRONT[1]) * FH * SS


def fill(tris):
    for tri in tris:
        q = [to_px(x, z) for x, z in tri]
        xa_, xb_ = int(max(0, min(p[0] for p in q) - 1)), int(min(FW * SS, max(p[0] for p in q) + 2))
        ya_, yb_ = int(max(0, min(p[1] for p in q) - 1)), int(min(FH * SS, max(p[1] for p in q) + 2))
        if xb_ <= xa_ or yb_ <= ya_:
            continue
        X, Y = xx_[ya_:yb_, xa_:xb_], yy_[ya_:yb_, xa_:xb_]
        (ax, ay), (bx, by), (cx, cy) = q
        d1 = (bx - ax) * (Y - ay) - (by - ay) * (X - ax)
        d2 = (cx - bx) * (Y - by) - (cy - by) * (X - bx)
        d3 = (ax - cx) * (Y - cy) - (ay - cy) * (X - cx)
        inside = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
        FOIL[ya_:yb_, xa_:xb_] = np.maximum(FOIL[ya_:yb_, xa_:xb_], inside.astype(np.float32))


MX = (X0 + X1) / 2


def foil_text(body, size, z, font, fit=None):
    """a line of the cover's printing, centred across it at z (the till's frame), `size` high, squeezed to `fit` wide if it's wider"""
    bpy.ops.object.text_add(location=P(MX, BT, z))
    t = bpy.context.active_object
    t.data.body = body
    t.data.size = size
    t.data.align_x = "CENTER"
    t.data.align_y = "CENTER"
    t.data.resolution_u = 10
    if font:
        t.data.font = font
    bpy.ops.object.convert(target="MESH")
    t = bpy.context.active_object
    if fit and t.dimensions.x > fit:
        t.scale.x = fit / t.dimensions.x
    bpy.context.view_layer.update()
    bm_ = bmesh.new()
    bm_.from_mesh(t.data)
    bmesh.ops.triangulate(bm_, faces=bm_.faces[:])
    mw = t.matrix_world.copy()
    tris = [[G(mw @ lp.vert.co)[0::2] for lp in f.loops] for f in bm_.faces]
    bm_.free()
    me_ = t.data
    bpy.data.objects.remove(t, do_unlink=True)
    bpy.data.meshes.remove(me_)
    fill(tris)
    print("FOIL", repr(body), len(tris), "triangles")


def foil_rect(xa, za, xb, zb, w):
    """a frame line round the rectangle, w wide"""
    for (x_a, z_a, x_b, z_b) in ((xa, za, xb, za + w), (xa, zb - w, xb, zb), (xa, za, xa + w, zb), (xb - w, za, xb, zb)):
        fill([[(x_a, z_a), (x_b, z_a), (x_b, z_b)], [(x_a, z_a), (x_b, z_b), (x_a, z_b)]])


def foil_ring(xc, zc, r, w, n=64):
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p = [(xc + (r - w / 2) * math.cos(a0), zc + (r - w / 2) * math.sin(a0)), (xc + (r + w / 2) * math.cos(a0), zc + (r + w / 2) * math.sin(a0)),
             (xc + (r + w / 2) * math.cos(a1), zc + (r + w / 2) * math.sin(a1)), (xc + (r - w / 2) * math.cos(a1), zc + (r - w / 2) * math.sin(a1))]
        fill([[p[0], p[1], p[2]], [p[0], p[2], p[3]]])


foil_rect(X0 + 0.009, -BD / 2 + 0.009, X1 - 0.009, BD / 2 - 0.009, 0.0009)
foil_rect(X0 + 0.0122, -BD / 2 + 0.0122, X1 - 0.0122, BD / 2 - 0.0122, 0.00045)
foil_text("火鉢居酒屋", 0.0095, -0.068, KAI)
foil_text("營業教戰守則", 0.0172, -0.0375, KAI, fit=X1 - X0 - 0.036)
foil_text("営業心得", 0.0068, -0.0135, YUG)
foil_ring(MX, 0.026, 0.0135, 0.0008)
foil_text("火", 0.0155, 0.0262, KAI)
foil_text("現場客人　外帶客人　外送訂單", 0.0058, 0.067, KAI, fit=X1 - X0 - 0.034)

A = FOIL.reshape(FH, SS, FW, SS).mean(axis=(1, 3))
k = np.array([1, 4, 6, 4, 1], np.float32)
blur = A.copy()
for ax in (0, 1):
    blur = sum(np.roll(blur, i - 2, axis=ax) * k[i] for i in range(5)) / k.sum()
shade = np.clip(blur * 1.6, 0, 1)
reg = PIC[fy0:fy1, fx0:fx1]
reg = reg * (1 - 0.4 * shade * (1 - A))[..., None]
seed(33)
gold = np.array((0.9, 0.72, 0.36), np.float32) * (0.9 + 0.1 * fbm(max(FW, FH), 40, 40, 2)[:FH, :FW])[..., None]
reg = reg * (1 - A[..., None]) + gold * A[..., None]
PIC[fy0:fy1, fx0:fx1] = reg
me.materials.append(pbr("RedBook", (1, 1, 1), tex=image("RedBookColour", PIC), rough=0.55))

root = bpy.data.objects.new("RedBook", None)
bpy.context.collection.objects.link(root)
book.parent = root
print("REDBOOK_TRIS", sum(len(p.vertices) - 2 for p in me.polygons), "faces", len(me.polygons), "points", len(me.vertices))
bpy.context.view_layer.update()
lo = [min(G(book.matrix_world @ v.co)[i] for v in me.vertices) for i in range(3)]
hi = [max(G(book.matrix_world @ v.co)[i] for v in me.vertices) for i in range(3)]
print("REDBOOK_BOX mm", [round(v * 1000, 1) for v in lo], [round(v * 1000, 1) for v in hi])

if PREVIEW:
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 1000, 700
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    # (from the cashier's side, a little to the spine's: the cover, the spine, the foot and the ribbon; RB_CAM="x,y,z" moves it)
    cam.location = P(*[float(v) for v in os.environ.get("RB_CAM", "-0.2,0.3,0.36").split(",")])
    cam.rotation_euler = (Vector(P(0.0, 0.0, 0.02)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 50
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.0
    sun.rotation_euler = (math.radians(40), math.radians(10), math.radians(30))
    sc.collection.objects.link(sun)
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.5, 0.45, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    sc.world = w
    bpy.ops.mesh.primitive_plane_add(size=1.2, location=(0, 0, -0.0001))
    floor = bpy.context.active_object
    floor.data.materials.append(pbr("floor", (0.55, 0.42, 0.3), rough=0.8))
    sc.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
    for o in (cam, sun, floor):
        bpy.data.objects.remove(o, do_unlink=True)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
_parts = OUT.split(os.sep)
BLEND = os.path.join(PROJECT, "blender", "redbook.blend") if _parts[-3:-1] == ["public", "models"] else os.path.splitext(OUT)[0] + ".blend"
export_dish(root, [book], OUT, BLEND, ladder=False)
print("REDBOOK_DONE", OUT)
