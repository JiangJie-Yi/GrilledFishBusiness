"""What the hearth's made ready with of an afternoon (item 2025, the owner's 「最重要的是前置作業，由此可知營業前備料方法」: a robatayaki in Hakata, its bed of salt dug
over, sifted, laid new, pressed flat with a cement block and combed in rings): hearthTools.glb. The bed's wider than he can reach over, so what works it is on poles longer
than he's tall. Metres, y up; plain clean shapes, their surfaces all on the one picture (a page of 1024, one material, one draw a thing).

- HearthRack: the stand at the table's end they live on: its foot's middle the origin, stood as the fire's frame is (x along the table, z toward the owner's side: whoever takes a pole
  stands before it, at +z). A board of teeth between two posts the poles stand against, side by side, each head up and edge on; behind it the slatted deck goes on, two sacks of salt lying
  on it one on the other, taken off from its open side (+x).
- SieveHook: the peg the sieve hangs on, screwed to the table's side in the third cook's bay: the wall's face the origin, +z out from it.
- HearthPole: the one pole (four of them): from its head's end, the origin, up +y.
- HearthShovel, HearthBlock, HearthRake, HearthWiper: the four heads, each its pole's end the origin. The shovel's blade goes on down the pole's own line (-y), its hollow
  side +z. The other three turn on a joint at the pole's end, whichever way it comes to them: under it (-y) their working side, +z back toward whoever holds the pole, x across.
  The block: a three-holed cement one, lying flat, an iron strap through its middle hole. The rake: five claws a PITCH apart. The wiper: a bar in a white cloth.
- HearthSieve: the big round one, two hands to it: the middle of its net the origin. SieveSalt: what's in it (flattened as it's shaken through). SieveDross: what's left.
- HearthPail: the tin pail for the burnt ends and the lumps, its foot's middle the origin. PailAsh: what's in it (its top, raised as more goes in).
- HearthTray: the little wooden tray on the table by his left hand: HearthMallet (the pipe's knocked clean with it; the middle of its grip the origin, the handle +y, its
  head up there), HearthCloth (the black cloth, folded), HearthShears (their rings' end the origin, the blades +y): each where it lies on the tray is HearthTray's to say (TRAY).
- SaltSack: a sack of the hearth's salt, sewn shut; SaltSackOpen: cut open, its salt to the brim (the game lets it down flat as it's tipped out); SaltSackFlat: done with, folded.
- HearthLump: a lump of salt and burnt fat out of the bed.

Run:
    blender -b --factory-startup --python blender/hearthtools.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402
from common import export_dish, fbm, image, mix, pbr, smooth  # noqa: E402
from textmask import text_mask  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
common.seed(2025)

# ---- the game's numbers (game/staff/hearthRound.ts has the same; tests/bdd/hearth-round reads the model's): change them together
POLE_LONG, POLE_R = 2.2, 0.024
PITCH = 0.085
BLOCK = (0.47, 0.2, 0.115)  # across, along the way it's pushed, thick
SIEVE_R = 0.27
RACK_W, RACK_D, RACK_H = 0.46, 0.68, 1.34
# (where each pole stands across it: the shovel's, the block's, the rake's, the wiper's; how far out from its middle)
SLOTS, SLOT_Z = (-0.19, -0.03, 0.11, 0.2), 0.285


def P(x, y, z):
    """the game's frame into Blender's"""
    return Vector((x, -z, y))


# ---------------------------------------------------------------- the one picture
PAGE = 1024
ART = np.full((PAGE, PAGE, 3), 0.5, np.float32)
SLOT = {}
BRUSH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "YujiBoku-Regular.ttf")
FONT = "C:/Windows/Fonts/YuGothB.ttc"


def put(name, x, y, a):
    """a part's own piece of the page, its edge carried 3 px out all round (seen small, nothing of its neighbour's bleeds in)"""
    h, w = a.shape[:2]
    p = np.pad(np.clip(a, 0, 1), ((3, 3), (3, 3), (0, 0)), mode="edge")
    x0, y0 = max(0, x - 3), max(0, y - 3)
    x1, y1 = min(PAGE, x + w + 3), min(PAGE, y + h + 3)
    ART[y0:y1, x0:x1] = p[y0 - (y - 3):y1 - (y - 3), x0 - (x - 3):x1 - (x - 3)]
    SLOT[name] = (x, y, w, h)


def noise(h, w, cx, cy, octaves=4):
    n = max(h, w)
    size = 64
    while size < n:
        size *= 2
    return fbm(size, cx, cy, octaves)[:h, :w]


def wood(h, w, light, dark, rings=5.0, knots=()):
    """a board's or a pole's grain, along x: long drawn-out lines, a little wavering, darker ones among them"""
    a = noise(h, w, 3, 3, 3)
    y = np.linspace(0, 1, h)[:, None] * rings + a * 1.3
    g = 0.5 + 0.5 * np.sin(y * 2 * math.pi)
    # (drawn out along the grain)
    streak = np.repeat(noise(h, max(64, w // 8), 6, max(4, h // 6), 3), 8, axis=1)[:, :w]
    if streak.shape[1] < w:
        streak = np.pad(streak, ((0, 0), (0, w - streak.shape[1])), mode="edge")
    c = mix(dark, light, smooth(0.12, 0.7, g * 0.55 + streak * 0.45))
    X, Y = np.meshgrid(np.arange(w), np.arange(h))
    for kx, ky, r in knots:
        d = np.hypot((X - kx) / 2.1, Y - ky)
        c = mix(c, np.asarray(dark) * 0.62, 1 - smooth(r * 0.45, r, d))
        c = mix(c, np.asarray(dark) * 0.85, np.exp(-(((d - r * 1.7) / (r * 0.35)) ** 2)) * 0.5)
    return c


def hexc(s):
    return tuple(int(s[i:i + 2], 16) / 255 for i in (1, 3, 5))


def concrete(h, w):
    a, b = noise(h, w, 5, 5, 4), noise(h, w, 40, 40, 2)
    c = mix(hexc("#83827c"), hexc("#a9a79f"), smooth(0.2, 0.8, a))
    c = mix(c, hexc("#5d5c58"), smooth(0.8, 0.93, b) * 0.75)
    c = mix(c, hexc("#c9c7be"), smooth(0.8, 0.95, noise(h, w, 34, 34, 2)) * 0.5)
    return c


def sack(h, w, front):
    """a woven sack, off-white, its weave just seen, creased a little; the shop's salt's own name on it"""
    X, Y = np.meshgrid(np.arange(w), np.arange(h))
    weave = 0.5 + 0.5 * np.sin(X * 2 * math.pi / 5) * np.sin(Y * 2 * math.pi / 5)
    c = mix(hexc("#d9d5c7"), hexc("#f1eee3"), 0.45 + 0.4 * noise(h, w, 4, 5, 3) + 0.15 * weave)
    # (dents in it, soft)
    c = mix(c, hexc("#b9b3a2"), smooth(0.66, 0.9, noise(h, w, 3, 4, 2)) * 0.35)
    blue, red = hexc("#28558f"), hexc("#b5382a")
    if front:
        # (a band of waves at its foot, the sea it's out of)
        for k in range(4):
            r = 15.0
            oy, ox = 34 + k * 9, (k % 2) * r
            dx = (X - ox) % (2 * r) - r
            d = np.hypot(dx, Y - oy)
            for q in (r - 1, r * 0.62, r * 0.28):
                c = mix(c, blue, np.clip(1.4 - np.abs(d - q), 0, 1) * (Y >= oy) * (Y < oy + 9 if k < 3 else Y < 99))
        c = mix(c, blue, ((np.abs(Y - 27) < 1.6) | (np.abs(Y - 31) < 0.8)).astype(np.float32))
        c = mix(c, blue, text_mask(h, w, "塩", BRUSH, w / 2, h * 0.62, 138))
        c = mix(c, blue, text_mask(h, w, "天日粗塩", FONT, w / 2, h * 0.365, 25, w - 60))
        c = mix(c, red, ((np.abs(X - w * 0.79) < 19) & (np.abs(Y - h * 0.85) < 19)).astype(np.float32))
        c = mix(c, hexc("#f6f0e2"), text_mask(h, w, "炉", BRUSH, w * 0.79, h * 0.85, 27))
    else:
        c = mix(c, blue, text_mask(h, w, "25 kg", FONT, w / 2, h * 0.62, 34, w - 70))
        for k, y in enumerate((0.48, 0.44, 0.40)):
            c = mix(c, blue, ((np.abs(Y - h * y) < 1.5) & (np.abs(X - w / 2) < (70 if k < 2 else 46))).astype(np.float32) * 0.7)
    return c


def paint():
    put("pole", 3, 3, wood(60, 1018, hexc("#c79a62"), hexc("#9a6c3d"), 2.0, ((250, 40, 5), (690, 18, 4))))
    # (weathered boards: four of them, one under another, so no two boards of the stand are the same)
    put("rack", 3, 72, wood(120, 1018, hexc("#8a6444"), hexc("#58392a"), 9.0, ((130, 20, 6), (520, 86, 7), (840, 50, 5))))
    put("rim", 3, 200, wood(48, 1018, hexc("#d9b27a"), hexc("#b1834c"), 3.0))
    a = noise(240, 240, 3, 40, 3)
    steel = mix(hexc("#7d868c"), hexc("#b7bfc4"), smooth(0.2, 0.85, a.T))
    steel = mix(steel, hexc("#4e555a"), smooth(0.62, 0.9, noise(240, 240, 6, 6, 4)) * 0.55)
    Y = np.linspace(0, 1, 240)[:, None] * np.ones((1, 240))
    # (its foot's edge, ground bright by the salt)
    steel = mix(steel, hexc("#e4eaee"), (1 - smooth(0.03, 0.16, Y)) * 0.85)
    put("steel", 6, 258, steel)
    put("concrete", 256, 258, concrete(240, 240))
    # (the net: fine wires both ways, dark between, the old salt caught in it here and there)
    X, Y = np.meshgrid(np.arange(240), np.arange(240))
    wire = np.maximum(0.5 + 0.5 * np.cos(X * 2 * math.pi / 6), 0.5 + 0.5 * np.cos(Y * 2 * math.pi / 6))
    net = mix(hexc("#5a5f62"), hexc("#ccd1d2"), smooth(0.55, 0.95, wire))
    net = mix(net, hexc("#e9e7e0"), smooth(0.62, 0.9, noise(240, 240, 9, 9, 3)) * 0.5)
    put("net", 506, 258, net)
    t = noise(120, 250, 3, 3, 4)
    tin = mix(hexc("#8d969a"), hexc("#bfc7ca"), smooth(0.25, 0.8, t))
    # (galvanised: pale flakes)
    tin = mix(tin, hexc("#dde3e5"), smooth(0.7, 0.86, noise(120, 250, 16, 16, 1)) * 0.55)
    put("tin", 760, 258, tin)
    put("iron", 760, 388, mix(hexc("#24211f"), hexc("#3d3834"), smooth(0.3, 0.8, noise(52, 120, 8, 8, 3))))
    put("handle", 888, 388, mix(hexc("#5d2a1c"), hexc("#7c3a26"), smooth(0.3, 0.8, noise(52, 122, 3, 16, 3))))
    put("mallet", 760, 448, wood(50, 250, hexc("#dcb983"), hexc("#b98f58"), 3.0))
    put("front", 6, 506, sack(356, 230, True))
    put("back", 244, 506, sack(356, 230, False))
    put("side", 482, 506, sack(356, 100, False)[:, :100] if False else mix(hexc("#cbc6b6"), hexc("#e8e4d7"), noise(356, 100, 4, 8, 3)))
    cl = noise(150, 150, 5, 5, 3)
    put("cloth", 590, 506, mix(hexc("#cdd0cd"), hexc("#f3f3ee"), smooth(0.15, 0.7, cl)))
    # (the pipe's black cloth: near black, its folds a little lighter)
    put("black", 748, 506, mix(hexc("#191a1c"), hexc("#3a3c40"), smooth(0.35, 0.85, noise(150, 120, 4, 10, 3))))
    put("salt", 876, 506, mix(hexc("#dfe0dd"), hexc("#fbfbf8"), smooth(0.1, 0.75, noise(140, 140, 20, 20, 2))))
    put("ash", 590, 664, mix(mix(hexc("#5b5754"), hexc("#8f8a85"), noise(150, 150, 14, 14, 3)), hexc("#262321"), smooth(0.66, 0.82, noise(150, 150, 9, 9, 2))))
    # (salt baked hard: grey-white, the fat in it browned, burnt black in places)
    lump = mix(hexc("#a89a86"), hexc("#e6e1d6"), smooth(0.2, 0.7, noise(120, 120, 7, 7, 3)))
    lump = mix(lump, hexc("#8a6237"), smooth(0.52, 0.8, noise(120, 120, 5, 5, 3)) * 0.8)
    put("lump", 748, 664, mix(lump, hexc("#2c1d14"), smooth(0.7, 0.86, noise(120, 120, 6, 6, 3)) * 0.9))
    # (a sack done with, folded: the top of its print showing)
    f = sack(356, 230, True)
    put("folded", 6, 870, f[150:296, :].repeat(1, axis=0))
    put("mouth", 876, 654, mix(hexc("#f1eee3"), hexc("#d6d1c2"), noise(60, 140, 5, 5, 3)))


paint()
MAT = pbr("HearthTools", tex=image("T_HearthTools", ART), rough=0.75)
ROOTS, PARTS = {}, []


def new_root(name):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    ROOTS[name] = o
    return o


def uv_in(slot, s, t):
    """a point of a part's piece of the page: `s` along it, `t` up it (0..1)"""
    x, y, w, h = SLOT[slot]
    return ((x + 0.5 + min(1, max(0, s)) * (w - 1)) / PAGE, (y + 0.5 + min(1, max(0, t)) * (h - 1)) / PAGE)


