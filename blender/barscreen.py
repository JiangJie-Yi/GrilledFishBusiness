"""The bar's screen between the customers and the kitchen, in pieces the game stands along it (item 1957, the owner's 「(1)隔板薄薄的? 可以再更好看些。
(2) 標號圖示也是，再優化調整一下，並在下方增加QRCode，做為點餐用」: it was two flat sheets with a lattice painted on them, a little black board of a fish lost
against it). Where each stands is the game's (src/game/service/barScreen.ts); here they're made, each at its own origin, on the bar's top (y = 0), the
customers' side toward -z:

- "ScreenCulm0".."3": a culm of bamboo as thick as a thumb, its joints where they grew, one of them smoked dark (煤竹); across it on both sides a
  length of the split bamboo that holds the row together (押縁), tied to every other one with black palm cord (棕櫚縄), as a garden fence is.
- "ScreenPost", "ScreenCorner": the posts between two places, and the corner's: dark zelkova, iron round their heads and their feet.
- "ScreenWindow": before each place a window of paper in a wooden frame, its bars on the kitchen's side: what's behind the paper is the fire. The paper
  is a piece of its own ("ScreenPaper"), so that it can glow.
- "SeatPlaque1".."10": the place's number, hung in its window: a creature of the sea cast in iron, its number brass (blender/barplaques.py).
- "SeatQr": a card on a block of pale wood at the foot of it, to be read with a phone and ordered by: 掃碼點餐. Its squares are made up: they lead nowhere.

The heights are bar.ts's: the sill's top 6.2 cm over the bar, the rail's underside 26.4.

Run:
    blender -b --factory-startup --python blender/barscreen.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
import barplaques as BP  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
RNG = np.random.default_rng(1957)
bpy.ops.wm.read_factory_settings(use_empty=True)

SILL, HEAD = 0.062, 0.264          # what stands in it: from the sill's top to the rail's underside
LET = 0.004                        # let into both by so much
PITCH = 0.0455                     # from one culm to the next
NW, NH = 1024, 768                 # the picture
COL = np.zeros((NH, NW, 3), np.float32) + 0.2
HGT = np.zeros((NH, NW, 3), np.float32) + np.array([0.5, 0.5, 1.0], np.float32)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


# =====================================================================
# The picture: a cell to each thing, `put` with its own relief
# =====================================================================
def noise(w, h, cx, cy, octaves=4):
    """soft noise `w` by `h`, `cx` by `cy` lumps over it (0..1)"""
    out, amp, tot = np.zeros((h, w), np.float32), 1.0, 0.0
    for o in range(octaves):
        a, b = max(1, int(cx * 2 ** o)), max(1, int(cy * 2 ** o))
        if a > w or b > h:
            break
        g = RNG.random((b + 2, a + 2)).astype(np.float32)
        x, y = np.linspace(0, a, w, endpoint=False), np.linspace(0, b, h, endpoint=False)
        i, j = x.astype(int), y.astype(int)
        fx, fy = (x - i)[None, :], (y - j)[:, None]
        fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        v = (g[np.ix_(j, i)] * (1 - fx) + g[np.ix_(j, i + 1)] * fx) * (1 - fy) + (g[np.ix_(j + 1, i)] * (1 - fx) + g[np.ix_(j + 1, i + 1)] * fx) * fy
        out += v * amp
        tot += amp
        amp *= 0.55
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


def put(x, y, rgb, h=None, k=1.0):
    """a cell's colours, and its relief: `h` its height, `k` how strongly it's told"""
    H, W = rgb.shape[:2]
    COL[y:y + H, x:x + W] = np.clip(rgb, 0, 1)
    if h is not None:
        gx, gy = np.gradient(h, axis=1) * k, np.gradient(h, axis=0) * k
        n = np.stack([-gx, -gy, np.ones_like(h)], -1)
        HGT[y:y + H, x:x + W] = n / np.linalg.norm(n, axis=-1, keepdims=True) * 0.5 + 0.5


def grid(w, h):
    return np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)


class Cell:
    """where a thing's picture is: its u, v (0..1 of the cell) into the picture's, half a pixel in from its edge"""

    def __init__(self, x, y, w, h):
        self.x, self.y, self.w, self.h = x, y, w, h

    def uv(self, u, v):
        return ((self.x + 0.5 + u * (self.w - 1)) / NW, (self.y + 0.5 + v * (self.h - 1)) / NH)


CULM = [Cell(i * 128, 0, 128, 256) for i in range(4)]
ROPE, BRACE = Cell(512, 0, 64, 64), Cell(512, 64, 64, 192)
POST, IRON, WOOD, PALE = Cell(576, 0, 128, 256), Cell(704, 0, 64, 64), Cell(768, 0, 128, 256), Cell(896, 0, 128, 256)
STAIN = Cell(704, 64, 64, 192)
PAPER, BACK, CARD = Cell(0, 256, 192, 224), Cell(192, 256, 192, 224), Cell(384, 256, 172, 224)
TAGS = [Cell((i % 5) * BP.W, 480 + (i // 5) * BP.H, BP.W, BP.H) for i in range(10)]

# (each culm's joints, up its length (0..1))
JOINTS = [(0.34,), (0.7,), (0.17, 0.82), (0.5,)]
TONES = [(0.86, 0.64, 0.33), (0.79, 0.55, 0.26), (0.91, 0.71, 0.4), (0.44, 0.27, 0.15)]


def culm_picture(k):
    c = CULM[k]
    u, v = grid(c.w, c.h)
    long, fine = noise(c.w, c.h, 14, 2), noise(c.w, c.h, 60, 3, 2)
    tone = np.array(TONES[k], np.float32)
    col = tone * (0.8 + 0.32 * long + 0.1 * (fine - 0.5))[..., None]
    # (a green or a brown breath of its own over it)
    drift = noise(c.w, c.h, 2, 3, 2)[..., None]
    col = col * (1 - 0.16 * drift) + np.array([0.55, 0.42, 0.2], np.float32) * 0.16 * drift
    h = 0.5 * long + 0.25 * fine
    for j in JOINTS[k]:
        d = (v - j) * 0.21 * 1000            # mm from it
        col *= (1 - 0.62 * np.exp(-(d / 1.0) ** 2))[..., None]                       # the scar its sheath left
        col = col + np.array([0.22, 0.2, 0.15], np.float32) * (np.exp(-((d - 3.0) / 1.6) ** 2))[..., None]   # its lip, catching the light
        col = col * (1 - 0.3 * np.exp(-((d + 5.0) / 3.5) ** 2))[..., None] + np.array([0.8, 0.76, 0.62], np.float32) * (0.16 * np.exp(-((d + 5.0) / 3.5) ** 2))[..., None]
        h = h + 1.6 * np.exp(-((d - 2.4) / 2.0) ** 2) - 1.2 * np.exp(-(d / 0.9) ** 2)
    # (dark down both its sides, where the next one stands against it; under the rail and at its foot)
    side = np.abs(np.sin((u - 0.5) * 2 * math.pi))
    shut = (1 - 0.66 * smooth(0.66, 1.0, side)) * (1 - 0.5 * smooth(0.86, 1.0, v)) * (1 - 0.42 * (1 - smooth(0.0, 0.1, v)))
    # (and a line of light up it, as something round and polished has)
    shine = np.exp(-((((u - 0.5) + 0.07) / 0.035) ** 2)) * 0.12
    put(c.x, c.y, col * shut[..., None] + shine[..., None] * shut[..., None], h, 1.1)


for i in range(4):
    culm_picture(i)

# the cord: two strands laid round each other, over and over
u, v = grid(ROPE.w, ROPE.h)
tw = 0.5 + 0.5 * np.sin((u * 1.0 + v * 5.0) * 2 * math.pi)
band = np.abs(np.sin(v * 5 * math.pi))
put(ROPE.x, ROPE.y, np.array([0.17, 0.115, 0.08], np.float32) * (0.55 + 0.6 * tw * band)[..., None], tw * band * 1.6, 1.2)
# the split bamboo across: its grain along it (v)
g = noise(BRACE.w, BRACE.h, 10, 2)
u, v = grid(BRACE.w, BRACE.h)
put(BRACE.x, BRACE.y, np.array([0.8, 0.58, 0.28], np.float32) * ((0.72 + 0.4 * g) * (1 - 0.55 * smooth(0.55, 1.0, np.abs(u - 0.5) * 2)))[..., None], g, 1.0)


def timber(c, tone, dark, rings=9, seed=0.0, plain=False):
    """a board's face, its grain up it: a flame of the year's rings in its middle, pores all over"""
    u, v = grid(c.w, c.h)
    wob = noise(c.w, c.h, 3, 2, 3)
    x = (u - 0.5 - 0.12 * math.sin(seed * 7)) * 2
    ring = x * (1.0 + 0.5 * v) * rings * 0.5 + 0.9 * wob + (0 if plain else 0.55 * np.exp(-(x / 0.35) ** 2) * v * 4)
    saw = ring - np.floor(ring)
    g = smooth(0.0, 0.75, saw) * (1 - smooth(0.86, 1.0, saw))
    pore = noise(c.w, c.h, c.w // 2, 8, 1)
    a, b = np.array(tone, np.float32), np.array(dark, np.float32)
    col = b + (a - b) * (0.25 + 0.75 * g)[..., None]
    col = col * (0.84 + 0.2 * noise(c.w, c.h, 3, 3, 3) + 0.08 * (pore - 0.5))[..., None]
    return col, 0.8 * g + 0.4 * pore


col, h = timber(POST, (0.45, 0.235, 0.12), (0.19, 0.085, 0.05), 8, 1.0)
u, v = grid(POST.w, POST.h)
# (worn a little lighter down its corners, dark under the rail and at its foot, in the iron's shadow)
eu = np.minimum(np.abs((u * 2) % 1.0), np.abs(1 - (u * 2) % 1.0))
col = col * (1 + 0.55 * np.exp(-(eu / 0.05) ** 2))[..., None] * (1 - 0.45 * smooth(0.84, 0.95, v))[..., None] * (1 - 0.45 * (1 - smooth(0.06, 0.16, v)))[..., None]
put(POST.x, POST.y, col, h, 1.2)
col, h = timber(WOOD, (0.4, 0.205, 0.105), (0.18, 0.08, 0.045), 7, 2.0, True)
put(WOOD.x, WOOD.y, col, h, 1.1)
col, h = timber(STAIN, (0.34, 0.17, 0.09), (0.15, 0.07, 0.04), 5, 3.0, True)
put(STAIN.x, STAIN.y, col, h, 1.0)
col, h = timber(PALE, (0.93, 0.76, 0.52), (0.78, 0.56, 0.33), 8, 0.4)
put(PALE.x, PALE.y, col, h, 0.8)
# iron, as the plaques are
g = noise(IRON.w, IRON.h, 9, 9, 3)
put(IRON.x, IRON.y, np.stack([0.17 + 0.09 * g, 0.155 + 0.08 * g, 0.155 + 0.075 * g], -1), g, 1.6)


def paper_picture(c, back):
    """mulberry paper (楮紙): long fibres in it, light and dark; the fire behind it warm and stronger toward its foot; on the customers' side the
    frame's bars show through as soft shadows"""
    w, h = c.w, c.h
    u, v = grid(w, h)
    cloud = noise(w, h, 5, 5, 4)
    col = np.stack([0.97 - 0.05 * cloud, 0.885 - 0.08 * cloud, 0.70 - 0.12 * cloud], -1).astype(np.float32)
    warm = np.exp(-(((u - 0.5) / 0.55) ** 2 + ((v - 0.28) / 0.6) ** 2))[..., None]
    col = col * (0.86 + 0.16 * warm) + np.array([0.06, 0.02, -0.03], np.float32) * warm
    fib = np.zeros((h, w), np.float32)
    for _ in range(70):
        x, y, a = RNG.random() * w, RNG.random() * h, RNG.random() * 2 * math.pi
        bend, n, s = (RNG.random() - 0.5) * 0.12, int(18 + RNG.random() * 46), 1 if RNG.random() < 0.6 else -0.8
        for _ in range(n):
            x, y, a = x + math.cos(a), y + math.sin(a), a + bend
            i, j = int(x), int(y)
            if 0 <= i < w and 0 <= j < h:
                fib[j, i] += s
    fib = BP.blur(fib, 0.55)
    col = col * (1 + 0.16 * np.clip(fib, -1, 1))[..., None]
    if not back:
        # (three bars up, two across, behind it)
        up = sum(np.exp(-(((u - q) * w / 5.5) ** 2)) for q in (0.27, 0.5, 0.73))
        ac = sum(np.exp(-(((v - q) * h / 5.5) ** 2)) for q in (0.36, 0.7))
        col = col * (1 - 0.17 * np.clip(up + ac, 0, 1))[..., None] ** np.array([0.8, 1.1, 1.5], np.float32)
    edge = np.minimum(np.minimum(u, 1 - u) * w, np.minimum(v, 1 - v) * h)
    col = col * (0.62 + 0.38 * smooth(0, 15, edge))[..., None]
    # (under the frame's head, and round what hangs before it, a shadow)
    if not back:
        col = col * (1 - 0.22 * smooth(0.82, 1.0, v))[..., None]
    put(c.x, c.y, col, fib * 0.5 + cloud, 0.5)


