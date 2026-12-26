"""The food waste drum before the shop (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」): what the customers left, scraped into the
food bin by the sink (blender/sink.py's SinkFood), is carried out to it in its bag by the stock keeper, poured out of the bag into it and the
bag folded up and kept for the rubbish (Taiwan's rule: food waste in, never its plastic bag). It stands on the front gravel beside the recycling
bins, toward the door (guestbar/foodDrum).

Its shape (item 1930, the owner's 「然後廚餘桶的造型得重作。」): the big blue pail that stands at the back door of every eating house here and in
Japan (丸型ペール 90 size: 52 cm across its rim, 72 cm tall with its lid): narrow at its foot and wide at its rim, a deep collar and a thick
rolled lip, a bail each side to lock its lid down with; its lid domed in pleats like a paper case, a big loop on top to take it by. (Till then: a
straight drum with a flat lid, hoops, staves and clasps on it (item 1863), a wire frame round it for its pedal.)

It stands on the ground on its own foot (item 1937, the owner's 「廚餘桶有踏板很好，但下面的輪子與背後的推把可以不用，且設計不自然。」: it had been set in a
grey stand on four casters, a steel post up its back to its lid's hinge, that read as a trolley's handle), as a pedal pail's made: its foot a
round plinth, the pedal in a notch in the front of it (item 1704, 「廚餘桶要有腳踏板」), the lid's hinge a small block moulded on under the rim
behind; what the pedal works is up inside its double wall, nothing of it to be seen.

What it's made of (item 1944, the owner's 「廚餘桶的標示文字有點過大，可以對標旁邊的，然後可以有點鐵的質感，顏色飽和度淡些。」): the same shape in sheet iron, pressed in
flutes between two rolled hoops, enamelled a greyed blue: a fine orange peel in the paint, the sheet not quite true, the iron bare and bright on
the hoops' crests, the rolled rim, the bails, the loop and the tread where hands and feet and the truck take it (no more than daily use makes it: no
rust). Its sticker is the recycling bins' own beside it (blender/recyclecart.py): the same band, the same letters, the same small line at its foot.

Its nodes, in the game's frame (y up, its front toward +z, its foot's middle at the origin; metres):
- "FoodDrumBody": the pail (turned on 20 sides, open: its inside down to the floor the food lies on), its foot with the pedal's notch, its
  bails, the hinge's block and cheeks.
- "FoodDrumLid": its lid, its origin on the hinge's line (along x) behind it.
- "FoodDrumPedal": the pedal and its arm in through the notch, its origin on the lever's pivot.
- "FoodDrumWordFront" (item 1703): the sticker on its front, laid on the pail's faces (the body's child); "FoodDrumWordLid": the card on the plate
  on its lid (the lid's child). Both in one picture (FoodDrumPrint) with a band for each of the page's languages (zh, ja, en: common.py's
  lang_stack); the game shows the page's by the picture's offset (game/world/printLang).
- "FoodDrumHeap": what's in it: a low lumpy heap of scraps (rice, fish, greens, lemon, a chilli), its picture painted flat as the shop's
  cartoon pictures are; its origin at its foot's middle: the game lifts it as it fills (none in it: hidden).
Its pictures (FoodDrumPaint: the pail round and up at the foot, the lid from above, the small parts; its relief and what's bare iron the same way),
its wear as light as everyday use makes it (binwear.py; item 1892, the owner's 「舊化感太強了，看起來就像廢墟」); all of it one material.

Run:
    blender -b --factory-startup --python blender/fooddrum.py -- <project path> [preview.png]
"""
import math
import os
import random
import sys
import tempfile

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
import binwear as bw  # noqa: E402
from textmask import text_mask  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1553)
RND = random.Random(1553)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def lin(h):
    """a colour as written (sRGB hex) as Blender's linear one"""
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# ---------------------------------------------------------------- sizes (metres)
SEG = 20
# (the pail's outside from the ground up: its foot's round edge, the foot, in to its wall, out to the collar, the collar, out to the rim, the
# rim's rolled lip; then in over it and down its inside to the floor the food lies on)
PROF = [(0.1925, 0.000), (0.1980, 0.006), (0.2005, 0.094), (0.1915, 0.103), (0.2295, 0.500), (0.2415, 0.509), (0.2450, 0.571), (0.2595, 0.580), (0.2615, 0.611),
        (0.2500, 0.624), (0.2380, 0.618), (0.2060, 0.380)]
INSIDE_FROM = 9           # the bands from this ring on are its inside
FOOT = (1, 2)             # its foot's upright side
PANEL = (3, 4)            # its wall, that the label's on
# (the notch the pedal's in, in the front of its foot: the two sides at its front from the ground to `top`, `r` in from the middle)
NOTCH = dict(top=0.078, r=0.158)
RIM_TOP = 0.624
FLOOR_Y = 0.380
# (its lid from the inside of its skirt up: the skirt, the round of its brim, its ledge; then the pleats (PLEAT: how far each corner's up or
# down by turns), and the level round its loop stands on)
LID = [(0.2660, 0.630), (0.2660, 0.612), (0.2780, 0.612), (0.2810, 0.636), (0.2700, 0.647), (0.2430, 0.650), (0.2220, 0.6605), (0.1180, 0.6925), (0.1040, 0.6950)]
PLEAT = {6: 0.0065, 7: 0.0045}
LID_FLAT = 0.6950
LOOP = dict(foot=0.086, top=0.068, high=0.040, bar=0.018, leg=0.032, deep=0.017)        # (its loop: half its length, how high, its bar's thick, its legs' and half its depth)
# (the plate the word's on, over the pleats before the loop: z from, to; half its width there; its slope's the pleats')
PLATE_Z, PLATE_W, SLOPE = (0.140, 0.212), (0.084, 0.095), (0.6925 - 0.6605) / (0.2220 - 0.1180)
plate_y = lambda z: 0.6605 + 0.0105 + (0.2220 - z) * SLOPE                      # noqa: E731
# (the pedal (game/service/drumPedal, the same numbers): its arm on one pivot (y, z) under the pail's floor, the tread's middle PEDAL_FRONT forward
# of it, its front and back edges, its top and underside over and under the pivot's line, half its width; the lid's hinge (y, z))
PEDAL_PIVOT = (0.058, 0.030)
PEDAL_FRONT, PEDAL_EDGE, PEDAL_BACK_EDGE, PEDAL_TOP, PEDAL_UNDER = 0.234, 0.276, 0.192, 0.011, 0.010
PEDAL_HALF = 0.080
HINGE = (0.628, -0.300)

# ---------------------------------------------------------------- its picture (1024 x 768, rows from the bottom): the pail round it (from its
# back, its front in the middle: BAND's 1008 for its way round) and up it; the lid from above; the small parts (TRIM: x, y, w, h)
PW, PH = 1024, 768
BAND, BAND_Y0, BAND_Y1 = (8, 4, 1008, 372), 0.0, 0.628
LID_AT, LID_REACH = (8, 384, 372, 372), 0.310
TRIM = {"inner": (392, 384, 380, 60), "black": (392, 452, 240, 60), "steel": (640, 452, 132, 60), "bail": (392, 516, 200, 22),
        "pedal": (392, 544, 260, 92), "skirt": (392, 644, 616, 24), "plate": (392, 676, 260, 84)}
PAINT = np.zeros((PH, PW, 3), np.float32) + bw.srgb("#1d1e20")
# (which way its surface leans, off its own face; how rough it is and how much of it's bare iron: the glTF's green and blue)
LEANS = np.zeros((PH, PW, 3), np.float32) + np.array((0.5, 0.5, 1.0), np.float32)
SKIN = np.zeros((PH, PW, 3), np.float32) + np.array((1.0, 0.6, 0.0), np.float32)
BLUE, PALE, MUD, PAPER, INK = bw.srgb("#546674"), bw.srgb("#dfe8ee"), bw.srgb("#7b6749"), bw.srgb("#f4f2eb"), bw.srgb("#34343a")
IRON, UNDER = bw.srgb("#aab0b3"), bw.srgb("#3d4a54")       # (the iron rubbed bright; the dark edge of the paint round it)
SOUP2 = bw.srgb("#5d3a1e")
RAD = 0.232                              # (its middle radius: metres round it in the picture)
PAINT_ROUGH, IRON_ROUGH = 0.35, 0.34
SHEEN = 0.5                             # (the enamel on it: how much of a metal it looks, the iron under it showing in its shine; all the paint, no metal at all, it looked moulded)


