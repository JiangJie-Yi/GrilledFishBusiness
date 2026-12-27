"""The owner's scooter (item 2032, the owner's 「這邊新增一台摩托車(紅框)，好天氣時，老闆會騎著機車外出採買生鮮食」, and of its kind 「老闆的機車參考…佈線亦可參考」: a
step-through underbone, vermilion, a big pale leg shield before it, a box for the market's catch behind the seat): what shops/grill/guestbar/scooter.tsx stands on the
gravel beside the menu board, and guestbar/marketRide.ts has him ride off to the market on. Our own machine, drawn from what such a one is made of, not from any other's
shape: cut to him (a body as wide as it's deep, arms of a quarter of a unit, no taller than its mirrors), its leg shield a fish's fin.

scooter.glb (three's frame, y up, +z the way it goes, +x its left (the side its stand's on, and he gets on from); the origin on the ground under the rear axle's middle; in
the room floor's own units, 0.59 of them a metre of the people's; 1.07 long, 0.40 wide over its grips, 0.75 to its mirrors):
- "ScooterBody" (the frame, the shield, the seat, the engine, the pipe, the rack and the box on it), "ScooterFork" (what turns with its bars: its origin on the steering's
  axis, HEAD), "ScooterWheelF", "ScooterWheelR" (each its axle's middle), "ScooterStand" (the side stand, down; its origin its pivot), "ScooterKick" (the kick starter,
  up; its pivot), "ScooterLid" (the box's lid: its origin its hinge, along its hind edge: open, it stands behind the box, whoever's looking on sees into it), "ScooterHelmet" (a half shell for his crown: its origin its rim's middle)
- each one's "...Fine": what of it has no line round it (spokes, wires, levers, marks laid on its paint)
- "ScooterStrap" (the helmet's, under his chin: there only while it's on him)
- "ScooterLampHead", "ScooterLampTail" (its lamps lit: a face just before each lens, there only while it's on), "ScooterKey" (in its lock, its origin the lock's mouth)
- "ScooterLegL", "ScooterLegR" (his legs, seen only as he's sat on it: hips at their origins), "ScooterCrate", "ScooterCrateLid" (the foam box in the box: its foot's middle; its
  lid's back edge)
One picture ("ScooterAtlas", 1024). Painted as it is ridden every other day: washed, a little road dust low down, no rust and nothing torn (item 1892).

Run:
    blender -b --factory-startup --python blender/scooter.py -- <project path> [preview folder]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
HERE = os.path.dirname(os.path.abspath(__file__))
BRUSH = os.path.join(HERE, "fonts", "YujiBoku-Regular.ttf")
GOTHIC = "C:/Windows/Fonts/YuGothB.ttc"
bpy.ops.wm.read_factory_settings(use_empty=True)

A = 1024
#: each cell's x, y (from the picture's foot), w, h in pixels
CELLS = {
    "shield": (0, 640, 384, 384), "seat": (384, 880, 448, 144), "side": (384, 720, 320, 160), "disc": (704, 720, 160, 160), "tyre": (384, 640, 320, 80),
    "fins": (864, 720, 160, 96), "lens": (864, 816, 160, 64), "red": (832, 960, 64, 64), "chrome": (896, 960, 64, 64), "alu": (960, 960, 64, 64),
    "white": (832, 896, 64, 64), "black": (896, 896, 64, 64), "dark": (960, 896, 64, 64),
    "bagR": (0, 432, 336, 208), "bagS": (336, 432, 224, 208), "bagT": (560, 432, 336, 208), "foil": (896, 432, 128, 128), "bagE": (704, 640, 320, 48),
    "helmet": (400, 80, 512, 152), "name": (512, 336, 192, 96), "crest": (704, 304, 128, 128), "plate": (832, 368, 128, 64), "dial": (960, 368, 64, 64),
    "foamS": (512, 240, 176, 72), "foamT": (0, 272, 176, 112), "amulet": (960, 560, 48, 72), "tail": (832, 304, 96, 48), "cloth": (704, 688, 64, 32),
    "drum": (928, 240, 96, 96), "strip": (832, 688, 128, 32), "glass": (832, 240, 96, 64), "bagL": (176, 64, 224, 208), "badge": (0, 160, 104, 104), "safe": (0, 100, 168, 44),
}
rgb = np.full((A, A, 3), 0.5, np.float32)


def srgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


def put(cell, col):
    x, y, w, hh = CELLS[cell]
    rgb[y:y + hh, x:x + w] = np.clip(col[:hh, :w], 0, 1)


def sheet(cell, col=(1, 1, 1)):
    """an empty picture of a cell's size, and each of its pixels' middle (x to the right, y up)"""
    _, _, w, hh = CELLS[cell]
    X, Y = np.meshgrid(np.arange(w, dtype=np.float32) + 0.5, np.arange(hh, dtype=np.float32) + 0.5)
    return np.ones((hh, w, 3), np.float32) * (srgb(col) if isinstance(col, str) else np.array(col, np.float32)), X, Y, w, hh


def aa(d):
    """inside a shape by its signed distance in pixels (under 0 inside), its edge a pixel soft"""
    return np.clip(0.5 - d, 0, 1)


def over(img, mask, col):
    m = np.clip(mask, 0, 1)[..., None]
    img[:] = img * (1 - m) + (srgb(col) if isinstance(col, str) else np.asarray(col, np.float32)) * m


def rbox(X, Y, cx, cy, hw, hh, r):
    """the signed distance to a rounded box"""
    dx, dy = np.abs(X - cx) - (hw - r), np.abs(Y - cy) - (hh - r)
    return np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r


def noise(w, h, cx, cy, octv=3, sd=1):
    seed(sd)
    return np.tile(fbm(256, cx, cy, octv), (4, 4))[:h, :w]


def words(w, h, text, font, at, size, max_w=None, gap=0.0):
    """`text` as a mask `w` by `h`: its letters `size` px tall (their outlines' height), its middle at `at`, no wider than `max_w`"""
    cu = bpy.data.curves.new("T", "FONT")
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    cu.body, cu.size, cu.resolution_u, cu.space_character = text, 1.0, 6, 1.0 + gap
    o = bpy.data.objects.new("T", cu)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    me.calc_loop_triangles()
    vs = np.array([(v.co.x, v.co.y) for v in me.vertices], np.float32)
    tris = [tuple(t.vertices) for t in me.loop_triangles]
    lo, hi = vs.min(0), vs.max(0)
    k = size / (hi[1] - lo[1])
    if max_w:
        k = min(k, max_w / (hi[0] - lo[0]))
    SS = 4
    q = ((vs - (lo + hi) / 2) * k + np.array(at, np.float32)) * SS
    big = np.zeros((h * SS, w * SS), bool)
    for t in tris:
        p = q[list(t)]
        x0, y0 = np.maximum(np.floor(p.min(0)).astype(int), 0)
        x1, y1 = np.minimum(np.ceil(p.max(0)).astype(int) + 1, (w * SS, h * SS))
        if x1 <= x0 or y1 <= y0:
            continue
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        (ax, ay), (bx, by), (cx, cy) = p
        d1 = (bx - ax) * (Y - ay) - (by - ay) * (X - ax)
        d2 = (cx - bx) * (Y - by) - (cy - by) * (X - bx)
        d3 = (ax - cx) * (Y - cy) - (ay - cy) * (X - cx)
        big[y0:y1, x0:x1] |= ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
    o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
    bpy.data.objects.remove(o)
    bpy.data.curves.remove(cu)
    return big.reshape(h, SS, w, SS).mean(axis=(1, 3)).astype(np.float32)


def fish(X, Y, cx, cy, s, flip=False):
    """the shop's fish, `s` px from its middle to its nose, looking left (`flip`: right): its body, its eye and gill and side line cut out of it, a forked tail"""
    x, y = (X - cx) / s * (-1 if flip else 1), (Y - cy) / s
    t = np.clip((x + 1.0) / 1.5, 0, 1)
    half = 0.37 * np.clip(np.sin(np.pi * t ** 0.78), 0, 1) ** 0.85
    body = np.where((x > -1.0) & (x < 0.5), np.abs(y - 0.02 * np.sin(t * 3)) - half, 1.0) * s
    out = aa(body)
    # (the tail: two points, a notch between)
    k = np.clip((x - 0.34) / 0.66, 0, 1)
    tail = np.where((x > 0.34) & (x < 1.0), np.maximum(np.abs(y) - (0.07 + 0.42 * k ** 1.3), (x - 0.72) * 0.9 - np.abs(y) * 0.62), 1.0) * s
    out = np.maximum(out, aa(tail))
    # (a fin on its back)
    fin = np.where((x > -0.42) & (x < 0.16) & (y > 0), y - (0.33 + 0.22 * np.clip(np.sin(np.pi * np.clip((x + 0.42) / 0.58, 0, 1)), 0, 1) ** 0.7), 1.0) * s
    out = np.maximum(out, aa(fin) * (y > 0.1))
    eye = (np.hypot(x + 0.72, y - 0.09) - 0.066) * s
    gill = np.where(np.abs(y) < 0.27, np.abs(np.hypot(x + 1.02, y) - 0.60) - 0.026, 1.0) * s
    line = np.where((x > -0.32) & (x < 0.26), np.abs(y - 0.03) - 0.020, 1.0) * s
    return out * (1 - aa(eye)) * (1 - aa(gill)) * (1 - aa(line))


# =====================================================================
# the picture
# =====================================================================
RED, DEEP, PALE, INDIGO, CREAM = "#c9311f", "#8e1d14", "#eceae4", "#2b4673", "#f4ecd9"


def paint_plain():
    n = noise(64, 64, 5, 5, 3, 3)
    put("red", np.ones((64, 64, 3), np.float32) * srgb(RED) * (0.985 + 0.03 * n)[..., None])
    put("white", np.ones((64, 64, 3), np.float32) * (0.985 + 0.015 * n)[..., None])
    put("black", np.ones((64, 64, 3), np.float32) * np.array((0.135, 0.13, 0.135), np.float32) * (0.95 + 0.1 * n)[..., None])
    put("dark", np.ones((64, 64, 3), np.float32) * np.array((0.27, 0.27, 0.28), np.float32) * (0.95 + 0.1 * n)[..., None])
    br = np.repeat(noise(64, 64, 2, 40, 3, 5)[:, :1], 64, 1)
    put("alu", mix((0.66, 0.67, 0.68), (0.80, 0.81, 0.82), br))
    # (chrome, round a pipe from its top (v 0) over its side to its foot and up again (1): the sky, the dark of the street's far side, the ground's light)
    v = (np.arange(64, dtype=np.float32) + 0.5) / 64
    a = np.abs(((v + 0.5) % 1.0) - 0.5) * 2
    ks, cs = [0.0, 0.10, 0.34, 0.46, 0.55, 0.72, 1.0], [0.93, 0.98, 0.80, 0.42, 0.50, 0.74, 0.60]
    c = np.interp(a, ks, cs).astype(np.float32)
    put("chrome", np.repeat(np.stack([c * 0.985, c * 0.995, np.minimum(c * 1.02, 1)], -1)[:, None], 64, 1))


def paint_shield():
    """the leg shield, laid out flat (its left at u 1): pale enamel, the rays of a fin pressed into it from under the lamp out to its edge, a black moulding round it"""
    img, X, Y, w, h = sheet("shield", PALE)
    u, v = X / w * 2 - 1, Y / h
    img *= (0.955 + 0.05 * v + 0.02 * noise(w, h, 3, 3, 3, 11))[..., None]
    a = np.abs(u)
    # (the rays: out and down from its top's middle, each a soft trough with a lit lower lip)
    for i, (au, av) in enumerate(((1.0, 0.70), (1.0, 0.53), (1.0, 0.38), (0.98, 0.24), (0.86, 0.10))):
        ox, oy = 0.16 + 0.02 * i, 0.985 - 0.02 * i
        t = np.clip(((a - ox) * (au - ox) + (v - oy) * (av - oy)) / ((au - ox) ** 2 + (av - oy) ** 2), 0, 1)
        bow = 0.055 * np.sin(np.pi * t)
        d = ((a - ox) * (av - oy) - (v - oy) * (au - ox)) / math.hypot(au - ox, av - oy) + bow
        along = smooth(0.10, 0.26, t) * (1 - smooth(0.90, 0.985, t))
        px = d * w / 2
        over(img, np.exp(-(px / 2.6) ** 2) * along * 0.36, (0.42, 0.44, 0.48))
        over(img, np.exp(-((px + 4.2) / 2.4) ** 2) * along * 0.75, (1, 1, 1))
    # (road dust low down, a few small scuffs)
    k = 0.16 * np.clip(1 - v / 0.24, 0, 1) ** 1.5 * (0.45 + noise(w, h, 9, 9, 3, 12))
    img[:] = img * (1 - k[..., None]) + np.array((0.52, 0.47, 0.40), np.float32) * k[..., None]
    # (the crest: the shop's fish in a ring, on either side; looking the way it goes)
    for s in (-1, 1):
        cx, cy = w / 2 + s * w * 0.285, h * 0.455
        r = np.hypot(X - cx, Y - cy)
        over(img, aa(r - 41), "#f7f2e6")
        over(img, aa(np.abs(r - 38) - 2.2), RED)
        over(img, fish(X, Y, cx, cy, 29, flip=s < 0), RED)
    # (a green cross's 安全第一 on its right side, low: a workshop's sticker)
    cx, cy = w * 0.245, h * 0.205
    m = aa(rbox(X, Y, cx, cy, 37, 12.5, 4))
    over(img, m, "#fbfaf4")
    over(img, aa(np.abs(rbox(X, Y, cx, cy, 35, 10.5, 3)) - 0.8), "#2d8a57")
    over(img, words(w, h, "安全第一", GOTHIC, (cx + 7, cy), 11.5, 46), "#2d8a57")
    over(img, aa(np.minimum(np.maximum(np.abs(X - cx + 24) - 2.2, np.abs(Y - cy) - 6.4), np.maximum(np.abs(X - cx + 24) - 6.4, np.abs(Y - cy) - 2.2))), "#2d8a57")
    # (its moulding)
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    over(img, aa(np.abs(e - 13) - 1.6) * 0.9, RED)
    over(img, aa(e - 7.5), "#26262a")
    over(img, np.exp(-((e - 3.2) / 1.5) ** 2) * 0.35, (0.7, 0.7, 0.72))
    put("shield", img)


def paint_seat():
    """the long seat: u from its nose back, v round it from under its left over its top: black vinyl, sewn across where he sits, a pale piping along its foot"""
    img, X, Y, w, h = sheet("seat", (0.125, 0.12, 0.128))
    v = Y / h
    img *= (0.94 + 0.12 * noise(w, h, 40, 40, 2, 21))[..., None]
    top = np.exp(-((v - 0.5) / 0.17) ** 2)
    img += (0.055 * top)[..., None]
    # (its sheen along either shoulder)
    for c in (0.315, 0.685):
        img += (0.11 * np.exp(-((v - c) / 0.035) ** 2))[..., None] * np.array((0.95, 0.97, 1.0), np.float32)
    # (sewn welts across it: a dark seam, its stitches, the plump of the vinyl either side)
    for q in range(5):
        cx = w * (0.23 + 0.085 * q)
        m = smooth(0.24, 0.30, v) * (1 - smooth(0.70, 0.76, v))
        over(img, np.exp(-((X - cx) / 1.6) ** 2) * m * 0.8, (0.04, 0.04, 0.045))
        over(img, (np.exp(-((X - cx - 6) / 4.0) ** 2) + np.exp(-((X - cx + 6) / 4.0) ** 2)) * m * 0.22, (0.5, 0.5, 0.53))
    for y0 in (0.265, 0.735):
        st = (np.mod(X, 9) < 5.4) * 1.0
        over(img, aa(np.abs(Y - y0 * h) - 0.9) * st * 0.75, (0.72, 0.70, 0.66))
    for y0 in (0.155, 0.845):
        over(img, aa(np.abs(Y - y0 * h) - 2.0), CREAM)
    put("seat", img)


def paint_side():
    """the red under the seat, from the side (u back to front, v up): a cover let into it, its gap and its two screws; the sun along its shoulder"""
    img, X, Y, w, h = sheet("side", RED)
    img *= (0.95 + 0.07 * Y / h)[..., None]
    over(img, np.exp(-((Y - h * 0.80) / 7) ** 2) * 0.30, "#ef6a4c")
    # (the cover's outline: a leaf's, its point back)
    cx, cy = w * 0.735, h * 0.43
    d = np.maximum(rbox(X, Y, cx, cy, w * 0.185, h * 0.31, 26), -(X - (cx - w * 0.185) - 0.30 * np.abs(Y - cy - 4)))
    over(img, aa(np.abs(d) - 1.3) * 0.85, "#5e120c")
    over(img, aa(np.abs(d + 3.2) - 1.0) * 0.45, "#f08a6c")
    for sx, sy in ((0.63, 0.44), (0.90, 0.66)):
        r = np.hypot(X - w * sx, Y - h * sy)
        over(img, aa(r - 4.2), (0.72, 0.73, 0.74))
        over(img, aa(np.maximum(np.abs(X - w * sx) - 3.0, np.abs(Y - h * sy) - 0.7)), (0.25, 0.25, 0.26))
    k = 0.14 * np.clip(1 - Y / (h * 0.28), 0, 1) ** 1.4 * (0.4 + noise(w, h, 9, 9, 3, 31))
    img[:] = img * (1 - k[..., None]) + np.array((0.50, 0.42, 0.34), np.float32) * k[..., None]
    put("side", img)


def paint_metal():
    # (the engine's round cover: turned aluminium, five screws round it, the shop's fish pressed into its middle)
    img, X, Y, w, h = sheet("disc", (0.76, 0.77, 0.78))
    r, t = np.hypot(X - w / 2, Y - h / 2), np.arctan2(Y - h / 2, X - w / 2)
    img *= (0.92 + 0.10 * np.cos(2 * t - 0.9) + 0.025 * np.cos(r * 1.9))[..., None]
    over(img, aa(np.abs(r - 60) - 1.4) * 0.6, (0.36, 0.37, 0.39))
    over(img, aa(np.abs(r - 57) - 1.0) * 0.6, (1, 1, 1))
    over(img, aa(np.abs(r - 38) - 1.3) * 0.55, (0.36, 0.37, 0.39))
    over(img, aa(np.abs(r - 35.4) - 0.9) * 0.55, (1, 1, 1))
    for i in range(5):
        a = i * 2 * math.pi / 5 + math.pi / 2
        rr = np.hypot(X - w / 2 - 48.5 * math.cos(a), Y - h / 2 - 48.5 * math.sin(a))
        over(img, aa(rr - 5.2) * 0.8, (0.40, 0.41, 0.43))
        over(img, aa(rr - 3.8), (0.86, 0.87, 0.88))
        over(img, aa(rr - 1.6) * 0.8, (0.35, 0.36, 0.38))
    over(img, fish(X, Y, w / 2 + 1.0, h / 2 - 1.2, 25), (0.95, 0.955, 0.96))
    over(img, fish(X, Y, w / 2, h / 2, 25), (0.44, 0.45, 0.47))
    put("disc", img)
    # (the cylinder's fins, seen from the side: bright edges, the dark between them)
    img, X, Y, w, h = sheet("fins", (0.24, 0.245, 0.25))
    f = np.abs(np.mod(X, 17.7) - 8.85)
    over(img, aa(f - 4.0), (0.70, 0.71, 0.72))
    over(img, aa(np.abs(f - 3.4) - 0.7) * 0.7, (0.92, 0.93, 0.94))
    put("fins", img)
    # (a brake's drum: cast ribs round a plain middle)
    img, X, Y, w, h = sheet("drum", (0.70, 0.71, 0.72))
    r, t = np.hypot(X - w / 2, Y - h / 2), np.arctan2(Y - h / 2, X - w / 2)
    over(img, (np.abs(np.sin(t * 8)) < 0.22) * (r > 20) * (r < 40) * 0.45, (0.38, 0.39, 0.40))
    over(img, aa(np.abs(r - 42) - 1.4) * 0.6, (0.36, 0.37, 0.39))
    over(img, aa(r - 17), (0.62, 0.63, 0.64))
    over(img, aa(r - 9.5), (0.88, 0.89, 0.90))
    over(img, aa(np.abs(r - 9.5) - 1.0) * 0.7, (0.30, 0.31, 0.32))
    put("drum", img)


def paint_tyre():
    """a quarter of the way round (u), across it (v): its blocks to either side of a groove, its walls' rings"""
    img, X, Y, w, h = sheet("tyre", (0.165, 0.16, 0.158))
    v = Y / h * 2 - 1
    tread = np.abs(v) < 0.62
    zig = np.mod(X / w * 12 + 0.42 * np.abs(v) * 1.6, 1.0)
    over(img, (np.abs(zig - 0.5) < 0.12) * tread * (np.abs(v) > 0.13) * 0.62, (0.05, 0.05, 0.052))
    over(img, aa((np.abs(v + 0.05 * np.sign(np.sin(X / w * 12 * 2 * math.pi))) - 0.055) * h / 2) * 0.62, (0.05, 0.05, 0.052))
    over(img, tread * (zig > 0.62) * (zig < 0.72) * 0.16, (0.55, 0.54, 0.52))
    for c in (0.70, 0.88):
        over(img, np.exp(-((np.abs(v) - c) / 0.03) ** 2) * 0.35, (0.42, 0.41, 0.40))
    # (the road's dust on its tread)
    over(img, tread * 0.10 * noise(w, h, 12, 6, 3, 41), (0.55, 0.50, 0.43))
    put("tyre", img)


def paint_lamps():
    img, X, Y, w, h = sheet("lens", (0.80, 0.84, 0.86))
    over(img, aa(np.abs(np.mod(X, 10.0) - 5) - 0.8) * 0.42, (0.50, 0.57, 0.61))
    over(img, aa(np.hypot((X - w / 2) * 0.8, Y - h / 2) - 17), (0.965, 0.97, 0.945))
    over(img, aa(np.abs(np.hypot((X - w / 2) * 0.8, Y - h / 2) - 17) - 1.2) * 0.5, (0.45, 0.50, 0.55))
    over(img, np.exp(-(((X - 34) + (Y - 40) * 0.6) / 7) ** 2) * 0.55 * (Y > 12), (1, 1, 1))
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    over(img, aa(e - 3.5), (0.30, 0.31, 0.33))
    put("lens", img)
    img, X, Y, w, h = sheet("tail", (0.72, 0.09, 0.07))
    over(img, aa(np.abs(np.mod(Y, 8.0) - 4) - 0.8) * 0.45, (0.38, 0.03, 0.03))
    over(img, np.exp(-((Y - 36) / 5) ** 2) * 0.45, (1.0, 0.55, 0.45))
    over(img, aa(rbox(X, Y, 48, 11, 30, 6, 3)) * 0.85, (0.93, 0.92, 0.88))
    put("tail", img)
    # (the speedometer)
    img, X, Y, w, h = sheet("dial", (0.10, 0.10, 0.11))
    r, t = np.hypot(X - 32, Y - 26), np.arctan2(Y - 26, X - 32)
    over(img, aa(np.hypot(X - 32, Y - 32) - 29), (0.93, 0.92, 0.87))
    for i in range(9):
        a = math.pi * (1.12 - 1.24 * i / 8)
        d = np.abs((X - 32) * math.sin(a) - (Y - 26) * math.cos(a))
        over(img, aa(d - 1.0) * (r > 16) * (r < 22) * (np.cos(t - a) > 0), (0.15, 0.15, 0.16))
    a = math.pi * 1.06
    d = np.abs((X - 32) * math.sin(a) - (Y - 26) * math.cos(a))
    over(img, aa(d - 1.2) * (r < 18) * (np.cos(t - a) > -0.2), (0.80, 0.15, 0.10))
    over(img, aa(r - 3.4), (0.15, 0.15, 0.16))
    put("dial", img)


def paint_glass():
    """a mirror's: the street behind in it, the sky over it, a slant of light"""
    img, X, Y, w, h = sheet("glass", (0.74, 0.84, 0.93))
    img[:] = mix((0.88, 0.93, 0.97), (0.60, 0.75, 0.90), Y / h)
    over(img, smooth(0.42, 0.36, Y / h + 0.03 * np.sin(X * 0.13)), (0.44, 0.47, 0.49))
    over(img, aa(np.abs((X - w * 0.62) + (Y - h / 2) * 0.55) - 6) * 0.55, (1, 1, 1))
    over(img, aa(np.abs((X - w * 0.76) + (Y - h / 2) * 0.55) - 2) * 0.55, (1, 1, 1))
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    over(img, aa(e - 5), (0.12, 0.12, 0.13))
    put("glass", img)


def paint_marks():
    # (the name on its side, on red: a boat's, as the fishing boats' (ひばち丸), under it its size)
    img, X, Y, w, h = sheet("name", RED)
    over(img, words(w, h, "ひばち丸", BRUSH, (w / 2, h * 0.60), 46, 172), CREAM)
    over(img, aa(np.abs(Y - 21) - 1.5) * aa(np.abs(np.abs(X - w / 2) - 60) - 22), CREAM)
    over(img, words(w, h, "50", GOTHIC, (w / 2, 21), 15, 40), CREAM)
    put("name", img)
    # (a crest by itself: the fish in its ring)
    img, X, Y, w, h = sheet("crest", RED)
    r = np.hypot(X - 64, Y - 64)
    over(img, aa(r - 60), "#f7f2e6")
    over(img, aa(np.abs(r - 55) - 3.0), RED)
    over(img, fish(X, Y, 64, 64, 43), RED)
    put("crest", img)
    # (its number: 宵 and three figures, no real one's)
    img, X, Y, w, h = sheet("plate", "#f5f3ea")
    over(img, aa(np.abs(rbox(X, Y, w / 2, h / 2, 60, 28, 5)) - 1.3) * 0.8, "#24442f")
    over(img, words(w, h, "宵", GOTHIC, (w / 2, 50), 13, 30), "#24442f")
    over(img, words(w, h, "・029", GOTHIC, (w / 2, 25), 29, 104), "#24442f")
    for sx in (12, w - 12):
        over(img, aa(np.hypot(X - sx, Y - 52) - 2.6), (0.55, 0.56, 0.57))
    put("plate", img)
    # (the road-safety amulet by its lock: a brocade bag, its cord's knot)
    img, X, Y, w, h = sheet("amulet", "#c23a2c")
    over(img, aa(np.abs(np.mod(X + Y, 12.0) - 6) - 0.9) * 0.35, "#e9b75c")
    over(img, aa(np.abs(np.mod(X - Y, 12.0) - 6) - 0.9) * 0.35, "#e9b75c")
    over(img, aa(rbox(X, Y, 24, 32, 11, 25, 2)), "#f6eeda")
    for i, c in enumerate("交通安全"):
        over(img, words(w, h, c, GOTHIC, (24, 50 - i * 12), 10.5, 11), "#8e1d14")
    over(img, aa(np.abs(Y - 64) - 2.4), "#f0d9a0")
    put("amulet", img)


def paint_bag():
    """the box on the rack: indigo canvas bound in black, two webbing straps with their buckles, the shop's fish in white; pale foil inside"""
    def cloth(cell, sd):
        img, X, Y, w, h = sheet(cell, INDIGO)
        n = noise(w, h, 60, 60, 2, sd)
        weave = 0.5 + 0.5 * np.cos(X * 2.1) * np.cos(Y * 2.1)
        img *= (0.90 + 0.10 * n + 0.07 * weave + 0.05 * Y / h)[..., None]
        e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
        over(img, aa(np.abs(e - 13.5) - 0.9) * (np.mod(X + Y, 8) < 5) * 0.6, "#c9d2e2")
        return img, X, Y, w, h, e

    def bound(img, e):
        over(img, aa(e - 9), "#1d1f27")
        over(img, np.exp(-((e - 4.2) / 1.7) ** 2) * 0.35, (0.55, 0.57, 0.63))

    def strap(img, X, Y, w, h, cx, buckle):
        over(img, aa(np.abs(X - cx - 1.5) - 12.5) * 0.35, (0.04, 0.06, 0.12))
        over(img, aa(np.abs(X - cx) - 11), "#20222a")
        over(img, aa(np.abs(np.abs(X - cx) - 7.6) - 0.6) * (np.mod(Y, 7) < 4.4) * 0.6, (0.62, 0.64, 0.68))
        if buckle:
            over(img, aa(rbox(X, Y, cx, buckle, 15, 11, 4)), "#0f1014")
            over(img, aa(rbox(X, Y, cx, buckle + 1, 11.5, 2.4, 1)), "#3a3d47")
            over(img, aa(np.abs(rbox(X, Y, cx, buckle, 13.4, 9.4, 3)) - 0.7) * 0.5, (0.55, 0.57, 0.62))

    # (its back, to whoever's behind: a pocket between the straps, a strip that shines in a lamp over it)
    img, X, Y, w, h, e = cloth("bagR", 51)
    over(img, aa(np.abs(Y - 178) - 7), "#d9dde2")
    over(img, aa(np.abs(np.mod(X + Y, 16) - 8) - 2.2) * aa(np.abs(Y - 178) - 7) * 0.45, "#b2342a")
    d = rbox(X, Y, w / 2, 92, 84, 60, 10)
    over(img, aa(d - 3) * 0.30, (0.04, 0.06, 0.12))
    over(img, aa(d), "#31507f")
    over(img, aa(np.abs(d + 4.5) - 0.9) * (np.mod(X + Y, 8) < 5) * 0.65, "#c9d2e2")
    over(img, aa(np.maximum(np.abs(X - w / 2) - 84, np.abs(Y - 126) - 14)) * aa(d), "#28426c")
    over(img, aa(np.abs(Y - 112) - 1.0) * aa(np.abs(X - w / 2) - 82) * 0.6, (0.05, 0.07, 0.13))
    over(img, fish(X, Y, w / 2 - 36, 70, 38), "#f2eee2")
    over(img, words(w, h, "鮮", BRUSH, (w / 2 + 44, 71), 44, 50), "#f2eee2")
    for sx in (44, w - 44):
        strap(img, X, Y, w, h, sx, 142)
    bound(img, e)
    put("bagR", img)
    # (its sides: the fish large, looking the way it goes on either; the strip round to them)
    for cell, sd, flip in (("bagL", 52, False), ("bagS", 56, True)):
        img, X, Y, w, h, e = cloth(cell, sd)
        over(img, aa(np.abs(Y - 178) - 7), "#d9dde2")
        over(img, aa(np.abs(np.mod(X + Y, 16) - 8) - 2.2) * aa(np.abs(Y - 178) - 7) * 0.45, "#b2342a")
        over(img, fish(X, Y, w / 2 + (2 if flip else -2), 98, 66, flip=flip), "#f2eee2")
        over(img, words(w, h, "市場直送", GOTHIC, (w / 2, 34), 16, 120), "#cdd6e6")
        bound(img, e)
        put(cell, img)
    # (its lid: the straps on over it, a crest between)
    img, X, Y, w, h, e = cloth("bagT", 53)
    r = np.hypot(X - w / 2, Y - h / 2)
    over(img, aa(r - 56), "#f2eee2")
    over(img, aa(np.abs(r - 50.5) - 2.4), INDIGO)
    over(img, fish(X, Y, w / 2, h / 2, 40), INDIGO)
    for sx in (44, w - 44):
        strap(img, X, Y, w, h, sx, 0)
    bound(img, e)
    put("bagT", img)
    # (the lid's edge: its zip, half way down it)
    img, X, Y, w, h = sheet("bagE", INDIGO)
    img *= (0.92 + 0.1 * noise(w, h, 60, 60, 2, 54))[..., None]
    over(img, aa(np.abs(Y - 13) - 7), "#1d1f27")
    over(img, aa(np.abs(Y - 13) - 2.2) * (0.35 + 0.65 * (np.mod(X, 5) < 3)), (0.62, 0.64, 0.68))
    over(img, aa(np.abs(Y - 42) - 6), "#1d1f27")
    put("bagE", img)
    img, X, Y, w, h = sheet("foil", (0.80, 0.82, 0.85))
    n = noise(w, h, 7, 7, 4, 55)
    img *= (0.80 + 0.36 * n)[..., None]
    over(img, aa(np.abs(np.mod(X + Y, 32) - 16) - 0.8) * 0.3, (0.45, 0.48, 0.54))
    over(img, aa(np.abs(np.mod(X - Y, 32) - 16) - 0.8) * 0.3, (0.45, 0.48, 0.54))
    put("foil", img)


def paint_helmet():
    """round it (u) and up its shell (v): cream, a vermilion band over its rim's rubber; its badge for the front, 安全第一 for behind"""
    img, X, Y, w, h = sheet("helmet", "#f3ecdc")
    v = Y / h
    img *= (0.955 + 0.05 * smooth(0.1, 0.7, v))[..., None]
    over(img, aa((np.abs(v - 0.165) - 0.085) * h), RED)
    for q in (0.055, 0.275):
        over(img, aa((np.abs(v - q) - 0.010) * h), RED)
    over(img, aa((v - 0.034) * h), "#2a2a2e")
    put("helmet", img)
    img, X, Y, w, h = sheet("badge", "#f0e9d9")
    r = np.hypot(X - 52, Y - 52)
    over(img, aa(r - 48), "#f9f5ea")
    over(img, aa(np.abs(r - 45) - 3.2), RED)
    over(img, fish(X, Y, 52, 52, 34), RED)
    put("badge", img)
    img, X, Y, w, h = sheet("safe", RED)
    over(img, words(w, h, "安全第一", GOTHIC, (w / 2, h / 2), 31, 150, gap=0.04), "#f9f5ea")
    put("safe", img)


def paint_crate():
    """the market's foam box: white beads, two red bands round it, the sheet on its lid"""
    fb = 0.955 + 0.035 * noise(256, 256, 60, 60, 2, 71)
    img, X, Y, w, h = sheet("foamS")
    img *= fb[:h, :w, None] * np.array((1.0, 1.0, 0.985), np.float32)
    over(img, aa(np.abs(Y - h * 0.74) - 1.0) * 0.55, (0.45, 0.5, 0.52))
    over(img, aa(rbox(X, Y, w / 2, h * 0.36, 21, 7, 6)) * 0.40, (0.35, 0.4, 0.43))
    for sx in (30, w - 30):
        over(img, aa(np.abs(X - sx) - 4.0), "#c4402f")
    put("foamS", img)
    img, X, Y, w, h = sheet("foamT")
    img *= fb[:h, :w, None] * np.array((1.0, 1.0, 0.985), np.float32)
    over(img, aa(np.abs(rbox(X, Y, w / 2, h / 2, w / 2 - 10, h / 2 - 10, 7)) - 0.9) * 0.35, (0.45, 0.5, 0.52))
    for sx in (30, w - 30):
        over(img, aa(np.abs(X - sx) - 4.0), "#c4402f")
    over(img, aa(rbox(X, Y, w / 2, h / 2, 42, 27, 2)), "#fbf7ea")
    over(img, aa(np.abs(rbox(X, Y, w / 2, h / 2, 39, 24, 1)) - 0.9), "#24466e")
    over(img, words(w, h, "朝市", BRUSH, (w / 2, h / 2 + 7), 25, 60), "#24466e")
    over(img, fish(X, Y, w / 2, h / 2 - 14, 13), "#24466e")
    put("foamT", img)


def paint_rest():
    img, X, Y, w, h = sheet("cloth", (0.172, 0.235, 0.42))
    img *= (0.93 + 0.12 * noise(w, h, 30, 30, 2, 81))[..., None]
    put("cloth", img)
    img, X, Y, w, h = sheet("strip", (0.93, 0.66, 0.20))
    over(img, aa(np.abs(np.mod(X, 9) - 4.5) - 0.8) * 0.4, (0.74, 0.42, 0.06))
    over(img, np.exp(-((Y - 23) / 4) ** 2) * 0.5, (1, 0.9, 0.6))
    put("strip", img)


for f_ in (paint_plain, paint_shield, paint_seat, paint_side, paint_metal, paint_tyre, paint_lamps, paint_glass, paint_marks, paint_bag, paint_helmet, paint_crate, paint_rest):
    f_()

M = {"atlas": pbr("ScooterAtlas", (1, 1, 1), tex=image("scooter", np.clip(rgb, 0, 1)), rough=0.55)}


# =====================================================================
# the shapes: rings of points swept into even quads, each solid's faces turned outward by itself
# =====================================================================
def lin(c):
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c)


