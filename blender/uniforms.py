"""(item 1946, the owner's 「增加模型組豐富度: 小學生(女)、神社巫女..還有其他職業，以及同職業卻有不同類型的服飾，像是高中生但有不同學校」)

The pictures of the customers' new clothes, cut and sewn in metres on the cloth: x round the body from the middle of the front (their left +), y up it. Each garment's a
function that lays itself over what's under it, so a school's boys and girls share a blazer, a team's players a shirt. What stands off the body (a hem, a collar) is
blender/folkwear.py's, and takes its cloth from here by where it is.

All lettering is drawn here, stroke by stroke (`write`): no font's in it."""
import math

import numpy as np

import tailor as T

#: where a hem stands off the body (folkwear.make): under a jacket's, a blouse's; the skirt's own
JACKET, BLOUSE, SKIRT, COAT, HAPPI = 0.247, 0.266, 0.080, 0.078, 0.166


# ===================================================================== lettering: strokes in a box a wide and 1 tall
GLYPH = {
    "0": (0.62, [[(0.31, 1), (0.05, 0.8), (0.05, 0.2), (0.31, 0), (0.57, 0.2), (0.57, 0.8), (0.31, 1)]]),
    "1": (0.4, [[(0.05, 0.78), (0.26, 1), (0.26, 0)]]),
    "2": (0.62, [[(0.05, 0.78), (0.2, 1), (0.46, 1), (0.57, 0.78), (0.5, 0.52), (0.05, 0), (0.6, 0)]]),
    "3": (0.62, [[(0.05, 0.92), (0.3, 1), (0.55, 0.86), (0.5, 0.6), (0.24, 0.53), (0.52, 0.44), (0.57, 0.16), (0.32, 0), (0.04, 0.1)]]),
    "4": (0.66, [[(0.48, 0), (0.48, 1), (0.04, 0.3), (0.64, 0.3)]]),
    "5": (0.62, [[(0.55, 1), (0.1, 1), (0.08, 0.56), (0.34, 0.62), (0.57, 0.42), (0.52, 0.1), (0.28, 0), (0.04, 0.1)]]),
    "6": (0.62, [[(0.5, 0.95), (0.22, 0.8), (0.05, 0.4), (0.12, 0.08), (0.34, 0), (0.56, 0.14), (0.56, 0.42), (0.34, 0.55), (0.08, 0.42)]]),
    "7": (0.6, [[(0.03, 1), (0.57, 1), (0.22, 0)]]),
    "8": (0.62, [[(0.31, 0.54), (0.09, 0.7), (0.14, 0.94), (0.31, 1), (0.48, 0.94), (0.53, 0.7), (0.31, 0.54), (0.06, 0.36), (0.08, 0.08), (0.31, 0), (0.54, 0.08), (0.56, 0.36), (0.31, 0.54)]]),
    "9": (0.62, [[(0.1, 0.05), (0.4, 0.2), (0.57, 0.6), (0.5, 0.92), (0.28, 1), (0.06, 0.86), (0.06, 0.58), (0.28, 0.45), (0.54, 0.58)]]),
    "A": (0.72, [[(0.03, 0), (0.36, 1), (0.69, 0)], [(0.16, 0.34), (0.56, 0.34)]]),
    "B": (0.64, [[(0.08, 0), (0.08, 1), (0.42, 1), (0.54, 0.78), (0.4, 0.54), (0.08, 0.54)], [(0.4, 0.54), (0.6, 0.28), (0.46, 0), (0.08, 0)]]),
    "C": (0.68, [[(0.62, 0.84), (0.38, 1), (0.08, 0.76), (0.08, 0.24), (0.38, 0), (0.62, 0.16)]]),
    "D": (0.68, [[(0.08, 0), (0.08, 1), (0.36, 1), (0.62, 0.72), (0.62, 0.28), (0.36, 0), (0.08, 0)]]),
    "E": (0.58, [[(0.54, 1), (0.08, 1), (0.08, 0), (0.54, 0)], [(0.08, 0.52), (0.46, 0.52)]]),
    "F": (0.56, [[(0.54, 1), (0.08, 1), (0.08, 0)], [(0.08, 0.52), (0.46, 0.52)]]),
    "G": (0.7, [[(0.62, 0.84), (0.38, 1), (0.08, 0.76), (0.08, 0.24), (0.38, 0), (0.64, 0.16), (0.64, 0.46), (0.4, 0.46)]]),
    "H": (0.68, [[(0.08, 0), (0.08, 1)], [(0.6, 0), (0.6, 1)], [(0.08, 0.52), (0.6, 0.52)]]),
    "I": (0.2, [[(0.1, 0), (0.1, 1)]]),
    "K": (0.66, [[(0.08, 0), (0.08, 1)], [(0.6, 1), (0.1, 0.44)], [(0.26, 0.6), (0.62, 0)]]),
    "L": (0.54, [[(0.08, 1), (0.08, 0), (0.52, 0)]]),
    "M": (0.84, [[(0.08, 0), (0.08, 1), (0.42, 0.36), (0.76, 1), (0.76, 0)]]),
    "N": (0.7, [[(0.08, 0), (0.08, 1), (0.62, 0), (0.62, 1)]]),
    "O": (0.74, [[(0.37, 1), (0.08, 0.76), (0.08, 0.24), (0.37, 0), (0.66, 0.24), (0.66, 0.76), (0.37, 1)]]),
    "P": (0.6, [[(0.08, 0), (0.08, 1), (0.4, 1), (0.56, 0.76), (0.4, 0.48), (0.08, 0.48)]]),
    "R": (0.64, [[(0.08, 0), (0.08, 1), (0.4, 1), (0.56, 0.76), (0.4, 0.5), (0.08, 0.5)], [(0.32, 0.5), (0.6, 0)]]),
    "S": (0.6, [[(0.54, 0.86), (0.32, 1), (0.08, 0.84), (0.1, 0.62), (0.5, 0.42), (0.54, 0.16), (0.3, 0), (0.05, 0.14)]]),
    "T": (0.62, [[(0.02, 1), (0.6, 1)], [(0.31, 1), (0.31, 0)]]),
    "U": (0.68, [[(0.08, 1), (0.08, 0.26), (0.16, 0.07), (0.34, 0), (0.52, 0.07), (0.6, 0.26), (0.6, 1)]]),
    "W": (0.92, [[(0.03, 1), (0.24, 0), (0.46, 0.7), (0.68, 0), (0.89, 1)]]),
    "Y": (0.66, [[(0.03, 1), (0.33, 0.5), (0.63, 1)], [(0.33, 0.5), (0.33, 0)]]),
    " ": (0.34, []),
    "-": (0.4, [[(0.05, 0.5), (0.35, 0.5)]]),
    # (kanji, brush by brush, in a square)
    "消": (1.0, [[(0.10, 0.90), (0.24, 0.80)], [(0.04, 0.62), (0.18, 0.54)], [(0.05, 0.05), (0.16, 0.18), (0.28, 0.42)], [(0.66, 1.0), (0.66, 0.70)], [(0.42, 0.92), (0.50, 0.74)], [(0.92, 0.94), (0.80, 0.74)],
                [(0.44, 0.0), (0.44, 0.66), (0.90, 0.66), (0.90, 0.06), (0.80, 0.02)], [(0.44, 0.46), (0.90, 0.46)], [(0.44, 0.27), (0.90, 0.27)]]),
    "防": (1.0, [[(0.10, 0.0), (0.10, 0.92), (0.34, 0.92), (0.22, 0.66), (0.34, 0.46), (0.28, 0.28), (0.14, 0.30)], [(0.66, 1.0), (0.66, 0.78)], [(0.40, 0.76), (0.96, 0.76)],
                [(0.62, 0.76), (0.58, 0.40), (0.38, 0.02)], [(0.60, 0.50), (0.88, 0.50), (0.84, 0.10), (0.70, 0.04)]]),
    "団": (1.0, [[(0.08, 0.0), (0.08, 0.96), (0.92, 0.96), (0.92, 0.0), (0.08, 0.06)], [(0.24, 0.66), (0.78, 0.66)], [(0.58, 0.84), (0.58, 0.22), (0.46, 0.24)], [(0.32, 0.50), (0.42, 0.38)]]),
}


def poly(X, Y, pts):
    """a polygon's signed distance (negative inside)"""
    d = np.full(X.shape, 9.0, np.float32)
    s = np.ones(X.shape, np.float32)
    n = len(pts)
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[i - 1]
        ex, ey = bx - ax, by - ay
        wx, wy = X - ax, Y - ay
        t = np.clip((wx * ex + wy * ey) / max(1e-12, ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, np.hypot(wx - ex * t, wy - ey * t))
        c1, c2, c3 = Y >= ay, Y < by, ex * wy > ey * wx
        flip = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3)
        s = np.where(flip, -s, s)
    return s * d


def curve(pts, k=6):
    """a smooth way through points (Catmull-Rom), as a polyline"""
    p = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(p) - 2):
        for j in range(k):
            t = j / k
            q = [0.5 * (2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * t + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * t * t
                        + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * t ** 3) for a in (0, 1)]
            out.append(tuple(q))
    return out + [tuple(pts[-1])]


class Cloth:
    """a picture being painted (at the size wardrobe.folk is given): its coordinates in metres"""

    def __init__(s, img, g):
        s.img, s.X, s.Y, s.px, s.XS = img, g["X"], g["Y"], g["px"], g["XS"]
        s.A = np.abs(s.X)
        s.half = 0.5 * s.XS
        # (from the middle of the back: their left + there too)
        s.B = np.where(s.X > 0, s.X - s.half, s.X + s.half)
        s.one = np.ones(s.X.shape, np.float32)
        # (what's seen up inside a sleeve: the dark band along the top of every picture takes it; folk.py's sleeve_band shades it)
        s.lining = None
        # (sleeves of their own cloth: (their colour, their cuff's or None), painted on a strip under the chin that the head hides; folkwear.STRIP)
        s.sleeve = None

    # ---- masks: how much of a pixel
    def up(s, y):
        return np.clip((s.Y - y) / s.px + 0.5, 0, 1).astype(np.float32)

    def down(s, y):
        return 1 - s.up(y)

    def between(s, lo, hi):
        return s.up(lo) * s.down(hi)

    def line(s, pts, hw, X=None):
        """a stroke through points"""
        X = s.X if X is None else X
        d = np.full(X.shape, 9.0, np.float32)
        for a, b in zip(pts, pts[1:]):
            d = np.minimum(d, T.seg(X, s.Y, a, b)[0])
        return T.cover(d, hw, s.px)

    def way(s, pts, X=None):
        """how far from a way through points"""
        X = s.X if X is None else X
        d = np.full(X.shape, 9.0, np.float32)
        for a, b in zip(pts, pts[1:]):
            d = np.minimum(d, T.seg(X, s.Y, a, b)[0])
        return d

    # ---- laying cloth
    def dye(s, col, m=None, a=1.0):
        T.paint(s.img, s.one if m is None else m, col, a)

    def dim(s, m, k):
        T.shade(s.img, m, k)

    def lift(s, m, k):
        T.light(s.img, m, k)

    def piece(s, sd, col=None, edge=1.0, thread=None):
        """a piece of cloth laid on: its colour, its edge turned (a light lip in, its shadow out), stitched just inside if given a thread"""
        s.dim(np.clip(1 - np.maximum(sd, 0) / 0.010, 0, 1) * (sd > -s.px), 0.26 * edge)
        if col is not None:
            s.dye(col, T.inside(sd, s.px))
        s.lift(np.clip(1 + sd / 0.0045, 0, 1) * T.inside(sd, s.px), 0.10 * edge)
        if thread is not None:
            s.dye(thread, T.cover(sd + 0.0065, 0.0011, s.px), 0.75)

    def seam(s, d, m=None, k=0.34):
        """a seam: a fine dark line, the cloth a touch lighter beside it"""
        m = s.one if m is None else m
        s.dim(T.cover(d, 0.0013, s.px) * m, k)
        s.lift(T.cover(np.abs(d) - 0.0040, 0.0013, s.px) * m, 0.05)

    def buttons(s, at, r, col, holes=0, shine=0.75):
        T.buttons(s.img, s.X, s.Y, s.px, at, r, col, holes=holes, shine=shine, rim=0.32)

    def pocket(s, cx, cy, w, h, col=None, flap=0.0, flap_col=None, trim=None, button=None, r=0.006):
        """a patch pocket, or one with a flap, or (h = 0) the flap alone"""
        if h > 0:
            s.piece(T.box(s.X, s.Y, cx, cy, w / 2, h / 2, r), col, 0.8)
            if trim is not None:
                s.dye(trim, T.inside(np.maximum(T.box(s.X, s.Y, cx, cy, w / 2, h / 2, r), cy + h / 2 - 0.007 - s.Y), s.px))
        if flap > 0:
            top = cy + h / 2 + (0.003 if h > 0 else 0.0)
            sd = T.box(s.X, s.Y, cx, top - flap / 2, w / 2 + 0.003, flap / 2, 0.005)
            s.piece(sd, flap_col, 1.1)
            if trim is not None and h <= 0:
                s.dye(trim, T.cover(sd + 0.003, 0.0016, s.px))
            if button is not None:
                s.buttons([(cx, top - flap * 0.62)], 0.0052, button)

    def write(s, text, cx, cy, tall, col, thick=0.13, gap=0.16, X=None, wide=1.0, outline=None, down=False):
        """lettering, its middle at (cx, cy), `tall` high; `X`: other coordinates across (s.B: on the back). `down`: a column, top to bottom"""
        X = s.X if X is None else X
        if down:
            n = len(text)
            for i, ch in enumerate(text):
                s.write(ch, cx, cy + ((n - 1) / 2 - i) * tall * 1.16, tall, col, thick, gap, X, wide, outline)
            return
        total = sum(GLYPH[c][0] * wide for c in text) + gap * (len(text) - 1)
        x0 = cx - total * tall / 2
        # (seen from behind, across runs the other way: s.B grows to their left, which is the reader's left there)
        d = np.full(X.shape, 9.0, np.float32)
        for ch in text:
            w, strokes = GLYPH[ch]
            for st in strokes:
                for a, b in zip(st, st[1:]):
                    pa, pb = (x0 + a[0] * wide * tall, cy + (a[1] - 0.5) * tall), (x0 + b[0] * wide * tall, cy + (b[1] - 0.5) * tall)
                    d = np.minimum(d, T.seg(X, s.Y, pa, pb)[0])
            x0 += (w * wide + gap) * tall
        if outline is not None:
            s.dye(outline, T.cover(d, thick * tall / 2 + 0.0042, s.px))
        s.dye(col, T.cover(d, thick * tall / 2, s.px))


