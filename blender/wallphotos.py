"""The photographs on the wall by the way in, taken of the shop's own people (item 1880, the owner's 「員工合照以及美食家簽名可以更細緻、自然、真實些」):
the staff's outing under Mt Fuji (public/textures/wall/outing.webp), and the small ones of public/textures/wall/pieces.webp (the shop's opening,
a celebrity's visit, a guest's polaroid, a table of colleagues, the grilled mackerel, the shop at night, the stray cat). The figures are the
game's models as they're now (public/models/crew*.glb, boss.glb, folk.glb), so a change of their clothes is a run of this away; their faces
the game's own sheets (scene/people/faceSheet.ts paints them on a canvas: saved out of the page into <work>/faces/*.png); the shop behind
them the game's own room (<work>/shop.glb: developer mode's 匯出整間店). Rendered by Cycles with the sun, a lens and its focus; then the print
(blender/wallpieces.py: film's grain, faded blacks, a vignette, the camera's date). scripts/wall-photos.mjs does it all, from the page on.

    blender -b --factory-startup --python blender/wallphotos.py -- <project> <work folder> [only,these] [draft]
then
    "<Blender>/5.2/python/bin/python.exe" blender/wallpieces.py <project> <work folder>
"""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wallflow import Nib, brush  # noqa: E402
from wallhand import Hand, Sheet, write_png  # noqa: E402
from wallsign import autograph, line  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:]
PROJECT, WORK = argv[0], argv[1]
ONLY = argv[2].split(',') if len(argv) > 2 and argv[2] != 'all' else None
DRAFT = 'draft' in argv
MODELS = os.path.join(PROJECT, 'public', 'models')
FACES = os.path.join(WORK, 'faces')
CREW = ['idle', 'blink', 'happy', 'focused', 'panic', 'proud', 'drink', 'talk', 'half', 'talkWide', 'lookL', 'lookR', 'tired', 'shy', 'mad', 'surprised', 'sad', 'laugh', 'rage', 'cry']
GUEST = ['idle', 'blink', 'happy', 'mad', 'sad', 'chew', 'talk', 'surprised', 'half', 'talkWide', 'lookL', 'lookR', 'tired', 'shy', 'chew2', 'laugh', 'panic', 'rage', 'cry', 'madShut', 'sadShut', 'sip', 'gulp', 'ahh']


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def P(x, y, z):
    """the game's frame (y up, z toward the viewer) to Blender's"""
    return Vector((x, -z, y))


# ---- materials
def mat(name, col='#888888', rough=0.6, metal=0.0, **k):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col) if isinstance(col, str) else tuple(col)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for key, v in k.items():
        b.inputs[key.replace('_', ' ')].default_value = v
    return m


def nodes(m):
    t = m.node_tree
    return t, t.nodes, t.links, t.nodes['Principled BSDF'] if 'Principled BSDF' in t.nodes else None


def skin_mat(col):
    m = mat('skin', col, 0.52)
    b = nodes(m)[3]
    b.inputs['Subsurface Weight'].default_value = 0.22
    b.inputs['Subsurface Radius'].default_value = (0.045, 0.018, 0.01)
    b.inputs['Subsurface Scale'].default_value = 0.5
    b.inputs['Coat Weight'].default_value = 0.06
    return m


IMGS = {}


def load_image(path, data=False):
    k = (path, data)
    if k not in IMGS:
        IMGS[k] = bpy.data.images.load(path)
        if data:
            IMGS[k].colorspace_settings.name = 'Non-Color'
    return IMGS[k]


def face_mat(path, skin):
    """the face's sheet over the head's skin (the head's own faces behind the patch are culled in the model: the patch is the skin there)"""
    m = skin_mat(skin)
    t, ns, ln, b = nodes(m)
    im = ns.new('ShaderNodeTexImage')
    im.image = load_image(path)
    im.interpolation = 'Cubic'
    mx = ns.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.inputs['A'].default_value = lin(skin)
    ln.new(im.outputs['Alpha'], mx.inputs['Factor'])
    ln.new(im.outputs['Color'], mx.inputs['B'])
    ln.new(mx.outputs['Result'], b.inputs['Base Color'])
    return m


# ---- people
SHOULDER, WRIST, SLEEVE = Vector((0.21, 0.475, 0)), Vector((0.31, 0.322, 0.05)), 0.115
REST = Vector((0.31, 0.26, 0.05))
HEADS = ('Head', 'Face', 'Glass', 'Nose', 'Moustache', 'Ear', 'Hair', 'Tenugui', 'Knot', 'Sideburn', 'Comb', 'Cap', 'Pencil', 'Folk_hair', 'Folk_acc_glasses', 'Folk_acc_moustache', 'Folk_acc_phones', 'Folk_acc_hoops',
         'Folk_acc_cap', 'Folk_acc_kanzashi', 'Folk_acc_sunhat', 'Folk_acc_hachimaki')


def base(o):
    return o.name.split('.')[0]


def tri_tube(name, pts, radii, m, segs=10):
    """a soft tube through `pts` (Blender's frame), its own width at each"""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = 1
    cu.bevel_resolution = segs // 4 + 1
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for p, q, r in zip(sp.bezier_points, pts, radii):
        p.co = q
        p.radius = r
        p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    cu.materials.append(m)
    return o


def ball(name, at, r, m, scale=(1, 1, 1), seg=20):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for f in me.polygons:
        f.use_smooth = True
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.location = at
    o.scale = scale
    me.materials.append(m)
    return o


class Person:
    """one of the shop's figures, dressed and posed. `left`, `right`: where a hand is (the figure's own frame, the game's axes: y up, z to the
    front; +x its left on the picture's right), or None at rest; `head`: (nod, turn, tilt) in degrees; `lean` the same for all of it"""
    def __init__(self, glb, face, expr, skin='#f3d2b0', hair='#2b1d14', glasses=False, keep=(), drop=(), shades=False, outfit=None, guest=False):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, glb))
        new = [o for o in bpy.data.objects if o not in before]
        self.skin = skin_mat(skin)
        nose = skin_mat('#%02x%02x%02x' % tuple(int(int(skin[i:i + 2], 16) * k) for i, k in ((1, 1.0), (3, 0.89), (5, 0.86))))
        self.parts = []
        for o in new:
            n = base(o)
            if o.type != 'MESH':
                continue
            if guest:
                ok = n.startswith(('FolkBody', 'FolkHead', 'FolkFace', 'FolkArm', 'FolkHand')) or n in keep
            else:
                ok = not n.startswith(('BossFan', 'BossTongs', 'BossHairNight') + tuple(drop)) and (glasses or not n.startswith('BossGlass'))
            if not ok:
                continue
            M = o.matrix_world.copy()
            o.parent = None
            o.matrix_world = M
            o.data = o.data.copy()
            o.data.transform(M)
            o.matrix_world = Matrix.Identity(4)
            for f in o.data.polygons:
                f.use_smooth = True
            self.parts.append(o)
            self._round(o, n)
            for i, s in enumerate(o.material_slots):
                mn = s.material.name.split('.')[0] if s.material else ''
                s.link = 'DATA'
                if mn in ('CrewSkin', 'FolkSkin', 'BossSkin'):
                    o.data.materials[i] = self.skin
                elif mn in ('CrewNose', 'BossNose'):
                    o.data.materials[i] = nose
                elif 'Face' in mn:
                    o.data.materials[i] = face_mat(face, skin)
                    self._frame(o, expr, guest)
                elif mn == 'CrewHair':
                    o.data.materials[i] = self._hair(s.material, hair)
                elif mn in ('FolkHair', 'FolkCurl', 'FolkHairGloss'):
                    o.data.materials[i] = self._locks(hair)
                elif mn == 'FolkBody':
                    c = mat('outfit', '#ffffff', 0.85)
                    t, ns, ln, b = nodes(c)
                    im = ns.new('ShaderNodeTexImage')
                    im.image = load_image(outfit)
                    ln.new(im.outputs['Color'], b.inputs['Base Color'])
                    o.data.materials[i] = c
                elif mn == 'FolkFrame' and shades:
                    o.data.materials[i] = mat('shades', '#0b0b0d', 0.12)
                elif s.material and s.material.use_nodes:
                    b = nodes(s.material)[3]
                    if b:
                        b.inputs['Roughness'].default_value = 0.82
                        b.inputs['Metallic'].default_value = 0
                        b.inputs['Sheen Weight'].default_value = 0.12
        for o in new:
            if o not in self.parts:
                bpy.data.objects.remove(o, do_unlink=True)
        self.extra = []

    def _round(self, o, n):
        """a camera this close shows the game's few-sided shapes as corners: each divided once or twice more, every new point set out on the
        round its edge's two ends' normals make (a circle's rise over a chord: a quarter of what the two lean), the points there were kept; a hard fold left hard"""
        if 'Face' in n or 'Knot' in n:
            return
        me = o.data
        for a in ('custom_normal', 'sharp_edge', 'sharp_face'):
            if a in me.attributes:
                me.attributes.remove(me.attributes[a])
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        hand = 'Hand' in n
        for _ in range(2 if any(k in n for k in ('Glass', 'Cap', 'Tenugui', 'Hair', 'hair', 'Head', 'Mitt', 'Hand', 'acc')) else 1):
            bm.normal_update()
            bm.verts.index_update()
            want = {}
            for e in bm.edges:
                a, b = e.verts
                m, h = (a.co + b.co) / 2, (b.co - a.co) / 2
                if len(e.link_faces) == 2 and e.link_faces[0].normal.dot(e.link_faces[1].normal) > (-0.5 if hand else 0.5):
                    m = m - (a.normal * h.dot(a.normal) - b.normal * h.dot(b.normal)) * 0.25
                want[tuple(sorted((a.index, b.index)))] = m
            old = set(bm.verts)
            bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
            for v in bm.verts:
                if v in old:
                    continue
                ends = sorted(w.index for w in (e.other_vert(v) for e in v.link_edges) if w in old)
                if len(ends) == 2 and tuple(ends) in want:
                    v.co = want[tuple(ends)]
        # (and the last unevenness of it eased: not at an edge, nor along a fold)
        bm.normal_update()
        ease = [v for v in bm.verts if not v.is_boundary and all(len(e.link_faces) == 2 and e.link_faces[0].normal.dot(e.link_faces[1].normal) > (-1 if hand else 0.75) for e in v.link_edges)]
        for _ in range(8 if hand else 3):
            bmesh.ops.smooth_vert(bm, verts=ease, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        bm.to_mesh(me)
        bm.free()
        for f in me.polygons:
            f.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(180 if hand else 52))

    def _frame(self, o, expr, guest):
        """the face's patch laid on one frame of its sheet"""
        cols, rows, names = (8, 3, GUEST) if guest else (4, 5, CREW)
        k = names.index(expr)
        uv = o.data.uv_layers[0].data
        us, vs = [d.uv[0] for d in uv], [d.uv[1] for d in uv]
        u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
        c, r = k % cols, k // cols
        for d in uv:
            d.uv = ((c + (d.uv[0] - u0) / (u1 - u0)) / cols, 1 - (r + 1 - (d.uv[1] - v0) / (v1 - v0)) / rows)

    def _hair(self, src, col):
        m = src.copy()
        t, ns, ln, b = nodes(m)
        s = b.inputs['Base Color']
        mx = ns.new('ShaderNodeMix')
        mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
        mx.inputs['Factor'].default_value = 1
        if s.links:
            ln.new(s.links[0].from_socket, mx.inputs['A'])
        else:
            mx.inputs['A'].default_value = (1, 1, 1, 1)
        mx.inputs['B'].default_value = lin(col)
        ln.new(mx.outputs['Result'], s)
        b.inputs['Roughness'].default_value = 0.5
        b.inputs['Coat Weight'].default_value = 0.08
        b.inputs['Metallic'].default_value = 0
        return m

    def _locks(self, col):
        """a guest's hair: its colour, its locks' shade and their folds off the game's own picture (textures/folk/hair.png: the shade in its
        alpha, the normals in its colour; FolkFigure's shader)"""
        m = mat('hair', col, 0.5)
        t, ns, ln, b = nodes(m)
        im = ns.new('ShaderNodeTexImage')
        im.image = load_image(os.path.join(PROJECT, 'public', 'textures', 'folk', 'hair.png'), True)
        im.image.alpha_mode = 'CHANNEL_PACKED'
        mx = ns.new('ShaderNodeMix')
        mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
        mx.inputs['Factor'].default_value = 1
        k = ns.new('ShaderNodeMath')
        k.operation = 'POWER'
        ln.new(im.outputs['Alpha'], k.inputs[0])
        k.inputs[1].default_value = 1.8
        mx.inputs['A'].default_value = tuple(min(1, v * 1.5) for v in lin(col)[:3]) + (1,)
        ln.new(k.outputs[0], mx.inputs['B'])
        ln.new(mx.outputs['Result'], b.inputs['Base Color'])
        nm = ns.new('ShaderNodeNormalMap')
        nm.inputs['Strength'].default_value = 0.8
        ln.new(im.outputs['Color'], nm.inputs['Color'])
        ln.new(nm.outputs[0], b.inputs['Normal'])
        return m

    def _hand(self, side, at, turn, kind, M):
        """a hand at `at` (the game's axes), its arm drawn out to it; `kind`: 'mitt', 'peace', 'fist'"""
        s = -1 if side == 'L' else 1
        rest = Vector((REST.x * s, REST.y, REST.z))
        hands = [o for o in self.parts if ('Hand' + side) in base(o)]
        arm = [o for o in self.parts if base(o).endswith('Arm' + side)]
        if at is None:
            at = Vector((0.31 * s, 0.25, 0.09))
        at = Vector(at)
        T = Vector((SHOULDER.x * s, SHOULDER.y, SHOULDER.z))
        w0 = (Vector((WRIST.x * s, WRIST.y, WRIST.z)) - T).normalized()
        R = Matrix.Rotation(math.radians(turn[2]), 4, 'Z') @ Matrix.Rotation(math.radians(turn[1]), 4, 'Y') @ Matrix.Rotation(math.radians(turn[0]), 4, 'X')
        # (the wrist: under the palm, back toward the shoulder)
        back = (T - at).normalized()
        wrist = at + back * 0.052
        d = (wrist - T)
        reach = d.length
        q = w0.rotation_difference(d.normalized())
        long = max(1.0, min(1.75, (reach - 0.055) / SLEEVE))
        S = Matrix.Identity(4)
        # stretched along the sleeve as it was made, then swung to the wrist
        for i in range(3):
            for j in range(3):
                S[i][j] += (long - 1) * w0[i] * w0[j]
        A = Matrix.Translation(T) @ q.to_matrix().to_4x4() @ S @ Matrix.Translation(-T)
        G = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        Gi = G.inverted()
        for o in arm:
            o.data.transform(M @ G @ A @ Gi)
        # the forearm in the sleeve, seen between it and the hand
        fore = tri_tube('forearm', [M @ G @ (T + d * 0.35), M @ G @ (T + d * 0.7), M @ G @ (at - back * 0.01)], [0.036, 0.034, 0.03], self.skin)
        self.extra.append(fore)
        H = Matrix.Translation(at) @ R @ Matrix.Scale(1.25, 4) @ Matrix.Translation(-rest)
        for o in hands:
            o.data.transform(M @ G @ H @ Gi)
        if kind == 'peace':
            up = (R @ Vector((0, 1, 0))).normalized()
            sidew = (R @ Vector((1, 0, 0))).normalized()
            fr = (R @ Vector((0, 0, 1))).normalized()
            for k in (-1, 1):
                a, b = at + up * 0.03 + sidew * 0.014 * k + fr * 0.004, at + up * 0.135 + sidew * 0.046 * k + fr * 0.008
                self.extra.append(tri_tube('finger', [M @ G @ a, M @ G @ ((a + b) / 2), M @ G @ b], [0.0165, 0.0165, 0.0145], self.skin))

    def pose(self, at=(0, 0, 0), turn=0, lean=(0, 0), head=(0, 0, 0), left=None, right=None, lturn=(0, 0, 0), rturn=(0, 0, 0), lkind='mitt', rkind='mitt', size=1.0):
        """stood at `at` (Blender's frame: x along the picture, y away, z up), turned `turn` degrees (+ to the picture's right), leaning (forward,
        to the picture's right)"""
        M = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(lean[1]), 4, 'Y') @ Matrix.Rotation(math.radians(lean[0]), 4, 'X') @ Matrix.Scale(size, 4)
        N = Matrix.Translation((0, 0, 0.52)) @ Matrix.Rotation(math.radians(head[1]), 4, 'Z') @ Matrix.Rotation(math.radians(head[2]), 4, 'Y') @ Matrix.Rotation(math.radians(head[0]), 4, 'X') @ Matrix.Translation((0, 0, -0.52))
        self.M, self.N = M, M @ N
        for o in self.parts:
            n = base(o)
            if 'Hand' in n or n in ('BossArmL', 'BossArmR', 'FolkArmL', 'FolkArmR'):
                continue
            nn = n.replace('Boss', '').replace('Crew', '').replace('Folk', '') if not n.startswith('Folk_') else n
            o.data.transform((M @ N) if nn.startswith(HEADS) else M)
        self._hand('L', left, lturn, lkind, M)
        self._hand('R', right, rturn, rkind, M)
        for e in self.extra:
            for p in (e.data.splines[0].bezier_points if e.type == 'CURVE' else []):
                p.radius *= size
        return self


