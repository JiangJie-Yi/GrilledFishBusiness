"""The sacks of white rice beside the rice bin (item 1952, the owner's 「米袋模型記得優化一下」; the first ones the owner's, 2026-11): riceSacks.glb.
Two, neither the other's twin: ヒバチヒカリ, a five-kilo sack of unbleached cloth lying on its back, settled flat under its own weight and pushed out
at its sides; and おかわり米, of white cloth, stood on its foot and gone down a little, its top half empty, one shoulder lower. Both the shop's own
brands (scripts/rice-art.mjs). Each a cloth sack as they're made: sewn across at the foot and the top, a hem past the seam at either end, the
seam's thread left long at one corner to pull it open by; the cloth gathered into it.

Its nodes, each sack in a frame of its own: y up its length, its print toward +z, the origin its middle.
- RiceSackA, RiceSackB: the sack, with two more shapes (shape keys, which the game mixes itself: guestbar/ricePour.tsx): Open (its top cut open: its mouth
  a slot) and Empty (the cloth alone, hanging flat).
- RiceSackASeam, RiceSackBSeam: the strip sewn across its top, which comes off as it's cut open.
- RiceSackAFold, RiceSackBFold: the empty sack folded in four, its origin its middle.
How each lies on the mat is the game's to say (dining/riceSacks.tsx); LYING_UP and STOOD_UP below are how far each one's origin is off it.

Run:
    node scripts/rice-art.mjs
    blender -b --factory-startup --python blender/ricesacks.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
from ricekit import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(371)

L, W = 0.62, 0.40            # the cloth, flat: its length from hem to hem, its width
NU, NV = 14, 9               # the points up each face, and across it

# ---- the pictures: each sack's face (0.40 by 0.64), the bare cloth of each under them; its bumps, the weave and the gathers
PW, PH = 508, 800
page = Page(1024, 1024, (0.8, 0.72, 0.56))
bump = np.zeros((1024, 1024), np.float32)


def cloth(h, w, lo, hi, threads, wob_seed):
    """a plain weave seen close: `threads` across its width, over and under by turns, some thicker, a slub here and there; its height too"""
    u, v = np.tile((np.arange(w) + 0.5) / w, (h, 1)), np.tile(((np.arange(h) + 0.5) / h)[:, None], (1, w))
    ty = threads * h / w
    wb = (noise(h, w, 5, 5) - 0.5) * 0.5
    a, b = u * threads + wb, v * ty + wb * 0.8
    over = (np.floor(a) + np.floor(b)) % 2
    ha, hb = np.abs(np.sin(np.pi * a)), np.abs(np.sin(np.pi * b))
    ht = np.where(over > 0, 0.35 + 0.65 * hb ** 0.7 * (0.6 + 0.4 * ha), 0.35 + 0.65 * ha ** 0.7 * (0.6 + 0.4 * hb))
    g = np.random.default_rng(wob_seed)
    ta, tb = g.uniform(0, 1, int(threads) + 3), g.uniform(0, 1, int(ty) + 3)
    tone = np.where(over > 0, ta[np.floor(a).astype(int).clip(0)], tb[np.floor(b).astype(int).clip(0)])
    c = mix(np.asarray(lo, np.float32), np.asarray(hi, np.float32), np.clip(0.25 + 0.55 * ht + (tone - 0.5) * 0.4 + (noise(h, w, 4, 6) - 0.5) * 0.4, 0, 1))
    return c.astype(np.float32), ht.astype(np.float32)


def gathers(h, w, seed_):
    """the cloth drawn into the seam at either end: folds running in from it, deep at the seam and gone a hand's breadth on; long soft creases across the
    rest where the rice has shifted. A height, 0 flat"""
    g = np.random.default_rng(seed_)
    u, v = np.tile((np.arange(w) + 0.5) / w, (h, 1)), np.tile(((np.arange(h) + 0.5) / h)[:, None], (1, w))
    out = np.zeros((h, w), np.float32)
    for end in (0, 1):
        d = v if end == 0 else 1 - v
        for _ in range(15):
            at, wd, ln, dp, sl = g.uniform(0.03, 0.97), g.uniform(0.012, 0.026), g.uniform(0.07, 0.2), g.uniform(0.5, 1.0), g.uniform(-0.25, 0.25)
            x = u - at - (at - 0.5) * -0.35 * d - sl * d * 0.3
            out -= dp * np.exp(-(x / (wd * (1 + d * 5))) ** 2) * np.exp(-(np.maximum(d - 0.045, 0) / ln) ** 1.5) * smooth(0.0, 0.05, d)
    for _ in range(7):
        cx, cy, a, ln, wd, dp = g.uniform(0.15, 0.85), g.uniform(0.2, 0.8), g.uniform(-0.5, 0.5), g.uniform(0.12, 0.3), g.uniform(0.01, 0.02), g.uniform(0.15, 0.4)
        x, y = (u - cx) * math.cos(a) + (v - cy) * 1.6 * math.sin(a), -(u - cx) * math.sin(a) + (v - cy) * 1.6 * math.cos(a)
        y = y - 0.35 * x * x
        out -= dp * np.exp(-(y / wd) ** 2) * np.exp(-(x / ln) ** 2)
    return out


def soft(a, n):
    for _ in range(n):
        a = (a * 2 + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 6
    return a


HEM = 0.045                                       # (the hem past the seam, of its length)


def sack_face(name, x, lo, hi, threads, print_, thread, k, ink):
    c, ht = cloth(PH, PW, lo, hi, threads, k)
    bare = c.copy()
    fold = gathers(PH, PW, k + 5)
    u, v = np.tile((np.arange(PW) + 0.5) / PW, (PH, 1)), np.tile(((np.arange(PH) + 0.5) / PH)[:, None], (1, PW))
    # (the print: laid into the weave, so the threads that stand up have more of it, rubbed thin where the sack's been dragged)
    pr = sized(art(print_), PW, PH)
    rub = np.clip(smooth(0.6, 0.9, noise(PH, PW, 9, 14)) * 0.35 + (1 - ht) * 0.22, 0, 1)
    al = pr[..., 3] * ink * (1 - rub)
    c = mix(c, pr[..., :3] * (0.82 + 0.22 * ht)[..., None], al)
    # (in the folds' shade; the hem folded double, a shade darker; the seam's stitches: long over, short under)
    sh = soft(np.clip(-fold, 0, 1.4), 3)
    c *= (1 - 0.34 * np.clip(sh, 0, 1))[..., None]
    lit = np.clip(np.roll(fold, 3, 0) - fold + np.roll(fold, 2, 1) - fold, -1, 1)
    c *= (1 - 0.18 * lit)[..., None]
    for end in (0, 1):
        d = v if end == 0 else 1 - v
        c = mix(c, bare * 0.9, smooth(HEM * 0.62, HEM * 0.5, d))
        c *= (1 - 0.3 * np.exp(-((d - HEM * 0.62) / 0.0035) ** 2))[..., None]
        st = (np.abs(d - HEM * 0.8) < 0.0042) & (((u * 27 + (0.5 if end else 0)) % 1.0) < 0.66)
        c *= (1 - 0.35 * soft((np.abs(d - HEM * 0.8 + 0.0035) < 0.004).astype(np.float32) * (((u * 27 + (0.5 if end else 0)) % 1.0) < 0.7), 1))[..., None]
        c = mix(c, np.asarray(thread, np.float32), soft(st.astype(np.float32), 1))
        ht = ht + soft(st.astype(np.float32), 1) * 1.6
    # (a little grime low down and along its edges, no more than a week in a kitchen)
    e = np.minimum(np.minimum(u, 1 - u) * W, np.minimum(v, 1 - v) * L)
    c *= (1 - 0.13 * smooth(0.03, 0.0, e))[..., None]
    c = mix(c, c * np.array((0.8, 0.72, 0.58), np.float32), smooth(0.66, 0.86, noise(PH, PW, 6, 9)) * 0.18)
    page.put(name, x, 4, np.clip(c, 0, 1))
    bump[4:4 + PH, x:x + PW] = ht * 0.5 + soft(fold, 2) * 3.4
    y = 812
    page.put(name + "bare", x, y, np.clip(bare[:100, :] * 0.93, 0, 1))
    bump[y:y + 100, x:x + PW] = ht[200:300, :] * 0.5
    page.put(name + "in", x, y + 108, np.clip(bare[:60, :] * 0.5, 0, 1))


sack_face("A", 2, (0.70, 0.58, 0.39), (0.93, 0.84, 0.66), 78, "sack-hibachi", (0.75, 0.13, 0.09), 11, 0.97)
sack_face("B", 514, (0.80, 0.76, 0.67), (0.985, 0.97, 0.92), 92, "sack-okawari", (0.13, 0.24, 0.47), 29, 0.97)
page.put("red", 4, 990, np.ones((12, 24, 3), np.float32) * np.array((0.75, 0.13, 0.09), np.float32))
page.put("blue", 40, 990, np.ones((12, 24, 3), np.float32) * np.array((0.13, 0.24, 0.47), np.float32))
nm = to_normal(bump, 0.55)
# (the bumps at half the size: a weave's finer than that's worth, the folds aren't)
nm = nm.reshape(512, 2, 512, 2, 3).mean((1, 3))
SACK = pbr("RiceSackCloth", (1, 1, 1), tex=image("rice_sacks", page.a), nrm=image("rice_sacks_n", nm, data=True), nrm_strength=1.0, rough=0.95)


# ---- the shapes: each a face's point (side +1 the front's or -1 the back's, a 0..1 up its length, b -1..1 across) to where it is
def bell(x, w):
    return math.exp(-(x / w) ** 2)


def lying(side, a, b):
    """on its back: its middle flat on the mat, its sides rounded out over it, the rice heaped off centre; its sewn ends down on the mat"""
    e = min(a, 1 - a) / 0.5                                                  # (0 at an end, 1 half way)
    k = max(0.0, (e - HEM * 1.6) / (1 - HEM * 1.6))
    full = (1 - (1 - min(1.0, k / 0.62)) ** 2.6) ** 0.72 if k > 0 else 0.0
    half = W / 2 * (0.985 - 0.075 * full + 0.03 * bell(e - HEM * 1.2, 0.05))
    x = b * half * (1 - 0.02 * abs(b))
    y = (a - 0.5) * L * (1 - 0.035 * abs(b) ** 2 * (1 - full * 0.4))
    up = 0.128 * (1 + 0.10 * bell(a - 0.36, 0.2) - 0.06 * bell(a - 0.72, 0.12)) * full
    down = 0.046 * full
    if side > 0:
        z = up * max(0.0, 1 - abs(b) ** 2.5) ** 0.62
        z *= 1 + 0.05 * math.sin(5.1 * b + 4.0 * a + 0.6)
        # (a soft dent where a hand's been, and the folds it lies in by its ends)
        z -= 0.013 * bell(a - 0.60, 0.07) * bell(b + 0.25, 0.4) * full
    else:
        z = -down * max(0.0, 1 - abs(b) ** 7) ** 0.5
    mid = -(0.046 - 0.006) * (1 - full) * (1 + 0.12 * math.sin(6 * b + 9 * a))
    w = 0.0042 * math.sin(b * 11 + 2.0 + (3 if a > 0.5 else 0)) * math.exp(-(e / 0.22) ** 2) * min(1.0, e / 0.06)
    hem = 0.003 * side * min(1.0, max(0.0, (1 - abs(b)) / 0.06))
    return (x, y, z + mid + w * (1 if side > 0 else 0.2) + (hem if full < 0.02 else 0.0))


# (stood up: the line up its front and its back, from the seam under it: how far along the cloth, how high, how far out)
STOOD = [(0.0, 0.004, 0.0), (0.11, 0.003, 0.066), (0.165, 0.020, 0.094), (0.24, 0.068, 0.108), (0.36, 0.142, 0.111), (0.5, 0.226, 0.103),
         (0.64, 0.306, 0.086), (0.77, 0.374, 0.058), (0.87, 0.424, 0.027), (0.94, 0.462, 0.008), (1.0, 0.496, 0.004)]


def along(tab, t, c):
    for p, q in zip(tab, tab[1:]):
        if t <= q[0]:
            k = (t - p[0]) / (q[0] - p[0])
            k = k * k * (3 - 2 * k) * 0.35 + k * 0.65
            return p[c] + (q[c] - p[c]) * k
    return tab[-1][c]


def standing(side, a, b):
    """on its foot: spread there under the rice, full to half way, its top slack: sunk in across the front, leant back, one shoulder lower"""
    y, h = along(STOOD, a, 1), along(STOOD, a, 2)
    full = min(1.0, h / 0.1)
    half = W / 2 * (0.88 + 0.03 * bell(y - 0.06, 0.05) - 0.04 * bell(y - 0.33, 0.09) + 0.10 * max(0.0, (a - 0.8) / 0.2))
    corner = min(1.0, a / 0.14)
    half *= 0.9 + 0.1 * corner ** 0.5
    x = b * half
    z = side * h * max(0.0, 1 - abs(b) ** 2.7) ** 0.55
    if side > 0:
        z -= 0.022 * bell(y - 0.352, 0.032) * (1 - b * b) * (1 + 0.5 * b)
        z += 0.008 * bell(y - 0.20, 0.06) * bell(b - 0.35, 0.4)
    else:
        z += 0.012 * bell(y - 0.36, 0.05) * (1 - b * b)
    # (its top: leant back a little, its very end tipping forward again; one shoulder down)
    t = max(0.0, (y - 0.27) / 0.225)
    z += -0.040 * math.sin(min(1.0, t) * math.pi * 0.55) + 0.020 * max(0.0, t - 0.7) ** 1.3 / 0.3 ** 1.3
    y -= 0.026 * max(0.0, t - 0.35) / 0.65 * (0.7 + b) + 0.016 * b * b * full * bell(y - 0.30, 0.14)
    z += 0.0055 * math.sin(b * 9.5 + 0.8) * max(0.0, (a - 0.74) / 0.26) * (1.0 if a < 0.985 else 0.7)
    if a > 0.9:
        z += side * 0.002
    return (x, y, z)


def opened(shape):
    """as `shape`, its top cut off at the seam: the mouth a slot, its front lip further down than its back"""
    def f(side, a, b):
        x, y, z = shape(side, a, b)
        k = max(0.0, (a - 0.72) / 0.28)
        k = k * k * (3 - 2 * k)
        return (x * (1 - 0.10 * k), y - 0.012 * k * (1 if side > 0 else 0.2), z + side * 0.05 * k * max(0.0, 1 - b * b) ** 0.6)
    return f


def empty(side, a, b):
    """the cloth alone: flat, a long wave in it, its mouth not quite shut"""
    k = max(0.0, (a - 0.8) / 0.2)
    y = (a - 0.5) * L
    z = 0.012 * math.sin(a * 7.0 + 0.6) * (1 + 0.3 * b) + 0.009 * math.sin(b * 6.5 + a * 4) + side * (0.0035 + 0.012 * k * (1 - b * b) + 0.005 * bell(a - 0.1, 0.1) * (1 - b * b))
    return (b * W / 2 * 0.985, y, z)


# (the points up it: close by the ends, where it turns over into the seam)
AT = [0.0, HEM, 0.1, 0.165, 0.24, 0.33, 0.43, 0.53, 0.63, 0.73, 0.82, 0.89, 1 - HEM, 1.0]
ACROSS = [-1.0, -0.9, -0.68, -0.36, 0.0, 0.36, 0.68, 0.9, 1.0]
CUT = 1 - HEM * 0.96                              # (cut open just under the seam)


def sack(name, tag, shape, up):
    """one sack: its two faces to where it's cut, the inside of its mouth, and the strip over the cut; `up`: how high its origin (its middle) is"""
    s = Shape()
    keys = {"Open": opened(shape), "Empty": empty}
    pts = {k: [] for k in keys}

    def put(sh, *q):
        x, y, z = sh(*q)
        return (x, y - up, z)

    def add(S, quads, store):
        for q, uv in quads:
            S.face([put(shape, *c) for c in q], uv)
    at = [min(a, CUT) for a in AT]
    quads = []
    for side in (1, -1):
        for i in range(NU - 1):
            for j in range(NV - 1):
                a0, a1, b0, b1 = at[i], at[i + 1], ACROSS[j], ACROSS[j + 1]
                if a1 - a0 < 1e-6:
                    continue
                q = [(side, a0, b0), (side, a0, b1), (side, a1, b1), (side, a1, b0)]
                if side < 0:
                    q = q[::-1]
                # (each face's print reads true from its own side)
                quads.append((q, [page.uv(tag, 0.5 + 0.5 * c[2] * (1 if side > 0 else -1), c[1]) for c in q]))
    # (the inside of its mouth: down behind each lip, a shade off it)
    for side in (1, -1):
        for j in range(NV - 1):
            b0, b1 = ACROSS[j], ACROSS[j + 1]
            q = [(side, CUT, b1), (side, CUT, b0), (side, 0.8, b0, 1), (side, 0.8, b1, 1)]
            if side < 0:
                q = q[::-1]
            quads.append((q, [page.uv(tag + "in", 0.5 + 0.5 * c[2], 1.0 if len(c) == 3 else 0.0) for c in q]))

    def place(sh, c):
        if len(c) == 4:
            # (in behind the lip: toward the middle of the sack from its face there, never past it; sewn shut, only just below the seam between the two)
            shut = sh is shape
            f, bk = sh(1, 0.935 if shut else c[1], c[2] * 0.96), sh(-1, 0.935 if shut else c[1], c[2] * 0.96)
            m = [(p + q) / 2 for p, q in zip(f, bk)]
            o = f if c[0] > 0 else bk
            t = 0.12 if shut else 0.82
            x, y, z = (o[0], o[1], o[2] * t + m[2] * (1 - t))
        else:
            x, y, z = sh(*c)
        return (x, y - up, z)
    for q, uv in quads:
        ring = [place(shape, c) for c in q]
        # (the points of its faces and of its inside kept apart where they'd fall together)
        s.face(ring, uv)
    # (each point's place in the other shapes: found again by the same corner)
    order = {}
    for q, uv in quads:
        for c in q:
            order.setdefault(tuple(round(v, 6) for v in place(shape, c)), c)
    for k, sh in keys.items():
        for p in s.verts:
            x, y, z = place(sh, order[tuple(round(v, 6) for v in p)])
            pts[k].append((x, y + (up if k == "Empty" else 0.0), z))
    smooth_normals(s, 62)
    ob = s.make(name, [SACK], keys=pts)
    # ---- the strip sewn across its top: both cloths and the hem, a hair thicker than they are; the thread's end hung from one corner
    t = Shape()
    for side in (1, -1):
        for j in range(NV - 1):
            b0, b1 = ACROSS[j], ACROSS[j + 1]
            q = [(side, CUT, b0), (side, CUT, b1), (side, 1.0, b1), (side, 1.0, b0)]
            if side < 0:
                q = q[::-1]
            t.face([put(shape, *c) for c in q], [page.uv(tag, 0.5 + 0.5 * c[2] * (1 if side > 0 else -1), c[1]) for c in q])
    for j in range(NV - 1):
        q = [(1, 1.0, ACROSS[j]), (1, 1.0, ACROSS[j + 1]), (-1, 1.0, ACROSS[j + 1]), (-1, 1.0, ACROSS[j])]
        t.face([put(shape, *c) for c in q], [page.uv(tag + "bare", 0.5 + 0.4 * c[2], 0.5) for c in q])
    smooth_normals(t, 50)
    x, y, z = put(shape, 1, 0.968, 0.99)
    tail = [(x - 0.004, y, z + 0.002), (x + 0.012, y - 0.004, z + 0.005), (x + 0.019, y - 0.022, z + 0.008), (x + 0.014, y - 0.046, z + 0.007), (x + 0.02, y - 0.066, z + 0.011)]
    t.tube(tail, 0.0021, 4, lambda a, b: page.uv("red" if tag == "A" else "blue", 0.5, 0.5))
    seam = t.make(name + "Seam", [SACK])
    return ob, seam