def mesh(name, verts, faces, uvs, root, smooth_=False, out=True, hard=None):
    """`uvs` by face, as its corners go; `out`: a shut thing's faces turned outward; `hard`: smooth, but for edges folded sharper than this (degrees)"""
    bm = bmesh.new()
    vs = [bm.verts.new(P(*v)) for v in verts]
    uvl = bm.loops.layers.uv.verify()
    for f, q in zip(faces, uvs):
        bf = bm.faces.new([vs[i] for i in f])
        bf.smooth = smooth_
        for lp, uv in zip(bf.loops, q):
            lp[uvl].uv = uv
    if out:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth_ and hard is not None:
        me.set_sharp_from_angle(angle=math.radians(hard))
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(MAT)
    o.parent = ROOTS[root]
    PARTS.append(o)
    return o


BOXES = 0


def box(name, x0, x1, y0, y1, z0, z1, slot, root, ppm=640, at=None, skip=(), turn=None):
    """a board or a block: its picture runs along its longest side, a different stretch of it for each; `skip`: faces nobody sees ('x0', 'y0', ...); `turn`: a matrix (the
    game's frame) put on it"""
    global BOXES
    BOXES += 1
    lo, hi = (x0, y0, z0), (x1, y1, z1)
    size = [b - a for a, b in zip(lo, hi)]
    long = max(range(3), key=lambda i: size[i])
    w, h = SLOT[slot][2], SLOT[slot][3]
    off = at if at is not None else ((BOXES * 0.37) % 1, (BOXES * 0.61) % 1)
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    F = {"x0": (0, 1, 3, 2), "x1": (4, 6, 7, 5), "y0": (0, 4, 5, 1), "y1": (2, 3, 7, 6), "z0": (0, 2, 6, 4), "z1": (1, 5, 7, 3)}
    faces, uvs = [], []
    for k, f in F.items():
        if k in skip:
            continue
        ax = {"x": 0, "y": 1, "z": 2}[k[0]]
        rest = [i for i in range(3) if i != ax]
        a = long if long in rest else rest[0]
        b = rest[0] if rest[1] == a else rest[1]
        la, lb = min(1, size[a] * ppm / w), min(1, size[b] * ppm / h)
        oa, ob = off[0] * (1 - la), ((off[1] + 0.29 * list(F).index(k)) % 1) * (1 - lb)
        faces.append(f)
        uvs.append([uv_in(slot, oa + la * (v[i][a] - lo[a]) / size[a], ob + lb * (v[i][b] - lo[b]) / size[b]) for i in f])
    if turn is not None:
        v = [tuple(turn @ Vector(p)) for p in v]
    return mesh(name, v, faces, uvs, root)


