"""What covers and keeps the rice-ball counter's food (item 1972, the owner's 「請看一下料理台桌，不能這樣! 而且都沒人在，食材就這樣裸露。」): prepCare.glb.

Everything that stood open on the counter has a covered place of its own now: the finished rice balls a glass case framed in hinoki, its sides
leaning in as a rice ball's do, the glass by the board lifting over onto its roof; what goes in and beside them a box of six porcelain cells under a glass lid
(薬味箱); the grater and the half daikon an enamel tray; the knife its block, the paddle its crock, the cloth its rail; the nori's box its whole lid.
Under it the cupboard's right half is a cold one, lined in steel, where the box, the daikon and the tubs are kept while the shop's shut. And the
cloth the rice balls left over are wrapped in, to go home with whoever's put the counter away.

The counter's own frame (blender/warmer.py's rice-ball side: x along it, z to the cook), y up from the counter's top; each node's origin its own place.
- CareCase, CareLeaves: the rice balls' case and the leaves in it; CareCaseLid: its glass by the board, its origin on its hinge (+x along the case).
- CareTop, CareTopLid: the toppings' box, its lid: the origins at its foot's middle and at its rim's.
- CareTray, CareStand, CareCrock, CareRail, CareNoriLid.
- CareCloth: the cloth over its rail; CarePad: it folded in the hand.
- CareCold: the cold half of the cupboard, its lining, its tubs; CareDry: the other half's cloths, sieves and takeaway boxes; CarePlate: the enamel plate on its door,
  its origin on the door's hinge.
- CareSpread, CareBundle: the wrapping cloth laid out, and tied up.
- CareEggLid: the cap on the bowl of beaten egg by the stove, in the stove's own measure (blender/gasstove.py's), its origin the middle of the bowl's foot.

Run:
    node scripts/care-art.mjs
    blender -b --factory-startup --python blender/prepcare.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
import atlas_kit as K  # noqa: E402
import ricekit as R  # noqa: E402
from ricekit import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
R.ART = os.path.join(os.path.dirname(R.ART), "care-art")

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1972)

# ---- the measures of it: the game's guestbar/counterCare.ts goes by the same
H = 0.992                                         # the counter's top over the kitchen's floor
CASE = {"x": 0.865, "z": 0.16, "len": 0.245, "foot": 0.152, "top": 0.268, "lean": 1 / 3}
HINGE = (-0.082, 0.268)                           # the case's lid's, from the case's middle
TOP = {"x": 0.472, "z": -0.195, "w": 0.42, "d": 0.26, "h": 0.092}
TRAY = {"x": 1.1925, "z": 0.21, "w": 0.295, "d": 0.27, "h": 0.022}
STAND, CROCK = (1.375, -0.235), (0.86, -0.225)
NORI = (1.16, -0.225)
COLD = {"x0": 0.745, "x1": 1.434, "y0": 0.125, "y1": 0.897, "z0": -0.471, "z1": 0.38, "shelf": 0.522}
DOOR = (1.4365, 0.4635)                           # the cold door's hinge

# ---- the pictures
HI, LO, LN = (0.93, 0.80, 0.58), (0.86, 0.70, 0.46), (0.72, 0.53, 0.32)
pg = Page(1024, 1024, HI)
rng = np.random.default_rng(1972)


def grid(w, h):
    return np.tile((np.arange(w) + 0.5) / w, (h, 1)), np.tile(((np.arange(h) + 0.5) / h)[:, None], (1, w))


def edged(a, k=0.16, w=0.06):
    """a board's face a little darker to its edges"""
    h, w_ = a.shape[:2]
    u, v = grid(w_, h)
    e = np.minimum(np.minimum(u, 1 - u) * w_, np.minimum(v, 1 - v) * h) / min(w_, h)
    return np.clip(a * (1 - k * (1 - smooth(0.0, w, e)))[..., None], 0, 1)


def fit(a, w, h):
    return sized(np.asarray(a, np.float32), w, h)


# (hinoki: long bars, their grain along u; a face for the box's sides; end grain)
pg.put("bar", 4, 4, grain_wood(56, 500, HI, LO, LN, up=False, close=3.2))
pg.put("side", 4, 68, edged(grain_wood(108, 500, HI, LO, LN, up=False, close=5.5), 0.14))
end_ = np.ones((56, 56, 3), np.float32) * np.array((0.80, 0.63, 0.40), np.float32)
u, v = grid(56, 56)
end_ *= (0.88 + 0.16 * (0.5 + 0.5 * np.sin((np.hypot(u - 0.5, v + 0.6)) * 60)))[..., None]
pg.put("end", 512, 4, end_)
front = edged(grain_wood(108, 500, HI, LO, LN, up=False, close=5.5), 0.14)
mk = art("marks-front")
lay(front, np.concatenate([np.ones_like(mk[..., :3]) * np.array((0.24, 0.12, 0.055), np.float32), mk[..., 3:]], -1), 0, 24, 500, 62, 0.92)
pg.put("front", 4, 184, front)
# (the case's floor: a mat of split bamboo, bound across twice)
w_, h_ = 150, 232
u, v = grid(w_, h_)
slat = np.floor(v * 26)
mat = mix((0.80, 0.68, 0.40), (0.68, 0.55, 0.28), rng.random(26)[slat.astype(int) % 26])
mat = mat * (0.62 + 0.42 * np.sin((v * 26 % 1) * math.pi) ** 0.6)[..., None] * (0.95 + 0.1 * noise(h_, w_, 6, 60, 2))[..., None]
for c in (0.2, 0.8):
    mat = mix(mat, (0.45, 0.33, 0.18), (np.abs(u - c) < 0.012).astype(np.float32) * 0.85)
