"""The key of the cupboard under the beckoning cats, its lock, and the parcel a customer's present comes in: treasureKey.glb (item 1979, the owner's
「招財貓拉門需用鑰匙開，然後hover鑰匙，要標示哪把key屬於哪把」, 「有客人、好友贈與的一些小道具」).

- CatKey: a brass key, its bow a cat's face cut out of a plate (two ears, its ring hole in its forehead), a red cord round its neck for a collar, its shaft
  and its bit with a ward cut in it. Its origin is where the shaft leaves the collar, the shaft along +x, its bit toward -y, the face to its +z (the game's
  axes): it goes into the lock that far. The till's ring has it hung by its hole with the others (shops/grill/till/TillKeys).
- CatKeyBell: the collar's bell and its two short ends, hanging along -y from the cord at its origin (on its own, so it hangs down however the key's turned).
- CatLock: the same cat's face, bigger, a brass plate on the front door's inner post, its mouth the lock: its origin its back's middle, +x into the door.
  CatLockPlug: the plug in its mouth, the keyhole's eye in its middle, its origin there on the plate's back: turned about x, as the key in it is.
- GiftParcel: a small box done up in a cloth (風呂敷包み), its four corners tied on top, two of them up as a rabbit's ears. Its points' places in the picture
  (uv) are where each lies on the cloth spread flat: the game opens it by letting every point down to its own (guestbar/parcelHeld). Four cloths, a quarter
  of the picture each (the first's is what's in the file).
- GiftParcelOpen: the same with its knot undone, to fall open from: nothing left from one side of the cloth over to the other, and a row of points where it turns down
  over the edges of the rail it's opened on.

Pictures: scripts/treasure-art.mjs decals catkey furoshiki → shots/treasure-art/*.png.
Run: blender -b -t 4 --factory-startup --python blender/treasurekey.py -- <project path> [folder for looks] [the .glb made, elsewhere]
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, ladder_fill  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOOK = argv[1] if len(argv) > 1 and argv[1] else None
OUT = argv[2] if len(argv) > 2 else os.path.join(PROJECT, "public", "models", "treasureKey.glb")
ART = os.path.join(PROJECT, "shots", "treasure-art")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
MM = 0.001

# (the game's x, y, z as blender's: y up there, z up here)
def G(x, y, z):
    return Vector((x, -z, y))


def material(name, file):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree
    b = next(x for x in n.nodes if x.type == "BSDF_PRINCIPLED")
    t = n.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(os.path.join(ART, file + ".png"))
    n.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.45
    return m


BRASS, CLOTH = material("CatKeyBrass", "catkey"), material("Furoshiki", "furoshiki")


class Piece:
    """a mesh as it's put together: its faces each with their own places on the picture"""

    def __init__(self, name, mat):
        self.name, self.mat, self.bm = name, mat, bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")

    def face(self, vs, uvs, smooth=False):
        f = self.bm.faces.new(vs)
        f.smooth = smooth
        for lp, u in zip(f.loops, uvs):
            lp[self.uv].uv = u
        return f

    def flat(self, faces, at):
        """these faces' places on the picture: each point's by `at` (its own place in, u and v out)"""
        for f in faces:
            for lp in f.loops:
                lp[self.uv].uv = at(lp.vert.co)

    def done(self, parent, at=(0, 0, 0), sharp=None):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        tris = sum(len(p.vertices) - 2 for p in me.polygons)
        o = bpy.data.objects.new(self.name, me)
        me.materials.append(self.mat)
        o.parent = parent
        o.location = at
        sc.collection.objects.link(o)
        if sharp is not None:
            me.set_sharp_from_angle(angle=math.radians(sharp))
        print("PIECE", self.name, tris, "tris", [round(v * 1000, 1) for v in o.dimensions], "mm")
        return o


def px(x, y):
    """a place on the pictures (512 px square, y down) as u, v"""
    return (x / 512, 1 - y / 512)


SWATCH = {"brass": (132, 260, 188, 316), "hole": (196, 260, 252, 316), "cord": (256, 256, 320, 320), "bell": (320, 256, 384, 320), "shade": (132, 324, 252, 444)}


