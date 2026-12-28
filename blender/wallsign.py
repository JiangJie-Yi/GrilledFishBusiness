"""Autographs signed ten thousand times, and characters written by somebody who was taught to (item 2036, the owner's 「簽名要正式、好看!」). Thrown at a few places
(blender/wallflow.py's `swing`) a name came out a scrawl: its corners cut, its loops wherever they fell. A practised autograph's the other thing: a line
gone over so often that every loop's round and every downstroke leans alike. So its way is set out here knot by knot and drawn through them as Hobby drew
METAFONT's letters (the roundest curve there is through a row of points), its speed from its own bends (the two-thirds power law: slow round a tight one, quick along
a sweep), its weight from its speed, the way it's going and what it's told.

A way's written as text, a knot a word: `x,y` (units of its own, y down), then any of `*1.2` how hard it's pressed there, `>30` which way it's going (degrees, 0 right,
90 down), `!` a corner (it stops and turns), `@.5` held back there. Runs (the pen lifted between) are a list of them.

Characters are set out the same way (`GLYPHS`), each stroke what a copybook calls it: `letter` sets the brush down, carries it and lets it go as that stroke's
written. Plain numpy, as blender/wallhand.py.
"""
import math
import re

import numpy as np

from wallhand import ss

KNOT = re.compile(r'^(-?[\d.]+),(-?[\d.]+)((?:[*>!@]-?[\d.]*)*)$')


def knots(text):
    """a way's knots: (x, y, pressure, direction or None, a corner, how fast)"""
    out = []
    for w in text.split():
        m = KNOT.match(w)
        if not m:
            raise ValueError(w)
        p, d, c, q = 1.0, None, False, 1.0
        for f in re.findall(r'[*>!@]-?[\d.]*', m[3]):
            if f[0] == '*':
                p = float(f[1:])
            elif f[0] == '>':
                d = math.radians(float(f[1:]))
            elif f[0] == '!':
                c = True
            else:
                q = float(f[1:])
        out.append((float(m[1]), float(m[2]), p, d, c, q))
    return out


def _rho(a, b):
    return (2 + math.sqrt(2) * (math.sin(a) - math.sin(b) / 16) * (math.sin(b) - math.sin(a) / 16) * (math.cos(a) - math.cos(b))) / (
        1 + 0.5 * (math.sqrt(5) - 1) * math.cos(a) + 0.5 * (3 - math.sqrt(5)) * math.cos(b))


def _wrap(a):
    return (a + math.pi) % (2 * math.pi) - math.pi


def _stretch(Z, d0, d1):
    """Hobby's angles for one stretch of a way, its two ends' directions given or left to it; back: each segment's two inner points"""
    n = len(Z) - 1
    D = [Z[i + 1] - Z[i] for i in range(n)]
    L = [max(1e-6, abs(d)) for d in D]
    psi = [0.0] * (n + 1)
    for k in range(1, n):
        q = D[k] / D[k - 1]
        psi[k] = math.atan2(q.imag, q.real)
    A, b = np.zeros((n + 1, n + 1)), np.zeros(n + 1)
    A[0, 0] = 1
    if d0 is not None:
        b[0] = _wrap(d0 - math.atan2(D[0].imag, D[0].real))
    else:
        A[0, 1], b[0] = 1, -psi[1]
    for k in range(1, n):
        A[k, k - 1], A[k, k], A[k, k + 1] = 1 / L[k - 1], 2 / L[k - 1] + 2 / L[k], 1 / L[k]
        b[k] = -2 * psi[k] / L[k - 1] - psi[k + 1] / L[k]
    A[n, n] = 1
    if d1 is not None:
        b[n] = _wrap(d1 - math.atan2(D[-1].imag, D[-1].real))
    else:
        A[n, n - 1] = 1
    th = np.zeros(2) if n == 1 and d0 is None and d1 is None else np.linalg.solve(A, b)
    out = []
    for k in range(n):
        t, f = th[k], -psi[k + 1] - th[k + 1]
        t, f = max(-2.6, min(2.6, t)), max(-2.6, min(2.6, f))
        r, s = max(0.25, min(3.2, _rho(t, f))), max(0.25, min(3.2, _rho(f, t)))
        out.append((Z[k] + complex(math.cos(t), math.sin(t)) * D[k] * r / 3, Z[k + 1] - complex(math.cos(f), -math.sin(f)) * D[k] * s / 3))
    return out


def way(text, per=28):
    """a run of the pen worked out: its points (n, 2), its pressure, how fast it's let go there, how far along it each is, and where its corners are"""
    N = knots(text) if isinstance(text, str) else list(text)
    if len(N) == 1:
        N = N + [(N[0][0] + 0.6, N[0][1] + 0.8) + tuple(N[0][2:])]
    Z = [complex(k[0], k[1]) for k in N]
    cut = [0] + [i for i in range(1, len(N) - 1) if N[i][4] or N[i][3] is not None] + [len(N) - 1]
    ctl = []
    for a, b in zip(cut[:-1], cut[1:]):
        ctl += _stretch(Z[a:b + 1], None if N[a][4] else N[a][3], None if N[b][4] else N[b][3])
    P, W, Q = [], [], []
    t = np.linspace(0, 1, per, endpoint=False)
    for i, (u, v) in enumerate(ctl):
        P.append((1 - t) ** 3 * Z[i] + 3 * (1 - t) ** 2 * t * u + 3 * (1 - t) * t * t * v + t ** 3 * Z[i + 1])
        e = t * t * (3 - 2 * t)
        W.append(N[i][2] + (N[i + 1][2] - N[i][2]) * e)
        Q.append(N[i][5] + (N[i + 1][5] - N[i][5]) * e)
    P.append(np.array([Z[-1]]))
    W.append(np.array([N[-1][2]]))
    Q.append(np.array([N[-1][5]]))
    c = np.concatenate(P)
    s = np.r_[0, np.cumsum(np.abs(np.diff(c)))]
    return np.stack([c.real, c.imag], 1), np.concatenate(W), np.concatenate(Q), s, [s[i * per] for i in range(1, len(N) - 1) if N[i][4]]


