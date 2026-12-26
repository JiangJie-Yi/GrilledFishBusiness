"""What the rice bin's, the rice sacks' and the warm bag's scripts share (item 1952): the prints scripts/rice-art.mjs draws, a picture put
together from patches, and shapes put down face by face with their own normals.

The game's frame throughout (x to the right, y up, z toward whoever's in front), turned into Blender's as a face is put down.
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import fbm, mix, smooth  # noqa: E402

ART = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "shots", "rice-art")


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def art(name):
    """one of rice-art.mjs's prints: (h, w, 4), its first row the picture's foot, the colour not weighed by its alpha"""
    path = os.path.join(ART, name + ".png")
    if not os.path.exists(path):
        raise SystemExit(f"no {path}: run node scripts/rice-art.mjs first")
    img = bpy.data.images.load(path)
    img.alpha_mode = "STRAIGHT"
    w, h = img.size
    px = np.zeros(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return px.reshape(h, w, 4)


def sized(a, w, h):
    """a picture brought to w by h: each new point the mean of the box of old ones it covers (smaller), or between its neighbours (larger)"""
    H, W = a.shape[:2]
    if w <= W and h <= H:
        c = np.concatenate([np.zeros((1,) + a.shape[1:], np.float64), np.cumsum(a, 0, dtype=np.float64)])
        e = np.linspace(0, H, h + 1)
        lo = np.floor(e).astype(int).clip(0, H)
        at = c[lo] + (e - lo).reshape((-1,) + (1,) * (a.ndim - 1)) * (c[(lo + 1).clip(0, H)] - c[lo])
        a = (at[1:] - at[:-1]) / (H / h)
        c = np.concatenate([np.zeros((a.shape[0], 1) + a.shape[2:], np.float64), np.cumsum(a, 1, dtype=np.float64)], 1)
        e = np.linspace(0, W, w + 1)
        lo = np.floor(e).astype(int).clip(0, W)
        at = c[:, lo] + (e - lo).reshape((1, -1) + (1,) * (a.ndim - 2)) * (c[:, (lo + 1).clip(0, W)] - c[:, lo])
        return ((at[:, 1:] - at[:, :-1]) / (W / w)).astype(np.float32)
    y, x = np.clip((np.arange(h) + 0.5) * H / h - 0.5, 0, H - 1), np.clip((np.arange(w) + 0.5) * W / w - 0.5, 0, W - 1)
    y0, x0 = np.floor(y).astype(int), np.floor(x).astype(int)
    y1, x1 = np.minimum(y0 + 1, H - 1), np.minimum(x0 + 1, W - 1)
    fy, fx = (y - y0).reshape((-1, 1) + (1,) * (a.ndim - 2)), (x - x0).reshape((1, -1) + (1,) * (a.ndim - 2))
    top, bot = a[y0][:, x0] * (1 - fx) + a[y0][:, x1] * fx, a[y1][:, x0] * (1 - fx) + a[y1][:, x1] * fx
    return (top * (1 - fy) + bot * fy).astype(np.float32)


def lay(ground, print_, x, y, w, h, ink=1.0, wear=None):
    """a print laid on a patch of the ground (its foot's left corner at x, y; w by h points), as strong as `ink`, less where `wear` (over the
    whole ground, 0..1) says it's worn"""
    s = sized(print_, w, h)
    X0, Y0, X1, Y1 = max(0, x), max(0, y), min(ground.shape[1], x + w), min(ground.shape[0], y + h)
    s = s[Y0 - y:Y1 - y, X0 - x:X1 - x]
    a = s[..., 3:] * ink
    if wear is not None:
        a = a * (1 - wear[Y0:Y1, X0:X1, None])
    ground[Y0:Y1, X0:X1] = ground[Y0:Y1, X0:X1] * (1 - a) + s[..., :3] * a


def noise(h, w, cx, cy, octaves=4):
    """common's noise over a picture that isn't square"""
    n = max(h, w)
    k = 1
    while k < n:
        k *= 2
    return fbm(k, cx, cy, octaves)[:h, :w]


