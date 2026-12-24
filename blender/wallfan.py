"""The wall fan over the waiting benches (item 1884, the owner's, 2026-12-24: 「紅圈部份增加一台吊扇，可以切換與旋轉，它沒有鐵鏽」, a red ring on
the plaster between the menu's tags and the staff's outing photograph, and a picture of an old iron desk fan for its look: a cage of black wire,
a round metal plate in its middle, broad curved blades, a bent pipe for its stand). wallFan.glb.

The same fan hung on a wall, as an izakaya's is: the cage and its motor in a yoke of bent pipe, the yoke turning on a neck at the end of a
bent pipe off a plate on the wall; its pull switch in a box of its own beside it, two cords out of its foot (a ball chain and a turned bead
each: ivory for the speeds, vermilion for the swing). Black enamel, worn bright along its edges, satin steel: no rust.

three's frame (y up, the wall at z = 0, its front toward +z, x along the wall); the hub's height at y = 0. In the room's wall's units.
- "FanBase": the plate (under the cage, PLATE_Y), the pipe up out of it to the neck, the neck, the pull switch's box on the wall beside it (SWITCH), the cables and their clips. Still
- "FanHead": the yoke, the cage's rim, the motor, the front's round plate; its origin on the neck's axis (PIVOT out from the wall): the game
  turns it about y (its swing from side to side). "FanWires": the cage's wires, the same origin, turned with it (apart: no ink round them)
- "FanCordSpeed", "FanCordSwing": the pull cords, each about its guide's foot (FAN_CORD long to its bead): the game draws them down
- "FanBlades": four blades and their hub, about z through their own origin: the game puts them at (0, 0, HUB) in the head, tilted TILT down
The cage tilts TILT down in its yoke (about the two bolts at its sides), to those sat under it: made so here, but for the blades (the game's).

The wires are three-sided and stop at the front's plate and the motor: none runs into a middle point (docs/MODELING.md). One picture, 512
square (PICTURE below): the front's plate with the shop's name, a blade, the enamel round a pipe (a sheen along its top, worn bright here and
there), the motor, the wall's plate.

(Items' sizes set from the room: FAN_CABLE_TOP, the rail over it from the hub's height; FAN_CORD, how long the cords hang.)

Run:
    blender -b --factory-startup --python blender/wallfan.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, fbm, image, ladder_fill, smooth  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(1884)

R = 0.165           # the cage's rim
PIVOT = 0.085       # the neck's axis, out from the wall
HUB = 0.085         # the rim's plane and the blades', out from the neck's axis
TILT = math.radians(10)
FRONT = 0.046       # the cage's front, out from the rim's plane
PLATE_R = 0.052     # the front's round plate


def P(v):
    """three's frame into Blender's"""
    return Vector((v[0], -v[2], v[1]))


def V3(x, y, z):
    return Vector((x, y, z))


# =====================================================================
# The picture: 512 square, rows from its foot (v up)
# =====================================================================
S = 512
RECT = {
    "name": (4, 260, 252, 508),       # the front's plate, square on
    "blade": (260, 260, 508, 508),    # a blade: from its root (left) to its tip, its leading edge at the foot
    "pipe": (4, 132, 252, 252),       # the enamel round a pipe: along it across, round it up (0 its underside, a half its top)
    "motor": (4, 4, 252, 124),        # the motor: round it across, from its back (foot) to the blades
    "plate": (260, 132, 340, 252),    # the wall's plate, square on
    "dark": (448, 180, 508, 252),     # plain enamel
    "box": (352, 180, 440, 252),      # the pull switch's box, square on
    "chain": (352, 156, 508, 172),    # the pull cords' ball chain: along it across, round it up
    "ivory": (352, 132, 424, 150),    # their beads: the speeds' ivory
    "red": (436, 132, 508, 150),      # and the swing's vermilion, round each across, from its foot up
    "wire": (260, 4, 508, 124),       # the wires: along across, round up
}
px = np.zeros((S, S, 3), np.float32)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) + 0.5


def lin(*c):
    c = np.asarray(c, np.float32) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


def cells(r):
    x0, y0, x1, y1 = r
    h, w = y1 - y0, x1 - x0
    v, u = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
    return u / w, v / h, w, h


def put(r, col):
    x0, y0, x1, y1 = r
    px[y0:y1, x0:x1] = np.clip(col, 0, 1)


def noise(w, h, cx, cy):
    n = max(w, h)
    return fbm(n, cx, cy)[:h, :w].astype(np.float32)


def mixc(a, b, k):
    return a * (1 - k[..., None]) + b * k[..., None]


ENAMEL, ENAMEL_HI, WORN = lin(38, 37, 40), lin(92, 92, 98), lin(168, 164, 156)
STEEL, STEEL_LO, STEEL_HI = lin(176, 178, 180), lin(104, 106, 110), lin(232, 232, 230)

# (the enamel round a pipe: near black, a soft sheen along its top, a thin line of it worn bright just beside that, in stretches)
for key, sheen, worn in (("pipe", 0.75, 0.55), ("wire", 0.55, 0.22)):
    u, v, w, h = cells(RECT[key])
    top = np.exp(-((v - 0.56) / 0.12) ** 2)
    c = mixc(np.broadcast_to(ENAMEL, (h, w, 3)) * (0.72 + 0.5 * smooth(0.0, 0.5, v) * smooth(1.0, 0.6, v))[..., None], ENAMEL_HI, sheen * top)
    n = noise(w, h, 9, 3)
    c = mixc(c, WORN, worn * np.exp(-((v - 0.5) / 0.05) ** 2) * smooth(0.52, 0.66, n))
    put(RECT[key], c * (0.96 + 0.08 * noise(w, h, 24, 24))[..., None])

# (plain enamel, a faint mottle; the wall's plate: its edge worn bright, two round-headed screws, a shade under the pipe)
u, v, w, h = cells(RECT["dark"])
put(RECT["dark"], np.broadcast_to(ENAMEL, (h, w, 3)) * (0.9 + 0.25 * noise(w, h, 12, 12))[..., None])
u, v, w, h = cells(RECT["chain"])
ball = np.clip(np.sin(u * math.pi * 26) ** 2 * 1.5 - 0.2, 0, 1) * (0.45 + 0.55 * np.sin(v * math.pi))
put(RECT["chain"], mixc(np.broadcast_to(lin(50, 48, 46), (h, w, 3)), STEEL_HI, ball))
for key, col in (("ivory", (236, 226, 204)), ("red", (196, 52, 34))):
    u, v, w, h = cells(RECT[key])
    put(RECT[key], np.broadcast_to(lin(*col), (h, w, 3)) * (0.62 + 0.45 * smooth(0.0, 0.7, v) + 0.12 * np.exp(-((v - 0.66) / 0.1) ** 2))[..., None])
u, v, w, h = cells(RECT["plate"])
c = np.broadcast_to(ENAMEL, (h, w, 3)) * (0.95 + 0.25 * noise(w, h, 6, 8))[..., None] * (0.85 + 0.35 * v)[..., None]
edge = np.minimum(np.minimum(u, 1 - u) * w, np.minimum(v, 1 - v) * h)
c = mixc(c, ENAMEL_HI, 0.8 * smooth(7, 3, edge))
c = mixc(c, WORN, 0.6 * smooth(4, 1.5, edge) * smooth(0.42, 0.6, noise(w, h, 8, 10)))
for sy in (0.13, 0.87):
    d = np.hypot((u - 0.5) * w, (v - sy) * h)
    c = mixc(c, lin(16, 15, 16), smooth(10.5, 9.0, d))
    c = mixc(c, STEEL_LO, smooth(8.6, 7.6, d))
    c = mixc(c, STEEL_HI, 0.7 * smooth(7.5, 2, np.hypot((u - 0.5) * w + 2.2, (v - sy) * h - 2.2)))
    c = mixc(c, lin(22, 21, 22), smooth(1.5, 0.7, np.abs((u - 0.5) * w * 0.8 + (v - sy) * h * 0.6)) * smooth(7.5, 6.5, d))
put(RECT["plate"], c)
# (the pull switch's box: black enamel, its edge worn; three bars on it, low to high, cream, over a plate's name line)
u, v, w, h = cells(RECT["box"])
c = np.broadcast_to(ENAMEL, (h, w, 3)) * (0.95 + 0.25 * noise(w, h, 7, 7))[..., None] * (0.85 + 0.35 * v)[..., None]
edge = np.minimum(np.minimum(u, 1 - u) * w, np.minimum(v, 1 - v) * h)
c = mixc(c, ENAMEL_HI, 0.8 * smooth(7, 3, edge))
c = mixc(c, WORN, 0.55 * smooth(4, 1.5, edge) * smooth(0.42, 0.6, noise(w, h, 8, 10)))
for k in range(3):
    x0_, tall = 0.3 + 0.2 * k, 0.14 + 0.12 * k
    bar = smooth(0.062, 0.05, np.abs(u - x0_)) * smooth(0.34 - 0.01, 0.34, v) * smooth(0.34 + tall + 0.01, 0.34 + tall, v)
    c = mixc(c, lin(232, 224, 204), 0.92 * bar)
c = mixc(c, lin(196, 52, 34), 0.9 * smooth(0.018, 0.008, np.abs(v - 0.25)) * smooth(0.3, 0.29, np.abs(u - 0.5)))
put(RECT["box"], c)

# (the motor: black, a brighter band round its shoulder, a ring of slots for its air, a satin cap at its back)
u, v, w, h = cells(RECT["motor"])
c = np.broadcast_to(ENAMEL, (h, w, 3)) * (0.8 + 0.5 * np.exp(-((v - 0.72) / 0.16) ** 2))[..., None]
c = mixc(c, ENAMEL_HI, 0.55 * np.exp(-((v - 0.76) / 0.05) ** 2))
slot = smooth(0.36, 0.28, np.abs((u * 14) % 1 - 0.5)) * smooth(0.36, 0.40, v) * smooth(0.62, 0.58, v)
c = mixc(c, lin(9, 9, 10), slot)
c = mixc(c, STEEL_LO, smooth(0.14, 0.10, v))
put(RECT["motor"], c)

# (a blade: satin aluminium, its sheen across it, brushed along it, shaded at its root under the hub's cap, its rolled edge brighter)
u, v, w, h = cells(RECT["blade"])
n = noise(w, h, 3, 40)
sheen = 0.5 + 0.5 * np.exp(-((v - 0.62 + 0.12 * u) / 0.22) ** 2)
c = mixc(np.broadcast_to(STEEL_LO, (h, w, 3)), STEEL, sheen)
c = mixc(c, STEEL_HI, 0.55 * np.exp(-((v - 0.66 + 0.12 * u) / 0.07) ** 2))
c = c * (0.95 + 0.1 * n)[..., None] * (0.42 + 0.58 * smooth(0.0, 0.3, u))[..., None]
edge = np.minimum(np.minimum(v, 1 - v) * h, (1 - u) * w)
c = mixc(c, STEEL_HI, 0.65 * smooth(9, 3, edge))
put(RECT["blade"], c)


# (the front's plate: a rolled steel ring, a black dish within it, a ring of little dots, 火鉢 in a brush hand cut bright in it)
def glyph(ch, font):
    bpy.ops.object.text_add(location=(0, 0, 0))
    tx = bpy.context.view_layer.objects.active
    tx.data.body = ch
    tx.data.font = bpy.data.fonts.load(font, check_existing=True)
    tx.data.size = 1.0
    tx.data.align_x = "CENTER"
    tx.data.align_y = "CENTER"
    tx.data.resolution_u = 6
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.view_layer.objects.active
    bm_ = bmesh.new()
    bm_.from_mesh(o.data)
    bmesh.ops.triangulate(bm_, faces=bm_.faces[:])
    tris = [[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm_.faces]
    bm_.free()
    bpy.data.objects.remove(o)
    xs = [p[0] for t in tris for p in t]
    ys = [p[1] for t in tris for p in t]
    mx, my = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    k = 1 / max(max(xs) - min(xs), max(ys) - min(ys))
    return [[((x - mx) * k, (y - my) * k) for x, y in t] for t in tris]


SS = 4


def fill_tris(mask, tris, cx, cy, s):
    Hm, Wm = mask.shape
    for t in tris:
        Q = [((cx + x * s) * SS, (cy + y * s) * SS) for x, y in t]
        x0_, x1_ = int(max(0, min(p[0] for p in Q))), int(min(Wm - 1, max(p[0] for p in Q) + 1))
        y0_, y1_ = int(max(0, min(p[1] for p in Q))), int(min(Hm - 1, max(p[1] for p in Q) + 1))
        if x1_ < x0_ or y1_ < y0_:
            continue
        gy, gx = np.mgrid[y0_:y1_ + 1, x0_:x1_ + 1].astype(np.float32) + 0.5
        (ax, ay), (bx, by), (qx, qy) = Q
        d1 = (gx - bx) * (ay - by) - (ax - bx) * (gy - by)
        d2 = (gx - qx) * (by - qy) - (bx - qx) * (gy - qy)
        d3 = (gx - ax) * (qy - ay) - (qx - ax) * (gy - ay)
        mask[y0_:y1_ + 1, x0_:x1_ + 1] |= ~(((d1 < 0) | (d2 < 0) | (d3 < 0)) & ((d1 > 0) | (d2 > 0) | (d3 > 0)))


BRUSH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "YujiBoku-Regular.ttf")
u, v, w, h = cells(RECT["name"])
dx, dy = (u - 0.5) * w, (v - 0.5) * h
d, half = np.hypot(dx, dy), w / 2
ang = np.arctan2(dy, dx)
# (spun steel: its light in two fans across it, fine rings)
spun = 0.5 + 0.5 * np.cos(2 * (ang - 0.9))
ring = mixc(np.broadcast_to(STEEL_LO, (h, w, 3)), STEEL_HI, 0.25 + 0.6 * spun ** 2) * (0.95 + 0.05 * np.cos(d * 1.9))[..., None]
dish = np.broadcast_to(lin(30, 29, 32), (h, w, 3)) * (0.8 + 0.5 * spun ** 3 + 0.12 * noise(w, h, 10, 10))[..., None]
c = mixc(ring, dish, smooth(half * 0.74, half * 0.72, d))
c = c * (1 - 0.6 * np.exp(-((d - half * 0.745) / 2.6) ** 2) - 0.45 * smooth(half * 0.93, half * 1.0, d))[..., None]
c = mixc(c, STEEL_HI, 0.8 * np.exp(-((d - half * 0.69) / 1.3) ** 2))
dots = smooth(3.4, 2.4, np.hypot(d - half * 0.62, ((ang / (2 * math.pi) * 32 + 0.5) % 1 - 0.5) * 2 * math.pi * half * 0.62 / 32))
c = mixc(c, STEEL, 0.85 * dots)
mask = np.zeros((h * SS, w * SS), bool)
fill_tris(mask, glyph("火", BRUSH), w * 0.5 - half * 0.262, h * 0.5, half * 0.56)
fill_tris(mask, glyph("鉢", BRUSH), w * 0.5 + half * 0.262, h * 0.5, half * 0.56)
for _ in range(3):
    mask = mask | np.roll(mask, 1, 0) | np.roll(mask, -1, 0) | np.roll(mask, 1, 1) | np.roll(mask, -1, 1)
ink = mask.reshape(h, SS, w, SS).mean(axis=(1, 3)).astype(np.float32)
shade = np.roll(np.roll(ink, -2, 0), 2, 1)
c = c * (1 - 0.6 * shade * (1 - ink))[..., None]
c = mixc(c, lin(238, 234, 222), ink)
put(RECT["name"], c)
IMG = image("WallFanPicture", px)

MAT = bpy.data.materials.new("WallFanMetal")
MAT.use_nodes = True
bsdf = MAT.node_tree.nodes["Principled BSDF"]
tex = MAT.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = IMG
MAT.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Metallic"].default_value = 0.4
bsdf.inputs["Roughness"].default_value = 0.4


# =====================================================================
# Shapes, in three's frame
# =====================================================================
def uv_in(key, u, v):
    """a place in one of the picture's cells, a pixel in from its edge"""
    x0, y0, x1, y1 = RECT[key]
    return ((x0 + 1 + (x1 - x0 - 2) * u) / S, (y0 + 1 + (y1 - y0 - 2) * v) / S)


