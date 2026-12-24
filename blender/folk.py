"""The customers in the boss's style: public/models/folk.glb and their painted clothes and faces in public/textures/folk/.

Made as the boss and the staff are (blender/boss.py): an Overcooked cook's big round head on a short plump body rounding off underneath,
no legs, floating mitten hands; but lighter, low in faces and shaded smooth, the detail painted rather than modelled:
- FolkBody: the body turned on a lathe (24 round), its UVs round it (u, the front at 0.5) and up it (v): what they wear is a picture
  painted for each kind of customer (textures/folk/outfit_<kind>_<n>.png: the suit and its tie, the sailor collar, the yukata and its obi,
  the maid's apron...), so a jacket's lapels and a tie cost no faces.
- FolkHead: the head, its nose and ears, in their skin (tinted by the game); FolkFace: a shell over the front of it carrying the face,
  painted in a strip of eight expressions (textures/folk/face_<type>.png: as they are, blinking, delighted, cross, sad, chewing, talking,
  surprised) for four kinds of face (male, female, elder, kid): the game shows one by sliding the picture along.
- Folk_hair_<style>: a dozen hairstyles, each one mesh in the hair's colour (tinted by the game): crop, part, long, bob, bunLow,
  bunHigh, twin, pony, perm, bald, pomp, pompBig (the bōsōzoku's bigger one), spiky, kid, gyaru.
- Folk_acc_<name>: what some of them have about them: glasses, a moustache, headphones, a sun hat and a camera, a yellow school cap and
  a randoseru, a backpack, a maid's frilled cap, a b?s?zoku's hachimaki, hoop earrings, a yukata's obi bow and hairpin, a knitted shawl,
  a towel round the neck, a gakuran's stand collar.
- FolkHandL, FolkHandR: the mittens, in their skin.
Every part's own place; the game shows the ones each customer has.

Run:
    blender -b --factory-startup --python blender/folk.py -- <project path> [preview.png]
    (PREVIEW_SHOW="hair_twin,acc_phones" picks the parts shown in the preview; PREVIEW_CAM and PREVIEW_AT where it's seen from and looks)
"""
import math
import os
import struct
import sys
import zlib

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import folkhair  # noqa: E402
from common import pbr, export_dish, ladder_fill, edo_pattern, sleeve, sleeve_band, hair_picture, normals_of, scallop  # noqa: E402
import wardrobe  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
TEX_DIR = os.path.join(PROJECT, "public", "textures", "folk")
os.makedirs(TEX_DIR, exist_ok=True)


def P(x, y, z):
    """three's frame (y up, z toward the viewer) to Blender's (z up)"""
    return (x, -z, y)


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def rgb(hexs):
    """a colour as painted (sRGB, 0..1)"""
    return np.array([int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)


def active():
    return bpy.context.view_layer.objects.active


bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- the figure's measure, as the boss's (blender/boss.py)
# (as few rings as hold its round (the owner's rule for every figure: 2,000 to 3,500 triangles a person, outline and all); its foot shut by a
# ladder, its top left open up inside the head; the clothes' pictures still painted to the full height it had, to 0.5 up)
PROFILE = [(0.0, 0.0), (0.008, 0.08), (0.03, 0.155), (0.07, 0.21), (0.13, 0.246), (0.17, 0.2546), (0.24, 0.262), (0.32, 0.25),
           (0.39, 0.225), (0.44, 0.19), (0.47, 0.14)]
BH = 1.24
DY = 0.5 * (BH - 1)
PROFILE = [(y * BH, r) for (y, r) in PROFILE]
BODY_TOP = 0.5 * BH
C = Vector((0.0, 0.68 + DY, 0.0))
R = 0.27
HAND_AT = {-1: Vector((-0.31, 0.26, 0.05)), 1: Vector((0.31, 0.26, 0.05))}


def rb(y):
    for (y0, r0), (y1, r1) in zip(PROFILE, PROFILE[1:]):
        if y0 <= y <= y1:
            return r0 + (r1 - r0) * (y - y0) / max(1e-6, y1 - y0)
    return 0.0


def on_head(x, y, out=0.0):
    z = math.sqrt(max(R * R - x * x - y * y, 0.0))
    n = Vector((x, y, z)).normalized()
    return C + n * (R + out), n


def head_at(a, e, out=0.0):
    """the point on the head at bearing a (round from +z toward +x) and elevation e"""
    n = Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
    return C + n * (R + out)


def on_body(x, y, out=0.0):
    r = rb(y)
    z = math.sqrt(max(r * r - x * x, 0.0))
    n = Vector((x, 0, z)).normalized() if r > 0 else Vector((0, 1, 0))
    return Vector((x, y, z)) + n * out


# ---- materials (the game gives each its look; these are what they're called, and how they look in the preview)
M = {
    "body": pbr("FolkBody", lin("#c8c0b0"), rough=0.8),
    "skin": pbr("FolkSkin", lin("#f0d0b4"), rough=0.6),
    "face": pbr("FolkFace", (1, 1, 1), rough=0.6),
    "hair": pbr("FolkHair", lin("#3a2a20"), rough=0.5),
    # (item 1778: a pompadour's hair: the hair's colour and picture, and the light on its roll, which the game draws (item 1803))
    "hairGloss": pbr("FolkHairGloss", lin("#8a7a70"), rough=0.4),
    "white": pbr("FolkWhite", lin("#f6f3ec"), rough=0.6),
    "dark": pbr("FolkDark", lin("#22201e"), rough=0.5),
    "frame": pbr("FolkFrame", lin("#2a1e18"), rough=0.4),
    "gold": pbr("FolkGold", lin("#e0b040"), rough=0.3, metal=1.0),
    "red": pbr("FolkRed", lin("#c8302a"), rough=0.5),
    "yellow": pbr("FolkYellow", lin("#f2c62a"), rough=0.5),
    # (item 1743: the school cap's cloth (the game colours each child's yellow or orange), its name tag, its chin elastic)
    "schoolcap": pbr("FolkSchoolCap", lin("#f2c62a"), rough=0.6),
    "captag": pbr("FolkCapTag", lin("#f6f3ec"), rough=0.6),
    "elastic": pbr("FolkCapElastic", lin("#2c2b30"), rough=0.6),
    "straw": pbr("FolkStraw", lin("#e4c88a"), rough=0.8),
    # (the randoseru: a glossy red leather (the owner's: #c52222, roughness 0.35, a touch of metal), its straps a shade deeper; its piping a
    # dark red, its lock and D-rings silver; the light caught on its flap, drawn flat (unlit) in the game: the figure is one toon material,
    # its gloss and its metal painted)
    "bag": pbr("FolkBag", lin("#c52222"), rough=0.35, metal=0.1),
    "bagStrap": pbr("FolkBagStrap", lin("#b31e1e"), rough=0.4),
    "bagTrim": pbr("FolkBagTrim", lin("#861515"), rough=0.4),
    "silver": pbr("FolkSilver", lin("#d8dde4"), rough=0.2, metal=0.85),
    "gloss": pbr("FolkGloss", lin("#ffdcd4"), rough=0.3),
    "pack": pbr("FolkPack", lin("#3a4a5a"), rough=0.7),
    "phones": pbr("FolkPhones", lin("#2a2c30"), rough=0.4),
    "cup": pbr("FolkPhonesCup", lin("#e86a4a"), rough=0.4),
    "knit": pbr("FolkKnit", lin("#8a6a9a"), rough=0.9),
    "obi": pbr("FolkObi", lin("#d8a840"), rough=0.5),
    # (item 377: the taxi driver's cap, the market hand's, the guitar's case, the shopping bag's canvas and the leek in it)
    "navy": pbr("FolkNavy", lin("#1e2a44"), rough=0.5),
    "capblue": pbr("FolkCap", lin("#2e4a6e"), rough=0.6),
    "case": pbr("FolkCase", lin("#1c1c20"), rough=0.5),
    # (item 464 had the band man's guitar itself, out of its bag (mahogany, a spruce top, a red strap); item 1121, the owner's 「應該要背吉他袋」:
    # the guitar in its gig bag: padded nylon, a zip round its edge, its strap black webbing)
    "gbag": pbr("FolkGuitarBag", lin("#363b45"), rough=0.85),
    "gzip": pbr("FolkGuitarZip", lin("#a3a8ae"), rough=0.45),
    "gweb": pbr("FolkGuitarWeb", lin("#1d1f23"), rough=0.8),
    # (item 1856: the bag's leather, and a badge)
    "gtan": pbr("FolkGuitarTan", lin("#9a6a3c"), rough=0.6),
    "gpin": pbr("FolkGuitarPin", lin("#7fc6c0"), rough=0.4),
    "canvas": pbr("FolkCanvas", lin("#d8cba8"), rough=0.9),
    "leek": pbr("FolkLeek", lin("#4a8a3a"), rough=0.6),
    # (item 1864: down inside a shopping bag's mouth)
    "bagIn": pbr("FolkBagIn", lin("#6a5a42"), rough=0.95),
    # (item 1567: the Taiwanese grandmother's set perm, its tight curls a picture over her hair's own colour (scene/people/patterns' curls:
    # FolkFigure paints FolkCurl as it does the knit, tinted as the hair is); her 茄芷袋's woven bands, red, white and blue, all three inked round
    # (FolkRed isn't: it's the small things' red))
    "curl": pbr("FolkCurl", lin("#5a4a40"), rough=0.6),
    "kred": pbr("FolkKRed", lin("#c4262e"), rough=0.7),
    "kblue": pbr("FolkKBlue", lin("#2a4aa6"), rough=0.7),
}
parts = []


def fin(o, name, mat, smooth=True):
    o.name = name
    o.data.materials.clear()
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = smooth
    parts.append(o)
    return o


def from_bm(name, bm, mat, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return fin(o, name, mat, smooth)


def ring_ball(radius=1.0, segs=12, rings=6, location=(0, 0, 0)):
    """a ball made of rings round its axis (Blender's z, three's y), as a UV sphere is, but its two ends shut with ladders of quads, not
    fans into a pole (the owner's rule); `segs` round it (no more than 24), `rings` bands from its foot to its top. Made the active object
    at `location`, as the primitive is"""
    segs = min(24, segs)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    lat = [-math.pi / 2 + math.pi * k / rings for k in range(1, rings)]
    rows = [[bm.verts.new((radius * math.cos(t) * math.cos(2 * math.pi * i / segs), radius * math.cos(t) * math.sin(2 * math.pi * i / segs),
                           radius * math.sin(t))) for i in range(segs)] for t in lat]
    for k in range(len(rows) - 1):
        for i in range(segs):
            f = bm.faces.new((rows[k][i], rows[k][(i + 1) % segs], rows[k + 1][(i + 1) % segs], rows[k + 1][i]))
            for lp, (ii, kk) in zip(f.loops, ((i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1))):
                lp[uvl].uv = (ii / segs, (lat[kk] + math.pi / 2) / math.pi)
    for k in (0, len(rows) - 1):
        for f in ladder_fill(bm, rows[k]):
            for lp in f.loops:
                lp[uvl].uv = (rows[k].index(lp.vert) / segs, (lat[k] + math.pi / 2) / math.pi)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Ball"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("Ball", me); bpy.context.collection.objects.link(o)
    o.location = location
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    return o


def sphere(name, at, r, mat, seg=12, rings=8, scale=(1, 1, 1)):
    ring_ball(radius=r, segs=seg, rings=rings, location=P(*at))
    o = active()
    o.scale = (scale[0], scale[2], scale[1])
    # (the scale alone: transform_apply's other two default to on, and would move its origin to the world's)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return fin(o, name, mat)


def tube(name, pts, r, mat, cyclic=False, res=0, most=None):
    """a round tube through points (three's frame): four-sided (smooth shading rounds it), a long run taken at no more than `most` of its
    points (a closed loop 12, an open run 5, unless told)"""
    most = most or (12 if cyclic else 5)
    if len(pts) > most:
        k = len(pts) if cyclic else len(pts) - 1
        m = most if cyclic else most - 1
        pts = [pts[min(len(pts) - 1, round(i * k / m)) % len(pts)] for i in range(most)]
    cd = bpy.data.curves.new(name, "CURVE")
    cd.dimensions = "3D"
    cd.bevel_depth = r
    cd.bevel_resolution = res
    sp = cd.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    sp.use_cyclic_u = cyclic
    for spt, q in zip(sp.points, pts):
        spt.co = (*P(*q), 1)
    cd.use_fill_caps = not cyclic
    o = bpy.data.objects.new(name, cd)
    bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return fin(active(), name, mat)


def lathe(name, profile, mat, seg=12, a0=0.0, a1=2 * math.pi, uv=False, vtop=1.0, solid=0.0, shut=(False, False)):
    """turned on the y axis; `uv`: u round it (the front, +z, at 0.5), v up it (y / vtop); `solid`: a sheet given that thickness; `shut`:
    its first ring and its last closed by a ladder (none of them drawn in to a point: no fan into a pole)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    full = abs(a1 - a0 - 2 * math.pi) < 1e-6
    n = seg if full else seg + 1
    rings = [[bm.verts.new(P(math.sin(a0 + (a1 - a0) * i / seg) * r, y, math.cos(a0 + (a1 - a0) * i / seg) * r)) for i in range(n)] for (y, r) in profile]
    for j in range(len(rings) - 1):
        for i in range(seg):
            i2 = (i + 1) % n
            try:
                f = bm.faces.new([rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]])
            except ValueError:
                continue
            if uv:
                u0 = i / seg + 0.5
                if u0 >= 1.0 - 1e-9:
                    u0 -= 1.0
                u1 = u0 + 1.0 / seg
                v0, v1 = profile[j][0] / vtop, profile[j + 1][0] / vtop
                for lp, q in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                    lp[uvl].uv = q
    if full:
        for k, on in ((0, shut[0]), (len(rings) - 1, shut[1])):
            if on:
                for f in ladder_fill(bm, rings[k][::-1] if k == 0 else rings[k]):
                    for lp in f.loops:
                        lp[uvl].uv = ((rings[k].index(lp.vert) / seg + 0.5) % 1.0, profile[k][0] / vtop)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    o = from_bm(name, bm, mat)
    if solid:
        s = o.modifiers.new("s", "SOLIDIFY")
        s.thickness = solid
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier="s")
    return o


# (item 1760) where the hair's whorl is: up from the head's middle and WHORL_BACK (radians) back from upright, at the back of the crown, as
# hair grows; the locks in the hair's picture run from it (see the hair's UVs at the end)
WHORL_BACK = 0.75
WHORL = Vector((0.0, math.cos(WHORL_BACK), -math.sin(WHORL_BACK)))
WHORL_X2 = Vector((0.0, -math.sin(WHORL_BACK), -math.cos(WHORL_BACK)))


def whorl_ball(radius, segs=10, location=(0, 0, 0)):
    """(item 1760) a ball as ring_ball makes one (its rows 7 bands apart, each end shut by a ladder), but its rows round the hair's whorl
    (WHORL), not round upright: so its columns run from the whorl as the locks in the hair's picture do, each face between two of them;
    one more row 12 degrees from the whorl (shut across the first row, 26 degrees out, the ladder's middle came 3 cm inside the shell:
    the head, a little bigger than that, came through the crown's there, a pink spot at the whorl); its faces marked `hair_shell` (the
    hair's UVs at the end: the shells' faces near the whorl drawn from the whorl's picture); made the active object at `location`, as the
    primitive is"""
    bm = bmesh.new()
    shell = bm.faces.layers.int.new("hair_shell")
    rows = []
    # (a column straight down each side of the head (round the whorl 90 degrees each way): the middle of a face there, ten round, is 5 % of
    # its radius nearer the head, and the head came through it over each ear)
    ph0 = math.pi / 2 - 2 * math.pi * (segs // 4) / segs
    for th in [math.radians(12.0)] + [math.pi * k / 7 for k in range(1, 7)]:
        rows.append([bm.verts.new(P(*((WHORL * math.cos(th) + (Vector((1, 0, 0)) * math.sin(ph0 + 2 * math.pi * i / segs)
                                                                + WHORL_X2 * math.cos(ph0 + 2 * math.pi * i / segs)) * math.sin(th)) * radius)))
                     for i in range(segs)])
    faces = []
    for k in range(len(rows) - 1):
        for i in range(segs):
            faces.append(bm.faces.new((rows[k][i], rows[k][(i + 1) % segs], rows[k + 1][(i + 1) % segs], rows[k + 1][i])))
    faces += ladder_fill(bm, rows[0])
    faces += ladder_fill(bm, rows[-1][::-1])
    for f in faces:
        f[shell] = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("Ball"); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("Ball", me); bpy.context.collection.objects.link(o)
    o.location = location
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    return o


def cut_sphere(name, r, mat, planes, seg=10, rings=7, at=None, whorl=False):
    """a ball round the head's middle (or `at`) with what's on the outer side of each plane (point, normal; three's frame) cut away;
    `whorl`: its rings round the hair's whorl (whorl_ball)"""
    if whorl:
        whorl_ball(r, segs=seg, location=P(*(at or C)))
    else:
        ring_ball(radius=r, segs=seg, rings=rings, location=P(*(at or C)))
    o = active()
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for co, no in planes:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(P(*co)), plane_no=Vector(P(*no)).normalized(), clear_outer=True)
    bm.to_mesh(o.data)
    bm.free()
    return fin(o, name, mat)


def tuft(name, at, d, r, ln, mat, flat=1.0, seg=6, rings=4):
    """a lock (or a curl, a quiff): a soft cone from `at` out along `d`, `r` across at its root, `ln` long, flattened across by `flat`"""
    d = d.normalized()
    ring_ball(radius=1, segs=seg, rings=rings, location=(0, 0, 0))
    o = active()
    for v in o.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        t = (z + 1) / 2
        w = r * (1 - t) ** 0.8 + 0.003
        v.co = Vector((x * w, y * w * flat, t * ln))
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector(P(*d)).to_track_quat("Z", "Y")
    o.location = P(*at)
    return fin(o, name, mat)


def join(objs, name):
    """the pieces as one mesh, keeping their materials"""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
        if o in parts:
            parts.remove(o)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = active()
    o.name = name
    o.data.name = name
    parts.append(o)
    return o


# ===================================================================== the figure
# (turned through all but two of its points, the two nearly in line with their neighbours (the hip's, the foot's): 178 triangles, 226 before;
# the outline itself, PROFILE, kept whole for what's placed on the body)
body = lathe("FolkBody", [q for k, q in enumerate(PROFILE) if k not in (0, 2, 5)], M["body"], seg=12, uv=True, vtop=BODY_TOP, shut=(True, False))

# (the head: a ball, a button nose, ears; one mesh in their skin)
# (14 round by 8: 20 by 11 before; the face sheet stays clear of its flats, 4.2 mm off the round)
h = sphere("hd", C, R, M["skin"], seg=16, rings=8)
nose = sphere("nose", on_head(0.0, -0.035, 0.002)[0], 0.022, M["skin"], seg=6, rings=3)
ears = [sphere(f"ear{sd}", Vector((sd * (R + 0.012), C.y - 0.005, -0.015)), 0.048, M["skin"], seg=6, rings=3, scale=(0.45, 0.85, 0.95)) for sd in (-1, 1)]
# (what of each ear is inside the head taken away: half of it was sunk in the skull (the owner saw it in the wireframe))
for _e in ears:
    _bm = bmesh.new(); _bm.from_mesh(_e.data)
    _mw = _e.matrix_world
    _in = [f for f in _bm.faces if all((_mw @ v.co - Vector(P(*C))).length < R - 0.002 for v in f.verts)]
    bmesh.ops.delete(_bm, geom=_in, context="FACES")
    _bm.to_mesh(_e.data); _bm.free()

# (the face: the head's own front faces (16 round by 8: the four columns and four rows within 45 degrees of its middle), split off with their
# UVs on the first frame of the strip of eight (painted in degrees: az -62..62 across a frame, el -52..42 up it), no shell over the head
# (the owner's: a patch off the face was a black block when anything went wrong with it); the ball's own normals on both, so the join
# doesn't show)
FACE_AZ, FACE_EL = (-62.0, 62.0), (-52.0, 42.0)
_c = Vector(P(*C)) - h.location
_hb = bmesh.new(); _hb.from_mesh(h.data)


def _ae(co):
    d = co - _c
    x, y, z = d.x, d.z, -d.y
    return math.degrees(math.atan2(x, z)), math.degrees(math.asin(max(-1.0, min(1.0, y / d.length))))


_ff = [f for f in _hb.faces if all(abs(v) < 45 for v in _ae(f.calc_center_median()))]
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
_map = {}
for f in _ff:
    vs = []
    for v in f.verts:
        if v not in _map:
            _map[v] = bm.verts.new(v.co)
        vs.append(_map[v])
    nf = bm.faces.new(vs)
    for lp in nf.loops:
        a_, e_ = _ae(lp.vert.co)
        lp[uvl].uv = ((a_ - FACE_AZ[0]) / (FACE_AZ[1] - FACE_AZ[0]) / 8.0, (e_ - FACE_EL[0]) / (FACE_EL[1] - FACE_EL[0]))
bmesh.ops.delete(_hb, geom=_ff, context="FACES_ONLY")
_hb.to_mesh(h.data); _hb.free()
_fo = from_bm("FolkFace", bm, M["face"])
_fo.location = h.location
for _o in (h, _fo):
    _o.data.normals_split_custom_set_from_vertices([(v.co - _c).normalized() for v in _o.data.vertices])
join([h, nose] + ears, "FolkHead")

# (hands: floating mittens, a plump paddle and a thumb, each its own mesh about where it hangs)
for sd, at in HAND_AT.items():
    ring_ball(radius=1, segs=6, rings=4, location=(0, 0, 0))
    hm = active()
    for v in hm.data.vertices:
        x, y, z = v.co.x, v.co.z, -v.co.y
        w = 1.0 + 0.12 * (-y)
        q = Vector(P(x * 0.05 * w, y * 0.06, z * 0.036)) + Vector(P(0, 0, 0.016 * max(0.0, -y) ** 2))
        v.co = q
    hm.location = P(*at)
    hm.rotation_euler = (0, -sd * 0.25, 0)
    fin(hm, "mitt", M["skin"])
    th = sphere("thumb", at + Vector((-sd * 0.036, 0.014, 0.024)), 1.0, M["skin"], seg=5, rings=3, scale=(0.019, 0.019, 0.03))
    th.rotation_euler = (0.5, 0, -sd * 0.6)
    join([hm, th], f"FolkHand{'L' if sd < 0 else 'R'}")

# (sleeves (item 1729, the owner's 「其他角色也跟老闆一樣長出肩膀，就照老闆的版型去做」): the owner's (blender/boss.py, common.sleeve), the same
# shoulder and the same hang toward the hand, the body here 12 sided; their picture the clothes' at the side (round from the front at 0.5),
# so each customer's are what they wear, and the inside the dark band painted at the top of every picture (sleeve_band); 48 quads each)
def body_uv(q):
    return ((math.atan2(q.x, q.z) / (2 * math.pi) + 0.5) % 1.0, q.y / BODY_TOP)


def body_normal(q):
    dr = (rb(q.y + 0.005) - rb(q.y - 0.005)) / 0.01
    return (Vector((q.x, 0, q.z)).normalized() + Vector((0, -dr, 0))).normalized()


for sd in (-1, 1):
    _sb, _top = sleeve(sd, Vector((sd * 0.21, 0.475, 0.0)), Vector((sd * 0.31, 0.322, 0.05)), rb, BODY_TOP, body_uv, 0.75 if sd > 0 else 0.25,
                       body_seg=12)
    _me = bpy.data.meshes.new("FolkArm"); _sb.to_mesh(_me); _sb.free()
    _ao = bpy.data.objects.new(f"FolkArm{'L' if sd < 0 else 'R'}", _me); bpy.context.collection.objects.link(_ao)
    fin(_ao, _ao.name, M["body"])
    _vn = [Vector(v.normal) for v in _ao.data.vertices]
    for k in range(len(_top)):
        _vn[k] = Vector(P(*body_normal(_top[k])))
    _ao.data.normals_split_custom_set_from_vertices(_vn)
print("FOLK_ARMS", [len(o.data.polygons) for o in parts if o.name.startswith("FolkArm")])

# ===================================================================== hairstyles
# (the hair this far off the scalp: its shells are coarse (10 round), and their faces sag in between their corners nearer the head than their
# corners are; at 0.012 the head's own points came through the back of the hair (the owner saw black lines starting out of it))
HT = 0.02


def back_shell(name="back", nape=-0.15):
    """the hair round the back and sides, from just behind the ears, down to the nape"""
    return cut_sphere(name, R + HT, M["hair"], [((0, 0, 0.055), (0, 0, 1)), ((0, nape, -R), Vector((0, -1, 0.4)))], seg=10, rings=7, whorl=True)


def crown(name="crown", fringe=False):
    """the hair over the crown: a man's front edge just over the brows; a woman's brought down straight over them (a fringe)"""
    co, no = ((0, -0.03, 0), (0, -1, 0.47)) if fringe else ((0, 0.01, 0), (0, -1, 0.4))
    return cut_sphere(name, R + HT * 1.4, M["hair"], [(co, no)], seg=10, rings=7, whorl=True)


from mathutils.bvhtree import BVHTree  # noqa: E402


def cull_hidden(o, covers, reach=0.07):
    """delete the faces of `o` that can't be seen: from a face's middle and from near each of its corners, rays out along its normal and
    tilted 35 degrees four ways round it all meet one of `covers` within `reach`"""
    covers = [c for c in covers if c is not None and c is not o]
    deps = bpy.context.evaluated_depsgraph_get()
    vs, fs = [], []
    for c in covers:
        me_ = c.evaluated_get(deps).to_mesh()
        base = len(vs)
        vs += [c.matrix_world @ v.co for v in me_.vertices]
        fs += [[base + i for i in pl.vertices] for pl in me_.polygons]
        c.evaluated_get(deps).to_mesh_clear()
    tree = BVHTree.FromPolygons(vs, fs)
    mw = o.matrix_world
    nm = mw.to_3x3().inverted().transposed()
    bm_ = bmesh.new(); bm_.from_mesh(o.data)
    gone = []
    for f in bm_.faces:
        n = (nm @ f.normal).normalized()
        a = n.cross(Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))).normalized()
        b = n.cross(a)
        dirs = [n] + [(n + d * math.tan(math.radians(35))).normalized() for d in (a, -a, b, -b)]
        c0 = f.calc_center_median()
        pts = [c0] + [c0 + (v.co - c0) * 0.8 for v in f.verts]
        if all(tree.ray_cast(mw @ q + n * 0.001, d, reach)[0] is not None for q in pts for d in dirs):
            gone.append(f)
    bmesh.ops.delete(bm_, geom=gone, context="FACES")
    bm_.to_mesh(o.data); bm_.free()
    return len(gone)


def style(name, objs):
    # (the back's shell where the crown's lies over it, unseen, taken away: the two were whole layers one over the other there (the owner's:
    # no hidden faces, no double layers))
    shells = [o for o in objs if o.name.startswith("back")]
    crowns = [o for o in objs if o.name.startswith("crown")]
    if shells and crowns:
        bpy.context.view_layer.update()
        for o in shells:
            cull_hidden(o, crowns, reach=0.03)
    return join(objs, f"Folk_hair_{name}")


# (item 1856) the plain styles, lock by lock (folkhair.py): a head's hair one shut shell of broad locks, its ends the fringe, what hangs a lock at a time (they were two balls cut by planes
# and a few cones)
for _st in ("crop", "part", "long", "bob", "bunLow", "bunHigh", "pony", "kid"):
    style(_st, folkhair.make(_st, C, R, P, M["hair"], M["red"], lambda o: None))
# (twin tails, tied high either side)
# ---- (item 1760, the owner's 「這幾個地方看起來很怪」「且髮絲不順」, seen from above and in front: each tail was a short cone stuck straight out
# of the side of the head over the ear, a red ball on its root, so from above they were two pale spikes poking out through the hair) each tail
# now as a twin tail is tied: high on the back of the head behind the ear (112 degrees round, 29 up), gathered in a red scrunchie, out of it a
# full lock that lifts a little off the head, swells, and falls down past the ear to the shoulder, narrowing to its end; eight round (an oval:
# flatter against the head), seven bands down it, both ends shut by ladders (no point); its own UVs (round it six of the picture's locks,
# down it from the sheen near its top), so its strands run down it, not across it as the head's round it would
TWIN_AT = (1.95, 0.5)
TWIN_SIDES = 8


def twin_way(sd):
    """the tail's line (three's frame): its root a little inside the hair, out through the scrunchie, then down to its end"""
    n0 = (head_at(sd * TWIN_AT[0], TWIN_AT[1]) - C).normalized()
    h0 = Vector((n0.x, 0.0, n0.z)).normalized()
    p0 = head_at(sd * TWIN_AT[0], TWIN_AT[1], HT * 1.4 + 0.002)
    ctl = [p0 - n0 * 0.014, p0 + n0 * 0.035 + h0 * 0.055, p0 + h0 * 0.12 + Vector((0, -0.17, 0)), p0 + h0 * 0.08 + Vector((0, -0.4, -0.03))]

    def at(t):
        a, b, c, d = ctl
        s = 1 - t
        return a * s ** 3 + b * 3 * s * s * t + c * 3 * s * t * t + d * t ** 3
    return at, h0


def twin_r(t):
    """its half-width t of the way down: gathered tight in the scrunchie (0.07 down it), full a third of the way, narrowing to its end"""
    if t <= 0.07:
        return 0.03 - 0.085 * t
    return 0.024 + 0.042 * math.sin(math.pi * min(1.0, (t - 0.07) / 0.75)) ** 0.7 * (1 - t) ** 0.3 if t < 0.999 else 0.007


def twin_tail(sd):
    at, h0 = twin_way(sd)
    ts = [0.0, 0.07, 0.16, 0.3, 0.48, 0.66, 0.83, 1.0]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    own = bm.faces.layers.int.new("own_uv")
    rings = []
    for t in ts:
        c = at(t)
        tg = (at(min(1.0, t + 0.01)) - at(max(0.0, t - 0.01))).normalized()
        across = tg.cross(h0).normalized()
        thick = across.cross(tg).normalized()
        r = twin_r(t) if t < 1.0 else 0.007
        rings.append([bm.verts.new(P(*(c + across * math.cos(2 * math.pi * k / TWIN_SIDES) * r + thick * math.sin(2 * math.pi * k / TWIN_SIDES) * r * 0.74)))
                      for k in range(TWIN_SIDES)])
    LK = 6 / 36

    def uv_of(i, k):
        return (k / TWIN_SIDES * LK, 0.5 * (0.86 - 0.52 * ts[i]))
    for i in range(len(ts) - 1):
        for k in range(TWIN_SIDES):
            f = bm.faces.new((rings[i][k], rings[i][(k + 1) % TWIN_SIDES], rings[i + 1][(k + 1) % TWIN_SIDES], rings[i + 1][k]))
            f[own] = 1
            for lp, (ii, kk) in zip(f.loops, ((i, k), (i, k + 1), (i + 1, k + 1), (i + 1, k))):
                lp[uvl].uv = uv_of(ii, kk)
    for i, ring in ((0, rings[0][::-1]), (len(ts) - 1, rings[-1])):
        for f in ladder_fill(bm, ring):
            f[own] = 1
            for lp in f.loops:
                lp[uvl].uv = uv_of(i, rings[i].index(lp.vert))
    return from_bm(f"tail{sd}", bm, M["hair"])


def scrunchie(sd):
    """the red scrunchie round the tail's root: a puffy ring of gathered cloth (fatter and thinner by turns round it), eight round by four"""
    at, h0 = twin_way(sd)
    c = at(0.07)
    ax = (at(0.08) - at(0.06)).normalized()
    a = ax.cross(h0).normalized()
    b = ax.cross(a).normalized()
    big = twin_r(0.07) + 0.005
    bm = bmesh.new()
    ring = []
    for i in range(8):
        small = 0.012 * (1.15 if i % 2 else 0.85)
        # (round the tail as it is, an oval: snug on it all round, not a round hoop off its flat sides)
        ca, sb = math.cos(2 * math.pi * i / 8), math.sin(2 * math.pi * i / 8)
        ring.append([bm.verts.new(P(*(c + (a * ca * big + b * sb * big * 0.74) + (a * ca + b * sb).normalized() * small * math.cos(2 * math.pi * j / 4 + math.pi / 4)
                                      + ax * small * 1.2 * math.sin(2 * math.pi * j / 4 + math.pi / 4)))) for j in range(4)])
    for i in range(8):
        for j in range(4):
            bm.faces.new((ring[i][j], ring[(i + 1) % 8][j], ring[(i + 1) % 8][(j + 1) % 4], ring[i][(j + 1) % 4]))
    return from_bm(f"tie{sd}", bm, M["red"])


twin = [twin_tail(sd) for sd in (-1, 1)]
ties = [scrunchie(sd) for sd in (-1, 1)]
style("twin", [back_shell(), crown(fringe=True)] + twin + ties)
def perm_shell(name="perm"):
    """a grandmother's perm (the owner: seventeen balls stuck on, each inked round, looked odd): one soft, full shell over the crown, the
    sides and the back, as a set perm sits, cut by one tilted plane, so its edge is a smooth line from over the brows in front, past the
    ears' tops, down to the nape; the curls only bumps in its surface (many, small, packed), so its outline is scalloped and its ink goes
    round the whole of it, not round each curl"""
    rnd = __import__("random").Random(11)
    curls = []
    n = 30
    for k in range(n):
        y = 1 - 2 * (k + 0.5) / n
        rr = math.sqrt(max(0.0, 1 - y * y))
        t = k * math.pi * (3 - math.sqrt(5))
        curls.append((Vector((rr * math.sin(t), y, rr * math.cos(t))), rnd.uniform(0.85, 1.15)))
    cut_n = Vector((0, -1, 0.55)).normalized()
    bm = bmesh.new()
    # (as fine as the curls need and no finer: each grandmother wears it)
    seg, rings = 18, 10
    grid = []
    for i in range(rings + 1):
        th = math.pi * i / rings
        row = []
        for j in range(seg):
            ph = 2 * math.pi * j / seg
            d = Vector((math.sin(th) * math.sin(ph), math.cos(th), math.sin(th) * math.cos(ph)))
            bump = 0.0
            for c, k in curls:
                cs = d.dot(c)
                # (each curl a round cap, as a ball pressed into the mass: deep enough between them that each one shows)
                a = math.acos(max(-1.0, min(1.0, cs)))
                W = 0.42 * k
                if a < W:
                    bump = max(bump, 0.075 * k * math.sqrt(1 - (a / W) ** 2))
            # (fuller over the crown and the sides than at the nape: a set perm's round shape; and drawn in to the scalp at its edge, so it
            # sits on the head there and doesn't stand off it like a cap)
            full = 0.016 + 0.012 * max(0.0, d.y + 0.2)
            edge = max(0.0, -(d * R - Vector((0, -0.06, 0))).dot(cut_n))
            hug = min(1.0, edge / 0.09) ** 0.7
            row.append(bm.verts.new(P(*(C + d * (R + 0.004 + (full + bump) * hug)))))
        grid.append(row)
    # (rows 1 to rings-1 only: the crown's ring and the bottom's each shut by a ladder, no pole)
    grid = grid[1:-1]
    for i in range(len(grid) - 1):
        for j in range(seg):
            j2 = (j + 1) % seg
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j2], grid[i][j2]))
    ladder_fill(bm, grid[0][::-1])
    ladder_fill(bm, grid[-1])
    # (one tilted plane: over the brows in front (0.09 up), the ears' tops at the sides (-0.06), the nape behind (-0.21))
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(P(*(C + Vector((0, -0.06, 0))))), plane_no=Vector(P(0, -1, 0.55)).normalized(), clear_outer=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return fin(o, name, M["hair"])


