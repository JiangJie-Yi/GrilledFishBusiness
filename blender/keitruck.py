"""The suppliers' little box van and what it brings (item 1977, the owner's 「掌櫃叫貨時，會有貨車停在門口卸貨，送貨員會幫忙抬進至倉庫」): what
shops/grill/guestbar/delivery.tsx drives up to the shop's front.

keiTruck.glb (three's frame, y up, +z the way it goes, its left (the driver's side) +x; the origin on the ground under the rear axle's middle; in
the room floor's own units, 0.59 of them a metre of the people's; a kei box van, 1.99 long, 0.86 wide, 1.22 tall):
- "TruckBody" (the cab over its front wheels, its inside (seat, dash, wheel), the frame under it, the box with its insulated inside, its lamps),
  "TruckDoorL" (the driver's door: its origin its hinge, at its front edge), "TruckRearL", "TruckRearR" (the box's two rear leaves, each its
  hinge's), "TruckCooler" (the cooling unit over the cab: the supplies' van has none), "TruckWheelFL", "FR", "RL", "RR" (each its hub's middle)
- "LampHead", "LampBrake", "LampBlinkL", "LampBlinkR" (each lamp lit: a face just before its lens, unlit in the game, there only while it's on)
- "TruckGlass", "TruckGlassDoor" (the panes: a material of their own, see-through)
- "BoxFoam" (a fishmonger's foam box, its lid strapped), "BoxCarton", "BoxCrate" (a beer crate, its six bottles' necks up out of it), "BoxCoal" (white
  charcoal in its carton), "BoxJug" (the water dispenser's bottle): each its foot's middle, x its long side
One picture ("KeiTruckAtlas", 1024): down its left the three suppliers' box sides, one over another (魚菜便 the fishmonger's and greengrocer's, 宵町酒店
the liquor shop's, 荷圓便 the supplies': invented names, none a real firm's, looked for 2026-12-27), beside each its rear doors: the game goes from one
to the next by moving those faces' places on it a third of the picture (LIVERY: whatever's left of u 736/1024). The rest, on its right, everybody's.
Painted as it is used every day: clean, a little road dust along the foot.

Run:
    blender -b --factory-startup --python blender/keitruck.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
HERE = os.path.dirname(os.path.abspath(__file__))
BRUSH = os.path.join(HERE, "fonts", "YujiBoku-Regular.ttf")
GOTHIC = "C:/Windows/Fonts/YuGothB.ttc"
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- the picture: 1024 square, 360 pixels to a unit on the box's sides
A = 1024
PPU = 360.0
STEP = 341                      # (one supplier's place to the next, up the picture)
SIDE_W, SIDE_H, REAR_W, REAR_H = 448, 341, 288, 310
CELLS = {  # x, y (from its foot), w, h in pixels
    "paint": (736, 768, 256, 256), "alu": (736, 640, 128, 128), "floor": (864, 640, 128, 128), "rubber": (736, 512, 128, 128), "wheel": (864, 512, 128, 128),
    "dark": (992, 640, 32, 128), "white": (992, 768, 32, 128), "black": (992, 512, 32, 128), "plate": (992, 896, 32, 128),
    "foamS": (736, 448, 144, 64), "foamT": (736, 352, 144, 96), "cartS": (880, 416, 144, 96), "cartT": (880, 320, 144, 96),
    "crateS": (736, 256, 144, 96), "crateT": (736, 160, 144, 96), "coalS": (880, 224, 144, 96), "coalT": (880, 128, 144, 96),
    "grille": (736, 112, 144, 48), "number": (736, 64, 96, 48), "head": (832, 32, 80, 80), "tail": (736, 32, 96, 32), "fan": (912, 32, 96, 96),
    "jug": (736, 0, 96, 32), "dash": (832, 0, 96, 32),
}
rgb = np.full((A, A, 3), 0.5, np.float32)


def srgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


def put(cell, col):
    x, y, w, hh = CELLS[cell]
    rgb[y:y + hh, x:x + w] = col[:hh, :w]


def grid(w, h):
    """each pixel's middle, x to the right, y up"""
    return np.meshgrid(np.arange(w, dtype=np.float32) + 0.5, np.arange(h, dtype=np.float32) + 0.5)


def aa(d):
    """inside a shape by its signed distance in pixels (under 0 inside), its edge a pixel soft"""
    return np.clip(0.5 - d, 0, 1)


def over(img, mask, col):
    m = np.clip(mask, 0, 1)[..., None]
    img[:] = img * (1 - m) + (srgb(col) if isinstance(col, str) else np.asarray(col, np.float32)) * m


def words(w, h, text, font, at, size, max_w=None, down=False, gap=1.0):
    """`text` as a mask `w` by `h`: its letters `size` px tall (their outlines' height), its middle at `at`, no wider than `max_w`; `down`: written
    down the page, `gap` of a letter from one to the next"""
    out = np.zeros((h, w), np.float32)
    if down:
        n = len(text)
        for i, c in enumerate(text):
            out = np.maximum(out, words(w, h, c, font, (at[0], at[1] + ((n - 1) / 2 - i) * size * gap), size, max_w=size))
        return out
    cu = bpy.data.curves.new("T", "FONT")
    cu.font = bpy.data.fonts.load(font, check_existing=True)
    cu.body, cu.size, cu.resolution_u = text, 1.0, 6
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
    q = (vs - (lo + hi) / 2) * k + np.array(at, np.float32)
    SS = 4
    big = np.zeros((h * SS, w * SS), bool)
    q *= SS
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


def rbox(X, Y, cx, cy, hw, hh, r):
    """the signed distance to a rounded box"""
    dx, dy = np.abs(X - cx) - (hw - r), np.abs(Y - cy) - (hh - r)
    return np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r


# ---- the three marks, each `s` px from its middle to its edge
def mark_food(X, Y, cx, cy, s):
    """a fish whose tail's two leaves: what's fresh from the sea and from the field"""
    x, y = (X - cx) / s, (Y - cy) / s
    t = np.clip((x + 0.98) / 1.4, 0, 1)
    half = 0.40 * np.clip(np.sin(np.pi * t ** 0.82), 0, 1) ** 0.8
    body = np.where((x > -0.98) & (x < 0.42), np.abs(y) - half, 1.0) * s
    out = aa(body)
    for sg in (-1, 1):
        # (a leaf up and back from the tail's root, a paler rib down it)
        ax, ay = 0.30, 0.0
        dx, dy = 0.62, 0.50 * sg
        L = math.hypot(dx, dy)
        u = ((x - ax) * dx + (y - ay) * dy) / L / L
        v = (-(x - ax) * dy + (y - ay) * dx) / L
        w = 0.21 * np.sin(np.pi * np.clip(u, 0, 1) ** 0.75)
        leaf = np.where((u > 0) & (u < 1), np.abs(v) - w, 1.0) * s
        rib = np.where((u > 0.12) & (u < 0.86), np.abs(v) - 0.018, 1.0) * s
        out = np.maximum(out, aa(leaf)) * (1 - aa(rib))
    eye = (np.hypot(x + 0.70, y - 0.10) - 0.062) * s
    gill = (np.abs(np.hypot(x + 1.02, y) - 0.62) - 0.022) * s
    gill = np.where(np.abs(y) < 0.27, gill, 1.0 * s)
    line = np.where((x > -0.28) & (x < 0.22), np.abs(y - 0.03) - 0.016, 1.0) * s
    return out * (1 - aa(eye)) * (1 - aa(gill)) * (1 - aa(line))


def mark_drinks(X, Y, cx, cy, s):
    """a big bottle and a cup, against the evening's moon: the moon's mask, theirs"""
    x, y = (X - cx) / s, (Y - cy) / s
    moon = aa((np.hypot(x, y) - 1.0) * s)
    # (the bottle: its neck, its shoulders, its body)
    bx = np.abs(x + 0.20)
    prof = np.where(y > 0.42, 0.088, np.where(y > 0.12, 0.088 + (0.25 - 0.088) * smooth(0.42, 0.12, y), 0.25))
    bottle = np.where((y > -0.72) & (y < 0.80), bx - prof, 1.0) * s
    cap = np.where((y > 0.70) & (y < 0.86), bx - 0.115, 1.0) * s
    label = np.where((y > -0.50) & (y < -0.04), bx - 0.17, 1.0) * s
    # (a cup, wider at its lip)
    cw = 0.17 + 0.07 * np.clip((y + 0.72) / 0.36, 0, 1)
    cup = np.where((y > -0.72) & (y < -0.34), np.abs(x - 0.40) - cw, 1.0) * s
    return moon, np.maximum(np.maximum(aa(bottle), aa(cap)) * (1 - 0.86 * aa(label)), aa(cup))


def mark_goods(X, Y, cx, cy, s):
    """a carton in a ring (荷, a load; 圓, round)"""
    x, y = (X - cx) / s, (Y - cy) / s
    r = np.hypot(x, y)
    ring = aa((np.abs(r - 0.90) - 0.10) * s)
    # (the carton: seen a little from over it: its front, its lid's two flaps, a tape down them)
    front = aa((np.maximum(np.abs(x) - 0.46, np.abs(y + 0.20) - 0.28)) * s)
    lid = np.where((y > 0.13) & (y < 0.40), np.abs(x) - (0.46 - 0.12 * (y - 0.13) / 0.27), 1.0) * s
    out = np.maximum(front, aa(lid))
    tape = aa((np.maximum(np.abs(x) - 0.075, -np.minimum(y - 0.02, 0.44 - y))) * s)
    label = aa((np.maximum(np.abs(x - 0.24) - 0.12, np.abs(y + 0.32) - 0.07)) * s)
    return np.maximum(ring, out * (1 - tape) * (1 - label))


