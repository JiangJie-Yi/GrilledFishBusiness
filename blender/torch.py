"""The kitchen's cassette-gas torch (item 1562, the owner's 「然後烤台桌上增加噴燈，如果人多炭火生太慢，老闆或二廚會用噴燈加熱。」): torch.glb,
lying on the cook table by the owner's notch; taken up by him or the second cook with the shop busy and the fire slow to catch, lit and
played over the coals (shops/grill/kitchen/torch.tsx draws its flame; game/kitchen/torch says when).

A cassette torch as Taiwan's and Japan's kitchens keep by the grill (卡式瓦斯噴槍, カセットガストーチ): a can of butane lying on its side (its
own handle), clamped into a black head at its front; out of the head's front the long steel wand of a charcoal lighter's kind (炭火起こし用の
ロングノズル, as yakitori kitchens light their binchotan with: the flame put into the bed from over what stands before it; the shop's seasonings'
rack stands chin-high between the cook and the coals), nearly straight, its last part the burner (its air holes, its heat-blued mouth,
flared); under the wand on the head's face the red trigger that sparks it, on its top the red gas knob. Low-poly (docs/MODELING.md): the can 16 sides round, the
tube and the knob 8, the head a box with its edges chamfered, the trigger a box; the can's print, the head's grain and seams, the tube's air
holes and its heat-blued mouth all in one picture (512 by 256), one material: a draw. The can's print made up (卡式瓦斯 / BUTANE GAS, a flame
mark): what's on every such can, not anyone's brand.

The game's frame: y up; the torch's length along +x (the burner's way), its width along z; lying on the table, its foot (the can's underside
and the head's) at y = 0, the can's middle at x = 0's back. Real size in metres (the game draws it TORCH_K times, as the cook table's things
are). Two marks go with it, for the game: "TorchGrip", where the hands hold it (the can's front half, on its axis), and "TorchTip", the burner's
mouth (the flame's start), with "TorchNeck" behind it on the tube's axis (the flame's way: neck to tip).

Item 1867 (the owner's 「噴燈造型再優化…要有黑線」): the can's foot pressed in and its shoulder drawn in to a silver joining ring (接環) before the head; the head rounder,
its grip ribbed; on its back a ribbed gas knob (火力) with its marks, on its top the red button that sparks it (點火), the trigger under; the wand out of a brass
nut, its burner a wider sleeve with its air holes, straw, violet and blue from the heat, its mouth open and dark. The marks where they were.

Item 1973 (the owner's 「像是噴燈瓦斯也算，然後再噴的時候也是會扣百分比」, its can emptied by the second it burns and changed for a new one): the can and the rest of it once more, each a mesh of
its own, for while it's changed: "TorchCan", its own frame at the can's middle (its axis along x: turned and drawn back about that), its front with its shoulder, the cup its valve's in and
the valve's stem; "TorchBare", the head with the socket the can goes in open at its back. "Torch", the whole of it, a draw, is what's drawn at any other time.

Run:
    blender -b --factory-startup --python blender/torch.py -- <project path> [preview.png] [out.glb]   (SWAP=1..3: a picture with the can out)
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
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1562)

FONT = "C:/Windows/Fonts/YuGothB.ttc"


def P(x, y, z):
    """the game's frame (x along it, y up, z across) to Blender's (z up)"""
    return (x, -z, y)


# ---- sizes (metres)
CAN_R, CAN_X0, CAN_X1 = 0.034, -0.205, -0.004      # the can: its radius, its back end, its front (inside the head)
CAN_Y = CAN_R                                      # its axis's height lying on the table
HEAD_X0, HEAD_X1, HEAD_Y1, HEAD_Z = -0.016, 0.052, 0.094, 0.037   # the head: back, front (at its foot), top, half its width
HEAD_SLOPE = 0.016                                 # its front's top this much back of its foot
TUBE_Y, TUBE_R, TUBE_L, TUBE_UP = 0.066, 0.0095, 0.3, math.radians(2)     # the wand: its height at the head, radius, length, rise
TUBE_PLAIN = 0.72                                  # how far along it's plain wand; past that the burner
MOUTH_R, BURNER_R = 0.0158, 0.0132                 # its mouth, flared; the burner's sleeve
SEG_CAN, SEG_TUBE = 16, 10

# =====================================================================
# The picture: 512 by 256. Left half the can's print round it (u round the can, v along it, its back end at v 0); right half, the head's
# black (top), the reds (trigger and knob) and the tube's steel (bottom)
# =====================================================================
W, H = 512, 256
IMG = np.zeros((H, W, 3), np.float32)
SS = 3
_glyphs = {}


def glyph(ch):
    if ch in _glyphs:
        return _glyphs[ch]
    bpy.ops.object.text_add(location=(0, 0, 0))
    tx = bpy.context.view_layer.objects.active
    tx.data.body = ch
    tx.data.font = bpy.data.fonts.load(FONT, check_existing=True)
    tx.data.size = 1.0
    tx.data.align_x = "CENTER"
    tx.data.align_y = "CENTER"
    tx.data.resolution_u = 5
    bpy.ops.object.convert(target="MESH")
    o = bpy.context.view_layer.objects.active
    bm_ = bmesh.new()
    bm_.from_mesh(o.data)
    bmesh.ops.triangulate(bm_, faces=bm_.faces[:])
    tris = [[(lp.vert.co.x, lp.vert.co.y) for lp in f.loops] for f in bm_.faces]
    xs = [p[0] for t in tris for p in t] or [-0.3, 0.3]
    bm_.free()
    bpy.data.objects.remove(o)
    _glyphs[ch] = (tris, max(xs) - min(xs))
    return _glyphs[ch]


def fill_tris(mask, tris, cx, cy, sx, sy):
    H_, W_ = mask.shape
    for t in tris:
        P_ = [(cx + x * sx, cy + y * sy) for x, y in t]
        x0, x1 = int(max(0, min(p[0] for p in P_))), int(min(W_ - 1, max(p[0] for p in P_) + 1))
        y0, y1 = int(max(0, min(p[1] for p in P_))), int(min(H_ - 1, max(p[1] for p in P_) + 1))
        if x1 <= x0 or y1 <= y0:
            continue
        gy, gx = np.mgrid[y0:y1 + 1, x0:x1 + 1].astype(np.float32) + 0.5
        (ax, ay), (bx, by), (qx, qy) = P_
        d1 = (gx - bx) * (ay - by) - (ax - bx) * (gy - by)
        d2 = (gx - qx) * (by - qy) - (bx - qx) * (gy - qy)
        d3 = (gx - ax) * (qy - ay) - (qx - ax) * (gy - ay)
        mask[y0:y1 + 1, x0:x1 + 1] |= ~(((d1 < 0) | (d2 < 0) | (d3 < 0)) & ((d1 > 0) | (d2 > 0) | (d3 > 0)))


def text(img, s, cx, cy, size, colour, gap=0.92, rot=False, wide=1.0):
    """`s` written centred at (cx, cy) (pixels, row 0 the picture's foot), `size` pixels an em; `rot`: turned a quarter (reading up the
    can's length, as a can lying on its side is read)"""
    h, w = img.shape[:2]
    m = np.zeros((h * SS, w * SS), bool)
    widths = [glyph(ch)[1] * size * gap * wide for ch in s]
    pos = -sum(widths) / 2
    for ch, w_ in zip(s, widths):
        if ch != " ":
            tris = glyph(ch)[0]
            if rot:
                # (each letter's x up the picture, its y to the left: the line reads from the can's foot to its head)
                tris = [[(-y, x) for x, y in t] for t in tris]
                fill_tris(m, tris, cx * SS, (cy + pos + w_ / 2) * SS, size * SS, size * wide * SS)
            else:
                fill_tris(m, tris, (cx + pos + w_ / 2) * SS, cy * SS, size * wide * SS, size * SS)
        pos += w_
    cov = m.reshape(h, SS, w, SS).mean(axis=(1, 3))
    img[:] = mix(img, colour, cov)


# ---- the can's print (u round it: 0..256 px; v along it, its back end at the foot: 0..256 px)
can = IMG[:, 0:256]
u, v = np.meshgrid((np.arange(256) + 0.5) / 256, (np.arange(256) + 0.5) / 256)
WHITE, RED, ORANGE, INK, SILVER = (0.93, 0.92, 0.88), (0.78, 0.12, 0.08), (0.96, 0.52, 0.12), (0.12, 0.11, 0.12), (0.72, 0.73, 0.74)
grain = fbm(256, 6, 6, 4)
can[:] = np.asarray(WHITE, np.float32) * (0.95 + 0.05 * grain)[..., None]
# (a broad red band round its middle, an orange stripe either side; the ends' rolled seams silver, darker at their edge)
can[:] = mix(can, RED, ((v > 0.30) & (v < 0.74)).astype(np.float32))
can[:] = mix(can, ORANGE, (((v > 0.27) & (v < 0.30)) | ((v > 0.74) & (v < 0.77))).astype(np.float32))
end = (v < 0.055) | (v > 0.95)
can[:] = mix(can, SILVER, end.astype(np.float32))
can[:] = mix(can, (0.42, 0.43, 0.45), ((np.abs(v - 0.055) < 0.008) | (np.abs(v - 0.95) < 0.008)).astype(np.float32))
# (the print on the side that's up as it lies, u about 0.25 (its top): 卡式瓦斯 big in white along the band, BUTANE GAS under it, a flame
# mark at the band's head end; on the other side the warnings' small grey lines)
text(can, "卡式瓦斯", 64, 133, 30, WHITE, gap=0.98, rot=True)
text(can, "BUTANE GAS 250g", 34, 133, 11, (0.98, 0.86, 0.7), gap=0.9, rot=True)
fx, fy = 64, 205
# (a flame: a drop with its point toward the can's top as it lies (the picture's -u, the letters' up), a pale core low in it)
cols = np.arange(256)[None, :] + 0.5
rows = np.arange(256)[:, None] + 0.5


def drop(cx, cy, s, lean=0.22):
    a = (cx - cols) / s                   # up the flame (toward -u)
    b = (rows - cy) / s - lean * np.sin(np.clip(a, 0, 2.3) * 1.3) * np.clip(a, 0, 2.3) / 2.3
    w = np.where(a < 0, np.sqrt(np.clip(1 - a * a, 0, 1)), np.clip(1 - a / 2.3, 0, 1) ** 1.25)
    return ((np.abs(b) < w) & (a > -1) & (a < 2.3)).astype(np.float32)


can[:] = mix(can, (0.99, 0.7, 0.18), drop(fx + 4, fy, 11))
can[:] = mix(can, (1.0, 0.95, 0.72), drop(fx + 7, fy, 5.5, 0.1))
for k in range(5):
    y0 = 60 + k * 30
    line = (np.abs(np.arange(256)[None, :] + 0.5 - 192) < 26) & (np.abs(np.arange(256)[:, None] + 0.5 - y0) < 2.2)
    can[:] = mix(can, (0.55, 0.53, 0.5), line.astype(np.float32) * 0.7)
# (a can's shine: a long soft light along its upper side, a thinner one beside it, its underside darker)
can[:] = mix(can, (1.0, 1.0, 1.0), np.exp(-((u - 0.36) / 0.035) ** 2) * 0.42 + np.exp(-((u - 0.13) / 0.014) ** 2) * 0.25)
can[:] = mix(can, (0.1, 0.05, 0.05), np.exp(-((u - 0.75) / 0.13) ** 2) * 0.3)
# (scuffs and a little grime toward its ends, a hand's polish in the middle)
sc = smooth(0.7, 0.92, fbm(256, 12, 12, 3))
can[:] = mix(can, (0.5, 0.47, 0.44), sc * 0.25)
can *= (0.9 + 0.1 * smooth(0.0, 0.2, np.minimum(v, 1 - v)))[..., None]

# ---- the head's black (x 256..512, y 128..256): matte plastic, a fine grain, a seam line across it and a ribbed grip band
head = IMG[128:256, 256:512]
hu, hv = np.meshgrid((np.arange(256) + 0.5) / 256, (np.arange(128) + 0.5) / 128)
head[:] = np.asarray((0.16, 0.16, 0.17), np.float32) * (0.85 + 0.3 * fbm(256, 16, 16, 4)[:128])[..., None]
head[:] = mix(head, (0.05, 0.05, 0.055), (np.abs(hv - 0.5) < 0.02).astype(np.float32))
ribs = (hu > 0.62) & (hu < 0.95) & (np.sin(hu * 140) > 0.4)
head[:] = mix(head, (0.2, 0.2, 0.22), ribs.astype(np.float32) * 0.8)
# ---- the reds (x 256..384, y 64..128): the trigger's and the knob's, a ridge or two
red = IMG[64:128, 256:384]
ru, rv = np.meshgrid((np.arange(128) + 0.5) / 128, (np.arange(64) + 0.5) / 64)
red[:] = np.asarray((0.8, 0.1, 0.07), np.float32) * (0.9 + 0.12 * np.sin(ru * 50) ** 8)[..., None]
red[:] = mix(red, (1.0, 0.42, 0.32), smooth(0.75, 1.0, rv) * 0.5)
# (item 1867: a corner of it the brass of the wand's nut)
red[:14, :40] = np.asarray((0.86, 0.62, 0.24), np.float32) * (0.75 + 0.35 * np.sin(np.arange(40) / 40 * math.pi * 6) ** 2)[None, :, None]
# (and one the knob's black and its ribs)
red[:14, 44:128] = np.asarray((0.15, 0.15, 0.16), np.float32) * (0.7 + 0.9 * (np.sin(np.arange(84) / 84 * math.pi * 24) > 0).astype(np.float32))[None, :, None]
# ---- a bit of silver (x 384..512, y 64..128): the can's back cap, rings pressed in it
cap = IMG[64:128, 384:512]
cu, cv = np.meshgrid((np.arange(128) + 0.5) / 128, (np.arange(64) + 0.5) / 64)
rr = np.hypot(cu - 0.5, cv - 0.5) * 2
cap[:] = np.asarray(SILVER, np.float32) * (0.9 + 0.08 * np.sin(rr * 40))[..., None]
cap[:] = mix(cap, (0.45, 0.46, 0.48), (np.abs(rr - 0.78) < 0.05).astype(np.float32))
cap[:] = mix(cap, (0.36, 0.37, 0.4), smooth(0.7, 0.45, rr) * 0.45)
# ---- the wand's steel (x 256..512, y 0..64): u along it, the plain wand in the first 0.08 (stretched over most of its length), then the
# burner: its air holes just past where it starts, its mouth blued
# and browned by the heat, its lip dark inside
tube = IMG[0:64, 256:512]
tu, tv = np.meshgrid((np.arange(256) + 0.5) / 256, (np.arange(64) + 0.5) / 64)
tube[:] = np.asarray((0.68, 0.7, 0.72), np.float32) * (0.85 + 0.15 * np.sin(tu * 12) ** 2)[..., None]
holes = (tu > 0.12) & (tu < 0.22) & (((tv * 8) % 1) < 0.4)
tube[:] = mix(tube, (0.08, 0.08, 0.09), holes.astype(np.float32))
# (steel heated: straw, brown, violet, blue, and a pale scale at the lip itself; a light along its top)
wob = tu + 0.02 * np.sin(tv * 4 * math.pi)
for c_, at_, w_ in (((0.86, 0.68, 0.36), 0.44, 0.09), ((0.62, 0.33, 0.24), 0.56, 0.07), ((0.45, 0.2, 0.56), 0.67, 0.07), ((0.16, 0.3, 0.8), 0.79, 0.08), ((0.4, 0.62, 0.82), 0.92, 0.05)):
    tube[:] = mix(tube, c_, np.exp(-((wob - at_) / w_) ** 2) * 0.85)
tube[:] = mix(tube, (1, 1, 1), np.exp(-((tv - 0.12) / 0.06) ** 2) * 0.45)
tube[:] = mix(tube, (0.04, 0.04, 0.05), (tu > 0.985).astype(np.float32))

pic = image("TorchPicture", np.clip(IMG, 0, 1))
MAT = pbr("Torch", (1, 1, 1), tex=pic, rough=0.5)

# UV regions (u0, v0, u1, v1) in the picture's 0..1
R_CAN = (1 / 512, 0.0, 0.5 - 1 / 512, 1.0)
R_HEAD = (0.5, 0.5, 1.0, 1.0)
R_RED = (0.5, 0.25, 0.75, 0.5)
R_CAP = (0.75, 0.25, 1.0, 0.5)
R_TUBE = (0.5, 1 / 256, 1.0, 0.25 - 1 / 256)
R_BRASS = (0.5 + 1 / 512, 0.25 + 1 / 256, 0.5 + 39 / 512, 0.25 + 13 / 256)
R_KNOB = (0.5 + 45 / 512, 0.25 + 1 / 256, 0.75 - 1 / 512, 0.25 + 13 / 256)


def in_region(r, a, b):
    """(a, b) in 0..1 placed in region r"""
    return (r[0] + (r[2] - r[0]) * a, r[1] + (r[3] - r[1]) * b)


# =====================================================================
# The meshes: each one object, built point by point (bmesh), its UVs set as it's built
# =====================================================================
bm = uvl = None


def begin():
    global bm, uvl
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")


def done(name, at=(0.0, 0.0, 0.0)):
    """what's been built as an object of its own, its frame at `at` (the game's)"""
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.translate(bm, vec=[-c for c in P(*at)], verts=bm.verts[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(MAT)
    # (the can and the tube smooth round, their flat ends and the head's faces flat: split by angle)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    o.location = P(*at)
    return o



def face(verts, uvs, smooth_=True):
    f = bm.faces.new(verts)
    f.smooth = smooth_
    for lp, uv in zip(f.loops, uvs):
        lp[uvl].uv = uv
    return f


def ring_x(x, r, cy, cz, n, rise=0.0):
    """a ring of n points round an axis along x (tipped up by `rise` radians about z), at x, its middle (x, cy, cz) (the game's frame)"""
    out = []
    for i in range(n):
        a = 2 * math.pi * i / n
        y, z = r * math.cos(a), r * math.sin(a)
        # (the ring's plane square to the axis tipped up: its points turned about z by `rise`)
        px, py = -y * math.sin(rise), y * math.cos(rise)
        out.append(bm.verts.new(P(x + px, cy + py, cz + z)))
    return out


def band(r0, r1, region, va, vb, n):
    """the side between two rings (shared points: smooth across the seam; the wrapping face's u runs on to 1)"""
    for i in range(n):
        j = (i + 1) % n
        u0, u1 = i / n, (i + 1) / n
        face([r0[i], r0[j], r1[j], r1[i]], [in_region(region, u0, va), in_region(region, u1, va), in_region(region, u1, vb), in_region(region, u0, vb)])


def cap(ring, region, flip=False):
    """a ring closed with ladder_fill (never a fan into one point), laid flat into `region` by its points' places round it"""
    rr = list(reversed(ring)) if flip else ring
    n = len(ring)
    for f in ladder_fill(bm, rr):
        f.smooth = False
        for lp in f.loops:
            i = ring.index(lp.vert)
            a = 2 * math.pi * i / n
            lp[uvl].uv = in_region(region, 0.5 + 0.45 * math.cos(a), 0.5 + 0.45 * math.sin(a))


def can_part(front=False):
    """the can; `front`: its front end closed, its valve's cup and stem in it (drawn out of the head: else that end's inside it, open)"""
    # ---- the can: lying along x, its back end chamfered (a rolled rim), closed by a ladder; its front end goes into the head (open, inside it)
    lv = lambda x: (x - CAN_X0) / (CAN_X1 - CAN_X0)
    c_in = ring_x(CAN_X0 + 0.0065, CAN_R * 0.7, CAN_Y, 0, SEG_CAN)
    c_back = ring_x(CAN_X0, CAN_R - 0.004, CAN_Y, 0, SEG_CAN)
    c_rim = ring_x(CAN_X0 + 0.005, CAN_R, CAN_Y, 0, SEG_CAN)
    c_front = ring_x(-0.036, CAN_R, CAN_Y, 0, SEG_CAN)
    c_neck = ring_x(-0.027, CAN_R * 0.76, CAN_Y, 0, SEG_CAN)


    def disc(rings, region):
        """rings one inside another laid flat into `region`, by their radius"""
        for r0, r1 in zip(rings, rings[1:]):
            for i in range(len(r0)):
                j = (i + 1) % len(r0)
                q = [r0[i], r0[j], r1[j], r1[i]]
                face(q, [in_region(region, 0.5 - v_.co.y / CAN_R * 0.48, 0.5 + (v_.co.z - CAN_Y) / CAN_R * 0.48) for v_ in q])


    disc([c_in, c_back], R_CAP)
    for f in ladder_fill(bm, list(reversed(c_in))):
        f.smooth = False
        for lp in f.loops:
            lp[uvl].uv = in_region(R_CAP, 0.5 - lp.vert.co.y / CAN_R * 0.48, 0.5 + (lp.vert.co.z - CAN_Y) / CAN_R * 0.48)
    band(c_back, c_rim, R_CAN, 0.0, lv(CAN_X0 + 0.005), SEG_CAN)
    band(c_rim, c_front, R_CAN, lv(CAN_X0 + 0.005), 0.9, SEG_CAN)
    band(c_front, c_neck, R_CAN, 0.96, 1.0, SEG_CAN)

    if front:
        # (its shoulder's rim drawn in and over, the cup in it, the stem out of the cup)
        f0, f1 = ring_x(-0.0245, CAN_R * 0.7, CAN_Y, 0, SEG_CAN), ring_x(-0.0275, CAN_R * 0.6, CAN_Y, 0, SEG_CAN)
        band(c_neck, f0, R_CAN, 0.96, 0.975, SEG_CAN)
        band(f0, f1, R_CAN, 0.975, 1.0, SEG_CAN)
        for f in ladder_fill(bm, list(f1)):
            f.smooth = False
            for lp in f.loops:
                lp[uvl].uv = in_region(R_CAP, 0.5 - lp.vert.co.y / CAN_R * 0.48, 0.5 + (lp.vert.co.z - CAN_Y) / CAN_R * 0.48)
        s0, s1 = ring_x(-0.0285, 0.0062, CAN_Y, 0, 8), ring_x(-0.0165, 0.0055, CAN_Y, 0, 8)
        band(s0, s1, R_CAP, 0.1, 0.3, 8)
        for f in ladder_fill(bm, list(s1)):
            f.smooth = False
            for lp in f.loops:
                lp[uvl].uv = in_region(R_CAP, 0.5, 0.86)


def rest_part(socket=False):
    """the rest of it; `socket`: what the can goes in, open at the head's back (else the can's in it)"""
    global TIP, NECK
    # (the joining ring: silver, two steps, into the head)
    j0, j1, j2 = ring_x(-0.0285, CAN_R * 0.7, CAN_Y, 0, SEG_CAN), ring_x(-0.0265, CAN_R * 0.92, CAN_Y, 0, SEG_CAN), ring_x(-0.012, CAN_R * 0.92, CAN_Y, 0, SEG_CAN)
    band(j0, j1, R_CAN, 0.96, 0.975, SEG_CAN)
    band(j1, j2, R_CAN, 0.975, 1.0, SEG_CAN)

    if socket:
        # (its inner wall back into the head, its floor: dark)
        k1 = ring_x(-0.0145, CAN_R * 0.64, CAN_Y, 0, SEG_CAN)
        band(j0, k1, R_HEAD, 0.05, 0.3, SEG_CAN)
        for f in ladder_fill(bm, list(reversed(k1))):
            f.smooth = False
            for lp in f.loops:
                lp[uvl].uv = in_region(R_HEAD, 0.3, 0.5)
    # ---- the head: a box its edges chamfered once (bevelled below), from the table up; the can's front end and the tube's foot inside it
    cube = bmesh.ops.create_cube(bm, size=1.0)["verts"]
    for vt in cube:
        y = HEAD_Y1 if vt.co.z > 0 else 0.0
        x = (HEAD_X1 - (HEAD_SLOPE if y > 0 else 0.0)) if vt.co.x > 0 else HEAD_X0
        z = HEAD_Z if vt.co.y < 0 else -HEAD_Z
        vt.co = P(x, y, z)
    head_faces = list({f for vt in cube for f in vt.link_faces})
    for f in head_faces:
        f.smooth = False
        n = f.normal
        for lp in f.loops:
            x, y, z = lp.vert.co.x, lp.vert.co.z, -lp.vert.co.y
            a = (x - HEAD_X0) / (HEAD_X1 - HEAD_X0) if abs(n.x) < 0.7 else (z + HEAD_Z) / (2 * HEAD_Z)
            b = y / HEAD_Y1 if abs(n.z) < 0.7 else (z + HEAD_Z) / (2 * HEAD_Z)
            lp[uvl].uv = in_region(R_HEAD, 0.05 + 0.9 * a, 0.05 + 0.9 * b)
    head_edges = list({e for f in head_faces for e in f.edges})
    bmesh.ops.bevel(bm, geom=head_edges + cube, offset=0.011, segments=2, affect="EDGES", profile=0.5, clamp_overlap=True)

    # ---- the wand: out of the head's front, a hair up; plain to its burner, the burner flared to its mouth; its mouth closed (dark inside)
    tx0 = HEAD_X1 - 0.026
    d1, d2 = TUBE_L * TUBE_PLAIN, TUBE_L
    on = lambda d, r_: ring_x(tx0 + d * math.cos(TUBE_UP), r_, TUBE_Y + d * math.sin(TUBE_UP), 0, SEG_TUBE, TUBE_UP)
    t0, t1 = on(0.0, TUBE_R), on(d1, TUBE_R)
    # (the burner's sleeve, wider than the wand; its mouth flared, open a little way in)
    b0, b1, t2, t3 = on(d1 + 0.004, BURNER_R), on(d2 - 0.012, BURNER_R), on(d2, MOUTH_R), on(d2 - 0.006, MOUTH_R * 0.78)
    for i in range(SEG_TUBE):
        j = (i + 1) % SEG_TUBE
        a0, a1 = i / SEG_TUBE, (i + 1) / SEG_TUBE
        # (the tube's picture runs along u (head to mouth) and round it along v)
        face([t0[i], t0[j], t1[j], t1[i]], [in_region(R_TUBE, 0.0, a0), in_region(R_TUBE, 0.0, a1), in_region(R_TUBE, 0.08, a1), in_region(R_TUBE, 0.08, a0)])
        for A_, B_, ua, ub in ((t1, b0, 0.08, 0.1), (b0, b1, 0.1, 0.88), (b1, t2, 0.88, 0.97), (t2, t3, 0.99, 0.995)):
            face([A_[i], A_[j], B_[j], B_[i]], [in_region(R_TUBE, ua, a0), in_region(R_TUBE, ua, a1), in_region(R_TUBE, ub, a1), in_region(R_TUBE, ub, a0)])
    for f in ladder_fill(bm, list(reversed(t3))):
        f.smooth = False
        for lp in f.loops:
            lp[uvl].uv = in_region(R_TUBE, 0.995, 0.5)
    TIP = (tx0 + d2 * math.cos(TUBE_UP), TUBE_Y + d2 * math.sin(TUBE_UP), 0.0)
    NECK = (tx0 + d1 * math.cos(TUBE_UP), TUBE_Y + d1 * math.sin(TUBE_UP), 0.0)

    # ---- the trigger: a red tab out of the head's face under the tube
    def box(x0, x1, y0, y1, z0, z1, region):
        vs = [bm.verts.new(P(x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        idx = lambda i, j, k: vs[i * 4 + j * 2 + k]
        quads = [(idx(1, 0, 0), idx(1, 1, 0), idx(1, 1, 1), idx(1, 0, 1)), (idx(0, 0, 1), idx(0, 1, 1), idx(0, 1, 0), idx(0, 0, 0)),
                 (idx(0, 1, 0), idx(0, 1, 1), idx(1, 1, 1), idx(1, 1, 0)), (idx(0, 0, 0), idx(1, 0, 0), idx(1, 0, 1), idx(0, 0, 1)),
                 (idx(0, 0, 1), idx(1, 0, 1), idx(1, 1, 1), idx(0, 1, 1)), (idx(0, 0, 0), idx(0, 1, 0), idx(1, 1, 0), idx(1, 0, 0))]
        for q in quads:
            face(list(q), [in_region(region, a, b) for a, b in ((0.1, 0.1), (0.9, 0.1), (0.9, 0.9), (0.1, 0.9))], smooth_=False)


    # (the trigger's back 4 mm inside the head's front face: no face of it in the head's)
    box(HEAD_X1 - 0.012, HEAD_X1 + 0.013, 0.014, 0.044, -0.0095, 0.0095, R_RED)
    # ---- (item 1867) the brass nut the wand comes out of: six flats, on its axis
    nut = [ring_x(tx0 + d * math.cos(TUBE_UP), r_, TUBE_Y + d * math.sin(TUBE_UP), 0, 6, TUBE_UP) for d, r_ in ((0.012, 0.0165), (0.034, 0.0165), (0.037, 0.0125))]
    for A_, B_, a, b in ((nut[0], nut[1], 0.05, 0.8), (nut[1], nut[2], 0.8, 1.0)):
        for i in range(6):
            j = (i + 1) % 6
            face([A_[i], A_[j], B_[j], B_[i]], [in_region(R_BRASS, i / 6, a), in_region(R_BRASS, (i + 1) / 6, a), in_region(R_BRASS, (i + 1) / 6, b), in_region(R_BRASS, i / 6, b)], smooth_=False)
    for f in ladder_fill(bm, list(nut[2])):
        f.smooth = False
        for lp in f.loops:
            lp[uvl].uv = in_region(R_BRASS, 0.5, 0.95)

    # ---- the button that sparks it: a red round on the head's top, near its front, its edge rounded over; its foot 3 mm down in the head
    kr = []
    for yk, rk in ((HEAD_Y1 - 0.003, 0.0125), (HEAD_Y1 + 0.007, 0.0125), (HEAD_Y1 + 0.0105, 0.009)):
        kr.append([bm.verts.new(P(0.012 + rk * math.cos(2 * math.pi * i / SEG_TUBE), yk, rk * math.sin(2 * math.pi * i / SEG_TUBE))) for i in range(SEG_TUBE)])
    for A_, B_, a, b in ((kr[0], kr[1], 0.3, 0.7), (kr[1], kr[2], 0.7, 0.9)):
        for i in range(SEG_TUBE):
            j = (i + 1) % SEG_TUBE
            face([A_[i], A_[j], B_[j], B_[i]], [in_region(R_RED, 0.4 + 0.5 * i / SEG_TUBE, a), in_region(R_RED, 0.4 + 0.5 * (i + 1) / SEG_TUBE, a),
                                                in_region(R_RED, 0.4 + 0.5 * (i + 1) / SEG_TUBE, b), in_region(R_RED, 0.4 + 0.5 * i / SEG_TUBE, b)])
    for f in ladder_fill(bm, kr[2]):
        f.smooth = False
        for lp in f.loops:
            lp[uvl].uv = in_region(R_RED, 0.7, 0.92)
    # ---- the gas knob (火力): black, ribbed, on the head's side toward the cook, its axis across; its foot 3 mm in the head
    kn = []
    for zk, rk in ((HEAD_Z - 0.003, 0.0185), (HEAD_Z + 0.011, 0.0185), (HEAD_Z + 0.0135, 0.0155)):
        kn.append([bm.verts.new(P(0.018 + rk * math.cos(2 * math.pi * i / 12), 0.056 + rk * math.sin(2 * math.pi * i / 12), zk)) for i in range(12)])
    for A_, B_, a, b in ((kn[0], kn[1], 0.1, 0.8), (kn[1], kn[2], 0.8, 1.0)):
        for i in range(12):
            j = (i + 1) % 12
            face([A_[i], A_[j], B_[j], B_[i]], [in_region(R_KNOB, i / 12, a), in_region(R_KNOB, (i + 1) / 12, a), in_region(R_KNOB, (i + 1) / 12, b), in_region(R_KNOB, i / 12, b)], smooth_=False)
    for f in ladder_fill(bm, kn[2]):
        f.smooth = False
        for lp in f.loops:
            lp[uvl].uv = in_region(R_CAP, 0.5 + (lp.vert.co.x - 0.018) * 22, 0.5 + (lp.vert.co.z - 0.056) * 22)


begin()
can_part()
rest_part()
obj = done("Torch")
begin()
can_part(front=True)
CAN_MID = (-0.115, CAN_Y, 0.0)
can_obj = done("TorchCan", CAN_MID)
begin()
rest_part(socket=True)
bare = done("TorchBare")

root = bpy.data.objects.new("TorchRoot", None)
bpy.context.collection.objects.link(root)
for o_ in (obj, can_obj, bare):
    o_.parent = root
marks = []
for name, at in (("TorchGrip", (CAN_X0 + 0.62 * (CAN_X1 - CAN_X0), CAN_Y, 0.0)), ("TorchTip", TIP), ("TorchNeck", NECK)):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = P(*at)
    e.parent = root
    marks.append(e)

if PREVIEW:
    # (SWAP=1: the can drawn out of the head, the whole one out of the picture)
    obj.hide_render = bool(os.environ.get("SWAP"))
    if os.environ.get("SWAP"):
        can_obj.location = P(CAN_MID[0] - 0.09, CAN_MID[1], 0.0)
    else:
        can_obj.hide_render = bare.hide_render = True
    cam = bpy.data.cameras.new("cam")
    co = bpy.data.objects.new("cam", cam)
    bpy.context.collection.objects.link(co)
    co.location = (0.2, -0.5, 0.36)
    co.rotation_euler = (math.radians(56), 0, math.radians(18))
    if os.environ.get("SWAP"):
        co.location, co.rotation_euler = {"1": ((-0.05, -0.62, 0.3), (math.radians(66), 0, 0)), "2": ((-0.45, -0.34, 0.2), (math.radians(72), 0, math.radians(-50))),
                                          "3": ((0.12, -0.4, 0.2), (math.radians(70), 0, math.radians(35)))}[os.environ["SWAP"]]
    bpy.context.scene.camera = co
    sun = bpy.data.lights.new("sun", "SUN")
    so = bpy.data.objects.new("sun", sun)
    so.rotation_euler = (math.radians(40), math.radians(10), math.radians(30))
    bpy.context.collection.objects.link(so)
    sun.energy = 3.0
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.color = (0.35, 0.35, 0.38)
if not PREVIEW or not os.environ.get("SWAP"):
    can_obj.location = P(*CAN_MID)
OUT = sys.argv[-1] if sys.argv[-1].endswith(".glb") else os.path.join(PROJECT, "public", "models", "torch.glb")
export_dish(root, [obj, can_obj, bare] + marks, OUT, os.path.join(PROJECT, "blender", "torch.blend"), PREVIEW)
for o_ in (obj, can_obj, bare):
    print("TRIS", o_.name, sum(len(p.vertices) - 2 for p in o_.data.polygons))
tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
print("TORCH_TRIS", tris, "FACES", len(obj.data.polygons), "TIP", [round(c, 4) for c in TIP], "NECK", [round(c, 4) for c in NECK])
