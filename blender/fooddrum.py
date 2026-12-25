"""The food waste drum before the shop (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」): what the customers left, scraped into the
food bin by the sink (blender/sink.py's SinkFood), is carried out to it in its bag by the stock keeper, poured out of the bag into it and the
bag folded up and kept for the rubbish (Taiwan's rule: food waste in, never its plastic bag). It stands on the front gravel beside the recycling
bins, toward the door (guestbar/foodDrum).

Its shape (item 1930, the owner's 「然後廚餘桶的造型得重作。」): the big blue pail that stands at the back door of every eating house here and in
Japan (丸型ペール 90 size: 52 cm across its rim, 72 cm tall with its lid): narrow at its foot and wide at its rim, a deep collar and a thick
rolled lip, a bail each side to lock its lid down with; its lid domed in pleats like a paper case, a big loop on top to take it by. It stands in
a grey stand on four black casters with a pedal at its front (item 1704, 「廚餘桶要有腳踏板」); what the pedal works is inside the stand and the
post up its back, where the lid's hinged. (Till then: a straight drum with a flat lid, hoops, staves and clasps on it (item 1863), a wire frame
round it for its pedal.)

Its nodes, in the game's frame (y up, its front toward +z, its foot's middle at the origin; metres):
- "FoodDrumBody": the pail (turned on 20 sides, open: its inside down to the floor the food lies on), its bails, the stand, its casters, the
  post and the hinge's cheeks.
- "FoodDrumLid": its lid, its origin on the hinge's line (along x) behind it.
- "FoodDrumPedal": the pedal and its arm into the stand, its origin on the levers' pivot; "FoodDrumRod": the rod up the post to the lid.
- "FoodDrumWordFront" (item 1703): what's printed on the label on its front, a fish's bones over the word, laid on the pail's faces (the body's
  child); "FoodDrumWordLid": the word on the plate on its lid (the lid's child). Both words' picture (FoodDrumPrint) has a band for each of the
  page's languages (zh, ja, en: common.py's LangDecalAtlas); the game shows the page's by the picture's offset (game/world/printLang).
- "FoodDrumHeap": what's in it: a low lumpy heap of scraps (rice, fish, greens, lemon, a chilli), its picture painted flat as the shop's
  cartoon pictures are; its origin at its foot's middle: the game lifts it as it fills (none in it: hidden).
Its picture (FoodDrumPaint: the pail round and up at the foot, the lid from above, the small parts), its wear as light as everyday use makes it
(binwear.py; item 1892, the owner's 「舊化感太強了，看起來就像廢墟」); all of it one material.

Run:
    blender -b --factory-startup --python blender/fooddrum.py -- <project path> [preview.png]
"""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
import binwear as bw  # noqa: E402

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
# (the pail's outside from its foot up, down in the stand: its wall, out to the collar, the collar, out to the rim, the rim's rolled lip; then in
# over it and down its inside to the floor the food lies on)
PROF = [(0.1865, 0.124), (0.2295, 0.500), (0.2415, 0.509), (0.2450, 0.571), (0.2595, 0.580), (0.2615, 0.611), (0.2500, 0.624), (0.2380, 0.618), (0.2060, 0.380)]
INSIDE_FROM = 6           # the bands from this ring on are its inside
PANEL = (0, 1)            # its wall, that the label's on
RIM_TOP = 0.624
FLOOR_Y = 0.380
# (its lid from the inside of its skirt up: the skirt, the round of its brim, its ledge; then the pleats (PLEAT: how far each corner's up or
# down by turns), and the level round its loop stands on)
LID = [(0.2660, 0.630), (0.2660, 0.612), (0.2780, 0.612), (0.2810, 0.636), (0.2700, 0.647), (0.2430, 0.650), (0.2220, 0.6605), (0.1180, 0.6925), (0.1040, 0.6950)]
PLEAT = {6: 0.0065, 7: 0.0045}
LID_FLAT = 0.6950
LOOP = dict(foot=0.086, top=0.068, high=0.040, bar=0.018, leg=0.032, deep=0.017)        # (its loop: half its length, how high, its bar's thick, its legs' and half its depth)
# (the plate the word's on, over the pleats before the loop: z from, to; half its width there; its slope's the pleats')
PLATE_Z, PLATE_W, SLOPE = (0.118, 0.236), (0.112, 0.139), (0.6925 - 0.6605) / (0.2220 - 0.1180)
plate_y = lambda z: 0.6605 + 0.0105 + (0.2220 - z) * SLOPE                      # noqa: E731
# (what the pedal works (game/service/drumPedal, the same numbers): the pedal's arm on one pivot (y, z) inside the stand, the pedal's middle
# PEDAL_FRONT forward of it, its front and back edges, its top and underside over and under the pivot's line; the arm's back end LEVER_BACK behind
# it, the rod from there up inside the post to its pin in the lid's hinge arm (TAB_PIN: y, z, the lid shut))
PEDAL_PIVOT = (0.092, 0.06)
PEDAL_FRONT, PEDAL_EDGE, PEDAL_BACK_EDGE, PEDAL_TOP, PEDAL_UNDER = 0.255, 0.325, 0.192, 0.011, 0.010
PEDAL_HALF, LEVER_BACK, ROD_T = 0.098, 0.342, 0.010
TAB_PIN, HINGE = (0.606, -0.280), (0.628, -0.318)
# (the stand: square, its corners cut; from its underside up; its casters under its corners)
STAND_H, STAND_C, STAND_Y = 0.212, 0.056, (0.066, 0.076, 0.122, 0.136)
CASTER_R, CASTER_W, CASTER_AT = 0.033, 0.024, 0.163
POST = dict(half=0.028, z0=-0.264, z1=-0.303, top=0.558)

