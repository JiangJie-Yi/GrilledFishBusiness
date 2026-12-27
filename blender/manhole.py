"""The cast iron lid in the lane before the shop (manhole.glb, node "Manhole"; item 2005, the owner's 「馬路人孔蓋，要細緻、真實一些」, his shot the one
before it by night in the rain: a flat disc of the road's own picture, a grey cut-out of a fish on it, 148 texels across). One of the picture lids
such lanes have: its iron frame set in the road, the slot round it, the lid: a rim, a band of treads two and two, the lane's name over (火鉢巷: what
its street lamp's plate says, guestbar/yardLamp) and 雨水 under, a pocket at either side to lift it by, and in its ring a sea bream leaping out of
the waves, the brazier's flames behind it. No town's mark on it.

It's cast from a height map made here (2048 across, brought down): every edge has its draft, the fish is round and scaled, its fins rayed, the rest
drawn in ridges. From that: its normals; how much sky each place sees (the hollows dark, dust lying in them); its iron, dull and brown in the hollows and
worn bright on what's stepped on; and what it gives back of the sky as it's wet (its third picture, its emission: the game lights it by how wet it
is). Three 512 pictures.
Its shape's real where it shows: the frame's bevel out of the road, the V of the slot, the lid's edge; 24 round, cut across in steps, no fan.

Run:
    blender -b --factory-startup --python blender/manhole.py -- <project path> [folder for looks]
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import export_dish, image, lang_word, smooth  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PROJECT = argv[0] if argv else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOOK = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

N, OUT = 2048, 512
EDGE = 1.03                       # (the picture's half width: its frame's outside is 1)
RADIUS = 0.158                    # (the frame's, in the game's units: guestbar/paving's ROAD_LID)
ax = (np.arange(N, dtype=np.float32) + 0.5) / N * 2 * EDGE - EDGE
X, Y = np.meshgrid(ax, -ax)       # (rows from the top; y up)
R, A = np.hypot(X, Y), np.arctan2(Y, X)
PX = 2 * EDGE / N
aa = lambda d: np.clip(0.5 - d / (2 * PX), 0, 1)      # (a signed distance as how much of a texel's in)
fx = np.fft.rfftfreq(N)[None, :]
fy = np.fft.fftfreq(N)[:, None]


def blur(m, s):
    """smoothed, `s` (in the picture's units) its spread"""
    k = np.exp(-2 * (math.pi * s / PX) ** 2 * (fx ** 2 + fy ** 2))
    return np.fft.irfft2(np.fft.rfft2(m) * k, s=m.shape).astype(np.float32)


def band(r0, r1, soft=0.006):
    """a ring from r0 to r1, its edges sloped"""
    return smooth(r0 - soft, r0 + soft, R) * (1 - smooth(r1 - soft, r1 + soft, R))


def poly(pts):
    """a shape inside `pts` (0 or 1 a texel)"""
    m = np.zeros((N, N), bool)
    pts = np.asarray(pts, np.float32)
    lo, hi = pts.min(0), pts.max(0)
    x0, x1 = (np.clip((np.array([lo[0], hi[0]]) + EDGE) / PX + (-1, 2), 0, N)).astype(int)
    y0, y1 = (np.clip((EDGE - np.array([hi[1], lo[1]])) / PX + (-1, 2), 0, N)).astype(int)
    x, y = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]
    s = np.zeros(x.shape, bool)
    for (ax_, ay), (bx, by) in zip(pts, np.roll(pts, -1, 0)):
        if ay == by:
            continue
        s ^= ((ay > y) != (by > y)) & (x < (bx - ax_) * (y - ay) / (by - ay) + ax_)
    m[y0:y1, x0:x1] = s
    return m


