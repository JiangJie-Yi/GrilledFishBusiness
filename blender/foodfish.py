"""The grill's whole fish and its fillets (items 1824, 1831; food.py's list, foodkit.py's surfaces)."""
import math

import numpy as np

from foodkit import (F32, SIDE, TAU, Food, Lathe, Part, cells, crc, curve, cushion, even_rings, fbm, finish, lens, loft, mix, noise, ramp, round_rod, slab, smooth, squircle,
                     tube, turned, unit, xyz)


# =====================================================================
# Whole fish, salt-grilled (塩焼き)
# =====================================================================

# (a food drawn with its back or its skin toward +Z, turned over about its length: on its plate that's the far side from its customer)
AWAY = turned("x", 180)


def scale_rows(x, a, pitch):
    """a fish's scales over (x along it, a round it): how far over its scale each point is toward its free edge (0..1), and each scale's own
    number: a scale nearer the head lies over the one behind it"""
    X, Y = x / pitch, a / (pitch * 0.5)
    best = np.full(X.shape, 1e9, F32)
    over = np.zeros(X.shape, F32)
    who = np.zeros(X.shape, F32)
    j0, i0 = np.floor(Y), np.floor(X)
    for dj in (-1, 0, 1, 2):
        j = j0 + dj
        off = np.mod(j, 2) * 0.5
        for di in (-1, 0, 1):
            cx = i0 + di + off
            d = np.hypot(X - cx, (Y - j) * 0.5)
            hit = (d < 0.66) & (cx < best)
            best = np.where(hit, cx, best)
            over = np.where(hit, d / 0.66, over)
            who = np.where(hit, np.mod(cx * 12.9898 + j * 78.233, 1.0), who)
    return over, who


def fin(owner, sheet, nu, nv, name, thick=0.0045, us=None, vs=None, salt=0.75, rays=9.0, tone=(0.93, 0.76, 0.5)):
    """a fin: sheet(a, b) its middle over a along its root and b out to its tip (thickest at its root, let into the body; its two faces
    meeting at its ends and its tip)"""
    def th(a, b):
        return thick * np.clip(4 * a * (1 - a), 0, 1) ** 0.4 * np.clip(1 - b, 0, 1) ** 0.6
    seed = crc(owner + name)

    def ab(q):
        # (a and b as the front sheet has them, whichever side)
        return np.where(q.tag.endswith("back"), 1 - q.u, q.u), q.v

    def relief(q):
        a, b = ab(q)
        ray = 0.5 + 0.5 * np.cos(a * rays * TAU)
        d1, _, who = cells(q.p, 70, seed)
        return 0.0016 * (ray - 0.5) * smooth(0.0, 0.2, b) + 0.0024 * smooth(0.5, 0.18, d1) * (who > 0.45) * salt

    def paint(q):
        a, b = ab(q)
        ray = 0.5 + 0.5 * np.cos(a * rays * TAU)
        base = mix(np.asarray(tone, F32) * np.asarray((0.74, 0.62, 0.5), F32), tone, ray)
        d1, _, who = cells(q.p, 70, seed)
        crust = fbm(q.p, 26, seed + 4, 3)
        s = np.clip(smooth(0.42, 0.22, d1) * (who > 0.45) + smooth(0.48, 0.6, crust) * 0.85, 0, 1) * salt
        col = mix(base, mix((0.95, 0.93, 0.88), (1, 0.995, 0.98), who), s)
        burn = np.clip(0.36 + 0.5 * smooth(0.5, 1.0, b + 0.35 * (fbm(q.p, 20, seed + 2, 3) - 0.5)), 0, 1) * (1 - 0.96 * s)
        return finish(q, col, hollow=0.4), 0.62 - 0.2 * (1 - s), burn, q.cav * 0.3
    return Part(lens(sheet, th, nu, nv, name, us, vs), paint, relief, seed=seed, name=name, dense=0.8)


