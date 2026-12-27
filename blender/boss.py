"""The owner (老闆), standing at his grill when the shop's shut: boss.glb, node "Boss", about 0.95 tall, facing +z three, resting on y 0.

Made as the cooks of Overcooked 2 are: a big round head set straight down on a plump body about as tall as the head is wide, rounding
off underneath (no legs, no feet), short round sleeves (item 1692; the crew's too, item 1729: common.sleeve), mitten hands (a plump paddle and a thumb). His face is the one on his picture
(ui/Avatar.tsx, role 'owner'); dressed as a Japanese cook: his head wrapped in an indigo tenugui, a white fish pressed on its front, knotted at the back,
its front edge rolled, a little brown hair at the sides and the nape; round-cornered glasses over small dark eyes, short thick brows, a round
button nose, a moustache and a smile, ears, a pencil behind his right one; a white kappōgi crossed at the front over an indigo under-collar,
a little gold fish pinned to his chest, indigo trousers and a navy apron (前掛け) with 日式烤魚 on it in white, its cream cord tied in a bow at
his left, a blue-striped hand towel tucked in at his right. Kept light in geometry, the cloth and hair given their look by painted
textures (the tenugui's fish, the cotton's weave, the indigo's dye, the hair's strands).
- his hands are separate nodes (BossHandL, BossHandR) so the game can move them, and so are the tongs and the fan he picks up
  (BossTongs, BossFan: hidden till he holds them).

Run:
    blender -b --factory-startup --python blender/boss.py -- <project path> [preview.png]

The staff are made by the same script, the boss's figure dressed for their job: CREW=<variant> writes crew_<variant>.glb (the same node
names, so the game moves them as it moves him), no moustache, pencil or gold pin:
- chef: a cook in the white kappōgi and a white tenugui cap, the navy apron with 日式烤魚 and a towel at the cord
- chefF: the same for a woman, her hair long under the cap and tied over a shoulder
- server: an indigo samue, a white hachimaki round the head (its knot and ends at the back), the hair over the crown, a short dark apron
- serverF: a kimono of deep plum with a gold obi, the hair put up in a bun with a red comb, no apron
- stock: work clothes of khaki green, a white hachimaki, no apron
- stockF: the same for a woman, her hair long under the band and tied over a shoulder
- yukata: a man after his bath (item 1244): an indigo yukata with fine pale pinstripes, a narrow mustard kaku-obi, no apron, no band (the hair
  over the crown), a white towel round his neck, its ends down his front
- yukataF: a woman after her bath: an indigo yukata with white 麻の葉, a wide coral obi with a bow at the back, her hair in a bun, the same towel
- manager: the manager (掌櫃, 番頭, item 1549): a merchant's striped kimono (唐桟: pale tan and indigo lines in pairs down a dark brown) to the
  ankles, a black collar over a pale under-collar, a narrow dark kaku-obi, the navy 前掛け with 日式烤魚 on it, no band (the hair over the crown)
- managerF: the same for a woman, her hair in a bun high at the back with the comb, her obi a little wider, in mustard
- courier: whoever brings a supplier's boxes (item 1977): a work jacket, its shoulders a shade deeper over a white piping, trousers darker still, a
  peaked cap with a cream patch on its front, a white towel round his neck and white cotton gloves; his cloth and his cap painted in greys, for the
  game to colour as his firm's van is (its pieces' names: BossBody, BossArm*, BossTenugui, BossTenuguiBand, BossCapPeak)
- part: a part-timer (工讀生, item 2029): the shop's T-shirt in a young leaf's green, its short sleeves turned up, a white fish in a ring on its back and a
  small one on the chest, a beginner's 若葉 name card on the other side; jeans turned up over canvas shoes, a short navy apron, a white towel round the neck,
  a dotted bandana folded into a band round his head, his hair standing up behind as he slept on it
- partF: the same for a woman, her hair in a high tail behind, tied in yellow
Their hair, lock by lock as their portraits have it, and what's tied round it are crewhair.py's (item 1924); his own is here.
Hair and skin are painted light (CrewHair, CrewSkin) for the game to tint per person; the glasses are kept for it to show or hide.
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
import wardrobe  # noqa: E402
import crewhair  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
CREW = os.environ.get("CREW")
WEAR = {None: "boss", "chef": "cap", "chefF": "cap", "server": "band", "serverF": "bun", "stock": "band", "stockF": "band", "yukata": "hair", "yukataF": "bun",
        "manager": "hair", "managerF": "bun", "courier": "cap", "part": "band", "partF": "band"}[CREW]
FEMALE = CREW in ("chefF", "serverF", "stockF", "yukataF", "managerF", "partF")
# (whose clothes: a woman stock keeper's his (item 1924: both sexes were one figure, a man's); item 2029: the part-timers' the one T-shirt)
WEARS = {"stockF": "stock", "partF": "part"}.get(CREW, CREW)
PART = WEARS == "part"
CAPPED = WEAR in ("boss", "cap")
NOAPRON = WEARS in ("serverF", "stock", "yukata", "yukataF", "courier")
YUKATA = CREW in ("yukata", "yukataF")
# (item 1549: the manager's kimono, to his ankles as a yukata is, the trousers its cloth, no hem at the waist; his apron over it)
MANAGER = CREW in ("manager", "managerF")
KIMONO = YUKATA or MANAGER


def P(x, y, z):
    return (x, -z, y)


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def active():
    return bpy.context.view_layer.objects.active


# (low, by the owner's rule for every figure (2,000 to 3,500 triangles a person, outline and all): no ball more than 24 round, none shut
# with a fan into a pole; each ball, tube and turned piece given the fewest it needs to read at the size it's seen)
def ring_ball(radius=1.0, segs=12, rings=6, location=(0, 0, 0)):
    """a ball made of rings round its axis (Blender's z, three's y), as a UV sphere is, but its two ends shut with ladders of quads, not
    fans into a pole; `segs` round it (no more than 24), `rings` bands from its foot to its top; u round it and v up it as a UV sphere's
    are (so a picture laid on one still fits). Made the active object at `location`, as the primitive is"""
    segs = min(24, segs)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    lat = [-math.pi / 2 + math.pi * k / rings for k in range(1, rings)]
    rows = [[bm.verts.new((radius * math.cos(t) * math.cos(2 * math.pi * i / segs), radius * math.cos(t) * math.sin(2 * math.pi * i / segs),
                           radius * math.sin(t))) for i in range(segs)] for t in lat]

    def uvof(i, k):
        return (i / segs, (lat[k] + math.pi / 2) / math.pi)
    for k in range(len(rows) - 1):
        for i in range(segs):
            f = bm.faces.new((rows[k][i], rows[k][(i + 1) % segs], rows[k + 1][(i + 1) % segs], rows[k + 1][i]))
            for lp, (ii, kk) in zip(f.loops, ((i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1))):
                lp[uvl].uv = uvof(ii, kk)
    for k in (0, len(rows) - 1):
        for f in ladder_fill(bm, rows[k]):
            for lp in f.loops:
                lp[uvl].uv = uvof(rows[k].index(lp.vert), k)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Ball"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("Ball", me); bpy.context.collection.objects.link(o)
    o.location = location
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    return o


def disc(name, at, n, r, mat, segs=6):
    """a flat round dot (a glint, a pin's eye) on the surface at `at` facing out along `n`: `segs` round, shut by a ladder (no fan)"""
    n = Vector(n).normalized()
    a = n.cross(Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((1, 0, 0))).normalized()
    b = n.cross(a)
    bm = bmesh.new()
    ring = [bm.verts.new(P(*(Vector(at) + (a * math.cos(2 * math.pi * i / segs) + b * math.sin(2 * math.pi * i / segs)) * r))) for i in range(segs)]
    ladder_fill(bm, ring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    # (facing out: its normal along n)
    if (o.data.polygons[0].normal.dot(Vector(P(*n)))) < 0:
        for poly in o.data.polygons:
            poly.flip()
    return fin(o, name, mat)


bpy.ops.wm.read_factory_settings(use_empty=True)
M = {
    "skin": pbr("BossSkin", lin("#d99a68"), rough=0.6),
    "cheek": pbr("BossCheek", lin("#ee8a78"), rough=0.6),
    "hair": pbr("BossHair", lin("#5a3a2a"), rough=0.6),
    "brow": pbr("BossBrow", lin("#3a2418"), rough=0.6),
    "coat": pbr("BossCoat", lin("#f7f3ea"), rough=0.75),
    "collar": pbr("BossCollar", lin("#d8cfbd"), rough=0.7),
    "red": pbr("BossRed", lin("#c4442f"), rough=0.6),
    "apron": pbr("BossApron", lin("#1e2a48"), rough=0.85),
    "cord": pbr("BossCord", lin("#e8dcc0"), rough=0.7),
    "band": pbr("BossBand", lin("#fbf8f2"), rough=0.6),
    "dark": pbr("BossDark", lin("#1c1410"), rough=0.4),
    "white": pbr("BossWhite", lin("#ffffff"), rough=0.3),
    "frame": pbr("BossFrame", lin("#2a1e18"), rough=0.4),
    "mouth": pbr("BossMouth", lin("#5a2018"), rough=0.6),
    "shoe": pbr("BossShoe", lin("#3a2a20"), rough=0.6),
    "print": pbr("BossPrint", lin("#f4efe2"), rough=0.7),
    "fan": pbr("BossFanPaper", lin("#f6efe0"), rough=0.7),
    "bamboo": pbr("BossBamboo", lin("#c8a86a"), rough=0.6),
}
# ---- painted textures: the look of the cloth and hair, so the shapes can stay simple
_n = 256
_u, _v = grid01(_n)
_rng = np.random.default_rng(7)
_grain = _rng.random((_n, _n)).astype(np.float32)
# (item 1784, the owner's 「老闆的貼圖有點不協調」: the cloths' weave and dye at this share of what they were. This 256-pixel tile is laid on
# the body four or five times its size, so its threads and its grain were blotches a centimetre or two across: with the creases over them,
# the coat read as a photograph's cotton on a toon figure. Faint now, the colour a clean block from a step away; the normal map's twill
# (_body_normals) the cloth's feel up close)
WEAVE = 0.4


def _weave(base, k=0.05, lines=96):
    """a cloth's colour with its weave: fine crossing threads and a little unevenness of the dye"""
    k = k * WEAVE
    w = 0.5 + 0.5 * np.sin(_u * lines * 2 * np.pi) * np.sin(_v * lines * 2 * np.pi)
    t = 1.0 + (w - 0.5) * k + (_grain - 0.5) * k * 0.8
    return (np.array(base, np.float32)[None, None, :] * t[..., None]).clip(0, 1).astype(np.float32)


def _weave_k(k=0.05, lines=96):
    """the weave alone (a factor about 1) to lay over a picture already painted, as _weave lays it over a plain colour"""
    k = k * WEAVE
    w = 0.5 + 0.5 * np.sin(_u * lines * 2 * np.pi) * np.sin(_v * lines * 2 * np.pi)
    return (1.0 + (w - 0.5) * k + (_grain - 0.5) * k * 0.8)[..., None].astype(np.float32)


def _weave_at(base, w, h, k=0.05, lines=96):
    """the same weave at w x h pixels (its threads as fine one way as the other)"""
    u = np.tile((np.arange(w) + 0.5) / w, (h, 1))
    v = np.tile(((np.arange(h) + 0.5) / h)[:, None], (1, w))
    g = np.random.default_rng(11).random((h, w)).astype(np.float32)
    k = k * WEAVE
    wv = 0.5 + 0.5 * np.sin(u * lines * 2 * np.pi) * np.sin(v * lines * (h / w) * 2 * np.pi)
    t = 1.0 + (wv - 0.5) * k + (g - 0.5) * k * 0.8
    return (np.array(base, np.float32)[None, None, :] * t[..., None]).clip(0, 1).astype(np.float32)


# (the tenugui: indigo, white dots in rows, each row offset half a step (豆絞り), a soft edge to each dot as dye would give)
_du, _dv = (_u * 24) % 1.0, (_v * 12) % 1.0
_row = np.floor(_v * 12) % 2
_du = (_du + 0.5 * _row) % 1.0
_dot = np.clip(1.3 - np.hypot(_du - 0.5, (_dv - 0.5) * 0.9) / 0.2, 0, 1)
_tg = _weave((0.16, 0.22, 0.42), 0.08)
_tgCap = _tg.copy()
# (plain indigo for the roll and the knot; the cap's own cloth, with the fish pressed on it, is made once its front is found)
M["tenugui"] = pbr("BossTenugui", (1, 1, 1), tex=image("boss_tenugui", _tg.astype(np.float32)), rough=0.8)
# (the kappōgi's cotton: white with its weave, a faint shade down the folds)
COAT = {"server": (0.2, 0.25, 0.4), "serverF": (0.42, 0.14, 0.24), "stock": (0.42, 0.44, 0.3), "yukata": (0.17, 0.23, 0.35), "yukataF": (0.17, 0.23, 0.35),
        "manager": (0.3, 0.22, 0.17), "managerF": (0.3, 0.22, 0.17), "courier": (0.86, 0.86, 0.86), "part": (0.53, 0.66, 0.27)}.get(WEARS, (0.96, 0.94, 0.9))
_ct = _weave(COAT, 0.06)
# (item 793, the owner's 「這些花紋可以加入到員工或是客人的衣服上」 with his sheet of the Edo patterns: the kimono 七宝 (cream rings a quarter
# over each other, a four-petalled flower in each, on the plum: it had little pink sakura), the samue the striped blocks (pale lines in their
# rhombi on the indigo: it had a kasuri grid); each over its weave, the tile's repeat whole round it)
if CREW == "serverF":
    _ct = (edo_pattern("shippou", 256, 256, 256 / 5, COAT, (0.93, 0.86, 0.78), lw=1.1) * _weave_k(0.06)).clip(0, 1).astype(np.float32)
if CREW == "server":
    _ct = (edo_pattern("blocks", 256, 256, 256 / 4, COAT, (0.74, 0.78, 0.88), lw=0.9, stripes=3) * _weave_k(0.06)).clip(0, 1).astype(np.float32)
if CREW == "yukata":
    # (item 1244: a man's yukata, fine pale pinstripes down the indigo, a thin one between each pair of thick ones)
    _ph = np.mod(_u * 24, 1.0)
    _st = np.clip((0.07 - np.abs(_ph - 0.5)) * 14, 0, 1) * 0.6
    _ct = (np.array(COAT, np.float32)[None, None, :] * (1 - _st[..., None]) + np.array((0.8, 0.84, 0.92), np.float32)[None, None, :] * _st[..., None]) * _weave_k(0.06)
if MANAGER:
    # (item 1549: the manager's kimono a merchant's 唐桟 stripes: a pale tan line and a thin indigo one in pairs down the dark brown)
    _ph = np.mod(_u * 20, 1.0)
    _s1 = np.clip((0.045 - np.abs(_ph - 0.3)) * 22, 0, 1)
    _s2 = np.clip((0.03 - np.abs(_ph - 0.38)) * 30, 0, 1)
    _ct = (np.array(COAT, np.float32)[None, None, :] * (1 - _s1 - _s2)[..., None] + np.array((0.62, 0.5, 0.36), np.float32)[None, None, :] * _s1[..., None]
           + np.array((0.2, 0.24, 0.36), np.float32)[None, None, :] * _s2[..., None]) * _weave_k(0.06)
if CREW == "yukataF":
    # (item 1244: a woman's yukata, white 麻の葉 over the indigo)
    _ct = (edo_pattern("asanoha", 256, 256, 256 / 8, COAT, (0.9, 0.92, 0.95), lw=1.0) * _weave_k(0.06)).clip(0, 1).astype(np.float32)
_ct = _ct.clip(0, 1).astype(np.float32)
# (item 1784: no more the faint shade in nine stripes round him "down the folds": broad bands round the coat, not where its folds are (those
# are the normal map's and _body_height's))


CREASE_TINT = (1.0, 0.9, 0.62)
# (item 1784, the owner's 「老闆的貼圖有點不協調」: the creases painted at this share of their depth: with the folds' shade painted over them
# (below) a crease was up to two fifths darker, grey streaks down a white back the sleeves didn't have)
CREASE = 0.35


def _creases(c, specs, u, v):
    """the cloth's creases (the owner's: the kappōgi wants its folds): each (u0, v0, u1, v1, width, depth) a fold from one point to the other on
    the body's picture (u round it from the front, wrapping; v up it, the body from 0.11 to 0.355), a shadow down one side of its line and a
    little light along the other, both fading toward its ends; painted on the body's own picture at its size (u, v its pixels'), the shadow
    going cool, its red down more than its blue (CREASE_TINT) (item 408, the owner's 「老闆衣服背後髒髒的?」: painted on the 256-pixel cotton
    and blown up four times by the nearest pixel, the creases' edges went in steps; and a warm white only darker reads as dirt)"""
    shade = np.zeros_like(u)
    for (u0, v0, u1, v1, w, d) in specs:
        du = ((u - u0 + 0.5) % 1.0) - 0.5
        dv = v - v0
        ex, ey = ((u1 - u0 + 0.5) % 1.0) - 0.5, v1 - v0
        L = math.hypot(ex, ey)
        tx, ty = ex / L, ey / L
        along = du * tx + dv * ty
        across = -du * ty + dv * tx
        t = np.clip(along / L, 0, 1)
        taper = np.where((along > 0) & (along < L), np.sin(np.pi * t) ** 0.7, 0)
        dark = np.where(across < 0, smooth(w, 0, -across), 0) * d * CREASE
        light = np.where(across > 0, smooth(w * 0.5, 0, across), 0) * d * 0.35 * CREASE
        shade += (light - dark) * taper
    s = np.clip(shade, -0.25, 0.12)[..., None]
    k = np.where(s < 0, 1 + s * np.array(CREASE_TINT, np.float32), 1 + s)
    return (c * k).clip(0, 1).astype(np.float32)


_W = 0.30 / 1.64     # (the apron's ties round the waist, where the cloth gathers: the cord's top edge)
_CB = _W - 0.011     # (the cord's foot: it's 0.018 high)
CREASES = [
    # (behind (item 408): the cloth taken in by the cord in a few short soft pleats just over it and under it, each its own, spread along it
    # and leaning a little apart, each starting under the cord's paint; and from either shoulder blade one long faint drape toward the small of
    # the back, stopping short of the cord (they were eight hard lines from the one point at the ties, deep and dark: a stain, the owner's
    # 「老闆衣服背後髒髒的?」))
    (0.432, _W - 0.006, 0.420, _W + 0.048, 0.013, 0.10), (0.474, _W - 0.006, 0.468, _W + 0.062, 0.014, 0.11),
    (0.522, _W - 0.006, 0.528, _W + 0.056, 0.014, 0.11), (0.566, _W - 0.006, 0.578, _W + 0.044, 0.013, 0.10),
    (0.452, _CB + 0.006, 0.444, 0.137, 0.012, 0.09), (0.503, _CB + 0.006, 0.506, 0.135, 0.012, 0.09), (0.551, _CB + 0.006, 0.560, 0.138, 0.012, 0.09),
    (0.37, 0.30, 0.45, 0.215, 0.03, 0.06), (0.63, 0.30, 0.55, 0.215, 0.03, 0.06),
    # (down the sides from under the arms)
    (0.22, 0.345, 0.27, 0.2, 0.022, 0.13), (0.27, 0.33, 0.31, 0.22, 0.018, 0.1), (0.78, 0.345, 0.73, 0.2, 0.022, 0.13), (0.73, 0.33, 0.69, 0.22, 0.018, 0.1),
    # (across the chest along the crossed front, and a few short gathers at the hem)
    (0.1, 0.345, 0.03, 0.27, 0.018, 0.11), (0.9, 0.345, 0.97, 0.27, 0.018, 0.11),
    (0.15, 0.118, 0.16, 0.155, 0.014, 0.09), (0.32, 0.118, 0.33, 0.15, 0.014, 0.09), (0.68, 0.118, 0.67, 0.15, 0.014, 0.09), (0.85, 0.118, 0.84, 0.155, 0.014, 0.09),
]
# (the creases are painted on the body's own picture, at its size: see _coat)
M["coat"] = pbr("BossCoat", (1, 1, 1), tex=image(f"{CREW or 'boss'}_cotton", _ct.astype(np.float32)), rough=0.75)
if CREW:
    # (the cap's tenugui white, a band's white; the collar a shade of the coat, the kimono's white)
    _tg = _weave((0.95, 0.94, 0.9), 0.06)
    _tgCap = _tg.copy()
    if CREW == "courier":
        # (item 1977: his cap's six panels sewn, a darker line down each seam; grey, for the game's colour)
        _cs = np.abs(np.mod((np.arange(256) + 0.5) / 256 * 6, 1.0) - 0.5) / 6 * 256
        _tgCap = _weave((0.9, 0.9, 0.9), 0.05) * (1 - 0.32 * np.clip(1.6 - _cs, 0, 1))[None, :, None]
    if PART:
        # (item 2029: the bandana's knot behind, its own cloth)
        _tg = _weave(crewhair.BANDANA, 0.06)
    M["tenugui"] = pbr("BossTenugui", (1, 1, 1), tex=image(f"{CREW}_tenugui", _tg.astype(np.float32)), rough=0.8)
    M["collar"] = pbr("BossCollar", lin({"serverF": "#f4efe2", "server": "#2a3350", "stock": "#5a5c40", "yukata": "#e6e1d2", "yukataF": "#e6e1d2", "manager": "#231d19",
                                         "managerF": "#231d19", "courier": "#8d8d8d", "part": "#6c8a30"}.get(WEARS, "#d8cfbd")), rough=0.7)
    M["skin"] = pbr("CrewSkin", lin("#f0d8c4"), rough=0.6)
# (indigo cloth for the trousers and a deeper navy for the apron, both dyed a touch unevenly)
PANTS = {"server": (0.17, 0.21, 0.35), "serverF": (0.36, 0.11, 0.2), "stock": (0.2, 0.2, 0.18), "yukata": (0.17, 0.23, 0.35), "yukataF": (0.17, 0.23, 0.35),
         "manager": (0.3, 0.22, 0.17), "managerF": (0.3, 0.22, 0.17), "courier": (0.4, 0.4, 0.42), "part": (0.3, 0.41, 0.58)}.get(WEARS, (0.2, 0.25, 0.4))
APRON = {"server": (0.16, 0.1, 0.07)}.get(CREW, (0.12, 0.16, 0.28))
_pt = _weave(PANTS, 0.1)
if KIMONO:
    _pt = _ct.copy()
if CREW == "serverF":
    # (the kimono under the obi the same 七宝 as over it, a shade deeper (item 793))
    _pt = (edo_pattern("shippou", 256, 256, 256 / 5, PANTS, (0.86, 0.78, 0.7), lw=1.1) * _weave_k(0.1)).clip(0, 1).astype(np.float32)
M["pants"] = pbr("BossPants", (1, 1, 1), tex=image(f"{CREW or 'boss'}_indigo", _pt), rough=0.85)
M["apron"] = pbr("BossApron", (1, 1, 1), tex=image(f"{CREW or 'boss'}_navy", _weave(APRON, 0.12, 128)), rough=0.85)
# (hair: brown with strands combed down from the crown, lighter and darker by turns. Item 1734, the owner's 「模型頭髮的細節都需要提高，
# 目前都太死板，然後老闆應該是微捲髮」: it was one smooth shell, straight stripes on it; now locks side by side round the head (common's
# hair_picture: each rounded, a dark groove between two, fine strands down it, a broken band of sheen across them), their folds in the light
# by a normal map of their own (packed beside it in the figure's atlas of normals); his a little curly (each lock waving side to side up
# it), the staff's straight. The staff's light, for the game to colour each one's (CrewHair, by their vertices), his his own brown)
# (item 1784, the owner's 「老闆的貼圖有點不協調」 and his earlier 「髮絲不順」: his locks waved a third of their width seven times up his head,
# each its own way, so two side by side made dark eyes and swirls; now a fifth of their width four times, each nearly as its neighbours
# (scatter), the hair combed back in soft waves. Their grooves lighter and their relief gentler too (common.hair_picture; the normals 1.6,
# they were 2.5))
# (item 1924: the crew's eleven broad locks side by side, each of their own locks painted with one of them: crewhair.picture)
_hsh, _hht = hair_picture(512, 256, locks=32, wave=0.2, waves=4, seed=5, sheen=0.56, scatter=0.3) if CREW is None else crewhair.picture()
_hn = image(f"{CREW or 'boss'}_hair_normal", normals_of(_hht, 1.6), data=True)
M["hair"] = (pbr("CrewHair", lin("#3a2a20"), tex=image(f"{CREW}_hair", np.repeat(_hsh[..., None], 3, -1)), nrm=_hn, rough=0.5) if CREW else
             pbr("BossHair", (1, 1, 1), tex=image("boss_hair", (np.array([0.36, 0.23, 0.16], np.float32)[None, None, :] * _hsh[..., None]).clip(0, 1).astype(np.float32)),
                 nrm=_hn, rough=0.6))
# (the cook's trousers: a small grey-and-charcoal check, its squares square round the body)
_n = 512
_u, _v = grid01(_n)
_ck = ((np.floor(_u * 72) + np.floor(_v * 72)) % 2)[..., None]
_ck = None
parts = []


def fin(o, name, mat, smooth=True):
    o.name = name
    o.data.materials.clear()
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = smooth
    parts.append(o)
    return o


def tube(name, pts, r, mat, cyclic=False, most=None):
    """a round tube through points given in three's frame: four-sided (it's thin, and smooth shading rounds it), six-sided when it's
    thick; a long run taken at no more than `most` of its points (a closed loop 12, an open run 5, unless told)"""
    cd = bpy.data.curves.new(name, "CURVE"); cd.dimensions = "3D"; cd.bevel_depth = r; cd.bevel_resolution = 0 if r < 0.02 else 1
    most = most or (12 if cyclic else 5)
    if len(pts) > most:
        k = len(pts) if cyclic else len(pts) - 1
        m = most if cyclic else most - 1
        pts = [pts[min(len(pts) - 1, round(i * k / m)) % len(pts)] for i in range(most)]
    sp = cd.splines.new("POLY"); sp.points.add(len(pts) - 1); sp.use_cyclic_u = cyclic
    for spt, q in zip(sp.points, pts):
        spt.co = (*P(*q), 1)
    # (a thin one's ends left open: under 8 mm across nobody sees into it, and its caps were a fifth of its faces)
    cd.use_fill_caps = not cyclic and r >= 0.008
    o = bpy.data.objects.new(name, cd); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return fin(active(), name, mat)


def ribbon(name, pts, outs, width, thick, mat, closed=False):
    """a flat band of cloth through points (three's frame) lying on a surface whose outward normals are `outs`: `width` across it, `thick`
    off the surface, its edges eased; `closed`: its underside too (hanging free, seen from below)"""
    bm = bmesh.new()
    rows = []
    n = len(pts)
    for i, (q, o) in enumerate(zip(pts, outs)):
        t = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        o = o.normalized()
        side = t.cross(o).normalized()
        row = []
        for (a, b) in ((-0.5, 0.0), (-0.47, 1.0), (0.47, 1.0), (0.5, 0.0)):
            row.append(bm.verts.new(P(*(q + side * width * a + o * thick * b))))
        rows.append(row)
    for i in range(n - 1):
        for k in range(4 if closed else 3):
            bm.faces.new((rows[i][k], rows[i][(k + 1) % 4], rows[i + 1][(k + 1) % 4], rows[i + 1][k]))
    bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return fin(o, name, mat)


# ---- the body: short and plump, turned on a lathe; its top a low dome the head sits down into
# (its foot shut by a ladder, its top left open up inside the head; as few rings as hold its round)
PROFILE = [(0.0, 0.0), (0.008, 0.08), (0.03, 0.155), (0.07, 0.21), (0.17, 0.2546), (0.24, 0.262),
           (0.39, 0.225), (0.44, 0.19), (0.47, 0.14)]
# (stood up taller: the body about as tall as the head is wide, as Overcooked's cooks are)
BH = 1.24
DY = 0.5 * (BH - 1)
PROFILE = [(y * BH, r) for (y, r) in PROFILE]
# (where the jacket's hem comes down to, over the trousers)
HEM = 0.17 * BH


def rb(y):
    """the body's radius at height y"""
    for (y0, r0), (y1, r1) in zip(PROFILE[1:], PROFILE[2:]):
        if y0 <= y <= y1:
            return r0 + (r1 - r0) * (y - y0) / (y1 - y0)
    return PROFILE[1][1] if y < PROFILE[1][0] else 0.0


def on_body(x, y, out=0.0):
    """the point on the front of the body at (x, y), out along it"""
    r = rb(y)
    z = math.sqrt(max(r * r - x * x, 0.0))
    n = Vector((x, 0, z)).normalized() if r > 0 else Vector((0, 1, 0))
    return Vector((x, y, z)) + n * out


def lathe(name, profile, mat, seg=14, a0=0.0, a1=2 * math.pi, shut=False):
    """a piece turned round the body's axis through `profile` (height, radius), `seg` round it; `shut` closes its first ring with a ladder"""
    seg = max(6, seg)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    full = abs(a1 - a0 - 2 * math.pi) < 1e-6
    n = seg if full else seg + 1
    rings = []
    for (y, r) in profile:
        ring = []
        for i in range(n):
            a = a0 + (a1 - a0) * i / seg
            ring.append(bm.verts.new(P(math.sin(a) * r, y, math.cos(a) * r)))
        rings.append(ring)
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % n
            vs = [rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]]
            try:
                f = bm.faces.new(vs)
            except ValueError:
                continue
            # (u round it, v up it, to the same scale: a pattern on it comes out square)
            y0, y1 = profile[j][0], profile[j + 1][0]
            for lp, uv in zip(f.loops, ((i / seg, y0 / 1.64), ((i + 1) / seg, y0 / 1.64), ((i + 1) / seg, y1 / 1.64), (i / seg, y1 / 1.64))):
                lp[uvl].uv = uv
    if shut and full:
        for f in ladder_fill(bm, rings[0][::-1]):
            for lp in f.loops:
                lp[uvl].uv = (rings[0].index(lp.vert) / seg, profile[0][0] / 1.64)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return fin(o, name, mat)


# (the trousers below, the jacket from just under its hem up, the two overlapping)
body = lathe("BossPants", [q for q in PROFILE[1:] if q[0] <= HEM + 0.04], M["pants"], seg=9)
lathe("BossBody", [(y, r + (0.006 if y < HEM + 0.04 else 0.0)) for (y, r) in PROFILE[1:] if y >= HEM - 0.03], M["coat"], seg=9)

# ---- the head: a big ball, set down on the body
C = Vector((0.0, 0.68 + DY, 0.0))
R = 0.27
# (the owner's head 22 round, the staff's 20: what of it the tenugui, the hair and the body hide is culled at the end)
# (the owner's lean head (the owner's: his head 300 to 500 triangles): 16 round, 9 rings; the staff's as before)
ring_ball(radius=R, segs=16, rings=8, location=P(*C))
head = fin(active(), "BossHead", M["skin"])


def on_head(x, y, out=0.0):
    """the point on the front of the head at (x, y) (x, y measured from the head's middle), out along it; and its normal"""
    z = math.sqrt(max(R * R - x * x - y * y, 0.0))
    n = Vector((x, y, z)).normalized()
    return C + n * (R + out), n


def head_at(a, e, out=0.0):
    """the point on the head at bearing a (round from +z, toward +x) and elevation e"""
    n = Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
    return C + n * (R + out)


# (his hair: only what shows under the tenugui, short at the sides and the nape; a light shell, its strands painted)
# (item 1924: under a young man's crown of locks (crewhair) shaved close, and none of it up there: 1.2 cm thick and all over the head, it came
# through the locks' flats behind)
SHORT = CREW is not None and not CAPPED
HT = 0.006 if SHORT else 0.012
# (16 round by 8 as the head is, its points straight out from the head's: its flats never dip in among the head's (they did, the skin
# poking through it in diamonds))
# (item 1924: of the crew, a man's: a woman's, to her jaw, is crewhair's)
ring_ball(radius=R + HT, segs=16, rings=8, location=P(*C))
hair = active()
bm = bmesh.new(); bm.from_mesh(hair.data)
# (cut clean with planes, not face by face, so its edges are smooth lines: off in front of the ears, off under the tenugui's edge, and a
# nape line, higher at the sides than at the back)

for co, no in ((Vector(P(0, 0, 0.055)), Vector(P(0, 0, 1))),                     # (nothing in front of the ears)
               (Vector(P(0, 0.08 if SHORT else 0.17, 0)), Vector(P(0, 1, 0))),       # (nothing over the crown: the tenugui's there, or its locks)
               (Vector(P(0, -0.15, -R)), Vector(P(0, -1, 0.4)).normalized())):  # (the nape, rising toward the ears)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=True)  # (the shell's own frame: its middle at the head's)
bm.to_mesh(hair.data); bm.free()
fin(hair, "BossHair", M["hair"])
# (item 1734: its edge cut into locks (common.scallop), the sides' and the nape's; his curling out a little at their tips, from under his
# tenugui's band; the edge under the cap or the crown's hair (over the head's middle 0.1 up) left as it was)
scallop(hair, Vector(P(*C)), drop=0.014 if CREW is None else 0.011, out=0.006 if CREW is None else 0.002, keep_y=C.y + (0.07 if SHORT else 0.1))
if FEMALE:
    parts.remove(hair)
    bpy.data.objects.remove(hair)
#: (item 1568) the owner's hair over his crown, under his tenugui: its edge (y over the head's middle, along its front z) at NIGHT_EDGE[0]
#: + NIGHT_EDGE[1] z: his hairline 1.9 cm over the tenugui's edge in front (the forehead between, as it is under the tenugui), 2.1 at his
#: sides, 6 at the back (where the tenugui comes lower)
NIGHT_EDGE = (0.15, 0.08)
#: (item 1677, the owner's 「然後老闆沒戴頭巾是有點捲毛。」) his hair over his crown a little curly: NIGHT_CURL `lobes` soft locks round it
#: in two staggered rows (the lower row's over the hairline, scalloped down `drop` between its points (m), the upper row's between them),
#: standing up off it by `rise` (m); `segs` round (24) and `rows` from its crown to its hairline; each lock a C of a curl painted on it
#: (boss_hair_curl). Put on over him from his head's middle, as big as it was at its least (R + HT * 1.3) and bigger at its locks: the
#: tenugui's tied on over it of a morning pressed (game/staff/bossBand's BAND_ON.press) to go under it, its flats never through it
NIGHT_CURL = dict(lobes=8, segs=24, rows=6, top=0.22, drop=0.016, rise=0.010)
if CREW is None:
    # (item 1568, the owner's 「睡覺如果有更衣，頭巾要拆下」: his tenugui comes off of a night with his clothes (the game hides it then, and shows
    # this); its edge where it was (NIGHT_EDGE), a little fuller than the shell round his sides as the crew's crowns are)
    _nc = NIGHT_CURL
    _r0 = R + HT * 1.3
    _segs, _rows, _lob = _nc["segs"], _nc["rows"], _nc["lobes"]

    def _edge_phi(th):
        # (from his crown, where the sphere of _r0 meets NIGHT_EDGE's plane at bearing th: r cos(phi) = e0 + e1 r sin(phi) cos(th))
        a, b = NIGHT_EDGE[1] * math.cos(th), NIGHT_EDGE[0] / _r0
        return math.acos(b / math.sqrt(1 + a * a)) - math.atan(a)

    def _lobe(th, shift=0.0):
        # (1 at a lock's middle, 0 between two: the lower row's middles at the front and every 1/lobes round, the upper row's between)
        return math.cos(_lob / 2 * th + shift) ** 2
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    grid = []
    for k in range(_rows):
        f = k / (_rows - 1)
        row = []
        for i in range(_segs):
            th = 2 * math.pi * i / _segs
            pe = _edge_phi(th) + (_nc["drop"] / _r0) * _lobe(th)
            ph = _nc["top"] + (pe - _nc["top"]) * f
            # (the upper row's locks over rows 1..2, the lower's over 3..4; the crown's ring and the hairline's a little up at the lower's)
            up = ((_lobe(th, math.pi / 2) if 0 < k < _rows // 2 else _lobe(th) if _rows // 2 <= k < _rows - 1 else 0.6 * _lobe(th) - 0.15)
                  * _nc["rise"] * (0.5 if k == 0 else 1.0))
            n = Vector((math.sin(ph) * math.sin(th), math.cos(ph), math.sin(ph) * math.cos(th)))
            row.append(bm.verts.new(P(*(C + n * (_r0 + up)))))
        grid.append(row)

    def _uv(i, k):
        return (i / _segs, 1 - k / (_rows - 1))
    for k in range(_rows - 1):
        for i in range(_segs):
            j = (i + 1) % _segs
            fc = bm.faces.new((grid[k][i], grid[k + 1][i], grid[k + 1][j], grid[k][j]))
            for lp, (ii, kk) in zip(fc.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                lp[uvl].uv = _uv(ii, kk)
    # (its crown shut with a ladder of quads across, no fan: item 12's rule)
    for fc in ladder_fill(bm, grid[0]):
        for lp in fc.loops:
            lp[uvl].uv = _uv(grid[0].index(lp.vert), 0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # (outward: its faces' normals away from his head's middle)
    _cP = Vector(P(*C))
    if sum((fc.calc_center_median() - _cP).dot(fc.normal) for fc in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new("BossHairNight"); bm.to_mesh(me); bm.free()
    night = bpy.data.objects.new("BossHairNight", me); bpy.context.collection.objects.link(night)
    # (its picture: the hair's brown, each lock's middle lighter and the cusps between them darker, a C of a curl on each lock)
    _cw, _ch = 256, 128
    _cu, _cv = np.meshgrid((np.arange(_cw) + 0.5) / _cw, (np.arange(_ch) + 0.5) / _ch)
    _th = _cu * 2 * np.pi
    _kk = (1 - _cv) * (_rows - 1)
    _low = (_kk >= _rows // 2 - 0.5)
    _lb = np.where(_low, np.cos(_lob / 2 * _th) ** 2, np.cos(_lob / 2 * _th + np.pi / 2) ** 2)
    _shade = 0.8 + 0.3 * _lb
    # (a curl's C: round each lock's middle, 0.3 of the way out, open toward his face's side of it)
    _cell = _lob / (2 * np.pi) * _th + np.where(_low, 0.5, 0.0)
    _cx = (_cell % 1.0) - 0.5
    _rowmid = np.where(_low, (_rows - 1) * 0.75, (_rows - 1) * 0.3)
    _cy = (_kk - _rowmid) / (_rows - 1) * 2.2
    _rad = np.sqrt(_cx ** 2 + _cy ** 2)
    _ang = np.arctan2(_cy, _cx)
    # (a dark C, three quarters of a ring open toward its lower right, and a hook of a smaller one inside it on the other side: a curl;
    # a soft light on its lock's upper side)
    _open = np.clip((np.cos(_ang - 2.4) + 0.62) / 0.25, 0, 1)
    _hook = np.clip(1 - np.abs(np.hypot(_cx - 0.04, _cy + 0.03) - 0.11) / 0.04, 0, 1) * np.clip((np.cos(_ang + 0.7) + 0.1) / 0.25, 0, 1)
    _ring = np.maximum(np.clip(1 - np.abs(_rad - 0.24) / 0.045, 0, 1) * _open, _hook)
    _shade = _shade * (1 - 0.5 * _ring)
    _shade = _shade + 0.16 * np.clip(1 - np.hypot(_cx + 0.1, _cy - 0.16) / 0.12, 0, 1)
    _curl = (np.array([0.36, 0.23, 0.16], np.float32)[None, None, :] * _shade[..., None]).astype(np.float32)
    M["hairCurl"] = pbr("BossHairCurl", (1, 1, 1), tex=image("boss_hair_curl", np.clip(_curl, 0, 1)), rough=0.6)
    fin(night, "BossHairNight", M["hairCurl"])
# (sideburns down in front of the ears)
for sd in (-1, 1):
    q = head_at(sd * math.radians(76), -0.05, 0.004)
    ring_ball(radius=1, segs=4, rings=3, location=P(*q))
    o = active(); o.scale = (0.016, 0.02, 0.045)
    fin(o, f"BossSideburn{sd}", M["hair"])

# ---- the face (the owner's, Overcooked's way: bold features that read from above, and an expression for every mood): the eyes, their
# glints, the brows, the mouth (every shape of it), a woman's lashes and the blush all painted on one patch laid over the face's front (a
# few quads following the head), its picture painted by the game (scene/faceSheet: a sheet of expressions, the patch's UVs slid from one to
# the next); the glasses another patch standing off the face, their frames painted, see-through between. Only the nose, the moustache and
# the ears are shapes of their own.
EY = 0.015
FACE_X, FACE_Y0, FACE_Y1 = 0.16, -0.17, 0.13      # (the face patch: across, and from the chin to under the brow of the cap; scene/faceSheet.ts)
GLASS_X, GLASS_DY = 0.165, 0.07                     # (the glasses' patch: across, and up and down from the eyes' line)
_blank = np.ones((8, 8, 3), np.float32)
M["face"] = pbr("BossFace", (1, 1, 1), tex=image(f"{CREW or 'boss'}_face", _blank), rough=0.6)
M["glasspic"] = pbr("BossGlassPic", (1, 1, 1), tex=image(f"{CREW or 'boss'}_glasses", _blank), rough=0.4)


def head_patch(name, x0, x1, y0, y1, out, cols, rows, mat, u1=1.0, v1=1.0):
    """a patch laid over the head's front (x, y from its middle), `out` off it, `cols` by `rows` quads; its UVs from the top left (as a
    picture's), across `u1` and down `v1` of its picture"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    grid = [[bm.verts.new(P(*on_head(x0 + (x1 - x0) * i / cols, y1 - (y1 - y0) * j / rows, out)[0])) for i in range(cols + 1)] for j in range(rows + 1)]
    at = {grid[j][i]: (i, j) for j in range(rows + 1) for i in range(cols + 1)}
    for j in range(rows):
        for i in range(cols):
            f = bm.faces.new((grid[j][i], grid[j + 1][i], grid[j + 1][i + 1], grid[j][i + 1]))
            for lp in f.loops:
                ii, jj = at[lp.vert]
                lp[uvl].uv = (u1 * ii / cols, 1 - v1 * jj / rows)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    mid = o.data.polygons[len(o.data.polygons) // 2]
    if mid.normal.dot(mid.center - Vector(P(*C))) < 0:
        o.data.flip_normals()
    return fin(o, name, mat)


# (the face: a frame of the sheet's four by two, 8 mm off the head (its quads' middles sag toward it: never into it))
head_patch("BossFace", -FACE_X, FACE_X, FACE_Y0, FACE_Y1, 0.008, 4, 3, M["face"], 0.25, 0.5)
# (the glasses: their frames painted, standing off the face; the arms back to the ears thin tubes)
head_patch("BossGlass", -GLASS_X, GLASS_X, EY - GLASS_DY, EY + GLASS_DY, 0.03, 4, 2, M["glasspic"])
for sd in (-1, 1):
    # (item 1924: the crew's from the frame itself (0.6 cm off it, they hung by it), in under the locks before a man's ear)
    tube(f"BossGlassArm{sd}", [on_head(sd * (0.147 if CREW else 0.155), EY + 0.02, 0.028)[0],
                               head_at(sd * math.radians(74 if CREW and not FEMALE else 84), math.asin((EY + 0.02) / R), 0.012)], 0.0045, M["frame"])
# (a round nose, half again as big (the owner's), a little rosy)
M["nose"] = pbr("BossNose" if not CREW else "CrewNose", lin("#e0946a") if not CREW else lin("#f2c8b6"), rough=0.6)
p, n = on_head(0.0, -0.045, 0.014) if not CREW else on_head(0.0, -0.04, 0.006)
ring_ball(radius=0.052 if not CREW else 0.033, segs=6, rings=4, location=P(*p))
fin(active(), "BossNose", M["nose"])
# (the owner's moustache: big, two wings curling up at their tips, standing off the face (the game bobs it as he talks and breathes))
for sd in ((-1, 1) if not CREW else ()):
    tube(f"BossMoustache{sd}", [on_head(sd * (0.012 + 0.07 * u), -0.094 + 0.006 * math.sin(math.pi * u) + 0.034 * u ** 2.5, 0.016)[0]
                                for u in [k / 3 for k in range(4)]], 0.019, M["hair"], most=4)
# (ears: an ear's shape (item 1753, the owner's: 「應該是要有耳朵的形狀」, after item 1683 made them round discs, which read as a disc and
# not an ear): seen from the side broad and round at the top and back, narrowing to a lobe below, its front edge straight down the cheek
# where it grows from the head; standing off the head more at the back than at the front; a rolled rim (the helix) round a bowl sunk in it
# (the concha), the bowl toward the front and down, where the ear opens. Four rings of the outline (16 points, the ear's own shape, not a
# circle): its foot sunk in the head, the rim's outer edge, its lip (curled in over the bowl), the bowl's floor shut with a ladder; 55 quads,
# 110 triangles an ear, no fan into a point; the bowl (inside the lip) in the nose's rosier skin, its own mesh BossEarIn. Its top no
# higher than the round ones' were (the tenugui's edge over it), its lobe 2 cm lower)
EAR_LINE = [(0.020, 0.024), (0.012, 0.036), (0.000, 0.042), (-0.014, 0.041), (-0.026, 0.034), (-0.033, 0.022), (-0.035, 0.008),
            (-0.032, -0.006), (-0.025, -0.019), (-0.016, -0.031), (-0.006, -0.040), (0.006, -0.044), (0.016, -0.040), (0.021, -0.028),
            (0.022, -0.012), (0.022, 0.006)]   # (forward, up) about the ear's middle: front-top, over the top, down the back, the lobe, up the front
EAR_AT = (-0.015, -0.017)                       # (its middle: a little behind the head's, below the eyes' line)
# (the lip and the bowl: their size in the outline's and their middles in it; toward the front, so the rim's a C: 1.5 cm over the top and down
# the back, 5 mm at the front where it meets the head, the lobe below solid)
EAR_LIP, EAR_LIP_AT, EAR_BOWL, EAR_BOWL_AT = 0.66, (0.008, -0.002), 0.42, (0.010, -0.004)


def ear_mesh(name, sd, part):
    """one ear's, `part` 'rim' (its foot, the rim's outside and its lip, in the skin) or 'bowl' (inside the lip down to the floor, in the
    nose's rosier skin: an ear's inside is pinker, and the bowl reads as a bowl from across the shop, not only in the light)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    f_lo, f_hi = min(p[0] for p in EAR_LINE), max(p[0] for p in EAR_LINE)

    def surf(f, u):
        return math.sqrt(max(R * R - f * f - u * u, 0.0))

    def ring(scale, mid, out):
        pts = []
        for f, u in EAR_LINE:
            f2, u2 = mid[0] + (f - mid[0]) * scale, mid[1] + (u - mid[1]) * scale
            back = (f_hi - f2) / (f_hi - f_lo)                        # (0 at the front edge, 1 at the back)
            ff, uu = EAR_AT[0] + f2, EAR_AT[1] + u2
            pts.append((Vector(P(sd * (surf(ff, uu) + out(back)), C.y + uu, ff)), (f2 - f_lo) / (f_hi - f_lo), (u2 + 0.05) / 0.1))
        return pts
    rings = [ring(1.0, (0.0, 0.0), lambda b: -0.004),                        # (its foot, in the head)
             ring(1.0, (0.0, 0.0), lambda b: 0.016 + 0.018 * b),             # (the rim's outer edge: past the hair, further at the back)
             ring(EAR_LIP, EAR_LIP_AT, lambda b: 0.022 + 0.018 * b),   # (its lip, curled in over the bowl)
             ring(EAR_BOWL, EAR_BOWL_AT, lambda b: 0.015 + 0.006 * b)]      # (the bowl's floor: over the hair (HT), 0.7 to 1.9 cm under the lip)
    vs = [[bm.verts.new(p) for p, _, _ in rg] for rg in rings]
    uv = {v: (a, b) for rg, row in zip(rings, vs) for v, (_, a, b) in zip(row, rg)}
    n = len(EAR_LINE)
    for k in ((0, 1) if part == 'rim' else (2,)):
        for i in range(n):
            bm.faces.new((vs[k][i], vs[k][(i + 1) % n], vs[k + 1][(i + 1) % n], vs[k + 1][i]))
    if part == 'bowl':
        ladder_fill(bm, vs[-1])
    bm.verts.ensure_lookup_table()
    for v in [v for v in bm.verts if not v.link_faces]:
        bm.verts.remove(v)
    for f in bm.faces:
        for lp in f.loops:
            lp[uvl].uv = uv[lp.vert]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    # (facing out of the head: its outermost face's normal away from the head's middle)
    top = max(o.data.polygons, key=lambda pl: abs(pl.center.x))
    if (top.normal.x > 0) != (sd > 0):
        o.data.flip_normals()
    return fin(o, name, M["skin"] if part == 'rim' else M["nose"])


# (a woman's under her hair, as in her portrait: none made)
for sd in () if FEMALE else (-1, 1):
    ear_mesh(f"BossEar{sd}", sd, 'rim')
    ear_mesh(f"BossEarIn{sd}", sd, 'bowl')

# ---- the tenugui: indigo with a white fish pressed on the front (押花), wrapped over the crown like a cap down to the brow, its front edge rolled, knotted at the back with
# its two corners sticking out
BE = math.asin(0.12 / R)
# (item 1731, the owner's 「老闆頭巾給些厚度」: his cap out a size from his head (3 cm off it, was 2.2), its edge on the line his folded band
# is tied along (below), hidden inside the band)
OWN_BAND = WEAR == "boss"
CAP_OFF = 0.03 if OWN_BAND else 0.022
ring_ball(radius=R + CAP_OFF, segs=16, rings=8, location=P(*C))
cap = active()
bm = bmesh.new(); bm.from_mesh(cap.data)
gone = []
for f in bm.faces:
    c = f.calc_center_median()
    x, y, z = c.x, c.z, -c.y
    # (down to the brow at the front, lower over the ears and the back)
    edge = (R + 0.02) * math.sin(BE) - 0.07 * max(0.0, -z / (R + 0.02))
    if y < edge:
        gone.append(f)
bmesh.ops.delete(bm, geom=gone, context="FACES")


def band_e(a):
    """the elevation of the cap's edge, where its band is tied, at bearing a (round from the front toward +x): at the brow in front, lower
    over the ears and the back"""
    return math.asin(max(-0.9, ((R + 0.02) * math.sin(BE) - 0.07 * max(0.0, -math.cos(a))) / (R + 0.02)))


if OWN_BAND:
    # (item 1731: its edge's points (the faces were kept whole, so its edge went round in steps of the ball's rings, 12 cm apart) moved up or
    # down the ball onto the band's line, so the band hides it all the way round)
    for v in bm.verts:
        if v.is_boundary:
            x, y, z = v.co.x, v.co.z, -v.co.y
            a, e = math.atan2(x, z), band_e(math.atan2(x, z))
            rr = R + CAP_OFF
            v.co = Vector(P(rr * math.sin(a) * math.cos(e), rr * math.sin(e), rr * math.cos(a) * math.cos(e)))
# (where on its picture the front of the crown falls, for the fish)
uvl = bm.loops.layers.uv.active
front = Vector(P(0, math.sin(0.72), math.cos(0.72)))
# (the front of the crown by its bearing, straight over the nose (the face's nearest to it sat half a column to one side, the fish with it):
# ring_ball's u round from Blender's +x, the front a quarter turn back from it)
u0 = 0.75
v0 = (0.72 + math.pi / 2) / math.pi
bm.to_mesh(cap.data); bm.free()


def fish_mask(x, y):
    """a fish pressed in white (押花) in its own frame (nose at -x, about 1 long): its body, tail, fins, eye, gill and a line down its side left
    in the cloth's indigo, as a stencil leaves them"""
    t = (x + 0.5)
    half = 0.2 * np.sin(np.pi * np.clip(t / 0.85, 0, 1)) ** 0.75
    body = (t > 0) & (t < 0.85) & (np.abs(y) < half)
    tail = (t >= 0.78) & (t < 1.05) & (np.abs(y) < (t - 0.78) * 1.25 + 0.02) & ~((t > 0.98) & (np.abs(y) < (t - 0.98) * 3))
    dorsal = (t > 0.3) & (t < 0.62) & (y > 0) & (y < half + 0.07 * np.sin(np.pi * (t - 0.3) / 0.32))
    belly = (t > 0.45) & (t < 0.62) & (y < 0) & (-y < half + 0.04 * np.sin(np.pi * (t - 0.45) / 0.17))
    white = body | tail | dorsal | belly
    eye = np.hypot(t - 0.12, y - 0.04) < 0.028
    gill = np.abs(np.hypot(t - 0.05, y) - 0.17) < 0.012
    gill &= (t > 0.15) & (np.abs(y) < 0.14)
    # (and a fine line down its side, from the gill to the tail)
    line = (t > 0.22) & (t < 0.8) & (np.abs(y - 0.01 * np.sin(t * 9)) < 0.008)
    return (white & ~eye & ~gill & ~line).astype(np.float32)


# (the picture's pixels round the front, in the fish's frame: across is round the head at that height, up is over it, scaled so the fish
# isn't stretched; about 0.75 of a radian long)
lat = (v0 - 0.5) * math.pi
_fu, _fv = grid01(512)
fx = ((_fu - u0 + 0.5) % 1.0 - 0.5) * 2 * math.pi * math.cos(lat) / 0.75
fy = (_fv - v0) * math.pi / 0.75
mask = fish_mask(-fx, fy) * (0.0 if CREW else 1.0)
# (soft at its edge, as a print on cloth)
mask = 0.25 * mask + 0.75 * np.clip((mask + np.roll(mask, 1, 0) + np.roll(mask, -1, 0) + np.roll(mask, 1, 1) + np.roll(mask, -1, 1)) / 5, 0, 1)
_cap = np.repeat(np.repeat(_tgCap, 2, 0), 2, 1) * (1 - mask[..., None]) + np.array([0.94, 0.92, 0.86], np.float32) * mask[..., None]
M["tenuguiCap"] = pbr("BossTenuguiFish", (1, 1, 1), tex=image("boss_tenugui_fish", _cap.astype(np.float32)), rough=0.8)
fin(cap, "BossTenugui", M["tenuguiCap"])
if CREW:
    # (item 1924: the crew's a dome with its edge folded up in a band, as their portraits': crewhair's)
    parts.remove(cap)
    bpy.data.objects.remove(cap)
# (item 1731, the owner's 「老闆頭巾給些厚度」: his cap's edge was a round 4-sided roll 1.3 cm thick sunk half into the cap, and the cap a skin
# on his head: no thickness to it. Now a band of the cloth folded over on itself, round his head on the cap's edge: 3.6 cm high, 1.5 cm thick
# (4.1 cm off his head at its fullest, the cap's edge inside it), a fold down its middle (its outside two rounded bands, the crease between
# them a little in); 16 round, 7 to its section, every face a quad (112). Its picture the plain indigo's, along it and across)
BAND_RC = R + 0.032
BAND_SEC = [(0.006, -0.018), (0.009, -0.009), (0.0065, 0.0), (0.009, 0.009), (0.006, 0.018), (-0.006, 0.017), (-0.006, -0.017)]
BAND_N = 16
if OWN_BAND:
    _bb = bmesh.new()
    _buv = _bb.loops.layers.uv.new()

    def _band_at(a):
        e = band_e(a)
        return Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
    _rings = []
    for i in range(BAND_N):
        a = 2 * math.pi * i / BAND_N
        n = _band_at(a)
        t = (_band_at(a + 0.01) - _band_at(a - 0.01)).normalized()
        up = n.cross(t).normalized()
        if up.y < 0:
            up = -up
        _rings.append([_bb.verts.new(P(*(C + n * (BAND_RC + o) + up * u))) for (o, u) in BAND_SEC])
    for i in range(BAND_N):
        for k in range(len(BAND_SEC)):
            i2, k2 = (i + 1) % BAND_N, (k + 1) % len(BAND_SEC)
            f = _bb.faces.new((_rings[i][k], _rings[i2][k], _rings[i2][k2], _rings[i][k2]))
            for lp, (ii, kk) in zip(f.loops, ((i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1))):
                # (inside the picture: the game packs every picture of a figure in one sheet (atlasMerge), so a UV past 1 reads the next
                # picture over (u ran to 3: half the band came out the kappogi's white))
                lp[_buv].uv = (0.02 + 0.96 * ii / BAND_N, 0.02 + kk / len(BAND_SEC) * 0.25)
    bmesh.ops.recalc_face_normals(_bb, faces=_bb.faces)
    _bm_ = bpy.data.meshes.new("BossTenuguiRoll"); _bb.to_mesh(_bm_); _bb.free()
    _bo = bpy.data.objects.new("BossTenuguiRoll", _bm_); bpy.context.collection.objects.link(_bo)
    fin(_bo, "BossTenuguiRoll", M["tenugui"])
# (item 1731: the knot on his band behind, out from it (the band 4.1 cm off his head), a size up, as a thick cloth's knot is)
if OWN_BAND:
    kp = head_at(math.pi, band_e(math.pi), BAND_RC - R + 0.024)
    ring_ball(radius=0.034, segs=6, rings=4, location=P(*kp))
    k_ = active(); k_.scale = (1.5, 0.95, 1.05)
    fin(k_, "BossKnot", M["tenugui"])
    for k, sd in enumerate((-1, 1)):
        pts, outs = [], []
        for i in range(4):
            t = i / 3
            # (item 1731, the owner's 「頭巾有Bug記得要調一下」 (a shot from behind him: the knot a little block low on his hair, apart from the
            # band, its two ends flared out in a V standing off his hair): from under the knot on his band straight down the back of his head,
            # a little apart, lying on his hair (1.2 cm off his head; their underside 4 mm over it), 12 cm long)
            q = head_at(math.pi + sd * (0.06 + 0.1 * t), band_e(math.pi) - 0.17 - 0.33 * t, 0.016)
            pts.append(q); outs.append((q - C).normalized())
        # (item 1731: his own ends the cloth's thickness (1.2 cm, its underside shut): they were a lid of 6 mm open beneath)
        ribbon(f"BossKnotEnd{k}", pts, outs, 0.045, 0.012, M["tenugui"], closed=True)
else:
    # (item 1924) the crew's hair, their cap or band and its knot
    # (item 2029: a part-timer's tie the yellow of the beginner's mark on their card)
    M["comb"] = pbr("CrewComb", lin("#f0be32" if PART else "#b8261c"), rough=0.3)
    M["band"] = pbr("CrewBand", (1, 1, 1), tex=image(f"{CREW}_band", crewhair.bandana_picture() if PART else crewhair.band_picture(WEAR == "band")), rough=0.8)
    crewhair.dress(CREW, C, R, P, fin, {"hair": M["hair"], "cord": M["comb"], "cap": M["tenuguiCap"], "band": M["band"], "knot": M["tenugui"]}, ring_ball, ribbon)

# ---- the kappōgi's collar: wide flat bands crossed left over right on the chest (右前: the left side's over, from his left shoulder, +x, down to
# his right), lying on it; the indigo under-collar at the neck
def body_out(q):
    return Vector((q.x, 0, q.z)).normalized() + Vector((0, 0.35, 0))


under = [on_body(-0.1 + 0.1 * u, 0.43 + DY - 0.11 * u, 0.002) for u in [k / 2 for k in range(3)]]
ribbon("BossCollarUnder", under, [body_out(q) for q in under], 0.05, 0.008, M["collar"])
over = [on_body(0.1 - 0.24 * u, 0.43 + DY - 0.19 * u, 0.008) for u in [k / 2 for k in range(3)]]
ribbon("BossCollarOver", over, [body_out(q) for q in over], 0.055, 0.008, M["collar"])
neck = [on_body(-0.08 + 0.16 * u, 0.44 + DY - 0.055 * (1 - abs(2 * u - 1)), 0.001) for u in [k / 2 for k in range(3)]]
ribbon("BossCollarUnderNeck", neck, [body_out(q) for q in neck], 0.03, 0.006, M["pants"])
# (the jacket's hem: a band standing a hair proud of the trousers all round; the cord pressed round the waist, its bow at his left)
lathe("BossHem", [(HEM - 0.012, rb(HEM - 0.012) + 0.009), (HEM + 0.016, rb(HEM + 0.016) + 0.002)], M["coat"], seg=9)
BELT = 0.235 * BH
lathe("BossCord", [(BELT - 0.009, rb(BELT - 0.009) + 0.01), (BELT + 0.009, rb(BELT + 0.009) + 0.01)], M["cord"], seg=9)
ba = math.radians(60)
bc = Vector((math.sin(ba) * (rb(BELT) + 0.02), BELT, math.cos(ba) * (rb(BELT) + 0.02)))
side_ = Vector((math.cos(ba), 0, -math.sin(ba)))
for sd in (-1, 1):
    tube(f"BossCordBow{sd}", [bc + side_ * sd * 0.03 * math.sin(math.pi * u) + Vector((0, 0.022 * math.sin(2 * math.pi * u), 0)) * sd
                              for u in [k / 2 for k in range(3)]], 0.007, M["cord"])
    tube(f"BossCordTail{sd}", [bc + side_ * sd * 0.012 * u + Vector((0, -0.05 * u, 0.01 * u)) for u in (0, 1)], 0.006, M["cord"])
if CREW in ("serverF", "yukataF"):
    # (the kimono's obi: a wide gold band round the waist, a little proud)
    M["obi"] = pbr("CrewObi", lin("#d8a840"), rough=0.5)
    lathe("BossObi", [(BELT - 0.06, rb(BELT - 0.06) + 0.004), (BELT - 0.055, rb(BELT - 0.055) + 0.014), (BELT + 0.055, rb(BELT + 0.055) + 0.014),
                      (BELT + 0.06, rb(BELT + 0.06) + 0.004)], M["obi"], seg=9)
    M["obijime"] = pbr("CrewObijime", lin("#c8302a"), rough=0.5)
    tube("BossObiCord", [Vector((math.sin(2 * math.pi * i / 9) * (rb(BELT) + 0.019), BELT, math.cos(2 * math.pi * i / 9) * (rb(BELT) + 0.019))) for i in range(6)],
         0.006, M["obijime"], cyclic=True, most=6)
    # (the taiko knot: a block on her back, its edges rounded off (a box, its corners bevelled once))
    if CREW == "serverF":
        bpy.ops.mesh.primitive_cube_add(size=1, location=P(0, BELT + 0.03, -(rb(BELT) + 0.035)))
        o = active(); o.scale = (0.24, 0.07, 0.17)
    else:
        # (the yukata's bow: a flat butterfly of the obi on her back, not a taiko's block)
        bpy.ops.mesh.primitive_cube_add(size=1, location=P(0, BELT + 0.01, -(rb(BELT) + 0.042)))
        o = active(); o.scale = (0.26, 0.11, 0.06)
    bpy.ops.object.transform_apply(scale=True)
    bv = o.modifiers.new("b", "BEVEL"); bv.width = 0.022; bv.segments = 1
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="b")
    fin(o, "BossObiKnot", M["obi"])
# (the apron (前掛け): navy, from the cord down over his front nearly to the ground, a little proud of him; 日式烤魚 on it in white)
AP = [(y, rb(y) + 0.015) for y in (0.04, HEM, BELT - 0.004)]
if CREW == "server" or PART:
    # (shorter: to the knee, as a server's is; item 2029: and a part-timer's, tied round the waist)
    AP = [(y, rb(y) + 0.015) for y in (0.09, HEM, BELT - 0.004)]
AP_A = math.radians(68)
ap = lathe("BossApron", AP, M["apron"], seg=6, a0=-AP_A, a1=AP_A)
# (its picture over the whole of it: across its width, up its height (a pixel as wide as it's tall), so the letters written into it are sharp)
AP_W, AP_H = 2 * AP_A * (rb(0.15) + 0.015), AP[-1][0] - AP[0][0]
for lp in ap.data.uv_layers.active.data:
    lp.uv = (lp.uv.x, (lp.uv.y * 1.64 - AP[0][0]) / AP_H)
for poly in ap.data.polygons:
    if poly.normal.dot(Vector((poly.center.x, poly.center.y, 0))) < 0:
        poly.flip()
# (the letters in white on it, as they were (the font's at the size they stood, a little above its middle): the letters made as a mesh once,
# each of its triangles filled into the picture, the mesh let go: two letters were five hundred triangles)
# (item 1708, the owner's 「貼圖品質要再提升」; item 1711, 「並把日式烤魚的圍裙增加細緻度，並把字換成居酒屋」: drawn at four times the pixels it has
# in the body's picture across it (it was 512 across, taken into the body's picture a pixel at a time by the nearest: its letters' edges
# stepped and blurred both), and taken down into it 4 by 4 samples a pixel (the body's picture's _apron_into); its lines, its letters, its
# stitches all drawn at their own width, softened at their edges a sample wide)
APR = 4
_aw = APR * round(1024 * AP_A / math.pi)
_ah = max(64, round(_aw * AP_H / AP_W))
_ppm = _aw / AP_W
# (its canvas: a plain weave, coarser and stronger than the coat's cotton, its threads about 2.4 of the body's pixels apart; and a slub here and
# there along the weft)
_ap = _weave_at(APRON, _aw, _ah, 0.16, 160)
_ap = _ap * (1 + 0.05 * np.sin(np.tile((np.arange(_ah, dtype=np.float32) + 0.5)[:, None], (1, _aw)) * 0.9 + np.random.default_rng(5).random((_ah, 1)).astype(np.float32) * 6))[..., None]
if CREW in (None, "chef", "chefF"):
    # (item 793, and the owner's 「老闆的也行」: the navy dyed with 青海波, its waves a shade lighter than the ground, the letters over them)
    # (at 9 across, its lines a 0.9 px half width and 1.6 times the navy, they were all but lost on the apron at the game's distance: 7 across,
    # 1.3 px (of 512), 2.2 times; item 1711: drawn at 4 times the pixels, its lines with them)
    _ap = (_ap * edo_pattern("seigaiha", _aw, _ah, _aw / 7, (1.0, 1.0, 1.0), (2.2, 2.1, 1.9), lw=1.3 * _aw / 512)).clip(0, 1).astype(np.float32)
_AX = np.tile((np.arange(_aw, dtype=np.float32) + 0.5), (_ah, 1))
_AY = np.tile((np.arange(_ah, dtype=np.float32) + 0.5)[:, None], (1, _aw))


def _ap_line(d, hw):
    """a line `hw` (metres) half wide `d` (metres) off it, softened a sample wide at its edge"""
    return np.clip((hw - np.abs(d)) * _ppm + 0.5, 0, 1)


def _ap_paint(mask, col):
    global _ap
    m = np.clip(mask, 0, 1)[..., None]
    _ap = _ap * (1 - m) + np.asarray(col, np.float32) * m


# (where each pixel is on it, in metres: in from its left and right edges, up from its hem, down from its top)
_dl, _dr = _AX / _ppm, (_aw - _AX) / _ppm
_db, _dt = _AY / _ppm, (_ah - _AY) / _ppm
_navy = np.asarray(APRON, np.float32)
# (its waistband: a band of the cloth doubled over along its top, 2.4 cm, a darker line where it's sewn down)
WB = 0.024
_ap_paint((_dt < WB).astype(np.float32) * 0.6, _navy * 0.86)
_ap_paint(_ap_line(_dt - WB, 0.0012), _navy * 0.6)
# (its binding (滾邊) round its sides and hem: a tape of a deeper dye folded over the edge, 7 mm, its inner edge catching the light)
PIPE = 0.007
_side = np.minimum(np.minimum(_dl, _dr), _db)
_ap_paint(np.clip((PIPE - _side) * _ppm + 0.5, 0, 1) * (_dt > WB), _navy * 0.62)
_ap_paint(_ap_line(_side - PIPE, 0.0008) * (_dt > WB), np.minimum(_navy * 1.5, 1))
# (the stitching (車線): pale cotton thread a little in from the binding and under the waistband. Item 1784, the owner's 「老闆的貼圖有點不協
# 調」: one clean thin line, as all the clothes' stitching now (blender/tailor.py's stitch); it was dashes 5 mm long, 3 between, three or
# four pixels on his picture: blown up, a dotted line)
THREAD = (0.8, 0.76, 0.64)
_st_in = PIPE + 0.006
_ap_paint(_ap_line(_dl - _st_in, 0.0011) * (_dt > WB + 0.004) * (_db > _st_in - 0.001) * 0.85, THREAD)
_ap_paint(_ap_line(_dr - _st_in, 0.0011) * (_dt > WB + 0.004) * (_db > _st_in - 0.001) * 0.85, THREAD)
_ap_paint(_ap_line(_db - _st_in, 0.0011) * (_dl > _st_in - 0.001) * (_dr > _st_in - 0.001) * 0.85, THREAD)
_ap_paint(_ap_line(_dt - WB - 0.005, 0.0011) * 0.85, THREAD)
# (where its cord gathers it at his waist: soft folds down from under the waistband, a few uneven ones, fading out 6 cm down (the canvas
# drawn in a little there and falling free below); shade in their hollows, a little light on their tops)
_fold = sum(0.5 ** k * np.sin(_AX / _ppm * (2 * math.pi / w) + ph) for k, (w, ph) in enumerate(((0.045, 0.3), (0.027, 1.7), (0.017, 4.1))))
_fall = np.exp(-np.maximum(_dt - WB, 0) / 0.022) * (_dt > WB)
_ap = _ap * (1 + 0.09 * np.clip(_fold, -1.5, 1.5) * _fall)[..., None]
if not NOAPRON:
    bpy.ops.object.text_add(location=(0, 0, 0))
    tx = active()
    # (item 1711: 居酒屋 on every apron (the owner's: it was 日式烤魚), the same in Chinese and Japanese, so not by the page's language; in a
    # brush's regular hand (楷書, 標楷體: this machine has no Japanese mincho or brush face, and the three are written the same), a printed dye's
    # off-white)
    tx.data.body = "居酒屋"
    _fp = next((f for f in ("C:/Windows/Fonts/kaiu.ttf", "C:/Windows/Fonts/msjhbd.ttc", "C:/Windows/Fonts/YuGothB.ttc") if os.path.exists(f)), None)
    JP = bpy.data.fonts.load(_fp) if _fp else None
    if JP:
        tx.data.font = JP
    tx.data.size = 0.095
    tx.data.space_character = 1.12
    # (its strokes thickened a little (the brush's hand is thin for a dye seen across the shop))
    tx.data.offset = 0.0012
    tx.data.resolution_u = 12
    tx.data.align_x = "CENTER"; tx.data.align_y = "CENTER"
    bpy.ops.object.convert(target="MESH")
    tx = active()
    _tb = bmesh.new(); _tb.from_mesh(tx.data)
    bmesh.ops.triangulate(_tb, faces=_tb.faces[:])
    # (the letters' middle on the apron: half across it, at 0.15 up the body)
    _cu, _cv = 0.5, (0.15 - AP[0][0]) / AP_H
    _mask = np.zeros((_ah, _aw), np.float32)
    # (each triangle's cover of each pixel, 3 by 3 samples a pixel: its edge as soft as it is (it was a pixel's yes or no))
    _SS3 = [(ox, oy) for ox in (-1 / 3, 0, 1 / 3) for oy in (-1 / 3, 0, 1 / 3)]
    for f in _tb.faces:
        q = [((_cu + l.vert.co.x / AP_W) * _aw, (_cv + l.vert.co.y / AP_H) * _ah) for l in f.loops]
        x0, x1 = int(max(0, min(t[0] for t in q) - 1)), int(min(_aw, max(t[0] for t in q) + 2))
        y0, y1 = int(max(0, min(t[1] for t in q) - 1)), int(min(_ah, max(t[1] for t in q) + 2))
        if x1 <= x0 or y1 <= y0:
            continue
        (ax, ay), (bx, by), (cx, cy) = q
        cov = np.zeros((y1 - y0, x1 - x0), np.float32)
        for ox, oy in _SS3:
            X, Y = _AX[y0:y1, x0:x1] + ox, _AY[y0:y1, x0:x1] + oy
            d1 = (bx - ax) * (Y - ay) - (by - ay) * (X - ax)
            d2 = (cx - bx) * (Y - by) - (cy - by) * (X - bx)
            d3 = (ax - cx) * (Y - cy) - (ay - cy) * (X - cx)
            cov += (((d1 >= 0) & (d2 >= 0) & (d3 >= 0)) | ((d1 <= 0) & (d2 <= 0) & (d3 <= 0))).astype(np.float32)
        _mask[y0:y1, x0:x1] = np.minimum(1.0, _mask[y0:y1, x0:x1] + cov / len(_SS3))
    _tb.free()
    bpy.data.objects.remove(tx)
    # (the dye taken a little unevenly by the canvas, as a print is)
    _ink = np.array([0.94, 0.92, 0.86], np.float32)
    _ap = _ap * (1 - _mask[..., None]) + (_ink * (0.97 + 0.03 * (_ap / np.maximum(_navy, 1e-3)).mean(-1, keepdims=True))) * _mask[..., None]
    print("APRON", _aw, _ah, round(float(_mask.sum()) / (APR * APR)), "px of letters in the body's picture")
_ap = _ap.clip(0, 1).astype(np.float32)
# (the plain cloth it was turned in let go first, so this one keeps the name)
ap.data.materials.clear()
bpy.data.materials.remove(M["apron"])
M["apron"] = pbr("BossApron", (1, 1, 1), tex=image(f"{CREW or 'boss'}_apron", _ap.astype(np.float32)), rough=0.85)
ap.data.materials.append(M["apron"])
if NOAPRON:
    for o in [x for x in parts if x.name == "BossApron"]:
        parts.remove(o); bpy.data.objects.remove(o)
if CREW in ("serverF", "yukata", "yukataF"):
    for o in [x for x in parts if x.name.startswith("BossCord")]:
        parts.remove(o); bpy.data.objects.remove(o)

# ---- the little things about him
M["gold"] = pbr("BossGold", lin("#e0b040"), rough=0.3, metal=1.0) if "metal" in pbr.__code__.co_varnames else pbr("BossGold", lin("#e0b040"), rough=0.3)
M["towel"] = pbr("BossTowel", lin("#f4f1e8"), rough=0.8)
M["pencil"] = pbr("BossPencil", lin("#f2c230"), rough=0.6)
M["pink"] = pbr("BossEraser", lin("#ec8a9a"), rough=0.7)
_before_bits = len(parts)
# (a little gold fish pinned on his chest, his left)
fp = on_body(0.12, 0.33 * BH + 0.06, 0.012)
ring_ball(radius=1, segs=4, rings=3, location=P(*fp))
o = active(); o.scale = (0.028, 0.008, 0.016)
fin(o, "BossPinFish", M["gold"])
bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.016, radius2=0.0, depth=0.02, location=P(*(fp + Vector((0.032, 0, 0)))))
o = active(); o.rotation_euler = (0, math.pi / 2, 0); o.scale = (1, 0.4, 1)
fin(o, "BossPinTail", M["gold"], smooth=False)
disc("BossPinEye", fp + Vector((-0.015, 0.004, 0.0085)), Vector((0, 0, 1)), 0.003, M["dark"], segs=4)
# (a hand towel (手拭い) tucked under the cord at his right, hanging down. Item 1630: it was a flat board standing off him, its top 1.2 cm
# out from the cord and its foot 4 to 5 cm out where he narrows (its two blue stripes went with the clean figure below): from behind or
# the side a white pole by his hip. Now it lies on the body the clean figure's turned on (16 round through PROFILE, the cord and the coat
# painted on it), just clear of his ink (0.006 out), bent at the one edge of that turned shape it crosses; out thin from under the cord,
# its fold's thickness a few centimetres down, as wide (0.075) all the way down)
TOWEL_A, TOWEL_W, TOWEL_OFF, TOWEL_T = math.radians(-62), 0.075, 0.008, 0.012
_TSTEP = 2 * math.pi / 16


def _towel_at(a, y, off):
    """the point `off` out from the clean body's face (16 round through PROFILE[1:]) at angle a (from +z toward +x) and height y: where the
    line out from the axis at a meets that face moved out by off (at an edge between two faces, both)"""
    k = math.floor(a / _TSTEP + 1e-9)
    mid = (k + 0.5) * _TSTEP
    d = (rb(y) * math.cos(_TSTEP / 2) + off) / math.cos(a - mid)
    return Vector((math.sin(a) * d, y, math.cos(a) * d))


# (its rows down from just under the cord's top (the cord painted BELT +- 0.009), thin there; the coat's hem where he narrows; its foot)
_rows = [(BELT - 0.006, 0.002), (BELT - 0.03, TOWEL_T), (HEM, TOWEL_T), (BELT - 0.16, TOWEL_T)]
_edges = [k * _TSTEP for k in range(-16, 17)]
_tbm = bmesh.new()
_tin, _tout = [], []
for (y, th) in _rows:
    h = TOWEL_W / 2 / rb(y)
    cols = [TOWEL_A - h] + [e for e in _edges if TOWEL_A - h < e < TOWEL_A + h] + [TOWEL_A + h]
    assert len(cols) == 3, cols
    _tin.append([_tbm.verts.new(P(*_towel_at(a, y, TOWEL_OFF))) for a in cols])
    _tout.append([_tbm.verts.new(P(*_towel_at(a, y, TOWEL_OFF + th))) for a in cols])
for j in range(len(_rows) - 1):
    for c in range(2):
        _tbm.faces.new((_tout[j][c], _tout[j][c + 1], _tout[j + 1][c + 1], _tout[j + 1][c]))
        _tbm.faces.new((_tin[j][c + 1], _tin[j][c], _tin[j + 1][c], _tin[j + 1][c + 1]))
    for c in (0, 2):
        _tbm.faces.new((_tin[j][c], _tout[j][c], _tout[j + 1][c], _tin[j + 1][c]))
for j in (0, len(_rows) - 1):
    for c in range(2):
        _tbm.faces.new((_tin[j][c], _tin[j][c + 1], _tout[j][c + 1], _tout[j][c]))
bmesh.ops.recalc_face_normals(_tbm, faces=_tbm.faces)
_tme = bpy.data.meshes.new("BossTowel0"); _tbm.to_mesh(_tme); _tbm.free()
_to = bpy.data.objects.new("BossTowel0", _tme); bpy.context.collection.objects.link(_to)
fin(_to, "BossTowel0", M["towel"], smooth=False)
# (a pencil behind his right ear)
ep = Vector((-(R - 0.01), C.y + 0.03, -0.0))
d = Vector((0.15, 0.95, -0.35)).normalized()
for k, (off, ln, r, mat) in enumerate(((0.0, 0.11, 0.007, M["pencil"]),)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=r, depth=ln, location=P(*(ep + d * off)))
    o = active(); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector(P(*d)).to_track_quat("Z", "Y")
    fin(o, "BossPencil", mat, smooth=False)
bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.0072, depth=0.014, location=P(*(ep + d * 0.062)))
o = active(); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector(P(*d)).to_track_quat("Z", "Y")
fin(o, "BossPencilEraser", M["pink"])
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.007, radius2=0.0, depth=0.022, location=P(*(ep - d * 0.066)))
o = active(); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector(P(*(-d))).to_track_quat("Z", "Y")
fin(o, "BossPencilTip", M["towel"], smooth=False)

if CREW:
    for o in [x for x in parts[_before_bits:] if x.name.startswith(("BossPin", "BossPencil")) or (WEARS not in ("chef", "chefF", "stock") and x.name.startswith("BossTowel"))]:
        parts.remove(o); bpy.data.objects.remove(o)

if WEARS in ("stock", "yukata", "yukataF", "courier", "part"):
    # (a towel round the neck, its two ends down his front)
    M["towel"] = pbr("BossTowel", lin("#f4f1e8"), rough=0.8)
    NY = 0.575
    tube("BossNeckTowel", [Vector((math.sin(2 * math.pi * i / 12) * 0.172, NY + 0.015 * math.cos(2 * math.pi * i / 12), math.cos(2 * math.pi * i / 12) * 0.172)) for i in range(12)],
         0.019, M["towel"], cyclic=True, most=8)
    for sd in (-1, 1):
        pts = [on_body(sd * (0.075 + 0.01 * u), NY - 0.01 - 0.15 * u, 0.012) for u in (0, 0.33, 0.66, 1)]
        ribbon(f"BossNeckTowelEnd{sd}", pts, [body_out(q) for q in pts], 0.05, 0.008, M["towel"])

# ---- hands: floating mittens as Overcooked's, a plump rounded paddle (the fingers together, curled a little) and a thumb of its own,
# hanging at his sides; each its own node so the game can swing them, raise them, hold things in them
hands = {}
HAND_AT = {-1: Vector((-0.31, 0.26, 0.05)), 1: Vector((0.31, 0.26, 0.05))}
for sd, at in HAND_AT.items():
    ring_ball(radius=1, segs=5, rings=4, location=(0, 0, 0))
    h = active()
    # (the paddle: wider than thick, longest down the fingers; the finger end fuller, curled in toward the palm)
    for v in h.data.vertices:
        x, y, z = v.co.x, v.co.z, -v.co.y          # three frame: y along the fingers (down), x across, z thickness
        w = 1.0 + 0.12 * (-y)                       # fuller at the finger end (y < 0)
        v.co = Vector(P(x * 0.05 * w, y * 0.06, z * 0.036))
        cz = 0.016 * max(0.0, -y) ** 2            # the fingers curling forward
        v.co += Vector(P(0, 0, cz))
    h.location = P(*at)
    h.rotation_euler = (0, -sd * 0.25, 0)
    GLOVED = WEARS in ("stock", "courier")
    if GLOVED and "glove" not in M:
        M["glove"] = pbr("CrewGlove", lin("#e6e1d2"), rough=0.9)
    hn = fin(h, f"BossHand{'L' if sd < 0 else 'R'}Mitt", M["glove"] if GLOVED else M["skin"])
    # (the thumb: a short rounded stub out from the side of the palm, toward the front)
    ring_ball(radius=1, segs=4, rings=3, location=P(*(at + Vector((-sd * 0.036, 0.014, 0.024)))))
    th = active(); th.scale = (0.019, 0.019, 0.03)
    th.rotation_euler = (0.5, 0, -sd * 0.6)
    th = fin(th, f"BossHand{'L' if sd < 0 else 'R'}Thumb", M["glove"] if GLOVED else M["skin"])
    e = bpy.data.objects.new(f"BossHand{'L' if sd < 0 else 'R'}", None)
    bpy.context.collection.objects.link(e)
    bpy.context.view_layer.update()
    for o in (hn, th):
        mw = o.matrix_world.copy(); o.parent = e; o.matrix_world = mw
    hands[sd] = e

# ---- what he holds (shown by the game when he holds it): long steel tongs and a round paper fan (団扇), each its own node with its grip
# at the node's origin, the tongs pointing forward (+z), the fan's face up the +y
props = []
tg = bpy.data.objects.new("BossTongs", None); bpy.context.collection.objects.link(tg)
for sd in (-1, 1):
    pts = [Vector((sd * 0.004, 0, -0.02)), Vector((sd * 0.008, -0.002, 0.2))]
    o = tube(f"BossTongsArm{sd}", pts, 0.0035, M["frame"])
    o.parent = tg
props.append(tg)
fan = bpy.data.objects.new("BossFan", None); bpy.context.collection.objects.link(fan)
# (the fan: a round of paper on its handle, the bamboo ribs fanning up from the handle's top and the red rim painted on the paper (they were
# ten little tubes and a ring of forty): one thin twelve-sided slab, the picture on both its faces)
_fn = 128
_fu, _fv = grid01(_fn)
_fx, _fy = (_fu - 0.5) * 2, (_fv - 0.5) * 2
_fr = np.hypot(_fx, _fy)
_fp = np.repeat(np.array([0.965, 0.935, 0.88], np.float32)[None, None, :], _fn, 0).repeat(_fn, 1)
# (from the handle's top, below the paper's middle, the ribs spread out to the rim)
_hx, _hy = 0.0, (0.035 - 0.1) / 0.07
_ang = np.arctan2(_fx - _hx, _fy - _hy)
for k in range(9):
    a_ = math.radians(-80 + 20 * k)
    rib = np.abs(np.sin(_ang - a_)) * np.hypot(_fx - _hx, _fy - _hy) < 0.022
    rib &= np.cos(_ang - a_) > 0
    _fp[rib] = (0.78, 0.66, 0.42)
_fp[(_fr > 0.9) & (_fr <= 1.0)] = (0.77, 0.27, 0.18)
bpy.data.materials.remove(M["fan"])
M["fan"] = pbr("BossFanPaper", (1, 1, 1), tex=image(f"{CREW or 'boss'}_fan", _fp.astype(np.float32)), rough=0.7)
_bm = bmesh.new()
_uvl = _bm.loops.layers.uv.new()
_N = 6
for zz in (-0.002, 0.002):
    ring_ = [_bm.verts.new(P(math.sin(2 * math.pi * i / _N) * 0.07, 0.1 + math.cos(2 * math.pi * i / _N) * 0.07, zz)) for i in range(_N)]
    for f in ladder_fill(_bm, ring_ if zz > 0 else ring_[::-1]):
        for lp in f.loops:
            x_, y_ = lp.vert.co.x, lp.vert.co.z
            lp[_uvl].uv = (x_ / 0.14 + 0.5, (y_ - 0.1) / 0.14 + 0.5)
_bm.verts.ensure_lookup_table()
for i in range(_N):
    a_, b_, c_, d_ = _bm.verts[i], _bm.verts[(i + 1) % _N], _bm.verts[_N + (i + 1) % _N], _bm.verts[_N + i]
    f = _bm.faces.new((a_, b_, c_, d_))
    for lp in f.loops:
        lp[_uvl].uv = (0.5, 0.01)
bmesh.ops.recalc_face_normals(_bm, faces=_bm.faces)
_me = bpy.data.meshes.new("BossFanPaper"); _bm.to_mesh(_me); _bm.free()
fp = bpy.data.objects.new("BossFanPaper", _me); bpy.context.collection.objects.link(fp)
fin(fp, "BossFanPaper", M["fan"], smooth=False).parent = fan
tube("BossFanHandle", [Vector((0, -0.03, 0)), Vector((0, 0.035, 0))], 0.006, M["bamboo"]).parent = fan
props.append(fan)


# ==================================================================== the clean figure (the owner's, 2026-11-06: no patches over the face, no
# boxes stuck on the chest, nothing left inside the head): what's painted is painted on the shape it's on
# (a hachimaki's band kept, round the head over its hair (item 321): dropped with the cap's rolled edge, the floor's and the stock keeper's
# figures had only its knot at the back, nothing round the brow; item 1731: the owner's folded band kept too, his cap's edge tied in it)
_drop = ("BossObiCord", "BossFace", "BossGlass", "BossSideburn", "BossPencil", "BossPin", "BossCollar", "BossHem", "BossCord", "BossApron",
         "BossPants", "BossBody", "BossTowel1", "BossTowel2")
for o in [x for x in parts if (x.name.startswith(_drop) or x.name == "BossObi") and not x.name.startswith("BossGlassArm")]:
    parts.remove(o)
    bpy.data.objects.remove(o)

# ---- the body: one turned shape, 16 round; the trousers, the coat (its creases), the apron with its letters on it, the cord round the waist and
# its bow, the crossed collar and (the owner's) the gold fish pin all one picture on it
BODY_TOP = 0.6
_TW, _TH = 1024, 512
_bu = np.tile((np.arange(_TW) + 0.5) / _TW, (_TH, 1))
_bv = np.tile(((np.arange(_TH) + 0.5) / _TH)[:, None], (1, _TW))
_by_ = _bv * BODY_TOP
_aw = ((_bu * 2 * math.pi + math.pi) % (2 * math.pi)) - math.pi
_rb = np.vectorize(rb)(_by_)
_bx = _rb * np.sin(_aw)
_front = np.cos(_aw) > 0


def _sample(img, u, v):
    """img (rows up, columns round) at u, v (0..1)"""
    h, w = img.shape[:2]
    return img[np.clip((v * h).astype(int), 0, h - 1), np.clip((u * w).astype(int) % w, 0, w - 1)]


def _sample_lin(img, u, v):
    """img (rows up, columns round) at u, v (0..1), between its pixels: round it wrapping, up it held at its ends (item 408: by the nearest
    pixel the 256-pixel cotton blown up four times went in steps)"""
    h, w = img.shape[:2]
    x, y = u * w - 0.5, np.clip(v * h - 0.5, 0, h - 1)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    x1, x0, y1 = (x0 + 1) % w, x0 % w, np.minimum(y0 + 1, h - 1)
    return ((img[y0, x0] * (1 - fx) + img[y0, x1] * fx) * (1 - fy) + (img[y1, x0] * (1 - fx) + img[y1, x1] * fx) * fy).astype(np.float32)


# (the coat's cotton, and its creases on it at the body's picture's own size)
_coat = _creases(_sample_lin(_ct, _bu, _by_ / 1.64), CREASES, _bu, _by_ / 1.64)
# (the kimono's 七宝 under the obi as over it, between the tile's pixels as the coat's is (item 793); the rest's trousers as they were)
_pant = _sample_lin(_pt, _bu, _by_ / 1.64) if CREW in ("serverF", "yukata", "yukataF", "manager", "managerF") else _sample(_weave_at(PANTS, 256, 256, 0.1), _bu, _by_ / 1.64)
_body = np.where((_by_ < HEM)[..., None], _pant, _coat)
# (which part each pixel's of: 1 the coat, 2 the apron, 3 the trousers, 0 the rest (item 376: written out for the game to recolour))
_kind = np.where(_by_ < HEM, 3, 1).astype(np.uint8)
# (the coat's hem: a soft shade just over it, where it stood off the trousers. Item 1784: a gradient a touch darker to its edge; it was a band a
# sixth darker, a hard line 1 cm over the edge, with the stitching over it (wardrobe) the two lines the owner saw at his hem from behind)
if not KIMONO:
    _body = _body * (1 - 0.08 * np.clip(1 - (_by_ - HEM) / 0.012, 0, 1) * (_by_ >= HEM))[..., None]
if not NOAPRON:
    _ain = (np.abs(_aw) < AP_A) & (_by_ >= AP[0][0]) & (_by_ <= AP[-1][0])
    # (item 1708: its picture taken down into the body's, 4 by 4 samples each pixel between the apron picture's pixels (it was the nearest
    # one: steps at every edge))
    _apc = np.zeros(_aw.shape + (3,), np.float32)
    for _ox in ((np.arange(APR) + 0.5) / APR - 0.5):
        for _oy in ((np.arange(APR) + 0.5) / APR - 0.5):
            _a2 = _aw + _ox * 2 * math.pi / _TW
            _y2 = _by_ + _oy * BODY_TOP / _TH
            _apc += _sample_lin(_ap, np.clip((_a2 + AP_A) / (2 * AP_A), 0, 0.99999), (_y2 - AP[0][0]) / AP_H)
    _apc /= APR * APR
    # (its sides a touch darker, as a cloth's edge turning away)
    _edge = np.clip((AP_A - np.abs(_aw)) / 0.08, 0.75, 1.0)
    _body = np.where(_ain[..., None], _apc * _edge[..., None], _body)
    _kind = np.where(_ain, 2, _kind)


def _seg(x, y, p0, p1):
    """each point's distance from the segment p0-p1 (x, y on the body's front)"""
    (x0, y0), (x1, y1) = p0, p1
    dx, dy = x1 - x0, y1 - y0
    t = np.clip(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1)
    return np.hypot(x - x0 - t * dx, y - y0 - t * dy)


def _band(img, mask_d, w, col):
    """a band of `col` where mask_d < w / 2 (on the front), a darker line along its edges"""
    global _kind
    inside = _front & (mask_d < w / 2)
    edge = _front & (np.abs(mask_d - w / 2) < 0.004)
    _kind = np.where(inside | edge, 0, _kind)
    img = np.where(inside[..., None], np.array(col, np.float32), img)
    return np.where(edge[..., None], img * 0.72, img)


_cc = tuple(c for c in M["collar"].diffuse_color[:3])
_cc = tuple(float(c) ** (1 / 2.2) for c in _cc)
# (the crossed collar, his and all the crew's: the dark under-collar at the neck, the right side under, the left over it (右前), from his left
# shoulder, +x, down to his right, as a kappōgi's, a samue's, a kimono's and a yukata's is; item 1412: it was drawn the other way round, 左前, how
# the dead are dressed. game/staff/bossOutfit.ts paints his nightwear's on the same lines)
# (item 1549: the manager's under-collar a pale grey, his black collar over it)
# (item 1977: a courier's jacket zipped up the front instead, no collar crossed over; item 2029: a part-timer's T-shirt round at the neck)
if CREW != "courier" and not PART:
    _body = _band(_body, np.minimum(_seg(_bx, _by_, (-0.08, 0.44 + DY), (0.0, 0.385 + DY)), _seg(_bx, _by_, (0.0, 0.385 + DY), (0.08, 0.44 + DY))), 0.03,
                  (0.81, 0.78, 0.72) if MANAGER else PANTS)
    _over_y = 0.43 + DY - 0.19 * (0.1 - _bx) / 0.24
    _body = _band(_body, np.where(_by_ > _over_y, _seg(_bx, _by_, (-0.1, 0.43 + DY), (0.0, 0.32 + DY)), 9.0), 0.05, _cc)
    _body = _band(_body, _seg(_bx, _by_, (0.1, 0.43 + DY), (-0.14, 0.24 + DY)), 0.055, _cc)
if MANAGER:
    # (item 1549: the manager's obi painted round the waist, under his apron at the front: a man's narrow kaku-obi in a dark navy, a woman's a
    # little wider in mustard, a darker edge each side; the apron's cord over it)
    _hw, _oc = (0.03, (0.16, 0.17, 0.22)) if CREW == "manager" else (0.045, (0.66, 0.52, 0.24))
    _ob = (np.abs(_by_ - BELT) < _hw) & ~_ain
    _og = np.array(_oc, np.float32) * (0.93 + 0.07 * np.sin(_bu * 2 * math.pi * 90))[..., None]
    _body = np.where(_ob[..., None], _og, _body)
    _body = np.where(((np.abs(np.abs(_by_ - BELT) - (_hw - 0.002)) < 0.004) & ~_ain)[..., None], _body * 0.72, _body)
if PART:
    # (item 2029, the brief's 「短袖店 T（自己畫的小魚圖）、半截圍裙、捲起的褲管、帆布鞋、胸前新手「若葉」名牌」. Its neck a round one, ribbed a shade deeper, skin
    # in it under the chin)
    _px = 0.0014
    _nk = np.hypot(_bx / 0.098, (_by_ - 0.585) / 0.072)
    _body = np.where((_front & (_nk < 0.86))[..., None], np.array((0.93, 0.76, 0.6), np.float32), _body)
    _rib = np.clip((0.1 - np.abs(_nk - 0.93)) / 0.03, 0, 1) * _front
    _body = _body * (1 - _rib[..., None]) + np.array(_cc, np.float32) * (0.94 + 0.06 * np.sin(np.arctan2(_bx, 0.585 - _by_) * 90))[..., None] * _rib[..., None]

    def _print(x, y, long, col=(0.97, 0.96, 0.92)):
        # (the shop's fish, the owner's tenugui's, `long` from its nose to its tail, 3 by 3 samples a pixel)
        global _body
        m = sum(fish_mask((x + ox * _px) / long, (y + oy * _px) / long) for ox in (-0.33, 0, 0.33) for oy in (-0.33, 0, 0.33)) / 9
        _body = _body * (1 - m[..., None]) + np.array(col, np.float32) * m[..., None]
    # (on the back, big, in a ring; on the left of the chest a small one. Its nose to the reader's left both times: across a back the way round him runs
    # the other way over)
    _bkx = (((_aw - math.pi + math.pi) % (2 * math.pi)) - math.pi) * _rb
    _hy = _by_ - 0.425
    _ring = np.clip((0.0042 - np.abs(np.hypot(_bkx, _hy) - 0.092)) / _px + 0.5, 0, 1) * (np.abs(_aw) > 1.6)
    _body = _body * (1 - _ring[..., None]) + np.array((0.97, 0.96, 0.92), np.float32) * _ring[..., None]
    _print(np.where(np.abs(_aw) > 1.6, _bkx, 9.0), _hy, 0.142)
    _print(np.where(_front, _bx - 0.159, 9.0), _by_ - 0.425, 0.082)
    # (their jeans: a seam down the middle between the legs behind and before; turned up at the foot, the cloth's pale back out, a hand's stitching round it;
    # under it the canvas shoes: cream, a white rubber sole with a green line round it, a round toe cap before)
    _leg = np.abs(_bx) * np.where(np.abs(np.cos(_aw)) > 0.2, 1, 9)
    _body = np.where(((_by_ < HEM) & (_by_ > 0.08) & ~_ain & (_leg < 0.0035))[..., None], _body * 0.72, _body)
    _cuff = (_by_ < 0.083) & (_by_ > 0.047)
    _body = np.where(_cuff[..., None], np.array((0.66, 0.74, 0.84), np.float32) * (0.97 + 0.03 * np.sin((_aw * _rb + _by_) * 2 * math.pi / 0.004))[..., None], _body)
    _body = np.where((np.abs(_by_ - 0.083) < 0.0022)[..., None], _body * 0.62, _body)
    _body = np.where((np.abs(_by_ - 0.0535) < 0.0011)[..., None], np.array((0.86, 0.6, 0.3), np.float32), _body)
    _shoe = _by_ <= 0.047
    _body = np.where(_shoe[..., None], np.array((0.92, 0.9, 0.84), np.float32), _body)
    _body = np.where((_by_ < 0.021)[..., None], np.array((0.98, 0.98, 0.96), np.float32), _body)
    _body = np.where((np.abs(_by_ - 0.0165) < 0.0016)[..., None], np.array((0.42, 0.56, 0.2), np.float32), _body)
    _body = np.where(((_by_ < 0.083) & (_leg < 0.012))[..., None], np.array((0.13, 0.12, 0.12), np.float32), _body)
if CREW == "courier":
    # (item 1977: his jacket's shoulders a shade deeper, a white piping round him where they end; a dark belt, its steel buckle)
    _yk = _by_ > 0.415
    _body = np.where(_yk[..., None], _body * 0.72, _body)
    _pp = np.clip((0.0065 - np.abs(_by_ - 0.415)) / 0.0015, 0, 1)[..., None]
    _body = _body * (1 - _pp) + np.array((1.0, 1.0, 1.0), np.float32) * _pp
    _zp = _front & (_by_ > HEM + 0.004) & (np.abs(_bx) < 0.0075)
    _body = np.where(_zp[..., None], _body * 0.8, _body)
    _zp = _front & (_by_ > HEM + 0.004) & (np.abs(_bx) < 0.0025)
    _body = np.where(_zp[..., None], np.array((0.34, 0.34, 0.36), np.float32) * (0.8 + 0.4 * (np.mod(_by_ / 0.006, 1.0) < 0.5))[..., None], _body)
    _be = np.abs(_by_ - BELT) < 0.0125
    _body = np.where(_be[..., None], np.array((0.2, 0.2, 0.2), np.float32), _body)
    _bk = _front & (np.abs(_bx) < 0.021) & (np.abs(_by_ - BELT) < 0.0145)
    _body = np.where(_bk[..., None], np.array((0.95, 0.95, 0.95), np.float32), _body)
    _body = np.where((_bk & (np.abs(_bx) < 0.011) & (np.abs(_by_ - BELT) < 0.0062))[..., None], np.array((0.25, 0.25, 0.25), np.float32), _body)
if CREW not in ("serverF", "yukata", "yukataF", "courier"):
    # (the apron's cord round the waist, and its bow at his left side with two short tails)
    CORD = (0.91, 0.86, 0.75)
    _cord = np.abs(_by_ - BELT) < 0.009
    _kind = np.where(_cord, 0, _kind)
    # (item 1784: the apron's tie (前掛けの紐), a real one's, kept: a clean cream band, only its underside in its own shade (the light from
    # above) and the little shadow it casts on the cloth under it. It was darker to both its edges, a tube's shading painted on: from behind
    # and above, with the hem's, it read as the two beige lines the owner saw)
    _cdy = (_by_ - BELT) / 0.009
    _body = _body * (1 - 0.07 * np.clip(1 - (BELT - 0.009 - _by_) / 0.006, 0, 1) * (_by_ < BELT - 0.009))[..., None]
    _body = np.where(_cord[..., None], np.array(CORD, np.float32) * (1 - 0.12 * np.clip((-_cdy - 0.2) / 0.8, 0, 1))[..., None], _body)
    _bs = (_aw - math.radians(60)) * rb(BELT)
    for sd in (-1, 1):
        _lp = np.hypot((_bs - sd * 0.022) / 0.022, (_by_ - BELT - 0.004) / 0.014)
        _body = np.where(((_lp > 0.55) & (_lp < 1.0))[..., None], np.array(CORD, np.float32), _body)
        _kind = np.where(_lp < 1.15, 0, _kind)
        _body = np.where((np.abs(_lp - 1.0) < 0.12)[..., None], _body * 0.7, _body)
        _tl = _seg(_bs, _by_, (sd * 0.006, BELT), (sd * 0.016, BELT - 0.05)) < 0.004
        _kind = np.where(_seg(_bs, _by_, (sd * 0.006, BELT), (sd * 0.016, BELT - 0.05)) < 0.006, 0, _kind)
        _body = np.where(_tl[..., None], np.array(CORD, np.float32) * 0.92, _body)
if not CREW:
    # (his gold fish pin on his chest, painted (it was a lump stuck on him))
    _px, _py = 0.12, 0.33 * BH + 0.06
    _fish = _front & (np.hypot((_bx - _px) / 0.026, (_by_ - _py) / 0.012) < 1)
    _tail = _front & (_bx > _px + 0.02) & (_bx < _px + 0.036) & (np.abs(_by_ - _py) < (_bx - _px - 0.02) * 0.8)
    _kind = np.where(_fish | _tail | (_front & (np.hypot((_bx - _px) / 0.03, (_by_ - _py) / 0.016) < 1)), 0, _kind)
    _body = np.where((_fish | _tail)[..., None], np.array((0.88, 0.69, 0.25), np.float32) * (1 + 0.25 * ((_by_ - _py) / 0.012)[..., None]).clip(0.7, 1.2), _body)
    _body = np.where((_front & (np.hypot(_bx - _px + 0.014, _by_ - _py - 0.003) < 0.0035))[..., None], np.array((0.12, 0.08, 0.06), np.float32), _body)
if CREW == "serverF":
    # (her kimono's obi, gold with a woven sheen and darker edges, and the red obijime across its middle, painted on (the band and the cord
    # round her were shapes))
    _ob = np.abs(_by_ - BELT) < 0.06
    _gold = np.array((0.85, 0.66, 0.25), np.float32) * (0.92 + 0.08 * np.sin(_bu * 2 * math.pi * 90))[..., None]
    _body = np.where(_ob[..., None], _gold, _body)
    _body = np.where((np.abs(np.abs(_by_ - BELT) - 0.058) < 0.004)[..., None], _body * 0.7, _body)
    _body = np.where((np.abs(_by_ - BELT) < 0.006)[..., None], np.array((0.78, 0.19, 0.16), np.float32), _body)
if YUKATA:
    # (item 1244: the yukata's obi painted on: a men's kaku-obi narrow in a muted mustard, a woman's wide in coral, with a darker edge each side)
    _hw, _oc = (0.03, (0.6, 0.45, 0.2)) if CREW == "yukata" else (0.06, (0.9, 0.38, 0.33))
    _ob = np.abs(_by_ - BELT) < _hw
    _og = np.array(_oc, np.float32) * (0.93 + 0.07 * np.sin(_bu * 2 * math.pi * 90))[..., None]
    _body = np.where(_ob[..., None], _og, _body)
    _body = np.where((np.abs(np.abs(_by_ - BELT) - (_hw - 0.002)) < 0.004)[..., None], _body * 0.72, _body)

# (item 1745, the owner's 「然後每個角色的服裝須優化及細緻化」: each one's clothes sewn as a real one's (blender/wardrobe.py): the collar bands
# stitched down, the back seam and the yoke, the side seams, the hem; a breast pocket (a thermometer and a marker in a cook's, a name tag and
# a pen over the stock clerk's, cargo pockets on his trousers), the samue's ties, the obi's 献上 weave, the obi-age; and their edges and seams
# as a height for the normal map below)
_wd = wardrobe.crew("stock" if WEARS == "courier" else WEARS, _body, dict(aw=_aw, rb=_rb, by=_by_, bx=_bx, front=_front, DY=DY, BELT=BELT, HEM=HEM, apron=None if NOAPRON else _ain,
                                     coat=COAT, pants=PANTS, collar=_cc, kimono=KIMONO, zip=CREW == "courier" or PART))


def _body_height():
    """(item 375, the owner's 「衣服質感陰影要有」: the customers' clothes got their folds and weave in the light; the owner's and the crew's
    now as well) the clothes' folds as a height on the body's own picture (u round it from the front, v up it: the colour's own way; 0 flat,
    + raised, - in a crease): the coat hanging from the chest in uneven folds, deeper toward its hem; the creases the colour has painted
    (CREASES) cut as valleys, a ridge beside each; the apron's few long gathers down from its cord; the trousers' folds and the coat's hem
    turned up; flat above the shoulders"""
    ph = _bu * 2 * math.pi
    h = np.zeros_like(_bu, dtype=np.float32)
    top = 0.40 * BH
    # (the coat's hanging folds, from under the chest to the hem, a few sines at odd ratios so no two are alike, deeper downward. Item 1784:
    # and on up to the shoulders a third as deep, where the sleeves take their picture from his sides (common.sleeve): the sleeves were flat
    # cloth beside a creased back, the owner's 「老闆的貼圖有點不協調」)
    coat = (_by_ >= HEM) & (_by_ <= 0.46 * BH)
    hang = 0.3 + 0.7 * np.clip((top - _by_) / max(1e-6, top - HEM), 0, 1) ** 1.2
    f = 0.6 * np.sin(ph * 7 + 0.7) + 0.35 * np.sin(ph * 11.3 + 2.0 + 3.0 * _by_) + 0.2 * np.sin(ph * 17.7 + 4.1)
    h += np.where(coat, hang * np.tanh(f * 1.6) * 0.9, 0)
    # (the creases painted into the colour, as valleys with a light ridge beside: the same lines, the colour's v the height over 1.64)
    cv = _by_ / 1.64
    for (u0, v0, u1, v1, w, d) in CREASES:
        du = ((_bu - u0 + 0.5) % 1.0) - 0.5
        dv = cv - v0
        ex, ey = ((u1 - u0 + 0.5) % 1.0) - 0.5, v1 - v0
        L = math.hypot(ex, ey)
        tx, ty = ex / L, ey / L
        along = du * tx + dv * ty
        across = -du * ty + dv * tx
        t = np.clip(along / L, 0, 1)
        taper = np.where((along > 0) & (along < L), np.sin(np.pi * t) ** 0.7, 0)
        # (shallow and broad (item 408): six times as deep, a crease tipped the toon light past its step, a hard dark band down it)
        w = w * 1.3
        h -= (np.exp(-(across / w) ** 2) - 0.35 * np.exp(-((across - w * 1.2) / w) ** 2)) * taper * d * 3.5
    # (the apron's long gathers from its cord down, on its front, softer toward its sides)
    if not NOAPRON:
        _ain = (np.abs(_aw) < AP_A) & (_by_ >= AP[0][0]) & (_by_ <= AP[-1][0])
        g = 0.5 * np.sin(_aw * 11 + 0.9) + 0.25 * np.sin(_aw * 23 + 2.3)
        fall = np.clip((AP[-1][0] - _by_) / max(1e-6, AP_H), 0, 1) ** 0.8
        h = np.where(_ain, g * fall * 0.7, h)
    # (the trousers' folds, and the coat's hem turned up over them)
    legs = _by_ < HEM
    h += np.where(legs, (0.4 * np.sin(ph * 9 + 1.3) + 0.2 * np.sin(ph * 15 + 0.4)) * np.clip((HEM - _by_) / HEM, 0, 1), 0)
    h += 0.5 * np.exp(-((_by_ - HEM - 0.008) / 0.01) ** 2)
    # (nothing above the shoulders: the head sits down into the body there)
    h *= np.clip((0.46 * BH - _by_) / 0.04, 0, 1)
    return h.astype(np.float32)


_bf = _body_height()
_bh = _bf + _wd
# (item 1784, the owner's 「老闆的貼圖有點不協調」: in the normal map the folds at FOLD of their height, the seams' grooves and the pockets'
# and collars' edges (wardrobe) at DETAIL: in the toon light the folds stood out as a photograph's, and a seam's groove a pixel wide tipped
# the light either side of it, a ladder down his back)
FOLD, DETAIL = 0.4, 0.25


def _body_normals():
    """the folds (_bh) and a twill's fine weave over them as a normal map: tangent space, +y up the picture, at half its pixels"""
    px, py = _bu * _TW, _bv * _TH
    # (item 1784: the twill one diagonal rib every 6 pixels (3 at the half size it's kept at), fainter; its second, every 3 pixels, was 1.5
    # there, finer than a pixel: noise)
    h = _bf * FOLD + _wd * DETAIL + 0.018 * np.sin((px + py) * 2 * math.pi / 6.0)
    # (at half the picture's pixels each way: the folds are broad, and the weave's fine noise at full size made it 120 KB, the colour 20; the
    # game draws it into the atlas at its picture's size)
    h = h.reshape(_TH // 2, 2, _TW // 2, 2).mean(axis=(1, 3))
    gy, gx = np.gradient(h)
    k = 6.0
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(h)
    n = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / n * 0.5 + 0.5, ny / n * 0.5 + 0.5, nz / n * 0.5 + 0.5], axis=-1).astype(np.float32)


