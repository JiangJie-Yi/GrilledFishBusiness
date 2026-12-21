"""The cardboard box by the door (item 1786, the owner's 「public/models內有放cardboard_box__psx_style.glb，幫我放門口旁，偶爾小貓會進去玩耍。」:
his Sketchfab model, "Cardboard box (PSX style)" by Claudjr96, CC BY 4.0, src/data/credits.ts): made again as our own, cardboardBox.glb, at
the size a stray cat (guestbar/strayCat, CAT_SCALE) fits right into, its flaps open.

His is one mesh of 60 triangles, its top shut by two long flaps meeting in the middle, its two short flaps hanging out and down, a 128 px
photograph of brown board on it (a label with a bar code, a keep-dry mark, tape). Read here for what it is (its body's proportions and the
brown of its board, measured off it: SOURCE below) and built again round them as the game needs it: open at the top, every flap its own
piece hinged where it folds (the game swings them: the cat brushes past the front one jumping in and out, bats at the side ones from
inside), its walls a board's thickness with the cut edge along their top, and painted as the shop's outdoor things are (item 1279: flat
tones, hard edges, the ink round it the game's), a little of his board's grain kept.

Its nodes, in the game's frame (y up, its front toward +z, its foot's middle at the origin; the floor's own units, the street's, which the
cat is drawn in: CAT_SCALE 0.62 a cat's metre, so this is a 55 x 44 x 28 cm box to a cat of 50 cm):
- "BoxBody": the four walls (outside, inside, their cut edges along the top) and the floor, inside and under.
- "BoxFlapFront", "BoxFlapBack", "BoxFlapLeft", "BoxFlapRight": the flaps, each modelled shut (lying over the opening) about its own origin
  on the fold along its wall's top, turned open about it as it rests (the node's turn: the game reads that as where it rests and swings it
  about there). The front and back the long ones (on the long walls, along x), left and right the short ones. Open outward: the front one
  hanging out over the front, drooped (where the cat goes in and out), the back one stood up, the sides between.
One picture for all of it (512 px): each outer wall its own panel (the front: the this-way-up and keep-dry marks and a shipping label; the
back: a fish market's round stamp, a box of the shop's own deliveries; the ends: the cut tape's tabs, a fragile mark), the inside paler, the
cut edges' fluting, the long flaps' outsides with the tape that sealed them torn along their edges.

Run:
    blender -b --factory-startup --python blender/cardboardbox.py -- <project path> [preview.png]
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
# (the owner's model, kept out of git: blender/sources/ is ignored)
SOURCE = os.path.join(PROJECT, "blender", "sources", "cardboardbox", "cardboard_box__psx_style.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1786)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def hx(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


# ---------------------------------------------------------------- his model, read
def read_source():
    """his box's body (its walls' outer faces: their reach across, deep and up, the flaps left out) and the brown of its board (its picture's
    middles, the black between its panels left out); none, if it isn't here"""
    if not os.path.exists(SOURCE):
        print("CARDBOARD_SOURCE missing", SOURCE)
        return None
    bpy.ops.import_scene.gltf(filepath=SOURCE)
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    walls = []
    for o in objs:
        mw = o.matrix_world
        for p in o.data.polygons:
            n = (mw.to_3x3() @ p.normal).normalized()
            # (its walls' outer faces: square to x or y, facing out from the middle; the flaps are tilted)
            c = mw @ p.center
            if (abs(n.x) > 0.99 and c.x * n.x > 0) or (abs(n.y) > 0.99 and c.y * n.y > 0):
                walls += [mw @ o.data.vertices[i].co for i in p.vertices]
    span = [max(v[k] for v in walls) - min(v[k] for v in walls) for k in range(3)] if walls else None
    brown = None
    for im in bpy.data.images:
        w, h = im.size
        if w and h:
            px = np.array(im.pixels[:], np.float32).reshape(h, w, -1)[..., :3]
            lum = px.mean(-1)
            keep = px[lum > 0.12]
            brown = keep.mean(0) if len(keep) else None
    for o in list(bpy.context.scene.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for im in list(bpy.data.images):
        bpy.data.images.remove(im)
    return {"span": span, "brown": brown}


SRC = read_source()
if SRC:
    print("CARDBOARD_SOURCE body", [round(v, 3) for v in SRC["span"]] if SRC["span"] else None,
          "brown", [round(float(v), 3) for v in SRC["brown"]] if SRC["brown"] is not None else None)

# ---------------------------------------------------------------- sizes (the street's units)
# (its long side along x and short across z: his is 2.12 by 1.90, 1.57 tall (0.9 across to along, 0.74 up); this a little longer for a cat
# lying along it, and lower: sat in it, its head and shoulders show over the front, lain down only its ears. The cat (strayCat, CAT_SCALE)
# reaches 0.19 before its feet's middle with its nose and 0.16 behind with its tail's root: inside, 0.378 by 0.298, it hops in over the front
# slantwise, lies down along it; the steps' end 2.5 cm to its left, the bed's curb 1 cm to its right)
L, D, H = 0.39, 0.31, 0.19
T = 0.006                         # the board: its walls' and flaps' thickness
FLAP = D / 2                      # each flap as deep as half the box across (a shipping box's: the long two meet in the middle shut)
SLIT = 0.004                      # the slit between a flap and the next at the corners (each a little short of its wall's length)
# (each flap open from shut (degrees): the front one hung down over the front, 20 degrees out from it (the cat jumps in over it and pats it
# from inside), the back one stood up a little past upright (the bamboo's pot 8 cm behind its top), the left one up nearly upright (its top
# over the steps' end), the right one out over the bed's curb; the game rests them there and swings them about it (guestbar/catBox))
OPEN = {"Front": 250.0, "Back": 95.0, "Left": 100.0, "Right": 140.0}
xo, zo = L / 2, D / 2
xi, zi = xo - T, zo - T
YF = T                            # the floor's top inside

# ---------------------------------------------------------------- its picture
S = 512
# (each part's panel: x0, y0, x1, y1 in pixels, rows counted up from the bottom, as Blender's are)
R = {
    "front": (0, 376, 256, 512), "back": (256, 376, 512, 512),
    "left": (0, 240, 202, 376), "right": (202, 240, 404, 376), "edge": (404, 240, 512, 376),
    "inwall": (0, 104, 256, 240), "floor": (256, 104, 420, 240), "flapin": (420, 104, 512, 240),
    "flaplong": (0, 0, 256, 104), "flapshort": (256, 0, 466, 104),
}
# (his board's brown, lifted to what reads as kraft under the shop's toon light: his picture is a photograph, its light baked dark into it)
KRAFT = hx("#b48152")
if SRC and SRC["brown"] is not None:
    # (his picture's pixels as they're stored, sRGB: his hue and saturation, at the kraft's lightness)
    b = np.array(SRC["brown"], np.float32)
    KRAFT = np.clip(b * (KRAFT.mean() / max(1e-6, b.mean())), 0, 1).astype(np.float32)
KRAFT_IN = np.clip(KRAFT * 1.16 + 0.05, 0, 1)
EDGE = np.clip(KRAFT * 1.25 + 0.1, 0, 1)
FLUTE = np.clip(KRAFT * 0.72, 0, 1)
INK = hx("#3a2416")
TAPE = np.clip(KRAFT * np.array([1.06, 1.0, 0.86], np.float32) + np.array([0.03, 0.02, -0.01], np.float32), 0, 1)
PAPER = hx("#f2ede2")
print("CARDBOARD_KRAFT", [round(float(v) * 255) for v in KRAFT])

yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) + 0.5
pic = np.zeros((S, S, 3), np.float32)


