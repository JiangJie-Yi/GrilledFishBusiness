"""The work counter's gas stove and its pans (gasStove.glb; item 461, the owner's, 2026-11-21: 「電鍋往左移，右邊加一個瓦斯爐灶，用平底鍋
來煎料。」「需要蛋有蛋料理，蛋花湯、玉子燒、蛋包飯等等..」): a one-burner gas hob (the counter left room for one burner only, between the rice
cooker moved left and the rice-ball things: a two-burner's 81 cm, scaled as the cooker is, ran over them), the frying pan on it; the square copper
tamagoyaki pan hung by it. (Item 1970, the owner's 「將湯鍋改成瓦斯爐，油炸台也是用瓦斯」: on the town gas as well, no can of its own any more: a
stainless hob dropped into the counter, a cast-iron burner and claws like the soup pot's ring (gasfit, gaspic), its knob on a plate at its right.)

Nodes (each its own, for the game to work):
- "HobTray", "HobPlate", "HobSpark": the stainless, still; "HobRing", "HobCap", "HobBase", "HobGrate", "HobClaw0-4": the cast iron, still.
- "StoveKnob0": the knob on the plate at its right, its axis at its origin (turned as the burner's lit).
- "StoveFlame0": the blue flames round the burner's head, out from under the pan's edge and up its side, their origin at the head's middle (shown,
  flickered and turned down by the game; small when off).
- "FryPan": the frying pan, its bottom's middle at its origin, resting on the burner's supports; its handle out to the left.
- "EggPan": the tamagoyaki pan (玉子焼き器), square, copper outside, tinned inside, its wooden handle toward the front; its bottom's middle
  at its origin (the game hangs it, and sets it on the burner for a tamagoyaki).
- "SoupPot": a little yukihira pot (雪平鍋), hammered aluminium, its wooden handle out to its left; its bottom's middle at its origin, where
  it waits on the counter at the stove's front left (the game sets it on the burner for an egg-drop soup).
- "StoveTools": what a stove's corner has by it (item 494, the owner's 「加入 鍋碗等料理用具」 round the stove): behind it a stoneware crock of
  tools standing in it, a ladle, a turner and a pair of long cooking chopsticks; at its front left a bowl of beaten egg with its chopsticks
  across it; still.

The frame: metres; y up; x across the stove (its left burner at -x); z out toward the cook in front of it (its knobs at +z); the stove's
foot's middle at the origin.
Low-poly (docs/MODELING.md): rounds at most 24 sides, ends laddered, about 800 triangles all told (the frying pan 250, the tamagoyaki pan 70).

Run:
    blender -b --factory-startup --python blender/gasstove.py -- <project path> [preview.png] [out.glb]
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
from atlas_kit import Atlas  # noqa: E402
import gasfit  # noqa: E402
import gaspic  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 and argv[1] != "-" else None
OUT = argv[2] if len(argv) > 2 else os.path.join(PROJECT, "public", "models", "gasStove.glb")
bpy.ops.wm.read_factory_settings(use_empty=True)


def P(x, y, z):
    """the game's frame (y up, z toward the cook) to Blender's (z up)"""
    return Vector((x, -z, y))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


M = {
    "steel": pbr("StoveSteel", lin("#b8bbbf"), rough=0.3, metal=0.8),
    "iron": pbr("StoveIron", lin("#1d1d1f"), rough=0.7),
    "pan": pbr("PanNonstick", lin("#2c2c30"), rough=0.45),
    "panin": pbr("PanInside", lin("#3d3d42"), rough=0.35),
    "bakelite": pbr("PanHandle", lin("#1f1c1a"), rough=0.5),
    "copper": pbr("PanCopper", lin("#c0683a"), rough=0.35, metal=0.7),
    "tin": pbr("PanTin", lin("#c9c8c2"), rough=0.4, metal=0.5),
    "wood": pbr("PanWood", lin("#b07a4a"), rough=0.6),
}

# ---- the measures
W, D, H = 0.34, 0.28, 0.085                 # (the body)
TOP_Y = H + 0.004                           # (the top plate's face)
BURN_X, BURN_Z = 0.05, -0.006               # (the burner: left of the middle (as -BURN_X), the knob's plate at the right)
CAP_R, CAP_H = 0.038, 0.014
REST_Y = TOP_Y + 0.036                      # (the pan supports' tops: where a pan's bottom rests)
# (let into the counter (item 513, the owner's 「瓦斯爐與油炸的爐是鑲嵌在料理臺的」): the hole cut for it in the counter's top (blender/warmer.py's
# STOVE_HOLE), the hob's rim over the hole's edge; the measures above from the stove's old foot, this far under the counter's top; what stands by it on the
# counter (StoveTools, SoupPot) at the counter's own height)
SINK = TOP_Y - 0.012
parts = []


def obj_of(name, bm, mat, smooth=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if isinstance(mat, list):
        for m_ in mat:
            o.data.materials.append(m_)
    else:
        o.data.materials.append(mat)
    for p_ in o.data.polygons:
        p_.use_smooth = smooth
    return o


def box(bm, lo, hi, mi=0):
    """a box's six faces into `bm` (material index `mi`)"""
    vs = [bm.verts.new(P(x, y, z)) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    for a, b, c, d in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        f = bm.faces.new((vs[a], vs[b], vs[c], vs[d]))
        f.material_index = mi
    return vs


def lathe(bm, cx, cz, prof, segs, mi=0, shut=(True, False)):
    """turned round the upright through (cx, cz): `prof` (radius, height) from the foot up; its ends shut by ladders where asked"""
    rings = [[bm.verts.new(P(cx + r * math.cos(2 * math.pi * k / segs), h, cz + r * math.sin(2 * math.pi * k / segs))) for k in range(segs)] for r, h in prof]
    for i in range(len(rings) - 1):
        for k in range(segs):
            f = bm.faces.new((rings[i][k], rings[i][(k + 1) % segs], rings[i + 1][(k + 1) % segs], rings[i + 1][k]))
            f.material_index = mi
    if shut[0]:
        for f in ladder_fill(bm, rings[0][::-1]):
            f.material_index = mi
    if shut[1]:
        for f in ladder_fill(bm, rings[-1]):
            f.material_index = mi
    return rings


# ---- the hob (item 1970): its picture (the tray with its stain and the plate with the knob's scale on it, the iron, the ring's ports, brass, the knob)
PLATE = (0.086, 0.232)                       # (the knob's plate, across and along, its middle at PLATE_AT)
PLATE_AT = (W / 2 - 0.054, 0.0)
KNOB_Z = D / 2 - 0.07


def p_hob(w, h):
    """the stainless tray from above: brushed across it, its rim lit, a straw and blue stain round the burner"""
    u, v = grid01(w)
    col = gaspic.brushed(w)
    x, z = (u - 0.5) * 0.352, (0.5 - v) * 0.292
    d = np.hypot(x + BURN_X, z - BURN_Z) + (fbm(w, 5, 5, 3) - 0.5) * 0.01
    col = mix(col, (0.72, 0.6, 0.42), np.exp(-((d - 0.118) / 0.008) ** 2) * 0.4)
    col = mix(col, (0.45, 0.47, 0.62), np.exp(-((d - 0.104) / 0.008) ** 2) * 0.36)
    col = mix(col, (0.46, 0.45, 0.44), smooth(0.1, 0.075, d) * 0.55)
    e = np.minimum(np.minimum(u * 0.352, (1 - u) * 0.352), np.minimum(v * 0.292, (1 - v) * 0.292))
    col = mix(col, (0.93, 0.94, 0.95), np.exp(-((e - 0.006) / 0.0022) ** 2) * 0.7)
    return mix(col, (0.44, 0.45, 0.47), np.exp(-((e - 0.0175) / 0.0035) ** 2) * 0.6)


def p_plate(w, h):
    """the knob's plate from above (its picture's upper end the back): brushed along it, the knob's scale round where it stands: a dot, shut; then round from a little
    flame to a big one, a wedge widening between them; the sparker's sign further back"""
    u, v = grid01(w)
    col = np.transpose(gaspic.brushed(w, (0.8, 0.81, 0.82)), (1, 0, 2))
    x, z = (u - 0.5) * PLATE[0], (0.5 - v) * PLATE[1]
    dz, dx = z - KNOB_Z, x
    r, a = np.hypot(dx, dz), np.arctan2(dx, -dz)                    # (0 straight back, clockwise from above)
    ink = np.zeros_like(u)
    # (the wedge: from a sixth of a turn round to nearly a half, widening)
    k = np.clip((a - 0.55) / 1.75, 0, 1)
    ink = np.maximum(ink, smooth(0.0007, 0.0, np.abs(r - 0.0325) - 0.0005 - 0.0026 * k) * (a > 0.55) * (a < 2.3))
    ink = np.maximum(ink, smooth(0.0007, 0.0, np.hypot(dx, dz + 0.0325) - 0.0026))
    red = smooth(0.0007, 0.0, np.hypot(dx, dz + 0.0325) - 0.0026)

    def tongue(cx, cz, s):
        """a flame's mark, `s` high"""
        ex, ey = (dx - cx) / s, -(dz - cz) / s
        half = 0.36 * np.sqrt(np.clip(1 - np.clip(ey, 0, 1), 0, 1)) * np.sqrt(np.clip(ey * 3 + 0.25, 0, 1))
        return smooth(0.06, -0.02, np.abs(ex) - half) * (ey > -0.05) * (ey < 1)

    ink = np.maximum(ink, tongue(0.0155, -0.036, 0.008))
    ink = np.maximum(ink, tongue(0.027, 0.029, 0.012))
    ink = np.maximum(ink, tongue(0.0, -0.118, 0.026) * (1 - tongue(0.0, -0.118, 0.013)))
    col = mix(col, (0.14, 0.14, 0.16), np.clip(ink, 0, 1))
    col = mix(col, (0.75, 0.12, 0.08), np.clip(red, 0, 1))
    e = np.minimum(np.minimum(u * PLATE[0], (1 - u) * PLATE[0]), np.minimum(v * PLATE[1], (1 - v) * PLATE[1]))
    return mix(col, (0.94, 0.95, 0.96), np.exp(-((e - 0.0035) / 0.0016) ** 2) * 0.65)


HOB = Atlas("StoveHobPic", (512, 512), unit=64)
for key, w_, h_, paint in (("hob", 4, 4, p_hob), ("plate", 3, 8, p_plate), ("ring", 4, 1, gaspic.p_ring), ("iron", 2, 2, gaspic.p_iron), ("brass", 1, 1, gaspic.p_brass),
                           ("knob", 1, 1, gaspic.p_knob)):
    HOB.put(key, w_, h_, paint)
hob_pic = image("stovehob", HOB.px)
IRONPIC = pbr("HobIron", (1, 1, 1), tex=hob_pic, rough=0.7)
METALPIC = pbr("HobMetal", (1, 1, 1), tex=hob_pic, rough=0.35, metal=0.7)
fl_rgb, fl_a = gaspic.flames(rng=461)
FLAME = pbr("StoveFlame", (1, 1, 1), tex=image("stoveflame", fl_rgb, alpha=fl_a), rough=1.0, blend=True)


def hob(o, key):
    HOB.uv_to(o, key)
    parts.append(o)
    return o


BX, BZ, UP = -BURN_X, BURN_Z, REST_Y - SINK      # (the burner's middle; the claws' tops over the counter: where a pan's bottom rests)
hob(gasfit.pressed("HobTray", [(0.346, 0.286, 0.022, 0.0), (0.352, 0.292, 0.024, 0.002), (0.352, 0.292, 0.024, 0.0065), (0.346, 0.286, 0.022, 0.009), (0.332, 0.272, 0.018, 0.0085),
                               (0.314, 0.254, 0.014, 0.004)], METALPIC, steps=3, facing="y"), "hob")
hob(gasfit.pressed("HobPlate", [(PLATE[0] - 0.004, PLATE[1] - 0.004, 0.009, 0.0035), (PLATE[0], PLATE[1], 0.01, 0.006), (PLATE[0], PLATE[1], 0.01, 0.013),
                                (PLATE[0] - 0.006, PLATE[1] - 0.006, 0.008, 0.016)], METALPIC, at=(PLATE_AT[0], 0.0, PLATE_AT[1]), steps=2, facing="y"), "plate")
# (the burner: its mixing bowl, its head with the ports round its top's edge, its cap)
hob(gasfit.turned("HobBase", [(0.05, 0.004), (0.054, 0.007), (0.052, 0.014), (0.036, 0.0165)], 16, IRONPIC, at=(BX, 0, BZ), cap0=False, cap1=False), "iron")
hob(gasfit.turned("HobRing", [(0.034, 0.0155), (0.044, 0.018), (0.0455, 0.0255), (0.041, 0.0315), (0.032, 0.0325), (0.03, 0.03)], 20, IRONPIC, at=(BX, 0, BZ), cap0=False, cap1=False, sharp=50), "ring")
hob(gasfit.turned("HobCap", [(0.031, 0.03), (0.031, 0.034), (0.026, 0.0365), (0.012, 0.0375)], 12, IRONPIC, at=(BX, 0, BZ), cap0=False), "iron")
hob(gasfit.turned("HobSpark", [(0.004, 0.004), (0.004, 0.022), (0.0024, 0.024), (0.0024, 0.029)], 6, METALPIC, at=(BX + 0.036, 0, BZ + 0.047)), "brass")
# (the claws: five of them, as a goshi's (五徳) are, on a ring)
GR = 0.112
hob(gasfit.tube("HobGrate", [(BX + GR * math.cos(2 * math.pi * k / 20), 0.019, BZ + GR * math.sin(2 * math.pi * k / 20)) for k in range(21)], 0.0045, 6, IRONPIC, uv_len=0.75), "iron")
for k in range(5):
    at = math.pi / 2 + (k + 0.5) * 2 * math.pi / 5
    st = [(0.123, 0.0045, 0.0385), (0.1185, 0.0045, UP - 0.001), (0.112, 0.008, UP), (0.1, 0.027, UP), (0.066, 0.033, UP), (0.056, 0.036, UP - 0.003)]
    ca, sa = math.cos(at), math.sin(at)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rows = [[bm.verts.new(P(BX + r * ca - sd * 0.0036 * sa, y, BZ + r * sa + sd * 0.0036 * ca)) for sd, y in ((-1, lo), (1, lo), (1, hi), (-1, hi))] for r, lo, hi in st]
    for a, b_ in zip(rows, rows[1:]):
        for j in range(4):
            bm.faces.new((a[j], a[(j + 1) % 4], b_[(j + 1) % 4], b_[j]))
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[-1])
    for f in bm.faces:
        for lp in f.loops:
            c = lp.vert.co
            lp[uvl].uv = (min(1.0, math.hypot(c.x - BX, c.y + BZ) / 0.13), min(1.0, c.z * 10))
    hob(gasfit.link(f"HobClaw{k}", bm, IRONPIC, smooth=False), "iron")