paper_picture(PAPER, False)
paper_picture(BACK, True)


# ---- letters: the card's words, the plaques' numbers
def letters(text, font, spacing=1.0):
    """a text's triangles, in its own plane"""
    cu = bpy.data.curves.new("T", "FONT")
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    cu.body = text
    cu.space_character = spacing
    o = bpy.data.objects.new("T", cu)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    out = [[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm.faces]
    bm.free()
    bpy.data.objects.remove(o)
    bpy.data.curves.remove(cu)
    return out


BRUSH = os.path.join(PROJECT, "blender", "fonts", "YujiBoku-Regular.ttf")
GOTHIC, LATIN = "C:/Windows/Fonts/YuGothB.ttc", "C:/Windows/Fonts/arialbd.ttf"
FIGURES = "C:/Windows/Fonts/georgiab.ttf"


def write(shape, tris, x0, x1, y0, y1):
    """where a text is, set as large as goes in a box of a picture `shape` (h, w) (pixels), in its middle"""
    xs, ys = [p[0] for t in tris for p in t], [p[1] for t in tris for p in t]
    bw, bh = max(xs) - min(xs), max(ys) - min(ys)
    s = max(bw / (x1 - x0), bh / (y1 - y0))
    cx, cy, px, py = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, (x0 + x1) / 2, (y0 + y1) / 2
    h, w = shape
    return BP.fill(tris, (cx - px * s, cy - py * s, cx + (w - px) * s, cy + (h - py) * s), w, h, 4)


def qr(n=25):
    """a code's squares, made up: its three great corners, its small one, its dotted lines, and in between nothing that says anything"""
    q = (RNG.random((n, n)) < 0.5).astype(np.float32)
    for i in range(n):
        q[6, i] = q[i, 6] = 1 - i % 2

    def eye(r, c, m):
        for a in range(-1, m + 1):
            for b in range(-1, m + 1):
                if 0 <= r + a < n and 0 <= c + b < n:
                    e = min(a, b, m - 1 - a, m - 1 - b)
                    q[r + a, c + b] = 0 if e < 0 else (0 if e == 1 else 1)
    eye(0, 0, 7), eye(0, n - 7, 7), eye(n - 7, 0, 7)
    for a in range(-2, 3):
        for b in range(-2, 3):
            q[n - 7 + a, n - 7 + b] = 0 if max(abs(a), abs(b)) == 1 else 1
    return q


def card_picture():
    c = CARD
    w, h = c.w, c.h
    u, v = grid(w, h)
    col = np.zeros((h, w, 3), np.float32) + np.array([0.975, 0.945, 0.875], np.float32) * (0.97 + 0.04 * noise(w, h, 12, 12, 3))[..., None]
    red, ink = np.array([0.70, 0.115, 0.075], np.float32), np.array([0.10, 0.075, 0.065], np.float32)
    lay = lambda col, m, ink: col * (1 - m[..., None]) + ink * m[..., None]
    X, Y = u * w, v * h
    # (its heading: red, the words in the shop's brush)
    head = ((Y > h - 52)).astype(np.float32)
    col = lay(col, head, red * (0.92 + 0.14 * noise(w, h, 5, 5, 3))[..., None])
    col = lay(col, write((h, w), letters("掃碼點餐", BRUSH), 10, w - 10, h - 46, h - 7), np.array([0.99, 0.94, 0.8], np.float32))
    # (the code, five pixels a square)
    n = 25
    q = qr(n)[::-1]
    x0, y0 = (w - n * 5) // 2, 40
    m = np.zeros((h, w), np.float32)
    m[y0:y0 + n * 5, x0:x0 + n * 5] = np.repeat(np.repeat(q, 5, 0), 5, 1)
    col = lay(col, m, ink)
    # (the shop's 火 in the middle of it)
    d = np.hypot(X - w / 2, Y - (y0 + n * 2.5))
    col = lay(col, 1 - smooth(18.0, 19.5, d), np.array([0.975, 0.945, 0.875], np.float32))
    col = lay(col, 1 - smooth(15.5, 17.0, d), red)
    col = lay(col, write((h, w), letters("火", BRUSH), w / 2 - 11, w / 2 + 11, y0 + n * 2.5 - 11, y0 + n * 2.5 + 11), np.array([0.99, 0.94, 0.8], np.float32))
    # (the same in the other two tongues)
    col = lay(col, write((h, w), letters("スキャンで注文", GOTHIC), 26, w - 26, 21, 35), ink)
    col = lay(col, write((h, w), letters("SCAN TO ORDER", LATIN), 30, w - 30, 7, 17), red)
    put(c.x, c.y, col, noise(w, h, 40, 40, 2), 0.15)


card_picture()

glyphs = {}


def figure(text):
    if text not in glyphs:
        glyphs[text] = letters(text, FIGURES, 0.86)
    return glyphs[text]


PLAQUES = []
for i, c in enumerate(TAGS):
    q = BP.plaque(i, figure, noise(BP.W, BP.H, 60, 44, 2))
    # (past its edge its own edge's colour goes on, so no paper shows round it)
    m = q["sd"] < 0.02
    col = np.where(m[..., None], q["rgb"], np.array([0.12, 0.105, 0.1], np.float32))
    put(c.x, c.y, col, np.where(m, q["h"], 0.0), 7.5)
    PLAQUES.append(q)

M_COL, M_HGT = image("BarScreen", COL), image("BarScreenNormal", HGT, data=True)
MAT = pbr("BarScreen", (1, 1, 1), tex=M_COL, nrm=M_HGT, rough=0.62)
MPAPER = pbr("BarScreenPaper", (1, 1, 1), tex=M_COL, rough=0.9, emit_tex=M_COL, emit_strength=0.35)


# =====================================================================
# The pieces
# =====================================================================
class Piece:
    def __init__(self, name):
        self.name, self.v, self.f, self.uv, self.flat = name, [], [], [], []

    def quad(self, pts, uvs, flat=True):
        """a face (three points or four), wound the way it faces in the game's frame"""
        i = len(self.v)
        self.v += [P(*p) for p in pts]
        self.f.append(tuple(range(i, i + len(pts))))
        self.uv.append(uvs)
        self.flat.append(flat)

    def sheet(self, rows, uvs, close=False):
        """a grid of points, smooth: `rows` of them, their uv the same"""
        i, n = len(self.v), len(rows[0])
        for r in rows:
            self.v += [P(*p) for p in r]
        for a in range(len(rows) - 1):
            for b in range(n - 1):
                q = (i + a * n + b, i + a * n + b + 1, i + (a + 1) * n + b + 1, i + (a + 1) * n + b)
                self.f.append(q)
                self.uv.append([uvs[a][b], uvs[a][b + 1], uvs[a + 1][b + 1], uvs[a + 1][b]])
                self.flat.append(False)

    def box(self, x0, x1, y0, y1, z0, z1, cell, faces="fbtulr", k=1000.0, turn=False, off=(0.0, 0.0)):
        """a box's faces (f the customers' side, b the kitchen's, t top, u under, l its -x, r its +x), `cell`'s picture at `k` pixels a metre"""
        def at(a, b):
            if turn:
                a, b = b, a
            return cell.uv(min(1, max(0, (a * k / cell.w + off[0]) % 1.0001)), min(1, max(0, (b * k / cell.h + off[1]) % 1.0001)))
        w, h, d = x1 - x0, y1 - y0, z1 - z0
        if "f" in faces:
            self.quad([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], [at(0, 0), at(w, 0), at(w, h), at(0, h)])
        if "b" in faces:
            self.quad([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], [at(0, 0), at(w, 0), at(w, h), at(0, h)])
        if "t" in faces:
            self.quad([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], [at(0, 0), at(w, 0), at(w, d), at(0, d)])
        if "u" in faces:
            self.quad([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], [at(0, 0), at(w, 0), at(w, d), at(0, d)])
        if "l" in faces:
            self.quad([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], [at(0, 0), at(d, 0), at(d, h), at(0, h)])
        if "r" in faces:
            self.quad([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], [at(0, 0), at(d, 0), at(d, h), at(0, h)])

    def make(self, mat):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        uvl = me.uv_layers.new(name="UVMap")
        for p, uvs, flat in zip(me.polygons, self.uv, self.flat):
            p.use_smooth = not flat
            for li, q in zip(p.loop_indices, uvs):
                uvl.data[li].uv = q
        me.materials.append(mat)
        me.validate()
        me.update()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        n = sum(len(p.vertices) - 2 for p in me.polygons)
        print("PIECE", self.name, n)
        TRIS[self.name] = n
        PARTS.append(o)
        return o


TRIS, PARTS = {}, []


def culm(k):
    q = Piece(f"ScreenCulm{k}")
    r0 = [0.0206, 0.0197, 0.0214, 0.019][k]
    y0, y1 = SILL - LET, HEAD + LET
    L = y1 - y0
    ring = [(0.0, r0 * 1.03)]
    for j in JOINTS[k]:
        ring += [(j - 0.014, r0 * 1.0), (j + 0.004, r0 * 1.085), (j + 0.018, r0 * 1.055), (j + 0.05, r0 * 0.995)]
    ring += [(1.0, r0 * 0.97)]
    n = 8
    ang = [-math.pi + 2 * math.pi * i / n for i in range(n + 1)]
    q.sheet([[(-r * math.sin(a), y0 + t * L, -r * math.cos(a)) for a in ang] for t, r in ring],
            [[CULM[k].uv(i / n, t) for i in range(n + 1)] for t, _ in ring])
    # (across it on both sides, a hand's breadth from the sill and from the rail)
    w = PITCH / 2 + 0.0002
    for s in (-1, 1):
        for y in (0.112, 0.214):
            pts = [(y - 0.0095, 0.0185), (y - 0.0062, 0.0262), (y + 0.0062, 0.0262), (y + 0.0095, 0.0185)]
            cols = [0.05, 0.3, 0.7, 0.95]
            a = [(-s * w, py, s * pz) for py, pz in pts]
            b = [(s * w, py, s * pz) for py, pz in pts]
            q.sheet([a, b], [[BRACE.uv(t, 0.0) for t in cols], [BRACE.uv(t, 0.24) for t in cols]])
        # (tied: the cord twice over it, its knot's two ends standing up)
        y = 0.214 if k % 2 == 0 else 0.112
        for x in (-0.0042, 0.0042):
            a = [(x - s * 0.0034, y - 0.0125, s * 0.0195), (x - s * 0.0034, y - 0.0085, s * 0.0285), (x - s * 0.0034, y + 0.0085, s * 0.0285), (x - s * 0.0034, y + 0.0125, s * 0.0195)]
            b = [(px + s * 0.0068, py, pz) for px, py, pz in a]
            q.sheet([a, b], [[ROPE.uv(0.1, t) for t in (0, 0.3, 0.7, 1)], [ROPE.uv(0.5, t) for t in (0, 0.3, 0.7, 1)]])
        for d in (-1, 1):
            tip = (d * 0.0085, y + 0.017, s * 0.0315)
            f1, f2, f3 = (-0.0022 * s, y, s * 0.0283), (0.0022 * s, y, s * 0.0283), (0.0, y + 0.004, s * 0.031)
            q.quad([f1, f2, tip], [ROPE.uv(0, 0), ROPE.uv(0.4, 0), ROPE.uv(0.2, 0.5)], False)
            q.quad([f2, f3, tip], [ROPE.uv(0, 0), ROPE.uv(0.4, 0), ROPE.uv(0.2, 0.5)], False)
            q.quad([f3, f1, tip], [ROPE.uv(0, 0), ROPE.uv(0.4, 0), ROPE.uv(0.2, 0.5)], False)
    q.make(MAT)


def post(name, half, deep):
    """a post `half` its width either way and `deep` either side, its corners taken off, iron round its head and its foot"""
    q = Piece(name)
    y0, y1, ch = SILL - LET, HEAD + LET, 0.0055

    def eight(g):
        x, z, c = half + g, deep + g, ch + g * 0.4
        return [(x, z - c), (x - c, z), (-x + c, z), (-x, z - c), (-x, -z + c), (-x + c, -z), (x - c, -z), (x, -z + c)]
    way = eight(0.0)
    run = [0.0]
    for i in range(8):
        a, b = way[i], way[(i + 1) % 8]
        run.append(run[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    for i in range(8):
        a, b = way[i], way[(i + 1) % 8]
        ua, ub = run[i] / run[-1], run[i + 1] / run[-1]
        q.quad([(b[0], y0, b[1]), (a[0], y0, a[1]), (a[0], y1, a[1]), (b[0], y1, b[1])], [POST.uv(1 - ub, 0), POST.uv(1 - ua, 0), POST.uv(1 - ua, 1), POST.uv(1 - ub, 1)])
    for lo, hi in ((SILL - 0.001, SILL + 0.017), (HEAD - 0.019, HEAD + 0.001)):
        out, ins = eight(0.0028), eight(0.0008)
        for i in range(8):
            a, b, c, d = out[i], out[(i + 1) % 8], ins[i], ins[(i + 1) % 8]
            ua, ub = (i % 2) * 0.5, (i % 2) * 0.5 + 0.5
            q.quad([(b[0], lo, b[1]), (a[0], lo, a[1]), (a[0], hi, a[1]), (b[0], hi, b[1])], [IRON.uv(ub, 0.1), IRON.uv(ua, 0.1), IRON.uv(ua, 0.75), IRON.uv(ub, 0.75)])
            y = hi if lo < 0.1 else lo
            e = [(b[0], y, b[1]), (a[0], y, a[1]), (c[0], y, c[1]), (d[0], y, d[1])]
            q.quad(e if y == hi else e[::-1], [IRON.uv(ub, 0.8), IRON.uv(ua, 0.8), IRON.uv(ua, 0.95), IRON.uv(ub, 0.95)][::1 if y == hi else -1])
        # (a square-headed nail in the middle of each on the customers' side and the kitchen's)
        ym = (lo + hi) / 2
        for s in (-1, 1):
            z = s * (deep + 0.0028)
            pk = (0.0, ym, z + s * 0.0035)
            r = 0.0045
            sq = [(-r, ym - r, z), (r, ym - r, z), (r, ym + r, z), (-r, ym + r, z)]
            for i in range(4):
                a, b = sq[i], sq[(i + 1) % 4]
                q.quad([a, b, pk] if s > 0 else [b, a, pk], [IRON.uv(0.1, 0.2), IRON.uv(0.6, 0.2), IRON.uv(0.35, 0.9)])
    q.make(MAT)


WIN_W, BAR = 0.2, 0.013        # the window's whole width; how wide its frame's bars are


def window():
    q = Piece("ScreenWindow")
    y0, y1, x = SILL - 0.001, HEAD + 0.001, WIN_W / 2
    z0, z1 = -0.0275, 0.0275
    a, b = y0 + 0.012, y1 - 0.013
    for s in (-1, 1):
        lo, hi = (x - BAR, x) if s > 0 else (-x, -x + BAR)
        q.box(lo, hi, y0, y1, z0, z1, WOOD, "fblr", 900, off=(0.1 + 0.37 * (s > 0), 0.03))
    q.box(-x + BAR, x - BAR, y0, a, z0, z1, STAIN, "fbt", 900, True, (0.1, 0.0))
    q.box(-x + BAR, x - BAR, b, y1, z0, z1, STAIN, "fbu", 900, True, (0.5, 0.0))
    # (its bars on the kitchen's side, three up and two across, let into each other)
    t, zp = 0.0052, 0.0135
    for u in (0.27, 0.5, 0.73):
        cx = -x + BAR + u * (WIN_W - 2 * BAR)
        q.box(cx - t / 2, cx + t / 2, a, b, zp, zp + 0.0085, WOOD, "blr", 900, off=(u, 0.0))
    for v in (0.36, 0.7):
        cy = a + v * (b - a)
        q.box(-x + BAR, x - BAR, cy - t / 2, cy + t / 2, zp, zp + 0.0072, STAIN, "btu", 900, True, (v, 0.0))
    # (what the plaque hangs by: two hooks of iron from the frame's head)
    q.make(MAT)
    r = Piece("ScreenPaper")
    X = x - BAR
    r.quad([(X, a, zp - 0.001), (-X, a, zp - 0.001), (-X, b, zp - 0.001), (X, b, zp - 0.001)], [PAPER.uv(0, 0), PAPER.uv(1, 0), PAPER.uv(1, 1), PAPER.uv(0, 1)])
    r.quad([(-X, a, zp), (X, a, zp), (X, b, zp), (-X, b, zp)], [BACK.uv(0, 0), BACK.uv(1, 0), BACK.uv(1, 1), BACK.uv(0, 1)])
    r.make(MPAPER)
    return a, b


UNIT = 0.061                    # a plaque's own unit (barplaques): some 2.6 of them its length
PLAQUE_Y, PLAQUE_Z = 0.1945, (-0.0305, -0.0165)


def plaque(k, head):
    """the k-th place's, cut along its own edge, 1.4 cm thick; its two hooks up to the frame's head"""
    q = Piece(f"SeatPlaque{k + 1}")
    line, c = PLAQUES[k]["line"], TAGS[k]
    xs, ys = [p[0] for p in line], [p[1] for p in line]
    # (as high as goes under the frame's head with its hooks, and no wider than the window)
    s = min(UNIT / BP.PX, 0.1 / (max(ys) - min(ys)), 0.166 / (max(xs) - min(xs)))
    ox, oy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    # (its head to the customer's left: the picture's left at +x, seen from -z)
    at = lambda p: (-(p[0] - ox) * s, PLAQUE_Y + (p[1] - oy) * s)
    uv = lambda p: ((c.x + p[0]) / NW, (c.y + p[1]) / NH)
    area = sum(line[i - 1][0] * line[i][1] - line[i][0] * line[i - 1][1] for i in range(len(line)))
    if area < 0:
        line = line[::-1]
    # (its face: cut into triangles as even as they go)
    bm = bmesh.new()
    vs = [bm.verts.new((p[0], p[1], 0)) for p in line]
    bmesh.ops.triangulate(bm, faces=[bm.faces.new(vs)], quad_method="BEAUTY", ngon_method="BEAUTY")
    z0, z1 = PLAQUE_Z
    base = len(q.v)
    for f in bm.faces:
        pts = [(lp.vert.co.x, lp.vert.co.y) for lp in f.loops]
        if f.normal.z < 0:
            pts = pts[::-1]
        q.quad([(*at(p), z0) for p in pts], [uv(p) for p in pts])
    bm.free()
    # (its edge, its picture a little in from it)
    gy, gx = np.gradient(PLAQUES[k]["sd"])

    def inn(p):
        i, j = min(BP.W - 1, max(0, int(p[0]))), min(BP.H - 1, max(0, int(p[1])))
        n = math.hypot(gx[j, i], gy[j, i]) + 1e-6
        return (p[0] - gx[j, i] / n * 1.5, p[1] - gy[j, i] / n * 1.5)
    n = len(line)
    rows = [[(*at(p), z) for p in line + [line[0]]] for z in (z1, z0)]
    way = 0.0
    us = [0.0]
    for i in range(n):
        a, b = line[i], line[(i + 1) % n]
        way += math.hypot(b[0] - a[0], b[1] - a[1]) * s
        us.append(way)
    for i in range(n):
        ua, ub = (us[i] * 14) % 1.0, (us[i] * 14) % 1.0 + (us[i + 1] - us[i]) * 14
        ub = min(1.0, ub)
        q.quad([rows[0][i], rows[0][i + 1], rows[1][i + 1], rows[1][i]], [IRON.uv(ua, 0.0), IRON.uv(ub, 0.0), IRON.uv(ub, 0.4), IRON.uv(ua, 0.4)])
    # (a hook either side of its middle, where it's nearest the frame's head)
    P2 = [at(p) for p in line]
    for sd in (-1, 1):
        near = [(y - abs(x - sd * 0.034) * 1.5, x, y) for x, y in P2 if x * sd > 0.012]
        _, x, y = max(near)
        zc = (z0 + z1) / 2
        q.box(x - 0.0016, x + 0.0016, y - 0.006, head + 0.002, zc - 0.0016, zc + 0.0016, IRON, "fblr", 900)
    q.make(MAT)
    return max(xs) - min(xs), max(ys) - min(ys), s


def qr_stand():
    q = Piece("SeatQr")
    z0, z1, w, h = -0.0655, -0.0375, 0.052, 0.019
    ch = 0.003
    # (the block, its top's edges taken off)
    q.box(-w, w, 0.0, h - ch, z0, z1, PALE, "fblr", 900, True)
    lo = [(-w, h - ch, z0), (w, h - ch, z0), (w, h - ch, z1), (-w, h - ch, z1)]
    hi = [(-w + ch, h, z0 + ch), (w - ch, h, z0 + ch), (w - ch, h, z1 - ch), (-w + ch, h, z1 - ch)]
    for i in range(4):
        a, b = lo[i], lo[(i + 1) % 4]
        c, d = hi[i], hi[(i + 1) % 4]
        q.quad([b, a, c, d], [PALE.uv(0.1, 0.5), PALE.uv(0.1, 0.1), PALE.uv(0.14, 0.12), PALE.uv(0.14, 0.48)])
    q.quad([hi[3], hi[2], hi[1], hi[0]], [PALE.uv(0.2, 0.1), PALE.uv(0.2, 0.9), PALE.uv(0.42, 0.9), PALE.uv(0.42, 0.1)])
    # (the card, let into it, leaning back a little; its corners cut)
    W, H, T, lean, c = 0.0465, 0.1205, 0.0022, math.radians(7), 0.0042
    zc = (z0 + z1) / 2 - 0.003
    pts = [(-W + c, 0), (W - c, 0), (W, c), (W, H - c), (W - c, H), (-W + c, H), (-W, H - c), (-W, c)]

    def at(x, y, z):
        return (x, h - 0.004 + y * math.cos(lean) - z * math.sin(lean), zc + y * math.sin(lean) + z * math.cos(lean))
    uv = lambda x, y: CARD.uv(0.5 - x / (2 * W), y / H)
    f, b = [at(x, y, -T) for x, y in pts], [at(x, y, T) for x, y in pts]
    for i, j, k, m in ((0, 1, 2, 7), (7, 2, 3, 6), (6, 3, 4, 5)):
        q.quad([f[m], f[k], f[j], f[i]][::1], [uv(*pts[m]), uv(*pts[k]), uv(*pts[j]), uv(*pts[i])])
        q.quad([b[i], b[j], b[k], b[m]], [PALE.uv(0.6, 0.1), PALE.uv(0.9, 0.1), PALE.uv(0.9, 0.5), PALE.uv(0.6, 0.5)])
    for i in range(8):
        j = (i + 1) % 8
        q.quad([b[j], b[i], f[i], f[j]], [PALE.uv(0.5, 0.1), PALE.uv(0.5, 0.2), PALE.uv(0.52, 0.2), PALE.uv(0.52, 0.1)])
    q.make(MAT)


for i in range(4):
    culm(i)
post("ScreenPost", 0.024, 0.0315)
post("ScreenCorner", 0.036, 0.036)
A, B = window()
for i in range(10):
    print("PLAQUE", i + 1, PLAQUES[i]["name"], [round(float(x), 4) for x in plaque(i, B)])
qr_stand()

root = bpy.data.objects.new("BarScreen", None)
bpy.context.collection.objects.link(root)
for o in PARTS:
    o.parent = root
print("BARSCREEN_TRIS", TRIS)

if PREVIEW:
    # (three places of it stood up as the game does, to be looked at: copies, let go of before it's sent out)
    byname = {o.name: o for o in PARTS}
    shown = []

    def stand(name, x, sx=1.0):
        o = byname[name].copy()
        o.parent = None
        o.location = P(x, 0, 0)
        o.scale = (sx, 1, 1)
        o.hide_render = False
        bpy.context.collection.objects.link(o)
        shown.append(o)
    for o in PARTS:
        o.hide_render = True
    first = int(os.environ.get("FIRST", "1"))
    k = 0
    for s in range(3):
        cx = -s * 0.72
        stand("ScreenWindow", cx), stand("ScreenPaper", cx), stand(f"SeatPlaque{first + s}", cx), stand("SeatQr", cx)
        stand("ScreenPost", cx + 0.36), stand("ScreenPost", cx - 0.36)
        n = 5
        room = 0.36 - 0.024 - WIN_W / 2
        for sd in (-1, 1):
            for i in range(n):
                stand(f"ScreenCulm{(k * 7 + i * 3 + (i > 2)) % 4}", cx + sd * (WIN_W / 2 + (i + 0.5) * room / n), room / n / PITCH)
            k += 1
    def slab(name, x0, x1, y0, y1, z0, z1, rgb):
        bpy.ops.mesh.primitive_cube_add(size=1)
        o = bpy.context.active_object
        o.name = name
        o.scale = (x1 - x0, z1 - z0, y1 - y0)
        o.location = P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        o.data.materials.append(pbr(name, rgb, rough=0.6))
        shown.append(o)
    slab("Sill", -2, 0.5, 0.0, SILL, -0.03, 0.03, (0.13, 0.055, 0.03))
    slab("Rail", -2, 0.5, HEAD, 0.3, -0.052, 0.052, (0.55, 0.28, 0.12))
    slab("Top", -2, 0.5, -0.06, 0.0, -0.6, 0.03, (0.62, 0.34, 0.15))
    slab("Mat", -0.285, 0.285, 0.0, 0.001, -0.45, -0.07, (0.93, 0.87, 0.74))
    target = P(-0.45, 0.13, 0)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    eye = [float(x) for x in os.environ.get("EYE", "-0.1,0.42,-1.25").split(",")]
    cam.location = P(*eye)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = float(os.environ.get("LENS", "42"))
    bpy.context.scene.camera = cam
    for nm, loc, energy, rgb in (("Key", P(-1.4, 2.4, -1.6), 3.4, (1, 0.9, 0.76)), ("Fill", P(1.5, 1.0, -1.0), 1.0, (0.8, 0.88, 1))):
        lt = bpy.data.objects.new(nm, bpy.data.lights.new(nm, "SUN"))
        lt.data.energy = energy
        lt.data.color = rgb
        bpy.context.collection.objects.link(lt)
        lt.location = loc
        lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.16, 0.13, 0.11)
    bpy.context.scene.world = world
    sc = bpy.context.scene
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = engine
            break
        except TypeError:
            continue
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x, sc.render.resolution_y = 1400, 800
    sc.render.filepath = PREVIEW
    bpy.context.view_layer.update()
    if os.environ.get("DEBUG"):
        print("CAM", tuple(cam.location), tuple(cam.matrix_world.translation), cam.data.clip_start, cam.data.clip_end)
        for o in shown[:4] + shown[-4:]:
            c = [o.matrix_world @ Vector(v) for v in o.bound_box]
            print("BOX", o.name, o.hide_render, [round(min(v[i] for v in c), 3) for i in range(3)], [round(max(v[i] for v in c), 3) for i in range(3)])
    bpy.ops.render.render(write_still=True)
    for o in shown:
        bpy.data.objects.remove(o)
    for o in PARTS:
        o.hide_render = False

export_dish(root, PARTS, os.path.join(PROJECT, "public", "models", "barScreen.glb"), os.path.join(PROJECT, "blender", "barscreen.blend"))
print("BARSCREEN_DONE", sum(TRIS.values()))
