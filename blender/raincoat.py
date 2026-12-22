"""The raincoats hung up by the door (item 1688, the owner's 「然後可以有穿雨衣的客人，進門口前會在玄關脫掉。」), raincoat.glb, in the game's
units (the bar's; the hood in the customers' own): pieces the game puts together, each its own node, their colours in their points (COLOR_0) so
one material tints each:

  CoatHung   a raincoat hanging from its hood's loop (the origin, on a peg), its back toward -z (the wall): the hood (its opening toward +z
             dark, its crown just under the loop), the neck drawn in, the shoulders, the body falling straight and a little wider to the hem,
             the hem in soft folds; white (the game's colour tints it), its sides and hem a shade darker, a wet sheen down its front. Held up
             open before them by its shoulders (the game's), it's the same shape.
  CoatRack   the rack on the genkan's wall over the umbrella stand: a keyaki board (its back at z 0, the wall), rounded at its edges, and
             HOOKS black iron pegs out from it, each turned up at its tip (the coat's loop on it there); the middle one longer, so the coats
             either side of it hang a layer in from it, not through each other.

  CoatHood   (item 1823) the hood up over a customer's head, in folk.glb's own units, the neck (FolkFigure's NECK, 0.56 up) its origin, the
             face toward +z: a dome of arches front to back over the hair, its rim's hem round the face and dark inside it, a soft peak at the
             back of the crown, its foot drawn in to the neck inside the collar; its ink line with it (a hull a little out from it, its faces
             turned in, dark): one draw, in the customer's own material on their head's bone (rainGear3D's hoodShapes).

Low-poly: the coat 8 round in 6 rings, its ends shut in ladders (about 100 triangles); the pegs 6 round; the hood 12 across in 6 arches (436 with
its lining and its ink line); no fans into a point.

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


# ---------------------------------------------------------------- the hood, up (item 1823)
# (its arches front to back, about the head's middle (HOOD_MID over the neck, the head a ball of 0.27 there): how far back (z), half across,
# its top, how high its widest is, its foot; the head's hair reaches 0.302 to the sides, 0.300 up and 0.335 back, a bun or a tail 0.375 (measured
# off folk.glb's Folk_hair_*), the body's collar 0.19 round at 0.25 under the middle)
HOOD_MID = 0.24
HOOD_SEG = 12
HOOD_ARCHES = [
    # z      across  top     widest  foot    how far round from its top it comes down either side (degrees), how far its top leans forward
    (0.128, 0.302, 0.324, 0.000, -0.268, 156, 0.050),    # the rim, round the face to under the chin, its top out over it
    (0.030, 0.334, 0.349, 0.000, -0.268, 146, 0.020),
    (-0.085, 0.340, 0.366, 0.000, -0.268, 140, 0.0),
    (-0.215, 0.306, 0.374, 0.005, -0.262, 140, 0.0),     # (the peak, at the back of the crown)
    (-0.325, 0.232, 0.290, 0.000, -0.240, 140, 0.0),
    (-0.388, 0.130, 0.155, -0.015, -0.190, 140, 0.0),    # the back, shut in a ladder
]
# (its foot drawn in from there to the neck, down inside the coat's collar (its round there 0.25): from behind, the head's back and the hood's dark
# inside showed between its foot and the collar as they looked down)
HOOD_NECK = (-0.365, 0.15, -0.02)        # how far under the head's middle, how far out from the neck's own middle, and how far back that is
HOOD_HEM = 0.022                         # its hem, in toward the face
# (how far each arch of its lining behind the rim is in front of the cloth's: the floor's edge at the back lay in the foot's own surface, a row of
# pale dots across it from behind)
HOOD_LINING = (0.0, 0.0, 0.012, 0.035, 0.035)
# (its lining's shade, of the coat's colour: along the hem, and from the arch behind it on in. Drawn as it is, not lit (rainGear3D's hoodShapes): its turned
# edge took the people's pale rim light, a light grey inside to a navy coat)
HOOD_DARK = (0.22, 0.14)
# (and a funnel shutting it behind that arch, in to here from the head's middle (inside every head, the hood up to 1.25 times the size) and this far further
# back, going to the ink's black there: past the crown of the hair and by the ears the inside of its ink line showed, a black patch with a hard edge. Back at
# a slant, meeting the hair about where it's widest: a flat ring cut it in front of that, ragged down the side of a hat or two tails)
HOOD_RING = (0.16, 0.22)
HOOD_LINE = 0.006                        # its ink line, as the figures' (FolkFigure's rigidFigure)
HOOD_INK = lin("#3b2a20")                # and its colour (scene/render/inkHull's)


def hood_arch(z, w, top, mid, foot, round_, lean, inset=0.0):
    """an arch's points from its foot on the left over the top to its foot on the right, `inset` in from it all round but at its foot"""
    out = []
    round_ = math.radians(round_)
    down = (mid - foot) / -math.cos(round_)
    for j in range(HOOD_SEG + 1):
        a = -round_ + 2 * round_ * j / HOOD_SEG
        x = (w - inset) * math.sin(a)
        y = mid + ((top - mid) * (1 - inset / w) if abs(a) <= math.pi / 2 else down) * math.cos(a)
        out.append((x, y, z + lean * math.cos(a)))
    return out