# ---- the knob on its plate: a round skirt, a grip across it with a white line down it; its axis at its origin (as made along the game's z, stood up here)
n, r = 16, 0.0215
skirt = gasfit.turned("knobskirt", [(r, 0.0), (r, 0.006), (r - 0.004, 0.0095)], n, IRONPIC, axis="z", sharp=30)
HOB.uv_to(skirt, "iron")
grip = gasfit.pressed("knobgrip", [(0.032, 0.0125, 0.0055, 0.008), (0.032, 0.0125, 0.0055, 0.0195), (0.028, 0.0095, 0.0042, 0.0225)], IRONPIC, steps=2)
# (its white line along it, not across: its picture turned)
for d in grip.data.uv_layers.active.data:
    d.uv = (d.uv[1], d.uv[0])
HOB.uv_to(grip, "knob")
knob = join([skirt, grip], "StoveKnob0")
knob.data.transform(__import__("mathutils").Matrix.Rotation(math.pi / 2, 4, P(0, 0, 1)))
knob.location = P(PLATE_AT[0], 0.016, KNOB_Z)
knob.rotation_euler = (-math.pi / 2, 0, 0)
parts.append(knob)

# ---- the flames: out from the head's ports, under the claws, out past the pan's edge and up its side a little; their origin the head's middle
FY = 0.0265
bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
line, segs, rounds = [(0.0455, 0.0, 0.0), (0.066, 0.0075, 0.28), (0.09, 0.0135, 0.55), (0.1085, 0.0185, 0.74), (0.1185, 0.028, 0.88), (0.1215, 0.039, 1.0)], 20, 2
rings = [[bm.verts.new(P(r_ * math.cos(2 * math.pi * k / segs), y_, r_ * math.sin(2 * math.pi * k / segs))) for k in range(segs)] for r_, y_, _ in line]
for i in range(len(line) - 1):
    for k in range(segs):
        k2 = (k + 1) % segs
        f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
        for lp, (kk, ii) in zip(f.loops, ((k, i), (k + 1, i), (k + 1, i + 1), (k, i + 1))):
            lp[uvl].uv = (kk / segs * rounds, line[ii][2])
