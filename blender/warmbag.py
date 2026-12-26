"""The takeaways' warm bag on the round table by the till (item 1952, the owner's 「然後原本的保溫桶改成保溫袋(圖4)，也就是外送用的那種，看要挑哪一間品牌去改」):
warmBag.glb. A courier's square insulated bag, as the one in the owner's picture is made (a stiff canvas box, its lid and the flap down its front one
piece, silver foil quilted inside, a reflective band, a pocket at its side, padded straps on its back), in the red of とどけ丸, one of the four made-up
delivery apps the shop has already (data/platforms): a fishing boat under its great-catch flags, over the waves. The kraft bags stand in it, three.

Its nodes, the game's frame (y up, its front +z), the middle of its foot the origin:
- WarmBagBody: the box: its front wall lower than the others, the foil inside, the straps, the side pocket with the chopsticks in it.
- WarmBagLid: the lid, its origin the middle of its hinge (the back wall's top edge); shut, it runs out to +z.
- WarmBagFlap: the flap down its front, its origin the lid's front edge; shut, it hangs down -y. The lid's child.
- WarmBagSlips: three orders' slips in the pocket on the lid, two triangles each, in order from its left (the game draws as many as there are bags). The lid's child.

Run:
    node scripts/rice-art.mjs
    blender -b --factory-startup --python blender/warmbag.py -- <project path> [preview.png]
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
seed(1953)

# ---- the measures of it (metres): guestbar/warmBag.tsx and guestbar/takeoutStand.tsx go by the same
W, D, H = 0.40, 0.30, 0.285          # its width, depth and height, shut
FRONT = 0.165                        # its front wall's height
T, FLOOR = 0.013, 0.013              # its walls, padded, and its floor
CR = 0.032                           # its upright corners' round
LID_T, SKIRT = 0.018, 0.034
FLAP_W, FLAP_L = 0.336, 0.178

RED, DEEP, NAVY = (0.835, 0.205, 0.095), (0.56, 0.11, 0.06), (0.105, 0.155, 0.29)

# ---- the picture
page = Page(1024, 1024, RED)


def canvas(h, w, base, px):
    """stiff coated canvas, `px` points to a metre: its close weave, a little sheen in patches"""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    k = 2 * math.pi / max(3.2, 0.0024 * px)
    wv = 0.955 + 0.045 * np.sin(x * k) * np.sin(y * k)
    a = np.ones((h, w, 3), np.float32) * np.asarray(base, np.float32)
    return a * (wv * (0.94 + 0.1 * noise(h, w, 5, 4, 3)))[..., None]


def seamed(a, wm, hm, sides="lrtb", inset=0.011):
    """an edge bound in navy tape, a row of white stitches inside it, a soft shade beside it; `sides`: which edges"""
    h, w = a.shape[:2]
    x, y = np.tile((np.arange(w) + 0.5) / w * wm, (h, 1)), np.tile(((np.arange(h) + 0.5) / h * hm)[:, None], (1, w))
    d, s = np.full((h, w), 9.0, np.float32), np.zeros((h, w), np.float32)
    for k, (e, along_) in {"l": (x, y), "r": (wm - x, y), "b": (y, x), "t": (hm - y, x)}.items():
        if k in sides:
            s = np.where(e < d, along_, s)
            d = np.minimum(d, e)
    a = a * (0.80 + 0.20 * smooth(0.0, 0.034, d))[..., None]
    a = mix(a, np.asarray(NAVY, np.float32) * (0.86 + 0.2 * np.abs(np.sin(s * 900)))[..., None], (d < inset).astype(np.float32))
    st = (np.abs(d - inset - 0.0036) < 0.0011) & ((s % 0.0085) < 0.0056)
    return mix(a, np.array((0.97, 0.93, 0.85), np.float32), st.astype(np.float32) * 0.9)


def band(a, hm, y0, y1):
    """a band of the silver tape that lights up in a car's lamps: its fine honeycomb, a stitched edge"""
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    ym = (y + 0.5) / h * hm
    hexa = 0.93 + 0.07 * np.sign(np.sin(x * 1.05) * np.sin(y * 0.9 + x * 0.5))
    silver = np.ones((h, w, 3), np.float32) * np.array((0.80, 0.82, 0.84), np.float32) * (hexa * (0.92 + 0.14 * noise(h, w, 9, 3, 2)))[..., None]
    a = mix(a, silver, ((ym > y0) & (ym < y1)).astype(np.float32))
    for e in (y0, y1):
        a = a * (1 - 0.35 * np.exp(-((ym - e) / 0.0012) ** 2))[..., None]
    return a


