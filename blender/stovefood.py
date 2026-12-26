"""
The kitchen's made-to-order dishes, and what they're served on (items 461, 469, 494, 1154, 1673; made anew for items 1824 and 1831, the owner's
「3D 食材都顯得太過簡陋」「看起來太虛、小小的…請做得豐富、飽滿一些」: they were a few flat colours each, small in the middle of their plates):
the rolled omelette, the omurice, two hand rolls, the chips, the tempura, the edamame, the cold tofu, the pickles; the egg-drop soup's face; what's
in the pans while the third cook makes them; the round plate, the omurice's oval, the soup's lacquered bowl; the cooked rice (in its bowl, in the
cooker, on the paddle) and the miso soup (in its bowl, in the ladle, in the pot); the freezer's crushed ice; what's in the cedar takeaway box
beside what was grilled; and what's on the rice-ball counter.

Made with the food's own kit (foodkit.py: its paint, relief, shade and third picture; docs/MODELING.md's density for food), one picture for all of
them, and drawn by the food's own shader (Stove.tsx). A thing's frame is its plate's: X along it to its customer's right, Y up off the plate's
floor (0), Z toward its customer; in the food's units (two to a metre at the bar: 0.02 a centimetre), and out in the model's metres (OUT: the
game draws them at its DISH_SCALE, 0.75). What's let fall into a heap (the chips, the pods, the tempura) lies as it fell (fall.py). Each dish is
its food (the node of its name: also on the fryer's rack, in the pans, in the takeaway's boxes) and what goes with it on its plate ("...Side").
Their ink's in them (garnish.py's `inked`).

  blender -b --factory-startup --python blender/stovefood.py -- <project>            (the model)
  blender -b --factory-startup --python blender/stovefood.py -- look <out dir>       (only drawn, to look at)
"""
import math
import os
import random
import re
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import foodlarder  # noqa: E402
import foodloose  # noqa: E402
import foodraw as R  # noqa: E402
import garnish as G  # noqa: E402
from foodkit import (F32, TAU, Food, Lathe, Page, Part, Patch, _round_square, askew, cells, crc, curve, cushion, fbm, finish, lens, loft, mix, noise,  # noqa: E402
                     ramp, rice, round_rod, slab, smooth, squircle, tube, turned, unit, xyz)

OUT = 2 / 3                     # the food's units to the model's metres


def at(q, k):
    return q.p[..., k]


def piece(patches, look, where=None, seed=0, name="", warm=(0.66, 0.44, 0.22), hollow=0.5, ridge=0.22, dense=1.0, foot=0.0):
    """a part painted by `look(q)`: its colour, how rough it is, how far its skin stands out; `foot`: how high up it's darker, near its plate"""
    m = np.eye(4) if where is None else np.asarray(where)

    def paint(q):
        col, rough, _ = look(q)
        col = np.broadcast_to(np.asarray(col, F32), q.u.shape + (3,))
        if foot:
            y = q.p @ m[1, :3].astype(F32) + F32(m[1, 3])
            col = col * mix(0.74, 1.0, smooth(-0.002, foot, y))[..., None]
        return finish(q, col, warm, hollow, ridge), np.clip(np.broadcast_to(np.asarray(rough, F32), q.u.shape), 0.12, 0.95), np.zeros(q.u.shape, F32), np.clip(q.cav, 0, 1)
    return Part(patches, paint, lambda q: np.broadcast_to(np.asarray(look(q)[2], F32), q.u.shape), where=m, seed=seed, name=name, dense=dense)


def lumps(patches, amp, f, seed):
    """the patches' own shape pushed about a little, the same at a point whichever patch it's met from (batter's never even)"""
    for p in patches:
        was = p.at

        def moved(u, v, was=was):
            q = was(u, v)
            return q + amp * 2 * (np.stack([fbm(q, f, seed + 40 * k, 2) for k in range(3)], -1) - 0.5)
        p.at = moved
    return patches


def disc(r, n, high=None, wave=None):
    """a flat round of `r`, n by n quads, its rim even (no pole, no fan); `high(k)` how it stands from its middle (0) to its rim (1), `wave(a)` its
    rim's own reach"""
    def on(u, v):
        a, k = _round_square(2 * u - 1, 2 * v - 1)
        a, k = a * TAU, np.clip(k, 0, 1.2)
        reach = r * k * (1 if wave is None else 1 + (wave(a) - 1) * k ** 2)
        return xyz(reach * np.cos(a), 0.0 if high is None else high(k), -reach * np.sin(a))
    g = np.linspace(0, 1, n + 1)
    return Patch(on, g, g, "top")


def lean(angles, t, b, gap=0.0006):
    """slices `2 t` thick and `2 b` high standing one against the next, each leaning back (to -x) by its angle: [(its middle along the row, how
    high that is, its angle)], none in another, each touching the one before it"""
    def corners(x, deg):
        c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        up = t * s + b * c
        return [(x + px * c - py * s, up + px * s + py * c) for px, py in ((-t, -b), (t, -b), (t, b), (-t, b))]

    def apart(p, q):
        best = -1e9
        for poly in (p, q):
            for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
                nx, ny = by - ay, ax - bx
                k = math.hypot(nx, ny)
                a, c = ([(x * nx + y * ny) / k for x, y in z] for z in (p, q))
                best = max(best, min(c) - max(a), min(a) - max(c))
        return best
    out = [(0.0, angles[0])]
    for deg in angles[1:]:
        lo, hi = out[-1][0], out[-1][0] + 4 * (t + b)
        for _ in range(40):
            mid = (lo + hi) / 2
            if apart(corners(*out[-1]), corners(mid, deg)) >= gap:
                hi = mid
            else:
                lo = mid
        out.append((hi, deg))
    pts = [p for x, d in out for p in corners(x, d)]
    mid = (min(p[0] for p in pts) + max(p[0] for p in pts)) / 2
    return [(x - mid, t * math.sin(math.radians(d)) + b * math.cos(math.radians(d)), d) for x, d in out]


def rope(q, line, half):
    """how far (in `half`s: 1 its edge) each point is from a line laid over it, seen from above: `line` its points (x, z)"""
    x, z = at(q, 0).ravel(), at(q, 2).ravel()
    best = np.full(x.shape, 1e9, F32)
    for a, b in line:
        best = np.minimum(best, (x - F32(a)) ** 2 + (z - F32(b)) ** 2)
    return (np.sqrt(best) / half).reshape(q.u.shape)


# =====================================================================
# From the stove
# =====================================================================

ROLL_Z, ROLL_Y, SLICE, ROUND = 0.052, 0.034, 0.029, 4.4       # the roll's half depth and half height, a slice's thickness, how square it is


def layers(q, seed, turns=3.7):
    """a rolled omelette cut across: its egg wound round and round, a thin browned skin between; what's outside it, its own browned face"""
    x, y, z = at(q, 0), at(q, 1) / ROLL_Y, at(q, 2) / ROLL_Z
    r = (np.abs(y) ** ROUND + np.abs(z) ** ROUND) ** (1 / ROUND)
    n = fbm(q.p, 30, seed + 1, 3)
    if q.tag[-1] == "x":
        w = fbm(q.p, 34, seed + 3, 2) - 0.5
        wound = r * turns + np.arctan2(y, z) / TAU + 0.35 * w
        d = np.abs(wound - np.round(wound)) / turns * 0.043
        line = smooth(0.0032, 0.0011, d) * smooth(0.1, 0.22, r)
        d1, _, who = cells(q.p, 100, seed + 7)
        pit = smooth(0.24, 0.1, d1) * (who > 0.68)
        col = mix((0.99, 0.79, 0.28), (1.0, 0.9, 0.52), smooth(0.28, 0.72, n))
        col = mix(col, mix((0.93, 0.68, 0.24), (0.78, 0.49, 0.14), smooth(0.4, 0.65, fbm(q.p, 22, seed + 9, 2))), line * 0.8)
        col = mix(col, (0.86, 0.6, 0.2), pit * 0.5)
        rim = smooth(0.9, 0.985, r)
        return mix(col, (0.85, 0.56, 0.17), rim * 0.85), 0.34, -0.0013 * line - 0.0012 * pit + 0.0012 * (n - 0.5) - 0.001 * rim
    b = fbm(q.p, (14, 44, 26), seed + 11, 4)
    col = mix((0.99, 0.79, 0.27), (0.96, 0.7, 0.2), smooth(0.3, 0.7, n))
    col = mix(col, (0.82, 0.5, 0.14), smooth(0.46, 0.66, b) * 0.8)
    col = mix(col, (0.62, 0.33, 0.09), smooth(0.64, 0.76, b) * 0.6)
    return col, 0.28 + 0.2 * (b - 0.5), 0.0018 * (b - 0.5) + 0.0012 * (n - 0.5)


def tamagoyaki():
    """a dashi-rolled omelette, thick, cut in five, each slice leaning on the one before it, their cut faces up"""
    def shape(c):
        y, z = c[..., 1], c[..., 2]
        s = np.maximum(np.abs(y), np.abs(z)) / np.maximum((np.abs(y) ** ROUND + np.abs(z) ** ROUND) ** (1 / ROUND), 1e-6)
        return xyz(c[..., 0] * SLICE / 2, y * s * ROLL_Y, z * s * ROLL_Z)
    row = turned("y", -28, (0.012, 0.0, -0.016))
    r, seed, parts = np.random.RandomState(461), crc("Tamagoyaki"), []
    for k, (x, y, deg) in enumerate(lean((4, 27, 37, 43, 47), SLICE / 2, ROLL_Y)):
        own = turned([("y", r.uniform(-3, 3)), ("z", deg)], 0, (x, y, r.uniform(-0.003, 0.003)))
        parts.append(piece(cushion(shape, 1, 2, 3), lambda q, s=seed: layers(q, s), where=row @ own, seed=seed + k, name="slice%d" % k,
                           warm=(0.72, 0.46, 0.18), hollow=0.45, foot=0.016))
    return Food("Tamagoyaki", parts)


def oroshi():
    """grated daikon squeezed into a mound, a little soy run into its top (the grilled fish's: garnish.py)"""
    return G.daikon("Oroshi", (0.078, 0.07, 0.042), peak=0.25)


OMU = (0.146, 0.09, 0.094)          # the omurice's half length and half width, and how high it is
ZIG = [(-0.115 + 0.214 * t, 0.034 * math.cos(3.25 * TAU * t) * (1 - 0.35 * (2 * t - 1) ** 2) - 0.013) for t in np.linspace(0, 1, 170)]


def omurice():
    """an omelette wrapped round its rice, plump, drawn in to its two ends, ketchup over it to and fro"""
    seed = crc("Omurice")

    def shape(c):
        s = squircle(xyz(c[..., 0], np.clip((c[..., 1] + 1) / 2, 0, 1), c[..., 2]), 2.3)
        x = s[..., 0]
        w = 1 - 0.36 * np.abs(x) ** 2.4
        return xyz(x * OMU[0] - 0.008, np.maximum(s[..., 1], 0) * OMU[2] * (1 - 0.2 * x * x), s[..., 2] * OMU[1] * w + 0.009 * (1 - x * x) - 0.013)

    def look(q):
        x, y, z = (at(q, 0) + 0.008) / OMU[0], at(q, 1), at(q, 2) + 0.009
        n = fbm(q.p, 13, seed + 1, 3)
        # (the egg's own folds where it's gathered in at its ends, running in to them; the browned film of the pan here and there)
        a = np.arctan2(z, 1.12 - np.abs(x)) * 9
        fold = noise(np.stack([a, np.sign(x) * 3 + 0 * a, x * 1.5], -1), 1.0, seed + 3) - 0.5
        ends = smooth(0.42, 0.9, np.abs(x))
        col = mix((0.98, 0.74, 0.14), (1.0, 0.86, 0.32), smooth(0.3, 0.7, n))
        col = mix(col, (0.92, 0.6, 0.13), smooth(0.56, 0.7, fbm(q.p, (20, 30, 46), seed + 5, 4)) * 0.6)
        col = mix(col, (0.9, 0.62, 0.12), smooth(0.05, -0.3, fold) * ends * 0.5)
        h = 0.007 * fold * ends + 0.0035 * (n - 0.5)
        # (the ketchup)
        wide = 0.0098 * (1 + 0.5 * (noise(q.p, 26, seed + 9) - 0.5))
        d = rope(q, ZIG, 1.0) / wide
        on = smooth(1.06, 0.92, d) * smooth(0.02, 0.04, y)
        ket = mix((0.66, 0.05, 0.02), (0.9, 0.16, 0.06), smooth(0.95, 0.2, d))
        return mix(col, ket, on), mix(0.3 + 0.1 * (n - 0.5), 0.15, on), h * (1 - on) + on * 0.0085 * np.sqrt(np.clip(1 - d * d, 0, 1))
    patches = [p for p in cushion(shape, 7, 2, 4, even=0.35) if not p.tag.endswith("-y")]
    return Food("Omurice", [piece(patches, look, seed=seed, name="egg", warm=(0.76, 0.46, 0.14), hollow=0.4, foot=0.02)])


def ketchup_rice(s, q):
    """fried rice red with ketchup, a pea here and there"""
    h, who, up = rice(q, s.seed + 3, 62.0)
    d1, _, own = cells(q.p, 31, s.seed + 9)
    pea = smooth(0.36, 0.3, d1) * (own > 0.7)
    col = mix(mix((0.94, 0.47, 0.15), (1.0, 0.74, 0.4), who), (0.74, 0.28, 0.06), smooth(0.45, 0.0, h) * 0.8)
    col = mix(col, mix((0.26, 0.47, 0.09), (0.56, 0.78, 0.26), smooth(0.34, 0.05, d1)), pea)
    return col, 0.28, 0.0, np.maximum(0.0078 * up, 0.012 * np.sqrt(np.clip(1 - (d1 / 0.36) ** 2, 0, 1)) * (pea > 0.1))


def omu_rice():
    """the rice run out from under it"""
    return G.Heap("OmuRice", 0.088, 0.066, 0.044, ketchup_rice, n=(3, 2), lump=0.26, f=2.2).food()


# =====================================================================
# From the board: the hand rolls
# =====================================================================

CONE, MOUTH, TIP = 0.166, 0.047, 0.0095


def nori(q, seed, a, y):
    """toasted seaweed wound on the slant: near black, green in it, its fibres, the edge of it"""
    n = fbm(q.p, (74, 74, 74), seed + 1, 3)
    m = fbm(q.p, 22, seed + 2, 3)
    col = mix(mix((0.03, 0.05, 0.035), (0.09, 0.14, 0.08), smooth(0.35, 0.72, n)), (0.12, 0.19, 0.1), smooth(0.5, 0.75, m) * 0.5)
    s = (a / TAU - 0.18 - 0.42 * y / CONE + 0.02 * (n - 0.5)) % 1
    seam = np.exp(-(np.minimum(s, 1 - s) / 0.022) ** 2)
    return mix(col, (0.2, 0.28, 0.16), seam * 0.6), 0.36 + 0.24 * (n - 0.5), 0.0016 * (n - 0.5) + 0.0028 * smooth(0.0, 0.06, s) * smooth(1.0, 0.7, s)


def stick(l, w, t, look, where, seed, name):
    """something cut in a stick, its long way up"""
    def shape(c):
        x, z = c[..., 0], c[..., 2]
        s = np.maximum(np.abs(x), np.abs(z)) / np.maximum((np.abs(x) ** 5 + np.abs(z) ** 5) ** 0.2, 1e-6)
        return xyz(x * s * w / 2, c[..., 1] * l / 2 + 0.12 * x * w, z * s * t / 2)
    return piece([p for p in cushion(shape, 1, 1, 1) if not p.tag.endswith("-y")], look, where=where, seed=seed, name=name, hollow=0.35)