fl = gasfit.link("StoveFlame0", bm, FLAME, smooth=True)
fl.location = P(BX, FY, BZ)
parts.append(fl)

# ---- the frying pan: a shallow round pan, its outside dark, its cooking face a lighter grey, its rim rolled; its handle out to the left,
# a little up; its origin its bottom's middle, resting on the left burner
bm = bmesh.new()
segs = 20
out = lathe(bm, 0, 0, [(0.1, 0.0), (0.118, 0.038), (0.121, 0.041)], segs, mi=0, shut=(True, False))
inn = lathe(bm, 0, 0, [(0.094, 0.004), (0.114, 0.038), (0.117, 0.041)], segs, mi=1, shut=(True, False))
for k in range(segs):
    f = bm.faces.new((out[-1][k], inn[-1][k], inn[-1][(k + 1) % segs], out[-1][(k + 1) % segs]))
    f.material_index = 0
# (the handle: a tapering bar from under the rim, out and a little up)
hv = []
for t_, (w_, h_) in ((0.0, (0.013, 0.011)), (0.17, (0.009, 0.009))):
    x_ = -(0.112 + t_)
    y_ = 0.03 + t_ * 0.18
    hv.append([bm.verts.new(P(x_, y_ + dy, dz)) for dy, dz in ((-h_ / 2, -w_ / 2), (-h_ / 2, w_ / 2), (h_ / 2, w_ / 2), (h_ / 2, -w_ / 2))])
