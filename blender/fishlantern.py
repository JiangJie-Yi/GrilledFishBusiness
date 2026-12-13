"""The fish lantern (the owner's, after their photograph of one), one, over the doorway's middle (item 1590 moved it there from beside the
north wall; item 1621 took away the two either side of the door, the owner's 「這拿掉，你誤會了」), hung level (item 1622, the owner's
「中間的魚燈籠打橫放」「它需要有飄動感」): a paper fish swimming in the street's air, its flank to the street and its head to the left as one
looks at the shop (as a whole grilled fish is laid on its plate, 頭左), hung from its back where it balances (its paper's middle) by a
chain of two links from an eye screwed up into the eave's middle rafter. Built in the way in's frame (x along the front, + toward the north
wall; y up; z out to the street), its origin the eye's top, the rafter's underside: everything hangs below it. The game sways it: its turn
on its chain, its body's wave and its fins' flutter (guestbar/lanterns.tsx, game/world/fishSway.ts).

- "FishLanternChain": the eye (screwed up into the rafter), a link through it, square to it, and through that one along the fish's spine,
  its foot through the paper into its back; some 3 px on the screen, so as few faces as hold its shape (92 tris: scripts/mesh-audit.mjs's
  100 for a small mesh), its links' wire as thick all round (no slivers: scripts/topo-audit.mjs).
- "FishLanternBody": the fish, turned along its length (16 sides), blunt-headed and full in the shoulder, narrowing to the root of its tail,
  flattened flank to flank as a fish is. Its paper ("FishLanternPaper", painted and lit by the game): u round it, 0.75 the middle of its
  flank to the street, 0.25 the other's, 0 along its back, 0.5 along its belly; v from its head (0) to the root of its tail (1).
- "FishLanternFins": its fins, of the same lit paper but ribbed ("FishLanternFinPaper", the game's: u from the fin's root (0) to its edge
  (1), v across it): a long fin along its back behind the chain, high at its front and low behind, a pair of breast fins low on its flanks
  behind its head, a pair of belly fins, one under it before its tail, and its tail fanned out upright at the end, all swept back as a
  swimming fish's are.

Clean quads, few of them; the pictures are the game's. Run:
    blender -b --factory-startup --python blender/fishlantern.py -- <project path> [preview.png [three-quarter preview.png]]
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)


def P(x, y, z):
    """the game's frame (y up, z toward whoever looks at it) into Blender's (z up)"""
    return Vector((x, -z, y))


def mesh_obj(name, bm, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for f in o.data.polygons:
        f.use_smooth = smooth
    return o


def lathe(name, prof, segs, mat, flat=1.0, u0=0.0):
    """turned round the vertical: `prof` the (radius, height, v) points from one end to the other; `flat` squeezes it front to back; u round
    it the way that reads left to right from the front (+z): 0 at its right side (+x), 0.25 at its back, 0.5 its left, 0.75 the middle of
    its front; where an end's radius is 0, the ring beside it closed across in a ladder instead (not a fan into one point)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = []
    for r, y, _ in prof:
        ring = []
        for k in range(segs + 1):
            a = 2 * math.pi * k / segs
            ring.append(bm.verts.new(P(r * math.cos(a), y, flat * r * math.sin(a))) if (r > 1e-6 and k < segs) else (ring[0] if k == segs else None))
        rings.append(ring if r > 1e-6 else None)
    for j in range(len(prof) - 1):
        if rings[j] is None or rings[j + 1] is None:
            jj = j + 1 if rings[j] is None else j
            for f in ladder_fill(bm, rings[jj][:segs]):
                for lp in f.loops:
                    k = rings[jj].index(lp.vert)
                    lp[uvl].uv = (u0 + 1 - k / segs, prof[jj][2])
            continue
        for k in range(segs):
            a, b, c, d = rings[j][k], rings[j][k + 1], rings[j + 1][k + 1], rings[j + 1][k]
            vs = [a, b, c, d]
            uv = [(1 - k / segs, prof[j][2]), (1 - (k + 1) / segs, prof[j][2]), (1 - (k + 1) / segs, prof[j + 1][2]), (1 - k / segs, prof[j + 1][2])]
            keep = []
            for v, t in zip(vs, uv):
                if not keep or keep[-1][0] is not v:
                    keep.append((v, t))
            if keep[0][0] is keep[-1][0]:
                keep.pop()
            if len(keep) < 3:
                continue
            try:
                f = bm.faces.new([v for v, _ in keep])
            except ValueError:
                continue
            for lp, (_, t) in zip(f.loops, keep):
                lp[uvl].uv = (u0 + t[0], t[1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj(name, bm)
    o.data.materials.append(mat)
    return o


def torus(name, at, R, r, mat, turn=0.0, stretch=1.0, segs=12, sides=6, phase=0.0):
    """a ring (a chain's link if stretched: its wire as thick all round, only its middle line drawn out): its middle at `at`, upright,
    facing z, turned `turn` round the vertical; `phase` turns its corners round it (pi/2: a corner at its top and its foot, where what it
    hangs from or holds bears on it)"""
    bm = bmesh.new()
    vs = []
    for i in range(segs):
        a = 2 * math.pi * i / segs + phase
        row = []
        for j in range(sides):
            b = 2 * math.pi * j / sides
            rr = R + r * math.cos(b)
            x, y, z = rr * math.cos(a), (stretch * R + r * math.cos(b)) * math.sin(a), r * math.sin(b)
            # (upright in x-y, then turned round y)
            xx, zz = x * math.cos(turn) + z * math.sin(turn), -x * math.sin(turn) + z * math.cos(turn)
            row.append(bm.verts.new(P(at[0] + xx, at[1] + y, at[2] + zz)))
        vs.append(row)
    for i in range(segs):
        for j in range(sides):
            bm.faces.new((vs[i][j], vs[(i + 1) % segs][j], vs[(i + 1) % segs][(j + 1) % sides], vs[i][(j + 1) % sides]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj(name, bm)
    o.data.materials.append(mat)
    return o


M = {
    "body": pbr("FishLanternPaper", (0.25, 0.32, 0.58), rough=0.8),
    "fin": pbr("FishLanternFinPaper", (0.3, 0.38, 0.62), rough=0.8),
    "iron": pbr("FishLanternIron", (0.12, 0.11, 0.1), rough=0.5, metal=0.8),
}

# =====================================================================
# The fish, made head up first (its length down y from its head's tip at 0, its back +x, its flank to the street +z), then laid level
# =====================================================================
L = 0.56
# (its radius down its length, t 0 its head's tip to 1 the root of its tail: blunt, full in the shoulder, narrowing late)
RT = [(0.0, 0.0), (0.02, 0.026), (0.06, 0.047), (0.12, 0.063), (0.2, 0.076), (0.3, 0.085), (0.4, 0.086), (0.5, 0.081),
      (0.6, 0.072), (0.7, 0.059), (0.8, 0.044), (0.9, 0.031), (0.96, 0.026), (1.0, 0.024), (1.0001, 0.0)]
# (flank to flank (z) a little narrower than back to belly (x))
FLAT = 0.82


def r_at(t):
    for (t0, r0), (t1, r1) in zip(RT, RT[1:]):
        if t0 <= t <= t1:
            return r0 + (r1 - r0) * (t - t0) / max(1e-6, t1 - t0)
    return 0.0


def y_at(t):
    return -L * t


prof = [(r, y_at(t), t) for t, r in RT]
body = lathe("FishLanternBody", prof, 16, M["body"], flat=FLAT)


def fin(name, t0, t1, reach, droop, spread, a, cup=0.0, lean=0.0, taper=0.0, nu=4, nv=5):
    """a fin on the fish, its root along it from t0 to t1 at `a` round it (0 its back, pi its belly, pi/2 its flank to the street), set
    into it a little (the paper's 0.92 of its radius), reaching `reach` out from it along the paper's normal there (`taper` less of it at
    its tail end: a back fin high at its front and low behind), swept back toward the tail by `droop` (radians from straight out), its
    edge `spread` times its root's length; cupped by `cup` across its face and leaning `lean` toward its edge (none for the fins along its
    middle, back and belly: upright in it). u from its root (0) to its edge (1), v across it (0 at the root's head end)"""
    ca, sa = math.cos(a), math.sin(a)
    nx, nz = FLAT * ca, sa
    k = math.hypot(nx, nz)
    nx, nz = nx / k, nz / k
    # (across its face: mirrored for the fins on the far flank, so a pair's alike)
    mx, mz = (-nz, nx) if sa >= 0 else (nz, -nx)
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    vs = []
    for i in range(nu + 1):
        s = i / nu                      # (root to edge)
        row = []
        for j in range(nv + 1):
            v = j / nv                  # (across)
            t = t0 + (t1 - t0) * v
            rr = r_at(t) * 0.92
            rx, rz, ry = rr * ca, rr * FLAT * sa, y_at(t)
            # (spread wider toward its edge, about its middle)
            mid = 0.5 + (v - 0.5) * (1 + (spread - 1) * s)
            tm = t0 + (t1 - t0) * mid
            rv = reach * (1 - taper * v)
            out = rv * s * s * math.cos(droop)
            yy = ry + s * (y_at(tm) - ry - rv * s * math.sin(droop) * (0.6 + 0.4 * v))
            c = cup * math.sin(math.pi * v) * s + lean * s * s
            row.append(bm.verts.new(P(rx + nx * out + mx * c, yy, rz + nz * out + mz * c)))
        vs.append(row)
    for i in range(nu):
        for j in range(nv):
            f = bm.faces.new((vs[i][j], vs[i][j + 1], vs[i + 1][j + 1], vs[i + 1][j]))
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))):
                lp[uvl].uv = (ii / nu, jj / nv)
    o = mesh_obj(name, bm)
    o.data.materials.append(M["fin"])
    return o


fins = []
# (its breast fins low on its flanks behind its head, out and down; its belly fins nearer its belly; one along its belly before its tail)
for sd, tag in ((1, "S"), (-1, "N")):
    fins.append(fin(f"FishLanternPectoral{tag}", 0.17, 0.27, 0.085, math.radians(42), 1.5, math.pi - sd * math.radians(50), cup=0.008, lean=0.004, nu=4, nv=4))
    fins.append(fin(f"FishLanternPelvic{tag}", 0.44, 0.52, 0.06, math.radians(48), 1.5, math.pi - sd * math.radians(22), cup=0.006, lean=0.003, nu=3, nv=4))
fins.append(fin("FishLanternAnal", 0.68, 0.8, 0.056, math.radians(48), 1.3, math.pi, taper=0.4, nu=3, nv=4))

# (the tail, fanned out upright at the end: from the root of the tail spreading back and up and down, its edge a shallow curve out, as a
# fan's; flat in the fish's middle, as its back's and belly's fins are)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
nu, nv = 5, 6
TAIL = 0.17
root_y = y_at(0.965)
vs = []
for i in range(nu + 1):
    s = i / nu
    row = []
    for j in range(nv + 1):
        v = j / nv
        w = 0.024 + (0.115 - 0.024) * (s ** 0.8)
        x = (v - 0.5) * 2 * w
        # (the edge bowed out at its middle)
        bow = 0.025 * math.cos(math.pi * (v - 0.5)) * s
        row.append(bm.verts.new(P(x, root_y - TAIL * s - bow, 0.0)))
    vs.append(row)
for i in range(nu):
    for j in range(nv):
        f = bm.faces.new((vs[i][j], vs[i][j + 1], vs[i + 1][j + 1], vs[i + 1][j]))
        for lp, (ii, jj) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))):
            lp[uvl].uv = (ii / nu, jj / nv)