def dusty(img, w, h, seed_):
    """a panel's own: its paint a hair uneven, a rail of rivets along its top and foot, the road's dust along its foot"""
    X, Y = grid(w, h)
    n = np.tile(fbm(256, 3, 3, 4), (2, 2))[:h, :w]
    img *= (0.975 + 0.035 * n)[..., None]
    k = 0.10 * np.clip(1 - Y / (h * 0.16), 0, 1) ** 1.6 * (0.5 + np.tile(fbm(256, 14, 5, 3), (2, 2))[:h, :w])
    img[:] = img * (1 - k[..., None]) + np.array((0.55, 0.50, 0.42), np.float32) * k[..., None]
    for y0 in (7.0, h - 7.0):
        d = np.hypot(np.mod(X - 9, 18.0) - 9, Y - y0)
        over(img, aa(d - 1.3) * 0.32, (0.25, 0.23, 0.2))
        over(img, aa(np.hypot(np.mod(X - 9, 18.0) - 9 + 0.6, Y - y0 - 0.7) - 0.8) * 0.35, (1, 1, 1))


FOOD, DRINK, GOOD = ("#f3eddd", "#3c8a63", "#2f7552"), ("#2c4c7c", "#efe6d0", "#efe6d0"), ("#e2a63e", "#7c4a22", "#6d3f1b")
#: how high the band along the box's foot comes (px)
BAND = 76


def ground(kind, w, h, X, Y):
    """a supplier's ground: the box's colour and what runs along its foot"""
    if kind == 0:
        img = np.ones((h, w, 3), np.float32) * srgb(FOOD[0])
        # (green, its top a row of wave crests, a thin line of the same over them)
        crest = 9 * np.abs(np.sin((X + 14) * math.pi / 56)) ** 0.8
        over(img, aa(Y - BAND - crest + 6), FOOD[1])
        over(img, aa(np.abs(Y - BAND - crest - 5) - 1.7), FOOD[1])
    elif kind == 1:
        img = np.ones((h, w, 3), np.float32) * srgb(DRINK[0]) * (0.92 + 0.16 * np.clip(Y / h, 0, 1))[..., None]
        # (the town's roofs along the foot as evening comes on, some windows lit)
        r = np.random.default_rng(1977)
        x = -8.0
        roofs, lit = np.full((h, w), 1e3, np.float32), np.zeros((h, w), np.float32)
        while x < w + 8:
            bw = 34 + 26 * r.random()
            wall, rise = 34 + 16 * r.random(), 13 + 7 * r.random()
            c = x + bw / 2
            top = np.where(np.abs(X - c) < bw / 2 + 5, wall + rise * (1 - np.abs(X - c) / (bw / 2 + 5)), -10)
            body = np.maximum(np.abs(X - c) - bw / 2, Y - wall)
            roofs = np.minimum(roofs, np.minimum(body, np.maximum(Y - top, wall - 3 - Y)))
            for q in (-0.22, 0.22):
                if r.random() < 0.62:
                    lit = np.maximum(lit, aa(rbox(X, Y, c + q * bw, wall - 13, 4.2, 5.2, 0.8)))
            x += bw + 1
        over(img, aa(roofs), "#1b2f50")
        over(img, lit, "#f2c55e")
    else:
        img = np.ones((h, w, 3), np.float32) * srgb(GOOD[0])
        over(img, aa(np.abs(Y - 40) - 25), GOOD[1])
        over(img, aa(np.abs(Y - 72) - 2.0), GOOD[1])
    return img


def side(kind):
    w, h = SIDE_W, SIDE_H
    X, Y = grid(w, h)
    img = ground(kind, w, h, X, Y)
    if kind == 0:
        over(img, mark_food(X, Y, 98, 205, 74), FOOD[1])
        over(img, words(w, h, "魚菜便", BRUSH, (308, 212), 88, 244), FOOD[2])
        over(img, words(w, h, "鮮魚・野菜　毎日直送", GOTHIC, (224, 36), 21, 330), "#f7f2e4")
    elif kind == 1:
        moon, m = mark_drinks(X, Y, 88, 226, 68)
        over(img, moon, DRINK[1])
        over(img, m, DRINK[0])
        over(img, words(w, h, "宵町酒店", BRUSH, (302, 236), 70, 262), DRINK[1])
        over(img, words(w, h, "銘酒・ビール・清涼飲料", GOTHIC, (302, 172), 17, 236), "#d9cfb6")
    else:
        over(img, mark_goods(X, Y, 96, 206, 72), GOOD[1])
        over(img, words(w, h, "荷圓便", BRUSH, (308, 210), 88, 244), GOOD[2])
        over(img, words(w, h, "炭・紙・消耗品　まとめてお届け", GOTHIC, (224, 40), 19, 340), "#f5dfa6")
    dusty(img, w, h, kind)
    return img


def rear(kind):
    w, h = REAR_W, REAR_H
    X, Y = grid(w, h)
    img = ground(kind, w, h, X, Y)
    name = ("魚菜便", "宵町酒店", "荷圓便")[kind]
    ink = (FOOD[2], DRINK[1], GOOD[2])[kind]
    n = len(name)
    size = 62 if n == 3 else 46
    over(img, words(w, h, name, BRUSH, (212, 200), size, down=True, gap=1.08), ink)
    if kind == 0:
        over(img, mark_food(X, Y, 72, 196, 50), FOOD[1])
    elif kind == 1:
        moon, m = mark_drinks(X, Y, 72, 200, 48)
        over(img, moon, DRINK[1])
        over(img, m, DRINK[0])
    else:
        over(img, mark_goods(X, Y, 72, 196, 50), GOOD[1])
    dusty(img, w, h, kind)
    # (over it, its plain colours: the band's, the box's, for the stripe along the cab's foot)
    out = np.zeros((STEP, w, 3), np.float32)
    out[:h] = img
    out[h:, :] = srgb((FOOD, DRINK, GOOD)[kind][0])
    out[h:, :96] = srgb((FOOD[1], "#2c4c7c", GOOD[1])[kind])
    return out


seed(1977)
for k_ in range(3):
    rgb[k_ * STEP:k_ * STEP + SIDE_H, 0:SIDE_W] = side(k_)
    rgb[k_ * STEP:k_ * STEP + STEP, SIDE_W:SIDE_W + REAR_W] = rear(k_)

# ---- everybody's
xx, yy = grid(256, 256)
n1, n2 = fbm(256, 4, 4, 5), fbm(256, 30, 30, 3)
put("paint", mix((0.945, 0.945, 0.94), (0.972, 0.972, 0.967), smooth(0.2, 0.8, n1)) * (0.992 + 0.01 * n2)[..., None])
# (aluminium: brushed along, a rib every 16 px)
br = np.repeat(fbm(256, 1, 90, 3)[:128, :1], 128, 1)
rib = np.exp(-((np.mod(yy[:128, :128], 16.0) - 8) / 1.4) ** 2)
put("alu", mix((0.70, 0.72, 0.73), (0.84, 0.855, 0.86), br) * (1 - 0.18 * rib)[..., None])
# (the box's floor: aluminium rails along it, the grooves dark)
gv = smooth(0.62, 0.8, np.abs(np.mod(xx[:128, :128], 12.8) / 6.4 - 1))
put("floor", mix((0.70, 0.71, 0.71), (0.34, 0.35, 0.36), gv) * (0.92 + 0.14 * n2[:128, :128])[..., None])
# (a tyre: its shoulder's blocks (u round it, v across it), its wall's rings: the outer half its wall)
tr = (np.abs(np.mod(xx[:128, :128] / 128 * 16 + np.where(yy[:128, :128] < 32, 0.25, -0.25), 1.0) - 0.5) < 0.09).astype(np.float32) * (yy[:128, :128] < 64)
gr = np.exp(-((yy[:128, :128] - 32) / 2.2) ** 2)
wl = 0.5 + 0.5 * np.cos((yy[:128, :128] - 64) / 64 * 2 * math.pi * 3)
put("rubber", (np.array((0.155, 0.15, 0.148), np.float32)[None, None, :] * (1 + 0.22 * wl * (yy[:128, :128] >= 64) - 0.45 * tr - 0.45 * gr)[..., None]))
# (a steel wheel: cream, eight round holes, five nuts, its cap)
X, Y = grid(128, 128)
R_, T_ = np.hypot(X - 64, Y - 64), np.arctan2(Y - 64, X - 64)
w_ = np.ones((128, 128, 3), np.float32) * np.array((0.86, 0.845, 0.80), np.float32)
over(w_, aa(np.abs(R_ - 57) - 2.2) * 0.35, (0.3, 0.28, 0.25))
for i in range(8):
    a = i * math.pi / 4 + math.pi / 8
    over(w_, aa(np.hypot(X - 64 - 41 * math.cos(a), Y - 64 - 41 * math.sin(a)) - 7.6), (0.17, 0.16, 0.155))
over(w_, aa(np.abs(R_ - 24) - 1.0) * 0.4, (0.3, 0.28, 0.25))
for i in range(5):
    a = i * 2 * math.pi / 5 + 0.3
    over(w_, aa(np.hypot(X - 64 - 17 * math.cos(a), Y - 64 - 17 * math.sin(a)) - 3.4), (0.52, 0.52, 0.52))
over(w_, aa(R_ - 9.5), (0.74, 0.74, 0.735))
over(w_, aa(np.abs(R_ - 9.5) - 0.8) * 0.5, (0.3, 0.3, 0.3))
put("wheel", w_)
flat = lambda c: np.ones((128, 32, 3), np.float32) * np.array(c, np.float32)  # noqa: E731
put("dark", flat((0.215, 0.215, 0.225)))
put("white", flat((0.985, 0.985, 0.98)))
put("black", flat((0.10, 0.10, 0.105)))
put("plate", flat((0.5, 0.5, 0.5)))