pg.put("mat", 512, 68, np.clip(mat, 0, 1))
# (porcelain: a cell's wall, in shade to its foot, a line of cobalt under its rim; its floor)
u, v = grid(120, 60)
por = np.ones((60, 120, 3), np.float32) * np.array((0.95, 0.945, 0.92), np.float32) * (0.56 + 0.44 * smooth(-0.1, 0.9, v))[..., None]
por = mix(por, (0.16, 0.25, 0.52), smooth(0.03, 0.015, np.abs(v - 0.86)) * 0.9)
pg.put("cell", 670, 68, por)
u, v = grid(60, 60)
e = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
pg.put("cellfloor", 796, 68, np.ones((60, 60, 3), np.float32) * np.array((0.86, 0.855, 0.83), np.float32) * (0.62 + 0.34 * smooth(0, 0.4, e))[..., None])
# (enamel: white, a navy rim)
en = np.ones((90, 90, 3), np.float32) * np.array((0.95, 0.955, 0.95), np.float32)
u, v = grid(90, 90)
en *= (0.86 + 0.14 * smooth(0, 0.22, np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))))[..., None]
pg.put("white", 670, 136, en)
pg.put("navy", 768, 136, np.ones((30, 60, 3), np.float32) * np.array((0.12, 0.2, 0.42), np.float32))
pg.put("black", 768, 172, np.ones((30, 60, 3), np.float32) * np.array((0.05, 0.043, 0.042), np.float32))
pg.put("dark", 768, 208, np.ones((20, 60, 3), np.float32) * np.array((0.13, 0.09, 0.06), np.float32))
stone = fit(K.p_stoneware(128, 128), 128, 128)
pg.put("stone", 836, 136, stone)
pg.put("bamboo", 670, 236, grain_wood(60, 160, (0.86, 0.70, 0.40), (0.74, 0.56, 0.27), (0.5, 0.35, 0.16), up=False, close=3))
# (the noren: indigo, a letter to each strip, a white hem along its top)
nw, nh = 256, 112
ind = np.ones((nh, nw, 3), np.float32) * np.array((0.105, 0.17, 0.36), np.float32) * (0.9 + 0.2 * noise(nh, nw, 60, 30, 2))[..., None]
u, v = grid(nw, nh)
ind = mix(ind, (0.93, 0.9, 0.82), (v > 0.93).astype(np.float32) * 0.9)
lay(ind, art("noren"), 0, 0, nw, nh, 0.97)
pg.put("noren", 512, 304, np.clip(ind, 0, 1))
# (the nori's lid: black lacquer, its name in gold)
lq = K.p_black(192, 192)[:180]
lay(lq, art("nori"), 0, 0, 192, 180, 1.0)
pg.put("nori", 774, 304, np.clip(lq, 0, 1))
pg.put("cloth", 4, 300, fit(K.p_fukin(160, 160), 160, 160))
pg.put("leaf", 172, 300, fit(K.p_sasa(160, 160), 160, 56))
cp_ = np.ones((96, 240, 3), np.float32) * np.array((0.165, 0.33, 0.525), np.float32)
lay(cp_, art("cold"), 0, 0, 240, 96)
pg.put("cold", 172, 364, cp_)
# (the cold cupboard's: brushed steel, its light along the top; the tubs' milky plastic, their blue lids, the tape on each)
st = np.ones((96, 200, 3), np.float32) * np.array((0.80, 0.83, 0.86), np.float32) * (0.93 + 0.1 * noise(96, 200, 3, 80, 2))[..., None]
pg.put("steel", 4, 468, np.clip(st, 0, 1))
u, v = grid(150, 150)
back = np.ones((150, 150, 3), np.float32) * np.array((0.82, 0.86, 0.89), np.float32) * (0.72 + 0.34 * smooth(0.0, 1.0, v))[..., None]
back *= (1 - 0.35 * smooth(0.06, 0.0, np.abs((v * 9) % 1 - 0.5)) * ((v > 0.62) & (np.abs(u - 0.5) < 0.17)))[..., None]
pg.put("coldback", 210, 468, np.clip(back, 0, 1))
pg.put("lit", 366, 468, np.ones((20, 60, 3), np.float32) * np.array((0.97, 0.99, 1.0), np.float32))
pg.put("plastic", 366, 500, fit(K.p_plastic(160, 160), 146, 60))
pg.put("lid", 366, 566, fit(K.p_lid(128, 128), 96, 60))
tp = art("tapes")
for i in range(6):
    r, c = i // 2, i % 2
    pg.put(f"tape{i}", 518 + c * 100, 468 + r * 52, sized(tp[384 - (r + 1) * 128:384 - r * 128, c * 256:(c + 1) * 256], 94, 46)[..., :3])
pg.put("clothw", 4, 632, fit(K.p_cloth(128, 128), 120, 120))
pg.put("clothi", 130, 632, fit(K.p_cloth(128, 128, base=(0.17, 0.25, 0.42), line=(0.9, 0.9, 0.86)), 120, 120))
pg.put("weave", 256, 632, fit(K.p_weave(192, 192), 180, 180))
pg.put("bento", 442, 632, fit(K.p_bento(128, 128), 120, 60))
pg.put("band", 442, 698, fit(K.p_band(128, 128), 120, 60))
# (the wrapping cloth)
kk = art("karakusa")[..., :3]
ku = np.tile(sized(kk, 128, 128), (3, 3, 1))
u, v = grid(384, 384)
ku = ku * (0.93 + 0.1 * noise(384, 384, 90, 90, 2))[..., None]
ku = mix(ku, (0.93, 0.9, 0.82), (np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) < 0.012).astype(np.float32))
pg.put("kara", 636, 632, np.clip(ku, 0, 1))

# (the beaten egg's cap, as the seasonings' by the fire are (blender/ledgelids.py): its top, 玉子 burnt into it; its band)
SG = ((0.90, 0.74, 0.50), (0.82, 0.63, 0.38), (0.66, 0.45, 0.25))
a_ = grain_wood(140, 140, *SG, up=False, close=6.5, seed_cells=4)
v, u = np.mgrid[0:140, 0:140].astype(np.float32)
d = np.hypot(u - 69.5, v - 69.5) / 70
a_ = a_ * (1 - 0.3 * smooth(0.86, 1.0, d))[..., None] * (1 - 0.18 * smooth(0.90, 0.93, d) * smooth(0.97, 0.94, d))[..., None]
eg = art("egg")
lay(a_, np.concatenate([np.ones_like(eg[..., :3]) * np.array((0.17, 0.085, 0.04), np.float32), eg[..., 3:]], -1), 0, 0, 140, 140, 0.93)
pg.put("eggtop", 4, 818, np.clip(a_, 0, 1))
pg.put("eggband", 4, 964, np.clip(grain_wood(40, 400, *SG, up=False, close=3.4) * 0.93, 0, 1))
pg.put("eggin", 150, 818, np.clip(grain_wood(30, 220, *SG, up=False, close=3.0) * 0.66, 0, 1))

W_ = pbr("CareWood", (1, 1, 1), tex=image("care_atlas", pg.a), rough=0.6)
B_ = pbr("CareBrass", (0.485, 0.254, 0.042), rough=0.35, metal=0.9)
# (the glass: next to clear, a breath of green to its edges, two lights across it)
u, v = grid(256, 256)
e = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
d = u * 0.8 + v * 0.55
al = 0.07 + 0.16 * smooth(0.05, 0.0, e)
for c, w0, k in ((0.40, 0.075, 0.42), (0.55, 0.025, 0.3), (0.98, 0.05, 0.26)):
    al = np.maximum(al, k * smooth(w0, w0 * 0.55, np.abs(d - c)) * smooth(0.0, 0.03, e))
