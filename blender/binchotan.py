"""Binchotan (備長炭): the sticks and the pieces they break into, for the crate, the hand and the fire.

As it comes from the kiln: hard, dark grey with a silvery sheen, dusted with the white ash it's smothered in, a little bent, never quite
round, checked across and split along. Six sticks, each its own (item 1835, the owner's 「看起來要很像真的」: they were six alike): a long
round, a stout one, one snapped off slantwise, a round split in half, a split wedge, and a broken stub; six broken pieces. One material for
all of them, its pictures laid out as an atlas (the bark, the split wood's grain, the ends: sawn, with their rings and the checks out from
the heart, and snapped, glassy and faceted): the face, its relief, and how it burns (the emissive texture, which the game's own shader reads
as numbers, shops/grill/kitchen/coalLayer: green the seams the heat shows through, blue where the ash lies on it, red how late it catches).

Run:
    blender -b --factory-startup --python blender/binchotan.py -- <project path>
Writes public/models/binchotan.glb and blender/binchotan.blend.

Frame: each piece along +y (the game's up; Blender's +z), its middle at the origin: a stick 0.3 long and about 0.032 round (the game scales
it to each stick's length and thickness), a piece 0.05 to 0.1 long. A split one's split face looks along +x (the game lays it that side up,
its bark down). Nodes: BinStick0..5, BinChunk0..5, and BinAsh0..5 (clumps of ash about 0.04 across, open underneath at y = 0: their
flattened undersides left out, as they lie in the salt).
"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402,F403

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

seed(77)
bpy.ops.wm.read_factory_settings(use_empty=True)
R0 = np.random.default_rng(3)

# =====================================================================
# Pictures: one atlas (512 px): the bark (round it across, its length up; it meets itself round the stick), a band of split grain beside it,
# three ends along the top
# =====================================================================
N = 512
BARK_W, BARK_H = 388, 356
SPLIT = (398, 508)
ENDS = [(66, 438), (206, 438), (346, 438)]
END_R = 62


def crack_field(w, h, lines, wrap):
    """how near each pixel is to the nearest of the `lines` (each a run of (x, y, width) px), less the line's own half width there: under 0
    in it"""
    out = np.full((h, w), 99.0, np.float32)
    P = 14
    for line in lines:
        pts = np.asarray(line, np.float32)
        seg = np.hypot(*(np.diff(pts[:, :2], axis=0).T))
        t = np.concatenate([[0], np.cumsum(seg)])
        s = np.linspace(0, t[-1], max(2, int(t[-1] / 0.7)))
        for x, y, wd in zip(np.interp(s, t, pts[:, 0]), np.interp(s, t, pts[:, 1]), np.interp(s, t, pts[:, 2])):
            y0, y1 = max(0, int(y) - P), min(h, int(y) + P + 1)
            if y0 >= y1:
                continue
            xs = np.arange(int(x) - P, int(x) + P + 1)
            if not wrap:
                xs = xs[(xs >= 0) & (xs < w)]
                if not len(xs):
                    continue
            d = np.hypot(xs[None, :] - x, np.arange(y0, y1)[:, None] - y) - wd / 2
            cols = xs % w
            block = out[y0:y1][:, cols]
            out[y0:y1, cols] = np.minimum(block, d.astype(np.float32))
    return out


def wander(p, a, n, step, rng, sway, width):
    """a crack from p, setting off at angle a, `n` steps of `step` px, wandering, thinning out at both ends"""
    x, y = p
    out = []
    for i in range(n + 1):
        k = math.sin(math.pi * (i + 0.6) / (n + 1.2)) ** 0.7
        out.append((x, y, width * k))
        a += float(rng.normal(0, sway))
        x += math.cos(a) * step
        y += math.sin(a) * step
    return out


def cut(img, w, h):
    """a square picture that tiles, drawn w x h"""
    ys = (np.arange(h) * N / h).astype(int)
    xs = (np.arange(w) * N / w).astype(int)
    return img[np.ix_(ys, xs)]


def crazing(w, h, across, along, rng, wrap):
    """the ash's crazing: how near each pixel is to an edge between cells (`across` of them round, `along` lengthwise, uneven), px"""
    px = (np.arange(across)[None, :] + 0.5 + rng.uniform(-0.42, 0.42, (along, across))) * w / across
    py = (np.arange(along)[:, None] + 0.5 + rng.uniform(-0.42, 0.42, (along, across))) * h / along
    px, py = px.ravel(), py.ravel()
    if wrap:
        px, py = np.concatenate([px - w, px, px + w]), np.concatenate([py, py, py])
    Y, X = np.meshgrid(np.arange(h) + 0.5, np.arange(w) + 0.5, indexing="ij")
    a, b = np.full((h, w), 1e9, np.float32), np.full((h, w), 1e9, np.float32)
    for x, y in zip(px, py):
        d = np.hypot(X - x, (Y - y) * 0.8).astype(np.float32)
        b = np.minimum(b, np.maximum(a, d))
        a = np.minimum(a, d)
    return b - a


