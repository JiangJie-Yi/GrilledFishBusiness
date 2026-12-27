"""The gas ring the miso soup's pot stands on (item 1970, the owner's 「圖7，將湯鍋改成瓦斯爐」 over the pot on its electric plate): a cast-iron double ring as
Japan's kitchens and festival stalls have them (鋳物の二重コンロ): two rings of burner one in the other, their two throats out to the front, each with its air
plate, its nozzle and its cock with a wing handle, on one gas pipe; six claws on a ring round it, the pot on them; all of it on a round stainless tray on the
terrazzo (round, for the bowls the soup's ladled into to stand by it, and the stack of clean ones). From the pipe's end a ribbed metal hose goes down through the
counter, a steel rose and a rubber collar round it there, into the cupboard under it, in front of its shelf, to a gas cock stood on a pipe up out of the cupboard's
floor (item 2003, the owner's 「瓦斯開關要牽線移到櫃子下面，且能手動開關。」: the cock stood on the counter by the pot, there only to be looked at). It stands at the
cupboard's front, not on its back: seen from over the counter, as it's played, the shelf hides all of the back.

soupBurner.glb (three's frame: y up from the counter's top; the pot's axis at the origin; the cook's side, the counter's front, toward +z; the kitchen's units):
- "BurnerTray", "BurnerRing0-1", "BurnerBridge0-3", "BurnerThroat0-1", "BurnerAir0-1", "BurnerNozzle0-1", "BurnerCock0-1", "BurnerPipe", "BurnerFoot0-1"
- "BurnerGrate" (the ring), "BurnerClaw0-5": their tops REST up: the pot's foot stands there (Decor's MISO_UP)
- "BurnerWing0" (the outer ring's cock), "BurnerWing1" (the inner's): their origins on their spindles; as made (0) across the pipe, shut; the game turns them about y
- "BurnerHose", "BurnerHoseEnd0", "BurnerRose", "BurnerCollar": the hose to the counter's top and what it goes through there
- "GasTap", its own group, shown while the cupboard's open: "TapHose", "TapHoseEnd", "TapCeiling", "TapPipe", "TapRose", "TapBody", "TapNut0-1", "TapSpindle"; "TapLever": its
  origin on the spindle; as made (0) down along the pipe, open; a quarter turn about z, to the cook's right, shut
- "BurnerFlame0" (the outer ring's flames), "BurnerFlame1" (the inner's): their picture's tongues, v up from the ring: the game shortens them by it

Run:
    blender -b --factory-startup --python blender/soupburner.py -- <project path> [out.glb] [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
from atlas_kit import Atlas  # noqa: E402
from gasfit import box, hexnut, lever, link, look, P, pressed, rooted, rounded, tris, tube, turned  # noqa: E402
from gaspic import flames, p_brass, p_hose, p_iron, p_knob, p_red, p_ring, p_zinc  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = argv[1] if len(argv) > 1 and argv[1] != "-" else os.path.join(PROJECT, "public", "models", "soupBurner.glb")
PREVIEW = argv[2] if len(argv) > 2 and argv[2] != "-" else None
bpy.ops.wm.read_factory_settings(use_empty=True)

REST = 0.082                   # the claws' tops: the pot's foot
RO, RI = 0.236, 0.1            # the two rings' middles
RING_TOP = 0.047
TRAY_R = 0.39


# ---------------------------------------------------------------------------------------------------- pictures
def p_tray(w, h):
    """the stainless tray from above: brushed along it, a straw and blue stain where the burner's kept it hot, a few fine scratches"""
    u, v = grid01(w)
    line = fbm(w, 3, 120, 2)
    col = np.array((0.74, 0.75, 0.765), np.float32)[None, None, :] * (0.9 + 0.17 * line)[..., None]
    r = np.hypot(u - 0.5, v - 0.5) * 2 * TRAY_R
    d = r + (fbm(w, 5, 5, 3) - 0.5) * 0.03
    col = mix(col, (0.72, 0.6, 0.42), np.exp(-((d - 0.315) / 0.024) ** 2) * 0.42)
    col = mix(col, (0.45, 0.47, 0.62), np.exp(-((d - 0.275) / 0.022) ** 2) * 0.38)
    col = mix(col, (0.5, 0.49, 0.48), smooth(0.26, 0.2, d) * 0.5)
    e = TRAY_R - r
    col = mix(col, (0.93, 0.94, 0.95), np.exp(-((e - 0.007) / 0.004) ** 2) * 0.7)
    return mix(col, (0.46, 0.47, 0.49), np.exp(-((e - 0.021) / 0.005) ** 2) * 0.55)


