"""Writes the loading screens' emblem (a little round bream over a charcoal fire, in a gold-ringed medallion: calm and silver-blue at first,
from the middle of the bar hot, red and sweating, item 1453; cooked, salt on its fins, its
eye an X and its mouth open, item 1230, changed at once, item 1289; item 1228,
the owner's 「魚的樣子可參考」 a black seabream model: it was an ayu; drawn anew, likeable, item 1461): src/ui/art/fishEmblem.ts
and its rules, src/styles/fish-emblem.css. Both loading screens show it from there: the app's veil (ui/screens/LoadingScreen, cooked by
--done, how it's taking it by a class on its wrap: game/system/loadingFish) and index.html's first placeholder (raw, no class), which
vite.config.ts's bootLook writes into the page (item 798; this wrote it into
index.html itself before). The fire under it is a sheet of pictures (item 1450: scripts/loading_fire.py), stepped through here.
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
INK = '#2a1913'


def r1(v):
    return f'{v:.1f}'.removesuffix('.0')


def mixc(raw, hot, done, red):
    """a colour of its skin, mixed in CSS by --done (0..1): raw, red with the heat by `red` (its belly first, its back last), then browned"""
    warm = f'color-mix(in oklab, {raw}, {hot} calc(clamp(0, (var(--done, 0) - {red - 0.2:.2f}) / 0.2, 1) * 100%))'
    return f'color-mix(in oklab, {warm}, {done} calc(clamp(0, (var(--done, 0) - 0.68) / 0.2, 1) * 100%))'


BACK = mixc('#3f5f78', '#cb5a49', '#9c4f18', 0.5)
SIDE = mixc('#93b8ca', '#f8a189', '#de9640', 0.42)
BELLY = mixc('#f6faf6', '#ffe6d8', '#fde7b8', 0.3)
FIN = mixc('#3a566c', '#b34c3e', '#86400f', 0.5)
FINLIT = mixc('#86abc0', '#f89781', '#d48d3c', 0.44)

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
# (item 1461, the owner's 「這魚不行，不討喜；而且魚得舌頭根本不會這樣」: a likeness of a kurodai before (item 1228), grey, thick-lipped, mottled with
# char and salt as it cooked, its colours going through a dull brown; and hot (item 1453) a lid hung half over its eye and a dog's tongue hung
# out of it. Drawn anew, a fish to be fond of, still a bream: deep and round, its head up and its tail flicked up behind it as one's skewered to
# be grilled, its back arched, a row of spines and a soft lobe in its long dorsal fin, its tail forked; a big round eye, white round its dark
# pupil (item 1289: 「魚眼怎是黑的」), a small mouth, a pink cheek; clean shapes in one line, its scales a few neat rows. It shows the heat as a
# fish could: gone red from its belly up, its cheeks blown up and let go, its mouth round and puffing, its gill and its side fin going; no tongue,
# no brow, only the skin folded a little over its eye)
BODY = ('M62 97C61 84 68 69 81 58C97 45 119 40 141 42C167 45 187 60 211 55C215 61 217.5 67 218 74'
        'C207 104 178 134 136 137C98 139 64 124 62 97Z')
def bez(a, b, c, d, t):
    u = 1 - t
    return tuple(u ** 3 * p + 3 * u * u * t * q + 3 * u * t * t * r + t ** 3 * s for p, q, r, s in zip(a, b, c, d))
BACK_AT = [bez((81, 58), (97, 45), (119, 40), (141, 42), i / 30) for i in range(30)] + [bez((141, 42), (167, 45), (187, 60), (211, 55), i / 30) for i in range(31)]
def back(x):
    """how high its back is at x"""
    (x0, y0), (x1, y1) = next((a, b) for a, b in zip(BACK_AT, BACK_AT[1:]) if a[0] <= x <= b[0])
    return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
# (its dorsal fin: nine spines, each a little back from its root, the skin between them dipping; the soft lobe behind them)
ROOTS = [(106 + i * 8.4, back(106 + i * 8.4)) for i in range(9)]
TIPS = [(x + 5.5, y - h) for (x, y), h in zip(ROOTS, (11, 18, 22.5, 24.5, 24.5, 23, 20.5, 18, 16))]
DORSAL = (f'M{r1(ROOTS[0][0] - 6)} {r1(ROOTS[0][1] + 5)}Q{r1(ROOTS[0][0] - 1)} {r1(TIPS[0][1] + 3)} {r1(TIPS[0][0])} {r1(TIPS[0][1])}'
          + ''.join(f'Q{r1((a + c) / 2 + 0.4)} {r1(max(b, d) + 3.6)} {r1(c)} {r1(d)}' for (a, b), (c, d) in zip(TIPS, TIPS[1:]))
          + 'C188 32 197 40 198 62L150 54Z')
DORSAL_RAYS = ''.join(f'M{r1(x)} {r1(y + 4)}L{r1(a)} {r1(b + 2)}' for (x, y), (a, b) in zip(ROOTS, TIPS)) + 'M180 60L186 39M187 61L192 46'
TAIL = ('M206 57C214 50 221 33 236 22C244 16.5 250 20 248.5 29C247 38 243.5 43 244 48.5C249 52 257 57 262 66'
        'C266 74 260.5 79 252 78C238 76 226 79 214.5 77Z')
TAIL_RAYS = 'M220 55L240 27M223 59.5L241 41M226 64L245 57M225 69L254 69.5'
UNDER = 'M112 131C113 143 121 153 133 157C139 152 137 141 131 133ZM160 127C163 139 171 148 183 149C189 141 197 129 203 108Z'
UNDER_RAYS = 'M120 138L129 151M172 131L180 144M181 126L187 138'
SIDE_FIN = 'M0 -5C9 -14 25 -17 36 -10C42 -5 41 3 35 8C25 15 9 13 0 6Z'
SIDE_FIN_RAYS = 'M7 -3.6C14 -7.4 23 -8.8 30 -7M8 0.4C16 -1.2 26 -1.2 34.5 -0.4M7 4.4C14 6 22 6.4 29 5.6'
GILL = 'M119 56C132 75 133 104 117 125'
# (its scales: their round edges to its tail, each column half a scale on from the last)
SCALES = ''.join(f'M{x} {r1(50 + j * 11 + i % 2 * 5.5)}a6.4 6.4 0 0 1 0 11' for i, x in enumerate(range(131, 212, 9)) for j in range(9))
# (browned: the salt come up white on its fins' tips, as they're salted thick not to burn, and its side cut twice so it cooks through)
def flat(d, n=10):
    """a path of M, L, C and Q, as its points"""
    nums = [(m[0], [float(v) for v in re.findall(r'-?[0-9.]+', m[1])]) for m in re.findall(r'([MLCQ])([^MLCQZ]*)', d)]
    out = []
    for c, v in nums:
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
DICE = random.Random(5)
def salt(d, tips, wide=6, stray=5):
    """white along a fin's edge about each of its tips (x, y, how far round it), its inner side uneven, and grains strayed off it"""
    poly, band, dots = flat(d, 14), '', ''
    for x, y, r in tips:
        near = [i for i, p in enumerate(poly) if math.hypot(p[0] - x, p[1] - y) < r]
        run = poly[near[0]:near[-1] + 1]
        if len(run) < 3:
            continue
        inner = []
        for i in range(0, len(run), 2):
            (a, b), (c, e) = run[max(0, i - 1)], run[min(len(run) - 1, i + 1)]
            n = math.hypot(c - a, e - b) or 1
            nx, ny = -(e - b) / n, (c - a) / n
            if depth(poly, run[i][0] + nx * 2, run[i][1] + ny * 2) < 0:
                nx, ny = -nx, -ny
            k = min(1, i / 3, (len(run) - 1 - i) / 3) * wide * (0.7 + DICE.random() * 0.6)
            while k > 1 and depth(poly, run[i][0] + nx * k, run[i][1] + ny * k) < min(1, k * 0.2):
                k *= 0.8
            inner.append((run[i][0] + nx * k, run[i][1] + ny * k))
            if 1 < i < len(run) - 2 and DICE.random() < stray / len(run) * 2:
                q = (run[i][0] + nx * (k + 2 + DICE.random() * 2.4), run[i][1] + ny * (k + 2 + DICE.random() * 2.4))
                if depth(poly, *q) > 2:
                    dots += f'M{r1(q[0])} {r1(q[1])}h.01'
        band += 'M' + 'L'.join(f'{r1(a)} {r1(b)}' for a, b in run)
        for (a, b), (c, e) in zip(inner[::-1], inner[::-1][1:] + [run[0]]):
            band += f'Q{r1(a)} {r1(b)} {r1((a + c) / 2)} {r1((b + e) / 2)}'
        band += 'Z'
    return band, dots
