"""A stack of straw-wrapped sake barrels (菰樽): komodaru.glb, node "Komodaru", three barrels, two on the floor and one sat in the hollow
between them on top, as they're piled by a shop's door. A barrel 0.5 across and 0.47 tall (its straw 0.44, its lid's dome on that), in
metres, z up, the stack's middle at the origin.

Its pictures are all painted here (item 1394, the owner's, 2026-12-09, having laid ours beside the scan he'd given us (item 1280):
「還是不太一樣，所以嚴格來說他不必寫在關於的"使用貼圖"上，而且酒桶上部的貼圖可以參照、桶身的紋理可以模仿、繩子的顏色可以再淡一點，線的綁法
亦可參照，感覺會更自然。」). From item 1280 to item 1393 that scan ("Kazaridaru Sake Barrels (Lowpoly Remesh)" by Dawnstar-Chronicles,
CC BY 4.0) was baked onto our barrels and painted again from it, its pine and chrysanthemums kept and its rope's and inks' colours taken
from it; since item 1394 none of it is in them, so it's no longer credited (the About tab, the README), and this doesn't read it. It was
only looked at, and its lids, its mat's weave and its twine's binding painted after it, our own way:
- the straw a mat of close rows (as the scan's, about 1.2 cm a row), each bound by a thin line across that wavers a little, its straws
  side by side, a shade apart; gathered under each foot to a clean edge and rolled over at its shoulder; all of it white (item 1324, the
  owner's 「清酒這模型要全白，不要褐色」), the labels' paper too (item 1315, his 「這要全白」);
- the labels painted white on the mat itself, its rows and straws showing through (item 1411, the owner's 「正面也得有紋路」; a flat white
  paper over it till then), the print over that, its ink a little thinner in the mat's lines; our own made-up names (八雲泉, 瑞雲錦, 霧ノ松: none a real brewer's nor the shop's own: item 399; docs/MODELING.md, no real
  brands), the small print a label has (登録商標, 地酒, 芳醇清酒...), seals and verses, in black, grey and red (no brown: item 1324); a
  pine's bough over 瑞雲錦's name and a chrysanthemum either side of 霧ノ松, drawn here;
- the ropes, the twine and the twine's two loose ends light brown (item 1375, the owner's 「唯獨繩子是淡褐色」), lighter since item 1394;
  the twine wound round each barrel three times side by side (as the scan's: one cord till then), round each rope it passes but the
  first (whose picture is also its way over the lid) and knotted on the second, its ends hanging from the knot;
- each lid as the scan's (item 1411, the owner's, with a picture of one from above: 「上面這一圈需再做調整」; item 1394's was thin creases,
  an uneven web of twine with rounds broken off and a tuft like a cog): the mat folded over its head in ten broad pleats, each lying over
  the one before it, its shadow on that one crisp, its rows straight across it as close as the body's; a twine tied over it as the scan's
  goes (item 1636, the owner's 「不應該有橫線，你應該要照他的線路走」: item 1411's was our own net, five lines each way straight across the
  whole lid): spokes out from under the tuft to under the rim, each two tied by turns, nearer the tuft and further out by turns, a web of
  diamonds all pointing in at the tuft, no line across it (no star's points round the rim either: item 1375's 「那一圈綁得很像星星」); the
  straws' cut ends a loose tuft in its middle; the rim rolled, the pleats' creases going on over it;
- the normal maps from the painting's own heights: the rows (the labels' too), the pleats' edges, the roll, the ropes' and the twine's
  round and twist.
All of it flat colour, a cartoon (item 1296, the owner's 「材質質感能調成卡通嗎?」: no light or shadow in it but a crease's).

The model is ours (item 72, the owner's, 2026-11-13: "far too many faces; it could be wrapped in a picture alone": a squat cask of 20
sides, its pictures doing the detail), changed a little toward the scan's (item 1280): a touch taller (0.42 to 0.44 and its dome 0.016 to
0.03 over that: the scan's barrels are about as tall as they're wide), its shoulder rounded in to the lid as its straw is rolled; its
ropes where the scan's are (four thick ones up each and the twine round near its head, at each barrel's own heights), drawn with the
sides' own picture, so the painted rope is what's on them; the lid's rope ring gone and the straw no longer frayed over the rims; the
twine's two loose ends hanging from its knot, cut out of a card's picture in the rope's two tones.

Its thick ropes go on over each lid (item 1375, the owner's, 2026-12-09, with a picture of the top one's lid: 「那一圈綁得很像星星、繩子
的模型應延伸到上方，比較一致」: they had stopped at the lid's edge, sunk into it, their way over it only painted on the lid's picture):
each two one rope, up the one side, straight over the lid and down the other (its second and fourth, its first and third, as the scan's
go), on the lid's own faces, laid with a stretch of the sides' painted rope; the two crossing, the second and fourth's over the other,
lifted a little, that one pressed into the straw under it (pressed in more than the other's lifted: the one on top sits on those over
the two under it, lifted till none of it is in them and a hair, and a crossing's the most it's lifted by; with the one over lifted half
a rope's thickness, as at first, it sat 19.5 mm up on one crossing, 12 mm over the ropes elsewhere).

Run:
    blender -b --factory-startup --python blender/komodaru.py -- <project path> [preview.png]
(KOMO_LOOK=<folder>: the painted pictures saved there too, to look at)
"""
import math
import os
import random
import sys

import blf
import bmesh
import bpy
import imbuf
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
LOOK = os.environ.get("KOMO_LOOK")
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(4)
rng = np.random.default_rng(3)


def active():
    return bpy.context.view_layer.objects.active


R, HT = 0.25, 0.44
NA = 20                       # (round the barrel: 16 showed its corners on the outline)
FRONT_U = 0.75                # (where round the picture its front is (toward -y); u grows to the right seen from the front)
# (the body's rings: (height as a share of HT, radius as a share of R): drawn in a little at the foot, full up its middle, its shoulder
# rounding in to the lid as the scan's straw is rolled over its head)
PROFILE = ((0.0, 0.94), (0.05, 0.97), (0.35, 1.0), (0.75, 1.0), (0.9, 0.97), (1.0, 0.82))
# (the lid's rings in from the rim: (share of the rim's radius, height over HT)), its middle the highest, as the scan's
DOME = ((0.8, 0.02), (0.5, 0.03))
TOP = HT + DOME[-1][1]


def r_at(t):
    """the body's radius at a share t of its height (at its vertices)"""
    for (t0, r0), (t1, r1) in zip(PROFILE, PROFILE[1:]):
        if t <= t1:
            return R * (r0 + (r1 - r0) * (t - t0) / (t1 - t0))
    return R * PROFILE[-1][1]


def n_at(t):
    """the body's outward normal at a share t of its height, as (out, up): its two faces' either side of a ring averaged"""
    def seg(j):
        (t0, r0), (t1, r1) = PROFILE[j], PROFILE[j + 1]
        dr, dz = R * (r1 - r0), HT * (t1 - t0)
        ln = math.hypot(dr, dz)
        return dz / ln, -dr / ln
    lid0 = (DOME[0][1], (1 - DOME[0][0]) * R * PROFILE[-1][1])           # (the lid's first face, out and up, as (dz, -dr))
    lid0 = (lid0[0] / math.hypot(*lid0), lid0[1] / math.hypot(*lid0))
    js = [j for j in range(len(PROFILE) - 1) if PROFILE[j][0] <= t <= PROFILE[j + 1][0]]
    ns = [seg(j) for j in js] + ([lid0] if t >= 1.0 else [])
    o, u = sum(n[0] for n in ns) / len(ns), sum(n[1] for n in ns) / len(ns)
    ln = math.hypot(o, u)
    return o / ln, u / ln


def lid_share(p):
    """how far out a point (x, y) over the lid is, as a share of its rim's 20-gon there (1 at the rim, the dome's rings at their DOME
    shares: the lid's faces between them flat, so its height goes straight with this)"""
    a = math.atan2(p[1], p[0]) % (2 * math.pi)
    sg = 2 * math.pi / NA
    return math.hypot(p[0], p[1]) * math.cos(a - (math.floor(a / sg) + 0.5) * sg) / (math.cos(sg / 2) * R * PROFILE[-1][1])


# (the ropes, where the scan's are (as u round each barrel, its picture's): four thick ones up it, none across the label; a thin one round
# it near its head (as a share of HT up it; the scan has none near the foot), knotted on its second thick one, its two ends hanging there)
ROPES = ((0.146, 0.312, 0.552, 0.949), (0.142, 0.305, 0.566, 0.936), (0.151, 0.348, 0.566, 0.941))
BANDS = (0.744, 0.711, 0.832)
ROPE_R, BAND_R = 0.02, 0.007
KNOT = 1

# =====================================================================
# The pictures: the sides' three rows (a barrel each, row 0 the foot of barrel 0; in a row u round the barrel once, v up it) and the lid's
# =====================================================================
SW, RH = 2048, 512
PPM_X, PPM_Y = SW / (2 * math.pi * R), RH / HT        # (pixels a metre, round and up)
ASPECT = PPM_Y / PPM_X                                 # (a character square on the barrel: its height in pixels over its width)
LN = 512


def _box1(a, r, axis):
    n = a.shape[axis]
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis, dtype=np.float64)
    return ((np.take(c, np.arange(2 * r + 1, n + 2 * r + 1), axis=axis) - np.take(c, np.arange(n), axis=axis)) / (2 * r + 1)).astype(np.float32)


def blur(a, r):
    """a box blur `r` pixels each way, three times over (near a gaussian); its edges held"""
    for _ in range(3):
        a = _box1(_box1(a, r, 0), r, 1)
    return a


SS = 2
FONT = "C:/Windows/Fonts/kaiu.ttf"            # (標楷體: a brush's regular hand, every character wanted, kana too)
GLYPH_EM = 640                                # (a character drawn this many pixels to its em, to be sampled from)
# (the middle of a character's em as the text object had it (align CENTER both ways), where the print's places were measured to: from
# blf's pen, in ems; measured on kana, which the font's program leaves as they are: ノ キ リ マ ツ all 0.5 and 0.301)
GLYPH_MID = (0.5, 0.301)
_glyphs = {}
_fonts = {}


def glyph(ch, font=FONT):
    """a character as the font draws it: how much of each pixel it covers (rows up), GLYPH_EM pixels to its em, cut to its ink, and where
    its em's middle is in that picture (x right, y up). kaiu (DFKai-SB) is one of the fonts FreeType calls tricky: its strokes are put in
    their places by the font's own program as it's drawn. Till item 1315 its characters were the text object's outlines (Blender's
    filled mesh of them), read without that program: strokes left out or out of place (瑞's 王 without its upright and its 山 without its
    middle, the owner's 「有一個字糊掉」; 地's upright lost, drawn in by hand; 一's stroke 0.04 of its em short, 口's sides apart). blf
    draws with FreeType, the program run"""
    key = (ch, font)
    if key in _glyphs:
        return _glyphs[key]
    if font not in _fonts:
        _fonts[font] = blf.load(font)
    fid, E = _fonts[font], GLYPH_EM
    n = 2 * E
    ib = imbuf.new((n, n))
    blf.size(fid, E)
    with blf.bind_imbuf(fid, ib):
        blf.color(fid, 1, 1, 1, 1)
        blf.position(fid, E / 2, E / 2, 0)
        blf.draw_buffer(fid, ch)
    path = os.path.join(bpy.app.tempdir, "komodaru_glyph.png")         # (this run's own, cleared as Blender quits)
    imbuf.write(ib, filepath=path)
    ib.free()
    img = bpy.data.images.load(path)
    cov = np.array(img.pixels[:], np.float32).reshape(n, n, 4)[..., 0]
    bpy.data.images.remove(img)
    ys, xs = np.nonzero(cov > 0.01)
    if not len(xs):
        _glyphs[key] = None
        return None
    y0, y1, x0, x1 = max(0, ys.min() - 2), min(n, ys.max() + 3), max(0, xs.min() - 2), min(n, xs.max() + 3)
    g = (cov[y0:y1, x0:x1].copy(), E / 2 + GLYPH_MID[0] * E - x0, E / 2 + GLYPH_MID[1] * E - y0)
    _glyphs[key] = g
    return g


