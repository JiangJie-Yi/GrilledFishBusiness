"""The shop's front over its way in (店構え, facade.glb; item 300, the owner's, 2026-11-17: 「玄關門的門改成，這樣。」「指屋頂」, after a
picture of an izakaya's front: a wooden eave over the door, a big red lantern hung under it in the middle, lit menu boards either side, a
wooden lattice). In the doorway's own frame (GuestBar3D's `look-door` group): x along the shop's front (+x toward the north wall, the
doorway's middle at x = -0.12), y up (the room's floor at 0, the genkan's stones at -0.11), z out to the street (the front's line at 0.46,
the noren hung at 0.27).

What's there to keep clear of (measured in the game): the noren x -0.68..0.44, y 1.34..2.29, z 0.22..0.31; the till's counter
x -1.88..-0.96, z up to 0.40, y up to 1.22; the north wall's end x 0.43..0.71, its top at y 2.30, z up to 0.44. And (item 1590, the owner's
「燈籠都拿掉，除了魚燈改放中間」: the red, the grill's and the big lanterns gone, and the bar the first two hung from) the fish lantern,
the game's, hung from the middle rafter's underside under the swept-up eave (x -0.12, z 0.64; item 1622: level, its flank to the street,
swaying). (Item 1621, the owner's 「這拿掉，你誤會了」: the two item 1590 hung either side of the doorway past the eave's ends, each on an
arm out of the head beam's end under a little roof of its own, taken away again.)

- "FacadePost": a square post on the doorway's south side, the head beam on it.
- "FacadeBeam": the head beam (差鴨居) along the front, its foot just over the north wall's top and the noren's rod; from one end of the front
  to the other (the end boards' outer faces), out past the post at its south end (item 1592; the side fish lanterns' arms went into its
  two ends till item 1621 took them away: nothing cut into it for them, its ends whole).
- "FacadeBack": the front's upper wall, a dark board from the beam up: under the eave out to the front's ends, the end boards' back ends
  against it; in the band between its end stiles, its top in the top rail.
- "FacadeLattice": the wooden lattice (木格子): a strip of it along the wall between the beam and the eave, and the band's middle bay (over the
  doorway's middle): squares, the slats in their picture, the gaps cut out.
- "FacadeRafters": the rafters (垂木), out from the wall (their tails into it), down to the eave's edge.
- "FacadeRoof": the eave's boards (野地板), sloping down to the street (item 341: the tiles were painted on this one slab, and the owner:
  「屋頂不像阿」).
- "FacadeTileRoof": the tiles (いぶし瓦), in their own shapes: pan tiles side by side across it, a trough and a roll each, in six courses down
  the slope, each course's lower edge lapped up over the next (the lap a step in the shape, not a line in a picture); over the doorway's
  middle the eave swept up in a bell (軒唐破風), the tiles and the boards and the rafters with it.
- "FacadeEaveTiles", "FacadeRoundEnds": along the edge, the flat end tiles (軒平瓦) in a band with their scroll, and a round end tile (軒丸瓦)
  at every roll, three commas (三つ巴) in a ring of beads on its face. The tiles' columns set out from the crown (a trough's middle on it), the
  rolls either side of it alike; over the swept-up eave's sides the tiles and the end tiles stand square to it, as laid on it (item 1591).
- "FacadeGable", "FacadeOnita", "FacadeGegyo": the swept-up eave's front: its curved bargeboard (唐破風板), as wide all along it, the ridge
  plate (鬼板) on its crown (its outline arched over shoulders, a raised rim round it, the commas in a ring for its crest, on a plinth) and
  under the crown, nailed to the board, a six-leaved fitting (六葉金具: a gilt hexagon, six leaves on a punched ground, a chrysanthemum
  washer and the nail's head). Their relief in one picture (FacadeRoundEnds's: its colour and a normal map), the shapes few faces.
- "FacadeVerge": the eave's two ends, a board down each over the boards' cut ends (破風板), its top under the tiles. "FacadeRoofSleeves": the
  verge tiles (袖瓦) the tiles' rows end in either side, a course each, a bead along the end as high as the rolls, its sleeve turned down
  over the end board's top (item 1593).
- "FacadeFrame": the band of the menu boards on the wall over the eave: its foot rail over the roof's back (雨押さえ, on out over the end
  boards' and the verge tiles' back ends), the stiles between the boards' bays, its top rail and the coping (笠木) on it.

Why the boards are over the eave and not under it, as the picture's are: this game's camera never looks up (it keeps 9 degrees and more over
what it looks at), and from over it an eave hides what's under it; over the eave they're seen from wherever the front is.

The band's lanterns are lit by the game, and the fish lantern is the game's (GuestBar3D's way in: blender/fishlantern.py).
Low: boxes and a few squares, the detail in the pictures.

Run:
    blender -b --factory-startup --python blender/facade.py -- <project path> [preview.png]
"""
import math
import os
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = argv[1] if len(argv) > 1 else None


def P(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


# --- the front's measures (the game's frame) -------------------------------------------------------------------
XR = 0.71                       # the north wall's outer face
Z0, Z1 = 0.20, 0.34             # the beam's and the band's back and front
BEAM = (2.305, 2.42)            # the head beam, just over the wall's top (2.30) and the noren's rod (2.29)
FOOT = (2.61, 2.66)             # the band's foot rail, just over the roof's back (雨押さえ)
BAY = (2.66, 3.04)              # the boards' bays
RAIL = (3.04, 3.10)             # the band's top rail
COPING = dict(y=(3.10, 3.135), z=(0.18, 0.38))
BACK_Z = (0.215, 0.235)         # the front's upper wall, a dark board from the beam to the band's top
LOW_LATTICE = (2.425, 2.545)    # the lattice strip between the beam and the eave
STILE_W = 0.022
POST_X = (-0.8225, -0.7125)     # the post, under the stile between the 3rd and 4th boards on the left
# (item 1802, the owner's 「有門縫注意一下」, a red ring round the slot left of the door: the post's street face stood at 0.33 and the south
# leaf runs in the track 5.7 cm out past it (z 0.387 to 0.407), so from the street's left one saw in between them, floor to beam, the rug and
# the shoe cupboard inside (the north end has its jamb, item 419, and its post out at 0.465; this end had nothing). The post goes on out past
# the leaf's street face now, to a millimetre short of the floor's edging (0.419 to 0.459, 2 cm high), standing on the floor all the way)
POST_Z = (0.21, 0.418)
# (the boards: 0.10 wide, 0.135 apart; seven on the left of the big lantern, four on its right; the bay behind it its lattice)
SIGN_L = [-0.43 - 0.135 * k for k in range(7)]
SIGN_R = [0.19 + 0.135 * k for k in range(4)]
LATTICE_X = (-0.3625, 0.1225)
# (the eave: from the wall over the beam out to the street, sloping down; its underside's height along z)
# (item 1297, the owner's 「這兩邊等比例縮減拿掉」, red boxes round the dark board's two ends past the noren as it's seen from in the shop
# (the front's back, over the walls' tops): the whole front cut back by the same at each end, 0.45 (it ran -1.40 to 1.16, out past the
# grill's lantern and 45 cm past the north wall). Its eave now from just past the post (the beam's end on it, 4.75 cm past its outer face,
# as it was 8 cm short of the eave's end) to the north wall's outer face (the beam's end 2 mm past it: the corner covered, as item 790
# wanted, nothing on past it); all along it with it: the band and its lanterns, the lattice strip, the tiles (as wide as they were, fewer),
# the rafters (as far apart), the end boards; its height, depth and the swept-up middle as they were)
EAVE_X = (-0.95, 0.716)
# (item 1592, the owner's 「木板接縫處也有點東拼西湊的，考究一下木工怎拼接」 over the front's south end: the beam stopped on the post, 8 cm
# short of the eave's end, and the wall over it went on past it with nothing under it; now the beam runs out to the end board's outer face as
# its north end does (a beam's end out past its post, 出桁), the wall's foot on it there too)
END_X = (EAVE_X[0] - 0.014, EAVE_X[1] + 0.014)    # the end boards' outer faces: the front's two ends
XL = END_X[0]                   # the beam's south end, out past the post (its outer face -0.8225)
EAVE_Z = (0.237, 1.06)


def under(z):
    """the eave's boards' underside at z: 2.56 at the wall, down 0.16 by z 1.0 (the lanterns' tops, 2.31, well under it)"""
    return 2.56 - 0.16 * (z - 0.20) / 0.80


# (the eave swept up over the big lantern (軒唐破風, item 341): its middle and half width along the front, how high its crown rises at the
# edge; the lift dies away up the slope from KARA_FROM)
# (raised (item 349, the owner's 「拱形的弧度不夠」): 0.16 high over 0.42 either side read as a bump, not an arch)
# (bigger and wider (item 440, the owner's 「這拱形再大一些寬一點」): 0.27 over 0.47 either side to 0.36 over 0.64, its sides drawn in a little
# more (KARA_P) as a karahafu's are, low and long out to the eave, the crown up in the middle: so its shoulders stay under the band's lanterns
# either side of the middle, its crown before the middle bay's)
# (lower (item 455, the owner's 「這個寬度可以，但拱的有點高」): its width kept, its crown 0.36 down to 0.28 over the straight eave: its ridge
# plate no longer up before the band's second row of lanterns)
KARA_X, KARA_HW, KARA_H, KARA_P = -0.12, 0.64, 0.28, 1.3
KARA_FROM = 0.5


def bell(x):
    """the swept-up edge's height over the straight eave at x: a bell, its crown a little peaked, curving out into the straight both sides"""
    s_ = abs(x - KARA_X) / KARA_HW
    if s_ >= 1:
        return 0.0
    return KARA_H * ((1 + math.cos(math.pi * s_)) / 2) ** KARA_P


def lift(x, z):
    """how far the roof at (x, z) is lifted by the swept-up eave: the bell at the edge, dying away up the slope"""
    if z <= KARA_FROM:
        return 0.0
    return bell(x) * ((z - KARA_FROM) / (EAVE_Z[1] - KARA_FROM)) ** 1.6


RAFTER_W, RAFTER_H = 0.035, 0.045
ROOF_T = 0.05


def mesh_obj(name, bm, smooth_shade=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    for f in o.data.polygons:
        f.use_smooth = smooth_shade
    return o


def tris(objs):
    return sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)


TILE = 0.5   # one repeat of the wood's picture covers this much along the grain


def add_box(bm, uvl, c0, c1, grain="x", corners=None):
    """a box from c0 to c1 (the game's frame), or by its eight corners (x0y0z0, x1y0z0, x0y1z0, x1y1z0, x0y0z1, ... in the game's frame);
    its picture's u along the grain (x, y or z) every TILE, v across"""
    if corners is None:
        (x0, y0, z0), (x1, y1, z1) = c0, c1
        corners = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    v = [bm.verts.new(P(*c)) for c in corners]
    # (each face by its corners' indices, wound outward as the game sees it)
    faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    gi = "xyz".index(grain)
    out = []
    for f in faces:
        try:
            face = bm.faces.new([v[i] for i in f])
        except ValueError:
            continue
        pts = [corners[i] for i in f]
        # (u along the grain; v along whichever other axis the face spans most)
        spans = [max(p[a] for p in pts) - min(p[a] for p in pts) for a in range(3)]
        others = [a for a in range(3) if a != gi]
        va = max(others, key=lambda a: spans[a])
        for lp, p in zip(face.loops, pts):
            lp[uvl].uv = (p[gi] / TILE, p[va] / TILE)
        out.append(face)
    return out


def box_obj(name, boxes, grain="x"):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new()
    for b in boxes:
        if isinstance(b, dict):
            add_box(bm, uvl, None, None, b.get("grain", grain), b["corners"])
        else:
            add_box(bm, uvl, b[0], b[1], b[2] if len(b) > 2 else grain)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm)


