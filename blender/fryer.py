"""The work counter's gas fryer (fryer.glb; item 469, the owner's, 2026-11-21: 「料理台在增加油炸台，可以炸薯條、天婦羅」; made anew for item 1971, the
owner's 「油炸台模型看起來太陽春簡陋，請重新做過。」: it was a box with a hole in it and a cage of square bars). A small shop's drop-in gas fryer (業務用ガス
フライヤー): a folded stainless deck let into the counter, a deep tank with the oil in it and the burner's tubes across under the oil, a sloping panel before
it (the thermostat's knob with its scale, the oil's thermometer, a window on the burner, two lamps, the oil's drain cock), the flue standing up behind it with a
bar across it where two wire baskets hang by their hooks to drain, a gas tap and its hose behind, and at its right a tray under a rack for what's fried to
drain on, the skimmer lying on it. (Its stainless the soup pot's ring's and the pan stove's: gasfit, gaspic.)

Nodes (each its own, for the game to work):
- "FryDeck", "FryTank", "FryShell", "FryTubes", "FryFlue", "FryHang", "FryPanel", "FryKnob", "FryDial", "FryDrain", "FryLever", "FryTap…": still.
- "FryerOil": the oil's face in the tank, 4 cm under its lip: the game colours it by how much it's fried, shimmers it, bubbles it.
- "FryerNeedle": the thermometer's needle, its pivot at its origin, turned about its own z by the game (as made: straight up).
- "FryerGlow": the burner's window and the red lamp (lit while the burner's lit); "FryerReady": the green lamp (the oil hot).
- "FryerBasketL", "FryerBasketR": the two baskets, each its floor's middle at its origin, hung on the bar, its handle out to the front: in each its frame and handle
  ("FryBasketL", with a line round it in the game) and its ribs and net ("FryRibsL", without).
- "FryerLid": the stainless cover over the tank for the night (item 1989), its foot's middle at its origin, its handle up; as made: by day, stood up behind the draining rack.
- "FryerRack": the draining tray (天ぷらバット) at the fryer's right and the skimmer's (かす揚げ) hoop and handle; "FryRackWire": the rack over it and the skimmer's net.
Materials: "FryMetal" (stainless, brass) and "FryIron" (what's not metal), one picture between them; "FryMesh" the wire net (its picture cut out); "FryGlow"; "FryOil".

The frame: metres; y up, 0 the counter's top; x across (the rack at +x); z toward the cook in front (the baskets' handles at +z).
Low-poly (docs/MODELING.md): rounds 8 to 16 sides, ends laddered; the net a picture, its frame wire.

Run:
    blender -b --factory-startup --python blender/fryer.py -- <project path> [preview.png] [out.glb]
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
from common import _seg_dist  # noqa: E402
from atlas_kit import Atlas  # noqa: E402
import gasfit  # noqa: E402
import gaspic  # noqa: E402
from gasfit import P, rounded, rounded_rect, tube, turned, hexnut, lever  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 and argv[1] != "-" else None
OUT = argv[2] if len(argv) > 2 else os.path.join(PROJECT, "public", "models", "fryer.glb")
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- the measures (let into the counter since item 513, the owner's 「瓦斯爐與油炸的爐是鑲嵌在料理臺的」: down the hole blender/warmer.py's FRYER_HOLE cuts for it,
# 0.304 by 0.364 of these; the deck's rim over the hole's edge, 1 cm over the counter)
CX = 0.0143                                  # (the deck's middle, a little right of the hole's: the pan stove's rim is on its left)
DW, DD, DZ = 0.34, 0.40, 0.008               # (the deck: across, deep, its middle)
WZ = -0.0065                                 # (the tank's middle)
LIP = 0.0105                                 # (the deck's height at its rim and round the tank)
OIL_Y = -0.029
# (item 1989, the owner's 「而且都沒人在，食材就這樣裸露。」: the oil stood open all night) the lid: across, deep, high; its foot over the deck as it lies on the tank's lip (its top 0.7 mm over the
# lip's, its skirt a millimetre off the deck); its rings (height, across, deep, corner), and how far out from its middle each comes laid out flat in its picture
LW, LD, LH, LID_Y = 0.291, 0.256, 0.0125, 0.0078
LID_RINGS = ((0.0, LW, LD, 0.011), (0.0095, LW, LD, 0.011), (LH, LW - 0.009, LD - 0.009, 0.009))
LID_FLAT = (0.0149, 0.0054, 0.0)
LID_K = 0.827                                 # (how large it's painted, in the deck's picture where the tank's hole is: nothing of the deck's seen there)
LID_GRIP = (0.047, 0.054, 0.0385)             # (its handle: half as wide along its top, at its feet; how high)
parts = []

# ---------------------------------------------------------------------------------------------------- its picture
PW, PH = 0.314, 0.06                         # (the panel's face, across and up its slope)
# (what's on it kept clear of the baskets' handles, over it at -0.066 and 0.066)
KNOB, DIAL, WINDOW, LAMPS, DRAIN = (-0.119, -0.001), (-0.0355, 0.0), (0.0045, 0.0), (0.0445, 0.0125), (0.098, -0.005)
SET_AT = math.radians(45)                    # (the knob's mark at 175 degrees: a quarter-turn's half past the top)

STROKES = {
    "0": [[(0.5, 1), (0.85, 0.93), (1, 0.7), (1, 0.3), (0.85, 0.07), (0.5, 0), (0.15, 0.07), (0, 0.3), (0, 0.7), (0.15, 0.93), (0.5, 1)]],
    "1": [[(0.15, 0.8), (0.55, 1), (0.55, 0)]],
    "2": [[(0.02, 0.76), (0.2, 0.97), (0.55, 1), (0.9, 0.9), (0.95, 0.66), (0.75, 0.42), (0, 0), (1, 0)]],
    "4": [[(0.76, 0), (0.76, 1), (0, 0.3), (1, 0.3)]],
    "6": [[(0.86, 0.95), (0.4, 0.86), (0.08, 0.5), (0.02, 0.25), (0.2, 0.03), (0.55, 0), (0.9, 0.08), (1, 0.32), (0.86, 0.55), (0.5, 0.6), (0.12, 0.48)]],
    "8": [[(0.5, 1), (0.88, 0.9), (0.88, 0.62), (0.5, 0.53), (0.12, 0.62), (0.12, 0.9), (0.5, 1)], [(0.5, 0.53), (0.95, 0.42), (1, 0.15), (0.7, 0), (0.3, 0), (0, 0.15), (0.05, 0.42), (0.5, 0.53)]],
    "C": [[(1, 0.8), (0.75, 0.98), (0.4, 0.98), (0.08, 0.75), (0, 0.45), (0.12, 0.12), (0.45, 0), (0.8, 0.03), (1, 0.2)]],
}


def write(x, y, text, at, high, wide=0.62, gap=0.3, bold=0.13):
    """`text` in strokes about `at`, `high` tall, on a picture whose points are at `x`, `y`: how much of each is ink"""
    w, step = high * wide, high * (wide + gap)
    ink, x0 = np.zeros_like(x), at[0] - (step * (len(text) - 1) + w) / 2
    for i, ch in enumerate(text):
        for line in STROKES[ch]:
            q = [(x0 + i * step + a * w, at[1] + (b - 0.5) * high) for a, b in line]
            for (ax, ay), (bx, by) in zip(q, q[1:]):
                ink = np.maximum(ink, smooth(high * (bold + 0.07), high * (bold - 0.05), _seg_dist(x, y, ax, ay, bx, by)))
    return ink


def disc(x, y, at, r, soft=0.0004):
    return smooth(r + soft, r - soft, np.hypot(x - at[0], y - at[1]))


def tongue(x, y, at, s):
    """a flame's mark, `s` high, its foot at `at`"""
    ex, ey = (x - at[0]) / s, (y - at[1]) / s
    half = 0.36 * np.sqrt(np.clip(1 - np.clip(ey, 0, 1), 0, 1)) * np.sqrt(np.clip(ey * 3 + 0.25, 0, 1))
    return smooth(0.08, -0.02, np.abs(ex) - half) * (ey > -0.05) * (ey < 1)