class Page:
    """a picture of patches: `put` lays one down and says where it is; `uv` a place in it (0..1 across, 0..1 up)"""

    def __init__(self, w, h, ground=(0.5, 0.5, 0.5)):
        self.a = np.ones((h, w, 3), np.float32) * np.asarray(ground, np.float32)
        self.w, self.h, self.at = w, h, {}

    def put(self, name, x, y, img):
        h, w = img.shape[:2]
        assert x + w <= self.w and y + h <= self.h, name
        self.a[y:y + h, x:x + w] = img
        # (its last points carried two out round it, so its edge doesn't take up its neighbour as it's drawn smaller)
        for k in range(1, 4):
            for (ys, xs, src) in ((y - k, slice(x, x + w), self.a[y, x:x + w]), (y + h - 1 + k, slice(x, x + w), self.a[y + h - 1, x:x + w])):
                if 0 <= ys < self.h:
                    self.a[ys, xs] = src
        for k in range(1, 4):
            for (xs, src) in ((x - k, self.a[max(0, y - 3):y + h + 3, x].copy()), (x + w - 1 + k, self.a[max(0, y - 3):y + h + 3, x + w - 1].copy())):
                if 0 <= xs < self.w:
                    self.a[max(0, y - 3):y + h + 3, xs] = src
        self.at[name] = (x, y, w, h)

    def uv(self, name, u, v):
        x, y, w, h = self.at[name]
        # (half a point in from its edge)
        return ((x + 0.5 + u * (w - 1)) / self.w, (y + 0.5 + v * (h - 1)) / self.h)


