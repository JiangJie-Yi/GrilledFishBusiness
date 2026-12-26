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
from textmask import lathe, picture, text_mask  # noqa: E402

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
    "liner": pbr("SinkBinLiner", lin("#1a1a1c"), rough=0.7),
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
# (beside the cabinet's other end, toward its front: the bins (the owner's, 2026-11-11: "the old bin taken away, a rubbish bin and a recycling
# bin in its place"; bigger and close against the cabinet's side (item 94); their backs against the wall, opening (item 136)). Made over in
# the shop's own joinery (item 208, the owner's, 2026-11-16: 「垃圾桶及資源回收桶不好看，然後它們也得運作」: they were two plain plastic boxes,
# a charcoal one and a blue one): a matching pair of wooden bins as the washroom's washstand is made, dark sugi corner posts and rails round
# pale hinoki, the front a lattice of hinoki slats (竪格子) over a dark ground, a dark plinth set back under it; a hinoki lid on each, hinged
# along its back (each origin on its hinge, for the game to lift), a sugi pull under its front edge; a little hinoki plaque on each front with
# its name burnt into it (一般垃圾 / 燃えるゴミ; 資源回收 / びん・かん and the recycling mark), the words drawn into one picture (BIN_PRINT);
# the recycling bin's lid with a round, brass-ringed hole for a bottle or a can. Inside each, a bag over its mouth (black for the rubbish,
# pale blue for the bottles and cans), each its own (the game takes it out with what's in it, and puts a new one in); and where the bin's
# mouth and its floor are (SinkBinTop and SinkBinFloor, SinkBinRecTop and SinkBinRecFloor) for what's thrown in to be drawn filling it.
BW, BH = 0.26, 0.52
BX = -W / 2 - BW / 2 - 0.01
BZ = -D / 2 + 0.016 + BW / 2
RX = BX - BW - 0.03         # the recycling bin's, out beside the rubbish bin
M["liner_rec"] = pbr("SinkBinLinerRec", lin("#9fc4dd"), rough=0.55)
POST = 0.024                # the corner posts' side
PLINTH = 0.04               # the plinth's height
TOPF = 0.035                # the top frame's depth down from the top
LID_T = 0.018               # the lid's thickness


