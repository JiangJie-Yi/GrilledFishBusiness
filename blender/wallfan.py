"""The wall fan over the waiting benches (item 1884, the owner's, 2026-12-24: 「紅圈部份增加一台吊扇，可以切換與旋轉，它沒有鐵鏽」, a red ring on
the plaster between the menu's tags and the staff's outing photograph, and a picture of an old iron desk fan for its look: a cage of black wire,
a round metal plate in its middle, broad curved blades, a bent pipe for its stand). wallFan.glb.

(item 1910, the owner's: 「電扇的深度可以在深一些，可以有點厚實感，外殼金屬質感要提升，但反射可以稍微不用太強烈，扇葉的金屬質感也需 improve，然後可以仿一些現實
生活中的logo並取諧音梗做修改，比較有趣味性。配線及拉線開關的部份可以再調整一下，好看點、整體有設計感。」) Seen from its side the cage was a quarter as deep as it's wide,
his picture's near a half: a deep drum of a cage now, a big motor's shell behind it, its rim, yoke and pipe stouter. Each stuff of it with its own
metal and roughness (a second picture): satin gunmetal, burnished steel, brushed aluminium, black enamel; its gleams the room's own, none painted.
Its maker: HIBACHI, the shop's own name (火鉢), in a certain maker's hand; "Ignite the Next" under it. Round all through: one cast plate on the wall, the pipe
out of its upper round and its pull switch in its lower one: an ivory face with the wind on it, 風, drawn as a maker's mark (item 1916); brass ball chains
straight down out of its foot and two little gourds: ivory for the speeds, vermilion for the swing. No rust.

three's frame (y up, the wall at z = 0, its front toward +z, x along the wall); the hub's height at y = 0. In the room's wall's units.
- "FanBase": the plate on the wall (under the cage: the pipe's round PLATE_Y, its switch's LOW_Y), its pull switch in it, the pipe up out of it to the neck,
  the neck. Still
- "FanHead": the yoke, the cage's rim, the motor, the front's round plate; its origin on the neck's axis (PIVOT out from the wall): the game
  turns it about y (its swing from side to side). "FanWires": the cage's wires, the same origin, turned with it (apart: no ink round them)
- "FanCordSpeed", "FanCordSwing": the pull cords, each about its guide's foot (FAN_CORD long to its gourd): the game draws them down
- "FanBlades": four blades and their hub, about z through their own origin: the game puts them BLADES_Z before the hub's place in the head, tilted TILT down
The cage tilts TILT down in its yoke (about the two bolts at its sides), to those sat under it: made so here, but for the blades (the game's).

The wires are three-sided and stop at the front's plate and the motor: none runs into a middle point (docs/MODELING.md). Two pictures, 1024 by 512
(RECT below): the colours, and half that size how rough and how much metal each place is.

(FAN_CORD: how long the cords hang, set from the room.)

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
PIVOT = 0.070       # the neck's axis, out from the wall
HUB = 0.146         # the rim's plane, out from the neck's axis
BLADES_Z = 0.010    # the blades' plane, before the rim's
TILT = math.radians(10)
FRONT = 0.082       # the cage's front, out from the rim's plane
DRUM = 0.056        # the cage's side out from the rim, before it bends in to the front
BACK = -0.052       # and its back behind the rim
PLATE_R = 0.056     # the front's round plate


def P(v):
    """three's frame into Blender's"""
    return Vector((v[0], -v[2], v[1]))


def V3(x, y, z):
    return Vector((x, y, z))


# =====================================================================
# The pictures: 1024 by 512, rows from their foot (v up)
# =====================================================================
SW, SH = 1024, 512
RECT = {
    "name": (4, 148, 364, 508),       # the front's plate, square on
    "motor": (372, 300, 780, 508),    # the motor: round it across, from its back (foot) to the blades
    "blade": (788, 284, 1020, 508),   # a blade: from its root (left) to its tip, its leading edge at the foot
    "pipe": (372, 244, 780, 292),     # the yoke's and the bracket's steel pipe: along it across, round it up (0 its underside, a half its top)
    "rim": (372, 188, 780, 236),      # the cage's rim, black enamel: the same way
    "wire": (372, 160, 780, 180),     # its wires
    "chain": (636, 120, 780, 152),    # the pull cords' brass ball chain
    "plate": (788, 140, 1020, 276),   # the plate on the wall, its switch in it: square on, lying on its side (its foot at the left)
    "face": (4, 4, 140, 140),         # the switch's face, square on
    "steel": (148, 84, 252, 140),     # turned steel, brass, the gourds' ivory and vermilion: round them across, from the foot up
    "brass": (260, 84, 364, 140),
    "ivory": (148, 20, 252, 76),
    "red": (260, 20, 364, 76),
    "dark": (372, 60, 460, 112),      # plain dark
}
px = np.zeros((SH, SW, 3), np.float32)
mr = np.zeros((SH, SW, 3), np.float32)  # (glTF's: green how rough, blue how much metal)
mr[..., 1] = 0.6


def lin(*c):
    c = np.asarray(c, np.float32) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


def cells(r):
    x0, y0, x1, y1 = r
    h, w = y1 - y0, x1 - x0
    v, u = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
    return u / w, v / h, w, h


def put(key, col, metal, rough):
    x0, y0, x1, y1 = RECT[key]
    px[y0:y1, x0:x1] = np.clip(col, 0, 1)
    mr[y0:y1, x0:x1, 1] = np.clip(rough, 0.04, 1)
    mr[y0:y1, x0:x1, 2] = np.clip(metal, 0, 1)


def noise(w, h, cx, cy):
    n = max(w, h)
    return fbm(n, cx, cy)[:h, :w].astype(np.float32)


def flat(col, h, w):
    return np.broadcast_to(lin(*col), (h, w, 3)).astype(np.float32)


def mixc(a, b, k):
    return a * (1 - k[..., None]) + b * k[..., None]


def mixf(a, b, k):
    return a * (1 - k) + b * k


# (warm greys: the wall round it is, and a cold one read as plastic; the brass a pale one, for the same reason)
GUN, STEEL, BRIGHT, ALU = (122, 119, 117), (152, 148, 143), (204, 200, 194), (182, 178, 172)
ENAMEL, WORN, BRASS = (52, 50, 50), (166, 163, 157), (214, 186, 130)
CHINA, INDIGO, CREAM, RED = (238, 235, 226), (32, 62, 122), (244, 240, 228), (202, 40, 28)

# (the steel of the yoke and the pipe: drawn along its length, fine lines and faint cloudy patches in how rough it is, a shade darker under it; no
# gleam painted: that's the room's)
u, v, w, h = cells(RECT["pipe"])
line_, cloud = noise(w, h, 2, 60), noise(w, h, 9, 5)
under = 0.80 + 0.20 * smooth(0.0, 0.30, v) * smooth(1.0, 0.70, v)
put("pipe", flat(STEEL, h, w) * ((0.93 + 0.14 * line_) * (0.94 + 0.12 * cloud) * under)[..., None], 0.88, 0.44 + 0.10 * (line_ - 0.5) + 0.14 * (cloud - 0.5))

# (black enamel over the rim and the wires: hardly metal; along the rim's outermost, in stretches, worn through to the bright steel)
for key, worn in (("rim", 0.62), ("wire", 0.25)):
    u, v, w, h = cells(RECT[key])
    n, fine = noise(w, h, 9, 3), noise(w, h, 30, 6)
    k = worn * np.exp(-((v - 0.5) / 0.075) ** 2) * smooth(0.50, 0.64, n) * (0.7 + 0.3 * fine)
    c = mixc(flat(ENAMEL, h, w) * (0.92 + 0.16 * fine)[..., None], flat(WORN, h, w), k)
    put(key, c, mixf(0.30, 0.9, k), mixf(0.44, 0.40, k) + 0.08 * (fine - 0.5))

# (the motor's shell: gunmetal, turned: fine lines round it, a cloud in them; a ring of slots in its shoulder for its air; a belt of bright steel round its
# waist, a dark line either side of it; four screws' heads on its back; its maker's little plate on both its sides, red, riveted)
u, v, w, h = cells(RECT["motor"])
line_, cloud = noise(w, h, 5, 110), noise(w, h, 7, 6)
c = flat(GUN, h, w) * ((0.92 + 0.16 * line_) * (0.92 + 0.16 * cloud))[..., None]
m_, r_ = np.full((h, w), 0.86, np.float32), 0.47 + 0.12 * (line_ - 0.5) + 0.14 * (cloud - 0.5)
belt = smooth(0.655, 0.665, v) * smooth(0.745, 0.735, v)
c = mixc(c, flat(BRIGHT, h, w) * (0.95 + 0.1 * line_)[..., None], belt)
r_ = mixf(r_, 0.36 + 0.06 * (line_ - 0.5), belt)
c = c * (1 - 0.62 * np.exp(-((v - 0.655) / 0.012) ** 2) - 0.62 * np.exp(-((v - 0.745) / 0.012) ** 2))[..., None]
slot = smooth(0.30, 0.24, np.abs((u * 18) % 1 - 0.5)) * smooth(0.195, 0.215, v) * smooth(0.345, 0.325, v)
lip = smooth(0.40, 0.33, np.abs((u * 18) % 1 - 0.5)) * smooth(0.18, 0.20, v) * smooth(0.36, 0.34, v)
c = mixc(c * (1 + 0.22 * (lip - slot))[..., None], flat((13, 13, 15), h, w), slot)
m_, r_ = m_ * (1 - slot), mixf(r_, 0.95, slot)
c = c * (0.62 + 0.38 * smooth(1.0, 0.90, v))[..., None]       # (in the blades' shade at its nose)


# ---- the maker's name: seven letters cut from blocks, wide and heavy, level ends: H I B A C H I
SS = 4


def word(w, h, cx, cy, tall, turn=0):
    """HIBACHI's coverage in a cell `w` by `h` px, its middle at (cx, cy), its letters `tall` px; `turn`: 1 read up the cell, -1 down it"""
    yy, xx = np.mgrid[0:h * SS, 0:w * SS].astype(np.float32) + 0.5
    X, Y = (xx / SS - cx) / tall, (yy / SS - cy) / tall
    if turn:
        X, Y = turn * Y, -turn * X
    wide = {"H": 0.88, "I": 0.28, "B": 0.85, "A": 1.02, "C": 0.88}
    gap, st, bar = 0.115, 0.28, 0.21
    text = "HIBACHI"
    x0 = -(sum(wide[q] for q in text) + gap * (len(text) - 1)) / 2
    on = np.zeros(X.shape, bool)
    box = lambda x, y, a, b, c_, d_: (x >= a) & (x <= b) & (y >= c_) & (y <= d_)

    def round_box(x, y, a, b, c_, d_, r):
        qx, qy = np.abs(x - (a + b) / 2) - (b - a) / 2 + r, np.abs(y - (c_ + d_) / 2) - (d_ - c_) / 2 + r
        return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) <= r
    for q in text:
        W_ = wide[q]
        x, y = X - x0, Y + 0.5
        if q == "H":
            on |= box(x, y, 0, st, 0, 1) | box(x, y, W_ - st, W_, 0, 1) | box(x, y, 0, W_, 0.5 - bar / 2, 0.5 + bar / 2)
        elif q == "I":
            on |= box(x, y, 0, st, 0, 1)
        elif q == "B":
            body = (round_box(x, y, 0, W_ - 0.04, 0.47, 1, 0.24) | round_box(x, y, 0, W_, 0, 0.53, 0.25) | box(x, y, 0, 0.40, 0, 1)) & (x >= 0)
            holes = (round_box(x, y, st, W_ - 0.27, 0.60, 1 - 0.185, 0.10) | box(x, y, st, 0.42, 0.60, 1 - 0.185)
                     | round_box(x, y, st, W_ - 0.25, 0.185, 0.42, 0.11) | box(x, y, st, 0.42, 0.185, 0.42))
            on |= body & ~holes
        elif q == "A":
            half_ = lambda y_: 0.165 + (W_ / 2 - 0.165) * (1 - y_)
            body = (np.abs(x - W_ / 2) <= half_(y)) & (y >= 0) & (y <= 1)
            inner = np.abs(x - W_ / 2) <= half_(y) - 0.29
            on |= body & ~(inner & ((y < 0.17) | (y > 0.17 + 0.19))) & ~(inner & (y < 0.17))
        elif q == "C":
            body = round_box(x, y, 0, W_, 0, 1, 0.36) & ~round_box(x, y, st + 0.01, W_ - 0.24, 0.215, 1 - 0.215, 0.17)
            on |= body & ~((x > W_ * 0.56) & (np.abs(y - 0.5) < 0.155))
        x0 += W_ + gap
    return on.reshape(h, SS, w, SS).mean(axis=(1, 3)).astype(np.float32)


