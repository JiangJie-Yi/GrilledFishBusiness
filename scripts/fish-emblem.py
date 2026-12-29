"""Writes the loading screens' emblem (a salt-grilled black sea bream over a charcoal fire, in a gold-ringed medallion; cooked, its
eye an X and its mouth open, item 1230, changed at once, item 1289; its eye an X from halfway, item 1558; item 1228,
the owner's 「魚的樣子可參考」 a black seabream model: it was an ayu): src/ui/art/fishEmblem.ts
and its rules, src/styles/fish-emblem.css. Both loading screens show it from there: the app's veil (ui/screens/LoadingScreen, cooked by
--done) and index.html's first placeholder (raw), which vite.config.ts's bootLook writes into the page (item 798; this wrote it into
index.html itself before). The fire under it is a sheet of pictures (item 1450: scripts/loading_fire.py), stepped through here.
Item 1464, the owner's 「魚這版本不行，回上上一個版本，但精緻度可參考」: item 1461's round, big-eyed bream gone (and item 1453's sweat
with it, which that one kept), this fish back as it was, drawn as finely as that one was.
Run: python scripts/fish-emblem.py"""
import math
import os
import random
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from loading_fire import COLS, FRAMES, ROWS, SECS, X0, X1, Y0, Y1

# what it's drawn in
INK = '#1a120c'


def r1(v):
    return f'{v:.1f}'.removesuffix('.0')


# colours raw -> cooked, mixed in CSS by --done (0..1)
def mixc(raw, done, start, span):
    """(item 1464: raw till `start` and cooked by start + span, so it stays silver a while and then goes golden; it went brown from the first,
    through a dull grey-brown the most of the way)"""
    return f'color-mix(in oklab, {raw}, {done} calc(clamp(0, (var(--done, 0) - {start}) / {span}, 1) * 100%))'


# (item 1228: raw, a kurodai's: its back near black, its sides silver-grey, its belly pale; cooked golden brown, darkest over its back)
BACK = mixc('#2e3a44', '#6e3410', 0.26, 0.6)
SIDE = mixc('#8e9aa3', '#c98a3a', 0.28, 0.6)
# (item 1464: a band of brighter silver along its side, under the dark of its back, as a bream's skin shines; golden there cooked)
SHINE = mixc('#bac4cb', '#dda553', 0.3, 0.6)
BELLY = mixc('#e2e7ea', '#f6dca6', 0.34, 0.56)
# (its fins: dark at their roots, lighter to their edges, as skin stretched thin over rays is, the rays lighter still; brown cooked)
FIN_ROOT = mixc('#1e272f', '#4c210a', 0.26, 0.6)
FIN_EDGE = mixc('#56636d', '#a0602a', 0.26, 0.6)
RAY = mixc('#909da6', '#dba664', 0.26, 0.6)
PEC_ROOT = mixc('#76838c', '#b87332', 0.28, 0.6)
PEC_TIP = mixc('#c3ccd2', '#e8ba76', 0.28, 0.6)

# (item 1289, the owner's 「後面的海浪看起來會動」: the well's sea drifting along by one scale's width and round again (.fe-sea); a row
# more at its foot and two more along, so the drifting pattern never shows a gap.
# Item 1326, the owner's 「後面的海浪要會動」, the same asked again: it moved (on the compositor, on and on while the page was busy loading,
# tests/e2e/_composite1326b.mjs) but too faint (its lines at 0.16 on the dark well), too slow (a scale in 5 s, 4.4 px a second at its own
# size: from one frame to the next under a step of colour) and too little (2.5 px of swell, the whole sea as one) to be seen moving.
# Now each row its own group (.fe-row) rising 3 px and back down in turn, each 0.45 s behind the row over it, a swell rolling in from the
# back row to the front one through the drift; the drift a scale in 3 s; each scale's crest brighter than its rings inside it (0.38, 0.26,
# 0.16, all three were 0.16); and each ring of a row one path (18 paths, 270 they were))
ROLL_S, ROLL_LAG = 3.6, 0.45
rows = []
for row in range(6):
    y = 150 + row * 11
    rings = {r: [] for r in (10, 7, 4)}
    for i in range(-1, 14):
        x = i * 22 + (11 if row % 2 else 0)
        for r in rings:
            rings[r].append(f'M{x - r} {y}A{r} {r} 0 0 1 {x + r} {y}')
    rows.append(f'<g class="fe-row" style="animation-delay:{row * ROLL_LAG - ROLL_S:.2f}s">'
                + ''.join(f'<path d="{''.join(rings[r])}" stroke-opacity="{a}"/>' for r, a in ((10, 0.38), (7, 0.26), (4, 0.16)))
                + '</g>')
seigaiha = ''.join(rows)
sparks = ''.join(f'<circle cx="{120 + i * 9}" cy="150" r="{1.1 + (i % 3) * 0.5}" style="animation-delay:{i * 0.31:.2f}s;--dx:{(i % 5 - 2) * 6}px"/>' for i in range(8))

# (item 1228: a kurodai's, after the owner's model: a deep body pressed flat from the sides, its back arched high, its brow steep down to a
# pointed snout and thick lips; its dorsal fin long, a row of stiff spines in front and its soft rays behind; a narrow root to a deeply forked
# tail; its pectoral fin long and pointed; its pelvic and anal fins dark, three spines to the anal. Drawn along, its head to the left, and the
# whole turned 16 degrees, its head down to the fire)
BODY = 'M68 101 C70 92 82 76 100 66 C116 58 140 54 160 58 C184 63 202 76 216 92 L216 109 C204 120 186 128 164 134 C140 140 112 138 94 128 C80 120 70 112 68 101 Z'
SPINES = [(112, 54), (118, 47), (124, 42), (130, 39), (136, 38), (142, 39), (148, 41), (154, 44), (160, 47), (166, 51), (172, 54)]
# (item 1230: the membrane dipping between the spines in a curve, not cut straight)
DORSAL = (f'M106 64 L{SPINES[0][0]} {SPINES[0][1]} '
          + ' '.join(f'Q{(x0 + x1) / 2 + 0.6:.1f} {max(y0, y1) + 4.6:.1f} {x1} {y1}' for (x0, y0), (x1, y1) in zip(SPINES, SPINES[1:]))
          + ' C182 53 193 59 202 78 C188 71 170 64 150 61 C132 59 116 61 106 64 Z')
TAIL = 'M212 93 C221 86 232 78 245 70 C241 82 238 93 236 101 C238 109 241 120 245 132 C232 124 221 116 212 108 Z'
PELVIC = 'M110 128 C114 138 120 146 128 151 C126 141 122 134 118 128 Z'
ANAL = 'M162 132 L166 148 L171 140 L176 150 L180 142 C188 140 196 132 202 122 C190 126 176 130 162 132 Z'
PEC = 'M114 100 C126 101 137 106 146 114 C134 113 122 110 114 106 Z'


def bez(a, b, c, d, t):
    u = 1 - t
    return tuple(u ** 3 * p + 3 * u * u * t * q + 3 * u * t * t * r + t ** 3 * s for p, q, r, s in zip(a, b, c, d))


def flat(d, n=10):
    """a path of M, L, C and Q, as its points"""
    out = []
    for c, v in ((m[0], [float(x) for x in re.findall(r'-?[0-9.]+', m[1])]) for m in re.findall(r'([MLCQ])([^MLCQZ]*)', d)):
        p = list(zip(v[::2], v[1::2]))
        if c in 'ML':
            out += p
            continue
        for k in range(0, len(p), 3 if c == 'C' else 2):
            a = out[-1]
            q = p[k:k + 3] if c == 'C' else [tuple(a[i] + (p[k][i] - a[i]) * 2 / 3 for i in (0, 1)), tuple(p[k + 1][i] + (p[k][i] - p[k + 1][i]) * 2 / 3 for i in (0, 1)), p[k + 1]]
            out += [bez(a, *q, i / n) for i in range(1, n + 1)]
    return out