# ===================================================================== the cloth's own look, painted soft (its weave's the game's own, close to: FolkFigure's cloth)
def plaid(c, m, ground, lines, size=0.0615, tall=None):
    """a tartan: `lines` [(where across the square 0..1, how wide, colour, how strong)], over and under both ways"""
    tall = tall or size
    c.dye(ground, m)
    for at, w, col, a in lines:
        for q, per in ((c.X, size), (c.Y, tall)):
            d = (np.mod(q / per - at + 0.5, 1.0) - 0.5) * per
            c.dye(col, T.cover(d, w * per / 2, c.px) * m, a)


#: pleats round a skirt: a valley of folkwear's `pleats` every twelfth of the way round, the front's middle one of them
PLEATS = 12


def skirt(c, col=None, m=None, k=1.0):
    """pleats: each a flat face, turned under at one edge, its shadow in the fold; deeper to the hem"""
    m = c.down(0.33) * c.up(SKIRT - 0.012) if m is None else m
    if col is not None:
        c.dye(col, m)
    per = c.XS / PLEATS
    d = np.mod(c.X / per + 1e-6, 1.0)
    deep = np.clip((0.33 - c.Y) / 0.22, 0.25, 1.0) * m
    # (into the fold from its right: dark, going soft across the pleat; its pressed edge lit)
    c.dim(np.exp(-d / 0.10) * deep, 0.48 * k)
    c.dim(np.exp(-(1 - d) / 0.035) * deep, 0.30 * k)
    c.lift(np.exp(-((d - 0.52) / 0.05) ** 2) * deep, 0.13 * k)
    c.dim(np.clip(1 - np.abs(c.Y - (SKIRT + 0.010)) / 0.0018, 0, 1) * m, 0.20)


def legs(c, col="#1f2433", y=SKIRT - 0.012):
    """what's under a skirt: dark socks, in its shade"""
    c.dye(col, c.down(y))


def trousers(c, col, top=0.33, crease=True, m=None):
    m = c.down(top) if m is None else m
    c.dye(col, m)
    # (one leg from the other, in front and behind; their outer seams; pressed)
    split = np.minimum(c.A, np.abs(c.B))
    c.dim(np.clip(1 - split / 0.012, 0, 1) * m * np.clip((0.24 - c.Y) / 0.05, 0, 1), 0.42)
    c.dim(T.cover(split, 0.0014, c.px) * m, 0.5)
    c.seam(np.abs(c.A - c.half / 2), m, 0.26)
    if crease:
        for q in (c.A, np.abs(c.B)):
            d = q - 0.150
            c.lift(np.exp(-(d / 0.004) ** 2) * m, 0.16)
            c.dim(np.clip(1 - np.abs(d - 0.007) / 0.006, 0, 1) * m, 0.10)
    c.dim(T.cover(c.Y - 0.030, 0.0012, c.px) * m, 0.25)


def shirt(c, col="#f7f5f0", collar=True, m=None, shadow="#cfd6e2"):
    """a shirt's front: its placket, its collar's two points under the chin"""
    c.dye(col, m)
    mm = c.one if m is None else m
    c.dim(T.cover(c.X - 0.012, 0.0012, c.px) * mm, 0.16)
    c.dim(T.cover(c.X + 0.012, 0.0012, c.px) * mm, 0.10)
    c.buttons([(0.0, y) for y in (0.29, 0.345, 0.40, 0.455)], 0.0048, "#eeece6", holes=0, shine=0.3) if m is None else None
    if collar:
        shirt_collar(c, col)


def shirt_collar(c, col="#f7f5f0", drop=0.0, spread=0.066):
    """its collar's two points, over everything"""
    for sd in (-1, 1):
        sdf = poly(sd * c.X, c.Y, [(0.004, 0.535 - drop), (spread, 0.484 - drop), (0.116, 0.548 - drop), (0.10, 0.62), (0.0, 0.62)])
        c.piece(sdf, col, 1.15)
        c.dim(T.cover(sdf + 0.0062, 0.0009, c.px), 0.16)


def tie(c, col, stripe=None, top=0.515, foot=0.352, wide=0.026):
    """a tie: its knot, its blade, a fold down it"""
    kn = poly(c.X, c.Y, [(-0.019, top + 0.016), (0.019, top + 0.016), (0.011, top - 0.020), (-0.011, top - 0.020)])
    bl = poly(c.X, c.Y, [(-0.011, top - 0.018), (0.011, top - 0.018), (wide, foot + 0.026), (0.0, foot), (-wide, foot + 0.026)])
    for sdf in (bl, kn):
        c.piece(sdf, col, 1.2)
        if stripe is not None:
            for every, w, scol in stripe:
                d = (np.mod((c.Y + c.X * 0.9) / every, 1.0) - 0.5) * every
                c.dye(scol, T.cover(d, w / 2, c.px) * T.inside(sdf, c.px))
    c.dim(np.clip(1 - np.abs(c.Y - (top - 0.022)) / 0.006, 0, 1) * T.inside(bl, c.px), 0.35)
    c.lift(np.clip(1 - np.abs(c.X + 0.006) / 0.006, 0, 1) * T.inside(bl, c.px), 0.10)


def jacket_mask(c, hem):
    return c.up(hem)


def tailored(c, col, hem=JACKET, tip=0.376, lapel=None, collar=None, trim=None, buttons=("#e4b645", 0.0098), at=(0.352, 0.300), pockets="flap", pocket_trim=None, shut="left", spread=0.118, double=False,
             breast=True, vent=True, inner=None):
    """a tailored jacket over whatever's painted: its front edge, lapels with their notch, collar, pockets, buttons, its back seam and vent"""
    X, Y = c.X, c.Y
    s = 1 if shut == "left" else -1
    # (its opening: the V, and below the last button the two fronts curving apart)
    vee = poly(X, Y, [(0.0, tip), (0.074, 0.62), (-0.074, 0.62)])
    cut = poly(X, Y, curve([(0.004 * s, at[-1] - 0.026), (0.012, hem + 0.022), (0.036, hem - 0.004)], 5) + [(-0.036, hem - 0.004)] + curve([(-0.036, hem - 0.004), (-0.012, hem + 0.022), (0.004 * s, at[-1] - 0.026)], 5))
    body = np.maximum(-vee, np.maximum(-cut, hem - Y))
    m = T.inside(body, c.px)
    c.dim(np.clip(1 - np.maximum(body, 0) / 0.012, 0, 1) * (body > 0), 0.34)
    c.dye(col, m)
    # (the front's edge, one over the other)
    ex = 0.034 * s if double else 0.010 * s
    c.dim(T.cover(X - ex, 0.0014, c.px) * c.between(hem, tip + 0.004) * m, 0.46)
    c.dim(np.clip(1 - (X - ex) * s / 0.012, 0, 1) * ((X - ex) * s > 0) * c.between(hem, tip) * m, 0.20)
    # (shaped by two darts)
    c.seam(c.way(curve([(0.098, 0.45), (0.104, 0.36), (0.112, hem)], 5), c.A), m * (1 - T.inside(vee, c.px)), 0.22)
    for sd in (-1, 1):
        x = sd * X
        lap = poly(x, Y, curve([(0.004, tip - 0.004), (0.056, tip + 0.052), (spread, 0.488)], 5) + [(spread - 0.034, 0.502), (0.052, 0.62), (0.036, 0.62)])
        col_ = poly(x, Y, [(spread - 0.036, 0.500), (spread - 0.004, 0.520), (spread + 0.006, 0.62), (0.050, 0.62)])
        for sdf, k in ((col_, collar or lapel or col), (lap, lapel or col)):
            c.piece(sdf, k, 1.5)
            c.lift(T.inside(sdf, c.px), 0.035)
            if trim is not None:
                c.dye(trim, T.cover(sdf + 0.0042, 0.0021, c.px))
        # (the roll, soft, along the V)
        roll = c.way([(0.0, tip), (0.074, 0.62)], np.abs(X))
        c.dim(np.clip(1 - roll / 0.006, 0, 1) * T.inside(np.minimum(lap, col_), c.px), 0.16)
    if double:
        c.buttons([(sd * 0.040, y) for y in at for sd in (-1, 1)], buttons[1], buttons[0])
    else:
        c.buttons([(0.0, y) for y in at], buttons[1], buttons[0])
    for sd in (-1, 1):
        if pockets == "flap":
            c.pocket(sd * 0.158, 0.300, 0.082, 0.0, flap=0.026, flap_col=None if pocket_trim is None else col, trim=pocket_trim)
        elif pockets == "patch":
            c.pocket(sd * 0.158, 0.288, 0.082, 0.052, col, trim=pocket_trim)
    if breast:
        sdf = T.box(X, Y, 0.114, 0.436, 0.031, 0.0065, 0.002)
        c.piece(sdf, None, 0.9)
        c.dim(T.cover(Y - 0.4425, 0.0013, c.px) * (np.abs(X - 0.114) < 0.031), 0.4)
    # (its back: a seam down the middle, a vent)
    b = np.abs(c.B)
    c.seam(b, m, 0.30)
    if vent:
        c.dim(np.clip(1 - np.abs(c.B - 0.006) / 0.007, 0, 1) * (c.B > 0) * c.between(hem, hem + 0.052), 0.45)
    c.seam(np.abs(b - 0.13 - 0.03 * np.clip((Y - 0.36) / 0.2, 0, 1)), m, 0.18)
    c.dim(T.cover(Y - (hem + 0.009), 0.0011, c.px) * m, 0.18)
    return m


def knitted(c, col, hem=BLOUSE, tip=0.405, band=None, neck=0.080, sleeves=True, buttons=None, cable=False, body=None):
    """a jumper, a knit vest or a cardigan (`buttons`) over a shirt: its V, its ribbed edges"""
    X, Y = c.X, c.Y
    vee = poly(X, Y, [(0.0, tip), (neck, 0.62), (-neck, 0.62)])
    sd = np.maximum(-vee, hem - Y)
    m = T.inside(sd, c.px)
    c.dim(np.clip(1 - np.maximum(sd, 0) / 0.010, 0, 1) * (sd > 0), 0.28)
    c.dye(col, m)
    if cable:
        # (plaits of stitches down it: two strands over and under, a groove either side)
        for x0 in (0.092, 0.172, 0.560, 0.640):
            ph = Y / 0.036
            for s_ in (-1, 1):
                d = c.A - x0 - s_ * 0.0088 * np.sin(ph * math.pi)
                over = np.cos(ph * math.pi) * s_ > -0.55
                c.dim(T.cover(np.abs(d) - 0.0082, 0.0014, c.px) * m * over, 0.34)
                c.lift(np.exp(-(d / 0.0040) ** 2) * m * over, 0.42)
            c.dim(T.cover(np.abs(c.A - x0) - 0.0215, 0.0019, c.px) * m, 0.26)
    rib = np.minimum(np.where(np.abs(X) < 0.2, np.maximum(-(-vee) * 1.0, 0), 9.0), 9.0)
    edge = T.inside(np.abs(vee - 0.0085) - 0.0085, c.px) * m
    hemband = c.between(hem, hem + 0.028) * m
    b = band if band is not None else col
    c.dye(b, np.maximum(edge, hemband * (1.0 if band is not None else 0.0)))
    ribs = 0.5 + 0.5 * np.cos(X / 0.0125 * 2 * math.pi)
    c.dim(ribs * hemband, 0.22)
    c.dim(T.cover(vee - 0.017, 0.0013, c.px) * m, 0.28)
    c.dim(T.cover(Y - (hem + 0.028), 0.0013, c.px) * m, 0.24)
    if buttons is not None:
        c.dye(b, T.cover(X, 0.0125, c.px) * c.between(hem, tip + 0.010) * m)
        for s_ in (-1, 1):
            c.dim(T.cover(X - s_ * 0.0125, 0.0012, c.px) * c.between(hem, tip + 0.006) * m, 0.28)
        c.buttons([(0.0, y) for y in np.linspace(hem + 0.016, tip - 0.012, 4)], 0.0072, buttons, holes=4, shine=0.35)
    return m