def smooth_normals(s, limit):
    """the normals of a shape's faces run together where they meet at less than `limit` degrees"""
    fn, area = [], []
    for f in s.faces:
        p = [np.array(s.verts[i]) for i in f]
        n = np.cross(p[2] - p[0], (p[3] if len(p) > 3 else p[2]) - p[1]) if len(p) > 3 else np.cross(p[1] - p[0], p[2] - p[0])
        a = np.linalg.norm(n)
        fn.append(n / a if a else n)
        area.append(a)
    by = {}
    for i, f in enumerate(s.faces):
        for v in f:
            by.setdefault(v, []).append(i)
    c = math.cos(math.radians(limit))
    for i, f in enumerate(s.faces):
        out = []
        for v in f:
            n = sum((fn[k] * area[k] for k in by[v] if np.dot(fn[k], fn[i]) > c), np.zeros(3))
            out.append(tuple(n / (np.linalg.norm(n) or 1)))
        s.nors[i] = out


LYING_UP, STOOD_UP = 0.046, 0.248
parts = []
a_, as_ = sack("RiceSackA", "A", lying, 0.0)
b_, bs_ = sack("RiceSackB", "B", standing, STOOD_UP)
parts += [a_, as_, b_, bs_]


def folded(name, tag):
    """the empty sack folded in four, print outward: the folded edge to its foot, four cloths at the others, the top one's corner not quite down"""
    s = Shape()
    w, h, d = 0.205, 0.158, 0.026
    n, m = 4, 3
    top = lambda x, y: d / 2 + 0.004 * math.sin(x * 26 + 1) * math.cos(y * 19) + 0.010 * max(0.0, (x / w + 0.5) * (y / h + 0.5) - 0.55)  # noqa: E731
    fuv = lambda x, y: page.uv(tag, 0.5 + x / W * 1.0, 0.52 + y / L)  # noqa: E731
    X, Y = [w * (i / n - 0.5) for i in range(n + 1)], [h * (j / m - 0.5) for j in range(m + 1)]
    for i in range(n):
        for j in range(m):
            q = [(X[i], Y[j]), (X[i + 1], Y[j]), (X[i + 1], Y[j + 1]), (X[i], Y[j + 1])]
            s.face([(x, y, top(x, y)) for x, y in q], [fuv(x, y) for x, y in q])
    s.face([(X[-1], Y[0], -d / 2), (X[0], Y[0], -d / 2), (X[0], Y[-1], -d / 2), (X[-1], Y[-1], -d / 2)], [page.uv(tag + "bare", *t) for t in ((0.3, 0.1), (0.8, 0.1), (0.8, 0.9), (0.3, 0.9))])
    ring = [(x, Y[0]) for x in X] + [(X[-1], y) for y in Y[1:]] + [(x, Y[-1]) for x in X[::-1][1:]] + [(X[0], y) for y in Y[::-1][1:-1]]
    for k in range(len(ring)):
        (x0, y0), (x1, y1) = ring[k], ring[(k + 1) % len(ring)]
        out = 0.006
        ex, ey = lambda x: x * (1 + out / (w / 2)), lambda y: y * (1 + out / (h / 2))
        u0, u1 = k / len(ring), (k + 1) / len(ring)
        s.face([(ex(x0), ey(y0), 0.0), (ex(x1), ey(y1), 0.0), (x1, y1, top(x1, y1)), (x0, y0, top(x0, y0))], [page.uv(tag + "bare", *t) for t in ((u0, 0.5), (u1, 0.5), (u1, 0.95), (u0, 0.95))])
        s.face([(x0, y0, -d / 2), (x1, y1, -d / 2), (ex(x1), ey(y1), 0.0), (ex(x0), ey(y0), 0.0)], [page.uv(tag + "in", *t) for t in ((u0, 0.2), (u1, 0.2), (u1, 0.9), (u0, 0.9))])
    smooth_normals(s, 50)
    return s.make(name, [SACK])