# ---------------------------------------------------------------- its picture (1024 x 768, rows from the bottom): the pail round it (from its
# back, its front in the middle: BAND's 1008 for its way round) and up it; the lid from above; the small parts (TRIM: x, y, w, h)
PW, PH = 1024, 768
BAND, BAND_Y0, BAND_Y1 = (8, 4, 1008, 372), 0.120, 0.628
LID_AT, LID_REACH = (8, 384, 372, 372), 0.310
TRIM = {"inner": (392, 384, 380, 60), "black": (392, 452, 240, 60), "steel": (640, 452, 132, 60), "tread": (392, 520, 160, 16), "wheel": (392, 544, 64, 64),
        "pedal": (464, 544, 200, 64), "navy": (560, 516, 200, 22), "rod": (392, 616, 240, 20), "skirt": (392, 644, 616, 24), "plate": (392, 676, 260, 84),
        "stand": (660, 676, 348, 84)}
PAINT = np.zeros((PH, PW, 3), np.float32) + bw.srgb("#1d1e20")
BLUE, PALE, MUD, CREAM, INK = bw.srgb("#2c6cc4"), bw.srgb("#dfe8ee"), bw.srgb("#7b6749"), bw.srgb("#f4efe1"), bw.srgb("#1c3f7c")
SOUP2 = bw.srgb("#5d3a1e")
RAD = 0.232                              # (its middle radius: metres round it in the picture)


def lay_in(at, p_):
    x0, y0, w, h = at
    PAINT[y0 - 1:y0 + h + 1, x0 - 1:x0 + w + 1] = np.pad(p_, ((1, 1), (1, 1), (0, 0)), mode="edge")


def trim_uv(name, u, v):
    x0, y0, w, h = TRIM[name]
    return ((x0 + 0.5 + min(1.0, max(0.0, u)) * (w - 1)) / PW, (y0 + 0.5 + min(1.0, max(0.0, v)) * (h - 1)) / PH)


def rounded(X, Y, cx, cy, hw, hh, r):
    """how far outside a round-cornered card a place is (metres; under 0 in it)"""
    qx, qy = np.abs(X - cx) - hw + r, np.abs(Y - cy) - hh + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


# (the pail: X metres round it from its front, - to its left as one faces it)
X, Y = bw.grid(-math.pi * RAD, math.pi * RAD, BAND_Y0, BAND_Y1, BAND[3], BAND[2])
dr = np.zeros(X.shape + (3,), np.float32) + BLUE
dr = dr * (0.97 + 0.06 * bw.noise(X, Y, 0.14, 1, 4))[..., None]
dr = bw.faded(dr, X, Y, 2, 0.62, 0.16)
ys = {n_: PROF[i][1] for n_, i in dict(wall=1, collar=2, collar1=3, lip=4, lip1=5).items()}
# (drawn up its wall: ten shallow flutes, each a dark line and a light one beside it, round-ended short of the collar and the stand)
LABEL = dict(cy=0.322, hw=0.158, hh=0.142, r=0.026)
card = rounded(X, Y, 0.0, LABEL["cy"], LABEL["hw"], LABEL["hh"], LABEL["r"])
up = bw.ease(0.158, 0.170, Y) * (1 - bw.ease(0.470, 0.482, Y))
FLUTES = [(k + 0.5) * 2 * math.pi / 10 for k in range(10)]
arc = lambda a: ((X / RAD - a + math.pi) % (2 * math.pi) - math.pi) * RAD      # noqa: E731
dark, light = np.zeros_like(X), np.zeros_like(X)
for a in FLUTES:
    for q in (-1, 1):
        d = arc(a) - q * 0.021
        dark = np.maximum(dark, 0.40 * up * np.exp(-(d / 0.0026) ** 2))
        light = np.maximum(light, 0.30 * up * np.exp(-((d - 0.0052) / 0.0026) ** 2))