def P(p):
    return Vector((p[0], -p[2], p[1]))


def at_cell(cell, u, v, m=1.5):
    x, y, w, h = CELLS[cell]
    return ((x + m + (w - 2 * m) * u) / A, (y + m + (h - 2 * m) * v) / A)


class Piece:
    """a mesh put together solid by solid (three's frame), its origin `at`. `ao`: (foot, reach, dark): the dark near `foot`, gone `reach` up"""

    def __init__(self, name, at=(0, 0, 0), ao=None):
        self.name, self.at, self.ao = name, Vector(at), ao
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.float_color.new("Col")
        self.mark = 0

    def shade(self, p):
        if not self.ao:
            return 1.0
        foot, reach, dark = self.ao
        t = min(1.0, max(0.0, (p[1] - foot) / reach))
        return dark + (1 - dark) * t * (2 - t)

    def face(self, pts, cell, uv, tint=(1, 1, 1), smooth=True, cols=None, face=None):
        """one face; `uv`: each corner's place on its cell (0..1 both ways); `face`: the way it's to look (its corners turned round if they don't)"""
        a = [Vector(p) for p in pts]
        if face is not None:
            n = Vector((0, 0, 0))
            for i in range(len(a)):
                n += a[i].cross(a[(i + 1) % len(a)])
            if n.dot(Vector(face)) < 0:
                pts, uv, cols = pts[::-1], uv[::-1], (cols[::-1] if cols else None)
        f = self.bm.faces.new([self.bm.verts.new(P(p)) for p in pts])
        f.smooth = smooth
        t = lin(tint)
        for i, lp in enumerate(f.loops):
            lp[self.uv].uv = at_cell(cell, *uv[i])
            c = lin(cols[i]) if cols else t
            k = self.shade(pts[i])
            lp[self.col] = (c[0] * k, c[1] * k, c[2] * k, 1.0)
        return f

    def solid(self):
        """what's been put in since the last call is one shut solid: its corners joined, its faces turned outward"""
        self.bm.verts.ensure_lookup_table()
        vs = [v for v in self.bm.verts if v.tag is False]
        bmesh.ops.remove_doubles(self.bm, verts=vs, dist=1e-6)
        vs = [v for v in self.bm.verts if v.tag is False]
        fs = list({f for v in vs for f in v.link_faces})
        bmesh.ops.recalc_face_normals(self.bm, faces=fs)
        for v in vs:
            v.tag = True

    def sweep(self, rings, cell="white", tint=(1, 1, 1), closed=True, us=None, vs=None, tints=None, caps="", smooth=True, uv=None, shut=True):
        """rings of as many points each, joined by quads: u along them (`us`), v round them (`vs`); `caps`: its ends shut ('a' the first, 'b' the last) by ladders; `uv(i, j)` instead"""
        n, m = len(rings), len(rings[0])
        us = us or [i / (n - 1) for i in range(n)]
        mm = m if closed else m - 1
        vs = vs or [j / mm for j in range(m + 1)]
        U = uv or (lambda i, j: (us[i], vs[j]))
        for i in range(n - 1):
            for j in range(mm):
                k = (j + 1) % m
                cols = [tints[i], tints[i], tints[i + 1], tints[i + 1]] if tints else None
                self.face([rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]], cell, [U(i, j), U(i, j + 1), U(i + 1, j + 1), U(i + 1, j)], tint, smooth, cols)
        for c, i in (("a", 0), ("b", n - 1)):
            if c in caps:
                self.cap(rings[i], cell, tints[i] if tints else tint, us[i])
        if shut:
            self.solid()

    def cap(self, ring, cell, tint=(1, 1, 1), u=0.5, smooth=False, uvs=None):
        """an end shut with a ladder (never a fan), begun where its rungs leave no triangle flatter than they must"""
        n = len(ring)

        def rungs(r):
            lo, hi, out = 0, n - 1, []
            at = lambda k: (k + r) % n  # noqa: E731
            while hi - lo > 2:
                out.append((at(lo), at(lo + 1), at(hi - 1), at(hi)))
                lo, hi = lo + 1, hi - 1
            if hi - lo == 2:
                out.append((at(lo), at(lo + 1), at(hi)))
            return out

        def flat(ids):
            """the widest angle in it, cut across its shorter way"""
            q = [Vector(ring[k]) for k in ids]
            if len(q) == 4:
                a, b = (q[0] - q[2]).length, (q[1] - q[3]).length
                ts = ((q[0], q[1], q[2]), (q[0], q[2], q[3])) if a <= b else ((q[1], q[2], q[3]), (q[1], q[3], q[0]))
            else:
                ts = (tuple(q),)
            return max((t[(i + 1) % 3] - t[i]).angle(t[(i + 2) % 3] - t[i], math.pi) for t in ts for i in range(3))

        best = min(range(n), key=lambda r: (round(max(flat(i) for i in rungs(r)), 3), r))
        for ids in rungs(best):
            self.face([ring[k] for k in ids], cell, [uvs[k] for k in ids] if uvs else [(u, 0.5)] * len(ids), tint, smooth)

    def tube(self, path, radii, segs, cell="chrome", tint=(1, 1, 1), caps="ab", up=(0, 1, 0), us=None):
        """a pipe along `path`, its rings square to it; v from its top round"""
        p = [Vector(q) for q in path]
        r = radii if isinstance(radii, (list, tuple)) else [radii] * len(p)
        rings = []
        for i in range(len(p)):
            d = ((p[min(i + 1, len(p) - 1)] - p[i]).normalized() + (p[i] - p[max(i - 1, 0)]).normalized()).normalized()
            s = d.cross(Vector(up)).normalized()
            t = s.cross(d)
            rings.append([tuple(p[i] + t * (r[i] * math.cos(2 * math.pi * k / segs)) + s * (r[i] * math.sin(2 * math.pi * k / segs))) for k in range(segs)])
        self.sweep(rings, cell, tint, caps=caps, us=us)

    def turned(self, prof, segs, at, cells, tints=None, axis="x", cap=None, start=0.0):
        """turned about an axis through `at`: `prof` (radius, along); each band's (cell, v0, v1) of `cells`; `cap`: its last ring shut, its picture square on it"""
        def pt(r, t, i):
            a = 2 * math.pi * i / segs + start
            c, s = r * math.cos(a), r * math.sin(a)
            return {"x": (at[0] + t, at[1] + c, at[2] + s), "y": (at[0] + s, at[1] + t, at[2] + c)}[axis]
        for k in range(len(prof) - 1):
            cell, v0, v1, *rep = cells[k]
            rep = rep[0] if rep else 1
            ta, tb = (tints[k], tints[k + 1]) if tints else ((1, 1, 1), (1, 1, 1))
            for i in range(segs):
                u0 = (i * rep / segs) % 1.0
                u1 = u0 + rep / segs
                self.face([pt(*prof[k], i), pt(*prof[k], i + 1), pt(*prof[k + 1], i + 1), pt(*prof[k + 1], i)], cell, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], cols=[ta, ta, tb, tb])
        if cap:
            r, t = prof[-1]
            s = 1 if t >= prof[0][1] else -1
            ring = [pt(r, t, i) for i in range(segs)]
            # (upright on it, read from outside)
            uvs = [(0.5 - s * 0.49 * math.sin(2 * math.pi * i / segs + start), 0.5 + 0.49 * math.cos(2 * math.pi * i / segs + start)) for i in range(segs)]
            self.cap(ring, cap, tints[-1] if tints else (1, 1, 1), uvs=uvs)

    def box(self, lo, hi, cell="white", tint=(1, 1, 1), bev=0.0, cells=None, turn=None, skip=""):
        """a box from `lo` to `hi`, its edges cut off by `bev`; `cells`: a face's own (l r d u b f: -x +x -y +y -z +z); `turn`: a matrix it's put through"""
        (x0, y0, z0), (x1, y1, z1), b = lo, hi, bev
        T = (lambda q: tuple(turn @ Vector(q))) if turn else (lambda q: q)
        X0, X1, Y0, Y1, Z0, Z1 = x0 + b, x1 - b, y0 + b, y1 - b, z0 + b, z1 - b
        F = {
            "f": [(X0, Y0, z1), (X1, Y0, z1), (X1, Y1, z1), (X0, Y1, z1)], "b": [(X1, Y0, z0), (X0, Y0, z0), (X0, Y1, z0), (X1, Y1, z0)],
            "r": [(x1, Y0, Z1), (x1, Y0, Z0), (x1, Y1, Z0), (x1, Y1, Z1)], "l": [(x0, Y0, Z0), (x0, Y0, Z1), (x0, Y1, Z1), (x0, Y1, Z0)],
            "u": [(X0, y1, Z1), (X1, y1, Z1), (X1, y1, Z0), (X0, y1, Z0)], "d": [(X0, y0, Z0), (X1, y0, Z0), (X1, y0, Z1), (X0, y0, Z1)],
        }
        sq = [(0, 0), (1, 0), (1, 1), (0, 1)]
        for k, pts in F.items():
            if k not in skip:
                own = (cells or {}).get(k)
                self.face([T(q) for q in pts], own or cell, sq, (1, 1, 1) if own else tint, smooth=False)
        if b > 0:
            lit = tuple(min(1.0, c * 1.05) for c in tint)
            mid = [(0.5, 0.5)] * 4
            for pts in (
                [(X0, Y1, z1), (X1, Y1, z1), (X1, y1, Z1), (X0, y1, Z1)], [(X1, Y1, z0), (X0, Y1, z0), (X0, y1, Z0), (X1, y1, Z0)],
                [(X0, y0, Z1), (X1, y0, Z1), (X1, Y0, z1), (X0, Y0, z1)], [(X1, y0, Z0), (X0, y0, Z0), (X0, Y0, z0), (X1, Y0, z0)],
                [(X1, Y0, z1), (x1, Y0, Z1), (x1, Y1, Z1), (X1, Y1, z1)], [(x0, Y0, Z1), (X0, Y0, z1), (X0, Y1, z1), (x0, Y1, Z1)],
                [(x1, Y0, Z0), (X1, Y0, z0), (X1, Y1, z0), (x1, Y1, Z0)], [(X0, Y0, z0), (x0, Y0, Z0), (x0, Y1, Z0), (X0, Y1, z0)],
                [(x1, Y1, Z1), (x1, Y1, Z0), (X1, y1, Z0), (X1, y1, Z1)], [(x0, Y1, Z0), (x0, Y1, Z1), (X0, y1, Z1), (X0, y1, Z0)],
                [(X1, y0, Z1), (X1, y0, Z0), (x1, Y0, Z0), (x1, Y0, Z1)], [(X0, y0, Z0), (X0, y0, Z1), (x0, Y0, Z1), (x0, Y0, Z0)],
            ):
                self.face([T(q) for q in pts], cell, mid, lit, smooth=False)
            for X, x in ((X1, x1), (X0, x0)):
                for Y, y in ((Y1, y1), (Y0, y0)):
                    for Z, z in ((Z1, z1), (Z0, z0)):
                        self.face([T((X, Y, z)), T((x, Y, Z)), T((X, y, Z))], cell, mid[:3], lit, smooth=False)
        self.solid()

    def done(self, sharp=None):
        me = bpy.data.meshes.new(self.name)
        bmesh.ops.translate(self.bm, verts=self.bm.verts[:], vec=-P(self.at))
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        o.location = P(self.at)
        me.materials.append(M["atlas"])
        if sharp:
            me.set_sharp_from_angle(angle=math.radians(sharp))
        parts.append(o)
        return o


