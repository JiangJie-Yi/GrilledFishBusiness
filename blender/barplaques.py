"""The bar's place numbers as cast-iron plaques (item 1957, the owner's 「標號圖示也是，再優化調整一下」; before it 「號碼牌要有設計感，感覺得出是烤魚店」
and 「魚要肥一點，數字要致中，有些是魷魚或貝類其他海鮮生物」): ten plump creatures of the sea, a different one to each place, their number in brass
on them. Each is made of a few round forms (an ellipse, a limb, a fin) with their heights; where two meet there's a crease, as in a casting. Out of
that come its outline (the piece's own edge: the mesh is cut along it), its relief (a normal map) and its colours: iron, darker in its hollows,
rubbed lighter on its ridges as what's handled every day is; the number raised over the rest, flat on top, and polished.

Drawn in numpy, so blender/barscreen.py can put them in its picture and cut their meshes; only the numbers' letterforms come from Blender, handed
in as triangles (`glyph`). A look at them without it: py -3 -X utf8 blender/barplaques.py <out.ppm>

Units: a creature's own, some 2.6 across and 1.5 high, its head to the left as a grilled fish is served; row 0 of a picture at its foot.
"""
import math

import numpy as np

W, H, PX = 204, 144, 66.0       # a cell's size, and how many pixels one of the units is


def frame(ss=1):
    x = ((np.arange(W * ss) + 0.5) / ss - W / 2) / PX
    y = ((np.arange(H * ss) + 0.5) / ss - H / 2) / PX
    return np.meshgrid(x.astype(np.float32), y.astype(np.float32))


# ---- the forms: how far a point is outside each (under 0: inside it)
def ell(X, Y, cx, cy, rx, ry, rot=0.0):
    c, s = math.cos(rot), math.sin(rot)
    x, y = (X - cx) * c + (Y - cy) * s, -(X - cx) * s + (Y - cy) * c
    k = np.sqrt((x / rx) ** 2 + (y / ry) ** 2)
    g = np.sqrt((x / rx ** 2) ** 2 + (y / ry ** 2) ** 2) + 1e-6
    return k * (k - 1) / g


def cap(X, Y, ax, ay, bx, by, ra, rb):
    dx, dy = bx - ax, by - ay
    t = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
    return np.hypot(X - ax - t * dx, Y - ay - t * dy) - (ra + (rb - ra) * t)


def spline(pts, n=7):
    """a smooth way through `pts`, `n` steps between each two"""
    P = [np.array(p, np.float64) for p in pts]
    P = [2 * P[0] - P[1], *P, 2 * P[-1] - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return [tuple(p) for p in out] + [tuple(P[-2])]


def limb(X, Y, pts, r0, r1, n=7):
    way = spline(pts, n)
    m, out = len(way) - 1, None
    for i in range(m):
        ra, rb = r0 + (r1 - r0) * i / m, r0 + (r1 - r0) * (i + 1) / m
        d = cap(X, Y, *way[i], *way[i + 1], ra, rb)
        out = d if out is None else np.minimum(out, d)
    return out


def poly(X, Y, pts):
    d = np.full(X.shape, 1e9, np.float32)
    inside = np.zeros(X.shape, bool)
    for i in range(len(pts)):
        (ax, ay), (bx, by) = pts[i - 1], pts[i]
        dx, dy = bx - ax, by - ay
        t = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        d = np.minimum(d, np.hypot(X - ax - t * dx, Y - ay - t * dy))
        cross = (ay > Y) != (by > Y)
        with np.errstate(divide="ignore", invalid="ignore"):
            inside ^= cross & (X < (bx - ax) * (Y - ay) / (by - ay + 1e-12) + ax)
    return np.where(inside, -d, d)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, r):
    """softened over `r` pixels (a gaussian, one way then the other)"""
    n = max(1, int(math.ceil(r * 2.5)))
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / r) ** 2)
    k /= k.sum()
    p = np.pad(a, n, mode="edge")
    p = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, p)
    return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 1, p).astype(np.float32)


