"""The robata's own dishes (item 2024, the owner's 「這邊的品項加入一下，價格也參考下」 over a robata's list; food.py's list, foodkit.py's surfaces): a spiny lobster
split down its middle, a whole kinki, two ayu run on their sticks as they swim, two fat sardines opened flat, and prawns rolled in shiso and pork belly."""
import math

import numpy as np

from foodkit import (F32, TAU, Food, Lathe, Part, across, askew, cells, crc, curve, cushion, fbm, finish, lens, loft, mix, noise, ramp, round_rod, smooth, squircle, tube, turned,
                     unit, xyz)
from foodfish import AYU, Fish, ayu_skin, fin


# =====================================================================
# Spiny lobster (伊勢海老), split down its middle: two halves on their shells, cut sides up, their backs together, legs and feelers out
# =====================================================================

def _own(s):
    """a half's own points off the food's and back: its back at 0 across, its legs' side out (+Z), whichever half it is"""
    return np.asarray((1, 1, s), F32)


class LobsterHalf:
    """one half of it: `s` which (1: the customer's far side), its own numbers off it. In its own frame it lies on its shell, its cut face up at 0 (+Y), its head
    to -X, its back along z 0 and its belly, its legs with it, out at +z"""
    X0, X1, X2 = -0.292, 0.0, 0.262             # its nose, where its tail's let into its head's shell, its tail's fan's root
    BACK = staticmethod(curve((0, 0.036), (0.1, 0.017), (0.3, 0.005), (1, 0.004)))
    FRONT = staticmethod(curve((0, 0.062), (0.1, 0.094), (0.3, 0.133), (0.6, 0.152), (0.86, 0.147), (1, 0.13)))
    DEEP = staticmethod(curve((0, 0.4), (0.2, 0.78), (0.6, 1.0), (1, 0.94)))
    HEAD_DEEP, TAIL_DEEP = 0.078, 0.068
    BANDS, LET = 6, 0.03                        # (its tail's bands of shell, and how far its tail goes in under its head's)
    LONG, MEAT = 0.31, -0.055                   # (its meat's length, and where it starts: well in under its head's edge)

    def __init__(self, s):
        self.s, self.seed = s, crc("IseEbi") + (0 if s > 0 else 977)
        self.m = _own(s)

    # --- its two shells
    def head(self, c):
        q = squircle(c, 5.0)
        x, y, z = q[..., 0], q[..., 1], q[..., 2]
        t = (x + 1) / 2
        a, b = self.BACK(t), self.FRONT(t)
        low = -self.HEAD_DEEP * self.DEEP(t) * (0.26 + 0.74 * np.sqrt(np.clip(1 - z * z, 0, 1)))
        top = 0.009 * (1 - z * z) * np.clip(4 * t * (1 - t), 0, 1) ** 0.5
        return xyz(self.X0 + (self.X1 - self.X0) * t, low + (top - low) * (y + 1) / 2, (a + b) / 2 + z * (b - a) / 2)

    def head_at(self, p):
        t = np.clip((p[..., 0] - self.X0) / (self.X1 - self.X0), 0, 1)
        a, b = self.BACK(t), self.FRONT(t)
        return t, np.clip((p[..., 2] - (a + b) / 2) / ((b - a) / 2), -1.05, 1.05)

    def edge(self, t):
        """how far out its tail's belly edge is: a point on each of its bands"""
        f = np.clip(t, 0, 1) * self.BANDS
        f = f - np.floor(np.minimum(f, self.BANDS - 1e-3))
        return 0.128 - 0.04 * t ** 1.3 + 0.017 * np.where(f < 0.62, f / 0.62, (1 - f) / 0.38) * (1 - 0.35 * t)

    def tail(self, c):
        q = squircle(c, 9.0)
        x, y, z = q[..., 0], q[..., 1], q[..., 2]
        # (a line of its grid on each band's start and on its point)
        g = (x + 1) / 2 * 2 * self.BANDS
        k = np.clip(np.floor(g / 2), 0, self.BANDS - 1)
        r = g - 2 * k
        t = (k + np.where(r < 1, r * 0.62, 0.62 + (r - 1) * 0.38)) / self.BANDS
        a, b = 0.004 + 0.004 * t, self.edge(t)
        low = -self.TAIL_DEEP * (1 - 0.3 * t ** 1.5) * (0.27 + 0.73 * np.sqrt(np.clip(1 - z * z, 0, 1)))
        top = -0.034 * (1 - np.abs(z) ** 3.0) * (1 - 0.35 * t)
        return xyz(self.X1 - self.LET + (self.X2 - self.X1 + self.LET) * t, low + (top - low) * (y + 1) / 2 - 0.004 * (t < 0.02), (a + b) / 2 + z * (b - a) / 2)

    def tail_at(self, p):
        t = np.clip((p[..., 0] - self.X1 + self.LET) / (self.X2 - self.X1 + self.LET), 0, 1)
        a, b = 0.004 + 0.004 * t, self.edge(t)
        return t, np.clip((p[..., 2] - (a + b) / 2) / ((b - a) / 2), -1.05, 1.05)

    # --- its meat: one great length of it lying in its tail
    def lump(self, c, high):
        q = squircle(c, 2.9)
        x, y, z = q[..., 0], q[..., 1], q[..., 2]
        t = (x + 1) / 2
        # (each band's muscle a swell of its own)
        swell = self.swell(t, z)
        b = 0.122 - 0.047 * t ** 1.4 + 0.004 * swell
        Z = 0.0075 + (b - 0.0075) * (z + 1) / 2
        # (down in under its head's edge at its front end: no gap between them, nor an end to it)
        Y = -0.006 + y * np.where(y > 0, high * (1.06 - 0.36 * t ** 1.6) * (0.9 + 0.12 * swell) * smooth(0.14, 0.33, t), 0.034)
        return xyz(self.MEAT + self.LONG * t, Y, Z)

    @staticmethod
    def swell(t, z):
        """0 in the furrows round its meat, one between each two bands, bowed toward its head .. 1 between them"""
        return np.abs(np.sin((t * 4.15 + 0.16 * (1 - z * z) - 0.22) * math.pi)) ** 0.7

    def meat(self, c):
        return self.lump(c, 0.036)

    def meat_at(self, p):
        t = np.clip((p[..., 0] - self.MEAT) / self.LONG, 0, 1)
        b = 0.122 - 0.047 * t ** 1.4
        return t, np.clip((p[..., 2] - 0.0075) / (b - 0.0075) * 2 - 1, -1.05, 1.05)

    def meat_puffed(self, p):
        """how it swells in the heat: up out of its shell, drawn together a little along it"""
        q = p * self.m
        t, z = self.meat_at(q)
        up = np.clip(q[..., 1] + 0.006, 0, 1)
        out = xyz(q[..., 0] - 0.012 * (t - 0.35), q[..., 1] + 0.62 * up + 0.008 * smooth(0.0, 0.012, up), q[..., 2] + 0.0025 * z)
        return out * self.m

    # --- how they're painted
    def shell(self, q, p, along):
        """its shell, scarlet once it's done: paler in dots, deeper along its back, small thorns lit on it"""
        blot = fbm(p, 15, self.seed + 13, 4)
        col = ramp(blot, (0.25, (0.95, 0.36, 0.14)), (0.5, (0.87, 0.2, 0.08)), (0.78, (0.66, 0.1, 0.055)))
        d, _, who = cells(p, 52, self.seed + 5)
        col = mix(col, (1.0, 0.72, 0.42), smooth(0.34, 0.16, d) * (who > 0.55) * 0.75)
        col = mix(col, (0.5, 0.06, 0.04), smooth(0.55, 0.95, along) * 0.35)
        return col, blot

    def head_relief(self, q):
        p = q.p * self.m
        t, z = self.head_at(p)
        cut = smooth(0.3, 0.75, q.n[..., 1])
        rim = smooth(0.84, 0.93, np.maximum(np.abs(z), 1 - 2 * np.clip(t / 0.1, 0, 0.5)))
        gill, comb = self.gill(p, t, z)
        d0, _, up = cells(p + 0.012 * noise(p, 26, self.seed + 8)[..., None], 40, self.seed + 7)
        h = cut * (0.004 * rim - 0.005 * (1 - rim) + (1 - rim) * ((0.0058 * smooth(0.66, 0.1, d0) * smooth(0.35, 0.8, up) + 0.012 * (fbm(p, 13, self.seed + 10, 3) - 0.5)) * (1 - gill) + 0.0052 * (comb - 0.4) * gill))
        d, _, who = cells(p, 52, self.seed + 5)
        return h + (1 - cut) * (0.0048 * smooth(0.4, 0.08, d) * (who > 0.55) + 0.003 * (fbm(p, 12, self.seed + 9, 2) - 0.5))

    def gill(self, p, t, z):
        """its gills: how much of them each point is, and where across one of their plumes, fanned from its legs' roots"""
        wob = 0.5 * (fbm(p, 15, self.seed + 21, 3) - 0.5)
        far = np.hypot((p[..., 0] + 0.085) / 0.1, (p[..., 2] - 0.128) / 0.075)
        a = np.arctan2(p[..., 2] - 0.2, p[..., 0] + 0.085)
        return smooth(1.0, 0.66, far + wob), 0.5 + 0.5 * np.cos(a * 34 + 1.6 * np.sin(p[..., 2] * 60) + 3 * wob)

    def head_paint(self, q):
        p = q.p * self.m
        t, z = self.head_at(p)
        cut = smooth(0.3, 0.75, q.n[..., 1])
        rim = smooth(0.85, 0.92, np.maximum(np.abs(z), 1 - 2 * np.clip(t / 0.1, 0, 0.5)))
        col, blot = self.shell(q, p, -z)
        # its miso: a rich custard, gold and brown, runny with its own fat; its stomach's dark sac near its front, its gills' pale feathers, white meat at its legs' roots
        n = fbm(p, 15, self.seed + 31, 4)
        d0, _, up = cells(p + 0.012 * noise(p, 26, self.seed + 8)[..., None], 40, self.seed + 7)
        lump = smooth(0.62, 0.1, d0)
        miso = ramp(np.clip(n + 0.1 * (up - 0.5) + 0.13 * (lump - 0.3) * smooth(0.35, 0.8, up), 0, 1), (0.24, (0.46, 0.27, 0.09)), (0.42, (0.78, 0.47, 0.14)), (0.58, (0.95, 0.67, 0.25)), (0.78, (1.0, 0.86, 0.54)))
        sac = smooth(1.15, 0.35, np.hypot((t - 0.22) / 0.19, (z + 0.02) / 0.5) + 1.3 * (n - 0.5))
        miso = mix(miso, (0.38, 0.22, 0.09), sac * 0.62)
        gill, comb = self.gill(p, t, z)
        miso = mix(miso, mix((0.8, 0.56, 0.34), (0.98, 0.87, 0.7), smooth(0.1, 0.8, comb)), gill * 0.8)
        white = np.maximum(smooth(0.72, 0.84, z + 0.3 * (n - 0.5)) * smooth(0.2, 0.34, t), smooth(0.9, 0.97, t + 0.05 * (n - 0.5)))
        miso = mix(miso, (1.0, 0.95, 0.86), white * 0.9)
        inside = mix(miso, mix((1.0, 0.66, 0.4), (0.97, 0.42, 0.2), smooth(0.4, 0.6, blot)), rim)
        col = mix(col, inside, cut)
        burn = np.clip(0.2 + 0.7 * (blot - 0.5) + 0.42 * q.edge, 0, 1) * (1 - cut) + cut * np.clip(0.16 + 0.85 * (n - 0.5) + 0.3 * q.edge + 0.25 * rim * smooth(0.45, 0.65, blot), 0, 1)
        rough = mix(0.34 + 0.25 * (blot - 0.45), 0.2 + 0.24 * gill + 0.2 * (n - 0.5), cut)
        return finish(q, col, warm=(0.55, 0.28, 0.16), hollow=0.45), np.clip(rough, 0.12, 0.8), np.clip(burn, 0, 1), np.clip(q.cav + 0.3 * cut * (1 - gill), 0, 1)

    def tail_relief(self, q):
        p = q.p * self.m
        t, z = self.tail_at(p)
        cut = smooth(0.3, 0.75, q.n[..., 1])
        f = t * self.BANDS - np.floor(t * self.BANDS)
        h = 0.0046 * f ** 1.4 - 0.002
        d, _, who = cells(p, 56, self.seed + 6)
        return h * (1 - 0.5 * cut) + (1 - cut) * 0.0024 * smooth(0.4, 0.1, d) * (who > 0.6)

    def tail_paint(self, q):
        p = q.p * self.m
        t, z = self.tail_at(p)
        cut = smooth(0.3, 0.75, q.n[..., 1])
        f = t * self.BANDS - np.floor(t * self.BANDS)
        col, blot = self.shell(q, p, -z)
        # (a pale spot at each band's side, its rear edge light, the dark of the next one's hollow under it)
        col = mix(col, (1.0, 0.78, 0.5), smooth(0.8, 0.94, f) * 0.5)
        col = mix(col, (0.45, 0.06, 0.04), smooth(0.12, 0.0, f) * 0.65)
        rim = smooth(0.86, 0.93, np.abs(z))
        # its inside, where the meat's gone: a thin skin, pink and ivory, its bands' red through it
        thin = mix((1.0, 0.83, 0.68), (0.98, 0.62, 0.45), smooth(0.4, 0.7, fbm(p, 17, self.seed + 33, 3)))
        thin = mix(thin, (0.9, 0.36, 0.2), smooth(0.8, 0.95, f) * 0.6)
        lip = mix((1.0, 0.6, 0.34), (0.93, 0.33, 0.15), smooth(0.4, 0.65, blot))
        col = mix(col, mix(thin, lip, rim), cut)
        burn = 0.2 + 0.7 * (blot - 0.5) + 0.4 * q.edge * (1 - 0.4 * cut) + 0.3 * rim * cut * smooth(0.45, 0.65, blot)
        return finish(q, col, warm=(0.55, 0.28, 0.16), hollow=0.5), np.clip(0.33 + 0.25 * (blot - 0.45), 0.14, 0.8), np.clip(burn, 0, 1), np.clip(q.cav, 0, 1)

    def fibres(self, p, t, z):
        # (its muscle runs along it, turned a little out from its back on each side of a seam)
        w = xyz(p[..., 0] * 0.16 + 0.35 * np.abs(z - 0.1) * 0.05, p[..., 1] * 0.7, p[..., 2])
        return fbm(askew(w), 92, self.seed + 41, 3)

    def meat_relief(self, q):
        p = q.p * self.m
        t, z = self.meat_at(p)
        return 0.0058 * (self.fibres(p, t, z) - 0.5) - 0.0036 * np.exp(-(self.swell(t, z) / 0.3) ** 2) - 0.0036 * np.exp(-((z + 0.5 + 0.06 * np.sin(t * 9)) / 0.05) ** 2) + 0.0085 * (fbm(p, 14, self.seed + 43, 2) - 0.5)

    def meat_paint(self, q):
        p = q.p * self.m
        t, z = self.meat_at(p)
        n, fib = fbm(p, 14, self.seed + 45, 4), self.fibres(p, t, z)
        col = mix((0.97, 0.88, 0.75), (1.0, 0.985, 0.945), smooth(0.36, 0.6, fib))
        # (the red its shell's left on it: a film along both edges and over each swell's shoulder, in flecks)
        film = smooth(0.6, 0.97, np.abs(z) + 0.35 * (n - 0.5)) + 0.6 * smooth(0.54, 0.7, fbm(p, (10, 20, 30), self.seed + 47, 3)) * smooth(0.2, 0.7, np.abs(z))
        col = mix(col, mix((1.0, 0.7, 0.48), (0.95, 0.4, 0.22), smooth(0.4, 0.62, fbm(p, 30, self.seed + 49, 3))), np.clip(film, 0, 1) * 0.72)
        col = mix(col, (0.97, 0.8, 0.62), np.exp(-(self.swell(t, z) / 0.22) ** 2) * 0.35)
        burn = 0.05 + 0.75 * (n - 0.5) + 0.3 * q.edge + 0.62 * smooth(0.55, 0.95, q.n[..., 1]) * smooth(0.49, 0.66, fbm(p, 10, self.seed + 51, 3)) + 0.25 * (fib - 0.5)
        return finish(q, col, warm=(0.72, 0.48, 0.3), hollow=0.45), np.clip(0.27 + 0.3 * (n - 0.45), 0.13, 0.7), np.clip(burn, 0, 1), np.clip(q.cav, 0, 1)

    # --- its thin things: legs, feeler, horn, eye, fan
    def rod(self, name, pts, stout, rows, tone, flat=1.0, bands=0.0, n=4):
        X, Y, Z = (curve(*[(i / (len(pts) - 1), v[j]) for i, v in enumerate(pts)]) for j in range(3))
        seed = self.seed + crc(name) % 997

        def line(t):
            return xyz(X(t), Y(t), Z(t) * self.s)

        def relief(q):
            return 0.0016 * np.cos(q.v * bands * TAU) * (bands > 0) + 0.002 * (fbm(q.p, 40, seed, 2) - 0.5)

        def paint(q):
            blot = fbm(q.p, 22, seed + 3, 3)
            col = mix(np.asarray(tone, F32), np.asarray(tone, F32) * np.asarray((0.72, 0.5, 0.45), F32), smooth(0.4, 0.68, blot))
            ring = smooth(0.35, 0.9, np.cos(q.v * bands * TAU)) if bands else 0
            col = mix(col, (1.0, 0.74, 0.46), ring * 0.55 if bands else smooth(0.62, 0.75, fbm(q.p, 34, seed + 5, 2)) * 0.6)
            tip = smooth(0.72, 1.0, q.v) if q.tag.endswith("side") else 1.0 * q.tag.endswith("end1")
            return finish(q, col, warm=(0.5, 0.26, 0.18)), np.clip(0.34 + 0.3 * (blot - 0.45), 0.15, 0.8), np.clip(0.22 + 0.7 * (blot - 0.5) + 0.42 * tip, 0, 1), q.cav * 0.3
        # (its root's in its head's shell: no end to it there)
        return Part([k for k in tube(line, stout, n=n, rows=rows, tag="", flat=flat) if k.tag != "end0"], paint, relief, seed=seed, name=name, dense=0.8, raw=SHELL_RAW)

    def eye(self):
        at = np.asarray((self.X0 + 0.012, 0.012, 0.043 * self.s), F32)

        def paint(q):
            d = q.p - at
            lit = smooth(0.0052, 0.003, np.linalg.norm(d - np.asarray((-0.006, 0.0125, 0.004), F32), axis=-1))
            stalk = smooth(-0.001, -0.007, d[..., 1])
            col = mix(mix((0.035, 0.028, 0.035), (0.95, 0.93, 0.9), lit), (0.85, 0.32, 0.14), stalk)
            return col, 0.12 + 0.3 * stalk, 0.02 + 0 * lit, 0 * lit
        return Part(cushion(lambda c: at + squircle(c, 2.0) * np.asarray((0.0165, 0.0165, 0.0165), F32), 2, 1, 2, even=1.0), paint, seed=self.seed + 71, name="eye")

    def fan(self):
        """half of its tail's fan: the middle blade's half, and two more spread out beside it"""
        us = [0.0, 0.2, 0.32, 0.4, 0.56, 0.67, 0.76, 0.92, 1.0]
        far = [0.96, 0.98, 0.58, 0.94, 1.0, 0.58, 0.9, 0.92, 0.62]

        def sheet(a, b):
            u = a if self.s > 0 else 1 - a
            th = 0.03 + 0.86 * u
            r = b * 0.108 * (np.interp(u, us, far) * b + 0.85 * (1 - b))
            return xyz(self.X2 - 0.018 + r * np.cos(th), -0.02 + 0.03 * b ** 1.4 - 0.022 * u * b, (0.007 + 0.071 * u + r * np.sin(th)) * self.s)
        k = us if self.s > 0 else [1 - u for u in us][::-1]
        p = fin("IseEbi%d" % self.s, sheet, None, 2, "fan", 0.0085, us=k, vs=[0, 0.5, 1], rays=16, tone=(0.93, 0.36, 0.17), salt=0.18)
        p.raw = SHELL_RAW
        return p

    def parts(self, where):
        red = (0.93, 0.34, 0.15)
        mirror = lambda f: lambda c: f(c * self.m) * self.m             # noqa: E731
        # (nor what's never seen: its meat's underside, and its meat's and its tail's ends let into its head)
        lift = [k for k in cushion(mirror(self.meat), 7, 1, 3) if k.tag not in ("-y", "-x")]
        tail = [k for k in cushion(mirror(self.tail), 2 * self.BANDS, 1, 3) if k.tag != "-x"]
        out = [Part(cushion(mirror(self.head), 7, 1, 4), self.head_paint, self.head_relief, seed=self.seed, name="head", raw=self.head_raw),
               Part(tail, self.tail_paint, self.tail_relief, seed=self.seed + 1, name="tail", raw=self.tail_raw),
               Part(lift, self.meat_paint, self.meat_relief, seed=self.seed + 2, name="meat", raw=(0.86, 0.8, 0.8), puff=self.meat_puffed),
               self.fan(), self.eye(),
               self.rod("horn", ((-0.268, -0.012, 0.052), (-0.292, 0.006, 0.05), (-0.325, 0.03, 0.043)), lambda t: 0.0125 * (1 - 0.72 * t), 1, red),
               self.rod("feeler", ((-0.262, -0.016, 0.074), (-0.306, -0.002, 0.09), (-0.335, 0.016, 0.121), (-0.33, 0.03, 0.16), (-0.283, 0.036, 0.192), (-0.21, 0.034, 0.209), (-0.12, 0.024, 0.214), (-0.02, 0.01, 0.208), (0.085, -0.008, 0.19)),
                        lambda t: np.interp(t, (0, 0.1, 0.17, 1), (0.0225, 0.0205, 0.0135, 0.0055)).astype(F32), [0, 0.1, 0.18, 0.28, 0.39, 0.52, 0.67, 0.83, 1], red, bands=21.0)]
        r = np.random.RandomState(self.seed % 99991)
        for i, x in enumerate((-0.222, -0.158, -0.096, -0.038)):
            back = -0.028 if i == 0 else 0.05 + 0.012 * r.rand()
            out.append(self.rod("leg%d" % i, ((x, -0.036, 0.116), (x + 0.1 * back, -0.012, 0.152 + 0.004 * i), (x + 0.5 * back, -0.012, 0.183 - 0.004 * i), (x + 1.35 * back, -0.05, 0.196 - 0.006 * i)),
                                lambda t: 0.0135 * (1 - 0.62 * t), 3 if i < 3 else 2, red, flat=0.8))
        for p in out:
            p.name += "R" if self.s > 0 else "L"
            p.where = np.asarray(where, F32)
        return out

    def head_raw(self, p):
        q = p * self.m
        t, z = self.head_at(q)
        inside = smooth(-0.01, -0.003, q[..., 1]) * smooth(0.95, 0.86, np.abs(z))
        return mix(SHELL_RAW, (0.72, 0.84, 0.95), inside)

    def tail_raw(self, p):
        q = p * self.m
        t, z = self.tail_at(q)
        inside = smooth(0.95, 0.86, np.abs(z)) * smooth(-0.045, -0.035, q[..., 1])
        return mix(SHELL_RAW, (0.86, 0.82, 0.86), inside)


