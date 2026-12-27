# The cut side of the ground the shop stands on (item 2017, the owner's 「這邊厚度在均勻加深，甚至可以看到一些管線或是化石，增加趣味感」): the layers
# of the earth and what's in them, one picture (1024 x 1024) for all of it, and each thing found in it a low relief that stands a little out of
# the cut. guestbar/groundCut lays them round the ground's edge; game/world/groundCut says where.
#
#   blender -b --factory-startup --python blender/groundcut.py -- "<the project>" [preview.png]
#
# Everything's shaped first (a height for each point of the picture, in the floor's units: stones, ribs, teeth, whorls), then lit once from the
# top left with the shade that gathers in its hollows, so the painted light sits on the forms the relief itself is made from: the relief's points
# take their height from the same shapes. The layers: three strips that repeat every TILE along the cut, their lower halves the same to the dot (the
# road's bed ends in a slope over the plain earth: no seam below it), all of them running round on themselves.
import bpy, sys, os, math, zlib
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

ARGS = sys.argv[sys.argv.index('--') + 1:]
ROOT = ARGS[0]
OUT = os.path.join(ROOT, 'public', 'models', 'groundCut.glb')
PREVIEW = ARGS[1] if len(ARGS) > 1 else None
SIZE = 1024
# the cut's depth and one repeat of its layers (game/world/groundCut's CUT.depth and CUT.tile), in the floor's units
DEEP, TILE = 0.28, 2.4
SS = 3


def rng(name):
    return np.random.default_rng(zlib.crc32(name.encode()))


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def noise(r, h, w, cy, cx):
    """value noise, running round on itself both ways"""
    g = r.random((cy, cx))
    y, x = np.arange(h) / h * cy, np.arange(w) / w * cx
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = (y - y0), (x - x0)
    fy, fx = (fy * fy * (3 - 2 * fy))[:, None], (fx * fx * (3 - 2 * fx))[None]
    y1, x1 = (y0 + 1) % cy, (x0 + 1) % cx
    return (g[y0][:, x0] * (1 - fx) + g[y0][:, x1] * fx) * (1 - fy) + (g[y1][:, x0] * (1 - fx) + g[y1][:, x1] * fx) * fy


def fbm(r, h, w, cy, cx, n=4):
    o, a, t = 0, 1, 0
    for k in range(n):
        o = o + a * noise(r, h, w, max(1, cy * 2 ** k), cx * 2 ** k); t += a; a *= 0.55
    return o / t


def blur(a, r, wrap=False):
    """three passes of a box, `r` dots each way"""
    r = max(1, int(round(r)))
    for _ in range(2):
        for ax in (0, 1):
            p = np.pad(a, [(r + 1, r) if q == ax else (0, 0) for q in (0, 1)], mode='wrap' if (wrap and ax == 1) else 'edge')
            c = np.cumsum(p, axis=ax, dtype=np.float64)
            a = ((c[2 * r + 1:] - c[:-2 * r - 1]) if ax == 0 else (c[:, 2 * r + 1:] - c[:, :-2 * r - 1])) / (2 * r + 1)
    return a.astype(np.float32)


def curve(pts, n=8, closed=False):
    """a smooth line through points (Catmull-Rom)"""
    P = np.array(pts, float)
    if closed:
        P = np.vstack([P[-1], P, P[0], P[1]])
    else:
        P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for t in np.arange(n) / n:
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed:
        out.append(P[-2])
    return np.array(out)