gl = mix((0.80, 0.93, 0.90), (1.0, 1.0, 1.0), smooth(0.1, 0.3, al))
G_ = pbr("CareGlass", (1, 1, 1), tex=image("care_glass", gl, alpha=al), rough=0.05, blend=True)
MATS = [W_, B_, G_]
parts = []


def on(name, u0=0.0, v0=0.0, u1=1.0, v1=1.0):
    return lambda a, b: pg.uv(name, u0 + (u1 - u0) * a, v0 + (v1 - v0) * b)


def bar_uv(long_faces, at=0.0, much=1.0, end="end"):
    """a bar's faces: its grain along it, each face its own strip of the picture; its two ends end grain. `long_faces`: which axis it's long in"""
    ends = {"x": ("px", "nx"), "y": ("py", "ny"), "z": ("pz", "nz")}[long_faces]

    def f(k, a, b):
        if k in ends:
            return pg.uv(end, 0.2 + 0.6 * a, 0.2 + 0.6 * b)
        i = ("px", "nx", "py", "ny", "pz", "nz").index(k)
        t, s = {"x": (a, b), "y": (b, a), "z": (a, b)}[long_faces] if long_faces != "z" or k not in ("py", "ny") else (b, a)
        return pg.uv("bar", min(1.0, at + much * t), (i % 5) * 0.19 + 0.04 + 0.16 * s)
    return f


def beam(s, a, b, w, t, out, mat=0, at=0.0):
    """a square-sawn bar from a to b, `w` across, `t` deep along `out`"""
    a, b = np.asarray(a, float), np.asarray(b, float)
    x = (b - a) / np.linalg.norm(b - a)
    y = np.asarray(out, float) - x * np.dot(out, x)
    y /= np.linalg.norm(y)
    z = np.cross(x, y)
    L = float(np.linalg.norm(b - a))
    s.box(tuple((a + b) / 2), (L, t, w), bar_uv("x", at, min(1.0 - at, L / 0.5)), turn=np.column_stack([x, y, z]), mat=mat)


def pane(s, q, both=False):
    s.face(q, [(0, 0), (1, 0), (1, 1), (0, 1)], mat=2)
    if both:
        s.face(q[::-1], [(0, 1), (1, 1), (1, 0), (0, 0)], mat=2)


# ---- the rice balls' case
def X(h):
    """how far out its sides stand at a height"""
    return CASE["foot"] - (h - 0.01) * CASE["lean"]


L_, T_ = CASE["len"], CASE["top"]
s = Shape()


def floor_uv(k, a, b):
    return pg.uv("mat", a, b) if k == "py" else pg.uv("bar", a, 0.1 + 0.2 * b)


s.box((0, 0.005, 0), (0.316, 0.01, 2 * L_), floor_uv)
for z in (L_ - 0.006, -L_ + 0.006):
    beam(s, (-0.152, 0.021, z), (0.152, 0.021, z), 0.012, 0.022, (0, 1, 0), at=0.1)
    for sx in (-1, 1):
        beam(s, (sx * X(0.032), 0.032, z), (sx * X(T_), T_, z), 0.0125, 0.0125, (sx, 0.33, 0), at=0.3 + 0.1 * sx)
    beam(s, (-X(T_) - 0.006, T_, z), (X(T_) + 0.006, T_, z), 0.0118, 0.0118, (0, 1, 0), at=0.5)
beam(s, (X(0.021) - 0.003, 0.021, -L_ + 0.0125), (X(0.021) - 0.003, 0.021, L_ - 0.0125), 0.012, 0.022, (0, 1, 0))
beam(s, (-X(0.0145) + 0.003, 0.0145, -L_ + 0.0125), (-X(0.0145) + 0.003, 0.0145, L_ - 0.0125), 0.012, 0.009, (0, 1, 0))
for sx in (-1, 1):
    beam(s, (sx * X(T_), T_, -L_ + 0.0125), (sx * X(T_), T_, L_ - 0.0125), 0.0112, 0.0112, (0, 1, 0), at=0.02)
lo, hi, zz = 0.032, T_ - 0.005, L_ - 0.0125
pane(s, [(X(lo), lo, zz), (X(lo), lo, -zz), (X(hi), hi, -zz), (X(hi), hi, zz)])
pane(s, [(-X(T_) + 0.0056, T_ + 0.001, zz), (X(T_) - 0.0056, T_ + 0.001, zz), (X(T_) - 0.0056, T_ + 0.001, -zz), (-X(T_) + 0.0056, T_ + 0.001, -zz)])
for z, sg in ((L_ - 0.006, 1), (-L_ + 0.006, -1)):
    pane(s, [(-sg * X(lo), lo, z), (sg * X(lo), lo, z), (sg * X(hi), hi, z), (-sg * X(hi), hi, z)])
# (its noren, off the front end's top bar: four strips on a brass rod, each hanging a little its own way)
rod = [(-0.071, T_ - 0.0105, L_ + 0.0045), (0.071, T_ - 0.0105, L_ + 0.0045)]
s.tube(rod, 0.0028, 6, lambda a, b: (0.5, 0.5), mat=1)
NW, NT, NB = 0.0305, T_ - 0.0075, 0.196
for i in range(4):
    x0 = -0.0655 + i * 0.0335
    sw = (0.0035, -0.002, 0.0028, -0.0032)[i]
    rows = [(NT, 0.0), (NT - 0.022, 0.0022), (NT - 0.046, 0.0045), (NB, 0.0034)]
    pt = lambda k, j: (x0 + j * NW + sw * (k / 3) ** 2, rows[k][0], L_ + 0.0082 + rows[k][1] + (0.0016 if j else -0.0008) * k * (1 if i % 2 else -1))  # noqa: E731
    for k in range(3):
        q = [pt(k + 1, 0), pt(k + 1, 1), pt(k, 1), pt(k, 0)]
        vv = [(NT - rows[n][0]) / (NT - NB) for n in (k + 1, k + 1, k, k)]
        uv = [pg.uv("noren", (i + (0.02 if t in (0, 3) else 0.98)) / 4, 1 - w) for t, w in zip(range(4), vv)]
        s.face(q, uv)
        back_ = [(x, y, z - 0.0009) for x, y, z in q]
        s.face(back_[::-1], [pg.uv("noren", (i + 0.08) / 4, 0.03 + 0.1 * t) for t in (1, 1, 0, 0)])
