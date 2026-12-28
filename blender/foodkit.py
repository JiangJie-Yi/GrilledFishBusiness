"""The kit the grill's food is made with (items 1824, 1831).

Every food is a few closed surfaces of even quads (a loft with its ends closed by small grids, a cushion of six grids, a thin lens of two), each
grid a rectangle of the food's picture. The same shape worked out at every texel, its skin's scales, folds and blisters standing on it, is the
high model: its colour is painted from its own form (in the hollows darker, on the ridges lighter), its normals are taken in the low model's own
frame as three.js will read them back, how it takes the light and the fire (its roughness, what browns first, where a glaze pools) goes in a
third picture, and its shade (AO) is baked by Cycles. Nothing of the high model goes out but its pictures.

Units: the grill's own (the scene's: two to a metre at the bar). A food's length along X (its stick), its broad face looking out of the fire
(Y), Z across; its middle on the stick at the origin.
"""
import math
import os
import tempfile
import zlib

import bpy
import numpy as np

F32 = np.float32
TAU = 2 * math.pi


def crc(name):
    return zlib.crc32(name.encode()) & 0x7FFFFFFF


# =====================================================================
# Noise in the food's own space (no seams, one size on every food)
# =====================================================================

def _hash(ix, iy, iz, s):
    h = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + iz.astype(np.int64) * 1440662683 + int(s) * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 15)) * 2246822519) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFF).astype(F32) / 0xFFFFFF


def noise(p, f, s=0):
    """value noise, 0..1, `f` cells a unit (one number, or one for each axis)"""
    q = p * np.asarray(f, F32)
    i = np.floor(q)
    r = q - i
    r = r * r * r * (r * (r * 6 - 15) + 10)
    i = i.astype(np.int64)
    x, y, z = i[..., 0], i[..., 1], i[..., 2]
    fx, fy, fz = r[..., 0], r[..., 1], r[..., 2]
    c = lambda a, b, d: _hash(x + a, y + b, z + d, s)          # noqa: E731
    k = lambda a, b, t: a + (b - a) * t                          # noqa: E731
    return k(k(k(c(0, 0, 0), c(1, 0, 0), fx), k(c(0, 1, 0), c(1, 1, 0), fx), fy),
             k(k(c(0, 0, 1), c(1, 0, 1), fx), k(c(0, 1, 1), c(1, 1, 1), fx), fy), fz)


def fbm(p, f, s=0, octaves=4, gain=0.5):
    out, amp, tot = 0.0, 1.0, 0.0
    f = np.asarray(f, F32)
    for o in range(octaves):
        out = out + amp * noise(p, f * 2 ** o, s + 17 * o)
        tot += amp
        amp *= gain
    return out / tot


def cells(p, f, s=0, jitter=0.9):
    """a scatter of points, one a cell: how far the nearest one is and the next (in cells), and the nearest's own number (0..1)"""
    q = p * np.asarray(f, F32)
    i = np.floor(q).astype(np.int64)
    r = q - i
    d1 = np.full(q.shape[:-1], 9.0, F32)
    d2 = np.full(q.shape[:-1], 9.0, F32)
    who = np.zeros(q.shape[:-1], F32)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                x, y, z = i[..., 0] + a, i[..., 1] + b, i[..., 2] + c
                ox = a + 0.5 + (_hash(x, y, z, s) - 0.5) * jitter - r[..., 0]
                oy = b + 0.5 + (_hash(x, y, z, s + 5) - 0.5) * jitter - r[..., 1]
                oz = c + 0.5 + (_hash(x, y, z, s + 11) - 0.5) * jitter - r[..., 2]
                d = np.sqrt(ox * ox + oy * oy + oz * oz)
                near = d < d1
                d2 = np.where(near, d1, np.minimum(d2, d))
                who = np.where(near, _hash(x, y, z, s + 23), who)
                d1 = np.where(near, d, d1)
    return d1, d2, who


def rice(q, seed, f=60.0, long=2.0, stout=0.46):
    """cooked rice, its grains lying every way along the skin (`q`: its points, and its way out), one over another: how far up each point is on
    its grain's back (0 at its edge .. 1), that grain's own number, and how high it lies in the heap (0 .. 1). `f` grains a unit, each half
    `stout` of that across and `long` times as long"""
    # (whole grains laid along the skin: a block of them cut through showed most of them end on, and brown holes between)
    g = q.p * F32(f)
    i = np.floor(g).astype(np.int64)
    r = g - i
    best, up, who = (np.full(g.shape[:-1], k, F32) for k in (-9.0, 0.0, 0.0))
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                own = lambda k: _hash(i[..., 0] + a, i[..., 1] + b, i[..., 2] + c, seed + k)          # noqa: B023, E731
                to = np.stack([r[..., n] - (at + 0.5 + (own(5 * n) - 0.5) * 0.9) for n, at in enumerate((a, b, c))], -1)
                deep = (to * q.n).sum(-1)
                to = to - q.n * (deep * 0.8)[..., None]
                way = np.stack([own(23 + 4 * n) - 0.5 for n in range(3)], -1)
                way = unit(way - q.n * ((way * q.n).sum(-1) * 0.85)[..., None])
                wide = stout * (0.85 + 0.3 * own(41))
                half = wide * (long - 1)
                off = np.linalg.norm(to - way * np.clip((to * way).sum(-1), -half, half)[..., None], axis=-1) / wide
                back = np.sqrt(np.clip(1 - off * off, 0, 1))
                high = np.where(off < 1, 0.42 * back + 0.58 * own(37) - 0.27 * np.abs(deep), -9.0)
                over = high > best
                best, up, who = np.where(over, high, best), np.where(over, back, up), np.where(over, own(43), who)
    return up, who, np.clip(best, 0, 1)


ASKEW = None


def askew(p):
    """the same space turned off its axes: value noise drawn out along one of them shows its cells as squares"""
    global ASKEW
    if ASKEW is None:
        ASKEW = turned([("x", 33), ("y", 21), ("z", 47)], 0)[:3, :3].astype(F32)
    return p @ ASKEW


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    """colours (or numbers) `a` to `b` by `t`"""
    a, b = np.asarray(a, F32), np.asarray(b, F32)
    t = np.asarray(t, F32)
    if a.ndim >= 1 and a.shape[-1] == 3 or b.ndim >= 1 and b.shape[-1] == 3:
        t = t[..., None]
    return a + (b - a) * t


def ramp(t, *stops):
    """a colour along `t` through (at, colour) stops"""
    t = np.asarray(t, F32)
    out = np.broadcast_to(np.asarray(stops[0][1], F32), t.shape + (3,)).copy()
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        k = np.clip((t - a) / max(1e-6, b - a), 0, 1)[..., None]
        out = np.where((t >= a)[..., None], np.asarray(ca, F32) * (1 - k) + np.asarray(cb, F32) * k, out)
    return out.astype(F32)


def hexc(h):
    """a colour as painted (sRGB) from its hex"""
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


# =====================================================================
# Small helps
# =====================================================================

