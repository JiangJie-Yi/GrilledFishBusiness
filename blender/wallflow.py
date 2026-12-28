"""How a practised hand moves (item 1925, the owner's 「簽名牆還有不少AI感，再調整一下」): a signature isn't a line bent smoothly through points, it's a few fast
swings thrown at places on the card, each begun before the one before it has ended. That's the kinematic theory of rapid movements (Plamondon's
sigma-lognormal): every swing's speed rises and falls as a lognormal, its way a shallow arc to where it was aimed, and the pen goes where they add up to.
Corners come out as tight or as slack as the hand's haste, the pen slow in them and quick between, and its width, its pressure and its dry streaks
follow from that speed, not from a drawing of them.

`swing` works one run of the pen out from where it was aimed; `Nib` lays it down: a felt marker's round tip, a brush's leaning one, a ball-point, a
crayon that catches only the paper's grain. Plain numpy, as blender/wallhand.py.
"""
import math

import numpy as np

from wallhand import fbm, noise, ss


def _erf(x):
    # (Abramowitz and Stegun 7.1.26)
    s = np.sign(x)
    x = np.abs(x)
    t = 1 / (1 + 0.3275911 * x)
    return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * np.exp(-x * x))


def swing(aims, haste=0.55, sigma=0.27, seed=0, wobble=0.012, n_per=60):
    """the pen's way for one run of it, never lifted: `aims` where it's thrown at in turn, each (x, y[, bend[, pause]]): `bend` how far its way there bows
    (radians, + to the left of its going), `pause` how much longer it waits before its next swing. `haste` how soon each swing's begun after the one before it
    (0.35 every corner cut .. 1 each one reached and stopped at). Back: (n, 2) points, their speed (0..1, over its own middling best), the time"""
    A = [tuple(a) + (0.0,) * (4 - len(a)) for a in aims]
    rnd = np.random.default_rng(seed)
    size = max(max(a[0] for a in A) - min(a[0] for a in A), max(a[1] for a in A) - min(a[1] for a in A), 1e-6)
    P = [(a[0] + (rnd.random() - 0.5) * wobble * size * 2 * (0 < i < len(A) - 1), a[1] + (rnd.random() - 0.5) * wobble * size * 2 * (0 < i < len(A) - 1)) for i, a in enumerate(A)]
    D = [math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) for i in range(len(P) - 1)]
    mean = max(1e-6, sum(D) / len(D))
    # (isochrony: a long swing hardly takes longer than a short one)
    dur = [0.62 + 0.38 * (d / mean) ** 0.5 for d in D]
    mode = 0.16
    t0, on = 0.0, []
    for i, d in enumerate(dur):
        on.append(t0)
        t0 += (0.30 * haste * d * (1 + 0.16 * (rnd.random() - 0.5))) + 0.3 * A[i + 1][3]
    end = on[-1] + 0.62 * dur[-1]
    n = max(40, int(n_per * len(D) * 1.4))
    t = np.linspace(0, end, n)
    dt = t[1] - t[0]
    vx, vy = np.zeros(n), np.zeros(n)
    for i, d in enumerate(D):
        s = sigma * (1 + 0.2 * (rnd.random() - 0.5))
        mu = math.log(mode * dur[i]) + s * s
        x = np.maximum(t - on[i], 1e-9)
        z = (np.log(x) - mu) / s
        lam = np.where(t > on[i], np.exp(-0.5 * z * z) / (s * math.sqrt(2 * math.pi) * x), 0)
        b = A[i + 1][2]
        h = math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0])
        arc = d * (b / math.sin(b) if abs(b) > 1e-3 else 1)
        phi = h + b - 2 * b * 0.5 * (1 + _erf(z / math.sqrt(2)))
        vx += arc * lam * np.cos(phi)
        vy += arc * lam * np.sin(phi)
    X = P[0][0] + np.cumsum(vx) * dt
    Y = P[0][1] + np.cumsum(vy) * dt
    v = np.hypot(vx, vy)
    v = v / max(1e-9, np.percentile(v, 88))
    return np.stack([X, Y], 1), np.clip(v, 0, 1.25), t


