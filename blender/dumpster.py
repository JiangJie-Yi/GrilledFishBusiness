"""The shop's dumpster (item 1162, the owner's 「我有新增一個 commercial_dumpster.glb 請幫我放在紅框處，原有的資源回收移置旁邊」 and
「commercial_dumpster.glb 等等放上候，就用 python 重畫一份，然後就移除原本的。」): his model (a Sketchfab front-load dumpster: a green steel
body, its front sloped out toward the top, two black plastic lids ribbed front to back, a steel bar along the front, fork pockets on its
sides, four casters; a hazard label, a CAUTION sticker and a graffiti tag on it) drawn again our own way: commercialDumpster.glb.

As a real two-yard front-load container: 1.80 across, 1.10 deep at its top (its front leaning out 18 cm over its height), its body 1.04
tall on casters 14 cm high, its lids over it to 1.33. Its stickers in the shop's own words (a shop in Taiwan, item 1137's judgement): a
yellow 注意 sticker (請勿丟棄危險物品) and a white label (一般事業廢棄物); no graffiti (the shop's own bin, kept clean).

Item 1182, the owner's 「改成子母垃圾桶，且環境是日本。」: made over as the container of a 子母車 (the 子車: a steel container on casters that
the collection truck, the 母車, takes by the pins on its sides and turns over into its hopper; Japan's コンテナ収集 the same): the US
front-loader's fork pockets gone for a lifting pin on each side (a round steel pin, a flange at its end, on a plate welded on), its black
plastic lids for pressed steel painted as the body (two beads across each, a grey steel grab handle near its front edge), two pressed bands
round its body; its words in Japanese (the shop's in Japan, Yu Gothic Bold): 可燃ごみ stencilled big on its front and its size (容量 1.5m³)
small, a label (事業系一般廃棄物, 火鉢居酒屋 専用) and a sticker (無断投棄禁止, 関係者以外使用禁止). Its size, its lids' hinges and swing as they were.

Item 1279, the owner's 「注意一下，這邊也得是卡通材質」 over it and the bins beside it: its pictures painted as the shop's cartoon pictures
are (flat tones, hard edges): the steel one flat green (it was mottled, grime run down from its top, rust at its foot, scratches), its
stencilled words clean (they were worn through here and there), the inside a dark green in two steps, the lids flat, the stickers flat; the
bags flat black and white, their creases' sheen hard-edged.

Nodes, in the game's frame (y up, its front toward +z, the middle of its foot on the ground at the origin; metres):
- "DumpsterBody": its steel body, the lip round its top, its bands and its pins' plates (item 1182); open at its top (item 1168, the owner's 「這也要可以開」), its
  inside's walls in from the outside's by the steel's thickness at the rim, down to a floor over its foot: one picture (the steel's green
  with its wear and the stickers, the inside's grime, the lids' painted steel (item 1182; black plastic before)).
- "DumpsterLidL", "DumpsterLidR": the two lids, each with its two beads and its grab handle (item 1182), the same picture; each object's origin on its hinge's line (the
  lid's back edge, underneath), so the game lifts it by turning it about its own x.
- "DumpsterBags": the rubbish inside, tied black bags and a white one, lumpy, on its floor and on one another (a picture of their own).
- "DumpsterMetal": the bar along its front and its two brackets, the casters' forks, the lifting pins (item 1182) (grey steel).
- "DumpsterRubber": the casters' wheels.

Run:
    blender -b --factory-startup --python blender/dumpster.py -- <project path> [preview.png]

Item 1863 (the owner's, 2026-12-24: 「垃圾桶的材質感、舊化感得出來，輪子得黑色，整體須符合實際。」): a steel container that's worked: its paint
bleached toward its top and chalky, rust where the paint's gone (the bands' and the lip's edges, the seams at its foot, round the pins' plates,
the lids' front edges), washed down from there in runs; mud from the ground, scores where the truck's arms take it; its bar and its lids'
handles rubbed to the steel; its stickers faded, one's corner folded over. binwear.py's coats, over the places the picture had. The bar, the
casters' forks and the tyres have places in it too (their plain colours were taken for linear light, so the black came out grey): one
material, one draw less each; the casters a tyre with its pressed rim and axle's cap.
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
import binwear as bw  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1162)


def P(x, y, z):
    """the game's frame into Blender's"""
    return Vector((x, -z, y))


def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


# ---------------------------------------------------------------- sizes (metres)
FOOT_Y, TOP_Y = 0.14, 1.18                 # the body's floor over the ground (on its casters) and its top
HALF_FOOT, HALF_TOP = 0.88, 0.90           # half across at its foot and at its top
BACK_FOOT, BACK_TOP = -0.48, -0.50         # its back at its foot and its top
FRONT_FOOT, FRONT_TOP = 0.40, 0.58         # its front at its foot, leaning out to its top
LIP = 0.025                                # the lip round its top, out past the body
LIP_Y = (1.12, 1.19)
LID_BACK_Y, LID_FRONT_Y, LID_T = 1.245, 1.195, 0.05   # the lids' undersides at the back and at the front, their thickness
WHEEL_R, WHEEL_W = 0.06, 0.04
WALL = 0.02                                # (item 1168) the inside's walls in from the outside's at the rim (the steel and its turned edge)
IN_FLOOR = FOOT_Y + 0.05                   # the inside's floor, over the body's foot
# (item 1182: a 子車's lifting pins, one on each side, and the pressed bands round its body)
PIN_Y, PIN_Z = 0.88, 0.03                  # the pins' height and their place front to back (the load's middle, a little forward)
PIN_R, PIN_OUT = 0.03, 0.045               # a pin's radius and how far it stands out from its plate
FLANGE_R, FLANGE_T = 0.045, 0.012          # the flange at its end (the truck's arm can't slip off it)
PLATE, PLATE_T = 0.16, 0.012               # the plate it's welded on: square, how far it stands out of the side
BAND_Y, BAND_H = (0.34, 0.72), 0.04        # the two bands round the body: their heights, how tall each
BAND_OUT, BAND_IN = 0.015, 0.008           # how far a band stands out of the steel, and how far into it (no face in one plane with the steel's)


def front_z(y):
    """the front's z at a height (leaning out toward the top)"""
    return FRONT_FOOT + (FRONT_TOP - FRONT_FOOT) * (y - FOOT_Y) / (TOP_Y - FOOT_Y)


# ---------------------------------------------------------------- the picture: 1024 square. The steel's green: the front at the lower left
# (u 0 to 0.68, v 0 to 0.48: across its 1.8, up its 1.04), its back above it (v 0.5 to 0.98), its sides, lip and pockets at the lower right
# (u 0.7 to 0.99, v 0 to 0.48); the lids' black plastic at the upper right (u 0.7 to 0.99, v 0.5 to 0.98)
S = 1024
pic = np.zeros((S, S, 3), np.float32)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) + 0.5
U, V = xx / S, yy / S                      # (rows from the bottom as Blender keeps them: v up)
GREEN = np.array(hx("#3f7f3b"), np.float32)
# (item 1279: the steel one flat green, its mottle's middle; no grime run down from its top, no rust at its foot, no scratches)
steel = np.broadcast_to(GREEN * 0.95, (S, S, 3))


def region_v(v0, v1):
    return np.clip((V - v0) / (v1 - v0), 0, 1)


for (u0, u1, v0, v1) in ((0.0, 0.68, 0.0, 0.48), (0.0, 0.68, 0.5, 0.98), (0.7, 0.99, 0.0, 0.48)):
    m = (U >= u0) & (U < u1) & (V >= v0) & (V < v1)
    pic[m] = steel[m]
