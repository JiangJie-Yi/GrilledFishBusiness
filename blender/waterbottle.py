"""The 20-litre bottle on the water dispenser (桶裝水, item 1777, the owner's: 「我在…public/models底下放了一個20l_blue_water_dispenser_bottle.glb，
幫我剪面重新拓鋪後，放入飲水機上面做結合，記得他有容升數，是會用完。」; made again for item 1807, the owner's 「桶裝水的型過於平整」).

The owner's model ("20L Blue Water Dispenser Bottle" by adityarr, Sketchfab, CC BY 4.0: credited in src/data/credits.ts) is a turned bottle
of 138,112 triangles, its glass a transmission one (fixed rule 5: not in this game). Item 1777's low one was a plain tube, its ribs only in
a normal picture: flat, its outline a straight line. Here its profile is the original's own, measured every 4 mm about its own axis (the
widest of 24 sectors, their median): its foot dished in and rounded, its small rib by the foot, its deep one, the long waist, the deep one
under the shoulder, the groove a hand goes round (the original has no moulded handle: this is where it's gripped), the shoulder's own rib, its
step and dome, its neck and cap. The ribs' heights are the original's; how far they stand out a little more than its (6 to 12 % of the
waist's radius, its own 4 to 10), to be read at the size it's seen in the room. SCALE as before (its height, 44 cm, the same). Drawn, it
holds 15 litres to its full line and 19 brimful; the game counts it as the 20 its label says (game/service/waterJug).

Drawn turned to face the eye (decor/waterJugLook's faceEye: it's round, so nothing gives it away), which the painting here counts on: its
picture's u 0.75 is always the middle of what's seen, 0.5 and 1 its two edges. So what clear plastic does by where it's seen from is painted:
its edges deep blue and hard to see through, its middle clear, a broad upright light down one side with a thin one by it, a faint one down
the other, each broken over the grooves; and its ribs, lit on their upper side and dark under them as it stands on the dispenser (upside down).

And the water in it: a turned piece in from the shell's wall by GAP all the way, up to its FULL line (a little air over it when full, so
its surface shows), with a thin bright band round its edge (`band`: drawn above the surface, wherever the game has it) and the surface
paler; and its ink: a line down both sides of its outline, in and out with its ribs, in the plane it's always seen square to.

Nodes (three's frame: y up, the bottle standing, its foot's middle at the origin, its face to the eye its -z):
- "JugShell": the bottle (its material "JugShellBlue": the picture, with how clear it is in its alpha)
- "JugWater": the water in it, full (its material "JugWaterBlue": the same picture)
- "JugInk": the line down its two sides (its material "JugInk")

Saved as blender/waterbottle.blend (its picture packed in it); blender/waterdispenser.py takes them from it onto the dispenser's seat,
upside down (so waterDispenser.glb has them: this makes no .glb of its own).

Run: blender -b --factory-startup --python blender/waterbottle.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ladder_fill  # noqa: E402

# (the original's units to ours: 44 cm tall)
SCALE = 0.71
# (as many-sided: two of its corners always at the edges of what's seen (a quarter turn is 5 of them), so its outline is its profile's own)
SEGS = 20
GAP = 0.004
# (its profile (radius, height, the original's units), from its foot up)
SRC_PROFILE = [
    (0.0980, 0.0095), (0.1280, 0.0000), (0.1600, 0.0060), (0.1790, 0.0260),          # its foot: the dish, the ring it stands on, the round
    (0.1815, 0.0500), (0.1915, 0.0640), (0.1825, 0.0780),                            # the small rib
    (0.1825, 0.1200), (0.1985, 0.1340), (0.1985, 0.1480), (0.1830, 0.1640),          # the deep one by the foot
    (0.1795, 0.2450),                                                                # the waist
    (0.1810, 0.3310), (0.2005, 0.3490), (0.2005, 0.3700), (0.1800, 0.3880),          # the one under the shoulder
    (0.1730, 0.3950), (0.1730, 0.4140),                                              # the groove it's gripped by
    (0.1995, 0.4320), (0.2020, 0.4520), (0.1860, 0.4770),                            # the shoulder's own
    (0.1620, 0.4900), (0.1290, 0.5095), (0.0500, 0.5330),                            # its step, its dome
    (0.0360, 0.5430), (0.0360, 0.5530),                                              # the neck
    (0.0440, 0.5600), (0.0440, 0.6198),                                              # the cap
]
RIBS = [(0.0500, 0.0780, 0.7), (0.1200, 0.1640, 1.0), (0.3310, 0.3880, 1.0), (0.4140, 0.4770, 1.0)]
GRIP = (0.3880, 0.4140)
PROFILE = [(r * SCALE, h * SCALE) for (r, h) in SRC_PROFILE]
TOP = PROFILE[-1][1]
CAP_FROM = 0.5555 * SCALE
# (full, the water's surface stands here: in the plain band between the small rib and the first deep one, the air over it in sight)
FULL_H = 0.0900
# (the bright band round the water's edge: how high)
BAND = 0.0032
# (the rings where the profile turns hard: a hard edge each; the ribs' own rounds smooth)
SHARP_H = (0.4900, 0.5530, 0.5600)
INK_W = 0.0017
SIZE = 512
# (where each piece is in the picture. The tube the paper cups are in (blender/cuptube.py) has its plastic from a plain patch of it: u 0.04
# to 0.16, v 0.84 to 0.94, kept here as it was)
SIDE_V = (0.006, 0.600)
WET_V = (0.620, 0.700)
BAND_V = (0.7085, 0.7165)
FOOT_SQ = (0.220, 0.735, 0.255)
TOP_SQ = (0.485, 0.735, 0.255)
CAP_SQ = (0.755, 0.850, 0.100)
PLAIN = (0.010, 0.800, 0.200, 0.990)


def P(x, y, z):
    """three's frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def inset(pts, gap):
    """a profile moved in along its own normals by `gap` all the way (the two sides' met at each point)"""
    out = []
    for k, (r, h) in enumerate(pts):
        ns = []
        for a, b in ((k - 1, k), (k, k + 1)):
            if a < 0 or b >= len(pts):
                continue
            dr, dh = pts[b][0] - pts[a][0], pts[b][1] - pts[a][1]
            ln = math.hypot(dr, dh) or 1.0
            ns.append((-dh / ln, dr / ln))
        nx, ny = sum(n[0] for n in ns) / len(ns), sum(n[1] for n in ns) / len(ns)
        ln = math.hypot(nx, ny) or 1.0
        cosh = max(0.45, abs(ns[0][0] * nx / ln + ns[0][1] * ny / ln))
        out.append((max(r + nx / ln * gap / cosh, 0.004), h + ny / ln * gap / cosh))
    return out