# (the folds' shade painted into the colour too, as the customers' (blender/folk.py's fold_shade): a crease darker, a fold's top a little
# lighter, so they show in the dark and from far off where the normals' light is little; lighter than theirs, the creases being painted once
# already. Item 1784: a quarter as strong (0.25 and 0.08 they were): the coat a clean white from a step away, its folds a hint)
_body = _body * (1 - np.clip(-_bh, 0, 1.2)[..., None] * 0.07)
_body = _body + (1 - _body) * (np.clip(_bh, 0, 1.2)[..., None] * 0.025)
# (items 1699, 1700: the band at the top of the picture, above where the body's turned shape ends (v 0.971, inside his head), darker: his
# sleeves' insides, looked into at the cuff. Item 1719: at 0.45 of the outside, in the shade as well, a sleeve held up to the front read as a
# black hole; a quarter darker, it's the cloth's back seen in the shade of the sleeve)
# (item 1730, the owner's 「袖口內給些暗面處理」: lighter at the lip, darker in (common.sleeve_band))
# (item 1735, the owner's 「老闆袖口內不染黑好了」: on him that shading read as the inside dyed black. His own inside the cloth's back alone,
# 0.92 all the way in, the opening shown by his cuff's turned-up fold (common.sleeve's `fold`); the staff's as item 1730 had them)
# (item 2029: a part-timer's neck, bare in the T-shirt's round collar, goes on up his picture into that band: the shirt's green over it there, the insides the cloth's back all over)
if PART:
    _body = np.where((_bv > SLEEVE_BAND)[..., None], np.array(COAT, np.float32), _body)
