"""The small things on the till's counter: the pen cup (pens, markers, a highlighter, a pencil, scissors and a ruler in a glazed cup), the
receipt printer (a thermal one: its cover, the cutter and the slip coming out, its lights and buttons), the card reader (a payment terminal on
its cradle: the screen, the keys, the card slot and the contactless mark), the service bell (a chrome dome on its base), and the wooden desk
mat the reader, the printer, the pens and the tablet stand on. Each device's lead drops into a small hole in the mat right behind it.

Run:
    blender -b --factory-startup --python blender/tilldesk.py -- <project path> [preview.png]
Writes public/models/tillDesk.glb and blender/tilldesk.blend.

Frame: the till's own (+y up, the cashier at +z); each piece built round its own origin (the middle of its foot), as its group in the game
stands it. Node names the game looks for: TillPens, TillPrinter, TillCardReader, TillBell, TillMat, TillScanner, and in TillMat's drawers
DeskMatLock0/1 (their locks, the plug in each, DeskMatPlug0/1, turned in the game) and DeskCash0 (the notes in the left one).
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

seed(13)
bpy.ops.wm.read_factory_settings(use_empty=True)


def P(x, y, z):
    return (x, -z, y)


def S(w, h, d):
    return (w, d, h)


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


BOLD = bpy.data.fonts.load("C:/Windows/Fonts/arialbd.ttf") if os.path.exists("C:/Windows/Fonts/arialbd.ttf") else None
JA = bpy.data.fonts.load("C:/Windows/Fonts/YuGothB.ttc") if os.path.exists("C:/Windows/Fonts/YuGothB.ttc") else BOLD
HAN_ = bpy.data.fonts.load("C:/Windows/Fonts/msjhbd.ttc") if os.path.exists("C:/Windows/Fonts/msjhbd.ttc") else JA

N = 256
u, v = grid01(N)
# (hinoki: pale, a fine straight grain along the board)
grain = fbm(N, 2, 40, 4)
hinoki = mix((0.86, 0.74, 0.55), (0.78, 0.63, 0.43), smooth(0.4, 0.75, grain))
hinoki_tex = image("hinoki", hinoki)
# (the cup's glaze: a deep blue, speckled with iron, paler where it ran thin)
speck = (rng.random((N, N)) > 0.985).astype(np.float32)
glaze = mix(mix((0.13, 0.2, 0.33), (0.2, 0.3, 0.46), fbm(N, 6, 12, 4)), (0.55, 0.47, 0.36), speck * 0.8)
glaze_tex = image("glaze", glaze)
# (the grain of the stand's hinoki: straight, fine, a warm pale gold)
grain2 = fbm(N, 3, 60, 5)
hinoki = mix((0.93, 0.8, 0.6), (0.82, 0.66, 0.45), smooth(0.35, 0.8, grain2))
hinoki_tex = image("hinoki2", hinoki)
# (the cat's stone: a grey river stone, mottled, a few pale flecks)
stone = mix(mix((0.22, 0.22, 0.21), (0.36, 0.35, 0.33), fbm(N, 5, 5, 5)), (0.7, 0.68, 0.64), (rng.random((N, N)) > 0.97).astype(np.float32) * 0.6)
stone_tex = image("catstone", stone)
# (the stand's walnut, flat-sawn: its growth rings cut through at a slant come out as nested arches and long ellipses, wavering, the latewood
# a fine darker line, the pores flecked along the grain)
def flatsawn(n, light, dark, line, rings=11.0, seed_u=0.5):
    uu, vv = grid01(n)
    wob = fbm(n, 3, 3, 4) - 0.5
    d = np.sqrt(((uu - seed_u) * 3.2 + wob * 0.5) ** 2 + ((vv + 0.35) * 0.9 + wob * 0.25) ** 2)
    ring = (d * rings + fbm(n, 2, 6, 3) * 0.8) % 1.0
    late = smooth(0.72, 0.9, ring) * (1 - smooth(0.9, 1.0, ring))
    body = mix(mix(light, dark, smooth(0.15, 0.85, ring) * 0.55), line, late * 0.75)
    return mix(body, line, (fbm(n, 70, 4, 3) > 0.62).astype(np.float32) * 0.18)


def walnut_board(n):
    """walnut as it's usually seen on furniture: mostly straight, fine grain running along the board (along u: the stand's width), gently
    wavering, a soft cathedral of growth rings rising through part of it, darker streaks of heartwood, open pores flecked along the grain;
    a warm brown, not near black"""
    uu, vv = grid01(n)
    warp = (fbm(n, 4, 1, 4) - 0.5) * 0.06 + (fbm(n, 1, 2, 3) - 0.5) * 0.04
    # (the fine grain: lines of uneven spacing and strength, some fading out and coming back, not a regular stripe)
    phase = (vv + warp) * 64 + fbm(n, 6, 1, 3) * 2.2 + fbm(n, 2, 1, 2) * 3
    fine = (np.sin(phase * math.pi * 2) * 0.5 + 0.5) * (0.4 + 0.6 * fbm(n, 9, 2, 3))
    fine = smooth(0.45, 0.9, fine)
    # (the cathedral: wide arches along the board, only through the middle of it, faint)
    d = np.sqrt(((vv - 0.5) * 2.6 + warp) ** 2 + ((uu + 0.6) * 0.55) ** 2)
    arch = smooth(0.75, 0.95, (d * 7 + fbm(n, 5, 2, 3) * 0.6) % 1.0) * np.exp(-((vv - 0.5) / 0.22) ** 2)
    streak = smooth(0.45, 0.85, fbm(n, 1, 5, 4))
    # (a lighter, warm walnut: honey-brown sapwood tones through the darker heart, the grain a soft shade darker, not a heavy line)
    col = mix((0.6, 0.42, 0.27), (0.48, 0.32, 0.2), streak * 0.85)
    col = mix(col, (0.36, 0.23, 0.14), fine * 0.18 + arch * 0.14)
    pores = (fbm(n, 5, 120, 2) > 0.68).astype(np.float32)
    return mix(col, (0.28, 0.18, 0.11), pores * 0.18)


walnut_tex = image("walnut", walnut_board(512))
# (the change tray's floor: a black resin, a faint sheen in its texture)
resin_tex = image("resin", mix((0.17, 0.17, 0.18), (0.21, 0.21, 0.22), fbm(N, 20, 20, 3)))


# (a pachira leaflet, along u: dark glossy green, paler toward its edge and tip, a pale midrib and fine veins running out from it)
_ac = np.abs(v - 0.5) * 2
_leaf = mix((0.06, 0.36, 0.04), (0.14, 0.52, 0.08), smooth(0.3, 1.0, _ac) * 0.6 + u * 0.3 + fbm(N, 8, 8, 3) * 0.2)
_rib = smooth(0.06, 0.0, _ac)
_veins = smooth(0.84, 1.0, np.cos((u * 14 - _ac * 3.2) * np.pi) * 0.5 + 0.5) * (1 - _rib) * (_ac < 0.85)
_leaf = mix(_leaf, (0.42, 0.68, 0.22), np.maximum(_rib * 0.9, _veins * 0.35))
# (its outline the picture's alpha, the leaflet a flat card (item 99, the owner's, 2026-11-14: 'the leaves one piece each'): the long pointed
# oval its mesh had, as wide across v as the profile says at u, a darker edge a few texels in where the ink line went round it before)
_prof = np.sin(np.pi * np.clip(u, 0, 1) ** 0.8) * (1 - 0.15 * u)
_prof = _prof / _prof.max() * 0.96
_in = _prof - _ac
_leaf = mix(_leaf, (0.03, 0.17, 0.03), smooth(0.07, 0.0, _in) * 0.85)
leaf_tex = image("pachiraLeaf", _leaf, alpha=smooth(-0.01, 0.015, _in))
# (the bark: grey-green, fine streaks up it, a few darker rings where leaves once were)
_bk = mix((0.42, 0.42, 0.3), (0.56, 0.55, 0.4), fbm(N, 60, 4, 3))
_bk = _bk * (1 - 0.25 * smooth(0.82, 0.95, np.sin(v * np.pi * 2 * 9 + fbm(N, 4, 4, 2) * 3) * 0.5 + 0.5))[..., None]
bark_tex = image("pachiraBark", _bk)
# (the ingot's red cloth: a crimson silk with a small gold 七宝 (linked rings) woven in)
_gx, _gy = (u * 14) % 1, (v * 14) % 1
_ring = np.minimum.reduce([np.abs(np.hypot(_gx - cx, _gy - cy) - 0.5) for cx, cy in ((0, 0), (1, 0), (0, 1), (1, 1), (0.5, 0.5))])
_br = mix((0.55, 0.05, 0.05), (0.66, 0.09, 0.07), fbm(N, 30, 30, 2))
# (the weave: fine threads across, a sheen)
_br = _br * (0.9 + 0.1 * (np.sin(u * np.pi * 2 * 220) * 0.5 + 0.5))[..., None]
_br = mix(_br, (0.9, 0.68, 0.3), smooth(0.045, 0.018, _ring) * 0.9)
# (a little gold flower in each ring's eye, and a pale dot in each lozenge)
_eye = np.hypot(_gx - 0.5, _gy - 0.5)
_br = mix(_br, (0.96, 0.8, 0.45), smooth(0.07, 0.04, _eye))
_br = mix(_br, (0.95, 0.85, 0.7), smooth(0.03, 0.015, np.minimum.reduce([np.hypot(_gx - a, _gy - b) for a, b in ((0, 0.5), (0.5, 0), (1, 0.5), (0.5, 1))])) * 0.6)
brocade_tex = image("ingotBrocade", _br)


def mat(name, hexs, rough=0.5, metal=0.0, tex=None):
    return pbr(name, lin(hexs) if tex is None else (1, 1, 1), tex=tex, rough=rough, metal=metal)


M = {
    "cup": mat("PenCupGlaze", "#2c3e5c", 0.25), "cupBand": mat("PenCupBand", "#e8e2d4", 0.3), "cupIn": mat("PenCupInside", "#1a2333", 0.6),
    "cupGlaze": mat("PenCupGlaze", "#ffffff", 0.2, tex=glaze_tex), "cupRim": mat("PenCupRim", "#b9a585", 0.7), "scissor": mat("ScissorHandle", "#ef7a1e", 0.4),
    "gold": mat("BellGold", "#d4af37", 0.15, 1.0), "nickel": mat("BellNickel", "#cfd3d7", 0.25, 1.0), "bellWood": mat("BellWood", "#3a2416", 0.4),
    "ink": mat("DeskInk", "#16171a", 0.5), "white": mat("DeskWhite", "#f2f0ea", 0.5), "chrome": mat("DeskChrome", "#d9dde2", 0.15, 1.0),
    "steel": mat("DeskSteel", "#9aa0a8", 0.3, 0.9), "printer": mat("PrinterBody", "#eceae4", 0.45), "printerDark": mat("PrinterDark", "#3a3c40", 0.45),
    "slot": mat("DeskSlot", "#0b0c0e", 0.6), "paper": mat("ReceiptPaper", "#fbfaf6", 0.8), "green": mat("LedGreen", "#3ddc6a", 0.3),
    "amber": mat("LedAmber", "#ffb21e", 0.3), "red": mat("KeyRed", "#c8322a", 0.4), "yellow": mat("KeyYellow", "#e7bf2a", 0.4),
    "keyGreen": mat("KeyGreen", "#2f9a4c", 0.4), "reader": mat("ReaderBody", "#383b40", 0.4), "readerTrim": mat("ReaderTrim", "#3b3e45", 0.4),
    "key": mat("ReaderKey", "#d6d9de", 0.4), "screen": mat("ReaderScreen", "#123a5c", 0.15), "bellBase": mat("BellBase", "#ffffff", 0.45, tex=walnut_tex),
    "mat": mat("DeskMatWood", "#ffffff", 0.6, tex=hinoki_tex), "matEdge": mat("DeskMatEdge", "#b8915c", 0.6), "felt": mat("DeskMatFelt", "#3a3530", 0.9),
    "walnut": mat("StandWalnut", "#ffffff", 0.45, tex=walnut_tex), "walnutEnd": mat("StandWalnutEnd", "#2a1a10", 0.5),
    "brass": mat("StandBrass", "#c9a24a", 0.25, 1.0), "drawerIn": mat("StandDrawerInside", "#6a4a30", 0.7),
    "resin": mat("TrayResin", "#ffffff", 0.35, tex=resin_tex), "resinRib": mat("TrayRib", "#2c2c30", 0.5), "gilt": mat("TrayGilt", "#d4b25a", 0.3, 0.8),
    "rubber": mat("TrayFoot", "#202020", 0.9),
    "potGlaze": mat("TreePotGlaze", "#9c2a1e", 0.2), "potFoot": mat("TreePotFoot", "#5a3a28", 0.8), "soil": mat("TreeSoil", "#3a2a1c", 0.95),
    "pebble": mat("TreePebble", "#e8e2d4", 0.35), "pebble2": mat("TreePebble2", "#c9c3b6", 0.35), "pebble3": mat("TreePebble3", "#a8a296", 0.35), "bark": mat("TreeBark", "#8a7a52", 0.8, tex=bark_tex), "stem": mat("TreeStem", "#6f8a3a", 0.6),
    "leaf": pbr("TreeLeafCutout", tex=leaf_tex, rough=0.3, blend=True), "leaf2": pbr("TreeLeaf2Cutout", lin("#d8f0c8"), tex=leaf_tex, rough=0.3, blend=True), "ribbonRed": mat("TreeRibbon", "#c8221a", 0.5),
    "coinGold": mat("IngotGold", "#e0b24a", 0.15, 1.0), "lacquer": mat("IngotLacquer", "#141012", 0.2), "zabuton": mat("IngotZabuton", "#8a1410", 0.65, tex=brocade_tex),
    "lcd": mat("ReaderLcd", "#aab3a6", 0.3), "lcdInk": mat("ReaderLcdInk", "#1c2420", 0.5), "card": mat("ReaderCardFace", "#2f7fd0", 0.3),
    "cardBand": mat("ReaderCardBand", "#7fb6ea", 0.3), "keyRubber": mat("ReaderKeyRubber", "#3a3d42", 0.6),
    "hole": mat("DeskHole", "#060607", 0.6), "holeRing": mat("DeskHoleRing", "#3a3c40", 0.3, 0.8), "cable": mat("DeskCable", "#17171a", 0.4),
    "cableW": mat("DeskCableWhite", "#e9e9ec", 0.4),
    "stone": mat("CatStone", "#ffffff", 0.75, tex=stone_tex),
    "scanner": mat("ScannerBody", "#2e3136", 0.45), "scanGlass": mat("ScannerGlass", "#4a1216", 0.1),
}
PEN_COLORS = ["#1f3f9c", "#c22a24", "#16171a", "#2f8a4a", "#e05a9c", "#f0e14a", "#7a4ab0", "#ef8a2a", "#1f9cc8", "#16171a", "#d0d4da"]


def apply_mods(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def smooth_angle(o, deg=35):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))


def box(name, size, at, mat_, bev=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = active()
    o.scale = size
    apply_scale(o)
    finish(o, name, mat_, smooth_shade=False)
    if bev:
        # (a round edge in two steps, smoothed across (45 degrees a step): three made each little box 188 triangles, and a pole at each corner)
        bevel(o, bev, 2, angle=False)
        apply_mods(o)
        smooth_angle(o, 50)
    return o


def cyl(name, r, depth, at, mat_, rot=(0, 0, 0), verts=24, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=at, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=at, rotation=rot)
    o = finish(active(), name, mat_)
    smooth_angle(o, 40)
    return o


def text(name, body, size, mat_, at, rot, font=None, fit=None, res=3):
    bpy.ops.object.text_add(location=at, rotation=rot)
    t = active()
    t.data.body = body
    t.data.size = size
    t.data.align_x = "CENTER"
    t.data.align_y = "CENTER"
    t.data.extrude = 0.0
    # (flat lettering, coarse curves: its sides never showed, and the curves were most of the triangles; finer (`res`) for what's only drawn
    # into a picture)
    t.data.resolution_u = res
    if font:
        t.data.font = font
    bpy.ops.object.convert(target="MESH")
    t = active()
    if fit and t.dimensions.x > fit:
        t.scale.x = fit / t.dimensions.x
        apply_scale(t)
    return finish(t, name, mat_, smooth_shade=False)


def tube(name, pts, r, mat_, ring=None, steps=None):
    """a cable through the points (three frame). Its roundness and the steps along it go by how thick it is and how many points it's drawn
    through: a stem a millimetre thick is six-sided, a trunk eight, anything thicker ten; a path of many points (the cushion's cord, forty)
    needs few steps between them"""
    cd = bpy.data.curves.new(name, "CURVE")
    cd.dimensions = "3D"
    cd.bevel_depth = r
    cd.bevel_resolution = ring if ring is not None else 1 if r < 0.003 else 2 if r < 0.007 else 3
    cd.resolution_u = steps if steps is not None else max(2, min(10 if r >= 0.003 else 6, round(60 / len(pts))))
    sp = cd.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = Vector(P(*p))
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name, cd)
    bpy.context.collection.objects.link(o)
    cd.materials.append(mat_)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return active()


def hole(prefix, x, z):
    """a small cable hole let into the surface the device stands on, its ring flush, black inside"""
    # (sixteen round: a ring a centimetre and a half across)
    return [cyl(f"{prefix}HoleRing", 0.007, 0.0008, P(x, 0.0004, z), M["holeRing"], verts=16),
            cyl(f"{prefix}Hole", 0.0045, 0.0009, P(x, 0.00045, z), M["hole"], verts=16)]


def node(name, parts):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    # (only what isn't already inside another part: the terminal keeps its screen and keys)
    for o in parts:
        if o.parent is None:
            o.parent = e
    return e, parts


nodes = []
# (the printer's FEED and the 發 on the money tree's pot drawn into one picture on a quad each, not kept as letters of mesh (item 530, the
# owner's 「有能用貼圖取代的就盡量」): 82 and 137 triangles to two each)
DESK_PRINT = DecalAtlas("TillDeskPrint", ppm=6000, size=(512, 256))

# =====================================================================
# The pen cup: a glazed stoneware cup (a speckled glaze, a pale band, its rim left bare), the pens stood in it in order: a ring of
# ballpoints round the inside, sorted by colour and leaning evenly out, and in the middle the markers, a highlighter and the scissors upright
# =====================================================================
pc = []
CR, CH = 0.034, 0.09
FLOOR = 0.013
# (item 526, the owner's 「這箱面數也太高，可以用很簡單的做法，明明是很小的物件」: a 7 cm cup was 2,128 triangles (a 24-sided cup and three
# 24-sided rings for its rim, band and floor, ten 12-sided pens each with a 12-sided cap and a clip, three 14-sided markers in three pieces
# each, the scissors' 24-sided rings). Now the few sides a thing this small needs to read as round from a counter away: the cup 8, the
# pens and markers 4 (turned 45 degrees, a corner to each side), the scissors' rings 6, each a mesh of its own colours by its faces)


def lathe_cup():
    """the cup, turned as one wall: up from the foot in its glaze, the pale band round it, the glaze again, over the bare lip and down the
    dark inside to its floor; eight round, its foot and floor closed in ladders; its glaze's picture laid round it (u round, v up)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    n = 8
    # (radius, height, the material of the row from it to the next: 0 glaze, 1 band, 2 rim, 3 inside)
    prof = [(CR, 0.0, 0), (CR * 0.977, CH * 0.55, 1), (CR * 0.972, CH * 0.66, 0), (CR * 0.96, CH, 2), (CR * 0.96 - 0.0032, CH, 3),
            (CR - 0.0032, FLOOR - 0.001, None)]
    rings = [[bm.verts.new(P(r * math.cos(2 * math.pi * k / n + math.pi / n), z, r * math.sin(2 * math.pi * k / n + math.pi / n))) for k in range(n)]
             for r, z, _ in prof]
    for i in range(len(rings) - 1):
        for k in range(n):
            k2 = (k + 1) % n
            f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
            f.material_index = prof[i][2]
            for lp, (kk, ii) in zip(f.loops, ((k, i), (k + 1, i), (k + 1, i + 1), (k, i + 1))):
                lp[uvl].uv = (kk / n, min(1.0, prof[ii][1] / CH))
    for f in ladder_fill(bm, rings[0]):
        f.material_index = 0
    for f in ladder_fill(bm, rings[-1][::-1]):
        f.material_index = 3
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("PenCup")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("PenCup", me)
    bpy.context.collection.objects.link(o)
    for m in (M["cupGlaze"], M["cupBand"], M["cupRim"], M["cupIn"]):
        o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = False
    return o


def rod(name, base, up, length, r, rows, top, sides=4):
    """a rod (a pen, a marker) from `base` along `up`, `sides`-sided, a corner to each side: its rows (from, to: fractions of its length;
    material) and its top closed in `top`; its foot left open (it stands in the cup)"""
    bm = bmesh.new()
    base, up = Vector(base), Vector(up).normalized()
    a0 = Vector((1, 0, 0)) if abs(up.x) < 0.9 else Vector((0, 1, 0))
    s1 = up.cross(a0).normalized()
    s2 = up.cross(s1).normalized()
    cuts = sorted({f for f0, f1, _ in rows for f in (f0, f1)})
    ring_at = {}
    for c in cuts:
        ctr = base + up * (length * c)
        ring_at[c] = [bm.verts.new(ctr + (s1 * math.cos(2 * math.pi * k / sides + math.pi / sides) + s2 * math.sin(2 * math.pi * k / sides + math.pi / sides)) * r)
                      for k in range(sides)]
    mats = []
    for f0, f1, m in rows:
        if m not in mats:
            mats.append(m)
        lo, hi = ring_at[f0], ring_at[f1]
        for k in range(sides):
            k2 = (k + 1) % sides
            bm.faces.new((lo[k], lo[k2], hi[k2], hi[k])).material_index = mats.index(m)
    if top not in mats:
        mats.append(top)
    for f in ladder_fill(bm, ring_at[cuts[-1]]):
        f.material_index = mats.index(top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for m in mats:
        o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = False
    return o


def ring6(name, ctr, r_out, r_in, normal, mat_):
    """a flat six-sided ring (a scissors' handle), both its faces, standing across `normal`"""
    bm = bmesh.new()
    ctr, n_ = Vector(ctr), Vector(normal).normalized()
    a0 = Vector((0, 0, 1)) if abs(n_.z) < 0.9 else Vector((1, 0, 0))
    s1 = n_.cross(a0).normalized()
    s2 = n_.cross(s1).normalized()
    pts = lambda r: [ctr + (s1 * math.cos(2 * math.pi * k / 6) + s2 * math.sin(2 * math.pi * k / 6)) * r for k in range(6)]
    for off in (0.0012, -0.0012):
        o_ = [bm.verts.new(p + n_ * off) for p in pts(r_out)]
        i_ = [bm.verts.new(p + n_ * off) for p in pts(r_in)]
        for k in range(6):
            k2 = (k + 1) % 6
            f = bm.faces.new((o_[k], o_[k2], i_[k2], i_[k]))
            f.normal_update()
            if (f.normal.dot(n_) > 0) != (off > 0):
                f.normal_flip()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat_)
    for p in o.data.polygons:
        p.use_smooth = False
    return o


pc.append(lathe_cup())
# (six ballpoints round the inside, sorted by colour, leaning evenly out; each its colour and a bright or dark tip at its top)
# (their feet 1.9 cm out from the middle, leaning out 0.05: at the lip, 0.07 at 2.5 cm out as the pens were went through it, the cup's
# inside 2.7 cm there)
RING = ["#1f3f9c", "#1f9cc8", "#2f8a4a", "#ef8a2a", "#c22a24", "#7a4ab0"]
LEAN = 0.05
for i, col in enumerate(RING):
    a = 2 * math.pi * i / len(RING) + 0.3
    rr = CR - 0.015
    L = 0.14 if i % 2 == 0 else 0.132
    up = Vector((math.cos(a) * math.sin(LEAN), -math.sin(a) * math.sin(LEAN), math.cos(LEAN)))
    base = Vector((rr * math.cos(a), -rr * math.sin(a), FLOOR))
    pc.append(rod(f"Pen{i}", base, up, L, 0.0042, [(0.0, 0.9, mat(f"Pen{i}Col", col, 0.35)), (0.9, 1.0, M["chrome"] if i % 2 == 0 else M["ink"])],
                  M["ink"]))
# (the middle: two thick markers and a highlighter upright, each its body and its cap a band's width wider-looking by its colour's own)
for k, (col, dx, dz, L, r) in enumerate((("#16171a", -0.0075, -0.0065, 0.13, 0.0068), ("#c22a24", 0.0075, -0.0065, 0.13, 0.0068),
                                        ("#f0e14a", 0.0, 0.0085, 0.125, 0.0075))):
    mk = mat(f"Marker{k}Col", col, 0.4)
    pc.append(rod(f"Marker{k}", P(dx, FLOOR, dz), Vector((0, 0, 1)), L, r, [(0.0, 0.78, mk), (0.78, 0.82, M["white"]), (0.82, 1.0, mk)], mk))
# (the scissors' rings standing up out of it, side by side, and the blades' pivot down between them)
for k in (-1, 1):
    pc.append(ring6(f"ScissorRing{k}", P(0.0105 * k, FLOOR + 0.142, 0.0), 0.009, 0.0055, Vector((0, 1, 0)), M["scissor"]))
pc.append(box("ScissorPivot", (0.003, 0.003, 0.03), P(0.0, FLOOR + 0.125, 0.0), M["steel"]))
nodes.append(node("TillPens", pc))

# =====================================================================
# The receipt printer: a pale thermal printer, its cover rounded over the paper roll at the back, its slot before it (item 1409: the slip that
# always stood out of it is the game's now, fed out as a card's paid: src/shops/grill/till/invoiceSlip.ts)
# =====================================================================
pr = []
PW, PH, PD = 0.13, 0.085, 0.15
pr.append(box("PrinterBase", S(PW, 0.012, PD), P(0, 0.006, 0), M["printerDark"], bev=0.004))
pr.append(box("PrinterBody", S(PW, PH - 0.012, PD - 0.004), P(0, 0.012 + (PH - 0.012) / 2, 0), M["printer"], bev=0.012))
# (the cover over the roll: the back two thirds of the top, a shade darker, its seam round it)
pr.append(box("PrinterCover", S(PW - 0.012, 0.006, PD * 0.62), P(0, PH + 0.001, -PD * 0.15), M["printer"], bev=0.004))
pr.append(box("PrinterSeam", S(PW - 0.008, 0.0012, 0.0015), P(0, PH + 0.0002, PD * 0.16), M["slot"]))
# (the slot in front of the cover, and its serrated cutter)
pr.append(box("PrinterSlot", S(PW * 0.72, 0.0014, 0.005), P(0, PH + 0.0003, PD * 0.2), M["slot"]))
for k in range(18):
    pr.append(box(f"PrinterTooth{k}", (0.0018, 0.0016, 0.0012), P(-PW * 0.34 + k * PW * 0.68 / 17, PH + 0.001, PD * 0.2 + 0.003), M["steel"]))
# (its lights (power, error, paper) and the feed button, on the front's top right; the cover's release lever on the left)
for k, m_ in enumerate((M["green"], M["amber"], M["slot"])):
    pr.append(cyl(f"PrinterLed{k}", 0.0016, 0.0008, P(PW * 0.3 + k * 0.007, PH - 0.006, PD / 2 - 0.0003), m_, rot=(math.pi / 2, 0, 0), verts=12))
pr.append(box("PrinterFeed", S(0.016, 0.008, 0.003), P(PW * 0.32, PH - 0.018, PD / 2), M["printerDark"], bev=0.0012))
pr.append(DESK_PRINT.add(text("PrinterFeedLabel", "FEED", 0.0035, M["white"], P(PW * 0.32, PH - 0.018, PD / 2 + 0.0016), (math.pi / 2, 0, 0), BOLD, res=8)))
pr.append(box("PrinterLever", S(0.018, 0.006, 0.004), P(-PW * 0.32, PH - 0.006, PD / 2 - 0.001), M["printerDark"], bev=0.0015))
# (vents down its side, the power switch on the right side)
for k in range(6):
    pr.append(box(f"PrinterVent{k}", S(0.0008, 0.03, 0.003), P(-PW / 2 - 0.0002, 0.04, -0.03 + k * 0.009), M["slot"]))
pr.append(box("PrinterSwitch", S(0.003, 0.012, 0.008), P(PW / 2 + 0.0012, 0.035, -0.04), M["printerDark"], bev=0.001))
# (its lead out of the back, down into the hole behind it)
# (its lead: out of the back low down, a short loop round the back corner and along beside it, down into a hole by its side, so it stays on the
# stand however the printer is turned)
HX, HZ = PW / 2 + 0.018, -PD / 2 + 0.035
pr.append(tube("PrinterCable", [(0.03, 0.02, -PD / 2), (0.034, 0.012, -PD / 2 - 0.01), (PW / 2 + 0.006, 0.006, -PD / 2 - 0.012),
                                (HX, 0.004, -PD / 2 + 0.004), (HX, 0.002, HZ - 0.008), (HX, -0.01, HZ)], 0.0028, M["cable"], steps=3))
# (item 860: three steps between its points, 360 triangles before, now 180: a lead behind the printer, its bends still round)
pr += hole("Printer", HX, HZ)
nodes.append(node("TillPrinter", pr))

# =====================================================================
# The card reader: a countertop payment terminal lying on the stand, its keypad and card slot toward the customers (-z), its built-in
# receipt printer at the back toward the cashier. Its shell rises from the slot at the front up the keypad's gentle slope to the screen,
# then swells over the paper roll; under the screen two soft keys and the scroll keys; the rubber keypad, each key's figure and letters;
# F, 0 and the point; the red, yellow and green keys across the foot; the chip slot; the lead out of the back
# =====================================================================
cr = []
RW, RL = 0.082, 0.19                      # its width and length (front -z to back +z)
FZ, BZ = -RL / 2, RL / 2
# (the shell's side: (z, top height) from the front to the back)
SIDE = [(FZ, 0.022), (FZ + 0.012, 0.026), (0.0, 0.036), (0.004, 0.037), (0.046, 0.046), (0.054, 0.052), (0.062, 0.062), (0.078, 0.066), (BZ - 0.004, 0.064), (BZ, 0.058)]
RB = 0.007                                # (the round of its long edges and of its two ends)


def _top_at(zz):
    for (z0, y0), (z1, y1) in zip(SIDE, SIDE[1:]):
        if z0 <= zz <= z1:
            return y0 + (y1 - y0) * (zz - z0) / (z1 - z0)
    return SIDE[-1][1]


def _section(zz, inset, rad):
    """the shell's cross-section at z: from its foot to its top there, its width and height less `inset` all round, its four corners
    rounded `rad` in two steps (12 points; a corner of no round is its one point three times, merged after)"""
    y0, y1, x1 = 0.003 + inset, _top_at(zz) - inset, RW / 2 - inset
    out = []
    for cx, cy, a0 in ((x1 - rad, y0 + rad, -90), (x1 - rad, y1 - rad, 0), (-x1 + rad, y1 - rad, 90), (-x1 + rad, y0 + rad, 180)):
        for k in range(3):
            a = math.radians(a0 + 45 * k)
            out.append(P(cx + rad * math.cos(a), cy + rad * math.sin(a), zz))
    return out


# (item 860: lofted along its length, a rounded section at each point of its side's line and two more into each end's round (the bevel's
# two steps): its sides, top and foot in plain strips. Its side was a line of 12 points closed by ladder_fill, which joins each point to the
# one opposite it across: the side's line isn't convex (it bends up under the screen), so some of those quads folded over themselves and a
# piece of its left side faced in (scripts/bentflat-audit.mjs: 180 degrees), not drawn from outside; then bevelled, 172 slivers, 62 caps)
_c45, _s45 = math.cos(math.pi / 4), math.sin(math.pi / 4)
_zs = [(FZ, RB, 0.0), (FZ + RB * (1 - _c45), RB * (1 - _s45), RB * _s45), (FZ + RB, 0.0, RB)]
_zs += [(zz, 0.0, RB) for zz, _ in SIDE if FZ + RB < zz < BZ - RB]
_zs += [(BZ - RB, 0.0, RB), (BZ - RB * (1 - _c45), RB * (1 - _s45), RB * _s45), (BZ, RB, 0.0)]
bm_ = bmesh.new()
_secs = [[bm_.verts.new(v) for v in _section(zz, ins, rad)] for zz, ins, rad in _zs]
for a_, b_ in zip(_secs, _secs[1:]):
    for j in range(12):
        bm_.faces.new((a_[j], a_[(j + 1) % 12], b_[(j + 1) % 12], b_[j]))
bm_.faces.new(_secs[0][::-1])
bm_.faces.new(_secs[-1])
bmesh.ops.remove_doubles(bm_, verts=bm_.verts, dist=1e-7)
bmesh.ops.dissolve_degenerate(bm_, dist=1e-7, edges=bm_.edges[:])
bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
me_ = bpy.data.meshes.new("ReaderBody")
bm_.to_mesh(me_)
bm_.free()
shell = bpy.data.objects.new("ReaderBody", me_)
bpy.context.collection.objects.link(shell)
finish(shell, "ReaderBody", M["reader"])
smooth_angle(shell, 50)
# (its two flat sides shaded flat (item 901): smooth with the bevels round them, their ladders' long triangles drew streaks across them
# (scripts/topo-audit.mjs: 52 soft caps))
for p_ in shell.data.polygons:
    if abs(p_.normal.x) > 0.999:
        p_.use_smooth = False
cr.append(shell)
# (a softer grey band round its waist, the shell's two halves meeting)
cr.append(box("ReaderSeamL", S(0.0012, 0.003, RL - 0.02), P(-RW / 2 - 0.0002, 0.012, 0), M["readerTrim"]))
cr.append(box("ReaderSeamR", S(0.0012, 0.003, RL - 0.02), P(RW / 2 + 0.0002, 0.012, 0), M["readerTrim"]))


def top_at(zz):
    """the shell's top height at z (along the side's line)"""
    for (z0, y0), (z1, y1) in zip(SIDE, SIDE[1:]):
        if z0 <= zz <= z1:
            return y0 + (y1 - y0) * (zz - z0) / (z1 - z0)
    return SIDE[-1][1]


def panel(name, z0, z1):
    """an empty lying on the shell's top between z0 and z1, tilted to its slope, its local +y up out of the surface (children laid flat on it)"""
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    y0, y1 = top_at(z0), top_at(z1)
    e.location = P(0, (y0 + y1) / 2 + 0.0004, (z0 + z1) / 2)
    e.rotation_euler = (-math.atan2(y1 - y0, z1 - z0), 0, 0)
    return e


def on(e, objs):
    for o in objs:
        o.parent = e
    cr.extend(objs)
    return objs


TXT = (0, 0, math.pi)                     # (a text lying flat, reading from the customers' side)
# (the keypad and the keys under the screen painted, not built (item 530, the owner's 「有能用貼圖取代的就盡量」): each key was a bevelled box of
# 108 triangles and each figure and its letters a mesh of 50 to 190, some 3,500 triangles for a thing 19 cm long; now each block of keys is
# one low slab of 12 triangles, its top a picture of the keys (each its rim, its face, a lighter edge toward the customer, a darker one toward
# the screen, its figure and letters) drawn from the same shapes and the same lettering, both blocks in one picture, one material)
def _srgb(hexs):
    return tuple(int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5))