# (a foam box: white beads; its side a carrying notch, its lid strapped both ways in blue, 鮮魚 on a label)
fb = 0.955 + 0.035 * fbm(256, 60, 60, 2)
im = np.repeat(fb[:64, :144][..., None], 3, 2) * np.array((1.0, 1.0, 0.985), np.float32)
X, Y = grid(144, 64)
over(im, aa(np.abs(Y - 46) - 0.9) * 0.55, (0.45, 0.5, 0.52))
over(im, aa(rbox(X, Y, 72, 22, 17, 6, 5)) * 0.42, (0.35, 0.4, 0.43))
over(im, aa(np.abs(X - 24) - 3.4), "#3f7fb5")
over(im, aa(np.abs(X - 120) - 3.4), "#3f7fb5")
put("foamS", im)
im = np.repeat(fb[:96, :144][..., None], 3, 2) * np.array((1.0, 1.0, 0.985), np.float32)
X, Y = grid(144, 96)
over(im, aa(np.abs(rbox(X, Y, 72, 48, 62, 38, 6)) - 0.8) * 0.35, (0.45, 0.5, 0.52))
over(im, aa(np.abs(X - 24) - 3.4), "#3f7fb5")
over(im, aa(np.abs(X - 120) - 3.4), "#3f7fb5")
over(im, aa(rbox(X, Y, 72, 48, 36, 22, 2)), "#fbf7ea")
over(im, aa(np.abs(rbox(X, Y, 72, 48, 33, 19, 1)) - 0.8), "#c23a2c")
over(im, words(144, 96, "鮮魚", BRUSH, (72, 48), 28, 56), "#c23a2c")
put("foamT", im)


def kraft(w, h, sd, base=("#b98a58", "#cfa371")):
    f = np.repeat(fbm(256, 3, 70, 3)[:h, :1], w, 1) * 0.35 + fbm(256, 40, 12, 3)[:h, :w] * 0.65
    return mix(tuple(srgb(base[0])), tuple(srgb(base[1])), smooth(0.2, 0.85, f)).astype(np.float32)


# (a carton: kraft, this supplier's own mark and 天地無用's two arrows; its lid's flaps meeting under a tape)
im = kraft(144, 96, 1)
X, Y = grid(144, 96)
over(im, mark_goods(X, Y, 48, 48, 27) * 0.9, "#6b431f")
for cx in (100, 120):
    over(im, aa(np.maximum(np.abs(X - cx) - 2.6, np.abs(Y - 42) - 12)) * 0.9, "#6b431f")
    over(im, aa(np.maximum(np.abs(X - cx) * 1.25 + (Y - 68), 54 - Y)) * 0.9, "#6b431f")
over(im, aa(np.abs(Y - 24) - 1.3) * aa(np.abs(X - 110) - 20) * 0.9, "#6b431f")
over(im, aa(np.maximum(np.abs(X - 72) - 9, 84 - Y)) * 0.75, "#d8bd8c")
put("cartS", im)
im = kraft(144, 96, 2)
over(im, aa(np.abs(Y - 48) - 0.8) * 0.6, "#6b431f")
over(im, aa(np.abs(Y - 48) - 9) * 0.8, "#dcc394")
over(im, aa(np.abs(np.abs(Y - 48) - 9) - 0.5) * 0.35, "#6b431f")
put("cartT", im)

# (a beer crate: yellow, its hand holes and slots, the liquor shop's name on its side; its top looked down into: the dark, the dividers)
im = np.ones((96, 144, 3), np.float32) * srgb("#e0a41f") * (0.95 + 0.07 * n1[:96, :144])[..., None]
over(im, aa(np.abs(rbox(X, Y, 72, 48, 68, 44, 5)) - 1.6) * 0.5, "#9a6a0c")
over(im, aa(rbox(X, Y, 72, 78, 22, 6.5, 5)), "#5a3d08")
for cx in (18, 126):
    for cy in (28, 48, 68):
        over(im, aa(rbox(X, Y, cx, cy, 7, 5, 2)), "#7d560b")
over(im, words(144, 96, "宵町酒店", GOTHIC, (72, 46), 19, 82), "#7a2a16")
over(im, aa(np.abs(Y - 28) - 1.4) * aa(np.abs(X - 72) - 40), "#7a2a16")
put("crateS", im)
im = np.ones((96, 144, 3), np.float32) * srgb("#4a3208")
over(im, aa(-rbox(X, Y, 72, 48, 66, 42, 4)), "#e0a41f")
for cx in (50, 94):
    over(im, aa(np.abs(X - cx) - 2.4), "#c18a15")
over(im, aa(np.abs(Y - 48) - 2.4), "#c18a15")
put("crateT", im)

# (white charcoal's carton: a darker kraft, 備長炭 in black brush, a white strap round it)
im = kraft(144, 96, 3, ("#9b754c", "#b48b5e"))
over(im, words(144, 96, "備長炭", BRUSH, (66, 48), 34, 92), "#1d1815")
over(im, aa(np.abs(X - 128) - 4), "#efe9db")
put("coalS", im)
im = kraft(144, 96, 4, ("#9b754c", "#b48b5e"))
over(im, aa(np.abs(Y - 48) - 0.8) * 0.6, "#4e351c")
over(im, aa(np.abs(X - 128) - 4), "#efe9db")
over(im, aa(np.abs(Y - 48) - 7) * 0.8, "#d9bf90")
put("coalT", im)

# (the grille: bars across it, a round badge on it)
X, Y = grid(144, 48)
im = np.ones((48, 144, 3), np.float32) * 0.13
over(im, aa(np.abs(np.mod(Y - 4, 10) - 5) - 2.1) * aa(np.abs(X - 72) - 66), (0.36, 0.36, 0.37))
over(im, aa(np.hypot(X - 72, Y - 24) - 15), (0.80, 0.80, 0.80))
over(im, aa(np.abs(np.hypot(X - 72, Y - 24) - 10) - 2), (0.30, 0.31, 0.33))
over(im, aa(np.maximum(np.abs(X - 72) - 1.8, np.abs(Y - 24) - 10)), (0.30, 0.31, 0.33))
put("grille", im)
# (a number of its own, no real one's: 宵 and three figures)
X, Y = grid(96, 48)
im = np.ones((48, 96, 3), np.float32) * srgb("#f0c93a")
over(im, aa(np.abs(rbox(X, Y, 48, 24, 45, 21, 4)) - 1.0) * 0.7, "#2a2418")
over(im, words(96, 48, "宵・088", GOTHIC, (48, 24), 22, 78), "#2a2418")
put("number", im)
X, Y = grid(80, 80)
R_ = np.hypot(X - 40, Y - 40)
im = np.ones((80, 80, 3), np.float32) * np.array((0.80, 0.84, 0.86), np.float32)
over(im, aa(np.abs(np.mod(X, 9) - 4.5) - 0.7) * 0.32, (0.55, 0.62, 0.66))
over(im, aa(R_ - 13), (0.95, 0.96, 0.93))
over(im, aa(np.abs(R_ - 13) - 1.1) * 0.5, (0.5, 0.55, 0.6))
over(im, aa(np.hypot(X - 27, Y - 54) - 6) * 0.8, (1, 1, 1))
put("head", im)
X, Y = grid(96, 32)
im = np.ones((32, 96, 3), np.float32) * srgb("#a5241b")
over(im, aa(X - 33), "#d98a1e")
over(im, aa(72 - X), "#e9e6df")
over(im, aa(np.abs(np.mod(X, 32) - 0) - 1.0), "#2a2020")
over(im, aa(np.abs(np.mod(Y, 8) - 4) - 0.6) * 0.22, (0, 0, 0))
put("tail", im)
X, Y = grid(96, 96)
R_, T_ = np.hypot(X - 48, Y - 48), np.arctan2(Y - 48, X - 48)
im = np.ones((96, 96, 3), np.float32) * np.array((0.88, 0.885, 0.885), np.float32)
over(im, aa(R_ - 41), (0.14, 0.15, 0.16))
over(im, aa(R_ - 38) * (np.mod(T_ / (2 * math.pi) * 5 + R_ / 90, 1.0) < 0.55), (0.33, 0.35, 0.37))
for r in (12, 21, 30, 39):
    over(im, aa(np.abs(R_ - r) - 1.1), (0.72, 0.74, 0.75))
over(im, aa(R_ - 8), (0.72, 0.74, 0.75))
put("fan", im)
put("jug", np.ones((32, 96, 3), np.float32) * (0.93 + 0.07 * np.sin(grid(96, 32)[1] / 32 * math.pi * 6))[..., None])
put("dash", np.ones((32, 96, 3), np.float32) * np.array((0.30, 0.30, 0.315), np.float32))

M = {
    "atlas": pbr("KeiTruckAtlas", (1, 1, 1), tex=image("keitruck", np.clip(rgb, 0, 1)), rough=0.6),
    "glass": pbr("KeiTruckGlass", (0.72, 0.84, 0.88), rough=0.2),
}


# =====================================================================
# faces, laid on their cells, their corners' colours the tint and the dark toward the ground (as backyard.py's Piece)
# =====================================================================
def lin(c):
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c)


def P(p):
    return Vector((p[0], -p[2], p[1]))


