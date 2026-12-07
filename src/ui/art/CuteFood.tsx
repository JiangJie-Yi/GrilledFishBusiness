/*
 * The pantry's pictures of the foods (the owner's, 2026-11-12: cute and neat, cartoon; none with a face or an eye: food doesn't grow eyes
 * because it's cute). Drawn again (item 453, the owner's, 2026-11-21: 「庫存的SVG圖品質還是不行，也沒色彩，看起來也不乾淨」「香魚的基底造型
 * 還可以，但要在更往上」, after item 435 drew them in one ink, their colours told by hatching and dots, grey and smudged at the pantry's size):
 * their colours back, clean: each form one confident ink line round it, filled with its colour lit softly from the top left, the lines in
 * it drawn fine in a deeper shade of the colour they lie on, never hatched or dotted; a white gleam. Drawn on a 128 square, the food in the
 * middle of it, about 100 across. Everything in the freezer drawn again one by one (the ayu, the saury and the mackerel since items 1284 and
 * 1286, the rest since item 1290: the other fish, the fillets, the shrimp, the squid, the scallops, the fries and tempura's makings), as the
 * owner's two pictures have them (a fish guide's lines, a print's colours), on their card's waters or a cutting board (`HABITAT`): see
 * `PFin` and on.
 */
import type { ReactNode } from 'react'

const INK = '#3b2a1e'
const LINE = 3.2
const FINE = 2
/** a colour lighter (k > 0) or darker (k < 0) */
const tone = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))
  return `#${[ch(n >> 16), ch((n >> 8) & 255), ch(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
/** an ellipse as a path */
const ell = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`
/** a rounded rectangle as a path */
const rrect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`

type Ctx = { u: string; n: number }
/** a form: its outline filled with its colour lit from the top left, inked */
function Blob({ c, d, k, at, sw = LINE, tf }: { c: Ctx; d: string; k: string; at?: [number, number]; sw?: number; tf?: string }) {
  const id = `${c.u}g${c.n++}`
  const [cx, cy] = at ?? [35, 30]
  return (
    <>
      <defs>
        <radialGradient id={id} cx={`${cx}%`} cy={`${cy}%`} r="85%">
          <stop offset="0" stopColor={tone(k, 0.34)} /><stop offset="0.52" stopColor={k} /><stop offset="1" stopColor={tone(k, -0.2)} />
        </radialGradient>
      </defs>
      <path d={d} fill={`url(#${id})`} stroke={INK} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" transform={tf} />
    </>
  )
}
/** a white gleam */
const Gleam = ({ x, y, rx = 6, ry = 3.4, rot = -30, o = 0.85 }: { x: number; y: number; rx?: number; ry?: number; rot?: number; o?: number }) =>
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#ffffff" opacity={o} transform={`rotate(${rot} ${x} ${y})`} />
/** a bamboo skewer from one end to the other, inked */
const Stick = ({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) => (
  <g strokeLinecap="round">
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth="7" />
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#e2c48e" strokeWidth="3.6" />
  </g>
)
const line = (d: string, color = INK, w = FINE, key?: string | number) => <path key={key} d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />

/*
 * The fish as the owner's two pictures have them (item 1286, the owner's, 2026-12-07: 「香魚好很多了，但樣式可以參考第一張，著色可以參考第二張」;
 * the first a fish guide's line drawings, the second a print of fish): the lines as the first's, thin, even and round-ended (the outline,
 * the fins' edges, the gill's curve, the mouth; the eye a ring round its dot; the lateral line and the markings dotted), the colours as the
 * second's, a few flat inks (the back dark over a pale belly, parted along the flank; the scales printed as a fine net or strewn dots; the
 * fins striped with their rays); a rim of the paper round each, so it reads on its card's waters (`HABITAT`). Each fish drawn on its own,
 * by hand (the ayu first, item 1284: the old parametric fish's numbers made a stout lens of it): the ayu, the saury and the mackerel first
 * (the owner's 「先從這三張開始著手」), the rest of the freezer since item 1290 (the owner's 「冷凍櫃的都統一調整，參照『香魚』、『秋刀魚』、『鯖魚』
 * 的Style」)
 */
const PI = '#22303c'
const PAPER = '#fbf3e1'
const OW = 1.45
const FW = 1
const RW = 0.62
/** a fin printed: its colour flat, its rays striped across it (each from a point at its foot out past its edge, cut to it), its edge inked */
function PFin({ c, d, fill, ray, rays, sw = FW }: { c: Ctx; d: string; fill: string; ray: string; rays: number[][]; sw?: number }) {
  const id = `${c.u}pf${c.n++}`
  return (
    <g>
      <defs><clipPath id={id}><path d={d} /></clipPath></defs>
      <path d={d} fill={fill} />
      <g clipPath={`url(#${id})`}>{rays.map(([x0, y0, x1, y1], i) =>
        <path key={i} d={`M${x0.toFixed(2)} ${y0.toFixed(2)} L${x1.toFixed(2)} ${y1.toFixed(2)}`} stroke={ray} strokeWidth={RW} strokeLinecap="round" />)}</g>
      <path d={d} fill="none" stroke={PI} strokeWidth={sw} strokeLinejoin="round" />
    </g>
  )
}
/** rays fanning from one point to `n` points along a line (a tail's) */
const fanRays = (ox: number, oy: number, ax: number, ay: number, bx: number, by: number, n: number) =>
  Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0.5; return [ox, oy, ax + (bx - ax) * t, ay + (by - ay) * t] })
/** `n` rays from along one line (a fin's foot) to along another (past its edge) */
const combRays = (a0: number[], a1: number[], b0: number[], b1: number[], n: number) =>
  Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [a0[0] + (a1[0] - a0[0]) * t, a0[1] + (a1[1] - a0[1]) * t, b0[0] + (b1[0] - b0[0]) * t, b0[1] + (b1[1] - b0[1]) * t] })
/** a fine net of lines both ways across a box, `step` apart, `slope` across per down (cut to a shape after): the print's scales */
const netLines = (x0: number, y0: number, x1: number, y1: number, step: number, slope: number) => {
  const h = y1 - y0, w = h * slope
  let d = ''
  for (let x = x0 - w; x < x1 + w; x += step) d += `M${x.toFixed(1)} ${y0}l${w.toFixed(1)} ${h}M${(x + w).toFixed(1)} ${y0}l${(-w).toFixed(1)} ${h}`
  return d
}
/** dots strewn over a box, a little off a staggered grid `step` apart (the same every time: `seed`) */
const strew = (x0: number, y0: number, x1: number, y1: number, step: number, seed: number) => {
  const out: number[][] = []
  let k = seed
  const rnd = () => { k = (k * 9301 + 49297) % 233280; return k / 233280 }
  for (let j = 0, y = y0; y <= y1; j++, y += step * 0.86) {
    for (let x = x0 + (j % 2) * step * 0.5; x <= x1; x += step) out.push([x + (rnd() - 0.5) * step * 0.6, y + (rnd() - 0.5) * step * 0.5])
  }
  return out
}
/** an eye: a pale ring round its dark dot, a glint */
const PEye = ({ x, y, r, ring }: { x: number; y: number; r: number; ring: string }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={ring} stroke={PI} strokeWidth={0.8} />
    <circle cx={x + r * 0.08} cy={y + r * 0.04} r={r * 0.58} fill={PI} />
    <circle cx={x - r * 0.16} cy={y - r * 0.2} r={r * 0.2} fill="#ffffff" />
  </g>
)
/** a line dotted: round dots `w` across, `gap` apart */
const dotted = (d: string, color: string, w = 0.85, gap = 2.1, key?: string | number) =>
  <path key={key} d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={`0.01 ${gap}`} />
/** the rim of paper round a fish: its parts filled and stroked wide in the paper's colour, under all of it */
const Rim = ({ ds }: { ds: string[] }) => <g fill={PAPER} stroke={PAPER} strokeWidth={OW + 2.8} strokeLinejoin="round">{ds.map((d, i) => <path key={i} d={d} />)}</g>
/** the body: its belly's colour, its back's above the parting (`split`, snout to tail), whatever's printed on each (cut to them), and its
 * outline (along the top and the bottom only, not across the tail's root: the tail grows out of it) */
function PBody({ c, top, bottom, split, back, belly, onBelly, onBack, over }: { c: Ctx; top: string; bottom: string; split: string; back: string
  belly: string; onBelly?: ReactNode; onBack?: ReactNode; over?: ReactNode }) {
  const id = `${c.u}pb${c.n++}`
  const body = closed(top, bottom)
  const backD = `${split} L130 20 L0 20 Z`
  return (
    <g>
      <defs>
        <clipPath id={`${id}b`}><path d={body} /></clipPath>
        <clipPath id={`${id}k`}><path d={backD} /></clipPath>
      </defs>
      <path d={body} fill={belly} />
      <g clipPath={`url(#${id}b)`}>
        {onBelly}
        <path d={backD} fill={back} />
        <g clipPath={`url(#${id}k)`}>{onBack}</g>
        {over}
      </g>
      <path d={`${top} ${bottom}`} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" strokeLinecap="round" />
    </g>
  )
}
/** a body's closed outline from its top and bottom */
const closed = (top: string, bottom: string) => `${top} L${bottom.slice(1, bottom.indexOf('C')).trim()} ${bottom.slice(bottom.indexOf('C'))} Z`

/**
 * The ayu (item 1284, the owner's, 2026-12-07: 「你的魚圖SVG不OK，先試著捏一張就好，打掉重做。」, with a pen sketch of a slender fish to go
 * by; printed since item 1286): slender as an ayu is, a small head, its snout pointed, the back rising gently to the tall dorsal at its
 * middle and falling to a slim tail root; the deep fork; the little adipose fin over the anal's end. An olive back printed with a fine net
 * over a gold band along its flank and a cream belly strewn with dots; the yellow spot on its shoulder; yellow fins striped ochre
 */