def hand_roll(k, where):
    """one of them: a cone of nori full of rice, what's rolled in it out past its mouth"""
    seed = crc("HandRoll%d" % k)
    pts = [(0.0, 0.0), (TIP * 0.6, 0.0006), (TIP, 0.005), (TIP + (MOUTH - TIP) * 0.5, CONE * 0.45), (MOUTH, CONE * 0.985), (MOUTH - 0.0012, CONE), (MOUTH - 0.0042, CONE - 0.001),
           (MOUTH * 0.72, CONE + 0.008), (MOUTH * 0.4, CONE + 0.0125), (0.0, CONE + 0.014)]
    lathe = Lathe(pts, out=lambda u, y: 1 + 0.05 * np.cos(2 * TAU * u + 1.1 + k))
    w = lambda y: float(np.interp(y, lathe.Y(np.linspace(0, 1, 2001)), np.linspace(0, 1, 2001)))     # noqa: E731
    rings = [w(0.006), w(CONE * 0.24), w(CONE * 0.48), w(CONE * 0.73), w(CONE * 0.985), w(CONE + 0.0045)]

    def look(q):
        y, a, r = at(q, 1), np.arctan2(at(q, 2), at(q, 0)), np.hypot(at(q, 0), at(q, 2))
        c, rough, h = nori(q, seed, a, y)
        fill = smooth(CONE - 0.004, CONE - 0.001, y) * smooth(MOUTH - 0.002, MOUTH - 0.004, r)
        grain, wet, up = boiled(q, seed + 5, 66.0)
        return mix(c, grain, fill), mix(rough, wet, fill), mix(h, up, fill)
    parts = [piece(loft(lathe.body, [4, 8, 8, 8, 8, 8], rings), look, where=where, seed=seed, name="cone%d" % k, warm=(0.5, 0.42, 0.3), hollow=0.35)]

    def salmon(q):
        f = fbm(q.p, 26, seed + 7, 2)
        band = 0.5 + 0.5 * np.cos((at(q, 1) * 62 + at(q, 0) * 34 + 1.4 * f) * TAU)
        return mix(mix((0.97, 0.45, 0.2), (1.0, 0.6, 0.33), f), (1.0, 0.86, 0.72), smooth(0.84, 0.98, band) * 0.8), 0.2, 0.0014 * smooth(0.84, 0.98, band)

    def cucumber(q):
        skin = smooth(0.72, 0.86, at(q, 2) / 0.008 + 0.12 * (noise(q.p, 40, seed + 8) - 0.5))
        return mix(mix((0.84, 0.92, 0.62), (0.94, 0.97, 0.78), fbm(q.p, 40, seed + 9, 2)), (0.16, 0.36, 0.1), skin), 0.22, 0.0

    def egg(q):
        n = fbm(q.p, 40, seed + 11, 3)
        return mix(mix((0.98, 0.77, 0.25), (1.0, 0.88, 0.45), n), (0.84, 0.54, 0.16), smooth(0.8, 0.96, np.abs(at(q, 0)) / 0.0095) * 0.6), 0.32, 0.001 * (n - 0.5)
    for i, (look_, wd, th, x, z, tilt, side) in enumerate(((salmon, 0.024, 0.016, -0.014, 0.004, 5, 4), (egg, 0.019, 0.019, 0.014, 0.009, -4, 3), (cucumber, 0.015, 0.016, 0.004, -0.015, 2, -5))):
        up = (0.004, -0.004, 0.012)[i] * (1 if k else -0.6)
        parts.append(stick(0.062, wd, th, look_, where @ turned([("z", tilt), ("x", side)], 0, (x, CONE + 0.012 + up, z)), seed + 20 + i, "fill%d%d" % (k, i)))
    return parts


def tucked(k):
    """where the leaf of shiso goes that's tucked in behind them, its toothed edge out over the rice"""
    # (its length up out of the mouth, its upper face out toward the top)
    m = np.eye(4)
    m[:3, :3] = np.asarray(((0, 0, -1), (1, 0, 0), (0, -1, 0)), np.float64) * 0.56
    m[:3, 3] = (0.002, CONE + 0.004, -0.027)
    return laid(k) @ m


def laid(k):
    """where each of the two rolls lies: side by side, their mouths toward the customer"""
    half = math.degrees(math.atan((MOUTH - TIP) / CONE))
    x, z, way = ((-0.0125, -0.094, -16), (0.0135, -0.086, 18))[k]
    m = turned([("y", 40 + 170 * k), ("x", 90 - half), ("y", way)], 0)
    # (lying on its side: let down till it's on the plate)
    a = np.linspace(0, TAU, 64)
    rim = np.concatenate([xyz(r * np.cos(a), np.full(64, y), -r * np.sin(a)) for r, y in ((TIP, 0.005), (MOUTH * 1.05, CONE * 0.985))])
    m[:3, 3] = (x, -float((rim @ m[:3, :3].T)[:, 1].min()), z)
    return m


def hand_rolls():
    return Food("HandRoll", [p for k in range(2) for p in hand_roll(k, laid(k))])


def gari(s, q):
    """pickled ginger in thin folded slices"""
    n = fbm(q.p, 24, s.seed + 3, 3)
    f = fbm(q.p + 0.02 * (n - 0.5)[..., None], (34, 60, 34), s.seed + 5, 2)
    fold = np.abs(np.sin(f * 17))
    col = ramp(fold + 0.25 * (n - 0.5), (0.05, (0.88, 0.46, 0.44)), (0.4, (0.98, 0.7, 0.64)), (0.9, (1.0, 0.87, 0.8)))
    return col, 0.24, 0.0, 0.007 * fold


def ginger():
    return G.Heap("Gari", 0.07, 0.056, 0.032, gari, n=(3, 2), lump=0.24, f=2.4).food()


# =====================================================================
# From the fryer
# =====================================================================

CHIP = 0.0104                       # half a chip's thickness: 1 cm of potato at the bar


def chip(k):
    """a chip of potato, cut square, fried: crisp along its edges and at its ends, a little bent"""
    r, seed = np.random.RandomState(crc("Chip%d" % k)), crc("Chip%d" % k)
    l, wide, bow, cut = 0.077 * (0.88, 1.0, 1.08, 0.72)[k], r.uniform(0.92, 1.12), r.uniform(0.004, 0.009) * (-1) ** k, r.uniform(-0.5, 0.5)

    def shape(c):
        x, y = c[..., 0], c[..., 1]
        s = np.maximum(np.abs(x), np.abs(y)) / np.maximum((np.abs(x) ** 6 + np.abs(y) ** 6) ** (1 / 6), 1e-6)
        z = c[..., 2]
        end = 1 - 0.1 * np.abs(z) ** 6
        return xyz(x * s * CHIP * wide * end + bow * (1 - z * z), y * s * CHIP * end, z * l + cut * x * CHIP)

    def look(q):
        z = at(q, 2) / l
        x, y = np.abs(at(q, 0) - bow * (1 - z * z)) / (CHIP * wide), np.abs(at(q, 1)) / CHIP
        n = fbm(q.p, 34, seed + 1, 4)
        d1, _, who = cells(q.p, 95, seed + 5)
        blister = smooth(0.42, 0.15, d1) * (who > 0.5)
        crisp = np.clip(0.75 * smooth(0.5, 1.0, np.minimum(x, y)) + 0.7 * smooth(0.82, 1.0, np.abs(z)) + 1.5 * (n - 0.46) + 0.2 * blister, 0, 1)
        col = ramp(crisp, (0.0, (1.0, 0.87, 0.47)), (0.3, (0.98, 0.76, 0.31)), (0.65, (0.88, 0.55, 0.17)), (1.0, (0.67, 0.35, 0.09)))
        g1, _, own = cells(q.p, 64, seed + 9)
        salt = smooth(0.17, 0.1, g1) * (own > 0.62)
        return mix(col, (1.0, 0.99, 0.95), salt * 0.9), mix(0.46, 0.3, salt), 0.0022 * blister + 0.003 * (n - 0.5) + 0.0022 * salt
    return Food("Chip%d" % k, [piece(cushion(shape, 1, 1, 2 if k == 3 else 3), look, seed=seed, name="chip", warm=(0.74, 0.46, 0.18), hollow=0.35)])


def batter(q, seed, f=46.0):
    """tempura's batter: how high its crumbs stand, and their colour: pale crisp crumbs, golden between them, a few browned"""
    w = 0.012 * np.stack([fbm(q.p, 40, seed + 21 + k, 2) - 0.5 for k in range(3)], -1)
    d1, d2, who = cells(q.p + w, f, seed + 1)
    e1, _, own = cells(q.p - w, f * 2.1, seed + 3)
    n = fbm(q.p, 30, seed + 5, 3)
    big, small = smooth(0.66, 0.2, d1) * (0.25 + 0.75 * who), smooth(0.56, 0.2, e1) * smooth(0.35, 0.8, own)
    h = np.clip(0.75 * big + 0.42 * small + 0.5 * (n - 0.5), 0, 1.2)
    col = ramp(h, (0.0, (0.91, 0.64, 0.27)), (0.22, (0.97, 0.78, 0.42)), (0.55, (0.99, 0.88, 0.59)), (1.0, (1.0, 0.95, 0.77)))
    brown = np.maximum(smooth(0.78, 0.9, who) * smooth(0.45, 0.2, d1) * 0.55, smooth(0.6, 0.75, fbm(q.p, 13, seed + 31, 3)) * 0.45)
    return mix(col, (0.86, 0.56, 0.2), brown), h


def prawn(k):
    """a prawn fried straight in its batter, its red tail out of it"""
    seed = crc("Prawn%d" % k)
    l, bow = 0.158 * (1.0, 0.95, 1.05)[k], (0.012, -0.007, 0.015)[k]
    line = lambda t: xyz((np.asarray(t) - 0.5) * l, bow * (1 - (2 * np.asarray(t) - 1) ** 2) * 0.35, bow * (1 - (2 * np.asarray(t) - 1) ** 2))      # noqa: E731
    stout = curve((0, 0.021), (0.2, 0.0262), (0.55, 0.0248), (0.86, 0.0185), (1, 0.0125))

    def look(q):
        col, h = batter(q, seed)
        x = at(q, 0) / l + 0.5
        # (the prawn's own colour through it where it's thin, in its bands, most of all by its tail)
        pink = smooth(0.35, 0.9, np.sin((x * 6.2 + 0.1) * TAU) * 0.5 + 0.5) * smooth(0.4, 0.1, h) * smooth(0.2, 0.9, x)
        return mix(col, (0.97, 0.5, 0.26), pink * 0.7), 0.52, 0.0135 * h
    parts = [piece(lumps(tube(line, stout, 8, side=0.036, blunt=(2.2, 2.0)), 0.0072, 27, seed + 9), look, seed=seed, name="prawn", warm=(0.78, 0.52, 0.24), hollow=0.45)]

    def tail(q):
        a, b = np.abs(2 * q.u - 1), q.v
        n = fbm(q.p, (30, 90, 90), seed + 11, 3)
        rib = smooth(0.24, 0.06, np.abs(np.mod(q.u * 5, 1) - 0.5))
        return mix(mix((0.95, 0.42, 0.16), (0.74, 0.13, 0.05), smooth(0.25, 0.95, b + 0.3 * (n - 0.5))), (1.0, 0.66, 0.4), rib * 0.35 * (1 - b)), 0.3, 0.0011 * rib - 0.001 * a
    for i, way in enumerate((-22, 20)):
        fan = lambda a, b: xyz(0.05 * b * (1 - 0.18 * (2 * a - 1) ** 2), 0.004 * b, (2 * a - 1) * (0.0055 + 0.0125 * np.sin(np.clip(b, 0, 1) * 2.0)))        # noqa: E731
        thick = lambda a, b: 0.0032 * np.clip(4 * a * (1 - a), 0, 1) ** 0.5 * np.clip(1 - b, 0, 1) ** 0.4 + 0 * a        # noqa: E731
        parts.append(piece(lens(fan, thick, 2, 2, "tail"), tail, where=turned([("x", 14 * (1 - 2 * i)), ("y", way)], 0, (l * 0.47, float(line(np.float32(0.97))[1]), float(line(np.float32(0.97))[2]))),
                           seed=seed + 30 + i, name="tail%d" % i, warm=(0.6, 0.2, 0.1)))
    return Food("Prawn%d" % k, parts)


def sweet_cut():
    """a round of sweet potato in batter, its purple skin and yellow flesh through it"""
    seed = crc("SweetCut")
    r, high = 0.05, 0.023
    lathe = Lathe(slab(r, high, 0.0085, dome=0.0015), out=lambda u, y: 1 + 0.07 * np.cos(2 * TAU * u) + 0.03 * np.cos(3 * TAU * u + 1), n=8)

    def look(q):
        col, h = batter(q, seed, 40.0)
        k = np.hypot(at(q, 0), at(q, 2)) / r
        thin = smooth(0.62, 0.2, h)
        under = mix(mix((1.0, 0.8, 0.32), (0.99, 0.87, 0.5), fbm(q.p, 24, seed + 13, 2)), (0.5, 0.16, 0.26), smooth(0.87, 0.95, k))
        return mix(col, under, thin * 0.85), 0.5, 0.0085 * h
    return Food("SweetCut", [piece(lumps(lathe.patches(), 0.003, 20, seed + 9), look, seed=seed, name="cut", warm=(0.78, 0.52, 0.24), hollow=0.45)])


def leaf_fried():
    """a leaf of shiso fried in batter, mostly on its one side: green through the crumbs, curled"""
    seed, l = crc("LeafFried"), 0.112
    half = curve((0, 0.003), (0.12, 0.026), (0.38, 0.04), (0.7, 0.03), (0.92, 0.011), (1, 0.003))

    def sheet(a, b):
        w = half(np.clip(b, 0, 1)) * (1 + 0.12 * np.sin(b * 21) * np.abs(2 * a - 1))
        x = 2 * a - 1
        return xyz((b - 0.5) * l, 0.012 * x * x + 0.008 * np.sin(b * 4.4) + 0.003 * np.sin(b * 11 + 2 * a), -x * w)
    thick = lambda a, b: 0.0052 * np.clip(4 * a * (1 - a), 0, 1) ** 0.45 * np.clip(1 - np.abs(2 * b - 1) ** 8, 0, 1)       # noqa: E731

    def look(q):
        col, h = batter(q, seed, 52.0)
        x, z = at(q, 0) / l + 0.5, np.abs(at(q, 2))
        c = (x - 0.62 * z / l) * 6
        vein = np.maximum(smooth(0.1, 0.03, np.abs(c - np.round(c))) * smooth(0.001, 0.005, z), smooth(0.0032, 0.001, z))
        green = mix(mix((0.13, 0.3, 0.07), (0.3, 0.5, 0.14), fbm(q.p, 26, seed + 13, 3)), (0.55, 0.68, 0.32), vein * 0.6)
        bare = smooth(0.42, 0.2, h) * (0.9 if q.tag.endswith("front") else 0.6)
        return mix(col, green, bare), mix(0.56, 0.4, bare), 0.0065 * h * (1 - 0.6 * bare) + 0.001 * vein
    return Food("LeafFried", [piece(lens(sheet, thick, 2, 3, "leaf"), look, seed=seed, name="leaf", warm=(0.6, 0.5, 0.25), hollow=0.45)])


# the plates' inside, up from their floor (0), as their own faces have it: flat, then straight up to the lip; by how far out, and an oval's length
# to its width
OVAL = 0.2025 / 0.1425
WALLS = {"DishPlate": (0.0975, 0.1305, 0.0152, 1.0), "OmuPlate": (0.1065, 0.135, 0.0148, OVAL)}