for j in range(4):
    f = bm.faces.new((hv[0][j], hv[0][(j + 1) % 4], hv[1][(j + 1) % 4], hv[1][j]))
    f.material_index = 2
for ring_, rev in ((hv[0], True), (hv[1], False)):
    f = bm.faces.new(ring_[::-1] if rev else ring_)
    f.material_index = 2
# (item 1970: round now, its twenty sides' shading run together, its rim and its foot kept crisp)
FRY = obj_of("FryPan", bm, [M["pan"], M["panin"], M["bakelite"]], smooth=True)
FRY.data.set_sharp_from_angle(angle=math.radians(32))
FRY.location = P(-BURN_X, REST_Y - SINK, BURN_Z)
parts.append(FRY)

# ---- the tamagoyaki pan: square, its walls straight, copper outside, tinned inside; its wooden handle toward the front on a copper
# collar; its origin its bottom's middle, resting on the right burner
bm = bmesh.new()
EW, EL, EH, ET = 0.15, 0.18, 0.03, 0.004
# (the outside: the bottom and the four walls; the inside: one face in from each)
o = box(bm, (-EW / 2, 0, -EL / 2), (EW / 2, EH, EL / 2), mi=0)
# (the open top: the box's top face taken out, and the inside's walls and floor put in, joined to the outside along the rim)
top_face = [f for f in bm.faces if all(abs(v.co.z - EH) < 1e-6 for v in f.verts)]
bmesh.ops.delete(bm, geom=top_face, context='FACES_ONLY')
iv = [bm.verts.new(P(x, y, z)) for x in (-EW / 2 + ET, EW / 2 - ET) for y in (ET, EH) for z in (-EL / 2 + ET, EL / 2 - ET)]
# (iv: index = 4x + 2y + z bits)
for a, b, c, d in ((0, 2, 6, 4), (1, 5, 7, 3), (0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1)):
    f = bm.faces.new((iv[a], iv[b], iv[c], iv[d]))
    f.material_index = 1
