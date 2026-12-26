"""(item 1946, the owner's 「增加模型組豐富度: 小學生(女)、神社巫女..還有其他職業，以及同職業卻有不同類型的服飾，像是高中生但有不同學校」)

What the customers' new clothes stand off the body by, and the hats, bags and things of the new kinds. Every customer's the same egg of a body, their clothes a
picture round it: a pleated skirt, a coat, a shrine maiden's hakama were all the same outline in other colours. So a few patches, each the body's own material (its
picture's, laid on by where it is: u round the body, v up it): a hem that flares, a collar that lies over the shoulders, a sleeve that hangs. A raincoat over the
clothes is a picture too, and takes them with it.

Named for folk.py's acc(): `Folk_acc_<name>`, and with it what's made fast somewhere else: `<name>Belts` (straps, on the body), `<name>Pins` (small things pinned or
tied on: put away under a raincoat), `<name>ArmL`, `<name>ArmR` (on a sleeve, turning with it), `<name>HandR` (on the left hand).
All in three's frame (y up, z to the front, +x their left)."""
import math

import bmesh
import bpy
from mathutils import Vector

G = {}
TAU = 2 * math.pi


def rad(d):
    return math.radians(d)


# ===================================================================== the hands
def _new(name, bm, mat, sharp=None, out_from=None):
    """a mesh of `bm`, smooth but for edges sharper than `sharp` degrees; `out_from(centre)`: which way is out there (three's frame), its faces turned to face it"""
    P = G["P"]
    if out_from is not None:
        bm.normal_update()
        back = []
        for f in bm.faces:
            c = f.calc_center_median()
            o = out_from(Vector((c.x, c.z, -c.y)))
            if f.normal.dot(Vector(P(*o))) < 0:
                back.append(f)
        # (all of a sheet one way: turned by the most of them)
        if len(back) * 2 > len(bm.faces):
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    else:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    G["fin"](o, name, mat)
    if sharp is not None:
        me.set_sharp_from_angle(angle=rad(sharp))
    return o


def _uv(q):
    """a point's place on the clothes' picture"""
    return (math.atan2(q.x, q.z) / TAU + 0.5) % 1.0, q.y / G["BODY_TOP"]


def _lay(f, uvl, uvs):
    """a face's corners' places on the picture; round the back, where it wraps, all on one side"""
    us = [u for u, _ in uvs]
    wrap = max(us) - min(us) > 0.5
    for lp, (u, v) in zip(f.loops, uvs):
        lp[uvl].uv = (u + 1.0 if wrap and u < 0.5 else u, v)


def ring_of(y, r, seg, fold=0.0, slit=0.0, lift=None):
    """points round the body at height y, r out: `fold` in and out by turns (a pleat's), `slit` (degrees) left open either side of the front; `lift(phi)`: that much higher there"""
    full = slit <= 0
    n = seg if full else seg + 1
    out = []
    for i in range(n):
        a = TAU * i / seg if full else rad(slit) + (TAU - 2 * rad(slit)) * i / seg
        rr = r + (fold if i % 2 else -fold)
        out.append(Vector((math.sin(a) * rr, y + (lift(a) if lift else 0.0), math.cos(a) * rr)))
    return out


def bell(name, rows, seg=16, lip=None, slits=None, mat=None, folds=None, lift=None, v=None):
    """a hem that stands off the body: rings from its top to its foot, `rows` [(y, how far out)], a `lip` (dy, dr) turned in under it; `slits` one for each row (degrees either side of the
    front), `folds` one for each. Its picture the body's own there"""
    M = G["M"]
    mat = mat or M["body"]
    P = G["P"]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    full = not slits
    rs = [ring_of(y, r, seg, folds[k] if folds else 0.0, slits[k] if slits else 0.0, (lambda a, k=k: lift(a, k)) if lift else None) for k, (y, r) in enumerate(rows)]
    vs = [[bm.verts.new(P(*q)) for q in r] for r in rs]
    if lip:
        y, r = rows[-1]
        under = ring_of(y + lip[0], r + lip[1], seg, folds[-1] if folds else 0.0, slits[-1] if slits else 0.0, (lambda a: lift(a, len(rows) - 1)) if lift else None)
        vs.append([bm.verts.new(P(*q)) for q in under])
        rs.append(under)
    n = len(rs[0])
    for j in range(len(vs) - 1):
        inner = lip and j == len(vs) - 2
        for i in range(n if full else n - 1):
            k = (i + 1) % n
            f = bm.faces.new((vs[j][i], vs[j + 1][i], vs[j + 1][k], vs[j][k]))
            uvs = [_uv(q) for q in (rs[j][i], rs[j + 1][i], rs[j + 1][k], rs[j][k])]
            if inner:
                # (its lining: the foot of the picture, dark)
                uvs = [(u, 0.012) for u, _ in uvs]
            elif v:
                uvs = [(u, v(y_)) for u, y_ in uvs]
            _lay(f, uvl, uvs)
    # (the sheet's own way round: out, but for the lip's, which looks down)
    return _new(name, bm, mat, 38, lambda c: Vector((c.x, 0.0, c.z)))


def sheet(name, rows, mat, sharp=40, uv=None, out=None):
    """a sheet through `rows` of points, each as many"""
    P = G["P"]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    vs = [[bm.verts.new(P(*q)) for q in r] for r in rows]
    for j in range(len(vs) - 1):
        for i in range(len(vs[0]) - 1):
            f = bm.faces.new((vs[j][i], vs[j + 1][i], vs[j + 1][i + 1], vs[j][i + 1]))
            if uv:
                _lay(f, uvl, [uv(j, i), uv(j + 1, i), uv(j + 1, i + 1), uv(j, i + 1)])
    return _new(name, bm, mat, sharp, out or (lambda c: Vector((c.x, 0.0, c.z))))


def loft(name, rings, mat, shut=(True, True), sharp=40, uv=None, mats=None):
    """a solid through closed `rings` of points (each as many round), its ends shut by strips across; `mats`: a material for each band"""
    P = G["P"]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    vs = [[bm.verts.new(P(*q)) for q in r] for r in rings]
    n = len(rings[0])
    for j in range(len(vs) - 1):
        for i in range(n):
            k = (i + 1) % n
            f = bm.faces.new((vs[j][i], vs[j + 1][i], vs[j + 1][k], vs[j][k]))
            if mats:
                f.material_index = mats[j]
            if uv:
                _lay(f, uvl, [uv(j, i), uv(j + 1, i), uv(j + 1, i + 1), uv(j, i + 1)])
    for end, r in ((0, vs[0]), (1, vs[-1])):
        if shut[end]:
            for f in G["ladder_fill"](bm, r):
                if mats:
                    f.material_index = mats[0 if end == 0 else -1]
    many = isinstance(mat, (list, tuple))
    o = _new(name, bm, mat[0] if many else mat, sharp)
    if many:
        o.data.materials.clear()
        for m in mat:
            o.data.materials.append(m)
        if mats:
            # (fin() put one material on it and every face to it: told again)
            n_ = 0
            for j in range(len(rings) - 1):
                for _ in range(n):
                    o.data.polygons[n_].material_index = mats[j]
                    n_ += 1
            half = (len(o.data.polygons) - n_) // max(1, int(shut[0]) + int(shut[1]))
            for e, on in ((0, shut[0]), (1, shut[1])):
                if on:
                    for _ in range(half):
                        o.data.polygons[n_].material_index = mats[0 if e == 0 else -1]
                        n_ += 1
    return o


def frame(at, out, up=(0, 1, 0), turn=0.0):
    """a flat frame at `at` facing `out`: (x across, y up, z out) -> the figure's"""
    n = Vector(out).normalized()
    u = Vector(up)
    u = (u - n * u.dot(n)).normalized()
    r = u.cross(n)
    if turn:
        c, s = math.cos(turn), math.sin(turn)
        r, u = r * c + u * s, u * c - r * s
    a = Vector(at)
    return lambda x, y, z=0.0: a + r * x + u * y + n * z


def slab(name, outline, at, thick, mat, back=False, sharp=40):
    """an outline [(x, y)...] cut out of a sheet `thick` thick, in the frame `at` (frame()'s): its face and its edge (`back`: its back too)"""
    P = G["P"]
    bm = bmesh.new()
    bm.loops.layers.uv.new("UVMap")
    a = [bm.verts.new(P(*at(x, y, thick))) for x, y in outline]
    b = [bm.verts.new(P(*at(x, y, 0.0))) for x, y in outline]
    n = len(a)
    face = [bm.faces.new(a)] + ([bm.faces.new(b[::-1])] if back else [])
    for i in range(n):
        k = (i + 1) % n
        bm.faces.new((a[k], a[i], b[i], b[k]))
    bmesh.ops.triangulate(bm, faces=[f for f in face if len(f.verts) > 4])
    mid = at(sum(x for x, _ in outline) / n, sum(y for _, y in outline) / n, thick * 0.5)
    bm.normal_update()
    # (out from its middle)
    c = Vector(P(*mid))
    if sum((f.calc_center_median() - c).dot(f.normal) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    G["fin"](o, name, mat)
    me.set_sharp_from_angle(angle=rad(sharp))
    return o


def decal(name, shapes, at):
    """flat shapes laid one over another in the frame `at`: [(outline, how high, material)], their faces alone (a crest's, a badge's: a card, its figure)"""
    P = G["P"]
    out = []
    for k, (outline, z, mat) in enumerate(shapes):
        bm = bmesh.new()
        bm.loops.layers.uv.new("UVMap")
        f = bm.faces.new([bm.verts.new(P(*at(x, y, z))) for x, y in outline])
        if len(outline) > 4:
            bmesh.ops.triangulate(bm, faces=[f])
        n = Vector(P(*(at(0, 0, 1) - at(0, 0, 0))))
        out.append(_new(f"{name}{k}", bm, mat, None, lambda c, n=n: Vector((n.x, n.z, -n.y))))
        if out[-1].data.polygons[0].normal.dot(n) < 0:
            out[-1].data.flip_normals()
    return out


def on_chest(deg, y, out=0.004, turn=0.0):
    """a frame on the shirt at a bearing (degrees, their left +) and height"""
    p, n = G["on_shirt"](rad(deg), y, out)
    return frame(p, n, turn=turn)


def flat(hw, hh):
    """a box's outline, square"""
    return [(-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh)]


def round_box(hw, hh, cut):
    """a box's outline, its corners taken off"""
    return [(-hw + cut, -hh), (hw - cut, -hh), (hw, -hh + cut), (hw, hh - cut), (hw - cut, hh), (-hw + cut, hh), (-hw, hh - cut), (-hw, -hh + cut)]


def disc(r, n=8, turn=0.0):
    return [(r * math.cos(TAU * k / n + turn), r * math.sin(TAU * k / n + turn)) for k in range(n)]


def way(name, pts, r, mat, cyclic=False):
    return G["tube"](name, [Vector(p) for p in pts], r, mat, cyclic=cyclic, most=len(pts))


def cord(name, pts, r, mat):
    """a thin cord through points, made fast at both ends: three-sided (smooth shading rounds it), its ends open"""
    pts = [Vector(p) for p in pts]
    rings = []
    for k, p in enumerate(pts):
        d = (pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)]).normalized()
        a = Vector((1, 0, 0))
        a = (a - d * a.dot(d)).normalized()
        b = d.cross(a)
        rings.append([p + (a * math.cos(TAU * j / 3) + b * math.sin(TAU * j / 3)) * (r * 1.15) for j in range(3)])
    return loft(name, rings, mat, shut=(False, False), sharp=180)