def drop(x, y, at, s):
    """a drop's mark, `s` high, about `at`"""
    ex, ey = (x - at[0]) / s, (y - at[1]) / s + 0.5
    half = np.where(ey < 0.36, np.sqrt(np.clip(0.36 ** 2 - (ey - 0.36) ** 2, 0, 1)), 0.36 * np.clip((1 - ey) / 0.64, 0, 1) ** 0.85)
    return smooth(0.06, -0.02, np.abs(ex) - half) * (ey > 0) * (ey < 1)


def p_panel(w, h):
    """the panel's face: brushed along it; round the knob its scale, 120 to 200, the set mark red; a flame by the red lamp, a tick by the green; the drain cock's
    drop and its arrow; a line round the whole"""
    pw, ph = 1024, 192
    xx, yy = np.meshgrid(((np.arange(pw) + 0.5) / pw - 0.5) * PW, ((np.arange(ph) + 0.5) / ph - 0.5) * PH)
    col = gaspic.brushed(pw, (0.8, 0.81, 0.82), lines=90)[:ph]
    dark = np.zeros_like(xx)
    dx, dy = xx - KNOB[0], yy - KNOB[1]
    r, a = np.hypot(dx, dy), np.degrees(np.arctan2(dx, dy))       # (0 straight up, clockwise)
    for t in range(120, 201, 10):
        at = math.radians((t - 160) * 3.0)
        big = t % 20 == 0
        p0, p1 = 0.0206, 0.0236 if big else 0.0224
        dark = np.maximum(dark, smooth(0.0007, 0.0003, _seg_dist(dx, dy, p0 * math.sin(at), p0 * math.cos(at), p1 * math.sin(at), p1 * math.cos(at))))
        if big:
            dark = np.maximum(dark, write(dx, dy, str(t), (0.0282 * math.sin(at) * (1.12 if t in (140, 180) else 1.06), 0.0266 * math.cos(at)), 0.0036))
    dark = np.maximum(dark, disc(dx, dy, (0.0, -0.0232), 0.0013))
    dark = np.maximum(dark, tongue(xx, yy, (LAMPS[0] - 0.0125, LAMPS[1] - 0.0045), 0.0095))
    tx, ty = LAMPS[0] - 0.0125, -LAMPS[1]
    dark = np.maximum(dark, smooth(0.0011, 0.0005, np.minimum(_seg_dist(xx, yy, tx - 0.0038, ty + 0.0002, tx - 0.0008, ty - 0.003), _seg_dist(xx, yy, tx - 0.0008, ty - 0.003, tx + 0.0042, ty + 0.0036))))
    dark = np.maximum(dark, drop(xx, yy, (DRAIN[0] + 0.0275, 0.0155), 0.0115))
    for q in (((0.041, 0.0215), (0.041, 0.0095)), ((0.041, 0.0095), (0.037, 0.0135)), ((0.041, 0.0095), (0.045, 0.0135))):
        dark = np.maximum(dark, smooth(0.0011, 0.0005, _seg_dist(xx, yy, DRAIN[0] + q[0][0], q[0][1], DRAIN[0] + q[1][0], q[1][1])))
    col = mix(col, (0.13, 0.13, 0.15), np.clip(dark, 0, 1))
    at = SET_AT
    red = smooth(0.0011, 0.0006, _seg_dist(dx, dy, 0.0204 * math.sin(at), 0.0204 * math.cos(at), 0.0242 * math.sin(at), 0.0242 * math.cos(at)))
    col = mix(col, (0.8, 0.12, 0.07), red)
    e = np.minimum(PW / 2 - np.abs(xx), PH / 2 - np.abs(yy))
    col = mix(col, (0.42, 0.43, 0.46), smooth(0.0006, 0.0002, np.abs(e - 0.0032)) * 0.8)
    return mix(col, (0.95, 0.96, 0.97), smooth(0.0016, 0.0, e) * 0.5)


def p_deck(w, h):
    """the deck from above: brushed across it, its fold lit, the trough along the fold darker; a straw stain round the tank, a few drops of oil dried on it"""
    u, v = grid01(w)
    col = gaspic.brushed(w)
    x, z = CX + (u - 0.5) * DW, DZ + (0.5 - v) * DD
    # (how far out from the tank's edge)
    ex, ez = np.abs(x - CX) - 0.137, np.abs(z - WZ) - 0.1195
    out = np.hypot(np.maximum(ex, 0), np.maximum(ez, 0)) + np.minimum(np.maximum(ex, ez), 0) + (fbm(w, 6, 6, 3) - 0.5) * 0.008
    col = mix(col, (0.72, 0.62, 0.44), smooth(0.016, 0.0, out) * 0.24)
    rr = np.random.default_rng(1971)
    spots = np.zeros_like(u)
    for _ in range(26):
        a, b, r = rr.random() * 2 * math.pi, rr.random(), 0.0009 + 0.0022 * rr.random() ** 2
        px, pz = CX + math.cos(a) * (0.142 + 0.02 * b), WZ + math.sin(a) * (0.128 + 0.05 * b)
        spots = np.maximum(spots, smooth(r * 1.25, r * 0.8, np.hypot(x - px, z - pz)))
    col = mix(col, (0.72, 0.52, 0.24), spots * 0.45)
    e = np.minimum(np.minimum(u * DW, (1 - u) * DW), np.minimum(v * DD, (1 - v) * DD))
    col = mix(col, (0.95, 0.955, 0.96), np.exp(-((e - 0.0055) / 0.0024) ** 2) * 0.7)
    col = mix(col, (0.45, 0.46, 0.48), np.exp(-((e - 0.0125) / 0.003) ** 2) * 0.55)
    lid, on = p_lid(w, (x - CX) / LID_K, (z - WZ) / LID_K)
    return np.where(on[..., None], lid, col)