class Cast:
    """a creature being cast: its height so far, and where it is at all"""

    def __init__(self, ss):
        self.X, self.Y = frame(ss)
        self.h = np.full(self.X.shape, -1.0, np.float32)
        self.sd = np.full(self.X.shape, 9.0, np.float32)
        self.brass = np.zeros(self.X.shape, np.float32)

    def add(self, d, base, up, r):
        """a form: its foot `base` high, `up` more at its middle, rounded over `r` in from its edge"""
        t = np.clip(-d / r, 0, 1)
        self.h = np.where(d < 0, np.maximum(self.h, base + up * np.sqrt(np.maximum(0, 1 - (1 - t) ** 2))), self.h)
        self.sd = np.minimum(self.sd, d)

    def cut(self, d, deep, w):
        """a groove along where `d` is 0"""
        self.h = self.h - deep * np.exp(-(d / w) ** 2)

    def rays(self, d, u, n, deep=0.05, at=None):
        """a fin's rays: `u` (0..1) across them, `n` of them, only inside `d`"""
        self.h = np.where(d < 0, self.h - deep * (0.5 + 0.5 * np.cos(u * n * 2 * math.pi)) * (1 if at is None else at), self.h)

    def eye(self, x, y, r, high):
        d = np.hypot(self.X - x, self.Y - y)
        self.add(d - r * 1.5, high - 0.1, 0.08, r * 0.4)
        self.h = np.where(d < r * 1.18, high - 0.05, self.h)
        self.h = np.where(d < r, high + 0.12 * np.sqrt(np.maximum(0, 1 - (d / r) ** 2)), self.h)
        self.brass = np.where(d < r, 1.0, self.brass)


def scales(c, d, x0, x1, step, deep=0.05):
    """rows of scales over a body, between two lines across it"""
    X, Y = c.X, c.Y
    at = smooth(x0, x0 + 0.12, X) * (1 - smooth(x1 - 0.12, x1, X)) * smooth(0.0, 0.1, -d)
    col = np.floor(X / step)
    yy = Y / step + 0.5 * (col % 2)
    fx, fy = X / step - col, yy - np.floor(yy) - 0.5
    arc = np.hypot(fx - 0.95, fy) - 0.62
    c.h = c.h - deep * at * np.exp(-(arc / 0.12) ** 2) + deep * 0.6 * at * np.clip(1 - fx, 0, 1)


def bream(c):
    """鯛: its deep body, its brow, its back's fin all spines, its forked tail"""
    X, Y = c.X, c.Y
    back = poly(X, Y, [(-0.62, 0.42), (-0.5, 0.86), (-0.38, 0.72), (-0.24, 0.98), (-0.12, 0.8), (0.03, 0.97), (0.16, 0.77), (0.32, 0.84), (0.42, 0.63), (0.6, 0.62), (0.66, 0.2)])
    c.add(back, 0.1, 0.18, 0.14)
    c.rays(back, (X + 0.25 * Y + 1), 7.5, 0.09)
    tail = poly(X, Y, [(0.66, 0.16), (0.94, 0.36), (1.36, 0.84), (1.3, 0.32), (1.17, 0.0), (1.3, -0.34), (1.36, -0.8), (0.94, -0.36), (0.66, -0.16)])
    c.add(tail, 0.12, 0.2, 0.16)
    c.rays(tail, Y * (0.55 + 0.35 / np.maximum(0.3, X)), 6.0, 0.08)
    anal = poly(X, Y, [(0.1, -0.5), (0.2, -0.86), (0.34, -0.68), (0.46, -0.76), (0.56, -0.5), (0.62, -0.3), (0.3, -0.2)])
    c.add(anal, 0.1, 0.16, 0.12)
    c.rays(anal, X, 8, 0.07)
    body = np.minimum(ell(X, Y, -0.22, 0.02, 0.98, 0.66), ell(X, Y, -0.6, 0.1, 0.62, 0.58, -0.25))
    body = np.minimum(body, ell(X, Y, 0.55, 0.0, 0.36, 0.26))
    c.add(body, 0.25, 0.62, 0.55)
    scales(c, body, -0.5, 0.85, 0.17, 0.06)
    # (its gill, its mouth, the fin on its side)
    c.cut(np.where(X < -0.42, np.abs(np.hypot((X + 1.02) * 1.0, (Y - 0.0) * 0.74) - 0.53), 9), 0.16, 0.035)
    c.cut(np.where(X < -0.92, np.abs(Y + 0.1 + 0.2 * (X + 1.2)), 9), 0.22, 0.03)
    fin = ell(X, Y, -0.24, -0.24, 0.25, 0.13, -0.5)
    c.eye(-0.8, 0.24, 0.1, 0.72)
    return dict(num=(0.1, 0.03), tall=0.84, side=fin)