dark = np.maximum(dark, 0.50 * bw.shade(ys["wall"] + 0.002 - Y, 0.018))
dark = np.maximum(dark, 0.55 * bw.shade(ys["lip"] + 0.001 - Y, 0.012) * (Y > ys["collar"]))
dark = np.maximum(dark, 0.42 * bw.shade(Y - 0.134, 0.016))
dr = bw.over(dr * (1 - dark)[..., None], PALE, light)
# (washed down: limescale's pale runs, faint; rubbed paler where the collar and the lip are rolled and taken hold of; scored a little)
run = np.maximum(bw.rain(X, Y, ys["collar"], 6, 0.22, 0.012, 0.44), 0.8 * bw.rain(X, Y, ys["lip"], 7, 0.05, 0.012, 0.42))
dr = bw.over(dr, bw.srgb("#b4c6d6"), run * 0.16)
rub = np.zeros_like(X)
for q, (yy, wide, much) in enumerate(((0.512, 0.005, 0.34), (0.606, 0.007, 0.48))):
    rub = np.maximum(rub, bw.rubbed(Y - yy, X, Y, 20 + q, wide, much))
rub = np.maximum(rub, 0.7 * bw.scratches(X, Y, 30, 16, (-0.7, 0.7, 0.15, 0.56), (0.015, 0.06), 0.0010))
dr = bw.over(dr, BLUE * 0.45 + PALE * 0.55, 0.50 * rub)
# (the label on its front: a cream card stuck round it, a blue line inside its edge; its corner a little dirty)
lab = np.zeros_like(dr) + CREAM
lab = lab * (0.975 + 0.05 * bw.noise(X, Y, 0.10, 40, 4))[..., None]
lab = bw.over(lab, INK, (np.abs(card + 0.0095) < 0.0024).astype(np.float32))
lab = bw.over(lab, MUD, 0.20 * bw.ease(0.52, 0.72, bw.noise(X, Y, 0.09, 41, 4)) * bw.ease(0.26, 0.19, Y))
dr = dr * (1 - 0.45 * np.exp(-np.clip(card, 0, None) / 0.004) * (card >= 0))[..., None]
dr = np.where((card < 0)[..., None], lab, dr)
dr = bw.over(dr, MUD, bw.mud(X, Y - 0.134, 31, 0.07, 0.36))
lay_in(BAND, dr)