def box_of(name):
    x0, y0, x1, y1 = R[name]
    return slice(y0, y1), slice(x0, x1)


def fill(name, col, grain=0.05, specks=True):
    """a panel in a colour, his board's grain over it (soft fibre, flecks now and then), its fold's edges a little darker"""
    x0, y0, x1, y1 = R[name]
    sl = box_of(name)
    g = fbm(S, 24, 24)[sl] - 0.5
    shade = 1 + grain * 2 * g
    if specks:
        sp = (rng.random((y1 - y0, x1 - x0)) > 0.985).astype(np.float32) * (0.12 * rng.random((y1 - y0, x1 - x0)))
        shade -= sp
    edge = np.minimum(np.minimum(xx[sl] - x0, x1 - xx[sl]), np.minimum(yy[sl] - y0, y1 - yy[sl]))
    shade *= 1 - 0.08 * (edge < 3)
    pic[sl] = np.clip(col[None, None, :] * shade[..., None], 0, 1)


def cover_convex(pts, sl):
    """how much of each pixel of a panel a convex polygon (pixels, counter-clockwise) covers: soft over a pixel at its edges"""
    X, Y = xx[sl], yy[sl]
    d = np.full(X.shape, np.inf, np.float32)
    n = len(pts)
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        ex, ey = bx - ax, by - ay
        ln = math.hypot(ex, ey) or 1e-6
        # (signed distance inside: left of each edge, counter-clockwise)
        d = np.minimum(d, ((X - ax) * (-ey) + (Y - ay) * ex) / ln)
    return np.clip(d + 0.5, 0, 1)


