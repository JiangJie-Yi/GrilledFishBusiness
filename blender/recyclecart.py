"""The recycling cart before the shop (子母回收車, item 853, the owner's 「這邊增加子母回收車」, his picture's red box on the front gravel's end at
the building's corner under the sake): recycleCart.glb, node "RecycleCart".

A mother cart (母車) of square steel tube painted a dark green-grey on four casters, its push handle at one end with a black rubber grip, a
rail round the bins' middle to hold them; on it three child bins (子桶) that lift out, each its own colour by what goes in (the shop's
empties: PET bottles blue, cans yellow, glass bottles green), a lid on each with the hole for it and a grip at its front, and on each bin's
front a white label: what goes in, large, in Chinese, small in Japanese under it, the chasing-arrows mark in a band of its colour. Chunky as
the shop's things are (docs/MODELING.md section 5): thick tubes, round-cornered bins, a big handle, clear colours, the wear in the picture.
The Chinese is drawn by blf (FreeType) and sampled into the picture (item 1320: its font's strokes as the text object reads them, a few lost or
out of place; Face.drawn).

The game's frame (y up), its foot's middle at the origin (the wheels' bottoms at y 0), its front (the labels) toward +z; real size (metres):
0.93 long, 0.42 deep, 0.95 tall at the handle.

The picture (1024 square; its rows from the bottom, as Blender keeps them: v = row / 1024): three columns, a bin's each; in each, from the
bottom, its sides (round its outline but the front, 256 rows), its front (the label, 512 rows), its lid's top (256 rows).

Run:
    blender -b --factory-startup --python blender/recyclecart.py -- <project path> [preview.png]
"""
import math
import os
import sys

import blf
import bmesh
import bpy
import imbuf
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(853)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


# ---------------------------------------------------------------- sizes
BIN_W, BIN_D = 0.27, 0.36            # a bin at its foot, across (x) and deep (z)
BIN_FLARE = 0.012                    # how much wider each side it is at its top
BIN_H = 0.56                         # its height
BIN_R = 0.035                        # its corners' round (seen from above), cut in two steps
BIN_GAP = 0.036                      # between two bins at their feet: each flares BIN_FLARE a side up its height, so 0.012 between
                                     # their tops (item 903: at 0.012 their tops ran 1.2 cm into each other, and their lids 4.4 cm, in one plane)
BASE_Y = 0.15                        # the base's top (where the bins stand)
TUBE = 0.028                         # the frame's square tube
LID_T = 0.032                        # a lid's thickness
LID_GROW = 0.016                     # how far a lid reaches out past its bin's top each side, front and back
LID_GROW_X = 0.004                   # and across, toward its neighbours: 4 mm between two lids (item 903)
WHEEL_R, WHEEL_W = 0.05, 0.026
N_BIN = 3
FRAME_W = N_BIN * BIN_W + (N_BIN - 1) * BIN_GAP + 2 * (BIN_FLARE + 0.02)
FRAME_D = BIN_D + 2 * (BIN_FLARE + 0.02)
HANDLE_Y = 0.95
FRONT_HALF = BIN_W / 2 - BIN_R       # the flat front's half width (the label lies on it)

KINDS = [
    # (its colour, its lid's, its word in Chinese, in Japanese, the hole's radius)
    ("#2f6db8", "#25599a", "寶特瓶", "ペットボトル", 0.045),
    ("#e7b22a", "#c99613", "鐵鋁罐", "かん", 0.038),
    ("#3c9a52", "#2f7f42", "玻璃瓶", "びん", 0.05),
]

# (the words in 標楷體, a brush hand as the shop's large lettering is, that has every one of them: YujiBoku, the shop's brush face, has no 鋁)
FONT_ZH = "C:/Windows/Fonts/kaiu.ttf"
FONT_GOTHIC = "C:/Windows/Fonts/YuGothB.ttc"
_GLYPHS = {}
# (a character of FONT_ZH drawn this many pixels to its em, to be sampled from (as blender/komodaru.py's glyph(), item 1315))
GLYPH_EM = 640
_COVER = {}
_FONT_IDS = {}


