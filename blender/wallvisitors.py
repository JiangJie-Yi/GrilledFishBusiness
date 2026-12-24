"""What else the shop's visitors have left on the wall by the way in (item 1925, the owner's 「簽名牆還有不少AI感，再調整一下，再豐富一些無訪」): each of a kind of its own,
as such a wall gathers them over the years, not another card in the same hand: a wrestler's palm in vermilion, a rubbing of the sea bream the owner landed, a
ball player's felt pen and number, a cartoonist's quick portrait of the owner, a page of a magazine laminated, a food programme's sticker, a beer mat a
visitor from Napoli wrote on, a full-house envelope. All made up. One sheet, public/textures/wall/visitors.webp (decor/wallPics.ts's VISITORS says where each
is), two pixels a millimetre, painted at six and brought down. Its writing's blender/wallflow.py's; the printed type is set by scripts/wall-print.ps1
(<work>/print-*.png), the page's two photographs are blender/wallphotos.py's (<photos>/raw_night.png, raw_fish.png).

    "<Blender>/5.2/python/bin/python.exe" blender/wallvisitors.py <project> <work folder> <photos folder> [pieces to paint again, or all]
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wallflow import BLACK, Nib, Scribe, ball, brush, marker, ring, sign, swing  # noqa: E402
from wallhand import Sheet, fbm, noise, ss  # noqa: E402
from wallpieces import FISH, K, down, edged, fibres, film, gold, grid, hexc, mix, paper, read, save_webp, seal, smoked  # noqa: E402

WORK = PHOTOS = ''


def aimed(P, x, y):
    """how far each point of (x, y) is from the line through P, and how far along it (0..1)"""
    d, s = np.full(x.shape, 99.0, np.float32), np.zeros(x.shape, np.float32)
    n = len(P) - 1
    for i, ((ax, ay), (bx, by)) in enumerate(zip(P[:-1], P[1:])):
        ex, ey = bx - ax, by - ay
        t = np.clip(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey + 1e-9), 0, 1)
        q = np.hypot(x - ax - t * ex, y - ay - t * ey)
        m = q < d
        d[m], s[m] = q[m], ((i + t) / n)[m]
    return d, s


def eased(P, n=60, times=12):
    """a line through a few points, its corners eased"""
    P = np.array(P, float)
    u = np.linspace(0, 1, n)
    q = np.stack([np.interp(u, np.linspace(0, 1, len(P)), P[:, j]) for j in (0, 1)], 1)
    for _ in range(times):
        q[1:-1] = (q[:-2] + q[2:] + 2 * q[1:-1]) / 4
    return q


def within(P, x, y):
    """the signed distance to a closed outline: negative inside it"""
    P = np.array(P, float)
    d, _ = aimed(np.vstack([P, P[:1]]), x, y)
    inside = np.zeros(x.shape, bool)
    for (ax, ay), (bx, by) in zip(P, np.roll(P, -1, 0)):
        if ay != by:
            inside ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
    return np.where(inside, -d, d)


def rounded(P, times=3):
    """a closed outline with its corners cut off, three times over"""
    P = np.array(P, float)
    for _ in range(times):
        Q = np.roll(P, -1, 0)
        P = np.stack([P * .75 + Q * .25, P * .25 + Q * .75], 1).reshape(-1, 2)
    return P


# ---- the wrestler's palm
PALM = [(-37, 86), (-28, 94), (-17, 96), (-5, 98), (6, 97), (17, 95), (28, 91), (37, 84), (43, 74), (44, 58), (42, 40), (36, 22), (26, 7), (12, -2), (-8, -3), (-24, 1), (-38, 11), (-45, 25), (-45, 40), (-41, 54), (-40, 70)]
FINGERS = [((-27.5, 97.5), (-36, 150), 10.6, 8.9, (.36, .66)), ((-5.2, 101), (-7, 163), 11.0, 9.3, (.36, .66)), ((16.8, 98), (23, 153), 10.4, 8.7, (.37, .67)), ((36.5, 87), (50.5, 126), 9.0, 7.5, (.38, .67)),
           ((-47.5, 47), (-74, 85), 12.6, 10.4, (.47,))]


def tegata():
    """鯖ノ海, a wrestler from the stable up the road: his right palm in vermilion, his name down beside it with a full brush"""
    w, h = 190, 214
    img = paper(w, h, 101, base='#f2ead8', old=.6)
    X, Y = grid(w, h)
    # the hand's own frame: x across it, y up from the wrist, a little turned
    cx, cy, t, k = 124, 199, math.radians(4), .97
    x, y = ((X - cx) * math.cos(t) + (Y - cy) * math.sin(t)) / k, ((X - cx) * math.sin(t) - (Y - cy) * math.cos(t)) / k
    rough = 1.5 * (fbm(X * .13, Y * .13, 5) - .5) + .9 * (noise(X * .7, Y * .7, 6) - .5)
    F = within(rounded(PALM), x, y)
    cut = np.ones(X.shape, np.float32)

    def bare(P, wd, a=1.0, thin=True):
        """a crease: the paper bare along it, drawn out to nothing at its ends"""
        nonlocal cut
        d, s = aimed(eased(P), x, y)
        r = wd * (.35 + .65 * np.clip(np.sin(s * math.pi), 0, 1) ** .6 if thin else 1) + .5 * (noise(X * .8, Y * .8, 11) - .5)
        cut = cut * (1 - a * ss(r + .35, r - .35, d))
    for (ax, ay), (bx, by), r0, r1, cuts in FINGERS:
        L = math.hypot(bx - ax, by - ay)
        ux, uy = (bx - ax) / L, (by - ay) / L
        p, q = (x - ax) * ux + (y - ay) * uy, -(x - ax) * uy + (y - ay) * ux
        s = np.clip(p / L, 0, 1)
        r = r0 + (r1 - r0) * s
        # (each of its lengths a little barrelled, narrowest at its joints)
        for c in cuts:
            r = r - .8 * np.exp(-((s - c) / .07) ** 2)
        side = np.where(p > L, np.hypot(p - L, q), np.abs(q)) - r
        # (its root cut square across, the corners rounded)
        a, b = side + 6.5, 5.6 - p + .035 * q * q
        F = np.minimum(F, np.where((a > 0) & (b > 0), np.hypot(a, b), np.maximum(a, b)) - 6.5)
        for i, c in enumerate(cuts):
            for off, wd in ((0, .85), (2.3, .5)) if i == 0 and len(cuts) > 1 else ((0, .8),):
                m, rr = c * L + off, r0 + 2
                bare([(ax + ux * (m + g) - uy * f * rr, ay + uy * (m + g) + ux * f * rr) for f, g in ((-1, .9), (-.4, -.3), (.4, -.4), (1, .8))], wd, thin=False)
    # its lines: the heart's, the head's, the life's, the small ones between
    bare([(46, 62), (30, 60), (8, 66), (-10, 77), (-16, 92)], 1.0)
    bare([(-44, 63), (-22, 62), (6, 54), (32, 38)], .95)
    bare([(-44, 66), (-22, 61), (-6, 44), (-5, 22), (-12, 2)], 1.15)
    for P in ([(19, 60), (23, 42), (25, 24)], [(-34, 48), (-20, 32), (-15, 14)], [(42, 50), (24, 42)], [(5, 42), (13, 28), (12, 10)], [(-38, 34), (-26, 22)], [(-14, 86), (0, 82), (14, 84)], [(30, 74), (40, 72)], [(-30, 80), (-22, 74)]):
        bare(P, .5, .75)
    cov = ss(.8, -.6, F + rough) * cut
    # the paste: thick where the pads bear, thin in the palm's hollow and along the fingers' sides, lifted off the skin in grains
    pads = np.zeros(X.shape, np.float32)
    for ax, ay, r in ((-28, 82, 15), (-6, 85, 15), (15, 83, 14), (34, 73, 13), (28, 30, 24), (-28, 28, 22)):
        pads = np.maximum(pads, np.exp(-(((x - ax) ** 2 + (y - ay) ** 2) / (r * r))))
    hollow = np.exp(-(((x + 1) / 20) ** 2 + ((y - 50) / 17) ** 2))
    grain = fbm(X * .55, Y * .55, 21, 3)
    lines_ = np.sin((np.hypot(x * 1.1 + 3, y - 58) + 6 * fbm(X * .035, Y * .035, 31)) * 3.4)
    body = .84 + .12 * pads + .7 * (grain - .5) + .05 * lines_ - .40 * hollow * (.4 + 1.2 * fbm(X * .12, Y * .12, 8)) - .16 * ss(-5, 0, F) * (.2 + 1.4 * fbm(X * .2, Y * .2, 33))
    bald = ss(.56, .84, fbm(X * .15, Y * .15, 41, 5) + .34 * (noise(X * 1.5, Y * 1.5, 42) - .5) + .14 * hollow - .10 * pads)
    a = np.clip(cov * body * (1 - .85 * bald), 0, .97)
    mix(img, hexc('#c2351c'), a)
    mix(img, hexc('#861a10'), np.clip(cov * (1 - bald) * .40 * pads * ss(.42, .72, grain), 0, 1))
    S = Sheet(img)
    Scribe(41, haste=.5, join=.25, slant=.05, rise=.08, loose=.02).write(S, '鯖ノ海', 32 * K, 36 * K, 41 * K, brush(6.2, dry=.5), vertical=True, gap=.92, drift=.05)
    Scribe(42, haste=.55, join=.3).write(S, '炭火部屋', 60 * K, 17 * K, 9.4 * K, brush(1.35, dry=.25), vertical=True)
    seal(img, '海', 31, 192, 13, 6)
    smoked(img, w, h, 7, .9)
    edged(img, w, h, 31, 3.0)
    return img


# ---- the sea bream's rubbing
ALONG = [0, .02, .06, .12, .2, .3, .42, .56, .72, .86, .95, 1.0]
BACK, BELLY = [.02, .2, .46, .72, .92, 1.0, .97, .82, .54, .3, .2, .19], [.02, .12, .27, .43, .57, .68, .72, .66, .44, .26, .2, .19]


def gyotaku():
    """the sea bream the owner landed at Keelung, inked and rubbed on a strip of paper the day he did, its length and the day down the side"""
    w, h = 300, 130
    img = paper(w, h, 131, base='#ece7da', old=.35)
    X, Y = grid(w, h)
    ox, oy, L, HD, t = 26, 68, 172, 41, math.radians(-3)
    dx, dy = X - ox, Y - oy
    p, q = dx * math.cos(t) + dy * math.sin(t), -dx * math.sin(t) + dy * math.cos(t)
    a = p / L
    half = np.where(q < 0, np.interp(a, ALONG, BACK), np.interp(a, ALONG, BELLY)) * HD
    b = q / np.maximum(half, .3)
    ab = np.abs(b)
    wob = .11 * (fbm(X * .16, Y * .16, 4) - .5) + .06 * (noise(X * .9, Y * .9, 5) - .5)
    body = ss(1.03, .97, ab + wob) * (a > 0) * (a < 1)
    # the ink dabbed on: heavy along the back and the head, gone thin and patchy over the belly; the paper pressed on by hand, lost where the fish falls away
    dab = fbm(X * .045, Y * .06, 9, 4)
    ink_ = np.clip(1.02 - .34 * ss(-.4, .8, b) - .42 * ab ** 5 + 1.5 * (dab - .5), .08, 1.12)
    cloth = .80 + .30 * (noise(X * 1.7, Y * 1.7, 12) - .3) * .7 + .24 * (noise(X * .4, Y * 2.4, 13) - .5)
    # scales, row over row toward the tail: each prints dark, its free edge a bare line; over the belly only that edge's own shadow
    sx, sy = 4.7 - 1.3 * a, 3.9 - 1.0 * a
    row = np.floor(q / sy + 60)
    cell = np.zeros(X.shape, np.float32)
    seam = np.zeros(X.shape, np.float32)
    for dr in (-1, 0, 1):
        r_ = row + dr
        cy_ = (r_ - 60 + .5) * sy
        off = (r_ % 2) * .5
        cxi = np.floor(p / sx - off)
        for dc in (-1, 0, 1):
            cx_ = (cxi + dc + off + .5) * sx
            d = np.hypot((p - cx_) / (sx * .62), (q - cy_) / (sy * .66))
            jit = .38 + 1.1 * noise((cxi + dc) * 1.7 + 3, r_ * 1.7, 77)
            cell = np.maximum(cell, ss(1.0, .35, d) * jit)
            seam = np.maximum(seam, np.exp(-((d - .95) / .15) ** 2) * (p > cx_ - .4))
    dark = np.clip(cell * 1.05 * (1 - .82 * seam), 0, 1)
    line_ = np.clip(seam * 1.0 + .22 * cell, 0, 1)
    mixd = ss(-.1, .75, b + .5 * (dab - .5))
    skin = dark * (1 - mixd) + line_ * mixd
    sc = ss(.255, .30, a + .05 * b * b - .03 * (q > 0)) * ss(.99, .95, a)
    head = .70 + .75 * (fbm(X * .2, Y * .2, 15) - .45)
    ink = body * ink_ * cloth * (skin * sc + head * (1 - sc))

    def line(P, wd, k=1.0, soft=.5):
        d, s = aimed(eased(P, 40, 8), p, q)
        return k * ss(wd + soft, wd - soft, d + .6 * (noise(X * .7, Y * .7, 3) - .5))
    ink = np.maximum(ink, body * .8 * line([(L * .27, -20), (L * .45, -21), (L * .7, -12), (L * .98, -1)], .55) * (.5 + .7 * noise(X * .5, Y * .5, 71)))
    bare = np.maximum.reduce([line([(44, -29), (50, -10), (48, 12), (36, 24)], .9), line([(33, -20), (38, -4), (35, 12), (27, 18)], .5, .8), line([(1, 1), (9, 5), (13, 9)], .8), line([(24, 21), (40, 27)], .5, .7), line([(8, -18), (15, -24)], .4, .6)])
    ink = ink * (1 - .9 * bare)
    ink = np.maximum(ink, np.maximum(line([(46, -30), (53, -9), (50, 14), (37, 26)], .5, .8), line([(0, 0), (9, 4), (14, 8)], .35, .8)) * (.5 + .7 * noise(X * .8, Y * .8, 6)))
    # fins: their spines and rays, the skin between only just there
    rnd = np.random.default_rng(8)

    def fin(roots, tips, n, wd, skin_=.2, jag=2.0):
        nonlocal ink
        R, Q = np.array(roots, float), np.array(tips, float)

        def lerp(P, u):
            f = u * (len(P) - 1)
            i = min(len(P) - 2, int(f))
            return P[i] + (P[i + 1] - P[i]) * (f - i)
        d = np.full(X.shape, 99.0, np.float32)
        web = np.zeros(X.shape, np.float32)
        last = None
        for i in range(n):
            u = i / (n - 1)
            r0, r1 = lerp(R, u), lerp(Q, u) + (rnd.random(2) - .5) * jag
            ex, ey = r1 - r0
            tt = np.clip(((p - r0[0]) * ex + (q - r0[1]) * ey) / (ex * ex + ey * ey + 1e-9), 0, 1)
            d = np.minimum(d, np.hypot(p - r0[0] - tt * ex, q - r0[1] - tt * ey) + wd * .5 * tt + .5 * (rnd.random() < .16))
            if last is not None:
                a0, a1 = last
                quad = np.ones(X.shape, bool)
                e = .80 + .12 * rnd.random()
                poly = [a0, a1 * e + a0 * (1 - e), r1 * e + r0 * (1 - e), r0]
                s = np.sign((poly[1][0] - poly[0][0]) * (poly[2][1] - poly[0][1]) - (poly[1][1] - poly[0][1]) * (poly[2][0] - poly[0][0]))
                for j in range(4):
                    (x0, y0), (x1, y1) = poly[j], poly[(j + 1) % 4]
                    quad &= ((x1 - x0) * (q - y0) - (y1 - y0) * (p - x0)) * s >= -.2
                web = np.maximum(web, quad)
            last = (r0, r1)
        g = ss(wd * .5 + .35, wd * .5 - .35, d + .5 * (noise(X * .8, Y * .8, 31) - .5)) * (.45 + .8 * noise(X * .5, Y * .5, 32))
        ink = np.maximum(ink, np.maximum(g, web * skin_ * (.1 + 1.7 * fbm(X * .16, Y * .16, 33))))
    tp = lambda u: -np.interp(u, ALONG, BACK) * HD
    bt = lambda u: np.interp(u, ALONG, BELLY) * HD
    us = np.linspace(.25, .86, 9)
    fin([(u * L, tp(u) + 1) for u in us], [(u * L + 9, tp(u) - f) for u, f in zip(us, (12, 19, 21, 20, 19, 18, 17, 15, 9))], 23, 1.3, .3)
    us = np.linspace(.62, .87, 5)
    fin([(u * L, bt(u) - 1) for u in us], [(u * L + 10, bt(u) + f) for u, f in zip(us, (11, 15, 14, 12, 7))], 11, 1.2, .3)
    fin([(L * .985, -7), (L * 1.0, 0), (L * .985, 7)], [(L * 1.2, -36), (L * 1.1, -12), (L * 1.09, 3), (L * 1.12, 16), (L * 1.21, 35)], 25, 1.25, .45, 1.4)
    fin([(L * .31, 9), (L * .32, 15)], [(L * .56, 6), (L * .5, 16), (L * .42, 25)], 12, 1.1, .4, 1.2)
    fin([(L * .3, 27), (L * .35, 29)], [(L * .42, 41), (L * .47, 34)], 8, 1.3, .4, 1.2)
    ink = np.clip(ink * (1 - .75 * ss(.60, .76, fbm(X * .10, Y * .13, 51, 5) + .1 * (noise(X * 1.1, Y * 1.1, 52) - .5))), 0, .96)
    # (what came off round it: the ink on his fingers, a smear at the belly, drops off the fish)
    for cx_, cy_, rx, ry, k_ in ((60, 118, 5.5, 7, .16), (70, 121, 5, 6.5, .12), (150, 113, 16, 3, .10)):
        ink = np.maximum(ink, k_ * ss(1.1, .6, np.hypot((X - cx_) / rx, (Y - cy_) / ry)) * (.3 + 1.2 * fbm(X * .5, Y * .5, 61)))
    for cx_, cy_, r in ((96, 118, 1.1), (99, 121, .5), (188, 20, .8), (14, 92, .7)):
        ink = np.maximum(ink, .8 * ss(r + .2, r - .2, np.hypot(X - cx_, Y - cy_) + .3 * noise(X, Y, 2)))
    mix(img, hexc('#1d1e22'), ink)
    # (its eye: left bare and put in after with the brush, as they are)
    e = np.hypot(p - 21.5, (q + 12.5) * 1.05) + .25 * (noise(X * .8, Y * .8, 9) - .5)
    mix(img, hexc('#ece7da'), ss(5.8, 5.3, e))
    mix(img, hexc('#16171a'), np.maximum(ss(3.0, 2.6, e), .8 * np.exp(-((e - 5.3) / .4) ** 2)))
    mix(img, hexc('#f6f2e8'), ss(1.0, .7, np.hypot(p - 20.4, q + 13.7)))
    S = Sheet(img)
    Scribe(51, haste=.55, join=.25, slant=.04).write(S, '真鯛', 283 * K, 25 * K, 24 * K, brush(3.1, dry=.35), vertical=True)
    Scribe(52, haste=.55, join=.35, slant=.05).write(S, '一尺七寸', 260 * K, 17 * K, 12.5 * K, brush(1.6, dry=.25), vertical=True, drift=.05)
    Scribe(52, haste=.55, join=.35, slant=.05).write(S, '令和七年十月 基隆', 245 * K, 15 * K, 9.2 * K, brush(1.15, dry=.2), vertical=True, drift=.05)
    Scribe(53, haste=.55, join=.3, slant=.05).write(S, '釣人 聞野', 283 * K, 75 * K, 10 * K, brush(1.3, dry=.2), vertical=True, drift=.05)
    seal(img, '野', 283, 119, 9, 4, white=False)
    smoked(img, w, h, 17, .55)
    # (folded in four to be carried home; a strip torn from a roll, its ends uneven)
    for at in (75.4, 150, 224.8):
        d = X - at - .6 * (fbm(Y * .05, Y * 0 + at, 3) - .5)
        img *= (1 + .045 * np.exp(-((d + .5) / .5) ** 2) - .075 * np.exp(-((d - .4) / .45) ** 2))[..., None]
    img *= (1 - .2 * ss(.8, 0, np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))))[..., None]
    return img


# ---- the ball player's card
PLAYER = [([(18, 84), (36, 14, -.3), (31, 98, .22), (26, 62, .2), (78, 8, -.2), (40, 54, .3), (86, 96, .15), (100, 58, -.4), (107, 82, .3), (121, 55, -.4), (128, 82, .3), (142, 50, -.4), (149, 78, .3), (204, 34, -.15)], .5),
          ([(6, 118), (96, 100, .06), (212, 92, .05), (164, 107, .22), (70, 124, .05)], .58)]
FELT = (0.09, 0.085, 0.1)


def player():
    """a shortstop who comes by after home games: a fat felt pen, as fast as he signs a ball, and his number"""
    w, h = 170, 190
    img = paper(w, h, 151, base='#f6f3ec', old=.25)
    S = Sheet(img)
    Scribe(61, haste=.6, join=.15, slant=.1, rise=.04, kana=.9).write(S, '火鉢さんへ', 20 * K, 25 * K, 12.5 * K, marker(1.9, col=FELT), drift=.06)
    sign(S, PLAYER, 12, 42, .69, marker(4.6, col=FELT, dry=.42), seed=5, tilt=-.10, ky=.74)
    Scribe(62, haste=.5, slant=.16, rise=.03).write(S, '#17', 97 * K, 151 * K, 32 * K, marker(4.0, col=FELT, dry=.4), gap=.92)
    Scribe(63, haste=.6, join=.1, slant=.14).write(S, '2026.7.12', 17 * K, 172 * K, 9.5 * K, marker(1.5, col=FELT), drift=.05)
    smoked(img, w, h, 27, .35, 2)
    edged(img, w, h, 41, 2.8)
    return img


# ---- the cartoonist's portrait of the owner
MINNOW = [([(4, 22), (30, 6, .35), (66, 17, .2), (86, 4, -.1), (80, 22, .1), (88, 42, -.1), (64, 27, .15), (30, 40, .25), (5, 23, .3)], .5), ([(24, 13), (29, 23, -.3), (24, 32, -.2)], .6), ([(15, 19), (17, 20)], .7)]


def cartoon():
    """墨魚, who draws a strip for the evening paper: the owner in a dozen lines of a brush pen while his mackerel was on, coloured in with two markers"""
    w, h = 150, 168
    img = paper(w, h, 171, base='#faf8f1', old=.2)
    X, Y = grid(w, h)
    S = Sheet(img)
    # the colour first: broad strokes side by side, over and under the lines he'll draw
    blue, skin, cheek, brown = (.30, .40, .68), (.975, .82, .67), (.95, .58, .50), (.44, .29, .20)

    def fill(col, bands, wd):
        for i, (p0, p1) in enumerate(bands):
            C, v, _ = swing([(p0[0] * K, p0[1] * K), (p1[0] * K, p1[1] * K, .04)], .8, seed=i + 5)
            Nib(wd * K, col, 'dye', flat=.55, lean=1.2, dry=.18, thin=.06, hairs=8, pool=.08).lay(S, C, v, seed=i + 60, alpha=.86)
    fill(skin, [((33, 81), (108, 73)), ((32, 89), (110, 81)), ((33, 97), (109, 89)), ((38, 105), (106, 98)), ((47, 112), (98, 106)), ((58, 118), (88, 114))], 13)
    fill(blue, [((33, 61), (109, 48)), ((35, 52), (106, 40)), ((42, 43), (99, 33)), ((54, 34), (88, 28)), ((30, 69), (112, 57))], 13)
    fill(blue, [((46, 134), (31, 161)), ((55, 136), (42, 166)), ((62, 145), (54, 167)), ((98, 130), (113, 158)), ((90, 135), (103, 166)), ((84, 146), (92, 167))], 13)
    for cx in (39, 104):
        mix(img, cheek, .5 * ss(8.5, 4, np.hypot(X - cx, (Y - 101) * 1.25) + 1.2 * (noise(X * .7, Y * .7, 4) - .5)))
    pen = Nib(1.75 * K, BLACK, 'ink', flat=.62, lean=.8, thin=.62, dry=.12, hairs=6, soft=1.1)
    fat = Nib(6.8 * K, brown, 'dye', dry=.22, thin=.1, hairs=10, pool=.1)

    def ln(aims, haste=.55, nib=pen, wd=None, lift=.18, seed=0):
        C, v, _ = swing([(a[0] * K, a[1] * K) + tuple(a[2:]) for a in aims], haste, seed=seed + int(aims[0][0] * 3))
        L = float(np.hypot(*np.diff(C, axis=0).T).sum())
        nib.lay(S, C, v, seed=int(aims[0][1] * 7), width=None if wd is None else wd * K, taper=(L * .05, L * lift))
    # the moustache: colour, then hairs
    ln([(71, 101), (58, 101, -.3), (44, 110, -.2)], nib=fat, lift=.3)
    ln([(71, 101), (84, 99, .3), (99, 106, .2)], nib=fat, lift=.3)
    # the cap: its crown, its band
    ln([(27, 66), (33, 38, -.25), (70, 21, -.3), (106, 33, -.3), (115, 60, -.25)], .5)
    ln([(24, 68), (70, 55, -.18), (118, 60, -.14)], .6, wd=2.1)
    ln([(26, 75), (71, 62, -.18), (117, 67, -.14)], .6)
    ln([(24, 67), (26, 76)], .8)
    ln([(118, 59), (117, 68)], .8)
    # the face, not quite closed; the ears
    ln([(30, 74), (28, 96, .2), (44, 117, .25), (72, 124, .2), (100, 114, .25), (114, 91, .2), (113, 68, .1)], .5, wd=1.9)
    ln([(28, 82), (20, 80, .4), (19, 93, .5), (29, 97, .4)], .5)
    ln([(114, 76), (122, 73, -.4), (124, 86, -.5), (115, 91, -.4)], .5)
    # the glasses, thick, each in one go; happy eyes in them
    ring(S, 52, 86, 13.4, 12.8, pen, seed=4, off=.035, width=2.7 * K)
    ring(S, 91.5, 82, 13.0, 13.4, pen, seed=9, off=.03, start=-1.4, width=2.7 * K)
    ln([(65, 83), (71, 79, -.4), (78, 81, -.4)], .6, wd=2.3)
    ln([(39, 84), (28, 82)], .8)
    ln([(104, 79), (114, 77)], .8)
    ln([(44, 88), (52, 81, -.5), (60, 87, -.5)], .5, wd=2.3)
    ln([(83, 84), (91, 77, -.5), (99, 83, -.5)], .5, wd=2.3)
    # brows, nose, smile
    ln([(38, 71), (50, 66, -.2), (61, 69, -.2)], .6, wd=3.6, lift=.4)
    ln([(80, 66), (92, 62, -.2), (103, 66, -.2)], .6, wd=3.6, lift=.4)
    ln([(68, 92), (66, 98, .6), (73, 99, .7), (75, 94, .4)], .5)
    for i, (x0, y0, x1, y1) in enumerate(((68, 100, 50, 103), (68, 102, 46, 109), (66, 104, 50, 112), (75, 99, 94, 101), (75, 101, 98, 107), (76, 103, 93, 110))):
        ln([(x0, y0), ((x0 + x1) / 2, (y0 + y1) / 2 - 1.5, 0), (x1, y1)], .7, wd=1.3, lift=.6, seed=i)
    ln([(58, 112), (72, 119, .35), (87, 109, .35)], .55, wd=2.2)
    ln([(63, 114), (72, 124, .5), (83, 112, .4)], .5)
    # his collar, his shoulders, a sprig of steam
    ln([(50, 123), (34, 134, .1), (25, 162, .2)], .6)
    ln([(95, 120), (112, 131, -.1), (122, 160, -.2)], .6)
    ln([(56, 124), (66, 142, .1), (82, 166, .05)], .6, wd=2.2)
    ln([(90, 120), (80, 136, -.1), (72, 148, -.05)], .6, wd=2.2)
    # the fish on his cap, in white-out
    sign(S, MINNOW, 54, 35, .40, Nib(1.5 * K, (.985, .98, .96), 'ink', dry=.08, thin=.15, hairs=5, soft=1.0, pool=0), seed=15, tilt=-.12)
    for x0, y0 in ((131, 58), (139, 52)):
        ln([(x0, y0), (x0 - 4, y0 - 8, .5), (x0 + 1, y0 - 16, -.6), (x0 - 3, y0 - 25, .5)], .5, wd=1.1, lift=.5)
    # what he always says; the pen name and the day
    Scribe(71, haste=.55, join=.3, slant=.02, kana=.96).write(S, 'いらっしゃい！', 137 * K, 74 * K, 11.4 * K, Nib(1.9 * K, BLACK, 'ink', flat=.6, lean=.8, thin=.4, dry=.14, hairs=7), vertical=True, gap=.94, drift=.08)
    Scribe(72, haste=.55, join=.2, slant=.06).write(S, '聞野さんへ', 13 * K, 13 * K, 8.4 * K, Nib(1.2 * K, BLACK, 'ink', flat=.7, lean=.8, thin=.3, dry=.1, hairs=5), drift=.06)
    Scribe(73, haste=.5, join=.6, slant=.08).write(S, '墨魚', 10 * K, 128 * K, 12 * K, Nib(1.7 * K, BLACK, 'ink', flat=.6, lean=.8, thin=.4, dry=.14, hairs=6), vertical=True)
    smoked(img, w, h, 37, .25, 2)
    edged(img, w, h, 51, 2.4)
    return img


# ---- the printed things
def mask(name, w, h):
    return read(os.path.join(WORK, 'print-%s.png' % name), int(w * K), int(h * K))[..., 0]


def photo(name, w, h, up=.5, **k):
    """a photograph cut to `w` by `h` mm, printed in a magazine"""
    import OpenImageIO as oiio
    path = os.path.join(PHOTOS, name)
    s = oiio.ImageBuf(path).spec()
    W, H = int(w * K), int(h * K)
    z = max(W / s.width, H / s.height)
    a = read(path, math.ceil(s.width * z), math.ceil(s.height * z))
    y0, x0 = int((a.shape[0] - H) * up), (a.shape[1] - W) // 2
    return film(a[y0:y0 + H, x0:x0 + W], 5, **k)


def page():
    """巷食, a monthly of back-street eating places: the September number's page on the shop, cut out and laminated, two lines of it marked by whoever put it up"""
    w, h, m = 136, 176, 3
    X, Y = grid(130, 170)
    img = np.ones(X.shape + (3,), np.float32) * hexc('#f5f2ea')
    img *= (1 + .012 * (noise(X * 2.2, Y * 2.2, 3) - .5))[..., None]
    top = photo('raw_night.png', 130, 69, .4, light=2.1, sat=1.05, vig=.12, fade=.03, grain=.02)
    img[11 * K:11 * K + top.shape[0], :top.shape[1]] = top
    fish = photo('raw_fish.png', 36.5, 27.5, .42, light=1.12, sat=1.04, vig=.1, fade=.02, grain=.015)
    img[98 * K:98 * K + fish.shape[0], 87 * K:87 * K + fish.shape[1]] = fish
    mix(img, hexc('#c4261d'), ss(.1, -.1, np.maximum(np.abs(X - 111.5) - 12.2, np.abs(Y - 88.5) - 4)))
    mix(img, hexc('#c4261d'), ss(.1, -.1, np.maximum(np.abs(X - 65) - 58, np.abs(Y - 159.8) - .22)))
    # (yellow over the owner's words, two passes that don't quite meet)
    for x0, x1, yy in ((46, 83.5, 99.8), (45.4, 70, 104.4)):
        e = np.maximum(np.maximum(x0 - X, X - x1) + .5 * (noise(Y * .8, Y * 0 + x0, 4) - .5), np.abs(Y - yy - .006 * (X - x0)) - 2.1 + .3 * noise(X * .3, X * 0 + yy, 5))
        img[:] = img * (1 - ss(.2, -.2, e)[..., None] * np.array([.02, .07, .62], np.float32))
    mix(img, hexc('#1c1a1c'), mask('page-black', 130, 170) * .95)
    mix(img, hexc('#fbf8f0'), mask('page-white', 130, 170))
    S = Sheet(img)
    red = (.78, .12, .10)
    ring(S, 29, 88.8, 26, 8.2, marker(1.3, col=red, dry=.2), seed=3, off=.04, start=-2.6)
    Scribe(81, haste=.6, join=.2, slant=.1, rise=.06).write(S, '老闆上報！', 15 * K, 151.5 * K, 11.5 * K, marker(1.5, col=red, dry=.2), drift=.06)
    # (folded once in an envelope; read a good deal before it was laminated)
    d = Y - 82.6 - .5 * (fbm(X * .05, X * 0, 6) - .5)
    img *= (1 + .10 * np.exp(-((d + .35) / .3) ** 2) - .13 * np.exp(-((d - .3) / .3) ** 2))[..., None]
    mix(img, hexc('#f0ede4'), .5 * np.exp(-(d / .16) ** 2) * (noise(X * 1.2, X * 0, 8) > .45))
    img *= (1 - .10 * np.exp(-np.minimum(np.minimum(X, 130 - X), np.minimum(Y, 170 - Y)) / 1.2))[..., None]
    # the film round it, milky at its sealed edge
    X, Y = grid(w, h)
    out = np.ones(X.shape + (3,), np.float32) * hexc('#d9d2c0')
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    out *= (1 + .10 * np.exp(-((e - m) / .35) ** 2) - .12 * np.exp(-(e / .35) ** 2) + .05 * (fbm(X * .2, Y * .2, 3) - .5))[..., None]
    out[m * K:m * K + img.shape[0], m * K:m * K + img.shape[1]] = img
    # (its gloss a little bubbled, a scratch or two)
    out += (.03 * ss(.62, .8, fbm(X * .04, Y * .02, 12)))[..., None]
    return np.clip(out, 0, 1)