parts = []


def rring(cx, cy, hw, hh, r, z, n=2):
    """a rounded box's outline at `z`, `n` cuts to a corner, from its left foot round over its top (x to the left +)"""
    out = []
    for sx, sy, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        for k in range(n):
            a = math.radians(a0 + 90 * (k + 0.5) / n if n > 1 else a0 + 45)
            out.append((cx + sx * (hw - r) + r * math.cos(a), cy + sy * (hh - r) + r * math.sin(a), z))
    return out


# ---- the measures
R, L = 0.145, 0.60                                     # its wheels' radius, from axle to axle
SLOPE = 0.3953                                         # its steering's axis leans back so much a unit up
HEAD = (0.0, 0.50, 0.432 + (0.57 - 0.50) * SLOPE)      # where the axis is, half way up the shield
axis = lambda y: 0.432 + (0.57 - y) * SLOPE            # noqa: E731
CHROME, SILVER, BLACKISH, REDDISH = (1, 1, 1), (0.96, 0.965, 0.97), (1, 1, 1), (1, 1, 1)
DARKRED = (0.62, 0.55, 0.55)

body = Piece("ScooterBody", ao=(0.06, 0.26, 0.66))
fine = Piece("ScooterBodyFine", ao=(0.06, 0.26, 0.66))

