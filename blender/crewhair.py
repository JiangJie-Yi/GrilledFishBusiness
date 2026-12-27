"""The crew's hair, lock by lock, as their portraits wear it (item 1924, the owner's 「模型要有髮片符合SVG」, a shot of a woman cook whose
portrait has a fringe, long locks round her face and a tail tied in red, and whose figure had a cap and nothing under it).

What each has is read off ui/art/Avatar.tsx (its 48-unit picture: 1 unit = 2.18 cm here, a head's middle at (24, 20.8)):
- a woman: hair to her jaw round the back and sides (BACK_F), a long lock down each side of her face curving in under it, a shorter one inside
  it (LOCK_F). Under a cook's cap her fringe swept two ways from a parting (the cap's path), under the stock keeper's band the same; the floor's,
  the till's and the manager's own crown in broad locks fanned from its top, the fringe their ends (CROWN_W, STRANDS_W), a full bun on it and a
  red comb before that. The cap's and the band's gathered low, the tail forward over her left shoulder, tied in red (TAIL)
- a man: two points of hair down in front of each ear (SIDES); with a band or bare-headed, his crown's locks and their points along his brow
  (CROWN)
- (item 2029) a part-timer: a dotted bandana folded into a band; a young man's hair standing up behind, as he slept on it, a young woman's in a high tail behind,
  tied in yellow (portraits' TUFT, HIGH_TAIL)

Shapes: each a few quads, no fan into a point of more than four; a lock is a blade thick at its middle, thin at its edges, shut underneath
where it hangs free, standing a little off what it lies on, so the game's ink goes round it as the portrait's line does. All of it is painted
from one picture (picture()): eleven locks side by side, each a lock's own shade, strands and sheen; a lock takes one of them whole.

Everything in three's frame (x her left, y up, z the way she faces), from the head's middle; blender/boss.py puts it on.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

from common import hair_picture, ladder_fill

#: how many locks are painted side by side across the picture
LOCKS = 11
PIC = (512, 256)


def picture():
    """the hair's shade (rows from the bottom), light, for the game to colour, and its relief, for its normals"""
    sh, ht = hair_picture(PIC[0], PIC[1], locks=LOCKS, wave=0.03, waves=3, seed=8, sheen=0.6, scatter=1.0)
    # (each lock a shade of its own, the grooves between them drawn in: the portrait's strand lines)
    u = (np.arange(PIC[0]) + 0.5) / PIC[0] * LOCKS
    f = u - np.floor(u)
    groove = np.clip(1 - np.minimum(f, 1 - f) / 0.07, 0, 1)[None, :]
    own = 1 + 0.05 * np.sin(np.floor(u) * 2.4)[None, :]
    sh = np.clip(sh * own * (1 - 0.42 * groove), 0, 1.2) / 1.12
    return np.clip(sh, 0, 1).astype(np.float32), ht


