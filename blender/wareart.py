"""
The plates' glazes and paintings (item 1955, the owner's 「盤子圖花可以更好看，並讓盤子看起來可以更有立體感」), for blender/tableware.py: one set of ware,
sixteen designs, each with a subject of its own, laid out for what it's for (the food lies along the middle: the subject's at an end, a corner or
round the rim, the rest left bare) and drawn big enough to be read across the counter, the fine work inside it for a close look.

  Long   長角皿  0 織部・青海波   copper green poured over one end, iron waves come in from the far corner
                 1 染付・鯛       a sea bream leaping over the surf, in cobalt
                 2 鼠志野・白梅   a grey Shino, a white plum's branch left out of it
                 3 瑠璃・渦       deep blue, whirlpools and the current between them trailed on in white slip
  Wide   大皿    0 刷毛目・麻の葉 white slip swept over brown clay, hemp leaves in cobalt thinning out from a corner
                 1 染付・縁波     scales of sea all round its rim, its middle bare
                 2 黒釉・一文字   black, one great stroke of white
  Round  丸皿    0 藍・麻の葉半月 a crescent of hemp leaves, white on indigo
                 1 織部・鎬       green, its rim fluted like a chrysanthemum, the glaze lying deep in the flutes
                 2 粉引・椿       white slip, a red camellia at its edge
                 3 斑唐津         a straw-ash glaze, milk and blue, run off its edge to the clay
  Mame   豆皿    0 網目, 1 赤絵の鯛, 2 麦藁手, 3 千鳥に波 (white on indigo), 4 黄瀬戸

How it's painted: what's under the glaze (cobalt, iron, the coloured glazes) is a thickness, and the clay's white is seen through it (Beer's law:
`Face.pig`), so a wash is pale where it's thin and deep where it pooled, as on the real thing; what's on it (slip, enamel) covers. Every plate then
has its form shaded in: the glaze lying a shade deeper in the round of its well, the lip where it ran thin and the iron-brown shows.

No bpy in it but what foodkit takes in.
"""
import math

import numpy as np

from foodkit import cells, crc, fbm, mix, noise, smooth

F32 = np.float32
TAU = 2 * math.pi

# =====================================================================
# The shapes: their outlines (metres; the round ones 0.26 across as they're made, drawn smaller)
# =====================================================================
# (half its length, half its width, its corners' round, how far its long sides bow out, points a corner)
CORNERED = {"Long": (0.195, 0.075, 0.030, 0.003, 3), "Wide": (0.205, 0.1225, 0.050, 0.0, 4)}
BOWED = ("Long",)                       # (a point in the middle of each long side)
ROUND_POINTS = {"Round": 16, "Mame": 12}
R = 0.13
# (the drawn sizes: the round ones' picture is 0.26 across whatever size they're drawn: this many of its metres to one as it's seen)
GROWN = {"Round": 0.26 / 0.21, "Mame": 0.26 / 0.145}


def half_of(kind):
    return CORNERED[kind][:2] if kind in CORNERED else (R, R)


def points(kind):
    """the outline's points and the way in from each (unit), anticlockwise from above"""
    out = []
    if kind not in CORNERED:
        m = ROUND_POINTS[kind]
        for i in range(m):
            t = TAU * i / m
            out.append(((R * math.cos(t), R * math.sin(t)), (-math.cos(t), -math.sin(t))))
        return out
    a, b, r, bow, per = CORNERED[kind]
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        cx, cy = sx * (a - r), sy * (b - bow - r)
        for i in range(per):
            t = (k + i / (per - 1)) * math.pi / 2
            out.append(((cx + r * math.cos(t), cy + r * math.sin(t)), (-math.cos(t), -math.sin(t))))
        if k % 2 == 0 and kind in BOWED:
            out.append(((0.0, sy * b), (0.0, -sy)))
    return out


def inset(kind, x, y):
    """how far in from its outline a point is (metres; under 0 outside): from the nearest of its straight edges, as it's made; on a round one, from 1.2
    cm in to 2.4 less and less so, a true round from there on (its bare middle and its rings had corners)"""
    p = [q for q, _ in points(kind)]
    e = None
    for (ax, ay), (bx, by) in zip(p, p[1:] + p[:1]):
        long_ = math.hypot(bx - ax, by - ay)
        d = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long_
        e = d if e is None else np.minimum(e, d)
    if kind not in CORNERED:
        t = np.clip((e - 0.012) / 0.012, 0.0, 1.0)
        e = e + (min(math.hypot(ax, ay) for ax, ay in p) * math.cos(math.pi / len(p)) - np.hypot(x, y) - e) * t * t * (3 - 2 * t)
    return e


# =====================================================================
# The colours: what each takes out of the light a unit thick (over white; Beer's law, in the picture's own values)
# =====================================================================
C = lambda *v: np.asarray(v, F32)        # noqa: E731
COBALT = C(2.05, 1.46, 0.60)             # 呉須: a pale harebell where it's thin, navy where it's thick
IRON = C(1.30, 2.05, 2.65)               # 鉄絵: straw, rust, near black
COPPER = C(1.62, 0.84, 1.62)             # 織部の緑: leaf green, bottle green
LAPIS = C(2.45, 1.62, 0.62)              # 瑠璃
WHITE = C(0.950, 0.953, 0.940)           # porcelain's
CREAM = C(0.925, 0.885, 0.785)           # stoneware's under a clear glaze
SLIP = C(0.955, 0.940, 0.900)            # 白化粧
CLAY_LIP = C(0.375, 0.215, 0.120)        # 縁錆: the iron-brown of the lip