def round_off(img, R):
    X, Y = grid(2 * R, 2 * R)
    return X, Y, R - np.hypot(X - R, Y - R)


def sticker():
    """飢情大探索, an evening food programme: the sticker its crew puts up in every shop it's been in; two summers by the door have faded it"""
    X, Y = grid(90, 90)
    e = 45 - np.hypot(X - 45, Y - 45)
    an = np.arctan2(Y - 45, X - 45)
    img = np.ones(X.shape + (3,), np.float32) * hexc('#ffd43a')
    mix(img, hexc('#ff9f2a'), .85 * ss(-.05, .05, np.sin(an * 14 + .2)) * ss(4, 12, np.hypot(X - 45, Y - 45)))
    mix(img, hexc('#fff3c0'), .7 * np.exp(-((X - 45) ** 2 + (Y - 45) ** 2) / 420))
    # the ribbon across its foot, its two ends turned under
    y0 = 66 + .0022 * (X - 45) ** 2
    mix(img, hexc('#8c1420'), ss(.12, -.12, np.maximum(np.abs(X - 45) - 41, np.abs(Y - y0 - 9.2) - 5.4)) * (np.abs(X - 45) > 30))
    mix(img, hexc('#d8232a'), ss(.12, -.12, np.maximum(np.abs(X - 45) - 33, np.abs(Y - y0 - 5.6) - 7.0)))
    line = hexc('#1d3a7c')
    mix(img, line, mask('sticker-out', 90, 90))
    mix(img, hexc('#ffffff'), mask('sticker-line', 90, 90))
    t = np.clip((Y - 14) / 52, 0, 1)[..., None]
    red = hexc('#f2452c') * (1 - t) + hexc('#b5121f') * t
    a = mask('sticker-in', 90, 90)[..., None]
    img[:] = img * (1 - a) + red * a
    mix(img, line, ss(.12, -.12, np.maximum(np.abs(X - 45) - 14.5, np.abs(Y - 13.0) - 3.9)))
    mix(img, hexc('#ffffff'), mask('sticker-white', 90, 90))
    mix(img, hexc('#ffffff'), ss(3.4, 3.2, e))
    mix(img, hexc('#d8232a'), ss(2.3, 2.1, e) * ss(.6, .8, e))
    # (faded from the side the daylight comes, scuffed, a corner of its edge picked off down to its paper)
    lum = (img @ np.array([.3, .59, .11], np.float32))[..., None]
    f = (.20 + .22 * ss(0, 90, X))[..., None]
    img = (img * (1 - f) + (lum * .55 + .42) * f)
    for x0, yy, x1, y1 in ((20, 30, 34, 26), (60, 52, 78, 57), (55, 20, 61, 27)):
        d, s = aimed([(x0, yy), (x1, y1)], X, Y)
        mix(img, hexc('#f6f2e8'), .45 * ss(.22, .05, d) * (noise(X * 1.5, Y * 1.5, 5) > .4))
    d = np.hypot(X - 82, Y - 67) + 2.4 * (noise(X * .5, Y * .5, 9) - .5)
    mix(img, hexc('#ece5d4'), ss(7.4, 6.9, d) * (.92 + .1 * noise(X * 2, Y * 2, 4)))
    img *= (1 - .05 * fbm(X * .05, Y * .05, 8) - .12 * np.exp(-np.maximum(e, 0) / .5))[..., None]
    return np.clip(img, 0, 1)


