"""The sacks of white rice beside the rice bin (item 1952, the owner's 「米袋模型記得優化一下」; item 2021, his 「米袋要這樣放(圖1)，然後可以通過觸發來打開米袋，米有不同種類可以選購(圖2)使用…也用不同的
包裝袋」): riceSacks.glb. One sack, in the seven dresses of data/rice's kinds: a jute one with black letters as in his picture, a white one printed blue, washi in pink and in black, one the
colour of the lake, a golden one, and ten kilos in plain brown paper; bigger or smaller by what it holds.

It's one tube of cloth, fourteen round, pinched shut to a line at its foot and its mouth, in the shapes it goes through (shape keys, which the game mixes itself: dining/riceSacks.tsx):
- lying on its back, full, its ends sewn flat, a corner standing out at each (the mesh as it is); Over: the same laid over another, hung down round it;
- Shut: stood on its foot, its neck still sewn; Open: its mouth pulled wide; Rolled: its neck turned down outside in a thick roll, as in the picture; Empty: that with nothing in it.
The roll's its own three rows round the mouth (drawn together on it till then), so it has its outside to the outside, and a line round it.

Its nodes, in a frame of its own: y up its length, its print toward +z, the origin its middle (as it lies: z 0 its side seams):
- RiceSack: the cloth. RiceSeam: the thread across its mouth, twelve lengths of it along it, the shapes the cloth's.
- RiceHeap: the rice in it, as it's stood open and full. RiceMasu: the wooden measure stood in the rice.
- RiceFold: the empty one folded up, its origin its middle.
The picture: four by two of 256 by 512, a face to each of the seven, in data/rice's order from the foot of the picture's left; the last the rice (its grains, and 龍之瞳's half as big again),
the thread and the wood. The model has the first one's; the game moves it over to the others'.

Run:
    node scripts/rice-art.mjs
    blender -b --factory-startup --python blender/ricesacks.py -- <project path> [preview.png | icons]

`icons`: the interface's pictures of them (public/food/rice-sacks.webp, ui/art/RiceSackArt.tsx): eight by two of 168 by 224, in data/rice's order: sewn up, and stood open; the eighth the
bin they go in. The model isn't written.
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
ICONS = PREVIEW == "icons"

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(2021)

L, W = 0.62, 0.40            # the cloth, flat: its length from hem to hem, its width
HEM = 0.045                  # (the hem past the seam at either end, of its length)
CW, CH = 256, 512            # a face's place on the picture
FW, FH = 252, 508            # ... and the face itself, a couple of points in from its neighbours
KINDS = ["hino", "kinunose", "kinumusume", "inochi", "mizukagami", "koshi", "kinukyo"]
page = Page(1024, 1024, (0.7, 0.6, 0.45))
bump = np.zeros((1024, 1024), np.float32)


# ---- the grounds, each at twice the size it's seen at: its colours and its height
def grid(h, w):
    return np.tile((np.arange(w) + 0.5) / w, (h, 1)), np.tile(((np.arange(h) + 0.5) / h)[:, None], (1, w))


def soft(a, n):
    for _ in range(n):
        a = (a * 2 + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 6
    return a


def jute(h, w, lo, hi, threads, k):
    """a loose plain weave: thick threads over and under by turns, the dark between them seen, some thicker, a slub here and there"""
    u, v = grid(h, w)
    ty = threads * (h / w) * (W / L) * 1.03
    wob = (noise(h, w, 6, 6) - 0.5) * 0.8
    a, b = u * threads + wob, v * ty + wob * 0.8
    over = (np.floor(a) + np.floor(b)) % 2
    g = np.random.default_rng(k)
    ta, tb = g.uniform(0, 1, int(threads) + 4), g.uniform(0, 1, int(ty) + 4)
    tone = np.where(over > 0, ta[np.floor(a).astype(int).clip(0)], tb[np.floor(b).astype(int).clip(0)])
    fa, fb = np.abs((a % 1) - 0.5) * 2, np.abs((b % 1) - 0.5) * 2
    # (a thread on top: rounded across, dipping under its neighbours at either end; the gap at the corners)
    along, across = np.where(over > 0, fa, fb), np.where(over > 0, fb, fa)
    ht = np.clip(1 - along ** 3.2, 0, 1) * np.clip(1.08 - across ** 2.2 * 0.75, 0, 1)
    c = mix(np.asarray(lo, np.float32), np.asarray(hi, np.float32), np.clip(ht * 0.8 + (tone - 0.5) * 0.42 + (noise(h, w, 5, 7) - 0.5) * 0.5 + (noise(h, w, 14, 20) - 0.5) * 0.3, 0, 1))
    return c.astype(np.float32), ht.astype(np.float32)


def paper(h, w, base, k, ribs=0, fibres=0, fibre=(1, 1, 1), much=0.12, cloudy=0.08):
    """paper: `ribs` faint lines down it (kraft's), `fibres` long ones lying in it (washi's), its colour a little uneven"""
    u, v = grid(h, w)
    c = np.ones((h, w, 3), np.float32) * np.asarray(base, np.float32)
    ht = np.zeros((h, w), np.float32)
    c *= (1 + (noise(h, w, 5, 8) - 0.5) * cloudy * 2)[..., None] * (1 + (noise(h, w, 90, 90, 2) - 0.5) * 0.06)[..., None]
    if ribs:
        r = np.sin(u * ribs * 2 * math.pi)
        c *= (1 + r * 0.022)[..., None]
        ht += r * 0.12
    g = np.random.default_rng(k)
    m = np.zeros((h, w), np.float32)
    for _ in range(fibres):
        x, y, a, ln, bend = g.uniform(0, w), g.uniform(0, h), g.uniform(0, math.pi), g.uniform(24, 90), g.uniform(-0.02, 0.02)
        s = np.arange(int(ln))
        d = a + bend * s
        X, Y = (x + np.cumsum(np.cos(d))).astype(int) % w, (y + np.cumsum(np.sin(d))).astype(int) % h
        m[Y, X] = np.maximum(m[Y, X], g.uniform(0.4, 1.0))
    if fibres:
        m = soft(m, 1)
        c = mix(c, np.asarray(fibre, np.float32), np.clip(m * 1.6, 0, 1) * much)
        ht += m * 0.3
    return np.clip(c, 0, 1).astype(np.float32), ht.astype(np.float32)


def folds(h, w, k, deep, stiff):
    """the cloth drawn into the seam at either end, folds running in from it; creases across the rest: long and soft in cloth, short and sharp in paper (`stiff`). A height, 0 flat"""
    g = np.random.default_rng(k)
    u, v = grid(h, w)
    out = np.zeros((h, w), np.float32)
    for end in (0, 1):
        d = v if end == 0 else 1 - v
        for _ in range(13):
            at, wd, ln, dp, sl = g.uniform(0.03, 0.97), g.uniform(0.010, 0.022), g.uniform(0.05, 0.13), g.uniform(0.4, 0.9), g.uniform(-0.25, 0.25)
            x = u - at - (at - 0.5) * -0.35 * d - sl * d * 0.3
            out -= dp * np.exp(-(x / (wd * (1 + d * 5))) ** 2) * np.exp(-np.maximum(d - HEM, 0) / ln) * smooth(0.0, 0.05, d)
    for _ in range(22 if stiff else 11):
        cx, cy, a, ln, dp = g.uniform(0.05, 0.95), g.uniform(0.08, 0.9), g.uniform(-1.2, 1.2) if stiff else g.uniform(-0.5, 0.5), g.uniform(0.08, 0.24), g.uniform(0.2, 0.55)
        wd = g.uniform(0.005, 0.011) if stiff else g.uniform(0.012, 0.026)
        x, y = (u - cx) * math.cos(a) + (v - cy) * 1.6 * math.sin(a), -(u - cx) * math.sin(a) + (v - cy) * 1.6 * math.cos(a)
        y = y - (0.0 if stiff else 0.35) * x * x
        out -= dp * np.exp(-np.abs(y / wd) ** (1.3 if stiff else 2)) * np.exp(-(x / ln) ** 2)
    return out * deep


def face(i, name, ground, thread, k, deep, stiff, ink=0.97, wear=0.2, grime=(0.8, 0.72, 0.58)):
    """one kind's face on the picture: its print in its cloth, the folds' shade, the stitches of its foot's seam, a little of a kitchen's wear"""
    H, WW = FH * 2, FW * 2
    c, ht = ground
    bare = c.copy()
    fold = folds(H, WW, k + 5, deep, stiff)
    u, v = grid(H, WW)
    pr = sized(art("sack-" + name), WW, H)
    rub = np.clip(smooth(0.62, 0.92, noise(H, WW, 9, 14)) * wear + (0 if stiff else (1 - ht) * 0.34), 0, 1)
    c = mix(c, pr[..., :3] * (1 if stiff else (0.72 + 0.34 * ht)[..., None]), pr[..., 3] * ink * (1 - rub))
    sh = soft(np.clip(-fold, 0, 1.4), 3)
    c *= (1 - 0.23 * np.clip(sh, 0, 1))[..., None]
    lit = np.clip(np.roll(fold, 4, 0) - fold + np.roll(fold, 3, 1) - fold, -1, 1)
    c *= (1 - 0.2 * lit)[..., None]
    # (the hem folded double past the seam; the foot's stitches, long over and short under: the mouth's are the thread that's pulled)
    for end in (0, 1):
        d = v if end == 0 else 1 - v
        c = mix(c, bare * 0.92, smooth(HEM * 0.55, HEM * 0.4, d) * 0.8)
        c *= (1 - 0.34 * np.exp(-((d - HEM) / 0.0042) ** 2))[..., None]
        if end == 0:
            st = (np.abs(d - HEM * 0.86) < 0.0046) & (((u * 22) % 1.0) < 0.64)
            c = mix(c, np.asarray(thread, np.float32), soft(st.astype(np.float32), 1))
            ht = ht + soft(st.astype(np.float32), 1) * 1.4
    e = np.minimum(np.minimum(u, 1 - u) * W, np.minimum(v, 1 - v) * L)
    c *= (1 - 0.14 * smooth(0.028, 0.0, e))[..., None]
    c = mix(c, c * np.array(grime, np.float32), smooth(0.66, 0.88, noise(H, WW, 6, 9)) * 0.16)
    x, y = (i % 4) * CW + 2, (i // 4) * CH + 2
    page.put(name, x, y, np.clip(c.reshape(FH, 2, FW, 2, 3).mean((1, 3)), 0, 1))
    b = (ht * (0.10 if stiff else 0.5) + soft(fold, 2) * 3.2).reshape(FH, 2, FW, 2).mean((1, 3))
    bump[y:y + FH, x:x + FW] = b


H2, W2 = FH * 2, FW * 2
RED, WHITE = (0.75, 0.13, 0.09), (0.96, 0.95, 0.9)
face(0, "hino", jute(H2, W2, (0.36, 0.245, 0.12), (0.78, 0.585, 0.345), 58, 11), WHITE, 11, 1.0, False)
face(1, "kinunose", paper(H2, W2, (0.95, 0.945, 0.92), 23, cloudy=0.03), RED, 23, 0.8, True, wear=0.06, grime=(0.9, 0.87, 0.8))
face(2, "kinumusume", paper(H2, W2, (0.935, 0.84, 0.82), 37, fibres=420, fibre=(1, 0.97, 0.95), much=0.5), RED, 37, 0.8, True, wear=0.1)
face(3, "inochi", paper(H2, W2, (0.155, 0.135, 0.125), 41, fibres=300, fibre=(0.62, 0.5, 0.26), much=0.42), (0.85, 0.7, 0.35), 41, 0.75, True, wear=0.08, grime=(0.9, 0.88, 0.85))
face(4, "mizukagami", paper(H2, W2, (0.80, 0.895, 0.885), 53, fibres=160, fibre=(1, 1, 1), much=0.35, cloudy=0.05), (0.17, 0.5, 0.52), 53, 0.8, True, wear=0.08)
face(5, "koshi", paper(H2, W2, (0.865, 0.655, 0.235), 67, ribs=58, cloudy=0.07), WHITE, 67, 0.85, True, wear=0.1)
face(6, "kinukyo", paper(H2, W2, (0.765, 0.645, 0.47), 79, ribs=72, cloudy=0.1), (0.36, 0.29, 0.6), 79, 1.0, True, wear=0.16)

# ---- the last: the rice in it, raw (the bin's own, blender/ricebin.py: a grain of it as long there), 龍之瞳's half as long again; the thread, a chain of stitches; the measure's wood
SX, SY = 3 * CW, CH
G = 216


def grains(n, rx, ry, k):
    """raw rice in a heap, n by n: grain laid over grain, each a little dome lit from its upper left with its shadow on the ones under it, a chalky heart in some. Its colours and its height"""
    g = np.random.default_rng(k)
    c, ht = np.ones((n, n, 3), np.float32) * np.array((0.66, 0.60, 0.49), np.float32), np.zeros((n, n), np.float32)
    R = int(rx * 1.5) + 4
    yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32)
    count = int(5.2 * n * n / (math.pi * rx * ry))
    for q in range(count):
        cx, cy, a, s, late = g.random() * n, g.random() * n, g.uniform(0, math.pi), g.uniform(0.88, 1.1), q / count
        dx, dy = xx - (cx - int(cx)), yy - (cy - int(cy))

        def d2(ox, oy, k_):
            px, py = (dx - ox) * math.cos(a) + (dy - oy) * math.sin(a), -(dx - ox) * math.sin(a) + (dy - oy) * math.cos(a)
            return (np.abs(px) / (rx * s * k_)) ** 2.3 + (py / (ry * s * k_)) ** 2
        w = np.ix_((int(cy) + np.arange(-R, R + 1)) % n, (int(cx) + np.arange(-R, R + 1)) % n)
        here = c[w] * (1 - smooth(1.0, 0.25, d2(ry * 0.32, -ry * 0.42, 1.22))[..., None] * np.array((0.19, 0.225, 0.30), np.float32))
        d = d2(0, 0, 1)
        dome = np.sqrt(np.clip(1 - d, 0, 1))
        gx, gy = np.gradient(dome * ry, axis=1), np.gradient(dome * ry, axis=0)
        lit = np.clip(0.955 - 0.075 * gx + 0.075 * gy, 0.8, 1.03)
        body = np.array((0.995, 0.982, 0.94), np.float32) * (g.uniform(0.955, 1.0) * (0.93 + 0.07 * late)) * lit[..., None]
        if g.random() < 0.3:
            body = mix(body, (1.0, 0.998, 0.985), smooth(0.55, 0.1, d) * 0.7)
        m = smooth(1.02, 0.86, d)
        c[w] = here * (1 - m[..., None]) + body * m[..., None]
        ht[w] = ht[w] * (1 - m) + (dome * 0.8 + late * 0.3) * m
    return np.clip(c, 0, 1), ht


HEIGHTS = {}
for name, y, k in (("grain", 4, 1.0), ("grainbig", 4 + G + 8, 1.5)):
    c_, h_ = grains(G * 2, 0.036 * k * G * 2, 0.0148 * k * G * 2, 5 + int(k * 4))
    page.put(name, SX + 4, SY + y, c_.reshape(G, 2, G, 2, 3).mean((1, 3)))
    HEIGHTS[name] = h_.reshape(G, 2, G, 2).mean((1, 3))
u, v = grid(12, 248)
chain = np.where(((u * 31) % 1.0 < 0.72) & (np.abs(v - 0.5) < 0.42 - 0.22 * np.abs(((u * 31) % 1.0) - 0.36)), 1.0, 0.0)
page.put("thread", SX + 4, SY + 452, mix(np.asarray((0.42, 0.33, 0.22), np.float32), np.asarray((0.97, 0.95, 0.88), np.float32), chain.astype(np.float32)))
page.put("wood", SX + 4, SY + 470, grain_wood(36, 116, (0.86, 0.69, 0.45), (0.73, 0.53, 0.31), (0.55, 0.37, 0.2), up=False, close=5))
page.put("woodin", SX + 128, SY + 470, np.clip(grain_wood(36, 116, (0.86, 0.69, 0.45), (0.73, 0.53, 0.31), (0.55, 0.37, 0.2), up=False, close=5) * 0.74, 0, 1))
for name, h_ in HEIGHTS.items():
    x, y, w, h = page.at[name]
    bump[y:y + h, x:x + w] = h_ * 1.3
nm = to_normal(bump, 0.55)
nm = nm.reshape(512, 2, 512, 2, 3).mean((1, 3))
SACK = pbr("RiceSackCloth", (1, 1, 1), tex=image("rice_sacks", page.a), nrm=image("rice_sacks_n", nm, data=True), nrm_strength=1.0, rough=0.95)

# ---- the shapes: each where a point of the cloth is: its row up it (its foot 0, its mouth 7), its column round it (between -4 and 3 the front, a side seam at either; on to 10 the back)
N = 14
ROWS = [0.0, HEM, 0.15, 0.36, 0.62, 0.83, 1 - HEM, 1.0]
STAND = 0.21                                       # (stood, how far its middle is off what it stands on)
UP, DOWN = 0.150, 0.050                            # (lying: how far it swells up and down from its side seams)
MOUTH = 7                                          # (the roll's rows go on from it: the mouth's own again, over its top, out at its fattest, its edge turned in under)


def ang(j):
    return 2 * math.pi * (j + 0.5) / N


def lump(i, j, k=0.0):
    """a little of nobody's making: the same for the same point"""
    j = j % N
    return math.sin(i * 12.9 + j * 7.7 + k * 3.1) * 0.62 + math.sin(i * 4.1 + j * 2.3 + k) * 0.38


