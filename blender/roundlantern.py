"""The round paper lantern under the fish lantern (item 1713, the owner's 「要再加一個圓形燈籠」, his shot the fish lantern over the doorway by
night and the empty space under it, before the head beam): a 丸提灯, its red washi round on its bamboo ribs between a black lacquered
cap at its top and one at its foot, hung by the ring on its top cap from an iron bracket screwed into the head beam's face. Built in the way
in's frame (x along the front, y up, z out to the street) as the fish lantern is, its origin the hook's foot (where its cord's tied
to the bracket): all of it below it, but for the bracket, back from it to the beam.

- "RoundLanternBody": the paper, turned (16 sides), fullest a little under its middle as a hung one sags, open at its ends under the caps.
  Its picture the game's (guestbar/roundLantern.tsx: the red paper, its ribs, 居酒屋 on its front and its back): u round it, 0.75 the middle
  of its front (to the street), 0.25 its back's; v from its foot (0) to its top (1).
- "RoundLanternCaps": the top cap and the foot cap, black lacquer, short drums closed across (ladders, not fans), a little wider than the
  paper's ends (the paper goes up inside them).
- "RoundLanternIron": the ring on the top cap (swinging with the lantern); "RoundLanternBracket": a hook down into the ring from an arm
  reaching out from a plate on the beam (still).

Clean quads, few of them. Run:
    blender -b --factory-startup --python blender/roundlantern.py -- <project path> [preview.png]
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

bpy.ops.wm.read_factory_settings(use_empty=True)

# (sizes in the way in's frame, before the game's scale (FISH_K, the fish lantern's): the paper 0.29 across at its fullest and 0.31 high
# between the caps; each cap 0.032 high; the ring on top; the bracket's arm back to the beam's face)
R = 0.145
H = 0.31
CAP_H = 0.032
CAP_R = 0.074
RING_R, RING_W = 0.016, 0.004
# (the bracket's arm, from the beam's face out to the hook (the lantern's middle 22 cm out from the beam, in the game: under the fish, its back 2 cm
# clear of the door's lattice behind it); the cord from the hook down to the ring, so the lantern hangs below the fish's belly, not before it)
ARM = float(os.environ.get("RL_ARM", "0.297"))
CORD = float(os.environ.get("RL_CORD", "0.17"))
PLATE = (0.05, 0.06, 0.008)
SEGS = 20
CAP_SEGS = 16


def P(x, y, z):
    """the game's frame (y up, z toward whoever looks at it) into Blender's (z up)"""
    return Vector((x, -z, y))


def mesh_obj(name, bm, mat, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for f in o.data.polygons:
        f.use_smooth = smooth
    o.data.materials.append(mat)
    return o


def lathe(bm, uvl, prof, segs, close_lo=False, close_hi=False):
    """turned round the vertical: `prof` the (radius, height, v) rings from its foot up; u round it, 0.75 the middle of its front (+z);
    an end closed across in a ladder of quads (not a fan into its middle)"""
    rings = []
    for r, y, _ in prof:
        rings.append([bm.verts.new(P(r * math.cos(2 * math.pi * k / segs), y, r * math.sin(2 * math.pi * k / segs))) for k in range(segs)])
    for j in range(len(prof) - 1):
        for k in range(segs):
            k2 = (k + 1) % segs
            f = bm.faces.new((rings[j][k], rings[j][k2], rings[j + 1][k2], rings[j + 1][k]))
            u0, u1 = 1 - k / segs, 1 - (k + 1) / segs
            for lp, uv in zip(f.loops, ((u0, prof[j][2]), (u1, prof[j][2]), (u1, prof[j + 1][2]), (u0, prof[j + 1][2]))):
                lp[uvl].uv = uv
    for close, ring in ((close_lo, rings[0]), (close_hi, rings[-1])):
        if close:
            for f in ladder_fill(bm, ring):
                for lp in f.loops:
                    lp[uvl].uv = (0.5, 0.5)
    return rings


M = {
    "paper": pbr("RoundLanternPaper", (0.75, 0.12, 0.08), rough=0.8),
    "cap": pbr("RoundLanternCap", (0.035, 0.03, 0.03), rough=0.35),
    "iron": pbr("RoundLanternIron", (0.12, 0.11, 0.1), rough=0.5, metal=0.8),
}

TOP = -(CORD + RING_R * 2 - RING_W)  # the top cap's top: the ring's foot sunk into it
PAPER_TOP, PAPER_FOOT = TOP - CAP_H + 0.006, TOP - CAP_H - H - 0.006
FOOT_TOP = PAPER_FOOT + 0.006
MID = (PAPER_TOP + PAPER_FOOT) / 2
# (the paper: its ends go up inside the caps; fullest a little under its middle, as a hung lantern's sags)
OPEN = CAP_R - 0.006


def paper_r(t):
    """its radius at t (0 its foot .. 1 its top): an ellipse, a little fuller low, from its open ends"""
    s = (t - 0.47) / 0.53 if t >= 0.47 else (t - 0.47) / 0.47
    return max(OPEN, R * math.sqrt(max(0.0, 1 - s * s)) ** 0.92)


bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
ts = [0.0, 0.07, 0.2, 0.36, 0.5, 0.64, 0.8, 0.93, 1.0]
lathe(bm, uvl, [(OPEN if t in (0.0, 1.0) else paper_r(t), PAPER_FOOT + (PAPER_TOP - PAPER_FOOT) * t, t) for t in ts], SEGS)
body = mesh_obj("RoundLanternBody", bm, M["paper"])

bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
# (each a drum: its side and a rounded lip on its outer end, closed across that end only (the other's inside the paper, never seen))
lathe(bm, uvl, [(CAP_R, TOP - CAP_H, 0), (CAP_R, TOP - 0.005, 0.8), (CAP_R - 0.006, TOP, 1)], CAP_SEGS, False, True)
lathe(bm, uvl, [(CAP_R - 0.006, FOOT_TOP - CAP_H, 0), (CAP_R, FOOT_TOP - CAP_H + 0.005, 0.2), (CAP_R, FOOT_TOP, 1)], CAP_SEGS, True, False)
caps = mesh_obj("RoundLanternCaps", bm, M["cap"])


def ring(bm, at, Rr, r, segs=8, sides=4, turn=0.0):
    """an upright ring round `at`, facing z (turned `turn` round the vertical), its wire `r` thick"""
    vs = []
    for i in range(segs):
        a = 2 * math.pi * i / segs + math.pi / 2
        row = []
        for j in range(sides):
            b = 2 * math.pi * j / sides + math.pi / 4
            rr = Rr + r * math.cos(b)
            x, y, z = rr * math.cos(a), rr * math.sin(a), r * math.sin(b)
            xx, zz = x * math.cos(turn) + z * math.sin(turn), -x * math.sin(turn) + z * math.cos(turn)
            row.append(bm.verts.new(P(at[0] + xx, at[1] + y, at[2] + zz)))
        vs.append(row)
    for i in range(segs):
        for j in range(sides):
            bm.faces.new((vs[i][j], vs[(i + 1) % segs][j], vs[(i + 1) % segs][(j + 1) % sides], vs[i][(j + 1) % sides]))


def bar(bm, pts, r, sides=4, side=None):
    """a square wire along the points (its corners turned to the diagonals), each joint mitred; a wire bent in one plane gives that
    plane's normal as `side`, so every ring keeps the same frame and its faces stay flat round the bend (not twisted where the up flips)"""
    rings = []
    for i, p in enumerate(pts):
        d = (Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)])).normalized()
        if side is not None:
            a = Vector(side).normalized()
        else:
            up = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))
            a = d.cross(up).normalized()
        b = d.cross(a).normalized()
        rings.append([bm.verts.new(P(*(Vector(p) + r * (math.cos(2 * math.pi * j / sides + math.pi / 4) * a + math.sin(2 * math.pi * j / sides + math.pi / 4) * b))))
                      for j in range(sides)])
    for i in range(len(rings) - 1):
        for j in range(sides):
            bm.faces.new((rings[i][j], rings[i][(j + 1) % sides], rings[i + 1][(j + 1) % sides], rings[i + 1][j]))
    for rg in (rings[0], rings[-1]):
        bm.faces.new(rg)