def spaced(C, v, step):
    """its points as far apart as they're drawn (`step`), their speed with them"""
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
    keep = np.r_[True, np.diff(s) > 1e-9]
    s, C, v = s[keep], C[keep], v[keep]
    if len(s) < 2:
        return C, v, s
    u = np.linspace(0, s[-1], max(3, int(s[-1] / step) + 1))
    return np.stack([np.interp(u, s, C[:, 0]), np.interp(u, s, C[:, 1])], 1), np.interp(u, s, v), u


class Nib:
    """a pen: `w` how wide, in pixels; `flat` its tip's shape (1 round; less, a brush's: that much narrower across its lean), `lean` which way it lies (radians); `thin` how much
    of its width it loses at speed; `dry` how it streaks at speed; `soft` its edge (pixels); `kind` how it's laid: ink (opaque), dye (a marker's or ball-point's: darker where
    it's gone over), gold, crayon (the paper's grain only)"""
    def __init__(self, w, col, kind='ink', flat=1.0, lean=0.0, thin=0.2, dry=0.4, soft=1.1, hairs=9, swell=0.0, pool=0.06):
        self.w, self.col, self.kind, self.flat, self.lean, self.thin, self.dry, self.soft, self.hairs, self.swell, self.pool = w, col, kind, flat, lean, thin, dry, soft, hairs, swell, pool

    def lay(self, sheet, C, v, press=None, seed=1, load=1.0, width=None, col=None, alpha=1.0, taper=(0.0, 0.0)):
        """a run of it laid on `sheet` (wallhand's Sheet): `C` its way (pixels), `v` its speed, `press` its pressure along it (as `C`), `taper` the lengths (pixels) over which it
        comes down and lifts off"""
        w = width or self.w
        press = np.ones(len(C)) if press is None else np.asarray(press, float)
        s0 = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
        C, v, u = spaced(C, v, max(0.6, w * 0.09))
        if len(C) < 3:
            return
        press = np.interp(u, s0, press)
        L, n = max(u[-1], 1e-6), len(C)
        r = 0.5 * w * press * (1 + self.thin * (0.55 - v))
        if self.swell:
            r = r * (1 + self.swell * (np.exp(-(u / (w * 0.7)) ** 2) + 0.7 * np.exp(-((L - u) / (w * 0.7)) ** 2) * (v[-1] < 0.35)))
        if taper[0] > 0:
            r = r * (0.12 + 0.88 * ss(0, 1, np.clip(u / taper[0], 0, 1)) ** 0.7)
        if taper[1] > 0:
            r = r * (0.06 + 0.94 * np.clip((L - u) / taper[1], 0, 1) ** 0.72)
        r = np.maximum(r * (1 + 0.07 * (noise(u / w * 0.7, u * 0 + 3, seed + 2) - 0.5)), 0.3)
        wet = load * (1 - 0.45 * np.clip(u / (w * 60), 0, 1))
        D = np.clip(self.dry * (v * 1.2 - 0.42) + 0.6 * self.dry * (1 - wet) + 0.25 * self.dry * (fbm(u / (w * 5), u * 0 + 1, seed + 4, 2) - 0.5), 0, 0.96)
        # the tip's own frame: what's an ellipse on the paper is a circle there
        ca, sa = math.cos(self.lean), math.sin(self.lean)
        f = 1 / self.flat
        Q = np.stack([C[:, 0] * ca + C[:, 1] * sa, (-C[:, 0] * sa + C[:, 1] * ca) * f], 1)
        m = float(r.max()) + 4
        x0, x1 = int(max(0, C[:, 0].min() - m)), int(min(sheet.w, C[:, 0].max() + m + 1))
        y0, y1 = int(max(0, C[:, 1].min() - m)), int(min(sheet.h, C[:, 1].max() + m + 1))
        if x1 <= x0 or y1 <= y0:
            return
        H, Wd = y1 - y0, x1 - x0
        sd = np.full((H, Wd), 1e3, np.float32)
        U, V, Dy = (np.zeros((H, Wd), np.float32) for _ in range(3))
        for i in range(n - 1):
            rr = max(r[i], r[i + 1]) + 2.5
            i0, i1 = max(x0, int(min(C[i, 0], C[i + 1, 0]) - rr)), min(x1, int(max(C[i, 0], C[i + 1, 0]) + rr) + 2)
            j0, j1 = max(y0, int(min(C[i, 1], C[i + 1, 1]) - rr)), min(y1, int(max(C[i, 1], C[i + 1, 1]) + rr) + 2)
            if i1 <= i0 or j1 <= j0:
                continue
            X, Y = np.meshgrid(np.arange(i0, i1) + 0.5, np.arange(j0, j1) + 0.5)
            qx, qy = X * ca + Y * sa, (-X * sa + Y * ca) * f
            ax, ay = Q[i]
            ex, ey = Q[i + 1] - Q[i]
            l2 = ex * ex + ey * ey + 1e-9
            t = np.clip(((qx - ax) * ex + (qy - ay) * ey) / l2, 0, 1)
            px, py = qx - ax - t * ex, qy - ay - t * ey
            dist = np.hypot(px, py)
            rad = r[i] + (r[i + 1] - r[i]) * t
            s = dist - rad
            sl = (slice(j0 - y0, j1 - y0), slice(i0 - x0, i1 - x0))
            m1 = s < sd[sl]
            side = np.sign(ex * py - ey * px)
            for A, val in ((sd, s), (U, u[i] + t * (u[i + 1] - u[i])), (V, side * dist / np.maximum(rad, 0.4)), (Dy, D[i] + t * (D[i + 1] - D[i]))):
                A[sl][m1] = np.broadcast_to(val, m1.shape)[m1]
        X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
        soft = self.soft
        # (its edge: the paper's tooth takes it unevenly)
        cov = ss(soft * 0.5, -soft * 0.5, sd + (noise(X * 0.45, Y * 0.45, 91) - 0.5) * (0.9 if self.kind != 'crayon' else 3.0))
        # (item 2036: each of its hairs has its own ink and runs dry at a place of its own, all along the stroke from there on, broken up by the paper's grain: a
        # soft wash of noise, as it was, read as a blur)
        hair = 0.40 * noise(V * self.hairs * 0.5 + 40, U * 0 + 3, seed + 21) + 0.26 * noise(V * self.hairs * 1.3 + 90, U * 0 + 7, seed + 33) + 0.34 * noise(V * self.hairs * 0.5 + 11, U / (w * 6), seed + 45)
        tooth = 0.5 * noise(X * 0.5, Y * 0.5, 17) + 0.5 * noise(X * 1.1, Y * 1.1, 18)
        body = ss(Dy - 0.045, Dy + 0.045, 0.8 * hair + 0.2 * tooth + 0.08 * (1 - np.abs(V)))
        body = np.where(Dy < 0.04, 1, body)
        A = cov * body * alpha
        c = np.array(col if col is not None else self.col, np.float32)
        view, old = sheet.img[y0:y1, x0:x1], sheet.ink[y0:y1, x0:x1]
        if self.kind == 'ink':
            # (black, a little brown and thinner where it's drier; darker along its rim, where it gathered)
            A = A * (0.95 + self.pool * ss(0.5, 0.95, np.abs(V)) - 0.2 * Dy)
            view[:] = view * (1 - np.clip(A, 0, 1)[..., None]) + c * np.clip(A, 0, 1)[..., None]
        elif self.kind == 'dye':
            a = A * (0.87 + self.pool * ss(0.55, 1.0, np.abs(V)) - 0.12 * np.clip(Dy, 0, 1) + 0.05 * (fbm(X * 0.05, Y * 0.05, 7) - 0.5))
            a = np.clip(a + 0.10 * a * np.clip(old, 0, 1), 0, 0.98)
            view[:] = view * (1 - a[..., None]) + c * a[..., None]
        elif self.kind == 'gold':
            lit = 0.86 + 0.2 * noise(X * 0.55, Y * 0.55, 77) + 0.22 * (noise(X * 0.03, Y * 0.05, 5) - 0.4)
            view[:] = view * (1 - A[..., None]) + np.clip(c * lit[..., None], 0, 1) * A[..., None]
        else:
            g = ss(0.30, 0.62, 0.55 * noise(X * 0.33, Y * 0.33, 51) + 0.45 * noise(X * 0.8, Y * 0.8, 52) + 0.22 * (1 - np.abs(V)))
            a = np.clip(cov * g * 0.9 * alpha, 0, 1)
            view[:] = view * (1 - a[..., None]) + c * a[..., None]
        old[:] = np.maximum(old, A)