def swell(v):
    e = max(0.0, min(v, 1 - v) - HEM) / (0.5 - HEM)
    return (1 - (1 - e) ** 2.6) ** 0.62


def crown(v, t):
    """how high the top of one lying there is at a point of it (0..1)"""
    return swell(v) * max(0.0, 1 - abs(t) ** 2.4) ** 0.62


def lying(i, j, over=False):
    v, q = ROWS[min(i, MOUTH)], ang(j) / (math.pi / 2)
    front = q <= 1.000001
    t = q if front else 2 - q                                                        # (-1..1 across it, whichever side)
    s, end = swell(v), 1 if v > 0.5 else -1
    # (full, it's drawn in: narrower across its middle than flat, a little shorter)
    x = (0.190 - 0.018 * s) * t * (1.05 - 0.05 * t * t)
    y = (v - 0.5) * L * 0.94
    c = crown(v, t)
    if s <= 0:
        # (its corners stood out, the hem between them drawn in)
        y += end * (0.013 * abs(t) ** 3 - 0.017 * (1 - t * t))
        z = -(DOWN - 0.008) + (0.0032 if front else -0.0032) * (1 - t ** 4) + 0.0038 * math.sin(t * 7 + v * 9)
    else:
        y *= 1 - 0.06 * (1 - t * t) * abs(v - 0.5)
        z = UP * c * (1 + 0.05 * math.sin(3.1 * t + 7 * v + 0.6)) if front else -DOWN * s * max(0.0, 1 - abs(t) ** 6) ** 0.5
        if front and abs(t) < 0.999:
            z += 0.0035 * lump(i, j)
    if over:
        # (over another: its underside down round that one's top, its sides and ends hung lower)
        if s <= 0:
            z -= 0.012 + 0.012 * abs(t)
            y -= end * 0.006
        elif abs(t) > 0.999:
            z = -0.030
        elif front:
            z -= 0.030 * (1 - c) + 0.004
        else:
            z = -0.016 - 0.052 * (1 - c)
    return (x, y, z)