# (the rim: the outside's top edge to the inside's)
ov = {(round(v.co.x, 5), round(v.co.y, 5)): v for v in bm.verts if abs(v.co.z - EH) < 1e-6 and v not in iv}
rim_out = [ov[(round(x, 5), round(-z, 5))] for x, z in ((-EW / 2, -EL / 2), (EW / 2, -EL / 2), (EW / 2, EL / 2), (-EW / 2, EL / 2))]
rim_in = [iv[4 * xi + 2 + zi] for xi, zi in ((0, 0), (1, 0), (1, 1), (0, 1))]
for j in range(4):
    f = bm.faces.new((rim_out[j], rim_out[(j + 1) % 4], rim_in[(j + 1) % 4], rim_in[j]))
    f.material_index = 0
# (the collar and the handle: a copper socket off the front wall, the round wooden bar out of it, a little up)
box(bm, (-0.012, 0.008, EL / 2), (0.012, 0.024, EL / 2 + 0.03), mi=0)
n = 8
hr = []
for t_, r_ in ((0.0, 0.011), (0.16, 0.012)):
    z_ = EL / 2 + 0.028 + t_
    y_ = 0.016 + t_ * 0.2
    hr.append([bm.verts.new(P(r_ * math.cos(2 * math.pi * i / n), y_ + r_ * math.sin(2 * math.pi * i / n), z_)) for i in range(n)])