def fill_glyph(mask, g, cx, cy, sx, sy):
    """a character (glyph()) filled into `mask` where it covers at least half of the pixel's middle (its picture's pixels between
    weighed), its em's middle at pixel (cx, cy), scaled `sx`, `sy` pixels an em (`sy` less than nothing: the mask's rows run down)"""
    if g is None:
        return
    cov, ex, ey = g
    h, w = cov.shape
    E = GLYPH_EM
    H_, W_ = mask.shape
    xa, xb = sorted((cx + (0 - ex) / E * sx, cx + (w - ex) / E * sx))
    ya, yb = sorted((cy + (0 - ey) / E * sy, cy + (h - ey) / E * sy))
    c0, c1 = max(0, int(math.floor(xa))), min(W_ - 1, int(math.ceil(xb)))
    r0, r1 = max(0, int(math.floor(ya))), min(H_ - 1, int(math.ceil(yb)))
    if c1 < c0 or r1 < r0:
        return
    gy, gx = np.mgrid[r0:r1 + 1, c0:c1 + 1].astype(np.float64) + 0.5
    bx = ex + (gx - cx) / sx * E - 0.5
    by = ey + (gy - cy) / sy * E - 0.5
    ix, iy = np.floor(bx).astype(np.int64), np.floor(by).astype(np.int64)
    fx, fy = bx - ix, by - iy

    def at(yy, xx):
        ok = (yy >= 0) & (yy < h) & (xx >= 0) & (xx < w)
        return np.where(ok, cov[np.clip(yy, 0, h - 1), np.clip(xx, 0, w - 1)], 0.0)
    v = (at(iy, ix) * (1 - fx) * (1 - fy) + at(iy, ix + 1) * fx * (1 - fy)
         + at(iy + 1, ix) * (1 - fx) * fy + at(iy + 1, ix + 1) * fx * fy)
    mask[r0:r1 + 1, c0:c1 + 1] |= v >= 0.5


def fatten(m, rx, ry):
    """thickened as a broad brush writes: an ellipse `rx` by `ry` (pixels of the mask) stamped along every stroke"""
    if rx < 1 and ry < 1:
        return m
    out = m.copy()
    for dy in range(-ry, ry + 1):
        for dx in range(-rx, rx + 1):
            if (dx / max(rx, 1)) ** 2 + (dy / max(ry, 1)) ** 2 <= 1:
                out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out


class Ink:
    """the new print over the sides' picture (as its file runs: x right, y down), in its pixels; a character `w` pixels across, its
    height ASPECT of that (square on the barrel)"""

    def __init__(self):
        self.layers = []

    def _canvas(self, x0, y0, x1, y1):
        x0, y0, x1, y1 = int(math.floor(x0)), int(math.floor(y0)), int(math.ceil(x1)), int(math.ceil(y1))
        return x0, y0, np.zeros(((y1 - y0) * SS, (x1 - x0) * SS), bool)

    def text(self, chars, x, y, w, colour, vertical=True, gap=1.0, bold=0.0, font=FONT, tall=1.0):
        """`chars` from (x, y) (its first character's middle), down if `vertical`, else to the right; `bold`: a brush's thickening, as a
        share of `w`; `tall`: drawn that much taller than square"""
        sx, sy = w, w * ASPECT * tall
        cs = [(x, y + i * sy * gap) if vertical else (x + i * sx * gap, y) for i in range(len(chars))]
        pad = 0.8 * max(sx, sy) + 4
        ox, oy, m = self._canvas(min(c[0] for c in cs) - pad, min(c[1] for c in cs) - pad,
                                 max(c[0] for c in cs) + pad, max(c[1] for c in cs) + pad)
        for (cx, cy), ch in zip(cs, chars):
            if ch != " ":
                fill_glyph(m, glyph(ch, font), (cx - ox) * SS, (cy - oy) * SS, sx * SS, -sy * SS)
        if bold:
            m = fatten(m, int(round(sx * SS * bold)), int(round(sy * SS * bold * 0.7)))
        self.layers.append((ox, oy, m, colour))

    def shape(self, x0, y0, x1, y1, fn, colour):
        """a shape over a box, from a function of (x, y) in the picture's pixels (boolean)"""
        ox, oy, m = self._canvas(x0, y0, x1, y1)
        yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]].astype(np.float32)
        m[:] = fn(ox + (xx + 0.5) / SS, oy + (yy + 0.5) / SS)
        self.layers.append((ox, oy, m, colour))

    def ring(self, x, y, rw, line, colour):
        """a round seal's ring, `rw` pixels across its middle, its line `line` of that"""
        def fn(px, py):
            d = np.sqrt(((px - x) / rw) ** 2 + ((py - y) / (rw * ASPECT)) ** 2)
            return np.abs(d - 1) < line
        self.shape(x - rw * 1.2, y - rw * 1.2, x + rw * 1.2, y + rw * 1.2, fn, colour)

    def frame(self, x0, y0, x1, y1, line, colour):
        """a square frame, its line `line` pixels across (its height's ASPECT of that)"""
        ly = line * ASPECT

        def fn(px, py):
            inside = (px > x0) & (px < x1) & (py > y0) & (py < y1)
            core = (px > x0 + line) & (px < x1 - line) & (py > y0 + ly) & (py < y1 - ly)
            return inside & ~core
        self.shape(x0 - 2, y0 - 2, x1 + 2, y1 + 2, fn, colour)

    def onto(self, rgb):
        """laid on flat (item 1296: no longer the straw's grain in it), each ink one colour, its edges a pixel soft"""
        H_, W_ = rgb.shape[:2]
        for ox, oy, m, colour in self.layers:
            h, w = m.shape[0] // SS, m.shape[1] // SS
            cov = m.reshape(h, SS, w, SS).mean(axis=(1, 3)).astype(np.float32)
            y0, x0, y1, x1 = max(0, oy), max(0, ox), min(H_, oy + h), min(W_, ox + w)
            c = cov[y0 - oy:y1 - oy, x0 - ox:x1 - ox][..., None]
            sl = (slice(y0, y1), slice(x0, x1))
            rgb[sl] = rgb[sl] * (1 - c) + np.asarray(colour, np.float32)[None, None, :] * c


def print_names(ink, col):
    """our own made-up print (`col`: its inks, "black", "red", "grey"), laid out as a sake barrel's label is"""
    black, red, grey = col["black"], col["red"], col["grey"]
    # (barrel 2, 八雲泉: 八雲 down the right where its first two characters were, 泉 big at the lower left where its third was; a red verse
    # (百藥之長, "the best of all medicines"), a round seal 謹醸 and a tall one 吟醸清酒 where theirs were)
    ink.text("八雲", 1660, 152, 136, black, bold=0.025)
    ink.text("泉", 1475, 300, 215, black, bold=0.025)
    ink.text("百藥", 1289, 136, 36, red, gap=1.05, bold=0.03)
    ink.text("之長", 1233, 172, 42, red, gap=1.05, bold=0.03)
    ink.ring(1278, 334, 63, 0.08, red)
    ink.text("謹醸", 1278, 313, 46, red, bold=0.02)
    ink.frame(1792, 146, 1852, 336, 4, red)
    ink.text("吟醸清酒", 1822, 172, 40, red, gap=1.1, bold=0.02)
    # (barrel 1, 瑞雲錦: 瑞 雲 down the right of the frame, 錦 at the top left, a small red seal 瑞雲之印 under it; a line in grey down
    # the left)
    ink.text("瑞雲", 1636, 734, 122, black, gap=1.33, bold=0.03)
    ink.text("錦", 1461, 734, 122, black, bold=0.03)
    ink.frame(1420, 842, 1502, 930, 3.5, red)
    ink.text("瑞雲", 1481, 864, 30, red, gap=1.12, bold=0.02)
    ink.text("之印", 1442, 864, 30, red, gap=1.12, bold=0.02)
    ink.text("伝統手造り純米酒", 1251, 688, 33, grey, gap=1.08, bold=0.02)
    # (barrel 0, 霧ノ松: down the middle between the chrysanthemums, its reading in red under it; a red verse, a round seal 特撰, a red line
    # down the right)
    ink.text("霧", 1578, 1226, 124, black, bold=0.025)
    ink.text("ノ", 1578, 1312, 74, black, bold=0.03)
    ink.text("松", 1578, 1398, 124, black, bold=0.025)
    ink.text("キリノマツ", 1530, 1468, 26, red, vertical=False, bold=0.02)
    ink.text("霧深き", 1281, 1182, 27, red, gap=1.05, bold=0.02)
    ink.text("山の松に", 1252, 1182, 27, red, gap=1.05, bold=0.02)
    ink.text("酒香る", 1222, 1182, 27, red, gap=1.05, bold=0.02)
    ink.ring(1284, 1399, 56, 0.08, black)
    ink.text("特撰", 1284, 1380, 40, black, bold=0.02)
    ink.text("雪国に酒あり", 1871, 1186, 38, red, gap=1.06, bold=0.02)


def print_kept(ink, col):
    """the small print a sake barrel's label has: 登録商標 over each label (barrel 2's in red, barrel 1's either side of its pine in
    grey, barrel 0's black), 地酒 down barrel 1's right in grey, the frame of its name's four squares, and on barrel 2's back 芳醇清酒
    and 三六立詰 by it, a line between, in a frame with round corners"""
    black, red, brown = col["black"], col["red"], col["grey"]
    for ch, x in zip("登録商標", (1421, 1489, 1587, 1650)):
        ink.text(ch, x, 50, 48, red, tall=0.8, bold=0.02)
    for ch, x in zip("登録商標", (1228, 1291, 1798, 1854)):
        ink.text(ch, x, 601, 46, brown, tall=0.9, bold=0.02)
    ink.text("地酒", 1822, 710, 80, brown, gap=1.3, tall=1.1, bold=0.04)
    ink.frame(1372, 657, 1725, 957, 5, black)
    ink.shape(1544, 657, 1554, 957, lambda px, py: np.abs(px - 1549) < 2.5, black)
    ink.shape(1372, 803, 1725, 813, lambda px, py: np.abs(py - 808) < 2.5 * ASPECT, black)
    for ch, x in zip("登録商標", (1491, 1554, 1617, 1676)):
        ink.text(ch, x, 1100, 46, black, tall=0.93, bold=0.02)
    ink.text("芳醇清酒", 1029, 202, 50, black, gap=47 / (50 * ASPECT), bold=0.03)
    ink.text("三六立詰", 958, 265, 30, black, gap=30 / (30 * ASPECT), bold=0.03)
    ink.shape(984, 188, 993, 362, lambda px, py: np.abs(px - 988.5) < 1.75, black)

    def rounded(px, py, x0=924, y0=171, x1=1082, y1=378, rad=16.0, line=4.5):
        qx = np.abs(px - (x0 + x1) / 2) - ((x1 - x0) / 2 - rad)
        qy = (np.abs(py - (y0 + y1) / 2) - (y1 - y0) / 2) / ASPECT + rad
        sd = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - rad
        return (sd < 0) & (sd > -line)
    ink.shape(920, 167, 1086, 382, rounded, black)