# (stood: at each row how wide it is, how deep, how high; then the roll's)
STOOD = {
    "Shut": [(0.126, 0.010, 0.006), (0.134, 0.066, 0.003), (0.143, 0.126, 0.022), (0.151, 0.138, 0.130), (0.147, 0.126, 0.270), (0.160, 0.068, 0.388), (0.186, 0.0085, 0.470), (0.190, 0.0032, 0.497)],
    "Open": [(0.126, 0.010, 0.006), (0.134, 0.066, 0.003), (0.143, 0.128, 0.022), (0.150, 0.139, 0.130), (0.144, 0.137, 0.268), (0.139, 0.134, 0.386), (0.147, 0.142, 0.466), (0.153, 0.148, 0.491)],
    "Rolled": [(0.126, 0.010, 0.006), (0.134, 0.066, 0.003), (0.143, 0.129, 0.022), (0.151, 0.141, 0.120), (0.146, 0.138, 0.236), (0.1405, 0.1345, 0.318), (0.1425, 0.1365, 0.357), (0.1500, 0.1440, 0.3695)],
    "Empty": [(0.150, 0.006, 0.010), (0.166, 0.016, 0.006), (0.170, 0.030, 0.030), (0.172, 0.036, 0.120), (0.168, 0.044, 0.236), (0.160, 0.066, 0.318), (0.158, 0.082, 0.357), (0.166, 0.092, 0.3695)],
}
TURNED = {"Rolled": [(0.1660, 0.1600, 0.351), (0.1655, 0.1595, 0.290), (0.1485, 0.1425, 0.270)], "Empty": [(0.180, 0.106, 0.351), (0.178, 0.103, 0.290), (0.166, 0.062, 0.270)]}


