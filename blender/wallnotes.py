"""The notes on the cork board by the way in (item 1925's second step, the owner's 「簽名牆還有不少AI感，再調整一下，再豐富一些無訪」): the sixteen were painted in the
game, every one in the same typeface with the same neat drawings beside it, whoever was meant to have written it. Here each is its own person's: their hand
(blender/wallflow.py's `Scribe`), their pen (a gel pen, a fat marker that's running dry, a brush, a ball-point, a fountain pen, a five-year-old's crayons)
and the paper they had by them (a sticky note, a print, a drawing pad's leaf, a card, kraft, a till slip, a page torn off a squared pad); only what a
printer or a shrine would have set is set in type (scripts/wall-print.ps1's masks), and what's been added since is in somebody else's pen: the +1s, the
umbrella's owner who's been back for it, the tally of how often the boss has said it today.

Two sheets, public/textures/wall/notes.webp (a page in Chinese) and notesJa.webp (in Japanese or English), only the page's own asked for: two and a half
pixels a millimetre, painted at six and brought down, see-through where a paper's cut or its tape sticks out. decor/wallPics.ts's NOTES says where each is.

    "<Blender>/5.2/python/bin/python.exe" blender/wallnotes.py <project> <work folder (print-*.png)> <photos folder (raw_*.png)> [notes to paint again, or all] [zh,ja]
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wallflow import BLACK, Nib, Scribe, ball, breadth, brush, heart, marker, ring, sign, swing  # noqa: E402
from wallhand import KANA, Sheet, curve, fbm, noise, ss  # noqa: E402
from wallpieces import K, fibres, grid, hexc, mix, paper, read, seal, small  # noqa: E402
from wallvisitors import aimed, within  # noqa: E402

WORK = PHOTOS = ''
# the sheet's pixels to a millimetre
PX = 2.5
BLUE, RED, INK = (.10, .16, .52), (.74, .10, .09), (.09, .09, .12)


# ---- lines of writing and of drawing
def room(H, ch, size, gap=1.0):
    """how much of its line a character of `H`'s is given"""
    if ch in ' 　':
        return size * .4 * gap
    return size * gap * (H.kana * 1.04 if ch in KANA else 1.03) * H.wide * breadth(ch)


def line(S, H, text, cx, cy, size, nib, maxw=None, gap=1.0, climb=.03, stray=.07, uneven=0.0, left=None, **kw):
    """a line of somebody's writing, its middle at (cx, cy) mm (or begun at `left`), `size` mm tall, smaller if it wouldn't go in `maxw`: each character in the middle of
    its own room, the line climbing a little (`climb`, a slope) and straying off itself (`stray`, of a character), its characters not all of a size (`uneven`). Back: its two ends"""
    wide = sum(room(H, c, size, gap) for c in text)
    if maxw and wide > maxw:
        size, wide = size * maxw / wide, maxw
    x = left if left is not None else cx - wide / 2
    x0, rnd, off = x, np.random.default_rng(H.seed * 977 + len(text)), 0.0
    for c in text:
        a = room(H, c, size, gap)
        if c not in ' 　':
            off = off * .7 + (rnd.random() - .5) * stray * size
            k = 1 + (rnd.random() - .5) * 2 * uneven
            H.write(S, c, (x + a / 2) * K, (cy + off - climb * (x + a / 2 - (left if left is not None else cx))) * K, size * k * K, nib, **kw)
        x += a
    return x0, x


def way(S, pts, nib, seed=1, shake=.18, v=.55, bent=True, **kw):
    """a line drawn through some points (mm), not quite steady (`shake`, mm), slower round its bends"""
    P = [(x * K, y * K) for x, y in pts]
    if bent:
        C, u = curve(P, 1.6)
        C = C[:, :2]
    else:
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(P), axis=0).T))]
        u = np.linspace(0, s[-1], max(4, int(s[-1] / 1.6)))
        C = np.stack([np.interp(u, s, np.array(P)[:, j]) for j in (0, 1)], 1)
    d = np.gradient(C, axis=0)
    n = np.hypot(*d.T) + 1e-6
    t = shake * K * 2 * (fbm(u / K * .3 + seed * 3.7, u * 0 + seed, seed, 3) - .5)
    C = C + np.stack([-d[:, 1] / n * t, d[:, 0] / n * t], 1)
    turn = np.abs(np.gradient(np.unwrap(np.arctan2(d[:, 1], d[:, 0])))) / 1.6 * K
    nib.lay(S, C, np.clip(v * 1.5 / (1 + 1.4 * turn), .05, 1.2), seed=seed, **kw)


def wander(pts, seed, by=.5):
    """an outline (mm) as somebody draws it from memory: every point a little off"""
    r = np.random.default_rng(seed)
    return [(x + (r.random() - .5) * 2 * by, y + (r.random() - .5) * 2 * by) for x, y in pts]


def oval(cx, cy, rx, ry, seed=1, by=.03, turn=1.04, start=-2.0, tilt=0.0, n=18):
    """an oval in one go, its end not quite where it began"""
    a = np.linspace(start, start + math.tau * turn, n)
    g = 1 + by * np.linspace(-1, 1, n) + by * .7 * np.sin(a * 2 + seed) + by * .4 * np.sin(a * 3 + seed * 2)
    x, y = rx * g * np.cos(a), ry * g * np.sin(a)
    return [(cx + u * math.cos(tilt) - w * math.sin(tilt), cy + u * math.sin(tilt) + w * math.cos(tilt)) for u, w in zip(x, y)]


def hatch(S, P, nib, lean=-.9, pitch=1.3, seed=1, over=.5, v=.8, **kw):
    """an outline (mm) scribbled in, back and forth without lifting: each line a little past the edge or short of it"""
    P = np.array(P, float)
    if np.hypot(*(P[0] - P[-1])) < 1e-6:
        P = P[:-1]
    c, s = math.cos(lean), math.sin(lean)
    A, B = P[:, 0] * c + P[:, 1] * s, -P[:, 0] * s + P[:, 1] * c
    r = np.random.default_rng(seed)
    y, pts, back = B.min() + pitch * .4, [], False
    while y < B.max():
        xs = []
        for i in range(len(A)):
            j = (i + 1) % len(A)
            if (B[i] > y) != (B[j] > y):
                xs.append(A[i] + (A[j] - A[i]) * (y - B[i]) / (B[j] - B[i]))
        if len(xs) > 1:
            a, b = min(xs) + (r.random() - .55) * over * 2, max(xs) + (r.random() - .45) * over * 2
            q = [(a, y), (b, y + pitch * .35)]
            pts += q[::-1] if back else q
            back = not back
        y += pitch * (.7 + .6 * r.random())
    if len(pts) > 2:
        way(S, [(u * c - w * s, u * s + w * c) for u, w in pts], nib, seed=seed, shake=.12, v=v, **kw)


def star(S, cx, cy, r, nib, seed=1):
    """a five-pointed star in one go, as everyone learns to do it"""
    g = np.random.default_rng(seed)
    P = [(-.59, .81), (0, -1), (.59, .81), (-.95, -.31), (.95, -.31), (-.62, .80)]
    t = (g.random() - .5) * .5
    P = [(cx + r * (x * math.cos(t) - y * math.sin(t)) + (g.random() - .5) * r * .22, cy + r * (x * math.sin(t) + y * math.cos(t)) + (g.random() - .5) * r * .22) for x, y in P]
    C, v, _ = swing([(x * K, y * K, .04) for x, y in P], .86, seed=seed, n_per=30)
    nib.lay(S, C, v, seed=seed)