# =====================================================================
# The painting (item 1394: all of it ours, see the head of this file): the sides' picture and the lid's, flat colour
# =====================================================================
NROW = 34                          # (the mat's rows up a barrel, each bound by a line across: as close as the scan's, about 1.2 cm a row;
#                                    22 till item 1394)
VF, VS = 0.045, 0.95               # (its straw gathered under its foot below VF, rolled over its shoulder above VS: shares of its height)
PAPER_LO = 0.075                   # (the label's paper from here up to the roll)
PAINT, PAINT_FILL, INK_GAP = 0.85, 0.15, 0.25     # (the label's painted on the mat (item 1411, the owner's, 2026-12-10, with a picture of one's
#                                    front: 「正面也得有紋路」; a flat white paper laid over the mat till then): how much of the mat's shade shows
#                                    through its white paint, how much of its relief the paint fills, and how much thinner the print's ink
#                                    is in the mat's lines (a little: its characters stay clear, item 1315's 「有一個字糊掉」))
PAPER = (1.0, 1.0, 1.0)            # (its colour: white (item 1315, the owner's 「這要全白」); in the shop's warm light it comes out as a
#                                    white card hung there does)
WHITE = (1.0, 1.0, 1.0)            # (the straw and the lid white as the paper (item 1324, the owner's 「清酒這模型要全白，不要褐色」))
# (the print's inks, as they were: its black and grey neutral (item 1324: 「不要褐色」), its seals red)
INK = {"black": (0.16, 0.16, 0.16), "red": (0.64, 0.17, 0.17), "grey": (0.29, 0.29, 0.29)}
# (the ropes', the twine's and its ends': light brown (item 1375, the owner's 「唯獨繩子是淡褐色」), lighter since item 1394 (「繩子的顏色可
# 以再淡一點」: its light strands had been 0.875, 0.8, 0.722, its dark ones 0.84 of that, its lines 0.55): the light strands, the dark ones,
# the lines between them and along their edges)
ROPE_HI = np.array((0.93, 0.885, 0.80), np.float32)
ROPE_MID, ROPE_EDGE = ROPE_HI * 0.87, ROPE_HI * 0.6
NORMAL = 2.5                       # (the normal maps' strength over the painting's heights)
# (the labels' pictures, drawn here (till item 1394 the scan's own were kept): a pine's bough over 瑞雲錦's label (barrel 1) between its
# 登録 and 商標; a chrysanthemum either side of 霧ノ松 (barrel 0): their boxes as the picture's file runs (x right, y down), each flower's
# head (its middle, the same measure) and which way its stem bows (+1 right), and its own run of chance)
PINE_BOX = (1338, 557, 1776, 652)
KIKU = (((1322, 1118, 1552, 1452), (1436, 1252), 1, 11), ((1606, 1118, 1842, 1452), (1728, 1268), -1, 23))
SA = 3                             # (the labels' pictures drawn this many times finer than the picture, then averaged down: smooth edges)
# (the lid's, item 1411: its tuft's radius and where its rim's rolled, shares of the picture's half; its pleats and how far round they lean
# by the tuft; item 1411's net's lines each way, how far apart, the way its two go (about NET_AT) and how far off each other: no longer drawn
# (item 1636), its chances still drawn so the tuft's after it are as they were)
RT, RO = 0.15, 0.84
# (item 1636, the owner's 「螺旋紋拿掉」「改成直線性的緊縮感」, red lines drawn along the pleats' creases leaning round into the tuft: they
# go straight in to it now, the mat drawn tight into it (no lean, SWIRL 0, item 1411's 0.32), and two pleats more, narrower, for it)
PLEATS, SWIRL = 12, 0.0
NET, NET_STEP, NET_AT, NET_CROSS = 5, 0.33, 0.35, math.radians(76)
# (item 1636: the twine as the scan's goes, out from the tuft: its spokes, and the rounds its knots are on (shares of the picture's half):
# the inner knots on the spokes by the tuft, the middle ones between each two spokes, the outer ones on the spokes again; and where the
# strings go in under the rolled rim, between each two spokes)
SPOKES, WEB_R = 10, (0.27, 0.45, 0.63, 0.9)
# (item 1663, the owner's 「束口做出來」, a red circle round the painted tuft: the mat's mouth at the lid's middle, gathered and tied, made now:
# KNOT_N round; its rings (radius, height over TOP, metres): its foot wide where the pleats are drawn in, sunk a hair into the lid; its
# waist, tied (a bulge where the twine's wound); its cut straws flared out over that, their ends ragged; their tops. Its pictures: its foot
# the lid's own from above; its waist's twine and its brush's side each a strip in a corner of the lid's picture, outside the round the lid
# uses (KNOT_BIND, KNOT_SIDE: u0, v0, u1, v1); its top the picture's middle, KNOT_TOP_UV of its size (under the knot the lid's own middle's
# never seen))
KNOT_N = 12
KNOT_RINGS = ((0.024, -0.0015), (0.0145, 0.010), (0.0152, 0.0135), (0.0138, 0.017), (0.0185, 0.026), (0.0100, 0.0295))
KNOT_BIND, KNOT_SIDE = (0.015, 0.015, 0.2, 0.06), (0.8, 0.015, 0.985, 0.06)
KNOT_TOP_UV = 0.68
# (the pine's and the chrysanthemums' colours)
NEEDLE_DARK, NEEDLE_LIGHT, NEEDLE_EDGE = (0.15, 0.42, 0.19), (0.46, 0.74, 0.31), (0.07, 0.22, 0.1)
BARK, BARK_EDGE = (0.34, 0.22, 0.14), (0.13, 0.08, 0.05)
PETAL_EDGE = (0.72, 0.4, 0.07)
LEAF_DARK, LEAF_LIGHT, LEAF_EDGE, LEAF_VEIN = (0.22, 0.5, 0.21), (0.42, 0.7, 0.31), (0.08, 0.24, 0.09), (0.14, 0.36, 0.14)
STEM = (0.25, 0.48, 0.2)


def hsh(a, s):
    """a number in [0, 1) for each of `a`, the same every run"""
    return (np.sin(a * 12.9898 + s * 78.233) * 43758.5453) % 1.0


def line_cov(d, w):
    """how much of a pixel a line `w` px across covers, `d` px from its middle"""
    return np.clip(w / 2 + 0.5 - np.abs(d), 0, 1)


def soft1(a):
    """a pixel soft (a 3 by 3 box)"""
    return _box1(_box1(a, 1, 0), 1, 1)


class Art:
    """a box of the sides' picture (as its file runs: x right, y down) to draw a picture in, SA times finer: its shapes given by their
    distance, in the picture's pixels across and as many up it (y over ASPECT, so a round thing is round on the barrel), each laid over
    what's drawn before it, an outline round it first; then laid onto the picture"""

    def __init__(self, x0, y0, x1, y1):
        self.x0, self.y0 = int(x0), int(y0)
        self.w, self.h = int(math.ceil(x1)) - self.x0, int(math.ceil(y1)) - self.y0
        yy, xx = np.mgrid[0:self.h * SA, 0:self.w * SA].astype(np.float32)
        self.x = self.x0 + (xx + 0.5) / SA
        self.y = (self.y0 + (yy + 0.5) / SA) / ASPECT
        self.rgb = np.zeros(self.x.shape + (3,), np.float32)        # (premultiplied by its cover)
        self.a = np.zeros(self.x.shape, np.float32)

    def win(self, x0, y0, x1, y1):
        """the art's pixels within (x0, y0)-(x1, y1) (its own measure): their slice and their x, y"""
        j0 = max(0, int((x0 - self.x0) * SA))
        j1 = min(self.x.shape[1], int(math.ceil((x1 - self.x0) * SA)) + 1)
        i0 = max(0, int((y0 * ASPECT - self.y0) * SA))
        i1 = min(self.x.shape[0], int(math.ceil((y1 * ASPECT - self.y0) * SA)) + 1)
        sl = (slice(i0, max(i0, i1)), slice(j0, max(j0, j1)))
        return sl, self.x[sl], self.y[sl]

    def lay(self, d, colour, line=0.0, ink=None, sl=None):
        """the shape `d` (its distance, less than nothing inside; over the window `sl` if given): an outline `line` wide round it in
        `ink`, then `colour` in it (one colour, or one for each of its pixels)"""
        if line:
            self._over(np.clip(0.5 - (d - line) * SA, 0, 1), ink, sl)
        self._over(np.clip(0.5 - d * SA, 0, 1), colour, sl)

    def _over(self, c, colour, sl):
        sl = sl or (slice(None), slice(None))
        col = np.asarray(colour, np.float32)
        if col.ndim == 1:
            col = col[None, None, :]
        rgb, a = self.rgb[sl], self.a[sl]
        rgb[:] = rgb * (1 - c[..., None]) + col * c[..., None]
        a[:] = a * (1 - c) + c

    def onto(self, out):
        """laid onto the picture `out`"""
        h, w = self.h, self.w
        a = self.a.reshape(h, SA, w, SA).mean(axis=(1, 3))
        rgb = self.rgb.reshape(h, SA, w, SA, 3).mean(axis=(1, 3))
        o = out[self.y0:self.y0 + h, self.x0:self.x0 + w]
        o[:] = o * (1 - a[..., None]) + rgb


def sd_stroke(x, y, ax, ay, bx, by, ra, rb=None):
    """the distance to a stroke from (ax, ay) to (bx, by), `ra` its half width at its start and `rb` at its end"""
    rb = ra if rb is None else rb
    dx, dy = bx - ax, by - ay
    t = np.clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
    return np.hypot(x - ax - t * dx, y - ay - t * dy) - (ra + (rb - ra) * t)


def sd_path(x, y, pts, ra, rb=None):
    """the distance to a stroke along the points `pts`, `ra` its half width at the first and `rb` at the last"""
    rb = ra if rb is None else rb
    n = len(pts) - 1
    d = None
    for j in range(n):
        dj = sd_stroke(x, y, *pts[j], *pts[j + 1], ra + (rb - ra) * j / n, ra + (rb - ra) * (j + 1) / n)
        d = dj if d is None else np.minimum(d, dj)
    return d


def sd_oval(x, y, cx, cy, rx, ry, turn=0.0):
    """near enough the distance to an oval `rx` by `ry` about (cx, cy), turned `turn` (radians, y down)"""
    c, s = math.cos(turn), math.sin(turn)
    u, v = (x - cx) * c + (y - cy) * s, -(x - cx) * s + (y - cy) * c
    k = np.hypot(u / rx, v / ry)
    g = np.hypot(u / (rx * rx), v / (ry * ry))
    return np.where(k < 1e-3, -min(rx, ry), (k - 1) * k / np.maximum(g, 1e-9))


def bezier(p0, p1, p2, n=12):
    """n + 1 points along the quadratic curve p0, p1, p2"""
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
            for t in (j / n for j in range(n + 1))]


def along(pts, t):
    """the point a share `t` of the way along the points `pts` (by their count), and the way it runs there (a unit vector)"""
    f = t * (len(pts) - 1)
    j = min(int(f), len(pts) - 2)
    (ax, ay), (bx, by) = pts[j], pts[j + 1]
    ln = math.hypot(bx - ax, by - ay) or 1.0
    return (ax + (bx - ax) * (f - j), ay + (by - ay) * (f - j)), ((bx - ax) / ln, (by - ay) / ln)


def draw_pine(out, box):
    """a pine's bough over a label, drawn here (item 1394; till then the scan's): a gnarled branch along under it, thick at its left and
    thinning out to the right, a few marks of its bark; its needles in fans along it, each a half round of fine needles out from where
    it grows on its twig, their tips a little toothed (dark green at its foot to a light one at its tips, a dark edge round it), those
    behind raised higher on their twigs and a shade darker; a twig down from each to the branch"""
    x0, y0, x1, y1 = box
    art = Art(x0, y0, x1, y1)
    X, Y = art.x, art.y
    foot = y1 / ASPECT
    xs = np.linspace(x0 + 9, x1 - 7, 24)
    ys = foot - 15 - 5 * np.sin((xs - x0) / (x1 - x0) * math.pi * 1.6 + 0.4) - 2.0 * np.sin((xs - x0) * 0.09)
    branch = list(zip(xs.tolist(), ys.tolist()))

    def branch_y(x):
        return float(np.interp(x, xs, ys))
    # (each fan: the x of its foot (from the box's left), how far its twig raises it off the branch, its half width, its height, behind)
    fans = ((52, 17, 47, 50, True), (190, 21, 49, 52, True), (326, 19, 47, 50, True),
            (118, 7, 54, 60, False), (258, 8, 56, 62, False), (394, 9, 43, 48, False))
    e0, e1 = 0.26, math.pi - 0.26
    for fx, rise, rx, ry, behind in fans:
        bx = x0 + fx
        by = branch_y(bx) - rise
        sl, Xw, Yw = art.win(bx - rx - 6, by - ry - 6, bx + rx + 6, by + 4)
        u, v = Xw - bx, by - Yw
        ang = np.arctan2(v, u)
        tooth = 1.8 * (0.5 + 0.5 * np.cos((ang - e0) * 30.0))
        d = np.maximum(sd_oval(Xw, Yw, bx, by, rx, ry) + tooth,
                       np.maximum(u * math.sin(e0) - v * math.cos(e0), v * math.cos(e1) - u * math.sin(e1)))
        t = np.clip(np.hypot(u / rx, v / ry), 0, 1)
        col = mix(np.asarray(NEEDLE_DARK, np.float32), np.asarray(NEEDLE_LIGHT, np.float32), smooth(0.12, 0.95, t))
        r = np.hypot(u, v)
        step = 0.075
        nd = np.abs((ang - e0) / step - np.round((ang - e0) / step)) * step * r
        col = col * (1 - 0.42 * line_cov(nd, 1.0) * smooth(0.14, 0.24, t))[..., None]
        if behind:
            col = col * 0.86
        art.lay(d, col, 1.9, NEEDLE_EDGE, sl)
        # (its twig down to the branch, from a little to the left of under it)
        tx = bx - 0.18 * rx
        sl, Xw, Yw = art.win(min(tx, bx) - 8, by - 4, max(tx, bx) + 8, branch_y(tx) + 6)
        art.lay(sd_stroke(Xw, Yw, tx, branch_y(tx) - 1.0, bx, by + 1.5, 2.6, 1.6), BARK, 1.3, BARK_EDGE, sl)
    art.lay(sd_path(X, Y, branch, 5.6, 2.2), BARK, 1.5, BARK_EDGE)
    # (a few marks of its bark along the branch: short dark strokes across it)
    for j, x_ in enumerate(np.linspace(x0 + 30, x1 - 60, 9)):
        y_ = branch_y(x_)
        w_ = 4.6 - 2.6 * (x_ - x0) / (x1 - x0)
        sl, Xw, Yw = art.win(x_ - 8, y_ - 8, x_ + 8, y_ + 8)
        art.lay(sd_stroke(Xw, Yw, x_ - 2.0, y_ - w_ * 0.6, x_ + 2.5, y_ + w_ * 0.5, 0.7), BARK_EDGE, 0.0, None, sl)
    art.onto(out)


