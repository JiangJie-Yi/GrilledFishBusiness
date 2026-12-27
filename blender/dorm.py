"""Upstairs (二樓員工宿舍, dorm.glb): the old shop's own upper floor, lived in. Item 325 gave it (the owner's, 2026-11-18: 「然後捏個2F小房間，會切換場景，
可以上樓去」), item 339 its things, items 427, 447 the bathroom, item 2015 the balcony; made again whole for item 2031, the owner's 「二樓需大改造，紅空這節不要，
然後欠缺可互動元件。」

Item 2031. The flight of stairs that hung out under the room in its dark box is gone: a house's floor under it all, one slab of one thickness with a
timber edge, and in it an opening with three steps going down into the dark (DormWellVeil the dark, DormWellShell what the game hides those on the
stair with, beneath the floor). The corner the room lacked is filled and its front carried out: one rectangle, x -2.60..1.80, z -3.25..2.50, in three rows
as an old house is laid out:

- behind: where they sleep (three mats, one to each: the bed's head at a low shelf of their own cell, the window over it), the closet at its left with its
  painted doors, the shop's first noren a curtain over the way in; the bathroom at its right, as it was.
- the middle: the tea room as it was (its table, its cushions, the shelf and the television before the bedroom; blender/dormlife.py's things on them), a
  narrow kitchen along the left wall, the stair's opening and the landing at the right.
- the front, along the window: a board floor; the owner's place at its left as a shop's master had (帳場: a low desk behind a lattice, his ledger, his abacus,
  the safe before a screen pasted with the old menu, the radio on it), by it the long brazier the shop began with (長火鉢) and its iron kettle; a plant by the
  window; the washing machine and the towels' rack at the right.

One picture over it all (blender/roomtrim.py: a trim sheet, tints and the corners' shade in the points) and one of what's printed
(scripts/dorm-room-art.mjs: run it first); so all that stands there is two draws, and each wall that's taken away one or two.

- node "Dorm": what stands there, its middle at the tea room's middle, metres. "Tg*": a thing of it the player can click, by itself till the game's merged
  it with the rest. "Mv*": what moves (doors, the curtain, the lamp's string), its origin where it turns or slides from. "Nk*": what one of those living in
  may have on their shelf, as it stands in the first cell (the next ones a mat's width on).
- "DormTable", and over it in winter "DormKotatsu" (a quilt, a board); "DormFan", "DormHeater": summer's and winter's.
- the walls the game takes away as the view's turned round past them (items 426, 447, 1640, 2016): "DormLeftCut", "DormBackCut", "DormRightCut", "DormFrontCut",
  "DormBathCut"; and the closet's own, "DormClosetCut", away with either of the first two.
- empties: "DormLook"; "DormBed0".."DormBed2" (each futon's pillow end, on the mattress, the body along +z); "DormStairTop", "DormStairFoot"; "DormBinSpot";
  "DormBackFace" (the back wall's inner face).

Run:
    node scripts/dorm-room-art.mjs
    blender -b --factory-startup --python blender/dorm.py -- <project path> [preview.png]
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
import roomtrim as T  # noqa: E402
from common import export_dish, fbm, image, mix, pbr, seed, smooth, vnoise  # noqa: E402
from foliage import Foliage, lin as leaf_lin  # noqa: E402
from roomtrim import P, block, card, cloth, lathe, lin, look, pipe, pivot, soft, tube, turned  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
OUT = os.environ.get("DORM_OUT", PROJECT)      # (somewhere else to write to, to look at before it takes the game's place)
seed(339)

ART = os.path.join(PROJECT, "shots", "dorm-room-art")
sheet = bpy.data.images.load(os.path.join(ART, "sheet.png"))
sheet.name = "dorm_print"
sheet.pack()
T.CELLS.update({k: tuple(v) for k, v in json.load(open(os.path.join(ART, "cells.json"))).items()})
fx, fy, fw, fh = T.CELLS["fusuma"]
T.CELLS["fusumaA"], T.CELLS["fusumaB"] = (fx, fy, 218, fh), (fx + 222, fy, 218, fh)

# ---- the room's measure (the game's frame: x right, z to the front, the tea room's middle at the origin)
X0, X1, Z0, Z1, H, WALL, FLOOR = -2.6, 1.8, -3.25, 2.5, 2.4, 0.1, 0.055
RX0, RX1, RZ0, RZ1 = -1.8, 0.9, -1.35, 1.35          # (the tea room's mats)
CX, CZ = -2.12, -1.45                                # (the closet's front; its near end)
SX0, SX1, SZ0, SZ1 = 0.96, 1.75, -0.1, 1.35          # (the stair's opening)
SLAB, DEEP = -0.2, -0.62                             # (the floor's underside; how far down the opening's looked into)
BEDS = [-1.717, -0.910, -0.103]                      # (each futon's middle)
LEFT_CUT, BACK_CUT, RIGHT_CUT, FRONT_CUT, BATH_CUT, CLOSET_CUT = "DormLeftCut", "DormBackCut", "DormRightCut", "DormFrontCut", "DormBathCut", "DormClosetCut"

# ---- what it's made of
T.MATS.update({
    "trim": pbr("DormTrim", (1, 1, 1), tex=T.trim_sheet("dorm_trim"), rough=0.75),
    "print": pbr("DormPrint", (1, 1, 1), tex=sheet, rough=0.8),
    # (their own, known to the game by their names: the lamp's paper, the television's screen and lights, the water, the glass, the mirrors)
    "lamp": pbr("DormLampShade", lin("#fff1d6"), rough=0.9, emit=lin("#ffd9a0"), emit_strength=0.6), "glow": pbr("DormGlow", lin("#ffd9a0"), rough=0.9),
    "screen": pbr("DormScreen", lin("#101521"), rough=0.15), "led": pbr("DormLed", lin("#6dffa0"), rough=0.3), "water": pbr("DormBathWater", lin("#bcd9e2"), rough=0.1),
    "glass": pbr("DormGlass", lin("#dfe9ec"), rough=0.1), "frost": pbr("DormFrosted", lin("#d9e0e1"), rough=0.6), "frostwin": pbr("DormBathWindow", lin("#d9e0e1"), rough=0.6),
    "mirror": pbr("DormMirror", lin("#9fb0b8"), rough=0.05, metal=0.6), "veil": pbr("DormVeil", (0, 0, 0), rough=1.0), "shell": pbr("DormShell", (0, 0, 0), rough=1.0),
})
for nm, band, tint, *sc in (
        ("tatami", "tatami", "#f4ecd6"), ("goza", "tatami", "#e6d3a4"), ("heri", "heri", "#2b3560"), ("heri_r", "heri", "#6b3330"), ("plaster", "plaster", "#f3e4ca"), ("plaster_w", "plaster", "#fffdf6"),
        ("boards", "boards", "#d8ac7c"), ("boards_k", "boards", "#cda077"), ("wood", "wood", "#cf9d6b"), ("post", "wood", "#94633f"), ("beam", "wood", "#7d5132"), ("lacquer", "wood", "#54301e"),
        ("keyaki", "wood", "#b26a3c"), ("hinoki", "wood", "#fff3d8"), ("paper", "paper", "#ffffff", 3), ("paper_w", "paper", "#f3e3c2", 3), ("bathwall", "tiles", "#ffffff"), ("splash", "tiles", "#eef3e6"),
        ("bathfloor", "mosaic", "#ffffff"), ("sheet", "cloth", "#fffcf4", 2), ("futon_b", "kasuri", "#ffffff"), ("futon_p", "blossom", "#ffffff"),
        ("zab_r", "cloth", "#a5483a"), ("zab_b", "cloth", "#3a4f80"), ("zab_o", "cloth", "#5a6b3f"), ("zab_y", "cloth", "#c99a3e"), ("happi", "cloth", "#2e4070"), ("apron", "cloth", "#f3eee2"),
        ("towel", "cloth", "#ecdabc"), ("bathmat", "cloth", "#5a8ba8"), ("noren", "cloth", "#3d5484"), ("kotatsu", "cloth", "#8a3a2e"), ("linen", "cloth", "#e7dcc3"),
        ("dark", "white", "#2a2420"), ("black", "white", "#050404"), ("iron", "white", "#33302f"), ("tea", "white", "#3f5446"), ("cup", "white", "#efe8da"), ("mikan", "white", "#f08a2a"),
        ("tv", "white", "#1c1d22"), ("stbface", "white", "#24565a"), ("mark", "white", "#8a8e96"), ("slipper", "cloth", "#9a7450"), ("flask", "white", "#c8463a"), ("box", "white", "#b8946a"),
        ("frp", "white", "#efeadd"), ("chrome", "white", "#c9ccd0"), ("steel", "white", "#b9c1c4"), ("steel_d", "white", "#8d979b"), ("copper", "white", "#b06a3c"), ("brass", "white", "#c39a4c"),
        ("wcslipper", "white", "#6f8f6c"), ("bottle_b", "white", "#9cc3cf"), ("bottle_g", "white", "#5f8f6a"), ("bottle_w", "white", "#f1efe8"), ("cream", "white", "#eadfc4"), ("mint", "white", "#bfd8cb"),
        ("mint_d", "white", "#8fb0a0"), ("washer", "white", "#eef0ef"), ("washer_d", "white", "#cdd5d7"), ("ash", "white", "#a9a39a"), ("coal", "white", "#2b211d"), 
        ("terra", "white", "#b4683f"), ("soil", "white", "#4a3526"), ("canblue", "white", "#4f86a0"), ("caramel", "white", "#7a3d18"), ("straw", "cloth", "#dcbc7a"),
      ("mesh_r", "white", "#c8463a"), ("rubber", "white", "#3b3f45"), ("trophy", "white", "#d9ae45"), ("pale", "white", "#f4efe4"), ("skin", "white", "#f0d2ae")):
    look(nm, band, tint, *sc)


def wall(name, lo, hi, inner, group, mats=("plaster", "plaster_w"), top=1.98, cell=0.21):
    """a stretch of wall from `lo` to `hi`: its face to the room (`inner`, as roomtrim's SIDES) laid close enough for the shade in its corners, sand to the rail
    at `top` and white over it, its others plain"""
    other = "".join(s for s in "LRDUBF" if s != inner)
    for k, (a, b) in enumerate(((lo[1], min(hi[1], top)), (max(lo[1], top), hi[1]))):
        if b - a > 1e-4:
            block(f"{name}In{k}", (lo[0], a, lo[2]), (hi[0], b, hi[2]), mats[k], group=group, no=other, cell=cell)
    block(f"{name}Out", lo, hi, mats[0], group=group, no=inner + "D")


def ring(name, a0, a1, y0, y1, at, d, axis, w, mat, group=None, sides="LRTB"):
    """a frame of four bars round a hole from (a0, y0) to (a1, y1), `d` its depth either side of `at` (from, to), `w` its bars' width: standing across x (`axis` "x") or z"""
    def bar(nm, a, b, c, e):
        lo, hi = ((a, c, at + d[0]), (b, e, at + d[1])) if axis == "x" else ((at + d[0], c, a), (at + d[1], e, b))
        block(name + nm, lo, hi, mat, group=group)
    if "T" in sides:
        bar("T", a0 - w, a1 + w, y1, y1 + w)
    if "B" in sides:
        bar("B", a0 - w, a1 + w, y0 - w, y0)
    if "L" in sides:
        bar("L", a0 - w, a0, y0, y1)
    if "R" in sides:
        bar("R", a1, a1 + w, y0, y1)


# ---------------------------------------------------------------------------------------------------- the floor
# (its timber edge, one thickness all round, under the balcony too; what's under the mats' and the boards' joints)
SOLE, PROUD = 0.05, 0.015
for nm, lo, hi in (("F", (X0 - WALL - PROUD, SLAB, Z1), (X1 + WALL + PROUD, SOLE, Z1 + WALL + PROUD)), ("B", (X0 - WALL - PROUD, SLAB, Z0 - WALL - PROUD), (X1 + WALL + PROUD, SOLE, Z0)),
                   ("L", (X0 - WALL - PROUD, SLAB, Z0), (X0, SOLE, Z1)), ("R", (X1, SLAB, Z0), (X1 + WALL + PROUD, SOLE, Z1))):
    block(f"DormEdge{nm}", lo, hi, "post", no={"F": "B", "B": "F", "L": "RFB", "R": "LFB"}[nm])
for k, (a, b, c, d) in enumerate(((X0, SX0, Z0, Z1), (SX0, SX1, Z0, SZ0), (SX0, SX1, SZ1, Z1), (SX1, X1, Z0, Z1))):
    block(f"DormUnder{k}", (a, SLAB, c), (b, -0.002, d), "dark", no="LRBF")
CELL = 0.17


def mat_(name, x0, x1, z0, z1, along_x, look_="tatami", hem="heri", y=FLOOR, no="DLRBF"):
    """a mat, a cloth border along each of its long sides"""
    x0, x1, z0, z1 = x0 + 0.003, x1 - 0.003, z0 + 0.003, z1 - 0.003
    if along_x:
        block(name, (x0, 0, z0 + 0.03), (x1, y, z1 - 0.03), look_, no=no, cell=CELL, along="x")
        for k, (p, q) in enumerate(((z0, z0 + 0.03), (z1 - 0.03, z1))):
            block(f"{name}Heri{k}", (x0, 0, p), (x1, y + 0.001, q), hem, no="D", along="x")
    else:
        block(name, (x0 + 0.03, 0, z0), (x1 - 0.03, y, z1), look_, no=no, cell=CELL, along="z")
        for k, (p, q) in enumerate(((x0, x0 + 0.03), (x1 - 0.03, x1))):
            block(f"{name}Heri{k}", (p, 0, z0), (q, y + 0.001, z1), hem, no="D", along="z")


# (the tea room's four and a half, the half mat in the middle, the four turning round it; where they sleep, one each)
for nm, a, b, c, d in (("A", 0.0, 1.8, 0.0, 0.9), ("B", 1.8, 2.7, 0.0, 1.8), ("C", 0.9, 2.7, 1.8, 2.7), ("D", 0.0, 0.9, 0.9, 2.7), ("H", 0.9, 1.8, 0.9, 1.8)):
    mat_(f"DormMat{nm}", RX0 + a, RX0 + b, RZ0 + c, RZ0 + d, (b - a) > (d - c) + 0.01)
MW = (0.3 - CX) / 3
for k in range(3):
    mat_(f"DormMatS{k}", CX + MW * k, CX + MW * (k + 1), Z0, CZ, False)
# (the boards: the kitchen's strip, the front along the window, the landing and either side of the opening; the sills between)
for nm, lo, hi, al, lk in (("K", (X0, 0, RZ0), (RX0 - 0.022, FLOOR, RZ1), "z", "boards_k"), ("F", (X0, 0, RZ1 + 0.022), (X1, FLOOR, Z1), "x", "boards"),
                           ("Back", (RX1 + 0.02, 0, RZ0), (X1, FLOOR, SZ0 - 0.03), "z", "boards"), ("L", (RX1 + 0.02, 0, SZ0 - 0.03), (SX0 - 0.03, FLOOR, RZ1), "z", "boards"),
                           ("R", (SX1 + 0.03, 0, SZ0 - 0.03), (X1, FLOOR, RZ1), "z", "boards"), ("C", (X0, 0, CZ), (CX, FLOOR, RZ0), "x", "boards_k")):
    block(f"DormBoards{nm}", lo, hi, lk, no="DLRBF", along=al, cell=CELL)
for nm, lo, hi in (("R", (RX1 - 0.002, 0, RZ0), (RX1 + 0.02, FLOOR + 0.004, RZ1)), ("K", (RX0 - 0.022, 0, RZ0), (RX0 + 0.002, FLOOR + 0.004, RZ1)),
                   ("F", (X0, 0, RZ1 - 0.002), (SX0 - 0.03, FLOOR + 0.0045, RZ1 + 0.022)), ("B", (CX, 0, CZ), (0.3, FLOOR + 0.006, RZ0 + 0.004))):
    block(f"DormSill{nm}", lo, hi, "post", no="D")

# ---------------------------------------------------------------------------------------------------- the stair's opening
# (three steps, then the dark; its lining as deep as it's looked into, the timber round its rim; a rail along its open side and its front)
RISE, GO = 0.2, 0.22
for k in range(3):
    top = FLOOR - RISE * (k + 1)
    block(f"DormStep{k}", (SX0 + 0.012, top - 0.035, SZ0 + GO * k - 0.02), (SX1 - 0.012, top, SZ0 + GO * (k + 1)), "wood", no="LRB")
    block(f"DormStepNose{k}", (SX0 + 0.013, top - 0.028, SZ0 + GO * (k + 1)), (SX1 - 0.013, top + 0.003, SZ0 + GO * (k + 1) + 0.014), "lacquer", no="LRB")
    block(f"DormStepBack{k}", (SX0 + 0.012, top, SZ0 + GO * k - 0.004), (SX1 - 0.012, top + RISE - 0.036, SZ0 + GO * k + 0.004), "beam", no="LRUDB")
for nm, lo, hi, no in (("L", (SX0 - 0.03, SLAB, SZ0 - 0.03), (SX0, FLOOR + 0.007, SZ1 + 0.022), "D"), ("R", (SX1, SLAB, SZ0 - 0.03), (SX1 + 0.03, FLOOR + 0.007, SZ1 + 0.022), "D"),
                       ("B", (SX0, SLAB, SZ0 - 0.03), (SX1, FLOOR + 0.0065, SZ0), "D"), ("F", (SX0, SLAB, SZ1), (SX1, FLOOR + 0.0065, SZ1 + 0.022), "D")):
    block(f"DormWellRim{nm}", lo, hi, "post", no=no)
for nm, lo, hi, side in (("L", (SX0 - 0.01, DEEP, SZ0), (SX0, SLAB, SZ1), "R"), ("R", (SX1, DEEP, SZ0), (SX1 + 0.01, SLAB, SZ1), "L"),
                         ("B", (SX0, DEEP, SZ0 - 0.01), (SX1, SLAB, SZ0), "F"), ("F", (SX0, DEEP, SZ1), (SX1, SLAB, SZ1 + 0.01), "B")):
    block(f"DormWellWall{nm}", lo, hi, "lacquer", no="".join(s for s in "LRDUBF" if s != side))
block("DormWellDark", (SX0, DEEP - 0.01, SZ0), (SX1, DEEP, SZ1), "black", no="LRDBF")
for k in range(5):
    y = SLAB - 0.03 - 0.075 * k
    block(f"DormVeil{k}", (SX0 + 0.001, y - 0.001, SZ0 + 0.001), (SX1 - 0.001, y, SZ1 - 0.001), "veil", no="LRDBF", group="DormWellVeil")
block("DormShellBox", (SX0 - 0.045, -1.95, SZ0 - 0.045), (SX1 + 0.045, SLAB, 2.1), "shell", no="U", group="DormWellShell")
for k, z in enumerate((SZ0 + 0.03, (SZ0 + SZ1) / 2, SZ1 + 0.045)):
    block(f"DormRailPost{k}", (SX0 - 0.06, FLOOR, z - 0.025), (SX0 - 0.01, 0.6, z + 0.025), "lacquer", no="DU")
soft("DormRail", (SX0 - 0.065, 0.585, SZ0), (SX0 - 0.005, 0.64, SZ1 + 0.075), "lacquer", r=0.02)
soft("DormRailF", (SX0 - 0.004, 0.585, SZ1 + 0.015), (X1 - 0.001, 0.64, SZ1 + 0.075), "lacquer", r=0.02)
block("DormRailPostF", (X1 - 0.052, FLOOR, SZ1 + 0.02), (X1 - 0.002, 0.6, SZ1 + 0.07), "lacquer", no="DU")
for k in range(5):
    block(f"DormRailBarF{k}", (SX0 + 0.1 + 0.138 * k, FLOOR, SZ1 + 0.035), (SX0 + 0.12 + 0.138 * k, 0.6, SZ1 + 0.055), "post", no="DU")
for k in range(8):
    z = SZ0 + 0.12 + 0.165 * k
    if abs(z - (SZ0 + SZ1) / 2) > 0.05:
        block(f"DormRailBar{k}", (SX0 - 0.045, FLOOR, z - 0.01), (SX0 - 0.025, 0.6, z + 0.01), "post", no="DU")
# (slippers at the stair's head, two pairs, toes to the room)
for k, x in enumerate((RX1 + 0.18, RX1 + 0.5)):
    for sd in (-1, 1):
        soft(f"DormSlipper{k}{sd}", (x + sd * 0.055 - 0.04, FLOOR, SZ0 - 0.36), (x + sd * 0.055 + 0.04, FLOOR + 0.025, SZ0 - 0.14), "slipper", r=0.012, segs=1, no="D")

# ---------------------------------------------------------------------------------------------------- the walls
RAIL0, RAIL1 = 1.98, 2.04
# (behind the beds, round their window)
WX0, WX1, WY0, WY1 = -1.485, -0.335, 0.78, 1.66
wall("DormBackA", (X0 - WALL, SOLE, Z0 - WALL), (WX0, H, Z0), "F", BACK_CUT)
wall("DormBackB", (WX1, SOLE, Z0 - WALL), (0.3, H, Z0), "F", BACK_CUT)
wall("DormBackU", (WX0, SOLE, Z0 - WALL), (WX1, WY0, Z0), "F", BACK_CUT)
wall("DormBackO", (WX0, WY1, Z0 - WALL), (WX1, H, Z0), "F", BACK_CUT)
# (behind the landing and the television: the bathroom's doorway in it)
BD0, BD1, BDH = 1.0, 1.72, 1.85
wall("DormBathWallL", (0.3, SOLE, RZ0 - WALL), (BD0 - 0.04, H, RZ0), "F", BACK_CUT)
wall("DormBathWallR", (BD1 + 0.04, SOLE, RZ0 - WALL), (X1 + WALL, H, RZ0), "F", BACK_CUT)
wall("DormBathWallT", (BD0 - 0.04, BDH + 0.05, RZ0 - WALL), (BD1 + 0.04, H, RZ0), "F", BACK_CUT)
# (the left one, the kitchen's window in it)
KW0, KW1, KY0, KY1 = 0.02, 0.70, 0.80, 1.16
wall("DormLeftA", (X0 - WALL, SOLE, Z0), (X0, H, KW0), "R", LEFT_CUT)
wall("DormLeftB", (X0 - WALL, SOLE, KW1), (X0, H, Z1), "R", LEFT_CUT)
wall("DormLeftU", (X0 - WALL, SOLE, KW0), (X0, KY0, KW1), "R", LEFT_CUT)
wall("DormLeftO", (X0 - WALL, KY1, KW0), (X0, H, KW1), "R", LEFT_CUT)
# (the front, its wide low window: there only with the view on some other side of the room)
FX0, FX1, FP = -1.95, -0.23, Z1 + 0.03
wall("DormFrontA", (X0 - WALL, SOLE, Z1), (FX0, H, Z1 + WALL), "B", FRONT_CUT)
wall("DormFrontB", (FX1, SOLE, Z1), (X1 + WALL, H, Z1 + WALL), "B", FRONT_CUT)
wall("DormFrontU", (FX0, SOLE, Z1), (FX1, WY0, Z1 + WALL), "B", FRONT_CUT)
wall("DormFrontO", (FX0, WY1, Z1), (FX1, H, Z1 + WALL), "B", FRONT_CUT)
# (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」: the right one low by the stair's opening and on to the front; its full height back by the landing, where two
# glazed sliding doors go out to the balcony: the back one stood still in its outer groove, the front one (DormBalconyDoor, a piece of its own) slid back
# over it, the way out 0.6 wide by the stair's head)
QD0, QDM, QD1, QDH = RZ0 + 0.03, RZ0 + 0.65, -0.1, 1.86
QDP = QD1 + 0.05
wall("DormRightLow", (X1, SOLE, QDP), (X1 + WALL, 0.9, Z1), "L", RIGHT_CUT)
block("DormRightCap", (X1 - 0.012, 0.9, QDP), (X1 + WALL + 0.012, 0.93, Z1 + 0.004), "post", group=RIGHT_CUT)
block("DormRightT", (X1, QDH + 0.06, RZ0), (X1 + WALL, H, QD1), "plaster_w", group=RIGHT_CUT)
block("DormRightBk", (X1, SOLE, RZ0), (X1 + WALL, QDH + 0.06, QD0 - 0.02), "plaster", group=RIGHT_CUT)
for nm, lo, hi in (("Post", (X1 - 0.008, SOLE, QD1 - 0.001), (X1 + WALL + 0.008, H + 0.004, QDP)), ("Jamb", (X1 - 0.008, SOLE, QD0 - 0.02), (X1 + WALL + 0.008, QDH + 0.001, QD0 + 0.001)),
                   ("Head", (X1 - 0.012, QDH, QD0 - 0.03), (X1 + WALL + 0.012, QDH + 0.06, QD1)), ("Sill", (X1 - 0.012, 0.002, QD0), (X1 + WALL + 0.03, FLOOR + 0.01, QD1 + 0.002)),
                   ("Track", (X1 + 0.047, FLOOR + 0.01, QD0), (X1 + 0.053, FLOOR + 0.016, QD1)), ("TrimTop", (X1 - 0.02, 2.13, RZ0), (X1, 2.17, QD1))):
    block(f"DormBalcony{nm}", lo, hi, "post", group=RIGHT_CUT)


def glazed(tag, x, z0, z1, group):
    """one of the doors to the balcony: its frame, a board panel low in it, two panes over that with a bar across the upper one"""
    y0, y1, w = FLOOR + 0.017, QDH - 0.004, 0.042
    a, b = x - 0.013, x + 0.013
    for nm, lo, hi in (("A", (a, y0, z0), (b, y1, z0 + w)), ("Z", (a, y0, z1 - w), (b, y1, z1)), ("B", (a + 0.001, y0, z0 + w), (b - 0.001, y0 + 0.06, z1 - w)),
                       ("T", (a + 0.001, y1 - w, z0 + w), (b - 0.001, y1, z1 - w)), ("M", (a + 0.001, 0.56, z0 + w), (b - 0.001, 0.61, z1 - w))):
        block(f"DormGlazed{tag}{nm}", lo, hi, "wood", group=group)
    block(f"DormGlazed{tag}Panel", (x - 0.006, y0 + 0.06, z0 + w), (x + 0.006, 0.56, z1 - w), "wood", group=group, along="y")
    block(f"DormGlazed{tag}Bar", (x - 0.007, 1.2, z0 + w), (x + 0.007, 1.216, z1 - w), "wood", group=group)
    block(f"DormGlazed{tag}Pane", (x - 0.002, 0.61, z0 + w), (x + 0.002, y1 - w, z1 - w), "glass", group=group)


glazed("Back", X1 + 0.068, QD0, QDM, RIGHT_CUT)
glazed("Front", X1 + 0.032, QDM - 0.042, QD1, "DormBalconyDoor")
# (its pull, as the bathroom's further on, at the height of a hand of those living here (item 2026's, who slide it): over their heads, where a grown-up's would be)
for sd in (-1, 1):
    block(f"DormBalconyPull{sd}", (X1 + 0.032 + sd * 0.0155 - 0.0025, 0.507, QD1 - 0.031), (X1 + 0.032 + sd * 0.0155 + 0.0025, 0.607, QD1 - 0.011), "iron", group="DormBalconyDoor")

# (its timbers, the house's posts and rails standing a little proud of the plaster as an old one's do; the skirting; the walls' tops)
B = 0.014
for nm, x0, x1 in (("A", CX - 0.08, CX), ("B", WX0 - 0.085, WX0 - 0.002), ("C", WX1 + 0.002, WX1 + 0.085), ("D", 0.215, 0.298)):
    block(f"DormPostBack{nm}", (x0, FLOOR, Z0), (x1, H, Z0 + B), "post", no="DB", group=BACK_CUT)
for nm, x0, x1 in (("E", 0.302, 0.372), ("F", X1 - 0.03, X1 - 0.002)):
    block(f"DormPostBath{nm}", (x0, FLOOR, RZ0), (x1, H, RZ0 + B), "post", no="DB", group=BACK_CUT)
for nm, z0, z1 in (("A", -0.585, -0.505), ("B", 1.24, 1.32), ("C", Z1 - 0.082, Z1 - 0.002)):
    block(f"DormPostLeft{nm}", (X0, FLOOR, z0), (X0 + B, H, z1), "post", no="DL", group=LEFT_CUT)
for nm, x0, x1 in (("A", FX0 - 0.085, FX0 - 0.002), ("B", FX1 + 0.002, FX1 + 0.085), ("C", 0.9, 0.98)):
    block(f"DormPostFront{nm}", (x0, FLOOR, Z1 - B), (x1, H, Z1), "post", no="DF", group=FRONT_CUT)
for nm, lo, hi, g in (("Back", (CX, RAIL0, Z0), (0.3, RAIL1, Z0 + 0.024), BACK_CUT), ("Bath", (0.3, RAIL0, RZ0), (X1 - 0.021, RAIL1, RZ0 + 0.024), BACK_CUT),
                      ("Left", (X0, RAIL0, RZ0), (X0 + 0.024, RAIL1, Z1), LEFT_CUT), ("Front", (X0, RAIL0, Z1 - 0.024), (X1, RAIL1, Z1), FRONT_CUT),
                      ("BackFoot", (CX, FLOOR, Z0), (0.3, 0.13, Z0 + 0.011), BACK_CUT), ("BathFoot", (0.3, FLOOR, RZ0), (BD0 - 0.045, 0.13, RZ0 + 0.011), BACK_CUT),
                      ("BathFootR", (BD1 + 0.045, FLOOR, RZ0), (X1, 0.13, RZ0 + 0.011), BACK_CUT), ("LeftFoot", (X0, FLOOR, 1.32), (X0 + 0.011, 0.13, Z1), LEFT_CUT),
                      ("FrontFoot", (X0, FLOOR, Z1 - 0.011), (X1, 0.13, Z1), FRONT_CUT)):
    block(f"DormTrim{nm}", lo, hi, "post", group=g)
for nm, lo, hi, g in (("Back", (X0 - WALL - 0.006, H, Z0 - WALL - 0.006), (0.302, H + 0.03, Z0 + 0.006), BACK_CUT), ("Bath", (0.396, H, RZ0 - WALL - 0.004), (X1 + WALL + 0.004, H + 0.03, RZ0 + 0.006), BACK_CUT),
                      ("Left", (X0 - WALL - 0.006, H, Z0 + 0.006), (X0 + 0.006, H + 0.03, Z1 + WALL + 0.006), LEFT_CUT), ("Right", (X1 - 0.006, H + 0.0005, RZ0 + 0.006), (X1 + WALL + 0.006, H + 0.03, QDP + 0.006), RIGHT_CUT),
                      ("Front", (X0 + 0.006, H, Z1 - 0.006), (X1 + WALL + 0.006, H + 0.03, Z1 + WALL + 0.006), FRONT_CUT)):
    block(f"DormCap{nm}", lo, hi, "beam", group=g)

# ---- the front window: four shoji shut, the day through their paper; a sill
ring("DormFrontWin", FX0, FX1, WY0, WY1, Z1, (-0.03, WALL - 0.01), "x", 0.05, "post", FRONT_CUT, "LRT")
block("DormFrontSill", (FX0 - 0.07, WY0 - 0.035, Z1 - 0.06), (FX1 + 0.07, WY0, Z1 + WALL - 0.01), "post", group=FRONT_CUT)


def shoji(tag, x0, x1, y0, y1, z, group, nx=3, ny=5, back=False):
    """one sliding screen, `z` its paper's face: its frame and its lattice on the room's side of the paper"""
    s = -1 if back else 1
    def bar(nm, a, b, c, d, t0, t1, m="wood"):
        block(f"{tag}{nm}", (a, c, min(z + s * t0, z + s * t1)), (b, d, max(z + s * t0, z + s * t1)), m, group=group)
    bar("Paper", x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, -0.004, 0.0, "paper")
    bar("T", x0, x1, y1 - 0.026, y1, -0.007, 0.013)
    bar("B", x0, x1, y0, y0 + 0.034, -0.007, 0.013)
    bar("L", x0, x0 + 0.022, y0 + 0.034, y1 - 0.026, -0.0065, 0.0125)
    bar("R", x1 - 0.022, x1, y0 + 0.034, y1 - 0.026, -0.0065, 0.0125)
    for k in range(1, nx):
        x = x0 + (x1 - x0) * k / nx
        bar(f"V{k}", x - 0.0055, x + 0.0055, y0 + 0.034, y1 - 0.026, 0.0, 0.0085)
    for k in range(1, ny):
        y = y0 + (y1 - y0) * k / ny
        bar(f"H{k}", x0 + 0.022, x1 - 0.022, y - 0.0055, y + 0.0055, 0.0, 0.0075)


FW = (FX1 - FX0) / 4
for k in range(4):
    shoji(f"DormFrontShoji{k}", FX0 + FW * k - (0.012 if k % 2 else 0), FX0 + FW * (k + 1) + (0.012 if k % 2 else 0), WY0, WY1, FP + (0.0 if k % 2 else 0.021), FRONT_CUT, back=True)
# ---- the window over the beds: the frame and its sill, glazed sashes outside, the shoji (Mv: the game slides each) inside. What's seen through it the game's
ring("DormWindow", WX0, WX1, WY0, WY1, Z0, (-WALL, 0.03), "x", 0.05, "post", BACK_CUT, "LRT")
block("DormWindowSill", (WX0 - 0.07, WY0 - 0.035, Z0 - WALL), (WX1 + 0.07, WY0, Z0 + 0.075), "post", group=BACK_CUT)
PW = (WX1 - WX0) / 2 + 0.018
for k in range(2):
    a = WX0 + (0 if k == 0 else (WX1 - WX0) - PW)
    ring(f"DormSash{k}", a + 0.018, a + PW - 0.018, WY0 + 0.018, WY1 - 0.018, Z0 - 0.068 + 0.014 * k, (0.0, 0.012), "x", 0.018, "wood", f"MvSash{k}")
    block(f"DormSashBar{k}", (a + 0.018, 1.212, Z0 - 0.066 + 0.014 * k), (a + PW - 0.018, 1.226, Z0 - 0.058 + 0.014 * k), "wood", group=f"MvSash{k}")
    shoji(f"DormShoji{k}", a, a + PW, WY0, WY1, Z0 + (0.012 if k else -0.014), f"MvShoji{k}", nx=3, ny=5)

# ---------------------------------------------------------------------------------------------------- the closet (oshiire), at the bedroom's left
# (its near end a wall of the tea room's; a small one over its doors, two little doors of its top cupboard in it; the futons on its shelf, one set to each and one
# over; under it boxes, a suitcase, what's out of season in its bag. Its two sliding doors, one picture across them (Mv))
block("DormClosetEndF", (X0, FLOOR, CZ), (CX - 0.08, RAIL0, CZ + 0.03), "plaster", group=CLOSET_CUT, no="DLR", cell=0.3)
block("DormClosetEndT", (X0, RAIL0, CZ), (CX - 0.08, H, CZ + 0.03), "plaster_w", group=CLOSET_CUT, no="DLR", cell=0.3)
block("DormClosetPost", (CX - 0.08, FLOOR, CZ - 0.01), (CX, H, CZ + 0.044), "post", group=CLOSET_CUT, no="D")
block("DormClosetRail", (X0, RAIL0, CZ + 0.03), (CX - 0.08, RAIL1, CZ + 0.05), "post", group=CLOSET_CUT)
block("DormClosetCapE", (X0 + 0.006, H + 0.0005, CZ - 0.016), (CX + 0.006, H + 0.03, CZ + 0.05), "beam", group=CLOSET_CUT)
block("DormClosetCapF", (CX - 0.04, H + 0.0005, Z0 + 0.006), (CX + 0.006, H + 0.03, CZ - 0.016), "beam", group=CLOSET_CUT)
block("DormClosetHead", (CX - 0.075, 1.80, Z0), (CX + 0.008, 1.86, CZ - 0.01), "post", group=CLOSET_CUT)
block("DormClosetSill", (CX - 0.075, FLOOR - 0.01, Z0), (CX + 0.004, FLOOR + 0.022, CZ - 0.01), "post", no="D")
block("DormClosetTopRail", (CX - 0.045, 2.30, Z0), (CX + 0.004, H, CZ - 0.01), "post", group=CLOSET_CUT)
for k in range(2):
    a = Z0 + 0.003 + 0.893 * k
    block(f"DormTopDoor{k}", (CX - 0.032, 1.876, a + 0.018), (CX - 0.02, 2.284, a + 0.875), "paper_w", group=CLOSET_CUT, along="z")
    ring(f"DormTopDoorF{k}", a + 0.018, a + 0.873, 1.878, 2.282, CX - 0.034, (0.0, 0.018), "z", 0.018, "lacquer", CLOSET_CUT)
    block(f"DormTopDoorP{k}", (CX - 0.02, 2.06, a + (0.8 if k == 0 else 0.045)), (CX - 0.0165, 2.1, a + (0.84 if k == 0 else 0.085)), "iron", group=CLOSET_CUT)
block("DormClosetFloor", (X0, 0, Z0), (CX - 0.075, FLOOR + 0.012, CZ), "boards_k", no="DLRBF", along="z", cell=CELL)
block("DormClosetShelf", (X0, 0.80, Z0), (CX - 0.085, 0.835, CZ), "wood", along="z", no="LBF")
block("DormClosetCeil", (X0, 1.80, Z0), (CX - 0.075, 1.82, CZ), "wood", along="z", no="LBFU", group=CLOSET_CUT)
for k in range(4):
    # (a set: the mattress folded in three, the quilt in four, the pillow on the top one of each pile)
    z0 = Z0 + 0.06 + 0.72 * (k // 2) + (k % 2) * 0.012
    y0 = 0.836 + 0.262 * (k % 2)
    g = f"DormSet{k}"
    for j in range(3):
        soft(f"DormSetM{k}{j}", (X0 + 0.03 + 0.004 * j, y0 + 0.043 * j, z0 + 0.003 * j), (CX - 0.10, y0 + 0.043 * (j + 1) - 0.002, z0 + 0.62), "sheet", r=0.018, segs=1, group=g, no="D")
    soft(f"DormSetQ{k}", (X0 + 0.035, y0 + 0.13, z0 + 0.01), (CX - 0.098, y0 + 0.258, z0 + 0.61), "futon_b" if k % 2 == 0 else "futon_p", r=0.04, group=g, no="D", bulge=0.008)
for k in range(2):
    soft(f"DormSetPillow{k}", (X0 + 0.06, 1.361, Z0 + 0.13 + 0.72 * k), (CX - 0.13, 1.45, Z0 + 0.53 + 0.72 * k), "sheet", r=0.03, group=f"DormSet{k * 2 + 1}", no="D", bulge=0.012)
soft("DormClosetSpare", (X0 + 0.04, 0.836, CZ - 0.27), (CX - 0.12, 0.98, CZ - 0.03), "zab_y", r=0.03, no="D")
for k, (z, h, c) in enumerate(((Z0 + 0.05, 0.34, "box"), (Z0 + 0.46, 0.28, "box"))):
    block(f"DormClosetBox{k}", (X0 + 0.03, FLOOR + 0.012, z), (CX - 0.13, FLOOR + 0.012 + h, z + 0.38), c, no="D")
    block(f"DormClosetTape{k}", (X0 + 0.028, FLOOR + 0.012, z + 0.165), (CX - 0.128, FLOOR + 0.0135 + h, z + 0.215), "linen", no="DL")
soft("DormClosetCase", (X0 + 0.05, FLOOR + 0.012, CZ - 0.86), (CX - 0.15, FLOOR + 0.40, CZ - 0.62), "zab_r", r=0.03, no="D")
soft("DormClosetCaseGrip", (X0 + 0.16, FLOOR + 0.40, CZ - 0.76), (X0 + 0.28, FLOOR + 0.43, CZ - 0.72), "lacquer", r=0.008, segs=1, no="D")
# (what's out of season in its cloth bag, tied at the top)
lathe("DormClosetBag", X0 + 0.21, FLOOR + 0.012, CZ - 0.33, [(0.15, 0.0), (0.17, 0.08), (0.165, 0.32), (0.11, 0.44), (0.03, 0.49), (0.055, 0.54)], "linen", 14, sz=1.15)
DOOR_L, DOOR_Y0, DOOR_Y1 = 0.905, FLOOR + 0.024, 1.802
for k, nm in enumerate("AB"):
    x = CX - 0.022 - 0.028 * k
    z0 = Z0 + 0.0 + (CZ - 0.01 - Z0 - DOOR_L) * k
    g = f"MvFusuma{nm}"
    block(f"DormFusuma{nm}", (x - 0.008, DOOR_Y0 + 0.02, z0 + 0.018), (x + 0.007, DOOR_Y1 - 0.02, z0 + DOOR_L - 0.018), "paper_w", group=g, along="y")
    card(f"DormFusumaArt{nm}", "R", x + 0.0082, (z0 + DOOR_L - 0.018, z0 + 0.018), (DOOR_Y0 + 0.02, DOOR_Y1 - 0.02), f"fusuma{'BA'[k]}", group=g)
    ring(f"DormFusumaF{nm}", z0 + 0.022, z0 + DOOR_L - 0.022, DOOR_Y0 + 0.022, DOOR_Y1 - 0.022, x, (-0.0115, 0.0115), "z", 0.022, "lacquer", g)
    z = z0 + (0.10 if k == 0 else DOOR_L - 0.10)
    block(f"DormFusumaPull{nm}", (x + 0.0083, 0.86, z - 0.026), (x + 0.0125, 0.93, z + 0.026), "iron", group=g, no="L")

# ---------------------------------------------------------------------------------------------------- where they sleep
# (a low shelf along the wall at their heads, a cell to each (Tg: whose it is); a little screen between one pillow and the next, taken away by the game where a quilt's let out over two)
NZ, NY = Z0 + 0.16, 0.48
block("DormNookTop", (CX, NY - 0.02, Z0 + 0.011), (0.298, NY, NZ + 0.006), "wood", no="B")
block("DormNookMid", (CX, 0.265, Z0 + 0.011), (0.298, 0.279, NZ - 0.006), "wood", no="B")
block("DormNookBack", (CX, FLOOR, Z0 + 0.0115), (0.298, NY - 0.02, Z0 + 0.016), "lacquer", no="BDLR", cell=0.4)
for k in range(4):
    x = CX + MW * k
    a, b = (x, x + 0.018) if k == 0 else (x - 0.02, x - 0.002) if k == 3 else (x - 0.009, x + 0.009)
    block(f"DormNookSide{k}", (a, FLOOR, Z0 + 0.0112), (b, NY - 0.02, NZ), "wood", no="BD")
    if 0 < k < 3:
        block(f"DormScreenPaper{k}", (x - 0.004, FLOOR + 0.03, NZ + 0.012), (x + 0.004, 0.40, NZ + 0.27), "paper", no="D", group=f"DormPillowScreen{k - 1}")
        ring(f"DormScreenF{k}", NZ + 0.014, NZ + 0.268, FLOOR + 0.02, 0.402, x, (-0.008, 0.008), "z", 0.018, "lacquer", f"DormPillowScreen{k - 1}")
for k in range(3):
    # (a paper lamp to each, at the pillow's left; lit, the game's glow over its shade)
    x = CX + MW * k + 0.11
    block(f"DormBedLampFoot{k}", (x - 0.045, NY, Z0 + 0.045), (x + 0.045, NY + 0.012, Z0 + 0.135), "lacquer", no="D")
    lathe(f"DormBedLamp{k}", x, NY + 0.012, Z0 + 0.09, [(0.038, 0.0), (0.041, 0.01), (0.041, 0.105), (0.034, 0.12)], "paper_w", 10)
    lathe(f"DormBedGlow{k}", x, NY + 0.014, Z0 + 0.09, [(0.0395, 0.0), (0.0425, 0.01), (0.0425, 0.103), (0.036, 0.119)], "glow", 10, group=f"GlowBed{k}")
# (the beam over the way in, the noren hung from a rail under it, clear of the shelf and the set before it; drawn open, each half gathered to its side by the game)
CUZ = -1.4
block("DormBeam", (CX, 1.80, -1.435), (0.298, 1.86, -1.365), "post")
tube("DormCurtainRail", CUZ, 1.772, CX + 0.02, 0.285, 0.009, "iron", 8, axis="x")
for k, x in enumerate((CX + 0.05, -0.91, 0.255)):
    block(f"DormCurtainHook{k}", (x - 0.006, 1.772, CUZ - 0.006), (x + 0.006, 1.80, CUZ + 0.006), "iron", no="UD")
CW = (0.27 - CX - 0.04) / 2
for k, nm in enumerate("LR"):
    x0 = CX + 0.03 + CW * k
    folds = 7
    cloth(f"DormCurtain{nm}", lambda a, b, x0=x0: (x0 + CW * a, 0.2 + (1.765 - 0.2) * b, CUZ + (0.024 - 0.008 * b) * math.sin(a * folds * 2 * math.pi)), folds * 4, 5, "noren", group=f"MvCurtain{nm}", cell="noren")
# (on the wall: a scroll at the left of the window, the print of the first big fish the owner served at its right)
card("DormScroll", "F", Z0 + 0.0125, (-1.93, -1.70), (0.66, 1.42), "scroll", group=BACK_CUT)
for k, y in enumerate((0.655, 1.415)):
    tube(f"DormScrollRod{k}", Z0 + 0.016, y + 0.006, -1.95, -1.68, 0.008, "lacquer", 8, group=BACK_CUT, axis="x")
ring("DormGyotakuF", -0.21, 0.17, 1.02, 1.33, Z0 + 0.002, (0.0, 0.016), "x", 0.018, "lacquer", BACK_CUT)
card("DormGyotaku", "F", Z0 + 0.008, (-0.21, 0.17), (1.02, 1.33), "gyotaku", group=BACK_CUT)

# ---- what one of those living in may have on their shelf (Nk: as it stands in the first cell; the game puts each one's own there)
def nook(item):
    return f"Nk{item}"


a = CX + 0.018
for nm, x0, w, h, s0, s1 in (("Books", 0.03, 0.30, 0.165, 0.0, 0.62), ("BooksB", 0.03, 0.17, 0.15, 0.62, 0.97)):
    x_, y_, w_, h_ = T.CELLS["spines"]
    T.CELLS[f"spines{nm}"] = (x_ + w_ * s0, y_, w_ * (s1 - s0), h_)
    block(f"Nk{nm}Body", (a + x0, 0.279, Z0 + 0.03), (a + x0 + w, 0.279 + h, Z0 + 0.135), "paper_w", group=nook(nm), no="DF")
    card(f"Nk{nm}Spines", "F", Z0 + 0.135, (a + x0, a + x0 + w), (0.279, 0.279 + h), f"spines{nm}", group=nook(nm))


def thing(nm, x0, y0, z0, w, h, d, cell_, side, tilt=0.0):
    """a small box of something, its front from the printed sheet"""
    os_ = [block(f"Nk{nm}Box", (a + x0, y0, Z0 + z0), (a + x0 + w, y0 + h, Z0 + z0 + d), side, group=nook(nm), no="DF"),
           card(f"Nk{nm}Face", "F", Z0 + z0 + d, (a + x0, a + x0 + w), (y0, y0 + h), cell_, group=nook(nm))]
    if tilt:
        for o in os_:
            turned(o, (a + x0, y0, Z0 + z0 + d), "x", tilt)


thing("Player", 0.42, 0.279, 0.05, 0.19, 0.115, 0.07, "player", "steel")
thing("Handheld", 0.40, NY, 0.06, 0.15, 0.075, 0.018, "handheld", "mesh_r", -18)
thing("Facepack", 0.45, 0.279, 0.05, 0.11, 0.092, 0.05, "facepack", "pale")
thing("Goal", 0.24, NY, 0.03, 0.13, 0.13, 0.008, "sutra", "lacquer", -10)
thing("Postcard", 0.26, NY, 0.04, 0.12, 0.086, 0.004, "postcard", "pale", -14)
thing("Cat", 0.24, NY, 0.03, 0.12, 0.12, 0.012, "catpic", "lacquer", -10)
card("NkPennantArt", "F", Z0 + 0.0135, (a + 0.27, a + 0.55), (0.555, 0.695), "pennant", group=nook("Pennant"))
for k, x in enumerate((0.45, 0.60)):
    tube(f"NkBellWeight{k}", a + x, 0.279 + 0.036, Z0 + 0.05, Z0 + 0.085, 0.035, "rubber", 8, group=nook("Bells"))
    tube(f"NkBellWeightB{k}", a + x, 0.279 + 0.036, Z0 + 0.115, Z0 + 0.145, 0.035, "rubber", 8, group=nook("Bells"))
    tube(f"NkBellBar{k}", a + x, 0.279 + 0.036, Z0 + 0.08, Z0 + 0.12, 0.012, "chrome", 6, group=nook("Bells"))
lathe("NkBall", a + 0.36, FLOOR, Z0 + 0.09, [(0.02, 0.0), (0.05, 0.015), (0.062, 0.05), (0.05, 0.088), (0.02, 0.102)], "pale", 10, group=nook("Ball"))
soft("NkMitt", (a + 0.43, FLOOR, Z0 + 0.03), (a + 0.60, FLOOR + 0.07, Z0 + 0.145), "terra", r=0.025, group=nook("Ball"), no="D")
lathe("NkCupCup", a + 0.30, NY, Z0 + 0.09, [(0.03, 0.0), (0.03, 0.03), (0.045, 0.045), (0.045, 0.085), (0.036, 0.085), (0.034, 0.05)], "trophy", 10, group=nook("Cup"))
soft("NkCupFoot", (a + 0.262, NY, Z0 + 0.052), (a + 0.338, NY + 0.014, Z0 + 0.128), "lacquer", r=0.004, segs=1, group=nook("Cup"), no="D")
lathe("NkSakeBottle", a + 0.44, NY, Z0 + 0.085, [(0.03, 0.0), (0.036, 0.02), (0.034, 0.075), (0.014, 0.10), (0.012, 0.13), (0.02, 0.14)], "tea", 10, group=nook("Sake"))
lathe("NkSakeCup", a + 0.52, NY, Z0 + 0.10, [(0.012, 0.0), (0.026, 0.028), (0.021, 0.028), (0.008, 0.008)], "cup", 10, group=nook("Sake"))
soft("NkBearBody", (a + 0.42, NY, Z0 + 0.05), (a + 0.52, NY + 0.09, Z0 + 0.13), "terra", r=0.032, segs=1, group=nook("Bear"), no="D", tint="#c99264")
soft("NkBearHead", (a + 0.42, NY + 0.082, Z0 + 0.045), (a + 0.52, NY + 0.165, Z0 + 0.13), "terra", r=0.034, segs=1, group=nook("Bear"), tint="#c99264")
for sd in (-1, 1):
    soft(f"NkBearEar{sd}", (a + 0.47 + sd * 0.036 - 0.014, NY + 0.15, Z0 + 0.075), (a + 0.47 + sd * 0.036 + 0.014, NY + 0.18, Z0 + 0.095), "terra", r=0.01, segs=1, group=nook("Bear"), tint="#a87345")
    block(f"NkBearEye{sd}", (a + 0.47 + sd * 0.017 - 0.005, NY + 0.118, Z0 + 0.1302), (a + 0.47 + sd * 0.017 + 0.005, NY + 0.13, Z0 + 0.1315), "dark", group=nook("Bear"), no="B")
soft("NkBearNose", (a + 0.458, NY + 0.094, Z0 + 0.125), (a + 0.482, NY + 0.112, Z0 + 0.136), "pale", r=0.004, segs=1, group=nook("Bear"))
soft("NkKnifeCase", (a + 0.03, FLOOR, Z0 + 0.04), (a + 0.36, FLOOR + 0.055, Z0 + 0.135), "lacquer", r=0.01, segs=1, group=nook("Knives"), no="D")
for k in range(2):
    block(f"NkKnifeClasp{k}", (a + 0.09 + 0.18 * k, FLOOR + 0.02, Z0 + 0.135), (a + 0.115 + 0.18 * k, FLOOR + 0.045, Z0 + 0.139), "brass", group=nook("Knives"), no="B")
soft("NkBagBody", (a + 0.40, FLOOR, Z0 + 0.03), (a + 0.70, FLOOR + 0.16, Z0 + 0.15), "canblue", r=0.05, group=nook("Bag"), no="D")
pipe("NkBagStrap", [(a + 0.47, FLOOR + 0.13, Z0 + 0.155), (a + 0.49, FLOOR + 0.19, Z0 + 0.15), (a + 0.61, FLOOR + 0.19, Z0 + 0.15), (a + 0.63, FLOOR + 0.13, Z0 + 0.155)], 0.008, "pale", 6, nook("Bag"))
soft("NkShirts", (a + 0.40, FLOOR, Z0 + 0.03), (a + 0.68, FLOOR + 0.05, Z0 + 0.14), "zab_b", r=0.015, segs=1, group=nook("Shirts"), no="D")
soft("NkShirtsB", (a + 0.41, FLOOR + 0.05, Z0 + 0.034), (a + 0.67, FLOOR + 0.095, Z0 + 0.138), "linen", r=0.015, segs=1, group=nook("Shirts"), no="D")
soft("NkShirtsC", (a + 0.41, FLOOR + 0.095, Z0 + 0.034), (a + 0.665, FLOOR + 0.137, Z0 + 0.137), "zab_y", r=0.015, segs=1, group=nook("Shirts"), no="D")

# ---------------------------------------------------------------------------------------------------- the tea room
# (the chest of drawers by the closet's end: four drawers, iron pulls; the vacuum flask on it. The duty board on the wall over it, a name tag hung at each job: what's
# written on it the game's (DormWriting))
CX0, CX1, CZ0, CZ1 = X0 + 0.02, X0 + 0.58, CZ + 0.05, CZ + 0.47
block("DormChest", (CX0, FLOOR, CZ0), (CX1, 0.95, CZ1), "wood", group="TgChest", no="D")
block("DormChestLid", (CX0 - 0.008, 0.95, CZ0), (CX1 + 0.012, 0.972, CZ1 + 0.022), "wood", group="TgChest")
for k in range(4):
    y0, y1 = 0.1 + k * 0.21, 0.29 + k * 0.21
    block(f"DormChestFace{k}", (CX0 + 0.03, y0, CZ1), (CX1 - 0.03, y1, CZ1 + 0.012), "wood", group="TgChest", no="B")
    for sd in (-1, 1):
        x = (CX0 + CX1) / 2 + sd * 0.13
        block(f"DormChestPull{k}{sd}", (x - 0.036, (y0 + y1) / 2 - 0.01, CZ1 + 0.012), (x + 0.036, (y0 + y1) / 2 + 0.008, CZ1 + 0.026), "iron", group="TgChest", no="B")
lathe("DormFlask", CX0 + 0.44, 0.972, CZ0 + 0.24, [(0.045, 0.0), (0.045, 0.2), (0.03, 0.24), (0.03, 0.27), (0.015, 0.28)], "flask", 12)
soft("DormChestBox", (CX0 + 0.06, 0.972, CZ0 + 0.1), (CX0 + 0.27, 1.06, CZ0 + 0.29), "keyaki", r=0.012, segs=1, no="D")
block("DormChestBoxClasp", (CX0 + 0.15, 1.01, CZ0 + 0.29), (CX0 + 0.18, 1.035, CZ0 + 0.296), "brass", no="B")
YW = CZ + 0.03
block("DormDutyBoard", (-2.53, 1.14, YW), (-2.23, 1.52, YW + 0.016), "keyaki", group="TgDuty")
ring("DormDutyF", -2.516, -2.244, 1.154, 1.506, YW + 0.008, (0.0, 0.016), "x", 0.014, "lacquer", "TgDuty")

# (the television on its low stand: item 613, the owner's 「電視大台點，可以互動」: 0.84 wide, as tall as a 16:9 screen in it wants; 17 cm out from the wall, under the
# calendar (from 1.1), short of the bath's doorway's frame (from 0.96); the game lights its screen and changes its programmes. Item 1736, the owner's
# 「電視品質提升，樓上與樓下都要，機上盒也要畫」: a thin set as sets are now: the panel 1.5 cm deep with a narrow frame (1.3 cm either side, 1.2 over, a 2.4 cm chin
# with the maker's mark and the power light), the works in a box on its back, the neck up into that box from the foot; the box of the cable's tuner on
# the stand's shelf beside the books (its dark display, its light))
VX0, VX1, VZ0, VZ1 = 0.12, 0.82, RZ0 + 0.02, RZ0 + 0.4
block("DormStandTop", (VX0, 0.4, VZ0), (VX1, 0.44, VZ1), "keyaki")
block("DormStandShelf", (VX0 + 0.03, 0.2, VZ0), (VX1 - 0.03, 0.23, VZ1 - 0.01), "keyaki", no="LR")
block("DormStandBack", (VX0 + 0.03, FLOOR, VZ0), (VX1 - 0.03, 0.4, VZ0 + 0.012), "lacquer", no="LRUDB")
for k, x in enumerate((VX0, VX1 - 0.03)):
    block(f"DormStandSide{k}", (x, FLOOR, VZ0), (x + 0.03, 0.4, VZ1), "keyaki", no="UD")
x_, y_, w_, h_ = T.CELLS["spines"]
block("DormBooks", (VX0 + 0.06, 0.23, VZ0 + 0.06), (VX0 + 0.46, 0.38, VZ1 - 0.08), "paper_w", no="DF")
card("DormBookSpines", "F", VZ1 - 0.08, (VX0 + 0.06, VX0 + 0.46), (0.23, 0.38), "spines")
block("DormTvFoot", (0.35, 0.441, VZ0 + 0.12), (0.59, 0.461, VZ0 + 0.26), "tv", group="TgTv")
block("DormTvNeck", (0.45, 0.456, VZ0 + 0.162), (0.49, 0.565, VZ0 + 0.19), "tv", group="TgTv")
block("DormTvBody", (0.062, 0.501, VZ0 + 0.185), (0.878, 0.967, VZ0 + 0.2), "tv", group="TgTv")
block("DormTvWorks", (0.2, 0.56, VZ0 + 0.15), (0.74, 0.9, VZ0 + 0.186), "tv", group="TgTv")
block("DormTvScreen", (0.075, 0.525, VZ0 + 0.2), (0.865, 0.955, VZ0 + 0.204), "screen")
block("DormTvMark", (0.445, 0.509, VZ0 + 0.2), (0.495, 0.514, VZ0 + 0.2012), "mark", group="TgTv")
block("DormTvLed", (0.84, 0.51, VZ0 + 0.2), (0.846, 0.514, VZ0 + 0.2015), "led")
block("DormStb", (0.61, 0.2305, VZ0 + 0.15), (0.77, 0.2655, VZ1 - 0.05), "tv")
block("DormStbFace", (0.625, 0.239, VZ1 - 0.05), (0.69, 0.257, VZ1 - 0.0488), "stbface", no="B")
block("DormStbLed", (0.745, 0.245, VZ1 - 0.05), (0.751, 0.251, VZ1 - 0.0485), "led")
# (the calendar and the clock over the set. The clock's hands the game's (Mv): the hour as it is)
block("DormCalendar", (0.24, 1.1, RZ0 + 0.002), (0.66, 1.6, RZ0 + 0.0075), "paper", group="TgCalendar", no="F")
card("DormCalendarFace", "F", RZ0 + 0.0075, (0.24, 0.66), (1.1, 1.6), "calendar", group="TgCalendar")
block("DormCalendarBind", (0.236, 1.585, RZ0 + 0.001), (0.664, 1.607, RZ0 + 0.013), "iron", group="TgCalendar")
o = lathe("DormClockRim", 0.0, 0.0, 0.0, [(0.12, 0.0), (0.124, 0.012), (0.12, 0.035), (0.106, 0.035), (0.105, 0.029)], "lacquer", 20, group="TgClock")
o.data.transform(Matrix.Translation(P(0.45, 1.86, RZ0 + 0.004)) @ Matrix.Rotation(math.radians(90), 4, "X"))
card("DormClockFace", "F", RZ0 + 0.0335, (0.45 - 0.074, 0.45 + 0.074), (1.86 - 0.074, 1.86 + 0.074), "clock", group="TgClock")
for nm, w, l, z in (("H", 0.006, 0.052, 0.0355), ("M", 0.0045, 0.082, 0.0385)):
    block(f"DormClockHand{nm}", (0.45 - w, 1.86 - 0.014, RZ0 + z), (0.45 + w, 1.86 + l, RZ0 + z + 0.002), "dark", group=f"MvClock{nm}")

# (the bath's panel on the wall by its door: a picture of its buttons, its small screen lit as it runs (GlowRemote))
block("DormRemoteBody", (0.892, 0.68, RZ0 + 0.0006), (0.954, 0.758, RZ0 + 0.0125), "bottle_w", group="TgRemote", no="B")
card("DormRemoteFace", "F", RZ0 + 0.0131, (0.893, 0.953), (0.681, 0.757), "remote", group="TgRemote")
block("DormRemoteLit", (0.9025, 0.7214, RZ0 + 0.0133), (0.9435, 0.7452, RZ0 + 0.0139), "glow", group="GlowRemote", no="B")

# (the round low table in the middle of the mats: its top on four legs; a teapot with its spout and handle, three cups, a caddy; a bamboo basket of
# mandarins and rice crackers, each a piece of its own (Sn: the game takes them away one by one as they're eaten))
TCX, TCZ, TR, TH = -0.45, 0.0, 0.42, 0.34
lathe("DormTableTop", TCX, TH - 0.035, TCZ, [(TR - 0.014, 0.0), (TR, 0.012), (TR, 0.027), (TR - 0.008, 0.035)], "wood", 24, group="DormTable")
for k in range(4):
    a = math.pi / 4 + k * math.pi / 2
    lx, lz = TCX + math.cos(a) * TR * 0.62, TCZ + math.sin(a) * TR * 0.62
    block(f"DormTableLeg{k}", (lx - 0.025, FLOOR, lz - 0.025), (lx + 0.025, TH - 0.035, lz + 0.025), "wood", group="DormTable", no="UD")
for nm, dx, dz, prof, m, segs in (("DormTeaPot", -0.12, -0.06, [(0.04, 0.0), (0.07, 0.03), (0.068, 0.08), (0.045, 0.1), (0.02, 0.11), (0.012, 0.125)], "tea", 16),
                                  ("DormCaddy", 0.18, -0.18, [(0.035, 0.0), (0.035, 0.1), (0.03, 0.102)], "keyaki", 12)):
    lathe(nm, TCX + dx, TH, TCZ + dz, prof, m, segs, group="DormTable")
pipe("DormTeaSpout", [(TCX - 0.062, TH + 0.045, TCZ - 0.06), (TCX - 0.034, TH + 0.062, TCZ - 0.06), (TCX - 0.016, TH + 0.092, TCZ - 0.06)], 0.011, "tea", 6, "DormTable")
pipe("DormTeaHandle", [(TCX - 0.12, TH + 0.066, TCZ - 0.125), (TCX - 0.12, TH + 0.074, TCZ - 0.19)], 0.013, "tea", 6, "DormTable")
for k, (dx, dz) in enumerate(((0.06, -0.2), (0.2, 0.02), (-0.16, 0.14))):
    lathe(f"DormCup{k}", TCX + dx, TH, TCZ + dz, [(0.022, 0.0), (0.032, 0.06), (0.027, 0.06), (0.02, 0.012)], "cup", 12, group="DormTable")
BKX, BKZ = TCX + 0.04, TCZ + 0.17
lathe("DormBasket", BKX, TH, BKZ, [(0.062, 0.0), (0.094, 0.018), (0.104, 0.052), (0.096, 0.052), (0.084, 0.02), (0.05, 0.008)], "straw", 16, group="TgBasket")
MIKAN = [(0.01, 0.0), (0.028, 0.012), (0.026, 0.036), (0.01, 0.048)]
for k in range(3):
    a = k * math.pi * 0.62 + 2.0
    lathe(f"DormMikan{k}", BKX + math.cos(a) * 0.045, TH + 0.012, BKZ + math.sin(a) * 0.045, MIKAN, "mikan", 8, group=f"Sn{k}")
lathe("DormMikan3", BKX - 0.03, TH + 0.05, BKZ - 0.012, MIKAN, "mikan", 8, group="Sn3")
for k, (dx, dz, t, c) in enumerate(((0.052, 0.012, -24, "A"), (0.022, 0.046, -38, "B"), (0.05, -0.036, -14, "C"))):
    x, z = BKX + dx, BKZ + dz
    os_ = [soft(f"DormPacket{k}", (x - 0.034, TH + 0.022, z - 0.009), (x + 0.034, TH + 0.1, z + 0.009), "paper", r=0.007, segs=1, group=f"Sn{4 + k}", tint={"A": "#c9852a", "B": "#4b8a48", "C": "#b9473b"}[c]),
           card(f"DormPacketFace{k}", "F", z + 0.0095, (x - 0.032, x + 0.032), (TH + 0.024, TH + 0.098), f"snack{c}", group=f"Sn{4 + k}")]
    for o in os_:
        turned(o, (x, TH + 0.022, z), "x", t)
        turned(o, (x, TH + 0.022, z), "y", 18 - 22 * k)

# (winter: a quilt from under the table's top, over the laps of those round it and down to the mats between them (kotatsu))
KX, KZ = TCX, TCZ
SEATS = [(TCX - 0.62, TCZ + 0.08, "zab_r"), (TCX + 0.62, TCZ + 0.05, "zab_b"), (TCX + 0.02, TCZ - 0.62, "zab_r")]


def quilt(a, b):
    """the kotatsu's quilt: a round it, b from the table's edge out: laid over the cushions where they are, down to the mats elsewhere"""
    th = a * 2 * math.pi
    lap = max(max(0.0, math.cos(th - math.atan2(z - KZ, x - KX))) ** 5 for x, z, _ in SEATS)
    # (no further out than those going round the table keep from it: 57 cm, 62 over their laps)
    r = 0.36 + (0.20 + 0.06 * lap) * b + 0.013 * math.sin(th * 9) * b * b * (1 - lap * 0.7)
    fall = b ** 1.5 if lap < 0.5 else b ** 1.2
    hem = FLOOR + 0.012 + 0.10 * min(1.0, lap * 1.5)
    y = 0.312 - (0.312 - hem) * min(1.0, fall)
    return KX + math.cos(th) * r, y, KZ + math.sin(th) * r


# (one quilt, a third of it at a time, each the whole of its picture: a deep red with a woven check, its edge bound; no patches laid on it: with a line round each they were black blots from across the room)
for k in range(3):
    cloth(f"DormKotatsuQuilt{k}", lambda a, b, k=k: quilt((k + a) / 3, b), 18, 5, "kotatsu", group="DormKotatsu", cell="kotatsu", thick=0.009)

# (three cushions round the table: on its left, its right and behind it, each turned to it; a tuft in each one's middle)
def zabuton(name, sx, sz, m, group=None):
    soft(name, (sx - 0.27, FLOOR, sz - 0.29), (sx + 0.27, FLOOR + 0.07, sz + 0.29), m, r=0.03, bulge=0.025, group=group)


for k, (sx, sz, m) in enumerate(SEATS):
    zabuton(f"DormZabuton{k}", sx, sz, m, f"DormZabuton{k}")

# (the lamp: a washi drum on a black lacquered ring top and bottom (of a lighter wood its lid stood out bright orange over the lamp at night), on its cord; its string (Mv) hanging under it: a pull to the little light, a pull to the dark)
LY = 1.62
lathe("DormLampShade", TCX, LY, TCZ, [(0.2, 0.0), (0.21, 0.04), (0.21, 0.24), (0.2, 0.28)], "lamp", 16, group="DormLamp")
for k, y in enumerate((LY - 0.005, LY + 0.275)):
    lathe(f"DormLampRing{k}", TCX, y, TCZ, [(0.212, 0.0), (0.22, 0.004), (0.22, 0.016), (0.212, 0.02)], "black", 16)
block("DormLampCord", (TCX - 0.005, LY + 0.29, TCZ - 0.005), (TCX + 0.005, H, TCZ + 0.005), "dark", no="D")
# (from the ring's edge to the front, as low as the people here can hop to: item 2031, somebody has to be able to pull it)
PLL = (TCX + 0.09, TCZ + 0.2)
block("DormLampPull", (PLL[0] - 0.003, 0.89, PLL[1] - 0.003), (PLL[0] + 0.003, LY, PLL[1] + 0.003), "linen", group="MvLampPull", no="U")
lathe("DormLampPullEnd", PLL[0], 0.85, PLL[1], [(0.011, 0.0), (0.016, 0.012), (0.013, 0.034), (0.005, 0.044)], "keyaki", 8, group="MvLampPull")

# ---------------------------------------------------------------------------------------------------- the kitchen, along the left wall
# (a little fridge, its door opening toward the back; the sink unit under its window, its top of steel; a ring of gas with the kettle on it; two boards on the
# wall over that with what's eaten at night on them. As low as the people here are small: a hand's height at 0.46)
KD, KY, KZ0, KZ1 = X0 + 0.34, 0.50, -0.10, 1.22
FX, FZ0_, FZ1_, FT_ = X0 + 0.33, -0.5, -0.12, FLOOR + 0.66
for nm, lo, hi, no in (("Back", (X0 + 0.02, FLOOR + 0.02, FZ0_), (X0 + 0.045, FT_, FZ1_), ""), ("L", (X0 + 0.045, FLOOR + 0.02, FZ0_), (FX, FT_, FZ0_ + 0.026), "L"),
                       ("R", (X0 + 0.045, FLOOR + 0.02, FZ1_ - 0.026), (FX, FT_, FZ1_), "L"), ("T", (X0 + 0.045, FT_ - 0.028, FZ0_ + 0.026), (FX, FT_, FZ1_ - 0.026), "LBF"),
                       ("B", (X0 + 0.045, FLOOR + 0.02, FZ0_ + 0.026), (FX, FLOOR + 0.06, FZ1_ - 0.026), "LBF")):
    block(f"DormFridge{nm}", lo, hi, "mint", group="TgFridge", no=no)
block("DormFridgeInner", (X0 + 0.045, FLOOR + 0.06, FZ0_ + 0.026), (X0 + 0.05, FT_ - 0.028, FZ1_ - 0.026), "pale", no="LDUBF")
block("DormFridgeInL", (X0 + 0.05, FLOOR + 0.06, FZ0_ + 0.026), (FX - 0.004, FT_ - 0.028, FZ0_ + 0.029), "pale", no="LRDUB")
block("DormFridgeInR", (X0 + 0.05, FLOOR + 0.06, FZ1_ - 0.029), (FX - 0.004, FT_ - 0.028, FZ1_ - 0.026), "pale", no="LRDUF")
for k, y in enumerate((0.25, 0.41, 0.56)):
    block(f"DormFridgeShelf{k}", (X0 + 0.05, y, FZ0_ + 0.03), (FX - 0.03, y + 0.007, FZ1_ - 0.03), "chrome", no="LBF")
for k, z in enumerate((-0.42, -0.37, -0.32)):
    lathe(f"DormFridgeBottle{k}", X0 + 0.2, FLOOR + 0.062, z, [(0.021, 0.0), (0.022, 0.1), (0.009, 0.14), (0.009, 0.17)], "bottle_g" if k else "caramel", 8)
soft("DormFridgeCabbage", (X0 + 0.14, FLOOR + 0.062, -0.27), (X0 + 0.26, FLOOR + 0.165, -0.16), "bottle_g", r=0.045, no="D", tint="#9fc47a")
soft("DormFridgeTofu", (X0 + 0.17, 0.257, -0.45), (X0 + 0.28, 0.31, -0.36), "pale", r=0.008, segs=1, no="D")
for k in range(6):
    soft(f"DormFridgeEgg{k}", (X0 + 0.16 + 0.036 * (k % 3), 0.257, -0.30 + 0.045 * (k // 3)), (X0 + 0.19 + 0.036 * (k % 3), 0.294, -0.268 + 0.045 * (k // 3)), "skin", r=0.013, no="D")
block("DormFridgeButter", (X0 + 0.18, 0.257, -0.20), (X0 + 0.28, 0.29, -0.155), "zab_y", no="D")
# (its little light, along the top at the back)
block("DormFridgeLamp", (X0 + 0.0505, FT_ - 0.05, FZ0_ + 0.07), (X0 + 0.062, FT_ - 0.034, FZ1_ - 0.07), "glow", group="GlowFridge", no="L")
# (whose pudding: a cup to each (Pd: gone once it's eaten), its name on its lid the game's)
for k, z in enumerate((-0.42, -0.31, -0.20)):
    lathe(f"DormPudding{k}", X0 + 0.225, 0.417, z, [(0.026, 0.0), (0.034, 0.05), (0.036, 0.052)], "pale", 10, group=f"Pd{k}", bands=["caramel", "pale"])
    card(f"DormPuddingLid{k}", "U", 0.4695, (X0 + 0.225 - 0.023, X0 + 0.225 + 0.023), (z - 0.023, z + 0.023), "pudding", group=f"Pd{k}")
g = "MvFridgeDoor"
soft("DormFridgeDoor", (FX + 0.002, FLOOR + 0.022, FZ0_), (FX + 0.03, FT_ - 0.001, FZ1_), "mint", r=0.012, group=g)
card("DormFridgeFace", "R", FX + 0.0305, (FZ1_ - 0.008, FZ0_ + 0.008), (FLOOR + 0.03, FT_ - 0.009), "fridge", group=g)
block("DormFridgeGrip", (FX + 0.03, 0.40, FZ1_ - 0.05), (FX + 0.05, 0.56, FZ1_ - 0.03), "chrome", group=g, no="L")
for k, y in enumerate((0.16, 0.36)):
    block(f"DormFridgeRack{k}", (FX - 0.04, y, FZ0_ + 0.04), (FX + 0.001, y + 0.05, FZ1_ - 0.04), "pale", group=g, no="R")
lathe("DormFridgeMilk", FX - 0.02, 0.38, -0.24, [(0.017, 0.0), (0.017, 0.09), (0.01, 0.12), (0.012, 0.13)], "bottle_w", 8, group=g)
for k, x in enumerate((X0 + 0.05, FX - 0.05)):
    for j, z in enumerate((FZ0_ + 0.02, FZ1_ - 0.05)):
        block(f"DormFridgeFoot{k}{j}", (x, FLOOR, z), (x + 0.03, FLOOR + 0.02, z + 0.03), "dark", no="UD")
soft("DormFridgeTopBox", (X0 + 0.08, FT_, -0.44), (X0 + 0.27, FT_ + 0.09, -0.18), "straw", r=0.015, segs=1, no="D")
# (the sink unit: its doors, its steel top round the basin, the board of tiles behind it, the tap)
SK0, SK1 = 0.13, 0.51
block("DormSinkUnit", (X0, FLOOR + 0.03, KZ0), (KD - 0.02, KY - 0.025, KZ1), "cream", no="U", cell=0.4)
block("DormSinkKick", (X0, FLOOR, KZ0 + 0.01), (KD - 0.05, FLOOR + 0.03, KZ1 - 0.01), "dark", no="LUD")
for k in range(4):
    a = KZ0 + 0.012 + 0.326 * k
    block(f"DormSinkDoor{k}", (KD - 0.02, FLOOR + 0.045, a), (KD - 0.008, KY - 0.04, a + 0.318), "mint", no="L", tint="#cfdccf")
    block(f"DormSinkGrip{k}", (KD - 0.008, KY - 0.075, a + (0.24 if k % 2 == 0 else 0.03)), (KD + 0.004, KY - 0.06, a + (0.29 if k % 2 == 0 else 0.08)), "chrome", no="L")
for nm, lo, hi in (("A", (X0, KY - 0.025, KZ0 - 0.01), (KD, KY, SK0)), ("B", (X0, KY - 0.025, SK1), (KD, KY, KZ1 + 0.01)), ("C", (X0, KY - 0.025, SK0), (X0 + 0.06, KY, SK1)), ("D", (KD - 0.035, KY - 0.025, SK0), (KD, KY, SK1))):
    block(f"DormSinkTop{nm}", lo, hi, "steel")
for nm, lo, hi, s in (("L", (X0 + 0.055, KY - 0.13, SK0 - 0.005), (KD - 0.03, KY - 0.02, SK0), "F"), ("R", (X0 + 0.055, KY - 0.13, SK1), (KD - 0.03, KY - 0.02, SK1 + 0.005), "B"),
                      ("B", (X0 + 0.055, KY - 0.13, SK0), (X0 + 0.06, KY - 0.02, SK1), "R"), ("F", (KD - 0.035, KY - 0.13, SK0), (KD - 0.03, KY - 0.02, SK1), "L"), ("D", (X0 + 0.06, KY - 0.135, SK0), (KD - 0.035, KY - 0.13, SK1), "U")):
    block(f"DormSinkIn{nm}", lo, hi, "steel_d", no="".join(q for q in "LRDUBF" if q != s))
lathe("DormSinkDrain", X0 + 0.15, KY - 0.13, 0.32, [(0.022, 0.0), (0.022, 0.003)], "iron", 10)
block("DormSinkSplash", (X0, KY, KZ0 - 0.01), (X0 + 0.006, KY0 - 0.03, KZ1 + 0.01), "splash", group=LEFT_CUT, no="LD")
g = "TgSink"
pipe("DormSinkTap", [(X0 + 0.008, 0.66, 0.32), (X0 + 0.05, 0.665, 0.32), (X0 + 0.12, 0.685, 0.32), (X0 + 0.155, 0.672, 0.32), (X0 + 0.16, 0.635, 0.32)], 0.008, "chrome", 8, g)
lathe("DormSinkKnob", X0 + 0.05, 0.672, 0.32, [(0.009, 0.0), (0.009, 0.016), (0.017, 0.018), (0.015, 0.03)], "chrome", 8, group="MvSinkKnob")
block("DormSinkWater", (X0 + 0.157, KY - 0.128, 0.317), (X0 + 0.163, 0.635, 0.323), "water", group="DormSinkWater", no="UD")
# (what's by it: the washed cups upside down in their rack, a sponge, a bottle of soap; a frying pan on its hook; a cloth on a bar)
block("DormRackTray", (X0 + 0.05, KY, 0.545), (KD - 0.05, KY + 0.012, 0.745), "steel_d", no="D")
for k in range(5):
    block(f"DormRackBar{k}", (X0 + 0.06, KY + 0.012, 0.556 + 0.042 * k), (KD - 0.06, KY + 0.034, 0.561 + 0.042 * k), "chrome", no="D")
for k, (dx, dz) in enumerate(((0.10, 0.60), (0.17, 0.605), (0.12, 0.69))):
    lathe(f"DormRackCup{k}", X0 + dx, KY + 0.034, dz, [(0.032, 0.0), (0.03, 0.03), (0.022, 0.056)], ("cup", "terra", "zab_b")[k], 10, group=f"Cp{k}")
# (and in the basin till somebody washes them (Dc): how many the game's)
for k, (dx, dz, a, m) in enumerate(((0.245, 0.215, 0, "terra"), (0.12, 0.225, 0, "cup"), (0.24, 0.425, 78, "zab_b"))):
    o = lathe(f"DormSinkCup{k}", X0 + dx, KY - 0.1295, dz, [(0.021, 0.0), (0.03, 0.026), (0.032, 0.056), (0.028, 0.0555), (0.02, 0.012)], m, 10, group=f"Dc{k}")
    if a:
        turned(o, (X0 + dx, KY - 0.1, dz), "x", a)
soft("DormSponge", (X0 + 0.07, KY, 0.02), (X0 + 0.13, KY + 0.026, 0.08), "zab_y", r=0.006, segs=1, no="D")
lathe("DormSoapBottle", X0 + 0.04, KY, 0.07, [(0.02, 0.0), (0.022, 0.07), (0.01, 0.09), (0.011, 0.105)], "bottle_g", 8, tint="#7fc48a")
block("DormTowelRail", (KD - 0.008, KY - 0.056, -0.04), (KD + 0.012, KY - 0.05, 0.10), "chrome")
soft("DormTeaTowel", (KD - 0.004, KY - 0.24, -0.02), (KD + 0.018, KY - 0.044, 0.08), "towel", r=0.006, segs=1, tint="#e07a5a")
# (the gas ring: its black feet, its trivet, its knob; the kettle on it (Mv))
GX, GZ = X0 + 0.17, 0.93
soft("DormGasBody", (GX - 0.125, KY, GZ - 0.145), (GX + 0.125, KY + 0.05, GZ + 0.145), "mint", r=0.012, segs=1, group="TgKettle", no="D", tint="#a8c4b8")
lathe("DormGasRing", GX - 0.01, KY + 0.05, GZ, [(0.062, 0.0), (0.066, 0.008), (0.04, 0.012)], "iron", 14, group="TgKettle")
for k in range(4):
    a = math.pi / 4 + k * math.pi / 2
    x, z = GX - 0.01 + math.cos(a) * 0.06, GZ + math.sin(a) * 0.06
    block(f"DormGasProng{k}", (x - 0.016, KY + 0.05, z - 0.004), (x + 0.016, KY + 0.075, z + 0.004), "iron", group="TgKettle", no="D")
tube("DormGasKnob", GX + 0.09, KY + 0.022, GZ + 0.144, GZ + 0.156, 0.014, "dark", 8, group="TgKettle")
# (its flame: a ring of it, lit by the game (GlowGas))
lathe("DormGasFlame", GX - 0.01, KY + 0.0585, GZ, [(0.05, 0.0), (0.057, 0.007), (0.043, 0.0165)], "glow", 14, group="GlowGas", open_=True)
g = "MvKettle"
lathe("DormKettleBody", GX - 0.01, KY + 0.076, GZ, [(0.062, 0.0), (0.082, 0.02), (0.078, 0.062), (0.05, 0.092), (0.03, 0.096)], "brass", 16, group=g)
lathe("DormKettleLid", GX - 0.01, KY + 0.171, GZ, [(0.034, 0.0), (0.03, 0.008), (0.012, 0.012), (0.013, 0.026)], "brass", 12, group="MvKettleLid", tint="#d8b468")
pipe("DormKettleSpout", [(GX + 0.058, KY + 0.112, GZ), (GX + 0.092, KY + 0.132, GZ), (GX + 0.112, KY + 0.166, GZ)], 0.011, "brass", 6, g)
pipe("DormKettleGrip", [(GX - 0.07, KY + 0.15, GZ), (GX - 0.062, KY + 0.215, GZ), (GX - 0.01, KY + 0.236, GZ), (GX + 0.042, KY + 0.215, GZ), (GX + 0.05, KY + 0.15, GZ)], 0.0065, "lacquer", 6, g)
# (the two boards over it: cup noodles in their box, curry, soy, tea; the rice in its bag on the floor by the counter's end)
for k, y in enumerate((0.93, 1.19)):
    block(f"DormLarder{k}", (X0 + 0.001, y, 0.80), (X0 + 0.17, y + 0.018, 1.21), "wood", group="TgNoodles")
    for z in (0.83, 1.17):
        block(f"DormLarderArm{k}{z}", (X0 + 0.001, y - 0.07, z), (X0 + 0.13, y, z + 0.014), "lacquer", group="TgNoodles", no="U")


def packed(nm, face_x, z0, z1, y0, h, d, cell_, side, group="TgNoodles"):
    """a box or a bag on a board on the left wall, its printed face to the room"""
    block(f"Dorm{nm}Box", (face_x - d, y0, z0), (face_x, y0 + h, z1), side, group=group, no="DR")
    card(f"Dorm{nm}Face", "R", face_x, (z1, z0), (y0, y0 + h), cell_, group=group)


# (six cups of them, two high, each a piece of its own (Nd: the game takes them away as they're eaten): their printed wrap round them, a lid)
for k in range(6):
    z, y = 0.845 + 0.084 * (k % 3), 0.948 + 0.0905 * (k // 3)
    x = X0 + 0.121 - 0.006 * ((k * 2) % 3)
    wrap = lambda a, b, x=x, y=y, z=z, k=k: (x + (0.033 + 0.006 * b) * math.cos(-2 * math.pi * (a - 0.5) + 0.3 * (k % 3 - 1)), y + 0.086 * b, z + (0.033 + 0.006 * b) * math.sin(-2 * math.pi * (a - 0.5) + 0.3 * (k % 3 - 1)))
    cloth(f"DormCupNoodle{k}", wrap, 12, 1, "pale", group=f"Nd{k}", cell="cupA" if k in (0, 1, 5) else "cupB", thick=None)
    lathe(f"DormCupNoodleLid{k}", x, y + 0.086, z, [(0.0408, 0.0), (0.0408, 0.003)], "pale", 12, group=f"Nd{k}")
packed("Curry", X0 + 0.14, 1.075, 1.135, 0.948, 0.075, 0.025, "curry", "zab_y")
packed("CurryB", X0 + 0.11, 1.085, 1.145, 0.948, 0.075, 0.018, "curry", "zab_y")
packed("Tea", X0 + 0.14, 0.84, 0.905, 1.208, 0.095, 0.05, "tea", "tea")
packed("Soy", X0 + 0.14, 0.93, 0.985, 1.208, 0.08, 0.05, "soy", "caramel")
lathe("DormLarderJar", X0 + 0.09, 1.208, 1.06, [(0.036, 0.0), (0.038, 0.075), (0.03, 0.085), (0.033, 0.087), (0.033, 0.1)], "bottle_b", 10, group="TgNoodles", tint="#c98a4a")
lathe("DormLarderJarB", X0 + 0.09, 1.208, 1.15, [(0.03, 0.0), (0.032, 0.06), (0.026, 0.068), (0.028, 0.07), (0.028, 0.08)], "bottle_b", 10, group="TgNoodles", tint="#b0503a")
soft("DormRiceBag", (X0 + 0.36, FLOOR, 1.08), (X0 + 0.56, FLOOR + 0.27, 1.21), "linen", r=0.035, no="D", bulge=0.01)
card("DormRiceFace", "R", X0 + 0.5605, (1.195, 1.095), (FLOOR + 0.07, FLOOR + 0.203), "rice")
# (the window over the sink: two frosted panes in a steel frame, the sill tiled)
ring("DormKitchenWin", KW0 + 0.024, KW1 - 0.024, KY0 + 0.024, KY1 - 0.024, X0, (-0.07, -0.02), "z", 0.024, "steel_d", LEFT_CUT)
for k, (a, b) in enumerate(((KW0 + 0.02, (KW0 + KW1) / 2 + 0.012), ((KW0 + KW1) / 2 - 0.012, KW1 - 0.02))):
    block(f"DormKitchenPane{k}", (X0 - 0.052 + 0.012 * k, KY0 + 0.02, a), (X0 - 0.047 + 0.012 * k, KY1 - 0.02, b), "frostwin", group=LEFT_CUT)
    z = b - 0.008 if k == 0 else a + 0.008
    block(f"DormKitchenStile{k}", (X0 - 0.056 + 0.012 * k, KY0 + 0.02, z - 0.009), (X0 - 0.043 + 0.012 * k, KY1 - 0.02, z + 0.009), "steel_d", group=LEFT_CUT)
ring("DormKitchenTrim", KW0, KW1, KY0, KY1, X0, (0.0, 0.016), "z", 0.035, "post", LEFT_CUT, "LRT")
block("DormKitchenSill", (X0 - 0.03, KY0 - 0.03, KW0 - 0.04), (X0 + 0.05, KY0, KW1 + 0.04), "post", group=LEFT_CUT)
# (a frying pan and a ladle on their hooks by it)
tube("DormPanBody", 0.0, 0.0, 0.0, 0.028, 0.075, "iron", 16, group=LEFT_CUT)
T.GROUPS[LEFT_CUT][-1].data.transform(Matrix.Translation(P(X0 + 0.012, 1.02, -0.11)) @ Matrix.Rotation(math.radians(90), 4, "Z"))
block("DormPanGrip", (X0 + 0.014, 1.09, -0.12), (X0 + 0.024, 1.21, -0.10), "lacquer", group=LEFT_CUT, no="D")
block("DormPanHook", (X0, 1.2, -0.114), (X0 + 0.03, 1.21, -0.106), "iron", group=LEFT_CUT, no="L")

# ---------------------------------------------------------------------------------------------------- the owner's place, by the front window
# (as a shop's master sat: 帳場. A low screen behind it, pasted with the menu's slips of the day the shop opened; the safe before it (blender/dormsafe.py) with the
# radio on; his cushion, his low desk, the lattice round its front; on the wall the photograph of that day and the staff's first trip)
for k, (a, b, za, zb, c) in enumerate(((-2.588, -2.272, 1.232, 1.262, "slipsA"), (-2.266, -1.95, 1.262, 1.232, "slipsB"))):
    # (its two leaves, set at an angle so that it stands)
    y0, y1 = FLOOR + 0.03, FLOOR + 0.575
    o = block(f"DormByobu{k}", (a, y0, -0.009), (b, y1, 0.009), "paper_w", no="")
    f = card(f"DormByobuFace{k}", "F", 0.0095, (a + 0.012, b - 0.012), (y0 + 0.012, y1 - 0.012), c)
    r_ = ring(f"DormByobuF{k}", a + 0.014, b - 0.014, y0 + 0.014, y1 - 0.014, 0.0, (-0.012, 0.012), "x", 0.014, "lacquer")
    ang = math.degrees(math.atan2(zb - za, b - a))
    for q in T.GROUPS[""][-6:]:
        turned(q, (a, 0, 0), "y", -ang)
        q.data.transform(Matrix.Translation(P(0, 0, za)))
    for x in (a + 0.03, b - 0.05):
        q = block(f"DormByobuFoot{k}{x:.2f}", (x, FLOOR, -0.012), (x + 0.02, y0, 0.012), "lacquer", no="U")
        turned(q, (a, 0, 0), "y", -ang)
        q.data.transform(Matrix.Translation(P(0, 0, za)))
RY0_ = FLOOR + 0.5
soft("DormRadioBody", (-2.50, RY0_ + 0.004, 1.40), (-2.20, RY0_ + 0.188, 1.515), "keyaki", r=0.012, segs=1, group="TgRadio")
card("DormRadioFace", "F", 1.5155, (-2.494, -2.206), (RY0_ + 0.009, RY0_ + 0.183), "radio", group="TgRadio")
# (its dial, lit while it plays (GlowRadio))
block("DormRadioLit", (-2.311, RY0_ + 0.104, 1.5157), (-2.227, RY0_ + 0.159, 1.5159), "glow", group="GlowRadio", no="LRDUB")
for k, x in enumerate((-2.48, -2.24)):
    block(f"DormRadioFoot{k}", (x, RY0_, 1.42), (x + 0.02, RY0_ + 0.005, 1.5), "rubber", group="TgRadio", no="U")
pipe("DormRadioAerial", [(-2.225, RY0_ + 0.186, 1.42), (-2.155, RY0_ + 0.36, 1.40)], 0.0028, "chrome", 5, "TgRadio")
pipe("DormRadioGrip", [(-2.45, RY0_ + 0.186, 1.46), (-2.44, RY0_ + 0.212, 1.46), (-2.29, RY0_ + 0.212, 1.46), (-2.28, RY0_ + 0.186, 1.46)], 0.005, "lacquer", 6, "TgRadio")
block("DormRadioDial", (-2.2975, RY0_ + 0.103, 1.516), (-2.2945, RY0_ + 0.162, 1.518), "flask", group="MvRadioDial", no="B")
for nm, z0, z1, y0, y1, c in (("PhotoOpen", 1.54, 1.80, 0.98, 1.167, "photoOpen"), ("PhotoTrip", 1.88, 2.05, 1.0, 1.17, "photoTrip")):
    block(f"Dorm{nm}", (X0 + 0.0005, y0 - 0.01, z0 - 0.01), (X0 + 0.01, y1 + 0.01, z1 + 0.01), "paper", group=LEFT_CUT, no="LR")
    card(f"Dorm{nm}Face", "R", X0 + 0.0105, (z1, z0), (y0, y1), c, group=LEFT_CUT)
    ring(f"Dorm{nm}F", z0 - 0.006, z1 + 0.006, y0 - 0.006, y1 + 0.006, X0, (0.0008, 0.018), "z", 0.014, "lacquer", LEFT_CUT)
# (the marks on the post: how tall whoever grew up here was, year by year)
card("DormHeights", "R", X0 + B + 0.001, (Z1 - 0.005, Z1 - 0.079), (0.42, 0.82), "heights", group=LEFT_CUT)
# (his cushion, his desk: a board on two legs with a drawer to him, its ends turned up so that a brush doesn't roll off)
OX, OZ = -1.44, 1.66
zabuton("DormZabutonOwner", OX, OZ, "zab_o")
DX_0, DX_1, DZ_0, DZ_1, DY_ = -1.80, -1.08, 1.98, 2.24, 0.315
block("DormDeskTop", (DX_0, DY_ - 0.028, DZ_0), (DX_1, DY_, DZ_1), "keyaki", cell=0.24)
for sd, x in ((0, DX_0), (1, DX_1 - 0.02)):
    soft(f"DormDeskEnd{sd}", (x - 0.004, DY_ - 0.024, DZ_0 - 0.003), (x + 0.024, DY_ + 0.014, DZ_1 + 0.003), "keyaki", r=0.01, segs=1)
    lx = DX_0 + 0.05 if sd == 0 else DX_1 - 0.075
    block(f"DormDeskLeg{sd}", (lx, FLOOR + 0.018, DZ_0 + 0.025), (lx + 0.025, DY_ - 0.028, DZ_1 - 0.02), "keyaki", no="U")
    soft(f"DormDeskFoot{sd}", (lx - 0.008, FLOOR, DZ_0 + 0.006), (lx + 0.033, FLOOR + 0.022, DZ_1 - 0.002), "keyaki", r=0.008, segs=1, no="D")
block("DormDeskBack", (DX_0 + 0.075, DY_ - 0.1, DZ_1 - 0.045), (DX_1 - 0.075, DY_ - 0.028, DZ_1 - 0.033), "keyaki", no="U")
block("DormDeskDrawer", (-1.64, DY_ - 0.09, DZ_0 + 0.012), (-1.24, DY_ - 0.028, DZ_1 - 0.046), "keyaki", no="U")
block("DormDeskDrawerPull", (-1.475, DY_ - 0.068, DZ_0 + 0.002), (-1.405, DY_ - 0.056, DZ_0 + 0.012), "iron", no="F")
# (the ledger: open as he's at it (or as the player has it opened), shut else; his abacus; a stone and a brush, pens in a cup; the day's slips under a weight)
LX_, LZ_ = OX + 0.005, 2.105
os_ = [block("DormLedgerOpenB", (LX_ - 0.105, DY_, LZ_ - 0.073), (LX_ + 0.105, DY_ + 0.012, LZ_ + 0.073), "zab_b", group="DormLedgerOpen", no="DU"),
       card("DormLedgerOpenF", "U", DY_ + 0.0125, (LX_ - 0.103, LX_ + 0.103), (LZ_ + 0.0715, LZ_ - 0.0715), "ledgerOpen", group="DormLedgerOpen")]
for o in os_:
    turned(o, (LX_, DY_, LZ_), "y", 176)
os_ = [block("DormLedgerShutB", (LX_ - 0.05, DY_, LZ_ - 0.071), (LX_ + 0.05, DY_ + 0.022, LZ_ + 0.071), "paper_w", group="DormLedgerShut", no="DU"),
       card("DormLedgerShutF", "U", DY_ + 0.0225, (LX_ - 0.051, LX_ + 0.051), (LZ_ + 0.0715, LZ_ - 0.0715), "ledgerShut", group="DormLedgerShut")]
for o in os_:
    turned(o, (LX_, DY_, LZ_), "y", 171)
os_ = [block("DormAbacusB", (-1.305, DY_, 2.075), (-1.125, DY_ + 0.013, 2.145), "lacquer", no="DU"), card("DormAbacusF", "U", DY_ + 0.0135, (-1.306, -1.124), (2.1455, 2.0745), "abacus")]
for o in os_:
    turned(o, (-1.215, DY_, 2.11), "y", 168)
lathe("DormPenCup", -1.665, DY_, 2.03, [(0.024, 0.0), (0.026, 0.058), (0.021, 0.058), (0.02, 0.01)], "bottle_b", 10, tint="#8fb0c4")
for k, (dx, dz, c) in enumerate(((0.01, 0.004, "zab_r"), (-0.008, 0.008, "dark"), (0.002, -0.01, "hinoki"))):
    pipe(f"DormPen{k}", [(-1.665 + dx * 0.4, DY_ + 0.012, 2.03 + dz * 0.4), (-1.665 + dx * 1.8, DY_ + 0.105 + 0.008 * k, 2.03 + dz * 1.8)], 0.0036, c, 5)
block("DormSlipsPile", (-1.60, DY_, 2.145), (-1.565, DY_ + 0.012, 2.215), "paper", no="D")
soft("DormSlipsWeight", (-1.605, DY_ + 0.012, 2.17), (-1.56, DY_ + 0.03, 2.19), "iron", r=0.006, segs=1, no="D")
# (his lamp: a weighted foot, a bent arm, a green shade)
g = "TgDeskLamp"
lathe("DormDeskLampFoot", -1.735, DY_, 2.155, [(0.045, 0.0), (0.048, 0.01), (0.012, 0.02)], "iron", 14, group=g)
pipe("DormDeskLampArm", [(-1.735, DY_ + 0.018, 2.155), (-1.742, DY_ + 0.13, 2.16), (-1.715, DY_ + 0.208, 2.15), (-1.672, DY_ + 0.214, 2.138)], 0.006, "brass", 6, g)
lathe("DormDeskLampShade", -1.655, DY_ + 0.148, 2.132, [(0.064, 0.0), (0.06, 0.012), (0.03, 0.058), (0.014, 0.072)], "bottle_g", 14, group=g, tint="#2f7a58", open_=True)
lathe("DormDeskLampIn", -1.655, DY_ + 0.15, 2.132, [(0.012, 0.062), (0.028, 0.054), (0.058, 0.010), (0.062, -0.002)], "pale", 14, group=g, open_=True)
lathe("DormDeskLampBulb", -1.655, DY_ + 0.156, 2.132, [(0.006, 0.0), (0.018, 0.012), (0.016, 0.03), (0.008, 0.044)], "glow", 8, group="GlowDesk")
# (the lattice round it, low as he sits (結界): three leaves, the outer two turned in a little)
LZ0, LH = 2.33, 0.35
for nm, x0, x1, ang, about in (("M", -1.72, -1.14, 0, None), ("L", -1.90, -1.725, -38, (-1.725, 0, LZ0)), ("R", -1.135, -0.96, 38, (-1.135, 0, LZ0))):
    before = len(T.GROUPS[""])
    for tag, lo, hi in (("T", (x0, LH - 0.02, LZ0 - 0.011), (x1, LH, LZ0 + 0.011)), ("B", (x0, FLOOR + 0.03, LZ0 - 0.009), (x1, FLOOR + 0.05, LZ0 + 0.009)),
                        ("M", (x0 + 0.018, 0.235, LZ0 - 0.004), (x1 - 0.018, 0.245, LZ0 + 0.004)), ("P", (x0, FLOOR, LZ0 - 0.0105), (x0 + 0.018, LH - 0.02, LZ0 + 0.0105)), ("Q", (x1 - 0.018, FLOOR, LZ0 - 0.0105), (x1, LH - 0.02, LZ0 + 0.0105))):
        block(f"DormLattice{nm}{tag}", lo, hi, "lacquer", no="UD" if tag in "PQ" else "")
    n = max(3, round((x1 - x0) / 0.048))
    for k in range(1, n):
        x = x0 + 0.009 + (x1 - x0 - 0.018) * k / n
        block(f"DormLattice{nm}{k}", (x - 0.005, FLOOR + 0.05, LZ0 - 0.0055), (x + 0.005, LH - 0.02, LZ0 + 0.0055), "lacquer", no="UD")
    if about:
        for o in T.GROUPS[""][before:]:
            turned(o, about, "y", ang)
# (three big bottles by the wall, kept from the shop's first years)
for k, (x, c, t) in enumerate(((-2.51, "bottle_g", "#3f6b4a"), (-2.385, "caramel", "#6b3f22"), (-2.262, "bottle_g", "#4a7a86"))):
    lathe(f"DormSake{k}", x, FLOOR, 2.425, [(0.046, 0.0), (0.05, 0.01), (0.05, 0.06), (0.0505, 0.062), (0.0505, 0.148), (0.05, 0.15), (0.048, 0.175), (0.018, 0.225), (0.016, 0.275), (0.021, 0.278), (0.02, 0.296)], c, 12,
          bands=[c, c, c, "pale", c, c, c, c, "flask", "flask"])

# ---------------------------------------------------------------------------------------------------- the long brazier (長火鉢): the pot the shop's named for
# (keyaki round a copper box of ash, a board at its near end for the cups, three little drawers under that; the coals, the ring over them, an iron kettle (Mv))
HX0, HX1, HZ0, HZ1, HY = -0.92, -0.56, 1.44, 1.98, 0.32
g = "TgHibachi"
block("DormHibachiFoot", (HX0 + 0.012, FLOOR, HZ0 + 0.012), (HX1 - 0.012, FLOOR + 0.025, HZ1 - 0.012), "lacquer", no="UD", group=g)
HB = 1.80                      # (where the box of ash ends)
for nm, lo, hi, no in (("L", (HX0, FLOOR + 0.02, HZ0), (HX0 + 0.026, HY, HZ1), "D"), ("R", (HX1 - 0.026, FLOOR + 0.02, HZ0), (HX1, HY, HZ1), "D"), ("B", (HX0 + 0.026, FLOOR + 0.02, HZ0), (HX1 - 0.026, HY, HZ0 + 0.026), "DLR"),
                       ("F", (HX0 + 0.026, FLOOR + 0.02, HB), (HX1 - 0.026, HY - 0.002, HZ1), "DLR")):
    block(f"DormHibachi{nm}", lo, hi, "keyaki", no=no, group=g, along="y" if nm in "BF" else None)
block("DormHibachiCat", (HX0 - 0.004, HY, HB + 0.004), (HX1 + 0.004, HY + 0.014, HZ1 + 0.004), "wood", group=g)
for nm, lo, hi, s in (("L", (HX0 + 0.026, HY - 0.07, HZ0 + 0.026), (HX0 + 0.034, HY - 0.004, HB), "UR"), ("R", (HX1 - 0.034, HY - 0.07, HZ0 + 0.026), (HX1 - 0.026, HY - 0.004, HB), "UL"),
                      ("B", (HX0 + 0.034, HY - 0.07, HZ0 + 0.026), (HX1 - 0.034, HY - 0.004, HZ0 + 0.034), "UF"), ("F", (HX0 + 0.034, HY - 0.07, HB - 0.008), (HX1 - 0.034, HY - 0.004, HB), "UB")):
    block(f"DormHibachiCu{nm}", lo, hi, "copper", group=g, no="".join(q for q in "LRDUBF" if q not in s))
HCX, HCZ = (HX0 + HX1) / 2, (HZ0 + HB) / 2 + 0.008
cloth("DormHibachiAsh", lambda a, b: (HX0 + 0.034 + (HX1 - HX0 - 0.068) * a, HY - 0.06 + 0.022 * math.exp(-((a - 0.5) ** 2 + (b - 0.5) ** 2) * 14) + 0.004 * math.sin(a * 31 + b * 17), HB - 0.008 - (HB - HZ0 - 0.042) * b), 8, 8, "ash", group=g, thick=None)
for k in range(3):
    y = FLOOR + 0.045 + 0.075 * k
    block(f"DormHibachiDrawer{k}", (HX1, y, HB + 0.018), (HX1 + 0.006, y + 0.066, HZ1 - 0.018), "wood", no="L", group=g)
    block(f"DormHibachiPull{k}", (HX1 + 0.006, y + 0.026, (HB + HZ1) / 2 - 0.018), (HX1 + 0.013, y + 0.038, (HB + HZ1) / 2 + 0.018), "iron", no="L", group=g)
for k, (dx, dz, t) in enumerate(((0.0, 0.0, 0), (0.042, 0.02, 40), (-0.036, 0.028, 80), (0.008, -0.042, 120))):
    o = soft(f"DormCoal{k}", (HCX + dx - 0.034, HY - 0.05, HCZ + dz - 0.015), (HCX + dx + 0.034, HY - 0.018, HCZ + dz + 0.015), "coal", r=0.007, segs=1, group=g, no="D")
    turned(o, (HCX + dx, 0, HCZ + dz), "y", t)
    o = soft(f"DormEmber{k}", (HCX + dx - 0.0355, HY - 0.052, HCZ + dz - 0.0165), (HCX + dx + 0.0355, HY - 0.0165, HCZ + dz + 0.0165), "glow", r=0.007, segs=1, group="GlowEmber", no="D")
    turned(o, (HCX + dx, 0, HCZ + dz), "y", t)
for k in range(3):
    a = math.pi / 2 + k * 2 * math.pi / 3
    pipe(f"DormTrivetLeg{k}", [(HCX + math.cos(a) * 0.078, HY - 0.055, HCZ + math.sin(a) * 0.078), (HCX + math.cos(a) * 0.074, HY + 0.012, HCZ + math.sin(a) * 0.074), (HCX + math.cos(a) * 0.05, HY + 0.02, HCZ + math.sin(a) * 0.05)], 0.005, "iron", 5, g)
for k in range(2):
    pipe(f"DormFireStick{k}", [(HX0 + 0.075 + 0.014 * k, HY - 0.055, HB - 0.045), (HX0 + 0.055 + 0.02 * k, HY + 0.13, HB - 0.02)], 0.0034, "brass", 5, g)
TY = HY + 0.022
g = "MvTetsubin"
lathe("DormTetsubin", HCX, TY, HCZ, [(0.046, 0.0), (0.066, 0.012), (0.076, 0.044), (0.066, 0.078), (0.036, 0.094)], "iron", 16, group=g)
lathe("DormTetsubinLid", HCX, TY + 0.093, HCZ, [(0.037, 0.0), (0.03, 0.007), (0.009, 0.010), (0.011, 0.022)], "iron", 12, group="MvTetsubinLid", tint="#4a4543")
pipe("DormTetsubinSpout", [(HCX + 0.062, TY + 0.052, HCZ), (HCX + 0.088, TY + 0.064, HCZ), (HCX + 0.1, TY + 0.09, HCZ)], 0.0105, "iron", 6, g)
pipe("DormTetsubinGrip", [(HCX - 0.052, TY + 0.084, HCZ), (HCX - 0.05, TY + 0.145, HCZ), (HCX, TY + 0.172, HCZ), (HCX + 0.05, TY + 0.145, HCZ), (HCX + 0.052, TY + 0.084, HCZ)], 0.0052, "iron", 6, g)
lathe("DormHibachiCup", HX0 + 0.09, HY + 0.014, 1.90, [(0.02, 0.0), (0.03, 0.05), (0.025, 0.05), (0.018, 0.01)], "terra", 10)
soft("DormHibachiDish", (HX1 - 0.13, HY + 0.014, 1.865), (HX1 - 0.04, HY + 0.022, 1.93), "cup", r=0.004, segs=1, no="D")
for k in range(3):
    soft(f"DormMochi{k}", (HX1 - 0.125 + 0.028 * k, HY + 0.021, 1.88 + 0.006 * (k % 2)), (HX1 - 0.099 + 0.028 * k, HY + 0.04, 1.908 + 0.006 * (k % 2)), "pale", r=0.007, segs=1, no="D")

# ---------------------------------------------------------------------------------------------------- the washing machine, by the window
# (its door to the room, turning on its left; what's in it goes round behind the glass (Mv); a box of soap and folded towels on it)
WX0_, WX1_, WMZ0, WMZ1, WMY = 1.37, 1.775, 1.42, 1.83, FLOOR + 0.52
soft("DormWasher", (WX0_, FLOOR + 0.02, WMZ0), (WX1_, WMY, WMZ1), "washer", r=0.014, group="TgWasher", segs=1)
card("DormWasherFace", "F", WMZ1 + 0.0006, (WX0_ + 0.008, WX1_ - 0.008), (FLOOR + 0.03, WMY - 0.012), "washer", group="TgWasher")
for k, x in enumerate((WX0_ + 0.03, WX1_ - 0.06)):
    for j, z in enumerate((WMZ0 + 0.03, WMZ1 - 0.06)):
        block(f"DormWasherFoot{k}{j}", (x, FLOOR, z), (x + 0.03, FLOOR + 0.02, z + 0.03), "rubber", no="UD")
WS = (WX1_ - WX0_ - 0.016) / 210
DCX, DCY = WX0_ + 0.008 + 105 * WS, FLOOR + 0.03 + (WMY - 0.012 - FLOOR - 0.03) * (260 - 152) / 260


def faced(name, prof, m, segs, group, at, **k):
    """turned round an axis out of the machine's face"""
    o = lathe(name, 0.0, 0.0, 0.0, prof, m, segs, group=group, **k)
    o.data.transform(Matrix.Translation(P(*at)) @ Matrix.Rotation(math.radians(90), 4, "X"))
    return o


faced("DormWasherRing", [(0.118, 0.004), (0.122, 0.022), (0.138, 0.028), (0.16, 0.02), (0.163, 0.002)], "washer_d", 24, "MvWasherDoor", (DCX, DCY, WMZ1 + 0.001), open_=True, tint="#dfe6e8")
faced("DormWasherGlass", [(0.0, 0.036), (0.05, 0.034), (0.095, 0.026), (0.12, 0.014)], "glass", 20, "MvWasherDoor", (DCX, DCY, WMZ1 + 0.001), open_=True)
block("DormWasherGrip", (DCX + 0.13, DCY - 0.03, WMZ1 + 0.026), (DCX + 0.146, DCY + 0.03, WMZ1 + 0.036), "chrome", group="MvWasherDoor", no="B")
for k, (a, r_, m, t) in enumerate(((0.4, 0.055, "zab_b", None), (1.7, 0.06, "sheet", None), (2.9, 0.052, "zab_r", None), (4.1, 0.058, "towel", None), (5.3, 0.056, "zab_o", None), (0.0, 0.0, "linen", None))):
    x, y = DCX + math.cos(a) * r_, DCY + math.sin(a) * r_
    soft(f"DormWashLump{k}", (x - 0.043, y - 0.036, WMZ1 + 0.0012), (x + 0.043, y + 0.036, WMZ1 + 0.017), m, r=0.013, segs=1, group="MvDrum", no="")
os_ = [block("DormSoapBox", (WX0_ + 0.035, WMY, WMZ0 + 0.13), (WX0_ + 0.125, WMY + 0.11, WMZ0 + 0.18), "zab_b", no="DF", tint="#3f86b8"), card("DormSoapFace", "F", WMZ0 + 0.18, (WX0_ + 0.035, WX0_ + 0.125), (WMY, WMY + 0.11), "soap")]
for k, m in enumerate(("towel", "bathmat", "sheet")):
    soft(f"DormWashTowel{k}", (WX1_ - 0.21, WMY + 0.032 * k, WMZ0 + 0.1), (WX1_ - 0.05 - 0.004 * k, WMY + 0.032 * (k + 1) - 0.001, WMZ0 + 0.28), m, r=0.012, segs=1, no="D")

# ---------------------------------------------------------------------------------------------------- the plant by the window
# (a kaffir lily (君子蘭), as many an old house has by its window: strap leaves in a fan either side; its flowers a piece of their own, out when it's been cared for. Its leaves
# one by one (blender/foliage.py), the game's one material for every plant; the can by it (Mv))
# (to the right of the page's own button at the foot of the view, which had its pot behind it)
PLX, PLZ = 0.67, 2.31
g = "TgPlant"
lathe("DormPotSaucer", PLX, FLOOR, PLZ, [(0.085, 0.0), (0.105, 0.014), (0.098, 0.014), (0.08, 0.005)], "terra", 16, group=g)
lathe("DormPot", PLX, FLOOR + 0.005, PLZ, [(0.066, 0.0), (0.09, 0.115), (0.099, 0.117), (0.101, 0.145), (0.088, 0.145), (0.084, 0.122)], "bottle_b", 16, group=g, tint="#5f86a6")
lathe("DormPotSoil", PLX, FLOOR + 0.118, PLZ, [(0.085, 0.0), (0.084, 0.006)], "soil", 16, group=g)
rnd = T._rand("clivia")
fo = Foliage("DormPlantLeaves", to=P)
SOILY = FLOOR + 0.12
for k in range(11):
    sd = -1 if k % 2 else 1
    u = k / 10
    root = (PLX + sd * 0.012 * (1 - u), SOILY, PLZ + rnd.uniform(-0.008, 0.008))
    out = 0.235 - 0.15 * u + rnd.uniform(-0.012, 0.012)
    tip = (PLX + sd * out, SOILY + 0.13 + 0.17 * u + rnd.uniform(-0.012, 0.012), PLZ + rnd.uniform(-0.07, 0.07))
    fo.leaf(root, tip, 0.043 - 0.008 * u, leaf_lin("#2c5a2f"), leaf_lin("#6f9c4a"), n=8, at=0.5, fold=0.16, arch=0.34 - 0.2 * u, row="blade")
leaves = fo.done()
fo = Foliage("DormPlantBloom", to=P)
top = (PLX + 0.012, SOILY + 0.31, PLZ + 0.02)
fo.thread([(PLX + 0.004, SOILY, PLZ + 0.004), (PLX + 0.01, SOILY + 0.17, PLZ + 0.014), top], 0.016, 0.012, leaf_lin("#4f7f3a"), leaf_lin("#7fa552"))
for k in range(8):
    a = k * 2.399963
    e = 0.25 + 0.6 * (k / 8)
    d = Vector((math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e))).normalized()
    foot = Vector(top) + d * 0.03
    side = d.cross(Vector((0, 1, 0))).normalized()
    up = side.cross(d).normalized()
    for j in range(5):
        b = j * 2 * math.pi / 5
        w = side * math.cos(b) + up * math.sin(b)
        fo.petal(foot, (d * 0.62 + w * 0.78).normalized(), (d * 0.78 - w * 0.62).normalized(), 0.036, 0.017, leaf_lin("#f7c25a"), leaf_lin("#ee6a26"), n=2, cup=0.2)
bloom = fo.done()
g = "MvCan"
CNX, CNZ = 0.40, 2.36
lathe("DormCan", CNX, FLOOR, CNZ, [(0.058, 0.0), (0.062, 0.008), (0.058, 0.11), (0.05, 0.116)], "canblue", 14, group=g, open_=False)
pipe("DormCanSpout", [(CNX - 0.05, FLOOR + 0.03, CNZ), (CNX - 0.105, FLOOR + 0.09, CNZ), (CNX - 0.122, FLOOR + 0.135, CNZ)], 0.0095, "canblue", 6, g)
lathe("DormCanRose", CNX - 0.126, FLOOR + 0.132, CNZ, [(0.011, 0.0), (0.02, 0.016), (0.019, 0.02)], "canblue", 8, group=g)
pipe("DormCanGrip", [(CNX - 0.03, FLOOR + 0.112, CNZ), (CNX - 0.015, FLOOR + 0.168, CNZ), (CNX + 0.045, FLOOR + 0.15, CNZ), (CNX + 0.06, FLOOR + 0.05, CNZ)], 0.006, "canblue", 6, g, tint="#3f728a")

# ---------------------------------------------------------------------------------------------------- what comes with being lived in
# (the rain in at the window: a dark patch on the mat under it, a few drops round that, as big as it's got wet (Mv))
for k, (dx, dz, r_, sx, sz) in enumerate(((0.0, 0.0, 0.125, 1.45, 0.62), (0.11, 0.035, 0.08, 1.5, 0.75), (-0.12, 0.03, 0.085, 1.3, 0.8), (0.02, -0.055, 0.09, 1.5, 0.6), (-0.03, 0.07, 0.075, 1.6, 0.7), (0.31, -0.03, 0.021, 1.2, 0.8), (-0.29, -0.055, 0.019, 1.1, 0.9), (0.13, 0.155, 0.024, 1.2, 0.8), (-0.17, 0.165, 0.016, 1, 1), (0.24, 0.12, 0.012, 1, 1))):
    lathe(f"DormDrop{k}", -0.9 + dx, FLOOR + 0.0008, -2.72 + dz, [(r_, 0.0), (r_ * 0.94, 0.0014 + 0.0002 * k)], "tatami", 16 if k < 5 else 8, group="MvDrops", sx=sx, sz=sz, tint="#a08c5c")
# (what's been thrown away, in the wastebasket: paper crumpled up, a packet, a cup (Mv: as full as it is))
rnd = T._rand("trash")
for k, (a, d, y, s_, m, t) in enumerate(((0.3, 0.048, 0.0, 0.068, "paper", None), (2.4, 0.05, 0.002, 0.064, "pale", None), (4.5, 0.046, 0.0, 0.07, "paper_w", None), (1.3, 0.044, 0.062, 0.066, "zab_y", "#e2a63a"), (3.5, 0.05, 0.058, 0.07, "paper", None),
                                         (5.4, 0.045, 0.066, 0.062, "pale", None), (0.8, 0.04, 0.125, 0.064, "paper_w", None), (2.9, 0.045, 0.122, 0.068, "paper", None), (5.0, 0.04, 0.128, 0.06, "zab_r", "#c4543f"), (0.0, 0.0, 0.178, 0.07, "paper", None))):
    x, z = 0.7 + math.cos(a) * d, 1.15 + math.sin(a) * d
    o = soft(f"DormTrash{k}", (x - s_ / 2, FLOOR + 0.022 + y, z - s_ / 2), (x + s_ / 2, FLOOR + 0.022 + y + s_ * 0.94, z + s_ / 2), m, r=s_ * 0.3, segs=1, group="MvTrash", tint=t)
    for ax in "xyz":
        turned(o, (x, FLOOR + 0.022 + y + s_ * 0.47, z), ax, rnd.uniform(-38, 38))

# ---------------------------------------------------------------------------------------------------- summer's fan, winter's stove: in the tea room's back left corner
FNX, FNZ = -1.62, -0.62
g = "DormFan"
lathe("DormFanFoot", FNX, FLOOR, FNZ, [(0.098, 0.0), (0.1, 0.014), (0.03, 0.03), (0.014, 0.036)], "pale", 18, group=g)
lathe("DormFanPole", FNX, FLOOR + 0.03, FNZ, [(0.011, 0.0), (0.011, 0.28), (0.016, 0.29), (0.016, 0.31)], "chrome", 8, group=g)
for k in range(3):
    block(f"DormFanKey{k}", (FNX - 0.034 + 0.026 * k, FLOOR + 0.018, FNZ + 0.056), (FNX - 0.018 + 0.026 * k, FLOOR + 0.03, FNZ + 0.072), ("flask", "bathmat", "bathmat")[k], group=g, no="D")
FHY, FR = FLOOR + 0.43, 0.145


def fan_(name, prof, m, segs, group, dz=0.0, **k):
    o = lathe(name, 0.0, 0.0, 0.0, prof, m, segs, group=group, **k)
    o.data.transform(Matrix.Translation(P(FNX, FHY, FNZ + dz)) @ Matrix.Rotation(math.radians(90), 4, "X"))
    return o


g = "MvFanHead"
soft("DormFanNeck", (FNX - 0.018, FHY - 0.1, FNZ - 0.05), (FNX + 0.018, FHY + 0.0, FNZ - 0.02), "pale", r=0.008, segs=1, group=g)
fan_("DormFanMotor", [(0.022, -0.105), (0.04, -0.095), (0.045, -0.03), (0.03, -0.018)], "pale", 12, g)
for k, z in enumerate((-0.012, 0.048)):
    fan_(f"DormFanHoop{k}", [(FR - 0.005, z - 0.004), (FR + 0.004, z - 0.004), (FR + 0.004, z + 0.004), (FR - 0.005, z + 0.004), (FR - 0.005, z - 0.004)], "chrome", 24, g, open_=True)
    for j in range(12):
        a = j * math.pi / 6 + (0.13 if k else 0)
        pipe(f"DormFanWire{k}{j}", [(FNX + math.cos(a) * 0.03, FHY + math.sin(a) * 0.03, FNZ + z + (0.014 if k else -0.004)), (FNX + math.cos(a) * FR, FHY + math.sin(a) * FR, FNZ + z)], 0.0018, "chrome", 3, g)
fan_("DormFanCap", [(0.034, 0.058), (0.033, 0.066), (0.02, 0.07)], "bathmat", 14, g, tint="#4f86a0")
for j in range(3):
    b0 = j * 2 * math.pi / 3

    def blade(a, b, b0=b0):
        r_ = 0.022 + 0.105 * b
        w = (a - 0.5) * (0.5 + 0.9 * b)
        return FNX + math.cos(b0 + w) * r_, FHY + math.sin(b0 + w) * r_, FNZ + 0.018 + (a - 0.5) * 0.03

    cloth(f"DormFanBlade{j}", blade, 3, 2, "bathmat", group="MvFanBlades", tint="#7fb6cc", thick=0.0015)
fan_("DormFanHub", [(0.024, 0.004), (0.024, 0.034), (0.012, 0.04)], "bathmat", 10, "MvFanBlades", tint="#7fb6cc")
g = "DormHeater"
# (the old round oil stove: its tank a tray's width, the chimney burning in the middle of its wires, seen from every side; a kettle's ring for a top)
lathe("DormHeaterTray", FNX, FLOOR, FNZ, [(0.142, 0.0), (0.15, 0.014), (0.142, 0.014), (0.136, 0.005)], "steel_d", 20, group=g)
lathe("DormHeaterTank", FNX, FLOOR + 0.006, FNZ, [(0.105, 0.0), (0.118, 0.012), (0.118, 0.07), (0.104, 0.088), (0.066, 0.094)], "cream", 20, group=g)
block("DormHeaterKnob", (FNX - 0.016, FLOOR + 0.036, FNZ + 0.114), (FNX + 0.016, FLOOR + 0.06, FNZ + 0.128), "dark", group=g, no="B")
lathe("DormHeaterCore", FNX, FLOOR + 0.1, FNZ, [(0.058, 0.0), (0.056, 0.012), (0.056, 0.19), (0.05, 0.2)], "terra", 14, group=g, tint="#5a3a2c")
lathe("DormHeaterGlow", FNX, FLOOR + 0.112, FNZ, [(0.0585, 0.0), (0.0585, 0.176)], "glow", 14, group="GlowHeater", open_=True)
for k, y in enumerate((0.115, 0.20, 0.29)):
    lathe(f"DormHeaterHoop{k}", FNX, FLOOR + y, FNZ, [(0.103, -0.0025), (0.108, -0.0025), (0.108, 0.0025), (0.103, 0.0025), (0.103, -0.0025)], "chrome", 20, group=g, open_=True)
for k in range(14):
    a = k * math.pi / 7
    pipe(f"DormHeaterWire{k}", [(FNX + math.cos(a) * 0.105, FLOOR + 0.092, FNZ + math.sin(a) * 0.105), (FNX + math.cos(a) * 0.105, FLOOR + 0.318, FNZ + math.sin(a) * 0.105)], 0.0022, "chrome", 4, g)
lathe("DormHeaterTop", FNX, FLOOR + 0.314, FNZ, [(0.112, 0.0), (0.118, 0.006), (0.116, 0.02), (0.07, 0.026)], "cream", 20, group=g)
pipe("DormHeaterGrip", [(FNX - 0.116, FLOOR + 0.31, FNZ), (FNX - 0.122, FLOOR + 0.38, FNZ), (FNX - 0.06, FLOOR + 0.425, FNZ), (FNX + 0.06, FLOOR + 0.425, FNZ), (FNX + 0.122, FLOOR + 0.38, FNZ), (FNX + 0.116, FLOOR + 0.31, FNZ)], 0.0045, "chrome", 5, g)

# ---------------------------------------------------------------------------------------------------- the bathroom (items 427, 447, 451)
# (behind the back wall's right stretch, over the stair's head: x from BX0 to BX1, z from BZ0 back to BZ1 at the wall's back; plaster
# outside, as high as the room's, open to the sky as it is. Its left wall clear of the window by 30 cm of the house's back wall (item 451,
# the owner's 「窗台外看出去就是浴室?」: it stood against the window's edge, into it 5 cm). Japanese, as a house's is (item 447, the owner's
# 「衛浴設備是日式的哦！」): in from the room, the changing room with the toilet and the basin (洗面所とトイレ: a board floor; the toilet at
# its left end with its warm-water seat and its buttons, the basin on its cistern's lid, its paper, the slippers by the door; the basin's
# cabinet at its right, its mirror cabinet over it); a wall across behind it, the bath's frosted door in it straight on from the way in;
# behind that the bath (浴室) all across: white tiles, a mosaic floor a step down, the deep square hinoki tub at its left under its lid of
# boards, the washing place at its right (slatted boards, the stool facing the tap and the shower low on the back wall, the mirror over them,
# the three bottles on a rack by them, the bucket). Seen straight on through both doors; looked down on, the tub's open end and the tap;
# turned to the stair's side, the right wall and the wall across taken away (the cut), all of it)
BX0, BX1 = 0.4, X1
BZ1 = RZ0 - WALL
BZ0 = BZ1 - 1.8
BF = FLOOR + 0.12
BW = BF - 0.03
# (the wall across: z from PZ0 to PZ1; the bath's doorway in it from DX0 to DX1, up to BDH2)
PZ0, PZ1 = BZ0 + 1.0, BZ0 + 1.05
DX0, DX1, BDH2 = 1.05, 1.63, BF + 1.8
# (its right wall, its cap and what hangs on it, and the wall across with all on it: a piece of their own, for the game to take away while
# the view's turned round to that side, as the room's left wall is (item 426); under the wall across a strip of the bath's floor)
block("DormBathFloor", (BX0, 0.0, BZ0), (BX1, BW, PZ0), "bathfloor", cell=0.2)
block("DormBathMidFloor", (BX0, 0.0, PZ0), (BX1, BW, PZ1), "bathfloor", cell=0.2)
block("DormWashFloor", (BX0, 0.0, PZ1), (BX1, BF, BZ1), "boards", cell=0.2)
# (the bath's window (item 456, the owner's 「開個窗口」): a little frosted one high over the tub, as a house's bath's is, for its steam and
# its light: x from BWX0 to BWX1 over the tub (its taps, its shower's rail and its mirror off at the right, clear of it), y from BWY0 to BWY1)
BWX0, BWX1 = BX0 + 0.11, BX0 + 0.65
BWY0, BWY1 = BW + 1.02, BW + 1.47
# (its walls: the back (round the window: either side of it, under it, over it), the left, the right, each a slab of plaster; the wall
# across round the bath's doorway (its jambs 3 cm within))
for nm, lo, hi in (("Back", (BX0 - WALL, 0.0, BZ0 - WALL), (BWX0, H, BZ0)), ("BackR", (BWX1, 0.0, BZ0 - WALL), (BX1 + WALL, H, BZ0)),
                   ("BackB", (BWX0, 0.0, BZ0 - WALL), (BWX1, BWY0, BZ0)), ("BackT", (BWX0, BWY1, BZ0 - WALL), (BWX1, H, BZ0)),
                   ("Left", (BX0 - WALL, 0.0, BZ0), (BX0, H, BZ1)), ("Right", (BX1, 0.0, BZ0), (BX1 + WALL, H, BZ1))):
    block(f"DormBath{nm}Wall", lo, hi, "plaster", cell=0.4, group=BATH_CUT if nm == "Right" else BACK_CUT)
block("DormBathMidL", (BX0, BW, PZ0), (DX0 - 0.03, H, PZ1), "plaster", cell=0.4, group=BATH_CUT)
block("DormBathMidR", (DX1 + 0.03, BW, PZ0), (BX1, H, PZ1), "plaster", cell=0.4, group=BATH_CUT)
block("DormBathMidT", (DX0 - 0.03, BDH2 + 0.05, PZ0), (DX1 + 0.03, H, PZ1), "plaster", cell=0.4, group=BATH_CUT)
# (the bath's walls tiled: a skin 2 mm in front of each slab: its back, its left, its right (away with the wall), the wall across's back)
for nm, lo, hi in (("", (BX0, BW, BZ0), (BWX0, H, BZ0 + 0.002)), ("R", (BWX1, BW, BZ0), (BX1, H, BZ0 + 0.002)),
                   ("B", (BWX0, BW, BZ0), (BWX1, BWY0, BZ0 + 0.002)), ("T", (BWX0, BWY1, BZ0), (BWX1, H, BZ0 + 0.002))):
    block(f"DormBathSkinBack{nm}", lo, hi, "bathwall", cell=0.2, group=BACK_CUT)
# (the window in its hole: an aluminium frame in the wall's outer half; two frosted panes on their two tracks, the left behind, the right
# before it, overlapping at the middle, each its meeting stile; the hole's sides and head tiled in from the frame to the wall's face; a
# tiled sill under it, a little out into the bath, its top 4 mm over the wall's)
FZ0, FZ1, FB = BZ0 - 0.09, BZ0 - 0.04, 0.025
for nm, lo, hi in (("L", (BWX0 + 0.001, BWY0 + 0.001, FZ0), (BWX0 + FB, BWY1 - 0.001, FZ1)),
                   ("R", (BWX1 - FB, BWY0 + 0.001, FZ0), (BWX1 - 0.001, BWY1 - 0.001, FZ1)),
                   ("B", (BWX0 + FB, BWY0 + 0.001, FZ0), (BWX1 - FB, BWY0 + FB, FZ1)),
                   ("T", (BWX0 + FB, BWY1 - FB, FZ0), (BWX1 - FB, BWY1 - 0.001, FZ1))):
    block(f"DormBathWinFrame{nm}", lo, hi, "chrome", group=BACK_CUT)
BWM = (BWX0 + BWX1) / 2
for k, (x0_, x1_, zz) in enumerate(((BWX0 + FB - 0.004, BWM + 0.02, FZ0 + 0.014), (BWM - 0.02, BWX1 - FB + 0.004, FZ0 + 0.03))):
    block(f"DormBathWinPane{k}", (x0_, BWY0 + FB - 0.004, zz), (x1_, BWY1 - FB + 0.004, zz + 0.005), "frostwin", group=BACK_CUT)
    sx_ = (x1_ - 0.016, x1_) if k == 0 else (x0_, x0_ + 0.016)
    block(f"DormBathWinStile{k}", (sx_[0], BWY0 + FB - 0.004, zz - 0.004), (sx_[1], BWY1 - FB + 0.004, zz + 0.009), "chrome", group=BACK_CUT)
for nm, lo, hi in (("L", (BWX0, BWY0 + 0.004, FZ1), (BWX0 + 0.003, BWY1, BZ0 + 0.002)),
                   ("R", (BWX1 - 0.003, BWY0 + 0.004, FZ1), (BWX1, BWY1, BZ0 + 0.002)),
                   ("T", (BWX0 + 0.003, BWY1 - 0.003, FZ1), (BWX1 - 0.003, BWY1, BZ0 + 0.002))):
    block(f"DormBathWinReveal{nm}", lo, hi, "bathwall", group=BACK_CUT)
block("DormBathWinSill", (BWX0 - 0.03, BWY0 - 0.018, FZ1 + 0.005), (BWX1 + 0.03, BWY0 + 0.004, BZ0 + 0.04), "bathwall", group=BACK_CUT)
block("DormBathSkinLeft", (BX0, BW, BZ0 + 0.002), (BX0 + 0.002, H, PZ0), "bathwall", cell=0.2, group=BACK_CUT)
block("DormBathSkinRight", (BX1 - 0.002, BW, BZ0 + 0.002), (BX1, H, PZ0), "bathwall", cell=0.2, group=BATH_CUT)
block("DormBathSkinMidL", (BX0 + 0.002, BW, PZ0 - 0.002), (DX0 - 0.03, H, PZ0), "bathwall", cell=0.2, group=BATH_CUT)
block("DormBathSkinMidR", (DX1 + 0.03, BW, PZ0 - 0.002), (BX1 - 0.002, H, PZ0), "bathwall", cell=0.2, group=BATH_CUT)
block("DormBathSkinMidT", (DX0 - 0.03, BDH2 + 0.05, PZ0 - 0.002), (DX1 + 0.03, H, PZ0), "bathwall", cell=0.2, group=BATH_CUT)
# (the tops of its walls capped, as the room's are seen from above; the sides' from the back's inner edge on, the wall across's between them)
for nm, lo, hi in (("Back", (BX0 - WALL - 0.004, H, BZ0 - WALL - 0.004), (BX1 + WALL + 0.004, H + 0.03, BZ0 + 0.004)),
                   ("Left", (BX0 - WALL - 0.004, H, BZ0 + 0.004), (BX0 + 0.004, H + 0.03, BZ1)),
                   ("Mid", (BX0 + 0.004, H, PZ0 - 0.004), (BX1 - 0.004, H + 0.03, PZ1 + 0.004)),
                   ("Right", (BX1 - 0.004, H, BZ0 + 0.004), (BX1 + WALL + 0.004, H + 0.03, BZ1))):
    block(f"DormBathCap{nm}", lo, hi, "wood", group=BATH_CUT if nm in ("Right", "Mid") else BACK_CUT)
# (the doorway from the room: dark jambs and head through the wall (away with the back wall); its sill up to the board floor (it stays, a
# step up onto the changing room's floor))
for nm, lo, hi in (("L", (BD0 - 0.04, 0.0, RZ0 - WALL - 0.004), (BD0, BDH, RZ0 + 0.012)), ("R", (BD1, 0.0, RZ0 - WALL - 0.004), (BD1 + 0.04, BDH, RZ0 + 0.012)),
                   ("T", (BD0 - 0.04, BDH, RZ0 - WALL - 0.004), (BD1 + 0.04, BDH + 0.05, RZ0 + 0.012))):
    block(f"DormBathJamb{nm}", lo, hi, "lacquer", group=BACK_CUT)
block("DormBathSill", (BD0, 0.0, RZ0 - WALL), (BD1, BF, RZ0 + 0.01), "wood")
# (under the back wall either side of the doorway, the sill carried along the changing room's front to its walls (item 1640): the back wall
# taken away while the view's behind the room, its floor ends on that, not on a gap down to nothing; 2 mm inside the wall's faces)
for nm, x0_, x1_ in (("L", BX0, BD0), ("R", BD1, BX1)):
    block(f"DormBackFoot{nm}", (x0_, 0.0, RZ0 - WALL + 0.002), (x1_, BF, RZ0 - 0.002), "wood")
# (the bath's doorway in the wall across: hinoki jambs and head lining it (away with the wall), a lip across its foot a little over the board
# floor (it stays, the floor's))
for nm, lo, hi in (("L", (DX0 - 0.03, 0.0, PZ0 - 0.004), (DX0, BDH2, PZ1 + 0.004)), ("R", (DX1, 0.0, PZ0 - 0.004), (DX1 + 0.03, BDH2, PZ1 + 0.004)),
                   ("T", (DX0 - 0.03, BDH2, PZ0 - 0.004), (DX1 + 0.03, BDH2 + 0.05, PZ1 + 0.004))):
    block(f"DormBathInJamb{nm}", lo, hi, "hinoki", group=BATH_CUT)
block("DormBathLip", (DX0, 0.0, PZ0), (DX1, BF + 0.012, PZ1 + 0.004), "hinoki")
# (its door, slid open to the left along the wall across on the changing room's side: a hinoki frame round a frosted pane, on its rail)
DS0 = DX0 - 0.58
block("DormBathInDoor", (DS0, BF + 0.01, PZ1 + 0.006), (DS0 + 0.6, BDH2 - 0.012, PZ1 + 0.026), "hinoki", group=BATH_CUT)
block("DormBathInPane", (DS0 + 0.06, BF + 0.09, PZ1 + 0.004), (DS0 + 0.54, BDH2 - 0.08, PZ1 + 0.028), "frost", group=BATH_CUT)
block("DormBathInRail", (DS0 - 0.02, BDH2 - 0.01, PZ1 + 0.004), (DX1 + 0.03, BDH2 + 0.02, PZ1 + 0.03), "chrome", group=BATH_CUT)

# (the tub: a deep square box of hinoki at the bath's left, its four boards' edges eased, a rim round its top a little proud of them; the
# water a hand under the rim; its lid of three boards across it, two over its front and the third laid on them, its back left open; item
# 1244: the back board and the one laid on it a piece of their own (DormTubLid), lifted forward onto the front one as the game has someone
# get into the tub, the tub open but for its front, and back again as they're out)
TX0, TX1, TZ0, TZ1 = BX0 + 0.03, BX0 + 0.73, BZ0 + 0.03, PZ0 - 0.03
TT, TW, RO, RT = BW + 0.58, 0.045, 0.008, 0.022
for nm, lo, hi in (("Front", (TX0, BW, TZ1 - TW), (TX1, TT, TZ1)), ("Back", (TX0, BW, TZ0), (TX1, TT, TZ0 + TW)),
                   ("Left", (TX0, BW, TZ0 + TW - 0.002), (TX0 + TW, TT, TZ1 - TW + 0.002)),
                   ("Right", (TX1 - TW, BW, TZ0 + TW - 0.002), (TX1, TT, TZ1 - TW + 0.002))):
    soft(f"DormTub{nm}", lo, hi, "hinoki", r=0.01)
for nm, lo, hi in (("Front", (TX0 - RO, TT, TZ1 - TW - 0.004), (TX1 + RO, TT + RT, TZ1 + RO)),
                   ("Back", (TX0 - RO, TT, TZ0 - RO), (TX1 + RO, TT + RT, TZ0 + TW + 0.004)),
                   ("Left", (TX0 - RO, TT, TZ0 + TW + 0.004), (TX0 + TW + 0.004, TT + RT, TZ1 - TW - 0.004)),
                   ("Right", (TX1 - TW - 0.004, TT, TZ0 + TW + 0.004), (TX1 + RO, TT + RT, TZ1 - TW - 0.004))):
    block(f"DormTubRim{nm}", lo, hi, "hinoki")
block("DormBathWater", (TX0 + TW + 0.002, TT - 0.13, TZ0 + TW + 0.002), (TX1 - TW - 0.002, TT - 0.128, TZ1 - TW - 0.002), "water", group="DormTubWater")
for k, (z1, y0) in enumerate(((TZ1 + RO, TT + RT), (TZ1 + RO - 0.3, TT + RT), (TZ1 + RO - 0.29, TT + RT + 0.022))):
    block(f"DormTubLid{k}", (TX0 - RO, y0, z1 - 0.3), (TX1 + RO, y0 + 0.022, z1), "hinoki", group="DormTubLid" if k else None)

# (the washing place at the bath's right: slatted hinoki boards on two runners; the tap low on the back wall to sit at, its two knobs (the
# left's red dot hot), its spout; the shower's rail at its left, the shower on it, its hose; the mirror over the tap; a rack at its right
# with the three bottles; the stool facing the tap, the bucket by it)
WX0, WX1 = TX1 + RO + 0.022, BX1 - 0.02
for k, x0 in enumerate((WX0 + 0.06, WX1 - 0.1)):
    block(f"DormSunokoRun{k}", (x0, BW, BZ0 + 0.05), (x0 + 0.04, BW + 0.02, PZ0 - 0.05), "hinoki")
SY = BW + 0.035
for k in range(9):
    z0 = BZ0 + 0.06 + k * 0.095
    block(f"DormSunoko{k}", (WX0, BW + 0.02, z0), (WX1, SY, z0 + 0.065), "hinoki")
TAPX, WZ = (WX0 + WX1) / 2 + 0.03, BZ0 + 0.002
# (the tap, the shower, the mirror and the bottles' rack on the bath's back wall: away with it (item 1640))
block("DormTapBar", (TAPX - 0.13, BW + 0.53, WZ), (TAPX + 0.13, BW + 0.57, WZ + 0.04), "chrome", group=BACK_CUT)
for k, dx in enumerate((-0.15, 0.15)):
    soft(f"DormTapKnob{k}", (TAPX + dx - 0.03, BW + 0.515, WZ + 0.004), (TAPX + dx + 0.03, BW + 0.585, WZ + 0.05), "chrome", r=0.012, group=BACK_CUT)
block("DormTapHot", (TAPX - 0.158, BW + 0.543, WZ + 0.05), (TAPX - 0.142, BW + 0.557, WZ + 0.053), "flask", group=BACK_CUT)
block("DormTapSpout", (TAPX - 0.015, BW + 0.535, WZ + 0.04), (TAPX + 0.015, BW + 0.553, WZ + 0.15), "chrome", group=BACK_CUT)
block("DormTapSpoutTip", (TAPX - 0.015, BW + 0.51, WZ + 0.13), (TAPX + 0.015, BW + 0.535, WZ + 0.15), "chrome", group=BACK_CUT)
SRX = TAPX - 0.26
block("DormShowerRail", (SRX - 0.01, BW + 0.7, WZ), (SRX + 0.01, BW + 1.4, WZ + 0.02), "chrome", group=BACK_CUT)
soft("DormShowerHead", (SRX - 0.04, BW + 1.12, WZ + 0.02), (SRX + 0.04, BW + 1.32, WZ + 0.07), "chrome", r=0.015, group=BACK_CUT)
block("DormShowerHoseA", (TAPX - 0.096, BW + 0.3, WZ + 0.01), (TAPX - 0.08, BW + 0.53, WZ + 0.026), "chrome", group=BACK_CUT)
block("DormShowerHoseB", (SRX + 0.014, BW + 0.3, WZ + 0.01), (TAPX - 0.08, BW + 0.316, WZ + 0.026), "chrome", group=BACK_CUT)
block("DormShowerHoseC", (SRX + 0.014, BW + 0.316, WZ + 0.01), (SRX + 0.03, BW + 1.12, WZ + 0.026), "chrome", group=BACK_CUT)
block("DormBathMirror", (TAPX - 0.14, BW + 0.68, WZ), (TAPX + 0.14, BW + 1.1, WZ + 0.004), "mirror", group=BACK_CUT)
RKX0, RKX1, RKY = TAPX + 0.15, BX1 - 0.006, BW + 0.8
block("DormBathRack", (RKX0, RKY, WZ), (RKX1, RKY + 0.012, WZ + 0.09), "chrome", group=BACK_CUT)
for k, mat in enumerate(("bottle_w", "bottle_g", "bottle_b")):
    bx_, bz_ = RKX0 + 0.024 + k * 0.047, WZ + 0.045
    lathe(f"DormBathBottle{k}", bx_, RKY + 0.012, bz_, [(0.021, 0.0), (0.022, 0.15), (0.012, 0.17), (0.009, 0.18)], mat, 8, group=BACK_CUT)
    block(f"DormBathPump{k}", (bx_ - 0.005, RKY + 0.192, bz_ - 0.005), (bx_ + 0.005, RKY + 0.212, bz_ + 0.005), "bottle_w", group=BACK_CUT)
    block(f"DormBathPumpN{k}", (bx_ - 0.005, RKY + 0.204, bz_), (bx_ + 0.005, RKY + 0.212, bz_ + 0.03), "bottle_w", group=BACK_CUT)
STX, STZ = TAPX, BZ0 + 0.42
for k, x0 in enumerate((STX - 0.12, STX + 0.095)):
    block(f"DormStoolLeg{k}", (x0, SY, STZ - 0.09), (x0 + 0.025, SY + 0.2, STZ + 0.09), "hinoki")
soft("DormStoolSeat", (STX - 0.125, SY + 0.2, STZ - 0.1), (STX + 0.125, SY + 0.232, STZ + 0.1), "hinoki", r=0.008, segs=1)
lathe("DormBucket", WX1 - 0.13, SY, STZ + 0.3, [(0.095, 0.0), (0.1, 0.008), (0.1065, 0.058), (0.1085, 0.06), (0.11, 0.08), (0.1088, 0.082),
                                                (0.112, 0.105), (0.103, 0.105), (0.09, 0.014), (0.03, 0.012)], "hinoki", 10,
      bands=["hinoki", "hinoki", "copper", "copper", "copper", "hinoki", "hinoki", "hinoki", "hinoki"])

# (the toilet at the changing room's left end, its cistern against the left wall, facing in toward the way in: the cistern with the basin on
# its lid and the basin's tap (the water that fills it running over your hands first); its bowl, a long round; its seat and its lid shut;
# the warm-water seat's works at its back, its buttons on an arm at its right (toward the room's wall))
WCZ = (PZ1 + BZ1) / 2 - 0.03
soft("DormWcTank", (BX0, BF + 0.36, WCZ - 0.2), (BX0 + 0.2, BF + 0.8, WCZ + 0.2), "frp", r=0.02)
lathe("DormWcHand", BX0 + 0.1, BF + 0.8, WCZ, [(0.07, 0.0), (0.088, 0.015), (0.097, 0.045), (0.087, 0.045), (0.06, 0.022), (0.02, 0.018)],
      "frp", 12, sz=1.75)
lathe("DormWcTap", BX0 + 0.022, BF + 0.8, WCZ, [(0.01, 0.0), (0.009, 0.09), (0.012, 0.1)], "chrome", 8)
block("DormWcTapSpout", (BX0 + 0.02, BF + 0.885, WCZ - 0.009), (BX0 + 0.075, BF + 0.9, WCZ + 0.009), "chrome")
lathe("DormWcBowl", BX0 + 0.43, BF, WCZ, [(0.12, 0.0), (0.105, 0.16), (0.15, 0.33), (0.165, 0.37)], "frp", 16, sx=1.3)
soft("DormWcBody", (BX0 + 0.2, BF + 0.37, WCZ - 0.17), (BX0 + 0.33, BF + 0.47, WCZ + 0.17), "frp", r=0.02)
soft("DormWcSeat", (BX0 + 0.33, BF + 0.37, WCZ - 0.18), (BX0 + 0.66, BF + 0.395, WCZ + 0.18), "frp", r=0.012, segs=1)
soft("DormWcLid", (BX0 + 0.335, BF + 0.395, WCZ - 0.172), (BX0 + 0.655, BF + 0.42, WCZ + 0.172), "frp", r=0.02)
block("DormWcPanel", (BX0 + 0.36, BF + 0.39, WCZ + 0.18), (BX0 + 0.56, BF + 0.43, WCZ + 0.235), "frp")
for k, (dx, mat) in enumerate(((0.39, "flask"), (0.44, "bathmat"), (0.49, "bathmat"))):
    block(f"DormWcButton{k}", (BX0 + dx, BF + 0.43, WCZ + 0.195), (BX0 + dx + 0.025, BF + 0.436, WCZ + 0.22), mat)
# (the paper on the room's wall at its right, under its chrome cover (away with the wall, item 1640); the slippers just in from the way in,
# toes to it, as they're left)
PX_ = BX0 + 0.5
block("DormWcPaperCover", (PX_ - 0.07, BF + 0.7, BZ1 - 0.13), (PX_ + 0.07, BF + 0.71, BZ1), "chrome", group=BACK_CUT)
block("DormWcPaperLip", (PX_ - 0.07, BF + 0.665, BZ1 - 0.13), (PX_ + 0.07, BF + 0.7, BZ1 - 0.12), "chrome", group=BACK_CUT)
for k, dx in enumerate((-0.065, 0.058)):
    block(f"DormWcPaperArm{k}", (PX_ + dx, BF + 0.625, BZ1 - 0.075), (PX_ + dx + 0.007, BF + 0.665, BZ1), "chrome", group=BACK_CUT)
tube("DormWcPaper", BZ1 - 0.065, BF + 0.645, PX_ - 0.058, PX_ + 0.058, 0.052, "sheet", 10, group=BACK_CUT, axis="x")
for sd in (-1, 1):
    soft(f"DormWcSlipper{sd}", (BD0 + 0.08, BF, BZ1 - 0.21 + sd * 0.055 - 0.04), (BD0 + 0.3, BF + 0.025, BZ1 - 0.21 + sd * 0.055 + 0.04), "wcslipper",
         r=0.012, segs=1)

# (the basin at the changing room's right against the right wall: its cabinet on the floor (it stays as the wall's taken away), its two
# doors, a white bowl on its top and the tap behind it; the mirror cabinet over it, on the wall (away with it). Item 1244: a slim one, 19 cm
# deep (it was 32, a full one's), its bowl an oval drawn in to it: the way in from the room's doorway to the bath's passes between it and
# the toilet's front, those who live in going through side on (their heads 50 cm across, the owner's 57 front to back, their hands 62 at
# their sides), and at 32 they'd have had 42 cm there)
WZ0_, WZ1_, WD_ = BZ1 - 0.39, BZ1 - 0.05, 0.19
soft("DormWashCabinet", (BX1 - WD_, BF, WZ0_), (BX1 - 0.002, BF + 0.78, WZ1_), "frp", r=0.012, segs=1)
block("DormWashSeam", (BX1 - WD_ - 0.003, BF + 0.06, (WZ0_ + WZ1_) / 2 - 0.002), (BX1 - WD_, BF + 0.7, (WZ0_ + WZ1_) / 2 + 0.002), "dark")
for k, dz in enumerate((-0.03, 0.022)):
    block(f"DormWashPull{k}", (BX1 - WD_ - 0.01, BF + 0.6, (WZ0_ + WZ1_) / 2 + dz), (BX1 - WD_, BF + 0.68, (WZ0_ + WZ1_) / 2 + dz + 0.008), "chrome")
LX, LZ = BX1 - 0.112, (WZ0_ + WZ1_) / 2
lathe("DormWashBowl", LX, BF + 0.78, LZ, [(0.05, 0.0), (0.1, 0.022), (0.125, 0.075), (0.116, 0.08), (0.085, 0.04), (0.035, 0.031)], "frp", 12,
      sx=0.6)
lathe("DormWashTap", BX1 - 0.02, BF + 0.78, LZ, [(0.016, 0.0), (0.013, 0.14), (0.016, 0.15)], "chrome", 8)
block("DormWashSpout", (LX + 0.01, BF + 0.905, LZ - 0.01), (BX1 - 0.02, BF + 0.925, LZ + 0.01), "chrome")
block("DormWashLever", (BX1 - 0.04, BF + 0.93, LZ - 0.01), (BX1 - 0.01, BF + 0.945, LZ + 0.01), "chrome")
block("DormWashMirrorCab", (BX1 - 0.12, BF + 1.05, WZ0_), (BX1, BF + 1.72, WZ1_), "frp", group=BATH_CUT)
block("DormWashMirror", (BX1 - 0.124, BF + 1.1, WZ0_ + 0.03), (BX1 - 0.12, BF + 1.67, WZ1_ - 0.03), "mirror", group=BATH_CUT)
# (a hand towel on its ring by the bath's doorway, on the wall across at its right (away with it); the bath mat before the doorway)
block("DormBathTowelBar", (DX1 + 0.05, BF + 1.15, PZ1), (BX1 - 0.02, BF + 1.17, PZ1 + 0.045), "chrome", group=BATH_CUT)
soft("DormBathTowel", (DX1 + 0.055, BF + 0.8, PZ1 + 0.012), (BX1 - 0.025, BF + 1.18, PZ1 + 0.05), "towel", r=0.012, group=BATH_CUT)
soft("DormBathMat", (DX0 + 0.03, BF, PZ1 + 0.03), (DX1 - 0.03, BF + 0.012, PZ1 + 0.35), "bathmat", r=0.006)

# ---------------------------------------------------------------------------------------------------- its door, sliding into the wall
# (item 519, the owner's 「衛浴的門要正式點，日式拉門 有設計感」: it was a frosted pane in a plain dark slab over a board, the work clothes
# hung over it. Now a proper Japanese sliding door, as a house's changing room's is: a dark lacquered frame (its stiles 4.5 cm, its top rail
# 5, its foot 9, a mid rail over the panel), a hinoki board panel under it in three boards, and over it frosted glass behind a lattice of
# light hinoki, set back in the frame: its uprights in pairs (吹寄せ), crossed by two rails; a rounded iron pull either face on its leading
# stile. 3.4 cm thick in the wall's middle, sliding left into the wall's pocket: a piece of its own, the game slides it. The work clothes off
# it (they hid it), on their hook on the wall beside it)
DZ = RZ0 - WALL / 2
DOOR = "DormBathDoor"
FT = 0.017                                      # (the frame's half thickness)
DX0_, DX1_, DY0, DY1 = BD0 - 0.002, BD1 + 0.002, BF, BDH - 0.004
ST, TRL, FRL, MRL = 0.045, 0.05, 0.09, 0.035    # (its stiles' width, its top, foot and mid rails' heights)
PY = DY0 + 0.5                                  # (the panel's top, the mid rail over it)
GX0, GX1, GY0, GY1 = DX0_ + ST, DX1_ - ST, PY + MRL, DY1 - TRL   # (the glass's opening)
for nm, lo, hi in (("L", (DX0_, DY0, DZ - FT), (DX0_ + ST, DY1, DZ + FT)), ("R", (DX1_ - ST, DY0, DZ - FT), (DX1_, DY1, DZ + FT)),
                   ("T", (GX0, GY1, DZ - FT), (GX1, DY1, DZ + FT)), ("B", (GX0, DY0, DZ - FT), (GX1, DY0 + FRL, DZ + FT)),
                   ("M", (GX0, PY, DZ - FT), (GX1, GY0, DZ + FT))):
    block(f"DormBathDoor{nm}", lo, hi, "lacquer", group=DOOR)
# (the panel: a hinoki board 6 mm back from the frame's faces either side, two thin dark battens over its joints)
block("DormBathDoorPanel", (GX0, DY0 + FRL, DZ - 0.011), (GX1, PY, DZ + 0.011), "hinoki", group=DOOR)
for k in (1, 2):
    bx = GX0 + (GX1 - GX0) * k / 3
    block(f"DormBathDoorBatten{k}", (bx - 0.006, DY0 + FRL, DZ - 0.014), (bx + 0.006, PY, DZ + 0.014), "lacquer", group=DOOR)
# (the glass, thin in the middle; the lattice before it either side, 6 mm back from the frame's faces: its uprights in three pairs, each
# two 1.2 cm bars 1.2 cm apart, and two rails across them a millimetre behind their faces (no face shared where they cross))
block("DormBathDoorPane", (GX0, GY0, DZ - 0.003), (GX1, GY1, DZ + 0.003), "frost", group=DOOR)
for k in (1, 2, 3):
    cx = GX0 + (GX1 - GX0) * k / 4
    for sd in (-1, 1):
        bx = cx + sd * 0.012
        block(f"DormBathDoorBar{k}{'ab'[sd > 0]}", (bx - 0.006, GY0, DZ - 0.011), (bx + 0.006, GY1, DZ + 0.011), "hinoki", group=DOOR)
# (a band of three close thin rails low over the mid rail (横繁), one across over the middle: the lattice's rhythm, dense under, open over)
for k, (f, hw) in enumerate(((0.05, 0.004), (0.085, 0.004), (0.12, 0.004), (0.56, 0.006))):
    by = GY0 + (GY1 - GY0) * f
    block(f"DormBathDoorRail{k}", (GX0, by - hw, DZ - 0.010), (GX1, by + hw, DZ + 0.010), "hinoki", group=DOOR)
# (its pull: a rounded bright plate on the leading stile, either face, its dark hollow in it, at a hand's height (iron, dark on the dark
# frame, it wasn't seen))
PX, PYU = DX1_ - ST / 2, 0.57
for sd in (-1, 1):
    zf = DZ + sd * FT
    soft(f"DormBathDoorPull{'ab'[sd > 0]}", (PX - 0.016, PYU, min(zf, zf + sd * 0.003)), (PX + 0.016, PYU + 0.06, max(zf, zf + sd * 0.003)), "chrome", r=0.008, group=DOOR)
    block(f"DormBathDoorHollow{'ab'[sd > 0]}", (PX - 0.009, PYU + 0.012, min(zf, zf + sd * 0.0042)), (PX + 0.009, PYU + 0.048, max(zf, zf + sd * 0.0042)), "dark", group=DOOR)
# (the work clothes: on one hook on the wall left of the door, between the calendar and the doorway's jamb (1 cm clear of each), the
# apron over the happi coat; the room's own, not the door's)
HX = (0.66 + BD0 - 0.04) / 2
block("DormHook0", (HX - 0.012, 1.7, RZ0), (HX + 0.012, 1.73, RZ0 + 0.03), "iron", group=BACK_CUT)
soft("DormCloth0", (HX - 0.14, 1.7 - 0.72, RZ0 + 0.004), (HX + 0.14, 1.7, RZ0 + 0.028), "happi", r=0.012, group=BACK_CUT)
soft("DormCloth1", (HX - 0.13, 1.7 - 0.6, RZ0 + 0.03), (HX + 0.13, 1.69, RZ0 + 0.052), "apron", r=0.012, group=BACK_CUT)

# (item 2031: the tub's own floor, seen with no water in it; the tap over it on the bath's back wall, what runs from it the game's to show; a tin of bath salts on the window's sill)
block("DormTubFloor", (TX0 + TW, BW, TZ0 + TW), (TX1 - TW, BW + 0.03, TZ1 - TW), "hinoki", no="LRDBF", cell=0.15)
g = "TgTub"
pipe("DormTubTap", [(TX1 - 0.17, TT + 0.17, BZ0 + 0.003), (TX1 - 0.17, TT + 0.172, BZ0 + 0.06), (TX1 - 0.17, TT + 0.155, BZ0 + 0.10), (TX1 - 0.17, TT + 0.12, BZ0 + 0.105)], 0.011, "chrome", 8, BACK_CUT)
lathe("DormTubTapKnob", TX1 - 0.17, TT + 0.178, BZ0 + 0.05, [(0.008, 0.0), (0.008, 0.014), (0.018, 0.016), (0.016, 0.03)], "chrome", 8, group=BACK_CUT)
block("DormTubStream", (TX1 - 0.177, TT - 0.5, BZ0 + 0.099), (TX1 - 0.163, TT + 0.12, BZ0 + 0.112), "water", group="DormTapWater", no="UD")
# (with something in it (the game's: which): yuzu bobbing on it, gold; cypress, green, balls of the wood; milk, white. In water like that nothing's seen through)
for k, (t, b, bt) in enumerate((("#ecd57a", "zab_y", "#f2b62a"), ("#a9c79a", "hinoki", None), ("#f6f3ea", None, None))):
    block(f"DormTubColour{k}", (TX0 + TW + 0.002, TT - 0.13, TZ0 + TW + 0.002), (TX1 - TW - 0.002, TT - 0.128, TZ1 - TW - 0.002), "bottle_w", group=f"DormTubWater{k + 1}", tint=t, no="LRDBF", cell=0.12)
    for j, (u, v, r_) in enumerate(((0.17, 0.1, 0.03), (0.85, 0.29, 0.027), (0.6, 0.07, 0.029), (0.1, 0.33, 0.026)) if b else ()):
        x, z = TX0 + TW + (TX1 - TX0 - 2 * TW) * u, TZ0 + TW + (TZ1 - TZ0 - 2 * TW) * v
        lathe(f"DormTubBob{k}{j}", x, TT - 0.128 - r_ * 0.45, z, [(r_ * 0.86, 0.0), (r_, r_ * 0.5), (r_ * 0.86, r_), (r_ * 0.45, r_ * 1.35)], b, 10, group=f"DormTubWater{k + 1}", tint=bt)
lathe("DormBathSalts", BWX0 + 0.09, BWY0 + 0.004, BZ0 - 0.012, [(0.026, 0.0), (0.026, 0.052), (0.028, 0.052), (0.028, 0.066)], "mint", 10, group=BACK_CUT, bands=["terra", "pale", "pale"])

# ---------------------------------------------------------------------------------------------------- the balcony (item 2015)
# (out past the right wall, as an old town house's drying deck is: boards along it, a rail of bars, four posts and a frame over them; two bamboo poles across its ends' arms for the washing, a few
# pegs left on the outer; a pair of slippers by the door, a pot plant, the cooler's box in its corner. The washing itself is dormlife.py's (DryShirt, DryTowel): the game hangs it)
QX0, QX1, QZ = X1 + WALL, 3.05, 1.35
LINE_X, LINE_Y = 2.70, 0.80
for k, z in enumerate((-1.2, -0.4, 0.4, 1.2)):
    block(f"DormDeckJoist{k}", (QX0 + 0.004, -0.09, z - 0.03), (QX1 - 0.03, 0.03, z + 0.03), "lacquer")
# (item 2031: closed under its boards, as the whole floor is: nothing seen through their gaps)
block("DormDeckUnder", (QX0, SLAB, -QZ + 0.03), (QX1 - 0.03, 0.028, QZ - 0.03), "dark", no="LRBF")
DECK = 7
for k in range(DECK):
    a = QX0 + 0.034 + (QX1 - 0.03 - QX0 - 0.034) * k / DECK
    b = QX0 + 0.034 + (QX1 - 0.03 - QX0 - 0.034) * (k + 1) / DECK - 0.009
    block(f"DormDeck{k}", (a, 0.03, -QZ + 0.03), (b, FLOOR, QZ - 0.03), "boards")
for nm, lo, hi in (("O", (QX1 - 0.03, SLAB, -QZ), (QX1, FLOOR + 0.004, QZ)), ("F", (QX0 + 0.004, SLAB, QZ - 0.03), (QX1 - 0.03, FLOOR + 0.004, QZ)), ("B", (QX0 + 0.004, SLAB, -QZ), (QX1 - 0.03, FLOOR + 0.004, -QZ + 0.03))):
    block(f"DormDeckEdge{nm}", lo, hi, "wood")
PW = 0.045
for i, x in enumerate((QX0 + 0.006, QX1 - PW)):
    for j, z in enumerate((-QZ + 0.002, QZ - PW - 0.002)):
        block(f"DormDeckPost{i}{j}", (x, FLOOR + 0.004, z), (x + PW, 1.4, z + PW), "wood")
IX0, IX1, IZ = QX0 + 0.006 + PW, QX1 - PW, QZ - PW - 0.002
block("DormDeckBeamO", (QX1 - PW + 0.004, 1.352, -IZ), (QX1 - 0.004, 1.396, IZ), "wood")
for nm, z in (("F", IZ + 0.004), ("B", -QZ + 0.006)):
    block(f"DormDeckBeam{nm}", (IX0, 1.352, z), (IX1, 1.396, z + PW - 0.008), "wood")
    # (the arm the poles lie across)
    block(f"DormDeckArm{nm}", (IX0, LINE_Y - 0.05, z + 0.006), (IX1, LINE_Y - 0.013, z + PW - 0.014), "wood")
RY0, RY1 = 0.115, 0.505
for nm, y0, y1, w in (("Top", RY1, RY1 + 0.03, 0.006), ("Low", RY0 - 0.026, RY0, 0.012)):
    block(f"DormDeckRail{nm}O", (QX1 - PW + w, y0, -IZ), (QX1 - w, y1, IZ), "wood")
    for e, z in (("F", IZ), ("B", -QZ + 0.002)):
        block(f"DormDeckRail{nm}{e}", (IX0, y0, z + w), (IX1, y1, z + PW - w), "wood")


def bars(tag, pts, s=0.008):
    """the rail's bars: their four sides only, their ends let into the rails"""
    bm = bmesh.new()
    for x, z in pts:
        c = [(x - s, z - s), (x + s, z - s), (x + s, z + s), (x - s, z + s)]
        lo, up = [bm.verts.new(P(a, RY0 - 0.001, b)) for a, b in c], [bm.verts.new(P(a, RY1 + 0.001, b)) for a, b in c]
        for k in range(4):
            bm.faces.new((lo[k], lo[(k + 1) % 4], up[(k + 1) % 4], up[k]))
    for f in bm.faces:
        f.normal_update()
    # (each bar's sides outward)
    for f in list(bm.faces):
        m = sum((v.co for v in f.verts), Vector()) / 4
        near = min(pts, key=lambda q: (P(q[0], 0, q[1]).xy - m.xy).length)
        if f.normal.dot(m - Vector((*P(near[0], 0, near[1]).xy, m.z))) < 0:
            f.normal_flip()
    T._paint(bm, f"DormDeckBars{tag}", ["wood"])
    return T._link(f"DormDeckBars{tag}", bm, ["trim"], None)


NO, NE_ = 20, 8
bars("O", [(QX1 - PW / 2, -IZ + 2 * IZ * (k + 0.5) / NO) for k in range(NO)])
for e, z in (("F", IZ + PW / 2), ("B", -QZ + 0.002 + PW / 2)):
    bars(e, [(IX0 + (IX1 - IX0) * (k + 0.5) / NE_, z) for k in range(NE_)])
for k, x in enumerate((LINE_X, LINE_X + 0.2)):
    tube(f"DormDeckPole{k}", x, LINE_Y, -QZ - 0.03, QZ + 0.03, 0.013, "hinoki", 8)
for k, (z, mat) in enumerate(((-0.92, "bathmat"), (-0.86, "flask"), (-0.62, "frp"), (0.3, "flask"), (0.37, "bathmat"), (0.9, "wcslipper"))):
    block(f"DormPeg{k}", (LINE_X + 0.2 - 0.019, LINE_Y - 0.034, z - 0.006), (LINE_X + 0.2 + 0.019, LINE_Y + 0.02, z + 0.006), mat)
for sd in (-1, 1):
    soft(f"DormDeckSlipper{sd}", (QX0 + 0.1, FLOOR, -0.8 + sd * 0.05 - 0.037), (QX0 + 0.3, FLOOR + 0.024, -0.8 + sd * 0.05 + 0.037), "wcslipper", r=0.012, segs=1)
lathe("DormDeckPot", 2.86, FLOOR, 1.14, [(0.05, 0.0), (0.07, 0.085), (0.076, 0.085), (0.076, 0.105), (0.062, 0.105)], "flask", 12)
lathe("DormDeckSoil", 2.86, FLOOR + 0.092, 1.14, [(0.066, 0.0), (0.066, 0.004)], "soil", 12)
# (item 2031: shiso, for the kitchen downstairs: its leaves one by one)
rnd = T._rand("shiso")
fo = Foliage("DormDeckLeaves", to=P)
for k in range(3):
    a = k * 2.1 + 0.4
    foot = Vector((2.86 + math.cos(a) * 0.022, FLOOR + 0.095, 1.14 + math.sin(a) * 0.022))
    head = foot + Vector((math.cos(a) * 0.045, 0.17 + 0.03 * (k % 2), math.sin(a) * 0.045))
    fo.thread([foot, (foot + head) / 2 + Vector((0, 0.008, 0)), head], 0.007, 0.004, leaf_lin("#5b7a3a"), leaf_lin("#86a555"))
    for j in range(5):
        t = 0.3 + 0.17 * j
        q = foot + (head - foot) * t
        for sd in (-1, 1):
            b = a + j * 1.57 + (0 if sd > 0 else math.pi)
            l = 0.072 - 0.007 * j + rnd.uniform(-0.006, 0.006)
            fo.leaf(q, q + Vector((math.cos(b) * l, 0.012 + 0.012 * j - 0.018, math.sin(b) * l)), 0.05 - 0.005 * j, leaf_lin("#4d7d33"), leaf_lin("#8fbf57"), n=4, at=0.42, fold=0.14, arch=0.2)
deck_leaves = fo.done()
soft("DormCooler", (2.63, FLOOR + 0.03, -1.29), (2.98, FLOOR + 0.34, -1.11), "frp", r=0.014, segs=1)
for k, x in enumerate((2.68, 2.9)):
    block(f"DormCoolerFoot{k}", (x, FLOOR, -1.28), (x + 0.03, FLOOR + 0.03, -1.12), "dark")
tube("DormCoolerFan", 2.765, FLOOR + 0.185, -1.112, -1.104, 0.115, "dark", 16)
for k in range(3):
    block(f"DormCoolerGrille{k}", (2.665, FLOOR + 0.128 + 0.05 * k, -1.106), (2.865, FLOOR + 0.138 + 0.05 * k, -1.1), "frp")

# ---------------------------------------------------------------------------------------------------- the quilts laid out: their pictures only
# (item 1384, the owner's 「棉被花紋改回原本樣式」: deep blue with white kasuri marks, pink with small flowers, drawn as they were: the noise before them drawn from in the same order.
# The game lays them over whoever's asleep; the pieces here only carry them into the file: it takes their materials and drops them)
N = 512
for a in ((2, 8, 3), (6, 3, 3), (8, 8, 4)):
    fbm(N, *a)
vnoise(N, 160, 160)
for a in ((2, 10, 3), (3, 3, 3), (10, 10, 4)):
    fbm(N, *a)
blue = mix((0.16, 0.26, 0.5), (0.92, 0.92, 0.95), smooth(0.88, 0.94, vnoise(N, 60, 30)) * 0.85)
pink = mix((0.9, 0.62, 0.66), (0.98, 0.95, 0.9), smooth(0.85, 0.9, vnoise(N, 40, 40)) * 0.8)
for k, (nm, c) in enumerate((("DormFutonBlue", pbr("DormFutonBlue", (1, 1, 1), tex=image("dorm_futon_b", np.clip(blue, 0, 1).astype(np.float32)), rough=0.9)),
                             ("DormFutonPink", pbr("DormFutonPink", (1, 1, 1), tex=image("dorm_futon_p", np.clip(pink, 0, 1).astype(np.float32)), rough=0.9)),
                             ("DormSheet", pbr("DormSheet", lin("#f2efe8"), rough=0.9)))):
    T.MATS[nm] = c
    block(f"DormPrint{k}", (0.1 * k, -0.15, 0.0), (0.1 * k + 0.05, -0.1, 0.05), nm, group="DormPrints", no="LRDBF")

# ---------------------------------------------------------------------------------------------------- the shade, joined, named, marked
print("PIECES", {g or "Dorm": len(o) for g, o in T.GROUPS.items()})
# (what comes and goes throws none on what stays: it takes its own)
T.shade(skip=("DormWell", "DormPrints", "Glow", "MvDrum", "DormTapWater", "DormSinkWater", "DormLamp", "DormKotatsu"),
        alone=("Nk", "Nd", "Dc", "Sn", "Pd", "MvDrops", "MvTrash", "DormTubWater", "Cp", "DormFan", "MvFan", "DormHeater", "MvCurtain", "DormLedger", "DormPillowScreen", "MvKettle", "MvTetsubin", "MvCan", "MvLampPull", "DormTubLid", "MvShoji", "MvSash", "DormBathDoor", "DormBalconyDoor"))
PIVOTS = {
    "MvCurtainL": (CX + 0.03, 1.765, CUZ), "MvCurtainR": (CX + 0.03 + 2 * CW, 1.765, CUZ), "MvClockH": (0.45, 1.86, RZ0 + 0.0355), "MvClockM": (0.45, 1.86, RZ0 + 0.0385),
    "MvLampPull": (PLL[0], LY, PLL[1]), "MvFridgeDoor": (FX + 0.004, FLOOR, FZ0_ + 0.004), "MvKettle": (GX - 0.01, KY + 0.076, GZ), "MvKettleLid": (GX - 0.01, KY + 0.171, GZ),
    "MvSinkKnob": (X0 + 0.05, 0.672, 0.32), "MvRadioDial": (-2.296, RY0_ + 0.13, 1.517), "MvTetsubin": (HCX, TY, HCZ), "MvTetsubinLid": (HCX, TY + 0.093, HCZ),
    "MvWasherDoor": (DCX - 0.163, DCY, WMZ1 + 0.004), "MvDrum": (DCX, DCY, WMZ1), "MvCan": (CNX, FLOOR, CNZ), "MvDrops": (-0.9, FLOOR, -2.72), "MvTrash": (0.7, FLOOR + 0.02, 1.15), "MvFanHead": (FNX, FHY, FNZ - 0.035), "MvFanBlades": (FNX, FHY, FNZ - 0.035),
    "DormTubWater": (TX0, TT - 0.128, TZ0), **{f"DormTubWater{k}": (TX0, TT - 0.128, TZ0) for k in (1, 2, 3)}, "TgPlantLeaves": (PLX, SOILY, PLZ), "TgPlantBloom": (PLX, SOILY, PLZ), "DormFan": (FNX, FLOOR, FNZ), "DormHeater": (FNX, FLOOR, FNZ),
}
nodes = {}
for g, objs in T.GROUPS.items():
    nodes[g or "Dorm"] = T.joined(g or "Dorm", objs)
leaves.name, bloom.name, deck_leaves.name = "TgPlantLeaves", "TgPlantBloom", "DormDeckLeaves"
nodes.update({o.name: o for o in (leaves, bloom, deck_leaves)})
for g, at in PIVOTS.items():
    pivot(nodes[g], at)
root = bpy.data.objects.new("DormRoot", None)
bpy.context.collection.objects.link(root)
for o in nodes.values():
    o.parent = root
marks = []


def mark(name, x, y, z):
    e = bpy.data.objects.new(name, None)
    e.location = P(x, y, z)
    marks.append(e)


mark("DormLook", TCX + 0.4, 0.6, TCZ)
for k, (sx, sz, _) in enumerate(SEATS):
    mark(f"DormSeat{k}", sx, FLOOR + 0.07, sz)
for k, bx in enumerate(BEDS):
    mark(f"DormBed{k}", bx, FLOOR + 0.07, NZ + 0.205)
mark("DormStairTop", (SX0 + SX1) / 2, FLOOR, SZ0 - 0.25)
mark("DormStairFoot", (SX0 + SX1) / 2, FLOOR - RISE * 8, SZ0 + GO * 8)
# (where the wastebasket stands (item 1163): its foot's middle on the mats, 20 cm in from their right edge and their front)
mark("DormBinSpot", 0.7, FLOOR, 1.15)
# (the back wall's inner face (item 1640): the view out past it, the game takes the back wall and the bathroom's walls (DormBackCut) away)
mark("DormBackFace", 0.0, 0.0, Z0)
for e in marks:
    bpy.context.collection.objects.link(e)
    e.parent = root
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in nodes.values()}
print("DORM_TRIS", sum(tris.values()), tris)
export_dish(root, [*nodes.values(), root, *marks], os.path.join(OUT, "public", "models", "dorm.glb"), os.path.join(OUT, "blender", "dorm.blend"), PREVIEW)
print("DORM_DONE")