# ===================================================================== the crests: three schools of our own (data/schools.ts), a service's badges
def maple(k):
    """a maple leaf, five points and a stalk"""
    tips = [(90, 1.0), (38, 0.92), (-14, 0.72)]
    dips = [(64, 0.46), (12, 0.42)]
    right = [(tips[0][0], tips[0][1]), dips[0], tips[1], dips[1], tips[2], (-52, 0.36)]
    pts = [(r * math.cos(rad(a)), r * math.sin(rad(a))) for a, r in right]
    pts += [(0.05, -0.42), (0.05, -0.85), (-0.05, -0.85), (-0.05, -0.42)]
    pts += [(-x, y) for x, y in reversed(pts[1:6])]
    return [(x * k, y * k) for x, y in pts]


def crescent(k):
    """a new moon lying on its back"""
    a = [(math.cos(rad(d)), math.sin(rad(d))) for d in (150, 190, 230, 270, 310, 350, 390)]
    b = [(0.70 * math.cos(rad(d)), 0.30 + 0.72 * math.sin(rad(d))) for d in (372, 320, 270, 220, 168)]
    return [(x * k, y * k) for x, y in a + b]


def egret(k):
    """an egret stood on one leg, its neck drawn up, its bill to its right"""
    return [(x * k, y * k) for x, y in ((-1.0, 0.62), (-0.42, 0.80), (-0.18, 0.98), (0.08, 0.82), (0.0, 0.48), (-0.14, 0.24), (0.36, 0.16), (0.98, -0.30), (0.30, -0.36), (0.10, -0.44), (0.08, -1.0), (-0.02, -1.0),
                                        (-0.03, -0.40), (-0.42, -0.10), (-0.44, 0.24), (-0.22, 0.56), (-0.36, 0.66))]


def shield(k):
    return [(x * k, y * k) for x, y in ((-0.86, 0.92), (0.0, 1.02), (0.86, 0.92), (0.84, -0.05), (0.5, -0.66), (0.0, -1.02), (-0.5, -0.66), (-0.84, -0.05))]


def crest(name, school, at, k=0.021):
    M = G["M"]
    if school == "momiji":
        return decal(name, [(shield(k * 1.12), 0.0, M["fineGold"]), (shield(k * 0.94), 0.0016, M["fineWine"]), (maple(k * 0.68), 0.0032, M["fineGold"])], at)
    if school == "tsukimi":
        # (a moon over a bridge's arch)
        arch = [(-0.62, -0.62), (-0.62, -0.44), (-0.34, -0.22), (0.0, -0.14), (0.34, -0.22), (0.62, -0.44), (0.62, -0.62), (0.36, -0.44), (0.0, -0.36), (-0.36, -0.44)]
        return decal(name, [(disc(k * 1.08, 12), 0.0, M["fineGold"]), (disc(k * 0.92, 12), 0.0016, M["fineNavy"]), ([(x * 0.62, y * 0.62 + k * 0.22) for x, y in crescent(k)], 0.0032, M["fineGold"]),
                            ([(x * k, y * k) for x, y in arch], 0.0032, M["fineGold"])], at)
    return decal(name, [(shield(k * 1.12), 0.0, M["fineWhite"]), (shield(k * 0.94), 0.0016, M["fineSky"]), (egret(k * 0.66), 0.0032, M["fineWhite"])], at)


# ===================================================================== what stands off the body
#: where a sailor blouse's collar ends (bearing from the front, height): in front down to the knot, high over the shoulder clear of the sleeve, a square flap down the back. The picture's white
#: lines run along it (blender/uniforms.py)
SAILOR = ((4, 0.392), (17, 0.420), (34, 0.480), (52, 0.546), (88, 0.552), (122, 0.548), (127, 0.440), (152, 0.434), (180, 0.432))
#: and its inner edge, by the same bearings: the V in front, then up under the head
SAILOR_IN = (0.402, 0.468, 0.552, 0.578, 0.578, 0.578, 0.578, 0.578, 0.578)


def sailor_collar(name):
    on = G["on_shirt"]
    ang = [-a for a, _ in reversed(SAILOR)] + [a for a, _ in SAILOR]
    low = [y for _, y in reversed(SAILOR)] + [y for _, y in SAILOR]
    top = list(reversed(SAILOR_IN)) + list(SAILOR_IN)
    # (two sheets, a side each, meeting behind)
    out = []
    n = len(SAILOR)
    for part in (range(0, n), range(n, 2 * n)):
        rows = []
        for k, d in ((0.0, 0.004), (0.55, 0.011), (1.0, 0.013), (1.0, -0.004)):
            rows.append([on(rad(ang[i]), top[i] + (low[i] - top[i]) * k + (0.003 if d < 0 else 0.0), d)[0] for i in part])
        pts = rows
        out.append(sheet(f"{name}{part[0]}", rows, G["M"]["body"], 50, uv=lambda j, i, pts=pts: _uv(pts[min(j, 2)][i])))
    return out


def knot(name, mat, y=0.394, tails=0.105, wide=0.034):
    """a sailor's scarf: its knot at the collar's point, two tails down and apart"""
    on = G["on_shirt"]
    p, n = on(0.0, y, 0.016)
    f = frame(p, n)
    six = ((-1, -0.4), (-1, 0.6), (-0.4, 1.0), (0.4, 1.0), (1, 0.6), (1, -0.4))
    out = [loft(f"{name}k", [[f(x * w, yy, z * d) for x, z in six] for yy, w, d in ((0.018, 0.026, 0.014), (-0.018, 0.020, 0.013))], mat, shut=(True, False))]
    for sd in (-1, 1):
        rows = []
        for t, w in ((0.0, 0.012), (0.45, wide * 0.8), (1.0, wide)):
            c = sd * (2.6 + 8.5 * t)
            yy = y - 0.012 - tails * t
            a, b = (on(rad(c - math.degrees(w / 0.25)), yy, 0.010 + 0.006 * (1 - t))[0], on(rad(c + math.degrees(w / 0.25)), yy, 0.012)[0])
            m = on(rad(c), yy - (0.012 if t == 1.0 else 0.0), 0.020)[0]
            rows.append([a, m, b])
        out.append(sheet(f"{name}t{sd}", rows, mat, 30))
    return out


def bow(name, mat, at, k=1.0, tails=0.05, stripe=None, droop=0.16):
    """a ribbon tied in a bow: two loops, pinched at the knot, its ends hanging; in the frame `at`"""
    out = []
    round_ = ((-1.0, 0.0), (-0.5, 0.8), (0.5, 0.8), (1.0, 0.0), (0.0, -0.5))
    for sd in (-1, 1):
        rings = []
        for x, h, d in ((0.006, 0.010, 0.006), (0.030, 0.024, 0.013), (0.052, 0.027, 0.006)):
            rings.append([at(sd * x * k, (y * h - x * droop) * k, (0.010 + z * d) * k) for y, z in round_])
        out.append(loft(f"{name}l{sd}", rings, mat, shut=(False, True)))
        if tails:
            rows = [[at(sd * (x - w) * k, y * k, z * k), at(sd * x * k, y * k, (z + 0.005) * k), at(sd * (x + w) * k, y * k, z * k)] for x, y, w, z in
                    ((0.007, -0.004, 0.007, 0.006), (0.024, -tails, 0.013, 0.005))]
            o = at(0, 0, 1) - at(0, 0, 0)
            out.append(sheet(f"{name}t{sd}", rows, mat, 30, out=lambda c, o=o: o))
    kn = [[at(x * 0.010 * k, y * k, z * k) for x, z in ((-1, 0.0), (-0.8, 0.020), (0.8, 0.020), (1, 0.0))] for y in (0.012, -0.012)]
    out.append(loft(f"{name}k", kn, stripe or mat, shut=(True, False)))
    return out


def muffler(name, mats, long_=0.17):
    """a knitted muffler wound once round the neck, an end hanging in front and one behind; its ends' stripes and fringe another colour"""
    on = G["on_shirt"]
    rings = []
    m = 12
    for i in range(m):
        a = TAU * i / m
        lift = 0.012 * math.cos(a * 2) - 0.012 * math.cos(a)
        ring = []
        for ox, oy in ((-0.030, -0.006), (-0.006, 0.030), (0.030, 0.018), (0.034, -0.016), (0.004, -0.034)):
            r = 0.196 + ox
            ring.append(Vector((math.sin(a) * r, 0.548 + lift + oy, math.cos(a) * r)))
        rings.append(ring)
    # (one skin all round, open to the neck, where nothing's seen of it)
    out = [loft(f"{name}r", [[r[k] for r in rings] for k in range(5)], mats[0], shut=(False, False), sharp=55)]
    for k, (deg, y0, ln) in enumerate(((20, 0.535, long_), (196, 0.52, long_ * 0.8))):
        for j, (t0, t1, m_) in enumerate(((0.0, 0.72, 0), (0.72, 0.84, 1), (0.84, 1.0, 0))):
            pts, ups = [], []
            for t in ((t0, (t0 + t1) / 2, t1) if j == 0 else (t0, t1)):
                p, n = on(rad(deg + 4 * t), y0 - ln * t, 0.024 - 0.006 * t)
                pts.append(p)
                ups.append(n)
            out.append(G["band"](f"{name}e{k}{j}", pts, ups, 0.062, 0.018, mats[m_]))
    return out


#: where a sleeve of its own cloth is painted: a strip round the picture the head hides (blender/uniforms.py paints it, FolkFigure lays the plain sleeves on it too)
STRIP = (0.953, 0.931)


def wide_sleeve(name, sd, trim=None, long_=0.150, tall=0.105, v=STRIP):
    """a kimono's sleeve over a figure's own: open wide at the wrist, hanging under the arm; `trim`: a cord sewn round its mouth in and out (a shrine maiden's red one)"""
    T, W = Vector((sd * 0.21, 0.475, 0.0)), Vector((sd * 0.31, 0.322, 0.05))
    a = (W - T).normalized()
    # (which way it hangs: back and down as the arm's at their side, down as it's held out before them)
    b = Vector((0.0, -0.35, -1.0))
    b = (b - a * b.dot(a)).normalized()
    c = a.cross(b)
    eight = [(math.cos(TAU * k / 8 + TAU / 16), math.sin(TAU * k / 8 + TAU / 16)) for k in range(8)]
    box8 = [(max(-1, min(1, x * 1.18)), max(-1, min(1, y * 1.18))) for x, y in eight]

    def ring(d, wc, hb, drop, sq=0.0):
        return [T + a * (d - (0.02 * (y * 0.5) if d > 0.1 else 0.0)) + c * ((x * (1 - sq) + bx * sq) * wc) + b * ((y * (1 - sq) + by * sq) * hb + drop) for (x, y), (bx, by) in zip(eight, box8)]
    rings = [ring(0.030, 0.063, 0.063, 0.0), ring(0.085, 0.070, 0.084, 0.018, 0.4), ring(long_, 0.066, tall, 0.044, 0.9)]
    mouth = [ring(long_, 0.066, tall, 0.044, 0.9), ring(long_ - 0.008, 0.058, tall - 0.009, 0.043, 0.9)]
    u0 = 0.75 if sd > 0 else 0.25
    u_ = lambda i: u0 + 0.10 * (2 * abs(((i % 8) / 8 + 0.03) % 1.0 - 0.5) - 0.5)
    o1 = loft(f"{name}o{sd}", rings, G["M"]["body"], shut=(False, False), sharp=60, uv=lambda j, i: (u_(i), v[0] + (v[1] - v[0]) * j / 2))
    # (its mouth's edge, the cloth turned in; its inside the dark band at the top of every picture, as the plain sleeves')
    o2 = loft(f"{name}e{sd}", mouth, G["M"]["body"], shut=(False, False), sharp=60, uv=lambda j, i: (u_(i), v[1]))
    o3 = loft(f"{name}i{sd}", [mouth[1], ring(0.080, 0.046, 0.070, 0.024, 0.5)], G["M"]["body"], shut=(False, True), sharp=60, uv=lambda j, i: (u_(i), (0.980, 0.995)[j]))
    # (they look in)
    o2.data.flip_normals()
    o3.data.flip_normals()
    out = [o1, o2, o3]
    if trim is not None:
        # (long stitches round its mouth, laid on the cloth: every other one in under it)
        r0, r1 = rings[1], rings[2]
        for k in range(8):
            p0, p1 = r1[k], r1[(k + 1) % 8]
            q0, q1 = r1[k] + (r0[k] - r1[k]) * 0.16, r1[(k + 1) % 8] + (r0[(k + 1) % 8] - r1[(k + 1) % 8]) * 0.16
            s0, s1 = q0 + (q1 - q0) * 0.2, q0 + (q1 - q0) * 0.8
            away = (s0 + s1) / 2 - (T + a * long_ * 0.9 + b * 0.044)
            away = (away - a * away.dot(a)).normalized()
            down = (p0 - q0).normalized() * 0.011
            rows = [[s0 + away * 0.0035, s1 + away * 0.0035], [s0 + away * 0.0035 + down, s1 + away * 0.0035 + down]]
            out.append(sheet(f"{name}s{sd}{k}", rows, trim, None, out=lambda c_, w=away: w))
    return out


