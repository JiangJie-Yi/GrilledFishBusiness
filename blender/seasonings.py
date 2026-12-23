"""The nine seasonings on the hearth's ledge, their vessels and what's worked with them (item 1866, the owner's 「醬料碟得升級」), made for grilledfish.py and set
where it says: as a yakitori counter's are, each a vessel of its own kind and what's in it known at a glance:

  salt       a cobalt bowl (瑠璃), coarse salt heaped in it, its crystals catching the light
  soy        a black-brown lipped bowl (天目の片口), the sauce lying level and shining in it; a bamboo-handled brush, its hair soaked dark
  milk       a little white jug, condensed milk folded thick in it and run over its lip; a pale brush
  peanut     a turned wooden bowl, the powder heaped, a few whole nuts in it; a wooden spoon
  miso       a small cedar tub with a bamboo hoop, the paste with the paddle's swipes left in it; the paddle (へら)
  wasabi     a square celadon dish, the grated heap, the root it's off lying by it; a small porcelain spoon
  shichimi   a cup cut from bamboo, the red powder with its sesame, nori and peel; a bamboo scoop
  yuzu kosho a green-glazed jar (織部), the paste, a slice of the yuzu on it; a small steel spoon
  lemon      a white dish painted in cobalt (染付), wedges fresh cut, half a lemon cut side up; the wedge on top's the one picked up

Low-poly (docs/MODELING.md): vessels 16 round, spoons 10; all of it in one picture (1024, with a relief of its own) and three materials: "SeasonWare" (inked),
"PotInsideWare" (what's in them and their inside walls: no ink, a line there crosses what's in them) and "PotInsideWet" (the soy, the milk: they shine, scene/props/Dish).
The names and origins are what the game knows them by (data/menu's tools, toolPots): a vessel's on the ledge's foot under its middle, a tool's its head.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

import common
from common import fbm, image, ladder_fill, mix, pbr, smooth, to_normal, vnoise

SIZE = 1024
SEG = 16


def _c(*c):
    return np.array(c, np.float32)


class Region:
    """a part of the picture: (a, b) in 0..1 over it; painted by `paint` (colour, and height for the relief)"""

    def __init__(self, sheet, x, y, w, h):
        self.s, self.x, self.y, self.w, self.h = sheet, x, y, w, h
        self.u = np.tile((np.arange(w) + 0.5) / w, (h, 1)).astype(np.float32)
        self.v = np.tile(((np.arange(h) + 0.5) / h)[:, None], (1, w)).astype(np.float32)

    def noise(self, cx, cy, octaves=4):
        n = 256 if max(self.w, self.h) <= 256 else 512
        return fbm(n, cx, cy, octaves)[:self.h, :self.w]

    def paint(self, col, height=None, bump=0.0):
        self.s.rgb[self.y:self.y + self.h, self.x:self.x + self.w] = np.clip(col, 0, 1)
        if height is not None:
            self.s.nrm[self.y:self.y + self.h, self.x:self.x + self.w] = to_normal(height, bump)

    def uv(self, a, b):
        p = 1.5
        return ((self.x + p + (self.w - 2 * p) * min(1, max(0, a))) / SIZE, (self.y + p + (self.h - 2 * p) * min(1, max(0, b))) / SIZE)


class Sheet:
    def __init__(self):
        self.rgb = np.full((SIZE, SIZE, 3), 0.5, np.float32)
        self.nrm = np.zeros((SIZE, SIZE, 3), np.float32)
        self.nrm[:] = (0.5, 0.5, 1.0)


NAMES = ("salt", "soy", "milk", "peanut", "miso", "wasabi", "shichimi", "yuzu", "lemon")


def specks(r_, shape, frac, size=2):
    """a scatter of grains about `size` pixels across, each its own size and way round, soft at its edge, `frac` of it all covered: 0..1 how much of one is at each
    pixel (its middle the most: a grain's own round)"""
    h, w = shape
    out = np.zeros((h, w), np.float32)
    for _ in range(int(frac * h * w / (size * size * 0.62))):
        a, b = size * (0.42 + 0.22 * r_.random()), size * (0.3 + 0.2 * r_.random())
        cx, cy, t = r_.random() * w, r_.random() * h, r_.random() * math.pi
        k = int(a + 2)
        x0, x1, y0, y1 = max(0, int(cx) - k), min(w, int(cx) + k + 1), max(0, int(cy) - k), min(h, int(cy) + k + 1)
        gy, gx = np.mgrid[y0:y1, x0:x1].astype(np.float32) + 0.5
        dx, dy = gx - cx, gy - cy
        d = np.hypot((dx * math.cos(t) + dy * math.sin(t)) / a, (dy * math.cos(t) - dx * math.sin(t)) / b)
        out[y0:y1, x0:x1] = np.maximum(out[y0:y1, x0:x1], np.clip(1.5 - d, 0, 1) * (0.75 + 0.25 * np.clip(1 - d, 0, 1)))
    return out


# =====================================================================
# The outsides: u round it, v from its foot (0) to its lip (1)
# =====================================================================
def outsides(sheet, r_):
    R = {}
    for i, n in enumerate(NAMES):
        R[n] = Region(sheet, 0, i * 64, 512, 64)

    def glaze(n, base, deep, brk, clay, drips=0, fur=False, speck=0.0, foot=0.1, light=0.12):
        q = R[n]
        u, v = q.u, q.v
        col = mix(base, deep, smooth(0.35, 0.8, q.noise(8, 2)) * 0.45)
        for _ in range(drips):
            u0, w, end = r_.random(), 0.01 + 0.012 * r_.random(), 0.2 + 0.45 * r_.random()
            du = np.abs((u - u0 + 0.5) % 1.0 - 0.5)
            col = mix(col, deep, smooth(w, w * 0.4, du) * smooth(end - 0.03, end + 0.03, v) * 0.6)
            col = mix(col, deep, smooth(1.0, 0.5, np.hypot(du / (w * 1.5), (v - end) / 0.09)) * 0.7)
        if fur:
            col = mix(col, brk, smooth(0.55, 0.9, q.noise(90, 3, 2)) * smooth(0.35, 1.0, v) * 0.5)
        if speck:
            col = mix(col, deep, specks(r_, v.shape, speck) * 0.8)
        # (thin over the lip; a broad soft light round its shoulder on one side; the glaze stopped in a fat edge, the clay bare under it)
        col = mix(col, brk, smooth(0.9, 0.985, v) * 0.85)
        col = mix(col, (1, 1, 1), np.exp(-(((u - 0.3) / 0.07) ** 2 + ((v - 0.66) / 0.17) ** 2)) * light * 2.2)
        col = mix(col, deep, np.exp(-((v - foot) / 0.03) ** 2) * 0.6)
        col = mix(col, clay, smooth(foot + 0.01, foot - 0.01, v))
        q.paint(col * (0.72 + 0.28 * smooth(0.0, 0.4, v))[..., None])

    glaze("salt", _c(0.13, 0.22, 0.52), _c(0.05, 0.08, 0.26), _c(0.62, 0.5, 0.38), _c(0.66, 0.53, 0.4), drips=9, speck=0.01, light=0.3)
    glaze("soy", _c(0.13, 0.07, 0.045), _c(0.05, 0.03, 0.02), _c(0.66, 0.34, 0.13), _c(0.5, 0.37, 0.27), drips=6, fur=True, light=0.34)
    glaze("yuzu", _c(0.12, 0.36, 0.2), _c(0.04, 0.17, 0.1), _c(0.86, 0.8, 0.62), _c(0.8, 0.68, 0.5), drips=10, speck=0.008, light=0.3)
    glaze("wasabi", _c(0.66, 0.79, 0.72), _c(0.47, 0.64, 0.57), _c(0.9, 0.94, 0.88), _c(0.76, 0.62, 0.48), light=0.3)

    # the milk's jug: white, a cobalt line round its shoulder; the milk run over the lip in thick drops
    q = R["milk"]
    u, v = q.u, q.v
    col = mix(_c(0.95, 0.94, 0.92), _c(0.84, 0.83, 0.83), smooth(0.4, 0.8, q.noise(6, 2)) * 0.5)
    col = mix(col, _c(0.16, 0.27, 0.6), ((np.abs(v - 0.3) < 0.035) | (np.abs(v - 0.19) < 0.018)).astype(np.float32) * 0.9)
    for u0, w, end in ((0.02, 0.028, 0.5), (0.085, 0.02, 0.72), (0.95, 0.018, 0.64), (0.56, 0.02, 0.7)):
        du = np.abs((u - u0 + 0.5) % 1.0 - 0.5)
        run = np.maximum(smooth(w, w * 0.75, du) * smooth(end, end + 0.02, v), smooth(1.0, 0.85, np.hypot(du / (w * 1.25), (v - end) / 0.1)))
        col = mix(col, _c(0.98, 0.87, 0.6), run)
        col = mix(col, (1, 1, 1), run * np.exp(-(((du - w * 0.3) / (w * 0.35)) ** 2)) * 0.6)
    q.paint(col * (0.78 + 0.22 * smooth(0.0, 0.35, v))[..., None])

    # the peanut's bowl: turned keyaki, the rings round it, oiled
    q = R["peanut"]
    u, v = q.u, q.v
    g = np.sin((v * 7 + q.noise(5, 2) * 1.6) * 2 * math.pi) * 0.5 + 0.5
    col = mix(_c(0.68, 0.42, 0.21), _c(0.4, 0.22, 0.1), smooth(0.45, 0.95, g) * 0.7)
    col = mix(col, _c(0.88, 0.62, 0.36), np.exp(-(((u - 0.3) / 0.09) ** 2 + ((v - 0.68) / 0.16) ** 2)) * 0.55)
    q.paint(mix(col, _c(0.36, 0.2, 0.1), smooth(0.93, 1.0, v) * 0.4) * (0.7 + 0.3 * smooth(0.0, 0.4, v))[..., None])

    # the miso's tub: cedar staves, a joint between, the bamboo hoop (its band is raised in the mesh: v 0.3 .. 0.52)
    q = R["miso"]
    u, v = q.u, q.v
    k = np.floor(u * 12)
    tone = np.array([0.0, 0.5, 0.2, 0.8, 0.35, 0.65, 0.1, 0.9, 0.45, 0.25, 0.7, 0.55], np.float32)[k.astype(int) % 12]
    grain = smooth(0.3, 0.8, q.noise(120, 2, 2))
    col = mix(mix(_c(0.83, 0.61, 0.38), _c(0.7, 0.46, 0.26), tone), _c(0.52, 0.32, 0.17), grain * 0.35)
    col = mix(col, _c(0.2, 0.11, 0.06), (np.abs((u * 12) % 1.0 - 0.5) > 0.465).astype(np.float32) * 0.8)
    hoop = ((v > 0.3) & (v < 0.52)).astype(np.float32)
    weave = 0.5 + 0.5 * np.sin((u * 30 + (v - 0.3) * 6) * 2 * math.pi)
    col = mix(col, mix(_c(0.86, 0.72, 0.42), _c(0.6, 0.45, 0.2), smooth(0.5, 0.95, weave)), hoop)
    col = mix(col, _c(0.25, 0.15, 0.07), ((np.abs(v - 0.29) < 0.012) | (np.abs(v - 0.53) < 0.012)).astype(np.float32) * 0.7)
    q.paint(col * (0.74 + 0.26 * smooth(0.0, 0.35, v))[..., None])

    # the shichimi's cup: a length of bamboo, its node a third up, green gone to straw
    q = R["shichimi"]
    u, v = q.u, q.v
    col = mix(mix(_c(0.6, 0.66, 0.3), _c(0.82, 0.74, 0.42), smooth(0.25, 0.75, q.noise(5, 2))), _c(0.45, 0.5, 0.2), smooth(0.5, 0.9, q.noise(100, 2, 2)) * 0.35)
    col = mix(col, _c(0.93, 0.89, 0.66), np.exp(-((u - 0.3) / 0.06) ** 2) * 0.55)
    col = mix(col, _c(0.36, 0.3, 0.14), np.exp(-((v - 0.36) / 0.022) ** 2) * 0.9)
    col = mix(col, _c(0.94, 0.9, 0.74), np.exp(-((v - 0.42) / 0.03) ** 2) * 0.7)
    q.paint(mix(col, _c(0.93, 0.85, 0.62), smooth(0.93, 0.97, v)) * (0.78 + 0.22 * smooth(0.0, 0.3, v))[..., None])

    # the lemon's dish: white, cobalt waves round it
    q = R["lemon"]
    u, v = q.u, q.v
    blue = _c(0.14, 0.26, 0.6)
    col = np.broadcast_to(_c(0.95, 0.95, 0.94), v.shape + (3,)).copy()
    w = np.abs(((v - 0.55) - 0.16 * np.sin(u * 20 * 2 * math.pi)))
    col = mix(col, blue, smooth(0.07, 0.04, w) * 0.85)
    col = mix(col, blue, ((np.abs(v - 0.16) < 0.03) | (v > 0.93)).astype(np.float32) * 0.85)
    q.paint(col * (0.78 + 0.22 * smooth(0.0, 0.35, v))[..., None])
    return R


# =====================================================================
# The insides, seen from above (laid on flat): what's in it to `FILL_R` of the way out, its wall and lip beyond
# =====================================================================
FILL_R = 0.8


def insides(sheet, r_):
    R = {}
    N = 170
    wall = {"salt": (_c(0.07, 0.11, 0.3), _c(0.6, 0.48, 0.36)), "soy": (_c(0.07, 0.04, 0.03), _c(0.6, 0.31, 0.13)), "milk": (_c(0.86, 0.84, 0.8), _c(0.98, 0.97, 0.95)),
            "peanut": (_c(0.34, 0.2, 0.1), _c(0.66, 0.42, 0.22)), "miso": (_c(0.42, 0.26, 0.14), _c(0.86, 0.66, 0.42)), "wasabi": (_c(0.55, 0.7, 0.62), _c(0.86, 0.93, 0.87)),
            "shichimi": (_c(0.5, 0.42, 0.22), _c(0.94, 0.87, 0.64)), "yuzu": (_c(0.06, 0.2, 0.12), _c(0.8, 0.76, 0.58)), "lemon": (_c(0.9, 0.92, 0.94), _c(0.97, 0.97, 0.96))}
    for i, n in enumerate(NAMES):
        q = R[n] = Region(sheet, 512 + (i % 3) * 171, (i // 3) * 171, N, N)
        x, y = q.u * 2 - 1, q.v * 2 - 1
        rad, ang = np.hypot(x, y), np.arctan2(y, x)
        soft, fine = q.noise(4, 4), q.noise(40, 40, 2)
        h = np.zeros_like(rad)
        if n == "salt":
            # (each crystal a little square of its own light: bright, grey between them)
            big, small = specks(r_, rad.shape, 0.5, 7), specks(r_, rad.shape, 0.7, 4)
            col = mix(_c(0.93, 0.94, 0.95), _c(1.0, 1.0, 1.0), np.clip(np.maximum(big, small * 0.8), 0, 1))
            col = mix(col, _c(0.8, 0.83, 0.89), specks(r_, rad.shape, 0.04, 4) * 0.7)
            h = big * 0.6 + small * 0.4
        elif n == "soy":
            col = mix(_c(0.16, 0.06, 0.02), _c(0.07, 0.025, 0.012), smooth(0.7, 0.0, rad))
            col = mix(col, _c(0.52, 0.22, 0.06), smooth(0.66, 0.8, rad) * 0.7)
        elif n == "milk":
            sw = np.sin(ang + rad * 11.0)
            col = mix(_c(0.99, 0.9, 0.66), _c(0.86, 0.71, 0.42), smooth(0.55, 0.98, sw) * 0.65)
            col = mix(col, _c(1.0, 0.98, 0.9), smooth(0.4, 0.95, -sw) * 0.75)
            h = sw * 2.0
        elif n == "peanut":
            bits = specks(r_, rad.shape, 0.26, 5)
            col = mix(_c(0.86, 0.66, 0.41), _c(0.72, 0.5, 0.28), soft * 0.6)
            col = mix(col, _c(0.97, 0.85, 0.62), bits * 0.8)
            col = mix(col, _c(0.5, 0.3, 0.15), specks(r_, rad.shape, 0.05, 4) * 0.8)
            h = bits * 1.4 + fine * 0.9
        elif n == "miso":
            # (the paddle's swipes: arcs drawn across it one over another, a ridge thrown up along each)
            col = mix(_c(0.72, 0.45, 0.18), _c(0.55, 0.31, 0.11), soft * 0.7)
            for cx, cy, r0, w in ((-1.0, -0.9, 1.15, 0.17), (-1.1, -0.8, 1.55, 0.15), (0.9, -1.3, 1.25, 0.14)):
                d = np.hypot(x - cx, y - cy) - r0
                groove, ridge = smooth(w, w * 0.4, np.abs(d)), np.exp(-((d - w) / 0.05) ** 2)
                col = mix(mix(col, _c(0.62, 0.36, 0.13), groove * 0.7), _c(0.93, 0.68, 0.35), ridge * 0.75)
                h = h * (1 - groove) - groove * 1.2 + ridge * 2.4
            beans = specks(r_, rad.shape, 0.03, 4)
            col = mix(col, _c(0.86, 0.62, 0.32), beans * 0.8)
            h = h * 1.2 + beans + fine * 0.7
        elif n == "wasabi":
            col = mix(_c(0.56, 0.75, 0.28), _c(0.73, 0.86, 0.45), smooth(0.35, 0.75, soft))
            col = mix(col, _c(0.36, 0.55, 0.16), specks(r_, rad.shape, 0.12, 3) * 0.7)
            col = mix(col, _c(0.88, 0.95, 0.65), specks(r_, rad.shape, 0.1, 3) * 0.7)
            h = fine * 2.6 + soft
            # (the dish's own floor round the heap: the heap's in its middle, not wall to wall)
            col = mix(col, wall[n][1] * 0.95, smooth(0.5, 0.54, rad))
            h = h * smooth(0.54, 0.5, rad)
        elif n == "shichimi":
            col = mix(_c(0.8, 0.22, 0.07), _c(0.62, 0.12, 0.04), soft * 0.8)
            for c_, f_, s_ in ((_c(0.96, 0.9, 0.74), 0.05, 4), (_c(0.08, 0.07, 0.05), 0.045, 4), (_c(0.36, 0.52, 0.16), 0.05, 4), (_c(0.98, 0.6, 0.14), 0.06, 4), (_c(0.95, 0.38, 0.15), 0.2, 4)):
                m = specks(r_, rad.shape, f_, s_)
                col = mix(col, c_, m * 0.95)
                h = h + m
            h = h * 1.2 + fine
        elif n == "yuzu":
            col = mix(_c(0.74, 0.76, 0.2), _c(0.55, 0.62, 0.14), soft * 0.8)
            col = mix(col, _c(0.28, 0.42, 0.08), specks(r_, rad.shape, 0.1, 3) * 0.85)
            col = mix(col, _c(0.98, 0.88, 0.32), specks(r_, rad.shape, 0.1, 3) * 0.85)
            h = fine * 2.2 + soft
        else:
            col = np.broadcast_to(wall[n][1], rad.shape + (3,)).copy()
            blue = _c(0.14, 0.26, 0.6)
            col = mix(col, blue, ((np.abs(rad - 0.86) < 0.018) | (np.abs(rad - 0.8) < 0.01)).astype(np.float32) * 0.85)
        # (deeper by the wall, the wall's own glaze beyond, the lip)
        if n != "lemon":
            edge = 0.99 if n == "wasabi" else FILL_R
            col = col * (1 - 0.38 * smooth(edge - 0.22, edge, rad) * (rad < edge))[..., None]
            m = smooth(edge - 0.008, edge + 0.008, rad)
            col = mix(col, mix(wall[n][0], wall[n][1], smooth(edge + 0.04, 0.95, rad)), m)
            h = h * (1 - m)
        q.paint(col, h, 1.1)
    return R


# =====================================================================
# The rest: handles, spoons, hair, the lemon, the root, the nuts
# =====================================================================
def others(sheet, r_):
    R, X, Y = {}, 512, 520

    def reg(n, x, y, w, h):
        R[n] = Region(sheet, X + x, Y + y, w, h)
        return R[n]

    # (handles and spoons, u round, v from the head (0) to the handle's end (1))
    def tool(n, i, base, dark, wet=None, bind=None, cut=0.0):
        q = reg(n, i * 42, 0, 40, 200)
        col = mix(base, dark, smooth(0.35, 0.85, q.noise(24, 3, 3)) * 0.55)
        col = mix(col, (1, 1, 1), np.exp(-((q.u - 0.3) / 0.1) ** 2) * 0.22)
        if bind is not None:
            b = ((q.v > 0.27) & (q.v < 0.4)).astype(np.float32)
            col = mix(col, mix(bind, bind * 0.45, (np.sin(q.v * 520) > 0.2).astype(np.float32)), b)
        if wet is not None:
            col = mix(col, wet, smooth(cut + 0.02, cut - 0.02, q.v + 0.02 * np.sin(q.u * 12)))
        q.paint(col)

    bamboo, bdark, wood, wdark = _c(0.85, 0.72, 0.44), _c(0.62, 0.46, 0.22), _c(0.75, 0.52, 0.29), _c(0.5, 0.31, 0.15)
    tool("soy", 0, bamboo, bdark, bind=_c(0.75, 0.1, 0.07))
    tool("milk", 1, _c(0.9, 0.82, 0.66), _c(0.74, 0.62, 0.42), bind=_c(0.14, 0.26, 0.6))
    tool("peanut", 2, wood, wdark, wet=_c(0.88, 0.7, 0.44), cut=0.12)
    tool("miso", 3, _c(0.88, 0.7, 0.45), _c(0.66, 0.46, 0.25), wet=_c(0.68, 0.42, 0.17), cut=0.22)
    tool("wasabi", 4, _c(0.96, 0.96, 0.95), _c(0.84, 0.87, 0.92), wet=_c(0.62, 0.79, 0.33), cut=0.1)
    tool("shichimi", 5, bamboo, bdark, wet=_c(0.78, 0.22, 0.08), cut=0.14)
    tool("yuzu", 6, _c(0.8, 0.82, 0.84), _c(0.52, 0.55, 0.59), wet=_c(0.72, 0.74, 0.2), cut=0.1)

    # (a brush's hair: u across, v from its tip (0) to where it's bound (1))
    for n, i, pale, dark in (("soy_hair", 0, _c(0.55, 0.35, 0.2), _c(0.09, 0.035, 0.015)), ("milk_hair", 1, _c(0.95, 0.91, 0.82), _c(1.0, 0.9, 0.64))):
        q = reg(n, 300 + i * 66, 0, 64, 64)
        st = q.noise(48, 2, 2)
        tip = smooth(0.75, 0.3, q.v + 0.14 * (st - 0.5))
        col = mix(mix(pale, pale * 0.55, smooth(0.4, 0.8, st)), mix(dark, dark * 1.4, smooth(0.5, 0.9, st)), tip)
        q.paint(col, st, 1.5)
    # (the lemon's peel: u round, v from end to end; its pores)
    q = reg("peel", 300, 66, 132, 64)
    por = specks(r_, q.u.shape, 0.12, 3)
    col = mix(_c(0.99, 0.82, 0.13), _c(0.93, 0.66, 0.06), smooth(0.35, 0.8, q.noise(5, 4)) * 0.5)
    col = mix(col, _c(1.0, 0.94, 0.5), por * 0.4)
    col = mix(col, _c(0.8, 0.72, 0.2), smooth(0.08, 0.0, np.minimum(q.v, 1 - q.v)))
    q.paint(col, -por, 1.2)
    # (cut across: the white pith, the segments, the walls between them, drops of its juice)
    def cut(n, x, y, w, peel, flesh, bright, segs):
        q = reg(n, x, y, w, w)
        a, b = q.u * 2 - 1, q.v * 2 - 1
        rad, ang = np.hypot(a, b), np.arctan2(b, a)
        k = (ang / (2 * math.pi) * segs) % 1.0
        wall_ = np.minimum(k, 1 - k) * 2 * math.pi / segs * rad
        col = mix(flesh, bright, smooth(0.45, 0.85, 0.5 + 0.5 * np.sin(rad * 34 + q.noise(24, 24, 2) * 5)) * 0.7)
        pith = _c(0.99, 0.97, 0.88)
        col = mix(col, pith, np.maximum(smooth(0.05, 0.022, wall_), np.maximum(smooth(0.12, 0.07, rad), smooth(0.8, 0.84, rad))))
        col = mix(col, peel, smooth(0.92, 0.95, rad))
        q.paint(col, smooth(0.03, 0.07, wall_) * (rad < 0.8) * 1.5, 1.4)
    cut("lemon_cut", 300, 132, 128, _c(0.98, 0.79, 0.1), _c(0.98, 0.83, 0.28), _c(1.0, 0.95, 0.6), 9)
    cut("yuzu_cut", 432, 0, 64, _c(0.95, 0.7, 0.06), _c(0.97, 0.79, 0.24), _c(1.0, 0.92, 0.55), 8)
    # (a wedge's cut face: u along it, v from its edge (0) to the peel (1))
    q = reg("wedge", 434, 66, 76, 64)
    col = mix(_c(0.99, 0.85, 0.3), _c(1.0, 0.95, 0.62), smooth(0.4, 0.8, 0.5 + 0.5 * np.sin((q.u - 0.5) * 16 * (0.3 + q.v) + q.noise(12, 12, 2) * 3)) * 0.8)
    col = mix(col, _c(0.99, 0.97, 0.88), np.maximum(smooth(0.8, 0.86, q.v), smooth(0.08, 0.03, q.v)))
    q.paint(col, q.noise(12, 12, 2), 1.0)
    # (the wasabi root's skin, knobbed with where its leaves were; and cut across)
    q = reg("root", 432, 132, 76, 64)
    scar = np.abs(np.sin((q.v * 7 + q.u * 1.0) * math.pi))
    col = mix(mix(_c(0.42, 0.56, 0.24), _c(0.6, 0.7, 0.36), scar), _c(0.27, 0.32, 0.14), smooth(0.25, 0.05, scar) * 0.8)
    q.paint(mix(col, _c(0.5, 0.42, 0.26), smooth(0.6, 0.9, q.noise(10, 10, 2)) * 0.6), scar, 2.2)
    q = reg("root_cut", 432, 198, 60, 60)
    rad = np.hypot(q.u * 2 - 1, q.v * 2 - 1)
    q.paint(mix(mix(_c(0.8, 0.9, 0.55), _c(0.65, 0.81, 0.38), smooth(0.45, 0.62, rad) * smooth(0.85, 0.7, rad)), _c(0.35, 0.45, 0.18), smooth(0.88, 0.96, rad)))
    # (a nut's halves; a crystal of the salt)
    q = reg("nut", 300, 262, 64, 40)
    q.paint(mix(_c(0.9, 0.7, 0.42), _c(0.72, 0.48, 0.24), smooth(0.3, 0.8, q.noise(14, 5, 3)) * 0.8), q.noise(14, 5, 3), 1.2)
    q = reg("crystal", 366, 262, 40, 40)
    q.paint(mix(_c(0.86, 0.89, 0.95), _c(1, 1, 1), smooth(0.3, 0.7, q.u * 0.5 + q.v * 0.5)))
    return R


# =====================================================================
# The meshes
# =====================================================================
class Mesh:
    """one object's points and faces, its UVs set as it's built; `mat` 0 the ware, 1 what's inside, 2 what's wet"""

    def __init__(self, name):
        self.name, self.bm = name, bmesh.new()
        self.uvl = self.bm.loops.layers.uv.new("UVMap")

    def v(self, p):
        return self.bm.verts.new(p)

    def f(self, vs, uvs, mat=0, smooth_=True):
        f = self.bm.faces.new(vs)
        f.material_index, f.smooth = mat, smooth_
        for lp, uv in zip(f.loops, uvs):
            lp[self.uvl].uv = uv
        return f

    def band(self, A, B, reg, va, vb, mat=0):
        n = len(A)
        for k in range(n):
            j = (k + 1) % n
            self.f((A[k], A[j], B[j], B[k]), (reg.uv(k / n, va), reg.uv((k + 1) / n, va), reg.uv((k + 1) / n, vb), reg.uv(k / n, vb)), mat)

    def cap(self, ring, uv, mat=0, smooth_=False):
        for f in ladder_fill(self.bm, ring):
            f.material_index, f.smooth = mat, smooth_
            for lp in f.loops:
                lp[self.uvl].uv = uv(lp.vert.co)

    def flat(self, A, B, uv, mat):
        n = len(A)
        for k in range(n):
            j = (k + 1) % n
            vs = (A[k], A[j], B[j], B[k])
            self.f(vs, [uv(v.co) for v in vs], mat)

    def done(self, mats, at, turn=0.0):
        """into an object standing at `at` (its origin there), turned by `turn` about its own upright"""
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        me = bpy.data.meshes.new(self.name)
        self.bm.transform(Matrix.Rotation(turn, 4, "Z"))
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        for m in mats:
            me.materials.append(m)
        o.location = at
        return o


def ring(m, r, z, shape=None, seg=SEG, dz=None):
    out = []
    for k in range(seg):
        a = 2 * math.pi * k / seg
        q = r * (shape(a) if shape else 1.0)
        out.append(m.v((q * math.cos(a), q * math.sin(a), z + (dz(a) if dz else 0.0))))
    return out


def vessel(m, out, reg, top, R, inner, floor_z, shape=None, fill=None, fill_r=None, fill_z=None, wet=False, spout=None, lip=0.006, corner=0):
    """a vessel standing at the origin's foot: `out` its outside's section (r, z) from the foot's edge to the lip's outside, over the lip and down to what's in it.
    `fill(x, y)`: how high what's in it stands over `fill_z` at (x, y); none, its floor is seen"""
    L = [0.0]
    for (r0, z0), (r1, z1) in zip(out, out[1:]):
        L.append(L[-1] + math.hypot(r1 - r0, z1 - z0))
    rings = [ring(m, r, z, shape, dz=spout if i == len(out) - 1 else None) for i, (r, z) in enumerate(out)]
    # (the foot closed across: never seen, but its ink line would open there)
    # (the ladder across begun at a `corner` of it: at the middle of a side its first rung has no width)
    turned = lambda g: g[corner:] + g[:corner]
    m.cap(turned(list(reversed(rings[0]))), lambda c: reg.uv(0.5 + c.x / 0.2, 0.02))
    for i in range(len(rings) - 1):
        m.band(rings[i], rings[i + 1], reg, L[i] / L[-1], L[i + 1] / L[-1])
    uv = lambda c: top.uv(0.5 + c.x / (2 * R), 0.5 + c.y / (2 * R))
    r1, z1 = out[-1]
    lip_in = ring(m, r1 - lip, z1 + 0.0004, shape, dz=spout)
    m.flat(rings[-1], lip_in, uv, 1)
    if fill is None:
        fl = ring(m, inner, floor_z, shape)
        m.flat(lip_in, fl, uv, 1)
        m.cap(turned(fl), uv, 1)
        return
    # (what's in it: rings of it out to the wall)
    K = 1 if wet else 3
    rows = []
    for k in range(K, 0, -1):
        rr = fill_r * k / K if K > 1 else fill_r
        g = ring(m, rr, fill_z, shape)
        for v in g:
            v.co.z += fill(v.co.x, v.co.y)
        rows.append(g)
    m.flat(lip_in, rows[0], uv, 1)
    for A, B in zip(rows, rows[1:]):
        m.flat(A, B, uv, 1)
    m.cap(rows[-1], uv, 2 if wet else 1, True)


def rod(m, p0, p1, r0, r1, reg, v0, v1, sides=6, end=True):
    """a handle from p0 to p1, a little thicker or thinner at its end"""
    p0, p1 = Vector(p0), Vector(p1)
    d = (p1 - p0).normalized()
    x = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.95 else Vector((1, 0, 0))).normalized()
    y = d.cross(x)
    A, B = ([m.v(p + (x * math.cos(2 * math.pi * k / sides) + y * math.sin(2 * math.pi * k / sides)) * r) for k in range(sides)] for p, r in ((p0, r0), (p1, r1)))
    m.band(A, B, reg, v0, v1)
    if end:
        C = [m.v(p1 + d * r1 * 0.5 + (v.co - p1) * 0.6) for v in B]
        m.band(B, C, reg, v1, 1.0)
        m.cap(C, lambda c: reg.uv(0.5, 0.99))


def frame(tip):
    """a tool's own ways: along its handle, across it, and its bowl's up"""
    d = Vector(tip).normalized()
    side = d.cross(Vector((0, 0, 1))).normalized()
    return d, side, side.cross(d).normalized()


def spoon(name, tip, reg, long, wide, deep, thick, at, mats, handle=0.006, flat=False):
    """a spoon lying along its handle: its bowl (`long` by `wide`, dished `deep`; `flat`: a paddle) about the origin, the handle to `tip`"""
    m = Mesh(name)
    d, s, u = frame(tip)
    n = 10

    def oval(k, z):
        out = []
        for i in range(n):
            a = 2 * math.pi * i / n
            # (squared off a little at the end if it's a paddle, drawn in toward the handle)
            c, q = math.cos(a), math.sin(a)
            if flat:
                c, q = math.copysign(abs(c) ** 0.6, c), math.copysign(abs(q) ** 0.75, q)
            out.append(m.v(d * (c * long * k) + s * (q * wide * k * (1 - 0.18 * c)) + u * z))
        return out
    uv = lambda c: reg.uv(0.5 + c.dot(s) / (wide * 2.6), 0.07 + c.dot(d) / (long * 2.2) * 0.1)
    rim, under = oval(1.0, 0.0), oval(0.62 if not flat else 0.94, -deep - thick)
    m.flat(rim, under, uv, 0)
    m.cap(list(reversed(under)), uv, 0, True)
    if flat:
        m.cap(rim, uv, 0)
    else:
        well = oval(0.6, -deep)
        m.flat(rim, well, uv, 0)
        m.cap(well, uv, 0, True)
    p0 = d * (long * 0.86) - u * (thick * 0.5 + (0 if not flat else thick * 0.3))
    rod(m, p0, tip, handle * 0.8, handle, reg, 0.2, 0.96)
    return m.done(mats, at)


def brush(name, tip, reg, hair, at, mats):
    """a basting brush: a flat tuft, broad at its end, bound to a flat bamboo handle"""
    m = Mesh(name)
    d, s, u = frame(tip)

    def oblong(along, wide, thick):
        return [m.v(d * along + s * (wide * a) + u * (thick * b)) for a, b in ((-1, -0.5), (-0.5, -1), (0.5, -1), (1, -0.5), (1, 0.5), (0.5, 1), (-0.5, 1), (-1, 0.5))]
    rows = [oblong(-0.03, 0.019, 0.007), oblong(-0.012, 0.024, 0.0115), oblong(0.034, 0.015, 0.0085)]
    uv = lambda c: hair.uv(0.5 + c.dot(s) / 0.056, (c.dot(d) + 0.032) / 0.068)
    m.cap(list(reversed(rows[0])), uv, 0, True)
    m.flat(rows[0], rows[1], uv, 0)
    m.flat(rows[1], rows[2], uv, 0)
    grip = [oblong(0.03, 0.0165, 0.0095), oblong(0.052, 0.0165, 0.0095), oblong(0.085, 0.008, 0.0055)]
    m.cap(list(reversed(grip[0])), lambda c: reg.uv(0.5, 0.26))
    m.band(grip[0], grip[1], reg, 0.27, 0.4)
    m.band(grip[1], grip[2], reg, 0.42, 0.55)
    end = Vector(tip).length
    last = oblong(end, 0.0075, 0.0055)
    m.band(grip[2], last, reg, 0.55, 0.97)
    m.cap(last, lambda c: reg.uv(0.5, 0.98))
    return m.done(mats, at)


def ball(m, at, r, along, reg, mat=0, seg=8, ends=(0.42, 0.42), turn=0.0, tilt=0.0, waist=0.0):
    """a rounded lump lying along x turned `turn` (a nut, half a lemon's outside): four rings, its ends closed across"""
    M = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(tilt, 4, "Y")
    rows = []
    for x, k in ((-1, ends[0]), (-0.62, 0.86), (0, 1 - waist), (0.62, 0.9), (1, ends[1])):
        rows.append([m.v(M @ Vector((x * along, r * k * math.cos(2 * math.pi * i / seg), r * k * math.sin(2 * math.pi * i / seg)))) for i in range(seg)])
    for i, (A, B) in enumerate(zip(rows, rows[1:])):
        m.band(A, B, reg, i / 4, (i + 1) / 4, mat)
    m.cap(list(reversed(rows[0])), lambda c: reg.uv(0.5, 0.02), mat, True)
    m.cap(rows[-1], lambda c: reg.uv(0.5, 0.98), mat, True)


def wedge(m, at, turn, roll, peel, flesh, R=0.04, L=0.044):
    """an eighth of a lemon: the peel round its back, its two cut faces, pointed at its ends"""
    M = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(roll, 4, "X")
    a1, seg, cols = math.radians(34), 4, 6
    rows, core = [], []
    for j in range(cols + 1):
        x = (j / cols * 2 - 1)
        s_ = max(0.16, math.sqrt(max(0.0, 1 - x * x)))
        rows.append([m.v(M @ Vector((x * L, R * s_ * math.sin(-a1 + 2 * a1 * k / seg), R * (s_ * math.cos(-a1 + 2 * a1 * k / seg) - 0.55)))) for k in range(seg + 1)])
        core.append(m.v(M @ Vector((x * L * 0.94, 0, -R * 0.55 + R * 0.1 * (1 - s_)))))
    for j in range(cols):
        for k in range(seg):
            m.f((rows[j][k], rows[j][k + 1], rows[j + 1][k + 1], rows[j + 1][k]),
                [peel.uv((k + a) / seg, (j + b) / cols) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))])
        for k in (0, seg):
            m.f((core[j], core[j + 1], rows[j + 1][k], rows[j][k]), [flesh.uv(j / cols, 0), flesh.uv((j + 1) / cols, 0), flesh.uv((j + 1) / cols, 1), flesh.uv(j / cols, 1)], 0, False)
    for j in (0, cols):
        m.f([core[j]] + rows[j][:3], [peel.uv(0.5, 0.01)] * 4)
        m.f([core[j]] + rows[j][2:], [peel.uv(0.5, 0.01)] * 4)


