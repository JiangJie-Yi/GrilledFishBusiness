"""The tailor's hand (item 1745, the owner's 「然後每個角色的服裝須優化及細緻化」): the small things real clothes are made of, painted into a
figure's clothes picture (the low-poly way: the shapes stay as they are, the detail goes into the picture): stitching (明線) (item 1784: a
clean thin line), an edge turned and pressed (a light lip, a shadow under it), patch and flap pockets, buttons with
their holes and thread, a zipper's teeth and pull, a cloth's own surface (denim's twill, a knit's ribs, wool's herringbone, silk's sheen,
linen's slubs, leather's grain, nylon's sheen and quilting), family crests (家紋) and name badges.

Every function paints on an (h, w, 3) float picture in place, given the picture's own coordinates in metres on the cloth (X across, Y up,
arrays the picture's size) and `px`, a pixel's size in metres: each edge is softened over a pixel by its distance, so it's as sharp as the
picture allows and never steps (paint at twice the pixels and average down for softer still). Used by blender/boss.py (the owner and the
staff: their body's picture, 1024 x 512) and blender/folk.py (the customers': 512 x 256, painted at twice that and averaged down).
"""
import math

import numpy as np

THREAD = (0.86, 0.82, 0.7)
# how coarse the small things are drawn (thread, stitch length, a pressed edge's lip, a seam's line, a button's size): 1 on the staff's
# 1024-wide pictures; the customers' are 512 wide (a pixel about 2.8 mm on the cloth), where real 1.7 mm thread averages away to nothing,
# so blender/wardrobe.py's folk() draws them coarser (`gauge`), the way a toy's clothes are sewn
GAUGE = 1.0
# (and there: a stitch given no thread of its own sewn in the cloth's own colour, `TONE` lighter on a dark cloth or darker on a light one,
# as real clothes are (the owner: 「貼圖材質要好看、自然些」: a cream thread on everything read as dotted lines drawn on), and every stitch
# a little fainter (`STITCH_A`), the shadow where it sinks into the cloth showing it more than its colour)
TONE = 0.0
STITCH_A = 1.0
# (item 1784, the owner's 「老闆的貼圖有點不協調」: item 1745's cloth read as a photograph's on the game's toon figures, and its stitching as
# dotted noise. Now: the cloth's fine surface (its twill, knit, slubs, heather, the dye's mottle) at SURFACE of that strength, so it's cloth
# up close and a clean block of colour from a step away; its broad structure (a satin's sheen, a padded jacket's puffs) and a pressed edge's
# lip and shadow at EDGE; a seam's line at SEAM)
SURFACE = 0.4
EDGE = 0.55
SEAM = 0.7


class gauge:
    """`with gauge(k, tone, a):` draws the small things k times their real size, default thread in the cloth's colour `tone` off it"""
    def __init__(self, k, tone=0.0, a=1.0):
        self.v = (k, tone, a)

    def __enter__(self):
        global GAUGE, TONE, STITCH_A
        self.was, (GAUGE, TONE, STITCH_A) = (GAUGE, TONE, STITCH_A), self.v

    def __exit__(self, *a):
        global GAUGE, TONE, STITCH_A
        GAUGE, TONE, STITCH_A = self.was


def col3(c):
    if isinstance(c, str):
        h = c.lstrip("#")
        return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
    return np.asarray(c, np.float32)


def cover(d, hw, px):
    """how much of a pixel a line `hw` half wide covers, `d` from its middle (softened a pixel wide)"""
    return np.clip((hw - np.abs(d)) / px + 0.5, 0, 1).astype(np.float32)


def inside(sd, px):
    """how much of a pixel is inside a shape, by its signed distance (negative within)"""
    return np.clip(0.5 - sd / px, 0, 1).astype(np.float32)


def paint(img, m, col, a=1.0):
    m = (np.clip(m, 0, 1) * a)[..., None]
    img[:] = img * (1 - m) + col3(col) * m


def shade(img, m, k):
    img *= (1 - np.clip(m, 0, 1) * k)[..., None]


def light(img, m, k):
    img[:] = img + (1 - img) * (np.clip(m, 0, 1) * k)[..., None]


def seg(X, Y, p0, p1):
    """each point's distance from the segment p0-p1, and how far along it (metres)"""
    (x0, y0), (x1, y1) = p0, p1
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1e-9
    t = np.clip(((X - x0) * dx + (Y - y0) * dy) / (L * L), 0, 1)
    return np.hypot(X - x0 - t * dx, Y - y0 - t * dy), t * L