def mat():
    """a beer mat of the shop's own: Marco, over from Napoli, wrote on it what he'd have said if anyone had understood him"""
    R = 47.5
    X, Y = grid(95, 95)
    e = R - np.hypot(X - R, Y - R)
    img = np.ones(X.shape + (3,), np.float32) * hexc('#dccaa6')
    img *= (1 + .07 * (noise(X * 1.6, Y * 1.6, 3) - .5) + .07 * (noise(X * 4.5, Y * 4.5, 4) - .5) + .05 * (fbm(X * .08, Y * .08, 5) - .5))[..., None]
    fibres(img, 95, 95, 9, 110, (.55, .42, .25), .25, 4)
    ink = np.maximum(np.maximum(mask('mat', 95, 95), ss(.35, .15, np.abs(e - 4.2))), ss(.7, .5, np.abs(e - 2.7)))
    # (printed thin on soft board: the ink sunk in, broken over its fibres)
    mix(img, hexc('#6a2a1c'), ink * .72 * ss(.18, .5, .6 * noise(X * 1.3, Y * 1.3, 8) + .5 * fbm(X * .2, Y * .2, 9)))
    # a glass has stood on it
    d = np.hypot(X - 53, Y - 43) + .8 * (fbm(X * .1, Y * .1, 14) - .5)
    img *= (1 - (.13 * np.exp(-((d - 31) / .9) ** 2) + .05 * ss(32, 28, d)) * (.5 + .8 * fbm(X * .06, Y * .06, 15)))[..., None]
    S = Sheet(img)
    pen = ball(.95, col=(.10, .14, .44))
    H = Scribe(91, haste=.55, join=.1, slant=.22, rise=.10, loose=.03)
    H.write(S, 'Best saba', 17 * K, 32 * K, 14.4 * K, pen, drift=.05)
    H.write(S, 'in town！', 25 * K, 49 * K, 14.4 * K, pen, drift=.05)
    H.write(S, 'Marco, Napoli', 21 * K, 76 * K, 8.4 * K, pen, drift=.05)
    sign(S, [([(4, 10), (90, 2, .1), (170, 6, .06), (120, 14, .3)], .6)], 24, 82, .28, pen, seed=6)
    img *= (1 - .2 * np.exp(-np.maximum(e, 0) / .7))[..., None]
    return np.clip(img, 0, 1)


