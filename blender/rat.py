"""The rat (rat.glb, node "Rat"; item 1997, the owner's 「老鼠模型太過簡陋(要注意面數)」, his shot the one before it: a ball, a cone, two grey discs
and four pink boxes): a brown rat of the drains, as such a lane has. A pear of a body, its back up in a hump over its haunches and down to a blunt
wedge of a head; thin round ears, cupped; black eyes set high; whiskers; short forelegs with their fingers, long hind feet flat on the floor; a
tail as long as its body, scaly in rings, thick at its root and drawn out to a hair.

Some 340 triangles and one 256 picture, one material: its coat is painted (dark guard hairs down its back, greyer flanks, a pale belly, the hairs
lying back from its nose and down over its thighs; the pads its whiskers grow from, its mouth, its thigh's edge), its skin pink-grey. Its body's one
half on the picture, the other the same mirrored, so there's no seam anywhere on it.

It's bent by the game (guestbar/pests.tsx's ratPack: every rat about written into one mesh, one draw for them all): its spine by the rings its
body's made of (SPINE below, the game reads them off the points), its legs each a node with its origin where it joins the body, its tail by its rings.
The game's units and frame: its nose toward +z, its feet on y 0, 18 cm its body and head (as the one before it), its tail 16.

Run:
    blender -b --factory-startup --python blender/rat.py -- <project path> [folder for looks]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, image, smooth  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOOK = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
SIZE = 256

# ---- its body: each ring's place along it (z), its back's height, its belly's, half its width; from its nose to its tail's root
SPINE = [
    (0.1095, 0.0285, 0.0205, 0.0040),   # nose
    (0.1035, 0.0330, 0.0165, 0.0088),   # lips
    (0.0900, 0.0392, 0.0130, 0.0136),   # whisker pads
    (0.0735, 0.0480, 0.0115, 0.0172),   # eyes
    (0.0540, 0.0545, 0.0110, 0.0216),   # ears
    (0.0350, 0.0550, 0.0095, 0.0212),   # neck
    (0.0130, 0.0635, 0.0070, 0.0280),   # shoulders
    (-0.0130, 0.0735, 0.0060, 0.0325),  # ribs
    (-0.0360, 0.0775, 0.0060, 0.0375),  # hump, the thighs' fore edge
    (-0.0570, 0.0700, 0.0080, 0.0365),  # haunches
    (-0.0715, 0.0530, 0.0130, 0.0255),  # rump
    (-0.0800, 0.0365, 0.0215, 0.0095),  # tail's root
]
# (round each: where its five points of a half are, from its back to its belly: how far out of its width, how far down of its height)
RING = [(0.0, 0.0), (0.70, 0.16), (1.0, 0.55), (0.72, 0.90), (0.0, 1.0)]
AROUND = [0.0, 0.25, 0.52, 0.80, 1.0]     # (where they are on the picture, back to belly)
# (along the picture: by how far it is along its flank)
run = [0.0]
for (z0, t0, b0, w0), (z1, t1, b1, w1) in zip(SPINE, SPINE[1:]):
    run.append(run[-1] + math.hypot(z1 - z0, w1 - w0, (t1 - t0) * 0.6))
ALONG = [r / run[-1] for r in run]
Z_OF = lambda u: np.interp(u, ALONG, [s[0] for s in SPINE])
U_OF = lambda z: float(np.interp(-z, [-s[0] for s in SPINE], ALONG))

# ---- the picture's pieces: left, top, how wide, how high (texels)
BODY, TAIL = (2, 2, 252, 124), (2, 130, 172, 20)
EAR_IN, EAR_OUT, EYE = (2, 156, 42, 42), (48, 156, 42, 42), (94, 156, 26, 26)
FOOT, ARM, HAIR = (124, 156, 60, 38), (190, 156, 44, 38), (240, 156, 10, 10)


def uv(piece, u, v):
    """a place on a piece (0..1 along, 0..1 down) as the mesh's uv"""
    x, y, w, h = piece
    return ((x + 0.5 + u * (w - 1)) / SIZE, 1 - (y + 0.5 + v * (h - 1)) / SIZE)