class Piece:
    """a mesh put together face by face (three's frame), its origin `at`. `ao`: (foot, reach, dark): the dark near `foot`, gone `reach` up"""

    def __init__(self, name, at=(0, 0, 0), mat="atlas", ao=None, seed_=1):
        self.name, self.at, self.mat, self.ao = name, Vector(at), M[mat], ao
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.float_color.new("Col")
        self.rnd = np.random.default_rng(seed_)

    def shade(self, p, tint):
        k = 1.0
        if self.ao:
            foot, reach, dark = self.ao
            t = min(1.0, max(0.0, (p[1] - foot) / reach))
            k = dark + (1 - dark) * t * (2 - t)
        return tuple(c * k for c in tint)

    def face(self, pts, cell="white", tint=(1, 1, 1), uv=None, smooth=False, fit=False, rot=False, cols=None):
        """a face (its corners counter-clockwise from its front) on its cell: at the picture's own scale from some place on it, or `fit` over all of it"""
        f = self.bm.faces.new([self.bm.verts.new(P(p)) for p in pts])
        f.smooth = smooth
        a = [Vector(p) for p in pts]
        if uv is None:
            ex = (a[1] - a[0]).normalized()
            nn = (a[1] - a[0]).cross(a[2] - a[0])
            if nn.length < 1e-12 and len(a) > 3:
                nn = (a[2] - a[0]).cross(a[3] - a[0])
            ey = nn.normalized().cross(ex)
            q = [((p - a[0]).dot(ex), (p - a[0]).dot(ey)) for p in a]
            if rot:
                q = [(-y, x) for x, y in q]
            x0, y0 = min(c[0] for c in q), min(c[1] for c in q)
            w, h = max(c[0] for c in q) - x0, max(c[1] for c in q) - y0
            cx, cy, cw, ch = CELLS[cell]
            m = 1.5 if fit else 4
            sx, sy = (cw - 2 * m) / max(w, 1e-6), (ch - 2 * m) / max(h, 1e-6)
            ox = oy = 0.0
            if not fit:
                sx, sy = min(PPU, sx), min(PPU, sy)
                ox, oy = self.rnd.random() * (cw - 2 * m - w * sx), self.rnd.random() * (ch - 2 * m - h * sy)
            uv = [((cx + m + ox + (c[0] - x0) * sx) / A, (cy + m + oy + (c[1] - y0) * sy) / A) for c in q]
        t = lin(tint)
        for i, lp in enumerate(f.loops):
            lp[self.uv].uv = uv[i]
            lp[self.col] = (*self.shade(pts[i], cols[i] if cols else t), 1.0)
        return f

    def box(self, x0, x1, y0, y1, z0, z1, cell="paint", tint=(1, 1, 1), bev=0.0, skip="", cells=None, fit=False):
        """a box, its edges cut off `bev`; `skip`: faces nobody sees (of l r d u b f: -x +x -y +y -z +z); `cells`: a face's own cell, {'f': 'grille'}"""
        b = bev
        X0, X1, Y0, Y1, Z0, Z1 = x0 + b, x1 - b, y0 + b, y1 - b, z0 + b, z1 - b
        sides = {
            "f": [(X0, Y0, z1), (X1, Y0, z1), (X1, Y1, z1), (X0, Y1, z1)], "b": [(X1, Y0, z0), (X0, Y0, z0), (X0, Y1, z0), (X1, Y1, z0)],
            "r": [(x1, Y0, Z1), (x1, Y0, Z0), (x1, Y1, Z0), (x1, Y1, Z1)], "l": [(x0, Y0, Z0), (x0, Y0, Z1), (x0, Y1, Z1), (x0, Y1, Z0)],
            "u": [(X0, y1, Z1), (X1, y1, Z1), (X1, y1, Z0), (X0, y1, Z0)], "d": [(X0, y0, Z0), (X1, y0, Z0), (X1, y0, Z1), (X0, y0, Z1)],
        }
        for k, pts in sides.items():
            if k not in skip:
                own = (cells or {}).get(k)
                self.face(pts, own or cell, (1, 1, 1) if own else tint, fit=bool(own) or fit)
        if b <= 0:
            return
        lit = tuple(min(1.0, c * 1.06) for c in tint)
        E = [
            ("fu", [(X0, Y1, z1), (X1, Y1, z1), (X1, y1, Z1), (X0, y1, Z1)]), ("bu", [(X1, Y1, z0), (X0, Y1, z0), (X0, y1, Z0), (X1, y1, Z0)]),
            ("fd", [(X0, y0, Z1), (X1, y0, Z1), (X1, Y0, z1), (X0, Y0, z1)]), ("bd", [(X1, y0, Z0), (X0, y0, Z0), (X0, Y0, z0), (X1, Y0, z0)]),
            ("fr", [(X1, Y0, z1), (x1, Y0, Z1), (x1, Y1, Z1), (X1, Y1, z1)]), ("fl", [(x0, Y0, Z1), (X0, Y0, z1), (X0, Y1, z1), (x0, Y1, Z1)]),
            ("br", [(x1, Y0, Z0), (X1, Y0, z0), (X1, Y1, z0), (x1, Y1, Z0)]), ("bl", [(X0, Y0, z0), (x0, Y0, Z0), (x0, Y1, Z0), (X0, Y1, z0)]),
            ("ur", [(x1, Y1, Z1), (x1, Y1, Z0), (X1, y1, Z0), (X1, y1, Z1)]), ("ul", [(x0, Y1, Z0), (x0, Y1, Z1), (X0, y1, Z1), (X0, y1, Z0)]),
        ]
        for k, pts in E:
            if not (set(k) & set(skip)):
                self.face(pts, cell, lit)
        for sx, sz, key in ((1, 1, "fur"), (1, -1, "bur"), (-1, 1, "ful"), (-1, -1, "bul")):
            if set(key) & set(skip):
                continue
            px, pX = (x1, X1) if sx > 0 else (x0, X0)
            pz, pZ = (z1, Z1) if sz > 0 else (z0, Z0)
            tri = [(pX, Y1, pz), (px, Y1, pZ), (pX, y1, pZ)]
            self.face(tri if sx * sz > 0 else [tri[1], tri[0], tri[2]], cell, lit)

    def cap(self, ring, cell, tint, fit=False, box=None, uvs=None, smooth=False):
        """an end shut with a ladder (never a fan), the ring counter-clockwise from outside; `uvs`: each of its points' places on the picture"""
        n = len(ring)
        U = lambda i: [uvs[k] for k in i] if uvs else None  # noqa: E731
        put_ = lambda ids: self.face([ring[k] for k in ids], cell, tint, uv=U(ids), smooth=smooth)  # noqa: E731
        lo, hi = 1, n - 1
        put_((0, 1, n - 1))
        while hi - lo > 2:
            put_((lo, lo + 1, hi - 1, hi))
            lo, hi = lo + 1, hi - 1
        if hi - lo == 2:
            put_((lo, lo + 1, hi))

    def turned(self, prof, segs, cell, at, axis="x", flip=False, tints=None, v=None, smooth=True, wrap=True):
        """turned about an axis through `at` (x, y or z): `prof` (radius, along); its bands' v on the cell `v` (else evenly)"""
        def pt(r, t, i):
            a = 2 * math.pi * i / segs
            c, s = r * math.cos(a), r * math.sin(a)
            return {"x": (at[0] + t, at[1] + c, at[2] + s), "y": (at[0] + c, at[1] + t, at[2] - s), "z": (at[0] + c, at[1] + s, at[2] + t)}[axis]
        cx, cy, cw, ch = CELLS[cell]
        n = len(prof)
        v = v or [k / (n - 1) for k in range(n)]
        for k in range(n - 1):
            ta, tb = (tints[k], tints[k + 1]) if tints else ((1, 1, 1), (1, 1, 1))
            for i in range(segs):
                pts = [pt(*prof[k], i), pt(*prof[k], i + 1), pt(*prof[k + 1], i + 1), pt(*prof[k + 1], i)]
                uv = [((cx + 2 + (cw - 4) * u) / A, (cy + 2 + (ch - 4) * w) / A) for u, w in ((i / segs, v[k]), ((i + 1) / segs, v[k]), ((i + 1) / segs, v[k + 1]), (i / segs, v[k + 1]))]
                cs = [lin(ta), lin(ta), lin(tb), lin(tb)]
                if flip:
                    pts, uv, cs = pts[::-1], uv[::-1], cs[::-1]
                self.face(pts, cell, uv=uv, smooth=smooth, cols=cs)

    def disc(self, r, t, segs, cell, at, axis="x", flip=False, tint=(1, 1, 1)):
        """a round end, its cell's picture square on it"""
        ring, uvs = [], []
        cx, cy, cw, ch = CELLS[cell]
        for i in range(segs):
            a = 2 * math.pi * i / segs
            c, s = math.cos(a), math.sin(a)
            ring.append({"x": (at[0] + t, at[1] + r * c, at[2] + r * s), "y": (at[0] + r * c, at[1] + t, at[2] - r * s), "z": (at[0] + r * c, at[1] + r * s, at[2] + t)}[axis])
            uvs.append(((cx + cw * (0.5 + 0.485 * c)) / A, (cy + ch * (0.5 + 0.485 * s)) / A))
        if flip:
            ring, uvs = ring[::-1], uvs[::-1]
        self.cap(ring, cell, tint, uvs=uvs)

    def rod(self, a, b, r, segs, cell="dark", tint=(1, 1, 1), caps=True):
        """a round bar from `a` to `b`"""
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        s = d.cross(Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))).normalized()
        t = d.cross(s)
        ra, rb = ([tuple(p + s * (r * math.cos(2 * math.pi * i / segs)) + t * (r * math.sin(2 * math.pi * i / segs))) for i in range(segs)] for p in (a, b))
        for i in range(segs):
            j = (i + 1) % segs
            self.face([ra[i], ra[j], rb[j], rb[i]], cell, tint, smooth=True)
        if caps:
            self.cap(ra[::-1], cell, tint)
            self.cap(rb, cell, tint)

    def done(self, sharp=None):
        bmesh.ops.translate(self.bm, verts=self.bm.verts[:], vec=-P(self.at))
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts[:], dist=1e-5)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        o.location = P(self.at)
        me.materials.append(self.mat)
        if sharp:
            me.set_sharp_from_angle(angle=math.radians(sharp))
        parts.append(o)
        return o


parts = []
CREAM, DARK, GREY, BLACK, ALU = (0.965, 0.945, 0.90), (0.23, 0.23, 0.24), (0.42, 0.42, 0.43), (0.12, 0.12, 0.125), (0.93, 0.94, 0.95)
#: a place on the first supplier's part of the picture (px), and its stripe's plain colour's
liv = lambda x, y: (x / A, y / A)  # noqa: E731
STRIPE = liv(SIDE_W + 48, REAR_H + 16)

HW, BW = 0.42, 0.43
FAX, WR, WT = 1.08, 0.15, 0.092
CAB0, CAB1 = 0.845, 1.50
SILL, BELT, SEAM, ROOF0, ROOF1 = 0.215, 0.585, 0.345, 0.945, 1.012
D0, D1 = 0.905, 1.335              # (a door's rear and front edges at the belt)
SLOPE = (1.46 - 1.335) / (0.955 - 0.585)     # (how far back the screen leans, a unit up)
BOX0, BOX1, BOXY0, BOXY1 = -0.43, 0.815, 0.285, 1.22