def stood(name):
    def f(i, j):
        a, turned = ang(j), i > MOUTH + 1 and name in TURNED
        rx, rz, y = TURNED[name][i - MOUTH - 2] if turned else STOOD[name][min(i, MOUTH)]
        x, z = rx * math.sin(a), rz * math.cos(a)
        # (its foot crumpled where it's stood, its body not quite round; its roll not quite level, its edge the less so)
        if name != "Empty" and i in (2, 3, 4):
            k = 1 + (0.075 if i == 2 else 0.022) * lump(i, j)
            x, z = x * k, z * k
            if i == 2:
                y += 0.006 * lump(3, j, 1) + 0.001
        if name != "Empty" and i < 2 and abs(math.sin(a)) > 0.999:
            # (the two corners of its foot, sewn flat, stand out at either side)
            x, y = x * 1.24, y + 0.009
        if name in TURNED and i >= 5:
            y += 0.0075 * math.sin(2 * a + 0.9)
            if turned:
                k = 1 + (0.022 * lump(8, j, 2) if i < MOUTH + 4 else 0)
                x, z = x * k, z * k
            if i >= MOUTH + 3:
                y += 0.010 * math.sin(3 * a + 0.4) + 0.006 * lump(9, j)
        elif i >= 6:
            y += 0.010 * math.sin(2 * a + 0.9) * (1 if name == "Open" else 0) + 0.006 * math.sin(a + 0.5)
            if name == "Shut":
                z += 0.007 * math.sin(math.sin(a) * 5.2 + 0.8)
        return (x, y - STAND, z)
    return f


