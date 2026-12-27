"""Leaves, flowers and grass made one way (item 2006, the owner's 「所有的葉子、花、草，都統一做法，看起來一片一片的，也比較省效能。」, the nandina
by the door his example): each leaf a small pointed piece of its own, folded a little along its midrib, two to four triangles (eight, a big one seen close); a flower its
petals, one by one; a stalk a thin strip. No cards with a picture cut out by its alpha.

What's made here has the one material, "Foliage", with no picture in the file: its colour's in its points (its foot, its middle, its tip),
its veins one small picture the game draws (src/scene/props/foliage.ts: near white, tinted by the points; four rows along u: ROWS), the one
double-sided toon material for every plant there, so all of them that stand still go in one draw. The rows' numbers are the game's too.

    f = Foliage("WillowLeaves", to=P)            # `to`: the caller's frame into Blender's; `up`: up in the caller's frame
    f.leaf(root, tip, 0.012, "#2f5a24", "#7fa04a")
    parts.append(f.done())
"""
import math

import bpy
from mathutils import Vector

ROWS = {"leaf": 0, "blade": 1, "petal": 2, "plain": 3}      # (from the picture's top; its u along the leaf, foot to tip)
EDGE = 0.1                                                  # (how far inside its row a leaf's edges keep)


def lin(c):
    """"#rrggbb" or three sRGB numbers, as linear ones"""
    if isinstance(c, str):
        c = tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return tuple(q / 12.92 if q <= 0.04045 else ((q + 0.055) / 1.055) ** 2.4 for q in c)


def mixed(a, b, t):
    """two linear colours mixed"""
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