class Pic:
    """a picture `w` by `h` units (x to the right, y down): its colour, its height and what of it's the thing itself"""

    def __init__(s, w, h, ppu, wrap=False, back=(0, 0, 0)):
        s.w, s.h, s.k, s.wrap = w, h, ppu * SS, wrap
        s.W, s.H = int(round(w * ppu)) * SS, int(round(h * ppu)) * SS
        s.c = np.zeros((s.H, s.W, 3), np.float32) + np.array(back, np.float32)
        s.z = np.zeros((s.H, s.W), np.float32)
        s.a = np.zeros((s.H, s.W), bool)

    def win(s, x0, y0, x1, y1):
        a, b = max(0, int(x0 * s.k) - 2), min(s.W, int(x1 * s.k) + 3)
        c, d = max(0, int(y0 * s.k) - 2), min(s.H, int(y1 * s.k) + 3)
        if a >= b or c >= d:
            return None
        X, Y = np.meshgrid((np.arange(a, b) + 0.5) / s.k, (np.arange(c, d) + 0.5) / s.k)
        return (slice(c, d), slice(a, b)), X, Y

    def lay(s, sl, m, z, col, over=True, mark=True, alpha=1.0):
        """laid on where `m` (0..1 or yes/no): its height over what's there (or the higher of the two), its colour"""
        m = m.astype(np.float32) * alpha
        zz = s.z[sl]
        s.z[sl] = np.where(m > 0.5, (z if over else np.maximum(zz, z)), zz)
        keep = m if over else m * (z >= zz)
        s.c[sl] = s.c[sl] * (1 - keep[..., None]) + np.asarray(col, np.float32) * keep[..., None]
        if mark:
            s.a[sl] |= m > 0.5

    def tint(s, sl, m, col):
        s.c[sl] = s.c[sl] * (1 - m[..., None]) + np.asarray(col, np.float32) * m[..., None]

    def around(s, f, x0, x1):
        """drawn again a repeat off where it goes over an end of the strip"""
        f(0.0)
        if s.wrap:
            if x0 < 0: f(s.w)
            if x1 > s.w: f(-s.w)

    def stroke(s, pts, wide, h, col, base=0.0, over=False, taper=None, mark=True, edge=None):
        """a rod along a line: `wide` across (its half width; from its start to its end by `taper`), `h` high, round"""
        P = np.array(pts, float)
        n = len(P)
        W = np.full(n, wide) if taper is None else np.array([wide * taper(t) for t in np.linspace(0, 1, n)])
        lo, hi = P.min(0) - W.max(), P.max(0) + W.max()

        def f(dx):
            q = s.win(lo[0] + dx, lo[1], hi[0] + dx, hi[1])
            if q is None: return
            sl, X, Y = q
            best = np.full(X.shape, 9.0)
            for i in range(n - 1):
                (ax, ay), (bx, by) = P[i] + (dx, 0), P[i + 1] + (dx, 0)
                vx, vy = bx - ax, by - ay
                t = np.clip(((X - ax) * vx + (Y - ay) * vy) / max(vx * vx + vy * vy, 1e-12), 0, 1)
                w = W[i] + (W[i + 1] - W[i]) * t
                best = np.minimum(best, np.hypot(X - ax - vx * t, Y - ay - vy * t) / np.maximum(w, 1e-6))
            m = best < 1
            z = base + h * np.sqrt(np.clip(1 - best * best, 0, 1))
            c = np.asarray(col, np.float32)
            if edge is not None:
                c = c + (np.asarray(edge, np.float32) - c) * smooth(0.55, 1, best)[..., None]
            s.lay(sl, m, z, c, over, mark)
        s.around(f, lo[0], hi[0])

    def poly(s, pts, h, col, r=0.01, base=0.0, over=True, mark=True, edge=None, flat=False, z=None):
        """a shape: domed up over `r` in from its edge (`flat`: a chamfer) to `h`"""
        P = np.array(pts, float)
        lo, hi = P.min(0), P.max(0)

        def f(dx):
            q = s.win(lo[0] + dx, lo[1], hi[0] + dx, hi[1])
            if q is None: return
            sl, X, Y = q
            inside = np.zeros(X.shape, bool)
            d = np.full(X.shape, 9.0)
            for i in range(len(P)):
                (ax, ay), (bx, by) = P[i] + (dx, 0), P[(i + 1) % len(P)] + (dx, 0)
                if ay != by:
                    inside ^= ((ay > Y) != (by > Y)) & (X < (bx - ax) * (Y - ay) / (by - ay) + ax)
                vx, vy = bx - ax, by - ay
                t = np.clip(((X - ax) * vx + (Y - ay) * vy) / max(vx * vx + vy * vy, 1e-12), 0, 1)
                d = np.minimum(d, np.hypot(X - ax - vx * t, Y - ay - vy * t))
            k = np.clip(d / r, 0, 1)
            hh = base + h * (k if flat else np.sqrt(1 - (1 - k) ** 2))
            if z is not None: hh = hh + z(X - dx, Y)
            c = np.asarray(col, np.float32)
            if edge is not None:
                c = c + (np.asarray(edge, np.float32) - c) * (1 - smooth(0, 1, k))[..., None]
            s.lay(sl, inside, hh, c, over, mark)
        s.around(f, lo[0], hi[0])

    def blob(s, x, y, rx, ry, h, col, turn=0.0, r=None, wob=None, **kw):
        t = np.linspace(0, 2 * math.pi, 28, endpoint=False)
        k = np.ones(28)
        if wob is not None:
            for f in (2, 3, 5): k += wob.uniform(-1, 1) * 0.09 * np.sin(f * t + wob.uniform(0, 6.3))
        px, py = np.cos(t) * rx * k, np.sin(t) * ry * k
        c, sn = math.cos(turn), math.sin(turn)
        s.poly(np.stack([x + px * c - py * sn, y + px * sn + py * c], 1), h, col, r=r or min(rx, ry) * 0.95, **kw)

    def mottle(s, r, amp, cell, sl=None):
        """its colour a little lighter and darker in patches"""
        n = fbm(r, s.H, s.W, max(1, int(s.h / cell)), max(1, int(s.w / cell)), 4) - 0.5
        s.c *= (1 + amp * 2 * n)[..., None]

    def done(s, dif=0.75, hollow=0.55, near=0.006, wide=0.02, floor=None):
        """lit from the top left, darker in its hollows; brought down to its size"""
        z = s.z
        pad = [(1, 1), (1, 1)]
        zz = np.pad(z, pad, mode='edge')
        if s.wrap: zz[1:-1, 0], zz[1:-1, -1] = z[:, -1], z[:, 0]
        gx, gy = (zz[1:-1, 2:] - zz[1:-1, :-2]) * s.k / 2, (zz[2:, 1:-1] - zz[:-2, 1:-1]) * s.k / 2
        n = 1 / np.sqrt(1 + gx * gx + gy * gy)
        L = np.array([-0.42, -0.74, 0.62]); L = L / np.linalg.norm(L)
        lit = np.clip((-gx * L[0] - gy * L[1] + L[2]) * n, 0, 1)
        k = 1 - dif + dif * lit / L[2]
        k = np.where(k > 1, 1 + (k - 1) * 0.55, k)
        for r, a in ((near, hollow), (wide, hollow * 0.6)):
            k = k * (1 - a * np.clip((blur(z, r * s.k, s.wrap) - z) / r, 0, 0.9))
        c = np.clip(s.c / 255 * k[..., None], 0, 1)
        lin = c ** 2.2
        small = lambda q: q.reshape(s.H // SS, SS, s.W // SS, SS, *q.shape[2:]).mean((1, 3))
        a = small(s.a.astype(np.float32))
        w = np.maximum(s.a, 1e-4)[..., None] if floor is None else np.ones_like(lin[..., :1])
        rgb = small(lin * w) / np.maximum(small(np.broadcast_to(w, lin.shape).astype(np.float32)), 1e-6)
        return rgb ** (1 / 2.2), a, small(z)


# ---------------------------------------------------------------- the layers
PPU = SIZE / TILE
HUMUS, LOAM, SAND, CLAY, ROCK = (104, 76, 54), (164, 122, 84), (214, 186, 142), (180, 122, 90), (140, 143, 150)


def wave(r, amp, ks=(1, 2, 3, 5, 9)):
    p = [(k, r.uniform(0, 6.3), r.uniform(0.6, 1) / k ** 0.75) for k in ks]
    return lambda u: amp * sum(a * np.sin(2 * math.pi * k * u / TILE + f) for k, f, a in p)


def cells(r, X, Y, n, sx, sy, y0, y1, loose=0.3):
    """a paving of `n` cells over the strip between y0 and y1 (nearest seed, sx by sy its stretch), round on itself: which, how far from its edge"""
    # (seeds on a jittered grid, so none's a sliver)
    cols = max(2, int(round(math.sqrt(n * (TILE / sx) / ((y1 - y0) / sy)))))
    rows = max(1, int(round(n / cols)))
    P = np.array([((i + 0.5 * (j % 2) + r.uniform(-loose, loose)) / cols * TILE, y0 + (j + 0.5 + r.uniform(-loose, loose)) / rows * (y1 - y0)) for j in range(rows) for i in range(cols)])
    N = len(P)
    A = np.vstack([P, P + (TILE, 0), P - (TILE, 0)])
    A = A[(A[:, 0] > -0.4) & (A[:, 0] < TILE + 0.4)] if TILE > 1 else A
    ids = np.array([np.argmin(np.hypot(*(np.mod(P[:, 0] - a[0] + TILE / 2, TILE) - TILE / 2, P[:, 1] - a[1]))) for a in A])
    f1 = np.full(X.shape, 1e9, np.float32); f2 = f1.copy(); i1 = np.zeros(X.shape, int); i2 = i1.copy()
    for k, (ax, ay) in enumerate(A):
        d = (((X - ax) / sx) ** 2 + ((Y - ay) / sy) ** 2).astype(np.float32)
        a = d < f1; b = (~a) & (d < f2)
        f2 = np.where(a, f1, np.where(b, d, f2)); i2 = np.where(a, i1, np.where(b, k, i2))
        f1 = np.where(a, d, f1); i1 = np.where(a, k, i1)
    gap = np.hypot((A[i1, 0] - A[i2, 0]) / sx, (A[i1, 1] - A[i2, 1]) / sy)
    return ids[i1], (f2 - f1) / np.maximum(2 * gap, 1e-6), X - A[i1, 0], Y - A[i1, 1], N


def strip(kind):
    s = Pic(TILE, DEEP, PPU, wrap=True)
    sl, X, Y = s.win(-1, -1, 9, 9)
    # (the same seeds for what's below the sand in all three: the same to the dot)
    r = rng('groundcut-below')
    w_sand, w_clay, w_rock, w_top = wave(r, 0.0056), wave(r, 0.0074), wave(r, 0.0092), wave(r, 0.0050)
    y_sand, y_clay, y_rock = 0.35 * DEEP + w_sand(X), 0.455 * DEEP + w_clay(X), 0.655 * DEEP + w_rock(X)
    n = lambda q, cy, cx, k=4: fbm(rng('groundcut-' + q), s.H, s.W, cy, cx, k) - 0.5
    fine, soft = n('fine', 40, 320, 2), n('soft', 4, 28, 4)
    # ---- the sand: pale, its grains, little round pebbles at its foot
    s.c[:] = np.array(SAND, np.float32) * (1 + 0.16 * soft + 0.10 * fine)[..., None]
    s.z[:] = 0.0012 * fine
    # ---- the clay: laid down in still water, thin even bands of it
    m = Y > y_clay
    lam = np.sin((Y - y_clay) / DEEP * 2 * math.pi * 17 + 1.5 * soft)
    s.lay(sl, m, 0.0016 + 0.0004 * lam, np.array(CLAY, np.float32) * (1 + 0.055 * lam + 0.14 * soft + 0.03 * fine)[..., None])
    # ---- the rock: blocks of it, bedded flat, each its own grey, cracked between
    r = rng('groundcut-rock')
    bx, by = n('bend', 5, 40, 3) * 0.07, n('bend2', 5, 34, 3) * 0.016
    ids, d, dx, dy, N = cells(r, X + bx, Y + by, 40, 1.0, 0.22, 0.655 * DEEP, 1.02 * DEEP)
    tone, warm, tx, ty = r.uniform(0.86, 1.1, N), r.uniform(-1, 1, N), r.uniform(-1, 1, N), r.uniform(-1, 0.6, N)
    m = Y > y_rock
    bed = np.sin((Y - w_rock(X) * 0.7) / DEEP * 2 * math.pi * 23 + 4 * soft)
    col = np.array(ROCK, np.float32) * (tone[ids] * (1 + 0.10 * soft + 0.035 * bed + 0.05 * fine))[..., None] + warm[ids][..., None] * np.array((7, 1, -8), np.float32)
    col = col * (1 - 0.22 * smooth(0.90, 1.0, Y / DEEP))[..., None]
    z = 0.0052 * np.clip(d / 0.012, 0, 1) ** 0.6 + 0.0045 * (tx[ids] * dx / 0.12 + ty[ids] * dy / 0.05) * 0.5 + 0.0012 * bed * 0.4
    top = np.clip((Y - y_rock) / 0.006, 0, 1)
    s.lay(sl, m, 0.002 + z * top, col)
    s.tint(sl, m * (1 - smooth(0.0006, 0.0028, d)) * 0.55, (78, 78, 90))
    # (a few chips of it loose in the clay just over it, a shell or two in the clay)
    r = rng('groundcut-bits')
    for i in range(16):
        x = r.uniform(0, TILE); q = r.uniform(0.005, 0.011)
        t = r.uniform(0.85, 1.08)
        s.blob(x, 0.655 * DEEP + float(w_rock(x)) - r.uniform(0.006, 0.02), q, q * r.uniform(0.5, 0.75), 0.004, np.array(ROCK) * t, turn=r.uniform(-0.4, 0.4), wob=r)
    for i in range(44):
        x = r.uniform(0, TILE); q = r.uniform(0.0035, 0.0085)
        t = r.uniform(0.72, 1.12)
        s.blob(x, 0.455 * DEEP + float(w_clay(x)) - q * r.uniform(0.6, 2.4), q, q * r.uniform(0.62, 0.9), 0.0035, np.array((176, 160, 140)) * t, turn=r.uniform(-0.5, 0.5), wob=r)
    # ---- above the sand: what's its own
    m = Y < y_sand
    if kind == 'soil' or kind == 'road':
        s.lay(sl, m, 0.0022 + 0.0014 * fine, np.array(LOAM, np.float32) * (1 + 0.26 * soft + 0.09 * fine)[..., None])
    if kind == 'soil':
        r = rng('groundcut-soil')
        for i in range(26):
            q = r.uniform(0.0045, 0.0125); x = r.uniform(0, TILE); y = r.uniform(0.17, 0.31) * DEEP
            s.blob(x, y, q, q * r.uniform(0.6, 0.85), 0.006, np.array((172, 160, 146)) * r.uniform(0.78, 1.12), turn=r.uniform(-0.5, 0.5), wob=r)
        y_h = 0.125 * DEEP + w_top(X) + 0.004 * n('ragged', 2, 90, 3) * 2
        s.lay(sl, Y < y_h, 0.0046 + 0.0026 * n('crumb', 26, 220, 2), np.array(HUMUS, np.float32) * (1 + 0.30 * soft + 0.22 * fine)[..., None])
        # (the grass's roots, hanging down out of it: fine, pale)
        for i in range(74):
            x = r.uniform(0, TILE); y = 0.03 * DEEP; P = [(x, y)]; far = r.uniform(0.10, 0.27) * DEEP
            for k in range(5):
                x += r.uniform(-0.007, 0.007); y += far / 5; P.append((x, y))
            s.stroke(curve(P, 4), r.uniform(0.0011, 0.0021), 0.0022, np.array((214, 188, 146)) * r.uniform(0.7, 1), base=0.0046, taper=lambda t: 1 - 0.75 * t)
        for i in range(120):
            x = r.uniform(0, TILE); q = r.uniform(0.003, 0.007)
            s.blob(x, r.uniform(0.0, 0.10) * DEEP, q, q * 0.8, 0.0045, np.array(HUMUS) * r.uniform(0.8, 1.3), base=0.003, wob=r)
    elif kind == 'road':
        # (under the asphalt: broken stone rolled down hard, then the sand it's bedded on)
        r = rng('groundcut-road')
        w2 = wave(r, 0.0024)
        bx, by = n('grit', 26, 200, 2) * 0.012, n('grit2', 26, 200, 2) * 0.010
        ids, d, dx, dy, N = cells(r, X + bx, Y + by, 420, 1.0, 0.8, -0.01, 0.30 * DEEP, 0.46)
        tone, warm, tx, ty = r.uniform(0.8, 1.1, N), r.uniform(-1, 1, N), r.uniform(-1, 1, N), r.uniform(-1, 1, N)
        m = Y < 0.285 * DEEP + w2(X)
        col = np.array((156, 149, 138), np.float32) * (tone[ids] * (1 + 0.10 * fine))[..., None] + warm[ids][..., None] * np.array((8, 2, -8), np.float32)
        s.lay(sl, m, 0.0055 * np.clip(d / 0.005, 0, 1) ** 0.8 + 0.004 * (tx[ids] * dx + ty[ids] * dy) / 0.012, col)
        s.tint(sl, m * (1 - smooth(0.0004, 0.0026, d)) * 0.7, (112, 96, 78))
    else:
        # (under the shop: earth rammed down layer on layer over a course of boulders, as old houses stand on)
        r = rng('groundcut-shop')
        top = 0.075 * DEEP + 0.5 * w_top(X)
        step = 0.040 * DEEP
        k = np.floor((Y - top + 0.3 * w_sand(X)) / step).astype(int)
        f = (Y - top + 0.3 * w_sand(X)) / step - k
        t = np.array([1.06, 0.88, 1.0, 0.82, 1.1, 0.92, 1.03, 0.85, 1.0, 1.0])[np.clip(k, 0, 9)]
        s.lay(sl, m, 0.004 + 0.0026 * np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1)) + 0.001 * fine, np.array((190, 146, 100), np.float32) * (t * (1 + 0.14 * soft + 0.09 * fine))[..., None])
        s.lay(sl, Y < top, 0.0046 + 0.0026 * n('crumb', 26, 220, 2), np.array(HUMUS, np.float32) * (1 + 0.3 * soft + 0.22 * fine)[..., None])
        x = 0.0
        while x < TILE - 0.02:
            q = r.uniform(0.018, 0.032)
            if x + 2 * q > TILE: q = (TILE - x) / 2
            s.blob(x + q, 0.352 * DEEP + float(w_sand(x + q)) + r.uniform(-0.003, 0.004), q * 1.03, r.uniform(0.016, 0.021), 0.013, np.array((150, 148, 150)) * r.uniform(0.8, 1.14), r=0.014, wob=r)
            x += 2 * q
    # (where one layer lies on the next: a hair of shade under each)
    for yb, k in ((y_clay, 0.34), (y_rock, 0.4)):
        s.c *= (1 - k * np.exp(-np.clip((yb - Y) / 0.0022, -9, 9) ** 2))[..., None]
    s.a[:] = True
    return s.done(dif=0.8, hollow=0.6)