# (a live one's shell: dark, a red brown near black; the fire turns it scarlet)
SHELL_RAW = (0.26, 0.35, 0.58)


def ise_ebi():
    # (as big as the great platter holds)
    return Food("IseEbi", LobsterHalf(1).parts(turned("y", -1.6, (0.004, 0, 0.005), 1.08)) + LobsterHalf(-1).parts(turned("y", 2.2, (-0.006, 0, -0.005), 1.08)))


# =====================================================================
# Kinki (きんき): a rockfish of the deep, red all over, grilled whole
# =====================================================================

def kinki_skin(fish, q, w, k, over, who):
    """vermilion all down its side, deepest along its back, only its belly pale; its small scales each lit at its edge, two darker clouds over its back"""
    p = q.p
    wob = fbm(p, 13, q.seed + 1, 3) - 0.5
    col = ramp((k + wob * 0.24 + 1) / 2, (0.0, (0.99, 0.88, 0.78)), (0.2, (0.99, 0.74, 0.6)), (0.42, (0.97, 0.47, 0.31)), (0.72, (0.88, 0.25, 0.14)), (1, (0.7, 0.14, 0.09)))
    cloud = smooth(0.52, 0.7, fbm(p, 7, q.seed + 6, 2) + 0.16 * np.exp(-((w - 0.62) / 0.1) ** 2)) * smooth(-0.2, 0.4, k)
    col = mix(col, col * np.asarray((0.74, 0.52, 0.5), F32), cloud * 0.7)
    col = mix(col, (1.0, 0.8, 0.66), (who > 0.62) * 0.2)
    col = mix(col, col * np.asarray((0.8, 0.6, 0.55), F32), over ** 3 * 0.6)
    return np.clip(col, 0, 1), 0.72


