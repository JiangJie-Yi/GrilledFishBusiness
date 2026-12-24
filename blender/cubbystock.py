"""What's kept in the cook's table's two cupboards (cubbyStock.glb), which are fridges (the owner's: under-counter fridges, a cold white
lining inside, what's kept cold kept there): no plates or bowls (those are all on the dish racks), nor anything that keeps at room temperature.
"StockRight" for the right-hand fridge (1.15 across now, as wide as the left-hand one, the owner's; a shelf over its outer, right-hand half,
its other half by the cook's notch the whole height for the soy sauce and the seasonings): two big 1.8-litre bottles (一升瓶) of soy sauce
(the second was mirin: the shop has none in stock), a tub of miso under its lid and two tins of condensed milk by the notch; under the shelf the glazed jar of tare for basting; on the
shelf a box of wasabi, a jar of yuzu kosho and a basket of lemons. "StockLeft" for the left-hand one (1.15 across, a shelf the whole way): what's
grilled that keeps cold, as it is before it's put on its rods (item 1665). On its floor a crate of daikon and carrots, a crate of shiitake and king
oysters, a basket of shishito and one of okra, leeks and asparagus tied in bundles; on its shelf steel trays of chicken, pork belly, sausages,
blood cake, rice cakes, tofu and pickled radishes (item 1896: two plates of rice balls stood where the last two are: nobody keeps those cold).

What's in the left-hand one and the lemons are blender/foodlarder.py's (items 1824 and 1831, the owner's 「燒烤出來的食物看起來太虛、小小的」: they
were plain-coloured lathes and boxes, a leek three centimetres round and shorter than a real one's hand, five mushrooms standing in a row), as big
as they are on the fire, one mesh a shape however many of it there are, let fall into what holds them one after another (blender/fall.py): the
first so many of them, whatever the stock, lie as they would if the rest had never been put in. The low ones stand at the front, the heaps behind.

Each in its cupboard's own frame, in the room's units: y up from the cupboard's floor, x along the table, +z toward the doors, the middle
of its floor at the origin.

Run:
    blender -b --factory-startup --python blender/cubbystock.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403
import foodlarder  # noqa: E402
from fall import Fall, any_way, fence, heap, lay  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None
seed(5)


def P(x, y, z):
    return Vector((x, -z, y))


def lin(hexs):
    c = [int(hexs[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return np.array([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], np.float32)


bpy.ops.wm.read_factory_settings(use_empty=True)


def label_tex(name, ground, block, ink):
    """a printed paper label: its ground, a coloured block in its middle with brush strokes of a name down it, fine lines above and below"""
    W, H = 256, 128
    img = np.zeros((H, W, 3), np.float32) + lin(ground)
    img[:, :] *= (0.94 + 0.06 * fbm(128, 4, 4)[np.ix_(np.arange(H) % 128, np.arange(W) % 128)])[..., None]
    # (its block at a quarter turn round from the seam: facing the cupboard's doors as the bottle stands)
    x0, x1, y0, y1 = 160, 224, 14, 114
    img[y0:y1, x0:x1] = lin(block)
    for k in range(4):
        cx = 176 + (k % 2) * 30
        cy = 30 + k * 20
        img[cy:cy + 12, cx:cx + 4] = lin(ink)
        img[cy + 4:cy + 7, cx - 6:cx + 10] = lin(ink)
    for y in (8, 119):
        img[y:y + 2, 6:W - 6] = lin(block)
    return image(name, img)


def kraft_tex(name, band=None, mark=None):
    """corrugated board: kraft brown, faintly mottled, a printed band and a mark on it"""
    S = 128
    u, v = grid01(S)
    col = mix(lin("#9a7448"), lin("#c09a66"), fbm(S, 5, 5))
    if band:
        col = mix(col, lin(band), smooth(0.0, 0.02, 0.09 - np.abs(v - 0.62)))
    if mark:
        m = (np.abs(u - 0.5) < 0.12) & (np.abs(v - 0.62) < 0.06)
        col[m] = lin(mark)
    return image(name, col)


M = {
    "soyGlass": pbr("StockSoyGlass", tuple(lin("#2a140a")), rough=0.15),
    "soyLabel": pbr("StockSoyLabel", (1, 1, 1), tex=label_tex("StockSoyLabelTex", "#f1e8d2", "#b8322a", "#1c1410"), rough=0.6),
    "cap": pbr("StockCap", tuple(lin("#c9a64e")), rough=0.35, metal=0.6),
    "jar": pbr("StockPickleJar", tuple(lin("#7a4a2a")), rough=0.25),
    "jarLip": pbr("StockPickleJarLip", tuple(lin("#c9a476")), rough=0.5),
    "lid": pbr("StockLidWood", tuple(lin("#b0844e")), rough=0.7),
    "stone": pbr("StockStone", tuple(lin("#6c6a66")), rough=0.9),
    "cloth": pbr("StockCloth", tuple(lin("#f2f0ea")), rough=0.95),
    "indigo": pbr("StockClothIndigo", tuple(lin("#2c3e66")), rough=0.95),
    "cedar": pbr("StockCedar", tuple(lin("#c49a62")), rough=0.7),
    "saltMark": pbr("StockSaltMark", tuple(lin("#b8322a")), rough=0.6),
    "kraft": pbr("StockKraft", (1, 1, 1), tex=kraft_tex("StockKraftTex", band="#b8322a"), rough=0.9),
    "coalBox": pbr("StockCoalBox", (1, 1, 1), tex=kraft_tex("StockCoalBoxTex", band="#1c1a18", mark="#f2efe6"), rough=0.9),
    "iron": pbr("StockIron", tuple(lin("#3c3c40")), rough=0.5, metal=0.8),
    "steel": pbr("StockSteel", tuple(lin("#b8bcc2")), rough=0.3, metal=1.0),
    "foilBox": pbr("StockFoilBox", tuple(lin("#3a6ab0")), rough=0.6),
    "foilEnd": pbr("StockFoilEnd", tuple(lin("#e8eaee")), rough=0.25, metal=1.0),
    "spiceW": pbr("StockSpiceSesame", tuple(lin("#efe4c8")), rough=0.8),
    "spiceR": pbr("StockSpiceChili", tuple(lin("#b8322a")), rough=0.8),
    "spiceB": pbr("StockSpiceBonito", tuple(lin("#a8784a")), rough=0.8),
    "glass": pbr("StockJarGlass", tuple(lin("#dfe8ea")), rough=0.1),
    "oilTin": pbr("StockOilTin", tuple(lin("#d8b24a")), rough=0.35, metal=0.7),
    "misoTub": pbr("StockMisoTub", tuple(lin("#c8a46a")), rough=0.6),
    "misoHoop": pbr("StockMisoHoop", tuple(lin("#2c3e66")), rough=0.6),
    "misoLid": pbr("StockMisoLid", tuple(lin("#a8784a")), rough=0.7),
    "milkTin": pbr("StockMilkTin", (1, 1, 1), tex=label_tex("StockMilkLabelTex", "#f4f1e6", "#2a6ab0", "#f4f1e6"), rough=0.4),
    "tinEnd": pbr("StockTinEnd", tuple(lin("#c8ccd2")), rough=0.3, metal=0.9),
    "wasabiBox": pbr("StockWasabiBox", tuple(lin("#5f9a3a")), rough=0.6),
    "wasabiBand": pbr("StockWasabiBand", tuple(lin("#f2efe6")), rough=0.6),
    "yuzu": pbr("StockYuzuPaste", tuple(lin("#a8b83a")), rough=0.7),
}
groups = {"right": [], "left": []}
cur = "right"


def add(o):
    groups[cur].append(o)
    return o


def box(name, x0, x1, y0, y1, z0, z1, mat, bev=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = active()
    o.scale = (x1 - x0, z1 - z0, y1 - y0)
    apply_scale(o)
    if bev:
        # (one step round each edge, not two: at a few centimetres across, behind the cupboard's glass, the second step doesn't show, and a
        # cube of meat was 108 triangles, 44 now (item 25); outlined as well, that's twice over)
        b = bevel(o, bev, 1)
        b.limit_method = "NONE"
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=b.name)
    finish(o, name, M[mat], smooth_shade=bool(bev))
    return add(o)


def lathe(name, prof, mat_of, at, seg=16, uv_v=False):
    """a turned shape (radius, height pairs from its foot up), each band its own material; its own cylindrical UVs if uv_v"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    rings = []
    for (r, y) in prof:
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), y)) for k in range(seg)] if r > 1e-5 else [bm.verts.new((0, 0, y))])
    mats = []
    h0, h1 = prof[0][1], prof[-1][1]
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]
        mn = mat_of(i)
        if mn not in mats:
            mats.append(mn)
        # (a point on the axis: the ring beside it closed across in a ladder instead, not a fan into the middle)
        if len(a) == 1 or len(b) == 1:
            ring, ii = (b, i + 1) if len(a) == 1 else (a, i)
            bm.verts.remove((a if len(a) == 1 else b)[0])
            for f in ladder_fill(bm, ring if len(a) == 1 else ring[::-1]):
                f.material_index = mats.index(mn)
                for loop in f.loops:
                    co = loop.vert.co
                    loop[uvl].uv = (0.5 + co.x * 4, (prof[ii][1] - h0) / (h1 - h0 + 1e-6))
            continue
        for k in range(seg):
            k2 = (k + 1) % seg
            f = bm.faces.new((a[k], b[k], b[k2], a[k2]))
            ks = [(k, i), (k, i + 1), (k + 1, i + 1), (k + 1, i)]
            f.material_index = mats.index(mn)
            for loop, (kk, ii) in zip(f.loops, ks):
                loop[uvl].uv = (kk / seg, (prof[ii][1] - h0) / (h1 - h0 + 1e-6))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for mn in mats:
        o.data.materials.append(M[mn])
    for p in o.data.polygons:
        p.use_smooth = True
    o.location = P(*at)
    return add(o)