function AyuArt({ c }: { c: Ctx }) {
  const BACK = '#5d784b', NET = '#86a168', BAND = '#e9d08a', BELLY = '#f7f0dc', DOTS = '#cbbd95', FIN = '#e6b547', RAY = '#b27e2b'
  const top = 'M11.2 65 C11.9 61.6 17 57.2 25.6 55.6 C33.4 54.2 44 53 54 53 C66 53 80 55.6 90 58.6 C94 59.6 97 60.4 99.5 60.8'
  const bottom = 'M99.5 67.6 C96.5 68.2 92 69.2 86 70.8 C76 73.4 64 75.2 52 75.2 C40 75.2 31 73.9 25 72 C19.4 70.2 12.9 68.2 11.2 65'
  // (the tail: two long pointed lobes, the fork cut deep between them)
  const tail = 'M97 60.4 C102.5 58.6 109 54.4 117.6 49.6 C116.2 54.8 113 60 109.2 64.2 C113 68.4 116.2 73.6 117.6 78.8 C109 74 102.5 69.8 97 68 Z'
  // (the dorsal: tall at its front, its edge sloping back to the back; the anal under the tail's half; the pelvic under the dorsal, swept
  // back; the pectoral low behind the gill cover, over the body)
  const dorsal = 'M49.5 56.5 C50.2 50.5 51.6 43.6 54.2 39.6 C58.4 40.8 62.8 45.2 66.6 52.6 L66 57 Z'
  const adipose = 'M83 58.4 Q85.6 51.6 90.4 57.8 Z'
  const anal = 'M70.4 73 C71.2 76.6 72 79.6 73.2 81.8 C77 78.2 81.8 75.6 86.6 74.6 L86 70.4 Z'
  const pelvic = 'M54.6 74.6 C56.2 77.8 58.4 80.4 61.6 81.8 C60.6 79.2 60.4 77.2 61 74.4 Z'
  const pectoral = 'M32.6 67.4 C35.6 67 39.4 68.4 41.6 70.8 C38.6 71.5 35 71.1 32.4 69.6 Z'
  // (where the olive back meets the gold: just under the lateral line, snout to tail)
  const split = 'M8 64.6 C20 62.6 34 62.3 50 62.7 C68 63.1 86 64 102 65'
  return (
    <g>
      <Rim ds={[tail, dorsal, adipose, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(98, 64.2, 124, 44, 124, 84, 9)} />
      <PFin c={c} d={dorsal} fill={FIN} ray={RAY} rays={combRays([50.6, 57], [66, 57], [53.6, 36], [70, 50], 5)} />
      <PFin c={c} d={adipose} fill={FIN} ray={RAY} rays={[]} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([71, 72], [86, 71], [72.6, 84], [89, 76], 4)} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([55, 75], [61, 75], [58, 82.5], [63.5, 83], 2)} sw={1} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(20, 66.5, 97, 76, 2.5, 7).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.42} fill={DOTS} />)}
        onBack={<path d={netLines(8, 50, 102, 66, 2.7, 1.5)} stroke={NET} strokeWidth={0.42} fill="none" />}
        over={<>
          <path d={split} transform="translate(0 1.25)" fill="none" stroke={BAND} strokeWidth={2.5} />
          {/* (the yellow spot on its shoulder) */}
          <ellipse cx={39.4} cy={62.6} rx={4.5} ry={2.45} fill="#f0bc2a" transform="rotate(-8 39.4 62.6)" />
          {dotted('M34 61.2 C55 61.4 80 62.4 100 63.6', '#3c5531', 0.8, 1.9)}
        </>} />
      {/* (the head: the gill cover's curve, the long mouth back under its eye; its eye; the pectoral over it all) */}
      {line('M30 55.6 C34.2 59.4 34.4 67.6 29 72.6', PI, FW, 'gill')}
      {line('M11.9 65.6 C14.8 66.7 18.4 67.1 21.2 66.3', PI, 0.95, 'mo')}
      <PEye x={21.6} y={61} r={2.7} ring="#efe3b6" />
      <PFin c={c} d={pectoral} fill="#efc862" ray={RAY} rays={fanRays(32.6, 68.4, 43, 68.2, 40, 73.6, 3)} sw={1} />
    </g>
  )
}
/**
 * The saury (item 1286): long and thin as a blade, its jaws a short beak, the lower one out and yellow at its tip, its eye big; its little
 * dorsal and anal fins far back, five finlets above and below before its small forked tail; a navy back strewn with paler dots over a
 * steel-blue line and a silver one, its belly silver-white with a row of fine dashes; its fins navy-blue striped dark
 */
function SauryArt({ c }: { c: Ctx }) {
  const BACK = '#26476b', SPECK = '#6690bb', BAND = '#86aed2', SILVER = '#e6f2f7', BELLY = '#eef0e8', DASH = '#b4c4d4', FIN = '#4f79a4', RAY = '#22446a'
  const top = 'M8.8 64.3 C10.8 63.8 12.4 63.4 14.2 62.8 C18.4 61.2 23.4 59.8 30 59 C40 58 52 57.9 64 58.2 C76 58.6 88 60.3 100 62.4'
  const bottom = 'M100 65.6 C88 67.4 76 69.4 64 69.7 C52 70 40 69.6 31 68.9 C23 68.2 17 66.8 13 65.6 C11.4 65.1 10 64.7 8.8 64.3'
  const tail = 'M98.2 62.6 C102.4 61.2 108.2 58.4 116.4 55 C114.8 58.4 111.8 61.8 108.6 64 C111.8 66.2 114.8 69.6 116.4 73 C108.2 69.6 102.4 66.8 98.2 65.4 Z'
  const dorsal = 'M79.4 60.6 C80.2 57.8 81.3 55.6 82.8 54.4 C85 55.8 87.4 58.2 89.2 61.6 Z'
  const anal = 'M77.6 68.2 C78.4 70.6 79.4 72.4 80.8 73.8 C83.4 72.6 85.8 70.4 87.6 66.8 Z'
  const pelvic = 'M60.4 69.4 C61.6 71 63.2 72.1 65.4 72.6 C64.6 71.4 64.2 70.4 64.4 69.3 Z'
  const pectoral = 'M27.4 62.6 C30.2 61.6 33.6 61.4 36 62.2 C33.6 63.4 30.4 64.1 27.6 64 Z'
  // (its lower jaw out past the upper, its tip yellow)
  const jaw = 'M6.4 65 C8.4 63.7 11.4 63.5 14.2 64.3 C12.4 66 9 66.4 6.4 65 Z'
  // (the finlets: little sails in a row from the dorsal and the anal fin back to the tail's root)
  const finlets = [0, 1, 2, 3, 4].flatMap((k) => {
    const xt = 90.4 + k * 2, yt = 60.4 + (xt - 88) * 0.17, xb = 89.2 + k * 2.1, yb = 67.5 - (xb - 88) * 0.16
    return [`M${xt.toFixed(2)} ${(yt + 0.6).toFixed(2)} L${(xt + 1.5).toFixed(2)} ${(yt - 1.2).toFixed(2)} L${(xt + 1.7).toFixed(2)} ${(yt + 0.6).toFixed(2)} Z`,
      `M${xb.toFixed(2)} ${(yb - 0.6).toFixed(2)} L${(xb + 1.5).toFixed(2)} ${(yb + 1.2).toFixed(2)} L${(xb + 1.7).toFixed(2)} ${(yb - 0.6).toFixed(2)} Z`]
  })
  const split = 'M8 64.1 C20 62.9 40 62.5 60 62.6 C76 62.8 90 63.2 101 63.8'
  return (
    <g>
      <Rim ds={[tail, dorsal, anal, pelvic, jaw, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(99, 64, 122, 50, 122, 78, 7)} />
      <PFin c={c} d={dorsal} fill={FIN} ray={RAY} rays={combRays([80, 61], [88.4, 61], [82.6, 52], [91, 58], 3)} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([78.4, 67.8], [86.8, 67.2], [80.4, 75.6], [89, 69], 3)} sw={1} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={[]} sw={0.9} />
      {finlets.map((d, i) => <path key={`fl${i}`} d={d} fill="#86aed4" stroke={PI} strokeWidth={0.55} strokeLinejoin="round" />)}
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={Array.from({ length: 25 }, (_, i) => {
          const x = 24 + i * 2.9, y = 66.6 + 0.9 * Math.sin(((x - 24) / 76) * Math.PI) - (x > 80 ? (x - 80) * 0.06 : 0)
          return line(`M${x.toFixed(2)} ${(y - 0.45).toFixed(2)} l0.5 0.9`, DASH, 0.6, `d${i}`)
        })}
        onBack={strew(10, 56.5, 100, 64, 2.1, 3).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.38} fill={SPECK} />)}
        over={<>
          <path d={split} transform="translate(0 0.8)" fill="none" stroke={BAND} strokeWidth={1.6} />
          <path d={split} transform="translate(0 1.95)" fill="none" stroke={SILVER} strokeWidth={0.75} />
        </>} />
      {line('M25.2 59.6 C27.8 61.8 28 65.8 24.8 68.2', PI, FW, 'gill')}
      <path d={jaw} fill="#eab547" stroke={PI} strokeWidth={0.6} strokeLinejoin="round" />
      {line('M13.4 64.7 C14.4 64.7 15.2 64.6 16 64.4', PI, 0.7, 'mo')}
      <PEye x={19.4} y={62.5} r={1.75} ring="#f1e8c8" />
      <PFin c={c} d={pectoral} fill="#6f95bd" ray={RAY} rays={fanRays(27.6, 63.2, 37, 61.4, 36, 64.6, 3)} sw={0.9} />
    </g>
  )
}
/**
 * The mackerel (item 1286): a spindle, its snout pointed, its eye big; a spiny first dorsal, a small second well back over the anal fin,
 * five finlets above and below before its deep-forked tail; a teal back barred with dark wavy stripes slanting back down to its flank, an
 * aqua sheen along the parting, a white belly strewn with fine dots; its fins grey-teal striped dark
 */
function MackerelArt({ c }: { c: Ctx }) {
  const BACK = '#2e7987', BAR = '#173a52', BAND = '#bfdddc', BELLY = '#f4f3ec', DOTS = '#b6c6c3', FIN = '#6b9ba1', FIN1 = '#4f838c', RAY = '#2f5d66'
  const top = 'M10.6 64.2 C12.4 60.8 17.6 57.2 25 55.6 C32 54.2 40 54 48 54.6 C62 55.8 78 58.6 90 61 C94 61.8 97.4 62.3 100.4 62.6'
  const bottom = 'M100.4 65.6 C97.2 66 93.4 66.8 89 67.8 C77 70.6 62 73.4 48 73.8 C38 74 30 73.2 24.4 71.6 C18 69.8 12.6 67.4 10.6 64.2'
  const tail = 'M97.8 62.3 C102.8 60.6 109.2 56 117.8 49.4 C116.6 55.2 113.2 60.4 108.6 64.1 C113.2 67.8 116.6 73 117.8 78.8 C109.2 72.2 102.8 67.6 97.8 65.9 Z'
  const dorsal1 = 'M36.4 55.8 C37.6 51.4 39.4 47.4 41.6 44.4 C46.2 47.6 51.2 51.8 55.8 56.4 Z'
  const dorsal2 = 'M63.4 57.6 C64.2 55.2 65.6 53.2 67.4 51.6 C69.4 53.4 71.2 55.8 72.8 59 Z'
  const anal = 'M63.2 71.4 C64.2 73.8 65.6 75.6 67.6 76.9 C69.6 75 71.2 72.8 72.6 70.2 Z'
  const pelvic = 'M33.6 72.8 C35 75.2 37 77 39.8 78 C39.2 76.4 39 74.8 39.4 73.2 Z'
  const pectoral = 'M29.2 62.4 C33.4 61 38.8 61 42.6 62.6 C39 64.4 33.6 65.4 29.4 65 Z'
  const finlets = [0, 1, 2, 3, 4].flatMap((k) => {
    const xt = 75.6 + k * 4.2, yt = 57.9 + (xt - 72) * 0.165, xb = 75.2 + k * 4.2, yb = 71 - (xb - 72) * 0.19
    return [`M${xt.toFixed(2)} ${(yt + 0.7).toFixed(2)} L${(xt + 1.8).toFixed(2)} ${(yt - 1.6).toFixed(2)} L${(xt + 2.2).toFixed(2)} ${(yt + 0.7).toFixed(2)} Z`,
      `M${xb.toFixed(2)} ${(yb - 0.7).toFixed(2)} L${(xb + 1.8).toFixed(2)} ${(yb + 1.6).toFixed(2)} L${(xb + 2.2).toFixed(2)} ${(yb - 0.7).toFixed(2)} Z`]
  })
  const split = 'M8 63.6 C22 61.8 36 61.8 50 62.4 C66 63 84 63.6 102 64.1'
  // (its bars: wavy, from over its top slanting back down to its flank, long and shorter by turns; none on its head)
  const bars = Array.from({ length: 11 }, (_, k) => {
    const x0 = 31 + k * 6.4, y1 = 63 - (k % 2) * 2
    let d = ''
    for (let i = 0; i <= 10; i++) {
      const s = i / 10, x = x0 + 5 * s + 1.1 * Math.sin(s * Math.PI * 3), y = 50 + (y1 - 50) * s
      d += `${i ? ' L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`
    }
    return d
  })
  return (
    <g>
      <Rim ds={[tail, dorsal1, dorsal2, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(99, 64.1, 124, 44, 124, 84, 9)} />
      <PFin c={c} d={dorsal1} fill={FIN1} ray={RAY} rays={combRays([37.4, 56.4], [55, 56.6], [41.2, 42], [58, 50], 5)} />
      <PFin c={c} d={dorsal2} fill={FIN} ray={RAY} rays={combRays([64, 58], [72.4, 58.6], [66.4, 50], [75, 56], 3)} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([63.8, 70.8], [72.2, 70.4], [66.4, 79], [75, 72], 3)} sw={1} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([34.4, 73.4], [39, 73.6], [37.4, 78.6], [40.4, 78.6], 2)} sw={1} />
      {finlets.map((d, i) => <path key={`fl${i}`} d={d} fill="#a3c8ca" stroke={PI} strokeWidth={0.6} strokeLinejoin="round" />)}
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(18, 66, 98, 75, 2.6, 11).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.4} fill={DOTS} />)}
        onBack={<g fill="none" stroke={BAR} strokeLinecap="round" strokeLinejoin="round">{bars.map((d, i) => <path key={`b${i}`} d={d} strokeWidth={i % 2 ? 1.5 : 1.9} />)}</g>}
        over={<path d={split} transform="translate(0 1.1)" fill="none" stroke={BAND} strokeWidth={2.2} />} />
      {line('M30.6 56 C35 60 35.2 67.6 30.6 71.6', PI, FW, 'gill')}
      {line('M10.8 64.6 C13.6 65.7 16.8 66 19.6 65.2', PI, 0.95, 'mo')}
      <PEye x={21.2} y={61.4} r={2.4} ring="#efe6c6" />
      <PFin c={c} d={pectoral} fill="#86b2b6" ray={RAY} rays={fanRays(29.6, 63.6, 43.5, 61.6, 41.5, 65.6, 4)} sw={1} />
    </g>
  )
}
/**
 * The horse mackerel (item 1290): a spindle deeper than the mackerel's, its snout pointed, its eye big, the black spot at the top of its gill
 * cover; a little spiny first dorsal and a long low second one, the anal as long under it; long sickle pectorals; its lateral line dipping
 * down behind the pectoral and running straight to the tail, the row of hard scutes (zengo) along the straight part; a blue-green back
 * printed with a fine net, a golden sheen along the parting, a silver-white belly strewn with dots; its fins pale yellow striped
 */