zero = np.zeros((N, N), np.float32)
face = np.zeros((N, N, 3), np.float32) + 0.16
height, seams, ash, late = zero.copy() + 0.5, zero.copy(), zero.copy() + 0.7, zero.copy() + 0.5

# ---- the bark
yy = np.tile(((np.arange(BARK_H) + 0.5) / BARK_H)[:, None], (1, BARK_W)).astype(np.float32)
fibre = cut(fbm(N, 40, 3, 3), BARK_W, BARK_H)
broad = cut(fbm(N, 5, 3, 4), BARK_W, BARK_H)
speck = cut(fbm(N, 90, 60, 2), BARK_W, BARK_H)
lines = []
for i in range(7):
    lines.append(wander((R0.uniform(0, BARK_W), R0.uniform(-10, BARK_H * 0.7)), math.pi / 2 + R0.normal(0, 0.08), int(R0.integers(9, 26)), 9, R0, 0.13, float(R0.uniform(1.6, 3.4))))
for i in range(30):
    lines.append(wander((R0.uniform(0, BARK_W), R0.uniform(4, BARK_H - 4)), R0.choice([0, math.pi]) + R0.normal(0, 0.35), int(R0.integers(3, 9)), 7, R0, 0.4, float(R0.uniform(1.0, 2.6))))
near_ = crack_field(BARK_W, BARK_H, lines, True)
core, halo = 1 - smooth(-0.6, 0.9, near_), 1 - smooth(0, 7, near_)
tip = np.minimum(yy, 1 - yy)
flaked = smooth(0.64, 0.7, cut(fbm(N, 15, 11, 4), BARK_W, BARK_H) * 0.55 + broad * 0.45)
craze = 1 - smooth(0.4, 2.4, crazing(BARK_W, BARK_H, 16, 13, R0, True) + (speck - 0.5) * 2.2)
b_face = mix((0.13, 0.13, 0.14), (0.27, 0.27, 0.29), smooth(0.3, 0.8, fibre))
b_face = mix(b_face, (0.47, 0.47, 0.48), smooth(0.45, 0.85, broad) * 0.34 + smooth(0.7, 0.8, speck) * 0.25)
b_face = mix(b_face, (0.05, 0.05, 0.05), np.clip(core * 0.9 + (1 - smooth(0.12, 0.3, fibre)) * 0.4, 0, 1))
b_seam = np.clip(core + craze * 0.4 + halo * 0.28 + (1 - smooth(0.1, 0.26, fibre)) * 0.3 + (1 - smooth(0.0, 0.05, tip)) * 0.7, 0, 1)
b_ash = np.clip((0.62 + 0.38 * smooth(0.25, 0.7, broad)) * (1 - 0.92 * core) * (1 - 0.4 * halo) * (1 - 0.55 * craze) * (1 - 0.85 * flaked) - 0.12 * (1 - fibre) - 0.5 * (1 - smooth(0.0, 0.06, tip)), 0, 1)
b_late = np.clip(smooth(0.0, 0.42, tip) * 0.85 + (broad - 0.5) * 0.5 - halo * 0.3, 0, 1)
b_high = 0.62 - core * 0.55 - halo * 0.08 + (fibre - 0.5) * 0.3 - flaked * 0.1

