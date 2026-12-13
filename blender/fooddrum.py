"""The food waste drum before the shop (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」): what the customers left, scraped into the
food bin by the sink (blender/sink.py's SinkFood), is carried out to it in its bag by the stock keeper, poured out of the bag into it and the
bag folded up and kept for the rubbish (Taiwan's rule: food waste in, never its plastic bag). A shop's 廚餘桶 as the collectors leave them: a
blue plastic drum of about a hundred litres, two moulded hoops round it, a grip each side under its rim, its lid on a hinge at its back with
a lip at its front to lift it by, 「廚餘」 stencilled in white on the lid and the shop's own 「生ごみ」 under it (the bins beside it speak
Japanese, item 1191). It stands on the front gravel beside the recycling bins, toward the door (guestbar/foodDrum).

Its nodes, in the game's frame (y up, its front toward +z, its foot's middle at the origin; metres, a real drum's size: 0.52 across at its
rim, 0.66 tall with its lid shut):
- "FoodDrumBody": the drum, turned on 18 sides: its foot, the lower hoop, the taper out to the upper hoop and the rim's rolled lip; in over
  the rim and down its inside to the floor the food lies on (in its darker inside blue), so what's in it shows with the lid up; the two
  grips, and the hinge's two brackets at its back (dark).
- "FoodDrumLid": its lid, its origin on the hinge's line along its back (along x): a disc over the rim with a skirt down round the lip, a
  lip at its front to lift it by, two tabs back to the hinge; the words on its top (its children "FoodDrumWordZh", "FoodDrumWordJa").
- "FoodDrumHeap": what's in it: a low lumpy heap of scraps (rice, fish, greens, lemon, a chilli), its picture painted flat as the shop's
  cartoon pictures are; its origin at its foot's middle: the game lifts it as it fills (none in it: hidden).

Run:
    blender -b --factory-startup --python blender/fooddrum.py -- <project path> [preview.png]
"""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1553)
RND = random.Random(1553)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def lin(h):
    """a colour as written (sRGB hex) as Blender's linear one"""
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


# ---------------------------------------------------------------- sizes (metres)
SEG = 18
# (its outside from its foot up, the hoops standing out 7 mm, the rim's lip rolled out 1 cm; then in over the rim and down its inside to the
# floor the food lies on, 26 cm under the rim)
PROF = [(0.205, 0.000), (0.214, 0.100), (0.221, 0.108), (0.221, 0.132), (0.217, 0.140), (0.239, 0.468), (0.246, 0.476), (0.246, 0.498),
        (0.242, 0.506), (0.248, 0.594), (0.259, 0.602), (0.259, 0.628), (0.249, 0.640), (0.239, 0.632), (0.222, 0.380)]
INSIDE_FROM = 12          # the bands from this ring on are its inside (the rim's inner edge and the wall down to the floor)
RIM_TOP = 0.640
FLOOR_Y = 0.380
# (its lid: under it 6 mm over the rim, its skirt 3 mm out from the lip and down 2.4 cm round it, its top 2.4 cm over the rim)
LID = [(0.262, 0.646), (0.262, 0.622), (0.268, 0.622), (0.268, 0.652), (0.256, 0.664)]
LID_TOP = 0.664
# (the hinge's line: under the skirt's back, out behind it)
HINGE = (0.605, -0.285)
# (the heap: its edge a centimetre off the inside wall where it lies lowest, lumpy, a low dome)
HEAP = [(0.206, 0.0), (0.16, 0.03), (0.085, 0.047)]

M = {
    "blue": pbr("FoodDrumBlue", lin("#2f63ad"), rough=0.55),
    "inner": pbr("FoodDrumInner", lin("#1f4275"), rough=0.6),
    "dark": pbr("FoodDrumDark", lin("#2b2c30"), rough=0.6),
    "white": pbr("FoodDrumWhite", (1.0, 1.0, 1.0), rough=0.7),
}
parts = []