def glyph_cover(ch, path):
    """a character as the font draws it: how much of each pixel it covers (rows up), GLYPH_EM pixels to its em, in a picture two ems
    square, its pen (on its baseline, at its left) at the picture's (GLYPH_EM / 2, GLYPH_EM / 2). kaiu (DFKai-SB, 標楷體) is one of the
    fonts FreeType calls tricky: its strokes are put in their places by the font's own program as it's drawn, and Blender's text object
    reads its outlines without that program (item 1320: 鐵's and 鋁's 金, 罐's 缶, 玻's and 璃's 王 and 寶's middle lost strokes or had
    them out of place, 瓶's 并 a stroke short). blf draws with FreeType, the program run (None if the font isn't here)"""
    key = (ch, path)
    if key in _COVER:
        return _COVER[key]
    if not os.path.exists(path):
        _COVER[key] = None
        return None
    if path not in _FONT_IDS:
        _FONT_IDS[path] = blf.load(path)
    fid, E = _FONT_IDS[path], GLYPH_EM
    ib = imbuf.new((2 * E, 2 * E))
    blf.size(fid, E)
    with blf.bind_imbuf(fid, ib):
        blf.color(fid, 1, 1, 1, 1)
        blf.position(fid, E / 2, E / 2, 0)
        blf.draw_buffer(fid, ch)
    tmp = os.path.join(bpy.app.tempdir, "recyclecart_glyph.png")         # (this run's own, cleared as Blender quits)
    imbuf.write(ib, filepath=tmp)
    ib.free()
    img = bpy.data.images.load(tmp)
    cov = np.array(img.pixels[:], np.float32).reshape(2 * E, 2 * E, 4)[..., 0]
    bpy.data.images.remove(img)
    _COVER[key] = cov
    return cov


def word_cover(text, path):
    """a word as the font draws it, each character an em on from the one before (as the text object set them: the font's every one of
    these an em wide): how much of each pixel it covers (rows up, GLYPH_EM pixels an em), cut to its ink (its outline: where it covers
    half a pixel or more) and a few pixels round it; its ink's width and height in ems, and its ink's middle in that picture (pixels; None
    if the font isn't here)"""
    E = GLYPH_EM
    cov = np.zeros((2 * E, (len(text) + 1) * E), np.float32)
    for i, ch in enumerate(text):
        g = glyph_cover(ch, path)
        if g is None:
            return None
        cov[:, i * E:i * E + 2 * E] = np.maximum(cov[:, i * E:i * E + 2 * E], g)
    ys, xs = np.nonzero(cov >= 0.5)
    if not len(xs):
        return None
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    ca, cb = max(0, x0 - 3), min(cov.shape[1], x1 + 3)
    ra, rb = max(0, y0 - 3), min(cov.shape[0], y1 + 3)
    return cov[ra:rb, ca:cb], (x1 - x0) / E, (y1 - y0) / E, ((x0 + x1) / 2 - ca, (y0 + y1) / 2 - ra)


def box_mean(cov, xa, xb, ya, yb):
    """the mean of a picture (rows up) over each box [xa, xb] x [ya, yb] (its pixels' units: pixel (i, j) the square from (j, i) to
    (j + 1, i + 1); nothing outside it), exactly: its sums from the corner bilinear between pixels' corners, as they are for pixels each
    of one value"""
    S = np.zeros((cov.shape[0] + 1, cov.shape[1] + 1), np.float64)
    S[1:, 1:] = cov.astype(np.float64).cumsum(0).cumsum(1)
    H, W = cov.shape

    def F(x, y):
        x, y = np.clip(x, 0, W), np.clip(y, 0, H)
        i, j = np.minimum(np.floor(y), H - 1).astype(np.int64), np.minimum(np.floor(x), W - 1).astype(np.int64)
        fy, fx = y - i, x - j
        return (S[i, j] * (1 - fx) * (1 - fy) + S[i, j + 1] * fx * (1 - fy) + S[i + 1, j] * (1 - fx) * fy + S[i + 1, j + 1] * fx * fy)
    return (F(xb, yb) - F(xa, yb) - F(xb, ya) + F(xa, ya)) / np.maximum(1e-12, (xb - xa) * (yb - ya))