# joined-up writing, a letter a run on from the one before it: ten units from the line to the top of an `a`, y down, each from where the last left off
JOINED = {
    'a': [(8, -9), (4, -10), (1.3, -5), (4, -.2), (8.4, -9.2), (8.7, -2), (10.4, 0), (13, -3.6)],
    'd': [(8, -9), (4, -10), (1.3, -5), (4, -.2), (8.9, -12), (10.3, -23), (9.1, -3), (10.8, 0), (13.4, -3.6)],
    'e': [(5.4, -6.2), (6.6, -9.4), (4.2, -10.2), (2.2, -5), (4.8, 0), (9.2, -3.6)],
    'h': [(5.2, -16), (5.6, -23.6), (3.3, -20), (2.6, 0), (5, -8.2), (8, -9.8), (9, -6), (8.9, -1.6), (10.7, 0), (13.2, -3.6)],
    'i': [(3.3, -9.8), (3.1, -2), (4.9, 0), (7.6, -3.6)],
    'l': [(5.2, -16), (5.7, -23.6), (3.4, -20), (3.1, -3), (5, 0), (7.8, -3.6)],
    'm': [(2.6, -9.4), (3, 0), (5, -8.4), (7.3, -9.8), (7.9, 0), (9.9, -8.4), (12.2, -9.8), (13, -2), (14.7, 0), (17.2, -3.6)],
    'n': [(2.6, -9.4), (3, 0), (5, -8.2), (7.5, -9.8), (8.3, -2), (10, 0), (12.5, -3.6)],
    'o': [(6.4, -9.8), (2.6, -8.2), (1.8, -3), (5, 0), (8.4, -4.6), (6.4, -9.9), (8, -7.8), (11.4, -8.6)],
    'r': [(3, -9.2), (3.9, -11.2), (6.8, -9.4), (6.5, -3), (8.1, 0), (10.4, -3.6)],
    's': [(4.8, -10.8), (6.2, -6), (6, -1.6), (3.2, .2), (1.6, -1.2), (8.8, -3.6)],
    't': [(4.8, -17.4), (4.3, -3), (6.1, 0), (8.6, -3.6)],
}
CAPITAL = {'M': ([[(0, -.4), (3.4, -22), (9, -4), (15, -22.6), (17, -2.4), (18.8, 0), (21, -3.6)]], 21, True), 'W': ([[(0, -21), (4, 0), (9.4, -16), (13, 0), (19.4, -23)]], 17.6, False),
           'T': ([[(0, -20.4), (16, -23)], [(8.6, -22), (7, -2), (3.4, -.8)]], 11.4, False), 'L': ([[(9.6, -17), (10, -22.4), (6.2, -21.6), (4.8, -8), (2.4, -.4), (6, -1.8), (13, .6)]], 13, False)}


def joined(S, text, x, y, xh, nib, slant=.32, haste=.70, seed=1, climb=.03, word=7.0):
    """joined-up writing in a fountain pen from (x, y) mm, its small letters `xh` mm tall: a word a run, its dots and its bars put in after"""
    k, rnd, X = xh / 10, np.random.default_rng(seed), 0.0

    def lay(P, h=haste, w=1.0):
        aims = []
        for i, p in enumerate(P):
            b = 0.0
            if i:
                a0 = math.atan2(p[1] - P[i - 1][1], p[0] - P[i - 1][0])
                t = []
                for a, c in ((i - 2, i - 1), (i, i + 1)):
                    if 0 <= a and c < len(P):
                        g = math.atan2(P[c][1] - P[a][1], P[c][0] - P[a][0])
                        t.append(((a0 - g if a < i - 1 else g - a0) + math.pi) % math.tau - math.pi)
                t = [q for q in t if abs(q) < 2.0]
                b = -.34 * sum(t) / len(t) if t else 0.0
            u, w0 = p[0] - slant * p[1], p[1]
            aims.append(((x + u * k) * K, (y + w0 * k - climb * u * k) * K, b))
        C, v, _ = swing(aims, h, .25, seed=int(rnd.integers(1e6)), wobble=.0, n_per=40)
        nib.lay(S, C, v, seed=int(rnd.integers(1e6)), width=nib.w * w)
    for wd in text.split(' '):
        run, after, open_ = [], [], False
        for ch in wd:
            if ch in CAPITAL:
                runs, adv, on = CAPITAL[ch]
                for r in runs[:-1 if on else len(runs)]:
                    lay([(X + a, b) for a, b in r])
                run = [(X + a, b) for a, b in runs[-1]] if on else []
                X += adv
                open_ = on
            elif ch in JOINED:
                if not run:
                    run = [(X, -1.2)]
                q = 1 + (rnd.random() - .5) * .14
                run += [(X + a, b * q) for a, b in JOINED[ch]]
                if ch == 'i':
                    after.append([(X + 5 + rnd.random() * 2, -15), (X + 5.6 + rnd.random(), -14.4)])
                if ch == 't':
                    after.append([(X + .2, -11.6), (X + 9.4 + 3 * rnd.random(), -12.8)])
                X += JOINED[ch][-1][0]
                open_ = True
            else:
                if run:
                    lay(run)
                    run = []
                if ch == '!':
                    after += [[(X + 4.4, -22), (X + 2.6, -6)], [(X + 2.4, -.8), (X + 2.9, -.2)]]
                elif ch == '.':
                    after.append([(X + 1.8, -.6), (X + 2.3, 0)])
                elif ch == ',':
                    after.append([(X + 2.2, -1), (X + 2, 1), (X + .8, 3.4)])
                X += 4.5
        if run:
            lay(run)
        for r in after:
            lay(r, .8, 1.06)
        X += word
    return x + X * k


# ---- papers
def leaf(w, h, base, seed, tooth=.05, cloud=.03, light=.05):
    """a plain modern paper: hardly any tooth, a cloud or two in it, lit from its upper left"""
    X, Y = grid(w, h)
    img = np.ones(X.shape + (3,), np.float32) * hexc(base)
    return img * (1 + tooth * (noise(X * 3, Y * 3, seed) - .5) + .5 * tooth * (noise(X * 7, Y * 7, seed + 1) - .5) + cloud * (fbm(X * .05, Y * .05, seed + 2) - .5) + light * (.5 - (X / w * .5 + Y / h * .5)))[..., None]


def cut(img, P, seed=1, rough=.1):
    """what of its place a paper covers: inside the outline P (mm), its edge a hair darker where it's been cut and handled"""
    X, Y = grid(img.shape[1] / K, img.shape[0] / K)
    d = within(P, X, Y) + rough * (noise(X * 1.1, Y * 1.1, seed) - .5)
    img *= (1 - .13 * np.exp(np.minimum(d, 0) / .35))[..., None]
    return ss(.1, -.1, d)


def box(w, h, m=0.0, seed=0, by=.0):
    """a sheet's four corners, `m` in from its place's edges, cut a hair out of true"""
    r = np.random.default_rng(seed)
    return [(a + (r.random() - .5) * 2 * by, b + (r.random() - .5) * 2 * by) for a, b in ((m, m), (w - m, m), (w - m, h - m), (m, h - m))]


def rounded(w, h, m, r, n=5):
    P = []
    for cx, cy, a0 in ((w - m - r, m + r, -math.pi / 2), (w - m - r, h - m - r, 0), (m + r, h - m - r, math.pi / 2), (m + r, m + r, math.pi)):
        P += [(cx + r * math.cos(a0 + t * math.pi / 2), cy + r * math.sin(a0 + t * math.pi / 2)) for t in np.linspace(0, 1, n)]
    return P


def smear(img, w, h, seed, n=2, col='#8a6a3a', a=.10):
    """a thumb's or two of the grill's grease: the paper gone a little darker and clearer there"""
    X, Y = grid(w, h)
    r = np.random.default_rng(seed)
    for _ in range(n):
        cx, cy, q, t = r.random() * w, h * (.3 + .7 * r.random()), 2.5 + r.random() * 4, r.random() * 3
        u, v = (X - cx) * math.cos(t) + (Y - cy) * math.sin(t), -(X - cx) * math.sin(t) + (Y - cy) * math.cos(t)
        mix(img, hexc(col), a * ss(q, q * .5, np.hypot(u, v * 1.5) + 1.4 * (noise(X * .5, Y * .5, seed) - .5)))


def mask(name, w, h):
    """printed type (scripts/wall-print.ps1's print-<name>.png), white on black, at the size it's painted"""
    return read(os.path.join(WORK, 'print-%s.png' % name), int(w * K), int(h * K))[..., 0]