class Rockfish(Fish):
    """a whole fish with a head armed with thorns, a spiny fin whose web's cut in between its spines, and broad breast fins"""
    # (its thorns: over its eye, down the edge of its cheek and its gill cover: where each starts, along it and up it)
    THORNS = ((0.135, 0.56), (0.185, 0.62), (0.235, 0.66), (0.225, 0.3), (0.265, 0.12), (0.268, -0.1), (0.252, -0.32), (0.31, 0.34))
    ORANGE = (0.99, 0.56, 0.34)

    def thorn(self, p):
        """how much of one each point is, sharp at its end toward the tail"""
        x, z, out = p[..., 0] - self.x0, p[..., 2] - self.zc(p[..., 0]), 0
        for w, k in self.THORNS:
            a, b = (x - w * self.Lb) / 0.026, (z - k * self.height / 2 - 0.12 * (x - w * self.Lb)) / 0.0058
            out = np.maximum(out, smooth(1.0, 0.45, np.abs(b) / np.clip(1 - a, 0.02, 1)) * smooth(-0.1, 0.12, a) * smooth(1.02, 0.94, a))
        return out

    def relief(self, q):
        return super().relief(q) + 0.0062 * self.thorn(q.p)

    def paint(self, q):
        col, rough, burn, pool = super().paint(q)
        t = self.thorn(q.p)
        _, _, breast = self.pec(q.p)
        col = mix(col, col * np.asarray((1.06, 0.62, 0.42), F32), breast * 0.9)
        return mix(col, (1.0, 0.82, 0.66), t * 0.55), rough, np.clip(burn + 0.2 * t, 0, 1), pool

    def spiny(self, w0=0.275, w1=0.635, high=0.078, n=7):
        """its first fin along its back: `n` spines, the web cut in between them, the black blotch it's told by at the end of it"""
        us = [0.0] + [(i + d) / n for i in range(n) for d in (0.42, 1.0)]
        tall = [0.5] + [v for i in range(n) for v in (1.0, 0.6 if i < n - 1 else 0.5)]

        def sheet(a, b):
            w = w0 + (w1 - w0) * a
            up, _, _ = self.half(w)
            crest = high * (0.62 + 0.38 * np.clip(a / 0.3, 0, 1)) * (1 - 0.36 * np.clip((a - 0.4) / 0.6, 0, 1))
            r = b * crest * (np.interp(a, us, tall) * b + 1 - b)
            x = self.x0 + w * self.Lb
            return xyz(x + 0.34 * r, 0.004 * np.sin(a * 9) * b, up * 0.95 + r + self.zc(x))
        f = fin(self.name, sheet, None, 1, "spiny", 0.0046, us=us, vs=[0, 1], salt=0.5, rays=n, tone=self.ORANGE)
        was = f.paint

        def paint(q):
            c, r, burn, pool = was(q)
            a = np.where(q.tag.endswith("back"), 1 - q.u, q.u)
            spot = smooth(1.0, 0.72, np.hypot((a - 0.8) / 0.14, (q.v - 0.52) / 0.42) + 0.3 * (fbm(q.p, 40, self.sd + 5, 2) - 0.5))
            return mix(c, (0.11, 0.075, 0.085), spot * 0.92), r, burn * (1 - 0.6 * spot), pool
        f.paint = paint
        return f

    def fin(self, sheet, nu, nv, name, thick=0.0045, us=None, vs=None, salt=0.75, rays=9.0, tone=None):
        return fin(self.name, sheet, nu, nv, name, thick, us, vs, salt * 0.7, rays, self.ORANGE)