def lay_in(at, p_, high=None, step=(1.0, 1.0), rough=None, iron=None, much=1.0, sheen=SHEEN):
    """a part of its pictures: its colour; its relief (`high`, metres; `step` a pixel's metres across and up), as `much`; how rough; how much of it's bare iron, and the rest a metal by `sheen`"""
    x0, y0, w, h = at
    spot = (slice(y0 - 1, y0 + h + 1), slice(x0 - 1, x0 + w + 1))
    grown = lambda q: np.pad(q, ((1, 1), (1, 1)) + ((0, 0),) * (q.ndim - 2), mode="edge")      # noqa: E731
    PAINT[spot] = grown(p_)
    if high is not None:
        gy, gx = np.gradient(high)
        n_ = np.stack([-gx / step[0] * much, -gy / step[1] * much, np.ones_like(high)], -1)
        LEANS[spot] = grown((n_ / np.linalg.norm(n_, axis=-1, keepdims=True) * 0.5 + 0.5).astype(np.float32))
    iron = np.zeros(p_.shape[:2], np.float32) if iron is None else np.clip(iron, 0, 1)
    rough = np.full(p_.shape[:2], PAINT_ROUGH, np.float32) if rough is None else rough
    SKIN[spot] = grown(np.stack([np.ones_like(iron), rough * (1 - iron) + IRON_ROUGH * iron, np.maximum(iron, sheen)], -1).astype(np.float32))


def bared(pic, m, edge):
    """the paint worn through to the iron (`m` 0..1), its edge a dark line of what's under the paint (`edge` 0..1 round it)"""
    return bw.over(bw.over(pic, UNDER, np.clip(edge - m, 0, 1) * 0.55), IRON, m)


def worn(d, X, Y, k, wide, much):
    """(the iron bare along an edge `d` from it, the paint's edge round it): a thin bright line that swells and thins out along it, gone here and there
    (`much` 0 nearly none of its length, 1 nearly all), at its widest `wide` either side"""
    n_ = 0.82 * bw.noise(X, Y, 0.085, k, 3) + 0.18 * bw.noise(X, Y, 0.016, k + 7, 2)
    a_ = np.clip((n_ - 0.66 + 0.36 * much) / 0.34, 0, 1)
    cover = lambda w_: np.clip((w_ - np.abs(d)) / 0.0022 + 0.45, 0, 1) * bw.ease(0.0, 0.14, a_)      # noqa: E731
    return cover(wide * a_), cover(wide * a_ + 0.0010)


# (the orange peel of sprayed enamel, and the sheet's own dints: metres off true)
peel = lambda X, Y, k: 0.00020 * bw.noise(X, Y, 0.0085, k, 2) + 0.00110 * bw.noise(X, Y, 0.115, k + 1, 2)      # noqa: E731


def trim_uv(name, u, v):
    x0, y0, w, h = TRIM[name]
    return ((x0 + 0.5 + min(1.0, max(0.0, u)) * (w - 1)) / PW, (y0 + 0.5 + min(1.0, max(0.0, v)) * (h - 1)) / PH)


def rounded(X, Y, cx, cy, hw, hh, r):
    """how far outside a round-cornered card a place is (metres; under 0 in it)"""
    qx, qy = np.abs(X - cx) - hw + r, np.abs(Y - cy) - hh + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


# (the pail: X metres round it from its front, - to its left as one faces it)
X, Y = bw.grid(-math.pi * RAD, math.pi * RAD, BAND_Y0, BAND_Y1, BAND[3], BAND[2])
PX = (2 * math.pi * RAD / BAND[2], (BAND_Y1 - BAND_Y0) / BAND[3])
dr = np.zeros(X.shape + (3,), np.float32) + BLUE
dr = dr * (0.97 + 0.06 * bw.noise(X, Y, 0.14, 1, 4))[..., None]
dr = bw.faded(dr, X, Y, 2, 0.62, 0.14)
ys = {n_: PROF[i][1] for n_, i in dict(foot=2, wall0=3, wall=4, collar=5, collar1=6, lip=7, lip1=8).items()}
# (pressed in its wall: ten shallow flutes, round-ended, between two rolled hoops, over the sticker and under it; the seam of its collar)
HOOPS = (0.1500, 0.4520)
LABEL = dict(cy=0.301, hw=0.135, hh=0.100, r=0.016)
up = bw.ease(HOOPS[0] + 0.012, HOOPS[0] + 0.030, Y) * (1 - bw.ease(HOOPS[1] - 0.030, HOOPS[1] - 0.012, Y))
FLUTES = [(k + 0.5) * 2 * math.pi / 10 for k in range(10)]
arc = lambda a: ((X / RAD - a + math.pi) % (2 * math.pi) - math.pi) * RAD      # noqa: E731
high = peel(X, Y, 90)
dark = np.zeros_like(X)
for a in FLUTES:
    d = np.abs(arc(a))
    high = high - 0.0034 * up * (1 - bw.ease(0.013, 0.030, d))
    dark = np.maximum(dark, 0.20 * up * np.exp(-((d - 0.0205) / 0.0055) ** 2))
for y_ in HOOPS:
    d = np.abs(Y - y_)
    high = np.maximum(high, 0.0046 * np.sqrt(np.clip(1 - (d / 0.0085) ** 2, 0, 1)))
    dark = np.maximum(dark, 0.36 * np.exp(-((d - 0.0105) / 0.0026) ** 2))
dark = np.maximum(dark, 0.50 * bw.shade(ys["wall"] + 0.002 - Y, 0.018))
dark = np.maximum(dark, 0.55 * bw.shade(ys["lip"] + 0.001 - Y, 0.012) * (Y > ys["collar"]))
dark = np.maximum(dark, 0.46 * bw.shade(Y - ys["wall0"], 0.014))
dark = np.maximum(dark, 0.34 * bw.shade(Y, 0.016))
dr = dr * (1 - dark)[..., None]
# (washed down: limescale's pale runs, faint; the iron bare where the hoops, the collar, the rim and the foot are knocked and rubbed; scored a little)
run = np.maximum(bw.rain(X, Y, ys["collar"], 6, 0.22, 0.012, 0.44), 0.8 * bw.rain(X, Y, ys["lip"], 7, 0.05, 0.012, 0.42))
dr = bw.over(dr, bw.srgb("#b9c4cb"), run * 0.13)
bare, brim = np.zeros_like(X), np.zeros_like(X)
for q, (yy, wide, much) in enumerate(((HOOPS[0], 0.0042, 0.72), (HOOPS[1], 0.0048, 0.95), (0.5115, 0.0030, 0.40), (0.6010, 0.0060, 0.95), (0.0960, 0.0036, 0.55), (0.0040, 0.0040, 0.60))):
    m_, e_ = worn(Y - yy, X, Y, 20 + q, wide, much)
    bare, brim = np.maximum(bare, m_), np.maximum(brim, e_)
cut_ = bw.scratches(X, Y, 30, 18, (-0.7, 0.7, 0.13, 0.56), (0.015, 0.055), 0.0009)
bare = np.maximum(bare, 0.75 * cut_)
# (the bails' two feet: the paint gone from the collar where they swing against it)
for sx in (-1, 1):
    d = np.hypot((np.abs(arc(sx * math.pi / 2)) - 0.066) / 1.0, (Y - 0.545) / 1.7)
    m_ = bw.ease(0.012, 0.006, d + 0.006 * bw.noise(X, Y, 0.02, 45, 3))
    bare, brim = np.maximum(bare, m_), np.maximum(brim, bw.ease(0.0145, 0.0085, d + 0.006 * bw.noise(X, Y, 0.02, 45, 3)))