def tape(S, a, cx, cy, l, w, t, col, seed, stripes):
    """a strip of washi tape stuck over an edge: what's under it showing through, its pattern, its ends torn on the cutter's teeth. `a` the note's cover, grown by it"""
    img = S.img
    X, Y = grid(img.shape[1] / K, img.shape[0] / K)
    u, v = (X - cx) * math.cos(t) + (Y - cy) * math.sin(t), -(X - cx) * math.sin(t) + (Y - cy) * math.cos(t)
    teeth = .7 * np.abs((v / 1.7) % 1 - .5)
    d = np.maximum(np.abs(u) - l / 2 + teeth, np.abs(v) - w / 2)
    on = ss(.1, -.1, d)
    c = np.ones(X.shape + (3,), np.float32) * hexc(col)
    if stripes:
        c = np.where((((u + v) / 3.1) % 1 < .42)[..., None], hexc('#e9f5ee'), c)
    else:
        q = np.hypot((u + 40) % 5 - 2.5, ((v + (np.floor((u + 40) / 5) % 2) * 2.5) + 40) % 5 - 2.5)
        c = np.where((q < 1.05)[..., None], hexc('#fff4f7'), c)
    c = c * (1 + .10 * (noise(u * .8, v * 5, seed) - .5) + .06 * (noise(X * 3, Y * 3, seed + 1) - .5))[..., None]
    k = on * np.where(a > .5, .80, .93)
    img[:] = img * (1 - k[..., None]) + c * k[..., None]
    img *= (1 - .10 * np.exp(-np.abs(d) / .3))[..., None]
    return np.maximum(a, on * .97)


# ---- the sixteen, in CORK_NOTES' order: each paints its own place (mm), in Chinese or in Japanese, and gives its picture and what of its place it covers
def thanks(zh):
    """a yellow sticky note and a blue gel pen: somebody neat and cheerful, who drew what they'd eaten and gave it five stars"""
    w, h = 100, 86
    X, Y = grid(w, h)
    img = leaf(w, h, '#f8e782', 3, .04, .03, .08)
    # (the glue behind its top, a touch deeper; the paper bowed off the board below it)
    img *= (1 - .045 * ss(17, 15, Y) - .05 * ss(60, 84, Y) + .04 * np.exp(-((Y - 46) / 14) ** 2))[..., None]
    S = Sheet(img)
    pen = ball(1.0, col=(.07, .20, .58), dry=.08)
    H = Scribe(201, slant=-.02, rise=.03, haste=.74, loose=.02, kana=.9, wide=.98)
    if zh:
        line(S, H, '謝謝招待！', 57, 24, 15.6, pen, 76)
        line(S, H, '会再来！', 45, 43, 13.2, pen, 60)
    else:
        line(S, H, 'ごちそうさま！', 55, 24, 14.4, pen, 80)
        line(S, H, 'また来ます！', 44, 42, 13.6, pen, 66)
    # the fish on its plate, the steam still going up
    fine = ball(.85, col=(.07, .20, .58), dry=.08)
    way(S, oval(37, 71, 27, 7.6, 3, .02), fine, 11, .2)
    way(S, [(14, 73.5), (22, 78.6), (37, 80), (53, 78.2), (60, 73.4)], fine, 12, .2)
    way(S, wander([(15.5, 67), (21, 62.4), (31, 60.8), (42, 63.6), (49, 67.2), (56, 62.2), (55, 67.8), (57.4, 73), (49, 69.2), (41, 73.2), (30, 74.6), (20.6, 72), (15.2, 67.2)], 5, .4), fine, 13, .22)
    way(S, [(24.6, 62), (26.6, 67.6), (24.4, 73)], fine, 14, .15)
    way(S, oval(20.2, 66.4, 1.0, 1.0, 2, .1, 1.1, n=8), fine, 15, .05)
    for i, x in enumerate((30, 34.6, 39.2, 43.4)):
        way(S, [(x - .6, 62.6 + i * .3), (x + 1.6, 67.4), (x + .6, 72.4 - i * .4)], fine, 16 + i, .2)
    for i, x in enumerate((28, 36.5, 45)):
        way(S, [(x, 58.6), (x + 1.7, 56.2), (x - .2, 53.8), (x + 1.5, 51)], fine, 24 + i, .2, v=.8)
    gold_ = ball(1.0, col=(.86, .47, .06), dry=.06)
    for i in range(5):
        star(S, 66 + i * 6.6, 59.6 - i * .5 + (i % 2) * .9, 3.0, gold_, 40 + i)
    # its corner folded over on itself: its back paler, a shade along the fold
    f = within([(98, 68), (86, 70), (82, 84)], X, Y)
    on = ss(.12, -.12, f)
    mix(img, hexc('#efdf8c'), on)
    img *= (1 - .10 * on * ss(0, 9, (98 - X) * .5 + (Y - 68) * .3) - .16 * np.exp(-np.abs(f) / .4))[..., None]
    return img, cut(img, [(2, 2.2), (98, 2), (98, 68), (82, 84), (2.2, 84)], 2)


def handsome(zh):
    """the next table's fat purple marker on a pink one, and two more who agreed as they came by"""
    w, h = 90, 80
    X, Y = grid(w, h)
    img = leaf(w, h, '#f9bccd', 13, .04, .03, .07)
    img *= (1 - .045 * ss(16, 14, Y) - .05 * ss(56, 78, Y))[..., None]
    S = Sheet(img)
    fat = marker(2.15 if zh else 1.6, col=(.30, .09, .42), dry=.26, thin=.18, swell=.02)
    H = Scribe(211, slant=.10, rise=.12, haste=.56, loose=.035, join=.12, kana=.94, wide=1.0)
    line(S, H, '老闆好帥！' if zh else '大将かっこいい！', 44, 29, 17.4, fat, 80, climb=.05)
    line(S, H, '— 隔壁桌' if zh else '— となりの席', 60, 48, 10.4, marker(1.25, col=(.30, .09, .42), dry=.2, swell=.02), 50, climb=.05)
    heart(S, 72, 62, 9.5, marker(1.9, col=(.80, .12, .28)), 4, .2)
    heart(S, 60, 67.5, 6.2, marker(1.7, col=(.80, .12, .28)), 7, -.25)
    line(S, Scribe(212, slant=.2, rise=0, haste=.7), '+1', 17, 52, 13.5, ball(1.0, col=BLUE), climb=.12)
    line(S, Scribe(213, slant=-.06, rise=0, haste=.85), '+1', 33.5, 64, 11.5, marker(1.3, col=(.05, .33, .20)), climb=-.05)
    return img, cut(img, box(w, h, 2, 4, .4), 3)


# a print's white edge (mm: a whole number of the sheet's pixels, so its picture goes on it as it is)
EDGE = 5.2


def instant(name, w, h, ph, seed):
    """an instant print: its card, and its picture, `ph` tall, sunk a hair into it (put on at the size it's served: `main`)"""
    X, Y = grid(w, h)
    img = leaf(w, h, '#f7f4ec', seed, .03, .05, .04)
    m, pw = EDGE, w - 2 * EDGE
    e = within([(m, m), (w - m, m), (w - m, m + ph), (m, m + ph)], X, Y)
    img *= (1 - .30 * np.exp(-np.clip(e, 0, 9) / .28) * (e > 0))[..., None]
    return img, small(PHOTOS, name, round(pw * PX), round(ph * PX), **PRINTS[name])


PRINTS = {'fish': dict(fade=.05, warm=.3, sat=1.02, vig=.22, grain=.026, light=1.1), 'toast': dict(fade=.07, warm=.4, sat=.92, vig=.22, grain=.03, light=1.35),
          'night': dict(date="'26 09 28", fade=.05, warm=.2, sat=1.0, vig=.18, grain=.03, light=1.7), 'cat': dict(fade=.07, warm=.3, sat=.95, vig=.2, grain=.028, light=1.6)}


def fish_print(zh):
    """an instant print of the mackerel as it was set down, a black marker along its foot"""
    w, h = 96, 116
    img, pic = instant('fish', w, h, 84, 21)
    S = Sheet(img)
    H = Scribe(221, slant=.12, rise=.13, haste=.5, loose=.03, join=.25, kana=.95)
    line(S, H, '烤魚超讚！' if zh else '焼き魚最高！', 47, 103, 14.4, marker(1.7 if zh else 1.4, dry=.26, swell=.02), 80, climb=.04)
    return img, cut(img, rounded(w, h, 0.3, 1.2), 5, .04), pic