def swatch(name, u, v):
    x0, y0, x1, y1 = SWATCH[name]
    return px(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v)


# ---- a cat's face, its outline (mm, its middle at 0, ears up), one side; the other's its mirror
HALF = [(3.4, 9.9), (5.6, 9.9), (10.6, 14.4), (12.8, 6.4), (13.5, 0.6), (12.1, -5.2), (8.3, -9.5), (3.4, -11.3)]
OUTLINE = HALF + [(-x, y) for x, y in reversed(HALF)]


def face_uv(cell):
    """a place on the face (mm) as u, v: the two faces are drawn 8.4 px a millimetre about (128, 134) in their quarter"""
    return lambda x, y: px(cell + 128 + x * 8.4, 134 - y * 8.4)


def fill(p, ring):
    return ladder_fill(p.bm, ring)


def plate(p, place, half, bevel, uv, hole=None):
    """the cat's face as a plate `2 * half` thick about its middle (place(x, y, z): mm on it to the game's metres), its edge eased by `bevel` toward its face"""
    bm = p.bm
    def ring(k, z):
        return [bm.verts.new(place(x * k, (y - 0.4) * k + 0.4, z)) for x, y in OUTLINE]
    k = 1 - bevel / 13
    levels = [ring(k, half), ring(1, half - bevel * 0.7), ring(1, -half)]
    n = len(OUTLINE)
    for a, b in zip(levels, levels[1:]):
        for i in range(n):
            j = (i + 1) % n
            f = p.face([a[i], a[j], b[j], b[i]], [(0, 0)] * 4)
            for lp in f.loops:
                q = next(m for m, r in enumerate(levels) if lp.vert in r)
                m = levels[q].index(lp.vert)
                x, y = OUTLINE[m]
                lp[p.uv].uv = uv(x * (k if q == 0 else 0.985), y * (k if q == 0 else 0.985)) if q < 2 else swatch("shade", (m % 2), 1)
    for r, front in ((levels[0], True), (levels[2], False)):
        if hole is None:
            # (across from cheek to cheek, a row at a time, the forehead's piece, an ear on each side of it: the face hollows between its ears, and cut
            # by itself had a sliver of no width at all along the forehead, that opened in its ink line into two black strokes)
            fs = [bm.faces.new([r[i] for i in f]) for f in ((3, 4, 11, 12), (4, 5, 10, 11), (5, 6, 9, 10), (6, 7, 8, 9), (0, 3, 12, 15), (0, 1, 3), (15, 12, 14), (1, 2, 3), (14, 12, 13))]
        else:
            # (the ring's hole through it: the face from its outline in to the hole's six points)
            hx, hy, hr = hole
            ins = [bm.verts.new(place(hx + hr * math.cos(math.tau * i / 6), hy + hr * math.sin(math.tau * i / 6), half if front else -half)) for i in range(6)]
            es = [bm.edges.get((r[i], r[(i + 1) % n])) for i in range(n)] + [bm.edges.new((ins[i], ins[(i + 1) % 6])) for i in range(6)]
            fs = [f for f in bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=es)["geom"] if isinstance(f, bmesh.types.BMFace)]
            if front:
                rim = ins
            else:
                for i in range(6):
                    j = (i + 1) % 6
                    p.face([rim[i], rim[j], ins[j], ins[i]], [swatch("shade", 0.2, 0.2)] * 4)
        inv = {}
        for (x, y), v in zip(OUTLINE, r):
            inv[v] = (x * (k if front else 1), (y - 0.4) * (k if front else 1) + 0.4)
        if hole is not None:
            for i, v in enumerate(ins):
                inv[v] = (hx + hr * math.cos(math.tau * i / 6), hy + hr * math.sin(math.tau * i / 6))
        for f in fs:
            for lp in f.loops:
                lp[p.uv].uv = uv(*inv[lp.vert])


