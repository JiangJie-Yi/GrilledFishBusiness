"""The shop's phone on the counter (item 1403, the owner's 「新增手機，用來接外送訂單+外帶」): orderPhone.glb, the delivery apps' orders and the takeaways
rung in are taken on it. A smartphone in a red case, lying on its back: "OrderPhoneBody" (the case and its black glass, one mesh, one picture) and
"OrderPhoneScreen" (the screen, its UVs 0 to 1, drawn in the game: till/OrderPhone).

The case's back is seen as it's held to an ear: the cameras in its corner, the shop's 火鉢 in brush letters, and a strip of label tape under them
(外送・外帶專用) as a shop's own phone has. Low-poly by docs/MODELING.md: a rounded slab, three steps to a corner, its sides two bands smoothed into
one round; everything else in the picture.

Frame: the till's own (x across, y up, the cashier at +z): its middle at the origin, its underside at 0, its top away from the cashier (-z), at the
size it's drawn at.

Run:
    blender -b --factory-startup --python blender/orderphone.py -- <project path>
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True)

# (across, along, through; its corners' round; how far in its back and its glass are from its widest, and how high that is)
W, L, T, R = 0.078, 0.162, 0.0095, 0.0125
BACK_IN, GLASS_IN, WIDE_AT = 0.0016, 0.0014, 0.0046
# (the screen: this far in from the sides, from the top and the foot; this far over the glass)
EDGE_X, EDGE_Y, LIFT = 0.0046, 0.0058, 0.00025
BOLD = "C:/Windows/Fonts/msjhbd.ttc"
BRUSH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "YujiBoku-Regular.ttf")


def P(x, y, z):
    return (x, -z, y)


# =====================================================================
# The picture, 512 square: its left half the case's back as you look at it (its top up), its right half the glass as you look at that
# =====================================================================
PX = 512
SS = 4
img = np.zeros((PX, PX, 3), np.float32)
_glyphs = {}


def glyph(ch, font):
    if (ch, font) not in _glyphs:
        bpy.ops.object.text_add(location=(0, 0, 0))
        t = active()
        t.data.body, t.data.font, t.data.size, t.data.resolution_u = ch, bpy.data.fonts.load(font, check_existing=True), 1.0, 5
        t.data.align_x = t.data.align_y = "CENTER"
        bpy.ops.object.convert(target="MESH")
        o = active()
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        tris = [[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm.faces]
        bm.free()
        bpy.data.objects.remove(o)
        xs, ys = [p[0] for t in tris for p in t], [p[1] for t in tris for p in t]
        _glyphs[(ch, font)] = (tris, (min(xs), max(xs), min(ys), max(ys)))
    return _glyphs[(ch, font)]


class Side:
    """a half of the picture, painted in metres from its middle (x to the right, y up, as you look at it)"""

    def __init__(self, x0):
        self.v = img[:, x0:x0 + PX // 2]
        self.ppm = PX / L
        yy, xx = np.mgrid[0:PX, 0:PX // 2].astype(np.float32) + 0.5
        self.x, self.y = (xx - PX / 4) / self.ppm, (yy - PX / 2) / self.ppm

    def put(self, cov, c):
        self.v[:] = mix(self.v, np.asarray(c, np.float32), np.clip(cov, 0, 1))

    def inside(self, d):
        """how much of each point is inside, from its distance in (metres)"""
        return np.clip(d * self.ppm + 0.5, 0, 1)

    def rrect(self, cx, cy, w, h, r):
        qx, qy = np.abs(self.x - cx) - (w / 2 - r), np.abs(self.y - cy) - (h / 2 - r)
        return r - np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) - np.minimum(np.maximum(qx, qy), 0)

    def disc(self, cx, cy, r):
        return r - np.hypot(self.x - cx, self.y - cy)

    def letter(self, ch, cx, cy, size, c, font):
        """one letter, `size` high over its ink, its ink's middle at (cx, cy)"""
        tris, (x0, x1, y0, y1) = glyph(ch, font)
        k = size / max(x1 - x0, y1 - y0)
        m = np.zeros((PX * SS, PX // 2 * SS), bool)
        for t in tris:
            q = [((PX / 4 + (cx + (x - (x0 + x1) / 2) * k) * self.ppm) * SS, (PX / 2 + (cy + (y - (y0 + y1) / 2) * k) * self.ppm) * SS) for x, y in t]
            ax, bx = int(max(0, min(p[0] for p in q))), int(min(m.shape[1] - 1, max(p[0] for p in q) + 1))
            ay, by = int(max(0, min(p[1] for p in q))), int(min(m.shape[0] - 1, max(p[1] for p in q) + 1))
            if bx <= ax or by <= ay:
                continue
            gy, gx = np.mgrid[ay:by + 1, ax:bx + 1].astype(np.float32) + 0.5
            s = [(gx - q[(i + 1) % 3][0]) * (q[i][1] - q[(i + 1) % 3][1]) - (q[i][0] - q[(i + 1) % 3][0]) * (gy - q[(i + 1) % 3][1]) for i in range(3)]
            m[ay:by + 1, ax:bx + 1] |= ~(((s[0] < 0) | (s[1] < 0) | (s[2] < 0)) & ((s[0] > 0) | (s[1] > 0) | (s[2] > 0)))
        self.put(m.reshape(PX, SS, PX // 2, SS).mean(axis=(1, 3)), c)


RED, CREAM = (0.72, 0.135, 0.105), (0.97, 0.925, 0.83)
back = Side(0)
# (the case: soft red, a little lighter up one side, darker round its edge where it turns)
back.v[:] = np.asarray(RED, np.float32)
back.v[:] *= (0.97 + 0.09 * smooth(-0.03, 0.09, back.y * 0.8 - back.x))[..., None]
rim = back.rrect(0, 0, W - 2 * BACK_IN, L - 2 * BACK_IN, R - BACK_IN)
back.v[:] *= (0.84 + 0.16 * smooth(0.0, 0.004, rim))[..., None]
# (the cameras: their island up in one corner, three lenses and the light, each lens its ring, its dark glass, a gleam in it)
IX, IY, IW = -0.0185, 0.0575, 0.033
back.put(back.inside(back.rrect(IX, IY, IW + 0.0022, IW + 0.0022, 0.0088)), (0.43, 0.065, 0.055))
back.put(back.inside(back.rrect(IX, IY, IW, IW, 0.0078)), (0.145, 0.15, 0.17))
back.put(back.inside(back.rrect(IX, IY, IW, IW, 0.0078)) * smooth(-0.01, 0.02, back.y - IY - (back.x - IX)) * 0.28, (0.5, 0.53, 0.6))
for dx, dy in ((-0.0076, 0.0076), (-0.0076, -0.0076), (0.0076, 0.0)):
    cx, cy = IX + dx, IY + dy
    back.put(back.inside(back.disc(cx, cy, 0.0064)), (0.62, 0.64, 0.68))
    back.put(back.inside(back.disc(cx, cy, 0.0055)), (0.03, 0.032, 0.04))
    back.put(back.inside(back.disc(cx, cy, 0.0031)), (0.09, 0.14, 0.27))
    back.put(back.inside(back.disc(cx - 0.0014, cy + 0.0016, 0.0011)), (0.8, 0.88, 0.98))
back.put(back.inside(back.disc(IX + 0.0088, IY + 0.0112, 0.0024)), (0.98, 0.93, 0.76))
# (the shop's name, down it in brush letters, a thin frame round them as a seal has)
SX, SY = 0.0, -0.012
frame = back.rrect(SX, SY, 0.034, 0.061, 0.004)
back.put(back.inside(frame) * (1 - back.inside(frame - 0.0011)), CREAM)
back.letter("火", SX, SY + 0.0137, 0.0245, CREAM, BRUSH)
back.letter("鉢", SX, SY - 0.0137, 0.0245, CREAM, BRUSH)
# (and the tape: what it's for, as a shop labels its own)
TY = -0.0605
tape = back.rrect(0, TY, 0.0585, 0.0105, 0.0008)
back.put(back.inside(tape + 0.0007) * 0.35, (0.25, 0.03, 0.03))
back.put(back.inside(tape), (0.975, 0.97, 0.95))
for i, ch in enumerate("外送外帶專用"):
    back.letter(ch, -0.0232 + i * 0.0088 + (0.0022 if i >= 2 else 0) + (0.0000 if i < 4 else 0.0), TY, 0.0074, (0.08, 0.08, 0.09), BOLD)
back.put(back.inside(back.disc(-0.0232 + 1.5 * 0.0088 + 0.0011, TY, 0.0008)), (0.08, 0.08, 0.09))

glass = Side(PX // 2)
glass.v[:] = (0.035, 0.037, 0.045)
glass.v[:] += (0.05 * smooth(-0.02, 0.1, glass.y - glass.x))[..., None]
glass.put(glass.inside(glass.rrect(0, L / 2 - 0.0037, 0.0125, 0.0011, 0.0005)), (0.17, 0.175, 0.19))
glass.put(glass.inside(glass.disc(0.0115, L / 2 - 0.0037, 0.0010)), (0.07, 0.1, 0.17))
PICTURE = pbr("OrderPhone", tex=image("orderPhone", img), rough=0.45)


# =====================================================================
# The body
# =====================================================================
def outline(inset, seg=3):
    """the rounded rectangle, in by `inset`, once round from its right side's head (x, z)"""
    r, hx, hz = R - inset, W / 2 - R, L / 2 - R
    out = []
    for sx, sz, a0 in ((1, -1, -90), (1, 1, 0), (-1, 1, 90), (-1, -1, 180)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            out.append((sx * hx + math.cos(a) * r, sz * hz + math.sin(a) * r))
    return out


bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
rings = [[bm.verts.new(P(x, y, z)) for x, z in outline(i)] for i, y in ((BACK_IN, 0.0), (0.0, WIDE_AT), (GLASS_IN, T))]
n = len(rings[0])
for a, b in zip(rings, rings[1:]):
    for k in range(n):
        f = bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
        f.smooth = True
        # (the sides are the case's plain red: one spot of its back's)
        for lp in f.loops:
            lp[uvl].uv = (0.4, 0.2)
under, face = ladder_fill(bm, rings[0]), ladder_fill(bm, rings[-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
for fs, half in ((under, 0), (face, 1)):
    for f in fs:
        for lp in f.loops:
            x, z = lp.vert.co.x, -lp.vert.co.y
            # (its back is seen from under: left and right change sides; its top, at -z, is each picture's top)
            lp[uvl].uv = ((0.25 if half == 0 else 0.75) + (-x if half == 0 else x) / L, 0.5 - z / L)
me = bpy.data.meshes.new("OrderPhoneBody")
bm.to_mesh(me)
bm.free()
body = bpy.data.objects.new("OrderPhoneBody", me)
bpy.context.collection.objects.link(body)
me.materials.append(PICTURE)

# the screen: a quad over the glass
sx, sz = W / 2 - EDGE_X, L / 2 - EDGE_Y
sm = bpy.data.meshes.new("OrderPhoneScreen")
sm.from_pydata([P(-sx, T + LIFT, sz), P(sx, T + LIFT, sz), P(sx, T + LIFT, -sz), P(-sx, T + LIFT, -sz)], [], [(0, 1, 2, 3)])
lay = sm.uv_layers.new(name="UVMap")
for li, uv in zip(sm.polygons[0].loop_indices, ((0, 0), (1, 0), (1, 1), (0, 1))):
    lay.data[li].uv = uv
sm.update()
screen = bpy.data.objects.new("OrderPhoneScreen", sm)
bpy.context.collection.objects.link(screen)
sm.materials.append(pbr("OrderPhoneScreen", (0.02, 0.02, 0.03), rough=0.3))

root = bpy.data.objects.new("OrderPhone", None)
bpy.context.collection.objects.link(root)
for o in (body, screen):
    o.parent = root
os.makedirs(os.path.join(PROJECT, "public", "models"), exist_ok=True)
export_dish(root, [body, screen], os.path.join(PROJECT, "public", "models", "orderPhone.glb"), os.path.join(PROJECT, "blender", "orderphone.blend"))
print("ORDERPHONE_DONE", sum(len(p.vertices) - 2 for m_ in (me, sm) for p in m_.polygons), "triangles; the screen", round(2 * sx, 4), "by", round(2 * sz, 4))