# ---- the split wood's grain: straight along it, a few breaks across
SW = SPLIT[1] - SPLIT[0]
grain = cut(fbm(N, 64, 2, 3), SW, BARK_H)
s_broad = cut(fbm(N, 4, 6, 4), SW, BARK_H)
s_lines = [wander((R0.uniform(6, SW - 6), R0.uniform(0, BARK_H * 0.6)), math.pi / 2 + R0.normal(0, 0.03), int(R0.integers(10, 24)), 9, R0, 0.04, float(R0.uniform(1.2, 2.4))) for _ in range(4)]
s_lines += [wander((R0.uniform(0, SW), R0.uniform(10, BARK_H - 10)), R0.normal(0, 0.15), int(R0.integers(3, 8)), 7, R0, 0.25, float(R0.uniform(1.0, 2.2))) for _ in range(9)]
s_near = crack_field(SW, BARK_H, s_lines, False)
s_core, s_halo = 1 - smooth(-0.6, 0.9, s_near), 1 - smooth(0, 6, s_near)
sx = np.tile(((np.arange(SW) + 0.5) / SW)[None, :], (BARK_H, 1)).astype(np.float32)
s_edge = 1 - smooth(0.0, 0.09, np.minimum(sx, 1 - sx))
s_craze = 1 - smooth(0.4, 2.2, crazing(SW, BARK_H, 5, 15, R0, False) + (grain - 0.5) * 2.0)
s_tip = np.minimum(yy[:, :SW], 1 - yy[:, :SW])
s_face = mix((0.15, 0.15, 0.16), (0.34, 0.34, 0.36), smooth(0.25, 0.8, grain))
s_face = mix(s_face, (0.05, 0.05, 0.05), s_core * 0.9)
s_seam = np.clip(s_core + s_craze * 0.35 + s_halo * 0.2 + (1 - smooth(0.12, 0.34, grain)) * 0.4 + s_edge * 0.65 + (1 - smooth(0.0, 0.05, s_tip)) * 0.7, 0, 1)
s_ash = np.clip((0.6 + 0.4 * smooth(0.2, 0.7, s_broad)) * (1 - 0.9 * s_core) * (1 - 0.5 * s_craze) - 0.2 * (1 - grain) - 0.6 * s_edge, 0, 1)
s_late = np.clip(smooth(0.0, 0.4, s_tip) * 0.6 + (s_broad - 0.5) * 0.5 + 0.1 - s_edge * 0.4, 0, 1)
s_high = 0.6 - s_core * 0.5 + (grain - 0.5) * 0.4


def put(x0, y0, w, h, f, hi, se, a, l):
    face[y0:y0 + h, x0:x0 + w] = f
    height[y0:y0 + h, x0:x0 + w] = hi
    seams[y0:y0 + h, x0:x0 + w] = se
    ash[y0:y0 + h, x0:x0 + w] = a
    late[y0:y0 + h, x0:x0 + w] = l


# (each a few pixels past its edge, so the smaller copies of the picture don't draw its neighbour in)
G = 4
wrapx = np.arange(-0, BARK_W + G) % BARK_W
put(0, 0, BARK_W + G, BARK_H, b_face[:, wrapx], b_high[:, wrapx], b_seam[:, wrapx], b_ash[:, wrapx], b_late[:, wrapx])
padx = np.clip(np.arange(-G, SW + 4), 0, SW - 1)
put(SPLIT[0] - G, 0, SW + G + 4, BARK_H, s_face[:, padx], s_high[:, padx], s_seam[:, padx], s_ash[:, padx], s_late[:, padx])
for k in range(4):
    for im in (face, height, seams, ash, late):
        im[BARK_H + k, :] = im[BARK_H - 1, :]