def stand_collar(name, white=True):
    """a school jacket's stand collar, hooked in front: the clothes' own cloth there (its piping, if it has any, painted), the white collar inside it just showing"""
    on = G["on_shirt"]
    seg = 12
    ang = [3 + 354 * i / seg for i in range(seg + 1)]
    pt = lambda a, y, r: Vector((math.sin(rad(a)) * r, y, math.cos(rad(a)) * r))
    rows = [[on(rad(a), 0.522, 0.005)[0] for a in ang]] + [[pt(a, y, r) for a in ang] for y, r in ((0.560, 0.197), (0.592, 0.186), (0.5985, 0.182))]
    # (nothing of its inside: their chin's in it)
    cloth = rows[:3] if white else rows
    out = [sheet(f"{name}o", cloth, G["M"]["body"], 60, uv=lambda j, i: _uv(rows[min(j, 2)][i]))]
    if white:
        out.append(sheet(f"{name}w", [[pt(a, 0.590, 0.1865) for a in ang], rows[3]], G["M"]["fineWhite"], 60, out=lambda c: Vector((c.x, 0.4, c.z))))
    return out


def cuffs(name, sd):
    """a sailor blouse's cuff: a turned band round the sleeve's end, its lines the collar's (its picture the collar's own straight edge down the back)"""
    T, W = Vector((sd * 0.21, 0.475, 0.0)), Vector((sd * 0.31, 0.322, 0.05))
    a = (W - T).normalized()
    e = a.cross(Vector((0, 0, 1))).normalized()
    f = a.cross(e)
    ring = lambda d, r: [T + a * d + (e * math.cos(TAU * k / 8) + f * math.sin(TAU * k / 8)) * r for k in range(8)]
    rows = [ring(0.088, 0.0735), ring(0.1175, 0.0745)]
    v = [0.470 / G["BODY_TOP"], 0.4325 / G["BODY_TOP"]]
    return [loft(name, rows, G["M"]["body"], shut=(False, False), sharp=60, uv=lambda j, i: (0.93 + 0.06 * (i / 8), v[j]))]


def strap_across(name, mat, w=0.026, out=0.006, t=0.006, ends=None):
    """a bag's one strap, from their left hip behind up over the right shoulder, down across the chest and round to the bag"""
    way_ = G["body_way"]([(172, 0.352), (200, 0.425), (226, 0.525), (252, 0.556), (278, 0.556), (298, 0.536), (322, 0.480), (350, 0.420), (385, 0.374), (430, 0.348), (470, 0.340), (508, 0.345)], out)
    pts, ups = [p for p, _ in way_], [n for _, n in way_]
    # (its two ends on out to the bag's top corners)
    if ends:
        pts, ups = [Vector(ends[0])] + pts + [Vector(ends[1])], [None] + ups + [None]
    return [G["band"](name, pts, ups, w, t, mat)]


def one_strap(name, mat, top, foot, w=0.030, out=0.0065, t=0.006):
    """a strap over their left shoulder alone, down before the arm and back under it"""
    way_ = G["body_way"]([(146, 0.520), (108, 0.556), (84, 0.556), (70, 0.540), (63, 0.512), (63, 0.482), (69, 0.460), (80, 0.448), (100, 0.436), (122, 0.396), (146, 0.330)], out)
    return [G["band"](name, [Vector(top)] + [p for p, _ in way_] + [Vector(foot)], [None] + [n for _, n in way_] + [None], w, t, mat)]


def enamel(name, body, trim, mark):
    """a club's enamelled shoulder bag, on the hip behind: glossy white, its ends and a slanted stripe the school's colour"""
    M = G["M"]
    c = Vector((0.045, 0.262, -0.352))
    w, h, d = 0.135, 0.082, 0.052
    rings = []
    for x, k in ((-w, 0.86), (-w + 0.018, 1.0), (-w + 0.052, 1.02), (w - 0.052, 1.02), (w - 0.018, 1.0), (w, 0.86)):
        o = round_box(d * k, h * k, 0.026)
        rings.append([c + Vector((x, y, z)) for z, y in o])
    out = [loft(name, rings, (M[body], M[trim]), mats=[1, 1, 0, 1, 1])]
    # (its stripe down the outside, slanted, and the pocket's zip across it)
    f = frame(c + Vector((0, 0, -d * 1.02 - 0.0015)), (0, 0, -1))
    out += decal(f"{name}s", [([(-0.020, -0.054), (0.012, -0.054), (0.044, 0.054), (0.012, 0.054)], 0.0, M[trim]), ([(0.022, -0.054), (0.033, -0.054), (0.065, 0.054), (0.054, 0.054)], 0.0, M[mark])], f)
    for sd in (-1, 1):
        out.append(way(f"{name}h{sd}", [c + Vector((sd * (w - 0.03), h - 0.008, 0.0)), c + Vector((sd * (w - 0.055), h + 0.018, 0.012))], 0.006, M["silver"]))
    return out


def school_bag(name, cloth, foot, strap, charm):
    """a school's nylon bag, in the hand: boxy, its foot the school's colour, a pocket on its side with the crest's leaf on it, two long handles, a charm at its end"""
    M = G["M"]
    HB = Vector((G["HAND_AT"][1].x + 0.008, 0.0, G["HAND_AT"][1].z + 0.01))
    at = HB + Vector((0.0, 0.103, 0.0))
    rings = []
    for y, k in ((-0.060, 0.90), (-0.030, 1.0), (0.056, 0.80)):
        o = round_box(0.034 * k, 0.106 * (1 - (1 - k) * 0.3), 0.012)
        rings.append([at + Vector((x, y, z)) for x, z in o])
    out = [loft(name, rings, (M[cloth], M[foot]), shut=(False, True), mats=[1, 0])]
    lean = (1, 0.079, 0)
    out.append(slab(f"{name}p", flat(0.070, 0.023), frame(at + Vector((0.0306, 0.012, 0.0)), lean), 0.006, M[cloth]))
    out += decal(f"{name}c", [(maple(0.0185), 0.0, M["fineGold"])], frame(at + Vector((0.0372, 0.0125, 0.0)), lean))
    for sd in (-1, 1):
        c = at + Vector((sd * 0.022, 0.050, 0.0))
        out.append(cord(f"{name}h{sd}", [c + Vector((0, 0, -0.052)), HB + Vector((sd * 0.007, 0.262, 0.0)), c + Vector((0, 0, 0.052))], 0.0055, M[strap]))
    out.append(octa(f"{name}b", at + Vector((0.036, 0.034, 0.080)), 0.0185, M[charm]))
    return out


def satchel(name, leather, trim):
    """a school's leather satchel (学生鞄): flat and square, its flap over half its side, two straps down it to their buckles, one handle"""
    M = G["M"]
    HB = Vector((G["HAND_AT"][1].x + 0.008, 0.0, G["HAND_AT"][1].z + 0.01))
    at = HB + Vector((0.0, 0.108, 0.0))
    rings = []
    for y, k in ((-0.066, 0.94), (0.048, 1.0), (0.060, 0.80)):
        o = round_box(0.027 * k, 0.110 * (1 - (1 - k) * 0.24), 0.009)
        rings.append([at + Vector((x, y, z)) for x, z in o])
    out = [loft(name, rings, M[leather])]
    side = frame(at + Vector((0.0270, 0.0, 0.0)), (1, 0, 0))
    out.append(slab(f"{name}f", [(-0.106, -0.020), (0.106, -0.020), (0.106, 0.050), (-0.106, 0.050)], side, 0.0055, M[leather]))
    for sd in (-1, 1):
        c = sd * 0.062
        out += decal(f"{name}s{sd}", [([(c - 0.0085, -0.040), (c + 0.0085, -0.040), (c + 0.0085, 0.046), (c - 0.0085, 0.046)], 0.0070, M[trim]),
                                      ([(c - 0.0125, -0.0315), (c + 0.0125, -0.0315), (c + 0.0125, -0.0125), (c - 0.0125, -0.0125)], 0.0085, M["fineSilver"])], side)
    out.append(way(f"{name}h", [at + Vector((0, 0.056, -0.036)), Vector((HB.x, G["HAND_AT"][1].y + 0.004, HB.z)), at + Vector((0, 0.056, 0.036))], 0.0075, M[leather]))
    return out


# ===================================================================== what's carried
def case(name, w, h, d, at, mats, cut=0.018):
    """a box of a bag `w` long (fore and aft), `h` tall, `d` thick, its corners and its top's edge taken off, its middle at `at`"""
    c = Vector(at)
    rings = []
    for y, k in ((-h / 2, 0.92), (h / 2 - cut, 1.0), (h / 2, 0.80)):
        o = round_box(d / 2 * k, w / 2 * (1 - (1 - k) * d / w), cut * 0.7)
        rings.append([c + Vector((x, y, z)) for x, z in o])
    return loft(name, rings, mats)


# ===================================================================== hats: over the hair as the school cap is (its crown 0.05 off the head at its foot)
def letter_badge(name):
    """a postman's cap badge: a gold round, an envelope on it"""
    M = G["M"]

    def put(at, out):
        f = frame(at, out)
        k = 0.036
        return decal(f"{name}d", [(disc(k, 10), 0.0, M["fineGold"]), ([(-0.022, -0.015), (0.022, -0.015), (0.022, 0.015), (-0.022, 0.015)], 0.0012, M["fineWhite"]),
                                  ([(-0.022, 0.015), (0.0, -0.002), (0.022, 0.015), (0.022, 0.011), (0.0, -0.006), (-0.022, 0.011)], 0.0024, M["postRed"])], f)
    return put