class Fish:
    """a species' body and how it's drawn: w runs 0 at the snout to 1 at the tail's root, k -1 on the belly to 1 along the back

    (its eye is only a little over the middle of its side: laid on its plate with its belly to the customer, one a third of the way up its back
    was over the crest of its head from their place, and the fish looked to have none)"""

    def __init__(self, name, length, height, thick, top, under, wide, tail=(0.15, 0.10, 0.45), root=0.032, wave=0.014, eye=(0.105, 0.2, 0.019), gill=0.245,
                 mouth=(0.075, -0.3), scale=0.013, scale_h=0.0008, cuts=(), rings=None, fins=(), skin=None, pectoral=(0.27, -0.3, 0.1, 0.05, 18),
                 snout=0.085, scutes=None, blister=52, seed=None, side=SIDE, tail_at=(2, 0.42), raw=(0.84, 0.95, 1.08), salt=0.72, char=0.0,
                 bars=None, blistered=1.0, cool=0.0):
        self.__dict__.update(locals())
        self.sd = crc(name) if seed is None else seed
        self.Lb = length - tail[0] * 0.9
        self.x0 = -length / 2
        self.top, self.under, self.wide = curve(*top), curve(*under), curve(*wide)

    def zc(self, x):
        """the little swim in it, seen from its side (踊り串: run on its stick in a wave)"""
        t = (np.asarray(x) - self.x0) / self.length
        return self.wave * np.sin((t * 1.35 + 0.06) * TAU) * smooth(0.0, 0.25, t)

    def _end(self, w):
        # (both ends drawn round, not to a point)
        a, b = np.clip(w / self.snout, 0, 1), np.clip((1 - w) / 0.03, 0, 1)
        return np.sqrt(np.maximum(1 - (1 - a) ** 2, 0)) * np.sqrt(np.maximum(1 - (1 - b) ** 2, 0))

    def half(self, w):
        e = self._end(w)
        return self.top(w) * self.height / 2 * e, self.under(w) * self.height / 2 * e, self.wide(w) * self.thick / 2 * e

    def body(self, u, w):
        x = self.x0 + w * self.Lb
        up, dn, wd = self.half(w)
        c, s = np.cos(u * TAU), np.sin(u * TAU)
        # (flat-sided a little; its belly's edge finer than its back)
        y = np.sign(c) * np.abs(c) ** 0.86 * wd * (1 - 0.16 * np.maximum(-s, 0) ** 2 - 0.06 * np.maximum(s, 0) ** 2)
        return xyz(x, y, np.where(s >= 0, up, dn) * s + self.zc(x))

    def where(self, p):
        """a skin's point as (w, k, side, how far round from its side in units)"""
        w = np.clip((p[..., 0] - self.x0) / self.Lb, 0, 1)
        up, dn, _ = self.half(np.clip(w, 0.004, 0.996))
        z = p[..., 2] - self.zc(p[..., 0])
        k = np.clip(np.where(z >= 0, z / np.maximum(up, 1e-4), z / np.maximum(dn, 1e-4)), -1, 1)
        return w, k, np.sign(p[..., 1]), np.arcsin(k) / (math.pi / 2) * self.height * 0.55

    def gill_at(self, k):
        return self.gill + 0.115 * (np.sqrt(np.clip(1 - (k + 0.08) ** 2 * 0.86, 0, 1)) - 0.72)

    def cut(self, p, c, side):
        """a scored cut (飾り包丁): how far along it (-1..1) and across it (-1..1 its lips)"""
        wc, kc, long, wide, tilt = c
        x = p[..., 0] - (self.x0 + wc * self.Lb)
        z = p[..., 2] - self.zc(p[..., 0]) - kc * self.height / 2
        a = math.radians(tilt)
        al = (x * math.cos(a) + z * math.sin(a)) / (long / 2)
        ac = -x * math.sin(a) + z * math.cos(a) - 0.006 * (1 - al * al)
        return al, ac / np.maximum(wide / 2 * np.sqrt(np.clip(1 - al * al, 0, 1)), 1e-4), ac

    def bar(self, p, w, k):
        """seared across in bars where it lay on the iron (焼き目), each a little crooked and broken where its skin stood off it: how much of one
        each point is"""
        pitch, wide, tilt = self.bars
        a = math.radians(tilt)
        x, z = p[..., 0] - self.x0, p[..., 2] - self.zc(p[..., 0])
        s = (x * math.sin(a) - z * math.cos(a)) / pitch + 0.3 * (fbm(p, 8, self.sd + 91, 2) - 0.5)
        half = wide / 2 * (0.5 + 1.0 * fbm(p, 32, self.sd + 92, 3))
        here = smooth(1.3, 0.65, np.abs(s - np.floor(s) - 0.5) * pitch / half)
        return here * smooth(0.28, 0.44, fbm(p, 15, self.sd + 93, 3)) * smooth(1.0, 0.8, np.abs(k)) * smooth(self.gill + 0.03, self.gill + 0.07, w) * smooth(0.97, 0.9, w)

    def pec(self, p):
        """the fin at its breast, laid back flat on its side: how far out along it (0 its root .. 1 its tip) and across (-1..1)"""
        wa, ka, long, wide, droop = self.pectoral
        x = p[..., 0] - (self.x0 + wa * self.Lb)
        z = p[..., 2] - self.zc(p[..., 0]) - ka * self.height / 2
        a = math.radians(droop)
        al = (x * math.cos(a) - z * math.sin(a)) / long
        ac = (x * math.sin(a) + z * math.cos(a)) / (wide / 2 * np.clip(0.42 + 1.5 * np.clip(al, 0, 1) - 1.0 * np.clip(al, 0, 1) ** 2.4, 0.2, 1))
        tip = 1 - 0.3 * np.clip(ac, -1, 1) ** 2 + 0.16 * ac
        return al, ac, smooth(-0.03, 0.02, al) * smooth(tip + 0.025, tip - 0.025, al) * smooth(1.06, 0.94, np.abs(ac))

    def relief(self, q):
        p = q.p
        w, k, side, a = self.where(p)
        h = (fbm(p, 9, q.seed, 2) - 0.5) * 0.006 * smooth(0.02, 0.2, w)
        over, _ = scale_rows(p[..., 0] - self.x0, a, self.scale)
        on = smooth(self.gill_at(k) + 0.005, self.gill_at(k) + 0.04, w)
        h += (over ** 2 - 0.4) * self.scale_h * on
        # the gill cover standing over the body, its edge and the plate before it
        g = self.gill_at(k)
        low = smooth(0.97, 0.72, np.abs(k))
        x = p[..., 0] - self.x0 - g * self.Lb
        h += 0.0072 * smooth(0.0035, -0.0075, x) * smooth(-0.075, -0.012, x) * low
        h -= 0.0036 * np.exp(-((x - 0.0058) / 0.0052) ** 2) * low
        g2 = self.gill * 0.7 + 0.035 * np.cos(np.clip(k, -1, 1) * 1.6)
        h += 0.0016 * smooth(0.004, -0.004, (w - g2) * self.Lb) * smooth(-0.05, -0.01, (w - g2) * self.Lb) * smooth(0.8, 0.45, np.abs(k + 0.1))
        # its mouth, a little open, and the jaw's line under it
        x, z = p[..., 0] - self.x0, p[..., 2] - self.zc(p[..., 0])
        ml, mk = self.mouth
        zm = mk * self.height / 2 * np.clip(x / (ml * self.Lb), 0, 1.2) ** 0.8 * 0.55
        h -= 0.0075 * np.exp(-((z - zm) / 0.0042) ** 2) * smooth(ml * 1.05, ml * 0.82, w)
        # its eye, a round bead in its socket
        we, ke, er = self.eye
        d = np.hypot(x - we * self.Lb, z - ke * self.height / 2)
        h += np.where(d < er, 0.0065 * np.sqrt(np.clip(1 - (d / er) ** 2, 0, 1)), 0) - 0.0026 * np.exp(-((d - er * 1.13) / (er * 0.16)) ** 2)
        # the lateral line
        kl = self.lateral(w)
        h -= 0.0009 * np.exp(-((k - kl) / 0.022) ** 2) * smooth(g + 0.01, g + 0.05, w)
        if self.scutes:
            sc, tooth = self.scute(p, w, k)
            h += sc * (0.0022 + 0.0034 * tooth)
        # (scored: the skin drawn back off the cut and curled at its lips, the flesh risen white in it as it sets)
        for c in self.cuts:
            al, ac, raw = self.cut(p, c, side)
            b, on2 = np.abs(ac), smooth(1.0, 0.82, np.abs(al))
            h -= 0.0075 * np.exp(-((b - 0.9) / 0.17) ** 2) * on2
            h += (0.0038 * (1 - np.clip(b / 0.8, 0, 1) ** 2) + 0.0016 * (noise(p, (26, 60, 60), self.sd + 77) - 0.5) - 0.0012) * (b < 0.8) * on2
            h += 0.0044 * np.exp(-((b - 1.42) / 0.34) ** 2) * smooth(1.12, 0.8, np.abs(al))
        al, ac, fin = self.pec(p)
        h = h * (1 - fin * 0.7) + fin * (0.0062 + 0.0012 * np.cos(ac * 13) * smooth(0.05, 0.4, al))
        # the skin drawn up in little blisters where the fire's caught it
        d1, _, who = cells(p, self.blister, q.seed + 3)
        h += 0.0016 * self.blistered * smooth(0.55, 0.15, d1) * smooth(0.5, 0.72, fbm(p, 11, q.seed + 8, 3)) * on * (who > 0.35)
        if self.bars:
            h -= 0.0014 * self.bar(p, w, k)
        return h

    def lateral(self, w):
        return 0.1 + 0.34 * np.exp(-((w - self.gill) / 0.2) ** 2)

    def scute(self, p, w, k):
        """a horse mackerel's scutes (ぜいご), the row of keeled plates along its side to the tail: how much of one each point is, and how far
        toward its keel's tooth"""
        w0, pitch = self.scutes
        half = 0.0105 * smooth(w0, w0 + 0.2, w) * smooth(1.0, 0.93, w) + 1e-5
        z = (k - self.lateral(w)) * self.half(np.clip(w, 0.004, 0.996))[0]
        x = (p[..., 0] - self.x0) / pitch
        return smooth(1.0, 0.75, np.abs(z) / half) * (w > w0), (x - np.floor(x)) * np.clip(1 - np.abs(z) / half, 0, 1)

    def paint(self, q):
        p = q.p
        w, k, side, a = self.where(p)
        g = self.gill_at(k)
        over, who = scale_rows(p[..., 0] - self.x0, a, self.scale)
        blot = fbm(p, 14, q.seed + 31, 4)
        col, gloss = self.skin(self, q, w, k, over, who)
        # the head: smoother, its cover a little bronzed, a dark crease behind its edge
        on = smooth(g + 0.004, g - 0.004, w)
        col = mix(col, col * np.asarray((0.96, 0.9, 0.78), F32), on * 0.5)
        x = p[..., 0] - self.x0 - g * self.Lb
        low = smooth(0.97, 0.72, np.abs(k))
        crease = np.exp(-(np.maximum(x - 0.003, (0.003 - x) * 2.2) / 0.0072) ** 2) * low
        col = mix(col, (0.25, 0.13, 0.09), crease * 0.8)
        col = mix(col, (1.0, 0.93, 0.8), np.exp(-((x + 0.006) / 0.0045) ** 2) * low * 0.35)
        x, z = p[..., 0] - self.x0, p[..., 2] - self.zc(p[..., 0])
        ml, mk = self.mouth
        zm = mk * self.height / 2 * np.clip(x / (ml * self.Lb), 0, 1.2) ** 0.8 * 0.55
        lips = np.exp(-((z - zm) / 0.0036) ** 2) * smooth(ml * 1.05, ml * 0.85, w)
        col = mix(col, (0.24, 0.08, 0.06), lips * 0.9)
        # what browns first: the back's ridge, the belly's edge, the head's crown, the blisters, the skin in patches
        burn = 0.42 + 0.5 * (blot - 0.5) * 1.6 + 0.16 * smooth(0.55, 1.0, np.abs(k)) + 0.1 * on * smooth(0.0, 0.8, k) + 0.3 * q.edge
        burn += self.char
        d1, _, wh = cells(p, self.blister, q.seed + 3)
        if self.scutes:
            sc, tooth = self.scute(p, w, k)
            col = mix(col, mix((0.62, 0.56, 0.38), (0.98, 0.93, 0.76), tooth), sc * 0.85)
        # (its back kept its blue, but where it's blistered or barred: `cool`)
        burn -= self.cool * smooth(0.08, 0.4, k) * on
        burn += 0.26 * self.blistered * smooth(0.5, 0.2, d1) * (wh > 0.35) * smooth(0.48, 0.7, fbm(p, 11, q.seed + 8, 3))
        if self.bars:
            burn = np.maximum(burn, 0.88 * self.bar(p, w, k))
        rough = np.clip(0.42 - 0.16 * gloss + 0.22 * (blot - 0.4), 0.16, 0.85)
        pool = q.cav
        # the cuts: the flesh showing white, its lips curled and browned
        for c in self.cuts:
            al, ac, raw = self.cut(p, c, side)
            inside = smooth(1.06, 0.94, np.abs(ac)) * (np.abs(al) < 1.0)
            grain = noise(p, (26, 60, 60), self.sd + 77)
            flesh = mix((1.0, 0.955, 0.86), (0.96, 0.84, 0.69), smooth(0.45, 0.9, grain))
            flesh = mix(flesh, (0.74, 0.46, 0.3), smooth(0.66, 0.98, np.abs(ac)) * 0.8)
            col = mix(col, flesh, inside)
            lip = np.exp(-((np.abs(ac) - 1.36) / 0.32) ** 2) * smooth(1.15, 0.9, np.abs(al))
            burn = burn * (1 - inside) + inside * (0.1 + 0.32 * smooth(0.55, 1.0, np.abs(ac)) + 0.2 * smooth(0.5, 0.8, fbm(p, 24, self.sd + 78, 2)))
            burn = np.maximum(burn, lip * 0.86)
            rough = np.where(inside > 0.5, 0.3, rough)
            q.cav = q.cav * (1 - 0.8 * inside)
            q.ao = q.ao + (1 - q.ao) * 0.6 * inside
        al, ac, fin = self.pec(p)
        ray = 0.5 + 0.5 * np.cos(ac * 13)
        fc = mix(mix((0.66, 0.44, 0.24), (0.95, 0.78, 0.52), ray), (0.86, 0.66, 0.42), smooth(0.4, 0.0, al))
        col = mix(col, fc, fin)
        burn = mix(burn, 0.3 + 0.55 * smooth(0.5, 1.0, al) + 0.3 * (blot - 0.5), fin)
        # (its shade on the side under it)
        al2, ac2, under = self.pec(p + np.asarray((-0.004, 0, 0.0085), F32))
        col = mix(col, col * np.asarray((0.5, 0.36, 0.3), F32), under * (1 - fin) * 0.75)
        # its eye: white in the heat, a dark pupil, a pale glint of its own
        we, ke, er = self.eye
        dx, dz = x - we * self.Lb, z - ke * self.height / 2
        d = np.hypot(dx, dz)
        ring = smooth(er * 1.32, er * 1.02, d)
        col = mix(col, (0.17, 0.12, 0.11), ring * 0.85)
        ball = smooth(er * 1.02, er * 0.92, d)
        eye = mix((0.95, 0.94, 0.9), (0.78, 0.76, 0.7), smooth(0.4, 1.0, d / er))
        eye = mix(eye, (0.05, 0.045, 0.05), smooth(er * 0.56, er * 0.46, d))
        eye = mix(eye, (1, 1, 1), smooth(er * 0.2, er * 0.12, np.hypot(dx + er * 0.2, dz - er * 0.22)))
        col = mix(col, eye, ball)
        burn = burn * (1 - ring)
        rough = np.where(ball > 0.5, 0.1, rough)
        # salt rubbed on (化粧塩): grains caught in the skin, thick along the back and the head
        d2, _, wh2 = cells(p, 88, q.seed + 41)
        salt = smooth(0.34, 0.24, d2) * (wh2 > self.salt) * smooth(0.35, 0.6, fbm(p, 7, q.seed + 5, 2) + 0.12 * smooth(0.2, 1, k)) * (1 - ring)
        col = mix(col, (0.98, 0.97, 0.94), salt * 0.9)
        rough = np.where(salt > 0.4, 0.5, rough)
        burn = burn * (1 - salt * 0.9)
        out = finish(q, col)
        out = mix(out, eye, ball * 0.85)
        return out, rough, np.clip(burn, 0, 1), np.clip(pool, 0, 1)

    # ---- fins, stiff with salt
    def fin(self, sheet, nu, nv, name, thick=0.0045, us=None, vs=None, salt=0.75, rays=9.0, tone=(0.93, 0.76, 0.5)):
        return fin(self.name, sheet, nu, nv, name, thick, us, vs, salt, rays, tone)

    def tail_fin(self):
        """the tail, spread and forked"""
        tl, ts, fork = self.tail
        xr = self.x0 + self.Lb - 0.012
        zr = float(self.zc(np.float32(xr)))
        sl = float((self.zc(np.float32(xr + 0.004)) - self.zc(np.float32(xr - 0.004))) / 0.008)

        def sheet(a, b):
            t = 2 * a - 1
            reach = tl * (1 - fork * (1 - np.abs(t) ** 1.25)) * (1 - 0.2 * smooth(0.78, 1.0, np.abs(t)))
            z = t * (self.root * 0.42 + (ts - self.root * 0.42) * (b ** 0.66) * (0.74 + 0.26 * b))
            x = b * reach
            return xyz(xr + x - z * sl, 0.004 * np.sin(b * 3) * b, zr + z + x * sl)
        n, mid = self.tail_at
        return self.fin(sheet, [2 * n, 2 * n, 4 * n] if n > 1 else 2, 2, "tail", 0.006, vs=[0, mid, 1], rays=11)

    def edge_fin(self, name, w0, w1, high, rake=0.55, under=False, spines=6, nu=3, nv=1, peak=0.3, salt=0.75):
        """a fin along its back (or under it), from w0 to w1, `high` at its tallest, its rays leaning back"""
        def sheet(a, b):
            # (a from the front back; for u x v out toward +y of a sheet standing up, the front sheet looks one way, the back the other)
            w = w0 + (w1 - w0) * a
            x = self.x0 + w * self.Lb
            up, dn, _ = self.half(w)
            crest = high * (0.55 + 0.45 * np.clip(a / peak, 0, 1) ** 0.6) * (1 - 0.5 * np.clip((a - peak) / (1 - peak), 0, 1) ** 0.9)
            tooth = 1 - 0.2 * np.abs(np.sin(a * spines * math.pi)) * b
            r = b * crest * tooth
            z = (up * 0.95 + r) if not under else -(dn * 0.95 + r)
            return xyz(x + rake * r, 0 * r, z + self.zc(x))
        return self.fin(sheet, nu, nv, name, 0.0042, rays=spines, salt=salt)

    def ends(self):
        """where its first ring and its last stand: as near its snout's tip as four quads round it go, one closing it; the same at its tail's root"""
        W = np.linspace(0.004, 0.5, 400)
        up, dn, wd = self.half(W)
        return float(W[np.argmax(np.pi * (up + dn + 2 * wd) / 2 > 2.3 * self.side)]), 0.98

    def parts(self, where=None, tag=""):
        rings = self.rings or even_rings(self.body, *self.ends(), side=self.side, thin=True)
        out = [Part(loft(self.body, [n for _, n in rings], [w for w, _ in rings]), self.paint, self.relief, seed=self.sd, name="body", raw=self.raw), self.tail_fin()]
        for f in self.fins:
            out.append(getattr(self, f[0])(*f[1], **f[2]))
        for p in out:
            p.name += tag
            if where is not None:
                p.where = np.asarray(where, F32)
        return out

    def food(self):
        # (on its plate: its head to the customer's left, its belly toward them, its back on the far side, 頭左腹手前)
        return Food(self.name, self.parts(AWAY))