def p_lid(w, x, z):
    """the lid's picture and where it is, `x`, `z` from its middle: brushed along it; a panel pressed up in it, its edge lit behind and dark before; its fold lit; its skirt laid out flat round it,
    darker to its foot; the handle's two tabs with their welds; the marks a cloth leaves"""
    hx, hz = LID_RINGS[2][1] / 2, LID_RINGS[2][2] / 2
    out = LID_FLAT[0]
    col = gaspic.brushed(w, (0.83, 0.838, 0.852), lines=150, k=0.15, sheen=0.24)
    # (how far in from the fold)
    e = np.minimum(hx - np.abs(x), hz - np.abs(z))
    arc = np.hypot(x + 0.05, z - 0.3)
    col = col * (1 + 0.035 * np.sin(arc * 520) * smooth(0.45, 0.75, fbm(w, 4, 4, 3)))[..., None]
    # (the pressed panel: a step a centimetre and a half in, its corners round)
    px, pz, r = hx - 0.0185, hz - 0.0185, 0.012
    qx, qz = np.abs(x) - (px - r), np.abs(z) - (pz - r)
    d = np.hypot(np.maximum(qx, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, qz), 0) - r
    back = np.clip(0.5 - 0.5 * (z / hz + 0.35 * x / hx), 0, 1)
    step = np.exp(-((d + 0.0002) / 0.0017) ** 2)
    col = mix(col, (0.97, 0.975, 0.98), step * back * 0.85)
    col = mix(col, (0.42, 0.43, 0.45), step * (1 - back) * 0.7)
    col = mix(col, (0.6, 0.61, 0.63), np.exp(-((d - 0.004) / 0.003) ** 2) * 0.22)
    # (the handle's tabs: the shade round them, their edge, a weld in each corner)
    for s in (-1, 1):
        tx, tz = np.abs(x - s * (LID_GRIP[1] + 0.004)) - 0.0105, np.abs(z) - 0.0098
        tab = np.maximum(tx, tz)
        col = mix(col, (0.4, 0.41, 0.43), smooth(0.007, 0.0, tab) * 0.42)
        col = mix(col, (0.8, 0.808, 0.82), smooth(0.0007, 0.0, tab))
        col = mix(col, (0.96, 0.965, 0.97), smooth(0.0016, 0.0004, np.abs(tab + 0.0012)) * 0.5)
        for a, b in ((-0.0062, -0.0058), (-0.0062, 0.0058), (0.0062, -0.0058), (0.0062, 0.0058)):
            g = np.hypot(x - s * (LID_GRIP[1] + 0.004) - a, z - b)
            col = mix(col, (0.5, 0.5, 0.52), smooth(0.0021, 0.0014, g) * 0.75)
            col = mix(col, (0.9, 0.9, 0.91), smooth(0.0011, 0.0004, g) * 0.6)
    # (the fold, then the skirt down to its foot)
    col = mix(col, (0.97, 0.975, 0.98), smooth(0.0012, -0.0012, e) * smooth(-0.0072, -0.0046, e) * 0.9)
    skirt = smooth(-0.0048, -0.0062, e)
    col = mix(col, (0.6, 0.608, 0.625), skirt * 0.6)
    col = mix(col, (0.36, 0.365, 0.38), skirt * smooth(-0.0095, -0.0149, e) * 0.6)
    return col, e > -out - 0.0012


def p_flue(w, h):
    """the flue: its front from its foot up (the lower four fifths), brushed, browned a little where the baskets drip against it; the fold; along its top the flue's
    slots, dark, their edges lit, burnt straw round them"""
    pw, ph = 384, 192
    uu, vv = np.meshgrid((np.arange(pw) + 0.5) / pw, (np.arange(ph) + 0.5) / ph)
    col = gaspic.brushed(pw, lines=70)[:ph]
    col = mix(col, (0.7, 0.58, 0.4), smooth(0.35, 0.0, vv) * (0.25 + 0.2 * fbm(pw, 8, 3, 3)[:ph]))
    top = (vv - 0.8) / 0.2
    col = mix(col, (0.68, 0.56, 0.4), smooth(0.0, 0.3, top) * 0.4)
    k = uu * 13.0
    f = (k % 1.0) - 0.5
    here = (k > 1) & (k < 12) & (top > 0)
    half, tall = 0.27, np.abs(top - 0.52)
    slot = smooth(0.03, -0.03, np.maximum(np.abs(f) - half, (tall - 0.27) * 1.6)) * here
    edge = smooth(0.09, 0.02, np.maximum(np.abs(f) - half, (tall - 0.27) * 1.6)) * here
    col = mix(col, (0.93, 0.92, 0.9), edge * 0.55)
    col = mix(col, (0.05, 0.045, 0.045), slot)
    return mix(col, (0.95, 0.955, 0.96), np.exp(-((vv - 0.765) / 0.02) ** 2) * 0.55)


def p_tank(w, h):
    """the tank's walls round it (u) and from its floor up to its lip (v): bright over the oil with a little of it run down, a brown line where the oil's face stands,
    dark amber under it"""
    u, v = grid01(w)
    y = -0.125 + v * 0.1335
    col = gaspic.brushed(w, (0.64, 0.645, 0.655), lines=60)
    n = fbm(w, 26, 3, 3)
    run = smooth(0.0, 1.0, (OIL_Y + 0.006 + 0.026 * n ** 2 - y) / 0.006)
    col = mix(col, (0.6, 0.43, 0.2), np.clip(run, 0, 1) * 0.55)
    col = mix(col, (0.4, 0.24, 0.09), smooth(0.002, -0.002, y - OIL_Y - 0.0015) * 0.75)
    col = mix(col, (0.2, 0.11, 0.05), np.exp(-((y - OIL_Y - 0.001) / 0.0022) ** 2) * 0.7)
    return mix(col, (0.16, 0.09, 0.04), smooth(-0.05, -0.125, y) * 0.7)


def p_tray(w, h):
    """the draining tray from above: brushed, its fold lit, its floor with a little oil lying in it and a few crumbs of batter"""
    u, v = grid01(w)
    col = gaspic.brushed(w, (0.76, 0.765, 0.775))
    x, z = (u - 0.5) * 0.196, (0.5 - v) * 0.28
    e = np.minimum(0.098 - np.abs(x), 0.14 - np.abs(z))
    col = mix(col, (0.5, 0.51, 0.53), smooth(0.009, 0.02, e) * 0.55)
    # (a thin film of it down the tray's front end, where it runs to: a few beads elsewhere)
    film = smooth(0.62, 0.7, fbm(w, 9, 9, 3)) * smooth(0.02, 0.034, e) * smooth(-0.02, 0.09, z)
    col = mix(col, (0.7, 0.58, 0.36), film * 0.28)
    rr = np.random.default_rng(513)
    for _ in range(18):
        cx, cz, r = (rr.random() - 0.5) * 0.14, (rr.random() - 0.5) * 0.22, 0.0007 + 0.0011 * rr.random() ** 2
        col = mix(col, (0.8, 0.62, 0.32), smooth(r * 1.4, r * 0.7, np.hypot(x - cx, z - cz)) * 0.75)
    return mix(col, (0.95, 0.955, 0.96), np.exp(-((e - 0.0035) / 0.002) ** 2) * 0.7)


def p_dial(w, h):
    """the oil's thermometer: enamel, its scale 0 to 240 round two thirds of it, the frying heats' band green, too hot red"""
    u, v = grid01(w)
    x, y = (u - 0.5) * 2, (v - 0.5) * 2
    r, a = np.hypot(x, y), np.degrees(np.arctan2(x, y))
    col = np.ones((w, w, 3), np.float32) * np.array((0.95, 0.94, 0.9), np.float32)
    col = mix(col, (0.7, 0.69, 0.66), smooth(0.86, 1.0, r) * 0.7)
    band = smooth(0.03, 0.0, np.abs(r - 0.72) - 0.05)
    col = mix(col, (0.2, 0.55, 0.27), band * (a > 40) * (a < 65))
    col = mix(col, (0.8, 0.16, 0.1), band * (a >= 65) * (a < 120.5))
    dark = np.zeros_like(u)
    for t in range(0, 241, 20):
        at = math.radians(t - 120)
        p0 = 0.62 if t % 40 == 0 else 0.7
        dark = np.maximum(dark, smooth(0.032, 0.012, _seg_dist(x, y, p0 * math.sin(at), p0 * math.cos(at), 0.8 * math.sin(at), 0.8 * math.cos(at))))
    ring = smooth(0.03, 0.01, np.abs(np.hypot(x + 0.13, y + 0.4) - 0.055))
    dark = np.maximum(dark, np.maximum(ring, write(x, y, "C", (0.08, -0.5), 0.24, wide=0.8, bold=0.12)))
    return mix(col, (0.12, 0.12, 0.13), np.clip(dark, 0, 1))