parts += [folded("RiceSackAFold", "A"), folded("RiceSackBFold", "B")]
root = bpy.data.objects.new("RiceSacks", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
print("SACK_TRIS", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}, {o.name: len(o.data.vertices) for o in parts})
for o in parts[:4]:
    vs = [v.co for v in o.data.vertices]
    print("SACK_BOX", o.name, [round(min(v[i] for v in vs), 3) for i in (0, 2)], [round(max(v[i] for v in vs), 3) for i in (0, 2)], "front/back", round(-max(v[1] for v in vs), 3), round(-min(v[1] for v in vs), 3))

if PREVIEW:
    from mathutils import Euler, Matrix
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3.0
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.75, 0.3, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.72, 0.68, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    sc = bpy.context.scene
    sc.world = world
    sc.view_settings.view_transform = "Standard"
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 900, 700
    bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, 0))
    fl = active()
    fl.data.materials.append(pbr("Floor", (0.35, 0.3, 0.2), rough=0.9))
    # (as they stand on the mat: the first on its back, the second on its foot beside it)
    for o in (a_, as_):
        o.matrix_world = Matrix.Translation(P(-0.24, LYING_UP, 0.05)) @ Matrix.Rotation(math.radians(12), 4, "Z") @ Matrix.Rotation(math.radians(-90), 4, "X")
    for o in (b_, bs_):
        o.matrix_world = Matrix.Translation(P(0.26, STOOD_UP, 0.0)) @ Matrix.Rotation(math.radians(-10), 4, "Z")
    parts[4].matrix_world = Matrix.Translation(P(0.18, 0.014, 0.42)) @ Matrix.Rotation(math.radians(-90), 4, "X")
    parts[5].matrix_world = Matrix.Translation(P(-3, 0, 0))
    def shot(k, at_, to_, lens):
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        bpy.context.collection.objects.link(cam)
        cam.data.lens = lens
        cam.location = P(*at_)
        cam.rotation_euler = (P(*to_) - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = cam
        sc.render.filepath = PREVIEW.replace(".png", f"{k}.png")
        bpy.ops.render.render(write_still=True)
    shot(0, (0.35, 1.25, 1.25), (0.0, 0.14, 0.05), 42)
    shot(1, (0.5, 0.45, 1.0), (0.05, 0.18, 0.0), 40)
    # (cut open, half poured, empty)
    for o in (a_, b_):
        kb = o.data.shape_keys.key_blocks
        kb["Open"].value = 1.0 if o is a_ else 0.35
        kb["Empty"].value = 0.0 if o is a_ else 0.65
    as_.hide_render = bs_.hide_render = True
    a_.matrix_world = Matrix.Translation(P(-0.26, 0.32, 0.0)) @ Matrix.Rotation(math.radians(20), 4, "X")
    b_.matrix_world = Matrix.Translation(P(0.26, 0.32, 0.0)) @ Matrix.Rotation(math.radians(20), 4, "X")
    shot(2, (0.0, 1.15, 1.2), (0.0, 0.32, 0.0), 42)
    for o in (a_, b_):
        for k in o.data.shape_keys.key_blocks:
            k.value = 0
    bpy.data.objects.remove(fl)
    for o in parts:
        o.matrix_world = Matrix.Identity(4)
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "riceSacks.glb"), os.path.join(PROJECT, "blender", "ricesacks.blend"))
print("SACKS_DONE")