def crew(kind, look, expr, **k):
    f = {'chef': ('male', 0), 'chefF': ('female', 0), 'server': ('male', 1), 'serverF': ('female', 1), 'stock': ('male', 2), 'manager': ('male', 0), 'managerF': ('female', 2)}[kind]
    if look is not None:
        f = look
    return Person('crew%s%s.glb' % (kind[0].upper(), kind[1:]), os.path.join(FACES, 'crew_%s_%d.png' % f), expr, **k)


def boss(expr, **k):
    return Person('boss.glb', os.path.join(FACES, 'crew_boss_0.png'), expr, skin='#efc9a2', glasses=True, **k)


def guest(kind, look, expr, outfit, hair, **k):
    return Person('folk.glb', os.path.join(FACES, 'guest_%s_%d.png' % (kind, look)), expr, outfit=os.path.join(PROJECT, 'public', 'textures', 'folk', 'outfit_%s.jpg' % outfit), hair=hair, guest=True, **k)


# ---- the scene
def fresh(w, h, spp=160):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.lights, bpy.data.cameras):
        for x in list(c):
            if x.users == 0:
                c.remove(x)
    IMGS.clear()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 24 if DRAFT else spp
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.cycles.max_bounces = 8
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.cycles.sample_clamp_indirect = 6
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 50 if DRAFT else 100
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = 0
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGB'
    s.render.image_settings.color_depth = '16'
    w_ = bpy.data.worlds.new('w')
    w_.use_nodes = True
    s.world = w_
    return s


def camera(at, to, lens, focus=None, fstop=4.0, roll=0.0, scale=1.0):
    cd = bpy.data.cameras.new('cam')
    c = bpy.data.objects.new('cam', cd)
    bpy.context.scene.collection.objects.link(c)
    c.location = at
    q = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y')
    c.rotation_mode = 'QUATERNION'
    c.rotation_quaternion = q @ Quaternion((0, 0, 1), math.radians(roll))
    cd.lens = lens
    cd.clip_end = 20000
    cd.clip_start = 0.01
    if focus is not None:
        cd.dof.use_dof = True
        cd.dof.focus_distance = focus
        cd.dof.aperture_fstop = fstop
        cd.dof.aperture_blades = 7
    bpy.context.scene.camera = c
    return c


def light(kind, at, col, power, size=0.1, to=None):
    ld = bpy.data.lights.new('l', kind)
    ld.color = lin(col)[:3]
    ld.energy = power
    if kind == 'AREA':
        ld.size = size
    elif kind == 'SUN':
        ld.angle = size
    else:
        ld.shadow_soft_size = size
    o = bpy.data.objects.new('l', ld)
    o.location = at
    if to is not None:
        o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def mesh(name, verts, faces, m, smooth=True, uvs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if uvs is not None:
        l = me.uv_layers.new()
        l.data.foreach_set('uv', np.asarray(uvs, np.float32).ravel())
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        me.materials.append(m)
    return o


def shot(name, around=None):
    s = bpy.context.scene
    s.render.use_border = around is not None
    if around is not None:
        from bpy_extras.object_utils import world_to_camera_view
        bpy.context.view_layer.update()
        q = [world_to_camera_view(s, s.camera, around.matrix_world @ Vector(c)) for c in around.bound_box]
        s.render.border_min_x, s.render.border_max_x = min(p.x for p in q) - 0.01, max(p.x for p in q) + 0.01
        s.render.border_min_y, s.render.border_max_y = min(p.y for p in q) - 0.01, max(p.y for p in q) + 0.01
        # (where it is, for the sheet: from the picture's top left)
        open(os.path.join(WORK, 'raw_%s.txt' % name), 'w').write('%.5f %.5f %.5f %.5f' % (s.render.border_min_x, 1 - s.render.border_max_y, s.render.border_max_x, 1 - s.render.border_min_y))
    s.render.filepath = os.path.join(WORK, 'raw_%s.png' % name)
    bpy.ops.render.render(write_still=True)
    print('SHOT', name, flush=True)


def vnoise(x, y, seed=0):
    from wallhand import noise
    return noise(np.asarray(x, float), np.asarray(y, float), seed)


def fbm(x, y, seed=0, octaves=5):
    from wallhand import fbm as f
    return f(np.asarray(x, float), np.asarray(y, float), seed, octaves)


def grid_mesh(name, xs, ys, f, m):
    X, Y = np.meshgrid(xs, ys)
    Z = f(X, Y)
    nx, ny = len(xs), len(ys)
    v = np.stack([X, Y, Z], -1).reshape(-1, 3)
    i = np.arange((ny - 1) * nx).reshape(ny - 1, nx)[:, :-1].ravel()
    return mesh(name, v.tolist(), np.stack([i, i + 1, i + nx + 1, i + nx], 1).tolist(), m)


def scatter(name, src, pts, m=None):
    """copies of one shape: (place, turn (euler), size)"""
    out = []
    for p, r, s in pts:
        o = bpy.data.objects.new(name, src.data)
        o.location, o.rotation_euler, o.scale = p, r, (s, s, s) if not hasattr(s, '__len__') else s
        bpy.context.scene.collection.objects.link(o)
        out.append(o)
    return out


# ---- the staff's outing: a lake under Mt Fuji in the maples' season, late in the afternoon
FAR = 0.00011


def haze(m, k=1.0, col='#b9c9dc'):
    """the air between: what's far goes to the sky's colour"""
    t, ns, ln, b = nodes(m)
    out = ns['Material Output']
    cd = ns.new('ShaderNodeCameraData')
    e = ns.new('ShaderNodeMath')
    e.operation = 'MULTIPLY'
    ln.new(cd.outputs['View Distance'], e.inputs[0])
    e.inputs[1].default_value = -FAR * k
    x = ns.new('ShaderNodeMath')
    x.operation = 'EXPONENT'
    ln.new(e.outputs[0], x.inputs[0])
    em = ns.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = lin(col)
    em.inputs['Strength'].default_value = 1.05
    mx = ns.new('ShaderNodeMixShader')
    ln.new(x.outputs[0], mx.inputs[0])
    ln.new(em.outputs[0], mx.inputs[1])
    ln.new(b.outputs[0], mx.inputs[2])
    ln.new(mx.outputs[0], out.inputs['Surface'])
    return m


def vcol(o, rgb):
    """a colour a point"""
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.concatenate([rgb, np.ones((len(rgb), 1))], 1).astype(np.float32).ravel())


def by_vcol(name, rough=0.9, **k):
    m = mat(name, '#ffffff', rough, **k)
    t, ns, ln, b = nodes(m)
    c = ns.new('ShaderNodeVertexColor')
    c.layer_name = 'Col'
    ln.new(c.outputs['Color'], b.inputs['Base Color'])
    return m