def p_window(w, h):
    """the burner's window: through heat glass, the burner's bar and a row of blue flames on it, a little orange at their feet; dark over them"""
    u, v = grid01(w)
    col = np.ones((w, w, 3), np.float32) * np.array((0.05, 0.045, 0.06), np.float32)
    col = mix(col, (0.12, 0.2, 0.5), np.exp(-((v - 0.42) / 0.24) ** 2) * 0.8)
    rgb, a = gaspic.flames(w, w, tongues=5, rng=71)
    k = np.clip(((np.arange(w) / w - 0.24) / 0.5 * w).astype(int), 0, w - 1)
    on = ((np.arange(w) / w > 0.24) & (np.arange(w) / w < 0.74))[:, None]
    lit = (a[k] * on)[..., None]
    col = col * (1 - lit) + rgb[k] * lit
    col = mix(col, (0.95, 0.45, 0.14), np.exp(-((v - 0.24) / 0.05) ** 2) * 0.65)
    col = mix(col, (0.16, 0.12, 0.1), smooth(0.23, 0.18, v))
    return mix(col, (0.02, 0.02, 0.025), smooth(0.38, 0.5, np.hypot(u - 0.5, v - 0.5)) * 0.8)


def plain(rgb, k=0.07):
    return lambda w, h: np.ones((w, w, 3), np.float32) * np.array(rgb, np.float32) * (1 - k / 2 + k * fbm(w, 8, 8, 2))[..., None]


def p_wire(w, h):
    """a basket's wire along it (u), round it (v): bright along the top of it"""
    u, v = grid01(w)
    return np.array((0.8, 0.805, 0.81), np.float32)[None, None, :] * (0.74 + 0.3 * np.sin(v * math.pi) + 0.06 * (fbm(w, 12, 4, 2) - 0.5))[..., None]


def p_grip(w, h):
    """a basket's grip along it (u): black, fine rings round it where the fingers go, a red band at its end"""
    u, v = grid01(w)
    col = np.ones((w, w, 3), np.float32) * np.array((0.105, 0.1, 0.1), np.float32)
    ring = smooth(0.25, 0.05, np.abs(((u * 16) % 1.0) - 0.5)) * (u > 0.2) * (u < 0.8)
    col = mix(col, (0.24, 0.235, 0.23), ring * 0.7)
    return mix(col, (0.72, 0.13, 0.09), smooth(0.03, 0.01, np.abs(u - 0.9) - 0.02))


PIC = Atlas("FryerPic", (1024, 512), unit=64)
for key, w_, h_, paint in (("panel", 16, 3, p_panel), ("deck", 5, 5, p_deck), ("flue", 6, 3, p_flue), ("tray", 3, 3, p_tray), ("tank", 4, 2, p_tank), ("dial", 2, 2, p_dial),
                           ("window", 2, 2, p_window), ("hose", 1, 2, gaspic.p_hose), ("iron", 1, 1, gaspic.p_iron), ("brass", 1, 1, gaspic.p_brass), ("red", 1, 1, gaspic.p_red),
                           ("knob", 1, 1, gaspic.p_knob), ("yellow", 1, 1, plain((0.95, 0.74, 0.12))), ("wire", 1, 1, p_wire), ("grip", 1, 1, p_grip),
                           ("steel", 1, 1, lambda w, h: gaspic.brushed(w, (0.78, 0.785, 0.795), lines=20)), ("lamp", 1, 1, plain((1.0, 0.3, 0.12), 0.0)), ("green", 1, 1, plain((0.32, 0.95, 0.42), 0.0))):
    PIC.put(key, w_, h_, paint)
pic = image("fryerpic", PIC.px)


def net(n=128, cells=4):
    """the net's picture, `cells` wires each way to a tile: woven, each wire round in the light, over and under by turns; clear between"""
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    x, y = (xx + 0.5) / n * cells, (yy + 0.5) / n * cells
    half = 0.135
    dx, dy = np.abs((x % 1.0) - 0.5), np.abs((y % 1.0) - 0.5)
    ax, ay = smooth(half + 0.03, half - 0.02, dx), smooth(half + 0.03, half - 0.02, dy)
    over = ((np.floor(x) + np.floor(y)) % 2) == 0
    lx, ly = 0.55 + 0.45 * np.cos(dx / half * 1.2), 0.55 + 0.45 * np.cos(dy / half * 1.2)
    first = np.where(over, ax > 0.5, ay <= 0.5)
    lum = np.where(first & (ax > 0.02), lx, ly) * np.where((ax > 0.5) & (ay > 0.5), 1.0, 0.86)
    return np.stack([lum * 0.8, lum * 0.805, lum * 0.81], -1).astype(np.float32), np.maximum(ax, ay)


NET_TILE = 0.034                              # (a tile of it across: 8.5 mm from wire to wire)
net_rgb, net_a = net()
METAL = pbr("FryMetal", (1, 1, 1), tex=pic, rough=0.35, metal=0.7)
IRON = pbr("FryIron", (1, 1, 1), tex=pic, rough=0.6)
GLOW = pbr("FryGlow", (1, 1, 1), tex=pic, rough=0.5)
NET = pbr("FryMesh", (1, 1, 1), tex=image("fryernet", net_rgb, alpha=net_a), rough=0.4, blend=True)
OIL = pbr("FryOil", (0.62, 0.32, 0.05), rough=0.12)


def put(o, key, keep=True):
    PIC.uv_to(o, key)
    if keep:
        parts.append(o)
    return o


