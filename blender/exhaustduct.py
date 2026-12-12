"""The exhaust duct over the hearth (排煙ダクト; exhaustDuct.glb; item 1564, the owner's, 2026-12-13: 「改成抽油煙管」, a red box round the
copper lamp hung over the fire on a thin rod, item 1338's): a yakiniku shop's hood and its telescoping duct, down from the room's top to
over the coals, the hearth's warm lamp in the hood (the game's spot hangs in its bulb, as it did in the lamp's).

Made as the shop's turned things are (docs/MODELING.md): every piece a profile turned round the upright, quads only, no fan of faces into
a point (the ceiling plate's top and the grease filter laddered), the detail baked into a normal map and the shut-in shade (ambient
occlusion) into the colour (docs/BAKING.md stage A: a smooth turned copy of each piece, 128 round, its beads and rolled rim true circles,
with the duct's lock seams, the collar's rivets and the plate's screws, baked onto the low one by Cycles, the copy then let go).

The pieces (z up here, the game's y; the hood's mouth, its rolled rim's foot, at the origin):
    the hood (集煙フード): a wide shallow funnel 41 cm across its mouth (as the lamp's shade was), its edge rolled over a wire into a bead
        (the mouth's 捲邊), a short upright skirt, a rounded shoulder, a cone up to a collar that holds the duct, a clamp band round that;
        24 round (it's the piece seen most, from over it in the grill's and the overview's views)
    the duct (伸縮ダクト): three sections one inside the next, each wider than the one under it (14, 15.6, 16.8 cm), the lower slid up
        into the upper; each upper one's foot rolled into a bead over the one it holds (its joint, the rings the eye counts it by), a lock
        seam up each; 16 round
    the ceiling plate: a round flange where the duct goes into the room's top, its top 2 mm under it (the room's open over: seen from the
        overview, a closed copper disc); 20 round, four screws under it
    the inside (drawn by the game with the lamp's lit inside: one picture-less colour, lit by the bulb or the room's unlit grey): the
        hood's inner face, the grease filter across its throat, the bulb's stem down from it and the opal bulb, its middle 3.4 cm up in the
        mouth (the spot's place); its faces turned so the game draws them from behind (as the lamp's inside was: the same program)
Copper (the lamp's: the shop's warm wood and charcoal, the owner's copper shade kept in the new shape): the picture its colour with the
shut-in shade (down to 0.6), the hood's spun rings and the duct's brushing faint in it, the hood a little darkened by the fire's heat at
its rim, the lowest section (nearest the fire) a little darker than the ones over it.

Nodes: ExhaustDuct (the root, at the mouth), DuctBody (copper, its pictures), DuctInside.

Run:
    blender -b --factory-startup --python blender/exhaustduct.py -- <project path> [preview.png]
Writes public/models/exhaustDuct.glb and blender/exhaustduct.blend. DUCT_TOP (env, metres over the mouth) sets the plate's top: the room's
top (2.51 in the kitchen's frame) less the mouth's height (1.526) less 2 mm.
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, fbm, ladder_fill, smooth  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 and argv[1] else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

TOP = float(os.environ.get("DUCT_TOP", "0.982"))
SEAM = math.pi / 2          # where the duct's lock seams are, and every piece's picture's seam: its back (+y here, -z in the game's frame)
N_HOOD, N_DUCT, N_PLATE, N_BULB, N_STEM = 24, 16, 20, 10, 8
HI = 128                    # the smooth copies, round
SIZE = 512                  # the pictures, square
PAD = 6                     # texels between places in them

# ---- the profiles (radius, height), each from its foot up (the bulb and its stem from their tops down: their faces turned in)
HOOD = [
    (0.1940, 0.0040),   # the rolled rim's inside foot (the inside's face goes up from here)
    (0.1997, 0.0004),   # its foot: the mouth
    (0.2065, 0.0072),   # its outside
    (0.1975, 0.0145),   # its top, into the skirt
    (0.1965, 0.0450),   # the skirt, near upright
    (0.1730, 0.0690),   # the shoulder
    (0.0920, 0.1310),   # the cone, up to the neck
    (0.0835, 0.1470),   # into the collar
    (0.0835, 0.1760),   # the collar
    (0.0880, 0.1815),   # its clamp band
    (0.0695, 0.1880),   # folded in over the duct (its edge inside the duct's faces, flat to flat as well: no crack to see through)
]
SEC_R = (0.0720, 0.0780, 0.0840)
BOTTOM = [(SEC_R[0], 0.150), (SEC_R[0], 0.440)]
MIDDLE = [(SEC_R[0] - 0.001, 0.4050), (SEC_R[1] + 0.0040, 0.4075), (SEC_R[1], 0.4170), (SEC_R[1], 0.7050)]
UPPER = [(SEC_R[1] - 0.001, 0.6650), (SEC_R[2] + 0.0040, 0.6675), (SEC_R[2], 0.6770), (SEC_R[2], TOP - 0.022)]
PLATE = [(SEC_R[2] - 0.0035, TOP - 0.032), (0.1170, TOP - 0.030), (0.1235, TOP - 0.023), (0.1235, TOP - 0.010), (0.1180, TOP)]
INNER = [(0.1940, 0.0040), (0.1925, 0.0440), (0.1705, 0.0660), (0.0905, 0.1280), (0.0815, 0.1420)]
FILTER_Z = INNER[-1][1]
BULB_MID = 0.034
BULB = [(0.0100, 0.0730), (0.0100, 0.0620), (0.0240, 0.0560), (0.0300, 0.0360), (0.0230, 0.0140), (0.0080, 0.0050)]
STEM = [(0.0090, FILTER_Z + 0.002), (0.0090, 0.0650)]
# (where each piece's profile folds sharp (the ring at that point): the rest is smooth)
SHARP = {"hood": [7], "bottom": [], "middle": [2], "upper": [2], "plate": [1]}
# (the visible run of each section, between the beads: for its brushing and its rib)
SECTION_RUNS = [(0.188, 0.405), (0.417, 0.665), (0.677, TOP - 0.032)]


def length(prof):
    return sum(math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]) for i in range(len(prof) - 1))


# ---- where each piece's picture goes (u0, v0, u1, v1 of the square): the hood the whole width (1.29 m round), the duct's sections and the
# plate half of it each (0.45..0.53 m round), the plate's top beside its band; all at one height scale (D texels a metre up a profile: as
# many as fit, some 520)
D = (SIZE - 8 * PAD) / (length(HOOD) + max(length(BOTTOM), length(MIDDLE)) + max(length(UPPER), length(PLATE) + 2 * PLATE[-1][0]))
print("EXHAUST_TEXELS_A_METRE", round(D))
px = lambda t: t / SIZE  # noqa: E731
hood_h = length(HOOD) * D
sec_h = [length(p) * D for p in (BOTTOM, MIDDLE, UPPER)]
plate_h = length(PLATE) * D
cap_w = 2 * PLATE[-1][0] * D
y = PAD
ISL = {}
ISL["hood"] = (px(PAD), px(y), px(SIZE - PAD), px(y + hood_h)); y += hood_h + 2 * PAD
row = max(sec_h[0], sec_h[1])
ISL["bottom"] = (px(PAD), px(y), px(SIZE / 2 - PAD), px(y + sec_h[0]))
ISL["middle"] = (px(SIZE / 2 + PAD), px(y), px(SIZE - PAD), px(y + sec_h[1])); y += row + 2 * PAD
ISL["upper"] = (px(PAD), px(y), px(SIZE / 2 - PAD), px(y + sec_h[2]))
ISL["plate"] = (px(SIZE / 2 + PAD), px(y), px(SIZE - PAD), px(y + plate_h))
ISL["cap"] = (px(SIZE / 2 + PAD), px(y + plate_h + 2 * PAD), px(SIZE / 2 + PAD + cap_w), px(y + plate_h + 2 * PAD + cap_w))
top_used = max(y + sec_h[2], y + plate_h + 2 * PAD + cap_w)
print("EXHAUST_UV_ROWS_USED", round(top_used), "of", SIZE)
assert top_used <= SIZE - PAD, "the pictures' places don't fit"


def lathe(bm, uvl, prof, n, island=None, mat=0):
    """the profile turned n round the upright into `bm`: rings of quads (their faces out as the profile runs up, in as it runs down), each
    corner's place in the picture `island` (round it along u from SEAM, up its profile along v by length). Returns its rings."""
    rings = [[bm.verts.new((r * math.cos(SEAM + 2 * math.pi * j / n), r * math.sin(SEAM + 2 * math.pi * j / n), z)) for j in range(n)]
             for (r, z) in prof]
    acc = [0.0]
    for i in range(len(prof) - 1):
        acc.append(acc[-1] + math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]))
    for i in range(len(prof) - 1):
        for j in range(n):
            j2 = (j + 1) % n
            f = bm.faces.new((rings[i][j], rings[i][j2], rings[i + 1][j2], rings[i + 1][j]))
            f.material_index = mat
            f.smooth = True
            if island:
                u0, v0, u1, v1 = island
                for lp, (u, v) in zip(f.loops, ((j / n, acc[i]), ((j + 1) / n, acc[i]), ((j + 1) / n, acc[i + 1]), (j / n, acc[i + 1]))):
                    lp[uvl].uv = (u0 + (u1 - u0) * u, v0 + (v1 - v0) * v / acc[-1])
    return rings