# ===================================================================== three schools (data/schools.ts)
#: folkwear's collar edge, as (bearing, height): the blouse's own colour under it
SAILOR = ((4, 0.392), (17, 0.420), (34, 0.480), (52, 0.546), (88, 0.552), (122, 0.548), (127, 0.440), (152, 0.434), (180, 0.432))


def sailor(c, cloth, collar, lines, hem=BLOUSE, dickey=None, placket=True):
    """a sailor blouse: the collar's colour above its edge, white lines along inside it, a flap in the V; a front of its own cloth"""
    X, Y = c.X, c.Y
    m = c.up(hem)
    c.dye(cloth, m)
    pts = [(math.radians(a) / (2 * math.pi) * c.XS, y) for a, y in SAILOR]
    pts[0] = (0.0, 0.386)
    region = poly(c.A, Y, pts + [(c.half + 0.1, 0.432), (c.half + 0.1, 0.70), (0.0, 0.70)])
    c.piece(region, collar, 1.2)
    inn = T.inside(region, c.px)
    for d in lines:
        c.dye(d[1], T.cover(region + d[0], d[2], c.px) * inn)
    # (the V in front, its flap across it)
    v = poly(X, Y, [(0.0, 0.402), (0.058, 0.468), (0.098, 0.552), (0.112, 0.70), (-0.112, 0.70), (-0.098, 0.552), (-0.058, 0.468)])
    c.dye(dickey or cloth, T.inside(v, c.px))
    c.dim(np.clip(1 + v / 0.012, 0, 1) * T.inside(v, c.px), 0.24)
    if placket:
        c.dim(T.cover(X, 0.0013, c.px) * c.between(hem, 0.39), 0.30)
    c.dim(T.cover(Y - (hem + 0.012), 0.0011, c.px), 0.20)
    c.pocket(0.112, 0.352, 0.050, 0.050, trim=None)
    c.seam(np.abs(c.A - c.half / 2), c.between(hem, 0.40), 0.2)
    c.lining = cloth
    return m


def track(c, col, side, line, hem=BLOUSE, name=None):
    """a school's track top: a zip up its front, its sides and shoulders another colour, two lines down each sleeve"""
    X, Y = c.X, c.Y
    m = c.up(hem)
    c.dye(col, m)
    # (a yoke over the shoulders, running down each side)
    y0 = 0.452 + 0.05 * np.clip((c.A - 0.10) / 0.14, 0, 1) * (c.A < c.half / 2) + 0.05 * np.clip((np.abs(c.B) - 0.10) / 0.14, 0, 1) * (c.A >= c.half / 2)
    yoke = np.minimum(y0 - Y, np.abs(c.A - c.half / 2) - 0.055)
    c.dye(side, T.inside(yoke, c.px) * m)
    c.dye(line, T.cover(yoke - 0.0045, 0.0032, c.px) * m)
    c.dim(T.cover(yoke, 0.0011, c.px) * m, 0.25)
    for d in (-0.011, 0.011):
        c.dye(line, T.cover(c.A - c.half / 2 - d, 0.0042, c.px) * m)
    T.zipper(c.img, X, Y, c.px, 0.0, hem, 0.545, "#e9edf0", tape=T.col3(side) * 0.8, w=0.0065)
    for sd in (-1, 1):
        c.dim(c.line([(sd * 0.135, 0.330), (sd * 0.170, 0.285)], 0.0022) * m, 0.45)
        c.lift(c.line([(sd * 0.139, 0.332), (sd * 0.174, 0.287)], 0.0014) * m, 0.25)
    c.dim((0.5 + 0.5 * np.cos(X / 0.012 * 2 * math.pi)) * c.between(hem, hem + 0.024), 0.24)
    c.dim(T.cover(Y - (hem + 0.024), 0.0013, c.px), 0.26)
    # (its stand collar, a line along its top)
    c.dye(side, c.up(0.527))
    c.dye(line, T.cover(Y - 0.584, 0.0042, c.px))
    c.lining = side
    if name:
        c.write(name, 0.0, 0.474, 0.044, line, 0.17, 0.2, X=c.B)
    return m


NAVY, WINE, SKY = "#2b3c69", "#8b2c3b", "#6fb1dc"
GREY_TROUSERS = "#7b8089"


def _skirt(school, c):
    if school == "momiji":
        m = c.down(0.33) * c.up(SKIRT - 0.012)
        plaid(c, m, WINE, [(0.5, 0.36, "#4d1a2c", 0.42), (0.5, 0.055, "#ead9ae", 0.85), (0.02, 0.05, "#e2b64c", 0.55), (0.18, 0.035, "#2c4636", 0.6), (0.86, 0.035, "#2c4636", 0.6)], c.XS / 24)
        skirt(c, None, m)
    elif school == "tsukimi":
        skirt(c, "#2a3459")
    else:
        skirt(c, "#4a7ca6")