# ---- a person's writing, character by character (wallhand's STROKES), each stroke thrown as a signature's are
def breadth(ch):
    """how much of a square a character's given along its line"""
    return (0.36 if ch in '.,、·il' else 0.44 if ch in 'trf' else 0.5 if ch in '！/（）「」：' else 0.58 if ch in '0123456789#abcehnopsgdx' else 0.7 if ch in 'BNwL+ˇˋ' else 0.92 if ch in 'ㄅㄢㄙㄟ' else 0.82 if ch in 'Mmㄨ' else 1)


class Scribe:
    """somebody's writing: `slant` how far it leans (+ to the right), `rise` how much its level strokes climb, `kana` how big their kana are beside their kanji, `loose` how
    far a stroke misses its place (of the character's size), `haste` as `swing`'s, `join` how often a stroke runs on into the next with the pen still down, `wide` how broad"""
    def __init__(self, seed, slant=0.04, rise=0.07, kana=0.84, loose=0.022, haste=0.62, join=0.0, wide=1.0, sigma=0.27):
        self.seed, self.slant, self.rise, self.kana, self.loose, self.haste, self.join, self.wide, self.sigma = seed, slant, rise, kana, loose, haste, join, wide, sigma
        self.n = 0

    def write(self, sheet, text, x, y, size, nib, vertical=False, gap=1.0, w=1.0, col=None, load=1.0, alpha=1.0, drift=0.0):
        """`text` from (x, y) (its first character's middle), each `size` tall (pixels), down the card if `vertical`, wandering `drift` (of a character's size) off its line"""
        from wallhand import KANA, STROKES
        rnd = np.random.default_rng(self.seed * 131 + self.n)
        self.n += 1
        off = 0.0
        for ch in text:
            if ch in ' 　':
                x, y = (x, y + size * 0.5 * gap) if vertical else (x + size * 0.4 * gap, y)
                continue
            strokes = STROKES.get(ch)
            if not strokes:
                raise KeyError(ch)
            small = ch in KANA
            narrow = breadth(ch)
            k = size * (self.kana if small else 1) * (1 + 0.1 * (rnd.random() - 0.5))
            off += (rnd.random() - 0.5) * drift
            off *= 0.8
            ox, oy = (off * size, 0) if vertical else (0, off * size)
            many = len(strokes)
            # (a character of many strokes written with less of the pen on the paper)
            thin = max(0.6, min(1.0, 1.16 - 0.028 * many)) if many > 5 else 1.0

            def at(a, b, jx=0.0, jy=0.0):
                a, b = (a - 50) / 100 + jx, (b - 50) / 100 + jy
                b -= self.rise * a
                a = a * self.wide - self.slant * b
                return x + ox + a * k, y + oy + b * k
            runs = []
            for s in strokes:
                *pp, end = s.split()
                jx, jy = ((rnd.random() - 0.5) * 2 * self.loose for _ in range(2))
                stretch = 1 + (rnd.random() - 0.5) * 0.12
                q = [[float(c) for c in p.split(',')] for p in pp]
                cx, cy = sum(p[0] for p in q) / len(q), sum(p[1] for p in q) / len(q)
                pts = [at(cx + (p[0] - cx) * stretch, cy + (p[1] - cy) * stretch, jx, jy) for p in q]
                if runs and rnd.random() < self.join and runs[-1][1] != 'd':
                    a = runs[-1][0][-1]
                    if math.hypot(a[0] - pts[0][0], a[1] - pts[0][1]) < k * 0.6:
                        runs[-1] = (runs[-1][0] + [None] + pts, end)
                        continue
                runs.append((pts, end))
            for pts, end in runs:
                self.stroke(sheet, pts, end, nib, nib.w * w * thin, k, int(rnd.integers(1e6)), col, load, alpha)
            step = size * gap * (self.kana * 1.04 if small else 1.03)
            if vertical:
                y += step
            else:
                x += step * self.wide * narrow
        return x, y

    def stroke(self, sheet, pts, end, nib, w, k, seed, col=None, load=1.0, alpha=1.0):
        # (`None` among the points: the pen carried over to the next stroke without leaving the paper: light there)
        light = []
        P = []
        for p in pts:
            if p is None:
                light.append(len(P))
            else:
                P.append(p)
        if len(P) == 1:
            P = P + [(P[0][0] + 0.02 * k, P[0][1] + 0.03 * k)]
        # (bent as its own points bend: each swing a shallow arc with its neighbours)
        aims = []
        for i, p in enumerate(P):
            b = 0.0
            if 0 < i:
                h = math.atan2(p[1] - P[i - 1][1], p[0] - P[i - 1][0])
                t = []
                for a, c in ((i - 2, i - 1), (i, i + 1)):
                    if 0 <= a and c < len(P):
                        g = math.atan2(P[c][1] - P[a][1], P[c][0] - P[a][0])
                        d = (h - g if a < i - 1 else g - h)
                        t.append((d + math.pi) % (2 * math.pi) - math.pi)
                t = [v for v in t if abs(v) < 1.15]
                if t:
                    b = -0.36 * sum(t) / len(t)
            aims.append((p[0], p[1], b))
        C, v, _ = swing(aims, self.haste, self.sigma, seed=seed, wobble=0.006, n_per=46)
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]
        L = s[-1]
        q = s / max(L, 1e-6)
        brush = nib.flat < 0.95
        # its pressure: set down, eased, leant on again where it stops; a sweep opens before it lifts; a flick lets go
        if brush:
            pr = 0.86 + 0.26 * np.exp(-(s / (w * 0.9)) ** 2) + 0.05 * np.sin(q * 3 + seed)
            if end == 't':
                pr = pr + 0.2 * np.exp(-((L - s) / (w * 0.9)) ** 2)
            elif end == 'r':
                pr = pr + 0.26 * np.exp(-((q - 0.62) / 0.2) ** 2)
            elif end == 'd':
                pr = 0.7 + 0.6 * ss(0, 0.8, q)
        else:
            pr = np.ones(len(s))
            if end == 'd':
                pr = pr * 1.06
        if light:
            # (carried over: from the last point of one to the first of the next)
            d = [np.argmin(np.hypot(C[:, 0] - P[i - 1][0], C[:, 1] - P[i - 1][1])) for i in light]
            for i, a in zip(light, d):
                b = a + max(2, int(np.argmin(np.hypot(C[a:, 0] - P[i][0], C[a:, 1] - P[i][1]))))
                m = np.arange(len(s))
                pr = pr * (1 - (0.62 if brush else 0.4) * np.exp(-(((m - (a + b) / 2) / max(2, (b - a) * 0.42)) ** 4)))
        out = {'r': min(L * 0.5, w * 7), 'h': min(L * 0.3, w * 3.2)}.get(end, 0) * (1 if brush else 0.35)
        nib.lay(sheet, C, v, pr, seed, load, w, col, alpha, taper=(0 if not brush else min(L * 0.2, w * 0.5), out))


