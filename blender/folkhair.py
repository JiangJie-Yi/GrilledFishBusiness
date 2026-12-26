"""The customers' plain hairstyles, lock by lock (item 1856, the owner's 「有很多角色的造型感，跟模型可以再Optimization，Level 再提升些(吉他造型、髮型、服裝)，再不大幅提升
面數的情況下」, a shot of a man with short brown hair whose crown was a cap and two tufts). Built with the crew's hands (crewhair.py, item 1924): a head's hair one shut shell of
broad locks fanned from the crown's whorl, its own ends the fringe, the hair round the ears and the nape; what hangs, a lock at a time. (They were two balls cut by planes, one over
the other, and a few cones.) folk.py lays the strands' picture on them by where they are, as on the rest.

Everything in three's frame from the head's middle (crewhair.Head). Each style: a list of objects for folk.py's style().
"""
import math

import bmesh
from mathutils import Vector

import crewhair
from crewhair import LOCKS, Head, crown, ladder_fill

#: where the locks meet round a head (bearings from the front toward her left): a woman's fringe swept two ways from a parting, a man's points along his brow, a child's fringe cut across
PART_W = (-62, -38, -12, 14, 38, 62, 96, 134, 170, 206, 244)
PART_M = (-66, -42, -20, 6, 30, 58, 96, 134, 172, 208, 244)
PART_K = (-60, -36, -12, 12, 36, 60, 96, 134, 172, 208, 244)


def _side(b):
    return abs((b + 180) % 360 - 180)


def _fall(b, m, rows):
    """an edge from `rows`: (bearing from the front, how high where two locks meet, how high at a lock's middle)"""
    b = _side(b)
    for (a, s0, t0), (c, s1, t1) in zip(rows, rows[1:]):
        if b <= c:
            k = (b - a) / (c - a)
            return (t0 + (t1 - t0) * k) if m else (s0 + (s1 - s0) * k)
    return rows[-1][2 if m else 1]


# (over the eyes, at the temple, over the ear, behind it, the nape)
MEN = ((0, 0.102, 0.070), (40, 0.088, 0.058), (62, 0.050, 0.022), (84, 0.052, 0.046), (104, 0.030, 0.010), (126, -0.070, -0.100), (180, -0.098, -0.126))
WOMEN = ((0, 0.094, 0.060), (30, 0.080, 0.044), (52, 0.040, 0.004), (74, 0.030, 0.006), (98, 0.010, -0.014), (124, -0.080, -0.104), (180, -0.104, -0.128))
KIDS = ((0, 0.066, 0.052), (40, 0.060, 0.044), (60, 0.030, 0.002), (82, 0.034, 0.022), (104, 0.004, -0.020), (126, -0.086, -0.110), (180, -0.106, -0.126))


def _seams(me):
    """where two locks of a shell meet, a crease down it, so each lock's its own round (told by the picture's own lines between locks, as crewhair lays them: before folk.py lays its own)"""
    if not me.uv_layers:
        return
    uv = me.uv_layers[0].data
    sharp = set()
    for f in me.polygons:
        n = len(f.loop_indices)
        for i, li in enumerate(f.loop_indices):
            a, b = uv[li].uv, uv[f.loop_indices[(i + 1) % n]].uv
            if abs(a.x - b.x) < 1e-5 and abs(a.y - b.y) > 1e-4 and abs(a.x * crewhair.LOCKS - round(a.x * crewhair.LOCKS)) < 1e-3:
                sharp.add(me.loops[li].edge_index)
    for e in sharp:
        me.edges[e].use_edge_sharp = True


