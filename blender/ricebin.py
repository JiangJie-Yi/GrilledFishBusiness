"""The rice bin (米びつ) beside the sacks (item 1952, the owner's 「把原本的保溫桶改成白米桶，旁邊除了有米袋也有米桶，米袋都倒進去保存，烹飪時會挖米桶的米」):
riceBin.glb. A cooper's tub of red cedar: twenty-four staves, each its own grain and shade, a groove between them; three hammered copper hoops,
riveted; 米 burnt into its front in a ring, the shop's name under it; beside that a tall window framed in brass, marked off in 升, the rice
behind it as high as there's rice in the bin; a lid that fits down inside the rim, its three boards held by two battens, a bar across them to
lift it by; a one-合 measure of steel on a long handle, hung on a brass hook, and a 五合 box measure (枡) of white wood on a cord.

Its nodes, the game's frame (y up, the front +z), its foot's middle the origin:
- RiceBinBody: the tub and all that's fixed to it, the box measure too.
- RiceBinLid: the lid, its origin the middle of the rim's plane.
- RiceBinCup: the measure, its origin the hole at its handle's end; the handle down its -y, the bowl at its foot, its mouth to +z.
- RiceBinRice: the rice's top, a hollow where it's scooped, its origin at the middle, as wide as the bin is at the rim.
- RiceBinWindow: the strip of rice seen in the window, full, its origin at its foot.

Run:
    node scripts/rice-art.mjs
    blender -b --factory-startup --python blender/ricebin.py -- <project path> [preview.png]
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
seed(1952)

# ---- the measures of it (metres): the game's guestbar/riceBin.tsx goes by the same
H, R0, R1, T = 0.47, 0.205, 0.225, 0.02          # its height, its radius at the foot and the rim, its wall
N = 24                                            # the staves
FLOOR = 0.035
# how far round from the front each is (+ to its right): the mark and the window to the front, the box measure round its right, the steel one round
# its left, by the right hand of whoever's scooping behind it (guestbar/riceBin.tsx); the lid, off, leans round its right further back
MARK, WINDOW, CUP, MASU = (math.radians(a) for a in (-17, 23, -86, 62))
WIN = {"y0": 0.105, "y1": 0.365, "w": 0.076, "gw": 0.042, "gh": 0.226}    # the window's frame up the wall; its glass
LID_R, LID_T = 0.238, 0.024


def rad(y):
    return R0 + (R1 - R0) * y / H


# ---- the pictures
RED, PALE, LINE = (0.70, 0.43, 0.25), (0.86, 0.64, 0.41), (0.40, 0.20, 0.10)
wood = Page(1024, 1024, PALE)
rngs = np.random.default_rng(24)


def staves(w, h, n, k0):
    """`n` staves side by side, each its own cut of the wood: its shade, its grain; darker to its edges and down at its foot"""
    out = np.zeros((h, w, 3), np.float32)
    for i in range(n):
        x0, x1 = round(i * w / n), round((i + 1) * w / n)
        red = rngs.uniform(0, 1)
        a, b = np.array(PALE), np.array(RED)
        light = a * (1 - red * 0.55) + b * red * 0.55
        dark = a * (0.55 - red * 0.4) + b * (0.45 + red * 0.4)
        g = grain_wood(h, x1 - x0, light, dark, LINE, close=rngs.uniform(4.5, 8.0))
        e = np.abs((np.arange(x1 - x0) + 0.5) / (x1 - x0) - 0.5) * 2
        g = g * (1 - 0.24 * smooth(0.78, 1.0, e))[None, :, None] * rngs.uniform(0.94, 1.05)
        out[:, x0:x1] = g
    v = (np.arange(h) + 0.5) / h
    # (the shade under each hoop and over the foot, a little darker where hands and the floor touch it)
    sh = np.ones(h)
    for y0, y1 in HOOPS:
        sh *= 1 - 0.3 * np.exp(-np.maximum(0, (y0 / H - v)) / 0.02) * (v < y0 / H) - 0.16 * np.exp(-np.maximum(0, (v - y1 / H)) / 0.014) * (v > y1 / H)
    sh *= 1 - 0.3 * np.exp(-v / 0.05)
    sh *= 1 - 0.1 * np.exp(-(1 - v) / 0.03)
    out *= sh[:, None, None]
    return np.clip(out, 0, 1)


HOOPS = [(0.045, 0.083), (0.384, 0.406), (0.422, 0.444)]
front = staves(512, 512, 8, 0)
# (米 in its ring and the shop's name, burnt in: a dark brown, a scorched halo round it, the grain still in it)
mk = art("bin-mark")
mw, mh = int(0.142 / (rad(0.24) * math.radians(120)) * 512), int(0.142 * 320 / 256 / H * 512)
cx, cy = int((MARK / math.radians(120) + 0.5) * 512), int(0.232 / H * 512)
a = np.zeros((512, 512), np.float32)
s_ = sized(mk[..., 3:], mw, mh)[..., 0]
a[cy - mh // 2:cy - mh // 2 + mh, cx - mw // 2:cx - mw // 2 + mw] = s_
halo = a.copy()
for _ in range(10):
    halo = (halo + np.roll(halo, 1, 0) + np.roll(halo, -1, 0) + np.roll(halo, 1, 1) + np.roll(halo, -1, 1)) / 5
front = mix(front, front * np.array((0.62, 0.5, 0.4), np.float32), np.clip(halo * 1.5 - a, 0, 1) * 0.55)
burn = 0.86 + 0.14 * noise(512, 512, 20, 20)
front = mix(front, np.array((0.17, 0.085, 0.045), np.float32) * (0.85 + 0.5 * noise(512, 512, 60, 8))[..., None], a * burn)
wood.put("front", 0, 0, np.clip(front, 0, 1))
wood.put("wall", 516, 0, staves(504, 512, 8, 8))
# (the lid's top: three boards, their grain across the battens; the shade beside the battens; a paler ring where the hands never wipe)
LP = 440
lid_ = np.zeros((LP, LP, 3), np.float32)
for i in range(3):
    y0, y1 = round(i * LP / 3), round((i + 1) * LP / 3)
    k = (0.18, 0.55, 0.3)[i]
    g = grain_wood(y1 - y0, LP, np.array(PALE) * (1 - k * 0.5) + np.array(RED) * k * 0.5, np.array(PALE) * (0.5 - k * 0.3) + np.array(RED) * (0.5 + k * 0.3), LINE, up=False, close=9.0)
    e = np.abs((np.arange(y1 - y0) + 0.5) / (y1 - y0) - 0.5) * 2
    lid_[y0:y1] = g * (1 - 0.62 * smooth(0.965, 1.0, e))[:, None, None]
lu = np.tile((np.arange(LP) + 0.5) / LP, (LP, 1)) * 2 - 1
lv = lu.T
for sx in (-1, 1):
    d = np.abs(lu - sx * 0.46) - 0.075
    lid_ *= (1 - 0.3 * np.exp(-np.maximum(d, 0) / 0.03) * (np.abs(lv) < 0.8))[..., None]
rr = np.sqrt(lu ** 2 + lv ** 2)
lid_ *= (1 - 0.18 * smooth(0.88, 1.0, rr))[..., None]
wood.put("lid", 0, 520, np.clip(lid_, 0, 1))
# (the lid's edge and the rim: end grain, close dark dots in rings; the inside: the same wood in shade; the battens; the box measure)
eu, ev = np.tile(np.arange(560) / 560, (48, 1)), np.tile((np.arange(48) / 48)[:, None], (1, 560))
rng_ = 0.5 + 0.5 * np.sin(((ev * 3.2 + ((eu * 8) % 1.0 - 0.5) ** 2 * 2.6 + np.floor(eu * 8) * 0.37)) * 2 * math.pi)
endg = mix(np.array((0.80, 0.58, 0.37), np.float32), np.array((0.60, 0.37, 0.21), np.float32), smooth(0.35, 1.0, rng_) * 0.8)
endg *= (0.94 + 0.1 * noise(48, 560, 60, 30, 2))[..., None]
endg *= (1 - 0.4 * smooth(0.93, 1.0, np.abs(((eu * 8) % 1.0) - 0.5) * 2))[..., None]
wood.put("end", 452, 520, np.clip(endg, 0, 1))
inn = staves(272, 180, 6, 30) * 0.62
inn *= (0.6 + 0.4 * ((np.arange(180) + 0.5) / 180))[:, None, None]
wood.put("inside", 452, 580, np.clip(inn, 0, 1))
bat = grain_wood(60, 560, (0.70, 0.45, 0.27), (0.56, 0.32, 0.18), (0.3, 0.15, 0.08), up=False, close=5)
wood.put("batten", 452, 770, bat)
edge = grain_wood(40, 330, np.array(PALE) * 0.96, np.array(PALE) * 0.6 + np.array(RED) * 0.4, LINE, up=False, close=2.4)
wood.put("edge", 640, 900, edge)
# (white hinoki, its corners' fingers, 五合 burnt into its front)
def box_side(name, x, y, mark=False):
    w, h = 176, 112
    g = grain_wood(h, w, (0.93, 0.83, 0.64), (0.86, 0.72, 0.5), (0.7, 0.52, 0.32), up=False, close=7)
    u, v = np.tile((np.arange(w) + 0.5) / w, (h, 1)), np.tile(((np.arange(h) + 0.5) / h)[:, None], (1, w))
    ed = np.minimum(u, 1 - u)
    fing = (ed < 0.085) & ((np.floor(v * 5) % 2 == 0) != (u > 0.5))
    g = mix(g, np.array((0.72, 0.54, 0.34), np.float32), fing.astype(np.float32) * 0.75)
    g = mix(g, np.array((0.45, 0.3, 0.17), np.float32), ((np.abs(ed - 0.085) < 0.006) | ((ed < 0.085) & (np.abs((v * 5) % 1.0 - 0.5) > 0.47))).astype(np.float32) * 0.6)
    g *= (1 - 0.16 * np.exp(-v / 0.05))[..., None]
    if mark:
        m_ = art("masu-mark").copy()
        m_[..., :3] = (0.2, 0.1, 0.05)
        lay(g, m_, 44, 24, 88, 66, 0.9)
    wood.put(name, x, y, np.clip(g, 0, 1))


box_side("masu", 730, 580)
wood.put("masuIn", 912, 580, grain_wood(112, 108, (0.80, 0.68, 0.49), (0.72, 0.57, 0.38), (0.55, 0.4, 0.25), up=False, close=5) * 0.86)
box_side("masuFront", 452, 838, True)
cord = np.ones((24, 200, 3), np.float32) * np.array((0.72, 0.56, 0.34), np.float32)
cord *= (0.72 + 0.28 * np.abs(np.sin((np.arange(200)[None, :] / 6.0 + np.arange(24)[:, None] / 7.0))))[..., None]
wood.put("cord", 640, 838, cord)
wood.put("dark", 640, 870, np.ones((20, 60, 3), np.float32) * np.array((0.11, 0.07, 0.045), np.float32))

# ---- the metals' picture: hammered copper, brass (the frame with its marks), steel
metal = Page(512, 512, (0.5, 0.4, 0.3))


def hammered(h, w, base, k=0.22, cells=9.0):
    """struck metal: shallow dents side by side, each a facet a little lighter or darker"""
    g = np.random.default_rng(77)
    pts = np.stack([g.random(int(cells * cells * w / h)) * w, g.random(int(cells * cells * w / h)) * h], -1)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    best, who, second = np.full((h, w), 1e9, np.float32), np.zeros((h, w), int), np.full((h, w), 1e9, np.float32)
    for i, (px, py) in enumerate(pts):
        d = np.minimum(np.abs(xx - px), w - np.abs(xx - px)) ** 2 + (yy - py) ** 2
        m = d < best
        second = np.where(m, best, np.minimum(second, d))
        who = np.where(m, i, who)
        best = np.minimum(best, d)
    sh = g.random(len(pts))[who]
    # (each dent brightest to one side of its middle, falling off to its rim: no lines round them)
    dome = np.clip(1 - best / (second + 1e-3), 0, 1)
    return np.clip(np.asarray(base, np.float32) * ((1 - k / 2 + k * sh) * (0.94 + 0.09 * dome))[..., None], 0, 1)


cop = hammered(56, 508, (0.97, 0.60, 0.37), 0.2, 6.0)
cv = np.abs((np.arange(56) + 0.5) / 56 - 0.5) * 2
cop = mix(cop, np.array((0.50, 0.27, 0.16), np.float32), np.tile((smooth(0.8, 1.0, cv) * 0.45)[:, None], (1, 508)))
metal.put("copper", 2, 2, cop)
metal.put("rivet", 2, 64, np.ones((12, 12, 3), np.float32) * np.array((0.92, 0.6, 0.38), np.float32))
steel = np.ones((60, 240, 3), np.float32) * np.array((0.80, 0.815, 0.83), np.float32)
steel *= (0.93 + 0.09 * noise(60, 240, 4, 90, 2))[..., None]
metal.put("steel", 20, 64, np.clip(steel, 0, 1))
sin = steel[:, :200] * (0.62 + 0.3 * ((np.arange(60) + 0.5) / 60))[:, None, None]
metal.put("steelIn", 266, 64, np.clip(sin, 0, 1))
metal.put("brass", 470, 64, np.clip(np.ones((60, 36, 3), np.float32) * np.array((0.80, 0.60, 0.27), np.float32), 0, 1))
# (the frame, seen straight on: brushed brass, darker to its edges, a screw at each corner, a short line every five 合 and a long one with its
# figure every 升, up its right side)
FW, FH = 112, 372
fr = np.ones((FH, FW, 3), np.float32) * np.array((0.84, 0.645, 0.30), np.float32)
fr *= (0.9 + 0.14 * noise(FH, FW, 3, 120, 2))[..., None]
fu, fv = np.tile((np.arange(FW) + 0.5) / FW, (FH, 1)), np.tile(((np.arange(FH) + 0.5) / FH)[:, None], (1, FW))
ex = np.minimum(np.minimum(fu, 1 - fu) * WIN["w"], np.minimum(fv, 1 - fv) * (WIN["y1"] - WIN["y0"]))
fr *= (0.72 + 0.28 * smooth(0.0, 0.005, ex))[..., None]
fh = WIN["y1"] - WIN["y0"]
for sx in (0.1, 0.9):
    for sy in (0.03, 0.97):
        dx, dy = (fu - sx) * WIN["w"], (fv - sy) * fh
        d = np.sqrt(dx ** 2 + dy ** 2)
        fr = mix(fr, np.array((0.95, 0.78, 0.44), np.float32), (d < 0.0036).astype(np.float32))
        fr = mix(fr, np.array((0.33, 0.21, 0.08), np.float32), ((np.abs(d - 0.0038) < 0.0007) | ((d < 0.0034) & (np.abs(dx + dy * 0.6) < 0.0007))).astype(np.float32))
BIN_MOST, GO_A_PORTION = 80, 0.55      # (game/kitchen/riceBin.ts's: what it holds, in portions; 合 to a portion)
ink_ = np.array((0.16, 0.09, 0.04), np.float32)
g0, g1 = 0.5 - WIN["gh"] / fh / 2, 0.5 + WIN["gh"] / fh / 2
right = 0.5 + WIN["gw"] / WIN["w"] / 2
for go in range(0, 45, 5):
    at = g0 + (g1 - g0) * go / GO_A_PORTION / BIN_MOST
    if at > g1:
        break
    long = go % 10 == 0
    m = (np.abs(fv - at) * fh < 0.0008) & (fu > right + 0.012) & (fu < right + (0.105 if long else 0.06))
    fr = mix(fr, ink_, m.astype(np.float32))
metal.put("frame", 2, 132, np.clip(fr, 0, 1))

# ---- what it's made of
rice_tex = image("bin_rice", rice_grains(512, 6400, 0.0215, 0.0082))
W_ = pbr("RiceBinWood", (1, 1, 1), tex=image("bin_wood", wood.a), rough=0.6)
M_ = pbr("RiceBinMetal", (1, 1, 1), tex=image("bin_metal", metal.a), rough=0.35, metal=0.8)
G_ = pbr("RiceBinGrain", (1, 1, 1), tex=rice_tex, rough=0.8)
parts = []

# ---- the tub
b = Shape()
half, gr, deep = math.pi / N, math.radians(1.15), 0.0045
front_n = 8                                        # (the front's staves, on their own part of the picture: the mark's over them)


def around(a, r, y):
    return (r * math.sin(a), y, r * math.cos(a))


def wall_uv(a, y):
    d = (a + math.pi) % (2 * math.pi) - math.pi
    if abs(d) <= half * front_n + 1e-6:
        return wood.uv("front", d / (2 * half * front_n) + 0.5, y / H)
    k = (d % (2 * half * 8)) / (2 * half * 8)
    return wood.uv("wall", k, y / H)


for j in range(N):
    c = (j + 0.5) * 2 * half                        # (a groove at the very front's middle: the staves' picture starts at one)
    d = (c + math.pi) % (2 * math.pi) - math.pi
    inside_front = abs(d) < half * front_n
    A = [c - half, c - half + gr, c + half - gr, c + half]

    def uvs(a, y, c=c, inside_front=inside_front):
        # (each stave's own place, so its last groove isn't taken for the next stave's)
        d0 = (c + math.pi) % (2 * math.pi) - math.pi
        off = np.clip((a - c) / half, -0.985, 0.985) * half
        return wall_uv(d0 + off, y)
    rr_ = [-deep, 0.0, 0.0, -deep]
    for i in range(3):
        lo = [around(A[i], rad(0) + rr_[i], 0), around(A[i + 1], rad(0) + rr_[i + 1], 0)]
        hi = [around(A[i], rad(H) + rr_[i], H - 0.004), around(A[i + 1], rad(H) + rr_[i + 1], H - 0.004)]
        tilt = (R1 - R0) / H
        nn = [(math.sin(a_), -tilt, math.cos(a_)) for a_ in (A[i], A[i + 1])]
        b.face([lo[0], lo[1], hi[1], hi[0]], [uvs(A[i], 0), uvs(A[i + 1], 0), uvs(A[i + 1], H), uvs(A[i], H)],
               [nn[0], nn[1], nn[1], nn[0]] if i == 1 else None)
    # (the rim: eased at its outer edge, its end grain, then the inside down to the floor)
    e0, e1 = (j % 8) / 8, (j % 8 + 1) / 8
    b.face([around(A[1], R1, H - 0.004), around(A[2], R1, H - 0.004), around(A[2], R1 - 0.004, H), around(A[1], R1 - 0.004, H)],
           [wood.uv("end", e0, 0.7), wood.uv("end", e1, 0.7), wood.uv("end", e1, 1), wood.uv("end", e0, 1)])
    b.face([around(A[0], R1 - deep, H - 0.004), around(A[1], R1, H - 0.004), around(A[1], R1 - 0.004, H)],
           [wood.uv("inside", (j % 6 + 0.04) / 6, 0.75)] * 3)
    b.face([around(A[2], R1, H - 0.004), around(A[3], R1 - deep, H - 0.004), around(A[2], R1 - 0.004, H)], [wood.uv("inside", (j % 6 + 0.04) / 6, 0.75)] * 3)
    ri = R1 - T
    b.face([around(A[1], R1 - 0.004, H), around(A[2], R1 - 0.004, H), around(A[3], ri, H), around(A[0], ri, H)],
           [wood.uv("end", e0 + 0.01, 0.62), wood.uv("end", e1 - 0.01, 0.62), wood.uv("end", e1, 0), wood.uv("end", e0, 0)])
    b.face([around(A[0], R1 - deep, H - 0.004), around(A[1], R1 - 0.004, H), around(A[0], ri, H)],
           [wood.uv("inside", (j % 6 + 0.04) / 6, 0.75)] * 3)
    b.face([around(A[2], R1 - 0.004, H), around(A[3], R1 - deep, H - 0.004), around(A[3], ri, H)], [wood.uv("inside", (j % 6 + 0.04) / 6, 0.75)] * 3)
    fi = rad(FLOOR) - T
    b.face([around(A[3], fi, FLOOR), around(A[0], fi, FLOOR), around(A[0], ri, H), around(A[3], ri, H)],
           [wood.uv("inside", (j % 6 + 1) / 6, 0), wood.uv("inside", (j % 6) / 6, 0), wood.uv("inside", (j % 6) / 6, 1), wood.uv("inside", (j % 6 + 1) / 6, 1)],
           [(-math.sin(a_), 0, -math.cos(a_)) for a_ in (A[3], A[0], A[0], A[3])])
fi = rad(FLOOR) - T
b.cap([around(2 * math.pi * j / N, fi, FLOOR) for j in range(N)], lambda p: wood.uv("inside", 0.5 + p[0] / fi * 0.48, 0.18 + p[2] / fi * 0.16), nor=(0, 1, 0))
# (the hoops: their outer face, an eased edge above it to the wall; where one laps over itself, a plate and two rivets, round to the left)
for y0, y1 in HOOPS:
    out = 0.0052
    b.turned([(rad(y0) + out - 0.0004, y0), (rad(y1) + out, y1 - 0.003), (rad(y1) + 0.0012, y1)], N,
             lambda a_, i, t: metal.uv("copper", (a_ * 3) % 1.0001 if (a_ * 3) % 1 or a_ == 0 else 1.0, (0.0, 0.93, 1.0)[i]), a0=0, a1=2 * math.pi, mat=1, hard=(1,))
    for rv in (0.0, 0.052):
        an = math.radians(-36) + rv / R1
        r_, y_ = rad((y0 + y1) / 2) + out, (y0 + y1) / 2
        c_ = np.array(around(an, r_ - 0.0006, y_))
        nrm, tan = np.array((math.sin(an), 0, math.cos(an))), np.array((math.cos(an), 0, -math.sin(an)))
        ring_ = [tuple(c_ + 0.0052 * (math.cos(k) * tan + math.sin(k) * np.array((0, 1, 0)))) for k in (2 * math.pi * q / 8 for q in range(8))]
        top_ = [tuple(c_ + nrm * 0.0034 + 0.003 * (math.cos(k) * tan + math.sin(k) * np.array((0, 1, 0)))) for k in (2 * math.pi * q / 8 for q in range(8))]
        for q in range(8):
            b.face([ring_[q], ring_[(q + 1) % 8], top_[(q + 1) % 8], top_[q]], [metal.uv("rivet", 0.5, 0.5)] * 4, mat=1)
        b.cap(top_, lambda p: metal.uv("rivet", 0.5, 0.5), 1)

# (the window: a frame of brass standing off the wall, a dark back to it, set along the wall's own slope)
yc = (WIN["y0"] + WIN["y1"]) / 2
sl = math.atan2(R1 - R0, H)
nw = np.array((math.sin(WINDOW) * math.cos(sl), -math.sin(sl), math.cos(WINDOW) * math.cos(sl)))
tw = np.array((math.cos(WINDOW), 0, -math.sin(WINDOW)))
vw = np.cross(nw, tw)
ow = np.array(around(WINDOW, rad(yc), yc))
wp = lambda x, y, z: tuple(ow + tw * x + vw * y + nw * z)  # noqa: E731
rings = [(WIN["w"] / 2, fh / 2, -0.004), (WIN["w"] / 2, fh / 2, 0.0075), (WIN["w"] / 2 - 0.0035, fh / 2 - 0.0035, 0.0105),
         (WIN["gw"] / 2 + 0.002, WIN["gh"] / 2 + 0.002, 0.0105), (WIN["gw"] / 2, WIN["gh"] / 2, 0.0022)]
for i in range(len(rings) - 1):
    (ax, ay, az), (bx, by, bz) = rings[i], rings[i + 1]
    ca, cb = [(-ax, -ay), (ax, -ay), (ax, ay), (-ax, ay)], [(-bx, -by), (bx, -by), (bx, by), (-bx, by)]
    fu_ = lambda p: metal.uv("frame", 0.5 + p[0] / WIN["w"], 0.5 + p[1] / fh)  # noqa: E731
    for k in range(4):
        q = (k + 1) % 4
        b.face([wp(*ca[k], az), wp(*ca[q], az), wp(*cb[q], bz), wp(*cb[k], bz)], [fu_(ca[k]), fu_(ca[q]), fu_(cb[q]), fu_(cb[k])], mat=1)
b.face([wp(-WIN["gw"] / 2, -WIN["gh"] / 2, 0.0022), wp(WIN["gw"] / 2, -WIN["gh"] / 2, 0.0022), wp(WIN["gw"] / 2, WIN["gh"] / 2, 0.0022), wp(-WIN["gw"] / 2, WIN["gh"] / 2, 0.0022)],
       [wood.uv("dark", 0.5, 0.5)] * 4)


def hook(an, y, out=0.022, up=0.012):
    """a brass hook screwed to the wall: a small round plate, a rod out and up at its end"""
    base = np.array(around(an, rad(y), y))
    nrm = np.array((math.sin(an), 0, math.cos(an)))
    b.tube([base - nrm * 0.003, base + nrm * 0.0035], 0.0075, 8, lambda a_, t: metal.uv("brass", a_, 0.5), 1)
    b.tube([base, base + nrm * out * 0.75, base + nrm * out + np.array((0, 0.003, 0)), base + nrm * (out + 0.001) + np.array((0, up, 0))], 0.0026, 5, lambda a_, t: metal.uv("brass", a_, 0.5), 1)
    return base + nrm * out * 0.72


CUP_Y = 0.366
CUP_AT = hook(CUP, CUP_Y) + np.array((0, 0.0026, 0))
# (the box measure on its cord: against the wall, its mouth up, the cord from either side of it up over the hook)
MY, MS, MD, MT = 0.216, 0.112, 0.076, 0.009       # its foot's height, its side, its depth, its wood
hk = hook(MASU, 0.362)
nrm = np.array((math.sin(MASU), 0, math.cos(MASU)))
mc = np.array(around(MASU, rad(MY + MD) + 0.0022, MY)) + nrm * MS / 2
Tm = turn_y(MASU)
mq = lambda x, y, z: tuple(mc + Tm @ np.array((x, y, z)))  # noqa: E731
h2, i2 = MS / 2, MS / 2 - MT
sides = [((-h2, h2), (h2, h2), "masuFront"), ((h2, h2), (h2, -h2), "masu"), ((h2, -h2), (-h2, -h2), "masu"), ((-h2, -h2), (-h2, h2), "masu")]
for (p, r, pic) in sides:
    k = i2 / h2
    b.face([mq(p[0], 0, p[1]), mq(r[0], 0, r[1]), mq(r[0], MD, r[1]), mq(p[0], MD, p[1])], [wood.uv(pic, *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))])
    b.face([mq(p[0], MD, p[1]), mq(r[0], MD, r[1]), mq(r[0] * k, MD, r[1] * k), mq(p[0] * k, MD, p[1] * k)], [wood.uv("masu", *t) for t in ((0.1, 0.9), (0.9, 0.9), (0.85, 0.8), (0.15, 0.8))])
    b.face([mq(r[0] * k, MT, r[1] * k), mq(p[0] * k, MT, p[1] * k), mq(p[0] * k, MD, p[1] * k), mq(r[0] * k, MD, r[1] * k)], [wood.uv("masuIn", *t) for t in ((0, 0), (1, 0), (1, 1), (0, 1))])
b.face([mq(-i2, MT, i2), mq(i2, MT, i2), mq(i2, MT, -i2), mq(-i2, MT, -i2)], [wood.uv("masuIn", *t) for t in ((0.1, 0), (0.9, 0), (0.9, 0.35), (0.1, 0.35))])
b.face([mq(-h2, 0, -h2), mq(h2, 0, -h2), mq(h2, 0, h2), mq(-h2, 0, h2)], [wood.uv("masu", *t) for t in ((0.1, 0.1), (0.9, 0.1), (0.9, 0.6), (0.1, 0.6))])
for sx in (-1, 1):
    foot, top = np.array(mq(sx * (h2 + 0.0015), MD - 0.014, 0.0)), hk + np.array((0, 0.0045, 0)) + Tm @ np.array((sx * 0.004, 0, 0))
    b.tube([foot, foot * 0.45 + top * 0.55, top], 0.0024, 5, lambda a_, t: wood.uv("cord", t, a_), 0, ends=False)
    k_ = np.array(mq(sx * (h2 + 0.0008), MD - 0.016, 0.0))
    b.tube([k_ + Tm @ np.array((-sx * 0.002, -0.004, 0)), k_ + Tm @ np.array((sx * 0.004, 0.003, 0))], 0.0042, 6, lambda a_, t: wood.uv("cord", 0.2 + t * 0.1, a_), 0)
body = b.make("RiceBinBody", [W_, M_])
parts.append(body)

# ---- the lid: over the rim, a plug down inside it; two battens across its boards and a bar from one to the other
l_ = Shape()
top = lambda p: wood.uv("lid", 0.5 + p[0] / LID_R / 2, 0.5 - p[2] / LID_R / 2)  # noqa: E731
b0 = 0.005
pts = [[(r * math.sin(2 * math.pi * j / N), y, r * math.cos(2 * math.pi * j / N)) for j in range(N)] for r, y in ((LID_R, 0.0), (LID_R, LID_T - b0), (LID_R - b0, LID_T))]
for j in range(N):
    q = (j + 1) % N
    e0, e1 = (j % 8) / 8, (j % 8 + 1) / 8
    an = [2 * math.pi * k / N for k in (j, j + 1)]
    ns = [(math.sin(a_), 0, math.cos(a_)) for a_ in an]
    # (there and back along the strip, so it runs on without a jump)
    g0, g1 = (1 - abs(k_ % 12 / 6 - 1) for k_ in (j, j + 1))
    l_.face([pts[0][j], pts[0][q], pts[1][q], pts[1][j]], [wood.uv("edge", g0, 0.05), wood.uv("edge", g1, 0.05), wood.uv("edge", g1, 0.95), wood.uv("edge", g0, 0.95)], [ns[0], ns[1], ns[1], ns[0]])
    up_ = [(n_x * 0.7071, 0.7071, n_z * 0.7071) for n_x, _, n_z in ns]
    l_.face([pts[1][j], pts[1][q], pts[2][q], pts[2][j]], [top(pts[1][j]), top(pts[1][q]), top(pts[2][q]), top(pts[2][j])], [up_[0], up_[1], up_[1], up_[0]])
    # (its underside round the plug)
    pi_, pj_ = [((R1 - T - 0.004) * math.sin(a_), 0.0, (R1 - T - 0.004) * math.cos(a_)) for a_ in an]
    l_.face([pts[0][q], pts[0][j], pi_, pj_], [wood.uv("end", e1, 0.1), wood.uv("end", e0, 0.1), wood.uv("end", e0, 0.5), wood.uv("end", e1, 0.5)], (0, -1, 0))
    pk, pl = [(p[0] * 0.99, -0.016, p[2] * 0.99) for p in (pi_, pj_)]
    l_.face([pk, pl, pj_, pi_], [wood.uv("inside", 0.2, 0.5), wood.uv("inside", 0.4, 0.5), wood.uv("inside", 0.4, 0.9), wood.uv("inside", 0.2, 0.9)], [ns[0], ns[1], ns[1], ns[0]])
l_.cap(pts[2], top, nor=(0, 1, 0))
RP = (R1 - T - 0.004) * 0.99
l_.cap([(RP * math.sin(-2 * math.pi * j / N), -0.016, RP * math.cos(-2 * math.pi * j / N)) for j in range(N)], lambda p: wood.uv("lid", 0.5 + p[0] / 0.52, 0.5 + p[2] / 0.52), nor=(0, -1, 0))
bt = lambda f, a_, c_: wood.uv("batten", 0.05 + 0.9 * a_, {"py": 0.55 + 0.4 * c_}.get(f, 0.05 + 0.4 * c_))  # noqa: E731
BH = 0.02
for sx in (-1, 1):
    l_.box((sx * 0.106, LID_T + BH / 2 - 0.0005, 0.0), (0.034, BH + 0.001, 0.352), lambda f, a_, c_: bt(f, c_ if f == "py" else a_, a_ if f == "py" else c_), bevel=0.004, skip=("ny",))
l_.box((0.0, LID_T + BH + 0.0105, 0.0), (0.282, 0.021, 0.036), bt, bevel=0.005)
lid = l_.make("RiceBinLid", [W_])
parts.append(lid)
LID_TOP = LID_T + BH + 0.021

# ---- the measure: its handle's hole the origin, hung down from there; the bowl's mouth to +z
c = Shape()
CR, CD, CH = 0.037, 0.058, 0.122                  # the bowl's radius and depth; its middle, down from the hole
st = lambda a_, i, t: metal.uv("steel", (a_ * 2) % 1.0001, 0.05 + 0.9 * t)  # noqa: E731
sti = lambda a_, i, t: metal.uv("steelIn", (a_ * 2) % 1.0001, 0.02 + 0.96 * t)  # noqa: E731
tmp = Shape()
tmp.turned([(CR * 0.9, 0.0), (CR * 0.955, 0.004), (CR, CD - 0.0015), (CR + 0.0022, CD)], 16, st, hard=(1, 2))
tmp.turned([(CR + 0.0022, CD), (CR - 0.0018, CD + 0.0006), (CR * 0.93, 0.0035)], 16, sti, hard=(1,))
tmp.cap([(CR * 0.93 * math.sin(2 * math.pi * j / 16), 0.0035, CR * 0.93 * math.cos(2 * math.pi * j / 16)) for j in range(16)], lambda p: metal.uv("steelIn", 0.5 + p[0] * 8, 0.12), nor=(0, 1, 0))
tmp.cap([(CR * 0.9 * math.sin(-2 * math.pi * j / 16), 0.0, CR * 0.9 * math.cos(-2 * math.pi * j / 16)) for j in range(16)], lambda p: metal.uv("steel", 0.5 + p[0] * 8, 0.3), nor=(0, -1, 0))
# (stood on its foot there; here turned to lie with its mouth out: up becomes toward +z)
for f, uv, nr in zip(tmp.faces, tmp.uvs, tmp.nors):
    T3 = lambda q: (q[0], -q[2] - CH, q[1] + 0.0035)  # noqa: E731
    c.face([T3(tmp.verts[i]) for i in f], uv, [(n_[0], -n_[2], n_[1]) for n_ in nr])
# (its handle: a flat strap from the bowl's lip up to the hole, a ridge down it; an eye at its end)
hx, hz = 0.0068, 0.0015
zl = 0.0035 + CD - 0.004
for (y0, z0), (y1, z1) in zip([(-CH + CR - 0.002, zl - 0.004), (-CH + CR + 0.012, zl - 0.002), (-0.012, 0.001)], [(-CH + CR + 0.012, zl - 0.002), (-0.012, 0.001), (0.007, 0.0)]):
    s4 = lambda y, z: [(-hx, y, z - hz), (hx, y, z - hz), (hx, y, z + hz), (0.0, y, z + hz * 2.2), (-hx, y, z + hz)]  # noqa: E731
    lo, hi = s4(y0, z0), s4(y1, z1)
    for k in range(5):
        q = (k + 1) % 5
        c.face([lo[q], lo[k], hi[k], hi[q]][::-1], [metal.uv("steel", t, 0.5 + 0.1 * k) for t in (0.1, 0.1, 0.9, 0.9)])
c.cap([(-hx, 0.007, -hz), (hx, 0.007, -hz), (hx, 0.007, hz), (-hx, 0.007, hz)][::-1], lambda p: metal.uv("steel", 0.5, 0.5))
dk = [(0.0034 * math.cos(2 * math.pi * k / 8), 0.0034 * math.sin(2 * math.pi * k / 8), hz * 2.2 + 0.0006) for k in range(8)]
c.cap(dk, lambda p: metal.uv("frame", 0.985, 0.5), nor=(0, 0, 1))
cup = c.make("RiceBinCup", [M_])
parts.append(cup)

# ---- the rice: its top, a hollow to its front right where it's scooped, the rest a gentle uneven heap; closed across in a ladder
r_ = Shape()
RI = R1 - T + 0.004
grain_uv = lambda x, z: (x / 0.24 + 0.5, z / 0.24 + 0.5)  # noqa: E731


def top_y(x, z):
    d = math.hypot(x, z) / RI
    y = 0.016 * (1 - d * d) + 0.004 * math.sin(9 * x + 2) * math.cos(11 * z + 1)
    return y - 0.03 * math.exp(-(((x - 0.055) ** 2 + (z - 0.07) ** 2) / 0.066 ** 2)) + 0.012 * math.exp(-(((x + 0.03) ** 2 + (z - 0.01) ** 2) / 0.06 ** 2))


def top_n(x, z):
    e = 1e-3
    n = np.array(((top_y(x - e, z) - top_y(x + e, z)) / 2 / e, 1.0, (top_y(x, z - e) - top_y(x, z + e)) / 2 / e))
    return tuple(n / np.linalg.norm(n))


rs = [1.0, 0.78, 0.56, 0.34, 0.14]
pt = lambda k, j: (rs[k] * RI * math.sin(2 * math.pi * j / N), rs[k] * RI * math.cos(2 * math.pi * j / N))  # noqa: E731
for k in range(len(rs) - 1):
    for j in range(N):
        q = [pt(k, j), pt(k, j + 1), pt(k + 1, j + 1), pt(k + 1, j)]
        r_.face([(x, top_y(x, z), z) for x, z in q], [grain_uv(x, z) for x, z in q], [top_n(x, z) for x, z in q])
r_.cap([(pt(4, j)[0], top_y(*pt(4, j)), pt(4, j)[1]) for j in range(N)], lambda p: grain_uv(p[0], p[2]), nor=(0, 1, 0))
parts.append(r_.make("RiceBinRice", [G_]))
wq = Shape()
foot = np.array(wp(0, -WIN["gh"] / 2, 0.0036))
wq.face([wp(-WIN["gw"] / 2, -WIN["gh"] / 2, 0.0036), wp(WIN["gw"] / 2, -WIN["gh"] / 2, 0.0036), wp(WIN["gw"] / 2, WIN["gh"] / 2, 0.0036), wp(-WIN["gw"] / 2, WIN["gh"] / 2, 0.0036)],
        [(0.1, 0.05), (0.1 + WIN["gw"] / 0.24, 0.05), (0.1 + WIN["gw"] / 0.24, 0.05 + WIN["gh"] / 0.24), (0.1, 0.05 + WIN["gh"] / 0.24)], tuple(nw))
parts.append(wq.make("RiceBinWindow", [G_], tuple(foot)))
lid.location = P(0, H, 0)
cup.location = P(*CUP_AT)
cup.rotation_euler = (0, 0, CUP)
print("BIN_TRIS", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}, "all", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons))
print("CUP_AT", [round(float(x), 4) for x in CUP_AT], "WINDOW_FOOT", [round(float(x), 4) for x in foot], "LID_TOP", LID_TOP)

root = bpy.data.objects.new("RiceBin", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
if PREVIEW:
    parts[3].location = P(0, 0.36, 0)
    shots = [((0.75, 0.95, 1.05), (0, 0.24, 0), 34), ((0.25, 0.42, 0.85), (0.02, 0.24, 0.1), 36)]
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3.2
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.7, 0.25, 0.6)
    world = bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.72, 0.68, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    bpy.context.scene.world = world
    bpy.context.scene.view_settings.view_transform = "Standard"
    for e_ in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            bpy.context.scene.render.engine = e_
            break
        except TypeError:
            continue
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = 760, 760
    for k, (at_, to_, lens) in enumerate(shots + [((0.55, 1.15, 0.85), (0, 0.32, 0), 34)]):
        if k == 2:
            lid.location = P(-0.33, 0.2, -0.05)
            lid.rotation_euler = (0, math.radians(-78), 0)
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        bpy.context.collection.objects.link(cam)
        cam.data.lens = lens
        cam.location = P(*at_)
        cam.rotation_euler = (P(*to_) - cam.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.camera = cam
        bpy.context.scene.render.filepath = PREVIEW.replace(".png", f"{k}.png")
        bpy.ops.render.render(write_still=True)
    parts[3].location = P(0, 0, 0)
    lid.location, lid.rotation_euler = P(0, H, 0), (0, 0, 0)
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "riceBin.glb"), os.path.join(PROJECT, "blender", "ricebin.blend"))
print("BIN_DONE")
