"""The two stone steps down from the genkan to the street (stoneSteps.glb; item 352, the owner's, 2026-11-18: 「石階梯太假了吧」 over item
342's steps: two boxes in the base's masonry picture, read as bricks stacked). Each one long slab the doorway's width, its edges eased, the
tread's front edge worn rounder, faced in the genkan floor's crazy paving (item 395, the owner's, 2026-11-20: three styles of stone one over
another at the way in, 「應該是由裡面第一種為主」): the floor's granite in stones each of its own outline and tint, in the floor's pebble-wash
joints, each stone's edge rounded off (crazy_paving: a picture and its normal map, the faces as they were; the footing's face under the
genkan's edge is laid in the same picture at the same scale, GuestBar3D's ShopBase). In the bar's own units (GuestBar3D's ShopBase: x across the doorway, y up, z out to the street), each slab's middle at its
origin, as the game measures them: StoneStep1 (the upper) 1.2329 x 0.2247 x GO, StoneStep2 1.2289 x 0.1123 x GO; the game scales each
to the doorway as it stands (within a percent).
The two steps and the band over them (StoneStep1, StoneStep2, StoneStep0) are stones of their own now (item 424, the owner's, 2026-11-21:
「這石階跟裡面比，不夠精緻，其次是可以加點青苔感。」), made as the genkan's floor is: each face that shows its own crazy paving of domed stones
worn round at their edges, in a recessed pebble-wash, moss in their shaded corners (build_step, below); the footing's sides and the genkan's
side and the footing's side by the steps (StoneSide, StoneFoot) in the steps' own stones too, cut stones in courses (item 496, the owner's,
2026-11-21: 「這一片沒同步上」: they were still the courses' picture, small stones, beside the steps made over in item 485); the courses'
picture (paving_atlas, slab) is no part's now. The footing weathered as the steps are (item 527: moss along its foot, its stones' greys
apart, its foot dark with the ground's damp); the genkan's side's low curb (StoneSide) taken away (item 539, the owner's, 2026-11-22: 「這塊拿掉」).
Each stone made twice (item 1009, the owner's, 2026-11-28: 「請用 backing map 來做」 over the steps' wireframe, each stone's rounded
edge four rings of faces): as it was, only to bake from, and as the game draws it, its outline, one chamfer where its rounding ends
and its flat top; the rounding, the dome, the granite's grain and the pebble-wash's pebbles baked onto it, a picture of normals in a
second set of UVs (UVBake, bake_normals below); its colours as before.
And then each part one plain slab (item 1041, the owner's, 2026-11-29: 「玄關石梯這還是沒用烘焙+減面，像地基石階那樣」 over the steps as item
1009 left them, each stone still a low stone of its own in its pebble-wash, 1,156 faces; the stone plinth beside them a few faces, its stones
in its pictures): its faces that show (the treads, the risers, the steps' ends, the band's face, the footing's side), the stones as made
(their granite, their pebble-wash, each one's tint and moss and the light from all round it can't have) baked onto them, colour and normals,
one page each (bake_slabs below); the stones themselves made only to bake from.
And the steps made over as the genkan's floor beyond the door is (item 1272, the owner's, 2026-12-07, over a picture of the way in marked 1
the stone plinth, 2 the steps, 3 the floor inside: 「光線有點怪，打光時候的感覺，然後石階有分三個樣式，我希望兩種就好，把2替換成3。」, item
395's 「應該是由裡面第一種為主」 again): their stones untinted, as the floor's are (item 563), and no occlusion baked into them (each stone was
darker round its edges and in its joints, each tread darker under the step over it and lighter out to its nosing: lit stone by stone, as on
a stage, beside the floor's even stones, which never had any); their moss kept; the footing's side by them (with the plinth, 1) as it was.

Run:
    blender -b --factory-startup --python blender/stonesteps.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
JOINT = 0.009       # half a joint's width, the genkan floor's
ROUND = 0.011       # how far in each stone's edge is rounded off, the floor's
# (the floor's stones' tints: pale granite, warm grey, cool grey, a grey, a darker grey; the dark slate last)
TINTS = [(1.0, 1.0, 1.0), (1.02, 0.94, 0.84), (0.84, 0.88, 0.94), (0.9, 0.88, 0.86), (0.66, 0.65, 0.66), (0.5, 0.5, 0.53)]


def P(x, y, z):
    return Vector((x, -z, y))


PX = 1200           # the atlas's pixels a unit (the bar's): a stone's grains and its joint's pebbles as fine as the floor's
AW, AH = 2048, 2048
# (the slabs, in the bar's units, as the game measures and scales them: the footing's band over the upper step (StoneStep0, item 404: the
# genkan's edge between the upper step and the floor, a riser of its own now, a thin slab laid on the footing's face), the upper step, the lower)
# (each step's tread how deep: 0.168 (the game's STEP_GO 0.17 less 2 mm) until item 823's redo, the owner's 「是下面的厚度要加深，石階往外推、
# 然後要有點深度」: the stone plinth stood 6 cm proud of the base now, not 1.8, and the steps pushed out with it, each tread 4 cm deeper)
GO = 0.208
SLABS = {"StoneStep0": (1.2369, 0.1123, 0.012), "StoneStep1": (1.2329, 0.2247, GO), "StoneStep2": (1.2289, 0.1123, GO),
         # (and the rest of the way in's stone, each face its own course (item 404: they were boxes the paving's one picture was laid over at
         # one scale): the footing itself (its sides; its front's behind the band and the steps); the door's curb that stood up over the
         # genkan's stone taken away (item 407), and the genkan's side's low curb by the wall (StoneSide, item 539, the owner's 「這塊拿掉」))
         "StoneFoot": (1.2369, 0.337, 1.3155)}
# (each slab's faces' places on the atlas (x, y, w, h in its pixels, its row 0 the picture's foot), the faces' own sizes, and how many courses
# across: the upper step's riser two, its joint where the lower step's tread meets it, so what shows of it over the lower step is one course)
def _r(x, y, W, H):
    return (x, y, max(1, round(W * PX)), max(1, round(H * PX)))
FACES = {
    "StoneStep0": {"front": (_r(0, 0, 1.2369, 0.1123), 1.2369, 0.1123, 1)},
    # (item 823's redo: the treads GO deep, the places after them on down; the steps' ends side by side at 1500 and 1756)
    "StoneStep1": {"front": (_r(0, 141, 1.2329, 0.2247), 1.2329, 0.2247, 2), "top": (_r(0, 417, 1.2329, GO), 1.2329, GO, 1),
                   "left": (_r(1500, 0, GO, 0.2247), GO, 0.2247, 1), "right": (_r(1756, 0, GO, 0.2247), GO, 0.2247, 1)},
    "StoneStep2": {"front": (_r(0, 673, 1.2289, 0.1123), 1.2289, 0.1123, 1), "top": (_r(0, 814, 1.2289, GO), 1.2289, GO, 1),
                   "left": (_r(1500, 280, GO, 0.1123), GO, 0.1123, 1), "right": (_r(1756, 280, GO, 0.1123), GO, 0.1123, 1)},
    # (a part's two long faces never seen at once: one place for both)
    "StoneSide": {"left": (_r(0, 1254, 1.3155, 0.112), 1.3155, 0.112, 1), "right": (_r(0, 1254, 1.3155, 0.112), 1.3155, 0.112, 1)},
    # (the footing's sides in three courses, a course a step's rise: their joints level with the steps' treads)
    "StoneFoot": {"left": (_r(0, 1394, 1.3155, 0.337), 1.3155, 0.337, 3), "right": (_r(0, 1394, 1.3155, 0.337), 1.3155, 0.337, 3)},
}
# (what's never seen, and the band's edges a hair wide: the joints' pebble-wash only)
JOINT_ONLY = (1500, 425, 120, 120)


def course(W, H, rows, rng_):
    """(item 404, the owner's 「切得很怪」: one picture of crazy paving laid over every face, its stones cut off wherever a face ended, the
    steps' treads and risers in sliced bands) a face's stones as a mason lays them: one course of whole stones along it (or `rows` of them,
    one over another), each stone its own length, their joints across slanting and once bent, never a stone over the face's edge, half a
    joint all round its edge (the next face's half makes it whole at the corner). For each pixel of the face (PX a unit): how far in from its
    stone's edge, and which stone (0..n)"""
    wpx, hpx = max(1, round(W * PX)), max(1, round(H * PX))
    fx = np.broadcast_to((np.arange(wpx, dtype=np.float32) + 0.5)[None, :] / PX, (hpx, wpx))
    fy = np.broadcast_to((np.arange(hpx, dtype=np.float32) + 0.5)[:, None] / PX, (hpx, wpx))
    along = W >= H
    L, T = (W, H) if along else (H, W)
    u, v = (fx, fy) if along else (fy, fx)
    edge = np.minimum(np.minimum(u, L - u), np.minimum(v, T - v)).astype(np.float32)
    sid = np.zeros((hpx, wpx), np.int32)
    n = 0
    for r_ in range(rows):
        v0, v1 = T * r_ / rows, T * (r_ + 1) / rows
        th = v1 - v0
        inrow = (v >= v0) & (v < v1) if rows > 1 else np.ones((hpx, wpx), bool)
        if r_:
            edge = np.where(inrow, np.minimum(edge, v - v0), edge)
        if r_ < rows - 1:
            edge = np.where(inrow, np.minimum(edge, v1 - v), edge)
        cuts = []
        x = rng_.uniform(0.09, 0.2)
        while x < L - 0.11:
            a, b = x + rng_.uniform(-0.35, 0.35) * th, x + rng_.uniform(-0.35, 0.35) * th
            cuts.append((a, (a + b) / 2 + rng_.uniform(-0.2, 0.2) * th, b))
            x += rng_.uniform(0.17, 0.3)
        t = np.clip((v - v0) / th, 0, 1)
        cnt = np.zeros((hpx, wpx), np.int32)
        for a, m, b in cuts:
            xc = np.where(t < 0.5, a + (m - a) * t * 2, m + (b - m) * (t - 0.5) * 2)
            edge = np.where(inrow, np.minimum(edge, np.abs(u - xc) * 0.95), edge)
            cnt += (u > xc).astype(np.int32)
        sid = np.where(inrow, n + cnt, sid)
        n += len(cuts) + 1
    return edge, sid, n


def paving_atlas():
    """the steps' stones, face by face (FACES), on one picture: the genkan floor's granite in each stone (blender/genkanfloor.py's: its
    ground, its grains, its veins), each stone one of the floor's tints (brought to the picture's values) and its edge rounded off a little,
    the floor's pebble-wash in the joints; and the height of it all, for the normal map"""
    rng_ = np.random.default_rng(404)
    edge = np.full((AH, AW), -1.0, np.float32)      # (-1: no face there; the joints' pebble-wash)
    sid = np.zeros((AH, AW), np.int32)
    total = 0
    laid = set()
    for name, faces in FACES.items():
        for face, ((x, y, w, h), W, H, rows) in faces.items():
            if (x, y) in laid:
                continue
            laid.add((x, y))
            e, s_, n_ = course(W, H, rows, rng_)
            edge[y:y + h, x:x + w] = e[:h, :w]
            sid[y:y + h, x:x + w] = s_[:h, :w] + total
            total += n_
    # (the never-seen faces' patch: all joint)
    x_, y_, w_, h_ = JOINT_ONLY
    edge[y_:y_ + h_, x_:x_ + w_] = 0.0
    # (the floor's granite, over the whole picture, its sizes a square's (fbm's), the first rows taken)
    N = AW
    ground = mix((0.60, 0.58, 0.55), (0.47, 0.455, 0.43), fbm(N, 10, 10, 5))
    gran = ground.copy()
    for cells, thr, col, k in ((1680, 0.80, (0.08, 0.08, 0.09), 0.9), (1200, 0.84, (0.80, 0.79, 0.76), 0.7), (960, 0.86, (0.52, 0.40, 0.35), 0.6),
                               (2048, 0.78, (0.24, 0.24, 0.25), 0.55)):
        chip = smooth(thr, thr + 0.04, vnoise(N, cells, cells))
        gran = mix(gran, col, chip * k)
    vein = np.abs(fbm(N, 6, 14, 5) - 0.5)
    gran = mix(gran, (0.36, 0.355, 0.35), smooth(0.03, 0.0, vein) * 0.35)
    gran = (gran * (0.93 + 0.1 * fbm(N, 16, 16, 4))[..., None])[:AH]
    tints = np.array([TINTS[int(rng_.integers(0, len(TINTS) - 1))] if rng_.random() > 0.2 else TINTS[-1] for _ in range(total)], np.float32)
    stone = smooth(JOINT - 0.0012, JOINT + 0.0012, edge)
    fall = smooth(JOINT, JOINT + ROUND, edge)
    dome = smooth(JOINT, 0.08, edge)
    col_s = gran * (tints ** (1 / 2.2))[sid] * (0.9 + 0.1 * fall)[..., None] * 1.1
    # (the pebble-wash, the floor's, laid only where there's joint)
    peb = np.zeros((AH, AW, 3), np.float32) + np.array([0.20, 0.19, 0.18], np.float32)
    peb = peb * (0.85 + 0.3 * fbm(N, 32, 32, 4)[:AH])[..., None]
    ph = np.zeros((AH, AW), np.float32)
    for _ in range(26000):
        cx, cy = rng_.uniform(0, AW), rng_.uniform(0, AH)
        e_ = edge[int(cy), int(cx)]
        if e_ < 0 or e_ > JOINT + 0.004:
            continue
        r = rng_.uniform(3.0, 6.0)
        tone = rng_.random()
        c_ = np.array((0.06, 0.06, 0.065) if tone < 0.55 else (0.42, 0.41, 0.40) if tone < 0.88 else (0.86, 0.85, 0.82), np.float32)
        c_ = c_ * rng_.uniform(0.85, 1.15)
        ir = int(r) + 2
        y0, y1, x0, x1 = max(0, int(cy) - ir), min(AH, int(cy) + ir + 1), max(0, int(cx) - ir), min(AW, int(cx) + ir + 1)
        gy, gx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        d = np.hypot(gx - cx, gy - cy)
        m = np.clip((r - d) / 1.2, 0, 1)
        dm = np.clip(1 - (d / r) ** 2, 0, 1)
        peb[y0:y1, x0:x1] = peb[y0:y1, x0:x1] * (1 - m[..., None]) + (c_ * (0.75 + 0.35 * dm)[..., None]) * m[..., None]
        ph[y0:y1, x0:x1] = np.maximum(ph[y0:y1, x0:x1], dm * m)
    col = mix(peb, col_s, stone)
    hgt = (1 - stone) * ph * 0.3 + stone * (0.45 + 0.35 * fall + 0.12 * dome) + 0.03 * fbm(N, 128, 128, 3)[:AH]
    return np.clip(col, 0, 1).astype(np.float32), hgt.astype(np.float32)


bpy.ops.wm.read_factory_settings(use_empty=True)
seed(404)
g_col, g_h = paving_atlas()
STONE = pbr("StoneStepGranite", (1, 1, 1), tex=image("stonestep_paving", g_col),
            nrm=image("stonestep_paving_normal", to_normal(g_h, 3.0), data=True), nrm_strength=1.0, rough=0.7)
parts = []


def slab(name, W, H, D, wear, ease=0.008):
    """a slab W x H x D about its middle, its edges eased (a bevel of two), the tread's front edge rounder (`wear`); UVs in world size, the
    tread's picture paler down its middle where it's walked (a second UV? no: its colour in the vertices (paler) — kept simple: the picture's
    own)"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = P(v.co.x * W, v.co.z * H, -v.co.y * D)
    edges = bm.edges[:]
    bmesh.ops.bevel(bm, geom=edges, offset=ease, segments=2, profile=0.5, affect="EDGES")
    # (the front top edge worn rounder: the verts along it eased down and back a little more)
    for v in bm.verts:
        gx, gy, gz = v.co.x, v.co.z, -v.co.y
        if gy > H / 2 - 0.012 and gz > D / 2 - 0.012:
            k = min(1.0, (gy - (H / 2 - 0.012)) / 0.012) * min(1.0, (gz - (D / 2 - 0.012)) / 0.012)
            v.co.z -= wear * k
            v.co.y += wear * k * 0.6
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # (each face on its own place on the atlas (FACES), at its own size: its stones laid to it, a joint round its edge; an eased edge's faces
    # go with the face they lean to, their joint's half; what's never seen (its back, its foot, the band's thin edges) on the joints' patch)
    uvl = bm.loops.layers.uv.new("UVMap")
    faces = FACES.get(name, {})
    for f in bm.faces:
        n = f.normal
        nx, ny, nz = n.x, n.z, -n.y
        if abs(ny) >= max(abs(nx), abs(nz)):
            key = "top" if ny > 0 else None
        elif abs(nx) >= abs(nz):
            key = "right" if nx > 0 else "left"
        else:
            key = "front" if nz > 0 else "back"
        reg = faces.get(key) if key else None
        for lp in f.loops:
            c = lp.vert.co
            gx, gy, gz = c.x, c.z, -c.y
            if reg is None:
                (x, y, w, h), fu, fv = JOINT_ONLY, 0.5, 0.5
            else:
                (x, y, w, h), FW, FH, _ = reg
                if key == "front":
                    fu, fv = (gx + W / 2) / FW, (gy + H / 2) / FH
                elif key == "top":
                    fu, fv = (gx + W / 2) / FW, (gz + D / 2) / FH
                elif key == "back":
                    fu, fv = (W / 2 - gx) / FW, (gy + H / 2) / FH
                elif key == "left":
                    fu, fv = (gz + D / 2) / FW, (gy + H / 2) / FH
                else:
                    fu, fv = (D / 2 - gz) / FW, (gy + H / 2) / FH
            fu, fv = min(1.0, max(0.0, fu)), min(1.0, max(0.0, fv))
            lp[uvl].uv = ((x + fu * w) / AW, (y + fv * h) / AH)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(STONE)
    for p in o.data.polygons:
        p.use_smooth = False
    parts.append(o)
    return o


# ================================================================================================ the steps' own stones (item 424)
# (the owner's, 2026-11-21: 「這石階跟裡面比，不夠精緻，其次是可以加點青苔感。」: the two steps and the band over them were slabs with a
# picture of stones on them (item 404's courses), flat, their joints coarse dark lines; the genkan's floor inside is stones of their own,
# each domed and worn round at its edge, set in a pebble-wash (blender/genkanfloor.py). So these are made as that floor is: on each face that
# shows (a tread, a riser, an end) its own crazy paving of whole stones, each its own outline and tint, domed, its edge rounded off, in 1 cm
# joints (the floor's 1.8 cm read as coarse lines at the steps' size) of the floor's pebble-wash a centimetre and a half down; a tread's
# stones run out over its riser's at the nosing, a riser's run to its corners, an end's stop behind them. And moss where a step is shaded
# and damp, not where it's walked: a cushion along the back corner of each tread toward its ends, along the lower step's foot by the street,
# along the foot of each end; never a pad stuck on a face (they read as stickers); in the joints round it (the pebble-wash greened there) and
# creeping a little onto the stones round it (their colour greened at their edges), a little
# in the pebble-wash's cement all over. Each step one node of three materials: the stones, the pebble-wash, the moss.)
RS = np.random.default_rng(424)
SJ = 0.005               # half a joint
RECESS = 0.014           # the pebble-wash this far under the stones' crowns
SK = 0.016               # a stone's thickness, its crown to its foot in the pebble-wash
OVER = 0.002             # a tread's front stones this far out over its riser's crowns
S_RINGS = (0.0, 0.0025, 0.005, 0.009, 0.028)
S_ROUND = 0.009
S_DOME = 0.0025          # (item 485: 0.004, the crowns' rise; lower, the stones read smoother, as the genkan's inside)
# (item 1009) the low stones: their side's share of the bake's picture (it's mostly down in the pebble-wash), how much moss their
# top's ring takes (the made stone's rings at 9 and 28 mm took a half and a quarter), the pebble-wash's faces' texels to the stones'
# (it shows only in the joints); how many triangles they come to; each part as it was made (to bake from)
LO_SIDE = 0.35
LO_MOSS_IN = 0.4
MORT_K = 0.45
MORT_STEP = 0.5
LO_TRIS = [0]
HIGH = {}
# what moss does to a stone's colour where it creeps onto it (item 626: the cushions gone, the moss is this colour alone: deeper, a moss's
# green and not a stain's, 0.55, 0.76, 0.36 it was)
GREEN = (0.42, 0.66, 0.24)
# (item 1078, the owner's 「門口的石階也得同步上」 after 1077's 「很像下過雨受潮的感覺」: the steps dry as the plinth now, their moss a quarter of
# what it was everywhere it is (Mossy.at), the pebble-wash's cement greened a fifth as much, the footing's foot hardly darker)
MOSS_AMOUNT = 0.25
MOSS_TINT = (0.38, 0.66, 0.2)  # ...and to the pebble-wash's (item 626: deeper, as the stones'; 0.46, 0.70, 0.26 it was)

# (the genkan floor's own granite (blender/genkanfloor.py's, the same recipe), for the stones)
N1 = 1024
gr = mix((0.60, 0.58, 0.55), (0.47, 0.455, 0.43), fbm(N1, 5, 5, 5))
for cells_, thr, col_, k_ in ((420, 0.80, (0.08, 0.08, 0.09), 0.9), (300, 0.84, (0.80, 0.79, 0.76), 0.7), (240, 0.86, (0.52, 0.40, 0.35), 0.6),
                              (520, 0.78, (0.24, 0.24, 0.25), 0.55)):
    gr = mix(gr, col_, smooth(thr, thr + 0.04, vnoise(N1, cells_, cells_)) * k_)
vein_ = np.abs(fbm(N1, 3, 7, 5) - 0.5)
gr = mix(gr, (0.36, 0.355, 0.35), smooth(0.03, 0.0, vein_) * 0.35)
gr = gr * (0.93 + 0.1 * fbm(N1, 8, 8, 4))[..., None]
gh_ = fbm(N1, 64, 64, 3) * 0.6 + fbm(N1, 6, 6, 4) * 0.4
gh_ = gh_ - smooth(0.8, 0.86, vnoise(N1, 420, 420)) * 0.25
# (the floor's pebble-wash, its cement a shade lighter (the dark joints read as coarse lines in the street's light), moss in the cement here
# and there: green where it's damp, the pebbles standing out of it)
M2_ = 512
yy_, xx_ = np.mgrid[0:M2_, 0:M2_].astype(np.float32)
cem = mix((0.27, 0.26, 0.24), (0.33, 0.32, 0.30), fbm(M2_, 8, 8, 4))
mossy = smooth(0.5, 0.72, fbm(M2_, 4, 4, 4)) * (0.6 + 0.4 * fbm(M2_, 30, 30, 3))
cem = mix(cem, (0.17, 0.24, 0.08), mossy * 0.15)
peb_ = cem.copy()
ph_ = np.zeros((M2_, M2_), np.float32)
for _ in range(1500):
    r_ = RS.uniform(3.0, 6.5)
    cx_, cy_ = RS.uniform(0, M2_, 2)
    tn = RS.random()
    c_ = np.array((0.07, 0.07, 0.075) if tn < 0.5 else (0.44, 0.43, 0.42) if tn < 0.86 else (0.84, 0.83, 0.80), np.float32) * RS.uniform(0.85, 1.15)
    for ox in (-M2_, 0, M2_):
        for oy in (-M2_, 0, M2_):
            px, py = cx_ + ox, cy_ + oy
            x0_, x1_ = int(max(0, px - r_ - 2)), int(min(M2_, px + r_ + 2))
            y0_, y1_ = int(max(0, py - r_ - 2)), int(min(M2_, py + r_ + 2))
            if x0_ >= x1_ or y0_ >= y1_:
                continue
            d_ = np.sqrt((xx_[y0_:y1_, x0_:x1_] - px) ** 2 + (yy_[y0_:y1_, x0_:x1_] - py) ** 2)
            m_ = np.clip((r_ - d_) / 1.2, 0, 1)
            dm_ = np.clip(1 - (d_ / r_) ** 2, 0, 1)
            peb_[y0_:y1_, x0_:x1_] = peb_[y0_:y1_, x0_:x1_] * (1 - m_[..., None]) + (c_ * (0.75 + 0.35 * dm_)[..., None]) * m_[..., None]
            ph_[y0_:y1_, x0_:x1_] = np.maximum(ph_[y0_:y1_, x0_:x1_], dm_ * m_)
# (moss: a velvet of dark and yellow-green, its tips catching the light in fine specks, clumped)
M4_ = 512
mo = mix((0.13, 0.20, 0.05), (0.32, 0.42, 0.10), fbm(M4_, 6, 6, 5))
tips = smooth(0.80, 0.9, vnoise(M4_, 150, 150))
mo = mix(mo, (0.52, 0.60, 0.20), tips * 0.6)
mo = mo * (0.7 + 0.4 * fbm(M4_, 26, 26, 3))[..., None]
mh_ = fbm(M4_, 40, 40, 3) * 0.5 + vnoise(M4_, 150, 150) * 0.5
STEP_M = [pbr("StepStone", (1, 1, 1), tex=image("step_granite", np.clip(gr, 0, 1).astype(np.float32)),
              nrm=image("step_granite_nrm", to_normal(gh_, 3.0).astype(np.float32), data=True), nrm_strength=0.6, rough=0.7),
          pbr("StepPebble", (1, 1, 1), tex=image("step_pebbles", np.clip(peb_, 0, 1).astype(np.float32)),
              nrm=image("step_pebbles_nrm", to_normal(ph_, 2.5).astype(np.float32), data=True), nrm_strength=0.8, rough=0.85),
          pbr("StepMoss", (1, 1, 1), tex=image("step_moss", np.clip(mo, 0, 1).astype(np.float32)),
              nrm=image("step_moss_nrm", to_normal(mh_, 4.0).astype(np.float32), data=True), nrm_strength=1.0, rough=0.95)]


# ---- convex polygons in a face's (a, b)
def ccw2(poly):
    a = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    return poly if a > 0 else poly[::-1]


def clip2(poly, a, b, c):
    """the part of a convex polygon where a*x + b*y <= c (blender/genkanfloor.py's clip)"""
    out = []
    n = len(poly)
    for i in range(n):
        p, q = poly[i], poly[(i + 1) % n]
        fp, fq = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if fp <= 0:
            out.append(p)
        if (fp < 0 < fq) or (fq < 0 < fp):
            t = fp / (fp - fq)
            out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out


def inset2(poly, d):
    """a convex polygon (counter-clockwise) with each edge moved in by d (blender/genkanfloor.py's inset)"""
    out, lines = [], []
    n = len(poly)
    for i in range(n):
        p, q = poly[i], poly[(i + 1) % n]
        ex, ez = q[0] - p[0], q[1] - p[1]
        L_ = math.hypot(ex, ez) or 1e-9
        lines.append((p[0] - ez / L_ * d, p[1] + ex / L_ * d, ex, ez))
    for i in range(n):
        x1, z1, dx1, dz1 = lines[i - 1]
        x2, z2, dx2, dz2 = lines[i]
        den = dx1 * dz2 - dz1 * dx2
        if abs(den) < 1e-12:
            out.append((x2, z2))
            continue
        t = ((x2 - x1) * dz2 - (z2 - z1) * dx2) / den
        out.append((x1 + dx1 * t, z1 + dz1 * t))
    return out


def paving(a0, a1, b0, b1, md):
    """a face's crazy paving in its rect (a0..a1, b0..b1): seeds a jittered spread, none nearer another than md; each one's cell less half a
    joint all round (half a joint in from the rect's edges: pass an edge out by SJ where its stones run flush to it); corners nearer than
    1.2 cm merged"""
    want = max(1, int(round((a1 - a0) * (b1 - b0) / (md * md * 0.85))))
    seeds, tries = [], 0
    while len(seeds) < want and tries < 5000:
        tries += 1
        p = (RS.uniform(a0, a1), RS.uniform(b0, b1))
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) > md for q in seeds):
            seeds.append(p)
    rect = [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
    out = []
    for i, s in enumerate(seeds):
        cell = rect
        for j, q in enumerate(seeds):
            if i == j:
                continue
            a, b = q[0] - s[0], q[1] - s[1]
            cell = clip2(cell, a, b, (q[0] ** 2 + q[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2 - SJ * math.hypot(a, b))
            if len(cell) < 3:
                break
        if len(cell) < 3:
            continue
        for a, b, c in ((-1, 0, -(a0 + SJ)), (1, 0, a1 - SJ), (0, -1, -(b0 + SJ)), (0, 1, b1 - SJ)):
            cell = clip2(cell, a, b, c)
        merged = []
        for p in cell:
            if not merged or math.hypot(p[0] - merged[-1][0], p[1] - merged[-1][1]) > 0.012:
                merged.append(p)
        if len(merged) > 3 and math.hypot(merged[0][0] - merged[-1][0], merged[0][1] - merged[-1][1]) < 0.012:
            merged.pop()
        if len(merged) >= 3:
            out.append(merged)
    return out


def drop2(e, rnd):
    """how far down a stone's face lies `e` in from its edge: a quarter circle of radius rnd (blender/genkanfloor.py's drop_at)"""
    if e >= rnd:
        return 0.0
    t = 1.0 - e / rnd
    return rnd * (1.0 - math.sqrt(max(0.0, 1.0 - t * t)))


# (a face's frame: (a, b) across it, h out of it, to the game's (x, y, z))
FR = {"top": lambda a, b, h: (a, h, b), "front": lambda a, b, h: (a, b, h),
      "right": lambda a, b, h: (h, b, a), "left": lambda a, b, h: (-h, b, a)}
OUT = {"top": (0, 1, 0), "front": (0, 0, 1), "right": (1, 0, 0), "left": (-1, 0, 0)}


def gv(p):
    return P(*p)


class Mossy:
    """where a step's moss is (its cushions' corner lines, in the step's frame): how mossy a point is there (0..1),
    for the stones' and the pebble-wash's colour round it; and a little toward its ends. A line can carry a fourth number, how strongly
    it greens (item 527: the footing's damp foot, its joints' creeping moss, fainter than a cushion's)"""
    def __init__(self, W):
        self.lines, self.W = [], W

    def at(self, x, y, z):
        m = 0.0
        q = Vector((x, y, z))
        for ln in self.lines:
            p0, p1, r = ln[:3]
            w = ln[3] if len(ln) > 3 else 1.0
            a, b = Vector(p0), Vector(p1)
            t = max(0.0, min(1.0, (q - a).dot(b - a) / max(1e-9, (b - a).length_squared)))
            d = (q - (a + (b - a) * t)).length
            # (item 626: the moss painted on, no cushions over it: its reach wider, 11 cm on from where a cushion's edge was, so it reads)
            m = max(m, w * min(1.0, max(0.0, 1.0 - (d - r * 1.2) / 0.11)))
        m = max(m, 0.3 * min(1.0, max(0.0, (abs(x) - (self.W / 2 - 0.1)) / 0.1)))
        # (and in clumps, as moss grows: thicker here, thinner there along a joint or a foot, never an even band)
        clump = 0.72 + 0.28 * math.sin(x * 29.0 + math.sin(z * 17.0) * 2.1) * math.cos(z * 23.0 + y * 11.0 + math.sin(x * 13.0))
        return m * clump * MOSS_AMOUNT


def stone(bm, L, poly, face, crown, tint, moss, rnd=S_ROUND, rings=S_RINGS, dome=S_DOME, thick=SK, shade=None, low=None):
    """a stone on a face, as the genkan floor's pillow(): its outline (convex, in the face's a, b), its crown `crown` out of the face (a
    little domed toward its middle, a hair tilted), its edge rounded off (`rnd`), its sides straight in to its foot `thick` under the crown;
    its picture laid on it from the face (world size, its own place in it), its colour its tint, greened at its edge where moss is near
    (and `shade`, if given, what its colour's taken down to at a point: item 527, the footing's foot dark with the ground's damp).
    (item 1009, the owner's 「請用 backing map 來做」 over the steps' wireframe: each stone's rounded edge four rings of faces, its crown a
    ladder of slivers across) `low`, a bmesh and its layers: the stone made again there as the game draws it, its rounding and its dome left
    to the normal map baked from this one (bake_normals): its outline, one ring in where its rounding ends (a chamfer, the outline `rnd`
    down), its top flat across that ring (at its dome's mean, tilted as it is), its sides. Each stone's picture fitted into one repeat of the
    granite (the dice as they were thrown), so the atlas never cuts a stone across"""
    fr, out = FR[face], Vector(gv(OUT[face]))
    poly = ccw2(poly)
    n = len(poly)
    ca, cb = sum(p[0] for p in poly) / n, sum(p[1] for p in poly) / n
    rad = max(math.hypot(p[0] - ca, p[1] - cb) for p in poly) or 1
    tilt = (RS.uniform(-0.003, 0.003), RS.uniform(-0.003, 0.003))
    base = crown - dome - 0.0006
    rs_ = [poly]
    for e in rings[1:]:
        r = inset2(poly, e)
        ok = len(r) == n and all((r[(i + 1) % n][0] - r[i][0]) * (poly[(i + 1) % n][0] - poly[i][0])
                                 + (r[(i + 1) % n][1] - r[i][1]) * (poly[(i + 1) % n][1] - poly[i][1]) > 1e-9 for i in range(n))
        if not ok:
            break
        rs_.append(r)
    info = {}

    def vert(a, b, h, ring):
        g = fr(a, b, h)
        v = bm.verts.new(gv(g))
        info[v] = (a, b, h, g, ring)
        return v
    ring_v = [[vert(a, b, base + dome * (1 - (math.hypot(a - ca, b - cb) / rad) ** 2) + tilt[0] * (a - ca) + tilt[1] * (b - cb) - drop2(rings[k], rnd), k)
               for a, b in r] for k, r in enumerate(rs_)]
    foot_v = [vert(a, b, crown - thick, 0) for a, b in poly]
    sides, tops = [], []
    for i in range(n):
        j = (i + 1) % n
        sides.append(bm.faces.new((foot_v[i], foot_v[j], ring_v[0][j], ring_v[0][i])))
        for k in range(len(rs_) - 1):
            tops.append(bm.faces.new((ring_v[k][i], ring_v[k][j], ring_v[k + 1][j], ring_v[k + 1][i])))
    tops += ladder_fill(bm, ring_v[-1])
    # (each point's place on its picture: the crown's middle laid flat from the face as it was; out from its innermost ring, over its
    # rounded edge and down its side to its foot, the picture carried on by the length of stone it goes over (item 548, the owner's 「這邊
    # 側面有點怪，需照著紋理」: laid flat from the face, the edge's steep rounding and the side took a sliver of the picture each, and its
    # grains were drawn out into streaks along every joint)
    K = len(rs_)
    flat = {}
    for i in range(n):
        ia, ib = rs_[K - 1][i]
        da, db = poly[i][0] - ia, poly[i][1] - ib
        ln = math.hypot(da, db)
        if ln < 1e-9:
            da, db = poly[i][0] - ca, poly[i][1] - cb
            ln = math.hypot(da, db) or 1.0
        da, db = da / ln, db / ln
        flat[ring_v[K - 1][i]] = (ia, ib)
        acc, prev = 0.0, ring_v[K - 1][i]
        for k in range(K - 2, -1, -1):
            v = ring_v[k][i]
            (pa, pb, ph), (qa, qb, qh) = info[v][:3], info[prev][:3]
            acc += math.sqrt((pa - qa) ** 2 + (pb - qb) ** 2 + (ph - qh) ** 2)
            flat[v] = (ia + da * acc, ib + db * acc)
            prev = v
        acc += abs(info[prev][2] - info[foot_v[i]][2])
        flat[foot_v[i]] = (ia + da * acc, ib + db * acc)
    # ---- (item 1009) the stone as the game draws it
    lo_ = None
    if low is not None:
        bl, Ll = low
        k_in = next((k for k in range(1, K) if rings[k] >= rnd), K - 1)
        ring_in, e_in = rs_[k_in], rings[k_in]
        linfo = {}

        def lvert(a, b, h, ring):
            g = fr(a, b, h)
            v = bl.verts.new(gv(g))
            linfo[v] = (a, b, h, g, ring)
            return v

        def plane(a, b):
            return base + dome * 0.5 + tilt[0] * (a - ca) + tilt[1] * (b - cb)
        lout = [lvert(a, b, plane(a, b) - drop2(0.0, rnd), 0) for a, b in poly]
        # (a stone too small for any ring in: its top flat to its outline, no chamfer)
        lin = [lvert(a, b, plane(a, b) - drop2(e_in, rnd), 1) for a, b in ring_in] if k_in > 0 else lout
        lfoot = [lvert(a, b, crown - thick, 0) for a, b in poly]
        ltop = ladder_fill(bl, lin)
        lch, lsd = [], []
        for i in range(n):
            j = (i + 1) % n
            if lin is not lout:
                lch.append(bl.faces.new((lout[i], lout[j], lin[j], lin[i])))
            lsd.append(bl.faces.new((lfoot[i], lfoot[j], lout[j], lout[i])))
        # (its picture as the stone's above: flat from the face across its top, carried on over the chamfer and down its side)
        lflat, slant, side = {}, [], []
        for i in range(n):
            ia, ib = ring_in[i]
            da, db = poly[i][0] - ia, poly[i][1] - ib
            ln = math.hypot(da, db)
            if ln < 1e-9:
                da, db = poly[i][0] - ca, poly[i][1] - cb
                ln = math.hypot(da, db) or 1.0
            da, db = da / ln, db / ln
            s1 = (lout[i].co - lin[i].co).length
            s2 = (lfoot[i].co - lout[i].co).length
            slant.append(s1)
            side.append(s2)
            lflat[lin[i]] = (ia, ib)
            lflat[lout[i]] = (ia + da * s1, ib + db * s1)
            lflat[lfoot[i]] = (ia + da * (s1 + s2), ib + db * (s1 + s2))
        lo_ = (bl, Ll, linfo, lin, lout, lfoot, ltop, lch, lsd, lflat, slant, side, ring_in)
    cen = Vector(gv(fr(ca, cb, crown - thick / 2)))
    # (the same two throws of the dice as ever, so every stone after it comes out as it did; each stone's picture now wholly within one
    # repeat of it (item 1009: crossing one, the atlas cut its faces there, lines straight across the stones in the wireframe))
    tile, r0, r1 = 0.65, RS.random(), RS.random()
    pts = list(flat.values()) + (list(lo_[9].values()) if lo_ else [])
    us, vs = [p[0] / tile for p in pts], [p[1] / tile for p in pts]
    su, sv = max(us) - min(us), max(vs) - min(vs)
    off = (r0 * (1 - su - 0.004) + 0.002 - min(us) if su < 0.996 else r0,
           r1 * (1 - sv - 0.004) + 0.002 - min(vs) if sv < 0.996 else r1)
    for f in sides + tops:
        f.normal_update()
        if f in tops:
            want = f.normal.dot(out) > 0
        else:
            c = f.calc_center_median() - cen
            c = c - out * c.dot(out)
            want = f.normal.dot(c) > 0
        if not want:
            f.normal_flip()
        f.material_index = 0
        f.smooth = True
        for lp in f.loops:
            a, b, h, g, ring = info[lp.vert]
            ua, ub = flat[lp.vert]
            lp[L["uv"]].uv = (ua / tile + off[0], ub / tile + off[1])
            # (up over its rounded edge and a little onto its face: further than when cushions lay over the edge (1, .85, .55, .3, .15))
            m = moss.at(*g) * (1.0, 0.95, 0.78, 0.5, 0.25)[min(ring, 4)]
            k = shade(*g) if shade else 1.0
            lp[L["col"]] = (*(tint[i_] * (1 - m * (1 - GREEN[i_])) * k for i_ in range(3)), 1.0)
    if lo_ is not None:
        bl, Ll, linfo, lin, lout, lfoot, ltop, lch, lsd, lflat, slant, side, ring_in = lo_
        # (its top flat, its edge with the chamfer hard; the chamfer and the side smooth round it; in the bake's picture (UVBake) its top
        # an island, the chamfer and the side unrolled round it another: a hard edge never runs through an island, so neither's colour
        # bleeds into the other's)
        for f in ltop + lch + lsd:
            f.normal_update()
            if f in lsd:
                c = f.calc_center_median() - cen
                c = c - out * c.dot(out)
                want = f.normal.dot(c) > 0
            else:
                want = f.normal.dot(out) > 0
            if not want:
                f.normal_flip()
            f.material_index = 0
            f.smooth = f not in ltop
        for i in range(n):
            e = bl.edges.get((lin[i], lin[(i + 1) % n]))
            if e is not None:
                e.smooth = False
        col_of = {}
        for i in range(n):
            col_of[lin[i]] = (i, 0.0)
            col_of[lout[i]] = (i, slant[i])
            col_of[lfoot[i]] = (i, slant[i] + LO_SIDE * side[i])
        per = [0.0]
        for i in range(n):
            j = (i + 1) % n
            per.append(per[-1] + math.hypot(poly[j][0] - poly[i][0], poly[j][1] - poly[i][1]))
        tset = set(ltop)
        for f in ltop + lch + lsd:
            ks = [col_of[lp.vert][0] for lp in f.loops]
            wrap = 0 in ks and (n - 1) in ks
            for lp in f.loops:
                v = lp.vert
                a, b, h, g, ring = linfo[v]
                ua, ub = lflat[v]
                lp[Ll["uv"]].uv = (ua / tile + off[0], ub / tile + off[1])
                if f in tset:
                    lp[Ll["bake"]].uv = (a, b)
                else:
                    i, d = col_of[v]
                    lp[Ll["bake"]].uv = (per[n] if (wrap and i == 0) else per[i], -d)
                m = moss.at(*g) * (1.0 if ring == 0 else LO_MOSS_IN)
                k = shade(*g) if shade else 1.0
                lp[Ll["col"]] = (*(tint[i_] * (1 - m * (1 - GREEN[i_])) * k for i_ in range(3)), 1.0)
        LO_TRIS[0] += (n - 2) + 2 * len(lch) + 2 * len(lsd)
    return len(sides) * 2 + sum(len(f.verts) - 2 for f in tops)


def lines_at(a0, a1, rep, step):
    """(item 1009) where a pebble-wash face's grid lines cross one of its axes: its two ends and every `step` of its picture's repeat `rep`
    between them (one within 1.5 cm of an end left out, unless it's a whole repeat's), so each cell lies within one repeat; `step` None: its
    two ends only"""
    if step is None:
        return [a0, a1]
    q = rep * step
    per = max(1, round(1 / step))
    out = [a0]
    k = math.floor(a0 / q + 1e-9) + 1
    while k * q < a1 - 1e-9:
        x = k * q
        if k % per == 0 or (x - a0 > 0.015 and a1 - x > 0.015):
            out.append(x)
        k += 1
    out.append(a1)
    return out


def mortar(bm, L, lo, hi, moss, tile=0.25, shows_only=None, shade=None, low=None):
    """the pebble-wash's block from lo to hi (the game's x, y, z), its faces' picture laid at world size; each face that shows a coarse grid
    (on its picture's quarter repeats, lines_at), its points greened where moss is (the joints there mossy), the back and the foot one quad (`shows_only`: the faces that show,
    by name (front, back, top, foot, right, left), where it's not a step's). (item 1009) `low`: made again there as it is, each face its own
    island in the bake's picture (UVBake), smaller than the stones' (MORT_K: it shows in the joints only, a face not shown a third of
    that); what's turned away from every camera left out"""
    (x0, y0, z0), (x1, y1, z1) = lo, hi
    mid = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    tris = 0
    # (each face: its fixed axis and value, its two axes across it, and whether it shows)
    for name_, ax, val, (ua, u0, u1), (va, v0, v1), shows in (("front", "z", z1, ("x", x0, x1), ("y", y0, y1), True), ("back", "z", z0, ("x", x0, x1), ("y", y0, y1), False),
                                                              ("top", "y", y1, ("x", x0, x1), ("z", z0, z1), True), ("foot", "y", y0, ("x", x0, x1), ("z", z0, z1), False),
                                                              ("right", "x", x1, ("z", z0, z1), ("y", y0, y1), True), ("left", "x", x0, ("z", z0, z1), ("y", y0, y1), True)):
        if shows_only is not None:
            shows = name_ in shows_only
        # (item 1009: its grid's lines on every quarter of the picture's repeat (they were every 6 cm from its edge), so no cell runs over
        # from one repeat into the next and the atlas cuts none of them (it had cut 236 faces into slivers, seen through the stones in the
        # wireframe). In `low`, a face turned toward the shop (its back) or down (its foot) is left out: its back is to every camera; one not
        # shown but turned out (the footing's face behind the band and the steps, its top under the genkan's stone, its side by the base) is
        # kept, a cell a whole repeat (it shows through the joints: left out, the band's joints showed the base's timber))
        out_ok = name_ not in ("back", "foot")
        grid = {False: (lines_at(u0, u1, tile, MORT_STEP if shows else None), lines_at(v0, v1, tile, MORT_STEP if shows else None)),
                True: (lines_at(u0, u1, tile, MORT_STEP if shows else 1.0), lines_at(v0, v1, tile, MORT_STEP if shows else 1.0))}
        out = Vector(gv(tuple((1.0 if k == ax else 0.0) * (1 if val > mid["xyz".index(ax)] else -1) for k in "xyz")))
        for tgt, Lx, baked in [(bm, L, False)] + ([(low[0], low[1], True)] if low is not None and out_ok else []):
            us_, vs_ = grid[baked]
            nu, nv = len(us_) - 1, len(vs_) - 1

            def at(i, j):
                g = {ax: val, ua: us_[i], va: vs_[j]}
                return (g["x"], g["y"], g["z"])
            vs = [[tgt.verts.new(gv(at(i, j))) for j in range(nv + 1)] for i in range(nu + 1)]
            for i in range(nu):
                for j in range(nv):
                    f = tgt.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
                    f.normal_update()
                    if f.normal.dot(out) < 0:
                        f.normal_flip()
                    f.material_index = 1
                    for lp in f.loops:
                        co = lp.vert.co
                        gx, gy, gz = co.x, co.z, -co.y
                        lp[Lx["uv"]].uv = {"z": (gx / tile, gy / tile), "y": (gx / tile, gz / tile), "x": (gz / tile, gy / tile)}[ax]
                        m = min(1.0, moss.at(gx, gy, gz) * 1.2) if shows else 0.0
                        sh = shade(gx, gy, gz) if shade and shows else 1.0
                        lp[Lx["col"]] = (*((1 - m * (1 - MOSS_TINT[k])) * sh for k in range(3)), 1.0)
                        if baked:
                            pu, pv = {"z": (gx, gy), "y": (gx, gz), "x": (gz, gy)}[ax]
                            kk = MORT_K if shows else MORT_K / 3
                            lp[Lx["bake"]].uv = (pu * kk, pv * kk)
                    if baked:
                        LO_TRIS[0] += 2
                    else:
                        tris += 2
    return tris


def cushion(bm, L, p0, p1, nf, nw, r, tone):
    """moss in a corner (its line from p0 to p1, the game's x, y, z), between a floor (its normal nf) and a wall (its normal nw): a cushion
    bulging out of the corner, rounder in its middle and thinning to its ends, lumpy, its crest wandering; its two ends closed (ladders)"""
    p0, p1, nf, nw = Vector(p0), Vector(p1), Vector(nf), Vector(nw)
    segs = max(4, int((p1 - p0).length / 0.014))
    rows = []
    for i in range(segs + 1):
        t = i / segs
        rr = r * (0.2 + 0.8 * math.sin(math.pi * t) ** 0.7) * RS.uniform(0.82, 1.18)
        c = p0 + (p1 - p0) * t
        row = []
        for k in range(5):
            th = (math.pi / 2) * k / 4
            q = rr * RS.uniform(0.78, 1.22) if 0 < k < 4 else rr
            row.append(bm.verts.new(gv(tuple(c + (nf * math.cos(th) + nw * math.sin(th)) * q))))
        rows.append(row)
    corner = [bm.verts.new(gv(tuple(p))) for p in (p0, p1)]
    faces = []
    for i in range(segs):
        for k in range(4):
            faces.append(bm.faces.new((rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k])))
    ends = ladder_fill(bm, [corner[0]] + rows[0]) + ladder_fill(bm, [corner[1]] + rows[-1][::-1])
    mid = Vector(gv(tuple((p0 + p1) / 2)))
    out = Vector(gv(tuple(nf + nw))).normalized()
    for f in faces + ends:
        f.normal_update()
        want = f.normal.dot(out) > -0.2 if f in faces else f.normal.dot(f.calc_center_median() - mid) > 0
        if not want:
            f.normal_flip()
        f.material_index = 2
        f.smooth = True
        for lp in f.loops:
            co = lp.vert.co
            gx, gy, gz = co.x, co.z, -co.y
            lp[L["uv"]].uv = (gx / 0.09, (gy + gz) / 0.09)
            lp[L["col"]] = (tone, tone, tone, 1.0)
    return sum(len(f.verts) - 2 for f in faces + ends)


def tint_of():
    """a stone's tint: none, as the genkan's floor inside the door (item 1272, the owner's 「把2替換成3」: the steps had the floor's paler four, a
    shade each way, each stone a little off the next, a pattern of their own beside the floor's stones, untinted in the game (item 443's find,
    item 563)). The die thrown still, as it was for the four, so every stone after it comes out as it did"""
    RS.integers(0, len(STEP_TINTS))
    return (1.0, 1.0, 1.0)


# (the pale four, as the points' colours take them (written as they're seen, the exporter making them linear): a hair warmer or cooler;
# none of them taken since item 1272, only how many they are, for the die)
STEP_TINTS = [(1.0, 1.0, 1.0), (1.0, 0.97, 0.92), (0.93, 0.95, 0.98), (0.96, 0.95, 0.94)]
# (the wall's stones, the footing's side (item 527): a wall's stones come from more than one block, so a little wider
# than the steps' (each one apart from the one laid before it): greys a shade and two deeper, a hair warmer and cooler (their hue as faint
# as the steps': the exporter takes them linear, and (1, 0.95, 0.88) came out a brick's orange); the night's light shows them apart, where
# the pale four all read as one grey and the courses as a brick wall's)
# (item 1078: as the plinth's tones now (guestbar/castleWall's TONES, item 1077): none deeper than 0.92, the damp's 0.83 and 0.90 gone)
WALL_TINTS = [(1.0, 1.0, 1.0), (1.0, 0.985, 0.96), (0.96, 0.97, 0.99), (0.95, 0.945, 0.94), (0.92, 0.92, 0.925), (0.98, 0.98, 0.975)]
_last_wall = [None]


def wall_tint():
    while True:
        t = WALL_TINTS[int(RS.integers(0, len(WALL_TINTS)))]
        if t is not _last_wall[0]:
            _last_wall[0] = t
            return t


def made(name, bm, bl):
    """(item 1009) a part's two meshes: as its stones were made (`name`_hi, its three materials: kept only to bake from, HIGH) and as the
    game draws them (`name`, the stones' and the pebble-wash's materials: the moss's has had no faces since item 626)"""
    me = bpy.data.meshes.new(name + "_hi")
    bm.to_mesh(me)
    bm.free()
    hi = bpy.data.objects.new(name + "_hi", me)
    bpy.context.collection.objects.link(hi)
    for m in STEP_M:
        hi.data.materials.append(m)
    HIGH[name] = hi
    ml = bpy.data.meshes.new(name)
    bl.to_mesh(ml)
    bl.free()
    o = bpy.data.objects.new(name, ml)
    bpy.context.collection.objects.link(o)
    for m in STEP_M[:2]:
        o.data.materials.append(m)
    ml.uv_layers.active = ml.uv_layers["UVMap"]
    ml.uv_layers["UVMap"].active_render = True
    parts.append(o)
    return o


def build_step(name):
    """one of the steps (or the band over them): its stones face by face, its pebble-wash block, its moss; one node, three materials"""
    W, H, D = SLABS[name]
    bm = bmesh.new()
    L = {"uv": bm.loops.layers.uv.new("UVMap"), "col": bm.loops.layers.color.new("Col")}
    bl = bmesh.new()
    low = (bl, {"uv": bl.loops.layers.uv.new("UVMap"), "bake": bl.loops.layers.uv.new("UVBake"), "col": bl.loops.layers.color.new("Col")})
    moss = Mossy(W)
    tris = {"stone": 0, "mortar": 0, "moss": 0}
    if name == "StoneStep0":
        # (the band: one face, its stones on edge, thin (the band's 1.2 cm): smaller rounding, its pebble-wash a plate behind them)
        moss.lines.append(((-W / 2 + 0.02, -H / 2 - 0.002, D / 2), (-W / 2 + 0.12, -H / 2 - 0.002, D / 2), 0.008))
        # (its stones as big as the steps' now (item 485): 0.15 apart they were a smaller paving than the treads below them)
        for poly in paving(-W / 2, W / 2, -H / 2, H / 2, 0.22):
            tris["stone"] += stone(bm, L, poly, "front", D / 2, tint_of(), moss, rnd=0.005, rings=(0.0, 0.0015, 0.003, 0.005, 0.016), dome=0.002, thick=0.0105, low=low)
        tris["mortar"] += mortar(bm, L, (-W / 2, -H / 2, -D / 2), (W / 2, H / 2, -D / 2 + 0.004), moss, low=low)
    else:
        upper = name == "StoneStep1"
        # (where the tread's back corner is: the band's face over the upper step, 1.15 cm in from the step's back; the upper step's riser
        # over the lower, 2 mm behind it; how high up its riser shows (the upper's lower half is behind the lower step))
        wall = -D / 2 + (0.0125 if upper else 0.0)
        r_lo = -0.006 if upper else -H / 2
        fy = H / 2 - 0.006
        # (the moss: cushions in the tread's back corner toward its ends, the lower step's along its foot by the street toward its ends,
        # each step's along the foot of its two ends)
        # (the street's paving 8 mm under a step's foot, measured)
        gnd = -H / 2 - 0.008
        UP, OUTZ, RX, LX = (0, 1, 0), (0, 0, 1), (1, 0, 0), (-1, 0, 0)
        if upper:
            cush = [((-W / 2 + 0.004, fy, wall), (-W / 2 + 0.24, fy, wall), UP, OUTZ, 0.016),
                    ((W / 2 - 0.18, fy, wall), (W / 2 - 0.004, fy, wall), UP, OUTZ, 0.014)]
        else:
            cush = [((-W / 2 + 0.004, fy, wall), (-W / 2 + 0.21, fy, wall), UP, OUTZ, 0.017),
                    ((W / 2 - 0.15, fy, wall), (W / 2 - 0.004, fy, wall), UP, OUTZ, 0.014),
                    ((-W / 2 + 0.43, fy, wall), (-W / 2 + 0.52, fy, wall), UP, OUTZ, 0.009),
                    # (along its foot by the street, against the riser's stones, toward its ends)
                    ((-W / 2 + 0.002, gnd, D / 2), (-W / 2 + 0.17, gnd, D / 2), UP, OUTZ, 0.015),
                    ((W / 2 - 0.25, gnd, D / 2), (W / 2 - 0.03, gnd, D / 2), UP, OUTZ, 0.012)]
        # (and at the foot of each end, along it, against its stones)
        cush += [((W / 2, gnd, -D / 2 + 0.02), (W / 2, gnd, D / 2 - 0.03), UP, RX, 0.013),
                 ((-W / 2, gnd, -D / 2 + 0.03), (-W / 2, gnd, D / 2 - 0.04), UP, LX, 0.012)]
        for p0, p1, nf, nw, r in cush:
            moss.lines.append((p0, p1, r))
        # (the tread: its stones flush to the ends and out over the riser at the nosing; as big as the genkan's inside (item 485, the owner's
        # 「石階的大小，光澤還差這麼一點；要順著紋路」: 0.17 apart they were half the size of the floor's beyond the door), each a stone of the step,
        # its face on the tread and on down the riser and the ends)
        tread = paving(-W / 2 - SJ, W / 2 + SJ, -D / 2, D / 2 + OVER + SJ, 0.24)
        tints = [tint_of() for _ in tread]
        for poly, tn in zip(tread, tints):
            tris["stone"] += stone(bm, L, poly, "top", H / 2, tn, moss, low=low)
        def edge_spans(axis, at, side):
            # (each tread stone's run along an edge of the tread: its vertices on that edge (within a mm), their extent on the other axis)
            out = []
            for poly, tn in zip(tread, tints):
                on = [p[1 - axis] for p in poly if abs(p[axis] - at) < 0.001]
                if len(on) >= 2:
                    out.append((min(on), max(on), tn))
            return sorted(out)
        # (the riser: one stone under each of the tread's at the nosing, its joints going on down from the tread's (they were laid apart, the
        # riser's stones a row of their own: the owner's red lines, the tread's joints to be followed down), the same stone's tint)
        r_hi = H / 2 - SK - 2 * SJ
        for a0, a1, tn in edge_spans(1, D / 2 + OVER, None):
            tris["stone"] += stone(bm, L, [(a0, r_lo + SJ), (a1, r_lo + SJ), (a1, r_hi), (a0, r_hi)], "front", D / 2, tn, moss, low=low)
        # (the ends likewise: a stone under each tread stone at that end, from the step's back to behind the riser's stones, from its foot to
        # under the tread's)
        z_hi = D / 2 - SK - 2 * SJ
        for face, ax in (("right", W / 2), ("left", -W / 2)):
            for z0, z1, tn in edge_spans(0, ax, None):
                z0, z1 = max(z0, -D / 2), min(z1, z_hi)
                if z1 - z0 < 0.02:
                    continue
                tris["stone"] += stone(bm, L, [(z0, -H / 2 + SJ), (z1, -H / 2 + SJ), (z1, r_hi), (z0, r_hi)], face, W / 2, tn, moss, low=low)
        # (the pebble-wash's block: where the stones are, a recess under their crowns; the upper step's lower front (behind the lower
        # step) flush)
        if upper:
            tris["mortar"] += mortar(bm, L, (-W / 2 + RECESS, -0.012, -D / 2), (W / 2 - RECESS, H / 2 - RECESS, D / 2 - RECESS), moss, low=low)
            tris["mortar"] += mortar(bm, L, (-W / 2 + RECESS, -H / 2, -D / 2), (W / 2 - RECESS, -0.010, D / 2 - 0.004), moss, low=low)
        else:
            tris["mortar"] += mortar(bm, L, (-W / 2 + RECESS, -H / 2, -D / 2), (W / 2 - RECESS, H / 2 - RECESS, D / 2 - RECESS), moss, low=low)
        # (item 626, the owner's 「青苔沒貼好」「青苔請用貼圖，而且面數這樣很浪費也不好看」: the cushions of moss in the corners are gone: out on
        # the street past the stones' feet some of them lay on the ground, some stood off it; the moss is the stones' and the joints' colour
        # where the cushions were, painted on (Mossy). Still made, and thrown away, so the dice come out as they did for every stone after)
        unmade(cush)
    o = made(name, bm, bl)
    print("STEP424", name, tris)
    return o


def unmade(cush):
    """(item 626) the cushions of moss made as they were, on a mesh thrown away: none drawn, the dice thrown as many times as before, so every
    stone after them comes out as it did (the steps the owner has looked over)"""
    junk = bmesh.new()
    Lj = {"uv": junk.loops.layers.uv.new("UVMap"), "col": junk.loops.layers.color.new("Col")}
    for p0, p1, nf, nw, r in cush:
        cushion(junk, Lj, p0, p1, nf, nw, r * 1.2, RS.uniform(0.85, 1.0))
    junk.free()


# (item 627) the footing's joints' lean: dice of their own, so the stones' own come out as they did
LEAN = np.random.default_rng(627)


def runs(D, avoid, lo=0.2, hi=0.32):
    """a course's stones' runs along a face D long (item 496), from its front (the steps' corner) back: each `lo` to `hi` long, its joints
    kept 5 cm off `avoid`'s (the course next to it: staggered), the last one to the back rather than a sliver"""
    out, z = [], D / 2
    while z > -D / 2 + 1e-6:
        for _ in range(30):
            nz = z - RS.uniform(lo, hi)
            if nz + D / 2 < 0.13:
                nz = -D / 2
            if nz <= -D / 2 + 1e-6 or all(abs(nz - a) > 0.05 for a in avoid):
                break
        out.append((max(nz, -D / 2), z))
        z = nz
    return out


def inset_runs(course, D):
    """each run half a joint in from its neighbours, flush at the face's two ends"""
    return [(a0 + (SJ if a0 > -D / 2 + 1e-6 else 0.0), a1 - (SJ if a1 < D / 2 - 1e-6 else 0.0)) for a0, a1 in course]


def build_foot():
    """the genkan's footing (item 496, the owner's 「這一片沒同步上」: its side by the steps was still item 404's courses' picture, small
    stones in dark joints, beside the steps made over in item 485): that side (its right, the street's corner; its left's against the shop's
    base) in the steps' own stones, as big (0.24 apart), as domed, in the same pebble-wash; in two courses, the lower as high as the upper
    step beside it (its joint level with the upper tread, as the upper step's end stones are that high), the upper as high as the band over
    the steps. Weathered as the steps are (item 527, the owner's 「這邊還未做處理」: beside the steps' moss it stood bare, its moss one 34 cm
    cushion at the steps' corner, its stones all of a length, a brick wall's courses): moss along its whole foot in clumps as the steps' is
    along theirs (the most by the steps' corner and in the far corner against the shop's base, two smaller between), its lowest stones'
    edges and the joints at their feet a little green all along (the ground's damp) and more over the clumps, the moss creeping a little way
    up the upright joints there; the lower course's stones longer (0.26 to 0.42, a tall course's) than the upper's (0.17 to 0.32). Its
    front (behind the band and the steps), its top (under the genkan's stone), its back and its left the pebble-wash's block, plain. One
    node, the steps' three materials."""
    W, H, D = SLABS["StoneFoot"]
    bm = bmesh.new()
    L = {"uv": bm.loops.layers.uv.new("UVMap"), "col": bm.loops.layers.color.new("Col")}
    bl = bmesh.new()
    low = (bl, {"uv": bl.loops.layers.uv.new("UVMap"), "bake": bl.loops.layers.uv.new("UVBake"), "col": bl.loops.layers.color.new("Col")})
    # (no greening toward its sides as a step's ends have: its moss lines only)
    moss = Mossy(W * 8)
    tris = {"stone": 0, "mortar": 0, "moss": 0}
    gnd, rise = -H / 2 - 0.008, H / 3
    X, UP, RX = W / 2, (0, 1, 0), (1, 0, 0)
    # (the clumps along its foot: from, to (along it, its back -D/2 to the steps' corner D/2) and how thick)
    def j():
        return RS.uniform(-0.025, 0.025)
    clumps = [(D / 2 - 0.36 + j(), D / 2 - 0.004, 0.014), (0.03 + j(), 0.19 + j(), 0.010), (-0.33 + j(), -0.20 + j(), 0.009),
              (-D / 2 + 0.004, -D / 2 + 0.24 + j(), 0.013)]
    cush = [((X, gnd, z0), (X, gnd, z1), UP, RX, r) for z0, z1, r in clumps]
    for p0, p1, nf, nw, r in cush:
        moss.lines.append((p0, p1, r))
    # (all along its foot the ground's damp: half a cushion's green, fading out 5 cm up)
    moss.lines.append(((X, gnd, -D / 2), (X, gnd, D / 2), 0.0, 0.5))
    # (cut stones in courses, as the steps' risers and ends are (a stone of a rectangle each, their joints upright), not crazy paving: its
    # joints slanted every way read as a wall of rubble beside the steps' upright joints)
    upper = runs(D, [], 0.17, 0.32)
    lower = runs(D, [a0 for a0, _ in upper], 0.26, 0.42)
    # (over a clump, the moss up the lower course's upright joints a little way, 7 to 12 cm)
    for a0, _ in lower:
        if a0 > -D / 2 + 1e-6 and any(z0 - 0.03 <= a0 <= z1 + 0.03 for z0, z1, _ in clumps):
            moss.lines.append(((X, gnd, a0), (X, gnd + RS.uniform(0.07, 0.12), a0), 0.002, 0.75))
    # (the ground's damp darkening its foot: a fifth darker at the ground, gone 12 cm up; the dark the night's light shows, as moss alone
    # doesn't: it reads as the ground's at night)
    def damp(x, y, z):
        t = min(1.0, max(0.0, (y - gnd) / 0.12))
        return 0.95 + 0.05 * t * t * (3 - 2 * t)
    # (item 627, the owner's 「石梯側面太方正，應該會有些斜面，可參考旁邊其它石階」 with two of the upper course's joints drawn slanting: each
    # upright joint a little off upright, this way or that (the upper course's more, 2 to 5 cm over its height; the lower's 1 to 3.5), so
    # its stones are cut stones of a wall, not a grid of boxes; the face's two ends upright; each stone's edges rounded off as ever)
    for (y0, y1), course, (s_lo, s_hi) in (((-H / 2 + 2 * rise, H / 2), upper, (0.02, 0.05)), ((-H / 2, -H / 2 + 2 * rise), lower, (0.01, 0.035))):
        lean = {round(a0, 6): LEAN.uniform(s_lo, s_hi) * (1 if LEAN.random() < 0.5 else -1) for a0, _ in course if a0 > -D / 2 + 1e-6}

        def at(a, y, inward, y0=y0, y1=y1, lean=lean):
            if abs(a + D / 2) < 1e-6 or abs(a - D / 2) < 1e-6:
                return a
            return a + lean.get(round(a, 6), 0.0) * ((y - y0) / (y1 - y0) - 0.5) + inward * SJ
        for a0, a1 in course:
            poly = [(at(a0, y0 + SJ, 1), y0 + SJ), (at(a1, y0 + SJ, -1), y0 + SJ), (at(a1, y1 - SJ, -1), y1 - SJ), (at(a0, y1 - SJ, 1), y1 - SJ)]
            tris["stone"] += stone(bm, L, poly, "right", W / 2, wall_tint(), moss, shade=damp, low=low)
    tris["mortar"] += mortar(bm, L, (-W / 2, -H / 2, -D / 2), (W / 2 - RECESS, H / 2, D / 2), moss, shows_only=("right",), shade=damp, low=low)
    # (item 626: its cushions of moss along its foot gone, the moss painted on where they were (Mossy); thrown away as the steps' are)
    unmade(cush)
    o = made("StoneFoot", bm, bl)
    print("STEP424", "StoneFoot", tris)
    return o


s1 = build_step("StoneStep1")
s2 = build_step("StoneStep2")
s0 = build_step("StoneStep0")

sf = build_foot()


# ---- (item 774, the owner's 「石階梯部份應該可以用烘焙的」; docs/BAKING.md stage A) the light from all round that can't reach into the
# joints, a stone's foot in its pebble-wash, a step's back corner against the riser or the band over it, its foot on the street, baked into
# the stones' and the pebble-wash's point colours (they carry each stone's tint and its moss already: nothing more to load or draw). Never the
# lamps' own light (they go on and off, the day turns): an occlusion only, at most four tenths off (the pipeline's floor, AO_FLOOR, as the
# colour's seen). Each corner's share of the sky round it (cosine weighted, AO_RAYS rays) not met within AO_REACH by the steps as they stand
# in the game (each part at its place there in StoneStep1's frame, tests/e2e/_stepsplace774.mjs) or the street's paving under them, what's
# met near counting for more than what's met far. Since item 1272 into the footing's side only (onto): the steps' none, as the genkan's floor
# has none; they're still there to darken the footing's side as before
AO_REACH, AO_RAYS, AO_FLOOR = 0.06, 96, 0.6
# (each part's middle from the upper step's as the game lays them (floors.tsx's steps): the band 1.5 to 13.5 mm out from the footing's face,
# the upper step 2 mm to GO + 2 mm, the lower one GO + 2 mm further, the footing behind the face)
AO_PLACE = {"StoneStep0": (0, 0.1688, 0.0075 - (0.002 + GO / 2)), "StoneStep1": (0, 0, 0), "StoneStep2": (0, -0.0562, GO + 0.002),
            "StoneFoot": (0, 0.0562, -1.3155 / 2 - (0.002 + GO / 2))}
AO_GROUND = -0.1204          # the street's paving under the lower step, in StoneStep1's frame (its foot 8 mm over it, as measured)


def bake_occlusion(objs, onto):
    """the light from all round that can't reach onto's corners, objs (and the street) laid as in the game over them"""
    verts, polys = [], []
    for o in objs:
        off = P(*AO_PLACE[o.name.removesuffix("_hi")])
        base = len(verts)
        verts += [v.co + off for v in o.data.vertices]
        polys += [[base + i for i in pl.vertices] for pl in o.data.polygons]
    g = len(verts)
    verts += [P(-3, AO_GROUND, -3), P(3, AO_GROUND, -3), P(3, AO_GROUND, 3), P(-3, AO_GROUND, 3)]
    polys.append([g, g + 1, g + 2, g + 3])
    tree = BVHTree.FromPolygons(verts, polys)
    ga = math.pi * (3 - math.sqrt(5))
    dirs = [(math.sqrt((i + 0.5) / AO_RAYS) * math.cos(i * ga), math.sqrt((i + 0.5) / AO_RAYS) * math.sin(i * ga), math.sqrt(1 - (i + 0.5) / AO_RAYS))
            for i in range(AO_RAYS)]
    for o in onto:
        me = o.data
        off = P(*AO_PLACE[o.name.removesuffix("_hi")])
        cn = me.corner_normals
        col = me.color_attributes["Col"]
        seen, ks = {}, []
        for li, lp in enumerate(me.loops):
            n = Vector(cn[li].vector).normalized()
            key = (lp.vertex_index, round(n.x, 3), round(n.y, 3), round(n.z, 3))
            if key not in seen:
                at = me.vertices[lp.vertex_index].co + off + n * 0.0004
                t = n.orthogonal().normalized()
                b = n.cross(t)
                occ = 0.0
                for dx, dy, dz in dirs:
                    hit = tree.ray_cast(at, t * dx + b * dy + n * dz, AO_REACH)
                    if hit[0] is not None:
                        occ += 1 - hit[3] / AO_REACH
                seen[key] = AO_FLOOR + (1 - AO_FLOOR) * (1 - occ / AO_RAYS)
            k = seen[key]
            ks.append(k)
            c = col.data[li].color_srgb
            col.data[li].color_srgb = (c[0] * k, c[1] * k, c[2] * k, c[3])
        ks.sort()
        print("STEP_AO", o.name, "corners", len(ks), "points", len(seen), "least", round(ks[0], 3), "a tenth under", round(ks[len(ks) // 10], 3),
              "middle", round(ks[len(ks) // 2], 3))


# ---- (item 1041, the owner's 「玄關石梯這還是沒用烘焙+減面，像地基石階那樣」: item 1009 had each stone made over low (its outline, a
# chamfer, a flat top) and its rounding baked to normals, each part still its stones and its pebble-wash, 1,156 faces; the stone plinth beside
# the steps (guestbar/castleWall) a few faces, its stones, joints and moss in its pictures) each part one plain slab of the faces that show,
# everything of its stones baked onto them from the stones as they're made: their colour (the granite and the pebble-wash's pictures, times
# each stone's tint and moss and the light from all round that can't reach it, in their points) and their normals (each stone's rounding,
# dome and tilt, the granite's grain, the pebbles; the pictures' normals as strong as the game drew them, 0.8 and 1), into one page each,
# BAKE_W square, every face its own place at as many texels a unit. The occlusion first, into the stones' own points (bake_occlusion: the
# parts laid as in the game, the street under them), the colours taking it in as they're baked. Cycles on the processor, selected to active
# (item 1272: the occlusion into the footing's side's stones only; the steps' untinted, unshaded, as the genkan's floor)
bake_occlusion([HIGH[o.name] for o in (s1, s2, s0, sf)], [HIGH[sf.name]])
BAKE_W = 2048
# (which faces of each slab show: the band's face, its top (its 1.2 cm seen from over it: left out, the shop's base showed through there,
# a brown line under the door) and its ends; each step's tread, its riser and its two ends; the footing's side by the steps (its front's
# behind the band and the steps; its top under the genkan's stone but a strip at its front, the genkan's stone set back from it (left out,
# the shop's base showed through there, a brown line under the door: TOP_STRIP of it); its back and its other side against the shop's base)
SHOWS = {"StoneStep0": ("front", "top", "left", "right"), "StoneStep1": ("top", "front", "left", "right"), "StoneStep2": ("top", "front", "left", "right"),
         "StoneFoot": ("right", "front", "topFront")}
TOP_STRIP = 0.03
# (a face that shows only a sliver: its share of the page a quarter of its size's, the rest's texels the more)
FACE_K = {("StoneFoot", "front"): 0.25}
# (the upper step's riser from just under where the lower step's tread comes (its stones begin 6 mm under its middle, build_step's r_lo): what
# shows of it; the rest is behind the lower step)
RISER_FROM = {"StoneStep1": -0.006 - 0.004}
# (the bake's reach: its rays from a slab's face pushed out to over the stones' crowns and in to the pebble-wash in their joints, RECESS under
# them, and the stones' feet)
CAGE, REACH = 0.012, 0.045


def slab_faces(name):
    """a slab's faces that show, each a quad in its own frame (x across, y up, z out to the street), counter-clockwise seen from outside:
    its corners and which way it faces"""
    W, H, D = SLABS[name]
    y0 = RISER_FROM.get(name, -H / 2)
    quads = {
        "top": ([(-W / 2, H / 2, D / 2), (W / 2, H / 2, D / 2), (W / 2, H / 2, -D / 2), (-W / 2, H / 2, -D / 2)], (0, 1, 0)),
        "front": ([(-W / 2, y0, D / 2), (W / 2, y0, D / 2), (W / 2, H / 2, D / 2), (-W / 2, H / 2, D / 2)], (0, 0, 1)),
        "left": ([(-W / 2, -H / 2, -D / 2), (-W / 2, -H / 2, D / 2), (-W / 2, H / 2, D / 2), (-W / 2, H / 2, -D / 2)], (-1, 0, 0)),
        "right": ([(W / 2, -H / 2, D / 2), (W / 2, -H / 2, -D / 2), (W / 2, H / 2, -D / 2), (W / 2, H / 2, D / 2)], (1, 0, 0)),
        "topFront": ([(-W / 2, H / 2, D / 2), (W / 2, H / 2, D / 2), (W / 2, H / 2, D / 2 - TOP_STRIP), (-W / 2, H / 2, D / 2 - TOP_STRIP)], (0, 1, 0)),
    }
    return [(*quads[f], FACE_K.get((name, f), 1.0)) for f in SHOWS[name]]


def slab_low(o, mat):
    """the part as the game draws it now: its slab's faces that show, each its own island in UVMap (across it and up it, in its own size, so
    every face as many texels a unit once they're packed), one material"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    for pts, n, k in slab_faces(o.name):
        f = bm.faces.new([bm.verts.new(P(*q)) for q in pts])
        f.normal_update()
        if f.normal.dot(P(*n)) < 0:
            f.normal_flip()
        a, b, d = Vector(pts[0]), Vector(pts[1]), Vector(pts[3])
        ua, va = (b - a).normalized(), (d - a).normalized()
        for lp in f.loops:
            c = lp.vert.co
            g = Vector((c.x, c.z, -c.y))
            lp[uvl].uv = ((g - a).dot(ua) * k, (g - a).dot(va) * k)
    old = o.data
    me = bpy.data.meshes.new(o.name + "_slab")
    bm.to_mesh(me)
    bm.free()
    o.data = me
    bpy.data.meshes.remove(old)
    me.name = o.name
    me.materials.append(mat)
    return o


def colour_by_points(m):
    """a made stone's material, its picture times its points' colours (each stone's tint and moss, the occlusion): what's baked as its colour
    (the game multiplied them itself, so the material had the picture alone)"""
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    ca = nt.nodes.new("ShaderNodeVertexColor")
    ca.layer_name = "Col"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    links = list(bsdf.inputs["Base Color"].links)
    if links:
        nt.links.new(links[0].from_socket, mix.inputs[6])
    else:
        mix.inputs[6].default_value = bsdf.inputs["Base Color"].default_value
    nt.links.new(ca.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])


def bake_slabs(los):
    """the parts' slabs, their faces packed into one page, the made stones' colour and normals baked onto them; the material wired to them"""
    col = bpy.data.images.new("StepBakedColour", BAKE_W, BAKE_W)
    nrm = bpy.data.images.new("StepBakedNormal", BAKE_W, BAKE_W)
    nrm.colorspace_settings.name = "Non-Color"
    nrm.generated_color = (0.5, 0.5, 1.0, 1.0)
    m = pbr("StepBaked", (1, 1, 1), rough=0.8)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexImage")
    tc.image = col
    tn = nt.nodes.new("ShaderNodeTexImage")
    tn.image = nrm
    nt.nodes.active = tc
    for o in los:
        slab_low(o, m)
    # (every face its own place, BAKE_GAP pixels apart, sizes kept to each other; the active picture square, so none is squashed)
    bpy.ops.object.select_all(action="DESELECT")
    for o in los:
        o.select_set(True)
    bpy.context.view_layer.objects.active = los[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.context.scene.tool_settings.use_uv_select_sync = True
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(udim_source="CLOSEST_UDIM", rotate=True, scale=True, margin_method="FRACTION", margin=12 / BAKE_W, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    fill, dens = 0.0, []
    for o in los:
        uv = o.data.uv_layers["UVMap"].data
        for pl in o.data.polygons:
            pts = [uv[li].uv for li in pl.loop_indices]
            a = sum(abs((pts[k][0] - pts[0][0]) * (pts[k + 1][1] - pts[0][1]) - (pts[k + 1][0] - pts[0][0]) * (pts[k][1] - pts[0][1])) / 2 for k in range(1, len(pts) - 1))
            fill += a
            dens.append(math.sqrt(a * BAKE_W * BAKE_W / max(pl.area, 1e-9)))
    print("STEP_SLAB_UV", "fill", round(fill, 3), "px a unit", round(min(dens)), "to", round(max(dens)))
    # (the made stones' materials: their colour times their points'; their normal maps as strong as the game drew them, item 485)
    for sm in STEP_M:
        colour_by_points(sm)
        for nd in sm.node_tree.nodes:
            if nd.type == "NORMAL_MAP":
                nd.inputs["Strength"].default_value = {"StepStone": 0.8, "StepPebble": 1.0}.get(sm.name, 1.0)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.render.bake.use_pass_direct = False
    sc.render.bake.use_pass_indirect = False
    sc.render.bake.use_pass_color = True
    for kind, node, samples in (("DIFFUSE", tc, 4), ("NORMAL", tn, 8)):
        nt.nodes.active = node
        sc.cycles.samples = samples
        for o in los:
            bpy.ops.object.select_all(action="DESELECT")
            HIGH[o.name].select_set(True)
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            if kind == "DIFFUSE":
                bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_selected_to_active=True, cage_extrusion=CAGE,
                                    max_ray_distance=REACH, margin=4, use_clear=False)
            else:
                bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", use_selected_to_active=True, cage_extrusion=CAGE,
                                    max_ray_distance=REACH, margin=4, use_clear=False)
    a = np.array(col.pixels[:], np.float32).reshape(BAKE_W, BAKE_W, 4)
    b = np.array(nrm.pixels[:], np.float32).reshape(BAKE_W, BAKE_W, 4)
    lit = a[..., :3].max(axis=2) > 1 / 255
    tilt = np.abs(b[..., 0] - 0.5) + np.abs(b[..., 1] - 0.5)
    print("STEP_SLAB_BAKE", "colour written", round(float(lit.mean()), 3), "mean", [round(float(a[..., k][lit].mean()), 3) for k in range(3)],
          "normals tilted over 20 degrees", round(float((tilt > 0.17).mean()), 4))
    col.pack()
    nrm.pack()
    # (the slab's material: its colour and its normals the bake's, through UVMap)
    bsdf = nt.nodes["Principled BSDF"]
    nt.links.new(tc.outputs["Color"], bsdf.inputs["Base Color"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nm.uv_map = "UVMap"
    nm.inputs["Strength"].default_value = 1.0
    nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return m


LOWS = [s1, s2, s0, sf]
STEP_BAKED = bake_slabs(LOWS)
for _h in list(HIGH.values()):
    bpy.data.objects.remove(_h, do_unlink=True)
print("STEP_LOW", "tris as made", LO_TRIS[0], "as drawn", sum(len(p.vertices) - 2 for o in LOWS for p in o.data.polygons))
s2.location = P(0, 0, 0.5)   # (apart in the file; the game sets each where it stands)
s0.location = P(0, 0, -0.5)
sf.location = P(4, 0, 0)
root = bpy.data.objects.new("StoneSteps", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
print("STEPS_TRIS", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons))
if PREVIEW:
    target = P(0, 0, 0.25)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.6, 0.5, 1.4)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.location = P(1, 2, 2)
    lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.4, 0.4, 0.4)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "stoneSteps.glb"),
            os.path.join(PROJECT, "blender", "stonesteps.blend"), PREVIEW)
print("STEPS_DONE")