# ---------------------------------------------------------------- what's found in it
BIG = 900   # dots to a unit
FINDS = {}


def find(name, w, h, tall):
    """`tall`: how far its highest point stands out of the cut"""
    def deco(f):
        FINDS[name] = (w, h, tall, f)
        return f
    return deco


def slab(s, r, col, inset=0.004, n=15, h=0.012, k=0.10):
    """a piece of stone broken out flat, its edge chipped"""
    w, hh = s.w / 2 - inset, s.h / 2 - inset
    P = []
    for i in range(n):
        a = 2 * math.pi * (i + r.uniform(-0.25, 0.25)) / n
        c, sn = math.cos(a), math.sin(a)
        q = (abs(c) ** 3.2 + abs(sn) ** 3.2) ** (-1 / 3.2) * r.uniform(1 - k, 1)
        P.append((s.w / 2 + w * c * q, s.h / 2 + hh * sn * q))
    s.poly(P, h, col, r=0.009, flat=True)
    m = s.a.copy()
    y = np.arange(s.H)[:, None] / s.k
    n1 = fbm(r, s.H, s.W, 4, 8, 4) - 0.5
    s.c *= (1 + 0.22 * n1 + 0.03 * np.sin(y / 0.006 + 6 * n1))[..., None]
    return m


@find('Fish', 0.50, 0.165, 0.016)
def fish(s):
    """the shop's own ancestor: a whole one, every bone of it, dark on its pale slab"""
    r = rng('groundcut-fish')
    slab(s, r, (226, 206, 166))
    B, D = (104, 66, 40), (70, 44, 28)
    ln = lambda P, w, h=0.004, c=B, t=None: s.stroke(curve(P, 6), w, h, c, base=0.012, taper=t, mark=False)
    cy = lambda x: 0.082 + 0.007 * math.sin((x - 0.12) * 11)
    # (where its body lay: a shade of it in the stone)
    out = curve([(0.05, 0.085), (0.09, 0.052), (0.16, 0.036), (0.25, 0.044), (0.33, 0.066), (0.385, 0.08), (0.385, 0.094), (0.33, 0.108), (0.24, 0.13), (0.15, 0.13), (0.085, 0.112)], 6, True)
    q = Pic(s.w, s.h, s.k / SS); q.poly(out, 1, (255, 255, 255), r=0.012)
    s.tint((slice(None), slice(None)), np.clip(blur(q.a.astype(np.float32), 0.004 * s.k), 0, 1) * 0.42, (176, 138, 92))
    # (the backbone, bead by bead; a spine up and a rib down from each, longest behind the head)
    xs = np.linspace(0.142, 0.392, 25)
    for i, x in enumerate(xs):
        t = i / 24
        up = 0.036 * (1 - t) ** 0.8 + 0.006
        dn = (0.043 * math.sin(math.pi * min(1, (t + 0.18) * 1.05)) ** 0.8 if t < 0.72 else 0.036 * (1 - t) + 0.006)
        ln([(x, cy(x)), (x + 0.007, cy(x) - up * 0.55), (x + 0.019, cy(x) - up)], 0.00165, 0.003, t=lambda q: 1 - 0.5 * q)
        ln([(x, cy(x)), (x + 0.003, cy(x) + dn * 0.5), (x + 0.016 * (1 - 0.4 * t), cy(x) + dn)], 0.0019, 0.003, t=lambda q: 1 - 0.5 * q)
    for i, x in enumerate(xs):
        s.blob(x, cy(x), 0.0044, 0.0042 - 0.0014 * i / 24, 0.0052, D if i % 2 else B, base=0.012, over=True, mark=False)
    # (the tail's fan, the fins' rays)
    for a in np.linspace(-0.78, 0.78, 13):
        L = 0.055 + 0.026 * abs(a)
        ln([(0.392, cy(0.392) + a * 0.006), (0.392 + L * 0.5, cy(0.392) + a * 0.030), (0.392 + L, cy(0.392) + a * 0.068)], 0.0021, 0.003, t=lambda q: 1.1 - 0.5 * q)
    for i in range(10):
        x = 0.185 + i * 0.0105
        ln([(x, cy(x) - 0.030 + i * 0.0012), (x + 0.008, cy(x) - 0.052 + i * 0.0021)], 0.0017, 0.003)
    for i in range(8):
        x = 0.292 + i * 0.0075
        ln([(x, cy(x) + 0.021 - i * 0.0011), (x + 0.008, cy(x) + 0.040 - i * 0.002)], 0.0016, 0.003)
    for i in range(5):
        ln([(0.150 + i * 0.002, 0.116), (0.166 + i * 0.006, 0.139 - i * 0.002)], 0.0015, 0.003)
    # (the head: its plates, the jaw a little open, the eye's ring, the gill's cover)
    s.poly(curve([(0.044, 0.084), (0.066, 0.063), (0.096, 0.047), (0.128, 0.046), (0.143, 0.066), (0.144, 0.094), (0.126, 0.115), (0.098, 0.112), (0.072, 0.099), (0.056, 0.092)], 6, True), 0.0055, B, r=0.010, base=0.012, mark=False)
    ln([(0.050, 0.097), (0.074, 0.107), (0.102, 0.121)], 0.0036, 0.005)
    ln([(0.112, 0.052), (0.122, 0.072), (0.117, 0.095), (0.104, 0.110)], 0.0024, 0.008, D)
    ln([(0.128, 0.056), (0.135, 0.076), (0.131, 0.098)], 0.0018, 0.007, D)
    s.blob(0.088, 0.075, 0.0112, 0.0112, 0.008, D, base=0.013, mark=False)
    s.blob(0.088, 0.075, 0.0072, 0.0072, 0.001, (226, 206, 166), base=0.011, mark=False)
    s.blob(0.0885, 0.0755, 0.0034, 0.0034, 0.004, D, base=0.012, mark=False)
    # (a crack across the slab's corner)
    ln([(0.405, 0.012), (0.418, 0.034), (0.440, 0.044), (0.452, 0.066), (0.49, 0.078)], 0.0011, -0.004, (150, 120, 84))