def curve(*pts):
    """a smooth line through (at, value) points that never overshoots them (monotone cubic)"""
    x = np.asarray([p[0] for p in pts], np.float64)
    y = np.asarray([p[1] for p in pts], np.float64)
    d = np.diff(y) / np.diff(x)
    m = np.zeros_like(y)
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0:
            h0, h1 = x[i] - x[i - 1], x[i + 1] - x[i]
            m[i] = 3 * (h0 + h1) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i])

    def f(t):
        t = np.clip(np.asarray(t, np.float64), x[0], x[-1])
        i = np.clip(np.searchsorted(x, t, side="right") - 1, 0, len(x) - 2)
        h = x[i + 1] - x[i]
        s = (t - x[i]) / h
        return (y[i] * (1 + 2 * s) * (1 - s) ** 2 + m[i] * h * s * (1 - s) ** 2 + y[i + 1] * s * s * (3 - 2 * s) + m[i + 1] * h * s * s * (s - 1)).astype(F32)
    return f


def turned(axis, deg, at=(0, 0, 0), scale=1.0):
    """a 4x4: turned `deg` about x, y or z (or several, [(axis, deg), ...], the first first), then moved"""
    m = np.eye(3)
    for ax, dg in ([(axis, deg)] if isinstance(axis, str) else axis):
        a = math.radians(dg)
        c, s = math.cos(a), math.sin(a)
        r = {"x": [[1, 0, 0], [0, c, -s], [0, s, c]], "y": [[c, 0, s], [0, 1, 0], [-s, 0, c]], "z": [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax]
        m = np.asarray(r) @ m
    out = np.eye(4)
    out[:3, :3] = m * scale
    out[:3, 3] = at
    return out


def xyz(x, y, z):
    x, y, z = np.broadcast_arrays(np.asarray(x, F32), np.asarray(y, F32), np.asarray(z, F32))
    return np.stack([x, y, z], -1)


def finish(q, col, warm=(0.52, 0.34, 0.27), hollow=0.55, ridge=0.22):
    """what every food's paint ends with: its hollows and its shade a warm dark, never black, its ridges catching a little light"""
    k = 1 - (1 - np.clip(q.ao, 0, 1)) * 0.85
    k = k * (1 - q.cav * hollow)
    col = np.asarray(col, F32) * mix(np.asarray(warm, F32), (1, 1, 1), k)
    return np.clip(col + (1 - col) * (q.edge * ridge)[..., None] * np.clip(col + 0.25, 0, 1), 0, 1)


# =====================================================================
# Surfaces: each a list of patches, u along a patch's width and v up its height, u x v out of the food
# =====================================================================

# (a quad's two ways of being cut in two; and how far from even a triangle is: 1.15 an even one, more the thinner)
SPLITS = (((0, 1, 2), (0, 2, 3)), ((1, 2, 3), (1, 3, 0)))


def sliver(a, b, c):
    e = np.stack([b - a, c - b, a - c])
    return float((e * e).sum(-1).max() / max(np.linalg.norm(np.cross(e[0], e[1])), 1e-12))


class Patch:
    """a rectangle of the food's skin: its shape at(u, v) (a little past its own edges as well: on over the seam, so its picture's gutter and
    its normals run on into its neighbour), and the low model's corners on it (`uv`, 0..1) and faces: a grid at `us` and `vs`, unless given"""

    def __init__(self, at, us=None, vs=None, tag="", uv=None, faces=None):
        self.at, self.tag, self.thin = at, tag, None
        if uv is None:
            nu, nv = len(us), len(vs)
            uv = [(a, b) for b in vs for a in us]
            faces = [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)]
        self.uv, self.faces = np.asarray(uv, F32), faces


def _round_square(a, b):
    """a square's point as (how far round 0..1, how far out 0..1): its rim even round the ring it closes, a corner at an eighth of a turn"""
    r = np.maximum(np.abs(a), np.abs(b))
    q = np.maximum(r, 1e-9)
    x, y = a / q, b / q
    right, top, left = (np.abs(x) >= np.abs(y)) & (x > 0), (np.abs(y) > np.abs(x)) & (y > 0), (np.abs(x) >= np.abs(y)) & (x <= 0)
    u = np.where(right, y / 8, np.where(top, 0.25 - x / 8, np.where(left, 0.5 - y / 8, 0.75 + x / 8)))
    return u, r