class Shape:
    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new()
        self.out = []       # faces that stand by themselves (a box's), and which way is out of each

    def face(self, vs, uvs, smooth_=True):
        f = self.bm.faces.new(vs)
        f.smooth = smooth_
        for lp, q in zip(f.loops, uvs):
            lp[self.uv].uv = q
        return f

    def tube(self, pts, r, n, key, closed=False, up=None, caps=True, turns=1.0, spin=0.0):
        """a pipe along `pts`, `n` round, its picture's sheen (v 0.5) toward `up` (from each point; three's up if not given)"""
        pts = [Vector(p) for p in pts]
        m = len(pts)
        rings, where, run = [], [], 0.0
        for i, p in enumerate(pts):
            a = pts[(i - 1) % m] if closed or i else p
            b = pts[(i + 1) % m] if closed or i < m - 1 else p
            t = (b - a).normalized()
            # (bent: as wide across the bend as along the straight)
            din, dout = (p - a), (b - p)
            wide = 1.0
            if din.length > 1e-9 and dout.length > 1e-9:
                wide = 1 / max(0.5, math.cos(din.angle(dout) / 2))
            u_ = Vector(up(p) if up else (0, 1, 0))
            side = t.cross(u_)
            if side.length < 1e-4:
                side = t.cross(Vector((1, 0, 0)))
            side.normalize()
            top = side.cross(t).normalized()
            bend = (dout.normalized() - din.normalized()) if din.length > 1e-9 and dout.length > 1e-9 else Vector((0, 0, 0))
            row = []
            for k in range(n):
                # (k 0 the underside's; half way round, the top's)
                th = 2 * math.pi * (k + spin) / n
                off = side * (math.sin(th) * r) - top * (math.cos(th) * r)
                if bend.length > 1e-3:
                    bd = bend.normalized()
                    off += bd * (off.dot(bd) * (wide - 1))
                row.append(self.bm.verts.new(P(p + off)))
            if i:
                run += (p - pts[i - 1]).length
            rings.append(row)
            where.append(run)
        if closed:
            total = run + (pts[0] - pts[-1]).length
        else:
            total = max(run, 1e-6)
        for i in range(m if closed else m - 1):
            j = (i + 1) % m
            u0, u1 = where[i] / total * turns, (where[i + 1] / total if i + 1 < m else 1.0) * turns
            u0, u1 = u0 % 1.0, (u1 % 1.0 or 1.0)
            if u1 < u0:
                u1 = 1.0
            for k in range(n):
                k2 = (k + 1) % n
                v0, v1 = k / n, (k + 1) / n
                self.face([rings[i][k], rings[i][k2], rings[j][k2], rings[j][k]],
                          [uv_in(key, u0, v0), uv_in(key, u0, v1), uv_in(key, u1, v1), uv_in(key, u1, v0)])
        if caps and not closed:
            for row in (rings[0], rings[-1]):
                for f in ladder_fill(self.bm, row):
                    for lp in f.loops:
                        lp[self.uv].uv = uv_in("dark", 0.5, 0.5)
        return rings

    def lathe(self, prof, n, key, at=(0, 0, 0), axis="z", caps=(True, True), v_of=None, flat_cap=None, start=0.0):
        """turned about z (or y) through `at`: `prof` (radius, along), `n` round, its ends closed with ladders"""
        L = [q[1] for q in prof]
        lo, hi = min(L), max(L)

        def pt(r, a, t):
            c, s = math.cos(t), math.sin(t)
            q = (r * c, r * s, a) if axis == "z" else (r * s, a, r * c)
            return P(Vector(q) + Vector(at))
        rings = [[self.bm.verts.new(pt(r, a, 2 * math.pi * (k + start) / n)) for k in range(n)] for r, a in prof]
        for i in range(len(prof) - 1):
            v0, v1 = ((v_of[i], v_of[i + 1]) if v_of else ((L[i] - lo) / max(hi - lo, 1e-9), (L[i + 1] - lo) / max(hi - lo, 1e-9)))
            for k in range(n):
                k2 = (k + 1) % n
                self.face([rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]],
                          [uv_in(key, k / n, v0), uv_in(key, (k + 1) / n, v0), uv_in(key, (k + 1) / n, v1), uv_in(key, k / n, v1)])
        for end, on in ((0, caps[0]), (-1, caps[1])):
            if not on:
                continue
            for f in ladder_fill(self.bm, rings[end]):
                f.smooth = False
                for lp in f.loops:
                    co = lp.vert.co
                    if flat_cap and end == -1:
                        lp[self.uv].uv = flat_cap(co)
                    else:
                        lp[self.uv].uv = uv_in("dark", 0.5, 0.5)
        return rings

    def box(self, lo, hi, key, bevel=0.004, front=True):
        """a block against the wall: its front (+z) edges bevelled, its picture square on; no back"""
        (x0, y0, z0), (x1, y1, z1) = lo, hi
        b = bevel
        rows = [[(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)],
                [(x0, y0, z1 - b), (x1, y0, z1 - b), (x1, y1, z1 - b), (x0, y1, z1 - b)],
                [(x0 + b, y0 + b, z1), (x1 - b, y0 + b, z1), (x1 - b, y1 - b, z1), (x0 + b, y1 - b, z1)]]
        q = lambda c: uv_in(key, (c[0] - x0) / (x1 - x0), (c[1] - y0) / (y1 - y0))
        mid = P(((x0 + x1) / 2, (y0 + y1) / 2, z0))
        n0 = len(self.bm.faces)
        for a, c in ((rows[0], rows[1]), (rows[1], rows[2])):
            for k in range(4):
                k2 = (k + 1) % 4
                four = [a[k], a[k2], c[k2], c[k]]
                self.face([self.bm.verts.new(P(Vector(p))) for p in four], [q(p) for p in four], False)
        self.face([self.bm.verts.new(P(Vector(p))) for p in rows[2]], [q(p) for p in rows[2]], False)
        self.out += [(f, f.calc_center_median() - mid) for f in list(self.bm.faces)[n0:]]

    def moved(self, m, since=0):
        """what's been made since `since` verts turned and moved (three's frame)"""
        C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        M = C @ m @ C.inverted()
        self.bm.verts.ensure_lookup_table()
        for v in self.bm.verts[since:]:
            v.co = M @ v.co

    def count(self):
        self.bm.verts.ensure_lookup_table()
        return len(self.bm.verts)

    def done(self, name, recalc=True):
        if recalc:
            bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        self.bm.normal_update()
        for f, o in self.out:
            if f.normal.dot(o) < 0:
                f.normal_flip()
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        me.materials.append(MAT)
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        o["tris"] = sum(len(p.vertices) - 2 for p in me.polygons)
        return o