def L3(h):
    return np.array(lin(h)[:3])


def fuji():
    # (4 km off to the right of them, its foot along the far shore's hills)
    cx, cy, H, R = 1250, 9400, 1980, 4300
    n = 420
    xs, ys = np.linspace(cx - R, cx + R, n), np.linspace(cy - R, cy + R * 0.2, int(n * 0.6))
    X, Y = np.meshgrid(xs, ys)
    d = np.hypot(X - cx, Y - cy) / R
    an = np.arctan2(Y - cy, X - cx)
    # (its slopes curve in to the top; a flat, broken crater's lip; gullies down it, deeper lower)
    z = H * np.clip(1 - d, 0, 1) ** 2.05
    top = H * (1 - 0.075) ** 2.05
    z = np.minimum(z, top + 34 * (fbm(an * 3 + 9, d * 0, 3) - 0.35))
    g = np.abs(fbm(an * 13, d * 2.2, 7, 5) - 0.5) * 2
    g2 = np.abs(fbm(an * 34, d * 5, 8, 4) - 0.5) * 2
    z -= (150 * (1 - g) + 60 * (1 - g2)) * np.clip(d * 2.2, 0, 1) * np.clip(1.15 - d, 0, 1) * 0.55
    snow = np.clip((z / H - (0.52 + 0.30 * (fbm(an * 9, d * 1.4, 21, 5) - 0.5) * 2 + 0.12 * (g - 0.3))) / 0.05, 0, 1)
    rock = L3('#4a4a5e') + (L3('#6a5a5c') - L3('#4a4a5e')) * fbm(X / 300, Y / 300, 5)[..., None]
    wood = L3('#39493a')
    low = np.clip((0.26 - z / H) / 0.1 + (fbm(X / 200, Y / 200, 6) - 0.5), 0, 1)[..., None]
    c = rock * (1 - low) + wood * low
    c = c * (1 - snow[..., None]) + L3('#f4f6fb') * snow[..., None]
    v = np.stack([X, Y, z - 30], -1).reshape(-1, 3)
    ny, nx = X.shape
    i = np.arange((ny - 1) * nx).reshape(ny - 1, nx)[:, :-1].ravel()
    o = mesh('fuji', v.tolist(), np.stack([i, i + 1, i + nx + 1, i + nx], 1).tolist(), haze(by_vcol('fuji', 0.95), 0.62))
    vcol(o, c.reshape(-1, 3))


LEAVES = ['#c8371d', '#d9551f', '#e07b1f', '#e8a528', '#b8281c', '#8d9a33', '#d9651c', '#a83a1a']


def hills(y0, h, seed, hz, trees, xs=(-1500, 1500), size=(9, 16)):
    """the far shore's wooded hills, their trees turned"""
    X = np.linspace(*xs, 240)
    rnd = np.random.default_rng(seed)
    Y = np.linspace(y0, y0 + 420, 60)

    def f(x, y):
        k = np.clip((y - y0) / 260, 0, 1)
        return h * (0.25 + 0.95 * fbm(x / 340, y * 0 + seed, seed, 4)) * np.sin(k * math.pi / 2) ** 0.8 + 14 * (fbm(x / 40, y / 40, seed + 3) - 0.5) * k + 0.5
    grid_mesh('hill', X, Y, f, haze(mat('hill', '#5a4a26', 1.0), hz))
    ms = [haze(mat('t%d' % i, c, 1.0), hz) for i, c in enumerate(LEAVES + ['#3f5230', '#4d5f34', '#35492c'])]
    srcs = []
    for j, m in enumerate(ms):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
        for v in bm.verts:
            v.co *= 0.82 + 0.4 * float(vnoise(v.co.x * 2.3 + j, v.co.y * 2.3 + v.co.z * 1.9, j))
        me = bpy.data.meshes.new('tree')
        bm.to_mesh(me)
        bm.free()
        me.materials.append(m)
        srcs.append(me)
    for _ in range(trees):
        x, y = rnd.uniform(*xs), y0 + 2 + rnd.random() ** 1.6 * 300
        z = float(f(np.array(x), np.array(y)))
        # (evergreens in stands, the rest red and gold)
        k = float(fbm(np.array(x / 120), np.array(y / 120), seed + 40))
        i = rnd.integers(8, 11) if k > 0.56 else rnd.integers(0, 8)
        o = bpy.data.objects.new('t', srcs[i])
        s = rnd.uniform(*size)
        o.location, o.scale, o.rotation_euler = (x, y, z + s * 0.45), (s * 0.8, s * 0.8, s), (0, 0, rnd.random() * 6)
        bpy.context.scene.collection.objects.link(o)


def maple_leaf(m):
    """a maple's leaf, five fingers, a fold down it"""
    v, n = [(0, 0, 0)], 0
    R = [(-90, .34), (-62, .1), (-38, .7), (-14, .34), (14, .95), (36, .42), (90, 1.15), (144, .42), (166, .95), (194, .34), (218, .7), (242, .1)]
    for a, r in R:
        v.append((math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r, 0.12 * abs(math.cos(math.radians(a))) * r))
    f = [(0, i, i % len(R) + 1) for i in range(1, len(R) + 1)]
    return mesh('leaf', v, f, m, smooth=False)


def leaf_mat(c):
    m = mat('leaf', c, 0.55)
    b = nodes(m)[3]
    b.inputs['Transmission Weight'].default_value = 0
    t, ns, ln, _ = nodes(m)
    tr = ns.new('ShaderNodeBsdfTranslucent')
    tr.inputs['Color'].default_value = lin(c)
    mx = ns.new('ShaderNodeMixShader')
    mx.inputs[0].default_value = 0.45
    ln.new(b.outputs[0], mx.inputs[1])
    ln.new(tr.outputs[0], mx.inputs[2])
    ln.new(mx.outputs[0], ns['Material Output'].inputs['Surface'])
    return m


def outing():
    s = fresh(1024, 764, 220)
    rnd = np.random.default_rng(12)
    random.seed(4)
    # the sky, the sun low over their right shoulders (the picture's left), warm
    t = s.world.node_tree
    ns, ln = t.nodes, t.links
    bg = ns['Background']
    sky = ns.new('ShaderNodeTexSky')
    for k, v in (('sun_elevation', math.radians(24)), ('sun_rotation', math.radians(232)), ('sun_disc', False), ('altitude', 830), ('air_density', 1.1), ('aerosol_density', 1.4), ('dust_density', 1.4)):
        if hasattr(sky, k):
            setattr(sky, k, v)
    # (clouds: a noise laid on a flat layer over them, thin and torn, thicker toward the mountain)
    tc = ns.new('ShaderNodeTexCoord')
    sep = ns.new('ShaderNodeSeparateXYZ')
    ln.new(tc.outputs['Generated'], sep.inputs[0])

    def math_(op, a, b=None, c=None):
        n = ns.new('ShaderNodeMath')
        n.operation = op
        for i, x in enumerate((a, b, c)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                ln.new(x, n.inputs[i])
        return n.outputs[0]
    zz = math_('ADD', math_('MAXIMUM', sep.outputs[2], 0.0), 0.11)
    cv = ns.new('ShaderNodeCombineXYZ')
    ln.new(math_('DIVIDE', sep.outputs[0], zz), cv.inputs[0])
    ln.new(math_('MULTIPLY', math_('DIVIDE', sep.outputs[1], zz), 1.6), cv.inputs[1])
    no = ns.new('ShaderNodeTexNoise')
    no.inputs['Scale'].default_value = 0.62
    no.inputs['Detail'].default_value = 9
    no.inputs['Roughness'].default_value = 0.56
    no.inputs['Distortion'].default_value = 0.35
    ln.new(cv.outputs[0], no.inputs['Vector'])
    cl = ns.new('ShaderNodeMapRange')
    cl.interpolation_type = 'SMOOTHSTEP'
    cl.inputs['From Min'].default_value, cl.inputs['From Max'].default_value = 0.47, 0.66
    ln.new(no.outputs[0], cl.inputs['Value'])
    mx = ns.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    ln.new(math_('MULTIPLY', cl.outputs[0], 0.85), mx.inputs['Factor'])
    ln.new(sky.outputs[0], mx.inputs['A'])
    mx.inputs['B'].default_value = (8.6, 8.1, 7.7, 1)
    ln.new(mx.outputs['Result'], bg.inputs[0])
    bg.inputs[1].default_value = SKY
    light('SUN', (0, 0, 50), '#ffcb8c', 6.6, 0.01, to=(0 + 34, 24, 50 - 18))
    fuji()
    hills(1500, 120, 5, 1.7, 9000 if not DRAFT else 4000, size=(5, 10))
    hills(980, 34, 9, 1.0, 3600 if not DRAFT else 1500, xs=(-900, 40), size=(3.5, 7))
    clouds()
    # the lake: still, a breeze on it
    wm = mat('water', '#1d3a4a', 0.04, IOR=1.33)
    t, nsw, lnw, b = nodes(wm)
    g = nsw.new('ShaderNodeNewGeometry')
    mp = nsw.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.16, 0.9, 1)
    lnw.new(g.outputs['Position'], mp.inputs['Vector'])
    nn = nsw.new('ShaderNodeTexNoise')
    nn.inputs['Scale'].default_value = 1.1
    nn.inputs['Detail'].default_value = 5
    lnw.new(mp.outputs[0], nn.inputs['Vector'])
    bp = nsw.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.055
    bp.inputs['Distance'].default_value = 1.0
    lnw.new(nn.outputs[0], bp.inputs['Height'])
    lnw.new(bp.outputs[0], b.inputs['Normal'])
    mesh('lake', [(-4000, 6.2, -0.62), (4000, 6.2, -0.62), (4000, 1600, -0.62), (-4000, 1600, -0.62)], [(0, 1, 2, 3)], wm, smooth=False)
    shore(rnd)
    swan_boat((-16, 58, -0.62), 1.0)
    maples(rnd)
    group(rnd)
    camera((0.12, -5.3, 1.42), (0.08, 0.4, 1.1), 49, focus=5.3, fstop=2.0, roll=-0.7)
    shot('outing')
    # (the board in Japanese, for a page in Japanese or English: the same picture, that much of it taken again)
    im = SIGN['im']
    im.image = load_image(board_picture(os.path.join(WORK, 'sign_ja.png'), '社員旅行'))
    shot('outing_ja', around=SIGN['o'])


SKY = 0.1


