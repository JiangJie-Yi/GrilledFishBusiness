"""Generate salt-grilled fish on skewers around a campfire ringed with stones.

Usage:
  blender -b --factory-startup --python blender/grilledfish.py -- <project_dir> [preview.png]

Outputs:
  <project_dir>/blender/grilledfish.blend
  <project_dir>/public/models/grilledFish.glb

The food itself is made by blender/food.py (items 1824 and 1831), each named by its menu id (src/data/menu.ts); here it's set round the
fire, on its net and in its ash. Flames, embers and the flicker light are animated in the web app.
"""
import math
import os
import random
import sys
import warnings

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402
from common import (active, apply_scale, bevel, cyl_uv, export_dish, fbm, finish, grid01, image, join, ladder_fill,  # noqa: E402
                    mix, pbr, seed, smooth, to_normal, vnoise)
import food  # noqa: E402
import foodkit  # noqa: E402
import foodloose  # noqa: E402

warnings.filterwarnings("ignore", category=DeprecationWarning)

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
seed(44)


def skip(draws):
    """(item 1824) the shared random numbers what was made here before took (the old foods and their pictures; food.py's take none of them)
    are passed over, so what's made after comes out as it was"""
    common.rng.bit_generator.advance(draws)


STONE_R = 0.9
STICK_FOOT_R = 0.74        # planted inside the stones (clear of them, so no stick runs through a stone)…
STICK_TOP_R = 0.42        # …and every one leaning in over the coals
STICK_TOP_Z = 1.15


# =====================================================================
# Textures
# =====================================================================

TEX = {}

# log bark (u: around, v: along), partly charred
N = 512
ridges = vnoise(N, 48, 3) * 0.7 + vnoise(N, 96, 6) * 0.3
bark = mix((0.17, 0.10, 0.06), (0.36, 0.25, 0.15), ridges)
char = smooth(0.45, 0.7, fbm(N, 4, 4))
TEX["bark"] = image("T_Bark", mix(bark, (0.035, 0.03, 0.028), char * 0.9))

# split bamboo for the skewers (u: around, v: along): fine lengthwise fibres, darker streaks, a couple of nodes
N = 256
u, v = grid01(N)
fibres = vnoise(N, 90, 3) * 0.6 + vnoise(N, 40, 2) * 0.4
bamboo = mix((0.66, 0.5, 0.28), (0.88, 0.75, 0.5), fibres)
bamboo = mix(bamboo, (0.5, 0.36, 0.18), smooth(0.72, 0.9, vnoise(N, 24, 6)) * 0.6)
for node in (0.33, 0.71):
    bamboo = mix(bamboo, (0.48, 0.34, 0.17), smooth(0.012, 0.0, np.abs(v - node)) * 0.8)
TEX["bamboo"] = image("T_Bamboo", bamboo)

# glowing charcoal: dark lumps with hot cracks (emission map)
N = 256
cracks = 1 - smooth(0.0, 0.05, np.abs(fbm(N, 6, 6) - 0.5))
hot = np.clip(cracks + smooth(0.6, 0.9, fbm(N, 3, 3)) * 0.6, 0, 1)
TEX["ember"] = image("T_Ember", mix((0.05, 0.04, 0.035), (0.12, 0.08, 0.06), fbm(N, 16, 16)))
TEX["ember_e"] = image("T_Ember_E", mix((0, 0, 0), (1.0, 0.36, 0.06), hot))
TEX["ember_n"] = image("T_Ember_N", to_normal(-cracks + fbm(N, 16, 16) * 0.4, 2.5), data=True)

# stones: weathered field rock (granite / andesite) as it looks close up. A warm-grey ground mottled browner in
# places; the speckle of its mineral grains (dark biotite and hornblende, pale feldspar, a few larger dark
# clusters); thin pale quartz veins wandering across; fine dark hairline cracks; small weathering pits; rusty
# iron stains; and pale ash dust settled into the hollows. The height for the normal map follows the same
# features: broad lumps, raised veins and grains, sunken cracks and pits.
N = 1024
warp = fbm(N, 4, 4)
lumps = fbm(N, 6, 6)
stone = mix((0.33, 0.33, 0.32), (0.55, 0.54, 0.51), lumps)
stone = mix(stone, (0.5, 0.44, 0.37), smooth(0.6, 0.85, fbm(N, 3, 3)) * 0.25)          # browner patches
stone = mix(stone, (0.3, 0.31, 0.31), smooth(0.6, 0.85, fbm(N, 2, 5)) * 0.3)           # cooler bands
# (the toon shading flattens the normal map into a few bands, so the detail has to be in the colour)
fine = vnoise(N, 300, 300) * 0.6 + vnoise(N, 600, 600) * 0.4
grain_dark = smooth(0.66, 0.76, fine)
grain_light = smooth(0.3, 0.22, fine)
mottle = fbm(N, 20, 20)
stone = mix(stone, stone * 0.86, smooth(0.45, 0.75, mottle) * 0.5)                   # soft weathering, no blotches
cluster = smooth(0.9, 0.95, vnoise(N, 260, 260)) * smooth(0.45, 0.65, fbm(N, 8, 8))
stone = mix(stone, (0.22, 0.21, 0.2), grain_dark * 0.45)
stone = mix(stone, (0.7, 0.68, 0.64), grain_light * 0.35)
stone = mix(stone, (0.14, 0.13, 0.12), cluster * 0.6)
vein = (smooth(0.006, 0.001, np.abs(fbm(N, 3, 2) + (warp - 0.5) * 0.25 - 0.5)) * smooth(0.35, 0.6, fbm(N, 2, 3)) +
        smooth(0.004, 0.0, np.abs(fbm(N, 2, 4) + (warp - 0.5) * 0.3 - 0.5)) * 0.5 * smooth(0.5, 0.7, fbm(N, 3, 2)))
vein = np.clip(vein, 0, 1)
stone = mix(stone, (0.7, 0.69, 0.65), vein * 0.45)
crack = np.clip(smooth(0.007, 0.001, np.abs(fbm(N, 6, 6) - 0.5)) * smooth(0.4, 0.55, fbm(N, 2, 2)) +
                smooth(0.005, 0.0, np.abs(fbm(N, 11, 11) - 0.5)) * smooth(0.55, 0.7, fbm(N, 3, 3)) * 0.8, 0, 1)
stone = mix(stone, (0.08, 0.07, 0.06), crack * 0.9)
pits = smooth(0.93, 0.96, vnoise(N, 220, 220))
stone = mix(stone, (0.17, 0.15, 0.13), pits * 0.8)
rust = smooth(0.66, 0.82, fbm(N, 4, 3)) * (0.6 + 0.4 * fbm(N, 16, 16))
stone = mix(stone, (0.5, 0.36, 0.24), rust * 0.22)
ash = smooth(0.62, 0.8, fbm(N, 12, 12)) * (1 - lumps) * 0.6 + pits * 0.3
stone = mix(stone, (0.72, 0.7, 0.67), np.clip(ash, 0, 1) * 0.4)
TEX["stone"] = image("T_Stone", stone)
height = (lumps * 0.7 + fbm(N, 24, 24) * 0.25 + fine * 0.1 + vein * 0.1 + cluster * 0.05
          - crack * 0.9 - pits * 0.5)
TEX["stone_n"] = image("T_Stone_N", to_normal(height, 9.0), data=True)

# fire-pit ground: sooty ash in the middle, packed dirt out past the stones, and an alpha edge that's
# wobbled by noise and fades out smoothly instead of ending in a hard circle
N = 512
u, v = grid01(N)
rad = np.sqrt((u - 0.5) ** 2 + (v - 0.5) ** 2) * 2       # 0 centre .. 1 disc edge
wobble = (fbm(N, 6, 6) - 0.5) * 0.18
dirt = mix((0.32, 0.23, 0.15), (0.45, 0.34, 0.23), fbm(N, 10, 10))
dirt = mix(dirt, (0.25, 0.18, 0.12), (vnoise(N, 90, 90) > 0.8).astype(np.float32) * 0.5)   # pebbles and grit
# inside the stones the whole floor is a thick bed of coarse white salt: faint grain and drifts in it,
# and only a light grey dusting of ash right under the coals
grit = vnoise(N, 260, 260)
salt = mix((0.86, 0.86, 0.84), (0.98, 0.98, 0.96), np.clip(grit * 0.6 + fbm(N, 12, 12) * 0.5, 0, 1))
salt = mix(salt, (0.72, 0.71, 0.69), smooth(0.2, 0.05, rad) * 0.35)
# (the coarse grains painted in, rather than modelled one by one: bright crystal flecks catching the light, each with a soft grey
# shadow just under it, scattered thick over the whole bed)
flecks = (vnoise(N, 420, 420) > 0.78).astype(np.float32)
fleck_shadow = (np.roll(np.roll(flecks, 2, axis=0), -1, axis=1) * (1 - flecks))
salt = mix(salt, (0.62, 0.62, 0.6), fleck_shadow * 0.55)
salt = mix(salt, (1.0, 1.0, 0.99), flecks * 0.9)
# (the hearth is square (囲炉裏): the salt laid square across it, a margin of grey ash out to the frame, wobbling a little; no fade, the
# frame closes it)
sqd = np.maximum(np.abs(u - 0.5), np.abs(v - 0.5)) * 2
ash = mix((0.4, 0.38, 0.36), (0.55, 0.53, 0.5), fbm(N, 14, 14))
ground = mix(salt, ash, smooth(0.57, 0.66, sqd + wobble * 0.15))
alpha = np.ones_like(sqd)
TEX["pit"] = image("T_FirePit", ground, alpha=alpha)
TEX["pit_n"] = image("T_FirePit_N", to_normal(fbm(N, 24, 24) * 0.4 + grit * 0.3 + flecks * 0.6, 2.2), data=True)

skip(242745)

# binchotan: grey-white crust with fine lengthwise ridges and dark cracks
N = 256
u, v = grid01(N)
ridges = vnoise(N, 40, 4)
binchotan = mix((0.08, 0.075, 0.07), (0.22, 0.21, 0.2), ridges)    # mostly black, a little grey ash
binchotan = mix(binchotan, (0.08, 0.07, 0.07), smooth(0.03, 0.0, np.abs(fbm(N, 3, 8) - 0.5)))
TEX["binchotan"] = image("T_Binchotan", binchotan)


# =====================================================================
# Materials
# =====================================================================

M = {
    "ember": pbr("Ember", tex=TEX["ember"], nrm=TEX["ember_n"], rough=0.9, emit_tex=TEX["ember_e"], emit_strength=6.0),
    "stone": pbr("Stone", tex=TEX["stone"], nrm=TEX["stone_n"], rough=0.8),
    "pit": pbr("FirePit", tex=TEX["pit"], nrm=TEX["pit_n"], rough=0.95, blend=True),
    "stick": pbr("BambooSkewer", (0.3, 0.31, 0.33), rough=0.35, metal=0.85),
    "salt": pbr("SaltCrust", (0.97, 0.97, 0.95), rough=0.8),
    "binchotan": pbr("Binchotan", tex=TEX["binchotan"], rough=0.9),
    "dirt": pbr("Dirt", (0.3, 0.22, 0.15), rough=0.95),
}

skip(272531)

# the salt pot: a little glazed stoneware pot of coarse salt
M["pot"] = pbr("SaltPotGlaze", (0.035, 0.06, 0.15), rough=0.25, coat=0.4)
M["pot_clay"] = pbr("SaltPotClay", (0.62, 0.5, 0.38), rough=0.8)


def centre_origin(o, at=(0.0, 0.0, 0.0)):
    """Put a joined object's origin at `at` (the web app scales the charcoal heap about the fire's centre)."""
    bpy.context.scene.cursor.location = at
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    # bake rotation and scale in too (a join keeps its first piece's, so the web app can scale it from 1)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.context.scene.cursor.location = (0, 0, 0)
    return o


# =====================================================================
# Fire pit: ash, logs, charcoal, stone ring
# =====================================================================

# ground disc reaching well past the stone ring; its texture fades the edge out (see T_FirePit)
PIT_R = 1.55
SALT_R = 0.96
SALT_H = 0.07          # (a thick bed: the salt piled well up inside the stones, full out toward them)
# the hearth's frame (炉縁): its inner half-width and its bars' width and height
IRORI_IN = 0.8
IRORI_W = 0.13
IRORI_H = 0.15
# (an oblong hearth, longer along the table (x) than across it: the game's HEARTH_LONG. The frame is made that shape here, its bars all as
# wide as each other, rather than stretched in the game: stretched, its bars along the table came out wider than the others and the corner
# caps lopsided (the owner's: symmetric). Its outside as long as the stretched one was; its bed still stretched in the game)
IRORI_LONG = 1.15
IRORI_IX = (IRORI_IN + IRORI_W) * IRORI_LONG - IRORI_W


def salt_height(x, y):
    """The salt is piled thick inside the stones, rising gently toward the middle like a low hill."""
    r = math.hypot(x, y) / SALT_R
    if r >= 1:
        return 0.0
    return SALT_H * (1 - r * r) ** 0.9 + 0.004 * math.sin(x * 23 + y * 7) * math.sin(y * 19 - x * 5) * (1 - r)


# a square grid, just fine enough for the salt to mound up gently in the middle (smooth-shaded; its grain is all in the texture), reaching
# in under the hearth's frame (the game draws it 0.9 the size)
BED_HALF = (IRORI_IN + 0.04) / 0.9
bm = bmesh.new()
uv = bm.loops.layers.uv.verify()
NG = 14
grid = [[bm.verts.new((BED_HALF * (2 * i / NG - 1), BED_HALF * (2 * j / NG - 1),
                       0.004 + salt_height(BED_HALF * (2 * i / NG - 1), BED_HALF * (2 * j / NG - 1)))) for j in range(NG + 1)]
        for i in range(NG + 1)]
for i in range(NG):
    for j in range(NG):
        f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
        for l in f.loops:
            l[uv].uv = (l.vert.co.x / (2 * PIT_R) + 0.5, l.vert.co.y / (2 * PIT_R) + 0.5)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("FirePit")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("FirePit", me)
bpy.context.collection.objects.link(o)
finish(o, "FirePit", M["pit"])

# binchotan (備長炭) charcoal fire, the Japanese way: long thin sticks of white charcoal heaped into a low mound,
# ash-grey on the outside and glowing through the cracks. Sizes and angles vary stick to stick.
def charcoal_tube(radius, inner, length):
    """A length of charcoal along local Z, solid or (inner > 0) bored hollow down the middle like 中空炭."""
    seg = 9
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    wob = [random.uniform(0.85, 1.12) for _ in range(seg)]          # split and cracked, never quite round
    def ring(r, z):
        return [bm.verts.new((r * wob[j] * math.cos(2 * math.pi * j / seg), r * wob[j] * math.sin(2 * math.pi * j / seg), z))
                for j in range(seg)]
    lo, hi = ring(radius, -length / 2), ring(radius, length / 2)
    walls = [(lo, hi, False)]
    if inner > 0:
        ilo, ihi = ring(inner, -length / 2), ring(inner, length / 2)
        walls.append((ilo, ihi, True))
    for a_, b_, flip in walls:
        for j in range(seg):
            jn = (j + 1) % seg
            q = (a_[j], a_[jn], b_[jn], b_[j])
            f = bm.faces.new(q[::-1] if flip else q)
            for l, (uu, vv) in zip(f.loops, ((j, 0), (j + 1, 0), (j + 1, 1), (j, 1))):
                l[uvl].uv = (uu / seg, vv)
    if inner > 0:
        # the ends are rings round the hollow core
        for outer, inn, flip in ((lo, ilo, True), (hi, ihi, False)):
            for j in range(seg):
                jn = (j + 1) % seg
                q = (outer[j], outer[jn], inn[jn], inn[j])
                bm.faces.new(q[::-1] if flip else q)
    else:
        bm.faces.new(lo[::-1])
        bm.faces.new(hi)
    me = bpy.data.meshes.new("Binchotan")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("Binchotan", me)
    bpy.context.collection.objects.link(o)
    return o