# =====================================================================
# The pictures
# =====================================================================
def wood_picture(N=256, base=(0.24, 0.15, 0.09), seed=3):
    """dark stained timber, the grain along u: long streaks, a knot or two"""
    rng_ = np.random.default_rng(seed)
    u = np.linspace(0, 1, N, endpoint=False)
    v = np.linspace(0, 1, N, endpoint=False)
    U, V = np.meshgrid(u, v)
    g = np.zeros((N, N), np.float32)
    for _ in range(9):
        f = rng_.integers(6, 30)
        ph = rng_.random() * 6.28
        g += np.sin(V * f * 6.28 + np.sin(U * 6.28 * rng_.integers(1, 3) + ph) * 0.8 + ph) * rng_.random()
    g = (g - g.min()) / (g.max() - g.min())
    k = 0.84 + 0.3 * g
    for _ in range(2):
        cx, cy = rng_.random(), rng_.random()
        d = np.hypot((U - cx) * 3, (V - cy) * 9)
        k *= 1 - 0.35 * np.exp(-d * d * 30)
    rgb = np.stack([np.clip(base[i] * k, 0, 1) for i in range(3)], -1).astype(np.float32)
    return rgb


def tile_picture(N=256):
    """the roof's tiles from above (u across the front, v down the slope): pan tiles (桟瓦), each a trough and a roll side by side, the rolls
    running down the slope as ridges (lit along their crests, dark in the troughs), the rows lapped over each other in a fine dark line with a
    pale lip just above it; each tile its own shade of dull silver-grey"""
    rng_ = np.random.default_rng(11)
    u = np.linspace(0, 1, N, endpoint=False)
    v = np.linspace(0, 1, N, endpoint=False)
    U, V = np.meshgrid(u, v)
    ROWS, ROLLS = 6, 8
    cu = (U * ROLLS) % 1.0                                      # across each tile: 0..1
    # (its profile: the trough's long hollow, then the roll's quick hump at its side)
    prof = np.where(cu < 0.68, 0.5 - 0.5 * np.cos(cu / 0.68 * math.pi) * 0.4, 0.5 + 0.5 * np.sin((cu - 0.68) / 0.32 * math.pi))
    k = 0.58 + 0.42 * prof
    rv = (V * ROWS) % 1.0                                       # down each row: 0 its top, 1 its lapped edge
    k *= 1 - 0.38 * np.clip((rv - 0.94) / 0.06, 0, 1)           # the lap's dark line
    k *= 1 + 0.12 * np.clip(1 - np.abs(rv - 0.9) / 0.04, 0, 1)  # its lip catching the light
    tone = 0.92 + 0.12 * rng_.random((ROWS, ROLLS))
    k *= tone[(V * ROWS).astype(int) % ROWS, (U * ROLLS).astype(int) % ROLLS]
    base = np.array([0.34, 0.35, 0.37], np.float32)
    # (Blender's rows go up from the bottom: row 0 is v 0, the slope's top, so each row's lapped edge comes downhill of it)
    return np.clip(base[None, None, :] * k[..., None] * 1.3, 0, 1).astype(np.float32)


def tile_tone_picture(N=128, ROWS=6, ROLLS=8):
    """the tiles' faces now they've their own shapes (item 341): dull silver-grey, each tile its own shade, a fine fired mottle, a little
    lighter toward each one's lower edge where the weather's worn it"""
    rng_ = np.random.default_rng(341)
    u = np.linspace(0, 1, N, endpoint=False)
    U, V = np.meshgrid(u, u)
    tone = 0.9 + 0.16 * rng_.random((ROWS, ROLLS))
    k = tone[(V * ROWS).astype(int) % ROWS, (U * ROLLS).astype(int) % ROLLS]
    k = k * (0.95 + 0.08 * rng_.random((N, N)))
    k = k * (1 + 0.06 * ((V * ROWS) % 1.0))
    base = np.array([0.36, 0.37, 0.39], np.float32)
    return np.clip(base[None, None, :] * k[..., None], 0, 1).astype(np.float32)


def eave_tile_picture(W=512, H=64):
    """the eave tiles' ends along the edge (u along it, v up it): round ends (軒丸瓦) every 1/8, each a boss ringed and studded, and under
    them the flat ends (軒平瓦) with a scroll along them"""
    rgb = np.zeros((H, W, 3), np.float32)
    base = np.array([0.30, 0.31, 0.33], np.float32)
    rgb[:] = base
    yy, xx = np.mgrid[0:H, 0:W]
    # (the flat tiles' band across the lower third, its scroll a fine lighter wave)
    flat = yy < H * 0.36
    rgb[flat] = base * 0.92
    wave = np.abs(yy - (H * 0.18 + np.sin(xx / W * 2 * math.pi * 16) * H * 0.07)) < 1.4
    rgb[flat & wave] = base * 1.35
    # (the round ends over it)
    n = 8
    for k in range(n):
        cx, cy, r = (k + 0.5) * W / n, H * 0.62, H * 0.36
        d = np.hypot(xx - cx, yy - cy)
        disc = d < r
        rgb[disc] = base * 1.08
        rgb[disc & (d > r * 0.84)] = base * 0.7                 # its rim
        rgb[disc & (d < r * 0.34)] = base * 1.3                 # its boss
        for j in range(8):                                       # the studs round it
            a = j * math.pi / 4
            rgb[np.hypot(xx - cx - math.cos(a) * r * 0.62, yy - cy - math.sin(a) * r * 0.62) < r * 0.09] = base * 1.4
    return rgb