def clouds():
    """a belt of cloud lying against the mountain's flank, a cap torn off its top, each a sheet of air whose edges are a noise"""
    for i, (x, y, z, w, h, seed, a) in enumerate(((2100, 5600, 760, 2600, 420, 3, 0.95), (350, 5400, 560, 1700, 260, 8, 0.8), (1450, 5000, 1560, 1500, 230, 12, 0.55), (-2600, 6500, 1500, 3200, 520, 20, 0.7))):
        m = bpy.data.materials.new('cloud')
        m.use_nodes = True
        t, ns, ln, b = nodes(m)
        ns.remove(b)
        uv = ns.new('ShaderNodeTexCoord')

        def M(op, p, q=None, c=None):
            n = ns.new('ShaderNodeMath')
            n.operation = op
            for k, v in enumerate((p, q, c)):
                if isinstance(v, (int, float)):
                    n.inputs[k].default_value = v
                elif v is not None:
                    ln.new(v, n.inputs[k])
            return n.outputs[0]
        sp = ns.new('ShaderNodeSeparateXYZ')
        ln.new(uv.outputs['UV'], sp.inputs[0])
        mp = ns.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (w / 520, h / 260, 1)
        mp.inputs['Location'].default_value = (seed, seed * 1.7, 0)
        ln.new(uv.outputs['UV'], mp.inputs['Vector'])
        no = ns.new('ShaderNodeTexNoise')
        no.inputs['Scale'].default_value, no.inputs['Detail'].default_value, no.inputs['Roughness'].default_value = 1.3, 9, 0.58
        ln.new(mp.outputs[0], no.inputs['Vector'])
        # (thick in its middle, gone at its ends and its foot flat)
        ex = M('SUBTRACT', 1.0, M('POWER', M('ABSOLUTE', M('MULTIPLY_ADD', sp.outputs[0], 2.0, -1.0)), 2.2))
        ey = M('MULTIPLY', M('SMOOTH_MIN', M('MULTIPLY', sp.outputs[1], 5.0), 1.0, 0.2), M('SUBTRACT', 1.0, M('POWER', sp.outputs[1], 1.6)))
        d = M('ADD', M('MULTIPLY', M('MULTIPLY', ex, ey), 0.62), M('MULTIPLY_ADD', no.outputs[0], 1.1, -0.72))
        al = M('MULTIPLY', M('MINIMUM', M('MAXIMUM', M('MULTIPLY', d, 3.2), 0.0), 1.0), a)
        em = ns.new('ShaderNodeEmission')
        mixc = ns.new('ShaderNodeMix')
        mixc.data_type = 'RGBA'
        ln.new(M('MULTIPLY_ADD', no.outputs[0], 1.6, M('MULTIPLY_ADD', sp.outputs[1], 0.6, -0.65)), mixc.inputs['Factor'])
        mixc.inputs['A'].default_value, mixc.inputs['B'].default_value = lin('#a9b4cc'), lin('#fff3e4')
        ln.new(mixc.outputs['Result'], em.inputs[0])
        em.inputs[1].default_value = 1.25
        tr = ns.new('ShaderNodeBsdfTransparent')
        mx = ns.new('ShaderNodeMixShader')
        ln.new(al, mx.inputs[0])
        ln.new(tr.outputs[0], mx.inputs[1])
        ln.new(em.outputs[0], mx.inputs[2])
        ln.new(mx.outputs[0], ns['Material Output'].inputs['Surface'])
        mesh('cloud', [(x - w / 2, y, z - h / 2), (x + w / 2, y, z - h / 2), (x + w / 2, y, z + h / 2), (x - w / 2, y, z + h / 2)], [(0, 1, 2, 3)], m, smooth=False, uvs=[(0, 0), (1, 0), (1, 1), (0, 1)]).visible_shadow = False


def shore(rnd):
    """the bank they're on: short grass gone tawny, trodden gravel to the front, the water's edge behind"""
    def f(x, y):
        bank = 0.32 * (1 / (1 + np.exp(-(y - 0.35) * 5)))
        edge = -1.0 * np.clip((y - 2.2) / 4.0, 0, 1) ** 1.4
        return bank + edge + 0.05 * (fbm(x * 0.9, y * 0.9, 3) - 0.5) + 0.014 * (fbm(x * 9, y * 9, 4) - 0.5)
    m = mat('ground', '#7a6a4c', 0.95)
    t, ns, ln, b = nodes(m)
    g = ns.new('ShaderNodeNewGeometry')
    n1 = ns.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 2.2
    n1.inputs['Detail'].default_value = 8
    ln.new(g.outputs['Position'], n1.inputs['Vector'])
    cr = ns.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color, cr.color_ramp.elements[1].color = lin('#6b5a3c'), lin('#a8966e')
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.35, 0.68
    ln.new(n1.outputs[0], cr.inputs[0])
    ln.new(cr.outputs[0], b.inputs['Base Color'])
    n2 = ns.new('ShaderNodeTexVoronoi')
    n2.inputs['Scale'].default_value = 34
    ln.new(g.outputs['Position'], n2.inputs['Vector'])
    bp = ns.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.6
    bp.inputs['Distance'].default_value = 0.01
    ln.new(n2.outputs['Distance'], bp.inputs['Height'])
    ln.new(bp.outputs[0], b.inputs['Normal'])
    grid_mesh('ground', np.linspace(-9, 9, 260), np.linspace(-5.4, 7, 190), f, m)
    # stones
    ms = [mat('st%d' % i, c, 0.85) for i, c in enumerate(['#8d8576', '#a59c8a', '#6f6a62', '#b9ad96', '#7d7060'])]
    srcs = []
    for i, k in enumerate(ms):
        o = ball('stone', (0, 0, -50), 1, k, (1, 1, 1), 10)
        for v in o.data.vertices:
            v.co *= 0.75 + 0.5 * float(vnoise(v.co.x * 1.7 + i * 3, v.co.y * 1.7 + v.co.z, i))
            v.co.z *= 0.6
        srcs.append(o)
    pts = [[] for _ in srcs]
    for _ in range(1500):
        x, y = rnd.uniform(-3.4, 3.4), rnd.uniform(-3.4, 0.2)
        sz = 0.008 + 0.03 * rnd.random() ** 3
        pts[rnd.integers(5)].append(((x, y, float(f(np.array(x), np.array(y))) + sz * 0.2), (0, 0, rnd.random() * 6), sz))
    for s_, p in zip(srcs, pts):
        scatter('stone', s_, p)
    # grass, in tufts: blades of three quads, bent
    gm = []
    for c in ('#7d8a3c', '#9a9a4a', '#b8a75a', '#6b7a34'):
        gm.append(leaf_mat(c))
    tufts = []
    for m_ in gm:
        for _ in range(2):
            v, fc = [], []
            for _ in range(26):
                a, r, h, w = rnd.random() * math.tau, rnd.random() * 0.055, 0.05 + 0.1 * rnd.random(), 0.0035
                bx, by, la, ln_ = math.cos(a) * r, math.sin(a) * r, rnd.random() * math.tau, 0.02 + 0.05 * rnd.random()
                px, py = -math.sin(la) * w, math.cos(la) * w
                i0 = len(v)
                for k in range(4):
                    q = k / 3
                    ox, oy = math.cos(la) * ln_ * q * q, math.sin(la) * ln_ * q * q
                    ww = 1 - q * 0.9
                    v += [(bx + ox - px * ww, by + oy - py * ww, h * q), (bx + ox + px * ww, by + oy + py * ww, h * q)]
                fc += [(i0 + 2 * k, i0 + 2 * k + 1, i0 + 2 * k + 3, i0 + 2 * k + 2) for k in range(3)]
            tufts.append(mesh('tuft', [(a, b_, c - 60) for a, b_, c in v], fc, m_))
            for vv in tufts[-1].data.vertices:
                vv.co.z += 60
            tufts[-1].location = (0, 0, -60)
    pts = [[] for _ in tufts]
    N = 5200 if not DRAFT else 2600
    for _ in range(N):
        x, y = rnd.uniform(-5, 5), rnd.uniform(-2.6, 4.2)
        dens = float(fbm(np.array(x * 1.1), np.array(y * 1.1), 9)) + 0.28 * min(1, max(-1.4, (y + 0.2) / 0.8))
        if dens < 0.42 + 0.2 * rnd.random():
            continue
        pts[rnd.integers(len(tufts))].append(((x, y, float(f(np.array(x), np.array(y))) - 0.004), (rnd.uniform(-.15, .15), rnd.uniform(-.15, .15), rnd.random() * 6), rnd.uniform(0.7, 1.35)))
    for s_, p in zip(tufts, pts):
        scatter('tuft', s_, p)
    # fallen leaves
    for c in LEAVES[:5]:
        lf = maple_leaf(leaf_mat(c))
        lf.location = (0, 0, -60)
        p = []
        for _ in range(34):
            x, y = rnd.uniform(-3.2, 3.2), rnd.uniform(-3.0, 1.6)
            p.append(((x, y, float(f(np.array(x), np.array(y))) + 0.012), (rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), rnd.random() * 6), rnd.uniform(0.022, 0.036)))
        scatter('fallen', lf, p)
    # a post-and-rope rail at the water's edge
    wd, rp = mat('post', '#6a5440', 0.85), mat('rope', '#cbb78c', 0.9)
    prev = None
    for x in np.arange(-7.5, 8, 1.5):
        z = float(f(np.array(x), np.array(3.1)))
        bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.055, depth=0.75, location=(x, 3.1, z + 0.3))
        bpy.context.object.data.materials.append(wd)
        for q in bpy.context.object.data.polygons:
            q.use_smooth = len(q.vertices) == 4
        top = Vector((x, 3.1, z + 0.58))
        if prev:
            mid = (prev + top) / 2 - Vector((0, 0, 0.13))
            tri_tube('rope', [prev, mid, top], [0.016] * 3, rp)
        prev = top


def swan_boat(at, k):
    """the lake's pedal boat, a swan"""
    w, o_, d = mat('swan', '#f3f2ee', 0.35), mat('beak', '#e8862a', 0.4), mat('dark', '#1a1a1e', 0.4)
    A = Vector(at)
    ball('hull', A + Vector((0, 0, 0.5 * k)), 1, w, (2.3 * k, 1.15 * k, 0.8 * k))
    ball('tail', A + Vector((-2.0 * k, 0, 1.0 * k)), 0.6 * k, w, (1.2, 0.9, 0.8))
    tri_tube('neck', [A + Vector(q) * k for q in ((1.6, 0, 0.8), (2.35, 0, 1.7), (1.9, 0, 2.7), (2.15, 0, 3.45))], [0.42 * k, 0.3 * k, 0.24 * k, 0.26 * k], w)
    ball('head', A + Vector((2.35, 0, 3.55)) * k, 0.4 * k, w, (1.25, 0.95, 0.95))
    tri_tube('beak', [A + Vector(q) * k for q in ((2.7, 0, 3.5), (3.0, 0, 3.42), (3.3, 0, 3.32))], [0.17 * k, 0.12 * k, 0.03 * k], o_)
    ball('eye', A + Vector((2.55, -0.36, 3.65)) * k, 0.06 * k, d)
    for x in (-0.9, 0.9):
        for y in (-0.8, 0.8):
            tri_tube('pole', [A + Vector((x, y, 0.9)) * k, A + Vector((x, y, 1.6)) * k, A + Vector((x, y, 2.3)) * k], [0.04 * k] * 3, w)
    ball('roof', A + Vector((0, 0, 2.3)) * k, 1, mat('roof', '#d8e6ee', 0.5), (1.4 * k, 1.1 * k, 0.16 * k))


def maples(rnd):
    """a maple by them on the right, its boughs over the picture's corner; one leaf on the wind"""
    bark = mat('bark', '#4a3a30', 0.95)
    T0 = Vector((3.35, 1.7, 0.1))
    ends = []

    def limb(a, d, L, r, n):
        b = a + d * L
        mid = (a + b) / 2 + Vector((rnd.uniform(-.1, .1), rnd.uniform(-.1, .1), rnd.uniform(-.02, .1))) * L
        tri_tube('limb', [a, mid, b], [r, r * 0.82, r * 0.62], bark, 8)
        if n == 0:
            ends.append((mid, b))
            return
        for _ in range(3 if n > 1 else 4):
            e = (d + Vector((rnd.uniform(-1, 0.75), rnd.uniform(-.8, .6), rnd.uniform(-.35, .55)))).normalized()
            limb(b if rnd.random() < 0.7 else mid, e, L * rnd.uniform(0.58, 0.8), r * 0.58, n - 1)
    limb(T0, Vector((-0.08, 0, 1)).normalized(), 1.35, 0.13, 0)
    limb(T0 + Vector((-0.1, 0, 1.3)), Vector((-0.62, -0.1, 0.72)).normalized(), 0.95, 0.08, 3)
    limb(T0 + Vector((-0.1, 0, 1.25)), Vector((0.2, -0.25, 0.9)).normalized(), 0.95, 0.08, 3)
    lf = [maple_leaf(leaf_mat(c)) for c in ('#c93a1c', '#db5a1e', '#e2812a', '#b92a1c', '#e09a2c')]
    for o in lf:
        o.location = (0, 0, -60)
    pts = [[] for _ in lf]
    per = 26 if not DRAFT else 12
    for a, b in ends:
        for _ in range(per):
            q = a.lerp(b, rnd.random() * 1.15) + Vector((rnd.normal(0, .12), rnd.normal(0, .12), rnd.normal(-.03, .09)))
            pts[rnd.integers(5) if rnd.random() < 0.5 else 0].append((q, (rnd.uniform(-.9, .9), rnd.uniform(-.9, .9), rnd.random() * 6), rnd.uniform(0.034, 0.06)))
    # (blown off, a few in the air)
    for q in ((-1.75, -0.9, 1.62), (-0.95, 0.6, 1.95), (1.62, -0.7, 1.72), (2.2, -1.2, 1.2), (-2.3, 0.4, 1.35)):
        pts[rnd.integers(5)].append((q, (rnd.random() * 6, rnd.random() * 6, rnd.random() * 6), 0.045))
    for o, p in zip(lf, pts):
        scatter('leaf', o, p)