def worn(a, k=1.0):
    """a couple of months of being carried about: rubbed a little pale here and there"""
    h, w = a.shape[:2]
    return mix(a, np.array((0.93, 0.72, 0.62), np.float32), smooth(0.7, 0.92, noise(h, w, 14, 14, 4)) * 0.16 * k)


def face(name, x, y, w, h, wm, hm, print_, sides, tape=None, foot=0.0):
    a = canvas(h, w, RED, w / wm)
    if print_:
        p = art(print_)
        lay(a, p, 0, 0, w, h, 1.0, smooth(0.62, 0.95, noise(h, w, 16, 16, 4)) * 0.22)
        a *= (0.965 + 0.05 * np.sin(np.mgrid[0:h, 0:w][1] * 2 * math.pi / max(3.2, 0.0024 * w / wm)))[..., None]
    a = worn(a)
    if tape:
        a = band(a, hm, *tape)
    a = seamed(a, wm, hm, sides)
    if foot:
        v = (np.arange(h) + 0.5) / h * hm
        a *= (1 - foot * np.exp(-v / 0.016))[:, None, None]
    page.put(name, x, y, np.clip(a, 0, 1))


face("lid", 4, 4, 600, 450, W + 0.008, D + 0.006, "bag-lid", "lrtb")
face("side", 612, 4, 400, 380, D, H, "bag-side", "", (0.080, 0.100), 0.4)
face("back", 4, 462, 500, 356, W, H, "bag-back", "", (0.080, 0.100), 0.4)
face("flap", 512, 462, 504, 266, FLAP_W, FLAP_L, "bag-flap", "lrb")
face("front", 512, 736, 504, 208, W, FRONT, "bag-front", "", (0.080, 0.100), 0.4)
sk = canvas(40, 500, RED, 1250)
sk = seamed(sk, 0.4, SKIRT, "b", 0.008)
page.put("skirt", 512, 952, np.clip(sk, 0, 1))
nv = np.ones((44, 240, 3), np.float32) * np.asarray(NAVY, np.float32)
xx = np.arange(240)[None, :] / 240 * 0.2
yy = np.arange(44)[:, None] / 44
nv = nv * (0.82 + 0.3 * np.abs(np.sin(xx * 1400 + np.floor(yy * 9) * 1.6)) * (0.7 + 0.3 * np.sin(yy * math.pi)))[..., None]
page.put("navy", 4, 828, np.clip(nv, 0, 1))
pk = canvas(130, 200, DEEP, 1100)
mesh_ = ((np.mgrid[0:130, 0:200][0] % 5 < 2) | (np.mgrid[0:130, 0:200][1] % 5 < 2)).astype(np.float32)
pk = mix(np.ones((130, 200, 3), np.float32) * np.array((0.06, 0.08, 0.15), np.float32), np.ones((130, 200, 3), np.float32) * np.asarray(NAVY, np.float32) * 1.25, mesh_)
page.put("pocket", 4, 884, np.clip(seamed(pk, 0.17, 0.11, "lrtb", 0.009), 0, 1))
sl = art("bag-slip")
page.put("slip", 212, 884, np.clip(sized(sl[..., :3], 90, 126), 0, 1))
stick = np.ones((60, 24, 3), np.float32) * np.array((0.97, 0.955, 0.91), np.float32)
stick[44:] = (0.78, 0.17, 0.1)
stick[40:43] = (0.12, 0.17, 0.3)
page.put("stick", 310, 884, stick)
vel = np.ones((40, 120, 3), np.float32) * np.array((0.085, 0.085, 0.10), np.float32) * (0.75 + 0.6 * noise(40, 120, 40, 60, 2))[..., None]
page.put("velcro", 340, 884, np.clip(vel, 0, 1))
page.put("tag", 470, 828, np.ones((20, 24, 3), np.float32) * np.array((0.98, 0.95, 0.88), np.float32))
CLOTH = pbr("WarmBagCloth", (1, 1, 1), tex=image("warm_bag", page.a), rough=0.8)
# ---- the foil: quilted in squares, each square puffed out and crinkled; its light and dark and its bumps
F = 512
u, v = grid01(F)
qx, qy = (u * 4) % 1.0, (v * 4) % 1.0
seam_ = np.minimum(np.minimum(qx, 1 - qx), np.minimum(qy, 1 - qy))
puff = np.clip(np.sin(qx * math.pi) * np.sin(qy * math.pi), 0, 1) ** 0.5
crk = np.zeros((F, F), np.float32)
g = np.random.default_rng(3)
for _ in range(150):
    cx, cy, a, ln, wd = g.random(), g.random(), g.uniform(0, math.pi), g.uniform(0.02, 0.08), g.uniform(0.002, 0.005)
    dx, dy = (u - cx + 0.5) % 1.0 - 0.5, (v - cy + 0.5) % 1.0 - 0.5
    x, y = dx * math.cos(a) + dy * math.sin(a), -dx * math.sin(a) + dy * math.cos(a)
    crk += g.uniform(0.4, 1.0) * np.exp(-(y / wd) ** 2) * np.exp(-(x / ln) ** 4) * (1 if g.random() < 0.6 else -1)