dr = bared(dr, bare, brim)
dust = bw.mud(X, Y, 31, 0.08, 0.34)
dr = bw.over(dr, MUD, dust)
lay_in(BAND, dr, high - 0.00022 * bare, PX, PAINT_ROUGH + 0.10 * (bw.noise(X, Y, 0.06, 47, 4) - 0.5) + 0.12 * run + 0.45 * dust, bare * (1 - dust))

# (the lid from above: a little dust, its ledge dark under the pleats' foot, the pleats' valleys darker, the iron bare on its brim and here and there along a ridge)
X, Z = bw.grid(-LID_REACH, LID_REACH, -LID_REACH, LID_REACH, LID_AT[3], LID_AT[2])      # (up the picture: toward its back)
F, R_ = -Z, np.hypot(X, Z)
ld = np.zeros(X.shape + (3,), np.float32) + BLUE * 1.04
ld = ld * (0.98 + 0.04 * bw.noise(X, Z, 0.16, 50, 4))[..., None]
turn = (np.arctan2(X, F) / (2 * math.pi) * SEG) % 2.0                                  # (0 on a pleat's ridge, 1 in its valley, 2 the next ridge)
fold = np.clip((R_ - 0.110) / 0.02, 0, 1) * np.clip((0.236 - R_) / 0.014, 0, 1)
ld *= (1 - 0.24 * fold * np.exp(-((turn - 1.0) / 0.13) ** 2))[..., None]
ld = bw.over(ld, bw.srgb("#cfd9df"), 0.09 * bw.ease(0.38, 0.68, bw.noise(X, Z, 0.2, 51, 4)))
ld *= (1 - np.maximum(0.32 * bw.shade(R_ - 0.2410, 0.015), 0.24 * np.exp(-((R_ - 0.1045) / 0.006) ** 2)))[..., None]
bare, brim = worn(R_ - 0.2705, X, Z, 53, 0.0056, 0.95)
ridge = fold * np.minimum(turn, 2 - turn) * R_ * 2 * math.pi / SEG                      # (how far off its ridge, metres)
m_, e_ = worn(np.where(fold > 0.6, ridge, 1.0), X, Z, 55, 0.0020, 0.55)
bare, brim = np.maximum(bare, m_), np.maximum(brim, e_)
bare = np.maximum(bare, 0.75 * bw.scratches(X, Z, 57, 12, (-0.2, 0.2, -0.2, 0.2), (0.02, 0.07), 0.0009))
lay_in(LID_AT, bared(ld, bare, brim), peel(X, Z, 92) - 0.00022 * bare, (2 * LID_REACH / LID_AT[2],) * 2,
       PAINT_ROUGH + 0.03 + 0.12 * (bw.noise(X, Z, 0.07, 58, 4) - 0.5), bare)
# (the lid's skirt, its loop and its tongue: the paint, gone along the skirt's edge and off the loop's bar where it's lifted by, at the strip's top)
X, Y = bw.grid(-0.8, 0.8, 0, 0.05, TRIM["skirt"][3], TRIM["skirt"][2])
sk = np.zeros(X.shape + (3,), np.float32) + BLUE * 0.99
sk = sk * (0.98 + 0.04 * bw.noise(X, Y, 0.12, 60, 3))[..., None]
m_, e_ = worn(Y - 0.026, X, Y, 61, 0.0036, 0.62)
held = np.exp(-(X / 0.052) ** 6) * bw.ease(0.0395, 0.0440, Y) * bw.ease(0.34, 0.46, bw.noise(X, Y, 0.030, 62, 4) + 0.10)
lay_in(TRIM["skirt"], bared(sk, np.maximum(m_, held), np.maximum(e_, held)), iron=np.maximum(m_, held))
X, Y = bw.grid(0, 1.4, 0, 1, 60, 380)
inn = (np.zeros(X.shape + (3,), np.float32) + bw.srgb("#5c676e")) * np.select([Y > 0.7, Y > 0.35], [1.0, 0.78], 0.58)[..., None].astype(np.float32)
lay_in(TRIM["inner"], bw.over(inn, SOUP2, 0.30 * bw.ease(0.42, 0.6, bw.noise(X, Y * 0.25, 0.1, 63, 4)) * (1.1 - 0.6 * Y)), rough=np.full(X.shape, 0.62, np.float32), iron=np.full(X.shape, 0.35, np.float32), sheen=0)
X, Y = bw.grid(0, 0.8, 0, 0.2, 60, 240)
bk = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#242527")
lay_in(TRIM["black"], bw.over(bk, bw.srgb("#6d6e70"), 0.25 * bw.scratches(X, Y, 65, 8, (0, 0.8, 0, 0.2), (0.02, 0.09))), rough=np.full(X.shape, 0.75, np.float32), sheen=0)
X, Y = bw.grid(0, 0.3, 0, 0.14, 60, 132)
stl = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#a9afb3")
stl = bw.over(stl, bw.srgb("#878e92"), 0.25 * bw.ease(0.56, 0.68, bw.noise(X, Y, 0.035, 66, 4)))
lay_in(TRIM["steel"], bw.over(stl, bw.srgb("#e2e5e6"), 0.40 * bw.scratches(X, Y, 67, 6, (0, 0.3, 0, 0.14), (0.02, 0.06))), iron=np.full(X.shape, 0.92, np.float32))
# (the pedal: the pail's paint, four black rubber ribs across its tread; the paint gone between them where feet go, and along its front edge)
PEDAL_LONG = PEDAL_EDGE - PEDAL_BACK_EDGE
X, Y = bw.grid(-0.1, 0.1, 0, PEDAL_LONG, 92, 260)
pd = np.zeros(X.shape + (3,), np.float32) + BLUE * 0.96
bar_ = rounded(X, (Y - 0.009) % 0.0165, 0.0, 0.00825, 0.060, 0.0050, 0.0046)
on_ = (Y > 0.009) & (Y < 0.009 + 4 * 0.0165)
rib = (bar_ < 0) & on_
feet = np.exp(-((X - 0.012) / 0.052) ** 4) * bw.ease(0.36, 0.56, bw.noise(X, Y, 0.026, 71, 4) + 0.06)
m_, e_ = worn(Y - 0.0035, X, Y, 73, 0.0030, 0.80)
bare = np.maximum(feet, m_) * ~rib
pd = np.where(rib[..., None], bw.srgb("#232427"), bared(pd, bare, np.maximum(feet, e_)))
lay_in(TRIM["pedal"], pd, rough=np.where(rib, 0.8, PAINT_ROUGH).astype(np.float32), iron=bare, sheen=np.where(rib, 0, SHEEN))
# (the bails: bent iron rod, zinc-grey, brightest where a hand's round them)
X, Y = bw.grid(-0.09, 0.09, 0, 0.05, 22, 200)
gp = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#8b9296")
gp = bw.over(gp, bw.srgb("#6f777b"), 0.45 * bw.ease(0.45, 0.65, bw.noise(X, Y, 0.022, 74, 4)))
lay_in(TRIM["bail"], bw.over(gp, IRON, 0.75 * np.exp(-(X / 0.045) ** 4)), rough=np.full(X.shape, 0.42, np.float32), iron=np.full(X.shape, 0.95, np.float32))
# (the plate on its lid, under its card)
X, Y = bw.grid(-0.139, 0.139, 0, 0.126, 84, 260)
lay_in(TRIM["plate"], np.zeros(X.shape + (3,), np.float32) + PAPER)


def kept(name, q, data, fine):
    """a picture as it goes out (a WebP already, `fine` its quality: the exporter hands it on as it is; at the exporter's own the orange peel was gone)"""
    raw = image(name + "_raw", np.clip(q, 0, 1).astype(np.float32), data=data)
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, name + ".webp")
        raw.filepath_raw, raw.file_format = path, "WEBP"
        raw.save(quality=fine)
        bpy.data.images.remove(raw)
        img = bpy.data.images.load(path)
        img.name = name
        if data:
            img.colorspace_settings.name = "Non-Color"
        img.pack()
    return img