def floor_at(plate, x, z):
    a, b, high, long = WALLS[plate]
    return np.clip((np.hypot(np.asarray(x) / long, z) - a) / (b - a), 0, 1.25) * high


def paper(name, a, b, way, look, at_=(0.0, 0.0)):
    """a sheet of paper laid in the round plate, up its side where it reaches it, its corners off it"""
    t, seed = math.radians(way), crc(name)

    def on(u, v):
        x, z = (u - 0.5) * a, (0.5 - v) * b
        X, Z = x * math.cos(t) + z * math.sin(t) + at_[0], -x * math.sin(t) + z * math.cos(t) + at_[1]
        r = np.hypot(X, Z)
        crumple = 0.0035 * fbm(xyz(X, 0, Z), 15, seed, 2) * smooth(0.05, 0.12, r)
        return xyz(X, floor_at("DishPlate", X, Z) + 0.0016 + crumple + 0.08 * np.clip(r - 0.112, 0, 1), Z)
    def drawn(q):
        # (its edge drawn in the picture: a line's mesh under it went down into the plate's side)
        col, rough, h = look(q)
        off = np.minimum(np.minimum(q.u, 1 - q.u) * a, np.minimum(q.v, 1 - q.v) * b)
        return mix(col, (0.2, 0.135, 0.1), smooth(0.0044, 0.0026, off)), rough, h
    g = np.linspace(0, 1, 7)
    return Food(name, [piece([Patch(on, g, g, "sheet")], drawn, seed=seed, name=name, warm=(0.75, 0.66, 0.55), hollow=0.3)])


def fries_paper():
    """greaseproof paper, the chips' oil soaked into it here and there"""
    def look(q):
        n = fbm(q.p, 40, 5, 3)
        oil = smooth(0.52, 0.66, fbm(q.p, 11, 9, 3)) * smooth(0.13, 0.05, np.hypot(at(q, 0), at(q, 2)))
        # (its printed check, thin red lines)
        g = np.minimum(np.abs(np.mod(q.u * 9, 1) - 0.5), np.abs(np.mod(q.v * 9, 1) - 0.5))
        col = mix(mix((0.95, 0.92, 0.84), (0.99, 0.97, 0.91), n), (0.83, 0.33, 0.25), smooth(0.075, 0.035, g) * 0.55)
        return mix(col, (0.9, 0.78, 0.52), oil * 0.55), 0.6 - 0.25 * oil, 0.0016 * (n - 0.5)
    return paper("FriesPaper", 0.2, 0.2, 24, look)


def tempura_paper():
    """the folded white sheet under tempura (天紙): one corner turned over the other, not quite on it"""
    def look(q):
        n = fbm(q.p, 40, 15, 3)
        # (the turned-over half's edge, across it from corner to corner)
        d = (q.u - q.v * 0.86 - 0.05) * 0.18
        over = smooth(-0.0012, 0.0012, d)
        oil = smooth(0.54, 0.68, fbm(q.p, 10, 19, 3)) * smooth(0.12, 0.04, np.hypot(at(q, 0), at(q, 2)))
        col = mix(mix((0.9, 0.895, 0.875), (0.99, 0.985, 0.965), n * 0.5 + 0.5 * over), (0.7, 0.67, 0.62), np.exp(-((d + 0.0016) / 0.0022) ** 2) * 0.6)
        return mix(col, (0.93, 0.86, 0.68), oil * 0.45), 0.62, 0.0012 * (n - 0.5) + 0.0022 * over
    return paper("TempuraPaper", 0.196, 0.176, -18, look)


def ketchup(s, q):
    a, r = np.arctan2(at(q, 2), at(q, 0)), np.hypot(at(q, 0), at(q, 2)) / (s.l / 2)
    turn = np.cos((r * 2.0 - a / TAU) * TAU)
    return mix((0.66, 0.05, 0.02), (0.9, 0.16, 0.06), smooth(-0.7, 0.7, turn)), 0.15, 0.0, 0.0055 * turn * smooth(1.05, 0.6, r)


# =====================================================================
# From the board: the small dishes
# =====================================================================

def pod(k):
    """a pod of edamame, two beans standing out in it or three, its down and its salt"""
    seed = crc("Pod%d" % k)
    r = np.random.RandomState(seed)
    three = k == 2
    l, wide, bend = (0.088, 0.082, 0.108, 0.092)[k], 0.0178 * r.uniform(0.95, 1.06), 0.011 * (-1) ** k
    beans, fat = ((0.225, 0.5, 0.775), 0.082) if three else ((0.3, 0.7), 0.112)
    bulge = lambda b: np.max([np.exp(-((b - c) / fat) ** 2) for c in beans], axis=0)       # noqa: E731
    # (its two ends snipped off, as they're served for the salt to get in)
    half = curve((0, 0.42), (0.08, 0.6), (0.2, 0.9), (0.5, 0.97), (0.8, 0.9), (0.92, 0.62), (1, 0.42))

    def sheet(a, b):
        x = 2 * a - 1
        w = wide * half(np.clip(b, 0, 1)) * (0.86 + 0.14 * bulge(b))
        return xyz((b - 0.5) * l, 0.0, -x * w + bend * (1 - (2 * b - 1) ** 2))
    thick = lambda a, b: 0.0145 * np.clip(4 * a * (1 - a), 0, 1) ** 0.6 * (0.55 + 0.45 * bulge(b)) * np.clip(1 - np.abs(2 * b - 1) ** 6, 0, 1) ** 0.5     # noqa: E731

    def look(q):
        a, b = 2 * q.u - 1, q.v
        n = fbm(q.p, 26, seed + 1, 3)
        down = noise(q.p, (150, 60, 200), seed + 3)
        # (each bean shows through its pod: its round back lit, the skin drawn in all about it)
        d = np.min([np.hypot((b - c) / fat * 0.72, a * 1.02) for c in beans], axis=0)
        bean, ring = np.sqrt(np.clip(1 - d * d, 0, 1)), np.exp(-((d - 1.1) / 0.24) ** 2)
        col = mix((0.33, 0.55, 0.11), (0.47, 0.68, 0.19), smooth(0.3, 0.7, n))
        col = mix(col, mix((0.55, 0.76, 0.24), (0.74, 0.88, 0.4), smooth(0.35, 1.0, bean)), smooth(0.0, 0.5, bean) * 0.85)
        col = mix(col, (0.25, 0.45, 0.07), ring * 0.4)
        # (its seam, thick along its one side; its stalk's end and its tip browned)
        col = mix(col, (0.68, 0.8, 0.36), smooth(0.86, 0.97, a) * 0.6)
        col = mix(col, (0.5, 0.36, 0.14), np.maximum(smooth(0.06, 0.0, b), smooth(0.95, 1.0, b)) * 0.85)
        col = mix(col, (0.52, 0.42, 0.15), smooth(0.68, 0.78, fbm(q.p, 50, seed + 7, 2)) * 0.45)
        g1, _, own = cells(q.p, 66, seed + 9)
        salt = smooth(0.2, 0.12, g1) * (own > 0.5)
        return mix(col, (1.0, 1.0, 0.97), salt * 0.9), mix(0.4 + 0.14 * down, 0.3, salt), 0.0055 * bean - 0.001 * ring + 0.0007 * (down - 0.5) + 0.0024 * salt
    return Food("Pod%d" % k, [piece(lens(sheet, thick, 2, 6 if three else 4, "pod"), look, seed=seed, name="pod", warm=(0.45, 0.5, 0.16), hollow=0.35)])


TOFU = (0.082, 0.066, 0.063)        # the tofu's half length, its height, its half depth


def hiyayakko():
    """a block of cold silken tofu, soy run over it"""
    seed = crc("Hiyayakko")

    def shape(c):
        s = squircle(c, 11.0)
        return xyz(s[..., 0] * TOFU[0], (s[..., 1] + 1) / 2 * TOFU[1], s[..., 2] * TOFU[2] * (1 - 0.02 * s[..., 1]))
    # (where the soy runs down its sides, seen from before and from behind: how far along, how wide, how far down it's got)
    runs = {1: ((-0.047, 0.0036, 0.031), (-0.03, 0.0026, 0.047), (0.007, 0.0044, 0.013), (0.062, 0.003, 0.037)), -1: ((-0.05, 0.004, 0.02), (0.018, 0.003, 0.041))}

    def look(q):
        x, y, z = at(q, 0), at(q, 1), at(q, 2)
        n = fbm(q.p, 17, seed + 1, 3)
        d1, _, who = cells(q.p, 88, seed + 3)
        pore = smooth(0.2, 0.08, d1) * (who > 0.6)
        col = mix((0.95, 0.925, 0.86), (1.0, 0.99, 0.955), smooth(0.25, 0.7, n))
        # (the soy: round what's on it, over its edge in a few runs, each fuller at its end)
        top = smooth(TOFU[1] - 0.012, TOFU[1] - 0.002, y)
        r = np.hypot(x / 1.3 + 0.004, z) / 0.047 + 0.8 * (fbm(q.p, 21, seed + 5, 2) - 0.5)
        soy = smooth(1.08, 0.94, r) * top
        w = 0.005 * (noise(q.p, 22, seed + 7) - 0.5) + 0.0024 * (noise(q.p, 70, seed + 8) - 0.5)
        for s, some in runs.items():
            for rx, rw, end in some:
                up = np.clip((y - end) / (TOFU[1] - end), 0, 1)
                wide = rw * (0.62 + 0.75 * np.exp(-((y - end - rw) / (rw * 1.8)) ** 2) + 0.9 * smooth(0.72, 1.0, up))
                d = np.hypot((x + w - rx) / wide, np.minimum(y - end - rw * 1.25, 0) / (rw * 1.25))
                soy = np.maximum(soy, smooth(1.12, 0.88, d) * smooth(0.0, 0.012, z * s - 0.018))
        rim = smooth(0.15, 0.6, soy) * smooth(1.0, 0.7, soy)
        brown = mix((0.55, 0.29, 0.09), (0.3, 0.12, 0.03), np.clip(rim * 0.7 + 0.7 * smooth(0.3, 0.7, n), 0, 1))
        return mix(mix(col, (0.86, 0.82, 0.73), pore * 0.6), brown, soy * 0.9), mix(0.34, 0.15, soy), 0.0018 * (n - 0.5) - 0.0012 * pore + 0.002 * soy
    return Food("Hiyayakko", [piece([p for p in cushion(shape, 5, 2, 4) if not p.tag.endswith("-y")], look, seed=seed, name="tofu", warm=(0.72, 0.62, 0.48), hollow=0.35, foot=0.014)])


def soy_pool():
    """the soy run off it, thin over the plate"""
    seed = crc("SoyPool")
    wave = lambda a: 1 + 0.07 * np.sin(2 * a + 0.8) + 0.05 * np.sin(5 * a + 2) + 0.035 * np.sin(7 * a)       # noqa: E731

    def look(q):
        n, k = fbm(q.p, 18, seed, 2), np.hypot(at(q, 0) / 1.22, at(q, 2)) / 0.078
        return mix(mix((0.23, 0.09, 0.025), (0.36, 0.16, 0.05), n), (0.6, 0.35, 0.14), smooth(0.86, 1.02, k)), 0.13, 0.0
    face = disc(0.078, 4, lambda k: 0.0018 - 0.0008 * np.clip(k, 0, 1) ** 8, wave)
    was = face.at
    face.at = lambda u, v: was(u, v) * np.asarray((1.22, 1, 1), F32)
    return Food("SoyPool", [piece([face], look, seed=seed, name="soy", hollow=0.2, ridge=0.1)])


def half_moon(k, where):
    """a slice of yellow pickled radish (沢庵), half a round, standing on its cut edge"""
    R, t, seed = 0.046, 0.0066, crc("Takuan")

    def shape(c):
        a, h = c[..., 2], (np.clip(c[..., 1], -1.2, 1) + 1) / 2
        b = h * math.radians(60)
        s = 1 - 0.09 * np.abs(c[..., 0]) ** 3 * smooth(0.6, 1.0, np.maximum(np.abs(a), h))
        return xyz(c[..., 0] * t, (np.sin(b) * R + 0.16 * R * (1 - a * a) * h * h) * s - R / 2, a * R * np.cos(b) * s)

    def look(q):
        y, z = at(q, 1) + R / 2, at(q, 2)
        r, a = np.hypot(y, z) / R, np.arctan2(y, z)
        thread = noise(np.stack([np.cos(a) * 12, np.sin(a) * 12, r * 1.4], -1), 1.4, seed + 3)
        n = fbm(q.p, 26, seed + 5 + k, 3)
        col = mix((0.96, 0.74, 0.12), (1.0, 0.88, 0.34), smooth(0.25, 0.75, n))
        col = mix(col, (1.0, 0.95, 0.6), thread * 0.4 * smooth(0.2, 0.6, r))
        col = mix(col, (0.87, 0.6, 0.07), np.exp(-((r - 0.86) / 0.035) ** 2) * 0.55)
        return mix(col, (0.86, 0.57, 0.08), smooth(0.96, 1.0, r) * 0.6), 0.22 + 0.2 * (n - 0.5), 0.0014 * thread
    return piece(cushion(shape, 1, 2, 2), look, where=where, seed=seed + k, name="moon%d" % k, warm=(0.82, 0.52, 0.1), hollow=0.35, foot=0.01)


def cuke_round(k, where):
    """a round of pickled cucumber, its wet flesh, its seeds, its dark skin"""
    R, t, seed = 0.029, 0.0058, crc("CukeRound")

    def shape(c):
        s = squircle(xyz(c[..., 1], 0 * c[..., 0], c[..., 2]), 2.0)
        e = 1 - 0.08 * np.abs(c[..., 0]) ** 4 * smooth(0.7, 1.0, np.hypot(s[..., 0], s[..., 2]))
        return xyz(c[..., 0] * t, s[..., 0] * R * e, s[..., 2] * R * e)

    def look(q):
        y, z = at(q, 1), at(q, 2)
        r, a = np.hypot(y, z) / R, np.arctan2(y, z) + k * 1.3
        n = fbm(q.p, 34, seed + k, 3)
        lobe = np.abs(np.mod(a / TAU * 3, 1) - 0.5) * 2
        seeds = np.exp(-((np.mod(a / TAU * 21, 1) - 0.5) / 0.24) ** 2) * np.exp(-((r - 0.42) / 0.11) ** 2) * smooth(0.05, 0.4, lobe)
        col = mix((0.76, 0.86, 0.46), (0.9, 0.95, 0.68), smooth(0.25, 0.75, n))
        col = mix(col, (0.66, 0.79, 0.36), smooth(0.62, 0.4, r) * 0.55)
        col = mix(col, (0.98, 0.98, 0.84), seeds * 0.8)
        col = mix(col, (0.55, 0.72, 0.25), smooth(0.8, 0.92, r) * 0.7)
        skin = 1.0 if q.tag[-1] != "x" else smooth(0.9, 0.955, r)
        stripe = smooth(0.4, 0.66, noise(np.stack([a * 5, 0 * a, 0 * a], -1), 1.0, seed + 9))
        return mix(col, mix((0.08, 0.24, 0.06), (0.36, 0.55, 0.17), stripe), skin), 0.2 + 0.15 * (n - 0.5), 0.0012 * seeds
    return piece(cushion(shape, 1, 2, 2), look, where=where, seed=seed + k, name="round%d" % k, warm=(0.5, 0.55, 0.2), hollow=0.35, foot=0.008)


def shibazuke(s, q, f=58):
    """aubergine and cucumber chopped and pickled red with shiso"""
    h, who, rim = G.shreds(s, q, f, 15)
    n = fbm(q.p, 30, s.seed + 5, 3)
    col = ramp(who, (0.15, (0.44, 0.05, 0.2)), (0.4, (0.68, 0.1, 0.32)), (0.62, (0.87, 0.27, 0.47)), (0.8, (0.62, 0.12, 0.3)), (0.9, (0.42, 0.4, 0.16)))
    return mix((0.2, 0.015, 0.08), col * (0.8 + 0.35 * h)[..., None], smooth(0.02, 0.5, h)), 0.18 + 0.12 * (n - 0.5), 0.0, 0.009 * (h - 0.5)