def neck_scarf(name, mat, stripe):
    """a silk scarf round the neck, tied at the side, its two ends out like a bow's"""
    on = G["on_shirt"]
    seg = 12
    rows = []
    for y, o in ((0.574, 0.003), (0.551, 0.0145), (0.530, 0.003)):
        rows.append([on(TAU * i / seg, y - 0.020 * max(0.0, math.cos(TAU * i / seg)), o)[0] for i in range(seg)])
    out = [loft(name, rows, mat, shut=(False, False), sharp=60)]
    f = on_chest(20, 0.506, 0.012, 0.22)
    out += bow(f"{name}b", mat, f, 1.30, 0.066, stripe=stripe, droop=0.06)
    return out


def lantern(name):
    """a fire watch's paper lantern: white paper between a black foot and a black lid, the character for fire brushed on it in red, front and back, a bail up to
    the hand (its underside left open: never seen)"""
    M = G["M"]
    HB = Vector((G["HAND_AT"][1].x + 0.008, 0.0, G["HAND_AT"][1].z + 0.01))
    c = HB + Vector((0.0, 0.098, 0.0))
    ring = lambda y, r: [c + Vector((math.sin(TAU * k / 8 + TAU / 16) * r, y, math.cos(TAU * k / 8 + TAU / 16) * r)) for k in range(8)]
    out = [loft(name, [ring(-0.066, 0.029), ring(-0.051, 0.037), ring(-0.028, 0.050), ring(0.034, 0.050), ring(0.060, 0.030)], (M["paper"], M["fineDark"]), shut=(False, True), mats=[1, 0, 0, 1], sharp=44)]
    fire = ([(-0.085, 0.52), (0.085, 0.52), (0.11, 0.10), (0.52, -0.48), (0.0, -0.14), (-0.50, -0.50), (-0.11, 0.08)], [(-0.47, 0.34), (-0.23, -0.02), (-0.32, 0.36)], [(0.36, 0.40), (0.22, 0.02), (0.50, 0.33)])
    for sd in (-1, 1):
        out += decal(f"{name}f{sd}", [([(x * 0.058, y * 0.058) for x, y in o], 0.0, M["fineRed"]) for o in fire], frame(c + Vector((0.0, 0.002, sd * 0.0472)), (0, 0, sd)))
    hb = Vector((HB.x, G["HAND_AT"][1].y + 0.004, HB.z))
    out.append(cord(f"{name}b", [c + Vector((0, 0.052, -0.030)), hb, c + Vector((0, 0.052, 0.030))], 0.0042, M["fineDark"]))
    return out


def head_ring(h, r, seg=12, sx=1.0, sz=1.0, dz=0.0):
    C = G["C"]
    return [Vector((math.sin(TAU * i / seg) * r * sx, C.y + h, math.cos(TAU * i / seg) * r * sz + dz)) for i in range(seg)]


def crown_of(name, prof, mat, seg=12, tip=0.0, lean=None):
    """a hat's crown: rings `prof` [(height over the head's middle, radius)], shut on top; `lean`: each ring so much higher in front (a peaked cap's)"""
    rings = []
    for k, (h, r) in enumerate(prof):
        ring = head_ring(h, r, seg)
        if lean:
            ring = [q + Vector((0, lean[k] * q.z / max(r, 1e-6), 0)) for q in ring]
        rings.append(ring)
    return loft(name, rings, mat, shut=(False, True), sharp=48)


def band_of(name, h0, h1, r0, r1, mat, seg=12, lean=0.0):
    """a ribbon or a band round a hat's foot, just off it"""
    rows = [head_ring(h, r, seg) for h, r in ((h0, r0), (h1, r1))]
    rows = [[q + Vector((0, lean * q.z / r0, 0)) for q in r] for r in rows]
    return loft(name, rows, mat, shut=(False, False), sharp=60)


def tipped(objs, deg):
    """a hat set back on the head: its front up, so the camera over the counter sees the eyes under it"""
    from mathutils import Matrix
    c = Vector(G["P"](*G["C"]))
    turn = Matrix.Translation(c) @ Matrix.Rotation(rad(-deg), 4, "X") @ Matrix.Translation(-c)
    for o in objs:
        o.data.transform(turn @ o.matrix_world)
        o.matrix_world = Matrix.Identity(4)
    return objs


def peaked(name, crown_mat, band_mat, peak_mat, badge, cord, top=0.334, wide=0.075, rise=0.030):
    """a uniform's peaked cap: a stiff crown wider than its band and higher in front, a shiny flat peak, a cord over it, its badge in front"""
    R, C = G["R"], G["C"]
    out = [crown_of(f"{name}c", [(0.168, R + 0.038), (0.236, R + wide), (0.272, R + wide - 0.004), (top - 0.010, R - 0.016), (top, 0.150)], crown_mat, lean=[0.0, 0.004, rise, rise, rise * 0.7]),
           band_of(f"{name}b", 0.078, 0.172, R + 0.042, R + 0.0385, band_mat),
           G["peak"](f"{name}v", peak_mat, R + 0.043, R + 0.02, 0.098, 1.0, 0.104, 0.060)]
    if cord:
        out.append(G["lathe"](f"{name}s", [(C.y + 0.100, R + 0.047), (C.y + 0.116, R + 0.047)], cord, seg=6, a0=-0.86, a1=0.86))
    if badge:
        out += badge(*in_front(out[0], C.y + 0.222, 0.0025))
    return out


def in_front(o, y, off):
    """the point `off` the front of a thing at height y, and which way it faces there"""
    P = G["P"]
    at, n, _, _ = G["BVH"](o).ray_cast(Vector(P(0.0, y, 1.0)), Vector(P(0.0, 0.0, -1.0)))
    n = Vector((n.x, n.z, -n.y))
    n = n if n.z > 0 else -n
    return Vector((at.x, at.z, -at.y)) + n * off, n


def sun_badge(name, r, gold, field, mark, points=8):
    """a service's cap badge, our own: a gold sunburst, a dark round in it, a gold flame"""
    M = G["M"]

    def put(at, out):
        f = frame(at, out)
        star = []
        for k in range(points * 2):
            a = TAU * k / (points * 2) + TAU / 4
            rr = r * (1.0 if k % 2 == 0 else 0.68)
            star.append((rr * math.cos(a), rr * math.sin(a)))
        flame = [(-0.30, -0.42), (0.30, -0.42), (0.44, 0.0), (0.20, 0.34), (0.10, 0.10), (0.0, 0.62), (-0.20, 0.20), (-0.40, 0.10)]
        return decal(f"{name}d", [(star, 0.0, M[gold]), (disc(r * 0.50, 8, TAU / 16), 0.0012, M[field]), ([(x * r * 0.52, y * r * 0.52) for x, y in flame], 0.0024, M[mark])], f)
    return put


def brim_hat(name):
    """a schoolgirl's sun hat (通学帽): six panels, a brim all round turned up at its edge, a navy ribbon"""
    R = G["R"]
    M = G["M"]
    seg = 12
    rows = [head_ring(h, r, seg) for h, r in ((0.082, R + 0.038), (0.065, R + 0.084), (0.070, R + 0.121), (0.050, R + 0.030))]
    # (a dip in front, up behind)
    for k in (1, 2, 3):
        rows[k] = [q + Vector((0, -0.016 * q.z / 0.35, 0)) for q in rows[k]]
    brim = loft(f"{name}b", rows, M["brimhat"], shut=(False, False), sharp=70)
    crown = crown_of(f"{name}c", [(0.080, R + 0.048), (0.216, R + 0.018), (0.306, 0.150)], M["brimhat"], seg)
    ribbon = band_of(f"{name}r", 0.084, 0.124, R + 0.0512, R + 0.0440, M["ribNavy"], seg)
    # (its two ends hanging behind)
    ends = []
    for sd in (-1, 1):
        f = frame(Vector((sd * 0.020, G["C"].y + 0.104, -(R + 0.052))), (sd * 0.1, 0.1, -1), turn=sd * 0.20)
        ends += decal(f"{name}e{sd}", [([(-0.016, 0.014), (0.016, 0.014), (0.020, -0.086 - sd * 0.006), (-0.020, -0.086 + sd * 0.006)], 0.004 + 0.002 * sd, M["ribNavy"])], f)
    return [crown, brim, ribbon] + ends


def rope_band(name, mats, h=0.120, r=None, tube_r=0.021, knot_at=28):
    """a headband twisted out of a towel (ねじり鉢巻): its two strands round each other, knotted over the brow, its ends up"""
    C, R = G["C"], G["R"]
    r = r or R + 0.024
    n = 16
    out = []
    rings = []
    for i in range(n):
        a = TAU * i / n
        ring = []
        for k in range(5):
            b = TAU * k / 5 + i * TAU / n * 5
            q = tube_r * (1.12 if (i % 2) else 0.90)
            ring.append(Vector((math.sin(a) * (r + math.cos(b) * q), C.y + h - 0.030 * max(0.0, -math.cos(a)) + math.sin(b) * q * 1.15, math.cos(a) * (r + math.cos(b) * q))))
        rings.append(ring)
    P = G["P"]
    bm = bmesh.new()
    vs = [[bm.verts.new(P(*q)) for q in rg] for rg in rings]
    for i in range(n):
        for k in range(5):
            f = bm.faces.new((vs[i][k], vs[(i + 1) % n][k], vs[(i + 1) % n][(k + 1) % 5], vs[i][(k + 1) % 5]))
            f.material_index = 1 if k == 0 else 0
    o = _new(name, bm, mats[0], 70)
    # (a stripe wound round it)
    o.data.materials.append(mats[1])
    m = 0
    for i in range(n):
        for k in range(5):
            o.data.polygons[m].material_index = 1 if k == 0 else 0
            m += 1
    out.append(o)
    a = rad(knot_at)
    at = Vector((math.sin(a) * (r + 0.012), C.y + h, math.cos(a) * (r + 0.012)))
    n_ = Vector((math.sin(a), 0.0, math.cos(a)))
    out.append(G["sphere"](f"{name}k", at, 0.032, mats[0], seg=6, rings=3, scale=(1, 0.9, 0.8)))
    f = frame(at + n_ * 0.010, n_)
    for sd, tall in ((-1, 0.070), (1, 0.052)):
        out.append(slab(f"{name}t{sd}", [(sd * 0.004, 0.008), (sd * 0.020, 0.004), (sd * 0.040, tall), (sd * 0.018, tall + 0.010)][::sd], f, 0.010, mats[0]))
    return out


def head_towel(name, mat, line):
    """a white towel bound flat over the crown and round the brow (職人のタオル巻き), tied behind"""
    R, C = G["R"], G["C"]
    out = [crown_of(name, [(0.092, R + 0.030), (0.150, R + 0.034), (0.225, R + 0.004), (0.290, 0.168), (0.312, 0.080)], mat, 12, lean=[0.018, 0.012, 0, 0, 0])]
    out.append(band_of(f"{name}l", 0.104, 0.116, R + 0.0335, R + 0.0350, line, 12, lean=0.018))
    f = frame(Vector((0.0, C.y + 0.085, -(R + 0.030))), (0, -0.1, -1))
    out.append(G["sphere"](f"{name}k", f(0, 0, 0.006), 0.026, mat, seg=6, rings=3, scale=(1.2, 0.8, 0.7)))
    for sd in (-1, 1):
        out.append(slab(f"{name}e{sd}", [(sd * 0.004, 0.008), (sd * 0.022, 0.000), (sd * 0.052, -0.078), (sd * 0.022, -0.088)][::sd], f, 0.009, mat))
    return out