# ---------------------------------------------------------------------------------------------------- how it's folded
def loft(name, rings, mat, uv, closed=True, sharp=32.0, floor=None, ends=None):
    """rings of points (the game's frame), each joined to the next: their fronts to the left of the way they go round, seen along the way they follow each other.
    `uv(i, j, a, b)`: the picture at ring i + a, point j + b of the strip j. `floor`: the last ring's corner steps (a rounded rectangle's), shut with strips.
    `ends`: an extruded thing's two ends shut, each the way it looks"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    vs = [[bm.verts.new(P(*p)) for p in r] for r in rings]
    n = len(rings[0])
    for i in range(len(rings) - 1):
        for j in range(n if closed else n - 1):
            q = ((0, 0), (0, 1), (1, 1), (1, 0))
            f = bm.faces.new([vs[i + a][(j + b) % n] for a, b in q])
            f.smooth = True
            for lp, (a, b) in zip(f.loops, q):
                lp[uvl].uv = uv(i, j, a, b)
    if floor is not None:
        last = {vt: j for j, vt in enumerate(vs[-1])}
        for f in gasfit.fill_rect(bm, vs[-1], floor):
            f.smooth = True
            for lp in f.loops:
                lp[uvl].uv = uv(len(rings) - 2, last[lp.vert], 1, 0)
    for ring, way, at in (ends or ()):
        w = P(*way)
        for f in ladder_fill(bm, vs[ring]):
            f.normal_update()
            if f.normal.dot(w) < 0:
                f.normal_flip()
            f.smooth = False
            for lp in f.loops:
                lp[uvl].uv = at
    o = gasfit.link(name, bm, mat, smooth=None, recalc=False)
    o.data.set_sharp_from_angle(angle=math.radians(sharp))
    return o


def rr(w, d, r, y, zm, steps=3, cx=CX):
    """a rounded rectangle lying at height `y`, seen from above anticlockwise"""
    return [(cx + x, y, zm - b) for x, b in rounded_rect(w, d, r, steps)]


def from_above(rings, x0, z0, w, d):
    """the picture laid over it from above, its foot the front"""
    return lambda i, j, a, b: ((lambda p: ((p[0] - x0) / w, (z0 + d - p[2]) / d))(rings[i + a][(j + b) % len(rings[0])]))


# ---- the deck: its rim folded over the counter, a trough inside the fold, the drip deck, the tank's raised lip
ring = [rr(0.336, 0.396, 0.018, 0.0, DZ), rr(DW, DD, 0.02, 0.0022, DZ), rr(DW, DD, 0.02, 0.0075, DZ), rr(0.335, 0.395, 0.018, LIP, DZ), rr(0.327, 0.387, 0.015, LIP, DZ),
        rr(0.321, 0.381, 0.013, 0.0068, DZ), rr(0.286, 0.251, 0.02, 0.006, WZ), rr(0.2815, 0.2465, 0.019, 0.0098, WZ), rr(0.274, 0.239, 0.017, LIP, WZ), rr(0.268, 0.233, 0.015, 0.0085, WZ)]
put(loft("FryDeck", ring, METAL, from_above(ring, CX - DW / 2, DZ - DD / 2, DW, DD), sharp=38), "deck")

# ---- the tank: straight down past the oil's face, in at its foot, its floor
levels = [(0.268, 0.233, 0.015, 0.0085), (0.264, 0.229, 0.014, -0.002), (0.264, 0.229, 0.014, OIL_Y), (0.262, 0.227, 0.014, -0.092), (0.2, 0.17, 0.02, -0.125)]
ring_t = [rr(w, d, r, y, WZ) for w, d, r, y in levels]
nt = len(ring_t[0])
put(loft("FryTank", ring_t, IRON, lambda i, j, a, b: ((j + b) / nt, (levels[i + a][3] + 0.125) / 0.1335), sharp=50, floor=3), "tank")
# (the burner's tubes across it under the oil, front to back)
for k, x in enumerate((-0.083, 0.0, 0.083)):
    put(tube(f"FryTube{k}", [(CX + x, -0.106, WZ - 0.112), (CX + x, -0.106, WZ + 0.112)], 0.0145, 8, IRON, uv_len=1.0), "iron")
parts[-3:] = [join(parts[-3:], "FryTubes")]
# (its outside, down in the cupboard under the counter)
ring_s = [rr(0.292, 0.348, 0.012, y, 0.002, steps=1, cx=0.002) for y in (-0.001, -0.175)]
shell = loft("FryShell", ring_s, IRON, lambda i, j, a, b: ((j + b) / len(ring_s[0]), i + a), sharp=30, floor=1)
for f in shell.data.polygons:
    f.flip()
put(shell, "steel")

# ---- the oil's face
bm = bmesh.new()
bm.loops.layers.uv.new("UVMap")
gasfit.fill_rect(bm, [bm.verts.new(P(x, 0.0, z)) for x, _, z in rr(0.2636, 0.2286, 0.014, 0.0, WZ)], 3)
oil = gasfit.link("FryerOil", bm, OIL, smooth=False, recalc=False)
oil.location = P(0, OIL_Y, 0)
parts.append(oil)


# ---- the flue behind and the panel in front: each a folded sheet run across the deck, its two ends turned in
def across(name, prof, foot, half, mat, uv, inset=0.0028, sharp=30.0):
    """`prof` ((z, y) from its back's foot up, over and down to its front's foot) run across, `half` either side of the deck's middle"""
    zs, ys = [z for z, _ in prof], [y for _, y in prof]
    zm, wz, hy = (min(zs) + max(zs)) / 2, max(zs) - min(zs), max(ys) - foot
    small = [(zm + (z - zm) * (1 - 2 * inset / wz), foot + (y - foot) * (1 - inset / hy)) for z, y in prof]
    rings = [[(CX + x, y, z) for z, y in pr] for x, pr in ((-half, small), (-half + inset, prof), (half - inset, prof), (half, small))]
    xs = [-half, -half + inset, half - inset, half]
    return loft(name, rings, mat, lambda i, j, a, b: ((xs[i + a] + half) / (2 * half), uv(j, b)), closed=False, sharp=sharp,
                ends=((0, (-1, 0, 0), (0.02, 0.3)), (3, (1, 0, 0), (0.98, 0.3))))


FOOT = 0.0062
# (each strip's foot and head on its picture: the back plain, then the top with the slots, the fold, the front)
FLUE = [(-0.190, FOOT), (-0.190, 0.119), (-0.1868, 0.1258), (-0.181, 0.128), (-0.158, 0.128), (-0.1505, 0.1255), (-0.147, 0.119), (-0.1462, 0.1), (-0.1462, FOOT)]
FLUE_V = [(0.1, 0.6), (0.6, 0.7), (0.7, 0.74), (1.0, 0.8), (0.8, 0.765), (0.765, 0.73), (0.73, 0.62), (0.62, 0.0)]
put(across("FryFlue", FLUE, FOOT, 0.157, METAL, lambda j, b: FLUE_V[j][b]), "flue")
PANEL = [(0.1300, FOOT), (0.1302, 0.0385), (0.1345, 0.0415), (0.139, 0.0405), (0.1935, 0.0155), (0.1962, 0.0125), (0.1962, FOOT)]
PANEL_V = [(0.9, 0.97), (0.97, 0.985), (0.985, 1.0), (1.0, 0.0), (0.02, 0.01), (0.01, 0.03)]
put(across("FryPanel", PANEL, FOOT, PW / 2, METAL, lambda j, b: PANEL_V[j][b]), "panel")
# (the panel's face: its middle, across it, up its slope, out of it)
A0, A1 = Vector((0.0, PANEL[4][1], PANEL[4][0])), Vector((0.0, PANEL[3][1], PANEL[3][0]))
EX, ES = Vector((1, 0, 0)), (A1 - A0).normalized()
EN = ES.cross(EX) * -1 if ES.cross(EX).y < 0 else ES.cross(EX)
FACE = Vector((CX, 0, 0)) + (A0 + A1) / 2
TILT = math.atan2(EN.y, EN.z)                 # (its lean back from upright, as a turn about x: 90 degrees lying flat)
ON = (EN, EX, ES)


def on(at, up=0.0):
    return FACE + EX * at[0] + ES * at[1] + EN * up


# ---- on the panel: the thermostat's knob at its mark, the thermometer, the window, the lamps, the drain cock
SEGS = 16
skirt = put(turned("knobskirt", [(0.0185, 0.0), (0.0185, 0.004), (0.0158, 0.0072)], SEGS, IRON, at=on(KNOB, 0.0006), axis=ON, cap0=False, sharp=30), "iron", keep=False)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
turn_x, turn_s = EX * math.cos(SET_AT) - ES * math.sin(SET_AT), EX * math.sin(SET_AT) + ES * math.cos(SET_AT)
rows = []
for w, l, r, h in ((0.0112, 0.029, 0.005, 0.0062), (0.0112, 0.029, 0.005, 0.0172), (0.0084, 0.026, 0.0038, 0.02)):
    rows.append([(on(KNOB, h) + turn_x * a + turn_s * b, (a / 0.0112 + 0.5, b / 0.029 + 0.5)) for a, b in rounded_rect(w, l, r, 2)])