def mackerel_skin(fish, q, w, k, over, who):
    """blue-green over the back in dark wavy bars, a bright line of silver, the belly a warm cream"""
    p = q.p
    wob = fbm(p, 18, q.seed + 1, 3)
    back = smooth(-0.02, 0.42, k + (wob - 0.5) * 0.18)
    flank = ramp((k + 1) / 2, (0.0, (0.95, 0.88, 0.74)), (0.28, (0.93, 0.9, 0.82)), (0.5, (0.82, 0.84, 0.82)), (0.62, (0.62, 0.72, 0.72)), (1, (0.5, 0.6, 0.6)))
    deep = ramp((k + 1) / 2, (0.5, (0.33, 0.52, 0.54)), (0.75, (0.17, 0.36, 0.41)), (1.0, (0.1, 0.22, 0.28)))
    col = mix(flank, deep, back)
    x = p[..., 0] - fish.x0
    bar = 0.5 + 0.5 * np.sin((x / 0.034 + 0.42 * np.sin(k * 9 + x * 21) + 0.9 * (wob - 0.5)) * TAU)
    bars = smooth(0.52, 0.8, bar) * smooth(0.04, 0.3, k + (wob - 0.5) * 0.25) * smooth(0.2, 0.3, w)
    col = mix(col, (0.045, 0.085, 0.12), bars * 0.86)
    # (a sheen of rose and gold along its side, as its silver takes the fire)
    col = mix(col, (0.93, 0.8, 0.62), np.exp(-((k + 0.12) / 0.2) ** 2) * 0.32)
    col = mix(col, col * 0.8, over ** 3 * 0.5)
    col = mix(col, col * 1.12, (who > 0.6) * 0.5)
    return np.clip(col, 0, 1), 0.75 * (1 - back * 0.4)


# (top and under: how much of its half height, w by w; wide: of its half thickness)
MACKEREL = dict(
    name="Mackerel", length=0.76, height=0.232, thick=0.17,
    top=[(0, 0.2), (0.05, 0.4), (0.14, 0.68), (0.26, 0.9), (0.4, 1.0), (0.55, 0.93), (0.72, 0.62), (0.88, 0.28), (1, 0.15)],
    under=[(0, 0.2), (0.05, 0.42), (0.14, 0.7), (0.28, 0.93), (0.42, 1.0), (0.58, 0.88), (0.74, 0.55), (0.88, 0.25), (1, 0.15)],
    wide=[(0, 0.24), (0.05, 0.46), (0.14, 0.78), (0.27, 0.97), (0.42, 1.0), (0.6, 0.84), (0.76, 0.5), (0.9, 0.24), (1, 0.05)],
    tail=(0.15, 0.115, 0.5), root=0.034, wave=0.016, eye=(0.115, 0.07, 0.0205), gill=0.25, mouth=(0.085, -0.36), scale=0.0125, scale_h=0.0007,
    cuts=[(0.42, 0.12, 0.165, 0.037, 60), (0.55, 0.1, 0.155, 0.035, 60), (0.675, 0.05, 0.115, 0.03, 60)],
    rings=[(0.014, 4), (0.05, 8), (0.105, 16), (0.17, 16), (0.235, 16), (0.305, 16), (0.375, 16), (0.445, 16), (0.515, 16), (0.585, 16), (0.655, 16), (0.735, 8), (0.82, 8), (0.905, 8), (0.98, 4)],
    fins=[("edge_fin", ("dorsal", 0.33, 0.52, 0.048), dict(spines=7, nu=4)), ("edge_fin", ("dorsal2", 0.63, 0.77, 0.036), dict(spines=5, nu=3)),
          ("edge_fin", ("anal", 0.62, 0.76, 0.036), dict(spines=5, nu=3, under=True)), ("edge_fin", ("pelvic", 0.33, 0.43, 0.04), dict(spines=4, nu=2, under=True, rake=1.0))],
    pectoral=(0.285, -0.32, 0.125, 0.062, 16),
    skin=mackerel_skin)


def mackerel():
    return Fish(**MACKEREL).food()


def saury_skin(fish, q, w, k, over, who):
    """steel blue over the back, parted sharp from a bright silver side; the tip of its beak yellow"""
    p = q.p
    wob = fbm(p, 15, q.seed + 1, 3) - 0.5
    back = smooth(0.1, 0.4, k + wob * 0.14)
    flank = ramp((k + 1) / 2, (0.0, (0.95, 0.91, 0.82)), (0.3, (0.92, 0.92, 0.89)), (0.52, (0.8, 0.86, 0.88)), (0.64, (0.5, 0.63, 0.72)), (1, (0.4, 0.52, 0.62)))
    deep = ramp((k + 1) / 2, (0.55, (0.2, 0.33, 0.45)), (0.76, (0.1, 0.17, 0.27)), (1.0, (0.06, 0.09, 0.15)))
    col = mix(flank, deep, back)
    # (a few faint blue blots along its side; its silver gone to straw where the fat's run)
    d, _, n = cells(p * np.asarray((1, 0.3, 1), F32), 26, q.seed + 5)
    col = mix(col, (0.3, 0.43, 0.55), smooth(0.4, 0.16, d) * (n > 0.68) * np.exp(-((k + 0.05) / 0.16) ** 2) * smooth(0.22, 0.34, w) * 0.6)
    col = mix(col, (0.93, 0.81, 0.58), np.exp(-((k + 0.42) / 0.28) ** 2) * 0.34)
    col = mix(col, (0.9, 0.68, 0.26), smooth(0.055, 0.01, w) * 0.75)
    col = mix(col, col * 0.86, over ** 3 * 0.35)
    return np.clip(col, 0, 1), 0.85 * (1 - back * 0.45)


# (long and lean, the sword its name writes (秋刀魚): over seven times as long as it's deep and flat-sided, its sides all but straight, its fins far back)
SAURY = dict(
    name="Saury", length=0.77, height=0.106, thick=0.07,
    top=[(0, 0.08), (0.045, 0.27), (0.11, 0.57), (0.21, 0.84), (0.36, 0.98), (0.6, 1.0), (0.75, 0.84), (0.88, 0.46), (1, 0.24)],
    under=[(0, 0.13), (0.045, 0.34), (0.11, 0.64), (0.21, 0.9), (0.36, 1.0), (0.62, 0.99), (0.77, 0.78), (0.88, 0.44), (1, 0.24)],
    wide=[(0, 0.12), (0.045, 0.34), (0.12, 0.7), (0.25, 0.95), (0.42, 1.0), (0.65, 0.93), (0.8, 0.66), (0.91, 0.36), (1, 0.08)],
    tail=(0.115, 0.064, 0.52), root=0.026, wave=0.017, eye=(0.088, 0.05, 0.0122), gill=0.186, mouth=(0.062, -0.05), scale=0.0082, scale_h=0.0004, snout=0.042,
    cuts=[(0.4, 0.06, 0.088, 0.023, 56), (0.53, 0.05, 0.088, 0.023, 56), (0.655, 0.04, 0.08, 0.021, 56)],
    fins=[("edge_fin", ("dorsal", 0.65, 0.76, 0.027), dict(spines=6, nu=2)), ("edge_fin", ("finlets", 0.79, 0.92, 0.0145), dict(spines=5, nu=2, peak=0.1)),
          ("edge_fin", ("anal", 0.63, 0.76, 0.026), dict(spines=6, nu=2, under=True)), ("edge_fin", ("finlets2", 0.79, 0.92, 0.0145), dict(spines=5, nu=2, peak=0.1, under=True))],
    # (its beak closed in four, eight round it from the eyes on: four, its head came out square, the eye drawn on over its crown)
    rings=[(0.0165, 4), (0.062, 8), (0.114, 8), (0.171, 8), (0.232, 8), (0.295, 8), (0.358, 8), (0.421, 8), (0.484, 8), (0.547, 8), (0.61, 8), (0.674, 8),
           (0.738, 8), (0.8, 4), (0.86, 4), (0.92, 4), (0.98, 4)],
    pectoral=(0.205, -0.14, 0.07, 0.027, 13), salt=0.8, char=0.02, bars=(0.056, 0.014, 106), blister=84, blistered=1.35, cool=0.2,
    skin=saury_skin)


def saury():
    return Fish(**SAURY).food()


def aji_skin(fish, q, w, k, over, who):
    """olive gold over the back, silver down its side with a shimmer of rose, a dark spot at the top of its gill cover"""
    p = q.p
    wob = fbm(p, 16, q.seed + 1, 3) - 0.5
    back = smooth(0.16, 0.62, k + wob * 0.2)
    flank = ramp((k + 1) / 2, (0.0, (0.96, 0.91, 0.8)), (0.3, (0.94, 0.92, 0.84)), (0.55, (0.86, 0.85, 0.74)), (0.7, (0.7, 0.7, 0.5)), (1, (0.55, 0.56, 0.38)))
    deep = ramp((k + 1) / 2, (0.55, (0.56, 0.57, 0.36)), (0.8, (0.34, 0.39, 0.25)), (1.0, (0.2, 0.25, 0.18)))
    col = mix(flank, deep, back)
    col = mix(col, (0.94, 0.72, 0.6), np.exp(-((k + 0.02) / 0.16) ** 2) * 0.24)
    col = mix(col, (0.98, 0.95, 0.84), (who > 0.55) * (1 - back) * 0.25)
    g = fish.gill_at(k)
    col = mix(col, (0.12, 0.12, 0.09), smooth(1.0, 0.55, np.hypot((w - g + 0.012) / 0.026, (k - 0.42) / 0.16)) * 0.85)
    col = mix(col, col * 0.84, over ** 3 * 0.5)
    return np.clip(col, 0, 1), 0.72 * (1 - back * 0.35)


AJI = dict(
    name="Aji", length=0.74, height=0.222, thick=0.156,
    top=[(0, 0.18), (0.05, 0.38), (0.13, 0.66), (0.24, 0.9), (0.36, 1.0), (0.52, 0.92), (0.7, 0.6), (0.86, 0.26), (1, 0.14)],
    under=[(0, 0.22), (0.05, 0.44), (0.14, 0.72), (0.27, 0.95), (0.4, 1.0), (0.56, 0.88), (0.72, 0.55), (0.87, 0.24), (1, 0.14)],
    wide=[(0, 0.24), (0.05, 0.46), (0.14, 0.78), (0.27, 0.98), (0.42, 1.0), (0.58, 0.85), (0.74, 0.52), (0.9, 0.24), (1, 0.05)],
    tail=(0.155, 0.118, 0.5), root=0.03, wave=0.016, eye=(0.115, 0.08, 0.0255), gill=0.262, mouth=(0.075, -0.3), scale=0.0115, scale_h=0.0006,
    cuts=[(0.47, 0.06, 0.135, 0.035, 60), (0.605, 0.0, 0.115, 0.032, 60)], scutes=(0.5, 0.0135),
    fins=[("edge_fin", ("dorsal", 0.31, 0.43, 0.05), dict(spines=6, nu=3)), ("edge_fin", ("dorsal2", 0.46, 0.84, 0.03), dict(spines=11, nu=6, peak=0.1)),
          ("edge_fin", ("anal", 0.54, 0.84, 0.028), dict(spines=9, nu=5, peak=0.1, under=True)), ("edge_fin", ("pelvic", 0.29, 0.38, 0.034), dict(spines=4, nu=2, under=True, rake=1.0))],
    pectoral=(0.3, -0.34, 0.135, 0.05, 14), salt=0.76,
    skin=aji_skin)


def aji():
    return Fish(**AJI).food()