# (item 1168: the inside's grime: dark green gone near black, darker toward its floor (item 1279: one step, flat; it was streaked down from
# the rim and fell smooth); in the strip between the front's place and the sides' (u 0.682 to 0.698, v 0.02 to 0.46), across a wall along
# u, up it along v)
INSIDE_U, INSIDE_V = (0.682, 0.698), (0.02, 0.46)
m = (U >= INSIDE_U[0]) & (U < INSIDE_U[1]) & (V >= INSIDE_V[0]) & (V < INSIDE_V[1])
up_in = region_v(*INSIDE_V)
inside = GREEN[None, None, :] * 0.36 * np.where(up_in > 0.4, 1.0, 0.72)[..., None]
pic[m] = inside[m]
# (item 1182: the lids pressed steel painted as the body, not a front-loader's black plastic: a little paler for the sun on them (item 1279:
# flat; the dust settled toward their backs gone); and a patch of grey steel (u 0.681 to 0.699, v 0.466 to 0.498, by the inside's strip) for
# their grab handles)
m = (U >= 0.7) & (V >= 0.5)
pic[m] = GREEN * 1.04
HANDLE_UV = (0.69, 0.482)
m = (U >= 0.681) & (U < 0.699) & (V >= 0.466) & (V < 0.498)
pic[m] = np.array(hx("#a3a9ad"), np.float32) * 0.97

# ---- (item 1863) worn: each part's place worked over in metres (X across it, Y up from the ground)
RUST, RUST_RUN, PRIMER, MUD = bw.srgb("#69391f"), bw.srgb("#5f3f24"), bw.srgb("#8b8371"), bw.srgb("#7b6749")


def rusted(d, X, Y, k, wide=0.010, much=0.5):
    """rust through the paint along an edge (`d` m from it): a pale rim of primer round it, then the rust"""
    n = bw.noise(X, Y, 0.09, k, 5)
    a = np.clip((n - 0.63 + 0.16 * much) / 0.14, 0, 1)
    edge = wide * 1.7 * a - np.abs(d) + 0.9 * wide * (bw.noise(X, Y, 0.022, k + 3, 3) - 0.55)
    return np.clip((edge + 0.0035) / 0.002 + 0.3, 0, 1) * (a > 0), np.clip(edge / 0.002 + 0.3, 0, 1) * (a > 0)


def work_over(reg, x0, x1, y0, y1, k, kind):
    """a part's place (pixels: r0, r1, c0, c1; `x0..y1` what it covers, m) worn: `kind` front, back or side"""
    r0, r1, c0, c1 = reg
    X, Y = bw.grid(x0, x1, y0, y1, r1 - r0, c1 - c0)
    G = pic[r0:r1, c0:c1].copy()
    G = G * (0.95 + 0.10 * bw.noise(X, Y, 0.30, k, 4))[..., None]
    G = bw.faded(G, X, Y - 0.1, k + 1, 1.1, 0.42)
    # (the shade under the bands and the lip, toward the ground)
    dark = 0.36 * bw.shade(Y - FOOT_Y, 0.05)
    for yb in BAND_Y:
        dark = np.maximum(dark, 0.42 * bw.shade(yb - BAND_H / 2 - Y, 0.018))
    dark = np.maximum(dark, 0.45 * bw.shade(LIP_Y[0] - Y, 0.022))
    G = G * (1 - dark)[..., None]
    # (rain, from under the lip and each band; brown where it's come off rust)
    run = np.maximum(bw.rain(X, Y, LIP_Y[0], k + 2, 0.55, 0.016, 0.42), bw.rain(X, Y, BAND_Y[1] - BAND_H / 2, k + 3, 0.40, 0.014, 0.40))
    run = np.maximum(run, bw.rain(X, Y, BAND_Y[0] - BAND_H / 2, k + 4, 0.20, 0.014, 0.42))
    G = bw.over(G, bw.srgb("#24402a"), run * 0.42)
    red = np.maximum(bw.rain(X, Y, BAND_Y[1] - BAND_H / 2, k + 5, 0.30, 0.010, 0.16), bw.rain(X, Y, BAND_Y[0] - BAND_H / 2, k + 6, 0.18, 0.010, 0.22))
    G = bw.over(G, RUST_RUN, red * 0.75)
    G = bw.over(G, bw.srgb("#b9c4ae"), 0.60 * bw.scratches(X, Y, k + 7, 26, (x0 + 0.05, x1 - 0.05, 0.2, 1.1), (0.04, 0.22), 0.0014))
    # (rust: along the bands' edges, the foot, the lip, its corners)
    pr, ru = np.zeros_like(X), np.zeros_like(X)
    edges = [(Y - (yb + s_ * BAND_H / 2), 0.008, 0.45) for yb in BAND_Y for s_ in (-1, 1)] + [(Y - FOOT_Y, 0.030, 0.95), (Y - LIP_Y[1], 0.012, 0.75)]
    edges += [(X - x0, 0.013, 0.65), (X - x1, 0.013, 0.65)]
    for q, (d, wide, much) in enumerate(edges):
        a, b = rusted(d, X, Y, k + 10 + q * 7, wide, much)
        pr, ru = np.maximum(pr, a), np.maximum(ru, b)
    if kind == "front":
        # (where the bar's brackets are welded on, and a dent's cracked paint)
        for bx in (-0.80, 0.80):
            q = bw.stain(X, Y, bx, 1.06, 0.045, 0.05, k + 60)
            pr, ru = np.maximum(pr, (q > 0) * 0.9), np.maximum(ru, q)
            G = bw.over(G, RUST_RUN, 0.7 * bw.drip(X, Y, bx + 0.012, 1.03, 0.22, 0.006, 4.0))
        q = bw.stain(X, Y, 0.31, 0.44, 0.05, 0.028, k + 61)
        pr, ru = np.maximum(pr, (q > 0) * 0.8), np.maximum(ru, (q > 0.55) * q)
    if kind == "side":
        for zz, yy in ((PIN_Z - 0.09, PIN_Y - 0.09), (PIN_Z + 0.09, PIN_Y - 0.08)):
            G = bw.over(G, RUST_RUN, 0.7 * bw.drip(X, Y, zz, yy, 0.25, 0.007, 7 * zz))
        G = bw.over(G, bw.srgb("#aab3a4"), 0.7 * bw.scratches(X, Y, k + 70, 16, (PIN_Z - 0.2, PIN_Z + 0.2, PIN_Y - 0.22, PIN_Y + 0.15), (0.05, 0.16), 0.0018, 0.25))
    G = bw.over(G, PRIMER, pr * 0.55)
    G = bw.over(G, RUST * (0.8 + 0.5 * bw.noise(X, Y, 0.02, k + 80, 3))[..., None], ru)
    G = bw.over(G, MUD, bw.mud(X, Y - FOOT_Y, k + 90, 0.34, 0.85))
    pic[r0:r1, c0:c1] = G