def kerchief(name, mat, dot):
    """a cotton kerchief over the crown, its point behind, tied under it"""
    R, C = G["R"], G["C"]
    seg = 12
    rows = []
    for h, r, back in ((0.132, R + 0.027, -0.115), (0.195, R + 0.018, -0.052), (0.258, 0.226, -0.012), (0.304, 0.108, 0.0)):
        rows.append([Vector((math.sin(TAU * i / seg) * r, C.y + h + back * max(0.0, -math.cos(TAU * i / seg)) ** 1.5, math.cos(TAU * i / seg) * r)) for i in range(seg)])
    out = [loft(name, rows, mat, shut=(False, True), sharp=60)]
    # (a few big dots)
    for k, (a, e) in enumerate(((-34, 44), (8, 50), (48, 42), (-80, 44), (92, 48), (140, 46), (-130, 46))):
        q = G["head_at"](rad(a), rad(e), 0.0)
        n = (q - C).normalized()
        # (out to the cloth: from the head's middle to its faces)
        bv = G["BVH"](out[0])
        hit = bv.ray_cast(Vector(G["P"](*(C + n * 0.5))), Vector(G["P"](*(-n))))
        if hit[0] is None:
            continue
        p = Vector((hit[0].x, hit[0].z, -hit[0].y))
        m = Vector((hit[1].x, hit[1].z, -hit[1].y))
        m = m if m.dot(n) > 0 else -m
        out += decal(f"{name}d{k}", [(disc(0.0165, 6), 0.0016, dot)], frame(p, m))
    f = frame(Vector((0.0, C.y + 0.022, -(R + 0.028))), (0, -0.2, -1))
    out.append(G["sphere"](f"{name}k", f(0, 0, 0.004), 0.021, mat, seg=6, rings=3))
    for sd in (-1, 1):
        out.append(slab(f"{name}e{sd}", [(sd * 0.004, 0.006), (sd * 0.018, 0.004), (sd * 0.046, -0.052), (sd * 0.016, -0.058)][::sd], f, 0.007, mat))
    return out


def garrison(name, mat, trim, pin):
    """a cabin attendant's little hat, tipped to one side of her crown"""
    C = G["C"]
    t = rad(-20)
    c = Vector((-0.074, C.y + 0.262, 0.040))
    up = Vector((math.sin(t), math.cos(t), 0.20)).normalized()
    r_ = up.cross(Vector((0, 0, 1))).normalized() * -1
    f_ = r_.cross(up)
    f_ = f_ if f_.z > 0 else -f_
    ring = lambda h, a, b: [c + up * h + r_ * (math.cos(TAU * k / 10) * a) + f_ * (math.sin(TAU * k / 10) * b) for k in range(10)]
    out = [loft(name, [ring(-0.024, 0.118, 0.134), ring(0.030, 0.112, 0.128), ring(0.064, 0.104, 0.119), ring(0.070, 0.076, 0.088)], (mat, trim), shut=(False, True), sharp=44, mats=[0, 1, 0])]
    f = frame(c + up * 0.012 + f_ * 0.134, f_ + up * 0.06, up=up)
    out += decal(f"{name}p", [(disc(0.022, 8), 0.0, pin), ([(-0.040, 0.010), (-0.012, -0.004), (0.012, -0.004), (0.040, 0.010), (0.012, 0.008), (-0.012, 0.008)], 0.002, pin)], f)
    return out


def team_cap(name, field, mark, letter):
    """a ball team's cap: six panels, a button, a long peak, the team's letter in front"""
    R, C = G["R"], G["C"]
    out = [crown_of(name, [(0.066, R + 0.044), (0.140, R + 0.045), (0.216, R + 0.016), (0.284, 0.196), (0.318, 0.086)], field),
           G["peak"](f"{name}v", field, R + 0.045, R + 0.02, 0.150, 0.98, 0.076, 0.052)]
    out.append(octa(f"{name}t", Vector((0.0, C.y + 0.318, 0.0)), 0.018, mark))
    f = frame(Vector((0.0, C.y + 0.158, R + 0.0450)), (0, 0.10, 1))
    out += strokes(f"{name}l", letter, f, 0.066, 0.0155, mark)
    return out


def strokes(name, segs, at, tall, w, mat):
    """a letter's strokes, each a flat bar: [((x, y), (x, y))...] in a box about its middle, 1 tall"""
    out = []
    for k, (a, b) in enumerate(segs):
        a, b = Vector((a[0] * tall, a[1] * tall, 0)), Vector((b[0] * tall, b[1] * tall, 0))
        d = (b - a).normalized()
        n = Vector((-d.y, d.x, 0)) * (w / 2)
        a, b = a - d * (w * 0.45), b + d * (w * 0.45)
        out += decal(f"{name}{k}", [([(q.x, q.y) for q in (a + n, a - n, b - n, b + n)], 0.0010 * k, mat)], at)
    return out


LETTER_T = [((-0.42, 0.44), (0.42, 0.44)), ((0.0, 0.44), (0.0, -0.5))]
LETTER_K = [((-0.32, 0.5), (-0.32, -0.5)), ((0.36, 0.5), (-0.24, -0.02)), ((-0.12, 0.10), (0.38, -0.5))]


def flower_pin(name, at, out_, petals, heart, r=0.030, n=5):
    """a flower of flat petals"""
    M = G["M"]
    f = frame(at, out_)
    o = []
    for k in range(n):
        a = TAU * k / n + TAU / 4
        c = (math.cos(a) * r * 0.62, math.sin(a) * r * 0.62)
        o += decal(f"{name}{k}", [([(c[0] + r * 0.52 * math.cos(b), c[1] + r * 0.52 * math.sin(b)) for b in (TAU * j / 6 + a for j in range(6))], 0.002 + 0.0008 * (k % 2), petals)], f)
    o += decal(f"{name}h", [(disc(r * 0.34, 6), 0.006, heart)], f)
    return o


# ===================================================================== what's worn over the clothes
def round_collar(name, mat, edge=None):
    """a little girl's round collar: two flaps, their fronts rounded, lying on the shoulders"""
    on = G["on_shirt"]
    out = []
    for sd in (-1, 1):
        rows = [[], [], []]
        for a, w in ((3, 0.30), (10, 0.84), (22, 1.0), (50, 0.94), (90, 0.70), (135, 0.80), (180, 0.92)):
            foot = 0.545 - 0.052 * w
            for k, (y, o) in enumerate(((0.578, 0.004), ((0.578 + foot) / 2, 0.012), (foot, 0.009))):
                rows[k].append(on(rad(sd * a), y, o)[0])
        out.append(sheet(f"{name}{sd}", rows, mat, 50))
    return out


def cords(name, mat, y=0.352, k=1.0, tails=0.120, out=0.014):
    """a hakama's cords tied in a bow in front, its ends hanging"""
    on = G["on_shirt"]
    p, n = on(0.0, y, out)
    return bow(name, mat, frame(p, n), 1.55 * k, tails / (1.55 * k), droop=0.30)


def ring_belt(name, mat, y, w=0.030, out=0.006, buckle=None):
    """a belt round the body, a side to each of the body's; its buckle"""
    on = G["on_shirt"]
    seg = 12
    rows = [[on(TAU * i / seg, y + dy, o)[0] for i in range(seg)] for dy, o in ((w / 2, out * 0.2), (w / 2, out), (-w / 2, out + 0.001))]
    o_ = [loft(name, rows, mat, shut=(False, False), sharp=40)]
    if buckle:
        p, n = on(0.0, y, out + 0.001)
        o_ += [slab(f"{name}b", flat(0.025, w * 0.60), frame(p, n), 0.006, buckle)]
    return o_


def on_hip(deg, y, out):
    p, n = G["on_shirt"](rad(deg), y, out)
    n = Vector((n.x, 0, n.z)).normalized()
    return frame(p, n)


def duty_belt(name):
    """a police officer's belt: a radio on the left, a holster on the right, a pouch behind, its cord up to the shoulder"""
    M = G["M"]
    y = 0.312
    out = ring_belt(name, M["fineDark"], y, 0.034, 0.012, M["fineSilver"])
    out.append(slab(f"{name}h", [(-0.030, 0.026), (0.030, 0.026), (0.026, -0.046), (0.008, -0.072), (-0.016, -0.066)], on_hip(-52, y - 0.004, 0.012), 0.030, M["dutyBlack"]))
    out.append(slab(f"{name}r", flat(0.021, 0.036), on_hip(50, y + 0.002, 0.012), 0.026, M["dutyBlack"]))
    out.append(slab(f"{name}p", flat(0.033, 0.024), on_hip(158, y, 0.012), 0.024, M["dutyBlack"]))
    on = G["on_shirt"]
    out.append(way(f"{name}w", [on(rad(50), 0.348, 0.020)[0], on(rad(44), 0.400, 0.010)[0], on(rad(42), 0.455, 0.010)[0], on(rad(46), 0.505, 0.012)[0]], 0.0045, M["fineWhite"]))
    out.append(slab(f"{name}m", flat(0.013, 0.018), on_hip(46, 0.498, 0.008), 0.016, M["dutyBlack"]))
    return out


def id_card(name, cord, card):
    """an office's pass on its strap round the neck"""
    M = G["M"]
    on = G["on_shirt"]
    out = []
    for sd in (-1, 1):
        w = G["body_way"]([(sd * 38, 0.560), (sd * 26, 0.500), (sd * 10, 0.420), (sd * 1.5, 0.385)], 0.004)
        out.append(G["band"](f"{name}s{sd}", [p for p, _ in w], [n for _, n in w], 0.011, 0.003, cord))
    p, n = on(0.0, 0.352, 0.010)
    f = frame(p, n)
    out.append(slab(f"{name}c", flat(0.026, 0.035), f, 0.004, card))
    out += decal(f"{name}p", [([(-0.020, 0.018), (0.020, 0.018), (0.020, 0.028), (-0.020, 0.028)], 0.0048, M["ribSky"]), ([(-0.018, -0.016), (-0.001, -0.016), (-0.001, 0.010), (-0.018, 0.010)], 0.0048, M["fineDark"]),
                              ([(0.004, 0.002), (0.019, 0.002), (0.019, 0.007), (0.004, 0.007)], 0.0048, M["fineDark"]), ([(0.004, -0.010), (0.017, -0.010), (0.017, -0.005), (0.004, -0.005)], 0.0048, M["fineDark"])], f)
    return out


def coat_collar(name, tip=0.402, spread=36):
    """a coat's collar and lapels, standing off the chest: its own cloth, painted where it lies"""
    on = G["on_shirt"]
    out = []
    for sd in (-1, 1):
        # (round the neck behind, over the shoulder, down in front to the lapel's point, in to the button)
        way_ = ((180, 0.585, 0.500), (140, 0.585, 0.500), (108, 0.585, 0.512), (78, 0.584, 0.530), (54, 0.576, 0.492), (spread, 0.540, 0.462), (20, 0.478, 0.438), (3, tip + 0.006, tip - 0.002))
        rows = [[], [], []]
        for a, y1, y0 in way_:
            for k, (q, o) in enumerate(((0.0, 0.006), (0.55, 0.017), (1.0, 0.015))):
                rows[k].append(on(rad(sd * a), y1 + (y0 - y1) * q, o)[0])
        out.append(sheet(f"{name}{sd}", rows, G["M"]["body"], 46, uv=lambda j, i, r=rows: _uv(r[j][i])))
    return out