def circle(r, n, z, start=0.0):
    return [(r * math.cos(2 * math.pi * (k + start) / n), r * math.sin(2 * math.pi * (k + start) / n), z) for k in range(n)]


TILTED = Matrix.Translation((0, 0, HUB)) @ Matrix.Rotation(TILT, 4, "X")
outward = lambda z: (lambda p: (Vector((p.x, p.y, 0)).normalized() * 0.55 + Vector((0, 0, 1))))

# ---- the wires (their own mesh: no ink round them, thin black lines as they are)
W = Shape()
WR = 0.0027
F_BEND, F_MID, B_BEND = R * 0.86, R * 0.6, R * 0.8
N_F, N_B = 16, 10
face_up = lambda p: Vector((p.x * 0.3, p.y * 0.3, 1))
for k in range(N_F):
    t = 2 * math.pi * (k + 0.5) / N_F
    c, s = math.cos(t), math.sin(t)
    W.tube([(c * PLATE_R * 0.93, s * PLATE_R * 0.93, FRONT - 0.002), (c * F_BEND, s * F_BEND, FRONT - 0.013), (c * R, s * R, 0.0)], WR, 3, "wire",
           up=face_up, caps=False)
for k in range(N_B):
    t = 2 * math.pi * (k + 0.5) / N_B
    c, s = math.cos(t), math.sin(t)
    W.tube([(c * 0.04, s * 0.04, -0.034), (c * B_BEND, s * B_BEND, -0.032), (c * R, s * R, 0.0)], WR, 3, "wire", up=lambda p: Vector((p.x, p.y, -0.6)), caps=False)
