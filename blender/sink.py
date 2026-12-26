"""The kitchen's sink (流し台), Japanese, as an old shop's kitchen has it: sink.glb, node "Sink".

- The counter and its basin of terrazzo (人研ぎ: grey-white cement ground smooth, chips of black, grey, white and rust stone in it), a deep
  basin to the left with its corners rounded and a brass drain, a draining part to the right, a low upstand along the back (low, so the
  basin's seen over it from the room's open side).
- The cabinet under it of dark-stained sugi, its frame and panels: under the basin an opening hung with a noren of indigo cotton, a band of
  white waves across its foot, on a bamboo rod; to the right a pair of sliding doors of vertical slats over a board, each with its sunk
  pull; a wooden bar across the front with a cloth hung on it; a dark kick at its foot.
- A commercial stainless tap behind the basin, its gooseneck spout arching over it to an aerator, a single lever on top (it was a brass
  cross tap with a little bag of white cloth tied over its mouth).
- On the counter: a draining rack of stainless wire over a drip tray (item 1955; it was a basket of woven bamboo); a palm-fibre scrubber
  (棕櫚たわし) on its little dish; behind the basin, either side of the tap (the owner's, 2026-11-10): to its right the bar of soap on its dish
  (it stood by the basin's right, in the basket's way), to its left a pump bottle of dish soap (green, a white pump) and a two-tone sponge
  scourer; a hinoki hand pail with copper hoops at the far end.
- The counter one slab (the owner's, 2026-11-10: four boxes round the basin, overlapping where they met, each inked: black lines along the
  joins): the basin's opening cut through it with the basin's own round corners, its front edge rounded; the basin's walls on down from it.

The game's frame, its own size in metres (the room's units): y up, 1.55 across (x), 0.85 deep (z: the owner's, deeper than it was), the
counter's top 0.86 up; its front (the side the washer stands at) toward +z, the middle of its foot at the origin.

What stands on it is in sets of its own under the root, for the game to place each as a piece of its own (the owner's: they're split off):
SinkBasketSet (the draining rack, its tray and cup), SinkScrubSet (the palm scrubber on its dish), SinkSoapSet, SinkPailSet, SinkTowelSet
(the bar across the doors and the cloth on it); the tap stays with the sink, its handle (SinkTapHandle: the stem, the cross and its knobs,
the cap) a set of its own, turned by the game as the water's turned on and off.

The right of the cabinet is a dish dryer (烘碗機, the owner's: the washed plates are dried in it before they go back to the racks): a stainless
bezel, a black control strip with three buttons and a lamp (SinkDryerLamp, its own material: the game lights it), a door hinged along its foot
that drops open (SinkDryerDoor, a set of its own: the game turns it), a stainless frame round dark glass with a bar to pull it by; inside, a
stainless liner (the owner's: its dark cavity lay in the cabinet's planes and the wood showed through it) and a wire basket the plates stand
in (SinkDryerRack, a set of its own: the game slides it out as the door drops; the marks SinkDryerRack0 and 1 go with it), and a mark
SinkDryerRing where its progress ring is lit on the panel, SinkDryerSteam where the steam comes out. The cloth hangs on a bar on the cabinet's other end now (the dryer's door was behind
it), and beside that end stands a bin for the used sticks cleared off the customers' plates (SinkBinSet, a piece of its own).

Nodes the game finds: SinkSpoutTip (where the water comes out), SinkBasinFloor (the middle of the basin's floor: the dirty plates are set
down there), SinkFront (on the floor in front of the basin: where whoever's taking plates to or from it stands), SinkRackSlot0..2 (where a
washed plate stands in the rack: two in its first bay, one in its second; SinkRackFace the way they face; SinkRackBox0, 1 two corners of it), SinkDryerRack0 and 1 (the middles of the first and the last plate standing in the dryer), SinkBinTop (the
middle of the bin's mouth, a little down in it: the sticks stand there).

Run:
    blender -b --factory-startup --python blender/sink.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402
from common import *  # noqa: E402,F403
from textmask import picture, text_mask  # noqa: E402
from wareart import spline  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
seed(23)

W, D, H = 1.55, 0.85, 0.86      # across, deep (0.62 once), the counter's top
TT = 0.05                       # the counter's thickness
FRONT = D / 2 - 0.04            # the cabinet's face (the top overhangs it)
BASIN = (-0.71, -0.09, -0.28, 0.28)   # its opening: x from, x to, z from (back), z to (front)
BASIN_FLOOR = H - 0.22
DRAIN_R = 0.026                 # its drain's hole
UP = 0.07                       # the upstand along the back


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------------------------------------------------------------------------------------------- pictures
N = 512
u, v = grid01(N)
# (terrazzo: a grey-white ground, clouded, and in it chips of stone, black, mid grey, white and a few rust, at a few sizes)
ground = mix((0.8, 0.79, 0.76), (0.72, 0.71, 0.68), fbm(N, 6, 6, 4))
terr = ground.copy()
for cells, thr, col, k in ((90, 0.9, (0.18, 0.18, 0.19), 0.95), (140, 0.88, (0.5, 0.5, 0.5), 0.8), (110, 0.9, (0.96, 0.95, 0.93), 0.9),
                           (60, 0.95, (0.58, 0.38, 0.28), 0.85), (220, 0.86, (0.35, 0.35, 0.36), 0.7)):
    chip = smooth(thr, thr + 0.03, vnoise(N, cells, cells))
    terr = mix(terr, col, chip * k)
terr = terr * (0.96 + 0.06 * fbm(N, 64, 64, 2))[..., None]
terr_wet = terr * 0.86
# (the cabinet's sugi, stained dark: its grain running up it, a board's edge now and then)
grain = np.sin((u * 34 + (fbm(N, 2, 5, 4) - 0.5) * 0.9 + (fbm(N, 6, 2, 3) - 0.5) * 0.25) * 2 * math.pi) * 0.5 + 0.5
sugi = mix((0.34, 0.22, 0.14), (0.25, 0.155, 0.095), smooth(0.6, 1.0, grain) * 0.6)
sugi = sugi * (0.94 + 0.08 * fbm(N, 3, 12, 4))[..., None]
# (the indigo noren: aizome cotton, its weave, deeper and paler patches of the dye, a band of white waves (seigaiha) across its foot)
weave = 0.92 + 0.08 * (np.sin(u * 2 * math.pi * 120) * np.sin(v * 2 * math.pi * 120) * 0.5 + 0.5)
indigo = mix((0.12, 0.17, 0.33), (0.18, 0.25, 0.44), fbm(N, 5, 5, 4)) * weave[..., None]
wv = np.zeros((N, N), np.float32)
for row in range(3):
    cy = 0.06 + row * 0.055
    for k in range(-1, 9):
        cx = (k + (row % 2) * 0.5) / 8
        dist = np.hypot((u - cx) * 1.0, (v - cy) * 1.0)
        for rr in (0.05, 0.035, 0.02):
            wv = np.maximum(wv, smooth(0.004, 0.0, np.abs(dist - rr)) * (v > cy))
indigo = mix(indigo, (0.93, 0.93, 0.9), wv * 0.92)
indigo = mix(indigo, (0.93, 0.93, 0.9), smooth(0.006, 0.0, np.abs(v - 0.24)) * 0.9)
# (its folds hanging down it (item 95, its mesh one row now): soft light and shade in vertical bands, three folds to a panel's width (u 0.75),
# deeper toward its foot where the cloth swings out, the bands a little uneven)
NOREN_FOLDS = 0.86 + 0.14 * np.cos(u * 2 * math.pi / 0.25 + 0.6 * fbm(N, 3, 1, 2)) * (0.5 + 0.5 * (1 - v))
indigo = indigo * NOREN_FOLDS[..., None]
# (woven bamboo, a twill (網代) as a draining basket's is (the owner's, 2026-11-11: finer made): flat strips two over and two under, each row
# stepped one along, so the weave runs in diagonals; each strip rounded across (lit along its middle, shaded at its edges), its own shade, a
# dark gap between them, the skin's fine fibres along it)
strips = 24
su, sv = np.floor(u * strips), np.floor(v * strips)
fu, fv = (u * strips) % 1, (v * strips) % 1
m_ = (su + sv) % 4
over = m_ < 2
# (a strip across (over) runs two cells along u, one going down (under) two along v: dark only along its edges and where it dives under)
across = np.where(over, fv, fu)
along_ = np.where(over, fu, fv)
end0 = (m_ == 0) | (m_ == 2)
edge = smooth(0.0, 0.14, np.minimum(across, 1 - across))
dive = np.where(end0, smooth(0.0, 0.22, along_), smooth(0.0, 0.22, 1 - along_))
cell = np.where(over, np.floor((su - m_) / 2) * 13 + sv, np.floor((sv - (m_ - 2)) / 2) * 7 + su * 3)
shade = 0.86 + 0.14 * np.sin(cell * 2.7) * np.cos(cell * 1.3)
round_ = 0.7 + 0.3 * np.sin(np.clip(across, 0, 1) * math.pi) ** 0.5
fibre = 0.93 + 0.07 * np.sin((np.where(over, v, u) * strips * 7 + np.where(over, u, v) * 2) * 2 * math.pi)
k_ = shade * round_ * fibre * (0.35 + 0.65 * edge * (0.55 + 0.45 * dive))
bamboo = np.stack([0.82 * k_, 0.68 * k_, 0.42 * k_], -1)
# (the strips going down a little darker and browner: in the shade of those across them)
bamboo = bamboo * np.where(over, 1.0, 0.8)[..., None]
# (hinoki for the pail: pale, a fine straight grain)
hin = mix((0.86, 0.74, 0.55), (0.76, 0.62, 0.42), smooth(0.6, 1.0, np.sin((u * 40 + fbm(N, 2, 4, 3)) * 2 * math.pi) * 0.5 + 0.5) * 0.6)
# (palm fibre: brown, coarse, its fibres all one way)
palm = mix((0.36, 0.22, 0.12), (0.52, 0.34, 0.18), vnoise(N, 4, 180)) * (0.85 + 0.15 * vnoise(N, 3, 400))[..., None]
# (the cloth on the bar: white cotton, a blue line at each end)
cloth = np.ones((N, N, 3), np.float32) * np.array((0.93, 0.92, 0.88), np.float32) * weave[..., None]
cloth = mix(cloth, (0.2, 0.3, 0.55), ((np.abs(v - 0.1) < 0.02) | (np.abs(v - 0.9) < 0.02)).astype(np.float32))

M = {
    "terrazzo": pbr("SinkTerrazzo", (1, 1, 1), tex=image("sink_terrazzo", np.clip(terr, 0, 1).astype(np.float32)), rough=0.35, coat=0.2),
    "basin": pbr("SinkTerrazzoWet", (1, 1, 1), tex=image("sink_terrazzo_wet", np.clip(terr_wet, 0, 1).astype(np.float32)), rough=0.2, coat=0.5),
    "sugi": pbr("SinkSugi", (1, 1, 1), tex=image("sink_sugi", np.clip(sugi, 0, 1).astype(np.float32)), rough=0.5),
    "kick": pbr("SinkKick", lin("#1a120c"), rough=0.6),
    "noren": pbr("SinkNoren", (1, 1, 1), tex=image("sink_noren", np.clip(indigo, 0, 1).astype(np.float32)), rough=0.9),
    "bamboo": pbr("SinkBamboo", (1, 1, 1), tex=image("sink_bamboo", np.clip(bamboo, 0, 1).astype(np.float32)), rough=0.6),
    "rod": pbr("SinkRod", lin("#b8a066"), rough=0.4),
    "brass": pbr("SinkBrass", lin("#c9a14a"), rough=0.25, metal=1.0),
    "copper": pbr("SinkCopper", lin("#b8734a"), rough=0.3, metal=1.0),
    "drain": pbr("SinkDrain", lin("#2b2620"), rough=0.6),
    "rubber": pbr("SinkRubber", lin("#232120"), rough=0.75),
    "bag": pbr("SinkBag", lin("#f2f0ea"), rough=0.9),
    "plate": pbr("SinkPlate", lin("#f4f1ea"), rough=0.3),
    "rim": pbr("SinkPlateRim", lin("#2c4f8a"), rough=0.3),
    "palm": pbr("SinkPalm", (1, 1, 1), tex=image("sink_palm", np.clip(palm, 0, 1).astype(np.float32)), rough=0.95),
    "soap": pbr("SinkSoap", lin("#f3efe2"), rough=0.5),
    "dish": pbr("SinkDish", lin("#9fc2b0"), rough=0.2, coat=0.6),
    "hinoki": pbr("SinkHinoki", (1, 1, 1), tex=image("sink_hinoki", np.clip(hin, 0, 1).astype(np.float32)), rough=0.55),
    "cloth": pbr("SinkCloth", (1, 1, 1), tex=image("sink_cloth", np.clip(cloth, 0, 1).astype(np.float32)), rough=0.9),
    "steel": pbr("SinkSteel", lin("#c9ccd0"), rough=0.3, metal=1.0),
    # (the tap's brushed stainless (the owner's: a commercial kitchen's, #e0e0e0, rough 0.2, metal 0.9))
    "faucet": pbr("SinkSteelTap", lin("#e0e0e0"), rough=0.2, metal=0.9),
    "panel": pbr("SinkPanel", lin("#1c1d20"), rough=0.25),
    "button": pbr("SinkButton", lin("#d8d8d2"), rough=0.4),
    "lamp": pbr("SinkLamp", lin("#3a3a36"), rough=0.3),
    "glass": pbr("SinkGlass", lin("#3a4652"), rough=0.1),
    "cavity": pbr("SinkCavity", lin("#2e3134"), rough=0.6),
    # (the dryer's liner: bright stainless (the owner's: #d1d5db, metal 0.85, rough 0.25))
    "inner": pbr("SinkDryerLiner", lin("#d1d5db"), rough=0.25, metal=0.85),
    # (the dish soap: its bottle a pale see-through green, the soap in it green, the pump white; the sponge's scourer dark green, its sponge yellow)
    "soapbottle": pbr("SinkSoapBottle", lin("#cfe8cf"), rough=0.2),
    "soapgreen": pbr("SinkSoapGreen", lin("#3f9a4a"), rough=0.3),
    "pump": pbr("SinkPump", lin("#f2f2ee"), rough=0.4),
    "scour": pbr("SinkScour", lin("#2f5a2a"), rough=0.9),
    "sponge": pbr("SinkSponge", lin("#f2c84a"), rough=0.85),
}
parts = []


def box_uv(o, tile=0.5):
    """lay every face's picture flat on it at its true size (a picture every `tile` across), from whichever side it faces"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    uvl = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        for loop in f.loops:
            c = o.matrix_world @ loop.vert.co
            if abs(n.z) >= max(abs(n.x), abs(n.y)):
                loop[uvl].uv = (c.x / tile, c.y / tile)
            elif abs(n.x) >= abs(n.y):
                loop[uvl].uv = (c.y / tile, c.z / tile)
            else:
                loop[uvl].uv = (c.x / tile, c.z / tile)
    bm.to_mesh(o.data)
    bm.free()


def box(name, x0, x1, y0, y1, z0, z1, mat, bev=0.0, seg=2, tile=0.5):
    """a box from its extents (the game's frame), its picture laid at its true size; bevelled along its edges if bev (a bevel of 3 mm or
    less isn't kept: it reads as nothing at the game's distance and cost 96 triangles a box; wider ones in at most two steps)"""
    if bev <= 0.003:
        bev = 0.0
    seg = min(seg, 2)
    bpy.ops.mesh.primitive_cube_add(size=1, location=P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = active()
    o.scale = (x1 - x0, z1 - z0, y1 - y0)
    apply_scale(o)
    if bev:
        b = bevel(o, bev, seg)
        b.limit_method = "NONE"
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=b.name)
    box_uv(o, tile)
    finish(o, name, M[mat], smooth_shade=False)
    parts.append(o)
    return o


def cyl(name, x, y0, y1, z, r, mat, seg=16, r1=None):
    """an upright cylinder from y0 to y1 at (x, z), r across (and r1 at its top, if given)"""
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r1 is None else r1, depth=y1 - y0, location=P(x, (y0 + y1) / 2, z))
    o = active()
    cyl_uv(o)
    finish(o, name, M[mat])
    for p in o.data.polygons:
        p.use_smooth = abs(p.normal.z) < 0.9
    parts.append(o)
    return o