def board_picture(path, text, w=660, h=236):
    """the trip's sign: a slip of board, brushed"""
    img = np.ones((h, w, 3), np.float32) * np.array([0.93, 0.87, 0.74], np.float32)
    Y, X = np.mgrid[0:h, 0:w]
    img *= (1 + 0.09 * (vnoise(X / 90, Y / 5.0, 4) - 0.5) + 0.05 * (vnoise(X / 30, Y / 2.0, 5) - 0.5))[..., None]
    H, S = Hand(8, uneven=0.07, slant=0.03, join=0.25), Sheet(img)
    H.write(S, text, w * 0.182, h * 0.5, w * 0.2, 'brush', w=1.12)
    write_png(path, img[::1])
    return path


def group(rnd):
    """them all, bunched up as friends bunch up for a picture, no two doing the same"""
    # the back row, up on the bank
    # (二廚 with his arm round the young cook's shoulder; she's laughing, caught with her eyes shut)
    crew('chef', None, 'happy', skin='#eac39c', hair='#2b1d14').pose((-1.0, 0.5, 0.36), turn=8, lean=(2, 3), head=(2, 5, 4), left=(-0.3, 0.27, 0.14), right=(0.63, 0.56, -0.06), rturn=(0, 0, -60), size=1.02)
    crew('chefF', None, 'laugh', skin='#f6dcc0', hair='#4a3020').pose((-0.1, 0.56, 0.28), turn=-2, lean=(-3, -5), head=(-6, -5, -8), left=(-0.14, 0.47, 0.3), lturn=(-70, 30, 0), right=(0.33, 0.24, 0.1), size=0.99)
    # (the young server off the ground, both fists up)
    crew('server', None, 'laugh', skin='#eac39c', hair='#3a2a20').pose((0.76, 0.66, 0.5), turn=-3, lean=(-4, 4), head=(-8, 4, 6), left=(-0.4, 0.98, 0.1), right=(0.46, 1.02, 0.06), lturn=(0, 0, 14), rturn=(0, 0, -14), size=0.99)
    # (the manager, straight-backed, a hand in his sleeve, blinking just then)
    crew('manager', None, 'blink', skin='#e2b48a', hair='#1c1c22').pose((1.6, 0.5, 0.3), turn=-14, lean=(0, -2), head=(2, -7, -3), left=(-0.1, 0.36, 0.3), lturn=(-80, 40, 0), right=(0.09, 0.32, 0.32), rturn=(-80, -40, 0), size=1.03)
    # the front row, down on the gravel
    # (the old stock keeper, down on his heels, a peace sign held out)
    p = crew('stock', None, 'proud', skin='#e2b48a', hair='#a9a49c', glasses=True)
    p.pose((-1.34, -0.2, -0.1), turn=14, lean=(6, 4), head=(-4, 8, 9), left=(-0.36, 0.52, 0.3), lkind='peace', lturn=(0, 0, 8), right=(0.24, 0.26, 0.28), rturn=(-60, 0, 0), size=0.97)
    # (the owner in the middle with the trip's sign, laughing)
    b = boss('laugh')
    b.pose((-0.5, -0.32, -0.02), turn=3, lean=(-2, -2), head=(-3, 2, -4), left=(-0.335, 0.33, 0.33), right=(0.335, 0.27, 0.33), lturn=(-40, 0, 0), rturn=(-40, 0, 0), size=1.06)
    bd = mat('sign', '#ffffff', 0.7)
    t, ns, ln, bb = nodes(bd)
    im = ns.new('ShaderNodeTexImage')
    im.image = load_image(board_picture(os.path.join(WORK, 'sign_zh.png'), '員工旅遊'))
    ln.new(im.outputs[0], bb.inputs[0])
    W, H, D = 0.66, 0.235, 0.012
    v = [(-W / 2, 0, -H / 2), (W / 2, 0, -H / 2), (W / 2, 0, H / 2), (-W / 2, 0, H / 2), (-W / 2, D, -H / 2), (W / 2, D, -H / 2), (W / 2, D, H / 2), (-W / 2, D, H / 2)]
    f = [(0, 1, 2, 3), (1, 5, 6, 2), (5, 4, 7, 6), (4, 0, 3, 7), (3, 2, 6, 7), (4, 5, 1, 0)]
    uv = [(0, 0), (1, 0), (1, 1), (0, 1)] + [(0.02, 0.02)] * 20
    o = mesh('sign', v, f, bd, smooth=False, uvs=uv)
    SIGN.update(im=im, o=o)
    o.matrix_world = b.M @ Matrix.Translation((0, -0.335, 0.3)) @ Matrix.Rotation(math.radians(-9), 4, 'X') @ Matrix.Rotation(math.radians(-3), 4, 'Y')
    # (the young waitress crouched beside him, both hands up, her hair and a sleeve taken by the wind)
    w = crew('serverF', None, 'happy', skin='#f3d2b0', hair='#5a3a2a')
    w.pose((0.36, -0.3, -0.12), turn=-3, lean=(3, 3), head=(-2, -4, 8), left=(-0.3, 0.62, 0.27), lkind='peace', lturn=(0, 0, 16), right=(0.35, 0.6, 0.25), rkind='peace', rturn=(0, 0, -14), size=0.96)
    # (the cashier leant in from the end, a hand holding her hair back)
    c = crew('serverF', ('female', 2), 'shy', skin='#f6dcc0', hair='#2b1d14')
    c.pose((1.14, -0.16, -0.05), turn=-13, lean=(3, -9), head=(-2, -10, -10), left=(-0.12, 0.33, 0.31), lturn=(-70, 20, 0), right=(0.4, 0.56, 0.24), rturn=(0, 0, -16), rkind='peace', size=0.98)
    # hair on the wind: strands off their temples and their buns, all blown to the picture's right
    for who, col, starts in ((w, '#5a3a2a', ((0.12, 1.05, 0.0),)), (c, '#2b1d14', ((0.26, 0.92, 0.04), (0.27, 0.86, 0.0), (0.02, 1.08, 0.0), (0.24, 0.98, 0.0)))):
        hm = mat('wisp', col, 0.45)
        for j, s0 in enumerate(starts):
            for q in range(5):
                a = who.N @ P(*s0) + Vector((rnd.normal(0, .012), rnd.normal(0, .012), rnd.normal(0, .012)))
                L = 0.13 + 0.1 * rnd.random()
                u = Vector((1, -0.15 + 0.3 * rnd.random(), 0.12 + 0.3 * rnd.random()))
                tri_tube('wisp', [a, a + u * L * 0.4 + Vector((0, 0, 0.022)), a + u * L * 0.75, a + u * L + Vector((0, 0, -0.03 + 0.05 * rnd.random()))], [0.0045, 0.004, 0.0028, 0.0008], hm, 4)


SIGN = {}


# ---- the shop itself behind them
SHOP_SIZE = 1.64
NIGHT = '#1a2440'


def shop(sky=NIGHT, sky_k=0.25, hide=(), only=None):
    """the game's room as it stands (its own pictures and shapes), its walls' light its lamps'"""
    p = os.path.join(WORK, 'shop.blend')
    if not os.path.exists(p):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(WORK, 'shop.glb'))
        bpy.data.libraries.write(p, set(bpy.data.objects) - before, fake_user=True)
        for o in set(bpy.data.objects) - before:
            bpy.data.objects.remove(o, do_unlink=True)
    with bpy.data.libraries.load(p) as (src, dst):
        dst.objects = src.objects
    root = None
    for o in dst.objects:
        if o is None:
            continue
        if o.type in ('CAMERA', 'LIGHT') or o.name.startswith('contact-') or o.name.startswith('Icosphere'):
            continue
        bpy.context.scene.collection.objects.link(o)
        if o.parent is None and o.children:
            root = o
    out = {}
    for c in root.children:
        out[c.name] = c
        gone = any(h in c.name for h in hide)
        if gone:
            for q in [c] + list(c.children_recursive):
                q.hide_render = True
                q.hide_viewport = True
    for m in bpy.data.materials:
        if m.use_nodes and m.node_tree and 'Principled BSDF' in m.node_tree.nodes:
            b = m.node_tree.nodes['Principled BSDF']
            if not b.inputs['Roughness'].links and b.inputs['Roughness'].default_value > 0.9:
                b.inputs['Roughness'].default_value = 0.62
    w = bpy.context.scene.world.node_tree.nodes['Background']
    w.inputs[0].default_value, w.inputs[1].default_value = lin(sky), sky_k
    bpy.context.view_layer.update()
    return out


def glow(piece, col, k, warm=False):
    """a lantern lit: its paper gives light, its own picture's colours (`warm`: all of it through `col`, as the flame's behind it)"""
    for q in [piece] + list(piece.children_recursive):
        if q.type != 'MESH':
            continue
        for i, sl in enumerate(q.material_slots):
            if not sl.material or not sl.material.use_nodes:
                continue
            m = sl.material.copy()
            b = nodes(m)[3]
            if not b:
                continue
            c = b.inputs['Base Color']
            if c.links and warm:
                mx = m.node_tree.nodes.new('ShaderNodeMix')
                mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
                mx.inputs['Factor'].default_value, mx.inputs['B'].default_value = 1, lin(col)
                m.node_tree.links.new(c.links[0].from_socket, mx.inputs['A'])
                m.node_tree.links.new(mx.outputs['Result'], b.inputs['Emission Color'])
                m.node_tree.links.new(mx.outputs['Result'], c)
            elif c.links:
                m.node_tree.links.new(c.links[0].from_socket, b.inputs['Emission Color'])
            else:
                b.inputs['Emission Color'].default_value = lin(col)
            b.inputs['Emission Strength'].default_value = k
            sl.material = m