# ---- the ends: two sawn (rings, and checks out from the heart), one snapped (shell-like facets, glassy)
rough_ = fbm(N, 40, 40, 3)
for e, (cx, cy) in enumerate(ENDS):
    x0, y0, S = cx - END_R - 4, cy - END_R - 4, 2 * END_R + 8
    X, Y = np.meshgrid(np.arange(S) + 0.5 - S / 2, np.arange(S) + 0.5 - S / 2)
    X, Y = X.astype(np.float32), Y.astype(np.float32)
    ang = np.arctan2(Y, X)
    rr = np.hypot(X, Y) / END_R
    ro = rough_[y0:y0 + S, x0:x0 + S]
    if e < 2:
        off = 0.05 * math.sin(1 + e) + 0.06 * np.sin(ang * 2 + e) + 0.025 * np.sin(ang * 5 + 2 * e)
        rings = 0.5 + 0.5 * np.sin((rr * (1 + off)) * 2 * math.pi * (6.5 + 1.5 * e) + 1.5 * (ro - 0.5))
        # (checks: a few, uneven, in from the rim, none meeting in the middle: evenly round it they read as an orange's segments)
        spokes = []
        for i, (at_, deep_) in enumerate((((0.3, 0.95), (1.5, 0.3), (2.6, 0.62), (4.4, 0.8), (5.2, 0.22)), ((0.9, 0.5), (2.2, 0.98), (3.9, 0.35), (5.6, 0.7)))[e]):
            k_ = float(R0.uniform(-0.25, 0.25))
            spokes.append([(S / 2 + math.cos(at_ + k_ * t + 0.1 * math.sin(7 * t + i)) * END_R * (1.02 - deep_ * t), S / 2 + math.sin(at_ + k_ * t + 0.1 * math.sin(7 * t + i)) * END_R * (1.02 - deep_ * t), 3.0 - 2.4 * t) for t in np.linspace(0, 1, 9)])
        nr = crack_field(S, S, spokes, False)
        co, ha = 1 - smooth(-0.6, 0.9, nr), 1 - smooth(0, 6, nr)
        f = mix((0.12, 0.12, 0.13), (0.27, 0.27, 0.28), rings * 0.45 + ro * 0.55)
        f = mix(f, (0.04, 0.04, 0.04), co * 0.9)
        hi = 0.6 - 0.5 * co + 0.14 * rings + 0.1 * (ro - 0.5)
        se = np.clip(co + 0.25 * ha + 0.16 * (1 - smooth(0.0, 0.35, rings)) + 0.7 * smooth(0.86, 1.0, rr), 0, 1)
        a = np.clip((0.5 + 0.5 * ro) * (1 - 0.9 * co) - 0.2 * (1 - rings) - 0.7 * smooth(0.82, 1.0, rr), 0, 1)
        la = np.clip(0.42 * (1 - rr) + 0.2 * (ro - 0.5) - 0.25 * ha + 0.05, 0, 1)
    else:
        # (facets: the plane of each the nearest of a few points', its tone its own)
        px, py = R0.uniform(-1, 1, 11) * END_R, R0.uniform(-1, 1, 11) * END_R
        d = np.stack([np.hypot(X - a_, (Y - b_) * 1.4) for a_, b_ in zip(px, py)])
        o = np.sort(d, axis=0)
        cell = np.argmin(d, axis=0)
        edge = 1 - smooth(0.0, 3.4, o[1] - o[0])
        tone = R0.uniform(0, 1, 11)[cell].astype(np.float32)
        shell = 0.5 + 0.5 * np.sin(o[0] * 0.55)
        f = mix((0.11, 0.11, 0.12), (0.38, 0.38, 0.41), np.clip(tone * 0.75 + shell * 0.2, 0, 1))
        f = mix(f, (0.05, 0.05, 0.05), edge * 0.6)
        tx, ty = R0.normal(0, 1, 11)[cell], R0.normal(0, 1, 11)[cell]
        hi = (0.55 + (tx * X + ty * Y) / END_R * 0.16 - edge * 0.12).astype(np.float32)
        se = np.clip(edge * 0.8 + 0.7 * smooth(0.86, 1.0, rr) + 0.12 * (1 - shell), 0, 1)
        a = np.clip((0.45 + 0.4 * tone) * (1 - 0.8 * edge) - 0.7 * smooth(0.82, 1.0, rr), 0, 1)
        la = np.clip(0.3 * (1 - rr) + 0.25 * tone - 0.2 * edge, 0, 1)
    put(x0, y0, S, S, f, hi, se, a, la)