W.tube(circle(F_BEND, 18, FRONT - 0.013), WR * 1.25, 3, "wire", closed=True, up=face_up, turns=4)
W.tube(circle(F_MID, 16, FRONT - 0.0065), WR, 3, "wire", closed=True, up=face_up, turns=4)
W.tube(circle(B_BEND, 16, -0.032), WR * 1.1, 3, "wire", closed=True, up=lambda p: Vector((p.x, p.y, 0.2)), turns=4)
W.moved(TILTED)
WIRES = W.done("FanWires")

# ---- the head: the rim, the front's plate, the motor (tilted), the yoke and its bolts
H = Shape()
H.tube(circle(R, 24, 0.0), 0.0072, 4, "pipe", closed=True, up=face_up, turns=3, spin=0.5)
disc = lambda co: uv_in("name", 0.5 + co.x / (2 * PLATE_R), 0.5 + co.z / (2 * PLATE_R))
rings = H.lathe([(PLATE_R * 0.93, FRONT - 0.007), (PLATE_R, FRONT), (PLATE_R * 0.88, FRONT + 0.0055), (PLATE_R * 0.72, FRONT + 0.0015)],
                20, "name", caps=(False, True), flat_cap=disc)
# (its picture square on all over it, its rolled ring too)
for f in H.bm.faces:
    if any(v in rings[k] for v in f.verts for k in range(4)):
        for lp in f.loops:
            lp[H.uv].uv = disc(lp.vert.co)