def link(name, bm, mats, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for m in mats:
        o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = smooth
    parts.append(o)
    return o


def rings_of(bm, prof, seg, wob=0.0, rise=0.0):
    """a ring of verts for each (radius, height) of `prof`, round the upright axis (the game's frame, through P); `wob` pushes each point in
    or out by up to that of its radius and up or down by up to `rise` (a heap's lumps)"""
    out = []
    for (r, h) in prof:
        ring = []
        for k in range(seg):
            a = k / seg * 2 * math.pi
            rr = r * (1 + RND.uniform(-wob, wob))
            hh = h + RND.uniform(-rise, rise)
            ring.append(bm.verts.new(P(rr * math.sin(a), hh, rr * math.cos(a))))
        out.append(ring)
    return out


def band(bm, r0, r1, seg, mat=0):
    fs = []
    for k in range(seg):
        k2 = (k + 1) % seg
        f = bm.faces.new((r0[k], r0[k2], r1[k2], r1[k]))
        f.material_index = mat
        fs.append(f)
    return fs


def add_box(bm, c, size, mat=0):
    """a box (the game's frame: centre, size) into `bm`, its faces given `mat`"""
    cx, cy, cz = c
    sx, sy, sz = (s / 2 for s in size)
    vs = [bm.verts.new(P(cx + dx * sx, cy + dy * sy, cz + dz * sz)) for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]
    idx = ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))
    for q in idx:
        f = bm.faces.new([vs[i] for i in q])
        f.material_index = mat
    return vs


# ---------------------------------------------------------------- the drum
bm = bmesh.new()
rings = rings_of(bm, PROF, SEG)
for i, (r0, r1) in enumerate(zip(rings, rings[1:])):
    band(bm, r0, r1, SEG, 1 if i >= INSIDE_FROM else 0)
for f in ladder_fill(bm, rings[0][::-1]):
    f.material_index = 0
for f in ladder_fill(bm, rings[-1]):
    f.material_index = 1
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
# (a grip each side under the rim, moulded out 3 cm; the hinge's two brackets out from the rim's back, under the lid's skirt)
for sx in (-1, 1):
    add_box(bm, (sx * 0.256, 0.556, 0.0), (0.04, 0.024, 0.13), 0)
    add_box(bm, (sx * 0.13, 0.600, -0.270), (0.034, 0.03, 0.036), 2)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
body = link("FoodDrumBody", bm, (M["blue"], M["inner"], M["dark"]))
body.data.set_sharp_from_angle(angle=math.radians(35))

# ---------------------------------------------------------------- its lid
bm = bmesh.new()
lr = rings_of(bm, LID, SEG)
for r0, r1 in zip(lr, lr[1:]):
    band(bm, r0, r1, SEG)
ladder_fill(bm, lr[0][::-1])
ladder_fill(bm, lr[-1])
# (the lip at its front to lift it by; the two tabs from its skirt's back down to the hinge's line, between the body's brackets)
add_box(bm, (0.0, 0.645, 0.279), (0.11, 0.014, 0.022))
for sx in (-1, 1):
    add_box(bm, (sx * 0.075, 0.612, -0.276), (0.04, 0.026, 0.02))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
lid = link("FoodDrumLid", bm, (M["blue"],))
lid.data.set_sharp_from_angle(angle=math.radians(35))
# (its origin on the hinge's line: the game turns it about its x to lift it)
hinge = P(0.0, HINGE[0], HINGE[1])
lid.data.transform(Matrix.Translation(-hinge))
lid.location = hinge

# ---------------------------------------------------------------- the words on its lid
PRINT = DecalAtlas("FoodDrumPrint", ppm=2400, size=512)
FONT_ZH = "C:/Windows/Fonts/msjhbd.ttc"
FONT_JA = "C:/Windows/Fonts/YuGothB.ttc"
ZH = bpy.data.fonts.load(FONT_ZH) if os.path.exists(FONT_ZH) else None
JA = bpy.data.fonts.load(FONT_JA) if os.path.exists(FONT_JA) else ZH


def word(name, body_, size, z, font, width):
    """a word lying on the lid's top, read from before it (its top toward the back), white; drawn into the print's picture (DecalAtlas)"""
    bpy.ops.object.text_add(location=P(0.0, LID_TOP, z))
    t = active()
    t.data.body = body_
    t.data.size = size
    t.data.align_x = "CENTER"
    t.data.align_y = "CENTER"
    t.data.extrude = 0.0
    t.data.resolution_u = 8
    if font:
        t.data.font = font
    bpy.ops.object.convert(target="MESH")
    t = active()
    if t.dimensions.x > width:
        t.scale.x = width / t.dimensions.x
        apply_scale(t)
    t.name = name
    t.data.materials.clear()
    t.data.materials.append(M["white"])
    q = PRINT.add(t, lift=0.0012)
    return q


words = [word("FoodDrumWordZh", "廚餘", 0.15, -0.025, ZH, 0.34), word("FoodDrumWordJa", "生ごみ", 0.05, 0.13, JA, 0.2)]
PRINT.finish()
for q in words:
    mw = q.matrix_world.copy()
    q.parent = lid
    q.matrix_world = mw
    parts.append(q)