ht = puff * 5.0 + crk * 1.1 + fbm(F, 8, 8, 4) * 1.2
nrm = to_normal(ht, 0.42)
col = np.ones((F, F, 3), np.float32) * np.array((0.86, 0.875, 0.89), np.float32)
lit = np.clip((np.roll(ht, 2, 1) - np.roll(ht, -2, 1)) * 0.10 + (np.roll(ht, 2, 0) - np.roll(ht, -2, 0)) * 0.10, -0.24, 0.2)
col = col * (0.90 - lit)[..., None] * (0.62 + 0.38 * smooth(0.0, 0.05, seam_))[..., None]
col *= (1 - 0.3 * ((seam_ < 0.006) & (((u + v) * 60 % 1.0) < 0.6)))[..., None]
FOIL = pbr("WarmBagFoil", (1, 1, 1), tex=image("warm_foil", np.clip(col, 0, 1)), nrm=image("warm_foil_n", nrm, data=True), nrm_strength=1.0, rough=0.34, metal=0.8)
parts = []
FT = 0.27                                         # (a square of the foil's quilting: so many metres to its picture)


# ---- the box
def loop(w, d, r, n=3):
    """a rounded rectangle, from its back left corner round by the left, the front, the right (seen from above): points and the way out at each"""
    out = []
    for cx, cz, a0 in ((-1, -1, 180), (-1, 1, 270), (1, 1, 0), (1, -1, 90)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            nx, nz = math.sin(a), math.cos(a)
            out.append(((cx * (w / 2 - r) + r * nx, cz * (d / 2 - r) + r * nz), (nx, nz)))
    return out


b = Shape()
OUT, IN = loop(W, D, CR), loop(W - 2 * T, D - 2 * T, CR - T)
n = len(OUT)


def side_uv(p, nr, y):
    """a wall's place in the picture: which wall by the way it faces, how far along it"""
    (x, z), (nx, nz) = p, nr
    if abs(nz) >= abs(nx) - 1e-6:
        if nz > 0:
            return page.uv("front", 0.5 + x / W, min(1.0, y / FRONT))
        return page.uv("back", 0.5 - x / W, y / H)
    return page.uv("side", 0.5 + (-z if nx > 0 else z) / D, y / H)


def bulge(y):
    return 0.007 * math.sin(math.pi * min(1, max(0, y / H))) ** 0.8


LEV = [0.0, 0.006, 0.09, 0.19, H]
for k in range(n):
    q = (k + 1) % n
    (p0, n0), (p1, n1) = OUT[k], OUT[q]
    mid = ((n0[0] + n1[0]) / 2, (n0[1] + n1[1]) / 2)
    is_front = mid[1] > 0.99 and abs(p0[0] - p1[0]) > 0.1
    lev = [0.0, 0.006, 0.09, FRONT] if is_front else LEV
    for y0, y1 in zip(lev, lev[1:]):
        def pt(p, nr, y):
            o = bulge(y) if y > 0.006 else (-0.005 if y == 0 else 0.0)
            # (the front's low wall doesn't bulge at its corners' upright edges)
            return (p[0] + nr[0] * o, y, p[1] + nr[1] * o)
        fake = mid if not is_front else (0, 1)
        b.face([pt(p0, n0, y0), pt(p1, n1, y0), pt(p1, n1, y1), pt(p0, n0, y1)], [side_uv(p0, fake, y0), side_uv(p1, fake, y0), side_uv(p1, fake, y1), side_uv(p0, fake, y1)],
               [(n0[0], 0, n0[1]), (n1[0], 0, n1[1]), (n1[0], 0, n1[1]), (n0[0], 0, n0[1])])
    # (the bound edge along its top, and the foil down inside it)
    ytop = FRONT if is_front else H
    (i0, _), (i1, _) = IN[k], IN[q]
    nav = lambda a, c: page.uv("navy", a, c)  # noqa: E731
    b.face([(p0[0], ytop, p0[1]), (p1[0], ytop, p1[1]), (i1[0], ytop, i1[1]), (i0[0], ytop, i0[1])], [nav(0.1, 0.1), nav(0.6, 0.1), nav(0.6, 0.6), nav(0.1, 0.6)], (0, 1, 0))
    if is_front:
        # (where the wall steps down: its two cut edges)
        for (pp, ii, sx) in ((p0, i0, 1), (p1, i1, -1)):
            pts_ = [(pp[0], FRONT, pp[1]), (ii[0], FRONT, ii[1]), (ii[0], H, ii[1]), (pp[0], H, pp[1])]
            b.face(pts_ if sx < 0 else pts_[::-1], [nav(0.1, 0.1), nav(0.1, 0.6), nav(0.7, 0.6), nav(0.7, 0.1)] if sx < 0 else [nav(0.7, 0.1), nav(0.7, 0.6), nav(0.1, 0.6), nav(0.1, 0.1)], (sx, 0, 0))
    ln = 0.0
    s0 = sum(math.dist(IN[j][0], IN[(j + 1) % n][0]) for j in range(k))
    s1 = s0 + math.dist(i0, i1)
    b.face([(i1[0], FLOOR, i1[1]), (i0[0], FLOOR, i0[1]), (i0[0], ytop, i0[1]), (i1[0], ytop, i1[1])],
           [(s1 / FT, FLOOR / FT), (s0 / FT, FLOOR / FT), (s0 / FT, ytop / FT), (s1 / FT, ytop / FT)], [(-n1[0], 0, -n1[1]), (-n0[0], 0, -n0[1]), (-n0[0], 0, -n0[1]), (-n1[0], 0, -n1[1])], mat=1)
b.cap([(p[0], FLOOR, p[1]) for p, _ in IN], lambda p: (p[0] / FT + 0.5, p[2] / FT + 0.5), 1, (0, 1, 0))
b.cap([(p[0] - nr[0] * 0.005, 0.0, p[1] - nr[1] * 0.005) for p, nr in OUT][::-1], lambda p: page.uv("navy", 0.5, 0.5), 0, (0, -1, 0))
# (the hooked strip along the front wall's top, outside, that the flap shuts on to)
b.face([(-0.115, FRONT - 0.036, D / 2 + bulge(FRONT - 0.036) + 0.0012), (0.115, FRONT - 0.036, D / 2 + bulge(FRONT - 0.036) + 0.0012), (0.115, FRONT - 0.012, D / 2 + bulge(FRONT) + 0.0012), (-0.115, FRONT - 0.012, D / 2 + bulge(FRONT) + 0.0012)],
       [page.uv("velcro", *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))], (0, 0, 1))