# =====================================================================
# Its coat and skin
# =====================================================================
rnd = np.random.default_rng(1997)
pic = np.ones((SIZE, SIZE, 3), np.float32) * np.array([0.42, 0.36, 0.30], np.float32)
hexc = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
mix = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]


def cells(piece):
    x, y, w, h = piece
    v, u = np.mgrid[0:h, 0:w].astype(np.float32)
    return u / (w - 1), v / (h - 1)


def put(piece, rgb):
    x, y, w, h = piece
    e = 2   # (its edges out past it, so nothing of the next piece comes in at a distance)
    pad = np.pad(rgb, ((e, e), (e, e), (0, 0)), mode="edge")
    y0, x0 = max(0, y - e), max(0, x - e)
    pic[y0:min(SIZE, y + h + e), x0:min(SIZE, x + w + e)] = pad[y0 - (y - e):, x0 - (x - e):][:min(SIZE, y + h + e) - y0, :min(SIZE, x + w + e) - x0]


def hairs(w, h, n, length, slope, amp, face=0.0):
    """`n` hairs lying back along a piece, each a short soft stroke lighter or darker than the coat; `slope` how much each comes down as it goes back,
    `face` how much of the piece's fore end has them short"""
    out = np.zeros((h + 2, w + 2), np.float32)
    x, y = rnd.random(n) * w, rnd.random(n) * h
    L = length * (0.6 + 0.8 * rnd.random(n)) * np.where(x < face * w, 0.4 + 0.6 * x / max(1, face * w), 1)
    s = slope * (0.6 + 0.8 * rnd.random(n)) * np.sin(np.clip(y / h, 0, 1) * math.pi) + rnd.normal(0, 0.05, n)
    a = amp * rnd.normal(0, 1, n)
    for k in range(int(length * 1.5)):
        on = k < L
        px, py = x[on] + k, y[on] + s[on] * k
        good = (px >= 0) & (px < w - 1) & (py >= 0) & (py < h - 1)
        px, py, q = px[good], py[good], (a[on] * np.sin(math.pi * (k + 0.5) / L[on]))[good]
        ix, iy = px.astype(int), py.astype(int)
        fx, fy = px - ix, py - iy
        for dx, dy, wt in ((0, 0, (1 - fx) * (1 - fy)), (1, 0, fx * (1 - fy)), (0, 1, (1 - fx) * fy), (1, 1, fx * fy)):
            np.add.at(out, (iy + dy, ix + dx), q * wt)
    return out[:h, :w]


def blob(x, y, cx, cy, rx, ry):
    return np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))


# (the body: dark along its back, brown-grey down its flanks, pale under; the hairs over it)
u, v = cells(BODY)
z = Z_OF(u)
back, flank, low, belly = hexc("#54483b"), hexc("#82715f"), hexc("#a3927e"), hexc("#c8bcaa")
c = mix(np.broadcast_to(back, u.shape + (3,)), flank, smooth(0.04, 0.40, v))
c = mix(c, low, smooth(0.42, 0.70, v))
c = mix(c, belly, smooth(0.68, 0.86, v + 0.03 * np.sin(u * 43) + 0.02 * np.sin(u * 91 + 1)))
# (its head: greyer, its muzzle paler, a dark bridge down to its nose)
head = smooth(0.045, 0.075, z)
c = mix(c, hexc("#8c7c6b"), head * smooth(0.10, 0.45, v) * 0.6)
c = mix(c, hexc("#b0a18f"), smooth(0.080, 0.102, z) * smooth(0.18, 0.5, v) * 0.75)
c = mix(c, hexc("#5a4d40"), head * (1 - smooth(0.05, 0.30, v)) * 0.55)
f = hairs(BODY[2], BODY[3], 9000, 13, 0.34, 0.045, face=0.42)
g = hairs(BODY[2], BODY[3], 1300, 17, 0.30, 0.085, face=0.42) * (1 - smooth(0.5, 0.8, v))
c = c * (1 + np.clip(f, -0.3, 0.34) + np.clip(np.minimum(g, 0.3 * np.abs(g)), -0.42, 0.2))[..., None]
# (its thigh: its fore and upper edge a soft shadow, its own round a little lighter; the same, fainter, at its shoulder)
for cz, cv, rz, rv, k in ((-0.049, 0.66, 0.024, 0.33, 1.0), (0.012, 0.72, 0.014, 0.24, 0.55)):
    d = np.sqrt(((z - cz) / rz) ** 2 + ((v - cv) / rv) ** 2)
    ahead = smooth(-1.0, 0.1, (z - cz) / rz)
    c = c * (1 - k * 0.34 * np.exp(-((d - 1.04) / 0.13) ** 2) * ahead)[..., None]
    c = c * (1 + k * 0.17 * np.exp(-(d / 0.72) ** 2))[..., None]
