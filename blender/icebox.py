"""The market's rare fish in its box of ice (item 2032): what the owner brings home on the scooter's rack, stood by the cook table on a low slatted stand.

A fishmonger's foam box: thick white walls with a lip round the top, its foot a little narrower, blue waves printed round it and the port's label on its front; crushed ice heaped in it, a dip
in the middle where the fish lies; its lid on it with nothing in it, leant on its end when there is; the stand's four slats on two runners. One picture and one of its bumps for all of it
(512 px), the foam's beads and the ice's lumps in them. In the kitchen's own units (as it's drawn: a cook's 1.6 tall), its foot's middle at the origin, its front to +z.

    blender -b --factory-startup --python blender/icebox.py -- <project>
"""
import os
import sys
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
import numpy as np

from common import export_dish, fbm, image, mix, pbr, seed, smooth, to_normal

PROJECT = os.path.abspath(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else os.getcwd()
seed(zlib.crc32(b"icebox"))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()

# ---- its sizes: outside, the wall's thickness, how far its foot's drawn in, its lip; the ice's top; the lid's
L, W, H = 0.98, 0.58, 0.37
T, DRAFT, LIP, LIP_H = 0.055, 0.018, 0.01, 0.055
ICE = 0.255
LID_H = 0.06
STAND = 0.2
N = 512


def P(x, y, z):
    return (x, -z, y)


# =====================================================================
# the picture: islands in pixels (x0, y0, x1, y1), row 0 at the foot
# =====================================================================
FRONT, SIDE, RIM, INNER = (6, 6, 496, 196), (6, 204, 496, 274), (6, 282, 496, 296), (6, 304, 496, 322)
LIDTOP, ICEPIC, WOOD = (6, 330, 250, 474), (258, 330, 506, 460), (6, 482, 506, 506)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) + 0.5


def inside(r, m=0):
    return (xx >= r[0] - m) & (xx < r[2] + m) & (yy >= r[1] - m) & (yy < r[3] + m)


def cells(scale, rs):
    """the nearest two seeds of a scattered grid (wrapping round): (nearest, second, which)"""
    k = int(N / scale)
    sx, sy = (np.arange(k)[None, :] + 0.5 + rs.uniform(-0.42, 0.42, (k, k))) * scale, (np.arange(k)[:, None] + 0.5 + rs.uniform(-0.42, 0.42, (k, k))) * scale
    cx, cy = (xx // scale).astype(int), (yy // scale).astype(int)
    a, b, w = np.full((N, N), 1e9, np.float32), np.full((N, N), 1e9, np.float32), np.zeros((N, N), int)
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            i, j = (cx + di) % k, (cy + dj) % k
            dx, dy = np.abs(xx - sx[j, i]), np.abs(yy - sy[j, i])
            d = np.hypot(np.minimum(dx, N - dx), np.minimum(dy, N - dy))
            near = d < a
            b = np.where(near, a, np.minimum(b, d))
            w = np.where(near, j * k + i, w)
            a = np.where(near, d, a)
    return a, b, w


def letters(text, font, h, squeeze=1.0):
    """a word filled in, `h` pixels high: its cover (rows from the foot)"""
    cu = bpy.data.curves.new("t", "FONT")
    cu.body, cu.font, cu.resolution_u = text, bpy.data.fonts.load(font), 6
    o = bpy.data.objects.new("t", cu)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    me.calc_loop_triangles()
    p = np.array([v.co[:2] for v in me.vertices], np.float32)
    lo, hi = p.min(0), p.max(0)
    s = h / (hi[1] - lo[1])
    p = (p - lo) * (s * squeeze, s)
    w, SS = int(np.ceil((hi[0] - lo[0]) * s * squeeze)) + 1, 4
    m = np.zeros(((h + 1) * SS, w * SS), np.float32)
    Y, X = (np.mgrid[0:m.shape[0], 0:m.shape[1]].astype(np.float32) + 0.5) / SS
    for t in me.loop_triangles:
        a, b, c = (p[i] for i in t.vertices)
        x0, x1 = int(max(0, min(a[0], b[0], c[0]) * SS - 1)), int(max(a[0], b[0], c[0]) * SS + 2)
        y0, y1 = int(max(0, min(a[1], b[1], c[1]) * SS - 1)), int(max(a[1], b[1], c[1]) * SS + 2)
        x, y = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]
        d = [(q[0] - r[0]) * (y - r[1]) - (q[1] - r[1]) * (x - r[0]) for r, q in ((a, b), (b, c), (c, a))]
        m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], (((d[0] >= 0) & (d[1] >= 0) & (d[2] >= 0)) | ((d[0] <= 0) & (d[1] <= 0) & (d[2] <= 0))).astype(np.float32))
    bpy.data.objects.remove(o)
    return m.reshape(h + 1, SS, w, SS).mean((1, 3))