def cover_disk(cx, cy, r, sl, r0=None):
    d = np.hypot(xx[sl] - cx, yy[sl] - cy)
    c = np.clip(r + 0.5 - d, 0, 1)
    if r0 is not None:
        c = c * np.clip(d - r0 + 0.5, 0, 1)
    return c


def cover_line(ax, ay, bx, by, w, sl):
    X, Y = xx[sl], yy[sl]
    ex, ey = bx - ax, by - ay
    t = np.clip(((X - ax) * ex + (Y - ay) * ey) / max(1e-6, ex * ex + ey * ey), 0, 1)
    d = np.hypot(X - (ax + t * ex), Y - (ay + t * ey))
    return np.clip(w / 2 + 0.5 - d, 0, 1)


def paint(name, cov, col, a=1.0):
    sl = box_of(name)
    pic[sl] = pic[sl] * (1 - a * cov[..., None]) + col[None, None, :] * (a * cov[..., None])


# (the outer walls: the board's brown; the inside paler; the cut edges paler still, their fluting a wavy line along them)
for nm in ("front", "back", "left", "right"):
    fill(nm, KRAFT)
fill("flaplong", KRAFT)
fill("flapshort", KRAFT)
fill("inwall", KRAFT_IN, grain=0.04)
fill("floor", KRAFT_IN * 0.97, grain=0.04)
fill("flapin", KRAFT_IN, grain=0.04)
# (the edges: across the board (v) the two liners and the wave between them, along it (u) the wave's run; each edge's thickness laid
# across one band of EDGE_BAND px)
EDGE_BAND = 12
ex0, ey0, ex1, ey1 = R["edge"]
sl = box_of("edge")
pic[sl] = EDGE[None, None, :]
vv = (yy[sl] - ey0) % EDGE_BAND
wave = EDGE_BAND / 2 + 2.6 * np.sin((xx[sl] - ex0) * 2 * math.pi / 7.0)
lin = np.clip(1.2 - np.abs(vv - wave), 0, 1) + np.clip(1.0 - np.minimum(vv, EDGE_BAND - vv), 0, 1)
pic[sl] = pic[sl] * (1 - 0.75 * np.clip(lin, 0, 1)[..., None]) + FLUTE[None, None, :] * (0.75 * np.clip(lin, 0, 1)[..., None])

# (the inside walls darker down toward the floor, in three hard steps, as the room's toon light has it)
x0, y0, x1, y1 = R["inwall"]
sl = box_of("inwall")
up = (yy[sl] - y0) / (y1 - y0)
step = np.where(up > 0.55, 1.0, np.where(up > 0.22, 0.9, 0.8))
pic[sl] *= step[..., None]
# (the floor: the inner bottom flaps' seam across its middle and the tape over it, its corners darker)
x0, y0, x1, y1 = R["floor"]
sl = box_of("floor")
v = (yy[sl] - y0) / (y1 - y0)
u = (xx[sl] - x0) / (x1 - x0)
rim = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
pic[sl] *= np.where(rim < 0.08, 0.84, 1.0)[..., None]
tape = np.clip(9.5 - np.abs(yy[sl] - (y0 + y1) / 2), 0, 1)
pic[sl] = pic[sl] * (1 - 0.8 * tape[..., None]) + TAPE[None, None, :] * (0.8 * tape[..., None])
paint("floor", cover_line(x0 + 4, (y0 + y1) / 2 + 5, x1 - 4, (y0 + y1) / 2 + 5, 1.4, sl), np.clip(TAPE * 1.18, 0, 1), 0.6)