def cut(pts, h):
    """a profile from height `h` up"""
    for k in range(len(pts) - 1):
        (r0, h0), (r1, h1) = pts[k], pts[k + 1]
        if h0 <= h < h1 and k > 2:
            return [(r0 + (r1 - r0) * (h - h0) / (h1 - h0), h)] + list(pts[k + 1:])
    raise ValueError(h)


def turned(name, prof, mat, strip, foot_sq, top_sq, sharp=(), v_of=None):
    """a turned piece about three's y: `prof` (radius, height) from its foot up, its ends shut with ladders (no fan into a point); u round
    it, v up it in `strip` (`v_of`: given), its ends flat in their squares"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = [[bm.verts.new(P(r * math.cos(2 * math.pi * i / SEGS), h, r * math.sin(2 * math.pi * i / SEGS))) for i in range(SEGS)]
             for (r, h) in prof]
    for k in sharp:
        for i in range(SEGS):
            bm.edges.new((rings[k][i], rings[k][(i + 1) % SEGS])).smooth = False
    run = [0.0]
    for k in range(1, len(prof)):
        run.append(run[-1] + math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]))
    vs = v_of or [strip[0] + (strip[1] - strip[0]) * x / run[-1] for x in run]
    for k in range(len(rings) - 1):
        for i in range(SEGS):
            i2 = (i + 1) % SEGS
            f = bm.faces.new((rings[k][i], rings[k][i2], rings[k + 1][i2], rings[k + 1][i]))
            f.smooth = True
            for lp, (u, v) in zip(f.loops, ((i / SEGS, vs[k]), ((i + 1) / SEGS, vs[k]), ((i + 1) / SEGS, vs[k + 1]), (i / SEGS, vs[k + 1]))):
                lp[uvl].uv = (u, v)
    for k, sq in ((0, foot_sq), (len(rings) - 1, top_sq)):
        r = prof[k][0]
        for f in ladder_fill(bm, rings[k]):
            f.smooth = False
            for lp in f.loops:
                c = lp.vert.co
                lp[uvl].uv = (sq[0] + sq[2] * (0.5 + c.x / (2 * r) * 0.96), sq[1] + sq[2] * (0.5 - c.y / (2 * r) * 0.96))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o, vs


def ink(mat):
    """the line down its two sides: along the profile from the foot's ring to the shoulder's step, INK_W wide, just out from it, in the plane
    across the way it's seen (x and y), facing both ways of seeing (its -z the eye's; one side of faces, the material's both)"""
    pts = [p for p, (_, h) in zip(PROFILE, SRC_PROFILE) if h <= 0.4901][1:]
    out = inset(pts, -INK_W)
    inn = inset(pts, 0.0005)
    bm = bmesh.new()
    for sd in (1, -1):
        a = [bm.verts.new(P(sd * r, h, 0)) for (r, h) in inn]
        b = [bm.verts.new(P(sd * r, h, 0)) for (r, h) in out]
        for k in range(len(pts) - 1):
            q = (a[k], b[k], b[k + 1], a[k + 1])
            bm.faces.new(q if sd > 0 else q[::-1])
    me = bpy.data.meshes.new("JugInk")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("JugInk", me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def paint(v_shell, v_wet, wet_prof):
    """the picture: (SIZE, SIZE, 4), its first row the foot of it (v 0)"""
    rows, cols = (np.arange(SIZE) + 0.5) / SIZE, (np.arange(SIZE) + 0.5) / SIZE
    U, V = np.meshgrid(cols, rows)
    rgb = np.full((SIZE, SIZE, 3), (0.60, 0.80, 0.95), np.float32)
    al = np.full((SIZE, SIZE), 0.40, np.float32)

    def over(mask, colour, k):
        m = np.clip(mask * k, 0, 1)[..., None]
        rgb[:] = rgb * (1 - m) + np.array(colour, np.float32) * m

    # (how far round from the middle of what's seen, degrees: 0 there, 90 its edges, on to 180 behind)
    th = ((U - 0.75 + 0.5) % 1.0 - 0.5) * 360
    side = (V >= SIDE_V[0] - 0.005) & (V <= SIDE_V[1] + 0.005)
    h = np.interp(V, v_shell, [p[1] for p in PROFILE]) / SCALE
    # ---- the plastic: clear in the middle, deep and thick at its edges; its far half (seen from inside, through the air) plainer
    near = np.abs(th) <= 90
    edge = ramp(np.abs(th), 50, 88) * near
    far = (~near).astype(np.float32)
    rgb[side] = (0.70, 0.88, 0.98)
    al[side] = 0.16
    over(side * edge, (0.17, 0.43, 0.70), 0.92)
    al += side * edge * 0.60
    over(side * far, (0.48, 0.73, 0.92), 1.0)
    al += side * far * 0.16
    # ---- its ribs: lit on the side toward the foot (up, on the dispenser), dark on the other and where they come out of the wall
    groove = np.zeros_like(al)
    for (a, b, k) in RIBS:
        w = b - a
        lit = np.exp(-((h - (a + 0.24 * w)) / (0.13 * w)) ** 2) * k
        dark = np.exp(-((h - (b - 0.20 * w)) / (0.16 * w)) ** 2) * k
        base = np.exp(-((h - (b + 0.003)) / 0.0045) ** 2) * k
        lip = np.exp(-((h - (a - 0.002)) / 0.0035) ** 2) * k
        over(side * lit, (0.93, 0.98, 1.0), 0.75)
        al += side * lit * 0.34
        over(side * dark, (0.26, 0.54, 0.80), 0.80)
        al += side * dark * 0.36
        over(side * base, (0.10, 0.30, 0.54), 0.90)
        al += side * base * 0.62
        over(side * lip, (0.22, 0.48, 0.74), 0.70)
        al += side * lip * 0.30
        groove = np.maximum(groove, np.maximum(base, lip * 0.7))
    grip = ramp(h, GRIP[0], GRIP[0] + 0.008) * (1 - ramp(h, GRIP[1] - 0.008, GRIP[1] + 0.004))
    over(side * grip, (0.16, 0.40, 0.66), 0.55)
    al += side * grip * 0.26
    groove = np.maximum(groove, grip * 0.9)
    # ---- the lights down it: one broad and one thin by it on the left, a faint one on the right; broken over the grooves, drawn in at the ends
    body = side * ramp(h, 0.012, 0.030) * (1 - ramp(h, 0.470, 0.486)) * (1 - 0.88 * groove)
    for (mid, half, k) in ((-37.0, 6.2, 0.86), (-50.5, 1.7, 0.60), (47.0, 2.3, 0.46)):
        s = (1 - ramp(np.abs(th - mid), half - 0.9, half + 0.9)) * body
        over(s, (0.985, 0.995, 1.0), k)
        al = np.maximum(al, s * k)
    # ---- its foot (up, on the dispenser): the ring round it a dark line (its ink, seen from over it), light just in from that; the round
    ring = np.exp(-((np.interp(V, v_shell, [p[0] for p in PROFILE]) / SCALE - 0.1330) / 0.0040) ** 2) * (h < 0.004) * side
    over(ring, (0.14, 0.33, 0.54), 0.95)
    al = np.maximum(al, ring * 0.92)
    rnd = np.exp(-((h - 0.0125) / 0.0060) ** 2) * side * (1 - ring)
    over(rnd, (0.92, 0.98, 1.0), 0.70)
    al += rnd * 0.28
    # ---- its shoulder's dome and neck, seen through less; its cap solid
    dome = side * ramp(h, 0.486, 0.500)
    over(dome, (0.42, 0.68, 0.90), 0.6)
    al += dome * 0.26
    cap_top = (np.abs(U - (CAP_SQ[0] + CAP_SQ[2] / 2)) <= CAP_SQ[2] / 2 + 0.01) & (np.abs(V - (CAP_SQ[1] + CAP_SQ[2] / 2)) <= CAP_SQ[2] / 2 + 0.01)
    cap = (side & (h * SCALE >= CAP_FROM)) | cap_top
    rgb[cap] = (0.13, 0.36, 0.72)
    al[cap] = 0.97

    def square(sq):
        x, y = (U - sq[0] - sq[2] / 2) / (sq[2] * 0.48), (V - sq[1] - sq[2] / 2) / (sq[2] * 0.48)
        inside = (np.abs(x) <= 1.05) & (np.abs(y) <= 1.05)
        return x, y, np.hypot(x, y), inside

    # (its foot's dish, looked down into: deeper blue in from its edge, a crescent of light in the far side of the hollow)
    x, y, q, on = square(FOOT_SQ)
    rgb[on] = (0.50, 0.75, 0.93)
    al[on] = 0.42
    over(on * ramp(q, 0.55, 1.0), (0.28, 0.55, 0.80), 0.55)
    al += on * ramp(q, 0.55, 1.0) * 0.16
    cres = on * np.exp(-((q - 0.72) / 0.10) ** 2) * ramp(-y, 0.25, 0.75)
    over(cres, (0.96, 0.99, 1.0), 0.8)
    al += cres * 0.40
    # ---- the water's side: lighter in the middle, deep at its edges, a paler band of light down it where the plastic has its own, and one
    # thrown through to the other side; deeper toward the neck
    wet = (V >= WET_V[0] - 0.008) & (V < WET_V[1] + 0.006)
    hw = np.interp(V, v_wet, [p[1] for p in wet_prof]) / SCALE
    rgb[wet] = (0.45, 0.75, 0.92)
    al[wet] = 1.0
    over(wet * ramp(hw, 0.10, 0.50), (0.30, 0.62, 0.86), 0.60)
    over(wet * ramp(np.abs(th), 34, 90), (0.11, 0.37, 0.66), 0.85)
    over(wet * np.exp(-((th + 30) / 15) ** 2), (0.72, 0.91, 0.98), 0.45)
    over(wet * np.exp(-((th - 38) / 13) ** 2), (0.70, 0.90, 0.98), 0.50)
    band = (V >= BAND_V[0] - 0.006) & (V <= BAND_V[1] + 0.006)
    rgb[band] = (0.95, 0.99, 1.0)
    al[band] = 1.0
    # ---- its surface, looked down on: pale, a bright edge, a darker line inside that, two slanted panes of light
    x, y, q, on = square(TOP_SQ)
    rgb[on] = (0.74, 0.91, 0.975)
    al[on] = 1.0
    over(on * np.exp(-((q - 0.86) / 0.05) ** 2), (0.42, 0.70, 0.88), 0.7)
    over(on * ramp(q, 0.90, 0.95), (0.98, 1.0, 1.0), 0.95)
    for (cx, hw_) in ((-0.36, 0.11), (-0.10, 0.045)):
        pane = on * (np.abs(x - cx + y * 0.35) < hw_) * (np.abs(y) < 0.46)
        over(pane, (1.0, 1.0, 1.0), 0.75)
    # (the tube's plain patch, as it was: item 1777's foot)
    plain = (U >= PLAIN[0]) & (U <= PLAIN[2]) & (V >= PLAIN[1]) & (V <= PLAIN[3])
    rgb[plain] = (0.49, 0.725, 0.915)
    al[plain] = 0.59
    return np.concatenate([np.clip(rgb, 0, 1), np.clip(al, 0, 1)[..., None]], -1).astype(np.float32)


def look(sc, objs, col_img, out):
    """what it'll look like in the room, near enough: its picture unlit, the shell seen through by its alpha, upside down on nothing, before the
    room's cream wall; full, and half drunk; square on, and from over it"""
    for o in objs:
        m = o.data.materials[0]
        nt = m.node_tree
        nt.nodes.clear()
        end = nt.nodes.new("ShaderNodeOutputMaterial")
        em = nt.nodes.new("ShaderNodeEmission")
        if m.name == "JugInk":
            em.inputs["Color"].default_value = (0.02, 0.055, 0.11, 1)
            nt.links.new(em.outputs[0], end.inputs[0])
            continue
        tx = nt.nodes.new("ShaderNodeTexImage")
        tx.image = col_img
        nt.links.new(tx.outputs["Color"], em.inputs["Color"])
        if m.name == "JugShellBlue":
            mix, clear = nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeBsdfTransparent")
            nt.links.new(tx.outputs["Alpha"], mix.inputs[0])
            nt.links.new(clear.outputs[0], mix.inputs[1])
            nt.links.new(em.outputs[0], mix.inputs[2])
            nt.links.new(mix.outputs[0], end.inputs[0])
        else:
            nt.links.new(em.outputs[0], end.inputs[0])
    world = bpy.data.worlds.new("Look")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.72, 0.60, 0.45, 1)
    sc.world = world
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24
    sc.cycles.transparent_max_bounces = 16
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x, sc.render.resolution_y = 460, 640
    cam = bpy.data.objects.new("LookCam", bpy.data.cameras.new("LookCam"))
    bpy.context.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 70
    # (three's X turned half round: upside down, its face to the eye still its -z, now the front's +z)
    for o in objs:
        o.rotation_mode = "XYZ"
        o.rotation_euler = (math.pi, 0, 0)
    for tag, up, dist in (("a", 0.10, 1.45), ("b", 0.85, 1.25)):
        cam.location = P(0, -0.22 + up, dist)
        cam.rotation_euler = (P(0, -0.215, 0) - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = out.replace(".png", f"_{tag}.png")
        bpy.ops.render.render(write_still=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    project = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    preview = argv[1] if len(argv) > 1 else None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene

    def mat_of(name):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        return m
    shell_mat, water_mat, ink_mat = mat_of("JugShellBlue"), mat_of("JugWaterBlue"), mat_of("JugInk")
    sharp = [k for k, (_, h) in enumerate(SRC_PROFILE) if h in SHARP_H]
    shell, v_shell = turned("JugShell", PROFILE, shell_mat, SIDE_V, FOOT_SQ, CAP_SQ, sharp)
    # (the water: in from the shell all the way, from its full line up to under the cap; its bright band standing over that line)
    wet = cut(inset(PROFILE, GAP), FULL_H * SCALE)
    wet = [p for p in wet if p[1] <= TOP - 0.012]
    prof = [(wet[0][0], wet[0][1] - BAND)] + wet
    run = [0.0]
    for k in range(1, len(wet)):
        run.append(run[-1] + math.hypot(wet[k][0] - wet[k - 1][0], wet[k][1] - wet[k - 1][1]))
    v_wet = [WET_V[0] + (WET_V[1] - WET_V[0]) * x / run[-1] for x in run]
    # (the band's two rings in their own strip: the ring at the line twice, once for each, so the picture doesn't run between them)
    water, _ = turned("JugWater", [prof[0], (wet[0][0], wet[0][1] - 1e-5)] + wet, water_mat, WET_V, TOP_SQ, CAP_SQ, (1, 2),
                      v_of=[BAND_V[0], BAND_V[1]] + v_wet)
    line = ink(ink_mat)

    pic = paint(v_shell, v_wet, wet)
    col = bpy.data.images.new("JugShellColour", SIZE, SIZE, alpha=True)
    col.pixels.foreach_set(pic.ravel())
    col.file_format = "PNG"
    col.pack()
    for m, clear in ((shell_mat, True), (water_mat, False)):
        nt, bsdf = m.node_tree, m.node_tree.nodes["Principled BSDF"]
        tx = nt.nodes.new("ShaderNodeTexImage")
        tx.image = col
        nt.links.new(tx.outputs["Color"], bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = 0.2
        if clear:
            nt.links.new(tx.outputs["Alpha"], bsdf.inputs["Alpha"])
            for attr, value in (("surface_render_method", "BLENDED"), ("blend_method", "BLEND")):
                try:
                    setattr(m, attr, value)
                except (AttributeError, TypeError):
                    pass
            m.use_backface_culling = False
    ink_mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.02, 0.055, 0.11, 1)

    # ---- its numbers: the water inside the shell everywhere; what it holds to its line, and brimful
    sh_h, sh_r = [p[1] for p in PROFILE[1:]], [p[0] for p in PROFILE[1:]]
    wh, wr = [p[1] for p in wet], [p[0] for p in wet]
    worst = min([float(np.interp(h, sh_h, sh_r)) - r for (r, h) in wet] + [r - float(np.interp(h, wh, wr)) for (r, h) in PROFILE if wh[0] <= h <= wh[-1]])
    vol = lambda pts: sum(math.pi * (b[1] - a[1]) * (a[0] ** 2 + a[0] * b[0] + b[0] ** 2) / 3 for a, b in zip(pts, pts[1:])) * 1000
    tri = {}
    for o in (shell, water, line):
        o.data.calc_loop_triangles()
        tri[o.name] = len(o.data.loop_triangles)
    ribs = [round((max(r for (r, h) in SRC_PROFILE if a <= h <= b) / 0.1810 - 1) * 100, 1) for (a, b, _) in RIBS]
    print("WATERJUG_TRIS", sum(tri.values()), tri, "water_inside_mm", round(worst * 1000, 2), "litres_to_line", round(vol(wet), 2), "brimful",
          round(vol(inset(PROFILE, 0.001)), 2), "height", round(TOP, 4), "widest", round(max(p[0] for p in PROFILE) * 2, 4), "ribs_out_%", ribs)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(project, "blender", "waterbottle.blend"))
    if preview:
        col.filepath_raw = os.path.join(os.path.dirname(preview), "jug_colour.png")
        col.file_format = "PNG"
        col.save()
        look(sc, (shell, water, line), col, preview)
    print("WATERJUG_DONE")


if __name__ == "__main__":
    main()