class Face:
    """a plate's face from above: x along it (its customer's right), y away from its customer, `e` in from its outline (metres), painted `fine` times
    as fine as it goes out, `w` by `h` pixels with `pad` from the cell's edge to the outline"""

    def __init__(self, name, w, h, pad, fine=2):
        self.name, self.kind, self.i = name, name[:name.index("Plate")], int(name[-1])
        self.seed = crc(name) % 9973
        self.w, self.h = w * fine, h * fine
        a, b = half_of(self.kind)
        self.a, self.b = a, b
        sx, sy = 2 * a / (w - 2 * pad), 2 * b / (h - 2 * pad)
        self.px = max(sx, sy) / fine
        xs = ((np.arange(self.w) + 0.5) / fine - w / 2) * sx
        ys = -((np.arange(self.h) + 0.5) / fine - h / 2) * sy
        self.x, self.y = np.meshgrid(xs.astype(F32), ys.astype(F32))
        self.e = inset(self.kind, self.x, self.y).astype(F32)
        self.k = GROWN.get(self.kind, 1.0)   # (a millimetre as it's seen is `k` of them here)
        self.m = 0.001 * self.k
        self.r, self.t = np.hypot(self.x, self.y), np.arctan2(self.y, self.x)
        self.p = np.stack([self.x, self.y, np.full_like(self.x, self.seed * 0.01)], -1)
        self.base = np.zeros((self.h, self.w, 3), F32) + WHITE
        self.ab = np.zeros((self.h, self.w, 3), F32)
        self.up = np.zeros((self.h, self.w), F32)        # (metres, over the glaze's own face)
        self.rough = np.full((self.h, self.w), 0.22, F32)
        self.over = []                                    # (what's on the glaze: colour, cover)
        self.zero = np.zeros((self.h, self.w), F32)

    # ---- noise in the plate's own metres
    def n(self, f, s=0, o=4):
        return fbm(self.p, f / self.k, self.seed + s, o)

    def crackle(self, f, s=0):
        """the glaze's fine cracks (貫入), 0..1: a net of them, bent, here and there fainter"""
        bent = np.stack([self.n(90, 71, 3), self.n(90, 73, 3), 0 * self.x], -1) - 0.5
        q = self.p + bent * 0.0062 * self.k
        d1, d2, _ = cells(q * C(1, 1, 0), f / self.k, self.seed + s)
        return smooth(0.060, 0.0, d2 - d1) * smooth(0.34, 0.72, self.n(30, 75 + s, 3))

    # ---- shapes, as how far in they are (metres, + inside)
    def _box(self, x0, x1, y0, y1):
        cx, cy = np.searchsorted(self.x[0], (x0, x1)), np.searchsorted(-self.y[:, 0], (-y1, -y0))
        return (slice(cy[0], cy[1]), slice(cx[0], cx[1])) if cx[0] < cx[1] and cy[0] < cy[1] else None

    def chain(self, pts, wide):
        """a brush's stroke through `pts`, `wide(q)` across at q (0..1) along it: how far in each pixel is, how far along it"""
        pts = np.asarray(pts, np.float64)
        n = len(pts) - 1
        most = max(float(wide(q)) for q in np.linspace(0, 1, 9)) / 2 + 5 * self.px
        sd, along = np.full((self.h, self.w), -1.0, F32), self.zero.copy()
        for i in range(n):
            (ax, ay), (bx, by) = pts[i], pts[i + 1]
            sl = self._box(min(ax, bx) - most, max(ax, bx) + most, min(ay, by) - most, max(ay, by) + most)
            if sl is None:
                continue
            px, py = self.x[sl] - ax, self.y[sl] - ay
            dx, dy = bx - ax, by - ay
            t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy + 1e-14), 0, 1)
            q = (i + t) / n
            d = wide(q) / 2 - np.hypot(px - dx * t, py - dy * t)
            near = d > sd[sl]
            sd[sl] = np.where(near, d, sd[sl])
            along[sl] = np.where(near, q, along[sl])
        return sd, along

    def blob(self, pts):
        """a closed shape through `pts`: how far in each pixel is"""
        p = np.asarray(pts, np.float64)
        m = 6 * self.px
        out = np.full((self.h, self.w), -1.0, F32)
        sl = self._box(p[:, 0].min() - m, p[:, 0].max() + m, p[:, 1].min() - m, p[:, 1].max() + m)
        if sl is None:
            return out
        X, Y = self.x[sl], self.y[sl]
        d, wind = np.full(X.shape, 9.0, F32), np.zeros(X.shape, bool)
        for (ax, ay), (bx, by) in zip(p, np.roll(p, -1, 0)):
            px, py, dx, dy = X - ax, Y - ay, bx - ax, by - ay
            t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy + 1e-14), 0, 1)
            d = np.minimum(d, np.hypot(px - dx * t, py - dy * t))
            if ay != by:
                wind ^= ((ay > Y) != (by > Y)) & (px < (Y - ay) * dx / dy)
        out[sl] = np.where(wind, d, -d)
        return out

    def disc(self, x, y, r):
        return r - np.hypot(self.x - x, self.y - y)

    def cut(self, sd):
        """how much of a pixel a shape covers"""
        return np.clip(sd / self.px + 0.5, 0, 1).astype(F32)

    # ---- laying it on
    def pig(self, k, thick):
        self.ab += np.maximum(thick, 0)[..., None] * k

    def ink(self, pts, w0, w1=None, belly=0.0, d=1.0, s=0, dry=0.0):
        """a brush's stroke, how thick the colour lies in it: fuller where it began and at its sides, run dry toward its end by `dry`"""
        w1 = w0 if w1 is None else w1
        sd, q = self.chain(pts, lambda t: w0 + (w1 - w0) * t + belly * np.sin(math.pi * np.clip(t, 0, 1)))
        on = self.cut(sd)
        if not on.any():
            return on
        lay = 0.80 + 0.34 * (self.lines_n(s) - 0.35) + 0.20 * np.exp(-np.abs(sd) / (0.0006 * self.k)) + 0.12 * np.exp(-((q - 0.03) / 0.08) ** 2)
        if dry:
            lay = lay * smooth(q * dry - 0.10, q * dry + 0.16, self.lines_n(s + 1) + 0.12)
        return on * lay * d

    def lines_n(self, s):
        got = getattr(self, "_ln", {})
        if s not in got:
            got[s] = self.n(140, 300 + s, 3)
            self._ln = got
        return got[s]

    def wash(self, sd, d=0.35, s=0, soft=0.0, edge=0.5):
        """a wash let into a shape (濃み): a tide line at its edge, cloudy inside"""
        on = self.cut(sd) if not soft else smooth(-soft, soft, sd)
        return on * d * (0.72 + 0.62 * (self.lines_n(40 + s) - 0.42) + edge * np.exp(-np.abs(sd) / (0.0009 * self.k)))

    def cover(self, colour, on):
        self.over.append((colour if hasattr(colour, "shape") and colour.ndim == 3 else C(*colour), np.clip(on, 0, 1)))

    def bled(self, d, r=2, much=0.22):
        """the colour drawn out a hair into the glaze round every line"""
        return np.maximum(d, blur(d, r * 2) * 0.9) * (1 - much) + blur(d, r * 5) * much

    # ---- what every plate has: its form, the glaze lying in it, its lip
    def lip(self, wide=0.0024, colour=CLAY_LIP, much=0.92, ragged=0.55, soft=0.0010):
        """the glaze run thin over its edge, the iron-brown clay come through (縁錆)"""
        w = wide * self.k * (1 + ragged * 2 * (self.n(46, 80, 3) - 0.5))
        self.cover(colour, smooth(w + soft * self.k, w - soft * self.k * 0.4, self.e) * much)
        self.cover(mix(C(*colour), C(0.72, 0.55, 0.38), 0.55), np.exp(-((self.e - w - soft * self.k) / (0.0011 * self.k)) ** 2) * 0.35 * much)

    def pooled(self, k, d=0.16, at=0.0118, wide=0.0042):
        """the glaze lying deeper in the round of its well"""
        self.pig(k, d * np.exp(-((self.e - at * self.k) / (wide * self.k)) ** 2) * (0.8 + 0.4 * self.n(22, 82, 2)))

    def done(self):
        col = self.base * np.exp(-self.ab)
        for colour, on in self.over:
            col = mix(col, colour, on)
        self.col = np.clip(col, 0, 1).astype(F32)
        return self


def blur(a, r):
    """a soft edge `r` pixels wide (two boxes)"""
    r = int(max(1, r))
    for axis in (0, 1):
        for _ in range(2):
            c = np.cumsum(np.concatenate([np.zeros_like(np.take(a, [0], axis)), a], axis, dtype=np.float64), axis)
            n = a.shape[axis]
            i = np.arange(n)
            lo, hi = np.maximum(i - r, 0), np.minimum(i + r + 1, n)
            shape = [1, 1]
            shape[axis] = n
            a = ((np.take(c, hi, axis) - np.take(c, lo, axis)) / (hi - lo).reshape(shape)).astype(F32)
    return a


def bend(x0, y0, x1, y1, x2, y2, n=14):
    return [((1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2) for t in np.linspace(0, 1, n)]


def spline(pts, n=8, closed=False):
    """a smooth line through `pts` (Catmull-Rom), `n` steps between each two"""
    p = np.asarray(pts, np.float64)
    q = np.concatenate([p[-1:], p, p[:2]]) if closed else np.concatenate([2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]])
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
        for t in np.arange(n) / n:
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed:
        out.append(q[-2])
    return np.asarray(out)


# =====================================================================
# The patterns
# =====================================================================
def seigaiha(x, y, r):
    """青海波: how far out from its own middle each point is on the scale that's uppermost there (0..1), its row and its place along it"""
    dy = r * 0.5
    q, row, col = np.full(x.shape, 9.0, F32), np.zeros(x.shape, F32), np.zeros(x.shape, F32)
    lo = np.floor((y - r) / dy).astype(int)
    for j in range(6):
        k = lo + j
        cy = k * dy
        off = np.where(k % 2 == 0, 0.0, r)
        c = np.round((x - off) / (2 * r))
        d = np.hypot(x - (c * 2 * r + off), y - cy) / r
        new = (d <= 1) & (q > 1)
        q, row, col = np.where(new, d, q), np.where(new, k, row), np.where(new, c * 2 + (k % 2), col)
    return q, row, col


def asanoha(x, y, a):
    """麻の葉 (an equilateral lattice `a` a side, each of its triangles in three from its middle): how far each point is from the nearest line, which of the
    six ways its facet looks, and its star's middle's place"""
    h = a * math.sqrt(3) / 2
    v = y / h
    u = x / a - v / 2
    iu, iv = np.floor(u), np.floor(v)
    fu, fv = u - iu, v - iv
    flip = fu + fv > 1
    l1 = np.where(flip, 1 - fu, fu)
    l2 = np.where(flip, 1 - fv, fv)
    l0 = 1 - l1 - l2
    s = np.stack([l0, l1, l2], -1)
    least = np.argmin(s, -1)
    edge = np.min(s, -1) * h
    # (the spokes from its middle to its corners: between the two that are least there)
    q = np.sort(s, -1)
    spoke = (q[..., 1] - q[..., 0]) * a / 2 * 1.0
    return np.minimum(edge, spoke), least + 3 * flip, (iu, iv)


# =====================================================================
# The paintings
# =====================================================================
def fish(f, at, size, turn, bow, way=1):
    """a sea bream (鯛) in brush and wash: its parts as shapes in the plate's metres, `size` from its snout to the fork of its tail, turned `turn`, its back
    arched by `bow`, swimming to its left (way 1) or its right"""
    c, s = math.cos(turn), math.sin(turn)

    def put(pts):
        p = np.asarray(pts, np.float64)
        x, y = p[:, 0] - 0.5, p[:, 1] + bow * ((p[:, 0] - 0.45) ** 2) * 4
        x = x * size * way
        y = y * size
        return np.stack([at[0] + x * c - y * s, at[1] + x * s + y * c], -1)
    body = put(spline([(0.0, 0.015), (0.045, 0.10), (0.11, 0.185), (0.21, 0.245), (0.34, 0.255), (0.50, 0.215), (0.66, 0.135), (0.80, 0.066), (0.885, 0.052),
                       (0.885, -0.030), (0.80, -0.046), (0.66, -0.095), (0.50, -0.140), (0.33, -0.165), (0.18, -0.150), (0.075, -0.095), (0.022, -0.035)], 6, True))
    tail = put(spline([(0.865, 0.050), (0.93, 0.130), (1.06, 0.255), (1.045, 0.130), (0.985, 0.012), (1.035, -0.110), (1.045, -0.235), (0.925, -0.115), (0.865, -0.030)], 5, True))
    dorsal = put([(0.215, 0.240), (0.235, 0.335), (0.275, 0.318), (0.300, 0.385), (0.340, 0.350), (0.375, 0.400), (0.415, 0.350), (0.455, 0.385), (0.490, 0.325), (0.535, 0.345),
                  (0.570, 0.275), (0.620, 0.275), (0.655, 0.205), (0.720, 0.190), (0.745, 0.100), (0.600, 0.165), (0.460, 0.225), (0.330, 0.250)])
    anal = put([(0.520, -0.130), (0.560, -0.225), (0.600, -0.190), (0.640, -0.215), (0.680, -0.155), (0.735, -0.140), (0.745, -0.068), (0.640, -0.098)])
    pelvic = put(spline([(0.285, -0.160), (0.330, -0.235), (0.430, -0.290), (0.420, -0.215), (0.365, -0.155)], 4, True))
    breast = put(spline([(0.265, 0.000), (0.335, 0.020), (0.455, -0.030), (0.525, -0.110), (0.430, -0.105), (0.320, -0.075), (0.262, -0.040)], 4, True))
    return dict(put=put, body=body, tail=tail, dorsal=dorsal, anal=anal, pelvic=pelvic, breast=breast, size=size, way=way, turn=turn)