def box(X, Y, cx, cy, hw, hh, r=0.0):
    """a rounded box's signed distance (negative inside), its middle at cx, cy, half sizes hw, hh, its corners rounded r"""
    qx, qy = np.abs(X - cx) - hw + r, np.abs(Y - cy) - hh + r
    return (np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r).astype(np.float32)


def stitch(img, d, along, px, col=THREAD, hw=0.00085, every=0.0055, a=0.92, sink=0.3):
    """a row of stitching (明線): the thread's line `d` off its path. (Item 1784, the owner's 「老闆的貼圖有點不協調」: it was dashes, each
    with the little shadow it sinks into between them: on these pictures a dash is two pixels and the game shows them four or five times
    their size, so a row read as dotted noise. A toon's stitching is one clean thin line, unbroken: `along`, `every` and `sink` kept for the
    callers, no longer drawn)"""
    hw, a = max(hw * GAUGE, px * 0.45), a * STITCH_A
    if TONE and col is THREAD:
        lum = img @ np.array([0.3, 0.59, 0.11], np.float32)
        col = np.where((lum < 0.5)[..., None], img + (1 - img) * TONE, img * (1 - TONE * 0.6))
    paint(img, cover(d, hw, px), col, a)


def pressed_edge(img, sd, px, w=0.0025, lift_k=0.22, shade_k=0.28):
    """an edge turned under and pressed (a collar's, a pocket's, a placket's): a light lip just inside, a soft shadow just outside it, as the
    cloth stands a little proud"""
    w *= GAUGE
    light(img, np.clip(1 + sd / w, 0, 1) * (sd < 0) * np.clip(-sd / px + 0.5, 0, 1), lift_k * EDGE)
    shade(img, np.clip(1 - sd / (w * 1.6), 0, 1) * (sd > 0), shade_k * EDGE)


def seam(img, d, along, px, col=None, double=False, k=0.3):
    """a seam: the cloth's two edges meeting in one clean fine line. (Item 1784: it had a light line either side and its topstitching
    (`col`, two rows if `double`) 3 mm beside it; two pixels apart on these pictures they ran together into a ladder. One line now, its
    groove in the normal map (the callers' height) the cloth standing either side of it)"""
    G = GAUGE
    shade(img, cover(d, max(0.0006 * G, px * 0.5), px), k * SEAM)


def pocket(img, X, Y, px, cx, cy, w, h, col=None, thread=THREAD, flap=0.0, flap_col=None, button=None, r=0.004, k=1.0):
    """a patch pocket sewn on: its cloth (`col`, or the garment's own), its edge pressed, stitched round 3 mm in (open at its top), its mouth's
    hem stitched across; a flap over its top `flap` deep, its own edge and stitching, a button on it (`button`: colour) if given"""
    sd = box(X, Y, cx, cy, w / 2, h / 2, r)
    if col is not None:
        paint(img, inside(sd, px), col)
    pressed_edge(img, sd, px, lift_k=0.16 * k, shade_k=0.3 * k)
    G = min(GAUGE, 1.6)
    side = np.maximum(np.abs(X - cx) - w / 2 + 0.003 * G, -(Y - cy + h / 2 - 0.003 * G))
    st = np.where(Y < cy + h / 2 - 0.004 * G, np.abs(side), 9.0)
    stitch(img, st, X + Y, px, thread)
    stitch(img, np.abs(Y - (cy + h / 2 - 0.007 * G)) + (np.abs(X - cx) > w / 2 - 0.002 * G) * 9.0, X, px, thread)
    if flap > 0:
        fy = cy + h / 2 + 0.002
        fsd = box(X, Y, cx, fy - flap / 2, w / 2 + 0.002, flap / 2, r)
        # (the flap's own cloth over the pocket's mouth, its shadow cast down on the pocket)
        shade(img, inside(box(X, Y, cx, fy - flap / 2 - 0.003, w / 2 + 0.002, flap / 2, r), px) * (1 - inside(fsd, px)), 0.35 * k)
        paint(img, inside(fsd, px), flap_col if flap_col is not None else col if col is not None else img[np.unravel_index(np.argmin(np.abs(fsd)), fsd.shape)])
        pressed_edge(img, fsd, px, lift_k=0.2 * k, shade_k=0.3 * k)
        fst = np.maximum(np.abs(X - cx) - w / 2 + 0.002, -(Y - fy + flap - 0.003))
        stitch(img, np.where(Y < fy - 0.002, np.abs(fst), 9.0), X + Y, px, thread)
        if button is not None:
            buttons(img, X, Y, px, [(cx, fy - flap + 0.006)], 0.0045, button, holes=2)
    return sd