for at, turn in ((0.0, -1), (0.5, 1)):
    # (its middle at the shell's own two sides: read from the blades back on one, from the back on the other, upright both)
    uu = (u - at + 0.5) % 1 - 0.5
    X, Y = uu * w, (v - 0.50) * h
    tag = smooth(0.6, -0.6, np.maximum(np.abs(X) - 8.5, np.abs(Y) - 30))
    c = mixc(c * (1 - 0.45 * smooth(3.0, 0, np.maximum(np.abs(X) - 8.5, np.abs(Y) - 30)) * (1 - tag))[..., None], flat(RED, h, w), tag)
    ink = np.roll(word(w, h, w / 2, 0.50 * h, 8.4, turn), int(round((at - 0.5) * w)), 1)
    c = mixc(c, flat(CREAM, h, w), ink)
    m_, r_ = mixf(m_, 0.1, tag), mixf(r_, 0.42, tag)
put("motor", c, m_, r_)

# (a blade: brushed aluminium, along it; its edge rolled, a dark line within; in the hub's shade at its root. Its
# gleam comes of its own curve; a broad soft light laid across it too, so it's metal still where the room gives it none)
u, v, w, h = cells(RECT["blade"])
one = np.convolve(rng.random(h + 4), (0.2, 0.3, 0.3, 0.2), "same")[2:h + 2].astype(np.float32)     # (dead straight: a brush's, from its root out)
line_, cloud = np.clip(0.75 * np.broadcast_to(one[:, None], (h, w)) + 0.25 * noise(w, h, 2, 80), 0, 1), noise(w, h, 3, 3)
c = flat(ALU, h, w) * ((0.955 + 0.09 * line_) * (0.96 + 0.08 * cloud))[..., None]
edge = np.minimum(np.minimum(v, 1 - v) * h, (1 - u) * w)
soft_ = 0.80 + 0.34 * np.exp(-((v - 0.60 + 0.16 * u) / 0.20) ** 2) + 0.10 * np.exp(-((v - 0.14) / 0.08) ** 2)
c = c * (soft_ * (1 - 0.34 * np.exp(-((edge - 9.5) / 1.8) ** 2) + 0.12 * smooth(7.5, 5.5, edge)) * (0.42 + 0.58 * smooth(0.0, 0.26, u)))[..., None]
put("blade", c, 0.80, 0.50 + 0.14 * (line_ - 0.5) + 0.10 * (cloud - 0.5) - 0.06 * smooth(7.5, 5.5, edge))