def squid(c):
    """魷魚: its arrowhead of a fin, its mantle, its head, its arms trailing"""
    X, Y = c.X, c.Y
    for i, (a, b) in enumerate([((1.36, 0.62), (0.98, 0.52)), ((1.4, 0.3), (1.02, 0.2)), ((1.42, -0.02), (1.04, 0.02)), ((1.4, -0.34), (1.02, -0.2)), ((1.34, -0.66), (0.98, -0.52))]):
        y0 = 0.2 - 0.1 * i
        arm = limb(X, Y, [(0.52, y0), b, a], 0.105, 0.05)
        c.add(arm, 0.14, 0.24, 0.09)
        c.h = np.where(arm < -0.02, c.h - 0.05 * (0.5 + 0.5 * np.cos(X * 42 + i)), c.h)
    fin = poly(X, Y, [(-1.46, 0.0), (-1.12, 0.52), (-0.72, 0.86), (-0.46, 0.62), (-0.4, 0.2), (-0.4, -0.2), (-0.46, -0.62), (-0.72, -0.86), (-1.12, -0.52)])
    c.add(fin, 0.14, 0.24, 0.24)
    c.rays(fin, np.abs(Y) * 0.8 + X * 0.35, 9, 0.045)
    head = ell(X, Y, 0.5, 0.0, 0.3, 0.3)
    c.add(head, 0.2, 0.46, 0.26)
    mantle = np.minimum(ell(X, Y, -0.42, 0.0, 0.86, 0.46), ell(X, Y, -0.05, 0.0, 0.5, 0.45))
    c.add(mantle, 0.26, 0.58, 0.4)
    c.cut(np.where((X > 0.2), np.abs(np.hypot((X - 0.02), Y * 0.7) - 0.4), 9), 0.12, 0.03)
    for x, y, r in [(-1.0, 0.1, 0.03), (-0.9, -0.14, 0.035), (-0.78, 0.2, 0.03), (-0.72, -0.26, 0.028), (-0.62, 0.3, 0.026), (0.24, 0.3, 0.026), (0.22, -0.3, 0.03)]:
        c.cut(np.maximum(0, np.hypot(X - x, Y - y) - r), 0.07, 0.03)
    c.eye(0.56, 0.12, 0.09, 0.6)
    return dict(num=(-0.24, 0.0), tall=0.78)


def crab(c):
    """螃蟹: its shell, its two pincers up, four legs a side"""
    X, Y = c.X, c.Y
    A = np.abs(X)
    for a, b, e in [((0.6, 0.0), (1.08, 0.26), (1.36, -0.08)), ((0.6, -0.16), (1.06, -0.02), (1.28, -0.42)), ((0.52, -0.3), (0.94, -0.34), (1.04, -0.74)), ((0.36, -0.42), (0.66, -0.62), (0.64, -0.96))]:
        d = np.minimum(cap(A, Y, *a, *b, 0.105, 0.09), cap(A, Y, *b, *e, 0.09, 0.035))
        c.add(d, 0.1, 0.26, 0.09)
    d = np.minimum(cap(A, Y, 0.5, 0.2, 0.86, 0.36, 0.13, 0.12), cap(A, Y, 0.86, 0.36, 0.92, 0.56, 0.12, 0.13))
    c.add(d, 0.14, 0.32, 0.12)
    claw = ell(A, Y, 0.88, 0.74, 0.36, 0.24, 0.42)
    bite = poly(A, Y, [(0.68, 0.8), (0.38, 1.02), (0.3, 0.72), (0.4, 0.62)])
    claw = np.maximum(claw, -bite)
    c.add(claw, 0.2, 0.44, 0.18)
    for x in (0.17,):
        c.add(cap(A, Y, x, 0.36, x + 0.03, 0.56, 0.05, 0.05), 0.2, 0.2, 0.05)
    shell = np.minimum(ell(X, Y, 0.0, -0.06, 0.8, 0.5), ell(X, Y, 0.0, 0.1, 0.62, 0.4))
    c.add(shell, 0.26, 0.6, 0.42)
    for y in (0.3,):
        c.cut(np.where(np.abs(X) < 0.5, np.abs(Y - y + 0.4 * X * X), 9), 0.08, 0.025)
    for x, y in [(0.62, 0.06), (0.66, -0.1), (0.6, -0.24)]:
        c.cut(np.maximum(0, np.hypot(A - x, Y - y) - 0.02), 0.08, 0.03)
    for s in (-1, 1):
        c.eye(s * 0.2, 0.6, 0.065, 0.5)
    return dict(num=(0.0, -0.09), tall=0.74)