case = s.make("CareCase", MATS)
parts.append(case)
# (the leaves under them)
s = Shape()
for k in range(3):
    z0, ang = -0.15 + 0.15 * k, (k - 1) * 0.15
    rows = []
    for i in range(7):
        t = i / 6
        wd = 0.031 * (math.sin(math.pi * min(1.0, 0.05 + t * 0.95)) ** 0.8)
        px = (t - 0.5) * 0.21
        rows.append([(px * math.cos(ang) - q * wd * math.sin(ang), 0.0112 + 0.0012 * math.sin(math.pi * t) + (0.0008 if q == 0 else 0), z0 + px * math.sin(ang) + q * wd * math.cos(ang)) for q in (-1, 0, 1)] + [t, wd])
    for a, b in zip(rows, rows[1:]):
        for q in (0, 1):
            s.face([a[q + 1], b[q + 1], b[q], a[q]], [pg.uv("leaf", r[3], 0.5 + (j - 1) * 0.5 * r[4] / 0.031) for r, j in ((a, q + 1), (b, q + 1), (b, q), (a, q))])
leaves = s.make("CareLeaves", MATS)
parts.append(leaves)
# (its glass by the board: hinged on two brass barrels off its roof's edge, a brass knob at its foot; it goes right over and lies on the roof)
s = Shape()
hx, hy = HINGE
dn = np.array((-CASE["lean"], -1.0)) / math.hypot(CASE["lean"], 1.0)      # down along it; inward from it
inn = np.array((-dn[1], dn[0]))
P0 = np.array((-X(0.257), 0.257)) - np.array((hx, hy))
LL = (0.257 - 0.036) / -dn[1]


def lp(t, m, z):
    q = P0 + dn * t + inn * m
    return (float(q[0]), float(q[1]), z)


OUT = (-inn[0], -inn[1], 0)
zz = L_ - 0.0135
for t in (0.006, LL - 0.007):
    beam(s, lp(t, 0, -zz), lp(t, 0, zz), 0.013, 0.0105, OUT, at=0.05 + t)
for z in (-zz + 0.006, zz - 0.006):
    beam(s, lp(0.012, 0, z), lp(LL - 0.013, 0, z), 0.012, 0.0103, OUT, at=0.4)
pane(s, [lp(LL - 0.013, 0, -zz + 0.012), lp(LL - 0.013, 0, zz - 0.012), lp(0.012, 0, zz - 0.012), lp(0.012, 0, -zz + 0.012)], both=True)
for z in (-0.13, 0.13):
    s.tube([(0, 0, z - 0.019), (0, 0, z + 0.019)], 0.0052, 8, lambda a, b: (0.5, 0.5), mat=1)
    s.box(((-X(T_) - hx) / 2, 0.0055, z), (abs(-X(T_) - hx) + 0.008, 0.0024, 0.03), lambda k, a, b: (0.5, 0.5), mat=1)
KN = LL - 0.007
s.tube([lp(KN, -0.005, 0), lp(KN, -0.013, 0), lp(KN, -0.0165, 0), lp(KN, -0.0225, 0), lp(KN, -0.0245, 0)], [0.0042, 0.0042, 0.0098, 0.0092, 0.0055], 10, lambda a, b: (0.5, 0.5), mat=1)
lid = s.make("CareCaseLid", MATS)
parts.append(lid)

# ---- the toppings' box: 梅 鮭 昆布 before, 沢庵 大根 檸檬 behind
s = Shape()
w2, d2, h_ = TOP["w"] / 2, TOP["d"] / 2, TOP["h"]
WT = 0.012
s.face([(-w2, 0, d2), (w2, 0, d2), (w2, h_, d2), (-w2, h_, d2)], [pg.uv("front", *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))])
s.face([(w2, 0, -d2), (-w2, 0, -d2), (-w2, h_, -d2), (w2, h_, -d2)], [pg.uv("side", *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))])
for sx in (-1, 1):
    s.face([(sx * w2, 0, sx * d2), (sx * w2, 0, -sx * d2), (sx * w2, h_, -sx * d2), (sx * w2, h_, sx * d2)], [pg.uv("side", *t) for t in ((0.1, 0), (0.7, 0), (0.7, 1), (0.1, 1))])
    # (its grips: a batten across each end)
    s.box((sx * (w2 + 0.006), 0.062, 0), (0.0118, 0.02, 0.13), bar_uv("z", 0.2, 0.3), bevel=0.002)
ix, iz, dep, lip = w2 - WT, d2 - WT, 0.0835, 0.0835
rim = [((-w2, d2), (w2, d2), (ix, iz), (-ix, iz)), ((w2, d2), (w2, -d2), (ix, -iz), (ix, iz)), ((w2, -d2), (-w2, -d2), (-ix, -iz), (ix, -iz)), ((-w2, -d2), (-w2, d2), (-ix, iz), (-ix, -iz))]
for q in rim:
    s.face([(x, h_, z) for x, z in q], [pg.uv("bar", *t) for t in ((0, 0.05), (1, 0.05), (0.97, 0.25), (0.03, 0.25))])
for (ax, az), (bx, bz) in (((-ix, iz), (ix, iz)), ((ix, iz), (ix, -iz)), ((ix, -iz), (-ix, -iz)), ((-ix, -iz), (-ix, iz))):
    s.face([(bx, lip, bz), (ax, lip, az), (ax, h_, az), (bx, h_, bz)], [pg.uv("bar", *t) for t in ((0, 0.3), (0.8, 0.3), (0.8, 0.4), (0, 0.4))])
DV, MID = 0.008, 0.010
FRONT, BACK = (0.1267, 0.1267, 0.1266), (0.102, 0.108, 0.170)
CELLS = []
for ws, z0, z1 in ((FRONT, MID / 2, iz), (BACK, -iz, -MID / 2)):
    x = -ix
    for i, w in enumerate(ws):
        CELLS.append((x + w / 2, (z0 + z1) / 2, w, z1 - z0))
        if i < 2:
            s.face([(x + w, lip, z1), (x + w + DV, lip, z1), (x + w + DV, lip, z0), (x + w, lip, z0)], [pg.uv("bar", *t) for t in ((0, 0.45), (0, 0.5), (0.25, 0.5), (0.25, 0.45))])
        x += w + DV