def lay(col, m, x, y, rgb, much=1.0):
    h, w = m.shape
    k = m[..., None] * much
    col[y:y + h, x:x + w] = col[y:y + h, x:x + w] * (1 - k) + np.array(rgb, np.float32) * k


def poly(pts, soft=0.7):
    """a shape filled in, over the whole page: its cover (a smooth edge by its signed distance)"""
    d, ins = np.full((N, N), 1e9, np.float32), np.zeros((N, N), bool)
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        t = np.clip(((xx - ax) * (bx - ax) + (yy - ay) * (by - ay)) / max(1e-6, (bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
        d = np.minimum(d, np.hypot(xx - ax - t * (bx - ax), yy - ay - t * (by - ay)))
        with np.errstate(divide="ignore", invalid="ignore"):
            ins ^= ((ay > yy) != (by > yy)) & (xx < (bx - ax) * (yy - ay) / (by - ay + 1e-12) + ax)
    return np.clip(0.5 + np.where(ins, d, -d) / soft, 0, 1)


rs = np.random.default_rng(zlib.crc32(b"beads"))
a, b, which = cells(5.2, rs)
tint = rs.uniform(-1, 1, 200000)[which]
edge = smooth(0.0, 1.8, b - a)
col = np.ones((N, N, 3), np.float32) * np.array([0.93, 0.945, 0.94], np.float32) + (0.012 * tint - 0.028 * (1 - edge))[..., None]
high = 0.55 * edge
# (its foot on the wet floor a little grey, up under its lip in its shade)
for r in (FRONT, SIDE):
    v = (yy - r[1]) / (r[3] - r[1])
    m = inside(r, 4)
    shade = 1 - 0.16 * (1 - smooth(0.0, 0.16, v)) - 0.15 * smooth(0.77, 0.835, v) * (1 - smooth(0.85, 0.862, v))
    col = np.where(m[..., None], col * shade[..., None], col)
v = np.clip((yy - INNER[1]) / (INNER[3] - INNER[1]), 0, 1)
col = np.where(inside(INNER, 4)[..., None], col * mix((0.70, 0.79, 0.85), (0.97, 0.98, 0.98), v), col)

# ---- its print: two rows of waves round its foot, on the front the port's name in blue, a fish, and a red stamp
BLUE, RED = (0.10, 0.31, 0.56), (0.80, 0.17, 0.13)
for r, k in ((FRONT, 1.0), (SIDE, 70 / 190)):
    for row, (y, amp) in enumerate(((0.16, 5.4), (0.235, 4.2))):
        at = r[1] + (r[3] - r[1]) * y + amp * k * np.sin((xx - r[0]) * 2 * np.pi / 35 + row * np.pi)
        line = np.clip((3.6 - 1.1 * row) * k + 0.6 - np.abs(yy - at), 0, 1) * inside(r, 4)
        col = col * (1 - 0.86 * line[..., None]) + np.array(BLUE, np.float32) * 0.86 * line[..., None]
name = letters("漁港直送", "C:/Windows/Fonts/msjhbd.ttc", 52, 0.94)
lay(col, name, 188, 82, BLUE, 0.92)
cx, cy = 104, 108
fish = [(cx - 74, cy), (cx - 58, cy + 17), (cx - 30, cy + 29), (cx + 2, cy + 29), (cx + 30, cy + 17), (cx + 46, cy + 7), (cx + 74, cy + 27), (cx + 66, cy), (cx + 74, cy - 27), (cx + 46, cy - 7), (cx + 28, cy - 17),
        (cx - 2, cy - 27), (cx - 32, cy - 26), (cx - 60, cy - 14)]
eye = np.clip(4.6 - np.hypot(xx - cx + 54, yy - cy - 5), 0, 1)
gill = np.clip(1.7 - np.abs(np.hypot(xx - cx + 62, yy - cy) - 30), 0, 1) * (np.abs(yy - cy) < 19) * (xx > cx - 40)
scales = np.clip(1.2 - np.abs(np.hypot(((xx - cx + 40) % 15) - 7.5, ((yy - cy + 90) % 12) - 6) - 6.2), 0, 1) * (xx > cx - 24) * (xx < cx + 40) * 0.8
lay(col, poly(fish) * (1 - np.maximum.reduce([eye, gill, scales])), 0, 0, BLUE, 0.92)
seal = np.clip(25.6 - np.hypot(xx - 434, yy - 108), 0, 1)
lay(col, seal, 0, 0, RED, 0.94)
kan = letters("鮮", "C:/Windows/Fonts/msjhbd.ttc", 32)
lay(col, kan, 434 - kan.shape[1] // 2, 108 - 16, (0.96, 0.95, 0.92), 0.98)

# ---- crushed ice: lumps of it, each its own white, blue down between them and by the walls
rs = np.random.default_rng(zlib.crc32(b"ice"))
a2, b2, w2 = cells(15.0, rs)
a3, b3, w3 = cells(7.4, rs)
lump, chip = smooth(0.0, 6.0, b2 - a2), smooth(0.0, 3.0, b3 - a3)
tone = rs.uniform(0, 1, 200000)[w2] * 0.6 + rs.uniform(0, 1, 200000)[w3] * 0.4
ice = mix((0.66, 0.81, 0.89), (0.90, 0.965, 0.99), 0.42 + 0.58 * smooth(0.0, 9.0, b2 - a2) * (0.6 + 0.4 * chip)) + (0.13 * (tone - 0.5))[..., None]
ix, iy = (xx - ICEPIC[0]) / (ICEPIC[2] - ICEPIC[0]), (yy - ICEPIC[1]) / (ICEPIC[3] - ICEPIC[1])
wall = np.minimum(np.minimum(ix, 1 - ix) * 0.87, np.minimum(iy, 1 - iy) * 0.47)
ice *= (0.80 + 0.20 * smooth(0.0, 0.07, wall))[..., None]
on = inside(ICEPIC, 4)
col = np.where(on[..., None], ice, col)
# (each lump's flat top tipped its own way)
tipx, tipy = rs.uniform(-1, 1, 200000)[w3], rs.uniform(-1, 1, 200000)[w3]
high = np.where(on, 2.6 * lump + 1.1 * chip, high)

# ---- the lid's top: two shallow ridges round it
lx, ly = (xx - LIDTOP[0]) / (LIDTOP[2] - LIDTOP[0]) * 1.0, (yy - LIDTOP[1]) / (LIDTOP[3] - LIDTOP[1]) * 0.6
rim = np.minimum(np.minimum(lx, 1.0 - lx), np.minimum(ly, 0.6 - ly))
ridge = smooth(0.055, 0.07, rim) * (1 - smooth(0.095, 0.11, rim))
m = inside(LIDTOP, 4)
col = np.where(m[..., None], col * (1 - 0.055 * smooth(0.045, 0.06, rim) * (1 - smooth(0.105, 0.12, rim)))[..., None] + 0.03 * ridge[..., None], col)
high = np.where(m, high + 2.4 * ridge, high)
# ---- the stand's pale wood
grain = fbm(N, 2, 40, 4)
m = inside(WOOD, 5)
col = np.where(m[..., None], mix((0.62, 0.45, 0.27), (0.80, 0.63, 0.42), grain) * (0.94 + 0.06 * np.sin(xx * 0.05 + 6 * grain))[..., None], col)
high = np.where(m, 0.8 * grain, high)

nrm = to_normal(high, 0.42)
nrm = np.where(on[..., None], np.clip(nrm + 0.085 * np.stack([tipx, tipy, np.zeros_like(tipx)], -1), 0, 1), nrm)
pic, bumps = image("IceBoxPic", np.clip(col, 0, 1)), image("IceBoxBumps", nrm, data=True)
FOAM = pbr("IceBoxFoam", tex=pic, nrm=bumps, nrm_strength=0.3, rough=0.78)
ICEMAT = pbr("IceBoxIce", tex=pic, nrm=bumps, nrm_strength=1.0, rough=0.16)


# =====================================================================
# the shapes
# =====================================================================
def uv(r, u, v):
    return ((r[0] + (r[2] - r[0]) * u) / N, (r[1] + (r[3] - r[1]) * v) / N)


class Mesh:
    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")

    def quad(self, pts, uvs):
        f = self.bm.faces.new([self.bm.verts.new(P(*p)) for p in pts])
        for lp, t in zip(f.loops, uvs):
            lp[self.uv].uv = t
        return f

    def done(self, name, mat, sharp=0.6):
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=sharp)
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        me.materials.append(mat)
        o.parent = root
        print("ICEBOX", name, sum(len(p.vertices) - 2 for p in me.polygons), "triangles")
        return o


def ring(l, w, c):
    """a box's outline with its corners cut (`c`), from its front left corner round by its right: front, right, back, left"""
    x, z = l / 2, w / 2
    return [(-x + c, z), (x - c, z), (x, z - c), (x, -z + c), (x - c, -z), (-x + c, -z), (-x, -z + c), (-x, z - c)]


root = bpy.data.objects.new("IceBox", None)
bpy.context.collection.objects.link(root)
C = 0.05
# ---- the tub, from its foot up its outside, over the lip and down inside to a little under the ice
m = Mesh()
rows = [(0.0, ring(L - 2 * DRAFT, W - 2 * DRAFT, C)), (H - LIP_H, ring(L, W, C)), (H - LIP_H + 0.004, ring(L + 2 * LIP, W + 2 * LIP, C)), (H, ring(L + 2 * LIP, W + 2 * LIP, C)),
        (H, ring(L - 2 * T, W - 2 * T, C * 0.7)), (ICE - 0.03, ring(L - 2 * T - 0.02, W - 2 * T - 0.02, C * 0.7))]
for (y0, r0), (y1, r1) in zip(rows, rows[1:]):
    k = [r[0] for r in rows].index(y0) if y0 != H else (3 if r0 is rows[3][1] else 4)
    for i in range(8):
        j = (i + 1) % 8
        a0, a1, b1, b0 = r0[i], r0[j], r1[j], r1[i]
        pts = [(a0[0], y0, a0[1]), (a1[0], y0, a1[1]), (b1[0], y1, b1[1]), (b0[0], y1, b0[1])]
        if k in (0, 1, 2):
            v0, v1 = y0 / H, y1 / H
            if i == 0:
                ts = [uv(FRONT, 0.5 + p[0] / (L + 2 * LIP), v0 if q < 2 else v1) for q, p in enumerate(pts)]
            else:
                # (each other side the plain one's, its own length of it from its left; a cut corner a narrow strip on the end of that)
                s = [(p[0] if i in (4, ) else p[2] if i in (2, 6) else p[0]) for p in pts]
                u = [0.5 + q / (L + 2 * LIP) for q in s]
                ts = [uv(SIDE, uu, v0 if q < 2 else v1) for q, uu in enumerate(u)]
        elif k == 3:
            along = [p[0] if i in (0, 4) else p[2] if i in (2, 6) else p[0] for p in pts]
            ts = [uv(RIM, 0.5 + s / (L + 2 * LIP), 0 if q < 2 else 1) for q, s in enumerate(along)]
        else:
            along = [p[0] if i in (0, 4) else p[2] if i in (2, 6) else p[0] for p in pts]
            ts = [uv(INNER, 0.5 + s / (L + 2 * LIP), 1 if q < 2 else 0) for q, s in enumerate(along)]
        m.quad(pts, ts)
tub = m.done("IceBoxTub", FOAM)
# ---- the ice: heaped to the walls, a dip along its middle for the fish to lie in
m = Mesh()
NX, NZ = 7, 4
IL, IW = L - 2 * T + 0.004, W - 2 * T + 0.004
rs = np.random.default_rng(zlib.crc32(b"heap"))
heap = rs.uniform(-0.016, 0.02, (NZ + 1, NX + 1))


def ice_at(i, j):
    u, w = i / NX, j / NZ
    dip = (1 - (2 * w - 1) ** 2) * (1 - (2 * u - 1) ** 4)
    edge = i in (0, NX) or j in (0, NZ)
    push = (0, 0) if edge else (rs2[j, i, 0], rs2[j, i, 1])
    return ((u - 0.5) * IL + push[0], ICE + 0.022 - 0.045 * dip + heap[j, i], (w - 0.5) * IW + push[1])


rs2 = rs.uniform(-0.022, 0.022, (NZ + 1, NX + 1, 2))
for j in range(NZ):
    for i in range(NX):
        q = [(i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j)]
        pts = [ice_at(*g) for g in q]
        m.quad(pts, [uv(ICEPIC, p[0] / IL + 0.5, 0.5 - p[2] / IW) for p in pts])
ice_o = m.done("IceBoxIce", ICEMAT, sharp=3.0)
# ---- the lid, its own foot's middle at the origin: a slab, its top's edge rounded off in one, a lower face under it (seen as it's leant)
m = Mesh()
LL, LW = L + 2 * LIP + 0.004, W + 2 * LIP + 0.004
rows = [(0.0, ring(LL, LW, C)), (LID_H - 0.014, ring(LL, LW, C)), (LID_H, ring(LL - 0.03, LW - 0.03, C * 0.8))]
for (y0, r0), (y1, r1) in zip(rows, rows[1:]):
    for i in range(8):
        j = (i + 1) % 8
        pts = [(r0[i][0], y0, r0[i][1]), (r0[j][0], y0, r0[j][1]), (r1[j][0], y1, r1[j][1]), (r1[i][0], y1, r1[i][1])]
        if y0 == 0.0:
            m.quad(pts, [uv(RIM, 0.5 + (p[2] if i in (2, 6) else p[0]) / LL, 0 if q < 2 else 1) for q, p in enumerate(pts)])
        else:
            m.quad(pts, [uv(LIDTOP, 0.5 + p[0] / LL, 0.5 - p[2] / LW) for p in pts])
for y, r, up in ((LID_H, rows[2][1], True), (0.0, rows[0][1], False)):
    # (its two faces in rungs across, not a fan)
    for i0, i1, i2, i3 in ((7, 0, 5, 6), (0, 1, 4, 5), (1, 2, 3, 4)):
        q = [r[i0], r[i1], r[i2], r[i3]]
        pts = [(p[0], y, p[1]) for p in (q if up else q[::-1])]
        m.quad(pts, [uv(LIDTOP, 0.5 + p[0] / LL, 0.5 - p[2] / LW) for p in pts])
lid = m.done("IceBoxLid", FOAM)
# ---- the stand: two runners across, four slats along over them; its own foot's middle at the origin (the tub's and the ice's foot on its top in the game)
m = Mesh()


def board(x0, x1, y0, y1, z0, z1, n, foot=False):
    v0, v1 = (n % 5) / 5 + 0.02, (n % 5) / 5 + 0.18
    long_x = x1 - x0 > z1 - z0
    c = {(i, j, k): ((x0, x1)[i], (y0, y1)[j], (z0, z1)[k]) for i in (0, 1) for j in (0, 1) for k in (0, 1)}
    faces = [[(0, 1, 1), (1, 1, 1), (1, 1, 0), (0, 1, 0)], [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)], [(1, 0, 0), (0, 0, 0), (0, 1, 0), (1, 1, 0)],
             [(1, 0, 1), (1, 0, 0), (1, 1, 0), (1, 1, 1)], [(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)]]
    for f in faces:
        pts = [c[g] for g in f]
        ends = len({p[0 if long_x else 2] for p in pts}) == 1
        if ends:
            ts = [uv(WOOD, 0.02 + 0.05 * (q in (1, 2)), v0 if q < 2 else v1) for q in range(4)]
        else:
            s = [(p[0] - x0) if long_x else (p[2] - z0) for p in pts]
            ts = [uv(WOOD, 0.08 + 0.85 * t / 1.0, v0 if q < 2 else v1) for q, t in enumerate(s)]
        m.quad(pts, ts)


SL, SW = L + 0.1, W + 0.02
for n, x in enumerate((-SL / 2 + 0.13, SL / 2 - 0.13)):
    board(x - 0.045, x + 0.045, 0.0, STAND - 0.035, -SW / 2 + 0.025, SW / 2 - 0.025, n)
for n in range(4):
    z = -SW / 2 + SW * (n + 0.5) / 4
    board(-SL / 2, SL / 2, STAND - 0.035, STAND, z - SW / 8 + 0.012, z + SW / 8 - 0.012, n + 2)
stand = m.done("IceBoxStand", FOAM)
export_dish(root, [tub, ice_o, lid, stand], os.path.join(PROJECT, "public", "models", "iceBox.glb"), os.path.join(PROJECT, "blender", "icebox.blend"))
print("ICEBOX sizes", L + 2 * LIP, W + 2 * LIP, H, "ice", ICE, "lid", LL, LW, LID_H, "stand", SL, SW, STAND)
if "--look" in sys.argv:
    # (what it looks like without the game, twice: open with its lid leant, and shut)
    from mathutils import Euler, Vector
    out = sys.argv[sys.argv.index("--look") + 1]
    for o in (tub, ice_o):
        o.location = P(0, STAND, 0)
    bpy.ops.mesh.primitive_plane_add(size=8)
    floor = bpy.context.object
    floor.data.materials.append(pbr("floor", (0.33, 0.24, 0.17), rough=0.8))
    sc = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    cam.data.lens = 60
    sc.camera = cam
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "AREA"))
    sun.data.energy, sun.data.size = 90, 2.0
    sun.location = P(-1.2, 2.6, 1.6)
    sun.rotation_euler = (-Vector(sun.location)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(sun)
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.72, 0.74, 0.78, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.75
    sc.world = w
    sc.render.engine = "BLENDER_EEVEE"
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x, sc.render.resolution_y = 760, 520
    for shot, lean in (("open", True), ("shut", False)):
        if lean:
            lid.rotation_euler = Euler((0, -1.27, 0))
            lid.location = P(L / 2 + 0.23, 0.555, 0)
        else:
            lid.rotation_euler = Euler((0, 0, 0))
            lid.location = P(0, STAND + H, 0)
        cam.location = P(0.95, 1.55, 2.2) if lean else P(-0.9, 1.1, 2.1)
        cam.rotation_euler = (Vector(P(0.08, 0.38, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(out, f"icebox-{shot}.png")
        bpy.ops.render.render(write_still=True)