sticks = []
for i in range(24):
    # (the hearth is square, and the charcoal laid in it a square bed: the sticks side by side along one side or the other, crossing
    # layer on layer, the middle heaped highest)
    sx_, sy_ = random.uniform(-0.3, 0.3), random.uniform(-0.3, 0.3)
    a = math.atan2(sy_, sx_)
    r = max(abs(sx_), abs(sy_)) * 0.34 / 0.3
    length = random.uniform(0.2, 0.4)
    radius = random.uniform(0.03, 0.05)
    lift = max(0.0, 0.12 * (1 - r / 0.4)) * random.uniform(0.4, 1.0)     # mounded in the middle
    # big chunky lengths, some of them hollow down the middle
    o = charcoal_tube(radius, radius * random.uniform(0.35, 0.5) if random.random() < 0.4 else 0.0, length)
    o.location = (sx_, sy_, radius + lift + salt_height(sx_, sy_))
    o.rotation_euler = (math.radians(90) + random.uniform(-0.2, 0.2), 0, (i % 2) * math.pi / 2 + random.uniform(-0.08, 0.08))
    # the ones down in the middle of the heap glow; the outer ones are grey white charcoal
    sticks.append(finish(o, "Binchotan", M["ember"] if r < 0.12 or random.random() < 0.15 else M["binchotan"],
                         smooth_shade=False))
centre_origin(join(sticks, "BinchotanHeap"))

# (the coarse salt's grains are painted into the bed's texture: T_FirePit, its flecks)


# a thick bed of glowing charcoal, heaped higher in the middle; joined into one mesh to keep draw calls low
coals = []
for _ in range(30):
    # (over the same square bed)
    cx_, cy_ = random.uniform(-0.4, 0.4), random.uniform(-0.4, 0.4)
    r = max(abs(cx_), abs(cy_)) * 0.44 / 0.4
    s = random.uniform(0.05, 0.1)
    heap = max(0.0, 0.08 * (1 - r / 0.44)) * random.uniform(0.3, 1.0)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1,
                                          location=(cx_, cy_, s * 0.45 + heap + salt_height(cx_, cy_)),
                                          rotation=(random.uniform(0, 3), random.uniform(0, 3), random.uniform(0, 3)))
    o = active()
    o.scale = (s * random.uniform(0.8, 1.3), s * random.uniform(0.8, 1.3), s * random.uniform(0.6, 0.9))
    coals.append(finish(o, "Coal", M["ember"], smooth_shade=False))
centre_origin(join(coals, "Charcoal"))

# a tight ring of mixed big and small stones: pick a half-width for each (along the ring, local Y),
# then space them by those widths so neighbours touch whatever their size
sizes = []
while sum(sizes) * 2 < 2 * math.pi * STONE_R:
    big = len(sizes) % 3 != 1 and random.random() < 0.7      # mostly big, with smaller ones tucked between
    sizes.append(random.uniform(0.2, 0.25) if big else random.uniform(0.11, 0.14))