def _strands(o, C):
    """the strands' picture (folk.py's: 36 painted locks round its lower half, the sheen by how high on the head) laid along these locks, three painted ones to each: up a shell by its height
    on the head, down a hanging lock by its own length. Marked as its own, for folk.py to leave (it lays the rest by where they are)"""
    me = o.data
    if not me.uv_layers:
        return
    uv, shell = me.uv_layers[0].data, o.name.startswith(('BossHairTop', 'BossHair.')) or o.name == 'BossHair'
    for lp in me.loops:
        x, y = uv[lp.index].uv
        if shell:
            v = me.vertices[lp.vertex_index].co
            y = (math.asin(max(-1.0, min(1.0, (Vector((v.x, v.z, -v.y)) - C).normalized().y))) + math.pi / 2) / math.pi
        uv[lp.index].uv = (x * crewhair.LOCKS * 3 / 36, 0.5 * y)
    a = me.attributes.new('own_uv', 'INT', 'FACE')
    a.data.foreach_set('value', [1] * len(me.polygons))


class Folk(Head):
    """a customer's head: its pieces kept in a list as they're made, for folk.py to join"""

    def __init__(self, C, R, P, mats, keep):
        self.made = []

        def fin(o, name, mat, smooth):
            o.data.materials.clear()
            o.data.materials.append(mat)
            for p in o.data.polygons:
                p.use_smooth = smooth
            _seams(o.data)
            keep(o)
            self.made.append(o)
            return o
        super().__init__(C, R, P, fin, mats)

    def locks(self, *todo):
        bm = bmesh.new()
        for path, wide, thick, pick in todo:
            self.lock(bm, path, wide, thick, pick)
        self._mesh('locks', bm, 'hair')


def _ball(H, name, c, r, n=10, lat=(-52, -14, 24, 58), mat='hair'):
    """a bun: a ball of `r` (across, up, out) about `c`, its strands wound round it, shut by rows of four-sided faces"""
    bm = bmesh.new()
    c = Vector(c)
    rows = [[H._v(bm, c + Vector((r[0] * math.cos(math.radians(t)) * math.sin(2 * math.pi * i / n), r[1] * math.sin(math.radians(t)), r[2] * math.cos(math.radians(t)) * math.cos(2 * math.pi * i / n))))
             for i in range(n)] for t in lat]
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    ladder_fill(bm, rows[0])
    ladder_fill(bm, rows[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.calc_center_median() - Vector(H.P(*(H.C + c)))).dot(f.normal) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    H._mesh(name, bm, mat)


def _tie(H, q, along, r=0.036, n=6):
    """a hair tie: a ring of six sides round a tail at `q`, the tail going `along`"""
    bm = bmesh.new()
    t = Vector(along).normalized()
    o = Vector((0, 1, 0)) if abs(t.y) < 0.8 else Vector((0, 0, 1))
    o = (o - t * o.dot(t)).normalized()
    s = o.cross(t)
    rings = [[H._v(bm, Vector(q) + t * d + (s * math.cos(2 * math.pi * i / n) + o * math.sin(2 * math.pi * i / n)) * r * k) for i in range(n)] for d, k in ((-0.014, 0.84), (0.0, 1.1), (0.014, 0.88))]
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.calc_center_median() - Vector(H.P(*(H.C + Vector(q))))).dot(f.normal) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    H._mesh('tie', bm, 'cord')


def _temples(H):
    """the lock in front of each of a woman's ears, lying on her cheek down to her jaw"""
    H.locks(*[([H.on(s * 60, 0.10, 0.002), H.on(s * 62, 0.0, 0.012), H.on(s * 61, -0.08, 0.012), H.on(s * 55, -0.165, 0.003)], [0.06, 0.066, 0.05], [0.012, 0.015, 0.013], 2 if s > 0 else 7) for s in (-1, 1)])


def _ears(H, y=-0.055):
    """a man's point of hair in front of each ear"""
    H.locks(*[([H.on(s * 76, 0.10, 0.004), H.on(s * 76, 0.02, 0.013), H.on(s * 75, y, 0.004)], [0.044, 0.036], [0.013, 0.014], 2 if s > 0 else 7) for s in (-1, 1)])


def crop(H):
    """a man's short hair: points along his brow, clear of his ears, close at the nape"""
    crown(H, PART_M, lambda b, m: _fall(b, m, MEN), 0.019, 0.010, turn=52)
    _ears(H)