face_tex = image("binFace", face)
nrm_tex = image("binNormal", to_normal(height.astype(np.float32), 3.2), data=True)
burn_tex = image("binBurn", np.stack([late, seams, ash], -1))
if len(argv) > 1:
    # (the pictures, to look at)
    for im in (face_tex, nrm_tex, burn_tex):
        im.save_render(os.path.join(argv[1], im.name + ".png")) if False else im.save(filepath=os.path.join(argv[1], im.name + ".png"))

MAT = pbr("Binchotan", (1, 1, 1), tex=face_tex, nrm=nrm_tex, nrm_strength=1.0, rough=0.42, metal=0.35, emit=(1, 1, 1), emit_strength=1.0, emit_tex=burn_tex)

# =====================================================================
# The sticks
# =====================================================================
LEN, RAD = 0.3, 0.032


def piece(name, L, R, rng, section="round", NA=10, NL=4, bend=0.03, wob=0.05, jag=0.004, slant=(0.0, 0.0), ends=(0, 1), taper=0.06, flip=(False, False)):
    """a stick (or a piece of one) along z. `section`: 'round' (never quite: a few low ridges and flats, `wob`), 'half' (its split face a
    chord looking along +x) or 'wedge' (split twice, the edge between the two faces along +x), the bark round the rest. Bent a little,
    thicker at one end; each end cut across (`ends` 0 or 1: which of the sawn pictures) or snapped (2: rough, a ring inside it sunk or proud
    by turns), wandering by `jag`, sloped across by `slant` (of its radius). Closed across in a ladder, not a fan"""
    ph = rng.uniform(0, 6.28, 4)
    # (round it: each point's angle and how far out, and the runs of them that shade as one: the bark, and each split face its own)
    if section == "round":
        ring = [(2 * math.pi * i / NA, 1.0) for i in range(NA)]
        runs = [("bark", list(range(NA)) + [0])]
        heart, far = (0.0, 0.0), 1.0
    elif section == "half":
        a0 = math.radians(52)
        ring = [(a0 + (2 * math.pi - 2 * a0) * i / (NA - 1), 1.0) for i in range(NA)]
        runs = [("bark", list(range(NA))), ("split", [NA - 1, 0])]
        heart, far = (math.cos(a0), 0.0), 1.0 + math.cos(a0)
    else:
        a0 = math.radians(112)
        ring = [(0.0, 1.0)] + [(a0 + (2 * math.pi - 2 * a0) * i / (NA - 2), 1.0) for i in range(NA - 1)]
        runs = [("split", [0, 1]), ("bark", list(range(1, NA))), ("split", [NA - 1, 0])]
        heart, far = (1.0, 0.0), 2.0

    def at(i, j):
        a, k = ring[i % len(ring)]
        t = j / NL
        r = k * (1 + wob * math.sin(3 * a + ph[0] + 0.8 * t) + 0.6 * wob * math.sin(5 * a + ph[1] - 1.1 * t)) * (1 + taper * (t - 0.5)) / (1 + 0.5 * wob)
        x, y = R * r * math.cos(a), R * r * math.sin(a)
        z = -L / 2 + L * t
        for end, jj, sg in ((0, 0, 1), (1, NL, -1)):
            if j == jj:
                z += sg * (jags[end][i % len(ring)] + slant[end] * R * (1 + math.cos(a - ph[2 + end])) / 2)
        s = bend * L * math.sin(t * math.pi)
        return x + s * math.cos(ph[3]), y + s * math.sin(ph[3]), z

    jags = [[abs(float(rng.normal(0, jag))) for _ in ring] for _ in range(2)]
    vs, fs, uvs, soft = [], [], [], []
    bw, bh = BARK_W / N, BARK_H / N

    def uv_along(z):
        v = min(1.0, max(0.0, (z + L / 2) / L)) if L > 0.2 else 0.5 + z / LEN
        return (1 - v if flip[1] else v) * (bh - 2 / N) + 1 / N

    for kind, run in runs:
        base, m = len(vs), len(run)
        for j in range(NL + 1):
            for q, i in enumerate(run):
                p = at(i, j)
                vs.append(p)
                if kind == "bark":
                    a = ring[i][0] / (2 * math.pi) if not (q == m - 1 and section == "round") else 1.0
                    u = (1 - a if flip[0] else a) * bw
                else:
                    u = (SPLIT[0] + 1 + (SW - 2) * q / (m - 1)) / N
                uvs.append((u, uv_along(p[2])))
        for j in range(NL):
            for q in range(m - 1):
                a = base + j * m + q
                fs.append((a, a + 1, a + 1 + m, a + m))
                soft.append(True)
    # (the ends)
    n = len(ring)
    for end, j, sg in ((0, 0, -1), (1, NL, 1)):
        pts = [at(i, j) for i in range(n)]
        ex, ey = ENDS[ends[end]]
        mx, my = sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
        ox, oy = (mx, my) if section == "round" else (heart[0] * R + (mx if section == "round" else 0), 0.0)

        def end_uv(p):
            k = (END_R - 1.5) / (R * far * 1.06)
            return (ex + (p[0] - ox) * k) / N, (ey + (p[1] - oy) * k * (-sg)) / N

        first = len(vs)
        for p in pts:
            vs.append(p)
            uvs.append(end_uv(p))
        ring_ = [first + i for i in range(n)]
        if ends[end] == 2:
            cz = sum(p[2] for p in pts) / n + sg * float(rng.uniform(0.05, 0.28)) * R
            inner = len(vs)
            for p in pts:
                q = (mx + (p[0] - mx) * 0.52, my + (p[1] - my) * 0.52, 0.45 * p[2] + 0.55 * cz + float(rng.normal(0, 0.1 * R)))
                vs.append(q)
                uvs.append(end_uv(q))
            for i in range(n):
                p, q = first + i, first + (i + 1) % n
                a, b = inner + i, inner + (i + 1) % n
                fs.append((p, a, b, q) if sg < 0 else (p, q, b, a))
                soft.append(False)
            ring_ = [inner + i for i in range(n)]
        if sg < 0:
            ring_ = ring_[::-1]
        lo, hi = 1, n - 1
        fs.append((ring_[0], ring_[1], ring_[n - 1]))
        soft.append(False)
        while hi - lo > 2:
            fs.append((ring_[lo], ring_[lo + 1], ring_[hi - 1], ring_[hi]))
            soft.append(False)
            lo += 1
            hi -= 1
        if hi - lo == 2:
            fs.append((ring_[lo], ring_[lo + 1], ring_[hi]))
            soft.append(False)
    me_ = bpy.data.meshes.new(name)
    me_.from_pydata(vs, [], fs)
    me_.update()
    uvl = me_.uv_layers.new().data
    for poly in me_.polygons:
        for li in poly.loop_indices:
            uvl[li].uv = uvs[me_.loops[li].vertex_index]
    o = bpy.data.objects.new(name, me_)
    bpy.context.collection.objects.link(o)
    finish(o, name, MAT, smooth_shade=True)
    for poly, s in zip(me_.polygons, soft):
        poly.use_smooth = s
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    print("BIN_TRIS", name, sum(len(p.vertices) - 2 for p in me_.polygons))
    return o


