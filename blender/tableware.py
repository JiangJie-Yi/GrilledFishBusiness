"""
The shop's plates (item 1890, the owner's 「我看這邊的盤子都是圓型，但出餐都是方的? 然後我需要餐具更好看一些。」): one set, the same wherever it is
(the racks, the low rack, the plating place, a tray, before its customer, the sink, the washer, the draining basket), four shapes in four
glazes as an izakaya puts its ware together (器の取り合わせ):

  LongPlate0..3   長角皿, 織部: green poured over the end at its customer's left, running; iron painting on the cream
  WidePlate0..2   大皿,   刷毛目: white slip swept over a brown clay with a coarse brush
  RoundPlate0..3  丸皿,   粉引: white slip all over, warm and soft, its rim worn to the clay, iron specks
  MamePlate0..4   豆皿,   染付・鉄絵: cobalt or iron on white

Their sizes, floors, lips and feet are what they were (blender/longplate.py, roundplate.py till now; game/service/plateSize's PLATE_DIMS,
PLATE_LIP and STEP go by them, and the food lies by those): the long and the wide one in the bar's own metres, the round one and the little
one 0.26 across (the game draws them smaller: service's KIND_SCALE). By hand: each design's edge a little in from the true outline here and
there (2 mm at most, never out past it) and its lip a little lower (1 mm), so it's nowhere thicker than the plate the numbers are of, and a
stack of them nests as before. Under the glaze's edge on the outer face the clay's bare, as is the foot.

One picture for them all (2048 square: `CELLS`), its normals and its roughness at half that: every plate one material, any number of them one
draw. Their ink line is in the model too (a shell 1.8 mm out of the outer face, turned inside out, its colour one dark patch of the picture,
rough all over so it doesn't shine): not a second draw.

Low-poly (docs/MODELING.md; item 1927, the owner's 「而且盤子這樣面數太高了」: 436 to 516 each): 12 to 16 points round, a lip and an outer face, the floor and
the underside each a ladder of quads: 68 to 92, and two bands of ink round it. What's painted goes by that same outline. The foot it stands on, far
in under it and never seen, is only its ink's lower edge.

Item 1955 (the owner's 「盤子圖花可以更好看，並讓盤子看起來可以更有立體感」): painted anew, a set of sixteen (blender/wareart.py), and no more faces for it. It looked
like paper: its lip was shaded smooth from its wall over to its outer face, so the wall caught the light as its floor did. Now the lip's a sharp
edge, and what's round in it is in the normals (`FORM`): the bead of its lip, a hollow wall that runs out into its floor. The glaze lies deep in the
round of the well and thin on the lip, the iron-brown clay come through (縁錆). Its back has its own face too (`BACKS`), a foot ring standing off it: in the
draining rack and the washer that's what's seen. The stoneware's is bare clay, turned, the kiln's mark pressed in; the porcelain's (`PORCELAIN`) white under
its glaze, two cobalt lines round its foot and the mark written in it (銘): all of them clay, the rack stood full of brown boards.

  blender -b --factory-startup --python blender/tableware.py -- <project>
"""
import math
import os
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish  # noqa: E402
from foodkit import askew, cells, crc, fbm, mix, noise, smooth  # noqa: E402
from wareart import CORNERED, R, blur, half_of, paint, points  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F32 = np.float32
TAU = 2 * math.pi
S = 2048
bpy.ops.wm.read_factory_settings(use_empty=True)