_body = sleeve_band(_body, _bv, (0.92, 0.92, 0.92) if not CREW else SLEEVE_SHADE)
# (item 1739, the owner's 「袖口跟他上藍色，搭一下」: his turned-up cuffs the indigo of his under-collar (PANTS), a patch of it in that band
# (inside his head) at his back (u 0.5), between where the sleeves' insides take theirs; its own part (0: not his coat's, as the collar isn't))
# (item 2029: a part-timer's T-shirt's short sleeves turned up the same way, the cloth's back paler)
if not CREW or PART:
    _fp = (np.abs(_bu - BOSS_FOLD_UV[0]) < FOLD_PATCH[0] * 0.5 + 0.01) & (np.abs(_bv - BOSS_FOLD_UV[1]) < FOLD_PATCH[1] * 0.5)
    _body = np.where(_fp[..., None], np.array((0.72, 0.8, 0.5) if PART else PANTS, np.float32), _body)
    _kind = np.where(_fp, 0, _kind)
M["body"] = pbr("BossCoat", (1, 1, 1), tex=image(f"{CREW or 'boss'}_body", np.clip(_body, 0, 1).astype(np.float32)),
                nrm=image(f"{CREW or 'boss'}_body_normal", _body_normals(), data=True), rough=0.8)
if not CREW:
    # (the parts' map beside his picture, the same size and way up: red the coat, green the apron, blue the trousers (item 376))
    _rgm = np.stack([(_kind == 1), (_kind == 2), (_kind == 3), np.ones_like(_kind, bool)], -1).astype(np.float32)
    _rg = bpy.data.images.new("boss_regions", _TW, _TH, alpha=False)
    _rg.colorspace_settings.name = "Non-Color"
    _rg.pixels.foreach_set(_rgm.ravel())
    _rg.filepath_raw = os.path.join(PROJECT, "public", "textures", "boss_regions.png")
    _rg.file_format = "PNG"
    _rg.save()
    bpy.data.images.remove(_rg)
    print("BOSS_REGIONS", int((_kind == 1).sum()), int((_kind == 2).sum()), int((_kind == 3).sum()))