fit = 2 * math.pi * STONE_R / (sum(sizes) * 2) * 1.22          # scale to close the ring, packed shoulder to shoulder
a = 0.0
for i, half in enumerate(sizes):
    half *= fit
    a += half / STONE_R
    k = half / 0.18                                             # overall size relative to a typical stone
    # stagger in and out of the ring a little so it doesn't look laid with a compass
    r = STONE_R + (0.02 if i % 2 else -0.015) + random.uniform(-0.012, 0.012) + (1 - k) * 0.015
    # river-stone ovals: long along the ring, narrower across it, and fairly flat
    # stone slabs stood on end and driven into the ground round the fire: thin across the ring, wide along it,
    # taller than they're thick, each leaning a little in or out, all broken rock with hard edges
    sx, sy, sz = half * random.uniform(0.3, 0.42), half, half * random.uniform(0.95, 1.35)
    oval = False
    loc = (r * math.cos(a), r * math.sin(a), sz * 0.3)          # driven well into the ground, so they stand firm
    rot = (random.uniform(-0.06, 0.06), random.uniform(-0.14, 0.14), a + random.uniform(-0.12, 0.12))
    if oval:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=24, ring_count=12, location=loc, rotation=rot)
    else:
        # (enough vertices for the scorch painted on below to have a ragged edge)
        bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=3, location=loc, rotation=rot)
    a += half / STONE_R
    o = active()
    bm = bmesh.new()
    bm.from_mesh(o.data)
    if oval:
        for vtx in bm.verts:
            vtx.co *= random.uniform(0.97, 1.03)   # just enough to break the perfect ellipse
    else:
        # broken rock: a lumpy core sliced by a handful of random planes into flat faces and hard edges,
        # so every one comes out a different chunky shape
        for vtx in bm.verts:
            vtx.co *= random.uniform(0.88, 1.1)
        for _ in range(random.randint(4, 7)):
            nrm = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-0.3, 1))).normalized()
            cut = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                                         plane_co=nrm * random.uniform(0.62, 0.86), plane_no=nrm, clear_outer=True)
            rim = [e for e in cut["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
            if rim:
                bmesh.ops.holes_fill(bm, edges=rim, sides=0)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for vtx in bm.verts:
        if vtx.co.z < 0:
            vtx.co.z *= 0.6                    # flatter underneath, so it sits on the ground
    if not oval:
        # box-projected UVs, so the stone texture lies flat on every facet
        # (each stone its own patch of the rock, turned its own way, so no two show the same veins)
        uvl = bm.loops.layers.uv.verify()
        bm.normal_update()
        off = (random.random(), random.random())
        turn = random.uniform(0, math.pi)
        ct, st = math.cos(turn), math.sin(turn)
        for f in bm.faces:
            ax = max(range(3), key=lambda q: abs(f.normal[q]))
            for l in f.loops:
                c = l.vert.co
                pu, pv = ((c.y, c.z), (c.x, c.z), (c.x, c.y))[ax]
                l[uvl].uv = ((pu * ct - pv * st) * 0.5 + off[0], (pu * st + pv * ct) * 0.5 + off[1])
    # scorched by the fire on the side facing it (local -X points at the fire): sooted black, heaviest low down
    # where the flames lick and along the top edge where the smoke rolls over, in ragged patches; round the soot a
    # band of rock baked a rusty brown; the side away from the fire left its own grey
    col = bm.loops.layers.float_color.new("Col")
    ph = i * 1.7
    for vtx in bm.verts:
        x, y, z = vtx.co
        inward = float(smooth(-0.15, 0.75, np.float32(-x)))
        low = float(smooth(0.8, -0.3, np.float32(z)))
        crest = float(smooth(0.45, 0.85, np.float32(z))) * float(smooth(-0.3, 0.4, np.float32(-x)))
        ragged = (0.5 + 0.25 * math.sin(y * 11 + ph) * math.sin(z * 9 + ph * 0.7)
                  + 0.25 * math.sin(y * 23 - z * 17 + ph * 2.3))
        soot = min(1.0, max(0.0, inward * (0.35 + 0.75 * low) * (0.55 + 0.6 * ragged) + crest * 0.55 * ragged))
        soot = soot ** 0.8
        baked = max(0.0, min(1.0, inward * 1.3 - soot)) * 0.8   # the rusty fringe the soot didn't cover
        k = 1 - 0.9 * soot
        r, g, b = k, k * 0.96, k * 0.93
        r, g, b = r * (1 - baked * 0.25) + 0.62 * baked * 0.25, g * (1 - baked * 0.35) + 0.38 * baked * 0.35, \
            b * (1 - baked * 0.45) + 0.24 * baked * 0.45
        for l in vtx.link_loops:
            l[col] = (r, g, b, 1.0)
    bm.to_mesh(o.data)
    bm.free()
    attr = o.data.color_attributes["Col"]
    o.data.color_attributes.active_color = attr
    o.data.color_attributes.render_color_index = o.data.color_attributes.find("Col")
    # the slicing pares a rock down by about a sixth; scale back up so the ring still closes
    o.scale = (sx, sy, sz) if oval else (sx * 1.15, sy * 1.2, sz * 1.15)
    finish(o, "Stone", M["stone"], smooth_shade=oval)
# (the hearth is square now: its stones, the same ones, set round a square inside the frame (between the sticks' feet and it), evenly along
# its four sides, each turned square to its side with its sooted face still to the fire, a touch askew; smaller, a little flattened, as
# rough-cut blocks, sitting down into the salt)
STONE_SQ = IRORI_IN - 0.085
_st = sorted([o for o in bpy.data.objects if o.name.startswith("Stone")], key=lambda o: math.atan2(o.location.y, o.location.x))
# (as many again as the square's sides need to be closed shoulder to shoulder all the way round, corners and all: copies of the ring's,
# each its own shape again, turned over and stretched a little differently)
_per = 8 * STONE_SQ
_want = int(_per / 0.16) + 1
for _k in range(max(0, _want - len(_st))):
    src = _st[_k % len(_st)]
    c = src.copy()
    c.data = src.data.copy()
    bpy.context.collection.objects.link(c)
    c.scale = (src.scale.x * random.uniform(0.9, 1.1), src.scale.y * random.uniform(0.85, 1.1), src.scale.z * random.uniform(0.85, 1.15))
    _st.append(c)
random.shuffle(_st)
for i, o in enumerate(_st):
    d = (i + random.uniform(0.35, 0.65)) / len(_st) * _per
    side, t = int(d // (2 * STONE_SQ)), d % (2 * STONE_SQ) - STONE_SQ
    # (the point along the square's side, and the way in from it)
    px, py, nx, ny = ((STONE_SQ, t, -1, 0), (-t, STONE_SQ, 0, -1), (-STONE_SQ, -t, 1, 0), (t, -STONE_SQ, 0, 1))[side]
    # (turned by the difference between where it faced on the ring and where it faces now: its turn on the ring is already in its shape)
    a0 = math.atan2(o.location.y, o.location.x)
    o.location.x, o.location.y = px, py
    o.location.z *= 0.5
    o.rotation_euler.z += math.atan2(-ny, -nx) - a0 + random.uniform(-0.12, 0.12)
    # (thickened across, so each is a squarish block rather than a slab on end)
    # (as wide along the side as the step to the next, so they close up; thick across, and low)
    o.scale = (o.scale.x * 1.3, _per / len(_st) / 2 / 0.8 * random.uniform(1.0, 1.12), min(o.scale.z * 0.45, 0.105 * random.uniform(0.85, 1.15)))
# (then each measured as it now stands, and any that reaches past the frame's inner edge moved in until it's clear by a hair)
bpy.context.view_layer.update()
for o in _st:
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    for ax in (0, 1):
        hi, lo = max(p[ax] for p in pts), min(p[ax] for p in pts)
        lim = IRORI_IN - 0.02
        if hi > lim:
            o.location[ax] -= hi - lim
        if lo < -lim:
            o.location[ax] += -lim - lo
# (the stones are set aside for now: the square frame holds the bed on its own; STONES = True brings them back)
STONES = False
if not STONES:
    for o in _st:
        bpy.data.objects.remove(o, do_unlink=True)
# ---- the hearth's frame (炉縁): four thick bars of dark keyaki, lacquered, round the square bed, their corners mitred, each a soft bevel;
# a brass plate wrapped over each corner (隅金具), a fine brass line inlaid round the inner edge
_ku, _kv = grid01(1024)
# (keyaki as a frame's bars are cut: quarter-sawn, the grain running straight down the bar in fine close lines, some darker and bolder,
# wavering a hair; a soft ripple of figure across it (the wood's flecks) and warm light-and-dark streaks along it, under the lacquer)
_kw = (fbm(1024, 1, 3, 4) - 0.5) * 0.02
_kline = np.sin((_kv + _kw) * 2 * np.pi * 70 + fbm(1024, 2, 40, 3) * 3)
_kline2 = np.sin((_kv + _kw * 1.3) * 2 * np.pi * 19 + 1.3)
_kcol = mix((0.42, 0.23, 0.11), (0.3, 0.15, 0.07), smooth(-0.2, 0.9, _kline2) * 0.55)
_kcol = mix(_kcol, (0.17, 0.08, 0.035), smooth(0.55, 0.95, _kline) * 0.45)
_kcol = mix(_kcol, (0.52, 0.31, 0.16), smooth(0.6, 0.9, fbm(1024, 14, 3, 3)) * 0.18)
_kcol = mix(_kcol, (0.2, 0.1, 0.05), smooth(0.55, 0.85, fbm(1024, 3, 1, 3)) * 0.25)
M["robuchi"] = pbr("Robuchi", tex=image("T_Robuchi", _kcol), rough=0.28, coat=0.7)


def brass_pattern(n=512):
    """The pattern pressed into the brass (the owner's, after their reference: 七宝 coins, each a disc of four petals round a concave
    square; between each two along a row a Chinese knot (盤長結), a square of cord turned on its point, crossed three ways each way, an ear
    at each of its four points; between them down a column a little four-petalled flower; fine rings of 七宝 linking them all; a dotted
    line down from knot to knot), as how deep it's pressed at each point (1 where the pattern is): one repeat, tiling."""
    u, v = grid01(n)
    px = 1.0 / n

    def soft(d):
        return np.clip(d / (1.2 * px) + 0.5, 0, 1).astype(np.float32)

    def wrap(a):
        return a - np.round(a)
    m = np.zeros((n, n), np.float32)
    # (the coins, at the repeat's corners: a disc, and in it four circles' overlap with it leaving the concave square)
    dx, dy = wrap(u), wrap(v)
    rc, hw = 0.28, 0.35
    b = (1 - hw * hw) / (math.sqrt(2) - 2 * hw)
    rho = b - hw
    petals = np.zeros_like(m)
    for cx, cy in ((b, 0), (-b, 0), (0, b), (0, -b)):
        petals = np.maximum(petals, soft(rho * rc - np.hypot(dx - cx * rc, dy - cy * rc)))
    m = np.maximum(m, np.minimum(soft(rc - np.hypot(dx, dy)), petals))
    # (the knots, halfway along the row)
    kx, ky = wrap(u - 0.5), wrap(v)
    pp, qq = (kx + ky) / math.sqrt(2), (kx - ky) / math.sqrt(2)
    a_, e_, w_ = 0.058, 0.026, 0.012
    cords = np.minimum.reduce([np.abs(np.abs(pp) - a_), np.abs(np.abs(pp) - a_ / 3), np.abs(np.abs(qq) - a_), np.abs(np.abs(qq) - a_ / 3)])
    knot = np.minimum(soft(a_ + w_ / 2 - np.maximum(np.abs(pp), np.abs(qq))), soft(w_ / 2 - cords))
    for sp in (-1, 1):
        for sq in (-1, 1):
            knot = np.maximum(knot, soft(w_ / 2 - np.abs(np.hypot(pp - sp * (a_ + e_ * 0.7), qq - sq * (a_ + e_ * 0.7)) - e_)))
    m = np.maximum(m, knot)
    # (the little flowers, halfway down the column: four petals on the diagonals)
    fx, fy = wrap(u), wrap(v - 0.5)
    for ang in (45, 135, 225, 315):
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        al, ac = fx * ca + fy * sa - 0.04, -fx * sa + fy * ca
        m = np.maximum(m, soft((1 - np.sqrt((al / 0.034) ** 2 + (ac / 0.017) ** 2)) * 0.017))
    # (the fine rings: round each coin and round each point between four, half the repeat across, through the knots and the flowers)
    for ox, oy in ((0.0, 0.0), (0.5, 0.5)):
        fu, fv = np.floor(u - ox), np.floor(v - oy)
        best = np.full((n, n), 9.0, np.float32)
        for i in (0, 1):
            for j in (0, 1):
                best = np.minimum(best, np.abs(np.hypot(u - ox - fu - i, v - oy - fv - j) - 0.5))
        m = np.maximum(m, soft(0.0055 - best))
    # (the dotted lines, down from knot to knot)
    du = wrap(u - 0.5)
    for vv in np.arange(0.2, 0.801, 0.04):
        m = np.maximum(m, soft(0.0065 - np.hypot(du, wrap(v - vv))))
    # (its walls eased a little, as a stamp's are)
    for _ in range(2):
        m = (m + np.roll(m, 1, 0) + np.roll(m, -1, 0) + np.roll(m, 1, 1) + np.roll(m, -1, 1)) / 5
    return m


# (the brass: polished, the pattern pressed into it, darker where it's pressed (the patina in its hollows; the game gives it its brass))
_bp = brass_pattern()
M["brass"] = pbr("RobuchiBrass", (0.78, 0.58, 0.26), tex=image("T_RobuchiBrass", np.repeat((1 - 0.28 * _bp)[..., None], 3, -1)),
                 nrm=image("N_RobuchiBrass", to_normal(1 - _bp, 3.2), data=True), rough=0.3, metal=1.0)
# (one repeat of it, in the model's units: four along each leg of a corner's cap)
BRASS_P = 0.065
# (the frame's inner faces, toward the fire: the same keyaki gone dark with the years' heat, blotched with soot and a few scorched patches
# near black, a little ash caught in the grain)
_soot = smooth(0.35, 0.8, fbm(1024, 5, 3, 4))
_char = smooth(0.62, 0.8, fbm(1024, 9, 5, 4))
_bcol = mix(_kcol, (0.2, 0.1, 0.05), np.full((1024, 1024), 0.35, np.float32))
_bcol = mix(_bcol, (0.09, 0.05, 0.03), _soot * 0.6)
_bcol = mix(_bcol, (0.03, 0.02, 0.015), _char * 0.85)
_bcol = mix(_bcol, (0.45, 0.42, 0.38), (vnoise(1024, 200, 60) > 0.9).astype(np.float32) * _soot * 0.35)
M["robuchi_burnt"] = pbr("RobuchiBurnt", tex=image("T_RobuchiBurnt", _bcol), rough=0.55, coat=0.3)
bars = []
IX_, IY_ = IRORI_IX, IRORI_IN
OX_, OY_ = IX_ + IRORI_W, IY_ + IRORI_W
# (each bar's plan, round the oblong from the near side: its outer edge, then its inner, its ends cut at 45° to meet the next's (the bars
# all as wide, so the mitres run corner to corner))
BAR_PLANS = [
    [(-OX_, -OY_), (OX_, -OY_), (IX_, -IY_), (-IX_, -IY_)],
    [(OX_, -OY_), (OX_, OY_), (IX_, IY_), (IX_, -IY_)],
    [(OX_, OY_), (-OX_, OY_), (-IX_, IY_), (IX_, IY_)],
    [(-OX_, OY_), (-OX_, -OY_), (-IX_, -IY_), (-IX_, IY_)],
]
# (item 379, docs/MODELING.md's 造型感: each bar's two long top edges rounded right over, the outer one ROUND_OUT, the inner one toward the
# fire ROUND_IN (they were all eased 1.2 cm, the mitres too); the mitres and the foot left square, so the rounds meet round each corner as a
# moulding's do; the normals hardened, the flat faces flat and the rounds smooth)
ROUND_OUT, ROUND_IN = 0.025, 0.035
# (item 843, the owner's 「灶台模型有調整嗎？」「我看有些模型的佈線很誇張」: each bar was a box with a bevel modifier on its two top edges, and
# at the mitres the bevel left fans, slivers and zero-area triangles (816 triangles, 71% of them slivers, scripts/topo-audit.mjs). Now swept
# from its section: the section's 12 points round it (the foot, up the outer face, the outer round in 4, across the top, the inner round in
# 4, down the inner face), each run along the bar as one long quad, the ends cut on the 45° mitre (each point as far along as it is in from
# the outer face) and shut by a ladder across the section; smooth over the rounds, sharp at the corners. The grain along the bar, across it
# unrolled round the section, at one scale)
ROUND_SEG = 4


def bar_section():
    """the bar's section, (in from the outer face, up), round from the outer foot: the outer face, its round, the top, the inner round, the
    inner face, the foot"""
    pts = [(0.0, 0.0)]
    for i in range(ROUND_SEG + 1):
        a_ = (math.pi / 2) * i / ROUND_SEG
        pts.append((ROUND_OUT - ROUND_OUT * math.cos(a_), IRORI_H - ROUND_OUT + ROUND_OUT * math.sin(a_)))
    for i in range(ROUND_SEG + 1):
        a_ = (math.pi / 2) * i / ROUND_SEG
        pts.append((IRORI_W - ROUND_IN + ROUND_IN * math.sin(a_), IRORI_H - ROUND_IN + ROUND_IN * math.cos(a_)))
    pts.append((IRORI_W, 0.0))
    return pts


SECTION = bar_section()
for k in range(4):
    plan = BAR_PLANS[k]
    o0, o1 = Vector((*plan[0], 0)), Vector((*plan[1], 0))
    u_ = (o1 - o0).normalized()
    mid = (o0 + o1) / 2
    w_ = (Vector((*plan[3], 0)) - o0)
    w_ = (w_ - u_ * w_.dot(u_)).normalized()
    half = (o1 - o0).length / 2
    bm_ = bmesh.new()
    uvl_ = bm_.loops.layers.uv.new("UVMap")
    # (how far round the section each point is, for the grain across: unrolled)
    acc = [0.0]
    for i in range(1, len(SECTION)):
        acc.append(acc[-1] + math.dist(SECTION[i], SECTION[i - 1]))
    ends = []
    for e in (-1, 1):
        ends.append([bm_.verts.new(mid + u_ * (e * (half - d)) + w_ * d + Vector((0, 0, z))) for d, z in SECTION])
    n = len(SECTION)
    faces = []
    for i in range(n):
        j = (i + 1) % n
        f = bm_.faces.new((ends[0][i], ends[0][j], ends[1][j], ends[1][i]))
        for lp in f.loops:
            ii = ends[0].index(lp.vert) if lp.vert in ends[0] else ends[1].index(lp.vert)
            al = (lp.vert.co - mid).dot(u_)
            vv = acc[ii] if not (i == n - 1 and ii == 0) else acc[-1] + math.dist(SECTION[-1], SECTION[0])
            lp[uvl_].uv = (al * 0.7 + k * 0.31, vv * 0.7)
        faces.append(f)
    for ring in ends:
        for f in ladder_fill(bm_, ring):
            for lp in f.loops:
                d_ = (lp.vert.co - mid).dot(w_)
                lp[uvl_].uv = (d_ * 0.7 + k * 0.31, lp.vert.co.z * 0.7)
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    for f in bm_.faces:
        f.smooth = True
    me_ = bpy.data.meshes.new(f"Robuchi{k}")
    bm_.to_mesh(me_)
    bm_.free()
    o = bpy.data.objects.new(f"Robuchi{k}", me_)
    bpy.context.collection.objects.link(o)
    o = finish(o, f"Robuchi{k}", M["robuchi"])
    o.data.set_sharp_from_angle(angle=math.radians(35))
    # (its face toward the fire scorched)
    o.data.materials.append(M["robuchi_burnt"])
    for f in o.data.polygons:
        c = f.center
        toward = Vector((-c.x, -c.y, 0)).normalized()
        if abs(f.normal.z) < 0.5 and f.normal.dot(toward) > 0.6:
            f.material_index = 1
    bars.append(o)
# (the brass: a cap over each corner and a shoe round its foot, and a fine inlaid line round the inner edge's top)
# (each corner's cap symmetric about the corner, its inner edge a diagonal (the owner's: 対称, 斜辺): on the top a triangle, its legs along
# both outer edges, its long side cut on the slant (a bevel) passing just outside the inner corner; down both outer faces it comes as far
# as the cap does, its end cut on the same diagonal, 45° down toward the corner; round the foot a shoe the cap's mirror image (the owner's:
# top and bottom alike, the same thickness, on all four sides): as tall as the cap comes down, widest at the floor, its ends cut 45° up
# toward the corner, so each face reads the same upside down, the wood's band across its middle. A hair proud of the wood; the parts of
# each made as one solid swallowing the wood's corner (all of it but what shows is inside the wood). The pattern pressed into all of it:
# on the top turned to the corner's diagonal, a coin on the corner; down the faces upright, a coin halved round the corner's edge)
CAP_BT = 0.006
CAP_DOWN = FOOT_UP = 0.3     # (how far down the cap comes, and how far up the shoe, as shares of the frame's height: the same, the owner's)
CAP_LEG = 2 * IRORI_W + 2 * CAP_BT - 0.012
Z_TOP, Z_RIDGE, Z_CAP0, Z_FOOT = IRORI_H + CAP_BT, IRORI_H, IRORI_H * (1 - CAP_DOWN), IRORI_H * FOOT_UP


def hull_object(name, pts):
    """A convex solid round these points: its faces each one flat piece (the hull's triangles on a plane dissolved together)"""
    bm_ = bmesh.new()
    vs_ = [bm_.verts.new(q) for q in pts]
    res = bmesh.ops.convex_hull(bm_, input=vs_, use_existing_faces=False)
    # (each once: a point both inside and unused (one of two that fell together) was listed twice)
    bmesh.ops.delete(bm_, geom=list({g for g in res["geom_interior"] + res["geom_unused"] if isinstance(g, bmesh.types.BMVert)}), context="VERTS")
    bmesh.ops.dissolve_limit(bm_, angle_limit=math.radians(1), verts=bm_.verts[:], edges=bm_.edges[:])
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    me_ = bpy.data.meshes.new(name)
    bm_.to_mesh(me_); bm_.free()
    o = bpy.data.objects.new(name, me_)
    bpy.context.collection.objects.link(o)
    return o


for k in range(4):
    sx, sy = (1 if k in (1, 2) else -1), (1 if k >= 2 else -1)
    X0, Y0 = OX_ + CAP_BT, OY_ + CAP_BT

    def at(s_, t_, z_):
        # (s along the face across x from the corner's edge in, t along the other; both from the brass's outer faces)
        return (sx * (X0 - s_), sy * (Y0 - t_), z_)

    def end(z_):
        # (how far along each face the cap reaches at this height: as far all the way down, its end cut square (the owner's, 2026-11-11: flat,
        # not on the diagonal))
        return CAP_LEG

    def end_up(z_):
        # (and the shoe, the cap's mirror: widest at the floor, 45° up toward the corner)
        return CAP_LEG
    # (item 379: over the bars' rounded outer edge (ROUND_OUT) the cap rounds with it, CAP_BT out from the wood: the round's profile (in from
    # the cap's outer face, up) at the corner along the mitre, and at each leg's end where the slant of its long side, run on down over the
    # round, cuts it; under the round its ends square down the faces as they were. It had come up to a point at the corner and a thin blade
    # at each leg's end over the round)
    L_H = CAP_LEG - 2 * CAP_BT

    def hyp(z_):
        return L_H + (Z_TOP - z_) / (Z_TOP - Z_CAP0) * (CAP_LEG - L_H)
    R_ = ROUND_OUT + CAP_BT
    prof = [(CAP_BT + ROUND_OUT - R_ * math.cos(a_), IRORI_H - ROUND_OUT + R_ * math.sin(a_)) for a_ in [i_ * math.pi / 12 for i_ in range(7)]]
    cap_pts = [at(0, 0, Z_CAP0), at(end(Z_CAP0), 0, Z_CAP0), at(0, end(Z_CAP0), Z_CAP0), at(CAP_LEG, 0, prof[0][1]), at(0, CAP_LEG, prof[0][1])]
    for u_, z_ in prof:
        e_ = min(CAP_LEG, hyp(z_) - u_)
        cap_pts += [at(u_, u_, z_), at(e_, u_, z_), at(u_, e_, z_)]
    cap = hull_object(f"RobuchiCap{k}", cap_pts)
    shoe = hull_object(f"RobuchiShoe{k}", [at(0, 0, -0.001), at(end_up(-0.001), 0, -0.001), at(0, end_up(-0.001), -0.001),
                                           at(0, 0, Z_FOOT), at(end_up(Z_FOOT), 0, Z_FOOT), at(0, end_up(Z_FOOT), Z_FOOT)])
    bpy.ops.object.select_all(action="DESELECT")
    cap.select_set(True); shoe.select_set(True)
    bpy.context.view_layer.objects.active = cap
    bpy.ops.object.join()
    o = cap
    # (item 843: no 2.5 mm chamfer round its every edge any more: on the hull's many-sided faces it left a fan of flat slivers and
    # zero-area triangles at each corner (100 such in the frame, scripts/topo-audit.mjs), for an edge too small to see at the game's
    # distance; its faces flat, each cut in a ladder as it's exported)
    # (the pattern's place on it: see above. In the layer the bars' grain is in ("UVMap", the mesh's own: a bmesh's new layer is "Float2", and
    # joined the two were two layers, the brass's pattern left in the one not drawn))
    me_ = o.data
    uvl_ = me_.uv_layers.new(name="UVMap") if not me_.uv_layers else me_.uv_layers[0]
    for pg in me_.polygons:
        n_ = pg.normal
        zc = (Z_CAP0 + Z_TOP) / 2 if pg.center.z > IRORI_H / 2 else Z_FOOT / 2
        for li in pg.loop_indices:
            c = me_.vertices[me_.loops[li].vertex_index].co
            s_, t_ = X0 - sx * c.x, Y0 - sy * c.y
            # (the top flat by its diagonal; the faces down, and the round over onto them, upright, the round as if unrolled up from the face)
            if n_.z > 0.97:
                uv_ = ((s_ - t_) / (math.sqrt(2) * BRASS_P), (s_ + t_) / (math.sqrt(2) * BRASS_P))
            elif abs(n_.x) >= abs(n_.y):
                uv_ = (t_ / BRASS_P, (c.z - zc + (max(0.0, s_) if n_.z > 0.05 else 0.0)) / BRASS_P)
            else:
                uv_ = (s_ / BRASS_P, (c.z - zc + (max(0.0, t_) if n_.z > 0.05 else 0.0)) / BRASS_P)
            uvl_.data[li].uv = uv_
    # (shaded smooth over the round, its edges kept sharp elsewhere (the flats and their chamfers as they were))
    o = finish(o, f"RobuchiBrassCorner{k}", M["brass"], smooth_shade=True)
    o.data.set_sharp_from_angle(angle=math.radians(35))
    bars.append(o)
# (the line's own brass (item 955, the owner's 「也有奇怪金屬條紋」): the game gives it a satin finish of its own (scene/props/Dish.tsx), the
# corner caps' polish left as it was)
M["brassline"] = pbr("RobuchiBrassLine", (0.78, 0.58, 0.26), rough=0.34, metal=1.0)
BEAD_R, BEAD_SEG, BEAD_SINK = 0.003, 6, 0.001
for k in range(4):
    # (the inlaid line along each bar's inner edge: a half-round bead let into the top (item 955: a flat strip 6 mm by 3 polished like a
    # mirror caught the studio as one bright band down its middle, dark at its ends, a lit tube more than brass), its axis 1 mm under the
    # top's flat so it stands 2 mm proud, 5.7 mm across where it meets the wood; shaded smooth over its round, so the light runs along it
    # as a line; its ends a ladder across the half round (no fan); all of it on a flat of the pattern's repeat)
    along_x = k % 2 == 0
    sgn = -1 if k < 2 else 1
    # (on the top's flat, just past the inner round (item 379); it was 1.2 cm in from the inner edge)
    cx, cy = (0.0, sgn * (IY_ + ROUND_IN + 0.012)) if along_x else (sgn * (IX_ + ROUND_IN + 0.012), 0.0)
    half = IX_ if along_x else IY_
    cz = IRORI_H - BEAD_SINK
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = []
    for e in (-1, 1):
        ring = []
        for j in range(BEAD_SEG + 1):
            a = math.pi * j / BEAD_SEG
            off, up = BEAD_R * math.cos(a), BEAD_R * math.sin(a)
            ring.append(bm.verts.new((cx + e * half, cy + off, cz + up) if along_x else (cx + off, cy + e * half, cz + up)))
        rings.append(ring)
    faces = [bm.faces.new((rings[0][j], rings[0][j + 1], rings[1][j + 1], rings[1][j])) for j in range(BEAD_SEG)]
    for ring in rings:
        faces += ladder_fill(bm, ring)
    for f in faces:
        for l in f.loops:
            l[uvl].uv = (0.25, 0.25)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me_ = bpy.data.meshes.new(f"RobuchiBrassLine{k}")
    bm.to_mesh(me_)
    bm.free()
    o = bpy.data.objects.new(f"RobuchiBrassLine{k}", me_)
    bpy.context.collection.objects.link(o)
    o = finish(o, f"RobuchiBrassLine{k}", M["brassline"], smooth_shade=True)
    # (its two ends flat; the round smooth)
    o.data.set_sharp_from_angle(angle=math.radians(50))
    bars.append(o)
join(bars, "Robuchi")


# =====================================================================
# Skewers: each one is planted just inside the stones and leans over the fire.
# Items are modelled along local +X (the skewer axis), then placed on the stick.
# =====================================================================

STICK_SQ = 0.76           # (the hearth is square: the feet stand round it in a squared ring this far out, its corners rounded)
STICK_P = 4.0             # (how square the ring: a superellipse, |x|^p + |y|^p = r^p; straight rows along the sides, turning round each corner)


def ring_at(theta, sq=STICK_SQ):
    """The squared ring at parameter theta: the foot's place, and its way out (the ring's normal, so along the sides the skewers stand in
    parallel rows, and round the corners they turn, as round a circle, rather than leaning into each other)"""
    c, s_ = math.cos(theta), math.sin(theta)
    e = 2 / STICK_P
    x, y = sq * math.copysign(abs(c) ** e, c), sq * math.copysign(abs(s_) ** e, s_)
    n = Vector((math.copysign(abs(x) ** (STICK_P - 1), x), math.copysign(abs(y) ** (STICK_P - 1), y), 0))
    if n.length < 1e-9:
        n = Vector((c, s_, 0))
    return Vector((x, y, 0)), n.normalized()


def stick_frame(angle_deg, along, var=(0.0, 0.0, 0.0)):
    """Matrix for a point `along` (0 = foot, 1 = tip) on the skewer at ring parameter angle_deg (degrees).
    The skewers stand round the square hearth in a squared ring, each leaning straight in over the coals along the ring's normal.
    Local X runs up the stick, local Y points out of the fire, local Z completes the frame (across the row).
    `var` = (tip in/out offset, tip height offset, unused) so no two sticks are planted alike."""
    dr, dz, _ = var
    fxy, out = ring_at(math.radians(angle_deg))
    foot = Vector((fxy.x, fxy.y, salt_height(fxy.x, fxy.y) - 0.003))
    inward = fxy.dot(out) - STICK_TOP_R - dr
    txy = fxy - out * inward
    tip = Vector((txy.x, txy.y, STICK_TOP_Z + dz))
    x = (tip - foot).normalized()
    y = (out - x * out.dot(x)).normalized()
    z = x.cross(y)
    m = Matrix((x, y, z)).transposed().to_4x4()
    m.translation = foot.lerp(tip, along)
    return m, foot, tip


# the foils of the potatoes in the ash, each crushed and tinted a little differently (item 1824: in flat facets, foodloose's crinkles)
N = 256
for k, (tint, crushed) in enumerate((((0.84, 0.85, 0.88), 1.0), ((0.8, 0.8, 0.82), 1.15), ((0.86, 0.85, 0.83), 0.9))):
    n_map = foodkit.to_image(f"T_Foil{k}_N", np.round((foodloose.crinkles(N, 61 + k, crushed) * 0.5 + 0.5) * 255).astype(np.uint8), data=True)
    for prefix in ("Foil", "Wrapper"):
        m = pbr(f"{prefix}{k}", tint, nrm=n_map, rough=0.3, metal=1.0)
        m.use_backface_culling = False
        M[f"{prefix.lower()}{k}"] = m
skip(582935)


def salt_pot(angle_deg, r):
    """A little glazed pot of coarse salt standing just outside the stones; the web app makes it clickable."""
    a = math.radians(angle_deg)
    x, y = r * math.cos(a), r * math.sin(a)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.1, depth=0.13, location=(x, y, 0.065))
    pot = active()
    bm = bmesh.new()
    bm.from_mesh(pot.data)
    for vtx in bm.verts:
        t = (vtx.co.z + 0.065) / 0.13                   # 0 foot .. 1 lip
        k = 0.82 + 0.3 * math.sin(t * math.pi * 0.85)    # bellied, narrowing to the foot and the lip
        vtx.co.x *= k
        vtx.co.y *= k
    # open the top: the salt shows inside
    bm.normal_update()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z > 0.9], context="FACES")
    bm.to_mesh(pot.data)
    bm.free()
    s = pot.modifiers.new("Solidify", "SOLIDIFY")
    s.thickness = 0.012
    bevel(pot, 0.004, 2)
    finish(pot, "SaltPot", M["pot"])
    # unglazed foot ring
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.075, depth=0.014, location=(x, y, 0.007))
    foot = finish(active(), "SaltPotFoot", M["pot_clay"])
    # a heap of coarse salt filling it, rough with grains
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=24, ring_count=12, location=(x, y, 0.118))
    heap = active()
    heap.scale = (0.088, 0.088, 0.035)
    bm = bmesh.new()
    bm.from_mesh(heap.data)
    for vtx in bm.verts:
        vtx.co *= random.uniform(0.94, 1.06)
    bm.to_mesh(heap.data)
    bm.free()
    finish(heap, "SaltHeap", M["salt"], smooth_shade=False)
    return centre_origin(join([pot, foot, heap], "SaltPot"), (x, y, 0.0))