def loft(name, rings, root, uv, cap0=None, cap1=None, smooth_=True, hard=None, out=True):
    """quads through rings of points, closed round; `uv(i, j)` a ring's point's place on the page (j runs one past the last: the seam), `cap0`, `cap1` a point's on an end's
    (an n-gon, laddered on export)"""
    n = len(rings[0])
    verts = [p for r in rings for p in r]
    faces, uvs = [], []
    for i in range(len(rings) - 1):
        for j in range(n):
            faces.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
            uvs.append([uv(i, j), uv(i, j + 1), uv(i + 1, j + 1), uv(i + 1, j)])
    for cap, base in ((cap0, 0), (cap1, (len(rings) - 1) * n)):
        if cap:
            faces.append(tuple(base + j for j in range(n)))
            uvs.append([cap(verts[base + j]) for j in range(n)])
    return mesh(name, verts, faces, uvs, root, smooth_, out, hard)


def ring(y, r, n, rz=None, a0=0.0, cx=0.0, cz=0.0):
    rz = r if rz is None else rz
    return [(cx + r * math.cos(a0 + 2 * math.pi * k / n), y, cz + rz * math.sin(a0 + 2 * math.pi * k / n)) for k in range(n)]


def rod(name, a, b, r, n, slot, root, ppm=640, caps=(True, True), r1=None):
    """a straight round bar from a to b, its picture's length along it"""
    a, b = Vector(a), Vector(b)
    d = (b - a)
    long = d.length
    d.normalize()
    s = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 0, 1))
    u = d.cross(s).normalized()
    w = d.cross(u).normalized()
    rr = [r, r if r1 is None else r1]
    rings = [[tuple(c + (u * math.cos(2 * math.pi * k / n) + w * math.sin(2 * math.pi * k / n)) * rr[i]) for k in range(n)] for i, c in enumerate((a, b))]
    f = min(1, long * ppm / SLOT[slot][2])
    cap = lambda p: uv_in(slot, 0.5 + (p[0] + p[2]) * 0.6, 0.5)  # noqa: E731
    return loft(name, rings, root, lambda i, j: uv_in(slot, i * f, j / n), cap if caps[0] else None, cap if caps[1] else None, hard=50)


