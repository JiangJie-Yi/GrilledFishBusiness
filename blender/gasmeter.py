"""The shop's gas meter (item 1970, the owner's 「並增加天然氣錶」), beside the electricity meter on the outside of the women's room's wing: a town-gas meter
as Japan's houses and shops have (マイコンメーター): a pressed-steel case in two halves bolted together round its middle, painted ivory grey, its count on a liquid
crystal behind a black window, a red lamp by it that blinks as gas goes through, a black button; the gas in at its top on the left up a painted pipe out of the
ground, through the meter's cock right over it, its lever yellow (along the pipe: open), out at its top on the right and into the wall. On cedar boards as its
neighbour is, the cock's notice on them.

gasMeter.glb (three's frame: y up, its front toward +z, the wall at z = 0, its case's middle at the origin):
- "GasBoard0-1", "GasBatten0-1" (as the electricity meter's), "GasCase" (its picture the game's, laid over its front: GasFacePic, the upper FACE of it), "GasBolt0-3",
  "GasBezel", "GasGlass" (the count: the picture's foot), "GasLamp", "GasButton", "GasNut0-1", "GasNeck0-1"
- "GasIn" (its pipe: RISER down from its middle into the ground), "GasBand" (yellow round it), "GasOut" (into the wall), "GasFlange", "GasCollar0-3", "GasClip0-2"
- "GasCock", "GasCockTop", "GasLever", "GasTag" (the notice's words: the picture's foot, on the right)

Run:
    blender -b --factory-startup --python blender/gasmeter.py -- <project path> [out.glb] [preview.png] [riser]
"""
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
from gasfit import box, hexnut, lever, look, P, pressed, quad, rooted, rounded, tris, tube, turned  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = argv[1] if len(argv) > 1 and argv[1] != "-" else os.path.join(PROJECT, "public", "models", "gasMeter.glb")
PREVIEW = argv[2] if len(argv) > 2 and argv[2] != "-" else None
# (how far its pipe goes down from the case's middle: into the ground, in front of the stone the wall stands on)
RISER = float(argv[3]) if len(argv) > 3 else 2.16

bpy.ops.wm.read_factory_settings(use_empty=True)
M = {
    "face": pbr("GasFacePic", (0.8, 0.79, 0.73), rough=0.5),
    "paint": pbr("GasPaint", (0.62, 0.6, 0.53), rough=0.5),
    "steel": pbr("MeterLead", (0.5, 0.5, 0.52), rough=0.45, metal=0.8),
    "dark": pbr("MeterDark", (0.1, 0.1, 0.11), rough=0.55),
    "yellow": pbr("GasYellow", (0.86, 0.55, 0.05), rough=0.45),
    "lamp": pbr("GasLamp", (0.75, 0.05, 0.03), rough=0.3),
    "wood": pbr("MeterWood", (0.23, 0.13, 0.065), rough=0.8),
    "woodDark": pbr("MeterWoodDark", (0.1, 0.055, 0.03), rough=0.85),
    "brass": pbr("MeterBrass", (0.62, 0.42, 0.14), rough=0.4, metal=0.8),
}

# (the picture: 512 x 768; its case's front over its upper FACE rows, its count under that on the left, the cock's tag on the right)
PW, PH, FACE = 512, 768, 608
GLASS = (0, 616, 340, 716)        # x0, y0, x1, y1 from the picture's top left
TAG = (352, 616, 512, 768)
W, H, D = 0.199, 0.236, 0.12      # the case with its flange, foot to top, front to back
CZ = 0.088                        # its middle off the wall
FRONT = CZ + D / 2


def uv_rect(r):
    x0, y0, x1, y1 = r
    return x0 / PW, 1 - y1 / PH, x1 / PW, 1 - y0 / PH


def on_front(o, u0=0.0, v0=1 - FACE / PH, u1=1.0, v1=1.0):
    """its picture laid over the whole case from the front"""
    uvl = o.data.uv_layers.active
    for li, lp in enumerate(o.data.loops):
        c = o.data.vertices[lp.vertex_index].co
        uvl.data[li].uv = (u0 + (c.x / W + 0.5) * (u1 - u0), v0 + (c.z / H + 0.5) * (v1 - v0))
    return o