KINKI = dict(
    name="Kinki", length=0.79, height=0.28, thick=0.186, side=0.0365,
    top=[(0, 0.2), (0.05, 0.44), (0.13, 0.76), (0.24, 0.98), (0.33, 1.0), (0.5, 0.87), (0.68, 0.58), (0.84, 0.32), (1, 0.21)],
    under=[(0, 0.22), (0.05, 0.42), (0.14, 0.66), (0.28, 0.92), (0.42, 1.0), (0.56, 0.87), (0.7, 0.6), (0.85, 0.33), (1, 0.21)],
    wide=[(0, 0.32), (0.05, 0.56), (0.14, 0.87), (0.27, 1.0), (0.4, 0.97), (0.56, 0.8), (0.72, 0.52), (0.88, 0.28), (1, 0.06)],
    tail=(0.135, 0.108, 0.1), root=0.046, wave=0.012, eye=(0.142, 0.2, 0.0415), gill=0.335, mouth=(0.145, -0.42), scale=0.0125, scale_h=0.0008,
    cuts=[(0.55, 0.12, 0.165, 0.042, 60), (0.69, 0.06, 0.13, 0.036, 60)],
    fins=[("spiny", (), {}), ("edge_fin", ("dorsal2", 0.655, 0.8, 0.056), dict(spines=5, nu=3, peak=0.3)),
          ("edge_fin", ("anal", 0.63, 0.76, 0.05), dict(spines=5, nu=3, under=True)), ("edge_fin", ("pelvic", 0.33, 0.43, 0.044), dict(spines=4, nu=2, under=True, rake=1.0))],
    pectoral=(0.352, -0.34, 0.15, 0.115, 16), raw=(1.0, 0.86, 0.9), blister=46, blistered=1.25, salt=0.74, char=-0.03,
    skin=kinki_skin)