def tube(p, at, rings, sides, sw, turn=0.0, caps=(True, True)):
    """a turned piece along the game's x: `rings` (x mm, radius mm); `at` its axis (y, z mm)"""
    bm, rows = p.bm, []
    for x, r in rings:
        rows.append([bm.verts.new(G(x * MM, (at[0] + r * math.cos(turn + math.tau * i / sides)) * MM, (at[1] + r * math.sin(turn + math.tau * i / sides)) * MM)) for i in range(sides)])
    for m, (a, b) in enumerate(zip(rows, rows[1:])):
        for i in range(sides):
            j = (i + 1) % sides
            p.face([a[i], a[j], b[j], b[i]], [swatch(sw, i / sides, m / len(rows)), swatch(sw, (i + 1) / sides, m / len(rows)), swatch(sw, (i + 1) / sides, (m + 1) / len(rows)), swatch(sw, i / sides, (m + 1) / len(rows))], smooth=True)
    for want, r in zip(caps, (rows[0], rows[-1])):
        if want:
            p.flat(fill(p, r), lambda co: swatch(sw, 0.5, 0.5))


root = bpy.data.objects.new("TreasureKey", None)
sc.collection.objects.link(root)
parts = []

# ---- the key: its face's plate (its ears away from its shaft), a collar, its shaft, its bit
HEAD, HOLE_AT = -15.2, (0.0, 7.0, 2.2)
key = Piece("CatKey", BRASS)
# (on the plate: x across the face to the game's -y... the face seen from its +z with its shaft to the right has its ears to the left)
plate(key, lambda x, y, z: G((HEAD - y) * MM, x * MM, z * MM), 1.15, 0.8, face_uv(256), HOLE_AT)
tube(key, (0, 0), [(-4.6, 3.2), (-2.4, 4.9), (-0.2, 3.2)], 8, "cord", math.pi / 8)
tube(key, (0, 0), [(-0.8, 1.9), (31.0, 1.9), (32.4, 1.1)], 6, "brass", 0, (False, True))
# (its bit: a flag down from the shaft, a ward's cut in its foot, a step in at its end: as deep as the keyhole's slot)
FOOT = -6.4
prof = [(19.0, -1.0), (19.0, FOOT), (23.6, FOOT), (23.6, -4.0), (25.6, -4.0), (25.6, FOOT), (30.0, FOOT), (30.0, -1.0)]
quads = [(0, 1, 2, 3), (0, 3, 4, 7), (4, 5, 6, 7)]
T = 1.2
fr, bk = [[key.bm.verts.new(G(x * MM, y * MM, s * T * MM)) for x, y in prof] for s in (1, -1)]
for a, s in ((fr, 1), (bk, -1)):
    for q in quads:
        key.face([a[i] for i in q], [swatch("brass", (prof[i][0] - 19) / 11, (prof[i][1] - FOOT) / 6) for i in q])
for i in range(7):
    key.face([fr[i], fr[i + 1], bk[i + 1], bk[i]], [swatch("shade", 0.3, 0.3)] * 4)
# (each face of the plate shaded flat to its eased edge)
parts.append(key.done(root, sharp=30))

# ---- the bell on its collar, and the cord's two ends
cord = Piece("CatKeyBell", BRASS)


def path(pts, r, sides=4, sw="cord", ends=(True, True)):
    """a cord along `pts` (the game's mm)"""
    bm, rows, P = cord.bm, [], [Vector(q) for q in pts]
    for i, q in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        a = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized()
        b = d.cross(a)
        rr = r[i] if isinstance(r, (list, tuple)) else r
        rows.append([bm.verts.new(G(*((q + (a * math.cos(math.tau * (k + 0.5) / sides) + b * math.sin(math.tau * (k + 0.5) / sides)) * rr) * MM))) for k in range(sides)])
    for m, (a, b) in enumerate(zip(rows, rows[1:])):
        for k in range(sides):
            j = (k + 1) % sides
            cord.face([a[k], a[j], b[j], b[k]], [swatch(sw, k / sides, (m % 2)), swatch(sw, (k + 1) / sides, (m % 2)), swatch(sw, (k + 1) / sides, 1 - (m % 2)), swatch(sw, k / sides, 1 - (m % 2))], smooth=True)
    for want, r_ in zip(ends, (rows[0], rows[-1])):
        if want:
            cord.flat(fill(cord, r_), lambda co: swatch(sw, 0.5, 0.5))