gas = []
# (the cedar behind it, two boards, nailed to two battens)
BX0, BX1, BY0, BY1, BT = -0.146, 0.106, -0.15, 0.304, 0.02
mid = (BX0 + BX1) / 2
gas.append(box("GasBoard0", BX0, mid - 0.0015, BY0, BY1, 0.0, BT, M["wood"], bev=0.004, uv=0.5))
gas.append(box("GasBoard1", mid + 0.0015, BX1, BY0 + 0.004, BY1, 0.0, BT, M["wood"], bev=0.004, uv=0.5))
for k, y in enumerate((-0.118, 0.268)):
    gas.append(box(f"GasBatten{k}", BX0 - 0.006, BX1 + 0.006, y - 0.012, y + 0.012, 0.0006, 0.012, M["woodDark"]))
for k, (x, y) in enumerate(((BX0 + 0.012, -0.118), (BX1 - 0.012, -0.118), (BX0 + 0.012, 0.268), (BX1 - 0.012, 0.268))):
    gas.append(turned(f"GasNail{k}", [(0.0055, BT - 0.001), (0.0045, BT + 0.003)], 8, M["brass"], at=(x, y, 0.0), axis="z", cap0=False))

# (the case: its lower half's belly, the two halves' flange, its upper half, its shoulders)
case = pressed("GasCase", [(0.158, 0.082, 0.014, -0.118), (0.176, 0.106, 0.018, -0.113), (0.185, D - 0.004, 0.02, -0.101), (0.185, D - 0.004, 0.02, 0.027),
                           (W, D + 0.01, 0.026, 0.029), (W, D + 0.01, 0.026, 0.038), (0.183, D - 0.004, 0.02, 0.040), (0.183, D - 0.004, 0.02, 0.099),
                           (0.172, 0.104, 0.018, 0.113), (0.15, 0.08, 0.014, 0.118)], M["face"], at=(0, 0, CZ), steps=2, cap0=True, facing="y")
gas.append(on_front(case))
for k, (x, z) in enumerate(((-0.066, FRONT + 0.0015), (0.066, FRONT + 0.0015), (0.0965, CZ + 0.02), (-0.0965, CZ + 0.02))):
    gas.append(turned(f"GasBolt{k}", [(0.0062, 0.0375), (0.0062, 0.0435), (0.0045, 0.045)], 6, M["steel"], at=(x, 0.0, z), axis="y", cap0=False, sharp=20))
# (its window: a black bezel standing out of the front, the count in it; the lamp on its right, the button on its left)
fz = FRONT - 0.002
gas.append(box("GasBezel", -0.052, 0.052, 0.049, 0.097, fz - 0.002, fz + 0.011, M["dark"], bev=0.003))
u0, v0, u1, v1 = uv_rect(GLASS)
gas.append(quad("GasGlass", [(-0.046, 0.0555, fz + 0.0116), (0.046, 0.0555, fz + 0.0116), (0.046, 0.0905, fz + 0.0116), (-0.046, 0.0905, fz + 0.0116)], M["face"],
                uvs=((u0, v0), (u1, v0), (u1, v1), (u0, v1))))
gas.append(turned("GasLampRim", [(0.0082, fz - 0.002), (0.0082, fz + 0.004), (0.0062, fz + 0.005)], 10, M["dark"], at=(0.0665, 0.082, 0.0), axis="z", cap0=False, cap1=False))
gas.append(turned("GasLamp", [(0.0062, fz + 0.002), (0.0056, fz + 0.007), (0.0032, fz + 0.0095)], 10, M["lamp"], at=(0.0665, 0.082, 0.0), axis="z", cap0=False, sharp=60))
gas.append(turned("GasButton", [(0.0092, fz - 0.002), (0.0092, fz + 0.007), (0.0076, fz + 0.0095)], 12, M["dark"], at=(-0.0665, 0.073, 0.0), axis="z", cap0=False))

# (its unions on top, the gas in on the left, out on the right)
UX, PR = 0.052, 0.0135
for k, x in enumerate((-UX, UX)):
    gas.append(turned(f"GasNeck{k}", [(0.0205, 0.112), (0.0205, 0.124), (0.017, 0.1255)], 12, M["steel"], at=(x, 0.0, CZ), cap0=False, cap1=False))
    gas.append(hexnut(f"GasNut{k}", M["steel"], (x, 0.1255, CZ), "y", 0.0235, 0.022))