def ayu_skin(fish, q, w, k, over, who):
    """olive brown over the back, its side gold, a yellow mark behind its gills, its belly pale"""
    p = q.p
    wob = fbm(p, 17, q.seed + 1, 3) - 0.5
    back = smooth(0.12, 0.74, k + wob * 0.24)
    flank = ramp((k + 1) / 2, (0.0, (0.96, 0.92, 0.82)), (0.3, (0.94, 0.88, 0.7)), (0.55, (0.88, 0.76, 0.46)), (0.72, (0.72, 0.62, 0.34)), (1, (0.55, 0.5, 0.28)))
    deep = ramp((k + 1) / 2, (0.55, (0.5, 0.48, 0.26)), (0.8, (0.34, 0.35, 0.2)), (1.0, (0.2, 0.22, 0.14)))
    col = mix(flank, deep, back)
    g = fish.gill_at(k)
    col = mix(col, (0.98, 0.79, 0.16), smooth(1.0, 0.4, np.hypot((w - g - 0.045) / 0.05, (k - 0.05) / 0.2)) * 0.8)
    col = mix(col, col * 0.88, over ** 3 * 0.35)
    return np.clip(col, 0, 1), 0.6 * (1 - back * 0.3)


AYU = dict(
    name="ExtraFish", length=0.74, height=0.2, thick=0.14,
    top=[(0, 0.2), (0.05, 0.4), (0.14, 0.66), (0.28, 0.9), (0.42, 1.0), (0.6, 0.92), (0.76, 0.64), (0.9, 0.34), (1, 0.24)],
    under=[(0, 0.22), (0.05, 0.44), (0.14, 0.72), (0.28, 0.95), (0.45, 1.0), (0.62, 0.9), (0.78, 0.6), (0.9, 0.34), (1, 0.24)],
    wide=[(0, 0.24), (0.05, 0.46), (0.14, 0.76), (0.28, 0.96), (0.45, 1.0), (0.62, 0.86), (0.78, 0.56), (0.9, 0.3), (1, 0.06)],
    tail=(0.14, 0.1, 0.42), root=0.036, wave=0.026, eye=(0.105, 0.07, 0.0185), gill=0.235, mouth=(0.09, -0.28), scale=0.0085, scale_h=0.0004,
    cuts=[(0.47, 0.1, 0.125, 0.03, 62), (0.61, 0.06, 0.11, 0.028, 62)],
    fins=[("edge_fin", ("dorsal", 0.4, 0.55, 0.046), dict(spines=8, nu=3)), ("edge_fin", ("adipose", 0.77, 0.83, 0.024), dict(spines=1, nu=2, rake=1.0)),
          ("edge_fin", ("anal", 0.64, 0.8, 0.036), dict(spines=8, nu=3, under=True)), ("edge_fin", ("pelvic", 0.47, 0.56, 0.034), dict(spines=4, nu=2, under=True, rake=1.0))],
    pectoral=(0.262, -0.42, 0.095, 0.042, 14), salt=0.66, char=0.03,
    skin=ayu_skin)


def ayu():
    return Fish(**AYU).food()


def nodoguro_skin(fish, q, w, k, over, who):
    """vermilion over the back, rose down its side to a silver belly, its big scales each edged"""
    p = q.p
    wob = fbm(p, 14, q.seed + 1, 3) - 0.5
    col = ramp((k + wob * 0.22 + 1) / 2, (0.0, (0.97, 0.9, 0.83)), (0.3, (0.97, 0.8, 0.72)), (0.55, (0.95, 0.56, 0.45)), (0.8, (0.86, 0.3, 0.21)), (1, (0.7, 0.18, 0.13)))
    col = mix(col, (1.0, 0.86, 0.76), (who > 0.6) * 0.22)
    col = mix(col, col * np.asarray((0.78, 0.6, 0.55), F32), over ** 3 * 0.7)
    on = smooth(0.32, 0.24, w)
    col = mix(col, (0.9, 0.36, 0.26), on * smooth(-0.6, 0.2, k) * 0.4)
    return np.clip(col, 0, 1), 0.62


NODOGURO = dict(
    name="Nodoguro", length=0.7, height=0.23, thick=0.164,
    top=[(0, 0.22), (0.05, 0.46), (0.13, 0.74), (0.25, 0.95), (0.36, 1.0), (0.52, 0.9), (0.7, 0.62), (0.86, 0.34), (1, 0.22)],
    under=[(0, 0.28), (0.05, 0.54), (0.14, 0.82), (0.27, 0.98), (0.38, 1.0), (0.54, 0.9), (0.7, 0.62), (0.86, 0.34), (1, 0.22)],
    wide=[(0, 0.28), (0.05, 0.52), (0.14, 0.82), (0.27, 0.99), (0.4, 1.0), (0.56, 0.86), (0.72, 0.56), (0.88, 0.3), (1, 0.06)],
    tail=(0.14, 0.116, 0.24), root=0.044, wave=0.012, eye=(0.125, 0.09, 0.031), gill=0.292, mouth=(0.11, -0.45), scale=0.0165, scale_h=0.001,
    cuts=[(0.5, 0.14, 0.15, 0.038, 60), (0.635, 0.08, 0.125, 0.034, 60)],
    fins=[("edge_fin", ("dorsal", 0.29, 0.74, 0.036), dict(spines=10, nu=7, peak=0.28)),
          ("edge_fin", ("anal", 0.62, 0.77, 0.036), dict(spines=5, nu=3, under=True)), ("edge_fin", ("pelvic", 0.33, 0.43, 0.034), dict(spines=4, nu=2, under=True, rake=1.0))],
    pectoral=(0.325, -0.4, 0.115, 0.052, 12), raw=(0.95, 0.88, 0.92),
    skin=nodoguro_skin)


def nodoguro():
    return Fish(**NODOGURO).food()


# ---- the little ones, a row of them run through side by side on the one stick (目刺し)

def raft(name, species, n, pitch, skew=4.0):
    """`n` fish lying across the stick beside each other, their heads all one way: each its own size and its own markings"""
    r = np.random.RandomState(crc(name))
    parts = []
    for i in range(n):
        s = dict(species, name=name, seed=crc(name) + 131 * i)
        k = 1 + 0.05 * (2 * r.rand() - 1)
        s["length"], s["height"], s["thick"] = s["length"] * k, s["height"] * (1 + 0.05 * (2 * r.rand() - 1)), s["thick"] * k
        s["eye"] = (s["eye"][0], s["eye"][1], s["eye"][2])
        f = Fish(**s)
        # (their backs up the stick, their heads to -Z: turned a quarter round to lie as a bundle on a plate, their heads come out on the
        # customer's left, their backs on the far side)
        at = turned([("x", 180), ("y", -90 + skew * (2 * r.rand() - 1))], 0, ((i - (n - 1) / 2) * pitch, 0.008 * (i % 2 * 2 - 1), 0.012 * (2 * r.rand() - 1)))
        parts += f.parts(at, str(i))
    return Food(name, parts)


def iwashi_skin(fish, q, w, k, over, who):
    """blue green over the back, silver below, a row of dark round spots along its side"""
    p = q.p
    wob = fbm(p, 22, q.seed + 1, 3) - 0.5
    back = smooth(0.14, 0.5, k + wob * 0.18)
    flank = ramp((k + 1) / 2, (0.0, (0.96, 0.92, 0.82)), (0.35, (0.93, 0.91, 0.85)), (0.55, (0.82, 0.85, 0.8)), (0.68, (0.55, 0.67, 0.66)), (1, (0.42, 0.55, 0.56)))
    deep = ramp((k + 1) / 2, (0.55, (0.27, 0.42, 0.44)), (0.8, (0.14, 0.26, 0.3)), (1.0, (0.08, 0.15, 0.19)))
    col = mix(flank, deep, back)
    x = (w - 0.33) / 0.083
    spot = np.hypot((x - np.round(x)) * 0.083 * fish.Lb, (k - 0.1) * fish.height / 2) / 0.0058
    col = mix(col, (0.12, 0.18, 0.22), smooth(1.15, 0.7, spot) * ((np.round(x) >= 0) & (np.round(x) <= 6)) * 0.9)
    col = mix(col, (0.94, 0.8, 0.56), np.exp(-((k + 0.4) / 0.3) ** 2) * 0.3)
    col = mix(col, col * 0.82, over ** 3 * 0.45)
    return np.clip(col, 0, 1), 0.78 * (1 - back * 0.4)


IWASHI = dict(
    name="Iwashi", length=0.335, height=0.092, thick=0.076, side=0.039,
    top=[(0, 0.2), (0.06, 0.44), (0.16, 0.76), (0.3, 0.97), (0.45, 1.0), (0.62, 0.86), (0.78, 0.56), (0.9, 0.32), (1, 0.24)],
    under=[(0, 0.24), (0.06, 0.5), (0.16, 0.82), (0.3, 1.0), (0.46, 1.0), (0.64, 0.8), (0.8, 0.5), (0.9, 0.3), (1, 0.24)],
    wide=[(0, 0.26), (0.06, 0.5), (0.16, 0.82), (0.3, 1.0), (0.46, 1.0), (0.64, 0.8), (0.8, 0.5), (0.9, 0.3), (1, 0.2)],
    tail=(0.062, 0.05, 0.5), root=0.016, wave=0.004, eye=(0.125, 0.06, 0.0118), gill=0.27, mouth=(0.09, -0.2), scale=0.0085, scale_h=0.0005, blister=70,
    fins=[("edge_fin", ("dorsal", 0.42, 0.55, 0.024), dict(spines=5, nu=2))], tail_at=(1, 0.5),
    pectoral=(0.31, -0.42, 0.05, 0.022, 10), salt=0.8, char=0.03,
    skin=iwashi_skin)


def iwashi():
    return raft("Iwashi", IWASHI, 5, 0.114)


def shishamo_skin(fish, q, w, k, over, who):
    """straw brown over the back, its side silver gone to gold, its belly round with roe and pale, the roe showing amber through it"""
    p = q.p
    wob = fbm(p, 24, q.seed + 1, 3) - 0.5
    back = smooth(0.2, 0.8, k + wob * 0.24)
    flank = ramp((k + 1) / 2, (0.0, (0.97, 0.88, 0.7)), (0.35, (0.94, 0.88, 0.74)), (0.6, (0.84, 0.77, 0.56)), (1, (0.62, 0.54, 0.34)))
    deep = ramp((k + 1) / 2, (0.55, (0.52, 0.45, 0.28)), (1.0, (0.28, 0.24, 0.16)))
    col = mix(flank, deep, back)
    roe = np.exp(-((w - 0.46) / 0.16) ** 2) * smooth(-0.1, -0.55, k)
    d, _, n = cells(p, 120, q.seed + 6)
    col = mix(col, mix((0.95, 0.7, 0.32), (0.99, 0.86, 0.55), n), roe * smooth(0.6, 0.2, d) * 0.6)
    return np.clip(col, 0, 1), 0.66


SHISHAMO = dict(
    name="Shishamo", length=0.335, height=0.086, thick=0.072, side=0.0415,
    top=[(0, 0.2), (0.06, 0.42), (0.16, 0.7), (0.3, 0.9), (0.45, 0.95), (0.62, 0.8), (0.78, 0.52), (0.9, 0.32), (1, 0.24)],
    under=[(0, 0.24), (0.06, 0.46), (0.16, 0.74), (0.3, 1.0), (0.46, 1.08), (0.62, 0.86), (0.78, 0.5), (0.9, 0.3), (1, 0.24)],
    wide=[(0, 0.28), (0.06, 0.5), (0.16, 0.78), (0.3, 1.0), (0.46, 1.04), (0.62, 0.8), (0.78, 0.5), (0.9, 0.3), (1, 0.2)],
    tail=(0.056, 0.044, 0.45), root=0.014, wave=0.004, eye=(0.12, 0.06, 0.0105), gill=0.25, mouth=(0.1, -0.24), scale=0.007, scale_h=0.0003, blister=74,
    fins=[("edge_fin", ("dorsal", 0.44, 0.56, 0.02), dict(spines=4, nu=2))], tail_at=(1, 0.5),
    pectoral=(0.285, -0.4, 0.042, 0.018, 12), salt=0.84, char=0.05,
    skin=shishamo_skin)