def grains(*sets):
    return f'<path d="{"".join(b for b, _ in sets)}" fill="#fffaf0"/><path d="{"".join(g for _, g in sets)}" fill="none" stroke="#fffaf0" stroke-width="2"/>'
SALT_TAIL = grains(salt(TAIL, ((243, 22, 20), (259, 74, 19))))
SALT = grains(salt(DORSAL, ((140, 22, 44),), 4, 12), salt(UNDER[:UNDER.index('Z')], ((133, 157, 13),), 5, 3), salt(UNDER[UNDER.index('Z') + 1:], ((183, 149, 16),), 5, 3))
SALT_FIN = grains(salt(SIDE_FIN, ((40, -2, 13),), 5, 3))
CUTS = 'M165 53C164 64 158 76 150 85M187 61C186 71 180 82 172 91'
EYE = (94, 83, 14)
def at_eye(px, py, r, big=0.36, small=0.17):
    """its pupil, put px, py off the eye's middle, and the light in it"""
    x, y = EYE[0] + px, EYE[1] + py
    return (f'<circle cx="{r1(x)}" cy="{r1(y)}" r="{r}" fill="url(#fe-pupil)"/><g class="fe-wet" fill="#fff">'
            f'<circle cx="{r1(x - r * 0.36)}" cy="{r1(y - r * 0.4)}" r="{r1(r * big)}"/><circle cx="{r1(x + r * 0.4)}" cy="{r1(y + r * 0.36)}" r="{r1(r * small)}"/></g>')
WHITE = f'<circle cx="{EYE[0]}" cy="{EYE[1]}" r="{EYE[2]}" fill="url(#fe-white)" stroke="{INK}" stroke-width="2.2"/>'
# (item 1450, the owner's 「火的品質可以再提升」: the fire was three drops of two flat colours standing apart on nothing, each squeezed and leant
# by itself, and lit nothing. Now a real fire's shapes (scripts/loading_fire.py's pictures, stepped through by .fe-fire, light added to the dark
# behind it) over a bed of coals: lumps of charcoal, corners taken off, lit along their tops and ashy there, the heat showing between them and in
# their cracks; the fire's light on the well behind it (.fe-hearth) and up under the fish (.fe-lit), both flickering)
coal_seed = 11
def rnd():
    global coal_seed
    coal_seed = coal_seed * 16807 % 2147483647
    return coal_seed / 2147483647