def welt(img, X, Y, px, cx, cy, w, h=0.006, k=1.0):
    """a welt pocket (a suit's breast pocket, a slit with a band of cloth over it): the band's edge pressed, a dark slit under it"""
    sd = box(X, Y, cx, cy, w / 2, h / 2, 0.001)
    pressed_edge(img, sd, px, lift_k=0.18 * k, shade_k=0.3 * k)
    shade(img, cover(Y - (cy - h / 2), 0.0007, px) * (np.abs(X - cx) < w / 2), 0.55 * k)
    return sd


def buttons(img, X, Y, px, at, r, col, holes=4, thread=None, rim=0.25, shine=0.55):
    """buttons at `at` (x, y each): each a disc, its rim darker, a sunk middle with its holes (2 or 4) and the thread through them, a spot of
    light on its upper left, a soft shadow on the cloth below it"""
    c = col3(col)
    tc = col3(thread) if thread is not None else c * 0.55
    r *= 1 + (GAUGE - 1) * 0.35
    for (bx, by) in at:
        d = np.hypot(X - bx, Y - by)
        shade(img, inside(np.hypot(X - bx - r * 0.15, Y - by + r * 0.35) - r * 1.05, px), 0.35)
        paint(img, inside(d - r, px), c)
        shade(img, inside(d - r, px) * np.clip((d - r * 0.62) / (r * 0.38), 0, 1), rim)
        shade(img, inside(d - r * 0.55, px), 0.08)
        if holes:
            hs = [(-1, 0), (1, 0)] if holes == 2 else [(-1, -1), (1, -1), (-1, 1), (1, 1)]
            g = r * (0.26 if holes == 2 else 0.22)
            for (sx, sy) in hs:
                paint(img, inside(np.hypot(X - bx - sx * g, Y - by - sy * g) - r * 0.11, px), c * 0.3)
            if holes == 4:
                paint(img, cover(seg(X, Y, (bx - g, by - g), (bx + g, by + g))[0], r * 0.07, px) * (d < r * 0.5), tc)
                paint(img, cover(seg(X, Y, (bx - g, by + g), (bx + g, by - g))[0], r * 0.07, px) * (d < r * 0.5), tc)
            else:
                paint(img, cover(seg(X, Y, (bx - g, by), (bx + g, by))[0], r * 0.08, px), tc)
        light(img, inside(np.hypot(X - bx + r * 0.35, Y - by - r * 0.35) - r * 0.24, px), shine)


def snaps(img, X, Y, px, at, r, col):
    """press studs (a work jacket's, a chef's coat's): a domed metal disc, a ring round it, the light on its dome"""
    c = col3(col)
    for (bx, by) in at:
        d = np.hypot(X - bx, Y - by)
        shade(img, inside(np.hypot(X - bx, Y - by + r * 0.3) - r * 1.05, px), 0.3)
        paint(img, inside(d - r, px), c * 0.8)
        paint(img, inside(d - r * 0.78, px), c)
        light(img, inside(np.hypot(X - bx + r * 0.3, Y - by - r * 0.3) - r * 0.3, px), 0.7)


def zipper(img, X, Y, px, x, y0, y1, teeth="#c8ccd0", tape=None, pull=True, w=0.0045):
    """a zipper up a front: its tape either side, its teeth interlocking (alternate sides by turns), the slider and its pull at the top"""
    t = col3(teeth)
    on = (Y > y0) & (Y < y1)
    if tape is not None:
        paint(img, cover(X - x, w * 2.2, px) * on, tape)
    shade(img, cover(np.abs(X - x) - w * 2.2, 0.0008, px) * on, 0.35)
    ph = np.mod((Y - y0) / 0.0032, 2.0)
    side = np.where(ph < 1.0, -1.0, 1.0)
    tooth = cover(X - x - side * w * 0.35, w * 0.75, px) * cover(np.mod(Y - y0, 0.0032) - 0.0016, 0.0011, px)
    paint(img, tooth * on, t)
    shade(img, cover(X - x, 0.0004, px) * on, 0.25)
    light(img, tooth * on * (X - x < 0), 0.35)
    if pull:
        sl = box(X, Y, x, y1 - 0.008, w * 1.1, 0.007, 0.002)
        paint(img, inside(sl, px), t * 0.9)
        light(img, inside(box(X, Y, x - w * 0.3, y1 - 0.006, w * 0.4, 0.004, 0.001), px), 0.5)
        pl = box(X, Y, x, y1 - 0.022, w * 0.7, 0.008, 0.0025)
        shade(img, inside(box(X, Y, x + 0.001, y1 - 0.024, w * 0.7, 0.008, 0.0025), px), 0.3)
        paint(img, inside(pl, px), t * 0.85)
        paint(img, inside(box(X, Y, x, y1 - 0.025, w * 0.25, 0.003, 0.001), px), t * 0.35)