def rows_of(vs, ns):
    """a patch's corners and faces in rows at `vs`, `ns` quads along each; where one row has twice the other's, four quads run into two over
    three points between them: every face four-sided, no triangle"""
    uv, faces, rows = [], [], []
    for v, k in zip(vs, ns):
        rows.append(len(uv))
        uv += [(i / k, float(v)) for i in range(k + 1)]
    for j in range(len(ns) - 1):
        a, b, na, nb = rows[j], rows[j + 1], ns[j], ns[j + 1]
        if na == nb:
            faces += [(a + i, a + i + 1, b + i + 1, b + i) for i in range(na)]
            continue
        full, thin, nf, up = (a, b, na, True) if na == 2 * nb else (b, a, nb, False)
        assert nf == 2 * min(na, nb) and nf % 4 == 0, ("rows that don't halve", na, nb)
        vf, vt = float(vs[j] if up else vs[j + 1]), float(vs[j + 1] if up else vs[j])
        for g in range(nf // 4):
            f = [full + 4 * g + i for i in range(5)]
            t = [thin + 2 * g + i for i in range(3)]
            c = len(uv)
            uv += [((4 * g + q) / nf, vf + (vt - vf) * d) for q, d in ((1.18, 0.52), (2.0, 0.5), (2.82, 0.52))]
            quads = [(f[0], f[1], c, t[0]), (f[1], f[2], c + 1, c), (f[2], f[3], c + 2, c + 1), (f[3], f[4], t[2], c + 2),
                     (t[0], c, c + 1, t[1]), (t[1], c + 1, c + 2, t[2])]
            faces += quads if up else [q[::-1] for q in quads]
    return uv, faces


def loft(body, n, ws, tag=""):
    """a body along a line, `body(u, w)`: u round it (0..1), w from one end's pole (0) to the other's (1). `n` quads round (a multiple of
    four; or one for each ring, half as many from one to the next where it narrows: four quads run into two, no triangle), rings at `ws`;
    each end inside its first and last ring closed with a grid of n/4 by n/4: no pole anywhere"""
    ws = np.asarray(ws, F32)
    w0, w1 = float(ws[0]), float(ws[-1])
    ns = [n] * len(ws) if np.isscalar(n) else list(n)
    uv, faces = rows_of((ws - w0) / (w1 - w0), ns)
    side = Patch(lambda u, v: body(u + 0.125, w0 + v * (w1 - w0)), tag=tag + "side", uv=uv, faces=faces)

    def low(u, v):
        uu, r = _round_square(1 - 2 * u, 2 * v - 1)
        return body(uu, w0 * r)

    def high(u, v):
        uu, r = _round_square(2 * u - 1, 2 * v - 1)
        return body(uu, 1 - (1 - w1) * r)
    g0, g1 = (np.linspace(0, 1, k // 4 + 1) for k in (ns[0], ns[-1]))
    return [side, Patch(low, g0, g0, tag + "end0"), Patch(high, g1, g1, tag + "end1")]


SIDE = 0.034        # a quad's side: 1.7 cm on the plate, 1,730 triangles to a square unit (docs/MODELING.md's density for food)


def even_rings(body, w0, w1, side=SIDE, ns=(8, 16), thin=False, turn=1.0):
    """(for a loft) rings from `w0` to `w1` for quads of one size all along `body`, `side` a unit: [(w, how many round it)], more of them round
    it where it's stout (`turn`: sooner, below 1), and the rings as far apart as makes each quad as big as the next; `thin`: only four round
    it where either end's no thicker than a finger"""
    W, U = np.linspace(w0, w1, 801), np.linspace(0, 1, 65)
    P = body(*np.meshgrid(U, W))
    round_ = np.linalg.norm(np.diff(P, axis=1), axis=-1).sum(axis=1)
    along = np.linalg.norm(np.diff(P, axis=0), axis=-1).mean(axis=1)
    n = np.full(len(W), ns[0])
    for a, b in zip(ns, ns[1:]):
        n = np.where(round_ > math.sqrt(a * b) * side * turn, b, n)
    if thin:
        n = np.where(round_ < 4.6 * side, 4, n)
    # (a run too short for a row of its own quads goes with what's either side of it)
    rate = round_ / (n * side * side)
    count = np.concatenate([[0], np.cumsum((rate[1:] + rate[:-1]) / 2 * along)])
    rows = max(1, round(count[-1]))
    at = np.interp(np.arange(rows + 1) / rows * count[-1], count, W)
    out = [int(n[min(len(W) - 1, int(round((w - w0) / (w1 - w0) * 800)))]) for w in at]
    for i in range(1, len(out) - 1):
        if out[i - 1] == out[i + 1]:
            out[i] = out[i - 1]
    # (four quads run into two, never into one: where it swells or narrows that fast, the ring between takes the step between)
    for a, b in [(i, i + 1) for i in range(rows)] + [(i + 1, i) for i in reversed(range(rows))]:
        out[b] = min(out[b], 2 * out[a])
    return [(float(w), c) for w, c in zip(at, out)]


def round_rod(long, thick, shape=None, m=(3.0, 3.0)):
    """the outline (for a Lathe) of a rod with rounded ends: `shape(t)` how stout it is along it (1 its thickest), `m` how blunt its ends are
    (2 a ball's, more squarer)"""
    t = 0.5 - 0.5 * np.cos(np.linspace(0, math.pi, 97))
    e = np.where(t < 0.5, 1 - np.abs(1 - 2 * t) ** m[0], 1 - np.abs(2 * t - 1) ** m[1]) ** (1 / np.where(t < 0.5, m[0], m[1]))
    r = thick / 2 * np.maximum(e, 0) * (1 if shape is None else shape(t))
    return [(float(a), float((b - 0.5) * long)) for a, b in zip(r, t)]


def slab(r, high, edge, dome=0.0, top=None):
    """the outline (for a Lathe) of a thick round: its faces flat (or raised `dome` in their middle), its rims rounded to `edge`; `top` its
    upper face's own radius, where it narrows"""
    t = r if top is None else top
    a = np.linspace(0, math.pi / 2, 12)
    pts = [(float((r - edge) * s), float(-high / 2 - dome * (1 - s * s))) for s in np.linspace(0, 1, 9)]
    pts += [(float(r - edge + edge * math.sin(b)), float(-high / 2 + edge - edge * math.cos(b))) for b in a[1:]]
    pts += [(float(t - edge + edge * math.cos(b)), float(high / 2 - edge + edge * math.sin(b))) for b in a]
    pts += [(float((t - edge) * s), float(high / 2 + dome * (1 - s * s))) for s in np.linspace(1, 0, 9)[1:]]
    return pts


class Lathe:
    """a body turned about its own Y (a thick round, a length of leek, a pod): `pts` its outline from the middle of its bottom, round, to the
    middle of its top; `out(u, y)` its girth round it (1: a true round); `bend(p)` what's done to it after. Its quads as even as they come:
    as many round it as its girth wants, rows as far apart, one of them on each of its rims, a grid in each end (`rims` a list: a row on each
    of these points of its outline, from its foot up, the first and the last the edges of its ends' grids). `slim`: a pod, a root, a spear:
    its rows right out to its ends, eight round it and four where it's thin (how soon: even_rings' `turn`), the nearest of them moved onto
    each of `marks` (points of its outline: where its shape turns)"""

    def __init__(self, pts, out=None, bend=None, n=None, side=SIDE, rims=True, slim=0.0, marks=()):
        self.slim = slim
        p = np.asarray(pts, np.float64)
        d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
        self.long, self.s, self.p = float(d[-1]), d / d[-1], p
        self.out, self.bend, self.side = out, bend, side
        r = p[:, 0]
        self.n = n or max(8, 4 * round(TAU * float(r.max()) / side / 4))
        at = lambda q: float(self.s[int(np.argmin(np.hypot(*(p - q).T)))])       # noqa: E731
        self.marks = [at(q) for q in marks]
        # (its rims: where its outline turns the sharpest, one on each half)
        self.told, self.rims = isinstance(rims, (list, tuple)), []
        if self.told:
            self.rims = [at(q) for q in rims]
        elif rims:
            W = np.linspace(0, 1, 401)
            x, y = np.interp(W, self.s, p[:, 0]), np.interp(W, self.s, p[:, 1])
            ang = np.unwrap(np.arctan2(np.gradient(y), np.gradient(x)))
            for want in (0.25, 0.75):
                q = ang[0] + (ang[-1] - ang[0]) * want
                self.rims.append(float(W[int(np.argmin(np.abs(ang - q)))]))

    def R(self, w):
        return np.interp(w, self.s, self.p[:, 0]).astype(F32)

    def Y(self, w):
        return np.interp(w, self.s, self.p[:, 1]).astype(F32)

    def body(self, u, w):
        r, y, a = self.R(w), self.Y(w), u * TAU
        if self.out is not None:
            r = r * self.out(u, y)
        p = xyz(r * np.cos(a), y, -r * np.sin(a))
        return p if self.bend is None else self.bend(p)

    def rings(self):
        n, side = self.n, self.side
        W = np.linspace(0, 1, 2001)
        r = self.R(W)
        if self.slim:
            # (from where each of its ends has turned halfway from flat to its side)
            steep = np.abs(np.gradient(self.Y(W))) >= np.abs(np.gradient(r))
            ok = np.nonzero(steep & (r > 0.25 * side))[0]
            rows = even_rings(self.body, float(W[ok[0]]), float(W[ok[-1]]), side, (4, 8), turn=self.slim)
            for m in self.marks:
                i = min(range(1, len(rows) - 1), key=lambda i: abs(rows[i][0] - m))
                rows[i] = (m, rows[i][1])
            return rows
        # (how far in the grid at each end reaches: as far as its quads are the size of the rest)
        far = math.sqrt((n // 4) ** 2 * side * side / math.pi)
        at = [float(W[np.argmax(r >= far)]) if r.max() > far else 0.5, float(1 - W[np.argmax(r[::-1] >= far)]) if r.max() > far else 0.5]
        marks = list(self.rims)
        if marks:
            at = [min(at[0], marks[0]), max(at[1], marks[1])]
            marks = [m for m in marks if at[0] + 0.35 * side / self.long < m < at[1] - 0.35 * side / self.long]
            # (a grid whose edge comes as near the rim as that is on the rim)
            if at[0] + 0.35 * side / self.long >= self.rims[0]:
                at[0] = self.rims[0]
            if at[1] - 0.35 * side / self.long <= self.rims[1]:
                at[1] = self.rims[1]
        stops = self.rims if self.told else [at[0], *marks, at[1]]
        ws = [stops[0]]
        for a, b in zip(stops, stops[1:]):
            k = max(1, round((b - a) * self.long / side))
            ws += [a + (b - a) * (i + 1) / k for i in range(k)]
        return ws

    def patches(self, tag=""):
        rings = self.rings()
        return loft(self.body, [n for _, n in rings] if self.slim else self.n, [w for w, _ in rings] if self.slim else rings, tag)


def tube(line, stout, n=4, side=SIDE, blunt=(2.4, 2.4), up=(0, 1, 0), tag="", flat=1.0, rows=None):
    """a bent rod: `line(t)` its middle along it (0..1), `stout(t)` how far out it reaches, its ends rounded (`blunt`); `flat` its size toward
    `up` against its width. Its quads even along it (or a ring at each of `rows`, 0..1 along it: more of them where it bends)"""
    T = np.linspace(0, 1, 401)
    c = line(T)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=-1))])
    long = float(d[-1])
    at = lambda w: np.interp(w, d / long, T).astype(F32)       # noqa: E731
    up = np.asarray(up, F32)

    def body(u, w):
        w = np.asarray(w, F32)
        t = at(np.clip(w, 0, 1))
        e = 4e-3
        tan = unit(line(np.clip(t + e, 0, 1)) - line(np.clip(t - e, 0, 1)))
        nrm = unit(up - (tan * up).sum(-1)[..., None] * tan)
        bi = np.cross(tan, nrm)
        m = np.where(w < 0.5, blunt[0], blunt[1])
        # (its ends' rounding as long as it's stout there, not as long as it is)
        r0, r1 = float(stout(np.float32(0))) * 1.5 / long, float(stout(np.float32(1))) * 1.5 / long
        q = np.where(w < 0.5, np.clip(w / max(r0, 1e-4), 0, 1), np.clip((1 - w) / max(r1, 1e-4), 0, 1))
        r = stout(t) * (1 - (1 - q) ** m) ** (1 / m)
        a = u * TAU
        return line(t) + nrm * (r * np.cos(a) * flat)[..., None] + bi * (r * np.sin(a))[..., None]
    ends = (0.55 * float(stout(np.float32(0))) / long, 1 - 0.55 * float(stout(np.float32(1))) / long)
    if isinstance(rows, (list, tuple)):
        return loft(body, n, [ends[0] + (ends[1] - ends[0]) * w for w in rows], tag)
    k = rows or max(2, round((ends[1] - ends[0]) * long / side))
    return loft(body, n, np.linspace(ends[0], ends[1], k + 1), tag)


def across(at, flip=False, skew=0.0, tilt=0.0, up=0.0, side=0.0):
    """(a Lathe laid across the stick) its own Y along the row (Z; the other way `flip`ped), its own Z out of the fire (Y): at `at` along the
    stick, `skew` degrees round in the food's broad plane, `tilt` over on its own length, `up` out and `side` along the row"""
    own = turned("y", tilt)[:3, :3]
    m = np.asarray(((1, 0, 0), (0, 0, 1), (0, -1, 0)) if flip else ((-1, 0, 0), (0, 0, 1), (0, 1, 0)), np.float64)
    out = np.eye(4)
    out[:3, :3] = turned("y", skew)[:3, :3] @ m @ own
    out[:3, 3] = (at, up, side)
    return out


_FACES = {"+x": ((1, 0, 0), (0, 1, 0), (0, 0, 1)), "-x": ((-1, 0, 0), (0, -1, 0), (0, 0, 1)),
          "+y": ((0, 1, 0), (-1, 0, 0), (0, 0, 1)), "-y": ((0, -1, 0), (1, 0, 0), (0, 0, 1)),
          "+z": ((0, 0, 1), (1, 0, 0), (0, 1, 0)), "-z": ((0, 0, -1), (-1, 0, 0), (0, 1, 0))}


def cushion(shape, nx, ny, nz, tag="", even=0.0):
    """a cube's six faces, nx, ny, nz quads along its sides, `shape(c)` a cube's point (-1..1) to the food's; `even`: the grid's lines drawn
    apart in a face's middle as far as a ball needs for even quads (1), or not (0: a box)"""
    n = {"x": nx, "y": ny, "z": nz}
    out = []
    ev = lambda t: t * (1 - even) + np.tan(t * math.pi / 4) * even        # noqa: E731
    for key, (ax, au, av) in _FACES.items():
        ax, au, av = (np.asarray(q, F32) for q in (ax, au, av))

        def at(u, v, ax=ax, au=au, av=av):
            a, b = 2 * u - 1, 2 * v - 1
            ea, eb = np.maximum(np.abs(a) - 1, 0), np.maximum(np.abs(b) - 1, 0)
            a, b = np.clip(a, -1, 1), np.clip(b, -1, 1)
            c = ax * (1 - np.maximum(ea, eb))[..., None] + au * ev(a)[..., None] + av * ev(b)[..., None]
            return shape(c)
        letter = lambda q: "xyz"[int(np.argmax(np.abs(q)))]            # noqa: E731
        out.append(Patch(at, np.linspace(0, 1, n[letter(au)] + 1), np.linspace(0, 1, n[letter(av)] + 1), tag + key))
    return out


def lens(front, thick, nu, nv, tag="", us=None, vs=None):
    """a thin thing of two faces meeting at its rim: `front(a, b)` its middle sheet over (0..1, 0..1) and `thick(a, b)` how far each face
    stands off it (nothing at the rim); the sheet's own normal between them. `nu` quads across by `nv` out (or a list of `nu`, a row each)"""
    vs = np.linspace(0, 1, nv + 1) if vs is None else np.asarray(vs, F32)
    if us is None and np.isscalar(nu):
        us = np.linspace(0, 1, nu + 1)

    def sheet(a, b):
        e = 1e-3
        p = front(a, b)
        du = front(np.clip(a + e, 0, 1), b) - front(np.clip(a - e, 0, 1), b)
        dv = front(a, np.clip(b + e, 0, 1)) - front(a, np.clip(b - e, 0, 1))
        return p, unit(np.cross(du, dv))

    def side(sign):
        def at(u, v):
            a = u if sign > 0 else 1 - u
            b = v
            over = (a < 0) | (a > 1) | (b < 0) | (b > 1)
            a2 = np.where(a < 0, -a, np.where(a > 1, 2 - a, a))
            b2 = np.where(b < 0, -b, np.where(b > 1, 2 - b, b))
            p, n = sheet(a2, b2)
            return p + n * (thick(a2, b2) * np.where(over, -sign, sign))[..., None]
        return at
    if us is None:
        uv, faces = rows_of(vs, nu)
        back = [(1 - a, b) for a, b in uv]
        out = [Patch(side(1), tag=tag + "front", uv=uv, faces=faces), Patch(side(-1), tag=tag + "back", uv=back, faces=[f[::-1] for f in faces])]
    else:
        us = np.asarray(us, F32)
        out = [Patch(side(1), us, vs, tag + "front"), Patch(side(-1), (1 - us)[::-1], vs, tag + "back")]
    for p in out:
        # (which corners have no thickness: its rim's)
        p.thin = (p.uv[:, 0] < 1e-4) | (p.uv[:, 0] > 1 - 1e-4) | (p.uv[:, 1] > 1 - 1e-4)
    return out


def squircle(c, n):
    """a cube's point drawn in onto a rounded box (n: 2 a ball, 4 a plump cushion, 8 a box with soft edges)"""
    return c / np.maximum(np.sum(np.abs(c) ** n, axis=-1, keepdims=True) ** (1 / n), 1e-6)     # (its very middle: only met far out in a small patch's gutter)


# =====================================================================
# A food: its parts, its mesh, its pictures
# =====================================================================

class Part:
    """one closed piece of a food (a chunk on the stick, a fish's body, a fin): its patches, how its skin stands on it (`relief(q)`, how far out
    of its shape at each point), and how it's painted (`paint(q)`): `q` the point's everything (see Q). `where`: a 4x4 (numpy) onto the food;
    `seed`: its own numbers; `raw`: what raw does to its colour (a multiplier, as light: one, or a function of the points), see Food.mesh"""

    def __init__(self, patches, paint, relief=None, where=None, seed=0, name="", dense=1.0, raw=None, info=None, puff=None):
        self.patches, self.paint, self.relief, self.raw, self.puff = patches, paint, relief, raw, puff
        self.where = np.eye(4, dtype=F32) if where is None else np.asarray(where, F32)
        self.seed, self.name, self.dense, self.info = seed, name, dense, info or {}


class Q:
    """what a part's relief and paint are given, an array over a patch's texels each: `p` the point of the low model there in the part's own frame,
    `n` its way out, `u` `v` where in its patch, `tag` its patch's name; for the paint also `h` the skin's height, `cav` how deep in a hollow
    (0..1) and `edge` how far out on a ridge, `ao` its shade, `N` the skin's own way out"""


def _grid(patch, w, h, pad):
    u = (np.arange(-pad, w + pad, dtype=F32) + 0.5) / w
    v = (np.arange(-pad, h + pad, dtype=F32) + 0.5) / h
    return np.meshgrid(u, v)


def _normals(p):
    du = np.empty_like(p)
    dv = np.empty_like(p)
    du[:, 1:-1] = p[:, 2:] - p[:, :-2]
    du[:, 0], du[:, -1] = p[:, 1] - p[:, 0], p[:, -1] - p[:, -2]
    dv[1:-1] = p[2:] - p[:-2]
    dv[0], dv[-1] = p[1] - p[0], p[-1] - p[-2]
    n = np.cross(du, dv)
    return unit(n), np.linalg.norm(du, axis=-1) / 2, np.linalg.norm(dv, axis=-1) / 2


def _blur(a, r):
    """a box blur of `r` texels either way, three times over (a soft round one)"""
    r = int(r)
    if r < 1:
        return a
    for _ in range(3):
        for ax in (0, 1):
            k = 2 * r + 1
            q = np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(a.ndim)], mode="edge")
            c = np.cumsum(q, axis=ax, dtype=np.float64)
            hi = np.take(c, np.arange(k, q.shape[ax]), axis=ax)
            lo = np.take(c, np.arange(0, q.shape[ax] - k), axis=ax)
            a = ((hi - lo) / k).astype(F32)
    return a