@find('Skull', 0.36, 0.172, 0.030)
def skull(s):
    """a meat-eater's: its teeth still in it, the first bones of its neck going on into the rock"""
    r = rng('groundcut-skull')
    BONE, EDGE, DARK, TOOTH = (238, 222, 188), (196, 166, 122), (66, 48, 40), (252, 244, 222)
    # (the neck first, under the head: its bones on the one line)
    s.stroke(curve([(0.250, 0.062), (0.276, 0.068), (0.305, 0.081), (0.336, 0.101)], 6), 0.0085, 0.008, EDGE)
    for i, (x, y, k, a) in enumerate([(0.272, 0.066, 1.0, 0.35), (0.303, 0.080, 0.94, 0.5), (0.331, 0.098, 0.86, 0.62)]):
        c, sn = math.cos(a), math.sin(a)
        s.stroke([(x, y), (x + sn * 0.034 * k + 0.004, y - c * 0.034 * k)], 0.0068 * k, 0.010, EDGE, taper=lambda t: 1 - 0.45 * t)
        s.stroke([(x, y), (x - sn * 0.026 * k, y + c * 0.026 * k)], 0.0056 * k, 0.009, EDGE, taper=lambda t: 1 - 0.5 * t)
        s.blob(x, y, 0.0165 * k, 0.0145 * k, 0.018, BONE, turn=a, edge=EDGE, wob=r)
    # (the lower jaw, dropped open a little, its teeth)
    jaw = curve([(0.022, 0.124), (0.040, 0.129), (0.080, 0.129), (0.125, 0.122), (0.170, 0.109), (0.212, 0.098), (0.240, 0.100), (0.246, 0.112), (0.228, 0.126), (0.185, 0.139), (0.130, 0.151), (0.080, 0.158), (0.040, 0.155), (0.022, 0.144)], 5, True)
    for i in range(10):
        x = 0.034 + i * 0.0135
        L = (0.017 if i % 2 else 0.013) * (1 - 0.03 * i)
        s.stroke(curve([(x, 0.131 - i * 0.0011), (x + 0.0015, 0.124 - i * 0.0011), (x + 0.005, 0.131 - i * 0.0011 - L)], 4), 0.0046, 0.009, TOOTH, base=0.006, taper=lambda t: 1.02 - 0.85 * t, edge=EDGE)
    s.poly(jaw, 0.016, BONE, r=0.012, edge=EDGE)
    s.stroke(curve([(0.12, 0.139), (0.17, 0.127), (0.215, 0.113)], 5), 0.0030, -0.003, (150, 118, 84), base=0.014, over=True)
    # (the upper teeth, hanging down over them)
    for i in range(11):
        x = 0.022 + i * 0.0148
        L = [0.015, 0.021, 0.018, 0.026, 0.021, 0.027, 0.020, 0.024, 0.017, 0.018, 0.013][i]
        y = 0.093 - 0.004 * math.sin(i * 0.35)
        s.stroke(curve([(x, y), (x + 0.0012, y + L * 0.5), (x + 0.0062, y + L)], 4), 0.0060, 0.012, TOOTH, base=0.010, taper=lambda t: 1.02 - 0.88 * t, edge=EDGE, over=True)
    # (the skull over all: the snout, the brow, the deep back of it)
    top = curve([(0.008, 0.076), (0.014, 0.058), (0.034, 0.045), (0.066, 0.040), (0.100, 0.035), (0.132, 0.026), (0.154, 0.013), (0.180, 0.009), (0.208, 0.014), (0.236, 0.022), (0.257, 0.036), (0.259, 0.058), (0.250, 0.080),
                 (0.240, 0.102), (0.222, 0.108), (0.208, 0.094), (0.186, 0.090), (0.150, 0.096), (0.110, 0.099), (0.066, 0.101), (0.030, 0.101), (0.012, 0.094)], 5, True)
    s.poly(top, 0.026, BONE, r=0.020, edge=EDGE)
    # (its ridges: over the nose, the brow over the eye, the cheek)
    ridge = lambda P, w: s.stroke(curve(P, 6), w, 0.005, (248, 236, 206), base=0.024, mark=False)
    ridge([(0.026, 0.053), (0.070, 0.046), (0.112, 0.040), (0.140, 0.030)], 0.0045)
    ridge([(0.143, 0.027), (0.168, 0.019), (0.196, 0.024)], 0.0066)
    ridge([(0.128, 0.088), (0.165, 0.080), (0.205, 0.082)], 0.0042)
    # (its holes)
    for P in ([(0.080, 0.075), (0.106, 0.049), (0.128, 0.054), (0.136, 0.076), (0.112, 0.083)], [(0.052, 0.072), (0.062, 0.060), (0.072, 0.066), (0.070, 0.077), (0.058, 0.079)],
              [(0.156, 0.038), (0.176, 0.032), (0.188, 0.044), (0.180, 0.064), (0.167, 0.074), (0.158, 0.058)], [(0.203, 0.036), (0.222, 0.034), (0.234, 0.050), (0.230, 0.078), (0.216, 0.086), (0.206, 0.066)],
              [(0.022, 0.066), (0.032, 0.058), (0.040, 0.063), (0.032, 0.071)]):
        s.poly(curve(P, 6, True), -0.010, DARK, r=0.006, base=0.020, mark=False, edge=(120, 90, 66))
    s.mottle(r, 0.09, 0.03)


@find('Ammonite', 0.15, 0.142, 0.024)
def ammonite(s):
    r = rng('groundcut-ammonite')
    sl, X, Y = s.win(-1, -1, 9, 9)
    cx, cy, R, g = 0.066, 0.076, 0.076, 0.50
    dx, dy = X - cx, Y - cy
    rho, phi = np.hypot(dx, dy) + 1e-9, np.arctan2(-dy, dx)          # (turning left from its mouth on the right)
    # (which turn of the spiral: its outer wall R * g ** t at `t` turns in from the mouth)
    turn = np.mod(-phi / (2 * math.pi) + 0.03, 1)
    n = np.floor(np.log(rho / R) / math.log(g) - turn)
    outer = R * g ** (turn + n)
    m = (n >= 0) & (rho > 0.0022)
    k = np.clip((outer - rho) / (outer * (1 - g)), 0, 1)
    t = turn + n
    rib = np.cos(2 * math.pi * 27 * turn + 2.2 * (k - 0.5))
    z = 0.024 * (outer / R) ** 0.55 * np.sqrt(np.clip(1 - (2 * k - 1) ** 2, 0, 1)) * (1 + 0.10 * rib)
    a, b = np.array((226, 176, 116), np.float32), np.array((150, 86, 62), np.float32)
    f = np.clip(t / 2.6, 0, 1)[..., None]
    col = (a * (1 - f) + b * f) * (1 + 0.10 * rib + 0.10 * np.cos(2 * math.pi * 4 * turn))[..., None]
    s.lay(sl, m, z, col)
    s.lay(sl, rho <= 0.0045, 0.008, b)
    s.stroke(curve([(cx + R * 0.56, cy - 0.013), (cx + R * 0.80, cy - 0.019), (cx + R * 1.00, cy - 0.014)], 6), 0.0055, 0.024, (242, 206, 152), over=True, edge=(196, 146, 96))
    s.mottle(r, 0.12, 0.02)


