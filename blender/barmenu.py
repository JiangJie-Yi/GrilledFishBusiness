"""The shop's menu (item 1964, the owner's 「元寶往左移，然後增加一疊menu，總共12份」): barMenu.glb, an A5 folder bound in cloth, its boards a little out past its
pages. Two pieces, so that it opens: "BarMenuBack", the back board with the pages on it and the spine; "BarMenuFront", the front board as it lies shut on them, its
origin on its hinge, half way up the spine: turned half round about it (z), it lies flat beside the rest, its inside up. The game lays them shut in one for the pile
by the till (twelve of them, drawn at once), and as two for one a customer has open.

56 triangles shut. Its picture is public/textures/barmenu.webp (scripts/menu-art.mjs): the cover, the left page | the right page, the back | the cloth, the pages'
edges; only where each face lies on it is here. Bound on the right, as what's written downwards is: the cover's lifted over to the right.

Run:
    blender -b -t 4 --factory-startup --python blender/barmenu.py -- <project path>

Frame: the game's (y up, z toward the reader, x to their right); Blender gets (x, -z, y). The back board's underside at y 0, its middle over the origin.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)

# across, head to foot, thick; a board's thickness; how far the boards stand out past the pages; the corners cut; the spine's arc out past the boards
W, D, T, B, OV, CUT, SAG = 0.148, 0.21, 0.006, 0.0012, 0.0024, 0.004, 0.0016
# the picture's places (px of 1024, y down it): x, y, width, height
COVER, LEFT, RIGHT, BACK, CLOTH, EDGE = (0, 0, 361, 512), (361, 0, 361, 512), (0, 512, 361, 512), (361, 512, 361, 512), (722, 0, 302, 512), (722, 512, 302, 512)


def P(x, y, z):
    return Vector((x, -z, y))


def at(cell, u, v):
    """(u, v) of 0..1 across and down a place, as a face's corner (kept half a pixel in)"""
    x, y, w, h = cell
    return ((x + 0.5 + u * (w - 1)) / 1024, 1 - (y + 0.5 + v * (h - 1)) / 1024)


def piece(name, faces):
    """a mesh of flat faces: each its corners (the game's frame) and their places in the picture, turned to face `out`"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    for ps, uv, out in faces:
        f = bm.faces.new([bm.verts.new(P(*p)) for p in ps])
        for lp, c in zip(f.loops, uv):
            lp[uvl].uv = c
        f.normal_update()
        if f.normal.dot(P(*out)) < 0:
            f.normal_flip()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = False
    o = bpy.data.objects.new(name, me)
    me.materials.append(paint)
    bpy.context.collection.objects.link(o)
    return o


paint = bpy.data.materials.new("BarMenuPaint")


def board(y0, y1, top, under, dx=0.0):
    """a board from the spine (+x) to the fore edge (-x), its two free corners cut; `top` and `under`, the places of the pictures on it (None: cloth), each as it's read:
    the upper from above, the under one with the board turned over to the right"""
    hx, hz = W / 2, D / 2
    ring = [(hx, hz), (hx, -hz), (-hx + CUT, -hz), (-hx, -hz + CUT), (-hx, hz - CUT), (-hx + CUT, hz)]

    def face(y, cell, over):
        # (in two halves across, four-sided, so the cap's no fan)
        out = []
        for idx in ((0, 1, 2, 5), (2, 3, 4, 5)):
            ps = [(ring[i][0] + dx, y, ring[i][1]) for i in idx]
            uv = []
            for i in idx:
                u, v = ring[i][0] / W + 0.5, ring[i][1] / D + 0.5
                uv.append(at(cell or CLOTH, (1 - u if over else u) if cell else u * 0.45, v if cell else v * 0.4))
            out.append((ps, uv, (0, -1 if over else 1, 0)))
        return out
    faces = face(y1, top, False) + face(y0, under, True)
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]
        if a[0] == b[0] == hx:
            continue
        ps = [(a[0] + dx, y0, a[1]), (b[0] + dx, y0, b[1]), (b[0] + dx, y1, b[1]), (a[0] + dx, y1, a[1])]
        L = math.hypot(b[0] - a[0], b[1] - a[1]) / D
        n = (a[0] + b[0], 0, a[1] + b[1]) if abs(a[0] - b[0]) > 1e-6 and abs(a[1] - b[1]) > 1e-6 else ((-1, 0, 0) if a[0] == b[0] else (0, 0, a[1]))
        faces.append((ps, [at(CLOTH, 0.02, 0.5), at(CLOTH, 0.02 + 0.9 * L, 0.5), at(CLOTH, 0.02 + 0.9 * L, 0.53), at(CLOTH, 0.02, 0.53)], n))
    return faces


# the back board, the pages on it (their top the left page's print, their three free edges), the spine
hx, hz = W / 2, D / 2
px0, pz, py0, py1 = -hx + OV, hz - OV, B, T - B
pages = [([(px0, py1, pz), (hx, py1, pz), (hx, py1, -pz), (px0, py1, -pz)], [at(LEFT, *c) for c in ((0, 1), (1, 1), (1, 0), (0, 0))], (0, 1, 0))]
for ps, n in (([(px0, py0, -pz), (px0, py0, pz), (px0, py1, pz), (px0, py1, -pz)], (-1, 0, 0)), ([(px0, py0, pz), (hx, py0, pz), (hx, py1, pz), (px0, py1, pz)], (0, 0, 1)),
              ([(px0, py0, -pz), (hx, py0, -pz), (hx, py1, -pz), (px0, py1, -pz)], (0, 0, -1))):
    pages.append((ps, [at(EDGE, 0.05, 0.08), at(EDGE, 0.95, 0.08), at(EDGE, 0.95, 0.0), at(EDGE, 0.05, 0.0)], n))
R = ((T / 2) ** 2 + SAG ** 2) / (2 * SAG)
A0 = math.asin(T / 2 / R)
arc = [(hx + R * math.cos(a) - (R - SAG), T / 2 + R * math.sin(a)) for a in (-A0, -A0 / 3, A0 / 3, A0)]
spine = []
for (xa, ya), (xb, yb) in zip(arc, arc[1:]):
    m = ((xa + xb) / 2 - hx, (ya + yb) / 2 - T / 2)
    spine.append(([(xa, ya, hz), (xa, ya, -hz), (xb, yb, -hz), (xb, yb, hz)], [at(CLOTH, 0.6, 0.02), at(CLOTH, 0.6, 0.98), at(CLOTH, 0.62, 0.98), at(CLOTH, 0.62, 0.02)], (m[0] + 0.001, m[1], 0)))
for z in (hz, -hz):
    spine.append(([(x, y, z) for x, y in arc], [at(CLOTH, 0.7 + 0.02 * i, 0.5) for i in range(4)], (0, 0, z)))
back = piece("BarMenuBack", board(0.0, B, None, BACK) + pages + spine)
# the front board as it lies shut, its origin on the hinge
front = piece("BarMenuFront", [([(x - hx, y - T / 2, z) for x, y, z in ps], uv, out) for ps, uv, out in board(T - B, T, COVER, RIGHT)])
front.location = P(hx, T / 2, 0)
root = bpy.data.objects.new("BarMenu", None)
bpy.context.collection.objects.link(root)
for o in (back, front):
    o.parent = root
bpy.context.view_layer.update()
print("TRIS", sum(len(p.vertices) - 2 for o in (back, front) for p in o.data.polygons))
export_dish(root, [back, front], os.path.join(PROJECT, "public", "models", "barMenu.glb"), os.path.join(PROJECT, "blender", "barmenu.blend"), ladder=False)