def depth(poly, x, y):
    """how far inside it a point is (under 0: outside)"""
    hit, near = False, 1e9
    for (a, b), (c, d) in zip(poly, poly[1:] + poly[:1]):
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a:
            hit = not hit
        k = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / max(1e-9, (c - a) ** 2 + (d - b) ** 2)))
        near = min(near, math.hypot(x - a - (c - a) * k, y - b - (d - b) * k))
    return near if hit else -near


SKIN = flat(BODY, 16)


def span(x):
    """its back and its belly at x"""
    ys = [b + (d - b) * (x - a) / (c - a) for (a, b), (c, d) in zip(SKIN, SKIN[1:] + SKIN[:1]) if min(a, c) <= x < max(a, c)]
    return min(ys), max(ys)


def inset(pts, k, poly=SKIN):
    """a line k in from the edge along these points of it"""
    out = []
    for i, (x, y) in enumerate(pts):
        (a, b), (c, d) = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        m = math.hypot(c - a, d - b) or 1
        nx, ny = -(d - b) / m, (c - a) / m
        if depth(poly, x + nx, y + ny) < 0:
            nx, ny = -nx, -ny
        out.append((x + nx * k, y + ny * k))
    return 'M' + 'L'.join(f'{r1(x)} {r1(y)}' for x, y in out)


def line(a, b, cut=1.2):
    """a ray from a to b, stopped short of b by `cut`"""
    m = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
    return f'M{r1(a[0])} {r1(a[1])}L{r1(b[0] - (b[0] - a[0]) / m * cut)} {r1(b[1] - (b[1] - a[1]) / m * cut)}'


# (item 1464, after item 1461's: every fin edged in the same ink as its body (they had no edge, their dark lost on the dark well), dark at its
# root and lighter to its edge, its rays drawn light from its root out to near its edge; the spines leaning back as a bream's do, its soft rays
# behind them. The tail's rays fanned from its root to its forked edge, the rays a few more than they were and seen: dark on dark they were)
spines_d = ''.join(f'M{r1(x - 3.4)} 64L{r1(x - 0.2)} {r1(y + 0.5)}L{r1(x + 0.2)} {r1(y + 0.5)}L{r1(x - 1.6)} 64Z' for x, y in SPINES)
SOFT_EDGE = [bez((172, 54), (182, 53), (193, 59), (202, 78), t) for t in (0.12, 0.3, 0.48, 0.66, 0.84)]
soft_d = ''.join(line((x - 4.5, y + 14), (x, y), 1.6) for x, y in SOFT_EDGE)
EDGE_UP = [bez((245, 70), (241, 82), (238, 93), (236, 101), t) for t in (0.05, 0.24, 0.43, 0.62, 0.81, 0.97)]
EDGE_DN = [bez((236, 101), (238, 109), (241, 120), (245, 132), t) for t in (0.03, 0.19, 0.38, 0.57, 0.76, 0.95)]
tail_rays = ''.join(line((215, 100.5 + (y - 101) * 0.1), (x, y), 1.8) for x, y in EDGE_UP + EDGE_DN)
under_rays = (''.join(line(a, b, 1.4) for a, b in (((112, 129), bez((110, 128), (114, 138), (120, 146), (128, 151), 0.8)), ((114.5, 129), (128, 151)),
                                                   ((117, 129), bez((128, 151), (126, 141), (122, 134), (118, 128), 0.3))))
              + ''.join(line(a, bez((180, 142), (188, 140), (196, 132), (202, 122), t), 1.3) for a, t in (((181, 128.5), 0.12), ((187, 127), 0.38), ((193, 125), 0.62), ((198, 123), 0.84))))
anal_spines = 'M163.6 131.2L165.6 146.6L166.6 146.4L166.4 131ZM172.4 130.2L175.6 148.6L176.6 148.4L175.2 130Z'
pec_rays = ''.join(line(a, b, 1) for a, b in (((115.5, 101.2), bez((114, 100), (126, 101), (137, 106), (146, 114), 0.74)),
                                              ((115.5, 102.8), bez((114, 100), (126, 101), (137, 106), (146, 114), 0.9)),
                                              ((115.5, 104.4), bez((146, 114), (134, 113), (122, 110), (114, 106), 0.12))))

# (item 1464, after item 1461's: the salt put on thick over its fins and tail so they don't burn (keshō-jio) a white crust along their edges,
# its inner side uneven, a few grains strayed in from it; it was a dotted line along two of them. Faint on it raw, whiter as it's cooked)
DICE = random.Random(5)


def band(d, keep, wide, stray, n=14):
    """salt along a fin's edge, where keep(i, x, y, of how many): its inner side uneven, a few grains strayed in from it"""
    poly = flat(d, n)
    N = len(poly)
    on = [keep(i, x, y, N) for i, (x, y) in enumerate(poly)]
    best, cur = [], []
    for j in range(2 * N):
        if on[j % N] and len(cur) < N:
            cur.append(j % N)
            best = list(cur) if len(cur) > len(best) else best
        else:
            cur = []
    run = [poly[i] for i in best]
    if len(run) < 3:
        return '', ''
    inner, dots = [], ''
    for i in range(0, len(run), 2):
        (a, b), (c, e) = run[max(0, i - 1)], run[min(len(run) - 1, i + 1)]
        m = math.hypot(c - a, e - b) or 1
        nx, ny = -(e - b) / m, (c - a) / m
        if depth(poly, run[i][0] + nx * 2, run[i][1] + ny * 2) < 0:
            nx, ny = -nx, -ny
        k = min(1, i / 3, (len(run) - 1 - i) / 3) * wide * (0.7 + DICE.random() * 0.6)
        while k > 1 and depth(poly, run[i][0] + nx * k, run[i][1] + ny * k) < min(1, k * 0.2):
            k *= 0.8
        inner.append((run[i][0] + nx * k, run[i][1] + ny * k))
        if 1 < i < len(run) - 2 and DICE.random() < stray / len(run) * 2:
            q = (run[i][0] + nx * (k + 1.6 + DICE.random() * 2), run[i][1] + ny * (k + 1.6 + DICE.random() * 2))
            if depth(poly, *q) > 1.4:
                dots += f'M{r1(q[0])} {r1(q[1])}h.01'
    out = 'M' + 'L'.join(f'{r1(a)} {r1(b)}' for a, b in run)
    for (a, b), (c, e) in zip(inner[::-1], inner[::-1][1:] + [run[0]]):
        out += f'Q{r1(a)} {r1(b)} {r1((a + c) / 2)} {r1((b + e) / 2)}'
    return out + 'Z', dots


def salt(*sets):
    return (f'<path d="{"".join(b for b, _ in sets)}" fill="#fffaf0"/>'
            f'<path d="{"".join(g for _, g in sets)}" fill="none" stroke="#fffaf0" stroke-width="1.6"/>')


SALT_TAIL = salt(band(TAIL, lambda i, x, y, N: x > 229, 5.5, 6))
SALT_DORSAL = salt(band(DORSAL, lambda i, x, y, N: 0 < i < N - 28 and (y < 58.5 or x > 176), 3, 9))
SALT_UNDER = salt(band(PELVIC, lambda i, x, y, N: y > 140, 3.4, 2), band(ANAL, lambda i, x, y, N: 0 < i < N - 14 and y > 126, 3, 3))
SALT_PEC = salt(band(PEC, lambda i, x, y, N: x > 134, 2.4, 1))

