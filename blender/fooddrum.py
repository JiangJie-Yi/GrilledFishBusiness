"""The food waste drum before the shop (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」): what the customers left, scraped into the
food bin by the sink (blender/sink.py's SinkFood), is carried out to it in its bag by the stock keeper, poured out of the bag into it and the
bag folded up and kept for the rubbish (Taiwan's rule: food waste in, never its plastic bag). A shop's 廚餘桶 as the collectors leave them: a
blue plastic drum of about a hundred litres, two moulded hoops round it, a grip each side under its rim, its lid on a hinge at its back with
a lip at its front to lift it by, 「廚餘」 stencilled in white on the lid and the shop's own 「生ごみ」 under it (the bins beside it speak
Japanese, item 1191). It stands on the front gravel beside the recycling bins, toward the door (guestbar/foodDrum).

Its nodes, in the game's frame (y up, its front toward +z, its foot's middle at the origin; metres, a real drum's size: 0.52 across at its
rim, 0.66 tall with its lid shut):
- "FoodDrumBody": the drum, turned on 18 sides: its foot, the lower hoop, the taper out to the upper hoop and the rim's rolled lip; in over
  the rim and down its inside to the floor the food lies on (in its darker inside blue), so what's in it shows with the lid up; the two
  grips, and the hinge's two brackets at its back (dark).
- "FoodDrumLid": its lid, its origin on the hinge's line along its back (along x): a disc over the rim with a skirt down round the lip, a
  lip at its front to lift it by, two tabs back to the hinge; the word on its top (its child "FoodDrumWordLid").
- "FoodDrumWordFront" (item 1703): the word printed on the drum's front, upright, laid on its faces between the hoops (the body's child).
  Both words' picture (FoodDrumPrint) has a band for each of the page's languages (zh, ja, en: common.py's LangDecalAtlas); the game shows
  the page's by the picture's offset (game/world/printLang).
- "FoodDrumHeap": what's in it: a low lumpy heap of scraps (rice, fish, greens, lemon, a chilli), its picture painted flat as the shop's
  cartoon pictures are; its origin at its foot's middle: the game lifts it as it fills (none in it: hidden).
Item 1863 (the owner's, 2026-12-24: 「廚餘桶造型得加強……材質感、舊化感得出來，輪子得黑色，整體須符合實際。」, a red ring round it: a plain blue
cylinder with a thin lid): the drum a Taiwan restaurant keeps at its back door: 20 round, thick-walled, a broad hoop near its top (its groove painted) and one near
its foot, four staves up it between them; a moulded handle each side, looped; a steel clasp each side of its front hanging unhooked (the lid's
worked by the pedal), the catch it goes over on the lid; the lid stepped, a raised ring round its top, a black seal under its edge; it stands on a
black round dolly on four casters, its rim where it was (the drum's so much shorter: the pedal, its rods, the lid's hinge and swing as they
were, game/service/drumPedal's numbers). Its picture (FoodDrumPaint: the drum round and up at the foot, the lid from above, the small parts):
soup dried down from the lid, water marks, its hoops and rim scraped white, mud at its foot (binwear.py); all of it one material (the drum, its
lid, the pedal, the rods, the dolly).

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
# (its outside from its foot up, on its dolly: the lower hoop, the staves' run, the broad hoop under the handles, the rim's thick rolled lip; then in
# over the rim and down its inside to the floor the food lies on, 26 cm under the rim)
PROF = [(0.200, 0.074), (0.207, 0.082), (0.210, 0.118), (0.220, 0.124), (0.221, 0.146), (0.212, 0.152), (0.229, 0.440), (0.242, 0.447),
        (0.244, 0.488), (0.235, 0.495), (0.241, 0.596), (0.258, 0.602), (0.2595, 0.628), (0.249, 0.640), (0.236, 0.632), (0.220, 0.380)]
INSIDE_FROM = 13          # the bands from this ring on are its inside (the rim's inner edge and the wall down to the floor)
PANEL = (5, 6)            # the plain run the word stands on
RIM_TOP = 0.640
FLOOR_Y = 0.380
# (item 1704, the owner's 「廚餘桶要有腳踏板，人在互動的時候需要有。」: a pedal bin's works (game/service/drumPedal, the same numbers): a
# steel lever each side of its foot (LEVER_X across, its middle; LEVER_T square) on one pivot (y, z), on brackets out of its wall
# (PEDAL_BRACKET: from inside its wall, to across); the pedal across their front ends 10 cm out past its lid's lip (a foot on it clear of the drum) (its middle PEDAL_FRONT forward of the pivot, its front edge
# PEDAL_EDGE, its back edge PEDAL_BACK_EDGE, 8 mm thick), their back ends LEVER_BACK behind the pivot; from each a rod up the drum's back
# (ROD_X across, ROD_T square) to its pin on a tab off the lid (TAB_PIN: y, z, the lid shut), the tab an L from the lid's skirt out to it)
PEDAL_PIVOT = (0.08, 0.12)
PEDAL_FRONT, PEDAL_EDGE, PEDAL_BACK_EDGE, PEDAL_T = 0.195, 0.27, 0.12, 0.008
LEVER_X, LEVER_T, LEVER_BACK = 0.24, 0.012, 0.34
PEDAL_BRACKET = (0.15, 0.232)
ROD_X, ROD_T = 0.256, 0.01
TAB_PIN = (0.585, -0.245)
# (its lid: under it 6 mm over the rim, its skirt 3 mm out from the lip and down 2.4 cm round it, its top 2.4 cm over the rim)
LID = [(0.262, 0.646), (0.262, 0.622), (0.2705, 0.622), (0.2705, 0.650), (0.262, 0.660), (0.250, 0.662), (0.246, 0.670), (0.234, 0.670), (0.230, 0.664)]
LID_TOP = 0.664
SEAL = [(0.2625, 0.6225), (0.2625, 0.6135), (0.2695, 0.6135), (0.2695, 0.6225)]      # (the black seal showing under the skirt)
DOLLY_R, DOLLY_Y = 0.2275, (0.050, 0.0735)         # (its dolly: a round plate, its edge turned up a little round the drum's foot)
CASTER_R, CASTER_W, CASTER_AT = 0.025, 0.018, 0.168
# (the hinge's line: under the skirt's back, out behind it)
HINGE = (0.605, -0.285)
# (the heap: its edge a centimetre off the inside wall where it lies lowest, lumpy, a low dome)
HEAP = [(0.202, 0.0), (0.16, 0.03), (0.085, 0.047)]

# ---------------------------------------------------------------- its picture (item 1863; 1024 x 768, rows from the bottom): the drum round it (from
# its back, its front in the middle: BAND's 1008 for its way round) and up it; the lid from above; the inside; the small parts (TRIM: x, y, w, h)
PW, PH = 1024, 768
BAND, BAND_Y0, BAND_Y1 = (8, 4, 1008, 372), 0.07, 0.645
LID_AT, LID_REACH = (8, 384, 372, 372), 0.292
TRIM = {"inner": (392, 384, 380, 60), "black": (392, 452, 240, 60), "steel": (640, 452, 132, 60), "tread": (392, 520, 160, 16), "wheel": (392, 544, 64, 64),
        "pedal": (464, 544, 200, 64), "grip": (560, 516, 200, 22), "rod": (392, 616, 240, 20), "skirt": (392, 644, 616, 24)}
PAINT = np.zeros((PH, PW, 3), np.float32) + bw.srgb("#1d1e20")
BLUE, PALE, MUD = bw.srgb("#2f63ad"), bw.srgb("#dfe6ea"), bw.srgb("#7b6749")
SOUP, SOUP2 = bw.srgb("#8a5a2a"), bw.srgb("#5d3a1e")
RAD = 0.232                              # (its middle radius: metres round it in the picture)


def lay_in(at, p_):
    x0, y0, w, h = at
    PAINT[y0 - 1:y0 + h + 1, x0 - 1:x0 + w + 1] = np.pad(p_, ((1, 1), (1, 1), (0, 0)), mode="edge")


def trim_uv(name, u, v):
    x0, y0, w, h = TRIM[name]
    return ((x0 + 0.5 + min(1.0, max(0.0, u)) * (w - 1)) / PW, (y0 + 0.5 + min(1.0, max(0.0, v)) * (h - 1)) / PH)


# (the drum: X metres round it from its front, - to its left as one faces it)
X, Y = bw.grid(-math.pi * RAD, math.pi * RAD, BAND_Y0, BAND_Y1, BAND[3], BAND[2])
dr = np.zeros(X.shape + (3,), np.float32) + BLUE
dr = dr * (0.93 + 0.14 * bw.noise(X, Y, 0.14, 1, 4))[..., None]
dr = bw.faded(dr, X, Y, 2, 0.62, 0.34)
# (scoured by its brush, round it: pale fine lines on its lower half)
dr = bw.over(dr, PALE, 0.10 * bw.ease(0.5, 0.7, bw.noise(X * 0.12, Y, 0.006, 3, 2)) * bw.ease(0.4, 0.6, bw.noise(X, Y, 0.12, 4, 3)))
ys = {n_: PROF[i][1] for n_, i in dict(h0=2, h1=5, b0=6, b2=9, lip=10).items()}
ys["b1"] = 0.467
dark = np.maximum(0.45 * bw.shade(ys["h0"] + 0.004 - Y, 0.012), 0.45 * bw.shade(ys["b0"] + 0.002 - Y, 0.016))
dark = np.maximum(dark, 0.55 * bw.shade(ys["lip"] + 0.002 - Y, 0.016))
dark = np.maximum(dark, 0.45 * np.exp(-((Y - ys["b1"]) / 0.0035) ** 2))
dark = np.maximum(dark, 0.35 * bw.shade(Y - 0.074, 0.018))
STAVES = [(k + 0.5) * 2 * math.pi / SEG for k in (3, 6, 13, 16)]      # (each up the middle of a face)
arc = lambda a: (np.abs(((X / RAD - a) + math.pi) % (2 * math.pi) - math.pi)) * RAD      # noqa: E731
for a in STAVES:
    dark = np.maximum(dark, (Y > 0.15) * (Y < 0.442) * 0.28 * bw.shade(arc(a) - 0.0155, 0.007))
dr *= (1 - dark)[..., None]
# (washed down: limescale's pale runs and rings where the water stood)
run = np.maximum(bw.rain(X, Y, ys["lip"], 6, 0.24, 0.012, 0.55), 0.9 * bw.rain(X, Y, ys["b0"], 7, 0.28, 0.012, 0.5))
dr = bw.over(dr, bw.srgb("#a9bccb"), run * 0.36)
for cx, cy, rr in ((-0.33, 0.27, 0.035), (0.36, 0.33, 0.028), (0.52, 0.22, 0.04)):
    d = np.hypot(X - cx, Y - cy) - rr * (0.7 + 0.6 * bw.noise(X, Y, 0.05, 8, 3))
    dr = bw.over(dr, bw.srgb("#b9c8d2"), 0.30 * (np.abs(d) < 0.0022))
# (the soup: down from the lid's edge where it's poured, thick and thin, dried brown, a blot under the rim; clear of the word)
for cx, L, w_, top in ((0.205, 0.31, 0.0048, 0.60), (0.226, 0.17, 0.0032, 0.60), (0.188, 0.11, 0.0030, 0.60), (-0.235, 0.22, 0.0042, 0.60), (-0.60, 0.30, 0.005, 0.60),
                       (0.44, 0.14, 0.0036, 0.60), (-0.09, 0.055, 0.0032, 0.60)):
    m = bw.drip(X, Y, cx, top, L, w_, 40 + cx * 30)
    dr = bw.over(dr, SOUP, 0.62 * m)
    dr = bw.over(dr, SOUP2, 0.7 * m * np.exp(-((top - Y - L * 0.96) / 0.010) ** 2))
sm = bw.stain(X, Y, 0.21, 0.565, 0.055, 0.030, 9)
dr = bw.over(dr, SOUP, 0.42 * sm)
# (scraped white: the hoops, the rim, the staves, where it's rolled and stacked; scored)
rub = np.zeros_like(X)
for q, (yy, wide, much) in enumerate(((0.137, 0.007, 0.45), (0.453, 0.005, 0.35), (0.483, 0.006, 0.5), (0.632, 0.008, 0.8), (0.606, 0.003, 0.3))):
    rub = np.maximum(rub, bw.rubbed(Y - yy, X, Y, 20 + q, wide, much))
for q, a in enumerate(STAVES):
    rub = np.maximum(rub, (Y > 0.16) * (Y < 0.435) * bw.rubbed(arc(a) * 0.8, X, Y, 26 + q, 0.007, 0.15))
rub = np.maximum(rub, 0.8 * bw.scratches(X, Y, 30, 46, (-0.7, 0.7, 0.10, 0.62), (0.015, 0.09), 0.0010))
dr = bw.over(dr, BLUE * 0.3 + PALE * 0.7, 0.62 * rub)
dr = bw.over(dr, MUD, bw.mud(X, Y - 0.074, 31, 0.17, 0.75))
lay_in(BAND, dr)

# (the lid from above: bleached, the ring round its top scraped, soup spilt over toward its front, a pot's ring, hands at its lip)
X, Z = bw.grid(-LID_REACH, LID_REACH, -LID_REACH, LID_REACH, LID_AT[3], LID_AT[2])      # (up the picture: toward its back)
F, R_ = -Z, np.hypot(X, Z)
ld = np.zeros(X.shape + (3,), np.float32) + BLUE * 1.03
ld = ld * (0.93 + 0.14 * bw.noise(X, Z, 0.16, 50, 4))[..., None]
ld = bw.over(ld, bw.srgb("#cfd9df"), 0.24 * bw.ease(0.38, 0.68, bw.noise(X, Z, 0.2, 51, 4)))
ld *= (1 - np.maximum(0.38 * bw.shade(0.231 - R_, 0.010), 0.32 * np.exp(-((R_ - 0.2505) / 0.004) ** 2)))[..., None]
ld = bw.over(ld, BLUE * 0.3 + PALE * 0.7, 0.62 * np.maximum(bw.rubbed(R_ - 0.240, X, Z, 52, 0.004, 0.5), bw.rubbed(R_ - 0.266, X, Z, 53, 0.005, 0.75)))
ld = bw.over(ld, bw.srgb("#b9c8d2"), 0.34 * (np.abs(np.hypot(X + 0.05, Z - 0.06) - 0.115 - 0.004 * bw.noise(X, Z, 0.05, 54, 2)) < 0.0028) * bw.ease(0.35, 0.5, bw.noise(X, Z, 0.07, 55, 3)))
for cx, cf, a, b_ in ((0.17, 0.17, 0.045, 0.030), (0.12, 0.205, 0.020, 0.013), (-0.19, -0.02, 0.018, 0.022)):
    m = bw.stain(X, F, cx, cf, a, b_, 56 + int(cx * 100))
    ld = bw.over(ld, SOUP, 0.62 * m)
ld = bw.over(ld, PALE, 0.55 * bw.scratches(X, Z, 57, 26, (-0.2, 0.2, -0.2, 0.2), (0.02, 0.12), 0.0010))
ld = bw.over(ld, BLUE * 0.45, 0.6 * np.exp(-((X + 0.01) / 0.05) ** 4 - ((F - 0.270) / 0.022) ** 4))
lay_in(LID_AT, ld)
# (the lid's skirt and lip from beside: the blue, its foot scraped, soup over it here and there)
X, Y = bw.grid(-0.8, 0.8, 0, 0.05, TRIM["skirt"][3], TRIM["skirt"][2])
sk = np.zeros(X.shape + (3,), np.float32) + BLUE * 0.98
sk = sk * (0.92 + 0.16 * bw.noise(X, Y, 0.12, 60, 3))[..., None]
sk = bw.over(sk, BLUE * 0.3 + PALE * 0.7, 0.7 * bw.rubbed(Y - 0.012, X, Y, 61, 0.006, 0.5))
lay_in(TRIM["skirt"], bw.over(sk, SOUP, 0.6 * bw.rain(X, Y, 0.05, 62, 0.045, 0.012, 0.30)))

X, Y = bw.grid(0, 1.4, 0, 1, 60, 380)
inn = (np.zeros(X.shape + (3,), np.float32) + bw.srgb("#1f4275")) * np.select([Y > 0.7, Y > 0.35], [1.0, 0.78], 0.58)[..., None].astype(np.float32)
lay_in(TRIM["inner"], bw.over(inn, SOUP2, 0.55 * bw.ease(0.42, 0.6, bw.noise(X, Y * 0.25, 0.1, 63, 4)) * (1.1 - 0.6 * Y)))
X, Y = bw.grid(0, 0.8, 0, 0.2, 60, 240)
bk = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#242527")
bk = bw.over(bk, bw.srgb("#7d7264"), 0.34 * bw.ease(0.48, 0.66, bw.noise(X, Y, 0.07, 64, 4)))
lay_in(TRIM["black"], bw.over(bk, bw.srgb("#6d6e70"), 0.6 * bw.scratches(X, Y, 65, 22, (0, 0.8, 0, 0.2), (0.02, 0.09))))
X, Y = bw.grid(0, 0.3, 0, 0.14, 60, 132)
stl = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#b4b8ba")
stl = bw.over(stl, bw.srgb("#6f4526"), 0.75 * bw.ease(0.56, 0.68, bw.noise(X, Y, 0.035, 66, 4)))
lay_in(TRIM["steel"], bw.over(stl, bw.srgb("#e2e5e6"), 0.6 * bw.scratches(X, Y, 67, 14, (0, 0.3, 0, 0.14), (0.02, 0.06))))
lay_in(TRIM["tread"], bw.rubber(16, 160, 68, 14))
X, Y = bw.grid(-CASTER_R * 1.05, CASTER_R * 1.05, -CASTER_R * 1.05, CASTER_R * 1.05, 64, 64)
q = np.hypot(X, Y)
wp = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#1e1e20")
wp = bw.over(wp, bw.srgb("#6d5c46"), 0.4 * bw.ease(0.5, 0.65, bw.noise(X, Y, 0.012, 69, 3)))
wp = np.where((q < CASTER_R * 0.52)[..., None], bw.srgb("#8d9092"), wp)
lay_in(TRIM["wheel"], np.where((q < CASTER_R * 0.2)[..., None], bw.srgb("#4a4d4f"), wp))
X, Y = bw.grid(-0.25, 0.25, 0, 0.16, 64, 200)
pd = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#2a2b2e")
rib = np.abs(((Y / 0.018) % 1.0) - 0.5) < 0.2
pd = bw.over(pd, bw.srgb("#45474b"), rib * 1.0)
pd = bw.over(pd, MUD, (~rib) * 0.4 * bw.ease(0.4, 0.6, bw.noise(X, Y, 0.05, 70, 3)))
lay_in(TRIM["pedal"], bw.over(pd, bw.srgb("#b9bbbc"), 0.8 * rib * np.exp(-((X - 0.03) / 0.09) ** 4 - ((Y - 0.10) / 0.05) ** 4) * bw.ease(0.3, 0.52, bw.noise(X, Y, 0.03, 71, 3))))
X, Y = bw.grid(-0.09, 0.09, 0, 0.05, 22, 200)
gp = np.zeros(X.shape + (3,), np.float32) + BLUE * 0.95
lay_in(TRIM["grip"], bw.over(gp, BLUE * 0.25 + PALE * 0.75, 0.8 * np.exp(-(X / 0.055) ** 4) * bw.ease(0.36, 0.6, bw.noise(X, Y, 0.02, 72, 4))))
X, Y = bw.grid(0, 0.6, 0, 0.04, 20, 240)
rd = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#45484b")
lay_in(TRIM["rod"], bw.over(rd, bw.srgb("#6f4526"), 0.7 * bw.ease(0.52, 0.64, bw.noise(X, Y, 0.05, 73, 4))))
PAINT_PIC = image("FoodDrumPaint", np.clip(PAINT, 0, 1).astype(np.float32))

M = {
    "paint": pbr("FoodDrumPaint", (1, 1, 1), tex=PAINT_PIC, rough=0.55),
    "white": pbr("FoodDrumWhite", (1.0, 1.0, 1.0), rough=0.7),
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
                    uv = trim_uv("pedal", x / 0.5 + 0.5, (z - 0.23) / 0.17)
                elif n_ == "grip":
                    uv = trim_uv("grip", z / 0.18 + 0.5, (y - 0.53) / 0.05)
                elif n_ == "rod":
                    uv = trim_uv("rod", (y + z) / 0.6 % 1.0, 0.5 + (x % 0.012) * 20)
                elif n_ == "steel":
                    uv = trim_uv("steel", (abs(x) * 2.9 + z * 1.7) % 1.0, (y * 7.0) % 1.0)
                elif n_ == "skirt":
                    uv = trim_uv("skirt", x / 1.6 + 0.5, (y - 0.60) / 0.05)
                else:
                    uv = trim_uv(n_, (x * 1.2 + z * 0.4 + 0.5) % 1.0, (y * 4.0 + z * 1.1) % 1.0 * 0.8 + 0.1)
            elif f[ZONE] == 2:
                x0, y0, w, h = LID_AT
                uv = ((x0 + (x / LID_REACH * 0.5 + 0.5) * w) / PW, (y0 + (-z / LID_REACH * 0.5 + 0.5) * h) / PH)
            elif f[ZONE] == 3:
                a = math.atan2(x, z)
                a += 2 * math.pi * round((am - a) / (2 * math.pi))
                uv = trim_uv("skirt", a / (2 * math.pi) + 0.5, (y - 0.612) / 0.05)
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


# ---------------------------------------------------------------- the drum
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


bm = new_bm()
rings = rings_of(bm, PROF, SEG)
for i, (r0, r1) in enumerate(zip(rings, rings[1:])):
    for f in band(bm, r0, r1, SEG):
        f[ZONE] = 4 if i >= INSIDE_FROM else 1
for f in ladder_fill(bm, rings[0][::-1]):
    lay_uv(f, "black")
for f in ladder_fill(bm, rings[-1]):
    f[ZONE] = 4
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
wall_r = lambda y: float(np.interp(y, [PROF[i][1] for i in PANEL], [PROF[i][0] for i in PANEL]))      # noqa: E731
FLAT = math.cos(math.pi / SEG)                                                                          # (a flat face's middle nearer in than its corners)
# (four staves up its side between the hoops, their ends sloped in)
for a in STAVES:
    ya, yb, hw = 0.156, 0.436, 0.012
    ra, rb = wall_r(ya) * FLAT, wall_r(yb) * FLAT
    da = lambda r_: hw / r_      # noqa: E731
    solid(bm, [round_at(a - da(ra) * 0.7, ra + 0.008, ya + 0.014), round_at(a + da(ra) * 0.7, ra + 0.008, ya + 0.014), round_at(a + da(rb) * 0.7, rb + 0.008, yb - 0.014), round_at(a - da(rb) * 0.7, rb + 0.008, yb - 0.014)],
          [round_at(a - da(ra), ra - 0.003, ya), round_at(a + da(ra), ra - 0.003, ya), round_at(a + da(rb), rb - 0.003, yb), round_at(a - da(rb), rb - 0.003, yb)], None, True)
for sx in (-1, 1):
    # (a handle each side under the rim: two arms out of its wall, the grip between them, room for four fingers behind it)
    for sz in (-1, 1):
        add_box(bm, (sx * 0.250, 0.556, sz * 0.066), (0.052, 0.030, 0.016), "grip")
    add_box(bm, (sx * 0.2695, 0.556, 0.0), (0.017, 0.026, 0.118), "grip")
    add_box(bm, (sx * 0.13, 0.600, -0.270), (0.034, 0.03, 0.036), "black")
    # (item 1704: the pedal's levers' pivot brackets, one each side of its foot, out from its wall to 2 mm short of the levers)
    add_box(bm, (sx * (PEDAL_BRACKET[0] + PEDAL_BRACKET[1]) / 2, PEDAL_PIVOT[0] + 0.006, PEDAL_PIVOT[1]),
            (PEDAL_BRACKET[1] - PEDAL_BRACKET[0], 0.030, 0.03), "black")
    # (a steel clasp either side of its front, unhooked: its plate riveted under the rim, the lever folded down over it, the wire loop hanging)
    a, r_ = sx * math.radians(52.5), 0.2405 * FLAT
    for (wd, ya, yb, o0, o1) in ((0.017, 0.512, 0.588, -0.004, 0.003), (0.011, 0.520, 0.566, 0.003, 0.010), (0.0125, 0.500, 0.507, 0.004, 0.009)):
        d_ = wd / r_
        solid(bm, [round_at(a - d_, r_ + o1, ya), round_at(a + d_, r_ + o1, ya), round_at(a + d_, r_ + o1, yb), round_at(a - d_, r_ + o1, yb)],
              [round_at(a - d_, r_ + o0, ya), round_at(a + d_, r_ + o0, ya), round_at(a + d_, r_ + o0, yb), round_at(a - d_, r_ + o0, yb)], "steel")
    for q in (-1, 1):
        add_box(bm, round_at(a + q * 0.011 / r_, r_ + 0.0065, 0.516), (0.003, 0.024, 0.003), "steel")
# (its dolly: a black round plate, its edge up round the drum's foot; four casters under it, each fork a block, turned its own way)
dl = rings_of(bm, [(0.206, DOLLY_Y[0]), (DOLLY_R, DOLLY_Y[0]), (DOLLY_R, DOLLY_Y[1] + 0.004), (0.212, DOLLY_Y[1] + 0.004), (0.209, DOLLY_Y[1])], SEG)
for r0, r1 in zip(dl, dl[1:]):
    for f in band(bm, r0, r1, SEG):
        lay_uv(f, "black")
for f in ladder_fill(bm, dl[0][::-1]) + ladder_fill(bm, dl[-1]):
    lay_uv(f, "black")
uv_c = bm.loops.layers.uv.verify()
wheels_ = []
for k, a in enumerate((45, 135, 225, 315)):
    a = math.radians(a)
    cx, cz = CASTER_AT * math.sin(a) * 1.05, CASTER_AT * math.cos(a) * 1.05
    t = math.radians((8, 74, -31, 112)[k])                                    # (which way it was left rolling)
    ax = Vector((math.cos(t), 0.0, -math.sin(t)))                              # (its axle)
    fw = Vector((math.sin(t), 0.0, math.cos(t)))
    add_box(bm, (cx, DOLLY_Y[0] - 0.0035, cz), (0.030, 0.007, 0.030), "steel")
    for q in (-1, 1):
        c_ = Vector((cx, 0.0, cz)) + ax * (q * (CASTER_W / 2 + 0.0035))
        pts = lambda o, y0, y1, h_: [tuple(c_ + ax * o + fw * (s_ * h_) + Vector((0, y_, 0))) for s_, y_ in ((-1, y0), (1, y0), (1, y1), (-1, y1))]   # noqa: E731,B023
        solid(bm, pts(0.0015 * q, 0.017, DOLLY_Y[0] - 0.002, 0.009), pts(-0.0015 * q, 0.017, DOLLY_Y[0] - 0.002, 0.009), "steel")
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
for i, (r0, r1) in enumerate(zip(lr, lr[1:])):
    for f in band(bm, r0, r1, SEG):
        f[ZONE] = 3 if i < 3 else 2
for f in ladder_fill(bm, lr[0][::-1]):
    f[ZONE] = 4
for f in ladder_fill(bm, lr[-1]):
    f[ZONE] = 2
# (the seal: a black ring under its skirt's foot)
sl_ = rings_of(bm, SEAL, SEG)
for r0, r1 in zip(sl_, sl_[1:]):
    for f in band(bm, r0, r1, SEG):
        lay_uv(f, "black")
# (the lip at its front to lift it by; the two tabs from its skirt's back down to the hinge's line, between the body's brackets; the catches the
# clasps go over)
add_box(bm, (0.0, 0.643, 0.2795), (0.12, 0.016, 0.021), "skirt")
for sx in (-1, 1):
    a = sx * math.radians(52.5)
    d_ = 0.013 / 0.27
    solid(bm, [round_at(a - d_, 0.2775, 0.640), round_at(a + d_, 0.2775, 0.640), round_at(a + d_, 0.2745, 0.652), round_at(a - d_, 0.2745, 0.652)],
          [round_at(a - d_, 0.264, 0.632), round_at(a + d_, 0.264, 0.632), round_at(a + d_, 0.264, 0.653), round_at(a - d_, 0.264, 0.653)], "skirt")
    add_box(bm, (sx * 0.075, 0.612, -0.276), (0.04, 0.026, 0.02), "black")
    # (item 1704: the rod's tab, an L off its skirt's back corner: back along from the skirt, out across past the rod's pin, a plate down
    # beside the rod to its pin)
    add_box(bm, (sx * 0.16, 0.638, -0.235), (0.012, 0.012, 0.034), "rod")
    add_box(bm, (sx * 0.202, 0.638, TAB_PIN[1]), (0.096, 0.012, 0.012), "rod")
    add_box(bm, (sx * 0.243, (TAB_PIN[0] - 0.007 + 0.644) / 2, TAB_PIN[1]), (0.014, 0.644 - TAB_PIN[0] + 0.007, 0.012), "rod")
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
paint_uv(bm)
lid = link("FoodDrumLid", bm, (M["paint"],))
lid.data.set_sharp_from_angle(angle=math.radians(35))
# (its origin on the hinge's line: the game turns it about its x to lift it)
hinge = P(0.0, HINGE[0], HINGE[1])
lid.data.transform(Matrix.Translation(-hinge))
lid.location = hinge

# ---------------------------------------------------------------- (item 1704) the pedal and its rods
# ("FoodDrumPedal": the levers and the pedal across them, its origin on the pivot: the game turns it about x, its front down. "FoodDrumRod":
# the two rods, its origin on their foot pins, straight up from there; the game puts it at the levers' ends and turns it about x to the
# tabs' pins: as it stands shut, turned the little it leans back to them)
bm = new_bm()
py, pz = PEDAL_PIVOT
for sx in (-1, 1):
    add_box(bm, (sx * LEVER_X, py, pz + (PEDAL_EDGE - LEVER_BACK) / 2 - 0.005), (LEVER_T, LEVER_T, PEDAL_EDGE + LEVER_BACK + 0.01), "rod")
add_box(bm, (0.0, py, pz + (PEDAL_BACK_EDGE + PEDAL_EDGE) / 2), (2 * LEVER_X + LEVER_T, PEDAL_T, PEDAL_EDGE - PEDAL_BACK_EDGE), "pedal")
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
paint_uv(bm)
pedal = link("FoodDrumPedal", bm, (M["paint"],), smooth=False)
piv = P(0.0, py, pz)
pedal.data.transform(Matrix.Translation(-piv))
pedal.location = piv
foot_pin = (py, pz - LEVER_BACK)
ROD_LEN = math.hypot(TAB_PIN[0] - foot_pin[0], TAB_PIN[1] - foot_pin[1])
bm = new_bm()
for sx in (-1, 1):
    add_box(bm, (sx * ROD_X, ROD_LEN / 2, 0.0), (ROD_T, ROD_LEN + 0.008, ROD_T), "rod")
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
paint_uv(bm)
rod = link("FoodDrumRod", bm, (M["paint"],), smooth=False)
rod.location = P(0.0, foot_pin[0], foot_pin[1])
# (leaning back to the tabs' pins: turned about x by the lean, as three turns it (Blender's x the same axis and sense))
rod.rotation_euler = (math.atan2(TAB_PIN[1] - foot_pin[1], TAB_PIN[0] - foot_pin[0]), 0.0, 0.0)
print("FOODDRUM_ROD_LEN", round(ROD_LEN, 4))
# (clear: the levers outside the drum's foot and lowest hoop, the pedal's back edge before its foot, its front edge's underside off the ground
# trodden right down (game/service/drumPedal's PEDAL_DOWN, about 9.5 degrees: 10 for the check))
assert LEVER_X - LEVER_T / 2 - max(PROF[4][0], DOLLY_R) > 0.006, "lever on the hoop or the dolly"
assert pz + PEDAL_BACK_EDGE - DOLLY_R > 0.010, "pedal on the dolly"
assert py - PEDAL_T / 2 - PEDAL_EDGE * math.sin(math.radians(10)) > 0.015, "pedal on the ground"
assert PEDAL_BRACKET[1] < LEVER_X - LEVER_T / 2 - 0.001 and ROD_X - ROD_T / 2 > 0.243 + 0.007, "bracket or rod on the lever or tab"

# ---------------------------------------------------------------- the words on it
# (item 1703, the owner's 「廚餘的文字很糊，看不清。」「然後上面的貼圖也會根據語系做切換。」: from before the shop the lid's top is seen
# nearly edge on, its words squeezed flat; a collector's drum has its word printed big on its side too, upright, read from where people
# stand. So the word stands on its front, between its hoops, laid on its faces round it; the lid's bigger and bolder; each in Chinese,
# Japanese and English, one picture with a band for each (common.py's LangDecalAtlas), the game showing the page's (game/world/printLang).
# Before, 「廚餘」 and 「生ごみ」 lay on the lid alone, 0.15 and 0.05 tall, in a 512 picture at 2400 px a metre)
PRINT = LangDecalAtlas("FoodDrumPrint", ppm=1500, size=(1024, 1536), bold=1.2)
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
    t.data.materials.append(M["white"])
    return t


def lang_texts(name, size, width, height, at, upright):
    return [text_obj(name, WORD[l][0], size * WORD[l][1], width, height, FONTS[l], at, upright) for l in LANGS]


# (the lid's: across its top's middle, as wide as its top lets it (its top 0.512 across), 0.17 tall)
lid_slot = PRINT.add_lang(lang_texts("FoodDrumWordLid", 0.19, 0.40, 0.21, P(0.0, LID_TOP, 0.0), False), lift=0.0012)
# (the front's: on the drum's side between its hoops (0.152 to 0.44 up, a cone 0.212 to 0.229 round), 0.16 tall at 0.30 up, no wider than
# the six faces before it take (0.36 of their 0.47); laid on those faces by front_print below)
FRONT_Y = 0.30
front_slot = PRINT.add_lang(lang_texts("FoodDrumWordFront", 0.16, 0.36, 0.2, P(0.0, FRONT_Y, 0.0), True), quad=False)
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