def part(H):
    """a man's hair parted on his left and combed over: two broad flat waves from the parting across his brow, the short side lying the other way"""
    rows = ((0, 0.132, 0.118), (34, 0.124, 0.112)) + MEN[2:]
    crown(H, PART_M, lambda b, m: _fall(b, m, rows), 0.016, 0.008, turn=16)
    p = lambda b, d, o: H.crown(b, d, H.R + o)
    H.locks(([p(44, 20, 0.014), p(18, 34, 0.034), p(-18, 46, 0.036), p(-46, 58, 0.030), H.on(-66, 0.085, 0.018)], [0.10, 0.14, 0.135, 0.09], [0.012, 0.015, 0.015, 0.012], 6),
            ([p(40, 38, 0.016), p(20, 50, 0.038), H.on(-6, 0.158, 0.040), H.on(-34, 0.108, 0.032), H.on(-54, 0.050, 0.016)], [0.10, 0.13, 0.125, 0.082], [0.012, 0.016, 0.016, 0.012], 4))
    _ears(H, -0.06)


def kid(H):
    """a schoolchild's: a straight fringe, over the tips of the ears, short at the nape"""
    crown(H, PART_K, lambda b, m: _fall(b, m, KIDS), 0.018, 0.008, turn=34)
    H.locks(*[([H.on(s * 66, 0.08, 0.004), H.on(s * 67, -0.01, 0.014), H.on(s * 65, -0.085, 0.004)], [0.046, 0.038], [0.014, 0.015], 2 if s > 0 else 7) for s in (-1, 1)])


def _let(H, how):
    """the ends of what was just made moved: `how` (bearing, how high, how far from the axis) -> where to, in the same; none: left"""
    for v in H.made[-1].data.vertices:
        q = Vector((v.co.x, v.co.z, -v.co.y)) - H.C
        to = how(math.degrees(math.atan2(q.x, q.z)), q.y, math.hypot(q.x, q.z))
        if to:
            v.co = Vector(H.P(*(H.at(*to) + H.C)))


# (closer to her neck than the crew's, below her ears: a raincoat's hood goes up over it (game/guests/hoodFit))
_SLIM = lambda b, y, r: (b, y, r * (1 - 0.06 * min(1.0, (-0.045 - y) / 0.1))) if y < -0.045 and abs(b) > 40 else None

# (out over the ear under it: its tip came through where two locks meet)
_EAR = lambda b, y, r: (b, y, max(r, 0.313)) if 74 < abs(b) < 112 and -0.08 < y < 0.06 else None


def bob(H):
    """to her jaw all round, curving in: the crew's women's own (crewhair.mane), and the short lock inside each long one"""
    crewhair.mane(H, False, 0.022)
    # (its ends turned in at the jaw)
    _let(H, lambda b, y, r: (b, y, r * (1 - 0.15 * min(1.0, (-0.06 - y) / 0.14))) if y < -0.06 and abs(b) > 40 else None)
    _let(H, _EAR)
    bm = bmesh.new()
    crewhair.strays(H, bm)
    H._mesh('strays', bm, 'hair')


def _lining(H, off):
    """what's seen of long hair from in front, past her neck: its inside, the hair's own colour in its shade (it was open to the back of its ink line: black)"""
    bm = bmesh.new()
    L = bm.loops.layers.uv.verify()
    at = {}
    q = lambda v: Vector((v.co.x, v.co.z, -v.co.y)) - H.C
    back = [q(v) for v in H.made[0].data.vertices]
    back = [(math.degrees(math.atan2(c.x, c.z)), c.y, math.hypot(c.x, c.z)) for c in back]
    bearings = (98, 126, 153, 180, 207, 234, 262)
    for i, a in enumerate(bearings):
        near = [(y, r) for b, y, r in back if abs((b - a + 180) % 360 - 180) < 16 and y < -0.05]
        low = min(y for y, _ in near) + 0.05
        for k, y in enumerate((-0.10, (low - 0.10) / 2, low)):
            r = min([r for yy, r in near if abs(yy - y) < 0.07] or [r for _, r in near])
            at[(i, k)] = bm.verts.new(H.P(*(H.C + H.at(a, y, r - off))))
    for i in range(len(bearings) - 1):
        for k in range(2):
            f = bm.faces.new((at[(i, k)], at[(i, k + 1)], at[(i + 1, k + 1)], at[(i + 1, k)]))
            for lp, (u, v) in zip(f.loops, ((0.1, 0.16), (0.1, 0.1), (0.9, 0.1), (0.9, 0.16))):
                lp[L].uv = ((i % LOCKS + u) / LOCKS, v)
    bm.normal_update()
    f = next(iter(bm.faces))
    c = f.calc_center_median() - Vector(H.P(*H.C))
    if f.normal.x * c.x + f.normal.y * c.y > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    H._mesh('lining', bm, 'hair')