def shishamo():
    return raft("Shishamo", SHISHAMO, 5, 0.106, 3.0)


# =====================================================================
# Fillets (切り身)
# =====================================================================

class Fillet:
    """a thick cut across a fish's side: its broad faces the flesh, its skin along its back edge and drawn over onto them, its own colour cooked
    as raw (what tells one fish from another on a plate); fat at one end and thin and curled at the other (the belly). `sear`: how much its
    flesh browns, `char` its skin, in patches; `wrap`: how far down its faces the skin comes; `lines`: how deep the lines between its flakes are;
    `scorch`: how much of it the fire's caught (scorched)"""

    def __init__(self, name, flesh, skin, length=0.37, height=0.228, thick=0.122, seed=None, waves=9.7, bend=0.026, raw=(1, 1, 1), taper=(0.36, 0.52), n=5.0, bars=0.6,
                 sear=0.2, char=0.7, wrap=0.52, lines=1.0, scorch=0.0):
        self.raw, self.taper, self.n, self.bars, self.sear, self.char, self.wrap, self.lines, self.scorch = raw, taper, n, bars, sear, char, wrap, lines, scorch
        self.name, self.flesh, self.skinc, self.L, self.H, self.T = name, flesh, skin, length, height, thick
        self.seed = crc(name) if seed is None else seed
        self.waves, self.bend = waves, bend

    def shape(self, c):
        s = squircle(c, self.n)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        hi, lo = self.narrow((x + 1) / 2)                  # 0 its fat end .. 1 the belly's
        X = x * self.L / 2 * (1 - 0.05 * z)
        Z = np.where(z > 0, z * hi, z * lo) * self.H / 2 + self.bend * (1 - (1.25 * x + 0.1) ** 2) - 0.004
        swell = 1 + 0.16 * (1 - x * x) * (1 - z * z)
        Y = y * self.T / 2 * swell * (1 - 0.3 * smooth(0.45, 1.0, (x + 1) / 2)) * (0.84 + 0.16 * smooth(-1, 0.3, z))
        return xyz(X, Y, Z)

    def narrow(self, t):
        return 1.0 - self.taper[0] * smooth(0.35, 1.0, t), 1.0 - self.taper[1] * smooth(0.25, 1.0, t)

    def coords(self, p):
        """a point as (x -1..1, z -1..1 by its outline, how much of the back's edge (skin) it is, the flake it's in)"""
        x = np.clip(p[..., 0] / (self.L / 2), -1, 1)
        hi, lo = self.narrow((x + 1) / 2)
        z = (p[..., 2] + 0.004 - self.bend * (1 - (1.25 * x + 0.1) ** 2)) / (self.H / 2)
        z = np.where(z > 0, z / hi, z / lo)
        return x, np.clip(z, -1.1, 1.1)

    def flakes(self, q, x, z):
        """the flesh's flakes: nested curves about the line down the middle of a fish's side"""
        wob = fbm(q.p, 10, self.seed + 9, 3) - 0.5
        a = np.abs(z - 0.16)
        x = mix(x, np.sign(x) * 0.97, smooth(0.5, 0.8, np.abs(q.n[..., 0])))
        s = x * self.waves / 2 + 1.55 * a ** 1.3 - 0.5 * np.exp(-(a / 0.16) ** 2) + wob * 0.55
        f = s - np.floor(s)
        # (0 on a line of fat, 1 in a flake's middle; none round its thin end's little face, where they'd close on themselves)
        return s, np.maximum(np.minimum(f, 1 - f) * 2, smooth(0.4, 0.62, q.n[..., 0]) * smooth(0.3, 0.7, x))

    def skin_at(self, q, z):
        return smooth(self.wrap - 0.02, self.wrap + 0.02, z + (fbm(q.p, 16, self.seed + 2, 3) - 0.5) * 0.12)

    def scorched(self, q, x, z, s, f):
        """(item 1897, the owner's 「菜單大塊魚肉要有炙燒感」: it came off the fire a pale orange or cream all over) where the flame's caught its flesh, 0
        its own gold .. 1 black: in soft blotches, gold at their edge, brown further in, black only at their heart; in the little blisters round about
        them; along the lips of its flakes, where they stand up; and in bars straight across its broad faces, where the hot iron lay, broken where it
        stood off it"""
        big = fbm(q.p, 8, self.seed + 31, 4) + self.scorch
        fine = fbm(q.p, 34, self.seed + 37, 3) - 0.5
        rim = smooth(0.45, 1.0, np.maximum(np.abs(x), -z))
        flat = smooth(0.5, 0.85, np.abs(q.n[..., 1]))
        at = big + 0.07 * rim + 0.26 * fine
        burn = 0.24 * smooth(0.38, 0.5, at) + 0.3 * smooth(0.47, 0.6, at) + 0.3 * smooth(0.6, 0.74, at)
        d, _, who = cells(q.p, 46, self.seed + 43)
        burn = np.maximum(burn, 0.78 * smooth(0.42, 0.14, d) * (who > 0.45) * smooth(0.42, 0.56, at))
        lip = smooth(0.1, 0.34, f) * smooth(0.86, 0.5, f) * smooth(0.42, 0.6, fbm(q.p, 13, self.seed + 39, 3) + 0.06 * rim + self.scorch)
        burn = np.maximum(burn, (0.52 + 0.8 * fine) * lip)
        m = np.abs(np.mod((q.p[..., 0] * 0.86 + q.p[..., 2] * 0.5) / 0.098 + 0.62, 1) - 0.5 + 0.08 * fine) * 0.098
        bar = smooth(0.0145, 0.006, m) * smooth(0.27, 0.4, big + 0.5 * fine) * flat * smooth(1.0, 0.88, np.abs(z))
        burn = np.maximum(burn, self.bars * bar * (0.74 + 0.7 * fine))
        corner = smooth(0.9, 0.66, np.abs(q.n).max(-1))
        return np.maximum(burn, 0.7 * corner * smooth(0.4, 0.6, fbm(q.p, 12, self.seed + 33, 3) + self.scorch + 0.3 * fine))

    def tint(self, p):
        """what raw does to its colour: to its flesh, not to its skin"""
        raw = np.asarray(self.raw, F32)
        return mix(raw, 1 + 0.7 * (1 - raw), smooth(0.55, 0.95, self.coords(p)[1]))

    def relief(self, q):
        x, z = self.coords(q.p)
        s, f = self.flakes(q, x, z)
        flesh = 1 - self.skin_at(q, z)
        h = (fbm(q.p, 8, self.seed + 4, 2) - 0.5) * 0.007
        h += flesh * (0.0042 * self.lines * (np.sqrt(np.clip(f, 0, 1)) - 0.62) + 0.0011 * (noise(q.p, (60, 24, 20), self.seed + 6) - 0.5))
        # (here and there a flake's come away at its edge)
        n = np.floor(s)
        apart = noise(np.stack([n * 0.37, z * 1.6, q.p[..., 1] * 12], -1), 1.0, self.seed + 21)
        h -= flesh * 0.0055 * self.lines * smooth(0.22, 0.02, f) * smooth(0.52, 0.72, apart)
        # (its skin shrunk tight over the edge, blistered, its own edge standing up off the flesh)
        k = 1 - flesh
        d1, _, who = cells(q.p, 58, self.seed + 3)
        h += k * (0.0018 * smooth(0.5, 0.15, d1) * (who > 0.3) + 0.0016) + 0.012 * k * (1 - k)
        return h

    def paint(self, q):
        x, z = self.coords(q.p)
        s, f = self.flakes(q, x, z)
        k = self.skin_at(q, z)
        col, rough = self.flesh(self, q, x, z, s, f)
        sk = self.skinc(self, q, x, z)
        col = mix(col, sk, k)
        blot = fbm(q.p, 15, self.seed + 31, 4)
        rim = smooth(0.55, 1.0, np.maximum(np.abs(x), -z))
        burn = self.sear * (1 + 2.0 * (blot - 0.5) + 0.7 * rim + 0.4 * f) + 0.16 * q.edge
        burn = np.clip(np.maximum(burn, self.scorched(q, x, z, s, f)), 0.02, 0.95)
        # (its skin its own colour, but where it's blistered up and caught, the more the nearer its edge)
        burn = mix(burn, 0.016 + self.char * (smooth(0.5, 0.64, fbm(q.p, 20, self.seed + 35, 4) + 0.1 * rim) + 0.25 * q.edge), k)
        rough = mix(rough + 0.25 * (blot - 0.45), 0.34, k)
        d2, _, wh2 = cells(q.p, 90, self.seed + 41)
        salt = smooth(0.32, 0.22, d2) * (wh2 > 0.86) * (1 - k * 0.4)
        col = mix(col, (0.99, 0.97, 0.93), salt * 0.85)
        return finish(q, col, hollow=0.5), np.clip(rough, 0.15, 0.9), np.clip(burn * (1 - salt), 0, 1), np.clip(q.cav + (1 - f) * (1 - k) * 0.35 * self.lines, 0, 1)

    def food(self):
        n = dict(nx=max(4, round(self.L / 0.043)), ny=max(2, round(self.T / 0.043)), nz=max(3, round(self.H / 0.043)))
        return Food(self.name, [Part(cushion(self.shape, **n), self.paint, self.relief, where=AWAY, seed=self.seed, name="cut", raw=self.tint)])


def salmon_flesh(c, q, x, z, s, f):
    wob = fbm(q.p, 12, c.seed + 11, 3)
    # (set by the fire: a soft coral, paler than raw, its lines of fat gone to cream)
    deep = mix((0.93, 0.62, 0.49), (0.97, 0.75, 0.62), smooth(0.25, 0.75, wob))
    deep = mix(deep, (0.99, 0.85, 0.73), smooth(0.35, 1.0, f) * 0.55)
    fat = smooth(0.26, 0.08, f) * smooth(0.25, 0.6, noise(q.p, (14, 8, 10), c.seed + 13) + 0.28)
    col = mix(deep, (1.0, 0.93, 0.84), fat * 0.92)
    # (the darker flesh under the skin, along the middle of its side)
    red = np.exp(-(((z - 0.42) / 0.13) ** 2 + ((x + 0.1) / 0.75) ** 4))
    col = mix(col, (0.63, 0.29, 0.2), red * 0.5)
    # (the milk white that comes out of it as it sets, in its seams)
    milk = smooth(0.62, 0.72, fbm(q.p, 26, c.seed + 15, 3)) * smooth(0.4, 0.15, f)
    col = mix(col, (0.99, 0.95, 0.88), milk * 0.7)
    return col, 0.4 - 0.1 * f


def salmon_skin(c, q, x, z):
    """silver, going to slate over its back, its dark spots on it"""
    n = fbm(q.p, 40, c.seed + 17, 3)
    col = mix((0.6, 0.66, 0.69), (0.87, 0.9, 0.91), smooth(0.35, 0.7, n))
    col = mix(col, (0.36, 0.43, 0.48), smooth(0.78, 1.0, z) * 0.75)
    d1, _, who = cells(q.p, 34, c.seed + 19)
    return mix(col, (0.13, 0.15, 0.18), smooth(0.34, 0.24, d1) * (who > 0.55) * 0.85)


def salmon():
    return Fillet("Salmon", salmon_flesh, salmon_skin, raw=(1.04, 0.6, 0.43), sear=0.17, bars=0.95, char=0.85, scorch=0.0).food()