A = Atlas("SoupBurnerPic", (1024, 512), unit=128)
for key, w, h, paint in (("tray", 4, 4, p_tray), ("ring", 2, 1, p_ring), ("hose", 1, 4, p_hose), ("iron", 1, 1, p_iron), ("brass", 1, 1, p_brass), ("zinc", 1, 1, p_zinc),
                         ("knob", 1, 1, p_knob), ("red", 1, 1, p_red)):
    A.put(key, w, h, paint)
pic = image("soupburner", A.px)
IRON = pbr("BurnerIron", (1, 1, 1), tex=pic, rough=0.7)
METAL = pbr("BurnerMetal", (1, 1, 1), tex=pic, rough=0.35, metal=0.7)


fl_rgb, fl_a = flames()
FLAME = pbr("BurnerFlame", (1, 1, 1), tex=image("burnerflame", fl_rgb, alpha=fl_a), rough=1.0, blend=True)

parts, iron, metal = [], [], []


def put(o, key, into):
    A.uv_to(o, key)
    into.append(o)
    parts.append(o)
    return o


# ---------------------------------------------------------------------------------------------------- the tray
tray = turned("BurnerTray", [(TRAY_R - 0.01, 0.0), (TRAY_R - 0.002, 0.004), (TRAY_R, 0.011), (TRAY_R - 0.004, 0.0145), (TRAY_R - 0.012, 0.0125), (TRAY_R - 0.024, 0.0055)], 24, METAL, cap0=False, sharp=60, uv="flat")
put(tray, "tray", metal)


# ---------------------------------------------------------------------------------------------------- the two rings
def ring(name, r, w, y0, y1, segs):
    """a burner's ring: its section's outside foot up, over its top and down its inside; its picture round it, its ports along its top's outer edge"""
    a = w / 2
    prof = [(r + a - 0.004, y0), (r + a, y0 + 0.006), (r + a, y1 - 0.009), (r + a - 0.008, y1), (r - a + 0.008, y1), (r - a, y1 - 0.007), (r - a + 0.003, y0)]
    return turned(name, prof, segs, IRON, cap0=False, cap1=False, sharp=50)


for k, (r, w, segs) in enumerate(((RO, 0.054, 24), (RI, 0.046, 16))):
    put(ring(f"BurnerRing{k}", r, w, 0.014, RING_TOP, segs), "ring", iron)
for k in range(4):
    a = math.pi / 4 + k * math.pi / 2
    b = box(f"BurnerBridge{k}", 0.118, 0.214, 0.016, 0.034, -0.011, 0.011, IRON, bev=0.003, uv=0.2)
    b.rotation_euler = (0, 0, a)
    put(b, "iron", iron)
# (the throats out to the front, the inner ring's under the outer: the air plate, the brass nozzle, the cock on the pipe across them)
TX, TY, CKZ = 0.058, 0.032, 0.426
for k, (x, z0) in enumerate(((-TX, RO + 0.018), (TX, RI + 0.014))):
    put(turned(f"BurnerThroat{k}", [(0.0215, z0), (0.0185, z0 + 0.03), (0.0185, 0.332), (0.0215, 0.338), (0.0215, 0.348), (0.015, 0.349)], 10, IRON, at=(x, TY, 0.0), axis="z", cap0=False), "iron", iron)
    put(turned(f"BurnerAir{k}", [(0.012, 0.353), (0.0285, 0.354), (0.0285, 0.359), (0.012, 0.36)], 12, METAL, at=(x, TY, 0.0), axis="z", cap0=False, cap1=False, sharp=30), "zinc", metal)
    put(turned(f"BurnerNozzle{k}", [(0.0075, 0.346), (0.0085, 0.362), (0.0115, 0.368), (0.0115, 0.384), (0.0085, 0.386), (0.0085, 0.41)], 8, METAL, at=(x, TY, 0.0), axis="z", cap0=False, cap1=False), "brass", metal)
    put(turned(f"BurnerCock{k}", [(0.0155, 0.012), (0.0185, 0.015), (0.0185, 0.049), (0.0125, 0.053), (0.0125, 0.061), (0.0075, 0.062), (0.0075, 0.068)], 10, METAL, at=(x, 0.0, CKZ)), "brass", metal)
    put(box(f"BurnerFoot{k}", x - 0.02, x + 0.02, 0.0, 0.0145, CKZ - 0.02, CKZ + 0.02, METAL, bev=0.0025, uv=0.2), "zinc", metal)
PIPE_X = -0.142
put(turned("BurnerPipe", [(0.0115, PIPE_X), (0.0115, TX + 0.03), (0.015, TX + 0.031), (0.015, TX + 0.043)], 10, METAL, at=(0.0, TY, CKZ), axis="x"), "brass", metal)


