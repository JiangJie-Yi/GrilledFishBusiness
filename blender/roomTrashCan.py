"""The wastebasket upstairs (item 1163, the owner's 「追加了room_Trash_Can.glb，幫我放在2樓，然後重畫。」 and 「一樣重畫候移除」): his model (a
black steel-mesh office wastebasket: a cone of fine diamond wire mesh between a rolled rim round its top and one round its foot, a solid
steel disc for its floor; 1,630 triangles, three 1024 pictures) drawn again our own way: roomTrashCan.glb, standing where the dorm's plain
brown bin stood (blender/dorm.py's DormBinSpot, on the mats' front right by the stair).

His size kept, a real one's: 26.8 cm tall, 26 cm across its top and 18 across its foot (the rims' middles at radii 13.0 and 9.1 cm, each rim
a tube 8.4 mm thick).

The mesh is a picture, not wires: one small tile (128 px for 2.8 cm: four diamonds of 7 mm across, wires 1.25 mm thick, woven over and
under in turn; through one side 44% of it is wire, through both 69%, as dark as a real one looks), its see-through between the wires its
alpha; repeated over the cone laid out flat as the sheet it's rolled from (the cone unrolled into a fan: the diamonds the same size top and
bottom, turning a little round it as a real rolled sheet's do), its seam at the back.
Drawn both sides, so the far side's mesh shows through the near side's.

Nodes, in the game's frame (y up, the middle of its foot on the floor at the origin, its seam toward -z; metres):
- "TrashCanFrame": the two rims and the floor's disc (dark steel; opaque).
- "TrashCanWire": the mesh cone (its own material, "TrashCanMesh": the tile's picture, its alpha blended).

Run:
    blender -b --factory-startup --python blender/roomTrashCan.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)


def P(x, y, z):
    """the game's frame into Blender's"""
    return Vector((x, -z, y))


def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


# ---------------------------------------------------------------- sizes (metres)
SEGS = 24                         # round it (the cone's, the rims' and the floor's rings, vertex for vertex)
RT = 0.0042                       # the rims' tubes' radius
LIFT = 0.0005                     # the foot's rim's underside off the floor (touching it, no face along it)
R0, Y0 = 0.091, LIFT + RT         # the foot's rim's middle: its radius and height (the cone's foot runs into it)
R1, Y1 = 0.130, 0.268 - RT        # the top rim's middle (the cone's top runs into it)
FLOOR_Y = LIFT + 0.0028           # the floor's disc, its edge in the foot's rim
PHI0 = -math.pi / 2               # where the rings start, and the mesh's seam is: the back (-z)
L = math.hypot(R1 - R0, Y1 - Y0)  # the cone's slant
S0 = R0 * L / (R1 - R0)           # the foot's distance from the cone's point along its side (the unrolled fan's inner radius)
SIN_A = (R1 - R0) / L             # the fan's angle for each turn round the cone

# ---------------------------------------------------------------- the mesh's tile: 128 px for 2.8 cm, four diamonds of 7 mm across (their
# wires on the diagonals), each wire 1.25 mm thick and round (lighter along its middle), woven: at each crossing one wire over the other
# in turn along both. Between the wires, see-through (alpha 0), its colour the wire's dark (no light fringe as it's filtered).
T, CELLS, TILE, WIRE = 128, 4, 0.028, 0.00125
px = TILE / T
yy, xx = np.mgrid[0:T, 0:T].astype(np.float32) + 0.5
tx, ty = xx / T * CELLS, yy / T * CELLS
qa, qb = tx + ty, tx - ty                       # (wire A along x + y = n, wire B along x - y = n, in cells)
dist_a = np.abs((qa + 0.5) % 1.0 - 0.5) / math.sqrt(2) * (TILE / CELLS)
dist_b = np.abs((qb + 0.5) % 1.0 - 0.5) / math.sqrt(2) * (TILE / CELLS)
hw = WIRE / 2
alpha_a = np.clip((hw - dist_a) / px + 0.5, 0, 1)
alpha_b = np.clip((hw - dist_b) / px + 0.5, 0, 1)
DARK, SHINE = np.array(hx("#1c1d20"), np.float32), np.array(hx("#4a4c52"), np.float32)


def wire_colour(d):
    prof = np.clip(1 - (d / hw) ** 2, 0, 1)[..., None]
    return DARK[None, None, :] + (SHINE - DARK)[None, None, :] * prof * 0.85


col_a, col_b = wire_colour(dist_a), wire_colour(dist_b)
a_over = ((np.round(qa) + np.round(qb)) % 2 == 0)[..., None]
aa, ab = alpha_a[..., None], alpha_b[..., None]
# (one over the other, premultiplied: the upper's colour over the lower's where they cross)
c_a_on_b = col_a * aa + col_b * ab * (1 - aa)
c_b_on_a = col_b * ab + col_a * aa * (1 - ab)
alpha = alpha_a + alpha_b * (1 - alpha_a)
pre = np.where(a_over, c_a_on_b, c_b_on_a)
rgb = np.where(alpha[..., None] > 1e-4, pre / np.maximum(alpha[..., None], 1e-4), DARK[None, None, :])
MESH_PIC = image("TrashCanMesh", rgb.astype(np.float32), alpha=alpha.astype(np.float32))

M = {
    # (its colour as Blender and the game take it, linear: near black, a shade over the wires' darkest so the rims' round reads)
    "steel": pbr("TrashCanSteel", (0.03, 0.031, 0.035), rough=0.35, metal=0.5),
    "mesh": pbr("TrashCanMesh", (1, 1, 1), tex=MESH_PIC, rough=0.4, metal=0.5, blend=True),
}
M["mesh"].use_backface_culling = False     # (both sides: the far side's mesh seen through the near side's)
M["steel"].use_backface_culling = True


def ring(r, y, k):
    phi = PHI0 + 2 * math.pi * k / SEGS
    return P(r * math.cos(phi), y, r * math.sin(phi))


def out_from(f, centre):
    """face `f` turned to face away from `centre` (a point in Blender's frame)"""
    f.normal_update()
    if f.normal.dot(f.calc_center_median() - centre) < 0:
        f.normal_flip()


parts = []


def link(name, bm, mat, smooth):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = smooth(p)
    parts.append(o)
    return o


# ---------------------------------------------------------------- the frame: the two rims (tubes of four sides turned on their corners: round
# in the light, smooth) and the floor's disc (flat, laid in a ladder, its edge in the foot's rim)
bm = bmesh.new()
for rc, yc in ((R0, Y0), (R1, Y1)):
    tube = []
    for k in range(SEGS):
        phi = PHI0 + 2 * math.pi * k / SEGS
        out = Vector((math.cos(phi), 0, math.sin(phi)))
        mid = Vector((rc * math.cos(phi), yc, rc * math.sin(phi)))
        tube.append([bm.verts.new(P(*(mid + RT * (math.cos(t) * out + Vector((0, math.sin(t), 0)))))) for t in (0, math.pi / 2, math.pi, 1.5 * math.pi)])
    for k in range(SEGS):
        k2 = (k + 1) % SEGS
        phi = PHI0 + 2 * math.pi * (k + 0.5) / SEGS
        mid = P(rc * math.cos(phi), yc, rc * math.sin(phi))
        for j in range(4):
            j2 = (j + 1) % 4
            out_from(bm.faces.new((tube[k][j], tube[k2][j], tube[k2][j2], tube[k][j2])), mid)
disc = [bm.verts.new(ring(R0, FLOOR_Y, k)) for k in range(SEGS)]
ladder_fill(bm, disc)
for f in bm.faces:
    if all(abs(v.co.z - FLOOR_Y) < 1e-6 for v in f.verts):
        f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()
n_disc = sum(1 for f in bm.faces if all(abs(v.co.z - FLOOR_Y) < 1e-6 for v in f.verts))
frame = link("TrashCanFrame", bm, M["steel"], lambda p: abs(p.normal.z) < 0.999)

# ---------------------------------------------------------------- the mesh: one band of SEGS quads from the foot's rim's middle to the top's,
# smooth; laid out flat as the fan it's rolled from (`unrolled`), in tiles
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
foot = [bm.verts.new(ring(R0, Y0, k)) for k in range(SEGS)]
top = [bm.verts.new(ring(R1, Y1, k)) for k in range(SEGS)]


def unrolled(s, k):
    psi = 2 * math.pi * k / SEGS * SIN_A
    return (s * math.sin(psi) / TILE, s * math.cos(psi) / TILE)


for k in range(SEGS):
    k2 = (k + 1) % SEGS
    f = bm.faces.new((foot[k], foot[k2], top[k2], top[k]))
    # (facing out from the upright: Blender's z)
    f.normal_update()
    mid = f.calc_center_median()
    if f.normal.dot(Vector((mid.x, mid.y, 0))) < 0:
        f.normal_flip()
    for lp in f.loops:
        v = lp.vert
        on_top = v in top
        idx = (top if on_top else foot).index(v)
        # (the band's last quad closes onto the first verts: those take the fan's far edge, the seam)
        if k == SEGS - 1 and idx == 0:
            idx = SEGS
        lp[uvl].uv = unrolled(S0 + (L if on_top else 0.0), idx)
wire = link("TrashCanWire", bm, M["mesh"], lambda p: True)

root = bpy.data.objects.new("RoomTrashCan", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("TRASHCAN_TRIS", sum(tris.values()), tris, "disc faces", n_disc, "fan", round(S0, 3), round(S0 + L, 3), round(math.degrees(2 * math.pi * SIN_A), 1))
if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    # (from where the owner's was pictured (the inspection's front three-quarters), to set them side by side)
    cam.location = P(0.295, 0.375, 0.429)
    cam.rotation_euler = (P(0, 0.134, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.rotation_euler = (0.6, 0.2, 0.5)
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
    # (a floor under it, for the preview only: not exported)
    fl = bpy.data.objects.new("PreviewFloor", bpy.data.meshes.new("PreviewFloor"))
    fb = bmesh.new()
    bmesh.ops.create_grid(fb, x_segments=1, y_segments=1, size=0.6)
    fb.to_mesh(fl.data)
    fb.free()
    fl.data.materials.append(pbr("PreviewFloor", hx("#b9ad7d"), rough=0.8))
    bpy.context.collection.objects.link(fl)
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "roomTrashCan.glb"),
            os.path.join(PROJECT, "blender", "roomTrashCan.blend"), PREVIEW)
print("TRASHCAN_DONE")