# ---------------------------------------------------------------- the poles
new_root("HearthPole")
n = 8
ys = [(0.0, POLE_R), (POLE_LONG - 0.012, POLE_R * 1.06), (POLE_LONG, POLE_R * 0.8)]
loft("Pole", [ring(y, r, n) for y, r in ys], "HearthPole", lambda i, j: uv_in("pole", ys[i][0] / POLE_LONG, j / n),
     cap1=lambda p: uv_in("pole", 0.98, 0.5 + p[2] * 8), hard=50)

# ---- the shovel's head: a square-mouthed blade, its sides turned up a little, a socket up the pole
new_root("HearthShovel")
W, L, T = 0.32, 0.4, 0.006
cols = [-W / 2, -W * 0.36, 0.0, W * 0.36, W / 2]
lift = [0.034, 0.004, 0.0, 0.004, 0.034]
rows = [(-0.03 - L, 0.0), (-0.03 - L * 0.5, 0.004), (-0.03, 0.016)]
front = [(x * (0.9 if j == 2 else 1), y, z0 + lift[i] * (0.6 if j == 2 else 1)) for j, (y, z0) in enumerate(rows) for i, x in enumerate(cols)]
back = [(x, y, z - T) for x, y, z in front]
nc, nr = len(cols), len(rows)
faces = [(j * nc + i, j * nc + i + 1, (j + 1) * nc + i + 1, (j + 1) * nc + i) for j in range(nr - 1) for i in range(nc - 1)]
m = nc * nr
bf = [tuple(m + i for i in reversed(f)) for f in faces]
edge = list(range(nc)) + [nc * j + nc - 1 for j in range(1, nr)] + [nc * (nr - 1) + i for i in range(nc - 2, -1, -1)] + [nc * j for j in range(nr - 2, 0, -1)]
rim = [(edge[k], edge[(k + 1) % len(edge)], m + edge[(k + 1) % len(edge)], m + edge[k]) for k in range(len(edge))]
vv = front + back
st = lambda p: uv_in("steel", 0.5 + p[0] / 0.34, (p[1] + 0.03 + L) / (L + 0.02))  # noqa: E731
mesh("Blade", vv, faces + bf + rim, [[st(vv[i]) for i in f] for f in faces + bf + rim], "HearthShovel", True, hard=40)
sock = [(-0.09, 0.02), (-0.02, POLE_R + 0.008), (0.15, POLE_R + 0.007)]
loft("Socket", [ring(y, r, 8, cz=0.012 if k == 0 else 0.0) for k, (y, r) in enumerate(sock)], "HearthShovel", lambda i, j: uv_in("iron", i / 2, j / 8), hard=50)
rod("SocketPin", (-POLE_R - 0.014, 0.09, 0), (POLE_R + 0.014, 0.09, 0), 0.007, 6, "steel", "HearthShovel")

# ---- the cement block, lying flat: three holes through it the way it's pushed, an iron strap through the middle one up to the joint
new_root("HearthBlock")
bx, bz, by = BLOCK[0] / 2, BLOCK[1] / 2, BLOCK[2]
TOP = -0.055
xs = [-bx, -0.187, -0.103, -0.042, 0.042, 0.103, 0.187, bx]
yy = [TOP - by, TOP - by + 0.032, TOP - 0.032, TOP]
hole = {(1, 1), (3, 1), (5, 1)}
con = lambda a, b, k=0.0: uv_in("concrete", (a + 0.24) / 0.5, (b + k) / 0.375)  # noqa: E731
for z, nm in ((bz, "Front"), (-bz, "Back")):
    v = [(x, y, z) for y in yy for x in xs]
    f = [(j * 8 + i, j * 8 + i + 1, (j + 1) * 8 + i + 1, (j + 1) * 8 + i) for j in range(3) for i in range(7) if (i, j) not in hole]
    f = f if z > 0 else [tuple(reversed(q)) for q in f]
    mesh(f"Block{nm}", v, f, [[con(v[i][0], v[i][1] - yy[0], 0.02 if z > 0 else 0.16) for i in q] for q in f], "HearthBlock", out=False)
v = [(x, y, z) for x in (-bx, bx) for y in (yy[0], TOP) for z in (-bz, bz)]
f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6)]
uv = [[con(v[i][2] - 0.1, v[i][1] - yy[0], 0.2) for i in q] for q in f[:2]] + [[con(v[i][0], v[i][2] + 0.1, 0.1) for i in q] for q in f[2:]]
mesh("BlockSides", v, f, uv, "HearthBlock", out=False)
v, f, uv = [], [], []
for a, b in ((1, 2), (3, 4), (5, 6)):
    k = len(v)
    c = [(xs[a], yy[1]), (xs[b], yy[1]), (xs[b], yy[2]), (xs[a], yy[2])]
    v += [(x, y, z) for z in (bz, -bz) for x, y in c]
    for i in range(4):
        q = (k + i, k + (i + 1) % 4, k + 4 + (i + 1) % 4, k + 4 + i)
        f.append(tuple(reversed(q)))
        uv.append([con(0.0 + 0.2 * (s / 3), 0.05 + 0.1 * t) for s, t in ((1, 1), (1, 0), (0, 0), (0, 1))])
mesh("BlockHoles", v, f, uv, "HearthBlock", out=False)
for sd in (-1, 1):
    box(f"Strap{sd}", -0.017, 0.017, yy[1] + 0.012, TOP + 0.012, sd * (bz + 0.003) - 0.003, sd * (bz + 0.003) + 0.003, "iron", "HearthBlock", 300)
box("StrapTop", -0.017, 0.017, TOP + 0.002, TOP + 0.012, -bz - 0.006, bz + 0.006, "iron", "HearthBlock", 300)
rod("StrapBolt", (0, yy[1] + 0.02, -bz - 0.014), (0, yy[1] + 0.02, bz + 0.014), 0.009, 6, "steel", "HearthBlock")
rod("BlockEye", (0, TOP + 0.01, 0), (0, 0.006, 0), 0.024, 8, "iron", "HearthBlock", 300)