_bm = bmesh.new()
_uvl = _bm.loops.layers.uv.new()
_prof = PROFILE[1:]
_SEG = 16
_rows = [[_bm.verts.new(P(math.sin(2 * math.pi * i / _SEG) * rr, yy, math.cos(2 * math.pi * i / _SEG) * rr)) for i in range(_SEG)] for (yy, rr) in _prof]
for j in range(len(_rows) - 1):
    for i in range(_SEG):
        f = _bm.faces.new((_rows[j][i], _rows[j][(i + 1) % _SEG], _rows[j + 1][(i + 1) % _SEG], _rows[j + 1][i]))
        for lp, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
            lp[_uvl].uv = (ii / _SEG, _prof[jj][0] / BODY_TOP)
for f in ladder_fill(_bm, _rows[0][::-1]):
    for lp in f.loops:
        lp[_uvl].uv = (_rows[0].index(lp.vert) / _SEG, _prof[0][0] / BODY_TOP)
bmesh.ops.recalc_face_normals(_bm, faces=_bm.faces)
_me = bpy.data.meshes.new("BossBody"); _bm.to_mesh(_me); _bm.free()
_o = bpy.data.objects.new("BossBody", _me); bpy.context.collection.objects.link(_o)
fin(_o, "BossBody", M["body"])