def buri_flesh(c, q, x, z, s, f):
    """yellowtail: a creamy fawn, rich, with its broad band of dark flesh along the middle of its side"""
    wob = fbm(q.p, 12, c.seed + 11, 3)
    deep = mix((0.93, 0.76, 0.58), (0.99, 0.88, 0.73), smooth(0.25, 0.75, wob))
    deep = mix(deep, (1.0, 0.94, 0.82), smooth(0.35, 1.0, f) * 0.4)
    fat = smooth(0.24, 0.08, f) * smooth(0.3, 0.6, noise(q.p, (14, 8, 10), c.seed + 13) + 0.2)
    col = mix(deep, (1.0, 0.96, 0.88), fat * 0.7)
    band = smooth(0.14, 0.34, z + 0.1 * (wob - 0.5)) * (1 - 0.55 * smooth(0.2, 1.0, np.abs(x + 0.15)))
    dark = mix((0.4, 0.13, 0.1), (0.58, 0.24, 0.18), smooth(0.2, 0.8, noise(q.p, (60, 24, 24), c.seed + 15)))
    return mix(col, dark, band * 0.92), 0.36 - 0.08 * f


def buri_skin(c, q, x, z):
    """wine dark over the dark flesh under it, slate where it's thickest"""
    n = fbm(q.p, 34, c.seed + 17, 3)
    col = mix((0.27, 0.12, 0.13), (0.47, 0.25, 0.24), smooth(0.35, 0.75, n))
    return mix(col, (0.3, 0.35, 0.4), smooth(0.8, 1.0, z) * 0.6)


def buri():
    return Fillet("Buri", buri_flesh, buri_skin, length=0.366, height=0.232, thick=0.124, waves=8.0, bend=0.01, taper=(0.14, 0.24), n=6.0, raw=(0.98, 0.72, 0.66), sear=0.25, char=0.6, wrap=0.6, bars=0.95, scorch=0.02).food()


def gindara_flesh(c, q, x, z, s, f):
    """black cod: ivory, in great wet flakes that slide apart, its fat run clear between them"""
    wob = fbm(q.p, 10, c.seed + 11, 3)
    deep = mix((0.98, 0.95, 0.85), (1.0, 0.985, 0.94), smooth(0.25, 0.7, wob))
    deep = mix(deep, (1.0, 0.995, 0.965), smooth(0.4, 1.0, f) * 0.6)
    # (faint: they read as brown bands drawn on white, a pie from above)
    col = mix(deep, (0.96, 0.89, 0.73), smooth(0.2, 0.03, f) * 0.4)
    return col, 0.25 - 0.06 * f


def gindara_skin(c, q, x, z):
    """black, its small scales a grey net on it"""
    n = fbm(q.p, 44, c.seed + 17, 3)
    col = mix((0.05, 0.05, 0.06), (0.17, 0.17, 0.18), smooth(0.4, 0.8, n))
    d1, _, who = cells(q.p, 70, c.seed + 19)
    return mix(col, (0.4, 0.41, 0.42), smooth(0.35, 0.15, d1) * (who > 0.6) * 0.4)


def gindara():
    return Fillet("Gindara", gindara_flesh, gindara_skin, length=0.362, height=0.226, thick=0.126, waves=5.9, bend=0.04, taper=(0.24, 0.4), n=4.4, raw=(1.0, 0.93, 0.9), sear=0.13, char=0.12, wrap=0.5, bars=0.92, lines=0.5, scorch=0.03).food()


# =====================================================================
# Atka mackerel, opened flat and half dried (ほっけの開き)
# =====================================================================

class Opened:
    """a fish split down its belly and laid open: its flesh out of the fire, its backbone left along one half, its skin behind; the head's
    split end to -X, its tail at +X"""
    OUT = staticmethod(curve((0, 0.6), (0.05, 0.78), (0.15, 0.95), (0.28, 1.0), (0.45, 0.91), (0.62, 0.7), (0.78, 0.43), (0.9, 0.22), (1, 0.13)))

    def __init__(self, name="Hokke", length=0.632, width=0.27, thick=0.068):
        self.name, self.L, self.W, self.T, self.seed = name, length, width, thick, crc(name)

    def shape(self, c):
        s = squircle(c, 6.0)
        x, y, z = s[..., 0], s[..., 1], s[..., 2]
        t, a = (x + 1) / 2, np.abs(z)
        X = x * self.L / 2 + 0.034 * np.exp(-(z / 0.2) ** 2) * smooth(-0.72, -1.0, x)
        Z = z * self.OUT(t) * self.W / 2
        loin = 0.5 + 0.5 * np.maximum(np.sin(np.clip(a * 1.02, 0, 1) * math.pi), 0) ** 0.75
        Y = y * self.T / 2 * loin * (1 - 0.35 * smooth(0.55, 1.0, t) - 0.4 * smooth(0.88, 1.0, t)) + 0.02 * a ** 2.2 * (1 - 0.5 * t)
        Y = Y - np.where(y > 0, 0.008 * np.exp(-(z / 0.1) ** 2), 0)
        # (dried and grilled, it's no board: a slow wave down it, one half a touch higher)
        Y = Y + 0.008 * np.sin(x * 2.6 + 0.8) + 0.004 * z
        return xyz(X, Y, Z)

    def coords(self, p):
        x = np.clip(p[..., 0] / (self.L / 2), -1, 1)
        return x, np.clip(p[..., 2] / (self.OUT((x + 1) / 2) * self.W / 2), -1.05, 1.05)

    def flesh(self, q):
        return smooth(-0.12, 0.16, q.n[..., 1] + 0.25 * (fbm(q.p, 24, self.seed + 1, 2) - 0.5))

    def flakes(self, q, x, z):
        a = np.abs(np.abs(z) - 0.46)
        s = q.p[..., 0] / 0.043 + 1.9 * a ** 1.2 + (fbm(q.p, 9, self.seed + 9, 3) - 0.5) * 0.8
        f = s - np.floor(s)
        return np.minimum(f, 1 - f) * 2

    def bone(self, q, x, z):
        """the backbone, along one half beside the fold: how much of it each point is, and its knuckles"""
        w = np.exp(-(np.abs((q.p[..., 2] - 0.013) / 0.0088)) ** 2.6) * smooth(-0.94, -0.88, x) * smooth(0.99, 0.94, x)
        return w, 0.5 + 0.5 * np.cos(q.p[..., 0] / 0.0215 * TAU)

    def relief(self, q):
        x, z = self.coords(q.p)
        k, f = self.flesh(q), self.flakes(q, x, z)
        b, knot = self.bone(q, x, z)
        h = (fbm(q.p, 8, self.seed + 4, 2) - 0.5) * 0.006
        h += k * (1 - b) * (0.0036 * (np.sqrt(np.clip(f, 0, 1)) - 0.62) + 0.001 * (noise(q.p, (50, 30, 30), self.seed + 6) - 0.5))
        h += k * b * (0.0058 + 0.0026 * knot)
        h -= k * 0.0035 * np.exp(-((q.p[..., 2] + 0.004) / 0.004) ** 2) * smooth(0.97, 0.9, np.abs(x))
        # (its ribs' marks, slanting back from the bone over the belly's wall)
        rib = 0.5 + 0.5 * np.cos((q.p[..., 0] - 0.55 * np.abs(q.p[..., 2])) / 0.0165 * TAU)
        belly = smooth(0.0, -0.3, x) * smooth(0.1, 0.2, np.abs(z)) * smooth(0.78, 0.6, np.abs(z))
        h += k * belly * 0.0016 * (rib - 0.5)
        d1, _, who = cells(q.p, 44, self.seed + 3)
        h += (1 - k) * 0.0016 * smooth(0.75, 0.1, d1) * smooth(0.45, 0.7, fbm(q.p, 10, self.seed + 5, 2)) * (0.4 + 0.6 * who)
        return h

    def paint(self, q):
        x, z = self.coords(q.p)
        a = np.abs(z)
        k, f = self.flesh(q), self.flakes(q, x, z)
        b, knot = self.bone(q, x, z)
        blot = fbm(q.p, 13, self.seed + 31, 4)
        wob = fbm(q.p, 10, self.seed + 11, 3)
        col = mix((0.95, 0.8, 0.57), (1.0, 0.92, 0.75), smooth(0.25, 0.75, wob))
        col = mix(col, (1.0, 0.96, 0.85), smooth(0.4, 1.0, f) * 0.4)
        col = mix(col, (0.86, 0.6, 0.34), smooth(0.3, 0.05, f) * 0.5)
        # (the dark flesh down the middle of each half, the silver film left on the belly's wall)
        col = mix(col, (0.66, 0.4, 0.25), np.exp(-((a - 0.5 + 0.08 * (wob - 0.5)) / 0.085) ** 2) * 0.6)
        film = smooth(0.0, -0.3, x + 0.4 * (wob - 0.5)) * smooth(0.12, 0.2, a) * smooth(0.72, 0.52, a + 0.3 * (blot - 0.5))
        col = mix(col, mix((0.42, 0.38, 0.36), (0.74, 0.7, 0.64), smooth(0.4, 0.7, fbm(q.p, 30, self.seed + 12, 2))), film * 0.5)
        col = mix(col, mix((0.86, 0.72, 0.52), (1.0, 0.94, 0.82), knot), b * 0.95)
        col = mix(col, (0.5, 0.26, 0.16), np.exp(-((q.p[..., 2] + 0.004) / 0.0045) ** 2) * smooth(0.97, 0.9, np.abs(x)) * 0.65)
        # its skin: fawn grey barred darker over the back, which runs down the middle behind; its belly pale at its edges
        bars = smooth(0.4, 0.7, 0.5 + 0.5 * np.sin((q.p[..., 0] / 0.075 + 0.6 * (wob - 0.5)) * TAU)) * smooth(0.75, 0.3, a)
        sk = mix(mix((0.5, 0.45, 0.35), (0.93, 0.87, 0.74), smooth(0.35, 0.95, a + 0.2 * (blot - 0.5))), (0.27, 0.24, 0.19), bars * 0.6)
        col = mix(sk, col, k)
        rim = smooth(0.72, 1.0, np.maximum(a, np.abs(x) * 0.98))
        burn = 0.3 + 0.95 * (blot - 0.5) + 0.3 * rim + 0.25 * q.edge + 0.1 * f - 0.12 * film
        burn = mix(0.5 + 0.8 * (blot - 0.5) + 0.3 * q.edge, burn, k)
        burn = np.maximum(burn, b * (0.42 + 0.5 * (blot - 0.4)))
        d2, _, wh2 = cells(q.p, 90, self.seed + 41)
        salt = smooth(0.32, 0.22, d2) * (wh2 > 0.88)
        col = mix(col, (0.99, 0.97, 0.93), salt * 0.8)
        rough = np.clip(0.36 + 0.3 * (blot - 0.45) + 0.1 * (1 - k), 0.17, 0.85)
        return finish(q, col, hollow=0.5), rough, np.clip(burn * (1 - salt), 0, 1), np.clip(q.cav + (1 - f) * 0.3 * k, 0, 1)

    def tail(self):
        x0, z1 = self.L / 2 - 0.046, 0.098

        def sheet(a, b):
            t = 2 * a - 1
            reach = 0.146 * (1 - 0.3 * (1 - np.abs(t) ** 1.3)) * (1 - 0.14 * smooth(0.78, 1.0, np.abs(t)))
            return xyz(x0 + b * reach, -0.002 + 0.01 * np.sin(b * 2.5), t * (0.0165 + (z1 - 0.0165) * np.clip(b, 0, 1) ** 1.15))
        return fin(self.name, sheet, [4, 4, 8], 2, "tail", 0.007, vs=[0, 0.5, 1], rays=11, tone=(0.85, 0.68, 0.44))

    def side_fin(self, s):
        """the breast fin still on each half's shoulder"""
        t0 = 0.13
        z0 = s * float(self.OUT(np.float32(t0))) * self.W / 2

        # (laid back along its side from the shoulder, only its edge standing out past the body)
        dx, dz = 0.984, 0.178 * s

        def sheet(a, b):
            far, wide = b * 0.105, (2 * a - 1) * s * (0.009 + 0.013 * b ** 0.8)
            return xyz(-self.L / 2 + t0 * self.L + dx * far - dz * wide, 0.016 + 0.006 * b, z0 - s * 0.018 + dz * far + dx * wide)
        return fin(self.name, sheet, 2, 2, "breast%d" % s, 0.0055, rays=6, tone=(0.85, 0.68, 0.44))

    def food(self):
        n = dict(nx=round(self.L / 0.04), ny=1, nz=round(self.W * 0.9 / 0.037))
        body = Part(cushion(self.shape, **n), self.paint, self.relief, seed=self.seed, name="body", raw=(0.98, 0.93, 0.92))
        # (its flesh out of the fire and up on its plate; its head's end to the customer's left)
        return Food(self.name, [body, self.tail(), self.side_fin(1), self.side_fin(-1)])