# (the salt pot now stands in the seasoning box with the others, below)


# ---------------------------------------------------------------------------------------------------------
# the sauces and toppings beside the salt; in the web app each is dragged onto a piece of food
M.update({
    "soy_pot": pbr("SoyPotGlaze", (0.16, 0.08, 0.04), rough=0.25, coat=0.4),
    "soy": pbr("SoySauce", (0.05, 0.02, 0.008), rough=0.08, coat=0.8),
    "milk_jar": pbr("MilkJarGlaze", (0.9, 0.88, 0.84), rough=0.3, coat=0.3),
    "milk": pbr("CondensedMilk", (0.97, 0.92, 0.78), rough=0.2, coat=0.5),
    "bowl_wood": pbr("PeanutBowlWood", tex=TEX["bark"], rough=0.6),
    "peanut": pbr("PeanutPowder", (0.8, 0.6, 0.36), rough=0.95),
    "spoon_wood": pbr("SpoonWood", (0.66, 0.48, 0.28), rough=0.55),
    "bristle": pbr("BrushBristle", (0.2, 0.11, 0.05), rough=0.7),
    "net": pbr("GrillNetWire", (0.13, 0.13, 0.14), rough=0.45, metal=0.8),
})


# ---- the seasoning pots: each turned on the wheel and glazed (the foot ring left bare, the lip rolled, the glaze thin and breaking over
# it, pooled deep inside, run in drips down the outside), its own glaze in its own picture; and what's in each, seen from above
def lathe(name, pts, seg=20, planar=0.0, split=None):
    """Spin a section (r, z) round the z axis into a mesh. A point on the axis isn't a pole all its ring gathers into (the owner's: a fan of
    triangles into a middle shades in a dark blotch): the ring next to it is closed across by a ladder of quads instead. Each loop gets u
    round it and v along the section by length; or, with `planar` the radius, u and v laid on from above (for a surface seen from overhead).
    Faces from the section's point `split` on get the second material."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    L = [0.0]
    for a, b in zip(pts, pts[1:]):
        L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    vs = [l_ / L[-1] for l_ in L]
    rings = []
    for (r, z) in pts:
        rings.append(None if r < 1e-6 else [bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z)) for k in range(seg)])

    def lay(f, uvs, i):
        f.material_index = 1 if split is not None and i >= split else 0
        for loop, t in zip(f.loops, uvs):
            loop[uvl].uv = (0.5 + loop.vert.co.x / (2 * planar), 0.5 + loop.vert.co.y / (2 * planar)) if planar else t
    for i in range(len(pts) - 1):
        A, B = rings[i], rings[i + 1]
        if A is None or B is None:
            # (the axis: the ring beside it closed by a ladder straight across)
            ring, at = (B, i + 1) if A is None else (A, i)
            if ring is None:
                continue
            order = list(reversed(ring)) if A is None else ring
            for f in ladder_fill(bm, order):
                lay(f, [(ring.index(lp.vert) / seg, vs[at]) for lp in f.loops], i)
            continue
        for k in range(seg):
            k2 = (k + 1) % seg
            u0, u1 = k / seg, (k + 1) / seg
            f = bm.faces.new((A[k], A[k2], B[k2], B[k]))
            lay(f, ((u0, vs[i]), (u1, vs[i]), (u1, vs[i + 1]), (u0, vs[i + 1])), i)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o, vs


def pot_section(radius, depth, belly):
    """A pot's section, as low as the owner's rule has it (a small thing 50 to 100 faces, round no more than 24 times, no fan into a middle):
    its foot's edge (the underside closed across it by a ladder), up its side where its belly starts, the top of its wall, its rolled lip,
    in over the lip and down to its floor's edge (the floor closed across by a ladder); and the indices along it of the foot ring's top, the
    lip's start, the inside's start and the floor's edge. Sixteen round: 98 faces."""
    W, LIP, HF = 0.0075, 0.0022, 0.009
    rf = radius * 0.6

    def body(t):
        return radius * (0.82 + belly * math.sin(t * math.pi * 0.85))
    # (the underside closed across a ring a little in from the foot's edge, a small rounding up to it, so the foot's normals turn smoothly:
    # straight from the underside to the wall, its ink line opened at the foot in two hooks)
    # (and a foot ring standing straight up a little from its edge before the wall goes out: without it the ink line round the narrow foot
    # folded over in two dark hooks)
    pts = [(0.0, 0.002), (rf - 0.003, 0.002), (rf, 0.0), (rf + 0.001, HF * 0.7)]
    i_foot = len(pts) - 1
    e = 1 - (1 - min(1.0, 0.3 / 0.32)) ** 2.4
    pts.append((rf + 0.002 + (body(0.3) - rf - 0.002) * e, HF + 0.3 * (depth - HF)))
    rr = body(1.0)
    pts.append((rr, depth - 0.003))
    # (over the lip's top and straight down inside to the floor's edge: what's in the pot hides the inside wall)
    i_lip = len(pts)
    pts.append((rr - W * 0.35, depth + 0.0016))
    i_in = i_lip
    r2 = pts[4][0] - W
    pts.append((r2 * 0.75, HF + W + 0.001))
    i_floor = len(pts) - 1
    pts.append((0.0, HF + W))
    return pts, i_foot, i_lip, i_in, i_floor


def pot_inner_r(radius, depth, belly, z):
    """how far out a pot's inside wall is at height z (so what's in it meets the wall): along the section's inside, from its rim down to its
    floor's edge, as pot_section has it"""
    pts, _, _, i_in, i_floor = pot_section(radius, depth, belly)
    (r1, z1), (r0, z0) = pts[i_in], pts[i_floor]
    t = min(1.0, max(0.0, (z - z0) / (z1 - z0)))
    return r0 + (r1 - r0) * t


def srgb(c):
    return np.array(c, np.float32)


GLAZES = {
    # (deep cobalt (瑠璃): thin and brown over the lip, pooled near black inside, runs down the side; a little iron speckle)
    "ruri": dict(glaze=(0.16, 0.23, 0.45), deep=(0.07, 0.1, 0.24), brk=(0.52, 0.4, 0.3), clay=(0.66, 0.53, 0.4), drips=7, speck=0.012),
    # (tenmoku: black-brown, rust where it thins over the lip, fine streaks of hare's fur running down)
    "tenmoku": dict(glaze=(0.2, 0.11, 0.06), deep=(0.09, 0.05, 0.03), brk=(0.62, 0.33, 0.13), clay=(0.56, 0.43, 0.32), drips=4, speck=0.004, fur=True),
    # (shino: thick milky white, warm blush where it thins, pinholes)
    "shino": dict(glaze=(0.95, 0.92, 0.86), deep=(0.88, 0.84, 0.77), brk=(0.9, 0.66, 0.48), clay=(0.74, 0.58, 0.44), drips=0, speck=0.006, blush=True),
    # (white porcelain painted in cobalt (染付): a line round the lip in and out, two round the floor's edge)
    "sometsuke": dict(glaze=(0.96, 0.96, 0.94), deep=(0.9, 0.91, 0.92), brk=(0.96, 0.96, 0.94), clay=(0.88, 0.84, 0.76), drips=0, speck=0.0, lines=True),
    # (turned wood, oiled: the rings round it, darker at the lip)
    "wood": dict(glaze=(0.6, 0.4, 0.23), deep=(0.45, 0.29, 0.15), brk=(0.4, 0.25, 0.13), clay=(0.6, 0.4, 0.23), drips=0, speck=0.0, wood=True),
}