def hood(name):
    """a hood lying down behind the neck, its cloth the coat's"""
    on = G["on_shirt"]
    rows = [[], [], [], []]
    for a in (62, 86, 112, 140, 180, 220, 248, 274, 298):
        b = _back(a)
        rows[0].append(on(rad(a), 0.576, 0.004)[0])
        rows[1].append(on(rad(a), 0.566, 0.018 + 0.030 * b)[0])
        rows[2].append(on(rad(a), 0.530 - 0.030 * b, 0.020 + 0.034 * b)[0])
        rows[3].append(on(rad(a), 0.512 - 0.068 * b, 0.004)[0])
    return [sheet(name, rows, G["M"]["body"], 60, uv=lambda j, i: _uv(rows[j][i]))]


def _back(a):
    a = abs((a + 180) % 360 - 180)
    return max(0.0, min(1.0, (a - 70) / 90)) ** 0.8


def apron_front(name):
    """an apron's skirt, off the body in front: its own cloth, painted there"""
    on = G["on_shirt"]
    rows = []
    for y, o in ((0.318, 0.004), (0.215, 0.020), (0.098, 0.046)):
        rows.append([on(rad(a), y, o if abs(a) < 58 else o * 0.35)[0] for a in (-62, -42, -21, 0, 21, 42, 62)])
    rows.append([q + Vector((0, 0.006, 0)) - Vector((q.x, 0, q.z)).normalized() * 0.010 for q in rows[-1]])
    return [sheet(name, rows, G["M"]["body"], 50, uv=lambda j, i: _uv(rows[min(j, 2)][i]))]


def sash(name, w=0.118, out=0.010):
    """a monk's kesa: a broad stole from the left shoulder across the chest and round under the right arm, painted where it lies"""
    pts = G["body_way"]([(150, 0.470), (118, 0.530), (84, 0.548), (52, 0.525), (24, 0.462), (-4, 0.402), (-34, 0.366), (-70, 0.350), (-110, 0.352), (-150, 0.385), (-182, 0.425), (-210, 0.470)], out)
    # (its two edges: the way moved up and down across itself)
    ways = [(math.degrees(math.atan2(p.x, p.z)), p.y) for p, _ in pts]
    on = G["on_shirt"]
    un = [ways[0][0]]
    for a, _ in ways[1:]:
        while a - un[-1] > 180:
            a -= 360
        while a - un[-1] < -180:
            a += 360
        un.append(a)
    rows = [[], [], []]
    for i, (_, y) in enumerate(ways):
        a = un[i]
        j0, j1 = max(0, i - 1), min(len(ways) - 1, i + 1)
        dx, dy = rad(un[j1] - un[j0]) * 0.235, ways[j1][1] - ways[j0][1]
        n = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / n, dx / n
        if ny < 0:
            nx, ny = -nx, -ny
        for k, s in enumerate((0.5, 0.0, -0.5)):
            aa, yy = a + math.degrees(nx * w * s / 0.235), min(0.575, y + ny * w * s)
            rows[k].append(on(rad(aa), yy, out * (0.7 if k != 1 else 1.15))[0])
    return [sheet(name, rows, G["M"]["body"], 60, uv=lambda j, i: _uv(rows[j][i]))]


def beads(name, sd, mat, big, n=10):
    """prayer beads round a hand"""
    hand = G["HAND_AT"][sd]
    c = hand + Vector((0.0, 0.034, -0.004))
    out = []
    for k in range(n):
        a = TAU * k / n
        r = 0.0135 if k else 0.019
        q = c + Vector((math.cos(a) * 0.066, -0.012 * math.cos(a), math.sin(a) * 0.060))
        o = octa(f"{name}{k}", q, r, mat if k else big)
        out.append(o)
    out.append(way(f"{name}t", [c + Vector((0.074, -0.02, 0)), c + Vector((0.080, -0.075, 0.004))], 0.0085, big))
    return out


def octa(name, c, r, mat):
    P = G["P"]
    bm = bmesh.new()
    v = [bm.verts.new(P(*(Vector(c) + Vector(d) * r))) for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0), (0, -1, 0), (0, 0, -1))]
    for a, b, c_ in ((0, 1, 2), (1, 3, 2), (3, 4, 2), (4, 0, 2), (1, 0, 5), (3, 1, 5), (4, 3, 5), (0, 4, 5)):
        bm.faces.new((v[a], v[b], v[c_]))
    return _new(name, bm, mat, None)


def pouch(name, mat, cord, at, k=1.0, sides=6):
    """a drawstring bag; its `cord`, if it's to be seen, round its neck; one with none hung low on a satchel, open below"""
    c = Vector(at)
    round_ = [(math.cos(TAU * i / sides), math.sin(TAU * i / sides)) for i in range(sides)]
    rings = [[c + Vector((x * r * k, y * k, z * r * 0.62 * k)) for x, z in round_] for y, r in ((-0.050, 0.032), (-0.022, 0.050), (0.032, 0.021), (0.050, 0.032))]
    out = [loft(name, rings, mat, shut=(cord is not None, True), sharp=50)]
    if cord:
        out.append(loft(f"{name}c", [[c + Vector((x * 0.0245 * k, (0.032 + dy) * k, z * 0.0245 * 0.66 * k)) for x, z in round_] for dy in (-0.007, 0.007)], cord, shut=(False, False)))
    return out


def in_hand_pouch(name, mat, cord):
    HB = Vector((G["HAND_AT"][1].x + 0.008, 0.0, G["HAND_AT"][1].z + 0.01))
    out = pouch(name, mat, cord, HB + Vector((0, 0.118, 0)), 1.05)
    hb = Vector((HB.x, G["HAND_AT"][1].y + 0.004, HB.z))
    out.append(way(f"{name}s", [HB + Vector((0, 0.156, -0.012)), hb, HB + Vector((0, 0.156, 0.012))], 0.0045, cord))
    return out


def trolley(name, shell, trim, tag):
    """a cabin attendant's case on its two wheels, pulled by its long handle"""
    M = G["M"]
    HB = Vector((G["HAND_AT"][1].x + 0.012, 0.0, G["HAND_AT"][1].z - 0.030))
    out = [case(name, 0.120, 0.118, 0.074, HB + Vector((0.0, 0.081, -0.030)), M[shell], 0.016)]
    f = frame(HB + Vector((0.0372, 0.081, -0.030)), (1, 0, 0))
    for y in (-0.030, 0.030):
        out += decal(f"{name}r{y}", [([(-0.056, y - 0.0025), (0.056, y - 0.0025), (0.056, y + 0.0025), (-0.056, y + 0.0025)], 0.001, M[trim])], f)
    for sd in (-1, 1):
        out.append(octa(f"{name}w{sd}", HB + Vector((sd * 0.026, 0.015, -0.074)), 0.0165, M["fineDark"]))
        out.append(way(f"{name}h{sd}", [HB + Vector((sd * 0.018, 0.138, -0.060)), HB + Vector((sd * 0.018, 0.252, 0.030))], 0.0038, M["silver"]))
    out.append(way(f"{name}g", [HB + Vector((-0.026, 0.256, 0.034)), HB + Vector((0.026, 0.256, 0.034))], 0.0075, M["fineDark"]))
    q = HB + Vector((0.030, 0.150, 0.030))
    out.append(slab(f"{name}t", flat(0.014, 0.020), frame(q, (1, 0.1, 0), turn=0.3), 0.004, M[tag], back=True))
    return out


def bloom(name, c, out_, r, petals, heart):
    """a cut flower's head: five petals, each its point and its two sides, falling away from a round heart"""
    P = G["P"]
    f = frame(c, out_, up=(0.3, 0.0, 1.0))
    ring = lambda k0, rr, z: [f(math.cos(TAU * (k + k0) / 5) * rr * r, math.sin(TAU * (k + k0) / 5) * rr * r, z * r) for k in range(5)]
    tip, dip, mid = ring(0.0, 1.0, 0.0), ring(0.5, 0.70, 0.30), ring(0.5, 0.34, 0.62)
    bm = bmesh.new()
    bm.loops.layers.uv.new("UVMap")
    t, d, m = ([bm.verts.new(P(*q)) for q in r_] for r_ in (tip, dip, mid))
    for k in range(5):
        for tri in ((m[k - 1], d[k - 1], t[k]), (m[k - 1], t[k], m[k]), (t[k], d[k], m[k])):
            bm.faces.new(tri)
    n = Vector(out_).normalized()
    return [_new(name, bm, petals, 40, lambda q: q - Vector(c) + n * r * 0.6)] + decal(f"{name}h", [(disc(0.40, 5, TAU / 10), 0.64, heart)], lambda x, y, z=0.0: f(x * r, y * r, z * r))


def flowers(name):
    """a florist's armful: cut flowers in brown paper, stems down, a ribbon round them"""
    M = G["M"]
    HB = Vector((G["HAND_AT"][1].x + 0.010, G["HAND_AT"][1].y, G["HAND_AT"][1].z + 0.012))
    # (stood up out of the fist, leant out a little)
    a = Vector((0.10, 1.0, 0.16)).normalized()
    s = Vector((0, 0, 1)) - a * a.z
    s.normalize()
    r_ = a.cross(s)
    ring = lambda d, r, j=0.0: [HB + a * d + (r_ * math.cos(TAU * k / 8) + s * math.sin(TAU * k / 8)) * (r * (1 + (j if k % 2 else -j))) for k in range(8)]
    out = [loft(name, [ring(-0.120, 0.012), ring(0.072, 0.066, 0.10), ring(0.058, 0.050, 0.10)], M["kraft"], shut=(True, True), sharp=50)]
    out.append(loft(f"{name}r", [ring(-0.036, 0.0372, 0.081), ring(-0.010, 0.0445, 0.087)], M["fineRed"], shut=(False, False)))
    for k, (x, z, h, r, m, heart) in enumerate(((0.004, 0.032, 0.092, 0.044, "petalPink", "fineGold"), (0.042, -0.012, 0.098, 0.038, "petalWhite", "fineGold"), (-0.040, -0.004, 0.101, 0.039, "petalYellow", "fineWine"),
                                                (0.004, -0.042, 0.108, 0.036, "coral", "fineGold"))):
        out += bloom(f"{name}f{k}", HB + a * h + r_ * x + s * z, a + (r_ * x + s * z) * 11, r, M[m], M[heart])
    for k, (x, z) in enumerate(((0.052, 0.036), (-0.050, 0.040), (-0.036, -0.048))):
        q, d = HB + a * 0.062 + r_ * x * 0.75 + s * z * 0.75, (r_ * x + s * z).normalized()
        e = d.cross(a).normalized() * 0.017
        leaf = [q, q + a * 0.030 + d * 0.014 + e, q + a * 0.066 + d * 0.030, q + a * 0.030 + d * 0.014 - e]
        for back in (False, True):
            bm = bmesh.new()
            bm.loops.layers.uv.new("UVMap")
            bm.faces.new([bm.verts.new(G["P"](*p)) for p in (leaf[::-1] if back else leaf)])
            me = bpy.data.meshes.new(f"{name}l{k}{back}")
            bm.to_mesh(me)
            bm.free()
            o = bpy.data.objects.new(me.name, me)
            bpy.context.collection.objects.link(o)
            G["fin"](o, me.name, M["fineLeaf"])
            out.append(o)
    return out