def toast_print(zh):
    """the office's night out, labelled by whoever in the office labels things"""
    w, h = 132, 104
    img, pic = instant('toast', w, h, 72, 23)
    S = Sheet(img)
    H = Scribe(231, slant=.02, rise=.045, haste=.8, loose=.012, kana=.86, wide=.96)
    pen = ball(.85, col=(.08, .09, .22), dry=.06)
    a, b = line(S, H, '同事聚餐 11/03' if zh else '会社の飲み会 11/03', 66, 90.5, 10.6, pen, 112, climb=.0)
    way(S, [(a + 1, 97.8), ((a + b) / 2, 98.4), (b - 1, 97.4)], pen, 5, .12)
    return img, cut(img, rounded(w, h, 0.3, 1.2), 6, .04), pic


def night_print(zh):
    """the shop from across the lane, a print from the chemist's, two words in a thin brush pen"""
    w, h = 128, 96
    img, pic = instant('night', w, h, 70, 25)
    S = Sheet(img)
    H = Scribe(241, slant=.05, rise=.10, haste=.52, loose=.02, join=.35, kana=.86)
    line(S, H, '秋夜' if zh else '秋の夜', 62, 86, 13.2, brush(1.55, dry=.45), 60, climb=.02)
    return img, cut(img, box(w, h, 0.2), 7, .04), pic


def crayon(w, col, a=1.0):
    return Nib(w * K, col, 'crayon', thin=.05, dry=.3, hairs=7, soft=1.4)


def drawing(zh):
    """小晴, five: the boss, holding up a fish that's bigger than he is"""
    w, h = 128, 96
    X, Y = grid(w, h)
    img = leaf(w, h, '#fbf7ea', 31, .09, .04, .03)
    fibres(img, w, h, 31, 60, (.7, .66, .56), .16)
    S = Sheet(img)
    red, blue, brown, black = (.80, .13, .10), (.13, .30, .68), (.42, .24, .12), (.13, .11, .12)
    # the sun, out of its circle; its rays however many went round
    sun = oval(27, 18.5, 8.2, 7.8, 2, .07, 1.08)
    hatch(S, sun, crayon(2.0, (.97, .72, .08)), -.7, 1.7, 3, 1.1)
    way(S, sun, crayon(1.7, (.95, .52, .05)), 4, .5)
    for i, a in enumerate(np.linspace(.2, math.tau + .05, 9)[:-1]):
        r1 = 16 + (i * 7 % 4) * 1.1
        way(S, [(27 + 11.3 * math.cos(a), 18.5 + 10.8 * math.sin(a)), (27 + r1 * math.cos(a + .1), 18.5 + r1 * .95 * math.sin(a + .1))], crayon(1.6, (.95, .52, .05)), 10 + i, .3)
    # the fish: orange, a smile, its scales, up over his head
    body = wander([(16, 50), (22, 42.5), (34, 38.2), (46, 40.5), (55, 47), (47, 54.6), (34, 58), (22, 56), (15.6, 50.6)], 6, .9)
    tail = wander([(54, 47), (64.5, 39.4), (62.4, 47.6), (65.4, 55.4), (54.4, 48)], 8, .7)
    hatch(S, body, crayon(2.3, (.95, .47, .10)), -.55, 1.8, 5, 1.0)
    hatch(S, tail, crayon(2.1, (.95, .47, .10)), 1.1, 1.8, 6, .6)
    way(S, body, crayon(1.7, (.72, .25, .06)), 7, .5)
    way(S, tail, crayon(1.7, (.72, .25, .06)), 8, .5)
    way(S, oval(24, 47.4, 1.9, 1.8, 1, .1, 1.1, n=9), crayon(1.4, black), 9, .15)
    way(S, [(17.6, 52.6), (21, 54.6), (24.4, 53)], crayon(1.4, black), 10, .2)
    for i, (x, y) in enumerate(((33, 44), (40, 46), (34.4, 51.6), (42, 52))):
        way(S, [(x, y - 1.8), (x + 2.2, y), (x, y + 2)], crayon(1.3, (.72, .25, .06)), 12 + i, .2)
    # him: the blue cap, the glasses, the moustache, everything she knows about him
    face = oval(92, 36, 13.4, 13, 5, .05, 1.06)
    hatch(S, face, crayon(2.0, (.97, .80, .64)), .5, 2.0, 21, .6)
    way(S, face, crayon(1.6, brown), 22, .5)
    cap = wander([(78, 32), (80, 23.6), (88, 18.6), (98, 19), (105, 24.6), (106.4, 31.6), (92, 29.4), (78.4, 32.2)], 9, .6)
    hatch(S, cap, crayon(2.3, blue), -.3, 1.7, 23, .8)
    way(S, cap, crayon(1.6, (.08, .17, .45)), 24, .4)
    for i, x in enumerate((86.4, 97.8)):
        way(S, oval(x, 36.4, 4.0, 3.7, 3 + i, .08, 1.1, n=11), crayon(1.3, black), 25 + i, .25)
        way(S, [(x - .3, 36), (x + .4, 36.8)], crayon(1.7, black), 27 + i, .05)
    way(S, [(90.4, 36), (93.8, 35.8)], crayon(1.2, black), 29, .1)
    way(S, [(86.6, 42.6), (89.4, 41.4), (92, 42.8), (95, 41.2), (98, 42.6)], crayon(2.2, black), 30, .3)
    way(S, [(87, 45), (91.6, 47.4), (96.8, 44.8)], crayon(1.5, red), 31, .2)
    coat = wander([(84, 50), (100.4, 49.6), (106.8, 73), (78.6, 73.6), (83.6, 50.4)], 10, .8)
    hatch(S, coat, crayon(2.2, (.52, .66, .86)), .9, 2.3, 32, .9)
    way(S, coat, crayon(1.6, black), 33, .5)
    way(S, [(92, 50.4), (92.4, 60), (91.6, 73)], crayon(1.4, black), 34, .4)
    # his arms: one under the fish, one up for hello, every finger there
    way(S, [(84.4, 53.6), (75, 57.4), (66.8, 52.6)], crayon(1.8, brown), 35, .5)
    way(S, [(100.6, 53.4), (110, 48), (116, 36.6)], crayon(1.8, brown), 36, .5)
    for i, a in enumerate((-2.2, -1.75, -1.3, -.85, -.35)):
        way(S, [(116, 36.6), (116 + 5 * math.cos(a), 36.6 + 5 * math.sin(a))], crayon(1.2, brown), 37 + i, .15)
    for i, x in enumerate((87, 98)):
        way(S, [(x, 73.6), (x - .6 + i, 78.4), (x - 3.6 + i * 7, 79)], crayon(1.7, brown), 44 + i, .3)
    # the grass, till she was tired of it
    r = np.random.default_rng(4)
    g = []
    for i in range(20):
        x = 71 + i * 2.75
        g += [(x, 80.6 + r.random() * 1.2), (x + 1.2, 76.4 - r.random() * 2.4)]
    way(S, [(a, b) for a, b in g if a < 124], crayon(1.6, (.22, .56, .20)), 50, .3, bent=False)
    H = Scribe(251, slant=-.02, rise=-.04, haste=.95, loose=.055, kana=1.0, wide=1.0)
    if zh:
        line(S, H, '老ㄅㄢˇ加油！', 36, 76, 13.6, crayon(1.6, red), 66, climb=-.03, stray=.16, uneven=.1)
        line(S, Scribe(252, slant=.04, rise=-.03, haste=.95, loose=.05, kana=1.0), '小晴 5ㄙㄨㄟˋ', 95, 88.4, 9.6, crayon(1.25, blue), 58, climb=.02, stray=.12, uneven=.08)
    else:
        line(S, H, 'たいしょう', 32, 69, 11.6, crayon(1.8, red), 54, climb=-.03, stray=.16, uneven=.1)
        line(S, H, 'がんばって！', 37, 82.6, 11.6, crayon(1.8, red), 62, climb=-.02, stray=.16, uneven=.1)
        line(S, Scribe(252, slant=.04, rise=-.03, haste=.95, loose=.05, kana=1.0), 'はるな 5さい', 96, 88.4, 9.2, crayon(1.3, blue), 54, climb=.02, stray=.16, uneven=.1)
    # (torn off its pad: a row of holes along its top, ragged where the wire was)
    a = cut(img, box(w, h, 0.4, 3, .3), 8, .3)
    for i in range(16):
        x = 5.4 + i * 7.8
        a = np.minimum(a, ss(1.25, 1.45, np.hypot(X - x, Y - 2.6)))
        a = np.minimum(a, np.where((np.abs(X - x - .25 * math.sin(i * 5)) < .55) & (Y < 2.6) & (i % 5 != 3), 0, 1))
    return img, a