def draw_chrysanthemum(out, box, head, lean, seed):
    """a chrysanthemum over a label, drawn here (item 1394; till then the scan's): its head seen a little from the side (rows of narrow
    petals: the back ones long and up round it, a cup of short ones up in its middle, the front ones short and down over its foot; gold,
    darker behind, lighter to their tips, an orange edge); a stem bowed down from under it to the box's foot, a lobed leaf off it behind
    the head and three down it (two greens, a dark edge, a midrib and its veins)"""
    x0, y0, x1, y1 = box
    art = Art(x0, y0, x1, y1)
    X, Y = art.x, art.y
    rnd = np.random.default_rng(seed)
    hx, hy = head[0], head[1] / ASPECT
    foot = y1 / ASPECT - 3
    stem = bezier((hx, hy + 18), (hx + lean * 34, (hy + foot) / 2 + 12), (hx - lean * 12, foot), 16)

    def leaf(t_, side, ln, wd, tilt):
        (sx, sy), _ = along(stem, t_)
        dx, dy = side * math.cos(tilt), -math.sin(tilt)
        px_, py_ = -dy, dx
        bx, by = sx + dx * 7, sy + dy * 7
        cx, cy = bx + dx * ln * 0.5, by + dy * ln * 0.5
        turn = math.atan2(dy, dx)
        m = ln * 0.55 + wd
        sl, Xw, Yw = art.win(cx - m, cy - m, cx + m, cy + m)
        d = sd_oval(Xw, Yw, cx, cy, ln * 0.5, wd * 0.42, turn)
        for s_, w_, r_ in ((-0.12, 0.42, 0.34), (0.22, 0.4, 0.31), (0.5, 0.3, 0.24)):
            for sg in (-1, 1):
                lx = cx + dx * s_ * ln + px_ * sg * w_ * wd
                ly = cy + dy * s_ * ln + py_ * sg * w_ * wd
                d = np.minimum(d, sd_oval(Xw, Yw, lx, ly, r_ * wd * 1.15, r_ * wd, turn))
        tt = np.clip(((Xw - bx) * dx + (Yw - by) * dy) / ln, 0, 1)
        col = mix(np.asarray(LEAF_DARK, np.float32), np.asarray(LEAF_LIGHT, np.float32), smooth(0.0, 0.9, tt))
        # (its petiole from the stem, then the leaf, its midrib and two veins each side)
        sl2, Xp, Yp = art.win(min(sx, bx) - 5, min(sy, by) - 5, max(sx, bx) + 5, max(sy, by) + 5)
        art.lay(sd_stroke(Xp, Yp, sx, sy, bx, by, 2.2, 1.8), STEM, 1.2, LEAF_EDGE, sl2)
        art.lay(d, col, 1.7, LEAF_EDGE, sl)
        tipx, tipy = bx + dx * ln * 0.96, by + dy * ln * 0.96
        art.lay(sd_stroke(Xw, Yw, bx, by, tipx, tipy, 1.1, 0.45), LEAF_VEIN, 0.0, None, sl)
        for s_ in (0.3, 0.6):
            ox, oy = bx + dx * s_ * ln, by + dy * s_ * ln
            for sg in (-1, 1):
                ex = ox + dx * 0.16 * ln + px_ * sg * 0.33 * wd
                ey = oy + dy * 0.16 * ln + py_ * sg * 0.33 * wd
                art.lay(sd_stroke(Xw, Yw, ox, oy, ex, ey, 0.7, 0.35), LEAF_VEIN, 0.0, None, sl)

    sl, Xw, Yw = art.win(min(p[0] for p in stem) - 8, hy, max(p[0] for p in stem) + 8, foot + 4)
    art.lay(sd_path(Xw, Yw, stem, 3.4, 2.8), STEM, 1.3, LEAF_EDGE, sl)
    leaf(0.06, -lean, 46, 25, 1.05)
    leaf(0.42, -lean, 50, 27, 0.5)
    leaf(0.6, lean, 54, 29, 0.32)
    leaf(0.85, -lean, 44, 24, 0.18)

    def petal(cx, cy, ang, L, ra, rb, c0, c1, start, sq):
        ex, ey = math.cos(ang), -math.sin(ang) * sq
        ax_, ay_ = cx + ex * L * start, cy + ey * L * start
        bx_, by_ = cx + ex * L, cy + ey * L
        sl, Xw, Yw = art.win(min(ax_, bx_) - ra - 4, min(ay_, by_) - ra - 4, max(ax_, bx_) + ra + 4, max(ay_, by_) + ra + 4)
        d = sd_stroke(Xw, Yw, ax_, ay_, bx_, by_, ra, rb)
        tt = np.clip(((Xw - ax_) * (bx_ - ax_) + (Yw - ay_) * (by_ - ay_)) / ((bx_ - ax_) ** 2 + (by_ - ay_) ** 2 + 1e-6), 0, 1)
        art.lay(d, mix(np.asarray(c0, np.float32), np.asarray(c1, np.float32), tt), 1.3, PETAL_EDGE, sl)

    # (its rows of petals, back to front: (how many, from and to which way (maths' angles, up +), how long, how wide at its foot and its
    # tip, its colours at its foot and tip, where along it a petal starts, how flat the row is seen, how far its middle is down or up)
    rows = ((17, math.pi + 0.34, -0.34, 64, 7.4, 5.0, (0.84, 0.5, 0.1), (0.95, 0.67, 0.17), 0.18, 0.8, 0.0),
            (14, math.pi + 0.14, -0.14, 49, 7.0, 5.0, (0.92, 0.6, 0.12), (1.0, 0.77, 0.25), 0.16, 0.8, 0.0),
            (9, math.pi - 0.45, 0.45, 29, 6.4, 5.0, (0.99, 0.8, 0.3), (1.0, 0.92, 0.55), 0.1, 0.78, -6.0),
            (11, -0.36, -math.pi + 0.36, 35, 7.0, 5.6, (0.97, 0.7, 0.2), (1.0, 0.87, 0.42), 0.05, 0.62, 7.0))
    for n_, a0, a1, L, ra, rb, c0, c1, start, sq, dy in rows:
        for j in range(n_):
            a = a0 + (a1 - a0) * j / (n_ - 1) + rnd.uniform(-0.04, 0.04)
            petal(hx, hy + dy, a, L * rnd.uniform(0.92, 1.06), ra, rb, c0, c1, start, sq)
    art.onto(out)


def straw_band(vp, X, base, seed):
    """a barrel's straw mat, flat, woven as the scan's is (item 1394, the owner's 「桶身的紋理可以模仿」): close rows (NROW), each bound by a
    thin line across that wavers a little, the straws in each side by side, each a shade apart with a fine line between, the row a
    little fuller in its middle than at its lines; gathered under its foot (close upright strokes, a line where it turns under), rolled
    over at its head (its straw slanting round it, a line under the roll); and its heights (each row round between its lines, its straws'
    ridges, the roll's round), and where its lines are (its rows' and its straws' edges: the print's ink is thinner in them)"""
    P = RH / NROW
    wav = 0.9 * np.sin(X * (2 * math.pi / 61.0) + seed) + 0.45 * np.sin(X * (2 * math.pi / 23.0) + 2.1 * seed)
    f = (vp + wav) / P
    i = np.floor(f)
    fr = f - i
    d = np.minimum(fr, 1 - fr) * P
    sp = 4.6 + 2.2 * hsh(i, seed + 1)
    ph = sp * hsh(i, seed + 2)
    s = np.floor((X + ph) / sp)
    ds = (X + ph) - (s + 0.5) * sp
    shade = 1 - 0.045 * hsh(s * 7.0 + i * 131.0, seed + 3)
    col = np.asarray(base, np.float32)[None, None, :] * shade[..., None]
    col = col * (1 - 0.1 * line_cov(sp / 2 - np.abs(ds), 1.0))[..., None]
    full = np.sin(fr * math.pi)
    col = col * (1 - 0.07 * (1 - full) ** 2)[..., None]
    col = col * (1 - 0.2 * line_cov(d, 1.6))[..., None]
    h = 0.6 * full ** 0.6 + 0.08 * (1 - (2 * ds / sp) ** 2)
    VFp, VSp = VF * RH, VS * RH
    fs = 6.0
    fj = np.floor(X / fs)
    fdx = X - (fj + 0.5) * fs - (hsh(fj, seed + 5) - 0.5) * 2.0
    fcol = np.asarray(base, np.float32)[None, None, :] * (0.88 * (1 - 0.1 * line_cov(fdx, 1.4)))[..., None]
    foot = smooth(VFp + 0.6, VFp - 0.6, vp)
    col = mix(col, fcol, foot)
    col = col * (1 - 0.25 * line_cov(vp - VFp, 2.2))[..., None]
    col = col * (1 - 0.18 * smooth(3.0, 0.0, vp))[..., None]
    h = h * (1 - foot) + 0.3 * foot
    sd = ((X + (vp - VSp) * 0.9) % 12.0) - 6.0
    rcol = np.asarray(base, np.float32)[None, None, :] * (1.05 * (1 - 0.1 * line_cov(sd, 1.4)))[..., None]
    roll = smooth(VSp - 0.6, VSp + 0.6, vp)
    col = mix(col, rcol, roll)
    col = col * (1 - 0.25 * line_cov(vp - VSp, 2.2))[..., None]
    h = h * (1 - roll) + roll * (0.6 + 0.7 * np.sin(np.clip((vp - VSp) / (RH - VSp), 0, 1) * math.pi))
    lines = np.clip(line_cov(d, 2.8) + 0.45 * line_cov(sp / 2 - np.abs(ds), 1.2), 0, 1) * (1 - foot) * (1 - roll)
    return col, h, lines


def rope_on(col, h, along_, across, half, pitch, slant, hi, mid, edge, mask=None):
    """a twisted rope over `col` where |across| < `half` px (and where `mask` is, if given): its strands slanting across it, each lit on
    one half, a dark line between them and along its edges; and its heights (its round and each strand's)"""
    a = np.abs(across)
    on = np.clip(half + 0.5 - a, 0, 1)
    if mask is not None:
        on = on * mask
    k_ = pitch / math.sqrt(1 + slant * slant)
    ph = (along_ + across * slant) / pitch
    fr = ph - np.floor(ph)
    lit = 1 - smooth(0.5 - 0.6 / k_, 0.5 + 0.6 / k_, fr)
    rc = mix(mid, hi, lit)
    rc = rc * (1 - 0.38 * line_cov(np.minimum(fr, 1 - fr) * k_, 1.6))[..., None]
    rc = mix(rc, edge, 0.85 * line_cov(half - a - 0.8, 1.6))
    col[:] = mix(col, rc, on)
    hr = 0.9 * np.sqrt(np.clip(1 - (a / half) ** 2, 0, 1)) + 0.3 * np.sin(fr * math.pi)
    h[:] = h * (1 - on) + (1.0 + hr) * on