# (the pull cords' ball chain, brass)
u, v, w, h = cells(RECT["chain"])
ball = np.clip(np.sin(u * math.pi * 13) ** 2 * 1.7 - 0.3, 0, 1) * (0.72 + 0.28 * np.sin(v * math.pi))
put("chain", mixc(flat((84, 66, 40), h, w), flat(BRASS, h, w), ball), 0.9 * ball, mixf(0.7, 0.36, ball))

# (item 1916, the owner's 「擺頭與機身做結合(兩個圈的)」: the fan's foot and its pull switch one plate, two rounds run together: cast, painted black, its rim worn a little; a fine line of
# steel round within its edge; two steel screws at its waist; the switch's ring and the pipe's collar shading it)
FLANGE, PLATE_Y, LOW_Y = 0.047, -0.232, -0.298
TALL = PLATE_Y - LOW_Y + 2 * FLANGE
u, v, w, h = cells(RECT["plate"])
px_, py_ = (v - 0.5) * 2 * FLANGE, LOW_Y - FLANGE + u * TALL
d = np.hypot(px_, py_ - np.clip(py_, LOW_Y, PLATE_Y)) / FLANGE
grain = noise(w, h, 40, 24)
c = flat(ENAMEL, h, w) * (0.86 + 0.30 * grain)[..., None]
m_, r_ = np.full((h, w), 0.35, np.float32), 0.52 + 0.16 * (grain - 0.5)
k = 0.50 * np.exp(-((d - 0.93) / 0.03) ** 2) * smooth(0.46, 0.62, noise(w, h, 14, 8))
c, m_, r_ = mixc(c, flat(WORN, h, w), k), mixf(m_, 0.9, k), mixf(r_, 0.42, k)
k = 0.85 * np.exp(-((d - 0.80) / 0.014) ** 2)
c, m_, r_ = mixc(c, flat(BRIGHT, h, w), k), mixf(m_, 0.92, k), mixf(r_, 0.38, k)
for y_, r0, soft in ((LOW_Y, 0.0385, 0.006), (PLATE_Y, 0.0152, 0.007)):
    c = c * (1 - 0.55 * np.exp(-(np.maximum(0, np.hypot(px_, py_ - y_) - r0) / soft) ** 2))[..., None]