class Shape:
    """a mesh put down face by face: points shared where they meet, each corner with its own UV and normal (a face's own where none's given)"""

    def __init__(self):
        self.verts, self.index, self.faces, self.uvs, self.nors, self.mats = [], {}, [], [], [], []

    def v(self, p):
        k = tuple(round(c, 6) for c in p)
        if k not in self.index:
            self.index[k] = len(self.verts)
            self.verts.append(p)
        return self.index[k]

    def face(self, pts, uvs, nors=None, mat=0):
        """`pts`: 3 or 4 points counter-clockwise from its outside; `uvs` one each; `nors` one each, or one for all, or None: its own"""
        ids = [self.v(p) for p in pts]
        if len(set(ids)) < len(ids):   # (a corner drawn together: a triangle, or nothing)
            keep = [i for i, d in enumerate(ids) if d not in ids[:i]]
            if len(keep) < 3:
                return
            ids, pts, uvs = [ids[i] for i in keep], [pts[i] for i in keep], [uvs[i] for i in keep]
            nors = [nors[i] for i in keep] if isinstance(nors, list) else nors
        a = np.cross(np.subtract(pts[1], pts[0]), np.subtract(pts[2], pts[0]))
        if len(pts) > 3:
            a = np.cross(np.subtract(pts[2], pts[0]), np.subtract(pts[3], pts[1]))
        n = a / (np.linalg.norm(a) or 1)
        self.faces.append(ids)
        self.uvs.append(uvs)
        self.nors.append([tuple(n)] * len(ids) if nors is None else ([nors] * len(ids) if not isinstance(nors, list) else nors))
        self.mats.append(mat)

    def box(self, c, s, uv, bevel=0.0, turn=None, mat=0, skip=()):
        """a box about `c`, `s` its sizes, its upper edges eased by `bevel` all the way round (a slope); `uv(face, a, b)`: its place on the page
        for 'px','nx','py','ny','pz','nz', a across and b up 0..1; `turn` a 3 x 3 (its own frame's axes); `skip` faces left out"""
        hx, hy, hz = s[0] / 2, s[1] / 2, s[2] / 2
        T = np.eye(3) if turn is None else np.asarray(turn, float)

        def q(x, y, z):
            return tuple(np.asarray(c, float) + T @ np.array([x, y, z]))
        b = bevel
        F = {"py": [(-hx + b, hy, hz - b), (hx - b, hy, hz - b), (hx - b, hy, -hz + b), (-hx + b, hy, -hz + b)],
             "ny": [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)],
             "pz": [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy - b, hz), (-hx, hy - b, hz)],
             "nz": [(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy - b, -hz), (hx, hy - b, -hz)],
             "px": [(hx, -hy, hz), (hx, -hy, -hz), (hx, hy - b, -hz), (hx, hy - b, hz)],
             "nx": [(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy - b, hz), (-hx, hy - b, -hz)]}
        ab = [(0, 0), (1, 0), (1, 1), (0, 1)]
        for k, pts in F.items():
            if k not in skip:
                self.face([q(*p) for p in pts], [uv(k, *t) for t in ab], mat=mat)
        if b > 0:
            for k, (p, r) in {"pz": ((-hx, hz), (hx, hz)), "px": ((hx, hz), (hx, -hz)), "nz": ((hx, -hz), (-hx, -hz)), "nx": ((-hx, -hz), (-hx, hz))}.items():
                i = lambda t: (t[0] - math.copysign(b, t[0]), t[1] - math.copysign(b, t[1]))  # noqa: E731
                (ax, az), (bx, bz) = p, r
                (cx, cz), (dx, dz) = i(r), i(p)
                self.face([q(ax, hy - b, az), q(bx, hy - b, bz), q(cx, hy, cz), q(dx, hy, dz)], [uv(k, 0, 0.96), uv(k, 1, 0.96), uv(k, 1, 1), uv(k, 0, 1)], mat=mat)

    def tube(self, path, r, sides, uv, mat=0, ends=True):
        """a round thing along `path` (points), `r` its radius (a number, or one a point): `uv(a, b)` round it and along it"""
        path = [np.asarray(p, float) for p in path]
        rs = r if isinstance(r, (list, tuple)) else [r] * len(path)
        tans = []
        for i in range(len(path)):
            t = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
            tans.append(t / (np.linalg.norm(t) or 1))
        up = np.array([0, 1, 0]) if abs(tans[0][1]) < 0.9 else np.array([1, 0, 0])
        rings, prev = [], None
        for p, t, rr in zip(path, tans, rs):
            a = (up if prev is None else prev) - t * np.dot(up if prev is None else prev, t)
            a = a / (np.linalg.norm(a) or 1)
            prev = a
            b = np.cross(t, a)
            rings.append([(tuple(p + rr * (math.cos(k) * a + math.sin(k) * b)), tuple(math.cos(k) * a + math.sin(k) * b)) for k in (2 * math.pi * j / sides for j in range(sides))])
        m = len(rings) - 1
        for i in range(m):
            for j in range(sides):
                k = (j + 1) % sides
                A, B, C, D = rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]
                self.face([A[0], B[0], C[0], D[0]], [uv(j / sides, i / m), uv((j + 1) / sides, i / m), uv((j + 1) / sides, (i + 1) / m), uv(j / sides, (i + 1) / m)],
                          [A[1], B[1], C[1], D[1]], mat)
        if ends:
            for ring_, t, vv in ((rings[0][::-1], -tans[0], 0.0), (rings[-1], tans[-1], 1.0)):
                self.cap([q[0] for q in ring_], lambda p: uv(0.5, vv), mat)

    def cap(self, ring, uv, mat=0, nor=None):
        """a ring of points closed straight across in a ladder of quads (never a fan into one point), `uv(point)` each one's place"""
        n = len(ring)
        t = [uv(p) for p in ring]

        def f(*ids):
            self.face([ring[i] for i in ids], [t[i] for i in ids], nor, mat)
        f(0, 1, n - 1)
        lo, hi = 1, n - 1
        while hi - lo > 2:
            f(lo, lo + 1, hi - 1, hi)
            lo += 1
            hi -= 1
        if hi - lo == 2:
            f(lo, lo + 1, hi)

    def turned(self, prof, n, uv, at=(0.0, 0.0, 0.0), a0=0.0, a1=2 * math.pi, mat=0, hard=(), inside=False):
        """a turned shape: `prof` (radius, height) from its foot up its outside, n steps round; its normals smooth, but at the profile's points in
        `hard`; `uv(a, i, t)`: 0..1 round, the profile's point, how far along the profile"""
        k = len(prof)
        seg = [(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]) for i in range(k - 1)]
        sn = [np.array([dy, -dr]) / (math.hypot(dr, dy) or 1) for dr, dy in seg]
        L = [0.0]
        for dr, dy in seg:
            L.append(L[-1] + math.hypot(dr, dy))

        def nor(i, s):
            if i in hard or (i == 0) or (i == k - 1):
                return sn[s]
            v = sn[i - 1] + sn[i]
            return v / (np.linalg.norm(v) or 1)

        def pt(i, a):
            r, y = prof[i]
            return (at[0] + r * math.sin(a), at[1] + y, at[2] + r * math.cos(a))

        def nv(i, s, a):
            nr, ny = nor(i, s)
            return (nr * math.sin(a), ny, nr * math.cos(a))
        for j in range(n):
            A, B = a0 + (a1 - a0) * j / n, a0 + (a1 - a0) * (j + 1) / n
            for i in range(k - 1):
                self.face([pt(i, A), pt(i, B), pt(i + 1, B), pt(i + 1, A)],
                          [uv(j / n, i, L[i] / L[-1]), uv((j + 1) / n, i, L[i] / L[-1]), uv((j + 1) / n, i + 1, L[i + 1] / L[-1]), uv(j / n, i + 1, L[i + 1] / L[-1])],
                          [nv(i, i, A), nv(i, i, B), nv(i + 1, i, B), nv(i + 1, i, A)], mat)

    def tris(self):
        return sum(len(f) - 2 for f in self.faces)

    def make(self, name, mats, origin=(0.0, 0.0, 0.0), keys=None):
        """the mesh as an object, its points about `origin`, set down there; `keys` {name: points in this shape's order} its other shapes"""
        o_ = P(*origin)
        me = bpy.data.meshes.new(name)
        me.from_pydata([P(*p) - o_ for p in self.verts], [], self.faces)
        for m in mats:
            me.materials.append(m)
        uvl = me.uv_layers.new(name="UVMap").data
        i = 0
        nors = []
        for f, uv, nr, m in zip(me.polygons, self.uvs, self.nors, self.mats):
            f.material_index = m
            f.use_smooth = True
            for u, n in zip(uv, nr):
                uvl[i].uv = u
                nors.append(P(*n).normalized())
                i += 1
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        ob.location = o_
        if keys:
            ob.shape_key_add(name="Basis")
            for kn, pts in keys.items():
                kb = ob.shape_key_add(name=kn)
                for d, p in zip(kb.data, pts):
                    d.co = P(*p) - o_
                kb.value = 0
        me.normals_split_custom_set(nors)
        return ob