def glaze_picture(name, look, vs, i_foot, i_lip, i_in, i_floor, seed_):
    """The pot's own picture over its (u round, v along the section) map: bare clay below the glaze's edge, the glaze over the rest"""
    g = GLAZES[look]
    r_ = np.random.default_rng(seed_)
    H, Wd = 128, 256
    u = np.tile((np.arange(Wd) + 0.5) / Wd, (H, 1))
    v = np.tile(((np.arange(H) + 0.5) / H)[:, None], (1, Wd))
    vf, vl0, vl1, vfl = vs[i_foot], vs[i_lip], vs[i_in], vs[i_floor]
    vlip = (vl0 + vl1) / 2
    mot = fbm(256, 4, 4, 4)[:H, :]
    col = mix(srgb(g["glaze"]), srgb(g["deep"]), smooth(0.35, 0.8, mot) * 0.35)
    # (deeper where it pools: inside toward the floor, and in the floor's hollow)
    col = mix(col, srgb(g["deep"]), smooth(vfl - 0.12, vfl + 0.04, v) * 0.75)
    # (where it thins over the lip, breaking to the clay's colour)
    col = mix(col, srgb(g["brk"]), np.exp(-((v - vlip) / max(0.006, (vl1 - vl0) * 0.35)) ** 2) * 0.85)
    # (its runs down the outside from the lip: a little darker, ending in a bead)
    vg = vf + 0.03
    for _ in range(g["drips"]):
        u0, w, end = r_.random(), 0.006 + 0.01 * r_.random(), vg + 0.04 + (vl0 - vg) * 0.6 * r_.random()
        du = np.abs((u - u0 + 0.5) % 1.0 - 0.5)
        run = smooth(w, w * 0.4, du) * smooth(end - 0.01, end + 0.01, v) * (v < vl0)
        bead = smooth(w * 1.6, w * 0.6, np.sqrt(du ** 2 + ((v - end) * 1.5) ** 2))
        col = mix(col, srgb(g["deep"]), np.clip(run * 0.45 + bead * 0.55, 0, 1) * (v < vl0))
    if g.get("fur"):
        fur = vnoise(256, 160, 6)[:H, :]
        col = mix(col, srgb(g["brk"]), smooth(0.62, 0.9, fur) * 0.35 * (v > vg) * (v < vl0))
    if g.get("blush"):
        bl = fbm(256, 3, 3, 3)[:H, :]
        col = mix(col, srgb(g["brk"]), smooth(0.62, 0.85, bl) * 0.45 * (v > vg))
    if g.get("wood"):
        rings = np.sin((v * 38 + fbm(256, 2, 6, 3)[:H, :] * 1.2) * 2 * math.pi)
        col = mix(col, srgb(g["deep"]), smooth(0.55, 0.95, rings) * 0.45)
    if g.get("lines"):
        blue = srgb((0.16, 0.27, 0.6))
        for c_, w_ in ((vl0 - 0.012, 0.004), (vl1 + 0.012, 0.004), (vfl - 0.02, 0.0035), (vfl - 0.035, 0.0025)):
            col = mix(col, blue, smooth(w_, w_ * 0.4, np.abs(v - c_)) * 0.9)
    if g["speck"]:
        sp = r_.random((H, Wd))
        col = mix(col, col * np.float32(0.45), (sp < g["speck"]).astype(np.float32) * 0.8 * (v > vg))
    # (the glaze's edge: a fat rolled line where it stopped, the clay bare and gritty below it)
    edge = np.exp(-((v - vg) / 0.008) ** 2)
    col = mix(col, srgb(g["deep"]), edge * 0.5 * (look != "wood"))
    clay = mix(srgb(g["clay"]), srgb(g["clay"]) * np.float32(0.8), (r_.random((H, Wd)) < 0.08).astype(np.float32))
    col = mix(col, clay, smooth(vg + 0.004, vg - 0.004, v) if look != "wood" else np.zeros_like(v))
    return image("T_" + name + "Glaze", np.clip(col, 0, 1))


FILLS = {
    # (coarse salt: white, its crystals catching the light, a grey grain here and there)
    "salt": dict(base=(0.95, 0.95, 0.93), specks=[((0.7, 0.71, 0.72), 0.05), ((1.0, 1.0, 1.0), 0.1)], bump=4.0),
    # (soy: near black, a soft window of light across it and its edge lit where it creeps up the wall)
    "soy": dict(base=(0.16, 0.08, 0.04), shine=(0.75, 0.6, 0.48), liquid=True),
    # (condensed milk: cream, glossy, a fold of it laid over itself)
    "milk": dict(base=(0.98, 0.93, 0.8), shine=(1.0, 1.0, 0.97), swirl=(0.88, 0.8, 0.62), liquid=True),
    "peanut": dict(base=(0.84, 0.64, 0.4), specks=[((0.66, 0.46, 0.25), 0.12), ((0.94, 0.8, 0.58), 0.1)], bump=2.0),
    "miso": dict(base=(0.66, 0.43, 0.2), swirl=(0.5, 0.3, 0.13), shine=(0.86, 0.66, 0.42), bump=3.0),
    "wasabi": dict(base=(0.58, 0.74, 0.34), specks=[((0.44, 0.6, 0.22), 0.18), ((0.76, 0.88, 0.52), 0.12)], bump=3.5),
    # (shichimi: the chilli's red, and the other six in it: black and white sesame, sansho green, orange peel, hemp, nori)
    "shichimi": dict(base=(0.78, 0.26, 0.1), specks=[((0.12, 0.08, 0.06), 0.05), ((0.95, 0.9, 0.78), 0.04), ((0.42, 0.55, 0.18), 0.04),
                                                      ((0.98, 0.6, 0.18), 0.05), ((0.55, 0.12, 0.05), 0.1)], bump=2.5),
    "yuzu": dict(base=(0.7, 0.74, 0.3), specks=[((0.38, 0.48, 0.12), 0.12), ((0.9, 0.86, 0.3), 0.08)], bump=2.5),
}


def fill_picture(kind, seed_):
    """What's in a pot, seen from above (laid on by `lathe(planar=...)`): its colour, its grains, its shine; and a bump for its grain"""
    f = FILLS[kind]
    r_ = np.random.default_rng(seed_)
    N_ = 128
    u, v = grid01(N_)
    x, y = u - 0.5, v - 0.5
    rad = np.sqrt(x * x + y * y) * 2
    col = np.broadcast_to(srgb(f["base"]), (N_, N_, 3)).copy()
    col = col * (0.94 + 0.1 * fbm(N_, 4, 4, 3))[..., None]
    h = np.zeros((N_, N_), np.float32)
    for c_, frac in f.get("specks", []):
        sp = r_.random((N_, N_)) < frac
        col[sp] = srgb(c_)
        h = h + sp.astype(np.float32) * (0.5 + 0.5 * r_.random((N_, N_)).astype(np.float32))
    if "swirl" in f:
        ang = np.arctan2(y, x)
        sw = np.sin(ang * 1 + rad * 9.0)
        col = mix(col, srgb(f["swirl"]), smooth(0.7, 0.95, sw) * 0.6)
        h = h + smooth(0.5, 1.0, sw) * 0.8
    if "shine" in f:
        # (a window of light on it, from the upper left, and the edge where it meets the wall lit)
        win = np.exp(-(((x + 0.16) / 0.13) ** 2 + ((y - 0.17) / 0.07) ** 2))
        col = mix(col, srgb(f["shine"]), win * (0.75 if f.get("liquid") else 0.45))
        if f.get("liquid"):
            col = mix(col, srgb(f["shine"]), smooth(0.86, 0.98, rad) * 0.35)
    tex = image("T_Fill_" + kind, np.clip(col, 0, 1))
    nrm = image("T_Fill_" + kind + "_N", to_normal(h + fbm(N_, 16, 16, 2) * 0.3, f["bump"]), data=True) if f.get("bump") else None
    return tex, nrm


_glaze_mats = {}


def open_pot(x, y, radius, depth, mat, belly=0.3, name="Pot"):
    """A pot turned on the wheel, open at the top, its walls with real thickness, in its own glazed picture (the look by `mat`'s name)"""
    pts, i_foot, i_lip, i_in, i_floor = pot_section(radius, depth, belly)
    # (the outside ends at the top of the lip: past it the faces turn in toward the middle, and the game's ink line round them would show as
    # an arc across what's in the pot)
    # (the inside's material from the lip's top on: what turns in over it gets no ink line, or the line shows as an arc inside the pot)
    pot, vs = lathe(name, pts, seg=16, split=i_lip)
    look = {"SaltPotGlaze": "ruri", "SoyPotGlaze": "tenmoku", "MilkJarGlaze": "shino", "SmallWhiteDish": "sometsuke"}.get(mat.name, "wood")
    tex = glaze_picture(name, look, vs, i_foot, i_lip, i_in, i_floor, sum(map(ord, name)))
    m = pbr(name + "Glaze", tex=tex, rough=0.35 if look != "wood" else 0.6, coat=0.4 if look != "wood" else 0.0)
    # (its inside the same glaze, a material of its own so the game draws no ink line round it: a line round the inside wall would show as
    # a black arc across what's in it)
    m_in = pbr("PotInside" + name, tex=tex, rough=0.35 if look != "wood" else 0.6)
    pot.location = (x, y, 0.0)
    finish(pot, name, m)
    pot.data.materials.append(m_in)
    return pot


def filling(x, y, z, radius, height, mat, rough=0.06, kind=None):
    """What's in a pot: a soft mound (a powder, a paste) or a level surface creeping up the wall (a sauce), its picture laid on from above"""
    liquid = kind in ("soy", "milk")
    K = 3
    pts = []
    for k in range(K + 1):
        rr = radius * k / K
        zz = height * 0.25 + height * 0.75 * (rr / radius) ** 6 if liquid else height * max(0.0, 1 - (rr / radius) ** 2) ** 0.8
        pts.append((rr, zz))
    pts.append((radius * 0.98, -0.006))
    pts.append((0.0, -0.006))
    o, _ = lathe("Filling", pts, seg=16, planar=radius)
    if kind:
        tex, nrm = fill_picture(kind, sum(map(ord, kind)) * 7)
        mat = pbr("Fill" + kind.capitalize(), tex=tex, nrm=nrm, rough=0.15 if liquid else 0.8)
    o.location = (x, y, z)
    return finish(o, "Filling", mat)


def stick_between(p0, p1, radius, mat, name, sides=8, caps=True):
    """A thin round rod from p0 to p1 (brush and spoon handles, grill wires); `caps` False leaves its ends open (where they run into
    something)."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=d.length, location=(p0 + p1) / 2,
                                        end_fill_type="NGON" if caps else "NOTHING")
    o = active()
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return finish(o, name, mat)


def at_angle(angle_deg, r):
    a = math.radians(angle_deg)
    return r * math.cos(a), r * math.sin(a)


# all the seasonings stand in one row on a ledge hung on the front of the hearth, at the cook's hand as he grills (掛け棚): a cedar shelf on
# two brackets fixed to the frame's front face, a low lip along its front edge; the spoons and brushes stand in their pots, their handles
# leaning out toward him; and from a bamboo hook at its left end the fan hangs. Laid along the table's long way (the game's ALONG, which is
# (-0.81, -0.59) here: the game shows this model turned half round), the cook's side out (-0.59, 0.81). The game sets the whole set, the
# ledge's middle, against the hearth (Roasting's BOX_SPOT).
BOX_ANGLE, BOX_R = -134.0, 1.75
a = math.radians(BOX_ANGLE)
box_c = Vector((BOX_R * math.cos(a), BOX_R * math.sin(a), 0))
tang = Vector((-0.81, -0.59, 0)).normalized()
out = Vector((-0.59, 0.81, 0)).normalized()
# (its top level with the frame's; its depth room for the widest bowl; its length the row's, ten across)
LEDGE_TOP, LEDGE_T, LEDGE_D, LEDGE_L = 0.205, 0.03, 0.2, 1.62
BOX_Z = LEDGE_TOP
POT_K = 0.82
_lu, _lv = grid01(256)
_lg = np.sin((_lv * 30 + fbm(256, 2, 6, 4) * 1.4) * math.pi * 2) * 0.5 + 0.5
_ledge = mix(mix((0.56, 0.36, 0.2), (0.47, 0.29, 0.15), fbm(256, 3, 9, 4)), (0.33, 0.19, 0.09), smooth(0.65, 0.95, _lg) * 0.5)


def ledge_wood(W=1024, H=256):
    """the ledge's wood (the owner's: its grain was too plain, a few even stripes): a flat-sawn board, its rings in long arches nested along it
    (cathedral figure), their crowns wandering across it, rings now close now wide, a fine straight grain over them, a knot with the rings
    bent round it, the colour drifting along the board. u along the grain, the picture once over the ledge's length (W x H its 4 : 1).
    Its own random numbers: the rest of the model's pictures are drawn from the script's in turn, and stay as they were"""
    r = np.random.default_rng(2610)

    def noise(cx, cy):
        g = r.random((cy + 1, cx + 1)).astype(np.float32)
        ux = np.linspace(0, cx, W, endpoint=False)
        uy = np.linspace(0, cy, H, endpoint=False)
        ix, iy = ux.astype(int), uy.astype(int)
        fx = ux - ix
        fy = uy - iy
        fx = (fx * fx * (3 - 2 * fx))[None, :]
        fy = (fy * fy * (3 - 2 * fy))[:, None]
        a, b = g[np.ix_(iy, ix)], g[np.ix_(iy, ix + 1)]
        c, d = g[np.ix_(iy + 1, ix)], g[np.ix_(iy + 1, ix + 1)]
        return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

    def fb(cx, cy, oct=4):
        out = np.zeros((H, W), np.float32)
        amp = tot = 0.0
        amp = 1.0
        for o in range(oct):
            out += amp * noise(cx * 2 ** o, cy * 2 ** o)
            tot += amp
            amp *= 0.5
        return out / tot

    u = np.linspace(0, 1, W, endpoint=False)[None, :] + np.zeros((H, 1), np.float32)
    v = np.linspace(0, 1, H, endpoint=False)[:, None] + np.zeros((1, W), np.float32)
    wob = fb(6, 2) - 0.5
    # (the arches' crowns wandering across the board as it runs)
    crown = 0.5 + 0.18 * np.sin(2 * math.pi * u * 0.9 + 0.8) + 0.12 * (fb(3, 1) - 0.5)
    ring = ((v - crown) * 2.4) ** 2 * 6.0 - u * 9.0 + wob * 0.9
    # (a knot: the rings bent round it, its heart dark)
    kx, ky = 0.68, 0.3
    dk = np.sqrt(((u - kx) * 4.0) ** 2 + (v - ky) ** 2)
    ring = ring + 0.9 * np.exp(-(dk / 0.07) ** 2)
    # (rings now close, now wide: their pace drifting)
    pace = 1.0 + 0.35 * (fb(4, 1) - 0.5)
    late = smooth(0.55, 0.96, np.sin(2 * math.pi * ring * pace))
    base = np.array((0.62, 0.42, 0.25), np.float32)
    dark = np.array((0.36, 0.21, 0.1), np.float32)
    col = base[None, None, :] + (dark - base)[None, None, :] * (late * 0.55)[..., None]
    fine = np.sin(2 * math.pi * (v * 110 + wob * 7))
    col = col + (dark - base)[None, None, :] * (smooth(0.75, 1.0, fine) * 0.16)[..., None]
    col = col * (0.88 + 0.22 * fb(5, 2))[..., None]
    col = col * (1 - 0.55 * np.exp(-(dk / 0.025) ** 2))[..., None]
    return np.clip(col, 0, 1)


M["box_wood"] = pbr("SeasoningBoxWood", tex=image("T_LedgeCedar", ledge_wood()), rough=0.55, coat=0.15)
M["hook_bamboo"] = pbr("FanHookBamboo", (0.74, 0.62, 0.36), rough=0.45)
_turn = math.atan2(tang.y, tang.x)


def grain_uv(o, g_axis, a_axis):
    """UVs from the wood's own directions (world): u along its grain `g_axis`, the ledge's picture once over the ledge's length; v across it
    at the picture's own scale; each face from the two axes it lies along (its ends from across and through). Measured from the ledge's
    middle, so the picture lies once along it, unrepeated (the boxes' faces had been wrapped round the ledge as a cylinder's)"""
    g_axis, a_axis = Vector(g_axis).normalized(), Vector(a_axis).normalized()
    b_axis = g_axis.cross(a_axis).normalized()
    L, Lq = LEDGE_L, LEDGE_L / 4
    me = o.data
    if not me.uv_layers:
        me.uv_layers.new()
    uvl = me.uv_layers.active
    mw = o.matrix_world
    nm = mw.to_3x3()
    origin = Vector((box_c.x, box_c.y, LEDGE_TOP))
    for poly in me.polygons:
        n = (nm @ poly.normal).normalized()
        dg, da, db = abs(n.dot(g_axis)), abs(n.dot(a_axis)), abs(n.dot(b_axis))
        for li in poly.loop_indices:
            co = mw @ me.vertices[me.loops[li].vertex_index].co - origin
            cg, ca, cb = co.dot(g_axis), co.dot(a_axis), co.dot(b_axis)
            if dg >= da and dg >= db:
                uv = (0.5 + ca / L, 0.5 + cb / Lq)
            elif da >= db:
                uv = (0.5 + cg / L, 0.5 + cb / Lq)
            else:
                uv = (0.5 + cg / L, 0.5 + ca / Lq)
            uvl.data[li].uv = uv


def beam_between(A, B, w, t, name):
    """a member of the ledge's wood from A to B (world points), `w` wide along the ledge and `t` thick, square to its length"""
    d = (B - A).normalized()
    side = tang.normalized()
    up = d.cross(side).normalized()
    bm = bmesh.new()
    vs = []
    for end in (A, B):
        for (sx, sy) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            vs.append(bm.verts.new(end + side * (sx * w / 2) + up * (sy * t / 2)))
    for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def ledge_block(along0, along1, out0, out1, z0, z1, name):
    """a block of the ledge's wood lying along it: from along0 to along1, out0 to out1 (from the ledge's middle), z0 to z1"""
    c = box_c + tang * ((along0 + along1) / 2) + out * ((out0 + out1) / 2)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(c.x, c.y, (z0 + z1) / 2), rotation=(0, 0, _turn))
    o = active()
    o.scale = (along1 - along0, out1 - out0, z1 - z0)
    apply_scale(o)
    return o