for j in range(n):
    f = bm.faces.new((hr[0][j], hr[0][(j + 1) % n], hr[1][(j + 1) % n], hr[1][j]))
    f.material_index = 2
for f in ladder_fill(bm, hr[0][::-1]) + ladder_fill(bm, hr[1]):
    f.material_index = 2
EGG = obj_of("EggPan", bm, [M["copper"], M["tin"], M["wood"]])
EGG.location = P(-BURN_X + 0.32, REST_Y - SINK, BURN_Z)
parts.append(EGG)

# ---- (item 494) the stove's corner's things: where each stands, on the counter round the stove (its frame: the counter's top at y 0), clear
# of the rice cooker's paddle holder behind it on its left, the tamagoyaki pan hung on the shelf's post at its right, the fryer past it, the
# pan's handle and the cook's hands at the front; each measured in the game (tests/e2e/_stovearea494.mjs)
M["crock"] = pbr("StoveCrock", lin("#5b4636"), rough=0.5)
M["crockin"] = pbr("StoveCrockIn", lin("#2a1f18"), rough=0.7)
M["bowl"] = pbr("StoveBowl", lin("#eeeae2"), rough=0.3)
M["indigo"] = pbr("StoveIndigo", lin("#2c4a7a"), rough=0.3)
M["egg"] = pbr("StoveBeatenEgg", lin("#e7b02c"), rough=0.4)
M["bamboo"] = pbr("StoveChopsticks", lin("#d8bd8a"), rough=0.6)
M["alu"] = pbr("StovePotAlu", lin("#c3c6ca"), rough=0.35, metal=0.7)
M["aluin"] = pbr("StovePotInside", lin("#8d9197"), rough=0.4, metal=0.6)