function AjiArt({ c }: { c: Ctx }) {
  const BACK = '#5c8888', NET = '#7ea6a3', BAND = '#e2cf7c', BELLY = '#f4f3ec', DOTS = '#c3c9bf', FIN = '#dccb80', RAY = '#a38c46'
  const top = 'M10.4 64.4 C11.8 60.6 17 56.2 25 53.8 C33 51.6 42 51 50 51.4 C64 52.2 78 55.6 90 59.6 C93.6 60.8 96.6 61.6 99 62'
  const bottom = 'M99 66.4 C96.2 66.9 92.6 67.8 88.6 69 C76 72.8 62 75.8 50 76.2 C40 76.4 31 75.4 24.6 73.4 C17.8 71.2 12.4 67.8 10.4 64.4'
  const tail = 'M97 61.6 C102 59.8 108.6 55.4 117.4 49.2 C116 54.6 112.8 59.8 108.4 64.2 C112.8 68.6 116 73.8 117.4 79.2 C108.6 73 102 68.6 97 66.8 Z'
  const dorsal1 = 'M37.8 52.4 C38.8 48.8 40.4 45.6 42.6 43.4 C46.2 45.8 49.8 49 52.6 52.4 Z'
  const dorsal2 = 'M55 52.4 C56 49.6 57.8 47.6 60.4 47 C68 48.4 78 52.2 89 57.6 L88.6 59.8 Z'
  const anal = 'M58.4 75.2 C59.4 78.2 61.2 80.2 63.8 80.8 C70.4 79.6 79.6 75.8 89 70.6 L88.6 68.8 Z'
  const spines = 'M53.2 76 L54.6 79 L56.4 76.2 Z'
  const pelvic = 'M37.4 75.4 C38.8 78.2 40.8 80 43.6 80.8 C43 79 42.8 77.2 43.2 75.6 Z'
  const pectoral = 'M30.6 63.6 C36.4 61.6 44.6 61.2 51.4 62.6 C44.8 64.8 37 66.2 30.8 66 Z'
  const split = 'M8 63.2 C22 61.4 36 61.2 50 61.8 C66 62.4 84 63.2 102 63.8'
  // (the lateral line: from the gill's top down in a curve behind the pectoral, then straight; the scutes along the straight part)
  const lat = 'M33 57.4 C42 57.4 50 58.6 57 62.6 C60 64.2 64 64.6 70 64.6'
  const scutes = Array.from({ length: 13 }, (_, i) => 69 + i * 2.25)
  return (
    <g>
      <Rim ds={[tail, dorsal1, dorsal2, anal, spines, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(98.4, 64.2, 124, 44, 124, 84, 9)} />
      <PFin c={c} d={dorsal1} fill={FIN} ray={RAY} rays={combRays([38.6, 53], [52, 53], [41.6, 41], [55, 50], 5)} sw={1} />
      <PFin c={c} d={dorsal2} fill={FIN} ray={RAY} rays={combRays([56, 53.4], [88.4, 59], [58, 45], [92, 55], 11)} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([59, 74.6], [88.4, 69.4], [61, 83], [92, 72], 10)} sw={1} />
      <path d={spines} fill={FIN} stroke={PI} strokeWidth={0.7} strokeLinejoin="round" />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([38, 75.8], [43, 76], [41, 82], [44.6, 82], 2)} sw={1} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(20, 65, 98, 76, 2.5, 5).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.4} fill={DOTS} />)}
        onBack={<path d={netLines(8, 48, 102, 66, 2.6, 1.5)} stroke={NET} strokeWidth={0.42} fill="none" />}
        over={<>
          <path d={split} transform="translate(0 1.4)" fill="none" stroke={BAND} strokeWidth={2.6} />
          {dotted(lat, '#2e5556', 0.8, 1.9)}
          {/* (the scutes: a strip of hard scales, each a little ridge) */}
          <path d="M68.4 63.4 C78 63.5 88 63.7 99 64 L99 65.6 C88 65.4 78 65.3 68.4 65.6 Z" fill="#b9c4bd" stroke={PI} strokeWidth={0.5} strokeLinejoin="round" />
          {scutes.map((x, i) => line(`M${x.toFixed(2)} 63.6 l0.7 1.9`, PI, 0.45, `z${i}`))}
          {/* (the black spot at the top of its gill cover) */}
          <ellipse cx={32.6} cy={57.6} rx={1.5} ry={1.1} fill={PI} />
        </>} />
      {line('M30.4 54.4 C35 58.6 35.4 67.4 30.6 72.8', PI, FW, 'gill')}
      {line('M10.8 64.9 C13.6 66.2 17 66.6 20 66', PI, 0.95, 'mo')}
      <PEye x={21.4} y={61} r={2.9} ring="#efe6c6" />
      <PFin c={c} d={pectoral} fill="#e6d896" ray={RAY} rays={fanRays(31, 64.8, 51.4, 62.4, 49, 64.2, 4)} sw={1} />
    </g>
  )
}
/**
 * The sardine (item 1290): slim and round-bellied, its snout blunt, its eye big; one little dorsal at its middle, a small anal far back,
 * a forked tail; a deep blue back strewn with paler specks over a silvery-blue line, a bright silver belly, and the row of seven dark spots
 * along its flank (七つ星); its gill cover's fine ridges; its fins pale blue-grey
 */
function IwashiArt({ c }: { c: Ctx }) {
  const BACK = '#2c5d8c', SPECK = '#6a98c4', BAND = '#93b8d2', BELLY = '#eef2f3', DOTS = '#c4cdd5', FIN = '#a9bfd2', RAY = '#3d6188', SPOT = '#1c2c48'
  const top = 'M10.8 63.8 C12.4 60.6 16.6 57.6 23.4 56 C31 54.4 42 54 52 54.4 C66 55 80 57.4 91 60 C94.4 60.8 97 61.4 99.4 61.8'
  const bottom = 'M99.4 66 C96.6 66.4 93 67.2 89 68.4 C78 71.4 64 73.8 52 74.2 C41 74.4 32 73.6 25 71.9 C18 70.2 13 67.4 10.8 63.8'
  const tail = 'M97.4 61.6 C102.2 59.8 108.2 56 115.6 51 C114.4 55.8 111.6 60.2 107.8 63.9 C111.6 67.6 114.4 72 115.6 76.8 C108.2 71.8 102.2 68 97.4 66.2 Z'
  const dorsal = 'M46.4 54.8 C47.4 51.4 49.2 48.6 51.6 47 C54.2 49.4 56.6 52.4 58.6 55.4 Z'
  const anal = 'M80.4 70.4 C81.4 72.6 82.8 74.2 84.6 75 C86.6 73.6 88.4 71.4 89.8 68.6 Z'
  const pelvic = 'M50.6 73.8 C52 75.9 53.8 77.2 56.2 77.8 C55.6 76.4 55.4 75 55.6 73.6 Z'
  const pectoral = 'M27.4 66 C30.6 65.2 34.4 65.4 37.2 66.6 C34.4 67.6 30.6 68.2 27.6 67.8 Z'
  const split = 'M8 62.4 C22 61.2 40 60.8 60 61.2 C76 61.6 90 62.2 101 62.8'
  return (
    <g>
      <Rim ds={[tail, dorsal, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(98.6, 63.9, 122, 47, 122, 81, 8)} />
      <PFin c={c} d={dorsal} fill={FIN} ray={RAY} rays={combRays([47.2, 55.4], [58, 55.6], [50, 45], [61, 52], 4)} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([81, 70], [89.4, 69], [83, 77], [92, 71], 3)} sw={0.9} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={[]} sw={0.9} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(22, 64.5, 98, 74, 2.4, 9).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.38} fill={DOTS} />)}
        onBack={strew(10, 53, 100, 62.4, 2.1, 4).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.4} fill={SPECK} />)}
        over={<>
          <path d={split} transform="translate(0 1)" fill="none" stroke={BAND} strokeWidth={1.8} />
          {/* (the seven spots, a little below the parting, smaller toward the tail) */}
          {Array.from({ length: 7 }, (_, i) => <circle key={`p${i}`} cx={33 + i * 6.6} cy={64.6 + Math.sin(i * 0.5) * 0.2} r={1.3 - i * 0.07} fill={SPOT} />)}
        </>} />
      {line('M28.4 56.2 C32.4 60 32.8 66.6 28.6 71.4', PI, FW, 'gill')}
      {line('M24.4 60.4 C26.4 62.8 26.6 66.4 24.8 68.8', '#8fa6bd', 0.5, 'g1')}
      {line('M26.2 58.6 C28.6 61.6 28.8 66.4 26.6 69.6', '#8fa6bd', 0.5, 'g2')}
      {line('M11.2 64.4 C13.8 65.6 16.6 65.9 19.2 65.4', PI, 0.9, 'mo')}
      <PEye x={20.2} y={61.2} r={2.7} ring="#eee8cf" />
      <PFin c={c} d={pectoral} fill="#b9cddd" ray={RAY} rays={fanRays(27.6, 66.8, 37.4, 65.8, 36.6, 67.6, 3)} sw={0.9} />
    </g>
  )
}
/**
 * The shishamo (item 1290): slender and soft, its head small, its belly swollen with roe; one small dorsal at its middle, the little
 * adipose fin, a modest anal, a shallow fork; an olive-brown back printed with a fine net over a silver-beige line, a pale belly with its
 * orange roe seen through it (a patch strewn with eggs); its fins pale straw
 */
