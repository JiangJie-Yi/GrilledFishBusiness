"""The gas ring the miso soup's pot stands on (item 1970, the owner's 「圖7，將湯鍋改成瓦斯爐」 over the pot on its electric plate): a cast-iron double ring as
Japan's kitchens and festival stalls have them (鋳物の二重コンロ): two rings of burner one in the other, their two throats out to the front, each with its air
plate, its nozzle and its cock with a wing handle, on one gas pipe; six claws on a ring round it, the pot on them; all of it on a round stainless tray on the
terrazzo (round, for the bowls the soup's ladled into to stand by it, and the stack of clean ones). From the pipe's end a short ribbed metal hose to the gas tap at
the counter's front corner.

soupBurner.glb (three's frame: y up from the counter's top; the pot's axis at the origin; the cook's side, the counter's front, toward +z; the kitchen's units):
- "BurnerTray", "BurnerRing0-1", "BurnerBridge0-3", "BurnerThroat0-1", "BurnerAir0-1", "BurnerNozzle0-1", "BurnerCock0-1", "BurnerPipe", "BurnerFoot0-1"
- "BurnerGrate" (the ring), "BurnerClaw0-5": their tops REST up: the pot's foot stands there (Decor's MISO_UP)
- "BurnerWing0" (the outer ring's cock), "BurnerWing1" (the inner's): their origins on their spindles; as made (0) across the pipe, shut; the game turns them about y
- "BurnerHose0-1", "BurnerTap", "BurnerTapLever", "BurnerTapPlate"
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

# ---------------------------------------------------------------------------------------------------- the hose and the gas tap, at the counter's front corner
TAP = (-0.36, 0.335)
o = tube("BurnerHose", rounded([(PIPE_X - 0.012, TY, CKZ), (-0.235, 0.0165, CKZ + 0.006), (-0.3, 0.0145, 0.462), (TAP[0], 0.02, 0.458), (TAP[0], 0.05, TAP[1] + 0.03)], 0.05, 4), 0.0125, 8, METAL, uv_len=1.0)
L = max(d.uv[1] for d in o.data.uv_layers.active.data)
for d in o.data.uv_layers.active.data:
    d.uv = (d.uv[0], d.uv[1] / L * 0.55)
put(o, "hose", metal)
put(turned("BurnerHoseEnd0", [(0.0125, -0.018), (0.0165, -0.016), (0.0165, 0.004), (0.0125, 0.006)], 6, METAL, at=(PIPE_X - 0.004, TY, CKZ), axis="x", cap0=False, sharp=20), "brass", metal)
# (the tap: a stub up out of the counter through its rose, its body, its nipple to the hose, its lever red, along it: open)
put(turned("BurnerTapPlate", [(0.034, 0.0), (0.034, 0.004), (0.022, 0.008)], 12, METAL, at=(TAP[0], 0.0, TAP[1]), cap0=False, cap1=False), "zinc", metal)
put(turned("BurnerTap", [(0.0145, 0.004), (0.0145, 0.03), (0.0205, 0.034), (0.0205, 0.068), (0.0145, 0.072), (0.0145, 0.08), (0.008, 0.081), (0.008, 0.088)], 10, METAL, at=(TAP[0], 0.0, TAP[1])), "zinc", metal)
put(turned("BurnerTapNose", [(0.0115, TAP[1] + 0.012), (0.0115, TAP[1] + 0.03), (0.0165, TAP[1] + 0.031), (0.0165, TAP[1] + 0.047), (0.0125, TAP[1] + 0.049)], 6, METAL, at=(TAP[0], 0.05, 0.0), axis="z", cap0=False, sharp=20), "brass", metal)
put(lever("BurnerTapLever", IRON, (TAP[0], 0.083, TAP[1]), 0.075, 0.022, 0.0055, direction=(0, 0, 1), out=(0, 1, 0), crank=0.007), "red", iron)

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

root = rooted("SoupBurner", parts)
t = tris(parts)
print("BURNER_TRIS", sum(t.values()), t)
if PREVIEW:
    look((0.0, 0.03, 0.05), (0.35, 0.85, 1.35), lens=60)
export_dish(root, parts + [root], OUT, os.path.join(PROJECT, "blender", "soupburner.blend"), PREVIEW)
print("SOUPBURNER_DONE")