def glyphs(text, path):
    """a text's letters as triangles (y up), centred on their middle (none if the font isn't here)"""
    key = (text, path)
    if key in _GLYPHS:
        return _GLYPHS[key]
    tris = []
    if os.path.exists(path):
        cu = bpy.data.curves.new("glyphs", "FONT")
        cu.body = text
        cu.font = bpy.data.fonts.load(path, check_existing=True)
        cu.size = 1.0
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
    _GLYPHS[key] = tris
    return tris


def raster(tris, h, w, ss=3):
    """how much of each pixel of an h x w picture the triangles (pixel coordinates: x a column, y a row) cover"""
    m = np.zeros((h * ss, w * ss), np.float32)
    for tri in tris:
        q = [(x * ss, y * ss) for x, y in tri]
        x0, x1 = max(0, int(min(p[0] for p in q)) - 1), min(w * ss, int(max(p[0] for p in q)) + 2)
        y0, y1 = max(0, int(min(p[1] for p in q)) - 1), min(h * ss, int(max(p[1] for p in q)) + 2)
        if x1 <= x0 or y1 <= y0:
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
        (ax, ay), (bx, by), (cx, cy) = q
        d1 = (bx - ax) * (yy - ay) - (by - ay) * (xx - ax)
        d2 = (cx - bx) * (yy - by) - (cy - by) * (xx - bx)
        d3 = (ax - cx) * (yy - cy) - (ay - cy) * (xx - cx)
        ins = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], ins)
    return m.reshape(h, ss, w, ss).mean(axis=(1, 3))


class Face:
    """a part of the picture painted in metres: `w` x `h` pixels over `mw` x `mh` metres, x across, y up (its row 0 the bottom, as the
    picture's are)"""

    def __init__(self, w, h, mw, mh):
        self.w, self.h, self.sx, self.sy = w, h, w / mw, h / mh
        self.X = np.broadcast_to(((np.arange(w) + 0.5) / self.sx)[None, :], (h, w))
        self.Y = np.broadcast_to(((np.arange(h) + 0.5) / self.sy)[:, None], (h, w))

    def tris(self, tris):
        """triangles in metres into this face's pixels"""
        return raster([[(x * self.sx, y * self.sy) for x, y in t] for t in tris], self.h, self.w)

    def text(self, text, path, cx, cy, height, max_w=None):
        """a text's coverage, its middle at (cx, cy) m, `height` m tall (narrowed to `max_w` m if wider)"""
        g = glyphs(text, path)
        if not g:
            return np.zeros((self.h, self.w), np.float32)
        ys = [p[1] for t in g for p in t]
        xs = [p[0] for t in g for p in t]
        k = height / max(1e-6, max(ys) - min(ys))
        kx = k if max_w is None else min(k, max_w / max(1e-6, max(xs) - min(xs)))
        return self.tris([[(cx + x * kx, cy + y * k) for x, y in t] for t in g])

    def drawn(self, text, path, cx, cy, height, max_w=None):
        """a text's coverage as text() sets it (its ink's middle at (cx, cy) m, its ink `height` m tall, narrowed to `max_w` m if wider),
        its characters as the font draws them (word_cover: for a font like kaiu, whose outlines the text object reads wrong): each of this
        face's pixels the mean of what the drawing covers over it"""
        wc = word_cover(text, path)
        if wc is None:
            return np.zeros((self.h, self.w), np.float32)
        cov, iw, ih, (mx, my) = wc
        # (metres an em, up and across, as text() has them)
        k = height / ih
        kx = k if max_w is None else min(k, max_w / iw)
        # (a metre of the face in the drawing's pixels; each of the face's pixels' sides there)
        px, py = GLYPH_EM / kx, GLYPH_EM / k
        x0 = np.arange(self.w) / self.sx
        y0 = np.arange(self.h) / self.sy
        xa, xb = mx + (x0 - cx) * px, mx + (x0 + 1 / self.sx - cx) * px
        ya, yb = my + (y0 - cy) * py, my + (y0 + 1 / self.sy - cy) * py
        return box_mean(cov, xa[None, :], xb[None, :], ya[:, None], yb[:, None]).astype(np.float32)

    def rrect(self, x0, y0, x1, y1, r):
        """a rounded rectangle's coverage (metres), soft over a pixel"""
        dx = np.maximum(0, np.maximum(x0 + r - self.X, self.X - (x1 - r)))
        dy = np.maximum(0, np.maximum(y0 + r - self.Y, self.Y - (y1 - r)))
        return np.clip((r - np.sqrt(dx * dx + dy * dy)) * self.sx + 0.5, 0, 1)