def strap(path, w, t, uvn="navy", across=(1, 0, 0), end=True):
    """a flat webbing strap along `path`, `w` wide across `across`, `t` thick"""
    path = [np.asarray(p, float) for p in path]
    ax = np.asarray(across, float)
    secs, L_ = [], [0.0]
    for i, p in enumerate(path):
        tn = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
        tn /= np.linalg.norm(tn)
        nn = np.cross(ax, tn)
        nn /= np.linalg.norm(nn)
        secs.append([tuple(p + ax * sx * w / 2 + nn * sn * t / 2) for sx, sn in ((-1, 1), (1, 1), (1, -1), (-1, -1))])
        if i:
            L_.append(L_[-1] + float(np.linalg.norm(p - path[i - 1])))
    for i in range(len(path) - 1):
        for k in range(4):
            q = (k + 1) % 4
            c0, c1 = ((0.05, 0.95), (0.9, 0.98), (0.95, 0.05), (0.02, 0.1))[k]
            b.face([secs[i][k], secs[i][q], secs[i + 1][q], secs[i + 1][k]], [page.uv(uvn, (L_[i] * 4) % 1.0, c0), page.uv(uvn, (L_[i] * 4) % 1.0, c1), page.uv(uvn, min(1.0, (L_[i] * 4) % 1.0 + (L_[i + 1] - L_[i]) * 4), c1), page.uv(uvn, min(1.0, (L_[i] * 4) % 1.0 + (L_[i + 1] - L_[i]) * 4), c0)])
    if end:
        for s_, flip in ((secs[0], True), (secs[-1], False)):
            b.face(s_[::-1] if not flip else s_, [page.uv(uvn, 0.5, 0.5)] * 4)