def pouch():
    """a full-house envelope: handed round the night all eight seats were taken twice over"""
    w, h = 66, 112
    X, Y = grid(w, h)
    img = np.ones(X.shape + (3,), np.float32) * hexc('#c4271f')
    img *= (1 + .10 * (fbm(X * .05, Y * .05, 2) - .5) + .07 * (noise(X * 2.4, Y * 2.4, 3) - .5) + .05 * (noise(X * .5, Y * 7, 4) - .5))[..., None]
    fibres(img, w, h, 5, 60, (.95, .55, .42), .25, 6)
    S = Sheet(img)
    white = Nib(13 * K, (.965, .945, .90), 'ink', flat=.66, lean=.8, thin=.2, dry=.12, hairs=16, soft=1.2, pool=0)
    H = Scribe(95, haste=.7, slant=.02, rise=.07, loose=.012, wide=1.08)
    H.write(S, '大入', 33 * K, 34 * K, 50 * K, white, vertical=True, gap=.92, alpha=1.08)
    # its flap's fold across the top, the paper's edge down its back showing through, rubbed corners
    img *= (1 - .22 * np.exp(-((Y - 8.6) / .35) ** 2) + .10 * np.exp(-((Y - 7.8) / .4) ** 2) - .06 * ss(9, 7.5, Y))[..., None]
    e = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    c = np.minimum(np.hypot(X, Y), np.minimum(np.hypot(w - X, Y), np.minimum(np.hypot(X, h - Y), np.hypot(w - X, h - Y))))
    mix(img, hexc('#e9cfc0'), .6 * ss(2.6, .6, c + 1.2 * noise(X * 1.3, Y * 1.3, 7)) + .35 * ss(.55, .1, e) * (noise(X * .9, Y * .9, 8) > .5))
    img *= (1 - .10 * np.exp(-e / .8))[..., None]
    return np.clip(img, 0, 1)