def tsukemono():
    """three pickles: half-moons of takuan leaning in a row, rounds of cucumber in another before them, a heap of shibazuke"""
    parts = []
    row = turned("y", -10, (-0.022, 0.0, -0.043))
    for k, (x, y, deg) in enumerate(lean((3, 20, 29, 34, 37), 0.0068, 0.0232)):
        parts.append(half_moon(k, row @ turned([("y", (0, -4, 3, -2, 2)[k]), ("z", deg)], 0, (x, y, (0, 0.004, -0.002, 0.003, -0.001)[k]))))
    row = turned("y", 14, (-0.036, 0.0, 0.036))
    for k, (x, y, deg) in enumerate(lean((26, 48, 56, 61, 64, 66), 0.006, 0.0288)):
        parts.append(cuke_round(k, row @ turned([("z", deg)], 0, (x, y, (0.0, 0.003, -0.003, 0.002, -0.002, 0.001)[k]))))
    parts.append(G.Heap("Shibazuke", 0.1, 0.086, 0.052, shibazuke, n=(3, 3), lump=0.24, f=2.3, where=turned("y", -30, (0.064, 0.0, 0.014))).part())
    return Food("Tsukemono", parts)


# =====================================================================
# In the pans, in the bowl
# =====================================================================

def egg_drop():
    """the egg-drop soup's face: the egg in ribbons through a clear golden broth, scallion on it"""
    seed = crc("EggDrop")

    def look(q):
        w = 0.05 * np.stack([fbm(q.p, 9, seed + k, 2) - 0.5 for k in range(3)], -1)
        a = np.abs(2 * fbm(q.p + w, (16, 16, 30), seed + 11, 3) - 1)
        b = np.abs(2 * fbm(q.p - w, (32, 32, 20), seed + 13, 2) - 1)
        egg = np.clip(smooth(0.2, 0.04, a) + 0.7 * smooth(0.13, 0.02, b), 0, 1)
        n = fbm(q.p, 12, seed + 5, 3)
        col = mix((0.72, 0.42, 0.1), (0.88, 0.6, 0.2), n)
        col = mix(col, mix((1.0, 0.84, 0.36), (1.0, 0.96, 0.76), smooth(0.3, 0.7, fbm(q.p, 40, seed + 7, 2))), egg)
        d1, _, who = cells(q.p, 34, seed + 9)
        ring = np.exp(-((d1 - 0.2) / 0.07) ** 2) * (who > 0.6)
        col = mix(col, mix((0.22, 0.47, 0.1), (0.62, 0.8, 0.32), who * 2 - 1), ring)
        return col, mix(0.14, 0.34, egg), 0.0042 * egg + 0.0035 * ring
    return Food("EggDropTop", [piece([disc(0.075, 4)], look, seed=seed, name="soup", warm=(0.7, 0.42, 0.14), hollow=0.35)])


def pan_egg():
    """beaten egg spread thin over the frying pan, setting: lacy and browned at its rim, wet yet in its middle"""
    seed = crc("PanEgg")
    wave = lambda a: 1 + 0.035 * np.sin(3 * a + 1) + 0.022 * np.sin(5 * a + 2.2) + 0.012 * np.sin(11 * a)       # noqa: E731

    def look(q):
        k = np.hypot(at(q, 0), at(q, 2)) / 0.135
        n = fbm(q.p, 16, seed + 1, 4)
        d1, _, who = cells(q.p, 46, seed + 3)
        bub = smooth(0.42, 0.3, d1) * (who > 0.62) * smooth(0.3, 0.6, k)
        # (the marks of the chopsticks drawn through it)
        s = fbm(q.p + 0.03 * (n - 0.5)[..., None], (10, 10, 34), seed + 7, 2)
        col = mix((1.0, 0.76, 0.17), (1.0, 0.88, 0.4), smooth(0.35, 0.65, s))
        col = mix(col, (0.93, 0.62, 0.16), smooth(0.8, 0.97, k + 0.25 * (n - 0.5)) * 0.8)
        col = mix(col, (0.7, 0.4, 0.1), smooth(0.92, 1.0, k + 0.3 * (n - 0.5)) * 0.7)
        return mix(col, (0.9, 0.62, 0.2), bub * 0.45), mix(0.16, 0.4, smooth(0.35, 0.8, k)), 0.0042 * bub + 0.004 * (s - 0.5)
    return Food("PanEgg", [piece([disc(0.135, 6, lambda k: 0.0075 * (1 - np.clip(k, 0, 1) ** 10), wave)], look, seed=seed, name="egg", warm=(0.78, 0.48, 0.14), hollow=0.35)])


def pan_roll():
    """the rolled omelette on its way: a thin sheet of egg over the square pan, rolled up at its far end"""
    seed = crc("PanRoll")

    def sheet(c):
        s = squircle(c, 9.0)
        return xyz(s[..., 0] * 0.09, (s[..., 1] + 1) / 2 * 0.0085, s[..., 2] * 0.12)

    def look(q):
        n, b = fbm(q.p, 15, seed + 1, 4), fbm(q.p, 36, seed + 5, 3)
        d1, _, who = cells(q.p, 44, seed + 3)
        bub = smooth(0.4, 0.28, d1) * (who > 0.68)
        col = mix((1.0, 0.77, 0.18), (1.0, 0.88, 0.42), smooth(0.35, 0.65, n))
        return mix(col, (0.86, 0.55, 0.15), np.clip(smooth(0.58, 0.72, b) * 0.6 + bub * 0.35, 0, 1)), 0.22 + 0.2 * (b - 0.5), 0.0036 * bub + 0.003 * (n - 0.5)

    def roll(c):
        y, z = c[..., 1], c[..., 2]
        s = np.maximum(np.abs(y), np.abs(z)) / np.maximum(np.hypot(y, z), 1e-6)
        return xyz(c[..., 0] * 0.087, y * s * 0.026 + 0.0305, z * s * 0.031 - 0.082)

    def rolled(q):
        b, n = fbm(q.p, (12, 40, 40), seed + 11, 4), fbm(q.p, 30, seed + 13, 3)
        if q.tag[-1] == "x":
            y, z = (at(q, 1) - 0.0305) / 0.026, (at(q, 2) + 0.082) / 0.031
            wound = np.hypot(y, z) * 3.2 + np.arctan2(y, z) / TAU
            line = smooth(0.17, 0.07, np.abs(wound - np.round(wound)))
            return mix((1.0, 0.85, 0.4), (0.84, 0.56, 0.18), line * 0.8), 0.34, -0.0012 * line
        col = mix((0.99, 0.78, 0.25), (0.96, 0.7, 0.19), n)
        return mix(col, (0.78, 0.46, 0.12), smooth(0.48, 0.68, b) * 0.8), 0.26, 0.002 * (b - 0.5)
    return Food("PanRoll", [piece([p for p in cushion(sheet, 4, 1, 5) if not p.tag.endswith("-y")], look, seed=seed, name="sheet", warm=(0.78, 0.48, 0.14), hollow=0.35),
                            piece(cushion(roll, 4, 2, 2), rolled, seed=seed + 1, name="roll", warm=(0.76, 0.46, 0.14), hollow=0.35)])


# =====================================================================
# Beside a meal: the bowl of rice and the miso soup, and what the paddle and the ladle carry of them (their bowls: sidebowls.py)
# =====================================================================

RICE_R, RICE_H = 0.094, 0.082
POT_R, KAMA_R = 0.2895, 0.16        # half across the big pot's soup (misopot.py) and the cooker's rice (denkinabe.py), in their own models' units       # the heap's foot and its height, full (item 1556): the game sets it down and draws it in as it's eaten


# (what's down between cooked rice's grains: hardly darker; a warm dark there and it was a brown speckle)
PALE = (0.86, 0.79, 0.69)


def boiled(q, seed, f=60.0, grain=None):
    """white rice out of the cooker: each grain round, wet and a little clear, a pale warm shade along its edge (or as `grain` paints them)"""
    g, who, up = rice(q, seed, f)
    col = grain(g, who, up) if grain else mix((0.79, 0.755, 0.67), mix((0.945, 0.935, 0.895), (1.0, 1.0, 0.985), who), smooth(-0.05, 0.4, g))
    return col, mix(0.5, 0.26, g), 0.42 / f * up


def told_apart(deep=1.0):
    """rice's grains (foodkit's `rice`) each rounded off to a shade along its edges, the ones under others darker: `deep` 1 where the kitchen's dim
    light falls straight down on them (as pale there as before, they ran into one another: a smooth pink dough), less before a customer"""
    def grain(g, who, up):
        col = mix(mix((0.8, 0.765, 0.68), (0.56, 0.5, 0.4), deep), mix((0.93, 0.915, 0.865), (1.0, 1.0, 0.985), who), smooth(-0.1, 0.92, g))
        col = np.asarray(col) * mix(1 - 0.2 * deep, 1.0, smooth(0.2, 0.62, up))[..., None]
        return mix(mix((0.86, 0.83, 0.75), (0.74, 0.69, 0.59), deep), col, smooth(0.0, 0.08, g))
    return grain


def mound(r, h, n, ws, seed, power=2.3, amp=0.0):
    """a heap that stands in something (open below): `r` across its foot, `h` high, `n` round, lumpy as the paddle leaves it"""
    def body(u, w):
        a, t = u * TAU, np.clip(w, 0, 1) * math.pi / 2
        out, up = np.clip(np.cos(t), 0, 1) ** (2 / power), np.clip(np.sin(t), 0, 1) ** (2 / power)
        p = xyz(r * out * np.cos(a), h * up, -r * out * np.sin(a))
        push = np.stack([fbm(p, 1.0 / r, seed + 40 * k, 2) for k in range(3)], -1) - 0.5
        return p + amp * 2 * push * smooth(0.0, 0.35, up)[..., None]
    side, _, top = loft(body, n, ws)
    return [side, top]


def chawan_rice():
    seed = crc("ChawanRice")
    return Food("ChawanRice", [piece(mound(RICE_R, RICE_H, 16, (0.0, 0.3, 0.6), seed, amp=0.011), lambda q: boiled(q, seed, 88.0, told_apart(0.55)), seed=seed, name="rice", warm=PALE, hollow=0.25)])


def shamoji_rice():
    """a lump of it on the paddle's blade"""
    seed = crc("ShamojiRice")
    return Food("ShamojiRice", [piece(mound(0.044, 0.032, 8, (0.0, 0.42), seed, amp=0.009), lambda q: boiled(q, seed, 88.0, told_apart(0.55)), seed=seed, name="rice", warm=PALE, hollow=0.25)])


def afloat(q, x, z, l, w, deg):
    """how far each point is from the middle of an oval afloat (its half length and width `l`, `w`, turned `deg`): 1 at its edge"""
    a = math.radians(deg)
    dx, dz = at(q, 0) - F32(x), at(q, 2) - F32(z)
    return np.hypot((dx * math.cos(a) + dz * math.sin(a)) / l, (dz * math.cos(a) - dx * math.sin(a)) / w)


def miso(q, seed, r, rings, weed, big=1.0):
    """miso soup from above: the miso risen in clouds through the broth; afloat in it scraps of wakame (`weed`: x, z, half length, half width,
    turned) and green onion cut across (`rings`: x, z; `big`: how large)"""
    k = np.hypot(at(q, 0), at(q, 2)) / r
    w = 0.06 * np.stack([fbm(q.p, 10, seed + i, 3) - 0.5 for i in range(3)], -1)
    cloud = smooth(0.32, 0.62, fbm(q.p + w, 17, seed + 5, 4))
    col = mix((0.72, 0.5, 0.24), (0.93, 0.77, 0.5), cloud)
    rough, up = 0.16 + 0.1 * cloud, 0.0008 * cloud
    # (wakame: dark, wet, crinkled and folded, its edge frilled)
    leaf, frill = np.zeros(q.u.shape, F32), 0.7 * (fbm(q.p, 62, seed + 22, 3) - 0.5)
    for one in weed:
        leaf = np.maximum(leaf, smooth(1.0, 0.86, afloat(q, *one) + frill))
    crease = np.abs(2 * fbm(askew(q.p), (66, 66, 26), seed + 23, 2) - 1)
    col = mix(col, mix((0.07, 0.15, 0.06), (0.27, 0.43, 0.15), smooth(0.08, 0.5, crease)), leaf)
    # (green onion: a ring, pale within, the soup seen through it)
    ring, green = np.zeros(q.u.shape, F32), np.zeros(q.u.shape, F32)
    for i, (x, z) in enumerate(rings):
        d = afloat(q, x, z, big * (0.0082 + 0.0012 * (i % 3)), big * (0.0074 + 0.0009 * (i % 2)), 40 * i)
        one = smooth(1.12, 1.0, d) * smooth(0.5, 0.62, d)
        ring, green = np.maximum(ring, one), np.where(one > 0, smooth(0.62, 1.0, d), green)
    col = mix(col, mix((0.72, 0.88, 0.45), (0.25, 0.55, 0.13), green), ring)
    # (its edge in the bowl's own shade)
    return col * mix(0.7, 1.0, smooth(1.0, 0.84, k))[..., None], mix(rough, 0.24, np.maximum(leaf, ring)), up + 0.0034 * leaf * (0.6 + 0.4 * crease) + 0.0036 * ring


def tofu(q):
    n = fbm(q.p, 40, 31, 2)
    return mix((0.95, 0.91, 0.8), (1.0, 0.98, 0.92), smooth(0.3, 0.7, n)), 0.3, 0.0006 * n


def wan_soup():
    """its face, the bowl's inside across at four fifths full, dice of tofu standing out of it"""
    seed = crc("WanSoup")
    rings = ((0.016, 0.018), (-0.012, 0.062), (0.06, 0.026), (0.057, -0.03), (0.012, -0.05), (-0.022, -0.054), (-0.066, 0.004), (-0.056, 0.04), (0.038, 0.058), (-0.018, 0.0))
    weed = ((0.032, -0.034, 0.02, 0.0085, 25), (-0.048, 0.006, 0.014, 0.0085, -50), (0.044, 0.036, 0.015, 0.009, 70), (-0.03, 0.05, 0.0165, 0.0085, 12), (-0.004, -0.066, 0.015, 0.0075, -14))
    parts = [piece([disc(0.086, 4)], lambda q: miso(q, seed, 0.086, rings, weed), seed=seed, name="soup", warm=(0.6, 0.4, 0.2), hollow=0.35)]
    for i, (x, z, turn, tip, big) in enumerate(((-0.03, 0.022, 18, 5, 0.0125), (0.012, 0.043, 52, -4, 0.0115), (0.036, -0.004, 33, 6, 0.0125), (-0.004, -0.018, 71, -6, 0.012), (-0.046, -0.026, 8, 4, 0.011))):
        cube = [p for p in cushion(lambda c, big=big: squircle(c, 12.0) * F32(big) * np.asarray((1, 0.9, 1), F32), 1, 1, 1) if not p.tag.endswith("-y")]
        parts.append(piece(cube, tofu, where=turned([("x", tip), ("y", turn)], 0, (x, big * 0.9 - 0.009, z)), seed=seed + 3 * i, name="tofu%d" % i, warm=(0.7, 0.5, 0.3), hollow=0.3, foot=0.006))
    return Food("WanSoup", parts)