style("perm", [perm_shell()])


# (the curls' picture's tile, as big as it is on the hair: four curls across it (scene/people/patterns' curls), a curl 0.05 across)
CURL_TILE = 0.2


def ama_perm_shell(name="amaPerm"):
    """(item 1567, the owner's 「我需要有阿嬤頭髮造型的客人」) a Taiwanese grandmother's set perm (阿嬤燙): short, tight and full, a round puff
    standing well off the crown and out over the ears, short at the nape. Made as the grandmother's perm is (one shell, its ink round the whole
    of it, not a ball a curl; cut by the same tilted plane), but fuller, its bumps more (34, two of its faces and more across each) and
    deeper between (its outline scalloped all round, as a perm's curls stand out of it), and as
    fine as those need (24 round, 12 down: about 330 triangles once it's cut); the tight curls themselves a picture over it, tiled by its UVs:
    each face's taken square on from the side it faces most (so a curl's as round and as big all over it: from the crown down, an equal-area
    map stretched them five to one at the nape), the seams between where the curls' scatter hides them"""
    rnd = __import__("random").Random(1567)
    curls = []
    n = 34
    for k in range(n):
        y = 1 - 2 * (k + 0.5) / n
        rr = math.sqrt(max(0.0, 1 - y * y))
        t = k * math.pi * (3 - math.sqrt(5))
        curls.append((Vector((rr * math.sin(t), y, rr * math.cos(t))), rnd.uniform(0.85, 1.15)))
    cut_n = Vector((0, -1, 0.55)).normalized()
    bm = bmesh.new()
    seg, rings = 24, 12
    grid = []
    for i in range(rings + 1):
        th = math.pi * i / rings
        row = []
        for j in range(seg):
            ph = 2 * math.pi * j / seg
            d = Vector((math.sin(th) * math.sin(ph), math.cos(th), math.sin(th) * math.cos(ph)))
            bump = 0.0
            for c, k in curls:
                a = math.acos(max(-1.0, min(1.0, d.dot(c))))
                W = 0.4 * k
                if a < W:
                    # (each rounded, falling away from its top all the way down: deep between it and the next, as each curl stands)
                    bump = max(bump, 0.085 * k * (1 - (a / W) ** 2))
            # (a round puff: fullest over the crown and out at the sides above the ears, as the rollers leave it; drawn in to the scalp at
            # its edge, so it sits on the head there)
            full = 0.012 + 0.024 * max(0.0, d.y + 0.15) + 0.012 * max(0.0, 1 - abs(d.y - 0.25) / 0.5) * (1 - abs(d.z))
            edge = max(0.0, -(d * R - Vector((0, -0.06, 0))).dot(cut_n))
            hug = min(1.0, edge / 0.08) ** 0.7
            row.append(bm.verts.new(P(*(C + d * (R + 0.004 + (full + bump) * hug)))))
        grid.append(row)
    grid = grid[1:-1]
    for i in range(len(grid) - 1):
        for j in range(seg):
            j2 = (j + 1) % seg
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j2], grid[i][j2]))
    ladder_fill(bm, grid[0][::-1])
    ladder_fill(bm, grid[-1])
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(P(*(C + Vector((0, -0.06, 0))))), plane_no=Vector(P(0, -1, 0.55)).normalized(), clear_outer=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        # (three's frame: Blender's x, z, -y)
        nx, ny, nz = abs(f.normal.x), abs(f.normal.z), abs(f.normal.y)
        for lo in f.loops:
            X, Y, Z = lo.vert.co.x, lo.vert.co.z, -lo.vert.co.y
            u, v = (X, Z) if ny >= nx and ny >= nz else (Z, Y) if nx >= nz else (X, Y)
            lo[uv].uv = (u / CURL_TILE, v / CURL_TILE)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return fin(o, name, M["curl"])


style("amaPerm", [ama_perm_shell()])
# (bald on top: a ring of hair round the back and the sides only)
ring = lathe("baldring", [(C.y + 0.07, R + 0.016), (C.y + 0.03, R + 0.024), (C.y - 0.06, R + 0.022), (C.y - 0.11, R - 0.004)],
             M["hair"], seg=10, a0=math.pi * 0.4, a1=math.pi * 1.6, solid=0.012)
style("bald", [ring])
# ---- (item 1778, the owner's 「這飛機頭很怪，給你參考。」, with a shot of it: a black bowl over the head and on its top two cones seen end
# on, an "8") the pompadour (リーゼント) as it's worn: the hair combed straight back off the face all round, slicked flat down the sides and
# over the back to meet low in the middle at the nape (the duck's tail), and off the brow one big roll pushed up and forward out over the
# forehead, its front curling under; the light on the top of the roll the game's own (FolkHairGloss: FolkFigure's folkMaterial draws a streak
# of it on each lock, in a lighter shade of the hair, so black hair shows its shape, not a black lump). One shell of quads, not cones stuck on a cap: its columns the comb's lines, each
# where the head is cut by a plane through one line low through it, from in the face (POMP_F) back to in the neck (POMP_B), so over the top
# they run straight back, down the sides back and down, and they all come together toward the nape; its rows across them; the roll the
# middle columns' fronts drawn out to a profile, less and less toward its sides (a round top, steep sides), none past them
def _pomp_dir(b, e):
    b, e = math.radians(b), math.radians(e)
    return Vector((math.sin(b) * math.cos(e), math.sin(e), math.cos(b) * math.cos(e)))


POMP_B = _pomp_dir(180.0, -62.0)
POMP_F = _pomp_dir(0.0, -38.0)
POMP_A = (POMP_F - POMP_B).normalized()
POMP_M = (POMP_F + POMP_B) / 2
POMP_H = (POMP_F - POMP_B).length / 2
POMP_N = POMP_A.cross(Vector((1.0, 0.0, 0.0)))
# (its hairline: the elevation (degrees) at a bearing (degrees from the front): over the brow, back at the temples (a man's), down the
# sideburn; round the ear none (the ear stands out through the hair, as with every style: there the side's lowest comb line is its edge);
# the nape coming down to a point in the middle, the duck's tail)
POMP_LINE = [(0, 23.0), (16, 24.0), (28, 33.0), (36, 33.0), (46, 21.0), (54, 8.0), (60, -2.0), (66, -60.0), (125, -60.0), (140, -27.0),
             (158, -31.0), (172, -37.0), (180, -40.0)]
# (hairs whose edges aren't cut into lock tips (scallop, at the end): the pompadours', combed back clean, their tail a point)
# (the locks of folkhair.py have ends of their own)
HAIR_UNCUT = {f"Folk_hair_{n}" for n in folkhair.STYLES}


def pomp_line(b):
    b = min(180.0, abs(math.degrees(b)))
    for (b0, e0), (b1, e1) in zip(POMP_LINE, POMP_LINE[1:]):
        if b0 <= b <= b1:
            f = (b - b0) / (b1 - b0)
            f = f * f * (3 - 2 * f)
            return math.radians(e0 + (e1 - e0) * f)
    return math.radians(POMP_LINE[-1][1])


def pomp_way(psi):
    """the comb line `psi` (radians; 0 straight over the top, + toward +x): its point (a direction from the head's middle) at s, 0 at POMP_B
    to 1 at POMP_F, the long way round, over the head"""
    n = Vector((1.0, 0.0, 0.0)) * math.cos(psi) - POMP_N * math.sin(psi)
    d = n.dot(POMP_M)
    c = n * d
    rho = math.sqrt(max(1e-9, 1 - d * d))
    w = c - POMP_M
    m = w.length
    w = w / m if m > 1e-9 else -POMP_M.normalized()
    tb = math.atan2(-m / rho, -POMP_H / rho) + 2 * math.pi
    tf = math.atan2(-m / rho, POMP_H / rho)

    def at(s):
        t = tb - s * (tb - tf)
        return c + (POMP_A * math.cos(t) + w * math.sin(t)) * rho
    return at


def pomp_in(d):
    return math.asin(max(-1.0, min(1.0, d.y))) > pomp_line(math.atan2(d.x, d.z))


def pomp_span(at):
    """how far along a comb line it's in the hair: (in from the nape, out at the hairline in front)"""
    n = 600
    ins = [pomp_in(at(k / n)) for k in range(n + 1)]
    a = ins.index(True)
    b = n - ins[::-1].index(True)

    def edge(lo, hi):
        want = pomp_in(at(hi))
        for _ in range(30):
            m = (lo + hi) / 2
            lo, hi = (lo, m) if pomp_in(at(m)) == want else (m, hi)
        return (lo + hi) / 2
    return (edge((a - 1) / n, a / n) if a > 0 else 0.0), (edge(b / n, (b + 1) / n) if b < n else 1.0)


def pomp_shell(name, prof, wide, side=1.0, cols=14, back=(0.1, 0.21, 0.32, 0.43), crest=4, about=(0.2, 0.19), round_=0.42, dome=2.5, ridge=0.02,
               warp=1.25, sharp=3.0, tail=0.006, fill=0.009):
    """a pompadour's shell; `prof` its roll's profile up the middle (three's (z, y) from the head's middle), from where it leaves the crown
    to the hairline, a row at each point, and `wide` its half-width at each; `side` how far round the comb lines go (radians: the last one
    the side's edge, behind the ear); `cols` faces across; `back` the rows behind the roll (fractions of the way from the nape); `crest` the
    profile's point at the top of the roll (the picture's sheen there); `about` the middle of the roll (z, y) its profile's drawn in toward at
    its sides, by `round_` at its very edge and as `dome` says between (2 a ball, more a loaf with full corners); `ridge` how far the comb's furrows stand in and out of it
    (of the way out from its middle); `warp` the comb lines closer together over the top; `sharp` how steep the roll's sides; `tail` how deep
    the crease down the back; `fill` how full the back"""
    psis = [side * math.copysign(abs(2 * j / cols - 1) ** warp, 2 * j / cols - 1) for j in range(cols + 1)]
    ways = [pomp_way(p) for p in psis]
    spans = [pomp_span(w) for w in ways]
    mid = cols // 2
    # (the rows: `back` of the way from the nape, then one at each point of the roll's profile, from where the middle column's at its first;
    # the same on every column, so each row runs straight across them (moved along some and not their neighbours, faces were sheared into
    # slivers))
    s0, s1 = spans[mid]
    want = math.atan2(prof[0][1], prof[0][0])

    def ang(t):
        d = ways[mid](s0 + (s1 - s0) * t)
        g = math.atan2(d.y, d.z)
        return g + 2 * math.pi if g < -math.pi / 2 else g
    lo, hi = 0.0, 1.0
    for _ in range(40):
        m = (lo + hi) / 2
        lo, hi = (m, hi) if ang(m) > want else (lo, m)
    q = len(prof) - 1
    tq = [0.0] + list(back) + [lo + (1 - lo) * i / q for i in range(q + 1)]
    nb = len(back) + 1
    rows = len(tq)

    def off(t, e, d):
        # (off the scalp: in close along its edges (it lies on the head there), slicked flat down the sides, fuller over the back and the top;
        # never under 1.2 cm, the head's points (and its ink) not through it between its corners)
        k = max(0.0, min(1.0, t / 0.2, (1 - t) / 0.18, e / 0.2))
        return 0.012 + k * (0.003 + fill * (1 - d.x * d.x) + 0.008 * max(0.0, d.y) ** 1.5)
    vs = [[None] * (cols + 1) for _ in range(rows)]
    for j in range(cols + 1):
        a, b = spans[j]
        e = 1 - abs(psis[j]) / side
        for i in range(rows):
            t = tq[i]
            d = ways[j](a + (b - a) * t).normalized()
            vs[i][j] = C + d * (R + off(t, e, d))
    # (the roll, item 1803: each comb line keeps its own place across it, from the crown over the top and round under to the brow, so its
    # locks run on without a break; its profile drawn in toward its middle at the sides (round across: a loaf's end, not a box's), wider at
    # its front than at the crown, the locks turn about standing a little proud of the ones beside them (combed), all of it out of the scalp
    # less and less near its sides (steep), none past them)
    c = nb + crest
    us = [abs(vs[c][j].x - C.x) / wide[crest] for j in range(cols + 1)]
    for j in range(cols + 1):
        u = us[j]
        if u >= 1:
            continue
        k = (1 - u ** sharp) ** (1 / sharp)
        for i in range(nb + 1, rows - 1):
            f = i - nb
            z, y = prof[f]
            in_ = 1 - round_ * u ** dome
            comb = ridge * (-1 if (j - mid) % 2 else 1) * math.sin(math.pi * min(1.0, f / q))
            r = in_ + comb
            to = Vector((C.x + math.copysign(wide[f] * u, vs[i][j].x - C.x) if j != mid else C.x, C.y + about[1] + (y - about[1]) * r, C.z + about[0] + (z - about[0]) * r))
            vs[i][j] = vs[i][j] + (to - vs[i][j]) * k
    # (the duck's tail: down the middle of the back, where the locks from either side meet, a crease)
    for i in range(rows):
        if tq[i] < 0.5:
            d = vs[i][mid] - C
            vs[i][mid] = C + d.normalized() * (d.length - tail * min(1.0, (0.5 - tq[i]) / 0.2))
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    own = bm.faces.layers.int.new("own_uv")
    bv = [[bm.verts.new(P(*vs[i][j])) for j in range(cols + 1)] for i in range(rows)]
    for i in range(rows - 1):
        for j in range(cols):
            a_, b_, c_, d_ = bv[i][j], bv[i][j + 1], bv[i + 1][j + 1], bv[i + 1][j]
            # (each quad from a corner on its shorter diagonal, so it's cut into two triangles across that one, not the long way: no needle
            # triangles where the roll's sides are drawn out over the columns beside them)
            f = bm.faces.new((a_, b_, c_, d_) if (a_.co - c_.co).length <= (b_.co - d_.co).length else (b_, c_, d_, a_))
            f[own] = 1
    # (its UVs: across, the columns a lock and a half each (the picture's 36 round it); up each column by its own length, the picture's sheen
    # (0.74 up it) on the top of the roll, where the game's band of shine lies too (FolkFigure's folkMaterial))
    # (item 1760's picture is two halves, the locks in its lower one, the whorl's in its upper: v halved, as the twin tails' are; not, and
    # the roll took the whorl's picture)
    vv = [[0.0] * (cols + 1) for _ in range(rows)]
    for j in range(cols + 1):
        s_ = [0.0]
        for i in range(1, rows):
            s_.append(s_[-1] + (vs[i][j] - vs[i - 1][j]).length)
        for i in range(rows):
            vv[i][j] = 0.06 + 0.68 * s_[i] / s_[c] if i <= c else 0.74 + 0.2 * (s_[i] - s_[c]) / max(1e-6, s_[-1] - s_[c])
    where = {bv[i][j]: (i, j) for i in range(rows) for j in range(cols + 1)}
    for f in bm.faces:
        for lp in f.loops:
            i, j = where[lp.vert]
            lp[uvl].uv = (j * 1.5 / 36, 0.5 * vv[i][j])
    o = from_bm(name, bm, M["hairGloss"])
    print("FOLK_POMP", name, rows, "rows", cols, "across, roll", sum(u < 1 for u in us), "of", cols + 1, "u", [round(u, 2) for u in us[:mid + 1]])
    return o


# (item 1803, the owner's 「然後先做飛機頭改動」: its roll up the middle, from the crown to the hairline over the brow: rising easily off the
# crown to its highest a little before the brow, a full round nose standing out over it, its furthest point half way down, and tucked back
# under it to the hairline, the shade under it; it was a wedge, its front-most point up at its top: a shark's fin from the side)
POMP_PROF = [(-0.12, 0.29), (0.0, 0.333), (0.1, 0.368), (0.19, 0.394), (0.265, 0.402), (0.33, 0.39), (0.38, 0.356), (0.405, 0.306),
             (0.403, 0.252), (0.376, 0.206), (0.32, 0.17), (0.25, 0.118)]
POMP_WIDE = [0.17, 0.2, 0.22, 0.235, 0.244, 0.248, 0.248, 0.244, 0.235, 0.216, 0.188, 0.16]
style("pomp", [pomp_shell("pompshell", POMP_PROF, POMP_WIDE)])
# (the bōsōzoku's: bigger all round, a tall ball of it standing up off the brow and out over it, above his hachimaki (round the head at the
# hairline); the back of his head less full, so the band shows over it)
POMP_BIG = [(-0.13, 0.285), (-0.05, 0.338), (0.035, 0.406), (0.125, 0.462), (0.225, 0.492), (0.318, 0.488), (0.394, 0.448), (0.437, 0.386),
            (0.445, 0.316), (0.418, 0.254), (0.36, 0.206), (0.26, 0.115)]
POMP_BIG_WIDE = [0.16, 0.19, 0.216, 0.24, 0.258, 0.27, 0.278, 0.28, 0.27, 0.243, 0.205, 0.16]
style("pompBig", [pomp_shell("pompshell", POMP_BIG, POMP_BIG_WIDE, about=(0.22, 0.27), round_=0.62, dome=2.2, sharp=4.0, fill=0.004)])
HAIR_UNCUT |= {"Folk_hair_pomp", "Folk_hair_pompBig"}
def clump(name, frm, to, r, flat=0.5, n=3, m=3):
    """a clump of hair combed along the head: from `frm` (bearing, elevation), its root a little under the hair's face, round the head to
    `to` (bearing, elevation, how far off the head its point stands), lifting off it and narrowing to that point; `r` its half-width at the
    root, `flat` its thickness against its width"""
    n0 = (head_at(*frm) - C).normalized()
    n1 = (head_at(to[0], to[1]) - C).normalized()
    ang = n0.angle(n1)

    def round_to(t):
        return n0 if ang < 1e-4 else (n0 * math.sin((1 - t) * ang) + n1 * math.sin(t * ang)) / math.sin(ang)
    way = [(C + round_to(i / n) * (R + HT * 0.4 + to[2] * (i / n) ** 2), round_to(i / n)) for i in range(n + 1)]
    bm = bmesh.new()
    rings = []
    for i in range(n):
        p, out = way[i]
        across = (way[i + 1][0] - p).normalized().cross(out).normalized()
        # (swelling out of the hair from a narrow root, so it rises from it with no edge, then narrowing to its point)
        w = r * max(0.2, min(1.0, (i / n / 0.3) ** 0.6)) * (1 - i / n) ** 0.75
        rings.append([bm.verts.new(P(*(p + across * math.cos(2 * math.pi * j / m) * w + out * math.sin(2 * math.pi * j / m) * w * flat))) for j in range(m)])
    tip = bm.verts.new(P(*way[n][0]))
    for i in range(n - 1):
        for j in range(m):
            bm.faces.new((rings[i][j], rings[i][(j + 1) % m], rings[i + 1][(j + 1) % m], rings[i + 1][j]))
    for j in range(m):
        bm.faces.new((rings[-1][j], rings[-1][(j + 1) % m], tip))
    bm.faces.new(rings[0][::-1])
    return from_bm(name, bm, M["hair"])


