"""Each figure's clothes made finer (item 1745, the owner's 「然後每個角色的服裝須優化及細緻化」): what a real one of each would wear, sewn as it
would be, painted into its clothes' picture by blender/tailor.py's hand (the shapes as they were: the low-poly way). Two parts:
- crew(): the owner and the staff (blender/boss.py: one body picture each, 1024 x 512, u round from the front, v up), their clothes' seams
  and stitching, pockets, ties and obi weaves; and a height for their normal map (the seams sunk, the pockets' and bands' edges raised)
- folk(): the customers' (blender/folk.py: 24 kinds, four pictures each, painted at twice their 512 x 256 and averaged down): each kind's
  cloth (a suit's wool, denim's twill, a knit's ribs, satin's sheen...) and its own details (a suit's pick-stitched lapels and back vent, jeans'
  orange topstitching and rivets, a nurse's pens and badge...)
"""
import math
import os
import zlib

import numpy as np

import tailor as T


def _thread_for(col, k=0.35):
    """a thread a shade off its cloth (sewn in a matching cotton: lighter on a dark cloth, darker on a light one)"""
    c = np.asarray(col, np.float32)
    k = min(k * THREAD_K, 0.8)
    lum = float(c @ np.array([0.3, 0.59, 0.11], np.float32))
    return tuple((c + (1 - c) * k) if lum < 0.5 else (c * (1 - k * 0.6)))


# how far a matching thread is off its cloth: the customers' (folk) a good deal more, so it reads on their coarser picture
THREAD_K = 1.0


# ======================================================================================== the owner and the staff
def crew(crew_, img, g):
    # (their stitching too in the cloth's own colour where no thread's given (a cream thread read as dotted lines on the stock keeper's green)
    with T.gauge(1.0, 0.25, 0.9):
        return _crew(crew_, img, g)