# ---------------------------------------------------------------- what's in it
N = 256
u, v = grid01(N)
pic = np.ones((N, N, 3), np.float32) * np.array((0.55, 0.42, 0.28), np.float32)
OUTLINE = np.array((0.2, 0.13, 0.08), np.float32)
# (flat cartoon tones, hard edges, an ink line round each bit: rice, the fish's flesh and skin, greens, lemon, a chilli, a bit of seaweed)
BITS = [((0.96, 0.95, 0.9), 0.035, 0.02, 60), ((0.88, 0.62, 0.42), 0.06, 0.035, 14), ((0.62, 0.38, 0.2), 0.05, 0.03, 10),
        ((0.35, 0.6, 0.25), 0.05, 0.025, 14), ((0.95, 0.83, 0.3), 0.045, 0.03, 6), ((0.82, 0.2, 0.15), 0.05, 0.012, 4),
        ((0.15, 0.2, 0.15), 0.04, 0.03, 6)]
for col, a_, b_, n in BITS:
    for _ in range(n):
        cx, cy, ang = RND.random(), RND.random(), RND.uniform(0, math.pi)
        ca, sa = math.cos(ang), math.sin(ang)
        dx, dy = u - cx, v - cy
        dx = (dx + 0.5) % 1 - 0.5
        dy = (dy + 0.5) % 1 - 0.5
        p_ = (dx * ca + dy * sa) / a_, (-dx * sa + dy * ca) / b_
        d = np.sqrt(p_[0] ** 2 + p_[1] ** 2)
        pic[d < 1.18] = OUTLINE
        pic[d < 1.0] = col
FOOD_PIC = image("FoodDrumFoodPic", pic)
M["food"] = pbr("FoodDrumFood", (1, 1, 1), tex=FOOD_PIC, rough=0.7)
bm = bmesh.new()
hr = rings_of(bm, HEAP, 12, wob=0.035, rise=0.006)
for r0, r1 in zip(hr, hr[1:]):
    band(bm, r0, r1, 12)
ladder_fill(bm, hr[-1])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
uvl = bm.loops.layers.uv.new()
for f in bm.faces:
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = (co.x / 0.46 + 0.5, co.y / 0.46 + 0.5)
heap = link("FoodDrumHeap", bm, (M["food"],))
heap.location = P(0.0, FLOOR_Y + 0.06, 0.0)

# ---------------------------------------------------------------- checks: nothing of the lid in the drum, nothing of the heap through its wall
bpy.context.view_layer.update()


def radius_at(y):
    """the drum's inside wall's radius at height y (between the rim's inner edge and the floor)"""
    (r1, y1), (r0, y0) = PROF[INSIDE_FROM + 1], PROF[INSIDE_FROM + 2]
    return r0 + (r1 - r0) * (y - y0) / (y1 - y0)


for y_ in (FLOOR_Y + 0.06, RIM_TOP - 0.08):
    worst = max(math.hypot(v_.co.x, v_.co.y) - radius_at(y_ + v_.co.z) for v_ in heap.data.vertices)
    assert worst < -0.002, ("heap through the wall", y_, worst)
# (every point of the lid under the rim's top (plus 4 mm) is out past the rim's lip: its skirt round it, the tabs and the lip behind and
# before it; its underside's flat over it)
LIP_R = max(r for r, _ in PROF)
inside_low = [(lid.matrix_world @ v_.co) for v_ in lid.data.vertices]
inside_low = [w for w in inside_low if w.z < RIM_TOP + 0.004 and math.hypot(w.x, w.y) < LIP_R + 0.002]
assert not inside_low, ("lid in the rim", inside_low[:3])

root = bpy.data.objects.new("FoodDrum", None)
bpy.context.collection.objects.link(root)
for o in (body, lid, heap):
    o.parent = root
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("FOODDRUM_TRIS", sum(tris.values()), tris)
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    target = P(0, 0.4, 0)
    cam.location = P(0.9, 1.25, 1.5)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.2, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "foodDrum.glb"),
            os.path.join(PROJECT, "blender", "fooddrum.blend"), PREVIEW)
if PREVIEW:
    # (and with its lid up as the game lifts it, the heap half way up)
    lid.rotation_euler.x = math.radians(-93)
    heap.location = P(0.0, FLOOR_Y + 0.14, 0.0)
    cam.location = P(0.55, 1.45, 1.0)
    cam.rotation_euler = (P(0, 0.5, -0.05) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.render.filepath = PREVIEW.replace(".png", "-open.png")
    bpy.ops.render.render(write_still=True)
print("FOODDRUM_DONE")