R = lambda v: int(round(v * S))      # noqa: E731
work_over((0, 497, 0, R(0.68)), -HALF_TOP, HALF_TOP, FOOT_Y, FOOT_Y + (TOP_Y - FOOT_Y) * 497 / S / 0.48, 1863, "front")
work_over((R(0.5), R(0.985), 0, R(0.68)), -HALF_TOP, HALF_TOP, FOOT_Y, FOOT_Y + (TOP_Y - FOOT_Y) * 0.485 / 0.48, 1901, "back")
work_over((0, 511, R(0.7), S), BACK_TOP, BACK_TOP + (FRONT_TOP - BACK_TOP) * 0.3 / 0.29, FOOT_Y, FOOT_Y + (TOP_Y - FOOT_Y) * 511 / S / 0.48, 1947, "side")
# (the lids, from above: bleached and dusty, the puddles' tide lines, rust at their front edges and round the handles, scored along)
r0, r1, c0, c1 = R(0.5), S, R(0.7), S
X, Z = bw.grid(-(HALF_TOP + LIP), HALF_TOP + LIP + 2 * (HALF_TOP + LIP) * 0.01 / 0.29, BACK_TOP, BACK_TOP + (FRONT_TOP + 0.05 - BACK_TOP) * 0.5 / 0.48, r1 - r0, c1 - c0)
L = pic[r0:r1, c0:c1] * (0.92 + 0.16 * bw.noise(X, Z, 0.35, 5, 4))[..., None]
L = bw.over(L, bw.srgb("#c3cbb2"), 0.30 * bw.ease(0.3, 0.7, bw.noise(X, Z, 0.4, 6, 4)))
L = bw.over(L, bw.srgb("#8f8770"), 0.42 * bw.ease(0.46, 0.66, bw.noise(X, Z, 0.22, 7, 5)))
for q, (cx, cz, rr) in enumerate(((-0.55, 0.02, 0.16), (-0.25, 0.28, 0.10), (0.40, -0.02, 0.14), (0.66, 0.24, 0.12), (-0.42, -0.34, 0.09))):
    d = np.hypot((X - cx) * 0.7, Z - cz) - rr * (0.7 + 0.65 * bw.noise(X, Z, 0.14, 20 + q, 3))
    L = np.where((d < -0.004)[..., None], L * 0.88, L)
    L = bw.over(L, bw.srgb("#c9c3b0"), 0.45 * (np.abs(d) < 0.005))
L = bw.over(L, bw.srgb("#bcc4ae"), 0.6 * bw.scratches(X, Z, 9, 34, (-0.85, 0.85, -0.45, 0.55), (0.06, 0.30), 0.0022))
pr, ru = np.zeros_like(X), np.zeros_like(X)
for q, (d, wide, much) in enumerate(((Z - (FRONT_TOP + LIP + 0.012), 0.016, 0.55), (np.abs(X) - 0.004, 0.012, 0.5), (np.abs(X) - (HALF_TOP + LIP), 0.014, 0.5), (Z - BACK_TOP, 0.02, 0.6))):
    a, b = rusted(d, X, Z, 40 + q * 9, wide, much)
    pr, ru = np.maximum(pr, a), np.maximum(ru, b)
for sx in (-1, 1):      # (the paint gone where the hands take the handle, rust round its feet)
    L = bw.over(L, bw.srgb("#a9b0a0"), 0.65 * (bw.stain(X, Z, sx * 0.4695, 0.565, 0.15, 0.035, 50) > 0) * bw.ease(0.4, 0.55, bw.noise(X, Z, 0.05, 51, 4)))
    for px in (-0.09, 0.09):
        q = bw.stain(X, Z, sx * 0.4695 + px, 0.545, 0.030, 0.028, 52 + px)
        ru = np.maximum(ru, q)
L = bw.over(bw.over(L, PRIMER, pr * 0.5), RUST * (0.8 + 0.5 * bw.noise(X, Z, 0.02, 53, 3))[..., None], ru)
pic[r0:r1, c0:c1] = L
# (the inside's strip, streaked and stained; the handles' steel, rubbed)
r0, r1, c0, c1 = R(INSIDE_V[0]), R(INSIDE_V[1]), R(INSIDE_U[0]), R(INSIDE_U[1])
X, Y = bw.grid(0, 0.4, 0, 1, r1 - r0, c1 - c0)
pic[r0:r1, c0:c1] = bw.over(pic[r0:r1, c0:c1], RUST * 0.45, 0.7 * bw.ease(0.45, 0.62, bw.noise(X, Y, 0.16, 60, 4)))
# (the small parts' places: a strip between the front's and the back's (rows 499 to 510): name: x, y, w, h; a wheel's face in the back's lower
# corner (it stands to the wall))
TRIM = {"bar": (4, 500, 250, 9), "fork": (260, 500, 120, 9), "tread": (386, 500, 250, 9), "wheel": (4, 516, 56, 56)}

def trim(name, p_):
    x0, y0, w, h = TRIM[name]
    pic[y0 - 1:y0 + h + 1, x0 - 1:x0 + w + 1] = np.pad(p_, ((1, 1), (1, 1), (0, 0)), mode="edge")


def trim_uv(name, u, v):
    x0, y0, w, h = TRIM[name]
    return ((x0 + 0.5 + min(1.0, max(0.0, u)) * (w - 1)) / S, (y0 + 0.5 + min(1.0, max(0.0, v)) * (h - 1)) / S)


X, Y = bw.grid(-0.86, 0.86, 0, 0.06, 9, 250)
b_ = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#a9aeb0")
b_ = bw.over(b_, bw.srgb("#5c6163"), (Y < 0.015) * 0.6)
b_ = bw.over(b_, RUST, 0.85 * bw.ease(0.55, 0.64, bw.noise(X, Y, 0.09, 70, 4)))
trim("bar", bw.over(b_, bw.srgb("#d5d8d8"), 0.7 * (np.abs(np.abs(X) - 0.45) < 0.13) * (Y > 0.03)))
X, Y = bw.grid(0, 0.4, 0, 0.05, 9, 120)
f_ = np.zeros(X.shape + (3,), np.float32) + bw.srgb("#6d7173")
trim("fork", bw.over(bw.over(f_, RUST, 0.8 * bw.ease(0.48, 0.6, bw.noise(X, Y, 0.05, 71, 4))), MUD, 0.5 * bw.ease(0.5, 0.65, bw.noise(X, Y, 0.04, 72, 3))))
trim("tread", bw.rubber(9, 250, 73, 18))
X, Y = bw.grid(-WHEEL_R * 1.05, WHEEL_R * 1.05, -WHEEL_R * 1.05, WHEEL_R * 1.05, 56, 56)
R_ = np.hypot(X, Y)
w_ = bw.tyre_side(X, Y, WHEEL_R * 0.6, WHEEL_R, 74)
h_ = np.zeros_like(w_) + bw.srgb("#8f9496")
h_ = bw.over(h_, RUST, 0.8 * bw.ease(0.45, 0.6, bw.noise(X, Y, 0.02, 75, 3)))
h_ = np.where((R_ < 0.012)[..., None], bw.srgb("#4d5153"), h_)
trim("wheel", np.where((R_ < WHEEL_R * 0.6)[..., None], h_, w_))

# (the stickers on the front: a yellow 注意 sticker at its upper right, a white label at its upper left; their letters from the font. Item
# 1182: the shop's in Japan, its words Japanese: Yu Gothic Bold, Windows' own Japanese gothic)
FONT = "C:/Windows/Fonts/YuGothB.ttc"
_GLYPHS = {}


def glyphs(text):
    if text in _GLYPHS:
        return _GLYPHS[text]
    tris = []
    if os.path.exists(FONT):
        cu = bpy.data.curves.new("glyphs", "FONT")
        cu.body = text
        cu.font = bpy.data.fonts.load(FONT, check_existing=True)
        cu.align_x, cu.align_y = "CENTER", "CENTER"
        ob = bpy.data.objects.new("glyphs", cu)
        bpy.context.collection.objects.link(ob)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ev.to_mesh()
        me.calc_loop_triangles()
        vs = [(v.co.x, v.co.y) for v in me.vertices]
        tris = [[vs[i] for i in lt.vertices] for lt in me.loop_triangles]
        ev.to_mesh_clear()
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        if tris:
            xs, ys = [p[0] for t in tris for p in t], [p[1] for t in tris for p in t]
            mx, my = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
            tris = [[(x - mx, y - my) for x, y in t] for t in tris]
    _GLYPHS[text] = tris
    return tris