# ---- his sleeves (item 1692, the owner's 「試著長出短臂膀，先從老闆開始」; items 1699, 1700: 「紅圈部份挖空，肩膀要寬一些」, 「留紅圈部份即可」):
# a short round sleeve each side, the upper arm only, from his shoulder out to about his elbow, its cuff open; his hand floats below it as it
# always did, the game swinging the sleeve about his shoulder toward where his hand is (staff/bossArms). Its top a little out from his body and
# puffed (his shoulders' line out past his round body's, 6 cm each side: the owner's 「肩膀要寬一些」), its top end shut inside him; its cuff a
# round of quads in (the cloth's thickness, 1 cm; its edges sharp, each run of rings its own), then its inside back up the sleeve 3.5 cm and shut there with a ladder (nothing fanned from a
# middle), the inside's picture the band painted darker at the top of the body's picture (inside his head, never seen there): looking into the
# cuff, a hole. 8 round, 46 quads (92 triangles). Its picture the body's own, the coat's white at his side under the arm: dyed as his coat's
# dyed, his nightwear's sleeves as he changes. Named BossArmL, BossArmR; its shoulder (T) and the way it hangs (toward W) the game's BOSS_ARM
# (staff/bossArms.ts), kept the same
# (item 1729, the owner's 「其他角色也跟老闆一樣長出肩膀，就照老闆的版型去做」: the staff's too, made by common.sleeve as his are; a kimono's
# (the yukatas', the manager's, the server's) longer and wider at the cuff, as a kimono's sleeve hangs open; the rest a work jacket's as his)
ARM_AT = {}
SLEEVE_FOR = {"serverF": "kimono", "yukata": "kimono", "yukataF": "kimono", "manager": "kimono", "managerF": "kimono", "part": "part", "partF": "part"}
SLEEVES = {"kimono": {"end": 0.125, "r1": 0.062, "cuff": 0.08, "deep": 0.04, "deep_r": 0.058},
           # (item 1735: his own cuff turned up 2.2 cm, its fold 4 mm proud of the sleeve; its length and its cuff's round as they were)
           "boss": {"fold": 0.022, "fold_out": 0.004, "fold_uv": BOSS_FOLD_UV},
           "part": {"fold": 0.02, "fold_out": 0.004, "fold_uv": BOSS_FOLD_UV}}