# (the lid from above: a little dust, its ledge dark under the pleats' foot, the pleats' valleys darker, rubbed on its brim)
X, Z = bw.grid(-LID_REACH, LID_REACH, -LID_REACH, LID_REACH, LID_AT[3], LID_AT[2])      # (up the picture: toward its back)
F, R_ = -Z, np.hypot(X, Z)
ld = np.zeros(X.shape + (3,), np.float32) + BLUE * 1.04
ld = ld * (0.98 + 0.04 * bw.noise(X, Z, 0.16, 50, 4))[..., None]
turn = (np.arctan2(X, F) / (2 * math.pi) * SEG) % 2.0                                  # (0 on a pleat's ridge, 1 in its valley, 2 the next ridge)
fold = np.clip((R_ - 0.110) / 0.02, 0, 1) * np.clip((0.236 - R_) / 0.014, 0, 1)
ld *= (1 - 0.30 * fold * np.exp(-((turn - 1.0) / 0.13) ** 2))[..., None]
ridge = fold * np.exp(-(np.minimum(turn, 2 - turn) / 0.09) ** 2)
ld = bw.over(ld, PALE, 0.26 * ridge * (0.4 + 0.6 * bw.ease(0.35, 0.6, bw.noise(X, Z, 0.05, 55, 3))))
ld = bw.over(ld, bw.srgb("#cfd9df"), 0.11 * bw.ease(0.38, 0.68, bw.noise(X, Z, 0.2, 51, 4)))
ld *= (1 - np.maximum(0.40 * bw.shade(R_ - 0.2385, 0.008), 0.30 * np.exp(-((R_ - 0.1045) / 0.004) ** 2)))[..., None]
ld = bw.over(ld, BLUE * 0.45 + PALE * 0.55, 0.50 * bw.rubbed(R_ - 0.268, X, Z, 53, 0.005, 0.48))
ld = bw.over(ld, PALE, 0.35 * bw.scratches(X, Z, 57, 10, (-0.2, 0.2, -0.2, 0.2), (0.02, 0.08), 0.0010))
lay_in(LID_AT, ld)
# (the lid's skirt, its loop and its tongue: the blue, rubbed here and there)
X, Y = bw.grid(-0.8, 0.8, 0, 0.05, TRIM["skirt"][3], TRIM["skirt"][2])
sk = np.zeros(X.shape + (3,), np.float32) + BLUE * 0.99
sk = sk * (0.98 + 0.04 * bw.noise(X, Y, 0.12, 60, 3))[..., None]
lay_in(TRIM["skirt"], bw.over(sk, BLUE * 0.45 + PALE * 0.55, 0.45 * bw.rubbed(Y - 0.030, X, Y, 61, 0.005, 0.34)))
X, Y = bw.grid(0, 1.4, 0, 1, 60, 380)
inn = (np.zeros(X.shape + (3,), np.float32) + bw.srgb("#1f4a86")) * np.select([Y > 0.7, Y > 0.35], [1.0, 0.78], 0.58)[..., None].astype(np.float32)
lay_in(TRIM["inner"], bw.over(inn, SOUP2, 0.30 * bw.ease(0.42, 0.6, bw.noise(X, Y * 0.25, 0.1, 63, 4)) * (1.1 - 0.6 * Y)))
X, Y = bw.grid(0, 0.8, 0, 0.2, 60, 240)
bk = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#242527")
lay_in(TRIM["black"], bw.over(bk, bw.srgb("#6d6e70"), 0.25 * bw.scratches(X, Y, 65, 8, (0, 0.8, 0, 0.2), (0.02, 0.09))))
X, Y = bw.grid(0, 0.3, 0, 0.14, 60, 132)
stl = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#a9afb3")
stl = bw.over(stl, bw.srgb("#878e92"), 0.25 * bw.ease(0.56, 0.68, bw.noise(X, Y, 0.035, 66, 4)))
lay_in(TRIM["steel"], bw.over(stl, bw.srgb("#e2e5e6"), 0.40 * bw.scratches(X, Y, 67, 6, (0, 0.3, 0, 0.14), (0.02, 0.06))))
# (the stand: grey plastic, u round it, v up it: its top edge catching the light, splashed at its foot)
X, Y = bw.grid(0, 1.7, 0, 0.09, 84, 348)
sd = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#7d858c")
sd = sd * (0.97 + 0.06 * bw.noise(X, Y, 0.12, 80, 4))[..., None]
sd = bw.over(sd, bw.srgb("#aeb6bb"), 0.55 * np.exp(-((Y - 0.071) / 0.004) ** 2))
sd = bw.over(sd, MUD, 0.42 * bw.mud(X, Y, 81, 0.05, 0.7))
lay_in(TRIM["stand"], bw.over(sd, bw.srgb("#c9ced1"), 0.35 * bw.scratches(X, Y, 82, 14, (0, 1.7, 0.01, 0.08), (0.02, 0.06))))
lay_in(TRIM["tread"], bw.rubber(16, 160, 68, 14))
X, Y = bw.grid(-CASTER_R * 1.05, CASTER_R * 1.05, -CASTER_R * 1.05, CASTER_R * 1.05, 64, 64)
q = np.hypot(X, Y)
wp = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#1e1e20")
wp = np.where((np.abs(q - CASTER_R * 0.80) < 0.0012)[..., None], bw.srgb("#38393b"), wp)
wp = np.where((q < CASTER_R * 0.54)[..., None], bw.srgb("#a4abaf"), wp)
lay_in(TRIM["wheel"], np.where((q < CASTER_R * 0.2)[..., None], bw.srgb("#4a4d4f"), wp))
# (the pedal: the pail's blue, five black rubber ribs across its tread, worn where feet go)
X, Y = bw.grid(-0.1, 0.1, 0, 0.133, 64, 200)
pd = np.zeros(X.shape + (3,), np.float32) + BLUE * 0.96
bar_ = rounded(X, (Y - 0.0165) % 0.0222, 0.0, 0.0111, 0.076, 0.0058, 0.0055)
on_ = (Y > 0.0165) & (Y < 0.0165 + 5 * 0.0222)
pd = np.where(((bar_ < 0) & on_)[..., None], bw.srgb("#232427"), pd)
lay_in(TRIM["pedal"], bw.over(pd, BLUE * 0.4 + PALE * 0.6, 0.35 * ((bar_ > 0) | ~on_) * np.exp(-((X - 0.02) / 0.06) ** 4) * bw.ease(0.4, 0.6, bw.noise(X, Y, 0.03, 71, 3))))
X, Y = bw.grid(-0.09, 0.09, 0, 0.05, 22, 200)
gp = np.zeros(X.shape + (3,), np.float32) + INK * 1.05
lay_in(TRIM["navy"], bw.over(gp, INK * 0.5 + PALE * 0.5, 0.30 * np.exp(-(X / 0.055) ** 4) * bw.ease(0.4, 0.62, bw.noise(X, Y, 0.02, 72, 4))))
X, Y = bw.grid(0, 0.6, 0, 0.04, 20, 240)
lay_in(TRIM["rod"], np.zeros(X.shape + (3,), np.float32) + bw.srgb("#5a5f63"))
# (the plate on its lid: cream, a blue line inside its edge)
X, Y = bw.grid(-0.139, 0.139, 0, 0.126, 84, 260)
pl = np.zeros(X.shape + (3,), np.float32) + CREAM
edge = np.minimum(np.minimum(Y, 0.126 - Y), (0.139 - 0.027 * Y / 0.126) - np.abs(X))
pl = pl * (0.98 + 0.04 * bw.noise(X, Y, 0.08, 85, 3))[..., None]
lay_in(TRIM["plate"], bw.over(pl, INK, (np.abs(edge - 0.0075) < 0.0017).astype(np.float32)))
PAINT_PIC = image("FoodDrumPaint", np.clip(PAINT, 0, 1).astype(np.float32))