def scallop(c):
    """扇貝: its fan of ribs from its hinge, its two ears"""
    X, Y = c.X, c.Y
    hx, hy = 0.0, -0.86
    ears = poly(X, Y, [(-0.56, -0.94), (0.56, -0.94), (0.5, -0.6), (0.2, -0.52), (-0.2, -0.52), (-0.5, -0.6)])
    c.add(ears, 0.14, 0.2, 0.12)
    c.rays(ears, X, 9, 0.06)
    a, r = np.arctan2(X - hx, Y - hy), np.hypot(X - hx, Y - hy)
    n = 9
    rim = 1.78 + 0.055 * np.cos(a / 0.92 * n * math.pi)
    fan = np.maximum(r - rim, (np.abs(a) - 0.92) * np.maximum(r, 0.2))
    c.add(fan, 0.2, 0.52, 0.6)
    inside = smooth(0.0, 0.05, -fan)
    c.h = c.h + inside * 0.085 * np.cos(a / 0.92 * n * math.pi) * smooth(0.25, 0.8, r)
    for q in (0.8, 1.16, 1.48):
        c.cut(np.where(fan < 0, np.abs(r - q - 0.02 * np.cos(a / 0.92 * n * math.pi)), 9), 0.07, 0.022)
    return dict(num=(0.0, 0.2), tall=0.92)


def shrimp(c):
    """蝦: curled, its shell in bands, its feelers and its tail's fan"""
    X, Y = c.X, c.Y
    for pts in ([(-0.92, 0.4), (-1.18, 0.7), (-0.9, 0.98), (-0.3, 0.98)], [(-0.95, 0.32), (-1.32, 0.36), (-1.46, 0.0)]):
        c.add(limb(X, Y, pts, 0.045, 0.028), 0.1, 0.16, 0.04)
    way = [(-0.74, 0.2), (-0.46, 0.36), (-0.12, 0.42), (0.22, 0.38), (0.52, 0.2), (0.7, -0.08), (0.72, -0.34), (0.56, -0.54)]
    half = [0.36, 0.42, 0.44, 0.42, 0.36, 0.29, 0.23, 0.17]
    # (its legs under it, its tail's fan)
    for i in range(6):
        x = -0.62 + i * 0.17
        c.add(cap(X, Y, x, 0.02, x - 0.13, -0.36 + 0.03 * i, 0.06, 0.035), 0.08, 0.18, 0.05)
    for a in (-0.8, -0.27, 0.27, 0.8):
        b = math.radians(200) + a
        f = ell(X, Y, 0.5 + 0.27 * math.cos(b), -0.6 + 0.27 * math.sin(b), 0.28, 0.115, b)
        c.add(f, 0.12, 0.22, 0.1)
        c.cut(np.where(f < 0, np.abs((X - 0.5) * math.sin(b) - (Y + 0.6) * math.cos(b)), 9), 0.06, 0.02)
    for i in range(len(way) - 1, -1, -1):
        x, y = way[i]
        q = way[min(i + 1, len(way) - 1)]
        p = way[max(i - 1, 0)]
        rot = math.atan2(q[1] - p[1], q[0] - p[0])
        c.add(ell(X, Y, x, y, 0.33, half[i], rot), 0.16 + 0.05 * (len(way) - i), 0.42, 0.3)
    beak = poly(X, Y, [(-1.0, 0.36), (-1.34, 0.2), (-1.02, 0.14), (-0.9, 0.0), (-0.6, -0.1), (-0.5, 0.5)])
    c.add(beak, 0.3, 0.36, 0.2)
    c.eye(-0.92, 0.22, 0.08, 0.7)
    return dict(num=(-0.02, 0.36), tall=0.72)