rng_of = lambda k: np.random.default_rng(k)  # noqa: E731
parts = [
    piece("BinStick0", LEN, RAD, rng_of(100), NA=9, NL=4, bend=0.045, wob=0.05, ends=(0, 1), slant=(0.15, 0.5)),
    piece("BinStick1", LEN, RAD, rng_of(101), NA=10, NL=3, bend=0.02, wob=0.075, ends=(1, 0), slant=(0.1, 0.2), taper=0.1, flip=(True, False)),
    piece("BinStick2", LEN, RAD, rng_of(102), NA=9, NL=4, bend=0.03, wob=0.06, jag=0.006, ends=(2, 0), slant=(1.5, 0.3), flip=(False, True)),
    piece("BinStick3", LEN, RAD, rng_of(103), "half", NA=8, NL=4, bend=0.02, wob=0.04, jag=0.005, ends=(0, 2), slant=(0.2, 0.8), flip=(True, True)),
    piece("BinStick4", LEN, RAD, rng_of(104), "wedge", NA=7, NL=4, bend=0.025, wob=0.035, jag=0.006, ends=(1, 2), slant=(0.3, 0.9)),
    piece("BinStick5", LEN, RAD, rng_of(105), NA=9, NL=3, bend=0.015, wob=0.085, jag=0.014, ends=(2, 2), slant=(1.0, 1.9), taper=0.14, flip=(True, False)),
]
for k in range(6):
    rng = rng_of(200 + k)
    parts.append(piece(f"BinChunk{k}", float(rng.uniform(0.05, 0.1)), 0.024, rng, ("round", "wedge", "half")[k % 3], NA=(8, 6, 7)[k % 3], NL=2, bend=0.02, wob=0.09, jag=0.006, ends=(2, 2), slant=(0.5, 0.8)))