function ShishamoArt({ c }: { c: Ctx }) {
  const BACK = '#7b7a55', NET = '#9a9873', BAND = '#dcd6b8', BELLY = '#f6eedb', FIN = '#dcd2ae', RAY = '#978c66'
  const top = 'M10.2 63.6 C11.8 60.6 16 57.8 22.6 56.6 C30 55.4 40 55 50 55.2 C64 55.6 78 57.6 90 60 C93.6 60.8 96.6 61.4 99 61.8'
  const bottom = 'M99 66 C96 66.6 92 67.6 87 69 C76 72.4 64 76.2 52 76.8 C42 77.2 33 76.2 26 74 C19 71.6 13.4 67.6 10.2 63.6'
  const tail = 'M97.4 61.4 C101.8 59.6 107.4 56.6 114.4 53 C113.4 57.2 111.6 60.6 109.4 63.9 C111.6 67.2 113.4 70.6 114.4 74.8 C107.4 71.2 101.8 68.2 97.4 66.4 Z'
  const dorsal = 'M47.4 55.4 C48.4 52.4 49.8 50 51.8 48.6 C54 50.6 56 53.4 57.6 56 Z'
  const adipose = 'M80.4 58.8 Q82.8 54.6 86 59.2 Z'
  const anal = 'M69 73.2 C70 75.8 71.4 77.6 73.4 78.6 C77.4 76.6 81.6 73.6 85.4 70 L85 68.4 Z'
  const pelvic = 'M51.4 76.2 C52.8 78.4 54.6 79.8 57 80.4 C56.4 79 56.2 77.6 56.4 76.2 Z'
  const pectoral = 'M26.6 65.4 C29.6 64.6 33.2 64.8 35.8 66 C33.2 67 29.6 67.6 26.8 67.2 Z'
  const split = 'M8 62.6 C22 61.4 40 61 60 61.4 C76 61.8 90 62.4 101 63'
  // (the roe: a soft patch along the belly, eggs strewn over it)
  const roe = 'M30 69.6 C40 67.6 56 67.4 70 68.6 C74 69 76 70.4 74 72.4 C66 75.6 52 77.4 40 76.6 C33 76 28.4 74 28.4 72 C28.4 70.8 28.8 69.9 30 69.6 Z'
  return (
    <g>
      <Rim ds={[tail, dorsal, adipose, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(98.6, 63.9, 120, 50, 120, 78, 7)} />
      <PFin c={c} d={dorsal} fill={FIN} ray={RAY} rays={combRays([48.2, 56], [57, 56.4], [50.6, 46.6], [60, 53], 4)} sw={1} />
      <PFin c={c} d={adipose} fill={FIN} ray={RAY} rays={[]} sw={0.9} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([69.6, 72.6], [85, 69], [71.6, 80.6], [88, 72], 5)} sw={1} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([52, 76.4], [56.4, 76.4], [55, 81.6], [58, 81.4], 2)} sw={0.9} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={<>
          <path d={roe} fill="#f8dcb0" />
          {strew(29, 68.4, 75, 77, 2.2, 21).filter(([x, y]) => y > 69.2 + Math.abs(x - 52) * 0.02).map(([x, y], i) => <circle key={`r${i}`} cx={x} cy={y} r={0.55} fill="#eda05a" />)}
        </>}
        onBack={<path d={netLines(8, 50, 102, 64, 2.6, 1.5)} stroke={NET} strokeWidth={0.42} fill="none" />}
        over={<>
          <path d={split} transform="translate(0 1.2)" fill="none" stroke={BAND} strokeWidth={2.2} />
          {dotted('M30 60.4 C50 60.4 76 61.2 99 62.4', '#55553a', 0.75, 1.9)}
        </>} />
      {line('M27 56.8 C31 60.6 31.4 67.4 27.2 72.2', PI, FW, 'gill')}
      {line('M10.6 64.2 C13.6 65.4 16.8 65.6 19.8 64.9', PI, 0.9, 'mo')}
      <PEye x={19.4} y={60.6} r={2.3} ring="#efe7c8" />
      <PFin c={c} d={pectoral} fill="#e4dcbc" ray={RAY} rays={fanRays(26.8, 66.4, 36, 65.6, 35.4, 67.4, 3)} sw={0.9} />
    </g>
  )
}
/**
 * The hokke (item 1290): long and round, its head pointed; one long dorsal down nearly all its back, a long anal under its back half, a
 * forked tail; a yellowish olive printed with its broad dark bands across its back and flank (シマホッケ), its belly pale; more than one
 * lateral line (two shown, dotted); its fins straw-yellow striped
 */
function HokkeArt({ c }: { c: Ctx }) {
  const BACK = '#8f875c', BARS = '#4a432b', BAND = '#d8cd9c', BELLY = '#f3ecdc', DOTS = '#cfc6a6', FIN = '#cdb97a', RAY = '#87743f'
  const top = 'M9.4 64 C10.8 60.8 15.4 57.2 22.8 55.2 C30 53.4 40 52.8 50 53 C64 53.4 78 55.8 90 59 C93.6 60 96.6 60.8 99.2 61.4'
  const bottom = 'M99.2 66.4 C96.4 67 92.6 67.8 88.4 69 C77 72.2 63 74.6 51 75 C41 75.2 32 74.4 25 72.6 C18 70.8 12.4 67.6 9.4 64'
  const tail = 'M97.6 61 C102.6 59 108.8 55 116.6 49.8 C115.2 55 112.2 59.6 108.2 63.8 C112.2 68 115.2 72.6 116.6 77.8 C108.8 72.6 102.6 68.6 97.6 66.8 Z'
  const dorsal = 'M30.6 54.4 C31.6 51.2 33.4 49 35.8 48.2 C42 48.6 49 49.6 54 50.8 C62 50.6 72 51.8 80 53.8 C85 55 89.4 56.6 92.6 58.4 L92 60.2 Z'
  const anal = 'M58 74 C59 76.8 60.6 78.6 63 79.2 C70 78.4 80 75.2 90 70.4 L89.4 68.6 Z'
  const pelvic = 'M36.4 74 C37.8 76.6 39.8 78.4 42.4 79.2 C41.8 77.6 41.6 76 42 74.4 Z'
  const pectoral = 'M29.4 63.2 C34 61 40.4 61 45.4 63 C40.8 65.6 34.6 66.8 29.6 66.2 Z'
  const split = 'M8 63.4 C22 61.8 38 61.4 54 61.8 C70 62.2 86 62.8 102 63.4'
  // (its bands: broad, rounded, slanting back a little, from over its back down past the parting)
  const bars = [33, 45, 57, 69, 81].map((x, i) => {
    const w = 5.6 - i * 0.3
    return `M${x} 50 C${x + w} 50 ${x + w + 1} 58 ${x + w + 1.6} 66.6 C${x + w / 2 + 1.4} 68.4 ${x + 1.4} 68 ${x + 0.4} 66.4 C${x - 0.6} 58 ${x - 1} 52 ${x} 50 Z`
  })
  return (
    <g>
      <Rim ds={[tail, dorsal, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(98.8, 63.8, 123, 45, 123, 83, 9)} />
      <PFin c={c} d={dorsal} fill={FIN} ray={RAY} rays={combRays([31.4, 55], [92, 59.8], [34, 46], [96, 55.6], 18)} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([58.6, 73.4], [89.4, 69.2], [61, 81.4], [93, 72], 10)} sw={1} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([37, 74.4], [41.8, 74.6], [40, 80.6], [43.4, 80.6], 2)} sw={0.9} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(20, 64, 98, 75, 2.6, 13).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.4} fill={DOTS} />)}
        over={<>
          <path d={split} transform="translate(0 1.3)" fill="none" stroke={BAND} strokeWidth={2.4} />
          {bars.map((d, i) => <path key={`b${i}`} d={d} fill={BARS} opacity={0.86} />)}
          {dotted('M31 57.2 C50 55.6 74 56.8 99 60.6', '#d8cc98', 0.7, 1.9)}
          {dotted('M33 63.6 C52 62.6 76 63.2 99 64.2', '#ece2bf', 0.7, 1.9)}
        </>} />
      {line('M28.6 55 C32.8 59 33.2 66.4 28.8 71.4', PI, FW, 'gill')}
      {line('M9.8 64.6 C12.8 65.7 16 66 18.8 65.4', PI, 0.9, 'mo')}
      <PEye x={19.6} y={60.6} r={2.4} ring="#efe6c4" />
      <PFin c={c} d={pectoral} fill="#dcc98e" ray={RAY} rays={fanRays(29.8, 64.6, 45.4, 62.6, 43.2, 65.4, 4)} sw={1} />
    </g>
  )
}
/**
 * The nodoguro (rosy seabass, item 1290): deep and full, its head big, its eye very big; its mouth a little open, black inside (the black
 * throat it's named for); a spiny first dorsal and a soft second, its tail barely forked; a rosy red back printed with a fine net over a
 * coral line, a pale pink belly strewn with dots; its fins coral striped red
 */
function NodoguroArt({ c }: { c: Ctx }) {
  const BACK = '#cf4a3d', NET = '#e2786a', BAND = '#f4a68e', BELLY = '#fbe5da', DOTS = '#f0bba9', FIN = '#ee8b73', RAY = '#b2463a'
  const top = 'M12.6 65.6 C13.4 61.4 17.4 55.6 25 51.6 C32 48.2 42 46.6 52 47 C64 47.6 76 51.6 86 56.4 C90 58.2 93.6 59.6 96.6 60.4'
  const bottom = 'M96.6 67.6 C93.4 68.4 89.8 69.6 85.6 71.2 C75 75 63 78.6 51 79 C41 79.4 32 78.4 25.4 76 C18.4 73.4 14 70.4 12.6 67.4'
  const tail = 'M95 60 C99.6 58 105.4 54.4 112.4 51.6 C111.6 56 110.6 59.8 109.6 64 C110.6 68.2 111.6 72 112.4 76.4 C105.4 73.6 99.6 70 95 68 Z'
  const dorsal1 = 'M38.4 49.2 C39.4 44.8 41.2 41.2 43.8 38.8 C48.4 41.6 53.2 45.6 57.2 50 Z'
  const dorsal2 = 'M59.4 48.6 C60.6 45.4 62.6 43.2 65.4 42.6 C69.2 45 72.8 48.6 76.2 53.4 Z'
  const anal = 'M62 77.4 C63.2 80.4 65 82.4 67.6 83.4 C70.4 81 73 78 75.2 73.8 Z'
  const pelvic = 'M38.8 78 C40.4 81 42.6 83.2 45.6 84.2 C45 82.2 44.8 80.2 45.2 78.2 Z'
  const pectoral = 'M36 64 C40.6 62.4 46.6 62.6 51 64.8 C46.6 66.6 40.6 67.4 36.2 66.8 Z'
  const split = 'M10 64.6 C24 61.8 40 61.2 56 62 C72 62.8 86 63.6 99 64.2'
  // (its mouth a little open: the jaws parted at the snout, black inside)
  const mouth = 'M12.4 65.4 C15.4 65.8 19 65.6 22.4 65 C19.6 66.6 16.4 67.6 12.8 67.6 Z'
  return (
    <g>
      <Rim ds={[tail, dorsal1, dorsal2, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(96.4, 64, 117, 48, 117, 80, 8)} />
      <PFin c={c} d={dorsal1} fill={FIN} ray={RAY} rays={combRays([39.2, 49.8], [56.6, 50.4], [42.6, 36.6], [60, 47.4], 6)} sw={1} />
      <PFin c={c} d={dorsal2} fill={FIN} ray={RAY} rays={combRays([60.2, 49.4], [75.4, 53], [63.6, 40.6], [79, 51], 5)} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([62.8, 77], [74.6, 74.4], [65.6, 85.6], [78, 75.4], 4)} sw={1} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([39.6, 78.4], [44.8, 78.6], [43, 86], [46.6, 85.6], 2)} sw={1} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(20, 66, 95, 79, 2.5, 17).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.42} fill={DOTS} />)}
        onBack={<path d={netLines(8, 44, 100, 66, 2.8, 1.5)} stroke={NET} strokeWidth={0.45} fill="none" />}
        over={<>
          <path d={split} transform="translate(0 1.4)" fill="none" stroke={BAND} strokeWidth={2.6} />
          {dotted('M40 55.6 C56 53.6 76 56 97 61.6', '#8f2c25', 0.8, 1.9)}
        </>} />
      {line('M34.4 50.8 C40 56 40.4 68 34.6 75.2', PI, FW, 'gill')}
      {line('M29.4 54.6 C32.6 59.2 32.8 66.6 29.8 71.6', '#b8463b', 0.6, 'pre')}
      <path d={mouth} fill={PI} stroke={PI} strokeWidth={0.6} strokeLinejoin="round" />
      <PEye x={24} y={60} r={4.1} ring="#f2e3bf" />
      <PFin c={c} d={pectoral} fill="#f2a089" ray={RAY} rays={fanRays(36.2, 65.4, 51, 64.4, 49, 66.4, 4)} sw={1} />
    </g>
  )
}
/**
 * A fillet printed (item 1290): a slab cut square across the fish, seen from above and a little in front: its cut face a flat colour, its
 * thickness the same face set down and a shade deeper, its skin a strip along its back edge in the skin's own colours; inked, on its rim of
 * paper; each its own grain (`grain`, cut to the face)
 */