s.face([(-ix, lip, MID / 2), (ix, lip, MID / 2), (ix, lip, -MID / 2), (-ix, lip, -MID / 2)], [pg.uv("bar", *t) for t in ((0, 0.55), (0.8, 0.55), (0.8, 0.62), (0, 0.62))])
for cx, cz, w, dd in CELLS:
    a, b, q = w / 2, dd / 2, 0.0055
    top_ = [(cx - a, lip, cz + b), (cx + a, lip, cz + b), (cx + a, lip, cz - b), (cx - a, lip, cz - b)]
    # (their floors where blender/stovefood.py's CELL_FLOOR has them)
    bot = [(cx - a + q, 0.026, cz + b - q), (cx + a - q, 0.026, cz + b - q), (cx + a - q, 0.026, cz - b + q), (cx - a + q, 0.026, cz - b + q)]
    for k in range(4):
        n = (k + 1) % 4
        s.face([bot[n], bot[k], top_[k], top_[n]], [pg.uv("cell", *t) for t in ((0.05, 0), (0.95, 0), (1, 1), (0, 1))])
    s.face(bot, [pg.uv("cellfloor", *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))])
topbox = s.make("CareTop", MATS)
parts.append(topbox)
s = Shape()
for z in (d2 - 0.009, -d2 + 0.009):
    beam(s, (-w2 + 0.001, 0.006, z), (w2 - 0.001, 0.006, z), 0.018, 0.0118, (0, 1, 0), at=0.02)
for x in (w2 - 0.01, -w2 + 0.01):
    beam(s, (x, 0.006, -d2 + 0.018), (x, 0.006, d2 - 0.018), 0.018, 0.0112, (0, 1, 0), at=0.3)
beam(s, (-w2 + 0.019, 0.0085, 0), (w2 - 0.019, 0.0085, 0), 0.016, 0.0125, (0, 1, 0), at=0.1)
s.box((0, 0.0215, 0), (0.09, 0.0135, 0.014), bar_uv("x", 0.5, 0.2), bevel=0.003)
for sg in (1, -1):
    z0, z1 = (0.008, d2 - 0.018) if sg > 0 else (-d2 + 0.018, -0.008)
    pane(s, [(-w2 + 0.019, 0.0075, z1), (w2 - 0.019, 0.0075, z1), (w2 - 0.019, 0.0075, z0), (-w2 + 0.019, 0.0075, z0)])
toplid = s.make("CareTopLid", MATS)
parts.append(toplid)

# ---- the enamel tray under the grater and the daikon
s = Shape()


def ring(hw, hd, r, y):
    out = []
    for sx, sz, a0 in ((1, 1, 0), (1, -1, 90), (-1, -1, 180), (-1, 1, 270)):
        for t in (0, 45, 90):
            a = math.radians(a0 + t)
            out.append((sx * (hw - r) + r * math.sin(a), y, sz * (hd - r) + r * math.cos(a)))
    return out


tw, td, th = TRAY["w"] / 2, TRAY["d"] / 2, TRAY["h"]
loops = [ring(tw - 0.018, td - 0.018, 0.018, 0.0006), ring(tw - 0.008, td - 0.008, 0.02, th - 0.003), ring(tw, td, 0.022, th - 0.001), ring(tw, td, 0.022, th + 0.0008),
         ring(tw - 0.01, td - 0.01, 0.02, th), ring(tw - 0.022, td - 0.022, 0.016, 0.003)]
cell = ("white", "navy", "navy", "navy", "white")
for i, (a, b) in enumerate(zip(loops, loops[1:])):
    for k in range(12):
        n = (k + 1) % 12
        s.face([a[k], a[n], b[n], b[k]], [pg.uv(cell[i], *t) for t in (((0.02, 0.3), (0.05, 0.3), (0.05, 0.6), (0.02, 0.6)) if cell[i] == "white" else ((0.2, 0.2), (0.8, 0.2), (0.8, 0.8), (0.2, 0.8)))])
s.cap(loops[-1], lambda p: pg.uv("white", 0.5 + p[0] / (2 * tw), 0.5 + p[2] / (2 * td)), nor=(0, 1, 0))
tray = s.make("CareTray", MATS)
parts.append(tray)

# ---- the knives' block: its top sloped to the hand, two slots in it, the little knife's handle standing out of one
s = Shape()
bw, bd, b0, b1 = 0.036, 0.062, 0.128, 0.156
s.face([(-bw, 0, bd), (bw, 0, bd), (bw, b0, bd), (-bw, b0, bd)], [pg.uv("side", *t) for t in ((0.0, 0), (0.0, 1), (0.6, 1), (0.6, 0))])
s.face([(bw, 0, -bd), (-bw, 0, -bd), (-bw, b1, -bd), (bw, b1, -bd)], [pg.uv("side", *t) for t in ((0.0, 0), (0.0, 1), (0.7, 1), (0.7, 0))])
for sx in (-1, 1):
    q = [(sx * bw, 0, sx * bd), (sx * bw, 0, -sx * bd), (sx * bw, b1 if sx > 0 else b0, -sx * bd), (sx * bw, b0 if sx > 0 else b1, sx * bd)]
    s.face(q, [pg.uv("side", *t) for t in ((0.1, 0), (0.1, 1), (0.8, 1), (0.75, 0))])
s.face([(-bw, b0, bd), (bw, b0, bd), (bw, b1, -bd), (-bw, b1, -bd)], [pg.uv("end", *t) for t in ((0.1, 0.1), (0.9, 0.1), (0.9, 0.9), (0.1, 0.9))])
sl = (b1 - b0) / (2 * bd)
for x in (-0.014, 0.014):
    y_ = lambda z: b0 + (bd - z) * sl + 0.0009  # noqa: E731
    s.face([(x - 0.0035, y_(0.045), 0.045), (x + 0.0035, y_(0.045), 0.045), (x + 0.0035, y_(-0.045), -0.045), (x - 0.0035, y_(-0.045), -0.045)], [pg.uv("dark", *t) for t in ((0.2, 0.2), (0.8, 0.2), (0.8, 0.8), (0.2, 0.8))])
s.box((0.014, b0 + 0.052, 0.006), (0.013, 0.078, 0.02), bar_uv("y", 0.6, 0.2), bevel=0.003)
s.box((0.014, b0 + 0.0115, 0.006), (0.0142, 0.0055, 0.0212), lambda k, a, b: pg.uv("black", 0.5, 0.5))
stand = s.make("CareStand", MATS)
parts.append(stand)