path([(0, 0.6, 0), (0, -2.6, 1.6)], 1.0, 4, "cord", (False, False))
# (the bell: a ball, its slit and its two holes in the picture)
bell, R, BN = [], 5.3, 8
for i, (dy, r) in enumerate(((-2.0, 1.8), (-4.0, 4.6), (-6.8, R), (-10.8, 2.6))):
    bell.append([cord.bm.verts.new(G(r * math.cos(math.tau * k / BN) * MM, dy * MM, (2.4 + r * math.sin(math.tau * k / BN)) * MM)) for k in range(BN)])
for m, (a, b) in enumerate(zip(bell, bell[1:])):
    for k in range(BN):
        j = (k + 1) % BN
        u0, u1, v0, v1 = k / 4 % 1, k / 4 % 1 + 0.25, (0, 0.2, 0.5)[m], (0.2, 0.5, 1)[m]
        cord.face([a[k], a[j], b[j], b[k]], [swatch("bell", u0, v0), swatch("bell", u1, v0), swatch("bell", u1, v1), swatch("bell", u0, v1)], smooth=True)
for r_ in (bell[0], bell[-1]):
    cord.flat(fill(cord, r_), lambda co: swatch("bell", 0.5, 0.1))
path([(1.0, -0.4, 1.4), (5.0, -1.4, 5.0), (7.2, -7.0, 5.6)], [0.8, 1.0, 1.3], 4)
path([(-1.0, -0.4, 1.4), (-4.6, -1.0, 5.2), (-7.6, -5.6, 5.8)], [0.8, 1.0, 1.3], 4)
parts.append(cord.done(root, sharp=60))

# ---- the lock: the face half as big again, on the door's front (its +x into it), the plug in its mouth
K, MOUTH, PLUG_R = 2.0, -6.1, 8.4
lock = Piece("CatLock", BRASS)
plate(lock, lambda x, y, z: G((-z * 1.6 - 1.84) * MM, y * K * MM, x * K * MM), 1.15, 1.0, face_uv(0))
parts.append(lock.done(root, sharp=30))
plug = Piece("CatLockPlug", BRASS)
rows = [[plug.bm.verts.new(G(x * MM, r * math.cos(math.tau * i / 16) * MM, r * math.sin(math.tau * i / 16) * MM)) for i in range(16)] for x, r in ((-3.4, PLUG_R), (-5.2, PLUG_R), (-5.8, PLUG_R * 0.88))]
for a, b in zip(rows, rows[1:]):
    for i in range(16):
        plug.face([a[i], a[(i + 1) % 16], b[(i + 1) % 16], b[i]], [swatch("shade", 0.4, 0.4)] * 4, smooth=True)
# (its face's picture: 62 px its half)
fs = fill(plug, rows[-1])
for f in fs:
    for lp in f.loops:
        i = rows[-1].index(lp.vert)
        lp[plug.uv].uv = px(64 + 56 * math.sin(math.tau * i / 16), 320 - 56 * math.cos(math.tau * i / 16))
parts.append(plug.done(root, G(0, MOUTH * K * MM, 0), sharp=40))

# ---- the parcel: the box's cloth up over it into a neck, folds in it, the knot, two ears and two tails
A, B, N = 48.0, 36.0, 12
gift = Piece("GiftParcel", CLOTH)
FLAT = 150.0  # half the cloth spread flat


def spread(x, y):
    """where a point of the cloth lies on it spread flat (mm from its middle) as u, v on the first cloth"""
    return px(128 + x / FLAT * 126, 128 - y / FLAT * 126)


def sq(t, n):
    c, s = math.cos(t), math.sin(t)
    k = (abs(c) ** n + abs(s) ** n) ** (-1 / n)
    return c * k, s * k


