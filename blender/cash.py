# The shop's money, its models (item 1978, the owner's 「圖9、10，收銀抽屜與備用金的錢幣質感要提升」「每當切換幣值時它是會變動的(美、台、日幣，面額大小及實際
# 樣式)」): for each of the three currencies one file with its coins, its notes, a row of coins on edge, a pile of notes, a strapped hundred, and the two
# trays let into the drawers of the walnut stand under the till's tablet, all on one picture (scripts/cash-art.mjs draws the three) and one material.
# The game puts as many of them as there are into one shape a drawer (src/shops/grill/till/cashModel.ts).
#
#   node scripts/cash-art.mjs                                                        (the pictures first, into shots/cash-art)
#   blender -b -t 4 --factory-startup --python blender/cash.py -- <project> [JPY NTD USD]
#
# The coins and notes keep the real ones' sizes to each other (a note at 0.8 of its size, a coin at 0.88, as the till's things are); each lies flat, its
# middle at the origin, its underside at y 0, its picture upright seen from +z. In the game's frame (y up), as it's written here; P turns it to Blender's.
import json
import math
import os
import sys

import bpy

ARGS = sys.argv[sys.argv.index("--") + 1:]
ROOT = ARGS[0]
PAGES = os.path.join(ROOT, "shots", "cash-art")
OUT = os.path.join(ROOT, "public", "models")
PX = 1024
NOTE_MM, COIN_MM = 0.8e-3, 0.88e-3
# (as scripts/cash-art-data.mjs has them: long and high; across; and how thick each coin is)
NOTES = {
    "JPY": {10000: (160, 76), 5000: (156, 76), 1000: (150, 76)},
    "NTD": {1000: (160, 70), 500: (155, 70), 100: (145, 70)},
    "USD": {2000: (156, 66), 1000: (156, 66), 500: (156, 66), 100: (156, 66)},
}
COINS = {
    "JPY": {500: (26.5, 1.8), 100: (22.6, 1.7), 50: (21, 1.7), 10: (23.5, 1.5), 5: (22, 1.5), 1: (20, 1.5)},
    "NTD": {50: (28, 2.4), 10: (26, 1.9), 5: (22, 1.6), 1: (20, 1.6)},
    "USD": {25: (24.3, 1.75), 10: (17.9, 1.35), 5: (21.2, 1.95), 1: (19, 1.52)},
}
# (the lanes of the right drawer's tray and the wells of the left one's, from its left)
LANES = {"JPY": [500, 100, 100, 50, 10, 10, 5, 1], "NTD": [50, 50, 10, 10, 5, 1, 1], "USD": ["note", 25, 25, 10, 5, 1]}
WELLS = {"JPY": [10000, 5000, 1000], "NTD": [1000, 500, 100], "USD": [2000, 1000, 500]}
# (a dollar's ones and fives are change: in the right drawer, the ones on the fives in one well)
NOTE_LANE = {"USD": [500, 100]}
# (the drawers' inside, blender/tilldesk.py's IN_W, IN_Z, IN_Y, about the drawer's middle: half its width, from its back to its front, its floor and its rim)
IN_W, IN_Z, IN_Y = 0.095, (-0.131, 0.163), (0.032, 0.114)
# (the trays: from as far back as it's ever seen, to the front; the rail along the front with the numbers on it)
HALF, BACK, RAIL, FRONT = 0.0945, -0.075, 0.1425, IN_Z[1] - 0.0005


def P(x, y, z):
    return (x, -z, y)