const FACE = 'M24 42.4 C48 39 80 38.4 104 41 Q110 41.8 108.6 47.4 L101.4 72.4 Q99.8 77.2 94 77.4 C70 78.8 44 79 20.6 78.2 Q14.6 78 15.6 72.4 L19.4 47 Q20.2 43 24 42.4 Z'
const SKIN = 'M20.6 45 C46 40.6 80 39.8 105 42.4 Q110 43 109 47 C92 44.8 54 45 20.4 49.4 Q18.8 47.8 20.6 45 Z'
function PFillet({ c, flesh, side, grain, skin }: { c: Ctx; flesh: string; side: string; grain: ReactNode; skin: ReactNode }) {
  const id = `${c.u}pl${c.n++}`
  return (
    <g>
      <Rim ds={[FACE]} />
      <g transform="translate(1.4 7.2)"><Rim ds={[FACE]} /></g>
      <defs><clipPath id={id}><path d={FACE} /></clipPath><clipPath id={`${id}s`}><path d={SKIN} /></clipPath></defs>
      <path d={FACE} transform="translate(1.4 7.2)" fill={side} stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
      <path d={FACE} fill={flesh} />
      <g clipPath={`url(#${id})`}>{grain}</g>
      <path d={FACE} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
      <g clipPath={`url(#${id}s)`}>{skin}</g>
      <path d={SKIN} fill="none" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
    </g>
  )
}
/** the salmon's (item 1290): orange, its white lines of fat in the curves of its muscle, its belly's fat paler along the front, its skin
 * silver over grey, dotted dark */
function SalmonArt({ c }: { c: Ctx }) {
  return <PFillet c={c} flesh="#f18b5c" side="#d6683f"
    grain={<>
      <path d="M14 70 C40 73 70 72.6 112 66 L112 82 L14 82 Z" fill="#f6a780" />
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const x = 28 + k * 14
        return line(`M${x + 6} 43 C${x - 2} 50 ${x + 5} 57 ${x - 1} 64 C${x - 4} 69 ${x} 74 ${x - 4} 80`, '#fde4d2', 1.4, `f${k}`)
      })}
    </>}
    skin={<>
      <path d={SKIN} fill="#97a3b0" />
      <path d="M20 47.6 C46 43.6 80 43 109 45.6 L109 50 L20 52 Z" fill="#c4ccd4" />
      {strew(24, 41.6, 106, 45.4, 3.2, 8).map(([x, y], i) => <circle key={`k${i}`} cx={x} cy={y} r={0.45} fill="#3d4652" />)}
    </>} />
}
/** the yellowtail's (item 1290): pale pink, its dark red blood line (chiai) a crescent under its skin, faint curves of fat; its skin
 * dark blue-grey with the yellow line along it */
function BuriArt({ c }: { c: Ctx }) {
  return <PFillet c={c} flesh="#f2bdae" side="#d9978a"
    grain={<>
      <path d="M18 47 C40 43.4 74 42.6 108 45.4 L106 52 C88 53.6 70 54.4 52 54.8 C38 55 26 54 18 51.6 Z" fill="#a8393c" />
      <path d="M26 50.6 C44 49.4 64 49 84 49.2" fill="none" stroke="#c9605a" strokeWidth={1.2} strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((k) => line(`M${36 + k * 15} 58 C${31 + k * 15} 65 ${36 + k * 15} 71 ${31 + k * 15} 79`, '#fbe3dc', 1.3, `b${k}`))}
    </>}
    skin={<>
      <path d={SKIN} fill="#4f6178" />
      <path d="M20 46.2 C46 42.4 80 41.8 109 44.4" fill="none" stroke="#e9c84e" strokeWidth={1.2} />
    </>} />
}
/** the black cod's (item 1290): white, in big flakes; its skin black with a grey sheen */
function GindaraArt({ c }: { c: Ctx }) {
  return <PFillet c={c} flesh="#f7f0e3" side="#e2d4be"
    grain={<>
      {[0, 1, 2, 3, 4].map((k) => line(`M${34 + k * 16} 45 C${28 + k * 16} 56 ${34 + k * 16} 67 ${28 + k * 16} 80`, '#e3d4bd', 1.2, `k${k}`))}
      {[0, 1, 2, 3, 4].map((k) => line(`M${41 + k * 16} 56 q3.4 4.6 0 9.4`, '#ebdfcb', 1, `q${k}`))}
    </>}
    skin={<>
      <path d={SKIN} fill="#2b2c33" />
      <path d="M24 44.6 C48 41.4 78 40.8 104 43" fill="none" stroke="#6d7079" strokeWidth={0.8} strokeLinecap="round" />
    </>} />
}
/** a bamboo skewer printed: flat, inked, its point at (x1, y1) */
function PStick({ x0, y0, x1, y1 }: { x0: number; y0: number; x1: number; y1: number }) {
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * 1.25, ny = Math.cos(a) * 1.25, bx = x1 - Math.cos(a) * 4, by = y1 - Math.sin(a) * 4
  const d = `M${(x0 + nx).toFixed(2)} ${(y0 + ny).toFixed(2)} L${(bx + nx).toFixed(2)} ${(by + ny).toFixed(2)} L${x1} ${y1} L${(bx - nx).toFixed(2)} ${(by - ny).toFixed(2)} L${(x0 - nx).toFixed(2)} ${(y0 - ny).toFixed(2)} Z`
  return <g><path d={d} fill={PAPER} stroke={PAPER} strokeWidth={OW + 2.8} strokeLinejoin="round" /><path d={d} fill="#e5c58c" stroke={PI} strokeWidth={0.9} strokeLinejoin="round" /></g>
}
/**
 * Two shrimp on a skewer (item 1290): each curled, its shell in bands that overlap toward the tail, orange-red over a paler underside, its
 * tail fan, its legs and feelers inked fine, a dot of an eye; printed flat, on its rim of paper
 */
function ShrimpArt({ c }: { c: Ctx }) {
  const S = 1.3
  const one = (cx: number, cy: number, k: number) => {
    // (the body: a band round the curl, from the head at the top round the back to the tail at the bottom, thinner as it goes)
    const n = 16, a0 = -1.75, a1 = 1.35, R = 12.6 * S
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, a = a0 + (a1 - a0) * t, r = R - 2.6 * S * t, w = (7.6 - 3.8 * t) * S
      return [cx - Math.cos(a) * r, cy + Math.sin(a) * r, cx - Math.cos(a) * (r - w), cy + Math.sin(a) * (r - w)]
    })
    const outer = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ')
    const inner = [...pts].reverse().map(([, , x, y]) => `L${x.toFixed(2)} ${y.toFixed(2)}`).join(' ')
    const body = `${outer} ${inner} Z`
    const [hx, hy, hix, hiy] = pts[0], [tx, ty, tix, tiy] = pts[n]
    // (the head: a carapace beyond the first band, its point forward; the tail fan beyond the last)
    const head = `M${hx.toFixed(2)} ${hy.toFixed(2)} C${(hx + 6 * S).toFixed(2)} ${(hy - 3.4 * S).toFixed(2)} ${(hix + 11 * S).toFixed(2)} ${(hiy - 3.6 * S).toFixed(2)} ${(hix + 14.6 * S).toFixed(2)} ${(hiy - 1.2 * S).toFixed(2)} C${(hix + 9 * S).toFixed(2)} ${(hiy + 0.6 * S).toFixed(2)} ${(hix + 3 * S).toFixed(2)} ${(hiy + S).toFixed(2)} ${hix.toFixed(2)} ${hiy.toFixed(2)} Z`
    const fan = `M${tx.toFixed(2)} ${ty.toFixed(2)} L${(tx + 4.6 * S).toFixed(2)} ${(ty + 6.4 * S).toFixed(2)} Q${((tx + tix) / 2 + 7 * S).toFixed(2)} ${((ty + tiy) / 2 + 6 * S).toFixed(2)} ${(tix + 8.4 * S).toFixed(2)} ${(tiy + 2 * S).toFixed(2)} L${tix.toFixed(2)} ${tiy.toFixed(2)} Z`
    const id = `${c.u}sh${c.n++}`
    return (
      <g key={k}>
        <Rim ds={[body, head, fan]} />
        <path d={fan} fill="#e05a3c" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
        {line(`M${((tx + tix) / 2).toFixed(2)} ${((ty + tiy) / 2).toFixed(2)} l${(5.4 * S).toFixed(2)} ${(5 * S).toFixed(2)}`, '#a83a26', 0.6, 'fr')}
        {/* (legs under the curl, feelers sweeping back over it) */}
        {[0.2, 0.32, 0.44, 0.56].map((t, i) => {
          const a = a0 + (a1 - a0) * t, r = R - 2.6 * S * t - (7.6 - 3.8 * t) * S
          const x = cx - Math.cos(a) * r, y = cy + Math.sin(a) * r
          return line(`M${x.toFixed(2)} ${y.toFixed(2)} l${(Math.cos(a) * 3.4).toFixed(2)} ${(-Math.sin(a) * 3.4).toFixed(2)}`, PI, 0.6, `l${i}`)
        })}
        <defs><clipPath id={id}><path d={body} /></clipPath></defs>
        <path d={body} fill="#f9c4a8" />
        <g clipPath={`url(#${id})`}>
          {/* (the shell over the back: orange-red, its bands' edges darker) */}
          {pts.map(([x, y, ix, iy], i) => i % 2 ? null : <path key={`b${i}`} d={`M${x.toFixed(2)} ${y.toFixed(2)} L${(x + (ix - x) * 0.62).toFixed(2)} ${(y + (iy - y) * 0.62).toFixed(2)}`} stroke="#c3432c" strokeWidth={1.1} />)}
          <path d={pts.map(([x, y, ix, iy], i) => `${i ? 'L' : 'M'}${(x + (ix - x) * 0.6).toFixed(2)} ${(y + (iy - y) * 0.6).toFixed(2)}`).join(' ') + ' ' + [...pts].reverse().map(([x, y]) => `L${(x - (cx - x) * 0.2).toFixed(2)} ${(y - (cy - y) * 0.2).toFixed(2)}`).join(' ') + ' Z'} fill="#ec6a4a" opacity={0.92} />
          {pts.map(([x, y, ix, iy], i) => i % 2 ? null : <path key={`e${i}`} d={`M${x.toFixed(2)} ${y.toFixed(2)} L${(x + (ix - x) * 0.6).toFixed(2)} ${(y + (iy - y) * 0.6).toFixed(2)}`} stroke="#b73b26" strokeWidth={0.7} />)}
        </g>
        <path d={body} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
        <path d={head} fill="#ee7051" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
        {line(`M${(hix + 14 * S).toFixed(2)} ${(hiy - 1.4 * S).toFixed(2)} C${(hix + 20 * S).toFixed(2)} ${(hiy - 7 * S).toFixed(2)} ${(hix + 26 * S).toFixed(2)} ${(hiy - 8 * S).toFixed(2)} ${(hix + 32 * S).toFixed(2)} ${(hiy - 5.6 * S).toFixed(2)}`, PI, 0.55, 'a1')}
        {line(`M${(hix + 13 * S).toFixed(2)} ${(hiy - 0.6 * S).toFixed(2)} C${(hix + 18 * S).toFixed(2)} ${(hiy - 3.6 * S).toFixed(2)} ${(hix + 23 * S).toFixed(2)} ${(hiy - 3.4 * S).toFixed(2)} ${(hix + 28 * S).toFixed(2)} ${(hiy - 1 * S).toFixed(2)}`, PI, 0.5, 'a2')}
        <circle cx={hix + 8.2 * S} cy={hiy - 2.6 * S} r={1.1} fill={PI} />
      </g>
    )
  }
  return (
    <g>
      <PStick x0={6} y0={71.6} x1={122} y1={56.4} />
      {one(36, 67.6, 0)}
      {one(80, 61.8, 1)}
    </g>
  )
}
/**
 * A squid (item 1290), lying along the band: its mantle to the left, the fins an arrowhead at its tip, its head and big eye, its eight arms
 * and two long tentacles trailing right, their clubs at the ends; cream, freckled red-brown, denser over its back; inked, on its rim of paper
 */