# (spiky: a schoolboy's cut in clumps combed round the head from the crown, each lifting off it to a point at its end: a fringe of points over
# the brow, one at each temple and over each ear, the back's down to a ragged nape, and a few standing up off the top and the crown; once a
# ring of cones stood straight out of a smooth cap, a hedgehog's)
SPIKY = (
    [((ar, 1.3), (at, 0.3, 0.035), 0.085) for ar, at in ((-0.7, -0.48), (-0.2, -0.12), (0.3, 0.24), (0.8, 0.6))]
    + [((sd * 0.9, 1.15), (sd * 1.12, 0.22, 0.03), 0.08) for sd in (-1, 1)]
    + [((sd * 1.6, 1.1), (sd * 1.62, 0.2, 0.03), 0.08) for sd in (-1, 1)]
    + [((math.pi + d * 0.5, 1.25), (math.pi + d, -0.3, 0.035), 0.085) for d in (-1.0, -0.35, 0.3, 0.95)]
    + [((math.pi + d, 1.4), (math.pi + d * 1.5, 0.95, 0.13), 0.075) for d in (-0.35, 0.3)]
    + [((sd * 0.3, 1.0), (math.pi - sd * 0.5, 1.3, 0.11), 0.075) for sd in (-1, 1)]
)
spikes = [clump(f"spike{k}", frm, to, r) for k, (frm, to, r) in enumerate(SPIKY)]
style("spiky", [back_shell(), crown()] + spikes)
def hair_cap(name, hairline, seg=14, rings=4, full=0.02):
    """a cap of hair in clean quads: every column from the crown down to the hairline (`hairline(bearing)` its elevation there, bearing 0 the
    front), a little off the head and fuller over the top, drawn in to the scalp along its edge so it sits on the head there; a ring of
    thin triangles only round the very top of the crown. (The other styles' shells are balls cut by planes, which leaves slivers and odd
    faces along each cut and a pole at the top: the owner saw the gyaru's in the wireframe)"""
    bm = bmesh.new()
    shell = bm.faces.layers.int.new("hair_shell")
    top = bm.verts.new(P(*(C + Vector((0, 1, 0)) * (R + HT * 1.4 + full + 0.008))))
    cols = []
    for j in range(seg):
        a = 2 * math.pi * j / seg - math.pi
        e_h = hairline(a)
        col = []
        for i in range(1, rings + 1):
            t = i / rings
            e = math.pi / 2 - (math.pi / 2 - e_h) * t
            hug = 1 - 0.55 * t ** 4
            col.append(bm.verts.new(P(*head_at(a, e, (HT * 1.4 + full * max(0.0, math.sin(e)) + 0.008) * hug + 0.002))))
        cols.append(col)
    for j in range(seg):
        j2 = (j + 1) % seg
        for i in range(rings - 1):
            bm.faces.new((cols[j][i], cols[j2][i], cols[j2][i + 1], cols[j][i + 1]))
    # (the crown shut by a ladder across its first ring, raised a little to the point it had)
    bm.verts.remove(top)
    ladder_fill(bm, [cols[j][0] for j in range(seg)][::-1])
    # (item 1760: a shell, as whorl_ball's are: its faces near the whorl drawn from the whorl's picture)
    for f in bm.faces:
        f[shell] = 1
    return from_bm(name, bm, M["hair"])


def drill(name, top, down, length, r0, turns=2.2, sides=5, rings=7):
    """a ringlet (蝮艾?潦) hanging from `top` along `down`: a lock twisted round on itself, two spiral ridges running round it to its tip,
    swelling a little below its root and narrowing to a point; clean quads, a fan only at its tip and a cap at its root (in the hair)"""
    d = down.normalized()
    u = d.cross(Vector((0, 0, 1)))
    if u.length < 1e-3:
        u = d.cross(Vector((1, 0, 0)))
    u.normalize()
    w = d.cross(u).normalized()
    bm = bmesh.new()
    rings_v = []
    for i in range(rings + 1):
        t = i / rings
        c = top + d * length * t
        rr = r0 * (1 - 0.72 * t ** 1.2) * (0.78 + 0.22 * math.sin(math.pi * min(1.0, t * 2.5)))
        ring = []
        for k in range(sides):
            th = 2 * math.pi * k / sides
            ridge = 1 + 0.26 * math.sin(2 * th - 2 * math.pi * turns * t)
            ring.append(bm.verts.new(P(*(c + (u * math.cos(th) + w * math.sin(th)) * rr * ridge))))
        rings_v.append(ring)
    tip = bm.verts.new(P(*(top + d * (length + r0 * 0.35))))
    for i in range(rings):
        for k in range(sides):
            k2 = (k + 1) % sides
            bm.faces.new((rings_v[i][k], rings_v[i][k2], rings_v[i + 1][k2], rings_v[i + 1][k]))
    for k in range(sides):
        bm.faces.new((rings_v[-1][k], rings_v[-1][(k + 1) % sides], tip))
    bm.faces.new(rings_v[0][::-1])
    return from_bm(name, bm, M["hair"])


# (gyaru: long, big and full, a fringe over the brows, the back down past the shoulders, and a ringlet down each side from behind the ear (it
# was three balls stacked up each side, and the cap two cut balls))
long_back2 = lathe("longback2", [(C.y + 0.05, R + 0.016), (C.y - 0.08, R + 0.018), (C.y - 0.2, 0.25), (C.y - 0.4, 0.22)],
                   M["hair"], seg=7, a0=math.pi * 0.58, a1=math.pi * 1.42, solid=0.018)
gyaru_cap = hair_cap("gyarucap", lambda a: 0.35 - 0.95 * (lambda x: x * x * (3 - 2 * x))(min(1.0, abs(a) / math.pi)), full=0.03)
# (from behind the ear (100 degrees round), not before it: it was in among the ear and the earring)
ringlets = [drill(f"ringlet{sd}", head_at(sd * 1.75, -0.1, 0.035), Vector((sd * 0.12, -1, -0.04)), 0.3, 0.056) for sd in (-1, 1)]
style("gyaru", [gyaru_cap, long_back2] + ringlets)

# ===================================================================== what some of them have about them
EY = 0.015


def acc(name, objs):
    return join(objs, f"Folk_acc_{name}") if len(objs) > 1 else fin(objs[0], f"Folk_acc_{name}", objs[0].data.materials[0])


# (glasses: a round-cornered frame round each eye, a bridge, arms back to the ears)
gl = []
for sd in (-1, 1):
    ex = sd * 0.09
    ring = []
    for i in range(8):
        t = 2 * math.pi * i / 8 + math.pi / 16
        c_, s_ = math.cos(t), math.sin(t)
        ring.append(on_head(ex + 0.05 * math.copysign(abs(c_) ** 0.7, c_), EY + 0.04 * math.copysign(abs(s_) ** 0.7, s_), 0.022)[0])
    gl.append(tube(f"gl{sd}", ring, 0.0055, M["frame"], cyclic=True))
    a_out = math.asin(0.143 / R)
    arm = [on_head(sd * 0.143, EY + 0.012, 0.022)[0]] + [head_at(sd * (a_out + (math.radians(84) - a_out) * k / 2), math.asin((EY + 0.012) / R), 0.012 + 0.01 * (1 - k / 2)) for k in range(1, 3)]
    gl.append(tube(f"ga{sd}", arm, 0.0045, M["frame"]))
gl.append(tube("gb", [on_head(x, EY + 0.012 + 0.006 * (1 - (x / 0.033) ** 2), 0.024)[0] for x in (-0.033, 0, 0.033)], 0.005, M["frame"]))
acc("glasses", gl)
# (a moustache: two soft wings under the nose, in the hair's colour)
acc("moustache", [tube(f"mo{sd}", [on_head(sd * (0.012 + 0.036 * u), -0.07 + 0.008 * math.sin(math.pi * u) - 0.01 * u * u, 0.006)[0] for u in (0, 0.33, 0.66, 1)], 0.0095, M["hair"]) for sd in (-1, 1)])
# (headphones: a band over the crown, a cup on each ear)
band = tube("hpb", [head_at(math.radians(90) * (2 * u - 1), math.radians(90) * (1 - abs(2 * u - 1)) ** 0.6, 0.03) for u in [k / 10 for k in range(11)]], 0.012, M["phones"])
cups = []
for sd in (-1, 1):
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.06, depth=0.04, location=P(sd * (R + 0.03), C.y - 0.01, 0))
    cy = active()
    cy.rotation_euler = (0, math.pi / 2, 0)
    cups.append(fin(cy, f"cup{sd}", M["cup"]))
acc("phones", [band] + cups)
# (a straw sun hat: a wide brim, its crown and a ribbon round it)
brim = lathe("brim", [(C.y + 0.17, 0.2), (C.y + 0.15, 0.33), (C.y + 0.13, 0.38)], M["straw"], seg=10, solid=0.012)
hcrown = lathe("hcrown", [(C.y + 0.16, 0.25), (C.y + 0.26, 0.24), (C.y + 0.32, 0.18), (C.y + 0.333, 0.08)], M["straw"], seg=10, shut=(False, True))
# (the ribbon a band on the crown, no thickness: it lies on it)
ribbon_ = lathe("hrib", [(C.y + 0.165, 0.2525), (C.y + 0.205, 0.2485)], M["red"], seg=10)
acc("sunhat", [brim, hcrown, ribbon_])
# (a camera on a strap round the neck, on the chest)
cam_at = on_body(0.0, 0.47, 0.03)
bpy.ops.mesh.primitive_cube_add(size=1, location=P(*cam_at))
cb = active()
cb.scale = (0.13, 0.045, 0.08)
bpy.ops.object.transform_apply(scale=True)
fin(cb, "camb", M["dark"], smooth=False)
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.03, depth=0.05, end_fill_type="NOTHING", location=P(*(cam_at + Vector((0.015, 0, 0.04)))))
ln = active()
ln.rotation_euler = (math.pi / 2, 0, 0)
fin(ln, "camlens", M["frame"])
strap = tube("camstrap", [on_body(-0.05, 0.5, 0.01), on_body(-0.12, 0.58, 0.004), Vector((-0.14, 0.62, 0.0)), Vector((0, 0.6, -0.18)),
                          Vector((0.14, 0.62, 0.0)), on_body(0.12, 0.58, 0.004), on_body(0.05, 0.5, 0.01)], 0.006, M["dark"])
acc("camera", [cb, ln, strap])


# (the body as it's made: the lathe leaves three of the outline's points out, and it's twelve flat sides round, not round: between their
# corners its faces are in by up to 3.4 per cent of its radius (near a centimetre at its widest), and what was laid on the round it's
# turned from stood off them by that much more there)
BODY_RINGS = [q for k, q in enumerate(PROFILE) if k not in (0, 2, 5)]
BODY_SIDES = 12


def r_made(y):
    """the radius of the body's rings at height y, as made (BODY_RINGS: the outline the lathe is given)"""
    y = max(BODY_RINGS[0][0], min(BODY_RINGS[-1][0], y))
    for (y0, r0), (y1, r1) in zip(BODY_RINGS, BODY_RINGS[1:]):
        if y0 <= y <= y1:
            return r0 + (r1 - r0) * (y - y0) / max(1e-6, y1 - y0)
    return BODY_RINGS[-1][1]


def on_shirt(phi, y, out):
    """the point `out` off the body as it's made, at bearing `phi` (0 its front, +z; pi/2 its side, +x; pi its back) and height y: off its
    flat faces, along the round's own normal there (its slope taken over a few centimetres, so what's laid along it doesn't kink at the
    outline's corners); and that normal"""
    half = math.pi / BODY_SIDES
    d = (phi % (2 * half)) - half
    r = r_made(y) * math.cos(half) / math.cos(d)
    lo, hi = max(BODY_RINGS[0][0], y - 0.03), min(BODY_RINGS[-1][0], y + 0.03)
    dr = (r_made(hi) - r_made(lo)) / max(1e-6, hi - lo)
    n = Vector((math.sin(phi), -dr, math.cos(phi))).normalized()
    return Vector((r * math.sin(phi), y, r * math.cos(phi))) + n * out, n


def body_way(ctrl, out, tol=0.002):
    """a smooth way over the body through `ctrl` [(bearing in degrees, height)...]: a centripetal Catmull-Rom spline through them, in the
    body's own terms (round it, as a length at about its radius, and up it), so it turns only where they do and has no corner anywhere;
    laid `out` off the body as it's made, as few points as follow it to within `tol`: one wherever it crosses one of the body's creases (the
    lines down it between its flat sides, the rings round it where its outline turns), so the straight run between two lies on one flat
    face, never cutting in across a crease; and as many more as its own bends want"""
    K = 0.24
    cp = [Vector((math.radians(a) * K, y)) for (a, y) in ctrl]
    cp = [cp[0] * 2 - cp[1]] + cp + [cp[-1] * 2 - cp[-2]]
    fine = []
    for i in range(1, len(cp) - 2):
        p0, p1, p2, p3 = cp[i - 1], cp[i], cp[i + 1], cp[i + 2]
        t1 = (p1 - p0).length ** 0.5
        t2 = t1 + (p2 - p1).length ** 0.5
        t3 = t2 + (p3 - p2).length ** 0.5
        for k in range(48):
            t = t1 + (t2 - t1) * k / 48
            a1 = p0 * ((t1 - t) / t1) + p1 * (t / t1)
            a2 = p1 * ((t2 - t) / (t2 - t1)) + p2 * ((t - t1) / (t2 - t1))
            a3 = p2 * ((t3 - t) / (t3 - t2)) + p3 * ((t - t2) / (t3 - t2))
            b1 = a1 * ((t2 - t) / t2) + a2 * (t / t2)
            b2 = a2 * ((t3 - t) / (t3 - t1)) + a3 * ((t - t1) / (t3 - t1))
            fine.append(b1 * ((t2 - t) / (t2 - t1)) + b2 * ((t - t1) / (t2 - t1)))
    fine.append(cp[-2])
    # (the creases crossed, put in where they're crossed, each to be kept)
    side = 2 * math.pi / BODY_SIDES
    rings = [y for y, _ in BODY_RINGS]
    pts, keep = [], []
    for q0, q1 in zip(fine, fine[1:]):
        pts.append(q0)
        keep.append(False)
        f0, f1 = q0.x / K, q1.x / K
        cuts = []
        for c in range(math.floor(min(f0, f1) / side) + 1, math.floor(max(f0, f1) / side) + 1):
            cuts.append((c * side - f0) / (f1 - f0))
        for y in rings:
            if (q0.y - y) * (q1.y - y) < 0:
                cuts.append((y - q0.y) / (q1.y - q0.y))
        for u in sorted(cuts):
            if 1e-4 < u < 1 - 1e-4:
                pts.append(q0.lerp(q1, u))
                keep.append(True)
    pts.append(fine[-1])
    keep.append(False)
    keep[0] = keep[-1] = True
    on = [on_shirt(q.x / K, q.y, out) for q in pts]
    xyz = [p_ for p_, _ in on]

    # (Douglas-Peucker between the points that are kept anyway)
    def thin(i, j, kept):
        a_, b_ = xyz[i], xyz[j]
        ab = b_ - a_
        far, at = -1.0, -1
        for k in range(i + 1, j):
            v = xyz[k] - a_
            d = (v - ab * (v.dot(ab) / max(1e-12, ab.dot(ab)))).length
            if d > far:
                far, at = d, k
        if far > tol:
            kept.add(at)
            thin(i, at, kept)
            thin(at, j, kept)

    kept = {k for k, f in enumerate(keep) if f}
    marks = sorted(kept)
    for i, j in zip(marks, marks[1:]):
        thin(i, j, kept)
    return [on[k] for k in sorted(kept)]


def carry(n, t0, t1):
    """`n`, square to the way `t0`, turned as the way turns to `t1` (a belt bending, not twisting)"""
    v = n.copy()
    v.rotate(t0.rotation_difference(t1))
    return (v - t1 * v.dot(t1)).normalized()