class Head:
    """one head to dress: its middle `C`, its radius `R`; `P` a point from three's frame to Blender's, `fin` boss.py's (names a piece, gives it
    its material, keeps it), `mats`: 'hair' and 'cord' (the comb's and the tie's red)"""

    def __init__(self, C, R, P, fin, mats):
        self.C, self.R, self.P, self.fin, self.mats = C, R, P, fin, mats

    def ball(self, y, out):
        """how far from the axis a ball `out` off the head is, `y` over its middle"""
        return math.sqrt(max((self.R + out) ** 2 - y * y, 0.0))

    def at(self, a, y, r):
        """the point at bearing `a` (degrees, round from the front toward her left), `y` over the middle, `r` from the axis"""
        t = math.radians(a)
        return Vector((r * math.sin(t), y, r * math.cos(t)))

    def on(self, a, y, out):
        return self.at(a, y, self.ball(y, out))

    def crown(self, b, deg, rad, tilt=14, turn=0):
        """a point of the crown: `deg` down from where the hair fans from (a whorl `tilt` degrees behind the top, the hair turned `turn` degrees
        round it), at the bearing `b` by the time it's down at the hairline, `rad` from the head's middle"""
        k = max(0.0, 1 - deg / 66)
        t, a = math.radians(deg), math.radians(b + turn * k ** 1.5)
        x, y, z = math.sin(t) * math.sin(a), math.cos(t), math.sin(t) * math.cos(a)
        c, s = math.cos(math.radians(-tilt * k)), math.sin(math.radians(-tilt * k))
        return Vector((x, y * c - z * s, y * s + z * c)) * rad

    def _mesh(self, name, bm, mat, smooth=True, crisp=None):
        """`crisp`: where it turns by more than that (radians), a hard edge: a sheet's own light kept to its very edge, not bent round it into
        what's under (the game's pale rim, for what turns away from the eye, ran along every fringe)"""
        for e in bm.edges if crisp else ():
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > crisp:
                e.smooth = False
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        return self.fin(o, name, self.mats[mat], smooth)

    def _v(self, bm, q):
        return bm.verts.new(self.P(*(self.C + q)))

    def shell(self, name, rows, uv, ring=False, lid=False):
        """a sheet of hair: `rows` from its top to its edge, each a list of points round the head, `uv` how far up the picture each is; `ring`:
        closed round; `lid`: its top row shut"""
        bm = bmesh.new()
        L = bm.loops.layers.uv.new()
        vs = [[self._v(bm, q) for q in r] for r in rows]
        n = len(rows[0])
        for k in range(len(rows) - 1):
            for i in range(n if ring else n - 1):
                j = (i + 1) % n
                f = bm.faces.new((vs[k][i], vs[k + 1][i], vs[k + 1][j], vs[k][j]))
                # (one of the picture's locks to every two columns, taken round again past its last (its UVs inside the picture: the game packs
                # every picture of a figure in one sheet))
                for lp, (ii, kk) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                    lp[L].uv = (((i // 2) % LOCKS + ii / 2 - i // 2) / LOCKS, uv[kk])
        if lid:
            for f in ladder_fill(bm, vs[0]):
                for lp in f.loops:
                    lp[L].uv = (0.3 + 0.12 * vs[0].index(lp.vert) / n, uv[0])
        self._out(bm)
        return self._mesh(name, bm, 'hair', crisp=0.9)

    def _out(self, bm):
        """its faces turned outward (away from the head's axis, up at the crown), all one way"""
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        c = Vector(self.P(*self.C))
        if sum((f.calc_center_median() - c).dot(f.normal) * f.calc_area() for f in bm.faces) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)

    def lock(self, bm, path, wide, thick, pick, v=(0.86, 0.12), flat=0.44, face=None):
        """a lock into `bm`: along `path` (points; its last the tip), `wide` and `thick` at each but the tip; `pick`: which of the picture's
        locks it's painted as; `face`: which way its outside looks (else away from the head)"""
        L = bm.loops.layers.uv.verify()
        n = len(path)
        rings, us = [], ((pick % LOCKS) / LOCKS, 1 / LOCKS)
        for i, q in enumerate(path[:-1]):
            t = (path[min(n - 1, i + 1)] - path[max(0, i - 1)]).normalized()
            # (its outside: away from the head, level below its middle, where the hair hangs)
            o = face or Vector((q.x, max(0.0, q.y), q.z))
            o = (o - t * o.dot(t)).normalized()
            s = o.cross(t).normalized()
            w, h = wide[i], thick[i]
            rings.append([self._v(bm, q + s * w * a + o * h * b) for a, b in ((-0.5, -0.4), (-0.5 * flat, 0.6), (0.5 * flat, 0.6), (0.5, -0.4))])
        tip = self._v(bm, path[-1])
        U = (0.02, 0.3, 0.7, 0.98)
        V = [v[0] + (v[1] - v[0]) * i / (n - 1) for i in range(n)]
        faces = []
        for i in range(n - 2):
            for k in range(4):
                m = (k + 1) % 4
                f = bm.faces.new((rings[i][k], rings[i + 1][k], rings[i + 1][m], rings[i][m]))
                for lp, (kk, ii) in zip(f.loops, ((k, i), (k, i + 1), (m, i + 1), (m, i))):
                    lp[L].uv = (us[0] + us[1] * U[kk], V[ii])
                faces.append(f)
        for k in range(4):
            m = (k + 1) % 4
            f = bm.faces.new((rings[-1][k], tip, rings[-1][m]))
            for lp, u_, v_ in zip(f.loops, (U[k], 0.5, U[m]), (V[n - 2], V[n - 1], V[n - 2])):
                lp[L].uv = (us[0] + us[1] * u_, v_)
            faces.append(f)
        bmesh.ops.recalc_face_normals(bm, faces=faces)
        # (outward: from its own spine)
        s = sum((f.calc_center_median() - Vector(self.P(*(self.C + path[min(range(n), key=lambda i: (Vector(self.P(*(self.C + path[i]))) - f.calc_center_median()).length)])))).dot(f.normal) for f in faces)
        if s < 0:
            bmesh.ops.reverse_faces(bm, faces=faces)
        return faces


# ---- a woman's: one sheet of hair, a lock between each two of its bearings, from the top of her crown (or from under the cap) to her fringe before
# her face and to her jaw round the sides and the back
#: where her locks meet: along the fringe (up at the parting, FRINGE_AT over the head's middle there; each one's end nearer the side it's swept
#: to, at FRINGE_END's bearing and height), then round from the front edge of the long lock by her left cheek to that by her right
FRINGE, FRINGE_AT = (-48, -7, 25, 48), (0.056, 0.097, 0.088, 0.056)
FRINGE_END = ((-35, 0.040), (5, 0.063), (38, 0.037))
MANE = (48, 84, 118, 150, 180, 210, 242, 276, 312)
#: down her sides and back: how high over the head's middle and how far from the axis each row is, how full its locks stand
FALL = ((0.03, 0.297, 0.006), (-0.055, 0.306, 0.008), (-0.14, 0.307, 0.009))
#: the front edge of the long locks, row by row (bearing; the ring under the crown first), and their middles
EDGE_A, EDGE_M = (48, 44.5, 45, 48), (65, 62, 61.5, 60)


class Sheet:
    """quads by the names of their corners, each corner made once"""

    def __init__(self, H):
        self.H, self.bm, self.at = H, bmesh.new(), {}
        self.L = self.bm.loops.layers.uv.new()

    def put(self, key, q):
        self.at[key] = self.H._v(self.bm, q)

    def quad(self, keys, uvs):
        f = self.bm.faces.new([self.at[k] for k in keys])
        for lp, uv in zip(f.loops, uvs):
            lp[self.L].uv = uv


def mane(H, capped, out=0.024, turn=0):
    """her crown, her fringe and the hair to her jaw. `capped`: from under the cap on, no crown"""
    S = Sheet(H)
    # (the columns: where two locks meet and the middle of each, all round from the fringe's right end; the fringe's are 0 .. NF)
    cols = []
    for i in range(3):
        cols += [(FRINGE[i], False), (FRINGE_END[i][0], True)]
    NF = len(cols)
    for i in range(len(MANE) - 1):
        cols += [(MANE[i], False), ((MANE[i] + MANE[i + 1]) / 2, True)]
    n = len(cols)
    u = lambda i: (i / 2) / LOCKS
    # ---- over the crown: rings about its top, then the ring its edge hangs from
    tops = [] if capped else [11, 31, 52]
    for k, r in enumerate(tops):
        for i, (b, m) in enumerate(cols):
            S.put((i, 'c%d' % k), H.crown(b, r, H.R + out + (0.006 if m else -0.006) * min(1, r / 40), turn=turn))
    for i, (b, m) in enumerate(cols):
        S.put((i, 'ring'), H.on(b, 0.158, 0.006) if capped else H.on(b, 0.105, out + (0.007 if m else -0.006)))
    names = ['c%d' % k for k in range(len(tops))] + ['ring']
    V = {'c0': 0.97, 'c1': 0.88, 'c2': 0.77, 'ring': 0.66}
    for a, b in zip(names, names[1:]):
        for i in range(n):
            j = (i + 1) % n
            S.quad(((i, a), (i, b), (j, b), (j, a)), ((u(i), V[a]), (u(i), V[b]), (u(i + 1), V[b]), (u(i + 1), V[a])))
    if not capped:
        ring = [S.at[(i, 'c0')] for i in range(n)]
        for f in ladder_fill(S.bm, ring):
            for lp in f.loops:
                lp[S.L].uv = (u(ring.index(lp.vert)), 0.97)
    # ---- the fringe: down over her brow to its ends, and under them
    low = 0.012 if capped else out - 0.004
    for i in range(NF + 1):
        b, m = cols[i] if i < NF else (FRINGE[3], False)
        y = FRINGE_END[i // 2][1] if m else FRINGE_AT[i // 2]
        S.put((i, 'mid'), H.on(b, (y + (0.125 if capped else 0.105)) / 2, low + (0.008 if m else 0.0)))
        S.put((i, 'end'), H.on(b * (1.0 if not m else 1.03), y, low - 0.003 + (0.005 if m else 0.0)))
        S.put((i, 'under'), H.on(b, y + 0.006, 0.0))
    # (its middle's place up the picture: the light along her hair is laid by that (the game's hairSheen), one band round the crown, or, that under
    # a cap, one along the fringe)
    vm = 0.46 if capped else 0.56
    for a, b, va, vb in (('ring', 'mid', 0.66, vm), ('mid', 'end', vm, 0.26), ('end', 'under', 0.26, 0.2)):
        for i in range(NF):
            S.quad(((i, a), (i, b), (i + 1, b), (i + 1, a)), ((u(i), va), (u(i), vb), (u(i + 1), vb), (u(i + 1), va)))
    # ---- to her jaw: the long lock by each cheek, the hair behind between them
    m_ = list(range(NF, n)) + [0]                                     # (the columns from her left cheek round to her right)
    last = len(m_) - 1
    for w, i in enumerate(m_):
        b, m = cols[i]
        s, e = (1, w) if w <= last / 2 else (-1, last - w)            # (which side, how many columns from that cheek's edge)
        for k, (y, r, full) in enumerate(FALL):
            bb = b if e > 1 else s * (EDGE_A if e == 0 else EDGE_M)[k + 1]
            S.put((w, 'f%d' % k), H.at(bb, y, r + (full if m else -full * 0.8) - (0.012 if e == 0 else 0)))
        y, r, bb = ((-0.238, 0.276, s * 51) if e == 0 else (-0.288, 0.262, s * 54) if e == 1 else (-0.218, 0.292, b) if e == 2 else
                    (-0.236, 0.288, b) if m else (-0.206, 0.284, b))
        S.put((w, 'end'), H.at(bb, y, r))
        S.put((w, 'lip'), H.at(bb, y + (0.022 if m else 0.012), r - 0.034))
        S.at[(w, 'ring_')] = S.at[(i, 'ring')]
    rows = ('ring_', 'f0', 'f1', 'f2', 'end', 'lip')
    vs = (0.66, 0.55, 0.42, 0.28, 0.1, 0.04)
    for (a, va), (b, vb) in zip(zip(rows, vs), zip(rows[1:], vs[1:])):
        for w in range(last):
            i = NF + w
            S.quad(((w, a), (w, b), (w + 1, b), (w + 1, a)), ((u(i), va), (u(i), vb), (u(i + 1), vb), (u(i + 1), va)))
    # (the thickness of each long lock at its front edge, turned in to her cheek)
    for s, w in ((1, 0), (-1, last)):
        for k, (y, r) in enumerate(((0.105, 0.236), (0.03, 0.262), (-0.055, 0.260), (-0.14, 0.255), (-0.226, 0.242))):
            S.put((s, k), H.at(s * ((48, 47.5, 48, 51, 54)[k]), y, r))
        edge = [(w, x) for x in ('ring_', 'f0', 'f1', 'f2', 'end')]
        for k in range(4):
            S.quad((edge[k], edge[k + 1], (s, k + 1), (s, k)), ((u(NF + 0.9), vs[k]), (u(NF + 0.9), vs[k + 1]), (u(NF + 1), vs[k + 1]), (u(NF + 1), vs[k])))
    _outward(H, S.bm)
    return H._mesh('BossHair', S.bm, 'hair', crisp=0.9)


def _outward(H, bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    c = Vector(H.P(*H.C))
    if sum((f.calc_center_median() - c).dot(f.normal) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)


def strays(H, bm):
    """the short lock inside each long one, by her cheek"""
    for s in (-1, 1):
        H.lock(bm, [H.at(s * 52, -0.06, 0.280), H.at(s * 48.5, -0.13, 0.287), H.at(s * 44.5, -0.19, 0.277), H.at(s * 39, -0.243, 0.248)],
               [0.04, 0.052, 0.044], [0.016, 0.022, 0.02], 1 if s > 0 else 6, v=(0.5, 0.12))


def edge_cap(b):
    """how high over the head's middle the cap's edge (its band's middle) is: a little lower behind"""
    return 0.120 - 0.03 * max(0.0, -math.cos(math.radians(b)))


def edge_capF(b):
    """a woman's: further up her brow, her fringe under it"""
    return 0.140 - 0.05 * max(0.0, -math.cos(math.radians(b))) - 0.008 * (1 - math.cos(math.radians(b))) / 2


def edge_band(b):
    """the hachimaki's"""
    return 0.118 - 0.036 * max(0.0, -math.cos(math.radians(b)))


def cap(H, edge):
    """the cook's white cap: a dome of cloth, soft over the crown"""
    n, out = 16, 0.024
    bm = bmesh.new()
    L = bm.loops.layers.uv.new()
    rows, a = [], [360 * i / n for i in range(n)]
    for r in (12, 33, 53):
        t = math.radians(r)
        rows.append([H._v(bm, H.at(b, (H.R + out) * math.cos(t), (H.R + out) * math.sin(t))) for b in a])
    rows.append([H._v(bm, H.on(b, edge(b), out)) for b in a])
    V = (0.94, 0.84, 0.74, 0.64)
    # (u as a ball's is on boss.py's pictures: a quarter turn on from the front)
    U = lambda i: (0.75 + i / n)
    for k in range(3):
        for i in range(n):
            j = (i + 1) % n
            f = bm.faces.new((rows[k][i], rows[k + 1][i], rows[k + 1][j], rows[k][j]))
            for lp, (ii, kk) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                lp[L].uv = (U(ii) - (1 if i >= n // 4 else 0), V[kk])
    for f in ladder_fill(bm, rows[0]):
        for lp in f.loops:
            i = rows[0].index(lp.vert)
            lp[L].uv = (0.5 + 0.1 * math.sin(2 * math.pi * i / n), 0.9 + 0.08 * math.cos(2 * math.pi * i / n))
    _outward(H, bm)
    H._mesh('BossTenugui', bm, 'cap')


def band(H, edge, half, out):
    """a band of cloth round her head on the line `edge`, `half` up and down from it: the cap's edge folded up, or a hachimaki"""
    n = 16
    a = [360 * i / n for i in range(n)]
    bm = bmesh.new()
    L = bm.loops.layers.uv.new()
    sec = ((out - 0.013, half), (out, half * 0.8), (out, -half * 0.8), (out - 0.016, -half))
    rows = [[H._v(bm, H.on(b, edge(b) + dy, o)) for o, dy in sec] for b in a]
    V = (0.98, 0.86, 0.14, 0.02)
    for i in range(n):
        j = (i + 1) % n
        for k in range(3):
            f = bm.faces.new((rows[i][k], rows[i][k + 1], rows[j][k + 1], rows[j][k]))
            for lp, (ii, kk) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                lp[L].uv = (0.01 + 0.98 * ii / n, V[kk])
    _outward(H, bm)
    H._mesh('BossTenuguiBand', bm, 'band')


def peak(H, edge):
    """(item 1977) a peaked cap's: its peak out from the band before his brow, a curved board of cloth bent down at its sides, and the cream patch
    on the dome's front over it"""
    cols, half = 8, 64
    bm = bmesh.new()
    L = bm.loops.layers.uv.new()
    top, foot = [], []
    for i in range(cols + 1):
        b = -half + 2 * half * i / cols
        k = math.cos(math.radians(b * 90 / half * 0.96))                  # (1 in the middle, 0 at its ends)
        y = edge(b) - 0.012
        r0 = H.ball(y, 0.028)
        rows = []
        for j, t in enumerate((0.0, 0.55, 1.0)):
            r = r0 + 0.112 * t * (0.12 + 0.88 * k ** 0.6)
            q = H.at(b * (1 - 0.13 * t), y - 0.010 * t * k - 0.030 * t * (1 - k) + 0.008 * math.sin(math.pi * t), r)
            rows.append(q)
        top.append([H._v(bm, q) for q in rows])
        foot.append([H._v(bm, q + Vector((0, -0.011, 0))) for q in rows])
    def put(vs, u, v):
        f = bm.faces.new(vs)
        for lp in f.loops:
            lp[L].uv = (u, v)
    for i in range(cols):
        for j in range(2):
            put((top[i][j], top[i + 1][j], top[i + 1][j + 1], top[i][j + 1]), 0.52, 0.5)
            put((foot[i][j], foot[i][j + 1], foot[i + 1][j + 1], foot[i + 1][j]), 0.52, 0.5)
        put((top[i][2], top[i + 1][2], foot[i + 1][2], foot[i][2]), 0.52, 0.5)
        put((top[i][0], foot[i][0], foot[i + 1][0], top[i + 1][0]), 0.52, 0.5)
    for i in (0, cols):
        for j in range(2):
            put((top[i][j], top[i][j + 1], foot[i][j + 1], foot[i][j]), 0.52, 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    H._mesh('BossCapPeak', bm, 'cap', crisp=0.9)
    # (the patch: a rounded panel lying 3 mm off the dome's front)
    bm = bmesh.new()
    L = bm.loops.layers.uv.new()
    ring = []
    for i in range(12):
        t = 2 * math.pi * i / 12
        x, y = 0.062 * math.copysign(abs(math.cos(t)) ** 0.7, math.cos(t)), 0.196 + 0.036 * math.copysign(abs(math.sin(t)) ** 0.7, math.sin(t))
        z = math.sqrt(max(0.0, (H.R + 0.028) ** 2 - x * x - y * y))
        ring.append(H._v(bm, Vector((x, y, z))))
    for f in ladder_fill(bm, ring):
        for lp in f.loops:
            lp[L].uv = (0.5, 0.5)
    _outward(H, bm)
    H._mesh('BossCapPatch', bm, 'band')


def knot(H, edge, out, hair, ring_ball, ribbon):
    """what the cloth's tied with behind: a knot on its band (`edge`, `out` off the head) and its two ends straight down from under it, a little
    apart, lying on the hair (`hair`: how far from the axis that is, at a height)"""
    y = edge(180)
    q = H.C + H.on(180, y - 0.002, out + 0.008)
    ring_ball(radius=0.028, segs=6, rings=4, location=H.P(*q))
    k = bpy.context.view_layer.objects.active
    k.scale = (1.45, 0.8, 1.05)
    H.fin(k, 'BossKnot', H.mats['knot'])
    for i, s in enumerate((-1, 1)):
        pts = [H.C + H.at(180 + s * b, h, hair(h)) for b, h in ((3, y - 0.022), (6, y - 0.06), (8, y - 0.105))]
        ribbon('BossKnotEnd%d' % i, pts, [Vector((p.x, 0, p.z)) for p in pts], 0.036, 0.007, H.mats['knot'], closed=True)


def band_picture(twist):
    """the band's cloth (256 by 32): a hem along each edge; `twist`: the slanting creases of a hachimaki wrung round"""
    w, h = 256, 32
    x, y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    s = 0.985 - 0.05 * np.exp(-(((y - 0.2) / 0.03) ** 2)) - 0.05 * np.exp(-(((y - 0.8) / 0.03) ** 2))
    if twist:
        f = (x * 14 + (y - 0.5) * 0.7) % 1.0
        s = 0.985 - 0.34 * np.exp(-(((f - 0.5) / 0.055) ** 2)) * (np.abs(y - 0.5) < 0.36) + 0.02 * np.cos(2 * np.pi * f)
    return (np.clip(s, 0, 1)[..., None] * np.array([0.965, 0.955, 0.915])).astype(np.float32)


#: (item 2029) the part-timers' bandana: a deep leaf's green, for its dots to show on
BANDANA = (0.24, 0.4, 0.2)


def bandana_picture():
    """a bandana folded over and over into a band (512 by 32, laid 1.88 m round by 5 cm: its dots drawn as narrow as that makes them round): white dots in
    two rows, half a step apart, and the fold down its middle"""
    w, h, long, high = 512, 32, 1.88, 0.05
    x, y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    n, r = 38, 0.0062
    dots = np.zeros((h, w))
    for row, off in ((0.27, 0.0), (0.73, 0.5)):
        dx = ((x * n + off) % 1.0 - 0.5) * long / n
        dots = np.maximum(dots, np.clip((r - np.hypot(dx, (y - row) * high)) / 0.0026 + 0.5, 0, 1))
    s = 1 - 0.22 * np.exp(-(((y - 0.5) / 0.035) ** 2)) - 0.14 * np.exp(-(((y - 0.06) / 0.05) ** 2))
    c = np.array(BANDANA)[None, None, :] * s[..., None]
    return (c * (1 - dots[..., None]) + np.array([0.96, 0.95, 0.9]) * dots[..., None]).clip(0, 1).astype(np.float32)


def highTail(H):
    """(item 2029) her hair in a high tail behind her crown: up out of its tie, over, and down behind her to under her nape, clear of the band's knot, two shorter
    locks in it either side; the tie a full ring of cloth round it"""
    bm = bmesh.new()
    H.lock(bm, [Vector((0, 0.232, -0.186)), Vector((0, 0.292, -0.262)), Vector((0.002, 0.272, -0.352)), Vector((0.006, 0.165, -0.418)), Vector((0.012, 0.03, -0.43)),
                Vector((0.03, -0.095, -0.395))], [0.062, 0.092, 0.118, 0.12, 0.092], [0.052, 0.07, 0.082, 0.076, 0.058], 4, v=(0.9, 0.08))
    for s, k in ((-1, 7), (1, 2)):
        H.lock(bm, [Vector((s * 0.022, 0.226, -0.188)), Vector((s * 0.045, 0.262, -0.262)), Vector((s * 0.066, 0.212, -0.344)), Vector((s * 0.068, 0.108, -0.388)),
                    Vector((s * 0.05, 0.004 + 0.02 * s, -0.398))], [0.05, 0.066, 0.072, 0.056], [0.044, 0.052, 0.054, 0.044], k, v=(0.86, 0.12), face=Vector((s, 0.15, -0.5)))
    H._mesh('BossHairTail', bm, 'hair')
    # (the tie: a plump ring, eight round)
    bm = bmesh.new()
    q, t = Vector((0, 0.251, -0.211)), Vector((0, 0.6, -0.8)).normalized()
    s, o = Vector((1, 0, 0)), Vector((1, 0, 0)).cross(t).normalized()
    rings = [[H._v(bm, q + t * d + (s * math.cos(2 * math.pi * i / 8) + o * math.sin(2 * math.pi * i / 8)) * r) for i in range(8)] for d, r in ((-0.02, 0.036), (-0.008, 0.056), (0.01, 0.056), (0.022, 0.038))]
    for a, b in zip(rings, rings[1:]):
        for i in range(8):
            bm.faces.new((a[i], b[i], b[(i + 1) % 8], a[(i + 1) % 8]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.calc_center_median() - Vector(H.P(*(H.C + q)))).dot(f.normal) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    H._mesh('BossHairCord', bm, 'cord')


def tail(H):
    """her hair gathered low and brought forward over her left shoulder, tied in red: out from under the long lock, full below the tie, to two points
    on her chest (further round to her side, her sleeve went through it with her hand up at the board)"""
    bm = bmesh.new()
    H.lock(bm, [H.at(60, -0.19, 0.262), H.at(54, -0.272, 0.287), H.at(49, -0.345, 0.311), H.at(43, -0.413, 0.313), H.at(35, -0.488, 0.292)],
           [0.06, 0.052, 0.094, 0.080], [0.034, 0.036, 0.056, 0.046], 4, v=(0.7, 0.1))
    H.lock(bm, [H.at(52, -0.30, 0.297), H.at(56, -0.363, 0.314), H.at(54, -0.411, 0.309), H.at(48, -0.458, 0.289)],
           [0.04, 0.052, 0.040], [0.03, 0.036, 0.03], 7, v=(0.55, 0.12))
    H._mesh('BossHairTail', bm, 'hair')
    # (the tie: a ring round it, six-sided)
    bm = bmesh.new()
    q, t = H.at(54, -0.278, 0.289), (H.at(49, -0.345, 0.311) - H.at(60, -0.19, 0.262)).normalized()
    o = Vector((q.x, 0, q.z)).normalized()
    o = (o - t * o.dot(t)).normalized()
    s = o.cross(t).normalized()
    rings = [[H._v(bm, q + t * d + s * 0.035 * k * math.cos(math.pi * i / 3) + o * 0.029 * k * math.sin(math.pi * i / 3)) for i in range(6)] for d, k in ((-0.013, 0.86), (0.0, 1.12), (0.013, 0.9))]
    for a, b in zip(rings, rings[1:]):
        for i in range(6):
            bm.faces.new((a[i], b[i], b[(i + 1) % 6], a[(i + 1) % 6]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.calc_center_median() - Vector(H.P(*(H.C + q)))).dot(f.normal) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    H._mesh('BossHairCord', bm, 'cord')


#: where a man's locks meet along his hairline (bearings): his points along the brow, broader behind
PART_M = (-72, -45, -26, -8, 8, 26, 45, 72, 112, 150, 210, 248)


def crown(H, parts, edge, out, full, rows=(12, 33, 55), lip=0.014, turn=38):
    """the hair over the crown: a lock between each two of `parts`, from the top down to `edge` (bearing, whether it's a lock's middle -> how high
    over the head's middle), `out` off the head, `full` more at a lock's middle and less between two"""
    a = []
    for i, p in enumerate(parts):
        q = parts[(i + 1) % len(parts)] + (360 if i == len(parts) - 1 else 0)
        a += [(p, False), ((p + q) / 2, True)]
    sheet = []
    for r in rows:
        sheet.append([H.crown(b, r, H.R + out + (full if m else -full) * min(1, r / 50), turn=turn) for b, m in a])
    # (its edge, and under it for the hair's thickness)
    e = [edge(b, m) for b, m in a]
    mid = [math.degrees(math.asin(min(0.98, y / (H.R + out)))) for y in e]
    sheet.append([H.on(b, (H.R + out) * math.sin(math.radians((mid[i] + 90 - rows[-1]) / 2)), out + (full if m else -full)) for i, (b, m) in enumerate(a)])
    sheet.append([H.on(b, e[i], out - 0.002 + (full if m else -full) * 0.6) for i, (b, m) in enumerate(a)])
    if lip:
        sheet.append([H.on(b, e[i] + 0.004, out - lip) for i, (b, m) in enumerate(a)])
    # (how far down its picture each row lies; a row more than the usual three, as the spiky head's: spread between)
    down = [0.98 - 0.24 * i / (len(rows) - 1) for i in range(len(rows))]
    return H.shell('BossHairTop', sheet, (*down, 0.55, 0.32, 0.26), ring=True, lid=True)


def edge_m(b, m):
    b = abs((b + 180) % 360 - 180)
    if b < 60:
        return (0.066 if m else 0.092) - 0.0011 * max(0, b - 12)
    if b < 85:
        return 0.05
    # (over the ear, and down behind it)
    return 0.036 if m and b < 100 else -0.02 if m else 0.0


def bun(H):
    """a full bun high on the crown, its strands wound round it, and the red comb before it"""
    bm = bmesh.new()
    L = bm.loops.layers.uv.new()
    c, rx, ry, rz = Vector((0, 0.305, -0.055)), 0.128, 0.1, 0.118
    n, lat = 12, (-58, -24, 8, 38, 64)
    rows = [[H._v(bm, c + Vector((rx * math.cos(math.radians(t)) * math.sin(2 * math.pi * i / n), ry * math.sin(math.radians(t)), rz * math.cos(math.radians(t)) * math.cos(2 * math.pi * i / n)))) for i in range(n)] for t in lat[::-1]]
    uv = lambda i, k: (((i / n * 6 + k * 0.9) / LOCKS), 0.9 - 0.18 * k)
    for k in range(len(rows) - 1):
        for i in range(n):
            j = (i + 1) % n
            f = bm.faces.new((rows[k][i], rows[k + 1][i], rows[k + 1][j], rows[k][j]))
            for lp, (ii, kk) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                lp[L].uv = uv(ii, kk)
    for f in ladder_fill(bm, rows[0]):
        for lp in f.loops:
            lp[L].uv = uv(rows[0].index(lp.vert), 0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.calc_center_median() - Vector(H.P(*(H.C + c)))).dot(f.normal) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    H._mesh('BossHairBun', bm, 'hair')
    # (the comb: a bar bent over the crown from side to side, lying on it before the bun)
    bm = bmesh.new()
    z0, rings = 0.075, []
    for i in range(7):
        x = -0.135 + 0.27 * i / 6
        w = 0.024 if 0 < i < 6 else 0.017
        ring = []
        for dz, up in ((-w, 0.026), (-w * 0.8, 0.046), (w * 0.8, 0.046), (w, 0.026)):
            z = z0 + dz
            ring.append(H._v(bm, Vector((x, math.sqrt((H.R + up) ** 2 - x * x - z * z), z))))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for k in range(3):
            bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.dot(f.calc_center_median() - Vector(H.P(*H.C))) * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    H._mesh('BossComb', bm, 'cord', crisp=0.9)


# ---- a man's
def points(H, bm):
    """two points of hair down in front of each ear"""
    for s in (-1, 1):
        H.lock(bm, [H.on(s * 74, 0.13, -0.006), H.on(s * 74, 0.05, 0.014), H.on(s * 74, -0.03, 0.016), H.on(s * 73, -0.085, 0.009)], [0.05, 0.05, 0.04], [0.014, 0.02, 0.018], 2, v=(0.7, 0.15))
        H.lock(bm, [H.on(s * 63, 0.13, -0.006), H.on(s * 64, 0.05, 0.012), H.on(s * 64, -0.005, 0.013), H.on(s * 63, -0.052, 0.008)], [0.045, 0.045, 0.034], [0.014, 0.018, 0.016], 7, v=(0.7, 0.2))


def ahoge(H, bm):
    """the floor's young man's: a lock standing up on his crown and bending over, a shorter one at its foot (アホ毛)"""
    f = Vector((0.25, 0.1, 1)).normalized()
    H.lock(bm, [Vector((-0.012, 0.272, -0.01)), Vector((-0.014, 0.325, -0.004)), Vector((0.006, 0.372, 0.008)), Vector((0.052, 0.388, 0.026))],
           [0.05, 0.046, 0.036], [0.024, 0.024, 0.02], 3, v=(0.5, 0.2), face=f)
    H.lock(bm, [Vector((0.012, 0.275, 0.0)), Vector((0.024, 0.312, 0.006)), Vector((0.056, 0.328, 0.018))], [0.036, 0.03], [0.02, 0.018], 5, v=(0.5, 0.2), face=f)


def sleptOn(H, bm):
    """(item 2029) a part-timer's (寝ぐせ): a tuft standing up off the whorl at the back of his crown, three locks of it from the one place, the longest bent over
    toward his left, a shorter one up, the last the other way"""
    H.lock(bm, [Vector((0.03, 0.258, -0.085)), Vector((0.062, 0.315, -0.098)), Vector((0.108, 0.345, -0.11)), Vector((0.152, 0.338, -0.118))], [0.072, 0.064, 0.044], [0.036, 0.036, 0.028], 3,
           v=(0.5, 0.15), face=Vector((-0.2, 0.9, 0.35)))
    H.lock(bm, [Vector((0.004, 0.26, -0.095)), Vector((0.012, 0.322, -0.118)), Vector((0.046, 0.372, -0.138))], [0.062, 0.05], [0.034, 0.03], 5, v=(0.5, 0.18), face=Vector((0, 0.3, 1)))
    H.lock(bm, [Vector((-0.022, 0.254, -0.1)), Vector((-0.05, 0.294, -0.128)), Vector((-0.092, 0.304, -0.146))], [0.054, 0.042], [0.03, 0.026], 8, v=(0.5, 0.18), face=Vector((0.2, 0.9, 0.3)))


def dress(kind, C, R, P, fin, mats, ring_ball=None, ribbon=None):
    """the hair of one of the crew (`kind`: boss.py's CREW), put on a head with none (a man's short back and sides, boss.py's own BossHair, kept),
    and the cap or the band over it, tied behind (with boss.py's `ring_ball` and `ribbon`)"""
    H = Head(C, R, P, fin, mats)
    # (how far out the hair behind is, for the ties to lie on it)
    behind = (lambda y: 0.313 if y < 0.03 else 0.313 - (y - 0.03) * 0.3) if kind.endswith('F') else (lambda y: H.ball(y, 0.026 if kind != 'chef' and y > -0.02 else 0.019))
    if kind in ('chef', 'chefF'):
        edge = edge_capF if kind == 'chefF' else edge_cap
        cap(H, edge)
        band(H, edge, 0.024, 0.035)
        if ribbon:
            knot(H, edge, 0.035, behind, ring_ball, ribbon)
    elif kind == 'courier':
        # (item 1977: a peaked cap: the dome, a narrow band round its edge, the peak before it)
        cap(H, edge_cap)
        band(H, edge_cap, 0.013, 0.030)
        peak(H, edge_cap)
    elif kind in ('server', 'stock', 'stockF', 'part', 'partF'):
        band(H, edge_band, 0.024, 0.037)
        # (item 2029: hers tied at the nape, under her hair)
        if ribbon and kind != 'partF':
            knot(H, edge_band, 0.037, behind, ring_ball, ribbon)
    if kind.endswith('F'):
        capped, banded = kind == 'chefF', kind in ('stockF', 'partF')
        mane(H, capped, 0.018 if banded else 0.024, 30 if banded else 0)
        bm = bmesh.new()
        strays(H, bm)
        H._mesh('BossHairLocks', bm, 'hair')
        if kind == 'partF':
            highTail(H)
        elif capped or banded:
            tail(H)
        else:
            bun(H)
        return
    bm = bmesh.new()
    points(H, bm)
    if kind == 'server':
        ahoge(H, bm)
    if kind == 'part':
        sleptOn(H, bm)
    H._mesh('BossHairLocks', bm, 'hair')
    if kind not in ('chef', 'courier'):
        crown(H, PART_M, edge_m, 0.018, 0.004)