# (its scales, item 1464 after item 1461's: in neat columns behind its gill cover only (they ran on over its head), each one's round edge to
# its tail, each column half a scale on from the last, light along its back and faded out down its side; fainter once it's cooked)
SCALES = ''
for col, x in enumerate(range(119, 214, 6)):
    top, bot = span(x + 3)
    y = top - 3 + (col % 2) * 3.3
    while y < bot:
        if depth(SKIN, x + 2.4, y + 3.3) > 1.6:
            SCALES += f'M{x} {r1(y)}a3.5 3.5 0 0 1 0 6.6'
        y += 6.6
# (item 1228: a kurodai's faint dark lines along its scale rows, following its back; from its gill cover back now)
stripes = ''.join(f'M116 {y + 6} C144 {y - 2} 182 {y} 216 {y + 14}' for y in range(70, 126, 11))
# (where it browns, cooked: soft, along its back and its belly's edge over the fire, at its brow, its snout and its tail's root, in from its
# edges; and a few small dark blisters where its skin's highest. Item 1464: they were 30 blurred blots and 48 dark dots strewn all over it, and
# 36 white dots of salt, which made it look dirty half done)
TOAST = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}"/>' for x, y, rx, ry in
                ((150, 62, 58, 13), (93, 72, 18, 12), (71, 101, 8, 11), (208, 100, 12, 15), (140, 137, 52, 10), (176, 82, 20, 11),
                 (134, 108, 16, 9), (190, 112, 14, 8), (101, 96, 11, 19)))
B = random.Random(3)
CHAR = ''
for cx, cy, n, spread in ((124, 64, 4, 7), (156, 63, 5, 8), (188, 80, 3, 5), (146, 128, 4, 8), (174, 120, 3, 5), (110, 118, 2, 4)):
    for _ in range(n):
        x, y = cx + B.uniform(-spread, spread), cy + B.uniform(-spread * 0.5, spread * 0.5)
        if depth(SKIN, x, y) > 2:
            rx = B.uniform(1.1, 2.6)
            CHAR += f'<ellipse cx="{r1(x)}" cy="{r1(y)}" rx="{r1(rx)}" ry="{r1(rx * B.uniform(0.55, 0.8))}" transform="rotate({B.randint(-30, 30)} {r1(x)} {r1(y)})"/>'
G = random.Random(9)
crust_s, crust_b = '', ''
while (crust_s + crust_b).count('M') < 34:
    x, y = G.uniform(104, 210), G.uniform(56, 112)
    top, bot = span(x)
    if depth(SKIN, x, y) > 2.4 and y < top + (bot - top) * 0.5:
        dot = f'M{r1(x)} {r1(y)}h.01'
        if G.random() < 0.7:
            crust_s += dot
        else:
            crust_b += dot
# (light on it: a crisp one along its brow, in from its edge, and one along its back (item 1464, after item 1461's), the sheen down its side)
BROW = inset([bez((68, 101), (70, 92), (82, 76), (100, 66), t / 10) for t in range(3, 10)] + [bez((100, 66), (116, 58), (140, 54), (160, 58), t / 10) for t in range(0, 2)], 3.6)
BACKLIT = inset([bez((100, 66), (116, 58), (140, 54), (160, 58), t / 10) for t in range(4, 11)] + [bez((160, 58), (184, 63), (202, 76), (216, 92), t / 10) for t in range(1, 6)], 2.6)

# (item 1450, the owner's 「火的品質可以再提升」: the fire was three drops of two flat colours standing apart on nothing, each squeezed and leant
# by itself, and lit nothing. Now a real fire's shapes (scripts/loading_fire.py's pictures, stepped through by .fe-fire, light added to the dark
# behind it) over a bed of coals: lumps of charcoal, corners taken off, lit along their tops and ashy there, the heat showing between them and in
# their cracks; the fire's light on the well behind it (.fe-hearth) and up under the fish (.fe-lit), both flickering)
# (item 1537, the owner's 「這個太像咖啡豆了，修改一下」, the coals circled: sixteen ovals, dark brown going black, every corner rounded off,
# set out in three neat rows as beans on a tray, each lit orange across its top and every other one with a glowing line along its middle, a
# bean's crease. Now a fish grill's bed of binchotan: its sticks broken to lengths (cut flat at their ends, the cut face showing), a few
# angular lumps of it between, laid every which way one over another; black and grey, not brown, pale ash along their tops; the heat in the
# gaps between them (.fe-heat's glow behind them), along their undersides and in the cracks that ring a stick across, never along it)
# (item 1659, the owner's 「木炭要有堆疊感」, the bed circled: item 1537's sticks and lumps lay in one band along the well's foot, all of a
# size, their tops in a line: one flat row of small bits. Now a heap, mounded up to its middle (crest) and four rows deep, each row a size
# bigger and further down its face than the one behind it (looked at from a little over it): the back row along the crest, small, dark and
# plain against the flames, edged with their light (.fe-rim); the next laid on half a stick from it, as bricks are, the gaps of the one over
# the other; two sticks laid across the heap's top; a row of lengths with two sticks seen end on between them (`butt`: a broken face a
# little out of round, ash crusted on its upper rim, cracks split out from near its middle, its side going back into the heap); and the
# nearest, biggest, cut off by the well's edge. The heat between them: the flames' own picture through the gaps along the crest, the heap's
# heart (.fe-heart) through the lower ones; as the shop loads (--done) the bed catches from its middle out (.fe-t1 to .fe-t3): more of its
# cracks glowing, more undersides red, the broken ends lit, the heart's glow spreading, warm air coming up off its top (.fe-haze); its glow
# breathing (.fe-breathe), a few flecks of ash going up off it (.fe-flecks))
coal_seed = 11


def rnd():
    global coal_seed
    coal_seed = coal_seed * 16807 % 2147483647
    return coal_seed / 2147483647


def poly(P):
    return 'L'.join(f'{r1(x)} {r1(y)}' for x, y in P)


def crest(x):
    """the heap's top at x: highest over the middle, down to where the well's edge cuts it"""
    return 166 + 0.00344 * (x - 150) ** 2


def slope(x):
    """the heap's side at x, in degrees (+: going down to the right)"""
    return math.degrees(math.atan(0.00688 * (x - 150)))


def oval(cx, cy, rx, ry, ang=0):
    """an ellipse as a path, `rx` along `ang` degrees (so a row's are one path)"""
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    a, b = (cx - c * rx, cy - s * rx), (cx + c * rx, cy + s * rx)
    arc = f'A{r1(rx)} {r1(ry)} {r1(ang)} 0 1'
    return f'M{r1(a[0])} {r1(a[1])}{arc} {r1(b[0])} {r1(b[1])}{arc} {r1(a[0])} {r1(a[1])}Z'


def tier(k):
    return f' fe-t{k}' if k else ''


class Row:
    """one row of the heap: its pieces' bodies, each its own (its shading by its own box), then what's on them, one path of each kind for
    the whole row (no piece of a row lies over another of it); `far`: the back row, darker, edged with the flames' light; `beat`: how far
    into its breath its glow starts (s)"""

    def __init__(self, far=False, beat=0.0):
        self.far, self.beat = far, beat
        self.body, self.under = [], []
        self.edge = self.groove = self.ash = self.crack = self.end = self.bore = ''
        self.glow, self.hotend, self.hotbore = {}, {}, {}

    def svg(self):
        over = (''.join(f'<path class="fe-glow{tier(k)}" d="{d}"/>' for k, d in sorted(self.glow.items()))
                + ''.join(f'<path class="fe-end fe-hotend{tier(k)}" d="{d}"/>' for k, d in sorted(self.hotend.items()))
                + ''.join(f'<path class="fe-bore fe-hotbore{tier(k)}" d="{d}"/>' for k, d in sorted(self.hotbore.items())))
        breathe = lambda s: f'<g class="fe-breathe" style="animation-delay:{-self.beat:.2f}s">{s}</g>' if s else ''
        part = lambda cls, d: f'<path class="{cls}" d="{d}"/>' if d else ''
        return (''.join(self.body) + breathe(''.join(self.under)) + part('fe-rim' if self.far else 'fe-sheen', self.edge)
                + part('fe-groove', self.groove) + part('fe-ash', self.ash) + part('fe-crack', self.crack)
                + part('fe-end', self.end) + part('fe-bore', self.bore) + breathe(over))