BODY_RINGS = 16


def body_normal(q):
    """his turned body's normal at q (three's frame): out from his middle, tipped up as his round narrows"""
    y = q.y
    dr = (rb(y + 0.005) - rb(y - 0.005)) / 0.01
    h = Vector((q.x, 0, q.z)).normalized()
    return (h + Vector((0, -dr, 0))).normalized()


def body_uv(q):
    """his body's picture's place for q (three's frame): round him from his front (u), up him (v)"""
    return ((math.atan2(q.x, q.z) / (2 * math.pi)) % 1.0, q.y / BODY_TOP)


for sd in (-1, 1):
    T = Vector((sd * 0.21, 0.475, 0.0))
    W = Vector((sd * 0.31, 0.322, 0.05))
    shape = SLEEVES.get(SLEEVE_FOR.get(CREW, "") if CREW else "boss", {})
    bm, top = sleeve(sd, T, W, rb, BODY_TOP, body_uv, 0.25 if sd > 0 else 0.75, shape)
    me = bpy.data.meshes.new("BossArm"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(f"BossArm{'L' if sd < 0 else 'R'}", me); bpy.context.collection.objects.link(o)
    fin(o, o.name, M["body"])
    # (its normals: the top ring's his body's there, so the join's shaded as one; the rest as the shape rounds them)
    _vn = [Vector(v.normal) for v in o.data.vertices]
    for k in range(len(top)):
        _vn[k] = Vector(P(*body_normal(top[k])))
    o.data.normals_split_custom_set_from_vertices(_vn)
    ARM_AT[sd] = (T, T + (W - T).normalized() * {**SLEEVE_SHAPE, **shape}["end"])
print("ARMS", {k: round((v[1] - v[0]).length, 3) for k, v in ARM_AT.items()},
      [len(o.data.polygons) for o in parts if o.name.startswith("BossArm")])

# ---- the face: the head's own front faces (16 round: the four columns and four rows within 45 degrees of its middle), their UVs on the
# first frame of the game's sheet of expressions (scene/faceSheet: az -45..45 across a quarter of it, el 45..-45 down half), split off as
# their own mesh; head and face given the ball's own normals, so the join doesn't show
_hd = next(x for x in parts if x.name == "BossHead")
_c = Vector(P(*C)) - _hd.location
_hb = bmesh.new(); _hb.from_mesh(_hd.data)


def _ae(co):
    """a point's bearing and elevation (degrees) on the head (three's frame: x across, y up, z forward)"""
    d = co - _c
    x, y, z = d.x, d.z, -d.y
    return math.degrees(math.atan2(x, z)), math.degrees(math.asin(max(-1.0, min(1.0, y / d.length))))


_ff = [f for f in _hb.faces if all(abs(v) < 45 for v in _ae(f.calc_center_median()))]
_fb = bmesh.new()
_fuv = _fb.loops.layers.uv.new()
_map = {}
for f in _ff:
    vs = []
    for v in f.verts:
        if v not in _map:
            _map[v] = _fb.verts.new(v.co)
        vs.append(_map[v])
    nf = _fb.faces.new(vs)
    for lp in nf.loops:
        a_, e_ = _ae(lp.vert.co)
        lp[_fuv].uv = ((a_ + 45) / 90 * 0.25, 1 - (45 - e_) / 90 * 0.5)
bmesh.ops.delete(_hb, geom=_ff, context="FACES_ONLY")
_hb.to_mesh(_hd.data); _hb.free()
_fme = bpy.data.meshes.new("BossFace"); _fb.to_mesh(_fme); _fb.free()
_fo = bpy.data.objects.new("BossFace", _fme); bpy.context.collection.objects.link(_fo)
_fo.location = _hd.location
# (the face's own material, the one made with the face's section (a second of the same name would be BossFace.001, and the game finds it by
# its name); a cook's or a server's named for the game to give it their skin)
M["face"].name = "BossFace" if not CREW else "CrewFace"
fin(_fo, "BossFace", M["face"])
for _o in (_hd, _fo):
    _o.data.normals_split_custom_set_from_vertices([(v.co - _c).normalized() for v in _o.data.vertices])

# ---- the glasses: two thin black frames standing off the face (a flat rim and its edge, 8 round each), the bridge, the arms back to the ears
_gb = bmesh.new()
for sd in (-1, 1):
    ring_o, ring_i, ring_b = [], [], []
    for i in range(8):
        t = 2 * math.pi * i / 8 + math.pi / 8
        c_, s_ = math.cos(t), math.sin(t)
        ox, oy = 0.062 * math.copysign(abs(c_) ** 0.6, c_), 0.062 * math.copysign(abs(s_) ** 0.6, s_)
        ring_o.append(_gb.verts.new(P(*on_head(sd * 0.09 + ox, EY + oy, 0.03)[0])))
        ring_i.append(_gb.verts.new(P(*on_head(sd * 0.09 + ox * 0.82, EY + oy * 0.82, 0.03)[0])))
        ring_b.append(_gb.verts.new(P(*on_head(sd * 0.09 + ox, EY + oy, 0.022)[0])))
    for i in range(8):
        k = (i + 1) % 8
        _gb.faces.new((ring_o[i], ring_o[k], ring_i[k], ring_i[i]))
        _gb.faces.new((ring_b[i], ring_b[k], ring_o[k], ring_o[i]))
_br = [P(*on_head(x, EY + 0.012 + dy, 0.03)[0]) for x in (-0.03, 0.03) for dy in (-0.005, 0.005)]
_bv4 = [_gb.verts.new(q) for q in _br]
_gb.faces.new((_bv4[0], _bv4[2], _bv4[3], _bv4[1]))
# (each face turned to look away from the head)
for f in _gb.faces:
    if f.normal.dot(f.calc_center_median() - Vector(P(*C))) < 0:
        f.normal_flip()
_gme = bpy.data.meshes.new("BossGlass"); _gb.to_mesh(_gme); _gb.free()
_go = bpy.data.objects.new("BossGlass", _gme); bpy.context.collection.objects.link(_go)
fin(_go, "BossGlass", M["frame"], smooth=False)

from mathutils.bvhtree import BVHTree  # noqa: E402


def cull_hidden(o, covers, reach=0.07):
    """delete the faces of `o` that can't be seen: from a face's middle and from near each of its corners, rays out along its normal and
    tilted off it up to 85 degrees, eight ways round, all meet one of `covers` before they're `reach` over the face (it's under them, or
    inside them). (Item 1412: tilted 35 degrees only, every ray from the scalp and the hair just inside the tenugui's edge met the tenugui: they
    were cut, and from lower down one looked in under the edge and out through the head, at the pillow as he slept)"""
    covers = [c for c in covers if c is not None and c is not o]
    if not covers:
        return 0
    deps = bpy.context.evaluated_depsgraph_get()
    vs, fs = [], []
    for c in covers:
        me_ = c.evaluated_get(deps).to_mesh()
        base = len(vs)
        vs += [c.matrix_world @ v.co for v in me_.vertices]
        fs += [[base + i for i in pl.vertices] for pl in me_.polygons]
        c.evaluated_get(deps).to_mesh_clear()
    tree = BVHTree.FromPolygons(vs, fs)
    mw = o.matrix_world
    nm = mw.to_3x3().inverted().transposed()
    bm_ = bmesh.new(); bm_.from_mesh(o.data)
    gone = []
    for f in bm_.faces:
        n = (nm @ f.normal).normalized()
        a = n.cross(Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))).normalized()
        b = n.cross(a)
        rays = [(n, reach)]
        for t in (math.radians(d) for d in (35, 55, 75, 85)):
            rays += [((n + (a * math.cos(k * math.pi / 4) + b * math.sin(k * math.pi / 4)) * math.tan(t)).normalized(), reach / math.cos(t)) for k in range(8)]
        c0 = f.calc_center_median()
        pts = [c0] + [c0 + (v.co - c0) * 0.8 for v in f.verts]
        if all(tree.ray_cast(mw @ q + n * 0.001, d, far)[0] is not None for q in pts for d, far in rays):
            gone.append(f)
    bmesh.ops.delete(bm_, geom=gone, context="FACES")
    bm_.to_mesh(o.data); bm_.free()
    return len(gone)