# (under it: less light the lower; behind its jaw, a shade)
c = c * (1 - 0.30 * smooth(0.80, 1.0, v))[..., None]
c = c * (1 - 0.22 * blob(z, v, 0.036, 0.74, 0.008, 0.22))[..., None]
# (round its eye bare grey skin, a paler hair over it)
ez, ev = 0.0755, 0.315
c = mix(c, hexc("#2b2320"), blob(z, v, ez, ev, 0.0062, 0.085) * 0.9)
c = c * (1 + 0.22 * blob(z, v, ez - 0.002, ev - 0.13, 0.008, 0.035))[..., None]
# (where its whiskers grow: rows of dark specks on a pale pad; its mouth; its nose)
for row, vv in enumerate((0.44, 0.52, 0.60)):
    for i in range(4):
        c = c * (1 - 0.5 * blob(z, v, 0.0985 - 0.0032 * i - 0.0008 * row, vv, 0.0008, 0.016))[..., None]
c = c * (1 - 0.62 * np.exp(-((v - (0.70 + 0.05 * smooth(0.104, 0.088, z))) / 0.020) ** 2) * smooth(0.083, 0.089, z))[..., None]
pink = hexc("#c08f86")
c = mix(c, pink, smooth(0.1035, 0.1062, z))
c = c * (1 - 0.65 * blob(z, v, 0.1072, 0.44, 0.0011, 0.10))[..., None]
c = c * (1 + 0.18 * blob(z, v, 0.1078, 0.16, 0.002, 0.14))[..., None]
# (its rump into its tail: the skin through the hair)
c = mix(c, hexc("#7a6258"), smooth(-0.0745, -0.0795, z) * 0.7)
put(BODY, c)
# (its tail: grey-brown above, pink-grey under, a ring every couple of millimetres, a few bristles)
u, v = cells(TAIL)
c = mix(np.broadcast_to(hexc("#7d655b"), u.shape + (3,)), hexc("#bb958a"), smooth(0.25, 0.85, v))
c = c * (1 - 0.22 * (0.5 + 0.5 * np.cos(u * 2 * math.pi * 46)) * (1 - 0.6 * u))[..., None]
c = c * (1 + 0.05 * rnd.normal(0, 1, u.shape))[..., None] * (1 - 0.16 * np.exp(-u / 0.05))[..., None]
put(TAIL, c)
# (its ears: pink inside, darker down in the cup, veins; outside its thin grey hair, the rim the skin)
u, v = cells(EAR_IN)
r = np.hypot(u - 0.5, v - 0.5) * 2
c = mix(np.broadcast_to(hexc("#7d5148"), u.shape + (3,)), hexc("#c5968b"), smooth(0.05, 0.85, r + 0.25 * (0.5 - v)))
a = np.arctan2(u - 0.5, 1.02 - v)
c = c * (1 - 0.10 * np.exp(-((np.abs(np.sin(a * 5.0))) / 0.16) ** 2) * smooth(0.2, 0.5, r))[..., None]
c = c * (1 - 0.5 * smooth(0.72, 1.0, v))[..., None]
put(EAR_IN, c)
u, v = cells(EAR_OUT)
r = np.hypot(u - 0.5, v - 0.5) * 2
c = mix(np.broadcast_to(hexc("#6a5a4e"), u.shape + (3,)), hexc("#a47b70"), smooth(0.55, 0.98, r))
c = c * (1 + np.clip(hairs(EAR_OUT[2], EAR_OUT[3], 300, 6, 0.1, 0.06), -0.2, 0.2))[..., None]
put(EAR_OUT, c)
# (its eye: black, brown low in it, the light a small sharp window of it)
u, v = cells(EYE)
r = np.hypot(u - 0.5, v - 0.5) * 2
c = mix(np.broadcast_to(hexc("#0b0908"), u.shape + (3,)), hexc("#2c1b14"), blob(u, v, 0.5, 0.78, 0.35, 0.22) * 0.8)
c = mix(c, hexc("#f4f1ea"), smooth(0.17, 0.10, np.hypot(u - 0.36, v - 0.33)))
c = mix(c, hexc("#8f8a86"), smooth(0.10, 0.04, np.hypot(u - 0.62, v - 0.62)) * 0.5)
put(EYE, c)
# (its feet: pink skin, darker creases across, paler toes, nails at their ends; its forearms: its coat down to the wrist)
u, v = cells(FOOT)
c = mix(np.broadcast_to(hexc("#a57c72"), u.shape + (3,)), hexc("#cda297"), smooth(0.35, 0.9, u))
c = c * (1 - 0.10 * np.exp(-((((u * 9) % 1) - 0.5) / 0.14) ** 2) * (u < 0.62))[..., None]
c = mix(c, hexc("#5a463f"), smooth(0.95, 0.99, u))
c = mix(c, hexc("#7b6a5b"), (1 - smooth(0.02, 0.22, u)) * 0.7)
put(FOOT, c)
u, v = cells(ARM)
c = mix(np.broadcast_to(hexc("#6d5e4f"), u.shape + (3,)), hexc("#94836f"), smooth(0.2, 0.9, v))
c = c * (1 + np.clip(hairs(ARM[2], ARM[3], 420, 9, 0.0, 0.06), -0.25, 0.25))[..., None]
c = mix(c, hexc("#b48a7f"), smooth(0.80, 0.97, u))
put(ARM, c)
u, v = cells(HAIR)
put(HAIR, np.broadcast_to(hexc("#b4aa9d"), u.shape + (3,)).copy())