# (the long flaps' outsides: the tape that sealed it, cut along the middle where they met: along each one's free edge (the panel's top),
# its cut edge ragged, a shine along it)
x0, y0, x1, y1 = R["flaplong"]
sl = box_of("flaplong")
rag = y1 - 17 - 2.2 * np.sin((xx[sl] - x0) * 0.9) - 1.3 * np.sin((xx[sl] - x0) * 2.3 + 1)
tape = np.clip(yy[sl] - rag + 0.5, 0, 1) * np.clip(xx[sl] - (x0 + 3), 0, 1) * np.clip((x1 - 3) - xx[sl], 0, 1)
pic[sl] = pic[sl] * (1 - 0.85 * tape[..., None]) + TAPE[None, None, :] * (0.85 * tape[..., None])
paint("flaplong", cover_line(x0 + 6, y1 - 6, x1 - 6, y1 - 6, 1.6, sl) * tape, np.clip(TAPE * 1.25 + 0.05, 0, 1), 0.7)
# (and the fish market's round stamp as on the back, printed on each toward its hinge, clear of the tape (shut, on its top; open, against
# the wall or turned away))
cx, cy = (x0 + x1) / 2 + 40, y0 + 44
paint("flaplong", cover_disk(cx, cy, 30, sl, 26.5), INK, 0.8)
paint("flaplong", cover_disk(cx, cy, 23, sl, 21.5), INK, 0.8)
fish = np.clip(np.clip(1 - np.hypot((xx[sl] - cx + 3) / 13.5, (yy[sl] - cy) / 6.5), 0, 1) * 12, 0, 1)
fish = np.maximum(fish, cover_convex([(cx + 9, cy), (cx + 18, cy - 7), (cx + 18, cy + 7)], sl))
fish = fish * (1 - cover_disk(cx - 9.5, cy - 1.8, 1.6, sl))
paint("flaplong", fish, INK, 0.8)

# (the flaps' insides, plain board: hung down over the front the front one's shows to the street, the back one's behind the cat. A kitten's
# claw marks here and there, three lines a time, the paler paper under the skin showing; a faint ring where something wet stood on it)
x0, y0, x1, y1 = R["flapin"]
sl = box_of("flapin")
pale = np.clip(KRAFT_IN * 1.22 + 0.06, 0, 1)
# (the panel's drawn on a flap squeezed across: 92 px for a long one's 0.35, 136 for its 0.155 deep: each scratch along the flap's width,
# the three a little apart across it (fine enough that way); the ring drawn narrower across by as much as it's squeezed, round on the board)
SQ = (92 / (L - 2 * SLIT)) / (136 / FLAP)
for sx, sy, tilt in ((x0 + 28, y1 - 30, 0.9), (x0 + 62, y0 + 40, -0.7)):
    for k in (-1, 0, 1):
        half = 7 - 1.5 * abs(k)
        oy = sy + 4.2 * k
        paint("flapin", cover_line(sx - half + 1.5 * k, oy - tilt * half, sx + half + 1.5 * k, oy + tilt * half, 0.9, sl), pale, 0.6)
d = np.hypot((xx[sl] - (x0 + 48)) / SQ, yy[sl] - (y0 + 88))
paint("flapin", np.clip(19 - d, 0, 1) * np.clip(d - 16.5, 0, 1), np.clip(KRAFT_IN * 0.8, 0, 1), 0.3)

# ---- the front (toward the street): this way up, keep dry, the shipping label
x0, y0, x1, y1 = R["front"]
sl = box_of("front")
# (this way up: two arrows up over a bar, in a square)
fx, fy = x0 + 30, y1 - 34
paint("front", cover_line(fx - 18, fy - 20, fx + 18, fy - 20, 2.0, sl) + cover_line(fx + 18, fy - 20, fx + 18, fy + 20, 2.0, sl)
      + cover_line(fx + 18, fy + 20, fx - 18, fy + 20, 2.0, sl) + cover_line(fx - 18, fy + 20, fx - 18, fy - 20, 2.0, sl), INK, 0.9)