def london(zh):
    """a pale blue card and a fountain pen: Tom, who had a train to catch"""
    w, h = 112, 72
    X, Y = grid(w, h)
    img = leaf(w, h, '#d3e0ee', 41, .05, .04, .04)
    fibres(img, w, h, 41, 50, (.92, .95, 1.0), .35, 5)
    S = Sheet(img)
    pen = Nib(1.02 * K, (.07, .10, .26), 'dye', flat=.6, lean=.78, thin=.28, dry=.10, hairs=5, soft=.9, pool=.12)
    joined(S, 'Missed the last train.', 14.5, 27, 4.0, pen, seed=5, climb=.035)
    joined(S, 'Worth it!', 14.5, 45.5, 5.4, pen, seed=8, climb=.05)
    joined(S, 'Tom, London', 61, 60.4, 3.6, pen, seed=14, climb=.02)
    # what was left of it
    f = Nib(.8 * K, (.07, .10, .26), 'dye', thin=.2, dry=.08, hairs=5, soft=.9)
    way(S, [(18, 57.6), (30, 56.9), (43.5, 57.6)], f, 3, .15)
    for i in range(6):
        x, s = 23.6 + i * 3.1, 3.9 - abs(i - 1.4) * .55
        way(S, [(x + .9, 57.2 - s), (x - .1, 57.2), (x + 1, 57.2 + s)], f, 6 + i, .12)
    way(S, wander([(18.4, 57.4), (15.6, 53.8), (10.6, 56), (9, 57.8), (12, 60.4), (16, 61.2), (18.4, 57.8)], 3, .25), f, 14, .12)
    way(S, [(12.4, 56.4), (13.6, 57.6)], f, 15, .03)
    way(S, [(13.6, 56.3), (12.5, 57.7)], f, 16, .03)
    way(S, [(43.4, 57.6), (49, 53), (47.4, 57.5), (49.4, 62), (43.6, 57.8)], f, 17, .15)
    smear(img, w, h, 6, 1)
    return img, cut(img, box(w, h, 1, 5, .3), 9)


class Low:
    """a sheet as something drawn on it sees it, so many mm further down"""
    def __init__(self, S, by):
        n = round(by * K)
        self.img, self.ink, self.h, self.w = S.img[n:], S.ink[n:], S.h - n, S.w


def birthday(zh):
    """a kraft card for a boy who's six: his mother's felt pens, a white gel pen for the cream, coloured pencils for the rest"""
    w, h = 92, 92
    X, Y = grid(w, h)
    img = leaf(w, h, '#cfac78', 51, .13, .09, .03)
    fibres(img, w, h, 51, 170, (.50, .35, .18), .4, 4)
    fibres(img, w, h, 52, 90, (.95, .84, .64), .4, 4)
    S = Sheet(img)
    dark, white, pink = marker(1.15, col=(.27, .12, .08), dry=.2), Nib(1.15 * K, (.985, .975, .95), 'ink', thin=.1, dry=.16, hairs=6, soft=.9, pool=0), (.88, .33, .43)

    def pencil(col, wd=1.5):
        return Nib(wd * K, col, 'crayon', thin=.05, dry=.3, hairs=6, soft=1.3)
    H = Scribe(261, slant=.03, rise=.06, haste=.7, loose=.022, kana=.92)
    line(S, H, '生日快樂' if zh else 'お誕生日おめでとう', 40 if zh else 41, 15, 13.6 if zh else 12, marker(1.5 if zh else .95, col=(.68, .09, .14), swell=.02), 58 if zh else 68, climb=.03)
    S, at = Low(S, 3.4), S
    # the plate, the lower cake, the upper: outlines first, then coloured in, then the cream
    lower, upper = [(23, 52), (23.4, 66.4), (34, 69.6), (47, 70), (60, 68.8), (68.6, 65.8), (68.8, 51.6)], [(32.4, 38.8), (32.8, 49.6), (46, 52.6), (59, 49.4), (59.2, 38.4)]
    hatch(S, lower + [(46, 48), (23, 52)], pencil((.97, .86, .62)), -.8, 1.5, 3, .4)
    hatch(S, upper + [(46, 41.4), (32.4, 38.8)], pencil((.95, .62, .66)), .7, 1.5, 4, .4)
    way(S, oval(46, 68, 31, 6.4, 4, .02, .62, -.1), dark, 5, .25)
    way(S, lower, dark, 6, .3)
    way(S, upper, dark, 7, .3)
    way(S, oval(46, 38.6, 13.6, 3.6, 2, .03), dark, 8, .2)
    way(S, [(23, 52), (28, 49.6), (32.6, 48.8)], dark, 9, .2)
    way(S, [(59.4, 48.6), (64.4, 49.4), (68.8, 51.6)], dark, 10, .2)
    # (the cream: over each rim and down, thick, in one go)
    way(S, [(23, 52.6), (26, 57.4), (29, 53.8), (32.8, 59.6), (36.6, 55.2), (40.6, 60.4), (44.8, 56), (49, 61), (53, 55.8), (57, 59.8), (60.6, 54.6), (64.4, 58), (68.6, 52)], white, 11, .2, width=1.7 * K)
    way(S, [(32.4, 39.4), (35, 43.4), (38, 41), (41.4, 45.4), (45, 42), (48.6, 46), (52, 41.8), (55.4, 44.6), (59.2, 39)], white, 12, .2, width=1.6 * K)
    for i, x in enumerate((27, 36, 46, 56, 65)):
        way(S, oval(x, 65.6 + (1.6 if 30 < x < 60 else 0), 1.1, 1.0, i, .1, 1.2, n=8), white, 13 + i, .1)
    # (strawberries, and the 6 with its flame)
    for i, (x, y) in enumerate(((36.4, 35.4), (55.6, 35.2))):
        b = [(x - 3, y - 1.8), (x, y - 2.8), (x + 3, y - 1.6), (x + 1.8, y + 2.2), (x, y + 3.6), (x - 1.9, y + 2), (x - 3, y - 1.8)]
        hatch(S, b, pencil((.86, .14, .16), 1.4), -.6, 1.0, 20 + i, .2)
        way(S, b, ball(.75, col=(.60, .06, .08)), 22 + i, .12)
        way(S, [(x - 2, y - 3.4), (x - .6, y - 2.4), (x + .2, y - 4), (x + 1, y - 2.4), (x + 2.4, y - 3.2)], ball(.8, col=(.12, .42, .16)), 24 + i, .1)
    way(S, [(48.2, 26.6), (44.6, 29.4), (43.6, 33.6), (46, 36.4), (48.8, 34.4), (47.6, 31.4), (44.2, 33)], marker(1.7, col=(.14, .34, .70)), 26, .15)
    way(S, [(47.8, 26.2), (48.4, 24.4)], dark, 27, .05, width=.7 * K)
    way(S, [(48.4, 24.4), (46.6, 22), (48.8, 18.6), (50.2, 22), (48.6, 24.4)], marker(1.0, col=(.93, .45, .08)), 28, .1)
    S = at
    line(S, Scribe(262, slant=.06, rise=.05, haste=.68, loose=.02), '小翔 6歲' if zh else 'しょう 6さい', 36, 83, 9.0, dark, 50, climb=.02)
    line(S, Scribe(263, slant=.10, rise=.03, haste=.7), '2026.10', 72, 84.6, 6.0, marker(.95, col=(.27, .12, .08)), climb=.02)
    for i, (x, y, c) in enumerate(((13, 37, pink), (79, 34, (.95, .74, .16)), (80, 58, (.24, .54, .78)), (14.5, 60, (.33, .62, .36)))):
        star(S, x, y, 3.1, marker(1.1, col=c), 60 + i) if i % 2 else way(S, oval(x, y, 1.7, 1.6, i, .12, 1.1, n=9), marker(1.2, col=c), 60 + i, .1)
    return img, cut(img, box(w, h, 1, 6, .35), 10)