# ---------------------------------------------------------------- the picture
AW, AH = 1024, 1024
CELL = AW // N_BIN                   # a bin's column, 341 px
SIDE_R, FRONT_R, LID_R = (0, 256), (256, 768), (768, 1024)
pic = np.zeros((AH, AW, 3), np.float32)
grain = fbm(AW, 24, 24, 4)
streak = fbm(AW, 3, 40, 3)


def bin_outline(w, d, r):
    """a bin's outline seen from above: a rectangle w x d, its corners cut round in two steps; points from the front's middle round toward
    +x (the front at +z), and the length along it to each (and back round to the start)"""
    hw, hd = w / 2, d / 2
    pts = [(0.0, hd)]
    for cx, cz, a0 in ((hw - r, hd - r, math.pi / 2), (hw - r, -hd + r, 0.0), (-hw + r, -hd + r, -math.pi / 2), (-hw + r, hd - r, math.pi)):
        for k in range(3):
            a = a0 - k * math.pi / 4
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    s, acc = [0.0], 0.0
    for a, b in zip(pts, pts[1:] + pts[:1]):
        acc += math.hypot(b[0] - a[0], b[1] - a[1])
        s.append(acc)
    return pts, s


OUT0, S0 = bin_outline(BIN_W, BIN_D, BIN_R)
PERIM = S0[-1]
SIDE_LEN = PERIM - 2 * FRONT_HALF     # round from the front's right end to its left end