def flower_stand(at, turn, banner, seed, colours=('#d8262c', '#f3a7b8', '#fdfbf2', '#f2c12e', '#e86a92', '#c23a7a')):
    """a shop's opening: a stand of flowers on three legs, a ring of them round a board, a slip with who it's from"""
    rnd = np.random.default_rng(seed)
    M = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
    wood, leaf = mat('leg', '#c9a873', 0.7), mat('green', '#3f6b34', 0.7)
    for x in (-0.3, 0, 0.3):
        tri_tube('leg', [M @ Vector((x * 1.25, 0.28 if x == 0 else 0, 0)), M @ Vector((x * 0.8, 0.1, 0.8)), M @ Vector((x * 0.4, 0.05, 1.55))], [0.02] * 3, wood)
    cols = [mat('fl%d' % i, c, 0.6) for i, c in enumerate(colours)]
    src = []
    for m in cols:
        v, f = [(0, 0, 0.35)], []
        n = 9
        for ring, (rr, z) in enumerate(((0.62, 0.3), (1.0, 0.05))):
            for i in range(n * 2):
                k = 1 if i % 2 else 0.72
                a = math.pi * i / n + ring * 0.2
                v.append((math.cos(a) * rr * k, math.sin(a) * rr * k, z + (0.12 if i % 2 else 0)))
        N = n * 2
        f += [(0, 1 + i, 1 + (i + 1) % N) for i in range(N)]
        f += [(1 + i, 1 + N + i, 1 + N + (i + 1) % N, 1 + (i + 1) % N) for i in range(N)]
        o = mesh('flower', v, f, m)
        o.location = (0, 0, -80)
        src.append(o)
    gr = ball('leafy', (0, 0, -80), 1, leaf, (1, 1, 1), 8)
    pts, gp = [[] for _ in src], []
    for i in range(170):
        a, q = i * 2.39996, math.sqrt((i + 0.5) / 170)
        x, z = math.cos(a) * q * 0.52, math.sin(a) * q * 0.52
        d = 0.16 * math.sqrt(max(0, 1 - q * q * 0.9))
        ring = 0 if q < 0.33 else 1 if q < 0.55 else 2 if q < 0.78 else 3
        k = [3, 2, 1, 0][ring] if rnd.random() < 0.8 else rnd.integers(6)
        at_ = M @ Vector((x, -0.04 - d, 1.42 + z))
        pts[k].append((at_, (M.to_3x3() @ Matrix.Rotation(math.radians(90), 3, 'X')).to_euler(), 0.052 + 0.016 * rnd.random()))
        gp.append((M @ Vector((x * 1.08, 0.02 - d * 0.7, 1.42 + z * 1.08)), (0, 0, 0), 0.06))
    for o, p in zip(src, pts):
        scatter('flower', o, p)
    scatter('leafy', gr, gp)
    # (its slip: red on white, brushed down it)
    h, w = 600, 192
    img = np.ones((h, w, 3), np.float32) * 0.96
    img[:28] = img[-28:] = np.array([0.78, 0.1, 0.1])
    line(Sheet(img), banner, w / 2, 128, 132, brush(2.3, col=(0.75, 0.07, 0.07)), seed=seed + 11, gap=1.28, rise=0.03)
    path = os.path.join(WORK, 'slip%d.png' % seed)
    write_png(path, img)
    pm = mat('slip', '#ffffff', 0.7)
    t, ns, ln, b = nodes(pm)
    im = ns.new('ShaderNodeTexImage')
    im.image = load_image(path)
    ln.new(im.outputs[0], b.inputs[0])
    o = mesh('slip', [(-0.13, -0.12, 0.05), (0.13, -0.12, 0.05), (0.13, -0.1, 0.86), (-0.13, -0.1, 0.86)], [(0, 1, 2, 3)], pm, uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
    o.matrix_world = M


def street(wall=True):
    """the lane before the shop at night: a wall where the game's room is cut away, wet asphalt, the dark over it"""
    if wall:
        m = mat('plaster', '#b09a78', 0.9)
        mesh('wall', [(9.02, -7, -1.9), (9.02, 3.14, -1.9), (9.02, 3.14, 4.6), (9.02, -7, 4.6)], [(0, 1, 2, 3)], m)
        mesh('wall2', [(8.7, 6.55, -1.9), (8.7, 14, -1.9), (8.7, 14, 4.6), (8.7, 6.55, 4.6)], [(0, 1, 2, 3)], mat('plaster2', '#4a4038', 0.9))
        for y in np.arange(-6.8, 3, 0.62):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(9.06, y, -1.0), scale=(0.05, 0.56, 1.9))
            bpy.context.object.data.materials.append(mat('board', '#3a2618', 0.7))
    g = mat('asphalt', '#23242a', 0.32)
    t, ns, ln, b = nodes(g)
    geo, no, mr = ns.new('ShaderNodeNewGeometry'), ns.new('ShaderNodeTexNoise'), ns.new('ShaderNodeMapRange')
    no.inputs['Scale'].default_value, no.inputs['Detail'].default_value = 0.9, 6
    ln.new(geo.outputs['Position'], no.inputs['Vector'])
    ln.new(no.outputs[0], mr.inputs['Value'])
    mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value, mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = 0.42, 0.6, 0.12, 0.6
    ln.new(mr.outputs[0], b.inputs['Roughness'])
    mesh('road', [(9.2, -30, -1.9), (60, -30, -1.9), (60, 40, -1.9), (9.2, 40, -1.9)], [(0, 1, 2, 3)], g, smooth=False)


def facing(deg):
    """a figure's turn to face that way (0: along +x, out of the shop's door; 90: along +y)"""
    return 90 + deg


OUT_HIDE = ('門口綠竹2',)


def front_lit(k=1.0):
    """the door's lanterns lit, the room warm behind the door's paper"""
    light('POINT', (10.0, 4.85, 2.35), '#ffb870', 150 * k, 0.18)
    light('POINT', (9.65, 4.85, 1.55), '#ffc890', 26 * k, 0.12)
    light('AREA', (7.4, 4.86, 1.0), '#ffb060', 330 * k, 1.8, to=(9, 4.86, 0.4))
    light('POINT', (9.68, 3.18, -0.35), '#ffa850', 16 * k, 0.08)


def box(name, M, lo, hi, m, uvs=None):
    """a block from corner to corner, its front the side toward -y"""
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)]
    o = mesh(name, v, [(0, 1, 2, 3), (1, 5, 6, 2), (5, 4, 7, 6), (4, 0, 3, 7), (3, 2, 6, 7), (4, 5, 1, 0)], m, smooth=False, uvs=[(0, 0), (1, 0), (1, 1), (0, 1)] + [(0.01, 0.01)] * 20 if uvs else None)
    o.matrix_world = M
    return o


def chalked(path, w=600, h=780):
    """the opening's board: 本日開店 (it says the same in Chinese and in Japanese), a fish and a few flowers under it"""
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    img = np.ones((h, w, 3), np.float32) * np.array([0.150, 0.190, 0.170], np.float32)
    img *= (0.82 + 0.42 * fbm(X / 170, Y / 150, 5) + 0.12 * vnoise(X / 5, Y / 5, 6))[..., None]
    S = Sheet(img)
    chalk = lambda w_, col=(0.96, 0.95, 0.90): Nib(w_, col, 'ink', dry=0.34, thin=0.12, hairs=22, soft=1.3, pool=0)
    line(S, '本日', 178, 176, 226, chalk(23), seed=4, down=False, gap=1.08, rise=0.05)
    line(S, '開店', 178, 422, 238, chalk(24), seed=8, down=False, gap=1.03, rise=0.05)
    autograph(S, ['0,0 40,-24 92,-22 128,-2 160,-26! 156,2 164,30! 128,10 92,30 40,30 0,0', '40,-22*.7 50,2 41,28*.7', '70,-6*.7 82,16*.7', '90,-8*.7 102,16*.7'], 178, 656, 1.5, chalk(9, (1.0, 0.86, 0.52)), 1.0, seed=3, tilt=-0.04, unit=26, lean=0.15, ends=(2, 6))
    pink = chalk(9, (1.0, 0.66, 0.70))
    for cx, cy, r in ((86, 650, 27), (520, 640, 30), (470, 712, 17)):
        for i in range(5):
            a = i * math.tau / 5 - 1.4
            ux, uy = math.cos(a), math.sin(a)
            autograph(S, ['%.1f,%.1f %.1f,%.1f %.1f,%.1f %.1f,%.1f' % (ux * r * 0.3, uy * r * 0.3, ux * r - uy * r * 0.36, uy * r + ux * r * 0.36, ux * r + uy * r * 0.36, uy * r - ux * r * 0.36, ux * r * 0.3, uy * r * 0.3)], cx, cy, 1.0, pink, 1.0, seed=i, unit=12)
    write_png(path, np.clip(img, 0, 1))
    return path


def easel(at, turn):
    """a little folding board out on the gravel, chalked for the day"""
    M = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
    wood, face = mat('easel', '#8a5a34', 0.6), mat('slate', '#ffffff', 0.92)
    t, ns, ln, b = nodes(face)
    im = ns.new('ShaderNodeTexImage')
    im.image = load_image(chalked(os.path.join(WORK, 'board_open.png')))
    ln.new(im.outputs[0], b.inputs[0])
    w, h, z0, r = 0.37, 0.96, 0.13, 0.045
    for back in (0, 1):
        F = M @ Matrix.Translation((0, 0.50 * back, 0)) @ Matrix.Rotation(math.radians(-13 if not back else 13), 4, 'X')
        box('slate', F, (-w, 0.004, z0), (w, 0.026, z0 + h), face if not back else wood, uvs=True)
        for sx in (-1, 1):
            box('stile', F, (sx * w - r, -0.016, 0), (sx * w + r, 0.04, z0 + h + 0.05), wood)
        for z in (z0, z0 + h):
            box('rail', F, (-w, -0.013, z - r), (w, 0.037, z + r), wood)


def calico(at, turn, size=2.0):
    """the calico off the lane, sat: her forepaws on the ground at `at`"""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, 'strayCat.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE')
    body = next(o for o in new if o.type == 'MESH' and base(o) == 'Cat')
    # (her coat: the third of the four on its picture)
    for d in body.data.uv_layers[0].data:
        d.uv = (d.uv[0] * 0.5, d.uv[1] * 0.5)
    cat_pose(arm, CAT_SIT)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    e = body.evaluated_get(dg)
    # (her forepaws' foot, not her tail's)
    low = min(p.z for p in (e.matrix_world @ v.co for v in e.to_mesh().vertices) if p.y < -0.05)
    arm.matrix_world = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Scale(size, 4) @ Matrix.Translation((0, 0, -low)) @ arm.matrix_world


def dusk(k):
    """the sky over the lane as the lamps come on: the last of the sun low down, blue over it"""
    t = bpy.context.scene.world.node_tree
    co, se, ra = [t.nodes.new('ShaderNode' + n) for n in ('TexCoord', 'SeparateXYZ', 'ValToRGB')]
    t.links.new(co.outputs['Generated'], se.inputs[0])
    t.links.new(se.outputs['Z'], ra.inputs['Fac'])
    r = ra.color_ramp
    r.elements[0].position, r.elements[0].color = 0.0, lin('#ffb98a')
    r.elements[1].position, r.elements[1].color = 1.0, lin('#33457c')
    for p, c in ((0.36, '#f7ab8a'), (0.50, '#c79bb4'), (0.64, '#7488bd')):
        r.elements.new(p).color = lin(c)
    b = t.nodes['Background']
    t.links.new(ra.outputs[0], b.inputs[0])
    # (seen half as bright again as it lights: the lens has it, the lane's own lamps do the lighting)
    lp, su = t.nodes.new('ShaderNodeLightPath'), t.nodes.new('ShaderNodeMath')
    su.operation, su.inputs[1].default_value, su.inputs[2].default_value = 'MULTIPLY_ADD', k * 0.7, k
    t.links.new(lp.outputs['Is Camera Ray'], su.inputs[0])
    t.links.new(su.outputs[0], b.inputs[1])


def lane():
    """what stands either side of the front in the lane: a garden wall, plastered, with a board foot and a coping of tiles; the house next door's boards; two roofs past them, a window or two lit"""
    at = Matrix.Identity(4)
    plaster, dark, tile, side = mat('plaster', '#c2ab86', 0.92), mat('dado', '#4a2f1d', 0.7), mat('tile', '#3b4048', 0.45), mat('siding', '#3d2c22', 0.75)
    box('wall', at, (8.7, -7, -2.6), (9.02, 3.1, 0.95), plaster)
    for y in np.arange(-6.8, 3.0, 0.42):
        box('dado', at, (9.02, y, -1.86), (9.06, y + 0.39, -0.55), dark)
    box('dadotop', at, (9.02, -7, -0.55), (9.09, 3.1, -0.48), dark)
    box('house', at, (8.4, 6.58, -2.6), (8.72, 14, 2.75), side)
    for y in np.arange(6.6, 14, 0.36):
        box('batten', at, (8.72, y, -2.6), (8.765, y + 0.05, 2.75), dark)
    for y0, y1, x, z in ((-7, 3.1, 8.86, 0.95), (6.56, 14, 8.56, 2.75)):
        box('coping', at, (x - 0.3, y0, z), (x + 0.34, y1, z + 0.06), tile)
        for y in np.arange(y0 + 0.1, y1, 0.24):
            tri_tube('tile', [(x - 0.28, y, z + 0.17), (x + 0.38, y, z + 0.055)], [0.062, 0.062], tile, 8)
        tri_tube('ridge', [(x - 0.2, y0, z + 0.2), (x - 0.2, y1, z + 0.2)], [0.085, 0.085], tile, 10)
    far, pane, bar = mat('far', '#4c5270', 0.95), mat('lit', '#1a1008', 0.9, Emission_Color=lin('#ff9a3c'), Emission_Strength=1.1), mat('bar', '#2a1c14', 0.8)
    for y0, y1, x, z in ((-3.4, 1.9, 5.2, 3.05), (8.6, 13.5, 5.0, 4.5)):
        box('far', at, (x - 3, y0, -1.9), (x, y1, z), far)
        e, m = 0.32, (y1 - y0) * 0.24
        v = [(x + e, y0 - e, z - 0.02), (x + e, y1 + e, z - 0.02), (x - 3, y1 + e, z - 0.02), (x - 3, y0 - e, z - 0.02), (x - 1.3, y0 + m, z + 0.95), (x - 1.3, y1 - m, z + 0.95)]
        mesh('farroof', v, [(0, 1, 5, 4), (1, 2, 5), (3, 0, 4), (2, 3, 4, 5), (3, 2, 1, 0)], tile, smooth=False)
        for y in (y0 + (y1 - y0) * 0.78, y0 + (y1 - y0) * 0.36):
            box('farwin', at, (x, y - 0.36, z - 0.80), (x + 0.02, y + 0.36, z - 0.30), pane)
            for dy in (-0.36, -0.12, 0.12, 0.36):
                box('farbar', at, (x + 0.02, y + dy - 0.02, z - 0.82), (x + 0.04, y + dy + 0.02, z - 0.28), bar)
            box('farbar', at, (x + 0.02, y - 0.38, z - 0.57), (x + 0.04, y + 0.38, z - 0.53), bar)