def iron_paint():
    """its material: its colours, its relief, and how rough and how much bare iron it is (one picture: the glTF's green and blue)"""
    m = bpy.data.materials.new("FoodDrumPaint")
    m.use_nodes = True
    nt = m.node_tree
    b_ = nt.nodes["Principled BSDF"]
    half = lambda q: q.reshape(PH // 2, 2, PW // 2, 2, -1).mean(axis=(1, 3))      # noqa: E731
    pics = [nt.nodes.new("ShaderNodeTexImage") for _ in range(3)]
    for n_, (name, q, data, fine) in zip(pics, (("FoodDrumPaint", PAINT, False, 82), ("FoodDrumRelief", LEANS, True, 92), ("FoodDrumSkin", half(SKIN), True, 82))):
        n_.image = kept(name, q, data, fine)
    nt.links.new(pics[0].outputs["Color"], b_.inputs["Base Color"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(pics[1].outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], b_.inputs["Normal"])
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(pics[2].outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], b_.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], b_.inputs["Metallic"])
    return m


M = {
    "paint": iron_paint(),
}
parts = []


def link(name, bm, mats, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for m in mats:
        o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = smooth
    parts.append(o)
    return o


def rings_of(bm, prof, seg, wob=0.0, rise=0.0):
    """a ring of verts for each (radius, height) of `prof`, round the upright axis (the game's frame, through P); `wob` pushes each point in
    or out by up to that of its radius and up or down by up to `rise` (a heap's lumps)"""
    out = []
    for (r, h) in prof:
        ring = []
        for k in range(seg):
            a = k / seg * 2 * math.pi
            rr = r * (1 + RND.uniform(-wob, wob))
            hh = h + RND.uniform(-rise, rise)
            ring.append(bm.verts.new(P(rr * math.sin(a), hh, rr * math.cos(a))))
        out.append(ring)
    return out


def band(bm, r0, r1, seg, mat=0):
    fs = []
    for k in range(seg):
        k2 = (k + 1) % seg
        f = bm.faces.new((r0[k], r0[k2], r1[k2], r1[k]))
        f.material_index = mat
        fs.append(f)
    return fs


def add_box(bm, c, size, mat=0):
    """a box (the game's frame: centre, size) into `bm`, its faces given `mat`"""
    cx, cy, cz = c
    sx, sy, sz = (s / 2 for s in size)
    vs = [bm.verts.new(P(cx + dx * sx, cy + dy * sy, cz + dz * sz)) for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]
    idx = ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))
    for q in idx:
        f = bm.faces.new([vs[i] for i in q])
        f.material_index = 0
        lay_uv(f, mat)
    return vs


def lay_uv(f, name):
    """a small part's face laid in its place in the picture (TRIM), by where it is"""
    f[KIND] = list(TRIM).index(name) + 1


def side_uv(x, y, z, a_near=None):
    """the drum's picture's place of a point on its side: round it from its back, its front in the middle, up it"""
    a = math.atan2(x, z)
    if a_near is not None:          # (the same turn of it as its face's middle: no face run back across the picture)
        a += 2 * math.pi * round((a_near - a) / (2 * math.pi))
    x0, y0, w, h = BAND
    return ((x0 + 0.5 + min(1.0, max(0.0, a / (2 * math.pi) + 0.5)) * (w - 1)) / PW, (y0 + 0.5 + min(1.0, max(0.0, (y - BAND_Y0) / (BAND_Y1 - BAND_Y0))) * (h - 1)) / PH)


def paint_uv(bm):
    """every face's places in the picture: a small part's by its kind (add_box, lay_uv); else by `ZONE` (1 the drum's side, 2 the lid from above, 3
    the lid's skirt, 4 the inside)"""
    uvl_ = bm.loops.layers.uv.verify()
    names = list(TRIM)
    for f in bm.faces:
        f.normal_update()
        c_ = f.calc_center_median()
        am = math.atan2(c_.x, -c_.y)
        for lp in f.loops:
            co = lp.vert.co
            x, y, z = co.x, co.z, -co.y
            if f[KIND]:
                n_ = names[f[KIND] - 1]
                if n_ == "pedal":
                    uv = trim_uv("pedal", x / 0.2 + 0.5, (PEDAL_PIVOT[1] + PEDAL_EDGE - z) / PEDAL_LONG)
                elif n_ == "plate":
                    uv = trim_uv("plate", x / 0.278 + 0.5, (PLATE_Z[1] - z) / (PLATE_Z[1] - PLATE_Z[0]))
                elif n_ == "bail":
                    uv = trim_uv("bail", z / 0.18 + 0.5, (y - 0.45) / 0.12)
                elif n_ == "steel":
                    uv = trim_uv("steel", (abs(x) * 2.9 + z * 1.7) % 1.0, (y * 1.9) % 1.0)
                elif n_ == "skirt":
                    uv = trim_uv("skirt", x / 1.6 + 0.5, (y - 0.600) / 0.14)
                else:
                    uv = trim_uv(n_, (x * 1.2 + z * 0.4 + 0.5) % 1.0, (y * 4.0 + z * 1.1) % 1.0 * 0.8 + 0.1)
            elif f[ZONE] == 2:
                x0, y0, w, h = LID_AT
                uv = ((x0 + (x / LID_REACH * 0.5 + 0.5) * w) / PW, (y0 + (-z / LID_REACH * 0.5 + 0.5) * h) / PH)
            elif f[ZONE] == 3:
                a = math.atan2(x, z)
                a += 2 * math.pi * round((am - a) / (2 * math.pi))
                uv = trim_uv("skirt", a / (2 * math.pi) + 0.5, (y - 0.610) / 0.05)
            elif f[ZONE] == 4:
                a = math.atan2(x, z)
                a += 2 * math.pi * round((am - a) / (2 * math.pi))
                uv = trim_uv("inner", a / (2 * math.pi) + 0.5, (y - FLOOR_Y) / (RIM_TOP - FLOOR_Y))
            else:
                uv = side_uv(x, y, z, am)
            lp[uvl_].uv = uv


def new_bm():
    """a mesh to build, its faces told their place in the picture by two numbers each (KIND, ZONE)"""
    global KIND, ZONE
    b = bmesh.new()
    b.faces.layers.int.new("kind")
    b.faces.layers.int.new("zone")
    KIND, ZONE = b.faces.layers.int["kind"], b.faces.layers.int["zone"]
    return b


def solid(bm, a, b, name, back=None):
    """a block between two faces of four points each (the game's frame), its back left out if `back`"""
    va, vb = [bm.verts.new(P(*q)) for q in a], [bm.verts.new(P(*q)) for q in b]
    fs = [bm.faces.new(va)] + [bm.faces.new((va[i], vb[i], vb[(i + 1) % 4], va[(i + 1) % 4])) for i in range(4)]
    if not back:
        fs.append(bm.faces.new(list(reversed(vb))))
    for f in fs:
        if name:
            lay_uv(f, name)
        else:
            f[ZONE] = 1
    return fs


def round_at(a, r_, y):
    return (r_ * math.sin(a), y, r_ * math.cos(a))


def arch(bm, outer, inner, place, deep, name):
    """a bridge: its cross-section between two open lines of points (`outer`, `inner`, the same many, foot to foot), `deep` either side of its
    middle, put in place by `place`(s, t, d)"""
    rows = [[[bm.verts.new(P(*place(s_, t_, q * deep))) for s_, t_ in line] for q in (-1, 1)] for line in (outer, inner)]
    n, fs = len(outer), []
    for i in range(n - 1):
        for (a, b) in ((rows[0][1], rows[1][1]), (rows[1][0], rows[0][0]), (rows[0][0], rows[0][1]), (rows[1][1], rows[1][0])):
            fs.append(bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])))
    for i in (0, n - 1):
        fs.append(bm.faces.new((rows[0][0][i], rows[0][1][i], rows[1][1][i], rows[1][0][i])))
    for f in fs:
        lay_uv(f, name)
    return fs


# ---------------------------------------------------------------- the pail
bm = new_bm()
rings = rings_of(bm, PROF, SEG)
for i, (r0, r1) in enumerate(zip(rings, rings[1:])):
    if i >= FOOT[1]:
        for f in band(bm, r0, r1, SEG):
            f[ZONE] = 4 if i >= INSIDE_FROM else 1