def kinki():
    # (as long as the great platter holds)
    return Food("Kinki", Rockfish(**KINKI).parts(turned("x", 180, scale=1.03)))


# =====================================================================
# Two ayu, swimming (鮎の塩焼き 踊り串): bent for good on their sticks, their fins and tails white with salt
# =====================================================================

class Dancing(Fish):
    """a fish run on its stick in a wave: its own length bent along a line that swings to one side and the other, its skin going round with it. `swing`: how far
    round it turns at the most (radians), `waves` of them along it, from `at`; `lift`: its head and its tail that far up off the plate"""

    def __init__(self, swing=0.6, waves=1.2, at=0.0, lift=0.02, **k):
        super().__init__(**k)
        self.S = np.linspace(-0.12, 1.12, 497)
        th = swing * np.sin((self.S * waves + at) * TAU)
        d = (self.S[1] - self.S[0]) * self.length
        X, Z = np.cumsum(np.cos(th)) * d, np.cumsum(np.sin(th)) * d
        on = (self.S >= 0) & (self.S <= 1)
        # (level: its two ends as high as each other, its middle on the stick)
        tilt = np.polyfit(X[on], Z[on], 1)[0]
        a = math.atan(tilt)
        X, Z = X * math.cos(a) + Z * math.sin(a), -X * math.sin(a) + Z * math.cos(a)
        self.X, self.Z, self.th = X - (X[on][0] + X[on][-1]) / 2, Z - Z[on].mean(), th - a
        self.lift = lift

    def _at(self, s):
        return (np.interp(s, self.S, q).astype(F32) for q in (self.X, self.Z, self.th))

    def _up(self, s):
        return (self.lift * (np.abs(2 * np.clip(s, 0, 1) - 1) ** 2.2 - 0.3)).astype(F32)

    def bend(self, p):
        s = (p[..., 0] - self.x0) / self.length
        X, Z, th = self._at(s)
        return xyz(X - np.sin(th) * p[..., 2], p[..., 1] + self._up(s), Z + np.cos(th) * p[..., 2])

    def straight(self, p):
        """where a point of the bent fish is on the straight one it's drawn on"""
        s = np.interp(p[..., 0], self.X, self.S)
        for _ in range(5):
            X, Z, th = self._at(s)
            s = np.clip(s + ((p[..., 0] - X) * np.cos(th) + (p[..., 2] - Z) * np.sin(th)) / self.length, self.S[0], self.S[-1])
        X, Z, th = self._at(s)
        return xyz(self.x0 + s * self.length, p[..., 1] - self._up(s), -(p[..., 0] - X) * np.sin(th) + (p[..., 2] - Z) * np.cos(th))

    def body(self, u, w):
        return self.bend(super().body(u, w))

    def _on(self, q, f):
        was, q.p = q.p, self.straight(q.p)
        out = f(q)
        q.p = was
        return out

    def relief(self, q):
        return self._on(q, super().relief)

    def paint(self, q):
        return self._on(q, super().paint)

    def fin(self, sheet, nu, nv, name, thick=0.0045, us=None, vs=None, salt=0.75, rays=9.0, tone=None):
        return salted(self.name, lambda a, b: self.bend(sheet(a, b)), nu, nv, name, thick * 1.9, us, vs, rays)


def salted(owner, sheet, nu, nv, name, thick, us, vs, rays):
    """a fin pressed in salt before it went to the fire (化粧塩), so it doesn't burn away: heaped white with it, cracked, toasted at its tip, the fin only seen
    where some's come off"""
    seed = crc(owner + name)

    def th(a, b):
        return thick * np.clip(4 * a * (1 - a), 0, 1) ** 0.4 * np.clip(1 - b, 0, 1) ** 0.5

    def crust(q):
        a = np.where(q.tag.endswith("back"), 1 - q.u, q.u)
        lie = fbm(q.p, 21, seed + 4, 3) + 0.05 * smooth(0.0, 0.4, q.v)
        d, _, who = cells(q.p, 74, seed)
        return a, smooth(0.36, 0.46, lie), d, who

    def relief(q):
        a, on, d, who = crust(q)
        return on * (0.0046 + 0.0042 * (fbm(q.p, 34, seed + 6, 3) - 0.5) + 0.0016 * smooth(0.5, 0.15, d)) + 0.0014 * np.cos(a * rays * TAU) * (1 - on)

    def paint(q):
        a, on, d, who = crust(q)
        ray = 0.5 + 0.5 * np.cos(a * rays * TAU)
        web = mix((0.68, 0.44, 0.24), (0.95, 0.75, 0.47), ray)
        white = mix((0.95, 0.935, 0.9), (1, 0.995, 0.98), who)
        tip = smooth(0.62, 1.0, q.v + 0.5 * (fbm(q.p, 17, seed + 2, 3) - 0.5))
        white = mix(white, (0.93, 0.78, 0.56), tip * 0.55)
        return finish(q, mix(web, white, on), warm=(0.7, 0.6, 0.52), hollow=0.35), 0.62 - 0.1 * on, np.clip((0.4 + 0.5 * tip) * (1 - 0.93 * on) + 0.16 * tip * on, 0, 1), q.cav * 0.2
    return Part(lens(sheet, th, nu, nv, name, us, vs), paint, relief, seed=seed, name=name, dense=0.8)