H.lathe([(0.03, -0.072), (0.046, -0.058), (0.046, -0.014), (0.022, -0.006)], 12, "motor", caps=(True, False), v_of=(0.0, 0.3, 0.74, 1.0))
H.moved(TILTED)
RB = R + 0.0125
# (the yoke: from the bolts at the cage's sides round behind the motor to the neck; no nearer the wall, swung 32 degrees, than 2 cm)
half_yoke = [(RB, 0.0, HUB + 0.012), (RB, 0.0, HUB - 0.012), (RB - 0.021, 0.0, 0.05), (0.107, 0.0, 0.016), (0.05, 0.0, 0.0)]
H.tube([(-x, y, z) for x, y, z in half_yoke] + [(x, y, z) for x, y, z in reversed(half_yoke)], 0.0084, 4, "pipe", up=lambda p: (0, 1, 0), turns=1.0, spin=0.5)
for sx in (-1, 1):
    n0 = H.count()
    H.lathe([(0.0125, 0.0), (0.0085, 0.0075)], 6, "blade", caps=(False, True), v_of=(0.75, 0.6))
    H.moved(Matrix.Translation((sx * (RB + 0.004), 0, HUB)) @ Matrix.Rotation(sx * math.pi / 2, 4, "Y"), n0)
HEAD = H.done("FanHead")

