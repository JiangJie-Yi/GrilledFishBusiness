"""The TV's remote on the till (item 1920, the owner's 「一樓的電視要有聲音，然後有TV遙控器在收銀台上。」): a slim black remote lying on its back, a click on
it switching the TV over the way in on or off (shops/grill/till/TvRemote). Its body with its top edge cut all round and its underside, never seen,
left out; a red power button, the volume's and the channel's rockers, nine number keys. What's printed on it (the numbers, the signs, TV, VOL, CH)
is one picture (common.DecalAtlas), four quads; no letters of mesh.

Run:
    blender -b --factory-startup --python blender/tvremote.py -- <project path>
Writes public/models/tvRemote.glb and blender/tvremote.blend.

Frame: the till's own (+y up, the cashier's side +z); Blender gets (x, -z, y). The middle of its back at the origin, its power button toward -z.
Node the game looks for: TvRemote (the root)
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

# across, long, high (a slim remote's 17 cm at the size the shop's people are, 1.3); its top edge's cut; its corners'
W, L, H, CUT, CORNER = 0.056, 0.2, 0.016, 0.004, 0.012
KEY_UP, PAD_UP = 0.003, 0.0012      # (how far the keys, and the number keys, stand over its top)
DARK = pbr("RemoteDark", (0.024, 0.027, 0.036), rough=0.6)
PALE = pbr("RemotePale", (0.69, 0.71, 0.75), rough=0.6)
RED = pbr("RemoteRed", (0.69, 0.041, 0.028), rough=0.6)
PRINT = DecalAtlas("RemotePrint", ppm=5000, size=(256, 512))


def mesh(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x, -z, y) for x, y, z in verts], [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(mat)
    return o


def outline(d):
    w, l, c = W / 2 - d, L / 2 - d, CORNER - d
    return [(-w + c, l), (w - c, l), (w, l - c), (w, -l + c), (w - c, -l), (-w + c, -l), (-w, -l + c), (-w, l - c)]


rings = [[(x, y, z) for x, z in outline(d)] for y, d in ((0.0, 0.0), (H - CUT, 0.0), (H, CUT))]
body = mesh("RemoteBody", sum(rings, []), [(r * 8 + i, r * 8 + (i + 1) % 8, r * 8 + 8 + (i + 1) % 8, r * 8 + 8 + i) for r in (0, 1) for i in range(8)]
            + [tuple(range(16, 24))], DARK)


def keys(name, up, spots, mat, sides=True):
    """keys (x, z, across, long) standing `up` over its top, let 1 mm into it, without their undersides; flat ones only their tops"""
    vs, fs = [], []
    for x, z, w, l in spots:
        b = len(vs)
        sq = [(x - w / 2, z + l / 2), (x + w / 2, z + l / 2), (x + w / 2, z - l / 2), (x - w / 2, z - l / 2)]
        vs += [(px, H + up, pz) for px, pz in sq]
        fs.append((b, b + 1, b + 2, b + 3))
        if sides:
            vs += [(px, H - 0.001, pz) for px, pz in sq]
            fs += [(b + 4 + i, b + 4 + (i + 1) % 4, b + (i + 1) % 4, b + i) for i in range(4)]
    return mesh(name, vs, fs, mat)


KX = 0.0135
power = keys("RemotePower", KEY_UP, [(KX, -0.078, 0.013, 0.011)], RED)
rockers = keys("RemoteRockers", KEY_UP, [(-KX, -0.04, 0.012, 0.034), (KX, -0.04, 0.012, 0.034)], PALE)
PADS = [(((i % 3) - 1) * 0.0145, 0.004 + (i // 3) * 0.02) for i in range(9)]
digits = keys("RemoteDigits", PAD_UP, [(x, z, 0.0115, 0.0125) for x, z in PADS], PALE, sides=False)

# ---- what's printed on it, each lot on its own height one quad
LIGHT, INK = "#f2f3f5", "#1c1e24"


def word(body_, h, x, z, up, colour, lang="en"):
    return lang_word("w", body_, lang, h, 0.03, colour, (x, -z, H + up))


def power_sign(x, z, r=0.0031, t=0.0009):
    """a ring open at its top, a bar down into the gap"""
    a = [math.radians(90 + 38 + (360 - 76) * i / 18) for i in range(19)]
    vs = [(q * math.cos(k), q * math.sin(k), 0.0) for k in a for q in (r - t / 2, r + t / 2)]
    fs = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(18)]
    b = len(vs)
    vs += [(-t / 2, 0.0004, 0.0), (t / 2, 0.0004, 0.0), (t / 2, r + t / 2, 0.0), (-t / 2, r + t / 2, 0.0)]
    fs.append((b, b + 1, b + 2, b + 3))
    me = bpy.data.meshes.new("w")
    me.from_pydata(vs, [], fs)
    me.materials.append(ink_mat(LIGHT))
    o = bpy.data.objects.new("w", me)
    bpy.context.collection.objects.link(o)
    o.location = (x, -z, H + KEY_UP)
    return o


prints = [
    PRINT.add(join([word("TV", 0.0066, -KX, -0.078, 0, LIGHT), word("VOL", 0.0038, -KX, -0.0165, 0, LIGHT), word("CH", 0.0038, KX, -0.0165, 0, LIGHT)], "RemotePrintBody")),
    PRINT.add(power_sign(KX, -0.078)),
    PRINT.add(join([word("+", 0.0055, -KX, -0.0505, KEY_UP, INK), word("–", 0.0011, -KX, -0.0295, KEY_UP, INK),
                    word("▲", 0.0045, KX, -0.0505, KEY_UP, INK, "ja"), word("▼", 0.0045, KX, -0.0295, KEY_UP, INK, "ja")], "RemotePrintRockers")),
    PRINT.add(join([word(str(i + 1), 0.0082, x, z, PAD_UP, INK) for i, (x, z) in enumerate(PADS)], "RemotePrintDigits")),
]
PRINT.finish()

root = bpy.data.objects.new("TvRemote", None)
bpy.context.collection.objects.link(root)
parts = [body, power, rockers, digits] + prints
bpy.context.view_layer.update()
for o in parts:
    o.parent = root
    for p in o.data.polygons:
        p.use_smooth = False
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "tvRemote.glb"), os.path.join(PROJECT, "blender", "tvremote.blend"))
print("FACES", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons))
