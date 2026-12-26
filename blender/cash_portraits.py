# The pictures the banknotes' engravings are cut from (item 1978, the owner's 「圖9、10，收銀抽屜與備用金的錢幣質感要提升」「面額大小及實際樣式」):
# the shop's own people, cats and fish lit as for a portrait and rendered to a tone (grey, see-through round them) and to how their surface
# turns (its normal, for the engraving's lines to run with it). scripts/cash-art.mjs cuts them into lines. Nobody real is on the money: the
# owner in his fish cap, the manager with her hair up, a cook, a server, the shop's lucky cat.
#   blender -b -t 4 --factory-startup --python blender/cash_portraits.py -- <project> <folder with the painted faces: face-boss0.png ...>
# (the faces are painted in the browser by src/scene/people/faceSheet.ts, four frames across: the page's crewFaceSheet().image saved as PNG)
import math
import os
import re
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

ROOT, FACES = sys.argv[sys.argv.index("--") + 1:][:2]
OUT = os.path.join(ROOT, "blender", "cash")
MODELS = os.path.join(ROOT, "public", "models")
os.makedirs(OUT, exist_ok=True)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load(name, hide=""):
    """a model of the shop's in, those of its parts whose names match `hide` out of the picture"""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, name + ".glb"))
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.type == "MESH" and ((hide and re.search(hide, o.name)) or o.name.startswith("Icosphere")):
            o.hide_render = True
    return new


def face(objs, sheet, frame, rows=5):
    """a painted face on the head: `frame` of the sheet (four across, `rows` down; the model's own UVs are for four by two)"""
    img = bpy.data.images.load(os.path.join(FACES, sheet), check_existing=True)
    for o in objs:
        if o.type != "MESH" or o.name.split(".")[0] != "BossFace":
            continue
        me = o.data
        uv = me.uv_layers.active.data
        n = len(uv)
        a = np.empty(n * 2)
        uv.foreach_get("uv", a)
        a = a.reshape(-1, 2)
        # (glTF's v runs down, Blender's up: the model's frame is the first of a sheet four by two)
        u = (a[:, 0] * 4) % 1.0000001
        v = ((1 - a[:, 1]) * 2) % 1.0000001
        c, r = frame % 4, frame // 4
        a[:, 0] = (c + u) / 4
        a[:, 1] = 1 - (r + v) / rows
        uv.foreach_set("uv", a.reshape(-1))
        m = bpy.data.materials.new("face")
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes["Principled BSDF"]
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = img
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["A"].default_value = SKIN
        nt.links.new(t.outputs["Alpha"], mix.inputs["Factor"])
        nt.links.new(t.outputs["Color"], mix.inputs["B"])
        nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
        b.inputs["Roughness"].default_value = 0.7
        me.materials.clear()
        me.materials.append(m)


SKIN = (0.80, 0.55, 0.38, 1)


def tone_materials():
    """every material dull: an engraving has the one ink, and no shine"""
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        b = m.node_tree.nodes.get("Principled BSDF")
        if not b:
            continue
        b.inputs["Metallic"].default_value = 0
        for l in list(b.inputs["Metallic"].links):
            m.node_tree.links.remove(l)
        b.inputs["Roughness"].default_value = 0.75
        for l in list(b.inputs["Roughness"].links):
            m.node_tree.links.remove(l)


def lights(key=(52, -38), power=3.0, fill=0.36, rim=1.2):
    for i, (el, az, e, a) in enumerate(((key[0], key[1], power, 6), (18, 70, rim, 10))):
        s = bpy.data.objects.new(f"sun{i}", bpy.data.lights.new(f"sun{i}", "SUN"))
        bpy.context.collection.objects.link(s)
        s.data.energy = e
        s.data.angle = math.radians(a)
        s.rotation_euler = Euler((math.radians(90 - el), 0, math.radians(az)))
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    n = w.node_tree.nodes["Background"]
    n.inputs[0].default_value = (1, 1, 1, 1)
    n.inputs[1].default_value = fill


