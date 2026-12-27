"""One picture for a whole room (item 2031, the owner's 「二樓需大改造」): a trim sheet, every surface of the room (planks, mats, plaster, tiles, cloth) a
band across it, tiled along its length; what each piece is made of its band and a tint, and the shade in the corners, under the shelves and
round the furniture's feet, in its points (COLOR_0). So a room of forty materials is one material: one draw for all that stands in it, and one
for each wall the game takes away.

Used by blender/dorm.py. A piece is made by `block`, `soft`, `lathe`, `tube`, `sheet` (a cloth's own grid) or `card` (a face showing a cell of
the printed sheet); its `group` the node it's joined into ("" the room itself). `shade()` works the shade out once all's there; `joined()` gives
the nodes.

- the trim sheet (1024 square): each band the sheet's whole width, WIDE metres of it, so a piece's length runs along it as far as it likes (the
  picture repeats that way); across it, no more than the band's own height: a face taller than that is cut into rows, each other row turned over
  so they meet.
- its bands are light, the tint does the rest: the wood of a chest, a post and a lacquered frame the one grain.
"""
import math
import random
import zlib

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from common import image, ladder_fill, mix, pbr, smooth

SIZE = 1024
WIDE = 2.4                    # (the metres the sheet's width is)
PXM = SIZE / WIDE
GAP = 3                       # (pixels between two bands: each carried on that far, for the smaller pictures' sake)
FLOOR = 0.055


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def G(co):
    """and back"""
    return (co.x, co.z, -co.y)


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# ---------------------------------------------------------------------------------------------------- the sheet
_rng = np.random.default_rng(2031)


def noise(h, w, cy, cx):
    """value noise over h by w, cy by cx cells of it, meeting itself both ways"""
    g = _rng.random((cy, cx)).astype(np.float32)
    ux, uy = np.arange(w) * cx / w, np.arange(h) * cy / h
    ix, iy = ux.astype(int), uy.astype(int)
    fx, fy = ux - ix, uy - iy
    fx, fy = (fx * fx * (3 - 2 * fx))[None, :], (fy * fy * (3 - 2 * fy))[:, None]
    jx, jy = (ix + 1) % cx, (iy + 1) % cy
    return (g[np.ix_(iy, ix)] * (1 - fx) + g[np.ix_(iy, jx)] * fx) * (1 - fy) + (g[np.ix_(jy, ix)] * (1 - fx) + g[np.ix_(jy, jx)] * fx) * fy


def cloudy(h, w, cy, cx, n=4):
    out, a, t = np.zeros((h, w), np.float32), 1.0, 0.0
    for o in range(n):
        out += a * noise(h, w, min(h, cy * 2 ** o), min(w, cx * 2 ** o))
        t += a
        a *= 0.5
    out /= t
    return (out - out.min()) / (out.max() - out.min() + 1e-6)


def _uv(h):
    u = np.tile((np.arange(SIZE) + 0.5) / SIZE, (h, 1))
    v = np.tile(((np.arange(h) + 0.5) / h)[:, None], (1, SIZE))
    return u, v