# =====================================================================
# Where each is in the picture (pixels, from its top left): x, y, wide, high
# =====================================================================
LONG_N, WIDE_N, ROUND_N, MAME_N = 4, 3, 4, 5
CELLS = {}
for k in range(LONG_N):
    CELLS[f"LongPlate{k}"] = (1024 * (k % 2), 384 * (k // 2), 1024, 384)
for k in range(WIDE_N):
    CELLS[f"WidePlate{k}"] = (682 * k, 768, 682, 400)
for k in range(ROUND_N):
    CELLS[f"RoundPlate{k}"] = (512 * k, 1168, 512, 496)
for k in range(MAME_N):
    CELLS[f"MamePlate{k}"] = (288 * k, 1664, 288, 288)
# (their undersides: the platter's, the long one's, the round ones' both; the stoneware's, and by it the porcelain's (its name with a P); how wide each is made, metres)
PORCELAIN = {"Long1", "Long3", "Wide1", "Round0", "Mame0", "Mame1", "Mame3"}
BACKS = {"Wide": (1446, 1668, 224, 136, 0.42, 0.2545), "Long": (1446, 1812, 224, 92, 0.40, 0.1636), "Round": (1910, 1668, 132, 132, 0.27, 0.27),
         "WideP": (1678, 1668, 224, 136, 0.42, 0.2545), "LongP": (1678, 1812, 224, 92, 0.40, 0.1636), "RoundP": (1910, 1808, 132, 132, 0.27, 0.27)}
INK = (1446, 1909, 456, 42)            # the ink's (tests/bdd/plate-stack goes by its middle)
PAD = 7                                # from a cell's edge to the plate's outline
NAMES = list(CELLS)
STRIP_H = 12
STRIPS = {n: (1024 * (i % 2), 1952 + STRIP_H * (i // 2), 1024, STRIP_H) for i, n in enumerate(NAMES)}

COL = np.zeros((S, S, 3), F32) + np.asarray((0.5, 0.42, 0.34), F32)
HIGH = np.zeros((S, S), F32)           # (metres, over the glaze's own face)
ROUGH = np.full((S, S), 0.6, F32)

# =====================================================================
# The shapes (their outlines: wareart's CORNERED, ROUND_POINTS)
# =====================================================================
# (each ring in from the outline at a height: the floor's edge, the lip, its outer face's foot, which the underside is level with; and how far in the
# foot ring is: the numbers of plateSize's PLATE_LIP and PLATE_FOOT)
# (item 1955: the lip 2 mm higher than it was, a third as deep again: a dish, not a board; as high as it goes with one plate's underside still over the
# next one's lip in a stack)
PROFILE = [(0.0100, 0.0105), (0.0, 0.0178), (0.0008, 0.0087)]
ROUND_PROFILE = [(0.0124, 0.0090), (0.0, 0.0180), (0.0010, 0.0080)]
FOOT, ROUND_FOOT = 0.0235, 0.0396


def back_of(name):
    """which underside a design's is"""
    kind, i = name[:name.index("Plate")], name[-1]
    return ("Round" if kind == "Mame" else kind) + ("P" if kind + i in PORCELAIN else "")


def halved(a):
    h, w = a.shape[:2]
    return a.reshape(h // 2, 2, w // 2, 2, -1).mean(axis=(1, 3)).reshape((h // 2, w // 2) + a.shape[2:])


def spread(col, e):
    """what's outside its outline the colour of its edge, so a smaller copy of the picture doesn't bring the next cell's in"""
    h, w = e.shape
    out, on = col.copy(), e > 0
    for _ in range(PAD * 2 + 6):
        near = np.zeros_like(out)
        n = np.zeros((h, w, 1), F32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            q = np.roll(on, (dy, dx), (0, 1))[..., None]
            near += np.roll(out, (dy, dx), (0, 1)) * q
            n += q
        new = (~on) & (n[..., 0] > 0)
        out[new] = (near / np.maximum(n, 1))[new]
        on = on | new
    return out


def clay_of(p, s):
    """the bare clay: a red-brown stoneware, sandy"""
    n = fbm(askew(p), 26, s, 4)
    d1, _, who = cells(p * np.asarray((1, 1, 0), F32), 240, s + 3)
    c = mix((0.44, 0.285, 0.19), (0.615, 0.43, 0.30), smooth(0.25, 0.75, n))
    return mix(c, mix((0.28, 0.17, 0.11), (0.78, 0.66, 0.53), who), smooth(0.26, 0.1, d1) * 0.55)


WHITE_BACK, COBALT = np.asarray((0.905, 0.922, 0.925), F32), np.asarray((0.115, 0.205, 0.50), F32)
SHADE = ((0.0, 0.88), (0.10, 0.99), (0.24, 1.10), (0.45, 0.97), (0.80, 0.82), (1.0, 0.73), (1.20, 0.79), (1.7, 0.905), (2.8, 0.975), (4.5, 1.0))
# (the clear glaze pooled where the wall comes down to the floor: blue on the white porcelain, brown on the stoneware)
POOLED = {name: (1.25, 1.02, 0.78) if name in ("Long1", "Wide1", "Round0", "Mame0", "Mame3") else (0.96, 1.0, 1.06) for name in NAMES}
# (a few at a time: numpy lets go of the interpreter as it works)
FACES = dict(zip(NAMES, ThreadPoolExecutor(6).map(lambda n: paint(n, CELLS[n][2], CELLS[n][3], PAD), NAMES)))
IN = np.zeros((S, S), F32)             # (how far in from its outline, against how wide its wall is; under 0 outside)
for name in NAMES:
    f = FACES.pop(name)
    x, y, w, h = CELLS[name]
    small, inside = halved(f.col), halved(f.e)
    # (its form shaded in, as little light as gets there: the foot of its wall, the lip's own bead a little lighter)
    q = inside / (PROFILE if f.kind in CORNERED else ROUND_PROFILE)[0][0]
    small = np.clip(small * (np.interp(q, *zip(*SHADE))[..., None] ** np.asarray(POOLED[name])).astype(F32), 0, 1)
    COL[y:y + h, x:x + w] = spread(small, inside)
    HIGH[y:y + h, x:x + w] = halved(f.up)
    ROUGH[y:y + h, x:x + w] = halved(f.rough)
    IN[y:y + h, x:x + w] = q
    # ---- its outer face: the edge's own colour run down it, ending in a wavering line a little darker, the clay bare under it
    sx, sy, sw, sh = STRIPS[name]
    pts = np.asarray([p for p, _ in points(f.kind)] + [points(f.kind)[0][0]])
    into = np.asarray([q for _, q in points(f.kind)] + [points(f.kind)[0][1]])
    t = np.linspace(0, len(pts) - 1 - 1e-6, sw)
    j = t.astype(int)
    q = (t - j)[:, None]
    at_ = pts[j] * (1 - q) + pts[j + 1] * q + (into[j] * (1 - q) + into[j + 1] * q) * 0.0062
    a, b = half_of(f.kind)
    px = np.clip(((at_[:, 0] / (2 * a)) * (w - 2 * PAD) + w / 2).astype(int), 0, w - 1)
    py = np.clip(((-at_[:, 1] / (2 * b)) * (h - 2 * PAD) + h / 2).astype(int), 0, h - 1)
    glaze = small[py, px]
    p = np.stack([np.cos(t / (len(pts) - 1) * TAU), np.sin(t / (len(pts) - 1) * TAU), np.full(sw, f.seed * 0.1)], -1).astype(F32)
    # (the porcelain's glazed all the way down, white from under its lip's own colour)
    white = name.replace("Plate", "") in PORCELAIN
    end = 99 if white else 7.4 + 3.2 * (fbm(p, 9, 5, 3) - 0.5) + 1.8 * (noise(p, 34, 7) - 0.5)
    for row in range(sh):
        # (darker toward what it stands on, the light kept from it there)
        shade = 1 - 0.22 * smooth(6.5, 11.5, row)
        c = mix(glaze, WHITE_BACK, smooth(2.2, 4.0, row) * 0.92) if white else mix(glaze, glaze * 0.62, np.exp(-((row - end + 1.0) / 1.0) ** 2) * 0.8)
        q3 = np.stack([np.arange(sw) * 0.0004, np.full(sw, row * 0.0006), np.full(sw, f.seed * 0.01)], -1).astype(F32)
        COL[sy + row, sx:sx + sw] = mix(c, clay_of(q3, 9), smooth(end - 0.5, end + 0.5, row)) * shade
        ROUGH[sy + row, sx:sx + sw] = mix(0.3, 0.88, smooth(end - 0.5, end + 0.5, row))
        HIGH[sy + row, sx:sx + sw] = 0
    print("PAINTED", name)


def mark(x, y):
    """the kiln's mark pressed in: 火 (the shop's own first letter) in a square 14 mm across: how deep (0..1)"""
    def stroke(ax, ay, bx, by, wide):
        px, py, dx, dy = x - ax, y - ay, bx - ax, by - ay
        t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
        return smooth(0.0004, -0.0004, np.hypot(px - dx * t, py - dy * t) - wide)
    m = 0.001
    sq = np.maximum(np.abs(x), np.abs(y))
    out = smooth(8.0 * m, 7.4 * m, sq) * smooth(6.2 * m, 6.8 * m, sq)
    for q in ((0, 5.0, 0, 0.6, 0.9), (0, 0.6, -4.2, -4.8, 0.85), (0, 0.6, 4.4, -4.8, 0.85), (-4.0, 2.8, -2.6, 0.4, 0.75), (4.2, 3.0, 2.4, 0.6, 0.75)):
        out = np.maximum(out, stroke(*(v * m for v in q)))
    return out


for back in BACKS:
    kind, white = back.removesuffix("P"), back.endswith("P")
    x, y, w, h, across, deep = BACKS[back]
    fine = 3
    X, Y = np.meshgrid(((np.arange((w + 8) * fine) + 0.5) / fine - 4 - w / 2) * across / w, -((np.arange((h + 8) * fine) + 0.5) / fine - 4 - h / 2) * deep / h)
    X, Y = X.astype(F32), Y.astype(F32)
    p = np.stack([X, Y, np.full_like(X, 0.3)], -1)
    # (how far in it is, its foot ring 6 mm wide where the ink's lower edge is, a hollow within it)
    if kind in CORNERED:
        a, b, r = *half_of(kind), CORNERED[kind][2]
        qx, qy = np.abs(X) - (a - r), np.abs(Y) - (b - r)
        e = r - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)
        at_, wide = FOOT, 0.0036
        turned = 0.5 * fbm(p * np.asarray((0.35, 5.0, 1), F32), 60, 21, 3)
    else:
        e = R - np.hypot(X, Y)
        at_, wide = ROUND_FOOT, 0.0042
        turned = 0.5 + 0.5 * np.sin(np.hypot(X, Y) * TAU / 0.0068 + 0.6 * np.sin(np.arctan2(Y, X) * 3)) * 0.8
    ring = smooth(wide + 0.0010, wide - 0.0010, np.abs(e - at_))
    lip = np.exp(-((e - at_ + wide + 0.0016) / 0.0022) ** 2) + np.exp(-((e - at_ - wide - 0.0016) / 0.0022) ** 2)
    at_mark = X - (0 if kind == "Round" else 0.052)
    if white:
        # (white under a clear glaze, a breath of blue where it lies thick by the foot; the foot's own edge wiped bare, a thread of orange where the glaze stops
        # (火色); two cobalt lines round outside the foot and one in it, drawn on the wheel; the mark written in cobalt in a box)
        n = fbm(p, 22, 41, 3)
        pool = np.exp(-((e - at_ + wide + 0.0012) / 0.0034) ** 2) + np.exp(-((e - at_ - wide - 0.0012) / 0.0034) ** 2)
        c = WHITE_BACK * (0.975 + 0.05 * n[..., None])
        c = c * (1 - np.asarray((0.27, 0.165, 0.11), F32) * np.clip(pool, 0, 1)[..., None])
        drawn = lambda far, thick: smooth(thick + 0.0007, thick - 0.0004, np.abs(e - far))        # noqa: E731
        lines = drawn(0.0090, 0.0010) * (0.62 + 0.36 * n) + drawn(0.0126, 0.0006) * (0.55 + 0.35 * n) + drawn(at_ + 0.0125, 0.0007) * (0.55 + 0.35 * n)
        c = mix(c, COBALT, np.clip(lines, 0, 1) * 0.92)
        c = mix(c, COBALT * 0.9, mark(at_mark / 1.25, Y / 1.25) * (0.72 + 0.28 * n))
        edge = smooth(wide * 0.62 + 0.0006, wide * 0.62 - 0.0006, np.abs(e - at_))
        c = mix(c, np.asarray((0.80, 0.49, 0.29), F32), smooth(0.0010, 0.0, np.abs(np.abs(e - at_) - wide * 0.72)) * 0.45)
        c = mix(c, np.asarray((0.845, 0.790, 0.715), F32), edge)
        up = 0.0034 * ring + 0.00005 * turned
        crop = lambda a: a.reshape(h + 8, fine, w + 8, fine, -1).mean(axis=(1, 3))        # noqa: E731
        sl = (slice(y - 4, y + h + 4), slice(x - 4, x + w + 4))
        COL[sl] = crop(np.clip(c, 0, 1))
        ROUGH[sl] = crop(mix(0.26, 0.82, edge))[..., 0]
        HIGH[sl] = crop(up)[..., 0]
        continue
    c = mix(clay_of(p, 9), np.asarray((0.735, 0.575, 0.435), F32), 0.36) * (0.94 + 0.10 * turned[..., None])
    # (a thin wash of ash glaze over what's outside the foot, let go before it in a wavering edge)
    glaze = smooth(0.0022, -0.0008, e - (at_ - wide - 0.0050) - 0.0050 * (fbm(p, 32, 33, 3) - 0.5) * 2)
    c = mix(c, c * np.asarray((1.22, 1.26, 1.24), F32) * 0.94 + 0.05, glaze * 0.75)
    c = mix(c, c * 0.62, np.exp(-((e - (at_ - wide - 0.0050)) / 0.0016) ** 2) * 0.35)
    c = mix(c, c * 1.20 + 0.03, ring * 0.85) * (1 - 0.42 * lip * (1 - ring))[..., None]
    c = c * (1 - 0.13 * smooth(at_ + wide, at_ + wide + 0.004, e))[..., None]
    deep_ = mark(at_mark, Y)
    c = c * (1 - 0.50 * deep_)[..., None]
    up = 0.0034 * ring + 0.00016 * turned + 0.0002 * glaze - 0.0008 * deep_
    crop = lambda a: a.reshape(h + 8, fine, w + 8, fine, -1).mean(axis=(1, 3))        # noqa: E731
    sl = (slice(y - 4, y + h + 4), slice(x - 4, x + w + 4))
    COL[sl] = crop(np.clip(c, 0, 1))
    ROUGH[sl] = crop(mix(0.86, 0.46, glaze))[..., 0]
    HIGH[sl] = crop(up)[..., 0]
x, y, w, h = INK
COL[y:y + h, x:x + w] = (0.135, 0.09, 0.07)
ROUGH[y:y + h, x:x + w] = 1.0

# ---- the normals at half its size, off the heights (each cell's own metres a pixel), and the plate's own form: how its face leans in toward its middle
# (degrees) by how far in from its outline (its wall 1 wide: FORM), against how the mesh's own does (its wall one straight slope, its floor level)
FORM = ((0.0, -38), (0.10, -12), (0.20, 22), (0.32, 43), (0.60, 39), (0.86, 28), (1.0, 21), (1.35, 10), (1.8, 3), (2.4, 0), (99, 0))
NORMAL = np.zeros((S // 2, S // 2, 3), F32) + np.asarray((0.5, 0.5, 1.0), F32)
for name in [*NAMES, *BACKS]:
    back = name in BACKS
    x, y, w, h = (v // 2 for v in (BACKS if back else CELLS)[name][:4])
    kind = name.removesuffix("P") if back else name[:name.index("Plate")]
    a, b = half_of(kind)
    up = halved(HIGH[y * 2:(y + h) * 2, x * 2:(x + w) * 2])
    gy, gx = np.gradient(up)
    sx, sy = (BACKS[name][4] / w, BACKS[name][5] / h) if back else (2 * a / (w - PAD), 2 * b / (h - PAD))
    v = np.stack([-gx / sx, gy / sy, np.ones_like(up)], -1) * np.asarray((1.5, 1.5, 1), F32)
    if not back:
        q = halved(IN[y * 2:(y + h) * 2, x * 2:(x + w) * 2])
        prof = PROFILE if kind in CORNERED else ROUND_PROFILE
        own = math.degrees(math.atan2(prof[1][1] - prof[0][1], prof[0][0])) * smooth(1.04, 0.96, q)
        lean = np.radians(np.interp(q, [v_[0] for v_ in FORM], [v_[1] for v_ in FORM]) - own).astype(F32)
        ey, ex = np.gradient(blur(q, 1))
        ex, ey = ex / sx, -ey / sy
        far = np.maximum(np.hypot(ex, ey), 1e-6)
        v = v + np.stack([ex / far * np.tan(lean), ey / far * np.tan(lean), np.zeros_like(q)], -1)
    v /= np.linalg.norm(v, axis=-1, keepdims=True)
    NORMAL[y:y + h, x:x + w] = v * 0.5 + 0.5


def picture(name, a, data=False, quality=90):
    """a picture packed as it goes out"""
    h, w = a.shape[:2]
    raw = bpy.data.images.new(name + "_raw", w, h)
    if data:
        raw.colorspace_settings.name = "Non-Color"
    raw.pixels.foreach_set(np.concatenate([np.clip(a[::-1], 0, 1), np.ones((h, w, 1), F32)], -1).astype(F32).ravel())
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, name + ".webp")
        raw.filepath_raw, raw.file_format = path, "WEBP"
        raw.save(quality=quality)
        bpy.data.images.remove(raw)
        img = bpy.data.images.load(path)
        img.name = name
        if data:
            img.colorspace_settings.name = "Non-Color"
        img.pack()
    return img


rough = halved(halved(ROUGH))
MASK = np.stack([np.ones_like(rough), rough, np.zeros_like(rough)], -1)
mat = bpy.data.materials.new("PlateWare")
mat.use_nodes = True
mat.use_backface_culling = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]


def tex(img):
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = img
    return n


nt.links.new(tex(picture("T_PlateWare", COL)).outputs[0], bsdf.inputs["Base Color"])
nm = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(tex(picture("T_PlateWareN", NORMAL, True)).outputs[0], nm.inputs["Color"])
nt.links.new(nm.outputs[0], bsdf.inputs["Normal"])
sep = nt.nodes.new("ShaderNodeSeparateColor")
nt.links.new(tex(picture("T_PlateWareR", MASK, True)).outputs[0], sep.inputs[0])
nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

# =====================================================================
# The plates
# =====================================================================
INK_WIDE = 0.0018                       # (the bar's metres, whatever size it's drawn)
DRAWN = {"Round": 0.21 / 0.26, "Mame": 0.145 / 0.26}


def by_hand(kind, i, n):
    """how far in its edge is at each point (0..1 of 2 mm) and how much lower its lip (0..1 of 1 mm), going slowly round it"""
    r = np.random.default_rng(crc(f"{kind}{i}"))
    t = np.arange(n) / n * TAU
    w = lambda: 0.5 + 0.5 * (0.55 * np.sin(t + r.random() * TAU) + 0.3 * np.sin(2 * t + r.random() * TAU) + 0.15 * np.sin(3 * t + r.random() * TAU))        # noqa: E731
    return w(), w()


def plate(name):
    kind, i = name[:name.index("Plate")], int(name[-1])
    prof = PROFILE if kind in CORNERED else ROUND_PROFILE
    pts = points(kind)
    n = len(pts)
    a, b = half_of(kind)
    grow = 1 / DRAWN.get(kind, 1.0)
    inn, low = by_hand(kind, i, n)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")

    def ring(d, h, k):
        # (the wavering all in its edge and its lip, none in its floor or its foot; the corners' own round drawn in by the way in from each)
        edge = (0.0, 1.0, 1.0, 0.0)[k]
        out = []
        for j, ((x, y), (dx, dy)) in enumerate(pts):
            q = d + 0.002 * grow * inn[j] * edge
            drop = 0.001 * grow * low[j] * (0.0, 1.0, 0.0, 0.0)[k]
            out.append((x + dx * q, y + dy * q, h - drop))
        return out
    rings = [[bm.verts.new(p) for p in ring(d, h, k)] for k, (d, h) in enumerate(prof)]
    cx, cy, cw, ch = CELLS[name]
    sx, sy, sw, sh = STRIPS[name]
    kx, ky, kw, kh, k_across, k_deep = BACKS[back_of(name)]

    def top(co):
        return ((cx + cw / 2 + co.x / (2 * a) * (cw - 2 * PAD)) / S, 1 - (cy + ch / 2 - co.y / (2 * b) * (ch - 2 * PAD)) / S)

    def bare(co):
        # (seen from under it: turned over along its length, its mark the right way round)
        return ((kx + kw / 2 + co.x / k_across * kw) / S, 1 - (ky + kh / 2 + co.y / k_deep * kh) / S)
    for k, (ra, rb) in enumerate(zip(rings, rings[1:])):
        for j in range(n):
            f = bm.faces.new((ra[j], ra[(j + 1) % n], rb[(j + 1) % n], rb[j]))
            for lp, (u, v) in zip(f.loops, ((j, 0), (j + 1, 0), (j + 1, 1), (j, 1))):
                if k == 1:
                    lp[uv].uv = ((sx + 0.5 + u / n * (sw - 1)) / S, 1 - (sy + 0.6 + v * (sh - 1.4)) / S)
                else:
                    lp[uv].uv = top(lp.vert.co)
    # (the floor and the recess, each a ladder of quads straight across its length)
    for r_, how in ((rings[0], top), (rings[-1], bare)):
        for j in range(n // 2 - 1):
            f = bm.faces.new((r_[j], r_[j + 1], r_[n - 2 - j], r_[n - 1 - j]))
            for lp in f.loops:
                lp[uv].uv = how(lp.vert.co)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.smooth = abs(f.normal.z) < 0.98
    # (its lip a sharp edge: the wall's light its own, the outer face's its own)
    for j in range(n):
        bm.edges.get((rings[1][j], rings[1][(j + 1) % n])).smooth = False
    tris = sum(len(f.verts) - 2 for f in bm.faces)
    # ---- the ink's shell: out from the lip and from its outer face's foot, then in to the foot ring, inside out
    w = INK_WIDE * grow
    ix, iy, iw, ih = INK
    spot = ((ix + iw / 2) / S, 1 - (iy + ih / 2) / S)
    shell = []
    for k, (out, up) in ((1, (0.85, 0.6)), (2, (0.85, -0.55)), (3, (0.0, 0.0))):
        d, h = [*prof, (FOOT if kind in CORNERED else ROUND_FOOT, 0.0)][k]
        shell.append([bm.verts.new((x - dx * w * out, y - dy * w * out, max(z + w * up, -0.0004 if k == 3 else -1))) for (x, y, z), (_, (dx, dy)) in zip(ring(d, h, k), pts)])
    made = []
    for ra, rb in zip(shell, shell[1:]):
        for j in range(n):
            made.append(bm.faces.new((ra[j], rb[j], rb[(j + 1) % n], ra[(j + 1) % n])))
    bmesh.ops.recalc_face_normals(bm, faces=made)
    bm.normal_update()
    # (inside out: facing in, toward the plate)
    f = made[1]
    c = f.calc_center_median()
    if f.normal.x * c.x + f.normal.y * c.y > 0:
        bmesh.ops.reverse_faces(bm, faces=made)
    for f in made:
        f.smooth = True
        for lp in f.loops:
            lp[uv].uv = spot
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    print("PLATE", name, "TRIS", tris, "+", len(made) * 2, "ink")
    return o


plates = [plate(n) for n in NAMES]
root = bpy.data.objects.new("PlateWareRoot", None)
bpy.context.collection.objects.link(root)
for o in plates:
    o.parent = root
export_dish(root, [*plates, root], os.path.join(PROJECT, "public", "models", "plateWare.glb"), os.path.join(PROJECT, "blender", "tableware.blend"), None, ladder=False)
print("TABLEWARE_DONE", os.path.getsize(os.path.join(PROJECT, "public", "models", "plateWare.glb")))
