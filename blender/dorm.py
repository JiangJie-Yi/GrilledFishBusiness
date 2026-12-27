"""The staff room upstairs (二樓員工休息室兼宿舍, dorm.glb; item 325, the owner's, 2026-11-18: 「然後捏個2F小房間，會切換場景，可以上樓去」;
remade for item 339, the owner's: 「2樓有點太隨便，員工上樓也得呈現」): a four-and-a-half-mat room over the shop with a strip of board floor
beside it where the stair comes up from the staff door, where those who live in sleep and the crew take their break. Seen as a doll's
house is, from its open front.

The mats laid as they're laid (the half mat in the middle, the four turning round it: no four corners meeting at a point), their weave
across each mat; the board strip on the right, the stair's well in it with the steps going down out of sight and a rail on posts along its
open side, slippers at its head. The back wall: a window with its shoji slid half open on a night of roofs and lit windows, a television
on its low stand (books under it), a calendar and a clock over it; work clothes on hooks over the board floor. The left wall: the closet
(oshiire) with one fusuma slid across the other, the futons folded on its shelf; a small chest of drawers in the corner, a flask on it. A round
low table with tea and mandarins, three cushions round it; a washi lamp over it.

- node "Dorm": the room, its floor's middle at the origin, its open front toward +z; metres.
- node "DormLamp": the lamp's shade (glowing, the game lights it).
- node "DormTable": the low table and what's on it (shown while nobody's asleep); "DormTableAway": the table folded against the wall and the
  tea things on the stand (shown while someone is); "DormBedding0", "DormBedding1": a futon laid out, its quilt and pillow (shown while its
  sleeper sleeps).
- the bathroom behind the stair's head's wall (item 427, the owner's, 2026-11-21: 「這塊後面是衛浴設備」): a unit bath (ユニットバス) as a
  small flat's is, those who live in's bath and toilet: its floor a step up, its walls pale panels, a tub along its back with its mixer and
  shower on a rail and a curtain pushed back, the toilet beside it, a little basin and mirror by the door, a towel, a mat, the bottles on the
  tub's rim; open to the sky as the room is, looked down into. Its door a frosted sliding one into the wall's pocket (node "DormBathDoor",
  the game slides it), the work clothes that hung on that wall on its hooks now.
- empties "DormLook" (over the table, for the camera), "DormSeat0".."DormSeat2" (on each cushion, facing the table), "DormBed0",
  "DormBed1" (on each futon's pillow end, the body along +z), "DormStairTop" (the stair's head, on the board floor), "DormStairFoot" (down the
  stair, out of sight, where one coming up starts).
- the walls the game takes away as the view's turned round past them, as a doll's house's are (items 426, 447, 1640): "DormLeftCut" (the
  left wall and the closet's shell), "DormBathCut" (the bathroom's right wall and the wall across it), "DormBackCut" (the back wall and the
  bathroom's back and left walls, with all on them; empty "DormBackFace" on the back wall's inner face, where it's taken away from); and
  (item 2016, the owner's 「然後2樓視角要跟一樓一樣可以360度轉。」) "DormRightCut" (the low right wall) and "DormFrontCut" (the front wall, there only with the
  view on some other side of the room: from behind or beside it it was open to nothing at its front).

Low-poly: boxes (soft ones bevelled two steps), 8 to 24-round lathes with ladder caps; its pictures drawn here.

Run:
    blender -b --factory-startup --python blender/dorm.py -- <project path> [preview.png]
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

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
seed(339)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def lin(hexs):
    """a colour as hex, made linear (a material's colour)"""
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# the room: 3.6 by 2.7, its walls 2.4 high; the back wall at -z, the left at -x, the open front at +z. The mats from the left wall to
# x = 0.9 (four and a half: 2.7 by 2.7), the board strip from there to the right wall
W, D, H = 3.6, 2.7, 2.4
X0, X1, Z0, Z1 = -W / 2, W / 2, -D / 2, D / 2
WALL = 0.1
TX1 = X0 + 2.7
FLOOR = 0.055           # (the mats' top and the boards', flush)
# (the stair's well: in the board strip, from the front back 1.45; its head at its back end)
SX0, SX1, SZ0 = TX1 + 0.06, X1 - 0.05, Z1 - 1.45

# ---------------------------------------------------------------------------------------------------- pictures
N = 512
u, v = grid01(N)
# (the mats' rush: fine rows across the mat, its green gone straw with years, a little uneven)
rush = np.sin(v * 2 * math.pi * 120 + (fbm(N, 2, 8, 3) - 0.5) * 2) * 0.5 + 0.5
tatami = mix((0.76, 0.72, 0.5), (0.63, 0.59, 0.39), smooth(0.4, 1.0, rush) * 0.6)
tatami = tatami * (0.93 + 0.1 * fbm(N, 6, 3, 3))[..., None]
# (the borders: dark indigo cloth with a fine weave)
heri = mix((0.12, 0.14, 0.24), (0.2, 0.22, 0.33), smooth(0.5, 1.0, np.sin(u * 2 * math.pi * 200) * 0.5 + 0.5) * 0.5)
# (the plaster: warm sand wall (juraku), mottled with fine grit)
plaster = mix((0.9, 0.85, 0.75), (0.83, 0.77, 0.66), fbm(N, 8, 8, 4) * 0.7)
plaster = plaster * (0.96 + 0.06 * (vnoise(N, 160, 160) > 0.82))[..., None]
# (the wood: honey grain along v)
grain = np.sin((v * 34 + (fbm(N, 2, 10, 3) - 0.5) * 2.4) * 2 * math.pi) * 0.5 + 0.5
wood = mix((0.62, 0.44, 0.27), (0.48, 0.32, 0.19), smooth(0.6, 1.0, grain) * 0.7) * (0.94 + 0.08 * fbm(N, 3, 3, 3))[..., None]
# (the board floor: planks along v, their joints dark, a little worn)
plank = (np.abs(((u * 6) % 1) - 0.5) > 0.485).astype(np.float32)
boards = mix((0.56, 0.4, 0.25), (0.45, 0.31, 0.19), smooth(0.6, 1.0, grain) * 0.6) * (1 - 0.45 * plank)[..., None]
# (the shoji's paper; the fusuma's: pale waves on cream)
paper = mix((0.97, 0.95, 0.9), (0.93, 0.9, 0.84), fbm(N, 10, 10, 4) * 0.5)
fusuma = mix((0.9, 0.86, 0.76), (0.8, 0.74, 0.6), (np.sin(np.hypot((u % 0.25) - 0.125, (v % 0.25) + 0.05) * 90) * 0.5 + 0.5) ** 6 * 0.55)
# (the futons: deep blue with white kasuri marks; pink with small flowers. Item 1384, the owner's 「棉被花紋改回原本樣式」: item 1373 (after
# the owner's own quilt, item 1357's 「棉被應該都是白邊，然後棉被是"魚"的花紋。」) printed white fish over both; back to what they had, drawn
# as they were and laid on at the repeat they had (Q_TILE 0.8, was 0.48 for the fish: the quilts laid out, the folded ones in the closet and
# the one over each asleep, DormRoom.tsx's QUILT_TILE). Their white edges and collars (item 1373's, the sheet's cloth: dorm_quilt) kept.
# The room's noise drawn from as it was, so every picture after comes out as it did)
Q_TILE = 0.8
futon_b = mix((0.16, 0.26, 0.5), (0.92, 0.92, 0.95), smooth(0.88, 0.94, vnoise(N, 60, 30)) * 0.85)
futon_p = mix((0.9, 0.62, 0.66), (0.98, 0.95, 0.9), smooth(0.85, 0.9, vnoise(N, 40, 40)) * 0.8)
# (the night through the window: the sky deep blue going lighter low down, the roofs across the lane black against it, their windows lit)
sky = mix((0.05, 0.07, 0.16), (0.2, 0.2, 0.34), smooth(0.9, 0.2, v))
roof = (v < 0.42 + 0.05 * np.sin(u * 9) + 0.04 * np.sign(np.sin(u * 23))).astype(np.float32)
lit = ((vnoise(N, 26, 18) > 0.8) & (v < 0.32) & (v > 0.06)).astype(np.float32) * roof
night = mix(sky, (0.04, 0.035, 0.05), roof)
night = mix(night, (1.0, 0.78, 0.42), lit)
# (the calendar: a picture of a mountain over the month's grid, a red band at its head)
cal = np.ones((N, N, 3), np.float32) * np.array((0.96, 0.94, 0.89), np.float32)
mount = (v > 0.55) & (v < 0.55 + 0.4 * (1 - np.abs(u - 0.5) * 2.2))
cal = mix(cal, (0.55, 0.68, 0.84), ((v > 0.55) & (v < 0.95)).astype(np.float32) * 0.8)
cal = mix(cal, (0.3, 0.36, 0.5), mount.astype(np.float32))
cal = mix(cal, (0.95, 0.95, 0.97), (mount & (v > 0.83)).astype(np.float32))
cells = ((np.abs(((u * 7) % 1) - 0.5) > 0.46) | (np.abs(((v * 10) % 1) - 0.5) > 0.46)) & (v < 0.5) & (v > 0.06)
cal = mix(cal, (0.6, 0.55, 0.5), cells.astype(np.float32))
cal = mix(cal, (0.72, 0.18, 0.15), (v > 0.95).astype(np.float32))
# (the books' spines: a row of colours with pale bands)
band = np.floor(u * 9)
spine = np.stack([0.3 + 0.5 * ((band * 37) % 7) / 7, 0.25 + 0.4 * ((band * 53) % 5) / 5, 0.25 + 0.5 * ((band * 29) % 6) / 6], -1)
spine = mix(spine, (0.92, 0.9, 0.84), ((v > 0.7) & (v < 0.78)).astype(np.float32))
spine = spine * (1 - 0.6 * (np.abs(((u * 9) % 1) - 0.5) > 0.46))[..., None]
# (the bathroom's pictures (items 427, 447): its walls white glazed tiles, 10 cm (nine to its 0.9 m), a faint blue in the glaze, each a
# shade of its own, grey grout; its floor little square mosaic tiles, 2.5 cm (twenty to its 0.5 m), pale blues and greys mixed, light
# grout; the frosted panes, milky, a faint vertical ripple; hinoki, pale straw-gold, a fine straight grain along u, a few darker lines)
NB = 256
ub, vb = grid01(NB)
cell = ((np.floor(ub * 9) * 7 + np.floor(vb * 9) * 13) % 5) / 5
bathwall = mix((0.90, 0.94, 0.94), (0.84, 0.90, 0.91), fbm(NB, 5, 5, 3)) * (0.96 + 0.05 * cell)[..., None]
grout = ((np.abs(((ub * 9) % 1) - 0.5) > 0.465) | (np.abs(((vb * 9) % 1) - 0.5) > 0.465)).astype(np.float32)
bathwall = mix(bathwall, (0.66, 0.69, 0.69), grout)
cellf = ((np.floor(ub * 20) * 11 + np.floor(vb * 20) * 17) % 7) / 7
bathfloor = mix((0.6, 0.71, 0.78), (0.76, 0.79, 0.8), cellf) * (0.96 + 0.06 * fbm(NB, 6, 6, 3))[..., None]
groutf = ((np.abs(((ub * 20) % 1) - 0.5) > 0.43) | (np.abs(((vb * 20) % 1) - 0.5) > 0.43)).astype(np.float32)
bathfloor = mix(bathfloor, (0.86, 0.86, 0.84), groutf)
frost = mix((0.86, 0.88, 0.88), (0.80, 0.83, 0.84), fbm(NB, 3, 24, 4))
hg = np.sin((vb * 60 + (fbm(NB, 2, 12, 3) - 0.5) * 1.6) * 2 * math.pi) * 0.5 + 0.5
hinoki = mix((0.93, 0.83, 0.62), (0.84, 0.71, 0.5), smooth(0.65, 1.0, hg) * 0.55) * (0.95 + 0.07 * fbm(NB, 3, 3, 3))[..., None]
FROST_IMG = image("dorm_frosted", np.clip(frost, 0, 1).astype(np.float32))
M = {
    "tatami": pbr("DormTatami", (1, 1, 1), tex=image("dorm_tatami", np.clip(tatami, 0, 1).astype(np.float32)), rough=0.8),
    "heri": pbr("DormHeri", (1, 1, 1), tex=image("dorm_heri", np.clip(heri, 0, 1).astype(np.float32)), rough=0.8),
    "plaster": pbr("DormPlaster", (1, 1, 1), tex=image("dorm_plaster", np.clip(plaster, 0, 1).astype(np.float32)), rough=0.9),
    "wood": pbr("DormWood", (1, 1, 1), tex=image("dorm_wood", np.clip(wood, 0, 1).astype(np.float32)), rough=0.6),
    "boards": pbr("DormBoards", (1, 1, 1), tex=image("dorm_boards", np.clip(boards, 0, 1).astype(np.float32)), rough=0.6),
    "paper": pbr("DormPaper", (1, 1, 1), tex=image("dorm_paper", np.clip(paper, 0, 1).astype(np.float32)), rough=0.9),
    "fusuma": pbr("DormFusuma", (1, 1, 1), tex=image("dorm_fusuma", np.clip(fusuma, 0, 1).astype(np.float32)), rough=0.9),
    "futon_b": pbr("DormFutonBlue", (1, 1, 1), tex=image("dorm_futon_b", np.clip(futon_b, 0, 1).astype(np.float32)), rough=0.9),
    "futon_p": pbr("DormFutonPink", (1, 1, 1), tex=image("dorm_futon_p", np.clip(futon_p, 0, 1).astype(np.float32)), rough=0.9),
    "night": pbr("DormNightView", (1, 1, 1), tex=image("dorm_night", np.clip(night, 0, 1).astype(np.float32)), rough=1.0),
    "cal": pbr("DormCalendar", (1, 1, 1), tex=image("dorm_calendar", np.clip(cal, 0, 1).astype(np.float32)), rough=0.9),
    "spine": pbr("DormBooks", (1, 1, 1), tex=image("dorm_books", np.clip(spine, 0, 1).astype(np.float32)), rough=0.8),
    "sheet": pbr("DormSheet", lin("#f2efe8"), rough=0.9),
    "dark": pbr("DormDark", lin("#2a2420"), rough=0.6),
    "shaft": pbr("DormShaft", lin("#3a2c22"), rough=0.8),
    "lacquer": pbr("DormLacquer", lin("#3a2418"), rough=0.4),
    "iron": pbr("DormIron", lin("#2e2b2a"), rough=0.5),
    "zab_r": pbr("DormZabutonRed", lin("#8a3a2e"), rough=0.9),
    "zab_b": pbr("DormZabutonBlue", lin("#2e3f66"), rough=0.9),
    "tea": pbr("DormTeaPot", lin("#3f5446"), rough=0.4),
    "cup": pbr("DormCup", lin("#efe8da"), rough=0.4),
    "mikan": pbr("DormMikan", lin("#f08a2a"), rough=0.6),
    "lamp": pbr("DormLampShade", lin("#fff1d6"), rough=0.9, emit=lin("#ffd9a0"), emit_strength=0.6),
    "tv": pbr("DormTv", lin("#1c1d22"), rough=0.3),
    "screen": pbr("DormScreen", lin("#101521"), rough=0.15),
    # (item 1736: the set's power light and the box's, lit (the game draws them unlit), the box's dark display, the maker's mark on the chin)
    "led": pbr("DormLed", lin("#6dffa0"), rough=0.3),
    "stbface": pbr("DormStbFace", lin("#24565a"), rough=0.15),
    "mark": pbr("DormTvMark", lin("#8a8e96"), rough=0.3, metal=0.4),
    "happi": pbr("DormHappi", lin("#26365e"), rough=0.9),
    "apron": pbr("DormApron", lin("#e9e4d8"), rough=0.9),
    "slipper": pbr("DormSlipper", lin("#7a5a3a"), rough=0.8),
    "flask": pbr("DormFlask", lin("#c8463a"), rough=0.4),
    "clock": pbr("DormClockFace", lin("#f4f1ea"), rough=0.6),
    "box": pbr("DormBox", lin("#b8946a"), rough=0.9),
    # (the bathroom (items 427, 447): its tiles, its mosaic, the fittings' ivory china, the water, the chrome, the frosted panes, the
    # mirrors, the mat, the towel; the hinoki, the bucket's copper hoop, the toilet's slippers, the bottles)
    "bathwall": pbr("DormBathWall", (1, 1, 1), tex=image("dorm_bathwall", np.clip(bathwall, 0, 1).astype(np.float32)), rough=0.5),
    "bathfloor": pbr("DormBathFloor", (1, 1, 1), tex=image("dorm_bathfloor", np.clip(bathfloor, 0, 1).astype(np.float32)), rough=0.7),
    "frp": pbr("DormBathFRP", lin("#efeadd"), rough=0.35),
    "water": pbr("DormBathWater", lin("#bcd9e2"), rough=0.1),
    "chrome": pbr("DormChrome", lin("#c9ccd0"), rough=0.2, metal=0.8),
    "frost": pbr("DormFrosted", (1, 1, 1), tex=FROST_IMG, rough=0.6),
    # (the bath's window's panes (item 456): the same frosted glass, a material of their own for the game to light by the part of the day)
    # (item 2015: the balcony's doors' clear panes: a sheen of their own in the game)
    "glass": pbr("DormGlass", lin("#dfe9ec"), rough=0.1),
    "frostwin": pbr("DormBathWindow", (1, 1, 1), tex=FROST_IMG, rough=0.6),
    "mirror": pbr("DormMirror", lin("#9fb0b8"), rough=0.05, metal=0.6),
    "bathmat": pbr("DormBathMat", lin("#4f7f9a"), rough=0.95),
    "towel": pbr("DormTowel", lin("#e8d6b8"), rough=0.95),
    "hinoki": pbr("DormHinoki", (1, 1, 1), tex=image("dorm_hinoki", np.clip(hinoki, 0, 1).astype(np.float32)), rough=0.7),
    "copper": pbr("DormCopper", lin("#b06a3c"), rough=0.35, metal=0.6),
    "wcslipper": pbr("DormWcSlipper", lin("#6f8f6c"), rough=0.6),
    "bottle_b": pbr("DormBottleB", lin("#9cc3cf"), rough=0.4),
    "bottle_g": pbr("DormBottleG", lin("#5f8f6a"), rough=0.4),
    "bottle_w": pbr("DormBottleW", lin("#f1efe8"), rough=0.4),
}

parts = []
groups = {}            # (the pieces the game shows and hides: their parts by the node they join into)


def box_uv(o, tile, swap=False):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    uvl = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        for loop in f.loops:
            c = o.matrix_world @ loop.vert.co
            if abs(n.z) >= max(abs(n.x), abs(n.y)):
                uv = (c.x / tile, c.y / tile)
            elif abs(n.x) >= abs(n.y):
                uv = (c.y / tile, c.z / tile)
            else:
                uv = (c.x / tile, c.z / tile)
            loop[uvl].uv = (uv[1], uv[0]) if swap else uv
    bm.to_mesh(o.data)
    bm.free()


def _finish(o, mat, tile, group, swap=False, smooth_=False):
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    box_uv(o, tile, swap)
    for p_ in o.data.polygons:
        p_.use_smooth = smooth_
    (groups.setdefault(group, []) if group else parts).append(o)
    return o


def block(name, lo, hi, mat, tile=1.0, group=None, swap=False):
    """a box from `lo` to `hi` (the game's frame), its picture laid at `tile` metres; `group`: a piece of its own, for the game to show"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    c = (Vector(lo) + Vector(hi)) / 2
    s = Vector(hi) - Vector(lo)
    for vv in bm.verts:
        vv.co = P(c.x + vv.co.x * s.x, c.y + vv.co.y * s.y, c.z + vv.co.z * s.z)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return _finish(bpy.data.objects.new(name, me), mat, tile, group, swap)


def soft(name, lo, hi, mat, r=0.02, tile=1.0, group=None, segs=2, bulge=0.0):
    """a box with its edges rounded (a cushion, a quilt, a pillow: two bevel steps), its top swelling `bulge` in the middle"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    c = (Vector(lo) + Vector(hi)) / 2
    s = Vector(hi) - Vector(lo)
    for vv in bm.verts:
        vv.co = P(c.x + vv.co.x * s.x, c.y + vv.co.y * s.y, c.z + vv.co.z * s.z)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, min(s) * 0.45), segments=segs, profile=0.5, affect='EDGES')
    if bulge:
        top = max(vv.co.z for vv in bm.verts)
        for vv in bm.verts:
            if vv.co.z > top - 1e-4:
                kx = 1 - min(1, abs(vv.co.x - P(c.x, 0, 0).x) / (s.x / 2))
                ky = 1 - min(1, abs(vv.co.y - P(0, 0, c.z).y) / (s.z / 2))
                vv.co.z += bulge * kx * ky
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return _finish(bpy.data.objects.new(name, me), mat, tile, group, smooth_=True)