def cap(bm, uvl, ring, island=None, mat=0):
    """a ring closed flat by a ladder of quads straight across it (ladder_fill: no fan), facing up; its picture laid flat"""
    faces = ladder_fill(bm, ring)
    R = max(math.hypot(v.co.x, v.co.y) for v in ring)
    for f in faces:
        f.material_index = mat
        f.smooth = False
        if island:
            u0, v0, u1, v1 = island
            for lp in f.loops:
                x, yy = lp.vert.co.x, lp.vert.co.y
                lp[uvl].uv = (u0 + (u1 - u0) * (x / R * 0.5 + 0.5), v0 + (v1 - v0) * (yy / R * 0.5 + 0.5))
    return faces


def mesh_obj(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


# ---- the low one: the body (copper), a piece at a time (each baked from its own smooth copy alone: baked together, the rays off a
# section's lip, folded in against the one it holds, found that one's wall), and the inside
low = {}
for key, prof, n in (("hood", HOOD, N_HOOD), ("bottom", BOTTOM, N_DUCT), ("middle", MIDDLE, N_DUCT), ("upper", UPPER, N_DUCT),
                     ("plate", PLATE, N_PLATE)):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rings = lathe(bm, uvl, prof, n, ISL[key])
    if key == "plate":
        cap(bm, uvl, rings[-1], ISL["cap"])
    # (its folds sharp (each section's wall from the bead under it, the collar from its band, the plate's flat underside from its edge),
    # the rest smooth, its rolls and beads round: by an angle the rim's roll, four points round, was four flat bands)
    for i in SHARP[key]:
        for j in range(n):
            e = bm.edges.get((rings[i][j], rings[i][(j + 1) % n]))
            if e:
                e.smooth = False
    low[key] = mesh_obj("Low" + key.title(), bm)

bm = bmesh.new()
uvl = bm.loops.layers.uv.new("UVMap")
inner = lathe(bm, uvl, INNER, N_HOOD)
# (the grease filter across the throat: faced up, so drawn from behind it's seen from under the hood)
cap(bm, uvl, inner[-1])
bulb = lathe(bm, uvl, BULB, N_BULB)
cap(bm, uvl, bulb[-1])
lathe(bm, uvl, STEM, N_STEM)
inside = mesh_obj("DuctInside", bm)
for p in inside.data.polygons:
    p.use_smooth = True

tris = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)  # noqa: E731
print("EXHAUST_TRIS", {k: tris(o) for k, o in low.items()}, "body", sum(tris(o) for o in low.values()), "inside", tris(inside))