# (height, how much of the box's half sizes, how square, how deep its folds, how far out it is on the cloth and how square there: the last its hem, all gathered up in
# the neck)
LEVELS = [(0.0, 0.92, 6, 0, 40, 9), (4.0, 1.0, 6, 0, 46, 9), (39.0, 0.96, 5, 0.01, 84, 10), (52.0, 0.62, 2.8, 0.1, 114, 16), (63.0, 0.21, 2, 0.16, 146, 40)]
rows, spots = [], []
for z, k, n, fold, out, hem in LEVELS:
    row, sp = [], []
    for i in range(N):
        t = math.tau * (i + 0.5) / N
        cx, cy = sq(t, n)
        f = 1 + fold * (1 if i % 2 else -1)
        row.append(gift.bm.verts.new(G(cx * A * k * f * MM, z * MM, -cy * B * k * f * MM)))
        qx, qy = sq(t, hem)
        sp.append((qx * out, qy * out))
    rows.append(row)
    spots.append(sp)
for m in range(len(rows) - 1):
    for i in range(N):
        j = (i + 1) % N
        gift.face([rows[m][i], rows[m][j], rows[m + 1][j], rows[m + 1][i]], [spread(*spots[m][i]), spread(*spots[m][j]), spread(*spots[m + 1][j]), spread(*spots[m + 1][i])], smooth=True)
for f in fill(gift, rows[0]):
    for lp in f.loops:
        lp[gift.uv].uv = spread(*spots[0][rows[0].index(lp.vert)])
# (the knot: a band round the neck, fat in its middle)
kn = []
for z, r in ((61.0, 7.0), (66.5, 11.0), (72.0, 6.0)):
    kn.append([gift.bm.verts.new(G(r * 1.15 * math.cos(math.tau * i / 8) * MM, z * MM, r * 0.95 * math.sin(math.tau * i / 8) * MM)) for i in range(8)])
def corner(i, d):
    t = math.tau * i / 8
    return spread(d * math.cos(t) * 1.2, d * math.sin(t) * 1.2)
for m, (a, b) in enumerate(zip(kn, kn[1:])):
    for i in range(8):
        j = (i + 1) % 8
        gift.face([a[i], a[j], b[j], b[i]], [corner(i, 104 + 6 * m), corner(i + 1, 104 + 6 * m), corner(i + 1, 110 + 6 * m), corner(i, 110 + 6 * m)], smooth=True)
for f in fill(gift, kn[-1]):
    for lp in f.loops:
        lp[gift.uv].uv = corner(kn[-1].index(lp.vert), 116)


def ear(pts, corner_at, along):
    """a corner of the cloth out of the knot: `pts` along it (its middle line, mm: the game's; how wide; how thick), its corner on the cloth and the way to it"""
    bm, rows = gift.bm, []
    for (x, y, z, w, th, turn) in pts:
        side = Vector((0, 0, 1))
        up = Vector((-math.sin(turn), math.cos(turn), 0))
        q = Vector((x, y, z))
        rows.append([bm.verts.new(G(*((q + v) * MM))) for v in (side * w, up * th, side * -w, up * -th)])
    (cx, cy), (ax, ay) = corner_at, along
    n = len(rows)
    def at(m, k):
        d = (1 - m / (n - 1)) * 52
        w = pts[m][3] * (1 if k == 0 else -1 if k == 2 else 0) * 1.5
        return spread(cx - ax * d - ay * w, cy - ay * d + ax * w)
    for m in range(n - 1):
        for k in range(4):
            j = (k + 1) % 4
            gift.face([rows[m][k], rows[m][j], rows[m + 1][j], rows[m + 1][k]], [at(m, k), at(m, j), at(m + 1, j), at(m + 1, k)], smooth=True)
    f = gift.face(rows[-1], [at(n - 1, k) for k in range(4)])
    f.smooth = True


D = 1 / math.sqrt(2)
for s in (1, -1):
    ear([(s * 5, 67, 0, 4.5, 3.4, s * -0.9), (s * 17, 77, 0, 11, 3.6, s * -0.75), (s * 30, 83, 0, 12.5, 3.0, s * -0.2), (s * 42, 80, 0, 4.5, 1.4, s * 0.35)], (s * 146, s * 146), (s * D, s * D))