mat = bpy.data.materials.new("Rat")
mat.use_nodes = True
mat.use_backface_culling = False   # (its toes and whiskers are flat: seen from either side)
tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
tex.image = image("rat", np.clip(pic, 0, 1)[::-1].copy())
bsdf = mat.node_tree.nodes["Principled BSDF"]
mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.8

# =====================================================================
# Its shape (points in the game's frame: x across, y up, z on toward its nose)
# =====================================================================
made, tris = [], {}


class Part:
    def __init__(self, name, root=(0, 0, 0)):
        self.name, self.root, self.p, self.t, self.f, self.out = name, root, [], [], [], []

    def pt(self, p, t):
        self.p.append(tuple(p))
        self.t.append(t)
        return len(self.p) - 1

    def face(self, idx, out):
        """a face, turned to face `out`"""
        self.f.append(tuple(idx))
        self.out.append(out)

    def done(self):
        me = bpy.data.meshes.new(self.name)
        bm = bmesh.new()
        to = lambda q: Vector((q[0], -q[2], q[1]))
        r = to(self.root)
        vs = [bm.verts.new(to(q) - r) for q in self.p]
        lay = bm.loops.layers.uv.new("UVMap")
        for idx, out in zip(self.f, self.out):
            bf = bm.faces.new([vs[i] for i in idx])
            bf.normal_update()
            if bf.normal.dot(to(out)) < 0:
                bf.normal_flip()
            bf.smooth = True
            for lp in bf.loops:
                lp[lay].uv = self.t[vs.index(lp.vert)]
        tris[self.name] = sum(len(f) - 2 for f in self.f)
        bm.normal_update()
        bm.to_mesh(me)
        bm.free()
        me.materials.append(mat)
        o = bpy.data.objects.new(self.name, me)
        o.location = r
        sc.collection.objects.link(o)
        made.append(o)


body = Part("RatBody")
rings = []
for i, (zz, top, bot, w) in enumerate(SPINE):
    ring = []
    for k, (rx, ry) in enumerate(RING):
        ring.append(body.pt((-w * rx, top + (bot - top) * ry, zz), uv(BODY, ALONG[i], AROUND[k])))
    for k in (3, 2, 1):
        ring.append(body.pt((w * RING[k][0], top + (bot - top) * RING[k][1], zz), uv(BODY, ALONG[i], AROUND[k])))
    rings.append(ring)
