"""How the bins at the shop's back door are worn (item 1863, the owner's, 2026-12-24: 「廚餘桶造型得加強，以及垃圾桶的材質感、舊化感得出來，輪子得黑色，
整體須符合實際。」): painted over their flat colours, shared by wheeliebin.py, dumpster.py and fooddrum.py, each with its own numbers so no two are
worn alike. Every coat is a mask 0..1 worked out from where each texel is on the thing in metres (`X` across, `Y` up from the ground), its
edges firm (the shop's pictures are flat tones, not airbrushed), and only where that wear comes from: mud from the ground up, rain down from the
rim, bare white where hands, lids and the truck's comb rub, a shadow in the corners. No normal maps: the room's toon light shows none of it.
Item 1892 (the owner's, the same day: 「他的舊化感太強了，看起來就像廢墟那種感覺……就是以一般正常使用的程度就好」): bins in daily use, hosed down when the
shop shuts: their colour whole and a shade paler high up, a little dust at the foot, a few fine scores, pale only where they're taken hold of.
No rust runs, no dried spills, nothing torn: each coat thin enough that the colour under it's never lost.
"""
import numpy as np


def srgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


def ease(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def _hash(ix, iy, k):
    h = (ix.astype(np.int64) * 73856093) ^ (iy.astype(np.int64) * 19349663) ^ np.int64((int(k) * 83492791) & 0x7FFFFFFF)
    h = (h ^ (h >> 13)) * 1274126177
    h = h ^ (h >> 16)
    return (h & 0xFFFFFF).astype(np.float32) / float(0x1000000)


def _value(x, y, k):
    ix, iy = np.floor(x), np.floor(y)
    fx, fy = x - ix, y - iy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = _hash(ix, iy, k), _hash(ix + 1, iy, k)
    c, d = _hash(ix, iy + 1, k), _hash(ix + 1, iy + 1, k)
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def noise(X, Y, size, k, octaves=4):
    """0..1, its largest blotches `size` metres across"""
    out, amp, tot = 0.0, 1.0, 0.0
    for o in range(octaves):
        out = out + amp * _value(X / size * 2 ** o + 31.7 * o, Y / size * 2 ** o + 17.3 * o, k + o * 101)
        tot += amp
        amp *= 0.55
    return out / tot


def over(pic, c, m):
    """a coat of colour `c` over the picture as much as `m`"""
    return pic * (1 - np.clip(m, 0, 1)[..., None]) + np.asarray(c, np.float32) * np.clip(m, 0, 1)[..., None]


def faded(pic, X, Y, k, top=1.0, much=0.16):
    """the sun's bleach: lighter and greyer toward the top, in soft blotches"""
    m = much * ease(top * 0.25, top, Y) * (0.5 + noise(X, Y, 0.25, k, 3))
    grey = pic.mean(-1, keepdims=True)
    return over(pic * (1 - 0.35 * m[..., None]) + grey * 0.35 * m[..., None], srgb("#f1efe8"), m * 0.55)


def rain(X, Y, top, k, length=0.35, width=0.012, many=0.5, thin=1.0):
    """runs of dirty water from the line `top` down: which columns have one, how far each goes and how wide, by a noise along the line"""
    wob = 0.004 * np.sin(Y * 30 + 5 * _value(X / 0.05, X * 0, k + 9))
    a = noise(X + wob, X * 0 + 3.1, width, k, 2)
    far = length * (0.25 + 1.1 * _value(X / (width * 1.6), X * 0 + 7.7, k + 3))
    d = top - Y
    return ease(1 - many * 0.62, 1 - many * 0.62 + 0.10, a) * (d > 0) * (1 - ease(0.45, 1.0, d / far)) * ease(0, 0.012, d) * thin


def mud(X, Y, k, high=0.35, strong=1.0):
    """splashed from the ground: a ragged tide at the foot, over it drops thrown up, fewer and smaller the higher"""
    tide = ease(-0.008, 0.010, high * (0.02 + 0.52 * noise(X, X * 0 + 1.7, 0.16, k, 5)) - Y + 0.05 * (noise(X, Y, 0.03, k + 1, 3) - 0.5))
    tide = tide * (0.45 + 0.55 * ease(0.35, 0.6, noise(X, Y, 0.06, k + 2, 4)))
    drops = np.zeros_like(X)
    rng = np.random.default_rng(k + 77)
    x0, x1 = float(X.min()), float(X.max())
    for _ in range(int(230 * (x1 - x0) * high / 0.35)):
        cy = high * rng.random() ** 1.9
        cx = rng.uniform(x0, x1)
        r = rng.uniform(0.0022, 0.0075) * (1.15 - 0.6 * cy / high)
        tall = rng.uniform(1.0, 2.1)
        dx, dy = X - cx, (Y - cy) / tall
        drops = np.maximum(drops, np.clip((r - np.hypot(dx, dy)) / 0.0018 + 0.5, 0, 1) * rng.uniform(0.55, 1.0))
    return np.clip(np.maximum(tide, drops * 0.9), 0, 1) * strong


def scratches(X, Y, k, n, box, long=(0.02, 0.09), wide=0.0011, lean=0.5):
    """thin bright scores in the box (x0, x1, y0, y1), most of them near level or near upright"""
    rng = np.random.default_rng(k)
    m = np.zeros_like(X)
    x0, x1, y0, y1 = box
    for _ in range(n):
        cx, cy = rng.uniform(x0, x1), rng.uniform(y0, y1)
        a = (np.pi / 2 if rng.random() < 0.45 else 0.0) + rng.normal(0, lean)
        L = rng.uniform(*long) / 2
        u = (X - cx) * np.cos(a) + (Y - cy) * np.sin(a)
        v = -(X - cx) * np.sin(a) + (Y - cy) * np.cos(a) + 4.0 * u * u * rng.uniform(-0.6, 0.6)
        w = wide * rng.uniform(0.6, 1.5) * np.sqrt(np.clip(1 - (u / L) ** 2, 0, 1))
        m = np.maximum(m, np.clip((w - np.abs(v)) / 0.0012 + 0.45, 0, 1) * (np.abs(u) < L) * rng.uniform(0.45, 1.0))
    return m


def rubbed(d, X, Y, k, wide=0.006, much=0.6):
    """worn pale along an edge: `d` how far each place is from it (m), broken up along it (`much` 0 next to none of its length, 1 most of it)"""
    n = noise(X, Y, 0.045, k, 4)
    a = np.clip((n - 0.72 + 0.30 * much) / 0.16, 0, 1)          # (here and there along it: nothing between, widest where it's worst)
    return np.clip((wide * 1.5 * a - np.abs(d)) / 0.0018 + 0.3, 0, 1) * (a > 0)


def shade(d, wide):
    """the shut-in dark beside a corner or under a lip: `d` m from it"""
    return np.exp(-np.clip(d, 0, None) / wide) * (d >= 0)


def stain(X, Y, cx, cy, rx, ry, k):
    """a dried spill: a ragged blot, its rim darker than its middle"""
    q = np.hypot((X - cx) / rx, (Y - cy) / ry) + 0.7 * (noise(X, Y, 0.05, k, 4) - 0.5)
    return (1 - ease(0.92, 1.0, q)) * (0.5 + 0.5 * ease(0.62, 0.97, q))


def drip(X, Y, cx, top, length, wide, k):
    """one thick run down from (cx, top), a bead at its foot"""
    x = X - cx - 0.0025 * np.sin(Y * 42 + k)
    d = top - Y
    w = wide * (0.75 + 0.35 * np.clip(d / length, 0, 1) + 0.9 * np.exp(-((d - length * 0.95) / (wide * 1.6)) ** 2))
    return np.clip((w - np.abs(x)) / 0.0016 + 0.5, 0, 1) * (d > -0.002) * (d < length + wide)


def grid(x0, x1, y0, y1, h, w):
    """where each texel of an h x w place is: X across, Y up (row 0 its foot)"""
    X = ((np.arange(w, dtype=np.float32) + 0.5) / w * (x1 - x0) + x0)[None, :].repeat(h, 0)
    Y = ((np.arange(h, dtype=np.float32) + 0.5) / h * (y1 - y0) + y0)[:, None].repeat(w, 1)
    return X, Y


def rubber(h, w, k, blocks=26):
    """a tyre's tread: near black, its blocks a shade lighter, mud in the grooves (along u round it, v across it)"""
    X, Y = grid(0, blocks, 0, 1, h, w)
    pic = np.zeros((h, w, 3), np.float32) + srgb("#1b1b1d")
    side = np.where(Y > 0.5, X + 0.5, X) % 1.0
    block = (np.abs(side - 0.5) < 0.36) & (np.abs(Y - 0.5) > 0.05)
    pic = over(pic, srgb("#2a2a2d"), block.astype(np.float32))
    return over(pic, srgb("#6d5c46"), (~block) * ease(0.45, 0.6, noise(X, Y, 1.5, k, 3)) * 0.3)


def tyre_side(X, Y, r0, r1, k):
    """a wheel's face, its middle at 0,0: the tyre (r0 .. r1) black with a moulded ring, dust in it; the rim inside it the caller's"""
    r = np.hypot(X, Y)
    pic = np.zeros(X.shape + (3,), np.float32) + srgb("#1e1e20")
    pic = over(pic, srgb("#303033"), ((np.abs(r - (r0 + 0.62 * (r1 - r0))) < 0.0022)).astype(np.float32))
    return over(pic, srgb("#75654e"), ease(0.5, 0.72, noise(X, Y, 0.03, k, 3)) * 0.16)