UNIT = h / (2 * FLANGE)      # (pixels to the model's unit)
for q, sx_ in enumerate((-0.0330, 0.0330)):
    sx, sy = (px_ - sx_) * UNIT, (py_ - (PLATE_Y - 0.020)) * UNIT
    e = np.hypot(sx, sy)
    c = mixc(c, flat((14, 14, 16), h, w), smooth(7.0, 5.8, e))
    head_ = smooth(5.6, 4.8, e)
    c, m_, r_ = mixc(c, flat(BRIGHT, h, w), head_), mixf(m_, 0.95, head_), mixf(r_, 0.34, head_)
    a = 0.6 + 1.7 * q
    c = mixc(c, flat((24, 24, 26), h, w), smooth(1.0, 0.5, np.abs(sx * math.sin(a) - sy * math.cos(a))) * smooth(4.8, 4.0, e))
put("plate", c, m_, r_)

# (the switch's face: ivory enamel in a steel ring; the wind on it, 風, no brush hand's now (the owner's 「"風"字太過陽春，有點現代感」): one even line, its ends round, its corners
# turned, as a maker draws its mark; its last dot the maker's red)
u, v, w, h = cells(RECT["face"])
fx, fy = (u - 0.5) * 2, (v - 0.5) * 2
d = np.hypot(fx, fy)
c = flat((243, 238, 226), h, w) * (0.98 + 0.03 * noise(w, h, 5, 5) - 0.16 * smooth(0.90, 1.0, d))[..., None]


def line(pts, wide, size=0.60, at=(-0.035, 0.03)):
    """a line's coverage in the cell: through `pts` (the mark's own -1..1), `wide` across, its ends round"""
    far = np.full((h, w), 9.0, np.float32)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        ax, ay, bx, by = ax * size + at[0], ay * size + at[1], bx * size + at[0], by * size + at[1]
        ll = max((bx - ax) ** 2 + (by - ay) ** 2, 1e-9)
        s_ = np.clip(((fx - ax) * (bx - ax) + (fy - ay) * (by - ay)) / ll, 0, 1)
        far = np.minimum(far, np.hypot(fx - ax - s_ * (bx - ax), fy - ay - s_ * (by - ay)))
    return np.clip((wide * size / 2 - far) * w / 2 + 0.5, 0, 1).astype(np.float32)


def turn(cx, cy, r_t, a0, a1, n=6):
    return [(cx + r_t * math.cos(math.radians(a0 + (a1 - a0) * q / n)), cy + r_t * math.sin(math.radians(a0 + (a1 - a0) * q / n))) for q in range(n + 1)]


BAR = 0.165
FRAME = [(-0.88, -0.92), (-0.74, -0.62), (-0.66, -0.20)] + turn(-0.42, 0.62, 0.24, 180, 90) + turn(0.42, 0.62, 0.24, 90, 0) + [(0.66, -0.20), (0.72, -0.58)] + turn(0.94, -0.62, 0.20, 190, 330, 8)
ink = np.maximum.reduce([line(FRAME, BAR), line([(-0.27, 0.42), (0.27, 0.52)], BAR), line([(0.0, 0.46), (0.0, -0.56)], BAR),
                         line([(-0.32, 0.17), (0.32, 0.17), (0.32, -0.17), (-0.32, -0.17), (-0.32, 0.17)], BAR), line([(-0.36, -0.58), (0.16, -0.54)], BAR)])
c = mixc(c, flat((26, 27, 31), h, w), ink)
c = mixc(c, flat((206, 44, 30), h, w), line([(0.36, -0.56), (0.361, -0.56)], 0.27))
put("face", c, 0.0, 0.26)

# (turned steel and brass, fine lines round them; the two gourds, ivory and vermilion lacquer, a shade darker at the waist)
for key, col, metal, rough in (("steel", BRIGHT, 0.92, 0.40), ("brass", BRASS, 0.90, 0.40), ("ivory", (240, 230, 206), 0.0, 0.36), ("red", (208, 46, 30), 0.0, 0.28)):
    u, v, w, h = cells(RECT[key])
    line_ = noise(w, h, 4, 40)
    k = (0.93 + 0.14 * line_) if metal else (0.98 + 0.05 * line_) * (1 - 0.30 * np.exp(-((v - 0.60) / 0.07) ** 2)) * (0.86 + 0.14 * smooth(0, 0.25, v))
    put(key, flat(col, h, w) * k[..., None], metal, rough + (0.08 * (line_ - 0.5) if metal else 0))
u, v, w, h = cells(RECT["dark"])
put("dark", flat((26, 26, 28), h, w), 0.2, 0.7)