body = Piece("TruckBody", ao=(0.10, 0.30, 0.62), seed_=5)


# ---- the cab's shell: its plan's outline from the right side's back round its front to the left's, each place with how low it comes there (the
# arches over the front wheels), in rows from there up to the belt
def arch(z):
    d = 0.185 ** 2 - (z - FAX) ** 2
    return max(SILL, WR + math.sqrt(d)) if d > 0 else SILL


side_z = [CAB0, D0, 0.95, 1.0, FAX, 1.16, 1.21, 1.265, D1, 1.44]
corner = [(HW - 0.06 + 0.06 * math.cos(a), 1.44 + 0.06 * math.sin(a)) for a in (math.radians(30), math.radians(60))]
half = [(HW, z, arch(z)) for z in side_z] + [(x, z, SILL) for x, z in corner] + [(0.36, 1.503, SILL), (0.18, 1.510, SILL), (0.0, 1.512, SILL)]
line = [(-x, z, y) for x, z, y in half] + half[::-1][1:]
n = len(line)
mid = len(half) - 1


def shell(i, y):
    """the shell at the outline's `i`th place, `y` up: drawn in a little toward the belt"""
    x, z, _ = line[i]
    k = max(0.0, (y - 0.42) / (BELT - 0.42)) if y > 0.42 else 0.0
    return (x * (1 - 0.012 * k), y, z - 0.012 * k * max(0.0, (z - 1.40) / 0.1))


for i in range(n - 1):
    za, zb = line[i][1], line[i + 1][1]
    door = min(za, zb) >= D0 - 1e-6 and max(za, zb) <= D1 + 1e-6 and abs(line[i][0]) > HW - 1e-6 and abs(line[i + 1][0]) > HW - 1e-6
    low = [line[i][2], line[i + 1][2]]
    # (its foot: the stripe in the supplier's colour)
    body.face([shell(i, low[0]), shell(i + 1, low[1]), shell(i + 1, SEAM), shell(i, SEAM)][::1 if True else -1], uv=[STRIPE] * 4, smooth=True)
    if not door:
        for y0, y1 in ((SEAM, 0.45), (0.45, BELT)):
            body.face([shell(i, y0), shell(i + 1, y0), shell(i + 1, y1), shell(i, y1)], "paint", CREAM, smooth=True)
    # (the arch's own edge turned in under it, dark)
    if door:
        a, b = shell(i, low[0]), shell(i + 1, low[1])
        s = math.copysign(0.07, a[0])
        body.face([(a[0] - s, a[1], a[2]), (b[0] - s, b[1], b[2]), b, a], "black", (1, 1, 1))
# (the belt's ledge from the shell in to where the glass stands; before it the cowl up to the screen's foot)
for i in range(n - 1):
    a, b = shell(i, BELT), shell(i + 1, BELT)
    inn = lambda p: (p[0] * 0.885 if p[2] < 1.40 else p[0] * 0.90, BELT + (0.016 if p[2] > 1.40 else 0.0), min(p[2], 1.452))  # noqa: E731
    za, zb = line[i][1], line[i + 1][1]
    if min(za, zb) >= D0 - 1e-6 and max(za, zb) <= D1 + 1e-6 and abs(line[i][0]) > HW - 1e-6 and abs(line[i + 1][0]) > HW - 1e-6:
        continue
    body.face([a, b, inn(b), inn(a)], "paint", CREAM, smooth=True)

# ---- what the glass stands between: the rear posts, the screen's two pillars, the roof
for s in (-1, 1):
    x1, x0 = s * (HW - 0.005), s * (HW - 0.045)
    t1, t0 = s * (HW - 0.024), s * (HW - 0.058)
    q = [(x1, BELT, CAB0), (x1, BELT, D0 - 0.004), (t1, ROOF0, D0 - 0.004), (t1, ROOF0, CAB0)]
    body.face(q if s < 0 else q[::-1], "paint", CREAM)
    q = [(x1, BELT, D0 - 0.004), (x0, BELT, D0 - 0.004), (t0, ROOF0, D0 - 0.004), (t1, ROOF0, D0 - 0.004)]
    body.face(q if s < 0 else q[::-1], "dark", (1, 1, 1))
    # (a pillar: before the door's front edge up along the screen's side)
    f0, f1 = 1.462, 1.462 - SLOPE * (ROOF0 - BELT)
    a, b = [(s * 0.405, BELT, f0 - 0.036), (s * 0.378, BELT + 0.012, f0), (s * 0.352, BELT, f0 - 0.030)], [(s * 0.388, ROOF0, f1 - 0.036), (s * 0.362, ROOF0, f1), (s * 0.336, ROOF0, f1 - 0.030)]
    for i in range(3):
        j = (i + 1) % 3
        q = [a[i], a[j], b[j], b[i]]
        body.face(q if s < 0 else q[::-1], "paint" if i < 2 else "dark", CREAM if i < 2 else (1, 1, 1))
rz = 1.462 - SLOPE * (ROOF0 - BELT) + 0.028


def roof_ring(y, inset):
    x, z1, r = HW - 0.018 - inset, rz - inset, 0.055
    out = [(-x, y, CAB0), (x, y, CAB0)]
    out += [(x - r + r * math.cos(a), y, z1 - r + r * math.sin(a)) for a in (0, math.pi / 4, math.pi / 2)]
    out += [(-x + r - r * math.sin(a), y, z1 - r + r * math.cos(a)) for a in (0, math.pi / 4, math.pi / 2)]
    return out


rings = [roof_ring(ROOF0 - 0.004, 0.012), roof_ring(ROOF0 + 0.012, 0.0), roof_ring(ROOF0 + 0.040, 0.004), roof_ring(ROOF1, 0.034)]
for a, b in zip(rings, rings[1:]):
    for i in range(1, len(a) - 1):
        body.face([a[i + 1], a[i], b[i], b[i + 1]], "paint", CREAM, smooth=True)
    body.face([a[0], a[-1], b[-1], b[0]], "paint", CREAM, smooth=True)
top = rings[-1]
# (its top: straight across, side to side)
for i, j in ((1, 0), (2, 7), (3, 6), (4, 5)):
    if j == 0:
        body.face([top[0], top[7], top[2], top[1]], "paint", CREAM, smooth=True)
    else:
        k = {2: 3, 3: 4, 4: None}[i]
        if k:
            body.face([top[i], top[j], top[{7: 6, 6: 5}[j]], top[k]], "paint", CREAM, smooth=True)
low = rings[0]
body.face([low[0], low[1], low[2], low[7]], "dark", (1.0, 1.0, 1.0))
body.face([low[7], low[2], low[4], low[5]], "dark", (1.0, 1.0, 1.0))

# ---- inside the cab: its floor, its back, its sides below the belt, the seat, the dash and the wheel
IN = 0.372
body.face([(-IN, 0.27, 1.42), (IN, 0.27, 1.42), (IN, 0.27, 0.86), (-IN, 0.27, 0.86)], "dash", (0.8, 0.8, 0.8))
body.face([(-IN, 0.27, 0.86), (IN, 0.27, 0.86), (IN, ROOF0, 0.86), (-IN, ROOF0, 0.86)], "dash", (1.35, 1.3, 1.2))
body.face([(IN, 0.27, 1.42), (-IN, 0.27, 1.42), (-IN, BELT, 1.42), (IN, BELT, 1.42)], "dash", (0.8, 0.8, 0.8))
body.face([(-IN, 0.27, 1.42), (-IN, 0.27, 0.86), (-IN, BELT, 0.86), (-IN, BELT, 1.42)], "dash", (1.2, 1.2, 1.2))
# (on the driver's side only before and behind his door)
body.face([(IN, 0.27, D1), (IN, 0.27, 1.42), (IN, BELT, 1.42), (IN, BELT, D1)], "dash", (1.2, 1.2, 1.2))
body.face([(IN, 0.27, 0.86), (IN, 0.27, D0), (IN, BELT, D0), (IN, BELT, 0.86)], "dash", (1.2, 1.2, 1.2))
body.face([(IN, 0.27, D0), (IN, 0.27, D1), (IN, SEAM, D1), (IN, SEAM, D0)], "dash", (1.0, 1.0, 1.0))
body.face([(IN, SEAM, D0), (IN, SEAM, D1), (HW, SEAM, D1), (HW, SEAM, D0)], "alu", (0.8, 0.8, 0.8))
body.face([(-IN, SEAM, D1), (-IN, SEAM, D0), (-HW, SEAM, D0), (-HW, SEAM, D1)], "alu", (0.8, 0.8, 0.8))
body.box(-IN + 0.01, IN - 0.01, 0.42, 0.592, 1.34, 1.42, "dash", (1.0, 1.0, 1.0), bev=0.018, skip="fd")
body.box(-0.35, 0.35, 0.27, 0.40, 0.90, 1.12, "dash", (1.7, 1.45, 1.15), bev=0.02, skip="db")
body.box(-0.35, 0.35, 0.39, 0.70, 0.864, 0.925, "dash", (1.7, 1.45, 1.15), bev=0.02, skip="db")
wc, tilt = Vector((0.14, 0.60, 1.285)), math.radians(55)
rg = []
for i in range(10):
    a = 2 * math.pi * i / 10
    o_ = Vector((math.cos(a), math.sin(a) * math.sin(tilt), -math.sin(a) * math.cos(tilt)))
    nrm = Vector((0, math.cos(tilt), math.sin(tilt)))
    rg.append([tuple(wc + o_ * (0.085 + 0.011 * math.cos(b)) + nrm * (0.011 * math.sin(b))) for b in (0, 2 * math.pi / 3, 4 * math.pi / 3)])
for i in range(10):
    j = (i + 1) % 10
    for k in range(3):
        m_ = (k + 1) % 3
        body.face([rg[i][k], rg[j][k], rg[j][m_], rg[i][m_]][::-1], "black", (1.2, 1.2, 1.2), smooth=True)