_Z = Vector((0, 0, 1))
_board = ledge_block(-LEDGE_L / 2, LEDGE_L / 2, -LEDGE_D / 2, LEDGE_D / 2, LEDGE_TOP - LEDGE_T, LEDGE_TOP, "LedgeBoard")
_lip = ledge_block(-LEDGE_L / 2, LEDGE_L / 2, LEDGE_D / 2 - 0.012, LEDGE_D / 2, LEDGE_TOP, LEDGE_TOP + 0.016, "LedgeLip")
grain_uv(_board, tang, out)
grain_uv(_lip, tang, out)
_parts = [_board, _lip]
for side in (-1, 1):
    # (each bracket: a cleat screwed to the frame's face, and a brace from its foot up to the shelf's underside near its front, its ends
    # sunk into the cleat and the shelf (it was a block tilted the wrong way and too long: it ran down from under the shelf's front out past
    # it, the owner saw it poking out into the frame)
    x = side * (LEDGE_L / 2 - 0.18)
    cl = ledge_block(x - 0.022, x + 0.022, -LEDGE_D / 2, -LEDGE_D / 2 + 0.03, 0.06, LEDGE_TOP - LEDGE_T, "LedgeCleat")
    grain_uv(cl, _Z, tang)
    _parts.append(cl)
    _a = box_c + tang * x + out * (-LEDGE_D / 2 + 0.024)
    _b = box_c + tang * x + out * (LEDGE_D / 2 - 0.04)
    br = beam_between(Vector((_a.x, _a.y, 0.078)), Vector((_b.x, _b.y, LEDGE_TOP - LEDGE_T + 0.004)), 0.034, 0.022, "LedgeBrace")
    grain_uv(br, Vector((_b.x - _a.x, _b.y - _a.y, LEDGE_TOP - LEDGE_T + 0.004 - 0.078)), tang)
    _parts.append(br)
box = join(_parts, "SeasoningBox")
for _p in box.data.polygons:
    _p.use_smooth = False
box.data.materials.clear()
box.data.materials.append(M["box_wood"])
centre_origin(box, (box_c.x, box_c.y, LEDGE_TOP - LEDGE_T / 2))
# (the fan's holder (団扇立て; the owner's: it hung from a hook on a tall bamboo post before, which looked odd): a short tube of bamboo
# standing on the ledge's left end, a node round it, open at its mouth, its wall turned in over the lip and down inside; the fan stands
# in it, handle down (Decor; FAN_HOLDER in Roasting). Ten round, 120 faces)
_hp = box_c + tang * (-LEDGE_L / 2 + 0.045)
HOLD_R, HOLD_H = 0.03, 0.16
_sec = [(HOLD_R, LEDGE_TOP), (HOLD_R, LEDGE_TOP + 0.098), (HOLD_R + 0.004, LEDGE_TOP + 0.104), (HOLD_R, LEDGE_TOP + 0.11),
        (HOLD_R, LEDGE_TOP + HOLD_H), (HOLD_R - 0.006, LEDGE_TOP + HOLD_H), (HOLD_R - 0.006, LEDGE_TOP + 0.04)]
holder, _ = lathe("FanHolder", _sec, seg=10)
for _v in holder.data.vertices:
    _v.co.x += _hp.x
    _v.co.y += _hp.y
holder.data.materials.append(M["hook_bamboo"])
centre_origin(holder, (box_c.x, box_c.y, LEDGE_TOP - LEDGE_T / 2))


def in_box(offset):
    return box_c + tang * offset


def utensil(name, head, handle_end, head_obj, radius=0.006, handle=None):
    """A spoon or brush standing in its pot: the head down in it, the handle leaning out over the rim.
    Its origin is the head, which is what's carried over the food."""
    parts_ = [head_obj, stick_between(head, handle_end, radius, handle or M["spoon_wood"], name + "Handle")]
    return centre_origin(join(parts_, name), tuple(head))


def spoon_bowl(at, r):
    # (an icosphere squashed flat: a uv sphere's poles were a fan of 14 on its face)
    bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=2, location=at)
    o = active()
    o.scale = (r, r * 0.8, r * 0.35)
    return finish(o, "SpoonBowl", M["spoon_wood"])


# each seasoning has its own kind of spoon, as a counter would: a flat wooden paddle for the miso, a little white
# porcelain spoon for the wasabi, a slip of a bamboo scoop for the shichimi, a small steel spoon for the yuzu kosho
M["spoon_bamboo"] = pbr("SpoonBamboo", (0.8, 0.68, 0.4), rough=0.45)
M["spoon_steel"] = pbr("SpoonSteel", (0.78, 0.79, 0.8), rough=0.25, metal=1.0)
M["spoon_china"] = pbr("SpoonChina", (0.95, 0.94, 0.9), rough=0.2, coat=0.6)


def spoon_head(kind, at):
    """The head of a seasoning's own spoon, and what its handle is made of and how thick."""
    # (an icosphere squashed flat: a uv sphere's poles were a fan of 16 on its face)
    bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=2, location=at)
    o = active()
    if kind == "miso":
        # a flat paddle (へら), broad and thin, squared off a little at the end
        o.scale = (0.03, 0.022, 0.005)
        return finish(o, "SpoonPaddle", M["spoon_wood"]), M["spoon_wood"], 0.007
    if kind == "wasabi":
        # a small white porcelain spoon: an oval bowl drawn to a point
        o.scale = (0.026, 0.016, 0.009)
        return finish(o, "SpoonChinaBowl", M["spoon_china"]), M["spoon_china"], 0.005
    if kind == "shichimi":
        # a slender bamboo scoop, long and narrow and barely dished
        o.scale = (0.012, 0.03, 0.004)
        return finish(o, "SpoonBambooScoop", M["spoon_bamboo"]), M["spoon_bamboo"], 0.004
    # yuzu kosho: a small steel spoon, a neat oval bowl on a thin stem
    o.scale = (0.016, 0.02, 0.006)
    return finish(o, "SpoonSteelBowl", M["spoon_steel"]), M["spoon_steel"], 0.0032


# (each handle resting a little to one side or the other on its pot's lip, not all standing to attention)
SIDE = {"SoyPot": -0.035, "MilkJar": 0.03, "PeanutBowl": -0.04, "MisoPot": 0.035, "WasabiDish": -0.03, "ShichimiBowl": 0.03, "YuzuJar": -0.035}
# (and each its own length, as they are: how far its handle rises from its head, and how far it leans out over the rim. The soy's
# basting brush long, standing tall in its deep pot; the milk's brush a little shorter; the miso's paddle middling; the little ones
# short and lying lower, resting on the lip: the peanut's wooden spoon, the shichimi's bamboo scoop, the yuzu kosho's steel spoon, and
# shortest the wasabi's porcelain spoon, almost lying across its shallow dish. Once all of them stood the same height, a row of sticks)
REACH = {"SoyPot": (0.25, 0.1), "MilkJar": (0.19, 0.11), "PeanutBowl": (0.11, 0.12), "MisoPot": (0.15, 0.09), "WasabiDish": (0.055, 0.09),
         "ShichimiBowl": (0.1, 0.085), "YuzuJar": (0.12, 0.075)}


def handle_tip(name, head):
    rise, lean_out = REACH[name]
    return head + out * lean_out + tang * SIDE[name] + Vector((0, 0, rise))
# (where each stands along the ledge: the row's widths laid end to end from its left, a little room between)
ROW = (("SaltPot", 0.17), ("SoyPot", 0.16), ("MilkJar", 0.14), ("PeanutBowl", 0.205), ("MisoPot", 0.14), ("WasabiDish", 0.15),
       ("ShichimiBowl", 0.135), ("YuzuJar", 0.12), ("LemonDish", 0.17))
_gap = (LEDGE_L - 0.08 - sum(w for _, w in ROW)) / (len(ROW) - 1)
ROW_AT = {}
_x = -LEDGE_L / 2 + 0.04
for _n, _w in ROW:
    ROW_AT[_n] = _x + _w / 2
    _x += _w + _gap

pots = (("SaltPot", -0.3, 0.085, 0.1, M["pot"], 0.3, M["salt"], 0.03, 0.06),
        ("SoyPot", -0.1, 0.08, 0.11, M["soy_pot"], 0.3, M["soy"], 0.008, 0.0),
        ("MilkJar", 0.1, 0.075, 0.1, M["milk_jar"], 0.2, M["milk"], 0.016, 0.0),
        ("PeanutBowl", 0.3, 0.095, 0.07, M["bowl_wood"], 0.45, M["peanut"], 0.03, 0.08))
for name, off, rad, depth, glaze, belly, fill, fill_h, rough in pots:
    c = in_box(ROW_AT[name])
    rad, depth = rad * POT_K, depth * POT_K
    pot = open_pot(c.x, c.y, rad, depth, glaze, belly=belly, name=name)
    fl = filling(c.x, c.y, depth * 0.85, pot_inner_r(rad, depth, belly, depth * 0.85) - 0.0015, fill_h, fill, rough=rough,
                 kind={"SaltPot": "salt", "SoyPot": "soy", "MilkJar": "milk", "PeanutBowl": "peanut"}[name])
    for o in (pot, fl):
        o.location.z += BOX_Z
    centre_origin(join([pot, fl], name), (c.x, c.y, 0.0))
    head = Vector((c.x, c.y, BOX_Z + depth * 0.7))
    if name in ("SoyPot", "MilkJar"):
        # a basting brush for each sauce: a tuft of bristles on a wooden handle (pale ones for the milk)
        # (a cube's faces cut three by three and pushed out round: 54 quads, 108 triangles, 12 steps round every way as the uv sphere
        # had, and no point a fan of them gathers at (its poles were a fan of 12 at the tuft's tip and its root, the owner's low-poly
        # rule; 168 before; an icosphere's 80 showed facets close up); a little bigger, as its points miss the faces' middles
        bpy.ops.mesh.primitive_cube_add(size=2, location=head)
        tuft = active()
        bm = bmesh.new()
        bm.from_mesh(tuft.data)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True)
        for vtx in bm.verts:
            vtx.co = vtx.co.normalized() * 1.065
        bm.to_mesh(tuft.data)
        bm.free()
        tuft.scale = (0.022, 0.016, 0.04)
        bristle = M["bristle"] if name == "SoyPot" else M.setdefault(
            "bristle_pale", pbr("BrushBristlePale", (0.86, 0.8, 0.66), rough=0.7))
        utensil("SoyBrush" if name == "SoyPot" else "MilkBrush", head, handle_tip(name, head), finish(tuft, "BrushBristles", bristle), 0.008)
    elif name == "PeanutBowl":
        utensil("PeanutSpoon", head, handle_tip(name, head), spoon_bowl(head, 0.03))
    else:
        # salt is taken by the pinch, by hand: just a marker where the fingers dip in (the web app draws the hand)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.012, segments=8, ring_count=4, location=head)
        utensil("SaltPinch", head, head + Vector((0, 0, 0.02)), finish(active(), "SaltPinchMark", M["salt"]), 0.002)



# ---------------------------------------------------------------------------------------------------------
# a second seasoning box, just outside the first: what a yakitori counter keeps besides — miso, grated wasabi,
# shichimi, yuzu kosho, and lemon wedges to squeeze. Each has its little spoon (the lemon is picked up itself).
M["miso_paste"] = pbr("MisoPaste", (0.6, 0.38, 0.16), rough=0.55)
M["wasabi"] = pbr("Wasabi", (0.55, 0.72, 0.3), rough=0.6)
M["shichimi"] = pbr("Shichimi", (0.72, 0.2, 0.08), rough=0.8)
M["yuzu_kosho"] = pbr("YuzuKosho", (0.66, 0.7, 0.25), rough=0.5)
M["lemon"] = pbr("Lemon", (0.98, 0.86, 0.25), rough=0.35, coat=0.4)
M["lemon_flesh"] = pbr("LemonFlesh", (1.0, 0.94, 0.55), rough=0.2, coat=0.6)
M["white_dish"] = pbr("SmallWhiteDish", (0.93, 0.91, 0.86), rough=0.25, coat=0.6)

# (no second box: they stand on along the same ledge)

pots2 = (("MisoPot", -0.32, 0.07, 0.08, M["pot"], 0.3, M["miso_paste"], 0.03, 0.08, "MisoSpoon"),
         ("WasabiDish", -0.16, 0.065, 0.035, M["white_dish"], 0.5, M["wasabi"], 0.025, 0.12, "WasabiSpoon"),
         ("ShichimiBowl", 0.0, 0.06, 0.06, M["bowl_wood"], 0.45, M["shichimi"], 0.02, 0.1, "ShichimiSpoon"),
         ("YuzuJar", 0.16, 0.06, 0.08, M["soy_pot"], 0.25, M["yuzu_kosho"], 0.02, 0.06, "YuzuSpoon"))
for name, off, rad, depth, glaze, belly, fill, fill_h, rough, tool in pots2:
    c = in_box(ROW_AT[name])
    rad, depth = rad * POT_K, depth * POT_K
    pot = open_pot(c.x, c.y, rad, depth, glaze, belly=belly, name=name)
    fl = filling(c.x, c.y, depth * 0.8, pot_inner_r(rad, depth, belly, depth * 0.8) - 0.0015, fill_h, fill, rough=rough,
                 kind={"MisoPot": "miso", "WasabiDish": "wasabi", "ShichimiBowl": "shichimi", "YuzuJar": "yuzu"}[name])
    for o in (pot, fl):
        o.location.z += BOX_Z
    centre_origin(join([pot, fl], name), (c.x, c.y, 0.0))
    head = Vector((c.x, c.y, BOX_Z + depth * 0.7))
    kind = {"MisoSpoon": "miso", "WasabiSpoon": "wasabi", "ShichimiSpoon": "shichimi"}.get(tool, "yuzu")
    obj, mat, thick = spoon_head(kind, head)
    utensil(tool, head, handle_tip(name, head), obj, thick, mat)