def puffer(c):
    """河豚: blown up round, its spines, its little fins, its pout"""
    X, Y = c.X, c.Y
    tail = poly(X, Y, [(0.72, 0.12), (1.0, 0.14), (1.38, 0.4), (1.3, 0.02), (1.38, -0.36), (1.0, -0.12), (0.72, -0.12)])
    c.add(tail, 0.12, 0.2, 0.14)
    c.rays(tail, Y, 8, 0.07)
    for pts in ([(0.34, 0.66), (0.6, 0.98), (0.84, 0.92), (0.72, 0.48)], [(0.42, -0.6), (0.64, -0.88), (0.84, -0.8), (0.74, -0.42)]):
        f = poly(X, Y, pts)
        c.add(f, 0.12, 0.18, 0.12)
        c.rays(f, X + Y * 0.3, 7, 0.06)
    pout = np.minimum(ell(X, Y, -1.06, 0.04, 0.17, 0.12), ell(X, Y, -1.05, -0.12, 0.15, 0.1))
    c.add(pout, 0.24, 0.32, 0.1)
    body = np.minimum(ell(X, Y, -0.12, 0.0, 0.94, 0.86), ell(X, Y, 0.62, 0.0, 0.36, 0.22))
    c.add(body, 0.24, 0.66, 0.74)
    # (spines all over it but its face)
    for i in range(11):
        for j in range(9):
            x, y = -0.86 + i * 0.17 + (j % 2) * 0.085, -0.72 + j * 0.18
            if math.hypot((x + 0.12) / 0.94, y / 0.86) > 0.9 or (x < -0.52 and abs(y) < 0.44):
                continue
            d = np.hypot(X - x, Y - y)
            c.h = c.h + 0.1 * np.clip(1 - d / 0.05, 0, 1)
    c.cut(np.where(X < 0.6, np.abs(np.hypot((X + 0.12) / 0.94, (Y - 0.36) / 1.1) - 0.86), 9) + np.where(Y > -0.2, 9, 0), 0.05, 0.03)
    fin = ell(X, Y, 0.5, -0.06, 0.16, 0.22, 0.3)
    c.add(fin, 0.6, 0.16, 0.1)
    c.eye(-0.66, 0.22, 0.125, 0.7)
    return dict(num=(-0.04, -0.04), tall=0.84)


def clam(c):
    """蛤蜊: the rounds it's grown by, out from its beak"""
    X, Y = c.X, c.Y
    shell = np.minimum(ell(X, Y, 0.06, -0.16, 1.16, 0.7), ell(X, Y, -0.1, 0.14, 0.78, 0.66))
    c.add(shell, 0.2, 0.68, 0.72)
    bx, by = -0.16, 0.7
    r = np.hypot((X - bx) * 0.86, (Y - by) * 1.12)
    inside = smooth(0.0, 0.06, -shell)
    c.h = c.h + inside * 0.05 * np.cos(r * 2 * math.pi / 0.17) * smooth(0.25, 0.5, r)
    c.add(ell(X, Y, bx - 0.02, by - 0.02, 0.24, 0.17, 0.2), 0.5, 0.3, 0.14)
    lig = cap(X, Y, 0.12, 0.66, 0.56, 0.46, 0.06, 0.04)
    c.add(lig, 0.3, 0.2, 0.05)
    return dict(num=(0.02, -0.12), tall=0.86)


def octopus(c):
    """章魚: its round head, a twisted cloth tied about it (捻り鉢巻), its arms curling out"""
    X, Y = c.X, c.Y
    A = np.abs(X)
    for pts in ([(0.2, -0.3), (0.62, -0.3), (1.0, -0.06), (1.3, 0.2), (1.12, 0.42), (0.98, 0.28)], [(0.18, -0.4), (0.62, -0.52), (1.06, -0.36), (1.36, -0.34), (1.32, -0.1)],
                [(0.14, -0.44), (0.5, -0.72), (0.94, -0.74), (1.24, -0.86)], [(0.06, -0.46), (0.22, -0.84), (0.5, -0.96), (0.76, -0.94)]):
        arm = limb(A, Y, pts, 0.17, 0.05)
        c.add(arm, 0.14, 0.32, 0.14)
        c.h = np.where(arm < -0.03, c.h - 0.04 * (0.5 + 0.5 * np.cos((A + Y) * 40)), c.h)
    skirt = ell(X, Y, 0.0, -0.3, 0.56, 0.3)
    c.add(skirt, 0.22, 0.4, 0.26)
    head = ell(X, Y, 0.0, 0.32, 0.72, 0.68)
    c.add(head, 0.28, 0.6, 0.56)
    band = np.abs(Y - 0.6 - 0.12 * (1 - (X / 0.72) ** 2)) - 0.085
    band = np.maximum(band, head - 0.02)
    c.add(band, 0.78, 0.14, 0.07)
    c.h = np.where(band < 0, c.h - 0.06 * (0.5 + 0.5 * np.cos((X * 1.0 + Y * 1.4) * 38)), c.h)
    knot = np.minimum(ell(X, Y, 0.72, 0.74, 0.17, 0.09, 0.7), ell(X, Y, 0.78, 0.58, 0.17, 0.08, -0.5))
    c.add(knot, 0.4, 0.26, 0.08)
    c.add(ell(X, Y, 0.0, -0.36, 0.13, 0.1), 0.58, 0.2, 0.08)
    for s in (-1, 1):
        c.eye(s * 0.46, 0.2, 0.085, 0.72)
    return dict(num=(0.0, 0.14), tall=0.68)