def hood():
    bm = bmesh.new()
    col = bm.loops.layers.float_color.new("Col")
    pt = lambda p: bm.verts.new(P(p[0], p[1] + HOOD_MID, p[2]))   # noqa: E731
    mid = P(0.0, HOOD_MID, 0.0)

    def face(vs, out, c):
        """a face turned away from the head's middle (or in toward it), its corners' colours"""
        f = bm.faces.new(vs)
        f.normal_update()
        if (f.normal.dot(f.calc_center_median() - mid) > 0) != out:
            f.normal_flip()
        for lp in f.loops:
            lp[col] = (*c(lp.vert), 1.0)
        return f

    def cloth(v):
        """the coat's own colour, darker down toward its foot and its back, a wet sheen over its crown on the left"""
        g = G(v.co)
        y, x = g.y - HOOD_MID, g.x
        c = 0.95 - 0.17 * max(0.0, min(1.0, (0.05 - y) / 0.3)) - 0.06 * max(0.0, min(1.0, (-0.2 - g.z) / 0.18))
        if y > 0.12 and -0.26 < x < -0.06 and g.z > -0.25:
            c = 1.0
        return (c, c, min(1.0, c * 1.01))
    white = lambda v: (1.0, 1.0, 1.0)       # noqa: E731
    ink = lambda v: HOOD_INK                # noqa: E731

    def dark(v):
        """its lining: darker in from the hem, the funnel's inner edge black"""
        k = HOOD_DARK[0 if v in front else 1]
        return HOOD_INK if v in ring else (k, k, k * 1.1)
    # (the cloth)
    arches = [[pt(p) for p in hood_arch(*a)] for a in HOOD_ARCHES]
    shell = []
    for a, b in zip(arches, arches[1:]):
        for j in range(HOOD_SEG):
            shell.append(face((a[j], a[j + 1], b[j + 1], b[j]), True, cloth))
    last = arches[-1]
    for j in range(HOOD_SEG // 2):
        a, b, c, d = last[j], last[j + 1], last[HOOD_SEG - j - 1], last[HOOD_SEG - j]
        shell.append(face((a, b, d) if b is c else (a, b, c, d), True, cloth))
    # (its foot in to the neck: a band from the rim's foot on one side round the back to the rim's on the other, shut in the crease)
    foot = [a[0] for a in arches] + [a[-1] for a in reversed(arches)]
    deep, wide, back = HOOD_NECK
    neck = []
    for v in foot:
        g = G(v.co)
        k = wide / math.hypot(g.x, g.z - back)
        neck.append(pt((g.x * k, deep, back + (g.z - back) * k)))
    fold = lambda v: (0.6, 0.6, 0.61) if v in neck else cloth(v)     # noqa: E731
    for j in range(len(foot) - 1):
        shell.append(face((foot[j], foot[j + 1], neck[j + 1], neck[j]), True, fold))
    # (its hem round the face: a flat band, its own points (a hard edge), a shade lighter; the cloth's inside behind it, dark)
    rim = HOOD_ARCHES[0]
    outer = [pt(p) for p in hood_arch(*rim)]
    hem = [pt((x, y, z + 0.006)) for x, y, z in hood_arch(*rim, inset=HOOD_HEM)]
    for j in range(HOOD_SEG):
        f = face((outer[j], outer[j + 1], hem[j + 1], hem[j]), True, white)
        if G(f.normal).z < 0:
            f.normal_flip()
    front = [pt((x, y, z + 0.006)) for x, y, z in hood_arch(*rim, inset=HOOD_HEM)]
    # (all round just in from the hem, where the head's near; behind that only either side of the neck, and a floor across it: seen past the chin,
    # the street showed through there)
    inside = [front] + [[pt((x, y, z + on)) for x, y, z in hood_arch(*a, inset=0.03)] for a, on in zip(HOOD_ARCHES[1:], HOOD_LINING)]
    ring = []
    for x, y, z in hood_arch(*HOOD_ARCHES[1], inset=0.03)[2:HOOD_SEG - 1]:
        k = HOOD_RING[0] / math.hypot(x, y)
        ring.append(pt((x * k, y * k, z + HOOD_LINING[0] - HOOD_RING[1])))
    # (only as far round as the ears: past them it came through their neck as the hood lay on their shoulders)
    for j in range(2, HOOD_SEG - 2):
        f = face((inside[1][j], inside[1][j + 1], ring[j - 1], ring[j - 2]), False, dark)
        if G(f.normal).z < 0:
            f.normal_flip()
    for k, (a, b) in enumerate(zip(inside, inside[1:])):
        for j in range(HOOD_SEG):
            if k == 0 or j < 2 or j >= HOOD_SEG - 2:
                face((a[j], a[j + 1], b[j + 1], b[j]), False, dark)
        f = face((a[0], a[-1], b[-1], b[0]), True, dark)
        if G(f.normal).y < 0:
            f.normal_flip()
    # (its ink line: the cloth and the hem's edge again, out along their normals, turned in)
    bm.normal_update()
    out_of = {}
    for f in shell:
        for v in f.verts:
            out_of.setdefault(v, Vector())
            out_of[v] += f.normal * f.calc_area()
    for v in arches[0]:
        out_of[v] = out_of[v].normalized() + P(0, 0, 0.6)
    line = {v: bm.verts.new(v.co + n.normalized() * HOOD_LINE) for v, n in out_of.items()}
    for f in shell:
        face([line[v] for v in f.verts], False, ink)
    edge = [pt((x, y, z + 0.004)) for x, y, z in hood_arch(*rim, inset=HOOD_HEM * 0.5)]
    for j in range(HOOD_SEG):
        f = face((line[arches[0][j]], line[arches[0][j + 1]], edge[j + 1], edge[j]), False, ink)
        if G(f.normal).z > 0:
            f.normal_flip()
    me = bpy.data.meshes.new("CoatHood")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new("CoatHood", me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M["coat"])
    parts.append(o)
    return o


coat()
rack()
hood()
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