def pace(C, s, corners, unit, slow_out=0.0):
    """how fast the pen's going, 0..1.2: slow round a bend (the two-thirds law), stopped at a corner, from a stand, and to one if it's `slow_out`; `unit` a middling letter's size"""
    L = max(s[-1], 1e-6)
    u = np.linspace(0, L, max(60, int(L / unit * 46)))
    x, y = np.interp(u, s, C[:, 0]), np.interp(u, s, C[:, 1])
    h = u[1] - u[0]
    a = np.unwrap(np.arctan2(np.gradient(y, h), np.gradient(x, h)))

    def eased(f, r):
        m = max(1, min(len(f) // 2 - 1, int(r / h)))
        return np.convolve(np.pad(f, m, mode='edge'), np.ones(2 * m + 1) / (2 * m + 1), 'valid')
    v = (1 / (1 + 2.2 * np.abs(np.gradient(eased(a, unit * 0.10), h)) * unit)) ** 0.5
    for c in corners:
        v *= 1 - 0.72 * np.exp(-((u - c) / (unit * 0.16)) ** 2)
    v *= 1 - 0.6 * np.exp(-(u / (unit * 0.22)) ** 2)
    if slow_out:
        v *= 1 - 0.6 * slow_out * np.exp(-((L - u) / (unit * 0.22)) ** 2)
    v = eased(v, unit * 0.16)
    return np.interp(s, u, v / max(1e-6, np.percentile(v, 90)))


def autograph(S, runs, x, y, k, nib, mm, seed=3, tilt=0.0, slant=0.0, ky=None, lean=0.0, unit=22, ends=(0.0, 0.0), load=1.0, col=None, w=1.0, stop=0.0, alpha=1.0):
    """`runs` of the pen signed on `S`: `k` mm a unit (`ky` up and down), its own nought at (x, y) mm, `mm` pixels to one, turned `tilt`, slanted `slant`; `lean` how much heavier a
    downstroke is than an upstroke; `ends` how long (of its own width) it takes to come down and to lift off; `stop` how much it's stopped at its ends. A run may
    have its own of these: (way, dict)"""
    ca, sa, ky = math.cos(tilt), math.sin(tilt), ky or k
    for i, r in enumerate(runs):
        r, own = r if isinstance(r, tuple) else (r, {})
        C, pr, q, s, cs = way(r)
        v = pace(C, s, cs, unit, own.get('stop', stop)) * q
        ln = own.get('lean', lean)
        if ln:
            d = np.gradient(C, axis=0)
            f = d[:, 1] / np.maximum(1e-6, np.hypot(d[:, 0], d[:, 1]))
            pr = pr * (1 + ln * np.convolve(np.pad(f, 6, mode='edge'), np.ones(13) / 13, 'valid'))
        a, b = C[:, 0] * k - slant * C[:, 1] * ky, C[:, 1] * ky
        e, ww = own.get('ends', ends), nib.w * w * own.get('w', 1.0)
        nib.lay(S, np.stack([(x + a * ca - b * sa) * mm, (y + a * sa + b * ca) * mm], 1), np.clip(v, 0, 1.25), pr, seed=seed * 7 + i, load=load, width=ww, col=own.get('col', col),
                alpha=alpha, taper=(e[0] * ww, e[1] * ww))


# ---- characters written by somebody who was taught to: a hundred units a side, each stroke what a copybook calls it (横 h, 竖 s, 悬针 x, 撇 p, 捺 n, 点 d, 提 t, 弯 c a kana's curve;
# a hook's its last knots after a corner, f: let go at its end) and its way
GLYPHS = {
    '炭': 's 50,4 50,25|s 25,11 26,27! 74,26|s 75,10 75,28|h 15,42 50,39 86,38|p 31,42 27,64 9,91|d 43,53 37,66|p 77,49 66,61|p 59,45 55,68 31,95|n 57,68 71,83 95,95',
    '火': 'd 25,35 19,52|p 79,29 66,45|p 51,9 49,46 34,72 12,91|n 51,49 66,73 91,90',
    '一': 'h 9,53 48,47 91,48',
    '途': 'p 61,5 49,20 31,34|n 61,8 74,20 93,31|h 49,36 74,34|h 42,48 82,45|f 62,36 62,73! 54,67|p 50,55 41,69|d 73,54 83,66|d 17,12 26,22|c 9,39 25,36! 17,55 26,63 11,83|n 7,88 23,79 50,90 95,92',
    '黒': 's 28,8 30,41|s 29,9 74,7! 72,41|h 31,24 71,23|h 31,40 71,39|s 51,9 51,68|h 23,55 78,53|h 9,70 50,68 91,68|d 19,79 13,93|d 38,80 41,92|d 59,80 64,91|d 79,78 90,91',
    '川': 'p 25,15 24,52 10,88|s 51,20 51,74|x 79,9 80,95',
    '鯖': 'p 23,4 18,14 7,25|c 19,13 37,12! 28,25|s 10,29 12,60|s 11,29 41,28! 39,60|h 13,44 38,43|s 26,29 26,59|h 13,59 38,58|d 9,69 4,85|d 18,71 20,83|d 28,71 31,82|d 38,68 47,81|h 55,16 95,14|h 58,28 91,26|h 50,40 99,37|s 74,3 74,38|p 60,50 60,74 53,95|f 60,50 91,49! 90,93! 81,87|h 62,63 89,62|h 61,77 89,76',
    'ノ': 'p 70,13 55,54 22,89',
    '海': 'd 17,12 27,22|d 8,38 19,46|t 8,90 17,78 28,60|p 50,5 44,20 33,34|h 45,20 91,17|s 49,37 43,80|f 49,37 85,35! 80,90! 71,85|h 34,61 97,57|h 43,81 83,79|s 66,37 62,79',
    '百': 'h 11,15 50,12 90,12|p 52,14 48,26 38,34|s 26,35 27,93|s 26,35 75,33! 74,93|h 28,62 74,61|h 28,89 74,88',
    '軒': 'h 8,16 46,14|s 11,29 12,58|s 11,29 43,28! 42,58|h 13,43 42,42|h 13,57 42,56|h 4,73 50,71|x 27,4 27,97|h 57,20 92,18|h 53,48 98,45|x 75,20 75,97',
    '目': 's 26,9 27,92|s 26,9 75,8! 74,92|h 28,35 74,34|h 28,61 74,60|h 28,88 74,87',
    '商': 's 50,3 51,14|h 14,18 50,15 88,15|d 36,21 41,32|p 65,20 58,32|s 17,38 17,95|f 17,38 84,36! 83,93! 74,88|p 43,43 41,54 30,61|c 58,42 58,53 72,53|s 37,67 38,86|s 37,67 65,66! 63,86|h 38,84 63,83',
    '売': 'h 20,15 80,12|s 50,3 50,28|h 27,30 74,28|d 14,41 11,54|f 14,42 87,39! 79,53|p 38,54 34,74 13,93|f 61,52 61,80 69,90 90,87! 91,72',
    '繁': 'p 20,3 8,16|h 17,12 50,10|s 19,21 14,44|s 19,21 45,20! 41,46|h 5,34 53,32|h 14,45 43,44|p 68,3 57,20|h 63,15 95,12|p 83,14 74,36 54,51|n 63,23 77,41 97,50|c 49,51 33,63! 53,64|c 65,56 28,78! 74,74|d 66,65 79,77|f 51,76 51,98! 43,93|p 35,83 21,94|d 67,82 83,93',
    '盛': 'h 20,17 90,13|p 21,17 20,40 7,58|f 24,33 45,32! 43,51! 36,47|f 55,3 62,32 82,54! 87,41|p 83,23 71,42 53,55|d 72,3 83,10|s 23,64 26,88|s 23,64 79,62! 76,88|s 42,64 42,87|s 60,63 59,87|h 6,91 50,89 96,89',
    '阿': 'c 12,10 34,8! 22,30 36,44 23,57|x 13,9 13,97|h 43,17 97,14|s 49,35 51,62|s 49,35 71,33! 69,62|h 51,60 69,59|f 85,17 85,92! 73,85',
    '翔': 'd 15,7 23,18|p 43,5 35,18|h 9,25 49,22|h 13,40 46,38|h 5,57 53,54|p 30,25 29,68 13,95|f 56,13 75,12! 74,88! 66,81|d 59,28 66,38|t 56,63 71,50|f 79,13 98,11! 97,90! 88,83|d 82,27 89,37|t 79,63 94,49',
    '青': 'h 22,14 79,11|h 26,28 75,26|h 10,42 50,39 91,39|s 50,3 50,39|p 32,52 31,77 23,96|f 32,52 73,50! 72,94! 63,88|h 33,65 71,64|h 32,79 71,78',
    '嵐': 's 50,2 50,19|s 26,8 27,22! 74,20|s 75,7 75,23|p 24,33 22,68 7,95|f 24,33 78,31 79,68 95,92! 97,76|h 35,44 66,41|s 35,54 37,69|s 35,54 65,53! 63,69|h 37,68 63,67|s 50,43 50,84|t 31,87 67,81|d 62,74 71,87',
    '香': 'p 73,5 52,13 28,17|h 10,30 90,27|s 50,14 50,53|p 48,31 34,47 11,58|n 52,31 67,45 91,55|s 31,61 32,96|s 31,61 69,60! 68,96|h 33,77 67,76|h 33,94 67,93',
    'に': 'c 21,17 15,52 21,84! 30,70|c 46,30 62,27 80,29|c 42,64 45,80 64,85 87,80',
    '箸': 'p 24,3 12,21|h 20,13 47,11|d 30,15 36,25|p 62,3 52,19|h 60,12 92,10|d 71,14 78,24|h 24,41 73,38|s 48,28 48,54|h 8,57 93,54|p 80,31 57,59 13,86|s 36,69 36,98|s 36,69 71,68! 70,98|h 37,83 70,82|h 37,96 70,95',
    'を': 'c 21,21 49,18 77,14|c 50,6 40,34 17,60! 38,46 52,52 50,72|c 83,37 56,56 38,74 46,91 82,90',
    '忘': 's 50,3 53,13|h 12,23 90,20|s 30,23 31,44! 81,43|d 18,63 9,82|f 32,59 36,84 56,93 77,88! 77,71|d 47,57 56,68|d 78,55 92,70',
    'れ': 's 30,9 30,93|c 13,34 35,28! 11,73! 34,47 58,22 66,30 62,70 71,86 95,69',
    'て': 'c 11,25 50,18 88,12! 48,37 36,62 51,83 73,88',
    '夜': 's 50,2 53,12|h 9,21 93,18|p 34,23 24,45 5,62|s 24,44 24,95|p 61,26 53,42 40,57|p 58,37 83,35! 68,66 33,95|n 47,52 65,76 95,94|d 60,47 69,55',
    '半': 'd 25,11 34,26|p 77,7 67,24|h 19,39 81,36|h 6,61 94,57|x 50,5 50,99',
    'の': 'c 54,21 47,56 26,77 13,56 26,30 56,19 85,37 82,66 54,90',
    '雨': 'h 13,14 88,11|s 17,32 17,91|f 17,32 84,30! 83,90! 74,85|s 50,13 50,91|d 31,44 38,52|d 30,64 37,72|d 64,42 71,50|d 64,62 71,70',
    '鉢': 'p 24,3 15,19 3,31|n 24,6 34,16 47,24|h 14,33 37,31|h 9,47 43,45|s 25,33 25,80|d 12,56 17,69|p 39,54 33,67|t 5,88 46,78|h 50,27 99,24|x 74,4 74,97|p 73,28 64,51 48,69|n 75,28 84,48 100,65|h 62,78 88,76',
    '居': 's 25,10 79,8! 77,30|h 25,30 77,29|p 25,10 23,58 7,93|h 32,49 95,46|s 62,33 62,65|s 40,67 41,95|s 40,67 85,66! 83,95|h 41,93 83,92',
    '酒': 'd 14,11 23,20|d 6,37 16,45|t 6,90 15,77 25,59|h 34,15 97,12|s 42,33 41,94|s 42,33 91,31! 90,94|p 58,15 57,40 48,53|c 72,15 72,44 79,50 89,48|h 43,65 89,64|h 42,90 89,89',
    '屋': 's 21,10 81,8! 79,29|h 21,30 79,29|p 21,10 19,58 5,93|h 30,45 92,42|c 56,45 40,61! 77,57|d 70,49 83,64|h 36,76 85,74|s 60,63 60,93|h 23,95 97,93',
    'さ': 'c 20,36 50,32 80,24|c 46,8 56,32 70,57 48,53|c 34,64 32,80 48,91 72,88',
    'ん': 'c 54,8 36,46 16,90 40,60 50,58 56,82 72,86 92,60',
    '江': 'd 16,11 27,21|d 7,38 19,46|t 7,91 18,78 29,59|h 42,20 89,17|s 65,19 65,85|h 33,88 97,85',
    'く': 'c 68,8 30,48! 70,92',
    'ら': 'c 40,8 52,14 62,21|c 32,32 28,54 26,70 46,54 66,54 74,70 60,88 34,94',
    '祝': 's 24,3 30,13|c 8,24 42,21! 26,46 6,64|s 26,42 26,97|d 32,48 42,58|s 54,12 55,45|s 54,12 88,10! 86,45|h 56,43 86,42|p 63,46 60,72 42,95|f 77,45 76,80 82,90 97,87! 98,72',
    '開': 's 14,8 14,96|s 14,8 42,7! 41,39|h 15,23 41,22|h 15,38 41,37|s 59,7 59,38|f 59,7 88,6! 87,94! 78,88|h 60,22 87,21|h 60,37 87,36|h 27,54 74,52|h 23,70 78,68|p 41,54 39,76 26,92|s 61,53 61,93',
    '店': 's 52,2 53,12|h 18,17 93,14|p 19,17 18,58 5,94|s 56,24 57,55|h 58,39 88,37|s 36,57 37,95|s 36,57 82,55! 80,95|h 38,91 80,90',
    '日': 's 26,9 27,92|s 26,9 75,8! 74,92|h 28,49 74,48|h 28,88 74,87',
    '真': 'h 15,14 86,11|s 50,2 50,24|s 29,27 30,74|s 29,27 72,26! 71,74|h 31,42 71,41|h 31,57 71,56|h 31,72 71,71|h 6,82 95,79|p 36,84 18,98|d 64,83 84,96',
    '鯛': 'p 23,4 18,14 7,25|c 19,13 37,12! 28,25|s 10,29 12,60|s 11,29 41,28! 39,60|h 13,44 38,43|s 26,29 26,59|h 13,59 38,58|d 9,69 4,85|d 18,71 20,83|d 28,71 31,82|d 38,68 47,81|p 55,11 55,60 48,95|f 55,11 97,9! 96,93! 87,87|h 64,27 88,26|s 76,16 76,42|h 62,43 90,41|s 66,56 67,78|s 66,56 86,55! 85,78|h 67,76 85,75',
    '尺': 's 24,10 80,8! 78,42|h 25,42 78,40|p 24,10 23,58 5,95|n 46,42 62,72 97,94',
    '七': 't 8,52 50,42 94,32|f 42,6 42,74 52,88 90,85! 92,68',
    '寸': 'h 8,32 94,28|f 64,5 64,92! 50,84|d 28,48 38,64',
    '明': 's 9,17 10,80|s 9,17 40,15! 39,80|h 11,47 39,46|h 11,77 39,76|p 56,8 55,60 42,95|f 56,8 90,7! 89,94! 79,88|h 57,34 89,33|h 57,60 89,59',
    '石': 'h 8,16 93,12|p 44,15 34,46 7,72|s 32,51 33,93|s 32,51 82,49! 80,93|h 34,89 80,88',
    '釣': 'p 24,3 15,19 3,31|n 24,6 34,16 47,24|h 14,33 37,31|h 9,47 43,45|s 25,33 25,80|d 12,56 17,69|p 39,54 33,67|t 5,88 46,78|p 64,5 58,26 48,40|f 61,20 95,18! 92,70 85,95! 74,87|d 64,44 76,58',
    '人': 'p 50,8 44,46 8,92|n 47,38 62,66 95,91',
    '聞': 's 10,6 10,97|s 10,6 40,5! 39,36|h 11,20 39,19|h 11,35 39,34|s 60,5 60,36|f 60,5 91,4! 90,96! 81,90|h 61,20 90,19|h 61,35 90,34|h 25,48 76,46|s 36,48 36,88|h 37,61 63,60|h 37,73 63,72|t 22,90 78,83|s 64,47 64,97',
    '野': 's 10,8 12,46|s 10,8 45,7! 43,46|h 12,27 43,26|s 27,8 27,86|h 12,45 43,44|h 9,65 46,63|t 4,89 50,82|c 57,9 86,8! 72,27|d 62,22 74,34|c 53,43 97,40! 84,55|f 74,41 74,93! 61,86',
    '墨': 's 29,5 30,30|s 29,5 73,4! 71,30|h 31,17 71,16|h 31,29 71,28|s 51,5 51,50|h 25,40 76,39|h 11,52 90,50|d 20,59 15,69|d 38,59 41,68|d 59,59 64,67|d 78,57 89,67|h 24,79 77,77|s 50,69 50,94|h 7,96 94,94',
    '魚': 'p 38,3 27,18 11,32|c 33,13 66,11! 54,29|s 21,34 23,72|s 21,34 80,32! 77,72|h 24,53 77,51|s 50,33 50,71|h 24,71 77,69|d 19,80 11,95|d 38,81 42,94|d 59,81 65,93|d 79,79 92,93',
    'い': 'c 20,20 16,50 30,80! 39,66|c 70,25 83,44 85,64',
    'し': 'c 34,7 29,50 35,82 58,91 84,70',
    'ゃ': 'c 14,52 46,34 74,33 82,48 62,60|d 46,14 56,27|c 30,24 42,60 55,97',
    'っ': 'c 12,46 44,33 76,38 82,58 62,78 42,87',
    '！': 'x 51,6 47,64|d 43,84 46,91',
    'ま': 'c 22,25 50,23 79,18|c 24,46 50,44 77,41|c 52,5 52,50 50,78 34,91 21,81 36,70 60,76 83,91',
    'た': 'c 11,29 36,28 59,22|c 36,7 28,50 11,91|c 57,50 70,46 85,48|c 54,71 57,86 73,91 91,86',
    '来': 'h 14,20 87,17|d 27,29 36,42|p 74,27 62,42|h 5,51 95,47|s 50,4 50,98|p 48,51 32,74 5,91|n 52,51 70,72 97,89',
    'す': 'h 8,27 93,22|c 56,5 57,40 50,58 38,52 44,40 58,48 56,72 37,97',
    '好': 'c 27,5 14,52 42,86|p 44,30 34,62 5,93|h 3,38 47,33|c 55,15 90,12! 72,34|f 72,34 74,92! 62,84|h 50,54 98,50',
    '吃': 's 11,24 13,74|s 11,24 38,22! 36,70|h 14,68 37,66|p 62,5 56,22 46,38|h 58,24 93,20|c 56,44 86,41! 56,70 52,84 70,90 94,86! 94,72',
    '到': 'h 6,13 58,11|c 32,13 14,38! 50,34|d 44,25 56,40|h 11,56 53,53|s 32,40 32,80|t 5,84 58,75|s 70,18 71,64|f 90,5 90,92! 78,85',
    '想': 'h 7,19 47,17|s 27,4 27,60|p 26,21 18,38 5,50|d 30,28 44,42|s 57,9 58,56|s 57,9 88,7! 86,56|h 59,24 86,23|h 59,39 86,38|h 59,54 86,53|d 18,70 9,88|f 33,66 38,86 58,93 78,88! 78,74|d 48,62 57,73|d 79,61 92,75',
    '哭': 's 13,9 15,36|s 13,9 40,8! 38,35|h 15,34 39,33|s 58,8 60,35|s 58,8 87,7! 84,34|h 60,33 85,32|h 8,52 93,49|p 50,40 46,64 8,95|n 51,52 66,76 94,94|d 68,38 78,47',
    '小': 'f 50,6 50,92! 38,84|p 27,34 20,54 8,70|d 71,34 90,64',
    '桜': 'h 4,27 41,25|x 23,4 23,97|p 22,28 16,50 3,71|d 26,33 41,55|d 54,6 60,19|d 71,4 75,17|p 94,6 84,23|c 71,28 56,61 84,92|p 87,43 76,72 50,95|h 46,49 98,45',
    '美': 'd 30,4 38,14|p 71,2 62,14|h 16,20 85,18|h 22,32 78,30|h 8,46 93,43|s 50,20 50,45|h 7,64 94,61|p 51,47 44,74 8,96|n 51,64 66,82 95,96',
    '部': 'd 28,3 35,12|h 9,20 50,17|d 19,28 25,40|p 43,26 37,39|h 4,47 54,44|s 14,58 16,92|s 14,58 47,56! 44,92|h 16,88 44,87|c 65,11 91,9! 77,33 94,50 77,66|x 65,10 65,98',
    '紀': 'c 27,4 11,25! 28,29|c 41,15 10,49! 43,45|d 36,35 47,52|x 28,48 28,97|d 16,61 7,81|d 39,61 49,76|s 56,15 91,13! 89,46|h 58,46 89,44|f 57,45 56,80 64,92 89,92! 96,73',
    '念': 'p 49,3 36,24 6,46|n 50,5 66,21 95,40|h 36,28 64,26|c 27,41 69,39! 47,57|d 17,68 8,89|f 32,65 36,85 56,94 77,89! 77,73|d 48,61 57,72|d 78,59 92,75',
    '記': 'd 21,3 30,12|h 4,22 46,20|h 11,34 39,33|h 11,46 39,45|s 10,58 12,93|s 10,58 41,56! 38,93|h 12,89 38,88|s 55,15 91,13! 89,46|h 57,46 89,44|f 56,45 55,80 63,92 89,92! 96,73',
    '本': 'h 9,28 91,24|x 50,3 50,98|p 47,28 34,51 5,73|n 53,28 69,51 97,71|h 32,74 68,72',
    'き': 'c 22,24 48,20 74,13|c 18,44 48,41 82,32|c 42,5 54,30 72,58! 56,52 44,54|c 34,66 32,82 50,92 74,88',
}


# how each kind of stroke's set down, carried and let go (of the brush's own width): how much it's leant on at its head and over how far, its middle, how much at its foot, how much of its length it
# lifts off over
STROKE = {'h': (.24, .76, .36, 0), 's': (.22, .96, .14, 0), 'x': (.22, .96, 0, .34), 'p': (.24, 1.0, 0, .62), 'n': (0, 1.0, 0, .20), 'd': (0, 1.0, .1, .10), 't': (.34, .95, 0, .72), 'c': (.10, .86, 0, .16), 'f': (.24, .90, 0, .0)}


def stroke_press(kind, s, w, corners):
    """a stroke's pressure along it (`s`, pixels) for a brush `w` wide; and how long it takes to lift off"""
    L = max(s[-1], 1e-6)
    q = s / L
    head, mid, foot, out = STROKE[kind]
    pr = np.full(len(s), mid)
    if kind == 'n':
        # (捺: in light, opened as it goes down, pressed on its foot, drawn off level)
        pr = .62 + 1.25 * ss(0, .80, q) ** 1.5
    elif kind == 'd':
        pr = .55 + .75 * ss(0, .75, q)
    elif kind == 'h':
        pr = mid * (1 - .10 * np.sin(q * math.pi))
    pr = pr + head * np.exp(-(s / (w * .62)) ** 2) + foot * np.exp(-((L - s) / (w * .60)) ** 2)
    for c in corners:
        pr = pr + .26 * np.exp(-((s - c) / (w * .60)) ** 2)
    return pr, L * out


def letter(S, ch, x, y, size, nib, seed=1, w=1.0, slant=0.0, rise=0.0, wide=1.0, load=1.0, col=None, alpha=1.0, loose=0.0, turn=0.0, unit=30):
    """`ch` written with its middle at (x, y), `size` tall (all in pixels): `rise` how much its level strokes climb, `loose` how far a stroke misses its place (of its size)"""
    rnd = np.random.default_rng(seed)
    ca, sa = math.cos(turn), math.sin(turn)
    k = size / 100
    strokes = [t.split(' ', 1) for t in GLYPHS[ch].split('|')]
    # (a character of many strokes written with less of the brush on the paper)
    thin = max(.60, min(1.0, 1.22 - .036 * len(strokes)))
    for i, (kind, text) in enumerate(strokes):
        C, pr, q, s, cs = way(text)
        v = pace(C, s, cs, unit, 1.0 if kind in 'hsd' else 0.0) * q
        jx, jy = (rnd.random(2) - .5) * 200 * loose
        a, b = (C[:, 0] - 50 + jx) * wide, C[:, 1] - 50 + jy
        b = b - rise * a
        a = a - slant * b
        W = nib.w * w * thin
        P, out = stroke_press(kind, s * k, W, [c * k for c in cs])
        if kind == 'f':
            # (a hook: from its last corner on it's flicked off)
            out = (s[-1] - cs[-1]) * k * .96 if cs else W
        nib.lay(S, np.stack([x + (a * ca - b * sa) * k, y + (a * sa + b * ca) * k], 1), np.clip(v, 0, 1.25), pr * P, seed=seed * 31 + i, load=load, width=W, col=col, alpha=alpha,
                taper=(W * (.9 if kind in 'nd' else .35), out))


def line(S, text, x, y, size, nib, seed=1, down=True, gap=1.0, sizes=None, drift=0.0, **k):
    """a line of them from (x, y) (its first one's middle), down the paper or along it; `sizes` how big each is beside the rest; `drift` how far each strays off the line (of its size)"""
    rnd = np.random.default_rng(seed)
    n = len(text)
    z = [size * (sizes[i] if sizes else 1) for i in range(n)]
    for i, ch in enumerate(text):
        o = (rnd.random() - .5) * 2 * drift * size
        if ch not in ' 　':
            letter(S, ch, x + (o if down else 0), y + (0 if down else o), z[i], nib, seed=seed * 17 + i, w=k.get('w', 1.0) * (z[i] / size) ** .5, **{a: b for a, b in k.items() if a != 'w'})
        if i < n - 1:
            step = (z[i] + z[i + 1]) / 2 * gap * (.5 if ch in ' 　' else 1)
            x, y = (x, y + step) if down else (x + step, y)
    return x, y


# ---- a running hand, the letters of a word joined: each how far along it takes the line, its way from where the last left off (twenty units to a small letter's height), what's put to it
# once the word's done (a dot, a bar)
HAND = {
    'a': (22, '14,-17*.8 7,-20*.9 0,-9 5,1 13,-7*.8 17,-19!*.9 16,-10>96 15.5,-3*1.1 21,1*.8', []), 'b': (22, '9,-27*.65 13,-46!*.85 8,-24*1.1 4.5,-1!*1.05 6.5,-12*.7 13,-19*.85 18.5,-10*1.1 12,1*.9 5.5,-2*.7', []),
    'e': (15, '9,-11*.8 11,-18*.8 5,-20*.9 1,-9*1.1 6,1 14,-3*.7', []), 'i': (10, '3,-10*.7 5,-19!*.8 4.4,-10>95 4,-3*1.1 9,1*.7', ['9,-32 10.4,-30']),
    'n': (21, '2,-10*.7 4,-19!*.8 3.4,-10>95 3,0!*1.1 6,-12*.7 12,-20*.9 15.5,-13*1.1 15,-3*1.1 20,1*.7', []), 'o': (20, '12,-18*.8 5,-20*.9 0,-9*1.1 5,1 13,-4*.8 13,-16*.8 9,-20*.8 19,-17*.7', []),
    's': (15, '5,-12*.7 8,-21!*.8 12,-8*1.1 7,1 0,-2!*.8 14,-2*.7', []), 't': (12, '4,-16*.7 7,-38!*.8 5.8,-20>94 5,-4*1.1 11,1*.7', ['-3,-26*.9 17,-30']),
    'w': (35, '4,-20!*.85 8,0!*1.05 17,-16!*.75 21,0!*1.05 31,-21*.8', []),
}
CAPS = {'B': (32, ['4,-46*.9 2,-22*1.1 0,1', '-3,-38*.7 12,-49*.9 23,-41*1.1 17,-29 7,-25!*.7 23,-22 27,-10*1.1 16,2 0,0*.7'])}


def running(text, space=13):
    """a line of it, as `autograph`'s runs; a `|` in a word lifts the pen there (after a b, a w: what ends where the next letter doesn't start)"""
    out, x = [], 0.0

    def moved(w, dx):
        return ' '.join('%.2f,%s' % (float(k.split(',', 1)[0]) + dx, k.split(',', 1)[1]) for k in w.split())
    for word in text.split(' '):
        run, after, up = '', [], False
        for ch in word:
            if ch == '|':
                out.append(run)
                run, up = '', True
                continue
            if ch in CAPS:
                n, ways = CAPS[ch]
                out += [moved(w, x) for w in ways]
            elif ch == '!':
                n = 8
                after += ['%.1f,-36*1.1 %.1f,-12*.8' % (x + 8, x + 5.5), ('%.1f,-2 %.1f,-1' % (x + 5, x + 6), dict(w=1.3, ends=(0, 0)))]
            else:
                n, w, more = HAND[ch]
                first, rest = w.split(' ', 1)
                if up:
                    # (set down again at its stem's head, not led into)
                    run, up = moved(rest if '!' in rest.split(' ', 1)[0] else w, x), False
                else:
                    run += (' ' if run else '%.1f,-2*.7 ' % (x - 3)) + moved(w, x)
                after += [(moved(m, x), dict(w=1.3, ends=(0, 0)) if ch == 'i' else {}) for m in more]
            x += n
        out += ([run] if run else []) + after
        x += space
    return out


# ---- the wall's autographs, each its signer's own way of signing (all made up): a run a stroke of the pen
# 17's: Riky. The R's stem, round under it and up over the top in one great loop, its leg on into the rest, home under his name and out again; the i's dot; his number
RIKY = [('12,-60*1.1 7,-26*1.1 2,4*.9 -8,2*.7 -16,-34*.7 6,-82*.9 46,-84*1.05 50,-54 20,-38*.8 14,-42*.7 22,-40*.8 40,-14*1.15 56,2 68,-14*.75 73,-22!*.8 68,-2*1.1 78,1*.8 98,-44*.7 109,-86*.8 101,-88*.9 '
         '92,-46*1.15 84,3!*1.1 92,-16*.7 107,-28*.8 107,-17*.9 94,-11*.8 109,3*1.1 123,-14*.75 126,-21!*.8 121,-2*1.1 132,0*.8 146,-22!*.8 142,2*1.1 106,22*.9 14,31*.9 -8,28!*.8 66,24 226,-2*.45', dict(ends=(1, 11))),
        ('74,-40*1.1 79,-45*.9', dict(ends=(.6, 2)))]
SEVENTEEN = ['0,-22*.8 10,-30*.9! 5,0*1.1', '16,-27*.9 38,-31! 26,-12 20,2*1.1']
# Misaki's: the mi's loop and its long arm; its second stroke swung round into the sa's bar, the sa's bowl up into the ki's, the ki's carried home under all three
MISAKI = [('2,-72*.8 20,-76 44,-84!*1.15 35,-56*1.05 14,-14*1.05 0,2*.8 -14,-7*.75 -6,-27*.8 18,-31 60,-20*1.05 112,-30*.5', dict(ends=(.8, 5))),
          ('92,-66*.9 86,-30*1.15 66,6*1.1 58,16*.8 70,18*.55 98,-14*.55 122,-46*.8 164,-64', dict(ends=(.8, 3))),
          ('134,-90*.9 144,-58*1.15 162,-34!*1.15 136,-28*.55 114,-13*.9 120,4*1.1 148,2*.8 170,-20*.5 190,-52*.8 230,-70', dict(ends=(.8, 3))), ('190,-33*.9 238,-50*.95', dict(ends=(.8, 3))),
          ('204,-98*.9 215,-62*1.15 238,-30!*1.15 210,-24*.55 186,-8*.95 196,11*1.1 234,8*.9 268,-10*.6 266,-20*.55 238,6*.8 130,42*1.05 6,48*.35', dict(ends=(.8, 10)))]
# Sakura's, down the paper: the sa's bar, its stroke through on into the ku, the ra let go under them
SAKURA = [('-36,-2*.9 0,-10 38,-24', dict(ends=(.6, 2), stop=1)),
          ('-4,-46*.9 6,-14*1.15 27,14!*1.25 4,15*.5 -20,24*.9 -22,40*1.15 0,47 20,44*.55 27,50*.5 20,62 -14,88!*1.2 4,104*.95 24,124*1.2', dict(ends=(.6, 1))),
          ('-6,122*.8 12,131*1.25', dict(ends=(1, 1))), ('-16,136*.9 -23,168*1.15 -4,157*.65 20,153*.95 33,166*1.25 22,190*1.15 -8,208*.95 -46,214*.3', dict(ends=(.6, 9)))]
# Ken's and Yui's in one line: the n thrown over into a knot, the knot into the Y
KENYUI = [('20,-86*.95 10,-34*1.1 0,10', dict(ends=(.8, 3))),
          ('72,-96*.7 40,-62*.95 12,-36*.9 7,-41*.7 15,-45*.7 32,-18*1.15 50,3 66,-8*.7 77,-20*.75 69,-27*.8 62,-10*1.05 73,3 88,-10*.7 94,-22!*.85 90,1! 98,-16*.75 110,-24*.9 110,-8*1.1 118,2*.85 '
           '142,-22*.7 160,-60*.75 151,-71*.75 139,-58*.95 152,-22*1.1 172,1 190,-34*.7 196,-80!*.9 201,-46*1.15 218,-42*.85 238,-86!*.8 228,-28*1.15 208,48 188,62*.75 184,42*.65 215,13*.62 '
           '242,-13*.52 255,-34!*.72 249,-11*1.1 257,1 275,-8*.58 290,-34!*.75 284,-10*1.1 291,2*.72 309,-8*.5 322,-28!*.82 317,-8*1.1 327,3*.75 396,-24*.35', dict(ends=(.8, 12))),
          ('325,-49*1.25 328.5,-53.5*1.05', dict(ends=(.3, .5)))]
# Shiro's, who sings: the S swept under into the h, a star for the i's dot, the o let go
SHIRO = [('66,-74*.8 48,-90*.9 24,-78 28,-54*1.1 46,-34*1.15 42,-8*1.1 14,4 -14,-8*.8 -10,-22*.7 24,-20*.8 74,-44*.8 92,-80*.8 86,-92*.8 76,-70 68,3!*1.15 78,-20*.8 90,-27*.9 92,-10*1.1 100,2*.9 '
          '112,-14*.75 117,-23!*.8 112,-3*1.1 122,1*.8 134,-14*.75 138,-24!*.9 146,-22*.9 146,-6*1.05 154,2*.8 170,-14*.8 180,-23*.9 170,-20*.9 164,-6*1.05 174,2 186,-10*.9 180,-22*.8 200,-22*.7 300,-44*.4', dict(ends=(.8, 12))),
         ('118,-58 122,-46!*.9 134,-46!*.9 124,-39!*.9 128,-27!*.9 118,-35!*.9 108,-28!*.9 112,-40!*.9 102,-47!*.9 114,-47!*.9 119,-60', dict(w=.6))]
# a cartoonist's squid, that he puts by his name: its mantle, its two fins, its arms trailing, its eyes
SQUID = ['-6,1 -8,-9 -6,-18 0,-27*1.2 6,-18 8,-9 6,1', '-5,-18*.9 -14,-13 -8,-8', '5,-18*.9 14,-13 8,-8', '-6,1 -9,8 -6,13 -10,19', '-3,2 -4,9 -1,14 -4,21', '0,2 1,10 -1,15 2,22', '3,2 5,9 3,14 7,20', '6,1 10,7 8,12 13,17',
         ('-3,-4 -2.6,-3.4', dict(w=1.5)), ('3,-4 3.4,-3.4', dict(w=1.5))]