def dancing_skin(fish, q, w, k, over, who):
    col, gloss = ayu_skin(fish, q, w, k, over, who)
    # (salt all over it, thick on its head and its shoulders)
    return mix(col, (1.0, 0.86, 0.55), 0.1), gloss + 0.1


def odori_ayu():
    parts = []
    # (one a head's length behind the other, each tipped a little toward the customer: the back fin of the near one over the far one's belly, not into it)
    for i, (at, up, on, size) in enumerate(((0.102, 0.004, -0.083, 1.0), (-0.102, 0.002, 0.083, 0.97))):
        s = dict(AYU, name="OdoriAyu", seed=crc("OdoriAyu") + 131 * i, skin=dancing_skin, cuts=(), wave=0.0, salt=0.5, char=0.05, blistered=1.4, blister=60)
        for k in ("length", "height", "thick", "root"):
            s[k] = AYU[k] * 0.84 * size
        s["tail"] = (0.125 * size, 0.094 * size, 0.42)
        s["eye"], s["scale"], s["pectoral"] = (0.105, 0.07, 0.0165), 0.0078, (0.262, -0.42, 0.082, 0.038, 14)
        s["fins"] = [(f[0], (*f[1][:3], f[1][3] * 1.0), f[2]) for f in AYU["fins"]]
        f = Dancing(swing=0.6, waves=1.36, at=0.015 + 0.03 * i, lift=0.024, **s)
        parts += f.parts(turned("x", 190, (on, up, at), 1.07), str(i))
    return Food("OdoriAyu", parts)


# =====================================================================
# Two fat sardines, split down their backs, boned and laid open (大とろいわし), their skins seared hard
# =====================================================================

class Laid:
    """a fat sardine opened flat, its head off and its bone out: its flesh one side (+Y), its skin the other, its tail left on (+X). Split down its back: the silver
    of its belly runs down the middle of its skin, its blue back out along both edges"""
    OUT = staticmethod(curve((0, 0.66), (0.05, 0.84), (0.15, 0.97), (0.3, 1.0), (0.48, 0.95), (0.66, 0.76), (0.82, 0.47), (0.93, 0.24), (1, 0.14)))

    def __init__(self, i, length=0.385, width=0.226, thick=0.066):
        self.name, self.i, self.L, self.W, self.T, self.seed = "ToroIwashi", i, length, width, thick, crc("ToroIwashi") + 137 * i

    def shape(self, c):
        s = squircle(c, 5.0)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        t, a = (x + 1) / 2, np.abs(z)
        # (its front edge where its head came off, cut in to a shallow notch)
        X = x * self.L / 2 + 0.012 * np.exp(-(z / 0.35) ** 2) * smooth(-0.6, -1.0, x)
        Z = z * self.OUT(t) * self.W / 2
        # (two fat loins either side of the fold, thin at the belly's middle and out at its edges)
        loin = 0.42 + 0.58 * np.maximum(np.sin(np.clip(a * 1.02, 0, 1) * math.pi), 0) ** 0.7
        Y = y * self.T / 2 * loin * (1 - 0.4 * smooth(0.5, 1.0, t) - 0.3 * smooth(0.9, 1.0, t))
        # (drawn up by the heat: its edges curled toward its flesh, a slow wave down it)
        Y = Y + 0.03 * a ** 2.4 * (1 - 0.6 * t) + 0.009 * np.sin(x * 2.4 + 1.3 * self.i) + 0.004 * z
        return xyz(X, Y, Z)

    def coords(self, p):
        x = np.clip(p[..., 0] / (self.L / 2), -1, 1)
        return x, np.clip(p[..., 2] / (self.OUT((x + 1) / 2) * self.W / 2), -1.05, 1.05)

    def flesh(self, q):
        return smooth(-0.1, 0.16, q.n[..., 1] + 0.2 * (fbm(q.p, 24, self.seed + 1, 2) - 0.5))

    def flakes(self, q, z):
        # (its flakes: chevrons, pointing to its tail either side of the fold)
        s = q.p[..., 0] / 0.0245 - 2.2 * np.abs(np.abs(z) - 0.46) ** 1.25 + (fbm(q.p, 11, self.seed + 9, 3) - 0.5) * 1.1
        f = s - np.floor(s)
        return np.minimum(f, 1 - f) * 2

    def blown(self, q):
        """its skin risen in blisters where the fire caught it: how far up one each point is"""
        d1, _, who = cells(q.p, 38, self.seed + 3)
        d2, _, wh2 = cells(q.p, 74, self.seed + 4)
        on = smooth(0.4, 0.58, fbm(q.p, 9, self.seed + 5, 3))
        return np.maximum(smooth(0.6, 0.12, d1) * (who > 0.35) * on, 0.6 * smooth(0.5, 0.12, d2) * (wh2 > 0.5) * smooth(0.3, 0.5, fbm(q.p, 9, self.seed + 5, 3)))

    def relief(self, q):
        x, z = self.coords(q.p)
        k, f = self.flesh(q), self.flakes(q, z)
        h = (fbm(q.p, 9, self.seed + 4, 2) - 0.5) * 0.005
        h += k * (0.0034 * (np.sqrt(np.clip(f, 0, 1)) - 0.62) + 0.0012 * (noise(q.p, (50, 30, 30), self.seed + 6) - 0.5))
        # (the furrow its backbone lay in, the fine bones' marks either side of it)
        h -= k * 0.0055 * np.exp(-(q.p[..., 2] / 0.0068) ** 2) * smooth(0.98, 0.9, np.abs(x))
        rib = 0.5 + 0.5 * np.cos((q.p[..., 0] - 0.5 * np.abs(q.p[..., 2])) / 0.0135 * TAU)
        h += k * 0.0013 * (rib - 0.5) * smooth(0.02, 0.1, np.abs(z)) * smooth(0.5, 0.3, np.abs(z)) * smooth(0.5, 0.2, x)
        return h + (1 - k) * 0.0052 * self.blown(q)

    def paint(self, q):
        x, z = self.coords(q.p)
        a = np.abs(z)
        k, f = self.flesh(q), self.flakes(q, z)
        blot = fbm(q.p, 13, self.seed + 31, 4)
        wob = fbm(q.p, 11, self.seed + 11, 3)
        # its flesh: a warm cream running with fat, rose brown where it's dark along the fold, a film of silver at its edges
        col = mix((0.93, 0.79, 0.65), (1.0, 0.94, 0.85), smooth(0.25, 0.75, wob))
        col = mix(col, (1.0, 0.97, 0.91), smooth(0.4, 1.0, f) * 0.4)
        col = mix(col, (0.88, 0.66, 0.5), smooth(0.24, 0.04, f) * 0.3)
        col = mix(col, (0.6, 0.33, 0.26), np.exp(-(a / 0.1) ** 2) * 0.7)
        col = mix(col, (0.7, 0.44, 0.35), np.exp(-((a - 0.6 + 0.12 * (wob - 0.5)) / 0.1) ** 2) * 0.5)
        col = mix(col, (0.74, 0.74, 0.7), smooth(0.86, 0.97, a) * 0.55)
        # its skin: silver down its middle, parted sharp from the blue of its back, a row of dark spots along each side
        side = a + 0.14 * (wob - 0.5)
        sk = ramp(np.clip(side, 0, 1), (0.0, (0.97, 0.93, 0.85)), (0.34, (0.92, 0.91, 0.86)), (0.5, (0.72, 0.79, 0.78)), (0.62, (0.3, 0.47, 0.52)), (0.8, (0.15, 0.29, 0.36)), (1.0, (0.09, 0.17, 0.22)))
        s = q.p[..., 0] / 0.043
        spot = np.hypot((s - np.round(s)) * 0.043, (a - 0.52) * self.OUT((x + 1) / 2) * self.W / 2) / 0.0084
        sk = mix(sk, (0.1, 0.15, 0.2), smooth(1.12, 0.74, spot) * smooth(0.95, 0.85, np.abs(x)) * 0.92)
        up = self.blown(q)
        sk = mix(sk, (0.98, 0.82, 0.55), up * 0.42)
        col = mix(sk, col, k)
        rim = smooth(0.72, 1.0, np.maximum(a, np.abs(x) * 0.97))
        cook = 0.2 + 0.95 * (blot - 0.5) + 0.36 * rim + 0.24 * q.edge + 0.06 * f
        # (its skin seared hard: gold and black on its blisters, black in patches, blue still between)
        sear = 0.17 + 0.38 * up + 0.8 * smooth(0.5, 0.68, fbm(q.p, 9, self.seed + 33, 4)) * (0.4 + 0.6 * up) + 0.4 * rim * smooth(0.42, 0.62, blot) + 0.1 * q.edge
        burn = mix(sear, cook, k)
        d2, _, wh2 = cells(q.p, 92, self.seed + 41)
        salt = smooth(0.32, 0.22, d2) * (wh2 > 0.86)
        col = mix(col, (0.99, 0.97, 0.93), salt * 0.85)
        rough = np.clip(mix(0.2 + 0.2 * (blot - 0.45), 0.3 + 0.3 * (blot - 0.45), k), 0.12, 0.8)
        return finish(q, col, hollow=0.5), rough, np.clip(burn * (1 - salt), 0, 1), np.clip(q.cav + (1 - f) * 0.45 * k + 0.25 * (1 - k), 0, 1)

    def tail(self):
        x0, z1 = self.L / 2 - 0.02, 0.066

        def sheet(a, b):
            t = 2 * a - 1
            reach = 0.094 * (1 - 0.42 * (1 - np.abs(t) ** 1.25)) * (1 - 0.14 * smooth(0.78, 1.0, np.abs(t)))
            return xyz(x0 + b * reach, 0.009 * np.sin(1.3 * self.i + 2.4) + 0.012 * b, t * (0.013 + (z1 - 0.013) * np.clip(b, 0, 1) ** 0.9))
        return fin(self.name + str(self.i), sheet, [2, 4, 4], 2, "tail", 0.007, vs=[0, 0.45, 1], rays=9, tone=(0.72, 0.62, 0.46))

    def raw(self, p):
        """what raw does to its colour: its flesh rose red, its skin bluer"""
        k = smooth(-0.004, 0.006, p[..., 1] - self.mid(p))
        return mix((0.86, 0.98, 1.1), (0.98, 0.66, 0.62), k)

    def mid(self, p):
        x, z = self.coords(p)
        return 0.03 * np.abs(z) ** 2.4 * (1 - 0.3 * (x + 1)) + 0.009 * np.sin(x * 2.4 + 1.3 * self.i) + 0.004 * z

    def parts(self, where):
        n = dict(nx=9, ny=1, nz=6)
        out = [Part(cushion(self.shape, **n), self.paint, self.relief, seed=self.seed, name="body", raw=self.raw), self.tail()]
        for p in out:
            p.name += str(self.i)
            p.where = np.asarray(where, F32)
        return out