def flounder(c):
    """比目魚: flat and broad, a frill of fins right round it, both its eyes on the one side"""
    X, Y = c.X, c.Y
    a = np.arctan2(Y / 0.86, (X + 0.1) / 1.12)
    frill = ell(X, Y, -0.1, 0.0, 1.12, 0.9) + 0.022 * np.cos(a * 40)
    c.add(frill, 0.1, 0.16, 0.12)
    c.rays(frill, a / (2 * math.pi), 40, 0.09)
    tail = poly(X, Y, [(0.8, 0.14), (1.06, 0.2), (1.42, 0.46), (1.47, 0.0), (1.42, -0.46), (1.06, -0.2), (0.8, -0.14)])
    c.add(tail, 0.12, 0.2, 0.14)
    c.rays(tail, Y * 0.9, 9, 0.08)
    body = np.minimum(ell(X, Y, -0.12, 0.0, 1.02, 0.62), ell(X, Y, 0.78, 0.0, 0.34, 0.2))
    c.add(body, 0.24, 0.5, 0.42)
    scales(c, body, -0.5, 0.95, 0.15, 0.045)
    c.cut(np.where(X < -0.46, np.abs(np.hypot((X + 1.1), (Y + 0.04) * 0.8) - 0.52), 9), 0.13, 0.03)
    c.cut(np.where(X < -0.92, np.abs(Y + 0.14 - 0.3 * (X + 1.1)), 9), 0.2, 0.03)
    c.eye(-0.8, 0.22, 0.085, 0.66)
    c.eye(-0.9, 0.0, 0.075, 0.6)
    return dict(num=(0.12, 0.0), tall=0.82)


def turban(c):
    """蠑螺: whorl on whorl up to its point, its horns, its lid's spiral"""
    X, Y = c.X, c.Y
    for (x, y, r), a in [((-0.72, 0.52, 0.17), 2.2), ((-0.3, 0.82, 0.18), 1.75), ((0.2, 0.86, 0.17), 1.25), ((0.62, 0.62, 0.14), 0.9), ((-0.96, 0.12, 0.17), 2.8)]:
        d = cap(X, Y, x, y, x + 0.24 * math.cos(a), y + 0.24 * math.sin(a), r, 0.045)
        c.add(d, 0.16, 0.34, 0.14)
    for (x, y, rx, ry), b in [((1.2, -0.3, 0.2, 0.16), 0.1), ((0.92, -0.14, 0.34, 0.32), 0.14), ((0.52, 0.0, 0.52, 0.5), 0.18), ((-0.18, -0.02, 0.92, 0.84), 0.24)]:
        d = ell(X, Y, x, y, rx, ry, -0.35)
        c.add(d, b, 0.62 if rx > 0.5 else 0.46, min(rx, ry) * 0.85)
    # (the ridges round its whorls)
    r = np.hypot((X - 1.3) * 0.8, (Y + 0.34))
    c.h = np.where(c.sd < -0.04, c.h + 0.035 * np.cos(r * 2 * math.pi / 0.15), c.h)
    lid = ell(X, Y, -0.6, -0.36, 0.4, 0.34, 0.3)
    c.add(lid, 0.5, 0.24, 0.2)
    q = np.hypot(X + 0.6, Y + 0.36)
    th = np.arctan2(Y + 0.36, X + 0.6)
    c.h = np.where(lid < -0.02, c.h - 0.06 * np.exp(-((((q / 0.13 - th / (2 * math.pi)) % 1.0) - 0.5) / 0.16) ** 2), c.h)
    return dict(num=(0.16, 0.12), tall=0.8)


# each place's own (its number less one): the swimmers and the shells by turns, so no two alike sit side by side
KINDS = [bream, crab, squid, scallop, puffer, shrimp, octopus, clam, flounder, turban]
NAMES = ["bream", "crab", "squid", "scallop", "puffer", "shrimp", "octopus", "clam", "flounder", "turban"]