for ax_ in (fx - 7, fx + 7):
    paint("front", cover_line(ax_, fy - 11, ax_, fy + 5, 3.2, sl), INK, 0.9)
    paint("front", cover_convex([(ax_ - 6, fy + 4), (ax_ + 6, fy + 4), (ax_, fy + 14)], sl), INK, 0.9)
paint("front", cover_line(fx - 13, fy - 14, fx + 13, fy - 14, 3.0, sl), INK, 0.9)
# (keep dry: an umbrella, rain over it, in a square beside it)
ux, uy = fx + 46, fy
paint("front", cover_line(ux - 18, uy - 20, ux + 18, uy - 20, 2.0, sl) + cover_line(ux + 18, uy - 20, ux + 18, uy + 20, 2.0, sl)
      + cover_line(ux + 18, uy + 20, ux - 18, uy + 20, 2.0, sl) + cover_line(ux - 18, uy + 20, ux - 18, uy - 20, 2.0, sl), INK, 0.9)
can = cover_disk(ux, uy, 12, sl) * np.clip(yy[sl] - uy + 0.5, 0, 1)
# (its rim scalloped between its ribs)
for k in (-8, 0, 8):
    can = can * (1 - cover_disk(ux + k, uy, 4.2, sl))
paint("front", can, INK, 0.9)
paint("front", cover_line(ux, uy + 6, ux, uy - 12, 2.0, sl), INK, 0.9)
paint("front", cover_line(ux, uy - 12, ux - 4, uy - 15, 2.0, sl), INK, 0.9)
for dx, dy in ((-10, 16), (-2, 17), (6, 15), (12, 18)):
    paint("front", cover_line(ux + dx, uy + dy - 1, ux + dx - 1, uy + dy - 4, 1.6, sl), INK, 0.8)
# (the shipping label: white paper, a bar code over three lines of writing (grey strokes), a red rule)
lx0, ly0, lx1, ly1 = x1 - 86, y0 + 14, x1 - 18, y0 + 64
paint("front", cover_convex([(lx0, ly0), (lx1, ly0), (lx1, ly1), (lx0, ly1)], sl), PAPER, 1.0)
bx = lx0 + 6
r_ = np.random.default_rng(1786)
while bx < lx1 - 8:
    w = float(r_.choice([1.0, 1.0, 2.0, 3.0]))
    if r_.random() < 0.62:
        paint("front", cover_convex([(bx, ly1 - 22), (bx + w, ly1 - 22), (bx + w, ly1 - 6), (bx, ly1 - 6)], sl), INK, 1.0)
    bx += w + float(r_.choice([1.0, 1.0, 2.0]))
for i, (a, b2) in enumerate(((lx0 + 6, lx1 - 20), (lx0 + 6, lx1 - 8), (lx0 + 6, lx1 - 30))):
    yl = ly1 - 28 - 6 * i
    paint("front", cover_line(a, yl, b2, yl, 1.6, sl), hx("#8a8278"), 1.0)
paint("front", cover_line(lx0 + 3, ly0 + 4, lx1 - 3, ly0 + 4, 2.2, sl), hx("#c0392b"), 1.0)
# (the tape's tabs, cut at the rim, down the front's middle and the back's)
for nm in ("front", "back", "left", "right"):
    a0, b0, a1, b1 = R[nm]
    s2 = box_of(nm)
    mid = (a0 + a1) / 2
    rag = b1 - 26 - 2.0 * np.sin((xx[s2] - mid) * 1.1)
    tab = np.clip(16.5 - np.abs(xx[s2] - mid), 0, 1) * np.clip(yy[s2] - rag + 0.5, 0, 1)
    if nm in ("left", "right"):
        pic[s2] = pic[s2] * (1 - 0.85 * tab[..., None]) + TAPE[None, None, :] * (0.85 * tab[..., None])
        paint(nm, cover_line(mid + 10, b1 - 4, mid + 10, b1 - 22, 1.4, s2) * tab, np.clip(TAPE * 1.25 + 0.05, 0, 1), 0.7)