def otama_soup():
    """and in the ladle's cup, from the ladle's grip (sidebowls.py's Otama)"""
    seed = crc("OtamaSoup")
    return Food("OtamaSoup", [piece([disc(0.05, 4)], lambda q: miso(q, seed, 0.05, ((-0.014, 0.012), (0.022, -0.006), (0.004, -0.028)), ((0.012, 0.022, 0.013, 0.0065, 20),)), seed=seed, name="soup", warm=(0.6, 0.4, 0.2), hollow=0.35)])


def strewn(seed, n, r, apart, taken=()):
    """`n` places within `r` of the middle, each at least `apart` from the rest, and from what's `taken` (x, z, how wide)"""
    rnd, out = random.Random(seed), []
    for _ in range(20000):
        a, k = rnd.uniform(0, TAU), r * math.sqrt(rnd.random())
        x, z = k * math.cos(a), k * math.sin(a)
        if all(math.hypot(x - p[0], z - p[1]) > apart + (p[2] if len(p) > 2 else 0) for p in (*out, *taken)):
            out.append((x, z))
            if len(out) == n:
                return out
    raise RuntimeError("no room for %d" % n)


def pot_soup():
    """the big pot's face (misopot.py's MisoSoup, `POT_R` across half its inside), as the bowls' but more of everything, a little larger"""
    seed = crc("PotSoup")
    dice = strewn(seed, 17, 0.235, 0.075)
    weed = strewn(seed + 1, 12, 0.24, 0.07, [(x, z, -0.022) for x, z in dice])
    rings = strewn(seed + 2, 34, 0.265, 0.034, [(x, z, -0.004) for x, z in (*dice, *weed)])
    rnd = random.Random(seed)
    scraps = [(x, z, rnd.uniform(0.024, 0.034), rnd.uniform(0.012, 0.016), rnd.uniform(0, 180)) for x, z in weed]
    parts = [piece([disc(POT_R, 8)], lambda q: miso(q, seed, POT_R, rings, scraps, 1.5), seed=seed, name="soup", warm=(0.6, 0.4, 0.2), hollow=0.35)]
    for i, (x, z) in enumerate(dice):
        big = rnd.uniform(0.0145, 0.0175)
        cube = [p for p in cushion(lambda c, big=big: squircle(c, 12.0) * F32(big) * np.asarray((1, 0.9, 1), F32), 1, 1, 1) if not p.tag.endswith("-y")]
        parts.append(piece(cube, tofu, where=turned([("x", rnd.gauss(0, 5)), ("y", rnd.uniform(0, 90))], 0, (x, 0.011 - big * 0.9, z)), seed=seed + 3 * i, name="tofu%d" % i, warm=(0.7, 0.5, 0.3), hollow=0.3, foot=0.008))
    return Food("PotSoup", parts)


def kama_rice():
    """the cooker's rice (denkinabe.py's DenkiRice): turned over with the paddle, heaped in its middle, its grains as big as a bowl's"""
    seed = crc("KamaRice")
    top = lumps([disc(KAMA_R, 6, high=lambda k: 0.026 * (1 - k ** 2.4))], 0.009, 13.0, seed)
    return Food("KamaRice", [piece(top, lambda q: boiled(q, seed, 88.0, told_apart(0.85)), seed=seed, name="rice", warm=PALE, hollow=0.25)])


# (the freezer's open boxes (blender/freezer.py): what the ice in one is across, and in the smaller one at the front; its own units)
ICE = {"IceBed": (0.50, 0.374), "IceSlim": (0.50, 0.178)}


def crushed(q, seed):
    """crushed ice: chips of it lying any way, each its own shade and catching the light on its own faces, a clear blue down between them, wet"""
    d1, d2, who = cells(q.p, 42.0, seed)
    e1, e2, small = cells(q.p, 100.0, seed + 7)
    gap, crack = 1 - smooth(0.02, 0.2, d2 - d1), 1 - smooth(0.0, 0.16, e2 - e1)
    col = mix(mix((0.74, 0.86, 0.93), (0.99, 1.0, 1.0), smooth(0.1, 0.9, 0.7 * who + 0.3 * small)), (0.5, 0.7, 0.82), 0.62 * gap)
    col = mix(col, (0.7, 0.85, 0.93), 0.35 * crack * (1 - gap))
    return col, mix(0.16, 0.5, small), 0.0052 * who * (1 - gap) - 0.0024 * gap + 0.0012 * small


def ice_bed(name):
    """what the freezer's fish lies on in an open box, from wall to wall of it, heaped about a little"""
    (w, d), seed = ICE[name], crc(name)

    def on(u, v):
        x, z = w * (u - 0.5), d * (0.5 - v)
        p = xyz(x, np.zeros_like(x), z)
        return xyz(x, 0.026 * (fbm(p, 9.0, seed, 3) - 0.5) + 0.012 * (fbm(p, 26.0, seed + 5, 2) - 0.5), z)
    n = [round(s / 0.05) for s in (w, d)]
    return Food(name, [piece([Patch(on, np.linspace(0, 1, n[0] + 1), np.linspace(0, 1, n[1] + 1), "top")], lambda q: crushed(q, seed), seed=seed, name="ice", warm=(0.5, 0.68, 0.8), hollow=0.35)])


# =====================================================================
# In the takeaway's cedar box: what lies beside what was grilled
# =====================================================================

# (its floor and its cells, clear of its walls and its lining, in its own frame: X along it, Z from its back to its front, Y up off its underside;
# in the fire's units, as the box is drawn: shops/grill/roasting/takeout.tsx's BENTO)
BOX_FLOOR = 0.0075
RICE_CELL, PICKLES, SOUP_AT = (-0.279, 0.037, -0.219, -0.073), (0.085, -0.146), (0.206, -0.146)
MAIN_CELL, GREENS, EGGS = (-0.279, 0.165, -0.067, 0.119), (0.225, -0.022), (0.225, 0.074)
PLUM = (-0.121, -0.146)
# (what's made at its size on a plate, for its paint's sake, and how much smaller it goes in)
SMALLER = {"BrocCut": 0.3, "CarrotCut": 0.36, "Lemon": 0.52, "EggCut": 0.7, "MoonCut": 0.72}


def bento_rice():
    """rice pressed into little barrels (俵), two rows of six, black sesame on their backs, pink under the pickled plum"""
    seed, (x0, x1, z0, z1) = crc("BentoRice"), RICE_CELL
    rnd, w, d = random.Random(seed), (x1 - x0) / 6, (z1 - z0) / 2
    seeds = [(x0 + w * (i + 0.5 + rnd.gauss(0, 0.15)), z0 + d * (j + 0.5 + rnd.uniform(-0.3, 0.3)), 0.0038, 0.0023, rnd.uniform(0, 180)) for i in range(6) for j in range(2) for _ in range(7)]

    def on(u, v):
        x, z = x0 + (x1 - x0) * u, z1 - (z1 - z0) * v
        near = np.minimum(np.minimum(x - x0, x1 - x), np.minimum(z - z0, z1 - z))
        return xyz(x, BOX_FLOOR + 0.034 + 0.011 * smooth(-0.012, 0.024, near) + 0.006 * (fbm(xyz(x, 0 * x, z), 17, seed + 1, 2) - 0.5), z)

    def look(q):
        # (each barrel's back in its skin: as corners of its own they were a row of tents)
        a, b = np.abs(((at(q, 0) - x0) / w) % 1 * 2 - 1), np.abs(((at(q, 2) - z0) / d) % 1 * 2 - 1)
        back = (1 - np.clip(a, 0, 1) ** 2) ** 0.5 * (1 - np.clip(b, 0, 1) ** 3.4) ** (1 / 3.4)
        col, rough, h = boiled(q, seed, 95.0)
        col = np.asarray(col) * mix((0.7, 0.63, 0.53), (1, 1, 1), smooth(-0.1, 0.72, back))
        h = h + 0.019 * back
        col = mix(col, np.asarray(col) * np.asarray((1.0, 0.7, 0.72), F32), smooth(0.04, 0.017, np.hypot(at(q, 0) - PLUM[0], at(q, 2) - PLUM[1])) * 0.85)
        for one in seeds:
            k = afloat(q, *one)
            on_ = smooth(1.12, 0.88, k)
            col = mix(col, mix((0.3, 0.26, 0.23), (0.07, 0.06, 0.055), smooth(0.1, 0.7, k)), on_)
            h = h + 0.0014 * np.sqrt(np.clip(1 - k * k, 0, 1))
        return col, rough, h
    return Food("BentoRice", [piece([Patch(on, (0, 0.06, 0.2, 0.35, 0.5, 0.65, 0.8, 0.94, 1), (0, 0.13, 0.37, 0.63, 0.87, 1), "top")], look, seed=seed, name="rice", warm=PALE, hollow=0.25)])


def umeboshi():
    """a pickled plum: soft, wrinkled, wet"""
    seed = crc("Umeboshi")

    def shape(c):
        s = squircle(c, 2.1)
        return s * np.asarray((0.0185, 0.0155, 0.0175), F32) * (1 + 0.12 * (fbm(s, 1.4, seed, 2) - 0.5))[..., None]

    def look(q):
        n = fbm(q.p, 60, seed + 1, 3)
        fold = np.abs(2 * fbm(askew(q.p), (95, 95, 40), seed + 3, 3) - 1)
        col = mix((0.93, 0.33, 0.24), (0.74, 0.1, 0.12), smooth(0.3, 0.7, n))
        return mix(col, (0.45, 0.03, 0.07), smooth(0.16, 0.02, fold) * 0.75), 0.2, 0.002 * smooth(0.0, 0.25, fold)
    return Food("Umeboshi", [piece(cushion(shape, 2, 2, 2, even=1.0), look, seed=seed, name="plum", warm=(0.5, 0.12, 0.1), hollow=0.5)])


def bento_cup():
    """the miso soup's cup: vermilion lacquer, a gold line under its lip"""
    seed = crc("BentoCup")
    pts = [(0.0, 0.0), (0.034, 0.0), (0.0385, 0.004), (0.0505, 0.022), (0.0575, 0.045), (0.0595, 0.0575), (0.0588, 0.0592), (0.0562, 0.0578), (0.0535, 0.043), (0.0, 0.043)]

    def look(q):
        n, a = fbm(q.p, 14, seed + 1, 3), np.arctan2(at(q, 2), at(q, 0))
        within = (q.n[..., 0] * at(q, 0) + q.n[..., 2] * at(q, 2)) < 0
        red = mix((0.64, 0.08, 0.045), (0.82, 0.18, 0.1), smooth(0.3, 0.7, n))
        line = smooth(1.2, 0.7, np.abs(at(q, 1) - 0.0475 - 0.0008 * np.sin(a * 5)) / 0.0017) * ~within
        return mix(red, (0.92, 0.72, 0.34), line * 0.9), 0.2 + 0.06 * (n - 0.5), 0.0
    return ware("BentoCup", pts, (1, 3, 5, 7, 8), 16, look, texels=1.0, keep=0)


def bento_soup():
    """and what's in it"""
    seed, r = crc("BentoSoup"), 0.0545
    rings = ((0.012, 0.014), (-0.02, 0.026), (0.03, -0.012), (-0.034, -0.008), (0.004, -0.034), (0.026, 0.03))
    weed = ((0.014, -0.02, 0.013, 0.006, 25), (-0.018, 0.008, 0.011, 0.006, -50), (-0.012, -0.03, 0.012, 0.0055, 10))
    parts = [piece([disc(r, 4)], lambda q: miso(q, seed, r, rings, weed, 0.8), seed=seed, name="soup", warm=(0.6, 0.4, 0.2), hollow=0.35)]
    for i, (x, z, way, big) in enumerate(((0.031, 0.01, 20, 0.0088), (-0.008, -0.01, 63, 0.0094), (0.004, 0.034, 41, 0.008))):
        cube = [p for p in cushion(lambda c, big=big: squircle(c, 12.0) * F32(big) * np.asarray((1, 0.9, 1), F32), 1, 1, 1) if not p.tag.endswith("-y")]
        parts.append(piece(cube, tofu, where=turned([("x", (5, -4, 3)[i]), ("y", way)], 0, (x, big * 0.9 - 0.007, z)), seed=seed + 3 * i, name="tofu%d" % i, warm=(0.7, 0.5, 0.3), hollow=0.3, foot=0.005))
    return Food("BentoSoup", parts)


def bento_leaf():
    """a leaf of lettuce the main cell's size, lying low under what's grilled, frilled up round its walls"""
    seed, (x0, x1, z0, z1) = crc("BentoLeaf"), MAIN_CELL
    near = lambda x, z: np.minimum(np.minimum(x - x0, x1 - x), np.minimum(z - z0, z1 - z))         # noqa: E731

    def on(u, v):
        x, z = x0 + (x1 - x0) * u, z1 - (z1 - z0) * v
        up = smooth(0.0088, 0.0004, near(x, z))
        frill = 0.5 + 0.3 * np.sin(x * 78 + 1.1) + 0.24 * np.sin(z * 66 + x * 21)
        return xyz(x, BOX_FLOOR + 0.0012 + up * (0.017 + 0.017 * frill), z)

    def look(q):
        x, z = at(q, 0), at(q, 2) - (z0 + z1) / 2
        r = 1 - np.clip(near(at(q, 0), at(q, 2)) / 0.09, 0, 1)
        n = fbm(q.p, 26, seed + 3, 3)
        c = (x - 0.8 * np.abs(z)) / 0.052 + 0.2 * (n - 0.5)
        vein = np.maximum(smooth(0.07, 0.02, np.abs(c - np.round(c))) * 0.7, smooth(0.0065, 0.002, np.abs(z)))
        crimp = noise(np.stack([x * 74, z * 74, at(q, 1) * 60], -1), 1.0, seed + 9)
        col = ramp(r + 0.4 * (n - 0.5), (0.1, (0.84, 0.92, 0.55)), (0.5, (0.64, 0.83, 0.32)), (0.95, (0.36, 0.63, 0.14)))
        col = mix(col, (0.95, 0.96, 0.8), vein * 0.75)
        return mix(col, np.asarray(col) * 0.78, smooth(0.5, 0.2, crimp) * smooth(0.2, 0.8, r) * 0.7), 0.34 + 0.2 * (n - 0.5), 0.0036 * (crimp - 0.5) + 0.0014 * vein
    ends = lambda k, *mid: (0, 0.0092 / k, *mid, 1 - 0.0092 / k, 1)        # noqa: E731
    return Food("BentoLeaf", [piece([Patch(on, ends(x1 - x0, *np.linspace(0.12, 0.88, 9)), ends(z1 - z0, 0.36, 0.64), "leaf")], look, seed=seed, name="leaf", warm=(0.45, 0.5, 0.3), hollow=0.5)])