def paint_sides(ink):
    """the sides' picture (as its file runs: rows down; barrel 2's row at the top): each barrel's straw, its label's white paint on it
    between its third and fourth ropes (from a little over its foot up to the roll; white all over: item 1315; the mat's rows and straws
    showing through it: item 1411), the pine and the chrysanthemums on it, the print over that (`ink`), thinner in the mat's lines, then
    the twine wound round it (three turns side by side), its four thick ropes up it, the twine's
    turns round each it passes (but the first: its picture is its way over the lid too) and its knot on the second; and its heights for
    the normal map (the label's the mat's, its paint filling it a little)"""
    out = np.zeros((3 * RH, SW, 3), np.float32)
    hgt = np.zeros((3 * RH, SW), np.float32)
    weave = np.zeros((3 * RH, SW), np.float32)
    X = np.broadcast_to((np.arange(SW, dtype=np.float32) + 0.5)[None, :], (RH, SW))
    vp = np.broadcast_to((RH - np.arange(RH, dtype=np.float32) - 0.5)[:, None], (RH, SW))
    for k in range(3):
        b = 2 - k
        col, h, lines = straw_band(vp, X, WHITE, 10 * k)
        xa, xb = ROPES[k][2] * SW, ROPES[k][3] * SW
        lo, top = PAPER_LO * RH, VS * RH
        across = smooth(xa - 0.6, xa + 0.6, X) * smooth(xb + 0.6, xb - 0.6, X)
        pan = across * smooth(lo - 0.6, lo + 0.6, vp) * smooth(top + 0.6, top - 0.6, vp)
        # (the mat's shade through the label's paint)
        col = mix(col, np.asarray(PAPER, np.float32) * (1 - PAINT * (1 - col / np.asarray(WHITE, np.float32))), pan)
        col = col * (1 - 0.2 * line_cov(vp - lo, 1.8) * across)[..., None]
        out[b * RH:(b + 1) * RH] = col
        hgt[b * RH:(b + 1) * RH] = h * (1 - PAINT_FILL * pan)
        weave[b * RH:(b + 1) * RH] = lines
    bare = out.copy()
    draw_pine(out, PINE_BOX)
    for box, head, lean, seed in KIKU:
        draw_chrysanthemum(out, box, head, lean, seed)
    ink.onto(out)
    # (the print's on the mat itself: what it's printed over showing a little in the mat's lines)
    out[:] = mix(out, bare, INK_GAP * weave)
    # (item 1663, the owner's red ticks round the lid's edge, seen from over it: that outermost round's the shoulder, the mat rolled in over
    # it to the lid; the lid's pleats' creases go on down it (pleat_bounds: the very same), deep, lines, fading out down it; under the ropes)
    _, bnd = pleat_bounds()
    for k in range(3):
        b = 2 - k
        col, h = out[b * RH:(b + 1) * RH], hgt[b * RH:(b + 1) * RH]
        cov = np.zeros((RH, SW), np.float32)
        for a in bnd:
            ex = ((X - a / (2 * math.pi) * SW + SW / 2) % SW) - SW / 2
            cov = np.maximum(cov, line_cov(ex, 2.0))
        fade = smooth(0.89 * RH, 0.95 * RH, vp)
        col[:] = col * (1 - 0.5 * cov * fade)[..., None]
        h[:] = h - 0.3 * cov * fade
    hi, mid, edge = ROPE_HI, ROPE_MID, ROPE_EDGE
    rw = ROPE_R / (2 * math.pi * R) * SW
    half = BAND_R / HT * RH
    for k in range(3):
        b = 2 - k
        col, h = out[b * RH:(b + 1) * RH], hgt[b * RH:(b + 1) * RH]
        vc = BANDS[k] * RH
        # (the twine, wound round it three times side by side (item 1394, the owner's 「線的綁法亦可參照」: the scan's is a few turns of a
        # thin twine; one cord till then), a dark line between the turns)
        band = np.clip(half + 0.5 - np.abs(vp - vc), 0, 1)
        col[:] = mix(col, edge, band)
        h[:] = h * (1 - band) + 0.9 * band
        for j, off in enumerate((-2 * half / 3, 0.0, 2 * half / 3)):
            rope_on(col, h, X + 37.0 * j, vp - vc - off, half / 3 + 0.25, 6.0, -0.9, hi, mid, edge)
        for u in ROPES[k]:
            rope_on(col, h, vp, ((X - u * SW + SW / 2) % SW) - SW / 2, rw, 20.0, 0.9, hi, mid, edge)
        # (the twine round each rope it passes, as the scan's is (but the first rope: its picture is its way over the lid too): its turns
        # slanting up across the rope, two, three on the knot's)
        for j in range(1, 4):
            ex = ((X - ROPES[k][j] * SW + SW / 2) % SW) - SW / 2
            on_rope = np.clip(rw - 1.0 - np.abs(ex), 0, 1)
            n_ = 3 if j == KNOT else 2
            for q in range(n_):
                c_ = vc + (q - (n_ - 1) / 2) * (2 * half / 3 + 1.5)
                rope_on(col, h, ex, (vp - c_) - 0.42 * ex, half / 3 + 0.4, 6.0, -0.9, hi, mid, edge, mask=on_rope)
        # (its knot on the second: a small bundle over its turns, its two loose ends hanging from it either side (the cards))
        ex = ((X - ROPES[k][KNOT] * SW + SW / 2) % SW) - SW / 2
        dd = np.sqrt((ex / 15.0) ** 2 + ((vp - vc - 2.0) / 11.0) ** 2)
        on = np.clip((1 - dd) * 11.0 + 0.5, 0, 1)
        kc = mix(np.broadcast_to(mid, col.shape), hi, smooth(0.75, 0.2, dd))
        kc = kc * (1 - 0.35 * (line_cov(ex - 5.0 + 0.4 * (vp - vc), 1.6) + line_cov(ex + 5.0 + 0.4 * (vp - vc), 1.6)))[..., None]
        kc = mix(kc, edge, 0.85 * np.clip((dd - 0.86) * 11.0 + 0.5, 0, 1))
        col[:] = mix(col, kc, on)
        h[:] = h * (1 - on) + on * (2.0 + 0.6 * np.sqrt(np.clip(1 - dd ** 2, 0, 1)))
    return out, hgt


def twine_over(col, h, path, sc, hi, mid, edge, shadow=True):
    """a twine of two strands laid along the points `path` (the picture's pixels, x right and y down) over `col`, its heights over `h`:
    each strand twisted (lit on one half, a dark line between), a dark line along its edges; first its shadow under it, a little down
    and right of it; each stretch of it worked out only over the box round it"""
    n0, n1 = col.shape[:2]
    S, HW = 3.2 * sc / 512, 2.9 * sc / 512          # (a strand's middle off the twine's, and its half width, in the picture's pixels:
    #                                                 the twine some 6 mm across)
    run = 0.0
    for (ax, ay), (bx, by) in zip(path, path[1:]):
        L = math.hypot(bx - ax, by - ay) or 1.0
        pad = 4 * S + 8
        x0, x1 = int(max(0, min(ax, bx) - pad)), int(min(n1, max(ax, bx) + pad + 1))
        y0, y1 = int(max(0, min(ay, by) - pad)), int(min(n0, max(ay, by) + pad + 1))
        if x1 <= x0 or y1 <= y0:
            run += L
            continue
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
        dx, dy = (bx - ax) / L, (by - ay) / L
        t = np.clip((xx - ax) * dx + (yy - ay) * dy, 0, L)
        acr = (xx - ax) * (-dy) + (yy - ay) * dx
        cut = (np.hypot(xx - ax - t * dx, yy - ay - t * dy) < 3.5 * S + 1)
        c, hh = col[y0:y1, x0:x1], h[y0:y1, x0:x1]
        if shadow:
            ox, oy = 1.4 * S, 1.4 * S
            ts = np.clip((xx - ox - ax) * dx + (yy - oy - ay) * dy, 0, L)
            dsh = np.hypot(xx - ox - ax - ts * dx, yy - oy - ay - ts * dy)
            c *= (1 - 0.22 * np.clip((2.6 * S - dsh) / (1.2 * S), 0, 1))[..., None]
        for sgn in (-1, 1):
            a = np.abs(acr - sgn * S)
            on = np.clip(HW + 0.5 - a, 0, 1) * cut
            ph = (run + t + acr * 0.9) / (2.6 * S)
            fr = ph - np.floor(ph)
            lit = 1 - smooth(0.35, 0.65, fr)
            rc = mix(mid, hi, lit)
            rc = rc * (1 - 0.3 * line_cov(np.minimum(fr, 1 - fr) * 2.6 * S, 1.4))[..., None]
            rc = mix(rc, edge, 0.8 * line_cov(HW - a - 0.6, 1.4))
            c[:] = mix(c, rc, on)
            hh[:] = np.maximum(hh * (1 - on), on * (1.7 + 0.6 * np.sqrt(np.clip(1 - (a / HW) ** 2, 0, 1))))
        run += L


def straw_on(col, h, pts, w0, w1, c0, c1, line, lift):
    """a straw along the points `pts` (the picture's pixels, x right and y down) over `col`: its half width from w0 at its start to w1 at
    its end, its colour from c0 to c1, a line in `line` down its one side; its height `lift` over `h` at its middle"""
    P = np.asarray(pts, np.float32)
    L = np.maximum(np.hypot(P[1:, 0] - P[:-1, 0], P[1:, 1] - P[:-1, 1]), 1e-6)
    tot = float(L.sum())
    pad = max(w0, w1) + 2
    n0, n1 = col.shape[:2]
    x0, x1 = int(max(0, P[:, 0].min() - pad)), int(min(n1, P[:, 0].max() + pad + 1))
    y0, y1 = int(max(0, P[:, 1].min() - pad)), int(min(n0, P[:, 1].max() + pad + 1))
    if x1 <= x0 or y1 <= y0:
        return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
    best = np.full(xx.shape, 1e9, np.float32)
    at, side = np.zeros_like(best), np.zeros_like(best)
    run = 0.0
    for (ax, ay), (bx, by), ln in zip(P[:-1], P[1:], L):
        dx, dy = (bx - ax) / ln, (by - ay) / ln
        t = np.clip((xx - ax) * dx + (yy - ay) * dy, 0, ln)
        ex, ey = xx - ax - t * dx, yy - ay - t * dy
        d = np.hypot(ex, ey)
        m = d < best
        best[m], at[m], side[m] = d[m], ((run + t) / tot)[m], (ey * dx - ex * dy)[m]
        run += ln
    w = w0 + (w1 - w0) * at
    on = np.clip(w + 0.5 - best, 0, 1)
    c = mix(np.asarray(c0, np.float32), np.asarray(c1, np.float32), at)
    c = mix(c, line, 0.8 * line_cov(side - (w - 0.7), 1.4))
    cc, hh = col[y0:y1, x0:x1], h[y0:y1, x0:x1]
    cc[:] = mix(cc, c, on)
    hh[:] = np.maximum(hh * (1 - on), on * (lift + 0.5 * np.sqrt(np.clip(1 - (best / np.maximum(w, 0.5)) ** 2, 0, 1))))


def between(path, s0, s1):
    """the stretch of the points `path` from `s0` to `s1` along it"""
    P = np.asarray(path, np.float32)
    s = np.concatenate([[0.0], np.cumsum(np.hypot(P[1:, 0] - P[:-1, 0], P[1:, 1] - P[:-1, 1]))])
    s0, s1 = max(0.0, s0), min(float(s[-1]), s1)
    mid = [p for p, q in zip(P, s) if s0 < q < s1]
    ends = [(np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1])) for q in (s0, s1)]
    return [ends[0]] + [tuple(p) for p in mid] + [ends[1]]


def pleat_bounds():
    """(item 1663) where round the lid its pleats lie over each other (their creases: angles in the barrel's own frame, as the sides'
    picture's u goes round it), and the lid's run of chance after them: the shoulder's creases (paint_sides) are the lid's own"""
    rnd = np.random.default_rng(1411)
    tau = 2 * math.pi
    wd = 1 + rnd.uniform(-0.2, 0.2, PLEATS)
    bnd = np.sort((np.cumsum(wd) / wd.sum() * tau + rnd.uniform(0, tau)) % tau)
    return rnd, bnd