MID = lambda i: (SPINE[i][1] + SPINE[i][2]) / 2
for i in range(len(SPINE) - 1):
    for k in range(8):
        a, b = rings[i][k], rings[i][(k + 1) % 8]
        c1, d1 = rings[i + 1][(k + 1) % 8], rings[i + 1][k]
        px, py = (body.p[a][0] + body.p[b][0]) / 2, (body.p[a][1] + body.p[b][1]) / 2 - MID(i)
        body.face((a, b, c1, d1), (px, py, 0.0))
n = rings[0]
for q in ((n[0], n[1], n[7]), (n[1], n[2], n[6], n[7]), (n[2], n[3], n[5], n[6]), (n[3], n[4], n[5])):
    body.face(q, (0, 0, 1))
body.done()

# (its ears, its eyes, its whiskers: on its head)
hd = Part("RatHead")
GRID = [(-1, 1), (0, 1), (1, 1), (-1, 0), (0, 0), (1, 0), (-1, -1), (0, -1), (1, -1)]
CELLS = [(0, 1, 4, 3), (1, 2, 5, 4), (3, 4, 7, 6), (4, 5, 8, 7)]
disc = lambda q: q if 0 in q else (q[0] * 0.7071, q[1] * 0.7071)


def dome(at, right, up, out, r, h, piece, cup, squash=1.0):
    """a round of eight points about `at` and its middle `h` out (`cup`: in): two by two, each cut from its middle to its corner"""
    ids = []
    for q in GRID:
        x, y = disc(q)
        p = Vector(at) + right * (x * r * squash) + up * (y * r)
        if q == (0, 0):
            p = p + out * (-h if cup else h)
        ids.append(hd.pt(p, uv(piece, 0.5 + 0.48 * x, 0.5 - 0.48 * y)))
    for a, b, c1, d1 in CELLS:
        cell = [ids[a], ids[b], ids[c1], ids[d1]]
        mid = ids[4]
        k = cell.index(mid)
        far = cell[(k + 2) % 4]
        hd.face((mid, cell[(k + 1) % 4], far), out if not cup else out)
        hd.face((mid, far, cell[(k + 3) % 4]), out)


for s in (-1, 1):
    out = Vector((s * 0.66, 0.10, 0.75)).normalized()
    up = Vector((s * 0.42, 0.88, -0.20))
    up = (up - out * up.dot(out)).normalized()
    right = up.cross(out)
    at = Vector((s * 0.0190, 0.0560, 0.0500))
    dome(at, right, up, out, 0.0122, 0.0050, EAR_IN, True)
    dome(at - out * 0.0011, right, up, -out, 0.0119, 0.0056, EAR_OUT, False)
    out = Vector((s * 0.80, 0.50, 0.33)).normalized()
    up = Vector((0, 1, 0))
    up = (up - out * up.dot(out)).normalized()
    # (its light on the same side of both its eyes: the picture turned over for the one)
    right = up.cross(out)
    dome(Vector((s * 0.0138, 0.0398, 0.0755)), right, up, out, 0.0042, 0.0027, EYE, False, squash=1.08)
    for y0, y1, back in ((0.0285, 0.0375, 0.012), (0.0258, 0.0250, 0.006), (0.0232, 0.0140, 0.014)):
        a = (s * 0.0108, y0 + 0.0004, 0.0965)
        b = (s * 0.0114, y0 - 0.0004, 0.0940)
        t = (s * 0.0385, y1, 0.0965 - back)
        i = [hd.pt(q, uv(HAIR, 0.5, 0.5)) for q in (a, b, t)]
        hd.face(i, (0, 1, 0.4))
hd.done()


