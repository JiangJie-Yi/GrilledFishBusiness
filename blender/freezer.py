"""The kitchen's ingredient freezer (食材冷凍櫃): a wide chest freezer, front +z, its length along x, standing on the floor at y=0.

- freezer.glb, nodes (kept plain: only what says "freezer", nothing fussy):
  - "FreezerBody": the cabinet in pale blue-white enamel with soft rounded corners on a dark plinth, the compressor housing at the right
    end (its top the enamel, no plate; a louvred grille, the temperature display reading -20 and a red power lamp), a chrome rim round the opening; the cavity inside lined pale.
  - "FreezerLid": the lid, its origin on the hinge along the back edge, made shut (the game swings it up): a thick slab, a chrome handle,
    the grey gasket round its underside, two hinges.
  - "FreezerGoods": what holds what's in it, as a fish shop's freezer does: white styrofoam boxes, open, and a wire basket at the front; the
    stock packed in below in shut ones, so it looks half full.
  - "FzAt_<food>_<n>" (items 1824 and 1831; painted fish of the freezer's own before, that came out plain white, and small): where each piece
    lies, for the game to put the grill's own raw food there (models/grilledFish.glb's node of that name, its size in the room the size it is
    on the fire; Decor's IngredientFridge) and the crushed ice under it (stoveFood.glb's IceBed, IceSlim: blender/stovefood.py). Each kind has
    a row of its own, its pieces let fall one after another (blender/fall.py) and lying on the ice and on their own kind alone, so any kind
    can be out of stock and nothing hangs in the air. Made from grilledFish.glb as it is in public/models: run again when those foods change.

Run:
    blender -b --factory-startup --python blender/freezer.py -- <project path>
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
import stovefood as SF  # noqa: E402
from fall import Fall  # noqa: E402

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else HERE
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(8)


def P(x, y, z):
    """three's frame (x along, y up, z to the front) to Blender's"""
    return (x, -z, y)


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def act():
    return bpy.context.view_layer.objects.active


def box(name, size, at, mat, bev=0.0, seg=3, parts=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(*at))
    o = act()
    o.scale = (size[0], size[2], size[1])
    # (the size baked in, the place kept: so a turn given afterwards turns it about its own middle)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev:
        m = o.modifiers.new("b", "BEVEL"); m.width = bev; m.segments = seg
        bpy.ops.object.modifier_apply(modifier="b")
    o.name = name
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = bev > 0
    parts.append(o)
    return o


def cyl(name, r, depth, at, rot, mat, parts, v=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=depth, location=P(*at), rotation=rot)
    o = act()
    o.name = name
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = True
    parts.append(o)
    return o


def mx(c1, c2, m):
    """c1 to c2 by m (an (h, w, 1) mask)"""
    return c1 * (1 - m) + c2 * m


W, D, H, HOUSE, PLINTH, WALL, LID = 1.5, 0.74, 0.86, 0.34, 0.1, 0.05, 0.09
LW = W - HOUSE
CX = -HOUSE / 2          # (the cavity's middle along x)
M = {
    "enamel": pbr("FzEnamel", lin("#dce9f1"), rough=0.3, coat=0.6),
    "lid": pbr("FzLid", lin("#eaf3f9"), rough=0.28, coat=0.6),
    "liner": pbr("FzLiner", lin("#eef6fb"), rough=0.5),
    "frost": pbr("FzFrost", lin("#f8fcff"), rough=0.9),
    "plinth": pbr("FzPlinth", lin("#46576a"), rough=0.6),
    "steel": pbr("FzSteel", lin("#cdd5db"), rough=0.2, metal=0.9),
    "dark": pbr("FzDark", lin("#2a3138"), rough=0.6),
    "gasket": pbr("FzGasket", lin("#5a646e"), rough=0.7),
    "lcd": pbr("FzLcd", lin("#1c2a24"), rough=0.3, emit=lin("#5affb0"), emit_strength=0.8),
    "lamp": pbr("FzLamp", lin("#ff4a3a"), rough=0.3, emit=lin("#ff4a3a"), emit_strength=2.0),
    "plate": pbr("FzPlate", lin("#c8a24a"), rough=0.3, metal=0.8),
    "wire": pbr("FzWire", lin("#d8dee4"), rough=0.25, metal=0.8),
    "styro": pbr("FzStyro", lin("#f6f6f2"), rough=0.9),
    "label": pbr("FzLabel", lin("#f2e6c8"), rough=0.7),
    "labelInk": pbr("FzLabelInk", lin("#c8302a"), rough=0.7),
}

# ---------------------------------------------------------------- the body
body = []
box("FzPlinth", (W - 0.04, PLINTH, D - 0.04), (0, PLINTH / 2, 0), M["plinth"], 0.01, 2, body)
CH = H - LID - PLINTH
# (the walls round the cavity, softly rounded at the outer corners; the housing a solid block at the right)
box("FzFront", (LW, CH, WALL), (CX, PLINTH + CH / 2, D / 2 - WALL / 2), M["enamel"], 0.012, 3, body)
box("FzBack", (LW, CH, WALL), (CX, PLINTH + CH / 2, -D / 2 + WALL / 2), M["enamel"], 0.012, 3, body)
box("FzLeft", (WALL, CH, D), (-W / 2 + WALL / 2, PLINTH + CH / 2, 0), M["enamel"], 0.012, 3, body)
box("FzHouse", (HOUSE, H - PLINTH, D), (W / 2 - HOUSE / 2, (H + PLINTH) / 2, 0), M["enamel"], 0.014, 3, body)
box("FzFloor", (LW - 2 * WALL + 0.02, 0.05, D - 2 * WALL + 0.02), (CX, PLINTH + 0.025, 0), M["liner"], 0, 1, body)
for z in (1, -1):
    box("FzLinerFB", (LW - 2 * WALL, CH - 0.06, 0.004), (CX, PLINTH + 0.05 + (CH - 0.06) / 2, z * (D / 2 - WALL - 0.002)), M["liner"], 0, 1, body)
box("FzSep", (0.004, CH - 0.06, D - 2 * WALL), (W / 2 - HOUSE - 0.002, PLINTH + 0.05 + (CH - 0.06) / 2, 0), M["liner"], 0, 1, body)
# (the chrome rim round the opening)
# (one flat frame, mitred at its corners, set in a little from the body's rounded outer edges so no end of it sticks out)
RI = 0.008                  # (how far in from the body's outer faces)
RW = 0.022                  # (its width)
x0_, x1_, z0_, z1_ = -W / 2 + RI, W / 2 - HOUSE - 0.002, -D / 2 + RI, D / 2 - RI
outer = [(x0_, z0_), (x1_, z0_), (x1_, z1_), (x0_, z1_)]
inner = [(x0_ + RW, z0_ + RW), (x1_ - RW, z0_ + RW), (x1_ - RW, z1_ - RW), (x0_ + RW, z1_ - RW)]
bm = bmesh.new()
ry0, ry1 = H - LID - 0.012, H - LID
vo = [[bm.verts.new(P(x, y, z)) for (x, z) in outer] for y in (ry0, ry1)]
vi = [[bm.verts.new(P(x, y, z)) for (x, z) in inner] for y in (ry0, ry1)]
for i in range(4):
    j = (i + 1) % 4
    bm.faces.new((vo[1][i], vo[1][j], vi[1][j], vi[1][i]))
    bm.faces.new((vo[0][j], vo[0][i], vi[0][i], vi[0][j]))
    bm.faces.new((vo[0][i], vo[0][j], vo[1][j], vo[1][i]))
    bm.faces.new((vi[0][j], vi[0][i], vi[1][i], vi[1][j]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new("FzRim"); bm.to_mesh(me); bm.free()
o = bpy.data.objects.new("FzRim", me); bpy.context.collection.objects.link(o)
o.data.materials.append(M["steel"])
bpy.context.view_layer.objects.active = o
m_ = o.modifiers.new("b", "BEVEL"); m_.width = 0.002; m_.segments = 2
bpy.ops.object.modifier_apply(modifier="b")
body.append(o)
# (the housing: a louvred grille low on its face, the red lamp above; its top the cabinet's own enamel (it was capped in a steel plate, which
# the owner didn't want))
HX = W / 2 - HOUSE / 2
for k in range(5):
    box("FzLouvre", (0.2, 0.012, 0.006), (HX, 0.22 + k * 0.036, D / 2 + 0.003), M["gasket"], 0.002, 1, body)
# (the temperature display, reading -20, in its dark frame)
box("FzDisplay", (0.11, 0.045, 0.006), (HX - 0.03, 0.62, D / 2 + 0.004), M["lcd"], 0.003, 1, body)
box("FzDisplayFrame", (0.125, 0.06, 0.004), (HX - 0.03, 0.62, D / 2 + 0.001), M["gasket"], 0.003, 1, body)
# (the power lamp's chrome bezel; its glass bulb is the game's own, so it can glow: Decor's IngredientFridge)
cyl("FzLampBezel", 0.016, 0.008, (HX + 0.07, 0.62, D / 2 + 0.004), (math.pi / 2, 0, 0), M["steel"], body, 20)

# ---------------------------------------------------------------- the lid, hinged on its back edge
lid = []
HY, HZ = H - LID, -D / 2
box("FzLidSlab", (LW, LID, D), (CX, HY + LID / 2, 0), M["lid"], 0.02, 4, lid)
box("FzLidLiner", (LW - 0.06, 0.006, D - 0.06), (CX, HY + 0.003, 0), M["liner"], 0, 1, lid)
for sz in (-1, 1):
    box("FzGasket", (LW - 0.06, 0.008, 0.016), (CX, HY + 0.0045, sz * (D / 2 - 0.045)), M["gasket"], 0.003, 1, lid)
for sx in (-1, 1):
    box("FzGasket", (0.016, 0.008, D - 0.06), (CX + sx * (LW / 2 - 0.045), HY + 0.0045, 0), M["gasket"], 0.003, 1, lid)
cyl("FzHandle", 0.011, 0.5, (CX, HY + LID * 0.62, D / 2 + 0.02), (0, math.pi / 2, 0), M["steel"], lid, 12)
for x in (-0.22, 0.22):
    box("FzHandleFoot", (0.02, 0.03, 0.03), (CX + x, HY + LID * 0.62, D / 2 + 0.006), M["steel"], 0.004, 2, lid)
for x in (-LW / 2 + 0.16, LW / 2 - 0.16):
    box("FzHinge", (0.1, 0.05, 0.014), (CX + x, HY + LID / 2, -D / 2 - 0.004), M["steel"], 0.003, 2, lid)

# ---------------------------------------------------------------- what's in it
goods = []
FL0 = PLINTH + 0.05         # (the cavity's floor)
FL = FL0 + 0.34              # (where today's things lie: on the stock packed below them, the freezer half full)
# (the stock packed in below: a layer of white fish boxes side by side, each with its red-lettered label, filling the floor)
for i in range(4):
    for j in range(2):
        bx = CX - LW / 2 + WALL + 0.14 + i * (LW - 2 * WALL - 0.1) / 4
        bz = -D / 2 + WALL + 0.16 + j * 0.3
        box(f"FzStock{i}{j}", ((LW - 2 * WALL - 0.12) / 4 - 0.01, 0.33, 0.29), (bx + 0.03, FL0 + 0.165, bz), M["styro"], 0.01, 2, goods)
        box(f"FzStockLabel{i}{j}", (0.12, 0.003, 0.07), (bx + 0.03, FL0 + 0.332, bz), M["label"], 0, 1, goods)
        box(f"FzStockInk{i}{j}", (0.08, 0.004, 0.018), (bx + 0.03, FL0 + 0.333, bz - 0.01), M["labelInk"], 0, 1, goods)


def open_box(name, x0, x1, z0, z1, y0, y1, wall=0.02, r=0.022, seg=3):
    """an open styrofoam box: thick walls, its corners round, its rim eased; no floor to it (it stands on the boxes below, ice over that)"""
    cx, cz, hx, hz, e = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0.005

    def ring(inset, y):
        rr, out = max(r - inset, 0.004), []
        for k, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for j in range(seg):
                a = math.pi / 2 * (k + j / (seg - 1))
                out.append((cx + sx * (hx - inset - rr) + rr * math.cos(a), y, cz + sz * (hz - inset - rr) + rr * math.sin(a)))
        return out
    bm = bmesh.new()
    rings = [[bm.verts.new(P(*p)) for p in ring(i, y)] for i, y in ((0, y0), (0, y1 - e), (e, y1), (wall - e, y1), (wall, y1 - e), (wall + 0.006, y0 + 0.03))]
    for a, b in zip(rings, rings[1:]):
        for j in range(len(a)):
            k = (j + 1) % len(a)
            bm.faces.new((a[j], b[j], b[k], a[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(M["styro"])
    for p in me.polygons:
        p.use_smooth = True
    goods.append(o)
    return o


def rod(a, b, r=0.003):
    """a wire from `a` to `b`"""
    pa, pb = Vector(P(*a)), Vector(P(*b))
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=r, depth=(pb - pa).length, location=(pa + pb) / 2, end_fill_type="NOTHING")
    o = act()
    o.name = "FzWire"
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = (pb - pa).to_track_quat("Z", "Y")
    o.data.materials.append(M["wire"])
    for p in o.data.polygons:
        p.use_smooth = True
    goods.append(o)


# (two boxes at the back, a slim one and the basket before them: x0, x1, z0, z1, and how high their rims stand)
IN0, IN1 = CX - LW / 2 + WALL + 0.006, W / 2 - HOUSE - 0.008
MID, ROW = (IN0 + IN1) / 2, 0.096
TOP = H - LID - 0.006                  # (nothing higher than this, or the lid won't shut)
BOXES = {"A": (IN0, MID - 0.004, -D / 2 + WALL + 0.006, ROW, FL + 0.135), "B": (MID + 0.004, IN1, -D / 2 + WALL + 0.006, ROW, FL + 0.135),
         "C": (MID + 0.004, IN1, ROW + 0.008, D / 2 - WALL - 0.006, FL + 0.1)}
ICE_UP = 0.026                         # (how deep the ice is in them)
held = {k: open_box("FzBox" + k, a, b, c, d, FL - 0.004, top) for k, (a, b, c, d, top) in BOXES.items()}
# (the basket hung inside the front rim)
BX0, BX1, BZ0, BZ1, BY, BH = IN0 + 0.012, MID - 0.014, ROW + 0.012, D / 2 - WALL - 0.008, FL + 0.02, 0.22
for y in (BY, BY + BH):
    for a, b in (((BX0, BZ0), (BX1, BZ0)), ((BX1, BZ0), (BX1, BZ1)), ((BX1, BZ1), (BX0, BZ1)), ((BX0, BZ1), (BX0, BZ0))):
        rod((a[0], y, a[1]), (b[0], y, b[1]))
for x, z in ((BX0, BZ0), (BX1, BZ0), (BX0, BZ1), (BX1, BZ1)):
    rod((x, BY, z), (x, BY + BH, z))
for k in range(1, 10):
    x = BX0 + (BX1 - BX0) * k / 10
    rod((x, BY, BZ0), (x, BY, BZ1), 0.0024)
    rod((x, BY, BZ0), (x, BY + BH, BZ0), 0.0024)
for k in range(1, 4):
    z = BZ0 + (BZ1 - BZ0) * k / 4
    rod((BX0, BY, z), (BX1, BY, z), 0.0024)

# ---------------------------------------------------------------- where the grill's own food lies in them (FzAt_<food>_<n>)
KINDS = {"ExtraFish", "Mackerel", "Salmon", "Buri", "Gindara", "Saury"}
FOOD = {}                              # (each food's body as the model has it, without its rod)
was = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, "public", "models", "grilledFish.glb"))
for o in set(bpy.data.objects) - was:
    if o.type == "MESH" and o.name in KINDS:
        iron = {i for i, m in enumerate(o.data.materials) if m and m.name.startswith("BambooSkewer")}
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in iron], context="FACES")
        me = bpy.data.meshes.new("Raw" + o.name)
        bm.to_mesh(me)
        bm.free()
        me.materials.clear()
        FOOD[o.name] = me
for o in set(bpy.data.objects) - was:
    bpy.data.objects.remove(o, do_unlink=True)
SCALE = 1 / 1.6                        # (Decor draws the freezer 1.6 times its own size, the food life size)
# (as it lies on a plate: its length along x, its head to the left, its upper side up, its foot toward the front)
FLAT = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0))).to_quaternion()


def ice_in(k):
    """the ice in box `k`: where the game puts it, and a copy to let the fish fall on"""
    a, b, c, d, _ = BOXES[k]
    name = "IceSlim" if k == "C" else "IceBed"
    f = SF.ice_bed(name)
    f.mesh()
    me = f.me.copy()
    me.transform(Matrix.Rotation(math.pi / 2, 4, "X"))
    m = Matrix.Translation(P((a + b) / 2, FL + ICE_UP, (c + d) / 2)) @ Matrix.Rotation(math.pi if k == "B" else 0, 4, "Z")
    w, l = SF.ICE[name]
    # (from inside one wall to inside the other: neither a gap round it nor out through them)
    assert b - a - 0.05 <= w <= b - a - 0.02 and d - c - 0.05 <= l <= d - c - 0.02, (name, b - a, d - c)
    mark(f"FzAt_{name}_{len([x for x in marks if x.name.startswith('FzAt_' + name)])}", m)
    o = bpy.data.objects.new("Ice" + k, me)
    bpy.context.collection.objects.link(o)
    o.matrix_world = m
    return o


marks = []


def mark(name, m):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    o.matrix_world = m
    marks.append(o)


def fence(x0, x1, y0, y1, z0, z1):
    """a board only the falling food finds"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = act()
    o.scale = (x1 - x0, z1 - z0, y1 - y0)
    return o


