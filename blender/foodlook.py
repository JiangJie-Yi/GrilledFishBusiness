"""Looking at the grill's food without the game (items 1824, 1831): the low models with their pictures on, drawn as the page draws them, by a
small drawing engine of numpy's alone: the toon light's five tones (scene/props/Dish), the browning, glaze and glints the way
shops/grill/roasting/foodLook.ts works them out (its sums written here the same, line for line: change both), and the ink round it (a hull
pushed out along the normals). blender/food.py saves the foods (`dump`) and draws them; drawn again from what it saved, no Blender needed, to try the light or
the browning:

    python blender/foodlook.py <dir of a dump> [food names, commas between]
"""
import math
import os
import struct
import sys
import zlib

import numpy as np

F32 = np.float32


# ---------------------------------------------------------------- out: a png
def png(path, rgb):
    """an (h, w, 3) picture of 0..1, as painted (sRGB), its first row the top"""
    a = (np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)
    h, w = a.shape[:2]
    raw = b"".join(b"\0" + a[y].tobytes() for y in range(h))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))   # noqa: E731
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 6)) + chunk(b"IEND", b""))


def lin(c):
    c = np.asarray(c, F32)
    return np.where(c <= 0.04045, c / 12.92, ((np.maximum(c, 0) + 0.055) / 1.055) ** 2.4).astype(F32)


def srgb(c):
    c = np.clip(np.asarray(c, F32), 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055).astype(F32)