function SquidArt({ c }: { c: Ctx }) {
  const BODY = '#f4e2d0', SPOT = '#c4694f', FIN = '#f0d6c2'
  const mantle = 'M16 63.6 C20 56.4 33 52.8 50 53 C59 53.1 65 54.2 69.6 56 C71 60 71 67.4 69.6 71.4 C65 73.2 59 74.2 50 74.4 C33 74.6 20 70.8 16 63.6 Z'
  const fins = 'M8.4 63.6 C14 58 20 52.6 26.4 49.4 C27.6 54.4 30 59.4 33.4 63.6 C30 67.8 27.6 72.8 26.4 77.8 C20 74.6 14 69.2 8.4 63.6 Z'
  const head = 'M68.4 56.6 C72.4 55.6 77.4 56.6 80.6 58.6 C81.6 61.8 81.6 65.6 80.6 68.8 C77.4 70.8 72.4 71.8 68.4 70.8 Z'
  // (the arms: eight, tapering, fanned a little; the two tentacles longer, with their clubs)
  const arms = [-6.6, -4.4, -2.4, -0.6, 1.2, 3, 4.8, 6.8].map((dy, i) => {
    const y0 = 63.8 + dy * 0.62, x1 = 104 + (i % 3) * 2.2, y1 = 63.8 + dy * 1.55
    return `M80 ${y0.toFixed(2)} C88 ${(y0 + dy * 0.2).toFixed(2)} 96 ${(y1 - dy * 0.3).toFixed(2)} ${x1.toFixed(2)} ${y1.toFixed(2)}`
  })
  const tentacles = ['M80 61.4 C92 58 102 56.2 113 55.8', 'M80 66.4 C92 69.6 102 71.4 113 72']
  const clubs = ['M112 55.8 C114.6 54.2 117.8 54.6 119.6 56 C117.6 57.4 114.6 57.6 112 55.8 Z', 'M112 72 C114.6 70.6 117.8 70.8 119.6 72.2 C117.6 73.8 114.6 74 112 72 Z']
  const id = `${c.u}sq${c.n++}`
  return (
    <g>
      <g fill="none" stroke={PAPER} strokeWidth={3.2 + 2.8} strokeLinecap="round">{[...arms, ...tentacles].map((d, i) => <path key={i} d={d} />)}</g>
      <Rim ds={[mantle, fins, head, ...clubs]} />
      <g fill="none" strokeLinecap="round">
        {[...arms, ...tentacles].map((d, i) => <path key={`o${i}`} d={d} stroke={PI} strokeWidth={i < 8 ? 3.2 : 2.3} />)}
        {[...arms, ...tentacles].map((d, i) => <path key={`f${i}`} d={d} stroke={BODY} strokeWidth={i < 8 ? 1.7 : 0.9} />)}
      </g>
      {clubs.map((d, i) => <path key={`c${i}`} d={d} fill={BODY} stroke={PI} strokeWidth={0.8} strokeLinejoin="round" />)}
      <path d={fins} fill={FIN} stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <defs><clipPath id={id}><path d={mantle} /></clipPath></defs>
      <path d={mantle} fill={BODY} />
      <g clipPath={`url(#${id})`}>
        {strew(16, 52, 70, 62, 2.3, 5).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.55} fill={SPOT} />)}
        {strew(20, 62, 70, 75, 3.4, 6).map(([x, y], i) => <circle key={`t${i}`} cx={x} cy={y} r={0.4} fill={SPOT} opacity={0.7} />)}
      </g>
      <path d={mantle} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
      {line('M30 59.8 C42 58 56 58 68 59.4', '#e8c6ae', 0.9, 'ri')}
      <path d={head} fill={BODY} stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      {strew(70, 57.6, 80, 70, 2.4, 3).map(([x, y], i) => <circle key={`h${i}`} cx={x} cy={y} r={0.42} fill={SPOT} />)}
      <PEye x={74.4} y={61.6} r={2.2} ring="#f1e6cc" />
    </g>
  )
}
/** three scallops on a skewer (item 1290): each a round of white muscle stood on its end, its top a pale disc, its side banded with its
 * fibres; printed flat, on its rim of paper */
function ScallopArt({ c }: { c: Ctx }) {
  const one = (x: number, y: number, k: number) => {
    const rx = 11.6, ry = 4.8, h = 7.4
    // (its side a little full, as a scallop's muscle is: bowed out between its top and its foot)
    const side = `M${x - rx} ${y} C${x - rx - 1.3} ${y + h * 0.35} ${x - rx - 1.3} ${y + h * 0.65} ${x - rx} ${y + h} A${rx} ${ry} 0 0 0 ${x + rx} ${y + h} C${x + rx + 1.3} ${y + h * 0.65} ${x + rx + 1.3} ${y + h * 0.35} ${x + rx} ${y} Z`
    const top = ell(x, y, rx, ry)
    const id = `${c.u}sc${c.n++}`
    return (
      <g key={k}>
        <Rim ds={[side, top]} />
        <defs><clipPath id={id}><path d={side} /></clipPath></defs>
        <path d={side} fill="#f1e2ca" />
        <g clipPath={`url(#${id})`}>{[-7.4, -3.2, 1, 5.2].map((dx, i) => line(`M${x + dx} ${y + 3} q-0.6 4.4 0.3 ${h + 2}`, '#e6d1ae', 0.6, `f${i}`))}</g>
        <path d={side} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
        <path d={top} fill="#faf3e7" stroke={PI} strokeWidth={FW} />
        <path d={ell(x - 1.2, y - 0.4, rx * 0.62, ry * 0.52)} fill="none" stroke="#efdfc6" strokeWidth={0.9} />
      </g>
    )
  }
  return (
    <g>
      <PStick x0={6} y0={65.6} x1={122} y1={61.8} />
      {one(31, 59.6, 0)}
      {one(61, 58.6, 1)}
      {one(91, 57.6, 2)}
    </g>
  )
}
/** frozen fries (item 1290): a loose heap of straight-cut sticks, pale gold with their ends paler, crossing; printed flat, inked, on its rim of
 * paper */
function FriesArt() {
  // (each fry: from (x, y), `len` long at angle a, 4.4 wide, its side showing below it)
  const FRY: [number, number, number, number][] = [
    [22, 70, -0.16, 46], [30, 62.6, 0.1, 44], [44, 74, -0.32, 40], [56, 58.4, 0.22, 42], [62, 72.6, -0.12, 46], [40, 66.2, 0.04, 50],
    [72, 64, -0.26, 40], [84, 70.8, 0.12, 30], [26, 76, -0.04, 36], [70, 55.6, 0.3, 34],
  ]
  const fry = ([x, y, a, len]: [number, number, number, number], k: number) => {
    const ux = Math.cos(a), uy = Math.sin(a), nx = -uy * 2.2, ny = ux * 2.2, ex = x + ux * len, ey = y + uy * len
    const top = `M${(x - nx).toFixed(2)} ${(y - ny).toFixed(2)} L${(ex - nx).toFixed(2)} ${(ey - ny).toFixed(2)} L${(ex + nx).toFixed(2)} ${(ey + ny).toFixed(2)} L${(x + nx).toFixed(2)} ${(y + ny).toFixed(2)} Z`
    const side = `M${(x + nx).toFixed(2)} ${(y + ny).toFixed(2)} L${(ex + nx).toFixed(2)} ${(ey + ny).toFixed(2)} L${(ex + nx * 1.7).toFixed(2)} ${(ey + ny * 1.7 + 0.4).toFixed(2)} L${(x + nx * 1.7).toFixed(2)} ${(y + ny * 1.7 + 0.4).toFixed(2)} Z`
    const end = `M${(ex - nx).toFixed(2)} ${(ey - ny).toFixed(2)} L${(ex + nx).toFixed(2)} ${(ey + ny).toFixed(2)} L${(ex + nx * 1.7).toFixed(2)} ${(ey + ny * 1.7 + 0.4).toFixed(2)} L${(ex - nx * 0.4 + 0.8).toFixed(2)} ${(ey - ny * 0.4).toFixed(2)} Z`
    return (
      <g key={k}>
        <path d={side} fill="#d8a64a" stroke={PI} strokeWidth={0.8} strokeLinejoin="round" />
        <path d={end} fill="#f7e3a6" stroke={PI} strokeWidth={0.8} strokeLinejoin="round" />
        <path d={top} fill="#f1cf72" stroke={PI} strokeWidth={0.9} strokeLinejoin="round" />
        {line(`M${(x + ux * 3 - nx * 0.4).toFixed(2)} ${(y + uy * 3 - ny * 0.4).toFixed(2)} L${(x + ux * (len - 6) - nx * 0.4).toFixed(2)} ${(y + uy * (len - 6) - ny * 0.4).toFixed(2)}`, '#f8e3a2', 0.8, 'h')}
      </g>
    )
  }
  const rims = FRY.map(([x, y, a, len]) => {
    const ux = Math.cos(a), uy = Math.sin(a), nx = -uy * 2.2, ny = ux * 2.2, ex = x + ux * len, ey = y + uy * len
    return `M${(x - nx).toFixed(2)} ${(y - ny).toFixed(2)} L${(ex - nx).toFixed(2)} ${(ey - ny).toFixed(2)} L${(ex + nx * 1.7).toFixed(2)} ${(ey + ny * 1.7).toFixed(2)} L${(x + nx * 1.7).toFixed(2)} ${(y + ny * 1.7).toFixed(2)} Z`
  })
  return <g><Rim ds={rims} />{FRY.map(fry)}</g>
}
/**
 * Tempura's makings (item 1290): a shiso leaf, a round of sweet potato and a prawn, peeled and straightened, its tail on; printed flat,
 * inked, on their rim of paper: the leaf green with its veins and toothed edge, the potato yellow in its purple skin, the prawn pale pink
 * banded, its tail red
 */