def broccoli_cut():
    """a floret of broccoli, boiled: its beads of buds in five or six clusters, on its pale stalk, cut across"""
    seed, r1 = crc("BrocCut"), 0.1
    rnd = random.Random(seed)
    heads = [(0.08, -0.05, 0.46)] + [(k * math.cos(a), k * math.sin(a), w) for a, k, w in ((TAU * (i + 0.1 + rnd.uniform(-0.16, 0.16)) / 6, rnd.uniform(0.56, 0.72), rnd.uniform(0.34, 0.5)) for i in range(6))]

    def clusters(x, z):
        """how high its clusters stand over each point across it, and how near the edge of one"""
        best, second = np.full(np.shape(x), -9.0, F32), np.full(np.shape(x), -9.0, F32)
        for cx, cz, w in heads:
            k = 1 - np.hypot(x - cx, z - cz) / w
            second = np.where(k > best, best, np.maximum(second, k))
            best = np.maximum(best, k)
        return np.sqrt(np.clip(best, 0, 1)), smooth(0.0, 0.4, best - second)

    def shape(c):
        s = squircle(c, 2.3)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        out = r1 * (0.96 + 0.09 * np.cos(6 * (np.arctan2(z, x) - 0.1 * TAU / 6)) * np.hypot(x, z))
        return xyz(x * out, np.where(y > 0, y * (0.8 + 0.25 * clusters(x, z)[0]), 0.55 * y) * 0.075, z * out)

    def look(q):
        up, clear = clusters(at(q, 0) / r1, at(q, 2) / r1)
        n = fbm(q.p, 14, seed + 1, 3)
        d1, _, who = cells(q.p, 128, seed + 3)
        bud = np.sqrt(np.clip(1 - (d1 / 0.7) ** 2, 0, 1))
        col = mix((0.13, 0.32, 0.08), mix((0.27, 0.53, 0.14), (0.5, 0.71, 0.26), who), smooth(0.0, 0.6, bud))
        col = mix(col, (0.6, 0.78, 0.34), 0.45 * smooth(0.5, 0.95, up) * bud)
        col = mix(col, np.asarray(col) * np.asarray((0.52, 0.6, 0.46), F32), (1 - clear) * smooth(0.95, 0.4, up) * 0.8)
        under = smooth(0.1, -0.3, at(q, 1) / 0.075)
        a = np.arctan2(at(q, 2), at(q, 0))
        rib = smooth(0.3, 0.7, noise(np.stack([np.cos(a) * 5, np.sin(a) * 5, 0 * a], -1), 1.0, seed + 9))
        return mix(col, mix((0.4, 0.55, 0.2), (0.68, 0.8, 0.42), rib), under), 0.5, (0.0034 * bud - 0.011 * (1 - clear) + 0.006 * (n - 0.5)) * (1 - under)

    def stalk(q):
        n = fbm(q.p, (40, 10, 40), seed + 7, 2)
        end = smooth(0.5, 0.8, -q.n[..., 1])
        return mix(mix((0.55, 0.7, 0.32), (0.75, 0.85, 0.5), n), (0.88, 0.93, 0.68), end), 0.32, 0.002 * (n - 0.5)
    foot = Lathe(R.round_rod(0.1, 0.07, lambda t: 0.85 + 0.25 * t, (9, 9)), n=4, rims=False)
    side, low, _ = loft(foot.body, 4, (0.16, 0.8))
    return Food("BrocCut", [piece(cushion(shape, 3, 1, 3, even=0.6), look, seed=seed, name="head", warm=(0.4, 0.45, 0.24), hollow=0.45),
                            piece([side, low], stalk, where=turned("y", 45, (0, -0.052, 0)), seed=seed + 1, name="stalk", warm=(0.6, 0.6, 0.32), hollow=0.4)])


def carrot_cut():
    """a slice of carrot cut as a blossom, simmered"""
    seed, r1 = crc("CarrotCut"), 0.06
    lathe = Lathe(slab(r1, 0.026, 0.006), out=lambda u, y: 0.94 + 0.08 * np.cos(6 * u * TAU))

    def look(q):
        r, a = np.hypot(at(q, 0), at(q, 2)) / r1, np.arctan2(at(q, 2), at(q, 0))
        n = fbm(q.p, 34, seed + 1, 3)
        ray = noise(np.stack([np.cos(a) * 14, np.sin(a) * 14, r * 2], -1), 1.0, seed + 3)
        core = smooth(0.42, 0.34, r + 0.1 * (n - 0.5))
        col = mix(mix((0.93, 0.4, 0.07), (1.0, 0.57, 0.17), ray), (1.0, 0.7, 0.28), core * 0.75)
        ring = np.exp(-((r - 0.4) / 0.035) ** 2)
        # (its petals: a cut in from each notch)
        cut = smooth(0.13, 0.03, np.abs(((a / TAU * 6 + 0.5) % 1) - 0.5) * r) * smooth(0.22, 0.4, r) * (q.n[..., 1] > 0.5)
        col = mix(mix(col, (0.86, 0.34, 0.05), ring * 0.4), (0.78, 0.28, 0.04), cut * 0.65)
        return col, 0.24 + 0.1 * (n - 0.5), 0.001 * (ray - 0.5) - 0.0042 * cut
    side, _, top = loft(lathe.body, 12, (lathe.rims[0], lathe.rims[1]))
    return Food("CarrotCut", [piece([side, top], look, where=turned("y", 0, (0, 0.013, 0)), seed=seed, name="slice", warm=(0.72, 0.3, 0.08), hollow=0.4)])


def egg_cut():
    """a piece of the rolled omelette, thick, a cut face up"""
    seed = crc("EggCut")

    def shape(c):
        y, z = c[..., 1], c[..., 2]
        s = np.maximum(np.abs(y), np.abs(z)) / np.maximum((np.abs(y) ** ROUND + np.abs(z) ** ROUND) ** (1 / ROUND), 1e-6)
        return xyz((c[..., 0] + 1) * 0.028, y * s * ROLL_Y, z * s * ROLL_Z)
    return Food("EggCut", [piece([p for p in cushion(shape, 1, 2, 3) if not p.tag.endswith("-x")], lambda q: layers(q, seed), where=turned("z", 90), seed=seed, name="egg", warm=(0.72, 0.46, 0.18), hollow=0.45, foot=0.016)])


def bento_pieces():
    return [bento_rice(), umeboshi(), Food("MoonCut", [half_moon(9, turned("y", 0, (0, 0.023, 0)))]), G.Heap("ShibaCut", 0.07, 0.064, 0.042, lambda s, q: shibazuke(s, q, 86), n=(3, 3), lump=0.24, f=2.3).food(),
            bento_cup(), bento_soup(), bento_leaf(), broccoli_cut(), carrot_cut(), G.lemon(), egg_cut()]


def bento_bits():
    """where each of them goes in the box: [(its name, where)], in the box's own frame"""
    on = lambda at_, *turns: turned(list(turns) or "y", 0, (at_[0], BOX_FLOOR + at_[1], at_[2]))        # noqa: E731
    k, (px, pz), (sx, sz), (gx, gz), (ex, ez) = SMALLER["MoonCut"], PICKLES, SOUP_AT, GREENS, EGGS
    # (the takuan in a row from the back, each leaning on the one behind it, its cut face up to the front)
    row = turned("y", -90, (px, BOX_FLOOR, pz - 0.037))
    moons = [("MoonCut", row @ turned([("y", (0, 5, -4, 3)[i]), ("z", deg)], 0, (x, y, (0, 0.002, -0.002, 0.001)[i])) @ turned("y", 0, (0, -0.023 * k, 0))) for i, (x, y, deg) in enumerate(lean((8, 28, 37, 42), 0.0068 * k, 0.0232 * k))]
    return [("BentoRice", np.eye(4)), ("Umeboshi", turned([("x", 12), ("y", 30)], 0, (PLUM[0], BOX_FLOOR + 0.0475, PLUM[1]))), *moons, ("ShibaCut", on((px, 0, pz + 0.037), ("y", 24))),
            ("BentoCup", on((sx, 0, sz))), ("BentoSoup", on((sx, 0.0455, sz), ("y", 35))), ("BentoLeaf", np.eye(4)),
            # (one standing, one lying over against it, its cut stalk to the front)
            ("BrocCut", on((gx - 0.024, 0.031, gz - 0.016), ("x", 14), ("y", 20))), ("BrocCut", on((gx + 0.027, 0.026, gz - 0.02), ("y", 40), ("x", -62), ("y", -14))),
            ("CarrotCut", on((gx - 0.031, 0.0145, gz + 0.026), ("x", 62), ("y", -8))), ("CarrotCut", on((gx - 0.002, 0.015, gz + 0.022), ("x", 50), ("y", 12))),
            ("Lemon", on((gx + 0.032, 0, gz + 0.023), ("y", -62))),
            ("EggCut", on((ex - 0.0265, 0, ez), ("y", 3))), ("EggCut", on((ex + 0.0265, 0, ez + 0.002), ("y", 178)))]


def bento_walls():
    """the box round them, as thin sheets (what it shuts out of the room): [four corners each]"""
    up = lambda xa, za, xb, zb, h: [(xa, 0, za), (xb, 0, zb), (xb, h, zb), (xa, h, za)]          # noqa: E731
    x, a, b, high, low = 0.2795, -0.2195, 0.1195, 0.07, 0.062
    return [up(-x, a, x, a, high), up(-x, b, x, b, high), up(-x, a, -x, b, high), up(x, a, x, b, high), up(-x, -0.07, x, -0.07, low), up(0.04, a, 0.04, -0.07, low), up(0.13, a, 0.13, -0.07, low),
            up(0.168, -0.07, 0.168, b, low), up(0.168, 0.026, x, 0.026, low), [(-x, BOX_FLOOR - 0.001, a), (x, BOX_FLOOR - 0.001, a), (x, BOX_FLOOR - 0.001, b), (-x, BOX_FLOOR - 0.001, b)]]


# =====================================================================
# On the rice-ball counter: in the toppings' box (prepcare.py's CareTop: its own frame, its foot's middle 0, X along the counter, Z toward its cook)
# =====================================================================

# (item 1972, the owner's 「請看一下料理台桌，不能這樣! 而且都沒人在，食材就這樣裸露。」: they lay open in dishes over the counter, two finished rice balls stood
# along its back; each has its cell of a lidded box now, put away in the cold with them in it, and the finished rice balls are in their glass case only.
# The cells' floor and their lip; the cells' middles and how wide they are (prepcare.py's FRONT, BACK): the fillings before, the pickles, the grated
# daikon and the citrus behind)
CELL_FLOOR, CELL_LIP, CELL_DEEP = 0.026, 0.0835, 0.113
FILLINGS, PICKLED, GRATED, CITRUS = ((-0.1347, 0.0615), (0.0, 0.0615), (0.1347, 0.0615)), (-0.147, -0.0615), (-0.034, -0.0615), (0.113, -0.0615)
CELLS = (*((x, z, 0.1267) for x, z in FILLINGS), (*PICKLED, 0.102), (*GRATED, 0.108), (*CITRUS, 0.17))


class ShopBall(foodloose.RiceBall):
    """the grill's own rice ball before it's grilled, a warm white, its seaweed broad, up over its middle: small and dark at its foot, and the
    rest of it as grey and as speckled as the counter's stone, it was one more stone (item 1846); `bare`: its seaweed not on it yet"""
    BAND = (0.016, 0.06)

    def __init__(self, name, bare=False):
        super().__init__("Onigiri")
        self.name, self.bare = name, bare

    def band(self, q):
        on, k = super().band(q)
        return on * F32(not self.bare), k

    def paint(self, q):
        return foodlarder.raw_rice(self, q, told_apart(0.35))


def salmon_flakes():
    """grilled salmon flaked with a fork (鮭フレーク): coral flakes every way, paler along their edges"""
    def look(s, q):
        h, who = G.bits(q, 74, s.seed, 0.42)
        n = fbm(q.p, 26, s.seed + 9, 3)
        col = ramp(who + 0.35 * (n - 0.5), (0.12, (0.9, 0.44, 0.29)), (0.5, (0.98, 0.6, 0.42)), (0.88, (1.0, 0.8, 0.65)))
        return mix((0.62, 0.23, 0.12), col, smooth(0.1, 0.6, h)), 0.34 + 0.2 * (1 - h), 0.0, 0.0095 * (h - 0.5) + 0.006 * (n - 0.5)
    return G.Heap("SalmonFlake", 0.1, 0.094, 0.05, look, lump=0.24, peak=0.3, f=2.3).food()


def kombu_cut():
    """kelp simmered in soy (昆布の佃煮), cut in ribbons: dark, wet, a few sesame seeds on it"""
    def look(s, q):
        h, who, rim = G.shreds(s, q, 58, 12)
        n = fbm(q.p, 30, s.seed + 9, 3)
        col = ramp(who + 0.3 * (n - 0.5), (0.2, (0.075, 0.06, 0.03)), (0.55, (0.17, 0.13, 0.055)), (0.9, (0.29, 0.22, 0.09)))
        col = mix((0.03, 0.022, 0.012), col, smooth(0.05, 0.6, h))
        d1, _, one = cells(askew(q.p) * np.asarray((1, 0.62, 1), F32), 92, s.seed + 5)
        seed_ = smooth(0.3, 0.2, d1) * (one > 0.86)
        return mix(col, (0.97, 0.9, 0.72), seed_), mix(0.17, 0.5, seed_), 0.0, 0.0085 * (h - 0.5) + 0.003 * seed_
    return G.Heap("KombuCut", 0.098, 0.092, 0.046, look, lump=0.22, peak=0.28, f=2.4).food()


class HalfRadish(foodlarder.Daikon):
    """the top half of a daikon, washed, cut across, to be grated: from its top (0) down its own Y to its cut end. Wiped dry: a drop as big as the
    larder's, lit from straight above on something this small, was a ring drawn on it, like an eye"""
    beads = (0.0, 13.0)

    def __init__(self, name, long, thick):
        super().__init__(name, long, thick)
        # (a ring of its corners on the edge of the cut)
        self.lathe = Lathe(round_rod(long, thick, self.stout, (11.0, 3.4)), out=lambda u, y: self.girth(u * TAU, y / long + 0.5), bend=self.bent, n=12, side=0.042)

    def patches(self):
        return self.lathe.patches()

    def stout(self, t):
        return super().stout(0.5 + 0.5 * np.asarray(t))

    def look(self, q):
        col, rough, up, *rest = super().look(q)
        t, a = self.own(q)
        cut = smooth(-0.55, -0.85, q.n[..., 1])
        r = np.hypot(at(q, 0), at(q, 2)) / self.r
        # (its flesh all but white, wet; fine rays out from the middle, no further in than halfway, and the clear ring just under its skin)
        ray = noise(np.stack([np.cos(a) * 30, np.sin(a) * 30, r * 3.0], -1), 1.0, self.seed + 31)
        far = smooth(0.25, 0.75, r)
        flesh = mix((0.945, 0.955, 0.93), (0.995, 0.997, 0.985), smooth(0.25, 0.7, mix(0.6, ray, 0.6 * far) * 0.6 + 0.4 * fbm(q.p, 34, self.seed + 33, 3)))
        flesh = mix(flesh, (0.88, 0.915, 0.86), np.exp(-((r - 0.86) / 0.022) ** 2) * 0.6)
        return mix(col, flesh, cut), mix(rough, 0.2, cut), mix(up, 0.0008 * (ray - 0.5) * far, cut)

    def food(self):
        p = self.part()
        p.where = turned("x", 180, (0, self.L / 2, 0))
        return Food(self.name, [p])


def wash_rice():
    """raw rice in its washing bowl, the water over it clouded (in the bar's metres, as the bowl's drawn: GuestBar3D's plater-bowl)"""
    seed = crc("WashRice")

    def look(q):
        up, who, high = rice(q, seed, 76.0, 2.1, 0.44)
        k = np.hypot(at(q, 0), at(q, 2)) / 0.184
        milk = smooth(0.35, 0.75, fbm(q.p, 9, seed + 3, 3))
        col = mix((0.77, 0.76, 0.68), mix((0.93, 0.92, 0.86), (1.0, 0.995, 0.97), who), smooth(0.0, 0.4, up))
        col = mix(col, (0.93, 0.93, 0.88), np.clip(0.55 * milk + 0.6 * smooth(0.8, 1.0, k), 0, 0.85))
        return np.asarray(col) * mix(0.72, 1.0, smooth(1.0, 0.88, k))[..., None], 0.17, 0.0022 * up * (1 - milk * 0.7)
    return Food("WashRice", [piece([disc(0.184, 5, high=lambda k: 0.01 * (1 - k ** 2))], look, seed=seed, name="rice", warm=PALE, hollow=0.25)])


def prep_pieces():
    return [ShopBall("PrepBall").food(), ShopBall("PrepBare", True).food(), salmon_flakes(), kombu_cut(), G.daikon("Grated", (0.112, 0.106, 0.054), soy=False),
            HalfRadish("PrepRadish", 0.2, 0.112).food(), G.sudachi()]


