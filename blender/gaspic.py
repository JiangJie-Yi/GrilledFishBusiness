"""(items 1970, 1971) What the kitchen's gas things are painted with, made once for the soup pot's ring, the pan stove and the fryer: brushed stainless, cast iron,
brass, zinc, the ribbed hose, a burner ring's ports, black bakelite, and the flames. Each a painter for atlas_kit's Atlas (a square picture of `w`, sRGB)."""
import math

import numpy as np

from common import fbm, grid01, mix, smooth, vnoise


def p_iron(w, h):
    """cast iron: near black, the sand's grain in it, a little brown where it's been hot"""
    n = fbm(w, 40, 40, 3)
    col = np.array((0.2, 0.192, 0.186), np.float32)[None, None, :] * (0.78 + 0.44 * n)[..., None]
    col = mix(col, (0.27, 0.21, 0.17), smooth(0.55, 0.8, fbm(w, 4, 4, 3)) * 0.35)
    return mix(col, (0.36, 0.35, 0.34), smooth(0.86, 0.95, vnoise(w, 90, 90)) * 0.5)


def p_ring(w, h):
    """a burner ring round it (u) and over its section (v: its outside's foot, up over its top, down its inside): its ports a row of dark slots along its top's
    outer edge, the iron round them burnt grey"""
    u, v = grid01(w)
    col = p_iron(w, h)
    band = np.exp(-((v - 0.36) / 0.1) ** 2)
    col = mix(col, (0.43, 0.41, 0.39), band * 0.6)
    k = (u * 20) % 1.0
    slot = smooth(0.17, 0.11, np.abs(k - 0.5)) * smooth(0.075, 0.055, np.abs(v - 0.36))
    return mix(col, (0.03, 0.03, 0.035), slot)


def brushed(w, base=(0.74, 0.75, 0.765), lines=120, k=0.17, sheen=0.3):
    """brushed stainless, its hair along u; what it reflects drawn out into broad soft bands along the hair (`sheen`, how much darker between them): a flat sheet of
    it seen all one white otherwise, like enamel"""
    band = smooth(0.2, 0.8, fbm(w, 2, 6, 3))
    return np.array(base, np.float32)[None, None, :] * ((1 - k * 0.6 + k * fbm(w, 3, lines, 2)) * (1 - sheen * (1 - band)))[..., None]


def p_brass(w, h):
    u, v = grid01(w)
    # (light: the game lays the stainless' grey over the whole picture, kitchen/Stove.tsx's steelOf)
    col = np.array((0.95, 0.735, 0.36), np.float32)[None, None, :] * (0.88 + 0.18 * fbm(w, 4, 40, 3))[..., None]
    return mix(col, (0.62, 0.44, 0.19), smooth(0.6, 0.85, fbm(w, 6, 6, 3)) * 0.4)


def p_zinc(w, h):
    return np.array((0.8, 0.81, 0.825), np.float32)[None, None, :] * (0.9 + 0.16 * fbm(w, 30, 30, 3))[..., None]


def p_hose(w, h):
    """the ribbed hose along its length (v) and round it (u): its ribs lit on their crowns, dark between"""
    u, v = grid01(w)
    k = (v * 58) % 1.0
    rib = np.sin(k * math.pi)
    return mix((0.3, 0.31, 0.33), (0.9, 0.91, 0.93), smooth(0.15, 0.95, rib)) * (0.92 + 0.1 * np.cos(u * 2 * math.pi))[..., None]


def p_knob(w, h):
    """black bakelite, a white line down its middle"""
    u, v = grid01(w)
    col = np.ones((w, w, 3), np.float32) * np.array((0.1, 0.1, 0.105), np.float32)
    col = mix(col, (0.24, 0.24, 0.25), np.exp(-((v - 0.72) / 0.12) ** 2) * 0.5)
    return mix(col, (0.93, 0.92, 0.88), smooth(0.07, 0.05, np.abs(u - 0.5)))


def p_red(w, h):
    return np.ones((w, w, 3), np.float32) * np.array((0.78, 0.13, 0.09), np.float32) * (0.93 + 0.1 * fbm(w, 8, 8, 2))[..., None]


def flames(w=256, h=128, tongues=8, rng=1970):
    """the flames, `tongues` side by side: near white and pale blue where they leave the ring, clear blue over that, a dim violet to their tips, each its own height; clear
    between. Its colours and how much of it there is"""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = (xx + 0.5) / w * tongues, (yy + 0.5) / h
    i = np.floor(x).astype(int)
    f = (x - i) * 2 - 1
    rr = np.random.default_rng(rng)
    tall = (0.78 + 0.22 * rr.random(tongues))[i]
    lean = (rr.random(tongues) * 0.3 - 0.15)[i]
    t = y / tall
    f = f - lean * t * t
    half = 0.86 * np.sqrt(np.clip(1 - t, 0, 1)) * (0.72 + 0.28 * np.clip(t * 5, 0, 1))
    body = smooth(1.0, 0.45, np.abs(f) / np.maximum(half, 1e-3)) * (t < 1)
    core_h = np.clip(1 - t / 0.42, 0, 1)
    core = smooth(1.0, 0.3, np.abs(f) / np.maximum(0.5 * np.sqrt(core_h), 1e-3)) * (t < 0.42)
    rgb = mix((0.1, 0.32, 1.0), (0.34, 0.22, 0.95), smooth(0.45, 1.0, t))
    rgb = mix(rgb, (0.3, 0.62, 1.0), smooth(0.5, 0.0, t) * 0.7)
    rgb = mix(rgb, (0.8, 0.95, 1.0), core)
    a = np.clip(body * (0.82 - 0.4 * smooth(0.5, 1.0, t)) + core * 0.35, 0, 1)
    return rgb, a