body.rod(tuple(wc), (0.14, 0.50, 1.37), 0.013, 5, "black", (1.2, 1.2, 1.2), caps=False)
body.face([tuple(wc + Vector((dx, dy * math.sin(tilt), -dy * math.cos(tilt)))) for dx, dy in ((-0.085, -0.012), (0.085, -0.012), (0.085, 0.014), (-0.085, 0.014))], "black", (1.2, 1.2, 1.2))

# ---- its front: the bumper with its plate, the round lamps in their rims, the grille between them, the mirrors, the wipers
body.box(-0.428, 0.428, 0.165, 0.272, 1.36, 1.548, "dark", (1.0, 1.0, 1.0), bev=0.022, skip="b")
body.face([(-0.075, 0.187, 1.5495), (0.075, 0.187, 1.5495), (0.075, 0.252, 1.5495), (-0.075, 0.252, 1.5495)], "number", fit=True)
body.face([(-0.20, 0.395, 1.5165), (0.20, 0.395, 1.5165), (0.20, 0.468, 1.5150), (-0.20, 0.468, 1.5150)], "grille", fit=True)
for s in (-1, 1):
    at = (s * 0.295, 0.432, 1.497)
    body.turned([(0.066, 0.0), (0.066, 0.022), (0.056, 0.028)], 16, "alu", at, axis="z", v=[0.1, 0.4, 0.6])
    body.disc(0.056, 0.028, 16, "head", at, axis="z")
    # (the blinkers' lenses, low in the bumper's corners)
    xs = (s * 0.30, s * 0.385)
    x0, x1 = min(xs), max(xs)
    body.box(x0, x1, 0.200, 0.238, 1.54, 1.556, "white", (0.86, 0.50, 0.12), bev=0.005, skip="b")
    # (a mirror on its arm)
    body.rod((s * 0.398, 0.615, 1.415), (s * 0.462, 0.70, 1.402), 0.008, 4, "black", caps=False)
    x0, x1 = min(s * 0.445, s * 0.492), max(s * 0.445, s * 0.492)
    body.box(x0, x1, 0.675, 0.785, 1.372, 1.404, "black", (1.25, 1.25, 1.25), bev=0.010)
    # (a wiper laid along the screen's foot)
    zf = lambda y: 1.462 - SLOPE * (y - BELT) + 0.010  # noqa: E731
    body.rod((s * 0.10, 0.606, zf(0.606)), (s * 0.10 + 0.20, 0.632, zf(0.632)), 0.0045, 3, "black", caps=False)

# ---- under it: the frame, the tank, the guards along its sides, the rear mudguards, the beam behind with its lamps
body.box(-0.17, 0.17, 0.19, BOXY0, -0.40, 0.90, "black", (1.1, 1.1, 1.1), skip="u")
body.box(-0.385, -0.20, 0.145, 0.262, 0.30, 0.58, "dark", (1.1, 1.1, 1.1), bev=0.02, skip="u")
body.box(0.20, 0.385, 0.165, 0.262, 0.36, 0.60, "dark", (1.5, 1.35, 1.1), bev=0.012, skip="u")
for s in (-1, 1):
    x0, x1 = min(s * 0.392, s * 0.410), max(s * 0.392, s * 0.410)
    for y in (0.150, 0.215):
        body.box(x0, x1, y, y + 0.024, 0.235, 0.82, "alu", ALU)
    for z in (0.26, 0.77):
        body.box(min(s * 0.386, s * 0.392), max(s * 0.386, s * 0.392), 0.14, BOXY0, z, z + 0.03, "dark", skip="ud")
    # (a mudguard over each rear wheel, and its flap behind it)
    ring = [(0.172 * math.sin(a), WR + 0.172 * math.cos(a)) for a in (math.radians(d) for d in (-88, -50, -18, 18, 50, 88))]
    for (za, ya), (zb, yb) in zip(ring, ring[1:]):
        q = [(s * 0.422, min(ya, 0.283), za), (s * 0.422, min(yb, 0.283), zb), (s * 0.26, min(yb, 0.283), zb), (s * 0.26, min(ya, 0.283), za)]
        body.face(q if s < 0 else q[::-1], "black", (1.2, 1.2, 1.2), smooth=True)
        body.face(q[::-1] if s < 0 else q, "black", smooth=True)
    x0, x1 = min(s * 0.29, s * 0.405), max(s * 0.29, s * 0.405)
    body.box(x0, x1, 0.06, 0.262, -0.205, -0.193, "black", (1.2, 1.2, 1.2), skip="u")
    x0, x1 = min(s * 0.252, s * 0.392), max(s * 0.252, s * 0.392)
    body.box(x0, x1, 0.222, 0.272, -0.452, -0.40, "dark", skip="fb")
    # (its lens: amber outermost, red, white: the picture's left end amber)
    q = [(s * 0.392, 0.222, -0.452), (s * 0.252, 0.222, -0.452), (s * 0.252, 0.272, -0.452), (s * 0.392, 0.272, -0.452)]
    cx, cy, cw, ch = CELLS["tail"]
    uv = [((cx + 1 + (cw - 2) * u) / A, (cy + 1 + (ch - 2) * v) / A) for u, v in ((0, 0), (1, 0), (1, 1), (0, 1))]
    body.face(q if s > 0 else q[::-1], "tail", uv=uv if s > 0 else uv[::-1])
body.box(-0.40, 0.40, 0.150, 0.200, -0.448, -0.408, "alu", ALU, bev=0.006)

# ---- the box: its sides a supplier's own, their edges in aluminium; its top and its front plain; inside, white insulated walls and a railed floor
b = 0.020
y0, y1, z0, z1 = BOXY0, BOXY1, BOX0, BOX1
for s in (-1, 1):
    x = s * BW
    q = [(x, y0 + b, z0 + b), (x, y0 + b, z1 - b), (x, y1 - b, z1 - b), (x, y1 - b, z0 + b)]
    # (the picture's left at the back on its right side, at the front on its left: read the right way round on both)
    e = 1.0
    c = [liv(e, e), liv(SIDE_W - e, e), liv(SIDE_W - e, SIDE_H - e), liv(e, SIDE_H - e)]
    if s < 0:
        body.face(q, uv=c)
    else:
        body.face([q[1], q[0], q[3], q[2]], uv=c)
body.face([(-BW + b, y1, z1 - b), (BW - b, y1, z1 - b), (BW - b, y1, z0 + b), (-BW + b, y1, z0 + b)], "paint", (0.97, 0.97, 0.97))
body.face([(-BW + b, y0 + b, z1), (BW - b, y0 + b, z1), (BW - b, y1 - b, z1), (-BW + b, y1 - b, z1)], "paint", (0.95, 0.95, 0.95))
body.face([(-BW + b, y0, z0 + b), (BW - b, y0, z0 + b), (BW - b, y0, z1 - b), (-BW + b, y0, z1 - b)], "dark", (0.8, 0.8, 0.8))


def edge(p, q, r, t):
    body.face([p, q, r, t], "alu", ALU)


X, Xb, Y0, Y1, Z0, Z1 = BW, BW - b, y0 + b, y1 - b, z0 + b, z1 - b
for s in (-1, 1):
    f = (lambda *q: edge(*q)) if s < 0 else (lambda *q: edge(*q[::-1]))
    f((s * X, Y1, Z0), (s * X, Y1, Z1), (s * Xb, y1, Z1), (s * Xb, y1, Z0))
    f((s * Xb, y0, Z0), (s * Xb, y0, Z1), (s * X, Y0, Z1), (s * X, Y0, Z0))
    f((s * X, Y0, Z1), (s * Xb, Y0, z1), (s * Xb, Y1, z1), (s * X, Y1, Z1))
    f((s * Xb, Y0, z0), (s * X, Y0, Z0), (s * X, Y1, Z0), (s * Xb, Y1, z0))
    for yy_, y_, up in ((Y1, y1, True), (Y0, y0, False)):
        for zz, z_, fr in ((Z1, z1, True), (Z0, z0, False)):
            t = [(s * X, yy_, zz), (s * Xb, yy_, z_), (s * Xb, y_, zz)]
            body.face(t if (s < 0) == (up == fr) else t[::-1], "alu", ALU)
edge((-Xb, Y1, z1), (Xb, Y1, z1), (Xb, y1, Z1), (-Xb, y1, Z1))
edge((Xb, Y1, z0), (-Xb, Y1, z0), (-Xb, y1, Z0), (Xb, y1, Z0))
edge((-Xb, y0, Z1), (Xb, y0, Z1), (Xb, Y0, z1), (-Xb, Y0, z1))
edge((Xb, y0, Z0), (-Xb, y0, Z0), (-Xb, Y0, z0), (Xb, Y0, z0))
OX, OY0, OY1 = 0.380, 0.325, 1.160
# (the frame round the way in)
body.face([(Xb, Y0, z0), (OX, Y0, z0), (OX, Y1, z0), (Xb, Y1, z0)], "alu", ALU)
body.face([(-OX, Y0, z0), (-Xb, Y0, z0), (-Xb, Y1, z0), (-OX, Y1, z0)], "alu", ALU)
body.face([(OX, OY1, z0), (-OX, OY1, z0), (-OX, Y1, z0), (OX, Y1, z0)], "alu", ALU)
body.face([(OX, Y0, z0), (-OX, Y0, z0), (-OX, OY0, z0), (OX, OY0, z0)], "alu", ALU)
Zi = 0.785
WHITE = (0.93, 0.945, 0.95)
body.face([(-OX, OY0, Zi), (OX, OY0, Zi), (OX, OY0, z0), (-OX, OY0, z0)], "floor", fit=True)
body.face([(OX, OY1, Zi), (-OX, OY1, Zi), (-OX, OY1, z0), (OX, OY1, z0)], "paint", (0.86, 0.87, 0.88))
body.face([(-OX, OY0, z0), (-OX, OY1, z0), (-OX, OY1, Zi), (-OX, OY0, Zi)], "paint", WHITE)
body.face([(OX, OY0, Zi), (OX, OY1, Zi), (OX, OY1, z0), (OX, OY0, z0)], "paint", WHITE)
body.face([(OX, OY0, Zi), (-OX, OY0, Zi), (-OX, OY1, Zi), (OX, OY1, Zi)], "paint", (0.88, 0.895, 0.90))
# (the supplier's mark in a round on either door)
for s in (-1, 1):
    ring, uvs = [], []
    for i in range(12):
        a = 2 * math.pi * i / 12
        c, t = math.cos(a), math.sin(a)
        if s > 0:
            continue
        ring.append((-HW - 0.0035, 0.468 + 0.085 * t, 1.115 + 0.085 * c))
        uvs.append(liv(SIDE_W + 72 + 58 * c, 197 + 58 * t))
    if s < 0:
        body.cap(ring, "white", (1, 1, 1), uvs=uvs)