# (the front's plate: a rolled ring of bright steel, a black enamel dish within it, a pinstripe; across it a band of red enamel edged in steel, the maker's name
# on it; a flame over it, "Ignite the Next" under)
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


def type_(text, font, cx, cy, wide, w, h, slant=0.0):
    """a line of type's coverage in a cell, `wide` px across"""
    mask = np.zeros((h * SS, w * SS), bool)
    fill_tris(mask, [[(x + slant * y, y) for x, y in t] for t in glyph(text, font)], cx, cy, wide)
    return mask.reshape(h, SS, w, SS).mean(axis=(1, 3)).astype(np.float32)


u, v, w, h = cells(RECT["name"])
half = w / 2
dx, dy = (u * w - half) / half, (v * h - half) / half
d, ang = np.hypot(dx, dy), np.arctan2(dy, dx)
fine = noise(w, h, 40, 40)
turned = 0.5 + 0.5 * np.cos(d * half * 1.7)
c = flat(BRIGHT, h, w) * (0.93 + 0.07 * turned)[..., None]
m_, r_ = np.full((h, w), 0.94, np.float32), 0.34 + 0.05 * (turned - 0.5) + 0.06 * (fine - 0.5)
DISH = 0.80
in_ = smooth(DISH + 0.006, DISH - 0.006, d)
c = mixc(c, flat((34, 34, 38), h, w) * (0.94 + 0.12 * fine)[..., None], in_)
m_, r_ = mixf(m_, 0.2, in_), mixf(r_, 0.36, in_)
band = smooth(0.236, 0.228, np.abs(dy)) * smooth(0.752, 0.744, d)
c = mixc(c, flat(RED, h, w) * (0.97 + 0.06 * fine)[..., None], band)
r_ = mixf(r_, 0.30, band)
trim = np.maximum(np.exp(-((np.abs(dy) - 0.246) / 0.0095) ** 2) * (d < 0.752), np.exp(-((d - 0.752) / 0.0095) ** 2))
c, m_, r_ = mixc(c, flat(BRIGHT, h, w), trim), mixf(m_, 0.92, trim), mixf(r_, 0.34, trim)
ink = word(w, h, half, half, 0.240 * half)
under = np.roll(np.roll(ink, -2, 0), 2, 1)
c = c * (1 - 0.45 * under * (1 - ink))[..., None]
c = mixc(c, flat(CREAM, h, w), ink)
# (the flame: three tongues, the middle one the tallest, a drop of the dish in it)
fx, fy = dx / 0.17, (dy - 0.475) / 0.17
tongue = lambda x0_, y0_, tall_, fat, lean: np.abs(fx - x0_ - lean * np.clip((fy - y0_) / tall_, 0, 1) ** 2) < fat * np.sqrt(np.clip(np.sin(math.pi * np.clip((fy - y0_) / tall_, 0, 1) ** 0.62), 0, 1))
fl = tongue(0.0, -1.0, 2.05, 0.46, 0.18) | tongue(-0.42, -0.92, 1.25, 0.34, -0.30) | tongue(0.46, -0.92, 1.05, 0.32, 0.34)
fl &= ~tongue(0.03, -0.86, 0.92, 0.19, 0.06)
soft_ = lambda m__: (m__.astype(np.float32) + np.roll(m__, 1, 0) + np.roll(m__, -1, 0) + np.roll(m__, 1, 1) + np.roll(m__, -1, 1)) / 5
c = mixc(c, flat((246, 176, 74), h, w), soft_(fl))
say = type_("Ignite the Next", "C:/Windows/Fonts/arialbd.ttf", half, half * (1 - 0.445), 0.86 * half, w, h, 0.16)
c = mixc(c, flat(CREAM, h, w), say)
c = c * (1 - 0.70 * np.exp(-((d - DISH) / 0.016) ** 2) - 0.45 * smooth(0.95, 1.0, d))[..., None]
put("name", c, m_, r_)
IMG = image("WallFanPicture", px)
FEEL = image("WallFanFeel", mr.reshape(SH // 2, 2, SW // 2, 2, 3).mean(axis=(1, 3)), data=True)

MAT = bpy.data.materials.new("WallFanMetal")
MAT.use_nodes = True
bsdf = MAT.node_tree.nodes["Principled BSDF"]
tex = MAT.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = IMG
MAT.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
feel = MAT.node_tree.nodes.new("ShaderNodeTexImage")
feel.image = FEEL
parts_ = MAT.node_tree.nodes.new("ShaderNodeSeparateColor")
MAT.node_tree.links.new(feel.outputs["Color"], parts_.inputs["Color"])
MAT.node_tree.links.new(parts_.outputs["Green"], bsdf.inputs["Roughness"])
MAT.node_tree.links.new(parts_.outputs["Blue"], bsdf.inputs["Metallic"])


# =====================================================================
# Shapes, in three's frame
# =====================================================================
def uv_in(key, u, v):
    """a place in one of the picture's cells, a pixel in from its edge"""
    x0, y0, x1, y1 = RECT[key]
    return ((x0 + 1 + (x1 - x0 - 2) * u) / SW, (y0 + 1 + (y1 - y0 - 2) * v) / SH)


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
            a_, b_ = where[i] / total * turns, (where[i + 1] / total if i + 1 < m else 1.0) * turns
            u0 = max(0.0, (a_ + 1e-4) % 1.0 - 1e-4)
            u1 = min(1.0, u0 + b_ - a_)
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

    def lathe(self, prof, n, key, at=(0, 0, 0), axis="z", caps=(True, True), v_of=None, flat_cap=None, start=0.0, face_on=None):
        """turned about z (or y) through `at`: `prof` (radius, along), `n` round, its ends closed with ladders; `face_on`: its picture square on over
        all of it, that radius to the picture's edge"""
        n0 = len(self.bm.faces)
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
        if face_on:
            for f in list(self.bm.faces)[n0:]:
                for lp in f.loops:
                    co = lp.vert.co     # (three's x and y are Blender's x and z)
                    lp[self.uv].uv = uv_in(key, 0.5 + (co.x - at[0]) / (2 * face_on), 0.5 + (co.z - at[1]) / (2 * face_on))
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


def along(prof):
    """each point's place along a profile, 0 to 1"""
    run = [0.0]
    for (r0, a0), (r1, a1) in zip(prof, prof[1:]):
        run.append(run[-1] + math.hypot(r1 - r0, a1 - a0))
    return [q / run[-1] for q in run]


# ---- the wires (their own mesh: no ink round them, thin black lines as they are): out of the front's plate, over the drum's edge and back to the rim; from
# the motor's shoulder out to it behind
W = Shape()
WR = 0.0029
R_BEND, R_MID, R_BACK = R * 0.925, R * 0.63, R * 0.93
N_F, N_B = 18, 12
face_up = lambda p: Vector((p.x * 0.3, p.y * 0.3, 1))
for k in range(N_F):
    t = 2 * math.pi * (k + 0.5) / N_F
    c, s = math.cos(t), math.sin(t)
    W.tube([(c * PLATE_R * 0.93, s * PLATE_R * 0.93, FRONT - 0.002), (c * R * 0.80, s * R * 0.80, FRONT - 0.009), (c * R_BEND, s * R_BEND, DRUM), (c * R, s * R, 0.0)], WR, 3, "wire",
           up=lambda p: Vector((p.x, p.y, 0.09)), caps=False)
for k in range(N_B):
    t = 2 * math.pi * (k + 0.5) / N_B
    c, s = math.cos(t), math.sin(t)
    W.tube([(c * 0.052, s * 0.052, BACK), (c * R_BACK, s * R_BACK, BACK + 0.006), (c * R, s * R, 0.0)], WR, 3, "wire", up=lambda p: Vector((p.x, p.y, -0.09)), caps=False)
W.tube(circle(R_BEND, N_F, DRUM, 0.5), WR * 1.3, 3, "wire", closed=True, up=face_up, turns=4)
W.tube(circle(R_MID, N_F, FRONT - 0.0068, 0.5), WR, 3, "wire", closed=True, up=face_up, turns=4)
W.tube(circle(R_BACK, 2 * N_B, BACK + 0.006), WR * 1.2, 3, "wire", closed=True, up=lambda p: Vector((p.x, p.y, -0.09)), turns=4)
W.moved(TILTED)
WIRES = W.done("FanWires")

# ---- the head: the rim, the front's plate, the motor (tilted), the yoke and its knobs
H = Shape()
H.tube(circle(R, 24, 0.0), 0.0098, 6, "rim", closed=True, up=lambda p: Vector((p.x, p.y, 0.05)), turns=3)
H.lathe([(PLATE_R * 0.90, FRONT - 0.010), (PLATE_R, FRONT - 0.003), (PLATE_R * 0.975, FRONT + 0.0045), (PLATE_R * 0.87, FRONT + 0.0065), (PLATE_R * 0.79, FRONT + 0.0020)],
        20, "name", caps=(False, True), face_on=PLATE_R)
# (the motor: a rounded back, a shell, its belt a hair proud of it, a nose in to the blades' hub)
MOTOR = [(0.020, -0.124), (0.040, -0.119), (0.0535, -0.103), (0.0585, -0.082), (0.0590, -0.0505), (0.0608, -0.0490), (0.0608, -0.0360), (0.0590, -0.0345), (0.050, -0.016), (0.026, -0.008)]
mv = along(MOTOR)
# (its picture: the belt's at the belt whatever the profile's lengths)
k_ = [0, 0.10, 0.24, 0.38, 0.655, 0.67, 0.73, 0.745, 0.92, 1.0]
H.lathe(MOTOR, 16, "motor", caps=(True, False), v_of=k_, start=0.0)
# (on its shoulder the little knob every such fan has: its swing's pin)
n0 = H.count()
H.lathe([(0.0042, 0.054), (0.0042, 0.066), (0.0090, 0.0675), (0.0096, 0.0745), (0.0066, 0.0785)], 8, "steel", axis="y", at=(0, 0, -0.088), caps=(False, True), v_of=(0, 0.3, 0.45, 0.8, 1), flat_cap=lambda co: uv_in("steel", 0.5, 0.95))
H.moved(TILTED)
RB = R + 0.0165
# (the yoke: from the knobs at the cage's sides round behind the motor to the neck; no nearer the wall, swung 32 degrees, than 2.5 cm)
half_yoke = [(RB, 0.0, HUB + 0.014), (RB, 0.0, HUB - 0.030), (RB - 0.010, 0.0, 0.074), (RB - 0.034, 0.0, 0.040), (0.105, 0.0, 0.017), (0.052, 0.0, 0.002), (0.0, 0.0, 0.0)]
H.tube([(-x, y, z) for x, y, z in half_yoke[:-1]] + [(x, y, z) for x, y, z in reversed(half_yoke)], 0.0098, 6, "pipe", up=lambda p: (0, 1, 0), turns=1.0)
for sx in (-1, 1):
    n0 = H.count()
    H.lathe([(0.0135, -0.002), (0.0150, 0.0045), (0.0150, 0.0105), (0.0100, 0.0135)], 8, "brass", caps=(False, True), v_of=(0.0, 0.3, 0.75, 1.0), flat_cap=lambda co: uv_in("brass", 0.5, 0.95))
    H.moved(Matrix.Translation((sx * (RB + 0.0085), 0, HUB)) @ Matrix.Rotation(sx * math.pi / 2, 4, "Y"), n0)
HEAD = H.done("FanHead")

# ---- the blades: four broad petals, each pitched, cupped and swept, a thin plate with its edge, its end round; a small hub
B = Shape()
NU, NV = 5, 4
TIP, ROOT = R * 0.885, 0.024
AT = (0.0, 0.18, 0.45, 0.73, 0.93, 1.0)
WIDE = (0.74, 0.80, 0.97, 1.03, 0.86, 0.56)


def petal(i, j, off=0.0):
    """a place on a blade: `i` from its root to its tip, `j` from its trailing edge to its leading; `off`, either way from its middle"""
    v = j / NV
    b_ = 1 - (2 * v - 1) ** 2       # (0 at its edges, 1 along its middle)
    r = ROOT + (TIP - ROOT) * (AT[i] - 0.075 * (1 - b_) * (AT[i] ** 4))
    a = (v - 0.45) * WIDE[i] + 0.34 * AT[i] ** 1.5
    pitch = math.radians(37 - 17 * AT[i])
    # (cupped: its middle back from the line between its edges)
    z = (v - 0.45) * WIDE[i] * r * math.tan(pitch) - (0.0035 + 0.0095 * AT[i]) * b_ + off * min(1.0, 1.6 * b_)
    return Vector((r * math.cos(a), r * math.sin(a), z))


# (two sheets a blade, meeting along its edge: a lens across, closed, its ink round its outline)
for q in range(4):
    turn = Matrix.Rotation(q * math.pi / 2, 4, "Z")
    for side_ in (1, -1):
        vs = [[B.bm.verts.new(P(turn @ petal(i, j, 0.0 if i == NU else side_ * 0.0011))) for j in range(NV + 1)] for i in range(NU + 1)]
        for i in range(NU):
            for j in range(NV):
                four = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                f = B.face([vs[a_][b_] for a_, b_ in four], [uv_in("blade", AT[a_], b_ / NV) for a_, b_ in four])
                f.normal_update()
                if f.normal.y * side_ > 0:   # (three's +z, the room's side, is Blender's -y)
                    f.normal_flip()
N_HUB = len(B.bm.faces)
B.lathe([(0.032, -0.015), (0.033, 0.004), (0.029, 0.013), (0.017, 0.018)], 12, "steel", caps=(False, True), v_of=(0.0, 0.5, 0.8, 1.0))
B.bm.normal_update()
B.bm.faces.ensure_lookup_table()
for f in list(B.bm.faces)[N_HUB:]:
    # (the hub's own faces out from its axis, or forward)
    c, n = f.calc_center_median(), f.normal
    if (n.x * c.x + n.z * c.z) - 0.01 * n.y < 0:
        f.normal_flip()
BLADES = B.done("FanBlades", recalc=False)

# ---- the base: the plate with the pull switch in it, the pipe out from it and up to the neck
A = Shape()


def pill(r_, z):
    """the plate's outline that far in, that far out from the wall: a half round over the pipe, one under the switch"""
    a = [math.pi * q / 11 for q in range(12)]
    return [P((r_ * math.cos(q), PLATE_Y + r_ * math.sin(q), z)) for q in a] + [P((-r_ * math.cos(q), LOW_Y - r_ * math.sin(q), z)) for q in a]


on_plate = lambda co: uv_in("plate", (co.z - (LOW_Y - FLANGE)) / TALL, 0.5 + co.x / (2 * FLANGE))
rings = [[A.bm.verts.new(q) for q in pill(r_, z)] for r_, z in ((FLANGE, 0.0), (FLANGE, 0.0175), (FLANGE * 0.965, 0.0220), (FLANGE * 0.89, 0.0245))]
for low_, high_ in zip(rings, rings[1:]):
    for q in range(len(low_)):
        vs = [low_[q], low_[(q + 1) % len(low_)], high_[(q + 1) % len(low_)], high_[q]]
        A.face(vs, [on_plate(q_.co) for q_ in vs])
for f in ladder_fill(A.bm, rings[-1]):
    f.smooth = False
    for lp in f.loops:
        lp[A.uv].uv = on_plate(lp.vert.co)
A.tube([(0, PLATE_Y, 0.022), (0, PLATE_Y, 0.040), (0, PLATE_Y + 0.009, 0.057), (0, PLATE_Y + 0.028, 0.0685), (0, PLATE_Y + 0.05, PIVOT), (0, -0.036, PIVOT)], 0.0122, 8, "pipe", up=lambda p: (1, 0, 0), caps=False)
A.lathe([(0.0140, 0.0235), (0.0152, 0.0262), (0.0152, 0.0300), (0.0135, 0.0324)], 10, "brass", at=(0, PLATE_Y, 0), caps=(False, False), v_of=(0.1, 0.4, 0.7, 1.0))
A.lathe([(0.0150, -0.046), (0.0165, -0.042), (0.0165, 0.013), (0.0130, 0.0185)], 10, "steel", at=(0, 0, PIVOT), axis="y", caps=(True, True), v_of=(0.0, 0.1, 0.9, 1.0), flat_cap=lambda co: uv_in("steel", 0.5, 0.95))
A.lathe([(0.0088, 0.0180), (0.0100, 0.0215), (0.0066, 0.0255)], 8, "brass", at=(0, 0, PIVOT), axis="y", caps=(False, True), v_of=(0.2, 0.6, 1.0),
        flat_cap=lambda co: uv_in("brass", 0.5, 0.95))
# (its pull switch, in the plate under the pipe: a steel ring, the face a shallow dome in it; two brass guides out of the plate's foot, its cords straight down from them (item 1916, the
# owner's 「拉繩直直滑落即可，不需要另外牽到旁邊」: it was a switch of its own, 0.25 along the wall, on a cloth cord over porcelain knobs))
RING, FACE = 0.0385, 0.0340
A.lathe([(RING, 0.0235), (RING, 0.0276), (RING * 0.955, 0.0294), (FACE * 0.985, 0.0284)], 20, "steel", at=(0, LOW_Y, 0), caps=(False, False), v_of=(0.1, 0.45, 0.7, 0.95))
A.lathe([(FACE, 0.0276), (FACE * 0.86, 0.0304), (FACE * 0.62, 0.0322)], 20, "face", at=(0, LOW_Y, 0), caps=(False, True), face_on=FACE)
CORD_X, CORD_Y, CORD_Z = 0.0125, LOW_Y - 0.0545, 0.0115
for sx in (-1, 1):
    A.lathe([(0.0046, CORD_Y), (0.0056, CORD_Y + 0.004), (0.0050, CORD_Y + 0.0135)], 6, "brass", at=(sx * CORD_X, 0, CORD_Z), axis="y", caps=(False, False), v_of=(0.1, 0.5, 0.9))
BASE = A.done("FanBase")

# ---- the two pull cords, each about its guide's foot: a ball chain (CORD_IN more of it up in the switch, drawn down out of it), a brass cap and a little gourd
CORD_L = float(os.environ.get("FAN_CORD", "0.277"))
CORD_IN = 0.04
CORDS = []
for name, bead in (("FanCordSpeed", "ivory"), ("FanCordSwing", "red")):
    C_ = Shape()
    C_.tube([(0, CORD_IN - (CORD_IN + CORD_L) * q / 4, 0) for q in range(5)], 0.0027, 4, "chain", up=lambda p: (0, 0, 1), caps=False, turns=4)
    C_.lathe([(0.0052, -CORD_L - 0.0075), (0.0050, -CORD_L - 0.002), (0.0028, -CORD_L + 0.0015)], 6, "brass", axis="y", caps=(False, True), v_of=(0.0, 0.7, 1.0))
    gourd = [(0.0050, -0.0430), (0.0108, -0.0395), (0.0128, -0.0320), (0.0098, -0.0238), (0.0058, -0.0192), (0.0080, -0.0142), (0.0076, -0.0098), (0.0046, -0.0062)]
    C_.lathe([(r_, -CORD_L + a_) for r_, a_ in gourd], 8, bead, axis="y", caps=(True, False), v_of=(0.0, 0.1, 0.28, 0.48, 0.60, 0.74, 0.88, 1.0))
    CORDS.append(C_.done(name))

ROOT_O = bpy.data.objects.new("WallFan", None)
bpy.context.collection.objects.link(ROOT_O)
for o in (BASE, HEAD, WIRES, BLADES, *CORDS):
    o.parent = ROOT_O
for o in (HEAD, WIRES):
    o.location = P((0, 0, PIVOT))
for o, sx in zip(CORDS, (-1, 1)):
    o.location = P((sx * CORD_X, CORD_Y, CORD_Z))
if PREVIEW:
    to_b = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    BLADES.matrix_world = Matrix.Translation(P((0, 0, PIVOT))) @ to_b @ TILTED @ Matrix.Translation((0, 0, BLADES_Z)) @ to_b.inverted()
# (how near the wall, the rail over it (2.5 cm out) and the beam (7 cm out, from 0.135 over the hub) the head comes, swung either way)
near = {}
for deg in range(0, 33, 4):
    M = Matrix.Translation((0, 0, PIVOT)) @ Matrix.Rotation(math.radians(deg), 4, "Y")
    for o in (HEAD, WIRES):
        for q in o.data.vertices:
            t = M @ Vector((q.co.x, q.co.z, -q.co.y))
            key = "beam" if t.y > 0.125 else "rail" if -0.045 < t.y < -0.008 else "wall"
            near[key] = min(near.get(key, 9), t.z)
xs, ys, zs = zip(*[(q.co.x, q.co.z, -q.co.y) for o in (HEAD, WIRES) for q in o.data.vertices])
print("WALLFAN_NEAR", {k: round(q, 4) for k, q in near.items()}, "foot", round(min(ys), 4), "head", round(max(ys), 4), "out", round(PIVOT + max(zs), 4))
tris = {o.name: o["tris"] for o in (BASE, HEAD, WIRES, BLADES, *CORDS)}
for o in (BASE, HEAD, WIRES, BLADES, *CORDS):
    del o["tris"]
print("WALLFAN_TRIS", tris, sum(tris.values()))

if PREVIEW:
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    cam.data.lens = 60
    eye, to = {"side": ((-0.80, 0.02, 0.30), (0, -0.14, -0.03)), "low": ((-0.95, -0.55, -0.62), (0, -0.14, -0.05)), "wire": ((-0.12, -0.52, -0.30), (0, 0, -0.33)),
               "badge": ((0.05, -0.62, -0.02), (0, -0.2, 0.0))}.get(next((k for k in ("side", "low", "wire", "badge") if k in os.path.basename(PREVIEW)), ""), ((0.34, -0.95, 0.16), (-0.05, -0.12, -0.07)))
    eye = Vector(eye)
    cam.location = eye
    cam.rotation_euler = (Vector(to) - eye).to_track_quat("-Z", "Y").to_euler()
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