# ---- the paddle's crock: the paddle, and a pair of long chopsticks
s = Shape()
sv = lambda a, i, t: pg.uv("stone", a, 0.05 + 0.9 * min(1, t * 1.15))  # noqa: E731
s.turned([(0.036, 0.0), (0.043, 0.008), (0.046, 0.05), (0.043, 0.088), (0.0465, 0.1), (0.0435, 0.1035), (0.039, 0.098)], 14, sv, hard=(1, 5))
s.turned([(0.039, 0.098), (0.036, 0.07)][::-1], 14, lambda a, i, t: pg.uv("dark", 0.5, 0.5), inside=True)
s.cap([(0.037 * math.sin(2 * math.pi * k / 14), 0.078, 0.037 * math.cos(2 * math.pi * k / 14)) for k in range(14)], lambda p: pg.uv("dark", 0.5, 0.5), nor=(0, 1, 0))
pd = [(0.0, 0.07, 0.0085, 0.006), (0.0, 0.17, 0.0095, 0.006), (0.0, 0.19, 0.016, 0.0065), (0.0, 0.205, 0.027, 0.006), (0.0, 0.235, 0.034, 0.005), (0.0, 0.26, 0.029, 0.004), (0.0, 0.274, 0.014, 0.003)]
A_ = np.asarray(turn_y(math.radians(24)))


def pad(k, sx, sz):
    x, y, w, t = pd[k]
    q = A_ @ np.array((sx * w, 0, sz * t))
    return (float(q[0]) - 0.008 + (y - 0.07) * 0.09, y, float(q[2]) + 0.004 - (y - 0.07) * 0.1)


for k in range(len(pd) - 1):
    for (sx, sz), (tx, tz) in zip(((-1, 1), (1, 1), (1, -1), (-1, -1)), ((1, 1), (1, -1), (-1, -1), (-1, 1))):
        q = [pad(k, sx, sz), pad(k, tx, tz), pad(k + 1, tx, tz), pad(k + 1, sx, sz)]
        wide = sx != tx
        s.face(q, [pg.uv("bamboo", (0.05 + 0.13 * n), (0.2 if a else 0.8) if wide else 0.5) for n, a in ((k, 1), (k, 0), (k + 1, 0), (k + 1, 1))])
s.face([pad(len(pd) - 1, *t) for t in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [pg.uv("bamboo", 0.95, 0.5)] * 4)
for dx, dz, lx in ((0.02, -0.012, 0.05), (0.024, -0.002, 0.028)):
    s.tube([(dx - 0.012, 0.079, dz + 0.01), (dx + lx * 0.5, 0.262, dz - 0.02)], [0.0036, 0.0024], 5, lambda a, b: pg.uv("bamboo", 0.1 + 0.8 * b, a), ends=True)
crock = s.make("CareCrock", MATS)
parts.append(crock)

# ---- the cloth's brass rail under the shelf's front edge; the cloth over it; the cloth folded in the hand
s = Shape()
s.tube([(-0.105, 0, 0), (0.105, 0, 0)], 0.0042, 8, lambda a, b: (0.5, 0.5), mat=1)
for x in (-0.092, 0.092):
    s.box((x, 0.011, -0.0065), (0.008, 0.03, 0.0126), lambda k, a, b: (0.5, 0.5), mat=1)
rail = s.make("CareRail", MATS)
parts.append(rail)
s = Shape()
prof = [(-0.112, 0.0085), (-0.055, 0.0095), (-0.006, 0.0072), (0.0062, 0.0), (-0.006, -0.0066), (-0.03, -0.0072)]
xs = np.linspace(-0.067, 0.067, 5)
for i in range(len(prof) - 1):
    for j in range(4):
        def cp(a, b):
            y, z = prof[a]
            deep = max(0.0, -y) / 0.112
            return (float(xs[b]) + 0.004 * deep * math.sin(b * 2.1), y - 0.006 * deep * (b % 2), z + 0.0042 * deep * math.sin(b * 1.7 + 0.6) * (1 if z > 0 else 0.2))
        s.face([cp(i, j), cp(i, j + 1), cp(i + 1, j + 1), cp(i + 1, j)], [pg.uv("cloth", (j + a) / 4, min(1, 1.0 - 0.0 - (0.94 - (i + b) * 0.19))) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))])
cloth = s.make("CareCloth", MATS)
parts.append(cloth)
s = Shape()
s.box((0, 0.0095, 0), (0.112, 0.019, 0.08), lambda k, a, b: pg.uv("cloth", 0.04 + 0.9 * a, 0.04 + (0.9 if k in ("py", "ny") else 0.2) * b), bevel=0.0075)
padc = s.make("CarePad", MATS)
parts.append(padc)
# ---- the nori's lid
s = Shape()
s.box((0, 0.0065, 0), (0.229, 0.013, 0.219), lambda k, a, b: pg.uv("nori", 0.02 + 0.96 * a, 0.02 + 0.96 * b) if k == "py" else pg.uv("black", 0.5, 0.5), bevel=0.003)
nlid = s.make("CareNoriLid", MATS)
parts.append(nlid)

# ---- the cold half of the cupboard: lined in steel, a light along its front's top, a rack for a shelf; its tubs under it
s = Shape()
x0, x1, y0, y1, z0, z1, sh = (COLD[k] for k in ("x0", "x1", "y0", "y1", "z0", "z1", "shelf"))
g_ = 0.0025
stl = lambda *t: [pg.uv("steel", *q) for q in t]  # noqa: E731
SQ = ((0, 0), (1, 0), (1, 1), (0, 1))
s.face([(x0, y0 + g_, z1 + 0.05), (x1, y0 + g_, z1 + 0.05), (x1, y0 + g_, z0), (x0, y0 + g_, z0)], stl(*SQ))
s.face([(x0, y0, z0 + g_), (x1, y0, z0 + g_), (x1, y1, z0 + g_), (x0, y1, z0 + g_)], [pg.uv("coldback", *q) for q in SQ])
s.face([(x1 - g_, y0, z1 + 0.05), (x1 - g_, y1, z1 + 0.05), (x1 - g_, y1, z0), (x1 - g_, y0, z0)][::-1], stl(*SQ))
s.face([(x0, y1 - g_, z0), (x1, y1 - g_, z0), (x1, y1 - g_, z1 + 0.05), (x0, y1 - g_, z1 + 0.05)], stl(*SQ))
s.box((x0 - 0.005, (y0 + y1) / 2, (z0 + z1 + 0.05) / 2), (0.012, y1 - y0, z1 + 0.05 - z0), lambda k, a, b: pg.uv("steel", a, b), skip=("nz", "py", "ny"))
s.box(((x0 + x1) / 2, sh - 0.0105, (z0 + z1) / 2), (x1 - x0 - 0.004, 0.024, z1 - z0 + 0.004), lambda k, a, b: pg.uv("steel", a, b * (1 if k in ("py", "ny") else 0.2)), skip=("nz", "px", "nx"))
s.box(((x0 + x1) / 2, y1 - 0.0095, z1 + 0.03), (0.5, 0.012, 0.022), lambda k, a, b: pg.uv("lit", 0.5, 0.5), skip=("py",))
cold = s
for n_, bx in enumerate((0.768, 1.088)):
    for q in range(3):
        y_ = y0 + g_ + q * 0.1145 + (0.0005 if q else 0.0003)
        cold.box((bx + 0.15, y_ + 0.049, -0.035), (0.296, 0.097, 0.236), lambda k, a, b: pg.uv("plastic", a, b), bevel=0.004)
        cold.box((bx + 0.15, y_ + 0.1055, -0.035), (0.305, 0.016, 0.245), lambda k, a, b: pg.uv("lid", a, b if k == "py" else 0.05), bevel=0.004)
        i = n_ * 3 + q
        cold.face([(bx + 0.085, y_ + 0.031, 0.0845), (bx + 0.205, y_ + 0.031, 0.0845), (bx + 0.205, y_ + 0.079, 0.0845), (bx + 0.085, y_ + 0.079, 0.0845)], [pg.uv(f"tape{i}", *t) for t in SQ])