def long(H):
    """down her back past her shoulders and in front of each, over the shoulder no longer than her jaw: the bob's own sheet of locks, its ends let down"""
    crewhair.mane(H, False, 0.022)
    _let(H, _SLIM)
    _let(H, _EAR)

    def down(b, y, r):
        # (its ends and what's turned in under them, the rows above them left)
        if y > -0.17 or abs(b) < 40:
            return None
        return (b, y - 0.10, r + 0.008) if abs(b) < 66 else None if abs(b) < 92 else (b, y - 0.225, r - 0.026)
    _let(H, down)
    _lining(H, 0.02)


def _up(H, turn=40):
    """a woman's hair drawn back off her neck: her fringe, her temples' locks, the rest close to the head"""
    crown(H, PART_W, lambda b, m: _fall(b, m, WOMEN), 0.017, 0.008, turn=turn)
    _temples(H)


def bun_high(H):
    _up(H)
    _ball(H, 'bun', (0, 0.282, -0.08), (0.105, 0.078, 0.1))
    H.locks(([Vector((0.09, 0.252, -0.015)), Vector((0.02, 0.304, 0.025)), Vector((-0.07, 0.302, 0.003)), Vector((-0.115, 0.258, -0.065))], [0.03, 0.036, 0.03], [0.02, 0.024, 0.02], 5))


def bun_low(H):
    _up(H, 26)
    _ball(H, 'bun', (0, -0.085, -0.292), (0.088, 0.078, 0.066))
    H.locks(([Vector((0.084, -0.052, -0.268)), Vector((0.028, -0.006, -0.334)), Vector((-0.048, -0.02, -0.341)), Vector((-0.09, -0.09, -0.284))], [0.028, 0.034, 0.028], [0.02, 0.022, 0.018], 5))


def pony(H):
    """gathered high behind and tied in red, the tail out and down past her nape in three locks"""
    _up(H)
    b = lambda a, y, r: H.at(180 + a, y, r)
    H.locks(([b(0, 0.166, 0.215), b(0, 0.180, 0.300), b(1, 0.122, 0.358), b(2, 0.0, 0.372), b(2, -0.13, 0.344), b(3, -0.235, 0.304)], [0.05, 0.088, 0.13, 0.13, 0.09], [0.05, 0.066, 0.072, 0.064, 0.046], 4),
            ([b(5, 0.156, 0.285), b(12, 0.088, 0.346), b(13, -0.045, 0.354), b(9, -0.18, 0.322)], [0.06, 0.092, 0.075], [0.036, 0.046, 0.036], 7),
            ([b(-5, 0.156, 0.285), b(-11, 0.078, 0.344), b(-11, -0.07, 0.348), b(-6, -0.205, 0.316)], [0.06, 0.088, 0.07], [0.036, 0.044, 0.034], 1))
    _tie(H, b(0, 0.176, 0.268), (0, 0.18, -1), 0.04)


def _wave(H, top, tall, cuts, how):
    """what hangs below `top` of what was just made, cut across `cuts` times wherever it's in pieces taller than `tall`, and moved: `how` as _let's"""
    me = H.made[-1].data
    q = lambda v: Vector((v.co.x, v.co.z, -v.co.y)) - H.C
    bm = bmesh.new()
    bm.from_mesh(me)
    tallest = [e for e in bm.edges if min(q(v).y for v in e.verts) < top - tall * 0.6 and abs(q(e.verts[0]).y - q(e.verts[1]).y) > tall]
    bmesh.ops.subdivide_edges(bm, edges=tallest, cuts=cuts, use_grid_fill=True)
    bm.to_mesh(me)
    bm.free()
    _let(H, how)