def _crew(crew_, img, g):
    """paint `crew_`'s (None the owner) clothes' details on their body picture `img` (in place); returns a height (+ raised, - sunk) for their
    normal map. `g`: the picture's coordinates (aw: angle round from the front, + his left; rb: the body's radius there; by: height; bx: across
    the front; front: the front half) and the clothes' measures (DY, BELT, HEM, apron: the apron's mask or None, coat, pants: the cloth's colours,
    kimono)"""
    aw, rb, Y, bx, front = g["aw"], g["rb"], g["by"], g["bx"], g["front"]
    DY, BELT, HEM = g["DY"], g["BELT"], g["HEM"]
    ain = g.get("apron")
    kimono = g.get("kimono", False)
    X = aw * rb                          # (metres round from the front, + his left)
    px = 0.0014
    dh = np.zeros(Y.shape, np.float32)
    coat = g["coat"]
    th = _thread_for(coat)
    free = np.ones(Y.shape, bool) if ain is None else ~ain
    back = np.abs(aw) > math.pi / 2
    work = crew_ in (None, "chef", "chefF", "server", "stock")

    # (the crossed collar's bands (as boss.py paints them), stitched down 4 mm in from either edge, their edges standing a little proud)
    def seg_f(p0, p1):
        return T.seg(bx, Y, p0, p1)
    over, over_t = seg_f((0.1, 0.43 + DY), (-0.14, 0.24 + DY))
    over_y = 0.43 + DY - 0.19 * (0.1 - bx) / 0.24
    under, under_t = seg_f((-0.1, 0.43 + DY), (0.0, 0.32 + DY))
    under = np.where(Y > over_y, under, 9.0)
    # (item 1977: `zip`: a jacket zipped up the front, no bands crossed on it)
    for d, t, hw in ((over, over_t, 0.0275), (under, under_t, 0.025)) if not g.get("zip") else ():
        d = np.where(front, d, 9.0)
        T.stitch(img, np.abs(d - (hw - 0.0045)), t, px, th if not kimono else _thread_for(coat, 0.2), every=0.006)
        dh += 0.5 * np.exp(-((d - hw + 0.0015) / 0.003) ** 2) * front
        dh -= 0.25 * np.exp(-((d - hw + 0.0045) / 0.0012) ** 2) * front

    # (down the middle of the back, the back seam (背縫い), its two edges pressed open; a kimono's to its hem, a jacket's from its yoke)
    cb = np.abs(np.abs(aw) - math.pi) * rb
    top_b = 0.5 if work else 0.56
    # (item 2029: a T-shirt has none)
    on = (Y < top_b) & (Y > (0.02 if kimono else HEM)) & (crew_ != "part")
    T.seam(img, np.where(on, cb, 9.0), Y, px, th if work else None, double=crew_ == "stock", k=0.22)
    dh -= 0.45 * np.exp(-(cb / 0.0016) ** 2) * on
    if work:
        # (a work jacket's yoke across the shoulders, stitched along its seam)
        yk = (Y > 0.48) & (Y < 0.52) & back
        T.seam(img, np.where(back, np.abs(Y - 0.5), 9.0), X, px, th, double=crew_ == "stock", k=0.2)
        dh -= 0.35 * np.exp(-((Y - 0.5) / 0.0016) ** 2) * back
        del yk
        # (the side seams, from under the arm (where the sleeves take their cloth from) down to the hem)
        for sd in (-1, 1):
            ds = np.abs(aw - sd * math.pi / 2) * rb
            on = (Y < 0.36) & (Y > HEM) & free
            T.seam(img, np.where(on, ds, 9.0), Y, px, th, k=0.18)
            dh -= 0.35 * np.exp(-(ds / 0.0016) ** 2) * on
        # (the jacket's hem turned up and stitched round, 7 mm up from its edge (behind the apron at the front))
        T.stitch(img, np.where(free, np.abs(Y - HEM - 0.008), 9.0), X, px, th)

    if crew_ in (None, "chef", "chefF", "server", "stock"):
        bxf = np.where(front, bx, 9.0)
        # (a patch pocket on the left breast, the cloth's own, stitched round; the owner's gold fish pinned over it)
        pc = (0.125, 0.405 if crew_ != "stock" else 0.4)
        sd = T.pocket(img, bxf, Y, px, pc[0], pc[1], 0.075, 0.062, thread=th, flap=0.022 if crew_ == "stock" else 0.0,
                      flap_col=tuple(np.asarray(coat) * 0.96), button="#3a3626" if crew_ == "stock" else None)
        sd = np.where(front, sd, 9.0)
        dh += 0.6 * np.exp(-((sd + 0.0012) / 0.0025) ** 2)
        dh += 0.25 * (sd < 0)
        if crew_ in ("chef", "chefF"):
            # (a probe thermometer clipped in it: its silver dial over the pocket's mouth, its stem down inside)
            cx, cy = pc[0] + 0.022, pc[1] + 0.031
            T.paint(img, T.inside(T.box(bxf, Y, cx, cy - 0.004, 0.0022, 0.012, 0.001), px) * front, (0.62, 0.64, 0.66))
            d_ = np.hypot(bxf - cx, Y - cy - 0.012)
            T.shade(img, T.inside(np.hypot(bxf - cx + 0.001, Y - cy - 0.0105) - 0.0068, px) * front, 0.35)
            T.paint(img, T.inside(d_ - 0.0062, px) * front, (0.76, 0.78, 0.8))
            T.paint(img, T.inside(d_ - 0.0048, px) * front, (0.97, 0.96, 0.93))
            T.paint(img, T.cover(T.seg(bxf, Y, (cx, cy + 0.012), (cx + 0.003, cy + 0.0155))[0], 0.0005, px) * front, (0.75, 0.15, 0.12))
            T.light(img, T.inside(np.hypot(bxf - cx + 0.002, Y - cy - 0.014) - 0.0015, px) * front, 0.6)
            # (and a black marker by it, its clip over the pocket's edge)
            mx = pc[0] - 0.02
            T.shade(img, T.inside(T.box(bxf, Y, mx + 0.001, pc[1] + 0.03, 0.0036, 0.014, 0.0035), px) * front, 0.3)
            T.paint(img, T.inside(T.box(bxf, Y, mx, pc[1] + 0.032, 0.0034, 0.012, 0.0034), px) * front, (0.1, 0.1, 0.11))
            T.paint(img, T.inside(T.box(bxf, Y, mx, pc[1] + 0.024, 0.0011, 0.012, 0.0008), px) * front, (0.72, 0.74, 0.76))
            T.light(img, T.inside(T.box(bxf, Y, mx - 0.0015, pc[1] + 0.036, 0.0007, 0.007, 0.0006), px) * front, 0.35)
        if crew_ == "stock":
            # (his name tag sewn on over his pocket: a white strip, its border stitched, a line of print; a pen in the pocket)
            T.badge(img, bxf, Y, px, pc[0], pc[1] + 0.062, 0.062, 0.018, col=(0.95, 0.94, 0.9), strip=None, lines=1, pin=None)
            T.stitch(img, np.where(front, np.abs(T.box(bxf, Y, pc[0], pc[1] + 0.062, 0.031 - 0.0025, 0.009 - 0.0025, 0.001)), 9.0), bx + Y, px,
                     (0.55, 0.58, 0.4), every=0.004)
            T.paint(img, T.inside(T.box(bxf, Y, pc[0] - 0.024, pc[1] + 0.034, 0.0028, 0.011, 0.0028), px) * front, (0.16, 0.3, 0.62))
            T.paint(img, T.inside(T.box(bxf, Y, pc[0] - 0.024, pc[1] + 0.03, 0.0009, 0.011, 0.0007), px) * front, (0.8, 0.82, 0.84))
            # (the work trousers: a cargo pocket on the outside of either thigh, its flap snapped down)
            for sd_ in (-1, 1):
                Xs = (aw - sd_ * 1.45) * rb
                sdp = T.pocket(img, Xs, Y, px, 0.0, 0.1, 0.07, 0.075, thread=_thread_for(g["pants"]), flap=0.024,
                               flap_col=tuple(np.asarray(g["pants"]) * 1.06), button=None)
                T.snaps(img, Xs, Y, px, [(0.0, 0.1 + 0.0375 - 0.012)], 0.0045, (0.55, 0.56, 0.5))
                dh += 0.5 * np.exp(-((sdp + 0.0012) / 0.0025) ** 2) * (np.abs(Xs) < 0.06)
            T.twill(img, X, Y, px, np.ones_like(Y), 0.09, 0.0022, heather=0.05)
        if crew_ == "server":
            # (the samue's ties at the right of the waist, where its front crosses over: its bow and two tails)
            # (an unbleached cotton cord, so it shows on the indigo, tied just past the band's end)
            cc = (0.8, 0.77, 0.68)
            tx, ty = -0.162, 0.342
            for s in (-1, 1):
                lp = np.hypot((bxf - tx - s * 0.012) / 0.012, (Y - ty - 0.003) / 0.008)
                T.shade(img, T.cover(lp - 0.8, 0.32, px / 0.012) * front * (Y < ty), 0.3)
                T.paint(img, T.cover(lp - 0.8, 0.22, px / 0.012) * front, cc)
                T.paint(img, T.cover(T.seg(bxf, Y, (tx, ty), (tx + s * 0.008, ty - 0.035))[0], 0.0022, px) * front, cc)
            T.paint(img, T.inside(np.hypot(bxf - tx, Y - ty) - 0.004, px) * front, tuple(np.asarray(cc) * 0.85))
            # (and its trousers' hems stitched)
            T.stitch(img, np.abs(Y - 0.03), X, px, _thread_for(g["pants"]))
        if crew_ in (None, "chef", "chefF"):
            # (a patch pocket on the trousers' right hip, behind, its mouth's hem stitched)
            Xb = (aw + math.pi * 0.84) * rb
            Xb = np.where(np.abs(Xb) > math.pi * rb, Xb - np.sign(Xb) * 2 * math.pi * rb, Xb)
            sdp = T.pocket(img, Xb, Y, px, 0.0, 0.135, 0.085, 0.09, thread=_thread_for(g["pants"]), r=0.008)
            dh += 0.5 * np.exp(-((sdp + 0.0012) / 0.0025) ** 2) * (np.abs(Xb) < 0.08)

    if crew_ == "part":
        bxf = np.where(front, bx, 9.0)
        # (item 2029: the T-shirt's side seams and its hem, sewn twice round; the ribbed neck's edge raised)
        for sd in (-1, 1):
            ds = np.abs(aw - sd * math.pi / 2) * rb
            T.seam(img, np.where((Y < 0.36) & (Y > HEM) & free, ds, 9.0), Y, px, th, k=0.14)
        for up in (0.008, 0.013):
            T.stitch(img, np.where(free, np.abs(Y - HEM - up), 9.0), X, px, th)
        nk = np.hypot(bx / 0.098, (Y - 0.585) / 0.072)
        dh += 0.5 * np.exp(-((nk - 0.93) / 0.06) ** 2) * front
        # (their name card on the right of the chest, a beginner's 若葉 mark on it (yellow and green, a leaf folded down its middle), a line of print under)
        cx, cy, w, h = -0.158, 0.425, 0.07, 0.056
        card = T.box(bxf, Y, cx, cy, w / 2, h / 2, 0.005)
        T.shade(img, T.inside(T.box(bxf, Y, cx + 0.002, cy - 0.003, w / 2, h / 2, 0.005), px) * front, 0.3)
        T.paint(img, T.inside(card, px) * front, (0.98, 0.97, 0.94))
        T.paint(img, T.cover(card, 0.0008, px) * front, (0.6, 0.6, 0.58))
        T.paint(img, T.inside(T.box(bxf, Y, cx, cy + h / 2 + 0.003, 0.011, 0.005, 0.002), px) * front, (0.62, 0.64, 0.66))
        mx, my, mw, mh = cx, cy + 0.006, 0.017, 0.018
        t = np.clip(np.abs(bxf - mx) / mw, 0, 1)
        leaf = (np.abs(bxf - mx) < mw) & (Y - my < mh * (0.35 + 0.65 * t)) & (Y - my > -mh * (1 - 0.62 * t))
        T.paint(img, (leaf & (bxf >= mx)).astype(np.float32), (0.2, 0.6, 0.3))
        T.paint(img, (leaf & (bxf < mx)).astype(np.float32), (0.98, 0.8, 0.16))
        T.paint(img, T.inside(T.box(bxf, Y, cx, cy - 0.0205, 0.022, 0.0022, 0.001), px) * front, (0.35, 0.36, 0.36))
        dh += 0.6 * np.exp(-((card + 0.0012) / 0.0025) ** 2) + 0.3 * (card < 0)
        # (their jeans' twill, their orange stitching down the outside of the legs)
        T.twill(img, X, Y, px, (Y < HEM) & (Y > 0.084) & free, 0.12, 0.0024, heather=0.06)
        for sd in (-1, 1):
            ds = np.abs(np.abs(aw - sd * math.pi / 2) * rb - 0.004)
            T.stitch(img, np.where((Y < HEM - 0.004) & (Y > 0.086) & free, ds, 9.0), Y, px, (0.84, 0.58, 0.28))

    if crew_ == "serverF":
        # (her obi's 帯揚げ (a soft silk sash) showing pink over the top of the obi at the front, its folds; the kimono's collar line sewn)
        oa = (np.abs(aw) < 0.9) & (np.abs(Y - (BELT + 0.064 + 0.004 * np.cos(aw * 2))) < 0.006)
        T.paint(img, oa.astype(np.float32), (0.93, 0.62, 0.66))
        T.shade(img, oa * (0.5 + 0.5 * np.sin(aw * 40)) ** 2, 0.25)
        dh += 0.4 * oa
    if crew_ in ("yukata", "manager", "managerF"):
        # (a kaku-obi woven in the Hakata 献上 way: stripes along its length and its 独鈷 (a waisted bar) and 華皿 (a flower dish) by turns)
        hw = 0.03 if crew_ != "managerF" else 0.045
        ob = np.abs(Y - BELT) < hw - 0.003
        ob = ob & (free if ain is not None else True)
        oc = img.copy()
        k = 0.55
        unit = 0.05
        ph = np.mod(X / unit, 1.0) - 0.5
        yy = (Y - BELT) / hw
        stripes = (np.abs(np.abs(yy) - 0.72) < 0.07) | (np.abs(np.abs(yy) - 0.5) < 0.04)
        tokko = (np.abs(ph) < 0.08 + 0.12 * np.abs(yy * 2.2) ** 2) & (np.abs(yy) < 0.4) & (np.abs(ph) > 0.02 * 0)
        hana = (np.abs(np.abs(ph) - 0.33) + np.abs(yy) * 0.25 < 0.1) & (np.abs(yy) < 0.4)
        pat = (stripes | tokko | hana) & ob
        T.light(img, pat * 1.0, 0.35 if crew_ != "manager" else 0.5)
        T.shade(img, ob * (np.mod((X + Y) / 0.0018, 1.0) < 0.45), 0.06)
        del oc, k
    if kimono or crew_ == "serverF":
        # (a kimono's collar's cover (共衿) ends partway down the band: a seam across it there; its side seams (脇縫い) down from under the
        # arms, and on a woman's the open slit under the arm (身八つ口), its dark inside showing)
        L = math.hypot(0.24, 0.19)
        cut = np.where(front & (over < 0.0275), np.abs(over_t - L * 0.5), 9.0)
        T.shade(img, T.cover(cut, 0.0007, px), 0.35)
        T.light(img, T.cover(cut - 0.0018, 0.0008, px) * (over_t > L * 0.5), 0.15)
        for sd in (-1, 1):
            ds = np.abs(aw - sd * math.pi / 2) * rb
            on = (Y < 0.36) & (Y > 0.02) & free & (np.abs(Y - BELT) > 0.035)
            T.seam(img, np.where(on, ds, 9.0), Y, px, None, k=0.18)
            dh -= 0.3 * np.exp(-(ds / 0.0016) ** 2) * on
            if crew_ in ("serverF", "yukataF", "managerF"):
                sl = (ds < 0.0035) & (Y > 0.33) & (Y < 0.37)
                T.shade(img, sl * np.clip(1 - ds / 0.0035, 0, 1), 0.55)
                dh -= 0.6 * sl
    # (the trousers' (or the kimono's skirts') weave a little coarser than the coat's, its seams down the outside of the legs)
    if not kimono:
        for sd in (-1, 1):
            ds = np.abs(aw - sd * math.pi / 2) * rb
            on = (Y < HEM - 0.004) & free
            T.seam(img, np.where(on, ds, 9.0), Y, px, None, k=0.2)
            dh -= 0.3 * np.exp(-(ds / 0.0016) ** 2) * on
    return dh