def _grain(h, fine, wave, seed_cells=3):
    """a board's grain along u: lines across v, bent slowly, crowding here and there"""
    _, v = _uv(h)
    bend = (cloudy(h, SIZE, 1, seed_cells, 3) - 0.5) * wave
    a = np.sin((v * fine + bend * fine * 0.16) * 2 * math.pi) * 0.5 + 0.5
    b = np.sin((v * fine * 2.7 + bend * fine * 0.4 + 0.3) * 2 * math.pi) * 0.5 + 0.5
    streak = noise(h, SIZE, h // 2, 7)
    return np.clip(0.55 * a ** 2 + 0.2 * b + 0.35 * streak, 0, 1)


def _wood(h):
    g = _grain(h, 9, 1.1)
    c = mix((0.95, 0.86, 0.73), (0.74, 0.60, 0.45), g * 0.85)
    # (a knot or two)
    u, v = _uv(h)
    for ku, kv, r in ((0.21, 0.36, 0.0075), (0.68, 0.7, 0.006)):
        d = np.hypot((u - ku) * 1.0, (v - kv) * h / SIZE * 1.7)
        c = mix(c, (0.52, 0.37, 0.25), smooth(r * 1.7, r * 0.6, d) * 0.8)
        ring = np.exp(-((d - r * 2.6) / (r * 0.8)) ** 2)
        c = mix(c, (0.68, 0.53, 0.39), ring * 0.45)
    return c * (0.96 + 0.08 * cloudy(h, SIZE, 2, 6, 3))[..., None]


def _boards(h, n=3):
    """a floor's planks along u, n of them, each its own tone, their ends met here and there, their edges dark"""
    u, v = _uv(h)
    g = _grain(h, 21, 1.3, 5)
    c = mix((0.93, 0.83, 0.69), (0.72, 0.58, 0.43), g * 0.8)
    k = np.floor(v * n).astype(int)
    f = v * n - k
    tone = np.ones((h, SIZE), np.float32)
    for i, ends in enumerate(((0.13, 0.58), (0.34, 0.81), (0.03, 0.47, 0.72))[:n]):
        row = k == i
        cut = [0.0, *ends, 1.0]
        for j, (a, b) in enumerate(zip(cut, cut[1:])):
            t = 0.88 + 0.13 * (((i * 5 + j * 7 + 3) * 37 % 11) / 10)
            if j == len(cut) - 2:
                t = 0.88 + 0.13 * (((i * 5 + 3) * 37 % 11) / 10)      # (the one that goes on round the sheet's edge)
            tone[row & (u >= a) & (u < b)] = t
        for e in ends:
            d = np.abs(u - e) * SIZE
            c = mix(c, (0.3, 0.2, 0.13), (row & (d < 1.0)).astype(np.float32) * 0.7)
            for dv in (0.24, 0.76):
                for du in (-6.0, 6.0):
                    nail = np.hypot((u - e) * SIZE - du, (f - dv) * h / n)
                    c = mix(c, (0.33, 0.24, 0.17), smooth(1.9, 0.9, nail) * (row * 0.6))
    c = c * tone[..., None]
    edge = np.minimum(f, 1 - f) * h / n
    c = mix(c, (0.27, 0.18, 0.12), smooth(1.6, 0.5, edge) * 0.85)
    c = mix(c, (1.0, 0.95, 0.85), np.exp(-((edge - 3.0) / 1.0) ** 2) * 0.16)
    return c


def _tatami(h):
    """a mat's rush, its stalks across it (v), a rib every 14 mm along it"""
    u, v = _uv(h)
    ribs = round(WIDE / 0.0145)
    s = np.sin(u * ribs * 2 * math.pi + (cloudy(h, SIZE, 2, 24, 3) - 0.5) * 1.2) * 0.5 + 0.5
    c = mix((0.86, 0.84, 0.60), (0.72, 0.70, 0.46), smooth(0.35, 1.0, s) * 0.75)
    c = mix(c, (0.9, 0.83, 0.58), smooth(0.55, 0.9, cloudy(h, SIZE, 2, 5, 3)) * 0.5)          # (gone straw where it's worn)
    stalk = noise(h, SIZE, 6, SIZE // 3)
    return c * (0.93 + 0.1 * stalk)[..., None]


def _plaster(h):
    m = cloudy(h, SIZE, 3, 14, 5)
    c = mix((0.985, 0.955, 0.89), (0.93, 0.885, 0.80), m * 0.75)
    # (its straw and its grit)
    for _ in range(150):
        x, y, a = _rng.integers(0, SIZE), _rng.integers(3, h - 3), _rng.uniform(-0.7, 0.7)
        for t in range(-4, 5):
            px, py = int(x + t * math.cos(a)) % SIZE, int(np.clip(y + t * math.sin(a), 0, h - 1))
            c[py, px] = c[py, px] * 0.6 + np.array((0.8, 0.70, 0.52)) * 0.4
    return c * (0.975 + 0.04 * (noise(h, SIZE, h // 2, SIZE // 2) > 0.8))[..., None]


def _tiles(h, n, tone, grout, jitter):
    """n rows of glazed squares, each its own shade, their grout"""
    u, v = _uv(h)
    m = round(WIDE / (h / PXM / n))
    i, j = np.floor(u * m).astype(int), np.floor(v * n).astype(int)
    r = np.random.default_rng(7).random((n, m)).astype(np.float32)[j % n, i % m]
    fu, fv = np.abs(u * m - i - 0.5), np.abs(v * n - j - 0.5)
    c = mix(tone[0], tone[1], r if jitter else cloudy(h, SIZE, 2, 9, 3) * 0.6)
    c = c * (0.97 + 0.05 * r)[..., None]
    gleam = smooth(0.3, 0.0, np.hypot(u * m - i - 0.3, v * n - j - 0.72))
    c = mix(c, (1, 1, 1), gleam * (0.35 if n < 4 else 0.15))
    w = 0.5 - (1.1 / (h / n))
    return mix(c, grout, smooth(w - 0.02, w + 0.02, np.maximum(fu, fv)))


def _cloth(h):
    u, v = _uv(h)
    a = np.sin(u * SIZE * math.pi * 0.5) * np.sin(v * h * math.pi * 0.5)
    slub = noise(h, SIZE, h // 2, 40)
    c = np.ones((h, SIZE, 3), np.float32) * np.array((0.95, 0.945, 0.93), np.float32)
    return c * (0.94 + 0.045 * a + 0.05 * slub)[..., None]


def _paper(h):
    f = noise(h, SIZE, h // 2, 34) * 0.6 + noise(h, SIZE, h // 3, 90) * 0.4
    return mix((0.985, 0.965, 0.92), (0.93, 0.90, 0.83), smooth(0.5, 0.95, f) * 0.6)


def _kasuri(h):
    m = noise(h, SIZE, max(4, round(h / 10.5)), 176)
    return mix((0.17, 0.27, 0.51), (0.93, 0.93, 0.96), smooth(0.86, 0.93, m) * 0.88)


def _blossom(h):
    m = noise(h, SIZE, max(4, round(h / 8.5)), 118)
    c = mix((0.91, 0.63, 0.67), (0.985, 0.95, 0.9), smooth(0.8, 0.86, m) * 0.85)
    return mix(c, (0.93, 0.74, 0.42), smooth(0.95, 0.985, m) * 0.9)


def _heri(h):
    u, v = _uv(h)
    return np.ones((h, SIZE, 3), np.float32) * (0.82 + 0.18 * (np.sin(u * SIZE * math.pi / 3) * 0.5 + 0.5) * (np.abs(v - 0.5) < 0.42))[..., None]


# (each band: its height in pixels, painted by)
BANDS = [
    ("tatami", 150, _tatami), ("boards", 156, _boards), ("plaster", 144, _plaster), ("wood", 112, _wood),
    ("tiles", 128, lambda h: _tiles(h, 3, ((0.92, 0.955, 0.955), (0.85, 0.905, 0.915)), (0.7, 0.72, 0.71), False)),
    ("mosaic", 64, lambda h: _tiles(h, 6, ((0.62, 0.73, 0.79), (0.8, 0.83, 0.83)), (0.87, 0.87, 0.85), True)),
    ("cloth", 40, _cloth), ("paper", 40, _paper), ("kasuri", 64, _kasuri), ("blossom", 64, _blossom), ("heri", 12, _heri),
    ("white", 14, lambda h: np.ones((h, SIZE, 3), np.float32)),
]
BAND = {}                     # (name: its foot and its top in v, its height in metres)


def trim_sheet(name):
    img = np.zeros((SIZE, SIZE, 3), np.float32)
    y = 0
    for nm, h, draw in BANDS:
        c = np.clip(np.asarray(draw(h), np.float32), 0, 1)
        img[y:y + h] = c
        img[y + h:y + h + GAP] = c[-1:]
        BAND[nm] = ((y + 0.75) / SIZE, (y + h - 0.75) / SIZE, h / PXM)
        y += h + GAP
    assert y <= SIZE, y
    return image(name, img)


# ---------------------------------------------------------------------------------------------------- what things are made of
LOOK = {}                     # (a look's name: its band, its tint as linear light, how much larger its picture's laid)


def look(name, band, tint="#ffffff", scale=1.0):
    LOOK[name] = (band, lin(tint), scale)


MATS = {}                     # ("trim" and "print", and those of their own the game knows by name)
CELLS = {}                    # (the printed sheet's cells: x, y from its top left, w, h, in pixels of PRINT_SIZE)
PRINT_SIZE = 1024
GROUPS = {}                   # (each node's pieces)


def _rand(name):
    return random.Random(zlib.crc32(name.encode()))


def _link(name, bm, mats, group, smooth_=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for m in mats:
        me.materials.append(MATS[m])
    if smooth_ is not None:
        for p in me.polygons:
            p.use_smooth = smooth_(p)
    GROUPS.setdefault(group or "", []).append(o)
    return o


def _layers(bm):
    return bm.loops.layers.uv.verify(), (bm.loops.layers.float_color.get("Col") or bm.loops.layers.float_color.new("Col"))


def _own(mat):
    """a material of its own (glass, a screen): not on the sheet"""
    return mat not in LOOK


def _cuts(a, b, step=None, rows=None):
    """where a face from a to b is cut: at the whole room's own steps (so two pieces side by side are cut alike), none closer than a third of one"""
    out = {a, b}
    for s in (step, rows):
        if s and b - a > s * 1.02:
            k = math.ceil(a / s + 1e-6)
            while k * s < b - 1e-6:
                out.add(k * s)
                k += 1
    pts = sorted(out)
    if step:
        keep = [pts[0]]
        must = {round(k * rows, 6) for k in range(math.floor(a / rows), math.ceil(b / rows) + 1)} if rows and b - a > rows * 1.02 else set()
        for q in pts[1:-1]:
            if round(q, 6) in must or (q - keep[-1] > step * 0.34 and pts[-1] - q > step * 0.34):
                keep.append(q)
        pts = keep + [pts[-1]]
    return pts


SIDES = {"L": (0, -1), "R": (0, 1), "D": (1, -1), "U": (1, 1), "B": (2, -1), "F": (2, 1)}


def block(name, lo, hi, mat, tile=None, group=None, swap=False, along=None, no="", cell=None, tint=None):
    """a box from `lo` to `hi` (the game's frame), its grain along its longest side (or `along`: "x", "y", "z"); `no` the sides not made (L, R, D, U,
    B, F: -x, +x, -y, +y, -z, +z); `cell` how closely its faces are cut up for the shade to lie on them; `tint` over its look's"""
    own = _own(mat)
    band, col, scale = ("white", (1, 1, 1), 1.0) if own else LOOK[mat]
    if tint:
        col = lin(tint)
    v0, v1, bh = BAND[band]
    # (plain, or no picture of the sheet's: nothing to cut its faces into rows for)
    bh = 1e6 if band == "white" else bh * scale
    r = _rand(name)
    du, dv = r.random(), r.random()
    size = [hi[k] - lo[k] for k in range(3)]
    g = "xyz".index(along) if along else max(range(3), key=lambda k: size[k])
    bm = bmesh.new()
    uvl, cl = _layers(bm)
    for s, (n, sg) in SIDES.items():
        if s in no:
            continue
        ta, tb = [k for k in range(3) if k != n]
        ua, va = (ta, tb) if (ta == g or (tb != g and size[ta] >= size[tb])) else (tb, ta)
        if swap:
            ua, va = va, ua
        tall = size[va] > bh * 1.02
        us = _cuts(lo[ua], hi[ua], cell)
        vs = _cuts(lo[va], hi[va], cell, bh)
        grid = []
        for vv in vs:
            row = []
            for uu in us:
                c = [0.0, 0.0, 0.0]
                c[n], c[ua], c[va] = (hi if sg > 0 else lo)[n], uu, vv
                row.append(bm.verts.new(P(*c)))
            grid.append(row)
        room = max(0.0, bh - size[va]) * dv
        for j in range(len(vs) - 1):
            k = math.floor((vs[j] + vs[j + 1]) / 2 / bh)
            for i in range(len(us) - 1):
                f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
                f.normal_update()
                want = P(*[sg if q == n else 0 for q in range(3)])
                if f.normal.dot(want) < 0:
                    f.normal_flip()
                for lp in f.loops:
                    q = G(lp.vert.co)
                    if own:
                        lp[uvl].uv = (q[ua], q[va])
                    else:
                        t = 0.5 if band == "white" else q[va] / bh - k if tall else (q[va] - lo[va] + room) / bh
                        t = min(1.0, max(0.0, 1 - t if tall and k % 2 else t))
                        lp[uvl].uv = (q[ua] / (WIDE * scale) + du, v0 + (v1 - v0) * t)
                    lp[cl] = (*col, 1.0)
    return _link(name, bm, [mat if own else "trim"], group)


def _paint(bm, name, looks, tint=None):
    """the UVs and the tint of a piece's faces (looks[material_index]), each laid by the way it faces, its length along the band, fitted across it"""
    uvl, cl = _layers(bm)
    pts = [G(v.co) for v in bm.verts]
    lo, hi = [min(p[k] for p in pts) for k in range(3)], [max(p[k] for p in pts) for k in range(3)]
    size = [hi[k] - lo[k] for k in range(3)]
    r = _rand(name)
    du, dv = r.random(), r.random()
    bm.normal_update()
    for f in bm.faces:
        mat = looks[min(f.material_index, len(looks) - 1)]
        band, col, scale = ("white", (1, 1, 1), 1.0) if _own(mat) else LOOK[mat]
        if tint:
            col = lin(tint)
        v0, v1, bh = BAND[band]
        bh *= scale
        nn = G(f.normal)
        n = max(range(3), key=lambda k: abs(nn[k]))
        ta, tb = [k for k in range(3) if k != n]
        ua, va = (ta, tb) if size[ta] >= size[tb] else (tb, ta)
        fit = min(1.0, bh / max(size[va], 1e-6))
        room = max(0.0, bh - size[va] * fit) * dv
        for lp in f.loops:
            q = G(lp.vert.co)
            lp[uvl].uv = (q[ua], q[va]) if _own(mat) else (q[ua] / (WIDE * scale) + du, v0 + (v1 - v0) * min(1.0, max(0.0, ((q[va] - lo[va]) * fit + room) / bh)))
            lp[cl] = (*col, 1.0)


def soft(name, lo, hi, mat, r=0.02, tile=None, group=None, segs=2, bulge=0.0, tint=None, no=""):
    """a box with its edges rounded (a cushion, a pillow, a case), its top swelling `bulge` in the middle"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    c = (Vector(lo) + Vector(hi)) / 2
    s = Vector(hi) - Vector(lo)
    for v in bm.verts:
        v.co = P(c.x + v.co.x * s.x, c.y + v.co.y * s.y, c.z + v.co.z * s.z)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, min(s) * 0.45), segments=segs, profile=0.5, affect='EDGES')
    if bulge:
        top = max(v.co.z for v in bm.verts)
        for v in bm.verts:
            if v.co.z > top - 1e-4:
                kx = 1 - min(1, abs(v.co.x - c.x) / (s.x / 2))
                ky = 1 - min(1, abs(v.co.y + c.z) / (s.z / 2))
                v.co.z += bulge * kx * ky
    if "D" in no:
        low = min(v.co.z for v in bm.verts)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z < low + 1e-5 for v in f.verts)], context='FACES')
    _paint(bm, name, [mat], tint)
    return _link(name, bm, [mat if _own(mat) else "trim"], group, lambda p: True)


def lathe(name, x, y, z, prof, mat, segs=16, group=None, sx=1.0, sz=1.0, bands=None, tint=None, open_=False):
    """turned round the upright through (x, y, z): `prof` (radius, height) from the foot up; its ends closed in a ladder, not a fan (`open_`: left
    open); `sx`, `sz` its round drawn out across and along; `bands` a look for each band between the profile's points"""
    bm = bmesh.new()
    keys = list(dict.fromkeys(bands)) if bands else [mat]
    rings = [[bm.verts.new(P(x + r * sx * math.cos(2 * math.pi * k / segs), y + h, z + r * sz * math.sin(2 * math.pi * k / segs))) for k in range(segs)]
             for r, h in prof]
    for i in range(len(rings) - 1):
        for k in range(segs):
            k2 = (k + 1) % segs
            f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
            f.smooth = True
            if bands:
                f.material_index = keys.index(bands[i])
    if not open_:
        if prof[0][0] > 1e-4:
            ladder_fill(bm, list(reversed(rings[0])))
        if prof[-1][0] > 1e-4:
            ladder_fill(bm, rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _paint(bm, name, keys, tint)
    # (its bands' colours are in its points: one material)
    if not _own(keys[0]):
        for f in bm.faces:
            f.material_index = 0
    return _link(name, bm, [mat if _own(mat) else "trim"], group, None)


def tube(name, x, y, z0, z1, r, mat, segs=10, group=None, axis="z", tint=None):
    """a round lying along z from z0 to z1 about (x, y); `axis` "x": along x instead, about (y, z) = (y, x)"""
    bm = bmesh.new()
    if axis == "x":
        rings = [[bm.verts.new(P(xx, y + r * math.sin(2 * math.pi * k / segs), x + r * math.cos(2 * math.pi * k / segs))) for k in range(segs)] for xx in (z0, z1)]
    else:
        rings = [[bm.verts.new(P(x + r * math.cos(2 * math.pi * k / segs), y + r * math.sin(2 * math.pi * k / segs), zz)) for k in range(segs)] for zz in (z0, z1)]
    for k in range(segs):
        k2 = (k + 1) % segs
        bm.faces.new((rings[0][k], rings[0][k2], rings[1][k2], rings[1][k])).smooth = True
    ladder_fill(bm, list(reversed(rings[0])))
    ladder_fill(bm, rings[1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _paint(bm, name, [mat], tint)
    return _link(name, bm, [mat if _own(mat) else "trim"], group, None)


def pipe(name, pts, r, mat, segs=8, group=None, tint=None):
    """a bar bent along `pts` (the game's frame)"""
    bm = bmesh.new()
    ps = [P(*p) for p in pts]
    rings, side = [], None
    for i, p in enumerate(ps):
        d = ((ps[min(i + 1, len(ps) - 1)] - ps[max(i - 1, 0)])).normalized()
        if side is None:
            side = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized()
        side = (side - d * side.dot(d)).normalized()
        up = d.cross(side)
        rings.append([bm.verts.new(p + (side * math.cos(2 * math.pi * k / segs) + up * math.sin(2 * math.pi * k / segs)) * r) for k in range(segs)])
    for a, b in zip(rings, rings[1:]):
        for k in range(segs):
            bm.faces.new((a[k], a[(k + 1) % segs], b[(k + 1) % segs], b[k])).smooth = True
    ladder_fill(bm, list(reversed(rings[0])))
    ladder_fill(bm, rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _paint(bm, name, [mat], tint)
    return _link(name, bm, ["trim"], group, None)


def cloth(name, at, nu, nv, mat, group=None, tint=None, cell=None, thick=0.003):
    """a cloth as a grid: `at(i/nu, j/nv)` its point; seen from both sides: its back its own, `thick` behind it, a hem all round between the two (none: its back's never seen); `cell` a cell of
    the printed sheet over it. (Its back laid on its very face, the ink the game puts round it had no side to go out to and came through the cloth in black blots)"""
    bm = bmesh.new()
    uvl, cl = _layers(bm)
    band, col, scale = LOOK[mat]
    if tint:
        col = lin(tint)
    v0, v1, bh = BAND[band]
    e = 1e-3

    def out(i, j):
        a, b0, b1 = i / nu, max(0.0, j / nv - e), min(1.0, j / nv + e)
        return (P(*at(a + e, j / nv)) - P(*at(a - e, j / nv))).cross(P(*at(a, b1)) - P(*at(a, b0))).normalized()

    face = [[P(*at(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
    under = [[face[j][i] - out(i, j) * (thick or 0) for i in range(nu + 1)] for j in range(nv + 1)]
    for back in ((False, True) if thick else (False,)):
        g = [[bm.verts.new(c) for c in row] for row in (under if back else face)]
        for j in range(nv):
            for i in range(nu):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                f = bm.faces.new([g[b][a] for a, b in (reversed(q) if back else q)])
                f.smooth = True
                for lp, (a, b) in zip(f.loops, (list(reversed(q)) if back else q)):
                    if cell and not back:
                        lp[uvl].uv = _cell(cell, a / nu, b / nv)
                    else:
                        t = (b - j) if j % 2 == 0 else 1 - (b - j)
                        lp[uvl].uv = (a / nu * 0.2 + 0.1, v0 + (v1 - v0) * t)
                    lp[cl] = (*(((1, 1, 1)) if cell and not back else col), 1.0)
                f.material_index = 1 if cell and not back else 0
    # (the hem: round the four sides, face to back)
    n, m = nu, nv
    way = [[(i, 0) for i in range(n + 1)], [(n, j) for j in range(m + 1)], [(n - i, m) for i in range(n + 1)], [(0, m - j) for j in range(m + 1)]]
    for side in (way if thick else ()):
        if all((face[j][i] - face[side[0][1]][side[0][0]]).length < 1e-6 for i, j in side):
            continue
        for (i, j), (i2, j2) in zip(side, side[1:]):
            f = bm.faces.new([bm.verts.new(c) for c in (face[j2][i2], face[j][i], under[j][i], under[j2][i2])])
            for lp, (a, t) in zip(f.loops, (((i2 + j2) / 9, 0.6), ((i + j) / 9, 0.6), ((i + j) / 9, 0.4), ((i2 + j2) / 9, 0.4))):
                lp[uvl].uv = (a * 0.2 + 0.1, v0 + (v1 - v0) * t)
                lp[cl] = (*col, 1.0)
    return _link(name, bm, ["trim", "print"] if cell else ["trim"], group, None)


def _cell(cell, a, b):
    x, y, w, h = CELLS[cell]
    e = 0.6
    return ((x + e + (w - 2 * e) * a) / PRINT_SIZE, 1 - (y + h - e - (h - 2 * e) * b) / PRINT_SIZE)


def card(name, face, at, a, b, cell, group=None, flip=False, tint=None):
    """a face of the printed sheet's `cell`: facing `face` (as SIDES'), at `at` along that way, from a[0] to a[1] across (as seen, left to right) and
    b[0] to b[1] up (lying down, facing U: away from the one who reads it, who stands at its +z)"""
    n, sg = SIDES[face]
    bm = bmesh.new()
    uvl, cl = _layers(bm)
    pts = []
    for (s, t) in ((0, 0), (1, 0), (1, 1), (0, 1)):
        p, q = a[0] + (a[1] - a[0]) * s, b[0] + (b[1] - b[0]) * t
        c = {"F": (p, q, at), "B": (p, q, at), "L": (at, q, p), "R": (at, q, p), "U": (p, at, q), "D": (p, at, q)}[face]
        pts.append((bm.verts.new(P(*c)), s, t))
    f = bm.faces.new([p[0] for p in pts])
    f.normal_update()
    if f.normal.dot(P(*[sg if k == n else 0 for k in range(3)])) < 0:
        f.normal_flip()
    st = {p[0]: (p[1], p[2]) for p in pts}
    for lp in f.loops:
        s, t = st[lp.vert]
        lp[uvl].uv = _cell(cell, 1 - s if flip else s, t)
        lp[cl] = (*(lin(tint) if tint else (1, 1, 1)), 1.0)
    return _link(name, bm, ["print"], group)


def turned(o, about, ax, deg):
    """a piece turned about a point (the game's frame): `ax` "x", "y" or "z" there"""
    from mathutils import Matrix
    d = {"x": P(1, 0, 0), "y": P(0, 1, 0), "z": P(0, 0, 1)}[ax]
    c = P(*about)
    o.data.transform(Matrix.Translation(c) @ Matrix.Rotation(math.radians(deg), 4, d) @ Matrix.Translation(-c))
    o.data.update()
    return o


# ---------------------------------------------------------------------------------------------------- the shade
def shade(rays=40, reach=0.62, strength=0.8, skip=(), alone=(), warm=(1.0, 1.05, 1.1)):
    """the shade where walls meet, under what stands on the floor and round its feet, into every point's colour: how much of what it looks out on
    is something close by. `skip`: the nodes (their names' beginnings) neither throwing nor taking any; `alone`: those taking it, throwing it on none but their own"""
    def of(g, names):
        return any(g.startswith(n) for n in names)

    def add(into, objs):
        for o in objs:
            if any(m.name in ("DormGlass", "DormLampShade") for m in o.data.materials):
                continue
            n = len(into[0])
            into[0].extend(v.co.copy() for v in o.data.vertices)
            into[1].extend([i + n for i in p.vertices] for p in o.data.polygons)
        return into

    here = [o for g, os_ in GROUPS.items() if not of(g, skip) and not of(g, alone) for o in os_]
    base = add(([], []), here)
    sets = [(here, base)] + [(os_, add((list(base[0]), list(base[1])), os_)) for g, os_ in GROUPS.items() if of(g, alone) and not of(g, skip)]
    # (a round of ways out over the half sphere, more of them near straight out)
    dirs = []
    for i in range(rays):
        z = math.sqrt(1 - (i + 0.5) / rays)
        a, s = i * 2.399963, math.sqrt(1 - z * z)
        dirs.append((math.cos(a) * s, math.sin(a) * s, z))
    count = 0
    for objs, (verts, polys) in sets:
        cast, seen = BVHTree.FromPolygons(verts, polys).ray_cast, {}
        for o in objs:
            me = o.data
            if "Col" not in me.color_attributes:
                continue
            col = me.color_attributes["Col"].data
            for p in me.polygons:
                mid, big = p.center, p.area > 0.004
                for li in p.loop_indices:
                    v = me.vertices[me.loops[li].vertex_index]
                    co, nm = v.co, (v.normal if p.use_smooth else p.normal)
                    key = (round(co.x, 3), round(co.y, 3), round(co.z, 3), round(nm.x, 1), round(nm.y, 1), round(nm.z, 1))
                    k = seen.get(key)
                    if k is None:
                        # (a little in from the face's own corner, and off it: not in what it stands against)
                        q = co + (mid - co) * (min(0.4, 0.014 / max((mid - co).length, 1e-6)) if big else 0.3) + nm * 0.004
                        t1 = nm.cross(Vector((0, 0, 1)) if abs(nm.z) < 0.9 else Vector((1, 0, 0))).normalized()
                        t2 = nm.cross(t1)
                        occ = 0.0
                        for dx, dy, dz in dirs:
                            hit = cast(q, t1 * dx + t2 * dy + nm * dz, reach)
                            if hit[0] is not None:
                                occ += 1 - (hit[3] / reach) ** 0.7
                        k = seen[key] = occ / rays
                    c = col[li].color
                    col[li].color = tuple(c[i] * max(0.0, 1 - strength * min(1.0, k * w)) ** 1.35 for i, w in enumerate(warm)) + (1.0,)
        count += len(seen)
    print("SHADED_POINTS", count)


def joined(name, objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    return o


def pivot(o, at):
    """its own origin moved to `at` (the game's frame): a door's hinge, a lid's middle"""
    from mathutils import Matrix
    d = P(*at)
    o.data.transform(Matrix.Translation(-d))
    o.location = d
    return o