# ---- the blades: four broad petals, each pitched and cupped, a thin plate with its edge; a small hub
B = Shape()
NU, NV = 4, 2
TIP, ROOT = R * 0.885, 0.022
AT = (0.0, 0.24, 0.56, 0.86, 1.0)
WIDE = (0.62, 0.62, 0.86, 0.80, 0.42)


def petal(i, j, off=0.0):
    """a place on a blade: `i` from its root to its tip, `j` from its trailing edge to its leading; its middle's thickness `off` either way"""
    v, r = j / NV, ROOT + (TIP - ROOT) * AT[i]
    if i == NU and j == 1:
        r += (TIP - ROOT) * 0.03
    a = (v - 0.45) * WIDE[i] + 0.30 * AT[i] ** 1.5
    pitch = math.radians(36 - 16 * AT[i])
    # (cupped: its middle back from the line between its edges)
    z = (v - 0.45) * WIDE[i] * r * math.tan(pitch) - (0.004 + 0.007 * AT[i] if j == 1 and i < NU else 0.0) + (off if j == 1 else 0.0)
    return Vector((r * math.cos(a), r * math.sin(a), z))


# (two sheets a blade, meeting along its edge: a lens across, closed, its ink round its outline)
for q in range(4):
    turn = Matrix.Rotation(q * math.pi / 2, 4, "Z")
    for side_ in (1, -1):
        vs = [[B.bm.verts.new(P(turn @ petal(i, j, side_ * 0.0017))) for j in range(NV + 1)] for i in range(NU + 1)]
        for i in range(NU):
            for j in range(NV):
                four = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                f = B.face([vs[a_][b_] for a_, b_ in four], [uv_in("blade", AT[a_], b_ / NV) for a_, b_ in four])
                f.normal_update()
                if f.normal.y * side_ > 0:   # (three's +z, the room's side, is Blender's -y)
                    f.normal_flip()