# ---- the red under the seat: a slim tail, its middle's cover, its nose let into the frame's pipe
SIDE0, SIDE1, SIDEY0, SIDEY1 = -0.17, 0.29, 0.19, 0.36
sect = [  # z, foot, top, half its width at its foot, its middle, its top
    (0.288, 0.238, 0.302, 0.024, 0.029, 0.024), (0.240, 0.203, 0.322, 0.034, 0.049, 0.043), (0.168, 0.196, 0.330, 0.037, 0.060, 0.054),
    (0.112, 0.256, 0.334, 0.038, 0.063, 0.058), (0.045, 0.300, 0.341, 0.040, 0.063, 0.057), (-0.070, 0.314, 0.354, 0.036, 0.057, 0.051),
    (-0.166, 0.338, 0.360, 0.024, 0.040, 0.034),
]


def ribs(z, y0, y1, a, b, c):
    ym = y0 + (y1 - y0) * 0.58
    return [(a, y0, z), (b * 0.96, y0 + (y1 - y0) * 0.20, z), (b, ym, z), (c, y1, z), (-c, y1, z), (-b, ym, z), (-b * 0.96, y0 + (y1 - y0) * 0.20, z), (-a, y0, z)]


rs = [ribs(*s) for s in sect]
flat_side = lambda i, j: ((rs[i][j % 8][2] - SIDE0) / (SIDE1 - SIDE0), (rs[i][j % 8][1] - SIDEY0) / (SIDEY1 - SIDEY0))  # noqa: E731
body.sweep(rs, "side", uv=flat_side, shut=False)
body.cap(rs[0], "red")
body.cap(rs[-1], "red")
body.solid()