def shoot(name, at, wide, tall, yaw=0, pitch=4, res=560, samples=96):
    """`name`'s tone (grey and how much of it's there) and its normals, `wide` by `tall` of the world round `at`, from `yaw` round and `pitch` up"""
    sc = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    bpy.context.collection.objects.link(cam)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = max(wide, tall)
    y, p = math.radians(yaw), math.radians(pitch)
    d = Vector((math.sin(y) * math.cos(p), -math.cos(y) * math.cos(p), math.sin(p)))
    cam.location = Vector(at) + d * 8
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    cam.data.clip_end = 60
    sc.camera = cam
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.use_denoising = False
    sc.render.resolution_x = round(res * wide / max(wide, tall))
    sc.render.resolution_y = round(res * tall / max(wide, tall))
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "WEBP"
    sc.render.image_settings.quality = 92
    sc.render.image_settings.color_mode = "RGBA"
    sc.cycles.samples = samples
    sc.render.filepath = os.path.join(OUT, f"{name}-tone.webp")
    bpy.ops.render.render(write_still=True)
    # (the normals as a colour: every material turned to one that gives its normal off, seen from the camera)
    em = bpy.data.materials.new("nrm")
    em.use_nodes = True
    nt = em.node_tree
    nt.nodes.clear()
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    vt = nt.nodes.new("ShaderNodeVectorTransform")
    vt.vector_type = "NORMAL"
    vt.convert_from, vt.convert_to = "WORLD", "CAMERA"
    mad = nt.nodes.new("ShaderNodeVectorMath")
    mad.operation = "MULTIPLY_ADD"
    mad.inputs[1].default_value = (0.5, 0.5, 0.5)
    mad.inputs[2].default_value = (0.5, 0.5, 0.5)
    e = nt.nodes.new("ShaderNodeEmission")
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(geo.outputs["Normal"], vt.inputs[0])
    nt.links.new(vt.outputs[0], mad.inputs[0])
    nt.links.new(mad.outputs[0], e.inputs["Color"])
    nt.links.new(e.outputs[0], o.inputs["Surface"])
    sc.view_layers[0].material_override = em
    sc.view_settings.view_transform = "Raw"
    sc.cycles.samples = 8
    sc.render.filepath = os.path.join(OUT, f"{name}-normal.webp")
    bpy.ops.render.render(write_still=True)
    sc.view_layers[0].material_override = None


PROPS = r"BossFan|BossTowel|BossPole|BossTong"


def person(model, sheet, frame, name, at=(0, 0, 0.735), size=0.75, yaw=18, hair=None, wide=None, **kw):
    clear()
    objs = load(model, PROPS)
    face(objs, sheet, frame)
    tone_materials()
    # (the staff's hair is white in their model, dyed in the game: here too)
    if hair:
        for m in bpy.data.materials:
            if m.name.startswith("CrewHair"):
                b = m.node_tree.nodes["Principled BSDF"]
                for l in list(b.inputs["Base Color"].links):
                    m.node_tree.links.remove(l)
                b.inputs["Base Color"].default_value = (hair, hair * 0.85, hair * 0.75, 1)
    lights()
    shoot(name, at, wide or size, size, yaw, 3, **kw)


WHAT = sys.argv[sys.argv.index("--") + 3:] or ["boss", "manager", "chef", "server", "cat"]
if "boss" in WHAT:
    person("boss", "face-boss0.png", 0, "boss")
if "manager" in WHAT:
    person("crewManagerF", "face-female1.png", 0, "manager", yaw=-20, hair=0.05)
if "chef" in WHAT:
    person("crewChef", "face-male0.png", 2, "chef", yaw=16, hair=0.09)
if "server" in WHAT:
    person("crewServerF", "face-female0.png", 2, "server", yaw=-14, hair=0.16)
if "cat" in WHAT:
    clear()
    load("ownLuckyCat")
    tone_materials()
    lights()
    shoot("cat", (-0.018, 0, 0.168), 0.25, 0.27, -16, 3)