def ridge(pts, w, w1=None):
    """a rounded ridge along `pts`, `w` half its width (`w1` at its far end): 1 along its top"""
    out = np.zeros((N, N), np.float32)
    pts = np.asarray(pts, np.float32)
    n = len(pts) - 1
    for i in range(n):
        (ax_, ay), (bx, by) = pts[i], pts[i + 1]
        wi = w if w1 is None else w + (w1 - w) * (i + 0.5) / n
        x0, x1 = (np.clip((np.array([min(ax_, bx) - wi, max(ax_, bx) + wi]) + EDGE) / PX + (-1, 2), 0, N)).astype(int)
        y0, y1 = (np.clip((EDGE - np.array([max(ay, by) + wi, min(ay, by) - wi])) / PX + (-1, 2), 0, N)).astype(int)
        x, y = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]
        dx, dy = bx - ax_, by - ay
        t = np.clip(((x - ax_) * dx + (y - ay) * dy) / max(dx * dx + dy * dy, 1e-12), 0, 1)
        d = np.hypot(x - ax_ - t * dx, y - ay - t * dy) / wi
        out[y0:y1, x0:x1] = np.maximum(out[y0:y1, x0:x1], np.sqrt(np.clip(1 - d * d, 0, 1)))
    return out


def bez(*q, n=26):
    t = np.linspace(0, 1, n)[:, None]
    a, b, c, d = (np.array(p, np.float32) for p in q)
    return (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d


def words(text, lang, h, wide, x, y):
    """letters cast on it (their middle at x, y; `h` tall, no wider than `wide`)"""
    o = lang_word("w", text, lang, h, wide, "#000000", (0, 0, 0))
    me = o.data
    me.calc_loop_triangles()
    co = np.array([v.co[:2] for v in me.vertices], np.float32) + (x, y)
    m = np.zeros((N, N), bool)
    for t in me.loop_triangles:
        m |= poly(co[list(t.vertices)])
    bpy.data.objects.remove(o)
    return m


# =====================================================================
# The height map (the plate's own face 0; what's cast up on it, what's sunk)
# =====================================================================
RIM, TREAD, RING, PIC = (0.880, 0.920), (0.708, 0.880), (0.672, 0.700), 0.672
H = np.zeros((N, N), np.float32)
H += 3.0 * band(0.945, 1.2) - 7.0 * band(0.920, 0.945, 0.003) + 3.0 * band(*RIM, 0.004) + 2.6 * band(*RING, 0.005)

# ---- the treads: two rows of pads, each half a step on from the other; none where the names and the pockets are
NAME, POCKET = 0.56, 0.155        # (half how far round each goes, radians)
off = np.minimum(np.abs(np.angle(np.exp(1j * (A - math.pi / 2)))), np.abs(np.angle(np.exp(1j * (A + math.pi / 2)))) + 0.17)
side = np.minimum(np.abs(np.angle(np.exp(1j * A))), np.abs(np.angle(np.exp(1j * (A - math.pi)))))
clear = (off > NAME) & (side > POCKET)
COUNT = 60
for row, (r0, r1) in enumerate(((0.727, 0.785), (0.803, 0.861))):
    q = (A / (2 * math.pi) * COUNT + 0.5 * row) % 1
    mid = (np.floor(A / (2 * math.pi) * COUNT + 0.5 * row) + 0.5 - 0.5 * row) / COUNT * 2 * math.pi
    r = (r0 + r1) / 2
    du, dv = np.abs(q - 0.5) * 2 * math.pi / COUNT * r, np.abs(R - r)
    hu, hv, c = 0.0245, (r1 - r0) / 2, 0.009
    d = np.hypot(np.maximum(du - hu + c, 0), np.maximum(dv - hv + c, 0)) - c
    pad = 1 - smooth(-0.007, 0.004, d)
    m_off = np.minimum(np.abs(np.angle(np.exp(1j * (mid - math.pi / 2)))), np.abs(np.angle(np.exp(1j * (mid + math.pi / 2)))) + 0.17)
    m_side = np.minimum(np.abs(np.angle(np.exp(1j * mid))), np.abs(np.angle(np.exp(1j * (mid - math.pi)))))
    H += 2.7 * pad * ((m_off > NAME + 0.03) & (m_side > POCKET + 0.02))
# (the names: a panel in the band each, a bead round it, its letters up on it)
mid = (TREAD[0] + TREAD[1]) / 2
for a0, half, text, lang in ((math.pi / 2, NAME - 0.02, "火鉢巷", "zh"), (-math.pi / 2, NAME - 0.19, "雨水", "zh")):
    t = np.angle(np.exp(1j * (A - a0)))
    d = np.maximum(np.abs(t) * mid - half * mid, np.abs(R - mid) - 0.070)
    H += 1.7 * (smooth(-0.017, -0.012, d) * (1 - smooth(-0.004, 0.001, d)))
    n = len(text)
    m = np.zeros((N, N), bool)
    for i, ch in enumerate(text):
        g = a0 - (i - (n - 1) / 2) * 0.30 * (1 if a0 > 0 else -1)
        w = words(ch, lang, 0.112, 0.125, 0, 0)
        # (each letter stood on its place round the band, upright to the reader at the lid's foot)
        turn = (g - math.pi / 2) if a0 > 0 else (g + math.pi / 2)
        px, py = mid * math.cos(g), mid * math.sin(g)
        c, s = math.cos(-turn), math.sin(-turn)
        x, y = X - px, Y - py
        u, v = x * c - y * s, x * s + y * c
        iu, iv = np.clip(((u + EDGE) / PX).astype(int), 0, N - 1), np.clip(((EDGE - v) / PX).astype(int), 0, N - 1)
        near = (np.abs(u) < 0.1) & (np.abs(v) < 0.1)
        m |= w[iv, iu] & near
    H += 2.6 * smooth(0.1, 0.9, blur(m.astype(np.float32), 0.0022))
# (the pockets: a hollow to put the bar in, the lug across it it's lifted by)
for s in (-1, 1):
    x, y = X * s - mid, Y
    d = np.hypot(np.maximum(np.abs(x) - 0.026, 0), np.maximum(np.abs(y) - 0.052, 0)) - 0.034
    H += 2.3 * (smooth(-0.004, 0.0, d) * (1 - smooth(0.012, 0.017, d)))
    H -= 6.5 * (1 - smooth(-0.012, 0.0, d))
    H += 6.0 * (1 - smooth(0.012, 0.020, np.abs(y))) * (1 - smooth(-0.004, 0.002, d))

# ---- the picture, in its ring
px, py = X / PIC, Y / PIC
inside = 1 - smooth(PIC - 0.012, PIC - 0.004, R)
S = lambda pts: np.asarray(pts) * PIC
low = np.zeros((N, N), np.float32)
# (the flames: tongues up from the waves, the middle ones tallest, each its edge a ridge and a smaller tongue within)
def tongue(cx, foot, top, w, sway, lean):
    """a flame's outline: a wide belly low in it, drawn out to a tip that curls over (`sway` how far it swings on its way up, `lean` to which side)"""
    t = np.linspace(0, 1, 34)
    x = cx + lean * sway * (0.62 * np.sin(t * 5.0 - 0.7) * t ** 0.6 + 0.95 * t ** 3.2)
    y = foot + (top - foot) * t
    half = 1.22 * w * np.sin(math.pi * np.clip(0.22 + 0.78 * t, 0, 1)) ** 1.5 * (1 - 0.2 * t)
    nxt = np.gradient(np.stack([x, y], 1), axis=0)
    nor = np.stack([-nxt[:, 1], nxt[:, 0]], 1) / np.linalg.norm(nxt, axis=1, keepdims=True)
    mid = np.stack([x, y], 1)
    return np.vstack([mid + nor * half[:, None], (mid - nor * half[:, None])[::-1][1:]])


# (cx, top, how wide, its lean; those behind first)
for cx, top, w, lean in ((-0.50, 0.64, 0.150, -1), (0.62, 0.52, 0.150, 1), (0.06, 0.97, 0.185, 1), (-0.80, 0.26, 0.120, -1), (0.84, 0.10, 0.105, 1), (-0.23, 0.80, 0.150, -1), (0.38, 0.84, 0.150, 1)):
    foot = -0.55
    out = tongue(cx, foot, top, w, 0.24, lean)
    m = blur(poly(S(out)).astype(np.float32), 0.004)
    low = low * (1 - m) + 0.55 * m
    low = np.maximum(low, 1.8 * ridge(S(out), 0.0115))
    low = np.maximum(low, 1.3 * ridge(S(tongue(cx, foot, foot + (top - foot) * 0.70, w * 0.48, 0.17, lean)), 0.0085))
# (the waves: rounds laid one row over the next, three ridges to each, up to a swelling line)
r, dy = 0.215, 0.108
sea = np.zeros((N, N), np.float32)
done = np.zeros((N, N), bool)
for row in range(9, -1, -1):
    cy = -0.42 - row * dy
    for i in range(-6, 7):
        cx = (i + 0.5 * (row % 2)) * 2 * r * 0.93
        if math.hypot(cx, cy) > 1.35:
            continue
        lift = 0.05 * math.cos(cx * 3.0) if row == 0 else 0.0
        d = np.hypot(px - cx, py - cy - lift)
        m = (d < r) & ~done
        v = np.zeros((N, N), np.float32)
        for k, w in ((0.93, 0.055), (0.66, 0.05), (0.39, 0.05)):
            v = np.maximum(v, np.sqrt(np.clip(1 - ((d / r - k) / w) ** 2 / 2.2, 0, 1)) * (2.1 if k > 0.9 else 1.6))
        v = np.maximum(v, 1.5 * np.clip(1 - (d / r / 0.17) ** 2, 0, 1) ** 0.5)
        sea[m] = np.maximum(v[m], 0.25)
        done |= d < r
low = np.where(done, sea, low)
# (the sea bream: laid along a round, so it's bent as it leaps: `s` along it, its nose at 0.56, its tail's root at -0.46; `t` out over its back)
C, RAD, MID = (0.47, -0.56), 0.80, math.radians(127)
GROW = 1.22                      # (it, larger than it's laid out here; the drops too)
dx, dyy = (px - 0.015) / GROW - C[0], (py + 0.02) / GROW - C[1]
s = RAD * np.angle(np.exp(1j * (MID - np.arctan2(dyy, dx))))
t = np.hypot(dx, dyy) - RAD


def along(xs, ys):
    g = np.linspace(-0.8, 0.8, 801)
    v = np.interp(g, xs, ys)
    k = np.exp(-(np.linspace(-1, 1, 41) / 0.45) ** 2)
    v = np.convolve(np.pad(v, 20, mode="edge"), k / k.sum(), mode="valid")
    return np.interp(s, g, v)


up = along([-0.47, -0.40, -0.25, -0.05, 0.14, 0.30, 0.42, 0.50, 0.555, 0.575], [0.050, 0.058, 0.120, 0.205, 0.240, 0.222, 0.172, 0.110, 0.045, -0.02])
dn = along([-0.47, -0.40, -0.25, -0.05, 0.14, 0.30, 0.42, 0.50, 0.555, 0.575], [0.050, 0.055, 0.100, 0.150, 0.168, 0.158, 0.128, 0.088, 0.045, -0.02])
trunk = np.minimum(np.minimum(up - t, dn + t), np.minimum(s + 0.47, 0.60 - s))
trunk_m = smooth(-0.004, 0.004, trunk)
ray = lambda q, k: 0.5 + 0.5 * np.cos(2 * math.pi * q * k)
fins = np.zeros((N, N), np.float32)
# (its tail, forked; the spines along its back; under it, its hind fin and its fore one)
q = np.abs(t) / 0.27
tail = (s < -0.42) & (np.abs(t) < 0.040 + (-0.42 - s) * 1.02) & (s > -0.545 - 0.185 * q ** 0.9) & (q < 1)
fins = np.where(tail, 1.35 + 0.75 * ray(np.arctan2(t, -(s + 0.30)), 6.4), fins)
spine_at = (s - 0.42 * t + 0.29) / 0.045
f = np.clip((s + 0.30) / 0.10, 0, 1) * np.clip((0.33 - s) / 0.09, 0, 1)
back = (t > up - 0.02) & (t < up + 0.125 * f ** 0.6 * (1 - 0.34 * ((spine_at % 1)))) & (s > -0.30) & (s < 0.33)
fins = np.where(back, 1.25 + 0.85 * ray(spine_at, 1.0), fins)
g = np.clip((s + 0.31) / 0.05, 0, 1) * np.clip((-0.07 - s) / 0.14, 0, 1)
hind = (t < -dn + 0.02) & (t > -dn - 0.12 * g ** 0.7) & (s > -0.31) & (s < -0.07)
fins = np.where(hind, 1.25 + 0.8 * ray(s + 0.5 * t, 26), fins)
u2 = (s - 0.17) + 0.85 * (t + 0.15)
fore = (t < -dn + 0.03) & (t > -dn - 0.145) & (np.abs(u2 - 0.02) < 0.055 * np.clip((t + dn + 0.15) / 0.10, 0, 1) ** 0.7 + 0.004)
fins = np.where(fore, 1.25 + 0.8 * ray(u2, 34), fins)
fins = blur(fins.astype(np.float32), 0.0016)
# (its body, round, its scales row on row; its gill, its eye, its mouth, the fin at its side)
round_ = np.sqrt(np.clip(1 - (1 - np.clip(trunk / np.maximum(np.where(t > 0, up, dn), 0.03), 0, 1)) ** 2, 0, 1))
fish = 1.6 + 1.9 * round_
sr = 0.052
best = np.zeros((N, N), np.float32)
for k in (0, 1):
    a = s / sr + 0.0
    col = np.floor(a - k * 0.0)
    for back_ in (0, 1, 2):
        c0 = col + back_
        b = (t / (sr * 1.08) + 0.5 * (c0 % 2))
        fr = b - np.floor(b) - 0.5
        d = np.hypot((s - c0 * sr) / sr / 1.30, fr * 1.55)
        edge = np.exp(-((d - 0.86) / 0.10) ** 2) * (s < c0 * sr + 0.02)
        best = np.maximum(best, edge * (d < 1.0))
scaled = smooth(-0.42, -0.36, s) * (1 - smooth(0.235, 0.265, s + 0.55 * np.abs(t + 0.02) ** 1.2)) * smooth(0.010, 0.030, trunk)
fish -= 0.85 * best * scaled
gill = s - (0.292 - 0.95 * (t + 0.01) ** 2 / 0.20)
fish += 0.55 * smooth(-0.004, 0.006, gill) - 1.0 * np.exp(-(gill / 0.009) ** 2) * (np.abs(t + 0.01) < 0.150)
e = np.hypot(s - 0.405, (t - 0.066))
fish += 0.7 * np.exp(-((e - 0.040) / 0.009) ** 2) + 0.9 * (1 - smooth(0.018, 0.026, e)) - 0.9 * np.exp(-((e - 0.029) / 0.006) ** 2)
mouth = np.abs(t + 0.030 - 0.25 * (s - 0.53)) / 0.007
fish -= 1.3 * np.exp(-mouth ** 2) * smooth(0.462, 0.476, s)
a2, b2 = (s - 0.20), (t + 0.045 + 0.35 * (s - 0.20))
pect = (a2 < 0.02) & (a2 > -0.200) & (np.abs(b2) < 0.055 * np.sin(np.clip((0.02 - a2) / 0.22, 0, 1) * math.pi) ** 0.55 * (0.55 + 0.45 * np.clip(-a2 / 0.15, 0, 1)))
pect_s = blur(pect.astype(np.float32), 0.0016)
fish = fish * (1 - pect_s) + pect_s * (3.9 + 0.5 * ray(np.arctan2(b2, 0.09 - a2), 10))
whole = np.maximum(trunk_m, (fins > 0.4).astype(np.float32))
moat = smooth(0.08, 0.45, blur(whole, 0.0085))
low = low * (1 - moat) - 0.35 * moat
low = np.where(fins > 0.4, fins, low)
low = low * (1 - trunk_m) + fish * trunk_m
# (drops thrown up about it)
for cx, cy, rr in ((-0.47, 0.02, 0.040), (-0.63, -0.10, 0.028), (-0.36, 0.17, 0.026), (0.10, -0.33, 0.034), (0.27, -0.30, 0.024), (0.72, 0.42, 0.030), (0.80, 0.22, 0.022)):
    d = np.hypot(px - cx * 1.12, py - cy * 1.12)
    low = np.where(d < rr * 1.5, 0.1 + 2.2 * np.sqrt(np.clip(1 - (d / rr) ** 2, 0, 1)), low)
H += low * inside
# (sand cast: its skin's fine grain, a little coarser in the hollows; the edges softened by the feet and the tyres over it)
H = blur(H, 0.0016)
rnd = np.random.default_rng(2005)
white = rnd.normal(0, 1, (N, N)).astype(np.float32)
grain = blur(white, 0.0030)
grain /= grain.std()
wide = blur(white, 0.05)
wide /= wide.std()
H += 0.026 * grain               # (no more of it than this: a rougher one glittered in the rain, each grain a spark)

# =====================================================================
# What it looks like
# =====================================================================
UNIT = 0.0043                    # (a unit of the map, in the picture's units: 3 of them two millimetres on the lid)
gy, gx = np.gradient(H * UNIT, PX)
gx, gy = gx, -gy
nz = 1 / np.sqrt(1 + (gx * 1.6) ** 2 + (gy * 1.6) ** 2)
nx, ny = -gx * 1.6 * nz, -gy * 1.6 * nz
near, far = blur(H, 0.010), blur(H, 0.035)
sky = np.clip(1 + 0.24 * np.minimum(H - near, 0) + 0.15 * np.minimum(H - far, 0), 0.22, 1)       # (how much of the sky it sees)
top = smooth(1.2, 2.9, H + 0.25 * wide)                                                                # (what's stepped on)
crest = np.clip((H - near) * 0.55, 0, 1) * smooth(0.8, 2.2, H)                                       # (its edges, worn brightest)
hexc = lambda q: np.array([int(q[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
mix = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]
c = np.broadcast_to(hexc("#4e4944"), (N, N, 3)).astype(np.float32)
c = mix(c, hexc("#51463b"), np.clip(0.30 + 0.22 * wide, 0, 0.6) * (1 - top))                            # (the brown an iron lid has in its hollows)
dust = smooth(0.25, 1.1, near - H + 0.10 * wide) * (1 - top)
c = mix(c, hexc("#6f675b"), 0.50 * dust * (H > -3))
c = mix(c, hexc("#7f7b74"), 0.86 * top)
c = mix(c, hexc("#a8a399"), 0.55 * crest)
c = mix(c, hexc("#a19c92"), 0.42 * trunk_m * inside)                                                     # (the fish, highest of it all, worn the most)
c = mix(c, hexc("#1b1815"), smooth(-2.0, -4.5, H))
c = c * (1 + 0.035 * grain + 0.030 * wide * top)[..., None]
c = c * (0.36 + 0.64 * sky)[..., None]
c = c * np.clip(1 + 0.30 * (-0.45 * nx + 0.65 * ny), 0.72, 1.3)[..., None]                               # (a little of the light from over the shop)
# (how much of the sky it gives back wet, as light: a film all over it, more where the water lies in its hollows, deeper here and shallower there
# with no edge to it; its worn faces a little, their edges most; more toward the light)
pool = 0.10 + 0.17 * smooth(-2.0, 2.0, wide + 0.6 * blur(white, 0.12) / blur(white, 0.12).std())
wetness = (pool * (1 - top) * sky + 0.15 * top + 0.34 * crest) * smooth(-4.0, -1.0, H)
wetness = np.clip(wetness * np.clip(1 + 1.1 * (-0.45 * nx + 0.65 * ny), 0.25, 2.2), 0, 1)


def shrink(a):
    k = N // OUT
    return a.reshape(OUT, k, OUT, k, -1).mean((1, 3))


C3 = np.clip(shrink(np.clip(c, 0, 1) ** 2.2) ** (1 / 2.2), 0, 1)
nn = shrink(np.dstack([nx, ny, nz]))
nn /= np.linalg.norm(nn, axis=2, keepdims=True)
WET = np.repeat(shrink(wetness), 3, axis=2) ** (1 / 2.2)     # (written as a colour is: read back as light)
mat = bpy.data.materials.new("Manhole")
mat.use_nodes = True
nt, bsdf = mat.node_tree, mat.node_tree.nodes["Principled BSDF"]
flip = lambda a: a[::-1].copy()


def node(img):
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = img
    return n


nt.links.new(node(image("manhole", flip(C3))).outputs["Color"], bsdf.inputs["Base Color"])
nm = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(node(image("manhole-n", flip(nn * 0.5 + 0.5), data=True)).outputs["Color"], nm.inputs["Color"])
nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
nt.links.new(node(image("manhole-wet", flip(WET))).outputs["Color"], bsdf.inputs["Emission Color"])
bsdf.inputs["Emission Strength"].default_value = 1.0
bsdf.inputs["Roughness"].default_value = 0.8

# =====================================================================
# Its shape: the frame out of the road, the slot, the lid
# =====================================================================
SEG = 24
PROFILE = [(1.0, 0.0002), (0.984, 0.0028), (0.946, 0.0028), (0.9325, 0.0005), (0.919, 0.0025)]     # (how far out, how high over the road)
me = bpy.data.meshes.new("Manhole")
bm = bmesh.new()
lay = bm.loops.layers.uv.new("UVMap")
rings = [[bm.verts.new((RADIUS * r * math.cos(k / SEG * 2 * math.pi), RADIUS * r * math.sin(k / SEG * 2 * math.pi), z)) for k in range(SEG)] for r, z in PROFILE]
faces = []
for a, b in zip(rings, rings[1:]):
    for k in range(SEG):
        faces.append((a[k], a[(k + 1) % SEG], b[(k + 1) % SEG], b[k]))
lid = rings[-1]
faces.append((lid[0], lid[1], lid[-1]))
for k in range(1, SEG // 2 - 1):
    faces.append((lid[k], lid[k + 1], lid[SEG - k - 1], lid[SEG - k]))
faces.append((lid[SEG // 2 - 1], lid[SEG // 2], lid[SEG // 2 + 1]))
tris = 0
for f in faces:
    bf = bm.faces.new(f)
    bf.normal_update()
    if bf.normal.z < 0:
        bf.normal_flip()
    tris += len(f) - 2
    for lp in bf.loops:
        x, y = lp.vert.co.x / RADIUS, lp.vert.co.y / RADIUS
        lp[lay].uv = ((x + EDGE) / (2 * EDGE), (y + EDGE) / (2 * EDGE))
bm.to_mesh(me)
bm.free()
me.materials.append(mat)
o = bpy.data.objects.new("Manhole", me)
sc.collection.objects.link(o)
print("MANHOLE_TRIS", tris)
if LOOK:
    os.makedirs(LOOK, exist_ok=True)
    # (as it is dry, in the rain at dusk, in the rain by night, as the game puts them together; its relief)
    wet = lambda day, glint: np.clip(C3 ** 2.2 * 0.41 * day + WET ** 2.2 * np.array(glint) * 0.42, 0, 1) ** (1 / 2.2)
    pics = np.hstack([C3, wet(0.22, (0.35, 0.46, 0.60)), wet(0.04, (0.07, 0.10, 0.16)), nn * 0.5 + 0.5])
    im = bpy.data.images.new("look", pics.shape[1], pics.shape[0])
    im.pixels.foreach_set(np.dstack([pics, np.ones(pics.shape[:2], np.float32)])[::-1].astype(np.float32).ravel())
    im.filepath_raw = os.path.join(LOOK, "manhole.png")
    im.file_format = "PNG"
    im.save()
export_dish(o, [o], os.path.join(PROJECT, "public", "models", "manhole.glb"), os.path.join(PROJECT, "blender", "manhole.blend"), None, ladder=False)
print("MANHOLE_DONE")