# ---- a door: its panel (outside, inside, round its edge), the frame round its window, its handle. `p`: the piece it goes into
def door(p, s):
    g = 0.004
    zb, zf, yb = D0 + g, D1 - g, SEAM + g
    X_ = lambda y: s * (HW * (1 - 0.012 * max(0.0, (y - 0.42) / (BELT - 0.42)))) if y <= BELT else s * (HW - 0.005 - 0.019 * (y - BELT) / (ROOF0 - BELT))  # noqa: E731
    F = (lambda q, *a, **k: p.face(q, *a, **k)) if s < 0 else (lambda q, *a, **k: p.face(q[::-1], *a, **k))
    zs, ys = (zb, (zb + zf) / 2, zf), (yb, 0.455, BELT)
    for za, zc in zip(zs, zs[1:]):
        for ya, yc in zip(ys, ys[1:]):
            F([(X_(ya), ya, za), (X_(ya), ya, zc), (X_(yc), yc, zc), (X_(yc), yc, za)], "paint", CREAM)
    t = s * 0.034
    xi = lambda y: X_(y) - t  # noqa: E731
    F([(xi(yb), yb, zf), (xi(yb), yb, zb), (xi(BELT), BELT, zb), (xi(BELT), BELT, zf)], "dash", (1.35, 1.3, 1.2))
    F([(X_(yb), yb, zf), (X_(yb), yb, zb), (xi(yb), yb, zb), (xi(yb), yb, zf)], "dark")
    F([(X_(yb), yb, zb), (X_(BELT), BELT, zb), (xi(BELT), BELT, zb), (xi(yb), yb, zb)], "dark", (1.6, 1.6, 1.55))
    F([(X_(BELT), BELT, zf), (X_(yb), yb, zf), (xi(yb), yb, zf), (xi(BELT), BELT, zf)], "dark", (1.6, 1.6, 1.55))
    F([(X_(BELT), BELT, zb), (X_(BELT), BELT, zf), (xi(BELT), BELT, zf), (xi(BELT), BELT, zb)], "black", (1.2, 1.2, 1.2))
    # (its window's frame: up its back, along under the roof, down its front along the pillar)
    yt = ROOF0 - 0.006
    zft = zf - SLOPE * (yt - BELT)
    w = 0.028
    outer = [(zb, BELT), (zb, yt), (zft, yt), (zf, BELT)]
    inner = [(zb + w, BELT), (zb + w, yt - w), (zft - w * 0.95, yt - w), (zf - w * 1.05, BELT)]
    for (a, c, e, f) in zip(outer, outer[1:], inner[1:], inner):
        F([(X_(a[1]), a[1], a[0]), (X_(f[1]), f[1], f[0]), (X_(e[1]), e[1], e[0]), (X_(c[1]), c[1], c[0])], "black", (1.35, 1.35, 1.35))
        F([(xi(c[1]), c[1], c[0]), (xi(e[1]), e[1], e[0]), (xi(f[1]), f[1], f[0]), (xi(a[1]), a[1], a[0])], "black", (1.2, 1.2, 1.2))
        F([(X_(f[1]), f[1], f[0]), (xi(f[1]), f[1], f[0]), (xi(e[1]), e[1], e[0]), (X_(e[1]), e[1], e[0])], "black", (1.0, 1.0, 1.0))
        F([(xi(a[1]), a[1], a[0]), (X_(a[1]), a[1], a[0]), (X_(c[1]), c[1], c[0]), (xi(c[1]), c[1], c[0])], "black", (1.0, 1.0, 1.0))
    # (its handle)
    x0, x1 = min(X_(0.53), X_(0.53) + s * 0.012), max(X_(0.53), X_(0.53) + s * 0.012)
    p.box(x0, x1, 0.520, 0.540, zb + 0.022, zb + 0.092, "black", (1.4, 1.4, 1.4), skip="l" if s > 0 else "r")
    return inner, X_, xi


glass = Piece("TruckGlass", mat="glass")
_in, _X, _xi = door(body, -1)
glass.face([((_X(y) + _xi(y)) / 2, y, z) for z, y in (_in[0], _in[3], _in[2], _in[1])], "white")
body_o = body.done(sharp=34)
left = Piece("TruckDoorL", at=(HW - 0.017, SEAM, D1), ao=(0.10, 0.30, 0.62), seed_=6)
_in, _X, _xi = door(left, 1)
ring, uvs = [], []
for i in range(12):
    a = 2 * math.pi * i / 12
    c, t = math.cos(a), math.sin(a)
    ring.append((HW + 0.0035, 0.468 + 0.085 * t, 1.115 - 0.085 * c))
    uvs.append(liv(SIDE_W + 72 + 58 * c, 197 + 58 * t))
left.cap(ring, "white", (1, 1, 1), uvs=uvs)
left.done(sharp=34)
gd = Piece("TruckGlassDoor", at=(HW - 0.017, SEAM, D1), mat="glass")
gd.face([((_X(y) + _xi(y)) / 2, y, z) for z, y in (_in[3], _in[0], _in[1], _in[2])], "white")
gd.done()
# (the screen, leaning back between its pillars; the little pane behind each pillar)
sz = lambda y: 1.462 - SLOPE * (y - BELT) - 0.004  # noqa: E731
glass.face([(-0.372, 0.598, sz(0.598)), (0.372, 0.598, sz(0.598)), (0.356, ROOF0 - 0.002, sz(ROOF0)), (-0.356, ROOF0 - 0.002, sz(ROOF0))], "white")
for s in (-1, 1):
    zf_ = lambda y: D1 - SLOPE * (y - BELT) + 0.002  # noqa: E731
    q = [(s * 0.392, BELT, zf_(BELT)), (s * 0.392, BELT, 1.424), (s * 0.376, ROOF0 - 0.004, 1.424 - SLOPE * (ROOF0 - BELT)), (s * 0.376, ROOF0 - 0.004, zf_(ROOF0))]
    glass.face(q if s < 0 else q[::-1], "white")
# (the sky in it: two slanting streaks, a hair before it)
for x0, w_ in ((-0.20, 0.075), (-0.095, 0.03)):
    p_ = lambda x, y: (x, y, sz(y) + 0.003)  # noqa: E731
    glass.face([p_(x0, 0.62), p_(x0 + w_, 0.62), p_(x0 + w_ + 0.13, 0.925), p_(x0 + 0.13, 0.925)], "white", tint=(1.6, 1.4, 1.35))
glass.done()

# ---- the box's two rear leaves, shut: each its hinge's origin, its outside the supplier's, its rods and its handle
RY0, RY1, RT = 0.312, 1.174, 0.028
for s, nm in ((1, "L"), (-1, "R")):
    hx = s * 0.402
    r = Piece("TruckRear" + nm, at=(hx, RY0, BOX0 - 0.002), ao=(0.10, 0.30, 0.62), seed_=8 + s)
    xo, xi_ = hx, s * 0.0025
    zo, zi = BOX0 - 0.002 - RT, BOX0 - 0.002
    U = lambda x: liv(SIDE_W + 1 + (REAR_W - 2) * (0.402 - x) / 0.804, 0)[0]  # noqa: E731
    va, vb = 1 / A, (REAR_H - 1) / A
    q = [(xo, RY0, zo), (xi_, RY0, zo), (xi_, RY1, zo), (xo, RY1, zo)]
    c = [(U(xo), va), (U(xi_), va), (U(xi_), vb), (U(xo), vb)]
    r.face(q if s > 0 else q[::-1], uv=c if s > 0 else c[::-1])
    q = [(xi_, RY0, zi), (xo, RY0, zi), (xo, RY1, zi), (xi_, RY1, zi)]
    r.face(q if s > 0 else q[::-1], "paint", (0.93, 0.945, 0.95))
    for a, d in (((xo, RY0), (xo, RY1)), ((xo, RY1), (xi_, RY1)), ((xi_, RY1), (xi_, RY0)), ((xi_, RY0), (xo, RY0))):
        q = [(a[0], a[1], zi), (a[0], a[1], zo), (d[0], d[1], zo), (d[0], d[1], zi)]
        r.face(q if s < 0 else q[::-1], "alu", ALU)
    for x in (s * 0.048, s * 0.330):
        r.rod((x, RY0 - 0.004, zo - 0.012), (x, RY1 + 0.004, zo - 0.012), 0.0085, 5, "alu", ALU)
    r.box(min(s * 0.048, s * 0.140), max(s * 0.048, s * 0.140), 0.60, 0.625, zo - 0.026, zo - 0.010, "dark")
    r.done()

# ---- the cooling unit over the cab, against the box's front
c_ = Piece("TruckCooler", at=(0, 1.03, BOX1), seed_=9)
c_.box(-0.25, 0.25, 1.030, 1.190, BOX1 + 0.002, BOX1 + 0.145, "paint", (0.97, 0.97, 0.97), bev=0.022, skip="b")
for x in (-0.115, 0.115):
    c_.face([(x - 0.066, 1.045, BOX1 + 0.1465), (x + 0.066, 1.045, BOX1 + 0.1465), (x + 0.066, 1.177, BOX1 + 0.1465), (x - 0.066, 1.177, BOX1 + 0.1465)], "fan", fit=True)