# ---- the smooth copy, for the bake only: each profile through the low one's points (Catmull-Rom), 2 mm a step, 128 round
def catmull(prof, step=0.002):
    P = [np.array(p, float) for p in prof]
    out = []
    for i in range(len(P) - 1):
        p0 = P[i - 1] if i > 0 else P[i]
        p1, p2 = P[i], P[i + 1]
        p3 = P[i + 2] if i + 2 < len(P) else P[i + 1]
        n = max(2, int(math.ceil(np.linalg.norm(p2 - p1) / step)))
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-1])
    return [tuple(p) for p in out]


def ribbed(prof, runs, at=0.035, height=0.0011, width=0.0022):
    """a swaged rib round a section `at` over each run's foot (the line a telescoping section's maker rolls in, under its bead)"""
    out = []
    for (r, z) in prof:
        for (z0, z1) in runs:
            if z0 < z < z1:
                r += height * math.exp(-((z - (z0 + at)) / width) ** 2)
        out.append((r, z))
    return out


# (each piece's smooth copies by its key: its turned face, and the seams, rivets and screws on it)
hi = {}
for key, prof, runs in (("hood", HOOD, []), ("bottom", BOTTOM, [SECTION_RUNS[0]]), ("middle", MIDDLE, [SECTION_RUNS[1]]),
                        ("upper", UPPER, [SECTION_RUNS[2]]), ("plate", PLATE, [])):
    smooth_prof = ribbed(catmull(prof, 0.0015), runs)
    bmh = bmesh.new()
    rings = lathe(bmh, bmh.loops.layers.uv.new(), smooth_prof, HI)
    if key == "plate":
        # (its top flat: smoothed with the rim round it, the whole disc baked as a dome)
        cap(bmh, None, rings[-1])
    hi[key] = [mesh_obj("Hi" + key.title(), bmh)]