vs = [[bm.verts.new(P(*p)) for p, _ in r] for r in rows]
flat = {vt: q for r, vr in zip(rows, vs) for vt, (_, q) in zip(vr, r)}
for a, b in zip(vs, vs[1:]):
    for j in range(len(a)):
        bm.faces.new((a[j], a[(j + 1) % len(a)], b[(j + 1) % len(a)], b[j]))
gasfit.fill_rect(bm, vs[-1], 2)
for f in bm.faces:
    f.smooth = True
    for lp in f.loops:
        lp[uvl].uv = flat[lp.vert]
grip = gasfit.link("knobgrip", bm, IRON, smooth=None)
grip.data.set_sharp_from_angle(angle=math.radians(32))
PIC.uv_to(grip, "knob")
parts.append(join([skirt, grip], "FryKnob"))
put(turned("FryBezel0", [(0.0178, 0.0), (0.0178, 0.0045), (0.0162, 0.006), (0.0148, 0.0046), (0.0148, 0.002)], SEGS, METAL, at=on(DIAL, 0.0004), axis=ON, cap0=False, cap1=False), "steel")
put(turned("FryBezel1", [(0.0168, 0.0), (0.0168, 0.0048), (0.0148, 0.0064), (0.013, 0.0048), (0.013, 0.0015)], SEGS, METAL, at=on(WINDOW, 0.0004), axis=ON, cap0=False, cap1=False), "steel")
put(turned("FryDial", [(0.015, 0.0), (0.015, 0.0002)], SEGS, IRON, at=on(DIAL, 0.0026), axis=ON, cap0=False, uv="flat"), "dial")
glass = put(turned("glass", [(0.0132, 0.0), (0.0132, 0.0002)], SEGS, GLOW, at=on(WINDOW, 0.0022), axis=ON, cap0=False, uv="flat"), "window", keep=False)
DOME = [(0.0046, 0.0012), (0.0046, 0.003), (0.003, 0.0048), (0.0012, 0.0054)]
domes = []
for i, (y, key) in enumerate(((LAMPS[1], "lamp"), (-LAMPS[1], "green"))):
    put(turned(f"FryBezel{2 + i}", [(0.0066, 0.0), (0.0066, 0.0016), (0.005, 0.0022)], 10, METAL, at=on((LAMPS[0], y), 0.0004), axis=ON, cap0=False, cap1=False), "steel")
    d = turned(f"dome{i}", DOME, 10, GLOW, at=on((LAMPS[0], y), 0.0004), axis=ON, cap0=False, sharp=80)
    for q in d.data.uv_layers.active.data:
        q.uv = (0.5, 0.5)
    domes.append(PIC.uv_to(d, key))
heat, ready = domes
parts.append(join([glass, heat], "FryerGlow"))
ready.name = "FryerReady"
parts.append(ready)
# (the needle: a slim dart up from its boss, its tail; its own frame's z out of the dial, y up the slope)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
dart = [bm.verts.new(P(x, y, 0.0004)) for x, y in ((-0.0011, -0.0045), (0.0011, -0.0045), (0.0009, 0.0), (0.0002, 0.0112), (-0.0002, 0.0112), (-0.0009, 0.0))]
bm.faces.new((dart[0], dart[1], dart[2], dart[5]))
bm.faces.new((dart[5], dart[2], dart[3], dart[4]))
boss = [bm.verts.new(P(0.0021 * math.cos(math.pi / 4 * k), 0.0021 * math.sin(math.pi / 4 * k), 0.0009)) for k in range(8)]
ladder_fill(bm, boss)
for f in bm.faces:
    f.normal_update()
    if f.normal.dot(P(0, 0, 1)) < 0:
        f.normal_flip()
    for lp in f.loops:
        lp[uvl].uv = (0.5, 0.5)
needle = gasfit.link("FryerNeedle", bm, IRON, smooth=False, recalc=False)
PIC.uv_to(needle, "red")
needle.location = P(*on(DIAL, 0.0032))
needle.rotation_euler = (-TILT, 0, 0)
parts.append(needle)
# (the oil's drain cock: its union on the panel, its brass body, its yellow lever across: shut)
put(hexnut("FryDrain0", METAL, on(DRAIN, 0.0), ON, 0.0125, 0.0062), "brass")
put(turned("FryDrain1", [(0.0085, 0.006), (0.0102, 0.0085), (0.0102, 0.0135), (0.0078, 0.0165), (0.0045, 0.0172), (0.0045, 0.0196)], 12, METAL, at=on(DRAIN), axis=ON, cap0=False, sharp=35), "brass")
put(lever("FryLever", IRON, on(DRAIN, 0.0186), 0.05, 0.0098, 0.0022, direction=EX, out=EN, crank=0.005), "yellow")

# ---- the bar the baskets hang on, off the flue's front on two brackets
BAR_Y, BAR_Z, BAR_R = 0.0935, -0.1265, 0.0038
bar = [tube("bar", [(CX - 0.137, BAR_Y, BAR_Z), (CX + 0.137, BAR_Y, BAR_Z)], BAR_R, 6, METAL, cap0=True, cap1=True, uv_len=1.0)]
for x in (-0.128, 0.0, 0.128):
    bar.append(gasfit.box("arm", CX + x - 0.0024, CX + x + 0.0024, BAR_Y - 0.0065, BAR_Y - 0.0015, -0.1468, BAR_Z + 0.002, METAL, uv=1.0))
for o in bar:
    for d in o.data.uv_layers.active.data:
        d.uv = (d.uv[0] % 1.0, d.uv[1] % 1.0)
    PIC.uv_to(o, "steel")
parts.append(join(bar, "FryHang"))

# ---- the two baskets, side by side: a frame of wire round its rim, its foot and its corners, the net in it, two rods from its front up and out to its black grip,
# two hooks at its back over the bar. As made: hung; its origin its floor's middle
BW, BD, BH = 0.118, 0.205, 0.092
HUNG_Y, HUNG_Z = -0.005, BAR_Z + 0.0085 + BD / 2


def wire(name, pts, r, sides, key="wire", **k):
    o = tube(name, pts, r, sides, METAL, uv_len=1.0, **k)
    return put(o, key, keep=False)