def write(img, text, cx, cy, h, col, max_w=1e9, sx=1.0):
    """the text's letters painted over the picture: middle (cx, cy) in pixels (row up), `h` pixels tall, no wider than `max_w`; `sx` the
    pixels a metre across over those up where it's painted (item 1182: the front's are fewer across, and its letters were drawn 22% wide)"""
    tris = glyphs(text)
    if not tris:
        return
    ys = [p[1] for t in tris for p in t]
    k = h / (max(ys) - min(ys))
    xs = [p[0] for t in tris for p in t]
    k = min(k, max_w / ((max(xs) - min(xs)) * sx))
    h = (max(ys) - min(ys)) * k
    w = (max(xs) - min(xs)) * k * sx
    x0, x1 = int(cx - w / 2) - 2, int(cx + w / 2) + 3
    y0, y1 = int(cy - h / 2) - 2, int(cy + h / 2) + 3
    ss = 3
    cov = np.zeros(((y1 - y0) * ss, (x1 - x0) * ss), np.float32)
    for t in tris:
        q = [((x * k * sx + cx - x0) * ss, (y * k + cy - y0) * ss) for x, y in t]
        a0, a1 = max(0, int(min(p[0] for p in q)) - 1), min(cov.shape[1], int(max(p[0] for p in q)) + 2)
        b0, b1 = max(0, int(min(p[1] for p in q)) - 1), min(cov.shape[0], int(max(p[1] for p in q)) + 2)
        if a1 <= a0 or b1 <= b0:
            continue
        gy, gx = np.mgrid[b0:b1, a0:a1].astype(np.float32) + 0.5
        (ax, ay), (bx, by), (qx, qy) = q
        d1 = (bx - ax) * (gy - ay) - (by - ay) * (gx - ax)
        d2 = (qx - bx) * (gy - by) - (qy - by) * (gx - bx)
        d3 = (ax - qx) * (gy - qy) - (ay - qy) * (gx - qx)
        ins = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
        cov[b0:b1, a0:a1] = np.maximum(cov[b0:b1, a0:a1], ins)
    cov = cov.reshape(y1 - y0, ss, x1 - x0, ss).mean(axis=(1, 3))
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - cov[..., None]) + np.array(col, np.float32) * cov[..., None]


def sticker(img, x0, y0, x1, y1, col, border):
    """a sticker: its paper, a border (pixels, row up; flat, item 1279)"""
    img[y0:y1, x0:x1] = np.array(col, np.float32) * 0.96
    b = 4
    for sl in ((slice(y0, y0 + b), slice(x0, x1)), (slice(y1 - b, y1), slice(x0, x1)), (slice(y0, y1), slice(x0, x0 + b)), (slice(y0, y1), slice(x1 - b, x1))):
        img[sl] = np.array(border, np.float32)


# (the front's region: 0.68 of 1024 across its 1.8 m (387 px a metre), 0.48 up its 1.04 (473 px a metre); the stickers over its upper part)
ppm_x, ppm_y = 0.68 * S / 1.8, 0.48 * S / (TOP_Y - FOOT_Y)
fx = lambda x: (x + HALF_TOP) * ppm_x                    # noqa: E731
fy = lambda y: (y - FOOT_Y) * ppm_y                      # noqa: E731
# (item 1182, the owner's 「改成子母垃圾桶，且環境是日本。」: its words as a Japanese shop's container has them, between the bands (BAND_Y) and
# under the bar: 可燃ごみ stencilled big across the front's middle and its size small at its lower right (item 1279: in clean paint; it was
# weathered with the steel, worn through here and there); a label at the upper left (white, a green border: 事業系一般廃棄物 over
# 火鉢居酒屋 専用), a sticker at the upper right (white, a red border: 無断投棄禁止 in red over 関係者以外使用禁止))
ASPECT = ppm_x / ppm_y


def stencil(text, cx, cy, h, max_w, col):
    """painted letters: their cover (write's, in a layer of their own), the paint flat over the steel"""
    lay = np.zeros((S, S, 3), np.float32)
    write(lay, text, cx, cy, h, (1, 1, 1), max_w, ASPECT)
    return mix(pic, col, lay[..., 0])


# (item 1703, the owner's 「然後上面的貼圖也會根據語系做切換」: the stickers' paper painted here, all their words and the stencilled ones
# printed over the front in each of the page's languages (DUMPSTER_WORDS below, a picture of their own); they were painted here in Japanese)
sticker(pic, int(fx(-0.68)), int(fy(0.79)), int(fx(-0.30)), int(fy(0.97)), hx("#f4f3ee"), hx("#2c6e3a"))
sticker(pic, int(fx(0.30)), int(fy(0.79)), int(fx(0.70)), int(fy(0.97)), hx("#f6f5f0"), hx("#c62a22"))
# (item 1863: out in the weather: bleached and yellowed, water drawn in at their edges, scored; the red one's lower corner folded over on
# itself, its white back out, the paint under it paler (the sun's not got at the glue) and its shade; the green one's corner torn off)
for q, (x0, y0, x1, y1) in enumerate(((-0.68, 0.79, -0.30, 0.97), (0.30, 0.79, 0.70, 0.97))):
    c0, c1, r0, r1 = int(fx(x0)), int(fx(x1)), int(fy(y0)), int(fy(y1))
    X, Y = bw.grid(x0, x1, y0, y1, r1 - r0, c1 - c0)
    st = pic[r0:r1, c0:c1]
    st = bw.over(st, bw.srgb("#e6dcc0"), 0.42 * (0.4 + bw.noise(X, Y, 0.12, 80 + q, 4)))
    d_ = np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y))
    st = bw.over(st, bw.srgb("#6d5b40"), 0.55 * np.exp(-d_ / 0.007) * bw.ease(0.35, 0.6, bw.noise(X, Y, 0.03, 82 + q, 4)))
    st = bw.over(st, bw.srgb("#8a6a48"), 0.45 * bw.rain(X, Y, y1, 84 + q, 0.15, 0.012, 0.4))
    st = bw.over(st, bw.srgb("#fbfaf4"), 0.8 * bw.scratches(X, Y, 86 + q, 9, (x0, x1, y0, y1), (0.03, 0.12), 0.0014))
    under = GREEN * 0.80 * (0.95 + 0.1 * bw.noise(X, Y, 0.03, 88, 3))[..., None]
    if q:
        # (over a line across its lower left corner: past it nothing, this side of it the flap)
        u_ = (X - x0) + (Y - y0) - 0.052
        flap = (u_ > 0) & ((X - x0) < 0.052) & ((Y - y0) < 0.052)
        st = np.where((u_ < 0)[..., None], under, st)
        st = np.where(((u_ > 0) & (u_ < 0.062) & ((X - x0) < 0.062) & ((Y - y0) < 0.062))[..., None], st * 0.66, st)
        st = np.where(flap[..., None], bw.srgb("#d9d4c4") * (0.86 + 0.14 * np.clip(u_ / 0.05, 0, 1))[..., None], st)
    else:
        torn = (x1 - X) + (y1 - Y) * 0.8 - 0.045 + 0.030 * (bw.noise(X, Y, 0.02, 90, 4) - 0.5)
        st = np.where((torn < 0.004)[..., None], bw.srgb("#efece2") * 0.95, st)
        st = np.where((torn < 0)[..., None], under, st)
    pic[r0:r1, c0:c1] = st