def placket(img, X, Y, px, x, y0, y1, w=0.016, thread=THREAD, k=1.0):
    """a shirt's or a jacket's front placket: a strip `w` wide down from y1 to y0, its edge pressed, stitched down both sides"""
    on = (Y > y0) & (Y < y1)
    sd = np.where(on, np.abs(X - x) - w / 2, 9.0)
    pressed_edge(img, np.where(on, X - x - w / 2, 9.0), px, lift_k=0.0, shade_k=0.25 * k)
    light(img, cover(X - x + w / 2 - 0.0015, 0.0012, px) * on, 0.15 * k)
    stitch(img, np.where(on, np.abs(np.abs(X - x) - w / 2 + 0.0025), 9.0), Y, px, thread)
    return sd


# ---- the cloth's own surface, laid over what's painted (`m`: where; a factor about 1, so its colour stays)
def _rng(seed, shape):
    return np.random.default_rng(seed).random(shape).astype(np.float32)


def mottle(img, k=0.03, cells=(6, 12), seed=0):
    """the dye a touch uneven: the picture's colour times 1 +- k in soft blotches (`cells` across it, smoothly blended)"""
    h, w = img.shape[:2]
    g = _rng(seed + 77, (cells[0] + 1, cells[1] + 1))
    ys, xs = np.linspace(0, cells[0], h), np.linspace(0, cells[1], w)
    y0, x0 = np.minimum(ys.astype(int), cells[0] - 1), np.minimum(xs.astype(int), cells[1] - 1)
    fy, fx = (ys - y0)[:, None], (xs - x0)[None, :]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a = g[y0][:, x0] * (1 - fx) + g[y0][:, x0 + 1] * fx
    b = g[y0 + 1][:, x0] * (1 - fx) + g[y0 + 1][:, x0 + 1] * fx
    n = a * (1 - fy) + b * fy
    img *= (1 + (n - 0.5) * 2 * k * SURFACE)[..., None]
    np.clip(img, 0, 1, out=img)


def twill(img, X, Y, px, m, k=0.12, every=0.0018, slope=1.0, heather=0.08, seed=1):
    """denim's or a work cloth's twill: fine diagonal ribs (a line every `every` metres, rising at `slope`), the dye uneven along the threads
    (a slub here and there, lighter where it's worn)"""
    ph = np.mod((X * slope + Y) / every, 1.0)
    rib = 0.5 + 0.5 * np.cos(ph * 2 * math.pi)
    g = _rng(seed, X.shape)
    k, heather = k * SURFACE, heather * SURFACE
    f = 1 + (rib - 0.5) * k + (g - 0.5) * heather
    img *= (1 + (f - 1) * np.clip(m, 0, 1))[..., None]


def rib_knit(img, X, Y, px, m, k=0.16, every=0.004, rows=0.0035):
    """a knit's ribs: soft vertical cords (each a light top and dark sides), and its rows of loops faintly across them"""
    ph = np.mod(X / every, 1.0)
    rib = np.sin(ph * math.pi) ** 1.5
    row = 0.5 + 0.5 * np.cos(np.mod(Y / rows, 1.0) * 2 * math.pi)
    k = k * SURFACE
    f = 1 + (rib - 0.6) * k + (row - 0.5) * k * 0.3 * rib
    img *= (1 + (f - 1) * np.clip(m, 0, 1))[..., None]


def herringbone(img, X, Y, px, m, k=0.07, every=0.0025, band=0.008):
    """wool's herringbone: twill whose slope turns every `band` metres across"""
    s = np.where(np.mod(X / band, 2.0) < 1.0, 1.0, -1.0)
    ph = np.mod((X * s + Y) / every, 1.0)
    f = 1 + (0.5 + 0.5 * np.cos(ph * 2 * math.pi) - 0.5) * k * SURFACE
    img *= (1 + (f - 1) * np.clip(m, 0, 1))[..., None]