def basket(side, x):
    made, ribs = [], []
    around = lambda w, d, r, y, steps: [(a, y, -b) for a, b in rounded_rect(w, d, r, steps)]
    rim = around(BW, BD, 0.012, BH, 2)
    made.append(wire("rim", rim + rim[:1], 0.0029, 5))
    foot = around(BW - 0.004, BD - 0.004, 0.012, 0.0022, 1)
    ribs.append(wire("foot", foot + foot[:1], 0.0022, 4))
    # (the ribs: up its sides, two in front, two behind, three either side, and two across under its floor)
    for sx, sz in [(a, s * (BD / 2 - 0.0005)) for s in (-1, 1) for a in (-0.024, 0.024)] + [(s * (BW / 2 - 0.0005), b) for s in (-1, 1) for b in (-0.06, 0.0, 0.06)]:
        ribs.append(wire("rib", [(sx, 0.001, sz), (sx, BH, sz)], 0.0015, 4))
    for z in (-0.045, 0.045):
        ribs.append(wire("under", [(-BW / 2 + 0.002, 0.0012, z), (BW / 2 - 0.002, 0.0012, z)], 0.0017, 4))
    # (its handle: the two rods, the collar they go into, the grip)
    for s in (-1, 1):
        made.append(wire("rod", rounded([(s * 0.03, BH, BD / 2), (s * 0.0285, 0.131, 0.114), (s * 0.0085, 0.1445, 0.2), (s * 0.0052, 0.1462, 0.233)], 0.022, steps=3), 0.0027, 5))
    made.append(put(tube("collar", [(0, 0.1461, 0.226), (0, 0.1469, 0.243)], 0.0092, 8, METAL, cap0=True, uv_len=1.0), "steel", keep=False))
    y0 = lambda z: 0.1469 + (z - 0.243) * 0.055
    run = [(0.243, 0.0088), (0.262, 0.0098), (0.288, 0.0102), (0.312, 0.0098), (0.329, 0.0094), (0.334, 0.0068)]
    made.append(put(tube("grip", [(0, y0(z), z) for z, _ in run], 0.01, 8, METAL, cap1=True, uv_len=run[-1][0] - run[0][0] + 0.001, r_of=lambda i: run[i][1]), "grip_", keep=False))
    # (its hooks: straps up from its back rim, over the bar, their ends turned down behind it)
    top = BAR_Y + BAR_R - HUNG_Y
    for s in (-1, 1):
        pts = [(s * 0.034, BH - 0.004, -BD / 2 + 0.001), (s * 0.034, top + 0.001, -BD / 2 - 0.0002), (s * 0.034, top + 0.0022, -BD / 2 - 0.004), (s * 0.034, top + 0.0018, -BD / 2 - 0.0125), (s * 0.034, top - 0.0035, -BD / 2 - 0.0142)]
        made.append(wire("hook", pts, 0.0021, 4, cap0=True, cap1=True))
    # (the net: round its sides and its floor, just inside its frame)
    rn = [around(BW - 0.0035, BD - 0.0035, 0.012, BH - 0.001, 1), around(BW - 0.0065, BD - 0.0065, 0.012, 0.0026, 1)]
    run_u = [0.0]
    for a, b in zip(rn[0], rn[0][1:] + rn[0][:1]):
        run_u.append(run_u[-1] + math.dist(a, b))
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    vs = [[bm.verts.new(P(*p)) for p in r] for r in rn]
    m = len(vs[0])
    for j in range(m):
        f = bm.faces.new((vs[0][j], vs[0][(j + 1) % m], vs[1][(j + 1) % m], vs[1][j]))
        for lp, q in zip(f.loops, ((run_u[j], 0), (run_u[j + 1], 0), (run_u[j + 1], BH), (run_u[j], BH))):
            lp[uvl].uv = (q[0] / NET_TILE, q[1] / NET_TILE)
    for f in gasfit.fill_rect(bm, vs[1], 1):
        for lp in f.loops:
            lp[uvl].uv = (lp.vert.co.x / NET_TILE, lp.vert.co.y / NET_TILE)
    ribs.append(gasfit.link("net", bm, NET, smooth=False, recalc=False))
    hung = bpy.data.objects.new("FryerBasket" + side, None)
    bpy.context.collection.objects.link(hung)
    parts.append(hung)
    for o in (join(made, "FryBasket" + side), join(ribs, "FryRibs" + side)):
        o.parent = hung
        within.append(o)
    hung.location = P(x, HUNG_Y, HUNG_Z)


# (the grip's picture along it: its cell turned, tube's u going round it)
PIC.rect["grip_"] = PIC.rect["grip"]
_uv_to = PIC.uv_to


def uv_to(o, key):
    if key in ("grip_", "wire"):
        for d in o.data.uv_layers.active.data:
            d.uv = (d.uv[1] % 1.0001, d.uv[0])
    return _uv_to(o, key)


PIC.uv_to = uv_to
SIDE = 0.066
within = []
basket("L", CX - SIDE)
basket("R", CX + SIDE)

# ---- the draining tray and its rack, at the fryer's right, the skimmer lying on it
RX, TW, TD, RACK_Y = 0.3023, 0.196, 0.28, 0.052
ring = [rr(0.172, 0.256, 0.016, 0.0, 0, cx=RX), rr(0.178, 0.262, 0.018, 0.002, 0, cx=RX), rr(0.19, 0.274, 0.02, 0.0355, 0, cx=RX), rr(TW, TD, 0.022, 0.0372, 0, cx=RX), rr(TW, TD, 0.022, 0.0395, 0, cx=RX),
        rr(0.188, 0.272, 0.019, 0.04, 0, cx=RX), rr(0.174, 0.258, 0.016, 0.007, 0, cx=RX), rr(0.166, 0.25, 0.013, 0.005, 0, cx=RX)]
rack = [put(loft("tray", ring, METAL, from_above(ring, RX - TW / 2, -TD / 2, TW, TD), sharp=36, floor=3), "tray", keep=False)]
edge = [(RX + a, RACK_Y - 0.003, -b) for a, b in rounded_rect(0.18, 0.264, 0.014, 1)]
wires = []
wires.append(wire("edge", edge + edge[:1], 0.0026, 4))
for k in range(11):
    x = RX - 0.08 + 0.016 * k
    wires.append(wire("bar", [(x, RACK_Y - 0.0016, -0.131), (x, RACK_Y - 0.0016, 0.131)], 0.0016, 4))
for z in (-0.066, 0.066):
    wires.append(wire("tie", [(RX - 0.089, RACK_Y - 0.0045, z), (RX + 0.089, RACK_Y - 0.0045, z)], 0.0021, 4))
for x in (-0.082, 0.082):
    for z in (-0.118, 0.118):
        wires.append(wire("leg", [(RX + x, 0.006, z), (RX + x, RACK_Y - 0.003, z)], 0.002, 4))
# (the skimmer: a ring of wire with fine net in it, sagging a little, its flat handle off over the tray's back)
SK = (RX + 0.036, 0.0565, -0.083)
hoop = [(SK[0] + 0.038 * math.cos(2 * math.pi * k / 14), SK[1], SK[2] + 0.038 * math.sin(2 * math.pi * k / 14)) for k in range(14)]
rack.append(wire("hoop", hoop + hoop[:1], 0.0024, 4))
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
lo = [bm.verts.new(P(SK[0] + 0.024 * math.cos(2 * math.pi * k / 14), SK[1] - 0.0028, SK[2] + 0.024 * math.sin(2 * math.pi * k / 14))) for k in range(14)]
hi = [bm.verts.new(P(SK[0] + 0.037 * math.cos(2 * math.pi * k / 14), SK[1], SK[2] + 0.037 * math.sin(2 * math.pi * k / 14))) for k in range(14)]
for k in range(14):
    bm.faces.new((lo[k], lo[(k + 1) % 14], hi[(k + 1) % 14], hi[k]))
ladder_fill(bm, lo)
for f in bm.faces:
    f.normal_update()
    if f.normal.z < 0:
        f.normal_flip()
    f.smooth = True
    for lp in f.loops:
        lp[uvl].uv = (lp.vert.co.x / (NET_TILE * 0.62), lp.vert.co.y / (NET_TILE * 0.62))
wires.append(gasfit.link("sieve", bm, NET, smooth=None, recalc=False))
rack.append(put(lever("reach", METAL, (SK[0] + 0.004, SK[1] + 0.0005, SK[2] - 0.04), 0.175, 0.012, 0.0022, direction=(0.1, 0.02, -1), out=(0, 1, 0), crank=0.016), "steel", keep=False))
parts += [join(rack, "FryerRack"), join(wires, "FryRackWire")]