def row(food, on, x0, x1, z0, z1, xs, seed_):
    """a row of `food` in x0..x1, z0..z1, let fall on `on` one after another, each about its own place of `xs` (from the row's middle)"""
    rnd, me = random.Random(seed_), FOOD[food]
    # (what room the row has over the food's own width, for it to lie about in, its middle in the row's; a long fish's ends go out with its turn)
    size = SCALE * rnd.uniform(0.95, 0.99)
    (x_, long_), (z_, wide) = (((max(s) + min(s)) / 2 * size, (max(s) - min(s)) * size) for s in ([v.co[a] for v in me.vertices] for a in (0, 2)))
    free = max(z1 - z0 - wide, 0.002)
    walls = [fence(x0 - 0.02, x0, FL, TOP + 0.3, z0 - 0.02, z1 + 0.02), fence(x1, x1 + 0.02, FL, TOP + 0.3, z0 - 0.02, z1 + 0.02),
             fence(x0 - 0.02, x1 + 0.02, FL, TOP + 0.3, z0 - 0.02, z0), fence(x0 - 0.02, x1 + 0.02, FL, TOP + 0.3, z1, z1 + 0.02)]
    bpy.context.view_layer.update()
    fall = Fall([*on, *walls])

    def lies(m, k):
        pts = [m @ v.co for v in me.vertices]
        if max(p.z for p in pts) > TOP:
            return None
        return abs(m.translation.x + x_ - (x0 + x1) / 2 - xs[k]) + max(p.z for p in pts) + 0.3 * (1 - (m.to_quaternion() @ Vector((0, 1, 0))).z)
    for k, off in enumerate(xs):
        tries = [((x0 + x1) / 2 + off - x_ + rnd.uniform(-0.012, 0.012), z_ - (z0 + z1) / 2 + rnd.uniform(-0.35, 0.35) * free,
                  Quaternion((0, 0, 1), rnd.uniform(-0.6, 0.6) * free / long_) @ FLAT) for _ in range(40)]
        m = fall.put(me, size, tries, lambda m, k=k: lies(m, k), 8)
        if m is None:
            raise RuntimeError(f"FREEZER: no room for {food} {k}")
        mark(f"FzAt_{food}_{k}", m)
        print("FREEZER_LIES", food, k, "top", round(max((m @ v.co).z for v in me.vertices), 3), "of", round(TOP, 3), "x", round(m.translation.x, 3))
    fall.done()
    for o in walls:
        bpy.data.objects.remove(o, do_unlink=True)