def tube(name, pts, r, mat, res=6, sides=10):
    """a round rod along the points (the game's frame), as a curve made a mesh"""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = max(1, sides // 4 - 1)
    cu.resolution_u = res
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = P(*p)
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    o = active()
    o.data.materials.append(M[mat])
    for p in o.data.polygons:
        p.use_smooth = True
    parts.append(o)
    return o


def empty(name, x, y, z):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location = P(x, y, z)
    parts.append(e)
    return e


# ---------------------------------------------------------------------------------------------------- the counter and its basin
x0, x1, zb, zf = BASIN
# (the top: one slab of terrazzo, the basin's opening cut through it, its corners rounded as the basin's are (4 cm round, four steps); its
# front edge rounded; the opening's walls the slab's own down through its thickness, the basin's on from there (one under the other, none in
# another's plane))
bpy.ops.mesh.primitive_cube_add(size=1, location=P(0, H - TT / 2, 0))
top = active()
top.scale = (W, D, TT)
apply_scale(top)
bpy.ops.mesh.primitive_cube_add(size=1, location=P((x0 + x1) / 2, H - TT / 2, (zb + zf) / 2))
cut = active()
cut.scale = (x1 - x0, zf - zb, TT * 3)
apply_scale(cut)
bm = bmesh.new()
bm.from_mesh(cut.data)
bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized().z) > 0.9], offset=0.05, segments=4,
                affect="EDGES", profile=0.5)
bm.to_mesh(cut.data)
bm.free()
bo = top.modifiers.new("cut", "BOOLEAN")
bo.operation = "DIFFERENCE"
bo.object = cut
bo.solver = "EXACT"
bpy.context.view_layer.objects.active = top
bpy.ops.object.modifier_apply(modifier=bo.name)
bpy.data.objects.remove(cut, do_unlink=True)
# (every face its one material: the boolean left the slab an empty slot, and the terrazzo, given after it, went unused)
top.data.materials.clear()
for p_ in top.data.polygons:
    p_.material_index = 0
# (its front edge rounded: the long edge along the front of its top)
bm = bmesh.new()
bm.from_mesh(top.data)
front = [e for e in bm.edges if all(abs(v_.co.y + D / 2) < 1e-4 and abs(v_.co.z - H) < 1e-4 for v_ in e.verts)]
bmesh.ops.bevel(bm, geom=front, offset=0.012, segments=3, affect="EDGES", profile=0.5)
bm.to_mesh(top.data)
bm.free()
box_uv(top, 0.5)
finish(top, "SinkTop", M["terrazzo"], smooth_shade=False)
parts.append(top)
# (the basin: its walls and floor, seen from inside, its upright corners rounded; its walls up to the slab's underside, where the slab's
# own cut goes on)
bpy.ops.mesh.primitive_cube_add(size=1, location=P((x0 + x1) / 2, (BASIN_FLOOR + H - TT) / 2, (zb + zf) / 2))
bas = active()
bas.scale = (x1 - x0, zf - zb, H - TT - BASIN_FLOOR)
apply_scale(bas)
bm = bmesh.new()
bm.from_mesh(bas.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z > 0.9], context="FACES")
bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized().z) > 0.9], offset=0.05, segments=4,
                affect="EDGES", profile=0.5)
bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not e.is_boundary and abs((e.verts[0].co - e.verts[1].co).normalized().z) < 0.1
                          and min(v_.co.z for v_ in e.verts) < bas.dimensions.z * -0.49], offset=0.025, segments=3, affect="EDGES", profile=0.5)
# (the drain dug through its floor (the owner's, 2026-11-11: a hole, and the plug to stop it): its floor face taken out and its edge joined
# to the hole's ring in quads, each of its edge's corners to the point of the ring the same way round from the middle)
_zmin = min(v_.co.z for v_ in bm.verts)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(abs(v_.co.z - _zmin) < 1e-5 for v_ in f.verts)], context="FACES")
_edge = [v_ for v_ in bm.verts if abs(v_.co.z - _zmin) < 1e-5 and v_.is_boundary]
_edge.sort(key=lambda v_: math.atan2(v_.co.y, v_.co.x))
_hole = [bm.verts.new((DRAIN_R * math.cos(math.atan2(v_.co.y, v_.co.x)), DRAIN_R * math.sin(math.atan2(v_.co.y, v_.co.x)), _zmin)) for v_ in _edge]
for i in range(len(_edge)):
    j = (i + 1) % len(_edge)
    f = bm.faces.new((_edge[i], _edge[j], _hole[j], _hole[i]))
    f.normal_update()
    if f.normal.z > 0:
        f.normal_flip()
DRAIN_N = len(_edge)
bmesh.ops.reverse_faces(bm, faces=bm.faces)
bm.to_mesh(bas.data)
bm.free()
box_uv(bas, 0.5)
finish(bas, "SinkBasin", M["basin"])
parts.append(bas)
# (its drain: a brass cup down from the hole, seen from inside it, as deep as there's room above the cabinet's top under the basin (BY);
# its foot dark, two brass bars across it a little down; a brass flange
# round its mouth over the floor's edge (a ring: its top and its outer side, no cap into the middle))
DX, DZ = (x0 + x1) / 2, (zb + zf) / 2
DRAIN_D = 0.0105
bm = bmesh.new()
_top = [bm.verts.new(P(DX + DRAIN_R * math.cos(a), BASIN_FLOOR, DZ + DRAIN_R * math.sin(a))) for a in (k * 2 * math.pi / 20 for k in range(20))]
_bot = [bm.verts.new(P(DX + DRAIN_R * math.cos(a), BASIN_FLOOR - DRAIN_D, DZ + DRAIN_R * math.sin(a))) for a in (k * 2 * math.pi / 20 for k in range(20))]
for i in range(20):
    j = (i + 1) % 20
    f = bm.faces.new((_top[i], _top[j], _bot[j], _bot[i]))
    f.normal_update()
    # (facing in, toward its middle)
    c_ = f.calc_center_median()
    if f.normal.dot(Vector((P(DX, 0, DZ).x - c_.x, P(DX, 0, DZ).y - c_.y, 0))) < 0:
        f.normal_flip()
pipe = bpy.data.objects.new("SinkDrainPipe", bpy.data.meshes.new("SinkDrainPipe"))
bm.to_mesh(pipe.data)
bm.free()
bpy.context.collection.objects.link(pipe)
finish(pipe, "SinkDrainPipe", M["brass"])
parts.append(pipe)
cyl("SinkDrainHole", DX, BASIN_FLOOR - DRAIN_D + 0.0003, BASIN_FLOOR - DRAIN_D + 0.0008, DZ, DRAIN_R - 0.001, "drain", seg=20)
for k, (ax, az) in enumerate(((1, 0), (0, 1))):
    hw = DRAIN_R - 0.0015
    box(f"SinkDrainBar{k}", DX - (hw if ax else 0.002), DX + (hw if ax else 0.002), BASIN_FLOOR - 0.0045 - k * 0.0025, BASIN_FLOOR - 0.0025 - k * 0.0025,
        DZ - (hw if az else 0.002), DZ + (hw if az else 0.002), "brass")
bm = bmesh.new()
FL_IN, FL_OUT, FL_H = DRAIN_R - 0.002, DRAIN_R + 0.011, 0.0025
_ri, _ro, _rb = [], [], []
for k in range(20):
    a = k * 2 * math.pi / 20
    _ri.append(bm.verts.new(P(DX + FL_IN * math.cos(a), BASIN_FLOOR + FL_H, DZ + FL_IN * math.sin(a))))
    _ro.append(bm.verts.new(P(DX + FL_OUT * math.cos(a), BASIN_FLOOR + FL_H, DZ + FL_OUT * math.sin(a))))
    _rb.append(bm.verts.new(P(DX + FL_OUT * math.cos(a), BASIN_FLOOR, DZ + FL_OUT * math.sin(a))))
for i in range(20):
    j = (i + 1) % 20
    f = bm.faces.new((_ri[i], _ri[j], _ro[j], _ro[i]))
    f.normal_update()
    if f.normal.z < 0:
        f.normal_flip()
    f = bm.faces.new((_ro[i], _ro[j], _rb[j], _rb[i]))
    f.normal_update()
    if f.normal.dot(f.calc_center_median() - P(DX, BASIN_FLOOR, DZ)) < 0:
        f.normal_flip()
flange = bpy.data.objects.new("SinkDrainRing", bpy.data.meshes.new("SinkDrainRing"))
bm.to_mesh(flange.data)
bm.free()
bpy.context.collection.objects.link(flange)
finish(flange, "SinkDrainRing", M["brass"], smooth_shade=False)
parts.append(flange)
empty("SinkBasinFloor", DX, BASIN_FLOOR + 0.005, DZ + 0.03)
# (the plug (栓): black rubber, tapered, its top a little proud of the flange when it's in, a brass ring on top to lift it by; the game lifts
# it out and lays it by the drain, and puts it back)
bm = bmesh.new()
_pr = []
for y_, r_ in ((BASIN_FLOOR - DRAIN_D + 0.0015, DRAIN_R - 0.003), (BASIN_FLOOR + FL_H + 0.004, DRAIN_R + 0.004), (BASIN_FLOOR + FL_H + 0.008, DRAIN_R + 0.002)):
    _pr.append([bm.verts.new(P(DX + r_ * math.cos(a), y_, DZ + r_ * math.sin(a))) for a in (k * 2 * math.pi / 16 for k in range(16))])
for r0_, r1_ in zip(_pr, _pr[1:]):
    for i in range(16):
        j = (i + 1) % 16
        f = bm.faces.new((r0_[i], r0_[j], r1_[j], r1_[i]))
        f.normal_update()
        if f.normal.dot(f.calc_center_median() - P(DX, f.calc_center_median().z, DZ)) < 0:
            f.normal_flip()
for ring_, up_ in ((_pr[0], False), (_pr[-1], True)):
    for f in ladder_fill(bm, ring_):
        f.normal_update()
        if (f.normal.z > 0) != up_:
            f.normal_flip()
plug = bpy.data.objects.new("SinkPlug", bpy.data.meshes.new("SinkPlug"))
bm.to_mesh(plug.data)
bm.free()
bpy.context.collection.objects.link(plug)
finish(plug, "SinkPlug", M["rubber"], smooth_shade=False)
parts.append(plug)
bpy.ops.mesh.primitive_torus_add(major_radius=0.008, minor_radius=0.0022, major_segments=12, minor_segments=6,
                                 location=P(DX, BASIN_FLOOR + FL_H + 0.008 + 0.008, DZ), rotation=(math.pi / 2, 0, 0))
finish(active(), "SinkPlugRing", M["brass"])
parts.append(active())
# (the water held in the basin with the plug in: a sheet the basin's own shape, its rounded corners, at its floor; the game lifts it as it
# fills, up to the overflow (SinkWaterTop), and hides it empty)
bm = bmesh.new()
_hx, _hz, _cr = (x1 - x0) / 2 - 0.002, (zf - zb) / 2 - 0.002, 0.048
_wr = []
for qx, qz, a0 in ((-_hx + _cr, -_hz + _cr, math.pi), (_hx - _cr, -_hz + _cr, 1.5 * math.pi), (_hx - _cr, _hz - _cr, 0.0), (-_hx + _cr, _hz - _cr, 0.5 * math.pi)):
    for k in range(5):
        a = a0 + k / 4 * math.pi / 2
        _wr.append(bm.verts.new(P(DX + qx + math.cos(a) * _cr, BASIN_FLOOR + 0.001, DZ + qz + math.sin(a) * _cr)))
for f in ladder_fill(bm, _wr):
    f.normal_update()
    if f.normal.z < 0:
        f.normal_flip()
water = bpy.data.objects.new("SinkWater", bpy.data.meshes.new("SinkWater"))
bm.to_mesh(water.data)
bm.free()
bpy.context.collection.objects.link(water)
finish(water, "SinkWater", M["drain"], smooth_shade=False)
parts.append(water)
# (the overflow (溢水口) in the basin's back wall near its top: a brass plate with a dark slot in it; the water never rises past its foot)
OVER_Y = H - TT - 0.045
box("SinkOverflow", DX - 0.026, DX + 0.026, OVER_Y - 0.008, OVER_Y + 0.016, zb + 0.0005, zb + 0.0025, "brass")
box("SinkOverflowSlot", DX - 0.017, DX + 0.017, OVER_Y - 0.001, OVER_Y + 0.009, zb + 0.0025, zb + 0.0032, "drain")
empty("SinkWaterTop", DX, OVER_Y - 0.008, DZ)
# (the low upstand along the back)
box("SinkUpstand", -W / 2, W / 2, H, H + UP, -D / 2, -D / 2 + 0.04, "terrazzo", bev=0.008, seg=3)

# ---------------------------------------------------------------------------------------------------- the cabinet
# (the body round the basin: under it, and in front, behind and either side of it up to the top, so the basin's hollow stays open)
BZ0, BZ1, BY = -D / 2 + 0.02, FRONT - 0.012, BASIN_FLOOR - 0.012
MID = -0.02                                  # the middle stile, between the basin's side and the dryer
# (to the right of the middle stile it's hollow, for the dish dryer: there the body stands only behind the dryer's cavity and under it)
DX0, DX1 = MID + 0.02, W / 2 - 0.05           # the dryer's front, from the middle stile to the end stile
DY0, DY1 = 0.12, H - TT - 0.045              # from over the foot rail to under the top rail
ZF = FRONT + 0.006                           # its face
CAV = (DX0 + 0.025, DX1 - 0.025, DY0 + 0.02, BY - 0.006, ZF - 0.42, ZF - 0.012)   # its cavity: x, y and z from–to
box("SinkBody", -W / 2 + 0.01, MID, 0.08, BY, BZ0, BZ1, "sugi", tile=0.6)
# (behind the dryer's liner and under it, each 4 mm clear of it: they lay in the liner's planes and the wood showed through it)
box("SinkBodyR", MID, W / 2 - 0.01, 0.08, BY, BZ0, CAV[4] - 0.004, "sugi", tile=0.6)
box("SinkBodyRFoot", MID, W / 2 - 0.01, 0.08, CAV[2] - 0.004, CAV[4] - 0.004, BZ1, "sugi", tile=0.6)
box("SinkBodyFront", -W / 2 + 0.01, W / 2 - 0.01, BY, H - TT, zf + 0.006, BZ1, "sugi", tile=0.6)
box("SinkBodyBack", -W / 2 + 0.01, W / 2 - 0.01, BY, H - TT, BZ0, zb - 0.006, "sugi", tile=0.6)
box("SinkBodyLeft", -W / 2 + 0.01, x0 - 0.006, BY, H - TT, zb - 0.006, zf + 0.006, "sugi", tile=0.6)
box("SinkBodyRight", x1 + 0.006, W / 2 - 0.01, BY, H - TT, zb - 0.006, zf + 0.006, "sugi", tile=0.6)
box("SinkKick", -W / 2 + 0.03, W / 2 - 0.03, 0.0, 0.08, -D / 2 + 0.04, FRONT - 0.06, "kick")
# (the front's frame: stiles at both ends and in the middle, a rail under the top and one at the foot)
for x_ in (-W / 2 + 0.01, MID - 0.02, W / 2 - 0.05):
    box(f"SinkStile{x_:+.2f}", x_, x_ + 0.04, 0.08, H - TT, FRONT - 0.012, FRONT + 0.008, "sugi", bev=0.002, tile=0.6)