def turn_y(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def grain_wood(h, w, light, dark, line, up=True, close=26.0, seed_cells=3, knots=0):
    """straight-grained wood, h by w: its grain up the picture (or along it): soft bands of early and late wood, fine lines, a sheen of fibres"""
    H, W = (h, w) if up else (w, h)
    u = np.tile((np.arange(W) + 0.5) / W, (H, 1))
    v = np.tile(((np.arange(H) + 0.5) / H)[:, None], (1, W))
    drift = noise(H, W, seed_cells, 2, 3)
    ph = u * close + drift * 3.2 + 0.25 * np.sin(v * 5 + u * 9)
    band = 0.5 + 0.5 * np.sin(ph * 2 * math.pi)
    a = mix(np.asarray(light, np.float32), np.asarray(dark, np.float32), smooth(0.15, 1.0, band) * 0.75)
    a = mix(a, np.asarray(line, np.float32), smooth(0.9, 1.0, band) * 0.4)
    fibre = noise(H, W, 64, 3, 2)
    a = a * (0.93 + 0.12 * fibre)[..., None]
    a = a * (0.95 + 0.1 * noise(H, W, 2, 2, 3))[..., None]
    return np.clip(a if up else a.transpose(1, 0, 2), 0, 1).astype(np.float32)


def rice_grains(n, count, rx, ry, seed=5, lo=(0.76, 0.72, 0.62), hi=(0.94, 0.925, 0.88)):
    """raw rice, close packed, n by n and repeating: each grain a small dome lit from its upper left, a chalky heart in some, the gaps in shade"""
    g = np.random.default_rng(seed)
    height, tone = np.zeros((n, n), np.float32), np.zeros((n, n), np.float32)
    R = int(math.ceil(rx * n)) + 2
    yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32)
    for _ in range(count):
        cx, cy, a = g.random() * n, g.random() * n, g.uniform(0, math.pi)
        ix, iy = int(cx), int(cy)
        dx, dy = xx - (cx - ix), yy - (cy - iy)
        px, py = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a)
        k = g.uniform(0.85, 1.12)
        d = np.sqrt(np.clip(1 - (np.abs(px) / (rx * n * k)) ** 2.3 - (py / (ry * n * k)) ** 2, 0, 1)) * g.uniform(0.7, 1.0)
        Y, X = (iy + np.arange(-R, R + 1)) % n, (ix + np.arange(-R, R + 1)) % n
        w = np.ix_(Y, X)
        m = d > height[w]
        t = g.uniform(0.0, 1.0)
        height[w] = np.where(m, d, height[w])
        tone[w] = np.where(m, t, tone[w])
    gx, gy = np.roll(height, -1, 1) - np.roll(height, 1, 1), np.roll(height, -1, 0) - np.roll(height, 1, 0)
    lit = np.clip(0.74 - 0.62 * gx + 0.62 * gy, 0.3, 1.2)
    col = mix(np.asarray(lo, np.float32) * 0.86, np.asarray(hi, np.float32), smooth(0.0, 0.45, height))
    col = col * (0.84 + 0.2 * lit)[..., None] * (0.95 + 0.07 * tone)[..., None]
    # (a few with a chalky white heart)
    col = mix(col, (0.985, 0.98, 0.96), smooth(0.7, 1.0, height) * (tone > 0.7) * 0.6)
    return np.clip(col, 0, 1)