def rod(row, cx, cy, ln, th, ang, hot=None):
    """a length of binchotan seen from its side, lying at `ang` degrees (+: its right end down): a little thicker at one end, its long sides
    rough, its ends broken off slanted with a notch in them; a groove along it, its top edge catching the light, ash in patches along its
    top, cracks ringing it part way across. From tier `hot` (None: it doesn't catch) its underside red and its cracks up from its underside
    glowing, its right end's broken face a tier on"""
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    at = lambda Q: [(cx + c * u - s * v, cy + s * u + c * v) for u, v in Q]
    L = ln / 2
    h0, h1 = th / 2 * (0.9 + 0.2 * rnd()), th / 2 * (0.9 + 0.2 * rnd())
    hw = lambda u: h0 + (h1 - h0) * (u + L) / ln
    ks = (0.1, 0.3, 0.5, 0.7, 0.9)
    top = [(-L + ln * k, -hw(-L + ln * k) + (rnd() - 0.5) * 1.1) for k in ks]
    bot = [(-L + ln * k, hw(-L + ln * k) + (rnd() - 0.5) * 1.1) for k in reversed(ks)]
    sr, sl = (rnd() - 0.5) * 0.6 * th, (rnd() - 0.5) * 0.6 * th
    right = [(L + sr / 2, -h1 * 0.8), (L - 0.5 - rnd() * 0.9, -h1 * 0.15), (L + 0.2, h1 * 0.35), (L - sr / 2, h1 * 0.88)]
    left = [(-L - sl / 2, h0 * 0.88), (-L + 0.5 + rnd() * 0.9, h0 * 0.2), (-L - 0.2, -h0 * 0.25), (-L + sl / 2, -h0 * 0.8)]
    body = f'M{poly(at(top + right + bot + left))}Z'
    row.body.append(f'<path class="fe-cb{" fe-far" if row.far else ""}" d="{body}"/>')
    if hot is not None:
        row.under.append(f'<path class="fe-hot{tier(hot)}" d="{body}"/>')
    row.edge += 'M' + poly(at([(u, v + (0.5 if row.far else 0.95)) for u, v in top]))
    # (the back row in the flames' light, its edge all that's seen of it: no groove nor ash on it, small as it is, only a busier picture)
    if not row.far:
        row.groove += 'M' + poly(at([(-L + ln * k, -hw(-L + ln * k) * 0.22 + (rnd() - 0.5) * 0.5) for k in (0.12, 0.5, 0.88)]))
        for k0, k1 in ((0.06, 0.22 + 0.12 * rnd()), (0.4 + 0.1 * rnd(), 0.58 + 0.1 * rnd()), (0.76 + 0.06 * rnd(), 0.94)):
            if rnd() < 0.8:
                row.ash += 'M' + poly(at([(-L + ln * k, -hw(-L + ln * k) + 0.75) for k in (k0, (k0 + k1) / 2, k1)]))
    # (its cracks: part way across it, crooked; a hot one up from its underside, the heat showing in it, a cold one down from its top)
    rings = sorted(0.2 + 0.6 * rnd() for _ in range(1 + (rnd() < 0.7)))
    for j, k in enumerate(rings):
        u, w = -L + ln * k, hw(-L + ln * k)
        reach = 0.45 + 0.3 * rnd()
        Q = [(u + (rnd() - 0.5) * 0.6, w - 0.2)] + [(u + (rnd() - 0.5) * 1.6, w - 2 * w * reach * f) for f in (0.35, 0.7, 1)]
        glows = hot is not None and j < (2 if hot == 0 else 1)
        if not glows:
            Q = [(x, -y) for x, y in Q]
        row.crack += 'M' + poly(at(Q))
        if glows:
            row.glow[hot] = row.glow.get(hot, '') + 'M' + poly(at(Q[:3]))
    (ex, ey), = at([(L - 0.6, 0.15)])
    face = oval(ex, ey, 1.3, h1 * 0.68, ang)
    row.end += face
    if hot is not None and hot < 2 and not row.far:
        row.hotend[hot + 1] = row.hotend.get(hot + 1, '') + face
    # (item 2043, the owner's 「木炭都要有孔洞」: the hole through it, a slit as its end's seen nearly edge on; not on the back row's, too small)
    if not row.far:
        hole(row, oval(ex, ey, 0.55, h1 * 0.28, ang), hot + 1 if hot is not None and hot < 2 else None)


def hole(row, d, hot=None):
    """(item 2043) the hole through a stick, `d` its outline: black, the heat down it from tier `hot` on (None: never)"""
    row.bore += d
    if hot is not None:
        row.hotbore[hot] = row.hotbore.get(hot, '') + d


def hull(P):
    """the convex hull of these points, round the right way"""
    P = sorted(set(P))
    cross = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for p in P:
        while len(lo) > 1 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    for p in reversed(P):
        while len(hi) > 1 and cross(hi[-2], hi[-1], p) <= 0:
            hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]


def butt(row, cx, cy, r, hot=None):
    """a stick seen end on, going back into the heap up to its left (looked at from a little over it): its broken face a little out of
    round, ash crusted along its upper rim, three cracks split out from near its middle; from tier `hot` the heat along its underside and
    down its hole"""
    ry = r * 0.9
    ring = lambda x, y, a, b: [(x + math.cos(t) * a, y + math.sin(t) * b) for t in (i / 14 * 2 * math.pi for i in range(14))]
    side = hull(ring(cx, cy, r, ry) + ring(cx - r * 0.45, cy - r * 0.95, r * 0.72, ry * 0.72))
    row.body.append(f'<path class="fe-cb" d="M{poly(side)}Z"/>')
    face = [(cx + math.cos(t) * r * (0.93 + 0.12 * rnd()), cy + math.sin(t) * ry * (0.93 + 0.12 * rnd())) for t in (i / 11 * 2 * math.pi for i in range(11))]
    fd = f'M{poly(face)}Z'
    row.body.append(f'<path class="fe-face" d="{fd}"/>')
    if hot is not None:
        row.under.append(f'<path class="fe-hot{tier(hot)}" d="{fd}"/>')
    row.ash += 'M' + poly([(cx + math.cos(math.radians(a)) * r * 0.8, cy + math.sin(math.radians(a)) * ry * 0.8) for a in (200 + rnd() * 15, 240, 280, 300 + rnd() * 20)])
    a0 = rnd() * math.pi * 2
    for i in range(3):
        a = a0 + i * 2 * math.pi / 3 + (rnd() - 0.5) * 0.8
        Q = [(cx + (rnd() - 0.5) * r * 0.25, cy + (rnd() - 0.5) * ry * 0.25)] + [
            (cx + math.cos(a + (rnd() - 0.5) * 0.3) * r * f, cy + math.sin(a + (rnd() - 0.5) * 0.3) * ry * f) for f in (0.45, 0.88 if i == 0 else 0.6 + 0.2 * rnd())]
        row.crack += 'M' + poly(Q)
    # (item 2043: what glows of it is the hole alone: with its three cracks lit as well it was a badge)
    hole(row, oval(cx, cy, r * 0.36, ry * 0.36), hot)