def opening():
    """開店紀念 (item 2034, 2036): the first evening. The owner before his new door with his arms wide, the noren out, every lantern lit, the flowers his friends sent either side, the day's board chalked,
    and the cat who'd come to see. Taken from across the lane; both the big print by the way in and the small one are this"""
    fresh(1024, 764, 150)
    sh = shop('#8f9cc0', 0.5, hide=('門口菜單看板',))
    # (nothing indoors is seen past the shut door: left out, the picture's quicker)
    for n, c in sh.items():
        q = [o for o in [c] + list(c.children_recursive) if o.type == 'MESH']
        if q and max((o.matrix_world @ Vector(v)).x for o in q for v in o.bound_box) < 8.6:
            for o in q:
                o.hide_render = o.hide_viewport = True
    # (the lane's own wet stones, not the bare ground the game's room stands on)
    for q in list(sh['店面'].children_recursive):
        if base(q).startswith('shop-ground') or base(q) == 'shop-tufts':
            q.hide_render = q.hide_viewport = True
    dusk(0.5)
    street(wall=False)
    lane()
    # (the noren out before the door as it hangs when the shop's open, its face to the lane)
    n = sh['門簾']
    n.matrix_world = Matrix.Translation((9.17, 4.86, 0.40)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Translation(-n.matrix_world.translation) @ n.matrix_world
    front_lit(1.0)
    for q in sh['魚燈'].children_recursive:
        if q.type == 'MESH':
            top = base(q) == 'FishLanternTopPaper'
            glow(q, '#ffc864', 1.0 if top else 0.6, warm=top)
    for q in list(sh['門面'].children_recursive) + list(sh['石燈籠'].children_recursive):
        if q.type == 'MESH' and (base(q) == 'FacadeLanternPapers' or base(q) == '石燈籠'):
            glow(q, '#ffd07a', 1.6, warm=True)
    light('POINT', (9.95, 3.18, -0.27), '#ffa850', 9, 0.06)
    # (the last of the light down the lane, and a lamp across it)
    light('SUN', (20, 0, 20), '#ff9f6a', 0.9, 0.2, to=(0, 9, 9))
    light('AREA', (15.6, 3.0, 2.2), '#ffe4c4', 300, 1.4, to=(10.6, 4.9, -0.8))
    light('AREA', (15.0, 8.4, 1.4), '#ffd2a0', 80, 1.6, to=(10.4, 5.2, -0.9))
    gay = ('#f0b428', '#fbe08a', '#fdfbf2', '#e2622c', '#f6cf4a', '#8a4fa0')
    flower_stand((10.45, 2.45, -1.84), facing(14), '祝開店', 1)
    flower_stand((10.0, 1.10, -1.84), facing(16), '祝開店', 3, gay)
    flower_stand((10.5, 7.30, -1.84), facing(-14), '祝開店', 2)
    flower_stand((10.0, 8.62, -1.84), facing(-16), '祝開店', 4, gay)
    easel((11.0, 6.12, -1.9), facing(-13))
    calico((11.05, 3.95, -1.9), facing(12))
    b = boss('laugh')
    b.pose((10.62, 4.86, -1.82), turn=facing(0), lean=(-4, 0), head=(-5, 0, 4), left=(-0.47, 0.76, 0.16), right=(0.47, 0.80, 0.16), lturn=(0, 0, 24), rturn=(0, 0, -24), size=SHOP_SIZE)
    c = camera((15.4, 4.80, -0.72), (9, 4.86, -0.72), 26, focus=5.0, fstop=5.6)
    c.data.shift_y = 0.145
    shot('opening')


def celebrity():
    """a face off the television come in one night, his glasses on, an arm round the owner, who can't believe it: a flash, the noren behind them"""
    fresh(720, 520, 130)
    shop('#0a0d18', 0.2, hide=('收銀', '木質台座', '櫃檯招財貓', '員工旅遊'))
    c = guest('male', 2, 'happy', 'bandman_1', '#5a3420', keep=('Folk_hair_part',), shades=True)
    c.pose((7.3, 4.12, -1.1), turn=facing(180), lean=(-2, -4), head=(-3, 0, -6), left=(-0.62, 0.5, -0.03), lturn=(0, 0, 50), right=(0.33, 0.56, 0.28), rkind='peace', rturn=(0, 0, -10), size=SHOP_SIZE * 1.04)
    sunglasses(c)
    b = boss('surprised')
    b.pose((7.2, 5.06, -1.1), turn=facing(180), lean=(0, 4), head=(-2, 0, 6), left=(-0.17, 0.42, 0.29), right=(0.17, 0.42, 0.29), lturn=(-70, 30, 0), rturn=(-70, -30, 0), size=SHOP_SIZE)
    light('POINT', (4.5, 4.4, 0.72), '#fff6ea', 170, 0.03)
    light('POINT', (5, 3.4, 1.8), '#ffb878', 60, 0.3)
    light('AREA', (9.6, 4.86, 0.8), '#5a78c0', 60, 1.6, to=(8.9, 4.86, 0.6))
    camera((4.3, 4.52, 0.36), (8.6, 4.66, 0.06), 38, focus=2.85, fstop=3.2, roll=-1.2)
    shot('celebrity')


def sunglasses(p):
    m = mat('lens', '#08080a', 0.08)
    for s_ in (-1, 1):
        o = ball('lens', (0, 0, 0), 0.066, m, (1.12, 0.35, 0.92), 24)
        o.matrix_world = p.N @ Matrix.Translation(P(0.098 * s_, 0.835, 0.272)) @ Matrix.Rotation(math.radians(16 * s_), 4, 'Z') @ Matrix.Diagonal((1.12, 0.32, 0.9, 1))
        p.extra.append(tri_tube('arm', [p.N @ P(0.16 * s_, 0.85, 0.235), p.N @ P(0.26 * s_, 0.855, 0.12), p.N @ P(0.29 * s_, 0.83, -0.02)], [0.011 * SHOP_SIZE] * 3, m))
    tri_tube('bridge', [p.N @ P(-0.04, 0.85, 0.292), p.N @ P(0, 0.857, 0.3), p.N @ P(0.04, 0.85, 0.292)], [0.011 * SHOP_SIZE] * 3, m)


def polaroid():
    """小雨 with the owner, held out at arm's length: two faces and the bar behind"""
    fresh(520, 481, 130)
    sh = shop('#0a0d18', 0.2, hide=('招財貓',))
    lamps(sh)
    g = guest('female', 0, 'laugh', 'collegeStudent_1', '#4a2a1c', keep=('Folk_hair_long',))
    g.pose((1.25, 4.45, -0.94), turn=facing(90), lean=(-2, 5), head=(-5, 0, 8), left=(-0.31, 0.66, 0.26), lkind='peace', lturn=(0, 0, 12), right=(0.3, 0.3, 0.2), size=SHOP_SIZE)
    b = boss('happy')
    b.pose((0.27, 4.35, -0.94), turn=facing(90), lean=(-2, -5), head=(-4, 0, -8), right=(0.34, 0.64, 0.27), rkind='peace', rturn=(0, 0, -10), left=(-0.3, 0.3, 0.2), size=SHOP_SIZE)
    light('POINT', (0.95, 6.0, 0.95), '#fffaf2', 62, 0.05)
    camera((0.78, 5.96, 0.62), (0.77, 4.4, 0.38), 27, focus=1.42, fstop=3.0, roll=5)
    shot('polaroid')


def lamps(sh, k=1.0):
    """the bar's lanterns lit, their light on it"""
    for n, o in sh.items():
        if n.startswith('吊燈'):
            glow(o, '#ffdca0', 2.2 * k)
            c = [q for q in [o] + list(o.children_recursive) if q.type == 'MESH']
            at = sum((q.matrix_world @ (sum((Vector(v) for v in q.bound_box), Vector()) / 8) for q in c), Vector()) / len(c)
            light('POINT', (at.x, at.y, 1.42), '#ffd6a8', 46 * k, 0.16)
    light('POINT', (1.5, -1.5, 2.4), '#ffe2c0', 260 * k, 0.5)
    light('POINT', (-4.5, -2.5, 2.4), '#ffe2c0', 160 * k, 0.5)


def mug(at, tilt, turn):
    """a mug of draught, cold, its head running over"""
    M = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(tilt), 4, 'Y')
    def cyl(r, z0, z1, m, n=28, cap=True):
        v = [(math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r, z) for z in (z0, z1) for i in range(n)]
        f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        if cap:
            f += [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
        o = mesh('mug', v, f, m)
        o.data.set_sharp_from_angle(angle=0.8)
        o.matrix_world = M
        return o
    gl = mat('glass', '#ffffff', 0.02, Transmission_Weight=1.0, IOR=1.45)
    cyl(0.105, -0.13, 0.15, gl)
    cyl(0.094, -0.105, 0.09, mat('beer', '#e8960f', 0.05, Emission_Color=lin('#e8900a'), Emission_Strength=0.35))
    cyl(0.096, 0.09, 0.165, mat('foam', '#fff8ea', 0.8, Subsurface_Weight=0.4))
    for i in range(16):
        a, q = i * 2.4, math.sqrt(i / 16) * 0.075
        o = ball('foam', M @ Vector((math.cos(a) * q, math.sin(a) * q, 0.165)), 0.03, mat('foam', '#fffaf0', 0.8), (1, 1, 0.7), 10)
    tri_tube('handle', [M @ Vector(q) for q in ((0.1, 0, 0.1), (0.185, 0, 0.08), (0.19, 0, -0.06), (0.1, 0, -0.09))], [0.017] * 4, gl)


def toast():
    """a table of colleagues off work, their mugs up: taken from behind the counter by whoever was serving"""
    fresh(640, 378, 130)
    sh = shop('#0a0d18', 0.2, hide=('醬料吊架', '桌上垃圾桶', '酒台'))
    lamps(sh, 0.8)
    who = [('male', 0, 'laugh', 'salaryman_1', '#201a18', 'Folk_hair_part', 0.35, 3, 6), ('female', 0, 'happy', 'officeLady_2', '#3a241a', 'Folk_hair_bob', 1.4, 0, -3), ('male', 1, 'laugh', 'salaryman_3', '#2b1d14', 'Folk_hair_crop', 2.42, -4, -7)]
    for i, (k, n, e, fit, hair, style, x, tn, tl) in enumerate(who):
        g = guest(k, n, e, fit, hair, keep=(style,))
        # (each one's right hand up with it, to the middle)
        hx = [0.36, 0.02, -0.36][i]
        g.pose((x, 3.45, -0.5), turn=tn, lean=(4, tl * 0.6), head=(-3, tn, tl), **({'right': (hx, 0.47, 0.38)} if hx >= 0 else {'left': (hx, 0.47, 0.38)}), size=SHOP_SIZE)
        # (its handle in the hand)
        tw = [205, 270, -25][i]
        at = g.M @ P(hx, 0.5, 0.42)
        mug(at - Matrix.Rotation(math.radians(tw), 3, 'Z') @ Vector((0.175, 0, -0.03)), [-7, 0, -7][i], tw)
    light('POINT', (1.1, 1.5, 2.0), '#fff8ee', 150, 0.05)
    camera((1.38, 1.05, 1.7), (1.4, 3.5, 0.44), 32, focus=2.7, fstop=3.2, roll=-1.5)
    shot('toast')


def fish():
    """the mackerel as it's set down: over the plate from a chopstick's length"""
    fresh(520, 508, 130)
    sh = shop('#0a0d18', 0.2, hide=('醬料吊架', '桌上垃圾桶', '座位'))
    lamps(sh, 0.6)
    z, c = 0.0, Vector((1.4, 2.95, 0.0))

    def take(glb, name, M, drop=()):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, glb))
        new = [o for o in bpy.data.objects if o not in before]
        out = None
        for o in new:
            if o.type == 'MESH' and base(o) == name and out is None:
                out = o
        W = out.matrix_world.copy()
        out.parent = None
        out.data.transform(W)
        out.matrix_world = Matrix.Identity(4)
        if drop:
            bm = bmesh.new()
            bm.from_mesh(out.data)
            idx = [i for i, m in enumerate(out.data.materials) if m and m.name.split('.')[0] in drop]
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in idx], context='FACES')
            bm.to_mesh(out.data)
            bm.free()
        for o in new:
            if o is not out:
                bpy.data.objects.remove(o, do_unlink=True)
        for sm in out.material_slots:
            b = nodes(sm.material)[3]
            for lk in list(b.inputs['Metallic'].links):
                sm.material.node_tree.links.remove(lk)
            b.inputs['Metallic'].default_value = 0
        # laid flat: its longest way along x, its thinnest up, its middle at the origin
        P_ = np.array([v.co[:] for v in out.data.vertices])
        mid = (P_.max(0) + P_.min(0)) / 2
        if name in ('Mackerel',):
            q = P_ - P_.mean(0)
            _, _, vt = np.linalg.svd(q, full_matrices=False)
            R = Matrix([vt[0], vt[1], np.cross(vt[0], vt[1])])
            out.data.transform(Matrix.Translation(-Vector(P_.mean(0))))
            out.data.transform(R.to_4x4())
        else:
            out.data.transform(Matrix.Translation((-mid[0], -mid[1], -P_[:, 2].min())))
        out.matrix_world = M
        for f in out.data.polygons:
            f.use_smooth = True
        return out
    T = Matrix.Translation
    Rz = lambda d: Matrix.Rotation(math.radians(d), 4, 'Z')
    k = 1.75
    p = take('longPlate.glb', 'WidePlate', T(c) @ Rz(9) @ Matrix.Diagonal((k * 1.12, k * 1.05, k, 1)))
    s_ = take('garnish.glb', 'Sasa', T(c + Vector((0.0, -0.03, 0.028))) @ Rz(14) @ Matrix.Scale(1.0, 4))
    m = take('grilledFish.glb', 'Mackerel', Matrix.Identity(4), drop=('BambooSkewer',))
    ext = np.array([v.co[:] for v in m.data.vertices])
    L = ext[:, 0].max() - ext[:, 0].min()
    low = ext[:, 2].min()
    f_ = 0.62 / L
    m.matrix_world = T(c + Vector((0.02, -0.05, 0.045 - low * f_))) @ Rz(192) @ Matrix.Scale(f_, 4)
    for sm in m.material_slots:
        b = nodes(sm.material)[3]
        b.inputs['Roughness'].default_value = 0.34
        b.inputs['Coat Weight'].default_value = 0.35
    print('MACKEREL', L, low, f_)
    # by it: grated radish in a heap, a drop of soy run into it; half a sudachi, cut side up; a stalk of pickled ginger
    dk = ball('oroshi', (0, 0, 0), 1, mat('oroshi', '#f1eee4', 0.55, Subsurface_Weight=0.5, Subsurface_Scale=0.02), (1, 1, 1), 48)
    for v in dk.data.vertices:
        n = v.co.normalized()
        v.co = n * (0.8 + 0.34 * float(fbm(n.x * 4 + 7, n.y * 4 + n.z * 3, 3)) + 0.1 * float(vnoise(n.x * 14, n.y * 14 + n.z * 9, 6)))
    dk.matrix_world = T(c + Vector((-0.235, 0.135, 0.034))) @ Matrix.Diagonal((0.058, 0.052, 0.04, 1))
    n = 160
    y, x = np.mgrid[0:n, 0:n] / (n / 2) - 1 + 1 / n
    d, an = np.hypot(x, y), np.arctan2(y, x)
    pic = np.ones((n, n, 3), np.float32) * np.array([0.25, 0.42, 0.12])
    seg = np.abs(np.sin(an * 4.5)) ** 0.35
    inside = d < 0.88
    pic[inside] = np.array([0.93, 0.95, 0.78])
    flesh = (d < 0.8) & (seg > 0.5) & (d > 0.08)
    pic[flesh] = (np.array([0.72, 0.83, 0.32]) * (0.8 + 0.4 * vnoise(an * 9, d * 3, 2))[..., None])[flesh]
    write_png(os.path.join(WORK, 'sudachi.png'), pic.astype(np.float32))
    sm_ = mat('cut', '#ffffff', 0.22)
    t, ns, ln, b = nodes(sm_)
    im = ns.new('ShaderNodeTexImage')
    im.image = load_image(os.path.join(WORK, 'sudachi.png'))
    ln.new(im.outputs[0], b.inputs[0])
    N = 32
    M_ = T(c + Vector((0.09, 0.165, 0.03))) @ Rz(180) @ Matrix.Rotation(math.radians(38), 4, 'X')
    disc = mesh('cut', [(math.cos(i / N * math.tau) * 0.047, math.sin(i / N * math.tau) * 0.047, 0.03) for i in range(N)], [tuple(range(N))], sm_, smooth=False,
                uvs=[(0.5 + 0.5 * math.cos(i / N * math.tau), 0.5 + 0.5 * math.sin(i / N * math.tau)) for i in range(N)])
    disc.matrix_world = M_
    v, f = [], []
    for j in range(7):
        a_ = j / 6 * math.pi / 2
        for i in range(N):
            v.append((math.cos(i / N * math.tau) * 0.047 * math.cos(a_), math.sin(i / N * math.tau) * 0.047 * math.cos(a_), 0.03 - 0.04 * math.sin(a_)))
    f = [(j * N + i, (j + 1) * N + i, (j + 1) * N + (i + 1) % N, j * N + (i + 1) % N) for j in range(6) for i in range(N)]
    rind = mesh('rind', v, f, mat('rind', '#3f7a22', 0.4))
    rind.matrix_world = M_
    gg = mat('ginger', '#f6d9d2', 0.35, Subsurface_Weight=0.3)
    tri_tube('ginger', [c + Vector(q) for q in ((-0.13, 0.175, 0.035), (-0.05, 0.16, 0.036), (0.03, 0.135, 0.046))], [0.013, 0.009, 0.006], gg)
    tri_tube('ginger', [c + Vector(q) for q in ((-0.15, 0.18, 0.036), (-0.128, 0.175, 0.036), (-0.105, 0.17, 0.036))], [0.011, 0.0145, 0.0125], mat('gingertip', '#e2415f', 0.35))
    light('AREA', (2.3, 3.6, 1.3), '#fff4e6', 48, 0.5, to=c)
    light('POINT', (0.5, 3.4, 0.8), '#ffdcb4', 6, 0.1)
    camera(c + Vector((-0.12, 0.86, 0.9)), c + Vector((0.0, 0.03, 0.0)), 56, focus=1.22, fstop=2.2, roll=5)
    shot('fish')