RX, RZ, TOP, OUT_Y = -0.121, 0.06, 0.272, 0.2
gas.append(tube("GasIn", rounded([(-UX, 0.143, CZ), (-UX, TOP, CZ), (RX, TOP, RZ), (RX, -RISER, RZ)], 0.026, 4), PR, 10, M["paint"]))
gas.append(tube("GasOut", rounded([(UX, 0.143, CZ), (UX, OUT_Y, CZ), (UX, OUT_Y, BT - 0.004)], 0.026, 4), PR, 10, M["paint"]))
gas.append(turned("GasFlange", [(0.026, BT - 0.001), (0.026, BT + 0.004), (0.017, BT + 0.007)], 12, M["steel"], at=(UX, OUT_Y, 0.0), axis="z", cap0=False, cap1=False))
for k, (x, y, z) in enumerate(((-UX, 0.236, CZ), (UX, 0.151, CZ), (RX, 0.23, RZ), (RX, 0.03, RZ))):
    gas.append(turned(f"GasCollar{k}", [(PR, -0.001), (0.0175, 0.001), (0.0175, 0.011), (PR, 0.013)], 10, M["paint"], at=(x, y, z), cap0=False, cap1=False))
# (the meter's cock over its inlet: a steel body, its lever yellow, up along the pipe: open; its notice on the boards between the two pipes)
VY = 0.188
gas.append(turned("GasCock", [(0.0155, -0.04), (0.0195, -0.037), (0.0195, -0.021), (0.0165, -0.018), (0.0215, -0.01), (0.0215, 0.01), (0.0165, 0.018), (0.0195, 0.021), (0.0195, 0.037), (0.0155, 0.04)],
                  8, M["steel"], at=(-UX, VY, CZ), cap0=False, cap1=False, sharp=20))
gas.append(turned("GasCockTop", [(0.0135, CZ + 0.016), (0.0135, CZ + 0.03), (0.0075, CZ + 0.031), (0.0075, CZ + 0.043)], 8, M["steel"], at=(-UX, VY, 0.0), axis="z", cap0=False, sharp=25))
gas.append(lever("GasLever", M["yellow"], (-UX, VY, CZ + 0.034), 0.088, 0.023, 0.005, direction=(0, 1, 0), out=(0, 0, 1), crank=0.01))
u0, v0, u1, v1 = uv_rect(TAG)
tw, th, tx, ty = 0.066, 0.0627, 0.002, 0.236
gas.append(box("GasTagBack", tx - tw / 2, tx + tw / 2, ty - th / 2, ty + th / 2, BT - 0.001, BT + 0.003, M["dark"]))
gas.append(quad("GasTag", [(tx - tw / 2 + 0.001, ty - th / 2 + 0.001, BT + 0.0038), (tx + tw / 2 - 0.001, ty - th / 2 + 0.001, BT + 0.0038),
                           (tx + tw / 2 - 0.001, ty + th / 2 - 0.001, BT + 0.0038), (tx - tw / 2 + 0.001, ty + th / 2 - 0.001, BT + 0.0038)], M["face"],
                uvs=((u0, v0), (u1, v0), (u1, v1), (u0, v1))))
# (yellow tape round the pipe, as gas pipe's marked; the pipe's saddles, down the wall)
gas.append(turned("GasBand", [(PR + 0.0008, -0.03), (PR + 0.0008, 0.03)], 10, M["yellow"], at=(RX, -0.24, RZ), cap0=False, cap1=False))
for k, y in enumerate((-0.092, -0.36, -0.9)):
    if y - 0.02 < -RISER:
        continue
    foot = BT if y > BY0 else 0.0
    gas.append(turned(f"GasClip{k}", [(PR, -0.007), (0.0165, -0.006), (0.0165, 0.006), (PR, 0.007)], 10, M["steel"], at=(RX, y, RZ), cap0=False, cap1=False))
    gas.append(box(f"GasClipFoot{k}", RX - 0.0045, RX + 0.0045, y - 0.005, y + 0.005, foot, RZ - 0.012, M["steel"]))

root = rooted("GasMeter", gas)
t = tris(gas)
print("GAS_TRIS", sum(t.values()), t)
if PREVIEW:
    look((-0.01, 0.03, 0.05), (0.42, 0.28, 0.85))
export_dish(root, gas + [root], OUT, os.path.join(PROJECT, "blender", "gasmeter.blend"), PREVIEW)
print("GASMETER_DONE")