# (a whole fish on another, a little along it; two fillets end to end and two on those, over their join)
WHOLE, CUT = (-0.012, 0.012), (-0.122, 0.122, -0.1, 0.118)
ice = {k: ice_in(k) for k in BOXES}
a, b, c, d, _ = BOXES["A"]
half_ = (c + d) / 2 - 0.004               # (the mackerel's the wider)
row("ExtraFish", [held["A"], ice["A"]], a + 0.022, b - 0.022, c + 0.022, half_, WHOLE, 11)
row("Mackerel", [held["A"], ice["A"]], a + 0.022, b - 0.022, half_, d - 0.022, WHOLE, 12)
a, b, c, d, _ = BOXES["B"]
row("Salmon", [held["B"], ice["B"]], a + 0.022, b - 0.022, c + 0.022, (c + d) / 2, CUT, 13)
row("Buri", [held["B"], ice["B"]], a + 0.022, b - 0.022, (c + d) / 2, d - 0.022, CUT, 14)
a, b, c, d, _ = BOXES["C"]
row("Gindara", [held["C"], ice["C"]], a + 0.022, b - 0.022, c + 0.022, d - 0.022, CUT, 15)
row("Saury", [o for o in goods if o.name.startswith("FzWire")], BX0 + 0.004, BX1 - 0.004, BZ0 + 0.004, BZ1 - 0.004, (0, 0, 0), 16)
for o in ice.values():
    bpy.data.objects.remove(o, do_unlink=True)
bpy.data.orphans_purge(do_recursive=True)   # (the food was here to be laid out only: it's no part of this model)

# ---------------------------------------------------------------- joined into its three nodes and exported
# ---------------------------------------------------------------- joined into its three nodes and exported
def join(objs, name, origin=None):
    for o in objs:
        for m in list(o.modifiers):
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    o = act()
    o.name = name
    o.data.name = name
    if origin:
        bpy.context.scene.cursor.location = origin
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        bpy.context.scene.cursor.location = (0, 0, 0)
    return o


b = join(body, "FreezerBody")
l = join(lid, "FreezerLid", P(CX, HY, HZ))
g = join(goods, "FreezerGoods")
root = bpy.data.objects.new("Freezer", None)
bpy.context.collection.objects.link(root)
for o in (b, l, g, *marks):
    o.parent = root
export_dish(root, [root, b, l, g, *marks], os.path.join(PROJECT, "public", "models", "freezer.glb"), os.path.join(PROJECT, "blender", "freezer.blend"), None)
print("FREEZER_DONE", sum(len(o.data.polygons) for o in (b, l, g)))