# ---- the back: a fish market's round stamp (a fish in a ring: a box of the shop's own deliveries)
x0, y0, x1, y1 = R["back"]
sl = box_of("back")
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 - 4
paint("back", cover_disk(cx, cy, 34, sl, 30), INK, 0.85)
paint("back", cover_disk(cx, cy, 26, sl, 24.5), INK, 0.85)
fish = np.clip(1 - np.hypot((xx[sl] - cx + 3) / 15.5, (yy[sl] - cy) / 7.5), 0, 1)
fish = np.clip(fish * 12, 0, 1)
fish = np.maximum(fish, cover_convex([(cx + 10, cy), (cx + 21, cy - 8), (cx + 21, cy + 8)], sl))
fish = fish * (1 - cover_disk(cx - 11, cy + 2, 1.8, sl))
paint("back", fish, INK, 0.85)
# ---- the right end: fragile (a wine glass, cracked)
x0, y0, x1, y1 = R["right"]
sl = box_of("right")
gx, gy = x0 + 34, y0 + 46
paint("right", cover_line(gx - 18, gy - 26, gx + 18, gy - 26, 2.0, sl) + cover_line(gx + 18, gy - 26, gx + 18, gy + 22, 2.0, sl)
      + cover_line(gx + 18, gy + 22, gx - 18, gy + 22, 2.0, sl) + cover_line(gx - 18, gy + 22, gx - 18, gy - 26, 2.0, sl), INK, 0.9)
paint("right", cover_convex([(gx - 2, gy + 2), (gx + 2, gy + 2), (gx + 10, gy + 16), (gx - 10, gy + 16)], sl), INK, 0.9)
paint("right", cover_line(gx, gy + 3, gx, gy - 14, 2.2, sl), INK, 0.9)
paint("right", cover_line(gx - 8, gy - 15, gx + 8, gy - 15, 2.4, sl), INK, 0.9)
paint("right", cover_line(gx - 4, gy + 16, gx - 1, gy + 10, 1.4, sl) + cover_line(gx - 1, gy + 10, gx - 4, gy + 6, 1.4, sl), KRAFT, 1.0)

PIC = image("cardboardBox", np.clip(pic, 0, 1).astype(np.float32))
MAT = pbr("Cardboard", (1, 1, 1), tex=PIC, rough=0.85)


# ---------------------------------------------------------------- the meshes
def uvr(name, u, v):
    """a point of a panel (u, v each 0..1 across it) in the picture's 0..1"""
    x0, y0, x1, y1 = R[name]
    return ((x0 + u * (x1 - x0)) / S, (y0 + v * (y1 - y0)) / S)