# (its foot, the two sides at its front (either side of straight before it) left open up to the notch's top; in behind them, the notch: its roof,
# its back and its two ends, dark. The sides next to them take the notch's top corner into their edge: no crack along it)
(ra, ya), (rb, yb) = PROF[FOOT[0]], PROF[FOOT[1]]
step_, rt = 2 * math.pi / SEG, ra + (rb - ra) * (NOTCH["top"] - ya) / (yb - ya)
at_a = lambda j, r_, y_: bm.verts.new(P(r_ * math.sin(j * step_), y_, r_ * math.cos(j * step_)))      # noqa: E731
top_, in_t, in_l = ([at_a(j, r_, y_) for j in (-1, 0, 1)] for r_, y_ in ((rt, NOTCH["top"]), (NOTCH["r"], NOTCH["top"]), (NOTCH["r"], 0.0)))
g0, g1, g2 = rings[0], rings[FOOT[0]], rings[FOOT[1]]
for k in range(1, SEG - 1):
    k2 = (k + 1) % SEG
    own_ = [(g0[k], g0[k2], g1[k2], g1[k]), [g1[k], g1[k2], g2[k2], g2[k]]]
    if k == 1:
        own_[1] += [top_[2]]
    if k == SEG - 2:
        own_[1].insert(2, top_[0])
    for q in own_:
        bm.faces.new(q)[ZONE] = 1
for j in range(2):
    bm.faces.new((top_[j], top_[j + 1], g2[j], g2[(j - 1) % SEG]))[ZONE] = 1
    lay_uv(bm.faces.new((top_[j], in_t[j], in_t[j + 1], top_[j + 1])), "black")
    lay_uv(bm.faces.new((in_t[j], in_l[j], in_l[j + 1], in_t[j + 1])), "black")
for j, k in ((0, SEG - 1), (2, 1)):
    lay_uv(bm.faces.new((top_[j], g1[k], g0[k], in_l[j], in_t[j])), "black")
for f in ladder_fill(bm, rings[-1]):
    f[ZONE] = 4
wall_r = lambda y: float(np.interp(y, [PROF[i][1] for i in PANEL], [PROF[i][0] for i in PANEL]))      # noqa: E731
FLAT = math.cos(math.pi / SEG)                                                                          # (a flat face's middle nearer in than its corners)
# (a bail each side, hung from the collar, leaning out: what locks its lid down on the way to the pig farm)
LEAN = math.radians(24)
for sx in (-1, 1):
    at_ = lambda s_, t_, d, sx=sx: (sx * (0.2560 + (0.560 - t_) * math.sin(LEAN) + d * math.cos(LEAN)), 0.560 - (0.560 - t_) * math.cos(LEAN) + d * math.sin(LEAN) * 0.5, s_)      # noqa: E731
    arch(bm, [(-0.074, 0.566), (-0.074, 0.480), (-0.052, 0.458), (0.052, 0.458), (0.074, 0.480), (0.074, 0.566)],
         [(-0.052, 0.566), (-0.052, 0.488), (-0.042, 0.478), (0.042, 0.478), (0.052, 0.488), (0.052, 0.566)], at_, 0.0095, "bail")
# (the lid's hinge, moulded on under the rim behind: a block run down into the wall under the collar, a cheek each side on it, the lid's arm between)
side_ = lambda x, pts: [(x, y_, z_) for y_, z_ in pts]      # noqa: E731
BLOCK = [(0.600, -0.244), (0.600, -0.317), (0.577, -0.317), (0.498, -0.229)]
CHEEK = [(0.596, -0.285), (0.596, -0.317), (0.643, -0.3135), (0.643, -0.2945)]
solid(bm, side_(-0.0355, BLOCK), side_(0.0355, BLOCK), "skirt")
for x0_, x1_ in ((-0.0355, -0.0255), (0.0255, 0.0355)):
    solid(bm, side_(x0_, CHEEK), side_(x1_, CHEEK), "skirt")
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
# (the pail's open at its foot, on the ground: which way its faces look told by its wall, not left to be guessed)
bm.normal_update()
probe = [f for f in rings[PANEL[1]][0].link_faces if f[ZONE] == 1][0]
c_ = probe.calc_center_median()
if probe.normal.x * c_.x + probe.normal.y * c_.y < 0:
    own, todo = set(), [probe]
    while todo:
        f = todo.pop()
        if f in own:
            continue
        own.add(f)
        todo += [g for e in f.edges for g in e.link_faces if g not in own]
    bmesh.ops.reverse_faces(bm, faces=list(own))
paint_uv(bm)
body = link("FoodDrumBody", bm, (M["paint"],))
body.data.set_sharp_from_angle(angle=math.radians(35))

# ---------------------------------------------------------------- its lid
bm = new_bm()
lr = rings_of(bm, LID, SEG)
for i, up_ in PLEAT.items():
    for k, v_ in enumerate(lr[i]):
        v_.co.z += up_ if k % 2 == 0 else -up_
for i, (r0, r1) in enumerate(zip(lr, lr[1:])):
    for f in band(bm, r0, r1, SEG):
        f[ZONE] = 4 if i < 1 else 3 if i < 3 else 2
for f in ladder_fill(bm, lr[0][::-1]):
    f[ZONE] = 4
for f in ladder_fill(bm, lr[-1]):
    f[ZONE] = 2
# (the loop on top, the tongue at its front, the arm at its back between the hinge's cheeks)
L_ = LOOP
arch(bm, [(-L_["foot"], -0.004), (-L_["top"], L_["high"]), (L_["top"], L_["high"]), (L_["foot"], -0.004)],
     [(-L_["foot"] + L_["leg"], -0.004), (-L_["top"] + L_["bar"], L_["high"] - L_["bar"]), (L_["top"] - L_["bar"], L_["high"] - L_["bar"]), (L_["foot"] - L_["leg"], -0.004)],
     lambda s_, t_, d: (s_, LID_FLAT + t_, d * (1.0 - 5.0 * max(0.0, t_ - 0.02))), L_["deep"], "skirt")
solid(bm, [(-0.044, 0.619, 0.302), (0.044, 0.619, 0.302), (0.044, 0.634, 0.300), (-0.044, 0.634, 0.300)],
      [(-0.062, 0.614, 0.270), (0.062, 0.614, 0.270), (0.062, 0.641, 0.270), (-0.062, 0.641, 0.270)], "skirt", True)
add_box(bm, (0.0, 0.624, -0.2915), (0.046, 0.032, 0.047), "skirt")
# (the plate the word's on)
(za, zb), (wa, wb) = PLATE_Z, PLATE_W
top_ = [bm.verts.new(P(x_, plate_y(z_), z_)) for x_, z_ in ((-wb, zb), (wb, zb), (wa, za), (-wa, za))]
low_ = [bm.verts.new(P(x_ * 1.02, plate_y(z_) - 0.024, z_ + (0.002 if z_ > 0.2 else -0.002))) for x_, z_ in ((-wb, zb), (wb, zb), (wa, za), (-wa, za))]
lay_uv(bm.faces.new(top_), "plate")
for i in range(4):
    lay_uv(bm.faces.new((low_[i], low_[(i + 1) % 4], top_[(i + 1) % 4], top_[i])), "skirt")
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.normal_update()
for f in bm.faces:                                          # (the plate's open underneath: up is out)
    if f[KIND] and list(TRIM)[f[KIND] - 1] == "plate" and f.normal.z < 0:
        bmesh.ops.reverse_faces(bm, faces=[f] + [g for e in f.edges for g in e.link_faces if g is not f])
paint_uv(bm)
lid = link("FoodDrumLid", bm, (M["paint"],))
lid.data.set_sharp_from_angle(angle=math.radians(35))
# (each pleat's ridge and valley a crease)
sharp = lid.data.attributes.get("sharp_edge") or lid.data.attributes.new("sharp_edge", "BOOLEAN", "EDGE")
ring_at = {i: LID[i][0] for i in range(5, 9)}
for e in lid.data.edges:
    q0, q1 = (lid.data.vertices[i].co for i in e.vertices)
    r0_, r1_ = math.hypot(q0.x, q0.y), math.hypot(q1.x, q1.y)
    near = lambda r_: min(ring_at, key=lambda i: abs(ring_at[i] - r_))      # noqa: E731
    if abs(r0_ - r1_) > 0.01 and all(abs(ring_at[near(r_)] - r_) < 1e-4 for r_ in (r0_, r1_)) and abs(q0.x * q1.y - q0.y * q1.x) < 1e-6 and q0.z > 0.645 and q1.z > 0.645:
        sharp.data[e.index].value = True