def satchel_big(name, leather, mark, y0=0.190):
    """a postman's great leather bag on the hip, its flap down its front, a letter stamped on it"""
    M = G["M"]
    c = Vector((0.050, y0 + 0.075, -0.350))
    rings = []
    for y, k in ((-0.082, 0.86), (-0.070, 1.0), (0.070, 1.0), (0.084, 0.80)):
        o = round_box(0.142 * (1 - (1 - k) * 0.4), 0.056 * k, 0.018)
        rings.append([c + Vector((x, y, z)) for x, z in o])
    out = [loft(name, rings, M[leather])]
    f = frame(c + Vector((0, 0.0, -0.0565)), (0, 0, -1))
    out.append(slab(f"{name}f", [(-0.140, 0.066), (-0.140, -0.028), (-0.124, -0.046), (0.124, -0.046), (0.140, -0.028), (0.140, 0.066)], f, 0.007, M[leather]))
    g = frame(c + Vector((0, 0.0, -0.0640)), (0, 0, -1))
    # (an envelope, its flap's two lines)
    out += decal(f"{name}e", [([(-0.044, -0.022), (0.044, -0.022), (0.044, 0.036), (-0.044, 0.036)], 0.0, M["fineWhite"]), ([(-0.044, 0.036), (0.0, 0.002), (0.044, 0.036), (0.044, 0.029), (0.0, -0.006), (-0.044, 0.029)], 0.0015, M[mark])], g)
    # (a few letters standing out of its mouth)
    for k, (x, tilt, m) in enumerate(((-0.060, 0.12, "fineWhite"), (0.006, -0.10, "kraft"), (0.062, 0.18, "fineWhite"))):
        out.append(slab(f"{name}l{k}", [(-0.030, -0.020), (0.030, -0.020), (0.030, 0.030), (-0.030, 0.030)], frame(c + Vector((x, 0.090, 0.004)), (0, 0.05, -1), turn=tilt), 0.004, M[m], back=True))
    return out


def bat_case(name, cloth, trim):
    """a ball player's bat in its case, slung slantwise across the back, his glove hung on it"""
    M = G["M"]
    a = Vector((0.50, 0.86, 0.02)).normalized()
    s = Vector((0, 0, -1))
    r_ = a.cross(s).normalized()
    c = Vector((0.020, 0.40, -0.318))
    ring = lambda d, r: [c + a * d + (r_ * math.cos(TAU * k / 8) + s * math.sin(TAU * k / 8)) * r for k in range(8)]
    out = [loft(name, [ring(-0.262, 0.030), ring(0.022, 0.0365), ring(0.062, 0.0365), ring(0.262, 0.018)], (M[cloth], M[trim]), mats=[0, 1, 0])]
    # (his mitt, open to whoever's behind him, the ball in it)
    g = c + a * -0.150 + s * 0.034 + r_ * 0.030
    mitt = [(-0.040, -0.047), (0.032, -0.049), (0.056, -0.020), (0.060, 0.030), (0.043, 0.062), (0.012, 0.070), (-0.018, 0.063), (-0.034, 0.036), (-0.041, 0.010), (-0.064, 0.030), (-0.074, 0.006), (-0.058, -0.024)]
    f = frame(g, s, turn=-0.25)
    out.append(slab(f"{name}g", mitt, f, 0.030, M["gloveTan"], back=True))
    out.append(loft(f"{name}b", [[f(0.004 + math.cos(TAU * k / 8) * r, 0.016 + math.sin(TAU * k / 8) * r, z) for k in range(8)] for z, r in ((0.028, 0.031), (0.045, 0.026), (0.056, 0.012))], M["fineWhite"], shut=(False, True), sharp=60))
    return out


def fan_discs(name):
    """a cooled jacket's two fans in its back"""
    M = G["M"]
    out = []
    for sd in (-1, 1):
        p, n = G["on_shirt"](rad(180 - sd * 27), 0.335, 0.026)
        f = frame(p, Vector((n.x, 0.0, n.z)).normalized())
        out.append(slab(f"{name}{sd}", disc(0.046, 10), f, 0.012, M["fanDark"]))
        blades = []
        for k in range(5):
            a = TAU * k / 5
            blades.append(([(0.010 * math.cos(a + 1.2), 0.010 * math.sin(a + 1.2)), (0.036 * math.cos(a), 0.036 * math.sin(a)), (0.036 * math.cos(a + 0.55), 0.036 * math.sin(a + 0.55))], 0.0130, M["fanGrey"]))
        blades.append((disc(0.011, 6), 0.0145, M["fineDark"]))
        out += decal(f"{name}b{sd}", blades, f)
    return out


def recorder(name):
    """what a schoolgirl has on her satchel: her recorder standing out of it in its case, her lunch bag hung at its side, a charm against accidents"""
    M = G["M"]
    # (its mouth out of the case's; its foot in the satchel)
    a, b = Vector((-0.074, 0.46, -0.322)), Vector((-0.0885, 0.655, -0.3025))
    d = (b - a).normalized()
    s = d.cross(Vector((0, 0, 1))).normalized()
    t = s.cross(d)
    out = [loft(f"{name}r", [[a.lerp(b, u) + (s * x + t * z) * r for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for u, r in ((0.0, 0.0112), (0.82, 0.0112), (1.0, 0.0082))],
                (M["recorder"], M["fineWhite"]), shut=(False, True), mats=[0, 1])]
    out += pouch(f"{name}p", M["petalYellow"], None, Vector((0.172, 0.262, -0.312)), 0.90, 5)
    return out


def head_back(head, hairs, ways=90):
    """the faces of `head` that no one sees under any of `hairs`, moved out into a mesh of their own (FolkHeadBack): each face's middle and corners looked at
    from every way out, a head of hair or the head itself in it"""
    from mathutils.bvhtree import BVHTree
    trees = [BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [list(p.vertices) for p in o.data.polygons]) for o in [head] + hairs]
    out = []
    for i in range(ways):
        z = 1 - 2 * (i + 0.5) / ways
        r, a = math.sqrt(1 - z * z), i * math.pi * (3 - math.sqrt(5))
        out.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    me, mw = head.data, head.matrix_world

    def unseen(p):
        n = (mw.to_3x3() @ p.normal).normalized()
        c = mw @ p.center
        at = [q + n * 0.0005 for q in [c] + [(mw @ me.vertices[v].co).lerp(c, 0.06) for v in p.vertices]]
        look = [d for d in out if d.dot(n) >= 0.05]
        return all(t.ray_cast(q, d, 0.8)[0] is not None or trees[0].ray_cast(q + d * 0.001, d, 0.8)[0] is not None for t in trees[1:] for q in at for d in look)
    gone = {p.index for p in me.polygons if unseen(p)}
    # (each corner's normal as it was, the two still one round: a face beside the cut would be lit as an edge's)
    was = [tuple(n.vector) for n in me.corner_normals]
    kept = {back: [was[i] for p in me.polygons if (p.index in gone) == back for i in p.loop_indices] for back in (False, True)}
    o = head.copy()
    o.data = me.copy()
    o.name = o.data.name = "FolkHeadBack"
    bpy.context.collection.objects.link(o)
    for q, back in ((head, False), (o, True)):
        bm = bmesh.new()
        bm.from_mesh(q.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.index in gone) != back], context="FACES")
        bm.to_mesh(q.data)
        bm.free()
        q.data.normals_split_custom_set(kept[back])
    G["parts"].append(o)
    print("HEADBACK", len(gone), "faces unseen under", len(hairs), "heads of hair")


#: what's looked at on its own for faces no one sees: carried, put down, moved about; not what the body or the head behind it might hide
ALONE = ("randoseru", "bagMomiji", "bagTsukimi", "bagShirasagi", "pouch", "trolley", "postbag", "schoolthings", "ropeband", "headtowel")


def unseen(parts, ways=220):
    """the faces of those things that nothing's seen of from anywhere (a bag's side under its own pocket), taken off: each face's middle, corners and sides
    looked at from every way out, only what's turned to the eye in the way of it (a back isn't drawn: seen through)"""
    from mathutils.bvhtree import BVHTree
    out = []
    for i in range(ways):
        z = 1 - 2 * (i + 0.5) / ways
        r, a = math.sqrt(1 - z * z), i * math.pi * (3 - math.sqrt(5))
        out.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    done = {}
    for o in parts:
        if o.name[9:] not in ALONE or not o.name.startswith("Folk_acc_"):
            continue
        me, mw = o.data, o.matrix_world
        r3 = mw.to_3x3()
        tree = BVHTree.FromPolygons([mw @ v.co for v in me.vertices], [list(p.vertices) for p in me.polygons])

        def clear(q, d):
            for _ in range(12):
                hit, n, _i, _d = tree.ray_cast(q, d, 1.3)
                if hit is None:
                    return True
                if n.dot(d) > 1e-4:
                    return False
                q = hit + d * 2e-4
            return True
        gone = set()
        for p in me.polygons:
            n = (r3 @ p.normal).normalized()
            c, vs = mw @ p.center, [mw @ me.vertices[v].co for v in p.vertices]
            at = [c] + [v.lerp(c, 0.10) for v in vs] + [((vs[i] + vs[i - 1]) / 2).lerp(c, 0.06) for i in range(len(vs))]
            look = [d for d in out if d.dot(n) >= 0.04]
            if not any(clear(q + n * 0.0008, d) for q in at for d in look):
                gone.add(p.index)
        if not gone:
            continue
        was = [tuple(n.vector) for n in me.corner_normals]
        kept = [was[i] for p in me.polygons if p.index not in gone for i in p.loop_indices]
        done[o.name[9:]] = sum(len(p.vertices) - 2 for p in me.polygons if p.index in gone)
        bm = bmesh.new()
        bm.from_mesh(me)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.faces[i] for i in gone], context="FACES")
        bm.to_mesh(me)
        bm.free()
        me.normals_split_custom_set(kept)
    print("UNSEEN", done)