class Foliage:
    def __init__(self, name, to=None, up=(0, 1, 0)):
        self.name, self.to, self.up = name, to or (lambda x, y, z: Vector((x, y, z))), Vector(up)
        self.v, self.f, self.uv, self.c = [], [], [], []
        self.leaves = 0

    # ---- one face: its corners (the caller's frame), where each is in its row (along, across 0..1), its colour there (linear)
    def face(self, pts, at, cols, row="leaf"):
        n = len(self.v)
        self.v += [tuple(self.to(*p)) for p in pts]
        self.f.append(tuple(range(n, n + len(pts))))
        r = ROWS[row]
        self.uv.append([(0.01 + 0.98 * u, 1 - (r + EDGE + (1 - 2 * EDGE) * w) / 4) for u, w in at])
        self.c.append([tuple(c) for c in cols])

    def _frame(self, a, b, twist=0.0):
        d = b - a
        s = d.cross(self.up)
        s = s.normalized() if s.length > 1e-6 else Vector((1, 0, 0))
        n = s.cross(d).normalized()
        if twist:
            s, n = s * math.cos(twist) + n * math.sin(twist), n * math.cos(twist) - s * math.sin(twist)
        return d, s, n

    def leaf(self, root, tip, width, foot, end, n=2, at=0.42, fold=0.22, arch=0.0, twist=0.0, row="leaf", mid=None, fit=None):
        """a pointed leaf from `root` to `tip`, `width` across `at` of the way along it, its edges folded up off its midrib by `fold` of its
        width, its colour from `foot` to `end` (linear), `mid` where it's widest if given. n = 2: two halves, their midrib straight. 4: its
        midrib's middle up off the line between its ends by `arch` (of its length), so it hangs over. 6: a fuller, rounder outline (two places
        across it, not one) and no fold (its picture's midrib and halves tell it), 4 triangles, arched the same. 8: that, folded, for a big
        leaf seen close. False, and nothing made, if a corner of it doesn't `fit`"""
        a, b = Vector(root), Vector(tip)
        d, s, up = self._frame(a, b, twist)
        L = d.length
        m_ = mid or mixed(foot, end, at)
        def row_at(t, w, k):
            m = a + d * t + up * (arch * L * k)
            return m, m - s * (w / 2) + up * (fold * w), m + s * (w / 2) + up * (fold * w)
        if n in (6, 8):
            t1, t2 = at * 0.72, min(0.86, at + (1 - at) * 0.45)
            m1, l1, r1 = row_at(t1, width * 0.94, 0.85)
            m2, l2, r2 = row_at(t2, width * 0.74, 0.8)
            pts = [a, m1, l1, r1, m2, l2, r2, b]
        else:
            m, l, r = row_at(at, width, 1.0 if n == 4 else 0.0)
            pts = [a, m, l, r, b]
        if fit is not None and not all(fit(p) for p in pts):
            return False
        if n == 2:
            self.face([a, r, b], [(0, 0.5), (at, 1), (1, 0.5)], [foot, m_, end], row)
            self.face([a, b, l], [(0, 0.5), (1, 0.5), (at, 0)], [foot, end, m_], row)
        elif n == 4:
            self.face([a, r, m], [(0, 0.5), (at, 1), (at, 0.5)], [foot, m_, m_], row)
            self.face([a, m, l], [(0, 0.5), (at, 0.5), (at, 0)], [foot, m_, m_], row)
            self.face([m, r, b], [(at, 0.5), (at, 1), (1, 0.5)], [m_, m_, end], row)
            self.face([m, b, l], [(at, 0.5), (1, 0.5), (at, 0)], [m_, end, m_], row)
        elif n == 6:
            c1, c2 = mixed(foot, m_, 0.8), mixed(m_, end, 0.5)
            self.face([a, r1, l1], [(0, 0.5), (t1, 0.97), (t1, 0.03)], [foot, c1, c1], row)
            self.face([l1, r1, r2, l2], [(t1, 0.03), (t1, 0.97), (t2, 0.88), (t2, 0.12)], [c1, c1, c2, c2], row)
            self.face([l2, r2, b], [(t2, 0.12), (t2, 0.88), (1, 0.5)], [c2, c2, end], row)
        else:
            c1, c2 = mixed(foot, m_, 0.8), mixed(m_, end, 0.5)
            self.face([a, r1, m1], [(0, 0.5), (t1, 0.97), (t1, 0.5)], [foot, c1, c1], row)
            self.face([a, m1, l1], [(0, 0.5), (t1, 0.5), (t1, 0.03)], [foot, c1, c1], row)
            self.face([m1, r1, r2, m2], [(t1, 0.5), (t1, 0.97), (t2, 0.88), (t2, 0.5)], [c1, c1, c2, c2], row)
            self.face([m1, m2, l2, l1], [(t1, 0.5), (t2, 0.5), (t2, 0.12), (t1, 0.03)], [c1, c2, c2, c1], row)
            self.face([m2, r2, b], [(t2, 0.5), (t2, 0.88), (1, 0.5)], [c2, c2, end], row)
            self.face([m2, b, l2], [(t2, 0.5), (1, 0.5), (t2, 0.12)], [c2, end, c2], row)
        self.leaves += 1
        return True

    def petal(self, foot, along, face, length, width, c0, c1, n=3, cup=0.0, blunt=0.5):
        """a petal from `foot` out `along`, its inside toward `face`: 2 triangles, pointed; 3, its end cut off square (`blunt` of its width
        across it); 4, its end rounded; its end up toward `face` by `cup` of its length"""
        a, d, f = Vector(foot), Vector(along).normalized(), Vector(face).normalized()
        s = d.cross(f).normalized()
        f = s.cross(d).normalized()
        m, e = a + d * (length * 0.58) + f * (cup * length * 0.25), a + d * length + f * (cup * length)
        l, r = m - s * width / 2, m + s * width / 2
        cm = mixed(c0, c1, 0.6)
        if n == 2:
            self.face([a, r, l], [(0, 0.5), (0.58, 1), (0.58, 0)], [c0, cm, cm], "petal")
            self.face([l, r, e], [(0.58, 0), (0.58, 1), (1, 0.5)], [cm, cm, c1], "petal")
        else:
            q = e if n == 3 else a + d * (length * 0.9) + f * (cup * length * 0.82)
            el, er, te = q - s * (width * blunt / 2), q + s * (width * blunt / 2), 1 if n == 3 else 0.9
            self.face([a, r, l], [(0, 0.5), (0.58, 1), (0.58, 0)], [c0, cm, cm], "petal")
            self.face([l, r, er, el], [(0.58, 0), (0.58, 1), (te, 0.5 + blunt / 2), (te, 0.5 - blunt / 2)], [cm, cm, c1, c1], "petal")
            if n == 4:
                self.face([el, er, e], [(te, 0.5 - blunt / 2), (te, 0.5 + blunt / 2), (1, 0.5)], [c1, c1, c1], "petal")
        self.leaves += 1

    def thread(self, path, w0, w1, c0, c1, side=None):
        """a stalk or a hanging twig: one thin strip along `path`, `w0` across at its foot, `w1` at its end (0: to a point); two strips' worth
        nowhere: it's a line at any distance it's seen from"""
        pts = [Vector(p) for p in path]
        n = len(pts) - 1
        s = Vector(side).normalized() if side is not None else None
        rows = []
        for k, q in enumerate(pts):
            d = pts[min(n, k + 1)] - pts[max(0, k - 1)]
            x = s if s is not None else d.cross(self.up)
            x = x.normalized() if x.length > 1e-6 else Vector((1, 0, 0))
            w = w0 + (w1 - w0) * k / n
            rows.append((q - x * w / 2, q + x * w / 2, w))
        for k in range(n):
            (l0, r0, _), (l1, r1, w) = rows[k], rows[k + 1]
            a, b = mixed(c0, c1, k / n), mixed(c0, c1, (k + 1) / n)
            u0, u1 = k / n, (k + 1) / n
            if w <= 1e-6:
                self.face([l0, r0, l1], [(u0, 0.2), (u0, 0.8), (u1, 0.5)], [a, a, b], "plain")
            else:
                self.face([l0, r0, r1, l1], [(u0, 0.2), (u0, 0.8), (u1, 0.8), (u1, 0.2)], [a, a, b, b], "plain")

    def tube(self, path, r, cols, sides=3):
        """a cane: a round bar of few sides along `path`, its radius and its colour at each point; its ends open (in the soil, in the leaves)"""
        pts = [Vector(p) for p in path]
        n = len(pts) - 1
        rings = []
        for k, q in enumerate(pts):
            d = (pts[min(n, k + 1)] - pts[max(0, k - 1)]).normalized()
            s = d.cross(Vector((0.36, 0.48, 0.8))).normalized()
            e = s.cross(d)
            rings.append([q + (s * math.cos(2 * math.pi * i / sides) + e * math.sin(2 * math.pi * i / sides)) * r[k] for i in range(sides)])
        for k in range(n):
            for i in range(sides):
                j = (i + 1) % sides
                self.face([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]], [(k / n, i / sides), (k / n, (i + 1) / sides), ((k + 1) / n, (i + 1) / sides), ((k + 1) / n, i / sides)],
                          [cols[k], cols[k], cols[k + 1], cols[k + 1]], "plain")

    def berry(self, at, r, top, under, up=None, tall=1.0):
        """a berry, a bud, a flower's heart: four sides, over and under (8 triangles)"""
        c, y = Vector(at), (Vector(up).normalized() if up is not None else self.up.normalized())
        x = y.cross(Vector((0.31, 0.7, 0.64))).normalized()
        z = x.cross(y)
        ring = [c + x * r, c + z * r, c - x * r, c - z * r]
        m_ = mixed(under, top, 0.6)
        for i in range(4):
            a, b = ring[i], ring[(i + 1) % 4]
            self.face([b, a, c + y * (r * tall)], [(0, 0), (0, 1), (1, 0.5)], [m_, m_, top], "plain")
            self.face([a, b, c - y * (r * tall)], [(0, 0), (0, 1), (1, 0.5)], [m_, m_, under], "plain")

    def done(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        me.update()
        uv, col = me.uv_layers.new(name="UVMap").data, me.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER").data
        for poly, fu, fc in zip(me.polygons, self.uv, self.c):
            poly.use_smooth = False
            for li, u, c in zip(poly.loop_indices, fu, fc):
                uv[li].uv = u
                col[li].color = (*c, 1.0)
        me.materials.append(material())
        o = bpy.data.objects.new(self.name, me)
        bpy.context.collection.objects.link(o)
        print("FOLIAGE", self.name, self.leaves, "leaves", sum(len(p.vertices) - 2 for p in me.polygons), "triangles")
        return o


def material():
    """the one material: white, its points' colours over it (seen so in Blender too); both its sides"""
    m = bpy.data.materials.get("Foliage")
    if m is None:
        m = bpy.data.materials.new("Foliage")
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes["Principled BSDF"]
        b.inputs["Roughness"].default_value = 0.6
        a = nt.nodes.new("ShaderNodeVertexColor")
        a.layer_name = "Col"
        nt.links.new(a.outputs["Color"], b.inputs["Base Color"])
    return m