# ---- the frame's one pipe, from the steering's head down behind the shield and back to the seat: what one steps over
spine = [(0.462, 0.452), (0.392, 0.428), (0.322, 0.388), (0.278, 0.338), (0.268, 0.282)]
rings = []
for i, (y, z) in enumerate(spine):
    a, b = spine[max(i - 1, 0)], spine[min(i + 1, len(spine) - 1)]
    d = Vector((0, b[0] - a[0], b[1] - a[1])).normalized()
    nrm = Vector((0, d.z, -d.y))
    w = 0.021 + 0.003 * i / 4
    rings.append([tuple(Vector((0, y, z)) + nrm * (0.024 * math.cos(t)) + Vector((w * math.sin(t), 0, 0))) for t in (2 * math.pi * (k + 0.5) / 6 for k in range(6))])
body.sweep(rings, "red")

# ---- the leg shield: a fin either side of the fork, its hind edge drawn in and out again to a point low down
SH = [  # y, its middle's z, its edge's z, half its width
    (0.515, 0.452, 0.441, 0.034), (0.462, 0.452, 0.424, 0.082), (0.395, 0.448, 0.399, 0.117), (0.310, 0.431, 0.348, 0.131),
    (0.222, 0.408, 0.281, 0.121), (0.170, 0.397, 0.320, 0.092), (0.130, 0.393, 0.374, 0.044),
]
S7 = (-1.0, -0.80, -0.45, 0.0, 0.45, 0.80, 1.0)


def shield(row, s):
    y, zc, ze, hw = row
    a = abs(s)
    return (hw * math.copysign(math.sin(a * math.pi / 2 * 0.98) / math.sin(math.pi / 2 * 0.98), s) if s else 0.0, y, zc - (zc - ze) * a ** 2.1)


front = [[shield(r, s) for s in S7] for r in SH]
v_of = lambda y: (y - SH[-1][0]) / (SH[0][0] - SH[-1][0])  # noqa: E731
body.sweep(front, "shield", closed=False, uv=lambda i, j: (0.5 + S7[j] / 2, v_of(SH[i][0])), shut=False)
# (its back, to his knees: plain, across from edge to edge)
back = [[f[0], (0.0, r[0], r[1] - 0.010), f[-1]] for f, r in zip(front, SH)]
for i in range(len(SH) - 1):
    for j in (0, 1):
        body.face([back[i][j + 1], back[i][j], back[i + 1][j], back[i + 1][j + 1]], "white", [(0.5, 0.5)] * 4, (0.80, 0.80, 0.79))
for k in (0, -1):
    q = front[k]
    b = back[k]
    body.face([q[0], q[1], q[2], q[3], b[1]], "dark", [(0.5, 0.5)] * 5)
    body.face([b[1], q[3], q[4], q[5], q[6]], "dark", [(0.5, 0.5)] * 5)
body.solid()

# ---- the seat, long and black, a dip where he sits and a step up behind it
seat = [  # z, foot, top, half its width at its foot, at its top
    (0.306, 0.316, 0.332, 0.024, 0.016), (0.286, 0.313, 0.354, 0.042, 0.029), (0.215, 0.323, 0.368, 0.058, 0.045),
    (0.080, 0.334, 0.371, 0.069, 0.056), (-0.010, 0.341, 0.386, 0.069, 0.055), (-0.108, 0.353, 0.388, 0.057, 0.043), (-0.134, 0.358, 0.372, 0.040, 0.029),
]
rings, us, run = [], [], 0.0
for i, (z, y0, y1, a, b) in enumerate(seat):
    h = y1 - y0
    # (from under its left side up over it: where the picture's piping, its shoulders and its top are)
    rings.append([(a * 0.80, y0, z), (a, y0 + h * 0.34, z), (a * 0.95, y0 + h * 0.76, z), (b * 0.72, y1 - h * 0.03, z), (-b * 0.72, y1 - h * 0.03, z), (-a * 0.95, y0 + h * 0.76, z), (-a, y0 + h * 0.34, z), (-a * 0.80, y0, z)])
    us.append((seat[0][0] - z) / (seat[0][0] - seat[-1][0]))