# (its origin on the hinge's line: the game turns it about its x to lift it)
hinge = P(0.0, HINGE[0], HINGE[1])
lid.data.transform(Matrix.Translation(-hinge))
lid.location = hinge

# ---------------------------------------------------------------- (item 1704) the pedal
# ("FoodDrumPedal": the pedal and its arm in through the notch, its origin on the pivot: the game turns it about x, its front down)
bm = new_bm()
py, pz = PEDAL_PIVOT
hw, zf, zb_ = PEDAL_HALF, pz + PEDAL_EDGE, pz + PEDAL_BACK_EDGE
out_ = [(-hw + 0.018, zb_), (hw - 0.018, zb_), (hw, zb_ + 0.018), (hw, zf - 0.026), (hw - 0.026, zf), (-hw + 0.026, zf), (-hw, zf - 0.026), (-hw, zb_ + 0.018)]
zm_ = (zb_ + zf) / 2
lo_ = [bm.verts.new(P(x_, py - PEDAL_UNDER, z_)) for x_, z_ in out_]
hi_ = [bm.verts.new(P(x_ * 0.965, py + PEDAL_TOP, zm_ + (z_ - zm_) * 0.95)) for x_, z_ in out_]
for f in band(bm, lo_, hi_, 8) + ladder_fill(bm, lo_[::-1]) + ladder_fill(bm, hi_):
    lay_uv(f, "pedal")
NECK, NECK_IN = 0.027, NOTCH["r"] + 0.006
add_box(bm, (0.0, py, (zb_ + 0.012 + NECK_IN) / 2), (2 * NECK, 0.012, zb_ + 0.012 - NECK_IN), "steel")
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
paint_uv(bm)
pedal = link("FoodDrumPedal", bm, (M["paint"],), smooth=False)
piv = P(0.0, py, pz)
pedal.data.transform(Matrix.Translation(-piv))
pedal.location = piv
# (clear: the tread before the foot, its underside off the ground trodden right down (game/service/drumPedal's PEDAL_DOWN, 7.4 degrees: 8 for the
# check), its arm between the notch's ends and under its roof; the lid's arm over the hinge's block all the way up, its skirt clear of the cheeks)
assert zb_ - rt > 0.018, "tread on the foot"
assert py - PEDAL_UNDER - PEDAL_EDGE * math.sin(math.radians(8)) > 0.008, "pedal on the ground"
assert NOTCH["r"] * math.sin(step_) - NECK > 0.006 and NOTCH["top"] - py - 0.006 > 0.010, "pedal's arm in the notch's side"
for deg in range(0, 81, 4):
    a_ = math.radians(deg)
    turned = lambda d, h: (HINGE[1] + d * math.cos(a_) - h * math.sin(a_), HINGE[0] + d * math.sin(a_) + h * math.cos(a_))      # noqa: E731,B023
    for d, h in ((-0.015, -0.020), (0.032, -0.020)):
        z_, y_ = turned(d, h)
        assert y_ > 0.6015 or z_ > -0.262, ("the lid's arm in the hinge's block", deg, z_, y_)
    for r_, y0_ in ((0.2660, 0.612), (0.2780, 0.612), (0.2810, 0.636), (0.2700, 0.647)):                  # (its skirt behind, between the cheeks' fronts and over them)
        z_, y_ = turned(-r_ - HINGE[1], y0_ - HINGE[0])
        assert not (-0.317 < z_ < -0.285 - max(0.0, y_ - 0.596) / 0.047 * 0.0095 and y_ < 0.643), ("the lid's skirt in the cheeks", deg, r_, z_, y_)

# ---------------------------------------------------------------- the words on it
# (item 1703, the owner's 「廚餘的文字很糊，看不清。」「然後上面的貼圖也會根據語系做切換。」: on its front, read from where people stand, and on its
# lid; in Chinese, Japanese and English, one picture with a band for each (common.py's lang_stack), the game showing the page's
# (game/world/printLang). Item 1944, 「標示文字有點過大，可以對標旁邊的」: one more of the recycling bins' stickers beside it (blender/recyclecart.py's:
# 20 cm tall, the word white on a band of its colour, 5 cm letters, a small line along its foot), narrower for the pail's round front; before, a word 13 cm tall
# under a fish as big, another 10 cm tall on its lid)
SPPM = 1700                                                                    # (a sticker's pixels a metre)
ST_W, ST_H = round(2 * LABEL["hw"] * SPPM), round(2 * LABEL["hh"] * SPPM)       # 459 x 340
LD_W, LD_H = 316, 122                                                          # (the lid's card: 18.6 by 7.2 cm)
BAND_H = 340
ROW_W = ST_W + 8 + LD_W + 8
WORD = {"zh": ("廚餘", "廚餘", "請瀝乾水分，不連袋子一起倒"), "ja": ("生ごみ", "生ごみ", "水をよく切り、袋は入れないでください"),
        "en": ("FOOD WASTE", "FOOD WASTE", "Drain well. No plastic bags")}
FOOD = bw.srgb("#7a5433")                                                      # (its colour among theirs, blue, orange and green: a compost brown)
LETTER = {"zh": 0.046, "ja": 0.045, "en": 0.036}                               # (as tall as theirs come out: 5 cm type)


def fish_bones(W):
    """a fish picked clean, `W` long, its head to the left, its middle at 0, 0: flat polygons, each a list of points"""
    k = W / 0.2
    out = []
    # (its head: a blunt wedge, its eye left open: four sides round a square hole)
    e, ex, ey = 0.0085, -0.070, 0.010
    ring = [(-0.100, 0.004), (-0.084, 0.026), (-0.058, 0.034), (-0.042, 0.030), (-0.038, 0.0), (-0.042, -0.026), (-0.060, -0.030), (-0.086, -0.016)]
    hole = [(ex - e, ey), (ex - e * 0.7, ey + e * 0.7), (ex, ey + e), (ex + e * 0.7, ey + e * 0.7), (ex + e, ey), (ex + e * 0.7, ey - e * 0.7), (ex, ey - e), (ex - e * 0.7, ey - e * 0.7)]
    for i in range(8):
        out.append([ring[i], ring[(i + 1) % 8], hole[(i + 1) % 8], hole[i]])
    out.append([(-0.040, 0.0045), (0.074, 0.0035), (0.074, -0.0035), (-0.040, -0.0045)])                    # (its spine)
    for x_, l_ in ((-0.022, 0.031), (0.000, 0.029), (0.022, 0.024), (0.043, 0.017)):                          # (its ribs, leaning back)
        for s_ in (-1, 1):
            out.append([(x_ - 0.0048, 0.0), (x_ + 0.0048, 0.0), (x_ + 0.0125, s_ * l_), (x_ + 0.0045, s_ * l_)])
    for s_ in (-1, 1):
        out.append([(0.066, 0.0), (0.094, s_ * 0.029), (0.107, s_ * 0.030), (0.084, 0.0)])                    # (its tail)
    return [[(a * k, b * k) for a, b in q] for q in out]




def filled(h, w, polys, ss=3):
    """flat shapes (each a list of points round it, px, none of them hollowed) filled into an (h, w) mask"""
    m = np.zeros((h * ss, w * ss), np.float32)
    for q in polys:
        t = np.array(q, np.float32) * ss
        x0, x1 = int(max(0, t[:, 0].min() - 1)), int(min(w * ss, t[:, 0].max() + 2))
        y0, y1 = int(max(0, t[:, 1].min() - 1)), int(min(h * ss, t[:, 1].max() + 2))
        gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        d = [(t[(k + 1) % len(t), 0] - t[k, 0]) * (gy - t[k, 1]) - (t[(k + 1) % len(t), 1] - t[k, 1]) * (gx - t[k, 0]) for k in range(len(t))]
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], np.logical_or(np.all([v >= 0 for v in d], 0), np.all([v <= 0 for v in d], 0)))
    return m.reshape(h, ss, w, ss).mean(axis=(1, 3))