for k, (col, lid, word, jword, hole) in enumerate(KINDS):
    x0 = k * CELL
    base = np.array(hx(col), np.float32)
    # ---- its sides: moulded plastic, a fine grain, ribs up it every so often, darker and scuffed toward its foot
    r0, r1 = SIDE_R
    hh = r1 - r0
    up = ((np.arange(hh, dtype=np.float32) + 0.5) / hh)[:, None]
    shade = 0.86 + 0.14 * up + 0.05 * (grain[r0:r1, x0:x0 + CELL] - 0.5)
    cell = base[None, None, :] * shade[:, :, None]
    u = (np.arange(CELL, dtype=np.float32) + 0.5) / CELL
    rib = np.abs(((u * 9) % 1.0) - 0.5) < 0.06
    cell[:, rib] *= 0.88
    dirt = np.clip((0.18 - up) / 0.18, 0, 1) * (0.3 + 0.3 * streak[r0:r1, x0:x0 + CELL])
    pic[r0:r1, x0:x0 + CELL] = cell * (1 - dirt[:, :, None] * 0.5)
    # ---- its front: the same plastic, and the label (a white card, a band of its colour across its top with the chasing arrows white in
    # it, the word large under it, the Japanese small under that), painted in metres on the front's flat
    r0, r1 = FRONT_R
    f = Face(CELL, r1 - r0, 2 * FRONT_HALF, BIN_H)
    shade = 0.86 + 0.14 * (f.Y / BIN_H) + 0.05 * (grain[r0:r1, x0:x0 + CELL] - 0.5)
    front = base[None, None, :] * shade[:, :, None]
    dirt = np.clip((0.1 - f.Y) / 0.1, 0, 1) * (0.3 + 0.3 * streak[r0:r1, x0:x0 + CELL])
    front = front * (1 - dirt[:, :, None] * 0.5)
    cx_ = FRONT_HALF
    cl, cr_, cb, ct = cx_ - 0.078, cx_ + 0.078, 0.2, 0.47
    card = f.rrect(cl, cb, cr_, ct, 0.012)
    paint = np.broadcast_to(np.array(hx("#f4f1e8"), np.float32), front.shape).copy()
    kind_col = np.array(hx(col), np.float32) * 0.9
    band_b = ct - (ct - cb) * 0.36
    band = f.rrect(cl, band_b, cr_, ct, 0.012) * (f.Y >= band_b)
    paint = mix(paint, kind_col, band)
    # (the chasing arrows: three, each bent round a third of a ring, its head on round)
    mcx, mcy, mr = cx_, (band_b + ct) / 2, (ct - band_b) * 0.32
    arrows = []
    for j in range(3):
        a0 = math.pi / 2 + j * 2 * math.pi / 3
        steps = [a0 - t * (2 * math.pi / 3) * 0.72 / 6 for t in range(7)]
        w_ = mr * 0.17
        for a, b in zip(steps, steps[1:]):
            pa = (mcx + mr * math.cos(a), mcy + mr * math.sin(a))
            pb = (mcx + mr * math.cos(b), mcy + mr * math.sin(b))
            na = (math.cos(a) * w_, math.sin(a) * w_)
            nb = (math.cos(b) * w_, math.sin(b) * w_)
            arrows += [[(pa[0] + na[0], pa[1] + na[1]), (pb[0] + nb[0], pb[1] + nb[1]), (pb[0] - nb[0], pb[1] - nb[1])],
                       [(pa[0] + na[0], pa[1] + na[1]), (pb[0] - nb[0], pb[1] - nb[1]), (pa[0] - na[0], pa[1] - na[1])]]
        e = steps[-1]
        tip = (mcx + mr * math.cos(e - 0.32), mcy + mr * math.sin(e - 0.32))
        hw_ = w_ * 2.3
        arrows.append([(mcx + (mr + hw_) * math.cos(e), mcy + (mr + hw_) * math.sin(e)),
                       (mcx + (mr - hw_) * math.cos(e), mcy + (mr - hw_) * math.sin(e)), tip])
    paint = mix(paint, np.array([1, 1, 1], np.float32), f.tris(arrows))
    ink = np.array(hx("#1d2a33"), np.float32)
    paint = mix(paint, ink, f.drawn(word, FONT_ZH, cx_, cb + (band_b - cb) * 0.6, (band_b - cb) * 0.38, max_w=(cr_ - cl) * 0.86))
    paint = mix(paint, kind_col * 0.85, f.text(jword, FONT_GOTHIC, cx_, cb + (band_b - cb) * 0.2, (band_b - cb) * 0.13, max_w=(cr_ - cl) * 0.7))
    # (the card a little worn: a shade darker at its rim, a smudge)
    rim = np.clip(1 - np.abs(card - 0.5) * 2, 0, 1)
    paint = paint * (1 - 0.15 * rim[:, :, None]) * (1 - 0.05 * (streak[r0:r1, x0:x0 + CELL] - 0.5)[:, :, None])
    pic[r0:r1, x0:x0 + CELL] = mix(front, paint, card)
    # ---- its lid's top: its colour, the hole for what goes in (dark, a raised rim round it lighter), its edge darker where it turns down
    r0, r1 = LID_R
    lw_m = BIN_W + 2 * (BIN_FLARE + LID_GROW_X)
    ld_m = BIN_D + 2 * (BIN_FLARE + LID_GROW)
    f = Face(CELL, r1 - r0, lw_m, ld_m)
    lid_c = np.array(hx(lid), np.float32)
    lc = lid_c[None, None, :] * (0.92 + 0.08 * (grain[r0:r1, x0:x0 + CELL] - 0.5))[:, :, None]
    hcx, hcy = lw_m / 2, ld_m * 0.46
    d = np.sqrt((f.X - hcx) ** 2 + (f.Y - hcy) ** 2)
    ring = np.clip(1 - np.abs(d - hole - 0.006) * f.sx / 4, 0, 1)
    lc = mix(lc, lid_c * 1.3, ring * 0.85)
    inside = np.clip((hole - d) * f.sx + 0.5, 0, 1)
    deep = np.array(hx("#101418"), np.float32)
    lc = mix(lc, deep, inside)
    edge = np.minimum(np.minimum(f.X, lw_m - f.X), np.minimum(f.Y, ld_m - f.Y))
    lc = lc * (1 - 0.2 * np.clip(1 - edge / 0.012, 0, 1))[:, :, None]
    pic[r0:r1, x0:x0 + CELL] = lc