# (back to front, each row over the ones before: its top `off` under the crest, its sticks leaning `follow` as much as the heap's side does;
# a stick ('s', x, length, thickness, its own lean on that, the tier it catches at: None not), a stick seen end on ('b', x, radius, tier),
# or one laid across the heap ('x', x, y, length, thickness, degrees, tier))
HEAP = [
    dict(far=True, off=0, follow=0.55, beat=0, pieces=[
        ('s', 86, 20, 6.4, -2, 3), ('s', 109, 22, 6.8, 3, 2), ('s', 133, 23, 7.2, -3, 1), ('s', 158, 24, 7.2, 2, 1),
        ('s', 183, 22, 7.0, -2, 2), ('s', 206, 21, 6.6, 3, 3)]),
    dict(off=5, follow=0.45, beat=1.1, pieces=[
        ('s', 95, 25, 8.8, 3, 2), ('s', 124, 27, 9.4, -2, 1), ('s', 153, 28, 9.6, 2, 0), ('s', 182, 27, 9.2, -3, 1),
        ('s', 210, 24, 8.8, 2, 2)]),
    dict(beat=1.7, pieces=[('x', 124, 171.5, 26, 8.2, 24, 1), ('x', 178, 172.5, 24, 8.0, -20, 2)]),
    dict(off=12.5, follow=0.3, beat=2.2, pieces=[
        ('s', 103, 30, 11, 5, 2), ('b', 127, 6.2, 1), ('s', 152, 32, 11.8, -2, 0), ('b', 178, 5.8, 1), ('s', 202, 28, 11, -4, 2)]),
    dict(off=24, follow=0.2, beat=0.6, pieces=[
        ('s', 118, 34, 13, 4, 2), ('s', 156, 38, 14.5, -2, 1), ('s', 194, 32, 13, -5, 3)]),
]


def heap():
    out = ''
    for spec in HEAP:
        row = Row(spec.get('far', False), spec['beat'])
        off, follow = spec.get('off', 0), spec.get('follow', 0)
        for p in spec['pieces']:
            if p[0] == 's':
                _, x, ln, th, lean, hot = p
                rod(row, x, crest(x) + off + th / 2, ln, th, slope(x) * follow + lean, hot)
            elif p[0] == 'b':
                _, x, r, hot = p
                butt(row, x, crest(x) + off + r * 0.95 + r * 0.9 * 0.72, r, hot)
            else:
                _, x, y, ln, th, ang, hot = p
                rod(row, x, y, ln, th, ang, hot)
        out += row.svg()
    return out


coals = heap()
# (a few flecks of ash going up off the heap, each its own way and time (.fe-flecks))
flecks = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" style="animation-delay:{dl:.2f}s;--dx:{dx}px"/>'
                 for x, y, r, dl, dx in ((128, 169, 1, -0.4, -5), (149, 166, 0.85, -2.1, 3), (171, 168, 1.05, -3.3, 6), (112, 173, 0.8, -1.2, -3)))