def box(name, cx, cy, cz, sx, sy, sz, turn):
    """a little block (a lock seam's strip), `turn` about the upright"""
    bmb = bmesh.new()
    bmesh.ops.create_cube(bmb, size=1.0)
    for v in bmb.verts:
        x, yy, z = v.co.x * sx, v.co.y * sy, v.co.z * sz
        c, s = math.cos(turn), math.sin(turn)
        v.co = Vector((cx + c * x - s * yy, cy + s * x + c * yy, cz + z))
    o = mesh_obj(name, bmb)
    bev = o.modifiers.new("b", "BEVEL")
    bev.width = min(sx, sy) * 0.35
    bev.segments = 3
    return o


def dome(name, at, r, normal):
    """a rivet's or a screw's head: half a ball, its flat against the surface"""
    bmd = bmesh.new()
    bmesh.ops.create_uvsphere(bmd, u_segments=12, v_segments=8, radius=r)
    o = mesh_obj(name, bmd)
    o.location = at
    o.rotation_euler = Vector(normal).to_track_quat("Z", "Y").to_euler()
    o.scale = (1, 1, 0.55)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


# (the lock seams: a folded strip 7 mm wide, 1.3 proud, up each section's back)
for key, (z0, z1), r in zip(("bottom", "middle", "upper"), SECTION_RUNS, SEC_R):
    hi[key].append(box(f"HiSeam{key}", (r + 0.0003) * math.cos(SEAM), (r + 0.0003) * math.sin(SEAM), (z0 + z1) / 2, 0.0026, 0.007,
                       z1 - z0 - 0.004, SEAM))
# (the collar's rivets, six round; the plate's four screws under it)
for k in range(6):
    a = SEAM + math.pi / 6 + k * math.pi / 3
    hi["hood"].append(dome(f"HiRivet{k}", Vector((0.0835 * math.cos(a), 0.0835 * math.sin(a), 0.1615)), 0.0032,
                           (math.cos(a), math.sin(a), 0)))
for k in range(4):
    a = SEAM + math.pi / 4 + k * math.pi / 2
    hi["plate"].append(dome(f"HiScrew{k}", Vector((0.103 * math.cos(a), 0.103 * math.sin(a), TOP - 0.031)), 0.0045, (0, 0, -1)))
ALL_HI = [o for os_ in hi.values() for o in os_]
for o in ALL_HI:
    for m in o.modifiers:
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=m.name)


# ---- the bake: the relief (tangent-space normals, OpenGL's +y, as the game reads them) off the smooth copy, the shut-in shade off the low
# one itself (its own beads, lips and joints: the smooth copy lies on it and would shade it all)
def image(name, data=False, fill=(0.5, 0.5, 1.0, 1.0)):
    img = bpy.data.images.new(name, SIZE, SIZE, float_buffer=False)
    if data:
        img.colorspace_settings.name = "Non-Color"
    img.pixels.foreach_set(np.tile(np.array(fill, np.float32), SIZE * SIZE))
    return img


mat = bpy.data.materials.new("DuctCopper")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
tex = nt.nodes.new("ShaderNodeTexImage")
for o in low.values():
    o.data.materials.append(mat)
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 8
sc.render.bake.margin = 4