cold_ = cold.make("CareCold", MATS)
parts.append(cold_)
# (the other half, as it was: the cloths and the takeaway boxes on its floor, the sieves on the shelf)
s = Shape()
for q, key in enumerate(("clothw", "clothi", "clothw", "clothi")):
    s.box((0.19 + 0.006 * q, y0 + 0.0195 + q * 0.0385, -0.03), (0.28, 0.0375, 0.22), lambda k, a, b, key=key: pg.uv(key, a, b if k in ("py", "ny") else 0.3 * b), bevel=0.009)
for q in range(3):
    s.box((0.54, y0 + 0.026 + q * 0.052, -0.05), (0.32, 0.05, 0.24), lambda k, a, b: pg.uv("bento", a, b), bevel=0.004)
s.box((0.46, y0 + 0.0785, -0.05), (0.08, 0.158, 0.2465), lambda k, a, b: pg.uv("band", a, b))
for bx in (0.188, 0.548):
    s.turned([(0.11, 0.0), (0.15, 0.02), (0.17, 0.045), (0.175, 0.052), (0.168, 0.05), (0.145, 0.028), (0.105, 0.008)], 18, lambda a, i, t: pg.uv("weave", (a * 6) % 1 if (a * 6) % 1 else (0.0 if (a * 18) % 3 == 0 else 1.0), t), at=(bx, sh + 0.0005, -0.045), hard=(3,))
    s.cap([(bx + 0.105 * math.sin(2 * math.pi * k / 18), sh + 0.0085, -0.045 + 0.105 * math.cos(2 * math.pi * k / 18)) for k in range(18)], lambda p, bx=bx: pg.uv("weave", 0.5 + (p[0] - bx) / 0.22, 0.5 + (p[2] + 0.045) / 0.22), nor=(0, 1, 0))
dry = s.make("CareDry", MATS)
parts.append(dry)
# (the plate on the cold door: over its pull, toward its free edge)
s = Shape()
s.box((-0.50, 0.196, 0.0195), (0.15, 0.06, 0.0032), lambda k, a, b: pg.uv("cold", a, b) if k == "pz" else pg.uv("navy", 0.5, 0.5))
plate = s.make("CarePlate", MATS)
parts.append(plate)

# ---- the wrapping cloth: laid out on the board, cornerwise; and tied, its two ears up
s = Shape()
n = 5
SP = 0.21


def sp(i, j):
    a, b = (i / (n - 1) - 0.5) * 2 * SP, (j / (n - 1) - 0.5) * 2 * SP
    e = max(abs(i / (n - 1) - 0.5), abs(j / (n - 1) - 0.5)) * 2
    return ((a - b) * 0.7071, 0.0012 + 0.006 * (e > 0.9) * (0.5 + 0.5 * math.sin(i * 2.4 + j * 1.7)), (a + b) * 0.7071)


for i in range(n - 1):
    for j in range(n - 1):
        q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
        s.face([sp(*t) for t in q], [pg.uv("kara", t[0] / (n - 1), t[1] / (n - 1)) for t in q])
spread = s.make("CareSpread", MATS)
parts.append(spread)
s = Shape()
fold = lambda a: abs(((a * 4) % 2) - 1)  # noqa: E731
s.turned([(0.05, 0.0), (0.105, 0.01), (0.139, 0.045), (0.137, 0.082), (0.108, 0.122), (0.058, 0.146), (0.024, 0.155), (0.02, 0.166)], 14, lambda a, i, t: pg.uv("kara", 0.04 + 0.6 * abs(((a * 14 / 7) % 2) - 1), 0.04 + 0.62 * t), hard=())
for sx in (-1, 1):
    s.tube([(sx * 0.004, 0.158, 0.0), (sx * 0.03, 0.174, 0.004), (sx * 0.062, 0.181, 0.01), (sx * 0.092, 0.166, 0.018), (sx * 0.104, 0.148, 0.022)], [0.012, 0.017, 0.024, 0.017, 0.004], 6, lambda a, b: pg.uv("kara", 0.05 + 0.3 * a, 0.7 + 0.25 * b))
s.box((0, 0.163, 0), (0.036, 0.024, 0.03), lambda k, a, b: pg.uv("kara", 0.1 + 0.08 * a, 0.1 + 0.08 * b), bevel=0.006)
bundle = s.make("CareBundle", MATS)
parts.append(bundle)

# ---- the cap on the bowl of beaten egg by the stove: lying on the chopsticks laid across it, its band in two halves, open either side where they come out
s = Shape()
RO, RI, UN, TK, DEEP = 0.0755, 0.0705, 0.0685, 0.0075, 0.0245
gap, SG_N = math.asin(0.0150 / RO), 9
outline = []
for a0, a1 in ((-math.pi / 2 + gap, math.pi / 2 - gap), (math.pi / 2 + gap, 1.5 * math.pi - gap)):
    far = 0.5 if a0 > 0 else 0.0
    s.turned([(RO, UN - DEEP), (RO, UN + TK)], SG_N, lambda a, i, t, far=far: pg.uv("eggband", far + 0.5 * a, t), a0=a0, a1=a1)
    s.turned([(RI, UN), (RI, UN - DEEP)], SG_N, lambda a, i, t: pg.uv("eggin", a, 1 - t), a0=a0, a1=a1, inside=True)
    s.turned([(RI, UN - DEEP), (RO, UN - DEEP)], SG_N, lambda a, i, t: pg.uv("eggin", a, 0.5), a0=a0, a1=a1)
    for a, sg in ((a0, -1), (a1, 1)):
        q = [(r * math.sin(a), y, r * math.cos(a)) for r, y in ((RO, UN - DEEP), (RI, UN - DEEP), (RI, UN), (RO, UN))]
        s.face(q if sg > 0 else q[::-1], [pg.uv("eggband", 0.02, t) for t in (0.1, 0.3, 0.3, 0.1)])
    # (over the opening, the top's own edge)
    s.turned([(RO, UN), (RO, UN + TK)], 1, lambda a, i, t: pg.uv("eggband", 0.48 + 0.04 * a, 0.7 + 0.3 * t), a0=a1, a1=a1 + 2 * gap)
    outline += [(RO * math.sin(a0 + (a1 - a0) * k / SG_N), UN + TK, RO * math.cos(a0 + (a1 - a0) * k / SG_N)) for k in range(SG_N + 1)]