tail = mesh_obj("FishLanternTail", bm)
tail.data.materials.append(M["fin"])
fins.append(tail)


def middle_y(objs):
    """where along its length (head up: y) the paper balances: the middle of all its paper by area, as hung from one point"""
    area = 0.0
    y = 0.0
    for o in objs:
        for p in o.data.polygons:
            area += p.area
            y += p.area * p.center.z
    return y / area


# (where it balances, its back's fin left out (set just behind the chain, so found first), then with it)
T_P = -middle_y([body] + fins) / L
fins.append(fin("FishLanternDorsal", T_P + 0.07, T_P + 0.32, 0.062, math.radians(36), 1.12, 0.0, taper=0.55, nu=4, nv=6))
Y_P = middle_y([body] + fins)
print("FishLantern balances at t", round(T_P, 4), "then", round(-Y_P / L, 4))

# (laid level: its head to -x, its back up, its flank to the street still +z; where it balances under the eye (x 0), its length's line
# BODY_Y under the eye's top: its back some 8 cm under the middle rafter, its tail's top 4.9 cm under the next rafter toward its tail, as
# the game hangs it (FISH_K 0.733), room for its sway (game/world/fishSway: its rocking and its paper's ripple lift its tail's top 3.4 cm at
# the most, in the hardest rain). In Blender's frame: (x, y, z) -> (-(z - Y_P), y, x + BODY_Y))
BODY_Y = -0.1937
LEVEL = Matrix(((0, 0, -1, Y_P), (0, 1, 0, 0), (1, 0, 0, BODY_Y), (0, 0, 0, 1)))
for o in [body] + fins:
    o.data.transform(LEVEL)
    o.data.update()