@find('Trilobites', 0.25, 0.118, 0.018)
def trilobites(s):
    """three of them one behind the other"""
    r = rng('groundcut-trilobites')
    slab(s, r, (196, 188, 170), n=13, h=0.010)
    for x, y, k, a in ((0.060, 0.063, 1.0, -0.10), (0.136, 0.056, 0.88, 0.06), (0.200, 0.064, 0.72, -0.05)):
        q = s.win(x - 0.05, y - 0.05, x + 0.05, y + 0.05)
        sl, X, Y = q
        c, sn = math.cos(a), math.sin(a)
        u, v = ((X - x) * c + (Y - y) * sn) / k, (-(X - x) * sn + (Y - y) * c) / k          # (u along it, its head to the left)
        half = 0.0265 * np.sqrt(np.clip(1 - (np.abs(u) / 0.0405) ** 2.4, 0, 1))
        m = np.abs(v) < half
        w = np.clip(np.abs(v) / np.maximum(half, 1e-6), 0, 1)
        lobe = np.clip(np.abs(v) / 0.0088, 0, 1)
        seg = 0.5 + 0.5 * np.cos(2 * math.pi * (u - 0.35 * np.abs(v)) / 0.0058)
        body = (u > -0.016) & (u < 0.026)
        z = 0.010 * np.sqrt(np.clip(1 - w * w, 0, 1)) + 0.0045 * np.sqrt(np.clip(1 - lobe * lobe, 0, 1)) + np.where(body, 0.0024 * seg, 0.0018)
        z = z - 0.003 * np.exp(-((u + 0.0165) / 0.0011) ** 2) - 0.002 * np.exp(-((u - 0.0265) / 0.0011) ** 2)
        col = np.array((112, 84, 62), np.float32) * (0.86 + 0.26 * np.where(body, seg, 0.8))[..., None]
        s.lay(sl, m, 0.010 + k * z, col, mark=False)
        for e in (-1, 1):
            ex, ey = -0.0235, e * 0.0125
            s.blob(x + k * (ex * c - ey * sn), y + k * (ex * sn + ey * c), 0.0038 * k, 0.0030 * k, 0.005, (62, 44, 34), base=0.018, mark=False)
            # (its feelers, forward)
            P = [(-0.038, e * 0.006), (-0.047, e * 0.012), (-0.054, e * 0.021)]
            s.stroke(curve([(x + k * (p * c - q2 * sn), y + k * (p * sn + q2 * c)) for p, q2 in P], 5), 0.0011, 0.002, (112, 84, 62), base=0.010, mark=False)


@find('Pot', 0.186, 0.2, 0.034)
def pot(s):
    """a cooking pot pressed all over with cord, its rim in four peaks, leaning where it was left"""
    r = rng('groundcut-pot')
    CLAYC, EDGE, LOW = (206, 124, 78), (150, 80, 50), (118, 62, 42)
    a = 0.16
    c, sn = math.cos(a), math.sin(a)
    T = lambda P: [(0.093 + 0.92 * (x * c - y * sn), 0.105 + 0.92 * (x * sn + y * c)) for x, y in P]
    body = [(-0.068, -0.070), (-0.066, -0.088), (-0.050, -0.074), (-0.034, -0.070), (-0.018, -0.094), (0.000, -0.073), (0.016, -0.070), (0.036, -0.092), (0.050, -0.072), (0.068, -0.086), (0.066, -0.064),
            (0.054, -0.040), (0.050, -0.022), (0.056, 0.000), (0.054, 0.024), (0.042, 0.056), (0.031, 0.084), (-0.031, 0.084), (-0.042, 0.056), (-0.054, 0.024), (-0.056, 0.000), (-0.050, -0.022), (-0.054, -0.040)]
    s.poly(curve(T(body), 5, True), 0.026, CLAYC, r=0.030, edge=EDGE)
    m = s.a.copy()
    sl, X, Y = s.win(-1, -1, 9, 9)
    u, v = ((X - 0.093) * c + (Y - 0.105) * sn) / 0.92, (-(X - 0.093) * sn + (Y - 0.105) * c) / 0.92
    # (the cord's marks, slanting one way then the other in bands)
    band = np.floor((v - 0.004) / 0.021)
    cord = np.sin(2 * math.pi * (u * np.where(band % 2, 1, -1) + v * 0.9) / 0.0072) * np.sin(2 * math.pi * (u * np.where(band % 2, 1, -1) - v * 0.5) / 0.017)
    low = m & (v > 0.004) & (v < 0.078)
    s.z = np.where(low, s.z + 0.0011 * cord, s.z)
    s.c *= np.where(low, 1 + 0.10 * cord, 1)[..., None]
    # (coils laid on round it: under the rim, at the waist; and the swirls between)
    coil = lambda P, w=0.0040: s.stroke(curve(T(P), 8), w, 0.007, (224, 144, 92), base=0.024, mark=False)
    coil([(-0.053, -0.046), (-0.02, -0.040), (0.02, -0.040), (0.053, -0.046)])
    coil([(-0.052, -0.012), (-0.02, -0.005), (0.02, -0.005), (0.052, -0.012)])
    for x in (-0.034, -0.001, 0.032):
        t = np.linspace(0, 2.6 * math.pi, 22)
        coil([(x + (0.0120 - 0.0032 * q / 2.6) * math.cos(q) * (1 - q / 12), -0.026 + 0.0105 * math.sin(q) * (1 - q / 12)) for q in t], 0.0025)
    for x in (-0.066, -0.018, 0.036, 0.066):
        coil([(x * 0.98, -0.083), (x * 0.95, -0.066), (x * 0.90, -0.050)], 0.0034)
    # (soot where it stood in the fire; a crack, a piece gone from it)
    s.tint(sl, m * smooth(0.034, 0.080, v) * 0.45, (58, 44, 40))
    s.stroke(curve(T([(0.030, -0.066), (0.024, -0.036), (0.034, -0.012), (0.022, 0.014), (0.030, 0.038)]), 4), 0.0013, -0.006, LOW, base=0.024, over=True, mark=False)
    s.poly(T([(0.026, 0.022), (0.050, 0.016), (0.048, 0.036), (0.030, 0.042)]), -0.004, (60, 40, 32), r=0.004, base=0.016, mark=False)
    s.mottle(r, 0.12, 0.03)


def coin(s, x, y, q, base, squash=1.0, turn=0.0, col=(190, 154, 84), r=None):
    s.blob(x, y, q, q * squash, 0.004, col, turn=turn, r=0.0022, base=base)
    s.blob(x, y, q * 0.74, q * 0.74 * squash, -0.0012, np.array(col) * 0.86, turn=turn, r=0.0015, base=base + 0.004, mark=False)
    h, c, sn = q * 0.27, math.cos(turn), math.sin(turn)
    s.poly([(x + a * h * c - b * h * squash * sn, y + a * h * sn + b * h * squash * c) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], -0.002, (58, 46, 34), r=0.001, base=base + 0.003, mark=False)


@find('Coins', 0.236, 0.158, 0.030)
def coins(s):
    """somebody's savings: a jar on its side, its shoulder broken, the coins run out of it"""
    r = rng('groundcut-coins')
    # (the pocket of dark earth it was buried in)
    s.poly(curve([(0.010, 0.060), (0.030, 0.022), (0.080, 0.006), (0.140, 0.010), (0.176, 0.040), (0.214, 0.082), (0.231, 0.120), (0.214, 0.150), (0.150, 0.152), (0.080, 0.150), (0.026, 0.126)], 6, True), 0.004, (120, 88, 62), r=0.010, edge=(92, 66, 46))
    GLAZE, EDGE = (126, 104, 82), (82, 64, 50)
    body = curve([(0.020, 0.076), (0.030, 0.040), (0.062, 0.018), (0.104, 0.018), (0.134, 0.036), (0.146, 0.050), (0.158, 0.046), (0.168, 0.060), (0.170, 0.092), (0.160, 0.108), (0.148, 0.102), (0.132, 0.120), (0.098, 0.140), (0.058, 0.136), (0.028, 0.114)], 6, True)
    s.poly(body, 0.026, GLAZE, r=0.036, edge=EDGE)
    # (a run of ash glaze over its shoulder, rings from the wheel)
    s.poly(curve([(0.056, 0.022), (0.100, 0.020), (0.128, 0.036), (0.116, 0.050), (0.104, 0.044), (0.094, 0.062), (0.082, 0.046), (0.070, 0.056), (0.058, 0.040)], 6, True), 0.0035, (152, 170, 126), r=0.004, base=0.020, mark=False)
    for x in (0.045, 0.126):
        s.stroke(curve([(x + 0.004, 0.032), (x + 0.012, 0.078), (x + 0.002, 0.124)], 6), 0.0016, -0.003, EDGE, base=0.025, over=True, mark=False)
    # (its mouth, dark; the hole broken in its belly, full of coins)
    s.poly(curve([(0.154, 0.052), (0.166, 0.062), (0.168, 0.090), (0.158, 0.103), (0.152, 0.078)], 6, True), -0.010, (52, 38, 30), r=0.006, base=0.016, mark=False)
    s.poly([(0.052, 0.084), (0.070, 0.066), (0.092, 0.074), (0.110, 0.070), (0.124, 0.090), (0.110, 0.114), (0.084, 0.124), (0.060, 0.112)], -0.014, (48, 34, 28), r=0.006, base=0.022, mark=False)
    tones = [(214, 176, 98), (190, 150, 84), (166, 164, 112), (142, 156, 118), (226, 190, 112)]
    for i in range(20):
        coin(s, r.uniform(0.066, 0.110), 0.112 - 0.024 * r.random() ** 1.4, 0.0115, 0.012 + i * 0.0004, r.uniform(0.55, 0.95), r.uniform(-0.5, 0.5), tones[i % 5])
    for x, y, q, t in ((0.182, 0.122, 0.7, 0.2), (0.200, 0.134, 0.55, -0.1), (0.176, 0.140, 0.6, 0.1), (0.214, 0.122, 0.9, 0.4), (0.190, 0.108, 0.85, 0.0), (0.160, 0.128, 0.62, 0.3)):
        coin(s, x, y, 0.0122, 0.006, q, t, tones[int(x * 1000) % 5])