zb = -D / 2 - 0.004
# (the padded shoulder straps down its back, thick where they take a shoulder, sewn in at the top and the foot; a loop to carry it by at the top)
for sx in (-1, 1):
    x = sx * 0.095
    strap([(x, 0.245, zb - 0.004), (x * 1.02, 0.215, zb - 0.026), (x * 1.08, 0.15, zb - 0.036), (x * 1.16, 0.08, zb - 0.026), (x * 1.22, 0.035, zb - 0.004)], 0.05, 0.012)
strap([(-0.05, 0.268, zb - 0.002), (-0.044, 0.262, zb - 0.02), (0.0, 0.26, zb - 0.028), (0.044, 0.262, zb - 0.02), (0.05, 0.268, zb - 0.002)], 0.02, 0.004, across=(0, 1, 0))
# (the pocket at its left side, the one the room sees as it stands on the table, the shop's chopsticks in their papers stuck in it: laid out on its right, `lf`
# puts it over on the other)
lf = lambda pts, uvs: b.face([(-x, y, z) for x, y, z in pts][::-1], uvs[::-1])  # noqa: E731
px_, pw_, ph_, pd_, py_ = W / 2 + 0.005, 0.17, 0.108, 0.026, 0.028
A = [(px_, -pw_ / 2), (px_ + pd_, -pw_ / 2 + 0.014), (px_ + pd_, pw_ / 2 - 0.014), (px_, pw_ / 2)]
for (x0, z0), (x1, z1), (c0, c1) in ((A[3], A[2], (0.0, 0.12)), (A[2], A[1], (0.12, 0.88)), (A[1], A[0], (0.88, 1.0))):
    lf([(x0, py_, z0), (x1, py_, z1), (x1, py_ + ph_, z1), (x0, py_ + ph_, z0)], [page.uv("pocket", *t) for t in ((c0, 0), (c1, 0), (c1, 1), (c0, 1))])