SHAPES = {"Over": lambda i, j: lying(i, j, True), "Shut": stood("Shut"), "Open": stood("Open"), "Rolled": stood("Rolled"), "Empty": stood("Empty")}


def smoothed(s):
    """a shape's faces run together where they meet"""
    n = {}
    for f in s.faces:
        p = [np.array(s.verts[i]) for i in f]
        c = np.cross(p[2] - p[0], (p[3] - p[1]) if len(p) > 3 else (p[2] - p[1]))
        for k in f:
            n[k] = n.get(k, 0) + c
    for k, f in enumerate(s.faces):
        s.nors[k] = [tuple(n[i] / (np.linalg.norm(n[i]) or 1)) if np.linalg.norm(n[i]) > 0 else (0, 1, 0) for i in f]


BARE = (0.162, 0.198)                              # (between the letters and the foot's bands: nothing printed there on any of the seven)


def cloth(name, rows, up_of, out, rest=None):
    """some of the tube's rows, front and back: every point by its row and its column, kept apart even where they fall together (the roll's on the mouth till it's turned down); `up_of` where each row
    is on the picture; `out`: which side of it's the outside (the roll's turned over); `rest`: the shape it's made in, if not the lying one (that's then one of its keys, Lying)

    printed on its front: its back's the bare cloth (the strip of the face under its letters, laid up it, there and back from column to column). It's what's seen of its inside, looked down into
    from in front, half of it gone: with the print there too, that'd be read the wrong way round through the cloth"""
    s, ids = Shape(), {}

    def at(i, j):
        k = (i, j % N)
        if k not in ids:
            ids[k] = len(s.verts)
            s.verts.append((SHAPES[rest] if rest else lying)(i, j))
        return ids[k]
    shapes = {**{k: f for k, f in SHAPES.items() if k != rest}, **({"Lying": lying} if rest else {})}
    for j0 in (-4, 3):
        for i in rows[:-1]:
            for j in range(j0, j0 + 7):
                cs = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                cs = cs if out else cs[::-1]
                s.faces.append([at(*c) for c in cs])
                s.uvs.append([page.uv("hino", 0.04 + 0.92 * up_of[c[0]], BARE[(c[1] - j0) % 2]) if out and j0 == 3 else page.uv("hino", (c[1] - j0) / 7, up_of[c[0]]) for c in cs])
                s.nors.append([(0, 0, 1)] * 4)
                s.mats.append(0)
    smoothed(s)
    keys = {k: [None] * len(s.verts) for k in shapes}
    for (i, j), n in ids.items():
        for k, f in shapes.items():
            keys[k][n] = f(i, j if j < 10 else j - N)
    return s, s.make(name, [SACK], keys=keys)


tube_, tube = cloth("RiceSack", list(range(0, 8)), dict(enumerate(ROWS)), True)
roll_, roll = cloth("RiceRoll", [8, 9, 10, 11], {8: 0.972, 9: 0.935, 10: 0.862, 11: 0.845}, False, "Rolled")