s.cap(outline, lambda p: pg.uv("eggtop", 0.5 + 0.49 * p[0] / RO, 0.5 - 0.49 * p[2] / RO), nor=(0, 1, 0))
egg = s.make("CareEggLid", MATS)
parts.append(egg)

AT = {"CareEggLid": (0, 0, 0), "CareCase": (CASE["x"], 0, CASE["z"]), "CareLeaves": (CASE["x"], 0, CASE["z"]), "CareCaseLid": (CASE["x"] + HINGE[0], HINGE[1], CASE["z"]), "CareTop": (TOP["x"], 0, TOP["z"]),
      "CareTopLid": (TOP["x"], TOP["h"], TOP["z"]), "CareTray": (TRAY["x"], 0, TRAY["z"]), "CareStand": (*[STAND[0], 0, STAND[1]],), "CareCrock": (CROCK[0], 0, CROCK[1]),
      "CareRail": (0.107, 0.182, -0.332), "CareCloth": (0.107, 0.182, -0.332), "CarePad": (0.1, 0.0, 0.3), "CareNoriLid": (NORI[0], 0.0552, NORI[1]),
      "CareCold": (0, -H, 0), "CareDry": (0, -H, 0), "CarePlate": (DOOR[0], -H + 0.622 - 0.111, DOOR[1]), "CareSpread": (0.47, 0.035, 0.2), "CareBundle": (0.47, 0.035, 0.2)}
for o in parts:
    o.location = P(*AT[o.name])
print("CARE_TRIS", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}, "all", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons))
print("CELLS", [[round(float(t), 4) for t in c] for c in CELLS], "KNOB", [round(float(t), 4) for t in lp(KN, -0.017, 0)], "LID", round(float(LL), 4), "GRIPS", round(w2 + 0.006, 4))
root = bpy.data.objects.new("PrepCare", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
if PREVIEW:
    import subprocess  # noqa: F401
    glb = os.environ.get("PREP_GLB")
    extra = []
    if glb:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=glb)
        extra = [o for o in bpy.data.objects if o not in before]
        for o in extra:
            if o.parent is None:
                o.location.z -= H
    food = os.environ.get("FOOD_GLB")
    if food:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=food)
        got = [o for o in bpy.data.objects if o not in before]
        extra += got
        for o in got:
            o.hide_render = o.name not in ("PrepFoods", "PrepBall")
        ball, foods = bpy.data.objects["PrepBall"], bpy.data.objects["PrepFoods"]
        foods.parent, ball.parent = None, None
        foods.location = P(TOP["x"], 0, TOP["z"]) if os.environ.get("OWN") else P(0, -H, 0)
        ball.hide_render = True
        from mathutils import Euler
        for z, t in ((0.01, -0.07), (0.16, 0.05), (0.31, -0.03)):
            o = ball.copy()
            bpy.context.collection.objects.link(o)
            o.hide_render = False
            o.rotation_mode = "QUATERNION"
            # (stood up as the game stands it: about x a quarter round, then turned)
            o.rotation_quaternion = (Euler((0, 0, t)).to_quaternion() @ Euler((math.pi / 2, 0, 0)).to_quaternion())
            o.location = P(CASE["x"], 0.116, z)
            extra.append(o)
    slab = bpy.data.objects.new("slab", bpy.data.meshes.new("slab"))
    bpy.context.collection.objects.link(slab)
    slab.data.from_pydata([P(*q) for q in ((-0.4, -0.001, 0.5), (1.455, -0.001, 0.5), (1.455, -0.001, -0.5), (-0.4, -0.001, -0.5))], [], [(0, 1, 2, 3)])
    sm = bpy.data.materials.new("slab")
    sm.use_nodes = True
    sm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.3, 0.27, 0.25, 1)
    slab.data.materials.append(sm)
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3.0
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.3, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.72, 0.68, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    sc = bpy.context.scene
    sc.world = world
    sc.view_settings.view_transform = "Standard"
    for e_ in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = e_
            break
        except TypeError:
            continue
    sc.render.resolution_x, sc.render.resolution_y = 900, 680
    for o in (spread, bundle, padc, egg):
        o.hide_render = True
    # (the owner's way of looking at it; near; and with the cold door open, the box and the bundle by)
    shots = [((2.1, 1.5, 1.65), (0.72, 0.02, 0.0), 50), ((1.25, 0.62, 1.05), (0.86, 0.08, 0.08), 45), ((0.35, 0.75, 0.75), (0.5, 0.0, -0.15), 40), ((1.0, 0.1, 2.0), (0.85, -0.5, 0.1), 40), ((0.9, 0.55, 1.1), (0.75, 0.05, 0.15), 40)]
    for k, (at_, to_, lens) in enumerate(shots):
        if k == 4:
            for o in (spread, bundle, padc):
                o.hide_render = False
            bundle.location = P(0.47, 0.04, 0.2)
            spread.location = P(1.15, 0.03, 0.2)
            lid.rotation_euler = (0, math.radians(251.6), 0)
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        bpy.context.collection.objects.link(cam)
        cam.data.lens = lens
        cam.location = P(*at_)
        cam.rotation_euler = (P(*to_) - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = cam
        sc.render.filepath = PREVIEW.replace(".png", f"{k}.png")
        bpy.ops.render.render(write_still=True)
    lid.rotation_euler = (0, 0, 0)
    for o in parts:
        o.location = P(*AT[o.name])
        o.hide_render = False
    for o in extra + [slab]:
        bpy.data.objects.remove(o)
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "prepCare.glb"), os.path.join(PROJECT, "blender", "prepcare.blend"))
print("CARE_DONE")