lf([(A[3][0], py_, A[3][1]), (A[0][0], py_, A[0][1]), (A[1][0], py_, A[1][1]), (A[2][0], py_, A[2][1])], [page.uv("navy", 0.5, 0.5)] * 4)
lf([(A[0][0], py_ + ph_ * 0.8, A[0][1]), (A[3][0], py_ + ph_ * 0.8, A[3][1]), (A[2][0], py_ + ph_ * 0.8, A[2][1]), (A[1][0], py_ + ph_ * 0.8, A[1][1])], [page.uv("velcro", 0.5, 0.5)] * 4)
for i, (z, h, le) in enumerate(((-0.045, 0.062, -0.10), (-0.018, 0.07, 0.04), (0.006, 0.058, -0.03), (0.034, 0.066, 0.11))):
    T_ = np.array([[1, 0, 0], [0, math.cos(le), math.sin(le)], [0, -math.sin(le), math.cos(le)]])
    b.box((-px_ - pd_ * 0.52, py_ + ph_ * 0.8 + h / 2, z), (0.009, h, 0.019), lambda f, a, c: page.uv("stick", a, c), turn=T_, skip=("ny",))
body = b.make("WarmBagBody", [CLOTH, FOIL])
parts.append(body)

# ---- the lid: a padded panel a little bigger than the box, a skirt down over the walls at its sides and back; foil under it
l_ = Shape()
LW, LD = W + 0.012, D + 0.008
LP = loop(LW, LD, CR + 0.003)
cz = LD / 2 - 0.004                                # (its frame's origin at the hinge: its middle so far out from it)
m = len(LP)
lp = lambda p, y, out=0.0, nr=(0, 0): (p[0] + nr[0] * out, y, p[1] + cz + nr[1] * out)  # noqa: E731
lid_uv = lambda x, z: page.uv("lid", 0.5 + x / LW, 1 - z / LD)  # noqa: E731
# (its top: puffed up a little to the middle, a ring in from the edge)
RG = loop(LW - 0.05, LD - 0.05, CR - 0.01)
E = 0.004
for k in range(m):
    q = (k + 1) % m
    (p0, n0), (p1, n1) = LP[k], LP[q]
    (r0, _), (r1, _) = RG[k], RG[q]
    is_front = (n0[1] + n1[1]) / 2 > 0.99 and abs(p0[0] - p1[0]) > 0.1
    zz = lambda p: p[1] + LD / 2  # noqa: E731
    up0, up1 = (n0[0] * 0.35, 0.93, n0[1] * 0.35), (n1[0] * 0.35, 0.93, n1[1] * 0.35)
    # (over from the edge to the ring)
    l_.face([lp(p0, LID_T - 0.005), lp(p1, LID_T - 0.005), lp(r1, LID_T + 0.003), lp(r0, LID_T + 0.003)], [lid_uv(p0[0], zz(p0)), lid_uv(p1[0], zz(p1)), lid_uv(r1[0], zz(r1)), lid_uv(r0[0], zz(r0))],
            [up0, up1, (0, 1, 0), (0, 1, 0)])
    y0 = 0.0 if is_front else -SKIRT
    if is_front:
        l_.face([lp(p0, 0.0), lp(p1, 0.0), lp(p1, LID_T - 0.005), lp(p0, LID_T - 0.005)], [page.uv("navy", t, c) for t, c in ((0.0, 0.2), (1.0, 0.2), (1.0, 0.8), (0.0, 0.8))], (0, 0, 1))
    else:
        # (there and back along its strip)
        a0, a1 = (1 - abs(j_ * 3 / m % 2 - 1) for j_ in (k, k + 1))
        ns = [(n0[0], 0, n0[1]), (n1[0], 0, n1[1])]
        l_.face([lp(p0, y0, 0.001, n0), lp(p1, y0, 0.001, n1), lp(p1, LID_T - 0.005), lp(p0, LID_T - 0.005)], [page.uv("skirt", a0, 0.0), page.uv("skirt", a1, 0.0), page.uv("skirt", a1, 1.0), page.uv("skirt", a0, 1.0)],
                [ns[0], ns[1], ns[1], ns[0]])
        # (the skirt's own inside, foil above it)
        l_.face([lp(p1, y0, -E, n1), lp(p0, y0, -E, n0), lp(p0, 0.0, -E, n0), lp(p1, 0.0, -E, n1)], [page.uv("navy", 0.2, 0.3), page.uv("navy", 0.4, 0.3), page.uv("navy", 0.4, 0.6), page.uv("navy", 0.2, 0.6)],
                [(-ns[1][0], 0, -ns[1][2]), (-ns[0][0], 0, -ns[0][2]), (-ns[0][0], 0, -ns[0][2]), (-ns[1][0], 0, -ns[1][2])])
        l_.face([lp(p0, y0, -E, n0), lp(p1, y0, -E, n1), lp(p1, y0, 0.001, n1), lp(p0, y0, 0.001, n0)], [page.uv("navy", 0.3, 0.5)] * 4, (0, -1, 0))