# =====================================================================
# The eye it hangs by and its chain's two links
# =====================================================================
# (an eye screwed up into the rafter, facing the street, a corner at its top on its shank (the shank's top 1.2 cm up in the wood from the
# origin, the rafter's underside; its ends inside the wood and the ring: left open); a chain of two links from it, the first through it
# square to it, the second through that along the fish's spine, its foot through the paper into the fish's back where it balances (the
# frame's wire loop the chain hooks on: its lower half inside); the eye's shank as long as takes the fish to BODY_Y)
RING_R, RING_W = 0.013, 0.003
LR, LW, LS = 0.0075, 0.0022, 3.2


def inside(R, r, stretch=1.0):
    """how far a three-sided ring's inside is from its middle at its top and foot (its wire's inner face, r/2 in from its middle line)"""
    return stretch * R - r / 2


back = BODY_Y + r_at(T_P)
low_y = back + 0.002
top = low_y + 3 * inside(LR, LW, LS)
ring_y = top + inside(RING_R, RING_W)
shank = bmesh.new()
sh_lo, sh_hi = ring_y + RING_R, 0.012
bmesh.ops.create_cone(shank, cap_ends=False, segments=4, radius1=0.0026, radius2=0.0026, depth=sh_hi - sh_lo)
for v in shank.verts:
    v.co.z += (sh_hi + sh_lo) / 2