@find('Mole', 0.29, 0.152, 0.036)
def mole(s):
    """asleep in its round room, on a bed of dry grass"""
    r = rng('groundcut-mole')
    WALL, LIP = (92, 66, 48), (132, 98, 68)
    room = curve([(0.012, 0.096), (0.028, 0.050), (0.078, 0.020), (0.136, 0.014), (0.196, 0.024), (0.226, 0.034), (0.252, 0.022), (0.264, 0.006), (0.284, 0.012), (0.276, 0.040), (0.262, 0.064), (0.264, 0.100), (0.240, 0.134), (0.180, 0.146), (0.100, 0.146), (0.040, 0.132)], 6, True)
    s.poly(room, -0.004, WALL, r=0.014, base=0.004, edge=LIP)
    # (the bed: dry grass, wound round)
    for i in range(110):
        t = r.uniform(0.05, 0.95); x = 0.034 + t * 0.21; y = 0.131 - 0.018 * math.sin(math.pi * t) * r.random() + 0.006 * r.uniform(-1, 1)
        q = r.uniform(0.012, 0.028); a = r.uniform(-0.45, 0.45) + (0.5 - t) * -0.9
        s.stroke(curve([(x - q * math.cos(a), y - q * math.sin(a)), (x, y + 0.002), (x + q * math.cos(a), y + q * math.sin(a))], 4), 0.0016, 0.003, np.array((222, 192, 122)) * r.uniform(0.62, 1.05), base=0.002 + 0.00004 * i, mark=False)
    FUR, DARK, PINK = (112, 98, 106), (74, 62, 72), (244, 166, 152)
    # (its body, curled round; its little tail; its snout tucked down along the bed)
    s.stroke(curve([(0.216, 0.106), (0.234, 0.104), (0.243, 0.093)], 5), 0.0042, 0.008, PINK, base=0.008, taper=lambda t: 1 - 0.6 * t, mark=False)
    s.poly(curve([(0.080, 0.094), (0.098, 0.062), (0.136, 0.043), (0.180, 0.047), (0.212, 0.074), (0.219, 0.104), (0.200, 0.126), (0.150, 0.132), (0.104, 0.128), (0.080, 0.114)], 6, True), 0.032, FUR, r=0.042, base=0.004, edge=DARK, mark=False)
    s.poly(curve([(0.044, 0.110), (0.062, 0.097), (0.078, 0.078), (0.102, 0.068), (0.126, 0.078), (0.132, 0.102), (0.116, 0.121), (0.086, 0.125), (0.060, 0.120)], 6, True), 0.032, np.array(FUR) * 1.10, r=0.028, base=0.010, edge=DARK, mark=False)
    s.blob(0.0465, 0.1125, 0.0085, 0.0074, 0.012, PINK, base=0.022, mark=False)
    for y in (0.110, 0.115): s.blob(0.0415, y, 0.0014, 0.0014, -0.002, (150, 82, 78), base=0.034, mark=False)
    # (its eye shut, its whiskers, its smile)
    s.stroke(curve([(0.077, 0.0935), (0.0825, 0.0975), (0.0890, 0.0945)], 6), 0.0014, 0.001, (40, 30, 36), base=0.042, over=True, mark=False)
    s.stroke(curve([(0.056, 0.119), (0.064, 0.1195), (0.071, 0.1155)], 6), 0.0011, 0.001, (52, 38, 44), base=0.036, over=True, mark=False)
    for a in (-0.35, 0.0, 0.35):
        s.stroke([(0.059, 0.110), (0.073, 0.110 + a * 0.018)], 0.0007, 0.001, (206, 196, 200), base=0.041, over=True, mark=False)
    # (its great digging hand, over its chest)
    s.blob(0.124, 0.119, 0.0165, 0.0115, 0.010, PINK, turn=0.15, base=0.034, mark=False)
    for i in range(5):
        a = 2.35 + i * 0.38
        x, y = 0.124 + 0.0125 * math.cos(a), 0.120 - 0.0090 * math.sin(a) + 0.004
        s.stroke([(x, y), (x - 0.0120 + i * 0.0016, y + 0.0045 + i * 0.0016)], 0.0027, 0.007, (255, 238, 222), base=0.038, taper=lambda t: 1 - 0.6 * t, over=True, mark=False)
    # (the light on its back: velvet)
    for i in range(240):
        a = r.uniform(0, 1); x, y = 0.098 + 0.108 * a, 0.056 + 0.062 * r.random() + 0.02 * abs(a - 0.4)
        s.stroke([(x, y), (x + 0.0055, y + 0.0045)], 0.0008, 0.0012, np.array(FUR) * r.uniform(1.05, 1.28), base=0.034, mark=False) if s.c[int(y * s.k), int(x * s.k), 2] > 84 else None


@find('Ants', 0.35, 0.206, 0.006)
def ants(s):
    """their town: down from the grass, room by room, what the shop drops put by in one of them"""
    r = rng('groundcut-ants')
    WALL, LIP = (152, 112, 80), (92, 64, 46)
    rooms = [(0.118, 0.066, 0.046, 0.021, 0.08), (0.262, 0.078, 0.052, 0.023, -0.10), (0.064, 0.130, 0.044, 0.021, -0.08), (0.196, 0.142, 0.054, 0.024, 0.05), (0.300, 0.164, 0.038, 0.020, 0.1), (0.108, 0.184, 0.032, 0.015, 0.0)]
    ways = [[(0.176, 0.004), (0.172, 0.022), (0.150, 0.040), (0.132, 0.056)], [(0.172, 0.022), (0.196, 0.038), (0.230, 0.052), (0.250, 0.066)], [(0.092, 0.076), (0.080, 0.096), (0.070, 0.118)],
            [(0.142, 0.076), (0.166, 0.100), (0.180, 0.124)], [(0.282, 0.092), (0.300, 0.118), (0.304, 0.148)], [(0.078, 0.142), (0.092, 0.160), (0.102, 0.176)]]
    for P in ways: s.stroke(curve(P, 8), 0.0082, -0.003, WALL, base=0.0, edge=LIP, over=True)
    for x, y, a, b, t in rooms: s.blob(x, y, a, b, -0.004, WALL, turn=t, r=0.010, edge=LIP, wob=r)
    for P in ways: s.stroke(curve(P, 8), 0.0058, -0.003, WALL, base=-0.001, over=True)
    # (eggs in one, rice in another, leaves in the next, seeds, the queen in the biggest)
    bed = lambda k, n, q, h, cols: [s.blob(rooms[k][0] + r.uniform(-0.72, 0.72) * rooms[k][2] * (1 - 0.3 * i / n), rooms[k][1] + rooms[k][3] * (0.62 - 0.75 * i / n), q[0] * r.uniform(0.85, 1.1), q[1], h, cols[i % len(cols)],
                                         turn=r.uniform(-0.7, 0.7), base=-0.002, mark=False) for i in range(n)]
    bed(1, 26, (0.0058, 0.0028), 0.005, [(255, 252, 240), (244, 238, 222), (252, 246, 230)])
    bed(2, 20, (0.0050, 0.0036), 0.006, [(250, 228, 186), (240, 214, 170)])
    bed(4, 11, (0.0080, 0.0038), 0.003, [(126, 160, 76), (152, 172, 84), (178, 150, 70)])
    bed(5, 9, (0.0036, 0.0032), 0.005, [(196, 126, 62), (160, 96, 52)])

    def ant(x, y, k, a, c=(46, 28, 24)):
        cs, sn = math.cos(a), math.sin(a)
        at = lambda u, v: (x + k * (u * cs - v * sn), y + k * (u * sn + v * cs))
        for u in (-0.003, 0.0, 0.003):
            for e in (-1, 1): s.stroke([at(u * 0.6, 0), at(u * 1.5, e * 0.0042), at(u * 2.6, e * 0.0078)], 0.00085 * k, 0.001, c, mark=False)
        for e in (-1, 1): s.stroke([at(-0.0078, e * 0.001), at(-0.0128, e * 0.0036)], 0.0008 * k, 0.001, c, mark=False)
        s.blob(*at(0.0076, 0), 0.0054 * k, 0.0040 * k, 0.005, c, turn=a, mark=False); s.blob(*at(0, 0), 0.0030 * k, 0.0024 * k, 0.004, c, turn=a, mark=False); s.blob(*at(-0.0066, 0), 0.0036 * k, 0.0032 * k, 0.005, c, turn=a, mark=False)
    ant(0.200, 0.142, 1.9, 0.08, (92, 44, 28))
    for q in ((0.170, 0.030, 1.0, -1.3), (0.110, 0.062, 1.05, 0.1), (0.140, 0.070, 1.0, 2.9), (0.228, 0.068, 1.05, 0.5), (0.166, 0.146, 0.9, 0.5), (0.226, 0.152, 0.9, 2.6), (0.075, 0.106, 0.95, 1.9), (0.294, 0.112, 0.95, 1.2), (0.046, 0.122, 0.95, 0.2), (0.090, 0.162, 0.9, 0.9)): ant(*q)
    # (one coming home with a grain of rice)
    s.blob(0.2065, 0.0405, 0.0052, 0.0026, 0.006, (255, 252, 240), turn=0.45, base=0.002, mark=False)
    ant(0.216, 0.048, 1.0, 3.7)