class Build:
    """a shape put together a face at a time: its corners, where each is on the picture, how light it is there (1 as it is)"""

    def __init__(self, page):
        self.page, self.v, self.f, self.uv, self.c, self.smooth = page, [], [], [], [], []

    def at(self, name, a, b):
        """a point of the picture's piece `name`: `a` across from its left, `b` down from its top (0 to 1)"""
        x, y, w, h = self.page[name]
        return ((x + 0.5 + a * (w - 1)) / PX, 1 - (y + 0.5 + b * (h - 1)) / PX)

    def face(self, pts, uvs, light=1.0, smooth=False):
        n = len(self.v)
        self.v += [P(*p) for p in pts]
        self.f.append(tuple(range(n, n + len(pts))))
        self.uv.append(uvs)
        self.c.append(light if isinstance(light, (list, tuple)) else [light] * len(pts))
        self.smooth.append(smooth)

    def flat(self, pts, name, light=1.0, smooth=False):
        """a face in one plain colour of the picture's"""
        self.face(pts, [self.at(name, 0.5, 0.5)] * len(pts), light, smooth)

    def make(self, name, mat, angle=38):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        lay = me.uv_layers.new(name="UVMap")
        col = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
        for pg, uvs, cs, sm in zip(me.polygons, self.uv, self.c, self.smooth):
            pg.use_smooth = sm
            for li, uv, k in zip(pg.loop_indices, uvs, cs):
                lay.data[li].uv = uv
                col.data[li].color = (k, k, k, 1)
        me.color_attributes.active_color = col
        me.materials.append(mat)
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        # (the faces' corners that meet made one, so what's round is lit as round; a corner sharper than `angle` stays one)
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.remove_doubles(threshold=1e-6)
        bpy.ops.object.mode_set(mode="OBJECT")
        me.set_sharp_from_angle(angle=math.radians(angle))
        o.select_set(False)
        return o


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


# ---------------------------------------------------------------- a coin
SIDES = 16
# (its picture runs a hair past its edge, 256 to 250: the dark line round it, as everything in the shop has, drawn there)
LINE = 256 / 250