def card(w, h, r):
    """a sticker's paper (its rows from its foot up) and how far in from its edge each pixel is"""
    gx, gy = np.meshgrid(np.arange(w) + 0.5, np.arange(h) + 0.5)
    return np.zeros((h, w, 3), np.float32) + PAPER, -rounded(gx, gy, w / 2, h / 2, w / 2, h / 2, r), gx, gy


def aged(st, inside, k):
    """a sticker that's been out in the weather (recyclecart.py's `worn`): a shade bleached and yellowed, a touch of dust along its edge, a fine score"""
    h, w = st.shape[:2]
    gx, gy = bw.grid(0, w / SPPM, 0, h / SPPM, h, w)
    f = 0.09 * (0.6 + 0.8 * bw.noise(gx, gy, 0.16, k, 3))[..., None]
    st = st * (1 - f) + (st.mean(-1, keepdims=True) * 0.45 + bw.srgb("#efe9d8") * 0.55) * f
    st = bw.over(st, bw.srgb("#d8c79c"), 0.12 * bw.ease(0.4, 0.75, bw.noise(gx, gy, 0.09, k + 1, 4)))
    st = bw.over(st, bw.srgb("#6d614c"), 0.24 * np.exp(-np.clip(inside, 0, None) / SPPM / 0.005) * bw.ease(0.3, 0.6, bw.noise(gx, gy, 0.03, k + 2, 4)))
    return bw.over(st, bw.srgb("#f3f0e6"), 0.45 * bw.scratches(gx, gy, k + 4, 3, (0.02, w / SPPM - 0.02, 0.01, h / SPPM - 0.01), (0.02, 0.07), 0.0009)), np.clip(inside / 1.6 + 0.2, 0, 1)


def front_sticker(lang):
    """its sticker: the band and its word; a fish picked clean, and a tied bag in a ring struck out; what to do first along its foot"""
    w, h, q = ST_W, ST_H, SPPM
    st, inside, gx, gy = card(w, h, LABEL["r"] * q)
    word, _, note = WORD[lang]
    st = bw.over(st, FOOD, np.clip(1.0 - np.abs(inside - 9.0) / 3.4 + 0.5, 0, 1))
    foot = h - 0.064 * q
    st = bw.over(st, FOOD, np.clip(gy - foot, 0, 1))
    st = bw.over(st, (1, 1, 1), text_mask(h, w, word, LANG_FONTS[lang], w / 2, (foot + h - 4) / 2, LETTER[lang] * q, w - 0.036 * q))
    mid = (foot + 0.036 * q) / 2
    bones = [[(w * 0.355 + a_ * q, mid + b_ * q) for a_, b_ in p_] for p_ in fish_bones(0.128)]
    st = bw.over(st, FOOD, filled(h, w, bones))
    # (the bag: round-bellied, its neck tied, two ears; the ring round it and the stroke through it)
    bx, by, r_ = w * 0.785, mid, 0.0385 * q
    u_, v_ = (gx - bx) / q, (gy - by) / q
    belly = np.hypot(u_ / 0.0185, (v_ + 0.0065) / (0.0165 + 0.0040 * (v_ > -0.0065))) - 1
    neck = np.abs(u_) - 0.0040 - 0.55 * np.abs(v_ - 0.0155)
    bag = np.maximum(np.clip(0.5 - belly * 0.017 * q, 0, 1), np.clip(0.5 - neck * q, 0, 1) * (v_ > 0.0095) * (v_ < 0.0235))
    st = bw.over(st, FOOD, bag * 0.85)
    slash = np.abs((u_ - v_) / math.sqrt(2)) * q
    st = bw.over(st, PAPER, np.clip(0.0052 * q - slash, 0, 1) * (np.hypot(u_, v_) * q < r_))
    st = bw.over(st, bw.srgb("#b23a2c"), np.maximum(np.clip(0.0029 * q - np.abs(np.hypot(u_, v_) * q - r_) + 0.5, 0, 1), np.clip(0.0027 * q - slash + 0.5, 0, 1) * (np.hypot(u_, v_) * q < r_)))
    st = bw.over(st, INK, text_mask(h, w, note, LANG_FONTS[lang], w / 2, 0.0185 * q, 0.0142 * q, w - 0.036 * q))
    return aged(st, inside, 340)


def lid_card(lang):
    """the card on its lid: the word alone, as tall as the sticker's, a line of its colour inside its edge"""
    w, h, q = LD_W, LD_H, SPPM
    st, inside, gx, gy = card(w, h, 0.006 * q)
    st = bw.over(st, FOOD, np.clip(1.0 - np.abs(inside - 8.0) / 2.6 + 0.5, 0, 1))
    st = bw.over(st, FOOD, text_mask(h, w, WORD[lang][1], LANG_FONTS[lang], w / 2, h / 2, LETTER[lang] * q, w - 0.030 * q))
    return aged(st, inside, 360)


rows, sheer = [], []
for l_ in LANGS:
    row, see = np.zeros((BAND_H, ROW_W, 3), np.float32) + PAPER, np.zeros((BAND_H, ROW_W), np.float32)
    row[0:ST_H, 0:ST_W], see[0:ST_H, 0:ST_W] = front_sticker(l_)
    row[8:8 + LD_H, ST_W + 8:ST_W + 8 + LD_W], see[8:8 + LD_H, ST_W + 8:ST_W + 8 + LD_W] = lid_card(l_)
    rows.append(row)
    sheer.append(see)
PRINT_PIC = image("FoodDrumPrint", np.clip(lang_stack(rows), 0, 1).astype(np.float32), alpha=lang_stack(sheer))
M["print"] = pbr("FoodDrumPrint", (1, 1, 1), tex=PRINT_PIC, rough=0.5, blend=True)
print("FOODDRUM_PRINT", ROW_W, 3 * BAND_H)
FRONT_Y = LABEL["cy"]
front_slot = {"name": "FoodDrumWordFront", "box": (-LABEL["hw"], -LABEL["hh"], LABEL["hw"], LABEL["hh"]), "uv": (0.5 / ROW_W, band_v(0.5 / BAND_H), (ST_W - 0.5) / ROW_W, band_v((ST_H - 0.5) / BAND_H))}


def front_print(slot, lift=0.0015):
    """the front's word laid on the drum's faces round its front, a hair off each (its own plane's): a strip of quads, one each part of a
    face it crosses; its across along the faces, its up up them"""
    (r0, y0), (r1, y1) = (PROF[i] for i in PANEL)
    s0, t0, s1, t1 = slot["box"]
    u0, v0, u1, v1 = slot["uv"]
    ya, yb = FRONT_Y + t0, FRONT_Y + t1
    assert y0 < ya and yb < y1, ("the front's word off its panel", ya, yb)
    rad = lambda y: r0 + (r1 - r0) * (y - y0) / (y1 - y0)                       # noqa: E731
    step = 2 * math.pi / SEG
    chord = 2 * rad(FRONT_Y) * math.sin(step / 2)

    def at(s, y):
        """the point s along the faces from the front's corner (its across, metres at its middle height), y up, off them"""
        f = s / chord
        f = round(f) if abs(f - round(f)) < 1e-9 else f
        j = math.floor(f)
        frac = f - j
        a0, a1 = j * step, (j + 1) * step
        r = rad(y)
        p0 = Vector((r * math.sin(a0), y, r * math.cos(a0)))
        p1 = Vector((r * math.sin(a1), y, r * math.cos(a1)))
        p = p0.lerp(p1, frac)
        # (off its face square to it; on a corner, out along the corner's middle, as far off each face either side)
        am, ln = ((a0, lift / math.cos(step / 2)) if frac < 1e-9 else ((a0 + a1) / 2, lift))
        p += Vector((math.sin(am), 0.0, math.cos(am))) * ln
        return P(p.x, p.y, p.z)
    cols = [s0] + [j * chord for j in range(math.ceil(s0 / chord), math.floor(s1 / chord) + 1) if s0 < j * chord < s1] + [s1]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    lo = [bm.verts.new(at(s, ya)) for s in cols]
    hi = [bm.verts.new(at(s, yb)) for s in cols]
    for i in range(len(cols) - 1):
        sa, sb = cols[i], cols[i + 1]
        if sb - sa < 1e-6:
            continue
        f = bm.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]))
        for lp in f.loops:
            k = (lo + hi).index(lp.vert)
            s = cols[k % len(cols)]
            up = k >= len(cols)
            lp[uvl].uv = (u0 + (u1 - u0) * (s - s0) / (s1 - s0), v1 if up else v0)
    me = bpy.data.meshes.new(slot["name"])
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(slot["name"], me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M["print"])
    for p in o.data.polygons:
        p.use_smooth = False
    return o