class Food:
    """a food: `parts` (Part), its material's name; build() makes its low mesh and, once a Page has given its patches their places, its
    pictures"""

    def __init__(self, name, parts, look=None):
        self.name, self.parts, self.look = name, parts, look or {}
        self.obj = None

    # ---- the low model
    def mesh(self):
        """its low mesh: each part's patches' corners at their shape, one closed surface (welded over its seams, within the part only)"""
        from mathutils import kdtree
        self.of = []
        verts, faces, raws, blown, self.loops = [], [], [], [], []
        for part in self.parts:
            pts, fs, raw, puff = [], [], [], []
            for patch in part.patches:
                P = patch.at(patch.uv[:, 0], patch.uv[:, 1])
                r = (1, 1, 1) if part.raw is None else part.raw(P) if callable(part.raw) else part.raw
                raw.extend(np.broadcast_to(np.asarray(r, F32), P.shape).tolist())
                on = lambda A: A @ part.where[:3, :3].T + part.where[:3, 3]        # noqa: E731
                puff.extend(on(P if part.puff is None else part.puff(P)).tolist())
                P = on(P)
                patch.first = len(pts)
                pts.extend(P.tolist())
                fs.append((patch, [tuple(patch.first + i for i in f) for f in patch.faces]))
            tree = kdtree.KDTree(len(pts))
            for i, p in enumerate(pts):
                tree.insert(p, i)
            tree.balance()
            same = [min(i for _, i, _ in tree.find_range(p, 4e-5)) for p in pts]
            new = {}
            for i in same:
                if i not in new:
                    new[i] = len(verts)
                    verts.append(pts[i])
                    raws.append(raw[i])
                    blown.append(puff[i])
            at = np.asarray(pts, F32)
            for patch, fl in fs:
                patch.vert = np.asarray([new[same[patch.first + i]] for i in range(len(patch.uv))])
                # (each quad split along its shorter diagonal: its corners told off from there, where the exporter, the game's card and the
                # frames the normals are taken in all split it; along the other where that one leaves a sliver (a round end's corner, whose
                # three points on the ring are all but in a line))
                # (but in a thin thing's corner through the one of the four that has some thickness: a triangle of three rim points lies in the
                # one plane with the one behind it, and with the ink's)
                def shorter(f, g):
                    if patch.thin is not None and sum(bool(patch.thin[i]) for i in f) == 3:
                        return not patch.thin[f[0]] or not patch.thin[f[2]]
                    short = np.linalg.norm(at[g[0]] - at[g[2]]) <= np.linalg.norm(at[g[1]] - at[g[3]])
                    if len(g) < 4:
                        return short
                    this, other = (max(sliver(at[g[i]], at[g[j]], at[g[k]]) for i, j, k in cut) for cut in (SPLITS if short else SPLITS[::-1]))
                    return short if this < 4 or this <= other else not short
                patch.faces = [f if shorter(f, g) else f[1:] + f[:1] for f, g in zip(patch.faces, fl)]
                fl = [tuple(patch.first + i for i in f) for f in patch.faces]
                for f, src in zip(fl, patch.faces):
                    g = [new[same[i]] for i in f]
                    assert len(set(g)) == len(g), (self.name, part.name, patch.tag, "a face folded flat")
                    faces.append(g)
                    self.loops.append((patch, src))
                    self.of.append(part.name)
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(verts, [], faces)
        me.update()
        for p in me.polygons:
            p.use_smooth = True
        # (what raw does to its colour, corner by corner, as the glTF's vertex colours: the game takes them for that, not as its colour)
        at = me.color_attributes.new("Raw", "FLOAT_COLOR", "POINT")
        at.data.foreach_set("color", np.concatenate([np.asarray(raws, F32), np.ones((len(raws), 1), F32)], 1).ravel())
        me.color_attributes.active_color = at
        # (where each corner goes as it swells in the heat, for the parts that do (Part's `puff`): the model's shape key)
        self.blown = np.asarray(blown, F32) if any(part.puff for part in self.parts) else None
        self.me = me
        return me

    @staticmethod
    def _shape_normals(patch, U, V, e=2e-3):
        """a patch's own way out at (U, V) (its shape's, no skin)"""
        du = patch.at(U + e, V) - patch.at(U - e, V)
        dv = patch.at(U, V + e) - patch.at(U, V - e)
        return unit(np.cross(du, dv))

    def sizes(self):
        """each patch's size as it lies (its mean width and height), for its share of the picture"""
        for part in self.parts:
            for patch in part.patches:
                U, V = np.meshgrid(np.linspace(0, 1, 17), np.linspace(0, 1, 17))
                P = patch.at(U, V)
                lu = np.linalg.norm(np.diff(P, axis=1), axis=-1).sum(axis=1)
                lv = np.linalg.norm(np.diff(P, axis=0), axis=-1).sum(axis=0)
                k = np.linalg.norm(part.where[:3, 0])
                patch.size = (float(np.mean(np.sort(lu)[len(lu) // 3:])) * k * part.dense, float(np.mean(np.sort(lv)[len(lv) // 3:])) * k * part.dense)


class Page:
    """one picture for several foods: each patch a rectangle of it, as big as its share"""
    PAD = 5
    NEAR = 0.4          # how much of what a food's other parts shut out goes into its shade: they come apart on the plate (all of it for what doesn't)

    def __init__(self, name, foods, size=1024):
        self.name, self.foods, self.size = name, foods, size
        self.patches = [(f, part, patch) for f in foods for part in f.parts for patch in part.patches]
        for f in foods:
            f.sizes()
        self._pack()

    def _try(self, k):
        S, G = self.size, self.PAD
        rects = []
        for f, part, patch in self.patches:
            m = f.look.get("texels", 1.0)
            w, h = max(8, round(patch.size[0] * k * m)), max(8, round(patch.size[1] * k * m))
            rects.append((w, h))
        order = sorted(range(len(rects)), key=lambda i: (-max(rects[i]), -min(rects[i])))
        # (a skyline: each rectangle set down where it lies lowest, turned if it's lower turned)
        sky = [(0, 0, S)]
        pos = {}
        for i in order:
            best = None
            for turn in (False, True):
                w, h = rects[i] if not turn else rects[i][::-1]
                w, h = w + 2 * G, h + 2 * G
                for a in range(len(sky)):
                    x = sky[a][0]
                    if x + w > S:
                        break
                    y, b, left = 0, a, w
                    while left > 0:
                        y = max(y, sky[b][1])
                        left -= sky[b][2] - (0 if b != a else 0)
                        b += 1
                        if b >= len(sky) and left > 0:
                            y = 1e9
                            break
                    if y + h <= S and (best is None or (y + h, y, x) < best[0]):
                        best = ((y + h, y, x), turn, w, h)
            if best is None:
                return None
            (top, y, x), turn, w, h = best
            pos[i] = (x + G, y + G, turn)
            new = []
            for sx, sy, sw in sky:
                if sx + sw <= x or sx >= x + w:
                    new.append((sx, sy, sw))
                    continue
                if sx < x:
                    new.append((sx, sy, x - sx))
                if sx + sw > x + w:
                    new.append((x + w, sy, sx + sw - x - w))
            new.append((x, y + h, w))
            new.sort()
            out = [new[0]]
            for s in new[1:]:
                if s[1] == out[-1][1] and out[-1][0] + out[-1][2] == s[0]:
                    out[-1] = (out[-1][0], s[1], out[-1][2] + s[2])
                else:
                    out.append(s)
            sky = out
        return rects, pos

    def _pack(self):
        lo, hi = 10.0, 4000.0
        best = None
        for _ in range(24):
            k = (lo + hi) / 2
            got = self._try(k)
            if got:
                best, lo = (k, got), k
            else:
                hi = k
        k, (rects, pos) = best
        self.ppu = k
        used = 0
        for i, (f, part, patch) in enumerate(self.patches):
            x, y, turn = pos[i]
            w, h = rects[i]
            patch.turned = turn
            patch.px = (x, y, w, h)
            used += w * h
            # (a turned one: its own u up the picture. The corners' UVs are laid by hand in _uv)
            patch.rect = (x, y, w, h, self.size)
        print("FOOD_PAGE", self.name, "%d patches, %.0f texels a unit (%.1f a cm at the bar), %d%% used" % (
            len(self.patches), k, k / 50, 100 * used / self.size ** 2))

    @staticmethod
    def _uv(patch, u, v, size):
        x, y, w, h = patch.px
        if patch.turned:
            # (u runs up the picture and v back along it: turned a quarter, not mirrored)
            return (x + (1 - v) * h) / size, (y + u * w) / size
        return (x + u * w) / size, (y + v * h) / size

    # ---- the pictures
    def bake(self, ao_samples=24, ao_dist=0.09, ao=True):
        S = self.size
        colour = np.zeros((S, S, 3), F32)
        normal = np.zeros((S, S, 3), F32)
        normal[...] = (0.5, 0.5, 1.0)
        mask = np.zeros((S, S, 3), F32)
        mask[...] = (0.0, 0.7, 0.5)
        filled = np.zeros((S, S), bool)
        for f in self.foods:
            self._low(f)
        shade = self._ao(ao_samples, ao_dist) if ao else None
        for f in self.foods:
            for part in f.parts:
                for patch in part.patches:
                    c, n, m = self._patch(f, part, patch, shade)
                    x, y, w, h = patch.px
                    G = self.PAD
                    if patch.turned:
                        # (the picture's own right is the patch's v backwards, its up the patch's u)
                        c, m = (np.transpose(q[::-1], (1, 0, 2)) for q in (c, m))
                        n = np.transpose(n[::-1], (1, 0, 2))
                        w, h = h, w
                    colour[y - G:y + h + G, x - G:x + w + G] = c
                    normal[y - G:y + h + G, x - G:x + w + G] = n * 0.5 + 0.5
                    mask[y - G:y + h + G, x - G:x + w + G] = m
                    filled[y - G:y + h + G, x - G:x + w + G] = True
        # (the ground between the pieces the mean colour, so the small mipmaps don't draw black in)
        colour[~filled] = colour[filled].mean(axis=0)
        self.colour, self.normal, self.mask = np.clip(colour, 0, 1), np.clip(normal, 0, 1), np.clip(mask, 0, 1)
        return self

    def _low(self, f):
        me = f.mesh()
        lay = me.uv_layers.new(name="UVMap")
        for poly, (patch, src) in zip(me.polygons, f.loops):
            for l, i in zip(poly.loop_indices, src):
                lay.data[l].uv = self._uv(patch, patch.uv[i, 0], patch.uv[i, 1], self.size)
        nrm = np.zeros(len(me.vertices) * 3, F32)
        me.vertex_normals.foreach_get("vector", nrm)
        pos = np.zeros(len(me.vertices) * 3, F32)
        me.vertices.foreach_get("co", pos)
        for part in f.parts:
            for patch in part.patches:
                patch.low_p, patch.low_n = pos.reshape(-1, 3)[patch.vert], nrm.reshape(-1, 3)[patch.vert]

    def _frame(self, patch, U, V):
        """at each texel the low model's own frame as three.js takes it (getTangentFrame): T and B off the triangle there and the mean normal
        laid across it, unequal as they come out where the picture's squashed one way; and the point of the low model it's drawn on"""
        w, h = patch.px[2], patch.px[3]
        T, B, N, L = (np.zeros(U.shape + (3,), F32) for _ in range(4))
        N[..., 2] = 1
        done = np.zeros(U.shape, bool)
        u0, v0, su, sv = U[0, 0], V[0, 0], (U[0, -1] - U[0, 0]) / (U.shape[1] - 1), (V[-1, 0] - V[0, 0]) / (U.shape[0] - 1)
        for f in patch.faces:
            for tri in ((f[0], f[1], f[2]), (f[0], f[2], f[3])):
                (ax, ay), (bx, by), (cx, cy) = (patch.uv[i] for i in tri)
                det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
                x0, x1 = int(np.floor((min(ax, bx, cx) - u0) / su)) - 1, int(np.ceil((max(ax, bx, cx) - u0) / su)) + 2
                y0, y1 = int(np.floor((min(ay, by, cy) - v0) / sv)) - 1, int(np.ceil((max(ay, by, cy) - v0) / sv)) + 2
                # (a triangle at the patch's edge has the gutter beyond it too)
                if min(ax, bx, cx) < 1e-6: x0 = 0
                if max(ax, bx, cx) > 1 - 1e-6: x1 = U.shape[1]
                if min(ay, by, cy) < 1e-6: y0 = 0
                if max(ay, by, cy) > 1 - 1e-6: y1 = U.shape[0]
                sl = (slice(max(0, y0), y1), slice(max(0, x0), x1))
                uu, vv = np.clip(U[sl], 0, 1), np.clip(V[sl], 0, 1)
                k1 = ((uu - ax) * (cy - ay) - (cx - ax) * (vv - ay)) / det
                k2 = ((bx - ax) * (vv - ay) - (uu - ax) * (by - ay)) / det
                k0 = 1 - k1 - k2
                inside = (k0 >= -1e-4) & (k1 >= -1e-4) & (k2 >= -1e-4) & ~done[sl]
                if not inside.any():
                    continue
                P, Nl = patch.low_p[list(tri)], patch.low_n[list(tri)]
                e1, e2 = P[1] - P[0], P[2] - P[0]
                pu = (e1 * (cy - ay) - e2 * (by - ay)) / det / w
                pv = (e2 * (bx - ax) - e1 * (cx - ax)) / det / h
                ps, pt = (-pv, pu) if patch.turned else (pu, pv)
                n = unit(k0[..., None] * Nl[0] + k1[..., None] * Nl[1] + k2[..., None] * Nl[2])
                t, b = np.cross(pt, n), np.cross(n, ps)
                k = np.maximum(np.sqrt(np.maximum((t * t).sum(-1), (b * b).sum(-1))), 1e-12)[..., None]
                at = k0[..., None] * P[0] + k1[..., None] * P[1] + k2[..., None] * P[2]
                for out, val in ((T, t / k), (B, b / k), (N, n), (L, at)):
                    out[sl][inside] = val[inside]
                done[sl] |= inside
        assert done.all(), (patch.tag, "texels under no face", int((~done).sum()))
        return T, B, N, L

    def _patch(self, f, part, patch, shade):
        G = self.PAD
        w, h = patch.px[2], patch.px[3]
        U, V = _grid(patch, w, h, G)
        q = Q()
        q.u, q.v, q.tag, q.seed, q.info, q.food = U, V, patch.tag, part.seed, part.info, f
        full = patch.at(U, V)
        q.n, lu, lv = _normals(full)
        q.texel = float(np.median(np.maximum(lu, 1e-9)))
        # (what's drawn on it is worked out where the low model's flat faces show it, not on the round shape they stand for: or a ring comes
        # out with corners, and an eye squashed)
        t, b, n, low = self._frame(patch, U, V)
        back = np.linalg.inv(part.where)
        q.p = full + low @ back[:3, :3].T + back[:3, 3] - patch.at(np.clip(U, 0, 1), np.clip(V, 0, 1))
        q.h = np.zeros(U.shape, F32) if part.relief is None else np.array(np.broadcast_to(np.asarray(part.relief(q), F32), U.shape))
        P = full + q.n * q.h[..., None]
        q.P = P
        q.N, _, _ = _normals(P)
        # (how far each point stands over what's about it, near and wide: in a hollow, on a ridge)
        r1, r2 = max(1, round(0.006 / q.texel)), max(2, round(0.02 / q.texel))
        d1 = ((P - _blur(P, r1)) * q.n).sum(-1) / 0.004
        d2 = ((P - _blur(P, r2)) * q.n).sum(-1) / 0.012
        flat1 = ((full - _blur(full, r1)) * q.n).sum(-1) / 0.004
        flat2 = ((full - _blur(full, r2)) * q.n).sum(-1) / 0.012
        q.cav = np.clip(-(d1 - flat1) * 0.6 - (d2 - flat2) * 0.6, 0, 1)
        q.edge = np.clip((d1 - flat1) * 0.6 + (d2 - flat2) * 0.6, 0, 1)
        q.bend = np.clip(d2, 0, 1)
        q.ao = np.ones(U.shape, F32)
        if shade is not None:
            x, y = patch.px[0], patch.px[1]
            if patch.turned:
                a = shade[y - G:y + w + G, x - G:x + h + G]
                a = np.transpose(a, (1, 0))[::-1]
            else:
                a = shade[y - G:y + h + G, x - G:x + w + G]
            q.ao = a.astype(F32)
        c, rough, burn, pool = part.paint(q)
        c = np.broadcast_to(np.asarray(c, F32), U.shape + (3,))
        m = np.stack([np.broadcast_to(np.asarray(a, F32), U.shape) for a in (pool, rough, burn)], -1)
        # (the skin's way out, in the low model's frame, as three.js puts it back together)
        N = q.N @ part.where[:3, :3].T
        N = unit(N)
        M = np.stack([t, b, n], -1)
        s = np.linalg.solve(M.reshape(-1, 3, 3) + np.eye(3, dtype=F32) * 1e-9, N.reshape(-1, 3, 1)).reshape(U.shape + (3,))
        s[..., 2] = np.maximum(s[..., 2], 0.08)
        return c, unit(s), m

    def _ao(self, samples, dist):
        """the foods' own shade: a middling dense copy of each, its skin's bigger folds on it, its corners' UVs the page's, baked by Cycles;
        and some of what its neighbours on the stick shut out as well (NEAR)"""
        S = self.size // 2
        scene = bpy.context.scene
        scene.render.engine = "CYCLES"
        scene.cycles.device = "CPU"
        scene.cycles.samples = samples
        scene.cycles.use_denoising = False
        scene.render.bake.margin = 0
        world = scene.world or bpy.data.worlds.new("World")
        scene.world = world
        world.light_settings.distance = dist
        # (nothing else in the scene throws its shade on them: the fire pit they're set down in later stood in the middle of the bake)
        others = [(o, o.hide_render) for o in scene.objects]
        for o, _ in others:
            o.hide_render = True
        out = []
        img = bpy.data.images.new("ao", S, S, alpha=True, float_buffer=True)
        img.colorspace_settings.name = "Non-Color"
        img.generated_color = (0, 0, 0, 0)
        mat = bpy.data.materials.new("ao")
        mat.use_nodes = True
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = img
        mat.node_tree.nodes.active = node
        objs = []
        for f in self.foods:
            for part in f.parts:
                objs.append((f, self._dense(f, part, mat)))
        # (which of its texels a patch covers: what's outside is filled from beside it, or its black would draw a dark line round each patch)
        hit = np.zeros((S, S), bool)
        for _, _, patch in self.patches:
            x, y, w, h = patch.px
            if patch.turned:
                w, h = h, w
            hit[(y + 1) // 2:(y + h) // 2, (x + 1) // 2:(x + w) // 2] = True
        # (each part by itself; then each food's parts together)
        for together in (False, True):
            groups = [[o] for _, o in objs] if not together else [[o for g, o in objs if g is f] for f in self.foods]
            if together and all(len(f.parts) == 1 for f in self.foods):
                out.append(out[0])
                break
            for k, grp in enumerate(groups):
                for _, o in objs:
                    o.hide_render = o not in grp
                bpy.ops.object.select_all(action="DESELECT")
                for o in grp:
                    o.select_set(True)
                bpy.context.view_layer.objects.active = grp[0]
                bpy.ops.object.bake(type="AO", use_clear=(k == 0))
            px = np.zeros(S * S * 4, F32)
            img.pixels.foreach_get(px)
            out.append(self._fill(px.reshape(S, S, 4)[..., 0].copy(), hit))
        for _, o in objs:
            me = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(me)
        bpy.data.images.remove(img)
        bpy.data.materials.remove(mat)
        for o, was in others:
            o.hide_render = was
        a = np.clip(out[0], 0, 1) * (1 - self.NEAR * (1 - np.clip(out[1] / np.maximum(out[0], 1e-3), 0, 1)))
        a = _blur(a, 1)
        return np.repeat(np.repeat(a, 2, 0), 2, 1)

    @staticmethod
    def _fill(a, hit):
        """what the bake left bare filled from what's beside it"""
        a = np.where(hit, a, 0)
        w = hit.astype(F32)
        for _ in range(8):
            if w.min() > 0:
                break
            aa, ww = a.copy(), w.copy()
            for ax in (0, 1):
                for d in (1, -1):
                    aa += np.roll(a * w, d, ax)
                    ww += np.roll(w, d, ax)
            na = np.where(w > 0, a, aa / np.maximum(ww, 1e-6))
            w = np.where(w > 0, 1.0, (ww > 0).astype(F32))
            a = na
        return np.where(w > 0, a, 1.0)

    def _dense(self, f, part, mat):
        verts, faces, uvs = [], [], []
        for patch in part.patches:
            w, h = patch.px[2], patch.px[3]
            nu, nv = max(4, min(96, w // 3)), max(4, min(96, h // 3))
            U, V = np.meshgrid(np.linspace(0, 1, nu + 1, dtype=F32), np.linspace(0, 1, nv + 1, dtype=F32))
            q = Q()
            q.u, q.v, q.tag, q.seed, q.info, q.food = U, V, patch.tag, part.seed, part.info, f
            q.p = patch.at(U, V)
            q.n = f._shape_normals(patch, U, V)
            q.texel = patch.size[0] / nu
            hh = 0 if part.relief is None else part.relief(q)
            P = (q.p + q.n * np.broadcast_to(np.asarray(hh, F32), U.shape)[..., None]) @ part.where[:3, :3].T + part.where[:3, 3]
            o = len(verts)
            verts.extend(P.reshape(-1, 3).tolist())
            for j in range(nv):
                for i in range(nu):
                    a = o + j * (nu + 1) + i
                    faces.append((a, a + 1, a + nu + 2, a + nu + 1))
                    uvs.extend(self._uv(patch, x / nu, y / nv, self.size) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)))
        me = bpy.data.meshes.new("dense")
        me.from_pydata(verts, [], faces)
        me.update()
        lay = me.uv_layers.new(name="UVMap")
        lay.data.foreach_set("uv", np.asarray(uvs, F32).reshape(-1))
        me.materials.append(mat)
        o = bpy.data.objects.new("dense", me)
        bpy.context.collection.objects.link(o)
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        return o


# =====================================================================
# Out: the pictures packed into Blender's, one material for each food
# =====================================================================

def to_image(name, rgb, data=False):
    """a picture (`data`: numbers, not colours), kept in the .blend as it goes out: the exporter hands a WebP on as it is, and eleven pages kept
    whole made the grill's .blend 50 MB (GitHub's limit for a file, near enough)"""
    h, w = rgb.shape[:2]
    rgba = np.concatenate([np.clip(rgb, 0, 1), np.ones((h, w, 1), F32)], -1).astype(F32)
    raw = bpy.data.images.new(name + "_raw", w, h)
    if data:
        raw.colorspace_settings.name = "Non-Color"
    raw.pixels.foreach_set(rgba.ravel())
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, name + ".webp")
        raw.filepath_raw, raw.file_format = path, "WEBP"
        raw.save(quality=75)
        bpy.data.images.remove(raw)
        img = bpy.data.images.load(path)
        img.name = name
        if data:
            img.colorspace_settings.name = "Non-Color"
        img.pack()
    return img


def half(a):
    h, w = a.shape[:2]
    return a.reshape(h // 2, 2, w // 2, 2, -1).mean(axis=(1, 3))


def material(name, colour, normal, mask):
    """a food's material: its page's colour, normals and (the glTF's metal and rough picture: green its roughness; red where a glaze pools,
    blue what browns first, which only the game reads: roasting/pieceLook)"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    # (its shapes are closed: their insides are never seen (the game shows a bite's itself))
    m.use_backface_culling = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = colour
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = normal
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(n.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    k = nt.nodes.new("ShaderNodeTexImage")
    k.image = mask
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(k.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], b.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], b.inputs["Metallic"])
    m.diffuse_color = (0.8, 0.6, 0.4, 1)
    return m


def stats(f):
    """a food's faces: how many triangles, how many a square unit, its edges' lengths (the tenth and the ninetieth in a hundred), in cm at the bar"""
    me = f.me
    pos = np.zeros(len(me.vertices) * 3, F32)
    me.vertices.foreach_get("co", pos)
    pos = pos.reshape(-1, 3)
    area = 0.0
    tris = 0
    edges = {}
    worst, where = 0, ""
    for p in me.polygons:
        vs = [pos[i] for i in p.vertices]
        for a, b, c in ((0, 1, 2), (0, 2, 3))[: len(vs) - 2]:
            ar = float(np.linalg.norm(np.cross(vs[b] - vs[a], vs[c] - vs[a]))) / 2
            area += ar
            tris += 1
            le = max(float(np.linalg.norm(vs[b] - vs[a])), float(np.linalg.norm(vs[c] - vs[b])), float(np.linalg.norm(vs[a] - vs[c])))
            s = le * le / max(2 * ar, 1e-12)
            if s > worst:
                worst, where = s, f.of[p.index] + " " + f.loops[p.index][0].tag
        for i in range(len(vs)):
            k = tuple(sorted((p.vertices[i], p.vertices[(i + 1) % len(vs)])))
            edges[k] = float(np.linalg.norm(pos[k[0]] - pos[k[1]]))
    e = np.sort(np.asarray(list(edges.values()))) * 50
    lo, hi = e[int(len(e) * 0.1)], e[int(len(e) * 0.9)]
    size = (pos.max(axis=0) - pos.min(axis=0)) * 50
    print("FOOD %-16s %4d tris, area %.3f, %5.0f a unit2, edges %.2f..%.2f cm (median %.2f), worst sliver %.1f (%s), size %.1f x %.1f x %.1f cm" % (
        f.name, tris, area, tris / area, lo, hi, float(np.median(e)), worst, where, *size))
    return tris, area