box("SinkRailTop", -W / 2 + 0.01, W / 2 - 0.01, H - TT - 0.045, H - TT, FRONT - 0.012, FRONT + 0.008, "sugi", bev=0.002, tile=0.6)
box("SinkRailFoot", -W / 2 + 0.01, W / 2 - 0.01, 0.08, 0.12, FRONT - 0.012, FRONT + 0.008, "sugi", bev=0.002, tile=0.6)
# (under the basin: the opening's inside dark, a noren hung across it on a bamboo rod: two panels, a little wavy, split down the middle.
# The dark is a thin board on the body's face, behind the noren and inside the frame: it stood 0.19 back once, up through the basin's floor,
# a black band across the basin)
box("SinkHollow", -W / 2 + 0.05, MID - 0.02, 0.12, H - TT - 0.045, BZ1 + 0.001, BZ1 + 0.004, "kick")
rod_y = H - TT - 0.06
tube("SinkNorenRod", [(-W / 2 + 0.03, rod_y, FRONT + 0.02), (MID + 0.0, rod_y, FRONT + 0.02)], 0.008, "rod", res=3, sides=8)
for k, (a, b) in enumerate(((-W / 2 + 0.06, -0.39), (-0.375, MID - 0.03))):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    # (6 across, one down: its sway across kept, its hang straight (item 95, the owner's, 2026-11-14: "too many faces, do it with the
    # picture"; 12 by 6, 144 faces a panel, before): the folds' light and shade in its picture (NOREN_FOLDS))
    NX, NY = 6, 1
    top_, bot_ = rod_y - 0.004, 0.14
    grid = [[bm.verts.new(P(a + (b - a) * i / NX, top_ + (bot_ - top_) * j / NY, FRONT + 0.022 + 0.008 * math.sin(i / NX * math.pi * 3 + k) * (j / NY)))
             for i in range(NX + 1)] for j in range(NY + 1)]
    for j in range(NY):
        for i in range(NX):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for loop, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                loop[uvl].uv = ((a + (b - a) * ii / NX + W / 2) / 0.8, 1 - jj / NY)
    me = bpy.data.meshes.new(f"SinkNoren{k}")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(f"SinkNoren{k}", me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M["noren"])
    for p in o.data.polygons:
        p.use_smooth = True
    parts.append(o)
# (to the right: the dish dryer let into the cabinet. Its cavity first: a box open at its front, its inside faces dark, the body round it)
bm = bmesh.new()
cx0, cx1, cy0, cy1, cz0, cz1 = CAV
vs = [bm.verts.new(P(x_, y_, z_)) for x_ in (cx0, cx1) for y_ in (cy0, cy1) for z_ in (cz0, cz1)]
idx = lambda i, j, k: vs[i * 4 + j * 2 + k]
# (each face wound to face in: back, floor, ceiling, the two sides; no front)
for quad in (((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)), ((0, 0, 0), (0, 0, 1), (1, 0, 1), (1, 0, 0)),
             ((0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)), ((0, 0, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1)),
             ((1, 0, 0), (1, 0, 1), (1, 1, 1), (1, 1, 0))):
    bm.faces.new([idx(*q) for q in quad])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bmesh.ops.reverse_faces(bm, faces=bm.faces)
me = bpy.data.meshes.new("SinkDryerCavity")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("SinkDryerCavity", me)
bpy.context.collection.objects.link(o)
o.data.materials.append(M["inner"])
for p_ in o.data.polygons:
    p_.use_smooth = False
parts.append(o)
# (its basket, wire: a frame along its floor and one round its rim, uprights at its corners, two rows of tines the plates stand between; it
# slides out as the door drops (its holder at its front foot). Each wire a thin square-sectioned rod, a mesh for each kind)
RX0, RX1, RZ0, RZ1 = cx0 + 0.015, cx1 - 0.015, cz0 + 0.03, cz1 - 0.03
RY0, RY1 = cy0 + 0.012, cy0 + 0.1
WIRE_R = 0.0022


def wire_set(name, runs, caps=False):
    """thin square-section wires, each run a straight (a, b) in the game's frame, all of them one mesh: 4 long faces a run (8 triangles),
    and a cap at the far end if asked (a tine's tip). 6-sided round rods before, one mesh each: the rack was 880 triangles"""
    bm_ = bmesh.new()
    for a_, b_ in runs:
        a_, b_ = Vector(P(*a_)), Vector(P(*b_))
        d = (b_ - a_).normalized()
        u = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized() * WIRE_R
        v = d.cross(u).normalized() * WIRE_R
        ring_a = [bm_.verts.new(a_ + c) for c in (u + v, -u + v, -u - v, u - v)]
        ring_b = [bm_.verts.new(b_ + c) for c in (u + v, -u + v, -u - v, u - v)]
        for i in range(4):
            j = (i + 1) % 4
            bm_.faces.new((ring_a[i], ring_a[j], ring_b[j], ring_b[i]))
        if caps:
            bm_.faces.new(ring_b)
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M["steel"])
    for p_ in o.data.polygons:
        p_.use_smooth = False
    parts.append(o)
    return o


ring_runs = []
for y_ in (RY0, RY1):
    c_ = ((RX0, y_, RZ0), (RX1, y_, RZ0), (RX1, y_, RZ1), (RX0, y_, RZ1), (RX0, y_, RZ0))
    ring_runs += list(zip(c_[:-1], c_[1:]))
wire_set("SinkRackWireRings", ring_runs)
wire_set("SinkRackWirePosts", [((xx, RY0, zz), (xx, RY1, zz)) for xx, zz in ((RX0, RZ0), (RX1, RZ0), (RX1, RZ1), (RX0, RZ1))])
# (the floor's cross wires, and the tines: two rows along it, a plate standing between each pair)
TINE_ROWS = (ZF - 0.29, ZF - 0.13)
NT = 13
floor_runs = [(((RX0 + (RX1 - RX0) * (k + 0.5) / 6), RY0, RZ0), ((RX0 + (RX1 - RX0) * (k + 0.5) / 6), RY0, RZ1)) for k in range(6)]
floor_runs += [((RX0, RY0, zz), (RX1, RY0, zz)) for zz in TINE_ROWS]
wire_set("SinkRackWireFloor", floor_runs)
wire_set("SinkRackWireTines", [((RX0 + 0.02 + (RX1 - RX0 - 0.04) * k / (NT - 1), RY0, zz), (RX0 + 0.02 + (RX1 - RX0 - 0.04) * k / (NT - 1), RY0 + 0.075, zz))
                               for zz in TINE_ROWS for k in range(NT)], caps=True)
RACK_AT = ((cx0 + cx1) / 2, cy0, cz1)
# (where the first and the last plate stand: in the basket, upright, in a row along it (they go with it as it slides))
empty("SinkDryerRack0", cx0 + 0.09, cy0 + 0.035 + 0.16, ZF - 0.21)
empty("SinkDryerRack1", cx1 - 0.09, cy0 + 0.035 + 0.16, ZF - 0.21)
# (the bezel round it: stainless, the control strip across its top black, three buttons and the lamp)
PY0 = BY - 0.004
box("SinkDryerBezelTop", DX0, DX1, PY0, DY1, ZF - 0.012, ZF, "steel", bev=0.002)
box("SinkDryerBezelFoot", DX0, DX1, DY0, CAV[2], ZF - 0.012, ZF, "steel", bev=0.002)
box("SinkDryerBezelL", DX0, CAV[0], CAV[2], PY0, ZF - 0.012, ZF, "steel", bev=0.002)
box("SinkDryerBezelR", CAV[1], DX1, CAV[2], PY0, ZF - 0.012, ZF, "steel", bev=0.002)
box("SinkDryerPanel", DX0 + 0.03, DX1 - 0.03, PY0 + 0.018, DY1 - 0.018, ZF, ZF + 0.005, "panel", bev=0.002)
for k, bx in enumerate((DX0 + 0.1, DX0 + 0.16, DX0 + 0.22)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.011, depth=0.006, location=P(bx, (PY0 + DY1) / 2, ZF + 0.007), rotation=(math.pi / 2, 0, 0))
    o = active()
    finish(o, f"SinkDryerButton{k}", M["button"])
    parts.append(o)
bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=0.008, depth=0.006, location=P(DX1 - 0.09, (PY0 + DY1) / 2, ZF + 0.007), rotation=(math.pi / 2, 0, 0))
o = active()
finish(o, "SinkDryerLamp", M["lamp"])
parts.append(o)
# (where its progress ring is lit, on the panel between the buttons and the lamp; where the steam comes out, at the top of its opening)
empty("SinkDryerRing", DX1 - 0.16, (PY0 + DY1) / 2, ZF + 0.0056)
empty("SinkDryerSteam", (cx0 + cx1) / 2, cy1 - 0.02, ZF + 0.03)
# (its door, hinged along its foot (the set's own place, SinkDryerDoor): a stainless frame round a pane of dark glass, a bar along its top
# to pull it down by)
GY0, GY1 = CAV[2] + 0.004, PY0 - 0.004
gx0, gx1 = CAV[0] + 0.004, CAV[1] - 0.004
box("SinkDryerDoorBarFoot", gx0, gx1, GY0, GY0 + 0.05, ZF, ZF + 0.02, "steel", bev=0.003)
box("SinkDryerDoorBarTop", gx0, gx1, GY1 - 0.07, GY1, ZF, ZF + 0.02, "steel", bev=0.003)
box("SinkDryerDoorBarL", gx0, gx0 + 0.04, GY0 + 0.05, GY1 - 0.07, ZF, ZF + 0.02, "steel", bev=0.003)
box("SinkDryerDoorBarR", gx1 - 0.04, gx1, GY0 + 0.05, GY1 - 0.07, ZF, ZF + 0.02, "steel", bev=0.003)
box("SinkDryerGlass", gx0 + 0.04, gx1 - 0.04, GY0 + 0.05, GY1 - 0.07, ZF + 0.008, ZF + 0.012, "glass")
tube("SinkDryerHandle", [(gx0 + 0.07, GY1 - 0.035, ZF + 0.045), (gx1 - 0.07, GY1 - 0.035, ZF + 0.045)], 0.007, "steel", res=1, sides=8)
for hx in (gx0 + 0.07, gx1 - 0.07):
    box(f"SinkDryerHandlePost{hx:.2f}", hx - 0.006, hx + 0.006, GY1 - 0.041, GY1 - 0.029, ZF + 0.02, ZF + 0.045, "steel")
DOOR_HINGE = ((gx0 + gx1) / 2, GY0, ZF + 0.01)
# (a wooden bar across the cabinet's other end, toward its back, a cloth hung over it (it hung across the right's doors, where the dryer is))
TX = -W / 2 - 0.035
tube("SinkTowelBar", [(TX, H - TT - 0.03, -0.36), (TX, H - TT - 0.03, -0.06)], 0.008, "rod", res=3, sides=8)
for z_ in (-0.36, -0.06):
    box(f"SinkTowelPeg{z_:.2f}", -W / 2 - 0.035, -W / 2 + 0.002, H - TT - 0.04, H - TT - 0.02, z_ - 0.008, z_ + 0.008, "sugi")
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
cl = []
for j in range(9):
    t = j / 8
    if t < 0.5:
        a_ = math.pi * t / 0.5
        y_, x_ = H - TT - 0.03 + 0.012 * math.sin(a_), TX - 0.012 * math.cos(a_)
    else:
        y_, x_ = H - TT - 0.03 - (t - 0.5) * 0.36, TX - (0.012 if j % 2 else 0.016) * (1 if t > 0.5 else -1)
    cl.append([bm.verts.new(P(x_ + 0.004 * math.sin(i * 1.7 + j), y_, -0.33 + 0.24 * i / 4)) for i in range(5)])
for j in range(8):
    for i in range(4):
        f = bm.faces.new((cl[j][i], cl[j][i + 1], cl[j + 1][i + 1], cl[j + 1][i]))
        for loop, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
            loop[uvl].uv = (ii / 4, jj / 8)
me = bpy.data.meshes.new("SinkTowel")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("SinkTowel", me)
bpy.context.collection.objects.link(o)
o.data.materials.append(M["cloth"])
for p in o.data.polygons:
    p.use_smooth = True
parts.append(o)

# ---------------------------------------------------------------------------------------------------- the tap
# (a commercial kitchen's: brushed stainless, a short round body on a foot, a high arched gooseneck swivel spout over the basin with an
# aerator at its mouth, a single flat lever on top (the owner's: the brass cross tap was the washroom's, out of place in a kitchen))
tx = (x0 + x1) / 2
tz = -D / 2 + 0.07
cyl("SinkTapFoot", tx, H, H + 0.012, tz, 0.032, "faucet", seg=16, r1=0.028)
cyl("SinkTapBody", tx, H + 0.012, H + 0.13, tz, 0.022, "faucet", seg=16)
# (the spout: from the body's side, straight up, over in an arch and down toward the basin's middle)
mz = (BASIN[2] + BASIN[3]) / 2 - 0.02
spout = [(tx, H + 0.1, tz + 0.016), (tx, H + 0.3, tz + 0.02), (tx, H + 0.37, tz + (mz - tz) * 0.35), (tx, H + 0.33, tz + (mz - tz) * 0.8),
         (tx, H + 0.25, mz)]
tube("SinkTapSpout", spout, 0.011, "faucet", res=3, sides=8)
mouth = spout[-1]
# (the aerator: a short wider cylinder at its mouth, its screen darker)
cyl("SinkTapMouth", tx, mouth[1] - 0.026, mouth[1] + 0.004, mouth[2], 0.0135, "faucet", seg=12)
cyl("SinkTapScreen", tx, mouth[1] - 0.027, mouth[1] - 0.025, mouth[2], 0.011, "drain", seg=12)
empty("SinkSpoutTip", tx, mouth[1] - 0.05, mouth[2])
# (the lever on top: a short stem, a flat bar out to the side ending in a rounded paddle, a cap; turned about the body's upright)
cyl("SinkTapStem", tx, H + 0.13, H + 0.155, tz, 0.014, "faucet", seg=12)
bpy.ops.mesh.primitive_cube_add(size=1, location=P(tx + 0.045, H + 0.158, tz))
lever = active()
lever.scale = (0.085, 0.008, 0.016)
apply_scale(lever)
bv = lever.modifiers.new("b", "BEVEL"); bv.width = 0.003; bv.segments = 1
bpy.context.view_layer.objects.active = lever
bpy.ops.object.modifier_apply(modifier="b")
finish(lever, "SinkTapArm0", M["faucet"])
parts.append(lever)
cyl("SinkTapCap", tx, H + 0.155, H + 0.166, tz, 0.014, "faucet", seg=12, r1=0.009)

# ---------------------------------------------------------------------------------------------------- on the counter
# (item 1955, the owner's 「濾水籃有點過於簡陋」: the draining rack as a restaurant has it, in the woven basket's place: round stainless wire, a hoop
# round its foot and one round its top, sixteen bent dividers (a bay between each two, two plates to a bay: thirty), four rods along it the plates
# stand on; under it a tray that takes the drips, falling a little toward the basin, its spout out over the basin's edge; on its front a cup for the
# chopsticks. The basket was a yellow trough with two combs in it, and thirty plates only went in it squashed to a third of their thickness)
KB = 0.71875                    # (the sink's own units to the bar's metres, as it's drawn: the plates are as big as game/service/plateSize has them)
BAYS, LEAN = 15, math.radians(6)
WIRE = 0.0025                   # (a divider's half thickness: 3.6 mm wire)
# (a bay: the wire, a plate leaning back on it and one more before its face, each clear of the other whatever the two are (drawn four fifths as deep as
# they are: IN_DRAIN), and the next wire; the first's foot off its wire's middle, the second's off the first's: square across them)
BAY, FOOT_OFF, NEST = 0.0331 / KB, 0.0022 / KB, 0.0144 / KB
RACK_X0, LANE_Z = 0.024, -0.16  # (the first divider's foot; the row's middle)
RAIL_Y = H + 0.052              # (the tops of the rods they stand on)
RACK_TOP = RAIL_Y + 0.150       # (the dividers')
# (the picture the basket's comb was drawn with is gone: what it drew off the shared numbers kept, for those after it to come out as they did)
vnoise(512, 3, 140)
M["chop_red"] = pbr("SinkChopRed", lin("#8a2a20"), rough=0.35)
M["chop_wood"] = pbr("SinkChopWood", lin("#c39a62"), rough=0.6)