def paint_lid(straw):
    """the lids' picture (as its file runs, the barrel's +y up it), painted after the scan's lids (item 1411, the owner's, 2026-12-10, with a
    picture of one from above: 「上面這一圈需再做調整」; item 1394's was thin creases, an uneven web of twine, some of its rounds broken off, and
    a tuft like a cog in its middle): the mat folded in over its head in PLEATS broad pleats, each lying over the one before it, its edge
    lifted and its shadow on that one crisp (a cartoon's: item 1296), its rows straight across it and its straws along it, as close as the
    body's; a twine tied over it as the scan's goes (item 1636: twine_web; item 1411's was NET lines each way straight across it): out
    from under the tuft in spokes, each two tied by turns, a web of diamonds pointing in at the tuft, bound at each knot, its ends under
    the rolled rim (no lacing in and out, whose points were a star: item 1375's 「那一圈綁得很像星星」); the straws' cut ends a loose tuft in its middle, long and short and a little bent, over the net; the rim rolled,
    each pleat's crease going on over it; and its heights. Drawn twice as fine and averaged down"""
    n = 2 * LN
    sc = n / 2
    tau = 2 * math.pi
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) + 0.5
    px, py = (xx - n / 2) / sc, (n / 2 - yy) / sc
    rr, th = np.hypot(px, py), np.arctan2(py, px)
    base = np.asarray(straw, np.float32)
    rnd, bnd = pleat_bounds()
    mm = sc / (R * PROFILE[-1][1] * 1000)                  # (its pixels a millimetre: the picture's half the lid's rim)
    # (the pleats: each one's creases leaning round as they go in, by SWIRL at the tuft; their widths uneven (pleat_bounds: the shoulder's
    # creases the same, item 1663))
    warp = (th - SWIRL * (RO - rr) / (RO - RT)) % tau
    span = (np.roll(bnd, -1) - bnd) % tau
    j = (np.searchsorted(bnd, warp, side="right") - 1) % PLEATS
    da = (warp - bnd[j]) % tau
    l0, l1 = da * rr * sc, (span[j] - da) * rr * sc        # (its pixels from its own lifted edge, and from where the next lies over it)
    r_m = (RO + RT) / 2
    psi = bnd[j] + span[j] / 2 + SWIRL / 2 - math.atan(r_m * SWIRL / (RO - RT))      # (its way out, at its middle)
    # (its rows across it, a line at each, and its straws along it, each a shade apart: as far apart as the body's)
    ROW, G = HT / NROW * 1000 * mm, 4.3 * mm
    s_ = (px * np.cos(psi) + py * np.sin(psi)) * sc / ROW + hsh(j.astype(np.float32), 3.0)
    drow = np.abs(s_ - np.round(s_)) * ROW
    g_ = (-px * np.sin(psi) + py * np.cos(psi)) * sc / G
    k = 1 - 0.045 * hsh(np.floor(g_) + 31.0 * j, 5.0)
    k = k * (1 - 0.055 * line_cov((g_ - np.round(g_)) * G, 1.4))
    k = k * (1 - 0.17 * line_cov(drow, 2.8))
    # (item 1663, the owner's 「外面的要深些，裡面的淡一點，要有皺褶的線條，而非陰影」: the pleats lie flat (item 1411's each lifted at its
    # edge, and the toon's light threw a shade off it), only a narrow groove at each crease, under its line)
    hp = 0.5 - 0.2 * np.exp(-((l1 - 1.2) / 1.8) ** 2) - 0.18 * np.exp(-(drow / 2.6) ** 2) + 0.05 * np.cos(tau * g_)
    # (a few folds in from the rim, part of the way, fading out: a line each, no shade (item 1663))
    for a in rnd.uniform(0, tau, 4):
        r0 = rnd.uniform(0.55, 0.68)
        fade = smooth(r0, r0 + 0.12, rr)
        dd = (((warp - a + math.pi) % tau) - math.pi) * rr * sc
        k = k * (1 - fade * 0.15 * line_cov(dd, 2.0))
        hp = hp - fade * 0.12 * np.exp(-(dd / 1.6) ** 2)
    # (where the next pleat lies over it: a line along its edge (item 1663: no shadow band by it, item 1411's), light in the middle and
    # darker as it goes out to the rolled rim; round the knot, the mat drawn in to it: short creases, lighter still, on the knot's foot too)
    k = k * (1 - (0.16 + 0.2 * smooth(0.15, RO, rr)) * line_cov(l1 - 1.2, 2.4))

    def to_px(p):
        return (n / 2 + p[0] * sc, n / 2 - p[1] * sc)
    kb = KNOT_RINGS[0][0] / (R * PROFILE[-1][1])
    gr_ = np.random.default_rng(1663)
    for q in range(28):
        a = tau * (q + gr_.uniform(-0.35, 0.35)) / 28
        r0_, r1_, bend = kb * 0.55, kb + gr_.uniform(0.03, 0.11), gr_.uniform(-0.3, 0.3)
        pts = [to_px((math.cos(a + bend * s * s) * (r0_ + (r1_ - r0_) * s), math.sin(a + bend * s * s) * (r0_ + (r1_ - r0_) * s)))
               for s in np.linspace(0, 1, 6)]
        d = sd_path(xx, yy, pts, 0.0)
        fd = smooth(r1_, r1_ - 0.03, rr)
        k = k * (1 - 0.14 * fd * line_cov(d, 2.2))
        hp = hp - 0.1 * fd * np.exp(-(d / 1.5) ** 2)
    col = base[None, None, :] * k[..., None]
    h = hp.copy()
    # (item 1636, the owner's 「繩子這還是有點怪，不應該有橫線，你應該要照他的線路走，不適獨自研發」, the scan's barrels beside ours: item
    # 1411's net was our own, five lines each way straight across the whole lid; the twine as the scan's goes instead (twine_web): spokes out
    # from under the tuft, each two tied by turns, a web of diamonds pointing in at it, no line across the lid; bound at each knot, two
    # turns of twine square to its way out. Item 1411's lines' chances drawn as they were, not drawn: the tuft's after them as before)
    twine_lines(rnd)
    web, knots = twine_web(np.random.default_rng(1636))
    for path in web:
        twine_over(col, h, [to_px(p) for p in path], sc, ROPE_HI, ROPE_MID, ROPE_EDGE)
    for (kx, ky), out_ in knots:
        x, y = to_px((kx, ky))
        ang = -out_                                     # (its way out in the picture's pixels, y down)
        ca, sa_ = math.cos(ang + math.pi / 2), math.sin(ang + math.pi / 2)
        for q_ in (-3.0, 3.0):
            cx, cy = x + q_ * math.cos(ang), y + q_ * math.sin(ang)
            straw_on(col, h, [(cx - 9 * ca, cy - 9 * sa_), (cx + 9 * ca, cy + 9 * sa_)], 2.4, 2.4, ROPE_HI, ROPE_HI, ROPE_EDGE, 2.4)
    # (item 1663: no painted tuft, its shadow and its straws: the knot's made (barrel), its own faces' pictures painted at the end)
    # (the rim: the mat rolled over the shoulder over the net's ends, its straws slanting round it; each pleat's crease going on across it,
    # shadowed on one side; a line and a crisp shadow inside it)
    roll = smooth(RO - 1.0 / sc, RO + 1.0 / sc, rr)
    sd = ((th * sc + (rr - RO) * sc * 0.9) % 24.0) - 12.0
    kr = 1 - 0.07 * line_cov(sd, 2.4)
    gv = np.zeros_like(rr)
    for a in bnd:
        dd = (((th - a + math.pi) % tau) - math.pi) * rr * sc
        # (item 1663, the owner's red ticks round its edge: its creases deep here, lines (item 1411's a faint line and a shade), on out to
        # its edge, where the shoulder's go on (paint_sides); a groove under each)
        ln = smooth(RO, RO + 0.02, rr) * smooth(1.04, 1.0, rr)
        kr = kr * (1 - ln * 0.5 * line_cov(dd, 3.0))
        gv = np.maximum(gv, ln * np.exp(-(dd / 2.2) ** 2))
    col = mix(col, base[None, None, :] * kr[..., None], roll)
    h = h * (1 - roll) + roll * (0.8 + 0.5 * np.sin(np.clip((rr - RO) / (1 - RO), 0, 1) * math.pi) - 0.3 * gv)
    dr = (RO - rr) * sc
    # (a line inside it where it's rolled over (item 1663: the shade inside it gone))
    col *= (1 - 0.3 * line_cov(dr, 3.0))[..., None]
    paint_knot(col, h, xx, yy, n, base)
    col = col.reshape(LN, 2, LN, 2, 3).mean(axis=(1, 3))
    h = h.reshape(LN, 2, LN, 2).mean(axis=(1, 3))
    return col, h


def paint_knot(col, h, xx, yy, n, base):
    """(item 1663) the knot's own pictures on the lid's, painted twice as fine with it: its top, the straws' cut ends seen end on, in the
    picture's middle (its top's faces laid on it at KNOT_TOP_UV of their size); the twine wound round its waist, and its brush's side (the
    cut straws up it, flaring), each in its strip in a corner (KNOT_BIND, KNOT_SIDE: u round it once, v up it)"""
    rng_ = np.random.default_rng(16631)
    rt_ = R * PROFILE[-1][1]
    cx = cy = n / 2
    # (its top: cut straws packed close, each a ring (its hollow end darker), their gaps dark; out to the gather's share, where the knot's
    # foot's own picture (the lid's) starts)
    rad = KNOT_RINGS[1][0] / rt_ * n / 2 * 0.985
    top = np.hypot(xx - cx, yy - cy) < rad
    # (12-19: the cut ends straw, the twine's tones, not the mat's darkened: from above they read as a dark grey plug, a hole in the lid)
    straw = ROPE_MID * 0.55 + ROPE_HI * 0.45
    col[top] = straw * 0.78
    h[top] = 0.35
    step = 9.0
    for gy in np.arange(cy - rad, cy + rad + step, step * 0.866):
        off = (round((gy - cy) / (step * 0.866)) % 2) * step / 2
        for gx in np.arange(cx - rad - step + off, cx + rad + step, step):
            px_, py_ = gx + rng_.uniform(-1.6, 1.6), gy + rng_.uniform(-1.6, 1.6)
            if math.hypot(px_ - cx, py_ - cy) > rad - 2.0:
                continue
            rs = rng_.uniform(3.4, 4.4)
            x0, x1, y0, y1 = int(px_ - rs - 2), int(px_ + rs + 3), int(py_ - rs - 2), int(py_ + rs + 3)
            d = np.hypot(xx[y0:y1, x0:x1] - px_, yy[y0:y1, x0:x1] - py_)
            fill = np.clip(rs + 0.5 - d, 0, 1)
            c_ = straw * rng_.uniform(0.95, 1.08) * (1 - 0.22 * line_cov(d - rs + 0.9, 1.6))[..., None] * (1 - 0.18 * np.clip(1.6 - d, 0, 1))[..., None]
            col[y0:y1, x0:x1] = mix(col[y0:y1, x0:x1], c_, fill)
            h[y0:y1, x0:x1] = h[y0:y1, x0:x1] * (1 - fill) + fill * (0.6 + 0.25 * np.sqrt(np.clip(1 - (d / rs) ** 2, 0, 1)))

    def strip(box):
        u0, v0, u1, v1 = box
        xa, xb, ya, yb = u0 * n, u1 * n, (1 - v1) * n, (1 - v0) * n
        sl = (slice(int(ya) - 2, int(yb) + 3), slice(int(xa) - 2, int(xb) + 3))
        return sl, xx[sl], yy[sl], xa, xb, ya, yb
    # (its waist: the twine wound round it four times, a little on the slant (a turn's width up once round, so it meets itself), a dark
    # line between the turns, its strands twisted)
    sl, X_, Y_, xa, xb, ya, yb = strip(KNOT_BIND)
    ph = (yb - Y_) / (yb - ya) * 4 + (X_ - xa) / (xb - xa)
    half = (yb - ya) / 8
    d = (ph - np.floor(ph) - 0.5) * 2 * half
    tw = np.sin((X_ * 0.9 + d * 2.2) * 0.8)
    c_ = mix(np.broadcast_to(ROPE_MID, X_.shape + (3,)), np.broadcast_to(ROPE_HI, X_.shape + (3,)), smooth(-0.2, 0.3, tw))
    col[sl] = c_ * (1 - 0.5 * line_cov(np.abs(d) - half + 0.6, 1.8))[..., None]
    h[sl] = 0.7 + 0.3 * np.sqrt(np.clip(1 - (d / half) ** 2, 0, 1))
    # (its brush's side: the cut straws up it from the twine, each a shade apart with a line between, lighter up toward their cut ends,
    # each cut at its own height (a ragged line near the top))
    sl, X_, Y_, xa, xb, ya, yb = strip(KNOT_SIDE)
    fv = np.clip((yb - Y_) / (yb - ya), 0, 1)
    sp = 5.0
    s_ = np.floor((X_ - xa) / sp)
    ds = (X_ - xa) - (s_ + 0.5) * sp
    c_ = base[None, None, :] * ((0.88 + 0.12 * hsh(s_, 7.0)) * (0.92 + 0.12 * fv))[..., None]
    c_ = c_ * (1 - 0.32 * line_cov(sp / 2 - np.abs(ds), 1.4))[..., None]
    c_ = c_ * (1 - 0.4 * line_cov((fv - (0.94 - 0.08 * hsh(s_, 9.0))) * (yb - ya), 1.6))[..., None]
    col[sl] = c_
    h[sl] = 0.55 + 0.2 * (1 - (2 * ds / sp) ** 2)


def twine_lines(rnd):
    """the net's lines over a lid (shares of the picture's half, y up), as two families (each way its NET lines): each from under the rim
    across to under it, its middle a little off the straight"""
    out = []
    for way in (NET_AT + NET_CROSS / 2, NET_AT - NET_CROSS / 2):
        fam = []
        for i in range(NET):
            off = (i - (NET - 1) / 2) * NET_STEP + rnd.uniform(-0.028, 0.028)
            a = way + rnd.uniform(-0.055, 0.055)
            d, nrm = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
            ln = math.sqrt(max(0.0, (RO + 0.04) ** 2 - off ** 2))
            p, q = [(nrm[0] * off + d[0] * s, nrm[1] * off + d[1] * s) for s in (-ln, ln)]
            sag = rnd.uniform(-0.05, 0.05) * 2 * ln
            m = ((p[0] + q[0]) / 2 + nrm[0] * sag, (p[1] + q[1]) / 2 + nrm[1] * sag)
            fam.append(bezier(p, m, q, 12))
        out.append(fam)
    return out