def bream(f, F, k, line=1.0, wash=0.30, scale=0.030, s=0):
    """the fish drawn in the colour `k`: fins, body, scales, gill, eye"""
    m, put, size = f.m, F["put"], F["size"]
    inner = lambda a, b, n=9: put(np.stack([np.linspace(a[0], b[0], n), np.linspace(a[1], b[1], n)], -1))        # noqa: E731
    body = f.blob(F["body"])
    d = f.zero.copy()
    fins = [f.blob(F[n]) for n in ("tail", "dorsal", "anal", "pelvic")]
    for q in fins:
        q = np.where(body > 0, -1, q)
        d = np.maximum(d, f.wash(q, wash * 1.1, s + 1))
        d = np.maximum(d, f.cut(q) * f.cut(1.5 * m * line - q) * 1.0)
    # (its fins' rays)
    rays = f.zero.copy()
    for a, b in [((0.90, 0.03), (1.02, 0.20)), ((0.90, 0.02), (1.005, 0.11)), ((0.90, 0.0), (0.99, -0.01)), ((0.90, -0.01), (1.00, -0.10)), ((0.90, -0.02), (1.01, -0.18))] + \
                [((0.25 + 0.072 * j, 0.245 - 0.02 * max(0, j - 2) ** 1.3), (0.275 + 0.076 * j, 0.37 - 0.034 * max(0, j - 2) ** 1.25)) for j in range(6)] + \
                [((0.56, -0.13), (0.575, -0.20)), ((0.62, -0.11), (0.64, -0.19)), ((0.68, -0.09), (0.70, -0.14)), ((0.33, -0.17), (0.40, -0.26))]:
        rays = np.maximum(rays, f.ink(inner(a, b), 0.9 * m * line, 0.5 * m * line, d=0.9, s=s))
    d = np.maximum(d, rays * (body < 0))
    # (its body: the back deep, the belly bare; scales over it, fainter toward the belly)
    B = np.asarray(F["body"])
    mid = B.mean(0)
    c, sn = math.cos(F["turn"]), math.sin(F["turn"])
    lx, ly = (f.x - mid[0]) * c + (f.y - mid[1]) * sn, -(f.x - mid[0]) * sn + (f.y - mid[1]) * c
    back = smooth(-0.10 * size, 0.20 * size, ly)
    on = f.cut(body)
    d = np.where(body > 0, 0, d)
    d = d + on * wash * (0.12 + 1.55 * back ** 1.6) * (0.75 + 0.5 * f.lines_n(41 + s))
    head = f.blob(np.concatenate([put(spline([(0.245, 0.250), (0.285, 0.150), (0.290, 0.020), (0.235, -0.155)], 6)), put([(0.0, -0.30), (-0.12, 0.0), (0.0, 0.33)])]))
    q, _, _ = seigaiha(ly, lx * F["way"], scale * size * 1.55)
    sc = np.clip((0.55 * m * line - np.abs(q - 0.93) * scale * size * 1.55) / f.px + 0.5, 0, 1) * smooth(-0.13 * size, 0.02 * size, ly) * smooth(0.40 * size, 0.30 * size, lx * F["way"])
    d = d + on * sc * 0.75 * (head < 0) * (body > 1.6 * m)
    d = np.maximum(d, on * f.cut(1.9 * m * line - body) * (0.95 + 0.25 * back))
    # (its gill, cheek, mouth, the breast fin, the eye)
    d = np.maximum(d, on * f.ink(put(spline([(0.245, 0.225), (0.283, 0.140), (0.288, 0.030), (0.240, -0.120)], 8)), 2.0 * m * line, 1.1 * m * line, 0.9 * m, d=1.05, s=s))
    d = np.maximum(d, on * f.ink(put(spline([(0.190, 0.120), (0.215, 0.040), (0.180, -0.060)], 6)), 1.1 * m * line, 0.6 * m * line, d=0.8, s=s))
    d = np.maximum(d, on * f.ink(put(spline([(0.000, -0.004), (0.040, -0.020), (0.082, -0.012)], 6)), 1.4 * m * line, 0.8 * m * line, d=1.0, s=s))
    br = f.blob(F["breast"])
    d = np.where(br > 0, np.minimum(d, 0.10), d)
    d = np.maximum(d, f.wash(br, wash * 0.8, s + 2))
    d = np.maximum(d, f.cut(br) * f.cut(1.3 * m * line - br))
    for a, b in (((0.30, -0.01), (0.47, -0.075)), ((0.30, -0.03), (0.43, -0.09)), ((0.31, 0.005), (0.49, -0.055))):
        d = np.maximum(d, f.cut(br) * f.ink(inner(a, b), 0.8 * m * line, 0.4 * m * line, d=0.8, s=s))
    ex, ey = put([(0.118, 0.082)])[0]
    eye = f.disc(ex, ey, 0.030 * size)
    d = np.where(eye > 0, 0.0, d)
    d = np.maximum(d, f.cut(eye) * f.cut(1.2 * m * line - eye))
    d = np.maximum(d, f.cut(f.disc(ex, ey, 0.0165 * size)) * 1.35)
    f.pig(k, d)
    return d, body