RGp = [lp(p, LID_T + 0.003) for p, _ in RG]
l_.cap(RGp, lambda p: lid_uv(p[0], p[2] - cz + LD / 2), 0, (0, 1, 0))
l_.cap([lp(p, 0.0, -E, nr) for p, nr in LP][::-1], lambda p: (p[0] / FT + 0.5, p[2] / FT), 1, (0, -1, 0))
lid = l_.make("WarmBagLid", [CLOTH, FOIL])
parts.append(lid)

# ---- the flap: hung from the lid's front edge, its lower corners rounded, bound; hooks along its back; a loop at its foot to pull it open by
f_ = Shape()
FT_ = 0.007
fx = FLAP_W / 2
outl = [(-fx, 0.0), (-fx, -FLAP_L + 0.035), (-fx + 0.010, -FLAP_L + 0.010), (-fx + 0.035, -FLAP_L), (fx - 0.035, -FLAP_L), (fx - 0.010, -FLAP_L + 0.010), (fx, -FLAP_L + 0.035), (fx, 0.0)]
fuv = lambda x, y: page.uv("flap", 0.5 + x / FLAP_W, 1 + y / FLAP_L)  # noqa: E731
# (a slight bow in it down its length, so it isn't a board; the picture's middle laid across four strips)
bow = lambda y: 0.004 * math.sin(math.pi * min(1.0, -y / FLAP_L))  # noqa: E731
rows = [[outl[0], outl[7]], [(-fx, -0.075), (fx, -0.075)], [outl[1], outl[6]], [outl[2], outl[5]], [outl[3], outl[4]]]
for (a0, a1), (c0, c1) in zip(rows, rows[1:]):
    f_.face([(c0[0], c0[1], FT_ + bow(c0[1])), (c1[0], c1[1], FT_ + bow(c1[1])), (a1[0], a1[1], FT_ + bow(a1[1])), (a0[0], a0[1], FT_ + bow(a0[1]))], [fuv(*c0), fuv(*c1), fuv(*a1), fuv(*a0)], (0, 0, 1))
    f_.face([(c1[0], c1[1], bow(c1[1])), (c0[0], c0[1], bow(c0[1])), (a0[0], a0[1], bow(a0[1])), (a1[0], a1[1], bow(a1[1]))],
            [((c1[0]) / FT + 0.5, c1[1] / FT), (c0[0] / FT + 0.5, c0[1] / FT), (a0[0] / FT + 0.5, a0[1] / FT), (a1[0] / FT + 0.5, a1[1] / FT)], (0, 0, -1), 1)
rim = [outl[0], (-fx, -0.075)] + outl[1:7] + [(fx, -0.075), outl[7]]
for (x0, y0), (x1, y1) in zip(rim, rim[1:]):
    f_.face([(x0, y0, bow(y0)), (x1, y1, bow(y1)), (x1, y1, FT_ + bow(y1)), (x0, y0, FT_ + bow(y0))], [page.uv("navy", *t) for t in ((0.1, 0.2), (0.4, 0.2), (0.4, 0.8), (0.1, 0.8))])