# ======================================================================================== the customers
# (the customers' small things drawn coarser and their thread further off the cloth: see tailor.GAUGE; tried at 1 (true size) first, and in
# the character viewer the stitching, pocket edges and buttons all but vanished on their 512-wide pictures)
# (2.2 and a thread 1.8 times further off: they read, but as white dotted lines drawn on, and the owner asked for natural: 1.7, and the
# thread the cloth's own colour)
FOLK_GAUGE, FOLK_THREAD_K = float(os.environ.get("FOLK_GAUGE", 1.7)), float(os.environ.get("FOLK_THREAD_K", 1.0))
FOLK_TONE, FOLK_STITCH_A = float(os.environ.get("FOLK_TONE", 0.3)), float(os.environ.get("FOLK_STITCH_A", 0.75))


def folk(kind, n, img, g):
    global THREAD_K
    was, THREAD_K = THREAD_K, FOLK_THREAD_K
    try:
        with T.gauge(FOLK_GAUGE, FOLK_TONE, FOLK_STITCH_A):
            _folk(kind, n, img, g)
    finally:
        THREAD_K = was


def _folk(kind, n, img, g):
    """paint `kind`'s `n`th clothes' details on its picture `img` (in place, at the size it's painted: g's U, V, DU, AY its coordinates,
    g's px the pixel's size in metres, WAIST and NECK as folk.py has them)"""
    DU, V = g["DU"], g["V"]
    WAIST, NECK = g["WAIST"], g["NECK"]
    X, Y, px = g["X"], g["Y"], g["px"]
    way = n // 2
    top = (V >= WAIST)
    bot = ~top
    ones = np.ones_like(V)
    yw, yn = WAIST * g["BODY_TOP"], NECK * g["BODY_TOP"]

    def at(du, v):
        return du * g["XS"], v * g["BODY_TOP"]

    def col_at(du, v):
        h, w = V.shape
        return img[min(h - 1, int(v * h)), int(((du + 0.5) % 1.0) * w)].copy()

    def jeans(mask, thread=(0.88, 0.62, 0.26)):
        T.twill(img, X, Y, px, mask, 0.12, 0.003, slope=1.6, heather=0.08)
        T.streaks(img, X, Y, mask, 0.22)
        # (worn lighter down the front of the thighs and at the knees)
        T.light(img, mask * np.exp(-((np.abs(DU) - 0.06) / 0.05) ** 2) * np.clip((yw - Y) / yw, 0, 1), 0.14)
        for sd in (-1, 1):
            T.stitch(img, np.where(mask, np.abs(np.abs(DU - sd * 0.25) * g["XS"] - 0.003), 9.0), Y, px, thread)
        # (the waistband stitched along both edges)
        T.stitch(img, np.where(mask, np.abs(Y - (yw - 0.006)), 9.0), X, px, thread)
        T.stitch(img, np.where(mask, np.abs(Y - (yw - 0.03)), 9.0), X, px, thread)
        T.shade(img, mask * T.cover(Y - (yw - 0.034), 0.001, px), 0.3)
        # (the fly's J of stitching)
        fx, fy = at(0.0, WAIST)
        fly = np.where(Y > fy - 0.1, np.abs(X - fx - 0.024), np.abs(np.hypot(X - fx, Y - (fy - 0.1)) - 0.024))
        T.stitch(img, np.where(mask & (X > fx) & (Y < fy - 0.034), fly, 9.0), Y + X, px, thread)
        T.shade(img, mask * T.cover(X - fx, 0.0008, px) * (Y < fy - 0.034) * (Y > fy - 0.12), 0.35)
        for sd in (-1, 1):
            # (the front pocket's mouth curving from the waistband out to the side, stitched beside it; a copper rivet at its corner)
            cx = sd * 0.16
            r = 0.075
            arc = np.abs(np.hypot(X - cx, Y - yw + 0.034) - r)
            on = mask & (sd * (X - cx) < 0) & (Y < yw - 0.034)
            T.shade(img, on * T.cover(arc, 0.0012, px), 0.5)
            T.light(img, on * T.cover(arc + 0.0025, 0.0012, px) * (np.hypot(X - cx, Y - yw + 0.034) > r), 0.12)
            T.stitch(img, np.where(on, np.abs(np.hypot(X - cx, Y - yw + 0.034) - r + 0.004), 9.0), X + Y, px, thread)
            T.buttons(img, X, Y, px, [(cx - sd * r * 0.98, yw - 0.04)], 0.0032, (0.8, 0.56, 0.3), holes=0, shine=0.7)
        bx_, by_ = at(0.0, WAIST - 0.03)
        T.buttons(img, X, Y, px, [(bx_, yw - 0.018)], 0.0055, (0.72, 0.7, 0.66), holes=0, shine=0.6)

    def suit(mask, lapel_depth=0.3, vent=True, crease=True, wool=0.07):
        T.herringbone(img, X, Y, px, mask, wool, 0.0022, 0.007)
        T.heather(img, mask.astype(np.float32), 0.05)
        # (the lapels' edges pick-stitched (a fine hand stitch a few mm in), their fold's shadow)
        tip = NECK - lapel_depth
        e = np.abs(DU) - 0.075 * (V - tip) / lapel_depth
        on = (V > tip) & (V < NECK - 0.01)
        T.stitch(img, np.where(on, np.abs(e * g["XS"] + 0.004), 9.0), Y, px, _thread_for(col_at(0.2, 0.7), 0.2), hw=0.0005, every=0.007, a=0.6)
        T.light(img, on * T.cover(e * g["XS"] + 0.0015, 0.0012, px), 0.12)
        # (the jacket's front edges below the buttons, curving off to the sides; its hem stitched)
        if vent:
            # (the back vent: the centre-back seam down to an open vent over the hips, the vent's edge casting a shadow)
            cb = (0.5 - np.abs(DU)) * g["XS"]
            T.seam(img, np.where(mask & (V > 0.12), cb, 9.0), Y, px, None, k=0.3)
            T.shade(img, mask * (V < 0.3) * (V > 0.06) * T.cover(cb - 0.002, 0.0015, px), 0.45)
            T.light(img, mask * (V < 0.3) * (V > 0.06) * T.cover(cb + 0.002, 0.001, px), 0.12)
        if crease:
            # (the trousers pressed: a crease down the front of each leg)
            for sd in (-1, 1):
                d_ = (DU - sd * 0.07) * g["XS"]
                T.light(img, bot * T.cover(d_, 0.0008, px), 0.18)
                T.shade(img, bot * T.cover(d_ - 0.0025, 0.0015, px), 0.1)

    def knit(mask, k=0.15, every=0.004):
        T.rib_knit(img, X, Y, px, mask.astype(np.float32), k, every)

    def rib_band(mask, k=0.3):
        T.rib_knit(img, X, Y, px, mask.astype(np.float32), k, 0.0028)
        T.shade(img, T.cover(np.where(mask, 0.0, 9.0), 1.0, 1.0) * 0.0, 0.0)

    def cotton(mask, k=0.06):
        T.twill(img, X, Y, px, mask.astype(np.float32), k, 0.0016, slope=0.0, heather=0.04)

    def placket_buttons(vs, col, x=0.0, r=0.0045, holes=4):
        T.buttons(img, X, Y, px, [at(x, v) for v in vs], r, col, holes=holes)

    def hem_stitch(v, mask=None, thread=None):
        m = ones.astype(bool) if mask is None else mask
        T.stitch(img, np.where(m, np.abs(Y - v * g["BODY_TOP"]), 9.0), X, px, thread or T.THREAD)

    def obi_weave(lo, hi, k=0.12):
        m = (V > lo) & (V < hi)
        T.shade(img, m * (np.mod((X * 2 + Y) / 0.0024, 1.0) < 0.4), k)
        T.light(img, m * (np.mod((X - Y * 2) / 0.006, 1.0) < 0.15), k)

    def badge_at(du, v, strip=(0.2, 0.36, 0.62)):
        x, y = at(du, v)
        T.badge(img, X, Y, px, x, y, 0.05, 0.017, strip=strip)

    def pens(du, v):
        x, y = at(du, v)
        for i, c in enumerate(((0.12, 0.14, 0.4), (0.75, 0.16, 0.14), (0.1, 0.1, 0.1))):
            T.paint(img, T.inside(T.box(X, Y, x - 0.008 + i * 0.008, y + 0.006, 0.0026, 0.012, 0.0026), px), c)
            T.paint(img, T.inside(T.box(X, Y, x - 0.008 + i * 0.008, y + 0.002, 0.0008, 0.011, 0.0006), px), (0.78, 0.8, 0.82))

    if kind == "civilServant" and way == 1:
        # (the city hall's work jacket: a cotton twill, its zip's teeth, its knit cuffs at the waist band)
        T.twill(img, X, Y, px, ones, 0.08, 0.0022, heather=0.05)
        T.zipper(img, X, Y, px, 0.0, (WAIST - 0.02) * g["BODY_TOP"], yn - 0.02, "#c8ccd0", tape=tuple(col_at(0.03, 0.6) * 0.85))
        T.rib_knit(img, X, Y, px, (np.abs(V - (WAIST - 0.02)) < 0.014).astype(np.float32), 0.3, 0.0028)
        for sd in (-1, 1):
            d_ = (DU - sd * 0.07) * g["XS"]
            T.light(img, bot * (V < WAIST - 0.035) * T.cover(d_, 0.0008, px), 0.15)
    elif kind in ("salaryman", "civilServant"):
        if way == 0:
            suit(ones.astype(bool))
            # (a buttonhole on his left lapel (the flower's hole), and his jacket's sleeve? its welt breast pocket's edge pressed)
            if kind == "salaryman":
                T.welt(img, X, Y, px, *at(0.1, 0.7), 0.05 * g["XS"])
        else:
            cotton(top, 0.05)
            T.herringbone(img, X, Y, px, bot.astype(np.float32), 0.05, 0.0022, 0.007)
            T.placket(img, X, Y, px, 0.0, yw, yn - 0.02, 0.016)
            placket_buttons((0.44, 0.48), (0.95, 0.95, 0.93), 0.0, 0.0042)
            hem_stitch(WAIST - 0.035, bot)
    elif kind == "officeLady":
        if way == 0:
            suit(top, 0.22, vent=False, crease=False, wool=0.05)
            T.herringbone(img, X, Y, px, bot.astype(np.float32), 0.05, 0.0022, 0.007)
            # (princess seams curving down the front over the bust, and the skirt's back slit)
            for sd in (-1, 1):
                d_ = (DU - sd * (0.1 - 0.04 * np.clip((V - 0.5) / 0.3, 0, 1) ** 2)) * g["XS"]
                T.seam(img, np.where(top & (V < NECK - 0.05), np.abs(d_), 9.0), Y, px, None, k=0.18)
            cb = (0.5 - np.abs(DU)) * g["XS"]
            T.shade(img, bot * (V < 0.2) * T.cover(cb, 0.0025, px), 0.5)
            hem_stitch(0.03, bot)
        else:
            knit(top, 0.16)
            rib_band(top & (V < WAIST + 0.05))
            T.twill(img, X, Y, px, bot.astype(np.float32), 0.06, 0.002)
    elif kind == "schoolgirl":
        # (the pleats stitched down a little way below the waistband; the skirt's waistband; the top's cotton)
        cotton(top, 0.05)
        ev = 0.035 if way == 0 else 0.05
        ph = np.mod(g["U"] / ev, 1.0)
        T.stitch(img, np.where(bot & (V > WAIST - 0.09), np.abs((ph - 0.02) * ev * g["XS"]), 9.0), Y, px, _thread_for(col_at(0.1, 0.3), 0.25),
                 every=0.005)
        T.shade(img, T.cover(Y - (yw - 0.002), 0.0012, px), 0.3)
        T.twill(img, X, Y, px, bot.astype(np.float32), 0.08, 0.002)
        if way == 1:
            # (the blazer's school emblem embroidered on her breast pocket: a laurel ring round a flower, in gold)
            x, y = at(-0.1, 0.7)
            T.herringbone(img, X, Y, px, top.astype(np.float32), 0.05, 0.0022, 0.007)
            T.paint(img, T.inside(np.hypot(X - x, Y - y) - 0.019, px), (0.84, 0.68, 0.3))
            T.kamon(img, X, Y, px, x, y, 0.015, (0.16, 0.16, 0.22), "hana")
            T.light(img, T.cover(np.hypot(X - x, Y - y) - 0.019, 0.0008, px), 0.4)
    elif kind == "schoolboy":
        T.herringbone(img, X, Y, px, ones, 0.05, 0.0022, 0.007)
        if way == 0:
            # (the gakuran's school badge on its stand collar, the collar's hook, its front's hidden placket, the trousers' crease)
            x, y = at(0.08, 0.9)
            T.kamon(img, X, Y, px, x, y, 0.009, (0.86, 0.72, 0.36), "hana")
            T.paint(img, T.inside(T.box(X, Y, *at(0.0, 0.975), 0.004, 0.0025, 0.001), px), (0.75, 0.76, 0.78))
            T.stitch(img, np.where(V < 0.84, np.abs(DU * g["XS"] - 0.012), 9.0), Y, px, (0.2, 0.22, 0.28), every=0.006)
        else:
            x, y = at(-0.1, 0.7)
            T.paint(img, T.inside(np.hypot(X - x, Y - y) - 0.019, px), (0.84, 0.68, 0.3))
            T.kamon(img, X, Y, px, x, y, 0.015, (0.14, 0.16, 0.24), "igeta")
            T.light(img, T.cover(np.hypot(X - x, Y - y) - 0.019, 0.0008, px), 0.4)
        for sd in (-1, 1):
            d_ = (DU - sd * 0.07) * g["XS"]
            T.light(img, bot * T.cover(d_, 0.0008, px), 0.15)
    elif kind == "grandma":
        if way == 0:
            knit(top & (V > WAIST - 0.04), 0.2)
            T.twill(img, X, Y, px, (V < WAIST - 0.04).astype(np.float32), 0.06, 0.002)
        else:
            cotton(top)
            T.heather(img, bot.astype(np.float32), 0.06)
    elif kind == "grandpa":
        if way == 0:
            cotton(V > WAIST - 0.02)
            T.herringbone(img, X, Y, px, (~T_vee(DU, V, NECK, 0.36, 0.11) & (V > WAIST - 0.02)).astype(np.float32), 0.06, 0.0025, 0.008)
            # (the vest's edge pick-stitched, its back a satin lining's sheen)
            for sd in (-1, 1):
                d_ = (DU - sd * 0.07) * g["XS"]
                T.light(img, bot * T.cover(d_, 0.0008, px), 0.15)
        else:
            knit(top, 0.16)
            rib_band(top & (V < WAIST + 0.05))
            rib_band(V > NECK - 0.03)
    elif kind == "kid":
        if way == 0:
            # (a jersey tee: its fine knit, the neck's rib, a twin-needle hem; the shorts' elastic waist gathered)
            knit(top, 0.08, 0.0025)
            rib_band(V > NECK - 0.025)
            hem_stitch(WAIST + 0.012, top)
            T.shade(img, bot * (V > WAIST - 0.035) * (np.mod(g["U"] / 0.012, 1.0) < 0.35), 0.15)
        else:
            rib_band(V < 0.05)
            rib_band(V > NECK - 0.025)
    elif kind == "uncle":
        if way == 0:
            # (an aloha shirt's rayon, its sheen; coconut buttons; the trousers' cotton)
            placket_buttons((0.5, 0.6, 0.7, 0.8), (0.5, 0.36, 0.22), 0.0, 0.0048, holes=2)
            T.twill(img, X, Y, px, (V < WAIST - 0.03).astype(np.float32), 0.06, 0.002)
        else:
            knit(top, 0.1, 0.003)
            # (his haramaki's ribs round his belly)
            rib_band((V > WAIST - 0.06) & (V < WAIST + 0.1), 0.25)
    elif kind == "collegeStudent":
        if way == 0:
            # (a brushed flannel's soft weave; the jeans')
            T.heather(img, top.astype(np.float32), 0.1)
            T.twill(img, X, Y, px, top.astype(np.float32), 0.05, 0.0025)
            placket_buttons((0.47, 0.55), (0.92, 0.9, 0.85), 0.09, 0.004)
            jeans(bot)
        else:
            T.heather(img, top.astype(np.float32), 0.12)
            rib_band(top & (V < WAIST + 0.04))
            jeans(bot)
    elif kind in ("yukataLady",):
        # (the obi's weave and sheen; the yukata's cotton; the back seam)
        obi_weave(0.42, 0.58)
        cotton(ones.astype(bool), 0.05)
        cb = (0.5 - np.abs(DU)) * g["XS"]
        T.seam(img, np.where((V < 0.42) | (V > 0.58), cb, 9.0), Y, px, None, k=0.2)
    elif kind == "delinquent":
        if way == 0:
            # (the long gakuran's wool; its back seam; the swirl across its back embroidered in gold)
            T.embroider(img, X, Y, px, T.colour_mask(img, "#d8a830", 0.2) * (np.abs(DU) > 0.3))
            T.herringbone(img, X, Y, px, ones, 0.05, 0.0022, 0.007)
            cb = (0.5 - np.abs(DU)) * g["XS"]
            T.seam(img, np.where(V < 0.84, cb, 9.0), Y, px, None, k=0.3)
        else:
            rib_band(V < 0.05)
    elif kind == "bosozoku":
        # (the tokkōfuku's slogans and the sukajan's tiger embroidered: satin stitches, raised off the cloth)
        if way == 0:
            ink = "#c8302a" if n == 0 else "#e0b040"
            T.embroider(img, X, Y, px, T.colour_mask(img, ink) * (V > 0.45) * (np.abs(DU - 0.12) < 0.04))
        else:
            disc = np.hypot(0.5 - np.abs(DU), (V - 0.6) * 0.42) < 0.115
            T.embroider(img, X, Y, px, disc * (T.colour_mask(img, col_at(0.3, 0.45), 0.3) < 0.3), every=0.0013, k=0.3)
        if way == 1:
            rib_band(V < 0.05)
            rib_band(V > NECK - 0.03)
    elif kind == "foreignTourist":
        knit(top, 0.07, 0.0025)
        rib_band(V > NECK - 0.025)
        T.twill(img, X, Y, px, bot.astype(np.float32), 0.08, 0.002)
        # (cargo shorts: a flap pocket on either thigh)
        for sd in (-1, 1):
            x, y = at(sd * 0.22, WAIST - 0.22)
            T.pocket(img, X, Y, px, x, y, 0.06, 0.07, thread=_thread_for(col_at(0.2, 0.2)), flap=0.02, button=(0.3, 0.26, 0.2))
    elif kind == "maidCoser":
        cotton(ones.astype(bool), 0.04)
        if way == 0:
            # (the apron's lace hem: a row of little holes in a scallop over its hem)
            band = (np.abs(DU) < 0.16) & (V < 0.07) & (V > 0.03)
            gx = np.mod(X / 0.006, 1.0) - 0.5
            T.shade(img, band * T.inside(np.hypot(gx * 0.006, Y - 0.032) - 0.0016, px), 0.5)
            T.shade(img, band * T.cover(Y - 0.042 - 0.002 * np.cos(gx * 2 * math.pi), 0.0006, px), 0.3)
    elif kind == "gyaru":
        knit(top, 0.1, 0.003)
        jeans(bot, (0.9, 0.75, 0.4))
    elif kind == "housewife":
        if way == 0:
            knit(~ap_mask(DU, V, WAIST, 0.18, 0.64, 0.12), 0.14)
            # (her apron's edge bound in a bias tape of the gingham's colour, stitched down; its straps' and its pocket's seams)
            tape = (0.78, 0.25, 0.17) if n % 2 == 0 else (0.17, 0.29, 0.54)
            sd = np.minimum(np.maximum(np.abs(X) - 0.18 * g["XS"], Y - (WAIST + 0.04) * g["BODY_TOP"]),
                            np.maximum(np.abs(X) - 0.12 * g["XS"], Y - 0.64 * g["BODY_TOP"]))
            sd = np.maximum(sd, -Y + 0.004)
            T.paint(img, T.inside(sd, px) * (1 - T.inside(sd + 0.0045, px)), tape, 0.9)
            T.stitch(img, np.abs(sd + 0.0062), X + Y, px, tuple(np.asarray(tape) * 0.8))
            T.pressed_edge(img, sd, px, lift_k=0.0, shade_k=0.3)
            cotton(ap_mask(DU, V, WAIST, 0.18, 0.64, 0.12), 0.05)
            x, y = at(0.0, 0.3)
            T.stitch(img, np.where(Y < y + 0.012, np.abs(T.box(X, Y, x, y, 0.07 * g["XS"] - 0.003, 0.04 * g["BODY_TOP"] - 0.003, 0.003)), 9.0), X + Y, px, tape)
        else:
            knit(np.abs(DU) > 0.07, 0.14)
            T.rib_knit(img, X, Y, px, ((np.abs(np.abs(DU) - 0.077) < 0.009) & top).astype(np.float32), 0.3, 0.0028)
            T.placket(img, X, Y, px, 0.0, yw, yn - 0.03, 0.014)
            placket_buttons((0.52, 0.6, 0.68, 0.76), (0.97, 0.96, 0.93), 0.0, 0.0035)
    elif kind == "taxiDriver":
        # (his uniform: its wool, the trousers' crease; the vest's welt pockets, a pen in his shirt's; the jacket's company emblem a wheel)
        T.herringbone(img, X, Y, px, ones, 0.05, 0.0022, 0.007)
        if way == 0:
            for sd in (-1, 1):
                T.welt(img, X, Y, px, *at(sd * 0.1, 0.5), 0.05 * g["XS"])
            x, y = at(0.12, 0.64)
            T.paint(img, T.inside(T.box(X, Y, x, y, 0.0026, 0.012, 0.0026), px), (0.1, 0.1, 0.12))
            T.paint(img, T.inside(T.box(X, Y, x, y - 0.004, 0.0008, 0.011, 0.0006), px), (0.8, 0.8, 0.82))
        else:
            x, y = at(-0.11, 0.7)
            T.kamon(img, X, Y, px, x, y, 0.009, (0.88, 0.74, 0.36), "hiki")
        for sd in (-1, 1):
            d_ = (DU - sd * 0.07) * g["XS"]
            T.light(img, bot * T.cover(d_, 0.0008, px), 0.15)
    elif kind == "nurse":
        cotton(ones.astype(bool), 0.05)
        if way == 0:
            # (pens in her breast pocket beside the one she has)
            pens(0.095, 0.655)
    elif kind == "constructionWorker":
        T.twill(img, X, Y, px, ones, 0.1, 0.0024, heather=0.06)
        if way == 0:
            # (the vest's mesh: its knit open in little holes, the shirt's dark showing through; its reflective bands' segments)
            vest = (V > WAIST - 0.02) & ~T_vee(DU, V, NECK, 0.3, 0.09)
            gx, gy = np.mod(X / 0.0042, 1.0) - 0.5, np.mod(Y / 0.0042 + 0.5 * (np.floor(X / 0.0042) % 2), 1.0) - 0.5
            T.shade(img, vest * T.inside(np.hypot(gx, gy) * 0.0042 - 0.0011, px) * ~((np.abs(V - 0.55) < 0.013) | (np.abs(V - 0.69) < 0.013)), 0.3)
            for v_ in (0.55, 0.69):
                band = vest & (np.abs(V - v_) < 0.012)
                T.shade(img, band * T.cover(np.mod(X, 0.05) - 0.025, 0.0006, px), 0.3)
                T.light(img, band * (np.mod((X + Y * 3) / 0.006, 1.0) < 0.2), 0.25)
                T.stitch(img, np.where(vest, np.abs(np.abs(Y - v_ * g["BODY_TOP"]) - 0.0068), 9.0), X, px, (0.6, 0.66, 0.2), every=0.004)
        else:
            T.zipper(img, X, Y, px, 0.0, yw, yn - 0.015, "#c8ccd0", tape=tuple(col_at(0.02, 0.6) * 0.8))
        for sd in (-1, 1):
            x, y = at(sd * 0.2, WAIST - 0.25)
            T.pocket(img, X, Y, px, x, y, 0.065, 0.075, thread=_thread_for(col_at(0.2, 0.2)), flap=0.022, button=(0.3, 0.3, 0.3))
    elif kind == "marketWorker":
        if way == 0:
            T.leather(img, X, Y, px, (np.abs(DU) < 0.2).astype(np.float32), 0.08)
        cotton(ones.astype(bool), 0.05)
    elif kind == "bandman":
        if way == 0:
            T.leather(img, X, Y, px, top.astype(np.float32), 0.22)
            jeans(bot, (0.5, 0.5, 0.55))
        else:
            T.heather(img, top.astype(np.float32), 0.1)
            T.twill(img, X, Y, px, top.astype(np.float32), 0.05, 0.0025)
            jeans(bot)
    elif kind == "offShiftChef":
        cotton(ones.astype(bool), 0.06)
        if way == 0:
            # (his name embroidered in navy over his heart (two lines of stitches: too small to read), a thermometer pocket at his sleeve's
            # side; the trousers' houndstooth softer)
            x, y = at(-0.14, 0.76)
            for i, w_ in enumerate((0.032, 0.022)):
                T.paint(img, T.cover(Y - (y - i * 0.009), 0.0014, px) * (np.abs(X - x) < w_) * (np.mod(X / 0.0022, 1.0) < 0.7), (0.16, 0.22, 0.42))
    elif kind == "ama":
        cotton(ones.astype(bool), 0.06)
        if way == 0:
            # (the blouse's front placket stitched down either side of its buttons)
            T.stitch(img, np.where((V > WAIST) & (V < NECK - 0.04), np.abs(np.abs((DU - 0.012) * g["XS"]) - 0.009), 9.0), Y, px,
                     _thread_for(col_at(0.03, 0.6), 0.25))
        else:
            # (the vest's quilting sewn: a running stitch down each of its slanting seams, the thread a shade off the vest)
            vc = (0.43, 0.14, 0.2) if n % 2 == 0 else (0.15, 0.21, 0.36)
            vm = (T.colour_mask(img, vc, 0.3) > 0.2) & (V > WAIST - 0.06)
            U_ = g["U"]
            for sg in (1, -1):
                q = ((U_ + sg * V * 0.42) / 0.04) % 1.0
                d = np.minimum(q, 1 - q) * 0.04 * g["XS"] * 0.92
                T.stitch(img, np.where(vm, d, 9.0), (U_ - sg * V * 0.42) * g["XS"], px, tuple(np.asarray(vc) * 1.45), every=0.005, a=0.55)
    # (every one: its hem turned up and stitched round, its side seams pressed)
    for sd in (-1, 1):
        ds = (np.abs(DU) - 0.25) * g["XS"]
        T.light(img, T.cover(np.abs(ds) - 0.003, 0.0015, px) * (V < 0.57), 0.06)
    hem_stitch(0.05)
    # (the dye a touch uneven over the whole cloth, as a real one's is, not one flat colour; its seed from the kind's name by crc32, the
    # same every run: Python's own hash() of a string is new each run, so every build painted every picture over again)
    T.mottle(img, 0.035, seed=zlib.crc32(kind.encode()) % 997 + n)