def toro_iwashi():
    # (side by side down the plate, both aslant the one way, each tipped up on the last like tiles: the first its skin out, blistered, its tail out from under the
    # other, that one its flesh up)
    a = Laid(0, length=0.385, width=0.224).parts(turned([("x", 180), ("z", -5.5), ("y", -13)], 0, (-0.197, 0.0075, 0.0225)))
    b = Laid(1, length=0.38, width=0.22).parts(turned([("z", -5.5), ("y", -13)], 0, (0.113, -0.0075, -0.0225)))
    return Food("ToroIwashi", a + b)


# =====================================================================
# Prawns rolled in shiso and thin pork belly (えび巻串): three on a stick, their tails out
# =====================================================================

class Roll:
    """a prawn laid straight, leaves of shiso about it, a strip of thin belly wound over them in three turns, each lapping the last: fat and lean along the strip,
    crisped at its edges, the green looking out from under them; the prawn cut across at one end of it, at the other its tail, out of the wrap"""
    # (its outline from the middle of its cut end to the middle of its tail's root: how stout, how far along it)
    PTS = ((0, -0.129), (0.03, -0.1285), (0.05, -0.1265), (0.0615, -0.119), (0.0665, -0.106), (0.0695, -0.075), (0.0705, -0.03), (0.07, 0.02), (0.068, 0.05), (0.0635, 0.064),
           (0.052, 0.073), (0.041, 0.0775), (0.0375, 0.084), (0.0365, 0.1), (0.034, 0.115), (0.026, 0.122), (0, 0.1235))
    RIMS = ((0.0615, -0.119), (0.0635, 0.064), (0.0375, 0.084), (0.034, 0.115))

    def __init__(self, i, at, tilt=0.0):
        self.name, self.i, self.seed, self.r = "EbiMaki", i, crc("EbiMaki") + 149 * i, 0.0705
        self.where = across(at, flip=False, skew=(-4, 2, 5)[i % 3], tilt=tilt, up=(0.004, -0.004, 0.003)[i % 3], side=(-0.004, 0.006, -0.002)[i % 3])
        self.pitch, self.lean = 0.067, 1 if i % 2 else -1
        self.lathe = Lathe(self.PTS, out=self.girth, rims=[*self.RIMS], n=12)

    def girth(self, u, y):
        # (each turn a step up over the last)
        f = self.turn(u * TAU, y)[1]
        wrap = smooth(0.074, 0.06, np.asarray(y))
        lump = noise(np.stack([np.cos(u * TAU) * 2, np.asarray(y) * 18, np.sin(u * TAU) * 2], -1), 1.0, self.seed) - 0.5
        return 1 + wrap * (0.055 * (f - 0.5) + 0.02 * np.cos(2 * u * TAU + self.i) + 0.05 * lump)

    def turn(self, ang, y):
        """which turn of the strip a point's on, and how far across it (0 its edge under the next .. 1 its own, lying over the last)"""
        s = y / self.pitch + self.lean * ang / TAU + 0.21 * self.i
        return np.floor(s), s - np.floor(s)

    def read(self, q):
        """(how far round it, how far across the strip, how much each point is of its cut end, of its tail)"""
        ang, y = np.arctan2(-q.p[..., 2], q.p[..., 0]), q.p[..., 1]
        wav = 0.02 * (fbm(q.p, 13, self.seed + 2, 3) - 0.5)
        f = self.turn(ang, y + wav)[1]
        return ang, f, smooth(-0.118, -0.124, y) * smooth(0.35, 0.7, -q.n[..., 1]), smooth(0.0715, 0.0775, y)

    def lean_of(self, q, f):
        """how lean the strip is there (0 fat .. 1): two broad streaks along it, wandering, thinning out"""
        g = f + 0.3 * (fbm(q.p, (12, 8, 12), self.seed + 7, 3) - 0.5)
        w = 0.1 * (fbm(q.p, 21, self.seed + 6, 2) - 0.5)
        return np.maximum(smooth(0.2, 0.27, g + w) * smooth(0.54, 0.46, g - w), smooth(0.64, 0.7, g - w) * smooth(0.93, 0.86, g + w))

    def relief(self, q):
        ang, f, cut, tail = self.read(q)
        lean, wrap = self.lean_of(q, f), (1 - cut) * (1 - tail)
        h = wrap * (0.0085 * smooth(0.0, 1.0, f) * smooth(1.0, 0.96, f) - 0.0022 * lean + 0.0034 * (fbm(q.p, 30, self.seed + 4, 3) - 0.5))
        # (crisped along its edge, ruffled)
        h += wrap * 0.0045 * np.exp(-((f - 0.92) / 0.05) ** 2) * (0.3 + noise(q.p, 34, self.seed + 8))
        r = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r
        return h + cut * (0.007 * np.cos(np.clip(r / 0.62, 0, 1) * math.pi) - 0.0035) + tail * 0.0035 * smooth(0.0, 0.8, (q.p[..., 1] - 0.0775) / 0.0225 % 1.0)

    def paint(self, q):
        ang, f, cut, tail = self.read(q)
        lean = self.lean_of(q, f)
        blot = fbm(q.p, 19, self.seed + 13, 4)
        meat = mix((0.74, 0.38, 0.27), (0.9, 0.58, 0.43), smooth(0.3, 0.7, fbm(q.p, (40, 14, 40), self.seed + 9, 3)))
        fat = mix((0.98, 0.84, 0.64), (1.0, 0.94, 0.82), smooth(0.3, 0.7, blot))
        col = mix(fat, meat, lean * 0.92)
        # (the shiso looking out from under each turn: a ragged green edge, its teeth)
        tooth = 0.05 * np.abs(((ang * 5.4 + q.p[..., 1] * 30) / TAU % 1.0) - 0.5) * 2 + 0.16 * (fbm(q.p, 10, self.seed + 21, 2) - 0.5)
        leaf = smooth(0.15 + tooth, 0.115 + tooth, f)
        vein = smooth(0.2, 0.05, np.abs((ang * 9 / TAU + q.p[..., 1] * 18) % 1.0 - 0.5))
        green = mix((0.13, 0.31, 0.1), (0.36, 0.53, 0.2), 0.5 * vein + 0.5 * blot)
        col = mix(col, green, leaf)
        crisp = np.exp(-((f - 0.94) / 0.07) ** 2)
        burn = 0.36 + 0.95 * (blot - 0.5) + 0.46 * crisp * smooth(0.3, 0.6, fbm(q.p, 15, self.seed + 23, 2)) + 0.08 * (1 - lean) + 0.24 * q.edge
        burn = burn * (1 - 0.72 * leaf)
        # its cut end: the prawn across, white and coral, a ring of green and of belly round it
        r = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r + 0.07 * (fbm(q.p, 26, self.seed + 5, 2) - 0.5)
        prawn = mix((1.0, 0.93, 0.85), (0.98, 0.6, 0.38), smooth(0.4, 0.6, r + 0.25 * (blot - 0.5)))
        cap = mix(mix(prawn, green, smooth(0.6, 0.64, r) * smooth(0.78, 0.73, r)), col, smooth(0.73, 0.79, r))
        col, burn = mix(col, cap, cut), mix(burn, np.where(r < 0.64, 0.14 + 0.4 * (blot - 0.5), burn), cut)
        # its tail's last bands of shell, coral red, each paler toward its front
        b = (q.p[..., 1] - 0.0775) / 0.0225
        shell = ramp(np.clip(b - np.floor(b) + 0.3 * (blot - 0.5), 0, 1), (0, (1.0, 0.8, 0.62)), (0.4, (0.98, 0.52, 0.28)), (1, (0.86, 0.27, 0.12)))
        col, burn = mix(col, shell, tail), mix(burn, 0.24 + 0.8 * (blot - 0.5) + 0.2 * q.edge, tail)
        rough = np.clip(0.3 + 0.32 * (blot - 0.45) + 0.12 * leaf - 0.05 * (1 - lean), 0.14, 0.8)
        return finish(q, col, warm=(0.5, 0.27, 0.18)), rough, np.clip(burn, 0, 1), np.clip(q.cav * 1.1 + 0.2 * (1 - lean) * (1 - tail), 0, 1)

    def fan(self):
        """its tail's fan, spread"""
        def sheet(u, v):
            t = 2 * u - 1
            reach = 0.085 * (1 - 0.14 * t * t - 0.16 * np.abs(np.sin(u * 5 * math.pi)) ** 0.7 * v)
            return xyz(t * (0.015 + 0.043 * v ** 0.8), 0.105 + v * reach, 0.004 + 0.014 * v)
        p = fin(self.name + str(self.i), sheet, [2, 4, 4], 2, "fan", 0.0085, vs=[0, 0.42, 1], rays=5, tone=(0.95, 0.42, 0.2), salt=0.25)
        p.raw = (0.72, 0.86, 1.02)
        return p

    def raw(self, p):
        """what raw does to its colour: its belly pinker, its tail grey blue"""
        return mix((1.04, 0.72, 0.74), (0.72, 0.86, 1.02), smooth(0.0715, 0.0775, p[..., 1]))

    def parts(self):
        out = [Part(self.lathe.patches(), self.paint, self.relief, seed=self.seed, name="roll", raw=self.raw), self.fan()]
        for p in out:
            p.name += str(self.i)
            p.where = np.asarray(self.where, F32)
        return out


def ebi_maki():
    parts = []
    for i in range(3):
        parts += Roll(i, (i - 1) * 0.15, tilt=(20, -15, 8)[i]).parts()
    return Food("EbiMaki", parts)