M = {
    "paint": pbr("FoodDrumPaint", (1, 1, 1), tex=PAINT_PIC, rough=0.55),
    "ink": pbr("FoodDrumInk", tuple(float(c) for c in bw.to_lin(INK)), rough=0.7),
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
                    uv = trim_uv("pedal", x / 0.2 + 0.5, (PEDAL_PIVOT[1] + PEDAL_EDGE - z) / 0.133)
                elif n_ == "plate":
                    uv = trim_uv("plate", x / 0.278 + 0.5, (PLATE_Z[1] - z) / (PLATE_Z[1] - PLATE_Z[0]))
                elif n_ == "stand":
                    uv = trim_uv("stand", ((x * 1.0 if abs(f.normal.y) > abs(f.normal.x) else -co.y) / 0.62 + 0.5) % 1.0, (y - STAND_Y[0]) / 0.09 if y < 0.17 else 0.7)
                elif n_ == "navy":
                    uv = trim_uv("navy", z / 0.18 + 0.5, (y - 0.45) / 0.12)
                elif n_ == "rod":
                    uv = trim_uv("rod", (y + z) / 0.6 % 1.0, 0.5 + (x % 0.012) * 20)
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


def square_ring(bm, h, c, y):
    """the stand's outline: a square `h` half across, its corners cut `c`"""
    pts = [(h - c, h), (h, h - c), (h, c - h), (h - c, -h), (c - h, -h), (-h, c - h), (-h, h - c), (c - h, h)]
    return [bm.verts.new(P(x, y, z)) for x, z in pts]


# ---------------------------------------------------------------- the pail
bm = new_bm()
rings = rings_of(bm, PROF, SEG)
for i, (r0, r1) in enumerate(zip(rings, rings[1:])):
    for f in band(bm, r0, r1, SEG):
        f[ZONE] = 4 if i >= INSIDE_FROM else 1
for f in ladder_fill(bm, rings[-1]):
    f[ZONE] = 4
wall_r = lambda y: float(np.interp(y, [PROF[i][1] for i in PANEL], [PROF[i][0] for i in PANEL]))      # noqa: E731
FLAT = math.cos(math.pi / SEG)                                                                          # (a flat face's middle nearer in than its corners)
# (a bail each side, hung from the collar, leaning out: what locks its lid down on the way to the pig farm)
LEAN = math.radians(24)
for sx in (-1, 1):
    at_ = lambda s_, t_, d, sx=sx: (sx * (0.2560 + (0.560 - t_) * math.sin(LEAN) + d * math.cos(LEAN)), 0.560 - (0.560 - t_) * math.cos(LEAN) + d * math.sin(LEAN) * 0.5, s_)      # noqa: E731
    arch(bm, [(-0.074, 0.566), (-0.074, 0.480), (-0.052, 0.458), (0.052, 0.458), (0.074, 0.480), (0.074, 0.566)],
         [(-0.052, 0.566), (-0.052, 0.488), (-0.042, 0.478), (0.042, 0.478), (0.052, 0.488), (0.052, 0.566)], at_, 0.0095, "navy")
# (the stand: a square of grey plastic, its corners cut, its edges rounded; behind, the block the post stands on, the post, the hinge's cheeks)
inset = lambda d: (STAND_H - d, STAND_C - d * 0.42)      # noqa: E731
sr = [square_ring(bm, *inset(d), y) for d, y in ((0.010, STAND_Y[0]), (0.0, STAND_Y[1]), (0.004, STAND_Y[2]), (0.018, STAND_Y[3]))]
for r0, r1 in zip(sr, sr[1:]):
    for f in band(bm, r0, r1, 8):
        lay_uv(f, "stand")
for f in ladder_fill(bm, sr[0][::-1]):
    lay_uv(f, "black")
for f in ladder_fill(bm, sr[-1]):
    lay_uv(f, "stand")
add_box(bm, (0.0, 0.118, -0.256), (0.092, 0.092, 0.102), "stand")
add_box(bm, (0.0, (0.160 + POST["top"]) / 2, (POST["z0"] + POST["z1"]) / 2), (2 * POST["half"], POST["top"] - 0.160, POST["z0"] - POST["z1"]), "steel")
for sx in (-1, 1):
    add_box(bm, (sx * 0.0325, 0.577, -0.3115), (0.0085, 0.134, 0.043), "steel")
# (the slot its pedal's arm comes out of)
add_box(bm, (0.0, 0.0905, STAND_H - 0.003), (0.066, 0.043, 0.012), "black")
# (its casters: black tyres, grey hubs, a steel plate each side, each turned as it was left rolling)
wheels_ = []
for k, a in enumerate((45, 135, 225, 315)):
    a = math.radians(a)
    cx, cz = CASTER_AT * math.copysign(1, math.sin(a)), CASTER_AT * math.copysign(1, math.cos(a))
    t = math.radians((14, 78, -26, 104)[k])
    ax = Vector((math.cos(t), 0.0, -math.sin(t)))                              # (its axle)
    fw = Vector((math.sin(t), 0.0, math.cos(t)))
    for q in (-1, 1):
        c_ = Vector((cx, 0.0, cz)) + ax * (q * (CASTER_W / 2 + 0.0035))
        pts = lambda o, y0, y1, h_: [tuple(c_ + ax * o + fw * (s_ * h_) + Vector((0, y_, 0))) for s_, y_ in ((-1, y0), (1, y0), (1, y1), (-1, y1))]   # noqa: E731,B023
        solid(bm, pts(0.0018 * q, 0.024, STAND_Y[0] + 0.002, 0.011), pts(-0.0018 * q, 0.024, STAND_Y[0] + 0.002, 0.011), "steel", True)
    rs = [[bm.verts.new(P(*(Vector((cx, CASTER_R, cz)) + ax * x_ + fw * (CASTER_R * math.sin(2 * math.pi * j / 10)) + Vector((0, CASTER_R * math.cos(2 * math.pi * j / 10), 0))))) for j in range(10)]
          for x_ in (-CASTER_W / 2, CASTER_W / 2)]
    for j in range(10):
        f = bm.faces.new((rs[0][j], rs[0][(j + 1) % 10], rs[1][(j + 1) % 10], rs[1][j]))
        wheels_.append((f, [trim_uv("tread", u_, v_) for u_, v_ in ((j / 10, 0), ((j + 1) / 10, 0), ((j + 1) / 10, 1), (j / 10, 1))]))
    for ring_ in rs:
        for f in ladder_fill(bm, ring_):
            uvs = []
            for v_ in f.verts:
                w_ = Vector((v_.co.x - cx, v_.co.z - CASTER_R, -v_.co.y - cz))
                uvs.append(trim_uv("wheel", w_.dot(fw) / (2.1 * CASTER_R) + 0.5, w_.y / (2.1 * CASTER_R) + 0.5))
            wheels_.append((f, uvs))
wheels_ = [(f, {v_: q for v_, q in zip(f.verts, uvs)}) for f, uvs in wheels_]
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
# (the pail's open at its foot, down in the stand: which way its faces look told by its rim's underside, not left to be guessed)
bm.normal_update()
probe = [f for f in rings[1][0].link_faces if f[ZONE] == 1][0]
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
uv_c = bm.loops.layers.uv.verify()
for f, by in wheels_:
    for lp in f.loops:
        lp[uv_c].uv = by[lp.vert]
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
# (the loop on top, the tongue at its front, the arm at its back between the hinge's cheeks, the rod's pin in it)
L_ = LOOP
arch(bm, [(-L_["foot"], -0.004), (-L_["top"], L_["high"]), (L_["top"], L_["high"]), (L_["foot"], -0.004)],
     [(-L_["foot"] + L_["leg"], -0.004), (-L_["top"] + L_["bar"], L_["high"] - L_["bar"]), (L_["top"] - L_["bar"], L_["high"] - L_["bar"]), (L_["foot"] - L_["leg"], -0.004)],
     lambda s_, t_, d: (s_, LID_FLAT + t_, d * (1.0 - 5.0 * max(0.0, t_ - 0.02))), L_["deep"], "skirt")
solid(bm, [(-0.044, 0.619, 0.302), (0.044, 0.619, 0.302), (0.044, 0.634, 0.300), (-0.044, 0.634, 0.300)],
      [(-0.062, 0.614, 0.270), (0.062, 0.614, 0.270), (0.062, 0.641, 0.270), (-0.062, 0.641, 0.270)], "skirt", True)
add_box(bm, (0.0, 0.621, -0.302), (0.046, 0.044, 0.062), "skirt")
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

# ---------------------------------------------------------------- (item 1704) the pedal and its rod
# ("FoodDrumPedal": the pedal and its arm into the stand, its origin on the pivot: the game turns it about x, its front down. "FoodDrumRod": the
# rod, its origin on its foot pin at the arm's back end, straight up from there; the game puts it there and turns it about x to the lid's pin)
bm = new_bm()
py, pz = PEDAL_PIVOT
hw, zf, zb_ = PEDAL_HALF, pz + PEDAL_EDGE, pz + PEDAL_BACK_EDGE
out_ = [(-hw, zb_), (hw, zb_), (hw, zf - 0.026), (hw - 0.026, zf), (-hw + 0.026, zf), (-hw, zf - 0.026)]
lo_ = [bm.verts.new(P(x_, py - PEDAL_UNDER, z_)) for x_, z_ in out_]
hi_ = [bm.verts.new(P(x_ * 0.975, py + PEDAL_TOP, zb_ + (z_ - zb_) * 0.985)) for x_, z_ in out_]
for f in band(bm, lo_, hi_, 6) + ladder_fill(bm, lo_[::-1]) + ladder_fill(bm, hi_):
    lay_uv(f, "pedal")
add_box(bm, (0.0, py, (zb_ + 0.012 + 0.10) / 2), (0.044, 0.012, zb_ + 0.012 - 0.10), "steel")
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
paint_uv(bm)
pedal = link("FoodDrumPedal", bm, (M["paint"],), smooth=False)
piv = P(0.0, py, pz)
pedal.data.transform(Matrix.Translation(-piv))
pedal.location = piv
foot_pin = (py, pz - LEVER_BACK)
ROD_LEN = math.hypot(TAB_PIN[0] - foot_pin[0], TAB_PIN[1] - foot_pin[1])
bm = new_bm()
add_box(bm, (0.0, ROD_LEN * 0.6, 0.0), (ROD_T, ROD_LEN * 0.8, ROD_T), "rod")       # (its foot down in the post, never seen)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
paint_uv(bm)
rod = link("FoodDrumRod", bm, (M["paint"],), smooth=False)
rod.location = P(0.0, foot_pin[0], foot_pin[1])
rod.rotation_euler = (math.atan2(TAB_PIN[1] - foot_pin[1], TAB_PIN[0] - foot_pin[0]), 0.0, 0.0)
print("FOODDRUM_ROD_LEN", round(ROD_LEN, 4))
# (clear: the pedal before the stand, its underside off the ground trodden right down (game/service/drumPedal's PEDAL_DOWN, 9.4 degrees: 10 for the
# check), the arm inside the stand and its block all the way, the rod inside the post)
assert zb_ - STAND_H > 0.030, "pedal on the stand"
assert py - PEDAL_UNDER - PEDAL_EDGE * math.sin(math.radians(10)) > 0.015, "pedal on the ground"
assert py + LEVER_BACK * math.sin(math.radians(10)) + 0.006 < 0.164, "the arm's end out of the stand's block"
assert POST["z1"] + 0.004 < foot_pin[1] - 0.012 and foot_pin[1] + ROD_T / 2 < POST["z0"] - 0.003, "rod out of the post"
assert POST["z0"] < -max(r for r, _ in PROF) - 0.002, "post on the rim"

# ---------------------------------------------------------------- the words on it
# (item 1703, the owner's 「廚餘的文字很糊，看不清。」「然後上面的貼圖也會根據語系做切換。」: upright on its front, read from where people stand, and on
# its lid; each in Chinese, Japanese and English, one picture with a band for each (common.py's LangDecalAtlas), the game showing the page's
# (game/world/printLang). Item 1930: blue on cream, a label round its front with a fish's bones over the word, a plate on its lid sloped to
# whoever stands before it; before, white letters straight on the blue)
PRINT = LangDecalAtlas("FoodDrumPrint", ppm=2050, size=(1024, 1536), bold=0.8)
FONT_ZH = "C:/Windows/Fonts/msjhbd.ttc"
FONT_JA = "C:/Windows/Fonts/YuGothB.ttc"
FONT_EN = "C:/Windows/Fonts/arialbd.ttf"
FONTS = {k: (bpy.data.fonts.load(f) if os.path.exists(f) else None) for k, f in (("zh", FONT_ZH), ("ja", FONT_JA), ("en", FONT_EN))}
FONTS["ja"] = FONTS["ja"] or FONTS["zh"]
FONTS["en"] = FONTS["en"] or FONTS["zh"]
# (its word in each: the collectors' own on a Taiwan drum, a Japanese shop's, and English's; English's on two lines, its letters smaller)
WORD = {"zh": ("廚餘", 1.0), "ja": ("生ごみ", 0.8), "en": ("FOOD\nWASTE", 0.5)}


def text_obj(name, body_, size, width, height, font, at, upright):
    """a text made mesh, its middle at `at` (the game's frame), white: lying on the lid's top read from before it (its top toward the back),
    or `upright` standing in the plane square to +z (read from before it); no wider than `width` nor taller than `height`"""
    bpy.ops.object.text_add(location=at)
    t = active()
    t.data.body = body_
    t.data.size = size
    t.data.space_line = 0.85
    t.data.align_x = "CENTER"
    t.data.align_y = "CENTER"
    t.data.extrude = 0.0
    t.data.resolution_u = 10
    if font:
        t.data.font = font
    if upright:
        t.rotation_euler = (math.radians(90), 0.0, 0.0)
    bpy.ops.object.convert(target="MESH")
    t = active()
    k = min(1.0, width / max(1e-6, t.dimensions.x), height / max(1e-6, t.dimensions.y))
    if k < 1.0:
        t.scale = (t.scale.x * k, t.scale.y * k, t.scale.z)
        apply_scale(t)
    t.name = name
    t.data.materials.clear()
    t.data.materials.append(M["ink"])
    return t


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
        out.append([(0.070, 0.0), (0.078, s_ * 0.004), (0.100, s_ * 0.030), (0.089, s_ * 0.006)])             # (its tail)
    return [[(a * k, b * k) for a, b in q] for q in out]


def lang_texts(name, size, width, height, at, upright, bones=None, down=0.0):
    """the word in each language, `down` below its place; `bones`: a fish's bones that long, that far over it"""
    out = []
    for l in LANGS:
        t = text_obj(name, WORD[l][0], size * WORD[l][1], width, height, FONTS[l], at, upright)
        t.data.materials.clear()
        t.data.materials.append(M["ink"])
        if bones:
            b = bmesh.new()
            b.from_mesh(t.data)
            for v_ in b.verts:
                v_.co.y -= down
            for q in fish_bones(bones[0]):
                b.faces.new([b.verts.new((x_, y_ + bones[1], 0.0)) for x_, y_ in q])
            b.to_mesh(t.data)
            b.free()
        out.append(t)
    return out


# (the lid's: on its plate, sloped as it is)
zm = (PLATE_Z[0] + PLATE_Z[1]) / 2 + 0.001
lid_texts = lang_texts("FoodDrumWordLid", 0.112, 0.212, 0.092, P(0.0, plate_y(zm), zm), False)
for t in lid_texts:
    t.rotation_euler = (math.atan(SLOPE), 0.0, 0.0)
lid_slot = PRINT.add_lang(lid_texts, lift=0.0012)
# (the front's: on the label, laid on the pail's faces by front_print below)
FRONT_Y = LABEL["cy"]
front_slot = PRINT.add_lang(lang_texts("FoodDrumWordFront", 0.150, 0.240, 0.128, P(0.0, FRONT_Y, 0.0), True, bones=(0.212, 0.078), down=0.044), quad=False)
PRINT.finish()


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
    o.data.materials.append(PRINT.mat)
    for p in o.data.polygons:
        p.use_smooth = False
    return o


front = front_print(front_slot)
lid_q = lid_slot["quad"]
mw = lid_q.matrix_world.copy()
lid_q.parent = lid
lid_q.matrix_world = mw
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
for o in (body, lid, heap):
    o.parent = root
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("FOODDRUM_TRIS", sum(tris.values()), tris)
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