def make(g):
    """every shape, made with folk.py's own hands (`g`: its names)"""
    G.update(g)
    from mathutils.bvhtree import BVHTree
    G["BVH"] = lambda o: BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [list(p.vertices) for p in o.data.polygons])
    first = len(g["parts"])
    M, P, C, R, acc, rb = g["M"], g["P"], g["C"], g["R"], g["acc"], g["rb"]
    pbr, lin, on, tube, sphere, lathe = g["pbr"], g["lin"], g["on_shirt"], g["tube"], g["sphere"], g["lathe"]
    for k, hexs in dict(fineGold="#e2b43c", fineWhite="#f6f3ec", fineRed="#c8302a", fineWine="#7c1f2c", fineNavy="#1c2c50", fineSky="#6fa9d2", fineSilver="#d5dbe2", fineDark="#22201e", fineLeaf="#5a8a4c").items():
        M[k] = pbr(f"FolkFine{k[4:]}", lin(hexs), rough=0.4)
    for k, hexs in dict(ribWine="#8e2132", ribNavy="#24386c", ribRed="#c9322c", ribSky="#79b1d9", bagNavy="#26345a", bagLeather="#4a3226", bagStrapL="#33211a", bagWhite="#eeeae0", bagSky="#5f9ccb", bagSkyStrap="#4a86ba", wool="#8b8f98", woolDark="#5a3f3a", woolRed="#a83a34",
                        woolCream="#e8dfcc", fanGrey="#c4c8cc", fanDark="#2c3036", towel="#f3f0e8").items():
        M[k] = pbr(f"Folk{k[0].upper()}{k[1:]}", lin(hexs), rough=0.7)
    b = lambda y, d: rb(y) + d
    # ---- hems
    # (a school's pleated skirt: twelve pleats, to the knee)
    acc("pleats", [bell("pleats", [(0.300, b(0.30, 0.003)), (0.082, 0.314)], 24, lip=(0.008, -0.022), folds=(0.0, 0.0105))])
    # (a blazer's or a uniform jacket's hem over it, parted a little in front; a blouse's, straight)
    part = lambda a, k: (0.030 * max(0.0, 1 - abs(math.sin(a / 2)) / 0.14)) if k == 1 else 0.0
    acc("jackethem", [bell("jackethem", [(0.335, b(0.335, 0.0015)), (0.250, b(0.25, 0.019))], 16, lip=(0.006, -0.017), lift=part)])
    acc("blousehem", [bell("blousehem", [(0.330, b(0.33, 0.0015)), (0.268, b(0.268, 0.016))], 12, lip=(0.005, -0.012))])
    # (a coat's, to the knee, open in front)
    acc("coathem", [bell("coathem", [(0.315, b(0.315, 0.002)), (0.200, 0.279), (0.080, 0.306)], 16, lip=(0.007, -0.020), slits=(0.4, 2.2, 6.5))])
    # (a happi's, to the hip, open in front)
    acc("happihem", [bell("happihem", [(0.325, b(0.325, 0.002)), (0.168, b(0.168, 0.034))], 16, lip=(0.006, -0.020), slits=(1.0, 8.0))])
    # (a scaffolder's trousers (鳶服's 超ロング): two legs, each a balloon gathered in at the ankle)
    lobes = []
    for y, base, puff in ((0.262, b(0.262, 0.001), 0.004), (0.175, 0.258, 0.050), (0.090, 0.226, 0.066), (0.030, 0.150, 0.040)):
        lobes.append([Vector((math.sin(a) * r, y, math.cos(a) * r)) for a in (TAU * i / 20 for i in range(20)) for r in (base + puff * abs(math.sin(a)) ** 0.75,)])
    lobes = [r + [r[0]] for r in lobes]
    acc("tobi", [sheet("tobi", lobes, M["body"], 60, uv=lambda j, i: ((i / 20 + 0.5) % 1.0 if i < 20 else 0.5, lobes[j][0].y / G["BODY_TOP"]))])
    # ---- collars, ribbons
    acc("sailor", sailor_collar("sailor"))
    # (one of each: another's colour of the same is laid on it in the game (scene/people/folkLooks' DYED))
    acc("scarfRedPins", knot("scarfRed", M["ribRed"]))
    acc("bowWinePins", bow("bowWine", M["ribWine"], on_chest(0, 0.478, 0.006), 1.25))
    acc("muffler", muffler("muffler", (M["wool"], M["woolCream"])))
    # ---- a stand collar, a sailor's cuffs, the three schools' bags
    acc("standcollar", stand_collar("standcollar"))
    acc("pipedcollar", stand_collar("pipedcollar", False))
    # (the arms and hands lettered as folk.py's: L the one at -x)
    acc("sailorArmL", cuffs("sailorArmL", -1))
    acc("sailorArmR", cuffs("sailorArmR", 1))
    acc("bagMomiji", school_bag("bagMomiji", "bagNavy", "ribWine", "fineWine", "fineSky"))
    acc("bagTsukimi", satchel("bagTsukimi", "bagLeather", "fineDark"))
    acc("bagShirasagi", enamel("bagShirasagi", "bagWhite", "bagSky", "fineNavy"))
    acc("bagShirasagiBelts", strap_across("bagShirasagiBelts", M["bagSkyStrap"], ends=((-0.078, 0.350, -0.330), (0.168, 0.350, -0.318))))
    # ---- hats
    for k, hexs in dict(brimhat="#f2c62a").items():
        M[k] = pbr("FolkBrimHat", lin(hexs), rough=0.6)
    for k, hexs in dict(policeNavy="#26345c", policePeak="#1b1c22", postNavy="#2c4274", postRed="#c23a30", hatNavy="#2b3b6b", dutyBlack="#2a2c33", kraft="#c79a63", petalPink="#ee8fb0", petalWhite="#fbf5ec",
                        petalYellow="#f3c93c", woodPale="#d9b27c", recorder="#efe3c4", teamGreen="#2d6b4a", teamWine="#7d2436", gloveTan="#a8683a", caseBlack="#33363f", beadBrown="#6a4128", beadRed="#a02c22", kerchief="#d8574a", postStrap="#a8683a", trolleyNavy="#34477a",
                        pouchRed="#c23b3b", coral="#e0604f", paper="#fbf3dc").items():
        M[k] = pbr(f"Folk{k[0].upper()}{k[1:]}", lin(hexs), rough=0.6)
    acc("brimhat", tipped(brim_hat("brimhat"), 11))
    acc("policecap", tipped(peaked("policecap", M["policeNavy"], M["policeNavy"], M["policePeak"], sun_badge("policecapB", 0.040, "fineGold", "policeNavy", "fineGold"), M["policePeak"]), 9))
    acc("postcap", tipped(peaked("postcap", M["postNavy"], M["postRed"], M["policePeak"], letter_badge("postcapB"), M["fineGold"], top=0.322, wide=0.056, rise=0.016), 9))
    acc("ropeband", rope_band("ropeband", (M["towel"], M["fineNavy"])))
    acc("headtowel", head_towel("headtowel", M["towel"], M["ribSky"]))
    acc("kerchief", kerchief("kerchief", M["kerchief"], M["fineWhite"]))
    acc("cabinhat", garrison("cabinhat", M["hatNavy"], M["fineGold"], M["fineGold"]))
    acc("teamcapT", tipped(team_cap("teamcapT", M["teamWine"], M["fineWhite"], LETTER_T), 12))
    acc("teamcapK", tipped(team_cap("teamcapK", M["teamGreen"], M["petalYellow"], LETTER_K), 12))
    # (the rescue squad's: the number anyone here rings for a fire)
    acc("rescuecap", tipped(team_cap("rescuecap", M["policeNavy"], M["fineGold"], [((x, 0.42), (x, -0.42)) for x in (-0.62, -0.18)] + [((0.24, 0.42), (0.62, 0.42)), ((0.24, 0.42), (0.24, 0.02)), ((0.24, 0.02), (0.62, 0.02)), ((0.62, 0.42), (0.62, -0.42)), ((0.62, -0.42), (0.26, -0.42))]), 12))
    # ---- the shrine maiden's: her sleeves, her hakama and its cords, the chihaya's cords, a pouch, her hairpin
    acc("hakama", [bell("hakama", [(0.372, b(0.372, 0.004)), (0.215, 0.276), (0.026, 0.316)], 20, lip=(0.006, -0.020), folds=(0.0, 0.004, 0.011))])
    acc("hakamabowPins", cords("hakamabow", M["ribRed"]))
    for sd, s_ in ((-1, "L"), (1, "R")):
        acc(f"mikoArm{s_}", wide_sleeve(f"miko{s_}", sd, M["ribRed"]))
        acc(f"robeArm{s_}", wide_sleeve(f"robe{s_}", sd))
        acc(f"yukataArm{s_}", wide_sleeve(f"yukata{s_}", sd, v=(0.80, 0.56)))
        acc(f"happiArm{s_}", wide_sleeve(f"happi{s_}", sd, None, 0.128, 0.084))
    acc("chihayaPins", bow("chihaya", M["ribRed"], on_chest(0, 0.440, 0.010), 0.95, 0.090, droop=0.34))
    acc("pouch", in_hand_pouch("pouch", M["pouchRed"], M["fineGold"]))
    at = g["head_at"]
    q = lambda a, e, o: (at(rad(a), rad(e), o), at(rad(a), rad(e), o) - C)
    hp = []
    for k, (a, e, m, r) in enumerate(((58, 40, "ribRed", 0.040), (74, 52, "fineWhite", 0.032), (70, 26, "fineWhite", 0.028))):
        p_, n_ = q(a, e, 0.036)
        hp += flower_pin(f"hairpin{k}", p_, n_, M[m], M["fineGold"], r)
    for k, a in enumerate((60, 70, 80)):
        p_ = at(rad(a), rad(20), 0.036)
        hp.append(cord(f"hairpint{k}", [p_, p_ + Vector((0.004, -0.050 - 0.012 * (k % 2), 0.0))], 0.0042, M["fineGold"]))
    acc("flowerpin", hp)
    # ---- a monk's stole and beads; a girl's collar; an officer's belt; the office's pass
    acc("kesa", sash("kesa"))
    acc("beadsHandR", beads("beads", 1, M["beadBrown"], M["beadRed"]))
    acc("roundcollarPins", round_collar("roundcollar", M["fineWhite"]))
    acc("dutybeltPins", duty_belt("dutybelt"))
    acc("idcardPins", id_card("idcard", M["ribNavy"], M["fineWhite"]))
    acc("badgePins", sun_badge("badge", 0.020, "fineGold", "policeNavy", "fineGold")(*[on(rad(27), 0.440, d)[0] if d < 1 else on(rad(27), 0.440, 0)[1] for d in (0.004, 1)]))
    w_ = on_chest(26, 0.440, 0.004)
    acc("wingsPins", decal("wings", [([(-0.040, 0.012), (-0.010, -0.007), (0.010, -0.007), (0.040, 0.012), (0.012, 0.007), (-0.012, 0.007)], 0.0, M["fineGold"]), (disc(0.010, 8), 0.0015, M["fineGold"])], w_))
    acc("neckscarfPins", neck_scarf("neckscarf", M["coral"], M["fineWhite"]))
    # ---- coats, a hood, an apron; a fire watch's clappers; a cooled jacket's fans
    acc("coatcollar", coat_collar("coatcollar"))
    acc("hood", hood("hood"))
    acc("apronfront", apron_front("apronfront"))
    acc("pencil", [bell("pencil", [(0.300, b(0.30, 0.003)), (0.190, 0.2635), (0.098, 0.256)], 12, lip=(0.006, -0.018))])
    acc("lantern", lantern("lantern"))
    acc("fansPins", fan_discs("fans"))
    acc("workbeltPins", ring_belt("workbelt", M["bagStrapL"], 0.318, 0.036, 0.010, M["fineSilver"]) + [slab("workbeltp", flat(0.035, 0.043), on_hip(-62, 0.290, 0.012), 0.036, M["gloveTan"]),
                                                                                                    way("workbelth", [on(rad(-62), 0.345, 0.034)[0], on(rad(-62), 0.372, 0.036)[0]], 0.008, M["fineSilver"])])
    # ---- what they carry
    acc("trolley", trolley("trolley", "trolleyNavy", "fineSilver", "fineRed"))
    acc("flowers", flowers("flowers"))
    acc("postbag", satchel_big("postbag", "gloveTan", "postRed"))
    acc("postbagBelts", strap_across("postbagBelts", M["postStrap"], 0.030, ends=((-0.080, 0.342, -0.332), (0.180, 0.342, -0.318))))
    acc("batcaseBelts", one_strap("batcaseBelts", M["caseBlack"], (0.118, 0.575, -0.300), (-0.030, 0.300, -0.296)))
    acc("batcase", bat_case("batcase", "caseBlack", "fineRed"))
    acc("schoolthings", recorder("schoolthings"))
    # ---- crests
    for s in ("momiji", "tsukimi", "shirasagi"):
        acc(f"crest_{s}Pins", crest(f"crest_{s}", s, on_chest(27, 0.434, 0.0035)))
    print("FOLKWEAR", {o.name[9:]: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in g["parts"][first:] if o.name.startswith("Folk_acc_")})