PIECES = {'tegata': tegata, 'gyotaku': gyotaku, 'player': player, 'cartoon': cartoon, 'page': page, 'sticker': sticker, 'mat': mat, 'pouch': pouch}
# each one's size on the sheet, and where on it it goes (pixels): decor/wallPics.ts's VISITORS says the same
SHEET = 1024
SIZE = {'tegata': (380, 428), 'gyotaku': (600, 260), 'player': (340, 380), 'cartoon': (300, 336), 'page': (272, 352), 'sticker': (180, 180), 'mat': (190, 190), 'pouch': (132, 224)}
AT = {'gyotaku': (0, 0), 'tegata': (604, 0), 'player': (0, 264), 'sticker': (344, 264), 'pouch': (344, 448), 'page': (480, 448), 'mat': (756, 432), 'cartoon': (0, 648)}
# (their edges: gold leaf folded over a board's, washi's and a card's white, the envelope's red, the film's)
EDGES = {'gold': ((950, 432), '#c8983f'), 'white': ((950, 456), '#efe9da'), 'red': ((950, 480), '#a51f19'), 'film': ((950, 504), '#d9d2c0'), 'board': ((950, 528), '#cdb88f')}


def main(project, work, photos, fresh):
    from wallhand import write_png
    global WORK, PHOTOS
    WORK, PHOTOS = work, photos
    kept = os.path.join(work, 'pieces')
    os.makedirs(kept, exist_ok=True)
    sheet = np.full((SHEET, SHEET, 3), .5, np.float32)
    used = np.zeros(sheet.shape[:2], bool)
    for name, f in PIECES.items():
        p = os.path.join(kept, name + '.png')
        if name in fresh or 'all' in fresh or not os.path.exists(p):
            write_png(p, down(f()))
        (w, h), (x, y) = SIZE[name], AT[name]
        assert not used[y:y + h, x:x + w].any() and y + h <= SHEET and x + w <= SHEET, name
        used[y:y + h, x:x + w] = True
        sheet[y:y + h, x:x + w] = read(p, w, h)
        print('  %s: [%d, %d, %d, %d],' % (name, x, y, w, h))
    for name, ((x, y), c) in EDGES.items():
        assert not used[y:y + 20, x:x + 20].any()
        sheet[y:y + 20, x:x + 20] = hexc(c)
    save_webp(os.path.join(project, 'public', 'textures', 'wall', 'visitors.webp'), sheet, 90)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(',') if len(sys.argv) > 4 else [])