def thread():
    """the thread its mouth's sewn with: a chain of stitches along it, a hair off the cloth, its end hung down past one corner"""
    s, n = Shape(), 8
    keys = {k: [] for k in SHAPES}

    def line(f):
        out = [np.array(f(6, -4 + 7 * k / n)) + (0, 0, 0.0045) for k in range(n + 1)]
        c = out[-1]
        return out + [c + (0.014, -0.012, 0.004), c + (0.017, -0.046, 0.007)]
    rest = line(lying)
    for side in (-1, 1):
        for k, p in enumerate(rest):
            s.verts.append(tuple(p + ((0, 0.0052 * side, 0) if k < n else (0.0052 * -side, 0.002 * side, 0))))
    for k in SHAPES:
        ln = line(SHAPES["Over"] if k == "Over" else SHAPES["Shut"])
        for side in (-1, 1):
            keys[k] += [tuple(p + ((0, 0.0052 * side, 0) if q < n else (0.0052 * -side, 0.002 * side, 0))) for q, p in enumerate(ln)]
    m = len(rest)
    for k in range(m - 1):
        s.faces.append([k, k + 1, m + k + 1, m + k])
        s.uvs.append([page.uv("thread", (q / (m - 1)), w) for q, w in ((k, 0), (k + 1, 0), (k + 1, 1), (k, 1))])
        s.nors.append([(0, 0, 1)] * 4)
        s.mats.append(0)
    return s, s.make("RiceSeam", [SACK], keys=keys)


seam_, seam = thread()


def heap():
    """the rice in it, heaped a little over its roll, a dent in it where the measure's stood"""
    s = Shape()
    rings = []
    for r, y in ((0.985, 0.336), (0.62, 0.374), (0.27, 0.389)):
        rings.append([])
        for j in range(N):
            a = ang(j)
            k = 1 + 0.03 * lump(5, j) * (r < 0.9)
            x, z = 0.1390 * r * k * math.sin(a), 0.1330 * r * k * math.cos(a)
            rings[-1].append((x + (0.006 if r < 0.9 else 0), y - STAND + (0.004 * lump(7, j, r) if r < 0.9 else 0.0075 * math.sin(2 * a + 0.9)), z - (0.006 if r < 0.9 else 0)))
    uv = lambda p: page.uv("grain", 0.5 + p[0] / 0.29, 0.5 - p[2] / 0.29)  # noqa: E731
    for A, B in zip(rings, rings[1:]):
        for j in range(N):
            q = [A[j], A[(j + 1) % N], B[(j + 1) % N], B[j]]
            s.face(q, [uv(p) for p in q])
    s.cap(rings[-1], uv)
    smoothed(s)
    return s, s.make("RiceHeap", [SACK])


heap_, rice = heap()


def masu():
    """a wooden measure stood askew in the rice, half down in it: its four sides, inside and out, its rim, its floor"""
    s = Shape()
    a, b, h, w = 0.047, 0.047, 0.062, 0.0075
    T = np.array([[math.cos(0.5), 0, math.sin(0.5)], [0, 1, 0], [-math.sin(0.5), 0, math.cos(0.5)]])
    lean = 0.42
    T = np.array([[math.cos(lean), -math.sin(lean), 0], [math.sin(lean), math.cos(lean), 0], [0, 0, 1]]) @ T
    c = np.array((0.052, 0.392 - STAND, 0.036))

    def q(x, y, z):
        return tuple(c + T @ np.array((x, y, z)))
    wood, inn = (lambda k: page.uv("wood", *k)), (lambda k: page.uv("woodin", *k))
    ring = [(-1, 1), (1, 1), (1, -1), (-1, -1)]
    for k in range(4):
        (x0, z0), (x1, z1) = ring[k], ring[(k + 1) % 4]
        o = [q(x0 * a, -h / 2, z0 * b), q(x1 * a, -h / 2, z1 * b), q(x1 * a, h / 2, z1 * b), q(x0 * a, h / 2, z0 * b)]
        s.face(o, [wood(p) for p in ((0, 0), (1, 0), (1, 0.8), (0, 0.8))])
        i0, i1 = (a - w) / a, (b - w) / b
        s.face([q(x0 * a, h / 2, z0 * b), q(x1 * a, h / 2, z1 * b), q(x1 * a * i0, h / 2, z1 * b * i1), q(x0 * a * i0, h / 2, z0 * b * i1)], [wood(p) for p in ((0, 0.84), (1, 0.84), (1, 1), (0, 1))])
        s.face([q(x1 * a * i0, -h / 2 + w, z1 * b * i1), q(x0 * a * i0, -h / 2 + w, z0 * b * i1), q(x0 * a * i0, h / 2, z0 * b * i1), q(x1 * a * i0, h / 2, z1 * b * i1)], [inn(p) for p in ((0, 0), (1, 0), (1, 1), (0, 1))])
    f = [q(-a + w, -h / 2 + w, b - w), q(a - w, -h / 2 + w, b - w), q(a - w, -h / 2 + w, -b + w), q(-a + w, -h / 2 + w, -b + w)]
    s.face(f, [inn(p) for p in ((0, 0), (1, 0), (1, 1), (0, 1))])
    return s, s.make("RiceMasu", [SACK])