def build(ledge, tang, toward, z, row_at):
    """all of it: `ledge` the row's middle, `tang` along it, `toward` the way to the cook (the handles lean to him), `z` its top, `row_at` where each stands along
    it (the vessels' own names). How many of common's random numbers what stood here before took is grilledfish's to pass over"""
    kept, common.rng = common.rng, np.random.default_rng(1866)
    r_ = np.random.default_rng(18660)
    sheet = Sheet()
    OUT, TOP, ETC = outsides(sheet, r_), insides(sheet, r_), others(sheet, r_)
    common.rng = kept
    tex, nrm = image("T_Seasonings", sheet.rgb), image("T_Seasonings_N", sheet.nrm, data=True)
    WARE = pbr("SeasonWare", tex=tex, nrm=nrm, rough=0.5)
    INSIDE = pbr("PotInsideWare", tex=tex, nrm=nrm, rough=0.7)
    WET = pbr("PotInsideWet", tex=tex, rough=0.12)
    mats = [WARE, INSIDE, WET]
    at = lambda n: Vector((ledge.x, ledge.y, 0)) + tang * row_at[n]
    # (the vessels are turned half round in the game (Roasting), what's worked with them isn't: a spout or a lying root is set the other way here)
    facing = math.atan2(-toward.y, -toward.x)

    def stand(m, n):
        for v in m.bm.verts:
            v.co.z += z
        return m.done(mats, at(n), facing)

    # ---- the vessels, each as wide and as tall as what stood there
    m = Mesh("SaltPot")
    vessel(m, [(0.04, 0.0), (0.042, 0.006), (0.056, 0.03), (0.067, 0.078)], OUT["salt"], TOP["salt"], 0.0685, 0.05, 0.02, fill_r=0.055, fill_z=0.066,
           fill=lambda x, y: 0.042 * max(0.0, 1 - math.hypot(x + 0.004, y) / 0.055) ** 0.85 + 0.003 * math.sin(x * 260) * math.cos(y * 230))
    for x, y, h, s_, t in ((0.012, 0.01, 0.099, 0.0062, 0.4), (-0.016, 0.012, 0.096, 0.0054, 1.1), (0.002, -0.021, 0.092, 0.0058, 0.2), (0.03, -0.006, 0.083, 0.005, 0.8), (-0.028, -0.014, 0.083, 0.0052, 1.5)):
        M = Matrix.Translation((x, y, h)) @ Matrix.Rotation(t, 4, "Z") @ Matrix.Rotation(0.6, 4, "X")
        c = [m.v(M @ Vector((sx * s_, sy * s_, sz * s_))) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
        q = ETC["crystal"]
        for i in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            m.f([c[k] for k in i], [q.uv(0, 0), q.uv(1, 0), q.uv(1, 1), q.uv(0, 1)], 1, False)
    stand(m, "SaltPot")

    # (its pouring lip: the rim drawn out and up a little at one side, along the row)
    lipped = lambda a: 1 + 0.2 * max(0.0, math.cos(a - math.pi / 2)) ** 10
    m = Mesh("SoyPot")
    vessel(m, [(0.037, 0.0), (0.039, 0.006), (0.059, 0.036), (0.062, 0.086)], OUT["soy"], TOP["soy"], 0.064, 0.05, 0.02, shape=lipped, fill_r=0.0545, fill_z=0.0735,
           fill=lambda x, y: 0.0, wet=True, spout=lambda a: 0.004 * max(0.0, math.cos(a - math.pi / 2)) ** 10)
    stand(m, "SoyPot")

    m = Mesh("MilkJar")
    jug = lambda a: 1 + 0.16 * max(0.0, math.cos(a + math.pi / 2)) ** 8
    vessel(m, [(0.038, 0.0), (0.04, 0.005), (0.055, 0.028), (0.05, 0.058), (0.054, 0.079)], OUT["milk"], TOP["milk"], 0.056, 0.045, 0.02, shape=jug, fill_r=0.0475, fill_z=0.0655,
           fill=lambda x, y: 0.0, wet=True, spout=lambda a: 0.005 * max(0.0, math.cos(a + math.pi / 2)) ** 8)
    # (its handle, behind)
    h_ = OUT["milk"]
    pts = [Vector((0, 0.05, 0.068)), Vector((0, 0.076, 0.062)), Vector((0, 0.077, 0.038)), Vector((0, 0.05, 0.026))]
    rows = []
    for i, p in enumerate(pts):
        d = (pts[min(3, i + 1)] - pts[max(0, i - 1)]).normalized()
        s_, u_ = Vector((1, 0, 0)), d.cross(Vector((1, 0, 0)))
        rows.append([m.v(p + (s_ * math.cos(a) * 1.25 + u_ * math.sin(a)) * 0.0048) for a in (2 * math.pi * k / 6 for k in range(6))])
    for A, B in zip(rows, rows[1:]):
        m.band(A, B, h_, 0.6, 0.62)
    stand(m, "MilkJar")

    m = Mesh("PeanutBowl")
    vessel(m, [(0.044, 0.0), (0.046, 0.006), (0.069, 0.026), (0.078, 0.055)], OUT["peanut"], TOP["peanut"], 0.0795, 0.06, 0.02, fill_r=0.0635, fill_z=0.043,
           fill=lambda x, y: 0.036 * max(0.0, 1 - math.hypot(x, y - 0.004) / 0.0635) ** 0.9 + 0.0025 * math.sin(x * 170 + y * 120), lip=0.008)
    for x, y, h, t in ((0.034, 0.012, 0.0635, 0.5), (0.02, 0.036, 0.0625, 2.3), (-0.034, 0.022, 0.062, 1.2)):
        ball(m, (x, y, h), 0.0072, 0.0125, ETC["nut"], 1, seg=6, turn=t, tilt=0.3, waist=0.18)
    stand(m, "PeanutBowl")

    m = Mesh("MisoPot")
    vessel(m, [(0.05, 0.0), (0.0507, 0.018), (0.0535, 0.0195), (0.0545, 0.033), (0.0525, 0.0345), (0.055, 0.0635)], OUT["miso"], TOP["miso"], 0.056, 0.05, 0.02, fill_r=0.0465, fill_z=0.052,
           fill=lambda x, y: 0.02 * max(0.0, 1 - (math.hypot(x, y) / 0.0465) ** 2) + 0.006 * math.sin((x + y) * 90 + 0.6), lip=0.007)
    stand(m, "MisoPot")

    # (square, its corners round and lifted)
    square = lambda a: 1.0 / (abs(math.cos(a)) ** 5 + abs(math.sin(a)) ** 5) ** (1 / 5) * 0.94
    m = Mesh("WasabiDish")
    vessel(m, [(0.033, 0.0), (0.035, 0.005), (0.055, 0.0275)], OUT["wasabi"], TOP["wasabi"], 0.066, 0.034, 0.012, shape=square,
           spout=lambda a: 0.0035 * (math.sin(2 * a) ** 2), lip=0.005, corner=2)
    uv = lambda c: TOP["wasabi"].uv(0.5 + c.x / 0.132, 0.5 + (c.y - 0.008) / 0.132)
    hs = [(0.028, 0.0125), (0.0245, 0.026), (0.013, 0.039), (0.005, 0.0445)]
    # (lumpy, but for its flat top)
    rows = [[m.v((r * (1 + g * 0.09 * math.sin(3 * a + r * 200)) * math.cos(a), 0.008 + r * (1 + g * 0.09 * math.sin(4 * a)) * math.sin(a), h_1 + g * 0.0018 * math.sin(5 * a)))
             for a in (2 * math.pi * k / 10 for k in range(10))] for r, h_1, g in ((*h, 0.0 if i == 3 else 1.0) for i, h in enumerate(hs))]
    for A, B in zip(rows, rows[1:]):
        m.flat(A, B, uv, 1)
    m.cap(rows[-1], uv, 1, True)
    # (small things in a dish: no ink of their own, a line as thick as a pot's would be most of them)
    # (the root it's grated off, lying across the dish's corner, its cut end up)
    M = Matrix.Translation((-0.012, -0.032, 0.026)) @ Matrix.Rotation(0.35, 4, "Z") @ Matrix.Rotation(-0.24, 4, "Y")
    rr = []
    for x, r in ((-0.036, 0.0085), (-0.03, 0.0115), (-0.014, 0.0105), (-0.002, 0.0135), (0.014, 0.012), (0.03, 0.0145)):
        rr.append([m.v(M @ Vector((x, r * math.cos(2 * math.pi * k / 8), r * math.sin(2 * math.pi * k / 8)))) for k in range(8)])
    for i, (A, B) in enumerate(zip(rr, rr[1:])):
        m.band(A, B, ETC["root"], i / 5, (i + 1) / 5, 1)
    m.cap(list(reversed(rr[0])), lambda c: ETC["root"].uv(0.5, 0.05), 1)
    Mi = M.inverted()
    m.cap(rr[-1], lambda c: ETC["root_cut"].uv(0.5 + (Mi @ c).y / 0.03, 0.5 + (Mi @ c).z / 0.03), 1)
    stand(m, "WasabiDish")

    m = Mesh("ShichimiBowl")
    vessel(m, [(0.0435, 0.0), (0.0445, 0.015), (0.0465, 0.0175), (0.045, 0.0205), (0.046, 0.0495)], OUT["shichimi"], TOP["shichimi"], 0.0465, 0.04, 0.015, fill_r=0.0372, fill_z=0.038,
           fill=lambda x, y: 0.017 * max(0.0, 1 - math.hypot(x + 0.003, y - 0.003) / 0.0372) ** 0.8 + 0.0012 * math.sin(x * 300), lip=0.0075)
    stand(m, "ShichimiBowl")

    m = Mesh("YuzuJar")
    vessel(m, [(0.034, 0.0), (0.036, 0.006), (0.0485, 0.03), (0.0455, 0.054), (0.047, 0.0635)], OUT["yuzu"], TOP["yuzu"], 0.048, 0.04, 0.02, fill_r=0.0384, fill_z=0.053,
           fill=lambda x, y: 0.012 * max(0.0, 1 - (math.hypot(x, y) / 0.0384) ** 2) + 0.002 * math.sin(x * 150) * math.sin(y * 170))
    # (a slice of the fruit leant in it)
    M = Matrix.Translation((-0.012, -0.012, 0.0725)) @ Matrix.Rotation(0.7, 4, "Z") @ Matrix.Rotation(0.42, 4, "Y")
    q = ETC["yuzu_cut"]
    a_, b_ = ([m.v(M @ Vector((0.0215 * math.cos(2 * math.pi * k / 12), 0.0215 * math.sin(2 * math.pi * k / 12), zz))) for k in range(12)] for zz in (-0.0025, 0.0025))
    m.flat(a_, b_, lambda c: q.uv(0.97, 0.5), 0)
    Mj = M.inverted()
    disc = lambda c: q.uv(0.5 + (Mj @ c).x / 0.0445, 0.5 + (Mj @ c).y / 0.0445)
    m.cap(list(reversed(a_)), disc)
    m.cap(b_, disc)
    stand(m, "YuzuJar")

    m = Mesh("LemonDish")
    vessel(m, [(0.038, 0.0), (0.04, 0.004), (0.071, 0.0225)], OUT["lemon"], TOP["lemon"], 0.0715, 0.042, 0.008, lip=0.005)
    stand(m, "LemonDish")

    # ---- the lemon: three wedges and a half, and the wedge on top that's picked up
    m = Mesh("LemonWedges")
    for x, y, t, roll in ((0.022, 0.026, 0.35, 0.55), (0.03, -0.018, -1.15, -0.5), (-0.004, -0.036, 2.9, 0.5)):
        wedge(m, (x, y, 0.0315), t, roll, ETC["peel"], ETC["wedge"], 0.034, 0.038)
    # (the half: cut side up and toward him)
    H = Matrix.Translation((-0.031, 0.012, 0.0335)) @ Matrix.Rotation(-0.3, 4, "X") @ Matrix.Rotation(-0.22, 4, "Y")
    rows = [[m.v(H @ Vector((r * math.cos(2 * math.pi * k / 14), r * math.sin(2 * math.pi * k / 14), h))) for k in range(14)] for r, h in ((0.011, -0.027), (0.022, -0.021), (0.0305, -0.007), (0.0325, 0.008))]
    for i, (A, B) in enumerate(zip(rows, rows[1:])):
        m.band(A, B, ETC["peel"], 0.1 + i * 0.25, 0.35 + i * 0.25)
    m.cap(list(reversed(rows[0])), lambda c: ETC["peel"].uv(0.5, 0.05), 0, True)
    Hi = H.inverted()
    m.cap(rows[-1], lambda c: ETC["lemon_cut"].uv(0.5 + (Hi @ c).x / 0.067, 0.5 + (Hi @ c).y / 0.067))
    for v in m.bm.verts:
        v.co.z += z
    m.done(mats, at("LemonDish"), facing)
    m = Mesh("LemonWedge")
    wedge(m, (0, 0, 0), 0.0, 0.35, ETC["peel"], ETC["wedge"], 0.04, 0.044)
    m.done(mats, at("LemonDish") + Vector((0, 0, z + 0.068)), math.atan2(tang.y, tang.x) + 0.5)

    # ---- what's worked with them, each standing in its own (its head the origin), leaning on the lip toward him, its own length
    def tip(rise, lean, side):
        return toward * lean + tang * side + Vector((0, 0, rise))
    head = lambda n, h, dx=0.0, dy=0.0: at(n) + tang * dx + toward * dy + Vector((0, 0, z + h))
    m = Mesh("SaltPinch")
    # (salt's taken with the fingers: a mark where they go in, under the heap's top)
    ball(m, (0, 0, 0), 0.006, 0.006, ETC["crystal"], mat=1, seg=6)
    m.done(mats, head("SaltPot", 0.09))
    brush("SoyBrush", tip(0.25, 0.12, -0.03), ETC["soy"], ETC["soy_hair"], head("SoyPot", 0.063), mats)
    brush("MilkBrush", tip(0.19, 0.12, 0.03), ETC["milk"], ETC["milk_hair"], head("MilkJar", 0.06), mats)
    spoon("PeanutSpoon", tip(0.105, 0.13, -0.045), ETC["peanut"], 0.027, 0.02, 0.0075, 0.0035, head("PeanutBowl", 0.072, 0, 0.022), mats, 0.0068)
    spoon("MisoSpoon", tip(0.15, 0.1, 0.035), ETC["miso"], 0.034, 0.0205, 0.0, 0.0065, head("MisoPot", 0.066), mats, 0.0072, flat=True)
    spoon("WasabiSpoon", tip(0.06, 0.1, -0.03), ETC["wasabi"], 0.021, 0.0145, 0.006, 0.0025, head("WasabiDish", 0.045, 0, 0.022), mats, 0.0052)
    spoon("ShichimiSpoon", tip(0.1, 0.095, 0.03), ETC["shichimi"], 0.026, 0.0115, 0.004, 0.0025, head("ShichimiBowl", 0.052, 0, 0.008), mats, 0.0048)
    spoon("YuzuSpoon", tip(0.12, 0.085, -0.035), ETC["yuzu"], 0.019, 0.0135, 0.005, 0.002, head("YuzuJar", 0.064, 0, 0.01), mats, 0.0042)
    return mats