ATLAS = image("recycle_cart", np.clip(pic, 0, 1).astype(np.float32))
M = {
    "bins": pbr("RecycleBins", (1, 1, 1), tex=ATLAS, rough=0.55),
    "frame": pbr("RecycleFrame", hx("#3c4a46"), rough=0.45, metal=0.3),
    "grip": pbr("RecycleGrip", hx("#1c1c1e"), rough=0.8),
    "wheel": pbr("RecycleWheel", hx("#2a2a2c"), rough=0.7),
    "hub": pbr("RecycleHub", hx("#9aa0a4"), rough=0.35, metal=0.8),
}
parts = []


def link(name, bm, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = smooth
    parts.append(o)
    return o


def flat_level(o):
    """its faces lying level shaded flat (a bin's foot, a lid's top and underside, a wheel's sides): smooth with what they close, their
    ladders' end triangles catch the light in spots"""
    for p in o.data.polygons:
        if abs(p.normal.z) > 0.999:
            p.use_smooth = False
    return o


def bin_mesh(k, cx):
    """bin k standing at x `cx`: its outline at its foot flared out to its top; its front's two faces on its front's part of the picture, the
    rest round its sides' part; its foot closed (a ladder)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    n = len(OUT0)
    fx, fz = 1 + 2 * BIN_FLARE / BIN_W, 1 + 2 * BIN_FLARE / BIN_D
    rings = [[bm.verts.new(P(cx + x, BASE_Y, z)) for x, z in OUT0], [bm.verts.new(P(cx + x * fx, BASE_Y + BIN_H, z * fz)) for x, z in OUT0]]
    u0 = k / N_BIN
    hd = BIN_D / 2
    cu = lambda t: u0 + (0.012 + 0.976 * min(1.0, max(0.0, t))) / N_BIN

    def uv(i, j):
        x, z = OUT0[i % n]
        if abs(z - hd) < 1e-9:
            return (u0 + (x / FRONT_HALF * 0.5 + 0.5) / N_BIN, (FRONT_R[0] + j * (FRONT_R[1] - FRONT_R[0])) / AH)
        s = S0[i] if i < n else PERIM
        return (u0 + ((s - FRONT_HALF) / SIDE_LEN) / N_BIN, (SIDE_R[0] + j * (SIDE_R[1] - SIDE_R[0])) / AH)
    for i in range(n):
        i2 = (i + 1) % n
        f = bm.faces.new((rings[0][i], rings[0][i2], rings[1][i2], rings[1][i]))
        on_front = abs(OUT0[i][1] - hd) < 1e-9 and abs(OUT0[i2][1] - hd) < 1e-9
        if on_front:
            # (the front's two halves: from its middle out to its right end, and from its left end in to its middle)
            corners = ((i, 0), (i2, 0), (i2, 1), (i, 1))
            for lp, (ii, jj) in zip(f.loops, corners):
                x, _ = OUT0[ii]
                lp[uvl].uv = (cu(x / FRONT_HALF * 0.5 + 0.5), (FRONT_R[0] + jj * (FRONT_R[1] - FRONT_R[0]) - (3 if jj else -3)) / AH)
        else:
            # (round the sides from the front's right end: s from FRONT_HALF to PERIM - FRONT_HALF; the face wrapping back to the front's
            # left end ends at SIDE_LEN)
            sa = S0[i] - FRONT_HALF
            sb = (S0[i2] if i2 != 0 else PERIM) - FRONT_HALF
            for lp, (ss, jj) in zip(f.loops, ((sa, 0), (sb, 0), (sb, 1), (sa, 1))):
                lp[uvl].uv = (cu(ss / SIDE_LEN), (SIDE_R[0] + jj * (SIDE_R[1] - SIDE_R[0]) - (3 if jj else -3)) / AH)
    for f in ladder_fill(bm, list(reversed(rings[0]))):
        for lp in f.loops:
            lp[uvl].uv = (u0 + 0.5 / N_BIN, (SIDE_R[0] + 4) / AH)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return flat_level(link(f"RecycleBin{k}", bm, M["bins"]))


def lid_mesh(k, cx):
    """bin k's lid over its top: a slab of its outline grown out a little, its top on its lid's part of the picture, its edge and underside
    the lid's colour (the part's middle row), a grip along its front edge"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    gx = 1 + 2 * (BIN_FLARE + LID_GROW_X) / BIN_W
    gz = 1 + 2 * (BIN_FLARE + LID_GROW) / BIN_D
    y0, y1 = BASE_Y + BIN_H + 0.002, BASE_Y + BIN_H + 0.002 + LID_T
    lo = [bm.verts.new(P(cx + x * gx, y0, z * gz)) for x, z in OUT0]
    hi = [bm.verts.new(P(cx + x * gx, y1, z * gz)) for x, z in OUT0]
    n = len(OUT0)
    W2, D2 = BIN_W * gx / 2, BIN_D * gz / 2
    u0 = k / N_BIN

    def uv_top(v):
        x, z = v.co.x - cx, -v.co.y
        a, b = min(1.0, max(0.0, x / W2 * 0.5 + 0.5)), min(1.0, max(0.0, z / D2 * 0.5 + 0.5))
        return (u0 + (0.012 + 0.976 * a) / N_BIN, (LID_R[0] + 3 + b * (LID_R[1] - LID_R[0] - 6)) / AH)
    for i in range(n):
        i2 = (i + 1) % n
        f = bm.faces.new((lo[i], lo[i2], hi[i2], hi[i]))
        for lp in f.loops:
            lp[uvl].uv = uv_top(lp.vert)
    for f in ladder_fill(bm, hi) + ladder_fill(bm, list(reversed(lo))):
        for lp in f.loops:
            lp[uvl].uv = uv_top(lp.vert)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = flat_level(link(f"RecycleLid{k}", bm, M["bins"]))
    # (its grip: a bar along its front edge, standing a little off it, the lid's colour)
    box(f"RecycleLidGrip{k}", (cx, y1 - 0.008, D2 + 0.01), (BIN_W * 0.5, 0.018, 0.016), M["bins"],
        uv=(u0 + 0.12 / N_BIN, (LID_R[0] + 0.88 * (LID_R[1] - LID_R[0])) / AH))
    return o