def stick(bm, a, b, w0, w1, mi):
    """a four-sided stick from a to b (the game's frame), w0 across at a, w1 at b, its ends shut"""
    a, b = Vector(a), Vector(b)
    ax = (b - a).normalized()
    t = Vector((0, 1, 0)) if abs(ax.y) < 0.9 else Vector((1, 0, 0))
    e1 = ax.cross(t).normalized()
    e2 = ax.cross(e1).normalized()
    rings = []
    for c, w in ((a, w0), (b, w1)):
        rings.append([bm.verts.new(P(*(c + (e1 * sx + e2 * sy) * (w / 2)))) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for j in range(4):
        f = bm.faces.new((rings[0][j], rings[0][(j + 1) % 4], rings[1][(j + 1) % 4], rings[1][j]))
        f.material_index = mi
    for ring_, rev in ((rings[0], True), (rings[1], False)):
        f = bm.faces.new(ring_[::-1] if rev else ring_)
        f.material_index = mi


TOOLS = []
# (the crock, behind the stove: stoneware, its mouth a little narrower than its shoulder, dark within, a floor inside 3 cm up)
CX, CZ = -0.033, -0.279
bm = bmesh.new()
out = lathe(bm, CX, CZ, [(0.04, 0.0), (0.047, 0.045), (0.043, 0.12)], 16, mi=0, shut=(False, False))
inn = lathe(bm, CX, CZ, [(0.037, 0.03), (0.039, 0.12)], 16, mi=1, shut=(True, False))
for k in range(16):
    f = bm.faces.new((out[-1][k], inn[-1][k], inn[-1][(k + 1) % 16], out[-1][(k + 1) % 16]))
    f.material_index = 0
# (in it, heads up and leaning out a little: the ladle, its bowl turned toward the back; the turner; the long chopsticks)
stick(bm, (CX - 0.012, 0.035, CZ + 0.006), (CX - 0.036, 0.25, CZ - 0.004), 0.012, 0.01, 2)
lad = lathe(bm, 0, 0, [(0.012, -0.024), (0.03, -0.016), (0.038, 0.0), (0.034, 0.0), (0.026, -0.013), (0.01, -0.02)], 10, mi=2, shut=(True, True))
# (the ladle's bowl: made round the upright at the origin, turned so its mouth faces the back and set at the handle's top)
from mathutils import Matrix  # noqa: E402
xf = Matrix.Translation(P(CX - 0.04, 0.265, CZ - 0.03)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
for ring_ in lad:
    for v_ in ring_:
        v_.co = xf @ v_.co
stick(bm, (CX + 0.01, 0.035, CZ - 0.004), (CX + 0.026, 0.22, CZ - 0.012), 0.012, 0.01, 3)
# (the turner's blade: a flat steel plate on its handle's top)
box(bm, (CX + 0.0, 0.222, CZ - 0.0155), (CX + 0.062, 0.3, CZ - 0.0125), mi=2)
for dx in (0.0, 0.009):
    stick(bm, (CX + 0.004 + dx, 0.035, CZ + 0.012), (CX - 0.004 + dx * 2, 0.33, CZ + 0.03), 0.006, 0.0035, 4)
TOOLS.append(obj_of("tc", bm, [M["crock"], M["crockin"], M["steel"], M["pan"], M["bamboo"]], smooth=True))
# (the bowl of beaten egg: white porcelain, an indigo line round under its rim, the egg in it, its chopsticks laid across it; behind the
# stove's left by the rice cooker (item 1132, the owner's 「這一區感覺有點隨便」: at the stove's front left it was, in the cook's way at the
# counter's front, its chopsticks aslant), the yukihira pot behind it)
EX, EZ = -0.254, -0.068
bm = bmesh.new()
out = lathe(bm, EX, EZ, [(0.032, 0.0), (0.056, 0.03), (0.062, 0.044)], 16, mi=0, shut=(True, False))
band = lathe(bm, EX, EZ, [(0.062, 0.044), (0.066, 0.055)], 16, mi=1, shut=(False, False))
inn = lathe(bm, EX, EZ, [(0.054, 0.036), (0.062, 0.055)], 16, mi=0, shut=(False, False))
for k in range(16):
    f = bm.faces.new((band[-1][k], inn[-1][k], inn[-1][(k + 1) % 16], band[-1][(k + 1) % 16]))
    f.material_index = 0
# (the beaten egg: its face across the inside, 3.6 cm up, on the inside's bottom ring)
for f in ladder_fill(bm, inn[0]):
    f.material_index = 2
for dz in (-0.006, 0.006):
    stick(bm, (EX - 0.09, 0.062, EZ + dz), (EX + 0.11, 0.058, EZ + dz), 0.0055, 0.0035, 3)
TOOLS.append(obj_of("tb", bm, [M["bowl"], M["indigo"], M["egg"], M["bamboo"]], smooth=True))
bpy.ops.object.select_all(action="DESELECT")
for o in TOOLS:
    o.select_set(True)
bpy.context.view_layer.objects.active = TOOLS[0]
bpy.ops.object.join()
tools = bpy.context.view_layer.objects.active
tools.name = "StoveTools"
parts.append(tools)

# ---- (item 494) the yukihira pot: straight walls a little flared, hammered aluminium (its dimples in the light), its wooden handle on a
# socket out to its left, rising a little; its bottom's middle at its origin, where it waits: behind the stove's left, by the crock, its
# handle out behind the rice cooker (item 1132: at the counter's front edge it waited, its handle out over the cook's way)
bm = bmesh.new()
out = lathe(bm, 0, 0, [(0.072, 0.0), (0.078, 0.062), (0.079, 0.066)], 16, mi=0, shut=(True, False))
inn = lathe(bm, 0, 0, [(0.07, 0.006), (0.076, 0.066)], 16, mi=1, shut=(True, False))
for k in range(16):
    f = bm.faces.new((out[-1][k], inn[-1][k], inn[-1][(k + 1) % 16], out[-1][(k + 1) % 16]))
    f.material_index = 0
box(bm, (-0.098, 0.034, -0.009), (-0.074, 0.052, 0.009), mi=0)
stick(bm, (-0.098, 0.043, 0.0), (-0.235, 0.075, 0.0), 0.02, 0.017, 2)
POT = obj_of("SoupPot", bm, [M["alu"], M["aluin"], M["wood"]], smooth=True)
POT.location = P(-0.223, 0.0, -0.237)
parts.append(POT)

root = bpy.data.objects.new("GasStoveRoot", None)
bpy.context.collection.objects.link(root)
for o_ in parts:
    o_.parent = root
    print(o_.name, sum(len(p_.vertices) - 2 for p_ in o_.data.polygons))

if PREVIEW:
    gasfit.look((0.0, 0.02, 0.0), (0.12, 0.42, 0.5), lens=52)
export_dish(root, parts + [root], OUT, os.path.join(PROJECT, "blender", "gasstove.blend"), PREVIEW)
