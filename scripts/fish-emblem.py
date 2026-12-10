"""Writes the loading screens' emblem (a salt-grilled black sea bream over a charcoal fire, in a gold-ringed medallion; cooked, its
eye an X and its mouth open, item 1230, changed at once, item 1289; item 1228,
the owner's 「魚的樣子可參考」 a black seabream model: it was an ayu): src/ui/art/fishEmblem.ts
and its rules, src/styles/fish-emblem.css. Both loading screens show it from there: the app's veil (ui/screens/LoadingScreen, cooked by
--done) and index.html's first placeholder (raw), which vite.config.ts's bootLook writes into the page (item 798; this wrote it into
index.html itself before). The fire under it is a sheet of pictures (item 1450: scripts/loading_fire.py), stepped through here.
Run: python scripts/fish-emblem.py"""
import math
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from loading_fire import COLS, FRAMES, ROWS, SECS, X0, X1, Y0, Y1

# colours raw -> cooked, mixed in CSS by --done (0..1)
def mixc(raw, done):
    return f"color-mix(in oklab, {raw}, {done} calc(var(--done, 0) * 100%))"


# (item 1228: raw, a kurodai's: its back near black, its sides silver-grey, its belly pale; cooked as the ayu was)
BACK = mixc('#2e3a44', '#6e3410')
SIDE = mixc('#8e9aa3', '#c98a3a')
BELLY = mixc('#e2e7ea', '#f6dca6')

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

# (item 1230: crescents, each row half a scale along from the one over it)
scales = ''.join(f'<path d="M{x + (3.6 if (y // 5) % 2 else 0)} {y} a3.6 3.6 0 0 0 7.2 0"/>' for y in range(64, 136, 5) for x in range(98, 212, 7))
# (item 1228: a kurodai's faint dark lines along its scale rows, following its back)
stripes = ''.join(f'<path d="M100 {y + 10} C138 {y - 2} 180 {y} 216 {y + 14}"/>' for y in range(70, 126, 11))
sparks = ''.join(f'<circle cx="{120 + i * 9}" cy="150" r="{1.1 + (i % 3) * 0.5}" style="animation-delay:{i * 0.31:.2f}s;--dx:{(i % 5 - 2) * 6}px"/>' for i in range(8))
import random
random.seed(7)
# (where salt-grilled skin chars: irregular blistered patches, most along the back and at the head and tail, soft-edged)
blots = []
for _ in range(30):
    x = random.uniform(84, 212)
    y = random.uniform(60, 92) if random.random() < 0.7 else random.uniform(92, 132)
    rx, ry = random.uniform(3, 9), random.uniform(2, 5)
    blots.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" transform="rotate({random.uniform(-25, 25):.0f} {x:.1f} {y:.1f})"/>')
bars = ''.join(blots)
# (small dark blisters, where the skin bubbled)
blisters = ''.join(f'<circle cx="{random.uniform(86, 210):.1f}" cy="{random.uniform(64, 130):.1f}" r="{random.uniform(0.8, 1.8):.1f}"/>' for _ in range(48))
# (item 1228: a kurodai's, after the owner's model: a deep body pressed flat from the sides, its back arched high, its brow steep down to a
# pointed snout and thick lips; its dorsal fin long, a row of stiff spines in front and its soft rays behind; a narrow root to a deeply forked
# tail; its pectoral fin long and pointed; its pelvic and anal fins dark, three spines to the anal)
BODY = 'M68 101 C70 92 82 76 100 66 C116 58 140 54 160 58 C184 63 202 76 216 92 L216 109 C204 120 186 128 164 134 C140 140 112 138 94 128 C80 120 70 112 68 101 Z'
SPINES = [(112, 54), (118, 47), (124, 42), (130, 39), (136, 38), (142, 39), (148, 41), (154, 44), (160, 47), (166, 51), (172, 54)]
# (item 1230: the membrane dipping between the spines in a curve, not cut straight)
DORSAL = (f'M106 64 L{SPINES[0][0]} {SPINES[0][1]} '
          + ' '.join(f'Q{(x0 + x1) / 2 + 0.6:.1f} {max(y0, y1) + 4.6:.1f} {x1} {y1}' for (x0, y0), (x1, y1) in zip(SPINES, SPINES[1:]))
          + ' C182 53 193 59 202 78 C188 71 170 64 150 61 C132 59 116 61 106 64 Z')