def hongawara_picture(W=1024, H=512, COLS=8, ROWS=6):
    """the tiles' faces, painted (item 357, the owner's 「請善用貼圖OK?」 over the roof: its tiles were grey waves, a flat shade, their shape
    all geometry): over each column's trough (平瓦) a round tile's roll (丸瓦) running down the slope, lit from the upper left, a silver sheen
    along its crest, the trough's hollow in its shadow and darkest where it meets the rolls; each course's lower edge a lip, the next course in
    its shadow under it; every tile its own shade of smoked grey, a fired mottle, the weather's streaks down the troughs and a little green
    in the lowest ones. Returns (colour, height) for its normal map; u across (COLS tiles a repeat, the roll's crest at 0.84 of each, as the
    geometry's), v up the slope (ROWS courses, row 0 the eave's edge)"""
    rng_ = np.random.default_rng(357)
    U, V = np.meshgrid((np.arange(W) + 0.5) / W, (np.arange(H) + 0.5) / H)
    cu = (U * COLS) % 1.0
    ci = np.floor(U * COLS).astype(int) % COLS
    # (down each course from its top (0) to its lapped lower edge (1): v's row 0 is the edge, so a course's top is up the picture)
    rv = 1.0 - ((V * ROWS) % 1.0)
    ri = np.floor(V * ROWS).astype(int) % ROWS
    roll = np.clip(1 - ((cu - 0.84) / 0.14) ** 2, 0, 1)
    h = np.where(roll > 0, np.sqrt(roll) * 0.9 + 0.1, 0.32 * (1 - np.sin(np.clip(cu / 0.70, 0, 1) * math.pi)))
    # (each course's lip, and the next one tucked under it)
    lip = np.exp(-((rv - 0.93) / 0.025) ** 2) * 0.12
    under_ = smooth(0.95, 1.0, rv)
    h = h + lip - under_ * 0.18
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * W / COLS * 0.035
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * H / ROWS * 0.02
    n = np.stack([-gx, -gy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array([-0.45, 0.55, 0.7], np.float32)
    L /= np.linalg.norm(L)
    dif = np.clip((n * L).sum(-1), 0, 1)
    tone = (0.88 + 0.18 * rng_.random((ROWS, COLS)))[ri, ci]
    base = np.array((0.4, 0.41, 0.44), np.float32)
    k = (0.42 + 0.78 * dif) * tone * (0.94 + 0.12 * fbm(W, 40, 20, 3)[:H])
    ao = 1 - 0.38 * np.exp(-((cu - 0.70) / 0.035) ** 2) - 0.3 * np.exp(-((cu - 0.985) / 0.03) ** 2)
    k = k * ao * (1 - 0.45 * under_)
    col = base[None, None, :] * k[..., None]
    # (the sheen along each roll's crest, silver)
    sheen = np.clip(roll - 0.6, 0, 1) / 0.4 * (0.6 + 0.4 * dif)
    col = mix(col, (0.74, 0.76, 0.8), sheen * 0.45)
    # (the weather: dark streaks down the troughs, a little moss in the lowest courses' hollows)
    streak = (np.sin(U * W * 0.9 + fbm(W, 6, 2, 3)[:H] * 9) * 0.5 + 0.5) ** 6 * (roll == 0)
    col = col * (1 - 0.18 * streak)[..., None]
    moss = smooth(0.6, 0.85, vnoise(W, 30, 16)[:H]) * (roll == 0) * (ri <= 1)
    col = mix(col, (0.3, 0.34, 0.25), moss * 0.35)
    return np.clip(col, 0, 1).astype(np.float32), h.astype(np.float32)


# (item 1591, the owner's 「金屬樣式要清晰細緻」「瓦楞也是」: the round ends' commas were a 128 px picture with no relief, the ridge plate a box
# with that picture on its front, the six-sided ornament a plain gold board; now one picture for all of them, its relief a normal map too)
ORN_N = 512               # (the ornaments' picture: its side, and a quarter's)
ORN_H2 = ORN_N // 2
# (the ridge plate's outline, its right half from its foot up (x, y in metres; its left the mirror), and the six-leaved fitting's size)
# (as big as the box it takes the place of: 10 cm across at its shoulders, 7.3 cm tall)
ONI_R = [(0.044, 0.0), (0.044, 0.032), (0.050, 0.040), (0.042, 0.046), (0.036, 0.055), (0.025, 0.064), (0.011, 0.071), (0.0, 0.073)]
ONI_SPAN = 0.104           # the square of the picture it's drawn in, a side (x -0.052..0.052, y -0.0155..0.0885)
ONI_Y0 = -0.0155
ROKU_R = 0.056             # the hexagon's corners from its middle
ROKU_SPAN = 0.12           # (x, y -0.06..0.06)
WASHER_R, NAIL_R = 0.0155, 0.0075


def oni_outline():
    right = ONI_R
    left = [(-x, y) for x, y in reversed(right[:-1])]
    return right + left   # (counter-clockwise from the foot's right corner: up the right, over the top, down the left)


def poly_sdf(px, py, poly):
    """signed distance to a closed polygon (negative inside), per point"""
    d = np.full(px.shape, np.inf)
    inside = np.zeros(px.shape, bool)
    n = len(poly)
    for i in range(n):
        ax, ay = poly[i]
        bx, by = poly[(i + 1) % n]
        ex, ey = bx - ax, by - ay
        wx, wy = px - ax, py - ay
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        dx, dy = wx - ex * t, wy - ey * t
        d = np.minimum(d, np.hypot(dx, dy))
        c1 = (ay <= py) & (by > py)
        c2 = (by <= py) & (ay > py)
        xint = ax + (py - ay) * ex / np.where(ey == 0, 1e-9, ey)
        inside ^= (c1 | c2) & (px < xint)
    return np.where(inside, -d, d)


def tomoe_height(x, y, px):
    """a round end's face in its unit disc (x, y -1..1): its rim, the ring of sixteen beads, the three commas swirling (三つ巴); `px` one pixel
    in these units (for soft edges)"""
    r = np.hypot(x, y)
    a = np.arctan2(y, x)
    h = np.full(x.shape, 0.30)
    # (the rim, a step up, its inner edge rounded)
    h = np.where(r > 0.86, 0.62 - 0.25 * smooth(0.97, 1.0, r), h)
    h = h - 0.10 * np.exp(-((r - 0.84) / 0.02) ** 2)
    # (the beads, domes)
    for j in range(16):
        b = j * 2 * math.pi / 16 + math.pi / 16
        d = np.hypot(x - 0.72 * math.cos(b), y - 0.72 * math.sin(b))
        h = np.maximum(h, np.where(d < 0.065, 0.30 + 0.42 * np.sqrt(np.clip(1 - (d / 0.065) ** 2, 0, 1)), 0))
    # (the three commas (三つ巴): each a round head a third of the way out, its tail leaving the head's outer side and sweeping round
    # outside the next one's head, thinning to a point; apart from one another, the field between them flat)
    tom = np.zeros(x.shape)
    for k in range(3):
        ph = k * 2 * math.pi / 3
        best = np.full(x.shape, np.inf)
        for t in np.linspace(0, 1, 64):
            rc, ac = 0.27 + 0.33 * t ** 0.9, ph - 2.3 * t
            w = 0.165 * (1 - t) ** 1.1 + 0.008
            dd = np.hypot(x - rc * math.cos(ac), y - rc * math.sin(ac)) - w
            best = np.minimum(best, dd)
        tom = np.maximum(tom, smooth(px, -px, best))
    # (their tops rounded, a little higher at the heads)
    h = np.where(tom > 0, h * (1 - tom) + tom * (0.74 + 0.10 * (1 - np.clip(r / 0.6, 0, 1))), h)
    return h, r


def ornament_atlas():
    col = np.zeros((ORN_N, ORN_N, 3), np.float32)
    hgt = np.zeros((ORN_N, ORN_N), np.float32)
    yy, xx = np.mgrid[0:ORN_N, 0:ORN_N].astype(np.float32)
    U, V = (xx + 0.5) / ORN_N, (yy + 0.5) / ORN_N
    rng_ = np.random.default_rng(1591)
    grey = np.array((0.30, 0.31, 0.34), np.float32)
    gold = np.array((0.70, 0.53, 0.21), np.float32)
    mottle = 0.95 + 0.06 * rng_.random((ORN_N, ORN_N)).astype(np.float32)

    def lit(h, strength, base, lo, hi, light=(-0.5, 0.6, 0.62)):
        """colour by a light from the upper left over the relief, between lo and hi of base"""
        gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
        gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
        n = np.stack([-gx, -gy, np.ones_like(h)], -1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        L = np.array(light, np.float32)
        L /= np.linalg.norm(L)
        dif = np.clip((n * L).sum(-1), 0, 1)
        return base[None, None, :] * (lo + (hi - lo) * dif)[..., None], dif

    # ---- the round end's face: top left
    q = (U < 0.5) & (V >= 0.5)
    x, y = (U - 0.25) / 0.24, (V - 0.75) / 0.24
    h, r = tomoe_height(x, y, 1 / (0.24 * ORN_N))
    h = np.where(r <= 1.0, h, 0.30)
    hgt[q] = h[q]
    c, dif = lit(np.where(q, h, 0), 30.0, grey, 0.62, 1.38)
    # (smoked silver: what stands up worn a little lighter, the field and the hollows darker)
    c = c * mottle[..., None] * (0.86 + 0.42 * np.clip((h - 0.3) / 0.5, -0.3, 1))[..., None]
    c = np.where((r > 1.0)[..., None], grey[None, None, :] * mottle[..., None], c)
    col[q] = c[q]

    # ---- the ridge plate's face: top right
    q = (U >= 0.5) & (V >= 0.5)
    mx = (U - 0.75) * 2 * ONI_SPAN          # metres
    my = (V - 0.5) * 2 * ONI_SPAN + ONI_Y0
    sd = poly_sdf(mx, my, oni_outline())
    px_m = ONI_SPAN / ORN_H2
    h = np.full(mx.shape, 0.30, np.float32)
    # (its rim (緑): a raised band round its edge, its outer edge rounded off, a groove inside it)
    rim = smooth(-0.0060, -0.0047, sd) * (1 - smooth(-0.0012, 0.0, sd))
    h = h + 0.28 * rim * (1 - smooth(-0.0018, 0.0, sd) * 0.5)
    h = h - 0.10 * np.exp(-((sd + 0.0066) / 0.0009) ** 2)
    # (two cloud bands (雲) across its foot)
    for yb in (0.008, 0.016):
        band = np.exp(-((my - yb) / 0.0014) ** 2) * (np.abs(mx) < 0.030)
        h = h + 0.18 * band
    # (the crest: a ring and the three commas in it, as the round ends')
    cx, cy, cr = 0.0, 0.042, 0.0185
    th, tr = tomoe_height((mx - cx) / cr, (my - cy) / cr, px_m / cr)
    h = np.where(tr <= 1.0, np.maximum(h, th + 0.05), h)
    h = np.where(sd > 0, 0.30, h)
    hgt[q] = h[q]
    c, dif = lit(np.where(q, h, 0), 30.0, grey, 0.58, 1.42)
    c = c * mottle[..., None] * (0.86 + 0.42 * np.clip((h - 0.3) / 0.5, -0.3, 1))[..., None]
    # (the dark of the recesses: the groove inside the rim)
    c = c * (1 - 0.35 * np.exp(-((sd + 0.0066) / 0.0011) ** 2))[..., None]
    col[q] = c[q]

    # ---- the six-leaved fitting's face: bottom left
    q = (U < 0.5) & (V < 0.5)
    mx = (U - 0.25) * 2 * ROKU_SPAN
    my = (V - 0.25) * 2 * ROKU_SPAN
    hexa = [(ROKU_R * math.cos(k * math.pi / 3), ROKU_R * math.sin(k * math.pi / 3)) for k in range(6)]
    sd = poly_sdf(mx, my, hexa)
    rr = np.hypot(mx, my)
    aa = np.arctan2(my, mx)
    h = np.full(mx.shape, 0.30, np.float32)
    # (its edge bevelled, a raised border inside it)
    h = h + 0.22 * smooth(-0.0060, -0.0045, sd) * (1 - smooth(-0.0016, 0.0, sd)) - 0.12 * smooth(-0.0012, 0.0, sd)
    # (the ground between the leaves punched with little rings (魚々子), 2 mm apart)
    g = 0.0021
    gx_, gy_ = (mx / g) % 1.0 - 0.5, (my / g) % 1.0 - 0.5
    ring = np.exp(-((np.hypot(gx_, gy_) - 0.28) / 0.09) ** 2)
    ground = (sd < -0.0065) & (rr > WASHER_R + 0.002)
    h = h - 0.06 * ring * ground
    # (six leaves from the washer out toward the corners, each an almond, domed, a groove down its middle)
    leaf = np.zeros(mx.shape, np.float32)
    for k in range(6):
        b = k * math.pi / 3
        s = mx * math.cos(b) + my * math.sin(b)
        t = -mx * math.sin(b) + my * math.cos(b)
        s0, s1 = WASHER_R - 0.002, ROKU_R - 0.011
        f = np.clip((s - s0) / (s1 - s0), 0, 1)
        w = 0.0105 * np.clip(np.sin(math.pi * f), 0, 1) ** 0.8 + 1e-6
        inside = (s > s0) & (s < s1) & (np.abs(t) < w)
        dome = np.sqrt(np.clip(1 - (t / w) ** 2, 0, 1)) * (0.75 + 0.25 * np.sin(math.pi * f))
        groove = 1 - 0.45 * np.exp(-(t / 0.0009) ** 2)
        leaf = np.maximum(leaf, np.where(inside, dome * groove, 0))
    h = h + 0.42 * leaf
    # (the washer under the nail: a chrysanthemum, sixteen petals round it, raised)
    petal = 0.5 + 0.5 * np.cos(aa * 16)
    wash = (rr < WASHER_R)
    h = np.where(wash, 0.62 + 0.12 * petal * smooth(NAIL_R, WASHER_R * 0.85, rr) - 0.15 * smooth(WASHER_R * 0.9, WASHER_R, rr), h)
    h = np.where(sd > 0, 0.30, h)
    hgt[q] = h[q]
    c, dif = lit(np.where(q, h, 0), 34.0, gold, 0.45, 1.55)
    # (the punched ground darker, as the gilt wears off the raised parts last)
    c = c * np.where(ground & (leaf <= 0), 0.72, 1.0)[..., None]
    c = np.where((dif > 0.93)[..., None], np.clip(c * 1.18, 0, 1), c)
    col[q] = c[q]

    # ---- plain patches: bottom right (grey to the left, gold to the right)
    q = (U >= 0.5) & (V < 0.5)
    pg = np.where((U < 0.75)[..., None], grey[None, None, :] * mottle[..., None], gold[None, None, :] * (0.97 + 0.03 * mottle[..., None]))
    col[q] = pg[q]
    hgt[q] = 0.30
    return np.clip(col, 0, 1), hgt


# (where each is in it: the round end's middle and radius, the plate's and the fitting's squares, the plain patches)
TOMOE_UV = ((0.25, 0.75), 0.24)
GREY_UV = (0.625, 0.25)
GOLD_UV = (0.875, 0.25)


def oni_uv(x, y):
    return 0.75 + x / (2 * ONI_SPAN), 0.5 + (y - ONI_Y0) / (2 * ONI_SPAN)


def roku_uv(x, y):
    return 0.25 + x / (2 * ROKU_SPAN), 0.25 + y / (2 * ROKU_SPAN)


def lantern_picture(W=256, H=128):
    """the band's little lanterns' paper (item 349, the owner's 「牌子換成一排排的燈籠」): two of them side by side in the picture, u round each
    (its front, toward the street, at a quarter), v up it: on the left one red paper with the shop's fish in white in a ring, on the right
    white paper with red bands and the red ring; the bamboo ribs a fine darker line every few centimetres, the paper a little brighter down
    its middle (lit from inside)"""
    rgb = np.zeros((H, W, 3), np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for side in (0, 1):
        x0 = side * W // 2
        u = (xx[:, x0:x0 + W // 2] + 0.5 - x0) / (W // 2)
        v = (yy[:, x0:x0 + W // 2] + 0.5) / H
        mid = 1 - 0.25 * np.abs(v - 0.5) * 2
        if side == 0:
            col = np.ones(u.shape + (3,), np.float32) * np.array((0.78, 0.12, 0.08), np.float32) * mid[..., None]
            ink = (0.98, 0.95, 0.88)
        else:
            col = np.ones(u.shape + (3,), np.float32) * np.array((0.96, 0.93, 0.86), np.float32) * mid[..., None]
            ink = (0.72, 0.1, 0.07)
            band = ((np.abs(v - 0.14) < 0.05) | (np.abs(v - 0.86) < 0.05)).astype(np.float32)
            col = mix(col, (0.72, 0.1, 0.07), band)
        ribs = (np.abs(((v * 14) % 1) - 0.5) > 0.45).astype(np.float32)
        col = col * (1 - 0.18 * ribs)[..., None]
        for cu_ in (0.25, 0.75):
            dx, dy = (u - cu_) * 2.6, (v - 0.5) * 1.15
            rr_ = np.hypot(dx, dy)
            ring = (np.abs(rr_ - 0.32) < 0.035).astype(np.float32)
            fish = (((dx / 0.2) ** 2 + (dy / 0.1) ** 2) < 1) | ((dx > 0.14) & (dx < 0.27) & (np.abs(dy) < (dx - 0.14) * 0.9))
            col = mix(col, ink, np.maximum(ring, fish.astype(np.float32)))
        rgb[:, x0:x0 + W // 2] = col
    return np.clip(rgb, 0, 1).astype(np.float32)


def glow_picture(N=64):
    """(item 385, the owner's 「燈籠要有些黃光」) the warm light a lantern throws on the dark board behind it: a soft halo, yellow at its
    middle going amber, gone by its edge (the game lays it on as light, added to what's under it)"""
    yy, xx = (np.mgrid[0:N, 0:N].astype(np.float32) + 0.5) / N
    k = np.clip(1 - np.hypot((xx - 0.5) * 2, (yy - 0.5) * 2), 0, 1) ** 1.5
    return np.stack([k, k * (0.62 + 0.2 * k), k * (0.22 + 0.25 * k)], -1).astype(np.float32)


def lattice_picture(N=128):
    """the lattice behind the big lantern: thin square slats standing close (the gaps between cut out), two rails across"""
    rgb = np.zeros((N, N, 3), np.float32)
    a = np.zeros((N, N), np.float32)
    wood = np.array([0.27, 0.17, 0.10], np.float32)
    for k in range(11):
        x0 = int(k * N / 11 + 2)
        rgb[:, x0:x0 + 6] = wood * (0.9 + 0.2 * ((k * 7) % 3) / 2)
        rgb[:, x0:x0 + 1] = wood * 1.35
        a[:, x0:x0 + 6] = 1
    for y in (int(N * 0.18), int(N * 0.82)):
        rgb[y - 3:y + 3, :] = wood * 0.85
        rgb[y - 3, :] = wood * 1.3
        a[y - 3:y + 3, :] = 1
    return rgb, a


# =====================================================================
# The parts
# =====================================================================
bpy.ops.wm.read_factory_settings(use_empty=True)
_hg = hongawara_picture()
_orn = ornament_atlas()
M = {
    "wood": pbr("FacadeWood", (1, 1, 1), tex=image("facadewood", wood_picture()), rough=0.75),
    "rafter": pbr("FacadeRafter", (1, 1, 1), tex=image("facaderafter", wood_picture(base=(0.30, 0.19, 0.11), seed=5)), rough=0.75),
    "soffit": pbr("FacadeSoffit", (1, 1, 1), tex=image("facadesoffit", wood_picture(base=(0.42, 0.29, 0.18), seed=8)), rough=0.8),
    "tiles": pbr("FacadeTiles", (1, 1, 1), tex=image("facadetiles", tile_picture()), rough=0.55),
    "eavetiles": pbr("FacadeEaveTiles", (1, 1, 1), tex=image("facadeeavetiles", eave_tile_picture()), rough=0.55),
    "tileshape": pbr("FacadeTileFaces", (1, 1, 1), tex=image("facadetilefaces", _hg[0]),
                     nrm=image("facadetilenormal", to_normal(_hg[1], 3.0), data=True), nrm_strength=1.0, rough=0.45),
    "roundend": pbr("FacadeRoundEnds", (1, 1, 1), tex=image("facaderoundends", _orn[0]),
                    nrm=image("facaderoundendsnormal", to_normal(_orn[1], 3.0), data=True), nrm_strength=1.0, rough=0.45),
    "lanternpaper": pbr("FacadeLanternPaper", (1, 1, 1), tex=image("facadelanternpaper", lantern_picture()), rough=0.8),
    "lanterncap": pbr("FacadeLanternCap", (0.06, 0.05, 0.05), rough=0.4),
    "lanternglow": pbr("FacadeLanternGlow", (1, 1, 1), tex=image("facadelanternglow", glow_picture()), rough=1.0),
    "trim": pbr("FacadeTrim", (0.86, 0.8, 0.66), rough=0.6),
    "back": pbr("FacadeBack", (0.11, 0.075, 0.05), rough=0.9),
    # (item 1668: the north wall's end, beside the door's right post: an earthen plaster (聚楽), the room's walls' tone; a light lime one
    # stood out white at night)
    "plaster": pbr("FacadePlaster", (0.60, 0.50, 0.37), rough=0.95),
}
lat_rgb, lat_a = lattice_picture()
M["lattice"] = pbr("FacadeLattice", (1, 1, 1), tex=image("facadelattice", lat_rgb, alpha=lat_a), rough=0.8, blend=True)

parts = []


def keep(o, mat):
    o.data.materials.append(mat)
    parts.append(o)
    return o


# the post, the beam
keep(box_obj("FacadePost", [((POST_X[0], 0.002, POST_Z[0]), (POST_X[1], BEAM[0] - 0.003, POST_Z[1]), "y")]), M["wood"])
# (item 1668, the owner's 「大門的梁左右邊應要對稱，依照左邊的為主」, a red box round the post left of the door and round the whole dark
# stretch right of it: there, from the door's north end (x 0.43) to the north wall's outer face (XR), stood the room wall's end, 28 cm of its
# dark slab and the door's jamb (genkandoor's JAMB) side by side, as one post two and a half times the left one's width. Now its street face
# is as the left side: a post of the left one's wood and width from the door's end, the left one's mirror about the doorway's middle, and the
# rest of the wall's end an earthen plaster (聚楽) to the corner, the post standing 1.2 cm proud of it, as a post stands out of a wall
# (真壁). Both on the wall's end face (WALL_END_Z, measured in the game: tests/e2e/_posts1668.mjs: its dark face x 0.428 to 0.71), 2 mm off
# it, so nothing in it; the post from the face's door side (its mirror about the doorway's middle, 0.4305, left 2.5 mm of the dark face
# showing), 2 cm deep (the doorway's guard keeps people out of it as out of the frame: shopFront's FRONT_POST_Z1)
WALL_END_Z = 0.443
POST_N_X = (0.428, 0.428 + (POST_X[1] - POST_X[0]))
POST_N_Z = (WALL_END_Z + 0.002, WALL_END_Z + 0.022)
keep(box_obj("FacadePostN", [((POST_N_X[0], 0.002, POST_N_Z[0]), (POST_N_X[1], BEAM[0] - 0.003, POST_N_Z[1]), "y")]), M["wood"])
keep(box_obj("FacadeWallN", [((POST_N_X[1], 0.002, POST_N_Z[0]), (XR + 0.002, BEAM[0] - 0.003, POST_N_Z[0] + 0.007), "y")]), M["plaster"])
# (item 790, the owner's 「有缺角」: the beam stopped at the north wall's outer face (XR), the eave, the band over it and the wall behind it went
# on 45 cm past it to the eave's end, and under that stretch the corner stood open to the sky, a notch out of the front's lower edge; now
# the beam runs on out to the eave's end board (a beam's end out past the wall, 出桁), the lattice strip over it with it; item 1592: to the end
# board's outer face, its end, the wall's and the end board's side in one plane, the corner's)
XE = END_X[1]
keep(box_obj("FacadeBeam", [((XL, BEAM[0], Z0), (XE, BEAM[1], Z1))]), M["wood"])

# the band over the eave (item 349, the owner's, 2026-11-18: 「有缺口、牌子換成一排排的燈籠」): from the eave's one end to the other (it stopped
# at the north wall's face, the eave going on 45 cm past it, the sky over that stretch); its foot rail, its top rail and the coping on it, a
# stile at each end and either side of the lattice bay; the wall behind it from the beam up; and in it, for the menu's boards, two rows of
# little lanterns hung from a rail each, red and white by turns, either side of the lattice bay over the big lantern
XB0, XB1 = EAVE_X[0] + 0.004, EAVE_X[1] - 0.004
# (item 1592: the foot rail is the flashing over the roof's back (雨押さえ); it stopped at the band's sides, the verge tiles' back ends and the end
# boards' going on 2.2 cm past it, their tops up beside its end; now on out over them, 2 mm past the verge tiles, as a flashing's end is)
FOOT_X = (EAVE_X[0] - 0.020, EAVE_X[1] + 0.020)
frame = [((XB0, RAIL[0], Z0), (XB1, RAIL[1], Z1)), ((FOOT_X[0], FOOT[0], Z0), (FOOT_X[1], FOOT[1], Z1 + 0.02)),
         ((XB0 - 0.02, COPING["y"][0], COPING["z"][0]), (XB1 + 0.02, COPING["y"][1], COPING["z"][1])),
         ((XB0, BAY[0], Z0), (XB0 + 0.026, BAY[1], Z1), "y"), ((XB1 - 0.026, BAY[0], Z0), (XB1, BAY[1], Z1), "y")]
for sx in LATTICE_X:
    frame.append(((sx - STILE_W / 2, BAY[0], BACK_Z[1]), (sx + STILE_W / 2, BAY[1], Z1 - 0.01), "y"))
keep(box_obj("FacadeFrame", frame), M["wood"])
# (item 1592: under the roof the wall's two ends stood 2.2 cm in from the end boards, their back ends beside it on nothing; now the wall runs out to
# the end boards' outer faces from the beam up into the foot rail, the end boards' back ends butted against its face; over the roof, in the
# band, as it was, its top in the top rail's groove (it stopped in the plane of the end stiles' tops: scripts/coplanar-audit.mjs))
keep(box_obj("FacadeBack", [((END_X[0], BEAM[1], BACK_Z[0]), (END_X[1], FOOT[0] + 0.005, BACK_Z[1])),
                            ((XB0 + 0.004, FOOT[0] + 0.005, BACK_Z[0]), (XB1 - 0.004, RAIL[0] + 0.01, BACK_Z[1]))]), M["back"])

LZ = 0.295                                   # the lanterns' middles, out from the wall
LANT_ROWS = [(3.03, 2.862), (2.846, 2.676)]  # each row: its rail's top, its lanterns' feet
# (item 533: five rings, not seven: 40 lanterns of 96 triangles were 3,840; their swell kept at its widest and at its shoulders)
LANT_P = [(0.022, 0.0), (0.037, 0.026), (0.043, 0.075), (0.037, 0.124), (0.022, 0.15)]
LSEG = 8
lant_x = []
_x = XB0 + 0.08
while _x < XB1 - 0.07:
    if not (LATTICE_X[0] - 0.06 < _x < LATTICE_X[1] + 0.06):
        lant_x.append(_x)
    _x += 0.112
# (and the middle bay over the big lantern, its lattice gone for lanterns as the rest (item 442, the owner's 「這邊也塞燈」): four, at the
# others' spacing, about its middle, clear of its stiles)
LATTICE_MID = (LATTICE_X[0] + LATTICE_X[1]) / 2
lant_x += [LATTICE_MID + 0.112 * (k - 1.5) for k in range(4)]
lant_x.sort()
assert all(min(abs(x - sx) for sx in LATTICE_X) >= 0.043 + STILE_W / 2 + 0.01 for x in lant_x), "a lantern into a stile"
rails = []
for ry, _ in LANT_ROWS:
    for a_, b_ in ((XB0 + 0.026, LATTICE_X[0] - STILE_W / 2), (LATTICE_X[0] + STILE_W / 2, LATTICE_X[1] - STILE_W / 2),
                   (LATTICE_X[1] + STILE_W / 2, XB1 - 0.026)):
        rails.append(((a_, ry - 0.008, LZ - 0.006), (b_, ry, LZ + 0.006)))
keep(box_obj("FacadeLanternRails", rails), M["wood"])
bm_p = bmesh.new()
uvp = bm_p.loops.layers.uv.new()
bm_c = bmesh.new()
uvc = bm_c.loops.layers.uv.new()


def cap_ring(x, ya, yb, r, top):
    """a lantern's lacquered rim, top or foot: a short ring, closed (a ladder) at its outer end"""
    ring = [[bm_c.verts.new(P(x + r * math.cos(2 * math.pi * i / LSEG), yy, LZ + r * math.sin(2 * math.pi * i / LSEG))) for i in range(LSEG)]
            for yy in (ya, yb)]
    for i in range(LSEG):
        i2 = (i + 1) % LSEG
        bm_c.faces.new((ring[0][i], ring[0][i2], ring[1][i2], ring[1][i]))
    end = ring[1] if top else ring[0][::-1]
    n_ = len(end)
    bm_c.faces.new((end[0], end[1], end[n_ - 1]))
    lo, hi = 1, n_ - 1
    while hi - lo > 2:
        bm_c.faces.new((end[lo], end[lo + 1], end[hi - 1], end[hi]))
        lo += 1
        hi -= 1
    if hi - lo == 2:
        bm_c.faces.new((end[lo], end[lo + 1], end[hi]))


for row, (ry, y0) in enumerate(LANT_ROWS):
    for j, x in enumerate(lant_x):
        side = (j + row) % 2
        rings = [[bm_p.verts.new(P(x + r * math.cos(2 * math.pi * i / LSEG), y0 + h, LZ + r * math.sin(2 * math.pi * i / LSEG)))
                  for i in range(LSEG)] for r, h in LANT_P]
        for k in range(len(LANT_P) - 1):
            for i in range(LSEG):
                i2 = (i + 1) % LSEG
                f = bm_p.faces.new((rings[k][i], rings[k][i2], rings[k + 1][i2], rings[k + 1][i]))
                for lp, (kk, ii) in zip(f.loops, ((k, i), (k, i2), (k + 1, i2), (k + 1, i))):
                    if ii == 0 and i == LSEG - 1:
                        ii = LSEG
                    lp[uvp].uv = (side * 0.5 + (ii / LSEG) * 0.5, LANT_P[kk][1] / 0.15)
        cap_ring(x, y0 - 0.008, y0 + 0.002, 0.024, False)
        cap_ring(x, y0 + 0.148, y0 + 0.158, 0.024, True)
        # (its cord up to the rail)
        add_box(bm_c, uvc, (x - 0.0015, y0 + 0.158, LZ - 0.0015), (x + 0.0015, ry - 0.008, LZ + 0.0015), "y")
bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
bmesh.ops.recalc_face_normals(bm_c, faces=bm_c.faces)
keep(mesh_obj("FacadeLanternPapers", bm_p, smooth_shade=True), M["lanternpaper"])
keep(mesh_obj("FacadeLanternCaps", bm_c), M["lanterncap"])
# (item 385, the owner's 「燈籠要有些黃光」: the warm light each throws on the dark board behind it, a soft yellow halo, taller than wide,
# reaching its neighbours': a square on the board behind each (2 mm off it), facing out, its picture the halo; the game lays it on as light,
# as strong as they're lit, no light of its own)
bm_g = bmesh.new()
uvg = bm_g.loops.layers.uv.new()
GZ = BACK_Z[1] + 0.002
for ry, y0 in LANT_ROWS:
    for x in lant_x:
        yc = y0 + 0.075
        f = bm_g.faces.new([bm_g.verts.new(P(x + dx, yc + dy, GZ)) for dx, dy in ((-0.085, -0.12), (0.085, -0.12), (0.085, 0.12), (-0.085, 0.12))])
        for lp, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            lp[uvg].uv = uv
keep(mesh_obj("FacadeLanternGlow", bm_g), M["lanternglow"])

# the lattice: the band's middle bay (over the big lantern), a little in front of the wall; and the strip along the wall between the beam and
# the eave (its slats' picture laid along it at the same size: u by length)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
lx0, lx1 = LATTICE_X[0] + STILE_W / 2, LATTICE_X[1] - STILE_W / 2
# (the middle bay's own lattice gone for its lanterns (item 442): the strip under the eave alone)
for (x0, x1, y0, y1, z, u1) in ((XL + 0.03, XE - 0.03, LOW_LATTICE[0], LOW_LATTICE[1], BACK_Z[1] + 0.005, (XE - XL - 0.06) / 0.46),):
    vs = [bm.verts.new(P(x, y, z)) for (x, y) in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    f = bm.faces.new(vs)
    for lp, uv in zip(f.loops, ((0, 0), (u1, 0), (u1, 1), (0, 1))):
        lp[uvl].uv = uv
keep(mesh_obj("FacadeLattice", bm), M["lattice"])

# the rafters: from the band's back, over its top rail and the beam out front, down to the eave's edge (their tops on the roof's underside)
rafters = []
# (item 1297: seven over the narrower eave, about as far apart as the ten were over the wide one (0.26; they were 0.27); an odd number, the
# eave's middle the swept-up eave's crown (-0.117, KARA_X -0.12): the middle one over the big lantern, its cord's top on its underside (it
# hung 4 cm under the boards, nothing there, the nearest rafters 0.14 either side); item 1590: the fish lantern's eye screwed up into its
# underside there now)
n_r = 7
for k in range(n_r):
    x = EAVE_X[0] + 0.05 + k * (EAVE_X[1] - EAVE_X[0] - 0.1) / (n_r - 1)
    # (item 1592: their tails stood 1 cm off the wall, in the air over the lattice; now into it, as fixed to the wall's plate inside it)
    za, zb = BACK_Z[1] - 0.002, EAVE_Z[1] - 0.03
    # (in five lengths, each under the boards as they curve up into the sweep: one straight from end to end stood up through the tiles
    # where the sweep's lift curves, the higher sweep's more (item 349: a red sliver of rafter over the tiles))
    NS_ = 5
    zz_ = [za + (zb - za) * j / NS_ for j in range(NS_ + 1)]
    for j in range(NS_):
        z_a, z_b = zz_[j], zz_[j + 1]
        y_a, y_b = under(z_a) + lift(x, z_a), under(z_b) + lift(x, z_b)
        corners = [(xx, yy, zq) for zq, ytop in ((z_a, y_a), (z_b, y_b)) for yy in (ytop - RAFTER_H, ytop - 0.001)
                   for xx in (x - RAFTER_W / 2, x + RAFTER_W / 2)]
        rafters.append({"corners": corners, "grain": "z"})
keep(box_obj("FacadeRafters", rafters, "z"), M["rafter"])

# the roof (item 341): its boards (the soffit seen between the rafters, their ends at the edge), lifted where the eave sweeps up; on them the
# tiles in their own shapes, six courses of pan tiles down the slope; along the edge the end tiles; over the big lantern the swept-up eave's
# front; a board down each end
z0, z1 = EAVE_Z
# (item 1297: the tiles as wide as they were (0.128), fewer across the narrower eave: twenty were over 2.56)
NT = round((EAVE_X[1] - EAVE_X[0]) / 0.128)
TW = (EAVE_X[1] - EAVE_X[0]) / NT                   # NT tiles across
NC = 6                                              # six courses down the slope
PROF_U = [0.0, 0.34, 0.68, 0.84]                    # across a tile: its trough's two sides and its hollow, the roll's crest
PROF_H = [0.024, 0.010, 0.024, 0.042]               # how high each stands over the boards
LAP = 0.012                                         # each course's lower edge lapped up over the next
# (item 1591, the owner's 「中間有點歪七扭八」 over the crown: the columns were set out from the eave's south end, a roll 4.6 cm right of the
# crown and the next 8.2 cm left of it, the ridge plate's base between them 1.4 cm off its middle. Now set out from the crown, a trough's
# middle on it, the rolls either side alike; at the ends part-tiles, under the verge tiles (no corner nearer an end than 8 mm: thin faces))
X0 = KARA_X - 0.34 * TW - math.ceil((KARA_X - 0.34 * TW - EAVE_X[0]) / TW) * TW


def prof_h(x):
    """the tiles' height over the boards at x across the front"""
    u = ((x - X0) / TW) % 1.0
    us, hh = PROF_U + [1.0], PROF_H + [PROF_H[0]]
    for j in range(4):
        if us[j] <= u <= us[j + 1]:
            return hh[j] + (hh[j + 1] - hh[j]) * (u - us[j]) / (us[j + 1] - us[j])
    return PROF_H[0]


xs = [EAVE_X[0]] + [X0 + (i + PROF_U[j]) * TW for i in range(NT + 3) for j in range(4)
                    if EAVE_X[0] + 0.008 < X0 + (i + PROF_U[j]) * TW < EAVE_X[1] - 0.008] + [EAVE_X[1]]
hs = [prof_h(x) for x in xs]
ROLLS_X = [X0 + (i + 0.84) * TW for i in range(NT + 3) if EAVE_X[0] < X0 + (i + 0.84) * TW < EAVE_X[1]]
zs = [z0 + (z1 - z0) * c / NC for c in range(NC + 1)]


def board_top(x, z):
    return under(z) + ROOF_T + lift(x, z)


def surf(x, z, h):
    """the point h over the boards' top at (x, z), out along its normal across the front: over the swept-up eave's sides the tiles stand
    square to it, as laid on it (item 1591, 「瓦楞也是」: lifted straight up, the rolls' crests leaned 2.5 cm off their feet where the sweep is
    steepest, 37 degrees, and the troughs were pinched)"""
    d = 1e-4
    k = (board_top(x + d, z) - board_top(x - d, z)) / (2 * d)
    n = math.hypot(1.0, k)
    return x - h * k / n, board_top(x, z) + h / n


# (the boards: a grid along the tiles' columns and the courses' edges, its top and underside lifted alike; its front, back and ends closed)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
cols = [EAVE_X[0] + k * TW for k in range(NT + 1)]
top = [[bm.verts.new(P(x, board_top(x, z), z)) for x in cols] for z in zs]
bot = [[bm.verts.new(P(x, board_top(x, z) - ROOF_T, z)) for x in cols] for z in zs]
for r in range(NC):
    for k in range(NT):
        f = bm.faces.new((top[r][k], top[r + 1][k], top[r + 1][k + 1], top[r][k + 1]))
        f.material_index = 1
        f = bm.faces.new((bot[r][k], bot[r][k + 1], bot[r + 1][k + 1], bot[r + 1][k]))
        f.material_index = 1
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = (-co.y / TILE, co.x / TILE)
for k in range(NT):
    for row in (NC, 0):
        f = bm.faces.new((bot[row][k], bot[row][k + 1], top[row][k + 1], top[row][k]))
        f.material_index = 1
for r in range(NC):
    for k in (0, NT):
        f = bm.faces.new((bot[r][k], bot[r + 1][k], top[r + 1][k], top[r][k]))
        f.material_index = 1
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
roof_o = keep(mesh_obj("FacadeRoof", bm), M["tiles"])
roof_o.data.materials.append(M["soffit"])

# (the tiles: each course a strip across the front in the tiles' profile, rising LAP to its lower edge, and the step down from that edge to
# the next course's top: the lap, a shadowed edge as tiles have)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()


def tile_at(i, z, rise):
    x, y = surf(xs[i], z, hs[i] + rise)
    return P(x, y, z)


for c in range(NC):
    za, zb = zs[c], zs[c + 1]
    ra = [bm.verts.new(tile_at(i, za, 0.0)) for i in range(len(xs))]
    rb = [bm.verts.new(tile_at(i, zb, LAP)) for i in range(len(xs))]
    for i in range(len(xs) - 1):
        f = bm.faces.new((ra[i], rb[i], rb[i + 1], ra[i + 1]))
        for lp, (xx, zz) in zip(f.loops, ((xs[i], za), (xs[i], zb), (xs[i + 1], zb), (xs[i + 1], za))):
            lp[uvl].uv = ((xx - X0) / (TW * 8), 1 - (zz - z0) / (z1 - z0))
    if c < NC - 1:
        # (the lap's face: down from this course's lifted edge to the next one's top, facing the street)
        nb = [bm.verts.new(tile_at(i, zb, 0.0005) + Vector((0, -0.0005, 0))) for i in range(len(xs))]
        for i in range(len(xs) - 1):
            f = bm.faces.new((rb[i], nb[i], nb[i + 1], rb[i + 1]))
            for lp, xx in zip(f.loops, (xs[i], xs[i], xs[i + 1], xs[i + 1])):
                lp[uvl].uv = ((xx - X0) / (TW * 8), 1 - (c + 0.98) / NC)
# (all facing up and out toward the street: an open strip could come out either way)
for f in bm.faces:
    f.normal_update()
    if f.normal.z < -0.05 or (abs(f.normal.z) <= 0.05 and f.normal.y > 0):
        f.normal_flip()
keep(mesh_obj("FacadeTileRoof", bm), M["tileshape"])

# (the end tiles along the edge: the flat ends' band under the rolls, following the sweep; a round end at every roll, facing the street)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
ex = [EAVE_X[0] + k * TW / 2 for k in range(2 * NT + 1)]
# (its ends 2 mm in from the boards' ends, under the verge tiles (item 1593): they were in the plane of the boards' ends, coplanar-audit)
ex[0], ex[-1] = EAVE_X[0] + 0.002, EAVE_X[1] - 0.002
zf0, zf1 = z1 - 0.004, z1 + 0.022
band = []
for x in ex:
    (xb_, yb_), (xt_, yt_) = surf(x, z1, -0.012), surf(x, z1, 0.03)
    band.append([bm.verts.new(P(xb_, yb_, zf1)), bm.verts.new(P(xt_, yt_, zf1)), bm.verts.new(P(xt_, yt_, zf0)), bm.verts.new(P(xb_, yb_, zf0))])
for k in range(2 * NT):
    a, b_ = band[k], band[k + 1]
    for j in range(4):
        f = bm.faces.new((a[j], b_[j], b_[(j + 1) % 4], a[(j + 1) % 4]))
        if j == 0:   # (its front: the flat ends' scroll, the lower band of the eave tiles' picture)
            for lp, (uu, vv) in zip(f.loops, ((ex[k], 0.0), (ex[k + 1], 0.0), (ex[k + 1], 0.36), (ex[k], 0.36))):
                lp[uvl].uv = ((uu - EAVE_X[0]) / 0.82, vv)
bm.faces.new(tuple(reversed(band[0])))
bm.faces.new(tuple(band[-1]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
keep(mesh_obj("FacadeEaveTiles", bm), M["eavetiles"])
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
RR, SEG = 0.024, 12
# (the verge tiles either side (item 1593, below): their bead's outside, its half width; a roll whose crest is under one (nearer an end than
# that) has no round end of its own, as a sleeve tile's roll is its own)
SLEEVE_R = 0.018
# (item 1591, 「瓦楞也是」: their middles were 0.026 over the boards and their bodies ran 5 cm back into the roof; the roll's crest, lapped up
# to 0.054 at the edge, came up through the body's top over its last 5 cm, from over it a ridge through a pipe, its open end over the face.
# Now the face's top 2 mm over the roll's lapped end, the body only 1 cm behind the edge: the roll ends in the round end, as it does)
RE_H = PROF_H[3] + LAP + 0.002 - RR
(TC_U, TC_V), TC_R = TOMOE_UV
for x in ROLLS_X:
    if min(abs(x - EAVE_X[0]), abs(x - EAVE_X[1])) < SLEEVE_R:
        continue
    cx, cy = surf(x, z1, RE_H)
    # (its commas upright to the sweep: turned as the boards' top is there)
    tilt = math.atan((board_top(x + 1e-4, z1) - board_top(x - 1e-4, z1)) / 2e-4)
    rings = [[bm.verts.new(P(cx + RR * math.cos(2 * math.pi * k / SEG), cy + RR * math.sin(2 * math.pi * k / SEG), zz)) for k in range(SEG)]
             for zz in (z1 - 0.01, z1 + 0.03)]
    for k in range(SEG):
        k2 = (k + 1) % SEG
        f = bm.faces.new((rings[0][k], rings[0][k2], rings[1][k2], rings[1][k]))
        for lp in f.loops:
            lp[uvl].uv = GREY_UV
    f = bm.faces.new(rings[1])
    for lp in f.loops:
        k = rings[1].index(lp.vert)
        a_ = 2 * math.pi * k / SEG - tilt
        lp[uvl].uv = (TC_U + TC_R * math.cos(a_), TC_V + TC_R * math.sin(a_))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
keep(mesh_obj("FacadeRoundEnds", bm), M["roundend"])

# (the swept-up eave's front: its curved bargeboard standing just proud of the end tiles, from one end of the eave to the other, the round
# end tiles' faces whole over it; a little ridge plate on its crown, on a base; the ornament on its face under the crown)
# (item 1334, the owner's 「門口這邊形好像沒接好? 檢查一下」: it stopped 6 cm past where the sweep dies out, 14 cm short of the eave's north end
# and 13 short of its south end, its cut end standing in the air before the straight eave: on out along it, straight, to the end boards'
# outer faces (FacadeVerge's), a fascia the whole length of the front)
gx = ([EAVE_X[0] - 0.014] + [KARA_X - KARA_HW - 0.06 + k * (2 * KARA_HW + 0.12) / 36 for k in range(37)] + [EAVE_X[1] + 0.014])
gz0, gz1 = z1 + 0.024, z1 + 0.046
# (item 1327, the owner's 「白色那條拿掉，紅色圈瓦片上的都要顯示出來，白色那條下面褐色木材往下移一些」: the pale trim on its top taken off,
# and the band down 3.6 cm, its top 2 mm under the round end tiles' (they were two thirds behind it, the board's top 3.4 cm over the boards')
GABLE_DROP = 0.036


def gable_edge(x):
    return board_top(x, z1) + 0.034


def swept_band(name, y_lo, y_hi, za_, zb_, mat):
    bm_ = bmesh.new()
    uvl_ = bm_.loops.layers.uv.new()
    ring = []
    for x in gx:
        # (item 1591: square to the sweep, as wide all along it; lifted straight up it was a fifth narrower where the sweep is steepest, 37 degrees)
        (xl, yl), (xh, yh) = surf(x, z1, 0.034 + y_lo), surf(x, z1, 0.034 + y_hi)
        ring.append([bm_.verts.new(P(xl, yl, zb_)), bm_.verts.new(P(xh, yh, zb_)), bm_.verts.new(P(xh, yh, za_)), bm_.verts.new(P(xl, yl, za_))])
    for k in range(len(gx) - 1):
        a, b_ = ring[k], ring[k + 1]
        for j in range(4):
            f = bm_.faces.new((a[j], b_[j], b_[(j + 1) % 4], a[(j + 1) % 4]))
            for lp in f.loops:
                co = lp.vert.co
                lp[uvl_].uv = (co.x / TILE, co.z / TILE)
    bm_.faces.new(tuple(reversed(ring[0])))
    bm_.faces.new(tuple(ring[-1]))
    bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
    return keep(mesh_obj(name, bm_), M[mat])


swept_band("FacadeGable", -0.075 - GABLE_DROP, -GABLE_DROP, gz0, gz1, "rafter")
crown = gable_edge(KARA_X)
# (the ridge plate on the crown (鬼板): item 1591, the owner's 「中間有點歪七扭八，金屬樣式要清晰細緻」 over it: a box 10 cm across with the
# commas' picture on its front, on a base 1.4 cm off its middle. Now a plate, its outline arched over shoulders (ONI_R), its relief in the
# picture (a rim round it, the commas in a ring, two cloud bands at its foot), 1.6 cm thick, its front 6 mm proud of the bargeboard's; on a
# plinth from the tiles back of it to the board's top, as wide as between the rolls either side of the crown, alike both sides)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
ONI_Z = (gz1 - 0.010, gz1 + 0.006)
oy = crown + 0.012
oni = oni_outline()
front_, back_ = [[bm.verts.new(P(KARA_X + x, oy + y, z_)) for x, y in oni] for z_ in (ONI_Z[1], ONI_Z[0])]
n_ = len(ONI_R)
# (its faces a ladder across, the shoulders' pairs at one height each: no point the triangles all meet at)
# (the right side's points 0.. up to the apex, the left's their mirrors: the k-th from the foot on the left is len - 1 - k round the outline)
right_ = list(range(n_))
left_ = [len(oni) - 1 - k for k in range(n_)]
for ring_, facing in ((front_, 1), (back_, -1)):
    for k in range(n_ - 1):
        a0, b0, b1, a1 = ring_[left_[k]], ring_[right_[k]], ring_[right_[k + 1]], ring_[left_[k + 1]]
        quad = [a0, b0, b1, a1] if facing > 0 else [a1, b1, b0, a0]
        if b1 is a1:
            quad = quad[:3] if facing > 0 else quad[1:]
        f = bm.faces.new(quad)
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = oni_uv(co.x - KARA_X, co.z - oy) if facing > 0 else GREY_UV
for k in range(len(oni)):
    k2 = (k + 1) % len(oni)
    f = bm.faces.new((front_[k], back_[k], back_[k2], front_[k2]))
    for lp in f.loops:
        lp[uvl].uv = GREY_UV
# (the plinth: from the tiles behind it to 4 mm short of the bargeboard's face, its top 2 mm into the plate's foot, its foot set into the
# end tiles and the board's top; either side 2 mm short of the round ends beside it)
bx0 = max([KARA_X - 0.048] + [x + RR + 0.002 for x in ROLLS_X if x < KARA_X])
bx1 = min([KARA_X + 0.048] + [x - RR - 0.002 for x in ROLLS_X if x > KARA_X])
band_lo = min(gable_edge(bx0 + (bx1 - bx0) * k / 8) for k in range(9)) - GABLE_DROP - 0.004
assert bx1 - bx0 > 0.05, (bx0, bx1)
assert abs((bx0 + bx1) / 2 - KARA_X) < 1e-6, (bx0, bx1)
base = add_box(bm, uvl, (bx0, band_lo, z1 - 0.03), (bx1, oy + 0.002, gz1 - 0.004), "x")
for f in base:
    for lp in f.loops:
        lp[uvl].uv = GREY_UV
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
keep(mesh_obj("FacadeOnita", bm), M["roundend"])
# (under the crown, nailed to the bargeboard's face: the six-leaved fitting (六葉金具, item 1591; a plain gold six-sided board before): a
# hexagon its corners to either side, 11.2 cm across, 8 mm thick (its back 2 mm into the board, its face 6 mm proud), its top 1 cm onto
# the board's face (item 1327's), the leaves, the punched ground and the bevel in the picture; on it the washer and the nail's head)
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
gy = crown - 0.075 - 0.028 - GABLE_DROP - 0.01
GZ = (gz1 - 0.002, gz1 + 0.006)
hexa = [(ROKU_R * math.cos(k * math.pi / 3), ROKU_R * math.sin(k * math.pi / 3)) for k in range(6)]
fr = [bm.verts.new(P(KARA_X + x, gy + y, GZ[1])) for x, y in hexa]
bk = [bm.verts.new(P(KARA_X + x, gy + y, GZ[0])) for x, y in hexa]
# (its face: a ladder of two quads across the hexagon, corners 0 and 3 its sides)
for ring_, facing in ((fr, 1), (bk, -1)):
    for quad in ((ring_[0], ring_[1], ring_[2], ring_[3]), (ring_[3], ring_[4], ring_[5], ring_[0])):
        f = bm.faces.new(quad if facing > 0 else tuple(reversed(quad)))
        for lp in f.loops:
            co = lp.vert.co
            lp[uvl].uv = roku_uv(co.x - KARA_X, co.z - gy) if facing > 0 else GOLD_UV
for k in range(6):
    k2 = (k + 1) % 6
    f = bm.faces.new((fr[k], bk[k], bk[k2], fr[k2]))
    for lp in f.loops:
        lp[uvl].uv = GOLD_UV


def disc(r_, z_a, z_b, segs, top_uv):
    """a round of the fitting standing out of its face from z_a to z_b: its side gold, its face from the picture (top_uv) or plain gold"""
    ra_ = [bm.verts.new(P(KARA_X + r_ * math.cos(2 * math.pi * k / segs), gy + r_ * math.sin(2 * math.pi * k / segs), z_a)) for k in range(segs)]
    rb_ = [bm.verts.new(P(KARA_X + r_ * math.cos(2 * math.pi * k / segs), gy + r_ * math.sin(2 * math.pi * k / segs), z_b)) for k in range(segs)]
    for k in range(segs):
        k2 = (k + 1) % segs
        f = bm.faces.new((ra_[k], ra_[k2], rb_[k2], rb_[k]))
        for lp in f.loops:
            lp[uvl].uv = GOLD_UV
    f = bm.faces.new(rb_)
    for lp in f.loops:
        co = lp.vert.co
        lp[uvl].uv = roku_uv(co.x - KARA_X, co.z - gy) if top_uv else GOLD_UV


# (the washer (菊座) 3 mm proud of the face, its chrysanthemum in the picture; the nail's head (樽の口) 5 mm on out of it)
disc(WASHER_R, GZ[1] - 0.001, GZ[1] + 0.003, 12, True)
disc(NAIL_R, GZ[1] + 0.002, GZ[1] + 0.008, 8, False)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
keep(mesh_obj("FacadeGegyo", bm), M["roundend"])
# (the eave's two ends: a board down each (けらば), so it's seen to have a thickness from the side)
# (item 1593, the owner's 「兩側不用木頭包住瓦楞」 over its end: the board stood 5 cm over the boards, the tiles' rows' ends behind it, wood
# where a roof has tile. Now it's the end board a roof has there (破風板), over the boards' cut ends, its top 8 mm under them; the tiles'
# rows end in verge tiles (袖瓦), each course's sleeve turned down over the board's top as a roof's are)
# (its back from 1 mm behind the boards' back end: it was in the plane of it, scripts/coplanar-audit.mjs; item 1592: butted against the wall's
# face there, the wall now under it)
VERGE_TOP = -0.008
ends = []
for x0_, x1_ in ((EAVE_X[0] - 0.014, EAVE_X[0] + 0.004), (EAVE_X[1] - 0.004, EAVE_X[1] + 0.014)):
    corners = []
    for zz in (BACK_Z[1], z1 + 0.024):
        for lohi in ("lo", "hi"):
            for xx in (x0_, x1_):
                yy = (board_top(xx, min(zz, z1)) - ROOF_T - 0.02) if lohi == "lo" else (board_top(xx, min(zz, z1)) + VERGE_TOP)
                corners.append((xx, yy, zz))
    ends.append({"corners": corners, "grain": "z"})
keep(box_obj("FacadeVerge", ends, "z"), M["rafter"])

# (the verge tiles (袖瓦, item 1593): along each end a course of them to each of the tiles' courses, lapped as they are, the last on out to
# the end tiles' faces. Each a rounded bead along the end as high as the rolls (2 mm over their crests), as wide as one, in the rolls' part
# of the tiles' picture (smooth), its outside turned down outside the end board (its sleeve, 垂れ), 4 mm proud of it and 11 mm down over
# its top; its inside seated on the tiles, down into the boards. Where a roll's crest is under it (nearer the end than its half width) it
# takes in that roll to its foot: no roll's open end at the eave. Each its own closed block, the boards' and the end board's ends inside it:
# nothing hollow seen from the side or the street. (Not a flat block over the rows' ends: one 4.6 cm over the boards and 5.8 cm in over the
# tiles, plain grey, read as a dark kerb along each end, the board taken away put back)
SLEEVE_T, SLEEVE_BACK, SLEEVE_FOOT, SLEEVE_SEAT = 0.002, 0.003, -0.019, -0.003
SLEEVE_CREST = PROF_H[3] + SLEEVE_T
for e_ in EAVE_X:
    # (the sleeves stand straight up off the boards as the tiles do there: the swept-up eave's sides don't reach the ends)
    assert abs(board_top(e_ + 1e-4, z1) - board_top(e_ - 1e-4, z1)) < 1e-9, e_
bm = bmesh.new()
uvl = bm.loops.layers.uv.new()
sleeve_smooth = []


def sleeve_reach(side):
    """how far in from the end the bead reaches: its half width, or to the foot of a roll whose crest is under it"""
    e = EAVE_X[0] if side < 0 else EAVE_X[1]
    i = round((e - X0) / TW - PROF_U[3])
    crest = X0 + (i + PROF_U[3]) * TW
    if abs(crest - e) >= SLEEVE_R:
        return SLEEVE_R
    foot = X0 + (i + (PROF_U[2] if side > 0 else 1.0)) * TW
    return max(SLEEVE_R, abs(e - foot))


def sleeve_course(side, c, za, zb, rise_a, rise_b):
    """course c's verge tile from za down to zb, its top risen rise_a and rise_b over the boards there (the tiles' courses' rise, each
    lower edge lapped up over the next); `side` -1 the south end, 1 the north"""
    e = EAVE_X[0] if side < 0 else EAVE_X[1]
    reach = sleeve_reach(side)
    # (its cross-section, (out from the end, over the boards' top, on the bead?): the seat out from the bead's inside, the inside down into
    # the boards' end, the sleeve's foot, its outside up, the bead over (a quarter round out, a quarter ellipse in) to its inside's foot)
    prof = [(-reach, SLEEVE_SEAT, False), (-SLEEVE_BACK, SLEEVE_SEAT, False), (-SLEEVE_BACK, SLEEVE_FOOT, False), (SLEEVE_R, SLEEVE_FOOT, False)]
    for k in range(7):
        a_ = math.pi / 2 * k / 3
        prof.append(((SLEEVE_R if k <= 3 else reach) * math.cos(a_), SLEEVE_CREST - SLEEVE_R * (1 - math.sin(a_)), True))
    col = math.floor((e - X0) / TW)

    def cu(d):
        """across the picture's roll (crest 0.84, feet 0.70 and 0.98) for a point d out from the end on the bead"""
        return PROF_U[3] + side * 0.14 * d / (SLEEVE_R if d >= 0 else reach)
    ring = []
    for zz, rise in ((za, rise_a), (zb, rise_b)):
        ring.append([bm.verts.new(P(e + side * d, board_top(e, zz) + y + (rise if up else 0.0), zz)) for d, y, up in prof])
    ra, rb = ring
    n = len(prof)
    for k in range(n):
        k2 = (k + 1) % n
        f = bm.faces.new((ra[k], ra[k2], rb[k2], rb[k]))
        for lp, j in zip(f.loops, (k, k2, k2, k)):
            d, y, up = prof[j]
            # (on the bead the roll's part of the picture; the outside down, the hidden faces, the troughs' plain grey)
            uu = cu(d) if 4 <= k <= 9 else (0.30 + (0.1 if up else 0.0))
            lp[uvl].uv = ((col + uu) / 8, 1 - (-lp.vert.co.y - z0) / (z1 - z0))
        if 4 <= k <= 9:
            sleeve_smooth.append(f)
    # (its ends, each in three: the bead's inside with the seat, the sleeve, the bead's outside; none a fan)
    for r in (ra, rb):
        for idx in ((0, 1, 7, 8, 9, 10), (1, 2, 3, 4), (1, 4, 5, 6, 7)):
            f = bm.faces.new([r[j] for j in idx])
            for lp, j in zip(f.loops, idx):
                d, y, up = prof[j]
                lp[uvl].uv = ((col + (cu(d) if up else 0.35)) / 8, 1 - (c + 0.98) / NC)


# (each course from 1.5 mm past the tiles' course's top to 1 mm past its lower edge, its end before the tiles' lap there, not in its plane;
# the first from 1 mm behind the boards' back end, not in the plane of their end, the end board's or the wall's: scripts/coplanar-audit.mjs;
# its top rising as the tiles' do over their course, the last on at that slope out over the end tiles)
for side in (-1, 1):
    for c in range(NC):
        za = z0 - 0.001 if c == 0 else zs[c] + 0.0015
        zb = z1 + 0.026 if c == NC - 1 else zs[c + 1] + 0.001
        sleeve_course(side, c, za, zb, *(LAP * (zz - zs[c]) / (zs[c + 1] - zs[c]) for zz in (za, zb)))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.faces.index_update()
sleeve_smooth = [f.index for f in sleeve_smooth]
sleeves_o = keep(mesh_obj("FacadeRoofSleeves", bm), M["tileshape"])
for i in sleeve_smooth:
    sleeves_o.data.polygons[i].use_smooth = True

# (item 1590: the lanterns' bar (FacadeBar), on two short arms out from the beam, taken away with the red and the grill's lanterns that hung
# from it; the fish lanterns item 1590 hung either side of the doorway on arms of their own, the game's, taken away by item 1621)

root = bpy.data.objects.new("Facade", None)
bpy.context.collection.objects.link(root)
for o in parts:
    o.parent = root
    print(o.name, tris([o]))

if PREVIEW:
    target = P(-0.3, 2.6, 0.4)
    cam = bpy.data.objects.new("PreviewCam", bpy.data.cameras.new("PreviewCam"))
    bpy.context.collection.objects.link(cam)
    cam.location = P(0.9, 3.6, 3.6)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 35
    bpy.context.scene.camera = cam
    for nm, loc, energy in (("Key", P(2.0, 4.0, 3.0), 4.0), ("Fill", P(-2.0, 2.0, 3.0), 1.5)):
        lt = bpy.data.objects.new(nm, bpy.data.lights.new(nm, "SUN"))
        lt.data.energy = energy
        bpy.context.collection.objects.link(lt)
        lt.location = loc
        lt.rotation_euler = (target - lt.location).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("PreviewWorld")
    world.color = (0.4, 0.38, 0.36)
    bpy.context.scene.world = world
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "facade.glb"), os.path.join(PROJECT, "blender", "facade.blend"), PREVIEW)
print("FACADE_DONE", tris(parts))