# ---- the lid (item 1989): a stainless sheet folded down all round, its corners turned, a strap for a handle welded across its middle. Its foot's middle its origin; made stood up on its
# front edge behind the draining rack, leaning on the shelf's edge there, its handle to the cook
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
cell = PIC.rect["deck"]
steel = PIC.rect["steel"]
inside = rr(LW - 0.008, LD - 0.008, 0.009, 0.0034, 0, steps=1, cx=0)
rings = [inside] + [rr(w, d, r, y, 0, steps=1, cx=0) for y, w, d, r in LID_RINGS]
laid = [rr((LID_RINGS[2][1] + 2 * f) * LID_K, (LID_RINGS[2][2] + 2 * f) * LID_K, 0.009 * LID_K, 0, WZ, steps=1) for f in LID_FLAT]
vs = [[bm.verts.new(P(*p)) for p in r] for r in rings]
where = {vt: (i, j) for i, r in enumerate(vs) for j, vt in enumerate(r)}
faces = []
for i in range(len(vs) - 1):
    n = len(vs[i])
    for j in range(n):
        faces.append(bm.faces.new((vs[i][j], vs[i][(j + 1) % n], vs[i + 1][(j + 1) % n], vs[i + 1][j])))
under = faces[:len(inside)] + gasfit.fill_rect(bm, vs[0], 1)
gasfit.fill_rect(bm, vs[-1], 1)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
for f in bm.faces:
    f.smooth = True
    for lp in f.loops:
        i, j = where[lp.vert]
        if f in under:
            lp[uvl].uv = (steel[0] + (lp.vert.co.x / LW + 0.5) * steel[2], steel[1] + (lp.vert.co.y / LD + 0.5) * steel[3])
        else:
            q = laid[i - 1][j]
            lp[uvl].uv = (cell[0] + ((q[0] - CX) / DW + 0.5) * cell[2], cell[1] + ((DZ + DD / 2 - q[2]) / DD) * cell[3])
for ed in bm.edges:
    # (each fold sharp along it, its corners round)
    ed.smooth = where[ed.verts[0]][0] != where[ed.verts[1]][0]
plate = gasfit.link("lidplate", bm, METAL, smooth=None, recalc=False)
gx0, gx1, gy = LID_GRIP
strap = [(-gx1, LH - 0.0008), (-gx0, gy), (gx0, gy), (gx1, LH - 0.0008)]
half, thick = 0.0088, 0.0046
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
sect = []
for k, (x, y) in enumerate(strap):
    a, b = Vector(strap[max(0, k - 1)]), Vector(strap[min(3, k + 1)])
    here = Vector((x, y))
    ins = [(here - a).normalized() if k else None, (b - here).normalized() if k < 3 else None]
    ns = [Vector((-t.y, t.x)) for t in ins if t is not None]
    m = sum(ns, Vector((0, 0))) / len(ns)
    m = m / m.length_squared if len(ns) > 1 else m
    sect.append([bm.verts.new(P(x + m.x * h, y + m.y * h, z)) for h, z in ((thick / 2, half), (thick / 2, -half), (-thick / 2, -half), (-thick / 2, half))])
for k in range(3):
    for j in range(4):
        f = bm.faces.new((sect[k][j], sect[k][(j + 1) % 4], sect[k + 1][(j + 1) % 4], sect[k + 1][j]))
        f.smooth = False
        for lp, q in zip(f.loops, ((j / 4, k / 3), ((j + 1) / 4, k / 3), ((j + 1) / 4, (k + 1) / 3), (j / 4, (k + 1) / 3))):
            lp[uvl].uv = (steel[0] + q[1] * steel[2], steel[1] + q[0] * steel[3])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
# (an open tube, its two ends in the plate: which way's out told by its top)
top = max(bm.faces, key=lambda f: f.calc_center_median().z)
if top.normal.z < 0:
    for f in bm.faces:
        f.normal_flip()
grip = gasfit.link("lidgrip", bm, METAL, smooth=None, recalc=False)
lid = join([plate, grip], "FryerLid")
# (by day: on its front edge on the counter, leaning back on the edge of the shelf's lower board: the game's own numbers for it are game/staff/counterRound's)
LEAN = math.radians(82)
lid.rotation_euler = (LEAN, 0, 0)
lid.location = P(RX, LD / 2 * math.sin(LEAN) + 0.0005, -0.3385)
if os.environ.get("LID") == "on":
    lid.rotation_euler = (0, 0, 0)
    lid.location = P(CX, LID_Y, WZ)
parts.append(lid)

# ---- the gas: a brass tap up out of the counter behind the flue, its red lever along it (open), one hose round to the flue's back, the other down through the counter (to
# the pan stove)
TX, TZ, HY = CX + 0.045, -0.262, 0.05
put(turned("FryTap0", [(0.021, 0.0), (0.021, 0.0035), (0.0135, 0.0065), (0.0108, 0.0068), (0.0108, 0.034)], 12, METAL, at=(TX, 0, TZ), cap0=False, cap1=False, sharp=30), "brass")
put(turned("FryTap1", [(0.0095, -0.031), (0.0135, -0.0295), (0.0135, -0.021), (0.0155, -0.0195), (0.0165, 0.0), (0.0155, 0.0195), (0.0135, 0.021), (0.0135, 0.0295), (0.0095, 0.031)], 10, METAL, at=(TX, HY, TZ), axis="x", sharp=32), "brass")
put(turned("FryTap2", [(0.0088, 0.012), (0.0088, 0.0195), (0.0062, 0.021), (0.0062, 0.0255)], 8, METAL, at=(TX, HY, TZ), cap0=False), "brass")
put(lever("FryTap3", IRON, (TX, HY + 0.0238, TZ), 0.056, 0.015, 0.0038, direction=(-1, 0, 0), out=(0, 1, 0), crank=0.006), "red")
for k, pts in enumerate(([(TX - 0.03, HY, TZ), (TX - 0.085, HY - 0.002, TZ), (TX - 0.13, 0.044, TZ + 0.008), (TX - 0.128, 0.042, -0.188)],
                         [(TX + 0.03, HY, TZ), (TX + 0.078, HY - 0.001, TZ), (TX + 0.0785, -0.012, TZ)])):
    o = tube(f"FryHose{k}", rounded(pts, 0.03, steps=5), 0.0082, 8, IRON, uv_len=1.0)
    long = max(d.uv[1] for d in o.data.uv_layers.active.data)
    for d in o.data.uv_layers.active.data:
        d.uv = (d.uv[0], d.uv[1] / long)
    put(o, "hose")
put(turned("FryRose", [(0.0165, 0.0), (0.0165, 0.003), (0.0095, 0.0052)], 12, METAL, at=(TX + 0.0785, 0, TZ), cap0=False, cap1=False), "brass")
put(hexnut("FryUnion", METAL, (TX - 0.128, 0.042, -0.199), "z", 0.0125, 0.0105), "brass")

root = gasfit.rooted("FryerRoot", parts)
bpy.context.view_layer.update()
meshes = [o for o in parts + within if o.type == "MESH"]
print("TRIS", sum(gasfit.tris(meshes).values()), gasfit.tris(meshes))
if PREVIEW:
    eye = [float(v) for v in os.environ.get("EYE", "0.2,0.47,0.58").split(",")]
    at = [float(v) for v in os.environ.get("AT", "0.08,0.02,0.0").split(",")]
    gasfit.look(tuple(at), tuple(eye), lens=float(os.environ.get("LENS", "50")))
export_dish(root, parts + within + [root], OUT, os.path.join(PROJECT, "blender", "fryer.blend"), PREVIEW)