# (item 1236, the owner's 「外面的圓圈可以做成圓圈造型」「做成盤子造型」: the medallion a plate seen from over it: its rim from the well (r 88)
# out to its lip (r 106), glazed amber, darker down its slope into the well, the glaze thin and the clay pale at its lip; a fine gold line round
# the rim, the glaze's shine on it to the upper left and a faint one across; the well the dark ground the flames and the waves are in, as the
# disc was. Item 1246, the owner's 「瓷器碗通常為亮白色」: white porcelain (hakuji) now, not the amber glaze: a cool grey down its slope into the
# well where it's in its own shade, bright white across the rim, the lip's edge a touch grey where it turns down; the line where the slope
# meets the well grey, not amber; the gold line round the rim kept (kinsai), the well, its flames and its waves as they were)
# (item 1271, the owner's 「白色好像太搶戲了」: that white rim the brightest and the biggest thing in the emblem, ahead of the fish and
# the fire: the porcelain's cool white kept but dimmer (its crown #d6dbdd, was #fbfcfc), and lit as a plate in the night over a fire is,
# fe-rimlight over it: in shade over its top, warm from the flames under its bottom; the glaze's shine and the well's line toned with it)
# (item 1325, the owner's 「外面白色這圈忘記拿掉了」: the white rim round it all taken away (item 1289's 「白圈也拿掉」 had been taken for
# the eye's: the ring the raw eye and the cooked one made faded one into the other, and the pale disc under the X); the well grown out to
# where the gold line was (r 97, 88 it was), so the medallion's as big as the rim's inside was, its flames and its sea with it, the gold
# line its edge, drawn over the flames' foot and under the fish (1.5 wide at 0.9, 1.1 at 0.75 on the white). The bamboo skewer's two
# binding marks gone with it: the skewer itself never drawn (its gradient by its bounding box, and a line straight along has no height for
# it to go by, so nothing's painted), its marks were left on the rim and would have hung in the air outside the medallion)
# (item 1450: two drawings now, the fire's pictures between them: the well, its sea and the fire's light on them; the coals, the sparks, the gold
# line, the fish and its steam. The picture's path is the page's own, /textures/…: Vite gives it the site's base in index.html, GrillingFish in
# the app's)
# (item 1464: nothing in the fish blurred by a filter any more, nor anything that flickers inside its clip, so the one group that moves it is
# the compositor's to move while the page is held up; the turn of 16 degrees inside that group, not round it)
svg = f'''<svg class="fish-emblem fe-back" viewBox="0 0 300 220" aria-hidden="true">
<defs>
<radialGradient id="fe-disc" cx="0.5" cy="0.42" r="0.6"><stop offset="0" stop-color="#3a2416"/><stop offset="1" stop-color="#160d07"/></radialGradient>
<linearGradient id="fe-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:{BACK}"/><stop offset="0.4" style="stop-color:{SIDE}"/><stop offset="0.62" style="stop-color:{SHINE}"/><stop offset="1" style="stop-color:{BELLY}"/></linearGradient>
<linearGradient id="fe-tailfin" x1="214" y1="0" x2="247" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0.1" style="stop-color:{FIN_ROOT}"/><stop offset="1" style="stop-color:{FIN_EDGE}"/></linearGradient>
<linearGradient id="fe-topfin" x1="0" y1="60" x2="0" y2="38" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:{FIN_ROOT}"/><stop offset="1" style="stop-color:{FIN_EDGE}"/></linearGradient>
<linearGradient id="fe-underfin" x1="0" y1="130" x2="0" y2="151" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:{FIN_ROOT}"/><stop offset="1" style="stop-color:{FIN_EDGE}"/></linearGradient>
<linearGradient id="fe-pecfin" x1="114" y1="0" x2="146" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:{PEC_ROOT}"/><stop offset="1" style="stop-color:{PEC_TIP}"/></linearGradient>
<linearGradient id="fe-scale" x1="0" y1="54" x2="0" y2="134" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0.36"/><stop offset="0.45" stop-color="#fff" stop-opacity="0.24"/><stop offset="0.8" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="fe-hearth" cx="150" cy="198" r="104" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff9a3c" stop-opacity="0.7"/><stop offset="0.4" stop-color="#f2601c" stop-opacity="0.42"/><stop offset="0.72" stop-color="#a8320c" stop-opacity="0.18"/><stop offset="1" stop-color="#7a1f06" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-coalhot" x1="0" y1="0" x2="0" y2="1"><stop offset="0.45" stop-color="#ff5a14" stop-opacity="0"/><stop offset="0.82" stop-color="#ff5a14" stop-opacity="0.5"/><stop offset="1" stop-color="#ffa53c" stop-opacity="0.92"/></linearGradient>
<linearGradient id="fe-coal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#48433f"/><stop offset="0.3" stop-color="#2b2725"/><stop offset="0.72" stop-color="#161312"/><stop offset="1" stop-color="#2a1007"/></linearGradient>
<linearGradient id="fe-coalfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3532"/><stop offset="0.4" stop-color="#211d1b"/><stop offset="0.8" stop-color="#121010"/><stop offset="1" stop-color="#2e0f05"/></linearGradient>
<radialGradient id="fe-core"><stop offset="0" stop-color="#fff0b8"/><stop offset="0.3" stop-color="#ffbf5a"/><stop offset="0.62" stop-color="#ff7a24" stop-opacity="0.9"/><stop offset="0.85" stop-color="#c8380c" stop-opacity="0.55"/><stop offset="1" stop-color="#7a1a04" stop-opacity="0"/></radialGradient>
<radialGradient id="fe-core2"><stop offset="0" stop-color="#ff9a3c" stop-opacity="0.8"/><stop offset="0.6" stop-color="#e0521a" stop-opacity="0.5"/><stop offset="1" stop-color="#a02a08" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-lit" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffac4a" stop-opacity="0.8"/><stop offset="0.2" stop-color="#ff8a34" stop-opacity="0.4"/><stop offset="0.5" stop-color="#ff7a2a" stop-opacity="0"/></linearGradient>
<filter id="fe-mist" x="-60%" y="-60%" width="220%" height="220%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="18"/><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="fe-smoke"><stop offset="0" stop-color="#f4ead8" stop-opacity="0.55"/><stop offset="1" stop-color="#f4ead8" stop-opacity="0"/></radialGradient>
<radialGradient id="fe-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.5"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="fe-toast"><stop offset="0" stop-color="#5c2606" stop-opacity="0.78"/><stop offset="0.55" stop-color="#6e300a" stop-opacity="0.44"/><stop offset="1" stop-color="#7a3a10" stop-opacity="0"/></radialGradient>
<radialGradient id="fe-char"><stop offset="0" stop-color="#241005" stop-opacity="0.9"/><stop offset="0.5" stop-color="#3e1a08" stop-opacity="0.62"/><stop offset="1" stop-color="#5a2a0e" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.42" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="fe-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1a08" stop-opacity="0.55"/><stop offset="0.25" stop-color="#3a1a08" stop-opacity="0"/><stop offset="0.85" stop-color="#3a1a08" stop-opacity="0"/><stop offset="1" stop-color="#3a1a08" stop-opacity="0.4"/></linearGradient>
<linearGradient id="fe-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc8e"/><stop offset="0.45" stop-color="#b8862e"/><stop offset="0.7" stop-color="#f0cd78"/><stop offset="1" stop-color="#9c6f24"/></linearGradient>
<radialGradient id="fe-iris" cx="0.38" cy="0.34" r="0.72"><stop offset="0" stop-color="#f8faf8"/><stop offset="0.6" stop-color="#c8d1d2"/><stop offset="1" stop-color="#8b989b"/></radialGradient>
<radialGradient id="fe-pupil" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#3a3640"/><stop offset="0.5" stop-color="#141017"/><stop offset="1" stop-color="#050405"/></radialGradient>
<radialGradient id="fe-orbit"><stop offset="0.66" stop-color="{INK}" stop-opacity="0"/><stop offset="0.8" stop-color="{INK}" stop-opacity="0.22"/><stop offset="1" stop-color="{INK}" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-length" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.14"/><stop offset="0.3" stop-color="#000" stop-opacity="0"/><stop offset="0.78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.24"/></linearGradient>
<radialGradient id="fe-cheek"><stop offset="0" stop-color="#fff" stop-opacity="0.3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<clipPath id="fe-in"><circle cx="150" cy="110" r="97"/></clipPath>
<clipPath id="fe-skin"><path d="{BODY}"/></clipPath>
</defs>
<circle cx="150" cy="110" r="97" fill="url(#fe-disc)"/>
<circle cx="150" cy="110" r="95.6" fill="none" stroke="#000" stroke-width="3" opacity="0.3"/>
<g clip-path="url(#fe-in)">
<g class="fe-sea" fill="none" stroke="#c9a24a" stroke-width="1">{seigaiha}</g>
<circle class="fe-hearth" cx="150" cy="110" r="97" fill="url(#fe-hearth)"/>
</g>
</svg>
<div class="fe-fire" aria-hidden="true"><i><img src="/textures/loading-fire.webp" decoding="sync" alt="" draggable="false"></i></div>
<svg class="fish-emblem fe-front" viewBox="0 0 300 220" aria-hidden="true">
<g clip-path="url(#fe-in)">
<g class="fe-breathe fe-heart"><ellipse class="fe-t2" cx="150" cy="199" rx="98" ry="21" fill="url(#fe-core2)"/><ellipse cx="150" cy="197" rx="74" ry="22" fill="url(#fe-core)"/></g>
<g class="fe-coals">{coals}</g>
<g class="fe-haze fe-t2" fill="url(#fe-glow)"><ellipse cx="150" cy="167" rx="46" ry="7"/><ellipse cx="150" cy="167" rx="46" ry="7" style="animation-delay:-1.4s"/></g>
<g class="fe-flecks" fill="#efe9df">{flecks}</g>
<g class="fe-sparks" fill="#ffd27a">{sparks}</g>
</g>
<circle cx="150" cy="110" r="97.5" fill="none" stroke="url(#fe-gold)" stroke-width="1.5" opacity="0.9"/>
<g class="fe-fish">
<g transform="rotate(-16 150 100) translate(150 100) scale(0.94) translate(-150 -100)" stroke-linecap="round" stroke-linejoin="round">
<path d="{TAIL}" fill="url(#fe-tailfin)"/>
<path d="{tail_rays}" fill="none" style="stroke:{RAY}" stroke-width="0.75" opacity="0.62"/>
<g class="fe-salt">{SALT_TAIL}</g>
<path d="{TAIL}" fill="none" stroke="{INK}" stroke-width="1.5"/>
<path d="{DORSAL}" fill="url(#fe-topfin)"/>
<path d="{soft_d}" fill="none" style="stroke:{RAY}" stroke-width="0.75" opacity="0.62"/>
<path d="{spines_d}" fill="{INK}" opacity="0.6"/>
<g class="fe-salt">{SALT_DORSAL}</g>
<path d="{DORSAL}" fill="none" stroke="{INK}" stroke-width="1.5"/>
<path d="{PELVIC}{ANAL}" fill="url(#fe-underfin)"/>
<path d="{under_rays}" fill="none" style="stroke:{RAY}" stroke-width="0.75" opacity="0.62"/>
<path d="{anal_spines}" fill="{INK}" opacity="0.6"/>
<g class="fe-salt">{SALT_UNDER}</g>
<path d="{PELVIC}{ANAL}" fill="none" stroke="{INK}" stroke-width="1.5"/>
<path d="{BODY}" fill="url(#fe-body)"/>
<g clip-path="url(#fe-skin)">
<rect x="60" y="50" width="160" height="94" fill="url(#fe-length)"/>
<path class="fe-scales" d="{SCALES}" fill="none" stroke="url(#fe-scale)" stroke-width="0.85"/>
<path d="{stripes}" fill="none" stroke="{INK}" stroke-width="0.8" opacity="0.12"/>
<path d="M114 76.3C143 67.3 180 71.3 214 97.3" fill="none" stroke="#fff" stroke-width="0.7" opacity="0.2"/>
<path d="M114 75C143 66 180 70 214 96" fill="none" stroke="{INK}" stroke-width="0.9" opacity="0.32"/>
<rect class="fe-browned" x="60" y="52" width="164" height="90" fill="url(#fe-edge)"/>
<g class="fe-toast" fill="url(#fe-toast)">{TOAST}</g>
<g class="fe-char" fill="url(#fe-char)">{CHAR}</g>
<ellipse class="fe-browned" cx="150" cy="132" rx="76" ry="16" fill="url(#fe-glow)"/>
<path d="M76 98 C110 84 170 82 214 96" fill="none" stroke="url(#fe-sheen)" stroke-width="12" opacity="0.55"/>
<ellipse cx="97" cy="101" rx="9" ry="14" fill="url(#fe-cheek)"/>
<path d="{BACKLIT}" fill="none" stroke="#fff" stroke-width="1.2" opacity="0.22"/>
<path class="fe-browned" d="M100 72 C130 61 172 63 202 82" fill="none" stroke="#ffe7b0" stroke-width="7" stroke-opacity="0.14"/>
<g class="fe-crust" fill="none" stroke="#fffaf0"><path d="{crust_s}" stroke-width="1.1"/><path d="{crust_b}" stroke-width="1.7"/></g>
<path d="{BROW}" fill="none" stroke="#fff" stroke-width="2.6" opacity="0.42"/>
</g>
<path class="fe-lit" d="{BODY}" fill="url(#fe-lit)"/>
<path d="{BODY}" fill="none" stroke="{INK}" stroke-width="2.2"/>
<path d="M110.5 72 C119.5 88 119.5 108 110.5 122" fill="none" stroke="#000" stroke-width="3" opacity="0.12"/>
<path d="M105.2 73 C113.2 88.5 113.2 106.5 105.2 121" fill="none" stroke="#fff" stroke-width="0.9" opacity="0.18"/>
<path d="M108 70 C117 88 117 108 108 124" fill="none" stroke="{INK}" stroke-width="1.8"/>
<path d="M100 76 C106 88 106 104 100 116" fill="none" stroke="{INK}" stroke-width="0.8" opacity="0.5"/>
<path d="{PEC}" fill="url(#fe-pecfin)" opacity="0.95"/>
<path d="{pec_rays}" fill="none" style="stroke:{FIN_EDGE}" stroke-width="0.6" opacity="0.5"/>
<g class="fe-salt">{SALT_PEC}</g>
<path d="{PEC}" fill="none" stroke="{INK}" stroke-width="1.1"/>
<path class="fe-mouth-shut" d="M68 101 L78 103" fill="none" stroke="{INK}" stroke-width="1.4"/>
<g class="fe-mouth-open">
<path d="M64.8 98.4 C70 97.2 76 99.4 81 103 C76.6 107.6 71.2 111.8 66.6 113.2 C64.8 108.4 64.3 103.2 64.8 98.4 Z" fill="#3a1608" stroke="{INK}" stroke-width="1.4"/>
<path d="M67.4 111.2 C71.8 109.8 76.2 106.8 79.4 103.6" fill="none" stroke="#f3c98a" stroke-width="0.9" opacity="0.55"/>
<path d="M66.2 101.4 C69.8 100.8 74.2 102 77.6 104" fill="none" stroke="#7a2a10" stroke-width="1.8" opacity="0.8"/>
</g>
<path d="M66.5 98.5 C70 96.5 74 97 77 99.5" fill="none" stroke="{INK}" stroke-width="1.1" opacity="0.7"/>
<path class="fe-mouth-shut" d="M69.4 104.4 C72.6 106.2 76 106 78.8 104.6" fill="none" stroke="{INK}" stroke-width="0.8" stroke-opacity="0.4"/>
<circle cx="89" cy="86" r="9.8" fill="url(#fe-orbit)"/>
<g class="fe-eye-raw">
<circle cx="89" cy="86" r="7" fill="url(#fe-iris)" stroke="{INK}" stroke-width="1.6"/>
<circle cx="89.5" cy="86.4" r="3.9" fill="url(#fe-pupil)"/>
<circle cx="91.3" cy="84.4" r="1.45" fill="#fff"/>
<circle cx="88" cy="88.4" r="0.65" fill="#fff" opacity="0.75"/>
</g>
<g class="fe-eye-done">
<path d="M83.6 80.6 L94.4 91.4 M94.4 80.6 L83.6 91.4" fill="none" stroke="{INK}" stroke-width="2.9"/>
</g>
</g>
</g>
<g class="fe-steam" filter="url(#fe-mist)">
<ellipse cx="120" cy="40" rx="18" ry="26" fill="url(#fe-smoke)" style="animation-delay:0s"/><ellipse cx="152" cy="30" rx="22" ry="30" fill="url(#fe-smoke)" style="animation-delay:.9s"/><ellipse cx="186" cy="42" rx="16" ry="24" fill="url(#fe-smoke)" style="animation-delay:1.8s"/>
</g>
</svg>'''
svg = re.sub(r'\n', '', svg)