def coin(b, v, r, t, side):
    """a coin lying flat: its face one flat piece cut straight across (no fan into its middle), and its edge round `side` of its sixteen sides, about the
    one toward +z"""
    n, R = SIDES, r * LINE
    ring = [(math.sin(2 * math.pi * (k + 0.5) / n), math.cos(2 * math.pi * (k + 0.5) / n)) for k in range(n)]
    pt = [(R * a, t, R * c) for a, c in ring]
    uv = [b.at(f"coin{v}", 0.5 + a / 2, 0.5 + c / 2) for a, c in ring]
    for k in range(n // 2 - 1):
        q = (k, k + 1, n - 2 - k, n - 1 - k)
        b.face([pt[i] for i in q], [uv[i] for i in q])
    # (the edge: one coin of the ten in its row's picture, run round)
    lo, hi = 0.4, 0.5
    for j in range(side):
        k = (j - side // 2 - 1) % n
        (a0, c0), (a1, c1) = ring[k], ring[(k + 1) % n]
        u0, u1 = (j % 8) / 8, (j % 8 + 1) / 8
        b.face([(r * a0, t, r * c0), (r * a0, 0, r * c0), (r * a1, 0, r * c1), (r * a1, t, r * c1)],
               [b.at(f"row{v}", u0, lo), b.at(f"row{v}", u0, hi), b.at(f"row{v}", u1, hi), b.at(f"row{v}", u1, lo)], [1, 0.62, 0.62, 1], True)


ARC, ARC_N = 104, 8


def coin_row(b, v, r, t):
    """ten coins on edge, one behind another from z 0 back, what's seen of them over their trough: the middle of their round at the origin's height + r,
    shaded where they go down into it"""
    n = 10 * t
    for j in range(ARC_N):
        g = [math.radians(-ARC + 2 * ARC * k / ARC_N) for k in (j, j + 1)]
        p = [(r * math.sin(a), r + r * math.cos(a)) for a in g]
        k = [min(1, max(0.34, 0.42 + 0.58 * (0.5 + 0.5 * math.cos(a)) ** 0.8)) for a in g]
        u = [j / ARC_N, (j + 1) / ARC_N]
        b.face([(p[0][0], p[0][1], 0), (p[1][0], p[1][1], 0), (p[1][0], p[1][1], -n), (p[0][0], p[0][1], -n)],
               [b.at(f"row{v}", u[0], 1), b.at(f"row{v}", u[1], 1), b.at(f"row{v}", u[1], 0), b.at(f"row{v}", u[0], 0)], [k[0], k[1], k[1], k[0]], True)


# ---------------------------------------------------------------- a note, a pile, a strapped hundred
INK = 0.0007


def note(b, v, l, h, curl):
    """one note lying: its face and its back, its ends lifted a little (`curl`), a fine dark line round it"""
    hx, hz, xs = l / 2, h / 2, (-0.5, -0.32, 0.0, 0.3, 0.5)
    up = lambda u: 0.0006 + curl[0] * max(0, (-u - 0.24) / 0.26) ** 1.6 + curl[1] * max(0, (u - 0.2) / 0.3) ** 1.6
    pt = [(u * l, up(u)) for u in xs]
    for k in range(4):
        (x0, y0), (x1, y1), a, c = pt[k], pt[k + 1], xs[k] + 0.5, xs[k + 1] + 0.5
        b.face([(x0, y0, hz), (x1, y1, hz), (x1, y1, -hz), (x0, y0, -hz)], [b.at(f"note{v}", a, 1), b.at(f"note{v}", c, 1), b.at(f"note{v}", c, 0), b.at(f"note{v}", a, 0)], 1, True)
        b.face([(x1, y1 - 0.0002, hz), (x0, y0 - 0.0002, hz), (x0, y0 - 0.0002, -hz), (x1, y1 - 0.0002, -hz)],
               [b.at(f"back{v}", 1 - c, 1), b.at(f"back{v}", 1 - a, 1), b.at(f"back{v}", 1 - a, 0), b.at(f"back{v}", 1 - c, 0)], 1, True)
        for z, s in ((hz, 1), (-hz, -1)):
            q = [(x0, y0, z), (x0, y0, z + s * INK), (x1, y1, z + s * INK), (x1, y1, z)]
            b.flat(q if s > 0 else q[::-1], "ink")
    for (x, y), s in ((pt[0], -1), (pt[4], 1)):
        q = [(x, y, hz + INK), (x + s * INK, y, hz + INK), (x + s * INK, y, -hz - INK), (x, y, -hz - INK)]
        b.flat(q if s > 0 else q[::-1], "ink")


def side_pics(cur, v):
    """the picture of a pile's long side and of its end: NT$'s notes are printed out to their edges, each its own; one for all the others"""
    first = v if cur == "NTD" else next(iter(NOTES[cur]))
    return f"long{first}", f"short{first}"


def hull(b, hx, hz, top):
    """the dark line round a pile: a box a hair bigger, seen from inside only (its far sides)"""
    x, z, y = hx + INK, hz + INK, top + INK * 0.6
    c = [(-x, z), (x, z), (x, -z), (-x, -z)]
    for k in range(4):
        (x0, z0), (x1, z1) = c[k], c[(k + 1) % 4]
        b.flat([(x0, y, z0), (x1, y, z1), (x1, 0, z1), (x0, 0, z0)], "ink")


def slab(b, cur, v, l, h):
    """a pile of a hundred of a note, a unit high (the game makes it as high as there are, its sides' picture cut off as high): its face, its four sides"""
    hx, hz = l / 2, h / 2
    lg, sh = side_pics(cur, v)
    b.face([(-hx, 1, hz), (hx, 1, hz), (hx, 1, -hz), (-hx, 1, -hz)], [b.at(f"note{v}", 0, 1), b.at(f"note{v}", 1, 1), b.at(f"note{v}", 1, 0), b.at(f"note{v}", 0, 0)])
    c = [(-hx, hz), (hx, hz), (hx, -hz), (-hx, -hz)]
    for k in range(4):
        (x0, z0), (x1, z1), pic = c[k], c[(k + 1) % 4], lg if k % 2 == 0 else sh
        b.face([(x0, 1, z0), (x0, 0, z0), (x1, 0, z1), (x1, 1, z1)], [b.at(pic, 0, 1), b.at(pic, 0, 0), b.at(pic, 1, 0), b.at(pic, 1, 1)], [0.96, 0.72, 0.72, 0.96])


HUNDRED = 0.0098


def hundred(b, cur, v, l, h):
    """a strapped hundred: the notes drawn in a little where their paper band goes round them"""
    hx, hz = l / 2, h / 2
    lg, sh = side_pics(cur, v)
    bw = h * 60 / 170 / 2
    xs = [-hx, -bw - 0.012, -bw, bw, bw + 0.012, hx]
    ys = [HUNDRED * k for k in (1, 0.985, 0.86, 0.86, 0.985, 1)]
    for k in range(5):
        x0, x1, y0, y1, a, c = xs[k], xs[k + 1], ys[k], ys[k + 1], 0.5 + xs[k] / l, 0.5 + xs[k + 1] / l
        if k != 2:
            b.face([(x0, y0, hz), (x1, y1, hz), (x1, y1, -hz), (x0, y0, -hz)], [b.at(f"note{v}", a, 1), b.at(f"note{v}", c, 1), b.at(f"note{v}", c, 0), b.at(f"note{v}", a, 0)], 1, True)
            for z, s in ((hz, 1), (-hz, -1)):
                q = [(x0, y0, z), (x0, 0, z), (x1, 0, z), (x1, y1, z)]
                uv = [b.at(lg, a, 1), b.at(lg, a, 0), b.at(lg, c, 0), b.at(lg, c, 1)]
                li = [0.96, 0.72, 0.72, 0.96]
                b.face(q if s > 0 else q[::-1], uv if s > 0 else uv[::-1], li if s > 0 else li[::-1])
    for x, s in ((-hx, -1), (hx, 1)):
        q = [(x, HUNDRED, hz), (x, 0, hz), (x, 0, -hz), (x, HUNDRED, -hz)]
        uv = [b.at(sh, 0, 1), b.at(sh, 0, 0), b.at(sh, 1, 0), b.at(sh, 1, 1)]
        li = [0.96, 0.72, 0.72, 0.96]
        b.face(q if s > 0 else q[::-1], uv if s > 0 else uv[::-1], li if s > 0 else li[::-1])
    # (the band: over its top, its words along it; down its two sides, its plain paper and its stripes)
    e, y = 0.00035, ys[2] + 0.00035
    w = hz + e
    b.face([(-bw, y, w), (bw, y, w), (bw, y, -w), (-bw, y, -w)], [b.at(f"band{v}", 0, 0), b.at(f"band{v}", 0, 1), b.at(f"band{v}", 1, 1), b.at(f"band{v}", 1, 0)])
    for z, s in ((w, 1), (-w, -1)):
        q = [(-bw, y, z), (-bw, 0, z), (bw, 0, z), (bw, y, z)]
        uv = [b.at(f"band{v}", 0.03, 0), b.at(f"band{v}", 0, 0), b.at(f"band{v}", 0, 1), b.at(f"band{v}", 0.03, 1)]
        b.face(q if s > 0 else q[::-1], uv if s > 0 else uv[::-1], [0.98, 0.78, 0.78, 0.98] if s > 0 else [0.98, 0.78, 0.78, 0.98][::-1])
    hull(b, hx, hz, HUNDRED)


# ---------------------------------------------------------------- the trays in the stand's two drawers
class Wood:
    """where a point of a tray is on the walnut's picture: its grain front to back, or across the drawer (the rail's)"""

    def __init__(self, b, across=False):
        self.b, self.across = b, across

    def __call__(self, x, z):
        a, c = (x + HALF) / (2 * HALF), (z - BACK) / (FRONT - BACK)
        a, c = min(1, max(0, a)), min(1, max(0, c))
        return self.b.at("wood", 0.15 + 0.7 * c, a) if self.across else self.b.at("wood", a, c)


def sheet(b, wood, x0, x1, z0, z1, y, light=1.0):
    """a level face of the walnut"""
    q = [(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)]
    b.face(q, [wood(p[0], p[2]) for p in q], light)


def rail(b, y, marks):
    """the board along the front, its top falling a little toward whoever's at it, the numbers on their little bone plates along it: `marks` [(what, x, wide)]"""
    wood = Wood(b, True)
    prof = [(RAIL, y - 0.0002), (RAIL + 0.0012, y + 0.0032), (RAIL + 0.0125, y + 0.0006), (FRONT, y - 0.0006)]
    for (z0, y0), (z1, y1), li in zip(prof, prof[1:], ((0.7, 1), (1, 1), (0.92, 0.7))):
        q = [(-HALF, y1, z1), (HALF, y1, z1), (HALF, y0, z0), (-HALF, y0, z0)]
        b.face(q, [wood(p[0], p[2]) for p in q], [li[1], li[1], li[0], li[0]], True)
    (z0, y0), (z1, y1) = prof[1], prof[2]
    k = (y1 - y0) / (z1 - z0)
    for what, x, w in marks:
        d = w * 34 / 82
        zm = (z0 + z1) / 2 + 0.0001
        za, zb = zm - d / 2, zm + d / 2
        ya, yb = y0 + k * (za - z0) + 0.0005, y0 + k * (zb - z0) + 0.0005
        b.face([(x - w / 2, yb, zb), (x + w / 2, yb, zb), (x + w / 2, ya, za), (x - w / 2, ya, za)],
               [b.at(f"plate{what}", 0, 1), b.at(f"plate{what}", 1, 1), b.at(f"plate{what}", 1, 0), b.at(f"plate{what}", 0, 0)])


def well(b, x0, x1, z0, z1, low, y):
    """a well for notes: its floor lined, dark toward its sides, and the sides of it that are seen (its two, and its back)"""
    wood = Wood(b)
    t = 0.004
    xs, zs = (x0, x0 + t, x1 - t, x1), (z0, z0 + t, z1)
    for i in range(3):
        for j in range(2):
            q = [(xs[i], low, zs[j + 1]), (xs[i + 1], low, zs[j + 1]), (xs[i + 1], low, zs[j]), (xs[i], low, zs[j])]
            b.flat(q, "felt", [0.45 if p[0] in (x0, x1) or p[2] == z0 else 1 for p in q])
    for x, s in ((x0, 1), (x1, -1)):
        q = [(x, y, z1), (x, low, z1), (x, low, z0), (x, y, z0)]
        uv, li = [wood(p[0] + s * (y - p[1]) * 0.5, p[2]) for p in q], [0.86, 0.42, 0.42, 0.86]
        b.face(q if s > 0 else q[::-1], uv if s > 0 else uv[::-1], li if s > 0 else li[::-1])
    q = [(x0, y, z0), (x0, low, z0), (x1, low, z0), (x1, y, z0)]
    b.face(q, [wood(p[0], p[2] + (y - p[1])) for p in q], [0.86, 0.42, 0.42, 0.86])


def spot(name, at, **data):
    """a place the game's told of: where, and what about it"""
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = P(*at)
    for k, v in data.items():
        e[k] = v
    return e


def coin_tray(b, cur):
    """the right drawer's: a walnut block with a trough for each row of coins, half as deep as they're high, its lips rounded; the dollar's with a well for
    its small notes beside them"""
    y, spots = 0.1075, []
    lanes = LANES[cur]
    gap = 0.0005
    wide = [((max(NOTES[cur][v][1] for v in NOTE_LANE[cur]) * NOTE_MM + 0.0016) if v == "note" else COINS[cur][v][0] * COIN_MM + 2 * gap) for v in lanes]
    wall = (2 * HALF - sum(wide)) / (len(lanes) + 1.6)
    wood, x, marks, seen = Wood(b), -HALF, {}, {}
    edge = [(-HALF, wall * 1.3)]
    x += wall * 1.3
    for i, (v, w) in enumerate(zip(lanes, wide)):
        cx = x + w / 2
        if v == "note":
            # (as deep as a strapped hundred on two dozen loose ones)
            low = y - 0.0135
            z0 = RAIL - 0.001 - max(NOTES[cur][k][0] for k in NOTE_LANE[cur]) * NOTE_MM - 0.0016
            well(b, cx - w / 2, cx + w / 2, z0, RAIL, low, y)
            sheet(b, wood, cx - w / 2, cx + w / 2, BACK, z0, y)
            for k in NOTE_LANE[cur]:
                spots.append((f"Well_{k}", (cx, low, RAIL - 0.001), dict(v=k, kind="note", l=NOTES[cur][k][0] * NOTE_MM)))
                marks.setdefault(f"${k // 100}", []).append(cx + (-1 if k == NOTE_LANE[cur][0] else 1) * w * 0.235)
        else:
            R, m = w / 2, 8
            # (from lip to lip: each lip rounded over, the trough between)
            pts = [(cx - R - min(0.0008, wall * 0.3), y)] + [(cx + R * math.cos(math.radians(a)), y + R * math.sin(math.radians(a))) for a in [-172 + (164 * k) / m for k in range(m + 1)]] + [(cx + R + min(0.0008, wall * 0.3), y)]
            for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
                q = [(xa, ya, RAIL), (xb, yb, RAIL), (xb, yb, BACK), (xa, ya, BACK)]
                li = [0.36 + 0.64 * max(0, 1 - (y - p[1]) / R) ** 1.3 for p in q]
                b.face(q, [wood(p[0] + (p[1] - y) * (0.35 if p[0] < cx else -0.35), p[2]) for p in q], li, True)
            n = seen.get(v, 0)
            seen[v] = n + 1
            spots.append((f"Lane_{v}_{n}", (cx, y - R + gap, RAIL), dict(v=v, kind="coin", l=RAIL - BACK)))
            marks.setdefault(str(v), []).append(cx)
        x += w
        edge.append((x, wall if i < len(lanes) - 1 else wall * 1.3))
        x += edge[-1][1]
    for i, (x0, w) in enumerate(edge):
        a = 0 if i == 0 or lanes[i - 1] == "note" else min(0.0008, wall * 0.3)
        c = 0 if i == len(lanes) or lanes[i] == "note" else min(0.0008, wall * 0.3)
        sheet(b, wood, x0 + a, x0 + w - c, BACK, RAIL, y)
    pitch = min(min(wide), 0.0215)
    rail(b, y, [(k, sum(v) / len(v), min(0.0172, pitch * 0.92) if len(k) < 4 else 0.02) for k, v in marks.items()])
    return spots


def note_tray(b, cur):
    """the left drawer's: three wells side by side, as wide as its notes, a board behind them"""
    # (as deep as the highest pile's to come a little over its rim: the yen's strapped thousands on near a hundred more)
    y, low, wells, spots = 0.1045, 0.0902 if cur == "JPY" else 0.0938, WELLS[cur], []
    w = max(NOTES[cur][v][1] for v in wells) * NOTE_MM + 0.0014
    wall = (2 * HALF - 3 * w) / 4
    wood, marks = Wood(b), []
    long_ = max(NOTES[cur][v][0] for v in wells) * NOTE_MM + 0.0016
    z0 = RAIL - 0.001 - long_
    x = -HALF
    for i, v in enumerate(wells):
        sheet(b, wood, x, x + wall, z0, RAIL, y)
        x += wall
        well(b, x, x + w, z0, RAIL, low, y)
        spots.append((f"Well_{v}", (x + w / 2, low, RAIL - 0.001), dict(v=v, kind="note", l=NOTES[cur][v][0] * NOTE_MM)))
        marks.append((f"${v // 100}" if cur == "USD" else str(v), x + w / 2, 0.0205))
        x += w
    sheet(b, wood, x, HALF, z0, RAIL, y)
    sheet(b, wood, -HALF, HALF, BACK, z0, y)
    # (on the board behind them a brass plate, the shop's name and what the drawer's for)
    pw = 0.066
    pz, pd = z0 - 0.011, pw * 70 / 182
    q = [(-pw / 2, y + 0.0008, pz), (pw / 2, y + 0.0008, pz), (pw / 2, y + 0.0008, pz - pd), (-pw / 2, y + 0.0008, pz - pd)]
    b.face(q, [b.at("plaque", 0, 1), b.at("plaque", 1, 1), b.at("plaque", 1, 0), b.at("plaque", 0, 0)])
    b.flat([(-pw / 2, y + 0.0008, pz), (-pw / 2, y, pz), (pw / 2, y, pz), (pw / 2, y + 0.0008, pz)], "ink")
    rail(b, y, marks)
    return spots


# ---------------------------------------------------------------- a currency's file
def material(cur):
    m = bpy.data.materials.new("Cash")
    m.use_nodes = True
    nt = m.node_tree
    bs = nt.nodes["Principled BSDF"]

    def image(what, colour):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(os.path.join(PAGES, f"{cur}-{what}.webp"))
        n.image.colorspace_settings.name = "sRGB" if colour else "Non-Color"
        return n
    nt.links.new(image("map", True).outputs[0], bs.inputs["Base Color"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(image("normal", False).outputs[0], nm.inputs["Color"])
    nt.links.new(nm.outputs[0], bs.inputs["Normal"])
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(image("mr", False).outputs[0], sep.inputs[0])
    nt.links.new(sep.outputs["Green"], bs.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bs.inputs["Metallic"])
    return m


def money(cur):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    page = json.load(open(os.path.join(PAGES, f"{cur}.json"), encoding="utf8"))
    m, made, places = material(cur), [], []

    def one(name, draw, *args, **kw):
        b = Build(page)
        got = draw(b, *args)
        o = b.make(name, m, **kw)
        made.append(o)
        return o, got
    for v, (d, t) in COINS[cur].items():
        r, th = d / 2 * COIN_MM, t * COIN_MM
        for name, side in ((f"Coin{v}", SIDES), (f"Tile{v}", 8)):
            o, _ = one(name, coin, v, r, th, side)
            o["r"], o["t"] = r, th
        o, _ = one(f"Row{v}", coin_row, v, r, th)
        o["r"], o["t"] = r, th
    for i, (v, (l, h)) in enumerate(NOTES[cur].items()):
        l, h = l * NOTE_MM, h * NOTE_MM
        one(f"Note{v}", note, v, l, h, ((0.0016, 0.0009), (0.0007, 0.0019), (0.0012, 0.0014), (0.0005, 0.0017))[i])
        o, _ = one(f"Slab{v}", slab, cur, v, l, h)
        o["l"], o["w"] = l, h
        one(f"SlabInk{v}", lambda b, l=l, h=h: hull(b, l / 2, h / 2, 1))
        o, _ = one(f"Hundred{v}", hundred, cur, v, l, h)
        o["t"] = HUNDRED
    for name, draw in (("TrayCoins", coin_tray), ("TrayNotes", note_tray)):
        o, spots = one(name, draw, cur)
        for n, at, data in spots:
            e = spot(n, at, **data)
            e.parent = o
            places.append(e)
    print(cur, " ".join(f"{o.name}:{tris(o)}" for o in made))
    out = os.path.join(OUT, f"cash{cur}.glb")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=True, export_image_format="AUTO", export_vertex_color="ACTIVE", export_extras=True,
                              export_animations=False)
    print(cur, os.path.getsize(out) // 1024, "KB")


for c in ARGS[1:] or ["JPY", "NTD", "USD"]:
    money(c)