f_.face([(0.11, -FLAP_L + 0.012, bow(-FLAP_L + 0.012) - 0.0012), (-0.11, -FLAP_L + 0.012, bow(-FLAP_L + 0.012) - 0.0012), (-0.11, -FLAP_L + 0.036, bow(-FLAP_L + 0.036) - 0.0012), (0.11, -FLAP_L + 0.036, bow(-FLAP_L + 0.036) - 0.0012)],
        [page.uv("velcro", *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))], (0, 0, -1))
b = f_                                             # (`strap` puts it on the flap now)
strap([(0.0, -FLAP_L + 0.022, FT_ + 0.002), (0.0, -FLAP_L - 0.002, FT_ + 0.003), (0.0, -FLAP_L - 0.03, FT_ + 0.005), (0.0, -FLAP_L - 0.034, FT_ + 0.001), (0.0, -FLAP_L - 0.004, FT_ - 0.003)], 0.03, 0.0026)
flap = f_.make("WarmBagFlap", [CLOTH, FOIL])
parts.append(flap)
FLAP_AT = (0.0, 0.004, cz + LD / 2 + 0.0005)

# ---- the slips in the lid's pocket
s_ = Shape()
SX, SZ = (740 / 968 - 0.5) * LW, (541 / 728) * LD - 0.0
for i in range(3):
    w, h, x = 0.040, 0.056, SX + (i - 1) * 0.0445
    tl = (0.05, -0.03, 0.04)[i]
    z = cz - LD / 2 + SZ + 0.004
    c, s = math.cos(tl), math.sin(tl)
    q = [(-w / 2, h / 2), (w / 2, h / 2), (w / 2, -h / 2), (-w / 2, -h / 2)]
    s_.face([(x + a * c + e * s, LID_T + 0.0046 + i * 0.0002, z - a * s + e * c) for a, e in q], [page.uv("slip", *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))], (0, 1, 0))
slips = s_.make("WarmBagSlips", [CLOTH])
parts.append(slips)
HINGE = (0.0, H + 0.0015, -D / 2)
lid.location = P(*HINGE)
flap.location = P(*FLAP_AT)
print("WARM_TRIS", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}, "all", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons))
print("HINGE", HINGE, "FLAP_AT", FLAP_AT)

root = bpy.data.objects.new("WarmBag", None)
bpy.context.collection.objects.link(root)
body.parent = lid.parent = root
flap.parent = slips.parent = lid
if PREVIEW:
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3.0
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.7, 0.25, 0.6)
    world = bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.72, 0.68, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    sc = bpy.context.scene
    sc.world = world
    sc.view_settings.view_transform = "Standard"
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 760, 620

    def shot(k, at_, to_, lens):
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        bpy.context.collection.objects.link(cam)
        cam.data.lens = lens
        cam.location = P(*at_)
        cam.rotation_euler = (P(*to_) - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = cam
        sc.render.filepath = PREVIEW.replace(".png", f"{k}.png")
        bpy.ops.render.render(write_still=True)
    shot(0, (-0.35, 0.95, 0.85), (0.0, 0.16, 0.0), 45)
    shot(1, (-0.45, 0.35, 0.75), (-0.02, 0.15, 0.0), 45)
    lid.rotation_euler = (math.radians(-228), 0, 0)
    flap.rotation_euler = (math.radians(58), 0, 0)
    shot(2, (-0.3, 0.95, 0.75), (0.0, 0.14, -0.03), 42)
    lid.rotation_euler = flap.rotation_euler = (0, 0, 0)
    shot(3, (-0.45, 0.5, -0.85), (0.0, 0.14, 0.0), 45)
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "warmBag.glb"), os.path.join(PROJECT, "blender", "warmbag.blend"))
print("WARM_DONE")