function TempuraArt({ c }: { c: Ctx }) {
  // (the shiso leaf: an oval to a point, its edge toothed)
  const n = 22
  const leafPts = Array.from({ length: n * 2 }, (_, i) => {
    const t = (i % n) / n, up = i < n, s = up ? t : 1 - t
    const x = 10 + s * 44, w = Math.sin(Math.PI * Math.pow(s, 0.8)) * 15 * (1 - 0.15 * s), tooth = i % 2 ? 1.4 : 0
    return [x, 62 + (up ? -1 : 1) * (w + tooth * (w > 3 ? 1 : 0)) - 3 * s]
  })
  const leaf = `M${leafPts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L')} Z`
  const potatoTop = ell(57, 67.6, 14, 9.4)
  const potatoSide = 'M43 67.6 L43 71.6 A14 9.4 0 0 0 71 71.6 L71 67.6 Z'
  const prawn = 'M60 58 C72 55 86 53.4 100 54.4 C103 54.6 104.6 56.4 104 58.6 C103.2 61.4 100.6 62.6 97.4 62.6 C84 62.2 72 63 61.6 64.8 C58.6 65.2 56.8 63.6 57.2 61.2 C57.4 59.4 58.4 58.4 60 58 Z'
  const tail = 'M103.4 55.6 C107.6 52.4 112.4 50.2 117.4 49.6 C115.8 53.4 115.6 57.6 117 61.6 C112.6 61.4 107.8 60.6 103.6 59.6 Z'
  const id = `${c.u}tp${c.n++}`
  return (
    <g>
      <Rim ds={[leaf, potatoSide, potatoTop, prawn, tail]} />
      <path d={leaf} fill="#5f9c4d" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      {line('M11 62 C24 60 40 58 54 59', '#3f7135', 0.9, 'mid')}
      {[0, 1, 2, 3, 4].map((k) => line(`M${16 + k * 7.4} ${61.2 - k * 0.4} l4.6 -6.4 M${16 + k * 7.4} ${61.2 - k * 0.4} l4.4 5.6`, '#3f7135', 0.6, `v${k}`))}
      <path d={potatoSide} fill="#6f3462" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d={potatoTop} fill="#7b3d6b" stroke={PI} strokeWidth={FW} />
      <path d={ell(57, 67.6, 12, 7.8)} fill="#f2c85c" />
      {strew(48, 62, 66, 73, 2.6, 4).filter(([x, y]) => ((x - 57) / 11) ** 2 + ((y - 67.6) / 7) ** 2 < 1).map(([x, y], i) => <circle key={`p${i}`} cx={x} cy={y} r={0.45} fill="#dba63d" />)}
      <path d={tail} fill="#e05a3c" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      {line('M104 57.6 L116 52.4 M104 57.8 L116 59.4', '#a83a26', 0.6, 'tr')}
      <defs><clipPath id={id}><path d={prawn} /></clipPath></defs>
      <path d={prawn} fill="#f5d7cb" />
      <g clipPath={`url(#${id})`}>
        <path d="M56 57.6 C72 54.4 88 53 106 54 L106 57.4 C88 56.6 72 58 56 61 Z" fill="#f2a990" />
        {[0, 1, 2, 3, 4, 5].map((k) => line(`M${66 + k * 6.4} ${56.6 - k * 0.3} q1.6 3.4 0.4 7`, '#e5806a', 0.8, `s${k}`))}
      </g>
      <path d={prawn} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
    </g>
  )
}
/** (items 1284, 1286, 1290) the freezer's foods, each printed on its own */
const PRINTS: Record<string, (p: { c: Ctx }) => ReactNode> = {
  ExtraFish: AyuArt, Saury: SauryArt, Mackerel: MackerelArt, Aji: AjiArt, Iwashi: IwashiArt, Shishamo: ShishamoArt, Hokke: HokkeArt,
  Nodoguro: NodoguroArt, Salmon: SalmonArt, Buri: BuriArt, Gindara: GindaraArt, ShrimpSkewer: ShrimpArt, Squid: SquidArt, Scallop: ScallopArt,
  Fries: FriesArt, Tempura: TempuraArt,
}
/** what each food looks like (null: not drawn) */
function draw(id: string, c: Ctx): ReactNode {
  const Print = PRINTS[id]
  if (Print) return <Print c={c} />
  switch (id) {
    case 'Yakitori': case 'PorkBelly': case 'BloodCake': {
      const piece = id === 'Yakitori' ? '#e8a05a' : id === 'PorkBelly' ? '#f2b8a2' : '#4a2a2e'
      return <g>
        <Stick x1={10} y1={98} x2={118} y2={34} />
        {[[30, 86], [56, 71], [82, 56]].map(([x, y], k) => (
          <g key={k}>
            {id === 'Yakitori' && k === 1
              ? <Blob c={c} k="#f2f2d8" d={rrect(x - 8, y - 13, 16, 26, 7)} tf={`rotate(-30 ${x} ${y})`} />
              : <Blob c={c} k={piece} d={rrect(x - 12, y - 13, 24, 26, 9)} tf={`rotate(-30 ${x} ${y})`} />}
            {id === 'PorkBelly' && line(`M${x - 10} ${y + 2} q10 -6 20 -12`, '#ffffff', 2.6)}
            {id === 'BloodCake' && [0, 1, 2].map((j) => <circle key={j} cx={x - 5 + j * 5} cy={y - 4 + (j % 2) * 6} r="1.4" fill="#f6f0e8" opacity="0.7" />)}
          </g>
        ))}
        {id === 'Yakitori' && <path d="M53 58 q4 -6 8 -4" fill="none" stroke="#7fb24a" strokeWidth="3" strokeLinecap="round" />}
        <Gleam x={76} y={48} rx={4} ry={2} />
      </g>
    }
    case 'Sausage': return <g>
      {/* (its casing twisted off at both ends) */}
      <Blob c={c} k="#b8442e" d={ell(18, 68, 5, 4)} sw={2.4} />
      <Blob c={c} k="#b8442e" d={ell(112, 70, 5, 4)} sw={2.4} />
      <Blob c={c} k="#c9573e" d="M22 70 C20 56 36 48 64 50 C92 52 110 56 108 70 C106 82 90 88 64 86 C36 84 24 82 22 70 Z" />
      {[44, 64, 84].map((x) => line(`M${x - 4} 54 l8 6`, '#8a2f20', 2.2, x))}
      <Gleam x={42} y={56} rx={10} ry={3} rot={-6} />
    </g>
    case 'GrilledCorn': return <g>
      <Blob c={c} k="#8cbf4e" d="M18 76 C30 58 54 50 70 54 L50 92 C36 92 22 88 18 76 Z" sw={2.8} />
      <Blob c={c} k="#f4c844" d="M30 64 C40 40 76 30 100 40 C116 48 114 70 98 82 C78 96 44 96 34 86 C26 80 26 72 30 64 Z" />
      {[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4, 5].map((k) => <ellipse key={`${r}${k}`} cx={44 + k * 11 - r * 1.5} cy={48 + r * 9} rx="3.6" ry="3" fill="#fbe08a" stroke="#d9a53a" strokeWidth="1" />))}
      <Blob c={c} k="#9ccc5a" d="M24 82 C38 86 58 88 76 94 C58 100 34 98 24 82 Z" sw={2.8} />
      <Gleam x={60} y={44} rx={10} ry={3} rot={-14} />
    </g>
    case 'GrilledShiitake': return <g>
      <Blob c={c} k="#efe1c6" d={rrect(54, 64, 20, 34, 8)} />
      <Blob c={c} k="#9a6a44" d="M18 66 C18 38 42 24 64 24 C86 24 110 38 110 66 C98 74 30 74 18 66 Z" />
      {line('M46 40 L82 56 M82 40 L46 56', '#f4e6cc', 3.4)}
      <Gleam x={42} y={38} rx={9} ry={3.4} rot={-24} />
    </g>
    case 'KingOyster': return <g>
      <Blob c={c} k="#f3ead8" d="M44 46 C44 70 40 96 48 106 C58 112 74 112 82 104 C90 94 84 70 84 46 Z" />
      <Blob c={c} k="#b48a5e" d="M30 50 C30 30 46 20 64 20 C82 20 98 30 98 50 C86 56 42 56 30 50 Z" />
      <Gleam x={46} y={32} rx={8} ry={3} rot={-20} />
    </g>
    case 'Shishito': return <g>
      <Blob c={c} k="#5aa040" d="M20 62 C30 48 64 46 92 50 C104 52 110 58 108 64 C104 72 76 80 50 80 C32 80 16 74 20 62 Z" />
      <path d="M106 58 C112 52 116 46 118 40" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M106 58 C112 52 116 46 118 40" fill="none" stroke="#6aa848" strokeWidth="3" strokeLinecap="round" />
      <Gleam x={46} y={56} rx={10} ry={3} rot={-6} />
    </g>
    case 'Okra': return <g>
      <Blob c={c} k="#6cae4a" d="M22 64 C34 50 70 44 98 52 L108 60 L98 70 C72 80 34 78 22 64 Z" />
      {line('M36 58 L98 56 M36 70 L96 64', '#4a8a30', 2)}
      <Blob c={c} k="#8cc05e" d={rrect(100, 52, 14, 18, 5)} sw={2.8} />
      <Gleam x={46} y={56} rx={9} ry={2.4} rot={-6} />
    </g>
    case 'Asparagus': return <g>
      {[0, 1, 2].map((k) => (
        <g key={k} transform={`rotate(${-18 + k * 4} 64 64)`}>
          <Blob c={c} k="#7cb84e" d={rrect(14, 52 + k * 12, 92, 10, 5)} sw={2.8} />
          <Blob c={c} k="#5e9a3a" d={`M100 ${52 + k * 12} C110 ${50 + k * 12} 116 ${55 + k * 12} 116 ${57 + k * 12} C116 ${59 + k * 12} 110 ${64 + k * 12} 100 ${62 + k * 12} Z`} sw={2.8} />
          {[34, 56, 78].map((x) => line(`M${x} ${55 + k * 12} l4 2`, '#4a7e2c', 1.6, x))}
        </g>
      ))}
    </g>
    case 'Potato': return <g>
      <Blob c={c} k="#d9b47a" d="M22 66 C20 44 42 34 66 36 C92 38 110 50 108 70 C106 88 84 96 62 94 C38 92 24 84 22 66 Z" />
      {[[40, 50], [86, 52], [92, 78], [36, 80]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="2.6" ry="1.6" fill="#9a7444" />)}
      <Gleam x={44} y={46} rx={9} ry={3.4} rot={-18} />
    </g>
    case 'SweetPotato': return <g>
      <Blob c={c} k="#b03e5e" d="M14 70 C24 52 50 44 72 44 C96 44 114 56 116 66 C110 78 92 88 66 88 C42 88 24 82 14 70 Z" />
      {line('M30 62 q8 4 14 2 M78 54 q8 4 14 2 M84 80 q6 -3 12 -2', '#7e2440', 1.8)}
      <Gleam x={48} y={56} rx={10} ry={3} rot={-10} />
    </g>
    case 'Onion': return <g>
      <Blob c={c} k="#e0a050" d="M64 24 C70 34 98 44 100 70 C102 92 84 102 64 102 C44 102 26 92 28 70 C30 44 58 34 64 24 Z" />
      {line('M64 30 C56 50 52 76 56 100 M64 30 C72 50 76 76 72 100', '#b8762e', 1.8)}
      <path d="M64 24 L62 14 M64 24 L68 15" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <Gleam x={46} y={58} rx={4} ry={9} rot={18} />
    </g>
    case 'Negi': return <g transform="rotate(-20 64 64)">
      <Blob c={c} k="#f6f6e6" d={rrect(14, 54, 66, 20, 9)} />
      <Blob c={c} k="#8ccf5c" d="M76 54 C92 46 108 46 118 50 L118 58 C108 56 96 58 84 64 L84 74 C96 70 108 72 118 76 L116 82 C102 80 90 80 76 74 Z" sw={2.8} />
      {line('M20 58 v12', '#cfd4b4', 1.6)}
      <Gleam x={30} y={58} rx={8} ry={2.4} rot={0} />
    </g>
    case 'Carrot': return <g>
      <Blob c={c} k="#5ea83c" d="M88 34 C92 22 100 16 106 14 C104 22 100 30 94 38 Z" sw={2.6} />
      <Blob c={c} k="#5ea83c" d="M92 38 C102 30 114 28 120 30 C114 36 104 40 96 42 Z" sw={2.6} />
      <Blob c={c} k="#f08a2c" d="M16 104 C30 86 66 54 86 36 C94 32 100 38 98 46 C80 66 46 96 22 108 C18 110 14 108 16 104 Z" />
      {line('M46 76 l6 5 M62 62 l6 5 M74 50 l5 4', '#c4641a', 2)}
      <Gleam x={78} y={44} rx={6} ry={2} rot={-40} />
    </g>
    case 'Gobo': return <g transform="rotate(-24 64 64)">
      {[0, 1].map((k) => <Blob key={k} c={c} k="#8a6a48" d={rrect(10, 52 + k * 16, 108, 13, 6)} sw={2.8} />)}
      {[30, 54, 78, 98].map((x) => line(`M${x} 55 v8 M${x + 6} 71 v8`, '#5e4428', 1.6, x))}
    </g>
    case 'Daikon': return <g>
      <Blob c={c} k="#7ab84c" d="M52 30 C46 18 50 10 58 8 C60 18 62 24 64 30 Z" sw={2.6} />
      <Blob c={c} k="#7ab84c" d="M64 30 C66 18 74 10 82 12 C80 20 74 26 70 32 Z" sw={2.6} />
      <Blob c={c} k="#f6f4ea" d="M44 34 C56 28 76 28 86 34 C90 56 86 84 70 104 C66 110 60 110 56 104 C42 84 40 56 44 34 Z" />
      <Gleam x={52} y={50} rx={3.6} ry={10} rot={6} />
    </g>
    // ---- the summer vegetables (the owner's, 2026-11-12)
    case 'Tomato': return <g>
      <Blob c={c} k="#ec3a2c" d="M24 64 C24 42 42 32 64 32 C86 32 104 42 104 64 C104 88 86 100 64 100 C42 100 24 88 24 64 Z" />
      <Blob c={c} k="#5ea83c" d="M64 30 L56 40 L64 38 L70 44 L72 36 L82 36 L72 30 L74 22 L66 28 L58 22 Z" sw={2.4} />
      <Gleam x={44} y={48} rx={9} ry={4} rot={-30} />
    </g>
    case 'Cucumber': return <g transform="rotate(-18 64 64)">
      <Blob c={c} k="#3f8a34" d="M14 66 C14 54 30 50 64 50 C98 50 114 54 114 66 C114 78 98 82 64 82 C30 82 14 78 14 66 Z" />
      {[[30, 58], [52, 56], [76, 57], [98, 60], [40, 74], [66, 76], [90, 72]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="#cfe6a8" />)}
      <path d="M112 64 l6 -3" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <Gleam x={40} y={56} rx={12} ry={2.6} rot={0} />
    </g>
    case 'Eggplant': return <g>
      <Blob c={c} k="#5a2a6e" d="M34 42 C44 30 62 34 74 48 C88 60 106 70 106 88 C106 102 92 108 78 104 C62 100 48 84 40 68 C34 58 30 48 34 42 Z" />
      <Blob c={c} k="#3e7a34" d="M28 36 C34 28 46 28 52 34 C48 40 44 46 38 50 C34 46 30 42 28 36 Z" sw={2.6} />
      <path d="M32 34 L22 24" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M32 34 L22 24" stroke="#3e7a34" strokeWidth="2.4" strokeLinecap="round" />
      <Gleam x={60} y={52} rx={10} ry={3.6} rot={36} />
    </g>
    case 'Piman': return <g>
      <Blob c={c} k="#2f8a26" d="M30 44 C38 32 54 34 64 38 C74 34 90 32 98 44 C106 58 100 84 88 96 C80 102 72 98 64 94 C56 98 48 102 40 96 C28 84 22 58 30 44 Z" />
      {line('M64 40 C60 60 60 80 64 94', '#1f6a18', 2)}
      <Blob c={c} k="#5ea83c" d={rrect(58, 26, 12, 14, 4)} sw={2.6} />
      <Gleam x={44} y={52} rx={4} ry={10} rot={14} />
    </g>
    case 'Paprika': return <g>
      {([['#f2b414', 40, 66], ['#e23a22', 84, 62]] as [string, number, number][]).map(([k, x, y], j) => (
        <g key={j}>
          <Blob c={c} k={k} d={`M${x - 24} ${y - 16} C${x - 16} ${y - 28} ${x} ${y - 26} ${x} ${y - 24} C${x} ${y - 26} ${x + 16} ${y - 28} ${x + 24} ${y - 16} C${x + 30} ${y} ${x + 24} ${y + 28} ${x} ${y + 30} C${x - 24} ${y + 28} ${x - 30} ${y} ${x - 24} ${y - 16} Z`} />
          <Blob c={c} k="#5ea83c" d={rrect(x - 5, y - 34, 10, 12, 3)} sw={2.4} />
          <Gleam x={x - 12} y={y - 10} rx={3.4} ry={8} rot={14} />
        </g>
      ))}
    </g>
    case 'Onigiri': return <g>
      <Blob c={c} k="#fffdf6" d="M64 20 C76 20 106 70 104 88 C102 102 26 102 24 88 C22 70 52 20 64 20 Z" />
      <path d="M38 74 H90 L94 100 Q64 104 34 100 Z" fill="#26342c" stroke={INK} strokeWidth={LINE} strokeLinejoin="round" />
      {line('M50 76 v24 M64 76 v26 M78 76 v24', '#3c5044', 1.6)}
      <Gleam x={48} y={42} rx={8} ry={3} rot={-50} />
    </g>
    case 'NetMochi': return <g>
      {[[44, 70], [84, 66]].map(([x, y], k) => (
        <g key={k}>
          <Blob c={c} k="#fbf6ea" d={`M${x - 20} ${y + 10} C${x - 22} ${y - 8} ${x - 8} ${y - 22} ${x + 4} ${y - 18} C${x + 16} ${y - 14} ${x + 22} ${y} ${x + 20} ${y + 12} C${x + 10} ${y + 18} ${x - 10} ${y + 18} ${x - 20} ${y + 10} Z`} />
          <ellipse cx={x + 4} cy={y + 10} rx="10" ry="3" fill="#e7b76a" opacity="0.6" />
        </g>
      ))}
      <Gleam x={36} y={56} rx={6} ry={2.6} />
    </g>
    case 'MisoSoup': return <g>
      <Blob c={c} k="#b02a20" d="M18 56 H110 C110 80 92 100 64 100 C36 100 18 80 18 56 Z" />
      <Blob c={c} k="#d8a35a" d={ell(64, 56, 46, 12)} />
      {[[48, 54], [70, 58], [80, 52]].map(([x, y]) => <rect key={`${x}${y}`} x={x - 4} y={y - 3} width="8" height="6" rx="1.6" fill="#fffaf0" stroke={INK} strokeWidth="1.4" />)}
      {[[56, 58], [92, 56]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill="#5ea83c" stroke={INK} strokeWidth="1.2" />)}
      {line('M44 40 q-6 -10 0 -18 M64 38 q-6 -10 0 -18 M84 40 q-6 -10 0 -18', '#c8c0b4', 2.4)}
      <Gleam x={34} y={70} rx={4} ry={8} rot={20} />
    </g>
    case 'Sake': return <g>
      <Blob c={c} k="#dfece6" d="M54 14 H74 V30 C74 40 92 46 92 62 V104 C92 110 88 112 84 112 H44 C40 112 36 110 36 104 V62 C36 46 54 40 54 30 Z" />
      <Blob c={c} k="#c8342a" d={rrect(52, 10, 24, 10, 3)} sw={2.6} />
      <Blob c={c} k="#fbf5e6" d={rrect(42, 62, 44, 34, 4)} sw={2.6} />
      <text x="64" y="86" textAnchor="middle" fontSize="20" fontWeight="700" fill="#2a2a2a" fontFamily="serif">酒</text>
      <Gleam x={46} y={54} rx={2.6} ry={10} rot={0} o={0.75} />
    </g>
    case 'Nori': return <g>
      <Blob c={c} k="#2c3a30" d={rrect(22, 30, 84, 68, 6)} />
      {[0, 1, 2, 3, 4].map((k) => line(`M${30 + k * 16} 34 v60`, '#3e5244', 1.4, k))}
      <Gleam x={36} y={40} rx={10} ry={2.6} rot={0} o={0.35} />
    </g>
    case 'Egg': return <g>
      {/* (two eggs: a brown one lying behind, a white one standing before it) */}
      <Blob c={c} k="#e8c39a" d="M58 86 C58 66 74 54 92 56 C110 58 116 74 112 88 C108 102 92 106 78 104 C64 102 58 96 58 86 Z" />
      <Blob c={c} k="#f8f1e4" d="M50 28 C66 28 78 52 78 74 C78 94 66 106 50 106 C34 106 22 94 22 74 C22 52 34 28 50 28 Z" />
      <Gleam x={40} y={52} rx={5} ry={11} rot={-14} o={0.8} />
      <Gleam x={96} y={68} rx={7} ry={3} rot={-20} o={0.55} />
    </g>
    case 'FryOil': return <g>
      {/* (a bottle of frying oil: golden, its red cap, a label with 油 on it) */}
      <Blob c={c} k="#eab33e" d="M54 26 H74 V36 C74 42 88 48 88 60 V104 C88 110 84 112 80 112 H48 C44 112 40 110 40 104 V60 C40 48 54 42 54 36 Z" />
      <Blob c={c} k="#c8342a" d={rrect(52, 14, 24, 14, 3)} sw={2.6} />
      <Blob c={c} k="#fbf5e6" d={rrect(46, 66, 36, 30, 4)} sw={2.6} />
      <text x="64" y="88" textAnchor="middle" fontSize="20" fontWeight="700" fill="#2a2a2a" fontFamily="serif">油</text>
      <Gleam x={48} y={56} rx={2.6} ry={10} rot={0} o={0.75} />
    </g>
    case 'RiceBag': return <g>
      <Blob c={c} k="#f2ead6" d="M28 30 C40 24 88 24 100 30 L104 102 C90 108 38 108 24 102 Z" />
      <path d="M28 30 C40 36 88 36 100 30" fill="none" stroke={INK} strokeWidth="2.4" />
      <text x="64" y="76" textAnchor="middle" fontSize="28" fontWeight="700" fill="#2a2a2a" fontFamily="serif">米</text>
      <circle cx="88" cy="90" r="6" fill="#d04558" />
      <Gleam x={38} y={48} rx={3} ry={10} rot={4} o={0.7} />
    </g>
    default: return null
  }
}
/** the foods there's a cute picture of */
export const CUTE_IDS = new Set(['ExtraFish', 'Saury', 'Mackerel', 'Aji', 'Iwashi', 'Shishamo', 'Hokke', 'Nodoguro', 'Salmon', 'Buri', 'Gindara',
  'ShrimpSkewer', 'Squid', 'Scallop', 'Fries', 'Tempura', 'Yakitori', 'PorkBelly', 'BloodCake', 'Sausage', 'GrilledCorn', 'GrilledShiitake', 'KingOyster', 'Shishito',
  'Okra', 'Asparagus', 'Potato', 'SweetPotato', 'Onion', 'Negi', 'Carrot', 'Gobo', 'Daikon', 'Tomato', 'Cucumber', 'Eggplant', 'Piman', 'Paprika',
  'Onigiri', 'NetMochi', 'MisoSoup', 'Sake', 'Nori', 'RiceBag', 'Egg', 'FryOil'])