def _rrect(cx, cy, w, h, r, seg=4):
    """a rounded rectangle (blender x, y) as triangles fanned from its middle (only ever drawn into a picture, never a mesh)"""
    r = min(r, w / 2, h / 2)
    pts = []
    for qx, qy, a0 in ((1, 1, 0.0), (-1, 1, 0.5), (-1, -1, 1.0), (1, -1, 1.5)):
        ox, oy = cx + qx * (w / 2 - r), cy + qy * (h / 2 - r)
        for k in range(seg + 1):
            t = (a0 + 0.5 * k / seg) * math.pi
            pts.append((ox + r * math.cos(t), oy + r * math.sin(t)))
    return [((cx, cy), pts[i], pts[(i + 1) % len(pts)]) for i in range(len(pts))]


def _text_tris(name, body, size, at, rot, font):
    """a line of lettering's triangles (blender x, y, as it lies), its object let go"""
    o = text(name, body, size, M["white"], at, rot, font, res=8)
    bpy.context.view_layer.update()
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    mw = o.matrix_world
    tris = [[tuple((mw @ lp.vert.co)[:2]) for lp in f.loops] for f in bm.faces]
    bm.free()
    me = o.data
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)
    return tris


class KeyPrint:
    """blocks of keys drawn into one picture: each block (`region`) a rectangle of its panel's plane (blender x, y about the panel's middle),
    the blocks one above the other in the picture; paint() fills triangles in a colour, in order, over what's there; slab() makes a block's low
    box, its top (and its sides, the bed's colour at its border) taking the block's part of the picture"""

    def __init__(self, name, ppm=9000, SS=3):
        self.name, self.ppm, self.SS = name, ppm, SS
        self.regions = {}
        self.ops = []

    def region(self, key, x0, y0, x1, y1, bed):
        self.regions[key] = {"box": (x0, y0, x1, y1), "bed": bed}

    def paint(self, key, tris, rgb):
        self.ops.append((key, tris, rgb))

    def finish(self):
        ppm, G, SS = self.ppm, 4, self.SS
        W = max(math.ceil((r["box"][2] - r["box"][0]) * ppm) for r in self.regions.values()) + 2 * G
        y = 0
        for r in self.regions.values():
            h = math.ceil((r["box"][3] - r["box"][1]) * ppm)
            r["at"] = (G, y + G, h)
            y += h + 2 * G
        H = y
        C = np.zeros((H, W, 3), np.float32)
        for r in self.regions.values():
            gx, gy, h = r["at"]
            C[max(0, gy - G):gy + h + G, :] = r["bed"]
        for key, tris, rgb in self.ops:
            r = self.regions[key]
            x0, y0 = r["box"][0], r["box"][1]
            gx, gy, _ = r["at"]
            k = ppm * SS
            q_all = [[((sx - x0) * k + gx * SS, (sy - y0) * k + gy * SS) for sx, sy in t] for t in tris]
            xs = [p[0] for t in q_all for p in t]
            ys = [p[1] for t in q_all for p in t]
            bx0, bx1 = int(max(0, min(xs) // SS - 1)), int(min(W, max(xs) // SS + 2))
            by0, by1 = int(max(0, min(ys) // SS - 1)), int(min(H, max(ys) // SS + 2))
            if bx1 <= bx0 or by1 <= by0:
                continue
            yy, xx = np.mgrid[by0 * SS:by1 * SS, bx0 * SS:bx1 * SS].astype(np.float32) + 0.5
            m = np.zeros(xx.shape, np.float32)
            for (ax, ay), (bx, by), (cx, cy) in q_all:
                d1 = (bx - ax) * (yy - ay) - (by - ay) * (xx - ax)
                d2 = (cx - bx) * (yy - by) - (cy - by) * (xx - bx)
                d3 = (ax - cx) * (yy - cy) - (ay - cy) * (xx - cx)
                inside = ((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))
                m = np.maximum(m, inside.astype(np.float32))
            a = m.reshape(by1 - by0, SS, bx1 - bx0, SS).mean(axis=(1, 3))[..., None]
            C[by0:by1, bx0:bx1] = C[by0:by1, bx0:bx1] * (1 - a) + np.array(rgb, np.float32) * a
        self.W, self.H = W, H
        self.mat = pbr(self.name, (1, 1, 1), tex=image(self.name, C), rough=0.55)
        print("KEY_PRINT", self.name, W, "x", H)
        return self.mat

    def slab(self, key, name, lift, height):
        """the block's low box in its panel's frame (three frame: x across, y up out of it, z along), its uvs from the picture"""
        r = self.regions[key]
        x0, y0, x1, y1 = r["box"]
        gx, gy, h = r["at"]
        o = box(name, S(x1 - x0, height, y1 - y0), P((x0 + x1) / 2, lift + height / 2, -(y0 + y1) / 2), self.mat)
        bpy.context.view_layer.update()
        me = o.data
        uvl = me.uv_layers.active.data if me.uv_layers else me.uv_layers.new().data
        mw = o.matrix_world
        for poly in me.polygons:
            for li in poly.loop_indices:
                wx, wy = (mw @ me.vertices[me.loops[li].vertex_index].co)[:2]
                uvl[li].uv = ((gx + (wx - x0) * self.ppm) / self.W, (gy + (wy - y0) * self.ppm) / self.H)
        return o


KEYS = KeyPrint("ReaderKeyPrint")


def _shade(c, f):
    return tuple(min(1.0, x * f) for x in c)


def paint_key(region, cx, cz, w, d, face, r=0.0016):
    """one key seen from above, in its panel's frame (three x across, z along; blender y is -z): its rim dark, its face, an edge lit toward the
    customer (-z, the slope's lower side, where the ceiling's light catches a raised key's bevel) and the face a hair toward the screen"""
    cy = -cz
    KEYS.paint(region, _rrect(cx, cy, w, d, r), _shade(face, 0.62))
    KEYS.paint(region, _rrect(cx, cy + 0.0004, w - 0.0012, d - 0.0011, r * 0.8), _shade(face, 1.3))
    KEYS.paint(region, _rrect(cx, cy - 0.0002, w - 0.0018, d - 0.0018, r * 0.7), face)


# (the keypad: the slope from the foot to the screen)
kp = panel("ReaderKeypad", FZ + 0.012, 0.0)
cr.append(kp)
KEYS.region("pad", -0.035, -0.0395, 0.035, 0.0405, _srgb("#222428"))
rows = [("1", "QZ"), ("2", "ABC"), ("3", "DEF"), ("4", "GHI"), ("5", "JKL"), ("6", "MNO"), ("7", "PRS"), ("8", "TUV"), ("9", "WXY"),
        ("F", ""), ("0", ""), (".", "")]
WHITE, RUBBER = _srgb("#f2f0ea"), _srgb("#3a3d42")
for i, (lab, sub) in enumerate(rows):
    kx = (i % 3 - 1) * 0.022
    kz = 0.031 - (i // 3) * 0.0155          # (in the panel's frame: the first row by the screen, down toward the foot)
    paint_key("pad", kx, kz, 0.017, 0.0105, RUBBER)
    # (the figure on the customer's left of the key, its letters small on the right)
    KEYS.paint("pad", _text_tris(f"ReaderKeyLabel{i}", lab, 0.0058, P(kx + (0.003 if sub else 0), 0, kz), TXT, BOLD), WHITE)
    if sub:
        KEYS.paint("pad", _text_tris(f"ReaderKeySub{i}", sub, 0.0024, P(kx - 0.0042, 0, kz - 0.0012), TXT, BOLD), WHITE)
# (the red, yellow and green keys across the foot: cancel, correct, enter)
for k, hexs in enumerate(("#c8322a", "#e7bf2a", "#2f9a4c")):
    kx = (k - 1) * 0.022
    paint_key("pad", -kx, -0.0335, 0.018, 0.0105, _srgb(hexs), r=0.0018)
# (under the screen: two soft keys at the sides, curved, and the up and down keys between them)
nav = panel("ReaderNav", 0.004, 0.02)
cr.append(nav)
KEYS.region("nav", -0.034, -0.0048, 0.034, 0.0048, _srgb("#383b40"))
KEY = _srgb("#d6d9de")
for sx in (-1, 1):
    paint_key("nav", sx * 0.024, 0, 0.016, 0.007, KEY, r=0.0025)
for k, sym in enumerate(("▲", "▼")):
    paint_key("nav", (k - 0.5) * 0.013, 0, 0.011, 0.007, KEY, r=0.0022)
    KEYS.paint("nav", _text_tris(f"ReaderArrowLabel{k}", sym, 0.004, P((k - 0.5) * 0.013, 0, 0), TXT, JA), _srgb("#16171a"))
KEYS.finish()
on(kp, [KEYS.slab("pad", "ReaderKeypadFace", 0.0, 0.0022)])
on(nav, [KEYS.slab("nav", "ReaderNavFace", 0.0, 0.0018)])
# (the screen: a grey LCD in a glossy black surround, steeper than the keypad, its figures dark)
sc = panel("ReaderScreenPanel", 0.022, 0.054)
cr.append(sc)
# (what it shows is the game's to draw (TillDesk's reader screen: ready, or the amount while a card is being paid): the LCD's face carries UVs
# from corner to corner, upright as the customer reads it)
lcd_ = box("ReaderScreen", S(RW - 0.026, 0.0008, 0.022), P(0, 0.0011, 0), M["lcd"])
_me = lcd_.data
_xs = [v.co.x for v in _me.vertices]
_ys = [v.co.y for v in _me.vertices]
_uvl = _me.uv_layers.active.data if _me.uv_layers else _me.uv_layers.new().data
for _poly in _me.polygons:
    for _li in _poly.loop_indices:
        _co = _me.vertices[_me.loops[_li].vertex_index].co
        _uvl[_li].uv = (1 - (_co.x - min(_xs)) / (max(_xs) - min(_xs)), (_co.y - min(_ys)) / (max(_ys) - min(_ys)))
on(sc, [box("ReaderScreenBezel", S(RW - 0.012, 0.0012, 0.032), P(0, 0.0004, 0), M["slot"], bev=0.002), lcd_])
# (the printer at the back: its lid's seam, the tear bar's slot, a little of the slip showing, the lid's catch)
pt = panel("ReaderPrinter", 0.07, BZ - 0.006)
cr.append(pt)
on(pt, [box("ReaderLidSeam", S(RW - 0.014, 0.0008, 0.0012), P(0, 0.0003, -0.008), M["slot"]),
        box("ReaderTearSlot", S(RW - 0.02, 0.001, 0.003), P(0, 0.0004, 0.008), M["slot"]),
        box("ReaderSlip", S(RW - 0.026, 0.006, 0.0006), P(0, 0.003, 0.008), M["paper"], rot=(0.25, 0, 0)),
        box("ReaderCatch", S(0.012, 0.0012, 0.004), P(0, 0.0008, -0.014), M["readerTrim"], bev=0.0006)])
# (the chip slot at the foot, empty until someone pays)
cr.append(box("ReaderChipSlot", S(0.062, 0.004, 0.003), P(0, 0.012, FZ - 0.0002), M["slot"]))
# (felt feet, and its lead out of the back, down into the hole behind it)
for sx in (-1, 1):
    for sz in (-1, 1):
        cr.append(cyl(f"ReaderFoot{sx}{sz}", 0.005, 0.002, P(sx * (RW / 2 - 0.012), 0.001, sz * (RL / 2 - 0.02)), M["felt"], verts=12))
# (three steps a span: six were 216 triangles for a lead a few centimetres long, its bends gentle; the printer's, round its back corner,
# keeps its six: at three its turn showed kinks from above)
cr.append(tube("ReaderCable", [(0.0, 0.014, BZ - 0.002), (0.0, 0.012, BZ + 0.008), (0.0, 0.004, BZ + 0.014), (0.0, -0.01, BZ + 0.016)], 0.0024, M["cable"], steps=3))
cr += hole("Reader", 0.0, BZ + 0.016)
nodes.append(node("TillCardReader", cr))

# =====================================================================
# The service bell: a polished brass dome on a dark wooden base with a felt foot, the plunger (its own node, TillBellPlunger) on top
# =====================================================================
bl = []
bl.append(cyl("BellBase", 0.044, 0.015, P(0, 0.0075, 0), M["bellWood"], verts=20))
bl.append(cyl("BellBaseBevel", 0.045, 0.003, P(0, 0.0135, 0), M["bellWood"], verts=20, r2=0.042))
bl.append(cyl("BellBaseRim", 0.0445, 0.002, P(0, 0.001, 0), M["felt"], verts=20))
# (the dome: twenty round, five bands of quads from its foot up to a little ring under the collar, which hides it; no sphere's pole at its
# top (the owner's: a fan gathered into a point shades in a blotch, and it was 1,984 triangles), smooth all over for an unbroken gleam)
bm_ = bmesh.new()
# (item 860: 16 round and four bands, 200 triangles before, now 128; its lip 16 round too, 160 -> 128)
DR, DN = 0.037, 16
d_rings = []
for ph in (0.0, 0.42, 0.82, 1.16, 1.42):
    rr, hh = DR * math.cos(ph), DR * 0.8 * math.sin(ph)
    d_rings.append([bm_.verts.new(P(rr * math.cos(2 * math.pi * k / DN), 0.015 + hh, rr * math.sin(2 * math.pi * k / DN))) for k in range(DN)])
for a_, b_ in zip(d_rings, d_rings[1:]):
    for k in range(DN):
        bm_.faces.new((a_[k], a_[(k + 1) % DN], b_[(k + 1) % DN], b_[k]))
bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
for f_ in bm_.faces:
    if f_.normal.dot(f_.calc_center_median() - Vector(P(0, 0.015, 0))) < 0:
        f_.normal_flip()
dme = bpy.data.meshes.new("BellDome")
bm_.to_mesh(dme)
bm_.free()
dome = bpy.data.objects.new("BellDome", dme)
bpy.context.collection.objects.link(dome)
finish(dome, "BellDome", M["nickel"])
for poly in dome.data.polygons:
    poly.use_smooth = True
bl.append(dome)
# (a fine rolled lip round the dome's foot, and a thin gold ring where it meets the base)
bpy.ops.mesh.primitive_torus_add(major_radius=0.0368, minor_radius=0.0012, major_segments=DN, minor_segments=4, location=P(0, 0.0157, 0))
bl.append(finish(active(), "BellLip", M["nickel"]))
bl.append(cyl("BellCollar", 0.006, 0.004, P(0, 0.015 + 0.0296 + 0.0015, 0), M["nickel"], verts=16))
plunger = bpy.data.objects.new("TillBellPlunger", None)
bpy.context.collection.objects.link(plunger)
plunger.location = P(0, 0.015 + 0.0296 + 0.0035, 0)
pl = [cyl("BellStem", 0.0024, 0.012, (0, 0, 0.006), M["nickel"], verts=16),
      cyl("BellKnob", 0.0085, 0.006, (0, 0, 0.0135), M["nickel"], verts=20)]
for o in pl:
    o.parent = plunger
bl.append(plunger)
bl += pl
nodes.append(node("TillBell", bl))

# =====================================================================
# The desk stand: a walnut cabinet 15 cm high the reader, the printer, the pens and the tablet stand on: a thick top with eased edges
# overhanging a little, solid sides and a back, a plinth set in under it, and below the top two drawers side by side across its front,
# each with a raised fielded front and a brass bar pull, the divider between them; felt pads under. In them the shop's spare money (item 1399, the
# owner's 「抽屜裡塞滿錢，作為備用金」): the left one full of notes in banded bundles, the right one a wooden tray of six compartments for the coins
# (the coins themselves the game's, as in the register's drawer); over each pull a lock (his 「然後抽屜增加鎖孔」)
# =====================================================================
MW, MD, MH = 0.5, 0.39, 0.15


def mesh(name, verts, faces, mat_, uvs=None, smooth_=()):
    """a mesh of `faces` over `verts` (the till's frame), `uvs` a face's corners' places in its picture (from its top left, as a canvas has them)"""
    me = bpy.data.meshes.new(name)
    me.from_pydata([P(*q) for q in verts], [], faces)
    me.materials.append(mat_)
    if uvs:
        lay = me.uv_layers.new(name="UVMap")
        for pg, uv in zip(me.polygons, uvs):
            for li, (a, b) in zip(pg.loop_indices, uv):
                lay.data[li].uv = (a, 1 - b)
    for i in smooth_:
        me.polygons[i].use_smooth = True
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


# (item 1399) the locks: how high their middles are, the plate's half width and half height, the plug's radius, how far each stands out
LOCK_Y, PLATE_W, PLATE_H, PLUG_R, PLATE_T, PLUG_T = 0.0922, 0.0098, 0.0118, 0.0072, 0.0013, 0.0012


def lock_plate(name):
    """the brass plate round it, its back's middle at the origin: an upright oval of sixteen, its edge sloped, a round hole in its middle the plug stands in"""
    n, vs, fs = 16, [], []
    ang = [2 * math.pi * k / n for k in range(n)]
    for rw, rh, z in ((PLATE_W, PLATE_H, 0.0), (PLATE_W - 0.0007, PLATE_H - 0.0007, PLATE_T), (PLUG_R + 0.0002, PLUG_R + 0.0002, PLATE_T)):
        vs += [(rw * math.sin(a), rh * math.cos(a), z) for a in ang]
    for r in (0, 1):
        for k in range(n):
            q = (k + 1) % n
            fs.append((r * n + k, (r + 1) * n + k, (r + 1) * n + q, r * n + q))
    return mesh(name, vs, fs, M["brass"])


def lock_plug(name):
    """the plug, round its own middle: a ring of sixteen round its face, the face with the keyhole cut in it (a round eye, the slot widening down
    from it), the hole's sides going in to its dark end"""
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    n, zf = 16, PLATE_T + PLUG_T
    # (the keyhole, from its top round to the right: the eye's nine points, the slot's two at its foot)
    er, ey, foot, half = 0.0022, 0.0015, -0.0046, 0.0017
    key = [(er * math.sin(a), ey + er * math.cos(a)) for a in [math.radians(d) for d in (0, 40, 80, 120, 152)]]
    key += [(half, foot), (-half, foot)]
    key += [(er * math.sin(a), ey + er * math.cos(a)) for a in [math.radians(-d) for d in (152, 120, 80, 40)]]
    m = len(key)
    rim = [(PLUG_R * math.sin(2 * math.pi * k / n), PLUG_R * math.cos(2 * math.pi * k / n)) for k in range(n)]
    rim2 = [(x * 0.9, y * 0.9) for x, y in rim]
    vs = [(x, y, 0.0) for x, y in rim] + [(x, y, zf - 0.0004) for x, y in rim] + [(x, y, zf) for x, y in rim2] + [(x, y, zf) for x, y in key]
    fs = []
    for r in (0, 1):
        for k in range(n):
            q = (k + 1) % n
            fs.append((r * n + k, (r + 1) * n + k, (r + 1) * n + q, r * n + q))
    # (its face between its edge and the keyhole: walked round both at once, whichever's next further round)
    a_out = [2 * math.pi * k / n for k in range(n + 1)]
    a_in = []
    for x, y in key:
        a = math.atan2(x, y) % (2 * math.pi)
        a_in.append(a)
    a_in[0] = 0.0
    a_in.append(2 * math.pi)
    i = j = 0
    while i < n or j < m:
        if j >= m or (i < n and a_out[i + 1] <= a_in[j + 1]):
            fs.append((2 * n + i % n, 3 * n + j % m, 2 * n + (i + 1) % n))
            i += 1
        else:
            fs.append((2 * n + i % n, 3 * n + j % m, 3 * n + (j + 1) % m))
            j += 1
    face = mesh(name + "Face", vs, fs, M["brass"])
    # (inside it: its sides straight in to just over the panel, its end closed in strips across it, not a fan)
    deep = 0.0002
    vs2 = [(x, y, zf) for x, y in key] + [(x, y, deep) for x, y in key]
    fs2 = [(k, m + k, m + (k + 1) % m, (k + 1) % m) for k in range(m)]
    h = m // 2
    fs2 += [(m + m - 1, m + 1, m)] + [(m + m - k, m + m - k - 1, m + k + 1, m + k) for k in range(1, h)]
    inside = mesh(name + "Hole", vs2, fs2, M["hole"])
    for o in (face, inside):
        o.parent = e
    mt.extend([face, inside])
    return e


# (item 1399) the inside of a drawer: half its width, from its back to its front, its floor and its rim
IN_W, IN_Z, IN_Y = 0.095, (-0.131, 0.163), (0.032, 0.114)


def coin_tray(name, cx):
    """the coins' tray let into the right drawer: three compartments across and two deep, under the part that's seen as it's out, its floor high in the
    drawer so they lie near its rim"""
    x0, x1, z0, z1, top, low, t = cx - IN_W + 0.0005, cx + IN_W - 0.0005, -0.045, IN_Z[1] - 0.0005, IN_Y[1] - 0.004, IN_Y[1] - 0.016, 0.003
    w, d = (x1 - x0 - 4 * t) / 3, (z1 - z0 - 3 * t) / 2
    xs, zs = [x0], [z0]
    for _ in range(3):
        xs += [xs[-1] + t, xs[-1] + t + w]
    for _ in range(2):
        zs += [zs[-1] + t, zs[-1] + t + d]
    xs.append(x1)
    zs.append(z1)
    vs, fs = [], []

    def quad(*q):
        fs.append(tuple(range(len(vs), len(vs) + 4)))
        vs.extend(q)
    # (the rim: a bar the tray's width along each row of walls, short ones between them)
    for j in (0, 2, 4):
        quad((x0, top, zs[j]), (x0, top, zs[j + 1]), (x1, top, zs[j + 1]), (x1, top, zs[j]))
    for j in (1, 3):
        for i in (0, 2, 4, 6):
            quad((xs[i], top, zs[j]), (xs[i], top, zs[j + 1]), (xs[i + 1], top, zs[j + 1]), (xs[i + 1], top, zs[j]))
        for i in (1, 3, 5):
            a, b, c, e = xs[i], xs[i + 1], zs[j], zs[j + 1]
            quad((a, low, c), (a, low, e), (b, low, e), (b, low, c))
            quad((a, low, c), (a, top, c), (a, top, e), (a, low, e))
            quad((b, low, e), (b, top, e), (b, top, c), (b, low, c))
            quad((b, low, c), (b, top, c), (a, top, c), (a, low, c))
            quad((a, low, e), (a, top, e), (b, top, e), (b, low, e))
    print("COIN_TRAY", "cells x", [round(v, 4) for v in xs], "z", [round(v, 4) for v in zs], "floor", round(low, 4), "top", round(top, 4))
    return mesh(name, vs, fs, M["drawerIn"])


# (item 1399) the notes' picture, as the game paints it (till/spareCash.ts's SHEET): its size; each face's place in it (x, y, across, down), the notes lying
# along it; the bundles' long sides seven deep, their short ones
SHEET = (1024, 768)
FACES = {10000: (0, 0, 512, 256), 5000: (512, 0, 512, 256), 1000: (0, 256, 512, 256)}
LOOSE = {10000: (512, 256, 512, 256), 1000: (0, 512, 512, 256)}
SIDE_L, SIDE_S, LAYERS = (512, 512, 512, 126), (512, 640, 256, 126), 7
# (a bundle of a hundred: across, long (the ten thousand's: the others a little shorter), thick; game Cash.tsx's NOTE_D, NOTE_W, NOTE_LEN)
BUN_W, BUN_L, BUN_T = 0.0612, 0.1195, 0.0088
NOTE_LONG = {10000: 1.0, 5000: 156 / 160, 1000: 150 / 160}


def note_bundles(name, cx):
    """the notes in the left drawer, one mesh: three columns of bundles across it (ten thousands, five thousands, thousands) and two rows from its front
    back, each a pile with its bundles' edges painted on its sides and its top one by itself, a little askew; one more lying across them, and a
    few loose"""
    vs, fs, uvs = [], [], []

    def part(r, inset=1.5):
        x, y, w, h = r
        return (x + inset) / SHEET[0], (y + inset) / SHEET[1], (x + w - inset) / SHEET[0], (y + h - inset) / SHEET[1]

    def face(q, uv):
        fs.append(tuple(range(len(vs), len(vs) + 4)))
        vs.extend(q)
        uvs.append(uv)

    def pile(x, z, y0, n, kind, turn=0.0, bend=0.0, down=False):
        """`n` bundles from y0 up, their middle at (x, z), their length along z turned `turn`; the top one's picture read from the drawer's right
        (`down`: its left)"""
        hw, hl, y1 = BUN_W / 2, BUN_L / 2 * NOTE_LONG[kind], y0 + n * BUN_T
        c, s_ = math.cos(turn), math.sin(turn)
        at = lambda a, b, y: (x + a * c + b * s_, y, z - a * s_ + b * c)
        p = [(-hw, -hl), (-hw, hl), (hw, hl), (hw, -hl)]
        u0, v0, u1, v1 = part(FACES[kind])
        # (its face: the picture's length along the drawer, its left end at the back, or the other way round)
        ring = [(u0, v1), (u1, v1), (u1, v0), (u0, v0)] if not down else [(u1, v0), (u0, v0), (u0, v1), (u1, v1)]
        face([at(*q, y1) for q in p], ring)
        for (a, b), strip in (((0, 1), SIDE_L), ((1, 2), SIDE_S), ((2, 3), SIDE_L), ((3, 0), SIDE_S)):
            x0, yy0, w, h = strip
            # (so many of the strip's bundles, from its top)
            u0, u1 = (x0 + 1.5) / SHEET[0], (x0 + w - 1.5) / SHEET[0]
            v0, v1 = (yy0 + 0.5) / SHEET[1], (yy0 + h * n / LAYERS - 0.5) / SHEET[1]
            face([at(*p[a], y1), at(*p[a], y0), at(*p[b], y0), at(*p[b], y1)], [(u0, v0), (u0, v1), (u1, v1), (u1, v0)])

    def loose(x, z, y, kind, turn, tip=0.0):
        """one note by itself, a hair over what it lies on, its far end `tip` higher"""
        hw, hl = BUN_W / 2, BUN_L / 2 * NOTE_LONG[kind]
        c, s_ = math.cos(turn), math.sin(turn)
        u0, v0, u1, v1 = part(LOOSE[kind])
        q = [(-hw, -hl, tip), (-hw, hl, 0), (hw, hl, 0), (hw, -hl, tip)]
        face([(x + a * c + b * s_, y + up, z - a * s_ + b * c) for a, b, up in q], [(u0, v1), (u1, v1), (u1, v0), (u0, v0)])
    gap = (2 * IN_W - 3 * BUN_W) / 4
    floor_ = IN_Y[0] + 0.0004
    for i, kind in enumerate((10000, 5000, 1000)):
        x = cx - IN_W + gap + BUN_W / 2 + i * (BUN_W + gap)
        for j, high in enumerate(((8, 7, 8), (7, 8, 7))):
            n = high[i]
            z = IN_Z[1] - 0.0014 - BUN_L / 2 - j * (BUN_L + 0.002)
            pile(x, z, floor_, n - 1, kind)
            pile(x + (0.0003 if i % 2 else -0.0002), z, floor_ + (n - 1) * BUN_T + 0.0002, 1, kind, math.radians((1.1, -0.9, 0.8, -1.2, 0.7, 1.2)[i + 3 * j]), down=(i + j) % 2 == 1)
    # (a bundle across the front ones, on the two that stand higher; a loose note on it, one behind)
    up = floor_ + 8 * BUN_T + 0.0006
    pile(cx + 0.012, 0.108, up, 1, 10000, math.radians(74))
    loose(cx - 0.012, 0.1, up + BUN_T + 0.0008, 1000, math.radians(52))
    loose(cx + 0.008, -0.022, up, 10000, math.radians(12), 0.001)
    b = [f(q[k] for q in vs) for k in range(3) for f in (min, max)]
    print("NOTES", "x %.4f..%.4f y %.4f..%.4f z %.4f..%.4f" % tuple(b), "in x %.4f..%.4f y %.4f..%.4f z %.4f..%.4f" % (cx - IN_W, cx + IN_W, *IN_Y, *IN_Z), len(fs), "quads")
    return mesh(name, vs, fs, pbr("DeskCashNotes", (0.8, 0.78, 0.7), rough=0.8), uvs)
TT, ST, PL = 0.022, 0.016, 0.014         # the top's thickness, the sides', the plinth's height
mt = []
mt.append(box("DeskMat", S(MW, TT, MD), P(0, MH - TT / 2, 0), M["walnut"], bev=0.005))
CW = MW - 0.024                            # the carcass, set in under the top's overhang
CD = MD - 0.02
for sx in (-1, 1):
    mt.append(box(f"DeskMatSide{sx}", S(ST, MH - TT - PL, CD), P(sx * (CW / 2 - ST / 2), PL + (MH - TT - PL) / 2, 0), M["walnut"], bev=0.002))
mt.append(box("DeskMatBack", S(CW - 2 * ST, MH - TT - PL, 0.01), P(0, PL + (MH - TT - PL) / 2, -CD / 2 + 0.005), M["walnut"], bev=0.001))
mt.append(box("DeskMatBottom", S(CW - 2 * ST, 0.012, CD - 0.01), P(0, PL + 0.006, 0.005), M["walnut"], bev=0.001))
mt.append(box("DeskMatPlinth", S(CW - 0.03, PL, CD - 0.03), P(0, PL / 2, -0.005), M["walnutEnd"], bev=0.001))
# (the drawers: two openings across the front, the divider between them, each filled by its drawer)
OH = MH - TT - PL - 0.012 - 0.006       # the openings' height, between the bottom and the top
OY = PL + 0.012 + OH / 2
FZ = CD / 2                               # the front face
DW = (CW - 2 * ST - 0.012) / 2
mt.append(box("DeskMatDivider", S(0.012, OH, CD - 0.02), P(0, OY, 0.0), M["walnut"], bev=0.001))
for k, sx in enumerate((-1, 1)):
    cx = sx * (0.006 + DW / 2)
    first_ = len(mt)
    # (its front: a board with a fielded panel standing a little proud in the middle, a fine gap all round it)
    mt.append(box(f"DeskMatDrawer{k}Front", S(DW - 0.004, OH - 0.004, 0.016), P(cx, OY, FZ - 0.006), M["walnut"], bev=0.0025))
    mt.append(box(f"DeskMatDrawer{k}Panel", S(DW - 0.034, OH - 0.032, 0.004), P(cx, OY, FZ + 0.003), M["walnut"], bev=0.003))
    # (the box behind it, open on top, a little of its pale inside showing at the gap)
    dbox = box(f"DeskMatDrawer{k}Box", S(DW - 0.01, OH - 0.012, CD - 0.06), P(cx, OY - 0.002, FZ - 0.014 - (CD - 0.06) / 2), M["drawerIn"])
    # (hollow: thin sides and a floor, open on top)
    hol = box("hol", S(DW - 0.026, OH, CD - 0.076), P(cx, OY + 0.006, FZ - 0.014 - (CD - 0.06) / 2), M["drawerIn"])
    m_ = dbox.modifiers.new("cut", "BOOLEAN"); m_.operation = "DIFFERENCE"; m_.object = hol; m_.solver = "EXACT"
    apply_mods(dbox)
    bpy.data.objects.remove(hol)
    mt.append(dbox)
    # (a brass bar pull on two posts)
    for px in (-1, 1):
        mt.append(cyl(f"DeskMatDrawer{k}Post{px}", 0.0025, 0.012, P(cx + px * 0.035, OY, FZ + 0.011), M["brass"], rot=(math.pi / 2, 0, 0), verts=12))
    mt.append(cyl(f"DeskMatDrawer{k}Pull", 0.0032, 0.082, P(cx, OY, FZ + 0.017), M["brass"], rot=(0, math.pi / 2, 0), verts=16))
    # (item 1399: its lock over the pull: a brass plate let onto the panel, the plug in it with the keyhole, a node of its own (the game turns it a
    # quarter: upright unlocked, lying locked, as the register's key))
    lock_ = bpy.data.objects.new(f"DeskMatLock{k}", None)
    bpy.context.collection.objects.link(lock_)
    lock_.location = P(cx, LOCK_Y, FZ + 0.005)
    mt.append(lock_)
    for o in (lock_plate(f"DeskMatLock{k}Plate"), lock_plug(f"DeskMatPlug{k}")):
        o.parent = lock_
        mt.append(o)
    if k == 1:
        mt.append(coin_tray("DeskMatDrawer1Tray", cx))
    else:
        mt.append(note_bundles("DeskCash0", cx))
    # (each drawer its own node, DeskMatDrawer0/1, so the game can slide it out (along +z, toward the cashier))
    dr = bpy.data.objects.new(f"DeskMatDrawer{k}", None)
    bpy.context.collection.objects.link(dr)
    for o in mt[first_:]:
        # (the lock's face and its hole stay with its plug)
        if o.parent is None:
            o.parent = dr
    mt.append(dr)
for sx in (-1, 1):
    for sz in (-1, 1):
        mt.append(box(f"DeskMatFelt{sx}{sz}", S(0.03, 0.002, 0.03), P(sx * (CW / 2 - 0.04), 0.001, sz * (CD / 2 - 0.04)), M["felt"]))
for o in mt:
    if o.type == "MESH" and o.data.materials and o.data.materials[0].name.startswith("StandWalnut"):
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.cube_project(cube_size=0.6)
        bpy.ops.object.mode_set(mode="OBJECT")
nodes.append(node("TillMat", mt))

# =====================================================================
# The change tray (カルトン): a black resin tray with its corners well rounded and its rim sloping in, the floor ribbed in a fine diamond
# so coins don't slide and can be picked up, ありがとうございました lettered in gold on the floor along the near edge, four rubber feet under
# =====================================================================
tr = []
TW2, TD2, TH2 = 0.21, 0.15, 0.013
# (item 860: made as rings round it, each its outline drawn in by `inset` at height `y` (the outline's corners rounded 1.05 cm, two steps
# each), from its foot round its outside, over the rim's crest, down the well's wall and its round onto the floor: the section the box and the
# well cut from it with a boolean left (each bevel 6.5 mm, the two of them meeting in a 1.3 cm height; the well 6 mm in, its floor 2.4 mm up),
# 188 triangles as it was, in clean quads, its foot and floor in strips straight across. It was a pole of 12, 64 slivers and 8 streaked caps
# where the cut met the bevels. The rim is 6 mm wide at the corners too now (the well's corners were rounder: 8 mm there))
def _tray_ring(inset, y, seg=2):
    w_, d_, r_ = TW2 / 2 - inset, TD2 / 2 - inset, max(0.0105 - inset, 0.001)   # (a millimetre's round at least: no point twice)
    pts_ = []
    for cx, cz, a0 in ((w_ - r_, -d_ + r_, -90), (w_ - r_, d_ - r_, 0), (-w_ + r_, d_ - r_, 90), (-w_ + r_, -d_ + r_, 180)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg)
            pts_.append(P(cx + r_ * math.cos(a), y, cz + r_ * math.sin(a)))
    return pts_


TRAY_SEC = [(0.0065, 0.0), (0.0019, 0.0019), (0.0, 0.0065), (0.0019, 0.0111), (0.006, 0.01298), (0.006, 0.0089), (0.0079, 0.0043), (0.0125, 0.0024)]
tb = bmesh.new()
trs = [[tb.verts.new(v) for v in _tray_ring(i_, y_)] for i_, y_ in TRAY_SEC]
nr = len(trs[0])
for a_, b_ in zip(trs, trs[1:]):
    for k in range(nr):
        tb.faces.new((a_[k], a_[(k + 1) % nr], b_[(k + 1) % nr], b_[k]))
for ring_ in (trs[0], trs[-1]):
    # (its foot and its floor: strips straight across it, each point on its right joined to the one level with it on its left)
    right_ = sorted([v for v in ring_ if v.co.x > 0], key=lambda v: v.co.y)
    left_ = sorted([v for v in ring_ if v.co.x < 0], key=lambda v: v.co.y)
    for i_ in range(len(right_) - 1):
        tb.faces.new((right_[i_], right_[i_ + 1], left_[i_ + 1], left_[i_]))
bmesh.ops.remove_doubles(tb, verts=tb.verts, dist=1e-7)
bmesh.ops.dissolve_degenerate(tb, dist=1e-7, edges=tb.edges[:])
bmesh.ops.recalc_face_normals(tb, faces=tb.faces)
tme = bpy.data.meshes.new("TillTrayBody")
tb.to_mesh(tme)
tb.free()
outer = bpy.data.objects.new("TillTrayBody", tme)
bpy.context.collection.objects.link(outer)
finish(outer, "TillTrayBody", M["resin"])
smooth_angle(outer, 50)
flat_ends(outer)
bpy.ops.object.select_all(action="DESELECT"); outer.select_set(True); bpy.context.view_layer.objects.active = outer
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.cube_project(cube_size=0.21); bpy.ops.object.mode_set(mode="OBJECT")
tr.append(outer)
# (the ribs: a diamond lattice standing a millimetre off the floor, inside the well: each rib its top, one strip of a quad, those one way a
# hair over those the other (no two faces in one plane where they cross), its ends drawn in short of the well's rounded corners. Fifty thin
# boxes crossed and cut to the well with a boolean were 1,172 triangles, sixteen meeting at each crossing (item 25; their sides, a
# millimetre, never seen))
FW, FD = TW2 - 0.05, TD2 - 0.05
RIB_W, RIB_Y, RIB_R = 0.0018, 0.0034, 0.01      # (a little wider than the boxes were, 1.2 mm: their sides and ink read bolder)


def _inside(x, z):
    # (in the well's floor: its rectangle, the corners rounded RIB_R)
    ax, az = abs(x) - (FW / 2 - RIB_R), abs(z) - (FD / 2 - RIB_R)
    if abs(x) > FW / 2 or abs(z) > FD / 2:
        return False
    return not (ax > 0 and az > 0 and ax * ax + az * az > RIB_R * RIB_R)


lb = bmesh.new()
for sgn in (-1, 1):
    for k in range(-12, 13):
        # (the rib's middle line, x - sgn z = k 0.012 (as the boxes stood, turned 45 degrees about their middles on the floor's line): walked
        # across, kept from where it comes into the floor to where it leaves it)
        c = k * 0.012
        d = (math.sqrt(0.5), sgn * math.sqrt(0.5))
        pts = [(c + d[0] * t, d[1] * t) for t in [i * 0.0005 - 0.2 for i in range(801)]]
        ins = [q for q in pts if _inside(*q)]
        if len(ins) < 3:
            continue
        (x0, z0), (x1, z1) = ins[0], ins[-1]
        nx, nz = -d[1] * RIB_W / 2, d[0] * RIB_W / 2
        y = RIB_Y + (0.0002 if sgn > 0 else 0)
        vs = [lb.verts.new(P(x0 + nx, y, z0 + nz)), lb.verts.new(P(x1 + nx, y, z1 + nz)), lb.verts.new(P(x1 - nx, y, z1 - nz)), lb.verts.new(P(x0 - nx, y, z0 - nz))]
        f = lb.faces.new(vs)
        f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()
lmesh = bpy.data.meshes.new("TillTrayRibs")
lb.to_mesh(lmesh)
lb.free()
lattice = bpy.data.objects.new("TillTrayRibs", lmesh)
bpy.context.collection.objects.link(lattice)
lattice.data.materials.append(M["resinRib"])
tr.append(lattice)
# (its thanks drawn into a little picture on a quad a hair proud of the tray (THANKS_PRINT), not kept as a mesh of letters: 1,400 triangles)
THANKS_PRINT = DecalAtlas("TrayThanksPrint", ppm=5000, size=(1024, 64))
tr.append(THANKS_PRINT.add(text("TillTrayThanks", "ありがとうございました", 0.0068, M["gilt"], P(0, 0.0027, FD / 2 + 0.0075), (0, 0, 0), JA, fit=TW2 - 0.075, res=8)))
THANKS_PRINT.finish()
for sx in (-1, 1):
    for sz in (-1, 1):
        tr.append(cyl(f"TillTrayFoot{sx}{sz}", 0.006, 0.0016, P(sx * (TW2 / 2 - 0.02), -0.0008, sz * (TD2 / 2 - 0.02)), M["rubber"], verts=16))
nodes.append(node("TillTray", tr))

# =====================================================================
# The cat's stand: a river stone, its top worn level, the cat (on its own red zabuton) sat up on it
# =====================================================================
cs = []
# (three subdivisions, smooth: four made it 1,280 triangles under a cat that hides most of it)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.0)
st = active()
SX, SZ, SY = 0.1, 0.135, 0.17
for vtx in st.data.vertices:
    x, y, z = vtx.co
    w = 1 + 0.07 * math.sin(x * 5.1 + y * 3.3) + 0.05 * math.sin(y * 7.7 - x * 2.1) + 0.03 * math.sin(z * 9 + x * 6)
    x, y = x * SX * w, y * SZ * w
    z = (min(z, 0.55) / 0.55 * 0.5 + 0.5) if z > -0.7 else 0.0
    vtx.co = (x, y, max(0.0, z) * SY)
finish(st, "CatStone", M["stone"])
bpy.ops.object.select_all(action="DESELECT"); st.select_set(True); bpy.context.view_layer.objects.active = st
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.cube_project(cube_size=0.4); bpy.ops.object.mode_set(mode="OBJECT")
smooth_angle(st, 70)
cs.append(st)
nodes.append(node("TillCatStand", cs))

# =====================================================================
# The money tree (発財樹, a pachira): three trunks braided together in a glazed red pot, its soil topped with pale pebbles, branching at the top
# into stems each holding a hand of five glossy leaflets; a red ribbon round the braid with a gold coin hanging from it
# =====================================================================
mtree = []
PR, PH2 = 0.055, 0.075
# (a pot widening up to its lip, 24 round as its rim is)
# (item 860: turned in clean quads, its outside, the top of its wall and its inside down past the soil (the soil closes it; its foot stands on
# the desk), 144 triangles: it was a cone cut out of another by a boolean, 188 triangles with fans and slivers where the cut met its rim)
_pb = bmesh.new()
_IN_FOOT = PH2 - 0.016                      # (the inside's foot: below the soil's top (PH2 - 0.012), hidden)
_ir = lambda y: (PR * 0.8 - 0.006) + (PR - 0.006 - (PR * 0.8 - 0.006)) * (y - 0.008) / PH2   # noqa: E731  (the inside's radius at y)
_prof = [(PR * 0.8, 0.0), (PR, PH2), (_ir(PH2), PH2), (_ir(_IN_FOOT), _IN_FOOT)]
_rgs = [[_pb.verts.new(P(r_ * math.cos(2 * math.pi * k / 24), y_, r_ * math.sin(2 * math.pi * k / 24))) for k in range(24)] for r_, y_ in _prof]
for a_, b_ in zip(_rgs, _rgs[1:]):
    for k in range(24):
        _pb.faces.new((a_[k], a_[(k + 1) % 24], b_[(k + 1) % 24], b_[k]))
for f_ in _pb.faces:
    f_.normal_update()
_pm = bpy.data.meshes.new("TreePot")
_pb.to_mesh(_pm)
_pb.free()
pot = bpy.data.objects.new("TreePot", _pm)
bpy.context.collection.objects.link(pot)
finish(pot, "TreePot", M["potGlaze"])
# (its faces outward: the outside's out from the axis, the inside's in toward it, the wall's top up)
for poly in pot.data.polygons:
    c_ = poly.center
    rad_ = Vector((c_.x, c_.y, 0.0))
    want = rad_ if poly.index < 24 else (Vector((0, 0, 1)) if poly.index < 48 else -rad_)
    if poly.normal.dot(want) < 0:
        poly.flip()
pot.data.update()
smooth_angle(pot, 40)
cyl_uv(pot)
mtree.append(pot)
# (its rim: a rolled lip round the top, open in the middle so the soil and pebbles show)
bpy.ops.mesh.primitive_torus_add(major_radius=PR - 0.003, minor_radius=0.0045, major_segments=24, minor_segments=6, location=P(0, PH2, 0))
mtree.append(finish(active(), "TreePotRim", M["potGlaze"]))
# (no foot ring under it: the one made was inside the pot's own solid base all round, 3 mm in from its edge and below its floor, never
# seen; 156 triangles and a material of its own for nothing)
mtree.append(cyl("TreeSoil", PR - 0.008, 0.004, P(0, PH2 - 0.012, 0), M["soil"], verts=24))
# (pale river pebbles over the soil: smooth, each its own size and squash and turn, three shades, packed round the trunks)
_pr = __import__("random").Random(7)
for i in range(30):
    a_ = i * 2.399
    rr = 0.014 + math.sqrt(i / 30) * (PR - 0.026)
    sz = 0.0042 + _pr.random() * 0.0028
    # (an icosahedron, squashed and half buried, smoothed: as round as ever, no poles (a UV sphere's were fans of eight), 20 faces not 64)
    bpy.ops.mesh.primitive_ico_sphere_add(radius=sz, subdivisions=0, location=P(rr * math.cos(a_), PH2 - 0.0095, rr * math.sin(a_)),
                                          rotation=(0, 0, _pr.random() * 6.28))
    pb = active(); pb.scale = (1 + _pr.random() * 0.5, 1, 0.55); apply_scale(pb)
    mtree.append(finish(pb, f"TreePebble{i}", M[("pebble", "pebble2", "pebble3")[i % 3]]))
# (a gold band round the pot's shoulder, and 發 in gold on its front)
mtree.append(cyl("TreePotBand", PR * 0.954 + 0.0008, 0.004, P(0, PH2 - 0.016, 0), M["coinGold"], verts=24, r2=PR * 0.965 + 0.0008))
mtree.append(DESK_PRINT.add(text("TreePotChar", "發", 0.034, M["coinGold"], P(0, PH2 * 0.45, PR * 0.895 + 0.0015), (math.pi / 2 - 0.13, 0, 0), HAN_, res=8)))


def leaflet(name, at, ang, L, W, droop, mat_):
    """one pachira leaflet: a flat card, its pointed oval the picture's alpha (item 99: it was a 4 x 2 grid of the oval, cupped and given a
    thickness, some forty triangles; two quads now, four), fanned out at `ang` from where it joins, arching down along its length, its UVs along it"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    NU = 2   # (two along its arch: bent once, smooth shaded)
    vs = []
    for i in range(NU + 1):
        t = i / NU
        y = -droop * t * t
        row = []
        for j in (0, 1):
            x, z = t * L, (j * 2 - 1) * W / 2
            row.append(bm.verts.new((x * math.cos(ang) - z * math.sin(ang) + at[0], -(x * math.sin(ang) + z * math.cos(ang)) - at[2], y + at[1])))
        vs.append(row)
    for i in range(NU):
        f = bm.faces.new([vs[i][0], vs[i + 1][0], vs[i + 1][1], vs[i][1]])
        for lp, uv in zip(f.loops, [(i / NU, 0), ((i + 1) / NU, 0), ((i + 1) / NU, 1), (i / NU, 1)]):
            lp[uvl].uv = uv
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    finish(o, name, mat_)
    for poly in o.data.polygons:
        poly.use_smooth = True
    return o


# (the braid: three trunks winding round each other as they rise from a swollen base, thinning, then each spreading out into its branch)
TB, TT_ = PH2 - 0.01, 0.2
for k in range(3):
    pts = []
    for j in range(15):
        t = j / 14
        y = TB + (TT_ - TB) * t
        a_ = k * 2.094 + t * 7.4
        rr = 0.0085 * (1 - 0.5 * t) + 0.004 * max(0.0, 1 - t * 6)
        pts.append((rr * math.cos(a_), y, rr * math.sin(a_)))
    ox, oz = math.cos(k * 2.094 + 0.5), math.sin(k * 2.094 + 0.5)
    pts += [(ox * 0.02, TT_ + 0.03, oz * 0.02), (ox * 0.045, TT_ + 0.06, oz * 0.045)]
    # (six round, two steps between its points: it was eight round and four, 1,024 triangles a trunk)
    tr_ = tube(f"TreeTrunk{k}", pts, 0.0055 - k * 0.0004, M["bark"], ring=1, steps=2)
    # (the trunk's bark wrapped round it: UVs up its length)
    bpy.ops.object.select_all(action="DESELECT"); tr_.select_set(True); bpy.context.view_layer.objects.active = tr_
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.cylinder_project(scale_to_bounds=True); bpy.ops.object.mode_set(mode="OBJECT")
    mtree.append(tr_)
    # (the swelling at the trunk's foot, where the three meet the soil)
    # (an icosphere: round without poles)
    bpy.ops.mesh.primitive_ico_sphere_add(radius=0.009, subdivisions=1, location=P(math.cos(k * 2.094) * 0.007, TB + 0.004, math.sin(k * 2.094) * 0.007))
    sw_ = active(); sw_.scale = (1, 1, 0.75); apply_scale(sw_)
    mtree.append(finish(sw_, f"TreeTrunkFoot{k}", M["bark"]))
    # (the stems off each branch, four to a branch, rising and arching out, each ending in a hand of five to seven leaflets)
    for h in range(4):
        b = h * 1.57 + k * 0.7
        sx, sz = ox * 0.045, oz * 0.045
        reach = 0.05 + (h % 2) * 0.012
        ex, ez = sx + math.cos(b) * reach, sz + math.sin(b) * reach
        ey = TT_ + 0.08 + ((h + k) % 3) * 0.014
        mtree.append(tube(f"TreeStem{k}{h}", [(sx, TT_ + 0.06, sz), (sx + math.cos(b) * reach * 0.4, ey + 0.012, sz + math.sin(b) * reach * 0.4), (ex, ey, ez)], 0.0011, M["stem"], ring=0, steps=3))  # (a millimetre thick: four-sided, three steps a span)
        nleaf = 5 + (h + k) % 3
        for f in range(nleaf):
            mid = (nleaf - 1) / 2
            fa = b + (f - mid) * (2.4 / nleaf)
            L = 0.05 - abs(f - mid) * 0.006
            mtree.append(leaflet(f"TreeLeaf{k}{h}{f}", (ex, ey + 0.002, ez), fa, L, L * 0.34, 0.012 + 0.004 * abs(f - mid),
                                 M["leaf"] if (k + h + f) % 3 else M["leaf2"]))
# (a red ribbon tied round the braid in a bow, its two tails hanging, and a gold coin hung from it)
bpy.ops.mesh.primitive_torus_add(major_radius=0.011, minor_radius=0.0028, major_segments=16, minor_segments=5, location=P(0, TB + 0.06, 0))
rb = active(); rb.scale = (1, 1, 1.6); apply_scale(rb)
mtree.append(finish(rb, "TreeRibbon", M["ribbonRed"]))
for sd in (-1, 1):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.0065, minor_radius=0.0018, major_segments=12, minor_segments=4,
                                     location=P(0.006 * sd, TB + 0.062, 0.0125), rotation=(math.pi / 2, 0.5 * sd, 0))
    lp_ = active(); lp_.scale = (1.4, 1, 0.7); apply_scale(lp_)
    mtree.append(finish(lp_, f"TreeRibbonLoop{sd}", M["ribbonRed"]))
mtree.append(tube("TreeRibbonTail", [(0.011, TB + 0.06, 0), (0.016, TB + 0.045, 0.004), (0.017, TB + 0.03, 0.006)], 0.0018, M["ribbonRed"], steps=3))
mtree.append(tube("TreeRibbonTail2", [(0.0, TB + 0.06, 0.012), (-0.004, TB + 0.045, 0.014), (-0.006, TB + 0.032, 0.015)], 0.0016, M["ribbonRed"], steps=3))
# (item 860: 16 round, 20 before (a coin 2.2 cm across))
coin = cyl("TreeCoin", 0.011, 0.002, P(0.018, TB + 0.022, 0.007), M["coinGold"], rot=(math.pi / 2, 0, 0.3), verts=16)
hole_ = box("ch", S(0.006, 0.006, 0.02), P(0.018, TB + 0.022, 0.007), M["coinGold"])
m_ = coin.modifiers.new("cut", "BOOLEAN"); m_.operation = "DIFFERENCE"; m_.object = hole_; m_.solver = "EXACT"
apply_mods(coin)
bpy.data.objects.remove(hole_)
mtree.append(coin)
nodes.append(node("TillMoneyTree", mtree))

# =====================================================================
# The carrier's scanner (item 1409, the owner's 「然後會問要不要刷載具，這再加入一下，這部份是兩台都可以用。」): a little desk scanner for both
# machines, on the stand's corner toward the customers: they hold their phone's barcode over it. A dark body, its top a little lower at the
# customers' side, a glass window let into a black frame (the game lights it: red as it looks, green as it's read), 掃描載具 before it to them,
# its lead down into a hole behind it. Low: the cashier's hand goes over it on its way to the change tray (register.tsx's WAY_Y)
# =====================================================================
sc = []
SW, SH, SD, SF = 0.066, 0.026, 0.07, 0.021        # its width, its height at the back, its depth, its height at the customers' side (-z)
bm = bmesh.new()
_c = 0.005                                         # (its corners cut across: an octagon from above)
_ring = [(-SW / 2 + _c, -SD / 2), (SW / 2 - _c, -SD / 2), (SW / 2, -SD / 2 + _c), (SW / 2, SD / 2 - _c), (SW / 2 - _c, SD / 2), (-SW / 2 + _c, SD / 2),
         (-SW / 2, SD / 2 - _c), (-SW / 2, -SD / 2 + _c)]
_top = lambda z: SF + (SH - SF) * (z + SD / 2) / SD  # noqa: E731
_lo = [bm.verts.new(P(x, 0.0, z)) for x, z in _ring]
_up = [bm.verts.new(P(x, _top(z) - 0.003, z)) for x, z in _ring]
_in = [bm.verts.new(P(x * 0.93, _top(z * 0.93), z * 0.93)) for x, z in _ring]
for k in range(8):
    n = (k + 1) % 8
    bm.faces.new((_lo[k], _lo[n], _up[n], _up[k]))
    bm.faces.new((_up[k], _up[n], _in[n], _in[k]))
# (its top in strips across it, none of them meeting in a point)
for q in ((0, 1, 2, 7), (7, 2, 3, 6), (6, 3, 4, 5)):
    bm.faces.new([_in[j] for j in q])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
me = bpy.data.meshes.new("ScannerBody")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("ScannerBody", me)
bpy.context.collection.objects.link(o)
sc.append(finish(o, "ScannerBody", M["scanner"], smooth_shade=False))
# (on its top, lying with its slope: the window's frame, its glass a hair over it, the words before it)
_tilt = math.atan2(SH - SF, SD)
def on_top(x, z, up):
    """a point `up` off the scanner's sloped top"""
    return P(x, _top(z) + up * math.cos(_tilt), z - up * math.sin(_tilt))
WIN, WZ = 0.042, 0.006
sc.append(box("ScannerFrame", S(WIN + 0.008, 0.0012, WIN + 0.008), on_top(0, WZ, 0.0005), M["slot"], rot=(-_tilt, 0, 0)))
bpy.ops.mesh.primitive_plane_add(size=WIN, location=on_top(0, WZ, 0.0014), rotation=(-_tilt, 0, 0))
sc.append(finish(active(), "ScannerGlass", M["scanGlass"], smooth_shade=False))
sc.append(DESK_PRINT.add(text("ScannerLabel", "掃描載具", 0.0098, M["white"], on_top(0, -0.0265, 0.0003), (_tilt, 0, math.pi), HAN_, res=8)))
sc.append(tube("ScannerCable", [(0.0, 0.009, SD / 2 - 0.002), (0.0, 0.0085, SD / 2 + 0.006), (0.0, 0.0, SD / 2 + 0.0095), (0.0, -0.01, SD / 2 + 0.0095)], 0.0024, M["cable"], steps=2))
sc.append(cyl("ScannerHole", 0.0062, 0.0008, P(0, 0.0004, SD / 2 + 0.0095), M["hole"], verts=12))
nodes.append(node("TillScanner", sc))

DESK_PRINT.finish()

# =====================================================================
# The gold ingot (元寶), as a shop in Japan sets one out: cast in one piece and polished, an oval boat whose rim rolls up high and round at its
# two ends, a smooth dome swelling from its middle; on a purple zabuton (座布団) with a gold tassel at each corner, on a small low stand of
# black lacquer edged in gold
# =====================================================================
ig = []
# (the stand: black lacquer, its top's edge a fine gold line, four short feet)
SW_, SD_, SH2 = 0.118, 0.092, 0.012
ig.append(box("IngotStand", S(SW_, SH2, SD_), P(0, 0.003 + SH2 / 2, 0), M["lacquer"], bev=0.0025))
ig.append(box("IngotStandRim", S(SW_ + 0.0006, 0.0012, SD_ + 0.0006), P(0, 0.003 + SH2 - 0.0016, 0), M["coinGold"], bev=0.0005))
for sx in (-1, 1):
    for sz in (-1, 1):
        ig.append(box(f"IngotStandFoot{sx}{sz}", S(0.01, 0.003, 0.01), P(sx * (SW_ / 2 - 0.008), 0.0015, sz * (SD_ / 2 - 0.008)), M["lacquer"], bev=0.0008))
# (the zabuton: a plump square of purple silk, its middle tufted, a gold tassel at each corner)
ZT = 0.003 + SH2
bpy.ops.mesh.primitive_cube_add(size=1, location=P(0, ZT + 0.007, 0))
zb = active()
zb.scale = S(0.106, 0.018, 0.082)
apply_scale(zb)
sd_ = zb.modifiers.new("s", "SUBSURF"); sd_.levels = 2   # (twice is round enough at ten centimetres: three times was 768 triangles)
apply_mods(zb)
for vt in zb.data.vertices:
    # (puffed: fullest in the middle, the edges pinched in, the very middle drawn down where it's tufted)
    x_, z_ = vt.co.x / 0.053, -vt.co.y / 0.041
    k_ = max(0.0, 1 - max(abs(x_), abs(z_)) ** 4)
    if vt.co.z > 0:
        vt.co.z += 0.0025 * k_ - 0.0018 * math.exp(-(x_ * x_ + z_ * z_) / 0.02)
finish(zb, "IngotCushion", M["zabuton"])
smooth_angle(zb, 70)
ig.append(zb)
# (a gold cord piping round the cushion's edge, and four little tufts sewn into its top)
_cw, _cd = 0.047, 0.036
_pts = []
for i in range(21):
    t_ = i / 20 * 2 * math.pi
    cx_, sy_ = math.cos(t_), math.sin(t_)
    # (a rounded square: a superellipse)
    _pts.append((math.copysign(abs(cx_) ** 0.5, cx_) * _cw, ZT + 0.0085, math.copysign(abs(sy_) ** 0.5, sy_) * _cd))
ig.append(tube("IngotCushionCord", _pts, 0.0016, M["coinGold"], steps=1))
for sx in (-1, 1):
    for sz in (-1, 1):
        bpy.ops.mesh.primitive_ico_sphere_add(radius=0.0018, subdivisions=1, location=P(sx * 0.016, ZT + 0.0135, sz * 0.012))
        ig.append(finish(active(), f"IngotTuft{sx}{sz}", M["coinGold"]))
for sx in (-1, 1):
    for sz in (-1, 1):
        cx_, cz_ = sx * 0.051, sz * 0.039
        # (a few millimetres across: an icosphere, no pole)
        bpy.ops.mesh.primitive_ico_sphere_add(radius=0.0021, subdivisions=1, location=P(cx_, ZT + 0.0045, cz_))
        ig.append(finish(active(), f"IngotTasselKnot{sx}{sz}", M["coinGold"]))
        # (the tassel lying out from the corner across the stand, flaring at its end)
        d_ = Vector((sx, -sz, 0)).normalized()
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.0026, radius2=0.0011, depth=0.009, location=Vector(P(cx_, ZT + 0.0016, cz_)) + d_ * 0.0055)
        tc_ = active()
        tc_.rotation_euler = (-d_).to_track_quat("Z", "Y").to_euler()
        ig.append(finish(tc_, f"IngotTassel{sx}{sz}", M["coinGold"]))
# (the ingot: one surface swept round it, its cross-section the same all the way round but stretched to an oval and taller toward the two
# ends: a flat foot, the outer wall swelling out, the rim rolled over and round, down the inner wall into the bowl's valley, then up over the
# dome to its crown. Smooth all over, so the lamps' gleam slides over it unbroken)
GY = ZT + 0.0165
IA, IB = 0.034, 0.0205                    # (the oval's half length and half width at the rim)


def isect(s_, h_):
    """the cross-section, as (how far out, 0..1 of the rim's oval; height), for a rim of height h_: from the foot's edge out and up the
    outer wall, over the rim, down the inner wall into the valley, up over the dome to the little ring at its crown (the owner's: a clean
    low mesh; it was twenty-two points, smoothed over, 7,216 triangles with a fan of 88 at its foot and crown). Thirteen, most of them round
    the rim's roll, which is what it's known by (eight left it a paper boat's sharp edge: the owner's way, looked at close before and
    after)"""
    return [(0.55, 0.0), (0.84, 0.0028), (0.97, 0.008), (1.025, 0.5 * h_), (1.02, 0.84 * h_), (0.95, 0.99 * h_), (0.86, 0.98 * h_),
            (0.77, 0.83 * h_), (0.68, 0.58 * h_ + 0.004), (0.56, 0.012), (0.44, 0.016), (0.3, 0.0232), (0.14, 0.0262)]


# (twenty-four round it: its foot and crown each closed by a ladder of quads, no fan into a point)
NT = 24
bm_ = bmesh.new()
rings = []
for i in range(NT):
    th = 2 * math.pi * i / NT
    c2 = math.cos(th) ** 2
    h_ = 0.0155 + 0.0135 * c2 ** 1.3          # (the rim low along the sides, high and full at the ends)
    row = []
    prof = isect(0, h_)
    for (sv, yv) in prof:
        # (toward the middle the oval rounds off, so the dome is round, not long)
        k = min(1.0, max(0.0, (sv - 0.38) / 0.3))
        k = k * k * (3 - 2 * k)
        ax = IB * 1.08 + (IA * (1 + 0.07 * c2) - IB * 1.08) * k
        row.append(bm_.verts.new(P(math.cos(th) * ax * sv, GY + yv, math.sin(th) * IB * sv)))
    rings.append(row)
nP = len(rings[0])
for i in range(NT):
    r0, r1 = rings[i], rings[(i + 1) % NT]
    for j in range(nP - 1):
        bm_.faces.new((r0[j], r1[j], r1[j + 1], r0[j + 1]))
ladder_fill(bm_, [rings[i][0] for i in range(NT)])
ladder_fill(bm_, [rings[i][-1] for i in range(NT)])
bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
me_ = bpy.data.meshes.new("IngotBody")
bm_.to_mesh(me_)
bm_.free()
fig = bpy.data.objects.new("IngotBody", me_)
bpy.context.collection.objects.link(fig)
# (a size bigger: the ingot fills its cushion)
for vt in fig.data.vertices:
    vt.co.x *= 1.2
    vt.co.y *= 1.2
    vt.co.z = GY + (vt.co.z - GY) * 1.2
finish(fig, "IngotBody", M["coinGold"])
for poly in fig.data.polygons:
    poly.use_smooth = True
ig.append(fig)
nodes.append(node("TillIngot", ig))

root = bpy.data.objects.new("TillDesk", None)
bpy.context.collection.objects.link(root)
parts = []
for i, (e, ps) in enumerate(nodes):
    e.parent = root
    parts += [e] + ps
if PREVIEW:
    # (laid out side by side for the picture only)
    for i, (e, _) in enumerate(nodes):
        e.location = ((i % 4 - 1.5) * 0.3, (i // 4) * 0.45, 0.0)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = (0.05, -0.75, 0.45)
    cam.rotation_euler = (Vector((0, 0.05, 0.05)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 40
    bpy.context.scene.camera = cam
    for loc, e in (((0.8, -1.2, 1.5), 300), ((-1.2, -0.5, 0.6), 100), ((0, 1.5, 1), 80)):
        L = bpy.data.objects.new("L", bpy.data.lights.new("L", "AREA"))
        L.data.energy = e
        L.data.size = 1.2
        L.location = loc
        L.rotation_euler = (Vector((0, 0, 0.1)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(L)
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.45, 0.4, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.5
    bpy.context.scene.world = world
    scene = bpy.context.scene
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            scene.render.engine = engine
            break
        except TypeError:
            continue
    scene.render.resolution_x, scene.render.resolution_y = 1280, 900
    scene.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
    for e, _ in nodes:
        e.location = (0, 0, 0)

os.makedirs(os.path.join(PROJECT, "public", "models"), exist_ok=True)
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "tillDesk.glb"), os.path.join(PROJECT, "blender", "tilldesk.blend"))
print("TILLDESK_DONE", len(parts), "parts")