bm = bmesh.new()
# (the ring on the top cap, facing the street: the hook through it from behind; it swings with the lantern)
ring(bm, (0, -CORD - RING_R, 0), RING_R, RING_W)
# (the cord, from the hook down to the ring: dark hemp, thin)
bar(bm, [(0, -0.001, 0), (0, -CORD / 2, 0), (0, -CORD + 0.001, 0)], 0.0022)
ring_o = mesh_obj("RoundLanternIron", bm, M["iron"], smooth=False)
bm = bmesh.new()
# (the hook: up from the ring's top, over and back along the arm to the plate)
W = 0.0045
hook = [(0, -0.002, 0.0), (0, 0.022, 0.0), (0, 0.034, -0.012), (0, 0.034, -ARM + PLATE[2])]
bar(bm, hook, W, side=(1, 0, 0))
# (the plate on the beam's face)
px, py, pz = PLATE
x0, x1, y0, y1, z0, z1 = -px / 2, px / 2, 0.034 - py / 2, 0.034 + py / 2, -ARM, -ARM + pz
vs = [bm.verts.new(P(x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
    bm.faces.new([vs[i] for i in q])
bracket = mesh_obj("RoundLanternBracket", bm, M["iron"], smooth=False)

root = bpy.data.objects.new("RoundLantern", None)
bpy.context.collection.objects.link(root)
parts = [body, caps, ring_o, bracket]
for o in parts:
    o.parent = root

tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("RoundLantern tris", tris, "in all", sum(tris.values()))
print("RoundLantern paper middle y", round(MID, 4))
for o in parts:
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    lo = [min(v[i] for v in bb) for i in range(3)]
    hi = [max(v[i] for v in bb) for i in range(3)]
    # (back in the game's frame: x, y = Blender's z, z = -Blender's y)
    print("RoundLantern box", o.name, [round(lo[0], 4), round(lo[2], 4), round(-hi[1], 4)], [round(hi[0], 4), round(hi[2], 4), round(-lo[1], 4)])

if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.35, -0.1, 0.9)
    d = P(0, -0.22, 0) - cam.location
    world = bpy.data.worlds.new("W")
    world.color = (0.5, 0.5, 0.52)
    bpy.context.scene.world = world
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (0.6, 0.2, 0.4)
OUT = os.environ.get("RL_OUT", os.path.join(PROJECT, "public", "models", "roundLantern.glb"))
export_dish(root, parts, OUT, os.path.join(PROJECT, "blender", "roundlantern.blend"), PREVIEW)