/** (item 1286) the waters each fish is from, its card's band showing them (the owner's: 「背景不為白，可以給不同的背景樣式，為三種: 深海、淡水、
 * 養殖魚類」): the sea's fish the deep sea's (「深海魚」 as they're sold here; the nodoguro and the black cod from deep down indeed), the ayu a
 * river's, the salmon and the yellowtail farmed (most of both on the market are); since item 1290 the seafood too (the squid the sea's, the
 * shrimp and the scallops farmed, as most are) and the made things on a cutting board (the frozen fries, tempura's makings); drawn in
 * src/styles/hud.css */
export const HABITAT: Record<string, 'deep' | 'fresh' | 'farmed' | 'board'> = { ExtraFish: 'fresh', Saury: 'deep', Mackerel: 'deep', Aji: 'deep',
  Iwashi: 'deep', Shishamo: 'deep', Hokke: 'deep', Nodoguro: 'deep', Gindara: 'deep', Salmon: 'farmed', Buri: 'farmed', Squid: 'deep',
  ShrimpSkewer: 'farmed', Scallop: 'farmed', Fries: 'board', Tempura: 'board' }
/** (items 1286, 1290) the foods printed, and the view of them on a card's band (long and the band wide: each filling it) */
export const PRINTED = new Set(Object.keys(PRINTS))
export const PRINT_VIEW = '3 31 122 60'
/** a food's cute picture, on the 128 square (`u`: the ids of its gradients, unique to this picture) */
export function CuteFood({ id, u }: { id: string; u: string }) {
  return <g>{draw(id, { u, n: 0 })}</g>
}