def twine_web(rng):
    """(item 1636) the twine over a lid as the scan's goes (shares of the picture's half, y up): SPOKES spokes round the tuft, each a
    little off its place; from under the tuft out along each to its inner knot (WEB_R[0]); from there a string out to the knot between it
    and the spoke on either side (WEB_R[1]); from each of those back out to the outer knots on those two spokes (WEB_R[2]); and from each
    outer knot a string out to under the rolled rim between it and the spoke on either side (WEB_R[3]): diamonds all pointing in at the
    tuft, and the strings going in under the rim in twos. Each string pulled tight, straight. Its paths (each two points), and its knots: each
    one's place and its way out from the tuft (radians, x right and y up)"""
    tau = 2 * math.pi
    K = SPOKES
    a0 = rng.uniform(0, tau)
    phi = [a0 + tau * k / K + rng.uniform(-0.06, 0.06) for k in range(K)]
    mid = [phi[k] + ((phi[(k + 1) % K] - phi[k]) % tau) / 2 for k in range(K)]

    def at(r, a):
        return (r * math.cos(a), r * math.sin(a))
    inner = [at(WEB_R[0] * rng.uniform(0.94, 1.06), phi[k]) for k in range(K)]
    between = [at(WEB_R[1] * rng.uniform(0.95, 1.05), mid[k]) for k in range(K)]
    outer = [at(WEB_R[2] * rng.uniform(0.96, 1.04), phi[k]) for k in range(K)]
    rim = [at(WEB_R[3], mid[k]) for k in range(K)]
    paths = []

    def string(p, q):
        # (pulled tight, each a straight line from knot to knot: the owner's 「改成直線性的緊縮感」; they'd sagged a little)
        paths.append([p, q])
    for k in range(K):
        n_ = (k + 1) % K
        string(at(RT * 0.35, phi[k]), inner[k])
        string(inner[k], between[k])
        string(inner[n_], between[k])
        string(between[k], outer[k])
        string(between[k], outer[n_])
        string(outer[k], rim[k])
        string(outer[n_], rim[k])
    knots = [(p, math.atan2(p[1], p[0])) for p in inner + between + outer]
    return paths, knots


def meet(A, B):
    """where the paths A and B cross (points in pixels): the point, and how far along each; None if they don't"""
    sa = 0.0
    for a0, a1 in zip(A, A[1:]):
        la = math.hypot(a1[0] - a0[0], a1[1] - a0[1])
        sb = 0.0
        for b0, b1 in zip(B, B[1:]):
            lb = math.hypot(b1[0] - b0[0], b1[1] - b0[1])
            rx, ry, qx, qy = a1[0] - a0[0], a1[1] - a0[1], b1[0] - b0[0], b1[1] - b0[1]
            den = rx * qy - ry * qx
            if abs(den) > 1e-9:
                t = ((b0[0] - a0[0]) * qy - (b0[1] - a0[1]) * qx) / den
                u = ((b0[0] - a0[0]) * ry - (b0[1] - a0[1]) * rx) / den
                if 0 <= t <= 1 and 0 <= u <= 1:
                    return (a0[0] + t * rx, a0[1] + t * ry), sa + t * la, sb + u * lb
            sb += lb
        sa += la
    return None


def paint_all():
    """the sides' and the lid's colour and normal maps (rows up), all painted here (item 1394), and the rope's two tones (for the cards)"""
    ink = Ink()
    print_names(ink, INK)
    print_kept(ink, INK)
    side_t, side_h = paint_sides(ink)
    lid_t, lid_h = paint_lid(WHITE)
    if LOOK:
        image_out(side_t, os.path.join(LOOK, "side_done.png"))
        image_out(lid_t, os.path.join(LOOK, "lid_done.png"))
    side_col = np.clip(side_t[::-1], 0, 1).astype(np.float32)
    lid_col = np.clip(lid_t[::-1], 0, 1).astype(np.float32)
    side_nrm = to_normal(blur(side_h, 1)[::-1], NORMAL).astype(np.float32)
    lid_nrm = to_normal(blur(lid_h, 1)[::-1], NORMAL).astype(np.float32)
    return side_col, side_nrm, lid_col, lid_nrm, (ROPE_MID, ROPE_HI)