def schoolgirl(c, n):
    """0, 1 momiji (the blazer; the knit vest), 2, 3 tsukimi (the winter sailor; a cardigan over it), 4, 5 shirasagi (the white sailor; the track top)"""
    school = ("momiji", "tsukimi", "shirasagi")[n // 2]
    c.dye("#f7f5f0")
    if n == 0:
        shirt(c)
        _skirt(school, c)
        tailored(c, NAVY, trim=None, pockets="flap", pocket_trim="#a33a48")
        shirt_collar(c)
    elif n == 1:
        shirt(c)
        _skirt(school, c)
        knitted(c, "#efe4cb", band="#efe4cb", cable=True, tip=0.418)
        for d, col in ((0.0075, WINE), (0.0135, "#2b3c69")):
            c.dye(col, T.cover(c.Y - (BLOUSE + 0.012 + d - 0.0075), 0.0022, c.px))
        vee = poly(c.X, c.Y, [(0.0, 0.418), (0.080, 0.62), (-0.080, 0.62)])
        c.dye(WINE, T.cover(vee - 0.0062, 0.0020, c.px) * c.up(0.40))
        shirt_collar(c)
    elif n == 2:
        _skirt(school, c)
        sailor(c, "#2a3459", "#2a3459", [(0.0085, "#f4f2ec", 0.0021), (0.0160, "#f4f2ec", 0.0021), (0.0235, "#f4f2ec", 0.0021)])
    elif n == 3:
        _skirt(school, c)
        c.dye("#c69a64", c.up(JACKET))
        knitted(c, "#c69a64", hem=JACKET, tip=0.30, neck=0.10, buttons="#6b4a2c")
        inner = poly(c.X, c.Y, [(0.0, 0.300), (0.100, 0.62), (-0.100, 0.62)])
        c.dye("#2a3459", T.inside(inner, c.px))
        c.dim(np.clip(1 + inner / 0.012, 0, 1) * T.inside(inner, c.px), 0.3)
        pts = [(math.radians(a) / (2 * math.pi) * c.XS, y) for a, y in SAILOR]
        pts[0] = (0.0, 0.386)
        region = poly(c.A, c.Y, pts + [(c.half + 0.1, 0.432), (c.half + 0.1, 0.70), (0.0, 0.70)])
        c.piece(region, "#2a3459", 1.2)
        for d in (0.0085, 0.0160, 0.0235):
            c.dye("#f4f2ec", T.cover(region + d, 0.0021, c.px) * T.inside(region, c.px))
        v = poly(c.X, c.Y, [(0.0, 0.402), (0.058, 0.468), (0.098, 0.552), (0.112, 0.70), (-0.112, 0.70), (-0.098, 0.552), (-0.058, 0.468)])
        c.dye("#2a3459", T.inside(v, c.px))
        c.dim(np.clip(1 + v / 0.012, 0, 1) * T.inside(v, c.px), 0.3)
        for sd in (-1, 1):
            c.pocket(sd * 0.150, 0.292, 0.070, 0.050)
    elif n == 4:
        _skirt(school, c)
        sailor(c, "#f8f7f2", SKY, [(0.0095, "#ffffff", 0.0024), (0.0185, "#ffffff", 0.0024)])
        c.dye(SKY, c.between(BLOUSE + 0.016, BLOUSE + 0.021), 0.9)
    else:
        _skirt(school, c)
        track(c, "#5a9fd0", "#27406e", "#f6f6f2", name="SHIRASAGI")
    legs(c)


def gakuran(c, col, open_=False, buttons="#e6b944", hem=JACKET, piping=None):
    X, Y = c.X, c.Y
    m = c.up(hem)
    if open_:
        o = poly(X, Y, [(-0.030, hem - 0.01), (0.036, hem - 0.01), (0.044, 0.40), (0.060, 0.62), (-0.060, 0.62), (-0.040, 0.40)])
        m = m * (1 - T.inside(o, c.px))
        c.dim(np.clip(1 + o / 0.016, 0, 1) * T.inside(o, c.px), 0.36)
    c.dye(col, m)
    if not open_:
        c.dim(T.cover(X - 0.017, 0.0015, c.px) * m, 0.55)
        c.lift(T.cover(X - 0.0135, 0.0013, c.px) * m, 0.16)
        if piping is not None:
            c.dye(piping, T.cover(X - 0.017, 0.0040, c.px) * m)
            c.dye(piping, T.cover(Y - (hem + 0.0060), 0.0040, c.px) * m)
    if buttons is not None:
        c.buttons([(0.0 if not open_ else 0.050, y) for y in (0.275, 0.332, 0.389, 0.446, 0.503)], 0.0105, buttons)
    # (a breast pocket, two flaps low at its sides)
    sdf = T.box(X, Y, 0.112, 0.418, 0.030, 0.0065, 0.002)
    c.piece(sdf, None, 0.9)
    c.dim(T.cover(Y - 0.4245, 0.0013, c.px) * (np.abs(X - 0.112) < 0.030), 0.45)
    if piping is not None:
        c.dye(piping, T.cover(Y - 0.4245, 0.0024, c.px) * (np.abs(X - 0.112) < 0.030))
    for sd in (-1, 1):
        c.pocket(sd * 0.160, 0.312, 0.080, 0.0, flap=0.026)
    b = np.abs(c.B)
    c.seam(b, m, 0.34)
    c.seam(np.abs(b - 0.13 - 0.03 * np.clip((Y - 0.36) / 0.2, 0, 1)), m, 0.24)
    c.dim(np.clip(1 - np.abs(c.B - 0.006) / 0.007, 0, 1) * (c.B > 0) * c.between(hem, hem + 0.052), 0.45)
    # (its stand collar's foot; its piping along the top and down its front edges)
    c.dim(T.cover(Y - 0.527, 0.0018, c.px) * m, 0.30)
    if piping is not None:
        c.dye(piping, np.maximum(T.cover(Y - 0.588, 0.0050, c.px), T.cover(c.A - 0.0125, 0.0045, c.px) * c.up(0.527)))
    c.lining = col
    # (the cloth's own light over the shoulders: black wool isn't flat black)
    c.lift(np.clip((Y - 0.44) / 0.12, 0, 1) * m, 0.05)
    return m


def schoolboy(c, n):
    """0, 1 momiji (the blazer; the knit vest), 2, 3 tsukimi (the stand-collar jacket; worn open), 4, 5 shirasagi (the piped jacket; the track suit)"""
    c.dye("#f7f5f0")
    club = [(0.030, 0.0060, "#e8c45a"), (0.030, 0.0020, "#f7f0dc")]
    if n == 0:
        shirt(c)
        trousers(c, GREY_TROUSERS)
        tie(c, WINE, club[:1])
        tailored(c, NAVY, pockets="flap", pocket_trim="#a33a48")
        shirt_collar(c)
        tie_knot(c, WINE)
    elif n == 1:
        shirt(c)
        trousers(c, GREY_TROUSERS)
        tie(c, WINE, club[:1])
        knitted(c, "#efe4cb", band="#efe4cb", cable=True, tip=0.418)
        for d, col in ((0.0, WINE), (0.006, "#2b3c69")):
            c.dye(col, T.cover(c.Y - (BLOUSE + 0.012 + d), 0.0022, c.px))
        vee = poly(c.X, c.Y, [(0.0, 0.418), (0.080, 0.62), (-0.080, 0.62)])
        c.dye(WINE, T.cover(vee - 0.0062, 0.0020, c.px) * c.up(0.40))
        shirt_collar(c)
        tie_knot(c, WINE)
    elif n in (2, 3):
        shirt(c)
        trousers(c, "#262932")
        gakuran(c, "#2a2d38", open_=n == 3)
        if n == 3:
            c.dye("#2a2d38", c.between(0.245, 0.262) * 0)
    elif n == 4:
        trousers(c, "#35507c")
        gakuran(c, "#35507c", buttons=None, piping="#eef0ee")
    else:
        trousers(c, "#27406e", crease=False)
        for d in (-0.011, 0.011):
            c.dye("#f6f6f2", T.cover(c.A - c.half / 2 - d, 0.0042, c.px) * c.down(0.33))
        track(c, "#5a9fd0", "#27406e", "#f6f6f2", name="SHIRASAGI")


def tie_knot(c, col, top=0.515):
    kn = poly(c.X, c.Y, [(-0.019, top + 0.016), (0.019, top + 0.016), (0.011, top - 0.020), (-0.011, top - 0.020)])
    c.piece(kn, col, 1.2)


# ===================================================================== robes: a kimono's crossing, a hakama, a stole
def collar_way(c, sd, foot, top=0.62, wide=0.100):
    """one side of a kimono's collar: from beside the neck (`sd`: its side) down and across to `foot` (x, y)"""
    return curve([(sd * wide, top), (sd * wide * 0.86, 0.545), (sd * wide * 0.36, 0.468), foot], 8)


def crossing(c, cloth, collar, under=(), w=0.0135, foot=0.372, wide=0.100, m=None, inner=None):
    """a kimono's front: the left side over the right (their left), its collar band down both, the under-collars showing inside it; what's in the neck: the under-robe"""
    X, Y = c.X, c.Y
    right = collar_way(c, -1, (0.052, foot + 0.040), wide=wide)
    left = collar_way(c, 1, (-0.070, foot), wide=wide)
    neck = poly(X, Y, right[:14] + [(0.0, 0.452)] + left[:14][::-1])
    # (the left side lies over the right one's collar: its cloth put back over it)
    over_ = T.inside(poly(X, Y, left + [(-0.082, 0.30), (0.30, 0.30), (0.30, 0.66), (left[0][0], 0.66)]), c.px)
    cloth_ = c.img.copy()
    if inner is not None:
        c.dye(inner, T.inside(neck, c.px))
    # (the under-collars, each a strip inside the last)
    for way_, over in ((right, False), (left, True)):
        if over:
            c.img[:] = c.img * (1 - over_[..., None]) + cloth_ * over_[..., None]
        d = c.way(way_)
        side = -1 if way_ is right else 1
        # (which side of the band's way is in toward the neck)
        for k, col in enumerate(under):
            off = [(x - side * (w + 0.0055 + k * 0.0075), y + 0.004) for x, y in way_]
            c.dye(col, T.cover(c.way(off), 0.0048, c.px) * c.up(foot + 0.02))
        c.dim(np.clip(1 - np.maximum(d - w, 0) / 0.010, 0, 1) * (d > w), 0.26)
        c.dye(collar, T.cover(d, w, c.px))
        c.dim(T.cover(d - w, 0.0011, c.px), 0.34)
        c.lift(np.clip(1 - np.abs(d - w * 0.45) / (w * 0.4), 0, 1), 0.06)
    # (the upper side's edge on down from the collar's foot)
    c.dim(c.line([(-0.070, foot), (-0.082, 0.02)], 0.0013), 0.30)
    return neck


def pleated_front(c, col, top, k=1.0, foot=0.03):
    """a hakama: its pleats in front laid to the middle, wide ones behind; a crease of light down each"""
    m = c.down(top)
    c.dye(col, m)
    per = c.XS / 10
    d = np.mod(c.X / per + 1e-6, 1.0)
    deep = np.clip((top - c.Y) / 0.25, 0.3, 1.0) * m
    c.dim(np.exp(-d / 0.09) * deep, 0.42 * k)
    c.dim(np.exp(-(1 - d) / 0.03) * deep, 0.28 * k)
    c.lift(np.exp(-((d - 0.5) / 0.05) ** 2) * deep, 0.12 * k)
    for sd in (-1, 1):
        for x0, x1 in ((0.018, 0.034), (0.050, 0.092), (0.084, 0.150)):
            q = c.line([(sd * x0, top), (sd * x1, foot)], 0.0014)
            c.dim(q * m, 0.40 * k)
            c.dim(c.line([(sd * (x0 + 0.005), top), (sd * (x1 + 0.007), foot)], 0.004) * m, 0.14 * k)
    c.dim(T.cover(c.Y - (foot + 0.006), 0.0012, c.px) * m, 0.20)


def waistband(c, y0, y1, col, line=None, k=0.3):
    b = c.between(y0, y1)
    c.dye(col, b)
    c.dim(T.cover(c.Y - y0, 0.0018, c.px), k)
    c.dim(np.clip(1 - np.abs(c.Y - y0 + 0.006) / 0.006, 0, 1) * (c.Y < y0), k * 0.8)
    c.dim(T.cover(c.Y - y1, 0.0012, c.px), k * 0.8)
    if line is not None:
        c.dye(line, T.cover(c.Y - (y0 + y1) / 2, (y1 - y0) * 0.10, c.px))


#: the way a monk's stole lies (folkwear.sash): bearing, height
KESA = ((150, 0.470), (118, 0.530), (84, 0.548), (52, 0.525), (24, 0.462), (-4, 0.402), (-34, 0.366), (-70, 0.350), (-110, 0.352), (-150, 0.385), (-182, 0.425), (-210, 0.470))


def stole(c, col, line, half=0.062, patch=True):
    """a kesa: strips of cloth sewn side by side, a border round them, a ring in front where it's tied"""
    pts = curve([(math.radians(a) / (2 * math.pi) * c.XS, y) for a, y in KESA], 8)
    best, along = np.full(c.X.shape, 9.0, np.float32), np.zeros(c.X.shape, np.float32)
    run = 0.0
    for a, b in zip(pts, pts[1:]):
        for off in (0.0, c.XS):
            d, t = T.seg(c.X - off, c.Y, a, b)
            near = d < best
            best, along = np.where(near, d, best), np.where(near, run + t, along)
        run += math.hypot(b[0] - a[0], b[1] - a[1])
    # (which side of its middle)
    m = T.inside(best - half, c.px)
    c.dim(np.clip(1 - np.maximum(best - half, 0) / 0.012, 0, 1) * (best > half), 0.34)
    c.dye(col, m)
    if patch:
        for d in (0.020,):
            c.dye(line, T.cover(best - d, 0.0022, c.px) * m, 0.9)
        cells = np.abs(np.mod(along / 0.082, 1.0) - 0.5) * 0.082
        c.dye(line, T.cover(cells - 0.041, 0.0022, c.px) * m, 0.9)
    c.dye(line, T.cover(best - half + 0.0075, 0.0030, c.px) * m)
    c.dim(T.cover(best - half, 0.0014, c.px), 0.35)
    c.lift(np.clip(1 - np.abs(best - 0.040) / 0.012, 0, 1) * m, 0.06)
    return m


def scatter(c, m, draw, seed, cell, size, jitter=0.26, col=None):
    """a pattern's figures, one to a cell in a brick's order, each its own turn: `draw(x, y)` a figure's signed distance in its own frame"""
    rng = np.random.default_rng(seed)
    nx = max(1, round(c.XS / cell))
    cx = c.XS / nx
    row = np.floor(c.Y / cell).astype(int)
    xs = c.X + c.half + (row % 2) * cx * 0.5
    k = np.floor(xs / cx).astype(int) % nx
    jx, jy, turn = (rng.random((64, nx)) - 0.5) * jitter, (rng.random((64, nx)) - 0.5) * jitter, rng.random((64, nx)) * 6.283
    x = (np.mod(xs / cx, 1.0) - 0.5 - jx[row % 64, k]) * cx
    y = (np.mod(c.Y / cell, 1.0) - 0.5 - jy[row % 64, k]) * cell
    a = turn[row % 64, k]
    u, v = (x * np.cos(a) + y * np.sin(a)) / size, (-x * np.sin(a) + y * np.cos(a)) / size
    out = draw(u, v)
    for sd, colour in out if isinstance(out, list) else [(out, col)]:
        c.dye(colour, T.inside(sd * size, c.px) * m)


def blossom(u, v, petals=5):
    a, r = np.arctan2(v, u), np.hypot(u, v)
    return r - (0.62 + 0.34 * np.abs(np.cos(petals / 2 * a)))


# ===================================================================== the new kinds
def kidgirl(c, n):
    """0, 1 her school clothes: a white blouse, a skirt on two straps; 2 a denim pinafore over a striped top, 3 a hooded top with a rabbit on it"""
    X, Y, A = c.X, c.Y, c.A
    c.dye("#faf8f3")
    c.lining = "#faf8f3"
    if n < 2:
        shirt(c, "#faf8f3", collar=False)
        col, line = (("#2f4272", "#f3efe4"), ("#8e2f3c", "#ecd9ae"))[n]
        m = c.down(0.345) * c.up(SKIRT - 0.012)
        if n == 1:
            plaid(c, m, col, [(0.5, 0.36, "#561c2c", 0.40), (0.5, 0.06, line, 0.85), (0.05, 0.04, "#34507c", 0.7)], c.XS / 24)
            skirt(c, None, m)
        else:
            skirt(c, col, m)
        waistband(c, 0.330, 0.352, col, None, 0.34)
        # (its straps: up over the shoulders, crossed behind, a button at each foot in front)
        for sd in (-1, 1):
            d = c.way([(sd * 0.088, 0.335), (sd * 0.098, 0.470), (sd * 0.120, 0.62)])
            c.piece(d - 0.0150, col, 1.1, thread=line)
            d = c.way([(sd * 0.080, 0.335), (-sd * 0.125, 0.62)], c.B)
            c.piece(d - 0.0150, col, 1.1, thread=line)
        c.buttons([(-0.088, 0.354), (0.088, 0.354)], 0.0098, "#e9c25a")
        c.dye("#faf8f3", c.down(SKIRT - 0.012))
        c.dye(col, T.cover(Y - 0.052, 0.003, c.px))
        c.dim(c.down(SKIRT - 0.012), 0.18)
    elif n == 2:
        # (a striped top, long in the sleeve; a denim pinafore, its bib with a pocket, brass buttons)
        c.dye("#f39aae", (np.mod(Y / 0.034, 1.0) < 0.5).astype(np.float32))
        den, th = "#5d86b8", "#f2d9a0"
        m = c.down(0.345) * c.up(SKIRT - 0.012)
        skirt(c, den, m, 0.7)
        bib = np.minimum(T.box(X, Y, 0.0, 0.390, 0.108, 0.072, 0.014), T.box(c.B, Y, 0.0, 0.390, 0.092, 0.070, 0.014))
        c.piece(bib, den, 1.2, thread=th)
        waistband(c, 0.328, 0.350, den, None, 0.34)
        c.dye(th, T.cover(Y - 0.333, 0.0011, c.px), 0.7)
        for sd in (-1, 1):
            for q in (X, c.B):
                d = c.way([(sd * 0.086, 0.440), (sd * 0.108, 0.62)], q)
                c.piece(d - 0.0140, den, 1.1, thread=th)
        c.buttons([(-0.088, 0.448), (0.088, 0.448)], 0.0098, "#e2b04c")
        c.pocket(0.0, 0.392, 0.092, 0.056, den)
        c.dye(th, T.cover(T.box(X, Y, 0.0, 0.392, 0.046, 0.028, 0.006) + 0.005, 0.0011, c.px), 0.8)
        scatter(c, T.inside(T.box(X, Y, 0.0, 0.392, 0.020, 0.020, 0.0), c.px), lambda u, v: [(blossom(u, v), "#fff6e6"), (np.hypot(u, v) - 0.3, "#f0b93a")], 1, 0.60, 0.0165, 0.0)
        cx, cy = 0.0, 0.392
        fl = blossom((X - cx) / 0.0165, (Y - cy) / 0.0165) * 0.0165
        c.dye("#fff6e6", T.inside(fl, c.px))
        c.dye("#f0b93a", T.inside(np.hypot(X - cx, Y - cy) - 0.0055, c.px))
        c.dye("#f7d8df", c.down(SKIRT - 0.012))
        c.dim(c.down(SKIRT - 0.012), 0.12)
        c.lining = "#f39aae"
    else:
        # (a mint hooded top with a rabbit's face, over a cream skirt)
        skirt(c, "#e9dcc4", None, 0.6)
        top = c.up(BLOUSE)
        c.dye("#7cc4ae", top)
        c.dim((0.5 + 0.5 * np.cos(X / 0.012 * 2 * math.pi)) * c.between(BLOUSE, BLOUSE + 0.024), 0.20)
        c.dim(T.cover(Y - (BLOUSE + 0.024), 0.0013, c.px), 0.26)
        face = np.minimum(np.hypot(X / 1.12, Y - 0.402) - 0.040, np.minimum(np.hypot((X + 0.018) * 1.9, (Y - 0.462) * 0.72) - 0.024, np.hypot((X - 0.018) * 1.9, (Y - 0.462) * 0.72) - 0.024))
        c.piece(face, "#fdf8ef", 0.9)
        for sd in (-1, 1):
            c.dye("#f2a7b5", T.inside(np.hypot((X - sd * 0.018) * 1.9, (Y - 0.462) * 0.72) - 0.013, c.px))
            c.dye("#3a2c28", T.inside(np.hypot(X - sd * 0.0155, Y - 0.408) - 0.0046, c.px))
            c.dye("#f2a7b5", T.inside(np.hypot(X - sd * 0.027, Y - 0.394) - 0.0062, c.px), 0.8)
        c.dye("#c8606e", T.inside(np.hypot(X, (Y - 0.397) * 1.4) - 0.0040, c.px))
        for sd in (-1, 1):
            c.dye("#f7f2e6", c.line([(sd * 0.058, 0.540), (sd * 0.066, 0.462 + 0.012 * (sd > 0))], 0.0042))
        c.pocket(0.0, 0.312, 0.130, 0.052)
        c.dye("#f2efe6", c.down(SKIRT - 0.012))
        c.dim(c.down(SKIRT - 0.012), 0.16)
        c.lining = "#7cc4ae"


SCARLET, PAPER = "#d43a2c", "#fbf9f3"


def miko(c, n):
    """0 a white kosode and a scarlet hakama, 1 the chihaya over them (a thin white robe, pines and cranes in green), 2 a short plum coat to go home in"""
    X, Y, A = c.X, c.Y, c.A
    c.dye(PAPER)
    c.lining = PAPER
    c.sleeve = (PAPER, None)
    pleated_front(c, SCARLET, 0.372)
    if n == 0:
        crossing(c, PAPER, PAPER, (SCARLET,), foot=0.384, inner=PAPER)
    elif n == 1:
        crossing(c, PAPER, PAPER, (SCARLET,), foot=0.384, inner=PAPER)
    else:
        crossing(c, PAPER, PAPER, (SCARLET,), foot=0.384, inner=PAPER)
    waistband(c, 0.346, 0.374, SCARLET, None, 0.30)
    c.dye("#f7f3ea", c.between(0.374, 0.383))
    c.dim(T.cover(Y - 0.3835, 0.0012, c.px), 0.25)
    for y in (0.355, 0.364):
        c.dim(T.cover(Y - y, 0.0011, c.px), 0.22)
    if n in (1, 2):
        col = (PAPER, "#6a4a78")[n - 1]
        gap = 0.040 + 0.030 * np.clip((0.40 - Y) / 0.23, 0, 1) + 0.055 * np.clip((Y - 0.44) / 0.16, 0, 1)
        sd = np.maximum(gap - A, HAPPI - Y)
        m = T.inside(sd, c.px)
        c.dim(np.clip(1 - np.maximum(sd, 0) / 0.012, 0, 1) * (sd > 0), 0.36)
        c.dye(col, m)
        # (its front edges, a band)
        c.dye(("#f1ede2", "#7d5a8c")[n - 1], T.cover(A - gap - 0.0115, 0.0115, c.px) * m)
        c.dim(T.cover(A - gap - 0.023, 0.0012, c.px) * m, 0.24)
        c.dim(T.cover(Y - (HAPPI + 0.010), 0.0011, c.px) * m, 0.2)
        c.seam(np.abs(c.B), m, 0.2)
        if n == 1:
            green = "#3f8f6a"
            away = m * (A > gap + 0.03)

            def pine(u, v):
                # (a young pine's three fans of needles, a stem)
                a, r = np.arctan2(v, u), np.hypot(u, v)
                fan = np.where(np.abs(np.mod(a * 3 / math.pi + 0.5, 1.0) - 0.5) < 0.36, r - 0.95 * np.clip(np.cos((a - math.pi / 2) * 0.62), 0, 1), 0.4)
                return np.maximum(fan, 0.20 - r)
            scatter(c, away, lambda u, v: [(pine(u, v), green), (np.hypot(u, v + 0.05) - 0.14, "#d9a83c")], 5, 0.118, 0.026, 0.3)
        else:
            c.dye("#e9dcc0", c.line([(-0.052, 0.402), (0.0, 0.392), (0.052, 0.402)], 0.0040))
            for sd in (-1, 1):
                c.dye("#e9dcc0", c.line([(0.0, 0.392), (sd * 0.012, 0.340)], 0.0046))
            c.dye("#e9dcc0", T.inside(np.hypot(X, Y - 0.392) - 0.0088, c.px))
            fl = blossom(c.B / 0.026, (Y - 0.492) / 0.026) * 0.026
            c.dye("#e9dcc0", T.inside(np.abs(fl) - 0.0022, c.px), 0.9)
            c.dye("#e9dcc0", T.inside(np.hypot(c.B, Y - 0.492) - 0.005, c.px), 0.9)
            c.lining = "#f0e3cf"
            c.sleeve = (col, None)
    c.dim(c.down(0.022), 0.4)


NAVY_POLICE = "#2e3f70"


def police(c, n):
    """0 the winter uniform: a navy jacket, four silver buttons, a tie; 1 a light blue shirt under a stab vest"""
    X, Y, A = c.X, c.Y, c.A
    trousers(c, "#2b3a66", m=c.one)
    if n == 0:
        shirt(c, "#e9f0f7", m=c.up(0.33))
        tie(c, "#1f2b50", None, wide=0.024)
        tailored(c, NAVY_POLICE, hem=JACKET, tip=0.418, buttons=("#e4c05c", 0.0100), at=(0.388, 0.346, 0.302, 0.262), pockets=None, breast=False, vent=True)
        shirt_collar(c, "#e9f0f7")
        c.piece(poly(X, Y, [(-0.019, 0.531), (0.019, 0.531), (0.011, 0.495), (-0.011, 0.495)]), "#1f2b50", 1.2)
        for sd in (-1, 1):
            c.pocket(sd * 0.112, 0.402, 0.070, 0.050, NAVY_POLICE, flap=0.020, flap_col=NAVY_POLICE, button="#e4c05c")
            # (a shoulder loop, its button)
            sdf = T.box(X, Y, sd * 0.200, 0.545, 0.050, 0.012, 0.008)
            c.piece(sdf, NAVY_POLICE, 1.2)
        # (rank: three bars in gold on a dark patch)
        c.piece(T.box(X, Y, 0.112, 0.452, 0.030, 0.0100, 0.003), "#1b2546", 0.8)
        for k in (-1, 0, 1):
            c.dye("#e4c05c", T.inside(T.box(X, Y, 0.112 + k * 0.017, 0.452, 0.0044, 0.0066, 0.001), c.px))
        c.lining = NAVY_POLICE
    else:
        blue = "#a9cbea"
        shirt(c, blue, m=c.up(0.33), collar=False)
        c.dim(c.up(0.33) * 0, 0)
        vest = np.maximum(poly(X, Y, [(0.0, 0.452), (0.070, 0.62), (-0.070, 0.62)]) * -1, BLOUSE - Y)
        # (cut away under the arms)
        arm = poly(A, Y, curve([(c.half / 2 - 0.108, 0.62), (c.half / 2 - 0.080, 0.470), (c.half / 2, 0.408), (c.half / 2 + 0.080, 0.470), (c.half / 2 + 0.108, 0.62)], 6))
        vest = np.maximum(vest, -arm)
        c.piece(vest, "#26335a", 1.4)
        c.lift(T.inside(vest, c.px) * np.clip((Y - 0.40) / 0.2, 0, 1), 0.04)
        c.dye("#6d7fae", T.cover(vest + 0.0052, 0.0015, c.px), 0.6)
        T.zipper(c.img, X, Y, c.px, 0.0, BLOUSE, 0.450, "#8a96b4", tape=T.col3("#1f2b4c"), w=0.0055)
        for sd in (-1, 1):
            c.pocket(sd * 0.098, 0.330, 0.086, 0.070, "#2c3b68", flap=0.026, flap_col="#2c3b68", button="#8a96b4")
        c.dye("#eef2f4", c.between(0.292, 0.300) * T.inside(vest, c.px) * (np.abs(A - 0.098) > 0.046), 0.85)
        c.write("POLICE", -0.080, 0.424, 0.024, "#f3f5f4", 0.19, 0.22)
        c.write("POLICE", 0.0, 0.440, 0.058, "#f3f5f4", 0.19, 0.2, X=c.B)
        c.dye("#eef2f4", c.between(0.355, 0.366) * T.inside(vest, c.px) * (np.abs(c.B) < 0.20), 0.85)
        shirt_collar(c, blue)
        c.sleeve = (blue, None)
        c.piece(poly(X, Y, [(-0.019, 0.531), (0.019, 0.531), (0.011, 0.495), (-0.011, 0.495)]), "#1f2b50", 1.2)
        c.dye("#1f2b50", T.inside(poly(X, Y, [(-0.011, 0.497), (0.011, 0.497), (0.013, 0.452), (-0.013, 0.452)]), c.px))
        c.lining = blue


def postman(c, n):
    """0 navy piped in red, 1 green (綠衣使者)"""
    X, Y, A = c.X, c.Y, c.A
    col, dark, line = (("#33508c", "#263a68", "#d3473c"), ("#3d8f5c", "#2f6e49", "#f0e2b0"))[n]
    trousers(c, dark, m=c.one)
    c.dye(line, T.cover(A - c.half / 2, 0.0045, c.px) * c.down(0.33))
    m = c.up(BLOUSE)
    c.dye(col, m)
    # (a yoke over the shoulders, piped)
    yoke = 0.462 + 0.028 * np.clip(1 - np.minimum(A, np.abs(c.B)) / 0.10, 0, 1) - Y
    c.dye(dark, T.inside(yoke, c.px))
    c.dye(line, T.cover(yoke, 0.0032, c.px))
    c.dim(np.clip(1 - np.abs(yoke - 0.007) / 0.005, 0, 1) * m, 0.16)
    c.dim((0.5 + 0.5 * np.cos(X / 0.012 * 2 * math.pi)) * c.between(BLOUSE, BLOUSE + 0.024), 0.22)
    c.dye(line, T.cover(Y - (BLOUSE + 0.028), 0.0028, c.px))
    T.zipper(c.img, X, Y, c.px, 0.0, BLOUSE, 0.522, "#e6e2d6", tape=T.col3(dark) * 0.9, w=0.0060)
    for sd in (-1, 1):
        c.pocket(sd * 0.112, 0.386, 0.078, 0.058, col, flap=0.022, flap_col=col, button="#e6c25a")
    # (its emblem: an envelope on his heart)
    c.piece(T.box(X, Y, 0.112, 0.440, 0.0230, 0.0150, 0.002), "#fbf7ec", 0.8)
    c.dye(line if n == 0 else "#3d8f5c", c.line([(0.090, 0.453), (0.112, 0.437), (0.134, 0.453)], 0.0022))
    # (a band that shines in a van's lights, round the chest and the back)
    c.dye("#dfe5e4", c.between(0.336, 0.350) * m)
    c.dim(T.cover(np.abs(Y - 0.343) - 0.007, 0.0010, c.px) * m, 0.25)
    c.dye(dark, c.up(0.527))
    c.dye(line, T.cover(Y - 0.586, 0.0040, c.px))
    c.lining = dark


def fireman(c, n):
    """0 the town's fire corps' happi: indigo, its collar red with their name down it, the character for 'put out' on the back; 1 the rescue squad's orange"""
    X, Y, A = c.X, c.Y, c.A
    if n == 0:
        trousers(c, "#2c3657", m=c.one, crease=False)
        # (under it a dark bib, a white belly band)
        c.dye("#313c60", c.up(0.33))
        c.dye("#f4f0e4", c.between(0.262, 0.340))
        for y in (0.281, 0.301, 0.321):
            c.dim(T.cover(Y - y, 0.0012, c.px) * (A < 0.12), 0.22)
        gap = 0.026 + 0.040 * np.clip((0.40 - Y) / 0.23, 0, 1) + 0.060 * np.clip((Y - 0.42) / 0.16, 0, 1)
        sd = np.maximum(gap - A, HAPPI - Y)
        m = T.inside(sd, c.px)
        c.dim(np.clip(1 - np.maximum(sd, 0) / 0.012, 0, 1) * (sd > 0), 0.4)
        ind = "#33508f"
        c.dye(ind, m)
        # (waves dyed along its hem and the sleeves' ends)
        for k, (y0, col) in enumerate(((0.238, "#f4f1e6"), (0.226, ind), (0.214, "#f4f1e6"), (0.202, ind), (0.190, "#8fb0dc"))):
            per = c.XS / 12
            w = y0 + 0.0150 * np.abs(np.sin((X / per + (k % 2) * 0.5) * math.pi)) ** 0.8
            c.dye(col, np.clip((w - Y) / c.px + 0.5, 0, 1) * m)
        # (its collar, red, their name down both sides in white)
        band = T.cover(A - gap - 0.0190, 0.0190, c.px) * m * c.up(0.250)
        c.dye("#c8372c", band)
        c.dim(T.cover(A - gap - 0.038, 0.0013, c.px) * m * c.up(0.250), 0.34)
        for sd_ in (-1, 1):
            for i, ch in enumerate("消防団"):
                y = 0.452 - i * 0.052
                g_ = 0.026 + 0.060 * max(0.0, (y - 0.42) / 0.16)
                c.write(ch, sd_ * (g_ + 0.0190), y, 0.030, "#fbf7ec", 0.105)
        # (on his back: a white round, the character in it)
        r = np.hypot(c.B, Y - 0.420)
        c.dye("#f7f3e8", T.inside(r - 0.082, c.px))
        c.dye(ind, T.cover(r - 0.0735, 0.0026, c.px))
        c.write("消", 0.0, 0.420, 0.098, ind, 0.125, X=c.B)
        c.lining = "#27406f"
        c.sleeve = (ind, "#f4f1e6")
    else:
        org, dk = "#ee7f33", "#2b3352"
        trousers(c, org, m=c.one, crease=False)
        c.dye(org, c.up(0.33))
        c.dye(dk, T.inside(0.488 - 0.030 * np.clip((np.minimum(A, np.abs(c.B)) - 0.08) / 0.15, 0, 1) - Y, c.px))
        for y in (0.142, 0.398):
            c.dye("#f0f2ea", c.between(y, y + 0.022))
            c.dye("#e9d84a", np.maximum(c.between(y - 0.007, y), c.between(y + 0.022, y + 0.029)))
        T.zipper(c.img, X, Y, c.px, 0.0, 0.335, 0.525, "#d9dce0", tape=T.col3(dk), w=0.0062)
        for sd_ in (-1, 1):
            c.pocket(sd_ * 0.108, 0.452, 0.066, 0.036, org, flap=0.016, flap_col=org)
            c.pocket(sd_ * 0.170, 0.226, 0.080, 0.062, org, flap=0.022, flap_col=org)
        c.write("RESCUE", 0.0, 0.452, 0.047, "#fbf7ec", 0.19, 0.2, X=c.B)
        waistband(c, 0.306, 0.338, "#33363f", None, 0.4)
        c.piece(T.box(X, Y, 0.0, 0.322, 0.024, 0.0185, 0.003), "#d5dbe2", 1.0)
        c.dye(dk, c.up(0.527))
        c.lining = org


def monk(c, n):
    """0 a black robe and a stole of old gold, 1 indigo working clothes (作務衣), 2 a brown robe and a wine stole"""
    X, Y, A = c.X, c.Y, c.A
    if n == 1:
        ind = "#4a5f8c"
        c.dye(ind)
        trousers(c, ind, m=c.down(0.30), crease=False)
        c.dim(np.clip(1 - np.abs(Y - 0.045) / 0.004, 0, 1), 0.2)
        crossing(c, ind, "#3e5178", ("#f4f1e8",), foot=0.318, inner="#f4f1e8")
        c.dim(np.clip(1 - np.abs(Y - 0.255) / 0.010, 0, 1) * (Y < 0.258), 0.4)
        # (slubs in the hemp, its ties at the side, a pocket)
        rng = np.random.default_rng(4)
        for _ in range(170):
            x0, y0, L = rng.uniform(-c.half, c.half), rng.uniform(0.03, 0.56), rng.uniform(0.015, 0.05)
            c.lift(T.cover(Y - y0, 0.0009, c.px) * T.cover(X - x0, L, 0.012), 0.10)
        for sd in (-1, 1):
            c.dye("#3e5178", c.line([(-0.088, 0.330), (-0.088 + sd * 0.020, 0.300)], 0.0040))
        c.dye("#3e5178", T.inside(np.hypot(X + 0.088, Y - 0.332) - 0.0075, c.px))
        c.pocket(0.120, 0.318, 0.070, 0.056)
        c.lining = "#3e5178"
        return
    robe, trim, st, ln = (("#38353d", "#2b2930", "#b98a3c", "#f0d68c"), ("#7d5236", "#6a4329", "#8c2c3e", "#e9c46a"))[n // 2]
    c.dye(robe)
    pleated_front(c, robe, 0.340, 0.9)
    crossing(c, robe, trim, ("#f7f4ec", "#f7f4ec"), foot=0.372, inner="#f7f4ec")
    waistband(c, 0.330, 0.352, trim, None, 0.34)
    stole(c, st, ln)
    # (the ring it's fastened by)
    d = np.hypot(X - 0.062, Y - 0.448)
    c.dye("#f2ead6", T.cover(d - 0.0185, 0.0055, c.px))
    c.dim(T.cover(d - 0.0250, 0.0014, c.px), 0.35)
    c.lining = "#f1ece0" if n == 2 else "#5b5660"
    c.sleeve = (robe, None)


def cabin(c, n):
    """0 a navy suit edged in gold, 1 a plum one edged in grey"""
    X, Y, A = c.X, c.Y, c.A
    col, edge = (("#30426f", "#e4bd58"), ("#8f345c", "#d9dee4"))[n]
    c.dye("#faf8f4")
    c.dye(col, c.down(0.34) * c.up(0.098))
    c.dim(np.clip(1 - np.abs(np.abs(c.B)) / 0.004, 0, 1) * c.between(0.098, 0.18), 0.4)
    # (sheer tights, dark at the foot)
    c.dye("#6a4b46", c.down(0.098))
    c.dye("#1f1d26", c.down(0.024))
    tailored(c, col, hem=BLOUSE, tip=0.412, trim=edge, buttons=(edge, 0.0092), at=(0.376, 0.332, 0.290), pockets="flap", breast=False, vent=False, spread=0.096)
    c.dye(edge, T.cover(Y - (BLOUSE + 0.010), 0.0022, c.px))
    c.dye(edge, T.cover(Y - 0.112, 0.0020, c.px) * c.down(0.2))
    c.lining = col


def florist(c, n):
    """0 a striped top and a green apron, 1 a mustard jumper and a denim one"""
    X, Y, A = c.X, c.Y, c.A
    if n == 0:
        c.dye("#f8f5ec")
        c.dye("#3d5a8c", (np.mod(Y / 0.030, 1.0) < 0.36).astype(np.float32) * c.up(0.30))
        c.lining = "#f8f5ec"
        ap, th, pk = "#4f9166", "#e9f0dc", "#427d57"
    else:
        c.dye("#dba63c")
        ribs = 0.5 + 0.5 * np.cos(X / 0.0155 * 2 * math.pi)
        c.dim(ribs, 0.13)
        c.lining = "#dba63c"
        ap, th, pk = "#5f83b2", "#f0d9a4", "#54759f"
    trousers(c, ("#c9b48f", "#6f5a4c")[n], top=0.30, crease=False)
    # (round the neck)
    c.dim(T.cover(Y - 0.560, 0.0016, c.px), 0.3)
    # (the apron: its bib, its skirt round to the sides, two straps up and crossed behind)
    for sd in (-1, 1):
        c.piece(c.way([(sd * 0.078, 0.475), (sd * 0.104, 0.62)]) - 0.0110, ap, 1.1)
        c.piece(c.way([(sd * 0.115, 0.350), (-sd * 0.115, 0.62)], c.B) - 0.0110, ap, 1.1)
    bib = np.minimum(poly(X, Y, [(-0.102, 0.490), (0.102, 0.490), (0.118, 0.350), (-0.118, 0.350)]), np.maximum(A - 0.262, np.maximum(Y - 0.355, 0.094 - Y)))
    c.piece(bib, ap, 1.4, thread=th)
    c.dye(ap, T.cover(Y - 0.345, 0.0110, c.px) * (A > 0.255))
    c.dim(T.cover(np.abs(Y - 0.345) - 0.011, 0.0012, c.px) * (A > 0.255), 0.35)
    # (folds from the waist)
    m = T.inside(bib, c.px) * c.down(0.335)
    for x in (-0.17, -0.10, 0.10, 0.17):
        c.dim(np.exp(-((X - x * (1 + (0.335 - Y) * 0.9)) / 0.006) ** 2) * m, 0.20)
        c.lift(np.exp(-((X - (x + 0.016) * (1 + (0.335 - Y) * 0.9)) / 0.008) ** 2) * m, 0.08)
    # (a pocket, scissors and a pencil standing in it; a flower sewn on the bib)
    c.dye("#c9ced4", c.line([(-0.028, 0.330), (-0.020, 0.268)], 0.0044))
    for sd in (-1, 1):
        c.dye("#d8574a", T.cover(np.hypot(X + 0.029 - sd * 0.0085, Y - 0.338) - 0.0080, 0.0030, c.px))
    c.dye("#eebf45", c.line([(0.030, 0.345), (0.030, 0.270)], 0.0038))
    c.pocket(0.0, 0.262, 0.150, 0.078, pk)
    c.dye(th, T.cover(T.box(X, Y, 0.0, 0.262, 0.075, 0.039, 0.006) + 0.005, 0.0011, c.px), 0.8)
    c.dye(th, T.cover(X, 0.0011, c.px) * c.between(0.224, 0.300), 0.7)
    for (x, y, s, col) in ((0.0, 0.432, 0.0190, "#fff6e8"),):
        fl = blossom((X - x) / s, (Y - y) / s) * s
        c.dye(col, T.inside(fl, c.px))
        c.dye("#e9a63a", T.inside(np.hypot(X - x, Y - y) - s * 0.32, c.px))
    for sd in (-1, 1):
        c.dye("#2f6b48" if n else "#e9f0dc", T.inside(np.hypot((X - sd * 0.034) * 0.62, (Y - 0.418 - 0.1 * sd * (X - sd * 0.034)) * 1.7) - 0.0098, c.px))


def slugger(c, n):
    """a sandlot nine's: 0 the Tanukis, white pinstriped in wine; 1 the Kappas, grey and green"""
    X, Y, A = c.X, c.Y, c.A
    col, main, name, no, sub_ = (("#faf7ef", "#8c2b3c", "TANUKIS", "8", "#f0c65a"), ("#c9d3cf", "#2f7351", "KAPPAS", "24", "#f0c93e"))[n]
    c.dye(col)
    trousers(c, col, top=0.30, crease=False)
    if n == 0:
        d = (np.mod(X / 0.0369 + 0.5, 1.0) - 0.5) * 0.0369
        c.dye(main, T.cover(d, 0.0011, c.px), 0.75)
    c.dye(main, T.cover(A - c.half / 2, 0.0048, c.px) * c.down(0.30))
    # (his shirt out over his belt, its front piped; long socks)
    c.dim(np.clip(1 - np.abs(Y - 0.262) / 0.010, 0, 1) * (Y < BLOUSE), 0.34)
    for x in (-0.0115, 0.0115):
        c.dye(main, T.cover(X - x, 0.0021, c.px) * c.up(BLOUSE))
    c.buttons([(0.0, y) for y in (0.288, 0.325, 0.470, 0.505)], 0.0056, "#f7f4ea")
    c.dye(main, T.cover(Y - 0.545, 0.0070, c.px))
    v = poly(X, Y, [(0.0, 0.505), (0.052, 0.62), (-0.052, 0.62)])
    c.dye(main, T.inside(v, c.px))
    c.dye(main, T.cover(v - 0.0040, 0.0040, c.px))
    c.write(name, 0.0, 0.408, 0.056 if n == 0 else 0.060, main, 0.20, 0.18, outline=sub_)
    c.dye(main, c.line([(-0.150, 0.366), (0.150, 0.366)], 0.0035))
    c.write(no, 0.0, 0.415, 0.135, main, 0.17, 0.16, X=c.B, outline=sub_)
    c.dye(main, c.down(0.075))
    c.dye(col, c.between(0.046, 0.053))
    c.dye(col, c.between(0.030, 0.037))
    # (a dark undershirt in the sleeves)
    c.lining = main


def wrestler(c, n):
    """a sumo wrestler's cotton yukata: 0 white with great blue waves, 1 deep blue with white fans"""
    X, Y, A = c.X, c.Y, c.A
    ground, fig, belt = (("#f7f4ea", "#3f68ad", "#2b3355"), ("#34508e", "#f4f1e6", "#c2493c"))[n]
    c.dye(ground)
    if n == 0:
        # (seigaiha: scales of rings)
        per = c.XS / 12
        for row in range(13, -1, -1):
            y0 = row * per * 0.42 - 0.02
            d = (np.mod(X / per + (row % 2) * 0.5, 1.0) - 0.5) * per
            r = np.hypot(d, Y - y0)
            on_ = (r < per * 0.5) & (Y >= y0)
            m = on_.astype(np.float32)
            c.dye(ground, m)
            for k in (0.46, 0.32, 0.18):
                c.dye(fig, T.cover(r - per * k, per * 0.035, c.px) * m)
    else:
        def fan(u, v):
            a, r = np.arctan2(u, v + 0.6), np.hypot(u, v + 0.6)
            blade = np.maximum(np.maximum(np.abs(a) - 0.75, r - 1.35), 0.42 - r)
            return [(blade, fig), (np.maximum(np.maximum(np.abs(a) - 0.75, np.abs(r - 0.92) - 0.06), -1), ground)]
        scatter(c, c.one, fan, 7, 0.150, 0.040, 0.2)
    crossing(c, ground, ground, (), w=0.0150, foot=0.330, inner="#e9c3a0")
    waistband(c, 0.262, 0.322, belt, ("#f0d68c", "#f0d68c")[n], 0.36)
    c.dim((np.mod((X * 2 + Y) / 0.006, 1.0) < 0.4) * c.between(0.262, 0.322), 0.08)
    c.lining = ground


# ===================================================================== trades that were here already, dressed other ways (their pictures 0..3 are folk.py's own)
def belt(c, y, col="#3b2c25", buckle="#d8b45c", w=0.0105):
    waistband(c, y - w, y + w, col, None, 0.4)
    c.piece(T.box(c.X, c.Y, 0.0, y, 0.0185, w + 0.0022, 0.003), buckle, 0.9)
    c.dye(col, T.inside(T.box(c.X, c.Y, 0.0, y, 0.0115, w - 0.0040, 0.002), c.px))


def jeans(c, col="#4c6da0", thread="#dba95f", top=0.33):
    trousers(c, col, top=top, crease=False)
    m = c.down(top)
    for d in (-0.005, 0.005):
        c.dye(thread, T.cover(c.A - c.half / 2 - d, 0.0010, c.px) * m, 0.7)
    for sd in (-1, 1):
        c.dye(thread, c.line(curve([(sd * 0.070, top - 0.012), (sd * 0.095, top - 0.045), (sd * 0.165, top - 0.055)], 6), 0.0011) * m, 0.8)
    c.dye(thread, c.line(curve([(0.020, top - 0.012), (0.020, top - 0.070), (0.002, top - 0.092)], 6), 0.0011) * m, 0.8)
    # (worn pale down the thighs)
    for sd in (-1, 1):
        c.lift(np.exp(-((c.X - sd * 0.125) / 0.060) ** 2 - ((c.Y - 0.175) / 0.085) ** 2) * m, 0.16)
    c.dye(thread, T.cover(c.Y - 0.036, 0.0010, c.px) * m, 0.6)


def salaryman(c, n):
    """4 his sleeves rolled, his tie pulled loose, the office's pass still round his neck; 5 a brown tweed three-piece, a watch chain; 6 a winter coat over the suit"""
    X, Y, A = c.X, c.Y, c.A
    if n == 4:
        cloth = "#f6f8fb"
        shirt(c, cloth, collar=False)
        trousers(c, "#59627a", top=0.322)
        belt(c, 0.321)
        for x in (-0.20, -0.12, 0.11, 0.19):
            c.dim(np.exp(-((X - x * (1 + (Y - 0.33) * 0.8)) / 0.007) ** 2) * c.between(0.332, 0.40), 0.14)
        # (his collar undone, the vest under it)
        v = poly(X, Y, [(0.0, 0.482), (0.046, 0.62), (-0.046, 0.62)])
        c.dye("#e6e9ee", T.inside(v, c.px))
        c.dim(np.clip(1 + v / 0.010, 0, 1) * T.inside(v, c.px), 0.30)
        c.pocket(-0.112, 0.430, 0.062, 0.058)
        for x, col in ((-0.122, "#2c4f8f"), (-0.108, "#b8362e")):
            c.dye(col, c.line([(x, 0.448), (x, 0.470)], 0.0030))
        tie(c, "#3f69a6", [(0.030, 0.0065, "#e9d9a8")], top=0.482, foot=0.340)
        for sd in (-1, 1):
            sdf = poly(sd * X, Y, [(0.024, 0.530), (0.086, 0.474), (0.128, 0.545), (0.110, 0.62), (0.036, 0.62)])
            c.piece(sdf, cloth, 1.2)
            c.dim(T.cover(sdf + 0.0062, 0.0009, c.px), 0.16)
        c.sleeve = (cloth, "#dfe5ee")
        c.lining = "#e4e9f0"
    elif n == 5:
        tw, dk = "#9a7853", "#5c4030"
        shirt(c, "#f5efe2")
        trousers(c, tw)
        tie(c, "#2f6b57", [(0.026, 0.0050, "#e8d6a4")])
        # (his waistcoat, buttoned; its two points; a watch chain across to its pocket)
        vv = poly(X, Y, [(0.0, 0.424), (0.074, 0.62), (-0.074, 0.62)])
        vm = T.inside(np.maximum(-vv, 0.284 + 0.35 * np.abs(A - 0.030) - Y), c.px) * (A < 0.25)
        c.dim(np.clip(1 - np.abs(vv) / 0.008, 0, 1) * (vv < 0), 0.3)
        c.dye(dk, vm)
        c.dim(T.cover(X - 0.010, 0.0012, c.px) * vm, 0.35)
        c.buttons([(0.0, y) for y in (0.406, 0.378, 0.350, 0.322)], 0.0068, "#e0bb5e")
        c.dye("#f0cb62", c.line(curve([(0.004, 0.364), (0.018, 0.345), (0.040, 0.340), (0.060, 0.352)], 6), 0.0027))
        # (his jacket open over it)
        edge = curve([(0.074, JACKET - 0.01), (0.058, 0.300), (0.054, 0.350), (0.074, 0.440), (0.100, 0.620)], 6)
        o = np.minimum(poly(X, Y, edge + [(0.0, 0.62), (0.0, JACKET - 0.01)]), poly(-X, Y, edge + [(0.0, 0.62), (0.0, JACKET - 0.01)]))
        m = T.inside(np.maximum(-o, JACKET - Y), c.px)
        c.dim(np.clip(1 + o / 0.014, 0, 1) * T.inside(o, c.px), 0.36)
        c.dye(tw, m)
        for sd in (-1, 1):
            x = sd * X
            col_ = poly(x, Y, [(0.098, 0.502), (0.140, 0.522), (0.150, 0.62), (0.096, 0.62)])
            lap = poly(x, Y, curve([(0.054, 0.338), (0.088, 0.392), (0.146, 0.486)], 5) + [(0.112, 0.500), (0.100, 0.62), (0.092, 0.560), (0.072, 0.435)])
            for sdf in (col_, lap):
                c.piece(sdf, "#8b6942", 1.5)
        for sd in (-1, 1):
            c.pocket(sd * 0.166, 0.290, 0.082, 0.052, tw)
        T.herringbone(c.img, X, Y, c.px, m, k=0.20, every=0.0075, band=0.026)
        T.herringbone(c.img, X, Y, c.px, c.down(JACKET), k=0.20, every=0.0075, band=0.026)
        c.seam(np.abs(c.B), m, 0.30)
        c.dim(np.clip(1 - np.abs(c.B - 0.006) / 0.007, 0, 1) * (c.B > 0) * c.between(JACKET, JACKET + 0.052), 0.45)
        c.piece(poly(X, Y, [(0.118, 0.415), (0.166, 0.415), (0.160, 0.436), (0.148, 0.425), (0.136, 0.440), (0.126, 0.425)]), "#cf4a3d", 0.8)
        shirt_collar(c, "#f5efe2")
        tie_knot(c, "#2f6b57")
        c.lining = dk
    else:
        coat = "#4a5266"
        shirt(c)
        tie(c, "#8f2f3a", [(0.030, 0.0060, "#e8d9b0")])
        trousers(c, "#2d3240", m=c.one)
        shirt(c, m=c.up(0.40))
        tie(c, "#8f2f3a", [(0.030, 0.0060, "#e8d9b0")])
        tailored(c, coat, hem=COAT, tip=0.402, spread=0.130, lapel="#414859", collar="#363c4b", buttons=("#23262f", 0.0118), at=(0.374, 0.318, 0.262, 0.206), pockets=None)
        for sd in (-1, 1):
            c.piece(c.way([(sd * 0.128, 0.290), (sd * 0.158, 0.232)]) - 0.0085, "#414859", 1.2)
        shirt_collar(c)
        tie_knot(c, "#8f2f3a")
        c.lining = "#363c4b"


def office_lady(c, n):
    """4 a cream trouser suit, a bow at her neck; 5 a rose cardigan, a pleated skirt, the office's pass; 6 a belted trench coat"""
    X, Y, A = c.X, c.Y, c.A
    if n == 4:
        c.dye("#fbf8f2")
        suit = "#ecd9bd"
        trousers(c, suit)
        for sd in (-1, 1):
            c.dim(np.exp(-((X - sd * 0.030) / 0.005) ** 2) * c.up(0.38), 0.10)
        tailored(c, suit, tip=0.336, spread=0.116, lapel="#f3e4cc", buttons=("#c9963f", 0.0110), at=(0.312,), pockets="flap", breast=False)
        c.lining = "#d8c19f"
    elif n == 5:
        c.dye("#fdfaf5")
        skirt(c, "#6f9484")
        rose = "#eb9fab"
        knitted(c, rose, hem=BLOUSE, tip=0.338, neck=0.076, buttons="#fdf6ea")
        inner = poly(X, Y, [(0.0, 0.338), (0.076, 0.62), (-0.076, 0.62)])
        c.dye("#fdfaf5", T.inside(inner, c.px))
        c.dim(np.clip(1 + inner / 0.012, 0, 1) * T.inside(inner, c.px), 0.22)
        c.dim(T.cover(X, 0.0011, c.px) * T.inside(inner, c.px), 0.22)
        # (a row of little flowers knitted round it over the ribs)
        per = c.XS / 24
        d = (np.mod(X / per, 1.0) - 0.5) * per
        c.dye("#fdf3e4", T.inside(blossom(d / 0.0100, (Y - 0.318) / 0.0100) * 0.0100, c.px) * c.between(0.300, 0.340) * (A > 0.03))
        c.dye("#f0bd4c", T.inside(np.hypot(d, Y - 0.318) - 0.0032, c.px) * (A > 0.03))
        for sd in (-1, 1):
            c.piece(poly(sd * X, Y, curve([(0.002, 0.528), (0.040, 0.478), (0.092, 0.500), (0.112, 0.560)], 6) + [(0.10, 0.62), (0.0, 0.62)]), "#fdfaf5", 1.1)
        legs(c, "#5a4742")
        c.lining = "#d98a97"
    else:
        coat, dk = "#d6b27c", "#b98e55"
        c.dye("#4a3a38")
        shirt(c, "#fbf8f2", m=c.up(0.42), collar=False)
        tailored(c, coat, hem=COAT, tip=0.420, spread=0.134, lapel="#dfbf8d", collar=dk, buttons=("#5b4028", 0.0108), at=(0.392, 0.344, 0.250, 0.194), pockets=None, double=True, breast=False)
        # (a storm flap over one shoulder and across the back, straps on the shoulders)
        yoke = np.maximum(0.470 - 0.05 * np.clip((np.abs(c.B) - 0.05) / 0.2, 0, 1) - Y, np.abs(c.B) - 0.30)
        c.piece(yoke, None, 1.3)
        c.dim(T.cover(yoke, 0.0013, c.px), 0.3)
        for sd in (-1, 1):
            c.piece(c.way([(sd * 0.132, 0.236), (sd * 0.160, 0.182)]) - 0.0090, None, 1.2)
            c.dim(T.cover(c.way([(sd * 0.132, 0.236), (sd * 0.160, 0.182)]) - 0.0090, 0.0012, c.px), 0.3)
        waistband(c, 0.286, 0.314, dk, None, 0.42)
        c.piece(T.box(X, Y, 0.0, 0.300, 0.0230, 0.0185, 0.004), "#6b4a2c", 1.0)
        c.dye(dk, T.inside(T.box(X, Y, 0.0, 0.300, 0.0140, 0.0100, 0.003), c.px))
        c.dye("#6b4a2c", T.inside(T.box(X, Y, 0.004, 0.300, 0.0022, 0.0100, 0.0), c.px))
        c.piece(poly(X, Y, [(0.040, 0.292), (0.054, 0.292), (0.064, 0.222), (0.046, 0.222)]), dk, 1.0)
        c.lining = "#7d5a38"


def student(c, n):
    """4 a varsity jacket, its sleeves cream, on jeans; 5 a hooded top with a rice ball's face on it, a hood behind"""
    X, Y, A = c.X, c.Y, c.A
    if n == 4:
        body, cream = "#31508f", "#f3e8d0"
        c.dye("#fbfaf6")
        jeans(c)
        gap = 0.028 + 0.050 * np.clip((Y - 0.42) / 0.18, 0, 1)
        sd = np.maximum(gap - A, BLOUSE - Y)
        m = T.inside(sd, c.px)
        c.dim(np.clip(1 - np.maximum(sd, 0) / 0.012, 0, 1) * (sd > 0), 0.34)
        c.dye(body, m)
        # (its ribs: at the hem, up the neck, two cream lines in them)
        rib = c.between(BLOUSE, BLOUSE + 0.034) * m
        c.dim((0.5 + 0.5 * np.cos(X / 0.0125 * 2 * math.pi)) * rib, 0.24)
        for y in (0.0105, 0.0215):
            c.dye(cream, T.cover(Y - (BLOUSE + y), 0.0034, c.px) * m)
        c.dim(T.cover(Y - (BLOUSE + 0.034), 0.0013, c.px) * m, 0.3)
        c.dye(cream, T.cover(np.abs(A - gap - 0.013) - 0.0, 0.0030, c.px) * m * c.up(0.44))
        c.dim(T.cover(A - gap - 0.024, 0.0013, c.px) * m, 0.3)
        c.buttons([(0.040 + 0.0, y) for y in (0.318, 0.352, 0.386, 0.420)], 0.0074, cream)
        # (the seam of its cream sleeves on the shoulder; a letter on his heart, the year on his back)
        c.write("N", 0.128, 0.420, 0.074, cream, 0.24, 0.2, outline="#e2ae3e")
        c.write("26", 0.0, 0.430, 0.128, cream, 0.19, 0.18, X=c.B, outline="#e2ae3e")
        for sd_ in (-1, 1):
            c.dye(cream, c.line([(sd_ * 0.120, 0.352), (sd_ * 0.158, 0.310)], 0.0042))
        c.dim(T.cover(Y - 0.545, 0.0016, c.px) * (1 - m), 0.2)
        c.sleeve = (cream, body)
        c.lining = cream
    else:
        col = "#b39fdb"
        trousers(c, "#cdb78c", crease=False)
        top = c.up(BLOUSE)
        c.dye(col, top)
        c.dim((0.5 + 0.5 * np.cos(X / 0.0125 * 2 * math.pi)) * c.between(BLOUSE, BLOUSE + 0.026), 0.24)
        c.dim(T.cover(Y - (BLOUSE + 0.026), 0.0013, c.px), 0.28)
        # (the neck's crossing; its strings)
        for sd in (-1, 1):
            c.dim(c.line([(0.0, 0.512), (sd * 0.070, 0.580)], 0.0018), 0.36)
            c.dye("#f7f2ea", c.line([(sd * 0.030, 0.536), (sd * 0.040, 0.468 + 0.010 * (sd > 0))], 0.0044))
            c.dye("#f7f2ea", T.inside(np.hypot(X - sd * 0.030, Y - 0.538) - 0.0070, c.px))
        # (a rice ball: its nori, its face)
        def tri(k):
            return poly(X, Y, curve([(0.0, 0.468 + k), (0.030 + k, 0.436), (0.062 + k, 0.376), (0.046 + k, 0.350 - k), (0.0, 0.346 - k), (-0.046 - k, 0.350 - k), (-0.062 - k, 0.376), (-0.030 - k, 0.436), (0.0, 0.468 + k)], 6))
        c.piece(tri(0.0), "#fdfbf5", 1.0)
        c.dye("#2c3a33", T.inside(np.maximum(tri(0.0), T.box(X, Y, 0.0, 0.350, 0.026, 0.024, 0.004)), c.px))
        for sd in (-1, 1):
            c.dye("#3a2c28", T.inside(np.hypot(X - sd * 0.0185, Y - 0.408) - 0.0048, c.px))
            c.dye("#f0a0a4", T.inside(np.hypot((X - sd * 0.034) * 0.8, Y - 0.394) - 0.0062, c.px), 0.85)
        c.dye("#3a2c28", c.line(curve([(-0.009, 0.400), (0.0, 0.394), (0.009, 0.400)], 5), 0.0018))
        for sd in (-1, 1):
            c.dim(c.line([(sd * 0.074, 0.334), (sd * 0.110, 0.294)], 0.0022), 0.4)
        c.dim(T.cover(Y - 0.336, 0.0012, c.px) * (A < 0.074), 0.28)
        c.lining = "#a08bc9"


def builder(c, n):
    """4 a scaffolder: a purple shirt buttoned to the neck, wide trousers, a safety harness; 5 a jacket with two fans in its back for the summer"""
    X, Y, A = c.X, c.Y, c.A
    if n == 4:
        col, dk, strap = "#5b4f94", "#463c76", "#f08a34"
        c.dye(col)
        trousers(c, col, crease=False)
        # (split-toed boots to the shin, black)
        c.dye("#26252f", c.down(0.052))
        for y in (0.022, 0.036):
            c.dye("#d9b45a", T.cover(Y - y, 0.0022, c.px) * (np.abs(A - c.half / 2) < 0.014))
        # (its front: a hidden row of buttons, two breast pockets, a stand collar)
        c.dim(T.cover(X - 0.016, 0.0014, c.px) * c.up(0.32), 0.45)
        c.dim(T.cover(Y - 0.527, 0.0018, c.px), 0.35)
        c.dye(dk, c.up(0.529))
        for sd in (-1, 1):
            c.pocket(sd * 0.120, 0.420, 0.074, 0.056, col, flap=0.022, flap_col=dk, button="#e5c36a")
        # (his harness: over the shoulders, across the chest, crossed behind)
        for sd in (-1, 1):
            c.piece(c.way(curve([(sd * 0.080, 0.330), (sd * 0.064, 0.420), (sd * 0.098, 0.62)], 6)) - 0.0110, strap, 1.2)
            c.piece(c.way([(sd * 0.110, 0.330), (-sd * 0.030, 0.480), (-sd * 0.112, 0.62)], c.B) - 0.0110, strap, 1.2)
        c.piece(np.maximum(np.abs(Y - 0.462) - 0.0085, A - 0.066), "#33343d", 1.1)
        c.piece(T.box(X, Y, 0.0, 0.462, 0.0150, 0.0125, 0.003), "#d5dbe2", 0.9)
        c.piece(np.hypot(c.B, Y - 0.452) - 0.0200, "#33343d", 1.0)
        c.dye("#d5dbe2", T.cover(np.hypot(c.B, Y - 0.452) - 0.0125, 0.0032, c.px))
        c.lining = dk
    else:
        col, dk = "#bcd0d3", "#48606e"
        trousers(c, "#8b8266", crease=False)
        m = c.up(BLOUSE)
        c.dye(col, m)
        yoke = np.maximum(0.470 - 0.035 * np.clip(A / 0.2, 0, 1) - Y, 0 * Y - 9)
        c.dye(dk, T.inside(yoke, c.px))
        c.dye("#f0a63a", T.cover(yoke - 0.0045, 0.0042, c.px))
        # (blown out by its fans: soft swells between the seams)
        c.lift(np.clip(np.cos(X / c.XS * 2 * math.pi * 6), 0, 1) ** 2 * c.between(BLOUSE + 0.03, 0.43), 0.10)
        c.dim(np.clip(-np.cos(X / c.XS * 2 * math.pi * 6), 0, 1) ** 4 * c.between(BLOUSE + 0.03, 0.43), 0.12)
        c.dim((0.5 + 0.5 * np.cos(X / 0.0120 * 2 * math.pi)) * c.between(BLOUSE, BLOUSE + 0.024), 0.24)
        T.zipper(c.img, X, Y, c.px, 0.0, BLOUSE, 0.545, "#e9edf0", tape=T.col3(dk), w=0.0062)
        for sd in (-1, 1):
            c.pocket(sd * 0.112, 0.402, 0.072, 0.050, col, flap=0.020, flap_col=dk)
        c.dye(dk, c.up(0.529))
        c.lining = dk


def taisho_maid(c, n):
    """(her second dress was a shrine maiden's; there's a real one now) 2, 3 a café's waitress a hundred years ago: arrow feathers, a hakama, a frilled white apron"""
    X, Y, A = c.X, c.Y, c.A
    a_, b_, hk, bow_ = (("#7f5098", "#f4eef5", "#54325e", "#e9b8c6"), ("#cf4f63", "#fbf1ec", "#34466e", "#f0c65a"))[n - 2]
    # (yagasuri: columns of arrow feathers, one up, the next down)
    per = c.XS / 24
    k = np.floor(X / per + 0.5)
    x = np.abs(X / per + 0.5 - np.floor(X / per + 0.5) - 0.5) * per
    s = np.where(np.mod(k, 2) < 1, 1.0, -1.0)
    y = np.mod((Y + s * x * 0.95) / 0.080 + np.where(np.mod(k, 2) < 1, 0.0, 0.5), 1.0)
    c.dye(b_)
    c.dye(a_, np.clip((np.abs(y - 0.5) - 0.25) * -0.080 / c.px + 0.5, 0, 1))
    c.dye(b_, T.cover(x, 0.0012, c.px))
    c.dim(T.cover(x - per / 2, 0.0012, c.px), 0.25)
    pleated_front(c, hk, 0.372)
    crossing(c, a_, "#fbf6ef", (bow_,), foot=0.380, inner="#fbf6ef")
    waistband(c, 0.346, 0.374, hk, None, 0.3)
    # (the apron: a bib, a skirt, both with a frill; its strings tied in a great bow behind)
    white, sh = "#fdfbf7", 0.16
    per2 = 0.0205
    def frill(sd, w):
        # (scallops along an edge)
        ph = (X * 0.9 + Y * 1.1) / per2
        return sd - w * (0.62 + 0.38 * np.abs(np.sin(ph * math.pi)))
    bib = poly(X, Y, [(-0.066, 0.470), (0.066, 0.470), (0.080, 0.350), (-0.080, 0.350)])
    skirt_ = np.maximum(np.maximum(A - (0.170 + (0.35 - Y) * 0.16), Y - 0.352), 0.088 - Y)
    straps = np.minimum(c.way([(0.070, 0.462), (0.104, 0.62)]), c.way([(-0.070, 0.462), (-0.104, 0.62)])) - 0.012
    for sdf in (straps, skirt_, bib):
        fr = frill(sdf, 0.020)
        c.piece(fr, white, 1.3)
        c.dim(T.inside(fr, c.px) * (0.5 + 0.5 * np.cos((X * 0.9 + Y * 1.1) / per2 * 2 * math.pi)) * (sdf > -0.001), 0.18)
        c.dye(white, T.inside(sdf, c.px))
        c.dim(T.cover(sdf, 0.0012, c.px), 0.28)
    m = T.inside(skirt_, c.px)
    for x0 in (-0.11, -0.04, 0.04, 0.11):
        c.dim(np.exp(-((X - x0 * (1 + (0.35 - Y) * 0.8)) / 0.006) ** 2) * m * c.down(0.335), 0.16)
    waistband(c, 0.340, 0.362, white, None, 0.28)
    for sd in (-1, 1):
        b = sd * c.B
        c.piece(poly(b, Y, curve([(0.006, 0.352), (0.050, 0.392), (0.088, 0.372), (0.088, 0.326), (0.050, 0.312), (0.006, 0.348)], 5)), white, 1.3)
        c.piece(poly(b, Y, [(0.002, 0.345), (0.020, 0.345), (0.050, 0.190), (0.020, 0.182)]), white, 1.2)
        c.dim(T.cover(c.way([(sd * 0.010, 0.350), (sd * 0.060, 0.352)], c.B), 0.0016, c.px), 0.24)
    c.piece(T.box(c.B, Y, 0.0, 0.351, 0.0130, 0.0150, 0.005), white, 1.2)
    c.lining = "#fbf6ef"


#: every kind painted here: which of its pictures, and by whom (the rest of a kind's, 0..3, are folk.py's own)
WARDROBE = {"schoolgirl": (range(6), schoolgirl), "schoolboy": (range(6), schoolboy), "kidGirl": (range(4), kidgirl), "shrineMaiden": (range(3), miko), "policeOfficer": (range(2), police),
            "postman": (range(2), postman), "fireCorps": (range(2), fireman), "monk": (range(3), monk), "cabinCrew": (range(2), cabin), "florist": (range(2), florist), "ballPlayer": (range(2), slugger),
            "wrestler": (range(2), wrestler), "salaryman": ((4, 5, 6), salaryman), "officeLady": ((4, 5, 6), office_lady), "collegeStudent": ((4, 5), student), "constructionWorker": ((4, 5), builder),
            "maidCoser": ((2, 3), taisho_maid)}


def folds(c):
    """the light and shade of the cloth's own folds (where folk.py's drape() has them in the normal map every customer's clothes share), and the body's round: darker to its sides and back"""
    V, ph = c.Y / c.Y.max(), c.X / c.XS * 2 * math.pi + math.pi
    hang = 0.3 + 0.7 * np.clip((0.74 - V) / 0.74, 0, 1) ** 1.2
    f = 0.6 * np.sin(ph * 5 + 0.7) + 0.35 * np.sin(ph * 8.3 + 2.0 + 1.5 * V) + 0.2 * np.sin(ph * 13.7 + 4.1)
    h = hang * np.tanh(f * 1.6) * 0.95
    c.dim(np.clip(-h, 0, 1), 0.11)
    c.lift(np.clip(h, 0, 1), 0.035)
    c.dim(np.clip((c.A / c.XS - 0.14) / 0.34, 0, 1) ** 1.3, 0.26)
    c.dim(np.clip((0.062 - c.Y) / 0.062, 0, 1), 0.24)
    # (under the chin)
    c.dim(np.exp(-((c.Y - 0.556) / 0.022) ** 2) * np.clip(1.25 - c.A / 0.24, 0, 1), 0.13)


def paint(kind, n, img, g):
    """`kind`'s `n`th clothes on `img` (in place), lit and shaded"""
    c = Cloth(img, g)
    WARDROBE[kind][1](c, n)
    folds(c)
    if c.lining is not None:
        c.dye(c.lining, c.up(0.957 * 0.62))
    if c.sleeve is not None:
        col, cuff = c.sleeve
        lo, hi = 0.9280 * 0.62, 0.9565 * 0.62
        m = c.between(lo, hi)
        c.dye(col, m)
        if cuff is not None:
            c.dye(cuff, c.between(lo, 0.9360 * 0.62))
        # (its folds: round it, more toward its end)
        k = np.clip((hi - c.Y) / (hi - lo), 0, 1)
        c.dim((0.5 + 0.5 * np.sin(c.X / c.XS * 2 * math.pi * 23)) ** 2 * (0.35 + 0.65 * k) * m, 0.14)
        c.lift((0.5 + 0.5 * np.sin(c.X / c.XS * 2 * math.pi * 23 + 2.6)) ** 3 * m, 0.05)