def hokke():
    return Opened().food()


# =====================================================================
# Squid (いか姿焼き): the whole of it, its mantle scored across, its arms curled
# =====================================================================

class Squid:
    """its mantle's tip up the stick (+X), its fins about the tip, its head and arms toward the fire (-X)"""
    X0, X1 = -0.06, 0.355
    GIRTH = staticmethod(curve((0, 0), (0.012, 0.42), (0.035, 0.76), (0.08, 0.94), (0.2, 1.0), (0.42, 0.99), (0.62, 0.86), (0.8, 0.58), (0.92, 0.3), (0.98, 0.14), (1, 0)))
    H, T = 0.168, 0.13

    def __init__(self, name="Squid"):
        self.name, self.seed = name, crc(name)

    def mantle(self, u, w):
        a = u * TAU
        r = self.GIRTH(w)
        x = self.X0 + w * (self.X1 - self.X0)
        # (swollen between its cuts)
        return xyz(x, r * np.cos(a) * self.T / 2, r * np.sin(a) * self.H / 2)

    def cuts(self, q):
        """the cuts scored across it, front and back: how far into one each point is (0..1), and how near its lip"""
        x = q.p[..., 0]
        wide = smooth(0.25, 0.6, np.abs(q.n[..., 1]))
        s = (x - 0.012 * np.cos(q.p[..., 2] * 22) + 0.022) / 0.0445
        d = np.abs(s - np.floor(s) - 0.5) * 0.0445
        on = wide * (x > -0.012) * (x < 0.262)
        return smooth(0.0062, 0.0036, d) * on, np.exp(-((d - 0.0088) / 0.0026) ** 2) * on

    def skin(self, q, s, tone=1.0):
        """its skin set by the fire: ivory under a rose brown that's drawn up in freckles"""
        n = fbm(q.p, 13, s + 1, 4)
        d, _, who = cells(q.p, 62, s + 3)
        col = ramp(n, (0.3, (0.99, 0.9, 0.78)), (0.5, (0.96, 0.75, 0.6)), (0.68, (0.84, 0.49, 0.38)))
        col = mix(col, (0.52, 0.2, 0.17), smooth(0.42, 0.15, d) * (who > 0.4) * 0.65 * tone)
        return col, n

    def relief(self, q):
        c, lip = self.cuts(q)
        return (fbm(q.p, 11, self.seed + 4, 3) - 0.5) * 0.007 - 0.0085 * c + 0.0036 * lip

    def paint(self, q):
        c, lip = self.cuts(q)
        col, n = self.skin(q, self.seed)
        col = mix(col, mix((0.93, 0.78, 0.6), (1.0, 0.97, 0.9), smooth(0.2, 0.7, noise(q.p, (20, 70, 40), self.seed + 7))), c)
        blot = fbm(q.p, 12, self.seed + 31, 4)
        burn = 0.34 + 0.9 * (blot - 0.5) + 0.3 * q.edge + 0.12 * smooth(0.5, 1, np.abs(q.n[..., 1]))
        burn = np.maximum(burn, lip * (0.68 + 0.5 * (blot - 0.4)))
        burn = burn * (1 - c) + c * 0.05
        pool = np.clip(q.cav + c * 0.6, 0, 1)
        q.cav, q.ao = q.cav * (1 - 0.9 * c), q.ao + (1 - q.ao) * 0.7 * c
        return finish(q, col, hollow=0.45), np.clip(0.26 + 0.3 * (blot - 0.45) + 0.22 * c, 0.14, 0.7), np.clip(burn, 0, 1), pool

    def small(self, seed, rim=0.0, eyes=False):
        """how its head, its arms and its fins are painted"""
        def relief(q):
            return (fbm(q.p, 22, seed, 2) - 0.5) * 0.004

        def paint(q):
            col, n = self.skin(q, seed, 0.8)
            blot = fbm(q.p, 17, seed + 31, 4)
            burn = 0.42 + 0.95 * (blot - 0.5) + 0.3 * q.edge
            rough = np.clip(0.28 + 0.3 * (blot - 0.45), 0.14, 0.7)
            if eyes:
                d = np.hypot(q.p[..., 0] + 0.092, q.p[..., 2])
                on = np.abs(q.n[..., 1]) > 0.2
                col = mix(col, (0.2, 0.1, 0.09), smooth(0.0205, 0.017, d) * on)
                col = mix(col, mix((0.95, 0.93, 0.88), (0.03, 0.03, 0.035), smooth(0.0088, 0.0072, d)), smooth(0.0158, 0.0138, d) * on)
                col = mix(col, (1, 1, 1), smooth(0.0034, 0.002, np.hypot(q.p[..., 0] + 0.0955, q.p[..., 2] - 0.0035)) * on)
                burn = burn * (1 - smooth(0.021, 0.018, d) * on)
            return finish(q, col, hollow=0.45), rough, np.clip(burn, 0, 1), np.clip(q.cav, 0, 1)
        return paint, relief

    def side_fin(self, s):
        """one half of the diamond at its tip: both its ends let into the mantle, its edge sagging to the plate"""
        def sheet(a, b):
            x = 0.112 + 0.206 * a
            out = np.interp(a, (0, 0.38, 1), (0.0, 1.0, 0.0)) ** 0.8
            r = self.GIRTH((x - self.X0) / (self.X1 - self.X0)) * self.H / 2 * (0.3 + 0.42 * out)
            return xyz(x - 0.012 * b * out, -0.004 - 0.03 * out * b ** 1.5, s * (r + b * (0.027 + 0.068 * out)))

        def th(a, b):
            return 0.0088 * np.clip(4 * a * (1 - a), 0, 1) ** 0.4 * np.clip(1 - b, 0, 1) ** 0.5
        paint, relief = self.small(self.seed + 61 + s)
        # (which way its sheet looks out is a matter of which half it is: laid from the other end for the far one)
        f = sheet if s < 0 else lambda a, b: sheet(1 - a, b)
        return Part(lens(f, th, 5, 2, "fin%d" % s), paint, relief, seed=self.seed + 5 + s, name="fin%d" % s)

    def food(self):
        rings = even_rings(self.mantle, 0.03, 0.982, ns=(8, 16), thin=True)
        parts = [Part(loft(self.mantle, [n for _, n in rings], [w for w, _ in rings]), self.paint, self.relief, seed=self.seed, name="mantle", raw=(1.0, 0.95, 0.98)),
                 self.side_fin(1), self.side_fin(-1)]
        paint, relief = self.small(self.seed + 71, eyes=True)
        head = Lathe(round_rod(0.115, 0.108, m=(2.2, 2.2)), n=8, rims=False)
        parts.append(Part(head.patches(), paint, relief, where=turned("z", -90, (-0.088, 0, 0)), seed=self.seed + 71, name="head", raw=(1.0, 0.95, 0.98)))
        # (the eyes are looked for in the food's own frame: the head's is turned)
        parts[-1].paint = lambda q, was=paint: self._as_food(q, was, turned("z", -90, (-0.088, 0, 0)))
        r = np.random.RandomState(self.seed)
        for i in range(7):
            e = (i - 3) / 3
            long, curl = 0.205 + 0.045 * r.rand() + (0.05 if i in (2, 4) else 0), (0.034 + 0.03 * r.rand()) * (1 if e >= 0 else -1)
            y0, turnd = 0.013 * (-1) ** i, 0.6 + 0.5 * r.rand()

            def line(t, e=e, long=long, curl=curl, y0=y0, turnd=turnd, lift=0.004 + 0.02 * (i % 2)):
                # (out of its head, down onto the plate and curled along it, one over the next)
                down = smooth(0.0, 0.62, t)
                return xyz(-0.099 - t * long * (1 - 0.18 * abs(e)), y0 * (1 - down) + down * (-0.046 + lift) + 0.006 * np.sin(t * 5 + i) * t,
                           e * (0.021 + 0.098 * t ** 0.9) + curl * np.sin(t * math.pi * turnd * 1.7) * t)
            paint, relief = self.small(self.seed + 101 + 7 * i)
            parts.append(Part(tube(line, lambda t: 0.0165 + 0.004 * np.sin(np.clip(t * 4, 0, 1) * math.pi / 2) - 0.0095 * np.clip(t, 0, 1) ** 1.2, 4, side=0.036, blunt=(2.4, 2.6)), paint, relief, seed=self.seed + 101 + 7 * i, name="arm%d" % i, raw=(1.0, 0.95, 0.98)))
        return Food(self.name, parts)

    @staticmethod
    def _as_food(q, paint, m):
        was_p, was_n = q.p, q.n
        q.p, q.n = q.p @ m[:3, :3].T.astype(F32) + m[:3, 3].astype(F32), q.n @ m[:3, :3].T.astype(F32)
        out = paint(q)
        q.p, q.n = was_p, was_n
        return out


def squid():
    return Squid().food()


# =====================================================================
# Scallops (帆立): three great ones, their faces seared
# =====================================================================