def fill(tris, box, w, h, ss=4):
    """triangles filled into a picture `w` by `h`, `box` (s0, t0, s1, t1) of their plane over the whole of it, softened by `ss`"""
    s0, t0, s1, t1 = box
    m = np.zeros((h * ss, w * ss), np.float32)
    yy, xx = np.mgrid[0:h * ss, 0:w * ss].astype(np.float32) + 0.5
    kx, ky = w * ss / (s1 - s0), h * ss / (t1 - t0)
    for tri in tris:
        q = [((s - s0) * kx, (t - t0) * ky) for s, t in tri]
        x0, x1 = int(max(0, min(p[0] for p in q) - 1)), int(min(w * ss, max(p[0] for p in q) + 2))
        y0, y1 = int(max(0, min(p[1] for p in q) - 1)), int(min(h * ss, max(p[1] for p in q) + 2))
        if x1 <= x0 or y1 <= y0:
            continue
        X, Y = xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]
        (ax, ay), (bx, by), (cx, cy) = q
        d1 = (bx - ax) * (Y - ay) - (by - ay) * (X - ax)
        d2 = (cx - bx) * (Y - by) - (cy - by) * (X - bx)
        d3 = (ax - cx) * (Y - cy) - (ay - cy) * (X - cx)
        inside = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], inside.astype(np.float32))
    return m.reshape(h, ss, w, ss).mean(axis=(1, 3))


def plaque(k, glyph, grain):
    """the k-th place's (0 the first): its colours, its height (0..1), where it is (0..1), its outline. `glyph(text)` gives a text's triangles in its own plane;
    `grain` is noise the size of a cell (0..1), the casting's own skin"""
    ss = 2
    c = Cast(ss)
    look = KINDS[k](c)
    X, Y = c.X, c.Y
    there = c.sd < 0
    h = np.where(there, c.h, 0.0)
    # (the fin on its side, laid over what's under it)
    if look.get("side") is not None:
        d = look["side"]
        c.add(d, 0.0, 0.0, 0.1)
        h = np.where(d < 0, np.maximum(h, h + 0.1 * np.sqrt(np.clip(-d / 0.08, 0, 1)) - 0.05 * (0.5 + 0.5 * np.cos((X * 0.6 - Y) * 50))), h)
    # (its number: raised, flat on top, a groove round it; in the middle of where it's broadest, by its ink)
    text = str(k + 1)
    tris = glyph(text)
    xs = [p[0] for t in tris for p in t]
    ys = [p[1] for t in tris for p in t]
    tall = look["tall"] * (0.94 if len(text) > 1 else 1.0)
    s = (max(ys) - min(ys)) / tall
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    nx, ny = look["num"]
    hw, hh = W / 2 / PX, H / 2 / PX
    box = (cx - (hw + nx) * s, cy - (hh + ny) * s, cx + (hw - nx) * s, cy + (hh - ny) * s)
    num = fill(tris, box, W * ss, H * ss, 3)
    near = blur(num, 3.2 * ss)
    ring = smooth(0.02, 0.3, near)
    base = float(np.median(h[num > 0.5])) if (num > 0.5).any() else 0.6
    h = h * (1 - ring) + (base - 0.16) * ring
    h = h + num * 0.34 * smooth(0.0, 0.9, blur(num, 0.9 * ss))
    # ---- its colours
    g = blur(np.repeat(np.repeat(grain, ss, 0), ss, 1), 1.2 * ss)
    g = np.clip((g - g.mean()) / (g.std() * 4 + 1e-6) + 0.5, 0, 1)
    h2 = blur(h, 0.7 * ss)
    hollow = np.clip((blur(h, 4.0 * ss) - h2) * 8.0, 0, 1) ** 0.8
    ridge = np.clip((h2 - blur(h, 2.6 * ss)) * 13.0, 0, 1)
    iron = np.stack([0.215 + 0.06 * g, 0.2 + 0.055 * g, 0.2 + 0.05 * g], -1)
    rub = np.array([0.74, 0.67, 0.6], np.float32)
    deep = np.array([0.05, 0.042, 0.045], np.float32)
    col = iron * (1 - hollow[..., None]) + deep * hollow[..., None]
    m = (ridge * (0.45 + 0.35 * g))[..., None]
    col = col * (1 - m) + rub * m
    # (what it's lit by painted in a little too: from above and to the left, as the lamps hang over the place)
    gx, gy = np.gradient(h2, axis=1) * PX * ss * 0.05, np.gradient(h2, axis=0) * PX * ss * 0.05
    lit = np.clip((-gx * 0.45 + gy * -0.9) * 1.5, -0.62, 0.75)[..., None]
    col = np.clip(col * (1 + lit) + np.maximum(0, lit) * 0.13, 0, 1)
    # (the brass: its number and its eyes)
    br = np.maximum(num, c.brass * (1 - ring))
    edge = smooth(0.25, 0.95, blur(num, 1.4 * ss))
    top = (Y - ny) / tall
    brass = np.stack([0.80 + 0.17 * edge + 0.05 * top, 0.60 + 0.19 * edge + 0.07 * top, 0.27 + 0.13 * edge + 0.05 * top], -1)
    brass = np.where((c.brass > 0)[..., None] & (num[..., None] < 0.5), np.array([0.9, 0.72, 0.36], np.float32) * (0.75 + 0.5 * np.clip(0.5 + lit, 0, 1)), brass)
    col = col * (1 - br[..., None]) + np.clip(brass, 0, 1) * br[..., None]
    down = lambda a: a.reshape((H, ss, W, ss) + a.shape[2:]).mean(axis=(1, 3))
    sd = down(np.minimum(c.sd, 9))
    return dict(rgb=np.clip(down(col), 0, 1).astype(np.float32), h=down(h).astype(np.float32), sd=sd, line=outline(sd), name=NAMES[k])