front = front_print(front_slot)
# (the lid's card: a quad a millimetre over its plate, sloped as it is, a little in from its edges all round)
zm, hx, hz = (PLATE_Z[0] + PLATE_Z[1]) / 2, 0.0905, (PLATE_Z[1] - PLATE_Z[0]) / 2
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
corner = lambda sx, sz: P(sx * (hx if sz > 0 else hx - 0.0085), plate_y(zm + sz * hz * 0.985) + 0.0012, zm + sz * hz * 0.985)      # noqa: E731
f = bm.faces.new([bm.verts.new(corner(sx, sz)) for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))])
for lp, (u_, v_) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
    lp[uvl].uv = ((ST_W + 8 + 0.5 + u_ * (LD_W - 1)) / ROW_W, band_v((8 + 0.5 + v_ * (LD_H - 1)) / BAND_H))
f.normal_update()
assert f.normal.z > 0, "the lid's card face down"
me = bpy.data.meshes.new("FoodDrumWordLid")
bm.to_mesh(me)
bm.free()
lid_q = bpy.data.objects.new("FoodDrumWordLid", me)
bpy.context.collection.objects.link(lid_q)
me.materials.append(M["print"])
bpy.context.view_layer.update()
lid_q.parent = lid
lid_q.matrix_parent_inverse = lid.matrix_world.inverted()
parts.append(lid_q)
front.parent = body
parts.append(front)

# ---------------------------------------------------------------- what's in it
N = 256
u, v = grid01(N)
pic = np.ones((N, N, 3), np.float32) * np.array((0.55, 0.42, 0.28), np.float32)
OUTLINE = np.array((0.2, 0.13, 0.08), np.float32)
# (flat cartoon tones, hard edges, an ink line round each bit: rice, the fish's flesh and skin, greens, lemon, a chilli, a bit of seaweed)
BITS = [((0.96, 0.95, 0.9), 0.035, 0.02, 60), ((0.88, 0.62, 0.42), 0.06, 0.035, 14), ((0.62, 0.38, 0.2), 0.05, 0.03, 10),
        ((0.35, 0.6, 0.25), 0.05, 0.025, 14), ((0.95, 0.83, 0.3), 0.045, 0.03, 6), ((0.82, 0.2, 0.15), 0.05, 0.012, 4),
        ((0.15, 0.2, 0.15), 0.04, 0.03, 6)]
for col, a_, b_, n in BITS:
    for _ in range(n):
        cx, cy, ang = RND.random(), RND.random(), RND.uniform(0, math.pi)
        ca, sa = math.cos(ang), math.sin(ang)
        dx, dy = u - cx, v - cy
        dx = (dx + 0.5) % 1 - 0.5
        dy = (dy + 0.5) % 1 - 0.5
        p_ = (dx * ca + dy * sa) / a_, (-dx * sa + dy * ca) / b_
        d = np.sqrt(p_[0] ** 2 + p_[1] ** 2)
        pic[d < 1.18] = OUTLINE
        pic[d < 1.0] = col
FOOD_PIC = image("FoodDrumFoodPic", pic)
M["food"] = pbr("FoodDrumFood", (1, 1, 1), tex=FOOD_PIC, rough=0.7)
# (its edge a centimetre off the inside wall where it lies lowest, lumpy, a low dome)
HEAP = [(0.200, 0.0), (0.16, 0.03), (0.085, 0.047)]
bm = bmesh.new()
hr = rings_of(bm, HEAP, 12, wob=0.03, rise=0.006)
for r0, r1 in zip(hr, hr[1:]):
    band(bm, r0, r1, 12)
ladder_fill(bm, hr[-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
uvl = bm.loops.layers.uv.new()
for f in bm.faces:
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = (co.x / 0.46 + 0.5, co.y / 0.46 + 0.5)
heap = link("FoodDrumHeap", bm, (M["food"],))
heap.location = P(0.0, FLOOR_Y + 0.06, 0.0)

# ---------------------------------------------------------------- checks: nothing of the lid in the drum, nothing of the heap through its wall
bpy.context.view_layer.update()


def radius_at(y):
    """the drum's inside wall's radius at height y (between the rim's inner edge and the floor)"""
    (r1, y1), (r0, y0) = PROF[INSIDE_FROM + 1], PROF[INSIDE_FROM + 2]
    return r0 + (r1 - r0) * (y - y0) / (y1 - y0)


for y_ in (FLOOR_Y + 0.06, RIM_TOP - 0.08):
    worst = max(math.hypot(v_.co.x, v_.co.y) - radius_at(y_ + v_.co.z) for v_ in heap.data.vertices)
    assert worst < -0.002, ("heap through the wall", y_, worst)
# (every point of the lid under the rim's top (plus 4 mm) is out past the rim's lip: its skirt round it, the tabs and the lip behind and
# before it; its underside's flat over it)
LIP_R = max(r for r, _ in PROF)
inside_low = [(lid.matrix_world @ v_.co) for v_ in lid.data.vertices]
inside_low = [w for w in inside_low if w.z < RIM_TOP + 0.004 and math.hypot(w.x, w.y) < LIP_R + 0.002]
assert not inside_low, ("lid in the rim", inside_low[:3])

root = bpy.data.objects.new("FoodDrum", None)
bpy.context.collection.objects.link(root)
for o in (body, lid, heap, pedal):
    o.parent = root
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("FOODDRUM_TRIS", sum(tris.values()), tris)
# (its reach, for guestbar/foodDrum's FOOD_DRUM: across; back, its lid shut and trodden right open; forward)
OPEN = Matrix.Rotation(-1.4, 4, "X")
xs_ = [(o.matrix_world @ v_.co) for o in (body, lid, pedal) for v_ in o.data.vertices]
back_ = [-(lid.matrix_world @ OPEN @ v_.co).y for v_ in lid.data.vertices]
print("FOODDRUM_REACH", "x", round(min(w.x for w in xs_), 4), round(max(w.x for w in xs_), 4), "z", round(min(-w.y for w in xs_), 4), round(max(-w.y for w in xs_), 4), "open z", round(min(back_), 4))
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    target = P(0, 0.4, 0)
    cam.location = P(0.9, 1.25, 1.5)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.2, 0.5)
    for turn_ in ((0.9, 0.0, -1.0), (1.0, 0.0, 3.4)):
        fl = bpy.data.objects.new("Fill", bpy.data.lights.new("Fill", "SUN"))
        fl.data.energy = 1.4
        bpy.context.collection.objects.link(fl)
        fl.rotation_euler = turn_
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "foodDrum.glb"),
            os.path.join(PROJECT, "blender", "fooddrum.blend"), PREVIEW)
if PREVIEW:
    # (and with its lid up as the game lifts it, the heap half way up)
    lid.rotation_euler.x = math.radians(-93)
    heap.location = P(0.0, FLOOR_Y + 0.14, 0.0)
    cam.location = P(0.55, 1.45, 1.0)
    cam.rotation_euler = (P(0, 0.5, -0.05) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.render.filepath = PREVIEW.replace(".png", "-open.png")
    bpy.ops.render.render(write_still=True)
if PREVIEW:
    lid.rotation_euler.x = 0.0
    for tag, at_ in (("-side", (1.35, 0.55, 0.35)), ("-low", (0.55, 0.32, 1.15)), ("-back", (-0.9, 0.8, -1.1))):
        cam.location = P(*at_)
        cam.rotation_euler = (P(0, 0.33, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.render.filepath = PREVIEW.replace(".png", tag + ".png")
        bpy.ops.render.render(write_still=True)
print("FOODDRUM_DONE")