# (the ash a stick burns down to: grey clumps, granular, lumpy on top and flat underneath (they lie on the bed, none balanced on a point),
# a pale ash grey flecked with darker grains and a few white ones; their own material)
seed(78)
ash_c = mix((0.62, 0.6, 0.57), (0.48, 0.46, 0.44), fbm(N, 12, 12, 4))
ash_c = mix(ash_c, (0.25, 0.24, 0.23), (fbm(N, 80, 80, 2) > 0.66).astype(np.float32) * 0.7)
ash_c = mix(ash_c, (0.85, 0.84, 0.82), (fbm(N, 90, 90, 2) > 0.72).astype(np.float32) * 0.6)
ASH = pbr("BinAsh", (1, 1, 1), tex=image("binAsh", ash_c), rough=0.95)


def ash_clump(name, rng):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0)
    o = active()
    sx, sz = float(rng.uniform(0.8, 1.25)), float(rng.uniform(0.8, 1.25))
    ph = rng.uniform(0, 6.28, 3)
    for vt in o.data.vertices:
        p = vt.co
        a = math.atan2(p.y, p.x)
        bump = 1 + 0.18 * math.sin(3 * a + ph[0]) * math.cos(2 * p.z + ph[1]) + 0.1 * math.sin(7 * a + 5 * p.z + ph[2]) + float(rng.normal(0, 0.06))
        p.x *= sx * bump
        p.y *= sz * bump
        # (a low lump: flat underneath, domed and uneven on top)
        p.z = max(0.0, p.z) * 0.55 * bump
    o.scale = (0.02, 0.02, 0.02)
    apply_scale(o)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.object.mode_set(mode="OBJECT")
    # (its grain laid on from above, 8 cm to the picture, each clump its own part of it: wrapped round it as round a ball, it was drawn out into
    # rays toward the flat rim, straw more than ash (item 1835))
    uvl = (o.data.uv_layers.active or o.data.uv_layers.new()).data
    off = rng.uniform(0, 1, 2)
    for lp in o.data.loops:
        q = o.data.vertices[lp.vertex_index].co
        uvl[lp.index].uv = (q.x / 0.08 + off[0], q.y / 0.08 + off[1])
    # (its underside left out (item 25): the lower half pressed flat onto y = 0 faced down into the salt, a hair under it, never seen from
    # above and never casting (the bed only takes shadows): half the clump's faces, 80 to 40, the top as it was)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z <= 1e-6 for v in f.verts)], context="FACES")
    bm.to_mesh(o.data)
    bm.free()
    return finish(o, name, ASH, smooth_shade=False)


for k in range(6):
    parts.append(ash_clump(f"BinAsh{k}", np.random.default_rng(300 + k)))

root = bpy.data.objects.new("Binchotan", None)
bpy.context.collection.objects.link(root)
for k, o in enumerate(parts):
    o.parent = root
    # (laid out apart in the file, set back at the origin by the game)
    o.location = ((k % 6) * 0.1, (k // 6) * 0.4, 0) if not o.name.startswith("BinAsh") else ((k % 6) * 0.1, -0.4, 0)

os.makedirs(os.path.join(PROJECT, "public", "models"), exist_ok=True)
export_dish(root, parts + [root], os.path.join(PROJECT, "public", "models", "binchotan.glb"), os.path.join(PROJECT, "blender", "binchotan.blend"))
print("BINCHOTAN_DONE", len(parts))