# (item 1558, the owner's 「基本上考一半，魚的眼睛就應該要X」: the eye gives way to the X at 50% (--fe-x), still at once as below; the mouth
# opens at 85% as it did (--fe-cooked), so the loading has two changes to show: halfway the X, nearly done the open mouth)
# (item 1289, the owner's 「淡入淡出效果拿掉，就直接變化，然後白圈也拿掉」: the raw eye and the shut mouth give way to the cooked X and the open
# mouth at once at 85% (they were faded one into the other from 72% to 92%, the two eyes seen through each other on the way, a pale ring round
# a dark pupil); the cooked one its X alone (a pale disc was under it); the raw eye still white round its dark pupil, as a fresh fish's is
# (made dark for a while, and the owner asked 「魚眼怎是黑的」: the ring to go was the one seen on the way and the disc, not the eye's white))
# (item 1450: the fire's box the well's (a circle: its own round clip is the compositor's), the sheet in a window in it a picture's size, moved by
# a whole picture at a time: one thing moved by one transform, so it goes on while the page is held up reading the models, as the rest does)
# (item 1464: as it browns, by --done: its skin from a quarter of the way (mixc), its edges from 30%, the brown in from its edges from 46%,
# the blisters from 64%; its scales fainter as it cooks; the salt on it from the first, whiter as it cooks)
def pc(a, b):
    return f'{a / b * 100:.3f}%'