# ---- the pens the wall's pieces are written with, their tips in millimetres (`MM` the pixels to one, as blender/wallpieces.py paints them)
MM = 8
BLACK, BALL = (0.055, 0.05, 0.055), (0.08, 0.13, 0.45)


def brush(w, **k):
    return Nib(w * MM, k.pop('col', BLACK), 'ink', **{**dict(flat=.54, lean=.82, thin=.4, dry=.4, hairs=11, soft=1.2), **k})


def marker(w, **k):
    return Nib(w * MM, k.pop('col', BLACK), 'dye', **{**dict(dry=.34, thin=.12, hairs=9, swell=.05), **k})


def ball(w, **k):
    return Nib(w * MM, k.pop('col', BALL), 'dye', **{**dict(dry=.12, thin=.2, hairs=5, soft=.9), **k})


def gilt(w, **k):
    return Nib(w * MM, k.pop('col', (0.88, 0.70, 0.36)), 'gold', **{**dict(dry=.22, thin=.14, hairs=8, swell=.06, soft=.9), **k})


def sign(S, runs, x, y, k, nib, seed=3, tilt=0.0, ky=None, **kw):
    """an autograph: its runs of the pen ([aims, haste]) in units of their own, `k` mm a unit (`ky` up and down), from (x, y) mm"""
    ca, sa, ky = math.cos(tilt), math.sin(tilt), ky or k
    for i, (aims, haste) in enumerate(runs):
        P = [((x + a[0] * k * ca - a[1] * ky * sa) * MM, (y + a[0] * k * sa + a[1] * ky * ca) * MM) + tuple(a[2:]) for a in aims]
        C, v, _ = swing(P, haste, seed=seed + i)
        nib.lay(S, C, v, seed=seed * 7 + i, **kw)