# the lemon: a little dish of wedges; the one on top is what's picked up and squeezed
c = in_box(ROW_AT["LemonDish"])
# (a little porcelain dish, turned like the pots: a foot ring, a shallow well, a cobalt line round its lip)
dish_l = open_pot(c.x, c.y, 0.082 * POT_K, 0.024, M["white_dish"], belly=0.45, name="LemonDish")
dish_l.location.z += BOX_Z
centre_origin(dish_l, (c.x, c.y, 0.0))


def wedge(at, turn, name):
    """A lemon wedge: an eighth of a lemon, peel round the back, the flesh on its two cut faces."""
    bm = bmesh.new()
    # (a good-sized wedge, a quarter of a big lemon's half)
    R, L = 0.044, 0.094
    seg = 6
    a0, a1 = -math.pi / 8, math.pi / 8
    rim = [Vector((0, R * math.cos(a0 + (a1 - a0) * k / seg), R * math.sin(a0 + (a1 - a0) * k / seg))) for k in range(seg + 1)]
    rows = []
    for j in range(5):
        x = (j / 4 - 0.5) * L
        s_ = math.sqrt(max(0.0, 1 - (2 * x / L) ** 2)) * 0.9 + 0.1
        rows.append([bm.verts.new((x, v.y * s_, v.z * s_)) for v in rim] + [bm.verts.new((x, 0, 0))])
    for j in range(4):
        r0, r1 = rows[j], rows[j + 1]
        n = len(rim)
        for k in range(n - 1):
            f = bm.faces.new((r0[k], r0[k + 1], r1[k + 1], r1[k]))
            f.material_index = 0
        for k in (0, n - 1):
            f = bm.faces.new((r0[k], r1[k], r1[n], r0[n]) if k == 0 else (r0[n], r1[n], r1[k], r0[k]))
            f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M["lemon"])
    o.data.materials.append(M["lemon_flesh"])
    for p in o.data.polygons:
        p.use_smooth = True
    o.rotation_euler = (math.pi / 2 + 0.3, 0, turn)
    o.location = at
    return o


# (a heap of them: four lying round the dish, the one picked up on top)
wedges = [wedge(Vector((c.x + 0.03 * math.cos(t), c.y + 0.03 * math.sin(t), BOX_Z + 0.036)), t, "LemonWedgeRest")
          for t in (0.4, 2.0, 3.6, 5.2)]
join(wedges, "LemonWedges")
top = wedge(Vector((c.x, c.y, BOX_Z + 0.07)), 1.3, "LemonWedge")
centre_origin(top, (c.x, c.y, BOX_Z + 0.07))

# ---------------------------------------------------------------------------------------------------------
# a wooden bucket of water on the left, with a dipper (柄杓) in it: splash food or the coals, and drop the bare
# sticks and burnt scraps in it, as you do at a real fire. Coopered of cedar staves, each its own board (the grain running up it, its tone a
# little different from the next, a fine dark joint between), two hoops of woven bamboo round it (no iron); the dipper a little coopered cup
# of the same wood on a long handle, water in it shown or not by the game (DipperWater)
_su, _sv = grid01(256)
_grain = np.sin((_su * 26 + fbm(256, 2, 8, 4) * 1.6) * math.pi * 2) * 0.5 + 0.5
_cedar = mix(mix((0.78, 0.58, 0.38), (0.66, 0.46, 0.29), fbm(256, 3, 10, 4)), (0.5, 0.33, 0.19), smooth(0.7, 0.95, _grain) * 0.45)
_cedar = mix(_cedar, (0.86, 0.68, 0.48), (fbm(256, 2, 30, 3) > 0.7).astype(np.float32) * 0.2)
TEX["cedar"] = image("T_BucketCedar", _cedar)
_band = np.sin((_su * 18 + _sv * 18) * math.pi * 2) * 0.5 + 0.5
TEX["hoopband"] = image("T_BucketBamboo", mix((0.72, 0.6, 0.36), (0.55, 0.43, 0.23), smooth(0.4, 0.8, _band)))
M["bucket_wood"] = pbr("BucketWood", tex=TEX["cedar"], rough=0.7)
M["hoop"] = pbr("BucketBand", tex=TEX["hoopband"], rough=0.6)
# (the joints' strips (item 730) dark as the round rods' black outlines were: on their own they were a mid brown)
M["stave_joint"] = pbr("BucketJoint", (0.025, 0.016, 0.01), rough=0.8)
M["water"] = pbr("Water", (0.3, 0.5, 0.62), rough=0.05, coat=1.0)
bx, by = -1.75, -0.16
BUCKET_R, BUCKET_H = 0.24, 0.34


def coopered(cx, cy, r0, r1, h, wall, n, name, z0=0.0, seed_=0, joint=0.0075, bottom=True):
    """a coopered tub: n staves round (each its own board with its own part of the grain), wider at the top (r1) than the foot (r0), a bottom
    board let in (`bottom`: not where water always stands over it), a dark line `joint` wide down each joint (as wide as the rods' were with
    their outlines): each stave's outer face a strip of it along either edge and the board between (item 730: it was a thin round rod down
    each joint, 28 triangles a joint and an ink outline of its own, the outline's tops standing over the rim as black ticks)"""
    rng_ = np.random.default_rng(seed_)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    # (each joint's corners one vertex for the staves either side of it, outer and inner, foot and top, and no faces between two staves
    # (inside the wood, never seen): the wall one closed ring, the ink outline's hull closed over each joint. Each stave apart, its corners
    # its own, the hull opened at every joint in a notch, the light through it in specks along the rim)
    def ring(r, z):
        return [bm.verts.new((cx + r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n), z)) for k in range(n)]
    ob, ib, ot, it = ring(r0, z0), ring(r0 - wall, z0), ring(r1, z0 + h), ring(r1 - wall, z0 + h)
    for k in range(n):
        a0 = 2 * math.pi * k / n
        k1 = (k + 1) % n
        ou = float(rng_.uniform(0, 1))
        # (0 bottom-a0-out, 1 bottom-a0-in, 2 bottom-a1-out, 3 bottom-a1-in, 4.. top; then on the outer face's edges, in its plane, half a
        # joint in from either corner: 8 bottom-a0, 9 bottom-a1, 10 top-a0, 11 top-a1)
        vs = [ob[k], ib[k], ob[k1], ib[k1], ot[k], it[k], ot[k1], it[k1]]
        for (lo, hi) in ((0, 2), (4, 6)):
            p, q = vs[lo].co.copy(), vs[hi].co.copy()
            t = joint / 2 / (q - p).length
            vs.append(bm.verts.new(p.lerp(q, t)))
            vs.append(bm.verts.new(q.lerp(p, t)))
        # (the outer face: the joint's strip, the board, the next joint's strip; the inside; its top and its foot cut at those points too, a
        # triangle at either end and a quad between (whole, the cuts stood in their edges as T-junctions))
        quads = [(0, 8, 10, 4), (8, 9, 11, 10), (9, 2, 6, 11), (3, 1, 5, 7), (4, 10, 5), (10, 11, 7, 5), (11, 6, 7), (3, 2, 9), (1, 3, 9, 8), (1, 8, 0)]
        for j, q in enumerate(quads):
            f = bm.faces.new([vs[i] for i in q])
            # (the strips smooth, their normal at the joint the two staves' between: the hull pushed out alike either side of it; the rest
            # flat, a stave each its own shade)
            f.material_index = 1 if j in (0, 2) else 0
            f.smooth = j in (0, 2)
            for l in f.loops:
                co = l.vert.co
                # (round from this stave's first edge, wrapped to within half a turn: from atan2 straight, a stave across its ±π (and the last,
                # its far edge at 2π read as 0) had its grain squeezed a dozen times over)
                d = (math.atan2(co.y - cy, co.x - cx) - a0 + math.pi) % (2 * math.pi) - math.pi
                l[uvl].uv = (ou + d * r1 / 0.12, (co.z - z0) / 0.3)
    # (the bottom board, let in a little above the foot)
    if bottom:
        ret = bmesh.ops.create_circle(bm, cap_ends=True, radius=r0 - wall * 0.6, segments=n * 2, matrix=Matrix.Translation((cx, cy, z0 + 0.02)))
        for f in {f for v in ret["verts"] for f in v.link_faces}:
            f.material_index = 0
            for l in f.loops:
                l[uvl].uv = ((l.vert.co.x - cx) / 0.2, (l.vert.co.y - cy) / 0.2)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M["bucket_wood"])
    o.data.materials.append(M["stave_joint"])
    return o


def hoop_band(cx, cy, r_out, thick, z_lo, z_hi, n, name):
    """a hoop of woven bamboo round a coopered tub of n staves: a flat band `thick` deep inward from `r_out` (at its corners), its n faces
    each over a stave and its corners over the joints (item 730: a 48-sided band round 22 staves, 384 triangles a hoop); its outer and
    inner faces, top and bottom; its picture once round (u the angle, v up it, as cyl_uv's)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    # (outer foot, outer top, inner top, inner foot: each ring's faces turned out of the band)
    rings = [[bm.verts.new((cx + r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n), z)) for k in range(n)]
             for (r, z) in ((r_out, z_lo), (r_out, z_hi), (r_out - thick, z_hi), (r_out - thick, z_lo))]
    for k in range(n):
        k1 = (k + 1) % n
        for j in range(4):
            a, b = rings[j], rings[(j + 1) % 4]
            f = bm.faces.new((a[k], a[k1], b[k1], b[k]))
            for l, u in zip(f.loops, (k, k + 1, k + 1, k)):
                l[uvl].uv = (u / n, (l.vert.co.z - z_lo) / (z_hi - z_lo))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def water_top(cx, cy, r, z, n, name):
    """the top of water standing in a coopered tub of n staves: one face, a corner at each joint `r` out (just within the staves' inside
    there), a ladder of quads across it (item 730: a many-sided slab, its sides and underside never seen under its top); its origin its
    middle (the dipper's is shrunk about it as it's poured)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    ring = [bm.verts.new((r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), 0.0)) for k in range(n)]
    for f in ladder_fill(bm, ring):
        for l in f.loops:
            l[uvl].uv = (0.5 + l.vert.co.x / (2 * r), 0.5 + l.vert.co.y / (2 * r))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = (cx, cy, z)
    return o


BUCKET_STAVES = 22
bucket = coopered(bx, by, BUCKET_R * 0.86, BUCKET_R * 0.96, BUCKET_H, 0.016, BUCKET_STAVES, "WaterBucket", bottom=False)
hoops = []
for hz, hr in ((0.075, 0.88), (0.25, 0.93)):
    # (a hoop of woven bamboo: a flat band, a little proud of the staves)
    hoops.append(finish(hoop_band(bx, by, BUCKET_R * hr + 0.006, 0.008, hz - 0.015, hz + 0.015, BUCKET_STAVES, "Hoop"), "Hoop", M["hoop"]))
# (the water's top where the slab's was, 3 mm in from the staves' inside there)
_lvl = BUCKET_H * 0.78 + 0.003
_inside = BUCKET_R * 0.86 + BUCKET_R * 0.1 * _lvl / BUCKET_H - 0.016
surface = finish(water_top(bx, by, _inside - 0.003, _lvl, BUCKET_STAVES, "WaterSurface"), "WaterSurface", M["water"])
centre_origin(join([bucket, *hoops, surface], "WaterBucket"), (bx, by, 0.0))
# the dipper: a little coopered cup on a long handle, leaning out of the bucket, and the water it holds (shown by the game when it's full)
cup_at = Vector((bx + 0.05, by, BUCKET_H * 0.82))
cup = coopered(cup_at.x, cup_at.y, 0.042, 0.046, 0.055, 0.006, 12, "DipperCup", z0=cup_at.z - 0.0275, seed_=3, joint=0.006)
handle = stick_between(cup_at + Vector((-0.04, 0, 0.0)), cup_at + Vector((-0.2, 0.02, 0.28)), 0.007, M["spoon_wood"], "DipperHandle")
dipper = join([cup, handle], "WaterDipper")
centre_origin(dipper, tuple(cup_at))
# (its water's top where the slab's was, 2 mm in from the cup's inside there)
_lvl = 0.012 + 0.0015
_inside = 0.042 + 0.004 * (_lvl + 0.0275) / 0.055 - 0.006
dw = finish(water_top(cup_at.x, cup_at.y, _inside - 0.002, cup_at.z + _lvl, 12, "DipperWater"), "DipperWater", M["water"])
dw.parent = dipper
dw.matrix_parent_inverse = dipper.matrix_world.inverted()

# ---------------------------------------------------------------------------------------------------------
# a wire grill net (焼き網) over the coals for toasting mochi (切り餅) on, sat on a cast-iron trivet (五徳)
# (item 211, the owner's 202 A: the charcoal laid flat in a bed (game/coalPile's bedStick, two layers at most: their top 0.34 at the middle),
# the net on a low trivet a hand over it; it was set up high (0.82) over charcoal stood up in rings, a campfire through the net)
NET_Z = 0.46
# (the bed's salt at a place, as the game has it (game/coalPile's surfaceY: the pit drawn bigger and its salt heaped higher there), for the
# trivet's feet to stand on it, neither in the air nor sunk)
def bed_salt(r):
    return 0.212 * max(0.0, 1 - (r / 1.15) ** 2) ** 0.85
# (where the trivet's three feet stand: game/coalPile's FEET, the bed kept clear round them)
FOOT_R = 0.4
NET_R = 0.34
wires = []
# (the net's woven wires: one flat disc, the wires a picture on it cut out by its alpha (item 85, the owner's, 2026-11-14: "far too many
# faces round the fire; could they be one sheet?"; it was 34 rods of wire, each its own tube, and a finer ring inside the hoop). The wires
# both ways, those one way a hair darker as they pass under the others; iron, a dull highlight along each; cut round the hoop's inside.
# In the game every material named ...Cutout is cut out by its alpha (scene/Dish's toToon))
NW = 1024
_u, _v = grid01(NW)
_x, _y = (_u - 0.5) * 2 * NET_R, (_v - 0.5) * 2 * NET_R
_pitch, _half = NET_R / 8.6, 0.0028
_dx = np.abs(((_x / _pitch) + 0.5) % 1.0 - 0.5) * _pitch
_dy = np.abs(((_y / _pitch) + 0.5) % 1.0 - 0.5) * _pitch
_wx, _wy = _dx < _half, _dy < _half
_in = np.sqrt(_x ** 2 + _y ** 2) < NET_R * 0.985
_net_a = ((_wx | _wy) & _in).astype(np.float32)
_shade = np.where(_wy, 0.55 + 0.45 * np.sqrt(np.clip(1 - (_dy / _half) ** 2, 0, 1)), 0.4 + 0.4 * np.sqrt(np.clip(1 - (_dx / _half) ** 2, 0, 1)))
# (the iron's own colour as the hoop's reads in the room's light: a worn grey-brown)
_net_c = np.stack([0.52 * _shade, 0.48 * _shade, 0.44 * _shade], -1).astype(np.float32)
M["netcard"] = pbr("GrillNetCutout", (1, 1, 1), tex=image("T_GrillNet", _net_c, alpha=_net_a), rough=0.5, blend=True)
_bm = bmesh.new()
_uvl = _bm.loops.layers.uv.new()
_ring = [_bm.verts.new((NET_R * math.cos(2 * math.pi * k / 24), NET_R * math.sin(2 * math.pi * k / 24), NET_Z - 0.002)) for k in range(24)]
_f = _bm.faces.new(_ring)
for _l in _f.loops:
    _l[_uvl].uv = (0.5 + _l.vert.co.x / (2 * NET_R), 0.5 + _l.vert.co.y / (2 * NET_R))