def prep_bits():
    """where each of them is in the box: [(its name, where)]"""
    on = lambda x, z, up, *turns, k=1.0: turned(list(turns) or "y", 0, (x, CELL_FLOOR + up, z), k)        # noqa: E731
    (ux, uz), (sx, sz), (kx, kz) = FILLINGS
    # (the plums: four, and two up on them)
    plum = 1.3
    out = [("Umeboshi", on(ux + x, uz + z, 0.0205, ("x", 14 * (i - 1)), ("y", 70 * i), k=plum)) for i, (x, z) in enumerate(((-0.027, 0.0235), (0.025, 0.026), (-0.0245, -0.0245), (0.0275, -0.0225)))]
    out += [("Umeboshi", on(ux - 0.013, uz + 0.003, 0.0475, ("z", 12), ("y", 40), k=plum)), ("Umeboshi", on(ux + 0.027, uz - 0.002, 0.0505, ("x", -16), ("y", 150), k=plum)),
            ("SalmonFlake", on(sx, sz, 0.001, ("y", 20))), ("KombuCut", on(kx, kz, 0.001, ("y", -35)))]
    # (takuan: five leaning in a row, the last its cut face up to the cook)
    k = 0.82
    row = turned("y", -88, (PICKLED[0], CELL_FLOOR + 0.002, PICKLED[1]))
    out += [("MoonCut", row @ turned([("y", (0, 5, -4, 3, -2)[i]), ("z", deg)], 0, (x, y, (0, 0.003, -0.002, 0.002, 0)[i])) @ turned("y", 0, (0, -0.0232 * k, 0), k / SMALLER["MoonCut"]))
            for i, (x, y, deg) in enumerate(lean((7, 25, 33, 38, 41), 0.0068 * k, 0.0232 * k))]
    out += [("Grated", on(*GRATED, 0.001, ("y", 25), k=0.86))]
    # (two wedges of lemon side by side, two halves of sudachi by them, one leaning on the other)
    (cx, cz), k = CITRUS, 0.75
    out += [("Lemon", on(cx - 0.05, cz + 0.001, 0.001, ("y", 84), k=k / SMALLER["Lemon"])), ("Lemon", on(cx + 0.004, cz - 0.002, 0.001, ("y", 97), k=k / SMALLER["Lemon"])),
            ("Sudachi", on(cx + 0.0535, cz + 0.0245, 0.001, ("y", 30), k=0.72)), ("Sudachi", on(cx + 0.053, cz - 0.0245, 0.0055, ("x", 20), ("y", 14), k=0.72))]
    return out


def cell_walls():
    """the box's cells round them: what shades them"""
    out = []
    for x, z, w in CELLS:
        a, b, d, e = x - w / 2, x + w / 2, z - CELL_DEEP / 2, z + CELL_DEEP / 2
        out += [[(p, CELL_FLOOR, q), (r, CELL_FLOOR, s), (r, CELL_LIP, s), (p, CELL_LIP, q)] for p, q, r, s in ((a, d, b, d), (b, d, b, e), (b, e, a, e), (a, e, a, d))]
        out.append([(a, CELL_FLOOR - 0.001, d), (b, CELL_FLOOR - 0.001, d), (b, CELL_FLOOR - 0.001, e), (a, CELL_FLOOR - 0.001, e)])
    return out


# =====================================================================
# What they're served on
# =====================================================================

FLOOR = 0.012                       # the plates' own floor over their foot: where a dish's 0 is


def ware(name, outline, marks, n, look, long=1.0, texels=0.7, keep=1):
    """a plate or a bowl turned on its foot: `outline` (r, y) from under its foot, out, over its rim and in to the middle of its floor; a ring of
    corners at each of `marks` (points of the outline); no underside: it's never seen. `long`: an oval's length to its width"""
    lathe = Lathe(outline, bend=lambda p: p * np.asarray((long, 1, 1), F32))
    ws = [float(lathe.s[i]) for i in marks]
    side, _, floor = loft(lathe.body, n, ws)
    f = Food(name, [piece([side, floor][:keep + 1], look, seed=crc(name), name=name, warm=(0.62, 0.6, 0.6), hollow=0.2, ridge=0.1)], look={"texels": texels})
    return f


def porcelain(r1, shade_, long=1.0, lines=33):
    """white glaze, thinner over the rim, an iron-brown lip; round it inside, brushed lines from the floor to the lip, two of cobalt to one of rust (麦藁手: one of
    the shop's own little plates' patterns, blender/tableware.py's MamePlate2, so what's cooked at the stove comes out on the same set: item 1890); darker
    where the food stands"""
    def look(q):
        x, y, z = at(q, 0) / long, at(q, 1), at(q, 2)
        r = np.hypot(x, z) / r1
        n, a = fbm(q.p, 9, 3, 3), np.arctan2(z, x)
        brush = noise(np.stack([np.cos(a) * 3, np.sin(a) * 3, 0 * a], -1), 2.0, 11)
        inside = q.n[..., 1] > 0.15
        col = mix((0.9, 0.885, 0.85), (0.98, 0.97, 0.94), smooth(0.25, 0.7, n))
        ink = mix((0.075, 0.14, 0.36), (0.2, 0.33, 0.58), brush)
        turn = (a / (2 * math.pi) + 0.5) * lines + 0.12 * (noise(np.stack([a, 0 * a, 0 * a], -1), 5.0, 23) - 0.5)
        k = np.floor(turn)
        off = np.abs(turn - k - 0.5) / (0.17 + 0.10 * smooth(0.80, 0.95, r))
        bar = smooth(1.2, 0.75, off) * smooth(0.775, 0.80, r) * smooth(0.962, 0.945, r)
        col = mix(col, mix(ink, (0.62, 0.27, 0.13), (k % 3 == 0).astype(F32)), bar * inside * 0.9)
        for at_, w in ((0.782, 0.0095),):
            d = np.abs(r - at_ + 0.003 * (brush - 0.5)) / (w * (0.85 + 0.35 * brush))
            col = mix(col, ink, smooth(1.25, 0.6, d) * inside * 0.92)
        col = mix(col, (0.5, 0.34, 0.2), smooth(0.982, 0.996, r) * smooth(shade_ * 0.9, shade_, y) * 0.75)
        dim = smooth(0.25, 0.8, r) if q.tag.endswith("end1") else 1.06
        col = col * mix((0.8, 0.71, 0.6), (1, 1, 1), dim)
        return col, 0.26 + 0.1 * (n - 0.5), 0.0008 * (n - 0.5)
    return look


def dish_plate():
    """the dishes' round plate, 13.8 cm across at the bar: its floor flat nearly out to its rim"""
    pts = [(0.0, 0.0), (0.074, 0.0), (0.11, 0.0085), (0.137, 0.0226), (0.138, 0.0252), (0.1322, 0.0272), (0.116, 0.0176), (0.099, FLOOR), (0.0, FLOOR)]
    return ware("DishPlate", pts, (1, 4, 5, 7), 20, porcelain(0.138, 0.026))


def omu_plate():
    """the omurice's long oval, made as the round one"""
    pts = [(0.0, 0.0), (0.08, 0.0), (0.112, 0.008), (0.1415, 0.0222), (0.1425, 0.0248), (0.1359, 0.0267), (0.121, 0.0174), (0.108, FLOOR), (0.0, FLOOR)]
    return ware("OmuPlate", pts, (1, 4, 5, 7), 24, porcelain(0.1425, 0.0254, OVAL, 42), long=OVAL)


def lacquer(line, wide):
    """black outside, a gold line (`line`, how high; `wide`, half of it) under its lip, red within"""
    def look(q):
        y, r = at(q, 1), np.hypot(at(q, 0), at(q, 2))
        n, a = fbm(q.p, 14, 5, 3), np.arctan2(at(q, 2), at(q, 0))
        within = (np.cumsum(np.ones_like(q.v), axis=0) > 0) & ((q.n[..., 0] * at(q, 0) + q.n[..., 2] * at(q, 2)) < 0)
        within |= q.tag.endswith("end1")
        black = mix((0.085, 0.065, 0.06), (0.15, 0.115, 0.1), smooth(0.3, 0.7, n))
        d = np.abs(y - line - 0.46 * wide * np.sin(a * 5)) / wide
        black = mix(black, (0.83, 0.62, 0.25), smooth(1.2, 0.7, d) * 0.9)
        red = mix((0.56, 0.08, 0.05), (0.76, 0.16, 0.1), smooth(0.3, 0.7, n))
        return mix(black, red, within.astype(F32)), 0.2 + 0.06 * (n - 0.5), 0.0
    return look


def soup_bowl():
    """the soup's lacquered bowl"""
    pts = [(0.0, 0.0), (0.042, 0.0), (0.0465, 0.011), (0.062, 0.0225), (0.077, 0.045), (0.0835, 0.0735), (0.0825, 0.0758), (0.0785, 0.0745), (0.0725, 0.052), (0.05, 0.03), (0.0, 0.03)]
    # (within, down as far as the soup's face hides)
    return ware("SoupBowl", pts, (1, 2, 4, 5, 7, 8), 16, lacquer(0.0665, 0.0013), keep=0)


# =====================================================================
# Put together
# =====================================================================

DISHES = (tamagoyaki, omurice, hand_rolls, hiyayakko, tsukemono, egg_drop, pan_egg, pan_roll, dish_plate, omu_plate, soup_bowl, chawan_rice, shamoji_rice, wan_soup, otama_soup, wash_rice, pot_soup, kama_rice, *(lambda n=n: ice_bed(n) for n in ICE))
# (out in the bar's own metres, not the dishes' model's: set in sidebowls.py's bowls; the ladle's from its grip; the washing bowl's)
AT_BAR = {"ChawanRice": (0, 0, 0), "ShamojiRice": (0, 0, 0), "WanSoup": (0, 0, 0), "OtamaSoup": (-0.185, 0.018 - 0.106, 0), "WashRice": (0, 0, 0)}
# (what the rice-ball counter's has: all of it that stays put, and what's taken up or shown by itself)
PREP = ("PrepBall", "PrepBare", "PrepRadish")
# (and in the pot's, the cooker's, the takeaway box's and the rice-ball counter's own units, as they're made)
AS_MADE = {"PotSoup", "KamaRice", "BentoSides", "PrepFoods", *PREP, *ICE}


def pieces():
    """what's put down more than once, or falls into a heap, or lies beside a dish: each by itself"""
    few = {h.name: h for h in (*G.pinches(), *G.dabs())}
    return [*(chip(k) for k in range(4)), *(prawn(k) for k in range(3)), sweet_cut(), leaf_fried(), *(pod(k) for k in range(4)), fries_paper(), tempura_paper(), G.shiso(), oroshi(), omu_rice(), ginger(),
            soy_pool(), G.ginger_paste(), few["Scallion"].food(), few["Parsley"].food(), G.bonito(), G.Heap("Ketchup", 0.062, 0.056, 0.022, ketchup, n=(3, 3), lump=0.08, peak=0.3).food(), *bento_pieces(), *prep_pieces(), G.ink()]


# (no line round these: a face in its bowl, the egg in a pan, soy run out over a plate, paper with its own drawn on it)
BARE = {"EggDropTop", "PanEgg", "SoyPool", "FriesPaper", "TempuraPaper", "WanSoup", "OtamaSoup", "WashRice", "PotSoup", "KamaRice", "BentoRice", "BentoSoup", "BentoLeaf", *ICE}
# (what has to read white by the room's light alone: down in the cooker, where it's red (item 260, the owner's 「電鍋打開沒飯」); on the rice-ball
# counter, where it's dim and a little violet)
LIT = {"KamaRice": (0.86, 1.0, 0.95), "PrepBall": (0.82, 0.88, 0.68), "PrepBare": (0.82, 0.88, 0.68)}
# (how fine each piece's picture is drawn, to the rest)
FINE = {"Chip": 1.15, "Pod": 1.3, "Prawn": 1.1, "PanEgg": 0.6, "PanRoll": 0.7, "FriesPaper": 0.62, "TempuraPaper": 0.62, "SoupBowl": 0.55, "SoyPool": 0.4, "Leaf": 0.85, "Oroshi": 1.25, "Gari": 1.2, "OmuRice": 1.15,
        "Bonito": 1.0, "ChawanRice": 1.4, "WanSoup": 1.1, "OtamaSoup": 0.8, "ShamojiRice": 1.1, "PotSoup": 0.62, "KamaRice": 1.75, "IceBed": 0.55, "IceSlim": 0.55,
        "BentoRice": 1.3, "Umeboshi": 1.4, "MoonCut": 0.85, "ShibaCut": 1.2, "BentoCup": 0.9, "BentoSoup": 1.1, "BentoLeaf": 0.7, "BrocCut": 0.38, "CarrotCut": 0.42, "Lemon": 0.6, "EggCut": 0.85,
        "PrepBall": 0.95, "PrepBare": 0.5, "SalmonFlake": 0.95, "KombuCut": 0.95, "Grated": 1.15, "PrepRadish": 0.5, "Sudachi": 0.75, "WashRice": 0.36}


def shaded(me, over, rays=40, reach=0.075):
    """how much of the room each corner of a heap sees past the rest of it and the plate it's on, as its corners' own colour (the game's shader
    takes it for that: 0.5 is all of it)"""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    pts, faces = [v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons]
    k = len(pts)
    for o in over:
        n = len(pts)
        pts += [v.co.copy() for v in o.vertices]
        faces += [tuple(n + i for i in p.vertices) for p in o.polygons]
    tree = BVHTree.FromPolygons(pts, faces)
    r = np.random.RandomState(7)
    out = np.ones(k, F32)
    for i, v in enumerate(me.vertices):
        n, hit = v.normal, 0.0
        for d in r.normal(size=(rays, 3)):
            d = Vector(d).normalized() + n * 1.02
            d.normalize()
            got = tree.ray_cast(v.co + n * 0.0012, d, reach)
            if got[0] is not None:
                hit += 1 - 0.6 * got[3] / reach
        out[i] = 1 - hit / rays
    return out