def sheen(img, X, Y, m, k=0.12, every=0.09, seed=0.0):
    """silk's or satin's sheen: broad soft light down its folds (the light catching a smooth cloth), lighter where the folds stand"""
    # (the folds themselves are in the normal map: this only the smooth cloth's soft glints along them, waving, not stripes)
    s = 0.6 * np.sin(X / every * 2 * math.pi + seed + 1.5 * np.sin(Y / 0.11)) + 0.4 * np.sin(X / every * 2 * math.pi * 1.7 + 1.3 + seed + Y * 9)
    light(img, np.clip(s, 0, 1) ** 3 * np.clip(m, 0, 1), k * 0.6 * EDGE)
    shade(img, np.clip(-s, 0, 1) ** 2 * np.clip(m, 0, 1), k * 0.25 * EDGE)


def slubs(img, X, Y, m, k=0.1, seed=3):
    """linen's or hemp's slubs: thicker threads here and there along the weft, a little lighter (麻)"""
    h, w = X.shape
    r = np.random.default_rng(seed)
    rows = r.random(h).astype(np.float32)
    on = (rows > 0.82)[:, None] * (0.5 + 0.5 * np.sin(X / 0.03 * 2 * math.pi + r.random(h)[:, None] * 6)) ** 4
    k = k * SURFACE
    light(img, on * np.clip(m, 0, 1), k)
    g = _rng(seed + 1, X.shape)
    img *= (1 + (g - 0.5) * k * 0.5 * np.clip(m, 0, 1))[..., None]


def leather(img, X, Y, px, m, k=0.1, seed=5):
    """leather's (or a vinyl's) grain: a fine pebble of light and dark, a few soft creases, and its sheen"""
    g = _rng(seed, X.shape)
    g = (g + np.roll(g, 1, 0) + np.roll(g, 1, 1) + np.roll(g, -1, 0)) / 4
    k = k * SURFACE
    img *= (1 + (g - 0.5) * k * np.clip(m, 0, 1))[..., None]
    cr = np.abs(np.sin(X * 37 + np.sin(Y * 23) * 2.0) * np.sin(Y * 29 + X * 11))
    shade(img, (cr < 0.04) * np.clip(m, 0, 1), k)


def quilting(img, X, Y, px, m, every=0.06, k=0.25):
    """a padded jacket's quilting: stitched lines across every `every` metres, the down puffed up between them (light on top, shade under)"""
    ph = np.mod(Y / every, 1.0)
    k = k * EDGE
    shade(img, (cover(ph - 0.0, 0.03, 1.0) + cover(ph - 1.0, 0.03, 1.0)) * np.clip(m, 0, 1), k)
    light(img, np.clip(np.sin(ph * math.pi), 0, 1) ** 3 * np.clip(m, 0, 1), k * 0.4)