body.sweep(rings, "seat", us=us, vs=[0.06, 0.17, 0.30, 0.40, 0.60, 0.70, 0.83, 0.94], closed=False, caps="ab")

# ---- the engine: its case, a round cover either side, its one cylinder lying forward behind the shield
case = [(0.188, 0.128), (0.206, 0.106), (0.302, 0.106), (0.330, 0.128), (0.334, 0.182), (0.308, 0.204), (0.214, 0.204), (0.188, 0.182)]
cz, cy_ = 0.262, 0.155
rings = [[(x, cy_ + (y - cy_) * k, cz + (z - cz) * k) for z, y in case] for x, k in ((-0.042, 1.0), (0.042, 1.0))]
body.sweep(rings, "alu", caps="ab", tint=(0.86, 0.86, 0.87))
for s, r in ((1, 0.044), (-1, 0.046)):
    body.turned([(r, s * 0.041), (r - 0.004, s * 0.061)], 12, (0, cy_, cz), [("alu", 0.1, 0.9)], cap="disc", tints=[(0.72, 0.72, 0.74), (1, 1, 1)])
    # (its open end is in the case)
body.box((-0.033, 0.146, 0.326), (0.033, 0.206, 0.378), "fins", (1, 1, 1), skip="b")

# ---- the pipe: down from the cylinder, back under his right foot into a long silencer beside the wheel
body.tube([(-0.018, 0.150, 0.362), (-0.045, 0.106, 0.345), (-0.070, 0.092, 0.285), (-0.077, 0.098, 0.180)], 0.0100, 5, "chrome", caps="")
MUF0, MUF1 = Vector((-0.077, 0.098, 0.186)), Vector((-0.085, 0.137, -0.158))
ks = (0.0, 0.12, 0.34, 0.93, 1.0)
body.tube([tuple(MUF0.lerp(MUF1, k)) for k in ks], [0.011, 0.0225, 0.0268, 0.0262, 0.0130], 10, "chrome", caps="b")

# ---- the chain's case on its left: long and bright, from the engine back to the hub
prof = [(0.222, 0.128), (0.222, 0.183), (0.024, 0.179), (-0.024, 0.166), (-0.036, 0.145), (-0.024, 0.122), (0.024, 0.111)]
mz, my = 0.10, 0.148
rings = [[(x, my + (y - my) * k, mz + (z - mz) * (1 - (1 - k) * 0.3)) for z, y in prof] for x, k in ((0.034, 1.0), (0.047, 1.0), (0.053, 0.72))]
body.sweep(rings, "chrome", caps="ab", uv=lambda i, j: (0.5, 0.02 + 0.44 * (1 - (rings[i][j % 7][1] - 0.111) / 0.075)))

# ---- its springs, its pegs, its tail: lamp, number, blinkers, the black guard behind the wheel
for s in (-1, 1):
    body.tube([(s * 0.062, 0.158, -0.004), (s * 0.060, 0.222, 0.011), (s * 0.057, 0.318, 0.034)], [0.0080, 0.0118, 0.0118], 6, "chrome", caps="")
    x0, x1 = sorted((s * 0.074, s * 0.120))
    body.box((x0, 0.084, 0.250), (x1, 0.102, 0.276), "black", (1, 1, 1))
    x0, x1 = sorted((s * 0.040, s * 0.066))
    body.box((x0, 0.306, -0.178), (x1, 0.327, -0.156), "strip", (1, 1, 1))
body.box((-0.076, 0.088, 0.258), (0.076, 0.098, 0.268), "dark", skip="lr")
body.box((-0.033, 0.331, -0.190), (0.033, 0.3625, -0.160), "tail", (1, 1, 1), skip="f")
G0, HWG = 0.164, 0.034
rings, inner = [], []
angs = (8, 32, 56, 78, 98)
for d in angs:
    a = math.radians(d)
    q = lambda r: (R + r * math.cos(a), -r * math.sin(a))  # noqa: E731, B023
    (yo, zo), (ye, ze) = q(G0 + 0.006), q(G0 - 0.008)
    rings.append([(-HWG, ye, ze), (-HWG * 0.66, yo, zo), (HWG * 0.66, yo, zo), (HWG, ye, ze)])
    (yi, zi) = q(G0 - 0.002)
    inner.append([(-HWG, ye, ze), (0.0, yi, zi), (HWG, ye, ze)])
body.sweep(rings, "black", closed=False, shut=False)
body.sweep(inner, "black", closed=False, shut=False)
for k in (0, -1):
    body.face([rings[k][0], rings[k][1], rings[k][2], rings[k][3], inner[k][1]], "black", [(0.5, 0.5)] * 5)
body.solid()
# (the number, hung behind the guard, leant back with it)
a = math.radians(62)
c = Vector((0, R + (G0 + 0.017) * math.cos(a), -(G0 + 0.017) * math.sin(a)))
ex, ey = Vector((-1, 0, 0)), Vector((0, 0.94, 0.34)).normalized()
ez = ex.cross(ey)
m4 = Matrix(((ex.x, ey.x, ez.x, c.x), (ex.y, ey.y, ez.y, c.y), (ex.z, ey.z, ez.z, c.z), (0, 0, 0, 1)))
body.box((-0.046, -0.024, -0.003), (0.046, 0.024, 0.003), "alu", (0.9, 0.9, 0.9), turn=m4, cells={"f": "plate"})

# ---- the rack, and the box strapped on it
RY = 0.394
for s in (-1, 1):
    fine.tube([(s * 0.050, 0.352, -0.060), (s * 0.052, RY, -0.128), (s * 0.052, RY, -0.330)], 0.0055, 4, "chrome", caps="b")
for z in (-0.170, -0.250, -0.328):
    fine.tube([(-0.052, RY + 0.001, z), (0.052, RY + 0.001, z)], 0.0050, 4, "chrome", caps="")
BX, BY0, BY1, BZ0, BZ1 = 0.1625, 0.4015, 0.582, -0.344, -0.137
b = 0.012
# (its sides, a cut down each corner, leaning in a hair to its foot; its mouth, its inside pale and shining, its floor)
foot, top_ = [], []
for (sx, sz) in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
    X, Z = sx * BX, (BZ1 if sz > 0 else BZ0)
    pair = [(X, Z - sz * b), (X - sx * b, Z)] if sx * sz > 0 else [(X - sx * b, Z), (X, Z - sz * b)]
    for x, z in pair:
        foot.append((x * 0.975, BY0, (BZ0 + BZ1) / 2 + (z - (BZ0 + BZ1) / 2) * 0.965))
        top_.append((x, BY1, z))
for i in range(8):
    j = (i + 1) % 8
    # (0-1 a corner, 1-2 the front, 3-4 its right, 5-6 its back, 7-0 its left)
    if i % 2 == 0:
        body.face([foot[i], foot[j], top_[j], top_[i]], "dark", [(0.5, 0.5)] * 4, (0.52, 0.55, 0.68))
    else:
        cell = {1: "bagR", 3: "bagS", 5: "bagR", 7: "bagL"}[i]
        body.face([foot[i], foot[j], top_[j], top_[i]], cell, [(1, 0), (0, 0), (0, 1), (1, 1)], smooth=False)
rim = [(x * 0.945, BY1, (BZ0 + BZ1) / 2 + (z - (BZ0 + BZ1) / 2) * 0.915) for x, _, z in top_]
low = [(x, BY0 + 0.012, z) for x, _, z in rim]
for i in range(8):
    j = (i + 1) % 8
    body.face([top_[i], top_[j], rim[j], rim[i]], "dark", [(0.5, 0.5)] * 4, (0.45, 0.47, 0.55), smooth=False)
    body.face([rim[i], rim[j], low[j], low[i]], "foil", [(0, 1), (1, 1), (1, 0), (0, 0)] if i % 2 else [(0.4, 1), (0.6, 1), (0.6, 0), (0.4, 0)], (0.92, 0.93, 0.95), smooth=False)
body.cap(low, "foil", (0.75, 0.76, 0.80), uvs=[((x / BX + 1) / 2, (z - BZ0) / (BZ1 - BZ0)) for x, _, z in low], smooth=False)
body.cap(foot, "dark", (0.45, 0.47, 0.55), smooth=False)
body.solid()

# ---- the wire basket behind the shield, over what one steps over
K0, K1, KY0, KY1, KX = 0.334, 0.408, 0.388, 0.468, 0.074
for y, g in ((KY1, 1.0), (KY0 + 0.042, 0.95), (KY0, 0.90)):
    ring = [(KX * g, y, K0 + 0.006 * (1 - g) * 10), (KX * g, y, K1), (-KX * g, y, K1), (-KX * g, y, K0 + 0.006 * (1 - g) * 10)]
    r = 0.0036 if y == KY1 else 0.0024
    for i in range(4):
        fine.tube([ring[i], ring[(i + 1) % 4]], r, 3, "black", (1.0, 1.0, 1.0), caps="")
for x in (-0.045, -0.015, 0.015, 0.045):
    fine.tube([(x, KY1, K0), (x * 0.90, KY0, K0 + 0.006), (x * 0.90, KY0, K1)], 0.0021, 3, "black", caps="")
for s in (-1, 1):
    for z in (0.371,):
        fine.tube([(s * KX, KY1, z), (s * KX * 0.90, KY0, z)], 0.0021, 3, "black", caps="")

# ---- the marks on its paint: its name on either side's cover
for s in (-1, 1):
    x = s * 0.0625
    q = [(x, 0.232, 0.232), (x, 0.232, 0.128), (x, 0.286, 0.128), (x, 0.286, 0.232)] if s > 0 else [(x, 0.232, 0.128), (x, 0.232, 0.232), (x, 0.286, 0.232), (x, 0.286, 0.128)]
    fine.face(q, "name", [(0, 0), (1, 0), (1, 1), (0, 1)], smooth=False, face=(s, 0, 0))
body.done(sharp=38)
fine.done()