def band(name, pts, ups, w, t, mat):
    """a flat belt through `pts` (three's frame), `w` wide and `t` thick, its ends closed: its broad face toward `ups` where one's given (the
    body's normals where it lies on it), and where not (None: where it leaves the body for the bag it's made fast to) as the belt would turn
    there, carried on from the nearest given along it. Its face and its two edges; not its underside, 3 mm off the shirt all along and never
    to be seen (the owner's rule on faces: a strap's no more than a hundred)"""
    m = len(pts)
    tans = [(pts[min(k + 1, m - 1)] - pts[max(k - 1, 0)]).normalized() for k in range(m)]
    ns = [None if u is None else (u - tans[k] * u.dot(tans[k])).normalized() for k, u in enumerate(ups)]
    first = next(k for k in range(m) if ns[k] is not None)
    for k in range(first - 1, -1, -1):
        ns[k] = carry(ns[k + 1], tans[k + 1], tans[k])
    for k in range(first + 1, m):
        if ns[k] is None:
            ns[k] = carry(ns[k - 1], tans[k - 1], tans[k])
    bm = bmesh.new()
    rows = []
    # (`w` one width all along, or one for each point (item 1754: the backpack's straps padded and wide down the chest, webbing under the arm))
    ws = list(w) if isinstance(w, (list, tuple)) else [w] * m
    for p_, tan, nn, w_ in zip(pts, tans, ns, ws):
        side = tan.cross(nn).normalized()
        rows.append([bm.verts.new(P(*(p_ + side * (sx * w_ / 2) + nn * (sy * t / 2)))) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    for k in range(len(rows) - 1):
        # (its face (sy +1), its two edges (sx -1, +1); not the underside, 2)
        for i in (0, 1, 3):
            bm.faces.new((rows[k][i], rows[k][(i + 1) % 4], rows[k + 1][(i + 1) % 4], rows[k + 1][i]))
    bm.faces.new(rows[0])
    bm.faces.new(list(reversed(rows[-1])))
    return from_bm(name, bm, mat)


# (a shoulder strap's way over the body between where it leaves the bag's top and where it goes back under the bag's foot, for the right
# side (+x; the left's the same the other way round): [(bearing in degrees, height)], the owner's own points for it (2026-11-10): behind the
# shoulder, over its top (just behind the side, beside the head: its inner edge 1.2 cm under the head), down the front of the chest half
# way round from the middle to the side, then in one long easy curve round and back: under the arm at the side (its lower edge 3 cm over
# the mitten's top, 0.32), across the back and down to the bag's foot. Side on, one smooth arc from the shoulder out over the chest and
# back to the bag's foot: no straight runs along the side, no corner)
BELT_WAY = [(137, 0.535), (108, 0.556), (82, 0.556), (64, 0.54), (54, 0.515), (50, 0.49), (52, 0.465), (60, 0.445), (72, 0.43), (88, 0.415), (108, 0.395), (130, 0.35), (150, 0.28)]
# (how far its underside is off the shirt: two to five millimetres, the shirt's flat sides and all)
BELT_GAP = 0.0035
# (item 1754, the owner's 「後背包的背袋，長得真的不大對，修好看一些」: on the student BELT_WAY read as a hook on the chest, a thin strap over
# the shoulder curling a few centimetres down the chest and back out under the sleeve (item 1729's). The sleeve hides the body only from 74
# to 100 degrees round, 0.42 to 0.52 up (measured: rays out from the body), and the chest is all in front of it, so any strap down the chest
# turns back into the armpit in sight; tried: down the chest to 0.37 and round under the cuff (a bigger C, a bar along the side), straight
# down beside the sleeve and tucked in tight (a tighter curl). What makes it a backpack's is a backpack's harness: the straps padded and
# wide (PACK_PAD) over the shoulder and down the chest, close to the sleeve's front (54 degrees), tucked under it into the armpit (70 to 86
# degrees, 0.42 to 0.40), webbing (PACK_WEB) from there round the back to the bag's foot; and the chest strap across between them
# (PACK_CHEST, over them, its ends under their middles): an H on the chest, front on and three quarters, not two hooks)
# (and then, Origin's: from three quarters in front and from the side, over the shoulder it was still a C, a hook round the sleeve: the
# strap came down the chest at 54 degrees and turned back under the sleeve at 0.40 to 0.42 up, below where the sleeve hides the body (seen
# from the side, 75 to 100 degrees round and 0.42 to 0.52 up; from three quarters in front, from 75 degrees on), so the turn and the webbing
# after it showed under the sleeve. Now down the front of the armpit (67 degrees, the pad's outer edge against the sleeve's front), its turn
# in at 0.45 to 0.47 into what the sleeve hides, the pad narrowed to the webbing by then (PACK_PAD_Y), on under the sleeve and out behind it
# to the bag's foot: from in front over the shoulder and down, from three quarters over the shoulder and in under the arm, from the side
# only its arch over the shoulder)
BACKPACK_WAY = [(137, 0.535), (108, 0.556), (86, 0.556), (74, 0.542), (68, 0.518), (67, 0.494), (68, 0.472), (72, 0.459), (78, 0.452),
                (88, 0.447), (98, 0.442), (110, 0.43), (128, 0.37), (150, 0.28)]
# (its straps padded and wide over the shoulder and down the chest, webbing from the armpit to the bag's foot: widths by height, the one
# blended into the other between these two)
PACK_PAD, PACK_WEB, PACK_PAD_Y = 0.044, 0.026, (0.445, 0.48)
# (the chest strap: its way from the middle out to the right strap's middle (the left's the same the other way), dipping a little at the
# middle as a strap pulled across a round chest does; its width)
PACK_CHEST = [(0, 0.482), (34, 0.485), (67, 0.49)]
PACK_CHEST_W = 0.018


def straps(name, top, foot, mat, w=0.034, t=0.007, belt_way=BELT_WAY, width=None):
    """a bag's two shoulder straps, laid on the body as a randoseru's lie on a child (the owner's, 2026-11-10: they turned down the chest in a
    hard fold and ran from it straight back through the air to the bag's foot, over the arm; before that, straight through the body): from
    under the bag's top up the back and in an arch over the shoulder, straight down the chest, round in a wide U at the chest's foot above the
    hand, round the side and the back and down to the bag's foot (BELT_WAY), smooth all the way; off the body as it's made by half the strap
    and BELT_GAP. `top(sd)`, `foot(sd)`: where each side's is made fast to the bag (and the way the bag faces there: not used, the belt goes
    to it as it bends): the belt starts and ends on the body under them, and goes on to them where they're further off it than its own
    thickness and a little. `belt_way` the way (the backpack's its own, BACKPACK_WAY); `width(p)` its width at each point where given (w
    where not)"""
    out = t / 2 + BELT_GAP
    objs = []
    for sd in (-1, 1):
        ends = [top(sd)[0], foot(sd)[0]]
        under = [(math.degrees(math.atan2(e.x, e.z)), e.y) for e in ends]
        way = body_way([under[0]] + [(sd * a, y) for (a, y) in belt_way] + [under[1]], out)
        pts, ups = [p_ for p_, _ in way], [n_ for _, n_ in way]
        for k, e in enumerate(ends):
            if (e - (pts[0] if k == 0 else pts[-1])).length > t + 0.012:
                if k == 0:
                    pts.insert(0, e)
                    ups.insert(0, None)
                else:
                    pts.append(e)
                    ups.append(None)
        objs.append(band(f"{name}{sd}", pts, ups, [width(p_) for p_ in pts] if width else w, t, mat))
    return objs


TAU = math.radians(12)


def randoseru(name):
    """a randoseru, the Japanese schoolchild's hard leather satchel (the owner's: not a red brick): taller than it's wide (about 1 : 1.35),
    a little wider at its top than at its foot, its top rounded over from back to front; the big flap (kabuse) over its top and down the
    whole of its front to near its foot, its edge piped, the silver turn-lock at the middle of its lower edge; its sides in two steps (the
    main compartment, the front pocket a little narrower, under the flap); a silver D-ring on each side on a tab; the light caught on the
    flap's shoulder; its straps over the shoulders and round under the arms. Leaning in to the back at its top (TAU), its back against the
    body where it meets it (0.38 up)"""
    Hb, Wt, Wb = 0.335, 0.27, 0.248
    DA, DB = 0.105, 0.155
    y0, meet = 0.195, 0.38
    up = Vector((0.0, math.cos(TAU), math.sin(TAU)))
    away = Vector((0.0, math.sin(TAU), -math.cos(TAU)))
    O = Vector((0.0, y0, -rb(meet) + 0.005 - (meet - y0) / math.cos(TAU) * math.sin(TAU)))

    def at(x, y, w):
        """the bag's frame (x across, y up its back, w out from its back) to the figure's"""
        return O + Vector((x, 0.0, 0.0)) + up * y + away * w

    def half(y):
        return (Wb + (Wt - Wb) * max(0.0, min(1.0, y / Hb))) / 2

    # (its top's curve from its back over to its front: a quarter ellipse, (0.025, Hb) to (0.155, Hb - 0.095))
    def top_at(th, d=0.0):
        w, y = 0.025 + 0.13 * math.cos(th), Hb - 0.095 + 0.095 * math.sin(th)
        nw, ny = math.cos(th) / 0.13, math.sin(th) / 0.095
        k = math.hypot(nw, ny)
        return w + d * nw / k, y + d * ny / k

    def block(nm, prof, inset, bevel):
        """a block across the bag, its side's outline `prof` [(w, y)...] (convex), as wide as the bag at each height less `inset` each side,
        the edges round its sides taken off"""
        bm = bmesh.new()
        L = [bm.verts.new(P(*at(-(half(y) - inset), y, w))) for (w, y) in prof]
        R = [bm.verts.new(P(*at(half(y) - inset, y, w))) for (w, y) in prof]
        for i in range(len(prof)):
            j = (i + 1) % len(prof)
            bm.faces.new((L[i], L[j], R[j], R[i]))
        fl, fr = bm.faces.new(L), bm.faces.new(list(reversed(R)))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.bevel(bm, geom=list(set(fl.edges) | set(fr.edges)), offset=bevel, segments=1, affect="EDGES", profile=0.5)
        return from_bm(nm, bm, M["bag"], smooth=False)

    # (item 1602: its top's round over in three steps, not four (the flap a row less, 10 triangles and its outline's 10: the child was 18 over
    # the figures' 3,500 with it); its blocks under it 3 to 4 mm inside it still, 7 before)
    arc = [math.radians(a) for a in (90, 60, 30, 0)]
    th_a = math.acos((DA - 0.025) / 0.13)
    main = block(name + "main", [(0.0, 0.0), (0.0, Hb), (0.025, Hb), top_at(math.radians(67.5)), top_at(th_a), (DA, 0.0)], 0.0, 0.012)
    pocket = block(name + "pocket", [(DA - 0.01, 0.015), top_at(th_a), top_at(math.radians(45)), top_at(math.radians(22.5)), (DB, Hb - 0.095),
                                     (DB, 0.015)], 0.013, 0.008)
    # ---- the flap: over the top from the back's edge, down the front to near the foot, its lower corners rounded
    FD, yb, rc = 0.007, 0.03, 0.045
    rows = [((0.004, Hb + 0.004), 0.0)] + [(top_at(th, FD), 0.0) for th in arc]
    rows += [((DB + FD, 0.15), 0.0), ((DB + FD, yb + rc), 0.0), ((DB + FD, yb + rc * (1 - math.sin(math.pi / 4))), rc * (1 - math.cos(math.pi / 4))),
             ((DB + FD, yb), rc)]
    U = (-1.0, -0.62, -0.22, 0.22, 0.62, 1.0)
    # (each row's way out from the bag: up on the top, along the curve, out from the front)
    outw = [(0.0, 1.0)] + [(lambda th: (math.cos(th) / 0.13 / math.hypot(math.cos(th) / 0.13, math.sin(th) / 0.095),
                                        math.sin(th) / 0.095 / math.hypot(math.cos(th) / 0.13, math.sin(th) / 0.095)))(th) for th in arc] + [(1.0, 0.0)] * 4
    grid = [[at(u * (half(y) + 0.006 - shrink), y, w) for u in U] for (w, y), shrink in rows]
    bm = bmesh.new()
    vs = [[bm.verts.new(P(*p)) for p in row] for row in grid]
    for k in range(len(vs) - 1):
        for c in range(len(U) - 1):
            bm.faces.new((vs[k][c], vs[k + 1][c], vs[k + 1][c + 1], vs[k][c + 1]))
    # (a sheet: facing out, away from the bag's inside, every face as its first is)
    bm.normal_update()
    mid = Vector(P(*at(0.0, Hb * 0.5, 0.06)))
    f0 = next(iter(bm.faces))
    if (f0.calc_center_median() - mid).dot(f0.normal) < 0:
        for f in bm.faces:
            f.normal_flip()
    me = bpy.data.meshes.new(name + "flap")
    bm.to_mesh(me)
    bm.free()
    flap = bpy.data.objects.new(name + "flap", me)
    bpy.context.collection.objects.link(flap)
    fin(flap, name + "flap", M["bag"])
    # ---- its piping: round the flap's edge, down one side, along its foot, up the other
    def edge_pt(k, c, sd):
        ow, oy = outw[k]
        (w, y), shrink = rows[k]
        hw = half(y) + 0.006 - shrink
        return at(U[c] * hw + sd * 0.0015, y + oy * 0.002, w + ow * 0.002)
    # (item 1602: down every step of the top's round now, as many points as before)
    side_rows = [0, 2, 3, 4, 5, 6, 7]
    run = [edge_pt(k, 0, -1) for k in side_rows] + [edge_pt(8, 0, -1), edge_pt(8, 5, 1)] + [edge_pt(k, 5, 1) for k in reversed(side_rows)]
    piping = tube(name + "pipe", run, 0.0055, M["bagTrim"], most=len(run))
    # ---- the turn-lock at the middle of the flap's foot: a rounded silver plate, its knob
    wf = DB + FD
    lock = [at(sx * 0.026, yb + 0.03 + sy * 0.017, wf + sw) for sw in (0.0, 0.008) for sy in (-1, 1) for sx in (-1, 1)]
    bm = bmesh.new()
    lv = [bm.verts.new(P(*p)) for p in lock]
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new([lv[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.003, segments=1, affect="EDGES", profile=0.5)
    plate = from_bm(name + "lock", bm, M["silver"], smooth=False)
    bm = bmesh.new()
    knob = [[bm.verts.new(P(*at(0.011 * math.cos(2 * math.pi * k / 8), yb + 0.03 + 0.011 * math.sin(2 * math.pi * k / 8), wf + 0.008 + sw)))
             for k in range(8)] for sw in (0.0, 0.006)]
    for k in range(8):
        bm.faces.new((knob[0][k], knob[0][(k + 1) % 8], knob[1][(k + 1) % 8], knob[1][k]))
    bm.faces.new(knob[1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    knob_o = from_bm(name + "knob", bm, M["silver"])
    # ---- a D-ring on each side, on a little tab of the leather, half way up the main compartment
    rings = []
    yr = Hb * 0.55
    for sd in (-1, 1):
        x0 = sd * half(yr)
        bm = bmesh.new()
        tab = [bm.verts.new(P(*at(x0 + sd * sx, yr + sy * 0.016, 0.07 + sw * 0.012))) for sx in (0.0, 0.006) for sy in (-1, 1) for sw in (-1, 1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            bm.faces.new([tab[i] for i in f])
        rings.append(from_bm(f"{name}tab{sd}", bm, M["bagTrim"], smooth=False))
        xr = x0 + sd * 0.009
        d = [(0.058, yr - 0.006), (0.082, yr - 0.006), (0.084, yr - 0.02), (0.07, yr - 0.03), (0.056, yr - 0.02)]
        rings.append(tube(f"{name}ring{sd}", [at(xr, y, w) for (w, y) in d], 0.0035, M["silver"], cyclic=True, most=len(d)))
    # ---- the light caught on the flap: along its shoulder, left of the middle, and a short stroke down its front
    gl = []
    # (a long thin glint following the flap's curve from its shoulder down the front, left of the middle; a shorter one beside it)
    for (ks, us, lift) in (((2, 3, 4, 5), (-0.52, -0.42), 0.0016), ((2, 3), (-0.35, -0.31), 0.0016)):
        bm = bmesh.new()
        sv = []
        for k in ks:
            ow, oy = outw[k]
            (w, y), _ = rows[k]
            y_ = y if k != 5 else 0.2
            sv.append([bm.verts.new(P(*at(u * (half(y_) + 0.006), y_ + oy * lift, w + ow * lift))) for u in us])
        for k in range(len(sv) - 1):
            bm.faces.new((sv[k][0], sv[k + 1][0], sv[k + 1][1], sv[k][1]))
        bm.normal_update()
        f0 = next(iter(bm.faces))
        if (f0.calc_center_median() - mid).dot(f0.normal) < 0:
            for f in bm.faces:
                f.normal_flip()
        me = bpy.data.meshes.new(f"{name}gloss{len(gl)}")
        bm.to_mesh(me)
        bm.free()
        g = bpy.data.objects.new(f"{name}gloss{len(gl)}", me)
        bpy.context.collection.objects.link(g)
        gl.append(fin(g, f"{name}gloss{len(gl)}", M["gloss"]))
    # ---- the straps: made fast to its back near the top and at its foot's corners, round the body between
    # (their broad faces outward, as the body's normals are where they lie: away from the back)
    belts = straps(name + "s", lambda sd: (at(sd * 0.07, Hb - 0.035, -0.004), away), lambda sd: (at(sd * 0.105, 0.035, -0.004), away), M["bagStrap"])
    return [main, pocket, flap, piping, plate, knob_o] + rings + gl, belts


def backpack(name, mat, w, hgt, d, y0, round_top=0.05):
    z = -(rb(y0 + hgt / 2) + d / 2 - 0.01)
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(0, y0 + hgt / 2, z))
    b = active()
    b.scale = (w, d, hgt)
    bpy.ops.object.transform_apply(scale=True)
    bvl = b.modifiers.new("b", "BEVEL")
    bvl.width = round_top
    bvl.segments = 1
    bpy.context.view_layer.objects.active = b
    bpy.ops.object.modifier_apply(modifier="b")
    fin(b, name + "box", mat)
    # (its straps round the body, not through it, as the randoseru's; their own way (BACKPACK_WAY), padded down the chest (item 1754))
    outward = Vector((0.0, 0.0, -1.0))

    def pad(p_):
        k = min(1.0, max(0.0, (p_.y - PACK_PAD_Y[0]) / (PACK_PAD_Y[1] - PACK_PAD_Y[0])))
        k = k * k * (3 - 2 * k)
        return PACK_WEB + (PACK_PAD - PACK_WEB) * k
    belts = straps(f"{name}s", lambda sd: (Vector((sd * 0.09, y0 + hgt - 0.02, z + d / 2 - 0.02)), outward),
                   lambda sd: (Vector((sd * 0.12, y0 + 0.04, z + d / 2 - 0.02)), outward), mat, t=0.009, belt_way=BACKPACK_WAY, width=pad)
    # (and the chest strap across between them, over them: a backpack's harness, the two straps an H on the chest, not two hooks)
    over = 0.009 + BELT_GAP + 0.003
    cw = body_way([(-a, y) for (a, y) in reversed(PACK_CHEST)] + PACK_CHEST[1:], over)
    # (over the straps only at its ends: from there in it's pulled down onto the shirt (BELT_GAP and half itself off it), as a strap drawn
    # tight across a round chest is; it was 1.5 cm off the shirt all along, and from the side a rod stuck out of the chest's front)
    lo, hi = PACK_CHEST[-1][0] - 18, PACK_CHEST[-1][0] - 6
    snug = []
    for p_, n_ in cw:
        k = min(1.0, max(0.0, (abs(math.degrees(math.atan2(p_.x, p_.z))) - lo) / (hi - lo)))
        k = k * k * (3 - 2 * k)
        snug.append(p_ - n_ * (over - (BELT_GAP + 0.003)) * (1 - k))
    belts.append(band(f"{name}c", snug, [n_ for _, n_ in cw], PACK_CHEST_W, 0.005, mat))
    return [b], belts


# (item 1864: what's worn on the back in two, the bag and the belts that go round the body: sat, the bag's put down by the stool, its belts,
# shaped to the body, left out (FolkFigure's `worn` and `belts`))
_rs, _rb = randoseru("rs")
acc("randoseru", _rs)
acc("randoseruBelts", _rb)
_bk, _bkb = backpack("bp", M["pack"], 0.32, 0.3, 0.14, 0.2, 0.08)
acc("backpack", _bk)
acc("backpackBelts", _bkb)

# ---- (item 1743, the owner's 「然後帽子可以再更精緻，橘色也很好」) the schoolchild's cap as a Japanese school cap (通学帽) is: a round crown
# of six panels sewn together, a button at the top where they meet, a band round its foot, a short brim all round stitched near its edge,
# two vent eyelets each side, a name tag sewn on its left side and the black chin elastic. Its size as it was (item 1069's: big enough to
# hold the hair under it, its crown 0.315 over the head's middle), twelve sides now (two to a panel; a twelve-sided cap is cos(15 degrees) of
# its radius across its faces' middles, more than the ten-sided one's cos(18) that already held the hair's corners under it). The seams,
# stitches, band and eyelets are painted (textures/folk/cap.png: their shade in its alpha, their normals in its colour, laid over the cap's
# own colour: the game makes each child's yellow or orange), not modelled
CAP_SEG = 12
CAP_PROF = [(0.06, R + 0.05), (0.085, R + 0.045), (0.2, R + 0.0), (0.28, 0.18), (0.315, 0.07)]
# (where each part's on cap.png (v up it, the bottom row first): the crown from its rim to its top ring, a plain row (the top, the button),
# the brim from its inner edge to its outer, the tag)
CAP_CROWN_V, CAP_PLAIN_V, CAP_BRIM_V = (0.0, 0.6), 0.63, (0.66, 0.86)
CAP_TAG_UV = ((0.02, 0.89), (0.23, 0.99))
CAP_BRIM = [(0.06, R + 0.01), (0.055, R + 0.06)]
CAP_ARC = [0.0]
for (_h0, _r0), (_h1, _r1) in zip(CAP_PROF, CAP_PROF[1:]):
    CAP_ARC.append(CAP_ARC[-1] + math.hypot(_h1 - _h0, _r1 - _r0))


def cap_ring(h, r, seg=CAP_SEG):
    """a ring round the head's axis at h over its middle, its first point at the front (+z), going round toward +x"""
    return [Vector((math.sin(2 * math.pi * i / seg) * r, C.y + h, math.cos(2 * math.pi * i / seg) * r)) for i in range(seg)]


def school_cap():
    out = []
    # ---- the crown: four rows of twelve quads, its top shut by a ladder; u round it (the front at 0.5), v up it by its length
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rings = [[bm.verts.new(P(*q)) for q in cap_ring(h, r)] for h, r in CAP_PROF]
    vs = [CAP_CROWN_V[0] + (CAP_CROWN_V[1] - CAP_CROWN_V[0]) * a / CAP_ARC[-1] for a in CAP_ARC]
    for j in range(len(rings) - 1):
        for i in range(CAP_SEG):
            i2 = (i + 1) % CAP_SEG
            f = bm.faces.new([rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]])
            u0 = i / CAP_SEG + 0.5
            u1 = u0 + 1.0 / CAP_SEG
            for lp, q in zip(f.loops, ((u0, vs[j]), (u1, vs[j]), (u1, vs[j + 1]), (u0, vs[j + 1]))):
                lp[uvl].uv = q
    for f in ladder_fill(bm, rings[-1]):
        for lp in f.loops:
            lp[uvl].uv = (rings[-1].index(lp.vert) / CAP_SEG + 0.5, CAP_PLAIN_V)
    out.append(from_bm("schc", bm, M["schoolcap"]))
    # ---- the brim: its top, its outer edge, its underside (its inner edge in under the crown's rim and the hair, never seen); v out it
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    T = 0.008
    top = [[bm.verts.new(P(*q)) for q in cap_ring(h, r)] for h, r in CAP_BRIM]
    under = [[bm.verts.new(P(*q)) for q in cap_ring(h - T, r)] for h, r in CAP_BRIM]
    vin, vout = CAP_BRIM_V
    for i in range(CAP_SEG):
        i2 = (i + 1) % CAP_SEG
        u0 = i / CAP_SEG + 0.5
        u1 = u0 + 1.0 / CAP_SEG
        for quad, uvs in (((top[0][i], top[0][i2], top[1][i2], top[1][i]), ((u0, vin), (u1, vin), (u1, vout), (u0, vout))),
                          ((top[1][i], top[1][i2], under[1][i2], under[1][i]), ((u0, vout), (u1, vout), (u1, vout + 0.01), (u0, vout + 0.01))),
                          ((under[1][i], under[1][i2], under[0][i2], under[0][i]), ((u0, vout), (u1, vout), (u1, vin), (u0, vin)))):
            f = bm.faces.new(quad)
            for lp, q in zip(f.loops, uvs):
                lp[uvl].uv = q
    out.append(from_bm("schb", bm, M["schoolcap"]))
    # ---- the button at the top where the panels meet: a low eight-sided stud, sunk 3 mm into the crown's top (its own colour, the plain row)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    ht = CAP_PROF[-1][0]
    br = [[bm.verts.new(P(*q)) for q in cap_ring(h, r, 8)] for h, r in ((ht - 0.003, 0.026), (ht + 0.008, 0.017))]
    for i in range(8):
        f = bm.faces.new([br[0][i], br[0][(i + 1) % 8], br[1][(i + 1) % 8], br[1][i]])
        for lp in f.loops:
            lp[uvl].uv = (0.5 + i / 8, CAP_PLAIN_V)
    for f in ladder_fill(bm, br[1]):
        for lp in f.loops:
            lp[uvl].uv = (0.5, CAP_PLAIN_V)
    out.append(from_bm("schk", bm, M["schoolcap"]))
    # ---- the name tag: a card on the left side's panel (its face between the crown's points at -60 and -90 degrees, over the band), 2 mm
    # off it, flat on that face (one plane: it is one); its writing painted (cap.png's tag: a frame, a line for the class, one for the name)
    a_, b_ = Vector(cap_ring(*CAP_PROF[1])[10]), Vector(cap_ring(*CAP_PROF[1])[9])
    d_, c_ = Vector(cap_ring(*CAP_PROF[2])[10]), Vector(cap_ring(*CAP_PROF[2])[9])
    nrm = (b_ - a_).cross(d_ - a_).normalized()
    mid = (a_ + b_ + c_ + d_) / 4
    if nrm.dot(mid - Vector((0.0, mid.y, 0.0))) < 0:
        nrm = -nrm
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    (tu0, tv0), (tu1, tv1) = CAP_TAG_UV
    corners = []
    for s_, t_ in ((0.29, 0.26), (0.71, 0.26), (0.71, 0.6), (0.29, 0.6)):
        q = (a_.lerp(b_, s_)).lerp(d_.lerp(c_, s_), t_) + nrm * 0.002
        corners.append((bm.verts.new(P(*q)), (tu0 + (tu1 - tu0) * (s_ - 0.29) / 0.42, tv0 + (tv1 - tv0) * (t_ - 0.26) / 0.34)))
    f = bm.faces.new([v for v, _ in corners])
    for lp, (_, q) in zip(f.loops, corners):
        lp[uvl].uv = q
    out.append(from_bm("scht", bm, M["captag"], smooth=False))
    # ---- the chin elastic: from inside the crown's rim (a little in front of the ear) down the side of the face to the jaw, where the
    # head meets the body; laid on the head as it's made (its flats found by a ray from its middle, not the round it's turned from: 16 by
    # 8, its flats up to a centimetre in from the round), 3 mm off it, its broad face out from the head's middle
    dg = bpy.context.evaluated_depsgraph_get()
    trees = [(o, BVHTree.FromObject(o, dg)) for o in (bpy.data.objects["FolkHead"], bpy.data.objects["FolkFace"])]
    cB = Vector(P(*C))

    def on_skull(a, e, off):
        d = Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
        far = R
        for o, t in trees:
            mi = o.matrix_world.inverted()
            hit = t.ray_cast(mi @ cB, (mi.to_3x3() @ Vector(P(*d))).normalized(), 1.0)
            if hit[0] is not None:
                far = (o.matrix_world @ hit[0] - cB).length
        return C + d * (far + off), d
    way = [(79, 4), (76, -10), (70, -24), (61, -37), (51, -47), (43, -54)]
    for sd in (-1, 1):
        fine = []
        for (a0, e0), (a1, e1) in zip(way, way[1:]):
            for k in range(4):
                fine.append(on_skull(math.radians(sd * (a0 + (a1 - a0) * k / 4)), math.radians(e0 + (e1 - e0) * k / 4), 0.003))
        fine.append(on_skull(math.radians(sd * way[-1][0]), math.radians(way[-1][1]), 0.003))
        pts = [p_ for p_, _ in fine]
        keep = {0, len(pts) - 1}

        def thin(i, j):
            ab = pts[j] - pts[i]
            far_, at_ = -1.0, -1
            for k in range(i + 1, j):
                v_ = pts[k] - pts[i]
                dd = (v_ - ab * (v_.dot(ab) / max(1e-12, ab.dot(ab)))).length
                if dd > far_:
                    far_, at_ = dd, k
            if far_ > 0.0025:
                keep.add(at_)
                thin(i, at_)
                thin(at_, j)
        thin(0, len(pts) - 1)
        ks = sorted(keep)
        start = Vector((sd * math.sin(math.radians(80)) * 0.3, C.y + 0.068, math.cos(math.radians(80)) * 0.3))
        out.append(band(f"sche{sd}", [start] + [pts[k] for k in ks], [None] + [fine[k][1] for k in ks], 0.008, 0.0025, M["elastic"]))
    return out


acc("schoolhat", school_cap())
# (the maid's cap: a frilled white band over the crown)
# ---- (item 1760, the owner's 「這幾個地方看起來很怪」, seen from above: a thin tube over the top with five coarse balls on it, half sunk in the
# hair: from above a row of broken white blocks) the headdress (ホワイトブリム) as it's worn: one piece, a band lying on the hair from over one
# ear, across the top a little before the crown, to over the other (round the head's middle in a plane leaned 22 degrees forward of upright),
# laid on the hair itself (3 mm off where a ray from the head's middle meets the crown both the twin tails and the long hair wear), not on a
# ball round the head: the crown is ten-sided, its faces in between their corners up to 1.5 cm nearer the head.
# (and then, Origin's: seen from the side it was a white stick stuck in the hair and up over the head: its frill stood straight out of the
# hair 1.2 to 5 cm, a fin 8 mm across at its top, and from the side, square to the band's plane, the whole band is seen along its edge:
# from over the ear to over the top one straight thin stick, and its top 5 cm out of the head's outline.) So the frill lies down with the
# head and the band follows the head's round: the band 1.6 to 2.8 cm wide flat on the hair, its front edge 5 mm proud, and from it the
# frill rising back over the band, its edge 1.2 cm off the hair (0.8 at the ends), a lace scallop every four segments (to 2.2 cm), pleated
# (its edge 2 mm forward and back by turns), 5 to 8 mm behind the band's middle; its ends swept back and down the sides of the head to
# 1.2 cm short of the twin tails' scrunchies, so the band is no plane: from the side a low crest along the head's round, from the front
# its frill's face toward you, from above a band over the hair from tie to tie; narrowed to its ends. Its underside, on the hair, never
# seen, not made (as band()'s)
CAP_TILT, CAP_HALF, CAP_N = 0.38, 0.95, 24
# (its ends swept back down the sides to just before the twin tails' scrunchies: the band's plane leaned forward CAP_TILT over the top, back
# CAP_TILT_END at its ends, by the square of the way out: so it's no plane, and from the side a curve along the head, not a straight edge)
CAP_TILT_END = -0.3
CAP_GAP, CAP_HW = 0.003, (0.008, 0.014)
CAP_FRONT, CAP_BACK = 0.005, 0.003
CAP_TIP_OUT, CAP_TIP_BACK = (0.008, 0.012, 0.022), (-0.005, -0.008)
CAP_SCALLOP = (0.0, 0.85, 1.0, 0.85)


def cap_way(s):
    """the band's middle s along it (radians round, 0 over the top): the way from the head's middle (three's)"""
    t = CAP_TILT + (CAP_TILT_END - CAP_TILT) * (s / CAP_HALF) ** 2
    return Vector((math.sin(s), math.cos(s) * math.cos(t), math.cos(s) * math.sin(t)))


def maid_cap():
    probe = crown("capprobe", fringe=True)
    bpy.context.view_layer.update()
    me_ = probe.data
    tree = BVHTree.FromPolygons([probe.matrix_world @ v.co for v in me_.vertices], [list(pl.vertices) for pl in me_.polygons])
    parts.remove(probe)
    bpy.data.objects.remove(probe)

    def on_hair(v, out):
        """the point `out` off the hair (and CAP_GAP more) along the way v (three's, from the head's middle)"""
        v = v.normalized()
        hit = tree.ray_cast(Vector(P(*(C + v * 0.6))), -Vector(P(*v)), 0.6)[0]
        rho = (Vector(hit) - Vector(P(*C))).length if hit is not None else R + HT * 1.4
        return C + v * (rho + CAP_GAP + out)
    bm = bmesh.new()
    rings = []
    for i in range(CAP_N + 1):
        s = CAP_HALF * (2 * i / CAP_N - 1)
        d = cap_way(s)
        # (across the band, toward the face over the top (the way along it, left to right, crossed with the way out): square to both)
        fwd = (cap_way(s + 0.01) - cap_way(s - 0.01)).cross(d).normalized()
        # (the ends: the band narrowed, the frill drawn down into it)
        end = min(1.0, (CAP_N / 2 - abs(i - CAP_N / 2)) / 3.0)
        hw = CAP_HW[0] + (CAP_HW[1] - CAP_HW[0]) * end
        tip = CAP_TIP_OUT[0] + (CAP_TIP_OUT[1] - CAP_TIP_OUT[0] + (CAP_TIP_OUT[2] - CAP_TIP_OUT[1]) * CAP_SCALLOP[i % 4]) * end
        back = CAP_TIP_BACK[0] + (CAP_TIP_BACK[1] - CAP_TIP_BACK[0]) * end + (0.002 if i % 2 else -0.002) * end

        def way(a):
            # (across the band: a along fwd, as an angle round the hair at about its radius)
            return d + fwd * (a / (R + HT * 1.4))
        k = 0.6 + 0.4 * end
        prof = [on_hair(way(hw), 0.0), on_hair(way(hw - 0.0015), CAP_FRONT * k), on_hair(way(back), tip),
                on_hair(way(-hw + 0.001), CAP_BACK * k), on_hair(way(-hw), 0.0)]
        rings.append([bm.verts.new(P(*q)) for q in prof])
    for i in range(CAP_N):
        for k in range(4):
            bm.faces.new((rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]))
    ladder_fill(bm, rings[0][::-1])
    ladder_fill(bm, rings[-1])
    return from_bm("mcap", bm, M["white"])


acc("maidcap", [maid_cap()])
# (the b?s?zoku's hachimaki: a white band round the brow, the rising sun on its front)
hb = tube("hcb", [head_at(2 * math.pi * k / 11, math.asin(0.11 / R) - 0.1 * max(0.0, -math.cos(2 * math.pi * k / 11)), 0.022) for k in range(11)], 0.02, M["white"], cyclic=True, most=11)
sun = sphere("hsun", head_at(0.0, math.asin(0.11 / R), 0.04), 0.026, M["red"], seg=6, rings=3, scale=(1, 1, 0.3))
acc("hachimaki", [hb, sun])
# (hoop earrings, gold)
hoops = []
for sd in (-1, 1):
    # (hung from the lobe, below the ear: it was up in the ear itself)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.035, minor_radius=0.005, major_segments=8, minor_segments=3, location=P(sd * (R + 0.026), C.y - 0.1, -0.012))
    t = active()
    t.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    hoops.append(fin(t, f"hoop{sd}", M["gold"]))
acc("hoops", hoops)
# (the yukata's obi bow on the back, and a flower hairpin)
BELT = 0.235 * BH
bow = [sphere(f"bw{sd}", Vector((sd * 0.09, BELT + 0.05, -(rb(BELT + 0.05) + 0.04))), 0.07, M["obi"], seg=6, rings=4, scale=(1, 0.65, 0.4)) for sd in (-1, 1)]
bow.append(sphere("bwk", Vector((0, BELT + 0.05, -(rb(BELT + 0.05) + 0.05))), 0.035, M["obi"], seg=5, rings=3))
acc("obibow", bow)
pin = [sphere(f"kp{k}", head_at(1.0 + 0.12 * math.cos(2 * math.pi * k / 5), 0.75 + 0.12 * math.sin(2 * math.pi * k / 5), 0.03), 0.022, M["red"], seg=5, rings=3) for k in range(5)]
pin.append(sphere("kpc", head_at(1.0, 0.75, 0.04), 0.016, M["yellow"], seg=6, rings=3))
acc("kanzashi", pin)
# (a knitted shawl round the shoulders, and a towel round the neck)
acc("shawl", [lathe("shawl", [(0.6, 0.15), (0.56, 0.22), (0.5, 0.25), (0.46, 0.262)], M["knit"], seg=10, solid=0.02)])
NY = 0.575
tw = [tube("nt", [Vector((math.sin(2 * math.pi * i / 11) * 0.174, NY + 0.015 * math.cos(2 * math.pi * i / 11), math.cos(2 * math.pi * i / 11) * 0.174)) for i in range(11)], 0.022, M["white"], cyclic=True, most=11)]
tw += [tube(f"nte{sd}", [on_body(sd * (0.075 + 0.01 * u), NY - 0.01 - 0.15 * u, 0.012) for u in (0, 0.5, 1)], 0.02, M["white"]) for sd in (-1, 1)]
acc("towel", tw)
# (a gakuran's stand collar, black, round the neck)
acc("collar", [lathe("collar", [(0.53, 0.2), (0.57, 0.185), (0.61, 0.16)], M["dark"], seg=10, solid=0.015)])

# ---- (item 377, the owner's ?恥鈭箇?蝔桅??閬?銝暺? the new kinds' things. The hats sized over the hair as the school cap is (its crown 0.298
# over the head's middle, a hat over the hair and never the hair through it); none of them fanned into a point (their tops shut by ladders))
# (the construction worker's hard hat: yellow, a dome over the hair, a brim all round, a ridge from front to back over its top, the green
# cross of safety on its front)
_hd = lathe("hhd", [(C.y + 0.07, R + 0.05), (C.y + 0.2, R + 0.014), (C.y + 0.28, 0.19), (C.y + 0.33, 0.075)], M["yellow"], seg=10, shut=(False, True))
_hb = lathe("hhb", [(C.y + 0.07, R + 0.048), (C.y + 0.062, R + 0.09)], M["yellow"], seg=10, solid=0.01)
_hr = tube("hhr", [Vector((0, C.y + 0.205, R + 0.02)), Vector((0, C.y + 0.285, 0.2)), Vector((0, C.y + 0.343, 0.0)), Vector((0, C.y + 0.285, -0.2)),
                   Vector((0, C.y + 0.205, -(R + 0.02)))], 0.016, M["yellow"])
_hx = []
for _k, (_sx, _sy) in enumerate(((0.06, 0.018), (0.018, 0.06))):
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(0.0, C.y + 0.14, R + 0.05 - 0.002))
    _c = active()
    _c.scale = (_sx, 0.008, _sy)
    bpy.ops.object.transform_apply(scale=True)
    _hx.append(fin(_c, f"hhx{_k}", M["leek"], smooth=False))
acc("hardhat", [_hd, _hb, _hr] + _hx)
# (the taxi driver's peaked cap: a navy band and its stiff crown wider over it, a black peak, a gold cord over the peak and the badge)
_dc = lathe("dcb", [(C.y + 0.075, R + 0.038), (C.y + 0.2, R + 0.034), (C.y + 0.262, R + 0.062), (C.y + 0.3, R + 0.066), (C.y + 0.33, R + 0.02),
                    (C.y + 0.342, 0.12)], M["navy"], seg=12, shut=(False, True))
_dv = lathe("dcv", [(C.y + 0.085, R + 0.036), (C.y + 0.055, R + 0.13)], M["dark"], seg=6, a0=-0.85, a1=0.85, solid=0.012)
_ds = lathe("dcs", [(C.y + 0.1, R + 0.043), (C.y + 0.118, R + 0.043)], M["gold"], seg=6, a0=-0.8, a1=0.8)
_dk = sphere("dck", Vector((0.0, C.y + 0.19, R + 0.048)), 0.024, M["gold"], seg=6, rings=3, scale=(1, 1, 0.35))
acc("drivercap", [_dc, _dv, _ds, _dk])
# (the fish market hand's cap: a dome, a peak, a button on its top)
_cp = lathe("cpd", [(C.y + 0.07, R + 0.048), (C.y + 0.2, R + 0.013), (C.y + 0.28, 0.19), (C.y + 0.325, 0.075)], M["capblue"], seg=10, shut=(False, True))
_cv = lathe("cpv", [(C.y + 0.088, R + 0.044), (C.y + 0.072, R + 0.16)], M["capblue"], seg=6, a0=-0.75, a1=0.75, solid=0.012)
_ct = sphere("cpt", Vector((0.0, C.y + 0.327, 0.0)), 0.02, M["capblue"], seg=6, rings=3, scale=(1, 0.6, 1))
acc("cap", [_cp, _cv, _ct])
# (the band man's guitar on his back (item 464, the owner's 「吉他也太簡陋了」: it was its black bag, two black balls and a bar): an acoustic
# guitar as a real one's made, slung across his back by its strap, its neck up past his head a little to the side (behind it: the head's back
# and its hair are 0.27 back there, its neck 0.31), its top (the sound hole's side) out from his back. In its own frame: x across it, y up it
# from the body's foot, z through it (out from his back less); tipped GT in its plane about GPV, its centre plane at GZ
GZ, GT, GPV, GAT = -0.31, math.radians(-15), 0.5, Vector((0.08, 0.6, 0.0))
GL, GD = 0.46, 0.07                                   # (the body's length and depth)


def gpt(x, y, z):
    """a point in the guitar's frame to the figure's (three's frame)"""
    c_, s_ = math.cos(GT), math.sin(GT)
    dy = y - GPV
    return Vector((GAT.x + x * c_ - dy * s_, GAT.y + x * s_ + dy * c_, GZ + z))


def gbox(name, lo, hi, mat):
    """a box in the guitar's frame"""
    bm = bmesh.new()
    vs = [bm.verts.new(P(*gpt(x, y, z))) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    for a, b, c, d in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new((vs[a], vs[b], vs[c], vs[d]))
    return from_bm(name, bm, mat, smooth=False)


def gslab(name, ring2d, z0, z1, mat, back=True):
    """a slab in the guitar's frame between depths z0 and z1 on an outline (x, y) given round it, its faces laddered across (each point to
    the one opposite: the outline's first point and the one half way round at its two ends), never fanned into a point; `back`: the far face too (none where it
    lies on something)"""
    bm = bmesh.new()
    fr = [bm.verts.new(P(*gpt(x, y, z0))) for x, y in ring2d]
    bk = [bm.verts.new(P(*gpt(x, y, z1))) for x, y in ring2d]
    ladder_fill(bm, fr)
    if back:
        ladder_fill(bm, [bk[0]] + bk[:0:-1])   # (turned the other way round, its foot still first: the same rungs)
    n = len(ring2d)
    for k in range(n):
        bm.faces.new((fr[k], fr[(k + 1) % n], bk[(k + 1) % n], bk[k]))
    return from_bm(name, bm, mat, smooth=False)


# (the body's outline: its half width up it, the lower bout's round, the waist, the upper bout's, rounded in at both ends; 24 points round
# it, from its foot up its one side, its top, down the other: so its faces ladder straight across it)
GW = [(0.02, 0.06), (0.07, 0.104), (0.15, 0.127), (0.27, 0.136), (0.4, 0.124), (0.5, 0.1), (0.58, 0.09), (0.67, 0.098), (0.77, 0.104),
      (0.87, 0.096), (0.95, 0.07)]


def gring(inset):
    lo, hi = inset / GL, 1 - inset / GL
    side = [(max(0.004, w - inset), lo + t * (hi - lo)) for t, w in GW]
    return [(0.0, lo * GL)] + [(-w, y * GL) for w, y in side] + [(0.0, hi * GL)] + [(w, y * GL) for w, y in side[::-1]]


def gdisc(r, cy, n=10):
    """a round at (0, cy) in the guitar's frame, n points from its foot round its one side up and down the other (laddered across)"""
    return [(r * math.sin(2 * math.pi * k / n), cy - r * math.cos(2 * math.pi * k / n)) for k in range(n)]


ZT = -GD / 2 - 0.0015                                 # (the top's face: a plate over the body's front, a little in from its edge)
HOLE_Y = 0.62 * GL
NK0, NK1 = GL - 0.02, GL + 0.4
HD1 = NK1 + 0.14
# (item 1121, the owner's 「應該要背吉他袋」: the guitar in its gig bag, as it's carried (item 464 had it out of its bag: that bag was two black
# balls and a bar, 「吉他也太簡陋了」); item 1856, the owner's 「Level 再提升些(吉他造型…)」: it was two flat boards and two boxes. A padded bag on the
# guitar's own outline, BAG out round it and as much thicker each side, its faces' edges eased (PAD in from the side, as much through); its neck's
# sleeve widening into the shoulders and out again over the head; one zip round all of it, 2 mm proud of its side; a tan leather foot and collar;
# a pocket over the lower bout with its own zip, and his band's badges on it; slung as the guitar was, on black webbing)
BAG, PAD = 0.012, 0.015
ZF = -GD / 2 - BAG                                    # (the bag's front face, out from his back)


def gpad(name, ring2d, inner, zf, zm, zb, mat, back=True):
    """a padded slab in the guitar's frame: its front face `inner` at depth zf, eased out to `ring2d` at zm, straight back to zb"""
    bm = bmesh.new()
    rows = [[bm.verts.new(P(*gpt(x, y, z))) for x, y in ring] for ring, z in ((inner, zf), (ring2d, zm), (ring2d, zb))]
    ladder_fill(bm, rows[0])
    if back:
        ladder_fill(bm, [rows[2][0]] + rows[2][:0:-1])
    n = len(ring2d)
    for a, b in zip(rows, rows[1:]):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    o = from_bm(name, bm, mat, smooth=True)
    o.data.set_sharp_from_angle(angle=math.radians(50))
    return o


def gsym(side):
    """an outline from its foot up its one side (`side`: half its width, how high), over its top and down the other"""
    return [(0.0, side[0][1])] + [(-w, y) for w, y in side] + [(0.0, side[-1][1])] + [(w, y) for w, y in side[::-1]]


def gin(ring, d):
    """an outline drawn in by `d` toward its middle line and its ends"""
    lo, hi = min(y for _, y in ring), max(y for _, y in ring)
    return [(math.copysign(max(0.003, abs(x) - d), x) if x else 0.0, min(hi - d, max(lo + d, y))) for x, y in ring]


_nr = gsym([(0.056, NK0 - 0.03), (0.045, NK0 + 0.05), (0.036, NK0 + 0.13), (0.034, NK1 - 0.02), (0.053, NK1 + 0.025), (0.051, HD1 - 0.012), (0.03, HD1 + 0.02)])
_bb = gpad("gbb", gring(-BAG), gring(-BAG + PAD), ZF, ZF + PAD * 0.8, GD / 2 + BAG, M["gbag"])
_bn = gpad("gbn", _nr, gin(_nr, 0.01), ZF + 0.004, ZF + 0.013, -GD / 2 + 0.042, M["gbag"])
_bz = gslab("gbz", gring(-BAG - 0.002), -0.002, 0.002, M["gzip"], False)
_nz = gslab("gnz", [(x * 1.03 + math.copysign(0.0015, x) if x else 0.0, y + (0.002 if y > HD1 else 0.0)) for x, y in _nr], -0.002, 0.002, M["gzip"], False)
for _o in (_bz, _nz):
    for _f in _o.data.polygons:
        _f.use_smooth = True
    _o.data.set_sharp_from_angle(angle=math.radians(50))
# (its foot, what it's stood down on, and where the neck goes in: leather, over the nylon by 2.5 mm)
_lo = [(x, y) for x, y in gring(-BAG - 0.0025)]
_fy = 0.085 * GL
_fr = gsym([(-x, y) for x, y in _lo if x < 0 and y < _fy] + [(max(-x for x, y in _lo if y < 0.16 * GL) - 0.004, _fy)])
_bf = gpad("gbf", _fr, [(x * 0.93, y + 0.012 if y < _fy - 0.001 else y) for x, y in _fr], ZF - 0.0025, ZF + 0.011, GD / 2 + BAG + 0.0025, M["gtan"])
_cr = gsym([(0.05, NK0 + 0.034), (0.0465, NK0 + 0.062)])
_bc = gslab("gbc", _cr, ZF + 0.0015, -GD / 2 + 0.0445, M["gtan"])
# (its pocket: rounded at its corners, eased as the bag is, the zip along its top)
_pr = gsym([(0.06, 0.11 * GL), (0.08, 0.15 * GL), (0.084, 0.33 * GL), (0.07, 0.385 * GL)])
_bp = gpad("gbp", _pr, gin(_pr, 0.008), ZF - 0.015, ZF - 0.009, ZF + 0.001, M["gbag"], False)
_bpz = gbox("gbpz", (-0.066, 0.345 * GL, ZF - 0.0165), (0.066, 0.345 * GL + 0.005, ZF - 0.0145), M["gzip"])
# (three badges pinned to it, no two alike)
_pins = [gslab(f"gpin{_k}", [(_x + a, _y + b) for a, b in gdisc(_r, 0.0, 8)], ZF - 0.0185, ZF - 0.0145, M[_m], False)
         for _k, (_x, _y, _r, _m) in enumerate(((-0.05, 0.265 * GL, 0.0145, "red"), (-0.018, 0.225 * GL, 0.0105, "gold"), (0.048, 0.18 * GL, 0.0125, "gpin")))]
# (its strap: from the neck's foot up over his shoulder, across his chest, round his far hip to the bag's foot)
_gs = tube("gts", [gpt(0.02, NK0 + 0.01, -GD / 2 + 0.03) + Vector((0.0, 0.0, 0.03)), Vector((0.15, 0.6, -0.17)), on_body(0.11, 0.55, 0.008),
                   on_body(-0.04, 0.4, 0.008), on_body(-0.19, 0.26, 0.008), Vector((-0.21, 0.2, -0.2)), gpt(0.0, -0.004 - BAG, 0.0)],
           0.012, M["gweb"], most=7)
acc("guitar", [_bb, _bn, _bz, _nz, _bf, _bc, _bp, _bpz] + _pins)
acc("guitarBelts", [_gs])
# (item 1864, the owner's 「不管是提菜籃還是拎菜籃，都得符合實際與邏輯」: the mother's shopping bag and the Taiwanese grandmother's 茄芷袋 hung
# in the air behind her arm, its handle a loop up over nothing, her hand on none of it. Now each is carried in the hand: made here where it hangs
# from it (HAND_AT's +x one, FolkFigure's `carried` moves it with it), its two handles up into the fist, its mouth up, clear of the body's round
# (0.262 at its widest, 0.246 at the bag's top). `rings` up it: (height, half its thickness, half its length); `mats` a colour for each band between
# them; its mouth open a little, dark down inside)
HB = Vector((HAND_AT[1].x + 0.008, HAND_AT[1].y, HAND_AT[1].z + 0.01))
HB_RINGS = [(0.04, 0.026, 0.09), (0.064, 0.035, 0.103), (0.089, 0.037, 0.107), (0.114, 0.036, 0.107), (0.14, 0.032, 0.105), (0.165, 0.025, 0.102)]


def hand_bag(name, mats, strap):
    bm = bmesh.new()

    def ring(y, hx, hz):
        # (its corners taken off: eight points round)
        cx, cz = hx * 0.45, 0.02
        return [bm.verts.new(P(HB.x + x, y, HB.z + z)) for (x, z) in ((-hx, -hz + cz), (-hx + cx, -hz), (hx - cx, -hz), (hx, -hz + cz),
                                                                      (hx, hz - cz), (hx - cx, hz), (-hx + cx, hz), (-hx, hz - cz))]
    rs = [ring(*r) for r in HB_RINGS]
    y1, hx1, hz1 = HB_RINGS[-1]
    lip = ring(y1 - 0.012, hx1 - 0.006, hz1 - 0.006)
    for k, m in enumerate(mats):
        for i in range(8):
            j = (i + 1) % 8
            bm.faces.new((rs[k][i], rs[k][j], rs[k + 1][j], rs[k + 1][i])).material_index = m
    for i in range(8):
        j = (i + 1) % 8
        bm.faces.new((rs[-1][i], rs[-1][j], lip[j], lip[i])).material_index = mats[-1]
    # (its foot and what's seen down its mouth, each three strips across)
    for r, m in ((rs[0], mats[0]), (lip, 3)):
        for q in ((0, 1, 2, 3), (0, 3, 4, 7), (7, 4, 5, 6)):
            bm.faces.new([r[i] for i in q]).material_index = m
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in (*strap[1], M["bagIn"]):
        me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(40))
    parts.append(o)
    out = [o]
    for sd in (-1, 1):
        x = lambda k: HB.x + sd * k
        out.append(tube(f"{name}h{sd}", [Vector((x(0.027), y1 - 0.02, HB.z - 0.055)), Vector((x(0.02), 0.232, HB.z - 0.036)), Vector((x(0.009), 0.264, HB.z - 0.008)),
                                         Vector((x(0.02), 0.232, HB.z + 0.024)), Vector((x(0.027), y1 - 0.02, HB.z + 0.055))], 0.0065, strap[0]))
    return out


# (a leek stood in the front of hers, leaning out of its mouth clear of her fist: white, then green, two leaves)
_l0, _l1, _l2 = HB + Vector((0.004, -0.17, 0.066)), HB + Vector((0.014, 0.0, 0.106)), HB + Vector((0.03, 0.12, 0.14))
_lk = [tube("lkw", [_l0, _l1], 0.017, M["white"]), tube("lkg", [_l1, _l2], 0.015, M["leek"]),
       tube("lkl0", [_l2, _l2 + Vector((0.045, 0.07, 0.03))], 0.008, M["leek"]), tube("lkl1", [_l2, _l2 + Vector((-0.02, 0.08, 0.035))], 0.008, M["leek"])]
acc("ecobag", hand_bag("ebb", [0] * 5, (M["canvas"], (M["canvas"], M["canvas"], M["canvas"]))) + _lk)
# (item 1567: the 茄芷袋: the woven nylon tote of every Taiwanese market, in broad bands round it, red at its foot and its top, white, blue across
# its middle, its handles blue)
acc("kachibag", hand_bag("kbag", [0, 1, 2, 1, 0], (M["kblue"], (M["kred"], M["white"], M["kblue"]))))
# (the cook's white headband, as the bosozoku's but plain, knotted at the back, its two ends hanging)
_cb = tube("chb", [head_at(2 * math.pi * k / 11, math.asin(0.11 / R) - 0.1 * max(0.0, -math.cos(2 * math.pi * k / 11)), 0.022) for k in range(11)], 0.02, M["white"], cyclic=True, most=11)
_kn = head_at(math.pi, math.asin(0.11 / R) - 0.1, 0.05)
_ck = [sphere("chk", _kn, 0.028, M["white"], seg=6, rings=3, scale=(1, 0.8, 0.6)),
       tube("cht0", [_kn, _kn + Vector((0.035, -0.09, -0.025))], 0.011, M["white"]), tube("cht1", [_kn, _kn + Vector((-0.02, -0.1, -0.03))], 0.011, M["white"])]
acc("chefband", [_cb] + _ck)



bpy.context.view_layer.update()
_by = {o.name: o for o in parts}
# (only what's inside the body: the head's foot, down in it (every corner of the face in the body, a little in from its side); the face's
# sheet is a picture with nothing round its eyes and mouth, the head's skin showing through it, so nothing's culled behind it)
_hb = bmesh.new(); _hb.from_mesh(_by["FolkHead"].data)
_mw = _by["FolkHead"].matrix_world


def _inside(v):
    q = _mw @ v.co
    y, rr = q.z, math.hypot(q.x, q.y)
    return y < PROFILE[-1][0] - 0.005 and rr < rb(y) - 0.012


_gone = [f for f in _hb.faces if all(_inside(v) for v in f.verts)]
bmesh.ops.delete(_hb, geom=_gone, context="FACES")
_hb.to_mesh(_by["FolkHead"].data); _hb.free()
print("CULLED", {"FolkHead": len(_gone)})
root = bpy.data.objects.new("Folk", None)
bpy.context.collection.objects.link(root)
for o in parts:
    if o.parent is None:
        o.parent = root


# ===================================================================== the pictures: what they wear, their faces
def write_png(path, arr):
    """an (h, w, 3|4) array, its row 0 the bottom (as UVs run), written as an 8-bit PNG top row first"""
    a = np.clip(np.flipud(arr), 0, 1)
    h, w, ch = a.shape
    data = (a * 255 + 0.5).astype(np.uint8)
    raw = b"".join(b"\x00" + data[y].tobytes() for y in range(h))

    def chunk(tag, body_):
        c = struct.pack(">I", len(body_)) + tag + body_
        return c + struct.pack(">I", zlib.crc32(tag + body_) & 0xFFFFFFFF)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6 if ch == 4 else 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


# ---- the clothes, one picture for each kind (and its other colours): u round the body (the front at 0.5), v up it (the neck at 1)
OW, OH = 512, 256
U = np.tile((np.arange(OW) + 0.5) / OW, (OH, 1))
V = np.tile(((np.arange(OH) + 0.5) / OH)[:, None], (1, OW))
DU = U - 0.5                       # (round from the front: 0 at its middle, 簣0.5 at the back)
AY = V * BODY_TOP                  # (height on the body)
WAIST = 0.42
NECK = 0.86


def fill(col):
    return np.broadcast_to(rgb(col), (OH, OW, 3)).copy()


def put(img, mask, col, a=1.0):
    m = np.clip(mask.astype(np.float32) * a, 0, 1)[..., None]
    img[:] = img * (1 - m) + rgb(col) * m


def soft(x, w=0.004):
    return np.clip(0.5 + x / w, 0, 1)


def weave(img, k=0.02):
    # (its unevenness in little patches of four by four (at twice the pixels, the old grain's size), not a speck a pixel: a speck a pixel
    # made each picture five times the bytes, the page slower to load (item 347))
    # (item 1784, the owner's 「老闆的貼圖有點不協調」: two fifths as strong (0.05 it was), the clothes clean blocks of colour from a step
    # away, as the game's toon figures are; the normal map's twill (fold_normals) their feel up close)
    rng = np.random.default_rng(3)
    # (item 1745: its patches the same size on the cloth when it's painted at twice the pixels)
    n = np.kron(rng.random((64, 128)), np.ones((OH // 64, OW // 128))).astype(np.float32)
    t = 1.0 + (np.sin(U * 2 * np.pi * 96) * np.sin(V * 2 * np.pi * 48)) * k * 0.5 + (n - 0.5) * k
    img *= t[..., None]


def vee(depth=0.22, half=0.07):
    """the open front of a jacket or a shirt at the neck: a V, `half` across at the top, down to NECK - depth"""
    tip = NECK - depth
    return (V > tip) & (np.abs(DU) < half * (V - tip) / depth)


def pinstripe(img, col, every=0.02):
    put(img, (np.abs(((U / every) % 1.0) - 0.5) < 0.06) & (V < NECK), col, 0.6)


def check(img, a, b, every=0.05):
    put(img, (((U / every) % 1.0) < 0.5) ^ (((V * 0.4 / every) % 1.0) < 0.5), a, 0.35)
    put(img, (np.abs(((U / every) % 1.0) - 0.25) < 0.04) | (np.abs(((V * 0.4 / every) % 1.0) - 0.25) < 0.04), b, 0.5)


def dots(img, col, every_u=0.07, every_v=0.16, r=0.012, petals=0):
    cu = (U / every_u + 0.5 * (np.floor(V / every_v) % 2)) % 1.0 - 0.5
    cv = (V / every_v) % 1.0 - 0.5
    rr = np.hypot(cu * every_u, cv * every_v * 0.42)
    if petals:
        a = np.arctan2(cv * every_v * 0.42, cu * every_u)
        rr = rr / (0.72 + 0.28 * np.abs(np.cos(petals / 2 * a)))
    put(img, rr < r, col)


def buttons(img, col, at=(0.62, 0.72), x=0.0, r=0.009):
    for v in at:
        put(img, np.hypot((DU - x) * 1.0, (V - v) * 0.42) < r, col)


def tie(img, col, stripe=None):
    w = np.where(V > 0.8, 0.018, 0.018 + (0.8 - V) * 0.06)
    m = (np.abs(DU) < w) & (V > 0.52) & (V < NECK - 0.03)
    put(img, m, col)
    put(img, (np.abs(DU) < 0.022) & (V > NECK - 0.06) & (V < NECK - 0.02), col)
    if stripe:
        put(img, m & (np.abs((((V + DU) / 0.05) % 1.0) - 0.5) < 0.12), stripe)


def lapels(img, col, depth=0.3):
    tip = NECK - depth
    edge = np.abs(np.abs(DU) - 0.075 * (V - tip) / depth)
    put(img, (V > tip) & (V < NECK) & (edge < 0.008), col)


# ---- (item 347, the owner's ?芋??鋆??云蝪∪鈭? the clothes were flat colour and a pattern: no seam, pocket, belt or stitch, no shade of a
# collar or a fold. Painted in now, the low-poly way (the body's faces as they were): its light and shade, its seams and hem, and each kind's
# own pockets, belts, collars, buttons that catch the light)
def dim(img, mask, k):
    """darker where `mask` is (a shadow, a seam), by `k`"""
    img *= (1 - np.clip(mask.astype(np.float32), 0, 1) * k)[..., None]


def lift(img, mask, k):
    """lighter where `mask` is (a fold's top, a shine)"""
    img[:] = img + (1 - img) * (np.clip(mask.astype(np.float32), 0, 1) * k)[..., None]


def drape():
    """(item 375, the owner's ?﹝?釭?敶梯??? the clothes were flat, a shade and a seam) the cloth's folds over the body, as a height (0
    flat, + raised, - in a crease): broad folds hanging from the chest, unevenly spaced, deeper toward the hem; a few creases fanning down
    from under each arm; two or three soft creases round the waist; the hem turned up. Every customer's the same body, so one for all"""
    h = np.zeros((OH, OW), np.float32)
    ph = U * 2 * np.pi
    # (item 1784: and on up to the shoulders a third as deep, where the sleeves take their picture from the body's sides (common.sleeve):
    # their sleeves were flat cloth beside the folds under them)
    hang = 0.3 + 0.7 * np.clip((NECK - 0.12 - V) / (NECK - 0.12), 0, 1) ** 1.2
    # (the hanging folds: a few sines at odd ratios, so no two folds alike, their ridges round, their valleys sharper)
    f = 0.6 * np.sin(ph * 5 + 0.7) + 0.35 * np.sin(ph * 8.3 + 2.0 + 1.5 * V) + 0.2 * np.sin(ph * 13.7 + 4.1)
    h += hang * (np.tanh(f * 1.6) * 0.95)
    # (under each arm: creases fanning down and in from the armpit, each a valley tapering away)
    for sd in (-1, 1):
        ax, ay = sd * 0.25, 0.8
        for k, ang in enumerate((-0.3, 0.0, 0.3)):
            dx, dy = np.sin(ang) * -sd, -np.cos(ang)
            px, py = DU - ax, (V - ay) * 0.5
            along = px * dx + py * dy
            across = px * dy - py * dx
            m = (along > 0) * np.exp(-along / 0.075) * np.exp(-(across / 0.016) ** 2)
            h -= m * 0.85
    # (round the waist: two or three soft creases, a little wavy)
    for k, dv in enumerate((-0.03, 0.0, 0.035)):
        line = WAIST + dv + 0.006 * np.sin(ph * 7 + k * 2)
        h -= 0.4 * np.exp(-((V - line) / 0.006) ** 2) * (0.6 + 0.4 * np.sin(ph * 3 + k))
    # (the hem turned up)
    h += 0.6 * np.exp(-((V - 0.04) / 0.016) ** 2)
    return h


def fold_shade(img, h):
    """the folds painted in: a crease's shadow, a fold's top lighter (the normal map gives them light and shade as they're lit; this keeps them
    there in the dark and from far off). (Item 1784, the owner's 「老闆的貼圖有點不協調」: a crease was up to two fifths darker, grey streaks a
    photograph's; now a hint, the clothes clean blocks of colour from a step away)"""
    dim(img, np.clip(-h, 0, 1.2), 0.12)
    lift(img, np.clip(h, 0, 1.2), 0.035)


def fold_normals():
    """the folds' normal map (tangent space, +y up the body), with a twill's fine weave over it: one picture for every customer's clothes"""
    # (item 1745: and the seams every one of them has sunk into it (wardrobe.folk_relief))
    # (item 1784, the owner's 「老闆的貼圖有點不協調」: the folds at 0.45 of their height and the seams' grooves at 0.3, the twill one rib every
    # 5 pixels, fainter: in the toon light the folds stood out as a photograph's, a seam's groove a pixel wide tipped the light either side of
    # it, and the twill's second rib (every 2.5 pixels, finer than the picture holds) was noise)
    h = drape() * 0.45 + wardrobe.folk_relief(U, V, DU, NECK) * 0.3
    weave_ = 0.022 * np.sin((U * OW + V * OH) * 2 * np.pi / 5.0)
    hh = h + weave_
    gy, gx = np.gradient(hh)
    k = 5.0
    nx, ny, nz = -gx * k, -gy * k, np.ones_like(hh)
    n = np.sqrt(nx * nx + ny * ny + nz * nz)
    return np.stack([nx / n * 0.5 + 0.5, ny / n * 0.5 + 0.5, nz / n * 0.5 + 0.5], axis=-1).astype(np.float32)


def body_shade(img):
    """the body's own light and shade, soft: darker toward its sides and back, under the collar, at the hem; a little light down the chest"""
    side = np.clip((np.abs(DU) - 0.14) / 0.34, 0, 1)
    dim(img, side ** 1.3, 0.28)
    dim(img, np.clip((0.1 - V) / 0.1, 0, 1), 0.24)
    dim(img, np.clip(1 - np.abs(V - (NECK - 0.03)) / 0.035, 0, 1) * (np.abs(DU) < 0.2), 0.12)
    lift(img, np.clip(1 - np.abs(DU) / 0.12, 0, 1) * np.clip((V - 0.45) / 0.3, 0, 1) * (V < NECK - 0.06), 0.06)


def seams(img):
    """the side seams and the shoulders' (a darker line), the hem's stitching (a line just over it). (Item 1784: each one clean thin line,
    fainter; the hem's was dashes, dotted noise blown up; and the side seams only from under the arms down (wardrobe.folk_relief's): above
    that the sleeves take the picture's sides, and the seam ran down the outside of every sleeve)"""
    dim(img, (np.abs(np.abs(DU) - 0.25) < 0.0022) & (V < 0.57), 0.18)
    dim(img, np.abs(V - 0.935) < 0.0028, 0.15)
    dim(img, np.abs(V - 0.05) < 0.0022, 0.16)


def pocket(img, x, v, w, h, col=None, flap=True):
    """a pocket at (x across from the front, v up): its outline stitched, a flap's shadow under its top (or a welt's line)"""
    inside = (np.abs(DU - x) < w / 2) & (np.abs(V - v) < h / 2)
    if col:
        put(img, inside, col)
    edge = inside & ((np.abs(np.abs(DU - x) - w / 2) < 0.003) | (np.abs(V - v + h / 2) < 0.003))
    # (item 1784: its stitching one clean thin line, fainter; it was dashes a pixel or two long, dotted noise blown up)
    dim(img, edge, 0.18)
    if flap:
        dim(img, (np.abs(DU - x) < w / 2) & (V < v + h / 2) & (V > v + h / 2 - 0.012), 0.22)
        dim(img, (np.abs(DU - x) < w / 2) & (np.abs(V - (v + h / 2)) < 0.002), 0.4)


def shiny_buttons(img, col, at, x=0.0, r=0.009):
    """buttons with a rim and a spot of light on them"""
    for v in at:
        d = np.hypot((DU - x) * 1.0, (V - v) * 0.42)
        put(img, d < r, col)
        dim(img, (d < r) & (d > r * 0.7), 0.3)
        lift(img, np.hypot((DU - x + r * 0.3), (V - v - r * 0.9) * 0.42) < r * 0.32, 0.7)


def belt(img, col, v=WAIST, h=0.03, buckle="#d8c070"):
    """a belt round at `v`, its buckle at the front, a line of stitching along it"""
    band = np.abs(V - v) < h / 2
    put(img, band, col)
    dim(img, band & (np.abs(np.abs(V - v) - h / 2 + 0.004) < 0.0018), 0.3)
    bk = (np.abs(DU) < 0.03) & (np.abs(V - v) < h * 0.7)
    put(img, bk, buckle)
    put(img, (np.abs(DU) < 0.018) & (np.abs(V - v) < h * 0.35), col)
    lift(img, bk & (DU < -0.018), 0.35)


def pleats(img, below, every=0.04, k=0.12):
    """a skirt's pleats under `below`: each a light fold and its shadow"""
    ph = (U / every) % 1.0
    lift(img, (V < below) & (ph < 0.2), k)
    dim(img, (V < below) & (np.abs(ph - 0.55) < 0.06), k * 1.6)


def band_v(v, h):
    return np.abs(V - v) < h / 2


def crossing(over=0.32, from_v=0.6):
    """a kimono's or a samue's crossed front: the left side over the right, from the neck down to `from_v` (its edge's line, a band)"""
    return (np.abs(DU - (V - from_v) * over) < 0.03) & (V > from_v) | (np.abs(DU + (V - from_v) * over) < 0.03) & (V > from_v + 0.06)


def plaid(img, mask, a, b, every=0.05):
    """a plaid (a skirt's, a flannel shirt's) where `mask` is: two crossing sets of bands"""
    put(img, mask & ((((U / every) % 1.0) < 0.5) ^ (((V * 0.4 / every) % 1.0) < 0.5)), a, 0.35)
    put(img, mask & ((np.abs(((U / every) % 1.0) - 0.25) < 0.04) | (np.abs(((V * 0.4 / every) % 1.0) - 0.25) < 0.04)), b, 0.55)


def zipper(img, x=0.0, top=NECK, foot=0.06, col="#c8ccd0"):
    put(img, (np.abs(DU - x) < 0.0045) & (V < top) & (V > foot), col)
    dim(img, (np.abs(DU - x) < 0.009) & (np.abs(DU - x) > 0.0045) & (V < top) & (V > foot), 0.25)
    put(img, (np.abs(DU - x) < 0.008) & (np.abs(V - (top - 0.03)) < 0.014), col)


def reflect(img, v, h=0.022, half=0.5):
    """a reflective band round at `v` (silver, light on it)"""
    m = band_v(v, h) & (np.abs(DU) < half)
    put(img, m, "#dfe3e8")
    lift(img, m & (np.abs(V - v) < h * 0.2), 0.5)
    dim(img, m & (np.abs(np.abs(V - v) - h / 2) < 0.002), 0.3)


def apron_mask(half=0.18, top=0.64, bib=0.13):
    """an apron over the front: its skirt from the hem to the waist, its bib up the chest; and its straps over the shoulders"""
    skirt = (np.abs(DU) < half) & (V < WAIST + 0.04)
    chest = (np.abs(DU) < bib) & (V >= WAIST + 0.04) & (V < top)
    straps = (np.abs(np.abs(DU) - bib + 0.01) < 0.012) & (V >= top) & (V < NECK)
    return skirt | chest | straps


def more_outfits(kind, n):
    """(item 377, the owner's ??鋆見撘?憭?鈭? each kind's second way of dressing (its pictures 2 and 3, two colours of it), and the new
    kinds' two ways (0 and 1, 2 and 3): not another colour of the same, another thing to wear"""
    c = n % 2
    if kind == "salaryman":
        # (his jacket off, his tie loosened, braces over his shirt)
        shirt = ["#f2f2ee", "#cfe0f0"][c]
        img = fill(shirt)
        put(img, V < WAIST, "#2b3040")
        belt(img, "#1a1614", WAIST, 0.024)
        dim(img, vee(0.09, 0.05), 0.35)
        w = 0.016 + np.clip(0.76 - V, 0, 1) * 0.05
        put(img, (np.abs(DU - 0.01) < w) & (V > 0.5) & (V < 0.76), ["#a8322a", "#24345a"][c])
        put(img, (np.abs(DU - 0.008) < 0.02) & (V > 0.74) & (V < 0.78), ["#8a2820", "#1a2848"][c])
        for sd in (-1, 1):
            put(img, (np.abs(DU - sd * 0.1) < 0.008) & (V > WAIST) & (V < NECK), "#4a3a30")
        dim(img, (np.abs(DU + 0.03) < 0.002) & (V > WAIST) & (V < 0.76), 0.25)
        pocket(img, -0.1, 0.68, 0.05, 0.04, flap=False)
    elif kind == "officeLady":
        # (a soft knit and a long skirt, a fine chain round her neck)
        img = fill(["#e6d6be", "#9ab0c8"][c])
        dim(img, (V >= WAIST) & (((U / 0.012) % 1.0) < 0.35), 0.07)
        put(img, V < WAIST, ["#4a3a30", "#2a3040"][c])
        dim(img, (V > WAIST - 0.005) & (V < WAIST + 0.035) & (((U / 0.008) % 1.0) < 0.4), 0.15)
        pleats(img, WAIST, 0.08, 0.06)
        dim(img, np.abs(V - (NECK - 0.035 + 0.03 * (DU / 0.12) ** 2)) < 0.005, 0.3)
        put(img, (np.abs(V - (NECK - 0.09 + 0.05 * (DU / 0.1) ** 2)) < 0.0035) & (np.abs(DU) < 0.1), "#e0c060")
        put(img, np.hypot(DU, (V - (NECK - 0.095)) * 0.42) < 0.008, "#e0c060")
    elif kind == "schoolgirl":
        # (the blazer uniform: a navy or a brown blazer, the white shirt, a ribbon at her neck, a plaid skirt)
        img = fill(["#1e2a44", "#4a3226"][c])
        put(img, vee(0.26, 0.085), "#f4f1ea")
        bow = (np.abs(DU) < 0.045) & (np.abs(V - 0.79) < 0.006 + 0.02 * np.abs(DU) / 0.045)
        put(img, bow, ["#c8302a", "#2a5a3a"][c])
        put(img, (np.abs(DU) < 0.011) & (np.abs(V - 0.79) < 0.012), ["#a82420", "#1e4a2e"][c])
        lapels(img, "#10182a", 0.26)
        shiny_buttons(img, "#d8b050", (0.5, 0.58), 0.0, 0.009)
        put(img, np.hypot(DU + 0.1, (V - 0.7) * 0.42) < 0.016, "#d8b050")
        put(img, V < WAIST, ["#33405e", "#6a3a3a"][c])
        plaid(img, V < WAIST, "#1a2236", "#e8e0c8", 0.04)
        pleats(img, WAIST, 0.035, 0.12)
    elif kind == "schoolboy":
        # (a blazer and a striped tie, grey trousers)
        img = fill(["#2a3550", "#4a4e58"][c])
        put(img, vee(0.26, 0.08), "#f4f2ee")
        tie(img, ["#8a1e2a", "#1e3a6a"][c], "#e8e0c8")
        lapels(img, "#161c2a")
        shiny_buttons(img, "#c8a040", (0.5, 0.58), 0.0, 0.009)
        put(img, np.hypot(DU + 0.1, (V - 0.7) * 0.42) < 0.016, "#c8a040")
        put(img, V < WAIST, "#5a5e66")
        belt(img, "#1a1614", WAIST, 0.022)
    elif kind == "grandma":
        # (her kapp?gi: the white smock over her kimono, its collar crossed at her neck, its hem below)
        kim = ["#6a4a5a", "#4a5a6a"][c]
        img = fill("#f4f2ec")
        put(img, crossing(0.3, 0.7), kim)
        put(img, (np.abs(DU - (V - 0.7) * 0.3 - 0.024) < 0.006) & (V > 0.7), "#f8f6f0")
        put(img, V < 0.09, kim)
        for x_ in (-0.11, 0.11):
            pocket(img, x_, 0.3, 0.09, 0.07, flap=False)
        # (its hem stitched: item 1784, one clean line, it was dashes)
        dim(img, np.abs(V - 0.1) < 0.003, 0.14)
    elif kind == "grandpa":
        # (a samue: the work clothes in indigo or brown, their front crossed and tied at his side, a running stitch along their edges)
        sam = ["#2e3e5e", "#5a4632"][c]
        img = fill(sam)
        put(img, crossing(0.34, 0.56), ["#24324e", "#4a3826"][c])
        dim(img, (np.abs(np.abs(DU - (V - 0.56) * 0.34) - 0.03) < 0.003) & (V > 0.56) & (((V / 0.012) % 1.0) < 0.5), 0.3)
        put(img, (np.abs(DU - 0.15) < 0.006) & (np.abs(V - 0.56) < 0.05), "#e8e2d0")
        put(img, V < WAIST - 0.02, ["#26344e", "#4a3a2a"][c])
        put(img, ((((U / 0.03) % 1.0) < 0.12) & (((V / 0.03) % 1.0) < 0.5)) & (V > WAIST), "#ffffff", 0.08)
    elif kind == "kid":
        # (his gym clothes: a white shirt with its collar's colour, his name on a patch, the shorts)
        trim = ["#c8302a", "#2a5aa8"][c]
        img = fill("#f6f4ee")
        put(img, np.abs(V - (NECK - 0.01)) < 0.014, trim)
        name = (np.abs(DU) < 0.07) & (np.abs(V - 0.62) < 0.04)
        put(img, name, "#ffffff")
        dim(img, name & ((np.abs(np.abs(DU) - 0.07) < 0.003) | (np.abs(np.abs(V - 0.62) - 0.04) < 0.003)), 0.4)
        for k_ in range(3):
            put(img, (np.abs(DU - (-0.04 + k_ * 0.04)) < 0.012) & (np.abs(V - 0.62) < 0.018) & (((U / 0.006) % 1.0) < 0.5), "#2a2a2a", 0.8)
        put(img, V < WAIST, ["#2a3a6a", "#a83a2a"][c])
        put(img, (V < WAIST) & (np.abs(np.abs(DU) - 0.25) < 0.01), "#f6f4ee")
    elif kind == "uncle":
        # (his undershirt and his haramaki: the knitted band round his belly, ribbed; the light trousers under it)
        img = fill("#f2f0ea")
        dim(img, (V > 0.5) & (((U / 0.01) % 1.0) < 0.3), 0.06)
        dim(img, np.abs(V - (NECK - 0.05 + 0.05 * (DU / 0.13) ** 2)) < 0.006, 0.3)
        hara = (V > 0.27) & (V < 0.5)
        put(img, hara, ["#c8a060", "#6a7a4a"][c])
        dim(img, hara & (((V / 0.01) % 1.0) < 0.35), 0.12)
        put(img, V <= 0.27, "#b8b0a0")
    elif kind == "collegeStudent":
        # (a hoodie: its strings, its pocket across the front, a print on the chest; jeans)
        img = fill(["#8a8f96", "#2a4a3a"][c])
        for sd in (-1, 1):
            put(img, (np.abs(DU - sd * 0.03) < 0.004) & (V > 0.66) & (V < NECK - 0.02), "#f2f0ea")
            put(img, np.hypot(DU - sd * 0.03, (V - 0.66) * 0.42) < 0.007, "#c8c8c0")
        pocket(img, 0.0, 0.5, 0.22, 0.09, flap=False)
        dim(img, (np.abs(np.abs(DU) - 0.1) < 0.004) & (V > 0.46) & (V < 0.54), 0.3)
        ring = np.hypot(DU, (V - 0.7) * 0.42)
        put(img, (ring < 0.035) & (ring > 0.024), ["#e8b84a", "#e8e0c8"][c])
        put(img, (np.abs(DU) < 0.03) & (np.abs(V - 0.7) < 0.006), ["#e8b84a", "#e8e0c8"][c])
        dim(img, (np.abs(DU) > 0.3) & (V > NECK - 0.12), 0.18)
        put(img, V < WAIST - 0.02, "#3a4a6a")
        dim(img, (V < WAIST - 0.02) & (np.abs(np.abs(DU) - 0.12) < 0.003), 0.3)
    elif kind == "yukataLady":
        # (another yukata: morning glories on white with a red obi, or goldfish on navy with a yellow one)
        img = fill(["#f4f1ea", "#1e2a4a"][c])
        if c == 0:
            dots(img, "#3a4aa0", 0.11, 0.24, 0.032, petals=5)
            dots(img, "#f4f1ea", 0.11, 0.24, 0.009)
        else:
            fu = (U / 0.12 + 0.5 * (np.floor(V / 0.22) % 2)) % 1.0 - 0.5
            fv = (V / 0.22) % 1.0 - 0.5
            put(img, np.hypot(fu * 0.12 / 0.026, fv * 0.22 * 0.42 / 0.016) < 1, "#e8502a")
            put(img, (fu * 0.12 > 0.018) & (fu * 0.12 < 0.04) & (np.abs(fv * 0.22 * 0.42) < (fu * 0.12 - 0.018) * 0.7), "#e8502a")
        cross = crossing(0.32, 0.6)
        put(img, cross, ["#3a4aa0", "#f4efe6"][c])
        put(img, (V > 0.42) & (V < 0.58), ["#c8302a", "#e8c84a"][c])
        dim(img, (V > 0.42) & (V < 0.58) & ((((V) / 0.02) % 1.0) < 0.3), 0.12)
        put(img, np.abs(V - 0.5) < 0.008, ["#f4f1ea", "#c8302a"][c])
    elif kind == "delinquent":
        # (the tracksuit: a zipped jacket with two stripes down each side, the trousers the same)
        img = fill(["#3a2a6a", "#1e1e22"][c])
        stripe = ["#f2f0ea", "#e0b040"][c]
        for off in (0.19, 0.215):
            put(img, np.abs(np.abs(DU) - off) < 0.006, stripe)
        zipper(img, 0.0, NECK, WAIST - 0.02)
        put(img, V > NECK - 0.025, ["#2a1e4e", "#141416"][c])
        dim(img, np.abs(V - WAIST) < 0.012, 0.25)
    elif kind == "bosozoku":
        # (a sukajan: the satin jacket, its ribbed hem and collar in stripes, an embroidered tiger's head on his back, a small one on his chest)
        # (item 1856: the light on satin, rubber and leather no longer painted on in slanting stripes: the game's own, scene/people/clothFeel)
        img = fill(["#1c2a4a", "#7a1e2a"][c])
        for v0, v1 in ((0.0, 0.07), (NECK - 0.03, 1.0)):
            m = (V >= v0) & (V < v1)
            put(img, m, "#1a1a1e")
            put(img, m & (((V / 0.012) % 1.0) < 0.35), ["#e0b040", "#f2efe8"][c])
        zipper(img, 0.0, NECK - 0.03, 0.07, "#e0c060")
        bu = np.where(DU > 0, DU - 0.5, DU + 0.5)
        r_ = np.hypot(bu, (V - 0.55) * 0.42)
        put(img, r_ < 0.12, "#e8902a")
        put(img, (r_ < 0.12) & (np.abs(np.sin(bu * 90 + (V - 0.55) * 20)) < 0.3), "#1a1a1e")
        for sd in (-1, 1):
            put(img, np.hypot(bu - sd * 0.045, (V - 0.6) * 0.42) < 0.015, "#f2efe8")
            put(img, np.hypot(bu - sd * 0.045, (V - 0.6) * 0.42) < 0.007, "#1a1a1e")
        put(img, np.hypot(DU + 0.1, (V - 0.68) * 0.42) < 0.03, "#e0b040")
    elif kind == "foreignTourist":
        # (a souvenir happi coat: its collar band down the front with strokes on it, a crest on the back, waves round its hem; shorts)
        img = fill(["#2a4aa8", "#c83a2a"][c])
        eri = (np.abs(np.abs(DU) - 0.05) < 0.022) & (V > 0.08)
        put(img, eri, "#f4f1ea")
        put(img, eri & (((V / 0.06) % 1.0) < 0.35) & (np.abs(np.abs(DU) - 0.05) < 0.009), "#1a1a1e", 0.8)
        bu = np.where(DU > 0, DU - 0.5, DU + 0.5)
        r_ = np.hypot(bu, (V - 0.6) * 0.42)
        put(img, (r_ < 0.09) & (r_ > 0.07), "#f4f1ea")
        put(img, (np.abs(bu) < 0.012) & (np.abs(V - 0.6) < 0.15) | (np.abs(V - 0.6) < 0.005) & (np.abs(bu) < 0.06), "#f4f1ea")
        wave = V < 0.13 + 0.03 * np.abs(np.sin(U * np.pi * 24))
        put(img, wave & (V > 0.06), "#f4f1ea")
        put(img, V < 0.06, "#a8946a")
        belt(img, "#3a3a3e", WAIST, 0.03, "#3a3a3e")
    elif kind == "civilServant":
        # (the city hall's work jacket: zipped, its flapped pockets, a name tag, its collar; grey trousers)
        img = fill(["#8a96a4", "#7a7e70"][c])
        zipper(img, 0.0, NECK - 0.02, WAIST - 0.02)
        for x_ in (-0.11, 0.11):
            pocket(img, x_, 0.66, 0.08, 0.07)
        tag = (np.abs(DU + 0.11) < 0.04) & (np.abs(V - 0.75) < 0.016)
        put(img, tag, "#f8f8f4")
        put(img, tag & (np.abs(DU + 0.11) < 0.025) & (np.abs(V - 0.75) < 0.003), "#2a2a2a")
        put(img, V > NECK - 0.03, ["#6a7684", "#5a5e52"][c])
        put(img, V < WAIST - 0.02, "#4a4c52")
        put(img, np.abs(V - (WAIST - 0.02)) < 0.014, ["#6a7684", "#5a5e52"][c])
    elif kind == "maidCoser":
        # (a shrine maiden's: the white kosode, its collar crossed with a red edge under it, the red hakama pleated, its white cord tied)
        img = fill("#f8f6f2")
        hak = ["#c8202a", "#9a2a5a"][c]
        put(img, V < WAIST + 0.04, hak)
        cross = crossing(0.3, 0.64)
        dim(img, cross & ~crossing(0.3, 0.645), 0.2)
        put(img, (np.abs(DU - (V - 0.64) * 0.3 - 0.028) < 0.005) & (V > 0.64), hak)
        pleats(img, WAIST + 0.04, 0.05, 0.14)
        put(img, np.abs(V - (WAIST + 0.04)) < 0.008, "#f8f6f2")
        put(img, (np.abs(DU) < 0.03) & (np.abs(V - (WAIST + 0.03)) < 0.03), "#f8f6f2")
    elif kind == "gyaru":
        # (a leopard print top, a denim mini, a chain belt)
        img = fill(["#d8a860", "#e8e0d0"][c])
        spot = ["#3a2414", "#5a5a5a"][c]
        for off, rr in ((0.0, 0.013), (0.5, 0.009)):
            cu = (U / 0.06 + off + 0.5 * (np.floor(V / 0.13) % 2)) % 1.0 - 0.5
            cv = (V / 0.13 + off) % 1.0 - 0.5
            d = np.hypot(cu * 0.06, cv * 0.13 * 0.42)
            put(img, (d < rr) & (d > rr * 0.55), spot)
        put(img, V < 0.46, "#4a6a9a")
        dim(img, (V < 0.46) & (np.abs(np.abs(DU) - 0.2) < 0.003), 0.3)
        put(img, (np.abs(V - 0.46) < 0.006) & ((((U / 0.012) % 1.0)) < 0.6), "#e0c060")
    # ---- the new kinds (item 377): two ways each
    elif kind == "housewife":
        if n < 2:
            # (a sweater and her kitchen apron, gingham, a pocket on it with a frill)
            img = fill(["#c87a6a", "#7a9aaa"][c])
            dim(img, (((U / 0.012) % 1.0) < 0.3), 0.05)
            ap = apron_mask(0.18, 0.64, 0.12)
            put(img, ap, "#f2ece0")
            put(img, ap & ((((U / 0.02) % 1.0) < 0.5) ^ (((V * 0.42 / 0.02) % 1.0) < 0.5)), ["#c8402a", "#2a4a8a"][c], 0.35)
            pocket(img, 0.0, 0.3, 0.14, 0.08, "#f8f4ea", flap=False)
            put(img, (np.abs(V - 0.34) < 0.006) & (np.abs(DU) < 0.07) & (((U / 0.01) % 1.0) < 0.6), ["#c8402a", "#2a4a8a"][c])
            put(img, np.abs(V - (WAIST + 0.04)) < 0.01, "#f2ece0")
        else:
            # (an open cardigan over a light blouse, buttons, a long printed skirt)
            img = fill(["#8a6a8a", "#6a8a6a"][c])
            put(img, (np.abs(DU) < 0.07) & (V > WAIST), "#f4f0e8")
            dim(img, (np.abs(np.abs(DU) - 0.07) < 0.004) & (V > WAIST), 0.3)
            shiny_buttons(img, "#f4f0e8", (0.5, 0.6, 0.7), 0.085, 0.008)
            put(img, V < WAIST, ["#3a3a4a", "#5a4a3a"][c])
            sk = img.copy()
            dots(sk, "#e8e0c8", 0.08, 0.16, 0.008, petals=5)
            img[V < WAIST] = sk[V < WAIST]
    elif kind == "taxiDriver":
        if n < 2:
            # (a white shirt and a navy vest, his tie, his name badge, the vest's buttons; navy trousers)
            img = fill("#f4f4f0")
            vest = ~vee(0.34, 0.1) & (V > WAIST - 0.03)
            put(img, vest, ["#1e2a44", "#2a2a2e"][c])
            tie(img, ["#7a1e2a", "#1e3a6a"][c])
            shiny_buttons(img, "#d8d8d0", (0.48, 0.55), 0.0, 0.008)
            badge = (np.abs(DU + 0.12) < 0.035) & (np.abs(V - 0.7) < 0.022)
            put(img, badge, "#f8f8f4")
            put(img, (np.abs(DU + 0.135) < 0.01) & (np.abs(V - 0.7) < 0.014), "#8a9ab0")
            put(img, V < WAIST - 0.03, "#1e2434")
        else:
            # (the company's grey jacket, its emblem on his chest, a tie)
            img = fill(["#5a6068", "#2a3a5a"][c])
            put(img, vee(0.26, 0.08), "#f4f4f0")
            tie(img, ["#24345a", "#7a1e2a"][c])
            lapels(img, "#3a3e46")
            shiny_buttons(img, "#e0c060", (0.5, 0.58), 0.0, 0.009)
            put(img, np.hypot(DU + 0.11, (V - 0.7) * 0.42) < 0.02, "#e0c060")
            put(img, np.hypot(DU + 0.11, (V - 0.7) * 0.42) < 0.011, ["#5a6068", "#2a3a5a"][c])
            put(img, V < WAIST, "#2a2e36")
    elif kind == "nurse":
        if n < 2:
            # (scrubs: a V-neck top, piped, a pen in its pocket, her ID card on its cord; the trousers the same)
            sc = ["#7ab0c8", "#e89ab0"][c]
            img = fill(sc)
            dim(img, np.abs(np.abs(DU) - 0.07 * np.clip((V - (NECK - 0.2)) / 0.2, 0, 1)) < 0.005, 0.35)
            put(img, vee(0.2, 0.065), "#f2f0ea")
            pocket(img, 0.11, 0.62, 0.07, 0.06, flap=False)
            put(img, (np.abs(DU - 0.1) < 0.004) & (V > 0.62) & (V < 0.67), "#1a1a2a")
            for sd in (-1, 1):
                put(img, (np.abs(DU - sd * (0.025 + (V - 0.62) * 0.1)) < 0.004) & (V > 0.62) & (V < NECK), "#2a5a9a")
            card = (np.abs(DU) < 0.03) & (np.abs(V - 0.58) < 0.035)
            put(img, card, "#f8f8f4")
            put(img, card & (np.abs(V - 0.6) < 0.012) & (np.abs(DU + 0.01) < 0.012), "#9ab0c8")
            dim(img, np.abs(V - WAIST) < 0.01, 0.2)
        else:
            # (a navy cardigan over white scrubs, the night cold; her card on its cord)
            img = fill("#f2f0ea")
            cardi = np.abs(DU) > 0.075
            put(img, cardi, ["#1e2a44", "#4a3a4a"][c])
            dim(img, cardi & (((U / 0.01) % 1.0) < 0.3), 0.08)
            shiny_buttons(img, "#d8d8d0", (0.5, 0.6, 0.7), 0.09, 0.008)
            card = (np.abs(DU) < 0.03) & (np.abs(V - 0.6) < 0.035)
            put(img, card, "#f8f8f4")
            put(img, card & (np.abs(V - 0.62) < 0.012), "#9ab0c8")
            put(img, V < WAIST, "#e8e6e0")
    elif kind == "constructionWorker":
        if n < 2:
            # (a navy shirt under a lime vest with its silver bands; his baggy tobi trousers)
            img = fill(["#2a3550", "#4a4a3a"][c])
            # (the vest all the way round, its silver bands too: seen from behind as from in front)
            vest = (V > WAIST - 0.02) & ~vee(0.3, 0.09)
            put(img, vest, "#c8e030")
            for v_ in (0.55, 0.69):
                reflect(img, v_, 0.024)
                put(img, vee(0.3, 0.09) & band_v(v_, 0.024), ["#2a3550", "#4a4a3a"][c])
            put(img, V < WAIST - 0.02, ["#9a8a5a", "#5a5a4a"][c])
            dim(img, (V < WAIST - 0.02) & (np.abs(np.sin(U * 2 * np.pi * 14)) < 0.15), 0.18)
            belt(img, "#2a2420", WAIST - 0.02, 0.03, "#b0b0a8")
        else:
            # (an orange work jacket, silver bands round it, its zip and pockets; navy trousers)
            img = fill(["#e86a2a", "#3a5a8a"][c])
            for v_ in (0.32, 0.62):
                reflect(img, v_, 0.026)
            zipper(img, 0.0, NECK - 0.02, WAIST)
            for x_ in (-0.11, 0.11):
                pocket(img, x_, 0.72, 0.07, 0.06)
            put(img, V < WAIST, "#2a3044")
    elif kind == "marketWorker":
        if n < 2:
            # (a hooded top under the long rubber apron, its bib and its neck strap, the light on its rubber)
            img = fill(["#2a3550", "#5a5a5e"][c])
            ap = apron_mask(0.21, 0.74, 0.15)
            put(img, ap, ["#2a4a3a", "#1c1c20"][c])
            dim(img, ap & (np.abs(np.abs(DU) - 0.21) < 0.004) & (V < WAIST + 0.04), 0.3)
            for sd in (-1, 1):
                put(img, (np.abs(DU - sd * 0.03) < 0.004) & (V > 0.74) & (V < NECK - 0.02), "#d8d8d0")
        else:
            # (a quilted vest over a check shirt, the rubber apron below)
            img = fill(["#c8302a", "#2a5a3a"][c])
            plaid(img, V > 0, "#1a1a1e", "#e8e0c8", 0.04)
            vest = (np.abs(DU) > 0.06) & (V > WAIST)
            put(img, vest, ["#3a3a3a", "#5a3a2a"][c])
            dim(img, vest & (((V / 0.05) % 1.0) < 0.12), 0.3)
            zipper(img, 0.06, NECK - 0.02, WAIST)
            put(img, V < WAIST + 0.02, "#1c1c20")
    elif kind == "bandman":
        if n < 2:
            # (the rider's jacket: black leather, its zip slanting across, silver studs at its collar; a white band tee under it; black jeans)
            img = fill("#1a1a1e")
            put(img, (np.abs(DU + 0.02) < 0.06) & (V > 0.55), ["#f2f0ea", "#c8302a"][c])
            bolt = (np.abs(DU + 0.02 - (V - 0.66) * 0.5) < 0.008) & (np.abs(V - 0.66) < 0.05)
            put(img, bolt, ["#1a1a1e", "#f2f0ea"][c])
            zline = np.abs(DU - (0.03 + (V - 0.4) * 0.12)) < 0.004
            put(img, zline & (V > WAIST - 0.02) & (V < NECK - 0.02), "#c8ccd0")
            for k_ in range(5):
                put(img, np.hypot(DU - (-0.1 + k_ * 0.05), (V - (NECK - 0.03)) * 0.42) < 0.006, "#d8dce0")
            put(img, V < WAIST - 0.02, "#22242a")
            belt(img, "#0e0e10", WAIST - 0.02, 0.026, "#c8ccd0")
        else:
            # (a flannel shirt open over a black tee with a star on it, ripped jeans)
            img = fill(["#a8302a", "#2a5a3a"][c])
            plaid(img, V > WAIST, "#1a1a1e", "#e8e0c8", 0.035)
            put(img, (np.abs(DU) < 0.07) & (V > WAIST), "#1a1a1e")
            a_ = np.arctan2((V - 0.64) * 0.42, DU)
            put(img, np.hypot(DU, (V - 0.64) * 0.42) < 0.03 * (0.55 + 0.45 * np.cos(5 * a_)), "#e8e0c8")
            put(img, V < WAIST, "#5a7aa8")
            put(img, (V < 0.26) & (V > 0.22) & (np.abs(np.abs(DU) - 0.1) < 0.03) & (((V / 0.008) % 1.0) < 0.5), "#e8ecf0")
    elif kind == "offShiftChef":
        if n < 2:
            # (a white chef's coat, double-breasted: two rows of cloth buttons, the stand collar piped; houndstooth trousers)
            img = fill("#f8f8f4")
            dim(img, np.abs(DU - 0.03) < 0.003, 0.25)
            for x_ in (-0.06, 0.08):
                shiny_buttons(img, ["#f0f0ea", "#1a1a1e"][c], (0.5, 0.58, 0.66, 0.74), x_, 0.01)
            put(img, (V > NECK - 0.04) & (V < NECK - 0.03), ["#24345a", "#c8302a"][c])
            put(img, V < WAIST - 0.02, "#2a2a2e")
            put(img, (V < WAIST - 0.02) & ((((U / 0.012) % 1.0) < 0.5) ^ (((V * 0.42 / 0.012) % 1.0) < 0.5)), "#e8e8e0", 0.6)
        else:
            # (a cook's white coat, its front crossed and tied, a navy apron below with a white crest)
            img = fill("#f8f8f4")
            put(img, crossing(0.3, 0.6) & ~crossing(0.3, 0.605), "#d8d8d0")
            dim(img, crossing(0.3, 0.6), 0.08)
            put(img, (np.abs(DU - 0.16) < 0.005) & (np.abs(V - 0.58) < 0.04), "#f0f0ea")
            ap = (np.abs(DU) < 0.26) & (V < WAIST + 0.02)
            put(img, ap, ["#1e2a4a", "#3a2a4a"][c])
            put(img, np.abs(V - (WAIST + 0.02)) < 0.012, ["#1e2a4a", "#3a2a4a"][c])
            r_ = np.hypot(DU, (V - 0.24) * 0.42)
            put(img, (r_ < 0.04) & (r_ > 0.03), "#f4f2ec")
            put(img, (r_ < 0.03) & (np.abs(DU) < 0.006), "#f4f2ec")
    elif kind == "ama":
        if n < 2:
            # (item 1567: the Taiwanese grandmother's flowered blouse, as every market's stall sells them: big blooms on a dark ground, little
            # ones between, a round collar of the same cloth, buttoned down its front; loose dark trousers)
            ground = ["#28304e", "#5e2232"][c]
            img = fill(ground)
            top = V >= WAIST - 0.02
            fl = img.copy()
            dots(fl, "#f0e6d0", 0.05, 0.11, 0.007, petals=5)
            dots(fl, ["#e0708e", "#e8b848"][c], 0.1, 0.22, 0.024, petals=5)
            dots(fl, ["#f2d070", "#c83a3a"][c], 0.1, 0.22, 0.007)
            img[top] = fl[top]
            dim(img, (np.abs(DU - 0.012) < 0.003) & top & (V < NECK - 0.02), 0.35)
            shiny_buttons(img, "#f4f0e6", (0.52, 0.62, 0.72), 0.012, 0.008)
            col_v = NECK - 0.025 + 0.05 * (DU / 0.11) ** 2
            put(img, (np.abs(V - col_v) < 0.014) & (np.abs(DU) < 0.13), ground)
            dim(img, (np.abs(V - col_v + 0.014) < 0.003) & (np.abs(DU) < 0.13), 0.3)
            put(img, V < WAIST - 0.02, ["#26262c", "#30282a"][c])
        else:
            # (her quilted vest (鋪棉背心) over a flowered blouse, maroon or navy, stitched on the slant into diamonds each puffed between its
            # seams, open down its front and the blouse's flowers there and at its armholes; its edges piped a shade darker)
            vest = ["#6e2432", "#26365c"][c]
            img = fill(["#efe6d6", "#c9b9d9"][c])
            dots(img, ["#d8506a", "#f4f0e8"][c], 0.05, 0.11, 0.009, petals=5)
            dots(img, ["#e8c050", "#8a5aa8"][c], 0.05, 0.11, 0.003)
            front = vee(0.42, 0.11) | ((np.abs(DU) < 0.02) & (V > WAIST - 0.06))
            arm = (np.abs(np.abs(DU) - 0.25) < 0.075) & (V > 0.7)
            vm = ~front & ~arm & (V > WAIST - 0.06)
            put(img, vm, vest)
            qa = ((U + V * 0.42) / 0.04) % 1.0
            qb = ((U - V * 0.42) / 0.04) % 1.0
            qd = np.minimum(np.minimum(qa, 1 - qa), np.minimum(qb, 1 - qb))
            dim(img, np.where(vm, (1 - qd / 0.5) ** 4, 0.0), 0.3)
            dim(img, vm & (qd < 0.05), 0.25)
            inner = np.roll(vm, 3, axis=1) & np.roll(vm, -3, axis=1) & np.roll(vm, 3, axis=0) & np.roll(vm, -3, axis=0)
            dim(img, vm & ~inner & (V < 0.97), 0.3)
            put(img, V < WAIST - 0.06, ["#26262c", "#2a2a32"][c])
    else:
        img = fill("#888888")
    return img


NEW_KINDS = {"housewife", "taxiDriver", "nurse", "constructionWorker", "marketWorker", "bandman", "offShiftChef", "ama"}


def outfit(kind, n):
    """what `kind` wears (its `n`th colours), as a picture round the body"""
    if n >= 2 or kind in NEW_KINDS:
        img = more_outfits(kind, n)
    elif kind == "salaryman":
        suit = ["#2b3444", "#3a3e46"][n]
        img = fill(suit)
        pinstripe(img, "#5a6474")
        put(img, vee(0.24, 0.075), "#f4f2ee")
        tie(img, ["#a8322a", "#2a4a8a"][n], "#e8c050")
        lapels(img, "#1a2030")
        shiny_buttons(img, "#1a1e26", (0.5, 0.58), 0.0, 0.008)
        # (a breast pocket, its white square peeking out; the two pockets' flaps low at the sides)
        pocket(img, 0.1, 0.7, 0.05, 0.012, flap=False)
        put(img, (np.abs(DU - 0.1) < 0.02) & (V > 0.706) & (V < 0.706 + 0.018 * (1 - np.abs(DU - 0.1) / 0.02)), "#f4f2ee")
        for x_ in (-0.12, 0.12):
            pocket(img, x_, 0.34, 0.07, 0.03)
    elif kind == "officeLady":
        img = fill(["#6a6f78", "#7a5a5a"][n])
        put(img, V < WAIST, ["#4a4f58", "#5a3e3e"][n])
        put(img, vee(0.22, 0.07), "#f6f4f0")
        lapels(img, "#40444c")
        shiny_buttons(img, "#d8c070", (0.55,), 0.0, 0.009)
        # (a narrow belt at the waist, the skirt pleated under it, a pocket's flap either side)
        belt(img, "#2a2420", WAIST + 0.015, 0.022)
        pleats(img, WAIST, 0.05, 0.1)
        for x_ in (-0.11, 0.11):
            pocket(img, x_, 0.52, 0.06, 0.024)
    elif kind == "schoolgirl":
        img = fill("#f4f1ea")
        put(img, V < WAIST, "#23324a")
        put(img, (V < WAIST) & (np.abs(((U / 0.035) % 1.0) - 0.5) < 0.05), "#16223a")
        put(img, (V > 0.76) | vee(0.2, 0.09) & (V > 0.66), "#23324a")
        put(img, vee(0.2, 0.06) & (V > 0.66), "#f4f1ea")
        put(img, (np.abs(V - 0.79) < 0.008) & ~vee(0.2, 0.1), "#f4f1ea")
        put(img, (np.abs(DU) < 0.03 + (0.72 - V) * 0.25) & (V > 0.6) & (V < 0.72), ["#c8302a", "#2a4a9a"][n])
        # (the collar's two white lines along its edge; the scarf's knot shaded; the skirt's pleats folded)
        put(img, (np.abs(V - 0.772) < 0.004) & ~vee(0.2, 0.1), "#f4f1ea")
        dim(img, (np.abs(DU) < 0.03) & (np.abs(V - 0.715) < 0.01), 0.25)
        pleats(img, WAIST, 0.035, 0.12)
    elif kind == "schoolboy":
        img = fill(["#1c1e26", "#22263a"][n])
        shiny_buttons(img, "#e0b040", (0.48, 0.58, 0.68, 0.78), 0.0, 0.012)
        put(img, V > 0.84, "#101218")
        # (the stand collar's white liner showing at its top, a breast pocket, the front's seam down it)
        put(img, V > 0.972, "#f2f0ea")
        pocket(img, 0.11, 0.72, 0.05, 0.012, flap=False)
        dim(img, (np.abs(DU) < 0.0025) & (V < 0.84), 0.35)
    elif kind == "grandma":
        img = fill(["#c9b48a", "#9a8ab0"][n])
        dots(img, "#f2e8d8", 0.06, 0.14, 0.011, petals=5)
        put(img, np.abs(DU) < 0.006, "#7a6a50")
        shiny_buttons(img, "#f4f0e6", (0.5, 0.6, 0.7), 0.012, 0.009)
        put(img, V < WAIST - 0.04, ["#5a4a3e", "#4a4a5a"][n])
        # (a cardigan's ribbed band down its front and at its hem; two patch pockets)
        dim(img, (np.abs(DU - 0.012) < 0.018) & (V > WAIST - 0.04) & (((V / 0.012) % 1.0) < 0.4), 0.12)
        dim(img, (V > WAIST - 0.04) & (V < WAIST + 0.02) & (((U / 0.008) % 1.0) < 0.4), 0.15)
        for x_ in (-0.1, 0.12):
            pocket(img, x_, WAIST + 0.08, 0.06, 0.05, flap=False)
    elif kind == "grandpa":
        img = fill("#f0ece2")
        vest = ~vee(0.36, 0.11) & (V > WAIST - 0.02)
        put(img, vest, ["#7a5a3a", "#5a6a4a"][n])
        put(img, vest & ((np.abs(((U / 0.04) % 1.0) - 0.5) < 0.08) | (np.abs(((V / 0.05) % 1.0) - 0.5) < 0.1)), "#000000", 0.15)
        put(img, V < WAIST - 0.02, "#4a4038")
        # (the vest's buttons, a watch chain looped from one to its pocket, the pocket's welt)
        shiny_buttons(img, "#d8c070", (0.5, 0.58, 0.66), 0.0, 0.008)
        pocket(img, -0.1, 0.56, 0.05, 0.01, flap=False)
        chain = np.abs(V - (0.58 - 0.5 * (DU + 0.1) * (DU - 0.0) * 4)) < 0.003
        put(img, chain & (DU > -0.1) & (DU < 0.0) & (((U / 0.006) % 1.0) < 0.6), "#e0c060")
    elif kind == "kid":
        img = fill(["#e85a4a", "#4a8ad8"][n])
        put(img, ((V / 0.07) % 1.0) < 0.45, "#f6f2ea")
        put(img, V < WAIST, "#2a4a7a")
        # (a patch pocket with a star sewn on, the shorts' waistband)
        pocket(img, 0.1, 0.62, 0.06, 0.05, "#f6d24a", flap=False)
        a_ = np.arctan2((V - 0.62) * 0.42, DU - 0.1)
        put(img, np.hypot(DU - 0.1, (V - 0.62) * 0.42) < 0.011 * (0.62 + 0.38 * np.cos(5 * a_)), "#e8503a")
        belt(img, "#1e3a6a", WAIST - 0.01, 0.02, "#1e3a6a")
    elif kind == "uncle":
        img = fill(["#4a7a5a", "#a8432f"][n])
        dots(img, "#f2d0a0", 0.09, 0.2, 0.02, petals=5)
        dots(img, "#2a3a2a", 0.09, 0.2, 0.005)
        shiny_buttons(img, "#f4f0e6", (0.5, 0.6, 0.7, 0.8), 0.0, 0.008)
        # (the open camp collar's shadow either side of the neck, a breast pocket)
        dim(img, vee(0.14, 0.11) & ~vee(0.14, 0.07), 0.25)
        pocket(img, 0.11, 0.68, 0.06, 0.05, flap=False)
        put(img, V < WAIST - 0.03, "#c8b48a")
    elif kind == "collegeStudent":
        img = fill(["#6d7f8c", "#8a4a3a"][n])
        check(img, "#1a1a1a", "#f0e8d0")
        put(img, vee(0.3, 0.09), "#f2f0ea")
        put(img, V < WAIST, "#3a4a6a")
        put(img, (V < WAIST) & (np.abs(((U / 0.25) % 1.0) - 0.5) < 0.004), "#c8a050")
        # (the tee under the open shirt: a round print on it; the shirt's front edges shaded; the jeans' belt)
        put(img, np.hypot(DU, (V - 0.66) * 0.42) < 0.03, ["#3a6a9a", "#c8402a"][n])
        put(img, np.hypot(DU, (V - 0.66) * 0.42) < 0.018, "#f2f0ea")
        dim(img, np.abs(np.abs(DU) - 0.09 * np.clip((V - (NECK - 0.3)) / 0.3, 0, 1)) < 0.005, 0.3)
        belt(img, "#4a3020", WAIST, 0.024)
    elif kind == "yukataLady":
        # (item 793, the owner's ???梁??臭誑??啣撌交??臬恥鈭箇?銵??銝?with his sheet of the Edo patterns: the first a black yukata of white
        # 璇?between dotted lines, the second a pink one of 暻颯??in a deeper rose, as the sheet has them (they were blue and rose, five-petalled
        # dots on both); the picture's stretched up 1.19 on her (its height 0.42 of its width round her), so each drawn as tall again)
        stretch = OH / (0.42 * OW)
        if n == 0:
            img = edo_pattern("ume", OW, OH, OW / 9, rgb("#1d1c22"), rgb("#cbc6bc"), flower=rgb("#f4efe6"), lw=0.8 * OW / 512, aspect=stretch)
        else:
            img = edo_pattern("asanoha", OW, OH, OW / 14, rgb("#f1a8a4"), rgb("#bf4b6d"), lw=0.75 * OW / 512, aspect=stretch)
        cross =(np.abs(DU - (V - 0.6) * 0.32) < 0.03) & (V > 0.6) | (np.abs(DU + (V - 0.6) * 0.32) < 0.03) & (V > 0.66)
        put(img, cross, "#f4efe6")
        put(img, (V > 0.42) & (V < 0.58), ["#e8b84a", "#e8d8a8"][n])
        put(img, np.abs(V - 0.5) < 0.008, "#c8302a")
        # (the obi woven (a diagonal), its edges shaded; the obijime's tassel at the front; the white under-collar along the crossing)
        dim(img, (V > 0.42) & (V < 0.58) & ((((U * 3 + V) / 0.02) % 1.0) < 0.3), 0.1)
        dim(img, (V > 0.42) & (V < 0.58) & ((np.abs(V - 0.425) < 0.006) | (np.abs(V - 0.575) < 0.006)), 0.25)
        put(img, (np.abs(DU - 0.04) < 0.006) & (V > 0.44) & (V < 0.5), "#c8302a")
        put(img, (np.abs(DU - (V - 0.6) * 0.32 - 0.026) < 0.006) & (V > 0.6), "#ffffff")
    elif kind == "delinquent":
        img = fill("#15161c")
        put(img, np.abs(DU) < 0.05 + 0.02 * (V > 0.6), "#a8242a")
        put(img, (np.abs(np.abs(DU) - 0.05) < 0.006), "#e0b040")
        shiny_buttons(img, "#e0b040", (0.3, 0.42, 0.54), -0.065, 0.01)
        put(img, V > 0.86, "#0c0d12")
        # (a swirl embroidered in gold across his back)
        bu = np.where(DU > 0, DU - 0.5, DU + 0.5)
        r_ = np.hypot(bu, (V - 0.6) * 0.42)
        a_ = np.arctan2((V - 0.6) * 0.42, bu)
        put(img, (r_ < 0.11) & (np.abs(((r_ * 60 + a_ / np.pi) % 1.0) - 0.5) < 0.12), "#d8a830")
    elif kind == "bosozoku":
        coat = ["#f2efe8", "#4a2a5e"][n]
        img = fill(coat)
        ink = "#c8302a" if n == 0 else "#e0b040"
        for k in range(4):
            put(img, (np.abs(DU - 0.1) < 0.012) & (np.abs(V - (0.78 - k * 0.07)) < 0.025), ink)
            put(img, (np.abs(DU - 0.14) < 0.006) & (np.abs(V - (0.76 - k * 0.07)) < 0.03), ink)
        put(img, (np.abs(DU) < 0.004), "#000000", 0.3)
        put(img, V > 0.84, coat)
        # (a sash across from the shoulder to the hip, its edges dark)
        sash = np.abs(V - (0.86 - (DU + 0.2) * 1.4)) < 0.035
        put(img, sash & (np.abs(DU) < 0.25), ["#c8302a", "#f2efe8"][n])
        dim(img, (np.abs(np.abs(V - (0.86 - (DU + 0.2) * 1.4)) - 0.035) < 0.003) & (np.abs(DU) < 0.25), 0.4)
    elif kind == "foreignTourist":
        img = fill(["#e8d24a", "#4aa8d8"][n])
        if n == 1:
            dots(img, "#f4f0e0", 0.09, 0.2, 0.02, petals=5)
        else:
            put(img, np.hypot(DU * 1.0, (V - 0.66) * 0.42) < 0.05, "#e85a4a")
            put(img, np.hypot(DU * 1.0, (V - 0.66) * 0.42) < 0.03, "#f6f2ea")
        put(img, V < WAIST, "#a8946a")
        # (a camera's strap across him, the shorts' belt)
        strap = np.abs(V - (0.9 - (DU + 0.22) * 1.2)) < 0.012
        put(img, strap & (np.abs(DU) < 0.3), "#2a2a2e")
        dim(img, strap & (((U / 0.01) % 1.0) < 0.3) & (np.abs(DU) < 0.3), 0.3)
        belt(img, "#5a4028", WAIST, 0.022)
    elif kind == "civilServant":
        img = fill(["#4a4e56", "#3a4250"][n])
        put(img, vee(0.24, 0.07), "#f4f2ee")
        tie(img, ["#2a2e3a", "#5a2a2a"][n])
        lapels(img, "#30343a")
        put(img, (np.abs(DU + 0.12) < 0.025) & (np.abs(V - 0.7) < 0.03), "#f6f4ee")
        put(img, (np.abs(DU + 0.12) < 0.02) & (np.abs(V - 0.715) < 0.006), "#3a5a9a")
        # (two pens clipped in his breast pocket, the pocket's welt; his buttons)
        pocket(img, 0.11, 0.68, 0.05, 0.01, flap=False)
        put(img, (np.abs(DU - 0.1) < 0.003) & (V > 0.685) & (V < 0.72), "#1a1a1a")
        put(img, (np.abs(DU - 0.115) < 0.003) & (V > 0.685) & (V < 0.715), "#c8302a")
        shiny_buttons(img, "#1a1c22", (0.5, 0.58), 0.0, 0.008)
    elif kind == "maidCoser":
        img = fill("#1c1c24")
        apron = ((np.abs(DU) < 0.16) & (V < WAIST + 0.02)) | ((np.abs(DU) < 0.075) & (V >= WAIST) & (V < 0.72))
        put(img, apron, "#f8f6f2")
        put(img, apron & (V < 0.05), "#e8e2d8")
        put(img, (np.abs(np.abs(DU) - 0.06) < 0.01) & (V > 0.72) & (V < NECK), "#f8f6f2")
        put(img, (V > 0.8) & (np.abs(DU) < 0.12), "#f8f6f2")
        put(img, (np.abs(DU) < 0.02) & (np.abs(V - 0.79) < 0.02), "#c8302a")
        # (the apron's frilled edge, scalloped, and its strings to the back; the dress's pleats under it)
        edge_u = np.abs(np.abs(DU) - 0.16) < 0.012
        put(img, edge_u & (V < WAIST + 0.02) & (np.abs(((V / 0.03) % 1.0) - 0.5) < 0.4), "#f8f6f2")
        put(img, (V < 0.03) & (np.abs(DU) < 0.17) & (np.abs(((U / 0.015) % 1.0) - 0.5) < 0.38), "#f8f6f2")
        put(img, (np.abs(V - (WAIST + 0.01)) < 0.008) & (np.abs(DU) > 0.16), "#f8f6f2")
        pleats(img.reshape(img.shape), WAIST, 0.045, 0.08)
    elif kind == "gyaru":
        img = fill(["#f06aa0", "#f2f0ea"][n])
        put(img, (V > 0.44) & (V < 0.52), "#d8a07a")
        put(img, V < 0.46, ["#3a5a8a", "#1c1c22"][n])
        put(img, (V > 0.44) & (V < 0.465), "#e8c050")
        put(img, vee(0.16, 0.06), "#d8a07a")
        # (studs along her belt, a heart on her top)
        put(img, (np.abs(V - 0.452) < 0.006) & (np.abs(((U / 0.02) % 1.0) - 0.5) < 0.12), "#f4f0e6")
        hx, hy = (DU - 0.08) / 0.03, (V - 0.64) * 0.42 / 0.03
        put(img, (hx * hx + (hy - np.sqrt(np.abs(hx)) * 0.7) ** 2) < 0.9, ["#f2f0ea", "#e8407a"][n])
    else:
        img = fill("#888888")
    body_shade(img)
    fold_shade(img, drape())
    seams(img)
    weave(img)
    return img


def outfit_fine(kind, n, ss=2):
    """(item 1745, the owner's 「然後每個角色的服裝須優化及細緻化」) `kind`'s `n`th clothes painted at `ss` times the pixels each way, each kind's
    own details sewn on (blender/wardrobe.py: its cloth, stitching, pockets, buttons...), and averaged down to the picture's size: every edge
    soft to a part of a pixel (they stepped a pixel at a time), the stitches' dashes fine enough to read"""
    global OW, OH, U, V, DU, AY
    keep = OW, OH, U, V, DU, AY
    OW, OH = keep[0] * ss, keep[1] * ss
    U = np.tile((np.arange(OW) + 0.5) / OW, (OH, 1))
    V = np.tile(((np.arange(OH) + 0.5) / OH)[:, None], (1, OW))
    DU, AY = U - 0.5, V * BODY_TOP
    try:
        img = outfit(kind, n)
        XS = BODY_TOP / 0.42
        wardrobe.folk(kind, n, img, dict(U=U, V=V, DU=DU, X=DU * XS, Y=AY, XS=XS, px=XS / OW, BODY_TOP=BODY_TOP, WAIST=WAIST, NECK=NECK))
    finally:
        OW, OH, U, V, DU, AY = keep
    return np.clip(img, 0, 1).reshape(OH, ss, OW, ss, 3).mean(axis=(1, 3)).astype(np.float32)


KINDS = ["salaryman", "officeLady", "schoolgirl", "schoolboy", "grandma", "grandpa", "kid", "uncle", "collegeStudent", "yukataLady", "delinquent",
         "bosozoku", "foreignTourist", "civilServant", "maidCoser", "gyaru",
         "housewife", "taxiDriver", "nurse", "constructionWorker", "marketWorker", "bandman", "offShiftChef", "ama"]
# (written as a PNG, then made a JPEG at 88 (item 347): at twice the pixels each way the weave's grain made the PNGs four times the bytes; a
# JPEG holds the clothes as well at less than the old PNGs. The PNG let go)
# (FOLD_NORMAL=1 with OUTFITS: the folds' normal map written too, the model left as it is (item 1745))
if not os.environ.get("OUTFITS") or os.environ.get("FOLD_NORMAL"):
    write_png(os.path.join(TEX_DIR, "outfit_normal.png"), fold_normals())
_jpg = bpy.context.scene.render.image_settings
_jpg.file_format = "JPEG"
_jpg.quality = 88
# (item 377: four pictures a kind, two ways of dressing in two colours each: 0 and 1 the first, 2 and 3 the second)
# (OUTFITS="kind:n,n;kind:n": only those written, the rest of the pictures, the faces and the model left as they are (item 793: the two
# yukatas painted again, nothing else touched))
_only = {f"{k}:{x}" for part in os.environ.get("OUTFITS", "").split(";") if ":" in part for k, xs in [part.split(":")] for x in xs.split(",")}
for kind in KINDS:
    for n in (0, 1, 2, 3):
        if _only and f"{kind}:{n}" not in _only:
            continue
        _png = os.path.join(TEX_DIR, f"outfit_{kind}_{n}.png")
        # (item 1730: the band the sleeves' insides take, lighter at the lip, darker in)
        write_png(_png, sleeve_band(outfit_fine(kind, n), V))
        _im = bpy.data.images.load(_png)
        _im.save_render(os.path.join(TEX_DIR, f"outfit_{kind}_{n}.jpg"), scene=bpy.context.scene)
        bpy.data.images.remove(_im)
        os.remove(_png)
if _only:
    print("FOLK_OUTFITS_ONLY", ",".join(sorted(_only)))
    sys.exit(0)

# ---- faces: eight expressions side by side, each a cell 256 across, painted in degrees round the head (so a circle is a circle)
FC = 256
fu = np.tile((np.arange(FC) + 0.5) / FC, (FC, 1))
fv = np.tile(((np.arange(FC) + 0.5) / FC)[:, None], (1, FC))
AZ = FACE_AZ[0] + (FACE_AZ[1] - FACE_AZ[0]) * fu
EL = FACE_EL[0] + (FACE_EL[1] - FACE_EL[0]) * fv
EYE_AZ, EYE_EL = 19.5, 3.2
BROW_EL, MOUTH_EL = 17.6, -19.6
EXPR = ["neutral", "blink", "joy", "mad", "sad", "chew", "talk", "surprised"]


def arc_mask(cx, cy, half, bend, thick, slope=0.0):
    """a stroke across from cx-half to cx+half, bowed by `bend` (up at its middle when positive), tipped by `slope`, `thick` across (degrees)"""
    t = (AZ - cx) / half
    y = cy + bend * (1 - t * t) + slope * t
    d = np.abs(EL - y)
    w = thick * (1 - 0.35 * t * t)
    return np.clip((w - d) / 0.35 + 0.5, 0, 1) * (np.abs(t) <= 1.0)


def oval(cx, cy, rx, ry):
    return np.clip((1 - np.hypot((AZ - cx) / rx, (EL - cy) / ry)) * min(rx, ry) / 0.35 + 0.5, 0, 1)


def paint_face(ftype, expr):
    col = np.zeros((FC, FC, 3), np.float32)
    al = np.zeros((FC, FC), np.float32)

    def lay(mask, c, a=1.0):
        # (laid over what's there, its colour kept as it is where it's faint: not darkened toward the empty black under it)
        m = np.clip(mask * a, 0, 1)
        out_a = m + al * (1 - m)
        col[:] = np.where(out_a[..., None] > 1e-4, (rgb(c) * m[..., None] + col * (al * (1 - m))[..., None]) / np.maximum(out_a, 1e-4)[..., None], col)
        al[:] = out_a
    big = {"kid": 1.15, "female": 1.06, "male": 1.0, "elder": 0.88}[ftype]
    ex_r, ey_r = 3.8 * big, 5.3 * big
    brow_c = "#8a8580" if ftype == "elder" else "#3a2418"
    eye_c = "#1c1410"
    lip = "#b8483e" if ftype == "female" else "#6a2a20"
    # (a soft blush)
    for sd in (-1, 1):
        lay(oval(sd * 30, -11.8, 6.4, 3.6), "#f08a7a", 0.45)
    for sd in (-1, 1):
        cx = sd * EYE_AZ
        if expr == "blink":
            lay(arc_mask(cx, EYE_EL - 1.0, 3.6 * big, -1.4, 0.75), eye_c)
        elif expr == "joy":
            lay(arc_mask(cx, EYE_EL - 1.5, 3.8 * big, 3.0, 0.8), eye_c)
        else:
            sx, sy = (1.2, 1.25) if expr == "surprised" else (1.0, 1.0)
            o = oval(cx, EYE_EL, ex_r * sx, ey_r * sy)
            if expr == "mad":
                o = o * (EL < EYE_EL + 2.4 - 2.0 * sd * (AZ - cx) / ex_r)
            lay(o, eye_c)
            lay(oval(cx + 1.1 * big, EYE_EL + 2.0 * big, 1.4 * big, 1.5 * big), "#ffffff")
            lay(oval(cx - 1.0 * big, EYE_EL - 2.2 * big, 0.7 * big, 0.75 * big), "#ffffff")
            if ftype == "female":
                lay(arc_mask(cx + sd * 3.6, EYE_EL + 4.6, 1.4, 0.0, 0.5, 0.8), eye_c)
        if ftype == "elder" and expr != "joy":
            lay(arc_mask(cx + sd * 6.0, EYE_EL - 3.2, 1.2, 0.4, 0.3), "#b07a5a", 0.6)
        # (brows)
        slope = {"mad": -2.2, "sad": 2.0}.get(expr, 0.0) * sd * -1
        lift = 2.0 if expr in ("joy", "surprised") else 0.0
        lay(arc_mask(cx, BROW_EL + lift, 4.4, 1.0, 0.75 if ftype != "male" else 0.95, slope), brow_c)
    # (the mouth)
    if expr in ("neutral", "blink"):
        lay(arc_mask(0, MOUTH_EL + 0.6, 3.4, -1.1, 0.55), lip)
    elif expr == "joy":
        m = (EL < MOUTH_EL + 1.6) & (EL > MOUTH_EL + 1.6 - 4.5 * np.sqrt(np.clip(1 - (AZ / 4.6) ** 2, 0, 1)))
        lay(m.astype(np.float32), "#6a2018")
        lay(oval(0, MOUTH_EL - 1.4, 2.4, 1.0) * m, "#e8786a")
    elif expr == "mad":
        lay(arc_mask(0, MOUTH_EL, 3.0, 0.8, 0.55, 0.0), lip)
    elif expr == "sad":
        lay(arc_mask(0, MOUTH_EL - 0.6, 3.0, 1.4, 0.55), lip)
    elif expr == "chew":
        lay(oval(0, MOUTH_EL, 2.6, 1.9), "#6a2018")
        lay(oval(0, MOUTH_EL - 0.9, 1.5, 0.7), "#e8786a")
    elif expr == "talk":
        lay(oval(0, MOUTH_EL, 3.0, 2.3), "#6a2018")
        lay(oval(0, MOUTH_EL - 1.2, 1.9, 0.9), "#e8786a")
    elif expr == "surprised":
        lay(oval(0, MOUTH_EL - 0.5, 2.2, 2.8), "#6a2018")
    return np.concatenate([col, al[..., None]], -1)


for ftype in ("male", "female", "elder", "kid"):
    strip = np.concatenate([paint_face(ftype, e) for e in EXPR], axis=1)
    write_png(os.path.join(TEX_DIR, f"face_{ftype}.png"), strip)

# ===================================================================== preview, export
if PREVIEW:
    show = set((os.environ.get("PREVIEW_SHOW") or "hair_crop").split(","))
    for o in parts:
        if o.name.startswith("Folk_"):
            o.hide_render = o.name[len("Folk_"):] not in show
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(*map(float, os.environ.get("PREVIEW_CAM", "0.7,1.1,1.9").split(",")))
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (Vector(P(*map(float, os.environ.get("PREVIEW_AT", "0,0.5,0").split(",")))) - cam.location).to_track_quat("-Z", "Y")
    cam.data.lens = 42
    bpy.context.scene.camera = cam
    sun_ = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun_.data.energy = 4
    sun_.rotation_euler = (0.6, 0.3, 0.4)
    bpy.context.collection.objects.link(sun_)
    w = bpy.data.worlds.new("W")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.5, 0.5, 1)
    bpy.context.scene.world = w
# ---- (item 1734, the owner's 「模型頭髮的細節都需要提高，目前都太死板」) every hairstyle's hair: it was its colour alone, one smooth shell. Its
# faces in the hair's colour given a place on one picture shared by every customer (textures/folk/hair.png: locks side by side round the
# head, a groove between two, strands down them, a broken band of sheen; its normals in its colour, its shade in its alpha; the game lays it
# over their own hair's colour), by where they are round the head's middle (round it, u; up it, v: the locks fall from the crown); and the
# shells' open edges (the fringe, the nape, the sides) cut into locks (common.scallop): nothing added. The grandmother's perm (its curls a
# picture of their own) and the perm's lobes left as they were
# ---- (item 1760, the owner's 「且髮絲不順」) the picture made twice as tall: its lower half the locks as they were (u round the hair's whorl,
# v by the height on the head, as the hair's UVs at the end lay them: their v halved), its upper half the whorl itself, the same locks seen
# from over the whorl (WHORL), drawn point by point (each point of it the locks' picture where that point of the head is), so the faces
# round the whorl, laid on it by where they are seen from over it (the hair's UVs at the end), have the locks running straight from it in
# every face. Laid round the whorl's columns the same locks had kinked at every face's diagonal across those faces (a face round the whorl
# is narrower nearer it, the picture laid square on it), a zigzag round it, and met in a plain spot. Its locks curl into it a little (as a
# whorl's do), its middle (1.5 to 14 degrees from the whorl) faded to a little darker than the locks' mean (finer than its pixels there,
# their normals tilted every way: flat it came out a light spot; the scalp shows a little at a whorl); its normals as the lower half's
# look at their meeting
HAIR_LOOK = dict(locks=36, wave=0.05, waves=6, seed=7, sheen=0.74)
HAIR_W = 256
WHORL_TO = math.radians(62.0)    # (faces of the shells wholly within this of the whorl taken from its picture)
WHORL_RIM = math.radians(66.0)   # (its picture's edge)
WHORL_AU, WHORL_AV = 0.469, 0.234  # (its picture's radius in UVs, round (0.5, 0.75): 120 px each way)


WHORL_SWIRL, WHORL_SWIRL_TO = math.radians(35.0), math.radians(48.0)


def whorl_turn(th):
    """how far the locks are turned round the whorl at `th` (radians, an array or a number) from it: they curl into it a little, as a
    whorl's do (most at its middle, less out to none at WHORL_SWIRL_TO; at most 17 degrees off straight out from it), in its picture and
    round it alike (the hair's UVs at the end), so the two meet wherever a face of one is next to a face of the other"""
    s = np.clip(1.0 - np.asarray(th, dtype=np.float64) / WHORL_SWIRL_TO, 0.0, 1.0)
    return WHORL_SWIRL * s * s


def whorl_picture(ss=4):
    """the whorl's picture (HAIR_W square, the bottom row first): its shade and height, each pixel the mean of ss by ss points in it (its
    locks narrow to the middle, their fine strands finer than its pixels: taken once at each pixel's middle, they came out in steps)"""
    n = HAIR_W * ss
    ys, xs = (np.mgrid[0:n, 0:n].astype(np.float64) + 0.5) / ss
    du, dv = (xs / HAIR_W - 0.5) / WHORL_AU, (0.5 + ys / (2 * HAIR_W) - 0.75) / WHORL_AV
    th = np.arcsin(np.minimum(np.hypot(du, dv), 1.0) * math.sin(WHORL_RIM))
    ph = np.arctan2(du, dv)
    up = WHORL.y * np.cos(th) + WHORL_X2.y * np.cos(ph) * np.sin(th)
    v = (np.arcsin(np.clip(up, -1, 1)) + math.pi / 2) / math.pi
    sh, hh = hair_picture(0, 0, uv=(((ph + whorl_turn(th)) / (2 * math.pi)) % 1.0, v), **HAIR_LOOK)
    t = np.clip((th - math.radians(1.5)) / math.radians(12.5), 0, 1)
    fade = t * t * (3 - 2 * t)
    sh = sh.mean() * 0.86 + (sh - sh.mean() * 0.86) * fade
    hh = hh.mean() + (hh - hh.mean()) * fade
    return [a.reshape(HAIR_W, ss, HAIR_W, ss).mean(axis=(1, 3)) for a in (sh, hh)]


_hp_shade, _hp_h = hair_picture(HAIR_W, HAIR_W, **HAIR_LOOK)
_wh_shade, _wh_h = whorl_picture()
# (the lower half's v halved, so its normals at half the strength they were: across the locks they look as they did; the whorl's from its
# own heights, scaled to meet them where the two meet (its pixels as wide on the head up it as across, but up it half as far in UVs)
_gy, _gx = np.gradient(_wh_h)
_nx, _ny = -_gx * 2.85, -_gy * 5.7
_nn = np.sqrt(_nx * _nx + _ny * _ny + 1.0)
_wh_n = np.stack([_nx / _nn * 0.5 + 0.5, _ny / _nn * 0.5 + 0.5, 1.0 / _nn * 0.5 + 0.5], -1).astype(np.float32)
write_png(os.path.join(TEX_DIR, "hair.png"), np.concatenate([
    np.concatenate([normals_of(_hp_h, 1.0), np.clip(_hp_shade / 1.15, 0, 1)[..., None]], -1),
    np.concatenate([_wh_n, np.clip(_wh_shade / 1.15, 0, 1)[..., None]], -1)], 0))


def cap_picture(w=512, h=256, seed=11):
    """the school cap's picture (u round it, the front at 0.5; v up it, the bottom row first; the parts where CAP_*_V say): its shade (to
    multiply the cap's colour by) and its height (for its normals). The crown: six panels, the seams between them (a groove, a row of top
    stitches each side of it) at 30 + 60 k degrees from the front, so the front's the middle of a panel; the band round its foot (a little
    darker, a stitched line along its top and its foot); a vent eyelet (a metal ring, the hole dark in it) on each side's front and back
    panels; the brim a stitched line near its edge; the tag a frame, a short line of writing for the class and a longer one for the name.
    Everything sized in metres on the cap as made, so a seam is as wide at the top as at the rim"""
    rng = np.random.default_rng(seed)
    U, V = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
    shade = np.ones((h, w), np.float32)
    height = np.zeros((h, w), np.float32)
    # (the cloth's own grain: a faint twill)
    shade *= 0.985 + 0.015 * np.sin(2 * np.pi * (U * w + V * h) / 3.0)
    # ---- the crown
    v0, v1 = CAP_CROWN_V
    crown = (V >= v0) & (V <= v1 + 0.004)
    f = np.clip((V - v0) / (v1 - v0), 0, 1)
    s_m = f * CAP_ARC[-1]
    r_m = np.interp(s_m, CAP_ARC, [r for _, r in CAP_PROF])
    circ = 2 * np.pi * r_m
    # (round it from the front, in metres, and the nearest seam's distance)
    du = ((U - 0.5 - 1.0 / 12) * 6 + 0.5) % 1.0 - 0.5
    seam_m = np.abs(du) / 6 * circ
    groove = np.exp(-(seam_m / 0.0035) ** 2)
    dash = (np.sin(2 * np.pi * s_m / 0.011) > -0.2).astype(np.float32)
    stitch = np.exp(-((seam_m - 0.009) / 0.0016) ** 2) * dash
    # (no seam over the top's last centimetre: the button's there)
    upto = np.clip((CAP_ARC[-1] - s_m) / 0.01, 0, 1)
    shade = np.where(crown, shade * (1 - 0.32 * groove * upto) * (1 - 0.2 * stitch * upto), shade)
    height = np.where(crown, height - 0.7 * groove * upto - 0.3 * stitch * upto, height)
    # (each panel a little fuller in its middle than at its seams)
    height = np.where(crown, height + 0.25 * np.cos(np.pi * du) ** 2, height)
    # the band round its foot
    band_m = CAP_ARC[1]
    in_band = crown & (s_m < band_m)
    round_m = U * circ
    bdash = (np.sin(2 * np.pi * round_m / 0.011) > -0.2).astype(np.float32)
    bst = (np.exp(-((s_m - 0.005) / 0.0015) ** 2) + np.exp(-((s_m - (band_m - 0.004)) / 0.0015) ** 2)) * bdash
    edge = np.exp(-((s_m - band_m) / 0.002) ** 2)
    shade = np.where(in_band, shade * 0.9 * (1 - 0.22 * bst), shade)
    shade = np.where(crown, shade * (1 - 0.25 * edge), shade)
    height = np.where(in_band, height + 0.3 - 0.3 * bst, height)
    height = np.where(crown, height - 0.4 * edge, height)
    # the eyelets: on the panels either side of each side's seam (at 60 and 120 degrees each way), 0.13 m up the crown
    for b in (60.0, 120.0, -60.0, -120.0):
        ue = 0.5 + b / 360.0
        dx = (((U - ue) + 0.5) % 1.0 - 0.5) * circ
        dy = s_m - 0.13
        d = np.sqrt(dx * dx + dy * dy)
        ring = np.exp(-((d - 0.0075) / 0.0022) ** 2)
        hole = (d < 0.0045).astype(np.float32)
        shade = np.where(crown, shade * (1 - 0.3 * ring) * (1 - 0.62 * hole), shade)
        height = np.where(crown, height + 0.6 * ring - 0.5 * hole, height)
    # ---- the brim: a stitched line 8 mm in from its edge
    b0, b1 = CAP_BRIM_V
    brim = (V >= b0) & (V <= b1 + 0.02)
    rr = CAP_BRIM[0][1] + (CAP_BRIM[1][1] - CAP_BRIM[0][1]) * np.clip((V - b0) / (b1 - b0), 0, 1)
    rdash = (np.sin(2 * np.pi * U * 2 * np.pi * rr / 0.011) > -0.2).astype(np.float32)
    bs = np.exp(-((rr - (CAP_BRIM[1][1] - 0.008)) / 0.0013) ** 2) * rdash
    shade = np.where(brim, shade * (1 - 0.25 * bs), shade)
    height = np.where(brim, height - 0.3 * bs, height)
    # ---- the name tag: white (its own colour), a frame in from its edge, its writing a grey hand
    (tu0, tv0), (tu1, tv1) = CAP_TAG_UV
    tag = (V >= tv0 - 0.01) & (V <= tv1 + 0.01) & (U >= tu0 - 0.01) & (U <= tu1 + 0.01)
    x = (U - tu0) / (tu1 - tu0)
    y = (V - tv0) / (tv1 - tv0)
    frame = ((np.abs(x - 0.5) < 0.455) & (np.abs(y - 0.5) < 0.42) & ~((np.abs(x - 0.5) < 0.43) & (np.abs(y - 0.5) < 0.37))).astype(np.float32)
    ink = np.zeros_like(U)
    for row, x0, x1, amp in ((0.7, 0.12, 0.46, 0.05), (0.33, 0.12, 0.86, 0.07)):
        k = 0
        xa = x0
        while xa < x1:
            xb = min(x1, xa + 0.07 + 0.06 * rng.random())
            ph = rng.random() * 6.28
            cy = row + amp * 0.4 * np.sin(2 * np.pi * (x - xa) / max(0.02, xb - xa) * (1 + rng.integers(0, 3)) + ph)
            on = (x >= xa) & (x <= xb)
            ink = np.maximum(ink, on * np.exp(-((y - cy) / 0.035) ** 2))
            xa = xb + 0.03 + 0.02 * rng.random()
            k += 1
    shade = np.where(tag, 1.0 - 0.45 * frame - 0.5 * ink, shade)
    height = np.where(tag, 0.0, height)
    return np.clip(shade, 0, 1).astype(np.float32), height.astype(np.float32)


# (item 1743: the school cap's picture, written as the hair's is)
_cp_shade, _cp_h = cap_picture()
write_png(os.path.join(TEX_DIR, "cap.png"), np.concatenate([normals_of(_cp_h, 1.6), _cp_shade[..., None]], -1))
_cB = Vector(P(*C))
# ---- (item 1760, the owner's 「且髮絲不順」) the locks' way round the head: round the head's upright, all of them met at the top of the crown,
# where the crown's shell is shut by a ladder of faces straight across it, each from one side of the head to the other, so the picture ran
# across those (a zigzag of strands over the whole top, the part seen most from the game's camera above). Now round a line from the head's
# middle up and back through the crown's whorl (WHORL_BACK behind upright), as hair grows: over the top the locks run forward from it to
# the fringe, down the sides and the back from it, nowhere across the top; up the picture (its sheen) still by the height on the head, in
# the picture's lower half. The shells' faces (whorl_ball, hair_cap: hair_shell) wholly within WHORL_TO of the whorl, and any other piece
# wholly within it (a bun), laid on the whorl's picture (the upper half) by where they are seen from over the whorl; faces with their own
# UVs (the twin tails', own_uv) left as made
_WH, _X2 = WHORL, WHORL_X2
_X1 = Vector((1.0, 0.0, 0.0))


def _round_whorl(d):
    return (math.atan2(d.x, d.dot(_X2)) / (2 * math.pi)) % 1.0


def _pieces(me):
    """each face's piece (the faces joined to it by edges), by face"""
    bm_ = bmesh.new(); bm_.from_mesh(me); bm_.faces.ensure_lookup_table()
    piece = [-1] * len(bm_.faces)
    n = 0
    for f0 in bm_.faces:
        if piece[f0.index] >= 0:
            continue
        piece[f0.index] = n
        todo = [f0]
        while todo:
            f = todo.pop()
            for e in f.edges:
                for g in e.link_faces:
                    if piece[g.index] < 0:
                        piece[g.index] = n
                        todo.append(g)
        n += 1
    bm_.free()
    return piece


for _o in [o for o in parts if o.name.startswith("Folk_hair_") and not any(k in o.name for k in ("Perm", "perm"))]:
    _me = _o.data
    _hairs = {i for i, m in enumerate(_me.materials) if m and m.name == "FolkHair"}
    _uvl = _me.uv_layers.active or (_me.uv_layers[0] if _me.uv_layers else _me.uv_layers.new(name="UVMap"))
    _uvd = _uvl.data
    _own = _me.attributes.get("own_uv")
    _ownv = [a.value for a in _own.data] if _own is not None else None
    _shell = _me.attributes.get("hair_shell")
    _shellv = [a.value for a in _shell.data] if _shell is not None else [0] * len(_me.polygons)
    _mw = _o.matrix_world
    _dirs = [Vector(((_mw @ v.co - _cB).x, (_mw @ v.co - _cB).z, -(_mw @ v.co - _cB).y)).normalized() for v in _me.vertices]
    _within = [d.dot(_WH) >= math.cos(WHORL_TO) for d in _dirs]
    # (a piece that isn't a shell taken from the whorl's picture only if all of it is near it: a lock half in and half out of it would change
    # its picture where it crosses)
    _piece = _pieces(_me)
    _out = set(_piece[f.index] for f in _me.polygons if not _shellv[f.index] and not all(_within[i] for i in f.vertices))
    for _f in _me.polygons:
        if _f.material_index not in _hairs or (_ownv is not None and _ownv[_f.index]):
            continue
        if all(_within[i] for i in _f.vertices) and (_shellv[_f.index] or _piece[_f.index] not in _out):
            for _li in _f.loop_indices:
                d = _dirs[_me.loops[_li].vertex_index]
                _uvd[_li].uv = (0.5 + WHORL_AU * d.dot(_X1) / math.sin(WHORL_RIM), 0.75 + WHORL_AV * d.dot(_X2) / math.sin(WHORL_RIM))
            continue
        _uvs, _near = [], []
        for _li in _f.loop_indices:
            _t = _dirs[_me.loops[_li].vertex_index]
            _uvs.append([(_round_whorl(_t) + float(whorl_turn(math.acos(max(-1.0, min(1.0, _t.dot(_WH)))))) / (2 * math.pi)) % 1.0,
                         0.5 * (math.asin(max(-1.0, min(1.0, _t.y))) + math.pi / 2) / math.pi])
            _near.append(_t.dot(_WH) > math.cos(0.06))
        # (a face across the back, where round the head comes back to 0: its points on one side of it (the picture repeats round)
        if max(q[0] for q in _uvs) - min(q[0] for q in _uvs) > 0.5:
            for q in _uvs:
                if q[0] < 0.5:
                    q[0] += 1.0
        # (a face of a lock that reaches into the whorl: its point at the whorl itself as round as the rest of it, and one round it one lock)
        _far = [q[0] for q, n in zip(_uvs, _near) if not n]
        if len(_far) < len(_uvs) and _far:
            for q, n in zip(_uvs, _near):
                if n:
                    q[0] = sum(_far) / len(_far)
        if max(q[0] for q in _uvs) - min(q[0] for q in _uvs) > 0.4:
            for q in _uvs:
                q[0] = 0.5 / 36
        for _li, q in zip(_f.loop_indices, _uvs):
            _uvd[_li].uv = q
    for _nm in [n for n in ("own_uv", "hair_shell") if n in _me.attributes]:
        _me.attributes.remove(_me.attributes[_nm])
    if _o.name not in HAIR_UNCUT:
        scallop(_o, _cB, drop=0.013, out=0.003)
print("FOLK_HAIR", [o.name for o in parts if o.name.startswith("Folk_hair_")])
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "folk.glb"), os.path.join(PROJECT, "blender", "folk.blend"), PREVIEW)
tris = 0
for o in parts:
    o.data.calc_loop_triangles()
    tris += len(o.data.loop_triangles)
print("FOLK_DONE", len(parts), "parts", tris, "triangles")
for o in sorted(parts, key=lambda o: -len(o.data.loop_triangles))[:12]:
    print("  ", o.name, len(o.data.loop_triangles))