def night():
    """the shop from across the lane, an autumn night: its lanterns lit, the road wet"""
    fresh(640, 380, 130)
    sh = shop('#141d38', 0.35)
    street()
    front_lit(1.0)
    lit_front(sh)
    light('SUN', (20, 0, 20), '#7f9ce0', 0.5, 0.05, to=(6, 9, 0))
    light('POINT', (14.5, 6.5, 3.0), '#ffe0b0', 200, 0.15)
    bpy.context.scene.view_settings.exposure = 0.75
    camera((16.0, 1.7, -0.5), (9.2, 4.9, 0.3), 34, focus=8, fstop=2.8, roll=0.8)
    shot('night')


def lit_front(sh):
    for n, o in sh.items():
        if n == '魚燈':
            glow(o, '#ffd9a0', 0.55)


CAT_SIT = dict(PivotBody=(-0.5, 0), PivotFL1=(0.5, 0), PivotFR1=(0.5, 0), PivotBL1=(-0.29, 0), PivotBR1=(-0.29, 0), PivotBL2=(1.49, 0), PivotBR2=(1.49, 0), PivotBL3=(-2.25, 0), PivotBR3=(-2.25, 0),
               PivotBL4=(1.55, 0), PivotBR4=(1.55, 0), PivotNeck=(0.2, 0.1), PivotHead=(0.3, 0.25), PivotTail1=(0.16, -0.046), PivotTail2=(0.804, -0.792), PivotTail3=(1.328, -0.916), PivotTail4=(0.79, -0.55))


def cat_pose(arm, turns):
    """the cat's parts turned as the game's code turns them (guestbar/strayCat.tsx: each about its own pivot, carried by the part it's on)"""
    on = dict(PivotNeck='PivotBody', PivotHead='PivotNeck', PivotTail1='PivotBody', PivotTail2='PivotTail1', PivotTail3='PivotTail2', PivotTail4='PivotTail3')
    for q in ('FL', 'FR', 'BL', 'BR'):
        on['Pivot%s1' % q] = 'PivotBody'
        for i in (2, 3, 4):
            on['Pivot%s%d' % (q, i)] = 'Pivot%s%d' % (q, i - 1)
    done = {}

    def moved(n):
        if n not in done:
            p = arm.data.bones[n].matrix_local.translation
            rx, ry = turns.get(n, (0, 0))
            D = Matrix.Translation(p) @ (Quaternion((1, 0, 0), rx) @ Quaternion((0, 0, 1), ry)).to_matrix().to_4x4() @ Matrix.Translation(-p)
            done[n] = (moved(on[n]) if n in on else Matrix.Identity(4)) @ D
        return done[n]
    for b in arm.pose.bones:
        b.matrix = moved(b.name) @ b.bone.matrix_local


def cat():
    """the calico off the lane, sat before the door as if she'd booked"""
    fresh(430, 407, 130)
    sh = shop('#141d38', 0.35)
    street()
    front_lit(0.9)
    lit_front(sh)
    calico((10.34, 4.95, -1.826), facing(-14))
    light('POINT', (12.5, 4.0, -0.2), '#fff4e4', 130, 0.05)
    light('POINT', (11.2, 6.2, 0.6), '#ffc888', 30, 0.1)
    camera((12.75, 4.45, -1.2), (10.4, 4.93, -1.36), 74, focus=2.35, fstop=2.0, roll=-1)
    shot('cat')


def lineup():
    fresh(1000, 420, 60)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    light('AREA', (-2, -4, 3), '#ffffff', 300, 2, to=(0, 0, 0.5))
    for i, h in enumerate(('twin', 'bob', 'long', 'pony', 'bunLow', 'part', 'crop', 'spiky', 'pomp', 'perm')):
        guest('female' if i < 5 else 'male', i % 3, 'happy', ('collegeStudent_%d' % (i % 4)) if i < 5 else 'salaryman_%d' % (i % 4), '#4a2c1e', keep=('Folk_hair_' + h,)).pose(((i - 4.5) * 0.72, 0, 0))
    camera((0, -9, 0.7), (0, 0, 0.55), 42)
    shot('lineup')


SHOTS = {'outing': outing, 'opening': opening, 'celebrity': celebrity, 'polaroid': polaroid, 'toast': toast, 'fish': fish, 'night': night, 'cat': cat}
if __name__ == '__main__':
    for n, f in SHOTS.items():
        if n in ONLY if ONLY else n in SHOTS:
            f()
    if ONLY and 'lineup' in ONLY:
        lineup()