bpy.context.view_layer.update()
_by = {o.name: o for o in parts}
_cut = {}
# (item 1568: the owner's tenugui off of a night, his hair over his crown then: his head and the hair round his sides cut away under that
# hair, not under the tenugui (they showed through it, a hole over his brow and his sides); his tenugui covers that hair and more by day)
_UNDER = ("BossHairNight",) if CREW is None else ("BossTenugui", "BossKnot")
_cut["BossHead"] = cull_hidden(_by.get("BossHead"), [_by.get(n) for n in _UNDER + ("BossHair", "BossHairTop", "BossHairLocks", "BossTenuguiBand", "BossBody", "BossEar1",
                                                                                   "BossEar-1", "BossEarIn1", "BossEarIn-1")])
_cut["BossBody"] = cull_hidden(_by.get("BossBody"), [_by.get(n) for n in ("BossHead", "BossFace")])
# (a young man's shaved sides whole: what's under his crown's edge was cut away to slivers of his head)
_cut["BossHair"] = 0 if SHORT else cull_hidden(_by.get("BossHair"), [_by.get(n) for n in _UNDER[:1] + ("BossHairTop", "BossEar1", "BossEar-1", "BossEarIn1", "BossEarIn-1")])
print("CULLED", _cut)
root = bpy.data.objects.new("Crew" if CREW else "Boss", None)
bpy.context.collection.objects.link(root)
for o in parts:
    if o.parent is None:
        o.parent = root
for e in list(hands.values()) + props:
    e.parent = root
if PREVIEW:
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    bpy.context.collection.objects.link(cam)
    # (where the preview looks from: PREVIEW_CAM="x,y,z" in three's frame, or a little above and in front)
    cam.location = P(*map(float, os.environ.get("PREVIEW_CAM", "0.3,1.6,1.6").split(",")))
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (Vector(P(0, 0.5, 0)) - cam.location).to_track_quat("-Z", "Y")
    cam.data.lens = 42
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 4
    sun.rotation_euler = (0.6, 0.3, 0.4)
    bpy.context.collection.objects.link(sun)
    w = bpy.data.worlds.new("W"); w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.5, 0.5, 1)
    bpy.context.scene.world = w
OUT = f"crew_{CREW}" if CREW else "boss"
export_dish(root, parts + list(hands.values()) + props + [root], os.path.join(PROJECT, "public", "models", (f"crew{CREW[0].upper()}{CREW[1:]}" if CREW else "boss") + ".glb"), os.path.join(PROJECT, "blender", f"{OUT}.blend"), PREVIEW)
print("BOSS_DONE", sum(len(o.data.polygons) for o in parts))