def outline(sd, tol=1.35, most=40):
    """the edge of where `sd` is under 0, in cell pixels, the once round it in order, as few points as keep within `tol` of it; (those with many legs)
    a little further from it till there are no more than `most` of them"""
    m = sd < 0
    p = np.pad(m, 1)
    ys, xs = np.nonzero(p)
    # (Moore's way round it from its lowest row's first)
    start = (int(ys[0]), int(xs[0]))
    ring = [(0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1)]
    pts, cur, back = [start], start, 0
    for _ in range(20000):
        for i in range(8):
            d = ring[(back + i) % 8]
            q = (cur[0] + d[0], cur[1] + d[1])
            if p[q]:
                back = (ring.index((cur[0] + ring[(back + i - 1) % 8][0] - q[0], cur[1] + ring[(back + i - 1) % 8][1] - q[1]))
                        if (cur[0] + ring[(back + i - 1) % 8][0] - q[0], cur[1] + ring[(back + i - 1) % 8][1] - q[1]) in ring else (back + i + 5) % 8)
                cur = q
                break
        if cur == start and len(pts) > 2:
            break
        pts.append(cur)
    line = [(x - 1 + 0.5, y - 1 + 0.5) for y, x in pts]
    # (each point out to where the distance is really nothing)
    out = []
    gy, gx = np.gradient(sd)
    for x, y in line:
        i, j = min(sd.shape[1] - 1, int(x)), min(sd.shape[0] - 1, int(y))
        n = math.hypot(gx[j, i], gy[j, i]) + 1e-6
        k = min(1.2, -sd[j, i] / n)
        out.append((x + gx[j, i] / n * k, y + gy[j, i] / n * k))

    def thin(a, b):
        """Douglas and Peucker's: between the a-th and the b-th, those kept"""
        (ax, ay), (bx, by) = out[a], out[b]
        L = math.hypot(bx - ax, by - ay) + 1e-9
        far, at = 0.0, -1
        for i in range(a + 1, b):
            x, y = out[i]
            d = abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L if L > 1e-6 else math.hypot(x - ax, y - ay)
            if d > far:
                far, at = d, i
        return thin(a, at) + thin(at, b) if far > tol else [a]

    half = max(range(len(out)), key=lambda i: math.hypot(out[i][0] - out[0][0], out[i][1] - out[0][1]))
    out.append(out[0])
    while True:
        keep = thin(0, half) + thin(half, len(out) - 1)
        if len(keep) <= most or tol > 3.2:
            return [out[i] for i in keep]
        tol *= 1.1


if __name__ == "__main__":
    # a look at them without Blender: py -3 -X utf8 blender/barplaques.py <out.ppm>  (the numbers as plain blocks)
    import sys
    rng = np.random.default_rng(1957)
    sheet = np.zeros((H * 2, W * 5, 3), np.float32) + np.array([0.93, 0.84, 0.66], np.float32)
    block = lambda t: [[(0, 0), (0.18, 0), (0.18, 0.7)], [(0, 0), (0.18, 0.7), (0, 0.7)]]
    for k in range(10):
        q = plaque(k, block, rng.random((H, W)).astype(np.float32))
        r, i = 1 - k // 5, k % 5
        a = np.clip(0.5 - q["sd"] * PX, 0, 1)[..., None]
        s = sheet[r * H:(r + 1) * H, i * W:(i + 1) * W]
        s[:] = s * (1 - a) + q["rgb"] * a
        print(q["name"], len(q["line"]))
    big = np.repeat(np.repeat(sheet, 2, 0), 2, 1)[::-1]
    with open(sys.argv[1], "wb") as f:
        f.write(b"P6 %d %d 255\n" % (big.shape[1], big.shape[0]))
        f.write((big * 255).astype(np.uint8).tobytes())