def limb(part, a, b, ra, rb, piece, ua, ub):
    """a four-sided length of leg from `a` to `b`, so wide and so deep at each"""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    side = Vector((1, 0, 0))
    fore = side.cross(d).normalized()
    side = d.cross(fore).normalized()
    ring = []
    for c0, (rx, rz), uu in ((a, ra, ua), (b, rb, ub)):
        ring.append([part.pt(c0 + side * (x * rx) + fore * (q * rz), uv(piece, uu, vv)) for x, q, vv in ((-1, 0, 0.5), (0, 1, 0.1), (1, 0, 0.5), (0, -1, 0.95))])
    for k in range(4):
        i, j = ring[0][k], ring[0][(k + 1) % 4]
        i2, j2 = ring[1][k], ring[1][(k + 1) % 4]
        mid = (Vector(part.p[i]) + Vector(part.p[j])) / 2 - a
        part.face((i, j, j2, i2), mid - d * mid.dot(d))
    return ring[1]


def paw(part, heel, ball, w0, w1, h0, h1, toe, spread, side):
    """a foot flat on the floor: a wedge from its heel to its ball (its top and its two sides), four toes on from it, each a point"""
    (hx, hz), (bx, bz) = heel, ball
    ids = []
    for (x, zz, w, h, uu) in ((hx, hz, w0, h0, 0.05), (bx, bz, w1, h1, 0.60)):
        ids += [part.pt((x - w * 1.12, 0.0004, zz), uv(FOOT, uu, 0.0)), part.pt((x - w * 0.62, h, zz), uv(FOOT, uu, 0.22)),
                part.pt((x + w * 0.62, h, zz), uv(FOOT, uu, 0.78)), part.pt((x + w * 1.12, 0.0004, zz), uv(FOOT, uu, 1.0))]
    part.face((ids[0], ids[1], ids[5], ids[4]), (-1, 0.6, 0))
    part.face((ids[1], ids[2], ids[6], ids[5]), (0, 1, 0))
    part.face((ids[2], ids[3], ids[7], ids[6]), (1, 0.6, 0))
    for k in range(4):
        t = (k - 1.5) / 1.5                     # (-1 .. 1 across)
        w = w1 * 0.30
        x = bx + t * w1 * 0.80
        L = toe * (1 - 0.18 * abs(t) ** 2)
        a = part.pt((x - w, h1 * 0.55, bz - 0.0006), uv(FOOT, 0.60, 0.5 + t * 0.35 - 0.1))
        b = part.pt((x + w, h1 * 0.55, bz - 0.0006), uv(FOOT, 0.60, 0.5 + t * 0.35 + 0.1))
        e = part.pt((x + t * spread, 0.0006, bz + L), uv(FOOT, 0.99, 0.5 + t * 0.35))
        m = part.pt((x + t * spread * 0.45, h1 * 0.95, bz + L * 0.42), uv(FOOT, 0.80, 0.5 + t * 0.35))
        part.face((a, m, e), (-1, 1, 0.2))
        part.face((b, e, m), (1, 1, 0.2))
    return ids


# (its forelegs: short, from under its shoulders; its hind ones: the shin out from under its thigh back to its heel, the long foot on)
for s, sd in ((-1, "R"), (1, "L")):
    leg = Part("RatLegF" + sd, (s * 0.0185, 0.0250, 0.0160))
    limb(leg, (s * 0.0185, 0.0260, 0.0140), (s * 0.0200, 0.0055, 0.0255), (0.0090, 0.0110), (0.0038, 0.0042), ARM, 0.05, 0.98)
    paw(leg, (s * 0.0200, 0.0225), (s * 0.0206, 0.0310), 0.0036, 0.0048, 0.0062, 0.0034, 0.0092, 0.0030, s)
    leg.done()
    leg = Part("RatLegB" + sd, (s * 0.0290, 0.0260, -0.0420))
    limb(leg, (s * 0.0245, 0.0330, -0.0400), (s * 0.0312, 0.0058, -0.0590), (0.0135, 0.0200), (0.0046, 0.0060), ARM, 0.05, 0.98)
    paw(leg, (s * 0.0315, -0.0640), (s * 0.0345, -0.0330), 0.0036, 0.0056, 0.0070, 0.0036, 0.0130, 0.0036, s)
    leg.done()