steps = ' '.join(f'{k / FRAMES * 100:.4g}% {{ transform: translate({-(k % COLS) * 100 / COLS:.4g}%, {-(k // COLS) * 100 / ROWS:.4g}%); }}' for k in range(FRAMES)).replace('(-0%', '(0%').replace(' -0%', ' 0%')
CSS = """.fish-emblem { width: min(300px, 64vw); height: auto; margin-bottom: -10px; overflow: visible;
  --fe-x: clamp(0, calc((var(--done, 0) - 0.5) * 10000), 1); --fe-cooked: clamp(0, calc((var(--done, 0) - 0.85) * 10000), 1); }
.fish-emblem.fe-back { position: absolute; left: 0; top: 0; filter: drop-shadow(0 12px 22px rgb(0 0 0 / 0.5)); }
.fish-emblem.fe-front { position: relative; }
.fe-fire { position: absolute; left: FIRE_L; top: FIRE_T; width: FIRE_W; aspect-ratio: 1; border-radius: 50%; overflow: hidden; pointer-events: none;
  mix-blend-mode: screen; }
.fe-fire i { position: absolute; left: 0; top: FIRE_UP; width: 100%; aspect-ratio: FIRE_BOX; overflow: hidden; }
.fe-fire img { position: absolute; left: 0; top: 0; width: FIRE_COLS; max-width: none; height: auto; will-change: transform; animation: fe-fire FIRE_S step-end infinite; }
.fish-emblem .fe-hearth { animation: fe-flare 2.3s ease-in-out infinite; }
.fish-emblem .fe-lit { animation: fe-flare 1.7s ease-in-out infinite; }
.fish-emblem .fe-breathe { animation: fe-breathe 3.4s ease-in-out infinite; }
.fish-emblem .fe-cb { fill: url(#fe-coal); stroke: #0b0908; stroke-width: 0.7px; stroke-linejoin: round; }
.fish-emblem .fe-cb.fe-far { fill: url(#fe-coalfar); }
.fish-emblem .fe-face { fill: #1d1a18; stroke: #0b0908; stroke-width: 0.7px; stroke-linejoin: round; }
.fish-emblem .fe-hot { fill: url(#fe-coalhot); }
.fish-emblem .fe-sheen { fill: none; stroke: #8d867e; stroke-width: 0.7px; stroke-linecap: round; stroke-linejoin: round; opacity: 0.4; }
.fish-emblem .fe-rim { fill: none; stroke: #ff9b4c; stroke-width: 0.9px; stroke-linecap: round; stroke-linejoin: round; opacity: 0.6; }
.fish-emblem .fe-groove { fill: none; stroke: #050403; stroke-width: 0.6px; stroke-linecap: round; stroke-linejoin: round; opacity: 0.5; }
.fish-emblem .fe-ash { fill: none; stroke: #e2dbd0; stroke-width: 1.4px; stroke-linecap: round; stroke-linejoin: round; opacity: 0.62; }
.fish-emblem .fe-crack { fill: none; stroke: #050403; stroke-width: 1.1px; stroke-linecap: round; stroke-linejoin: round; }
.fish-emblem .fe-glow { fill: none; stroke: #ffa04a; stroke-width: 0.7px; stroke-linecap: round; stroke-linejoin: round; }
.fish-emblem .fe-end { fill: #2e2a27; stroke: #9b948b; stroke-width: 0.6px; }
.fish-emblem .fe-end.fe-hotend { fill: #f07c34; stroke: #ffb067; }
.fish-emblem .fe-bore { fill: #050403; stroke: #0b0908; stroke-width: 0.5px; }
.fish-emblem .fe-bore.fe-hotbore { fill: #ffc46a; }
.fish-emblem .fe-t1 { fill-opacity: clamp(0, (var(--done, 0) - 0.1) / 0.3, 1); stroke-opacity: clamp(0, (var(--done, 0) - 0.1) / 0.3, 1); }
.fish-emblem .fe-t2 { fill-opacity: clamp(0, (var(--done, 0) - 0.35) / 0.3, 1); stroke-opacity: clamp(0, (var(--done, 0) - 0.35) / 0.3, 1); }
.fish-emblem .fe-t3 { fill-opacity: clamp(0, (var(--done, 0) - 0.6) / 0.3, 1); stroke-opacity: clamp(0, (var(--done, 0) - 0.6) / 0.3, 1); }
.fish-emblem .fe-flecks circle { opacity: 0; animation: fe-fleck 4.8s ease-out infinite; }
.fish-emblem .fe-haze ellipse { opacity: 0; transform-box: fill-box; transform-origin: 50% 100%; animation: fe-haze 2.8s ease-out infinite; }
.fish-emblem .fe-eye-raw { opacity: calc(1 - var(--fe-x)); }
.fish-emblem .fe-eye-done { opacity: var(--fe-x); }
.fish-emblem .fe-mouth-shut { opacity: calc(1 - var(--fe-cooked)); }
.fish-emblem .fe-mouth-open { opacity: var(--fe-cooked); }
.fish-emblem .fe-sea { animation: fe-sea 3s linear infinite; }
.fish-emblem .fe-row { animation: fe-roll 3.6s ease-in-out infinite; }
.fish-emblem .fe-sparks circle { opacity: 0; animation: fe-spark 2.4s ease-out infinite; }
.fish-emblem .fe-fish { animation: fe-bob 3s ease-in-out infinite; transform-origin: 150px 100px; }
.fish-emblem .fe-steam ellipse { opacity: 0; transform-box: fill-box; transform-origin: 50% 100%; animation: fe-steam 3.6s ease-out infinite; }
.fish-emblem .fe-browned { opacity: clamp(0, (var(--done, 0) - 0.3) / 0.6, 1); }
.fish-emblem .fe-toast { opacity: clamp(0, (var(--done, 0) - 0.46) / 0.4, 1); }
.fish-emblem .fe-char { opacity: clamp(0, (var(--done, 0) - 0.64) / 0.28, 1); }
.fish-emblem .fe-scales { opacity: calc(1 - clamp(0, (var(--done, 0) - 0.4) / 0.5, 1) * 0.55); }
.fish-emblem .fe-crust { opacity: calc(0.15 + var(--done, 0) * 0.65); }
.fish-emblem .fe-salt { opacity: calc(0.35 + var(--done, 0) * 0.6); }
@keyframes fe-fire { FIRE_STEPS }
@keyframes fe-flare { 0%, 100% { opacity: 0.86; } 18% { opacity: 1; } 34% { opacity: 0.78; } 52% { opacity: 0.95; } 70% { opacity: 0.8; } 84% { opacity: 1; } }
@keyframes fe-breathe { 0%, 100% { opacity: 0.78; } 50% { opacity: 1; } }
@keyframes fe-fleck { 0% { opacity: 0; transform: translate(0, 0); } 20% { opacity: 0.95; } 100% { opacity: 0; transform: translate(var(--dx, 0), -24px); } }
@keyframes fe-haze { 0% { opacity: 0; transform: translateY(2px) scale(0.8, 0.7); } 35% { opacity: 1; } 100% { opacity: 0; transform: translateY(-10px) scale(1.15, 1.6); } }
@keyframes fe-spark { 0% { opacity: 0; transform: translate(0, 0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx, 0), -70px); } }
@keyframes fe-sea { to { transform: translateX(-22px); } }
@keyframes fe-roll { 50% { transform: translateY(-3px); } }
@keyframes fe-bob { 50% { transform: translateY(-2px) rotate(-0.8deg); } }
@keyframes fe-steam { 0% { opacity: 0; transform: translateY(14px) scale(0.6); } 30% { opacity: 0.9; } 100% { opacity: 0; transform: translateY(-26px) scale(1.5, 1.3); } }
@media (prefers-reduced-motion: reduce) { .fish-emblem *, .fe-fire img { animation: none !important; } }"""
WIDE = X1 - X0
for name, v in (('FIRE_L', pc(X0, 300)), ('FIRE_T', pc(110 - WIDE / 2, 210)), ('FIRE_W', pc(WIDE, 300)), ('FIRE_UP', pc(Y0 - (110 - WIDE / 2), WIDE)),
                ('FIRE_BOX', f'{WIDE} / {Y1 - Y0}'), ('FIRE_COLS', f'{COLS * 100}%'), ('FIRE_STEPS', steps), ('FIRE_S', f'{SECS}s')):
    CSS = re.sub(rf'\b{name}\b', lambda _: v, CSS)

ts = ('// (written by scripts/fish-emblem.py: edit it there and run it, not here)\n'
      f'export const FISH_EMBLEM = {repr(svg)}\n')
open(os.path.join(ROOT, 'src', 'ui', 'art', 'fishEmblem.ts'), 'w', encoding='utf-8').write(ts)

# (its own file among the styles, imported in its place in src/index.css's order (item 604): written whole; it used to be cut out of
# index.css and put back at its end, after everything added since)
p = os.path.join(ROOT, 'src', 'styles', 'fish-emblem.css')
open(p, 'w', encoding='utf-8').write('/* ---- fish emblem (scripts/fish-emblem.py) ---- */\n' + CSS + '\n/* ---- end fish emblem ---- */\n')

print('ok', len(svg))