# (the other two let down the front and the back, over the box's top)
for s in (1, -1):
    bm = gift.bm
    line = [((0, 69, s * 7), 4.5), ((0, 64, s * 19), 8.5), ((0, 56, s * 29), 9.0), ((0, 46, s * 36), 2.5)]
    top = [[bm.verts.new(G(*(Vector((x + dx * w, y + 1.2, z)) * MM))) for dx in (-1, 0, 1)] for (x, y, z), w in line]
    for r in top:
        r[1].co += G(0, 1.6 * MM, 0)
    cx, cy = s * 146, -s * 146
    def at(m, k, s=s, cx=cx, cy=cy):
        d, w = (1 - m / 3) * 52, (k - 1) * line[m][1] * 1.5
        return spread(cx - s * D * d + D * w * s, cy + s * D * d + D * w * s)
    for m in range(3):
        for k in range(2):
            gift.face([top[m][k], top[m][k + 1], top[m + 1][k + 1], top[m + 1][k]], [at(m, k), at(m, k + 1), at(m + 1, k + 1), at(m + 1, k)], smooth=True)
parts.append(gift.done(root, sharp=50))
# (its knot undone: the knot's own top, over from one side of the cloth to the other, left out; cut along the two lines across it that come over the rail's edges, `BEND`
# from its middle on it spread flat (46 mm on the bar: 2 short of the rail's half, roasting/lipPlan's RAIL; item 1957 made it wider), so that it bends there and doesn't go through them)
BEND = 88.0
loose = Piece("GiftParcelOpen", CLOTH)
loose.bm.free()
loose.bm = gift.bm.copy()
loose.uv = loose.bm.loops.layers.uv["UVMap"]
over = [f for f in loose.bm.faces if max((a[loose.uv].uv - b[loose.uv].uv).length for a in f.loops for b in f.loops) > 126 / 512]
bmesh.ops.delete(loose.bm, geom=over, context="FACES")
for side in (1, -1):
    line, new = 1 - (128 + side * BEND / FLAT * 126) / 512, set()
    for e in list(loose.bm.edges):
        a = e.link_loops[0]
        u, v = a[loose.uv].uv.y - line, a.link_loop_next[loose.uv].uv.y - line
        if u * v < 0:
            new.add(bmesh.utils.edge_split(e, a.vert, u / (u - v))[1])
    for f in list(loose.bm.faces):
        two = [v for v in f.verts if v in new]
        if len(two) == 2:
            bmesh.utils.face_split(f, *two)
parts.append(loose.done(root, sharp=50))

for o in parts:
    print("NODE", o.name, tuple(round(v, 5) for v in o.location))
if LOOK:
    os.makedirs(LOOK, exist_ok=True)
    sc.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in {e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items} else "BLENDER_EEVEE_NEXT"
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.8, 0.9, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.7
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 2.6
    sun.rotation_euler = (math.radians(42), math.radians(8), math.radians(28))
    sc.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type = "ORTHO"
    cam.data.clip_start = 0.001
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.resolution_x = sc.render.resolution_y = 520
    def look(name, show, at, frm, size):
        for o in parts:
            o.hide_render = o.name not in show
        a, f = G(*at), G(*frm)
        cam.location = a + (f - a).normalized() * 1.0
        cam.rotation_euler = (a - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = size
        sc.render.filepath = os.path.join(LOOK, name + ".png")
        bpy.ops.render.render(write_still=True)
    look("key", ["CatKey"], (0.002, 0, 0), (0.12, 0.25, 1), 0.075)
    look("cord", ["CatKeyBell"], (0, -0.005, 0), (0.5, 0.25, 1), 0.03)
    look("lock", ["CatLock", "CatLockPlug"], (0, 0, 0), (-1, 0.35, 0.3), 0.07)
    look("parcel", ["GiftParcel"], (0, 0.042, 0), (0.35, 0.6, 1), 0.125)
    look("parcel-side", ["GiftParcel"], (0, 0.042, 0), (1, 0.35, 0.25), 0.125)
    for o in parts:
        o.hide_render = False

MADE = os.path.join(PROJECT, "blender", "treasurekey.blend") if len(argv) < 3 else os.path.splitext(OUT)[0] + ".blend"
export_dish(root, parts, OUT, MADE)