# (its tail: straight back, down to the floor in its first quarter; four-sided, its rings closer toward its root)
tail = Part("RatTail", (0, 0.0290, -0.0780))
TL, T = 0.160, [0.0, 0.13, 0.30, 0.50, 0.74, 1.0]
rad = lambda t: 0.0068 * (1 - t) ** 0.8 + 0.0008
hgt = lambda t: rad(t) + 0.0003 + (0.0290 - rad(0)) * max(0.0, 1 - t / 0.42) ** 1.7
prev = None
for t in T:
    r, y, zz = rad(t), hgt(t), -0.0780 - t * TL
    if t == 1.0:
        tip = tail.pt((0, y, zz), uv(TAIL, 1.0, 0.5))
        for k in range(4):
            a, b = prev[k], prev[(k + 1) % 4]
            tail.face((a, b, tip), Vector(tail.p[a]) + Vector(tail.p[b]) - 2 * mid)
        break
    mid = Vector((0, y, zz))
    ring = [tail.pt((0, y + r, zz), uv(TAIL, t, 0.0)), tail.pt((-r, y, zz), uv(TAIL, t, 0.5)), tail.pt((0, y - r, zz), uv(TAIL, t, 1.0)), tail.pt((r, y, zz), uv(TAIL, t, 0.5))]
    if prev:
        for k in range(4):
            a, b = ring[k], ring[(k + 1) % 4]
            tail.face((prev[k], prev[(k + 1) % 4], b, a), Vector(tail.p[a]) + Vector(tail.p[b]) - 2 * mid)
    prev = ring
tail.done()
print("RAT_TRIS", sum(tris.values()), tris, "points", sum(len(o.data.vertices) for o in made))

# ---- looks
if LOOK:
    os.makedirs(LOOK, exist_ok=True)
    cam = bpy.data.objects.new("look", bpy.data.cameras.new("look"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.clip_start, cam.data.clip_end = 0.001, 10
    sc.render.engine = "BLENDER_WORKBENCH"
    sh = sc.display.shading
    sh.light, sh.color_type, sh.show_cavity, sh.show_shadows = "STUDIO", "TEXTURE", False, True
    sc.view_settings.view_transform = "Standard"
    sc.display.render_aa = "16"
    sc.world = bpy.data.worlds.new("w")
    sh.background_type, sh.background_color = "VIEWPORT", (0.36, 0.30, 0.24)
    W, H = 450, 330
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sheet = np.zeros((H * 2, W * 3, 4), np.float32)
    for n, (d, look, size) in enumerate((((0.9, 0.55, 0.9), (0, 0.03, -0.02), 0.30), ((1, 0.12, 0.0), (0, 0.035, -0.03), 0.30), ((0.35, 0.25, 1), (0, 0.035, 0.03), 0.15),
                                         ((-0.8, 0.7, -0.9), (0, 0.03, -0.03), 0.30), ((0.9, 0.35, 0.75), (0, 0.035, 0.07), 0.10), ((0, 1, 0.02), (0, 0.03, -0.04), 0.30))):
        c = Vector((look[0], -look[2], look[1]))
        cam.location = c + Vector((d[0], -d[2], d[1])).normalized() * 0.8
        cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = 36 * 0.8 / size
        sc.render.filepath = os.path.join(LOOK, "one.png")
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(sc.render.filepath, check_existing=False)
        a = np.empty(W * H * 4, np.float32)
        im.pixels.foreach_get(a)
        r0 = (1 - n // 3) * H
        sheet[r0:r0 + H, (n % 3) * W:(n % 3 + 1) * W] = a.reshape(H, W, 4)
        bpy.data.images.remove(im)
    for name, px in (("sheet", sheet), ("coat", np.dstack([np.clip(pic, 0, 1), np.ones((SIZE, SIZE), np.float32)])[::-1])):
        im = bpy.data.images.new(name, px.shape[1], px.shape[0])
        im.pixels.foreach_set(px.astype(np.float32).ravel())
        im.filepath_raw = os.path.join(LOOK, "rat-" + name + ".png")
        im.file_format = "PNG"
        im.save()
    bpy.data.objects.remove(cam)

root = bpy.data.objects.new("Rat", None)
sc.collection.objects.link(root)
for o in made:
    o.parent = root
export_dish(root, made + [root], os.path.join(PROJECT, "public", "models", "rat.glb"), os.path.join(PROJECT, "blender", "rat.blend"), None, ladder=False)
print("RAT_DONE")