def folk_relief(U, V, DU, NECK):
    """(for the customers' one normal map) the seams every one of their clothes has, as a height: the side seams sunk from under the arms
    down (not above: the sleeves take the picture's sides there, round them), the shoulder seam, the cloth either side of each a touch raised; the hem's turned edge"""
    h = np.zeros(V.shape, np.float32)
    w = 1.0 / U.shape[1]
    for s_ in (-1, 1):
        d = np.abs(DU - s_ * 0.25)
        h -= (np.exp(-(d / (w * 0.9)) ** 2) - 0.35 * np.exp(-((d - w * 2.2) / (w * 1.2)) ** 2)) * (V < 0.57) * 0.9
    dv = np.abs(V - 0.935)
    h -= (np.exp(-(dv / (1.5 / V.shape[0])) ** 2)) * 0.6
    return h


def ap_mask(DU, V, WAIST, half=0.18, top=0.64, bib=0.13):
    """folk.py's apron_mask: its skirt and its bib"""
    return ((np.abs(DU) < half) & (V < WAIST + 0.04)) | ((np.abs(DU) < bib) & (V >= WAIST + 0.04) & (V < top))


def T_vee(DU, V, NECK, depth, half):
    tip = NECK - depth
    return (V > tip) & (np.abs(DU) < half * (V - tip) / depth)