def gyaru(H):
    """the Shibuya girl's (item 1926, the owner's 「涉谷辣妹的頭髮這樣不行，要再美化一下」: a chain of cones hung behind each ear, a carved tooth from the side): full at the crown, her fringe swept
    to one side, and all of it long and in big loose waves: in front over each shoulder, behind down her back, each lock in and out and its end turned out"""
    crewhair.mane(H, False, 0.032)
    _let(H, _EAR)

    def swept(b, y, r):
        # (from a parting on her right, up off her brow there and lower and lower to her left, every tip swung that way)
        if abs(b) > (49 if b > 0 and r > 0.285 else 46) or not 0.035 < y < 0.15:
            return None
        k, tip = min(1.0, max(0.0, (b + 40) / 80)), min(1.0, max(0.0, (0.135 - y) / 0.05))
        return (b + 9 * tip * (1 - 0.8 * max(0.0, (b - 30) / 18)), y + tip * (0.034 - (0.074 if b < 44 else 0.092) * k), r + 0.012 * tip)
    _let(H, swept)
    # (parted at each ear, her hoops hung in the opening)
    _let(H, lambda b, y, r: (b, 0.10 + (y - 0.10) * 0.36, r) if 78 < abs(b) < 91 and y < 0.09 else None)

    def down(b, y, r):
        if y > -0.17 or abs(b) < 40:
            return None
        return (b, y - 0.15, r + 0.012) if abs(b) < 66 else None if abs(b) < 92 else (b, y - 0.26, r + 0.004)
    _let(H, down)

    def wave(b, y, r):
        if y > -0.075 or abs(b) < 40:
            return None
        t = (-0.075 - y) / 0.155
        w = math.sin(t * math.pi)
        end = max(0.0, (-0.36 - y) / 0.12) if abs(b) >= 92 else max(0.0, (-0.29 - y) / 0.1)
        return (b + 8 * math.sin(t * math.pi + 0.9) * (1 if b > 0 else -1), y, r + 0.029 * w * min(1.0, t * 2) + 0.038 * min(1.0, end))
    _wave(H, -0.075, 0.13, 3, wave)
    _lining(H, 0.022)


def twin(H):
    """a tail high behind each ear, tied in red (the schoolgirl's, the maid's): out from the head and down past her jaw in three locks, their ends curving out (item 1926: they were a cone
    each, like a pair of horns)"""
    _up(H)
    for s in (-1, 1):
        at = lambda a, y, r: H.at(s * a, y, r)
        H.locks(([at(108, 0.128, 0.225), at(107, 0.158, 0.308), at(104, 0.112, 0.376), at(102, -0.005, 0.392), at(103, -0.125, 0.366), at(104, -0.232, 0.392)], [0.05, 0.088, 0.124, 0.124, 0.084], [0.05, 0.066, 0.07, 0.062, 0.044], 4),
                ([at(103, 0.142, 0.302), at(94, 0.078, 0.358), at(91, -0.045, 0.364), at(95, -0.172, 0.356)], [0.058, 0.086, 0.07], [0.036, 0.044, 0.034], 7),
                ([at(113, 0.142, 0.300), at(117, 0.070, 0.352), at(116, -0.070, 0.356), at(111, -0.198, 0.362)], [0.058, 0.084, 0.068], [0.036, 0.042, 0.032], 1))
        _tie(H, at(107.5, 0.148, 0.276), at(107, 0.158, 0.308) - at(108, 0.128, 0.225), 0.04)