PIC = image("dumpster", np.clip(pic, 0, 1).astype(np.float32))

# (item 1168) the bags' plastic: a picture 256 by 128, the black bags' at its left half, the white one's at its right; each a sheen pulled
# into creases (long streaks one way, a few lighter folds), the white a little see-through grey where it's thin. Item 1279: flat, the
# black's gleam one hard-edged stroke on its upper left shoulder (two steps: the sheen and its bright middle; each bag has the picture laid
# on it from the front, its across and up as the picture's (bag()'s uv_of), so each has it in the same place, the light from its upper
# left), the white's creases a hard-edged grey; they were soft streaks and folds (the folds' finer noise made hard came out as bands round
# each bag)
BS = 256
by, bx = np.mgrid[0:BS // 2, 0:BS].astype(np.float32) + 0.5
bu, bv = bx / BS, by / (BS // 2)
crease = fbm(BS, 10, 3, 4)[:BS // 2, :]
black = np.broadcast_to(np.array(hx("#202126"), np.float32), (BS // 2, BS, 3))
GLEAM_AT, GLEAM_R, GLEAM_TURN = (0.33, 0.70), (0.13, 0.045), math.radians(40)   # (across the bag 0..1, up it 0..1; its half length, width)
gu, gv = (bu - 0.02) / 0.46 - GLEAM_AT[0], bv - GLEAM_AT[1]
ga = gu * math.cos(GLEAM_TURN) + gv * math.sin(GLEAM_TURN)
gb = -gu * math.sin(GLEAM_TURN) + gv * math.cos(GLEAM_TURN)
gleam = (ga / GLEAM_R[0]) ** 2 + (gb / GLEAM_R[1]) ** 2
black = np.where((gleam < 1)[..., None], np.array(hx("#41444c"), np.float32), black)
black = np.where((gleam < 0.3)[..., None], np.array(hx("#6c707a"), np.float32), black)
white = np.broadcast_to(np.array(hx("#dcdfda"), np.float32), (BS // 2, BS, 3))
white = np.where((crease < 0.22)[..., None], np.array(hx("#b2b6b1"), np.float32), white)
bagpic = np.where((bu < 0.5)[..., None], black, white)
BAG_PIC = image("DumpsterBags", np.clip(bagpic, 0, 1).astype(np.float32))

M = {
    "body": pbr("Dumpster", (1, 1, 1), tex=PIC, rough=0.55),
    "bags": pbr("DumpsterBags", (1, 1, 1), tex=BAG_PIC, rough=0.35),
}
parts = []


def link(name, bm, mat, uv=None):
    """an object of the mesh, each face facing out from the middle of its own piece (`centre` per face set by the builder), flat"""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = False
    parts.append(o)
    return o


def quad_uv(f, uvl, fn):
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = fn(co.x, co.z, -co.y)


def box(bm, uvl, c, size, fn, skip=()):
    """a box (the game's frame: middle c, size (x, y, z)), each face's points' places in the picture by fn(x, y, z); `skip` its faces left out
    ('y0' its foot)"""
    hxs, hys, hzs = size[0] / 2, size[1] / 2, size[2] / 2
    vs = {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                vs[(sx, sy, sz)] = bm.verts.new(P(c[0] + sx * hxs, c[1] + sy * hys, c[2] + sz * hzs))
    faces = {'x0': [(-1, -1, -1), (-1, -1, 1), (-1, 1, 1), (-1, 1, -1)], 'x1': [(1, -1, -1), (1, 1, -1), (1, 1, 1), (1, -1, 1)],
             'y0': [(-1, -1, -1), (1, -1, -1), (1, -1, 1), (-1, -1, 1)], 'y1': [(-1, 1, -1), (-1, 1, 1), (1, 1, 1), (1, 1, -1)],
             'z0': [(-1, -1, -1), (-1, 1, -1), (1, 1, -1), (1, -1, -1)], 'z1': [(-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]}
    for k, corners in faces.items():
        if k in skip:
            continue
        f = bm.faces.new([vs[c_] for c_ in corners])
        if uvl is not None:
            quad_uv(f, uvl, fn)


# the places in the picture: the front's (across and up it), the back's, the sides' and the bits' (the lower right), the lids' (upper right)
def uv_front(x, y, z):
    return (min(0.679, max(0.001, (x + HALF_TOP) / (2 * HALF_TOP) * 0.68)), (y - FOOT_Y) / (TOP_Y - FOOT_Y) * 0.48)


def uv_back(x, y, z):
    return ((x + HALF_TOP) / (2 * HALF_TOP) * 0.68, 0.5 + (y - FOOT_Y) / (TOP_Y - FOOT_Y) * 0.48)


def uv_side(x, y, z):
    return (0.7 + (z - BACK_TOP) / (FRONT_TOP - BACK_TOP) * 0.29, max(0.0, min(0.48, (y - FOOT_Y) / (TOP_Y - FOOT_Y) * 0.48)))


def uv_lid(x, y, z):
    return (0.7 + ((x + HALF_TOP + LIP) / (2 * (HALF_TOP + LIP))) * 0.29, 0.5 + (z - BACK_TOP) / (FRONT_TOP + 0.05 - BACK_TOP) * 0.48)


# ---------------------------------------------------------------- the body: its five outer faces, open at its top (item 1168), the rim round
# its mouth, its inside's walls and floor; the lip, the pockets
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
c = {}
for sx in (-1, 1):
    for top in (0, 1):
        for front in (0, 1):
            x = sx * (HALF_TOP if top else HALF_FOOT)
            y = TOP_Y if top else FOOT_Y
            z = (FRONT_TOP if top else FRONT_FOOT) if front else (BACK_TOP if top else BACK_FOOT)
            c[(sx, top, front)] = bm.verts.new(P(x, y, z))
for key, corners, fn in (
    ('front', [(-1, 0, 1), (1, 0, 1), (1, 1, 1), (-1, 1, 1)], uv_front),
    ('back', [(-1, 0, 0), (-1, 1, 0), (1, 1, 0), (1, 0, 0)], uv_back),
    ('left', [(-1, 0, 0), (-1, 0, 1), (-1, 1, 1), (-1, 1, 0)], uv_side),
    ('right', [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)], uv_side),
    ('foot', [(-1, 0, 0), (1, 0, 0), (1, 0, 1), (-1, 0, 1)], uv_side),
):
    f = bm.faces.new([c[k] for k in corners])
    quad_uv(f, uvl, fn)


# (item 1168: the inside: its walls in from the outside's by WALL at the rim, down to its floor IN_FLOOR over the foot; the outside's lean
# kept (the front out toward the top, the back a little); its corners' places in the grime's strip, across along u, up along v)
def half_at(y):
    return HALF_FOOT + (HALF_TOP - HALF_FOOT) * (y - FOOT_Y) / (TOP_Y - FOOT_Y)


def back_at(y):
    return BACK_FOOT + (BACK_TOP - BACK_FOOT) * (y - FOOT_Y) / (TOP_Y - FOOT_Y)


ic = {}
for sx in (-1, 1):
    for top in (0, 1):
        for front in (0, 1):
            y = TOP_Y if top else IN_FLOOR
            ic[(sx, top, front)] = bm.verts.new(P(sx * (half_at(y) - WALL), y, (front_z(y) - WALL) if front else (back_at(y) + WALL)))


def inside_quad(corners, across):
    """a face of the inside, its corners (key, how far across it 0..1) laid in the grime's strip by how far across and how high"""
    f = bm.faces.new([ic[k] for k in corners])
    for lp, a in zip(f.loops, across):
        y = lp.vert.co.z
        lp[uvl].uv = (INSIDE_U[0] + (INSIDE_U[1] - INSIDE_U[0]) * a, INSIDE_V[0] + (INSIDE_V[1] - INSIDE_V[0]) * (y - IN_FLOOR) / (TOP_Y - IN_FLOOR))
    return f


inside_quad([(-1, 0, 1), (-1, 1, 1), (1, 1, 1), (1, 0, 1)], [0, 0, 1, 1])
inside_quad([(-1, 0, 0), (1, 0, 0), (1, 1, 0), (-1, 1, 0)], [0, 1, 1, 0])
inside_quad([(-1, 0, 0), (-1, 1, 0), (-1, 1, 1), (-1, 0, 1)], [0, 0, 1, 1])
inside_quad([(1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)], [0, 1, 1, 0])
floor_f = bm.faces.new([ic[k] for k in [(-1, 0, 0), (-1, 0, 1), (1, 0, 1), (1, 0, 0)]])
for lp, (a, b) in zip(floor_f.loops, [(0, 0), (0, 1), (1, 1), (1, 0)]):
    lp[uvl].uv = (INSIDE_U[0] + (INSIDE_U[1] - INSIDE_U[0]) * a, INSIDE_V[0] + (INSIDE_V[1] - INSIDE_V[0]) * 0.08 * b)
# (the rim: the outside's top edge to the inside's, four strips, the steel's green)
for corners in ([(-1, 1, 1), (1, 1, 1)], [(1, 1, 0), (-1, 1, 0)], [(-1, 1, 0), (-1, 1, 1)], [(1, 1, 1), (1, 1, 0)]):
    a, b = corners
    f = bm.faces.new([c[a], c[b], ic[b], ic[a]])
    quad_uv(f, uvl, uv_side)
# (the lip round its top: four strips standing out past the body, from 1.12 up to 1.19)
ly0, ly1 = LIP_Y
mid = (ly0 + ly1) / 2
box(bm, uvl, (0, mid, front_z(mid) + LIP / 2), (2 * (HALF_TOP + LIP), ly1 - ly0, LIP), uv_front)
box(bm, uvl, (0, mid, BACK_TOP - LIP / 2), (2 * (HALF_TOP + LIP), ly1 - ly0, LIP), uv_back)
for sx in (-1, 1):
    box(bm, uvl, (sx * (HALF_TOP + LIP / 2), mid, (BACK_TOP + FRONT_TOP) / 2), (LIP, ly1 - ly0, FRONT_TOP - BACK_TOP), uv_side)
# (item 1182: no fork pockets (a US front-loader's sleeves): a 子車's, its lifting pins' plates welded on its sides (the pins themselves
# in the grey steel, below); two pressed bands round it, the front's and the back's across its whole width and round its corners, the
# sides' between them (each band's ends inside the next's, none of their faces in one plane with the steel's or another's))
for sx in (-1, 1):
    hp = half_at(PIN_Y)
    box(bm, uvl, (sx * (hp + PLATE_T / 2 - 0.002), PIN_Y, PIN_Z), (PLATE_T + 0.004, PLATE, PLATE), uv_side)
for yb in BAND_Y:
    hb, fz, bz = half_at(yb), front_z(yb), back_at(yb)
    box(bm, uvl, (0, yb, fz + (BAND_OUT - BAND_IN) / 2), (2 * (hb + BAND_OUT), BAND_H, BAND_OUT + BAND_IN), uv_front)
    box(bm, uvl, (0, yb, bz - (BAND_OUT - BAND_IN) / 2), (2 * (hb + BAND_OUT), BAND_H, BAND_OUT + BAND_IN), uv_back)
    for sx in (-1, 1):
        box(bm, uvl, (sx * (hb + (BAND_OUT - BAND_IN) / 2), yb, (fz + bz) / 2), (BAND_OUT + BAND_IN, BAND_H, (fz - BAND_IN) - (bz + BAND_IN)), uv_side)
body = link("DumpsterBody", bm, M["body"])

# (the lids: two slabs over the lip, the back higher, a seam between them; four ribs on each from back to front. Item 1168: each an object of
# its own, its origin on its hinge's line (its back edge, underneath: the game lifts it by turning it about its own x), its points built
# about that and its places in the picture from where they are on the dumpster)
lid_objs = []
for sx in (-1, 1):
    xa, xb = (sx * 0.004, sx * (HALF_TOP + LIP + 0.01))
    x0, x1 = min(xa, xb), max(xa, xb)
    zb, zf = BACK_TOP - LIP - 0.01, FRONT_TOP + LIP + 0.025
    yb, yf = LID_BACK_Y, LID_FRONT_Y
    hx_, hy_, hz_ = (x0 + x1) / 2, yb, zb
    lb = bmesh.new()
    luv = lb.loops.layers.uv.new()

    def at(x, y, z):
        return P(x - hx_, y - hy_, z - hz_)

    def lid_uv(x, y, z):
        return uv_lid(x + hx_, y + hy_, z + hz_)

    vs = {}
    for xi, x in ((0, x0), (1, x1)):
        for zi, z in ((0, zb), (1, zf)):
            yl = yb + (yf - yb) * zi
            vs[(xi, zi, 0)] = lb.verts.new(at(x, yl, z))
            vs[(xi, zi, 1)] = lb.verts.new(at(x, yl + LID_T, z))
    for corners in ([(0, 0, 1), (0, 1, 1), (1, 1, 1), (1, 0, 1)], [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [(0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)],
                    [(1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)], [(0, 0, 0), (0, 0, 1), (1, 0, 1), (1, 0, 0)], [(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)]):
        f = lb.faces.new([vs[k] for k in corners])
        quad_uv(f, luv, lid_uv)
    def on_top(xa, xb, za, zb_, lo, hi, uvf):
        """a block on the lid's top (which slopes down to its front): across xa..xb, front to back za..zb_, from `lo` to `hi` over it"""
        rv = {}
        for zi, z in ((0, za), (1, zb_)):
            yl = yb + (yf - yb) * (z - zb) / (zf - zb) + LID_T
            for xi, xr in ((0, xa), (1, xb)):
                rv[(xi, zi, 0)] = lb.verts.new(at(xr, yl + lo, z))
                rv[(xi, zi, 1)] = lb.verts.new(at(xr, yl + hi, z))
        for corners in ([(0, 0, 1), (0, 1, 1), (1, 1, 1), (1, 0, 1)], [(0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)], [(1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0)],
                        [(0, 0, 0), (0, 0, 1), (1, 0, 1), (1, 0, 0)], [(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)], [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)]):
            f = lb.faces.new([rv[k_] for k_ in corners])
            quad_uv(f, luv, uvf)

    # (item 1182: pressed steel, not a front-loader's ribbed plastic: two beads across it, a third and two thirds of the way back from its
    # front; a grab handle near its front edge at its middle, two posts and a bar in the grey steel)
    for t in (0.36, 0.7):
        zc = zf - (zf - zb) * t
        on_top(x0 + 0.05, x1 - 0.05, zc - 0.03, zc + 0.03, -0.002, 0.012, lid_uv)
    hm, hz = (x0 + x1) / 2, zf - 0.08
    for px in (-0.09, 0.09):
        on_top(hm + px - 0.01, hm + px + 0.01, hz - 0.012, hz + 0.012, -0.002, 0.04, lambda *_: HANDLE_UV)
    on_top(hm - 0.11, hm + 0.11, hz - 0.01, hz + 0.01, 0.028, 0.046, lambda *_: HANDLE_UV)
    # (item 1863: the slab's edges a strip of its plain top along them, not the top's rusty edge run down them in stripes)
    lb.faces.ensure_lookup_table()
    for f in lb.faces[:6]:
        f.normal_update()
        if abs(f.normal.z) < 0.5:
            quad_uv(f, luv, (lambda x, y, z: lid_uv(x, y, z - 0.10 + y * 0.5)) if abs(f.normal.y) > 0.5 else (lambda x, y, z: lid_uv(x - sx * (0.10 + y * 0.5), y, z)))
    o = link("DumpsterLid" + ("L" if sx < 0 else "R"), lb, M["body"])
    o.location = P(hx_, hy_, hz_)
    lid_objs.append(o)


# (item 1168: the rubbish inside: tied bags, lumpy, on its floor and one on the others. Each a ball of 80 faces (an icosphere twice cut) drawn out to its size,
# pushed in and out a little at random, its underside flattened where it sits; on top its neck gathered up into a knot (shut: a short tube
# narrowing, a knot round it, ended in a ladder). Its places in the bags' picture laid on it from the front (no seam round it): across along
# u (the black ones in its left half, the white one in its right), up along v)
def bag(bm, uvl, c, size, white, k):
    r = np.random.default_rng(1168 + k)
    g = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    verts = g["verts"]
    sit = c[1] - size[1] * 0.72
    for v in verts:
        d = Vector((v.co.x, v.co.z, -v.co.y))            # (the ball's own point, the game's frame)
        lump = 1 + r.uniform(-0.1, 0.1)
        p = Vector((c[0] + d.x * size[0] * lump, c[1] + d.y * size[1] * lump, c[2] + d.z * size[2] * lump))
        p.y = max(p.y, sit)                              # (flat where it sits)
        v.co = P(*p)
    u0 = 0.5 if white else 0.0

    def uv_of(q):
        gx, gy = q.x - c[0], q.z - c[1]
        return (u0 + 0.02 + 0.46 * max(0.0, min(1.0, 0.5 + gx / (2.4 * size[0]))), max(0.0, min(1.0, 0.5 + gy / (2.4 * size[1]))))

    for f in {f for v in verts for f in v.link_faces}:
        for lp in f.loops:
            lp[uvl].uv = uv_of(lp.vert.co)
    # (its neck and knot: rings round its top, narrowing, a knot's swelling, shut at both ends in ladders (its foot inside the bag))
    top = c[1] + size[1] * 0.92
    rings = []
    for rr, dy in ((0.05, -0.04), (0.017, 0.07), (0.03, 0.10), (0.011, 0.125)):
        rings.append([bm.verts.new(P(c[0] + rr * math.cos(a), top + dy, c[2] + rr * math.sin(a))) for a in [2 * math.pi * i / 6 + 0.3 * k for i in range(6)]])
    for i in range(len(rings) - 1):
        for j in range(6):
            f = bm.faces.new((rings[i][j], rings[i][(j + 1) % 6], rings[i + 1][(j + 1) % 6], rings[i + 1][j]))
            for lp in f.loops:
                lp[uvl].uv = uv_of(lp.vert.co)
    for cap in (ladder_fill(bm, rings[-1]), ladder_fill(bm, list(reversed(rings[0])))):
        for f in cap or []:
            for lp in f.loops:
                lp[uvl].uv = uv_of(lp.vert.co)


bm = bmesh.new()
buv = bm.loops.layers.uv.new()
BAGS = [  # (its middle, its half-sizes across, up, deep; white or not): three along the back on the inside's floor, one before them, one
          # on top of two; each inside the walls by more than its own size (its lumps too), the knots under the rim
    ((-0.53, IN_FLOOR + 0.24, -0.19), (0.27, 0.25, 0.24), False),
    ((0.0, IN_FLOOR + 0.22, -0.19), (0.26, 0.23, 0.24), False),
    ((0.53, IN_FLOOR + 0.25, -0.18), (0.27, 0.26, 0.24), True),
    ((-0.38, IN_FLOOR + 0.2, 0.17), (0.24, 0.21, 0.19), False),
    ((0.26, IN_FLOOR + 0.6, -0.12), (0.26, 0.22, 0.23), False),
]
for k, (c_, size, white) in enumerate(BAGS):
    bag(bm, buv, c_, size, white, k)
bags = link("DumpsterBags", bm, M["bags"])
for poly in bags.data.polygons:
    poly.use_smooth = True



# ---------------------------------------------------------------- the bar along its front and its brackets; the casters' forks
def cylinder(bm, a, b, r, sides):
    """a round bar from a to b (the game's frame), its ends shut by ladders"""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    side = (Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))).cross(d).normalized()
    up = d.cross(side).normalized()
    rings = []
    for e in (a, b):
        rings.append([bm.verts.new(P(*(e + side * (r * math.cos(2 * math.pi * k / sides)) + up * (r * math.sin(2 * math.pi * k / sides))))) for k in range(sides)])
    for k in range(sides):
        k2 = (k + 1) % sides
        bm.faces.new((rings[0][k], rings[0][k2], rings[1][k2], rings[1][k]))
    ladder_fill(bm, rings[1])
    ladder_fill(bm, list(reversed(rings[0])))


def mapped(bm, uvl, n0, fn):
    """the faces made since the n0-th given their places in the picture by fn(x, y, z, the face's facing)"""
    bm.faces.ensure_lookup_table()
    for f in bm.faces[n0:]:
        f.normal_update()
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = fn(co.x, co.z, -co.y, f)


bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
bar_y = 1.07
bar_z = front_z(bar_y) + 0.05
cylinder(bm, (-HALF_TOP + 0.04, bar_y, bar_z), (HALF_TOP - 0.04, bar_y, bar_z), 0.018, 8)
mapped(bm, uvl, 0, lambda x, y, z, f: trim_uv("bar", x / 1.72 + 0.5, (y - bar_y) / 0.036 + 0.5))
n0 = len(bm.faces)
for sx in (-1, 1):
    box(bm, None, (sx * (HALF_TOP - 0.10), bar_y, front_z(bar_y) + 0.025), (0.03, 0.04, 0.05), None)
WHEELS = [(sx * 0.72, sz) for sx in (-1, 1) for sz in (BACK_FOOT + 0.12, FRONT_FOOT - 0.12)]
for wx, wz in WHEELS:
    # (the fork: two cheeks either side of the wheel, up to a plate under the body, swivelled a little its own way as it was last left; the
    # axle's bolt through them)
    for side in (-1, 1):
        box(bm, None, (wx + side * (WHEEL_W / 2 + 0.008), WHEEL_R + 0.028, wz), (0.008, 0.076, 0.044), None)
        cylinder(bm, (wx + side * (WHEEL_W / 2 + 0.011), WHEEL_R, wz), (wx + side * (WHEEL_W / 2 + 0.018), WHEEL_R, wz), 0.013, 6)
    box(bm, None, (wx, FOOT_Y - 0.008, wz), (WHEEL_W + 0.05, 0.016, 0.10), None)
mapped(bm, uvl, n0, lambda x, y, z, f: trim_uv("fork", (x * 3.1 + z * 2.3) % 1.0 * 0.8 + 0.1, (y * 6.0 + z * 3.0) % 1.0 * 0.7 + 0.15))
# (item 1182: the lifting pins out of their plates (the body's), one each side: a round pin, a flange at its end; the truck's arms take
# them and turn it over into its hopper)
n0 = len(bm.faces)
for sx in (-1, 1):
    hp = half_at(PIN_Y) + PLATE_T
    cylinder(bm, (sx * (hp - 0.003), PIN_Y, PIN_Z), (sx * (hp + PIN_OUT), PIN_Y, PIN_Z), PIN_R, 10)
    cylinder(bm, (sx * (hp + PIN_OUT - 0.002), PIN_Y, PIN_Z), (sx * (hp + PIN_OUT + FLANGE_T), PIN_Y, PIN_Z), FLANGE_R, 12)
mapped(bm, uvl, n0, lambda x, y, z, f: trim_uv("bar", 0.5 + (z - PIN_Z) * 2.6, 0.75 + (y - PIN_Y) * 3.0))
metal = link("DumpsterMetal", bm, M["body"])
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
for wx, wz in WHEELS:
    # (a tyre, 14 round, its shoulders cut back, its faces flat)
    n, h_ = 14, WHEEL_W / 2
    rs = [[bm.verts.new(P(wx + x_, WHEEL_R + r_ * math.cos(2 * math.pi * j / n), wz + r_ * math.sin(2 * math.pi * j / n))) for j in range(n)]
          for x_, r_ in ((-h_, WHEEL_R - 0.006), (-h_ + 0.006, WHEEL_R), (h_ - 0.006, WHEEL_R), (h_, WHEEL_R - 0.006))]
    for i in range(3):
        for j in range(n):
            f = bm.faces.new((rs[i][j], rs[i][(j + 1) % n], rs[i + 1][(j + 1) % n], rs[i + 1][j]))
            for lp, (jj, q) in zip(f.loops, ((j, i), (j + 1, i), (j + 1, i + 1), (j, i + 1))):
                lp[uvl].uv = trim_uv("tread", jj / n, (0.0, 0.18, 0.82, 1.0)[q])
    for ring_ in (rs[-1], list(reversed(rs[0]))):
        for f in ladder_fill(bm, ring_):
            for lp in f.loops:
                co = lp.vert.co
                lp[uvl].uv = trim_uv("wheel", (-co.y - wz) / (2.1 * WHEEL_R) + 0.5, (co.z - WHEEL_R) / (2.1 * WHEEL_R) + 0.5)
tyres = link("DumpsterRubber", bm, M["body"])


def joined(objs, name):
    """(item 1863) those objects one mesh (they're one material): one draw and one ink line, not one each"""
    bpy.ops.object.select_all(action="DESELECT")
    for o_ in objs:
        o_.select_set(True)
        if o_ is not objs[0]:
            parts.remove(o_)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = objs[0].data.name = name
    return objs[0]


joined([body, metal, tyres], "DumpsterBody")

# ---------------------------------------------------------------- its words (item 1703): in each of the page's languages, one picture with a
# band for each (common.py's LangDecalAtlas; the game shows the page's band, game/world/printLang); each a quad on the front, leaning out as
# it does, 2 mm off it: the stencilled word big between the bands, its size small at its lower right, the label's two lines and the
# sticker's two over their paper (painted on the steel). As a Taiwan shop's are, a Japanese one's (as they were), and English
PAINT, LABEL_INK, RED, BLACK = "#eeede6", "#1d3a25", "#c62a22", "#1a1a1a"
DUMPSTER_WORDS = [
    # (its name, its middle (x, y up the front), letters' height, no wider than, colour, its words: zh, ja, en)
    ("DumpsterWordBig", (0.0, 0.53), 0.16, 1.30, PAINT, ("一般垃圾", "可燃ごみ", "BURNABLE")),
    ("DumpsterWordSize", (0.58, 0.22), 0.036, 0.30, PAINT, ("容量 1.5m³", "容量 1.5m³", "CAPACITY 1.5m³")),
    ("DumpsterWordLabel", (-0.49, 0.915), 0.038, 0.33, LABEL_INK, ("營業用一般廢棄物", "事業系一般廃棄物", "COMMERCIAL WASTE")),
    ("DumpsterWordLabel2", (-0.49, 0.845), 0.030, 0.27, LABEL_INK, ("火鉢居酒屋 專用", "火鉢居酒屋 専用", "HIBACHI IZAKAYA ONLY")),
    ("DumpsterWordSticker", (0.50, 0.905), 0.060, 0.34, RED, ("禁止亂丟", "無断投棄禁止", "NO DUMPING")),
    ("DumpsterWordSticker2", (0.50, 0.83), 0.030, 0.32, BLACK, ("非本店人員禁止使用", "関係者以外使用禁止", "STAFF USE ONLY")),
]
LEAN = math.atan2(FRONT_TOP - FRONT_FOOT, TOP_Y - FOOT_Y)
WORD_OUT = 0.002
PRINT = LangDecalAtlas("DumpsterPrint", ppm=900, size=(1024, 1536), bold=0.8)
for name, (wx, wy), h, w, col, texts in DUMPSTER_WORDS:
    # (its middle on the front, out along the front's own facing)
    at = P(wx, wy, front_z(wy)) + P(0.0, -math.sin(LEAN), math.cos(LEAN)) * WORD_OUT
    PRINT.add_lang([lang_word(name, t, l, h, w, col, at, (math.radians(90) + LEAN, 0.0, 0.0)) for t, l in zip(texts, LANGS)], lift=0.0)
PRINT.finish()
for sl in PRINT.slots:
    s0, t0, s1, t1 = sl["box"]
    q = sl["quad"]
    ys = [(q.matrix_world @ Vector((0.0, t, 0.0))).z for t in (t0, t1)]
    xs = [(q.matrix_world @ Vector((s, 0.0, 0.0))).x for s in (s0, s1)]
    # (clear of the bands, the lip and the front's edges)
    for yb in BAND_Y:
        assert ys[1] < yb - BAND_H / 2 - 0.004 or ys[0] > yb + BAND_H / 2 + 0.004, (sl["name"], "on a band", ys)
    assert ys[0] > FOOT_Y + 0.02 and ys[1] < LIP_Y[0] - 0.01 and max(abs(x) for x in xs) < HALF_FOOT - 0.03, (sl["name"], ys, xs)
# (all of them one mesh: one draw (see-through, the room's merge leaves them out))
quads = [sl["quad"] for sl in PRINT.slots]
bpy.ops.object.select_all(action="DESELECT")
for q in quads:
    q.select_set(True)
bpy.context.view_layer.objects.active = quads[0]
bpy.ops.object.join()
words = bpy.context.view_layer.objects.active
words.name = "DumpsterWords"
words.data.name = "DumpsterWords"
parts.append(words)

root = bpy.data.objects.new("Dumpster", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("DUMPSTER_TRIS", sum(tris.values()), tris)
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(2.1, 1.9, 2.9)
    cam.rotation_euler = (P(0, 0.6, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.2, 0.5)
    for turn_ in ((0.9, 0.0, -1.0), (1.0, 0.0, 3.4)):      # (item 1863: its shaded sides seen too)
        fl = bpy.data.objects.new("Fill", bpy.data.lights.new("Fill", "SUN"))
        fl.data.energy = 1.4
        bpy.context.collection.objects.link(fl)
        fl.rotation_euler = turn_
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "commercialDumpster.glb"),
            os.path.join(PROJECT, "blender", "dumpster.blend"), PREVIEW)
if PREVIEW:
    for tag, at_ in (("-side", (3.0, 1.2, 1.3)), ("-low", (1.7, 0.7, 2.4))):
        cam.location = P(*at_)
        cam.rotation_euler = (P(0, 0.6, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.render.filepath = PREVIEW.replace(".png", tag + ".png")
        bpy.ops.render.render(write_still=True)
print("DUMPSTER_DONE")