def blob(name, x, y, z, sx, sy, sz, mat, seg=10, rings=7):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1, location=P(x, y, z))
    o = active()
    o.scale = (sx, sz, sy)
    apply_scale(o)
    finish(o, name, M[mat])
    return add(o)


def rod(name, a, b, r, mat, sides=5):
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=r, depth=d.length, location=P(*((a + b) / 2)))
    o = active()
    o.rotation_euler = Vector((d.x, -d.z, d.y)).to_track_quat("Z", "Y").to_euler()
    finish(o, name, M[mat], smooth_shade=False)
    return add(o)


# ===================== what falls into its place =====================
FOOD = foodlarder.harvest()
SH = 0.3                                # (the shelf's top)
UNDER, OVER = 0.272, SH + 0.228         # (how high what's on the floor and what's on the shelf may come: clear of the rack, of the lining over it)


def stand(name, kind, x, y, z, turn=0.0, size=1.0):
    """one of the larder's things (a crate, a basket, a plate) where it stands"""
    o = bpy.data.objects.new(name, FOOD[kind])
    bpy.context.collection.objects.link(o)
    o.matrix_world = Matrix.Translation(P(x, y, z)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(size, 4)
    return add(o)


def tray(name, x0, x1, z0, z1, high=0.045):
    """a steel tray (バット) on the shelf: its walls drawn out a little to a lip folded over, its corners round, its sides and its floor cut up
    evenly (no long thin triangles)"""
    cx, cz, w, d = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    nx, nz = max(2, round((x1 - x0) / 0.15)), max(2, round((z1 - z0) / 0.15))
    corners = ((1, 1), (-1, 1), (-1, -1), (1, -1))

    def ring(inset, y, r):
        a, b, out = w - inset - r, d - inset - r, []
        arc = lambda k, j: (corners[k % 4][0] * a + r * math.cos(math.pi / 2 * (k + j / 2)), corners[k % 4][1] * b + r * math.sin(math.pi / 2 * (k + j / 2)))    # noqa: E731
        for k in range(4):
            (px, pz), (qx, qz), n = arc(k, 2), arc(k + 1, 0), nz if k % 2 else nx
            out += [arc(k, 0), arc(k, 1), (px, pz)] + [(px + (qx - px) * i / n, pz + (qz - pz) * i / n) for i in range(1, n)]
        return [bm.verts.new(P(cx + x, SH + y, cz + z)) for x, z in out]
    bm = bmesh.new()
    rings = [ring(0.013, 0.001, 0.022), ring(0.0, high - 0.007, 0.035), ring(0.0135, high, 0.0215), ring(0.021, 0.006, 0.014)]
    for a, b in zip(rings, rings[1:]):
        for j in range(len(a)):
            k = (j + 1) % len(a)
            bm.faces.new((a[j], b[j], b[k], a[k]))
    # (its floor: a grid, its edge joined to the foot of the walls all round, each corner's three points to the grid's own corner)
    gx, gz = w - 0.021 - 0.034, d - 0.021 - 0.034
    grid = [[bm.verts.new(P(cx + gx * (1 - 2 * i / nx), SH + 0.006, cz + gz * (1 - 2 * j / nz))) for j in range(nz + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(nz):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    edge = [grid[i][0] for i in range(nx)] + [grid[nx][j] for j in range(nz)] + [grid[nx - i][nz] for i in range(nx)] + [grid[0][nz - j] for j in range(nz)]
    foot, at, e = rings[-1], 0, 0
    for k in range(4):
        n = nz if k % 2 else nx
        bm.faces.new((foot[at], edge[e % len(edge)], foot[at + 1]))
        bm.faces.new((foot[at + 1], edge[e % len(edge)], foot[at + 2]))
        for i in range(n):
            bm.faces.new((foot[at + 2 + i], edge[(e + i) % len(edge)], edge[(e + i + 1) % len(edge)], foot[(at + 3 + i) % len(foot)]))
        at, e = at + 2 + n, e + n
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if grid[1][1].link_faces[0].normal.z < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(50))
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(M["steel"])
    return add(o)


def fill(name, kinds, on, x0, x1, z0, z1, spots, turn, top, seed_, off=0.006, tries=30, vary=0.03, beside=(), centre=0.25, first=0):
    """`kinds` let fall one after another on `on` (what holds them) between x0 and x1, z0 and z1: each about its own of `spots` (x, z; none: anywhere
    in there), those beyond them anywhere too, none of it over `top`: "<name>0", "<name>1"... the first the lowest (from `first` on)"""
    bpy.context.view_layer.update()
    y0, y1 = 0.0 if top < SH else SH, top + 0.25
    walls = [fence(x0 - 0.02, x0, y0, y1, z0 - 0.02, z1 + 0.02), fence(x1, x1 + 0.02, y0, y1, z0 - 0.02, z1 + 0.02),
             fence(x0 - 0.02, x1 + 0.02, y0, y1, z0 - 0.02, z0), fence(x0 - 0.02, x1 + 0.02, y0, y1, z1, z1 + 0.02)]
    fall = Fall([*on, *walls], beside=beside)
    laid, middle = [], ((x0 + x1) / 2, (z0 + z1) / 2)

    def good(x, y, z, m):
        k = len(laid)
        at, near = (spots[k], centre) if k < len(spots or ()) else (middle, 0.04)
        return None if not (x0 < x < x1 and z0 < z < z1) else y + near * math.hypot(x - at[0], z - at[1])

    def zone(rnd, k):
        del laid[k:]
        laid.extend([None] * (k - len(laid)))
        if k < len(spots or ()):
            return spots[k][0] + rnd.uniform(-off, off), spots[k][1] + rnd.uniform(-off, off)
        return rnd.uniform(x0, x1), rnd.uniform(z0, z1)
    at, backs = heap(fall, [FOOD[k] for k in kinds], 1.0, zone, turn, good, seed_, name, tries, vary, top)
    fall.done()
    for o in walls:
        bpy.data.objects.remove(o, do_unlink=True)
    out = []
    for k, (kind, m) in enumerate(zip(kinds, at)):
        o = bpy.data.objects.new(f"{name}{first + k}", FOOD[kind])
        bpy.context.collection.objects.link(o)
        o.matrix_world = m
        out.append(add(o))
    bpy.context.view_layer.update()
    print("HEAP", name, len(out), "taken back", backs, "top", round(max(max((o.matrix_world @ v.co).z for v in o.data.vertices) for o in out), 3), "of", round(top, 3))
    return out


def rows(x0, x1, z0, z1, nx, nz):
    """nx by nz places in a rectangle, from its back row to its front"""
    return [(x0 + (x1 - x0) * (i + 0.5) / nx, z0 + (z1 - z0) * (j + 0.5) / nz) for j in range(nz) for i in range(nx)]


def tie(name, things, xs, wide, mat, out=0.002):
    """a tape round a bundle lying along x, at each of `xs`: drawn tight round what of it is there"""
    bm = bmesh.new()
    for x in xs:
        pts = []
        for o in things:
            v = [o.matrix_world @ p.co for p in o.data.vertices]
            for e in o.data.edges:
                a, b = v[e.vertices[0]], v[e.vertices[1]]
                for at_ in (x - wide / 2, x + wide / 2):
                    if (a.x - at_) * (b.x - at_) < 0:
                        q = a.lerp(b, (at_ - a.x) / (b.x - a.x))
                        pts.append((q.y, q.z))
        pts = sorted(set(pts))
        # (their hull)
        hull = []
        for run in (pts, pts[::-1]):
            part = []
            for p in run:
                while len(part) > 1 and (part[-1][0] - part[-2][0]) * (p[1] - part[-2][1]) - (part[-1][1] - part[-2][1]) * (p[0] - part[-2][0]) <= 0:
                    part.pop()
                part.append(p)
            hull += part[:-1]
        # (corners nearer than a finger's breadth one)
        keep = [p for i, p in enumerate(hull) if math.dist(p, hull[i - 1]) > 0.012]
        my, mz = sum(p[0] for p in keep) / len(keep), sum(p[1] for p in keep) / len(keep)
        ring = [[bm.verts.new((x + s * wide / 2, my + (y - my) * (1 + out / max(math.hypot(y - my, z - mz), 1e-6)), max(0.0012, mz + (z - mz) * (1 + out / max(math.hypot(y - my, z - mz), 1e-6)))))
                 for y, z in keep] for s in (-1, 1)]
        for i in range(len(keep)):
            j = (i + 1) % len(keep)
            bm.faces.new((ring[0][i], ring[0][j], ring[1][j], ring[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(M[mat])
    return add(o)


# ===================== the right-hand fridge: the sauces =====================
cur = "right"
# (two 一升瓶: a long body, round shoulders, a short neck, a gilt cap; the label round its middle)
BOTTLE = [(0.0, 0.0), (0.046, 0.0), (0.05, 0.006), (0.05, 0.26), (0.044, 0.3), (0.022, 0.34), (0.016, 0.36), (0.016, 0.39), (0.018, 0.395), (0.018, 0.42), (0.0, 0.42)]
# (both soy sauce (item 275: the second was mirin, which the shop doesn't stock: nothing in the stock was it); shown as many as its stock)
for i, (x, z, glass, lab) in enumerate(((-0.48, -0.31, "soyGlass", "soyLabel"), (-0.36, -0.37, "soyGlass", "soyLabel"))):
    lathe(f"StockBottle{i}", BOTTLE, lambda b, g=glass: "cap" if b >= 7 else g, (x, 0.0, z), seg=16)
    lathe(f"StockBottleLabel{i}", [(0.0512, 0.11), (0.0512, 0.23)], lambda b, l=lab: l, (x, 0.0, z), seg=16)
# (the miso: a squat cedar tub bound with two indigo hoops, its lid on)
# (item 901: the turned stores' flat tops and feet shaded flat (flat_ends): smooth with their edges, the lids' and dishes' tops
# shaded as domes, in bands in the toon light)
flat_ends(lathe("StockMisoTub", [(0.0, 0.0), (0.12, 0.0), (0.13, 0.17), (0.0, 0.17)], lambda b: "misoTub", (-0.16, 0.0, -0.25), seg=20))
for k, y in enumerate((0.03, 0.13)):
    lathe(f"StockMisoHoop{k}", [(0.123 + 0.0006 * y * 10, y), (0.124 + 0.0006 * y * 10, y + 0.018)], lambda b: "misoHoop", (-0.16, 0.0, -0.25), seg=20)
flat_ends(lathe("StockMisoLid", [(0.0, 0.17), (0.138, 0.17), (0.138, 0.19), (0.0, 0.19)], lambda b: "misoLid", (-0.16, 0.0, -0.25), seg=20))
box("StockMisoKnob", -0.21, -0.11, 0.19, 0.21, -0.265, -0.235, "misoLid", bev=0.004)
# (the tare for basting: the glazed jar under its wooden drop lid, under the shelf)
JAR = [(0.0, 0.0), (0.08, 0.0), (0.12, 0.06), (0.135, 0.13), (0.12, 0.2), (0.09, 0.235), (0.09, 0.25), (0.075, 0.25), (0.075, 0.235)]
lathe("StockPickleJar", JAR, lambda b: "jarLip" if b >= 5 else "jar", (0.2, 0.0, -0.25), seg=18)
lathe("StockPickleLid", [(0.0, 0.0), (0.082, 0.0), (0.082, 0.018), (0.0, 0.018)], lambda b: "lid", (0.2, 0.25, -0.25), seg=18)
# (two tins of condensed milk, one on the other)
for k in range(2):
    lathe(f"StockMilkTin{k}", [(0.0, 0.0), (0.038, 0.0), (0.04, 0.004), (0.04, 0.076), (0.038, 0.08), (0.0, 0.08)],
          lambda b: "tinEnd" if b in (0, 4) else "milkTin", (-0.44, k * 0.08, -0.12), seg=14)
# (on the shelf: a box of wasabi with its white band, a jar of yuzu kosho; behind them a basket of lemons)
box("StockWasabiBox", 0.27, 0.43, SH, SH + 0.05, 0.15, 0.23, "wasabiBox", bev=0.003)
box("StockWasabiBand", 0.32, 0.35, SH, SH + 0.051, 0.149, 0.231, "wasabiBand")
lathe("StockYuzuJar", [(0.0, 0.0), (0.036, 0.0), (0.036, 0.09), (0.0, 0.09)], lambda b: "glass", (0.1, SH, 0.14), seg=12)
lathe("StockYuzuPaste", [(0.0, 0.004), (0.032, 0.004), (0.032, 0.062), (0.0, 0.062)], lambda b: "yuzu", (0.1, SH, 0.14), seg=12)
lathe("StockYuzuCap", [(0.0, 0.09), (0.038, 0.09), (0.038, 0.11), (0.0, 0.11)], lambda b: "lid", (0.1, SH, 0.14), seg=12)
LEMONS, R = (0.34, -0.12), foodlarder.ROUND[0] * 1.2
dish = stand("StockLemonDish", "Basket", LEMONS[0], SH, LEMONS[1], size=1.2)
fill("StockLemon", ["Lemon0"] * 5, [dish], LEMONS[0] - R, LEMONS[0] + R, LEMONS[1] - R, LEMONS[1] + R,
     None, lambda rnd, k: lay((rnd.uniform(-1, 1), rnd.uniform(-0.2, 0.3), rnd.uniform(-1, 1)), roll=rnd.uniform(0, 6.3)), OVER, 5, tries=60)

# ===================== the left-hand fridge: what's grilled that keeps cold =====================
cur = "left"
ground = fence(-0.6, 0.6, -0.02, 0.0, -0.6, 0.5)
# (on its floor, at the left: the roots kept chilled, item 1196, the owner's 「根菜木箱的冷藏蔬菜也改成對上庫存」: three daikon at the back of a low
# crate, carrots before them, their stalks toward the doors)
W, D, H, B = foodlarder.ROOTS
RX, RZ = -0.565 + W / 2, -0.482 + D / 2
crate = stand("StockRootTray", "RootCrate", RX, 0.0, RZ)
X0, X1, Z0, Z1 = RX - W / 2 + B, RX + W / 2 - B, RZ - D / 2 + B, RZ + D / 2 - B
PART = Z0 + 0.283
daikon = fill("StockDaikon", ["Daikon0"] * 3, [crate], X0, X1, Z0, PART, [(RX - 0.02, Z0 + 0.07), (RX - 0.02, PART - 0.07), (RX - 0.02, (Z0 + PART) / 2)],
              lambda rnd, k: lay((1, rnd.uniform(-0.02, 0.02), rnd.uniform(-0.02, 0.02)), roll=rnd.uniform(0, 6.3)), UNDER, 11, vary=0.02)
wide = (X1 - X0) / 5
fill("StockCarrot", [f"Carrot{(k + k // 2) % 2}" for k in range(9)], [crate], X0, X1, PART + 0.004, Z1,
     [(X0 + wide * (j + 0.5), (PART + Z1) / 2) for j in range(5)] + [(X0 + wide * (j + 1.0), (PART + Z1) / 2) for j in range(4)],
     lambda rnd, k: lay((rnd.uniform(-0.1, 0.1), rnd.uniform(0.0, 0.05), 1), roll=rnd.uniform(0, 6.3)), UNDER, 12, beside=daikon)
# (at the right a crate of mushrooms: shiitake, a few of the top ones their gills up; king oysters, heads and tails)
W, D, H, B = foodlarder.CAPS
CX, CZ = 0.567 - W / 2, 0.198 - D / 2
caps = stand("StockMushroomBox", "CapCrate", CX, 0.0, CZ)
X0, X1, Z0, Z1 = CX - W / 2 + B, CX + W / 2 - B, CZ - D / 2 + B, CZ + D / 2 - B
PART = X0 + 0.326
shiitake = fill("StockShiitake", [f"Shiitake{(k + k // 2) % 2}" for k in range(7)], [caps], X0, PART, Z0, Z1,
                rows(X0, PART, Z0, Z1, 2, 2) + [((X0 + PART) / 2, CZ)],
                lambda rnd, k: lay((rnd.uniform(-0.5, 0.5), -1 if k == 5 else 1, rnd.uniform(-0.1, 0.6)), front=(1, 0, rnd.uniform(-1, 1))), UNDER, 13, tries=60)
fill("StockEringi", ["Eringi0"] * 3, [caps], PART + 0.004, X1, Z0, Z1, [(PART + 0.055, CZ), (X1 - 0.052, CZ), ((PART + X1) / 2, CZ)],
     lambda rnd, k: lay((rnd.uniform(-0.05, 0.05), rnd.uniform(0, 0.05), -1 if k == 1 else 1), roll=rnd.uniform(0, 6.3)), UNDER, 14, beside=shiitake)
# (behind it two baskets: shishito, okra)
R = foodlarder.ROUND[0]
for name, kinds, x, seed_ in (("Shishito", ["Shishito0", "Shishito1"], 0.156, 15), ("Okra", ["Okra0"], 0.43, 16)):
    z = CZ - D / 2 - R - 0.005
    held = stand(f"Stock{name}Basket", "Basket", x, 0.0, z, 0.2 * seed_)
    fill(f"Stock{name}", [kinds[k % len(kinds)] for k in range(7)], [held, ground], x - R + 0.002, x + R - 0.002, z - R - 0.005, z + R + 0.005,
         [(x + (j - 1) * 0.075, z) for j in range(3)] + [(x - 0.04, z), (x + 0.04, z), (x - 0.03, z), (x + 0.03, z)],
         lambda rnd, k: lay((rnd.uniform(-0.3, 0.3), rnd.uniform(0.0, 0.2), rnd.choice((-1, 1))), roll=rnd.uniform(0, 6.3)), UNDER, seed_)
# (at the front of its floor, lying along it, tied: leeks, their roots' ends to the left, and asparagus)
leeks = fill("StockLeek", ["Leek0"] * 5, [ground], -0.565, 0.24, 0.205, 0.42, [(-0.17, 0.241), (-0.17, 0.3125), (-0.17, 0.384), (-0.17, 0.277), (-0.17, 0.348)],
             lambda rnd, k: lay((1, 0, 0), front=(0, 1, 0), roll=rnd.uniform(-0.5, 0.5)), UNDER, 17, off=0.003, vary=0.012)
spears = fill("StockAsparagus", ["Asparagus0"] * 6, [ground], 0.25, 0.567, 0.205, 0.42, [(0.41, 0.246), (0.41, 0.3125), (0.41, 0.379), (0.41, 0.28), (0.41, 0.346), (0.41, 0.3125)],
              lambda rnd, k: lay((1, 0, 0), front=(0, 1, 0), roll=rnd.uniform(0, 6.3)), UNDER, 18, off=0.003, vary=0.02)
# (their tapes shown with the last of what they're tied round (item 1196): a tape wider than what's left hung loose in the air)
tie("StockLeekTie4", leeks, (-0.36, 0.02), 0.022, "indigo")
tie("StockAsparaTie5", spears, (0.36, 0.46), 0.018, "indigo")

# (on the shelf, three columns of steel trays, one layer in most (there's only a hand's breadth over it): what's asked for most at the front, the
# tofu, chicken and pork belly; the pickled radishes, sausages, blood cake and rice cakes behind them)
BACK, FRONT = -0.488, 0.4
COLS = ((-0.565, -0.05), (-0.043, 0.262), (0.269, 0.567))
IN = 0.0155                            # (how far in from a tray's rim its walls are)


def trayful(name, col, z0, z1, kinds, turn, seed_, nx, nz, **k):
    """a steel tray in column `col` of the shelf, `kinds` heaped in it: nx by nz of them in rows from its back, the rest wherever they lie lowest"""
    x0, x1 = COLS[col]
    t = tray("StockTray" + name, x0, x1, z0, z1)
    a, b, c, d = x0 + IN, x1 - IN, z0 + IN, z1 - IN
    return fill("Stock" + name, kinds, [t], a, b, c, d, rows(a, b, c, d, nx, nz), turn, OVER, seed_, off=0.003, tries=60, **k)


pairs = lambda what, n: [f"{what}{(k + k // 2) % 2}" for k in range(n)]    # noqa: E731
trayful("Sausage", 0, BACK, BACK + 0.334, ["Sausage0"] * 7, lambda rnd, k: lay((rnd.uniform(-0.03, 0.03), rnd.uniform(0, 0.03), 1 if k % 2 else -1), roll=rnd.uniform(0, 6.3)),
        19, 4, 1, vary=0.012)
trayful("Chicken", 1, FRONT - 0.467, FRONT, pairs("Chicken", 6), lambda rnd, k: any_way(rnd), 20, 2, 3)
trayful("Pork", 2, FRONT - 0.38, FRONT, pairs("Pork", 4), lambda rnd, k: lay((rnd.uniform(-0.1, 0.1), 1, rnd.uniform(-0.1, 0.1)), front=(1, 0, rnd.uniform(-0.1, 0.1))), 21, 2, 2)
# (whole pickled radishes, lying across it; blocks of silken tofu before them, a block to a portion)
trayful("Takuan", 0, BACK + 0.341, FRONT - 0.222, ["Takuan0"] * 3, lambda rnd, k: lay((1 if k % 2 else -1, rnd.uniform(0, 0.02), rnd.uniform(-0.02, 0.02)), roll=rnd.uniform(0, 6.3)), 22, 1, 3, vary=0.03)
trayful("Tofu", 0, FRONT - 0.215, FRONT, ["Tofu0"] * 3, lambda rnd, k: lay((0, 1, 0), front=(rnd.uniform(-0.05, 0.05), 0, 1)), 52, 3, 1, vary=0.01)
trayful("Cake", 1, BACK, FRONT - 0.475, ["Cake0"] * 4, lambda rnd, k: lay((rnd.uniform(-0.04, 0.04), 1, rnd.uniform(-0.04, 0.04)), front=(1, 0, rnd.uniform(-0.08, 0.08))), 23, 2, 2, vary=0.02)
trayful("Mochi", 2, BACK, FRONT - 0.388, ["Mochi0"] * 9, lambda rnd, k: lay((0, 1, 0), front=(rnd.uniform(-0.2, 0.2), 0, 1) if k > 5 else (1, 0, rnd.uniform(-0.06, 0.06))), 24, 2, 3, vary=0.02)
bpy.data.objects.remove(ground, do_unlink=True)

# ===================== two roots =====================
roots = {}
for key, name in (("right", "StockRight"), ("left", "StockLeft")):
    r = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(r)
    for o in groups[key]:
        o.parent = r
    roots[key] = r
# (the left one stood beside the right for the preview only)
allp = groups["right"] + groups["left"]
print("CUBBYSTOCK_TRIS", sum(len(p.vertices) - 2 for o in allp for p in o.data.polygons))
if PREVIEW:
    roots["left"].location = P(-1.5, 0, 0)
    target = P(-0.7, 0.2, 0)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(-0.7, 0.9, 1.8)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    lt = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "SUN"))
    lt.data.energy = 4
    bpy.context.collection.objects.link(lt)
    lt.location = P(1, 2, 1.5)
    lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.45, 0.43, 0.4)
    bpy.context.scene.world = world
export_dish(roots["right"], allp + list(roots.values()), os.path.join(PROJECT, "public", "models", "cubbyStock.glb"),
            os.path.join(PROJECT, "blender", "cubbystock.blend"), PREVIEW)
print("CUBBYSTOCK_DONE")