mesh_shank = mesh_obj("FishLanternShank", shank, smooth=False)
mesh_shank.data.materials.append(M["iron"])
iron = [mesh_shank,
        torus("FishLanternRing", (0, ring_y, 0), RING_R, RING_W, M["iron"], turn=0.0, segs=6, sides=3, phase=math.pi / 2),
        torus("FishLanternLink", (0, low_y + 2 * inside(LR, LW, LS), 0), LR, LW, M["iron"], turn=math.pi / 2, stretch=LS, segs=4, sides=3, phase=math.pi / 2),
        torus("FishLanternBackLink", (0, low_y, 0), LR, LW, M["iron"], turn=0.0, stretch=LS, segs=4, sides=3, phase=math.pi / 2)]
print("FishLantern eye's shank showing", round(-(ring_y + RING_R + RING_W), 4), "back", round(back, 4))


def joined(name, objs):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    return o


def part_box(o):
    g = [(v.co.x, v.co.z, -v.co.y) for v in o.data.vertices]
    lo, hi = [min(q[i] for q in g) for i in range(3)], [max(q[i] for q in g) for i in range(3)]
    return [round(c, 4) for c in lo], [round(c, 4) for c in hi], "door y", round(1.861 + 0.733125 * lo[1], 3), round(1.861 + 0.733125 * hi[1], 3)


for o in [body] + fins + iron:
    print("FishLantern part", o.name, part_box(o))
# (the fins one mesh: one draw; the eye, the link and the loop one iron mesh)
parts = [body, joined("FishLanternFins", fins), joined("FishLanternChain", iron)]

root = bpy.data.objects.new("FishLantern", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root


def box(o):
    """its box in the game's frame (its own units), and as hung in the way in's frame (game: FISH_MID, FISH_K)"""
    g = [(v.co.x, v.co.z, -v.co.y) for v in o.data.vertices]
    lo, hi = [min(q[i] for q in g) for i in range(3)], [max(q[i] for q in g) for i in range(3)]
    at = lambda v: [round(m + 0.733125 * c, 3) for m, c in zip((-0.12, 1.861, 0.64), v)]
    return [round(c, 4) for c in lo], [round(c, 4) for c in hi], "door", at(lo), at(hi)


tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts}
print("FishLantern tris", tris, "in all", sum(tris.values()))
for o in parts:
    print("FishLantern box", o.name, box(o))

if PREVIEW:
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.25, -0.05, 1.1)
    d = P(0.02, -0.17, 0) - cam.location
    world = bpy.data.worlds.new("W")
    world.color = (0.5, 0.5, 0.52)
    bpy.context.scene.world = world
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (0.6, 0.2, 0.4)
    if len(argv) > 2:
        cam.location = P(0.55, -0.45, 0.75)
        d = P(0.02, -0.17, 0) - cam.location
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.render.filepath = argv[2]
        bpy.ops.render.render(write_still=True)
        cam.location = P(0.25, -0.05, 1.1)
        d = P(0.02, -0.17, 0) - cam.location
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
export_dish(root, parts, os.path.join(PROJECT, "public", "models", "fishLantern.glb"), os.path.join(PROJECT, "blender", "fishlantern.blend"), PREVIEW)