def heart(S, x, y, s, nib, seed=1, tilt=0.0, **kw):
    """a heart in one go, `s` mm across, from its notch round to its notch and a little past"""
    a = np.linspace(-0.25, 2 * math.pi + 0.1, 120)
    u, v = np.sin(a) ** 3 * 0.5, -(13 * np.cos(a) - 5 * np.cos(2 * a) - 2 * np.cos(3 * a) - np.cos(4 * a)) / 32
    u = u * (1 + 0.06 * np.sin(a + seed))
    C = np.stack([x + s * (u * math.cos(tilt) - v * math.sin(tilt)), y + s * (u * math.sin(tilt) + v * math.cos(tilt))], 1) * MM
    nib.lay(S, C, 0.5 + 0.3 * np.abs(np.sin(a)), seed=seed, **kw)


def ring(S, cx, cy, rx, ry, nib, seed=1, off=0.05, turn=1.12, start=-2.2, tilt=0.0, **kw):
    """a ring drawn round something in one go (mm): not quite round, its end run on past its start"""
    a = np.linspace(start, start + 2 * math.pi * turn, 160)
    g = 1 + off * np.linspace(-1, 1, 160) + 0.02 * np.sin(a * 2 + seed)
    x, y = rx * g * np.cos(a), ry * g * np.sin(a)
    C = np.stack([cx + x * math.cos(tilt) - y * math.sin(tilt), cy + x * math.sin(tilt) + y * math.cos(tilt)], 1) * MM
    v = 0.45 + 0.4 * ss(0, 0.3, np.linspace(0, 1, 160)) * (0.7 + 0.3 * np.sin(a + 1))
    nib.lay(S, C, v, seed=seed, **kw)