# =====================================================================
# what turns with the bars
# =====================================================================
fork = Piece("ScooterFork", at=HEAD, ao=(0.06, 0.26, 0.66))
forkf = Piece("ScooterForkFine", at=HEAD, ao=(0.06, 0.26, 0.66))
# ---- the lamp's housing, over the bars' middle
rings = [rring(0, 0.592, 0.040, 0.016, 0.012, 0.384), rring(0, 0.591, 0.062, 0.033, 0.016, 0.412), rring(0, 0.584, 0.068, 0.038, 0.017, 0.494)]
fork.sweep(rings, "red", caps="a", shut=False)
rim = rring(0, 0.584, 0.060, 0.030, 0.012, 0.504)
fork.sweep([rings[-1], rim], "chrome", vs=[0.1] * 9, shut=False)
sunk = rring(0, 0.584, 0.055, 0.026, 0.010, 0.499)
fork.sweep([rim, sunk], "chrome", vs=[0.35] * 9, shut=False)
fork.cap(sunk, "lens", uvs=[((x / 0.055 + 1) / 2, ((y - 0.584) / 0.026 + 1) / 2) for x, y, _ in sunk])
fork.solid()
# (its speedometer, on its back's slope)
n_ = Vector((0, 0.62, -0.78)).normalized()
t_ = Vector((0, 0.78, 0.62)).normalized()
c = Vector((0, 0.6205, 0.4005))
forkf.face([tuple(c + Vector((x * 0.024, 0, 0)) + t_ * (y * 0.019)) for x, y in ((1, -1), (-1, -1), (-1, 1), (1, 1))], "dial", [(0, 0), (1, 0), (1, 1), (0, 1)], smooth=False, face=tuple(n_))
# ---- the red cover down before the steering's head to over the wheel
rings = []
for y, hw, f, bk in ((0.556, 0.040, 0.046, 0.016), (0.440, 0.035, 0.038, 0.010), (0.350, 0.051, 0.036, 0.016), (0.334, 0.046, 0.026, 0.012)):
    z = axis(y)
    rings.append([(hw, y, z - bk), (hw, y + 0.004, z + f * 0.45), (hw * 0.55, y + 0.010, z + f), (-hw * 0.55, y + 0.010, z + f), (-hw, y + 0.004, z + f * 0.45), (-hw, y, z - bk)])
fork.sweep(rings, "red", caps="ab")
# (a crest at its brow)
y0_, y1_ = 0.425, 0.475
zf = lambda y: axis(y) + 0.0395 + 0.0035  # noqa: E731
forkf.face([(-0.022, y0_, zf(y0_)), (0.022, y0_, zf(y0_)), (0.022, y1_, zf(y1_)), (-0.022, y1_, zf(y1_))], "crest", [(0.03, 0.03), (0.97, 0.03), (0.97, 0.97), (0.03, 0.97)], smooth=False, face=(0, 0, 1))
# ---- its two legs, a dark sleeve over a bright one
for s in (-1, 1):
    x = s * 0.0465
    fork.tube([(x, 0.350, axis(0.350)), (x, 0.262, axis(0.262))], 0.0136, 6, "chrome", caps="b", up=(0, 0, 1))
    fork.tube([(x, 0.264, axis(0.264)), (x, 0.138, axis(0.138))], 0.0098, 6, "chrome", caps="", up=(0, 0, 1))
    # ---- the bars: red in from the housing, a black grip with a pale end
    fork.tube([(s * 0.056, 0.593, 0.428), (s * 0.114, 0.604, 0.406)], [0.0190, 0.0125], 6, "red", caps="")
    fork.tube([(s * 0.112, 0.604, 0.407), (s * 0.198, 0.608, 0.3685)], [0.0160, 0.0140], 6, "black", caps="ab")
    # ---- a mirror on its stalk
    fork.tube([(s * 0.100, 0.612, 0.414), (s * 0.120, 0.672, 0.410), (s * 0.150, 0.706, 0.404)], 0.0042, 4, "dark", caps="")
    M_ = Matrix.Translation(Vector((s * 0.166, 0.727, 0.402))) @ Matrix.Rotation(math.radians(-8), 4, "X") @ Matrix.Rotation(math.radians(-s * 14), 4, "Y")
    q8 = rring(0, 0, 0.034, 0.0215, 0.010, 0.0)
    bk_, ft_ = [tuple(M_ @ Vector((x, y, -0.007))) for x, y, _ in q8], [tuple(M_ @ Vector((x * 0.80, y * 0.74, 0.009))) for x, y, _ in q8]
    fork.sweep([bk_, ft_], "black", caps="b", shut=False)
    fork.cap(bk_, "glass", uvs=[(0.5 - x / 0.068, 0.5 + y / 0.043) for x, y, _ in q8])
    fork.solid()
    # ---- a blinker at the housing's shoulder; the lever before the grip
    x0, x1 = sorted((s * 0.066, s * 0.088))
    fork.box((x0, 0.568, 0.452), (x1, 0.590, 0.484), "strip", (1, 1, 1))
    forkf.tube([(s * 0.112, 0.604, 0.424), (s * 0.180, 0.604, 0.402), (s * 0.196, 0.601, 0.394)], [0.0042, 0.0032, 0.0040], 3, "chrome", caps="")
# ---- the guard over the wheel: a beak before, a flap behind, its sides turned down
rings, inner = [], []
for d, r, hw in ((-66, 0.164, 0.033), (-40, 0.165, 0.037), (-13, 0.167, 0.037), (13, 0.168, 0.035), (33, 0.171, 0.027), (46, 0.175, 0.013)):
    a = math.radians(d)
    q = lambda r_, x: (x, R + r_ * math.cos(a), L + r_ * math.sin(a))  # noqa: E731, B023
    rings.append([q(r - 0.022, -hw), q(r - 0.007, -hw * 0.86), q(r, -hw * 0.34), q(r, hw * 0.34), q(r - 0.007, hw * 0.86), q(r - 0.022, hw)])
    inner.append([q(r - 0.022, -hw), q(r - 0.010, 0.0), q(r - 0.022, hw)])
fork.sweep(rings, "red", closed=False, shut=False)
fork.sweep(inner, "black", closed=False, shut=False)
for k in (0, -1):
    fork.face([*rings[k], inner[k][1]], "red", [(0.5, 0.5)] * 7)
fork.solid()
fork.done(sharp=40)
# (the amulet, hung by the lock on its right)
p0 = Vector((-0.048, 0.560, 0.392))
forkf.tube([tuple(p0 + Vector((0, 0.012, 0))), tuple(p0 + Vector((-0.003, -0.012, -0.004)))], 0.0014, 3, "white", (0.95, 0.85, 0.6), caps="")
forkf.box((p0.x - 0.0135, p0.y - 0.048, p0.z - 0.007), (p0.x + 0.0095, p0.y - 0.012, p0.z - 0.002), "red", (1, 1, 1), cells={"b": "amulet", "f": "amulet"})
forkf.done()


# =====================================================================
# the wheels
# =====================================================================
def wheel(name, z, hub_r, hub_w):
    w, f = Piece(name, at=(0, R, z)), Piece(name + "Fine", at=(0, R, z))
    c = (0, R, z)
    n = 20
    t = [(0.1175, 0.0135), (0.1320, 0.0200), (0.1450, 0.0000), (0.1320, -0.0200), (0.1175, -0.0135)]
    w.turned(t, n, c, [("tyre", 0.0, 0.17, 4), ("tyre", 0.17, 0.5, 4), ("tyre", 0.5, 0.83, 4), ("tyre", 0.83, 1.0, 4)])
    w.turned([(0.1175, -0.0135), (0.1080, 0.0), (0.1175, 0.0135)], n, c, [("chrome", 0.06, 0.30), ("chrome", 0.70, 0.94)])
    w.solid()
    # (its hub, a drum brake's)
    # (the hind one's left's behind the chain's case)
    for s in (1, -1) if z else (-1,):
        w.turned([(hub_r * 0.66, 0.0), (hub_r, s * hub_w * 0.55), (hub_r * 0.94, s * hub_w)], 8, c, [("alu", 0.2, 0.5), ("alu", 0.6, 0.9)], cap="drum")
    w.solid()
    # (its spokes: from the hub's either flange out to the rim, leaning on past one another)
    k = 12
    for i in range(k):
        s = 1 if i % 2 else -1
        a, lean = 2 * math.pi * i / k, (0.42 if i % 4 < 2 else -0.42)
        p = (s * hub_w * 0.72, R + hub_r * 0.95 * math.cos(a), z + hub_r * 0.95 * math.sin(a))
        q = (s * 0.004, R + 0.110 * math.cos(a + lean), z + 0.110 * math.sin(a + lean))
        f.tube([p, q], 0.0025, 3, "chrome", caps="", up=(1, 0, 0))
    w.done(sharp=50)
    f.done()


wheel("ScooterWheelF", L, 0.027, 0.026)
wheel("ScooterWheelR", 0.0, 0.032, 0.029)

# ---- the side stand, down: from under the engine out to its left and a little forward
PIV = (0.050, 0.098, 0.226)
st = Piece("ScooterStand", at=PIV, ao=(0.0, 0.2, 0.7))
st.tube([PIV, (0.090, 0.056, 0.240), (0.128, 0.0240, 0.252)], [0.0072, 0.0062, 0.0062], 4, "dark", caps="")
st.box((0.112, 0.0165, 0.238), (0.146, 0.0245, 0.268), "dark", (0.9, 0.9, 0.9))
st.done(sharp=40)
# ---- the kick starter, on its right: up from the case, its pedal out
KP = (-0.062, 0.166, 0.212)
kk = Piece("ScooterKick", at=KP)
kk.tube([KP, (-0.074, 0.240, 0.186)], 0.0058, 5, "chrome", caps="")
kk.tube([(-0.068, 0.240, 0.186), (-0.110, 0.243, 0.186)], 0.0085, 5, "black", caps="ab", up=(0, 0, 1))
kk.done(sharp=40)
# ---- the key in its lock, on the housing's right shoulder
key = Piece("ScooterKey", at=(-0.036, 0.6075, 0.3985))
key.tube([(-0.036, 0.606, 0.400), (-0.036, 0.622, 0.386)], 0.0030, 4, "chrome", caps="b")
key.box((-0.045, 0.620, 0.378), (-0.027, 0.638, 0.383), "black", (1, 1, 1), turn=None)
key.done(sharp=40)

# =====================================================================
# the box's lid; its hinge along its hind edge
# =====================================================================
LY = BY1 + 0.001
lid = Piece("ScooterLid", at=(0, LY, BZ0 - 0.003))
o_ = 0.004
ring = lambda y, k: [((x + math.copysign(o_, x)) * (1 - k), y, (BZ0 + BZ1) / 2 + ((z - (BZ0 + BZ1) / 2) + math.copysign(o_, z - (BZ0 + BZ1) / 2)) * (1 - k * 1.5)) for x, _, z in top_]  # noqa: E731
r0, r1, r2 = ring(LY, 0.0), ring(LY + 0.034, 0.0), ring(LY + 0.045, 0.045)
for i in range(8):
    j = (i + 1) % 8
    lid.face([r0[i], r0[j], r1[j], r1[i]], "bagE", [(0, 0), (1, 0), (1, 1), (0, 1)] if i % 2 else [(0.45, 0), (0.55, 0), (0.55, 1), (0.45, 1)], smooth=False)
    lid.face([r1[i], r1[j], r2[j], r2[i]], "dark", [(0.5, 0.5)] * 4, (0.45, 0.47, 0.55), smooth=False)
