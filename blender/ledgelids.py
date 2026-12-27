"""The lids on the seasonings by the fire (item 1972, the owner's 「都沒人在，食材就這樣裸露」): ledgeLids.glb.

Nine vessels of them stand open in a row on the hearth's ledge (blender/seasonings.py), a brush or a spoon standing in most. Each has a cap of bent
sugi now (曲げわっぱ), its top left plain, a notch from its far edge to its middle for the handle that stands there: on their vessels
while the shop's shut, each hung by its rim over a brass tongue under the ledge's front edge, below its own vessel, while they're in use.
(Item 2009, the owner's 「我知道是醬料碟的蓋子，但不用寫上名稱，hover會顯示即可。」: each had its name burnt into it, a letter either side of the notch, cut by it and by
the tongue it hangs on. Nothing's written on them now: the board's own grain, the bent band's edge round it with the seam between, and the band's lap sewn with
cherry bark. What's under it is said by pointing at it (kitchen/LedgeLids).)

The ledge's own frame (the game's: x along it from the fan's end to the lemon's, y up from its top, z out to the cook), its middle the origin.
- Lid0..Lid8: the caps, salt first, each lying as on its vessel: its origin its middle, its top's underside.
- LedgeTongues: the nine tongues.
Where each lies and hangs is printed (LIDS): game/service/ledgeLids.ts goes by the same.

Run (after grilledfish.py):
    blender -b --factory-startup --python blender/ledgelids.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Euler
from mathutils.geometry import tessellate_polygon

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
from ricekit import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(1972)

# ---- what stands there, in the ledge's frame: the vessels turned half round with it, what's in them not (Roasting's own way with them)
AL = np.array((0.81, -0.59)) / math.hypot(0.81, 0.59)
AZ = np.array((0.59, 0.81)) / math.hypot(0.81, 0.59)
TOP = 0.205
POTS = ("SaltPot", "SoyPot", "MilkJar", "PeanutBowl", "MisoPot", "WasabiDish", "ShichimiBowl", "YuzuJar", "LemonDish", "LemonWedges")
TOOLS = ("SoyBrush", "MilkBrush", "PeanutSpoon", "MisoSpoon", "WasabiSpoon", "ShichimiSpoon", "YuzuSpoon", "LemonWedge")
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, "public", "models", "grilledfish.glb"))
bpy.context.view_layer.update()
mid = bpy.data.objects["SeasoningBox"].matrix_world.translation
C = np.array((mid.x, -mid.y))


def stood(name, turned):
    """a thing's points in the ledge's frame, its triangles, its picture"""
    o = bpy.data.objects[name]
    at = o.matrix_world.translation
    c = -(np.array((at.x, -at.y)) - C)
    me = o.data
    me.calc_loop_triangles()
    ps = []
    for v in me.vertices:
        w = o.matrix_world @ v.co
        q = c + np.array((w.x - at.x, -(w.y - at.y))) * (-1 if turned else 1)
        ps.append((float(q @ AL), w.z - TOP, float(q @ AZ)))
    uv = me.uv_layers.active.data
    return ps, [(tuple(t.vertices), [tuple(uv[i].uv) for i in t.loops], me.materials[t.material_index]) for t in me.loop_triangles]


ROW = {n: stood(n, True) for n in POTS + ("SeasoningBox", "FanHolder")}
ROW.update({n: stood(n, False) for n in TOOLS})
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)


def section(name, y):
    """where a handle goes through the level `y`: (x0, x1, z0, z1)"""
    ps, ts = ROW[name]
    hit = []
    for (a, b, c), _, _ in ts:
        for i, j in ((a, b), (b, c), (c, a)):
            p, q = ps[i], ps[j]
            if (p[1] - y) * (q[1] - y) < 0:
                k = (y - p[1]) / (q[1] - p[1])
                hit.append((p[0] + k * (q[0] - p[0]), p[2] + k * (q[2] - p[2])))
    a = np.array(hit)
    return a[:, 0].min(), a[:, 0].max(), a[:, 1].min(), a[:, 1].max()


# ---- the lids: (whose, its middle along the ledge, its inside's radius, how high its top's underside lies, how deep it is, the handle in it)
LIDS = (("salt", -0.685, 0.070, 0.112, 0.044, None), ("soy", -0.4955, 0.0705, 0.126, 0.044, "SoyBrush"), ("milk", -0.339, 0.0605, 0.131, 0.05, "MilkBrush"),
        ("peanut", -0.142, 0.0805, 0.092, 0.044, "PeanutSpoon"), ("miso", 0.050, 0.0585, 0.092, 0.04, "MisoSpoon"), ("wasabi", 0.213, 0.0705, 0.066, 0.04, "WasabiSpoon"),
        ("shichimi", 0.375, 0.0515, 0.073, 0.038, "ShichimiSpoon"), ("yuzu", 0.521, 0.0525, 0.095, 0.038, "YuzuSpoon"), ("lemon", 0.685, 0.0755, 0.0925, 0.074, None))
WALL, THICK, N = 0.0055, 0.008, 18
# (the fan's holder stands in the salt's way: its cap has a bite out of its side for it)
HOLDER = (-0.765, 0.0, 0.0405)
TONGUE_Y, TONGUE_T = -0.0335, 0.004

# ---- the picture
HI, LO, LN = (0.90, 0.74, 0.50), (0.82, 0.63, 0.38), (0.66, 0.45, 0.25)
pg = Page(512, 512, HI)
for i, (key, *_rest) in enumerate(LIDS):
    a = grain_wood(124, 124, HI, LO, LN, up=False, close=6.5, seed_cells=3 + i % 3)
    # (each off its own board: a touch lighter or darker, redder or yellower)
    a = np.roll(a, i * 37, 0) * np.array(((1.0, 0.98, 0.95), (0.95, 0.93, 0.9), (1.03, 1.0, 0.96))[i % 3], np.float32)
    v, u = np.mgrid[0:124, 0:124].astype(np.float32)
    d, way = np.hypot(u - 61.5, v - 61.5) / 62, np.arctan2(v - 61.5, u - 61.5)
    # (the board let into its band: a seam round it, a hair of light where the board's edge is taken off; outside that the band's own edge, paler, its grain running
    # round, its corner rubbed off by the hand)
    edge = np.array((0.93, 0.78, 0.55), np.float32) * (0.95 + 0.05 * np.sin(way * 23 + i) * np.sin(way * 7 + 2.0 * i))[..., None] * (1 - 0.09 * smooth(0.0, 1.0, np.abs(np.sin(d * 150))))[..., None]
    a = a * (1 - 0.1 * smooth(0.6, 0.9, d))[..., None]
    a = np.where((d > 0.912)[..., None], edge, a)
    a = a * (1 - 0.5 * np.exp(-((d - 0.905) / 0.011) ** 2))[..., None] * (1 + 0.13 * np.exp(-((d - 0.872) / 0.013) ** 2))[..., None] * (1 - 0.3 * smooth(0.965, 1.0, d))[..., None]
    r, c = i // 3, i % 3
    pg.put(f"top{i}", 2 + c * 128, 2 + r * 128, np.clip(a, 0, 1))
band = grain_wood(56, 500, HI, LO, LN, up=False, close=3.4) * 0.93
# (its lap: the end of the bent strip laid over its beginning, sewn with cherry bark: two rows of stitches either side of the edge)
bv, bu = np.mgrid[0:56, 0:500].astype(np.float32)
band = band * (1 - 0.45 * np.exp(-((bu - 150) / 1.1) ** 2))[..., None] * (1 + 0.1 * np.exp(-((bu - 153) / 1.4) ** 2))[..., None]
for sx_ in (138, 144):
    for sy_ in range(6, 52, 9):
        k = smooth(1.0, 0.35, np.maximum(np.abs(bu - sx_ - (bv - sy_) * 0.12) / 1.7, np.abs(bv - sy_ - (4.5 if sx_ == 144 else 0)) / 3.6))
        band = mix(band, np.array((0.36, 0.16, 0.09), np.float32), k * 0.92)
pg.put("band", 2, 388, np.clip(band, 0, 1))
inn = grain_wood(40, 300, HI, LO, LN, up=False, close=3.0) * 0.66
pg.put("in", 2, 450, np.clip(inn, 0, 1))
pg.put("rim", 310, 450, np.ones((40, 60, 3), np.float32) * np.array((0.74, 0.54, 0.31), np.float32))
pg.put("under", 388, 4, np.clip(grain_wood(110, 110, HI, LO, LN, up=False, close=6.0) * 0.6, 0, 1))
W_ = pbr("LidWood", (1, 1, 1), tex=image("lids_atlas", pg.a), rough=0.6)
B_ = pbr("LidBrass", (0.485, 0.254, 0.042), rough=0.35, metal=0.9)
MATS = [W_, B_]

parts, SPOTS = [], []
for i, (key, sx, rin, under, deep, tool) in enumerate(LIDS):
    r = rin + WALL
    if tool:
        # (as wide as the handle where it goes through the top, and a little; no further in than it needs)
        a, b = section(tool, under + 0.001), section(tool, under + THICK - 0.001)
        x0, x1 = min(a[0], b[0]) - sx - 0.0035, max(a[1], b[1]) - sx + 0.0035
        end = max(a[3], b[3]) + 0.003
    else:
        x0, x1, end = -0.0095, 0.0095, -rin * 0.45
    # the outline, from the notch's right lip round by the front to its left: (x, z), its far side (-z) where the notch opens
    half, xm = (x1 - x0) / 2, (x0 + x1) / 2

    def ring(rad, grow):
        """the cap's outline at a radius, the notch `grow` wider (less: narrower) all round"""
        h = half + grow
        a1, a0 = math.asin(max(-1, min(1, (xm + h) / rad))), math.asin(max(-1, min(1, (xm - h) / rad)))
        out = []
        for k in range(N + 1):
            t = a1 + (2 * math.pi - a1 + a0) * k / N       # (0: the far side, going round by its right)
            p = [rad * math.sin(t), -rad * math.cos(t)]
            if key == "salt":
                q = np.array((p[0] + sx - HOLDER[0], p[1] - HOLDER[1]))
                need = HOLDER[2] - (rad - r)
                if np.hypot(*q) < need:
                    # (pushed out of the holder's way, straight along the ledge)
                    p[0] = HOLDER[0] - sx + math.sqrt(max(0.0, need * need - q[1] * q[1]))
            out.append((p[0], p[1]))
        # (round the notch's end)
        out += [(xm - h, end - half * 0.8), (xm - h * 0.6, end + grow), (xm + h * 0.6, end + grow), (xm + h, end - half * 0.8)]
        return out
    big, small = ring(r, 0.0), ring(rin, WALL * 0.6)
    n = len(big)
    s = Shape()
    uv_top = lambda p, i=i, r=r: pg.uv(f"top{i}", 0.5 + 0.49 * p[0] / r, 0.5 - 0.49 * p[1] / r)  # noqa: E731
    uv_un = lambda p, r=r: pg.uv("under", 0.5 + 0.49 * p[0] / r, 0.5 - 0.49 * p[1] / r)  # noqa: E731
    from mathutils import Vector as V_

    def fan(outline, y, up, uv):
        for tri in tessellate_polygon([[V_((p[0], p[1], 0)) for p in outline]]):
            q = [outline[t] for t in tri]
            area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])
            # (seen from above, z toward one: counter-clockwise is a negative area here)
            if (area > 0) == up:
                q = q[::-1]
            s.face([(p[0], y, p[1]) for p in q], [uv(p) for p in q])
    fan(big, THICK, True, uv_top)
    fan(small, 0.0, False, uv_un)
    # (how far round the outline each point is, for the bent wood's grain)
    L = [0.0]
    for k in range(n):
        a, b = big[k], big[(k + 1) % n]
        L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))

    def out_n(k):
        a, b, c = big[k - 1], big[k], big[(k + 1) % n]
        if N < k:
            return None
        l_ = math.hypot(*b)
        return (b[0] / l_, 0.0, b[1] / l_) if key != "salt" else None
    for k in range(n):
        a, b, c, d = big[k], big[(k + 1) % n], small[(k + 1) % n], small[k]
        u0, u1 = L[k] / L[-1], L[k + 1] / L[-1]
        na, nb = out_n(k), out_n((k + 1) % n)
        rnd = na is not None and nb is not None and k < N
        s.face([(b[0], -deep, b[1]), (a[0], -deep, a[1]), (a[0], THICK, a[1]), (b[0], THICK, b[1])],
               [pg.uv("band", u1, 0.0), pg.uv("band", u0, 0.0), pg.uv("band", u0, 1.0), pg.uv("band", u1, 1.0)], [nb, na, na, nb] if rnd else None)
        s.face([(d[0], -deep, d[1]), (c[0], -deep, c[1]), (c[0], 0.0, c[1]), (d[0], 0.0, d[1])],
               [pg.uv("in", u0, 0.0), pg.uv("in", u1, 0.0), pg.uv("in", u1, 1.0), pg.uv("in", u0, 1.0)])
        s.face([(a[0], -deep, a[1]), (b[0], -deep, b[1]), (c[0], -deep, c[1]), (d[0], -deep, d[1])], [pg.uv("rim", 0.5, 0.5)] * 4)
    lid = s.make(f"Lid{i}", MATS)
    parts.append(lid)
    # (hung: its band's inside on the tongue, its top to the cook: its middle so far under the tongue, its top so far out from the ledge's front)
    hung = TONGUE_Y + TONGUE_T / 2 - rin
    SPOTS.append((key, round(sx, 4), round(under, 4), round(hung, 4), round(0.1025 + deep, 4), round(r, 4), round(float(end), 4), round(float(xm), 4), round(float(half), 4)))