@find('Bottle', 0.178, 0.078, 0.026)
def bottle(s):
    """a soda bottle of the old kind, its marble still in its neck"""
    r = rng('groundcut-bottle')
    G, EDGE = (150, 214, 200), (74, 142, 134)
    a = 0.13
    c, sn = math.cos(a), math.sin(a)
    T = lambda P: [(0.089 + (x * c - y * sn), 0.039 + (x * sn + y * c)) for x, y in P]
    s.poly(curve(T([(-0.082, 0), (-0.081, -0.016), (-0.074, -0.022), (0.000, -0.0225), (0.016, -0.019), (0.027, -0.0115), (0.036, -0.0125), (0.050, -0.0150), (0.060, -0.0130), (0.067, -0.0105), (0.070, -0.0135), (0.079, -0.0135), (0.081, 0),
                    (0.079, 0.0135), (0.070, 0.0135), (0.067, 0.0105), (0.060, 0.0130), (0.050, 0.0150), (0.036, 0.0125), (0.027, 0.0115), (0.016, 0.019), (0.000, 0.0225), (-0.074, 0.022), (-0.081, 0.016)]), 3, True), 0.022, G, r=0.022, edge=EDGE)
    # (the earth that's got into it, the light along its side, its raised ring, the marble)
    s.poly(curve(T([(-0.076, 0.006), (-0.040, 0.010), (0.000, 0.008), (0.012, 0.014), (-0.004, 0.0195), (-0.070, 0.0195), (-0.077, 0.014)]), 5, True), 0.001, (150, 128, 92), r=0.006, base=0.019, mark=False)
    s.stroke(curve(T([(-0.070, -0.012), (-0.030, -0.0135), (0.002, -0.0125)]), 5), 0.0032, 0.002, (240, 255, 250), base=0.020, over=True, mark=False)
    s.stroke(curve(T([(0.038, -0.006), (0.050, -0.0075), (0.058, -0.0060)]), 5), 0.0016, 0.002, (240, 255, 250), base=0.018, over=True, mark=False)
    for x in (-0.058, 0.030, 0.066): s.stroke(curve(T([(x, -0.013 if x > 0 else -0.020), (x + 0.003, 0), (x, 0.013 if x > 0 else 0.020)]), 6), 0.0017, 0.004, (184, 232, 220), base=0.018, mark=False)
    s.blob(*T([(0.049, 0.002)])[0], 0.0088, 0.0088, 0.008, (92, 150, 206), base=0.018, mark=False)
    s.blob(*T([(0.0462, -0.0012)])[0], 0.0024, 0.0024, 0.002, (244, 252, 255), base=0.027, mark=False)


@find('Rhizome', 0.52, 0.135, 0.020)
def rhizome(s):
    """the door's bamboo, on its way under the ground: a joint every hand's breadth, its rootlets, one shoot coming up"""
    r = rng('groundcut-rhizome')
    CANE, EDGE, NODE = (232, 206, 132), (170, 134, 74), (250, 232, 176)
    line = curve([(0.012, 0.094), (0.080, 0.088), (0.160, 0.098), (0.245, 0.104), (0.330, 0.092), (0.420, 0.086), (0.508, 0.098)], 14)
    L = np.r_[0, np.cumsum(np.hypot(*np.diff(line, axis=0).T))]
    at = lambda t: np.array([np.interp(t, L, line[:, 0]), np.interp(t, L, line[:, 1])])
    nodes = np.arange(0.022, L[-1] - 0.01, 0.041)
    for i, t in enumerate(nodes):
        x, y = at(t)
        for k in range(3):
            a = r.uniform(0.25, 2.85); q = r.uniform(0.018, 0.031)
            dx, dy = math.cos(a) * q, math.sin(a) * q
            s.stroke(curve([(x, y + 0.004), (x + dx * 0.5 + r.uniform(-0.002, 0.002), y + 0.004 + dy * 0.6), (x + dx, y + 0.002 + dy)], 5), 0.0024, 0.005, (206, 168, 104), taper=lambda t: 1 - 0.55 * t, edge=EDGE)
    # (the shoot, wrapped in its sheaths)
    x, y = at(nodes[8])
    s.poly(curve([(x - 0.004, y + 0.002), (x - 0.016, y - 0.022), (x - 0.012, y - 0.054), (x + 0.002, y - 0.086), (x + 0.014, y - 0.054), (x + 0.017, y - 0.022), (x + 0.006, y + 0.002)], 6, True), 0.018, (168, 116, 66), r=0.015, edge=(110, 70, 42))
    for k in range(5):
        yy, w = y - 0.012 - k * 0.0145, 0.0155 - k * 0.0024
        s.stroke(curve([(x - w, yy + 0.001), (x - 0.001, yy + 0.008), (x + w, yy - 0.001)], 6), 0.0014, 0.003, (92, 58, 36), base=0.016 - k * 0.001, over=True, mark=False)
    s.stroke([(x + 0.002, y - 0.074), (x + 0.002, y - 0.088)], 0.0030, 0.010, (150, 170, 84), base=0.004, taper=lambda t: 1 - 0.7 * t)
    s.stroke(line, 0.0092, 0.016, CANE, edge=EDGE, over=True)
    for t in nodes:
        p, q = at(t - 0.001), at(t + 0.001)
        d = (q - p) / np.linalg.norm(q - p); n = np.array((-d[1], d[0]))
        s.stroke([at(t) - n * 0.0105, at(t) + n * 0.0105], 0.0030, 0.005, NODE, base=0.013, edge=EDGE)
    s.mottle(r, 0.08, 0.03)


@find('StoneA', 0.115, 0.074, 0.014)
def stone_a(s):
    r = rng('groundcut-stone-a')
    s.poly(curve([(0.006, 0.042), (0.022, 0.014), (0.058, 0.005), (0.094, 0.013), (0.109, 0.038), (0.096, 0.062), (0.056, 0.069), (0.020, 0.062)], 6, True), 0.018, (146, 143, 140), r=0.028, z=lambda X, Y: -0.05 * np.abs(X - 0.045) - 0.03 * np.abs(Y - 0.03))
    s.mottle(r, 0.20, 0.018)


@find('StoneB', 0.082, 0.060, 0.012)
def stone_b(s):
    r = rng('groundcut-stone-b')
    s.poly(curve([(0.005, 0.026), (0.022, 0.007), (0.052, 0.005), (0.076, 0.020), (0.073, 0.044), (0.046, 0.055), (0.014, 0.049)], 6, True), 0.015, (162, 141, 118), r=0.022, z=lambda X, Y: -0.06 * np.abs(X - 0.05) - 0.03 * np.abs(Y - 0.02))
    s.mottle(r, 0.18, 0.016)


# ---------------------------------------------------------------- the picture
def pack():
    img = np.zeros((SIZE, SIZE, 3), np.float32)
    where, reliefs = {}, {}
    y = 0
    PAD = 5
    for k in ('soil', 'road', 'shop'):
        rgb, _, _ = strip(k)
        n = rgb.shape[0]
        img[y + PAD:y + PAD + n] = rgb
        img[y:y + PAD] = rgb[:1]; img[y + PAD + n:y + 2 * PAD + n] = rgb[-1:]
        where[k] = (0, y + PAD, SIZE, n)
        y += n + 2 * PAD
    # (the finds on shelves, the tallest first)
    done = {}
    for name, (w, h, tall, f) in FINDS.items():
        s = Pic(w, h, BIG); f(s)
        done[name] = (s, *s.done(dif=0.72, hollow=0.5))
    x, row = 3, 0
    for name in sorted(done, key=lambda q: (-done[q][1].shape[0], q)):
        s, rgb, a, z = done[name]
        h, w = a.shape
        if x + w + 3 > SIZE: x, y, row = 3, y + row + 6, 0
        # (its colours carried out past its edge, for its smaller copies)
        c, m = rgb.copy(), a > 0.6
        c[~m] = 0
        for _ in range(14):
            q = np.pad(c * m[..., None], ((1, 1), (1, 1), (0, 0))); n = np.pad(m.astype(np.float32), 1)
            S = sum(np.roll(q, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1))[1:-1, 1:-1]; N = sum(np.roll(n, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1))[1:-1, 1:-1]
            g = (~m) & (N > 0); c[g] = S[g] / N[g][:, None]; m = m | g
        c[~m] = c[m].mean(0)
        img[y:y + h, x:x + w] = c
        where[name] = (x, y, w, h)
        reliefs[name] = (a, z)
        x += w + 6; row = max(row, h)
    y += row + 6
    # (plain ones: grain for the pipes (their colour their own), the earth's top for the lip under its edge, the underside's dark)
    r = rng('groundcut-plain')
    left = SIZE - y
    assert left >= 40, left
    g = 232 + 34 * (fbm(r, 32, 192, 4, 24, 4) - 0.5)
    for k, x, w, c in (('grain', 3, 192, (g / 255)[..., None] * np.ones(3)), ('lip', 206, 160, np.array((156, 131, 101)) / 255 * (0.94 + 0.14 * fbm(r, 32, 160, 6, 30, 3))[..., None]),
                       ('under', 376, 40, np.ones((32, 40, 3)) * np.array((58, 52, 52)) / 255), ('water', 426, 40, np.ones((32, 40, 3)) * np.array((196, 226, 240)) / 255)):
        img[y + 4:y + 36, x:x + w] = c
        where[k] = (x, y + 4, w, 32)
    print('left over', SIZE - y - 40)
    return img, where, reliefs