lid.cap(r2, "bagT", uvs=[(0.5 - x / (2 * BX * 0.98) * 1.0, 0.5 - (z - (BZ0 + BZ1) / 2) / (BZ1 - BZ0) * 0.98) for x, _, z in r2], smooth=False)
lid.cap(r0, "foil", (0.9, 0.91, 0.94), uvs=[((x / BX + 1) / 2, min(1, max(0, (z - BZ0) / (BZ1 - BZ0)))) for x, _, z in r0], smooth=False)
lid.solid()
# (its handle, a strap's bow over it)
hy = LY + 0.045
cz_ = (BZ0 + BZ1) / 2
bow = [(-0.052, hy - 0.002), (-0.046, hy + 0.017), (0.046, hy + 0.017), (0.052, hy - 0.002)]
rings = [[(x, y, cz_ - 0.011), (x, y, cz_ + 0.011), (x * 0.94, y - 0.005, cz_ + 0.011), (x * 0.94, y - 0.005, cz_ - 0.011)] for x, y in bow]
lid.sweep(rings, "black", caps="ab", smooth=False)
lid.done(sharp=40)

# =====================================================================
# the helmet: a half shell on his crown (its rim's plane at its origin), its peak over his brow; the strap that's under his chin while it's on
# =====================================================================
hel = Piece("ScooterHelmet")
HS = 16
rows = [(0.000, 0.2175), (0.050, 0.2110), (0.095, 0.1690), (0.128, 0.0980)]   # y over its rim, its radius there
ring_ = lambda r, y: [(r * math.sin(2 * math.pi * j / HS + math.pi), y, r * math.cos(2 * math.pi * j / HS + math.pi)) for j in range(HS)]  # noqa: E731
rings = [ring_(r, y) for y, r in rows]
hel.sweep(rings, "helmet", uv=lambda i, j: (j / HS, (0.0, 0.265, 0.588, 0.97)[i]), shut=False)
hel.cap(rings[-1], "helmet", uvs=[(0.25 + 0.03 * math.sin(2 * math.pi * j / HS), 0.95) for j in range(HS)], smooth=True)
# (its inside, dark, up as far as anybody can look into it)
ins = ring_(0.184, 0.076)
hel.sweep([rings[0], ins], "dark", shut=False, tint=(0.8, 0.78, 0.76))
hel.cap(ins, "dark", (0.62, 0.6, 0.58))
hel.solid()
pk = []
for a, e in ((-50, 0.003), (-22, 0.041), (22, 0.041), (50, 0.003)):
    a = math.radians(a)
    s_, c_ = math.sin(a), math.cos(a)
    pk.append([(s_ * 0.2155, 0.020, c_ * 0.2155), (s_ * (0.2165 + e), 0.006 - e * 0.22, c_ * (0.2165 + e)), (s_ * 0.2155, 0.008, c_ * 0.2155)])
hel.sweep(pk, "red", (0.94, 0.94, 0.94), caps="ab")
hel.done(sharp=48)
hf = Piece("ScooterHelmetFine")


def on_shell(deg, y):
    """a point just off its shell, `deg` round from its front to its left at `y` over its rim"""
    k = next(i for i in range(len(rows) - 1) if y <= rows[i + 1][0] + 1e-9)
    (y0, r0), (y1, r1) = rows[k], rows[k + 1]
    r = r0 + (r1 - r0) * (y - y0) / (y1 - y0)
    st = 360 / HS
    mid = (math.floor(deg / st) + 0.5) * st
    r = r * math.cos(math.radians(st / 2)) / math.cos(math.radians(deg - mid)) + 0.0028
    return (r * math.sin(math.radians(deg)), y, r * math.cos(math.radians(deg)))


def label(cell, degs, ys, us, vs):
    for i in range(len(degs) - 1):
        for j in range(len(ys) - 1):
            e = 1e-6
            q = [on_shell(degs[i] + e, ys[j]), on_shell(degs[i + 1] - e, ys[j]), on_shell(degs[i + 1] - e, ys[j + 1]), on_shell(degs[i] + e, ys[j + 1])]
            hf.face(q, cell, [(us[i], vs[j]), (us[i + 1], vs[j]), (us[i + 1], vs[j + 1]), (us[i], vs[j + 1])], face=(q[0][0] + q[1][0], 0.3 * 0.2, q[0][2] + q[1][2]))


# (the badge: eight-sided round its ring, a strip at a time, each in two at the front's edge)
BH, BY = 10.0, (0.0190, 0.0385, rows[1][0], 0.0665, 0.0890)
BW = (0.42, 1.0, 1.0, 1.0, 0.42)
for ya, wa, yb, wb in zip(BY, BW, BY[1:], BW[1:]):
    for s in (-1, 1):
        v_ = lambda y: 0.02 + 0.96 * (y - BY[0]) / (BY[-1] - BY[0])  # noqa: E731
        q = [(0.0, ya), (s * wa, ya), (s * wb, yb), (0.0, yb)]
        hf.face([on_shell(k * BH + s * 1e-5, y) for k, y in q], "badge", [(0.5 + 0.48 * k, v_(y)) for k, y in q], face=(0, 0.2, 1))
label("safe", (163.5, 180.0, 196.5), (0.0215, 0.0440), (0.02, 0.5, 0.98), (0.06, 0.94))
hf.done()
stp = Piece("ScooterStrap")
way = [(0.2030, 0.802), (0.2135, 0.710), (0.2150, 0.650), (0.2040, 0.590), (0.1665, 0.530), (0.1010, 0.477), (0.0, 0.4585)]
way = [(x, y - 0.805) for x, y in way]
way = way + [(-x, y) for x, y in way[-2::-1]]
for i in range(len(way) - 1):
    (xa, ya), (xb, yb) = way[i], way[i + 1]
    stp.face([(xa, ya, 0.066), (xa, ya, 0.050), (xb, yb, 0.050), (xb, yb, 0.066)], "black", [(0.5, 0.5)] * 4, face=(xa + xb, ya + yb + 0.4, 0))
stp.done()

# =====================================================================
# his legs, as he's sat on it; the crate of the market's in the box
# =====================================================================
for s, nm in ((1, "L"), (-1, "R")):
    hip = Vector((s * 0.072, 0.350, 0.150))
    lg = Piece("ScooterLeg" + nm, at=hip, ao=(0.05, 0.16, 0.75))
    lg.tube([tuple(hip), (s * 0.108, 0.352, 0.236), (s * 0.122, 0.322, 0.286), (s * 0.119, 0.250, 0.282), (s * 0.112, 0.168, 0.258)], [0.052, 0.049, 0.045, 0.040, 0.038], 8, "cloth", caps="ab", up=(0, 0.6, -0.8))
    x = s * 0.110
    # (his shoe on the peg, its toe out a little)
    sh = [(0.224, 0.104, 0.030, 0.030), (0.236, 0.103, 0.037, 0.066), (0.276, 0.103, 0.039, 0.062), (0.312, 0.104, 0.034, 0.038), (0.324, 0.107, 0.022, 0.022)]
    rings = [[(x + s * (zz - 0.24) * 0.18 + a_, y0 + b_, zz) for a_, b_ in ((w * 0.8, 0.0), (w, h * 0.35), (w * 0.62, h), (-w * 0.62, h), (-w, h * 0.35), (-w * 0.8, 0.0))] for zz, y0, w, h in sh]
    lg.sweep(rings, "black", (1.0, 1.0, 1.0), caps="ab")
    lg.done(sharp=48)
CX, CY, CZ = 0.145, 0.108, 0.088
cy0 = BY0 + 0.014
czz = (BZ0 + BZ1) / 2
cr = Piece("ScooterCrate", at=(0, cy0, czz))
F_ = lambda pts, cell, uv=((0, 0), (1, 0), (1, 1), (0, 1)), tint=(1, 1, 1): cr.face([(p[0], cy0 + p[1], czz + p[2]) for p in pts], cell, list(uv), tint, smooth=False)  # noqa: E731
t = 0.93
F_([(-CX * t, 0, CZ * t), (CX * t, 0, CZ * t), (CX, CY, CZ), (-CX, CY, CZ)], "foamS")
F_([(CX * t, 0, -CZ * t), (-CX * t, 0, -CZ * t), (-CX, CY, -CZ), (CX, CY, -CZ)], "foamS")
F_([(CX * t, 0, CZ * t), (CX * t, 0, -CZ * t), (CX, CY, -CZ), (CX, CY, CZ)], "foamS", ((0.25, 0), (0.75, 0), (0.75, 1), (0.25, 1)))
F_([(-CX * t, 0, -CZ * t), (-CX * t, 0, CZ * t), (-CX, CY, CZ), (-CX, CY, -CZ)], "foamS", ((0.25, 0), (0.75, 0), (0.75, 1), (0.25, 1)))
F_([(-CX * t, 0, -CZ * t), (CX * t, 0, -CZ * t), (CX * t, 0, CZ * t), (-CX * t, 0, CZ * t)], "white", tint=(0.8, 0.8, 0.8))
F_([(-CX, CY, CZ), (CX, CY, CZ), (CX, CY, -CZ), (-CX, CY, -CZ)], "white", tint=(0.86, 0.90, 0.93))
cr.solid()
cr.done()
cl = Piece("ScooterCrateLid", at=(0, cy0 + CY + 0.0005, czz - CZ))
g_ = 0.003
cl.box((-CX - g_, cy0 + CY + 0.0005, czz - CZ - g_), (CX + g_, cy0 + CY + 0.0255, czz + CZ + g_), "white", (0.975, 0.975, 0.965), bev=0.005, cells={"u": "foamT"})
cl.done()

# ---- its lamps lit, each just before its lens
lp = Piece("ScooterLampHead", at=(0, 0.584, 0.5005))
lp.cap([(x * 0.93, 0.584 + (y - 0.584) * 0.90, 0.5012) for x, y, _ in sunk], "white", (1.0, 0.965, 0.80))
for f in lp.bm.faces:
    if f.normal.y > 0 or P((0, 0, 1)).dot(f.normal) < 0:
        f.normal_flip()
lp.done()
lp = Piece("ScooterLampTail", at=(0, 0.346, -0.1908))
lp.face([(0.025, 0.339, -0.1908), (-0.025, 0.339, -0.1908), (-0.025, 0.357, -0.1908), (0.025, 0.357, -0.1908)], "white", [(0.5, 0.5)] * 4, (1.0, 0.20, 0.13), face=(0, 0, -1))
lp.done()

root = bpy.data.objects.new("Scooter", None)
bpy.context.collection.objects.link(root)
bpy.context.view_layer.update()
total = 0
for o in parts:
    m = o.matrix_world.copy()
    o.parent = root
    o.matrix_world = m
    me = o.data
    me.calc_loop_triangles()
    lo = [min(c) for c in zip(*[(o.matrix_world @ v.co) for v in me.vertices])]
    hi = [max(c) for c in zip(*[(o.matrix_world @ v.co) for v in me.vertices])]
    total += len(me.loop_triangles)
    print(f"PIECE {o.name:22s} tris {len(me.loop_triangles):5d}  x {lo[0]:.3f}..{hi[0]:.3f}  y {lo[2]:.3f}..{hi[2]:.3f}  z {-hi[1]:.3f}..{-lo[1]:.3f}")
print("SCOOTER_TRIS", total)
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "scooter.glb"), os.path.join(HERE, "scooter.blend"))
if PREVIEW:
    im = bpy.data.images["scooter"]
    im.filepath_raw = os.path.join(PREVIEW, "atlas.png")
    im.file_format = "PNG"
    im.save()