def edge_uv(k, u, v):
    """the k-th band of the edges' panel (an edge's thickness across it, v 0..1), along it u 0..1"""
    x0, y0, x1, y1 = R["edge"]
    yb = y0 + (k % ((y1 - y0) // EDGE_BAND)) * EDGE_BAND
    return ((x0 + 1 + u * (x1 - x0 - 2)) / S, (yb + 1 + v * (EDGE_BAND - 2)) / S)


def build(name, quads, origin=(0.0, 0.0, 0.0)):
    """a mesh from quads (each four corners in the game's frame, counter-clockwise from outside, and their four UVs), every face flat,
    its origin at `origin` (the game's): its points about it"""
    me = bpy.data.meshes.new(name)
    bm_ = bmesh.new()
    uvl = bm_.loops.layers.uv.new("UVMap")
    o = Vector(origin)
    for pts, uvs in quads:
        vs = [bm_.verts.new(P(*(Vector(p) - o))) for p in pts]
        f = bm_.faces.new(vs)
        f.smooth = False
        for lp, uv in zip(f.loops, uvs):
            lp[uvl].uv = uv
    bm_.to_mesh(me)
    bm_.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.location = P(*origin)
    me.materials.append(MAT)
    return ob


Q = []
# (outer walls: their panels as they're seen from outside, u to the right, v up)
for nm, pts in (("front", [(-xo, 0, zo), (xo, 0, zo), (xo, H, zo), (-xo, H, zo)]),
                ("back", [(xo, 0, -zo), (-xo, 0, -zo), (-xo, H, -zo), (xo, H, -zo)]),
                ("right", [(xo, 0, zo), (xo, 0, -zo), (xo, H, -zo), (xo, H, zo)]),
                ("left", [(-xo, 0, -zo), (-xo, 0, zo), (-xo, H, zo), (-xo, H, -zo)])):
    Q.append((pts, [uvr(nm, 0, 0), uvr(nm, 1, 0), uvr(nm, 1, 1), uvr(nm, 0, 1)]))
# (its foot, under it: the floor's panel, unseen)
Q.append(([(-xo, 0, zo), (-xo, 0, -zo), (xo, 0, -zo), (xo, 0, zo)], [uvr("floor", 0, 1), uvr("floor", 0, 0), uvr("floor", 1, 0), uvr("floor", 1, 1)]))
# (inside: the walls from the floor up, the long ones the whole panel across, the short ones as much of it as they're long)
short = (2 * zi) / (2 * xi)
for pts, w in (([(xi, YF, zi), (-xi, YF, zi), (-xi, H, zi), (xi, H, zi)], 1.0),
               ([(-xi, YF, -zi), (xi, YF, -zi), (xi, H, -zi), (-xi, H, -zi)], 1.0),
               ([(xi, YF, -zi), (xi, YF, zi), (xi, H, zi), (xi, H, -zi)], short),
               ([(-xi, YF, zi), (-xi, YF, -zi), (-xi, H, -zi), (-xi, H, zi)], short)):
    Q.append((pts, [uvr("inwall", 0, 0), uvr("inwall", w, 0), uvr("inwall", w, 1), uvr("inwall", 0, 1)]))
Q.append(([(-xi, YF, zi), (xi, YF, zi), (xi, YF, -zi), (-xi, YF, -zi)], [uvr("floor", 0, 0), uvr("floor", 1, 0), uvr("floor", 1, 1), uvr("floor", 0, 1)]))
# (the cut edges along the walls' tops: each its band of the edges' panel, along it the wave)
for k, pts in enumerate(([(-xo, H, zo), (xo, H, zo), (xi, H, zi), (-xi, H, zi)], [(xo, H, -zo), (-xo, H, -zo), (-xi, H, -zi), (xi, H, -zi)],
                         [(xo, H, zo), (xo, H, -zo), (xi, H, -zi), (xi, H, zi)], [(-xo, H, -zo), (-xo, H, zo), (-xi, H, zi), (-xi, H, -zi)])):
    Q.append((pts, [edge_uv(k, 0, 0), edge_uv(k, 1, 0), edge_uv(k, 1 - T / L, 1), edge_uv(k, T / L, 1)]))
body = build("BoxBody", Q)


def flap(side):
    """a flap, shut: lying over the opening from its fold along its wall's top (its origin, on the wall's middle line there) inward, a
    board's thickness either side of the fold's line; then turned open about the fold as it rests"""
    long_ = side in ("Front", "Back")
    ln = (L if long_ else D) - 2 * SLIT
    # (its own frame, before it's turned: a along the fold, d in from it, s up: into the game's frame about its origin)
    if side == "Front":
        hinge, fr = (0.0, H, zo - T / 2), lambda a, d, s: (a, s, -d)
    elif side == "Back":
        hinge, fr = (0.0, H, -zo + T / 2), lambda a, d, s: (-a, s, d)
    elif side == "Right":
        hinge, fr = (xo - T / 2, H, 0.0), lambda a, d, s: (-d, s, -a)
    else:
        hinge, fr = (-xo + T / 2, H, 0.0), lambda a, d, s: (d, s, a)
    a0, a1, d1, t2 = -ln / 2, ln / 2, FLAP, T / 2
    G = lambda a, d, s: tuple(h + c for h, c in zip(hinge, fr(a, d, s)))  # noqa: E731
    top = "flaplong" if long_ else "flapshort"
    qs = [
        # (its outside, up when shut: v from the fold to its free edge (the tape along there on the long ones))
        ([G(a0, 0, t2), G(a1, 0, t2), G(a1, d1, t2), G(a0, d1, t2)], [uvr(top, 0, 0), uvr(top, 1, 0), uvr(top, 1, 1), uvr(top, 0, 1)]),
        # (its inside)
        ([G(a1, 0, -t2), G(a0, 0, -t2), G(a0, d1, -t2), G(a1, d1, -t2)], [uvr("flapin", 0, 0), uvr("flapin", 1, 0), uvr("flapin", 1, 1),
                                                                         uvr("flapin", 0, 1)]),
        # (its cut edges: the free one, the two at its ends, and the fold's own (hidden in the fold, but for a sliver))
        ([G(a0, d1, t2), G(a1, d1, t2), G(a1, d1, -t2), G(a0, d1, -t2)], [edge_uv(4, 0, 1), edge_uv(4, 1, 1), edge_uv(4, 1, 0), edge_uv(4, 0, 0)]),
        ([G(a1, 0, t2), G(a1, 0, -t2), G(a1, d1, -t2), G(a1, d1, t2)], [edge_uv(5, 0, 1), edge_uv(5, 0, 0), edge_uv(5, FLAP / L, 0), edge_uv(5, FLAP / L, 1)]),
        ([G(a0, d1, t2), G(a0, d1, -t2), G(a0, 0, -t2), G(a0, 0, t2)], [edge_uv(6, FLAP / L, 1), edge_uv(6, FLAP / L, 0), edge_uv(6, 0, 0), edge_uv(6, 0, 1)]),
        ([G(a1, 0, t2), G(a0, 0, t2), G(a0, 0, -t2), G(a1, 0, -t2)], [edge_uv(7, 1, 1), edge_uv(7, 0, 1), edge_uv(7, 0, 0), edge_uv(7, 1, 0)]),
    ]
    ob = build(f"BoxFlap{side}", qs, origin=hinge)
    # (its fold's axis in Blender's frame: the game's x is Blender's x, the game's z Blender's -y; each opens outward: the front about +x,
    # the back about -x, the right about the game's -z (Blender's +y), the left about its +z (Blender's -y))
    a = math.radians(OPEN[side])
    if side == "Front":
        ob.rotation_euler = (a, 0, 0)
    elif side == "Back":
        ob.rotation_euler = (-a, 0, 0)
    elif side == "Right":
        ob.rotation_euler = (0, a, 0)
    else:
        ob.rotation_euler = (0, -a, 0)
    return ob


flaps = [flap(s) for s in ("Front", "Back", "Left", "Right")]
# (the faces' winding checked: every face's normal out of the board it's on, the flaps' as they lie shut)
bpy.context.view_layer.update()
root = bpy.data.objects.new("CardboardBox", None)
bpy.context.collection.objects.link(root)
for o in [body] + flaps:
    o.parent = root
parts = [body] + flaps
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("CARDBOARD_TRIS", sum(tris.values()), tris)
print("CARDBOARD_SIZE", "outer", L, D, H, "board", T, "flap", round(FLAP, 4), "open", OPEN)
# (where each flap's free edge is as it rests (the game's frame): its reach out past the walls and up over them)
for o in flaps:
    mw = o.matrix_world
    ws = [mw @ v.co for v in o.data.vertices]
    print("CARDBOARD_FLAP", o.name, "x", round(min(v.x for v in ws), 4), round(max(v.x for v in ws), 4), "z(game)", round(min(-v.y for v in ws), 4),
          round(max(-v.y for v in ws), 4), "y(game)", round(min(v.z for v in ws), 4), round(max(v.z for v in ws), 4))

if PREVIEW:
    scn = bpy.context.scene
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    scn.collection.objects.link(cam)
    scn.camera = cam
    target = P(0, 0.08, 0)
    cam.location = P(0.32, 0.55, 0.85)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3.5
    scn.collection.objects.link(lt)
    lt.rotation_euler = (0.7, 0.25, 0.6)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.5, 0.48, 0.45)
    scn.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "cardboardBox.glb"),
            os.path.join(PROJECT, "blender", "cardboardbox.blend"), PREVIEW, ladder=False)
if PREVIEW:
    # (and from over it, the inside and the flaps)
    cam.location = P(-0.18, 0.75, 0.42)
    cam.rotation_euler = (P(0, 0.05, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.render.filepath = PREVIEW.replace(".png", "-top.png")
    bpy.ops.render.render(write_still=True)