def long_oribe(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(CREAM * 0.955, CREAM * 1.025, smooth(0.28, 0.70, f.n(26, 1)))
    f.up = 0.00016 * (f.n(60, 2) - 0.5)
    ck = f.crackle(230, 5)
    f.pig(IRON, ck * 0.075)
    f.up -= 0.00007 * ck
    # (the sea in iron, up from the far corner and thinning out: whole scales, some washed in, some left; the brush pressed on the outer line)
    r = 0.0205
    q, row, col = seigaiha(f.x - 0.004, f.y + 0.071, r)
    reach = (f.x - 0.020) / 0.150 - (f.y + 0.062) / 0.118
    who = noise(np.stack([row * 1.7, col * 1.3, 0 * row], -1), 1.0, 9)
    own = smooth(0.05, 0.34, reach + 0.22 * (who - 0.5))
    d = f.zero.copy()
    for at, w in ((0.965, 1.9), (0.735, 1.15), (0.505, 1.0)):
        d = np.maximum(d, np.clip((w * m / 2 - np.abs(q - at) * r) / f.px + 0.5, 0, 1) * (0.92 if at > 0.9 else 0.78))
    d = np.maximum(d, np.clip((0.27 - q) * r / f.px + 0.5, 0, 1) * 0.86)
    fill = (who > 0.56) * 0.24 * (0.6 + 0.7 * q) + (who < 0.30) * 0.62 * smooth(0.30, 0.95, q)
    d = np.maximum(d, fill * (q < 0.95)) * (0.80 + 0.42 * (f.lines_n(2) - 0.4))
    f.pig(IRON, f.bled(d * own, 1) * (f.e > 0.4 * m))
    # (the green, poured over its left end: a slow edge aslant, runs out of it with fat round ends)
    # (dipped aslant: a slow edge, two broad tongues of it run on, round at their ends)
    edge = -0.080 + 0.42 * f.y + 0.004 * np.sin(f.y * 52 + 0.6) + 0.005 * (f.n(34, 11, 2) - 0.5)
    t = (edge - f.x) * 0.92
    for y, long, w in ((0.034, 0.034, 11.5), (-0.022, 0.021, 9.0)):
        x1 = -0.080 + 0.42 * y + long - w * m
        off = f.y - y - 0.05 * (f.x - x1)
        t = smax(t, w * m - np.hypot(off * (1 - 0.35 * smooth(0.0, -0.030, f.x - x1)), np.maximum(f.x - x1, 0)), 0.0100)
    copper(f, t, s=0)
    f.pooled(IRON, 0.07)
    f.lip()


def smax(a, b, k):
    """the greater of two, let into one another over `k`"""
    h = np.clip(0.5 + 0.5 * (a - b) / k, 0, 1)
    return b * (1 - h) + a * h + k * h * (1 - h)


def copper(f, t, s=0, deep=1.0):
    """the green glaze where `t` (metres in from its edge) is over 0: thin at its very edge, a thick dark roll just in from it, streaked the way it ran, a milky
    blue where it's thickest, rust where it's thin on the lip"""
    on = smooth(-0.0004, 0.0008, t)
    streak = 0.6 * fbm(f.p * C(1, 3.2, 1), 30, f.seed + 13 + s, 4) + 0.4 * f.n(85, 17 + s, 3)
    pool = 0.70 + 0.95 * (streak - 0.5) + 0.62 * np.exp(-((t - 0.0030) / 0.0026) ** 2) + 0.85 * (f.n(15, 14 + s, 3) - 0.5) + 0.35 * np.exp(-((f.e - 0.0118) / 0.0045) ** 2)
    pool = np.clip(pool, 0.16, 1.9) * (1 - 0.62 * smooth(0.0085, 0.0012, f.e)) * deep
    f.pig(COPPER, on * pool)
    f.pig(IRON, on * 0.20 * smooth(0.0072, 0.001, f.e))
    f.cover((0.30, 0.50, 0.46), on * smooth(0.55, 0.80, f.n(36, 15 + s, 3)) * smooth(0.75, 1.25, pool) * 0.42)
    f.cover((0.86, 0.87, 0.74), smooth(-0.0036, -0.0004, t) * 0.55 * (1 - on))
    f.up += on * (0.00045 * smooth(0, 0.003, t) + 0.00028 * (pool - 0.6))
    f.rough = mix(f.rough, 0.12, on)


def long_tai(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(WHITE * 0.972, WHITE * 1.018, smooth(0.25, 0.7, f.n(14, 1)))
    f.rough[:] = 0.13
    # (the surf under it: three swells, each its crest curled over and combed, the wash deep under the crest and let out to nothing)
    d = f.zero.copy()
    front = f.zero.copy()
    for j, (x0, y0, x1, amp, ph, deep) in enumerate(((-0.075, -0.036, 0.215, 0.0085, 0.4, 0.62), (-0.120, -0.052, 0.215, 0.0075, 2.3, 0.80), (-0.170, -0.066, 0.215, 0.0050, 4.0, 0.95))):
        xs = np.linspace(x0, x1, 60)
        rise = lambda x, x0=x0, x1=x1, y0=y0, amp=amp, ph=ph: y0 + (x - x0) * 0.045 * smooth(x0, x1, x) + amp * np.sin((x - x0) * 58 + ph) * smooth(x0, x0 + 0.05, x)   # noqa: E731
        top = rise(f.x) - f.y
        wet = smooth(-0.0002, 0.0002, top) * smooth(x0, x0 + 0.02, f.x)
        d = np.where(wet > 0.5, 0, d)
        swell = wet * deep * (0.16 + 0.55 * np.exp(-np.clip(top, 0, 1) / 0.0075)) * (0.75 + 0.6 * (f.lines_n(5) - 0.3))
        d = np.maximum(d, swell)
        line = f.ink(np.stack([xs, rise(xs)], -1), 1.2 * m, 2.5 * m, 0.6 * m, d=1.05, s=1)
        d = np.maximum(d, line)
        for g in (0.0052, 0.0100):
            d = np.maximum(d, wet * f.ink(np.stack([xs[6:], rise(xs[6:]) - g], -1), 0.5 * m, 1.1 * m, d=0.62, s=2))
        front = np.maximum(front, wet)
    F = fish(f, (0.092, 0.0060), 0.140, -0.30, 0.17)
    body = f.blob(F["body"])
    hide = smooth(-0.0014, -0.0004, np.maximum.reduce([body] + [f.blob(F[n]) for n in ("tail", "dorsal", "anal", "pelvic")])) * (1 - 0.0 * front)
    f.pig(COBALT, f.bled(d * (1 - hide), 1))
    bream(f, F, COBALT, line=1.05, wash=0.42)
    # (spray off it)
    drops = f.zero.copy()
    for x, y, r in ((-0.010, -0.018, 2.0), (-0.020, -0.006, 1.3), (-0.032, -0.022, 1.5), (0.160, -0.012, 1.7), (0.172, 0.000, 1.1), (0.004, -0.026, 1.2), (-0.046, -0.030, 1.0)):
        drops = np.maximum(drops, f.cut(f.disc(x, y, r * m)) * 0.85)
    f.pig(COBALT, drops)
    # (two lines round it inside its rim)
    f.pig(COBALT, np.clip((0.55 * m - np.abs(f.e - 12.4 * m)) / f.px + 0.5, 0, 1) * 0.55 * (0.7 + 0.6 * f.lines_n(6)))
    f.pooled(COBALT, 0.075)
    f.lip()


def long_shino(f):
    m = f.m
    grey = mix(C(0.560, 0.520, 0.505), C(0.455, 0.415, 0.405), smooth(0.25, 0.75, f.n(13, 1, 5)))
    # (火色: warm where the glaze is thin, at its edge and in clouds)
    warm = np.clip(smooth(0.034, 0.002, f.e + 0.016 * (f.n(26, 3, 4) - 0.5)) * 0.85 + smooth(0.50, 0.95, f.n(9, 4, 5)) * 0.40, 0, 1)
    f.base = mix(grey, C(0.740, 0.520, 0.420), warm * 0.70).astype(F32)
    # (ゆず肌: the pitted skin of thick Shino)
    d1, _, who = cells(f.p * C(1, 1, 0), 215, f.seed + 2)
    pit = smooth(0.24, 0.08, d1) * (who > 0.45)
    f.up = 0.00018 * (f.n(75, 2) - 0.5) - 0.00016 * pit
    f.cover((0.36, 0.25, 0.21), pit * 0.30)
    f.rough[:] = 0.34
    # (the branch, left white: up from the near left corner, along the back, twigs off it)
    white = f.zero.copy()
    bough = spline([(-0.200, -0.052), (-0.163, -0.030), (-0.140, 0.004), (-0.108, 0.026), (-0.060, 0.039), (-0.005, 0.046), (0.050, 0.056), (0.086, 0.052)], 8)
    knots = 1 + 0.34 * np.sin(np.linspace(0, 1, 9) * 40)
    sd, q = f.chain(bough, lambda t: (0.0098 * (1 - t) ** 1.25 + 0.0019) * (1 + 0.22 * np.sin(np.asarray(t) * 46) * (1 - np.asarray(t))))
    white = np.maximum(white, f.cut(sd) * smooth(q * 0.9 - 0.42, q * 0.9 + 0.10, f.lines_n(3) + 0.10))
    twigs = [spline([(-0.146, -0.006), (-0.120, -0.016), (-0.098, -0.034), (-0.090, -0.052)], 7), spline([(-0.100, 0.029), (-0.080, 0.052), (-0.072, 0.068)], 7),
             spline([(-0.030, 0.043), (-0.002, 0.028), (0.026, 0.022)], 7), spline([(0.150, -0.070), (0.158, -0.038), (0.176, -0.014)], 7)]
    for w, tw in zip((4.0, 3.2, 2.6, 3.4), twigs):
        sd, q = f.chain(tw, lambda t, w=w: w * m * (1 - 0.62 * np.asarray(t)))
        white = np.maximum(white, f.cut(sd))
    f.cover((0.945, 0.915, 0.870), white * 0.95)
    f.up += white * 0.00022
    # (its flowers: five round petals, a hair of the grey between them, iron threads and dots in the middle; buds)
    for x, y, q, a in ((-0.150, 0.026, 1.18, 0.3), (-0.108, -0.026, 1.02, 1.0), (-0.062, 0.050, 1.08, 0.1), (0.030, 0.036, 0.92, 0.7), (0.172, -0.030, 1.10, 0.5), (-0.170, -0.016, 0.72, 0.9)):
        plum(f, x, y, 0.0093 * q, a, (0.965, 0.942, 0.905))
    for x, y, q in ((-0.090, -0.056, 4.2), (-0.070, 0.069, 3.8), (0.091, 0.051, 4.4), (0.066, 0.060, 3.4), (0.180, -0.006, 3.8), (-0.036, 0.055, 3.2), (0.010, 0.050, 3.2)):
        f.cover((0.955, 0.930, 0.890), f.cut(f.disc(x, y, q * m)))
        f.cover((0.42, 0.22, 0.15), f.cut(f.disc(x - 0.3 * q * m, y - 0.75 * q * m, 0.36 * q * m)) * 0.8)
    f.lip(0.0030, C(0.50, 0.27, 0.17), 0.85)


def plum(f, x, y, u, a, colour, heart=(0.46, 0.23, 0.14), thread=1.0):
    """a plum's flower (梅), its petals `u` round"""
    m = f.m
    on = f.zero.copy()
    for p in range(5):
        w = a + TAU * p / 5
        c = f.disc(x + 1.02 * u * math.cos(w), y + 1.02 * u * math.sin(w), u * 0.86)
        on = np.maximum(on, f.cut(c))
    on = np.maximum(on, f.cut(f.disc(x, y, u * 0.75)))
    gap = f.zero.copy()
    for p in range(5):
        w = a + TAU * (p + 0.5) / 5
        gap = np.maximum(gap, f.cut(f.chain([(x + 0.55 * u * math.cos(w), y + 0.55 * u * math.sin(w)), (x + 1.7 * u * math.cos(w), y + 1.7 * u * math.sin(w))], lambda t: 0.85 * m + 0 * np.asarray(t))[0]))
    f.cover(colour, on * (1 - 0.55 * gap))
    # (each petal a breath darker toward the middle)
    f.cover(mix(C(*colour), C(*heart), 0.35), on * smooth(1.25 * u, 0.2 * u, np.hypot(f.x - x, f.y - y)) * 0.5)
    th = f.zero.copy()
    for p in range(10):
        w = a + 0.2 + TAU * p / 10
        e = (0.72 + 0.16 * (p % 2)) * u
        th = np.maximum(th, f.cut(f.chain([(x, y), (x + e * math.cos(w), y + e * math.sin(w))], lambda t: 0.62 * m * thread + 0 * np.asarray(t))[0]))
        th = np.maximum(th, f.cut(f.disc(x + (e + 0.5 * m) * math.cos(w), y + (e + 0.5 * m) * math.sin(w), 0.95 * m * thread)))
    th = np.maximum(th, f.cut(f.disc(x, y, 0.19 * u)))
    f.cover(heart, th * 0.92)
    f.up += on * 0.00025


def stream(f, eddies, step):
    """観世水: water wound up in ovals that open out into the current either side. How far each point is from the nearest of its lines, and which it is"""
    X = [e[0] for e in eddies]
    # (the current's own middle, from one eddy's to the next)
    mid = np.interp(f.x, [X[0] - 0.09, *X, X[-1] + 0.09], [eddies[0][1] - 0.006, *[e[1] for e in eddies], eddies[-1][1] + 0.008]).astype(F32)
    mid = blur(np.broadcast_to(mid[:1], (3, f.w)).copy(), int(0.018 / f.px))[1][None] + 0.0022 * np.sin(f.x * 46 + 0.7)
    y = f.y - mid
    out, wound, tx, ty = (np.zeros_like(y) for _ in range(4))
    for x, _, big, way in eddies:
        u = (f.x - x) / big
        out = out + big * u * np.exp(-u * u / 6.5)
        # (two lines wound together, a broad one and a thin: two on at each turn, so they meet themselves right round it)
        rr = np.maximum((f.x - x) ** 2 + y * y, 1e-7)
        wound = wound + way * np.arctan2(y, f.x - x) / math.pi
        tx, ty = tx - way * y / rr / math.pi, ty + way * (f.x - x) / rr / math.pi
    r = np.hypot(y, out) / step
    n = r + wound
    gy, gx = np.gradient(r, f.px)
    return np.abs(n - np.round(n)) / np.maximum(np.hypot(gx + tx, -gy + ty), 0.05 / step), np.round(n)


def long_uzu(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(WHITE * 0.96, WHITE, smooth(0.25, 0.7, f.n(14, 1)))
    deep = 1.00 + 0.62 * (f.n(16, 3, 4) - 0.5) + 0.32 * (f.n(70, 4, 3) - 0.5) - 0.22 * smooth(-0.05, 0.14, f.x) + 0.30 * np.exp(-((f.e - 0.0118) / 0.005) ** 2)
    deep = deep * (1 - 0.50 * smooth(0.0080, 0.0012, f.e))
    f.pig(LAPIS, deep)
    f.rough[:] = 0.13
    # (the slip trailed on: broad and thin by turns, let go to nothing over the plate's middle, where the food lies)
    d, n = stream(f, ((-0.112, 0.004, 0.0300, 1), (0.124, -0.008, 0.0240, 1)), 0.0082)
    wide = np.take(C(3.4, 1.7), np.mod(n, 2).astype(int)) * m
    wide = wide * (0.82 + 0.45 * (f.n(24, 6, 2) - 0.3))
    keep = smooth(0.026, 0.062, np.abs(f.x - 0.006) + 0.030 * (f.n(18, 7, 2) - 0.5) + 0.30 * np.maximum(np.abs(f.y) - 0.036, 0))
    w = wide * keep - 0.25 * m
    slip = np.clip((w / 2 - d) / f.px + 0.5, 0, 1) * (w > 0)
    for x, y, r in ((-0.050, 0.020, 2.0), (-0.036, 0.008, 1.4), (-0.040, -0.024, 1.7), (0.052, -0.030, 1.8), (0.060, 0.002, 1.3), (0.044, 0.018, 1.2), (-0.026, -0.010, 1.1), (0.028, -0.012, 1.0)):
        slip = np.maximum(slip, f.cut(f.disc(x, y, r * m)))
    f.cover(mix(C(0.93, 0.945, 0.950), C(0.74, 0.81, 0.90), smooth(0.45, 0.75, f.n(60, 9, 3))), slip * 0.95)
    f.cover((0.09, 0.16, 0.35), np.clip(blur(slip, 4) - slip, 0, 1) * 0.45)
    f.up += blur(slip, 2) * 0.00055
    f.lip(0.0030, much=0.88)


SWEEPS = [(0.24, 0.10, 0.20, 0.74, 1, 0.86), (0.76, -0.07, 0.80, 0.66, -1, 0.70)]


def wide_hakeme(f):
    m = f.m
    clay = mix(C(0.405, 0.275, 0.185), C(0.545, 0.395, 0.275), smooth(0.25, 0.75, f.n(24, 1)))
    d1, _, who = cells(f.p * C(1, 1, 0), 210, f.seed + 2)
    f.base = mix(clay, mix(C(0.20, 0.135, 0.09), C(0.62, 0.50, 0.38), who), smooth(0.24, 0.12, d1) * 0.55).astype(F32)
    # (the slip: a coarse brush round it in two sweeps, its hairs' tracks in it, running dry)
    u, v = (f.x / f.a + 1) / 2, (1 - f.y / f.b) / 2
    thick, comb = f.zero.copy(), f.zero.copy()
    for j, (a, bow, b, wide, way, dry) in enumerate(SWEEPS):
        across = (v - (a + (b - a) * u + bow * 4 * u * (1 - u))) / wide + 0.5
        t = u if way > 0 else 1 - u
        q = np.stack([across, t * 0.16, np.full_like(t, j * 3.1 + 1)], -1)
        h = 0.42 * noise(q, 30, f.seed + 5) + 0.36 * noise(q, 84, f.seed + 6) + 0.22 * noise(q, 190, f.seed + 7)
        side = np.clip(np.minimum(across, 1 - across) * 9, 0, 1)
        late = np.clip((t - dry) / (1 - dry), 0, 1)
        k = np.where((across > 0) & (across < 1), 0.90 + 1.9 * (h - 0.45) - 0.7 * (1 - side) - 1.15 * late ** 1.6, 0)
        comb = np.where(k > thick, h, comb)
        thick = np.maximum(thick, k)
    k = smooth(0.02, 0.92, thick)
    f.cover(mix(C(0.800, 0.765, 0.700), SLIP, smooth(0.35, 0.95, thick)), k * 0.985)
    f.up = 0.00046 * k * (0.6 + 0.8 * comb)
    f.rough = mix(0.55, 0.26, k)
    # (the hemp leaves, in from the back right corner: each facet its own depth of wash, the lines left white, thinning out over the slip)
    side = 0.040
    d, facet, (iu, iv) = asanoha((f.x - 0.012) * math.cos(0.12) + f.y * math.sin(0.12), -(f.x - 0.012) * math.sin(0.12) + f.y * math.cos(0.12), side)
    star = noise(np.stack([iu * 1.3, iv * 1.7, 0 * iu], -1), 1.0, 5)
    reach = (f.x - 0.030) / 0.155 + (f.y - 0.020) / 0.105 + 0.26 * (star - 0.5)
    own = smooth(0.10, 0.62, reach)
    tone = np.take(C(0.95, 0.58, 0.34, 0.74, 0.44, 0.86), facet)
    blue = smooth(0.35 * m, 0.95 * m, d) * tone * own * (0.78 + 0.5 * (f.lines_n(3) - 0.4)) * (0.45 + 0.55 * k)
    f.over.append(("pig", COBALT, blue))
    f.over.append(("pig", IRON, 0.10 * np.exp(-((f.e - 0.0118) / 0.0045) ** 2)))
    f.lip(0.0036)


def wide_waves(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(WHITE * 0.972, WHITE * 1.018, smooth(0.25, 0.7, f.n(12, 1)))
    f.rough[:] = 0.13
    # (the sea round its rim, its scales standing out from the middle: laid out along the edge, as many as go round it)
    a, b, rad = f.a, f.b, CORNERED["Wide"][2]
    # (how far along the outline each point is: down its straight sides, and round its corners by the turn)
    ax, ay = f.a - rad, f.b - rad
    X, Y = np.abs(f.x), np.abs(f.y)
    quarter = ax + ay + rad * math.pi / 2
    turn = np.arctan2(np.maximum(Y - ay, 1e-9), np.maximum(X - ax, 1e-9))
    s = np.where((X > ax) & (Y > ay), ay + rad * turn, np.where(X - ax > Y - ay, Y, ay + rad * math.pi / 2 + ax - X))
    s = np.where(f.x * f.y > 0, s, -s) + np.where(f.x < 0, 2 * quarter, 0)
    n = 52
    r = 4 * quarter / n / 2
    q, row, col = seigaiha(s, 0.0385 - f.e - 0.0005, r)
    band = 0.0300
    d = f.zero.copy()
    d = np.maximum(d, np.clip((1.35 * m / 2 - np.abs(q - 0.955) * r) / f.px + 0.5, 0, 1) * 1.05)
    d = np.maximum(d, np.clip((0.8 * m / 2 - np.abs(q - 0.66) * r) / f.px + 0.5, 0, 1) * 0.85)
    d = np.maximum(d, np.clip((0.40 - q) * r / f.px + 0.5, 0, 1) * 0.95)
    odd = (np.round(row) % 2 == 0)
    d = np.maximum(d, np.where(odd, 0.50, 0.17) * smooth(0.42, 0.95, q) * (q < 0.95) * (0.72 + 0.6 * f.lines_n(4)))
    on = f.cut(band - f.e)
    d = d * on * (0.86 + 0.4 * (f.lines_n(3) - 0.4))
    for at, w, k in ((band + 0.0004, 1.8, 1.05), (band + 0.0040, 0.8, 0.7)):
        d = np.maximum(d, np.clip((w * m / 2 - np.abs(f.e - at)) / f.px + 0.5, 0, 1) * k * (0.8 + 0.4 * f.lines_n(7)))
    # (three plovers in its bare middle, small)
    for x, y, z, turn in ((-0.036, 0.006, 1.0, 0.10), (0.006, 0.030, 0.80, 0.22), (0.040, 0.000, 1.08, -0.04)):
        d = np.maximum(d, plover(f, x, y, 0.0135 * z, 1, turn) * (0.82 + 0.5 * (f.lines_n(8) - 0.4)))
    f.pig(COBALT, f.bled(d, 1))
    f.pooled(COBALT, 0.07)
    f.lip()


BIRD = dict(
    body=[(-0.98, 0.16), (-0.62, -0.14), (-0.12, -0.40), (0.42, -0.36), (0.80, -0.06), (0.93, 0.22), (0.86, 0.44), (0.64, 0.53), (0.42, 0.43), (0.18, 0.24), (-0.25, 0.20), (-0.62, 0.24)],
    near=[(0.30, 0.20), (0.12, 0.60), (-0.26, 1.02), (-0.76, 1.26), (-0.70, 1.02), (-0.92, 0.94), (-0.72, 0.74), (-0.88, 0.62), (-0.52, 0.44), (-0.16, 0.10), (0.10, 0.02)],
    far=[(0.46, 0.40), (0.52, 0.76), (0.40, 1.14), (0.12, 1.46), (0.10, 1.18), (-0.02, 1.10), (0.12, 0.72), (0.22, 0.44)],
    tail=[(-0.80, 0.24), (-1.22, 0.44), (-1.14, 0.25), (-1.34, 0.14), (-1.14, 0.06), (-1.20, -0.08), (-0.78, -0.02)],
    beak=[(0.90, 0.40), (1.30, 0.20), (0.90, 0.18)])


def plover(f, x, y, u, way=1, turn=0.0):
    """a plover (千鳥), as the crests have it: a plump body, its wings up behind it, a line left between its parts; and its eye"""
    c, s = math.cos(turn), math.sin(turn)
    put = lambda P: [(x + (a * c - b * s) * u * way, y + (a * s + b * c) * u) for a, b in P]        # noqa: E731
    gap = 0.055 * u
    body = f.blob(put(spline(BIRD["body"], 5, True)))
    near, far = f.blob(put(BIRD["near"])), f.blob(put(BIRD["far"]))
    on = f.cut(far) * f.cut(-near - gap) * f.cut(-body - gap)
    on = np.maximum(on, f.cut(f.blob(put(BIRD["tail"]))) * f.cut(-body - gap))
    on = np.maximum(on, f.cut(body) * f.cut(-near - gap))
    on = np.maximum(on, f.cut(near))
    on = np.maximum(on, f.cut(f.blob(put(BIRD["beak"]))) * f.cut(-body - 0.3 * gap))
    # (the feathers' two lines in its wing)
    for a, b in (((-0.02, 0.36), (-0.62, 0.92)), ((-0.18, 0.26), (-0.70, 0.66))):
        on = on * (1 - f.cut(f.chain(put([a, b]), lambda t: 0.055 * u + 0 * np.asarray(t))[0]))
    ex, ey = put([(0.70, 0.30)])[0]
    return on * (1 - f.cut(f.disc(ex, ey, 0.075 * u)))


def wide_black(f):
    m = f.m
    # (天目: black, rust where it's thin; a bloom of fine oil spots in it)
    f.base = np.zeros_like(f.base) + C(0.80, 0.56, 0.36)
    thick = 0.98 + 0.42 * (f.n(18, 1, 4) - 0.5) - 0.78 * smooth(0.0100, 0.0010, f.e) + 0.22 * np.exp(-((f.e - 0.0125) / 0.005) ** 2)
    f.pig(C(2.35, 2.45, 2.25), np.clip(thick, 0.12, 2))
    d1, _, who = cells(f.p * C(1, 1, 0), 260, f.seed + 2)
    f.cover((0.42, 0.30, 0.20), smooth(0.20, 0.06, d1) * (who > 0.62) * 0.34)
    f.rough[:] = 0.20
    f.up = 0.0001 * (f.n(60, 2) - 0.5)
    # (one great stroke of white across it, from the near left up to the far right, loaded at its start and dry at its end)
    run = spline([(-0.215, -0.066), (-0.120, -0.054), (-0.010, -0.018), (0.090, 0.034), (0.190, 0.078)], 12)
    sd, q = f.chain(run, lambda t: 0.056 + 0.012 * np.sin(np.asarray(t) * 3.0) - 0.008 * np.asarray(t))
    p = np.asarray(run)
    # (across it: from the run's own line)
    wide = 0.056
    side = np.gradient(q)[0]
    ang = 0.36
    cr = (-(f.x) * math.sin(ang) + (f.y + 0.016) * math.cos(ang)) / wide
    hair = np.stack([cr * 1.0, q * 0.10, 0 * q], -1)
    h = 0.40 * noise(hair, 26, 7) + 0.35 * noise(hair, 74, 8) + 0.25 * noise(hair, 170, 9)
    k = 1.05 + 1.5 * (h - 0.5) - 1.70 * np.clip((q - 0.42) / 0.58, 0, 1) ** 1.35 - 0.35 * smooth(0.006, 0.0, sd)
    k = smooth(0.12, 0.70, k) * smooth(-0.0006, 0.0012, sd + 0.004 * (f.n(60, 12, 3) - 0.6))
    f.cover(mix(C(0.80, 0.77, 0.70), C(0.955, 0.940, 0.900), smooth(0.40, 0.62, h)), k * 0.97)
    f.up += k * (0.00025 + 0.0005 * (h - 0.4))
    f.rough = mix(f.rough, 0.42, k)
    # (splashes thrown off it, and one dot of red beside its end, where a painter seals it)
    fly = f.zero.copy()
    for x, y, r in ((0.028, 0.050, 2.6), (0.046, 0.062, 1.6), (0.012, 0.044, 1.3), (-0.050, -0.078, 1.9), (-0.030, -0.070, 1.1), (0.074, 0.072, 1.2)):
        fly = np.maximum(fly, f.cut(f.disc(x, y, r * m)))
    f.cover((0.93, 0.915, 0.87), fly * 0.95)
    sq = np.minimum(0.0062 - np.abs(f.x - 0.158), 0.0062 - np.abs(f.y + 0.066)) + 0.0006 * (f.n(150, 21, 2) - 0.5)
    f.cover((0.74, 0.20, 0.12), f.cut(sq) * 0.96)
    seal = np.maximum.reduce([f.ink([(0.1545, -0.0625), (0.1545, -0.0695)], 1.0 * m), f.ink([(0.1580, -0.0615), (0.1580, -0.0700)], 1.0 * m), f.ink([(0.1615, -0.0625), (0.1615, -0.0695)], 1.0 * m)])
    f.cover((0.95, 0.90, 0.84), np.clip(seal, 0, 1))
    f.lip(0.0032, C(0.52, 0.30, 0.17), 0.9)


def round_hemp(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(WHITE * 0.972, WHITE * 1.018, smooth(0.25, 0.7, f.n(14, 1)))
    f.rough[:] = 0.13
    # (a crescent of it: a second round, off to one side, left out of the plate)
    moon = np.hypot(f.x - 0.046, f.y + 0.036) - 0.101
    side = 0.0375
    x, y = f.x * math.cos(0.35) - f.y * math.sin(0.35), f.x * math.sin(0.35) + f.y * math.cos(0.35)
    d, facet, _ = asanoha(x, y, side)
    tone = np.take(C(1.28, 0.86, 0.60, 1.08, 0.72, 1.18), facet)
    fade = 1.0 - 0.42 * smooth(0.030, 0.0, moon)
    in_ = f.cut(moon) * f.cut(f.e - 3.0 * m)
    blue = in_ * np.where(d > 0, smooth(0.40 * m, 0.95 * m, d) * tone * fade + 0.05, 0) * (0.80 + 0.5 * (f.lines_n(3) - 0.4))
    blue = np.maximum(blue, np.clip((1.5 * m - np.abs(moon - 0.2 * m)) / f.px + 0.5, 0, 1) * 1.05 * f.cut(f.e - 3.0 * m))
    blue = np.maximum(blue, np.clip((0.55 * m - np.abs(moon + 3.6 * m)) / f.px + 0.5, 0, 1) * 0.85 * f.cut(f.e - 3.0 * m))
    f.pig(COBALT, f.bled(blue, 1, 0.12))
    f.pooled(COBALT, 0.07)
    f.lip()


def round_shinogi(f):
    m = f.m
    f.base = np.zeros_like(f.base) + CREAM
    # (its rim cut in flutes, each a hollow between two sharp ridges; the well turned smooth, a ring where they end)
    n = 28
    u = np.abs(((f.t / TAU * n) % 1.0) * 2 - 1)              # (1 on a ridge, 0 down in the hollow)
    ring_at = 0.0720
    fl = smooth(ring_at - 0.002, ring_at + 0.008, f.r)
    hollow = (1 - u ** 1.7) * fl
    f.up = -0.0011 * f.k * hollow + 0.0004 * np.exp(-((f.r - ring_at) / 0.0022) ** 2) + f_rings(f, 0.014, 0.00010) * (1 - fl)
    pool = 0.66 + 0.55 * (f.n(20, 3, 4) - 0.5) + 0.45 * (f.n(80, 4, 3) - 0.5)
    pool = pool + fl * (0.92 * hollow ** 0.8 - 0.44 * smooth(0.72, 1.0, u)) + 0.55 * np.exp(-((f.r - ring_at + 0.0035) / 0.0030) ** 2)
    pool = pool + 0.35 * smooth(0.045, 0.0, f.r)
    pool = np.clip(pool, 0.10, 2.1) * (1 - 0.70 * smooth(0.0085 * f.k, 0.0008 * f.k, f.e))
    f.pig(COPPER, pool)
    f.pig(IRON, 0.30 * fl * smooth(0.84, 1.0, u) + 0.24 * smooth(0.0075 * f.k, 0.0, f.e))
    f.cover((0.33, 0.55, 0.50), smooth(0.52, 0.80, f.n(30, 6, 3)) * smooth(0.95, 1.6, pool) * 0.45)
    ck = f.crackle(120, 6)
    f.pig(IRON, ck * 0.10)
    f.rough[:] = 0.12
    f.lip(0.0026, C(0.46, 0.28, 0.16), 0.85)


def f_rings(f, step, deep):
    """the potter's fingers' lines, a slow spiral from the wheel"""
    return deep * np.sin(TAU * (f.r / step + f.t / TAU) + 1.6 * (f.n(20, 90, 2) - 0.5))


def round_camellia(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(SLIP * 0.950, SLIP * 1.015, smooth(0.22, 0.7, f.n(15, 1)))
    ring = f_rings(f, 0.0125, 1.0)
    f.up = 0.00008 * ring + 0.00014 * (f.n(70, 2) - 0.5)
    f.base = f.base * (1 + 0.006 * ring)[..., None]
    f.pig(IRON, f.crackle(165, 6) * 0.06)
    d1, _, who = cells(f.p * C(1, 1, 0), 58 / f.k, f.seed + 4)
    f.pig(IRON, smooth(0.055, 0.02, d1) * (who > 0.76) * 0.55)
    f.rough[:] = 0.30
    # (one flower and its leaves, cut by the edge at its customer's far left; the rest bare)
    cx, cy, u = -0.052, 0.046, 0.0300
    green = f.zero.copy()
    vein = f.zero.copy()
    for a, long, wide in ((-0.30, 0.072, 0.0270), (-1.22, 0.066, 0.0250), (2.42, 0.070, 0.0260), (0.95, 0.058, 0.0220)):
        x0, y0 = cx + 0.030 * math.cos(a), cy + 0.030 * math.sin(a)
        q = np.linspace(0, 1, 12)
        half = wide / 2 * np.sin(math.pi * q ** 0.82) * (1 - 0.25 * q)
        curve = 0.012 * np.sin(math.pi * q) * (1 if a > 0 else -1)
        lx, ly = q * long, curve
        c, s = math.cos(a), math.sin(a)
        up_ = [(x0 + (lx[i]) * c - (ly[i] + half[i]) * s, y0 + lx[i] * s + (ly[i] + half[i]) * c) for i in range(12)]
        dn_ = [(x0 + (lx[i]) * c - (ly[i] - half[i]) * s, y0 + lx[i] * s + (ly[i] - half[i]) * c) for i in range(11, -1, -1)]
        sd = f.blob(up_ + dn_)
        green = np.maximum(green, f.cut(sd) * (0.86 + 0.5 * (f.lines_n(3) - 0.4) + 0.25 * np.exp(-np.abs(sd) / (0.7 * m))))
        rib = f.chain([(x0 + lx[i] * c - ly[i] * s, y0 + lx[i] * s + ly[i] * c) for i in range(1, 11)], lambda t: 1.15 * m * (1 - 0.6 * np.asarray(t)))[0]
        vein = np.maximum(vein, f.cut(rib))
        for i in (3, 5, 7):
            for w in (1, -1):
                bx, by = lx[i], ly[i]
                tx, ty = bx + 0.012, by + w * half[i] * 0.86
                vein = np.maximum(vein, f.cut(f.chain([(x0 + bx * c - by * s, y0 + bx * s + by * c), (x0 + tx * c - ty * s, y0 + tx * s + ty * c)], lambda t: 0.7 * m + 0 * np.asarray(t))[0]) * 0.8)
    leaf = mix(C(0.250, 0.375, 0.215), C(0.120, 0.225, 0.150), smooth(0.65, 1.15, green))
    f.cover(leaf, np.clip(green * 1.6, 0, 1) * (1 - 0.75 * vein))
    red0, red1 = C(0.830, 0.250, 0.170), C(0.560, 0.085, 0.075)
    done_ = f.zero.copy()
    # (its petals, from the back ones in: round, each a line of white left between it and the next, deeper toward the heart)
    for x, y, r in [(cx + 0.72 * u * math.cos(w), cy + 0.72 * u * math.sin(w), 0.80 * u) for w in (0.35, 1.60, 2.85, 4.10, 5.35)] + [(cx + 0.30 * u * math.cos(w), cy + 0.30 * u * math.sin(w), 0.62 * u) for w in (1.0, 3.1, 5.2)]:
        sd = f.disc(x, y, r) + 0.0016 * (f.n(60, 31, 2) - 0.5)
        f.cover((0.965, 0.925, 0.880), f.cut(sd + 0.95 * m) * 0.95)
        depth = np.clip(1 - np.hypot(f.x - cx, f.y - cy) / (1.45 * u), 0, 1)
        f.cover(mix(red0, red1, np.clip(0.15 + 0.85 * depth + 0.7 * (f.lines_n(5) - 0.45), 0, 1)), f.cut(sd))
        done_ = np.maximum(done_, f.cut(sd))
    # (its stamens: a white tuft, yellow heads)
    f.cover((0.965, 0.935, 0.86), f.cut(f.disc(cx, cy, 0.23 * u)))
    for p in range(14):
        w = TAU * p / 14
        q = (0.30 if p % 2 else 0.21) * u
        f.cover((0.93, 0.70, 0.20), f.cut(f.disc(cx + q * math.cos(w), cy + q * math.sin(w), 1.5 * m)))
        f.cover((0.62, 0.36, 0.10), f.cut(f.disc(cx + q * math.cos(w) + 0.4 * m, cy + q * math.sin(w) - 0.4 * m, 0.55 * m)) * 0.8)
    f.up += done_ * 0.0002
    f.pooled(IRON, 0.055)
    f.lip(0.0032, C(0.44, 0.27, 0.16), 0.88, 0.8)


def round_madara(f):
    # (藁灰釉: a milky glaze, thin and brown over the rim, run down its wall in hairs of blue (兎毫), lying thick and blue in its well's round and in
    # the middle; a slow spiral of the potter's fingers under it all)
    f.base = np.zeros_like(f.base) + mix(C(0.500, 0.325, 0.215), C(0.640, 0.450, 0.310), f.n(40, 1))
    a = np.stack([np.cos(f.t), np.sin(f.t), f.r * 0.55 / f.k], -1)
    hair = 0.45 * fbm(a, 9, f.seed + 3, 3) + 0.35 * noise(a, 34, f.seed + 4) + 0.20 * noise(a, 82, f.seed + 5)
    thick = smooth(0.0012 * f.k, 0.0115 * f.k, f.e + 0.0100 * f.k * (hair - 0.5) * 2.2)
    milk = mix(C(0.800, 0.775, 0.720), C(0.930, 0.920, 0.885), smooth(0.30, 0.95, thick + 0.35 * (f.n(35, 2) - 0.5)))
    wall = np.exp(-((f.e - 0.0135 * f.k) / (0.0085 * f.k)) ** 2)
    spiral = 0.5 + 0.5 * np.sin(TAU * (f.r / (0.0165 * f.k) + f.t / TAU) + 1.2 * (f.n(18, 90, 2) - 0.5))
    blue = wall * smooth(0.40, 0.66, hair) * 0.95 + wall * 0.30 + 0.80 * smooth(0.030 * f.k, 0.010 * f.k, f.r) + 0.34 * spiral ** 3 * smooth(0.012 * f.k, 0.026 * f.k, f.e)
    blue = np.clip(blue + 0.30 * (f.n(26, 5, 3) - 0.5), 0, 1)
    milk = mix(milk, mix(C(0.590, 0.690, 0.760), C(0.395, 0.520, 0.640), smooth(0.55, 1.0, blue)), blue * 0.86)
    f.cover(milk, np.clip(thick * 1.03, 0, 1))
    d1, _, who = cells(f.p * C(1, 1, 0), 110 / f.k, f.seed + 4)
    f.cover((0.45, 0.30, 0.20), smooth(0.080, 0.03, d1) * (who > 0.80) * 0.45)
    f.up = 0.0004 * thick + 0.00022 * spiral + 0.00015 * (f.n(50, 6) - 0.5)
    f.over.append(("pig", IRON, f.crackle(165, 8) * 0.05))
    f.rough[:] = 0.20
    f.lip(0.0030, C(0.40, 0.23, 0.13), 0.75, 0.8)


def mame_net(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(WHITE * 0.972, WHITE * 1.018, smooth(0.25, 0.7, f.n(14, 1)))
    f.rough[:] = 0.13
    d = f.zero.copy()
    n, deep, at_ = 16, 0.150, 0.1160
    for j in range(7):
        wave = at_ * (1 - deep * np.abs(np.sin(n / 2 * f.t + (math.pi / 2 if j % 2 else 0))) ** 0.75)
        d = np.maximum(d, np.clip((m * (0.86 - 0.06 * j) - np.abs(f.r - wave)) / f.px + 0.5, 0, 1) * (1.05 - 0.05 * j))
        at_ *= 1 - deep
    # (the net drawn in over a wash that thins to the middle; a round of it bare, a little prawn-red knot in it)
    d = np.maximum(d, 0.34 * smooth(0.040, 0.112, f.r) * (0.75 + 0.6 * (f.lines_n(3) - 0.3)))
    d = d * smooth(0.0300, 0.0330, f.r)
    d = np.maximum(d, np.clip((0.9 * m - np.abs(f.r - 0.0330)) / f.px + 0.5, 0, 1))
    f.pig(COBALT, f.bled(d * (0.85 + 0.4 * (f.lines_n(4) - 0.4)), 1))
    f.pooled(COBALT, 0.08)
    f.lip(0.0022)


def mame_tai(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(SLIP * 0.965, SLIP * 1.015, smooth(0.25, 0.7, f.n(14, 1)))
    f.rough[:] = 0.16
    RED = C(0.42, 1.95, 2.25)
    d = np.maximum(np.clip((1.1 * m - np.abs(f.r - 0.1085)) / f.px + 0.5, 0, 1) * 0.95, np.clip((0.45 * m - np.abs(f.r - 0.1035)) / f.px + 0.5, 0, 1) * 0.7)
    f.pig(RED, d)
    F = fish(f, (-0.004, 0.006), 0.148, 0.22, 0.16)
    bream(f, F, RED, line=0.95, wash=0.52, scale=0.040)
    f.pooled(IRON, 0.05)
    f.lip(0.0022)


def mame_straw(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(WHITE * 0.972, WHITE * 1.018, smooth(0.25, 0.7, f.n(14, 1)))
    f.rough[:] = 0.13
    blue, rust = f.zero.copy(), f.zero.copy()
    n = 30
    for q in range(n):
        c = TAU * (q + 0.10 * math.sin(q * 7.3)) / n
        s = f.ink([(0.034 * math.cos(c), 0.034 * math.sin(c)), (0.1245 * math.cos(c), 0.1245 * math.sin(c))], 1.0 * m, 3.0 * m if q % 3 else 5.2 * m, d=1.0, s=q % 3)
        if q % 3:
            blue = np.maximum(blue, s)
        else:
            rust = np.maximum(rust, s)
    f.pig(C(0.42, 1.45, 2.05), rust * 0.85)
    d = np.maximum(blue, np.clip((0.9 * m - np.abs(f.r - 0.0315)) / f.px + 0.5, 0, 1))
    f.pig(COBALT, f.bled(d, 1))
    f.pooled(COBALT, 0.07)
    f.lip(0.0022)


def mame_plovers(f):
    m = f.m
    f.base = np.zeros_like(f.base) + mix(WHITE * 0.96, WHITE, smooth(0.25, 0.7, f.n(14, 1)))
    f.rough[:] = 0.13
    deep = 1.02 + 0.5 * (f.n(16, 3, 4) - 0.5) + 0.25 * (f.n(70, 4, 3) - 0.5) + 0.3 * np.exp(-((f.e - 0.0118 * f.k) / (0.005 * f.k)) ** 2)
    f.pig(LAPIS, deep * (1 - 0.5 * smooth(0.0080 * f.k, 0.0012 * f.k, f.e)))
    slip = f.zero.copy()
    for x, y, z, turn in ((-0.050, 0.014, 1.0, 0.12), (0.018, 0.052, 0.78, 0.24), (0.050, -0.006, 1.10, -0.04)):
        slip = np.maximum(slip, plover(f, x, y, 0.0275 * z, 1, turn))
    for j, y in enumerate((-0.046, -0.062, -0.078)):
        half = math.sqrt(0.112 ** 2 - y * y)
        xs = np.linspace(-half, half, 50)
        slip = np.maximum(slip, f.ink(np.stack([xs, y + 4.2 * 0.001 * np.sin(xs * 92 + j * 1.9)], -1), 1.2 * m, 1.8 * m, 0.7 * m))
    f.cover((0.940, 0.950, 0.950), np.clip(slip * 1.15, 0, 1) * 0.95)
    f.up += blur(np.clip(slip, 0, 1), 2) * 0.0006
    f.lip(0.0026, much=0.88)


def mame_kizeto(f):
    m = f.m
    # (黄瀬戸: a dry yellow, a grass scratched in it, spots of copper let run)
    f.base = np.zeros_like(f.base) + mix(C(0.845, 0.700, 0.420), C(0.900, 0.775, 0.520), smooth(0.25, 0.72, f.n(18, 1)))
    f.pig(IRON, 0.10 * smooth(0.5, 0.75, f.n(28, 3, 3)) + 0.16 * smooth(0.012 * f.k, 0.001 * f.k, f.e))
    f.rough[:] = 0.42
    # (an iris: its leaves blades of green, their edges scratched in; a flower over them, its falls either side of what stands up; a bud)
    cut, leaves = f.zero.copy(), f.zero.copy()
    for pts, w in ((bend(-0.010, -0.096, -0.040, -0.040, -0.074, -0.004), 9), (bend(0.012, -0.096, 0.044, -0.046, 0.076, -0.022), 9), (bend(-0.006, -0.098, -0.030, -0.010, -0.040, 0.046), 10.5),
                   (bend(0.008, -0.098, 0.036, -0.016, 0.052, 0.038), 10.5), (bend(0.000, -0.098, 0.004, -0.040, 0.002, 0.014), 5.0)):
        sd, q = f.chain(pts, lambda t, w=w: w * 0.001 * np.minimum(1.0, (1.02 - np.asarray(t)) * 2.6) * (0.55 + 0.75 * np.asarray(t)))
        on = f.cut(sd)
        cut = np.maximum(cut * (1 - on), on * f.cut(1.15 * m - sd))
        leaves = np.maximum(leaves * (1 - on), on * (0.36 + 0.42 * q + 0.35 * (f.lines_n(3) - 0.4)))
    flower = f.zero.copy()
    for P in ([(0.002, 0.030), (0.020, 0.052), (0.016, 0.080), (0.002, 0.094), (-0.012, 0.080), (-0.016, 0.052)], [(0.000, 0.036), (-0.022, 0.046), (-0.050, 0.036), (-0.064, 0.010), (-0.050, 0.000), (-0.030, 0.008), (-0.010, 0.022)],
              [(0.004, 0.036), (0.026, 0.046), (0.054, 0.036), (0.068, 0.010), (0.054, 0.000), (0.034, 0.008), (0.014, 0.022)], [(0.002, 0.034), (0.016, 0.018), (0.014, -0.006), (0.002, -0.016), (-0.010, -0.006), (-0.012, 0.018)]):
        sd = f.blob(spline(P, 6, True))
        on = f.cut(sd)
        cut = np.maximum(cut * (1 - on), on * f.cut(1.3 * m - sd))
        leaves = leaves * (1 - on)
        flower = np.maximum(flower * (1 - on), on * (0.34 + 0.75 * smooth(0.060, 0.012, np.hypot(f.x - 0.002, f.y - 0.030)) + 0.3 * (f.lines_n(4) - 0.4)))
    f.pig(COPPER, leaves * 1.05)
    f.pig(IRON, leaves * 0.18)
    f.pig(IRON, flower * 0.62)
    f.pig(IRON, np.clip(cut * 0.95 + blur(cut, 2) * 0.25, 0, 1.1))
    f.up -= cut * 0.0005
    for x, y, r in ((-0.066, 0.052, 0.0100), (0.070, 0.056, 0.0085), (0.086, -0.050, 0.0090), (-0.088, -0.040, 0.0080)):
        sd = f.disc(x, y, r) + 0.007 * (f.n(40, 22, 3) - 0.5)
        f.pig(COPPER, smooth(-0.005, 0.006, sd) * 0.62)
    f.lip(0.0026, C(0.48, 0.30, 0.16), 0.85)


PAINT = {"Long": (long_oribe, long_tai, long_shino, long_uzu), "Wide": (wide_hakeme, wide_waves, wide_black), "Round": (round_hemp, round_shinogi, round_camellia, round_madara),
         "Mame": (mame_net, mame_tai, mame_straw, mame_plovers, mame_kizeto)}


def paint(name, w, h, pad, fine=2):
    f = Face(name, w, h, pad, fine)
    PAINT[f.kind][f.i](f)
    # (the late thicknesses, over what covers)
    col = f.base * np.exp(-f.ab)
    for one in f.over:
        if isinstance(one[0], str):
            col = col * np.exp(-np.maximum(one[2], 0)[..., None] * one[1])
        else:
            col = mix(col, one[0], one[1])
    f.col = np.clip(col, 0, 1).astype(F32)
    return f