def hexl(h):
    return lin([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    t = np.asarray(t, F32)
    a, b = np.asarray(a, F32), np.asarray(b, F32)
    if max(a.ndim, b.ndim) > t.ndim or (a.ndim >= 1 and a.shape[-1] == 3 and t.shape[-1:] != (3,)) or (b.ndim >= 1 and b.shape[-1] == 3 and t.shape[-1:] != (3,)):
        t = t[..., None]
    return a + (b - a) * t


# ---------------------------------------------------------------- the shader's own noise (pieceLook's foodHash, foodNoise)
def f_hash(p):
    q = np.modf(p * np.asarray((0.1031, 0.1030, 0.0973), F32))[0]
    q = q - np.floor(q)
    q = q + (q * (q[..., [1, 2, 0]] + 33.33)).sum(-1, keepdims=True)
    r = (q[..., 0] + q[..., 1]) * q[..., 2]
    return r - np.floor(r)


def f_noise(p):
    i = np.floor(p)
    f = p - i
    f = f * f * (3 - 2 * f)
    c = lambda a, b, d: f_hash(i + np.asarray((a, b, d), F32))           # noqa: E731
    k = lambda a, b, t: a + (b - a) * t                                   # noqa: E731
    x, y, z = f[..., 0], f[..., 1], f[..., 2]
    return k(k(k(c(0, 0, 0), c(1, 0, 0), x), k(c(0, 1, 0), c(1, 1, 0), x), y), k(k(c(0, 0, 1), c(1, 0, 1), x), k(c(0, 1, 1), c(1, 1, 1), x), y), z)


# ---------------------------------------------------------------- what's drawn
def dump(foods, page, out):
    """the foods' low models and their page, as arrays"""
    d = dict(colour=(page.colour * 255 + 0.5).astype(np.uint8), normal=(page.normal * 255 + 0.5).astype(np.uint8), mask=(page.mask * 255 + 0.5).astype(np.uint8),
             names=np.asarray([f.name for f in foods]))
    for f in foods:
        me = f.me
        v = np.zeros(len(me.vertices) * 3, F32)
        me.vertices.foreach_get("co", v)
        n = np.zeros(len(me.vertices) * 3, F32)
        me.vertex_normals.foreach_get("vector", n)
        uv = np.zeros(len(me.loops) * 2, F32)
        me.uv_layers[0].data.foreach_get("uv", uv)
        tri_v, tri_l, edge = [], [], []
        for p in me.polygons:
            a, l = list(p.vertices), list(p.loop_indices)
            for k in range(1, len(a) - 1):
                tri_v.append((a[0], a[k], a[k + 1]))
                tri_l.append((l[0], l[k], l[k + 1]))
                # (which of its sides are the model's own edges, for the wires: 1-2, 2-0, 0-1)
                edge.append((1, 1 if k == len(a) - 2 else 0, 1 if k == 1 else 0))
        c = np.zeros(len(me.vertices) * 4, F32)
        me.color_attributes["Raw"].data.foreach_get("color", c)
        raw = c.reshape(-1, 4)[:, :3]
        if f.blown is not None:
            d[f.name + ":b"] = f.blown
        d.update({f.name + ":v": v.reshape(-1, 3), f.name + ":n": n.reshape(-1, 3), f.name + ":uv": uv.reshape(-1, 2), f.name + ":tv": np.asarray(tri_v, np.int32),
                  f.name + ":tl": np.asarray(tri_l, np.int32), f.name + ":e": np.asarray(edge, np.int8), f.name + ":raw": raw})
    np.savez_compressed(os.path.join(out, "food.npz"), **d)


class Look:
    """a camera a long way off (its rays side by side): from `az` round and `el` up, `ppu` pixels a unit"""

    def __init__(self, az, el, ppu):
        a, e = math.radians(az), math.radians(el)
        self.back = np.asarray((math.cos(e) * math.sin(a), -math.cos(e) * math.cos(a), math.sin(e)), F32)
        self.right = np.asarray((math.cos(a), math.sin(a), 0), F32)
        self.up = np.cross(self.back, self.right).astype(F32)
        self.ppu = ppu


def rast(P, tris, cam, W, H, at, front=True, bias=0.0, zbuf=None, idb=None, bary=None, tag=0):
    """triangles into a depth picture: which is nearest at each pixel and where in it (one face of each only, as the page culls)"""
    x = (P @ cam.right) * cam.ppu + at[0]
    y = at[1] - (P @ cam.up) * cam.ppu
    z = P @ cam.back + bias
    if zbuf is None:
        zbuf, idb, bary = np.full((H, W), -1e9, F32), np.full((H, W), -1, np.int32), np.zeros((H, W, 2), F32)
    X, Y, Z = x[tris], y[tris], z[tris]
    area = (X[:, 1] - X[:, 0]) * (Y[:, 2] - Y[:, 0]) - (X[:, 2] - X[:, 0]) * (Y[:, 1] - Y[:, 0])
    # (y down the picture: a face looking at the eye runs the other way round)
    for i in np.nonzero(area < -1e-9 if front else area > 1e-9)[0]:
        x0, x1 = max(0, int(math.floor(X[i].min()))), min(W, int(math.ceil(X[i].max())) + 1)
        y0, y1 = max(0, int(math.floor(Y[i].min()))), min(H, int(math.ceil(Y[i].max())) + 1)
        if x0 >= x1 or y0 >= y1:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1, dtype=F32) + 0.5, np.arange(y0, y1, dtype=F32) + 0.5)
        b1 = ((gx - X[i, 0]) * (Y[i, 2] - Y[i, 0]) - (X[i, 2] - X[i, 0]) * (gy - Y[i, 0])) / area[i]
        b2 = ((X[i, 1] - X[i, 0]) * (gy - Y[i, 0]) - (gx - X[i, 0]) * (Y[i, 1] - Y[i, 0])) / area[i]
        zz = Z[i, 0] + b1 * (Z[i, 1] - Z[i, 0]) + b2 * (Z[i, 2] - Z[i, 0])
        sl = (slice(y0, y1), slice(x0, x1))
        hit = (b1 >= -1e-6) & (b2 >= -1e-6) & (b1 + b2 <= 1 + 1e-6) & (zz > zbuf[sl])
        if hit.any():
            zbuf[sl][hit] = zz[hit]
            idb[sl][hit] = i + tag
            bary[sl][hit] = np.stack([b1, b2], -1)[hit]
    return zbuf, idb, bary


def sample(img, uv):
    """a picture (its first row the bottom), between its texels"""
    h, w = img.shape[:2]
    x, y = uv[..., 0] * w - 0.5, uv[..., 1] * h - 0.5
    x0, y0 = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    g = lambda i, j: img[np.clip(j, 0, h - 1), np.clip(i, 0, w - 1)].astype(F32) / 255   # noqa: E731
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy


# ---------------------------------------------------------------- the light of the shop by night, at the bar and over the hearth
INK = hexl("#3b2a20")
TONES = np.asarray([105, 150, 192, 228, 255], F32) / 255
SKY, GROUND, HEMI = hexl("#6a6274"), hexl("#3a2c20"), 0.75
# (from where, its colour, how strong on what faces it: the lamp over it, one further off. Measured in the shop: a white ball in this same toon
# and the plates' cream at the customers' places of an evening came out (as light) 0.9 to 1.2, 0.66 to 1.1, 0.44 to 0.7 of what they are)
LAMPS = [(unit(np.asarray((0.25, -0.35, 0.9), F32)), np.asarray((1.0, 0.8, 0.53), F32), 0.76), (unit(np.asarray((-0.75, 0.25, 0.5), F32)), np.asarray((1.0, 0.77, 0.49), F32), 0.24)]
LUMA = np.asarray((0.2126, 0.7152, 0.0722), F32)


def tone(d):
    x = np.clip((d * 0.5 + 0.5) * 5 - 0.5, 0, 4)
    i = np.minimum(np.floor(x).astype(np.int64), 3)
    return TONES[i] + (TONES[i + 1] - TONES[i]) * (x - i)


def shade(d, n, state, cam):
    """foodLook.ts's own sums over a food's pixels: `d` the pixels' base colour (as light), mask, rest place, raw tint and so on"""
    cook, char, oil, soy, miso, milk = (tuple(state) + (0.0, 0.0))[:6]
    # (foodLook.ts's foodDone: done from 1 to 2.2, it browns on slowly; past that it chars)
    cook0, cook = cook, cook if cook < 1 else 1 + (cook - 1) * 0.16 if cook < 2.2 else 1.192 + (cook - 2.2) * 1.5
    col, mask, p, N, raw_t = d["col"], d["mask"], d["p"], d["N"], d["raw"]
    pool, rough, burn = mask[..., 0], mask[..., 1], mask[..., 2]
    c = np.full(burn.shape, cook, F32)
    fine = f_noise(p * 46.0) * 0.6 + f_noise(p * 97.0) * 0.4
    # raw: its own tint, a little cold and see-through; set as it warms through
    raw = 1 - smooth(0.05, 0.42, c)
    col = col * mix(np.ones(3, F32), raw_t, raw)
    # how far the fire's got with each spot: what's proud and dry first
    keep = smooth(0.0, 0.06, burn)
    heat = (c * (0.34 + 1.22 * burn) + (fine - 0.5) * 0.3 * smooth(0.3, 0.9, c) + max(char, 0) * 1.3) * keep
    over = np.maximum(char, smooth(1.15, 2.4, c))
    heat = heat + over * 0.55 * keep
    gold = smooth(0.42, 0.82, heat)
    col = mix(col, col * np.asarray((0.97, 0.72, 0.36), F32) + np.asarray((0.03, 0.012, 0.0), F32), gold * 0.82)
    brown = smooth(0.8, 1.16, heat)
    col = mix(col, col * np.asarray((0.52, 0.3, 0.15), F32) + np.asarray((0.03, 0.01, 0.002), F32), brown * 0.88)
    black = smooth(1.2, 1.52, heat)
    col = mix(col, mix(np.asarray((0.009, 0.0075, 0.007), F32), (0.05, 0.045, 0.042), smooth(0.62, 0.8, fine) * 0.8), black * 0.94)
    # (item 1556: its edges toasted deeper than its middle, a rounded piece's flank darkening off toward its outline, what reads as plump)
    rim = 1 - np.abs(d["Ng"] @ cam.back)
    # (and left on far past done, the whole of it darkens: Roasting's DONE_TINT to BURNT_TINT on its colour)
    x = np.clip((cook0 - 2.0) / 1.0, 0, 1)
    col = col * mix(np.ones(3, F32), (0.22, 0.17, 0.14), np.full(burn.shape, x * x * x * (x * (x * 6 - 15) + 10) * 0.6, F32))
    col = col * mix(np.ones(3, F32), (0.8, 0.66, 0.54), smooth(0.35, 1.0, rim) * smooth(0.45, 1.0, heat) * 0.7)
    # soy or tare brushed on: a dark amber lacquer, deepest where it pools; not on what never browns (an eye, a rice ball's seaweed)
    if soy > 0:
        k = soy * (0.62 + 0.38 * pool) * keep
        col = mix(col, col * np.asarray((0.62, 0.34, 0.13), F32) + np.asarray((0.045, 0.014, 0.0), F32), k)
    # miso spread on: a thin amber coat, thick in smears and where it gathers
    if miso > 0:
        smear = smooth(0.4, 0.78, f_noise(p * 13.0) * 0.6 + f_noise(p * 37.0) * 0.22 + 0.42 * pool)
        miso = miso * keep
        paste = np.asarray((0.47, 0.205, 0.045), F32) * (0.6 + 0.75 * f_noise(p * 58.0))[..., None]
        col = mix(col * mix(np.ones(3, F32), (0.88, 0.64, 0.36), miso), paste, miso * (0.16 + 0.62 * smear))
    # condensed milk poured back and forth over it in a thread: fat where the hand slowed, round, its shade beside it
    drip = np.zeros(burn.shape, F32)
    if milk > 0:
        way = p[..., 0] * (13.0 + 7.0 * (milk >= 0.5)) + 0.36 * np.sin(p[..., 2] * 24.0 + 3.0 * f_noise(p * 6.0)) + p[..., 1] * 1.5
        fat = 0.02 + 0.15 * (f_noise(p * np.asarray((9.0, 11.0, 9.0), F32) + 3.0) - 0.24)
        off = way - np.floor(way) - 0.5
        bead = 1 - np.abs(off) / np.maximum(fat, 0.001)
        col = col * (1 - 0.42 * smooth(-0.7, 0.0, bead) * (off >= 0) * smooth(0.0, 0.03, fat))[..., None]
        drip = smooth(0.0, 0.22, bead) * smooth(0.004, 0.02, fat)
        col = mix(col, mix(np.asarray((0.74, 0.5, 0.2), F32), np.asarray((1.0, 0.9, 0.7), F32), smooth(0.0, 0.55, bead)), drip)
    # the light, in the toon's tones
    lit = SKY * ((N[..., 2] * 0.5 + 0.5)[..., None]) + GROUND * ((0.5 - N[..., 2] * 0.5)[..., None])
    lit = lit * HEMI / math.pi
    V = cam.back
    glint = np.zeros(col.shape, F32)
    r = mix(np.clip(rough + 0.45 * black - 0.12 * soy * (1 - black), 0.12, 0.95), 0.24, drip)
    e = 1.1 / np.maximum(r * r * r * r, 1e-3) + 3
    wet = np.maximum(np.clip(np.maximum(oil, 0.35 * raw) + 0.55 * soy + 0.42 * miso, 0, 1) * (1 - 0.8 * black), 0.8 * drip) * (1 - smooth(0.96, 0.99, rough))
    for L, lc, k in LAMPS:
        lit = lit + tone(N @ L)[..., None] * lc * k
        H = unit(L + V)
        s = np.maximum(N @ H, 0) ** e * np.clip(0.1 + (e + 8) / 150, 0, 1.0)
        glint = glint + (s * k * 1.25)[..., None] * (lc * 0.5 + 0.5 * (lc @ LUMA))
    # (and the room's own glow on it seen aslant, as bright as it's lit there)
    f = (1 - np.clip(N @ V, 0, 1)) ** 3
    glint = glint + lit * (f * 0.24 * (1 - r))[..., None] * np.asarray((1.0, 0.93, 0.82), F32)
    return col * lit + glint * wet[..., None]