class Scallop:
    """a scallop's round of muscle: its broad faces out of the fire, seared a deep gold with the net's marks on them, its side in threads"""

    def __init__(self, name, r, high, seed, at, turn):
        self.name, self.r, self.high, self.seed = name, r, high, seed
        self.where = turned([("y", turn), ("x", 6 * math.sin(seed)), ("z", 5 * math.cos(seed))], 0, (at, 0, 0))
        self.lathe = Lathe(slab(r, high, 0.03, 0.007), out=self.girth)

    def girth(self, u, y):
        a = u * TAU
        return 1 + 0.03 * np.cos(2 * a + self.seed) + 0.018 * np.cos(3 * a + 2.1 * self.seed) + 0.03 * (1 - (2 * y / self.high) ** 2) - 0.02

    def face(self, q):
        return smooth(0.55, 0.85, np.abs(q.n[..., 1]))

    def bars(self, q):
        s = (q.p[..., 0] * math.cos(self.seed) + q.p[..., 2] * math.sin(self.seed)) / 0.058
        return np.exp(-((s - np.floor(s) - 0.5) / 0.13) ** 2) * smooth(0.3, 0.52, fbm(q.p, 17, self.seed + 6, 3))

    def relief(self, q):
        k = self.face(q)
        ang = np.arctan2(q.p[..., 2], q.p[..., 0])
        thread = noise(np.stack([np.cos(ang) * 11, np.sin(ang) * 11, q.p[..., 1] * 9], -1), 1.3, self.seed + 1) - 0.5
        h = (1 - k) * (0.0021 * thread + 0.003 * (fbm(q.p, (26, 9, 26), self.seed + 2, 2) - 0.5))
        # (its faces: the ends of its threads in soft little clumps, drawn together by the heat, parted here and there)
        d1, _, _ = cells(q.p, 62, self.seed + 3)
        h += k * (0.0021 * smooth(0.75, 0.1, d1) - 0.0024 * self.part_(q) - 0.0018 * self.bars(q))
        return h + (fbm(q.p, 9, self.seed + 5, 2) - 0.5) * 0.005

    def part_(self, q):
        """where its face has parted between its threads: short crooked splits, toward its rim"""
        p = q.p + 0.016 * np.stack([noise(q.p, 24, self.seed + 40 + j) - 0.5 for j in range(3)], -1)
        d1, d2, _ = cells(p, 23, self.seed + 9)
        return smooth(0.07, 0.015, d2 - d1) * smooth(0.52, 0.66, noise(q.p, 15, self.seed + 4)) * smooth(0.25, 0.6, np.hypot(q.p[..., 0], q.p[..., 2]) / self.r)

    def paint(self, q):
        k = self.face(q)
        rad = np.hypot(q.p[..., 0], q.p[..., 2]) / self.r
        ang = np.arctan2(q.p[..., 2], q.p[..., 0])
        thread = noise(np.stack([np.cos(ang) * 11, np.sin(ang) * 11, q.p[..., 1] * 9], -1), 1.3, self.seed + 1)
        crack = self.part_(q) * k
        blot = fbm(q.p, 15, self.seed + 13, 4)
        side = mix((0.97, 0.89, 0.73), (1.0, 0.975, 0.9), smooth(0.25, 0.7, thread))
        d1, _, who = cells(q.p, 62, self.seed + 3)
        top = mix((1.0, 0.93, 0.77), (0.95, 0.8, 0.55), smooth(0.3, 0.8, blot))
        top = mix(top, top * 0.9, smooth(0.25, 0.6, d1) * 0.6)
        col = mix(mix(side, top, k), (0.99, 0.93, 0.8), crack * 0.6)
        # (seared over its face, deepest a little in from its rim, the net's bars darkest; its side only at its edges)
        sear = 0.42 + 0.7 * (blot - 0.5) + 0.12 * np.exp(-((rad - 0.72) / 0.22) ** 2)
        sear = np.maximum(sear, self.bars(q) * (0.72 + 0.6 * (blot - 0.45)) * smooth(0.98, 0.86, rad))
        edge = 0.05 + 0.5 * smooth(0.62, 1.0, np.abs(q.p[..., 1]) / (self.high / 2)) * smooth(0.35, 0.6, blot) + 0.12 * (blot - 0.5)
        burn = mix(edge, sear * (1 - 0.7 * crack), k) + 0.25 * q.edge
        rough = np.clip(mix(0.3, 0.36, k) + 0.3 * (blot - 0.5), 0.14, 0.75)
        return finish(q, col, warm=(0.6, 0.42, 0.28), hollow=0.5), rough, np.clip(burn, 0, 1), np.clip(q.cav, 0, 1)

    def part(self):
        return Part(self.lathe.patches(), self.paint, self.relief, where=self.where, seed=self.seed, name=self.name, raw=(1.0, 0.95, 0.97))


def scallops():
    out, x = [], -0.297
    for k, r in enumerate((0.099, 0.103, 0.097)):
        x += r
        out.append(Scallop("scallop%d" % k, r, (0.116, 0.112, 0.12)[k], 2101 + 3 * k, x, 40 * k).part())
        x += r - 0.001
    return Food("Scallop", out)


# =====================================================================
# Prawns (海老): three whole ones, each curled round and run through its head and its tail
# =====================================================================

class Prawn:
    """a whole prawn curled in the broad plane (X, Z), its legs in the curl: its head's shell with a horn, six bands of shell overlapping down
    to its tail, its fan spread"""
    # (how stout it is from its nose (0) to its tail's root (1), and how flat side to side)
    GIRTH = staticmethod(curve((0, 0.2), (0.04, 0.42), (0.1, 0.72), (0.2, 0.97), (0.31, 1.0), (0.42, 0.95), (0.56, 0.86), (0.7, 0.7), (0.84, 0.5), (0.95, 0.36), (1, 0.3)))
    HEAD = 0.33

    def __init__(self, name, seed, where, size=1.0, ring=0.094, sweep=(214, -72), stout=0.041):
        self.name, self.seed, self.where = name, seed, where
        self.R, self.s0, self.s1, self.stout = ring * size, math.radians(sweep[0]), math.radians(sweep[1]), stout * size

    def line(self, t):
        # (round clockwise from its head, its curl tightening toward its tail)
        a = self.s0 + (self.s1 - self.s0) * t
        r = self.R * (1.06 - 0.14 * t)
        return xyz(r * np.cos(a), 0 * t, r * np.sin(a)), a

    def body(self, u, w):
        c, a = self.line(w)
        out = xyz(np.cos(a), 0 * a, np.sin(a))
        r = self.stout * self.GIRTH(w)
        e = np.clip(np.minimum(w / 0.03, (1 - w) / 0.02), 0, 1)
        r = r * (1 - (1 - e) ** 2.2) ** (1 / 2.2)
        # (each band of its shell a little proud at its rear edge: at its back, where it bends open)
        th = -u * TAU
        up = np.cos(th)
        return c + out * (r * up * 1.08)[..., None] + xyz(0, 1, 0) * (r * np.sin(th) * 0.9)[..., None]

    def at(self, p):
        """a point as (how far along it 0..1, how far round from its back (-1..1: 1 its back, -1 its legs' side))"""
        a = np.arctan2(p[..., 2], p[..., 0])
        a = np.where(a > self.s0 + 0.5, a - TAU, np.where(a < self.s1 - 0.5, a + TAU, a))
        t = np.clip((a - self.s0) / (self.s1 - self.s0), 0, 1)
        rr = np.hypot(p[..., 0], p[..., 2]) - self.R * (1.06 - 0.14 * t)
        return t, np.clip(rr / (self.stout * self.GIRTH(t) * 1.08 + 1e-5), -1.1, 1.1)

    def bands(self, t):
        """its tail's six bands: which, and how far down it (0 its front edge .. 1 its rear, lapping the next)"""
        s = (t - self.HEAD) / (1 - self.HEAD) * 6
        k = np.floor(s)
        return k, s - k

    def relief(self, q):
        t, up = self.at(q.p)
        k, f = self.bands(t)
        tail = smooth(self.HEAD - 0.004, self.HEAD + 0.004, t)
        h = tail * (0.0052 * f ** 1.6 - 0.0022)
        h += (1 - tail) * (0.004 * smooth(self.HEAD - 0.06, self.HEAD - 0.01, t))
        # (the groove across its head's shell; its legs' side drawn in)
        h -= (1 - tail) * 0.0035 * np.exp(-((t - 0.19 - 0.05 * up) / 0.012) ** 2) * smooth(-0.6, 0.0, up)
        d1, _, who = cells(q.p, 66, self.seed + 3)
        return h + 0.0014 * smooth(0.5, 0.15, d1) * (who > 0.5) + (fbm(q.p, 20, self.seed + 4, 2) - 0.5) * 0.002

    def paint(self, q):
        t, up = self.at(q.p)
        k, f = self.bands(t)
        tail = smooth(self.HEAD - 0.004, self.HEAD + 0.004, t)
        blot = fbm(q.p, 18, self.seed + 13, 4)
        shell = ramp(np.clip(f + 0.25 * (blot - 0.5), 0, 1), (0.0, (1.0, 0.86, 0.72)), (0.35, (0.99, 0.66, 0.42)), (0.72, (0.95, 0.42, 0.2)), (1.0, (0.84, 0.25, 0.11)))
        head = ramp(blot, (0.25, (0.98, 0.62, 0.38)), (0.55, (0.94, 0.42, 0.21)), (0.8, (0.8, 0.26, 0.12)))
        col = mix(head, shell, tail)
        col = mix(col, (1.0, 0.85, 0.7), smooth(-0.35, -0.8, up) * 0.75)
        d2, _, wh2 = cells(q.p, 60, self.seed + 9)
        col = mix(col, (1.0, 0.8, 0.62), smooth(0.4, 0.2, d2) * (wh2 > 0.6) * 0.5)
        col = mix(col, (0.55, 0.16, 0.08), smooth(0.93, 1.0, f) * tail * 0.6)
        burn = 0.26 + 0.9 * (blot - 0.5) + 0.3 * q.edge + 0.22 * smooth(0.4, 1.0, up)
        rough = np.clip(0.25 + 0.3 * (blot - 0.45), 0.14, 0.7)
        # its eye: a black bead at the side of its head, a glint in it
        c, a = self.line(np.float32(0.085))
        eye = c + xyz(math.cos(a), 0, math.sin(a)) * (self.stout * 0.24)
        d = np.hypot(q.p[..., 0] - eye[0], q.p[..., 2] - eye[2]) * 1.0
        on = np.abs(q.n[..., 1]) > 0.15
        ring = smooth(0.0122, 0.0098, d) * on
        col = mix(col, (0.97, 0.72, 0.5), smooth(0.0165, 0.013, d) * on * 0.8)
        bead = mix((0.05, 0.035, 0.04), (0.9, 0.88, 0.85), smooth(0.003, 0.0016, np.hypot(q.p[..., 0] - eye[0] + 0.0028, q.p[..., 2] - eye[2] - 0.0032)))
        burn = burn * (1 - smooth(0.0165, 0.013, d) * on)
        d3, _, wh3 = cells(q.p, 92, self.seed + 41)
        salt = smooth(0.33, 0.23, d3) * (wh3 > 0.84) * (1 - ring)
        col = mix(col, (0.99, 0.97, 0.94), salt * 0.85)
        out = mix(finish(q, col, warm=(0.55, 0.28, 0.2), hollow=0.5), bead, ring * 0.95)
        return out, np.where(ring > 0.5, 0.12, rough), np.clip(burn * (1 - salt), 0, 1), np.clip(q.cav, 0, 1)

    def fan(self):
        """its tail's fan, spread flat"""
        c, a = self.line(np.float32(0.985))
        fwd = -xyz(-math.sin(a), 0, math.cos(a)) if self.s1 < self.s0 else xyz(-math.sin(a), 0, math.cos(a))
        out = xyz(math.cos(a), 0, math.sin(a))
        r0, long, wide = self.stout * 0.3, 0.088, 0.058

        def sheet(u, v):
            t = 2 * u - 1
            reach = long * (1 - 0.16 * t * t - 0.1 * np.abs(np.sin(u * 5 * math.pi)) ** 0.7 * v)
            side = t * (r0 * 0.7 + (wide - r0 * 0.7) * v ** 0.8)
            return c + fwd * (v * reach)[..., None] - out * side[..., None] + xyz(0, 1, 0) * (0.004 * np.sin(v * 3))[..., None]
        p = fin(self.name, sheet, [2, 4, 4], 2, "fan", 0.0062, vs=[0, 0.45, 1], rays=5, tone=(0.95, 0.42, 0.2), salt=0.3)
        return p

    def legs(self):
        """its legs, a fringe of them in the curl under its shell"""
        def sheet(u, v):
            t = 0.13 + 0.55 * u
            c, a = self.line(t)
            inn = -xyz(np.cos(a), 0 * a, np.sin(a))
            r = self.stout * self.GIRTH(t)
            comb = 1 - 0.3 * np.abs(np.sin(u * 7 * math.pi)) * v
            return c + inn * (r * 0.75 + v * 0.03 * comb * (1 - 0.35 * u))[..., None]
        p = fin(self.name, sheet, 3, 1, "legs", 0.0065, rays=7, tone=(0.97, 0.55, 0.32), salt=0.15)
        return p

    def parts(self):
        rings = even_rings(self.body, 0.022, 0.985, side=0.036, ns=(4, 8), turn=0.8)
        out = [Part(loft(self.body, [n for _, n in rings], [w for w, _ in rings]), self.paint, self.relief, seed=self.seed, name="shell", raw=(0.72, 0.86, 1.02)), self.fan(), self.legs()]
        for p in out:
            p.name += self.name[-1]
            p.where = np.asarray(self.where, F32)
        return out


def prawns():
    out = []
    for i in range(3):
        # (each curl turned round so the stick runs through its head and its tail)
        out += Prawn("prawn%d" % i, 2301 + 17 * i, turned([("y", 0)], 0, ((i - 1) * 0.222, 0.006 * (i % 2 * 2 - 1), -0.012)), size=(1.0, 1.04, 0.98)[i]).parts()
    return Food("ShrimpSkewer", out)