N_HUB = len(B.bm.faces)
B.lathe([(0.03, -0.012), (0.03, 0.008), (0.022, 0.016)], 10, "motor", caps=(False, True), v_of=(0.62, 0.8, 1.0))
B.bm.normal_update()
B.bm.faces.ensure_lookup_table()
for f in list(B.bm.faces)[N_HUB:]:
    # (the hub's own faces out from its axis, or forward)
    c, n = f.calc_center_median(), f.normal
    if (n.x * c.x + n.z * c.z) - 0.01 * n.y < 0:
        f.normal_flip()
BLADES = B.done("FanBlades", recalc=False)

# ---- the base: the wall's plate, the pipe out from it and up to the neck, the switch housing, the cable up the wall
A = Shape()
PLATE_Y = -0.23        # (the plate under the cage, seen; its pipe up out of it to the neck: a swan's neck)
A.box((-0.034, PLATE_Y - 0.05, 0.0), (0.034, PLATE_Y + 0.05, 0.012), "plate", bevel=0.005)
A.tube([(0, PLATE_Y, 0.010), (0, PLATE_Y, 0.042), (0, PLATE_Y + 0.014, 0.068), (0, PLATE_Y + 0.045, PIVOT), (0, -0.034, PIVOT)], 0.0105, 6, "pipe", up=lambda p: (1, 0, 0), caps=False)
A.lathe([(0.0135, -0.040), (0.0135, 0.010), (0.0085, 0.0145)], 10, "pipe", at=(0, 0, PIVOT), axis="y", caps=(True, True), v_of=(0.2, 0.55, 0.62))
# (its pull switch on the wall, by itself: SWITCH from the hub, over the gap between the two benches, clear of the heads of those sat on them (its cords
# hung by its neck went down onto the first bench's first one's); the cable to it along the wall, and on up from the plate to the rail over it)
SW_X, SW_Y = float(os.environ.get("FAN_SWITCH_X", "-0.255")), float(os.environ.get("FAN_SWITCH_Y", "-0.365"))
A.box((SW_X - 0.026, SW_Y - 0.028, 0.0), (SW_X + 0.026, SW_Y + 0.028, 0.03), "box", bevel=0.0045)
CORD_X, CORD_Y, CORD_Z = 0.0125, SW_Y - 0.0345, 0.016
for sx in (-1, 1):
    A.lathe([(0.0042, CORD_Y), (0.0055, CORD_Y + 0.0075)], 6, "blade", at=(SW_X + sx * CORD_X, 0, CORD_Z), axis="y", caps=(False, False), v_of=(0.6, 0.75))