# ---- the rake: five claws off a bar, a short stem to the joint
new_root("HearthRake")
box("RakeBar", -PITCH * 2 - 0.03, PITCH * 2 + 0.03, -0.075, -0.045, -0.015, 0.015, "mallet", "HearthRake", 500)
rod("RakeStem", (0, -0.05, 0), (0, 0.006, 0), 0.02, 8, "iron", "HearthRake", 300)
for k in range(5):
    x = (k - 2) * PITCH
    # (down off the bar, bowed out behind and in again to its point: it's drawn along +z, the point trailing)
    pts = [(-0.06, 0.0, 0.0085), (-0.125, -0.022, 0.0085), (-0.172, -0.012, 0.007), (-0.2, 0.012, 0.0045)]
    rr = [[(x + sx * r, y, z + sz * r) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y, z, r in pts]
    loft(f"Claw{k}", rr, "HearthRake", lambda i, j: uv_in("steel", 0.3 + j * 0.1, 0.25 + i * 0.2), cap1=lambda p: uv_in("steel", 0.5, 0.05), smooth_=False)

# ---- the wiper: a bar in a white cloth, folded over it, its ends hanging
new_root("HearthWiper")
rod("WiperStem", (0, -0.03, 0), (0, 0.006, 0), 0.02, 8, "iron", "HearthWiper", 300)
sec = [(0.0, 0.034), (-0.042, 0.04), (-0.098, 0.031), (-0.106, 0.0), (-0.098, -0.031), (-0.042, -0.04), (0.0, -0.034), (0.012, 0.0)]
xs_ = (-0.215, -0.19, 0.0, 0.19, 0.215)
sc = (0.72, 1.0, 1.03, 1.0, 0.72)
rr = [[(x, -0.034 + (y - 0.012) * s - 0.0, z * s) for y, z in sec] for x, s in zip(xs_, sc)]
loft("WiperCloth", rr, "HearthWiper", lambda i, j: uv_in("cloth", (xs_[i] + 0.215) / 0.43, j / 8), cap0=lambda p: uv_in("cloth", 0.1 + p[2] * 4, 0.6 + p[1] * 3),
     cap1=lambda p: uv_in("cloth", 0.6 + p[2] * 4, 0.6 + p[1] * 3), hard=60)

# ---------------------------------------------------------------- the sieve
new_root("HearthSieve")
N = 24
prof = [(SIEVE_R - 0.004, -0.02), (SIEVE_R + 0.008, -0.02), (SIEVE_R + 0.008, 0.07), (SIEVE_R - 0.004, 0.07), (SIEVE_R - 0.004, 0.0)]
runs = [0.0, 0.1, 0.62, 0.72, 1.0]
loft("SieveRim", [ring(y, r, N) for r, y in prof], "HearthSieve", lambda i, j: uv_in("rim", (j * 2 / N) % 1.0001 if j * 2 / N <= 1 else j * 2 / N - 1, runs[i]), hard=50, out=False)
bm = bmesh.new()
bm.from_mesh(PARTS[-1].data)
# (its faces out of the wood: the foot down, the wall out, the lip up, the inside in)
for f in bm.faces:
    c = f.calc_center_median()
    rad = Vector((c.x, c.y, 0)).normalized()
    want = rad if math.hypot(c.x, c.y) > SIEVE_R + 0.006 else (-rad if abs(f.normal.z) < 0.5 else Vector((0, 0, 1 if c.z > 0.03 else -1)))
    if f.normal.dot(want) < 0:
        f.normal_flip()
bm.to_mesh(PARTS[-1].data)
bm.free()
PARTS[-1].data.set_sharp_from_angle(angle=math.radians(50))
# (the net: seen from over it and from under it)
for sd, nm in ((1, "NetUp"), (-1, "NetDown")):
    r = ring(0.0 if sd > 0 else -0.002, SIEVE_R - 0.004, N)
    mesh(nm, r, [tuple(range(N)) if sd < 0 else tuple(reversed(range(N)))], [[uv_in("net", 0.5 + p[0] / 0.56, 0.5 + p[2] / 0.56) for p in (r if sd < 0 else r[::-1])]], "HearthSieve", out=False)
# (the seam it's bound at, a strip of bark stitched over it)
box("SieveSeam", -0.016, 0.016, -0.012, 0.062, SIEVE_R + 0.004, SIEVE_R + 0.013, "handle", "HearthSieve", 700, skip=("z0",))
new_root("SieveSalt")
cap = [(0.225, 0.002), (0.19, 0.03), (0.12, 0.055), (0.05, 0.064)]
loft("SieveSaltHeap", [ring(y, r, 16) for r, y in cap], "SieveSalt", lambda i, j: uv_in("salt", 0.5 + cap[i][0] * 2 * math.cos(2 * math.pi * j / 16), 0.5 + cap[i][0] * 2 * math.sin(2 * math.pi * j / 16)),
     cap1=lambda p: uv_in("salt", 0.5 + p[0] * 2, 0.5 + p[2] * 2))


def lump(name, root, at, r, seed_, n=7):
    """a lump: two rings and two ends, no two of its corners as far out"""
    rs = np.random.default_rng(seed_)
    rr = []
    for y, k in ((-0.6, 0.62), (-0.05, 1.0), (0.55, 0.66)):
        rr.append([(at[0] + r * k * (0.8 + 0.4 * rs.random()) * math.cos(2 * math.pi * (j + 0.3 * rs.random()) / n), at[1] + r * (y + 0.16 * (rs.random() - 0.5)),
                    at[2] + r * k * (0.8 + 0.4 * rs.random()) * math.sin(2 * math.pi * (j + 0.3 * rs.random()) / n)) for j in range(n)])
    s0, t0 = rs.random() * 0.4, rs.random() * 0.4
    q = lambda p: uv_in("lump", s0 + 0.3 + (p[0] - at[0]) / r * 0.24, t0 + 0.3 + (p[2] - at[2]) / r * 0.24)  # noqa: E731
    return loft(name, rr, root, lambda i, j: uv_in("lump", s0 + 0.6 * j / n, t0 + 0.28 * i), cap0=q, cap1=q, smooth_=False)


new_root("SieveDross")
for k, (x, z, r) in enumerate(((-0.12, 0.05, 0.024), (0.03, -0.09, 0.03), (0.1, 0.08, 0.02), (-0.03, 0.12, 0.018), (0.14, -0.05, 0.017))):
    lump(f"Dross{k}", "SieveDross", (x, r * 0.62, z), r, 90 + k, 5)
new_root("HearthLump")
lump("Lump", "HearthLump", (0, 0, 0), 0.095, 7, 8)

# ---------------------------------------------------------------- the pail and what's in it
new_root("HearthPail")
N = 16
prof = [(0.108, 0.0), (0.112, 0.008), (0.146, 0.215), (0.152, 0.222), (0.146, 0.226), (0.14, 0.215), (0.112, 0.03)]
runs = [0.0, 0.03, 0.55, 0.58, 0.6, 0.63, 1.0]
o = loft("PailWall", [ring(y, r, N) for r, y in prof], "HearthPail", lambda i, j: uv_in("tin", j / N, runs[i]), cap0=lambda p: uv_in("tin", 0.5 + p[0] * 2, 0.5 + p[2] * 2),
         cap1=lambda p: uv_in("ash", 0.5 + p[0] * 3, 0.5 + p[2] * 3), hard=50)
# (its bail, down round its far side, an ear at either end)
arc = [(0.158 * math.cos(math.pi * k / 8), 0.196 - 0.024 * math.sin(math.pi * k / 8), 0.166 * math.sin(math.pi * k / 8)) for k in range(9)]
rr = []
for k, (x, y, z) in enumerate(arc):
    a, b = arc[max(0, k - 1)], arc[min(8, k + 1)]
    d = Vector((b[0] - a[0], b[1] - a[1], b[2] - a[2])).normalized()
    u = d.cross(Vector((0, 1, 0))).normalized()
    w = d.cross(u).normalized()
    rr.append([tuple(Vector((x, y, z)) + u * (0.0055 * cx) + w * (0.0055 * cy)) for cx, cy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
loft("PailBail", rr, "HearthPail", lambda i, j: uv_in("iron", i / 8, j / 4), cap0=lambda p: uv_in("iron", 0.1, 0.5), cap1=lambda p: uv_in("iron", 0.9, 0.5), smooth_=False)
for sd in (-1, 1):
    box(f"PailEar{sd}", sd * 0.153 - 0.008, sd * 0.153 + 0.008, 0.18, 0.212, -0.014, 0.014, "iron", "HearthPail", 300)
new_root("PailAsh")
r = ring(0.0, 0.1, 14)
mesh("Ash", r, [tuple(reversed(range(14)))], [[uv_in("ash", 0.5 + p[0] * 4.4, 0.5 + p[2] * 4.4) for p in r[::-1]]], "PailAsh", out=False)

# ---------------------------------------------------------------- the little tray and what's on it
new_root("HearthTray")
TW, TD = 0.4, 0.2
box("TrayFloor", -TW / 2, TW / 2, 0.0, 0.014, -TD / 2, TD / 2, "rack", "HearthTray", 700, skip=("y0",))
for sd in (-1, 1):
    box(f"TrayLong{sd}", -TW / 2, TW / 2, 0.014, 0.036, sd * (TD / 2 - 0.007) - 0.007, sd * (TD / 2 - 0.007) + 0.007, "rack", "HearthTray", 700, skip=("y0",))
    box(f"TrayEnd{sd}", sd * (TW / 2 - 0.007) - 0.007, sd * (TW / 2 - 0.007) + 0.007, 0.014, 0.036, -TD / 2 + 0.014, TD / 2 - 0.014, "rack", "HearthTray", 700, skip=("y0", "z0", "z1"))
new_root("HearthMallet")
rod("MalletHandle", (0, -0.07, 0), (0, 0.19, 0), 0.0125, 8, "handle", "HearthMallet", 420)
prof = [(-0.062, 0.03), (-0.054, 0.036), (0.054, 0.036), (0.062, 0.03)]
loft("MalletHead", [[(x, 0.205 + r * math.cos(2 * math.pi * k / 10), r * math.sin(2 * math.pi * k / 10)) for k in range(10)] for x, r in prof], "HearthMallet",
     lambda i, j: uv_in("mallet", (prof[i][0] + 0.062) / 0.3, j / 10), cap0=lambda p: uv_in("mallet", 0.6 + p[2] * 2, 0.5 + (p[1] - 0.205) * 6), cap1=lambda p: uv_in("mallet", 0.8 + p[2] * 2, 0.5 + (p[1] - 0.205) * 6), hard=60)
new_root("HearthCloth")
cw, cd = 0.065, 0.05
rr = [[(x * k, y, z * k) for x, z in ((-cw, -cd * 0.8), (-cw * 0.9, -cd), (cw * 0.92, -cd), (cw, -cd * 0.7), (cw, cd * 0.85), (cw * 0.85, cd), (-cw * 0.9, cd * 0.96), (-cw, cd * 0.8))]
      for y, k in ((0.0, 0.97), (0.007, 1.0), (0.018, 0.985), (0.026, 0.9))]
loft("Cloth", rr, "HearthCloth", lambda i, j: uv_in("black", j / 8, i / 3), cap0=lambda p: uv_in("black", 0.5 + p[0] * 6, 0.5 + p[2] * 7), cap1=lambda p: uv_in("black", 0.5 + p[0] * 6, 0.5 + p[2] * 7), hard=70)
new_root("HearthShears")
for sd in (-1, 1):
    # (a blade: long and thin, crossing the other's at its foot; a ring for the finger under it)
    v = [(sd * 0.012, 0.075, 0.0), (sd * -0.006, 0.075, 0.0), (sd * -0.004, 0.2, 0.0), (sd * 0.001, 0.206, 0.0)]
    v = [(x, y, z + sd * 0.0022 + dz) for dz in (-0.0022, 0.0022) for x, y, z in v]
    f = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    mesh(f"Shear{sd}", v, f, [[uv_in("steel", 0.5 + v[i][0] * 6, 0.3 + v[i][1] * 2) for i in q] for q in f], "HearthShears")
    inner = [(sd * -0.024 + 0.019 * math.cos(2 * math.pi * k / 10), 0.032 + 0.028 * math.sin(2 * math.pi * k / 10)) for k in range(10)]
    outer = [(sd * -0.024 + 0.027 * math.cos(2 * math.pi * k / 10), 0.032 + 0.037 * math.sin(2 * math.pi * k / 10)) for k in range(10)]
    vv = [(x, y, z) for z in (-0.005, 0.005) for x, y in outer + inner]
    ff = []
    for k in range(10):
        a, b = k, (k + 1) % 10
        ff += [(a, b, 10 + b, 10 + a), (20 + a, 30 + a, 30 + b, 20 + b), (a, 20 + a, 20 + b, b), (10 + a, 10 + b, 30 + b, 30 + a)]
    mesh(f"ShearRing{sd}", vv, ff, [[uv_in("iron", 0.5 + vv[i][0] * 6, vv[i][1] * 9) for i in q] for q in ff], "HearthShears")

# ---------------------------------------------------------------- the salt
SW, SH, SD = 0.33, 0.52, 0.16


def section(w, d):
    """round a sack at one height, from its front's right round by its back: 12 points"""
    return [(0.5 * w, 0.2 * d), (0.41 * w, 0.46 * d), (0.15 * w, 0.52 * d), (-0.15 * w, 0.52 * d), (-0.41 * w, 0.46 * d), (-0.5 * w, 0.2 * d),
            (-0.5 * w, -0.2 * d), (-0.41 * w, -0.46 * d), (-0.15 * w, -0.52 * d), (0.15 * w, -0.52 * d), (0.41 * w, -0.46 * d), (0.5 * w, -0.2 * d)]


def sack_shape(name, root, prof, open_=False):
    rings = [[(x, y, z) for x, z in section(w, d)] for y, w, d in prof]
    k = len(prof)
    verts = [p for r in rings for p in r]
    faces, uvs = [], []

    def at(p, j):
        side = "side" if j in (5, 11) else "front" if j < 5 else "back"
        if side == "side":
            return uv_in("side", 0.5 + p[2] / SD, p[1] / SH)
        return uv_in(side, 0.5 + (p[0] if side == "front" else -p[0]) / (SW * 1.02), p[1] / SH)

    # (sewn shut: its front and its back come together in a line at the top, and its corners at the line's two ends)
    top = (k - 1) * 12
    same = {} if open_ else {top + 11 - j: top + j for j in range(6)}
    for i in range(k - 1):
        for j in range(12):
            q = [i * 12 + j, i * 12 + (j + 1) % 12, (i + 1) * 12 + (j + 1) % 12, (i + 1) * 12 + j]
            q = [same.get(v, v) for v in q]
            q = tuple(v for a, v in enumerate(q) if v not in q[:a])
            faces.append(q)
            uvs.append([at(verts[v], j) for v in q])
    faces.append(tuple(range(12)))
    uvs.append([uv_in("side", 0.5 + verts[v][0], 0.5 + verts[v][2]) for v in range(12)])
    if open_:
        # (its lip turned in, and the salt just under it)
        b = len(verts)
        y, w, d = prof[-1]
        verts += [(x * 0.955, y - 0.004, z * 0.93) for x, z in section(w, d)] + [(x * 0.95, y - 0.05, z * 0.92) for x, z in section(w, d)]
        for a, c, s0, s1 in (((k - 1) * 12, b, 0.0, 0.2), (b, b + 12, 0.2, 1.0)):
            for j in range(12):
                faces.append((a + j, a + (j + 1) % 12, c + (j + 1) % 12, c + j))
                uvs.append([uv_in("mouth", j / 12, s0), uv_in("mouth", (j + 1) / 12, s0), uv_in("mouth", (j + 1) / 12, s1), uv_in("mouth", j / 12, s1)])
        faces.append(tuple(b + 12 + j for j in range(12)))
        uvs.append([uv_in("salt", 0.5 + verts[b + 12 + j][0] * 2, 0.5 + verts[b + 12 + j][2] * 2) for j in range(12)])
    o = mesh(name, verts, faces, uvs, root, True, hard=70)
    # (the points the seam's other side let go of)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(o.data)
    bm.free()
    return o


new_root("SaltSack")
sack_shape("Sack", "SaltSack", [(0.0, 0.285, 0.11), (0.045, SW * 0.99, SD * 0.98), (0.25, SW, SD), (0.415, SW * 0.98, SD * 0.76), (0.49, SW * 0.95, 0.034), (SH, SW * 0.95, 0.0)])
# (sewn along its top, a pull of the thread left hanging)
box("SackStitch", -SW * 0.47, SW * 0.47, 0.5, 0.507, -0.0125, 0.0125, "iron", "SaltSack", 300)
new_root("SaltSackOpen")
sack_shape("SackOpen", "SaltSackOpen", [(0.0, 0.285, 0.11), (0.045, SW * 0.99, SD * 0.98), (0.25, SW, SD), (0.405, SW * 0.97, SD * 0.9), (0.47, SW * 0.94, SD * 0.84)], True)
new_root("SaltSackFlat")
v = [(x * w, y, z * w) for y, w in ((0.0, 0.98), (0.016, 1.0), (0.032, 0.97)) for x, z in ((-0.18, -0.115), (0.18, -0.115), (0.18, 0.115), (-0.18, 0.115))]
f = [(0, 1, 2, 3), (11, 10, 9, 8)] + [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(2) for j in range(4)]
uv = [[uv_in("side", 0.2, 0.2 + 0.1 * i) for i in range(4)], [uv_in("folded", 0.5 + v[i][0] / 0.36, 0.5 - v[i][2] / 0.23) for i in f[1]]]
uv += [[uv_in("side", 0.1 + 0.8 * s, 0.3 + 0.05 * t) for s, t in ((0, 0), (1, 0), (1, 1), (0, 1))] for _ in range(8)]
mesh("SackFlat", v, f, uv, "SaltSackFlat")

# ---------------------------------------------------------------- the stand
new_root("HearthRack")
hw, hd = RACK_W / 2, RACK_D / 2
BOARD = SLOT_Z - 0.035
for sd in (-1, 1):
    box(f"Post{sd}", sd * (hw - 0.02) - 0.02, sd * (hw - 0.02) + 0.02, 0.0, RACK_H, BOARD - 0.055, BOARD - 0.015, "rack", "HearthRack", skip=("y0",))
# (the board the poles stand against, the teeth between them out of it; a rail lower down the same, plain)
box("Head", -hw + 0.04, hw - 0.04, RACK_H - 0.13, RACK_H - 0.02, BOARD - 0.045, BOARD, "rack", "HearthRack", skip=("x0", "x1"))
box("Rail", -hw + 0.04, hw - 0.04, 0.5, 0.56, BOARD - 0.04, BOARD - 0.02, "rack", "HearthRack", skip=("x0", "x1"))
for k, (x, w) in enumerate(((-0.11, 0.05), (0.04, 0.045), (0.155, 0.026))):
    box(f"Tooth{k}", x - w / 2, x + w / 2, RACK_H - 0.1, RACK_H - 0.05, BOARD, BOARD + 0.075, "rack", "HearthRack", skip=("z0",))
# (the deck: two bearers, its slats, the strip the poles' feet are kept by)
for x in (-hw + 0.07, hw - 0.07):
    box(f"Bearer{x:.1f}", x - 0.022, x + 0.022, 0.0, 0.05, -hd + 0.01, hd - 0.01, "rack", "HearthRack", skip=("y0", "y1"))
for k in range(7):
    z0 = -hd + k * 0.0992
    box(f"Slat{k}", -hw, hw, 0.05, 0.072, z0, z0 + 0.0848, "rack", "HearthRack")
box("Toe", -hw + 0.01, hw - 0.01, 0.072, 0.1, hd - 0.026, hd - 0.006, "rack", "HearthRack", skip=("y0",))

# (the sieve's peg on the table's side)
new_root("SieveHook")
box("HookPlate", -0.02, 0.02, -0.03, 0.03, 0.0, 0.008, "iron", "SieveHook", 300, skip=("z0",))
# (longer than the sieve's rim is deep, turned up at its end past it)
rod("HookPeg", (0, 0, 0.006), (0, 0.004, 0.122), 0.008, 6, "iron", "SieveHook", 300)
box("HookTip", -0.008, 0.008, 0.0, 0.03, 0.115, 0.129, "iron", "SieveHook", 300)

tris = {}
for o in PARTS:
    o.data.calc_loop_triangles()
    tris[o.parent.name] = tris.get(o.parent.name, 0) + len(o.data.loop_triangles)
print("HEARTHTOOLS", tris, sum(tris.values()))

root = bpy.data.objects.new("HearthTools", None)
bpy.context.collection.objects.link(root)
for r in ROOTS.values():
    r.parent = root
if PREVIEW:
    # (set out for a look: the stand with its four poles, the rest before it)
    def show(name, x, y, z, rx=0.0, ry=0.0, rz=0.0):
        o = ROOTS[name]
        o.matrix_world = Matrix.Translation(P(x, y, z)) @ Matrix.Rotation(ry, 4, "Z") @ Matrix.Rotation(rx, 4, "X") @ Matrix.Rotation(-rz, 4, "Y")
    keep = {k: v.matrix_world.copy() for k, v in ROOTS.items()}
    extra = []
    for k, h in enumerate(("HearthShovel", "HearthBlock", "HearthRake", "HearthWiper")):
        x = SLOTS[k]
        long = 1.8 if k == 0 else POLE_LONG
        if k:
            c = bpy.data.objects.new(f"PolePrev{k}", PARTS[0].data)
            bpy.context.collection.objects.link(c)
            extra.append(c)
        else:
            c = ROOTS["HearthPole"]
        c.matrix_world = Matrix.Translation(P(x, long + 0.075, SLOT_Z)) @ Matrix.Rotation(math.pi, 4, "X") @ Matrix.Scale(long / POLE_LONG, 4, Vector((0, 0, 1)))
        show(h, x, long + 0.075, SLOT_Z, math.pi, math.pi / 2, 0)
    show("SaltSack", 0.0, 0.072 + 0.08, 0.18, -math.pi / 2, 0, 0)
    show("SieveHook", 0.75, 1.1, 0)
    show("SaltSackOpen", 0.95, 0, 0.35, 0, -0.5)
    show("SaltSackFlat", 0.9, 0, 0.75, 0, 0.3)
    show("HearthSieve", 0.75, 0.84, 0.03, math.pi / 2, 0, 0)
    show("SieveSalt", 1.7, 0.02, 0.2)
    show("SieveDross", 1.7, 0.1, 0.2)
    show("HearthPail", 1.4, 0, 0.75)
    show("PailAsh", 1.4, 0.12, 0.75)
    show("HearthTray", 0.45, 0, 0.75)
    show("HearthMallet", 0.35, 0.052, 0.72, 0, 0, math.pi / 2)
    show("HearthCloth", 0.39, 0.016, 0.79)
    show("HearthShears", 0.61, 0.02, 0.78, math.pi / 2, math.pi / 2)
    show("HearthLump", 1.05, 0.06, 1.05)
    bpy.context.view_layer.update()
    bpy.ops.object.light_add(type="AREA", location=P(1.6, 3.0, 3.0))
    bpy.context.object.data.energy = 220
    bpy.context.object.data.size = 3
    bpy.context.object.rotation_euler = (P(0.4, 0.6, 0) - bpy.context.object.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add(location=P(1.9, 1.9, 4.3))
    cam = bpy.context.object
    cam.data.lens = 42
    cam.rotation_euler = (P(0.6, 0.95, 0.1) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    w = bpy.data.worlds.new("W")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.5, 0.52, 1)
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            bpy.context.scene.render.engine = engine
            break
        except TypeError:
            continue
    bpy.context.scene.view_settings.view_transform = "Standard"
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = 1280, 1000
    bpy.context.scene.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
    # (and the four heads as they lie at work, near to)
    for k, h in enumerate(("HearthShovel", "HearthBlock", "HearthRake", "HearthWiper")):
        show(h, 5.0 + k * 0.6, 0.35, 0.0, 1.1 if k == 0 else 0.0, 0.3, 0.0)
    show("HearthSieve", 5.2, 0.05, 0.75)
    show("SieveSalt", 5.2, 0.05, 0.75)
    show("HearthShears", 6.0, 0.02, 0.6, math.pi / 2, 0.4)
    show("HearthMallet", 6.3, 0.05, 0.7, 0.0, 0.0, math.pi / 2)
    show("HearthCloth", 6.7, 0.0, 0.6)
    show("HearthLump", 6.95, 0.07, 0.6)
    cam.location = P(6.0, 1.5, 2.9)
    cam.rotation_euler = (P(5.95, 0.1, 0.2) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()
    bpy.ops.object.light_add(type="AREA", location=P(6.5, 3.0, 3.0))
    bpy.context.object.data.energy = 160
    bpy.context.object.data.size = 3
    bpy.context.object.rotation_euler = (P(6, 0, 0) - bpy.context.object.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.render.filepath = PREVIEW.replace(".png", "2.png")
    bpy.ops.render.render(write_still=True)
    for c in extra:
        bpy.data.objects.remove(c)
    for k, m in keep.items():
        ROOTS[k].matrix_world = m
    bpy.context.view_layer.update()
export_dish(root, PARTS + list(ROOTS.values()), os.path.join(PROJECT, "public", "models", "hearthTools.glb"), os.path.join(PROJECT, "blender", "hearthtools.blend"))