def wires(name, runs, r, mat, sides=4, closed=False, plane=None):
    """round wire bent along each run of points (the game's frame), all one mesh: `sides` round, mitred at its bends, its ends closed; `plane` square to
    what the runs bend in"""
    bm_ = bmesh.new()
    axis = P(*plane) if plane else None
    for run in runs:
        q = [P(*p_) for p_ in run]
        rings = []
        for i in range(len(q)):
            before = (q[i] - q[i - 1]).normalized() if i or closed else None
            after = (q[(i + 1) % len(q)] - q[i]).normalized() if i < len(q) - 1 or closed else None
            t = ((before or after) + (after or before)).normalized()
            n_ = axis.normalized() if axis else t.cross(Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))).normalized()
            w_ = t.cross(n_).normalized()
            k_ = 1 / max(0.6, t.dot(after or before))
            ang = [(j + 0.5) / sides * 2 * math.pi for j in range(sides)]
            rings.append([bm_.verts.new(q[i] + (n_ * math.cos(g) + w_ * math.sin(g) * k_) * r) for g in ang])
        for ra, rb in zip(rings, rings[1:] + (rings[:1] if closed else [])):
            for j in range(sides):
                bm_.faces.new((ra[j], ra[(j + 1) % sides], rb[(j + 1) % sides], rb[j])).smooth = True
        if not closed and sides == 4:
            bm_.faces.new(rings[0])
            bm_.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces[:])
    me_ = bpy.data.meshes.new(name)
    bm_.to_mesh(me_)
    bm_.free()
    o_ = bpy.data.objects.new(name, me_)
    bpy.context.collection.objects.link(o_)
    o_.data.materials.append(M[mat])
    parts.append(o_)
    return o_


def rounded(x_lo, x_hi, z_lo, z_hi, r, n=3):
    """the outline of a rectangle with round corners, `n` points to each, from its left back corner round by its back"""
    out = []
    for qx, qz, a0 in ((x_lo + r, z_lo + r, math.pi), (x_hi - r, z_lo + r, 1.5 * math.pi), (x_hi - r, z_hi - r, 0.0), (x_lo + r, z_hi - r, 0.5 * math.pi)):
        for k in range(n):
            g = a0 + k / (n - 1) * math.pi / 2
            out.append((qx + math.cos(g) * r, qz + math.sin(g) * r))
    return out


# ---- the tray: a shallow pan, its rim let down at the end by the basin where its spout leaves it
TX0, TX1, TZ0, TZ1 = -0.004, 0.742, LANE_Z - 0.178, LANE_Z + 0.178
SP = 0.036                      # (half the spout's width)


def tray_picture():
    """the tray's sheet from over it (its spout's end at its left) and, along the top, the cup's round: brushed steel, grooves pressed down its length drawn in
    toward the spout, darker where the rack and its own rim keep the light off it, what's dripped off the plates run together here and there"""
    kept, common.rng = common.rng, np.random.default_rng(1955)
    n = 256
    u, v = grid01(n)
    x, z = -0.118 + u * (0.742 + 0.118), (v / 0.75 - 0.5) * (TZ1 - TZ0)
    brush, soft = fbm(n, 3, 90, 3), fbm(n, 6, 5, 3)
    c = 0.60 + 0.16 * (brush - 0.5) + 0.14 * (soft - 0.5)
    k = np.clip((x - 0.02) / 0.10, 0, 1)                                            # (0 at the spout .. 1 out along the tray)
    for i in range(-4, 5):
        at_ = i * (0.0065 + 0.0275 * k * k * (3 - 2 * k))
        inside = smooth(-0.03, 0.0, x) * smooth(0.722, 0.702, x)
        c = c - 0.20 * inside * smooth(0.0036, 0.0008, np.abs(z - at_ + 0.0016)) + 0.17 * inside * smooth(0.0036, 0.0008, np.abs(z - at_ - 0.0022))
    # (the light kept off it: along its rim, under each of the rack's dividers)
    rim = np.minimum(np.minimum(z - (TZ0 - LANE_Z), (TZ1 - LANE_Z) - z), 0.742 - x)
    c = c * (1 - 0.34 * smooth(0.055, 0.0, rim) * smooth(-0.02, 0.02, x))
    c = c * (1 - 0.10 * (np.abs(((x - RACK_X0) / BAY + 0.5) % 1 - 0.5) < 0.09) * (np.abs(z) < 0.10) * (x > 0.0))
    pool = smooth(0.60, 0.74, fbm(n, 9, 7, 3)) * smooth(0.0, 0.05, x)
    c = c + 0.10 * pool - 0.16 * smooth(0.03, 0.0, np.abs(fbm(n, 9, 7, 3) - 0.62)) * pool
    # (the cup's: brushed round it, darker toward its foot)
    top = v > 0.76
    c = np.where(top, (0.50 + 0.20 * smooth(0.78, 1.0, v)) * (1 + 0.20 * (fbm(n, 60, 4, 2) - 0.5)), c)
    common.rng = kept
    c = np.clip(c, 0.05, 0.98)[..., None] * np.array((0.965, 0.985, 1.0))
    return image("sink_tray", np.clip(c, 0, 1).astype(np.float32))


M["tray"] = pbr("SinkTraySteel", (1, 1, 1), tex=tray_picture(), rough=0.34, metal=1.0)


def tray_uv(o, cup=False):
    """the tray's points from over it, or the cup's round it and up it, in their picture"""
    uvl = o.data.uv_layers.new(name="UVMap").data
    for poly in o.data.polygons:
        ang = [math.atan2(-o.data.vertices[o.data.loops[i].vertex_index].co.y - CUP_Z, o.data.vertices[o.data.loops[i].vertex_index].co.x - CUP_X) / (2 * math.pi) % 1 for i in poly.loop_indices] if cup else None
        for q, i in enumerate(poly.loop_indices):
            co = o.data.vertices[o.data.loops[i].vertex_index].co
            if cup:
                a_ = ang[q] + (1 if max(ang) - ang[q] > 0.5 else 0)
                uvl[i].uv = (a_, 0.78 + 0.20 * min(1, max(0, (co.z - CUP_LO) / (CUP_HI - CUP_LO))))
            else:
                uvl[i].uv = ((co.x + 0.118) / (0.742 + 0.118), min(0.745, max(0.004, 0.75 * (0.5 + (-co.y - LANE_Z) / (TZ1 - TZ0)))))


fall = lambda x_: H + 0.0075 + 0.0075 * (x_ - TX0) / (TX1 - TX0)        # noqa: E731
bm = bmesh.new()
rings = []
for inn, up in ((0.012, 0.004), (0.0, 0.027), (0.0055, 0.0275), (0.018, None)):
    ring = []
    for x_, z_ in rounded(TX0 + inn, TX1 - inn, TZ0 + inn, TZ1 - inn, 0.034 - inn * 0.6):
        ring.append(bm.verts.new(P(x_, fall(x_) if up is None else H + up, z_)))
    for z_, low in ((LANE_Z + SP + 0.007, False), (LANE_Z + SP, True), (LANE_Z - SP, True), (LANE_Z - SP - 0.007, False)):
        ring.append(bm.verts.new(P(TX0 + inn, fall(TX0) if up is None else H + (0.0095 if low and up > 0.01 else up), z_)))
    rings.append(ring)
n_ = len(rings[0])
for ra, rb in zip(rings, rings[1:]):
    for j in range(n_):
        bm.faces.new((ra[j], ra[(j + 1) % n_], rb[(j + 1) % n_], rb[j])).smooth = True