def box(name, c, size, mat, uv=None):
    """a box (the game's frame: centre c, size (x, y, z)), flat shaded; its UVs all one point of the picture if `uv`"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = P(c[0] + v.co.x * size[0], c[1] + v.co.z * size[1], c[2] - v.co.y * size[2])
    if uv:
        uvl = bm.loops.layers.uv.new()
        for f in bm.faces:
            for lp in f.loops:
                lp[uvl].uv = uv
    return link(name, bm, mat, smooth=False)


def bar(name, a, b, t, mat):
    """a square tube from a to b (the game's frame, along one axis)"""
    c = [(a[i] + b[i]) / 2 for i in range(3)]
    # (exactly as long as a to b: a tube that ran on into the one it meets laid its top in that one's plane)
    size = [max(t, abs(b[i] - a[i])) for i in range(3)]
    return box(name, c, size, mat)


def cyl(name, c, r, length, axis, mat, sides=12):
    """a short round (wheel, grip) centred at c, along `axis` ('x' or 'z'), its ends closed in ladders and shaded flat"""
    bm = bmesh.new()
    rings = []
    for e in (-length / 2, length / 2):
        ring = []
        for k in range(sides):
            a = 2 * math.pi * k / sides
            u, v = r * math.cos(a), r * math.sin(a)
            ring.append(bm.verts.new(P(c[0] + e, c[1] + u, c[2] + v) if axis == "x" else P(c[0] + u, c[1] + v, c[2] + e)))
        rings.append(ring)
    for k in range(sides):
        k2 = (k + 1) % sides
        bm.faces.new((rings[0][k], rings[0][k2], rings[1][k2], rings[1][k]))
    ladder_fill(bm, rings[1])
    ladder_fill(bm, list(reversed(rings[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = link(name, bm, mat)
    ax = Vector((1, 0, 0)) if axis == "x" else Vector((0, -1, 0))
    for p in o.data.polygons:
        if abs(p.normal.dot(ax)) > 0.999:
            p.use_smooth = False
    return o


# ---------------------------------------------------------------- the mother cart
HW, HD = FRAME_W / 2, FRAME_D / 2
yb = BASE_Y - TUBE / 2
# (the base: its frame of four tubes, two slats across under the bins)
bar("RecycleBaseF", (-HW, yb, HD - TUBE / 2), (HW, yb, HD - TUBE / 2), TUBE, M["frame"])
bar("RecycleBaseB", (-HW, yb, -HD + TUBE / 2), (HW, yb, -HD + TUBE / 2), TUBE, M["frame"])
# (the ends' tubes between the long ones, meeting their inner faces)
bar("RecycleBaseL", (-HW + TUBE / 2, yb, -HD + TUBE), (-HW + TUBE / 2, yb, HD - TUBE), TUBE, M["frame"])
bar("RecycleBaseR", (HW - TUBE / 2, yb, -HD + TUBE), (HW - TUBE / 2, yb, HD - TUBE), TUBE, M["frame"])
xs = [-(N_BIN - 1) / 2 * (BIN_W + BIN_GAP) + k * (BIN_W + BIN_GAP) for k in range(N_BIN)]
for j, x in enumerate([(xs[0] + xs[1]) / 2, (xs[1] + xs[2]) / 2]):
    bar(f"RecycleSlat{j}", (x, yb, -HD + TUBE), (x, yb, HD - TUBE), TUBE * 0.8, M["frame"])
# (the rail round the bins' tops, over their labels and under their lids, on posts at the corners)
ry = BASE_Y + BIN_H * 0.9
RT = TUBE * 0.85
bar("RecycleRailF", (-HW + RT, ry, HD - RT / 2), (HW - RT, ry, HD - RT / 2), RT, M["frame"])
bar("RecycleRailB", (-HW + RT, ry, -HD + RT / 2), (HW - RT, ry, -HD + RT / 2), RT, M["frame"])
bar("RecycleRailL", (-HW + RT / 2, ry, -HD + RT), (-HW + RT / 2, ry, HD - RT), RT, M["frame"])
bar("RecycleRailR", (HW - RT / 2, ry, -HD + RT), (HW - RT / 2, ry, HD - RT), RT, M["frame"])
for sz in (-1, 1):
    bar(f"RecyclePostL{sz}", (-HW + RT / 2, BASE_Y, sz * (HD - RT / 2)), (-HW + RT / 2, ry + RT / 2, sz * (HD - RT / 2)), RT, M["frame"])
    # (the handle's posts at the +x end, from the base up past the rail to the grip)
    bar(f"RecycleHandlePost{sz}", (HW - RT / 2, BASE_Y, sz * (HD - RT / 2)), (HW - RT / 2, HANDLE_Y, sz * (HD - RT / 2)), RT, M["frame"])
cyl("RecycleGrip", (HW - RT / 2, HANDLE_Y + 0.006, 0.0), 0.022, FRAME_D - RT - 0.004, "z", M["grip"], sides=8)
# (the casters: a swivel plate under each corner, its fork, the wheel on its axle)
for sx in (-1, 1):
    for sz in (-1, 1):
        # (under the long tubes, in from the ends so the wheels stay within the frame; the plate's top on the tube's underside, the fork from
        # the axle up to it)
        cx_, cz_ = sx * (HW - 0.07), sz * (HD - TUBE / 2)
        plate_lo = BASE_Y - TUBE - 0.008
        box(f"RecycleCasterPlate{sx}{sz}", (cx_, plate_lo + 0.004, cz_), (0.06, 0.008, TUBE), M["hub"])
        box(f"RecycleCasterFork{sx}{sz}", (cx_, (WHEEL_R + plate_lo) / 2, cz_), (0.012, plate_lo - WHEEL_R, WHEEL_W + 0.004), M["hub"])
        cyl(f"RecycleWheel{sx}{sz}", (cx_, WHEEL_R, cz_), WHEEL_R, WHEEL_W, "z", M["wheel"], sides=12)

# ---------------------------------------------------------------- the child bins
for k, x in enumerate(xs):
    bin_mesh(k, x)
    lid_mesh(k, x)

root = bpy.data.objects.new("RecycleCart", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
tris = sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons)
print("RECYCLECART_TRIS", tris, "SIZE", round(FRAME_W, 3), round(FRAME_D, 3), HANDLE_Y)
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    target = P(0, 0.45, 0)
    cam.location = P(0.9, 1.1, 1.6)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.2, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "recycleCart.glb"),
            os.path.join(PROJECT, "blender", "recyclecart.blend"), PREVIEW)
print("RECYCLECART_DONE")