def slip(zh):
    """a till slip off the shop's own printer, its foot torn on the cutter, its first line ringed by somebody with a red marker and no doubts"""
    w, h = 72, 86
    X, Y = grid(w, h)
    img = leaf(w, h, '#f1f0ea', 61, .025, .03, .05)
    # (a roll's curl still in it, and across)
    img *= (1 + .05 * np.cos((Y - 20) / 13) - .10 * np.exp(-((Y - 48.6) / .5) ** 2) + .06 * np.exp(-((Y - 47.4) / .6) ** 2))[..., None]
    t = mask('slip' if zh else 'slipJa', w, h)
    # (a thermal head: grey rather than black, a dot or two of it dead)
    dead = 1 - .55 * np.exp(-((X - 51.3) / .22) ** 2) - .35 * np.exp(-((X - 23.8) / .18) ** 2)
    mix(img, hexc('#3c3c46'), np.clip(t * .88 * dead * (.86 + .2 * noise(X * 4, Y * 4, 5)), 0, 1))
    S = Sheet(img)
    ring(S, 36, 37.2, 32.0, 6.6, marker(1.7, col=RED, dry=.3), seed=4, off=.04, turn=1.10, start=-2.5, tilt=-.03)
    line(S, Scribe(271, slant=.12, rise=.12, haste=.5, loose=.03, join=.2), '必點！' if zh else '必食！', 40, 72.6, 14, marker(1.8, col=RED, dry=.3, swell=.02), 54, climb=.08)
    P = [(2, 2), (70, 2)]
    n = 17
    P += [(70 - 68 * i / n, 82.6 + (1.7 if i % 2 else 0)) for i in range(n + 1)]
    return img, cut(img, P, 11, .05)