s = Shape()
for i, (key, sx, rin, under, deep, tool) in enumerate(LIDS):
    w = min(0.05, rin * 0.72)
    # (a brass strip screwed up under the board's front, coming out past its lip: the cap's band hangs on it, nothing of it over that)
    y, z1 = TONGUE_Y, 0.1025 + min(deep, 0.05) - 0.008
    s.box((sx, y, (0.06 + z1) / 2), (w, TONGUE_T, z1 - 0.06), lambda k, a, b: (0.5, 0.5), mat=1)
tong = s.make("LedgeTongues", MATS)
parts.append(tong)
print("LIDS", SPOTS)
print("LID_TRIS", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}, "all", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons))
root = bpy.data.objects.new("LedgeLids", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root

if PREVIEW:
    seen = []
    for name, (ps, ts) in ROW.items():
        me = bpy.data.meshes.new("p_" + name)
        me.from_pydata([P(*p) for p in ps], [], [t[0] for t in ts])
        mats = []
        for _, _, m in ts:
            if m not in mats:
                mats.append(m)
                me.materials.append(m)
        uvl = me.uv_layers.new(name="UVMap").data
        for f, (_, uv, m) in zip(me.polygons, ts):
            f.material_index = mats.index(m)
            for li, q in zip(f.loop_indices, uv):
                uvl[li].uv = q
        ob = bpy.data.objects.new("p_" + name, me)
        bpy.context.collection.objects.link(ob)
        seen.append(ob)
    slab = bpy.data.objects.new("slab", bpy.data.meshes.new("slab"))
    bpy.context.collection.objects.link(slab)
    slab.data.from_pydata([P(*q) for q in ((-1.2, -TOP, 0.9), (1.2, -TOP, 0.9), (1.2, -TOP, -0.1), (-1.2, -TOP, -0.1), (-1.2, 0, -0.1), (1.2, 0, -0.1), (1.2, 0, -0.5), (-1.2, 0, -0.5))], [], [(0, 1, 2, 3), (4, 5, 6, 7), (3, 2, 5, 4)])
    sm = bpy.data.materials.new("slab")
    sm.use_nodes = True
    sm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.32, 0.16, 0.08, 1)
    slab.data.materials.append(sm)
    seen.append(slab)
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 3.0
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.3, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.72, 0.68, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.7
    sc = bpy.context.scene
    sc.world = world
    sc.view_settings.view_transform = "Standard"
    for e_ in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = e_
            break
        except TypeError:
            continue
    sc.render.resolution_x, sc.render.resolution_y = 1200, 560
    k = 0
    for on in (True, False):
        for o, (key, sx, under, hung, out, r, *_r) in zip(parts, SPOTS):
            o.rotation_mode = "XYZ"
            o.location = P(sx, under, 0) if on else P(sx, hung, out)
            o.rotation_euler = (0, 0, 0) if on else (math.pi / 2, 0, 0)
        for at_, to_, lens in (((-1.0, 1.7, 1.9), (0, 0.0, 0.0), 50), ((0.25, 0.7, 1.5), (0.1, 0.0, 0.0), 38), ((-0.55, 0.38, 0.55), (-0.35, 0.05, 0), 38)):
            cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
            bpy.context.collection.objects.link(cam)
            cam.data.lens = lens
            cam.location = P(*at_)
            cam.rotation_euler = (P(*to_) - P(*at_)).to_track_quat("-Z", "Y").to_euler()
            sc.camera = cam
            sc.render.filepath = PREVIEW.replace(".png", f"{k}.png")
            bpy.ops.render.render(write_still=True)
            k += 1
    for o in seen:
        bpy.data.objects.remove(o)
for o, (key, sx, under, hung, out, r, *_r) in zip(parts, SPOTS):
    o.rotation_euler = (0, 0, 0)
    o.location = P(sx, under, 0)
for c in [o for o in bpy.data.objects if o.type in ("CAMERA", "LIGHT")]:
    bpy.data.objects.remove(c)
# (none of what was looked at beside them kept with them)
bpy.data.orphans_purge(do_recursive=True)
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "ledgeLids.glb"), os.path.join(PROJECT, "blender", "ledgelids.blend"))
print("LIDS_DONE")