# (its floor a ladder of quads down its length)
fl = rings[-1]
back, front = [fl[14], fl[15], *fl[0:6]], [fl[13], fl[12], *fl[11:5:-1]]
for k in range(7):
    bm.faces.new((back[k], back[k + 1], front[k + 1], front[k]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
# (the spout: a gutter on from the gap in its rim, over the counter's strip and the basin's edge, dipping at its lip)
secs = []
for x_, wide, y_, wall in ((TX0 + 0.006, SP, H + 0.0035, 0.0145), (-0.078, SP - 0.003, H + 0.0025, 0.0125), (-0.118, SP - 0.010, H - 0.0055, 0.0075)):
    q = ((-wide, y_ + wall), (-wide, y_), (wide, y_), (wide, y_ + wall), (wide - 0.004, y_ + wall), (wide - 0.005, y_ + 0.004), (-wide + 0.005, y_ + 0.004), (-wide + 0.004, y_ + wall))
    secs.append([bm.verts.new(P(x_, qy, LANE_Z + qz)) for qz, qy in q])
gut = []
for ra, rb in zip(secs, secs[1:]):
    for j in range(8):
        gut.append(bm.faces.new((ra[j], ra[(j + 1) % 8], rb[(j + 1) % 8], rb[j])))
e_ = secs[-1]
gut += [bm.faces.new((e_[0], e_[1], e_[6], e_[7])), bm.faces.new((e_[1], e_[2], e_[5], e_[6])), bm.faces.new((e_[2], e_[3], e_[4], e_[5]))]
bmesh.ops.recalc_face_normals(bm, faces=gut)
me = bpy.data.meshes.new("SinkBasket")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("SinkBasket", me)
bpy.context.collection.objects.link(o)
o.data.materials.append(M["tray"])
tray_uv(o)
parts.append(o)
# ---- the rack: its two hoops (the upper a little wider, the platters' sides 5 mm in from it), its uprights, the rods, the dividers
HOOP_LO, HOOP_HI = H + 0.0475, RAIL_Y + 0.108
lo_ = rounded(0.004, 0.734, LANE_Z - 0.170, LANE_Z + 0.170, 0.034)
hi_ = rounded(-0.001, 0.739, LANE_Z - 0.180, LANE_Z + 0.180, 0.036)
wires("SinkBasketHoopLow", [[(x_, HOOP_LO, z_) for x_, z_ in lo_]], 0.0045, "steel", sides=5, closed=True, plane=(0, 1, 0))
wires("SinkBasketHoop", [[(x_, HOOP_HI, z_) for x_, z_ in hi_]], 0.0050, "steel", sides=6, closed=True, plane=(0, 1, 0))
wires("SinkBasketWirePost", [[(lo_[k][0], HOOP_LO, lo_[k][1]), (hi_[k][0], HOOP_HI, hi_[k][1])] for k in (1, 4, 7, 10)]
      + [[(x_, HOOP_LO, LANE_Z + q * 0.170), (x_, HOOP_HI, LANE_Z + q * 0.180)] for q in (-1, 1) for x_ in (RACK_X0 + 5 * BAY, RACK_X0 + 10 * BAY)], 0.0034, "steel")
# (the two they stand on 8.3 cm apart, as drawn, for the little plates; the dividers' feet on the two outside them)
RAIL_IN, RAIL_OUT = 0.058, 0.084
wires("SinkBasketWireRod", [[(0.006, RAIL_Y - 0.0034, LANE_Z + q), (0.732, RAIL_Y - 0.0034, LANE_Z + q)] for q in (-RAIL_OUT, -RAIL_IN, RAIL_IN, RAIL_OUT)], 0.0034, "steel")
# (slanted back the way the plates lean on them)
wires("SinkBasketWire", [[(RACK_X0 + k * BAY + (0 if e else (yy - RAIL_Y) * math.tan(LEAN)), RAIL_Y - 0.0034 if e else yy, LANE_Z + zz) for yy, zz, e in (
    (0, -RAIL_OUT, 1), (RACK_TOP - 0.034, -RAIL_OUT, 0), (RACK_TOP - 0.010, -RAIL_OUT + 0.010, 0), (RACK_TOP, -RAIL_OUT + 0.034, 0),
    (RACK_TOP, RAIL_OUT - 0.034, 0), (RACK_TOP - 0.010, RAIL_OUT - 0.010, 0), (RACK_TOP - 0.034, RAIL_OUT, 0), (0, RAIL_OUT, 1))] for k in range(BAYS + 1)],
      WIRE, "steel", plane=(1, 0, 0))
# (its feet down in the tray, black rubber on them)
for k, (x_, z_) in enumerate(((0.040, LANE_Z - 0.140), (0.700, LANE_Z - 0.140), (0.700, LANE_Z + 0.140), (0.040, LANE_Z + 0.140))):
    cyl(f"SinkBasketFoot{k}", x_, H + 0.0085, H + 0.0475, z_, 0.0066, "rubber", seg=6)
wires("SinkBasketWireLeg", [[(x_, HOOP_LO, LANE_Z - 0.170), (x_, HOOP_LO, LANE_Z + 0.170)] for x_ in (0.040, 0.700)], 0.0034, "steel")
# ---- the chopsticks' cup, hung on its front by the far end: pierced steel, ten sided; what's stood in it to dry, tips up
CUP_X, CUP_Z, CUP_R, CUP_LO, CUP_HI = 0.694, LANE_Z + 0.180 + 0.0052 + 0.037, 0.0355, H + 0.034, H + 0.182
bm = bmesh.new()
cup = [[bm.verts.new(P(CUP_X + math.cos((j + 0.5) / 10 * 2 * math.pi) * r_, y_, CUP_Z + math.sin((j + 0.5) / 10 * 2 * math.pi) * r_)) for j in range(10)]
       for r_, y_ in ((CUP_R, CUP_LO), (CUP_R, CUP_HI - 0.006), (CUP_R + 0.0022, CUP_HI), (CUP_R - 0.0022, CUP_HI), (CUP_R - 0.0034, CUP_LO + 0.02))]
for ra, rb in zip(cup, cup[1:]):
    for j in range(10):
        bm.faces.new((ra[j], ra[(j + 1) % 10], rb[(j + 1) % 10], rb[j])).smooth = True
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
for r_ in (cup[0], cup[-1]):
    for j in range(4):
        f = bm.faces.new((r_[j], r_[j + 1], r_[8 - j], r_[9 - j]))
        f.normal_update()
        # (the one under it looks down, the one inside it up)
        if (f.normal.z > 0) != (r_ is cup[-1]):
            f.normal_flip()
me = bpy.data.meshes.new("SinkBasketCup")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("SinkBasketCup", me)
bpy.context.collection.objects.link(o)
o.data.materials.append(M["tray"])
tray_uv(o, cup=True)
parts.append(o)
# (its holes: a dark lozenge in each of its sides, three rows, a hair off it)
bm = bmesh.new()
for j in range(10):
    g = (j + 1) / 10 * 2 * math.pi
    out_ = CUP_R * math.cos(math.pi / 10) + 0.0006
    for k in range(3):
        y_, d_ = CUP_LO + 0.040 + k * 0.034, 0.0052
        c_ = (CUP_X + math.cos(g) * out_, CUP_Z + math.sin(g) * out_)
        f = bm.faces.new([bm.verts.new(P(c_[0] - math.sin(g) * s_ * d_, y_ + t_ * d_ * 1.5, c_[1] + math.cos(g) * s_ * d_)) for s_, t_ in ((0, -1), (1, 0), (0, 1), (-1, 0))])
        f.normal_update()
        if f.normal.dot(P(math.cos(g), 0, math.sin(g))) < 0:
            f.normal_flip()
me = bpy.data.meshes.new("SinkBasketWireHoles")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("SinkBasketWireHoles", me)
bpy.context.collection.objects.link(o)
o.data.materials.append(M["drain"])
parts.append(o)
# (its hanger: a strap up off its back, over the hoop)
wires("SinkBasketWireHanger", [[(CUP_X + q, CUP_HI - 0.012, CUP_Z - CUP_R - 0.0004), (CUP_X + q, HOOP_HI + 0.0074, CUP_Z - CUP_R - 0.0004), (CUP_X + q, HOOP_HI + 0.0074, LANE_Z + 0.180 - 0.0074),
                                (CUP_X + q, HOOP_HI - 0.012, LANE_Z + 0.180 - 0.0074)] for q in (-0.014, 0.014)], 0.0022, "steel", plane=(1, 0, 0))
for k, (g, lean, long_, mat, r_) in enumerate(((0.35, 0.024, 0.318, "chop_red", 0.0048), (0.85, 0.026, 0.316, "chop_red", 0.0048), (2.15, 0.022, 0.330, "chop_wood", 0.0050),
                                               (2.75, 0.027, 0.327, "chop_wood", 0.0050), (1.30, 0.020, 0.415, "chop_wood", 0.0056), (1.85, 0.024, 0.408, "chop_wood", 0.0056))):
    # (from its floor on one side up against the rim on the other: leaning along the rack or out from it, clear of the plates' edges)
    f0, f1 = Vector((CUP_X - math.cos(g) * 0.016, CUP_LO + 0.021, CUP_Z - math.sin(g) * 0.016)), Vector((CUP_X + math.cos(g) * lean, CUP_HI, CUP_Z + math.sin(g) * lean))
    d_ = (f1 - f0).normalized()
    bm = bmesh.new()
    ends = []
    for at_, half in ((0.0, r_), (long_, r_ * 0.45)):
        c_ = P(*(f0 + d_ * at_))
        ends.append([bm.verts.new(c_ + Vector((sx * half, sz * half, 0))) for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    for j in range(4):
        bm.faces.new((ends[0][j], ends[0][(j + 1) % 4], ends[1][(j + 1) % 4], ends[1][j]))
    bm.faces.new(ends[1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(f"SinkBasketWireStick{k}")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(f"SinkBasketWireStick{k}", me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    parts.append(o)
# ---- where the plates stand in it, their faces to the basin (from where the shop's seen, their pictures and not their backs): their feet's planes at
# the rods' tops, the first in the first bay, the second in it (before the first's face) and the first in the next bay, and the way they face from the
# first, a little up: the game goes on from those (GuestBar3D's basketAt, game/service/plates' drainBay, drainRow)
back = lambda k, i: RACK_X0 + (k + 1) * BAY - (FOOT_OFF + i * NEST) / math.cos(LEAN)      # noqa: E731
for k, x_ in enumerate((back(0, 0), back(0, 1), back(1, 0))):
    # (a hair under them: leaning, a plate comes down on its underside's edge)
    empty(f"SinkRackSlot{k}", x_, RAIL_Y - 0.002, LANE_Z)
empty("SinkRackFace", back(0, 0) - 0.1 * math.cos(LEAN), RAIL_Y - 0.002 + 0.1 * math.sin(LEAN), LANE_Z)
# (two corners of it, its foot's and its hoop's: what's pointed at and let go over, and what the plates waiting before it stand clear of)
empty("SinkRackBox0", TX0, H, TZ0)
empty("SinkRackBox1", TX1, HOOP_HI, TZ1)
# (by the basin's front right corner: the palm scrubber on its dish, the soap on its)
cyl("SinkDish0", -0.02, H, H + 0.01, 0.2, 0.05, "dish", seg=20, r1=0.055)
# (a cube's faces cut four by four and pushed out round: 96 quads, 192 triangles, no point a fan of them gathers at (a uv sphere's
# 14 at each pole shaded in a dark spot, the owner's low-poly rule; 196 before); a point at each face's middle, so it's as long, wide
# and tall as before (cut three by three it came out a tenth smaller); bumped as before)
bpy.ops.mesh.primitive_cube_add(size=2, location=P(-0.02, H + 0.035, 0.2))
palm = active()
bm = bmesh.new()
bm.from_mesh(palm.data)
bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
for vtx in bm.verts:
    vtx.co = vtx.co.normalized()
bm.to_mesh(palm.data)
bm.free()
palm.scale = (0.055, 0.035, 0.03)
apply_scale(palm)
bm = bmesh.new()
bm.from_mesh(palm.data)
for vtx in bm.verts:
    vtx.co *= 1 + 0.08 * math.sin(vtx.co.x * 260) * math.cos(vtx.co.y * 310)
bm.to_mesh(palm.data)
bm.free()
cyl_uv(palm)
finish(palm, "SinkPalm", M["palm"])
parts.append(palm)
# (the soap on its dish, behind the tap to its right, on the strip between the basin and the upstand (the owner's: by the basin's right it was
# in the basket's way))
SPZ = (zb + (-D / 2 + 0.04)) / 2
cyl("SinkDish1", -0.25, H, H + 0.01, SPZ, 0.045, "dish", seg=20, r1=0.05)
box("SinkSoap", -0.285, -0.215, H + 0.01, H + 0.035, SPZ - 0.0225, SPZ + 0.0225, "soap", bev=0.008, seg=3)
# (behind the tap to its left: a pump bottle of dish soap, its body a pale see-through green and the soap in it green, a white pump on it,
# its spout out over the counter; and beside it a sponge scourer, its green scouring side up on its yellow sponge)
DSX = -0.55
bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.031, depth=0.13, location=P(DSX, H + 0.068, SPZ))
o = active()
cyl_uv(o)
finish(o, "SinkDetergentBottle", M["soapbottle"])
parts.append(o)
cyl("SinkDetergentShoulder", DSX, H + 0.133, H + 0.158, SPZ, 0.031, "soapbottle", seg=16, r1=0.014)
cyl("SinkDetergentSoap", DSX, H + 0.004, H + 0.1, SPZ, 0.0285, "soapgreen", seg=16)
cyl("SinkDetergentCollar", DSX, H + 0.158, H + 0.172, SPZ, 0.016, "pump", seg=12)
cyl("SinkDetergentPump", DSX, H + 0.172, H + 0.2, SPZ, 0.006, "pump", seg=8)
box("SinkDetergentHead", DSX - 0.016, DSX + 0.016, H + 0.2, H + 0.212, SPZ - 0.012, SPZ + 0.012, "pump", bev=0.003)
tube("SinkDetergentSpout", [(DSX, H + 0.206, SPZ + 0.01), (DSX, H + 0.206, SPZ + 0.045)], 0.004, "pump", res=1, sides=6)
SGX = -0.67
box("SinkSpongeBase", SGX - 0.05, SGX + 0.05, H, H + 0.022, SPZ - 0.035, SPZ + 0.035, "sponge", bev=0.004, seg=2)
box("SinkSpongeScour", SGX - 0.05, SGX + 0.05, H + 0.022, H + 0.032, SPZ - 0.035, SPZ + 0.035, "scour", bev=0.003, seg=1)
# (no hinoki hand pail at the far end now: the owner's, 2026-11-10, crossed out; the draining basket runs on to there)

# (where the washed plates are stacked, and where whoever brings or takes them stands)
# ---------------------------------------------------------------------------------------------------- the bins
# Beside the cabinet's other end, their backs to the wall: what a restaurant's kitchen sorts its rubbish into (item 1956, the owner's 「一般店家場內的垃圾桶會長這樣嗎?
# 可以做得好看一些，並符合實際樣貌。」 of the three odd round pails that were there, galvanised, polythene and enamelled, item 1887). A row of three slim pedal bins all alike and as
# tall, bought as a set: a brushed steel body on a charcoal foot with four rubber feet under it; its lid the colour of what goes in it: charcoal for the rubbish, blue for
# the bottles and cans, a ringed hole in it to push them in through, green for the food, shut tight on its gasket with a bar over it; the bag's top turned down over the rim, seen
# under the lid; a sticker on its front, a picture of what goes in and its name; its hinge along its back (each lid's origin on it, for the game to lift) and a pedal at
# its foot (SinkBinPedal, SinkBinRecPedal, SinkFoodPedal: each one's origin on its axle, for the game to tread down as the lid goes up). Inside each, a bag over its mouth
# (black, pale blue, pale green), its own (the game takes it out with what's in it, and puts a new one in); and where the bin's mouth and its floor are (SinkBinTop and
# SinkBinFloor and so on) for what's thrown in to be drawn filling it; where a bottle goes in through the ring (SinkBinRecHole, the lid's).
BW, BD, BH = 0.176, 0.280, 0.520     # across, deep, up to its rim
PITCH = BW + 0.012
BX = -0.838 - BW / 2                 # (the rubbish's: its lid clear of the towel hung on the cabinet's end as it swings up)
RX, FX = BX - PITCH, BX - 2 * PITCH  # (the bottles and cans', the food's: the row's end 2 cm in from the floor's edge by the tatami)
BACK = -D / 2 + 0.040                # (its back: room behind it for the lid stood open)
FRONT = BACK + BD
BZ = (BACK + FRONT) / 2
FZ = BZ
PLINTH = 0.04                        # its floor's height, inside
WALL = 0.008                         # its rim's width
LID_OUT, LID_Y, LID_T = 0.0045, 0.5055, 0.031      # how far its lid stands out past its sides, the lid's foot and thickness


def join_into(first, rest):
    bpy.ops.object.select_all(action="DESELECT")
    for o in [first, *rest]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = first
    bpy.ops.object.join()
    for o in rest:
        parts.remove(o)
    return first


# (the hinoki's two draws of noise that were here still taken: every picture after this one comes out as it was)
SN = 512
fbm(SN, 3, 12, 4), fbm(SN, 16, 16, 3)
RNG_KEPT = common.rng
common.rng = np.random.default_rng(1956)
# ---- their one picture: the steel half way round a body, the three lids from over them, the plain colours, the three stickers and the three bags along its top
PW, PH = 1024, 512
LIDS = ((0.225, 0.232, 0.245), (0.285, 0.430, 0.545), (0.395, 0.500, 0.350))
SWATCH = {"foot": (0.150, 0.155, 0.165), "foot_edge": (0.255, 0.262, 0.275), "rubber": (0.075, 0.077, 0.082), "inside": (0.105, 0.108, 0.115), "hole": (0.020, 0.021, 0.024),
          "ring": (0.120, 0.150, 0.175), "tread": (0.560, 0.575, 0.590), "bar": (0.640, 0.655, 0.665), "lid0": LIDS[0], "lid1": LIDS[1], "lid2": LIDS[2], "gasket": (0.090, 0.110, 0.088)}
STEEL_AT, LID_AT, SW_AT, TAG_AT, BAG_AT = (0, 0, 512, 256), (512, 0, 128, 202), (904, 0, 40), (0, 264, 224, 200), (680, 268, 112, 240)
BAGS = ((0.140, 0.142, 0.152), (0.640, 0.775, 0.860), (0.750, 0.830, 0.640))      # (the bags: black, pale blue, pale green)
BAG_IN, BAG_LIP = 0.74, 0.80         # (up a bag's strip: its inside from its foot to the rim, over the rim, then down its fold outside)
FONT_ZH, FONT_JA, FONT_SYM = "C:/Windows/Fonts/msjhbd.ttc", "C:/Windows/Fonts/YuGothB.ttc", "C:/Windows/Fonts/seguisym.ttf"
WORDS = (("一般垃圾", "燃えるゴミ"), ("資源回收", "びん・缶・ペットボトル"), ("廚餘", "生ごみ"))


def outline(w, d, r, n=4):
    """a rectangle's outline with round corners, `n` points to each, from the middle of its back round by its left, its front and its right (x, z from its middle)"""
    q = rounded(-w / 2, w / 2, -d / 2, d / 2, r, n)     # (from its left back corner's left side, by its back)
    return q[2 * n:] + q[:2 * n]


def along(pts):
    """how far round each point is (0 .. 1), from the middle of its back"""
    ln = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:] + pts[:1])]
    out, t = [], 0.0
    for d_ in ln:
        out.append(t); t += d_
    return [q / t for q in out] + [1.0]


def bins_picture():
    pic = np.zeros((PH, PW, 3), np.float32)
    # --- the steel: half way round a body, used twice (a corner, the front or the back, a corner, a side; no two alike seen at once), fine enough to be stood close to.
    # Brushed round it hair by hair; a soft light down each flat and a bright one round each corner; darker under the turned-down bag and toward the foot, the floor's
    # warmth in it there; rubbed and knocked a little low down, a few fingers' smears by the lid
    x0, y0, w, h = STEEL_AT
    u, v = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    hair = np.random.default_rng(3).normal(0, 1, (h, 1))
    n1, n2, n3 = fbm(512, 3, 256, 1)[:h], fbm(512, 9, 128, 2)[:h], fbm(512, 3, 3, 3)[:h]
    tone = 0.60 + 0.013 * hair + 0.055 * (n1 - 0.5) + 0.06 * (n2 - 0.5) + 0.04 * (n3 - 0.5)
    at_ = [2 * q for q in along(outline(BW - 0.003, BD - 0.003, 0.0265))[:9]]                # (its points round it, this half 0 .. 1)
    for a_, b_ in ((at_[0], at_[3]), (at_[4], at_[7])):
        d_ = np.abs((u - (a_ + b_) / 2 + 0.5) % 1 - 0.5) / (b_ - a_)                         # (from each corner's middle, of its width)
        tone += 0.26 * np.exp(-(d_ / 0.21) ** 2) - 0.13 * np.exp(-((d_ - 0.66) / 0.24) ** 2)
    for a_, b_, lit in ((at_[3], at_[4], 0.36), (at_[7], 1.0, 0.32)):
        d_ = np.clip((u - a_) / (b_ - a_), 0, 1)
        tone += 0.17 * np.exp(-((d_ - lit) / 0.15) ** 2) - 0.07 * smooth(0.50, 0.78, d_) * smooth(1.0, 0.84, d_)
    tone *= 1 - 0.36 * smooth(0.90, 0.985, v) - 0.26 * smooth(0.17, 0.0, v)
    tone += 0.045 * smooth(0.62, 0.80, fbm(512, 9, 9, 4)[:h]) * smooth(0.60, 0.95, v)
    scuff = np.zeros((h, w), np.float32)
    rnd = np.random.default_rng(19)
    for _ in range(60):
        cx_, cy_, ln_, an_ = rnd.random() * w, h * abs(rnd.normal(0.0, 0.13)), 5 + 22 * rnd.random(), rnd.normal(0, 0.30)
        for t in np.linspace(0, 1, int(ln_ * 2)):
            yy = int(cy_ + math.sin(an_) * ln_ * t)
            if 0 <= yy < h:
                scuff[yy, int(cx_ + math.cos(an_) * ln_ * t) % w] = 0.35 + 0.65 * rnd.random()
    tone += 0.11 * scuff
    pic[y0:y0 + h, x0:x0 + w] = np.clip(tone, 0.06, 0.98)[..., None] * mix(np.broadcast_to(np.array((0.985, 0.995, 1.0)), (h, w, 3)), (1.0, 0.955, 0.90), 0.6 * smooth(0.34, 0.0, v))
    # --- the bags: a strip for each, half way round it, up it from its foot inside to the rim, over that and down its fold outside: thin polythene in gathers running down from
    # the rim, a light along them, darker and darker down in the bin
    bx, by, bw_, bh_ = BAG_AT
    u, v = np.meshgrid((np.arange(bw_) + 0.5) / bw_, (np.arange(bh_) + 0.5) / bh_)
    pick = np.arange(bw_) * 240 // bw_
    for i, c_ in enumerate(BAGS):
        a1, a2, a3 = fbm(240, 13, 2, 3)[:, pick], fbm(240, 34, 4, 2)[:, pick], fbm(240, 5, 6, 4)[:, pick]
        ridge = smooth(0.80, 1.0, 1 - np.abs(2 * a1 - 1)) * (0.35 + 0.65 * a3)
        shade = 0.16 + 0.84 * smooth(0.02, BAG_IN, v) ** 1.35
        out_ = v > BAG_LIP
        shade = np.where(out_, 0.66 + 0.34 * smooth(0.87, 0.95, v), shade)                   # (under the lid's edge)
        t = shade * (1 + np.where(out_, 0.42, 0.30) * (a2 - 0.5) + 0.20 * (a1 - 0.5)) * (1 + 0.12 * smooth(0.978, 0.992, v))
        c = np.asarray(c_) * t[..., None] + (0.17 if i == 0 else 0.10) * (ridge * shade)[..., None]
        pic[by:by + bh_, bx + i * bw_:bx + (i + 1) * bw_] = c
    # --- the lids: a panel sunk in each, its edge lit on one side and dark on the other, a soft sheen across it, rubbed along its front edge
    lx, ly, lw, lh = LID_AT
    k1, k2 = fbm(512, 5, 7, 4), fbm(512, 60, 60, 2)
    for i, c_ in enumerate(LIDS):
        x, z = np.meshgrid(((np.arange(lw) + 0.5) / lw - 0.5) * (BW + 2 * LID_OUT), (0.5 - (np.arange(lh) + 0.5) / lh) * (BD + 2 * LID_OUT))
        q = np.maximum(np.abs(x) - (BW / 2 - 0.020 - 0.012), np.abs(z) - (BD / 2 - 0.020 - 0.012))
        qx, qz = np.maximum(np.abs(x) - (BW / 2 - 0.032), 0), np.maximum(np.abs(z) - (BD / 2 - 0.032), 0)
        d_ = np.hypot(qx, qz) + np.minimum(q, 0) - 0.012                                     # (outside the panel > 0)
        a1, a2 = k1[:lh, i * 140:i * 140 + lw], k2[:lh, i * 140:i * 140 + lw]
        t = 1 + 0.10 * (a1 - 0.5) + 0.05 * (a2 - 0.5) + 0.10 * np.exp(-((x * 0.8 - z * 0.6 + 0.02) / 0.05) ** 2)
        t = t * (1 - 0.42 * smooth(0.0024, 0.0, np.abs(d_ + 0.0012))) * (1 - 0.13 * smooth(-0.022, -0.002, d_) * (d_ < 0))
        t = t + 0.30 * smooth(0.0022, 0.0004, np.abs(d_ - 0.0016)) * smooth(0.02, -0.12, z)[...] + 0.13 * smooth(0.0022, 0.0004, np.abs(d_ - 0.0016))
        c = np.asarray(c_) * t[..., None]
        c = mix(c, np.asarray(c_) * 0.6 + 0.30, smooth(BD / 2 - 0.006, BD / 2 + 0.002, z) * (0.35 + 0.5 * smooth(0.45, 0.75, a1)))
        if i == 1:
            r_ = np.hypot(x, z - HOLE_Z)
            c = c * (1 - 0.35 * smooth(0.068, 0.046, r_))[..., None]
        pic[ly:ly + lh, lx + i * lw:lx + (i + 1) * lw] = c
    # --- the plain colours, three across
    sx, sy, sq = SW_AT
    for k, c in enumerate(SWATCH.values()):
        pic[sy + k // 3 * sq:sy + (k // 3 + 1) * sq, sx + k % 3 * sq:sx + (k % 3 + 1) * sq] = c
    # --- the stickers: what goes in, white on the lid's own colour, its name under it in the page's two
    tx, ty, tw, th = TAG_AT
    f = 4
    xx, yy = np.meshgrid((np.arange(tw * f) + 0.5) / f - tw / 2, (np.arange(th * f) + 0.5) / f - 130)
    small = lambda a: a.reshape(th, f, tw, f).mean((1, 3))                                    # noqa: E731

    def poly(pts):
        """how much of each pixel is inside a closed outline"""
        inside = np.zeros_like(xx, bool)
        for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
            if ay != by:
                inside ^= ((ay > yy) != (by > yy)) & (xx < (bx - ax) * (yy - ay) / (by - ay) + ax)
        return inside
    sp = lambda pts, n, closed: [tuple(q) for q in spline(pts, n, closed)]                    # noqa: E731
    ell = lambda cx_, cy_, a_, b_, t=0.0: (((xx - cx_) * math.cos(t) + (yy - cy_) * math.sin(t)) / a_) ** 2 + (((yy - cy_) * math.cos(t) - (xx - cx_) * math.sin(t)) / b_) ** 2 < 1   # noqa: E731
    bag = poly(sp([(-9, 17), (-19, 9), (-35, -8), (-41, -29), (-33, -45), (-12, -50), (12, -50), (33, -45), (41, -29), (35, -8), (19, 9), (9, 17)], 8, True))
    bag |= poly([(-9, 16), (9, 16), (7, 25), (-7, 25)]) | poly(sp([(-5, 26), (-24, 47), (-12, 50), (0, 34), (12, 50), (24, 47), (5, 26)], 8, True))
    bag &= ~poly([(-11, 19.5), (11, 19.5), (10, 23.0), (-10, 23.0)]) & ~(ell(0, -10, 30, 38) & ~ell(4, -8, 30, 38) & (yy < 5) & (yy > -38))
    core = ell(-13, -2, 27, 40) | ell(13, -2, 27, 40)
    core &= ~ell(-45, -2, 34, 25) & ~ell(45, -2, 34, 25) & ~ell(0, 45, 9, 12) & ~ell(-5, -2, 3.2, 6.5, 0.25) & ~ell(5, -2, 3.2, 6.5, -0.25)
    core |= poly([(-2, 28), (3, 28), (8, 48), (3, 50)]) | (ell(17, 50, 17, 13, 0.5) & ell(23, 40, 17, 13, 0.5))
    n_ = fbm(512, 6, 6, 4)[:th, :tw]
    for i, (zh, ja) in enumerate(WORDS):
        field = LIDS[i] if i else (0.265, 0.272, 0.288)
        c = np.array((0.955, 0.948, 0.922)) * (0.965 + 0.06 * n_)[..., None]
        yp, xp = np.mgrid[0:th, 0:tw] + 0.5
        c = mix(c, field, smooth(68.6, 69.6, yp))
        white = small(bag) if i == 0 else small(core) if i == 2 else text_mask(th, tw, "\u267b", FONT_SYM, tw / 2, 132, 108, 130)
        c = mix(c, (0.965, 0.962, 0.945), white)
        c = mix(c, (0.13, 0.13, 0.135), text_mask(th, tw, zh, FONT_ZH, tw / 2, 44, 38, 196))
        c = mix(c, (0.32, 0.32, 0.33), text_mask(th, tw, ja, FONT_JA, tw / 2, 14, 16, 196))
        edge_ = np.minimum.reduce([xp, tw - xp, yp, th - yp]) + 7 * (n_ - 0.5)
        c = mix(c, np.asarray(c) * 0.80, smooth(5, 1, edge_) * 0.6)
        pic[ty:ty + th, tx + i * tw:tx + (i + 1) * tw] = c
    return image("sink_bins", np.clip(pic, 0, 1).astype(np.float32))


HOLE_Z = 0.030                       # (the ring's middle, before the lid's)
BINS_PIC = bins_picture()
common.rng = RNG_KEPT
M["bin_steel"] = pbr("SinkBinSteel", (1, 1, 1), tex=BINS_PIC, rough=0.36, metal=0.8)
M["bin_resin"] = pbr("SinkBinResin", (1, 1, 1), tex=BINS_PIC, rough=0.55)


def sw(name):
    k = list(SWATCH).index(name)
    return ((SW_AT[0] + (k % 3 + 0.5) * SW_AT[2]) / PW, (SW_AT[1] + (k // 3 + 0.5) * SW_AT[2]) / PH)


class Shape:
    """a mesh being made: rings of points and the bands between them, each face with where it is in the picture"""
    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.flat = []

    def ring(self, pts, y, x=0.0, z=0.0):
        return [self.bm.verts.new(P(x + a, y if not callable(y) else y(i), z + b)) for i, (a, b) in enumerate(pts)]

    def paint(self, f, at):
        """a face's points: one plain colour (its name), or where each is by its place"""
        for lp in f.loops:
            lp[self.uv].uv = sw(at) if isinstance(at, str) else at(lp.vert.co)
        return f

    def band(self, a, b, at, hard=False, look=1):
        """the faces between two rings. `look`, which way they face: out from the middle (1), in to it (-1) or up (2)"""
        for i in range(len(a)):
            j = (i + 1) % len(a)
            f = self.paint(self.bm.faces.new((a[i], a[j], b[j], b[i])), at)
            f.smooth = not hard
        self.faces(f, a, look)

    def wrap(self, a, b, t, va, vb, area, look=1):
        """the faces between two rings with a strip of the picture (`area`) round them, twice round: `t` how far round each point is, `va` and `vb` the rings' heights up it"""
        x0, y0, w, h = area
        n = len(a)
        for i in range(n):
            j, half = (i + 1) % n, 0 if i < n // 2 else 1
            f = self.bm.faces.new((a[i], a[j], b[j], b[i]))
            f.smooth = True
            for lp, (u_, v_) in zip(f.loops, ((t[i], va), (t[i + 1], va), (t[i + 1], vb), (t[i], vb))):
                lp[self.uv].uv = ((x0 + (0.003 + 0.994 * (2 * u_ - half)) * w) / PW, (y0 + (0.004 + 0.992 * v_) * h) / PH)
        self.faces(f, a, look)

    def faces(self, f, ring, look):
        """a piece that isn't closed has no in or out of its own (the stickers looked at the wall): one of its faces and which way it's to look, the rest with it"""
        at = f.calc_center_median() - sum((q.co for q in ring), Vector()) / len(ring)
        self.flat.append((f, Vector((0, 0, 1)) if look == 2 else look * Vector((at.x, at.y, 0))))

    def fill(self, ring, at):
        for f in ladder_fill(self.bm, ring):
            self.paint(f, at).smooth = False

    def box(self, x0, x1, y0, y1, z0, z1, at, skip=""):
        """a box; `skip` the sides left off (l r d u b f)"""
        v = [self.bm.verts.new(P(x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        for side, q in (("l", (0, 1, 3, 2)), ("r", (4, 6, 7, 5)), ("d", (0, 4, 5, 1)), ("u", (2, 3, 7, 6)), ("b", (0, 2, 6, 4)), ("f", (1, 5, 7, 3))):
            if side not in skip:
                f = self.paint(self.bm.faces.new([v[i] for i in q]), at if isinstance(at, str) else at.get(side, at["*"]))
                f.smooth = False
        self.flat.append((f, P(*{"l": (-1, 0, 0), "r": (1, 0, 0), "d": (0, -1, 0), "u": (0, 1, 0), "b": (0, 0, -1), "f": (0, 0, 1)}[[k for k in "lrdubf" if k not in skip][-1]])))

    def done(self, name, mat, origin=None):
        """made an object; its faces looking out (`origin`, its own point in the game's frame)"""
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        for f, d_ in self.flat:
            f.normal_update()
            if f.normal.dot(d_) < 0:
                all_, todo = {f}, [f]
                while todo:
                    near = {q for e in todo.pop().edges for q in e.link_faces} - all_
                    all_ |= near
                    todo += near
                bmesh.ops.reverse_faces(self.bm, faces=list(all_))
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(o)
        o.data.materials.append(M[mat])
        parts.append(o)
        if origin:
            me.transform(Matrix.Translation(-P(*origin)))
            o.location = P(*origin)
        return o


def pedal_bin(pre, k, cx):
    """one of the row: `pre` its parts' names' start, `k` which (0 the rubbish, 1 the bottles and cans, 2 the food), its middle at cx"""
    o_ = lambda inn, r=0.028: outline(BW - 2 * inn, BD - 2 * inn, max(0.006, r - inn))         # noqa: E731
    lid_col = "lid%d" % k
    # ---- its body: one sheet of steel wrapped round
    b = Shape()
    pts = o_(0.0015)
    t = along(pts)
    n = len(pts)
    b.wrap(b.ring(pts, 0.049, cx, BZ), b.ring(pts, BH, cx, BZ), t, 0, 1, STEEL_AT)
    b.done(pre + "Body", "bin_steel")
    # ---- its foot (a ledge out past the steel), the feet under it, its rim and its inside, the hinge's block on its back, the notch its pedal comes out of
    b = Shape()
    f0, f1, f2 = b.ring(o_(0.0050), 0.010, cx, BZ), b.ring(o_(-0.0012), 0.0475, cx, BZ), b.ring(o_(0.0025), 0.0515, cx, BZ)
    b.band(f0, f1, "foot")
    b.band(f1, f2, "foot_edge")
    r0, r1 = b.ring(o_(0.0015), BH, cx, BZ), b.ring(o_(WALL), BH, cx, BZ)
    b.band(r0, r1, "foot", hard=True, look=2)
    i0, i1 = b.ring(o_(WALL), BH, cx, BZ), b.ring(o_(WALL + 0.004), PLINTH, cx, BZ)
    b.band(i0, i1, "inside", look=-1)
    b.fill(i1, "inside")
    for sx in (-1, 1):
        for z_ in (BACK + 0.034, FRONT - 0.034):
            x_ = cx + sx * (BW / 2 - 0.034)
            b.box(x_ - 0.011, x_ + 0.011, 0.0, 0.0105, z_ - 0.011, z_ + 0.011, "rubber", skip="du")
    b.box(cx - 0.052, cx + 0.052, 0.4865, 0.5035, BACK - 0.0125, BACK + 0.004, "foot", skip="f")
    zf = FRONT + 0.0012 + 0.0004
    q = [b.bm.verts.new(P(cx + sx * 0.047, yy, FRONT - 0.0002 + (0.0014 if yy > 0.03 else 0.0003))) for sx, yy in ((-1, 0.0145), (1, 0.0145), (1, 0.0435), (-1, 0.0435))]
    f = b.paint(b.bm.faces.new(q), "hole")
    f.smooth = False
    b.flat.append((f, P(0, 0, 1)))
    b.done(pre + "Base", "bin_resin")
    # ---- its sticker, on the flat of its front, its corners cut
    b = Shape()
    w2, y0, y1, c_ = 0.052, 0.303, 0.303 + 0.104 * TAG_AT[3] / TAG_AT[2], 0.005
    uv = lambda co: ((TAG_AT[0] + (k + 0.004 + 0.992 * ((co.x - cx) / (2 * w2) + 0.5)) * TAG_AT[2]) / PW, (TAG_AT[1] + 0.8 + (co.z - y0) / (y1 - y0) * (TAG_AT[3] - 1.6)) / PH)     # noqa: E731
    v = [b.bm.verts.new(P(cx + a_, y_, FRONT - 0.0015 + 0.0010)) for a_, y_ in ((-w2 + c_, y0), (w2 - c_, y0), (w2, y0 + c_), (w2, y1 - c_), (w2 - c_, y1), (-w2 + c_, y1), (-w2, y1 - c_), (-w2, y0 + c_))]
    for q in ((0, 1, 2, 7), (7, 2, 3, 6), (6, 3, 4, 5)):
        f = b.paint(b.bm.faces.new([v[i] for i in q]), uv)
        f.smooth = False
    b.flat.append((f, P(0, 0, 1)))
    b.done(pre + "Label", "bin_resin")
    # ---- its bag: down inside it, over its rim and turned down its outside, its edge there not quite even
    b = Shape()
    even = np.random.default_rng(70 + k)
    dip = [float(q) for q in even.uniform(-0.0045, 0.0045, n)]
    l0, l1 = b.ring(o_(WALL + 0.0075), PLINTH + 0.008, cx, BZ), b.ring(o_(WALL + 0.0022), BH + 0.0012, cx, BZ)
    l2, l3 = b.ring(o_(-0.0006), BH + 0.0012, cx, BZ), b.ring(o_(-0.0012), lambda i: 0.481 + dip[i], cx, BZ)
    strip = (BAG_AT[0] + k * BAG_AT[2], *BAG_AT[1:])
    b.wrap(l0, l1, t, 0, BAG_IN, strip, look=-1)
    b.wrap(l1, l2, t, BAG_IN, BAG_LIP, strip, look=2)
    b.wrap(l2, l3, t, BAG_LIP, 1, strip)
    b.done(pre + "Liner", "bin_resin")
    # ---- its lid: its sides down over the bag's fold, its top's edge eased, the panel painted on it, a lip at its front to take hold of; its origin on its hinge
    b = Shape()
    lx, ly, lw, lh = LID_AT
    top = lambda co: ((lx + (k + 0.5 + (co.x - cx) / (BW + 2 * LID_OUT) * 0.985) * lw) / PW, (ly + (0.5 - (-co.y - BZ) / (BD + 2 * LID_OUT) * 0.985) * lh) / PH)     # noqa: E731
    g0, g1 = b.ring(o_(-LID_OUT), LID_Y, cx, BZ), b.ring(o_(-LID_OUT), LID_Y + 0.0215, cx, BZ)
    g2, g3 = b.ring(o_(-LID_OUT + 0.0042), LID_Y + 0.0285, cx, BZ), b.ring(o_(-LID_OUT + 0.0150), LID_Y + LID_T, cx, BZ)
    b.band(g0, g1, lid_col)
    b.band(g1, g2, top)
    b.band(g2, g3, top)
    b.fill(g3, top)
    b.fill(g0[::-1], "inside")
    zl = FRONT + LID_OUT
    b.box(cx - 0.036, cx + 0.036, LID_Y + 0.0060, LID_Y + 0.0150, zl - 0.002, zl + 0.0115, lid_col, skip="b")
    yt = LID_Y + LID_T
    if k == 1:
        # (a ring stood up round a hole, the dark in it a hair over the lid)
        circle = lambda r: [(r * math.sin(a * math.pi / 8), r * math.cos(a * math.pi / 8)) for a in range(16)]     # noqa: E731
        h0, h1, h2 = b.ring(circle(0.0525), yt - 0.0004, cx, BZ + HOLE_Z), b.ring(circle(0.0480), yt + 0.0068, cx, BZ + HOLE_Z), b.ring(circle(0.0405), yt + 0.0010, cx, BZ + HOLE_Z)
        b.band(h0, h1, "ring")
        b.band(h1, h2, "ring")
        b.fill(h2, "hole")
    elif k == 2:
        # (the gasket between it and the rim, a dark line under its sides; a steel bar over it from side to side to press it shut and lift it by)
        a0, a1 = b.ring(o_(-0.0030), LID_Y - 0.0065, cx, BZ), b.ring(o_(-0.0030), LID_Y + 0.0010, cx, BZ)
        b.band(a0, a1, "gasket")
        zb = BZ + 0.052
        b.box(cx - 0.052, cx + 0.052, yt + 0.0105, yt + 0.0185, zb - 0.0085, zb + 0.0085, "bar")
        for sx in (-1, 1):
            b.box(cx + sx * 0.046 - 0.006, cx + sx * 0.046 + 0.006, yt - 0.0004, yt + 0.0108, zb - 0.0065, zb + 0.0065, "foot_edge", skip="ud")
    lid = b.done(pre + "Lid", "bin_resin", origin=(cx, LID_Y, BACK - LID_OUT))
    # ---- its pedal: a steel tread on the end of its lever, out of the notch; its origin on its axle under the bin
    b = Shape()
    b.box(cx - 0.037, cx + 0.037, 0.0275, 0.0350, FRONT + 0.010, FRONT + 0.050, {"*": "tread", "f": "bar", "d": "foot"})
    b.box(cx - 0.030, cx + 0.030, 0.0350, 0.0364, FRONT + 0.016, FRONT + 0.044, "rubber", skip="d")
    b.box(cx - 0.0095, cx + 0.0095, 0.0265, 0.0330, FRONT - 0.020, FRONT + 0.012, "foot_edge", skip="fb")
    b.done(pre + "Pedal", "bin_resin", origin=(cx, 0.030, FRONT - 0.075))
    empty(pre + "Top", cx, BH - 0.05, BZ)
    empty(pre + "Floor", cx, PLINTH + 0.012, BZ)
    return lid


pedal_bin("SinkBin", 0, BX)
pedal_bin("SinkBinRec", 1, RX)
pedal_bin("SinkFood", 2, FX)
empty("SinkBinRecHole", RX, LID_Y + LID_T + 0.0068, BZ + HOLE_Z)
# (where whoever empties them stands: before the rubbish and the recycling, facing them)
empty("SinkBinFront", (BX + RX) / 2, 0.0, FRONT + 0.42)

# ---- what's in them, to be seen filling them (item 208): each bin's heap, its origin at its foot's middle (the game raises it with how full
# the bin is, from its floor toward its mouth, and hides it while it's empty); the bags taken out (tied, carried off by the stock keeper) and
# the new one brought back folded, each its own, hidden in the bins till the game wants them
HEAP_X, HEAP_Z = BW / 2 - WALL - 0.0085, BD / 2 - WALL - 0.0085   # (the heap's half across and half deep, inside the bag (item 1956))
NP = 256
hu, hv = grid01(NP)
# (the rubbish: a black bag's inside, its folds catching the light; crumpled tissues, a fish's bones, a few bamboo sticks across it)
heap_px = mix((0.07, 0.07, 0.075), (0.16, 0.16, 0.17), smooth(0.55, 0.9, fbm(NP, 5, 5, 4)))
for k in range(7):
    cx_, cy_ = 0.12 + 0.76 * ((k * 0.381) % 1), 0.12 + 0.76 * ((k * 0.617 + 0.2) % 1)
    blob = smooth(0.075, 0.045, np.hypot(hu - cx_, hv - cy_) + (fbm(NP, 9, 9, 3) - 0.5) * 0.05)
    heap_px = mix(heap_px, (0.93, 0.92, 0.88), blob * (0.8 + 0.2 * fbm(NP, 20, 20, 2)))
for k, (bx_, by_, ang) in enumerate(((0.32, 0.62, 0.5), (0.7, 0.34, -0.9))):
    ca, sa = math.cos(ang), math.sin(ang)
    du, dv = hu - bx_, hv - by_
    al, ac = du * ca + dv * sa, -du * sa + dv * ca
    spine = smooth(0.008, 0.003, np.abs(ac)) * (np.abs(al) < 0.13)
    ribs = smooth(0.006, 0.002, np.abs((al * 60) % 1 - 0.5) / 60) * (np.abs(ac) < 0.04 - np.abs(al) * 0.15) * (np.abs(al) < 0.11)
    heap_px = mix(heap_px, (0.86, 0.81, 0.68), np.clip(spine + ribs, 0, 1))
for k in range(5):
    ang = k * 1.9 + 0.3
    ca, sa = math.cos(ang), math.sin(ang)
    du, dv = hu - (0.2 + 0.15 * k), hv - (0.25 + 0.11 * ((k * 3) % 5))
    al, ac = du * ca + dv * sa, -du * sa + dv * ca
    heap_px = mix(heap_px, (0.66, 0.5, 0.31), smooth(0.006, 0.002, np.abs(ac)) * (np.abs(al) < 0.18))
M["heap"] = pbr("SinkBinHeapPic", (1, 1, 1), tex=image("sink_bin_heap", np.clip(heap_px, 0, 1).astype(np.float32)), rough=0.55)
# (the bottles and cans: a pale blue bag's inside, a can's top showing here and there)
rec_px = mix((0.55, 0.7, 0.8), (0.68, 0.8, 0.88), smooth(0.5, 0.9, fbm(NP, 5, 5, 4)))
for k in range(9):
    cx_, cy_ = 0.1 + 0.8 * ((k * 0.437) % 1), 0.1 + 0.8 * ((k * 0.729 + 0.1) % 1)
    d_ = np.hypot(hu - cx_, hv - cy_)
    rec_px = mix(rec_px, (0.78, 0.79, 0.8), smooth(0.05, 0.044, d_))
    rec_px = mix(rec_px, (0.45, 0.46, 0.48), smooth(0.012, 0.006, np.abs(d_ - 0.03)))
M["recheap"] = pbr("SinkBinRecHeapPic", (1, 1, 1), tex=image("sink_bin_recheap", np.clip(rec_px, 0, 1).astype(np.float32)), rough=0.45)
M["can_red"] = pbr("SinkBinCanRed", lin("#c4271f"), rough=0.3, metal=0.6)
M["can_silver"] = pbr("SinkBinCanSilver", lin("#c9cdd2"), rough=0.25, metal=0.8)
M["bottle_brown"] = pbr("SinkBinBottleBrown", lin("#5a3212"), rough=0.15)
M["bottle_green"] = pbr("SinkBinBottleGreen", lin("#2f6b3c"), rough=0.15)


def heap(name, x, mat, rise, seed_):
    """a heap filling a bag: a grid of 4 by 4 quads as big as the bag's inside, its corners drawn in round, its middle higher, every inner point a little up or down; its
    origin at its foot"""
    rnd = __import__("random").Random(seed_)
    bm_ = bmesh.new()
    n = 4
    vs = {}
    for i in range(n + 1):
        for j in range(n + 1):
            a, b = i / n * 2 - 1, j / n * 2 - 1
            edge = i in (0, n) or j in (0, n)
            y = 0.0 if edge else rise * (1 - 0.5 * (a * a + b * b)) + rnd.uniform(-0.008, 0.008)
            ra, rb = a * (0.8 + 0.2 * math.sqrt(1 - b * b / 2)), b * (0.88 + 0.12 * math.sqrt(1 - a * a / 2))
            vs[i, j] = bm_.verts.new(P(x + ra * HEAP_X, y, BZ + rb * HEAP_Z))
    for i in range(n):
        for j in range(n):
            bm_.faces.new((vs[i, j], vs[i + 1, j], vs[i + 1, j + 1], vs[i, j + 1]))
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    for f in bm_.faces:
        if f.normal.z < 0:
            f.normal_flip()
    uvl = bm_.loops.layers.uv.verify()
    for f in bm_.faces:
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = (0.5 + (co.x - x) / (2 * HEAP_Z), 0.5 + (co.y + BZ) / (2 * HEAP_Z))
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    for poly in o.data.polygons:
        poly.use_smooth = True
    parts.append(o)
    return o


def lathe(name, x, y, z, prof, seg, mat, lying=None, wob=0.0, seed_=0):
    """a turned shape round an upright axis at (x, y, z): `prof` its (radius, height) points from its foot up; its foot and its top closed
    with ladders of quads (no fan into a point), flat; laid on its side toward `lying` (an angle round the upright, radians) if given; each ring's
    points pushed in or out by up to `wob` of its radius (a bag's lumps)"""
    rnd = __import__("random").Random(seed_)
    bm_ = bmesh.new()
    rings = []
    for (r, h) in prof:
        ring = []
        for k in range(seg):
            a = k / seg * 2 * math.pi
            rr = r * (1 + rnd.uniform(-wob, wob))
            ring.append(bm_.verts.new(Vector((rr * math.cos(a), rr * math.sin(a), h))))
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(seg):
            k2 = (k + 1) % seg
            bm_.faces.new((r0[k], r0[k2], r1[k2], r1[k])).smooth = True
    ladder_fill(bm_, rings[0][::-1])
    ladder_fill(bm_, rings[-1])
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if lying is not None:
        o.rotation_euler = (0.0, math.pi / 2, lying)
    o.location = P(x, y, z)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    o.data.materials.append(M[mat])
    parts.append(o)
    return o


CAN = [(0.026, 0.0), (0.033, 0.008), (0.033, 0.112), (0.027, 0.122)]
BOTTLE = [(0.028, 0.0), (0.031, 0.01), (0.031, 0.1), (0.022, 0.125), (0.011, 0.145), (0.011, 0.165)]
rub_heap = heap("SinkBinHeap", BX, "heap", 0.03, 7)
rec_heap = heap("SinkBinRecHeap", RX, "recheap", 0.014, 11)
# (two lying on the bottles and cans' heap, sunk a little into it: a bottle down its length toward the back, a red can across before it; each inside the bag, measured at its angle,
# and under the lid with the bin over full)
items = []
for k, (prof, mat, dx, dz, ang, up) in enumerate(((BOTTLE, "bottle_brown", 0.0, -0.0343, math.pi / 2 - 0.10, 0.006), (CAN, "can_red", 0.0, 0.0815, 0.08, 0.008))):
    r0 = max(r for r, _ in prof)
    length = prof[-1][1]
    ca, sa = math.cos(ang), math.sin(ang)
    far = max(max(abs(dx + s1 * ca * length / 2 - s2 * sa * r0) - HEAP_X, abs(dz + s1 * sa * length / 2 + s2 * ca * r0) - HEAP_Z) for s1 in (-1, 1) for s2 in (-1, 1))
    assert far <= -0.004, ("bin item out of its bag", k, far)
    # (its middle on the spot: its foot back half its length along its lying way)
    items.append(lathe("SinkBinRecItem%d" % k, RX + dx - ca * length / 2, PLINTH + 0.012 + up, BZ + dz + sa * length / 2, prof, 8, mat, lying=ang))
# (each its own mesh under the heap (hung on it once the sets are made, below), not joined into it: a heap of over a hundred triangles is
# more than a small piece is to have; they go up with it as the bin fills)
for o_, x_ in ((rub_heap, BX), (rec_heap, RX)):
    bpy.context.scene.cursor.location = P(x_, 0.0, BZ)
    bpy.ops.object.select_all(action="DESELECT"); o_.select_set(True); bpy.context.view_layer.objects.active = o_
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    o_.location = P(x_, PLINTH + 0.012, BZ)
# (item 1553) what's left of the plates in the food bin's pale green bag: rice, the fish's white flesh and its browned skin, shiso leaves,
# grated daikon, a lemon's wedge, a slice of ginger, wet and heaped
food_px = mix((0.5, 0.42, 0.3), (0.62, 0.55, 0.42), smooth(0.4, 0.9, fbm(NP, 6, 6, 4)))
frnd = np.random.default_rng(53)
for k in range(46):
    cx_, cy_, r_ = frnd.uniform(0.08, 0.92), frnd.uniform(0.08, 0.92), frnd.uniform(0.012, 0.02)
    food_px = mix(food_px, (0.95, 0.94, 0.9), smooth(r_, r_ * 0.55, np.hypot((hu - cx_) * 1.6, hv - cy_)))
for k, (cx_, cy_, col, rr) in enumerate(((0.3, 0.35, (0.93, 0.9, 0.84), 0.1), (0.68, 0.62, (0.62, 0.38, 0.2), 0.08), (0.62, 0.28, (0.9, 0.88, 0.8), 0.07))):
    blob = smooth(rr, rr * 0.7, np.hypot(hu - cx_, hv - cy_) + (fbm(NP, 7, 7, 3) - 0.5) * 0.06)
    food_px = mix(food_px, col, blob)
for k, (cx_, cy_, ang) in enumerate(((0.22, 0.7, 0.6), (0.75, 0.42, -0.4), (0.45, 0.82, 1.9))):
    ca, sa = math.cos(ang), math.sin(ang)
    du, dv = hu - cx_, hv - cy_
    al, ac = du * ca + dv * sa, -du * sa + dv * ca
    leaf = smooth(1.0, 0.85, np.hypot(al / 0.11, ac / 0.06))
    food_px = mix(food_px, (0.22, 0.42, 0.16), leaf)
    food_px = mix(food_px, (0.16, 0.3, 0.12), leaf * smooth(0.006, 0.002, np.abs(ac)))
lem = smooth(0.06, 0.045, np.hypot(hu - 0.52, hv - 0.55)) * (hv < 0.55)
food_px = mix(food_px, (0.95, 0.83, 0.25), lem)
food_px = mix(food_px, (0.87, 0.76, 0.55), smooth(0.03, 0.02, np.hypot(hu - 0.84, hv - 0.78)))
food_px = food_px * (0.92 + 0.1 * fbm(NP, 18, 18, 3))[..., None]
M["foodheap"] = pbr("SinkFoodHeapPic", (1, 1, 1), tex=image("sink_food_heap", np.clip(food_px, 0, 1).astype(np.float32)), rough=0.4)
food_heap = heap("SinkFoodHeap", FX, "foodheap", 0.026, 17)
bpy.context.scene.cursor.location = P(FX, 0.0, FZ)
bpy.ops.object.select_all(action="DESELECT"); food_heap.select_set(True); bpy.context.view_layer.objects.active = food_heap
bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
food_heap.location = P(FX, PLINTH + 0.012, FZ)
# (the bags tied up and taken out: a lumpy sack gathered to a knot at its top, black for the rubbish and pale blue for the bottles and
# cans; their origin at their knot, where a hand holds them)
# (item 1381, the owner's 「記得丟垃圾或做資源回收時，要有該動作」「及垃圾袋的模型」: made over as a full bin bag is lifted out of a bin this
# size. They were a teardrop eight sides round and 0.3 tall, plain black or blue, a small lump in his hands; now its body swells out past
# the bin's mouth (its sides held it in) over a flattish foot, its shoulders drawn in in six pleats to the neck where it's gathered and tied,
# the knot over that and the tie's two ends standing up out of it. Twelve round (each pleat two of them), lumped a little by what's in it;
# its foot and the knot's top closed with ladders (no fan). Its faces from a picture of its own: the plastic's sheen and creases, the
# pleats' folds in light and shade; the recycling's pale blue and half see-through, as such bags are, the cans and bottles in it showing
# through. 0.394 tall, 0.30 across its swell)
BAG = [(0.095, 0.0), (0.138, 0.034), (0.152, 0.112), (0.146, 0.2), (0.115, 0.268), (0.064, 0.322), (0.022, 0.356), (0.03, 0.376), (0.011, 0.394)]
BAG_KNOT, BAG_SEG = 0.376, 12
# (each ring's pleats (of its radius, out and in by turns round it) and its lumps (the most, of its radius, either way))
BAG_PLEAT = (0.0, 0.0, 0.0, 0.03, 0.14, 0.26, 0.0, 0.0, 0.0)
BAG_LUMP = (0.02, 0.05, 0.06, 0.05, 0.03, 0.0, 0.0, 0.06, 0.0)


def bag_pic(seed_, base, rec):
    """a full bag's picture (u round it from its +x, v up it): its plastic's sheen round its swell and over its shoulders, its creases, its
    pleats' folds; the recycling's with the cans and bottles in it showing through"""
    n = 128
    u_, v_ = grid01(n)
    rnd = np.random.default_rng(seed_)
    lit = 0.35 * np.exp(-((v_ - 0.42) / 0.14) ** 2) + 0.22 * np.exp(-((v_ - 0.66) / 0.05) ** 2) - 0.3 * np.clip(1 - v_ / 0.12, 0, 1)
    # (the pleats: their ridges lit and their folds dark, from its shoulders up to its neck)
    w = np.clip((v_ - 0.6) / 0.12, 0, 1) * np.clip((0.92 - v_) / 0.04, 0, 1)
    f = np.cos(2 * np.pi * 6 * u_)
    lit += w * (0.55 * np.clip(f, 0, 1) ** 2 - 0.6 * np.clip(-f, 0, 1) ** 2)
    # (creases over its body: short lines of light, each with its shade beside it, wrapped round its seam)
    for _ in range(10):
        u0, v0, a, ln = rnd.uniform(0, 1), rnd.uniform(0.12, 0.6), rnd.uniform(-0.9, 0.9), rnd.uniform(0.06, 0.16)
        x = (u_ - u0 + 0.5) % 1.0 - 0.5
        y = v_ - v0
        along, across = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)
        k = np.clip(1 - np.abs(along) / (ln / 2), 0, 1)
        lit += 0.4 * k * np.exp(-(across / 0.006) ** 2) - 0.25 * k * np.exp(-((across - 0.013) / 0.008) ** 2)
    col = np.empty((n, n, 3), np.float32)
    col[:] = np.asarray(base, np.float32)
    if rec:
        # (the cans and bottles in it, upright and lying, darker where they're against it)
        sh = np.zeros((n, n), np.float32)
        for (uc, vc, hw, hh, ang) in ((0.12, 0.24, 0.04, 0.13, 0.2), (0.38, 0.18, 0.04, 0.13, -0.15), (0.58, 0.36, 0.11, 0.035, 0.0),
                                      (0.83, 0.22, 0.035, 0.2, 0.1), (0.3, 0.48, 0.1, 0.03, 0.25)):
            x = (u_ - uc + 0.5) % 1.0 - 0.5
            y = v_ - vc
            xr, yr = x * np.cos(ang) + y * np.sin(ang), -x * np.sin(ang) + y * np.cos(ang)
            d = np.maximum(np.abs(xr) / hw, np.abs(yr) / hh)
            sh = np.maximum(sh, np.clip((1.08 - d) / 0.08, 0, 1))
        col *= (1 - 0.34 * sh)[..., None]
        col *= (1 + 0.35 * lit)[..., None]
    else:
        col += 0.3 * lit[..., None]
    return np.clip(col, 0, 1)


M["bag_rub"] = pbr("SinkBinBagPic", (1, 1, 1), tex=image("sink_bin_bag", bag_pic(31, (0.114, 0.118, 0.129), False)), rough=0.4)
M["bag_rec"] = pbr("SinkBinRecBagPic", (1, 1, 1), tex=image("sink_bin_recbag", bag_pic(37, (0.65, 0.796, 0.89), True)), rough=0.38)


def bin_bag(name, x0, y0, z0, mat, seed_, k_=1.0):
    """a full bag tied up (BAG, BAG_PLEAT, BAG_LUMP), its foot on (x0, y0, z0); its picture round it (u) and up it (v). (Item 1553) `k_` its
    size, of the pair's"""
    rnd = __import__("random").Random(seed_)
    bm_ = bmesh.new()
    uvl = bm_.loops.layers.uv.new("UVMap")
    H = BAG[-1][1]
    rings = []
    for i, (r, h) in enumerate((r_ * k_, h_ * k_) for (r_, h_) in BAG):
        ring = []
        for k in range(BAG_SEG):
            a = k / BAG_SEG * 2 * math.pi
            rr = r * (1 + BAG_PLEAT[i] * (1 if k % 2 == 0 else -1) + rnd.uniform(-BAG_LUMP[i], BAG_LUMP[i]))
            ring.append(bm_.verts.new(Vector((rr * math.cos(a), rr * math.sin(a), h))))
        rings.append(ring)
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        v0, v1 = BAG[i][1] / H, BAG[i + 1][1] / H
        for k in range(BAG_SEG):
            k2 = (k + 1) % BAG_SEG
            f = bm_.faces.new((r0[k], r0[k2], r1[k2], r1[k]))
            ua, ub = k / BAG_SEG, (k + 1) / BAG_SEG
            for lp, uv in zip(f.loops, ((ua, v0), (ub, v0), (ub, v1), (ua, v1))):
                lp[uvl].uv = uv
    # (its foot and the knot's top closed across, each one shade of it)
    for ring, vv in ((rings[0][::-1], 0.03), (rings[-1], 0.97)):
        for f in ladder_fill(bm_, ring):
            for lp in f.loops:
                lp[uvl].uv = (0.25, vv)
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = P(x0, y0, z0)
    o.data.materials.append(M[mat])
    for poly in o.data.polygons:
        poly.use_smooth = True
    parts.append(o)
    return o


# (item 1553) the food bin's: smaller, a pale green, tied the same
M["bag_food"] = pbr("SinkFoodBagPic", (1, 1, 1), tex=image("sink_food_bag", bag_pic(41, (0.62, 0.74, 0.5), False)), rough=0.4)
FOOD_BAG_K = 0.72
for nm, x_, mat, sd, z_, k_ in (("SinkBinBag", BX, "bag_rub", 3, BZ, 1.0), ("SinkBinRecBag", RX, "bag_rec", 5, BZ, 1.0),
                                ("SinkFoodBag", FX, "bag_food", 9, FZ, FOOD_BAG_K)):
    b_ = bin_bag(nm, x_, PLINTH + 0.02, z_, mat, sd, k_)
    # (and its tie's two ears standing up out of the knot, as a tied bin bag's handles do (item 369): two flat lobes, out each way; joined to
    # it, the knot's shade of its picture)
    for sd_ in (-1, 1):
        e_ = bpy.data.objects.new(nm + "Ear", bpy.data.meshes.new(nm + "Ear"))
        bpy.context.collection.objects.link(e_)
        bme = bmesh.new()
        euv = bme.loops.layers.uv.new("UVMap")
        bmesh.ops.create_cube(bme, size=1.0)
        bmesh.ops.scale(bme, vec=Vector((0.03, 0.005, 0.056)) * k_, verts=bme.verts)
        bmesh.ops.translate(bme, vec=Vector((0.0, 0.0, 0.026 * k_)), verts=bme.verts)
        bmesh.ops.rotate(bme, cent=Vector((0, 0, 0)), matrix=Matrix.Rotation(sd_ * 0.75, 3, "Y"), verts=bme.verts)
        for f in bme.faces:
            for lp in f.loops:
                lp[euv].uv = (0.25, 0.9)
        bme.to_mesh(e_.data)
        bme.free()
        e_.location = P(x_, PLINTH + 0.02 + (BAG_KNOT + 0.006) * k_, z_)
        e_.data.materials.append(M[mat])
        bpy.ops.object.select_all(action="DESELECT"); e_.select_set(True); b_.select_set(True); bpy.context.view_layer.objects.active = b_
        bpy.ops.object.join()
    bpy.context.scene.cursor.location = P(x_, PLINTH + 0.02 + BAG_KNOT * k_, z_)
    bpy.ops.object.select_all(action="DESELECT"); b_.select_set(True); bpy.context.view_layer.objects.active = b_
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
# (a new bag brought back to go in (item 369, the owner's 「黃圈是?」: a flat black square at his belly read as nothing): a roll of black bin
# bags, as they're sold: twelve sides round, a paper sleeve round its middle, its cardboard core's hole through it (kraft inside it and at
# its ends), the first bag torn loose and hanging off its front, curling out a little. Its axis across his hands (x), its middle its origin,
# where he holds it. 99 quads: no fan (the ends are rings to the core, the core a tube); its rims hard (each face its own corners there)
M["bagroll"] = pbr("SinkBagRoll", lin("#151517"), rough=0.32)
M["bagcore"] = pbr("SinkBagCore", lin("#b48a58"), rough=0.85)
M["bagband"] = pbr("SinkBagBand", lin("#ece7da"), rough=0.7)
M["bagsheet"] = pbr("SinkBagSheet", lin("#18181a"), rough=0.36)
M["bagsheet"].use_backface_culling = False
ROLL_R, ROLL_CORE, ROLL_EDGE, ROLL_HALF, ROLL_BAND, ROLL_SEG = 0.026, 0.0085, 0.0018, 0.06, 0.024, 12


def bag_roll(name, x0, y0, z0):
    bm_ = bmesh.new()
    me = bpy.data.meshes.new(name)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    mats = ("bagroll", "bagband", "bagcore", "bagsheet")
    for m_ in mats:
        o.data.materials.append(M[m_])

    def ring(x, r):
        # (round the axis (x) in the game's frame: y up, z out of the front)
        return [bm_.verts.new(P(x, r * math.sin(k / ROLL_SEG * 2 * math.pi), r * math.cos(k / ROLL_SEG * 2 * math.pi))) for k in range(ROLL_SEG)]

    def band(r0, r1, mat, want):
        """quads between two rings, each turned to face `want` at its middle (a function of the face's centre, Blender's frame)"""
        for k in range(ROLL_SEG):
            k2 = (k + 1) % ROLL_SEG
            f = bm_.faces.new((r0[k], r0[k2], r1[k2], r1[k]))
            f.material_index = mats.index(mat)
            f.normal_update()
            if f.normal.dot(want(f.calc_center_median())) < 0:
                f.normal_flip()
    outward = lambda c: Vector((0.0, c.y, c.z))
    inward = lambda c: Vector((0.0, -c.y, -c.z))
    # (its outside, along it: the black, the paper sleeve, the black)
    xs = (-ROLL_HALF, -ROLL_BAND, ROLL_BAND, ROLL_HALF)
    outer = [ring(x, ROLL_R) for x in xs]
    for i, mat in enumerate(("bagroll", "bagband", "bagroll")):
        band(outer[i], outer[i + 1], mat, outward)
    # (its ends, their own rims (hard edges): the plastic's wound edge in to the core's, then the core's own edge; the core a tube through,
    # kraft inside)
    cores = []
    for x, sd in ((-ROLL_HALF, -1.0), (ROLL_HALF, 1.0)):
        rim, mid, inn = ring(x, ROLL_R), ring(x, ROLL_CORE + ROLL_EDGE), ring(x, ROLL_CORE)
        band(rim, mid, "bagroll", lambda c, sd=sd: Vector((sd, 0.0, 0.0)))
        band(mid, inn, "bagcore", lambda c, sd=sd: Vector((sd, 0.0, 0.0)))
        cores.append(ring(x, ROLL_CORE))
    band(cores[0], cores[1], "bagcore", inward)
    # (the first bag torn loose: off the roll's foot at its front, down and curling out, a little narrower than the roll)
    W = 0.05
    drop = [(-ROLL_R - 0.0006, 0.0), (-ROLL_R - 0.02, 0.004), (-ROLL_R - 0.04, 0.011), (-ROLL_R - 0.056, 0.021)]
    rows = [(bm_.verts.new(P(-W, y, z)), bm_.verts.new(P(W, y, z))) for (y, z) in drop]
    for (l0, r0), (l1, r1) in zip(rows, rows[1:]):
        f = bm_.faces.new((l0, r0, r1, l1))
        f.material_index = mats.index("bagsheet")
        f.normal_update()
        if f.normal.dot(P(0.0, 0.0, 1.0)) < 0:
            f.normal_flip()
    bm_.to_mesh(me)
    bm_.free()
    # (smooth round the roll and the core; the sheet flat)
    for poly in o.data.polygons:
        poly.use_smooth = mats[poly.material_index] != "bagsheet"
    o.location = P(x0, y0, z0)
    parts.append(o)
    return o


nb = bag_roll("SinkBinNewBag", BX, PLINTH + 0.02 + ROLL_R + 0.06, BZ)
assert len(nb.data.polygons) <= 100, ("the roll's over a small piece's faces", len(nb.data.polygons))
print("NEW_BAG_ROLL", len(nb.data.polygons), "faces")
empty("SinkFront", (x0 + x1) / 2, 0.0, D / 2 + 0.45)

# ---------------------------------------------------------------------------------------------------- out
root = bpy.data.objects.new("Sink", None)
bpy.context.collection.objects.link(root)
# (what stands on it in sets of its own, each a piece the game places by itself; the tap's handle a set, to be turned)
SETS = (("SinkBasketSet", ("SinkBasket", "SinkRackSlot", "SinkRackFace", "SinkRackBox")),
        ("SinkScrubSet", ("SinkDish0", "SinkPalm")),
        ("SinkSoapSet", ("SinkDish1", "SinkSoap")),
        ("SinkDetergentSet", ("SinkDetergent",)),
        ("SinkSpongeSet", ("SinkSponge",)),
        ("SinkDryerRack", ("SinkRackWire", "SinkDryerRack0", "SinkDryerRack1")),
        ("SinkTowelSet", ("SinkTowel",)),
        ("SinkBinSet", ("SinkBin",)),
        ("SinkFoodSet", ("SinkFood",)),
        ("SinkDryerDoor", ("SinkDryerDoorBar", "SinkDryerGlass", "SinkDryerHandle")),
        ("SinkTapHandle", ("SinkTapStem", "SinkTapArm", "SinkTapKnob", "SinkTapCap")))
holder = {}
for set_name, prefixes in SETS:
    e = bpy.data.objects.new(set_name, None)
    bpy.context.collection.objects.link(e)
    e.parent = root
    holder[set_name] = (e, prefixes)
# (the handle turns about the tap's own upright; the dryer's door about its hinge along its foot)
holder["SinkTapHandle"][0].location = P(tx, H + 0.158, tz)
holder["SinkDryerDoor"][0].location = P(*DOOR_HINGE)
holder["SinkDryerRack"][0].location = P(*RACK_AT)
# (the holders' own places taken in before what's in them is hung on them, so nothing moves)
bpy.context.view_layer.update()
for o in parts:
    home = next((e for (e, prefixes) in holder.values() if o.name.startswith(prefixes)), None)
    if home is None:
        o.parent = root
    else:
        mw = o.matrix_world.copy()
        o.parent = home
        o.matrix_parent_inverse = home.matrix_world.inverted()
        o.matrix_world = mw
tris = 0
for o in parts:
    if o.type == "MESH":
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
print("SINK_TRIS", tris)
# (the bottles and cans lying on the recycling bin's heap hung on it, to go up with it as the bin fills (item 208): where they are kept)
bpy.context.view_layer.update()
lid_, hole_ = bpy.data.objects["SinkBinRecLid"], bpy.data.objects["SinkBinRecHole"]
mw = hole_.matrix_world.copy()
hole_.parent = lid_
hole_.matrix_parent_inverse = lid_.matrix_world.inverted()
hole_.matrix_world = mw
heap_ = bpy.data.objects["SinkBinRecHeap"]
for o in parts:
    if o.name.startswith("SinkBinRecItem"):
        mw = o.matrix_world.copy()
        o.parent = heap_
        o.matrix_parent_inverse = heap_.matrix_world.inverted()
        o.matrix_world = mw
if os.environ.get("PREVIEW_OPEN"):
    for nm in ("SinkBinLid", "SinkBinRecLid", "SinkFoodLid"):
        o_ = bpy.data.objects[nm]
        o_.rotation_euler.x += 1.52
    for nm, k in (("SinkBinHeap", 0.6), ("SinkBinRecHeap", 0.45)):
        o_ = bpy.data.objects[nm]
        o_.location.z += k * (BH - 0.05 - PLINTH - 0.012)
if PREVIEW:
    for nm in ("SinkBinBag", "SinkBinRecBag", "SinkFoodBag", "SinkBinNewBag"):      # (the bags for carrying: hidden in the game till they are)
        bpy.data.objects[nm].hide_render = True
    at = P(*map(float, os.environ.get("PREVIEW_AT", "-0.1,%f,0" % (H * 0.7)).split(",")))
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(*map(float, os.environ.get("PREVIEW_CAM", "0.9,1.55,2.0").split(",")))
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (at - cam.location).to_track_quat("-Z", "Y")
    cam.data.lens = 40
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy = 3.5
    sun.rotation_euler = (0.8, 0.2, 0.6)
    bpy.context.collection.objects.link(sun)
    w = bpy.data.worlds.new("W")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.55, 0.55, 1)
    bpy.context.scene.world = w
export_dish(root, parts + [root] + [e for (e, _) in holder.values()], os.path.join(PROJECT, "public", "models", "sink.glb"), os.path.join(PROJECT, "blender", "sink.blend"), PREVIEW)
print("SINK_DONE")