def lathe(name, x, y, z, prof, mat, segs=16, group=None, sx=1.0, sz=1.0, bands=None):
    """turned round the upright through (x, y, z): `prof` (radius, height) from the foot up; its ends closed in a ladder, not a fan; `sx`,
    `sz` its round drawn out across and along (an oval: a toilet's bowl); `bands` a material for each band between the profile's points
    (a bucket's hoop), else `mat` for all"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    keys = list(dict.fromkeys(bands)) if bands else [mat]
    rings = [[bm.verts.new(P(x + r * sx * math.cos(2 * math.pi * k / segs), y + h, z + r * sz * math.sin(2 * math.pi * k / segs))) for k in range(segs)]
             for r, h in prof]
    for i in range(len(rings) - 1):
        for k in range(segs):
            k2 = (k + 1) % segs
            f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
            if bands:
                f.material_index = keys.index(bands[i])
            for loop, (uu, vv) in zip(f.loops, ((k / segs, i / len(rings)), ((k + 1) / segs, i / len(rings)),
                                                ((k + 1) / segs, (i + 1) / len(rings)), (k / segs, (i + 1) / len(rings)))):
                loop[uvl].uv = (uu, vv)
    # (its ends closed flat (export_dish lays a convex cap out in a ladder); never a ring drawn in to a point, a fan of slivers)
    if prof[0][0] > 1e-4:
        bm.faces.new(list(reversed(rings[0])))
    if prof[-1][0] > 1e-4:
        bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for kk in keys:
        o.data.materials.append(M[kk])
    for p_ in o.data.polygons:
        p_.use_smooth = len(p_.vertices) == 4
    (groups.setdefault(group, []) if group else parts).append(o)
    return o


def tube(name, x, y, z0, z1, r, mat, segs=10, group=None, axis="z"):
    """a round lying along z from z0 to z1 about (x, y) (a roll of paper): its sides smooth, its ends flat (laid in a ladder on export);
    `axis` "x": lying along x instead, from z0 to z1 there, about (y, z) = (y, x)"""
    bm = bmesh.new()
    if axis == "x":
        rings = [[bm.verts.new(P(xx, y + r * math.sin(2 * math.pi * k / segs), x + r * math.cos(2 * math.pi * k / segs))) for k in range(segs)]
                 for xx in (z0, z1)]
    else:
        rings = [[bm.verts.new(P(x + r * math.cos(2 * math.pi * k / segs), y + r * math.sin(2 * math.pi * k / segs), zz)) for k in range(segs)]
                 for zz in (z0, z1)]
    for k in range(segs):
        k2 = (k + 1) % segs
        bm.faces.new((rings[0][k], rings[0][k2], rings[1][k2], rings[1][k]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = _finish(bpy.data.objects.new(name, me), mat, 0.4, group)
    for p_ in o.data.polygons:
        p_.use_smooth = len(p_.vertices) == 4
    return o


# ---------------------------------------------------------------------------------------------------- the floor
# (its base under everything but the stair's well)
block("DormFloorBaseA", (X0, -0.06, Z0), (SX0, -0.002, Z1), "wood", 0.8)
block("DormFloorBaseB", (SX0, -0.06, Z0), (SX1, -0.002, SZ0), "wood", 0.8)
block("DormFloorBaseC", (SX1, -0.06, Z0), (X1, -0.002, Z1), "wood", 0.8)
# (the mats: the half mat in the middle, the four turning round it; each its borders along its long sides, the weave across it)
MATS = [("A", 0.0, 1.8, 0.0, 0.9), ("B", 1.8, 2.7, 0.0, 1.8), ("C", 0.9, 2.7, 1.8, 2.7), ("D", 0.0, 0.9, 0.9, 2.7), ("H", 0.9, 1.8, 0.9, 1.8)]
for nm, a, b, c, d in MATS:
    x0, x1, z0, z1 = X0 + a + 0.003, X0 + b - 0.003, Z0 + c + 0.003, Z0 + d - 0.003
    along_x = (x1 - x0) > (z1 - z0) + 0.01
    if along_x:
        block(f"DormMat{nm}", (x0, 0.0, z0 + 0.03), (x1, FLOOR, z1 - 0.03), "tatami", 0.9, swap=True)
        for k, (p, q) in enumerate(((z0, z0 + 0.03), (z1 - 0.03, z1))):
            block(f"DormHeri{nm}{k}", (x0, 0.0, p), (x1, FLOOR + 0.001, q), "heri", 0.3, swap=True)
    else:
        block(f"DormMat{nm}", (x0 + 0.03, 0.0, z0), (x1 - 0.03, FLOOR, z1), "tatami", 0.9)
        for k, (p, q) in enumerate(((x0, x0 + 0.03), (x1 - 0.03, x1))):
            block(f"DormHeri{nm}{k}", (p, 0.0, z0), (q, FLOOR + 0.001, z1), "heri", 0.3)
# (the board strip: behind the well, and either side of it; the sill between it and the mats)
block("DormBoardsBack", (TX1 + 0.02, 0.0, Z0), (X1, FLOOR, SZ0), "boards", 0.9)
block("DormBoardsL", (TX1 + 0.02, 0.0, SZ0), (SX0, FLOOR, Z1), "boards", 0.9)
block("DormBoardsR", (SX1, 0.0, SZ0), (X1, FLOOR, Z1), "boards", 0.9)
block("DormSill", (TX1 - 0.002, 0.0, Z0), (TX1 + 0.02, FLOOR + 0.004, Z1), "wood", 0.5)

# ---------------------------------------------------------------------------------------------------- the stair
# (down through the well toward the front: six steps of 0.2 rise, 0.22 going, solid to the shaft's floor; the shaft's walls and floor dark)
RISE, GO = 0.2, 0.22
for i in range(6):
    top = FLOOR - RISE * (i + 1)
    block(f"DormStep{i}", (SX0 + 0.01, -1.42, SZ0 + GO * i), (SX1 - 0.01, top, SZ0 + GO * (i + 1)), "wood", 0.6)
    block(f"DormStepNose{i}", (SX0 + 0.01, top - 0.025, SZ0 + GO * (i + 1) - 0.004), (SX1 - 0.01, top + 0.004, SZ0 + GO * (i + 1) + 0.01), "lacquer", 0.4)
block("DormShaftL", (SX0 - 0.03, -1.45, SZ0), (SX0, -0.002, Z1), "shaft", 1.0)
block("DormShaftR", (SX1, -1.45, SZ0), (SX1 + 0.03, -0.002, Z1), "shaft", 1.0)
block("DormShaftEnd", (SX0, -1.45, SZ0 - 0.03), (SX1, -0.002, SZ0), "shaft", 1.0)
block("DormShaftFloor", (SX0, -1.48, SZ0), (SX1, -1.42, Z1), "shaft", 1.0)
# (the rail along the well's open side, toward the mats: three posts and a rail on them, rounded at the ends)
for k, z in enumerate((SZ0 + 0.03, (SZ0 + Z1) / 2, Z1 - 0.05)):
    block(f"DormRailPost{k}", (SX0 - 0.06, 0.0, z - 0.025), (SX0 - 0.01, 0.86, z + 0.025), "lacquer", 0.4)
soft("DormRail", (SX0 - 0.065, 0.84, SZ0), (SX0 - 0.005, 0.9, Z1 - 0.02), "lacquer", r=0.02, tile=0.4)
# (slippers at the stair's head, two pairs, toes to the room)
for k, x in enumerate((TX1 + 0.18, TX1 + 0.5)):
    for sd in (-1, 1):
        soft(f"DormSlipper{k}{sd}", (x + sd * 0.055 - 0.04, FLOOR, SZ0 - 0.32), (x + sd * 0.055 + 0.04, FLOOR + 0.025, SZ0 - 0.1), "slipper", r=0.012, segs=1)

# (the left wall, its trims, its cut edge and the closet's shell: a piece of their own (item 426), for the game to take away when the view's
# turned round to that side, as a doll's house's near wall is; the closet's floor, shelf and what's in it stay)
LEFT_CUT = "DormLeftCut"
# (the back wall with all that's on it and in it (the window, its shoji, the calendar, the clock, the work clothes, the bathroom's doorway's
# lining), and the bathroom's back and left walls with all on them (the tiles, its window, the tap, the shower, the mirror, the bottles' rack,
# the paper on the back wall's far face): a piece of their own (item 1640, the owner's 「2樓也能全視角轉」), for the game to take away while
# the view's turned round behind the room, as the left wall is beside it; the floors and what stands on them stay)
BACK_CUT = "DormBackCut"
# (item 2016, the owner's 「然後2樓視角要跟一樓一樣可以360度轉。」: the low right wall, in the way of those sat in the room with the view turned low to that side; and the front wall, which the room never
# had: the view comes in past it, and turned round behind the room or beside it there was nothing there, the page's own colour beyond the mats)
RIGHT_CUT, FRONT_CUT = "DormRightCut", "DormFrontCut"

# ---------------------------------------------------------------------------------------------------- the walls
# (the back wall round its window; the left round the closet; the right low over the board strip; skirting and a rail high round them)
WX0, WX1, WY0, WY1 = -1.15, 0.0, 0.78, 1.66
block("DormWallBackL", (X0 - WALL, 0.0, Z0 - WALL), (WX0, H, Z0), "plaster", 1.2, group=BACK_CUT)
# (its right stretch, over the stair's head, a doorway in it (item 427): the bathroom's)
BD0, BD1, BDH = 1.0, 1.72, 1.85
block("DormWallBackR", (WX1, 0.0, Z0 - WALL), (BD0 - 0.04, H, Z0), "plaster", 1.2, group=BACK_CUT)
block("DormWallBackRR", (BD1 + 0.04, 0.0, Z0 - WALL), (X1 + WALL, H, Z0), "plaster", 1.2, group=BACK_CUT)
block("DormWallBackRT", (BD0 - 0.04, BDH + 0.05, Z0 - WALL), (BD1 + 0.04, H, Z0), "plaster", 1.2, group=BACK_CUT)
block("DormWallBackB", (WX0, 0.0, Z0 - WALL), (WX1, WY0, Z0), "plaster", 1.2, group=BACK_CUT)
block("DormWallBackT", (WX0, WY1, Z0 - WALL), (WX1, H, Z0), "plaster", 1.2, group=BACK_CUT)
OZ0, OZ1, OY1 = Z0 + 0.75, Z0 + 2.55, 1.8
block("DormWallLeftB", (X0 - WALL, 0.0, Z0), (X0, H, OZ0), "plaster", 1.2, group=LEFT_CUT)
block("DormWallLeftF", (X0 - WALL, 0.0, OZ1), (X0, H, Z1), "plaster", 1.2, group=LEFT_CUT)
block("DormWallLeftT", (X0 - WALL, OY1, OZ0), (X0, H, OZ1), "plaster", 1.2, group=LEFT_CUT)
# (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」: low by the stair as it was; its full height back by the landing, where two glazed sliding doors go out to the balcony: the back one stood
# still in its outer groove, the front one (DormBalconyDoor, a piece of its own) slid back over it, the way out 0.6 wide by the stair's head)
QD0, QDM, QD1, QDH = Z0 + 0.03, Z0 + 0.65, -0.1, 1.86
QDP = QD1 + 0.05
block("DormWallRight", (X1, 0.0, QDP), (X1 + WALL, 0.9, Z1), "plaster", 1.2, group=RIGHT_CUT)
block("DormRightCap", (X1 - 0.004, 0.9, QDP), (X1 + WALL + 0.004, 0.94, Z1), "wood", 0.6, group=RIGHT_CUT)
block("DormWallRightT", (X1, QDH + 0.06, Z0), (X1 + WALL, H, QD1), "plaster", 1.2, group=RIGHT_CUT)
block("DormWallRightBk", (X1, 0.0, Z0), (X1 + WALL, QDH + 0.06, QD0 - 0.02), "plaster", 1.2, group=RIGHT_CUT)
# (none of their ends in the floor's, or in the balcony's kerb's, own planes)
for nm, lo, hi in (("Post", (X1 - 0.008, 0.002, QD1 - 0.001), (X1 + WALL + 0.008, H + 0.004, QDP)), ("Jamb", (X1 - 0.008, 0.002, QD0 - 0.02), (X1 + WALL + 0.008, QDH + 0.001, QD0 + 0.001)),
                   ("Head", (X1 - 0.012, QDH, QD0 - 0.03), (X1 + WALL + 0.012, QDH + 0.06, QD1)), ("Sill", (X1 - 0.012, 0.002, QD0), (X1 + WALL + 0.03, FLOOR + 0.01, QD1 + 0.002)),
                   ("Track", (X1 + 0.047, FLOOR + 0.01, QD0), (X1 + 0.053, FLOOR + 0.016, QD1)), ("TrimTop", (X1 - 0.02, 2.13, Z0), (X1, 2.17, QD1))):
    block(f"DormBalcony{nm}", lo, hi, "wood", 0.6, group=RIGHT_CUT)


def glazed(tag, x, z0, z1, group):
    """one of the doors to the balcony: its frame, a board panel low in it, two panes over that with a bar across the upper one"""
    y0, y1, w = FLOOR + 0.017, QDH - 0.004, 0.042
    a, b = x - 0.013, x + 0.013
    for nm, lo, hi in (("A", (a, y0, z0), (b, y1, z0 + w)), ("Z", (a, y0, z1 - w), (b, y1, z1)), ("B", (a + 0.001, y0, z0 + w), (b - 0.001, y0 + 0.06, z1 - w)),
                       ("T", (a + 0.001, y1 - w, z0 + w), (b - 0.001, y1, z1 - w)), ("M", (a + 0.001, 0.56, z0 + w), (b - 0.001, 0.61, z1 - w))):
        block(f"DormGlazed{tag}{nm}", lo, hi, "wood", 0.5, group=group)
    block(f"DormGlazed{tag}Panel", (x - 0.006, y0 + 0.06, z0 + w), (x + 0.006, 0.56, z1 - w), "boards", 0.5, group=group)
    block(f"DormGlazed{tag}Bar", (x - 0.007, 1.2, z0 + w), (x + 0.007, 1.216, z1 - w), "wood", 0.5, group=group)
    block(f"DormGlazed{tag}Pane", (x - 0.002, 0.61, z0 + w), (x + 0.002, y1 - w, z1 - w), "glass", 1.0, group=group)


glazed("Back", X1 + 0.068, QD0, QDM, RIGHT_CUT)
glazed("Front", X1 + 0.032, QDM - 0.042, QD1, "DormBalconyDoor")
for sd in (-1, 1):
    block(f"DormBalconyPull{sd}", (X1 + 0.032 + sd * 0.0155 - 0.0025, 0.86, QD1 - 0.031), (X1 + 0.032 + sd * 0.0155 + 0.0025, 0.96, QD1 - 0.011), "iron", 0.2, group="DormBalconyDoor")
for nm, lo, hi in (("BackL", (X0, 0.0, Z0), (WX0, 0.12, Z0 + 0.012)), ("BackR", (WX1, 0.0, Z0), (BD0 - 0.045, 0.12, Z0 + 0.012)),
                   ("BackRR", (BD1 + 0.045, 0.0, Z0), (X1, 0.12, Z0 + 0.012)),
                   ("LeftB", (X0, 0.0, Z0 + 0.012), (X0 + 0.012, 0.12, OZ0)), ("LeftF", (X0, 0.0, OZ1), (X0 + 0.012, 0.12, Z1)),
                   ("BackRail", (X0, H - 0.42, Z0), (X1, H - 0.36, Z0 + 0.022)), ("LeftRail", (X0, H - 0.42, Z0 + 0.022), (X0 + 0.022, H - 0.36, Z1))):
    block(f"DormTrim{nm}", lo, hi, "wood", 0.6, group=LEFT_CUT if nm.startswith("Left") else BACK_CUT)
# (the cut walls' edges, toward the viewer: a dark core between the plaster's faces, as a doll's house is cut)
block("DormCutLeft", (X0 - WALL, 0.0, Z1), (X0, H, Z1 + 0.004), "dark", 1.0, group=LEFT_CUT)
block("DormCutRight", (X1, 0.0, Z1), (X1 + WALL, 0.9, Z1 + 0.004), "dark", 1.0, group=RIGHT_CUT)
# (and their back ends, cut too as the back wall's taken away (item 1640): the same dark core, in the back wall (inside its faces, a millimetre
# off the wall's end before it: out of sight while it stands, no face in another's plane); the left one away with the left wall)
block("DormCutLeftBack", (X0 - WALL + 0.002, 0.002, Z0 - 0.005), (X0 - 0.002, H - 0.002, Z0 - 0.001), "dark", 1.0, group=LEFT_CUT)
block("DormCutRightBack", (X1 + 0.002, 0.002, Z0 - 0.005), (X1 + WALL - 0.002, H - 0.002, Z0 - 0.001), "dark", 1.0, group=RIGHT_CUT)
# (item 2016: the front wall: a wide low window in it, its four shoji shut, the day through their paper; the skirting to the stair's rail and the rail high along it as the other walls have them; its two ends
# cut dark as theirs are, seen with the wall beside it taken away. Its far face, never looked at, plain)
FX0, FX1, FP = -1.2, 0.52, Z1 + 0.03
for nm, lo, hi in (("L", (X0 - WALL, 0.0, Z1), (FX0, H, Z1 + WALL)), ("R", (FX1, 0.0, Z1), (X1 + WALL, H, Z1 + WALL)),
                   ("B", (FX0, 0.0, Z1), (FX1, WY0, Z1 + WALL)), ("T", (FX0, WY1, Z1), (FX1, H, Z1 + WALL))):
    block(f"DormWallFront{nm}", lo, hi, "plaster", 1.2, group=FRONT_CUT)
for nm, lo, hi in (("Foot", (X0, 0.0, Z1 - 0.012), (SX0 - 0.065, 0.12, Z1)), ("Rail", (X0, H - 0.42, Z1 - 0.022), (X1, H - 0.36, Z1)),
                   ("WinT", (FX0 - 0.05, WY1, Z1 - 0.03), (FX1 + 0.05, WY1 + 0.05, Z1 + WALL - 0.01)), ("WinL", (FX0 - 0.05, WY0, Z1 - 0.03), (FX0, WY1, Z1 + WALL - 0.01)),
                   ("WinR", (FX1, WY0, Z1 - 0.03), (FX1 + 0.05, WY1, Z1 + WALL - 0.01)), ("WinSill", (FX0 - 0.07, WY0 - 0.035, Z1 - 0.06), (FX1 + 0.07, WY0, Z1 + WALL - 0.01))):
    block(f"DormFront{nm}", lo, hi, "wood", 0.6, group=FRONT_CUT)
block("DormFrontPaper", (FX0, WY0, FP), (FX1, WY1, FP + 0.004), "paper", 1.0, group=FRONT_CUT)
for nm, lo, hi in (("T", (FX0, WY1 - 0.026, FP - 0.02), (FX1, WY1, FP - 0.0005)), ("B", (FX0, WY0, FP - 0.02), (FX1, WY0 + 0.032, FP - 0.0005))):
    block(f"DormFrontShoji{nm}", lo, hi, "wood", 0.5, group=FRONT_CUT)
FPW = (FX1 - FX0) / 4
for k in range(5):
    # (where two meet, the stiles of both; the outermost ones one each)
    x, a, c_ = FX0 + FPW * k, 0.0 if k == 0 else 0.024, 0.0 if k == 4 else 0.024
    block(f"DormFrontStile{k}", (x - a, WY0 + 0.032, FP - 0.0185), (x + c_, WY1 - 0.026, FP - 0.0005), "wood", 0.5, group=FRONT_CUT)
for k in range(4):
    x = FX0 + FPW * (k + 0.5)
    block(f"DormFrontBarV{k}", (x - 0.005, WY0 + 0.032, FP - 0.0105), (x + 0.005, WY1 - 0.026, FP - 0.0005), "wood", 0.5, group=FRONT_CUT)
for j in range(1, 5):
    y = WY0 + (WY1 - WY0) * j / 5
    block(f"DormFrontBarH{j}", (FX0, y - 0.005, FP - 0.0095), (FX1, y + 0.005, FP - 0.0005), "wood", 0.5, group=FRONT_CUT)
for nm, a, c_ in (("L", X0 - WALL - 0.004, X0 - WALL), ("R", X1 + WALL, X1 + WALL + 0.004)):
    block(f"DormCutFront{nm}", (a, 0.002, Z1 + 0.002), (c_, H - 0.002, Z1 + WALL - 0.002), "dark", 1.0, group=FRONT_CUT)

# ---------------------------------------------------------------------------------------------------- the window
# (the night outside, a little back in the wall; the frame and sill; two shoji panels on their tracks, the right slid behind the left: half open)
block("DormNightView", (WX0, WY0, Z0 - 0.09), (WX1, WY1, Z0 - 0.085), "night", 1.15, group=BACK_CUT)
for nm, lo, hi in (("T", (WX0 - 0.05, WY1, Z0 - WALL), (WX1 + 0.05, WY1 + 0.05, Z0 + 0.03)), ("L", (WX0 - 0.05, WY0, Z0 - WALL), (WX0, WY1, Z0 + 0.03)),
                   ("R", (WX1, WY0, Z0 - WALL), (WX1 + 0.05, WY1, Z0 + 0.03))):
    block(f"DormWindowFrame{nm}", lo, hi, "wood", 0.6, group=BACK_CUT)
block("DormWindowSill", (WX0 - 0.07, WY0 - 0.035, Z0 - WALL), (WX1 + 0.07, WY0, Z0 + 0.07), "wood", 0.6, group=BACK_CUT)
PW = (WX1 - WX0) / 2 + 0.02
for k, (px0, pz) in enumerate(((WX0, Z0 + 0.012), (WX0 + 0.06, Z0 - 0.02))):
    px1 = px0 + PW
    block(f"DormShojiPaper{k}", (px0 + 0.02, WY0 + 0.02, pz), (px1 - 0.02, WY1 - 0.02, pz + 0.004), "paper", 1.0, group=BACK_CUT)
    for nm, lo, hi in (("T", (px0, WY1 - 0.025, pz - 0.006), (px1, WY1, pz + 0.014)), ("B", (px0, WY0, pz - 0.006), (px1, WY0 + 0.03, pz + 0.014)),
                       ("L", (px0, WY0, pz - 0.006), (px0 + 0.022, WY1, pz + 0.014)), ("R", (px1 - 0.022, WY0, pz - 0.006), (px1, WY1, pz + 0.014))):
        block(f"DormShojiFrame{k}{nm}", lo, hi, "wood", 0.5, group=BACK_CUT)
    for j in range(1, 3):
        x = px0 + (px1 - px0) * j / 3
        block(f"DormShojiBarV{k}{j}", (x - 0.006, WY0, pz + 0.004), (x + 0.006, WY1, pz + 0.012), "wood", 0.5, group=BACK_CUT)
    for j in range(1, 5):
        y = WY0 + (WY1 - WY0) * j / 5
        block(f"DormShojiBarH{k}{j}", (px0, y - 0.006, pz + 0.004), (px1, y + 0.006, pz + 0.012), "wood", 0.5, group=BACK_CUT)

# ---------------------------------------------------------------------------------------------------- the closet (oshiire)
# (its inside back in the wall: a floor, a shelf half way, a back and sides; the futons folded on the shelf, boxes under it; two fusuma, the
# front one slid across the back one, the closet's front half open)
OX0 = X0 - 0.8
block("DormClosetBack", (OX0 - 0.03, 0.0, OZ0), (OX0, OY1, OZ1), "plaster", 1.0, group=LEFT_CUT)
block("DormClosetSideA", (OX0, 0.0, OZ0 - 0.03), (X0, OY1, OZ0), "plaster", 1.0, group=LEFT_CUT)
block("DormClosetSideB", (OX0, 0.0, OZ1), (X0, OY1, OZ1 + 0.03), "plaster", 1.0, group=LEFT_CUT)
block("DormClosetFloor", (OX0, 0.0, OZ0), (X0, 0.06, OZ1), "boards", 0.9)
block("DormClosetTop", (OX0, OY1 - 0.03, OZ0), (X0, OY1, OZ1), "boards", 0.9, group=LEFT_CUT)
block("DormClosetShelf", (OX0, 0.8, OZ0), (X0, 0.84, OZ1), "boards", 0.9)
block("DormClosetShelfFace", (X0 - 0.04, 0.78, OZ0), (X0, 0.86, OZ1), "wood", 0.5)
for k, (mat, h) in enumerate((("futon_b", 0.15), ("futon_p", 0.14), ("futon_b", 0.14), ("sheet", 0.07))):
    y0 = 0.84 + sum(hh for _, hh in (("futon_b", 0.15), ("futon_p", 0.14), ("futon_b", 0.14), ("sheet", 0.07))[:k])
    soft(f"DormStack{k}", (OX0 + 0.06 + 0.01 * k, y0, OZ1 - 1.05 + 0.01 * k), (X0 - 0.08 - 0.01 * k, y0 + h - 0.003, OZ1 - 0.05 - 0.01 * k), mat, r=0.03, tile=Q_TILE)
soft("DormStackPillow", (OX0 + 0.25, 1.34, OZ1 - 0.75), (X0 - 0.3, 1.42, OZ1 - 0.35), "sheet", r=0.03, tile=0.5)
for k, z in enumerate((OZ1 - 0.95, OZ1 - 0.45)):
    block(f"DormClosetBox{k}", (OX0 + 0.08, 0.06, z), (X0 - 0.12, 0.42, z + 0.4), "box", 0.6)
for k, (pz0, px) in enumerate(((OZ0, X0 + 0.012), (OZ0 + 0.06, X0 + 0.034))):
    pz1 = pz0 + 0.92
    block(f"DormFusumaPanel{k}", (px - 0.008, 0.06, pz0 + 0.03), (px + 0.008, OY1 - 0.03, pz1 - 0.03), "fusuma", 1.0)
    for nm, lo, hi in (("T", (px - 0.012, OY1 - 0.04, pz0), (px + 0.012, OY1, pz1)), ("B", (px - 0.012, 0.06, pz0), (px + 0.012, 0.1, pz1)),
                       ("A", (px - 0.012, 0.06, pz0), (px + 0.012, OY1, pz0 + 0.03)), ("Z", (px - 0.012, 0.06, pz1 - 0.03), (px + 0.012, OY1, pz1))):
        block(f"DormFusumaFrame{k}{nm}", lo, hi, "lacquer", 0.5)
    block(f"DormFusumaPull{k}", (px + 0.008, 0.9, pz1 - 0.15), (px + 0.014, 0.96, pz1 - 0.09), "iron", 0.2)
for nm, lo, hi in (("T", (X0, OY1, OZ0 - 0.04), (X0 + 0.045, OY1 + 0.05, OZ1 + 0.04)), ("B", (X0, 0.0, OZ0 - 0.04), (X0 + 0.04, 0.06, OZ1 + 0.04))):
    block(f"DormClosetFrame{nm}", lo, hi, "wood", 0.6)

# ---------------------------------------------------------------------------------------------------- the chest, the television, the walls' things
# (the chest of drawers in the back left corner: four drawers, iron pulls, on a plinth)
CX0, CX1, CZ0, CZ1 = X0 + 0.02, X0 + 0.58, Z0 + 0.02, Z0 + 0.44
block("DormChest", (CX0, FLOOR, CZ0), (CX1, 0.95, CZ1), "wood", 0.5)
for k in range(4):
    y0, y1 = 0.1 + k * 0.21, 0.29 + k * 0.21
    block(f"DormChestFace{k}", (CX0 + 0.03, y0, CZ1), (CX1 - 0.03, y1, CZ1 + 0.012), "wood", 0.4)
    block(f"DormChestPull{k}", ((CX0 + CX1) / 2 - 0.05, (y0 + y1) / 2 - 0.01, CZ1 + 0.012), ((CX0 + CX1) / 2 + 0.05, (y0 + y1) / 2 + 0.01, CZ1 + 0.026), "iron", 0.2)
# (the television on its low stand right of the window: the stand's shelf with books; the set, its screen and its foot)
VX0, VX1, VZ0, VZ1 = 0.12, 0.82, Z0 + 0.02, Z0 + 0.4
block("DormStandTop", (VX0, 0.4, VZ0), (VX1, 0.44, VZ1), "wood", 0.5)
block("DormStandShelf", (VX0 + 0.02, 0.2, VZ0), (VX1 - 0.02, 0.23, VZ1), "wood", 0.5)
for k, x in enumerate((VX0, VX1 - 0.03)):
    block(f"DormStandSide{k}", (x, FLOOR, VZ0), (x + 0.03, 0.4, VZ1), "wood", 0.5)
block("DormBooks", (VX0 + 0.06, 0.23, VZ0 + 0.06), (VX0 + 0.46, 0.38, VZ1 - 0.08), "spine", 0.4)
# (item 613, the owner's 「電視大台點，可以互動」: 0.84 wide (it was 0.56), a little past the low stand's ends either side as a big set is, as
# tall as a 16:9 screen in it wants; 17 cm out from the wall, before the window's frame (3 cm out) and its sill (7) it reaches over, under
# the calendar (from 1.1), short of the bath's doorway's frame (from 0.96); the game lights its screen and changes its programmes. The
# flask that stood on the stand before its screen's corner moved over onto the chest of drawers)
# (its foot a millimetre over the stand's top, the neck's ends a few millimetres into the foot and the set: no two faces in one plane)
# (item 1736, the owner's 「電視品質提升，樓上與樓下都要，機上盒也要畫」: a thin set as sets are now, its picture as big as it was: the panel
# 1.5 cm deep with a narrow frame (1.3 cm either side, 1.2 over, a 2.4 cm chin with the maker's mark and the power light), the works in a
# box on its back (3.5 cm, inside its edges), the neck up into that box from the foot; the box of the cable's tuner on the stand's shelf
# beside the books (its dark display, its light))
block("DormTvFoot", (0.35, 0.441, VZ0 + 0.12), (0.59, 0.461, VZ0 + 0.26), "tv", 0.3)
block("DormTvNeck", (0.45, 0.456, VZ0 + 0.162), (0.49, 0.565, VZ0 + 0.19), "tv", 0.3)
block("DormTvBody", (0.062, 0.501, VZ0 + 0.185), (0.878, 0.967, VZ0 + 0.2), "tv", 0.3)
block("DormTvWorks", (0.2, 0.56, VZ0 + 0.15), (0.74, 0.9, VZ0 + 0.186), "tv", 0.3)
block("DormTvScreen", (0.075, 0.525, VZ0 + 0.2), (0.865, 0.955, VZ0 + 0.204), "screen", 0.3)
block("DormTvMark", (0.445, 0.509, VZ0 + 0.2), (0.495, 0.514, VZ0 + 0.2012), "mark", 0.3)
block("DormTvLed", (0.84, 0.51, VZ0 + 0.2), (0.846, 0.514, VZ0 + 0.2015), "led", 0.3)
block("DormStb", (0.61, 0.2305, VZ0 + 0.15), (0.77, 0.2655, VZ1 - 0.05), "tv", 0.3)
block("DormStbFace", (0.625, 0.239, VZ1 - 0.05), (0.69, 0.257, VZ1 - 0.0488), "stbface", 0.3)
block("DormStbLed", (0.745, 0.245, VZ1 - 0.05), (0.751, 0.251, VZ1 - 0.0485), "led", 0.3)
lathe("DormFlask", CX0 + 0.44, 0.952, CZ0 + 0.24, [(0.045, 0.0), (0.045, 0.2), (0.03, 0.24), (0.03, 0.27), (0.015, 0.28)], "flask", 12)
# (the calendar and the clock over the set; the work clothes on their hooks over the board floor: a happi coat and an apron)
block("DormCalendar", (0.24, 1.1, Z0 + 0.002), (0.66, 1.6, Z0 + 0.008), "cal", 0.5, group=BACK_CUT)
# (the clock: turned on its back to face out of the wall, its rim and its face)
for nm, prof, mat in (("DormClockRim", [(0.12, 0.0), (0.12, 0.035), (0.105, 0.035), (0.105, 0.03)], "lacquer"), ("DormClockFace", [(0.106, 0.0), (0.106, 0.031)], "clock")):
    o = lathe(nm, 0.0, 0.0, 0.0, prof, mat, 16, group=BACK_CUT)
    o.rotation_euler = (math.radians(90), 0, 0)
    o.location = P(0.45, 1.86, Z0 + 0.004)
block("DormClockHandH", (0.448, 1.86, Z0 + 0.041), (0.456, 1.92, Z0 + 0.045), "dark", 0.2, group=BACK_CUT)
block("DormClockHandM", (0.452, 1.79, Z0 + 0.045), (0.46, 1.87, Z0 + 0.049), "dark", 0.2, group=BACK_CUT)
# (the work clothes: on hooks on the bathroom's door now, where they hung on the wall before it (item 427); built with the door below)
# (a waste bin at the mats' front right: the steel-mesh one of its own model now (item 1163, blender/roomTrashCan.py), stood at the
# DormBinSpot mark below by the game; the plain turned bin that stood here gone)
BIN_AT = (TX1 - 0.2, FLOOR, Z1 - 0.2)     # (the mats' TX1 here: the bath's tiles take the name further down)

# ---------------------------------------------------------------------------------------------------- the table and the cushions
# (the round low table in the middle of the mats: its top on four legs; a teapot with its spout and handle, three cups, a caddy, mandarins)
TCX, TCZ, TR, TH = X0 + 1.35, Z0 + 1.35, 0.42, 0.34
lathe("DormTableTop", TCX, TH - 0.035, TCZ, [(TR - 0.01, 0.0), (TR, 0.012), (TR, 0.035), (TR - 0.01, 0.035)], "wood", 24, group="DormTable")
for k in range(4):
    a = math.pi / 4 + k * math.pi / 2
    lx, lz = TCX + math.cos(a) * TR * 0.62, TCZ + math.sin(a) * TR * 0.62
    block(f"DormTableLeg{k}", (lx - 0.025, FLOOR, lz - 0.025), (lx + 0.025, TH - 0.035, lz + 0.025), "wood", 0.4, group="DormTable")
TEA = [("DormTeaPot", -0.12, -0.06, [(0.04, 0.0), (0.07, 0.03), (0.068, 0.08), (0.045, 0.1), (0.02, 0.11), (0.012, 0.125)], "tea", 16),
       ("DormCaddy", 0.18, -0.18, [(0.035, 0.0), (0.035, 0.1), (0.03, 0.102)], "tea", 12),
       ("DormBowl", 0.04, 0.16, [(0.05, 0.0), (0.09, 0.05), (0.08, 0.05), (0.045, 0.012)], "cup", 16)]
for nm, dx, dz, prof, mat, segs in TEA:
    lathe(nm, TCX + dx, TH, TCZ + dz, prof, mat, segs, group="DormTable")
block("DormTeaSpout", (TCX - 0.12 + 0.06, TH + 0.05, TCZ - 0.075), (TCX - 0.12 + 0.11, TH + 0.08, TCZ - 0.045), "tea", 0.2, group="DormTable")
block("DormTeaHandle", (TCX - 0.12 - 0.015, TH + 0.06, TCZ - 0.06 - 0.12), (TCX - 0.12 + 0.015, TH + 0.09, TCZ - 0.06 - 0.06), "tea", 0.2, group="DormTable")
for k, (dx, dz) in enumerate(((0.06, -0.2), (0.2, 0.02), (-0.16, 0.14))):
    lathe(f"DormCup{k}", TCX + dx, TH, TCZ + dz, [(0.022, 0.0), (0.032, 0.06), (0.027, 0.06), (0.02, 0.012)], "cup", 12, group="DormTable")
MIKAN = [(0.01, 0.0), (0.028, 0.012), (0.026, 0.036), (0.01, 0.048)]
for k in range(4):
    a = k * math.pi / 2 + 0.3
    lathe(f"DormMikan{k}", TCX + 0.04 + math.cos(a) * 0.035, TH + 0.035, TCZ + 0.16 + math.sin(a) * 0.035, MIKAN, "mikan", 8, group="DormTable")
lathe("DormMikanTop", TCX + 0.04, TH + 0.075, TCZ + 0.16, MIKAN, "mikan", 8, group="DormTable")
# (folded away: the table laid flat on the closet's boxes, under its shelf (item 2015: it leant on the wall by the stair, where the doors to the
# balcony are now); the tea things on the stand)
lathe("DormAwayTop", 0.0, 0.0, 0.0, [(TR - 0.01, 0.0), (TR, 0.012), (TR, 0.035), (TR - 0.01, 0.035)], "wood", 24, group="DormTableAway")
away_top = groups["DormTableAway"][-1]
away_top.location = P(X0 - 0.375, 0.421, OZ1 - 0.45)
for nm, dx, dz, prof, mat, segs in TEA[:1]:
    lathe("DormAwayTeaPot", 0.3, 0.44, VZ0 + 0.31, prof, mat, segs, group="DormTableAway")
# (three cushions round the table: on its left, its right and behind it, each turned to it)
SEATS = [(TCX - 0.62, TCZ + 0.08, "zab_r"), (TCX + 0.62, TCZ + 0.05, "zab_b"), (TCX + 0.02, TCZ - 0.62, "zab_r")]
for k, (sx, sz, mat) in enumerate(SEATS):
    soft(f"DormZabuton{k}", (sx - 0.27, FLOOR, sz - 0.29), (sx + 0.27, FLOOR + 0.07, sz + 0.29), mat, r=0.03, tile=0.5, bulge=0.025)

# ---------------------------------------------------------------------------------------------------- the futons laid out
# (for the night, two side by side, their heads to the back wall: the mattress, the quilt over all but the pillow's end, the pillow)
BEDS = [(X0 + 0.68, "futon_b"), (X0 + 1.82, "futon_p")]
# (item 1373: each quilt white all round its edges, as the owner's is (item 1357): its print over its flat top, white over its rounded edges
# (4 cm across seen from above: its hem down its sides and across its foot), down its sides and under it, and a collar (the eri) 10 cm across
# its head, the white the sheet's cloth (DormSheet, the mattress's and the pillow's); its top cut across where the collar begins, so the
# white's edge is an edge of the mesh, straight (the hem's is the rounding's own); the print laid on at its repeat (Q_TILE). Its underside
# 2 mm over the mattress's top, not on it (the two were in one plane))
Q_COLLAR = 0.10


def dorm_quilt(name, bx, mat, group):
    lo, hi = (bx - 0.52, FLOOR + 0.072, Z0 + 0.98), (bx + 0.52, FLOOR + 0.16, Z0 + 2.58)
    o = soft(name, lo, hi, mat, r=0.04, tile=Q_TILE, group=group, bulge=0.03)
    o.data.materials.append(M["sheet"])
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.normal_update()
    top = [f for f in bm.faces if f.normal.z > 0.99]
    geom = top + list({e for f in top for e in f.edges}) + list({vv for f in top for vv in f.verts})
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=P(0, 0, lo[2] + Q_COLLAR), plane_no=(0, 1, 0))
    bm.normal_update()
    for f in bm.faces:
        f.material_index = 0 if f.normal.z > 0.99 and -f.calc_center_median().y > lo[2] + Q_COLLAR else 1
    bm.to_mesh(o.data)
    bm.free()
    box_uv(o, Q_TILE)
    return o


for k, (bx, mat) in enumerate(BEDS):
    g = f"DormBedding{k}"
    soft(f"DormMattress{k}", (bx - 0.5, FLOOR, Z0 + 0.55), (bx + 0.5, FLOOR + 0.07, Z0 + 2.55), "sheet", r=0.03, tile=0.8, group=g)
    dorm_quilt(f"DormQuilt{k}", bx, mat, g)
    soft(f"DormPillow{k}", (bx - 0.22, FLOOR + 0.07, Z0 + 0.62), (bx + 0.22, FLOOR + 0.15, Z0 + 0.92), "sheet", r=0.03, tile=0.5, group=g)

# ---------------------------------------------------------------------------------------------------- the lamp
# (a washi drum on a wooden ring top and bottom, on its cord; a pull string hanging under it)
LY = 1.62
lathe("DormLampShade", TCX, LY, TCZ, [(0.2, 0.0), (0.21, 0.04), (0.21, 0.24), (0.2, 0.28)], "lamp", 16)
lamp_o = parts[-1]
for k, y in enumerate((LY - 0.005, LY + 0.275)):
    lathe(f"DormLampRing{k}", TCX, y, TCZ, [(0.212, 0.0), (0.22, 0.004), (0.22, 0.016), (0.212, 0.02)], "lacquer", 16)
block("DormLampCord", (TCX - 0.005, LY + 0.29, TCZ - 0.005), (TCX + 0.005, H, TCZ + 0.005), "dark", 0.2)
block("DormLampPull", (TCX + 0.1 - 0.003, LY - 0.3, TCZ - 0.003), (TCX + 0.1 + 0.003, LY, TCZ + 0.003), "dark", 0.2)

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
BZ1 = Z0 - WALL
BZ0 = BZ1 - 1.8
BF = FLOOR + 0.12
BW = BF - 0.03
# (the wall across: z from PZ0 to PZ1; the bath's doorway in it from DX0 to DX1, up to BDH2)
PZ0, PZ1 = BZ0 + 1.0, BZ0 + 1.05
DX0, DX1, BDH2 = 1.05, 1.63, BF + 1.8
# (its right wall, its cap and what hangs on it, and the wall across with all on it: a piece of their own, for the game to take away while
# the view's turned round to that side, as the room's left wall is (item 426); under the wall across a strip of the bath's floor)
BATH_CUT = "DormBathCut"
block("DormBathFloor", (BX0, 0.0, BZ0), (BX1, BW, PZ0), "bathfloor", 0.5)
block("DormBathMidFloor", (BX0, 0.0, PZ0), (BX1, BW, PZ1), "bathfloor", 0.5)
block("DormWashFloor", (BX0, 0.0, PZ1), (BX1, BF, BZ1), "boards", 0.9)
# (the bath's window (item 456, the owner's 「開個窗口」): a little frosted one high over the tub, as a house's bath's is, for its steam and
# its light: x from BWX0 to BWX1 over the tub (its taps, its shower's rail and its mirror off at the right, clear of it), y from BWY0 to BWY1)
BWX0, BWX1 = BX0 + 0.11, BX0 + 0.65
BWY0, BWY1 = BW + 1.02, BW + 1.47
# (its walls: the back (round the window: either side of it, under it, over it), the left, the right, each a slab of plaster; the wall
# across round the bath's doorway (its jambs 3 cm within))
for nm, lo, hi in (("Back", (BX0 - WALL, 0.0, BZ0 - WALL), (BWX0, H, BZ0)), ("BackR", (BWX1, 0.0, BZ0 - WALL), (BX1 + WALL, H, BZ0)),
                   ("BackB", (BWX0, 0.0, BZ0 - WALL), (BWX1, BWY0, BZ0)), ("BackT", (BWX0, BWY1, BZ0 - WALL), (BWX1, H, BZ0)),
                   ("Left", (BX0 - WALL, 0.0, BZ0), (BX0, H, BZ1)), ("Right", (BX1, 0.0, BZ0), (BX1 + WALL, H, BZ1))):
    block(f"DormBath{nm}Wall", lo, hi, "plaster", 1.2, group=BATH_CUT if nm == "Right" else BACK_CUT)
block("DormBathMidL", (BX0, 0.0, PZ0), (DX0 - 0.03, H, PZ1), "plaster", 1.2, group=BATH_CUT)
block("DormBathMidR", (DX1 + 0.03, 0.0, PZ0), (BX1, H, PZ1), "plaster", 1.2, group=BATH_CUT)
block("DormBathMidT", (DX0 - 0.03, BDH2 + 0.05, PZ0), (DX1 + 0.03, H, PZ1), "plaster", 1.2, group=BATH_CUT)
# (the bath's walls tiled: a skin 2 mm in front of each slab: its back, its left, its right (away with the wall), the wall across's back)
for nm, lo, hi in (("", (BX0, BW, BZ0), (BWX0, H, BZ0 + 0.002)), ("R", (BWX1, BW, BZ0), (BX1, H, BZ0 + 0.002)),
                   ("B", (BWX0, BW, BZ0), (BWX1, BWY0, BZ0 + 0.002)), ("T", (BWX0, BWY1, BZ0), (BWX1, H, BZ0 + 0.002))):
    block(f"DormBathSkinBack{nm}", lo, hi, "bathwall", 0.9, group=BACK_CUT)
# (the window in its hole: an aluminium frame in the wall's outer half; two frosted panes on their two tracks, the left behind, the right
# before it, overlapping at the middle, each its meeting stile; the hole's sides and head tiled in from the frame to the wall's face; a
# tiled sill under it, a little out into the bath, its top 4 mm over the wall's)
FZ0, FZ1, FB = BZ0 - 0.09, BZ0 - 0.04, 0.025
for nm, lo, hi in (("L", (BWX0 + 0.001, BWY0 + 0.001, FZ0), (BWX0 + FB, BWY1 - 0.001, FZ1)),
                   ("R", (BWX1 - FB, BWY0 + 0.001, FZ0), (BWX1 - 0.001, BWY1 - 0.001, FZ1)),
                   ("B", (BWX0 + FB, BWY0 + 0.001, FZ0), (BWX1 - FB, BWY0 + FB, FZ1)),
                   ("T", (BWX0 + FB, BWY1 - FB, FZ0), (BWX1 - FB, BWY1 - 0.001, FZ1))):
    block(f"DormBathWinFrame{nm}", lo, hi, "chrome", 0.2, group=BACK_CUT)
BWM = (BWX0 + BWX1) / 2
for k, (x0_, x1_, zz) in enumerate(((BWX0 + FB - 0.004, BWM + 0.02, FZ0 + 0.014), (BWM - 0.02, BWX1 - FB + 0.004, FZ0 + 0.03))):
    block(f"DormBathWinPane{k}", (x0_, BWY0 + FB - 0.004, zz), (x1_, BWY1 - FB + 0.004, zz + 0.005), "frostwin", 0.6, group=BACK_CUT)
    sx_ = (x1_ - 0.016, x1_) if k == 0 else (x0_, x0_ + 0.016)
    block(f"DormBathWinStile{k}", (sx_[0], BWY0 + FB - 0.004, zz - 0.004), (sx_[1], BWY1 - FB + 0.004, zz + 0.009), "chrome", 0.2, group=BACK_CUT)
for nm, lo, hi in (("L", (BWX0, BWY0 + 0.004, FZ1), (BWX0 + 0.003, BWY1, BZ0 + 0.002)),
                   ("R", (BWX1 - 0.003, BWY0 + 0.004, FZ1), (BWX1, BWY1, BZ0 + 0.002)),
                   ("T", (BWX0 + 0.003, BWY1 - 0.003, FZ1), (BWX1 - 0.003, BWY1, BZ0 + 0.002))):
    block(f"DormBathWinReveal{nm}", lo, hi, "bathwall", 0.9, group=BACK_CUT)
block("DormBathWinSill", (BWX0 - 0.03, BWY0 - 0.018, FZ1 + 0.005), (BWX1 + 0.03, BWY0 + 0.004, BZ0 + 0.04), "bathwall", 0.9, group=BACK_CUT)
block("DormBathSkinLeft", (BX0, BW, BZ0 + 0.002), (BX0 + 0.002, H, PZ0), "bathwall", 0.9, group=BACK_CUT)
block("DormBathSkinRight", (BX1 - 0.002, BW, BZ0 + 0.002), (BX1, H, PZ0), "bathwall", 0.9, group=BATH_CUT)
block("DormBathSkinMidL", (BX0 + 0.002, BW, PZ0 - 0.002), (DX0 - 0.03, H, PZ0), "bathwall", 0.9, group=BATH_CUT)
block("DormBathSkinMidR", (DX1 + 0.03, BW, PZ0 - 0.002), (BX1 - 0.002, H, PZ0), "bathwall", 0.9, group=BATH_CUT)
block("DormBathSkinMidT", (DX0 - 0.03, BDH2 + 0.05, PZ0 - 0.002), (DX1 + 0.03, H, PZ0), "bathwall", 0.9, group=BATH_CUT)
# (the tops of its walls capped, as the room's are seen from above; the sides' from the back's inner edge on, the wall across's between them)
for nm, lo, hi in (("Back", (BX0 - WALL - 0.004, H, BZ0 - WALL - 0.004), (BX1 + WALL + 0.004, H + 0.03, BZ0 + 0.004)),
                   ("Left", (BX0 - WALL - 0.004, H, BZ0 + 0.004), (BX0 + 0.004, H + 0.03, BZ1)),
                   ("Mid", (BX0 + 0.004, H, PZ0 - 0.004), (BX1 - 0.004, H + 0.03, PZ1 + 0.004)),
                   ("Right", (BX1 - 0.004, H, BZ0 + 0.004), (BX1 + WALL + 0.004, H + 0.03, BZ1))):
    block(f"DormBathCap{nm}", lo, hi, "wood", 0.6, group=BATH_CUT if nm in ("Right", "Mid") else BACK_CUT)
# (the doorway from the room: dark jambs and head through the wall (away with the back wall); its sill up to the board floor (it stays, a
# step up onto the changing room's floor))
for nm, lo, hi in (("L", (BD0 - 0.04, 0.0, Z0 - WALL - 0.004), (BD0, BDH, Z0 + 0.012)), ("R", (BD1, 0.0, Z0 - WALL - 0.004), (BD1 + 0.04, BDH, Z0 + 0.012)),
                   ("T", (BD0 - 0.04, BDH, Z0 - WALL - 0.004), (BD1 + 0.04, BDH + 0.05, Z0 + 0.012))):
    block(f"DormBathJamb{nm}", lo, hi, "lacquer", 0.5, group=BACK_CUT)
block("DormBathSill", (BD0, 0.0, Z0 - WALL), (BD1, BF, Z0 + 0.01), "wood", 0.5)
# (under the back wall either side of the doorway, the sill carried along the changing room's front to its walls (item 1640): the back wall
# taken away while the view's behind the room, its floor ends on that, not on a gap down to nothing; 2 mm inside the wall's faces)
for nm, x0_, x1_ in (("L", BX0, BD0), ("R", BD1, BX1)):
    block(f"DormBackFoot{nm}", (x0_, 0.0, Z0 - WALL + 0.002), (x1_, BF, Z0 - 0.002), "wood", 0.5)
# (the bath's doorway in the wall across: hinoki jambs and head lining it (away with the wall), a lip across its foot a little over the board
# floor (it stays, the floor's))
for nm, lo, hi in (("L", (DX0 - 0.03, 0.0, PZ0 - 0.004), (DX0, BDH2, PZ1 + 0.004)), ("R", (DX1, 0.0, PZ0 - 0.004), (DX1 + 0.03, BDH2, PZ1 + 0.004)),
                   ("T", (DX0 - 0.03, BDH2, PZ0 - 0.004), (DX1 + 0.03, BDH2 + 0.05, PZ1 + 0.004))):
    block(f"DormBathInJamb{nm}", lo, hi, "hinoki", 0.6, group=BATH_CUT)
block("DormBathLip", (DX0, 0.0, PZ0), (DX1, BF + 0.012, PZ1 + 0.004), "hinoki", 0.6)
# (its door, slid open to the left along the wall across on the changing room's side: a hinoki frame round a frosted pane, on its rail)
DS0 = DX0 - 0.58
block("DormBathInDoor", (DS0, BF + 0.01, PZ1 + 0.006), (DS0 + 0.6, BDH2 - 0.012, PZ1 + 0.026), "hinoki", 0.6, group=BATH_CUT)
block("DormBathInPane", (DS0 + 0.06, BF + 0.09, PZ1 + 0.004), (DS0 + 0.54, BDH2 - 0.08, PZ1 + 0.028), "frost", 0.6, group=BATH_CUT)
block("DormBathInRail", (DS0 - 0.02, BDH2 - 0.01, PZ1 + 0.004), (DX1 + 0.03, BDH2 + 0.02, PZ1 + 0.03), "chrome", 0.2, group=BATH_CUT)

# (the tub: a deep square box of hinoki at the bath's left, its four boards' edges eased, a rim round its top a little proud of them; the
# water a hand under the rim; its lid of three boards across it, two over its front and the third laid on them, its back left open; item
# 1244: the back board and the one laid on it a piece of their own (DormTubLid), lifted forward onto the front one as the game has someone
# get into the tub, the tub open but for its front, and back again as they're out)
TX0, TX1, TZ0, TZ1 = BX0 + 0.03, BX0 + 0.73, BZ0 + 0.03, PZ0 - 0.03
TT, TW, RO, RT = BW + 0.58, 0.045, 0.008, 0.022
for nm, lo, hi in (("Front", (TX0, BW, TZ1 - TW), (TX1, TT, TZ1)), ("Back", (TX0, BW, TZ0), (TX1, TT, TZ0 + TW)),
                   ("Left", (TX0, BW, TZ0 + TW - 0.002), (TX0 + TW, TT, TZ1 - TW + 0.002)),
                   ("Right", (TX1 - TW, BW, TZ0 + TW - 0.002), (TX1, TT, TZ1 - TW + 0.002))):
    soft(f"DormTub{nm}", lo, hi, "hinoki", r=0.01, tile=0.6)
for nm, lo, hi in (("Front", (TX0 - RO, TT, TZ1 - TW - 0.004), (TX1 + RO, TT + RT, TZ1 + RO)),
                   ("Back", (TX0 - RO, TT, TZ0 - RO), (TX1 + RO, TT + RT, TZ0 + TW + 0.004)),
                   ("Left", (TX0 - RO, TT, TZ0 + TW + 0.004), (TX0 + TW + 0.004, TT + RT, TZ1 - TW - 0.004)),
                   ("Right", (TX1 - TW - 0.004, TT, TZ0 + TW + 0.004), (TX1 + RO, TT + RT, TZ1 - TW - 0.004))):
    block(f"DormTubRim{nm}", lo, hi, "hinoki", 0.6)
block("DormBathWater", (TX0 + TW + 0.002, TT - 0.13, TZ0 + TW + 0.002), (TX1 - TW - 0.002, TT - 0.128, TZ1 - TW - 0.002), "water", 1.0)
for k, (z1, y0) in enumerate(((TZ1 + RO, TT + RT), (TZ1 + RO - 0.3, TT + RT), (TZ1 + RO - 0.29, TT + RT + 0.022))):
    block(f"DormTubLid{k}", (TX0 - RO, y0, z1 - 0.3), (TX1 + RO, y0 + 0.022, z1), "hinoki", 0.6, group="DormTubLid" if k else None)

# (the washing place at the bath's right: slatted hinoki boards on two runners; the tap low on the back wall to sit at, its two knobs (the
# left's red dot hot), its spout; the shower's rail at its left, the shower on it, its hose; the mirror over the tap; a rack at its right
# with the three bottles; the stool facing the tap, the bucket by it)
WX0, WX1 = TX1 + RO + 0.022, BX1 - 0.02
for k, x0 in enumerate((WX0 + 0.06, WX1 - 0.1)):
    block(f"DormSunokoRun{k}", (x0, BW, BZ0 + 0.05), (x0 + 0.04, BW + 0.02, PZ0 - 0.05), "hinoki", 0.6)
SY = BW + 0.035
for k in range(9):
    z0 = BZ0 + 0.06 + k * 0.095
    block(f"DormSunoko{k}", (WX0, BW + 0.02, z0), (WX1, SY, z0 + 0.065), "hinoki", 0.6)
TAPX, WZ = (WX0 + WX1) / 2 + 0.03, BZ0 + 0.002
# (the tap, the shower, the mirror and the bottles' rack on the bath's back wall: away with it (item 1640))
block("DormTapBar", (TAPX - 0.13, BW + 0.53, WZ), (TAPX + 0.13, BW + 0.57, WZ + 0.04), "chrome", 0.2, group=BACK_CUT)
for k, dx in enumerate((-0.15, 0.15)):
    soft(f"DormTapKnob{k}", (TAPX + dx - 0.03, BW + 0.515, WZ + 0.004), (TAPX + dx + 0.03, BW + 0.585, WZ + 0.05), "chrome", r=0.012, tile=0.2, group=BACK_CUT)
block("DormTapHot", (TAPX - 0.158, BW + 0.543, WZ + 0.05), (TAPX - 0.142, BW + 0.557, WZ + 0.053), "flask", 0.2, group=BACK_CUT)
block("DormTapSpout", (TAPX - 0.015, BW + 0.535, WZ + 0.04), (TAPX + 0.015, BW + 0.553, WZ + 0.15), "chrome", 0.2, group=BACK_CUT)
block("DormTapSpoutTip", (TAPX - 0.015, BW + 0.51, WZ + 0.13), (TAPX + 0.015, BW + 0.535, WZ + 0.15), "chrome", 0.2, group=BACK_CUT)
SRX = TAPX - 0.26
block("DormShowerRail", (SRX - 0.01, BW + 0.7, WZ), (SRX + 0.01, BW + 1.4, WZ + 0.02), "chrome", 0.2, group=BACK_CUT)
soft("DormShowerHead", (SRX - 0.04, BW + 1.12, WZ + 0.02), (SRX + 0.04, BW + 1.32, WZ + 0.07), "chrome", r=0.015, tile=0.2, group=BACK_CUT)
block("DormShowerHoseA", (TAPX - 0.096, BW + 0.3, WZ + 0.01), (TAPX - 0.08, BW + 0.53, WZ + 0.026), "chrome", 0.2, group=BACK_CUT)
block("DormShowerHoseB", (SRX + 0.014, BW + 0.3, WZ + 0.01), (TAPX - 0.08, BW + 0.316, WZ + 0.026), "chrome", 0.2, group=BACK_CUT)
block("DormShowerHoseC", (SRX + 0.014, BW + 0.316, WZ + 0.01), (SRX + 0.03, BW + 1.12, WZ + 0.026), "chrome", 0.2, group=BACK_CUT)
block("DormBathMirror", (TAPX - 0.14, BW + 0.68, WZ), (TAPX + 0.14, BW + 1.1, WZ + 0.004), "mirror", 0.6, group=BACK_CUT)
RKX0, RKX1, RKY = TAPX + 0.15, BX1 - 0.006, BW + 0.8
block("DormBathRack", (RKX0, RKY, WZ), (RKX1, RKY + 0.012, WZ + 0.09), "chrome", 0.2, group=BACK_CUT)
for k, mat in enumerate(("bottle_w", "bottle_g", "bottle_b")):
    bx_, bz_ = RKX0 + 0.024 + k * 0.047, WZ + 0.045
    lathe(f"DormBathBottle{k}", bx_, RKY + 0.012, bz_, [(0.021, 0.0), (0.022, 0.15), (0.012, 0.17), (0.009, 0.18)], mat, 8, group=BACK_CUT)
    block(f"DormBathPump{k}", (bx_ - 0.005, RKY + 0.192, bz_ - 0.005), (bx_ + 0.005, RKY + 0.212, bz_ + 0.005), "bottle_w", 0.2, group=BACK_CUT)
    block(f"DormBathPumpN{k}", (bx_ - 0.005, RKY + 0.204, bz_), (bx_ + 0.005, RKY + 0.212, bz_ + 0.03), "bottle_w", 0.2, group=BACK_CUT)
STX, STZ = TAPX, BZ0 + 0.42
for k, x0 in enumerate((STX - 0.12, STX + 0.095)):
    block(f"DormStoolLeg{k}", (x0, SY, STZ - 0.09), (x0 + 0.025, SY + 0.2, STZ + 0.09), "hinoki", 0.6)
soft("DormStoolSeat", (STX - 0.125, SY + 0.2, STZ - 0.1), (STX + 0.125, SY + 0.232, STZ + 0.1), "hinoki", r=0.008, tile=0.6, segs=1)
lathe("DormBucket", WX1 - 0.13, SY, STZ + 0.3, [(0.095, 0.0), (0.1, 0.008), (0.1065, 0.058), (0.1085, 0.06), (0.11, 0.08), (0.1088, 0.082),
                                                (0.112, 0.105), (0.103, 0.105), (0.09, 0.014), (0.03, 0.012)], "hinoki", 10,
      bands=["hinoki", "hinoki", "copper", "copper", "copper", "hinoki", "hinoki", "hinoki", "hinoki"])

# (the toilet at the changing room's left end, its cistern against the left wall, facing in toward the way in: the cistern with the basin on
# its lid and the basin's tap (the water that fills it running over your hands first); its bowl, a long round; its seat and its lid shut;
# the warm-water seat's works at its back, its buttons on an arm at its right (toward the room's wall))
WCZ = (PZ1 + BZ1) / 2 - 0.03
soft("DormWcTank", (BX0, BF + 0.36, WCZ - 0.2), (BX0 + 0.2, BF + 0.8, WCZ + 0.2), "frp", r=0.02, tile=0.6)
lathe("DormWcHand", BX0 + 0.1, BF + 0.8, WCZ, [(0.07, 0.0), (0.088, 0.015), (0.097, 0.045), (0.087, 0.045), (0.06, 0.022), (0.02, 0.018)],
      "frp", 12, sz=1.75)
lathe("DormWcTap", BX0 + 0.022, BF + 0.8, WCZ, [(0.01, 0.0), (0.009, 0.09), (0.012, 0.1)], "chrome", 8)
block("DormWcTapSpout", (BX0 + 0.02, BF + 0.885, WCZ - 0.009), (BX0 + 0.075, BF + 0.9, WCZ + 0.009), "chrome", 0.2)
lathe("DormWcBowl", BX0 + 0.43, BF, WCZ, [(0.12, 0.0), (0.105, 0.16), (0.15, 0.33), (0.165, 0.37)], "frp", 16, sx=1.3)
soft("DormWcBody", (BX0 + 0.2, BF + 0.37, WCZ - 0.17), (BX0 + 0.33, BF + 0.47, WCZ + 0.17), "frp", r=0.02, tile=0.6)
soft("DormWcSeat", (BX0 + 0.33, BF + 0.37, WCZ - 0.18), (BX0 + 0.66, BF + 0.395, WCZ + 0.18), "frp", r=0.012, tile=0.6, segs=1)
soft("DormWcLid", (BX0 + 0.335, BF + 0.395, WCZ - 0.172), (BX0 + 0.655, BF + 0.42, WCZ + 0.172), "frp", r=0.02, tile=0.6)
block("DormWcPanel", (BX0 + 0.36, BF + 0.39, WCZ + 0.18), (BX0 + 0.56, BF + 0.43, WCZ + 0.235), "frp", 0.6)
for k, (dx, mat) in enumerate(((0.39, "flask"), (0.44, "bathmat"), (0.49, "bathmat"))):
    block(f"DormWcButton{k}", (BX0 + dx, BF + 0.43, WCZ + 0.195), (BX0 + dx + 0.025, BF + 0.436, WCZ + 0.22), mat, 0.2)
# (the paper on the room's wall at its right, under its chrome cover (away with the wall, item 1640); the slippers just in from the way in,
# toes to it, as they're left)
PX_ = BX0 + 0.5
block("DormWcPaperCover", (PX_ - 0.07, BF + 0.7, BZ1 - 0.13), (PX_ + 0.07, BF + 0.71, BZ1), "chrome", 0.2, group=BACK_CUT)
block("DormWcPaperLip", (PX_ - 0.07, BF + 0.665, BZ1 - 0.13), (PX_ + 0.07, BF + 0.7, BZ1 - 0.12), "chrome", 0.2, group=BACK_CUT)
for k, dx in enumerate((-0.065, 0.058)):
    block(f"DormWcPaperArm{k}", (PX_ + dx, BF + 0.625, BZ1 - 0.075), (PX_ + dx + 0.007, BF + 0.665, BZ1), "chrome", 0.2, group=BACK_CUT)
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
soft("DormWashCabinet", (BX1 - WD_, BF, WZ0_), (BX1 - 0.002, BF + 0.78, WZ1_), "frp", r=0.012, tile=0.6, segs=1)
block("DormWashSeam", (BX1 - WD_ - 0.003, BF + 0.06, (WZ0_ + WZ1_) / 2 - 0.002), (BX1 - WD_, BF + 0.7, (WZ0_ + WZ1_) / 2 + 0.002), "dark", 0.2)
for k, dz in enumerate((-0.03, 0.022)):
    block(f"DormWashPull{k}", (BX1 - WD_ - 0.01, BF + 0.6, (WZ0_ + WZ1_) / 2 + dz), (BX1 - WD_, BF + 0.68, (WZ0_ + WZ1_) / 2 + dz + 0.008), "chrome", 0.2)
LX, LZ = BX1 - 0.112, (WZ0_ + WZ1_) / 2
lathe("DormWashBowl", LX, BF + 0.78, LZ, [(0.05, 0.0), (0.1, 0.022), (0.125, 0.075), (0.116, 0.08), (0.085, 0.04), (0.035, 0.031)], "frp", 12,
      sx=0.6)
lathe("DormWashTap", BX1 - 0.02, BF + 0.78, LZ, [(0.016, 0.0), (0.013, 0.14), (0.016, 0.15)], "chrome", 8)
block("DormWashSpout", (LX + 0.01, BF + 0.905, LZ - 0.01), (BX1 - 0.02, BF + 0.925, LZ + 0.01), "chrome", 0.2)
block("DormWashLever", (BX1 - 0.04, BF + 0.93, LZ - 0.01), (BX1 - 0.01, BF + 0.945, LZ + 0.01), "chrome", 0.2)
block("DormWashMirrorCab", (BX1 - 0.12, BF + 1.05, WZ0_), (BX1, BF + 1.72, WZ1_), "frp", 0.6, group=BATH_CUT)
block("DormWashMirror", (BX1 - 0.124, BF + 1.1, WZ0_ + 0.03), (BX1 - 0.12, BF + 1.67, WZ1_ - 0.03), "mirror", 0.6, group=BATH_CUT)
# (a hand towel on its ring by the bath's doorway, on the wall across at its right (away with it); the bath mat before the doorway)
block("DormBathTowelBar", (DX1 + 0.05, BF + 1.15, PZ1), (BX1 - 0.02, BF + 1.17, PZ1 + 0.045), "chrome", 0.2, group=BATH_CUT)
soft("DormBathTowel", (DX1 + 0.055, BF + 0.8, PZ1 + 0.012), (BX1 - 0.025, BF + 1.18, PZ1 + 0.05), "towel", r=0.012, tile=0.6, group=BATH_CUT)
soft("DormBathMat", (DX0 + 0.03, BF, PZ1 + 0.03), (DX1 - 0.03, BF + 0.012, PZ1 + 0.35), "bathmat", r=0.006, tile=0.6)

# ---------------------------------------------------------------------------------------------------- its door, sliding into the wall
# (item 519, the owner's 「衛浴的門要正式點，日式拉門 有設計感」: it was a frosted pane in a plain dark slab over a board, the work clothes
# hung over it. Now a proper Japanese sliding door, as a house's changing room's is: a dark lacquered frame (its stiles 4.5 cm, its top rail
# 5, its foot 9, a mid rail over the panel), a hinoki board panel under it in three boards, and over it frosted glass behind a lattice of
# light hinoki, set back in the frame: its uprights in pairs (吹寄せ), crossed by two rails; a rounded iron pull either face on its leading
# stile. 3.4 cm thick in the wall's middle, sliding left into the wall's pocket: a piece of its own, the game slides it. The work clothes off
# it (they hid it), on their hook on the wall beside it)
DZ = Z0 - WALL / 2
DOOR = "DormBathDoor"
FT = 0.017                                      # (the frame's half thickness)
DX0_, DX1_, DY0, DY1 = BD0 - 0.002, BD1 + 0.002, BF, BDH - 0.004
ST, TRL, FRL, MRL = 0.045, 0.05, 0.09, 0.035    # (its stiles' width, its top, foot and mid rails' heights)
PY = DY0 + 0.5                                  # (the panel's top, the mid rail over it)
GX0, GX1, GY0, GY1 = DX0_ + ST, DX1_ - ST, PY + MRL, DY1 - TRL   # (the glass's opening)
for nm, lo, hi in (("L", (DX0_, DY0, DZ - FT), (DX0_ + ST, DY1, DZ + FT)), ("R", (DX1_ - ST, DY0, DZ - FT), (DX1_, DY1, DZ + FT)),
                   ("T", (GX0, GY1, DZ - FT), (GX1, DY1, DZ + FT)), ("B", (GX0, DY0, DZ - FT), (GX1, DY0 + FRL, DZ + FT)),
                   ("M", (GX0, PY, DZ - FT), (GX1, GY0, DZ + FT))):
    block(f"DormBathDoor{nm}", lo, hi, "lacquer", 0.5, group=DOOR)
# (the panel: a hinoki board 6 mm back from the frame's faces either side, two thin dark battens over its joints)
block("DormBathDoorPanel", (GX0, DY0 + FRL, DZ - 0.011), (GX1, PY, DZ + 0.011), "hinoki", 0.6, group=DOOR)
for k in (1, 2):
    bx = GX0 + (GX1 - GX0) * k / 3
    block(f"DormBathDoorBatten{k}", (bx - 0.006, DY0 + FRL, DZ - 0.014), (bx + 0.006, PY, DZ + 0.014), "lacquer", 0.3, group=DOOR)
# (the glass, thin in the middle; the lattice before it either side, 6 mm back from the frame's faces: its uprights in three pairs, each
# two 1.2 cm bars 1.2 cm apart, and two rails across them a millimetre behind their faces (no face shared where they cross))
block("DormBathDoorPane", (GX0, GY0, DZ - 0.003), (GX1, GY1, DZ + 0.003), "frost", 0.6, group=DOOR)
for k in (1, 2, 3):
    cx = GX0 + (GX1 - GX0) * k / 4
    for sd in (-1, 1):
        bx = cx + sd * 0.012
        block(f"DormBathDoorBar{k}{'ab'[sd > 0]}", (bx - 0.006, GY0, DZ - 0.011), (bx + 0.006, GY1, DZ + 0.011), "hinoki", 0.3, group=DOOR)
# (a band of three close thin rails low over the mid rail (横繁), one across over the middle: the lattice's rhythm, dense under, open over)
for k, (f, hw) in enumerate(((0.05, 0.004), (0.085, 0.004), (0.12, 0.004), (0.56, 0.006))):
    by = GY0 + (GY1 - GY0) * f
    block(f"DormBathDoorRail{k}", (GX0, by - hw, DZ - 0.010), (GX1, by + hw, DZ + 0.010), "hinoki", 0.3, group=DOOR)
# (its pull: a rounded bright plate on the leading stile, either face, its dark hollow in it, at a hand's height (iron, dark on the dark
# frame, it wasn't seen))
PX, PYU = DX1_ - ST / 2, BF + 0.88
for sd in (-1, 1):
    zf = DZ + sd * FT
    soft(f"DormBathDoorPull{'ab'[sd > 0]}", (PX - 0.016, PYU, min(zf, zf + sd * 0.003)), (PX + 0.016, PYU + 0.06, max(zf, zf + sd * 0.003)), "chrome", r=0.008, tile=0.2, group=DOOR)
    block(f"DormBathDoorHollow{'ab'[sd > 0]}", (PX - 0.009, PYU + 0.012, min(zf, zf + sd * 0.0042)), (PX + 0.009, PYU + 0.048, max(zf, zf + sd * 0.0042)), "dark", 0.2, group=DOOR)
# (the work clothes: on one hook on the wall left of the door, between the calendar and the doorway's jamb (1 cm clear of each), the
# apron over the happi coat; the room's own, not the door's)
HX = (0.66 + BD0 - 0.04) / 2
block("DormHook0", (HX - 0.012, 1.7, Z0), (HX + 0.012, 1.73, Z0 + 0.03), "iron", 0.2, group=BACK_CUT)
soft("DormCloth0", (HX - 0.14, 1.7 - 0.72, Z0 + 0.004), (HX + 0.14, 1.7, Z0 + 0.028), "happi", r=0.012, tile=0.6, group=BACK_CUT)
soft("DormCloth1", (HX - 0.13, 1.7 - 0.6, Z0 + 0.03), (HX + 0.13, 1.69, Z0 + 0.052), "apron", r=0.012, tile=0.6, group=BACK_CUT)

# ---------------------------------------------------------------------------------------------------- the balcony (item 2015)
# (out past the right wall, as an old town house's drying deck is: boards along it, a rail of bars, four posts and a frame over them; two bamboo poles across its ends' arms for the washing, a few
# pegs left on the outer; a pair of slippers by the door, a pot plant, the cooler's box in its corner. The washing itself is dormlife.py's (DryShirt, DryTowel): the game hangs it)
QX0, QX1, QZ = X1 + WALL, 3.05, 1.35
LINE_X, LINE_Y = 2.70, 0.80
for k, z in enumerate((-1.2, -0.4, 0.4, 1.2)):
    block(f"DormDeckJoist{k}", (QX0 + 0.004, -0.09, z - 0.03), (QX1 - 0.03, 0.03, z + 0.03), "lacquer", 0.5)
DECK = 7
for k in range(DECK):
    a = QX0 + 0.034 + (QX1 - 0.03 - QX0 - 0.034) * k / DECK
    b = QX0 + 0.034 + (QX1 - 0.03 - QX0 - 0.034) * (k + 1) / DECK - 0.009
    block(f"DormDeck{k}", (a, 0.03, -QZ + 0.03), (b, FLOOR, QZ - 0.03), "boards", 0.9)
for nm, lo, hi in (("O", (QX1 - 0.03, -0.1, -QZ), (QX1, FLOOR + 0.004, QZ)), ("F", (QX0 + 0.004, -0.1, QZ - 0.03), (QX1 - 0.03, FLOOR + 0.004, QZ)), ("B", (QX0 + 0.004, -0.1, -QZ), (QX1 - 0.03, FLOOR + 0.004, -QZ + 0.03))):
    block(f"DormDeckEdge{nm}", lo, hi, "wood", 0.6)
PW = 0.045
for i, x in enumerate((QX0 + 0.006, QX1 - PW)):
    for j, z in enumerate((-QZ + 0.002, QZ - PW - 0.002)):
        block(f"DormDeckPost{i}{j}", (x, FLOOR + 0.004, z), (x + PW, 1.4, z + PW), "wood", 0.5)
IX0, IX1, IZ = QX0 + 0.006 + PW, QX1 - PW, QZ - PW - 0.002
block("DormDeckBeamO", (QX1 - PW + 0.004, 1.352, -IZ), (QX1 - 0.004, 1.396, IZ), "wood", 0.5)
for nm, z in (("F", IZ + 0.004), ("B", -QZ + 0.006)):
    block(f"DormDeckBeam{nm}", (IX0, 1.352, z), (IX1, 1.396, z + PW - 0.008), "wood", 0.5)
    # (the arm the poles lie across)
    block(f"DormDeckArm{nm}", (IX0, LINE_Y - 0.05, z + 0.006), (IX1, LINE_Y - 0.013, z + PW - 0.014), "wood", 0.5)
RY0, RY1 = 0.115, 0.505
for nm, y0, y1, w in (("Top", RY1, RY1 + 0.03, 0.006), ("Low", RY0 - 0.026, RY0, 0.012)):
    block(f"DormDeckRail{nm}O", (QX1 - PW + w, y0, -IZ), (QX1 - w, y1, IZ), "wood", 0.5)
    for e, z in (("F", IZ), ("B", -QZ + 0.002)):
        block(f"DormDeckRail{nm}{e}", (IX0, y0, z + w), (IX1, y1, z + PW - w), "wood", 0.5)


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
    me = bpy.data.meshes.new(f"DormDeckBars{tag}")
    # (each bar's sides outward)
    for f in list(bm.faces):
        m = sum((v.co for v in f.verts), Vector()) / 4
        near = min(pts, key=lambda q: (P(q[0], 0, q[1]).xy - m.xy).length)
        if f.normal.dot(m - Vector((*P(near[0], 0, near[1]).xy, m.z))) < 0:
            f.normal_flip()
    bm.to_mesh(me)
    bm.free()
    return _finish(bpy.data.objects.new(f"DormDeckBars{tag}", me), "wood", 0.5, None)


NO, NE_ = 20, 8
bars("O", [(QX1 - PW / 2, -IZ + 2 * IZ * (k + 0.5) / NO) for k in range(NO)])
for e, z in (("F", IZ + PW / 2), ("B", -QZ + 0.002 + PW / 2)):
    bars(e, [(IX0 + (IX1 - IX0) * (k + 0.5) / NE_, z) for k in range(NE_)])
for k, x in enumerate((LINE_X, LINE_X + 0.2)):
    tube(f"DormDeckPole{k}", x, LINE_Y, -QZ - 0.03, QZ + 0.03, 0.013, "hinoki", 8)
for k, (z, mat) in enumerate(((-0.92, "bathmat"), (-0.86, "flask"), (-0.62, "frp"), (0.3, "flask"), (0.37, "bathmat"), (0.9, "wcslipper"))):
    block(f"DormPeg{k}", (LINE_X + 0.2 - 0.019, LINE_Y - 0.034, z - 0.006), (LINE_X + 0.2 + 0.019, LINE_Y + 0.02, z + 0.006), mat, 0.2)
for sd in (-1, 1):
    soft(f"DormDeckSlipper{sd}", (QX0 + 0.1, FLOOR, -0.8 + sd * 0.05 - 0.037), (QX0 + 0.3, FLOOR + 0.024, -0.8 + sd * 0.05 + 0.037), "wcslipper", r=0.012, segs=1)
lathe("DormDeckPot", 2.86, FLOOR, 1.14, [(0.05, 0.0), (0.07, 0.085), (0.076, 0.085), (0.076, 0.105), (0.062, 0.105)], "flask", 12)
lathe("DormDeckBush", 2.86, FLOOR + 0.1, 1.14, [(0.02, 0.0), (0.085, 0.03), (0.1, 0.085), (0.07, 0.14), (0.024, 0.16)], "wcslipper", 10)
soft("DormCooler", (2.63, FLOOR + 0.03, -1.29), (2.98, FLOOR + 0.34, -1.11), "frp", r=0.014, tile=0.6, segs=1)
for k, x in enumerate((2.68, 2.9)):
    block(f"DormCoolerFoot{k}", (x, FLOOR, -1.28), (x + 0.03, FLOOR + 0.03, -1.12), "dark", 0.3)
tube("DormCoolerFan", 2.765, FLOOR + 0.185, -1.112, -1.104, 0.115, "dark", 16)
for k in range(3):
    block(f"DormCoolerGrille{k}", (2.665, FLOOR + 0.128 + 0.05 * k, -1.106), (2.865, FLOOR + 0.138 + 0.05 * k, -1.1), "frp", 0.3)

# ---------------------------------------------------------------------------------------------------- joined, named, marked
def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    return o


room_parts = [o for o in parts if o is not lamp_o]
room = join(room_parts, "Dorm")
lamp_o.name = "DormLamp"
pieces = {name: join(objs, name) for name, objs in groups.items()}
root = bpy.data.objects.new("DormRoot", None)
bpy.context.collection.objects.link(root)
for o in [room, lamp_o, *pieces.values()]:
    o.parent = root
marks = []


def mark(name, x, y, z, yaw=0.0):
    e = bpy.data.objects.new(name, None)
    e.location = P(x, y, z)
    e.rotation_euler = (0, 0, yaw)
    marks.append(e)


mark("DormLook", TCX + 0.4, 0.6, TCZ)
for k, (sx, sz, _) in enumerate(SEATS):
    mark(f"DormSeat{k}", sx, FLOOR + 0.07, sz)
for k, (bx, _) in enumerate(BEDS):
    mark(f"DormBed{k}", bx, FLOOR + 0.07, Z0 + 0.8)
mark("DormStairTop", (SX0 + SX1) / 2, FLOOR, SZ0 - 0.25)
mark("DormStairFoot", (SX0 + SX1) / 2, FLOOR - RISE * 6, SZ0 + GO * 6)
# (where the wastebasket stands (item 1163): its foot's middle on the mats, 20 cm in from their right edge and their front)
mark("DormBinSpot", *BIN_AT)
# (the back wall's inner face (item 1640): the view out past it, the game takes the back wall and the bathroom's walls (DormBackCut) away)
mark("DormBackFace", 0.0, 0.0, Z0)
for e in marks:
    bpy.context.collection.objects.link(e)
    e.parent = root
everything = [room, lamp_o, *pieces.values()]
print("DORM_TRIS", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in everything})
export_dish(root, everything + [root] + marks, os.path.join(PROJECT, "public", "models", "dorm.glb"), os.path.join(PROJECT, "blender", "dorm.blend"), PREVIEW)
print("DORM_DONE")
