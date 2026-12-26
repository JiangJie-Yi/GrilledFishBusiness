"""(items 1970, 1971) What the shop's gas runs through, made once for the meter outside and for the stoves in the kitchen: pipe bent round its corners, elbows,
union nuts, cocks with a lever, the ribbed metal hose, rounded pressed-steel cases. The game's frame (three's) throughout: y up; P() puts it into
Blender's. Round things 8 to 24 segments, no end a fan (common.ladder_fill), every flat end shaded flat.
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from common import ladder_fill


def P(x, y, z):
    return Vector((x, -z, y))


def link(name, bm, mat, smooth=True, recalc=True):
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    if smooth is not None:
        for p in o.data.polygons:
            p.use_smooth = smooth
    return o


def rounded(pts, r, steps=4):
    """a run of straight pipe through `pts` ((x, y, z) each), every corner bent round at radius `r` in `steps`: its points in order"""
    v = [Vector(p) for p in pts]
    out = [v[0]]
    for a, b, c in zip(v, v[1:], v[2:]):
        u, w = (a - b).normalized(), (c - b).normalized()
        turn = u.angle(w)
        if turn > math.pi - 1e-3:
            continue
        d = min(r / math.tan(turn / 2), (a - b).length * 0.49, (c - b).length * 0.49)
        rr = d * math.tan(turn / 2)
        p0, p1 = b + u * d, b + w * d
        o = b + (u + w).normalized() * (rr / math.sin(turn / 2))
        e0, e1 = p0 - o, p1 - o
        sweep = e0.angle(e1)
        for k in range(steps + 1):
            t = k / steps
            out.append(o + (e0 * math.sin((1 - t) * sweep) + e1 * math.sin(t * sweep)) / math.sin(sweep))
    out.append(v[-1])
    return out


def tube(name, pts, r, segs, mat, cap0=False, cap1=False, uv_len=0.1, r_of=None):
    """a pipe (or a hose) through `pts` in order, `r` thick: its UVs once round it (u) and a picture every `uv_len` along it (v); `r_of(k)` its radius
    at the k-th point instead"""
    v = [Vector(p) for p in pts]
    n = len(v)
    tans = [((v[min(n - 1, i + 1)] - v[max(0, i - 1)]).normalized()) for i in range(n)]
    side = tans[0].cross(Vector((0, 1, 0)))
    if side.length < 1e-3:
        side = tans[0].cross(Vector((0, 0, 1)))
    side.normalize()
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rings, along = [], [0.0]
    for i in range(n):
        if i:
            # (the ring carried round the bend without twisting)
            ax = tans[i - 1].cross(tans[i])
            if ax.length > 1e-6:
                side = Matrix.Rotation(tans[i - 1].angle(tans[i]), 3, ax.normalized()) @ side
            along.append(along[-1] + (v[i] - v[i - 1]).length)
        up = tans[i].cross(side).normalized()
        rr = r_of(i) if r_of else r
        rings.append([bm.verts.new(P(*(v[i] + side * (rr * math.cos(2 * math.pi * k / segs)) + up * (rr * math.sin(2 * math.pi * k / segs))))) for k in range(segs)])
    for i in range(n - 1):
        for k in range(segs):
            k2 = (k + 1) % segs
            f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
            f.smooth = True
            for lp, uv in zip(f.loops, ((k, i), (k + 1, i), (k + 1, i + 1), (k, i + 1))):
                lp[uvl].uv = (uv[0] / segs, along[uv[1]] / uv_len)
    for on, ring in ((cap0, rings[0]), (cap1, rings[-1])):
        if on:
            for f in ladder_fill(bm, ring):
                f.smooth = False
                for lp in f.loops:
                    lp[uvl].uv = (0.5, 0.0)
    return link(name, bm, mat, smooth=None)


AXES = {"x": (Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))), "y": (Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0))),
        "z": (Vector((0, 0, 1)), Vector((1, 0, 0)), Vector((0, 1, 0)))}


def turned(name, prof, segs, mat, at=(0, 0, 0), axis="y", cap0=True, cap1=True, sharp=35.0, phase=0.0, uv=None):
    """a thing turned about `axis` through `at`: `prof` (radius, along) from its foot; its ends shut with ladders; edges sharper than `sharp` degrees
    kept hard (a nut's, a collar's lip). `uv`: 'flat' lays its picture over it along the axis (its widest the picture's edge)"""
    ax, e1, e2 = AXES[axis] if isinstance(axis, str) else axis
    c = Vector(at)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    R = max(r for r, _ in prof)
    rings = [[bm.verts.new(P(*(c + ax * t + e1 * (r * math.cos(phase + 2 * math.pi * k / segs)) + e2 * (r * math.sin(phase + 2 * math.pi * k / segs)))))
              for k in range(segs)] for r, t in prof]
    where = {}
    for i, ring in enumerate(rings):
        for k, vt in enumerate(ring):
            where[vt] = (i, k)
    for i in range(len(rings) - 1):
        for k in range(segs):
            k2 = (k + 1) % segs
            f = bm.faces.new((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
            f.smooth = True
            for lp, q in zip(f.loops, ((k, i), (k + 1, i), (k + 1, i + 1), (k, i + 1))):
                lp[uvl].uv = (q[0] / segs, q[1] / max(1, len(prof) - 1))
    for on, ring in ((cap0, rings[0]), (cap1, rings[-1])):
        if on:
            for f in ladder_fill(bm, ring):
                f.smooth = False
    if uv == "flat":
        for f in bm.faces:
            for lp in f.loops:
                i, k = where[lp.vert]
                r = prof[i][0]
                lp[uvl].uv = (0.5 + r * math.cos(phase + 2 * math.pi * k / segs) / (2 * R), 0.5 + r * math.sin(phase + 2 * math.pi * k / segs) / (2 * R))
    o = link(name, bm, mat, smooth=None)
    o.data.set_sharp_from_angle(angle=math.radians(sharp))
    return o


def hexnut(name, mat, at, axis, r, length):
    """a union's nut: six flats, its corners turned off at both ends"""
    c = 0.86
    return turned(name, [(r * c, 0.0), (r, length * 0.16), (r, length * 0.84), (r * c, length)], 6, mat, at=at, axis=axis, sharp=20.0, phase=math.pi / 6)


def rounded_rect(w, h, r, steps=3):
    """a rectangle `w` by `h` about the middle, its corners rounded at `r` in `steps`: its points round it (x, y), from the right side's foot"""
    out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0.0), (-w / 2 + r, h / 2 - r, 90.0), (-w / 2 + r, -h / 2 + r, 180.0), (w / 2 - r, -h / 2 + r, 270.0)):
        for k in range(steps + 1):
            a = math.radians(a0 + 90.0 * k / steps)
            out.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return out


def pressed(name, sections, mat, at=(0, 0, 0), steps=3, cap0=False, cap1=True, sharp=32.0, uv=None, facing="z"):
    """a pressed-steel case: rounded rectangles one behind another, `sections` (w, h, corner, depth) from the back to the front, its front shut with a
    ladder. `facing` which way its front looks ('z' out from the wall, 'y' up). `uv` (u0, v0, u1, v1): its picture laid flat over it from its front, the
    widest section filling that rectangle"""
    c = Vector(at)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    W, H = max(s[0] for s in sections), max(s[1] for s in sections)
    flat, rings = {}, []
    for w, h, r, d in sections:
        ring = []
        for x, y in rounded_rect(w, h, r, steps):
            q = Vector((x, y, d)) if facing == "z" else Vector((x, d, -y))
            vt = bm.verts.new(P(*(c + q)))
            flat[vt] = (x / W + 0.5, y / H + 0.5)
            ring.append(vt)
        rings.append(ring)
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for k in range(n):
            f = bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
            f.smooth = True
    for on, ring in ((cap0, rings[0]), (cap1, rings[-1])):
        if on:
            for f in fill_rect(bm, ring, steps):
                f.smooth = True
    u0, v0, u1, v1 = uv or (0.0, 0.0, 1.0, 1.0)
    for f in bm.faces:
        for lp in f.loops:
            x, y = flat[lp.vert]
            lp[uvl].uv = (u0 + x * (u1 - u0), v0 + y * (v1 - v0))
    o = link(name, bm, mat, smooth=None)
    o.data.set_sharp_from_angle(angle=math.radians(sharp))
    return o


def fill_rect(bm, ring, steps):
    """a rounded rectangle's ring (rounded_rect's order: four corners of steps + 1 points) shut with strips straight across it from one side's points to
    the other's: no long sliver, no fan"""
    m = steps + 1
    # (its right side's points upward: the last corner's, then the first's; its left side's upward: the third's backward, then the second's backward)
    right = ring[3 * m:] + ring[:m]
    left = ring[m:3 * m][::-1]
    return [bm.faces.new((left[k], right[k], right[k + 1], left[k + 1])) for k in range(2 * m - 1)]


def box(name, x0, x1, y0, y1, z0, z1, mat, bev=0.0, segs=1, uv=1.0):
    """a block, its edges taken off by `bev`; its UVs `uv` metres to a picture, laid flat over each face"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for vt in bm.verts:
        a, b, c = vt.co
        vt.co = P(x0 + (a + 0.5) * (x1 - x0), y0 + (c + 0.5) * (y1 - y0), z0 + (0.5 - b) * (z1 - z0))
    if bev:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=segs, profile=0.5, affect="EDGES")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uvl = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal
        for lp in f.loops:
            c = lp.vert.co
            a = (c.x, c.y) if abs(n.z) >= max(abs(n.x), abs(n.y)) else ((c.y, c.z) if abs(n.x) > abs(n.y) else (c.x, c.z))
            lp[uvl].uv = (a[0] / uv, a[1] / uv)
    return link(name, bm, mat, smooth=False, recalc=False)


def quad(name, pts, mat, uvs=((0, 0), (1, 0), (1, 1), (0, 1))):
    """one face, its UVs `uvs` from its first corner, its front the way its corners go round (anticlockwise as it's seen)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
    for lp, uv in zip(f.loops, uvs):
        lp[uvl].uv = uv
    return link(name, bm, mat, smooth=False, recalc=False)


def lever(name, mat, at, length, wide, thick, direction=(0, 1, 0), out=(0, 0, 1), crank=0.012):
    """a cock's flat lever: from its spindle at `at` out along `direction`, its hub round, raised `crank` toward `out` as it goes (so fingers get round
    it), its end rounded: a strip `wide` across and `thick`"""
    d, o_ = Vector(direction).normalized(), Vector(out).normalized()
    s = d.cross(o_).normalized()
    c = Vector(at)
    prof = [(-0.6 * wide, 0.34, 0.0), (-0.2 * wide, 0.62, 0.0), (0.5 * wide, 0.62, 0.0), (0.34 * length, 0.42, crank), (0.86 * length, 0.5, crank), (0.97 * length, 0.4, crank), (length, 0.2, crank)]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rows = []
    for t, half, up in prof:
        m = c + d * t + o_ * up
        rows.append([bm.verts.new(P(*(m + s * (k * half * wide) + o_ * h))) for k, h in ((-1, 0.0), (1, 0.0), (1, thick), (-1, thick))])
    for a, b in zip(rows, rows[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(rows[0][::-1])
    bm.faces.new(rows[-1])
    # (its picture along it (u) and across it (v))
    for f in bm.faces:
        for lp in f.loops:
            q = Vector((lp.vert.co.x, lp.vert.co.z, -lp.vert.co.y)) - c
            lp[uvl].uv = (min(1.0, max(0.0, q.dot(d) / length)), min(1.0, max(0.0, 0.5 + q.dot(s) / wide)))
    o = link(name, bm, mat, smooth=True)
    o.data.set_sharp_from_angle(angle=math.radians(35))
    return o


def tris(parts):
    return {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts if o.type == "MESH"}


def rooted(name, parts):
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    for o in parts:
        if o.parent is None:
            o.parent = root
    return root


def look(target, eye, energy=4.0, world=(0.45, 0.45, 0.46), sun=(1, 3, 2), lens=50.0):
    """a camera and a light for the picture of it"""
    t = P(*target)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    cam.data.lens = lens
    bpy.context.collection.objects.link(cam)
    cam.location = P(*eye)
    cam.rotation_euler = (t - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = energy
    bpy.context.collection.objects.link(lt)
    lt.location = t + P(*sun)
    lt.rotation_euler = (t - lt.location).to_track_quat("-Z", "Y").to_euler()
    w = bpy.data.worlds.new("PreviewWorld")
    w.color = world
    bpy.context.scene.world = w