img_n = image("DuctNormal", data=True)
tex.image = img_n
nt.nodes.active = tex
for i, (key, o) in enumerate(low.items()):
    bpy.ops.object.select_all(action="DESELECT")
    for h in hi[key]:
        h.select_set(True)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    # (each piece into its own place in the one picture: the first clears it, the rest leave what's there)
    bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", use_selected_to_active=True, cage_extrusion=0.006, max_ray_distance=0.014,
                        margin=4, use_clear=(i == 0))
# (then the pieces one mesh: the body)
bpy.ops.object.select_all(action="DESELECT")
for o in low.values():
    o.select_set(True)
bpy.context.view_layer.objects.active = low["hood"]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active
body.name = "DuctBody"
body.data.name = "DuctBody"

for o in ALL_HI:
    o.hide_render = True
world = bpy.data.worlds.new("DuctAO")
sc.world = world
world.light_settings.distance = 0.045
sc.cycles.samples = 64
img_ao = image("DuctAO", data=True, fill=(1, 1, 1, 1))
tex.image = img_ao
nt.nodes.active = tex
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.bake(type="AO", margin=4)
ao = np.array(img_ao.pixels[:], np.float32).reshape(SIZE, SIZE, 4)[..., 0]
nrm = np.array(img_n.pixels[:], np.float32).reshape(SIZE, SIZE, 4)


# ---- what's never seen, made plain: each piece's rows up its profile that are inside another piece (a section's top inside the one over
# it, a lip's edge inside the wall it folds against) given flat normals and the shade of the nearest row that's seen (left as baked, all
# shut in and their rays lost, they ran a dark ragged line into the seen face beside them through the picture's filtering)
def profile_at(prof, s):
    """(radius, height) a length `s` up the profile"""
    acc = 0.0
    for i in range(len(prof) - 1):
        d = math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1])
        if s <= acc + d or i == len(prof) - 2:
            t = min(1.0, max(0.0, (s - acc) / d))
            return prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t, prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t
        acc += d
    return prof[-1]


HIDDEN = {
    "hood": (HOOD, lambda r, z: r < SEC_R[0] * math.cos(math.pi / N_DUCT)),
    "bottom": (BOTTOM, lambda r, z: z < 0.1875 or z > 0.4048),
    "middle": (MIDDLE, lambda r, z: r < SEC_R[0] + 0.0004 or z > 0.6648),
    "upper": (UPPER, lambda r, z: r < SEC_R[1] + 0.0004 or z > TOP - 0.0319),
    "plate": (PLATE, lambda r, z: r < SEC_R[2] + 0.0004),
}
FLAT = np.array([0.5, 0.5, 1.0, 1.0], np.float32)
seen = np.zeros((SIZE, SIZE), bool)
for key, (prof, hidden) in HIDDEN.items():
    u0, v0, u1, v1 = ISL[key]
    c0, c1 = max(0, int(u0 * SIZE) - PAD), min(SIZE, int(math.ceil(u1 * SIZE)) + PAD)
    r0, r1 = max(0, int(v0 * SIZE) - PAD), min(SIZE, int(math.ceil(v1 * SIZE)) + PAD)
    L = length(prof)
    rows = list(range(r0, r1))
    vis = [not hidden(*profile_at(prof, ((i + 0.5) / SIZE - v0) / (v1 - v0) * L)) for i in rows]
    keep = [i for i, v in zip(rows, vis) if v]
    # (and a section's lip, folded in flat under its bead: its relief flat (seen from under it only; baked, a row of bright dashes))
    lip = length(prof[:2]) if key in ("middle", "upper") else 0.0
    for i, v in zip(rows, vis):
        if v:
            seen[i, c0:c1] = True
            if ((i + 0.5) / SIZE - v0) / (v1 - v0) * L < lip:
                nrm[i, c0:c1] = FLAT
            continue
        near = min(keep, key=lambda k: abs(k - i))
        ao[i, c0:c1] = ao[near, c0:c1]
        nrm[i, c0:c1] = FLAT
    print("EXHAUST_HIDDEN_ROWS", key, sum(1 for v in vis if not v), "of", len(rows))
u0, v0, u1, v1 = ISL["cap"]
seen[int(v0 * SIZE):int(v1 * SIZE), int(u0 * SIZE):int(u1 * SIZE)] = True
img_n.pixels.foreach_set(nrm.ravel())
tilt = np.abs(nrm[..., 0] - 0.5) + np.abs(nrm[..., 1] - 0.5)
print("EXHAUST_NORMALS (seen texels) tilted over 8 deg", round(float((tilt[seen] > 0.07).mean()), 4), "over 20",
      round(float((tilt[seen] > 0.17).mean()), 4))