TAIL = 'M212 93 C221 86 232 78 245 70 C241 82 238 93 236 101 C238 109 241 120 245 132 C232 124 221 116 212 108 Z'
PELVIC = 'M110 128 C114 138 120 146 128 151 C126 141 122 134 118 128 Z'
ANAL = 'M162 132 L166 148 L171 140 L176 150 L180 142 C188 140 196 132 202 122 C190 126 176 130 162 132 Z'
# (the fins' rays: the dorsal's spines from its root to each tip, the soft rays behind them; the tail's fanned out to its two lobes' edges)
# (item 1230: the spines tapered, thick at their root, filled; the soft rays behind them lines)
spines_d = ''.join(f'<path d="M{x - 0.9} 63 L{x} {y + 0.6} L{x + 0.9} 63 Z"/>' for x, y in SPINES)
rays_d = ''.join(f'<path d="M{x0} {y0} L{x1} {y1}"/>' for x0, y0, x1, y1 in ((178, 62, 181, 56), (185, 63, 188, 58), (192, 66, 194, 62)))
def on_tail_edge(t):
    pts = [(245, 70), (236, 101), (245, 132)]
    s = t * 2
    i = min(1, int(s))
    k = s - i
    return pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k
rays_t = ''.join(f'<path d="M214 100 L{on_tail_edge(i / 8)[0]:.1f} {on_tail_edge(i / 8)[1]:.1f}"/>' for i in range(9) if i != 4)
# (item 1450, the owner's 「火的品質可以再提升」: the fire was three drops of two flat colours standing apart on nothing, each squeezed and leant
# by itself, and lit nothing. Now a real fire's shapes (scripts/loading_fire.py's pictures, stepped through by .fe-fire, light added to the dark
# behind it) over a bed of coals: lumps of charcoal, corners taken off, lit along their tops and ashy there, the heat showing between them and in
# their cracks; the fire's light on the well behind it (.fe-hearth) and up under the fish (.fe-lit), both flickering)
coal_seed = 11
def rnd():
    global coal_seed
    coal_seed = coal_seed * 16807 % 2147483647
    return coal_seed / 2147483647