def tinted(me, ao=None, own=0, light=0.5):
    """its corners' colour, for the game's shader: `light`, half all round (its picture as painted; more, brighter; or one for each of its own
    corners), less where it's shut in (its first `own` corners; the rest its ink)"""
    while me.color_attributes:
        me.color_attributes.remove(me.color_attributes[0])
    c = np.ones((len(me.vertices), 4), F32)
    c[:, :3] = light if ao is None else 0.5
    if ao is not None:
        k = np.clip(ao * 1.12, 0, 1) ** 0.9
        c[:own, :3] = np.asarray(light, F32) * mix(np.asarray((0.52, 0.3, 0.16), F32), (1, 1, 1), k)
    a = me.color_attributes.new("Raw", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", c.ravel())
    me.color_attributes.active_color = a


def joined(name, bits, me, spot, over=(), mat=None, plate=None, reach=0.075):
    """several pieces as one: each (its name, where), its ink round it, its corners shaded by the rest and by what's `over` it, as far off as
    `reach`; standing on `plate`'s own inside, where it goes up"""
    import bmesh
    import bpy

    def together(some, to):
        bm = bmesh.new()
        for one, m in some:
            was = len(bm.verts)
            bm.from_mesh(one)
            bm.verts.ensure_lookup_table()
            bmesh.ops.transform(bm, matrix=m, verts=bm.verts[was:])
            if plate and not one.name.startswith(("SoyPool", "FriesPaper", "TempuraPaper")):
                for v in bm.verts[was:]:
                    v.co.z += float(floor_at(plate, v.co.x, v.co.y)) * min(1.0, max(0.0, 1 - v.co.z / 0.05))
        k = len(bm.verts)
        out = bpy.data.meshes.new(to)
        bm.to_mesh(out)
        bm.free()
        return out, k

    def lines(n):
        """the ink of a piece alone"""
        one = me[n].copy()
        one.name = n
        k = len(one.vertices)
        # (many small ones close together: each its own line, but a fine one; what's on the rice balls' counter between the two, by its dishes)
        # (none round a cup's inside: there it would only ever show from under it)
        G.inked(one, spot, n == "Leaf", 0.0036 if n in PREP else 0.0032 if len(bits) > 6 else G.INK, unseen=(lambda p: p.normal.xy.dot(p.calc_center_median().xy) < 0) if n == "BentoCup" else None)
        q = bmesh.new()
        q.from_mesh(one)
        q.verts.ensure_lookup_table()
        bmesh.ops.delete(q, geom=q.verts[:k], context="VERTS")
        q.to_mesh(one)
        q.free()
        return one
    bare, own = together([(me[n], m) for n, m in bits], name + "_bare")
    ao = shaded(bare, over, reach=reach)
    inks = {n: lines(n) for n, _ in bits if n not in BARE}
    out, _ = together([(me[n], m) for n, m in bits] + [(inks[n], m) for n, m in bits if n in inks], name)
    for p in out.polygons:
        p.use_smooth = True
    if mat is not None:
        out.materials.append(mat)
    tinted(out, ao, own, np.concatenate([np.full((len(me[n].vertices), 3), LIT.get(n, 0.5), F32) for n, _ in bits]))
    for m in (bare, *inks.values()):
        bpy.data.meshes.remove(m)
    return out


def heaps(me):
    """the chips, the pods and the tempura let fall onto their plate: [(name, [(the piece's name, where)])] in Blender's frame"""
    import bpy
    from mathutils import Matrix, Quaternion, Vector
    from fall import Fall
    P = lambda x, y, z: Vector((x, -z, y))         # noqa: E731  (the kit's frame to Blender's)

    def holder(*names):
        """the plate (its floor at 0) and its paper, for them to fall on"""
        out = []
        for n in names:
            o = bpy.data.objects.new("Hold", me[n].copy())
            o.location = (0, 0, -FLOOR) if n == "DishPlate" else (0, 0, 0)
            bpy.context.scene.collection.objects.link(o)
            out.append(o)
        return out

    def drop(name, kinds, on, tries, good, seed_, each=36, drops=4):
        """`kinds` one after another, let down at `tries(rnd, k)` (x, z, its turn), each left where `good(k, m)` is least"""
        hold = holder(*on)
        fall, rnd, out, backs = Fall(hold, friction=1.0), random.Random(seed_), [], 0
        while len(out) < len(kinds):
            k = len(out)
            where = None
            for more in (1, 3):
                spots = []
                for _ in range(each * more):
                    x, z, turn = tries(rnd, k)
                    spots.append((x, -z, turn))
                where = fall.put(me[kinds[k]], 1.0, spots, lambda m: good(k, m), drops * more, 0.0 if more == 1 else 0.3)
                if where is not None:
                    break
            if where is None:
                backs += 1
                if not out or backs > 12:
                    raise RuntimeError("HEAP %s: no room for %s after %d" % (name, kinds[k], k))
                n = min(1 + backs // 2, k)
                fall.back(n)
                del out[-n:]
                continue
            out.append((kinds[k], where))
        fall.done()
        for o in hold:
            q = o.data
            bpy.data.objects.remove(o)
            bpy.data.meshes.remove(q)
        print("STOVE_HEAP", name, len(out), "taken back", backs, "top %.3f" % max((m @ v.co).z for n, m in out for v in me[n].vertices))
        return name, out

    def reach(m, ends):
        return max((m @ e).xy.length for e in ends)
    lie = lambda rnd, yaw, tip=0.25: Quaternion((0, 0, 1), yaw) @ Quaternion((1, 0, 0), rnd.gauss(0, tip)) @ Quaternion((0, 1, 0), rnd.uniform(0, TAU))     # noqa: E731
    out = []

    # (the chips: across one another every way, heaped in the middle, none out over the plate's rim)
    kinds = ["Chip%d" % ((k * 7) % 4) for k in range(20)]
    rest = {n: (Vector((0, 0.078, 0)), Vector((0, -0.078, 0))) for n in ("Chip0", "Chip1", "Chip2", "Chip3")}

    def chips_at(rnd, k):
        r, a = 0.066 * math.sqrt(rnd.random()), rnd.uniform(0, TAU)
        return r * math.cos(a) + 0.012, r * math.sin(a) - 0.012, lie(rnd, rnd.uniform(0, TAU), 0.12)

    def chips_good(k, m):
        if reach(m, rest[kinds[k]]) > 0.132:
            return None
        c = m.translation
        return max((m @ e).z for e in rest[kinds[k]]) + 0.12 * math.hypot(c.x - 0.012, c.y - 0.012)
    out.append(drop("Fries", kinds, ("DishPlate", "FriesPaper"), chips_at, chips_good, 469))

    # (the pods: lying on their sides, a mound of them)
    kinds2 = ["Pod%d" % ((k * 3 + 1) % 4) for k in range(19)]

    def pods_at(rnd, k):
        r, a = 0.056 * math.sqrt(rnd.random()), rnd.uniform(0, TAU)
        return r * math.cos(a), r * math.sin(a), Quaternion((0, 0, 1), rnd.uniform(0, TAU)) @ Quaternion((1, 0, 0), rnd.choice((0, math.pi)) + rnd.gauss(0, 0.2)) @ Quaternion((0, 1, 0), rnd.gauss(0, 0.2))

    def pods_good(k, m):
        if reach(m, (Vector((0.05, 0, 0)), Vector((-0.05, 0, 0)))) > 0.106:
            return None
        c = m.translation
        return c.z + 0.5 * c.xy.length
    out.append(drop("Edamame", kinds2, ("DishPlate",), pods_at, pods_good, 1673))

    # (the tempura: two rounds of sweet potato leaning at the back, the leaves behind them, the prawns before, one up on the others, their tails
    # up to the right)
    plan = [("SweetCut", (-0.052, -0.034), 0.0), ("SweetCut", (-0.018, -0.05), 0.0), ("Prawn0", (0.0, 0.052), 0.32), ("Prawn1", (0.014, 0.0), 0.42), ("LeafFried", (0.05, -0.052), 0.9),
            ("Prawn2", (0.004, 0.022), 0.62), ("LeafFried", (0.012, -0.066), 0.2)]

    def temp_at(rnd, k):
        n, (x, z), yaw = plan[k]
        x, z = x + rnd.gauss(0, 0.012), z + rnd.gauss(0, 0.012)
        turn = Quaternion((0, 0, 1), yaw + rnd.gauss(0, 0.16))
        if n == "SweetCut":
            return x, z, turn @ Quaternion((1, 0, 0), rnd.uniform(-0.1, 0.55)) @ Quaternion((0, 1, 0), rnd.gauss(0, 0.2))
        if n == "LeafFried":
            return x, z, turn @ Quaternion((1, 0, 0), rnd.uniform(-0.1, 0.8)) @ Quaternion((0, 1, 0), rnd.gauss(-0.3, 0.2))
        return x, z, turn @ Quaternion((0, 1, 0), rnd.gauss(-0.1, 0.12)) @ Quaternion((1, 0, 0), rnd.gauss(0, 0.35))

    def temp_good(k, m):
        n, (x, z), yaw = plan[k]
        ends = {"SweetCut": (Vector((0.045, 0, 0)), Vector((-0.045, 0, 0)), Vector((0, 0.045, 0)), Vector((0, -0.045, 0)))}.get(n, (Vector((0.085 if n != "LeafFried" else 0.055, 0, 0)), Vector((-0.078 if n != "LeafFried" else -0.055, 0, 0))))
        if reach(m, ends) > (0.128 if n.startswith("Prawn") else 0.112):
            return None
        c, way = m.translation, (m.to_3x3() @ Vector((1, 0, 0))).normalized()
        if n.startswith("Prawn") and way.x < 0.6:
            return None
        if n == "LeafFried" and (m.to_3x3() @ Vector((0, 0, 1))).z < 0.2:
            return None
        return math.hypot(c.x - x, c.y + z) + (0.25 * c.z if k != 5 else -0.2 * c.z) - (0.04 * way.z if n.startswith("Prawn") else 0)
    out.append(drop("Tempura", [n for n, _, _ in plan], ("DishPlate", "TempuraPaper"), temp_at, temp_good, 1362, each=48, drops=6))
    return out


def made():
    """every food of the page, and its three pictures"""
    foods = [f() for f in DISHES] + pieces()
    for f in foods:
        f.look["texels"] = f.look.get("texels", 1.0) * FINE.get(f.name.rstrip("0123456789"), 1.0)
    page = Page("FoodStove", foods, 1024)
    page.NEAR = 0.85
    page.bake(ao_samples=28, ao_dist=0.07)
    return foods, page


def build(foods, mat=None):
    """the nodes: each dish's food and what's beside it, the plates; as meshes in Blender's frame (Z up), {name: mesh}"""
    import bpy
    from mathutils import Matrix
    turn = Matrix.Rotation(math.pi / 2, 4, "X")
    # (a place in the kit's frame to Blender's)
    put = lambda deg, at_, k=1.0: turn @ Matrix(np.asarray(turned("y", deg, at_, k)).tolist()) @ turn.inverted()     # noqa: E731
    spot = G.spots(foods[-1])
    me = {}
    for f in foods:
        f.me.transform(turn @ Matrix.Scale(SMALLER.get(f.name, 1.0), 4))
        me[f.name] = f.me
    plate = me["DishPlate"].copy()
    plate.transform(Matrix.Translation((0, 0, -FLOOR)))
    top = TOFU[1] - 0.001
    leaf = [("Leaf", turn @ Matrix(np.asarray(tucked(k)).tolist()) @ turn.inverted()) for k in range(2)]
    # (what lies beside each dish on its plate, and what's over that)
    beside = {
        "TamagoyakiSide": [("Leaf", put(52, (0.026, 0.0012, -0.03), 0.92)), ("Oroshi", put(20, (-0.047, 0.0, 0.066)))],
        "OmuriceSide": [("OmuRice", put(-36, (0.112, 0.0, 0.054))), ("Parsley", put(30, (-0.112, 0.0, 0.066), 1.05))],
        "HandRoll": [("HandRoll", Matrix.Identity(4)), *leaf],
        "HandRollSide": [("Gari", put(-34, (0.078, 0.0, -0.05)))],
        "FriesSide": [("FriesPaper", put(0, (0, 0.001, 0))), ("Ketchup", put(34, (-0.074, 0.002, 0.066)))],
        "TempuraSide": [("TempuraPaper", put(0, (0, 0.001, 0)))],
        "HiyayakkoSide": [("Leaf", put(152, (-0.05, 0.0012, -0.05))), ("SoyPool", put(6, (0.003, 0.0, 0.026)))],
        # (what's on the tofu goes with it into a takeaway's box: shops/grill/kitchen/PulpBoxes)
        "HiyayakkoTop": [("Scallion", put(20, (0.044, top, -0.024))), ("GingerPaste", put(-20, (0.04, top, 0.018), 0.95)), ("Bonito", put(14, (-0.026, top, -0.002), 0.82))]}
    out = {n: joined(n, bits, me, spot, [plate], mat) for n, bits in heaps(me)}
    out["HandRoll"] = joined("HandRoll", beside.pop("HandRoll"), me, spot, [plate], mat)
    for f in foods:
        if f.name in {d.name for d in foods[:len(DISHES)]} and f.name not in out:
            m = f.me
            if f.name not in BARE:
                # (none over a plate's own floor: it would only ever show from under it)
                G.inked(m, spot, False, unseen=(lambda p: p.normal.z > 0.95 and p.calc_center_median().z < FLOOR + 0.002) if f.name.endswith("Plate") else None, footed=f.name not in AT_BAR)
            tinted(m, light=LIT.get(f.name, 0.5))
            if mat is not None:
                m.materials.append(mat)
            out[f.name] = m
    for n, bits in beside.items():
        out[n] = joined(n, bits, me, spot, [out[re.sub("(Side|Top)$", "", n)]], mat, "OmuPlate" if n == "OmuriceSide" else "DishPlate")
    box = bpy.data.meshes.new("Box")
    box.from_pydata([(x, -z, y) for q in bento_walls() for x, y, z in q], [], [tuple(range(4 * i, 4 * i + 4)) for i in range(len(bento_walls()))])
    out["BentoSides"] = joined("BentoSides", [(n, turn @ Matrix(np.asarray(m).tolist()) @ turn.inverted()) for n, m in bento_bits()], me, spot, [box], mat, reach=0.035)
    bpy.data.meshes.remove(box)
    stand = lambda m: turn @ Matrix(np.asarray(m).tolist()) @ turn.inverted()       # noqa: E731
    cells_ = bpy.data.meshes.new("Cells")
    cells_.from_pydata([(x, -z, y) for q in cell_walls() for x, y, z in q], [], [tuple(range(4 * i, 4 * i + 4)) for i in range(len(cell_walls()))])
    out["PrepFoods"] = joined("PrepFoods", [(n, stand(m)) for n, m in prep_bits()], me, spot, [cells_], mat, reach=0.035)
    bpy.data.meshes.remove(cells_)
    out.update((n, joined(n, [(n, Matrix.Identity(4))], me, spot, [], mat)) for n in PREP)
    bpy.data.meshes.remove(plate)
    return out


def main(argv):
    import bpy
    import foodkit as K
    look = argv[0] == "look"
    out = argv[1] if look else argv[0]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    foods, page = made()
    for f in foods:
        K.stats(f)
    if look:
        import foodlook
        os.makedirs(out, exist_ok=True)
        got = build(foods)
        # (the kit's frame again, to be drawn beside the rest)
        from mathutils import Matrix
        drawn = []
        for n, m in got.items():
            m.transform(Matrix.Rotation(-math.pi / 2, 4, "X"))
            f = Food(n, [])
            f.me, f.blown = m, None
            drawn.append(f)
        foodlook.dump(drawn, page, out)
        for nm, arr in (("colour", page.colour), ("normal", page.normal), ("mask", page.mask)):
            foodlook.png(os.path.join(out, nm + ".png"), arr[::-1])
        print("STOVE_LOOK", " ".join("%s:%d" % (n, sum(len(p.vertices) - 2 for p in m.polygons)) for n, m in got.items()))
        return
    from common import export_dish
    from mathutils import Matrix
    mat = K.material("FoodStove", K.to_image("T_FoodStove", page.colour), K.to_image("T_FoodStove_N", page.normal, data=True), K.to_image("T_FoodStove_M", K.half(page.mask), data=True))
    root = bpy.data.objects.new("StoveFood", None)
    bpy.context.collection.objects.link(root)
    parts = []
    for k, (n, m) in enumerate(build(foods, mat).items()):
        m.transform(Matrix.Scale(1.0 if n in AS_MADE else 0.5 if n in AT_BAR else OUT, 4))
        x, y, z = AT_BAR.get(n, (0, 0, 0))
        m.transform(Matrix.Translation((x, -z, y)))
        o = bpy.data.objects.new(n, m)
        bpy.context.collection.objects.link(o)
        o.parent = root
        # (laid out in a row, for the preview; the game finds each by its name)
        o.location = (-2.0 + 0.24 * k, 0.0, 0.0)
        parts.append(o)
        print("STOVE %-16s %4d faces with its ink" % (n, sum(len(p.vertices) - 2 for p in m.polygons)))
    export_dish(root, [*parts, root], os.path.join(out, "public", "models", "stoveFood.glb"), os.path.join(out, "blender", "stovefood.blend"), ladder=False)
    print("STOVE_DONE")


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1:])