# ---------------------------------------------------------------- the reliefs
def outline(mask, eps):
    """the shape's outline, followed round it, and the fewest points it's that shape by"""
    m = np.pad(mask, 2)
    y, x = np.argwhere(m)[0]
    N = [(0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1)]
    path, at, d = [(x, y)], (y, x), 6
    for _ in range(20000):
        for k in range(8):
            q = (d + 6 + k) % 8
            ny, nx = at[0] + N[q][0], at[1] + N[q][1]
            if m[ny, nx]: at, d = (ny, nx), q; break
        if at == (y, x): break
        path.append((at[1], at[0]))
    P = np.array(path, float) - 2 + 0.5

    def rdp(a, b):
        if b - a < 2: return []
        v = P[b % len(P)] - P[a]; L = np.hypot(*v)
        q = P[a + 1:b] - P[a]
        d = np.abs(q[:, 0] * v[1] - q[:, 1] * v[0]) / L if L > 1e-9 else np.hypot(*q.T)
        i = int(np.argmax(d))
        return rdp(a, a + 1 + i) + [a + 1 + i] + rdp(a + 1 + i, b) if d[i] > eps else []
    half = int(np.argmax(np.hypot(*(P - P[0]).T)))
    ix = [0] + rdp(0, half) + [half] + rdp(half, len(P))
    return P[ix]


def relief(name, a, z, uvbox, tall, eps, cell):
    """its outline and a few points inside it, each as high as the picture's own shape is there; and the line round it: the same outline, flat, its
    points facing out (scene/render/inkHull pushes them out by the line's width), turned over so its back's what's seen"""
    ppu = BIG
    m = blur(a, 1) > 0.25
    P = outline(m, eps)
    h, w = a.shape
    zz = blur(np.where(a > 0.5, z, 0), 3)
    top = float(np.percentile(zz[a > 0.5], 99.5)) if (a > 0.5).any() else 1
    inside = []
    d = np.full(a.shape, 1e9)
    for i in range(len(P)):
        A, B = P[i], P[(i + 1) % len(P)]
        yy, xx = np.mgrid[0:h, 0:w] + 0.5
        v = B - A; t = np.clip(((xx - A[0]) * v[0] + (yy - A[1]) * v[1]) / max(v @ v, 1e-9), 0, 1)
        d = np.minimum(d, np.hypot(xx - A[0] - v[0] * t, yy - A[1] - v[1] * t))
    r = rng('relief-' + name)
    ny, nx = max(1, int(h / cell)), max(1, int(w / cell))
    if cell < 900:
        for j in range(ny + 1):
            for i in range(nx + 1):
                x, y = (i + 0.5 * (j % 2)) * w / nx, j * h / ny
                x, y = x + r.uniform(-0.12, 0.12) * cell, y + r.uniform(-0.12, 0.12) * cell
                if 0 < x < w and 0 < y < h and m[int(y), int(x)] and d[int(y), int(x)] > cell * 0.30: inside.append((x, y))
    pts = [Vector(p) for p in P] + [Vector(p) for p in inside]
    n = len(P)
    v2, _, faces, *_ = delaunay_2d_cdt(pts, [], [list(range(n))], 1, 1e-4)
    x0, y0, _, _ = uvbox
    verts, uvs = [], []
    for p in v2:
        i, j = min(w - 1, max(0, int(p.x))), min(h - 1, max(0, int(p.y)))
        rim = min((math.hypot(p.x - q[0], p.y - q[1]) for q in P)) < 0.02
        up = 0.0012 if rim else max(0.0014, tall * min(1.0, max(0.0, float(zz[j, i])) / max(top, 1e-6)))
        verts.append(((p.x - w / 2) / ppu, -up, (h / 2 - p.y) / ppu))
        uvs.append(((x0 + p.x) / SIZE, 1 - (y0 + p.y) / SIZE))
    # (each turned to face out of the cut (toward -y in here, +z in the game))
    tris = []
    for f in faces:
        A, B, C = (Vector(verts[i]) for i in f)
        if (B - A).cross(C - A).length < 1e-9: continue
        tris.append(tuple(f) if (B - A).cross(C - A).y < 0 else (f[0], f[2], f[1]))
    # the line's plate
    out = []
    area = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n))
    for i in range(n):
        e0, e1 = P[i] - P[i - 1], P[(i + 1) % n] - P[i]
        k = (np.array((e0[1], -e0[0])) / max(np.hypot(*e0), 1e-9) + np.array((e1[1], -e1[0])) / max(np.hypot(*e1), 1e-9)) * (1 if area > 0 else -1)
        k = k / max(np.hypot(*k), 1e-9)
        out.append(k)
    # (a round one's: two points inside it too, so its triangles don't all run to one of its outline's)
    core = [Vector((w * k, h * 0.5)) for k in (0.36, 0.62)] if name == 'Ammonite' else []
    v3, _, f3, *_ = delaunay_2d_cdt([Vector(p) for p in P] + core, [], [list(range(n))], 1, 1e-4)
    pv, pn = [], []
    for p in v3:
        i = min(range(n), key=lambda q: math.hypot(p.x - P[q][0], p.y - P[q][1]))
        if math.hypot(p.x - P[i][0], p.y - P[i][1]) > 1:
            pv.append(((p.x - w / 2) / ppu, -0.0006, (h / 2 - p.y) / ppu)); pn.append((0.0, -1.0, 0.0)); continue
        pv.append(((p.x - w / 2) / ppu, -0.0006, (h / 2 - p.y) / ppu)); pn.append((float(out[i][0]), 0.0, float(-out[i][1])))
    pt = []
    for f in f3:
        A, B, C = (Vector(pv[i]) for i in f)
        if (B - A).cross(C - A).length < 1e-9: continue
        pt.append((f[0], f[2], f[1]) if (B - A).cross(C - A).y < 0 else tuple(f))
    return (verts, tris, uvs), (pv, pt, pn)


# how closely its outline's kept (dots), how far apart the points inside it are (dots): the plain ones few, the ones with a shape more
HOW = {'Fish': (2.6, 40), 'Skull': (2.2, 25), 'Ammonite': (1.7, 20), 'Trilobites': (2.6, 26), 'Pot': (1.8, 22), 'Coins': (2.2, 27), 'Mole': (2.2, 25), 'Ants': (2.0, 999), 'Bottle': (1.4, 17), 'Rhizome': (2.2, 999),
       'StoneA': (2.2, 22), 'StoneB': (2.0, 19)}


def main():
    img, where, reliefs = pack()
    if PREVIEW:
        import OpenImageIO as oiio
        o = oiio.ImageBuf(oiio.ImageSpec(SIZE, SIZE, 3, oiio.UINT8)); o.set_pixels(oiio.ROI(0, SIZE, 0, SIZE, 0, 1, 0, 3), np.ascontiguousarray(img.astype(np.float32))); o.write(PREVIEW)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    im = bpy.data.images.new('GroundCut', SIZE, SIZE, alpha=False)
    px = np.ones((SIZE, SIZE, 4), np.float32); px[..., :3] = img[::-1]
    im.pixels.foreach_set(px.ravel()); im.pack()
    mat = bpy.data.materials.new('GroundCut'); mat.use_nodes = True
    t = mat.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im
    b = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = 1.0
    mat.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    ink = bpy.data.materials.new('GroundCutInk')
    root = bpy.data.objects.new('GroundCut', None); bpy.context.scene.collection.objects.link(root)
    total = 0
    for name, (a, z) in reliefs.items():
        (v, f, uv), (pv, pf, pn) = relief(name, a, z, where[name], FINDS[name][2], *HOW[name])
        me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update()
        l = me.uv_layers.new(name='UVMap')
        for q in me.loops: l.data[q.index].uv = uv[q.vertex_index]
        for p in me.polygons: p.use_smooth = True
        me.materials.append(mat)
        o = bpy.data.objects.new(name, me); o.parent = root; bpy.context.scene.collection.objects.link(o)
        mi = bpy.data.meshes.new(name + 'Ink'); mi.from_pydata(pv, [], pf); mi.update(); mi.materials.append(ink)
        for p in mi.polygons: p.use_smooth = True
        mi.normals_split_custom_set_from_vertices(pn)
        o = bpy.data.objects.new(name + 'Ink', mi); o.parent = root; bpy.context.scene.collection.objects.link(o)
        xs, zs = [q[0] for q in v], [q[2] for q in v]
        total += len(f)
        print(f'{name}: {len(f)} tris, {max(xs) - min(xs):.3f} x {max(zs) - min(zs):.3f}, {-min(q[1] for q in v):.3f} out; line {len(pf)}')
    print('all', total)
    # (where each strip and plain piece is on the picture, for the game: u0 v0 u1 v1, v down from its top as glTF has it)
    for k in ('soil', 'road', 'shop', 'grain', 'lip', 'under', 'water'):
        x, y, w, h = where[k]
        root[k] = [x / SIZE, y / SIZE, (x + w) / SIZE, (y + h) / SIZE]
        print(k, [round(q, 5) for q in root[k]])
    root['deep'], root['tile'] = DEEP, TILE
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=92, export_extras=True, export_yup=True, export_apply=False)
    print('wrote', OUT, os.path.getsize(OUT))


main()