def r1(v):
    return f'{v:.1f}'.removesuffix('.0')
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
<linearGradient id="fe-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:{BACK}"/><stop offset="0.45" style="stop-color:{SIDE}"/><stop offset="1" style="stop-color:{BELLY}"/></linearGradient>
<radialGradient id="fe-hearth" cx="150" cy="198" r="104" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff9a3c" stop-opacity="0.7"/><stop offset="0.4" stop-color="#f2601c" stop-opacity="0.42"/><stop offset="0.72" stop-color="#a8320c" stop-opacity="0.18"/><stop offset="1" stop-color="#7a1f06" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-coal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b3018"/><stop offset="0.3" stop-color="#2c130b"/><stop offset="1" stop-color="#0e0705"/></linearGradient>
<linearGradient id="fe-heat" x1="0" y1="180" x2="0" y2="208" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffd98a"/><stop offset="0.45" stop-color="#ff8a2c"/><stop offset="1" stop-color="#c23408"/></linearGradient>
<linearGradient id="fe-lit" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffac4a" stop-opacity="0.8"/><stop offset="0.2" stop-color="#ff8a34" stop-opacity="0.4"/><stop offset="0.5" stop-color="#ff7a2a" stop-opacity="0"/></linearGradient>
<filter id="fe-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="fe-mist" x="-60%" y="-60%" width="220%" height="220%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="18"/><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="fe-smoke"><stop offset="0" stop-color="#f4ead8" stop-opacity="0.55"/><stop offset="1" stop-color="#f4ead8" stop-opacity="0"/></radialGradient>
<radialGradient id="fe-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.5"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="fe-char"><stop offset="0" stop-color="#2a1206" stop-opacity="0.9"/><stop offset="0.6" stop-color="#5a2a0c" stop-opacity="0.55"/><stop offset="1" stop-color="#7a3a12" stop-opacity="0"/></radialGradient>
<linearGradient id="fe-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.42" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="fe-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1a08" stop-opacity="0.55"/><stop offset="0.25" stop-color="#3a1a08" stop-opacity="0"/><stop offset="0.85" stop-color="#3a1a08" stop-opacity="0"/><stop offset="1" stop-color="#3a1a08" stop-opacity="0.4"/></linearGradient>
<linearGradient id="fe-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc8e"/><stop offset="0.45" stop-color="#b8862e"/><stop offset="0.7" stop-color="#f0cd78"/><stop offset="1" stop-color="#9c6f24"/></linearGradient>
<radialGradient id="fe-finlight" cx="0.25" cy="0.75" r="0.95"><stop offset="0.35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.24"/></radialGradient>
<radialGradient id="fe-iris" cx="0.38" cy="0.34" r="0.72"><stop offset="0" stop-color="#f8faf8"/><stop offset="0.6" stop-color="#c8d1d2"/><stop offset="1" stop-color="#8b989b"/></radialGradient>
<linearGradient id="fe-length" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.14"/><stop offset="0.3" stop-color="#000" stop-opacity="0"/><stop offset="0.78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.24"/></linearGradient>
<radialGradient id="fe-cheek"><stop offset="0" stop-color="#fff" stop-opacity="0.3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<clipPath id="fe-in"><circle cx="150" cy="110" r="97"/></clipPath>
<clipPath id="fe-fish"><path d="{BODY}"/></clipPath>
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
</g>
<circle cx="150" cy="110" r="97.5" fill="none" stroke="url(#fe-gold)" stroke-width="1.5" opacity="0.9"/>
<g transform="rotate(-16 150 100)">
<g class="fe-fish">
<g transform="translate(150 100) scale(0.94) translate(-150 -100)">
<path d="{TAIL}" style="fill:{BACK}"/>
<path d="{TAIL}" fill="url(#fe-finlight)"/>
<g fill="none" stroke="#1a120c" stroke-width="0.7" opacity="0.45">{rays_t}</g>
<g class="fe-salt" fill="none" stroke="#fff" stroke-linecap="round">
<path d="M224 85 C232 80 239 75 244 71 M224 116 C232 121 239 126 244 131 M114 52 C128 39 148 35 170 52" stroke-width="1.1" opacity="0.55"/>
<path d="M224 85 C232 80 239 75 244 71 M224 116 C232 121 239 126 244 131 M114 52 C128 39 148 35 170 52" stroke-width="2.9" stroke-dasharray="0.1 2.5"/>
</g>
<path d="{DORSAL}" style="fill:{BACK}"/>
<path d="{DORSAL}" fill="url(#fe-finlight)"/>
<g fill="#1a120c" opacity="0.5">{spines_d}</g>
<g fill="none" stroke="#1a120c" stroke-width="0.7" opacity="0.5">{rays_d}</g>
<path d="{PELVIC}" style="fill:{BACK}"/>
<path d="{ANAL}" style="fill:{BACK}"/>
<path d="{ANAL}" fill="url(#fe-finlight)"/>
<path d="M166 147 L165 134 M176 149 L172 133" fill="none" stroke="#1a120c" stroke-width="0.7" opacity="0.5"/>
<path d="{BODY}" fill="url(#fe-body)"/>
<g clip-path="url(#fe-fish)">
<rect x="60" y="50" width="160" height="94" fill="url(#fe-length)"/>
<g fill="none" stroke="#fff" stroke-width="0.8" opacity="0.2">{scales}</g>
<g fill="none" stroke="#1a120c" stroke-width="0.8" opacity="0.16">{stripes}</g>
<path d="M104 78 C140 66 178 70 214 96" fill="none" stroke="#1a120c" stroke-width="0.9" opacity="0.35"/>
<rect class="fe-browned" x="60" y="52" width="164" height="90" fill="url(#fe-edge)"/>
<g class="fe-bars" fill="url(#fe-char)" filter="url(#fe-soft)">{bars}</g>
<g class="fe-bars" fill="#2a1206" opacity="0.7">{blisters}</g>
<ellipse class="fe-browned" cx="150" cy="132" rx="76" ry="16" fill="url(#fe-glow)"/>
<rect class="fe-lit" x="60" y="50" width="160" height="92" fill="url(#fe-lit)"/>
<path d="M76 98 C110 84 170 82 214 96" fill="none" stroke="url(#fe-sheen)" stroke-width="12" opacity="0.6"/>
<ellipse cx="97" cy="101" rx="9" ry="14" fill="url(#fe-cheek)"/>
<path d="M86 75 C104 62 132 56 160 59 C182 63 198 74 210 88" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity="0.22"/>
<path class="fe-browned" d="M98 70 C128 58 172 60 204 80" fill="none" stroke="#ffe7b0" stroke-width="2.2" stroke-linecap="round" opacity="0.55" filter="url(#fe-soft)"/>
<g class="fe-crust" fill="#fff">{''.join(f'<circle cx="{86 + (i * 37) % 124}" cy="{66 + (i * 17) % 62}" r="{1.0 if i % 3 else 1.6}"/>' for i in range(36))}</g>
</g>
<path d="{BODY}" fill="none" stroke="#1a120c" stroke-width="2.2"/>
<path d="M110.5 72 C119.5 88 119.5 108 110.5 122" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round" opacity="0.12"/>
<path d="M108 70 C117 88 117 108 108 124" fill="none" stroke="#1a120c" stroke-width="1.8" stroke-linecap="round"/>
<path d="M100 76 C106 88 106 104 100 116" fill="none" stroke="#1a120c" stroke-width="0.8" opacity="0.5"/>
<path d="M114 100 C126 101 137 106 146 114 C134 113 122 110 114 106 Z" style="fill:{SIDE}" stroke="#1a120c" stroke-width="1" opacity="0.92"/>
<path d="M117 102 L143 113 M117 104.5 L138 112" fill="none" stroke="#1a120c" stroke-width="0.6" opacity="0.4"/>
<path class="fe-mouth-shut" d="M68 101 L78 103" fill="none" stroke="#1a120c" stroke-width="1.4" stroke-linecap="round"/>
<g class="fe-mouth-open">
<path d="M64.8 98.4 C70 97.2 76 99.4 81 103 C76.6 107.6 71.2 111.8 66.6 113.2 C64.8 108.4 64.3 103.2 64.8 98.4 Z" fill="#3a1608" stroke="#1a120c" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M67.4 111.2 C71.8 109.8 76.2 106.8 79.4 103.6" fill="none" stroke="#f3c98a" stroke-width="0.9" opacity="0.55"/>
<path d="M66.2 101.4 C69.8 100.8 74.2 102 77.6 104" fill="none" stroke="#7a2a10" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
</g>
<path d="M66.5 98.5 C70 96.5 74 97 77 99.5" fill="none" stroke="#1a120c" stroke-width="1.1" stroke-linecap="round" opacity="0.7"/>
<g class="fe-eye-raw">
<circle cx="89" cy="86" r="7" fill="url(#fe-iris)" stroke="#1a120c" stroke-width="1.6"/>
<circle cx="89.6" cy="86.4" r="3.8" fill="#120c08"/>
<circle cx="91.2" cy="84.6" r="1.3" fill="#fff"/>
<circle cx="88.1" cy="88.3" r="0.6" fill="#fff" opacity="0.7"/>
</g>
<g class="fe-eye-done">
<path d="M83.6 80.6 L94.4 91.4 M94.4 80.6 L83.6 91.4" fill="none" stroke="#1a120c" stroke-width="2.9" stroke-linecap="round"/>
</g>
</g>
</g>
</g>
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
CSS = """.fish-emblem { width: min(300px, 64vw); height: auto; margin-bottom: -10px; overflow: visible;
  --fe-cooked: clamp(0, calc((var(--done, 0) - 0.85) * 10000), 1); }
.fish-emblem.fe-back { position: absolute; left: 0; top: 0; filter: drop-shadow(0 12px 22px rgb(0 0 0 / 0.5)); }
.fish-emblem.fe-front { position: relative; }
.fe-fire { position: absolute; left: FIRE_L; top: FIRE_T; width: FIRE_W; aspect-ratio: 1; border-radius: 50%; overflow: hidden; pointer-events: none;
  mix-blend-mode: screen; }
.fe-fire i { position: absolute; left: 0; top: FIRE_UP; width: 100%; aspect-ratio: FIRE_BOX; overflow: hidden; }
.fe-fire img { position: absolute; left: 0; top: 0; width: FIRE_COLS; max-width: none; height: auto; will-change: transform; animation: fe-fire FIRE_S step-end infinite; }
.fish-emblem .fe-hearth { animation: fe-flare 2.3s ease-in-out infinite; }
.fish-emblem .fe-lit { animation: fe-flare 1.7s ease-in-out infinite; }
.fish-emblem .fe-heat { animation: fe-flare 3.1s ease-in-out infinite; }
.fish-emblem .fe-eye-raw, .fish-emblem .fe-mouth-shut { opacity: calc(1 - var(--fe-cooked)); }
.fish-emblem .fe-eye-done, .fish-emblem .fe-mouth-open { opacity: var(--fe-cooked); }
.fish-emblem .fe-sea { animation: fe-sea 3s linear infinite; }
.fish-emblem .fe-row { animation: fe-roll 3.6s ease-in-out infinite; }
.fish-emblem .fe-sparks circle { opacity: 0; animation: fe-spark 2.4s ease-out infinite; }
.fish-emblem .fe-fish { animation: fe-bob 3s ease-in-out infinite; transform-origin: 150px 100px; }
.fish-emblem .fe-steam ellipse { opacity: 0; transform-box: fill-box; transform-origin: 50% 100%; animation: fe-steam 3.6s ease-out infinite; }
.fish-emblem .fe-bars { opacity: calc((var(--done, 0) - 0.25) * 1.2); }
.fish-emblem .fe-browned { opacity: var(--done, 0); }
.fish-emblem .fe-crust { opacity: calc(0.2 + var(--done, 0) * 0.7); }
.fish-emblem .fe-salt { opacity: calc(0.35 + var(--done, 0) * 0.6); }
@keyframes fe-fire { FIRE_STEPS }
@keyframes fe-flare { 0%, 100% { opacity: 0.86; } 18% { opacity: 1; } 34% { opacity: 0.78; } 52% { opacity: 0.95; } 70% { opacity: 0.8; } 84% { opacity: 1; } }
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
ts = ts.replace("export const FISH_EMBLEM = '", "export const FISH_EMBLEM = '")
open(os.path.join(ROOT, 'src', 'ui', 'art', 'fishEmblem.ts'), 'w', encoding='utf-8').write(ts)

# (its own file among the styles, imported in its place in src/index.css's order (item 604): written whole; it used to be cut out of
# index.css and put back at its end, after everything added since)
p = os.path.join(ROOT, 'src', 'styles', 'fish-emblem.css')
open(p, 'w', encoding='utf-8').write('/* ---- fish emblem (scripts/fish-emblem.py) ---- */\n' + CSS + '\n/* ---- end fish emblem ---- */\n')

print('ok', len(svg))