# ---------------------------------------------------------------------------------------------------- the grate
def claw(name, at, half):
    """a claw standing in the plane from the middle out at the angle `at`: its foot on the tray, its stop past the pot's side, its top level where the pot stands, thinning inward"""
    st = [(0.374, 0.006, 0.066), (0.366, 0.006, 0.096), (0.35, 0.007, 0.099), (0.338, 0.028, REST + 0.002), (0.33, 0.034, REST), (0.3, 0.052, REST), (0.24, 0.06, REST), (0.188, 0.066, REST), (0.176, 0.071, REST - 0.004)]
    ca, sa = math.cos(at), math.sin(at)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rows = []
    for r, lo, hi in st:
        rows.append([bm.verts.new(P(r * ca - s * half * sa, y, r * sa + s * half * ca)) for s, y in ((-1, lo), (1, lo), (1, hi), (-1, hi))])
    for a, b in zip(rows, rows[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[-1])
    for f in bm.faces:
        for lp in f.loops:
            c = lp.vert.co
            lp[uvl].uv = (math.hypot(c.x, c.y) / 0.4, 0.2 + c.z * 5)
    o = link(name, bm, IRON, smooth=False)
    return o


for k in range(6):
    put(claw(f"BurnerClaw{k}", math.pi / 6 + k * math.pi / 3, 0.0065), "iron", iron)
GR, GT = 0.352, 0.0085
put(tube("BurnerGrate", [(GR * math.cos(2 * math.pi * k / 24), 0.044, GR * math.sin(2 * math.pi * k / 24)) for k in range(25)], GT, 6, IRON, uv_len=2.3), "iron", iron)

# ---------------------------------------------------------------------------------------------------- the hose, down through the counter, and the gas cock in the cupboard
THROUGH = (-0.28, 0.374)                    # where it goes down through the counter
COCK = (-0.12, 0.368)                       # the pipe up out of the cupboard's floor: clear of its shelf's front edge (z 0.35 here) behind, of the doors before
FLOOR, HUB, UNDER = 0.125 - 0.992, 0.44 - 0.992, 0.897 - 0.992      # the cupboard's floor, the cock's middle, the cupboard's ceiling (blender/warmer.py's, down from the counter's top)
HOSE_R, HOSE_UV = 0.0125, 0.6
put(tube("BurnerHose", rounded([(PIPE_X - 0.012, TY, CKZ), (-0.205, 0.037, 0.424), (THROUGH[0], 0.041, THROUGH[1]), (THROUGH[0], -0.03, THROUGH[1])], 0.045, 4), HOSE_R, 8, METAL, uv_len=HOSE_UV), "hose", metal)
put(turned("BurnerRose", [(0.036, 0.0004), (0.036, 0.0036), (0.031, 0.0056), (0.018, 0.0056)], 14, METAL, at=(THROUGH[0], 0.0, THROUGH[1]), cap0=False, cap1=False), "zinc", metal)
put(turned("BurnerCollar", [(0.0215, 0.005), (0.0215, 0.012), (0.018, 0.0155), (0.0128, 0.0145)], 12, IRON, at=(THROUGH[0], 0.0, THROUGH[1]), cap0=False, cap1=False), "iron", iron)
put(turned("BurnerHoseEnd0", [(0.0125, -0.018), (0.0165, -0.016), (0.0165, 0.004), (0.0125, 0.006)], 6, METAL, at=(PIPE_X - 0.004, TY, CKZ), axis="x", cap0=False, sharp=20), "brass", metal)
gas_tap = bpy.data.objects.new("GasTap", None)
bpy.context.collection.objects.link(gas_tap)
tap_parts = []


def tap(o, key):
    A.uv_to(o, key)
    o.parent = gas_tap
    tap_parts.append(o)
    return o


# (hung from the hole down to the cock, plumb at both ends)
TOP, FOOT, PULL = (THROUGH[0], UNDER - 0.001, THROUGH[1]), (COCK[0], HUB + 0.05, COCK[1]), 0.5
sag = []
for k in range(15):
    t = k / 14
    h01 = t * t * (3 - 2 * t)
    sag.append((TOP[0] + (FOOT[0] - TOP[0]) * h01, TOP[1] + (FOOT[1] - TOP[1]) * h01 - PULL * (t * (1 - t) ** 2 - t * t * (1 - t)), TOP[2] + (FOOT[2] - TOP[2]) * h01))
tap(tube("TapHose", sag, HOSE_R, 8, METAL, uv_len=HOSE_UV), "hose")
tap(turned("TapCeiling", [(0.0165, UNDER - 0.0045), (0.034, UNDER - 0.0035), (0.034, UNDER - 0.0004)], 12, METAL, at=(THROUGH[0], 0.0, THROUGH[1]), cap0=False, cap1=False), "zinc")
at_ = (COCK[0], 0.0, COCK[1])
tap(turned("TapRose", [(0.036, FLOOR + 0.0008), (0.036, FLOOR + 0.0045), (0.0175, FLOOR + 0.011)], 14, METAL, at=at_, cap0=False, cap1=False), "zinc")
tap(turned("TapPipe", [(0.0135, FLOOR + 0.006), (0.0135, HUB - 0.04)], 10, METAL, at=at_, cap0=False, cap1=False), "zinc")
# (the ball cock: a union's nut under and over its body, the hose's end crimped on over the upper; its spindle out to the front, the lever on it)
tap(hexnut("TapNut0", METAL, (COCK[0], HUB - 0.046, COCK[1]), "y", 0.0215, 0.019), "brass")
tap(turned("TapBody", [(0.0165, HUB - 0.028), (0.0232, HUB - 0.018), (0.0245, HUB), (0.0232, HUB + 0.018), (0.0165, HUB + 0.028)], 12, METAL, at=at_, cap0=False, cap1=False), "brass")
tap(hexnut("TapNut1", METAL, (COCK[0], HUB + 0.027, COCK[1]), "y", 0.0205, 0.017), "brass")
tap(turned("TapHoseEnd", [(0.0128, HUB + 0.043), (0.0163, HUB + 0.045), (0.0163, HUB + 0.066), (0.0128, HUB + 0.068)], 8, METAL, at=at_, cap0=False, cap1=False), "zinc")
SPIN = COCK[1] + 0.031
tap(turned("TapSpindle", [(0.0085, COCK[1] + 0.02), (0.0085, SPIN), (0.0068, SPIN + 0.0005), (0.0068, SPIN + 0.0085)], 8, METAL, at=(COCK[0], HUB, 0.0), axis="z", cap0=False), "brass")
lv = tap(lever("TapLever", IRON, (0, 0, 0), 0.1, 0.027, 0.0055, direction=(0, -1, 0), out=(0, 0, 1), crank=0.005), "red")
lv.location = P(COCK[0], HUB, SPIN)

# ---------------------------------------------------------------------------------------------------- the wings on the cocks (each its own, turned by the game)
wings = []
for k, x in enumerate((-TX, TX)):
    w = pressed(f"BurnerWing{k}", [(0.03, 0.017, 0.008, -0.004), (0.05, 0.0175, 0.0085, 0.002), (0.062, 0.0165, 0.008, 0.011), (0.058, 0.0125, 0.006, 0.0145)], IRON, steps=2, cap0=True, facing="y")
    # (its white line along its top: its picture laid over it from above, the line across the wing's short way)
    uvl = w.data.uv_layers.active
    for d in uvl.data:
        d.uv = (d.uv[1], d.uv[0])
    A.uv_to(w, "knob")
    w.location = P(x, 0.071, CKZ)
    wings.append(w)
    parts.append(w)


# ---------------------------------------------------------------------------------------------------- the flames
def flame(name, line, segs, rounds):
    """a ring of flame: `line` (radius, height, how far up the flame) out and up from the ring; the picture's eight tongues `rounds` times round it"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rings = [[bm.verts.new(P(r * math.cos(2 * math.pi * k / segs), y, r * math.sin(2 * math.pi * k / segs))) for k in range(segs)] for r, y, _ in line]
    for i in range(len(line) - 1):
        for k in range(segs):
            k2 = (k + 1) % segs
            f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
            for lp, (kk, ii) in zip(f.loops, ((k, i), (k + 1, i), (k + 1, i + 1), (k, i + 1))):
                lp[uvl].uv = (kk / segs * rounds, line[ii][2])
    return link(name, bm, FLAME, smooth=True)


fl = [flame("BurnerFlame0", [(RO + 0.022, RING_TOP - 0.006, 0.0), (0.276, 0.056, 0.2), (0.3, 0.071, 0.47), (0.321, 0.078, 0.7), (0.334, 0.092, 0.88), (0.338, 0.108, 1.0)], 30, 5),
      flame("BurnerFlame1", [(RI + 0.018, RING_TOP - 0.006, 0.0), (0.132, 0.06, 0.4), (0.15, 0.074, 0.75), (0.17, 0.079, 1.0)], 16, 2)]
parts += fl

root = rooted("SoupBurner", parts + [gas_tap])
t, tt = tris(parts), tris(tap_parts)
print("BURNER_TRIS", sum(t.values()), t, "TAP_TRIS", sum(tt.values()), tt)
if PREVIEW:
    look((0.0, 0.03, 0.05), (0.35, 0.85, 1.35), lens=60)
export_dish(root, parts + tap_parts + [gas_tap, root], OUT, os.path.join(PROJECT, "blender", "soupburner.blend"), PREVIEW)
print("SOUPBURNER_DONE")