# ---- the colour: copper, the shut-in shade multiplied in (to 0.6 at its darkest: docs/BAKING.md), a faint grain each piece's own way
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], np.float32)


def to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


COPPER = lin("#c8804f")
HEAT = lin("#7d4330")
col = np.tile(COPPER, (SIZE, SIZE, 1))
u = (np.arange(SIZE) + 0.5) / SIZE
U, V = np.meshgrid(u, u)          # (row 0 the picture's foot, as Blender keeps it)
grain = fbm(SIZE, 60, 3, 3)       # (long streaks up the picture, fine across it: the duct's brushing, along its length)
spun = fbm(SIZE, 3, 90, 3)        # (fine bands up it, long round it: the hood's spinning rings)
shade = np.ones((SIZE, SIZE), np.float32)


def inside_of(key):
    u0, v0, u1, v1 = ISL[key]
    return (U >= u0) & (U <= u1) & (V >= v0) & (V <= v1), (V - v0) / (v1 - v0)


m, t = inside_of("hood")
# (how far up the hood's profile: the rim's heat tint fades out by the shoulder (its first 0.07 m of profile))
s_up = t * length(HOOD)
shade[m] *= (0.97 + 0.06 * spun[m])
heat = np.where(m, (1 - smooth(0.02, 0.09, s_up)) * 0.22, 0)
for key, tone in (("bottom", 0.93), ("middle", 0.97), ("upper", 1.0)):
    m, t = inside_of(key)
    shade[m] *= tone * (0.975 + 0.05 * grain[m])
m, t = inside_of("plate")
shade[m] *= 0.98
m, t = inside_of("cap")
shade[m] *= 0.99 + 0.02 * spun[m]
col = col * (1 - heat[..., None]) + HEAT * heat[..., None]
col *= (shade * (0.6 + 0.4 * np.clip(ao, 0, 1)))[..., None]
print("EXHAUST_AO least", round(float(ao.min()), 3), "5%", round(float(np.percentile(ao, 5)), 3), "median", round(float(np.median(ao)), 3))
img_c = bpy.data.images.new("DuctColour", SIZE, SIZE)
img_c.pixels.foreach_set(np.concatenate([to_srgb(col), np.ones((SIZE, SIZE, 1), np.float32)], -1).astype(np.float32).ravel())
img_c.pack()
img_n.pack()

# ---- the material as it's exported (the game makes its own copper of it: its pictures, polished, the studio in it)
nt.nodes.remove(tex)
tc = nt.nodes.new("ShaderNodeTexImage")
tc.image = img_c
nt.links.new(tc.outputs["Color"], bsdf.inputs["Base Color"])
tn = nt.nodes.new("ShaderNodeTexImage")
tn.image = img_n
nm = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
bsdf.inputs["Metallic"].default_value = 0.8
bsdf.inputs["Roughness"].default_value = 0.34
inside_mat = bpy.data.materials.new("DuctInside")
inside_mat.diffuse_color = (1.0, 0.95, 0.86, 1)
inside.data.materials.append(inside_mat)
for o in ALL_HI:
    bpy.data.objects.remove(o, do_unlink=True)
bpy.data.images.remove(img_ao)

root = bpy.data.objects.new("ExhaustDuct", None)
bpy.context.collection.objects.link(root)
for o in (body, inside):
    o.parent = root
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    target = Vector((0, 0, 0.47))
    cam.location = Vector((1.95, -2.15, 1.45))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 50
    sc.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3.5
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.7, 0.3, 0.6)
    pw = bpy.data.worlds.new("PreviewWorld")
    pw.color = (0.5, 0.47, 0.43)
    sc.world = pw
export_dish(root, [body, inside, root], os.path.join(PROJECT, "public", "models", "exhaustDuct.glb"),
            os.path.join(PROJECT, "blender", "exhaustduct.blend"), PREVIEW)
if PREVIEW:
    # (and from under it, near: its rolled rim, its inside, the bulb)
    cam.location = Vector((0.42, -0.5, -0.28))
    target = Vector((0, 0, 0.06))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = PREVIEW.replace(".png", "-under.png")
    bpy.ops.render.render(write_still=True)
print("EXHAUST_DONE")