def shell(name, x, z, y0, y1, half, mat, inward=False, bottom=True):
    """an open square shell round (x, z), `half` out each way, from y0 to y1: its four sides (and its foot), facing out or in"""
    bm_ = bmesh.new()
    lo = [bm_.verts.new(P(x + sx * half, y0, z + sz * half)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    hi = [bm_.verts.new(P(x + sx * half, y1, z + sz * half)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        j = (i + 1) % 4
        bm_.faces.new((lo[i], lo[j], hi[j], hi[i]))
    if bottom:
        bm_.faces.new(lo[::-1])
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    if inward:
        bmesh.ops.reverse_faces(bm_, faces=bm_.faces)
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    box_uv(o, 0.5)
    o.data.materials.append(M[mat])
    parts.append(o)
    return o


def open_box(name, x0, x1, y0, y1, z0, z1, mat):
    """a box open at its top: its four sides and its foot, facing out"""
    bm_ = bmesh.new()
    lo = [bm_.verts.new(P(x, y0, z)) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]
    hi = [bm_.verts.new(P(x, y1, z)) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))]
    for i in range(4):
        j = (i + 1) % 4
        bm_.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bm_.faces.new(lo[::-1])
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    box_uv(o, 0.6)
    o.data.materials.append(M[mat])
    parts.append(o)
    return o


def frame_ring(name, x, z, y0, y1, outer, inner, mat):
    """a square frame round (x, z), `outer` across outside and `inner` inside, from y0 to y1: its top, its foot, its outer and inner sides"""
    bm_ = bmesh.new()
    def sq(y, h):
        return [bm_.verts.new(P(x + sx * h, y, z + sz * h)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ot, it, ob, ib = sq(y1, outer / 2), sq(y1, inner / 2), sq(y0, outer / 2), sq(y0, inner / 2)
    for i in range(4):
        j = (i + 1) % 4
        bm_.faces.new((ot[i], ot[j], it[j], it[i]))      # top
        bm_.faces.new((ob[j], ob[i], ib[i], ib[j]))      # foot
        bm_.faces.new((ob[i], ob[j], ot[j], ot[i]))      # outer side
        bm_.faces.new((it[i], it[j], ib[j], ib[i]))      # inner side
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    box_uv(o, 0.5)
    o.data.materials.append(M[mat])
    parts.append(o)
    return o


def join_into(first, rest):
    bpy.ops.object.select_all(action="DESELECT")
    for o in [first, *rest]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = first
    bpy.ops.object.join()
    for o in rest:
        parts.remove(o)
    return first


# (made over as the pails a kitchen really has, each of its own stuff (item 1887, the owner's 「都是木桶? 能否符合真實感一點」, the three of them
# circled: hinoki tubs all alike, 桶, since item 434): the rubbish in a galvanised one (トタン), two ribs rolled out of its side, a stepped lid with a
# strap to lift it by; the recycling in a blue polythene one (ポリペール), fluted, a collar round it to hold it by, its lid with a pale-ringed hole;
# the scraps in a small enamelled one (琺瑯), cream, its foot and its edge navy, chipped to the iron, its bail hung down behind it. Each as big round
# and as tall as the tub it was, its lid, its bag and what's in it where they were (the game's hands and lids go by them). One picture for all three
# (PAIL: a strip round each one's outside, a square for each one's lid, plain colours for the rest), their relief in another; on each front its
# sticker (PAIL_TAG))
TUB_SEG = 20
TUB_R0, TUB_R1 = 0.112, 0.124       # its outside's radius at its foot and at its mouth
TUB_T = 0.012                       # how much narrower it is inside (its rim rolled over)
LID_R = TUB_R1 + 0.004
LID_Y = BH + 0.002                  # the lid's foot, on the bag's fold over the rim


def tub_r(y):
    return TUB_R0 + (TUB_R1 - TUB_R0) * y / BH


# (the hinoki's two draws of noise that were here still taken: every picture after this one comes out as it was)
SN = 512
fbm(SN, 3, 12, 4), fbm(SN, 16, 16, 3)
RNG_KEPT = common.rng
common.rng = np.random.default_rng(1887)
PN, STRIP = 1024, 256
PAIL = {"steel": 0, "blue": 1, "enamel": 2}
SWATCH = {"steel": (0.60, 0.62, 0.64), "steel_in": (0.27, 0.28, 0.29), "blue": (0.34, 0.57, 0.71), "blue_in": (0.15, 0.27, 0.36), "enamel": (0.90, 0.86, 0.76),
          "enamel_in": (0.52, 0.49, 0.42), "navy": (0.12, 0.17, 0.28), "pale": (0.88, 0.89, 0.86), "hole": (0.045, 0.05, 0.055), "wood": (0.52, 0.33, 0.18),
          "wire": (0.42, 0.42, 0.41)}


def pail_pictures():
    """the three pails' colours and relief (the strips from the picture's foot up, each round its pail, its front at the middle; the lids' squares, then
    the plain colours, along its top)"""
    pic, rel = np.zeros((PN, PN, 3), np.float32), np.full((PN, PN), 0.5, np.float32)
    n1, n2, n3 = fbm(PN, 5, 5, 4), fbm(PN, 26, 26, 3), fbm(PN, 120, 120, 2)
    u, v_ = grid01(PN)
    rows = np.arange(STRIP)
    uu, vv = u[:STRIP], np.tile(((rows + 0.5) / STRIP)[:, None], (1, PN))
    a1, a2, a3 = n1[:STRIP], n2[:STRIP], n3[:STRIP]
    rnd = np.random.default_rng(5)

    def spangle(w, h, n, sx, sy):
        """the zinc's flowers: a scatter of crystals, each its own grey, and their edges"""
        gx, gy = np.meshgrid(np.arange(w) / w * sx, np.arange(h) / h * sy)
        q, best, next_, who = rnd.random((n, 2)) * (sx, sy), np.full((h, w), 9.0), np.full((h, w), 9.0), np.zeros((h, w), int)
        for i, (x, y) in enumerate(q):
            dx = np.abs(gx - x)
            d = np.hypot(np.minimum(dx, sx - dx), gy - y)
            near = d < best
            next_ = np.where(near, best, np.minimum(next_, d))
            best, who = np.where(near, d, best), np.where(near, i, who)
        return rnd.random(n)[who], next_ - best
    # --- galvanised: its flowers, the seam up its back and beside its front, wetted and dulled toward its foot, scuffed on its ribs
    tone, gap = spangle(PN, STRIP, 1500, 0.74, 0.52)
    c = mix((0.65, 0.67, 0.69), (0.80, 0.82, 0.83), tone * 0.65 + 0.35 * a2)
    c = c * (0.93 + 0.12 * a1)[..., None]
    c = mix(c, (0.50, 0.50, 0.49), smooth(0.30, 0.02, vv + 0.16 * (a1 - 0.5)) * 0.65)
    c = mix(c, (0.46, 0.33, 0.21), smooth(0.055, 0.0, vv + 0.05 * (a2 - 0.5)) * 0.55)
    for y in (0.16, 0.40):
        d = np.abs(vv * BH - y)
        c = mix(c, (0.90, 0.91, 0.91), smooth(0.006, 0.001, d) * (0.35 + 0.5 * a2))
        c = c * (1 - 0.34 * smooth(0.006, 0.0, np.abs(vv * BH - (y - 0.0155))))[..., None]
    drip = smooth(0.62, 0.85, fbm(PN, 60, 2, 3)[:STRIP]) * smooth(0.92, 0.6, vv)
    c = mix(c, (0.87, 0.88, 0.87), drip * 0.28)
    seam = np.abs(((uu - 0.17) % 1) * 0.74)
    c = c * (1 - 0.4 * smooth(0.0022, 0.0, np.abs(seam - 0.004)))[..., None]
    pic[:STRIP], rel[:STRIP] = c, 0.5 + 0.05 * tone + 0.25 * smooth(0.004, 0.003, seam) + 0.05 * a2
    # --- polythene: fluted up to its collar, the blue sun-paled on the ridges, knocked and scratched, dust in the grooves at its foot
    flute = 0.5 + 0.5 * np.cos(uu * 40 * 2 * math.pi)
    ribbed = smooth(0.12, 0.15, vv) * smooth(0.80, 0.77, vv)
    c = mix((0.225, 0.445, 0.60), (0.40, 0.63, 0.755), 0.25 + 0.45 * flute * ribbed + 0.3 * a1)
    c = mix(c, (0.42, 0.44, 0.42), smooth(0.22, 0.0, vv + 0.10 * (a1 - 0.5)) * 0.45)
    scratch = np.zeros((STRIP, PN), np.float32)
    for k in range(34):
        x, y, ln, an = rnd.random() * PN, rnd.random() * STRIP, 10 + 50 * rnd.random(), rnd.normal(0, 0.5)
        for t in np.linspace(0, 1, int(ln * 2)):
            scratch[int(y + math.sin(an) * ln * t * 0.4) % STRIP, int(x + math.cos(an) * ln * t) % PN] = 0.12 + 0.3 * rnd.random()
    c = mix(c, (0.62, 0.76, 0.83), scratch * smooth(0.0, 0.3, vv))
    c = c * (1 - 0.35 * smooth(0.008, 0.0, np.abs(vv * BH - 0.421)))[..., None]
    pic[STRIP:2 * STRIP], rel[STRIP:2 * STRIP] = c, 0.5 + 0.8 * flute * ribbed - 0.12 * scratch
    # --- enamel: cream, a little uneven, navy round its foot and under its rim with a fine line by it; chips gone to the iron, rusted round them
    c = mix((0.90, 0.86, 0.755), (0.955, 0.925, 0.84), a1) * (0.90 + 0.10 * smooth(0.0, 0.35, vv))[..., None]
    y = vv * 0.44
    navy = np.maximum(smooth(0.0225, 0.0215, y + 0.0012 * (a2 - 0.5)), smooth(0.3765, 0.3775, y + 0.0012 * (a2 - 0.5)))
    navy = np.maximum(navy, smooth(0.0012, 0.0006, np.abs(y - 0.3665)))
    c = mix(c, (0.115, 0.165, 0.285), navy)
    chip = np.zeros_like(y)
    for k in range(26):
        cx, cy = rnd.random(), (abs(rnd.normal(0, 0.012)) if k % 3 else 0.372 + 0.02 * rnd.random())
        r = 0.0016 + 0.0050 * rnd.random() ** 2
        d = np.hypot(((uu - cx + 0.5) % 1 - 0.5) * 0.51, y - cy) + 0.0035 * (a3 - 0.5) + 0.002 * (a2 - 0.5)
        chip = np.maximum(chip, smooth(r + 0.0018, r, d))
    c = mix(c, (0.52, 0.30, 0.16), smooth(0.05, 0.45, chip) * 0.8)
    c = mix(c, (0.085, 0.07, 0.065), smooth(0.55, 0.9, chip))
    pic[2 * STRIP:3 * STRIP], rel[2 * STRIP:3 * STRIP] = c, 0.62 - 0.4 * smooth(0.4, 0.8, chip) + 0.03 * a1
    # --- the lids, seen from over them
    q = STRIP
    yy, xx = (np.mgrid[0:q, 0:q] + 0.5) / q - 0.5
    rr, b1, b2 = np.hypot(xx, yy) * 2, n1[:q, 300:300 + q], n2[:q, 300:300 + q]
    tone, _ = spangle(q, q, 190, 0.26, 0.26)
    lid = [mix((0.65, 0.67, 0.69), (0.80, 0.82, 0.83), tone * 0.65 + 0.35 * b2) * (0.92 + 0.12 * b1)[..., None],
           mix((0.265, 0.49, 0.645), (0.40, 0.63, 0.755), 0.2 + 0.6 * b1),
           mix((0.90, 0.86, 0.755), (0.955, 0.925, 0.84), b1)]
    ring = smooth(0.03, 0.0, np.abs(rr - 0.80))
    lid[0] = mix(lid[0], (0.46, 0.47, 0.48), ring * 0.8)
    lid[1] = mix(lid[1], (0.17, 0.34, 0.46), ring * 0.8)
    lid[2] = mix(lid[2], (0.115, 0.165, 0.285), smooth(0.90, 0.915, rr + 0.01 * (b2 - 0.5)))
    lid[2] = mix(lid[2], (0.085, 0.07, 0.065), smooth(0.80, 0.86, b2) * smooth(0.80, 0.9, rr))
    for k, c in enumerate(lid):
        pic[3 * q:, k * q:(k + 1) * q] = c
    # --- the plain colours, four across
    for k, c in enumerate(SWATCH.values()):
        i, j = k % 4, k // 4
        pic[3 * q + j * 64:3 * q + j * 64 + 64, 3 * q + i * 64:3 * q + i * 64 + 64] = c
    nrm = to_normal(rel, 1.1)
    for e in (0, STRIP - 1, STRIP, 2 * STRIP - 1, 2 * STRIP, 3 * STRIP - 1):
        nrm[e] = (0.5, 0.5, 1.0)
    nrm[3 * q:] = (0.5, 0.5, 1.0)
    return image("sink_pails", np.clip(pic, 0, 1).astype(np.float32)), image("sink_pails_n", nrm.astype(np.float32), data=True)


PAIL_PIC, PAIL_NRM = pail_pictures()
M["steel_pail"] = pbr("SinkPailSteel", (1, 1, 1), tex=PAIL_PIC, nrm=PAIL_NRM, rough=0.42, metal=0.7)
M["blue_pail"] = pbr("SinkPailBlue", (1, 1, 1), tex=PAIL_PIC, nrm=PAIL_NRM, rough=0.5)
M["enamel_pail"] = pbr("SinkPailEnamel", (1, 1, 1), tex=PAIL_PIC, nrm=PAIL_NRM, rough=0.22)


def swatch_uv(name):
    k = list(SWATCH).index(name)
    return (0.75 + (k % 4 + 0.5) / 16, 0.75 + (k // 4 + 0.5) / 16)


def dab(o, name):
    """a whole object in one of the picture's plain colours"""
    for d in o.data.uv_layers.active.data:
        d.uv = swatch_uv(name)
    return o


def rod4(name, pts, r, mat, colour, shut=False):
    """a four-sided rod along the points (the game's frame), in one plain colour; its ends shut if asked"""
    bm_ = bmesh.new()
    uvl = bm_.loops.layers.uv.new("UVMap")
    q = [P(*p) for p in pts]
    rings = []
    for i, c in enumerate(q):
        d = (q[min(i + 1, len(q) - 1)] - q[max(i - 1, 0)]).normalized()
        side = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))).normalized()
        up = side.cross(d).normalized()
        rings.append([bm_.verts.new(c + (side * math.cos(t) + up * math.sin(t)) * r) for t in (math.pi / 4, 0.75 * math.pi, 1.25 * math.pi, 1.75 * math.pi)])
    for a, b in zip(rings, rings[1:]):
        for k in range(4):
            bm_.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    if shut:
        bm_.faces.new(rings[0][::-1])
        bm_.faces.new(rings[-1])
    for f in bm_.faces:
        for lp in f.loops:
            lp[uvl].uv = swatch_uv(colour)
    return mesh_of_bm(name, bm_, [mat], smooth_shade=False)


def ring_verts(bm_, cx, cz, r, y, seg=TUB_SEG):
    return [bm_.verts.new(P(cx + r * math.cos(k / seg * 2 * math.pi), y, cz + r * math.sin(k / seg * 2 * math.pi))) for k in range(seg)]


def band(bm_, lo, hi, mat_i, uvl, v0, v1, seg=TUB_SEG):
    """quads between two rings of verts, its picture's u round it (0 to 1, its seam's loops given 1), v from v0 at `lo` to v1 at `hi`"""
    for k in range(seg):
        k2 = (k + 1) % seg
        f = bm_.faces.new((lo[k], lo[k2], hi[k2], hi[k]))
        f.material_index = mat_i
        for lp, (uu, vv) in zip(f.loops, ((k / seg, v0), ((k + 1) / seg, v0), ((k + 1) / seg, v1), (k / seg, v1))):
            lp[uvl].uv = (uu, vv)


def mesh_of_bm(name, bm_, mats, smooth_shade=True):
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    me = bpy.data.meshes.new(name)
    bm_.to_mesh(me)
    bm_.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for m in mats:
        o.data.materials.append(M[m])
    for poly in o.data.polygons if smooth_shade is not None else ():
        poly.use_smooth = smooth_shade
    parts.append(o)
    return o


def lid_uv(col, x, z, r):
    """a point of a lid (from its middle, x right and z toward the front) in its square of the pails' picture"""
    return ((col + 0.5 + x / r * 0.49) / 4, 0.75 + (0.5 - z / r * 0.49) / 4)


def half_slab(name, cx, cz, r, y, front):
    """(item 1553) a half of a round enamelled lid, a D: the half before its middle line (`front`, toward +z) or behind it, `r` round, LID_T
    thick from `y`, its top's rim eased a little in; a hair off the middle line (the two halves never share a face); its top and foot ladders"""
    bm_ = bmesh.new()
    uvl = bm_.loops.layers.uv.new("UVMap")
    n = TUB_SEG // 2
    sz = 1.0 if front else -1.0
    off = 0.001 * sz

    def arc(rr, yy):
        return [bm_.verts.new(P(cx + rr * math.cos(k / n * math.pi), yy, cz + off + sz * rr * math.sin(k / n * math.pi))) for k in range(n + 1)]
    lo, mid, hi = arc(r, y), arc(r, y + LID_T - 0.004), arc(r - 0.004, y + LID_T)
    for ra, rb in ((lo, mid), (mid, hi)):
        for k in range(n):
            bm_.faces.new((ra[k], ra[k + 1], rb[k + 1], rb[k]))
    # (its straight edge, along the middle line: down from its top to its foot)
    bm_.faces.new((lo[0], lo[n], mid[n], mid[0]))
    bm_.faces.new((mid[0], mid[n], hi[n], hi[0]))
    for ring_, flip in ((hi, False), (lo, True)):
        for f in ladder_fill(bm_, ring_[::-1] if flip else ring_):
            pass
    for f in bm_.faces:
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = lid_uv(2, co.x - cx, -co.y - cz, r)
    # (its rim round; its top, its foot and its straight edge flat)
    for i, f in enumerate(bm_.faces):
        f.smooth = i < 2 * n
    return mesh_of_bm(name, bm_, ["enamel_pail"], smooth_shade=None)


def pail(pre, kind, cx, liner_mat, side, cz=None, r0=TUB_R0, r1=TUB_R1, h=BH, half_lid=False):
    """one of the three, its middle at (cx, BZ) or (cx, cz), of `kind` (PAIL): its body (its outside through `side`, the points up it between its foot
    and its mouth: (how far out of its straight taper, height); its rim, its inside, its floor), its bag, its lid (hinged, its own); `half_lid` its back
    half fixed on the rim (joined to the body), its front half hinged to it along the middle (its own, its origin on the hinge along its top), lifted by
    a knob near its front edge"""
    BZ_, TUB_R0_, TUB_R1_, BH_ = (BZ if cz is None else cz), r0, r1, h
    row, mat = PAIL[kind], kind + "_pail"

    def tub_r_(y):
        return TUB_R0_ + (TUB_R1_ - TUB_R0_) * y / BH_

    def v_of(y):
        return (row + (0.5 + (STRIP - 1) * y / BH_) / STRIP) * STRIP / PN
    LID_R_, LID_Y_ = TUB_R1_ + 0.004, BH_ + 0.002
    bm_ = bmesh.new()
    uvl = bm_.loops.layers.uv.new("UVMap")
    here = lambda x, y, z: P(cx + x, y, BZ_ + z)                                # noqa: E731
    out = [(tub_r_(y) + o, y, v_of(y)) for o, y in ((0.0, 0.0), *side, (0.0, BH_))]
    # (a crease where its straight side turns out into a rib or a collar)
    lean = [math.atan2(b[0] - a[0], b[1] - a[1]) for a, b in zip(out, out[1:])]
    rings = lathe(bm_, uvl, here, out, TUB_SEG, start=math.pi, hard=[i for i in range(1, len(out) - 1) if abs(lean[i] - lean[i - 1]) > 0.25 and (out[i + 1][1] - out[i][1] > 0.03 or out[i][1] - out[i - 1][1] > 0.03)])
    inside = swatch_uv(kind + "_in")
    a_ = [bm_.verts.new(here((TUB_R1_ - TUB_T) * math.sin(math.pi + 2 * math.pi * j / TUB_SEG), BH_, (TUB_R1_ - TUB_T) * math.cos(math.pi + 2 * math.pi * j / TUB_SEG))) for j in range(TUB_SEG)]
    rd = tub_r_(PLINTH) - TUB_T
    b_ = [bm_.verts.new(here(rd * math.sin(math.pi + 2 * math.pi * j / TUB_SEG), PLINTH, rd * math.cos(math.pi + 2 * math.pi * j / TUB_SEG))) for j in range(TUB_SEG)]
    dark = []
    for e in range(TUB_SEG):
        bm_.edges.get((rings[-1][e], rings[-1][(e + 1) % TUB_SEG])).smooth = False
    for lo, hi in ((rings[-1], a_), (a_, b_)):          # (the rim, and its inside)
        for j in range(TUB_SEG):
            k = (j + 1) % TUB_SEG
            dark.append(bm_.faces.new((lo[j], lo[k], hi[k], hi[j])))
    dark += ladder_fill(bm_, b_)                        # (its floor)
    dark += ladder_fill(bm_, rings[0][::-1])            # (under its foot)
    for f in dark:
        for lp in f.loops:
            lp[uvl].uv = inside
    for f in bm_.faces:
        f.smooth = f not in dark or len(f.verts) == 4 and any(v in a_ for v in f.verts)
    body = mesh_of_bm(pre + "Body", bm_, [mat], smooth_shade=None)
    bits = []
    if kind != "enamel":
        # (its two grips, out to either side of its front: a loop of rod on the galvanised one, a lug moulded on the blue one)
        for k, sx in enumerate((-1, 1)):
            y, g = (0.45, 0.0032) if kind == "steel" else (0.415, 0.0062)
            r_, far, wide = tub_r_(y), (0.0135 if kind == "steel" else 0.0085), 0.27
            pts = [(cx + sx * rr * math.sin(a), y - dy, BZ_ + rr * math.cos(a)) for rr, a, dy in
                   ((r_ - 0.004, 1.05 - wide, 0.0), (r_ + far, 1.05 - wide * 0.8, 0.006), (r_ + far, 1.05 + wide * 0.8, 0.006), (r_ - 0.004, 1.05 + wide, 0.0))]
            bits.append(rod4(pre + "Grip%d" % k, pts, g, mat, "steel" if kind == "steel" else "blue"))
    else:
        # (its bail: from a lug on either side, hung down round its back)
        y, R = 0.392, tub_r_(0.392) + 0.0062
        bits.append(rod4(pre + "Bail", [(cx + R * math.cos(t), y - 0.105 * math.sin(t), BZ_ - R * math.sin(t)) for t in [math.pi * k / 8 for k in range(9)]], 0.0021, mat, "wire"))
        for k, sx in enumerate((-1, 1)):
            bits.append(dab(box(pre + "Lug%d" % k, cx + sx * (R - 0.0035) - 0.005, cx + sx * (R - 0.0035) + 0.005, y - 0.009, y + 0.009, BZ_ - 0.009, BZ_ + 0.009, mat), "navy"))
    if bits:
        body = join_into(body, bits)
        body.name = pre + "Body"
    # (the bag: down inside the tub, over its rim and down its outside a little, a hair off it all the way)
    lb = bmesh.new()
    luv = lb.loops.layers.uv.new("UVMap")
    l0 = ring_verts(lb, cx, BZ_, tub_r_(PLINTH + 0.01) - TUB_T - 0.004, PLINTH + 0.01)
    l1 = ring_verts(lb, cx, BZ_, TUB_R1_ - TUB_T - 0.003, BH_ - 0.004)
    l2 = ring_verts(lb, cx, BZ_, TUB_R1_ - TUB_T * 0.5, BH_ + 0.0015)
    l3 = ring_verts(lb, cx, BZ_, TUB_R1_ + 0.0015, BH_ + 0.0015)
    l4 = ring_verts(lb, cx, BZ_, tub_r_(BH_ - 0.03) + 0.0025, BH_ - 0.03)
    band(lb, l1, l0, 0, luv, 1.0, 0.0)
    band(lb, l2, l1, 0, luv, 1.0, 1.0)
    band(lb, l3, l2, 0, luv, 1.0, 1.0)
    band(lb, l4, l3, 0, luv, 0.9, 1.0)
    mesh_of_bm(pre + "Liner", lb, [liner_mat])
    if half_lid:
        # (its back half fixed on the rim, part of the body; its front half on a hinge along the middle, a wooden knob near its front edge to lift
        # it by; its origin on the hinge, along the halves' tops: lifted, its edge at the hinge swings up clear of the fixed half)
        back = half_slab(pre + "LidBack", cx, BZ_, LID_R_, LID_Y_, False)
        body = join_into(body, [back])
        body.name = pre + "Body"
        lid = half_slab(pre + "Lid", cx, BZ_, LID_R_, LID_Y_, True)
        knob = dab(box(pre + "LidKnob", cx - 0.018, cx + 0.018, LID_Y_ + LID_T - 0.001, LID_Y_ + LID_T + 0.014, BZ_ + LID_R_ - 0.04, BZ_ + LID_R_ - 0.022,
                       mat, bev=0.004, seg=1), "wood")
        lid = join_into(lid, [knob])
        lid.name = pre + "Lid"
        bpy.context.scene.cursor.location = P(cx, LID_Y_ + LID_T, BZ_)
        bpy.ops.object.select_all(action="DESELECT"); lid.select_set(True); bpy.context.view_layer.objects.active = lid
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        # (where what's thrown in goes: over the front half's opening, under its mouth)
        empty(pre + "Top", cx, BH_ - 0.05, BZ_ + LID_R_ * 0.42)
        empty(pre + "Floor", cx, PLINTH + 0.012, BZ_)
        return body, lid
    # (the lid: turned down over the rim, stepped up to a flat middle; what it's lifted by across it; its origin on its hinge)
    db = bmesh.new()
    duv = db.loops.layers.uv.new("UVMap")
    lid_prof = [(LID_R_, LID_Y_), (LID_R_, LID_Y_ + 0.0105), (LID_R_ * 0.87, LID_Y_ + 0.0130), (LID_R_ * 0.81, LID_Y_ + LID_T)]
    lr = lathe(db, duv, here, [(r, y, 0.0) for r, y in lid_prof], TUB_SEG, start=math.pi)
    flat = ladder_fill(db, lr[-1]) + ladder_fill(db, lr[0][::-1])
    for f in flat:
        f.smooth = False
    for f in db.faces:
        for lp in f.loops:
            co = lp.vert.co
            lp[duv].uv = lid_uv(row, co.x - cx, -co.y - BZ_, LID_R_ * 1.02)
    for f in flat[len(flat) // 2:]:                     # (its underside, seen as it stands open: in its own shade)
        for lp in f.loops:
            lp[duv].uv = swatch_uv(kind + "_in")
    lid = mesh_of_bm(pre + "Lid", db, [mat], smooth_shade=None)
    t = LID_Y_ + LID_T
    if kind == "steel":
        grip = [rod4(pre + "LidStrap", [(cx - 0.046, t - 0.002, BZ_), (cx - 0.038, t + 0.0118, BZ_), (cx + 0.038, t + 0.0118, BZ_), (cx + 0.046, t - 0.002, BZ_)], 0.0036, mat, "steel")]
    else:
        # (the hole for a bottle or a can: a pale ring stood up round it, the dark in it a hair over the lid; behind it a ridge to lift it by)
        hb = bmesh.new()
        huv = hb.loops.layers.uv.new("UVMap")
        over = lambda x, y, z: P(cx + x, y, BZ_ + 0.040 + z)                    # noqa: E731
        hr = lathe(hb, huv, over, [(0.0520, t - 0.0005, 0.0), (0.0490, t + 0.0055, 0.0), (0.0425, t + 0.0055, 0.0), (0.0405, t + 0.0012, 0.0)], 16, start=math.pi)
        floor_ = ladder_fill(hb, hr[-1])
        for f in hb.faces:
            for lp in f.loops:
                lp[huv].uv = swatch_uv("hole" if f in floor_ else "pale")
        grip = [mesh_of_bm(pre + "Hole", hb, [mat], smooth_shade=False),
                dab(box(pre + "LidRidge", cx - 0.05, cx + 0.05, t - 0.001, t + 0.015, BZ_ - 0.070, BZ_ - 0.052, mat, bev=0.004, seg=1), "blue")]
    lid = join_into(lid, grip)
    lid.name = pre + "Lid"
    bpy.context.scene.cursor.location = P(cx, LID_Y_, BZ_ - LID_R_)
    bpy.ops.object.select_all(action="DESELECT"); lid.select_set(True); bpy.context.view_layer.objects.active = lid
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    empty(pre + "Top", cx, BH_ - 0.05, BZ_)
    empty(pre + "Floor", cx, PLINTH + 0.012, BZ_)
    return body, lid


def rib(y, out=0.0034, half=0.0085):
    """a rib rolled out of a pail's side at `y`"""
    return ((0.0, y - half), (out, y), (0.0, y + half))


pail("SinkBin", "steel", BX, "liner", (*rib(0.16), *rib(0.40)))
pail("SinkBinRec", "blue", RX, "liner_rec", ((0.0025, 0.012), (0.0, 0.05), (0.0, 0.425), (0.0042, 0.432), (0.0042, 0.455), (0.0, 0.461)))
# (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」, where he drew it: before the recycling bin, on the kitchen floor's edge by the
# tatami. A third of the family, smaller (a kitchen's food bin is a bucket, not a bin): 18 cm across and 44 tall, a rice chest's lid (米びつ)
# whose front half lifts on a hinge along its middle, so it stands open only half its width over the rim, under a server's tray held over
# the bins; its bag a pale green. Its middle out past the recycling bin's toward the floor's edge (3.5 cm inside it) and before it, 2.6 cm
# clear of the recycling bin's tag at its corner and 6 cm of its staves)
FR0, FR1, FH = 0.076, 0.086, 0.44
FX = RX - 0.085
FZ = BZ + 0.249
M["liner_food"] = pbr("SinkFoodLiner", lin("#bcd3a4"), rough=0.55)
pail("SinkFood", "enamel", FX, "liner_food", ((0.0022, 0.004), (0.0022, 0.016), (0.0, 0.0225)), cz=FZ, r0=FR0, r1=FR1, h=FH, half_lid=True)
common.rng = RNG_KEPT


def food_r(y):
    return FR0 + (FR1 - FR0) * y / FH

# (where whoever empties them stands: before the pair, facing them)
empty("SinkBinFront", (BX + RX) / 2, 0.0, BZ + BW / 2 + 0.42)

# ---- what's in them, to be seen filling them (item 208): each bin's heap, its origin at its foot's middle (the game raises it with how full
# the bin is, from its floor toward its mouth, and hides it while it's empty); the bags taken out (tied, carried off by the stock keeper) and
# the new one brought back folded, each its own, hidden in the bins till the game wants them
HEAP_HALF = tub_r(PLINTH) - TUB_T - 0.007   # (the round heap's radius, inside the bag inside the tub (item 434))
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


def heap(name, x, mat, rise, seed_, z=None, half=None):
    """a heap filling a bag's round: a grid of 4 by 4 quads drawn into a round, its middle higher, every inner point a little up or down; its
    origin at its foot. (Item 1553) round (x, z), `half` across, for another of the family"""
    BZ, HEAP_HALF = (globals()["BZ"] if z is None else z), (globals()["HEAP_HALF"] if half is None else half)
    rnd = __import__("random").Random(seed_)
    bm_ = bmesh.new()
    n = 4
    vs = {}
    for i in range(n + 1):
        for j in range(n + 1):
            a, b = i / n * 2 - 1, j / n * 2 - 1
            edge = i in (0, n) or j in (0, n)
            y = 0.0 if edge else rise * (1 - 0.5 * (a * a + b * b)) + rnd.uniform(-0.008, 0.008)
            # (the square's grid drawn into a round, the tub's (item 434): its corners on the circle)
            ra, rb = a * math.sqrt(1 - b * b / 2), b * math.sqrt(1 - a * a / 2)
            vs[i, j] = bm_.verts.new(P(x + ra * HEAP_HALF, y, BZ + rb * HEAP_HALF))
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
            lp[uvl].uv = ((co.x - (x - HEAP_HALF)) / (2 * HEAP_HALF), (co.y - (-BZ - HEAP_HALF)) / (2 * HEAP_HALF))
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
    with ladders of quads (no fan into a point); laid on its side toward `lying` (an angle round the upright, radians) if given; each ring's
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
            bm_.faces.new((r0[k], r0[k2], r1[k2], r1[k]))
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
    for poly in o.data.polygons:
        poly.use_smooth = True
    parts.append(o)
    return o


CAN = [(0.026, 0.0), (0.033, 0.008), (0.033, 0.112), (0.027, 0.122)]
BOTTLE = [(0.028, 0.0), (0.031, 0.01), (0.031, 0.1), (0.022, 0.125), (0.011, 0.145), (0.011, 0.165)]
rub_heap = heap("SinkBinHeap", BX, "heap", 0.03, 7)
rec_heap = heap("SinkBinRecHeap", RX, "recheap", 0.024, 11)
# (a few lying on the bottles and cans' heap, sunk a little into it, one across the others; each well inside the bag (measured: along its
# length and across it, at its angle, inside the bag's half less a centimetre))
items = []
# (item 434: the heap round now, 9 cm in radius: the bottle across its middle, the red can lying across it on top of it, the other cans in its
# picture)
for k, (prof, mat, dx, dz, ang, up) in enumerate(((BOTTLE, "bottle_brown", 0.0, 0.0, 0.6, 0.0), (CAN, "can_red", 0.0, 0.0, 2.2, 0.062))):
    r0 = max(r for r, _ in prof)
    length = prof[-1][1]
    ca, sa = math.cos(ang), math.sin(ang)
    far = max(math.hypot(dx + s1 * ca * length / 2 - s2 * sa * r0, dz + s1 * sa * length / 2 + s2 * ca * r0) for s1 in (-1, 1) for s2 in (-1, 1))
    assert far <= HEAP_HALF - 0.004, ("bin item out of its bag", k, far)
    # (its middle on the spot: its foot back half its length along its lying way)
    items.append(lathe("SinkBinRecItem%d" % k, RX + dx - ca * length / 2, 0.012 + r0 * 0.85 + up, BZ + dz + sa * length / 2, prof, 8, mat, lying=ang))
# (each its own mesh under the heap (hung on it once the sets are made, below), not joined into it: a heap of over a hundred triangles is
# more than a small piece is to have; they go up with it as the bin fills)
for o_, x_ in ((rub_heap, BX), (rec_heap, RX)):
    bpy.context.scene.cursor.location = P(x_, 0.0, BZ)
    bpy.ops.object.select_all(action="DESELECT"); o_.select_set(True); bpy.context.view_layer.objects.active = o_
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    o_.location = P(x_, PLINTH + 0.012, BZ)
# (item 1553) what's left of the plates in the food bin's pale green bag: rice, the fish's white flesh and its browned skin, shiso leaves,
# grated daikon, a lemon's wedge, a slice of ginger, wet and heaped
FOOD_HALF = food_r(PLINTH) - TUB_T - 0.007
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
food_heap = heap("SinkFoodHeap", FX, "foodheap", 0.026, 17, z=FZ, half=FOOD_HALF)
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
# (item 1887) each one's sticker, laid round its front over its faces, a hair off them: its name in the page's two, what goes in it under it; a band
# of its own colour across its head (the rubbish charcoal, the recycling blue with its arrows, the food green), a corner lifting, wiped and yellowed.
# One picture for the three, a third of it each (they were hinoki tags on red cords, the words burnt in)
FONT_ZH, FONT_JA, FONT_SYM = "C:/Windows/Fonts/msjhbd.ttc", "C:/Windows/Fonts/YuGothB.ttc", "C:/Windows/Fonts/seguisym.ttf"
TAG_PX = (512, 256)
TAGS = (("SinkBinLabel", "一般垃圾", "燃えるゴミ", None, (0.20, 0.205, 0.215), BX, BZ, tub_r, 0.280, 0.132, 0.066),
        ("SinkBinRecLabel", "資源回收", "びん・かん", "\u267b", (0.13, 0.36, 0.60), RX, BZ, tub_r, 0.280, 0.132, 0.066),
        ("SinkFoodLabel", "廚餘", "生ごみ", None, (0.26, 0.46, 0.24), FX, FZ, food_r, 0.235, 0.096, 0.048))
common.rng = np.random.default_rng(18870)
tag_pic = np.zeros((768, 512, 3), np.float32)
for k, (_, zh, ja, mark, hue, *_r) in enumerate(TAGS):
    w_, h_ = TAG_PX
    ty_, tx_ = np.mgrid[0:h_, 0:w_].astype(np.float32) + 0.5
    n_ = fbm(512, 6, 6, 4)[:h_]
    c = np.array((0.94, 0.93, 0.885)) * (0.93 + 0.09 * n_)[..., None]
    c = mix(c, hue, (ty_ > 196).astype(np.float32))
    shift = 42 if mark else 0
    c = mix(c, (0.12, 0.115, 0.11), text_mask(h_, w_, zh, FONT_ZH, w_ / 2 + shift, 128, 92, 360 if mark else 440))
    c = mix(c, (0.96, 0.95, 0.91), text_mask(h_, w_, ja, FONT_JA, w_ / 2, 226, 36, 420))
    c = mix(c, hue, ((np.abs(ty_ - 48) < 2.2) & (np.abs(tx_ - w_ / 2) < 210)).astype(np.float32))
    if mark:
        c = mix(c, hue, text_mask(h_, w_, mark, FONT_SYM, 66, 128, 96, 96))
    edge_ = np.minimum.reduce([tx_, w_ - tx_, ty_, h_ - ty_]) + 14 * (n_ - 0.5)
    c = mix(c, (0.60, 0.53, 0.42), smooth(13, 2, edge_) * 0.7)
    c = mix(c, (0.70, 0.64, 0.52), smooth(0.66, 0.85, fbm(512, 4, 5, 4)[:h_]) * 0.35)
    tag_pic[k * h_:(k + 1) * h_] = c
common.rng = RNG_KEPT
M["pail_tag"] = pbr("SinkPailLabel", (1, 1, 1), tex=image("sink_pail_tags", np.clip(tag_pic, 0, 1).astype(np.float32)), rough=0.6)


def sticker(k, name, x, z, r_of, y, wide, tall, lift=0.0009):
    """a sticker round a pail's front: across its faces (a corner of them at its very front) and up them"""
    step = 2 * math.pi / TUB_SEG
    chord = 2 * r_of(y) * math.sin(step / 2)
    n = math.floor(wide / 2 / chord - 1e-6)
    cols = [-wide / 2] + [j * chord for j in range(-n, n + 1)] + [wide / 2]
    bm_ = bmesh.new()
    uvl = bm_.loops.layers.uv.new("UVMap")

    def at(s_, yy):
        j = math.floor(s_ / chord + 1e-6)
        f = s_ / chord - j
        r = r_of(yy) + lift / math.cos(step / 2)
        a, b = [(r * math.sin(q * step), r * math.cos(q * step)) for q in (j, j + 1)]
        return P(x + a[0] + (b[0] - a[0]) * f, yy, z + a[1] + (b[1] - a[1]) * f)
    lo, hi = ([bm_.verts.new(at(s_, yy)) for s_ in cols] for yy in (y - tall / 2, y + tall / 2))
    for i in range(len(cols) - 1):
        f = bm_.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]))
        for lp, (c, t) in zip(f.loops, ((i, 0), (i + 1, 0), (i + 1, 1), (i, 1))):
            lp[uvl].uv = (0.002 + 0.996 * (cols[c] / wide + 0.5), (k + 0.004 + 0.992 * t) / 3)
    return mesh_of_bm(name, bm_, ["pail_tag"])


for k, (nm, _z, _j, _m, _h, x_, z_, r_of, y_, wide_, tall_) in enumerate(TAGS):
    sticker(k, nm, x_, z_, r_of, y_, wide_, tall_)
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
        o_.rotation_euler.x += 1.75
    for nm, k in (("SinkBinHeap", 0.6), ("SinkBinRecHeap", 0.45)):
        o_ = bpy.data.objects[nm]
        o_.location.z += k * (BH - 0.05 - PLINTH - 0.012)
if PREVIEW:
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