def streaks(img, X, Y, m, k=0.14, seed=4, every=0.0015):
    """denim's slubby warp: the indigo threads uneven, in fine streaks running down it (lighter and darker by turns)"""
    h, w = X.shape
    r = np.random.default_rng(seed)
    col = r.random(w).astype(np.float32)
    col = (col + np.roll(col, 1) + np.roll(col, -1)) / 3
    run = r.random((h // 8 + 1, w)).astype(np.float32).repeat(8, 0)[:h]
    f = 1 + ((col[None, :] - 0.5) * 0.8 + (run - 0.5) * 0.35) * k * SURFACE
    img *= (1 + (f - 1) * np.clip(m, 0, 1))[..., None]


def heather(img, m, k=0.08, seed=9):
    """a marled cotton or a melange wool: fine flecks lighter and darker"""
    g = _rng(seed, m.shape)
    img *= (1 + (g - 0.5) * k * SURFACE * np.clip(m, 0, 1))[..., None]


# ---- marks on the cloth
def embroider(img, X, Y, px, m, every=0.0011, k=0.22):
    """embroidery (刺繍) where `m` is (0..1): satin stitches lying across it on the slant, each catching the light along its length, and the
    whole standing off the cloth (a light rim to its upper left, a shadow to its lower right)"""
    m = np.clip(m, 0, 1).astype(np.float32)
    ph = np.mod((X - Y) / every, 1.0)
    T_ = 0.5 + 0.5 * np.cos(ph * 2 * math.pi)
    img *= (1 + (T_ - 0.5) * k * m)[..., None]
    sh = np.clip(np.roll(np.roll(m, 2, 0), -2, 1) - m, 0, 1) if False else np.clip(np.roll(np.roll(m, -2, 0), 2, 1) - m, 0, 1)
    shade(img, sh, 0.35)
    li = np.clip(m - np.roll(np.roll(m, 2, 0), -2, 1), 0, 1)
    light(img, li, 0.3)


def colour_mask(img, col, tol=0.12):
    """where the picture is `col` (within `tol`), soft"""
    d = np.sqrt(((img - col3(col)) ** 2).sum(-1))
    return np.clip(1 - d / tol, 0, 1) ** 0.5



def kamon(img, X, Y, px, cx, cy, r, col, kind="igeta"):
    """a family crest (家紋), drawn in white as a dyed-in crest is: a ring round a figure. `igeta` 丸に井桁 (a well's frame of four bars, crossed),
    `hiki` 丸に二つ引 (two bars across), `hana` 丸に花菱 (four petals in a rhombus), `tomoe` 三つ巴 (three commas swirling)"""
    d = np.hypot(X - cx, Y - cy)
    m = cover(d - r * 0.9, r * 0.1, px)
    x, y = (X - cx) / r, (Y - cy) / r
    if kind == "igeta":
        for s in (-1, 1):
            m = np.maximum(m, inside(np.maximum(np.abs(x - s * 0.24) - 0.09, np.abs(y) - 0.62), px / r))
            m = np.maximum(m, inside(np.maximum(np.abs(y - s * 0.24) - 0.09, np.abs(x) - 0.62), px / r))
    elif kind == "hiki":
        for s in (-1, 1):
            m = np.maximum(m, inside(np.maximum(np.abs(y - s * 0.24) - 0.12, np.hypot(np.maximum(np.abs(x) - 0.0, 0), 0) - np.sqrt(np.clip(0.64 - (y - 0) ** 2, 0, 1))), px / r))
    elif kind == "hana":
        for (ax, ay) in ((0, 0.34), (0, -0.34), (0.34, 0), (-0.34, 0)):
            dd = np.abs(x - ax) + np.abs(y - ay) * 1.25
            m = np.maximum(m, inside(dd - 0.3, px / r))
    else:
        a = np.arctan2(y, x)
        rr = np.hypot(x, y)
        for k_ in range(3):
            aa = np.mod(a - k_ * 2 * math.pi / 3 + rr * 2.2, 2 * math.pi)
            head = np.hypot(x - 0.36 * math.cos(k_ * 2 * math.pi / 3 + 0.4), y - 0.36 * math.sin(k_ * 2 * math.pi / 3 + 0.4)) - 0.22
            tail = np.where((aa < 1.6) & (rr < 0.72) & (rr > 0.1), np.abs(rr - 0.45) - 0.18 * (1 - aa / 1.6), 9.0)
            m = np.maximum(m, inside(np.minimum(head, tail), px / r))
    paint(img, m, col)
    return m


def badge(img, X, Y, px, cx, cy, w, h, col="#f4f2ec", strip=None, lines=2, pin="#c8ccd0"):
    """a name badge pinned on: a card with a coloured strip at its top, a few printed lines (no letters: too small to read at this size), its
    edge catching the light, its shadow on the cloth"""
    sd = box(X, Y, cx, cy, w / 2, h / 2, 0.0015)
    shade(img, inside(box(X, Y, cx + 0.0008, cy - 0.0015, w / 2, h / 2, 0.0015), px), 0.4)
    paint(img, inside(sd, px), col)
    if strip is not None:
        paint(img, inside(np.maximum(sd, -(Y - (cy + h / 2 - h * 0.28))), px), strip)
    for i in range(lines):
        ly = cy - h * 0.05 - i * h * 0.22
        paint(img, cover(Y - ly, h * 0.045, px) * (np.abs(X - cx + w * (0.06 if i else 0.0)) < w * (0.36 if i else 0.3)), "#3a3a42", 0.85)
    pressed_edge(img, sd, px, w=0.0015, lift_k=0.25, shade_k=0.0)
    if pin is not None:
        paint(img, inside(np.hypot(X - cx, Y - cy - h / 2 - 0.0005) - 0.0018, px), pin)