def stamps(zh):
    """阿翔's stamp card, three short of a rice ball: every stamp pressed on another evening"""
    w, h = 100, 60
    X, Y = grid(w, h)
    img = leaf(w, h, '#f4ead3', 71, .05, .04, .03)
    pr = mask('stamps' if zh else 'stampsJa', w, h)
    e = within(rounded(w, h, 3.4, 3), X, Y)
    pr = np.maximum(pr, ss(.42, .22, np.abs(e)))
    at = [(14.5 + 17.7 * (k % 5), 26.6 + 15.6 * (k // 5)) for k in range(10)]
    for x, y in at:
        q = np.hypot(X - x, Y - y)
        pr = np.maximum(pr, .75 * ss(.34, .14, np.abs(q - 6.7)))
    mix(img, hexc('#9a3a2a'), pr * .86 * (.88 + .16 * noise(X * 2, Y * 2, 3)))
    r = np.random.default_rng(12)
    for k, (x, y) in enumerate(at[:7]):
        cx, cy, t, s = x + (r.random() - .5) * 2.6, y + (r.random() - .5) * 2.4, (r.random() - .5) * .9, 6.4
        u, v = ((X - cx) * math.cos(t) + (Y - cy) * math.sin(t)) / s, (-(X - cx) * math.sin(t) + (Y - cy) * math.cos(t)) / s
        d = np.hypot(u, v)
        # (a fish cut out of a round of rubber, in its ring)
        half = .30 * np.sqrt(np.clip((u + .68) / .3, 0, 1)) * np.sqrt(np.clip((.42 - u) / .8, 0, 1)) * 1.25
        body = ss(.05, -.03, np.abs(v) - half) * (u > -.68) * (u < .42)
        tail = ss(.05, -.03, np.abs(v) - (.04 + (u - .3) * .72)) * (u > .3) * (u < .66)
        gone = np.maximum(body, tail)
        gone = gone * (1 - ss(.075, .05, np.hypot(u + .46, v + .05))) * (1 - .9 * ss(.05, .02, np.abs(np.hypot(u + .62, v) - .36)) * (np.abs(v) < .22))
        ink = ss(1.0, .96, d) * (1 - gone) * (1 - ss(.80, .83, d) * ss(.91, .88, d))
        # (each leant its own way: heavy on one side, starved on the other)
        g = r.random() * math.tau
        press = .84 + .36 * (u * math.cos(g) + v * math.sin(g)) - .1 * r.random()
        ink = ink * np.clip(press, .12, 1) * ss(.10, .40, .55 * fbm(X * .9, Y * .9, 80 + k) + .4 * press)
        mix(img, hexc('#c42a1e'), np.clip(ink * .92, 0, 1))
    S = Sheet(img)
    line(S, Scribe(281, slant=.12, rise=.09, haste=.55, join=.5), '阿翔', 81, 11.4, 8.6, ball(.85, col=(.09, .13, .40)), climb=.03)
    smear(img, w, h, 9, 2, a=.13)
    return img, cut(img, rounded(w, h, 1, 3.2), 12, .05)


def heading(zh):
    """the board's name: the boss's own big brush on a strip of paper, two bits of tape, his seal"""
    w, h = 230, 44
    X, Y = grid(w, h)
    img = paper(w, h, 81, base='#f6ecd6', old=.35)
    S = Sheet(img)
    H = Scribe(291, slant=.05, rise=.10, haste=.46, loose=.025, join=.18)
    for i, c in enumerate('留言板' if zh else '伝言板'):
        H.write(S, c, (76 + 36 * i) * K, (22.8 - .7 * i) * K, (32 if i != 1 else 28.5) * K, brush(4.2, dry=.5, hairs=17), load=1.0 - .1 * i)
    seal(img, '火鉢', 178, 26, 13.5, 5)
    # (its two ends torn along a ruler)
    a = cut(img, [(4, 2.4), (226, 2), (225.4, 41.6), (4.6, 42)], 13, .3)
    for sd, x in ((1, 4.4), (-1, 225.8)):
        a = np.minimum(a, ss(-.12, .12, (X - x) * sd + 1.0 * (noise(Y * .7, Y * 0 + x, 7) - .5) + .5 * (noise(Y * 2.6, Y * 0 + x, 8) - .5)))
    a = tape(S, a, 9.6, 8.6, 25, 10, -.46, '#efaebf', 5, False)
    a = tape(S, a, 220, 8.4, 25, 10, .5, '#9fd4bc', 6, True)
    return img, a


def cat_print(zh):
    """the stray that sits on the step at half past four"""
    w, h = 84, 100
    img, pic = instant('cat', w, h, 70, 27)
    S = Sheet(img)
    pen = marker(1.15, col=(.16, .13, .30), dry=.15)
    H = Scribe(301, slant=-.03, rise=.02, haste=.78, loose=.022, kana=.94, wide=.98)
    line(S, H, '常客（貓）' if zh else '常連さん（猫）', 36, 88.6, 11.4, pen, 56, climb=.03)
    # (a paw by it)
    way(S, oval(72.4, 90.6, 3.0, 2.5, 2, .06, 1.08), pen, 5, .1)
    for i, (dx, dy) in enumerate(((-3.7, -3.2), (-1.4, -5.2), (1.5, -5.2), (3.7, -3.0))):
        way(S, oval(72.4 + dx, 90.6 + dy, .95, 1.2, i, .1, 1.1, n=8), pen, 6 + i, .05)
    return img, cut(img, rounded(w, h, 0.3, 1.2), 15, .04), pic


def lost(zh):
    """the counter's own list on the back of a delivery note: one thing's been called for since"""
    w, h = 96, 70
    X, Y = grid(w, h)
    img = leaf(w, h, '#f3f2ec', 91, .05, .05, .04)
    # (the printed side showing through from behind, faint)
    for y in (22.5, 33, 43.5, 54):
        img *= (1 - .035 * np.exp(-((Y - y) / .3) ** 2) * (X > 10) * (X < 88))[..., None]
    img *= (1 - .07 * np.exp(-((X - 48.4) / .45) ** 2) + .05 * np.exp(-((X - 47.2) / .5) ** 2))[..., None]
    S = Sheet(img)
    H = Scribe(311, slant=.06, rise=.08, haste=.6, loose=.03, join=.1, kana=.9)
    line(S, H, '失物招領' if zh else '落とし物', 48, 13.6, 12.4, marker(2.1, col=RED, dry=.3), 62, climb=.02)
    pen = ball(.95, col=(.07, .08, .13), dry=.1)
    N = Scribe(312, slant=.08, rise=.09, haste=.6, loose=.026, join=.2, kana=.9)
    a, b = line(S, N, '黑色雨傘' if zh else '黒い傘', 0, 31.5, 9.0, pen, 40, left=12, climb=.02)
    line(S, N, '左手手套' if zh else '左手の手袋', 0, 46.5, 9.0, pen, 42, left=12, climb=.01)
    line(S, N, '請洽櫃台' if zh else 'レジまで', 30, 60.4, 8.6, pen, 60, climb=.02)
    # an umbrella, hung up by its handle
    d = ball(.8, col=(.07, .08, .13), dry=.08)
    way(S, [(66.2, 24.4), (65.4, 21.8), (62.8, 21.2), (61.4, 23), (61.4, 26.4)], d, 5, .06)
    way(S, [(59.4, 26.2), (63.6, 26.4), (64.6, 31), (63.4, 36.2), (61.5, 41), (59.4, 36), (58.4, 30.6), (59.3, 26.3)], d, 6, .1)
    way(S, [(61.4, 40.8), (61.5, 43.4)], d, 7, .02)
    way(S, [(60.6, 26.6), (60.2, 31.6), (61.2, 39)], d, 8, .06)
    way(S, [(62.4, 26.8), (62.6, 31.4), (61.8, 38.4)], d, 9, .06)
    way(S, [(58.2, 31.8), (61.6, 33), (64.7, 32)], d, 10, .05)
    # (called for: struck out, and by whom it was given back)
    way(S, [(a - 1.4, 32.6), ((a + b) / 2, 31.2), (b + 2, 30.2)], marker(1.3, col=(.10, .22, .56)), 9, .25, v=.9)
    if zh:
        line(S, Scribe(313, slant=.12, rise=.10, haste=.5, join=.3), '領回', 78, 30.4, 10.4, marker(1.5, col=(.10, .22, .56)), climb=.05)
    else:
        line(S, Scribe(313, slant=.05, rise=.06, haste=.6, join=.1), '済', 78, 30.4, 10.4, marker(1.5, col=(.10, .22, .56)))
        ring(S, 78, 30.4, 7.4, 7.0, marker(1.4, col=(.10, .22, .56)), seed=6)
    # the glove: a left one, its cuff ribbed
    way(S, wander([(75.4, 56.6), (75, 50), (72.8, 47.4), (73.2, 45.6), (75, 46.2), (76.6, 48.4), (76.2, 42), (77.3, 40.8), (78.4, 42), (78.8, 46.4), (79.2, 40.2), (80.4, 39.2), (81.5, 40.4), (81.6, 46.4),
                   (82.6, 40.8), (83.8, 40.2), (84.6, 41.6), (84.2, 47), (85.8, 43.4), (87, 43.4), (87.3, 45), (85.6, 50.6), (85.2, 56.4)], 4, .18), d, 11, .1)
    way(S, [(74.8, 56.6), (80.2, 57.4), (85.8, 56.4), (85.6, 60.4), (80.2, 61.2), (75.2, 60.5), (74.8, 56.8)], d, 12, .1)
    for i, x in enumerate((77.2, 79.4, 81.6, 83.7)):
        way(S, [(x, 57.6), (x + .1, 60.6)], d, 13 + i, .06)
    P = box(w, h, 1, 8, .4)
    a = cut(img, P, 16, .12)
    # (torn off across its foot)
    lim = 67.6 + 1.6 * (fbm(X * .07, Y * 0, 5) - .5) + .9 * (noise(X * .9, Y * 0, 6) - .5)
    mix(img, hexc('#fdfcf8'), .8 * ss(lim - 1.5, lim - .5, Y))
    return img, np.minimum(a, ss(lim + .1, lim - .1, Y))


def motto(zh):
    """a leaf off a green memo pad in the servers' hand, and the count they're keeping"""
    w, h = 104, 64
    X, Y = grid(w, h)
    img = leaf(w, h, '#dcebcd', 101, .04, .03, .05)
    for k in range(6):
        y = 16.4 + k * 8.6
        mix(img, hexc('#6fa873'), .5 * np.exp(-((Y - y) / .16) ** 2) * (X > 5) * (X < 99))
    mix(img, hexc('#c8dcb6'), .75 * ss(4.6, 4.2, Y))
    S = Sheet(img)
    pen = ball(1.0, col=(.06, .22, .17), dry=.08)
    H = Scribe(321, slant=.02, rise=.035, haste=.72, loose=.02, kana=.93)
    a, b = line(S, H, '老闆語錄' if zh else '大将の名言', 0, 12, 8.4, pen, 42, left=8, climb=.0)
    line(S, Scribe(322, slant=.03, rise=.05, haste=.66, loose=.026, join=.08, kana=.94), '「魚只翻一次！」' if zh else '「魚は一度しか返すな！」', 52, 29.8, 12.4 if zh else 11.6, marker(1.45 if zh else 1.1, col=(.07, .11, .13), dry=.18, swell=.02), 92, climb=.01)
    line(S, H, '員工一同' if zh else 'スタッフ一同', 79, 45.6, 7.6, pen, 40, climb=.0)
    red = ball(1.05, col=(.74, .10, .12), dry=.08)
    line(S, Scribe(323, slant=.10, rise=.06, haste=.6, loose=.03, join=.1), '今天：正正丅' if zh else '今日：正正丅', 0, 56.4, 8.8, red, 60, left=9, climb=.01, gap=1.02)
    return img, cut(img, box(w, h, 1, 9, .25), 17)


def fortune(zh):
    """a fortune drawn at the shrine up the hill, folded to be tied to a branch and brought here instead"""
    w, h = 40, 110
    X, Y = grid(w, h)
    img = paper(w, h, 111, base='#f7f1e2', old=.25)
    t = mask('fortune' if zh else 'fortuneJa', w, h)
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    rule = np.maximum(ss(.45, .25, np.abs(e - 3.6)), .8 * ss(.22, .10, np.abs(e - 4.7)))
    red = np.maximum(rule, t * (Y < 63))
    body = .9 * (.8 + .24 * noise(X * 2.2, Y * 2.2, 4)) * ss(.12, .34, fbm(X * .7, Y * .7, 6))
    mix(img, hexc('#b32c20'), np.clip(red * body, 0, 1))
    mix(img, hexc('#2a2626'), np.clip(t * (Y >= 63) * body, 0, 1))
    # (its folds: over and over into a strip, each a ridge or a valley)
    for i, y in enumerate((14.4, 27.6, 41, 54.2, 67.8, 81, 94.6)):
        s = 1 if i % 2 else -1
        d = Y - y - .25 * np.sin(X * .2 + i)
        img *= (1 - .15 * np.exp(-(d / .28) ** 2) + s * .06 * np.exp(-np.abs(d) / 2.4) * np.sign(d))[..., None]
    return img, cut(img, box(w, h, .5, 10, .3), 18, .12)


def wanted(zh):
    """a page off a squared pad: a position vacant, and one applicant's already signed for it"""
    w, h = 92, 72
    X, Y = grid(w, h)
    img = leaf(w, h, '#f6f1df', 121, .05, .04, .04)
    q = np.minimum(np.abs((X - 3) % 4.6 - 2.3), np.abs((Y - 3) % 4.6 - 2.3))
    mix(img, hexc('#8fb2cf'), .42 * ss(.20, .08, q))
    S = Sheet(img)
    fat = marker(1.45, col=(.10, .09, .11), dry=.24, swell=.02)
    H = Scribe(331, slant=.07, rise=.10, haste=.56, loose=.03, join=.1, kana=.94)
    line(S, H, '誠徵 試吃員' if zh else '試食係 募集中', 40, 17, 13.4, fat, 72, climb=.03)
    line(S, H, '※限貓' if zh else '※ネコに限る', 68 if zh else 64, 33.6, 10, marker(1.2, col=RED, swell=.02), 42, climb=.03)
    line(S, H, '待遇：魚' if zh else '報酬：魚', 64, 46.4, 8.8, marker(1.05, col=(.10, .09, .11), swell=.02), 40, climb=.02)
    # the cat: one line round it, the ears as they came
    pen = marker(1.35, col=(.10, .09, .11), dry=.2)
    way(S, wander([(10.6, 47), (9.4, 40), (10, 29.6), (16.6, 34.4), (24, 33.6), (31.4, 28.6), (32.6, 38.4), (34.2, 46), (30.4, 53.6), (21.6, 56.4), (13.4, 53.4), (10.2, 46.2)], 3, .3), pen, 5, .22)
    for i, (x, y) in enumerate(((16.2, 43.2), (27, 42.6))):
        way(S, [(x - 1.8, y - .2), (x, y - 1.8), (x + 2, y)], pen, 7 + i, .08)
    way(S, [(20.6, 46.4), (22, 47.4), (23.2, 46.2)], pen, 9, .05)
    way(S, [(18.4, 49.6), (20.4, 50.4), (21.9, 48.2), (23.6, 50.2), (25.8, 49.2)], pen, 10, .08)
    for i, (x0, y0, x1, y1) in enumerate(((13.4, 46.6, 4.6, 45.2), (13.6, 48.8, 5, 50.2), (30.6, 45.8, 39, 43.4), (30.8, 48, 39.6, 48.4))):
        way(S, [(x0, y0), ((x0 + x1) / 2, (y0 + y1) / 2 - .5), (x1, y1)], pen, 11 + i, .1, width=.95 * K)
    # what it has its eye on
    sign(S, [([(4, 0), (26, -13, .25), (56, 9, .3)], .6), ([(4, 0), (28, 12, -.25), (57, -11, -.3)], .6), ([(12, -2), (13, -1)], .8)], 47, 59.6, .42, marker(1.3, col=(.12, .30, .52)), seed=9)
    # its signature: a paw in the stamp pad
    ink = np.zeros(X.shape, np.float32)
    for x, y, rx, ry, t in ((82, 62.2, 4.6, 3.7, .15), (76.6, 56.6, 1.75, 2.3, -.5), (80.3, 53.8, 1.8, 2.45, -.12), (84.5, 54.2, 1.8, 2.4, .25), (87.6, 57.6, 1.6, 2.2, .6)):
        u, v = (X - x) * math.cos(t) + (Y - y) * math.sin(t), -(X - x) * math.sin(t) + (Y - y) * math.cos(t)
        d = np.hypot(u / rx, v / ry) + .22 * (fbm(X * .5, Y * .5, 31) - .5)
        ink = np.maximum(ink, ss(1.05, .92, d) * (.72 + .36 * ss(.5, 1, d)))
    ink *= ss(.18, .5, .5 * fbm(X * 1.1, Y * 1.1, 33) + .4) * (.8 + .25 * noise(X * 3, Y * 3, 34))
    mix(img, hexc('#2b2f4c'), np.clip(ink * .9, 0, 1))
    smear(img, w, h, 15, 1)
    # (its top torn out of the binding)
    a = cut(img, box(w, h, 1, 12, .3), 19, .12)
    lim = 1.8 + 1.4 * (fbm(X * .09, Y * 0, 15) - .5) + .8 * (noise(X * 1.1, Y * 0, 16) - .5)
    mix(img, hexc('#fdfbf2'), .7 * ss(lim + 1.2, lim + .3, Y))
    return img, np.minimum(a, ss(lim - .1, lim + .1, Y))


# in CORK_NOTES' order, each with its place's size (mm: decor/wallPhotos.ts's WALL_SIGNS.notes) and where on the sheet it goes (pixels: decor/wallPics.ts's NOTES says the same)
NOTES = [('thanks', thanks, 100, 86, (243, 426)), ('boss', handsome, 90, 80, (0, 604)), ('fish', fish_print, 96, 116, (496, 506)), ('toast', toast_print, 132, 104, (556, 0)),
         ('night', night_print, 128, 96, (233, 0)), ('crayon', drawing, 128, 96, (516, 263)), ('english', london, 112, 72, (233, 243)), ('bday', birthday, 92, 92, (0, 0)),
         ('saba', slip, 72, 86, (839, 278)), ('stamps', stamps, 100, 60, (739, 759)), ('title', heading, 230, 44, (0, 807)), ('cat', cat_print, 84, 100, (739, 506)),
         ('lost', lost, 96, 70, (0, 426)), ('motto', motto, 104, 64, (228, 644)), ('omikuji', fortune, 40, 110, (889, 0)), ('wanted', wanted, 92, 72, (0, 233))]
SHEET = (1024, 920)


def sized(a, w, h, filt='lanczos3'):
    import OpenImageIO as oiio
    a = a if a.ndim == 3 else a[..., None]
    b = oiio.ImageBuf(oiio.ImageSpec(a.shape[1], a.shape[0], a.shape[2], oiio.FLOAT))
    b.set_pixels(oiio.ROI(0, a.shape[1], 0, a.shape[0], 0, 1, 0, a.shape[2]), np.ascontiguousarray(a, np.float32))
    return oiio.ImageBufAlgo.resize(b, filtername=filt, roi=oiio.ROI(0, w, 0, h, 0, 1, 0, a.shape[2])).get_pixels(oiio.FLOAT).reshape(h, w, a.shape[2])


def brought(img, a, w, h):
    """a note brought down to the size it's served at, in light (not in its sRGB numbers), a touch crisper; its cover beside it"""
    c = np.clip(sized(np.clip(img, 0, 1) ** 2.2, w, h), 0, 1) ** (1 / 2.2)
    soft = (np.roll(c, 1, 0) + np.roll(c, -1, 0) + np.roll(c, 1, 1) + np.roll(c, -1, 1)) / 4
    return np.dstack([np.clip(c + .3 * (c - soft), 0, 1), np.clip(sized(a, w, h, 'triangle')[..., 0], 0, 1)]).astype(np.float32)


def save(path, sheet, quality):
    """a sheet with what's see-through in it: a paper's colour goes on past its edge (no dark rim round it at a distance)"""
    import OpenImageIO as oiio
    h, w = sheet.shape[:2]
    spec = oiio.ImageSpec(w, h, 4, oiio.UINT8)
    spec.attribute('Compression', 'webp:%d' % quality)
    spec.attribute('oiio:UnassociatedAlpha', 1)
    b = oiio.ImageBuf(spec)
    b.set_pixels(oiio.ROI(0, w, 0, h, 0, 1, 0, 4), np.ascontiguousarray(np.clip(sheet, 0, 1), np.float32))
    if not b.write(path):
        raise SystemExit(b.geterror())
    print(os.path.basename(path), w, 'x', h, '%.0f KB' % (os.path.getsize(path) / 1024))


def main(project, work, photos, fresh, tongues):
    from wallhand import write_png
    global WORK, PHOTOS
    WORK, PHOTOS = work, photos
    kept = os.path.join(work, 'notes')
    os.makedirs(kept, exist_ok=True)
    for zh in tongues:
        sheet, used = np.zeros((SHEET[1], SHEET[0], 4), np.float32), np.zeros((SHEET[1], SHEET[0]), bool)
        sheet[..., :3] = .5
        for name, f, w, h, (x, y) in NOTES:
            p, W, H = os.path.join(kept, name + ('' if zh else '-ja')), int(w * PX), int(h * PX)
            if name in fresh or 'all' in fresh or not os.path.exists(p + '.npy'):
                img, a, *pic = f(zh)
                assert img.shape[:2] == (h * K, w * K), (name, img.shape)
                n = brought(img, a, W, H)
                for q in pic:
                    m = round(EDGE * PX)
                    n[m:m + q.shape[0], m:m + q.shape[1], :3] = q
                np.save(p + '.npy', n)
                # (to look at: over the cork's colour)
                write_png(p + '.png', n[..., :3] * n[..., 3:] + hexc('#b98a55') * (1 - n[..., 3:]))
            n = np.load(p + '.npy')
            assert n.shape == (H, W, 4) and not used[y:y + H, x:x + W].any() and y + H <= SHEET[1] and x + W <= SHEET[0], (name, n.shape)
            used[y:y + H, x:x + W] = True
            sheet[y:y + H, x:x + W] = n
            if zh:
                print('  [%d, %d, %d, %d], // %s' % (x, y, W, H, name))
        save(os.path.join(project, 'public', 'textures', 'wall', 'notes.webp' if zh else 'notesJa.webp'), sheet, 90)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',') if len(sys.argv) > 4 else [], [t == 'zh' for t in (sys.argv[5] if len(sys.argv) > 5 else 'zh,ja').split(',')])