#: a spiky head's points: which lock of PART_M's, which row of the crown's, how far out of it and how many degrees up from there, and round
POINTS = ((0, 2, 0.080, 10, -12), (1, 1, 0.105, 4, -14), (2, 2, 0.095, 20, -13), (3, 0, 0.115, 2, 0), (4, 1, 0.105, 2, -12), (5, 2, 0.085, 10, -8), (6, 1, 0.100, 2, -4), (7, 2, 0.085, 10, -4), (7, 4, 0.034, -3, -6), (8, 0, 0.100, 0, 0), (9, 1, 0.100, 2, -6), (9, 4, 0.034, -3, -4), (10, 2, 0.080, 10, -8))


def spiky(H):
    """a boy's hair stood out in points (the schoolboy's, the student's, the band's): a crop, every lock of it drawn up off his head to a point, turn about nearer the crown and further down
    (item 1926: thorns stuck on a ball)"""
    crown(H, PART_M, lambda b, m: _fall(b, m, MEN), 0.019, 0.010, rows=(14, 32, 52, 67), turn=30)
    n, at = 2 * len(PART_M), H.made[-1].data.vertices
    for lock, row, out, up, turn in POINTS:
        v = at[row * n + 2 * lock + 1]
        q = Vector((v.co.x, v.co.z, -v.co.y)) - H.C
        r, b, t = q.length + out, math.degrees(math.atan2(q.x, q.z)) + turn, math.radians(max(4, math.degrees(math.acos(q.y / q.length)) - up))
        v.co = Vector(H.P(*(H.C + H.at(b, r * math.cos(t), r * math.sin(t)))))
    _ears(H)


# ===================================================================== item 1946: the new customers' (the shrine maiden's, the girl's, the florist's, the monk's, the wrestler's)
#: a fringe cut straight across, the sides over the ears, the back to the nape (a shrine maiden's, a little girl's)
HIME = ((0, 0.060, 0.054), (44, 0.058, 0.052), (58, 0.034, 0.016), (74, 0.028, 0.004), (98, 0.004, -0.016), (124, -0.080, -0.100), (180, -0.106, -0.124))
GIRLS = ((0, 0.072, 0.052), (38, 0.066, 0.046), (56, 0.036, 0.006), (76, 0.026, 0.008), (98, 0.000, -0.020), (124, -0.086, -0.106), (180, -0.104, -0.120))


def _run(H, name, path, wide, thick, pick, n=6, tip=False, face=None, mat='hair', v=(0.9, 0.1), shut=True):
    """a length of hair along `path`, `wide` across and `thick` through at each point, `n` sides round, its foot cut across (or drawn in: `tip`); not `shut`: its
    ends open, in what hides them"""
    bm = bmesh.new()
    L = bm.loops.layers.uv.new('UVMap')
    rows = []
    for i, q in enumerate(path):
        t = (path[min(len(path) - 1, i + 1)] - path[max(0, i - 1)]).normalized()
        o = face or Vector((q.x, max(0.0, q.y) * 0.4, q.z))
        o = (o - t * o.dot(t)).normalized()
        s = o.cross(t).normalized()
        k = 0.35 if tip and i == len(path) - 1 else 1.0
        rows.append([H._v(bm, q + s * (math.cos(2 * math.pi * (j + 0.5) / n) * wide[i] / 2 * k) + o * (math.sin(2 * math.pi * (j + 0.5) / n) * thick[i] / 2 * k)) for j in range(n)])
    for i in range(len(rows) - 1):
        va, vb = [v[0] + (v[1] - v[0]) * x / (len(rows) - 1) for x in (i, i + 1)]
        for j in range(n):
            f = bm.faces.new((rows[i][j], rows[i + 1][j], rows[i + 1][(j + 1) % n], rows[i][(j + 1) % n]))
            a, b = abs(j / n - 0.5) * 2, abs((j + 1) / n - 0.5) * 2
            for lp, (u, w) in zip(f.loops, ((a, va), (a, vb), (b, vb), (b, va))):
                lp[L].uv = ((pick % LOCKS + 0.06 + 0.88 * u) / LOCKS, w)
    for r, w in ((rows[0], v[0]), (rows[-1], v[1])) if shut else ():
        for f in ladder_fill(bm, r):
            for lp in f.loops:
                lp[L].uv = ((pick % LOCKS + 0.5) / LOCKS, w)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if not shut:
        # (which way is out, with nothing at its ends to tell: away from its own middle at one face)
        f = next(iter(bm.faces))
        if (f.calc_center_median() - Vector(H.P(*(H.C + path[0].lerp(path[1], 0.5))))).dot(f.normal) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    H._mesh(name, bm, mat)