_me = bpy.data.meshes.new("NetWires")
_bm.to_mesh(_me)
_bm.free()
_nw = bpy.data.objects.new("NetWires", _me)
bpy.context.collection.objects.link(_nw)
wires.append(finish(_nw, "NetWires", M["netcard"], smooth_shade=False))


def ring(r, z, thick, n, name):
    # (one closed tube round, four round (a rod a segment, each capped, made the net some six thousand triangles; six round, 3,100 with
    # the rest; the owner's count had it among the heaviest))
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=n, minor_segments=4, location=(0, 0, z))
    wires.append(finish(active(), name, M["net"]))


ring(NET_R, NET_Z, 0.0075, 24, "Hoop")
for sd in (-1, 1):
    # (a loop handle: a half-hoop standing out past the rim)
    pts = [(sd * (NET_R + 0.05 * math.sin(math.pi * u)), 0.06 * math.cos(math.pi * u), NET_Z + 0.012 * math.sin(math.pi * u)) for u in [k / 4 for k in range(5)]]
    for q0, q1 in zip(pts, pts[1:]):
        wires.append(stick_between(q0, q1, 0.005, M["net"], "Handle", sides=4))
# (the trivet under it: an iron ring a little below the net, three claws up from it holding the net, three short legs out and down from it to
# the salt between the bed's rows (item 211), each with a little round foot on it)
TRZ = NET_Z - 0.06
ring(NET_R * 0.86, TRZ, 0.009, 24, "Trivet")
for k in range(3):
    a = math.radians(90 + 120 * k)
    ca, sa = math.cos(a), math.sin(a)
    r0 = NET_R * 0.86
    # (claw: up from the ring and hooked over the net's rim)
    wires.append(stick_between((r0 * ca, r0 * sa, TRZ), (r0 * ca, r0 * sa, NET_Z - 0.006), 0.007, M["net"], "Claw"))
    wires.append(stick_between((r0 * ca, r0 * sa, NET_Z - 0.006), ((NET_R + 0.012) * ca, (NET_R + 0.012) * sa, NET_Z + 0.008), 0.006, M["net"], "Claw"))
    # (leg: out and down, a little bowed, two straight pieces, to its foot on the salt)
    fz = bed_salt(FOOT_R) + 0.01
    pts = [(r0 * ca, r0 * sa, TRZ)]
    for u in (0.5, 1.0):
        rr = r0 + (FOOT_R - r0) * math.sin(u * math.pi / 2)
        pts.append((rr * ca, rr * sa, TRZ + (fz - TRZ) * u ** 1.2))
    for q0, q1 in zip(pts, pts[1:]):
        wires.append(stick_between(q0, q1, 0.009, M["net"], "Leg"))
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.02, depth=0.01, location=(pts[-1][0], pts[-1][1], fz - 0.005))
    wires.append(finish(active(), "Foot", M["net"]))
# (its mesh named as it is: the game finds its parts (a group, two materials) by it, to draw no ink line round them nor shadow)
join(wires, "GrillNet").data.name = "GrillNet"


# ---------------------------------------------------------------------------------------------------------
# sake (日本酒): a white porcelain tokkuri with an indigo band and a cup (お猪口) beside it, on a little lacquered
# tray. The sake in the cup is its own object (SakeLiquid, a child of the set) so the web app can let it go down.
M["lacquer"] = pbr("BlackLacquer", (0.05, 0.035, 0.03), rough=0.18, coat=0.9)
M["porcelain"] = pbr("SakePorcelain", (0.93, 0.91, 0.86), rough=0.25, coat=0.6)
M["indigo"] = pbr("SakeIndigo", (0.12, 0.22, 0.45), rough=0.25, coat=0.6)
M["sake"] = pbr("Sake", (0.86, 0.82, 0.62), rough=0.05, coat=1.0)


def revolve(prof, x0, y0, name, mat_of, seg=20):      # (forty round before (item 536))
    """A lathe of (radius, height) points round (x0, y0); mat_of(j) picks the material slot of band j."""
    bm = bmesh.new()
    rings = [[bm.verts.new((x0 + r * math.cos(2 * math.pi * k / seg), y0 + r * math.sin(2 * math.pi * k / seg), z))
              for r, z in prof] for k in range(seg)]
    for k in range(seg):
        kn = (k + 1) % seg
        for j in range(len(prof) - 1):
            fc = bm.faces.new((rings[k][j], rings[kn][j], rings[kn][j + 1], rings[k][j + 1]))
            fc.material_index = mat_of(j)
    bm.faces.new([rings[k][0] for k in range(seg)][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def sake_set(x0, y0):
    # the tray: a low lacquered board
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x0, y0, 0.012))
    tray = active()
    tray.scale = (0.34, 0.24, 0.024)
    apply_scale(tray)
    bev = tray.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.006
    bev.segments = 2
    bpy.ops.object.select_all(action="DESELECT")
    tray.select_set(True)
    bpy.context.view_layer.objects.active = tray
    bpy.ops.object.modifier_apply(modifier="Bevel")
    finish(tray, "SakeTray", M["lacquer"], smooth_shade=False)
    base = 0.024
    # the tokkuri: a round belly narrowing to a slim neck with a flared lip; the band round its belly in indigo
    tx, ty = x0 - 0.075, y0 + 0.02
    prof = [(0.04, 0.0), (0.05, 0.004), (0.062, 0.03), (0.068, 0.06), (0.066, 0.09), (0.056, 0.12), (0.036, 0.15),
            (0.022, 0.175), (0.02, 0.2), (0.028, 0.212), (0.024, 0.216), (0.016, 0.205), (0.001, 0.2)]
    prof = [(r, z + base) for r, z in prof]
    tok = revolve(prof, tx, ty, "Tokkuri", lambda j: 1 if j in (2, 3) else 0)
    for m_ in (M["porcelain"], M["indigo"]):
        tok.data.materials.append(m_)
    # the cup: small and shallow, on a foot ring, white inside
    cx, cy = x0 + 0.08, y0 - 0.03
    cup_prof = [(0.022, 0.0), (0.026, 0.002), (0.026, 0.008), (0.034, 0.014), (0.044, 0.03), (0.048, 0.042),
                (0.044, 0.042), (0.04, 0.03), (0.028, 0.018), (0.001, 0.014)]
    cup_prof = [(r, z + base) for r, z in cup_prof]
    cup = revolve(cup_prof, cx, cy, "Choko", lambda j: 0)
    cup.data.materials.append(M["porcelain"])
    sake = join([tray, tok, cup], "Sake")
    centre_origin(sake, at=(x0, y0, 0.0))
    # the sake in the cup, just under its rim
    level = base + 0.036
    bpy.ops.mesh.primitive_circle_add(vertices=32, radius=0.04, fill_type="NGON", location=(cx, cy, level))
    liquid = finish(active(), "SakeLiquid", M["sake"], smooth_shade=False)
    liquid.parent = sake
    liquid.matrix_parent_inverse = sake.matrix_world.inverted()
    return sake


sake_obj = sake_set(0.35, -1.42)

# =====================================================================
# The food on its skewers (blender/food.py makes it: items 1824 and 1831)
# =====================================================================

# (each on its own bearing round the fire, its middle so far up its stick: only where the model has it to start from; the game stands every
# one of them on a place of the ring of its own (Roasting's scan, game/kitchen/fireSlots))
HANG = {"Mackerel": (-122, 0.62), "ExtraFish": (95, 0.64), "Saury": (-97, 0.6), "Aji": (8, 0.62), "Iwashi": (17, 0.62), "Shishamo": (189, 0.6),
        "Nodoguro": (217, 0.62), "Hokke": (275, 0.62), "Salmon": (250, 0.6), "Buri": (336, 0.6), "Gindara": (346, 0.6), "Squid": (178, 0.58),
        "ShrimpSkewer": (200, 0.6), "Scallop": (40, 0.6), "Yakitori": (75, 0.6), "PorkBelly": (112, 0.6), "Sausage": (-150, 0.6), "BloodCake": (224, 0.6),
        "GrilledShiitake": (128, 0.6), "KingOyster": (357, 0.6), "GrilledCorn": (55, 0.6), "Eggplant": (232, 0.6), "Tomato": (285, 0.6), "Cucumber": (292, 0.6),
        "Negi": (300, 0.6), "Carrot": (312, 0.6), "Gobo": (322, 0.6), "Shishito": (144, 0.6), "Piman": (150, 0.6), "Paprika": (168, 0.6), "Okra": (161, 0.6),
        "Asparagus": (25, 0.6)}
# (what's grilled without a stick: on the net, its middle there and how it's turned; in the ash, on its bearing and so far out)
ON_NET = {"NetMochi": (-0.11, 0.0, -0.2), "Onigiri": (0.1, -0.07, -0.67), "Onion": (0.0, 0.13, 0.6), "Daikon": (-0.14, -0.16, 0.3)}
IN_ASH = {"Potato": (-66, 0.58, 0.2, 1), "SweetPotato": (-118, 0.58, -0.25, 0)}
# (the tasting bowl of miso soup, on the table before the fire)
MISO_AT = (-0.33, -1.85, 0.0)


def plain_stick(name, foot, tip):
    """a food's rod, as much of it as the game needs: where it stands in the ash and which way it runs, a square bar drawn in to its point,
    twelve triangles; the iron skewer that's seen is the game's own, drawn along it (roasting/pieceLook's standardStick)"""
    d = tip - foot
    bm = bmesh.new()
    rings = [[bm.verts.new((r * x, r * y, z)) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for r, z in ((0.005, 0.0), (0.0015, d.length + 0.06))]
    for j in range(4):
        bm.faces.new((rings[0][j], rings[0][(j + 1) % 4], rings[1][(j + 1) % 4], rings[1][j]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[1])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.matrix_world = Matrix.Translation(foot) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    return finish(o, name, M["stick"])


def sheet_mesh(name, patches, mat, turn, lay=(1, 1)):
    """a thing of a few patches without a picture of its own (a potato's foil), each laid over the whole of its material's (`lay`: or so much
    of it, across and up)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    for p in patches:
        P = p.at(p.uv[:, 0], p.uv[:, 1])
        vs = [bm.verts.new(v) for v in P.tolist()]
        for f in p.faces:
            face = bm.faces.new([vs[i] for i in f])
            for loop, i in zip(face.loops, f):
                loop[uvl].uv = (p.uv[i][0] * lay[0], p.uv[i][1] * lay[1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.transform(turn)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    # (its points white: the exporter would give it the food's own raw tint, black)
    at = me.color_attributes.new("Raw", "FLOAT_COLOR", "POINT")
    at.data.foreach_set("color", np.ones(len(me.vertices) * 4, np.float32))
    return finish(o, name, mat)


def set_down(o, f, turn):
    """a food without a stick where it's grilled: in its own frame up is Z here (Y as it's made); what swells its shape key"""
    o.data.transform(turn)
    if f.blown is not None:
        o.shape_key_add(name="Basis")
        k = o.shape_key_add(name="Puffed")
        k.data.foreach_set("co", np.asarray([turn @ Vector(p) for p in f.blown.tolist()], np.float32).ravel())
        k.value = 0.0
    low = -min(v.co.z for v in o.data.vertices)
    if f.name in ON_NET:
        x, y, a = ON_NET[f.name]
        o.location, o.rotation_euler = (x, y, NET_Z + low + 0.004), (0, 0, a)
        return
    deg, r, a, k = IN_ASH[f.name]
    b = math.radians(deg)
    x, y = r * math.cos(b), r * math.sin(b)
    # (item 1079's foil: closed round it in the ash, and the same sheet opened, for as long as it takes to come off)
    tuber = foodloose.WRAPS[f.name]()
    join([o, sheet_mesh(f.name + "Foil", tuber.foil(), M["foil%d" % k], turn), sheet_mesh(f.name + "Wrapper", tuber.sheet(), M["wrapper%d" % k], turn, tuber.SHEET_LAY)], f.name)
    o.location, o.rotation_euler = (x, y, low * 0.85 + salt_height(x, y)), (0, 0, b + math.pi / 2 + a)


def hang_foods():
    turn = Matrix.Rotation(math.pi / 2, 4, "X")
    for page_name, names in food.PAGES.items():
        foods = [food.FOODS[n]() for n in names]
        page = foodkit.Page(page_name, foods).bake()
        pics = (foodkit.to_image("T_" + page_name, page.colour), foodkit.to_image("T_%s_N" % page_name, page.normal, data=True),
                foodkit.to_image("T_%s_M" % page_name, foodkit.half(page.mask), data=True))
        for f in foods:
            foodkit.stats(f)
            # (what raw does to its colour, halved: a glTF's point colours stop at 1, and raw flesh is redder than it's cooked; the game
            # doubles it (roasting/foodLook))
            tint = f.me.color_attributes["Raw"].data
            c = np.empty(len(tint) * 4, np.float32)
            tint.foreach_get("color", c)
            c = c.reshape(-1, 4)
            c[:, :3] = np.clip(c[:, :3] * 0.5, 0, 1)
            tint.foreach_set("color", c.ravel())
            o = bpy.data.objects.new(f.name, f.me)
            bpy.context.collection.objects.link(o)
            f.me.materials.append(foodkit.material(f.name, *pics))
            if f.name.startswith("Miso"):
                # (the bowl where it stands on the table; its soup in it, a child of it)
                f.me.transform(turn)
                o.location = MISO_AT
                if f.name == "MisoLiquid":
                    o.parent, o.location = bpy.data.objects["MisoSoup"], (0, 0, foodloose.MISO_LEVEL)
                continue
            if f.name not in HANG:
                set_down(o, f, turn)
                continue
            angle, along = HANG[f.name]
            m, foot, tip = stick_frame(angle, along)
            o.matrix_world = m
            join([o, plain_stick(f.name + "Stick", foot, tip)], f.name)


hang_foods()

# =====================================================================
# Group, preview scene, outputs
# =====================================================================

root = bpy.data.objects.new("GrilledFish", None)
bpy.context.collection.objects.link(root)
parts = [o for o in bpy.context.scene.objects if o.type == "MESH"]
for o in parts:
    if o.name not in ("MisoLiquid", "SakeLiquid", "DipperWater"):     # (the soup stays inside its bowl, the sake in its cup, the water in the dipper)
        o.parent = root

bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, 0))
finish(active(), "Ground", M["dirt"], smooth_shade=False)

world = bpy.data.worlds.new("World")
bpy.context.scene.world = world
try:
    world.use_nodes = True
except AttributeError:
    pass
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0.12, 0.13, 0.18, 1)
bg.inputs["Strength"].default_value = 0.6


def light(name, kind, energy, loc, color=(1, 1, 1), size=1.0, target=(0, 0, 0.5)):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = color
    if kind == "AREA":
        ld.size = size
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(ob)


light("Fire", "POINT", 220, (0, 0, 0.35), color=(1.0, 0.5, 0.15))
light("Key", "AREA", 300, (3.0, 0.8, 2.8), color=(1.0, 0.88, 0.75), size=2.0)
light("Fill", "AREA", 120, (-2.8, -1.2, 2.2), color=(0.65, 0.75, 1.0), size=3.0)

cam = bpy.data.cameras.new("Camera")
cam.lens = 38
cam_obj = bpy.data.objects.new("Camera", cam)
cam_obj.location = (0.4, -3.4, 2.4)
cam_obj.rotation_euler = (Vector((0, 0, 0.55)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
bpy.context.collection.objects.link(cam_obj)
bpy.context.scene.camera = cam_obj

os.makedirs(os.path.join(PROJECT, "public", "models"), exist_ok=True)
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "grilledFish.glb"),
            os.path.join(PROJECT, "blender", "grilledfish.blend"), PREVIEW)
print("GRILLEDFISH_DONE", len(parts), "parts")