masu_, cup = masu()


def folded():
    """the empty one folded in four, its print outward"""
    s = Shape()
    w, h, d = 0.205, 0.158, 0.03

    def uv(k, a, b):
        if k in ("py", "ny", "px", "nx"):
            return page.uv("hino", 0.2 + 0.6 * a, 0.965 + 0.02 * b)
        return page.uv("hino", 0.24 + 0.52 * a, 0.34 + 0.27 * b)
    # (lying on its back in its own frame: its print toward +z: the box's top turned to it)
    T = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)
    s.box((0, 0, 0), (w, d, h), lambda k, a, b: uv({"py": "pz", "ny": "nz", "pz": "ny", "nz": "py"}.get(k, k), a, b), bevel=0.007, turn=T)
    return s, s.make("RiceFold", [SACK])


fold_, fold = folded()
SHAPED = [(tube_, tube), (roll_, roll), (seam_, seam), (heap_, rice), (masu_, cup), (fold_, fold)]
parts = [o for _, o in SHAPED]
root = bpy.data.objects.new("RiceSacks", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
print("SACK_TRIS", {o.name: s.tris() for s, o in SHAPED}, "the cloth", tube_.tris() + roll_.tris())
for nm_ in ("basis", *SHAPES):
    vs = [k.co for o in (tube, roll) for kb in (o.data.shape_keys.key_blocks,) for k in kb[("Lying" if o is roll else "Basis") if nm_ == "basis" else nm_ if nm_ in kb else "Basis"].data]
    print("SACK_BOX", nm_, "x", round(max(v[0] for v in vs), 4), "y", round(min(v[2] for v in vs), 4), round(max(v[2] for v in vs), 4), "z", round(min(-v[1] for v in vs), 4), round(max(-v[1] for v in vs), 4))


if PREVIEW:
    from mathutils import Matrix
    sc = bpy.context.scene
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy, lt.data.angle = 3.2, 0.15
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.75, -0.35, 0.4)
    world = bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.8, 0.82, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    sc.world = world
    sc.view_settings.view_transform = "Standard"
    sc.render.engine = "BLENDER_EEVEE"
    if not ICONS:
        bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 0, 0))
        active().data.materials.append(pbr("Floor", (0.8, 0.8, 0.8), rough=0.9))
    ink = bpy.data.materials.new("Ink")
    ink.use_nodes = True
    ink.node_tree.nodes.clear()
    em, out = ink.node_tree.nodes.new("ShaderNodeEmission"), ink.node_tree.nodes.new("ShaderNodeOutputMaterial")
    em.inputs[0].default_value = (0.045, 0.024, 0.014, 1)
    ink.node_tree.links.new(em.outputs[0], out.inputs[0])
    ink.use_backface_culling = True

    def inked(me, M, size):
        """the line round it"""
        h_ = bpy.data.objects.new("h", me.copy())
        bpy.context.collection.objects.link(h_)
        h_.data.materials.clear()
        h_.data.materials.append(ink)
        h_.data.flip_normals()
        sm = h_.modifiers.new("s", "DISPLACE")
        sm.strength, sm.mid_level = -0.004 / size, 0.0
        h_.matrix_world = M

    def one(kind, shape, at, turn, lies, size=1.0, line=True, long=None, spot=None):
        """a sack of a kind made up so, put down there (`spot`: in the world as it is): as the game mixes it"""
        k = KINDS.index(kind)
        M = Matrix.Translation(spot or P(at[0], at[1] + (0 if lies else STAND * size), at[2])) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Diagonal((size, size, long or size, 1))
        if lies:
            M = M @ Matrix.Rotation(math.radians(-90), 4, "X")
        for s, o in SHAPED:
            if (o in (rice, cup) and shape not in ("Open", "Rolled")) or o is fold or (o is seam and shape in ("Open", "Rolled", "Empty")):
                continue
            me = o.data.copy()
            if o.data.shape_keys:
                kb = o.data.shape_keys.key_blocks
                co = [d.co.copy() for d in kb[(shape if shape in kb else "Basis") if o is roll else (shape or "Basis")].data]
                if o is roll and not shape:
                    co = [d.co.copy() for d in kb["Lying"].data]
                me = bpy.data.meshes.new("c")
                me.from_pydata([tuple(c) for c in co], [], [list(p.vertices) for p in o.data.polygons])
                me.materials.append(SACK)
                uvl = me.uv_layers.new(name="UVMap").data
                for a, b in zip(uvl, o.data.uv_layers[0].data):
                    a.uv = b.uv
                for p in me.polygons:
                    p.use_smooth = True
            if o in (tube, roll):
                for a in me.uv_layers[0].data:
                    a.uv = (a.uv[0] + (k % 4) / 4, a.uv[1] + (k // 4) / 2)
            if o is rice and kind == "inochi":
                for a in me.uv_layers[0].data:
                    a.uv = (a.uv[0], a.uv[1] + (G + 8) / 1024)
            c = bpy.data.objects.new("c", me)
            bpy.context.collection.objects.link(c)
            c.matrix_world = M
            if line and o is not seam:
                inked(me, M, size)

    def shot(name, at_, to_, lens, w=900, h=700):
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        bpy.context.collection.objects.link(cam)
        cam.data.lens = lens
        cam.location = P(*at_)
        cam.rotation_euler = (P(*to_) - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.camera = cam
        sc.render.resolution_x, sc.render.resolution_y = w, h
        sc.render.filepath = PREVIEW.replace(".png", f"-{name}.png")
        bpy.ops.render.render(write_still=True)
    for o in parts:
        o.hide_render = True
    if ICONS:
        # (flat on to them, from a little over them; each well behind the last, so none of them's shadow is on another. As big beside one another as they are in the shop: dining/riceSackShape's SIZES)
        from mathutils import Vector
        lt.rotation_euler = (0.62, -0.42, 0.25)
        lt.data.energy = 2.6
        look = Matrix.Rotation(math.radians(90 - 24), 4, "X")
        right, up, back = (look.to_3x3() @ Vector(v) for v in ((1, 0, 0), (0, 1, 0), (0, 0, 1)))
        CELL = (168, 224)
        w = 0.452
        h = w * CELL[1] / CELL[0]
        for i, kind in enumerate(KINDS):
            wide, long_ = {"inochi": (0.76, 0.76), "kinukyo": (1.03, 1.08)}.get(kind, (0.96, 0.96))
            for row, shape in enumerate(("Shut", "Rolled")):
                # (stood on one line, whatever its height)
                foot = STAND * long_ * math.cos(math.radians(24)) + 0.146 * wide * math.sin(math.radians(24))
                one(kind, shape, None, -9 if row else 7, False, wide, long=long_, spot=right * ((i - 3.5) * w - 0.008) + up * ((0.5 - row) * h - h / 2 + 0.02 + foot) - back * (4.0 * (i * 2 + row)))
        # (and the bin, its lid on)
        was = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(PROJECT, "public", "models", "riceBin.glb"))
        size = 0.68   # (its measure and its box out at either side of it, all of it within its own picture)
        foot = 0.235 * size * math.sin(math.radians(24))
        bin_ = [o for o in bpy.data.objects if o not in was]
        root_ = next(o for o in bin_ if o.name.startswith("RiceBin") and o.type == "EMPTY")
        root_.rotation_mode = "XYZ"
        root_.matrix_world = Matrix.Translation(right * (3.5 * w - 0.01) + up * (0.5 * h - h / 2 + 0.03 + foot) - back * 64) @ Matrix.Rotation(math.radians(6), 4, "Z") @ Matrix.Scale(size, 4)
        bpy.context.view_layer.update()
        for o in bin_:
            if o.type == "MESH":
                inked(o.data, o.matrix_world.copy(), size)
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        bpy.context.collection.objects.link(cam)
        cam.data.type, cam.data.ortho_scale, cam.data.clip_end = "ORTHO", 8 * w, 200
        cam.matrix_world = Matrix.Translation(back * 5) @ look
        sc.camera = cam
        for o in parts:
            o.hide_render = True
        sc.render.film_transparent = True
        sc.render.resolution_x, sc.render.resolution_y = 8 * CELL[0], 2 * CELL[1]
        im = sc.render.image_settings
        im.file_format, im.color_mode, im.quality = "WEBP", "RGBA", 88
        sc.render.filepath = os.path.join(PROJECT, "public", "food", "rice-sacks.webp")
        bpy.ops.render.render(write_still=True)
        print("ICONS_DONE")
        sys.stdout.flush()
        os._exit(0)
    # (as in the owner's picture: three lying, two open before them)
    one("hino", "", (0.0, DOWN, -0.12), 92, True)
    one("hino", "Over", (0.02, DOWN + 0.17, -0.12), 86, True)
    one("hino", "Over", (-0.01, DOWN + 0.34, -0.10), 94, True)
    one("hino", "Rolled", (0.03, 0, 0.27), 8, False)
    one("hino", "Rolled", (0.37, 0, 0.23), -14, False)
    shot("pile", (-0.82, 1.18, 1.42), (0.06, 0.20, 0.02), 50)
    # (the seven, open and lying, well off to one side)
    for k, kind in enumerate(KINDS):
        size = {"inochi": 0.78, "kinukyo": 1.12}.get(kind, 1.0)
        one(kind, "Rolled", (4 + k * 0.42, 0, 0.35), 0, False, size)
        one(kind, "", (4 + k * 0.45 - 0.09, DOWN * size, -0.25), 0, True, size)
    shot("seven", (5.26, 1.5, 2.6), (5.26, 0.12, 0.0), 38, 1400, 700)
    # (a second one's way through: sewn, wide open, rolled, empty)
    for k, sh in enumerate(("Shut", "Open", "Rolled", "Empty")):
        one("hino", sh, (-4 + k * 0.45, 0, 0), 0, False)
    shot("shapes", (-3.32, 0.75, 1.5), (-3.32, 0.2, 0.0), 38, 1100, 600)
    for o in [o for o in bpy.data.objects if o.name.split(".")[0] in ("c", "h", "Plane", "Cam", "Key")]:
        bpy.data.objects.remove(o)
    for o in parts:
        o.hide_render = False
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "riceSacks.glb"), os.path.join(PROJECT, "blender", "ricesacks.blend"))
print("SACKS_DONE")