# (each how done, charred, oily, brushed with soy or tare and spread with miso: done anywhere from 1 to 2.2 (data/menu's ROAST_STAGES))
STATES = {"raw": (0.0, 0.0, 0.0, 0.0), "half": (0.55, 0.0, 0.45, 0.0), "done": (1.1, 0.0, 1.0, 0.0), "tare": (1.4, 0.0, 1.0, 0.9), "miso": (1.4, 0.0, 1.0, 0.0, 1.0),
          "milk": (1.3, 0.0, 1.0, 0.0, 0.0, 0.4), "late": (2.1, 0.0, 0.7, 0.0), "burnt": (2.7, 0.0, 0.1, 0.0)}
# (what they lie on: a plate's cream glaze, as it's lit there)
TABLE = lin((0.9, 0.78, 0.6))


class Drawn:
    """a food laid down (`pose`: a 3x3 onto the world, +z up), seen by `cam` in a picture W by H; what's at each pixel worked out once"""
    ink_out = 0.007             # how far out its ink stands (scene/props/Dish's OUTLINE_WIDTH)

    def __init__(self, F, name, pose, cam, W, H, ss=2, puff=0.0):
        g = lambda k: F[name + ":" + k]                   # noqa: E731
        v, n, uv, tv, tl, raw = g("v"), g("n"), g("uv"), g("tv"), g("tl"), g("raw")
        rest = v
        if puff and name + ":b" in F:
            # (swollen in the heat: its shape key, `puff` of the way)
            v = v + (g("b") - v) * puff
            fn = np.cross(v[tv[:, 1]] - v[tv[:, 0]], v[tv[:, 2]] - v[tv[:, 0]])
            n = np.zeros_like(v)
            for c in range(3):
                np.add.at(n, tv[:, c], fn)
            n = unit(n)
        self.name, self.ss, self.cam0 = name, ss, cam
        cam = Look.__new__(Look)
        cam.__dict__.update(self.cam0.__dict__)
        cam.ppu = cam.ppu * ss
        self.cam = cam
        W, H = W * ss, H * ss
        P = v @ pose.T
        P[:, 2] -= P[:, 2].min()
        Nw = n @ pose.T
        mid = (P.max(axis=0) + P.min(axis=0)) / 2
        at = (W / 2 - float(mid @ cam.right) * cam.ppu, H / 2 + float(mid @ cam.up) * cam.ppu)
        zb, ib, bb = rast(P, tv, cam, W, H, at)
        # the ink: its hull's far faces
        hull = P + unit(Nw) * self.ink_out
        zi, ii, _ = rast(hull, tv, cam, W, H, at, front=False)
        self.hit = (ib >= 0) & (zb >= zi)
        self.zb, self.zi, self.at = zb, zi, at
        self.ink = (ii >= 0) & ~self.hit
        # what it throws on the table under it
        S = P.copy()
        S[:, :2] += P[:, 2:3] * np.asarray((-0.28, 0.4), F32)
        S[:, 2] = 0
        zs, si, _ = rast(S, tv, cam, W, H, at)
        _, si2, _ = rast(S, tv, cam, W, H, at, front=False)
        self.sh = _blur(((si >= 0) | (si2 >= 0)).astype(F32), 3 * ss)
        i = ib[self.hit]
        b = bb[self.hit]
        w = np.concatenate([1 - b.sum(-1, keepdims=True), b], -1)[..., None]
        self.bary, self.tri = w[..., 0], i
        pos, nor, tuv = P[tv[i]], unit((Nw[tv[i]] * w).sum(1)), uv[tl[i]]
        st = (tuv * w).sum(1)
        e1, e2 = pos[:, 1] - pos[:, 0], pos[:, 2] - pos[:, 0]
        d1, d2 = tuv[:, 1] - tuv[:, 0], tuv[:, 2] - tuv[:, 0]
        det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]
        det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
        ps, pt = (e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / det, (e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) / det
        t, bt = np.cross(pt, nor), np.cross(nor, ps)
        k = np.maximum(np.sqrt(np.maximum((t * t).sum(-1), (bt * bt).sum(-1))), 1e-12)[:, None]
        m = sample(F["normal"], st) * 2 - 1
        N = unit(t / k * m[:, :1] + bt / k * m[:, 1:2] + nor * m[:, 2:3])
        self.d = dict(col=lin(sample(F["colour"], st)), mask=sample(F["mask"], st), p=(rest[tv[i]] * w).sum(1), N=N, raw=(raw[tv[i]] * w).sum(1), Ng=nor)
        self.edge = g("e")[i]
        self.W, self.H = W, H

    def _out(self, img):
        s = self.ss
        return srgb(img.reshape(self.H // s, s, self.W // s, s, 3).mean(axis=(1, 3)))

    def _ground(self):
        img = np.broadcast_to(TABLE, (self.H, self.W, 3)).copy()
        return img * (1 - 0.62 * self.sh)[..., None]

    def state(self, st):
        img = self._ground()
        img[self.ink] = INK
        img[self.hit] = shade(dict(self.d), None, STATES[st] if isinstance(st, str) else st, self.cam)
        return self._out(img)

    def wire(self):
        img = self._ground()
        N = self.d["Ng"]
        g = (0.35 + 0.65 * np.clip(N @ LAMPS[0][0] * 0.5 + 0.5, 0, 1))[..., None] * np.asarray((0.5, 0.47, 0.44), F32)
        # (how far each pixel is off its triangle's sides, in pixels)
        tri = self.tri
        img[self.hit] = g
        full = np.zeros((self.H, self.W, 3), F32) + 9
        full[self.hit] = np.where(self.edge[:, [0, 1, 2]] > 0, self.bary, 9)
        dx = np.zeros_like(full)
        gx = np.abs(np.diff(np.where(full > 8, np.nan, full), axis=1, append=np.nan))
        gy = np.abs(np.diff(np.where(full > 8, np.nan, full), axis=0, append=np.nan))
        slope = np.sqrt(np.nan_to_num(gx, nan=0) ** 2 + np.nan_to_num(gy, nan=0) ** 2)
        near = np.where(full > 8, 99, full / np.maximum(slope, 1e-6)).min(-1)
        line = np.clip(1.6 * self.ss / 2 - near + 0.5, 0, 1)
        line = np.where(slope.max(-1) > 0, line, 0)
        img = img * (1 - line[..., None]) + np.asarray((0.01, 0.03, 0.16), F32) * line[..., None]
        del dx, tri
        return self._out(img)


def _blur(a, r):
    for _ in range(2):
        for ax in (0, 1):
            k = 2 * r + 1
            q = np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(2)], mode="edge")
            c = np.cumsum(q, axis=ax, dtype=np.float64)
            a = ((np.take(c, np.arange(k, q.shape[ax]), axis=ax) - np.take(c, np.arange(0, q.shape[ax] - k), axis=ax)) / k).astype(F32)
    return a


# (laid as on its plate, the customer near and the cook across from them: its face that was out of the fire up, its -X, a fish's head, to the
# customer's left; and turned over, the face that was to the fire up)
LAID = np.asarray(((1, 0, 0), (0, 0, -1), (0, 1, 0)), F32)
LAID_BACK = np.asarray(((-1, 0, 0), (0, 0, -1), (0, -1, 0)), F32)


def draw(path, names=None, sheet=True):
    F = np.load(os.path.join(path, "food.npz"))
    names = names or [str(n) for n in F["names"]]
    rows, big = [], []
    states = ("raw", "half", "done", "tare", "miso", "late", "burnt")
    for n in names:
        d = Drawn(F, n, LAID, Look(0, 48, 460), 400, 210)
        rows.append(np.concatenate([d.state(s) for s in states] + [d.wire()], 1))
        # (as its customer sees it, and the cook)
        a = Drawn(F, n, LAID, Look(8, 44, 1120), 1000, 470, 2)
        b = Drawn(F, n, LAID, Look(188, 48, 1120), 1000, 470, 2)
        big.append(np.concatenate([a.state("done"), b.state("done"), ], 1))
    if sheet:
        png(os.path.join(path, "states.png"), np.concatenate(rows, 0))
    png(os.path.join(path, "close.png"), np.concatenate(big, 0))


def main(argv, FOODS, PAGES):
    """from blender/food.py: make the foods, save them, draw them"""
    import time
    import bpy
    import foodkit as K
    out, want = argv[0], argv[1].split(",")
    size = int(argv[2]) if len(argv) > 2 else 1024
    os.makedirs(out, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    names = [n for w in want for n in (PAGES[w] if w in PAGES else [w])]
    t0 = time.time()
    foods = [FOODS[n]() for n in names]
    page = K.Page("Look", foods, size)
    page.bake(ao_samples=16)
    print("BAKED in %.1f s" % (time.time() - t0))
    for f in foods:
        K.stats(f)
    dump(foods, page, out)
    for nm, arr in (("colour", page.colour), ("normal", page.normal), ("mask", page.mask)):
        png(os.path.join(out, nm + ".png"), arr[::-1])
    t1 = time.time()
    draw(out)
    print("LOOK_DONE, drawn in %.1f s" % (time.time() - t1))


if __name__ == "__main__":
    draw(sys.argv[1], sys.argv[2].split(",") if len(sys.argv) > 2 else None)