def _braid(H, path, r, pick, lobes=4, n=6, shut=True):
    """a plait along `path`: lobe after lobe, each full at its middle and drawn in where the next crosses it"""
    m = lobes * 2
    at = []
    for i in range(m + 1):
        x = i / m * (len(path) - 1)
        k = min(len(path) - 2, int(x))
        at.append(path[k].lerp(path[k + 1], x - k))
    k = [0.62 if i % 2 == 0 else 1.0 - 0.10 * i / m for i in range(m + 1)]
    _run(H, 'braid', at, [r * 2 * q for q in k], [r * 1.8 * q for q in k], pick, n=n, shut=shut)


def _wrap(H, q, along, r, h, mat, n=6):
    """something wound round a tail at `q`: paper, a cord"""
    bm = bmesh.new()
    t = Vector(along).normalized()
    o = Vector((0, 0, -1))
    o = (o - t * o.dot(t)).normalized()
    s = o.cross(t)
    rings = [[H._v(bm, Vector(q) + t * d + s * (math.cos(2 * math.pi * (i + 0.5) / n) * r[0]) + o * (math.sin(2 * math.pi * (i + 0.5) / n) * r[1])) for i in range(n)] for d in (-h / 2, h / 2)]
    for i in range(n):
        bm.faces.new((rings[0][i], rings[1][i], rings[1][(i + 1) % n], rings[0][(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.calc_center_median() - Vector(H.P(*(H.C + Vector(q))))).dot(f.normal) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    H._mesh('wrap', bm, mat)


def hime(H):
    """a shrine maiden's: her fringe and the locks on her cheeks cut straight across, the rest long and straight down her back, wound at the nape with white paper and a red cord"""
    crown(H, PART_K, lambda b, m: _fall(b, m, HIME), 0.021, 0.005, turn=30)
    for s in (-1, 1):
        _run(H, 'cheek', [H.on(s * 62, 0.10, 0.004), H.on(s * 63, 0.0, 0.016), H.on(s * 61, -0.09, 0.018), H.on(s * 57, -0.170, 0.012)], [0.070, 0.082, 0.080, 0.076], [0.022, 0.030, 0.030, 0.024], 2 if s > 0 else 7)
    b = lambda a, y, r: H.at(180 + a, y, r)
    _run(H, 'tail', [b(0, 0.00, 0.268), b(0, -0.115, 0.280), b(0, -0.205, 0.262), b(0, -0.265, 0.268), b(0, -0.370, 0.296), b(0, -0.485, 0.306)], [0.30, 0.225, 0.088, 0.088, 0.150, 0.158], [0.06, 0.066, 0.056, 0.052, 0.046, 0.030], 4)
    _wrap(H, b(0, -0.235, 0.265), (0, -1, -0.08), (0.050, 0.034), 0.056, 'paper')
    for y in (-0.222, -0.248):
        _wrap(H, b(0, y, 0.265), (0, -1, -0.08), (0.054, 0.038), 0.010, 'cord')


def pigtails(H):
    """a little girl's: parted behind into two short plaits over her shoulders, a red bobble on the end of each"""
    crown(H, PART_K, lambda b, m: _fall(b, m, GIRLS), 0.018, 0.008, turn=34)
    H.locks(*[([H.on(s * 64, 0.08, 0.004), H.on(s * 65, -0.01, 0.014), H.on(s * 63, -0.095, 0.004)], [0.046, 0.038], [0.014, 0.015], 2 if s > 0 else 7) for s in (-1, 1)])
    for s in (-1, 1):
        at = lambda a, y, r: H.at(s * a, y, r)
        _braid(H, [at(126, -0.080, 0.262), at(112, -0.150, 0.322), at(103, -0.245, 0.352), at(101, -0.350, 0.352)], 0.039, 3 if s > 0 else 8, lobes=3, n=5, shut=False)
        for a, y, r, k in ((101, -0.352, 0.352, 1.0),):
            _ball(H, 'bobble', at(a, y, r), (0.027 * k, 0.025 * k, 0.027 * k), n=6, lat=(-40, 40), mat='cord')


def side_plait(H):
    """a florist's: drawn back loosely, one thick plait forward over her left shoulder"""
    _up(H, 26)
    _braid(H, [H.at(158, -0.075, 0.250), H.at(118, -0.165, 0.312), H.at(76, -0.232, 0.318), H.at(54, -0.305, 0.300), H.at(47, -0.405, 0.296)], 0.048, 5, lobes=5)
    _wrap(H, H.at(47, -0.398, 0.296), (0, -1, 0), (0.033, 0.030), 0.018, 'cord')
    _run(H, 'end', [H.at(47, -0.400, 0.296), H.at(46, -0.430, 0.300), H.at(45, -0.462, 0.298)], [0.050, 0.066, 0.040], [0.040, 0.050, 0.024], 5, tip=True)


def shaven(H, head):
    """a monk's: his head shaved, the shadow of it where hair would be: the head's own faces (`head`: its meshes) over a line from his brow round over the ears to the nape, a hair's breadth off"""
    bm = bmesh.new()
    for o in head:
        have = set(bm.verts)
        bm.from_mesh(o.data)
        bmesh.ops.transform(bm, matrix=o.matrix_world, verts=[v for v in bm.verts if v not in have])
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    co, no = Vector(H.P(*(H.C + Vector((0, 0.030, 0))))), Vector(H.P(0, 1, -0.553)).normalized()
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_inner=True)
    # (the ball alone: not the ears)
    c = Vector(H.P(*H.C))
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if max((v.co - c).length for v in f.verts) > H.R + 0.002], context='FACES')
    for v in bm.verts:
        v.co = c + (v.co - c) * (1 + 0.0022 / H.R)
    H._mesh('scalp', bm, 'scalp')