def image_out(rgb, path):
    """a picture (rows down) saved as a PNG, to look at"""
    h, w = rgb.shape[:2]
    img = bpy.data.images.new("look", w, h)
    px = np.concatenate([np.clip(rgb[::-1], 0, 1), np.ones((h, w, 1), np.float32)], -1)
    img.pixels.foreach_set(px.astype(np.float32).ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


# =====================================================================
# The model
# =====================================================================
parts = []
KEY = {}


def fin(o, key, smooth_=True):
    for p in o.data.polygons:
        p.use_smooth = smooth_
    KEY[o.name] = key
    parts.append(o)
    return o


def mesh_obj(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def barrel(at, turn, k):
    """one komodaru at `at` (its foot's middle), turned `turn` about z; row k of the sides' picture"""
    start = len(parts)
    v0, v1 = (k * RH + 1) / (3 * RH), ((k + 1) * RH - 1) / (3 * RH)
    # (the body: its rings up its profile; its row of the sides' picture round it once)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = [[bm.verts.new((math.cos(2 * math.pi * i / NA) * R * rr, math.sin(2 * math.pi * i / NA) * R * rr, t * HT)) for i in range(NA)]
             for t, rr in PROFILE]
    for j in range(len(PROFILE) - 1):
        for i in range(NA):
            i2 = (i + 1) % NA
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            u0, u1 = i / NA, (i + 1) / NA
            va, vb = v0 + (v1 - v0) * PROFILE[j][0], v0 + (v1 - v0) * PROFILE[j + 1][0]
            for l, uvq in zip(f.loops, ((u0, va), (u1, va), (u1, vb), (u0, vb))):
                l[uvl].uv = uvq
    for f in ladder_fill(bm, rings[0][::-1]):
        for l in f.loops:
            l[uvl].uv = (0.5, v0 + 0.01)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    fin(mesh_obj(f"KomoBody{k}", bm), "straw")
    # (the lid: a low dome in from the shoulder, laddered across its top; its picture laid on from above)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rt = R * PROFILE[-1][1]
    rim = [bm.verts.new((math.cos(2 * math.pi * i / NA) * rt, math.sin(2 * math.pi * i / NA) * rt, HT)) for i in range(NA)]
    lid = [rim] + [[bm.verts.new((v.co.x * fr, v.co.y * fr, HT + up)) for v in rim] for fr, up in DOME]
    faces = []
    for a_, b_ in zip(lid, lid[1:]):
        for i in range(NA):
            i2 = (i + 1) % NA
            faces.append(bm.faces.new((a_[i], a_[i2], b_[i2], b_[i])))
    faces += ladder_fill(bm, lid[-1])
    for f in faces:
        for l in f.loops:
            co = l.vert.co
            l[uvl].uv = (0.5 + co.x / rt * 0.5, 0.5 + co.y / rt * 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    lid_tree = BVHTree.FromBMesh(bm)          # (to lay the ropes over it on its own faces)
    fin(mesh_obj(f"KomoLid{k}", bm), "lid")
    # (item 1663, the owner's 「束口做出來」: the knot at the lid's middle (KNOT_RINGS), its own mesh after the lid's tree (the ropes are laid
    # on the lid alone); its brush's rim a little ragged; its pictures as KNOT_RINGS' note has them)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    kr_ = random.Random(1663 + k)
    kn = []
    for j, (r_, z_) in enumerate(KNOT_RINGS):
        ring = []
        for i in range(KNOT_N):
            a = 2 * math.pi * i / KNOT_N
            jr = 1 + kr_.uniform(-0.08, 0.08) if j == 4 else 1.0
            jz = kr_.uniform(-0.0012, 0.0012) if j == 4 else 0.0
            ring.append(bm.verts.new((math.cos(a) * r_ * jr, math.sin(a) * r_ * jr, TOP + z_ + jz)))
        kn.append(ring)

    def uv_from_above(v, s):
        return (0.5 + s * v.co.x / rt * 0.5, 0.5 + s * v.co.y / rt * 0.5)
    for j in range(len(KNOT_RINGS) - 1):
        lo_, hi_ = kn[j], kn[j + 1]
        for i in range(KNOT_N):
            i2 = (i + 1) % KNOT_N
            quad = (lo_[i], lo_[i2], hi_[i2], hi_[i])
            f = bm.faces.new(quad)
            if j in (0, 4):
                uvs = [uv_from_above(v, 1.0 if j == 0 else KNOT_TOP_UV) for v in quad]
            else:
                ku0, kv0, ku1, kv1 = KNOT_BIND if j < 3 else KNOT_SIDE
                fa, fb = ((0.0, 0.5), (0.5, 1.0))[j - 1] if j < 3 else (0.0, 1.0)
                ua, ub = ku0 + (ku1 - ku0) * i / KNOT_N, ku0 + (ku1 - ku0) * (i + 1) / KNOT_N
                va, vb = kv0 + (kv1 - kv0) * fa, kv0 + (kv1 - kv0) * fb
                uvs = [(ua, va), (ub, va), (ub, vb), (ua, vb)]
            for l, uvq in zip(f.loops, uvs):
                l[uvl].uv = uvq
    for f in ladder_fill(bm, kn[-1]):
        for l in f.loops:
            l[uvl].uv = uv_from_above(l.vert, KNOT_TOP_UV)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    fin(mesh_obj(f"KomoKnot{k}", bm), "lid")
    # (the ropes: half-rounds over the body, laid with the sides' own picture as the body is (round it and up it), so the rope painted
    # there is what's on them)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()

    def rope(pts, ups, r, closed):
        """a half-round rope through `pts`, its round side toward `ups` (the surface's normal at each), radius r"""
        m_ = len(pts)
        rows = []
        for i in range(m_):
            a, b = pts[i - 1] if (closed or i) else pts[i], pts[(i + 1) % m_] if (closed or i < m_ - 1) else pts[i]
            t_ = (b - a).normalized()
            up = ups[i].normalized()
            side = t_.cross(up).normalized()
            up = side.cross(t_).normalized()
            rows.append([bm.verts.new(pts[i] + (side * math.cos(q) + up * math.sin(q)) * r)
                         for q in (math.radians(10), math.radians(62), math.radians(118), math.radians(170))])
        for i in range(m_ if closed else m_ - 1):
            j = (i + 1) % m_
            for q in range(3):
                f = bm.faces.new((rows[i][q], rows[j][q], rows[j][q + 1], rows[i][q + 1]))
                uvs = []
                for l in f.loops:
                    co = l.vert.co
                    uvs.append([(math.atan2(co.y, co.x) / (2 * math.pi)) % 1.0, v0 + (v1 - v0) * min(max(co.z / HT, 0.0), 1.0)])
                if max(p[0] for p in uvs) - min(p[0] for p in uvs) > 0.5:
                    for p in uvs:
                        if p[0] < 0.5:
                            p[0] += 1.0
                for l, p in zip(f.loops, uvs):
                    l[uvl].uv = p

    seg = 2 * math.pi / NA
    # (the thin ones round it at its vertices' angles, sunk a little so they sit on it)
    for tb in (BANDS[k],):
        o_, u_ = n_at(tb)
        rr = r_at(tb)
        angs = [seg * i for i in range(NA)]
        rope([Vector((math.cos(a) * (rr - o_ * 0.2 * BAND_R), math.sin(a) * (rr - o_ * 0.2 * BAND_R), tb * HT - u_ * 0.2 * BAND_R)) for a in angs],
             [Vector((math.cos(a) * o_, math.sin(a) * o_, u_)) for a in angs], BAND_R, True)
    # (the thick ones, on its faces (a face's chord in from the round between its corners): up it from its foot, over its shoulder, on
    # over the lid straight across it and down the far side, each two one rope (item 1375, the owner's 「繩子的模型應延伸到上方，比較一
    # 致」: they had ended at the lid's edge, sunk into it, their way over it only painted on the lid's picture): its second and fourth,
    # its first and third, as the scan's go; the two crossing on the lid, the second and fourth's over the other where they cross, lifted
    # a little (a fifth of the rope's round), that one pressed into the straw under it (three fifths): the one on top sits on them)
    QS = (math.radians(10), math.radians(62), math.radians(118), math.radians(170))

    def up_side(uc):
        """a thick rope's way up a side at u `uc`, its foot to the lid's edge: its points (sunk a little, to sit on it), the surface's
        normal at each, and where it comes over the lid's edge (x, y)"""
        a = 2 * math.pi * uc
        cs, sn = math.cos(a), math.sin(a)
        flat = math.cos(seg / 2) / math.cos(a - (math.floor(a / seg) + 0.5) * seg)
        pts, ups = [], []
        for t, _ in PROFILE:
            o_, u_ = n_at(t)
            rr = r_at(t) * flat
            z = max(t * HT, 0.004)
            pts.append(Vector((cs * (rr - o_ * 0.2 * ROPE_R), sn * (rr - o_ * 0.2 * ROPE_R), z - u_ * 0.2 * ROPE_R)))
            ups.append(Vector((cs * o_, sn * o_, u_)))
        return pts, ups, Vector((cs * rt * flat, sn * rt * flat, 0.0))

    def on_lid(p):
        """the lid under (x, y) `p`: the point on it and its face's normal"""
        hit = lid_tree.ray_cast(Vector((p.x, p.y, TOP + 0.5)), Vector((0.0, 0.0, -1.0)))
        return hit[0], hit[1]

    def thick(pts, ups, tops, ucs):
        """a thick rope through `pts`, a half-round, its round side toward `ups` (the surface's normal at each), laid with the sides'
        picture so the rope painted there is what's on it: up a side across from its own u (`ucs`, the rope's there) and up as the
        body is; over the lid (its rows tops[0] to tops[1]) across from its first rope's u (the knot's never on that one) and along a
        stretch of it, from the height it comes over the lid's edge at in the picture on (less a whole number of the twist's pitch, 20
        pixels: paint_sides), as long as up a side give or take a little, so its strands run on from the side and out into the far
        side's (that turned half round: the twist's lines the same, its light on the other half of each)"""
        m_ = len(pts)
        rows, sides = [], []
        for i in range(m_):
            t_ = ((pts[i + 1] if i < m_ - 1 else pts[i]) - (pts[i - 1] if i else pts[i])).normalized()
            up = ups[i].normalized()
            side = t_.cross(up).normalized()
            up = side.cross(t_).normalized()
            rows.append([bm.verts.new(pts[i] + (side * math.cos(q) + up * math.sin(q)) * ROPE_R) for q in QS])
            sides.append(side)
        run = [0.0]
        for i in range(1, m_):
            run.append(run[-1] + (pts[i] - pts[i - 1]).length)
        # (the picture's height (its pixels up the row, as painted) where it comes over the lid's edge and where it goes down the far side:
        # as the body's, its height up the barrel between its row's two edge pixels)
        vp_a = 1 + (RH - 2) * pts[tops[0]].z / HT
        vp_b = 1 + (RH - 2) * pts[tops[1]].z / HT
        ln = run[tops[1]] - run[tops[0]]
        span = ln * (RH - 2) / HT
        span += ((-(vp_a + span + vp_b)) % 20.0 + 10.0) % 20.0 - 10.0
        vp0 = vp_a - 20.0 * math.ceil(max(0.0, vp_a + span - (RH - 3)) / 20.0)
        ppm = span / ln

        def uv(i, q, top):
            co = rows[i][q].co
            if top:
                return (ROPES[k][0] + (co - pts[i]).dot(sides[i]) / (2 * math.pi * R),
                        v0 + (v1 - v0) * (vp0 + (run[i] - run[tops[0]]) * ppm - 1) / (RH - 2))
            az = math.atan2(pts[i].y, pts[i].x)
            return (ucs[i] + (co - pts[i]).dot(Vector((-math.sin(az), math.cos(az), 0.0))) / (2 * math.pi * R),
                    v0 + (v1 - v0) * min(max(co.z / HT, 0.0), 1.0))

        for i in range(m_ - 1):
            top = tops[0] <= i < tops[1]
            for q in range(3):
                f = bm.faces.new((rows[i][q], rows[i + 1][q], rows[i + 1][q + 1], rows[i][q + 1]))
                for l, (ii, qq) in zip(f.loops, ((i, q), (i + 1, q), (i + 1, q + 1), (i, q + 1))):
                    l[uvl].uv = uv(ii, qq, top)

    sides_ = [up_side(uc) for uc in ROPES[k]]
    ways = {}
    for i0, i1 in ((1, 3), (0, 2)):
        a2, b2 = sides_[i0][2], sides_[i1][2]
        ways[i0] = (a2, (b2 - a2).length, (b2 - a2).normalized())
    (pa, _, da), (pb, _, db) = ways[1], ways[0]
    den = da.x * db.y - da.y * db.x
    cross_at = {1: ((pb.x - pa.x) * db.y - (pb.y - pa.y) * db.x) / den, 0: ((pb.x - pa.x) * da.y - (pb.y - pa.y) * da.x) / den}
    # (how far along either it's over the other (their widths overlapping there): lifted or pressed in all that way, easing off past it)
    hold = 0.985 * ROPE_R * (1 + abs(da.dot(db))) / abs(den) + 0.2 * ROPE_R
    ease = 2.0 * ROPE_R
    for i0, i1, by in ((1, 3, 0.2 * ROPE_R), (0, 2, -0.6 * ROPE_R)):
        a2, ln, d2 = ways[i0]
        sx = cross_at[i0]
        # (where it's laid on the lid: where it crosses each of the dome's rings (its slope turning there), and over the crossing)
        fs = [ln * j / 400 for j in range(401)]
        sh = [lid_share(a2 + d2 * f) for f in fs]
        cuts = []
        for fr_, _ in DOME:
            for j in range(400):
                if (sh[j] - fr_) * (sh[j + 1] - fr_) < 0:
                    cuts.append(fs[j] + (fs[j + 1] - fs[j]) * (sh[j] - fr_) / (sh[j] - sh[j + 1]))
        cuts += [sx + sg_ * w_ for sg_ in (-1, 1) for w_ in (hold, hold + ease / 2, hold + ease)]
        keep = []
        for c in sorted(c for c in cuts if 0.008 < c < ln - 0.008):
            if not keep or c - keep[-1] > 0.005:
                keep.append(c)
        pts, ups = [], []
        for f in keep:
            loc, _ = on_lid(a2 + d2 * f)
            nrm = (on_lid(a2 + d2 * max(f - 0.003, 0.004))[1] + on_lid(a2 + d2 * min(f + 0.003, ln - 0.004))[1]).normalized()
            dd = abs(f - sx)
            e = 1.0 if dd <= hold else max(0.0, 1.0 - (dd - hold) / ease)
            e = e * e * (3 - 2 * e)
            pts.append(loc + nrm * (-0.2 * ROPE_R + by * e))
            ups.append(nrm)
        s0, s1 = sides_[i0], sides_[i1]
        n0 = len(s0[0]) - 1
        thick(s0[0] + pts + s1[0][::-1], s0[1] + ups + s1[1][::-1], (n0, n0 + len(pts) + 1),
              [ROPES[k][i0]] * len(s0[0]) + [None] * len(pts) + [ROPES[k][i1]] * len(s1[0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    fin(mesh_obj(f"KomoRopes{k}", bm), "straw")
    # (the thin cord's two loose ends, hanging from its knot either side of the thick rope it's tied on: each two crossed strips)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    tb = BANDS[k]
    for sd, ln in ((-1, 0.15), (1, 0.11)):
        a = 2 * math.pi * ROPES[k][KNOT] + sd * 0.11
        top = Vector((math.cos(a) * (r_at(tb) + 0.008), math.sin(a) * (r_at(tb) + 0.008), tb * HT + 0.01))
        foot = Vector((math.cos(a) * (r_at(tb - ln / HT) + 0.014), math.sin(a) * (r_at(tb - ln / HT) + 0.014), tb * HT - ln))
        outv = Vector((math.cos(a), math.sin(a), 0))
        for across in (Vector((-math.sin(a), math.cos(a), 0)), outv):
            w = 0.026
            vs = [bm.verts.new(p) for p in (foot - across * w / 2, foot + across * w / 2, top + across * w / 2, top - across * w / 2)]
            f = bm.faces.new(vs)
            for l, uvq in zip(f.loops, ((0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0))):
                l[uvl].uv = uvq
    fin(mesh_obj(f"KomoCards{k}", bm), "cards", smooth_=False)
    # (the whole barrel turned and set in place, a hair askew)
    tilt = Matrix.Rotation(random.uniform(-0.025, 0.025), 4, "X")
    for o in parts[start:]:
        o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ tilt @ o.matrix_world
    return parts[start:]


# (two on the floor side by side, the third sat on them in the hollow between, set back a touch, on their lids' tops; since item 1375 on
# the ropes over those: lifted till none of it is in the two under it, and a hair more)
lows = barrel(Vector((-R * 1.03, 0, 0)), 0.15, 0) + barrel(Vector((R * 1.03, 0.02, 0)), -0.2, 1)
top_one = barrel(Vector((0, 0.07, TOP + 0.005)), 0.05, 2)


def world_tree(objs, dz=0.0):
    """a BVH of `objs`' faces where they stand, lifted `dz`"""
    vs, fs = [], []
    for o in objs:
        mw = Matrix.Translation((0, 0, dz)) @ o.matrix_world
        base = len(vs)
        vs += [mw @ v.co for v in o.data.vertices]
        fs += [[base + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(vs, fs)


under_tree = world_tree(lows)
print("KOMO_TOUCHING", len(world_tree(top_one).overlap(under_tree)))
rise = 0.0
while rise < 0.05 and world_tree(top_one, rise).overlap(under_tree):
    rise += 0.0005
assert rise < 0.05, rise
rise += 0.0015
for o in top_one:
    o.matrix_world = Matrix.Translation((0, 0, rise)) @ o.matrix_world
print("KOMO_RISE", round(rise, 4))
# (item 1663) the knots' room: each lower one's nearest the barrel sat on them, and each one's nearest its own barrel's ropes
top_tree = world_tree(top_one)
for k_ in (0, 1):
    kn_ = bpy.data.objects[f"KomoKnot{k_}"]
    print("KOMO_KNOT_GAP", k_, round(min(top_tree.find_nearest(kn_.matrix_world @ v.co)[3] for v in kn_.data.vertices), 4))
for k_ in range(3):
    kn_, rp_ = bpy.data.objects[f"KomoKnot{k_}"], bpy.data.objects[f"KomoRopes{k_}"]
    rt_tree = world_tree([rp_])
    print("KOMO_KNOT_ROPE", k_, round(min(rt_tree.find_nearest(kn_.matrix_world @ v.co)[3] for v in kn_.data.vertices), 4))

side_col, side_nrm, lid_col, lid_nrm, (rope_lo, rope_hi) = paint_all()

# =====================================================================
# The cards' picture, cut out by its alpha: a cord's end, its frayed tassel below (its knot at the top), in the rope's two tones, flat
# =====================================================================
CW, CH = 128, 384
ccol = np.zeros((CH, CW, 3), np.float32)
cal = np.zeros((CH, CW), np.float32)
yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
rx = 64.0
rope_d = np.abs(xx - rx)
on = (yy >= 100) & (rope_d < 8)
tw = np.sin(((yy / 8) + rope_d / 8 * 2.2) * math.pi)
rope_c = mix(mix(rope_lo, rope_hi, smooth(-0.15, 0.15, tw)), rope_hi * 0.55, 0.85 * line_cov(8 - rope_d - 0.8, 1.6))
ccol[on] = rope_c[on]
cal[on] = 1
for _ in range(26):
    ang = rng.uniform(-0.45, 0.45)
    L_ = rng.uniform(50, 95)
    t = (100 - yy) / L_
    xc = rx + ang * (100 - yy)
    on = (t >= 0) & (t <= 1) & (np.abs(xx - xc) < 1.8)
    ccol[on] = mix(rope_lo, rope_hi, np.full(1, rng.uniform(0.45, 0.85), np.float32))[0]
    cal[on] = 1

M = {
    "straw": pbr("KomoStraw", (1, 1, 1), tex=image("komo_straw", side_col), nrm=image("komo_straw_n", side_nrm, data=True), nrm_strength=1.0, rough=0.85),
    "lid": pbr("KomoLid", (1, 1, 1), tex=image("komo_lid", lid_col), nrm=image("komo_lid_n", lid_nrm, data=True), nrm_strength=1.0, rough=0.85),
    "cards": pbr("KomoCards", (1, 1, 1), tex=image("komo_cards", np.clip(ccol, 0, 1), alpha=cal), rough=0.85, blend=True),
}
for o in parts:
    o.data.materials.clear()
    o.data.materials.append(M[KEY[o.name]])

# (all of each joined by material, to keep the draw calls down)
by = {}
for o in parts:
    by.setdefault(o.data.materials[0].name, []).append(o)
joined = []
for mname, os_ in by.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in os_:
        o.select_set(True)
    bpy.context.view_layer.objects.active = os_[0]
    bpy.ops.object.join()
    os_[0].name = os_[0].data.name = mname
    joined.append(os_[0])
root = bpy.data.objects.new("Komodaru", None)
bpy.context.collection.objects.link(root)
for o in joined:
    o.parent = root
print("KOMODARU_TRIS", sum(len(p.vertices) - 2 for o in joined for p in o.data.polygons))
if PREVIEW:
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = (0.35, -1.7, 0.75)
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (Vector((0, 0, 0.4)) - cam.location).to_track_quat("-Z", "Y")
    cam.data.lens = 50
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 4
    sun.rotation_euler = (0.7, 0.2, 0.5)
    bpy.context.collection.objects.link(sun)
    w = bpy.data.worlds.new("W")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.45, 0.47, 0.5, 1)
    bpy.context.scene.world = w
export_dish(root, joined + [root], os.path.join(PROJECT, "public", "models", "komodaru.glb"), os.path.join(PROJECT, "blender", "komodaru.blend"), PREVIEW)
print("KOMODARU_DONE")
