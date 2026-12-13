"""The kitchen's order printer and its ticket rail (item 1539, the owner's 「接單的時候也得有鈴聲、互動」): orderPrinter.glb, on the cook
table before the second cook's board, between the bamboo basket and the fan: every order that comes into the kitchen rings it and prints a
ticket out of its top, which goes up onto the rail over it, where the kitchen reads it till the last of it has gone out.

- "OrderBase": a low board of dark stained wood the two stand on.
- "OrderPrinter": a small kitchen printer in charcoal on the board's right (its +x): its paper's cover over the back of its top, the slot
  across the top before it that the ticket comes up out of, a steel tear bar before the slot; on its front a feed key and a green lamp.
- "OrderRail": the ticket rail across the board's back on two steel posts, a channel open below: its back plate, the lip before it and the
  two end caps; a ticket's top is tucked up between the two (the game draws the tickets: shops/grill/kitchen/orderRail.tsx).

The game's frame: y up, the front (to the cooks) +z, the board's foot at y = 0, its middle at x = z = 0; 0.60 wide, 0.39 deep, 0.60 tall
(drawn at the kitchen's size: the cook table's things are twice their real size, as the cutting board is). Its numbers below are as first
made, all K times over (first made 0.40 wide: beside the board's things the printer was a seasoning pot's size, a toy).
Where the game puts the ticket (keep in step with orderRail.tsx, which draws them in this first size, K times over): the slot's middle at
(PX, 0.1415, 0.055); the rail's gap at z = -0.099, its top at y = 0.39.

Run:
    blender -b --factory-startup --python blender/orderprinter.py -- <project path>
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)


K = 1.5


def P(x, y, z):
    return (x * K, -z * K, y * K)


def S(w, h, d):
    return (w * K, d * K, h * K)


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mat(name, hexs, rough=0.5, metal=0.0):
    return pbr(name, lin(hexs), rough=rough, metal=metal)


M = {"wood": mat("OrderBaseWood", "#5a3a24", 0.6), "body": mat("OrderPrinterBody", "#2d3035", 0.45),
     "cover": mat("OrderPrinterCover", "#3d4248", 0.4), "slot": mat("OrderPrinterSlot", "#0b0c0e", 0.6),
     "steel": mat("OrderRailSteel", "#b8bec6", 0.3, 0.85), "key": mat("OrderPrinterKey", "#8c929a", 0.45),
     "lamp": mat("OrderPrinterLamp", "#46e07a", 0.3)}


def apply_mods(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def smooth_angle(o, deg=35):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))


def box(name, size, at, mat_, bev=0.0, segs=2):
    """a box (`size` Blender's x, y, z), its edges rounded in `segs` steps when `bev`, the flat faces flat (docs/MODELING.md)"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    o = active()
    o.scale = size
    apply_scale(o)
    finish(o, name, mat_, smooth_shade=False)
    if bev:
        bevel(o, bev * K, segs, angle=False)
        apply_mods(o)
        # (a one-step chamfer kept hard (45 degrees off its faces): smoothed, its flat faces domed (scripts/bentflat-audit.mjs))
        smooth_angle(o, 50 if segs > 1 else 30)
    return o


def post(name, x, z, y0, y1, r, mat_):
    """a steel post standing from y0 to y1, 10-sided (its ends' caps laddered by export_dish)"""
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=r * K, depth=(y1 - y0) * K, location=P(x, (y0 + y1) / 2, z))
    o = finish(active(), name, mat_)
    smooth_angle(o, 40)
    return flat_ends(o)


parts = []
# (the board: dark stained wood, its edges eased)
base = box("OrderBase", S(0.40, 0.02, 0.26), P(0, 0.01, 0), M["wood"], bev=0.005)
parts.append(base)
# (the printer, on the board's right: 0.16 wide, its back 2 cm before the rail's posts, its front 1 cm in from the board's)
PX, PW, PD, PH = 0.10, 0.16, 0.20, 0.12
PZ = 0.02
body = box("OrderPrinterBody", S(PW, PH, PD), P(PX, 0.02 + PH / 2, PZ), M["body"], bev=0.012)
# (the paper's cover over the back of its top, a shade lighter, a millimetre down into the body: none of its faces in the body's top)
cover = box("OrderPrinterCover", S(PW - 0.016, 0.009, 0.12), P(PX, 0.14 + 0.0035, PZ - 0.035), M["cover"], bev=0.003, segs=1)
# (the slot across the top before the cover, 1.5 mm proud of the top, and the steel tear bar before it, 2 mm proud)
slot = box("OrderPrinterSlot", S(0.12, 0.003, 0.006), P(PX, 0.14 + 0.0015, 0.055), M["slot"])
tear = box("OrderPrinterTear", S(0.124, 0.004, 0.004), P(PX, 0.14 + 0.002, 0.0625), M["steel"])
# (on its front: the feed key and the green lamp, each a little proud of the face, 2 mm)
key = box("OrderPrinterKey", S(0.026, 0.013, 0.004), P(PX - 0.035, 0.105, PZ + PD / 2 + 0.001), M["key"], bev=0.0015, segs=1)
bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.0042 * K, depth=0.004 * K, location=P(PX + 0.045, 0.108, PZ + PD / 2 + 0.001), rotation=(math.pi / 2, 0, 0))
lamp = flat_ends(finish(active(), "OrderPrinterLamp", M["lamp"]))
printer = join([body, cover, slot, tear, key, lamp], "OrderPrinter")
parts.append(printer)
# (the rail: two steel posts at the board's back corners, standing from the board up into the rail's back plate; the channel across their tops,
# open below, a ticket's top between its back plate and its lip)
RZ = -0.105
p0 = post("OrderRailPostL", -0.185, RZ - 0.0095, 0.018, 0.40, 0.007, M["steel"])
p1 = post("OrderRailPostR", 0.185, RZ - 0.0095, 0.018, 0.40, 0.007, M["steel"])
back = box("OrderRailBack", S(0.40, 0.035, 0.006), P(0, 0.3855, RZ), M["steel"], bev=0.0012, segs=1)
lip = box("OrderRailLip", S(0.40, 0.020, 0.005), P(0, 0.385, -0.0935), M["steel"], bev=0.0012, segs=1)
capL = box("OrderRailCapL", S(0.0085, 0.036, 0.0175), P(-0.19725, 0.3855, -0.0995), M["steel"])
capR = box("OrderRailCapR", S(0.0085, 0.036, 0.0175), P(0.19725, 0.3855, -0.0995), M["steel"])
rail = join([back, lip, capL, capR, p0, p1], "OrderRail")
parts.append(rail)
root = bpy.data.objects.new("OrderPrinterStand", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "orderPrinter.glb"), os.path.join(PROJECT, "blender", "orderprinter.blend"), None)
print("ORDER_PRINTER_DONE", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts})