SLICK = ((0, 0.146, 0.138), (40, 0.132, 0.120), (62, 0.052, 0.030), (84, 0.050, 0.044), (104, 0.022, 0.000), (126, -0.072, -0.096), (180, -0.092, -0.110))


def topknot(H):
    """a wrestler's: oiled and drawn back smooth and full off his brow, tied on the crown, the knot folded forward over it"""
    crown(H, PART_M, lambda b, m: _fall(b, m, SLICK), 0.024, 0.004, turn=6)
    _ears(H, -0.02)
    up = lambda y, z: Vector((0.0, y, z))
    _run(H, 'knot', [up(0.268, -0.158), up(0.330, -0.120), up(0.350, -0.040), up(0.334, 0.046), up(0.316, 0.086)], [0.062, 0.070, 0.080, 0.104, 0.110], [0.050, 0.050, 0.044, 0.036, 0.022], 6, face=Vector((0, 1, 0)))
    _wrap(H, up(0.331, -0.118), (0, 0.5, 1), (0.040, 0.030), 0.018, 'paper')


STYLES = {'twin': twin, 'spiky': spiky, 'crop': crop, 'part': part, 'kid': kid, 'bob': bob, 'long': long, 'bunHigh': bun_high, 'bunLow': bun_low, 'pony': pony, 'gyaru': gyaru, 'hime': hime, 'pigtails': pigtails, 'sidePlait': side_plait,
          'shaven': shaven, 'topknot': topknot}


def make(name, C, R, P, hair, red, keep, paper=None, scalp=None, head=None):
    """the pieces of one style (`keep`: folk.py's list of parts; `paper`, `scalp`: a wound paper's white, a shaved head's skin; `head`: the head's meshes)"""
    H = Folk(C, R, P, {'hair': hair, 'cord': red, 'paper': paper, 'scalp': scalp}, keep)
    STYLES[name](H, *([head] if name == 'shaven' else []))
    for o in H.made:
        _strands(o, C)
    return H.made