c_.done()

# ---- the wheels: a tyre round a steel disc, its inside plain
for nm, x, z in (("FL", 0.355, FAX), ("FR", -0.355, FAX), ("RL", 0.355, 0.0), ("RR", -0.355, 0.0)):
    s = 1 if x > 0 else -1
    w = Piece("TruckWheel" + nm, at=(x, WR, z), seed_=11)
    h = WT / 2
    prof = [(WR - 0.012, -s * h), (WR, -s * (h - 0.012)), (WR, s * (h - 0.014)), (WR - 0.013, s * h), (0.093, s * h), (0.086, s * (h - 0.016))]
    w.turned(prof, 16, "rubber", (x, WR, z), axis="x", flip=s < 0, v=[0.0, 0.06, 0.44, 0.52, 0.94, 0.98])
    w.disc(0.086, s * (h - 0.016), 16, "wheel", (x, WR, z), axis="x", flip=s < 0)
    w.disc(WR - 0.012, -s * h, 16, "black", (x, WR, z), axis="x", flip=s > 0)
    w.done(sharp=50)

# ---- its lamps lit, each just before its lens
lp_ = Piece("LampHead", at=(0, 0.432, 1.528))
for s in (-1, 1):
    lp_.disc(0.050, 0.0305, 12, "white", (s * 0.295, 0.432, 1.497), axis="z", tint=(1.0, 0.965, 0.80))
lp_.done()
lp_ = Piece("LampBrake", at=(0, 0.247, -0.454))
for s in (-1, 1):
    x0, x1 = s * 0.342, s * 0.299
    q = [(x0, 0.226, -0.4545), (x1, 0.226, -0.4545), (x1, 0.268, -0.4545), (x0, 0.268, -0.4545)]
    lp_.face(q if s > 0 else q[::-1], "white", (1.0, 0.20, 0.13))
lp_.done()
for s, nm in ((1, "L"), (-1, "R")):
    lp_ = Piece("LampBlink" + nm, at=(s * 0.34, 0.22, 0.55))
    q = [(s * 0.390, 0.225, -0.4545), (s * 0.348, 0.225, -0.4545), (s * 0.348, 0.269, -0.4545), (s * 0.390, 0.269, -0.4545)]
    lp_.face(q if s > 0 else q[::-1], "white", (1.0, 0.66, 0.12))
    x0, x1 = min(s * 0.305, s * 0.380), max(s * 0.305, s * 0.380)
    lp_.face([(x0, 0.204, 1.5575), (x1, 0.204, 1.5575), (x1, 0.234, 1.5575), (x0, 0.234, 1.5575)], "white", (1.0, 0.66, 0.12))
    lp_.done()


# =====================================================================
# what it brings
# =====================================================================
def fbox(p, x, y0_, y1_, z, cs, ct, tint=(1, 1, 1), foot=True, taper=0.0, bev=0.006):
    """a box `x` by `z` (half sizes) with its pictures: cs its four sides', ct its top's; drawn in `taper` at its foot, its top edges cut"""
    xa, za = x - taper, z - taper
    F = lambda pts, cell: p.face(pts, cell, tint, fit=True)  # noqa: E731
    yt = y1_ - bev
    F([(-xa, y0_, za), (xa, y0_, za), (x, yt, z), (-x, yt, z)], cs)
    F([(xa, y0_, -za), (-xa, y0_, -za), (-x, yt, -z), (x, yt, -z)], cs)
    F([(xa, y0_, za), (xa, y0_, -za), (x, yt, -z), (x, yt, z)], cs)
    F([(-xa, y0_, -za), (-xa, y0_, za), (-x, yt, z), (-x, yt, -z)], cs)
    xb, zb_ = x - bev, z - bev
    F([(-xb, y1_, zb_), (xb, y1_, zb_), (xb, y1_, -zb_), (-xb, y1_, -zb_)], ct)
    cx, cy, cw, ch = CELLS[ct]
    e = [((cx + 3) / A, (cy + 3) / A), ((cx + cw - 3) / A, (cy + 3) / A)]
    for q in ([(-x, yt, z), (x, yt, z), (xb, y1_, zb_), (-xb, y1_, zb_)], [(x, yt, -z), (-x, yt, -z), (-xb, y1_, -zb_), (xb, y1_, -zb_)],
              [(x, yt, z), (x, yt, -z), (xb, y1_, -zb_), (xb, y1_, zb_)], [(-x, yt, -z), (-x, yt, z), (-xb, y1_, zb_), (-xb, y1_, -zb_)]):
        p.face(q, ct, tint, uv=[e[0], e[1], e[1], e[0]])
    if foot:
        F([(-xa, y0_, -za), (xa, y0_, -za), (xa, y0_, za), (-xa, y0_, za)], "dark" if foot == "dark" else ct)


p = Piece("BoxFoam", ao=(0, 0.06, 0.86), seed_=21)
fbox(p, 0.152, 0.0, 0.112, 0.103, "foamS", "foamT", taper=0.008)
fbox(p, 0.160, 0.110, 0.148, 0.110, "foamS", "foamT", bev=0.010)
p.done(sharp=30)
p = Piece("BoxCarton", ao=(0, 0.06, 0.86), seed_=22)
fbox(p, 0.150, 0.0, 0.180, 0.110, "cartS", "cartT", bev=0.005)
p.done(sharp=30)
p = Piece("BoxCoal", ao=(0, 0.06, 0.86), seed_=23)
fbox(p, 0.150, 0.0, 0.158, 0.105, "coalS", "coalT", bev=0.005)
p.done(sharp=30)
p = Piece("BoxCrate", ao=(0, 0.06, 0.86), seed_=24)
fbox(p, 0.150, 0.0, 0.165, 0.110, "crateS", "crateT", bev=0.006)
for i in range(6):
    x, z = (i % 3 - 1) * 0.0915, (i // 3 - 0.5) * 0.098
    BROWN, CAPC = (0.42, 0.24, 0.10), (0.86, 0.80, 0.66)
    p.turned([(0.026, 0.1652), (0.0145, 0.186), (0.0135, 0.212)], 7, "white", (x, 0, z), axis="y", tints=[BROWN, BROWN, BROWN])
    p.turned([(0.0165, 0.212), (0.0150, 0.224)], 7, "white", (x, 0, z), axis="y", tints=[CAPC, CAPC])
    p.disc(0.0150, 0.224, 7, "white", (x, 0, z), axis="y", tint=CAPC)
p.done(sharp=40)
p = Piece("BoxJug", ao=(0, 0.06, 0.86), seed_=25)
B1, B2, B3 = (0.42, 0.66, 0.84), (0.55, 0.76, 0.90), (0.25, 0.45, 0.68)
pr = [(0.082, 0.0), (0.094, 0.012), (0.094, 0.085), (0.088, 0.095), (0.094, 0.105), (0.094, 0.185), (0.070, 0.222), (0.030, 0.240), (0.030, 0.262)]
p.turned(pr, 14, "jug", (0, 0, 0), axis="y", tints=[B3, B1, B2, B1, B2, B2, B1, B1, B1])
p.turned([(0.034, 0.258), (0.034, 0.280)], 10, "white", (0, 0, 0), axis="y", tints=[(0.95, 0.95, 0.95)] * 2)
p.disc(0.034, 0.280, 10, "white", (0, 0, 0), axis="y", tint=(0.95, 0.95, 0.95))
p.disc(0.082, 0.0, 14, "white", (0, 0, 0), axis="y", flip=True, tint=B3)
p.done(sharp=40)

root = bpy.data.objects.new("KeiTruckRoot", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
count = {o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in parts}
print("KEITRUCK_TRIS", sum(v for k, v in count.items() if not k.startswith("Box")), count)


def preview():
    """pictures of it as made, from a few places (PREVIEW: a folder)"""
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in [e.identifier for e in type(sc.render).bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE_NEXT"
    sc.render.resolution_x, sc.render.resolution_y = 900, 620
    sc.view_settings.view_transform = "Standard"
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    bpy.context.collection.objects.link(cam)
    cam.data.lens = 48
    sc.camera = cam
    for rot, e in (((0.75, 0.25, 0.6), 3.2), ((1.0, -0.4, 3.6), 1.4)):
        sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
        sun.data.energy = e
        sun.rotation_euler = rot
        bpy.context.collection.objects.link(sun)
    w = bpy.data.worlds.new("W")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.64, 0.66, 1)
    sc.world = w
    by = {o.name: o for o in parts}
    for i, k in enumerate(("BoxFoam", "BoxCarton", "BoxCrate", "BoxCoal", "BoxJug")):
        by[k].location = P((-0.75 + 0.36 * i, 0, 2.15))
    by["TruckGlass"].hide_render = by["TruckGlassDoor"].hide_render = True
    shots = (("front", (2.6, 1.5, 3.6), (0, 0.5, 0.7)), ("rear", (-2.4, 1.6, -2.4), (0, 0.55, 0.3)), ("left", (3.6, 1.2, 0.6), (0, 0.55, 0.6)), ("open", (1.6, 1.7, -2.9), (0, 0.55, 0.2)),
             ("boxes", (0.1, 1.3, 3.9), (0, 0.1, 2.1)))
    for nm, at, to in shots:
        if nm == "open":
            by["TruckRearL"].rotation_euler = (0, 0, math.radians(-200))
            by["TruckRearR"].rotation_euler = (0, 0, math.radians(200))
            by["TruckDoorL"].rotation_euler = (0, 0, math.radians(58))
        cam.location = P(at)
        cam.rotation_mode = "QUATERNION"
        cam.rotation_quaternion = (P(to) - cam.location).to_track_quat("-Z", "Y")
        sc.render.filepath = os.path.join(PREVIEW, f"truck-{nm}.png")
        bpy.ops.render.render(write_still=True)


if PREVIEW:
    preview()
else:
    export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "keiTruck.glb"), os.path.join(PROJECT, "blender", "keitruck.blend"))
print("KEITRUCK_DONE")