CABLE_TOP = float(os.environ.get("FAN_CABLE_TOP", "-0.030"))
A.tube([(0.015, PLATE_Y + 0.047, 0.006), (0.022, PLATE_Y + 0.07, 0.004), (0.022, CABLE_TOP, 0.004)], 0.0036, 4, "wire", up=lambda p: (0, 0, 1), caps=False)
A.tube([(-0.033, PLATE_Y, 0.005), (SW_X + 0.05, PLATE_Y, 0.004), (SW_X + 0.012, PLATE_Y - 0.003, 0.004), (SW_X, PLATE_Y - 0.015, 0.004), (SW_X, SW_Y + 0.027, 0.006)], 0.0036, 4, "wire", up=lambda p: (0, 0, 1), caps=False)
A.box((0.0145, -0.105, 0.0), (0.0295, -0.096, 0.0085), "dark", bevel=0.002)
A.box((-0.145, PLATE_Y - 0.0075, 0.0), (-0.136, PLATE_Y + 0.0075, 0.0085), "dark", bevel=0.002)
BASE = A.done("FanBase")

# ---- the two pull cords, each about its guide's foot: a ball chain (CORD_IN more of it up in the housing, drawn down out of it) and a turned bead
CORD_L = float(os.environ.get("FAN_CORD", "0.235"))
CORD_IN = 0.04
CORDS = []
for name, bead in (("FanCordSpeed", "ivory"), ("FanCordSwing", "red")):
    C_ = Shape()
    C_.tube([(0, CORD_IN, 0), (0, -CORD_L, 0)], 0.0026, 4, "chain", up=lambda p: (0, 0, 1), caps=False)
    C_.lathe([(0.0075, -CORD_L - 0.030), (0.0115, -CORD_L - 0.022), (0.0045, -CORD_L)], 8, bead, axis="y", caps=(True, False), v_of=(0.0, 0.45, 1.0))
    CORDS.append(C_.done(name))

ROOT_O = bpy.data.objects.new("WallFan", None)
bpy.context.collection.objects.link(ROOT_O)
for o in (BASE, HEAD, WIRES, BLADES, *CORDS):
    o.parent = ROOT_O
for o in (HEAD, WIRES):
    o.location = P((0, 0, PIVOT))
for o, sx in zip(CORDS, (-1, 1)):
    o.location = P((SW_X + sx * CORD_X, CORD_Y, CORD_Z))
if PREVIEW:
    BLADES.matrix_world = Matrix.Translation(P((0, 0, PIVOT))) @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))) @ TILTED @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))).inverted()
tris = {o.name: o["tris"] for o in (BASE, HEAD, WIRES, BLADES, *CORDS)}
for o in (BASE, HEAD, WIRES, BLADES, *CORDS):
    del o["tris"]
print("WALLFAN_TRIS", tris, sum(tris.values()))

if PREVIEW:
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    cam.data.lens = 60
    eye = Vector((0.34, -0.95, 0.16)) if "side" not in PREVIEW else Vector((0.75, -0.42, -0.12))
    cam.location = eye
    cam.rotation_euler = (Vector((0, -0.12, 0.0)) - eye).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    for loc, e in (((0.6, -1.2, 1.1), 22), ((-1.0, -0.9, 0.3), 9)):
        li = bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA"))
        li.data.energy = e
        li.data.size = 0.8
        li.location = loc
        li.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(li)
    wm = bpy.data.worlds.new("w")
    wm.use_nodes = True
    wm.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.55, 0.44, 1)
    wm.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    bpy.context.scene.world = wm
    for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            bpy.context.scene.render.engine = e
            break
        except TypeError:
            continue
    bpy.context.scene.view_settings.view_transform = "Standard"
    bpy.context.scene.render.resolution_x = bpy.context.scene.render.resolution_y = 800
    bpy.context.scene.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
    if "only" in PREVIEW:
        sys.exit(0)
    BLADES.matrix_world = Matrix.Identity(4)

export_dish(ROOT_O, [BASE, HEAD, WIRES, BLADES, *CORDS], os.path.join(PROJECT, "public", "models", "wallFan.glb"),
            os.path.join(PROJECT, "blender", "wallfan.blend"))
print("WROTE", os.path.getsize(os.path.join(PROJECT, "public", "models", "wallFan.glb")))