def lump(cx, cy, rx, ry, turn, n=8):
    """a many-sided stone, each corner rounded off"""
    P = []
    for i in range(n):
        a = (i + 0.25 * (rnd() - 0.5)) / n * math.pi * 2 + turn
        k = 0.86 + rnd() * 0.22
        P.append((cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k))
    along = lambda a, b, k: (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
    at = lambda p: f'{r1(p[0])} {r1(p[1])}'
    d = 'M' + at(along(P[0], P[1], 0.22))
    for i in range(n):
        a, b, c = P[i], P[(i + 1) % n], P[(i + 2) % n]
        d += f'L{at(along(a, b, 0.78))}Q{at(b)} {at(along(b, c, 0.22))}'
    return d + 'Z'
def crack(x, y, w):
    return 'M' + 'L'.join(f'{r1(x + dx * w)} {r1(y + (rnd() - 0.5) * j)}' for dx, j in ((-0.6, 5), (-0.1, 4), (0.15, 5), (0.55, 5)))
COALS = [(92, 191.5, 10, 7), (108, 188.5, 11.5, 7.5), (127, 186.5, 12, 8), (148, 185.5, 12.5, 8.2), (169, 186, 12, 8), (189, 188, 11.5, 7.5), (206, 191.5, 10, 7),
         (101, 197.5, 11, 7), (119, 196.5, 12.5, 7.8), (140, 196, 12.5, 8.2), (161, 196, 12.5, 8.2), (182, 197, 12, 7.8), (199, 198, 10.5, 7),
         (130, 204, 12, 6.5), (152, 204.5, 12.5, 6.5), (173, 204, 11, 6)]
LIT = COALS[:13]
cracks = ''.join(crack(x, y, rx) for i, (x, y, rx, _) in enumerate(COALS) if i % 3 != 1)
lumps = ''.join(f'<path d="{lump(x, y, rx, ry, rnd() * 3)}"/>' for x, y, rx, ry in COALS)
tops = ''.join(f'<path d="M{r1(x - rx * 0.62)} {r1(y - ry * 0.62)}Q{r1(x)} {r1(y - ry * 1.02)} {r1(x + rx * 0.62)} {r1(y - ry * 0.62)}"/>' for x, y, rx, ry in LIT)
ash = ''.join(f'<ellipse cx="{r1(x - rx * 0.1)}" cy="{r1(y - ry * 0.35)}" rx="{r1(rx * 0.5)}" ry="{r1(ry * 0.26)}"/>' for x, y, rx, ry in LIT)

# (item 1453, the owner's 「跑到中間時候魚會流汗，覺得很熱」: from 46% of the bar till it's cooked at 85 (game/system/loadingFish) the fish is
# hot: a bead of sweat comes out on its head, runs down behind its eye in fits and starts, hangs off its chin and falls on the coals, which hiss;
# and at that it screws its eye shut and shudders, the sweat flying off it; half a round later another's run down its side and off its fin's
# tip, gone to steam in the fire. Between them it blows its cheeks up and lets them go, twice a round (item 1461).
# One round of it all is HOT_S long, every part on the one clock from the moment it's hot, so each thing follows from the last. Only moved,
# turned, scaled and shown or not, as the rest: it goes on while the page is held up. All in one drawing with the calm face and the cooked one,
# .fe-raw, .fe-hot and .fe-cooked shown by the wrap's class (no class: raw). With less motion asked for, the beads stand where they come out)
HOT_S = 3.2
def drop(h, w):
    """a drop of sweat, its point at 0 0 and its round end down, h long and w wide, with its shine"""
    r = w / 2
    return (f'<path d="M0 0C{r1(r * 0.34)} {r1(h * 0.3)} {r1(r)} {r1(h * 0.46)} {r1(r)} {r1(h - r)}A{r1(r)} {r1(r)} 0 0 1 {r1(-r)} {r1(h - r)}C{r1(-r)} {r1(h * 0.46)} {r1(-r * 0.34)} {r1(h * 0.3)} 0 0Z" '
            'fill="url(#fe-sweat)" stroke="#1d5474" stroke-width="1" stroke-linejoin="round"/>'
            f'<ellipse cx="{r1(-r * 0.36)}" cy="{r1(h - r * 1.05)}" rx="{r1(r * 0.24)}" ry="{r1(r * 0.42)}" fill="#fff"/>')
def bead(cls, at, h, w, turn=0):
    return f'<g transform="translate({at[0]} {at[1]}){f" rotate({turn})" if turn else ""}"><g class="{cls}">{drop(h, w)}</g></g>'
def way(at, *pts):
    """a bead's way from where it comes out, `at`: at each (% of the round, x, y, how wide, how long, and how it goes on from there)"""
    out = ''
    for pc_, x, y, w, h, *ease in pts:
        go = f'translate({r1(x - at[0])}px, {r1(y - at[1])}px) ' if (x, y) != at else ''
        out += f'{pc_}% {{ opacity: 1; transform: {go}scale({w}, {h});{f" animation-timing-function: {ease[0]};" if ease else ""} }} '
    return out
FALL = 'cubic-bezier(0.5, 0, 0.9, 0.6)'
RUN_AT, SIDE_AT, BROW_AT, NAPE_AT = (112, 48), (175, 60), (79, 58), (136, 45)
RUN_WAY = way(RUN_AT, (0, *RUN_AT, 0, 0, 'ease-out'), (13, *RUN_AT, 1, 1), (20, *RUN_AT, 1, 1, 'ease-in'), (30, 115, 62, 0.96, 1.08, 'ease-out'), (35, 115.8, 69, 1, 1),
              (42, 115.8, 70, 1, 1, 'ease-in'), (53, 114, 94, 0.94, 1.1, 'ease-out'), (60, 107, 121, 0.96, 1.08), (66, 104, 129, 0.92, 1.14, FALL),
              (75, 104, 172, 0.86, 1.2, 'step-start')) + f'75.5%, 100% {{ opacity: 0; transform: translate({r1(104 - RUN_AT[0])}px, {r1(172 - RUN_AT[1])}px) scale(0); }}'
SIDE_WAY = way(SIDE_AT, (0, *SIDE_AT, 0, 0, 'ease-out'), (12, *SIDE_AT, 1, 1, 'ease-in'), (26, 177, 78, 0.96, 1.08, 'ease-out'), (33, 178, 85, 1, 1),
               (40, 178, 86, 1, 1, 'ease-in'), (54, 180, 118, 0.94, 1.1, 'ease-out'), (61, 182, 142, 1, 1), (66, 182.5, 144, 0.92, 1.14, FALL),
               (75, 182.5, 168, 0.86, 1.2, 'step-start')) + f'75.5%, 100% {{ opacity: 0; transform: translate({r1(182.5 - SIDE_AT[0])}px, {r1(168 - SIDE_AT[1])}px) scale(0); }}'
SWEAT = (bead('fe-bead-run', RUN_AT, 15, 10) + bead('fe-bead-side', SIDE_AT, 13, 8.6) + bead('fe-bead-brow', BROW_AT, 12, 8) + bead('fe-bead-nape', NAPE_AT, 10.5, 7)
         # (flying off it as it shudders: their round ends foremost, so turned half about)
         + bead('fe-fly', (66, 70), 10, 6.6, 118) + bead('fe-fly', (76, 55), 11.5, 7.4, 146) + bead('fe-fly', (96, 42), 10.5, 6.8, 176))
# (the coals' hiss where each falls: the one off its chin on their edge, the one off its fin in the thick of the fire, gone to steam over them)
def hiss(x, y, cls):
    return f'<g class="{cls}">' + ''.join(f'<circle class="fe-hiss" cx="{x + dx}" cy="{y + dy}" r="{r}"/>' for dx, dy, r in ((-4, 2, 7), (4, 1, 8), (0, -3, 9))) + '</g>'
HISS = hiss(104, 180, 'fe-hiss-run') + hiss(182, 174, 'fe-hiss-side')
# (its breath, let go from its lips)
PHEW = '<g class="fe-hot" fill="url(#fe-puff)">' + ''.join(f'<circle class="fe-phew" cx="{x}" cy="{y}" r="{r}" style="--go:{go}"/>' for x, y, r, go in ((57, 103, 8, '-27px, -6px'), (58, 106, 6.5, '-17px, 4px'))) + '</g>'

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
svg = f'''<svg class="fish-emblem fe-back" viewBox="0 0 300 220" aria-hidden="true">
<defs>
<radialGradient id="fe-disc" cx="0.5" cy="0.42" r="0.6"><stop offset="0" stop-color="#3a2416"/><stop offset="1" stop-color="#160d07"/></radialGradient>
<linearGradient id="fe-body" x1="0.42" y1="0" x2="0.58" y2="1"><stop offset="0" style="stop-color:{BACK}"/><stop offset="0.42" style="stop-color:{SIDE}"/><stop offset="0.8" style="stop-color:{BELLY}"/></linearGradient>
<radialGradient id="fe-hearth" cx="150" cy="198" r="104" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff9a3c" stop-opacity="0.7"/><stop offset="0.4" stop-color="#f2601c" stop-opacity="0.42"/><stop offset="0.72" stop-color="#a8320c" stop-opacity="0.18"/><stop offset="1" stop-color="#7a1f06" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-coal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b3018"/><stop offset="0.3" stop-color="#2c130b"/><stop offset="1" stop-color="#0e0705"/></linearGradient>
<linearGradient id="fe-heat" x1="0" y1="180" x2="0" y2="208" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd98a"/><stop offset="0.45" stop-color="#ff8a2c"/><stop offset="1" stop-color="#c23408"/></linearGradient>
<linearGradient id="fe-lit" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff9a3c" stop-opacity="0.8"/><stop offset="0.16" stop-color="#ff9a3c" stop-opacity="0.34"/><stop offset="0.42" stop-color="#ff8a34" stop-opacity="0"/></linearGradient>
<filter id="fe-mist" x="-60%" y="-60%" width="220%" height="220%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="18"/><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="fe-smoke"><stop offset="0" stop-color="#f4ead8" stop-opacity="0.55"/><stop offset="1" stop-color="#f4ead8" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-scale" x1="0" y1="44" x2="0" y2="112" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0.44"/><stop offset="0.6" stop-color="#fff" stop-opacity="0.36"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="fe-white" cx="0.42" cy="0.36" r="0.72"><stop offset="0" stop-color="#fff"/><stop offset="0.7" stop-color="#f3f7f7"/><stop offset="1" stop-color="#bccdd4"/></radialGradient>
<linearGradient id="fe-pupil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120c12"/><stop offset="0.55" stop-color="#221a2a"/><stop offset="1" stop-color="#5a4668"/></linearGradient>
<radialGradient id="fe-blush"><stop offset="0" stop-color="#ff5f52" stop-opacity="0.8"/><stop offset="0.6" stop-color="#ff6a5a" stop-opacity="0.5"/><stop offset="1" stop-color="#ff7060" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc8e"/><stop offset="0.45" stop-color="#b8862e"/><stop offset="0.7" stop-color="#f0cd78"/><stop offset="1" stop-color="#9c6f24"/></linearGradient>
<radialGradient id="fe-toast"><stop offset="0" stop-color="#6b2c08" stop-opacity="0.6"/><stop offset="0.5" stop-color="#7a360c" stop-opacity="0.34"/><stop offset="1" stop-color="#8a4210" stop-opacity="0"/></radialGradient>
<radialGradient id="fe-flush"><stop offset="0" stop-color="#ff4330" stop-opacity="0.5"/><stop offset="0.6" stop-color="#ff4330" stop-opacity="0.28"/><stop offset="1" stop-color="#ff4330" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-sweat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="0.5" stop-color="#d3f0ff"/><stop offset="1" stop-color="#7ec8f0"/></linearGradient>
<radialGradient id="fe-puff"><stop offset="0" stop-color="#fffaf0" stop-opacity="0.95"/><stop offset="0.55" stop-color="#fff2e0" stop-opacity="0.5"/><stop offset="1" stop-color="#fff0dc" stop-opacity="0"/></radialGradient>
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
<path class="fe-heat" d="M80 190C98 181 126 178 150 177.5C174 178 202 181 220 190C212 204 180 210 150 210C120 210 88 204 80 190Z" fill="url(#fe-heat)"/>
<g fill="url(#fe-coal)" stroke="#1a0b05" stroke-width="0.9">{lumps}</g>
<g fill="none" stroke="#ff9a48" stroke-width="0.7" stroke-linecap="round" opacity="0.75">{tops}</g>
<g fill="#b9a698" opacity="0.2">{ash}</g>
<path class="fe-heat" d="{cracks}" fill="none" stroke="#ff9d44" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/>
<g class="fe-sparks" fill="#ffd27a">{sparks}</g>
<g class="fe-hot" fill="url(#fe-puff)">{HISS}</g>
</g>
<circle cx="150" cy="110" r="97.5" fill="none" stroke="url(#fe-gold)" stroke-width="1.5" opacity="0.9"/>
<g class="fe-fish">
<g class="fe-shudder">
<g stroke-linecap="round" stroke-linejoin="round">
<g class="fe-tail">
<path d="{TAIL}" style="fill:{FIN}"/>
<path d="{TAIL_RAYS}" fill="none" style="stroke:{FINLIT}" stroke-width="1.6" opacity="0.8"/>
<g class="fe-salt">{SALT_TAIL}</g>
<path d="{TAIL}" fill="none" stroke="{INK}" stroke-width="2.2"/>
</g>
<path d="{DORSAL}{UNDER}" style="fill:{FIN}"/>
<path d="{DORSAL_RAYS}{UNDER_RAYS}" fill="none" style="stroke:{FINLIT}" stroke-width="1.6" opacity="0.8"/>
<g class="fe-salt">{SALT}</g>
<path d="{DORSAL}{UNDER}" fill="none" stroke="{INK}" stroke-width="2.2"/>
<path d="{BODY}" fill="url(#fe-body)"/>
<g clip-path="url(#fe-skin)">
<path d="{SCALES}" fill="none" stroke="url(#fe-scale)" stroke-width="1.2"/>
<g class="fe-toast" fill="url(#fe-toast)"><ellipse cx="146" cy="48" rx="50" ry="17"/><ellipse cx="204" cy="66" rx="20" ry="18"/><ellipse cx="66" cy="84" rx="15" ry="22"/><ellipse cx="124" cy="136" rx="36" ry="11"/></g>
<g class="fe-hot" fill="url(#fe-flush)"><ellipse cx="92" cy="92" rx="38" ry="40"/></g>
</g>
<path class="fe-lit" d="{BODY}" fill="url(#fe-lit)"/>
<path d="M72.5 76C76.5 66.5 84.5 58.5 94.5 53.5" fill="none" stroke="#fff" stroke-width="5" opacity="0.5"/>
<path d="M103 50.2L106 49.2" fill="none" stroke="#fff" stroke-width="4.6" opacity="0.5"/>
<path d="{BODY}" fill="none" stroke="{INK}" stroke-width="2.6"/>
<g class="fe-cooked" fill="none"><path d="{CUTS}" stroke="#6a2d0a" stroke-width="5.4"/><path d="{CUTS}" stroke="#ffe2ae" stroke-width="2"/></g>
<path class="fe-gill" d="{GILL}" fill="none" stroke="{INK}" stroke-width="2.2" opacity="0.8"/>
<ellipse class="fe-cheek" cx="97" cy="108" rx="11" ry="7" fill="url(#fe-blush)"/>
<g transform="translate(127 103)"><g class="fe-fin">
<path d="{SIDE_FIN}" style="fill:{FINLIT}"/>
<path d="{SIDE_FIN_RAYS}" fill="none" style="stroke:{FIN}" stroke-width="1.5" opacity="0.7"/>
<g class="fe-salt">{SALT_FIN}</g>
<path d="{SIDE_FIN}" fill="none" stroke="{INK}" stroke-width="2.2"/>
</g></g>
<g class="fe-raw">
<path d="M62.4 94.5C67 102 74.5 103.6 81 99.4" fill="none" stroke="{INK}" stroke-width="2.3"/>
<g class="fe-open">{WHITE}<g class="fe-look">{at_eye(-1.2, 0.4, 9.6)}</g></g>
<path class="fe-shut" d="M81 84C86 91 102 91 107 84" fill="none" stroke="{INK}" stroke-width="2.8"/>
</g>
<g class="fe-hot">
<g class="fe-bear">
<ellipse class="fe-lips" cx="73" cy="104" rx="4.6" ry="5.4" fill="#7a2016" stroke="{INK}" stroke-width="2.3"/>
{WHITE}{at_eye(-1, 1.2, 10.2, 0.42, 0.25)}
<path d="M85.4 66C91.5 64 99.4 66.2 104.8 71.4" fill="none" stroke="#9c3428" stroke-width="2.2" opacity="0.85"/>
</g>
<g class="fe-tight" fill="none" stroke="{INK}">
<path d="M63.5 104q3.6 -4.4 7.2 0t7.2 0" stroke-width="2.3"/>
<path d="M104 73.5L84.5 83L104 92.5" stroke-width="3.2"/>
</g>
{SWEAT}
</g>
<g class="fe-cooked">
<ellipse cx="75" cy="106" rx="5.4" ry="7" fill="#5a2410" stroke="{INK}" stroke-width="2.4"/>
<path d="M85.5 74.5L102.5 91.5M102.5 74.5L85.5 91.5" fill="none" stroke="{INK}" stroke-width="4"/>
</g>
</g>
</g>
</g>
{PHEW}
<g class="fe-steam" filter="url(#fe-mist)">
<ellipse cx="120" cy="40" rx="18" ry="26" fill="url(#fe-smoke)" style="animation-delay:0s"/><ellipse cx="152" cy="30" rx="22" ry="30" fill="url(#fe-smoke)" style="animation-delay:.9s"/><ellipse cx="186" cy="42" rx="16" ry="24" fill="url(#fe-smoke)" style="animation-delay:1.8s"/>
</g>
</svg>'''
svg = re.sub(r'\n', '', svg)

# (item 1289, the owner's 「淡入淡出效果拿掉，就直接變化，然後白圈也拿掉」: the raw eye and the shut mouth give way to the cooked X and the open
# mouth at once at 85% (they were faded one into the other from 72% to 92%, the two eyes seen through each other on the way, a pale ring round
# a dark pupil); the cooked one its X alone (a pale disc was under it); the raw eye still white round its dark pupil, as a fresh fish's is
# (made dark for a while, and the owner asked 「魚眼怎是黑的」: the ring to go was the one seen on the way and the disc, not the eye's white))
# (item 1450: the fire's box the well's (a circle: its own round clip is the compositor's), the sheet in a window in it a picture's size, moved by
# a whole picture at a time: one thing moved by one transform, so it goes on while the page is held up reading the models, as the rest does)
def pc(a, b):
    return f'{a / b * 100:.3f}%'
steps = ' '.join(f'{k / FRAMES * 100:.4g}% {{ transform: translate({-(k % COLS) * 100 / COLS:.4g}%, {-(k // COLS) * 100 / ROWS:.4g}%); }}' for k in range(FRAMES)).replace('(-0%', '(0%').replace(' -0%', ' 0%')
CSS = """.fish-emblem { width: min(300px, 64vw); height: auto; margin-bottom: -10px; overflow: visible; }
.fish-emblem.fe-back { position: absolute; left: 0; top: 0; filter: drop-shadow(0 12px 22px rgb(0 0 0 / 0.5)); }
.fish-emblem.fe-front { position: relative; }
.fe-fire { position: absolute; left: FIRE_L; top: FIRE_T; width: FIRE_W; aspect-ratio: 1; border-radius: 50%; overflow: hidden; pointer-events: none;
  mix-blend-mode: screen; }
.fe-fire i { position: absolute; left: 0; top: FIRE_UP; width: 100%; aspect-ratio: FIRE_BOX; overflow: hidden; }
.fe-fire img { position: absolute; left: 0; top: 0; width: FIRE_COLS; max-width: none; height: auto; will-change: transform; animation: fe-fire FIRE_S step-end infinite; }
.fish-emblem .fe-hearth { animation: fe-flare 2.3s ease-in-out infinite; }
.fish-emblem .fe-lit { animation: fe-flare 1.7s ease-in-out infinite; }
.fish-emblem .fe-heat { animation: fe-flare 3.1s ease-in-out infinite; }
.fish-emblem .fe-hot, .fish-emblem .fe-cooked, .is-hot .fe-raw, .is-cooked .fe-raw { display: none; }
.is-hot .fish-emblem .fe-hot, .is-cooked .fish-emblem .fe-cooked { display: inline; }
.fish-emblem .fe-shut, .fish-emblem .fe-tight, .fish-emblem .fe-fly, .fish-emblem .fe-hiss, .fish-emblem .fe-phew { opacity: 0; }
.fish-emblem .fe-tail { transform-origin: 213px 66px; animation: fe-wag 1.2s ease-in-out infinite alternate; }
.fish-emblem .fe-fin { animation: fe-paddle 1.5s ease-in-out infinite alternate; }
.fish-emblem .fe-look { animation: fe-look 5.6s ease-in-out infinite; }
.fish-emblem .fe-open { animation: fe-open 5.6s step-end infinite; }
.fish-emblem .fe-shut { animation: fe-shut 5.6s step-end infinite; }
.is-hot .fe-shudder { animation: fe-shudder HOT_Ss linear infinite; transform-origin: 150px 92px; }
.is-hot .fish-emblem .fe-tail { animation: fe-wag 0.5s ease-in-out infinite alternate; }
.is-hot .fish-emblem .fe-fin { animation: fe-fan 0.32s ease-in-out infinite alternate; }
.is-hot .fe-wet { animation: fe-wet 0.17s ease-in-out infinite alternate; }
.is-hot .fe-gill { animation: fe-gill HOT_Ss ease-in-out infinite; }
.is-hot .fe-cheek { animation: fe-cheek HOT_Ss ease-in-out infinite; transform-origin: 97px 108px; }
.is-hot .fe-lips { animation: fe-lips HOT_Ss ease-in-out infinite; transform-origin: 73px 104px; }
.is-hot .fe-phew { animation: fe-phew HOT_Ss linear infinite; transform-box: fill-box; transform-origin: 50% 50%; }
.is-hot .fe-bear { animation: fe-bear HOT_Ss step-end infinite; }
.is-hot .fe-tight { animation: fe-tight HOT_Ss step-end infinite; }
.is-cooked .fish-emblem .fe-tail, .is-cooked .fish-emblem .fe-fin { animation: none; }
.is-cooked .fish-emblem .fe-fin { transform: rotate(30deg); }
.is-hot .fe-bead-run { animation: fe-run HOT_Ss linear infinite; }
.is-hot .fe-bead-side { animation: fe-side HOT_Ss linear HOT_HALFs infinite backwards; }
.is-hot .fe-bead-brow { animation: fe-brow HOT_Ss linear infinite; }
.is-hot .fe-bead-nape { animation: fe-nape HOT_Ss linear infinite; }
.is-hot .fe-fly { animation: fe-fly HOT_Ss linear infinite; }
.is-hot .fe-hiss { transform-box: fill-box; transform-origin: 50% 90%; animation: fe-hiss HOT_Ss linear infinite; }
.is-hot .fe-hiss-side .fe-hiss { animation-delay: HOT_HALFs; }
.is-hot .fe-hiss:nth-child(2) { --dx: 5px; }
.is-hot .fe-hiss:nth-child(3) { --dx: -3px; }
.fish-emblem .fe-sea { animation: fe-sea 3s linear infinite; }
.fish-emblem .fe-row { animation: fe-roll 3.6s ease-in-out infinite; }
.fish-emblem .fe-sparks circle { opacity: 0; animation: fe-spark 2.4s ease-out infinite; }
.fish-emblem .fe-fish { animation: fe-bob 3s ease-in-out infinite; transform-origin: 150px 92px; }
.fish-emblem .fe-steam ellipse { opacity: 0; transform-box: fill-box; transform-origin: 50% 100%; animation: fe-steam 3.6s ease-out infinite; }
.fish-emblem .fe-salt { opacity: clamp(0, (var(--done, 0) - 0.52) / 0.33, 1); }
.fish-emblem .fe-toast { opacity: clamp(0, (var(--done, 0) - 0.68) / 0.2, 1); }
@keyframes fe-fire { FIRE_STEPS }
@keyframes fe-flare { 0%, 100% { opacity: 0.86; } 18% { opacity: 1; } 34% { opacity: 0.78; } 52% { opacity: 0.95; } 70% { opacity: 0.8; } 84% { opacity: 1; } }
@keyframes fe-spark { 0% { opacity: 0; transform: translate(0, 0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx, 0), -70px); } }
@keyframes fe-sea { to { transform: translateX(-22px); } }
@keyframes fe-wag { from { transform: rotate(-5deg); } to { transform: rotate(6deg); } }
@keyframes fe-paddle { from { transform: rotate(8deg); } to { transform: rotate(26deg); } }
@keyframes fe-look { 0%, 34% { transform: none; } 38%, 60% { transform: translate(-1.6px, 2.2px); } 64%, 100% { transform: none; } }
@keyframes fe-open { 0% { opacity: 1; } 70% { opacity: 0; } 72.6% { opacity: 1; } 76% { opacity: 0; } 78.4% { opacity: 1; } }
@keyframes fe-shut { 0% { opacity: 0; } 70% { opacity: 1; } 72.6% { opacity: 0; } 76% { opacity: 1; } 78.4% { opacity: 0; } }
@keyframes fe-run { RUN_WAY }
@keyframes fe-side { SIDE_WAY }
@keyframes fe-brow { 0% { opacity: 1; transform: scale(0.35); animation-timing-function: ease-out; } 9% { transform: scale(1); } 30% { transform: translate(-0.8px, 1px); animation-timing-function: ease-in-out; } 46% { transform: translate(-6.4px, 9px) scale(0.97, 1.06); } 79% { opacity: 1; transform: translate(-7px, 10.4px); animation-timing-function: ease-out; } 90%, 100% { opacity: 0; transform: translate(-28px, 8px) scale(0.6); } }
@keyframes fe-nape { 0% { opacity: 1; transform: scale(0); animation-timing-function: ease-out; } 18% { transform: scale(1); animation-timing-function: ease-in-out; } 44% { transform: translate(2px, 11px) scale(0.96, 1.08); } 62% { transform: translate(2.2px, 12.6px); animation-timing-function: ease-in; } 79% { opacity: 1; transform: translate(3px, 29px) scale(0.9, 1.12); } 84%, 100% { opacity: 0; transform: translate(3px, 33px) scale(0.5); } }
@keyframes fe-fly { 0%, 79% { opacity: 0; transform: scale(0.5); } 80% { opacity: 1; transform: scale(0.7); animation-timing-function: cubic-bezier(0.1, 0.6, 0.4, 1); } 92% { opacity: 1; transform: translateY(19px); } 97%, 100% { opacity: 0; transform: translateY(22px) scale(0.7); } }
@keyframes fe-hiss { 0%, 75% { opacity: 0; transform: scale(0.3); animation-timing-function: ease-out; } 79% { opacity: 1; transform: translate(0, -2px) scale(0.8); animation-timing-function: ease-out; } 100% { opacity: 0; transform: translate(var(--dx, -5px), -24px) scale(1.7); } }
@keyframes fe-shudder { 0%, 78% { transform: none; } 79.5% { transform: rotate(1.9deg); } 81.5% { transform: rotate(-1.9deg); } 83.5% { transform: rotate(1.8deg); } 85.5% { transform: rotate(-1.6deg); } 87.5% { transform: rotate(1.3deg); } 89.5% { transform: rotate(-1deg); } 91.5% { transform: rotate(0.6deg); } 94%, 100% { transform: none; } }
@keyframes fe-bear { 0% { opacity: 1; } 78% { opacity: 0; } 94% { opacity: 1; } }
@keyframes fe-tight { 0% { opacity: 0; } 78% { opacity: 1; } 94% { opacity: 0; } }
@keyframes fe-fan { from { transform: rotate(30deg); } to { transform: rotate(-26deg); } }
@keyframes fe-wet { from { transform: translate(-0.5px, 0.3px); } to { transform: translate(0.5px, -0.3px); } }
@keyframes fe-lips { 0%, 11% { transform: scale(0.55, 0.4); } 15%, 30% { transform: none; } 36%, 47% { transform: scale(0.55, 0.4); } 51%, 66% { transform: none; } 73%, 100% { transform: scale(0.55, 0.4); } }
@keyframes fe-cheek { 0% { transform: none; } 11% { transform: scale(1.34); } 30% { transform: scale(0.94); } 47% { transform: scale(1.34); } 66% { transform: scale(0.94); } 78%, 100% { transform: none; } }
@keyframes fe-gill { 0%, 11% { transform: none; } 17%, 28% { transform: translateX(3px); } 36%, 47% { transform: none; } 53%, 64% { transform: translateX(3px); } 73%, 100% { transform: none; } }
@keyframes fe-phew { 0%, 13% { opacity: 0; transform: scale(0.3); animation-timing-function: ease-out; } 17% { opacity: 1; transform: scale(0.7); animation-timing-function: ease-out; } 34% { opacity: 0; transform: translate(var(--go)) scale(1.9); animation-timing-function: step-start; } 35%, 49% { opacity: 0; transform: scale(0.3); animation-timing-function: ease-out; } 53% { opacity: 1; transform: scale(0.7); animation-timing-function: ease-out; } 70% { opacity: 0; transform: translate(var(--go)) scale(1.9); } 100% { opacity: 0; transform: translate(var(--go)) scale(1.9); } }
@keyframes fe-roll { 50% { transform: translateY(-3px); } }
@keyframes fe-bob { 50% { transform: translateY(-2px) rotate(-0.8deg); } }
@keyframes fe-steam { 0% { opacity: 0; transform: translateY(14px) scale(0.6); } 30% { opacity: 0.9; } 100% { opacity: 0; transform: translateY(-26px) scale(1.5, 1.3); } }
@media (prefers-reduced-motion: reduce) { .fish-emblem *, .fe-fire img { animation: none !important; } }"""
WIDE = X1 - X0
CSS = CSS.replace('HOT_Ss', f'{HOT_S}s').replace('HOT_HALFs', f'{HOT_S / 2}s').replace('RUN_WAY', RUN_WAY.strip()).replace('SIDE_WAY', SIDE_WAY.strip())
for name, v in (('FIRE_L', pc(X0, 300)), ('FIRE_T', pc(110 - WIDE / 2, 210)), ('FIRE_W', pc(WIDE, 300)), ('FIRE_UP', pc(Y0 - (110 - WIDE / 2), WIDE)),
                ('FIRE_BOX', f'{WIDE} / {Y1 - Y0}'), ('FIRE_COLS', f'{COLS * 100}%'), ('FIRE_STEPS', steps), ('FIRE_S', f'{SECS}s')):
    CSS = re.sub(rf'\b{name}\b', lambda _: v, CSS)

ts = ('// (written by scripts/fish-emblem.py: edit it there and run it, not here)\n'
      f'export const FISH_EMBLEM = {repr(svg)}\n')
ts = ts.replace("export const FISH_EMBLEM = '", "export const FISH_EMBLEM = '")
open(os.path.join(ROOT, 'src', 'ui', 'art', 'fishEmblem.ts'), 'w', encoding='utf-8').write(ts)

# (its own file among the styles, imported in its place in src/index.css's order (item 604): written whole; it used to be cut out of
# index.css and put back at its end, after everything added since)
p = os.path.join(ROOT, 'src', 'styles', 'fish-emblem.css')
open(p, 'w', encoding='utf-8').write('/* ---- fish emblem (scripts/fish-emblem.py) ---- */\n' + CSS + '\n/* ---- end fish emblem ---- */\n')

print('ok', len(svg))
