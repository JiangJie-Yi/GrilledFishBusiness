"""The raincoats hung up by the door (item 1688, the owner's 「然後可以有穿雨衣的客人，進門口前會在玄關脫掉。」), raincoat.glb, in the game's
units (the bar's): two pieces the game puts together, each its own node, their colours in their points (COLOR_0) so one material tints each:

  CoatHung   a raincoat hanging from its hood's loop (the origin, on a peg), its back toward -z (the wall): the hood (its opening toward +z
             dark, its crown just under the loop), the neck drawn in, the shoulders, the body falling straight and a little wider to the hem,
             the hem in soft folds; white (the game's colour tints it), its sides and hem a shade darker, a wet sheen down its front. Held up
             open before them by its shoulders (the game's), it's the same shape.
  CoatRack   the rack on the genkan's wall over the umbrella stand: a keyaki board (its back at z 0, the wall), rounded at its edges, and
             HOOKS black iron pegs out from it, each turned up at its tip (the coat's loop on it there); the middle one longer, so the coats
             either side of it hang a layer in from it, not through each other.

Low-poly: the coat 8 round in 6 rings, its ends shut in ladders (about 100 triangles); the pegs 6 round; no fans into a point.

Run:
    blender -b --factory-startup --python blender/raincoat.py -- <project path> [preview.png]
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
PREVIEW = argv[1] if len(argv) > 1 else None
seed(1688)


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def G(v):
    """Blender's back into the game's"""
    return Vector((v.x, v.z, -v.y))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


bpy.ops.wm.read_factory_settings(use_empty=True)

M = {
    "coat": pbr("CoatVinyl", (1, 1, 1), rough=0.35),
    "rack": pbr("CoatRackMat", (1, 1, 1), rough=0.55),
}
parts = []


def finish(name, bm, mat, smooth_=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth_
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    parts.append(o)
    return o


# ---------------------------------------------------------------- the coat, hung
# (its rings down it: how far down from the loop, half across (x), half through (z), how far forward its middle is (the hood puffs out in
# front), and how deep its hem's folds go)
SEG = 10
COAT_RINGS = [
    (-0.008, 0.014, 0.007, 0.002, 0.0),    # the hood's peak, its loop on the peg
    (-0.040, 0.046, 0.017, 0.004, 0.0),    # the hood, hanging flattened
    (-0.068, 0.038, 0.015, 0.002, 0.0),    # the collar, drawn in
    (-0.088, 0.088, 0.017, 0.0, 0.0),      # the shoulders, the sleeves hanging from them
    (-0.172, 0.080, 0.015, 0.0, 0.004),    # the body and the sleeves, falling
    (-0.262, 0.088, 0.014, 0.0, 0.008),    # the hem, at the hip (a rain jacket's: the scooter riders' two-piece), in folds
]
COAT_LONG = -COAT_RINGS[-1][0]
HOOD_IN = lin("#6a6e74")


def coat():
    bm = bmesh.new()
    col = bm.loops.layers.float_color.new("Col")
    rings = []
    for k, (y, rx, rz, fz, fold) in enumerate(COAT_RINGS):
        ring = []
        for j in range(SEG):
            a = 2 * math.pi * j / SEG + math.pi / SEG
            x, z = math.sin(a) * rx, math.cos(a) * rz + fz
            # (the hem's folds: every other point out and in a little, front and back)
            z += fold * (1 if j % 2 else -1) * (1 if math.cos(a) > 0 else 0.6)
            ring.append(bm.verts.new(P(x, y, z)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for j in range(SEG):
            j2 = (j + 1) % SEG
            bm.faces.new((a[j], a[j2], b[j2], b[j]))
    # (its top and its hem shut as seams, not capped: their rings pressed flat front to back and each point welded to the one across from
    # it (a ladder across so flat a ring was slivers), the hood's peak a ridge as a hung hood's is)
    for ring in (rings[0], rings[-1]):
        for j in range(SEG // 2):
            a, b = ring[j], ring[SEG // 2 - 1 - j]
            if a is b:
                continue
            g = (G(a.co) + G(b.co)) / 2
            a.co = b.co = P(g.x, g.y, g.z)
        for j in range(SEG // 2, SEG):
            a, b = ring[j], ring[SEG - 1 - (j - SEG // 2)]
            g = (G(a.co) + G(b.co)) / 2
            a.co = b.co = P(g.x, g.y, g.z)
    bmesh.ops.remove_doubles(bm, verts=rings[0] + rings[-1], dist=1e-6)

    def of(f, lp):
        p = G(lp.vert.co)
        k = min(range(len(COAT_RINGS)), key=lambda i: abs(COAT_RINGS[i][0] - p.y))
        y, rx, rz, fz, _ = COAT_RINGS[k]
        side = abs(p.x) / max(rx, 1e-6)
        c = 1.0 - 0.16 * max(0.0, side - 0.55) / 0.45
        if k <= 2 and p.z > fz + 0.3 * rz and abs(p.x) < 0.8 * rx:
            return HOOD_IN                       # the hood's opening, dark inside
        if k == len(COAT_RINGS) - 1 and f.normal.length and G(f.normal).y < -0.5:
            return (0.7, 0.7, 0.72)              # under the hem
        if p.z > 0 and -0.035 < p.x < -0.005 and k >= 3:
            c = min(1.0, c + 0.12)               # the wet sheen down its front
        return (0.86 * c, 0.86 * c, 0.88 * c)
    for f in bm.faces:
        for lp in f.loops:
            lp[col] = (*of(f, lp), 1.0)
    return finish("CoatHung", bm, "coat", smooth_=True)


# ---------------------------------------------------------------- the rack
HOOKS = 3
HOOK_GAP = 0.065
BOARD = (0.2, 0.048, 0.02)   # long, tall, thick
PEG_R = 0.0065
PEG_SHORT, PEG_LONG = 0.045, 0.11
PEG_UP = 0.016
WOOD = lin("#9a6a3e")
WOOD_DARK = lin("#7a5230")
IRON = lin("#2c2a28")


def hook_x(i):
    return (i - (HOOKS - 1) / 2) * HOOK_GAP


def peg_long(i):
    return PEG_LONG if i == HOOKS // 2 else PEG_SHORT


def rack():
    bm = bmesh.new()
    col = bm.loops.layers.float_color.new("Col")
    L, H, T = BOARD
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        g = G(v.co)
        v.co = P(g.x * L, g.y * H, (g.z + 0.5) * T)
    board = list(bm.faces)
    # (its front edges rounded; its back, on the wall, square)
    front = [e for e in bm.edges if all(G(v.co).z > T - 1e-6 for v in e.verts) or (any(G(v.co).z > T - 1e-6 for v in e.verts) and any(G(v.co).z < 1e-6 for v in e.verts))]
    bmesh.ops.bevel(bm, geom=front, offset=0.005, segments=1, affect="EDGES")
    for f in bm.faces:
        for lp in f.loops:
            g = G(lp.vert.co)
            grain = 0.5 + 0.5 * math.sin(g.x * 90 + g.y * 30)
            c = tuple(WOOD[i] + (WOOD_DARK[i] - WOOD[i]) * (0.35 * grain + (0.4 if g.z < T * 0.5 else 0.0)) for i in range(3))
            lp[col] = (*c, 1.0)
    # (the pegs: out from the board's face, turned up at the tip; a round rose where each meets the board)
    for i in range(HOOKS):
        x, ln = hook_x(i), peg_long(i)
        path = [Vector((x, 0.0, T - 0.004)), Vector((x, 0.0, ln - 0.01)), Vector((x, PEG_UP * 0.55, ln)), Vector((x, PEG_UP, ln + 0.002))]
        rings = []
        for k, p in enumerate(path):
            d = (path[min(k + 1, len(path) - 1)] - path[max(k - 1, 0)]).normalized()
            u = d.cross(Vector((1, 0, 0))).normalized()
            w = d.cross(u).normalized()
            r = PEG_R * (1.25 if k == len(path) - 1 else 1.0)
            rings.append([bm.verts.new(P(*(p + (u * math.cos(2 * math.pi * j / 6) + w * math.sin(2 * math.pi * j / 6)) * r))) for j in range(6)])
        made = []
        for a, b in zip(rings, rings[1:]):
            for j in range(6):
                j2 = (j + 1) % 6
                made.append(bm.faces.new((a[j], b[j], b[j2], a[j2])))
        made += ladder_fill(bm, rings[-1])
        for f in made:
            for lp in f.loops:
                lp[col] = (*IRON, 1.0)
    return finish("CoatRack", bm, "rack", smooth_=True)


coat()
rack()
for o in parts:
    print("TRIS", o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
# (where each hook's coat hangs from, the rack's own frame: its loop on the peg a little in from its upturned tip)
for i in range(HOOKS):
    print("HOOK", i, round(hook_x(i), 4), round(PEG_R + 0.002, 4), round(peg_long(i) - 0.006, 4))
print("COAT_LONG", COAT_LONG)
root = bpy.data.objects.new("Raincoat", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "raincoat.glb"), os.path.join(PROJECT, "blender", "raincoat.blend"), None)
print("RAINCOAT_DONE")
if PREVIEW:
    # (a picture only: the rack with a coat on each hook, and one beside it held up; the materials showing the points' colours)
    for m in M.values():
        nt = m.node_tree
        at = nt.nodes.new("ShaderNodeVertexColor")
        at.layer_name = "Col"
        nt.links.new(at.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    rk = parts[1]
    for i in range(HOOKS):
        c = parts[0].copy()
        bpy.context.collection.objects.link(c)
        c.location = P(hook_x(i), PEG_R + 0.002, peg_long(i) - 0.006)
    parts[0].location = P(0.3, 0.0, 0.05)
    target = P(0.06, -0.12, 0.05)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.45, 0.1, 0.75)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.2, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 900, 700
    sc.render.filepath = PREVIEW
    bpy.ops.render.render(write_still=True)
