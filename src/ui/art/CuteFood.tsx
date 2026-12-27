/*
 * The pantry's pictures of the foods (the owner's, 2026-11-12: cute and neat, cartoon; none with a face: food doesn't grow eyes because
 * it's cute). Drawn in colour, each form inked and lit softly (item 453), until the owner's two pictures of fish (a fish guide's lines, a
 * print's colours) set the way they're all drawn now: the ayu, the saury and the mackerel first (items 1284, 1286), the rest of the freezer
 * (item 1290), then the fridge and the larder (item 1305, the owner's 「冷凍櫃做完後，其它也跟上」): each on its own, by hand, in the same
 * slate ink, a few flat colours, a rim of paper round it; on its card's ground (`HABITAT`): the waters it's from, the field, the soil or
 * the forest floor it grows in, a paddy, or a cutting board. Drawn on a 128 square, the food across the middle of it (x 6 to 118, y 34 to
 * 88), as long as a card's band: see `PFin` and on.
 */
import type { ReactNode } from 'react'

/** an ellipse as a path */
const ell = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`

type Ctx = { u: string; n: number }
/** a line drawn, in a colour and a width */
const line = (d: string, color: string, w: number, key?: string | number) => <path key={key} d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />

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
 * The salmon (item 1361, the owner's 「這要畫原本魚的樣子，不是肉塊」: a fillet till then, item 1290): long and strong, its head pointed, its
 * back rising gently to the dorsal at its middle, the little adipose fin before the tail, a shallow fork. A steel blue back printed with a
 * fine net and strewn with black crosses (its spots, on the gill cover too, and a few on the dorsal), a blush of pink along its silver
 * flank, a white belly strewn with dots; its fins grey striped slate
 */
function SalmonArt({ c }: { c: Ctx }) {
  const BACK = '#5b7787', NET = '#6e8b9a', BAND = '#ecc2ba', BELLY = '#f1f3f2', DOTS = '#d2d9dc', SPOT = '#26303a', FIN = '#a9b4ba', RAY = '#64717a'
  const top = 'M9 64.6 C10.4 61.2 15.2 57.4 22.6 55.2 C30 53.2 40 52.4 50 52.6 C62 52.8 74 55 85 58.2 C89.6 59.6 93.8 60.6 97.8 61.2'
  const bottom = 'M97.8 67 C93.8 67.6 89.6 68.6 85 69.8 C74 72.8 62 75 50 75.2 C40 75.2 31 74 24 72 C17 70 11.8 67.4 9 65'
  const tail = 'M96.2 61.2 C101.4 59.2 107.6 55.4 115.2 50.6 C113.8 55.6 111.6 60 108.8 64 C111.6 68 113.8 72.4 115.2 77.4 C107.6 72.6 101.4 69 96.2 67 Z'
  const dorsal = 'M43.4 53 C44.6 49.4 46.8 46.4 49.8 44.8 C53.4 46.8 56.6 49.8 59.2 53.6 Z'
  const adipose = 'M80.6 57.6 C82 55 84.4 54 86.6 54.8 C86.4 56.4 85.8 57.8 85 59 Z'
  const anal = 'M70.4 73.4 C71.6 76.4 73.6 78.4 76.4 79.2 C78.4 77 79.8 74.4 80.8 71.4 Z'
  const pelvic = 'M48.6 75 C50 77.8 52 79.6 54.8 80.4 C54.4 78.6 54.2 76.8 54.6 75 Z'
  const pectoral = 'M28.8 67 C33.4 65.2 39.4 65.4 43.8 67.4 C39.4 69.6 33.4 70.6 29 70 Z'
  const split = 'M8 63.8 C22 62.2 38 61.8 54 62.2 C70 62.6 86 63 100 63.6'
  // (its spots: little crosses over the back, from the gill cover to the tail's root)
  const cross = (x: number, y: number, r: number, key: string) => <path key={key} d={`M${(x - r).toFixed(2)} ${(y - r).toFixed(2)}l${2 * r} ${2 * r}M${(x + r).toFixed(2)} ${(y - r).toFixed(2)}l${-2 * r} ${2 * r}`}
    stroke={SPOT} strokeWidth={0.62} strokeLinecap="round" />
  return (
    <g>
      <Rim ds={[tail, dorsal, adipose, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(97.4, 64, 121, 47, 121, 81, 9)} />
      <PFin c={c} d={dorsal} fill={FIN} ray={RAY} rays={combRays([44.2, 53.4], [58.6, 53.8], [47.6, 42.6], [62, 50.8], 8)} sw={1} />
      {[[49.6, 49.4], [53.4, 50.6], [51.2, 47.4]].map(([x, y], i) => cross(x, y, 0.6, `d${i}`))}
      <PFin c={c} d={adipose} fill={FIN} ray={RAY} rays={[]} sw={0.9} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([71, 73.4], [80.2, 71.8], [74.4, 81.6], [83, 73], 5)} sw={1} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([49.4, 75.4], [54, 75.4], [52.6, 82.2], [55.6, 82.2], 3)} sw={0.9} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(20, 64, 96, 75, 2.6, 23).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.4} fill={DOTS} />)}
        onBack={<>
          <path d={netLines(8, 50, 100, 66, 2.8, 1.5)} stroke={NET} strokeWidth={0.42} fill="none" />
          {strew(23, 53.4, 95, 61.4, 4.4, 31).map(([x, y], i) => cross(x, y, 0.62, `x${i}`))}
        </>}
        over={<>
          <path d={split} transform="translate(0 1.6)" fill="none" stroke={BAND} strokeWidth={3} />
          {dotted('M30 61.6 C50 60.8 74 61.4 98 63', '#dde3e6', 0.7, 1.9)}
        </>} />
      {line('M28.2 55.4 C32.4 59.4 32.8 67 28.4 72', PI, FW, 'gill')}
      {line('M9.4 65.2 C12.8 66 17.2 66.2 21.4 65.4', PI, 0.9, 'mo')}
      <PEye x={19.8} y={61.2} r={2.5} ring="#e6ebe8" />
      <PFin c={c} d={pectoral} fill="#b8c2c7" ray={RAY} rays={fanRays(29.2, 68.4, 43.8, 67, 41.6, 69.8, 4)} sw={1} />
    </g>
  )
}
/**
 * The yellowtail (item 1361: a fillet till then, item 1290): a torpedo, its snout pointed, its head small, deepest a third of the way along
 * and slim at the tail's root; a low spiny first dorsal and a long second one, its front lobe raised; its tail deeply forked. Blue over
 * silver: the back printed with a fine net, the belly strewn with dots, and the yellow stripe from snout to tail through the eye; its fins
 * a dusky yellow, the tail a bright one, striped ochre
 */
function BuriArt({ c }: { c: Ctx }) {
  const BACK = '#2e5878', NET = '#3f6d8e', BAND = '#eec53e', BELLY = '#eef1f0', DOTS = '#d2d9de', FIN = '#cdb956', TAIL = '#e9c43a', RAY = '#8c7a2c'
  const top = 'M8 64.2 C9.6 60.6 14.6 56.8 22.4 54.6 C30.6 52.4 41 51.6 51 51.8 C64 52.2 77 55 88 58.8 C92 60.2 95.6 61.2 98.6 61.8'
  const bottom = 'M98.6 66.4 C95.6 67 92 68 88 69.6 C77 73.6 64 76.4 51 76.8 C41 77 31 76 23 73.8 C15 71.6 10 68.2 8 64.6'
  const tail = 'M97 61.4 C102.6 58.8 109.4 54 118.4 46.8 C116.6 53.6 113 59.2 109 64 C113 68.8 116.6 74.4 118.4 81.2 C109.4 74 102.6 69.2 97 66.8 Z'
  const dorsal1 = 'M34.4 52.8 C35.4 50.4 37.2 49 39.4 48.8 C41.4 49.8 43 51.2 44.2 52.6 Z'
  const dorsal2 = 'M47.2 52.2 C48.6 48 50.8 45.6 53.6 45 C56 46.8 57.8 48.8 59.6 50.6 C66 50.4 73 52 80.6 55.4 L80.2 57.2 Z'
  const anal = 'M61.6 76.2 C63 79.4 65 81.2 67.6 81.8 C69.6 79.8 72.2 78.2 74.8 76.8 C76.8 75.8 78.8 74.8 80.6 73.4 L80.2 72.4 Z'
  const pelvic = 'M36.4 76.4 C38 79.4 40.2 81.2 43 81.8 C42.4 80 42.2 78.2 42.6 76.6 Z'
  const pectoral = 'M30.2 63.6 C34.4 62 39.8 62.2 43.8 64 C39.8 65.6 34.4 66.4 30.4 66 Z'
  const split = 'M7 63.6 C22 61.8 40 61.2 56 61.6 C72 62 88 62.6 101 63.4'
  return (
    <g>
      <Rim ds={[tail, dorsal1, dorsal2, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={TAIL} ray={RAY} rays={fanRays(98.4, 64, 124, 44, 124, 84, 10)} />
      <PFin c={c} d={dorsal1} fill={FIN} ray={RAY} rays={combRays([35.2, 53], [43.6, 52.6], [37.4, 47.4], [44.8, 50.4], 4)} sw={1} />
      <PFin c={c} d={dorsal2} fill={FIN} ray={RAY} rays={combRays([48, 52.6], [80, 56.8], [52, 43.6], [82, 54.4], 16)} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([62.4, 76.4], [80, 73.2], [66.4, 83.2], [82.4, 74.2], 9)} sw={1} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([37.2, 76.8], [42.4, 76.8], [40.6, 83], [43.8, 83], 2)} sw={0.9} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(20, 64, 96, 76, 2.6, 29).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.4} fill={DOTS} />)}
        onBack={<path d={netLines(8, 48, 102, 66, 2.8, 1.5)} stroke={NET} strokeWidth={0.45} fill="none" />}
        over={<>
          <path d={split} transform="translate(0 0.4)" fill="none" stroke={BAND} strokeWidth={2.8} />
          {dotted('M30 56.8 C50 54.8 74 56.4 99 61.2', '#7fa3bf', 0.7, 1.9)}
        </>} />
      {line('M28.2 55 C32.4 59 32.8 66.8 28.4 72.4', PI, FW, 'gill')}
      {line('M8.4 64.8 C11.6 65.6 15.4 65.8 18.8 65.2', PI, 0.9, 'mo')}
      <PEye x={19.2} y={60.6} r={2.5} ring="#e3e7e5" />
      <PFin c={c} d={pectoral} fill="#d9c768" ray={RAY} rays={fanRays(30.6, 64.8, 43.8, 63.4, 41.8, 65.8, 4)} sw={1} />
    </g>
  )
}
/**
 * The black cod (sablefish, item 1361: a fillet till then, item 1290): long and even, its head a blunt cone; two dorsals well apart, a low
 * spiny one a third of the way along and a soft one over the anal, its tail barely forked. A slate black back printed with a fine net, a
 * paler grey flank and belly strewn with dots; its fins dark, striped grey
 */
function GindaraArt({ c }: { c: Ctx }) {
  const BACK = '#3b404a', NET = '#4c535e', BAND = '#8d949d', BELLY = '#c9cdd2', DOTS = '#b2b8be', FIN = '#454b55', RAY = '#737b86'
  const top = 'M9 64.8 C10.6 61.6 15 58.4 22 56.6 C29 55 38 54.4 48 54.4 C62 54.6 76 56.4 88 59.4 C92 60.4 95.4 61.2 98.6 61.8'
  const bottom = 'M98.6 66.8 C95.4 67.4 92 68.2 88 69.4 C76 72.6 62 74.6 48 74.8 C38 74.8 29 73.8 22 72 C15 70.2 10.6 67.8 9 65.2'
  const tail = 'M97 61.4 C102 59.8 108 57 115.6 53.4 C114.6 57.4 113.6 60.8 113 64.4 C113.6 68 114.6 71.4 115.6 75.4 C108 71.8 102 69 97 67.4 Z'
  const dorsal1 = 'M33.6 55.6 C35 52 37.6 49.8 41 49.4 C44.6 50.2 48 52.2 51 54.8 Z'
  const dorsal2 = 'M64 55.6 C65.4 52.2 67.8 50.2 70.8 50 C74 51.2 77 53.4 79.8 56.8 Z'
  const anal = 'M63.6 74.4 C65 77.4 67.4 79.4 70.6 79.8 C73.6 78.4 76.6 75.8 79.2 72.6 Z'
  const pelvic = 'M35.4 73.6 C37 76.4 39.2 78.2 42 78.8 C41.4 77 41.2 75.2 41.6 73.8 Z'
  const pectoral = 'M28.4 64.2 C33.4 62.2 40.2 62.4 45.2 64.8 C40.2 67.2 33.4 68.2 28.6 67.6 Z'
  const split = 'M8 64.2 C22 62.8 38 62.4 54 62.8 C70 63.2 86 63.6 100 64'
  return (
    <g>
      <Rim ds={[tail, dorsal1, dorsal2, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(98.4, 64.4, 120, 50, 120, 79, 9)} />
      <PFin c={c} d={dorsal1} fill={FIN} ray={RAY} rays={combRays([34.4, 55.8], [50.4, 55], [37.4, 48], [53.6, 53.6], 7)} sw={1} />
      <PFin c={c} d={dorsal2} fill={FIN} ray={RAY} rays={combRays([64.8, 55.8], [79.2, 57], [68.4, 48.8], [82.4, 55.4], 6)} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([64.4, 74.4], [78.6, 72.4], [68, 81.6], [82, 73.6], 6)} sw={1} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([36.2, 74], [41.4, 74.2], [39.4, 80.2], [42.8, 80], 2)} sw={0.9} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(20, 64, 96, 75, 2.6, 37).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.42} fill={DOTS} />)}
        onBack={<path d={netLines(8, 50, 100, 66, 2.8, 1.5)} stroke={NET} strokeWidth={0.45} fill="none" />}
        over={<>
          <path d={split} transform="translate(0 1.4)" fill="none" stroke={BAND} strokeWidth={2.4} />
          {dotted('M30 58.6 C50 57.2 74 58.2 98 61.8', '#7a828c', 0.7, 1.9)}
        </>} />
      {line('M28 56.4 C32.2 60 32.6 67 28.2 71.8', PI, FW, 'gill')}
      {line('M9.4 65.4 C12.6 66.2 16.2 66.4 19.4 65.8', PI, 0.9, 'mo')}
      <PEye x={19.4} y={61.4} r={2.6} ring="#d6dadc" />
      <PFin c={c} d={pectoral} fill="#58606b" ray={RAY} rays={fanRays(28.8, 65.8, 45.2, 64.6, 43, 67.4, 5)} sw={1} />
    </g>
  )
}
/** a bamboo skewer printed: flat, inked, its point at (x1, y1) */
function PStick({ x0, y0, x1, y1 }: { x0: number; y0: number; x1: number; y1: number }) {
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * 1.25, ny = Math.cos(a) * 1.25, bx = x1 - Math.cos(a) * 4, by = y1 - Math.sin(a) * 4
  const d = `M${(x0 + nx).toFixed(2)} ${(y0 + ny).toFixed(2)} L${(bx + nx).toFixed(2)} ${(by + ny).toFixed(2)} L${x1} ${y1} L${(bx - nx).toFixed(2)} ${(by - ny).toFixed(2)} L${(x0 - nx).toFixed(2)} ${(y0 - ny).toFixed(2)} Z`
  return <g><path d={d} fill={PAPER} stroke={PAPER} strokeWidth={OW + 2.8} strokeLinejoin="round" /><path d={d} fill="#e5c58c" stroke={PI} strokeWidth={0.9} strokeLinejoin="round" /></g>
}
/** a point on a cubic (its four points) `t` of the way along, and the unit normal there to the left of the way (up, going right) */
const cubAt = (P: number[][], t: number) => { const s = 1 - t; return [0, 1].map((k) => s * s * s * P[0][k] + 3 * s * s * t * P[1][k] + 3 * s * t * t * P[2][k] + t * t * t * P[3][k]) }
const cubUp = (P: number[][], t: number) => {
  const s = 1 - t, d = [0, 1].map((k) => 3 * s * s * (P[1][k] - P[0][k]) + 6 * s * t * (P[2][k] - P[1][k]) + 3 * t * t * (P[3][k] - P[2][k])), m = Math.hypot(d[0], d[1])
  return [d[1] / m, -d[0] / m]
}
/** a value read off a few (t, v) knots, straight between them */
const knots = (ks: number[][], t: number) => {
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0) }
  return ks[ks.length - 1][1]
}
const f2 = (p: number[]) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`
/** an open line smoothly through its points (Catmull-Rom, as cubics) */
const through = (p: number[][]) => `M${f2(p[0])} ` + p.slice(0, -1).map((a, i) => {
  const z = p[Math.max(0, i - 1)], b = p[i + 1], q = p[Math.min(p.length - 1, i + 2)]
  return `C${f2([a[0] + (b[0] - z[0]) / 6, a[1] + (b[1] - z[1]) / 6])} ${f2([b[0] - (q[0] - a[0]) / 6, b[1] - (q[1] - a[1]) / 6])} ${f2(b)}`
}).join(' ')
/** a blade from `r` (its root) out `len` at angle `a` (radians, 0 right, down positive), `w` its half-width at its widest, its end round or
 * pointed: a tail fan's blade, a swimmeret */
const blade = ([rx, ry]: number[], a: number, len: number, w: number, pointed = false) => {
  const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, p = (s: number, k: number) => f2([rx + ux * s + nx * k, ry + uy * s + ny * k])
  return pointed ? `M${p(0, -w * 0.45)} C${p(len * 0.4, -w * 1.05)} ${p(len * 0.8, -w * 0.5)} ${p(len, 0)} C${p(len * 0.8, w * 0.5)} ${p(len * 0.4, w * 1.05)} ${p(0, w * 0.45)} Z`
    : `M${p(0, -w * 0.4)} C${p(len * 0.45, -w * 1.05)} ${p(len * 1.02, -w * 1.02)} ${p(len, 0)} C${p(len * 1.02, w * 1.02)} ${p(len * 0.45, w * 1.05)} ${p(0, w * 0.4)} Z`
}
/**
 * The prawn (item 1665, the owner's 「不叫蝦串……他是食材」「蝦子拿掉竹籤即可」: the stock's card is the ingredient, the bamboo skewer that ran
 * in at its head and out at its tail's root taken away; item 1587, the owner's 「這三張也是，稍微調整下」 after 「SVG品質好些，且一眼就認出」; a
 * whole kuruma prawn since item 1361, the owner's 「蝦子也是」): one prawn, its body arched as a prawn's is: its head to the left, its back
 * arching and its tail curving down to the fan; the carapace its own shield, the toothed rostrum
 * forward over the stalked black eye, the flat blade and the short feelers under it, the two long feelers swept back over its back; six
 * segments, each its own band of red-brown and its plate hanging in a round lobe, coral over a pale underside (the print's back dark, belly
 * pale); walking legs jointed under the head, five swimmerets under the arch; the tail fan spread, yellow, banded blue-black, edged red
 */
function ShrimpArt({ c }: { c: Ctx }) {
  const SHELL = '#f2b399', BACK = '#e48d70', BELLY = '#fbe1d1', BAND = '#a6412e', LEG = '#efa286', LIT = '#fdeee4'
  const FAN = '#ecc04a', FANB = '#2c4a6a', FANR = '#d04a2f'
  // (its spine, the head's front to the tail's root; how deep it is along it: the carapace deepest, the tail's root slim)
  const P = [[24, 67], [46, 58], [82, 40], [103, 72]]
  const T = (t: number) => knots([[0, 12], [0.05, 16], [0.16, 18.6], [0.3, 19], [0.45, 17.8], [0.6, 15.8], [0.75, 13.2], [0.88, 10.8], [1, 8.8]], t)
  const on = (t: number, k: number) => { const [x, y] = cubAt(P, t), [ux, uy] = cubUp(P, t), h = (T(t) / 2) * k; return [x + ux * h, y + uy * h] }
  const run = (t0: number, t1: number, k: number | ((t: number) => number), n = 14) =>
    Array.from({ length: n + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / n; return on(t, typeof k === 'number' ? k : k(t)) })
  // (the head's own frame: `a` forward of its front, `b` up off its axis)
  const [hx, hy] = on(0, 0), [hux, huy] = cubUp(P, 0), hp = (a: number, b: number) => [hx + huy * a + hux * b, hy - hux * a + huy * b]
  // (the carapace: over the spine's first third, its nose round, its back edge bowed back over the first segment)
  const carapace = `M${pp(run(0, 0.335, 1))} L${pp([on(0.352, 0.55), on(0.36, 0), on(0.35, -0.55)])} L${pp(run(0.33, 0, -1))} L${pp([hp(1.6, -3), hp(2.4, 0), hp(1.6, 3)])} Z`
  // (the abdomen: six segments, the sixth the longest; each plate's lobe hanging below, the joins between them nicked in)
  const JOINS = [0.3, 0.43, 0.545, 0.65, 0.745, 0.835, 1]
  const lobe = (t: number) => {
    const i = Math.max(0, JOINS.findIndex((j) => j >= t) - 1), u = (t - JOINS[i]) / (JOINS[i + 1] - JOINS[i])
    return -1 - (i < 5 ? 0.2 : 0.06) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, u)))), 0.7)
  }
  const tail = on(1, 0)
  const abdomen = `M${pp(run(0.3, 1, 1, 24))} L${pp([on(1.006, 0.5), on(1.01, 0), on(1.006, -0.5)])} L${pp(run(1, 0.3, lobe, 48))} Z`
  // (the joins, from the back down to the notch between the lobes, bowed toward the tail; and a band in the back of each segment)
  const across = (t: number, k0: number, k1: number, bow: number) => `M${f2(on(t, k0))} Q${f2(on(t + bow, 0))} ${f2(on(t, k1))}`
  // (the tail fan: the outer blades and the spine between, spread round the way the tail ends, down and back)
  const [tx, ty] = cubUp(P, 1), aim = Math.atan2(tx, -ty)
  const fans = [[aim - 0.44, 17.4, 5.6, false], [aim + 0.46, 16.8, 5.4, false], [aim + 0.01, 16.4, 3.2, true]] as [number, number, number, boolean][]
  // (the walking legs: five from under the carapace, down and forward, each bent at its knee, the middle ones the longest)
  const legs = [[0.08, 5.6, -2.8, 5.4], [0.14, 6.4, -2, 6], [0.2, 6.8, -1.2, 6.2], [0.26, 6.2, -0.4, 5.6], [0.315, 5.4, 0.4, 4.8]].map(([t, kd, fx, fd]) => {
    const [x, y] = on(t, -0.9), kx = x - 1.2, ky = y + kd
    return `M${f2([x, y])} L${f2([kx, ky])} L${f2([kx + fx, ky + fd])}`
  })
  // (the swimmerets: a little paddle under each of the first five segments, hanging under the arch)
  const swims = [0, 1, 2, 3, 4].map((i) => {
    const t = (JOINS[i] + JOINS[i + 1]) / 2, [x, y] = on(t, -1.1), [ux, uy] = cubUp(P, t)
    return blade([x, y], Math.atan2(-uy, -ux) + 0.4, 5.2 - i * 0.25, 1.6)
  })
  // (the head's front: the rostrum, toothed along its top, from the carapace's brow forward and a little up; the eye on its stalk under it;
  // the flat blade forward under the eye; the short feelers; the long feelers up off the head and back over the arch)
  const teeth = [0, 1, 2, 3].flatMap((i) => [hp(3.6 + i * 2.2, 6.2 + i * 0.3), hp(4.8 + i * 2.2, 7.6 + i * 0.3)])
  const rostrum = `M${f2(hp(-7, 6.8))} L${f2(hp(1, 5.8))} L${pp(teeth)} L${f2(hp(13.4, 8))} C${f2(hp(9.4, 5.8))} ${f2(hp(5, 4))} ${f2(hp(-2, 3.4))} Z`
  const eye = hp(3.2, 2.8)
  const scale = `M${f2(hp(-0.6, -0.4))} C${f2(hp(3, 1))} ${f2(hp(8, 1.2))} ${f2(hp(12.4, 0))} C${f2(hp(8.4, -1.6))} ${f2(hp(3.6, -2.2))} ${f2(hp(-0.6, -2.4))} Z`
  const short = [`M${f2(hp(0.4, -2.2))} C${f2(hp(4.6, -2.6))} ${f2(hp(9, -2.2))} ${f2(hp(13.6, -1.2))}`, `M${f2(hp(0.4, -2.6))} C${f2(hp(4.6, -3.6))} ${f2(hp(8.6, -4.4))} ${f2(hp(12.8, -4.2))}`]
  const feelers = [0, 1].map((i) => through([hp(0.6, -1.2), hp(4.4, 1 + i * 0.4), hp(5.6 + i, 6.4 + i), hp(3.6 + i, 11.4 + i * 1.4),
    ...[0.08, 0.2, 0.34, 0.48, 0.62, 0.74, 0.84 + i * 0.06].map((t, j) => on(t, 1.62 + i * 0.32 + (j > 4 ? (j - 4) * 0.22 : 0)))]))
  const k1 = `${c.u}pa${c.n++}`, k2 = `${c.u}pc${c.n++}`
  const fan = ([a, len, w, pointed]: [number, number, number, boolean], i: number) => {
    const d = blade(tail, a, len, w, pointed), f = `${c.u}pf${c.n++}`
    return (
      <g key={`f${i}`}>
        <defs><clipPath id={f}><path d={d} /></clipPath></defs>
        <g clipPath={`url(#${f})`}>
          <circle cx={tail[0]} cy={tail[1]} r={len + 2} fill={FANR} />
          <circle cx={tail[0]} cy={tail[1]} r={len - 1.3} fill={FANB} />
          <circle cx={tail[0]} cy={tail[1]} r={len - 3.4} fill={FAN} />
          {fanRays(tail[0], tail[1], tail[0] + Math.cos(a - 0.32) * 30, tail[1] + Math.sin(a - 0.32) * 30, tail[0] + Math.cos(a + 0.32) * 30, tail[1] + Math.sin(a + 0.32) * 30, pointed ? 2 : 4).map(([x0, y0, x1, y1], j) =>
            <path key={j} d={`M${x0.toFixed(2)} ${y0.toFixed(2)} L${x1.toFixed(2)} ${y1.toFixed(2)}`} stroke="#a37d2c" strokeWidth={RW} opacity={0.6} />)}
        </g>
        <path d={d} fill="none" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      </g>
    )
  }
  return (
    <g>
      <g fill="none" stroke={PAPER} strokeLinecap="round" strokeLinejoin="round">
        {[...feelers, ...short].map((d, i) => <path key={`r${i}`} d={d} strokeWidth={0.75 + 2.4} />)}
        {legs.map((d, i) => <path key={`q${i}`} d={d} strokeWidth={1.5 + 2.6} />)}
      </g>
      <Rim ds={[carapace, abdomen, rostrum, scale, ...swims, ...fans.map(([a, len, w, pt]) => blade(tail, a, len, w, pt))]} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[...feelers, ...short].map((d, i) => <path key={`a${i}`} d={d} stroke={PI} strokeWidth={i < 2 ? 0.75 : 0.65} />)}
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {legs.map((d, i) => <path key={`o${i}`} d={d} stroke={PI} strokeWidth={1.5} />)}
        {legs.map((d, i) => <path key={`i${i}`} d={d} stroke={LEG} strokeWidth={0.6} />)}
      </g>
      {swims.map((d, i) => <path key={`s${i}`} d={d} fill={LEG} stroke={PI} strokeWidth={0.8} strokeLinejoin="round" />)}
      {fans.map(fan)}
      {/* (the abdomen: pale under, coral over, the back deeper; its bands; a light line along its flank; the joins inked) */}
      <defs><clipPath id={k1}><path d={abdomen} /></clipPath><clipPath id={k2}><path d={carapace} /></clipPath></defs>
      <path d={abdomen} fill={BELLY} />
      <g clipPath={`url(#${k1})`}>
        <path d={`M${pp(run(0.28, 1.02, 1.6, 24))} L${pp(run(1.02, 0.28, -0.3, 24))} Z`} fill={SHELL} />
        <path d={`M${pp(run(0.28, 1.02, 1.6, 24))} L${pp(run(1.02, 0.28, 0.45, 24))} Z`} fill={BACK} />
        {JOINS.slice(1, 7).map((t, i) => <path key={`b${i}`} d={across(t - (i < 5 ? 0.03 : 0.045), 1.3, -1.4, 0.01)} fill="none" stroke={BAND} strokeWidth={i < 5 ? 2.5 - i * 0.2 : 1.6} />)}
        <path d={`M${pp(run(0.34, 0.97, -0.28, 20))}`} fill="none" stroke={LIT} strokeWidth={0.8} strokeDasharray="0.01 1.9" strokeLinecap="round" />
        {JOINS.slice(1, 6).map((t, i) => line(across(t, 1.02, -1.04, 0.012), PI, 0.8, `j${i}`))}
      </g>
      <path d={abdomen} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
      {/* (the carapace over the first segment's front: coral over pale, the back deeper, two bands, its groove) */}
      <path d={carapace} fill={BELLY} />
      <g clipPath={`url(#${k2})`}>
        <path d={`M${pp(run(-0.08, 0.4, 1.6))} L${pp(run(0.4, -0.08, -0.3))} Z`} fill={SHELL} />
        <path d={`M${pp(run(-0.08, 0.4, 1.6))} L${pp(run(0.4, -0.08, 0.45))} Z`} fill={BACK} />
        {[0.17, 0.29].map((t, i) => <path key={`c${i}`} d={across(t, 1.3, -1.4, 0.01)} fill="none" stroke={BAND} strokeWidth={2.3} />)}
        {line(`M${pp([on(0.1, 0.9), on(0.115, 0.2), on(0.085, -0.5)])}`, '#c66e54', 0.7, 'gr')}
      </g>
      <path d={carapace} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
      <path d={scale} fill="#f7d6c4" stroke={PI} strokeWidth={0.8} strokeLinejoin="round" />
      <path d={rostrum} fill={SHELL} stroke={PI} strokeWidth={0.85} strokeLinejoin="round" />
      {line(`M${f2(hp(-1.4, 2.2))} L${f2(eye)}`, PI, 1.6, 'st')}
      <circle cx={eye[0]} cy={eye[1]} r={2.7} fill="#2a2e36" stroke={PI} strokeWidth={0.7} />
      <circle cx={eye[0] - 0.7} cy={eye[1] - 0.8} r={0.8} fill="#ffffff" />
    </g>
  )
}
/** a limb along a cubic (its four points), `w0` wide at its root tapering to `w1` at its tip, its tip round */
const limb = (P: number[][], w0: number, w1: number, n = 12) => {
  const L: number[][] = [], R: number[][] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = cubAt(P, t), [ux, uy] = cubUp(P, t), w = (w0 + (w1 - w0) * t) / 2
    L.push([x + ux * w, y + uy * w]); R.push([x - ux * w, y - uy * w])
  }
  const [ux, uy] = cubUp(P, 1), [ex, ey] = cubAt(P, 1), r = w1 / 2
  return `M${pp(L)} A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(ex - ux * r).toFixed(2)} ${(ey - uy * r).toFixed(2)} L${pp(R.reverse())} Z`
}
/**
 * A squid (item 1587, the owner's 「這三張也是，稍微調整下」; lying along the band since item 1290): its mantle to the left, long and
 * round-bellied, pointed at its tail; its two fins a broad diamond round the tail, wider than the mantle, each a triangle; its head out of the
 * mantle's mouth, its big eye; its eight arms fanning out to the right, thick at the root and tapering, their tips curling; its two
 * tentacles longer, out past them, each ending in a club with its suckers; cream, freckled red-brown, darker and denser along its back
 */
function SquidArt({ c }: { c: Ctx }) {
  const BODY = '#f5e4d3', BACK = '#ecc3ab', SPOT = '#c4694f', FIN = '#f1d5c1', SUCK = '#fbf1e6'
  const mantle = 'M11.6 63.4 C16 57.6 30 52.8 50 52.4 C60 52.2 68 53.4 73.8 54.8 C75 59.4 75 67.6 73.8 72.2 C68 73.6 60 74.8 50 74.6 C30 74.2 16 69.2 11.6 63.4 Z'
  const fins = 'M5.6 63.4 C10.6 58.2 17.6 51.6 26.2 45.6 C31.6 49.4 37.6 52.8 44 55.2 L44 71.6 C37.6 74 31.6 77.4 26.2 81.2 C17.6 75.2 10.6 68.6 5.6 63.4 Z'
  const head = 'M72.8 56.2 C76.8 55.2 81.4 55.8 84.8 57.8 C85.8 61.4 85.8 65.6 84.8 69.2 C81.4 71.2 76.8 71.8 72.8 70.8 Z'
  // (the arms: eight from the head's front, fanned up and down, their tips curling; the two tentacles from among them, longer, thinner)
  const ARMS = [
    [[84, 59.2], [91, 56.4], [96.4, 51.2], [101.6, 49.4]], [[84, 60.6], [92, 59], [99, 55.4], [106.4, 54.4]],
    [[84, 62], [93, 61.4], [101, 59.4], [109.4, 60.6]], [[84, 63.4], [94, 63.8], [102, 65.8], [110.6, 65]],
    [[84, 64.8], [93, 66.4], [101, 69.6], [108.8, 70.6]], [[84, 66.2], [92, 68.8], [99, 73], [105, 74.6]],
    [[84, 67.6], [90.6, 71], [95.6, 76], [99.4, 78.6]], [[84, 68.8], [88.6, 72.8], [92, 78], [92.2, 82.2]],
  ]
  const arms = ARMS.map((P, i) => limb(P, 3.4 - Math.abs(i - 3.5) * 0.16, 0.6))
  const FRONT = [0, 7, 1, 6, 2, 5, 3, 4]
  const TENT = [[[84, 61.6], [97, 58], [106, 53.6], [113.4, 52.2]], [[84, 66], [97, 69.6], [106, 74.2], [112.6, 76.8]]]
  const tents = TENT.map((P) => limb(P, 1.5, 1))
  const clubs = TENT.map((P) => {
    const [x, y] = cubAt(P, 1), [ux, uy] = cubUp(P, 1), dx = -uy, dy = ux, p = (s: number, k: number) => `${(x + dx * s + ux * k).toFixed(2)} ${(y + dy * s + uy * k).toFixed(2)}`
    return `M${p(-0.6, 0)} C${p(1.4, 2.2)} ${p(5.2, 2.4)} ${p(7.4, 0.2)} C${p(5.2, -1.6)} ${p(1.4, -1.6)} ${p(-0.6, 0)} Z`
  })
  const suckers = TENT.flatMap((P) => {
    const [x, y] = cubAt(P, 1), [ux, uy] = cubUp(P, 1), dx = -uy, dy = ux
    return [1.6, 3.4, 5.2].map((s) => [x + dx * s - ux * 0.3, y + dy * s - uy * 0.3])
  })
  const id = `${c.u}sq${c.n++}`, idf = `${c.u}sq${c.n++}`
  return (
    <g>
      <Rim ds={[fins, mantle, head, ...arms, ...tents, ...clubs]} />
      {tents.map((d, i) => <path key={`t${i}`} d={d} fill={BODY} stroke={PI} strokeWidth={0.75} strokeLinejoin="round" />)}
      {clubs.map((d, i) => <path key={`c${i}`} d={d} fill={BODY} stroke={PI} strokeWidth={0.8} strokeLinejoin="round" />)}
      {suckers.map(([x, y], i) => <circle key={`k${i}`} cx={x} cy={y} r={0.55} fill={SPOT} opacity={0.75} />)}
      {FRONT.map((i) => <path key={`a${i}`} d={arms[i]} fill={BODY} stroke={PI} strokeWidth={0.85} strokeLinejoin="round" />)}
      {ARMS.map((P, i) => i > 1 && i < 6 && dotted(`M${pp(Array.from({ length: 7 }, (_, j) => { const t = 0.12 + j * 0.11, [x, y] = cubAt(P, t), [ux, uy] = cubUp(P, t); return [x - ux * 0.5, y - uy * 0.5] }))}`, SPOT, 0.55, 1.7, `u${i}`))}
      <defs><clipPath id={idf}><path d={fins} /></clipPath><clipPath id={id}><path d={mantle} /></clipPath></defs>
      <path d={fins} fill={FIN} />
      <g clipPath={`url(#${idf})`}>
        {strew(6, 46, 44, 81, 3.2, 9).map(([x, y], i) => <circle key={`n${i}`} cx={x} cy={y} r={0.42} fill={SPOT} opacity={0.6} />)}
        {line('M26.2 45.6 L22 63.4 L26.2 81.2', '#e0b79f', 0.7, 'fm')}
      </g>
      <path d={fins} fill="none" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d={mantle} fill={BODY} />
      <g clipPath={`url(#${id})`}>
        <path d="M8 50 L78 50 L78 57.6 C62 56.6 40 57.2 8 62.6 Z" fill={BACK} />
        {strew(12, 51.6, 74, 61, 2.1, 5).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.58} fill={SPOT} />)}
        {strew(18, 61, 73, 75, 3.4, 6).map(([x, y], i) => <circle key={`d${i}`} cx={x} cy={y} r={0.4} fill={SPOT} opacity={0.7} />)}
        {line('M24 70.6 C38 72.6 56 72.8 72 71', '#e6c9b2', 0.8, 'be')}
      </g>
      <path d={mantle} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
      {line('M73.8 54.8 C72.6 59.4 72.6 67.6 73.8 72.2', '#d9b8a0', 0.7, 'mo')}
      <path d={head} fill={BODY} stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      {strew(74, 56.8, 84, 60.4, 2.2, 3).map(([x, y], i) => <circle key={`h${i}`} cx={x} cy={y} r={0.42} fill={SPOT} />)}
      <PEye x={79.2} y={62.6} r={3.1} ring="#f1e6cc" />
      {line('M75.6 67.6 C78 68.8 81 68.8 83.4 67.8', SUCK, 0.8, 'fu')}
    </g>
  )
}
/**
 * A scallop's shell (item 1361), its hinge at (0, 0), its round opening up: its outline (round, its edge waved by its `n` ribs, its sides
 * coming down straight to the hinge at a right angle or so, an ear either side of it along the hinge, a notch between each and the round),
 * its ribs (thin wedges from near the hinge out to the edge's crests) and its ears; `sq` (item 1665) its height seen that much of itself,
 * a shell lying open seen from in front and above
 */
function scallopShell(R: number, n: number, wave = 0.8, sq = 1) {
  const D = R * 1.26, a = Math.acos(R / D), turn = 2 * Math.PI - 2 * a
  const at = (s: number, r: number) => { const f = a + turn * s; return [-r * Math.sin(f), -D + r * Math.cos(f)] }
  const edge = Array.from({ length: n * 6 + 1 }, (_, i) => {
    const s = i / (n * 6)
    return at(s, R + wave * Math.min(1, 6 * s, 6 * (1 - s)) * Math.cos(2 * Math.PI * n * s))
  })
  const p = (q: number[]) => `${q[0].toFixed(2)} ${(q[1] * sq).toFixed(2)}`
  const [tx, ty] = edge[0], jl = [tx * 0.3, ty * 0.3], jr = [-tx * 0.3, ty * 0.3], ew = R * 0.48, et = -R * 0.22, eb = R * 0.05
  const outline = `M${p([-ew * 0.94, eb])} L${p([-ew, et])} L${p(jl)} L${edge.map(p).join(' L')} L${p(jr)} L${p([ew, et])} L${p([ew * 0.94, eb])} Z`
  const ears = `M${p([-ew * 0.94, eb])} L${p([-ew, et])} L${p(jl)} L0 0 L${p(jr)} L${p([ew, et])} L${p([ew * 0.94, eb])} Z`
  const ribs = Array.from({ length: n - 1 }, (_, k) => {
    const [x, y] = at((k + 1) / n, R + 2), L = Math.hypot(x, y), ux = x / L, uy = y / L, w = 1.15
    return `M${p([ux * 3, uy * 3])} L${p([x - uy * w, y + ux * w])} L${p([x + uy * w, y - ux * w])} Z`
  })
  const earLines = [0.4, 0.75].map((f) => {
    const y = eb + (et - eb) * f
    return `M${p([-ew * 0.9, y])} L${p([-2.4, y * 0.55])} M${p([ew * 0.9, y])} L${p([2.4, y * 0.55])}`
  }).join(' ')
  return { outline, ears, ribs, cy: -D * sq, joins: `M${p(jl)} L0 0 L${p(jr)}`, earLines }
}
/**
 * Scallops as they come in (item 1665, the owner's 「不叫蝦串、也不叫干貝串，他是食材……干貝再改善一下」: the stock's card is the ingredient,
 * not the skewer it's made into; item 1587's was a skewer through three of the muscles before a shell): one shut, standing at the back on the
 * left, its upper valve round, fan-ribbed, reddish brown, its ears along the hinge, its growth rings dotted paler; one open beside it, its
 * pale lower valve lying with its hinge toward us (seen from in front and above, its depth foreshortened), in it the scallop as it's bought:
 * the frilled mantle round the shell's inside, the plump white muscle (the 干貝 itself) standing in the middle, a drum, its round top paler,
 * its fibres down its side, and the orange roe curled round its foot in front; one muscle more, shucked, at the right front
 */
function ScallopArt({ c }: { c: Ctx }) {
  const SIDE = '#f1e7d6', SHADE = '#e2d3ba', TOP = '#fdf8ef', FIBRE = '#dccaaf', ROE = '#f39b52', ROED = '#d6743a', ROEL = '#ffd3a8'
  const back = scallopShell(20, 15), kb = `${c.u}sv${c.n++}`
  // (the open one: R round, its depth seen K of itself; its round's centre (0, -D * K) from its hinge)
  const R = 28, N = 17, K = 0.62, D = R * 1.26
  const lip = scallopShell(R, N, 0.9, K), kl = `${c.u}sv${c.n++}`, kr = `${c.u}sv${c.n++}`
  const a = Math.acos(R / D), turn = 2 * Math.PI - 2 * a
  // (its inside: the shell's outline `f` of itself about the round's centre, its foot toward the hinge; `wave` its edge frilled, `m` times)
  const fan = (f: number, wave = 0, m = 15) => `M0 ${((-D + D * f) * K).toFixed(2)} L${pp(Array.from({ length: 61 }, (_, i) => {
    const t = i / 60, g = a + turn * t, r = R * f + wave * Math.cos(2 * Math.PI * m * t)
    return [-r * Math.sin(g), (-D + r * Math.cos(g)) * K]
  }))} Z`
  // (a muscle: a drum `r` round and `h` tall standing at (x, y), seen as the shell is (its round K as deep as it's wide); lit from the left)
  const muscle = (x: number, y: number, r: number, h: number) => {
    const ry = r * K, top = y - h, id = `${c.u}sm${c.n++}`
    const d = `M${x - r} ${top} A${r} ${ry} 0 0 1 ${x + r} ${top} L${x + r} ${y} A${r} ${ry} 0 0 1 ${x - r} ${y} Z`
    const fibres = [-0.64, -0.32, 0, 0.32, 0.64].map((f) => { const e = ry * Math.sqrt(1 - f * f); return `M${(x + r * f).toFixed(2)} ${(top + e + 0.7).toFixed(2)} V${(y + e - 0.6).toFixed(2)}` }).join(' ')
    return { d, el: (
      <g>
        <defs><clipPath id={id}><path d={d} /></clipPath></defs>
        <path d={d} fill={SIDE} />
        <g clipPath={`url(#${id})`}>
          <path d={`M${x + r * 0.45} ${top} H${x + r + 1} V${y + ry + 1} H${x + r * 0.45} Z`} fill={SHADE} />
          {line(fibres, FIBRE, 0.55)}
        </g>
        <path d={ell(x, top, r, ry)} fill={TOP} />
        {line(`M${x - r * 0.64} ${top - ry * 0.3} C${x - r * 0.42} ${top - ry * 0.76} ${x + r * 0.04} ${top - ry * 0.84} ${x + r * 0.34} ${top - ry * 0.64}`, '#ffffff', 1)}
        <path d={d} fill="none" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
        {line(`M${x - r} ${top} A${r} ${ry} 0 0 0 ${x + r} ${top}`, PI, 0.7)}
      </g>
    ) }
  }
  // (in the open one: the muscle a little right of the middle, the roe a crescent round its foot from its right front round to its left, fat in
  // the middle, lying over the mantle a little raised)
  const ax = 2.8, ay = -D + 1, ar = R * 0.4
  const meat = muscle(ax, ay * K, ar, 6)
  const ts = Array.from({ length: 25 }, (_, i) => i / 24), w = (t: number) => R * 0.29 * Math.pow(Math.sin(Math.PI * t), 0.7)
  const at = (t: number, out: number) => { const g = ((62 + 152 * t) * Math.PI) / 180, r = ar + 0.8 + out; return [ax + r * Math.cos(g), (ay + r * Math.sin(g)) * K - 2.2] }
  const roe = `M${pp(ts.map((t) => at(t, w(t))))} L${pp([...ts].reverse().map((t) => at(t, 0)))} Z`
  const roeSide = `M${pp(ts.map((t) => at(t, w(t) + 1)))} L${pp([...ts].reverse().map((t) => at(t, w(t) * 0.58)))} Z`
  const loose = muscle(113.4, 82, 8.2, 4.6)
  return (
    <g>
      <g transform="translate(33 85.6) rotate(-15)">
        <Rim ds={[back.outline]} />
        <defs><clipPath id={kb}><path d={back.outline} /></clipPath></defs>
        <path d={back.outline} fill="#c27657" />
        <g clipPath={`url(#${kb})`}>
          <circle cx={0} cy={0} r={9} fill="#d39373" />
          {back.ribs.map((d, i) => <path key={i} d={d} fill="#a3573f" />)}
          {[13, 22, 31].map((r, i) => dotted(ell(0, 0, r, r), '#e8bca2', 0.7, 2.2, `g${i}`))}
          <path d={back.ears} fill="#c47a5b" />
          {line(back.earLines, '#9a523e', 0.55, 'el')}
        </g>
        {line(back.joins, PI, 0.7, 'ej')}
        <path d={back.outline} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
      </g>
      <g transform="translate(79 87) rotate(4)">
        <Rim ds={[lip.outline]} />
        <defs><clipPath id={kl}><path d={lip.outline} /></clipPath><clipPath id={kr}><path d={roe} /></clipPath></defs>
        {/* (the lower valve: its lip, ribbed, round a pearly inside; its ears either side of the hinge) */}
        <path d={lip.outline} fill="#e8d6b8" />
        <g clipPath={`url(#${kl})`}>
          {lip.ribs.map((d, i) => <path key={i} d={d} fill="#d6bf98" />)}
          <path d={lip.ears} fill="#e2cfae" />
          {line(lip.earLines, '#c3a77e', 0.55, 'el')}
        </g>
        <path d={fan(0.88)} fill="#f7efe1" stroke="#d8c29f" strokeWidth={0.6} strokeLinejoin="round" />
        {/* (the mantle: a frilled band round the inside, its inner edge waved) */}
        <path d={`${fan(0.85)} ${fan(0.67, 0.9, 17)}`} fill="#dcc196" fillRule="evenodd" />
        <path d={fan(0.67, 0.9, 17)} fill="none" stroke="#a9875a" strokeWidth={0.7} strokeLinejoin="round" />
        {line(lip.joins, PI, 0.7, 'ej')}
        <path d={lip.outline} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
        {meat.el}
        <path d={roe} fill={ROE} />
        <g clipPath={`url(#${kr})`}>
          <path d={roeSide} fill={ROED} />
          {line(`M${pp(ts.filter((t) => t > 0.28 && t < 0.72).map((t) => at(t, w(t) * 0.3)))}`, ROEL, 0.9, 'rl')}
        </g>
        <path d={roe} fill="none" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      </g>
      <Rim ds={[loose.d]} />
      {loose.el}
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
/*
 * (item 1305, the owner's 「冷凍櫃做完後，其它也跟上」) the fridge's and the larder's foods printed the freezer's way: the same slate ink, a
 * few flat colours, each form's shade laid flat along its underside or away from the light (from the top left), its marks in a deeper or
 * paler shade of its colour, a rim of paper round it all; on the ground it grows in (`HABITAT`: a field, the soil, the forest floor, a
 * paddy, a farm's net) or a cutting board. Their shapes from a few helpers: `along` (a long form along a bowed line: a pepper, a carrot, a
 * sausage), `lump` (a round one: a potato, a piece of chicken), `PForm` (one printed)
 */
type Along = { at: (t: number) => number[]; nrm: (t: number) => number[]; ts: number[]; side: (k: number) => number[][]; hw: (t: number) => number }
/** a long form along a line from (x0, y0) to (x1, y1) bowed `bow` off it at its middle (to the right of the way: down, going right), `hw(t)`
 * its half-width a way along it (0 to 1); its points closer toward the ends, where it rounds */
function along(x0: number, y0: number, x1: number, y1: number, bow: number, hw: (t: number) => number, n = 24): Along {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy)
  const cx = (x0 + x1) / 2 - (dy / l) * bow * 2, cy = (y0 + y1) / 2 + (dx / l) * bow * 2
  const at = (t: number) => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1]
  const nrm = (t: number) => {
    const tx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx), ty = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy), m = Math.hypot(tx, ty)
    return [-ty / m, tx / m]
  }
  const ts = Array.from({ length: n + 1 }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / n))
  const side = (k: number) => ts.map((t) => { const [px, py] = at(t), [qx, qy] = nrm(t), w = hw(t) * k; return [px + qx * w, py + qy * w] })
  return { at, nrm, ts, side, hw }
}
const pp = (p: number[][]) => p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')
/** a long form's outline */
const longD = (a: Along) => `M${pp(a.side(1))} L${pp(a.side(-1).reverse())} Z`
/** its part from `k` of the way across (-1 one edge, 1 the edge the bow sags to) to that edge: its shade */
const underD = (a: Along, k: number) => `M${pp(a.side(1))} L${pp(a.side(k).reverse())} Z`
/** a line along it `k` of the way across, from t0 to t1 of the way */
const alongD = (a: Along, k: number, t0 = 0.1, t1 = 0.9) => `M${pp(a.side(k).filter((_, i) => a.ts[i] >= t0 && a.ts[i] <= t1))}`
/** a point on it, `t` of the way along and `k` of the way across */
const onA = (a: Along, t: number, k: number) => { const [px, py] = a.at(t), [qx, qy] = a.nrm(t), w = a.hw(t) * k; return [px + qx * w, py + qy * w] }
/** a line across it at `t` of the way, from k0 to k1 of the way across */
const acrossD = (a: Along, t: number, k0 = -1, k1 = 1) => { const [x0, y0] = onA(a, t, k0), [x1, y1] = onA(a, t, k1); return `M${x0.toFixed(2)} ${y0.toFixed(2)} L${x1.toFixed(2)} ${y1.toFixed(2)}` }
/** half-widths: a capsule `r` round at both ends of a form `len` long; round at both ends and full in the middle (`p` < 1 fuller) */
const capsule = (r: number, len: number) => (t: number) => { const e = Math.min(t, 1 - t) * len; return e >= r ? r : Math.sqrt(Math.max(0, r * r - (r - e) ** 2)) }
const spindle = (w: number, p = 0.5) => (t: number) => w * Math.pow(Math.max(0, Math.sin(Math.PI * t)), p)
/** a closed smooth outline through the points (Catmull-Rom as cubic curves) */
const smooth = (p: number[][]) => {
  const n = p.length, f = (v: number) => v.toFixed(1)
  let d = `M${f(p[0][0])} ${f(p[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n]
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return `${d} Z`
}
/** a lump: points round (cx, cy) at radii rx, ry, each pushed out or in by its own amount (`w`), turned `rot` */
const lump = (cx: number, cy: number, rx: number, ry: number, w: number[], rot = 0) => smooth(w.map((k, i) => {
  const a = (i / w.length) * Math.PI * 2, x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k
  return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]
}))
/** a form printed: its colour flat, `on` (its shade, its marks) cut to it, its outline inked */
function PForm({ c, d, fill, on, sw = OW }: { c: Ctx; d: string; fill: string; on?: ReactNode; sw?: number }) {
  const id = `${c.u}pq${c.n++}`
  return (
    <g>
      <defs><clipPath id={id}><path d={d} /></clipPath></defs>
      <path d={d} fill={fill} />
      {on && <g clipPath={`url(#${id})`}>{on}</g>}
      <path d={d} fill="none" stroke={PI} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round" />
    </g>
  )
}
/** dots strewn over a box, `r` round, in a colour */
const dots = (x0: number, y0: number, x1: number, y1: number, step: number, seed: number, r: number, fill: string, o = 1) =>
  strew(x0, y0, x1, y1, step, seed).map(([x, y], i) => <circle key={`d${seed}-${i}`} cx={x} cy={y} r={r} fill={fill} opacity={o} />)
/** whether a point is inside a polygon */
const inside = (p: number[][], x: number, y: number) => {
  let k = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) k = !k
  }
  return k
}
/** the points strewn over a long form, only those on it (not the whole box round it) */
const strewOn = (a: Along, step: number, seed: number) => {
  const p = [...a.side(1), ...a.side(-1).reverse()], xs = p.map((q) => q[0]), ys = p.map((q) => q[1])
  return strew(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), step, seed).filter(([x, y]) => inside(p, x, y))
}
/** a printed screen of dots over a box (staggered, `step` apart, `r` round): one pattern, not a dot each */
function Screen({ c, x, y, w, h, step, r, fill, o = 1 }: { c: Ctx; x: number; y: number; w: number; h: number; step: number; r: number; fill: string; o?: number }) {
  const id = `${c.u}ps${c.n++}`
  return (
    <>
      <defs>
        <pattern id={id} width={step} height={step * 1.732} patternUnits="userSpaceOnUse" x={x} y={y}>
          <circle cx={step / 4} cy={step * 0.433} r={r} fill={fill} /><circle cx={step * 0.75} cy={step * 1.299} r={r} fill={fill} />
        </pattern>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} opacity={o} />
    </>
  )
}

// ---- the fridge's

/** shiitake (item 1305): one standing, its brown cap seen a little from above (darker at its crown, paler to its edge, flecked), the pale lip
 * of its gills under it, its stem short; one lying on its back toward us, its gills a fan round its stem */
function ShiitakeArt({ c }: { c: Ctx }) {
  const CAP = '#7c4b2d', DARK = '#5e3620', EDGE = '#9d6c44', FLECK = '#ead6b0', GILL = '#f0e2c5', GL = '#cdb38a', STEM = '#f0e5cd', STEMD = '#dccba6'
  const cap = 'M13 58.6 C13 45 25.6 37.2 41 37.2 C56.4 37.2 69 45 69 58.6 C62.6 63.2 19.4 63.2 13 58.6 Z'
  const lip = 'M13 58.6 C19.4 63.2 62.6 63.2 69 58.6 C68 62.4 58.4 66.4 41 66.4 C23.6 66.4 14 62.4 13 58.6 Z'
  const stem = 'M35.6 64.4 C35.2 70 34.8 75.6 35.8 80.2 C38.4 82.2 43.6 82.2 46.2 80.2 C47.2 75.6 46.8 70 46.4 64.4 Z'
  const back = ell(88, 60.6, 27, 15.4)
  const gills = ell(88.8, 62.6, 23.6, 12.4)
  const s2 = along(87, 62.6, 104.6, 77.6, 0, (t) => 4.4 * Math.sqrt(Math.min(1, (1 - t) * 7)))
  const fan = Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return `M88.8 62.6 L${(88.8 + Math.cos(a) * 26).toFixed(2)} ${(62.6 + Math.sin(a) * 14).toFixed(2)}` }).join(' ')
  return (
    <g>
      <Rim ds={[cap, lip, stem, back, longD(s2)]} />
      <PForm c={c} d={stem} fill={STEM} sw={FW} on={<path d="M42.4 63 H48 V83 H42.4 Z" fill={STEMD} />} />
      <PForm c={c} d={lip} fill={GILL} sw={FW} on={line('M18 61.4 C27 64.6 55 64.6 64 61.4', GL, RW)} />
      <PForm c={c} d={cap} fill={EDGE} on={<>
        <path d={ell(41, 47, 25, 11.4)} fill={CAP} />
        <path d={ell(39.4, 43.4, 14.6, 6)} fill={DARK} />
        {line('M27 46.4 q4 -2.4 8.4 -0.6 M47.6 43.4 q3.6 -1.6 7 0.4 M36 52.4 q3 -1.4 6.4 0 M53 50.6 q2.6 -1.6 5.6 -0.4 M29.4 54 q2 -1 4 0', FLECK, 0.85)}
      </>} />
      <PForm c={c} d={back} fill={EDGE} on={<path d={ell(88, 57.2, 26, 12.2)} fill={CAP} />} />
      <PForm c={c} d={gills} fill={GILL} sw={FW} on={<path d={fan} stroke={GL} strokeWidth={RW} />} />
      <PForm c={c} d={longD(s2)} fill={STEM} sw={FW} on={<path d={underD(s2, 0.15)} fill={STEMD} />} />
    </g>
  )
}
/** Taiwanese sausages (item 1305): two, plump and rose-red, a few flecks of their fat, glossy (a pale light along the top), the shade under;
 * each end its casing twisted shut, a tail of string from it */
function SausageArt({ c }: { c: Ctx }) {
  const SKIN = '#c9503e', SHADE = '#a63c2f', LIT = '#e48a72', GLOSS = '#fbd9cc', FAT = '#eda08e', TWIST = '#b4463a', STRING = '#efe4c6'
  const one = (x0: number, y0: number, x1: number, y1: number, bow: number, k: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0), a = along(x0, y0, x1, y1, bow, capsule(7.6, len))
    // (at each end the casing pinched to a little knot touching the end, and the string's two short tails from it)
    const ends = [[0, -1], [1, 1]].map(([t, s]) => {
      const [px, py] = a.at(t), [qx, qy] = a.nrm(t), ux = qy * s, uy = -qx * s, kx = px + ux * 1.4, ky = py + uy * 1.4
      const knot = `M${(kx + qx * 2.2).toFixed(2)} ${(ky + qy * 2.2).toFixed(2)} Q${(kx + ux * 4.6).toFixed(2)} ${(ky + uy * 4.6).toFixed(2)} ${(kx - qx * 2.2).toFixed(2)} ${(ky - qy * 2.2).toFixed(2)} Z`
      const tx = kx + ux * 3, ty = ky + uy * 3
      const tails = `M${tx.toFixed(2)} ${ty.toFixed(2)} q${(ux * 2.4 + qx * 1.6).toFixed(2)} ${(uy * 2.4 + qy * 1.6).toFixed(2)} ${(ux * 4.6 + qx * 1.2).toFixed(2)} ${(uy * 4.6 + qy * 1.2).toFixed(2)} M${tx.toFixed(2)} ${ty.toFixed(2)} q${(ux * 2.2 - qx * 1.4).toFixed(2)} ${(uy * 2.2 - qy * 1.4).toFixed(2)} ${(ux * 4 - qx * 1.8).toFixed(2)} ${(uy * 4 - qy * 1.8).toFixed(2)}`
      return { d: knot, tails, el: <g key={t}>
        <path d={tails} fill="none" stroke={PI} strokeWidth={1.5} strokeLinecap="round" />
        <path d={tails} fill="none" stroke={STRING} strokeWidth={0.6} strokeLinecap="round" />
        <path d={knot} fill={TWIST} stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      </g> }
    })
    return { ds: [longD(a), ...ends.map((e) => e.d)], tails: ends.map((e) => e.tails), el: <g key={k}>
      {ends.map((e) => e.el)}
      <PForm c={c} d={longD(a)} fill={SKIN} on={<>
        <path d={underD(a, 0.3)} fill={SHADE} />
        {[0.16, 0.27, 0.39, 0.5, 0.62, 0.73, 0.85].map((t, i) => { const [x, y] = onA(a, t, [0.1, -0.35, 0.45, -0.1, 0.3, -0.4, 0.15][i]); return <ellipse key={i} cx={x} cy={y} rx={1.1} ry={0.75} fill={FAT} /> })}
        <path d={alongD(a, -0.55, 0.1, 0.9)} fill="none" stroke={LIT} strokeWidth={1.6} strokeLinecap="round" />
        <path d={alongD(a, -0.62, 0.16, 0.44)} fill="none" stroke={GLOSS} strokeWidth={1.2} strokeLinecap="round" />
        <path d={alongD(a, -0.62, 0.52, 0.6)} fill="none" stroke={GLOSS} strokeWidth={1.2} strokeLinecap="round" />
      </>} />
    </g> }
  }
  const s = [one(16, 58, 100, 48, 1.4, 0), one(26, 75, 110, 66, 1.4, 1)]
  return (
    <g>
      <path d={s.flatMap((x) => x.tails).join(' ')} fill="none" stroke={PAPER} strokeWidth={1.5 + 2.8} strokeLinecap="round" />
      <Rim ds={s.flatMap((x) => x.ds)} />
      {s.map((x) => x.el)}
    </g>
  )
}
/** negima (item 1305): a skewer of raw chicken thigh (pink, its fat paler) and the white of a leek between, cut across (its rings on top) */
function NegimaArt({ c }: { c: Ctx }) {
  const MEAT = '#f0b39b', MEATD = '#d98f77', FAT = '#f9dfcf', NEGI = '#f3f2df', NEGID = '#dfe1c0', CUT = '#e9eec8', RING = '#c4cf94'
  const y = (x: number) => 64.4 - (x - 6) * 0.052
  const meat = (x: number, k: number) => {
    const w = [1, 1.07, 0.95, 1.05, 0.97, 1.09, 0.93, 1.03]
    return { d: lump(x, y(x), 10.8, 9.8, w, 0.2 * k), el: <PForm key={`m${k}`} c={c} d={lump(x, y(x), 10.8, 9.8, w, 0.2 * k)} fill={MEATD} on={<>
      <path d={lump(x - 2, y(x) - 2.2, 10.8, 9.8, w, 0.2 * k)} fill={MEAT} />
      {line(`M${x - 7} ${y(x) - 1.2} q4.6 -3.8 10.4 -3 M${x - 3.4} ${y(x) + 4.6} q3.4 -1.8 8 -0.7`, FAT, 1.2)}
    </>} /> }
  }
  const negi = (x: number, k: number) => {
    const yy = y(x), body = `M${x - 6.2} ${yy - 8.6} L${x - 6.2} ${yy + 8} A6.2 2.3 0 0 0 ${x + 6.2} ${yy + 8} L${x + 6.2} ${yy - 8.6} Z`, top = ell(x, yy - 8.6, 6.2, 2.3)
    return { ds: [body, top], el: <g key={`n${k}`}>
      <PForm c={c} d={body} fill={NEGI} sw={FW} on={<><path d={`M${x + 2} ${yy - 11} H${x + 7} V${yy + 11} H${x + 2} Z`} fill={NEGID} />{line(`M${x - 3} ${yy - 5.6} V${yy + 8}`, NEGID, RW)}</>} />
      <path d={top} fill={CUT} stroke={PI} strokeWidth={FW} />
      <path d={`${ell(x, yy - 8.6, 3.9, 1.4)} ${ell(x, yy - 8.6, 1.7, 0.6)}`} fill="none" stroke={RING} strokeWidth={0.5} />
    </g> }
  }
  const ms = [meat(22, 0), meat(60, 1), meat(98, 2)], ns = [negi(41, 0), negi(79, 1)]
  return (
    <g>
      <Rim ds={[...ms.map((m) => m.d), ...ns.flatMap((n) => n.ds)]} />
      <PStick x0={6} y0={64.4} x1={122} y1={58.4} />
      {ns.map((n) => n.el)}
      {ms.map((m) => m.el)}
    </g>
  )
}
/** pork belly skewered (item 1305): four thick slices, the pink of the meat in layers between white fat, the rind on top */
function PorkBellyArt({ c }: { c: Ctx }) {
  const MEAT = '#e59a88', MEATD = '#c97a6a', FAT = '#fbebe1', RIND = '#f5d8c6'
  const y = (x: number) => 64.4 - (x - 6) * 0.052
  const one = (x: number, k: number) => {
    const yy = y(x), d = `M${x - 10.4} ${yy - 8} C${x - 5} ${yy - 10.4} ${x + 5} ${yy - 10.2} ${x + 10.4} ${yy - 8.2} C${x + 11.2} ${yy - 3} ${x + 11.2} ${yy + 3} ${x + 10.6} ${yy + 8} C${x + 5} ${yy + 10.2} ${x - 5} ${yy + 10.4} ${x - 10.6} ${yy + 8.2} C${x - 11.4} ${yy + 3} ${x - 11.4} ${yy - 3} ${x - 10.4} ${yy - 8} Z`
    return { d, el: <PForm key={k} c={c} d={d} fill={MEAT} on={<>
      <path d={`M${x - 12} ${yy - 12} H${x + 12} V${yy - 6.6} C${x + 4} ${yy - 7.8} ${x - 4} ${yy - 5.4} ${x - 12} ${yy - 6.8} Z`} fill={RIND} />
      <path d={`M${x - 12} ${yy - 3.6} C${x - 4} ${yy - 2.2} ${x + 4} ${yy - 4.6} ${x + 12} ${yy - 3} V${yy - 0.8} C${x + 4} ${yy - 2.4} ${x - 4} ${yy} ${x - 12} ${yy - 1.2} Z`} fill={FAT} />
      <path d={`M${x - 12} ${yy + 3.4} C${x - 4} ${yy + 4.8} ${x + 4} ${yy + 2.4} ${x + 12} ${yy + 4} V${yy + 6} C${x + 4} ${yy + 4.4} ${x - 4} ${yy + 6.8} ${x - 12} ${yy + 5.6} Z`} fill={FAT} />
      <path d={`M${x + 6.4} ${yy - 12} H${x + 13} V${yy + 12} H${x + 7.4} Z`} fill={MEATD} opacity={0.55} />
    </>} /> }
  }
  const s = [one(25, 0), one(50, 1), one(75, 2), one(100, 3)]
  return <g><Rim ds={s.map((x) => x.d)} /><PStick x0={6} y0={64.4} x1={122} y1={58.4} />{s.map((x) => x.el)}</g>
}
/** rice blood cake (item 1305): three dark cubes on a skewer, their top lit, their side in shade, the rice in them as paler grains */
function BloodCakeArt() {
  const FRONT = '#4c2b32', TOP = '#6f474e', SIDE = '#361e22', GRAIN = '#7f5a60', PALE = '#a8868a'
  const y = (x: number) => 66 - (x - 6) * 0.052
  const one = (x: number, k: number) => {
    const yy = y(x), front = `M${x - 10.4} ${yy - 8} H${x + 9.6} V${yy + 10} H${x - 10.4} Z`
    const top = `M${x - 10.4} ${yy - 8} L${x - 6.6} ${yy - 12.4} H${x + 13.4} L${x + 9.6} ${yy - 8} Z`
    const side = `M${x + 9.6} ${yy - 8} L${x + 13.4} ${yy - 12.4} V${yy + 5.6} L${x + 9.6} ${yy + 10} Z`
    return { ds: [front, top, side], el: <g key={k}>
      <path d={side} fill={SIDE} stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d={top} fill={TOP} stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d={front} fill={FRONT} stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
      {strew(x - 9, yy - 6.6, x + 8.6, yy + 8.6, 3, 3 + k).map(([gx, gy], i) => <ellipse key={i} cx={gx} cy={gy} rx={0.7} ry={0.45} fill={i % 3 ? GRAIN : PALE} />)}
      {strew(x - 7, yy - 11.4, x + 11, yy - 9, 2.6, 7 + k).map(([gx, gy], i) => <ellipse key={`t${i}`} cx={gx} cy={gy} rx={0.6} ry={0.36} fill={PALE} />)}
    </g> }
  }
  const s = [one(30, 0), one(60, 1), one(90, 2)]
  return <g><Rim ds={s.flatMap((x) => x.ds)} /><PStick x0={6} y0={66} x1={122} y1={60} />{s.map((x) => x.el)}</g>
}
/** a pod printed (a pepper, an okra): along its bowed line, its shade along the underside, its light along the top, its cap and stem at the
 * end; marks over it (its wrinkles, its ridges) */
function pod(c: Ctx, a: Along, k: number, { fill, shade, lit, cap, marks }: { fill: string; shade: string; lit: string; cap: string; marks?: ReactNode }) {
  const [ex, ey] = a.at(1), [qx, qy] = a.nrm(1), dx = qy, dy = -qx
  const capD = `M${(ex + qx * a.hw(0.93) * 1.1).toFixed(2)} ${(ey + qy * a.hw(0.93) * 1.1).toFixed(2)} Q${(ex + dx * 4.6).toFixed(2)} ${(ey + dy * 4.6).toFixed(2)} ${(ex - qx * a.hw(0.93) * 1.1).toFixed(2)} ${(ey - qy * a.hw(0.93) * 1.1).toFixed(2)} Q${(ex - dx * 1.6).toFixed(2)} ${(ey - dy * 1.6).toFixed(2)} ${(ex + qx * a.hw(0.93) * 1.1).toFixed(2)} ${(ey + qy * a.hw(0.93) * 1.1).toFixed(2)} Z`
  const stem = `M${(ex + dx * 3.6).toFixed(2)} ${(ey + dy * 3.6).toFixed(2)} q${(dx * 4 - qx * 2).toFixed(2)} ${(dy * 4 - qy * 2).toFixed(2)} ${(dx * 6 - qx * 5).toFixed(2)} ${(dy * 6 - qy * 5).toFixed(2)}`
  return { ds: [longD(a), capD], el: <g key={k}>
    <path d={stem} fill="none" stroke={PAPER} strokeWidth={2.2 + 2.8} strokeLinecap="round" />
    <path d={stem} fill="none" stroke={PI} strokeWidth={2.4} strokeLinecap="round" />
    <path d={stem} fill="none" stroke={cap} strokeWidth={1.1} strokeLinecap="round" />
    <PForm c={c} d={longD(a)} fill={fill} on={<>
      <path d={underD(a, 0.28)} fill={shade} />
      <path d={alongD(a, -0.55, 0.12, 0.84)} fill="none" stroke={lit} strokeWidth={1.3} strokeLinecap="round" />
      {marks}
    </>} />
    <path d={capD} fill={cap} stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
  </g> }
}
/** shishito (item 1305): a little heap of them, short and plump, blunt at the tip, a crease or two along each and wrinkled across, their caps
 * and stems */
function ShishitoArt({ c }: { c: Ctx }) {
  // (blunt at the tip, fullest past the middle, narrowing into its cap)
  const prof = (w: number) => (t: number) => w * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, t * 0.8))) * Math.sqrt(Math.min(1, t * 5)) * Math.sqrt(Math.min(1, (1 - t) * 12))
  const ps = [along(14, 52, 58, 46.6, -1.4, prof(6.2)), along(62, 50.6, 104, 44.4, 1.2, prof(6)),
    along(8, 70.4, 52, 65, 1.2, prof(6.4)), along(50, 75, 96, 68.4, -1.3, prof(6.6))]
  const ws = ps.map((a, k) => pod(c, a, k, { fill: '#68a947', shade: '#4f8a35', lit: '#a2d47c', cap: '#86a84e', marks: <>
    {[-0.15, 0.42].map((s, i) => <path key={`c${i}`} d={alongD(a, s, 0.08, 0.86)} fill="none" stroke="#4a8431" strokeWidth={0.6} strokeLinecap="round" />)}
    {[0.22, 0.4, 0.58, 0.74].map((t, i) => <path key={i} d={acrossD(a, t, i % 2 ? -0.75 : -0.1, i % 2 ? -0.2 : 0.5)} fill="none" stroke="#4a8431" strokeWidth={0.55} strokeLinecap="round" />)}
  </> }))
  return <g><Rim ds={ws.flatMap((w) => w.ds)} />{ws.map((w) => w.el)}</g>
}
/** king oyster mushrooms (item 1305): two lying, each a thick white stem (its fibres along it, its gills running down from the cap) and a
 * small flat brown cap at its end */
function KingOysterArt({ c }: { c: Ctx }) {
  const STEM = '#f2eada', SHADE = '#ddd0b5', FIBRE = '#e2d6be', CAP = '#b8916a', CAPD = '#94704d'
  const one = (x0: number, y0: number, x1: number, y1: number, w: number, k: number) => {
    const a = along(x0, y0, x1, y1, -0.8, (t) => w * (1.08 - 0.22 * t) * Math.sqrt(Math.min(1, t * 9)))
    const [ex, ey] = a.at(1), [qx, qy] = a.nrm(1), dx = qy, dy = -qx, R = w * 1.75
    const cap = `M${(ex + qx * R - dx * 1).toFixed(2)} ${(ey + qy * R - dy * 1).toFixed(2)} C${(ex + qx * R * 0.9 + dx * 6.4).toFixed(2)} ${(ey + qy * R * 0.9 + dy * 6.4).toFixed(2)} ${(ex - qx * R * 0.9 + dx * 6.4).toFixed(2)} ${(ey - qy * R * 0.9 + dy * 6.4).toFixed(2)} ${(ex - qx * R - dx * 1).toFixed(2)} ${(ey - qy * R - dy * 1).toFixed(2)} C${(ex - qx * R * 0.5 + dx * 1.4).toFixed(2)} ${(ey - qy * R * 0.5 + dy * 1.4).toFixed(2)} ${(ex + qx * R * 0.5 + dx * 1.4).toFixed(2)} ${(ey + qy * R * 0.5 + dy * 1.4).toFixed(2)} ${(ex + qx * R - dx * 1).toFixed(2)} ${(ey + qy * R - dy * 1).toFixed(2)} Z`
    return { ds: [longD(a), cap], el: <g key={k}>
      <PForm c={c} d={longD(a)} fill={STEM} on={<>
        <path d={underD(a, 0.3)} fill={SHADE} />
        {[-0.5, -0.1, 0.55].map((s, i) => <path key={i} d={alongD(a, s, 0.08, 0.8)} fill="none" stroke={FIBRE} strokeWidth={0.7} />)}
        {[-0.7, -0.35, 0, 0.35, 0.7].map((s, i) => <path key={`g${i}`} d={`M${onA(a, 0.8, s).map((v) => v.toFixed(2)).join(' ')} L${onA(a, 1, s * 1.2).map((v) => v.toFixed(2)).join(' ')}`} fill="none" stroke="#cbbb98" strokeWidth={0.6} />)}
      </>} />
      <PForm c={c} d={cap} fill={CAP} sw={FW} on={<path d={`M${(ex + dx * 3.4 - qx * R).toFixed(2)} ${(ey + dy * 3.4 - qy * R).toFixed(2)} L${(ex + dx * 9 - qx * R).toFixed(2)} ${(ey + dy * 9 - qy * R).toFixed(2)} L${(ex + dx * 9 + qx * R).toFixed(2)} ${(ey + dy * 9 + qy * R).toFixed(2)} L${(ex + dx * 3.4 + qx * R).toFixed(2)} ${(ey + dy * 3.4 + qy * R).toFixed(2)} Z`} fill={CAPD} />} />
    </g> }
  }
  const s = [one(12, 54, 84, 50, 7.4, 0), one(26, 74, 100, 69, 7.8, 1)]
  return <g><Rim ds={s.flatMap((x) => x.ds)} />{s.map((x) => x.el)}</g>
}
/** asparagus (item 1305): a bundle of five green spears, their tips budded (a touch of purple) and scaled along them, their cut ends pale,
 * a red tape round them */
function AsparagusArt({ c }: { c: Ctx }) {
  const GREEN = '#78ab4c', SHADE = '#5e9139', SCALE = '#4b7a2e', TIP = '#6b8f3e', PURPLE = '#7c5a78', CUT = '#e2ebc7'
  const prof = (t: number) => (t < 0.8 ? 3.1 : t < 0.9 ? 3.1 + (t - 0.8) * 4 : 3.5 * Math.sqrt(Math.max(0, (1 - t) / 0.1)))
  const sp = [[10, 50, 112, 44], [8, 57, 116, 53], [11, 64, 113, 62], [8, 71, 115, 71], [12, 78, 110, 80]].map(([x0, y0, x1, y1]) => along(x0, y0, x1, y1, -0.6, prof))
  return (
    <g>
      <Rim ds={[...sp.map(longD), 'M26 45 L34 45 L35 84 L27 84 Z']} />
      {sp.map((a, k) => (
        <g key={k}>
          <PForm c={c} d={longD(a)} fill={GREEN} sw={FW} on={<>
            <path d={underD(a, 0.2)} fill={SHADE} />
            <path d={`M${pp([...a.side(-1.2).filter((_, i) => a.ts[i] > 0.84), ...a.side(1.2).filter((_, i) => a.ts[i] > 0.84).reverse()])} Z`} fill={TIP} />
            {[0.88, 0.92, 0.96].map((t, i) => <path key={i} d={acrossD(a, t, -1, 1)} fill="none" stroke={PURPLE} strokeWidth={0.7} />)}
            {[0.3, 0.46, 0.6, 0.72].map((t, i) => { const [x, y] = onA(a, t, i % 2 ? 0.5 : -0.5); return <path key={`s${i}`} d={`M${(x - 1.6).toFixed(2)} ${(y + (i % 2 ? -1 : 1)).toFixed(2)} L${x.toFixed(2)} ${y.toFixed(2)} L${(x + 1.8).toFixed(2)} ${(y + (i % 2 ? -1 : 1) * 0.4).toFixed(2)}`} fill="none" stroke={SCALE} strokeWidth={0.6} /> })}
          </>} />
          <path d={ell(a.at(0)[0], a.at(0)[1], 1.1, 3)} fill={CUT} stroke={PI} strokeWidth={0.6} />
        </g>
      ))}
      <path d="M26 45 L34 45 L35 84 L27 84 Z" fill="#cf4a3a" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      {line('M28.6 46 L29.6 83', '#e88a7c', 0.8)}
    </g>
  )
}
/** okra (item 1305): three pods, ridged and tapering to a curled tip, fuzzed, their pale caps */
function OkraArt({ c }: { c: Ctx }) {
  const prof = (w: number) => (t: number) => w * Math.pow(Math.min(1, t / 0.86), 0.8) * Math.sqrt(Math.min(1, (1 - t) * 14))
  const ps = [along(12, 56, 86, 49, -2, prof(7)), along(22, 70, 100, 64, 1.6, prof(7.4)), along(36, 83, 112, 77, -1.4, prof(6.6))]
  const ws = ps.map((a, k) => pod(c, a, k, { fill: '#6aa84a', shade: '#538f37', lit: '#94c870', cap: '#a8cc72', marks: <>
    {[-0.45, 0.2, 0.7].map((s, i) => <path key={i} d={alongD(a, s, 0.06, 0.9)} fill="none" stroke="#467c2e" strokeWidth={0.7} />)}
    {strewOn(a, 3, 21 + k).map(([x, y], i) => <circle key={`f${i}`} cx={x} cy={y} r={0.34} fill="#c8e4a8" opacity={0.9} />)}
  </> }))
  return <g><Rim ds={ws.flatMap((w) => w.ds)} />{ws.map((w) => w.el)}</g>
}
/** Japanese leeks (item 1305): two, each its long white shaft from its roots, greening toward its leaves, the leaves parting at the right; the
 * one behind a little higher */
function NegiArt({ c }: { c: Ctx }) {
  const WHITE = '#f4f2e4', SHADE = '#e0dfc6', PALE = '#e3eebf', GREENING = '#cde29c', LEAF = '#5f9e42', LEAFD = '#4a8433', LEAFL = '#8fc66c'
  const one = (dx: number, dy: number, s: number, k: number) => {
    const shaft = along(12 + dx, 72 + dy, 80 + dx, 62 + dy, -0.6, (t) => 7.8 * s * Math.sqrt(Math.min(1, t * 10)))
    const leaf = (x0: number, y0: number, ex: number, ey: number, bow: number, w: number) =>
      along(x0 + dx, y0 + dy, x0 + dx + ex * s, y0 + dy + ey * s, bow, (t) => w * s * (1 - 0.55 * t) * Math.sqrt(Math.min(1, (1 - t) * 8)))
    const leaves = [leaf(78, 61.2, 40, -14.2, -1.6, 4.8), leaf(78, 64.8, 41, 3.2, 1.4, 4.6), leaf(76, 62, 26, -17, -2, 3.8)]
    const [rx, ry] = shaft.at(0)
    const roots = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.62 + (i / 8) * 0.8); return `M${rx.toFixed(2)} ${(ry - 4.4 + i * 1.1).toFixed(2)} q${(Math.cos(a) * 3).toFixed(2)} ${(Math.sin(a) * 2).toFixed(2)} ${(Math.cos(a) * 7.4).toFixed(2)} ${(Math.sin(a) * 5).toFixed(2)}` }).join(' ')
    return { ds: [longD(shaft), ...leaves.map(longD)], roots, el: <g key={k}>
      <path d={roots} fill="none" stroke="#bfae86" strokeWidth={0.7} strokeLinecap="round" />
      {leaves.map((a, j) => <PForm key={j} c={c} d={longD(a)} fill={LEAF} sw={FW} on={<><path d={underD(a, 0.15)} fill={LEAFD} /><path d={alongD(a, -0.5, 0.06, 0.8)} fill="none" stroke={LEAFL} strokeWidth={1} strokeLinecap="round" /></>} />)}
      <PForm c={c} d={longD(shaft)} fill={WHITE} on={<>
        <path d={`M${pp([...shaft.side(-1.2).filter((_, i) => shaft.ts[i] > 0.62), ...shaft.side(1.2).filter((_, i) => shaft.ts[i] > 0.62).reverse()])} Z`} fill={PALE} />
        <path d={`M${pp([...shaft.side(-1.2).filter((_, i) => shaft.ts[i] > 0.84), ...shaft.side(1.2).filter((_, i) => shaft.ts[i] > 0.84).reverse()])} Z`} fill={GREENING} />
        <path d={underD(shaft, 0.3)} fill={SHADE} opacity={0.7} />
        {[-0.45, 0.1].map((s2, i) => <path key={i} d={alongD(shaft, s2, 0.08, 0.95)} fill="none" stroke="#dcdac2" strokeWidth={0.7} />)}
      </>} />
      <path d={ell(rx + 0.6, ry, 1.8, 6.2 * s)} fill="#e6dcbc" stroke={PI} strokeWidth={0.7} />
    </g> }
  }
  const ls = [one(6, -11, 0.86, 0), one(0, 3, 1, 1)]
  return (
    <g>
      <path d={ls.map((l) => l.roots).join(' ')} fill="none" stroke={PAPER} strokeWidth={0.7 + 2.8} strokeLinecap="round" />
      <Rim ds={ls.flatMap((l) => l.ds)} />
      {ls.map((l) => l.el)}
    </g>
  )
}
/** carrots (item 1305): two, their shoulders broad and their tops cut to a few feathery fronds, tapering to a point, ringed with fine lines,
 * a root hair or two */
function CarrotArt({ c }: { c: Ctx }) {
  const ORANGE = '#ee8b34', SHADE = '#d26d24', RING = '#bf6118', TOP = '#6aa84a'
  const prof = (w: number) => (t: number) => (w * Math.pow(1 - t, 0.8) + 0.5) * Math.sqrt(Math.min(1, t * 9))
  const cs = [along(22, 52, 110, 45, -1.4, prof(8)), along(16, 70, 106, 76, 1.2, prof(8.6))]
  const fronds = [[22, 51, 8, 37], [21, 53, 4, 48], [16, 68, 4, 60], [17, 71, 3, 76]]
  return (
    <g>
      <g fill="none" stroke={PAPER} strokeWidth={1.4 + 2.8} strokeLinecap="round">{fronds.map(([x0, y0, x1, y1], i) => <path key={i} d={`M${x0} ${y0} L${x1} ${y1}`} />)}</g>
      <Rim ds={cs.map(longD)} />
      {fronds.map(([x0, y0, x1, y1], i) => (
        <g key={`f${i}`}>
          <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={PI} strokeWidth={1.6} strokeLinecap="round" />
          <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={TOP} strokeWidth={0.7} strokeLinecap="round" />
          {[0.35, 0.6, 0.85].map((t, j) => { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; return <path key={j} d={`${ell(x - 1.4, y - 1.4, 1.5, 1)} ${ell(x + 1.4, y + 1.2, 1.5, 1)}`} fill={TOP} stroke={PI} strokeWidth={0.45} /> })}
        </g>
      ))}
      {cs.map((a, k) => (
        <PForm key={k} c={c} d={longD(a)} fill={ORANGE} on={<>
          <path d={underD(a, 0.25)} fill={SHADE} />
          {[0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.88].map((t, i) => <path key={i} d={acrossD(a, t, i % 2 ? -0.95 : 0.2, i % 2 ? -0.3 : 0.95)} fill="none" stroke={RING} strokeWidth={0.7} strokeLinecap="round" />)}
          <path d={alongD(a, -0.55, 0.06, 0.6)} fill="none" stroke="#f6aa64" strokeWidth={1.2} strokeLinecap="round" />
        </>} />
      ))}
      {cs.map((a, k) => [0.36, 0.62].map((t, i) => { const [x, y] = onA(a, t, k ? 1 : -1); return <path key={`h${k}${i}`} d={`M${x.toFixed(2)} ${y.toFixed(2)} l${k ? 1.6 : 1.4} ${k ? 2.4 : -2.6}`} stroke={PI} strokeWidth={0.5} strokeLinecap="round" /> }))}
    </g>
  )
}
/** a daikon (item 1305): one lying long, white, green at its shoulder, its leaves cut short and fanned, tapering to its root; faint rings, the
 * pits of its root hairs */
function DaikonArt({ c }: { c: Ctx }) {
  const WHITE = '#f6f3e6', SHADE = '#e2ddc8', GREEN = '#d3e6ae', LEAF = '#6aa84a', LEAFD = '#548f38'
  const a = along(24, 60, 116, 66, 0.6, (t) => 11.4 * (t < 0.5 ? 1 : 1 - Math.pow((t - 0.5) / 0.5, 1.5) * 0.94) * Math.sqrt(Math.min(1, t * 7)))
  const leaves = [lump(16, 44, 9.6, 4.2, [1, 0.9, 1.08, 0.86, 1, 0.9, 1.08, 0.86], -0.75), lump(11, 55, 9.6, 4.2, [1, 0.9, 1.08, 0.86, 1, 0.9, 1.08, 0.86], -0.15), lump(14, 68, 9, 4, [1, 0.9, 1.08, 0.86, 1, 0.9, 1.08, 0.86], 0.45)]
  return (
    <g>
      <Rim ds={[longD(a), ...leaves]} />
      {leaves.map((d, k) => <PForm key={k} c={c} d={d} fill={LEAF} sw={FW} on={<path d={`M0 ${50 + k * 12} L40 ${54 + k * 12} V100 H0 Z`} fill={LEAFD} opacity={0.6} />} />)}
      {line('M24 56 L12 45 M24 59 L8 55 M24 62 L10 68', '#3f7135', 0.7)}
      <PForm c={c} d={longD(a)} fill={WHITE} on={<>
        <path d={`M${pp([...a.side(-1.2).filter((_, i) => a.ts[i] < 0.2), ...a.side(1.2).filter((_, i) => a.ts[i] < 0.2).reverse()])} Z`} fill={GREEN} />
        <path d={underD(a, 0.35)} fill={SHADE} />
        {[0.3, 0.42, 0.55, 0.68].map((t, i) => <path key={i} d={acrossD(a, t, -0.8, -0.2)} fill="none" stroke="#e4dfca" strokeWidth={0.7} />)}
        {[0.34, 0.5, 0.64, 0.76, 0.86].map((t, i) => { const [x, y] = onA(a, t, i % 2 ? 0.6 : 0.1); return <path key={`p${i}`} d={`M${(x - 1.2).toFixed(2)} ${y.toFixed(2)} h2.4`} stroke="#cfc8ae" strokeWidth={0.6} strokeLinecap="round" /> })}
      </>} />
      {line(`M${a.at(1)[0].toFixed(2)} ${a.at(1)[1].toFixed(2)} q3 0.6 5 2.4`, PI, 0.6)}
    </g>
  )
}
/** a polygon with its corners rounded `r` (each corner a curve from `r` before it to `r` after it) */
const roundPoly = (p: number[][], r: number) => {
  const n = p.length, f = (v: number) => v.toFixed(1)
  const cut = (a: number[], b: number[]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(r, l / 2) / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }
  let d = ''
  p.forEach((q, i) => {
    const a = cut(q, p[(i - 1 + n) % n]), b = cut(q, p[(i + 1) % n])
    d += `${i ? ' L' : 'M'}${f(a[0])} ${f(a[1])} Q${f(q[0])} ${f(q[1])} ${f(b[0])} ${f(b[1])}`
  })
  return `${d} Z`
}
/** kirimochi (item 1305): a little stack of rice cakes, soft-edged blocks (two lying, one leant on them), their tops a soft white dusted with
 * starch, their sides a little warmer, the dust fallen round them */
function MochiArt({ c }: { c: Ctx }) {
  const TOP = '#fdf9ef', FRONT = '#f1e9d6', SIDE = '#e3d8bd', EDGE = '#d3c6a6', DUST = '#e7dec8'
  // (a block from its front's bottom left corner (x, y), `w` wide, `h` high, `dx`, `dy` deep, turned `rot` about that corner)
  const one = (x: number, y: number, w: number, h: number, dx: number, dy: number, rot: number, k: number) => {
    const r = (rot * Math.PI) / 180, P = (px: number, py: number) => [x + px * Math.cos(r) - py * Math.sin(r), y + px * Math.sin(r) + py * Math.cos(r)]
    const out = roundPoly([P(0, 0), P(w, 0), P(w + dx, -dy), P(w + dx, -dy - h), P(dx, -dy - h), P(0, -h)], 3)
    const top = roundPoly([P(0, -h), P(w, -h), P(w + dx, -dy - h), P(dx, -dy - h)], 2.6)
    const side = `M${P(w, -h).map((v) => v.toFixed(2)).join(' ')} L${P(w + dx, -dy - h).map((v) => v.toFixed(2)).join(' ')} L${P(w + dx + 4, -dy - h).map((v) => v.toFixed(2)).join(' ')} L${P(w + dx + 4, 4).map((v) => v.toFixed(2)).join(' ')} L${P(w, 4).map((v) => v.toFixed(2)).join(' ')} Z`
    const [ax, ay] = P(0, -h), [bx, by] = P(w, -h), [cx, cy] = P(w + dx, -dy - h), [ex, ey] = P(w, 0)
    const [tx0, ty0] = P(dx * 0.2 + 2, -h - dy * 0.8), [tx1, ty1] = P(w + dx * 0.5 - 2, -h - dy * 0.15)
    return { d: out, el: <PForm key={k} c={c} d={out} fill={FRONT} on={<>
      <path d={side} fill={SIDE} />
      <path d={top} fill={TOP} />
      {strew(Math.min(tx0, tx1), Math.min(ty0, ty1), Math.max(tx0, tx1), Math.max(ty0, ty1), 3.4, 5 + k).map(([px, py], i) => <circle key={i} cx={px} cy={py} r={0.55} fill={DUST} />)}
      {/* (its edges soft: drawn faint, not inked) */}
      <path d={`M${(ax + 1.4).toFixed(2)} ${ay.toFixed(2)} L${(bx - 0.6).toFixed(2)} ${by.toFixed(2)} L${cx.toFixed(2)} ${cy.toFixed(2)} M${bx.toFixed(2)} ${(by + 0.6).toFixed(2)} L${ex.toFixed(2)} ${(ey - 1.6).toFixed(2)}`} fill="none" stroke={EDGE} strokeWidth={0.8} strokeLinecap="round" strokeLinejoin="round" />
    </>} /> }
  }
  const s = [one(12, 80, 30, 9, 7, 9.6, 0, 0), one(48, 82, 30, 9, 7, 9.6, 0, 1), one(30, 66.4, 30, 9, 7, 9.6, -7, 2), one(84, 78, 26, 8.4, 6.4, 9, 4, 3)]
  const dust = strew(8, 82, 118, 86, 3.2, 41).filter(([x], i) => i % 3 !== 1 && (x < 14 || x > 40))
  return (
    <g>
      <Rim ds={s.map((x) => x.d)} />
      {s.map((x) => x.el)}
      {dust.map(([x, y], i) => <circle key={`f${i}`} cx={x} cy={y} r={i % 2 ? 0.45 : 0.6} fill="#fffaf0" opacity={0.9} />)}
    </g>
  )
}
/** a bowl of miso soup (item 1305): a black lacquered bowl, red inside its rim, the miso's cloudy brown with tofu, wakame and rings of leek,
 * steam over it */
function MisoArt({ c }: { c: Ctx }) {
  const bowl = 'M33 52 C33 67 46 79 64 79 C82 79 95 67 95 52 Z', foot = 'M53 77.6 L51.6 84.4 H76.4 L75 77.6 Z', rim = ell(64, 52, 31, 8.8)
  const steam = 'M50 44 c-3 -3 2 -5 -1 -8.6 M64 42.6 c-3 -3 2 -5 -1 -8.6 M78 44 c-3 -3 2 -5 -1 -8.6'
  return (
    <g>
      <path d={steam} fill="none" stroke={PAPER} strokeWidth={1 + 2.8} strokeLinecap="round" />
      <Rim ds={[bowl, foot, rim]} />
      <path d={steam} fill="none" stroke="#b9b0a2" strokeWidth={1} strokeLinecap="round" />
      <PForm c={c} d={foot} fill="#2e211d" sw={FW} />
      <PForm c={c} d={bowl} fill="#3a2a25" on={<><path d="M80 50 C84 62 80 72 70 79 H98 V50 Z" fill="#2a1d19" />{line('M40 58 C44 66 50 71 56 73.6', '#5a4740', 1.2)}</>} />
      <path d={rim} fill="#9c3024" stroke={PI} strokeWidth={FW} />
      <PForm c={c} d={ell(64, 52.8, 27.4, 6.8)} fill="#c98a42" sw={0.8} on={<>
        <path d={ell(67, 55.6, 27.4, 6.8)} fill="#b47a36" />
        {[[50, 51.6], [70, 54.4], [79, 51.2]].map(([x, y], i) => <path key={i} d={`M${x - 3.6} ${y - 1.6} L${x + 3.2} ${y - 2.2} L${x + 4} ${y + 1.6} L${x - 2.8} ${y + 2.2} Z`} fill="#fbf6ea" stroke={PI} strokeWidth={0.6} />)}
        {[[58, 54.6, 4.4, 1.8], [86, 54, 3.6, 1.5], [44, 54.4, 3.4, 1.4]].map(([x, y, rx, ry], i) => <path key={`w${i}`} d={ell(x, y, rx, ry)} fill="#3f5a2e" stroke={PI} strokeWidth={0.5} />)}
        {[[62, 50.2], [74, 51], [54, 52.4], [91, 52]].map(([x, y], i) => <path key={`n${i}`} d={ell(x, y, 1.6, 0.9)} fill="#86b85a" stroke="#4f7e34" strokeWidth={0.5} />)}
      </>} />
    </g>
  )
}
/** a bonito flake (katsuobushi): a thin shaving, ruffled at its edge, at (x, y), `s` big, turned `rot` (radians); `dx`, `dy` it moved */
const flake = (x: number, y: number, s: number, rot: number, k: number, dx = 0, dy = 0) =>
  lump(x + dx, y + dy, 5.6 * s, 3.2 * s, [1, 0.9, 1.04, 0.86, 1, 0.9, 1.05, 0.85, 0.98, 0.9, 1.03, 0.87].map((v, i) => v + (((i + k) * 7) % 5) * 0.02), rot)
/** tamagoyaki's dashi (item 1305): a glass jug of amber dashi (bonito flakes floating), a little dish heaped with bonito flakes beside it */
function DashiArt({ c }: { c: Ctx }) {
  const GLASS = '#e6efe9', DASHI = '#dca04a', DASHID = '#c4883a', FLAKES = [['#f7e2d2', '#e6bda3'], ['#efcfb8', '#dbab8e'], ['#f3d9c6', '#e2b498']]
  const jug = 'M58 40 H90 L91.4 44 C91.6 58 91 72 90 82.4 C89.8 85 88 86.4 85.4 86.4 H62.6 C60 86.4 58.2 85 58 82.4 C57 72 56.4 58 56.6 44 L54.4 40.6 Z'
  const handle = 'M90.6 50 C99 50 101.6 54 101.6 61 C101.6 68 98.6 72.6 90.4 72.8 L90.6 68.2 C95.4 68 97 65.4 97 61 C97 56.6 95.6 54.6 90.6 54.6 Z'
  // (a small white dish, its rim seen a little from above, the flakes heaped high in it, fluffy, each lit at its top left)
  const dish = 'M8 78.4 C8 75.6 18 74 30 74 C42 74 52 75.6 52 78.4 C51 83.4 42 86.6 30 86.6 C18 86.6 9 83.4 8 78.4 Z'
  const fl = [[15, 75.4, 0.9, -0.2], [24, 76.2, 0.95, 0.3], [34, 75.8, 0.9, -0.4], [43, 75.6, 0.85, 0.5], [19, 70.8, 0.9, 0.6], [29, 70.4, 0.95, -0.3],
    [39, 70.6, 0.9, 0.2], [24, 65.8, 0.9, -0.6], [34, 65.4, 0.92, 0.4], [44, 70, 0.8, -0.9], [29, 61, 0.88, 0.1], [14, 70.6, 0.75, 1.1], [37, 61.6, 0.78, -0.5]]
  return (
    <g>
      <Rim ds={[jug, handle, dish, ...fl.map(([x, y, s2, r], k) => flake(x, y, s2, r, k))]} />
      <PForm c={c} d={handle} fill={GLASS} sw={FW} />
      <PForm c={c} d={jug} fill={GLASS} on={<>
        <path d="M50 52.6 C62 51.4 80 53.6 96 52.4 V90 H50 Z" fill={DASHI} />
        <path d="M78 50 V90 H96 V50 Z" fill={DASHID} opacity={0.6} />
        {[[66, 56], [74, 58.4], [82, 55.6], [70, 64]].map(([x, y], i) => <path key={i} d={`M${x - 2} ${y} q2 -1.8 4 0`} fill="none" stroke="#f2cdb2" strokeWidth={0.9} />)}
        {line('M61 47 V80', '#ffffff', 1.4)}
        {line('M84 60 h4 M84 68 h4 M84 76 h4', '#8b6a3a', 0.6)}
      </>} />
      <PForm c={c} d={dish} fill="#f7f3ea" on={<path d={ell(30, 82.6, 22, 5)} fill="#e4ddcf" />} />
      {fl.map(([x, y, s2, r], k) => <PForm key={k} c={c} d={flake(x, y, s2, r, k)} fill={FLAKES[k % 3][1]} sw={0.6} on={<path d={flake(x, y, s2, r, k, -1, -1.1)} fill={FLAKES[k % 3][0]} />} />)}
    </g>
  )
}
/** chicken rice's makings (item 1305): a dish of diced chicken and onion, a bottle of ketchup standing beside it */
function ChickenRiceArt({ c }: { c: Ctx }) {
  const dish = 'M10 70 C10 64 28 61.4 46 61.4 C64 61.4 82 64 82 70 C82 76.6 66 81.4 46 81.4 C26 81.4 10 76.6 10 70 Z'
  const bottle = 'M94 36.4 H100 L101 41 C106 43 108.6 47 108.6 52 V83 C108.6 85.6 106.6 87 104 87 H90 C87.4 87 85.4 85.6 85.4 83 V52 C85.4 47 88 43 93 41 Z'
  const bits = [[26, 66, 'c'], [34, 63.6, 'o'], [42, 66.6, 'c'], [52, 64, 'o'], [60, 67, 'c'], [30, 70.4, 'o'], [48, 70, 'c'], [66, 64.6, 'o'], [38, 72.2, 'c'], [58, 72, 'o'], [72, 68.4, 'c'], [20, 69, 'c']] as const
  return (
    <g>
      <Rim ds={[dish, bottle]} />
      <PForm c={c} d={dish} fill="#f6f1e6" on={<path d={ell(46, 74.4, 36, 8)} fill="#e6dcc8" />} />
      <path d={ell(46, 69, 30, 6.4)} fill="#ece3d0" stroke="#d6c9ae" strokeWidth={0.6} />
      {bits.map(([x, y, k], i) => k === 'c'
        ? <path key={i} d={`M${x - 3} ${y - 2.4} L${x + 3.2} ${y - 2.8} L${x + 3.6} ${y + 2.2} L${x - 2.6} ${y + 2.6} Z`} fill="#f0b6a0" stroke={PI} strokeWidth={0.6} strokeLinejoin="round" />
        : <path key={i} d={`M${x - 2} ${y - 1.6} L${x + 2.2} ${y - 1.8} L${x + 2.4} ${y + 1.6} L${x - 1.8} ${y + 1.8} Z`} fill="#fbf7e8" stroke="#b5a98a" strokeWidth={0.55} strokeLinejoin="round" />)}
      <PForm c={c} d={bottle} fill="#d83a2a" on={<>
        <path d="M100 40 C105 44 108.6 47 108.6 52 V90 H100 Z" fill="#b82c20" />
        <path d="M84 58 H110 V74 H84 Z" fill={PAPER} />
        <path d="M84 72 H110 V74 H84 Z" fill="#e5c34a" />
      </>} />
      <path d="M93 36.4 H101 L100.4 31.6 C99.4 30 94.6 30 93.6 31.6 Z" fill="#f4efe2" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d={ell(97, 64.4, 5.2, 4)} fill="#d83a2a" stroke={PI} strokeWidth={0.6} />
      <path d="M95.4 64.6 q1.6 -2.6 3.2 0 q-1.6 1.6 -3.2 0 Z" fill="#6aa84a" />
    </g>
  )
}
/** a hand roll's makings (item 1305): a sheet of nori, vinegared rice spread on its half, a strip of salmon and sticks of cucumber laid
 * across it */
function HandRollArt({ c }: { c: Ctx }) {
  const nori = 'M10 50 L104 41.6 L110 80 L16 88 Z'
  const rice = smooth([[14, 56], [24, 51], [40, 49.6], [54, 50], [58, 58], [58, 72], [56, 82], [40, 84.4], [24, 85], [17, 80], [15, 68]])
  const salmon = along(24, 72, 100, 56, -1, (t) => 4.4 * Math.sqrt(Math.min(1, t * 12, (1 - t) * 12)))
  const cukes = [along(26, 63.6, 98, 48, -0.8, (t) => 2.2 * Math.sqrt(Math.min(1, t * 12, (1 - t) * 12))), along(30, 80, 104, 64.4, -0.8, (t) => 2.2 * Math.sqrt(Math.min(1, t * 12, (1 - t) * 12)))]
  return (
    <g>
      <Rim ds={[nori]} />
      <PForm c={c} d={nori} fill="#26352c" on={<>
        {[0, 1, 2, 3, 4, 5].map((k) => line(`M${10 + k * 17} ${50 - k * 1.5} L${16 + k * 17} ${88 - k * 1.5}`, '#34463a', 0.7, k))}
        <Screen c={c} x={8} y={40} w={104} h={50} step={3.4} r={0.42} fill="#3d5244" />
      </>} />
      <PForm c={c} d={rice} fill="#fbf8ee" sw={FW} on={<>
        <path d={smooth([[30, 70], [44, 64], [60, 66], [60, 90], [26, 90]])} fill="#ece5d2" />
        {strew(16, 51, 58, 84, 3.4, 13).map(([x, y], i) => <path key={i} d={ell(x, y, 0.9, 0.5)} fill="none" stroke="#ddd3bc" strokeWidth={0.45} />)}
      </>} />
      {cukes.map((a, k) => <PForm key={k} c={c} d={longD(a)} fill="#3f8a34" sw={FW} on={<><path d={alongD(a, 0.1, 0.04, 0.96)} fill="none" stroke="#d8e8b4" strokeWidth={1.6} /><path d={alongD(a, 0.1, 0.04, 0.96)} fill="none" stroke="#b9d68a" strokeWidth={0.5} /></>} />)}
      <PForm c={c} d={longD(salmon)} fill="#f08a5c" on={<>
        <path d={underD(salmon, 0.4)} fill="#de7448" />
        {[0.16, 0.3, 0.44, 0.58, 0.72, 0.86].map((t, i) => <path key={i} d={acrossD(salmon, t, -1, 1)} fill="none" stroke="#fbe3d2" strokeWidth={0.9} transform={`rotate(-26 ${salmon.at(t)[0].toFixed(2)} ${salmon.at(t)[1].toFixed(2)})`} />)}
      </>} />
    </g>
  )
}
/** (item 1673) edamame: five salted pods in a heap, each swelling over its three beans and pinched between them, flecks of salt on them */
function EdamameArt({ c }: { c: Ctx }) {
  const beans = (w: number) => (t: number) => w * (0.62 + 0.38 * Math.abs(Math.sin(Math.PI * 3 * t))) * Math.sqrt(Math.min(1, t * 8, (1 - t) * 8))
  const ps = [along(12, 60, 56, 52, -1.6, beans(7)), along(60, 54, 108, 50, 1.4, beans(7)), along(16, 80, 60, 74, 1.2, beans(7.2)),
    along(58, 78, 104, 72, -1.2, beans(7)), along(36, 66, 82, 64, 1.6, beans(7.4))]
  const ws = ps.map((a, k) => {
    const d = longD(a)
    return { ds: [d], el: <PForm key={k} c={c} d={d} fill="#74b043" on={<>
      <path d={underD(a, 0.3)} fill="#5a9334" />
      <path d={alongD(a, -0.5, 0.1, 0.9)} fill="none" stroke="#a9d77e" strokeWidth={1.3} strokeLinecap="round" />
      {[1 / 3, 2 / 3].map((t, i) => <path key={i} d={acrossD(a, t, -0.9, 0.9)} fill="none" stroke="#4f8a2e" strokeWidth={0.6} />)}
      {dots(0, 30, 128, 100, 5.5, 31 + k, 0.45, '#f4f7ee', 0.9)}
    </>} /> }
  })
  return <g><Rim ds={ws.flatMap((w) => w.ds)} />{ws.map((w) => w.el)}</g>
}
/** (item 1673) chilled tofu: a white block, a little mound of yellow grated ginger on top, green rings of spring onion and pink-brown flakes of
 * bonito by it */
function HiyayakkoArt({ c }: { c: Ctx }) {
  const top = 'M30 50 L84 44 L104 56 L50 63 Z', front = 'M30 50 L50 63 L50 88 L30 76 Z', side = 'M50 63 L104 56 L104 80 L50 88 Z'
  const ginger = lump(70, 53, 7, 4, [1, 1.1, 0.9, 1.05, 0.95, 1.1, 0.9, 1])
  return (
    <g>
      <Rim ds={[top, front, side]} />
      <PForm c={c} d={side} fill="#efe8d4" sw={FW} />
      <PForm c={c} d={front} fill="#e2d9c0" sw={FW} />
      <PForm c={c} d={top} fill="#fbf8ee" sw={FW} />
      <PForm c={c} d={ginger} fill="#e9cf62" sw={FW} on={dots(60, 46, 80, 60, 2.4, 7, 0.5, '#c9a93c')} />
      {[[46, 54], [54, 50], [58, 57], [80, 58], [88, 53]].map(([x, y], i) => <path key={i} d={ell(x, y, 2.6, 1.6)} fill="#e6f1cf" stroke="#4f9a32" strokeWidth={1.1} />)}
      {[[40, 52, 20], [62, 47, -15], [86, 49, 35]].map(([x, y, r], i) => <path key={`k${i}`} d={`M${x - 4} ${y} q4 -3 8 0 q-4 2 -8 0 Z`} fill="#d79a72" stroke={PI} strokeWidth={0.6} transform={`rotate(${r} ${x} ${y})`} />)}
    </g>
  )
}
/** (item 1673) pickles: three half-moons of yellow takuan in a row, rounds of cucumber with their seeds, a heap of purple shibazuke */
function TsukemonoArt({ c }: { c: Ctx }) {
  const moons = [0, 1, 2].map((k) => `M${14 + k * 9} 82 A13 13 0 0 1 ${40 + k * 9} 82 Z`)
  const cukes = [[66, 76], [84, 80], [76, 62]]
  const shiba = lump(96, 54, 15, 9, [1, 1.1, 0.95, 1.08, 0.9, 1.1, 1, 0.92, 1.05, 0.95])
  return (
    <g>
      <Rim ds={[...moons, ...cukes.map(([x, y]) => ell(x, y, 10, 7)), shiba]} />
      {moons.map((d, i) => <PForm key={i} c={c} d={d} fill="#f2c93a" sw={FW} on={<path d={`M${18 + i * 9} 80 A9 9 0 0 1 ${36 + i * 9} 80`} fill="none" stroke="#f8e08a" strokeWidth={1.2} />} />)}
      <PForm c={c} d={shiba} fill="#8a2f5c" sw={FW} on={<>{dots(80, 44, 112, 64, 3.2, 17, 0.7, '#b0507e')}{dots(80, 44, 112, 64, 4.4, 23, 0.6, '#5e1d3e')}</>} />
      {cukes.map(([x, y], i) => <PForm key={`u${i}`} c={c} d={ell(x, y, 10, 7)} fill="#4f9a3a" sw={FW} on={<>
        <path d={ell(x, y, 7.6, 5.2)} fill="#dbe9b4" />
        {[0, 1, 2, 3, 4].map((j) => <circle key={j} cx={x + 3.4 * Math.cos(j * 1.256)} cy={y + 2.3 * Math.sin(j * 1.256)} r={0.7} fill="#b4c97a" />)}
      </>} />)}
    </g>
  )
}
/** egg-drop soup's stock (item 1305): a hammered yukihira pan of golden dashi, rings of green onion floating, its wooden handle */
function StockPotArt({ c }: { c: Ctx }) {
  const pan = 'M22 54 C22 69 34 79.6 52 79.6 C70 79.6 82 69 82 54 Z', rim = ell(52, 54, 30, 9.2)
  const handle = along(80, 60, 120, 48, 0, (t) => 3 * Math.sqrt(Math.min(1, (1 - t) * 10)))
  return (
    <g>
      <Rim ds={[pan, rim, longD(handle)]} />
      <PForm c={c} d={longD(handle)} fill="#c99f68" sw={FW} on={<><path d={underD(handle, 0.2)} fill="#a8804e" />{line(acrossD(handle, 0.12, -1, 1), PI, 0.6)}</>} />
      <PForm c={c} d={pan} fill="#cfd2cd" on={<>
        <path d="M66 50 C70 64 64 74 54 80 H86 V50 Z" fill="#b2b6b0" />
        <Screen c={c} x={20} y={54} w={64} h={28} step={3.6} r={0.75} fill="#bec2bc" />
      </>} />
      <path d={rim} fill="#dfe1dc" stroke={PI} strokeWidth={FW} />
      <PForm c={c} d={ell(52, 54.6, 26.4, 7.2)} fill="#eac56c" sw={0.8} on={<>
        <path d={ell(55, 57.6, 26.4, 7.2)} fill="#d9b058" />
        {[[40, 53], [48, 56], [58, 52.6], [64, 56.4], [70, 53.4], [36, 56.4], [52, 51.6]].map(([x, y], i) => <path key={i} d={ell(x, y, 1.8, 1)} fill="#86b85a" stroke="#4f7e34" strokeWidth={0.55} />)}
        {[[40, 53], [58, 52.6], [70, 53.4]].map(([x, y], i) => <path key={`h${i}`} d={ell(x, y, 0.7, 0.4)} fill="#e7f0c4" />)}
      </>} />
    </g>
  )
}
/** eggs (item 1305): four standing in a pulp egg tray, their narrow ends up, two brown and two white, each lit from the top left (a gleam)
 * and shaded on its right; the tray's cups round their feet, its grey card flecked */
function EggArt({ c }: { c: Ctx }) {
  // (an egg's outline: narrower at the end it points to, turned `rot`; -90 standing)
  const egg = (cx: number, cy: number, rx: number, ry: number, rot: number) => smooth(Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry * (1 - 0.13 * Math.cos(a)), r = (rot * Math.PI) / 180
    return [cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]
  }))
  const CARD = '#d9d1c0', CARDD = '#c3b9a3', FLECK = '#b3a88f'
  const es: [number, string, string][] = [[25, '#ebc59b', '#d2a274'], [50, '#f9f5ec', '#e2d9c6'], [75, '#e6bd90', '#cc9a6a'], [100, '#f9f5ec', '#e2d9c6']]
  const Y = 62.4
  // (the tray's front: its rim dipping round each egg and rising to a peak between, its foot along the bottom)
  const tray = `M6 86.4 L6 71 ${es.map(([x], i) => `Q${x - 8} ${i ? 64.4 : 70.6} ${x - 6.4} ${72.2} Q${x} ${75.4} ${x + 6.4} ${72.2} Q${x + 8} ${68} ${x + 12.5} ${i < 3 ? 64.6 : 70.4}`).join(' ')} L122 71 L122 86.4 Z`
  return (
    <g>
      <Rim ds={[...es.map(([x]) => egg(x, Y, 15.4, 11.4, -90)), tray]} />
      {es.map(([x, f, s], k) => (
        <PForm key={k} c={c} d={egg(x, Y, 15.4, 11.4, -90)} fill={f} on={<>
          <path d={egg(x + 4.6, Y + 2, 15.4, 11.4, -90)} fill={s} opacity={0.8} />
          <path d={egg(x - 1.2, Y - 0.6, 15.4, 11.4, -90)} fill={f} />
          <path d={ell(x - 5, Y - 6.4, 1.6, 3.4)} fill="#ffffff" opacity={0.75} transform={`rotate(18 ${x - 5} ${Y - 6.4})`} />
        </>} />
      ))}
      <PForm c={c} d={tray} fill={CARD} on={<>
        {es.map(([x], i) => <path key={i} d={`M${x - 6} 74 Q${x} 78 ${x + 6} 74 L${x + 6} 88 H${x - 6} Z`} fill={CARDD} opacity={0.7} />)}
        <Screen c={c} x={4} y={62} w={120} h={28} step={3.2} r={0.42} fill={FLECK} o={0.8} />
        {line('M6 80.6 H122', CARDD, 0.8)}
      </>} />
    </g>
  )
}

// ---- the larder's

/** corn in its husk (item 1305): an ear lying long, its husk peeled back from the kernels into three leaves at its root, the kernels in rows,
 * the shaded ones deeper */
function CornArt({ c }: { c: Ctx }) {
  const cob = along(40, 64, 116, 53, -1, (t) => 10.6 * Math.sqrt(Math.min(1, (1 - t) * 5.6)) * (1 - 0.18 * t))
  const husks = [along(56, 57, 8, 42, 2, (t) => 6.4 * Math.pow(1 - t, 0.8) + 0.4), along(58, 71, 8, 84, -2, (t) => 6.6 * Math.pow(1 - t, 0.8) + 0.4), along(60, 64, 6, 62, 0.4, (t) => 6 * Math.pow(1 - t, 0.85) + 0.4)]
  const kernels: ReactNode[] = []
  for (let i = 0; i < 13; i++) {
    const t = 0.24 + i * 0.058
    for (const k of [-0.72, -0.24, 0.24, 0.72]) {
      const [x, y] = onA(cob, t, k), w = cob.hw(t), [qx, qy] = cob.nrm(t), ang = (Math.atan2(-qx, qy) * 180) / Math.PI
      kernels.push(<rect key={`${i}${k}`} x={x - 2.3} y={y - w * 0.21} width={4.6} height={w * 0.42} rx={1.2} fill={k > 0.3 ? '#e6b03a' : '#f6cf55'} stroke="#b88a24" strokeWidth={0.45} transform={`rotate(${ang.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})`} />)
    }
  }
  return (
    <g>
      <Rim ds={[longD(cob), ...husks.map(longD)]} />
      <PForm c={c} d={longD(husks[2])} fill="#8fbb5e" sw={FW} on={<path d={alongD(husks[2], 0, 0.05, 0.9)} fill="none" stroke="#6f9a46" strokeWidth={0.6} />} />
      <PForm c={c} d={longD(cob)} fill="#f2c84c" on={<>{kernels}</>} />
      {husks.slice(0, 2).map((a, k) => <PForm key={k} c={c} d={longD(a)} fill="#9cc46a" sw={FW} on={<>
        <path d={underD(a, 0.2)} fill="#7eaa50" />
        {[-0.4, 0.3].map((s, i) => <path key={i} d={alongD(a, s, 0.05, 0.85)} fill="none" stroke="#6f9a46" strokeWidth={0.6} />)}
      </>} />)}
    </g>
  )
}
/** a bag of Koshihikari (item 1305): a paper sack standing, its top folded over, a red seal with 米 on it, a few grains spilled at its foot */
function RiceBagArt({ c }: { c: Ctx }) {
  const bag = 'M42 41 C52 39.4 76 39.4 86 41 L90 84.6 C78 87 50 87 38 84.6 Z', fold = 'M42 41 C52 39.4 76 39.4 86 41 L86.6 47.6 C76 46 52 46 41.4 47.6 Z'
  const grains = [[26, 84], [31, 86.4], [22, 87], [98, 85.6], [104, 86.8], [33, 82.6], [101, 83.4]]
  return (
    <g>
      <Rim ds={[bag, fold]} />
      <PForm c={c} d={bag} fill="#f5eedb" on={<>
        <path d="M74 38 L80 38 L94 90 L80 90 Z" fill="#e4dbc4" />
        <path d="M30 70 H98 V73.4 H30 Z" fill="#3e6f8e" />
      </>} />
      <PForm c={c} d={fold} fill="#e9dfc6" sw={FW} />
      <circle cx="62" cy="59.4" r="8.4" fill="#c8412c" stroke={PI} strokeWidth={FW} />
      <text x="62" y="63.8" textAnchor="middle" fontSize="12" fontWeight="700" fill={PAPER} fontFamily="serif">米</text>
      {grains.map(([x, y], i) => <path key={i} d={ell(x, y, 1.5, 0.95)} fill="#fbf7ee" stroke={PI} strokeWidth={0.45} transform={`rotate(${(i * 37) % 90 - 40} ${x} ${y})`} />)}
    </g>
  )
}
/** rice balls (item 1305, for the menu's): two, white, a band of nori round the foot of each, the grains in them */
function OnigiriArt({ c }: { c: Ctx }) {
  const ball = (x: number, y: number) => smooth([[x, y - 18], [x + 7, y - 12], [x + 14, y - 1], [x + 17, y + 9], [x + 11, y + 14.6], [x, y + 15.4], [x - 11, y + 14.6], [x - 17, y + 9], [x - 14, y - 1], [x - 7, y - 12]])
  const bs: [number, number][] = [[44, 66], [82, 64]]
  return (
    <g>
      <Rim ds={bs.map(([x, y]) => ball(x, y))} />
      {bs.map(([x, y], k) => (
        <PForm key={k} c={c} d={ball(x, y)} fill="#e9e2cf" on={<>
          <path d={ball(x - 2, y - 2.4)} fill="#fbf8ef" />
          {strew(x - 15, y - 16, x + 15, y + 8, 3.4, 40 + k).map(([gx, gy], i) => <path key={i} d={ell(gx, gy, 0.9, 0.5)} fill="none" stroke="#e1d8c2" strokeWidth={0.45} />)}
          <path d={`M${x - 20} ${y + 4} H${x + 20} V${y + 20} H${x - 20} Z`} fill="#26352c" />
          {line(`M${x - 6} ${y + 4} V${y + 20} M${x + 6} ${y + 4} V${y + 20}`, '#3a4c40', 0.6)}
        </>} />
      ))}
    </g>
  )
}
/** potatoes (item 1305): three, tan, their shade under, their eyes */
function PotatoArt({ c }: { c: Ctx }) {
  const ps: [number, number, number, number, number[], number][] = [[30, 63, 17, 12.6, [1, 1.04, 0.96, 1.03, 0.98, 1.05, 0.95, 1.02], -0.2], [92, 60, 16, 12.4, [1, 0.97, 1.05, 0.96, 1.03, 0.98, 1.04, 0.97], 0.15], [61, 71, 16.6, 12, [0.98, 1.04, 0.97, 1.02, 1.04, 0.96, 1.02, 1], 0.05]]
  return (
    <g>
      <Rim ds={ps.map(([x, y, rx, ry, w, r]) => lump(x, y, rx, ry, w, r))} />
      {ps.map(([x, y, rx, ry, w, r], k) => (
        <PForm key={k} c={c} d={lump(x, y, rx, ry, w, r)} fill="#c49a5c" on={<>
          <path d={lump(x - 2.4, y - 2.8, rx, ry, w, r)} fill="#dcb67c" />
          {[[-7, -4], [5, -6], [8, 4], [-4, 6]].map(([dx, dy], i) => <path key={i} d={`M${x + dx - 1.6} ${y + dy} q1.6 -1.4 3.2 0`} fill="none" stroke="#8f6a3c" strokeWidth={0.7} strokeLinecap="round" />)}
          {dots(x - rx, y - ry, x + rx, y + ry, 4.2, 50 + k, 0.42, '#b08a56')}
        </>} />
      ))}
    </g>
  )
}
/** sweet potatoes (item 1305): one whole, purple-red and pointed at both ends, lined along; one cut, its yellow flesh in its purple ring */
function SweetPotatoArt({ c }: { c: Ctx }) {
  const SKIN = '#a8385a', SHADE = '#852a48', LINE = '#6f1f3a'
  const whole = along(10, 56, 102, 48, -1.6, spindle(11, 0.7))
  const cut = along(36, 72, 116, 72, 1.2, (t) => 10.6 * Math.pow(Math.cos(Math.max(0, t - 0.35) / 0.65 * Math.PI / 2), 0.8))
  const [cx, cy] = cut.at(0)
  return (
    <g>
      <Rim ds={[longD(whole), longD(cut), ell(cx, cy, 4, 10.8)]} />
      {[whole, cut].map((a, k) => (
        <PForm key={k} c={c} d={longD(a)} fill={SKIN} on={<>
          <path d={underD(a, 0.25)} fill={SHADE} />
          {[-0.5, 0.15, 0.6].map((s, i) => <path key={i} d={alongD(a, s, k ? 0.1 : 0.16, 0.84)} fill="none" stroke={LINE} strokeWidth={0.6} strokeDasharray="5 3" />)}
        </>} />
      ))}
      {line(`M${whole.at(0)[0].toFixed(2)} ${whole.at(0)[1].toFixed(2)} l-4 1.6 M${whole.at(1)[0].toFixed(2)} ${whole.at(1)[1].toFixed(2)} l5 -2.4 M${cut.at(1)[0].toFixed(2)} ${cut.at(1)[1].toFixed(2)} l5 1.2`, PI, 0.7)}
      <path d={ell(cx, cy, 4, 10.8)} fill="#f3cd5e" stroke={PI} strokeWidth={FW} />
      <path d={ell(cx, cy, 2.9, 9.4)} fill="none" stroke="#e6b444" strokeWidth={0.6} />
      {dots(cx - 3, cy - 9, cx + 3, cy + 9, 2.2, 61, 0.35, '#d9a238')}
    </g>
  )
}
/** onions (item 1305): two in their golden skins, one standing (its neck a papery tuft, its roots under it), one lying; their skins lined */
function OnionArt({ c }: { c: Ctx }) {
  const bulb = (x: number, y: number, s: number, rot: number) => {
    const p = [[0, -19], [5, -12], [14, -5], [17, 4], [13, 12], [5, 15.4], [-5, 15.4], [-13, 12], [-17, 4], [-14, -5], [-5, -12]].map(([px, py]) => {
      const r = (rot * Math.PI) / 180, X = px * s, Y = py * s
      return [x + X * Math.cos(r) - Y * Math.sin(r), y + X * Math.sin(r) + Y * Math.cos(r)]
    })
    return smooth(p)
  }
  const os: [number, number, number, number][] = [[40, 64, 1.12, 0], [86, 67, 1.02, 80]]
  return (
    <g>
      <Rim ds={os.map(([x, y, s, r]) => bulb(x, y, s, r))} />
      {os.map(([x, y, s, r], k) => {
        const rr = (r * Math.PI) / 180, at = (px: number, py: number) => [x + px * s * Math.cos(rr) - py * s * Math.sin(rr), y + px * s * Math.sin(rr) + py * s * Math.cos(rr)]
        const neck = at(0, -19), root = at(0, 15.4)
        return (
          <g key={k}>
            <PForm c={c} d={bulb(x, y, s, r)} fill="#bf7b34" on={<>
              <path d={bulb(x - 2.2, y - 2.6, s, r)} fill="#da9a4c" />
              {[-11, -5, 1, 7, 12].map((px, i) => { const [ax, ay] = at(px * 0.2, -16), [bx, by] = at(px, 0), [ex, ey] = at(px * 0.45, 15); return <path key={i} d={`M${ax.toFixed(2)} ${ay.toFixed(2)} Q${bx.toFixed(2)} ${by.toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}`} fill="none" stroke="#a5682a" strokeWidth={0.7} /> })}
            </>} />
            <path d={`M${neck[0].toFixed(2)} ${neck[1].toFixed(2)} l${(Math.sin(rr) * 4 - Math.cos(rr) * 2).toFixed(2)} ${(-Math.cos(rr) * 4 - Math.sin(rr) * 2).toFixed(2)} M${neck[0].toFixed(2)} ${neck[1].toFixed(2)} l${(Math.sin(rr) * 4.6 + Math.cos(rr) * 1.6).toFixed(2)} ${(-Math.cos(rr) * 4.6 + Math.sin(rr) * 1.6).toFixed(2)}`} stroke={PI} strokeWidth={1.1} strokeLinecap="round" />
            {[-3, -1, 1, 3].map((dx, i) => <path key={`r${i}`} d={`M${root[0].toFixed(2)} ${root[1].toFixed(2)} l${(-Math.sin(rr) * 3.4 + Math.cos(rr) * dx).toFixed(2)} ${(Math.cos(rr) * 3.4 + Math.sin(rr) * dx).toFixed(2)}`} stroke="#8f7a5c" strokeWidth={0.55} strokeLinecap="round" />)}
          </g>
        )
      })}
    </g>
  )
}
/** burdock root (item 1305): three long roots, earthy brown, flecked with soil, wrinkled across, their cut ends pale, tied with straw */
function GoboArt({ c }: { c: Ctx }) {
  const rs = [along(10, 56, 120, 46, -1, (t) => 3.6 * (1 - 0.6 * t)), along(8, 63, 118, 58, 0.4, (t) => 3.8 * (1 - 0.6 * t)), along(12, 70, 116, 70, 1.2, (t) => 3.5 * (1 - 0.6 * t))]
  return (
    <g>
      <Rim ds={rs.map(longD)} />
      {rs.map((a, k) => (
        <g key={k}>
          <PForm c={c} d={longD(a)} fill="#7c5c40" sw={FW} on={<>
            <path d={underD(a, 0.1)} fill="#5f4530" />
            {[0.2, 0.3, 0.44, 0.56, 0.7, 0.82].map((t, i) => <path key={i} d={acrossD(a, t, -0.9, 0.3)} fill="none" stroke="#5a4028" strokeWidth={0.55} />)}
            {strewOn(a, 3, 70 + k).map(([x, y], i) => <circle key={`f${i}`} cx={x} cy={y} r={0.4} fill="#a98a66" />)}
          </>} />
          <path d={ell(a.at(0)[0], a.at(0)[1], 1.3, a.hw(0))} fill="#ece2c8" stroke={PI} strokeWidth={0.6} />
        </g>
      ))}
      <path d="M40 50 C44 58 44 66 42 76 M43.6 49.6 C47.6 58 47.4 66 45.4 76" fill="none" stroke={PAPER} strokeWidth={1 + 2.8} strokeLinecap="round" />
      <path d="M40 50 C44 58 44 66 42 76 M43.6 49.6 C47.6 58 47.4 66 45.4 76" fill="none" stroke="#d9c07a" strokeWidth={1.1} strokeLinecap="round" />
    </g>
  )
}
/** cherry tomatoes (item 1305): five on their vine, red with the shade round their undersides, each its green star of a calyx */
function TomatoArt({ c }: { c: Ctx }) {
  const ts: [number, number, number][] = [[22, 66, 9.6], [42, 73, 10], [50, 56.6, 9.4], [72, 67, 10.2], [94, 59, 9.8]]
  const star = (x: number, y: number) => smooth(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 1.6 : 5; return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.62] }))
  const vine = 'M22 56 C30 46 42 44 50 46.6 C62 42 74 50 72 56 C80 46 90 44 94 49 C100 44 108 42 116 44'
  return (
    <g>
      <path d={vine} fill="none" stroke={PAPER} strokeWidth={1.6 + 2.8} strokeLinecap="round" />
      <Rim ds={ts.map(([x, y, r]) => ell(x, y, r, r * 0.94))} />
      <path d={vine} fill="none" stroke={PI} strokeWidth={2} strokeLinecap="round" />
      <path d={vine} fill="none" stroke="#6f9a46" strokeWidth={0.9} strokeLinecap="round" />
      {ts.map(([x, y, r], k) => (
        <g key={k}>
          <PForm c={c} d={ell(x, y, r, r * 0.94)} fill="#c02e22" on={<path d={ell(x - 1.8, y - 2, r, r * 0.94)} fill="#e2402e" />} />
          <path d={star(x, y - r * 0.72)} fill="#5e9a3a" stroke={PI} strokeWidth={0.6} />
        </g>
      ))}
    </g>
  )
}
/** cucumbers (item 1305): two, deep green, pale stripes along them, pricked with their spines, a dried flower at one end and the stem at the
 * other */
function CucumberArt({ c }: { c: Ctx }) {
  const cs = [along(10, 56, 106, 48, -1.4, (t) => 7 * Math.sqrt(Math.min(1, t * 9, (1 - t) * 9)) * (0.9 + 0.1 * t)), along(22, 72, 118, 70, 1.2, (t) => 7.2 * Math.sqrt(Math.min(1, t * 9, (1 - t) * 9)) * (0.9 + 0.1 * t))]
  return (
    <g>
      <Rim ds={cs.map(longD)} />
      {cs.map((a, k) => (
        <g key={k}>
          <PForm c={c} d={longD(a)} fill="#3f8a34" on={<>
            <path d={underD(a, 0.3)} fill="#2f6e28" />
            {[-0.55, -0.1].map((s, i) => <path key={i} d={alongD(a, s, 0.08, 0.92)} fill="none" stroke="#6aa84a" strokeWidth={1.2} strokeLinecap="round" />)}
            {strewOn(a, 4.2, 80 + k).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.55} fill="#cfe6a8" stroke="#2f6e28" strokeWidth={0.3} />)}
          </>} />
          <circle cx={a.at(1)[0]} cy={a.at(1)[1]} r={1.7} fill="#d8c46a" stroke={PI} strokeWidth={0.6} />
          {line(`M${a.at(0)[0].toFixed(2)} ${a.at(0)[1].toFixed(2)} l-3.4 ${k ? 1.4 : -1.4}`, PI, 1.6)}
        </g>
      ))}
    </g>
  )
}
/** Japanese eggplants (item 1305): two, deep purple with a paler sheen along them, their spiky green calyxes and stems */
function EggplantArt({ c }: { c: Ctx }) {
  const es = [along(14, 52, 94, 57, 1.2, (t) => 10.4 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.16 + 0.84 * t))), 0.62) * (0.62 + 0.38 * t)),
    along(36, 71, 116, 73, -1, (t) => 10 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.16 + 0.84 * t))), 0.62) * (0.62 + 0.38 * t))]
  return (
    <g>
      <Rim ds={es.map(longD)} />
      {es.map((a, k) => {
        const [x, y] = a.at(0.02), [qx, qy] = a.nrm(0.02), dx = qy, dy = -qx, w = a.hw(0.1) + 1.4
        const calyx = `M${(x - dx * 6).toFixed(2)} ${(y - dy * 6).toFixed(2)} L${(x + qx * w).toFixed(2)} ${(y + qy * w).toFixed(2)} L${(x + dx * 9 + qx * w * 0.5).toFixed(2)} ${(y + dy * 9 + qy * w * 0.5).toFixed(2)} L${(x + dx * 4).toFixed(2)} ${(y + dy * 4).toFixed(2)} L${(x + dx * 11 - qx * w * 0.4).toFixed(2)} ${(y + dy * 11 - qy * w * 0.4).toFixed(2)} L${(x - qx * w).toFixed(2)} ${(y - qy * w).toFixed(2)} Z`
        return (
          <g key={k}>
            <PForm c={c} d={longD(a)} fill="#4e2a62" on={<>
              <path d={underD(a, 0.3)} fill="#381c48" />
              <path d={alongD(a, -0.45, 0.2, 0.86)} fill="none" stroke="#7a4a90" strokeWidth={2} strokeLinecap="round" />
            </>} />
            {line(`M${(x - dx * 5).toFixed(2)} ${(y - dy * 5).toFixed(2)} l${(-dx * 6).toFixed(2)} ${(-dy * 6 - 1).toFixed(2)}`, PI, 2.6)}
            {line(`M${(x - dx * 5).toFixed(2)} ${(y - dy * 5).toFixed(2)} l${(-dx * 6).toFixed(2)} ${(-dy * 6 - 1).toFixed(2)}`, '#6f8a4a', 1.2)}
            <path d={calyx} fill="#3e6e34" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
          </g>
        )
      })}
    </g>
  )
}
/** a bell pepper's outline: its lobes, its shoulders round the stem's hollow */
const pepper = (x: number, y: number, s: number, rot: number) => smooth([[-11, -14], [-4, -12.4], [0, -14.6], [4, -12.4], [11, -14], [15.6, -6], [16, 6], [12, 15], [5.6, 13.4], [0, 16.4], [-5.6, 13.4], [-12, 15], [-16, 6], [-15.6, -6]].map(([px, py]) => {
  const r = (rot * Math.PI) / 180, X = px * s, Y = py * s
  return [x + X * Math.cos(r) - Y * Math.sin(r), y + X * Math.sin(r) + Y * Math.cos(r)]
}))
/** bell peppers printed: each its lobes, the light on its left lobe, its ridges down from the stem, the stem */
function peppers(c: Ctx, ps: [number, number, number, number, string, string, string][]) {
  return (
    <g>
      <Rim ds={ps.map(([x, y, s, r]) => pepper(x, y, s, r))} />
      {ps.map(([x, y, s, r, fill, shade, lit], k) => {
        const rr = (r * Math.PI) / 180, at = (px: number, py: number) => [x + px * s * Math.cos(rr) - py * s * Math.sin(rr), y + px * s * Math.sin(rr) + py * s * Math.cos(rr)]
        const top = at(0, -13), st = at(1.6, -21)
        return (
          <g key={k}>
            <PForm c={c} d={pepper(x, y, s, r)} fill={shade} on={<>
              <path d={pepper(x - 2, y - 2, s * 0.96, r)} fill={fill} />
              <path d={smooth([at(-12, -8), at(-7, -10), at(-6, 4), at(-9, 11), at(-13, 4)])} fill={lit} />
              {[-6, 6].map((px, i) => { const [ax, ay] = at(px * 0.5, -11), [bx, by] = at(px, 2), [ex, ey] = at(px * 0.9, 13); return <path key={i} d={`M${ax.toFixed(2)} ${ay.toFixed(2)} Q${bx.toFixed(2)} ${by.toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}`} fill="none" stroke={shade} strokeWidth={1.1} strokeLinecap="round" /> })}
            </>} />
            <path d={`M${top[0].toFixed(2)} ${top[1].toFixed(2)} Q${(top[0] - 0.6).toFixed(2)} ${(st[1] + 2).toFixed(2)} ${st[0].toFixed(2)} ${st[1].toFixed(2)}`} fill="none" stroke={PI} strokeWidth={3.2} strokeLinecap="round" />
            <path d={`M${top[0].toFixed(2)} ${top[1].toFixed(2)} Q${(top[0] - 0.6).toFixed(2)} ${(st[1] + 2).toFixed(2)} ${st[0].toFixed(2)} ${st[1].toFixed(2)}`} fill="none" stroke="#6f9a46" strokeWidth={1.6} strokeLinecap="round" />
            <path d={ell(top[0], top[1] + 0.6, 4.6 * s, 1.8 * s)} fill="#5e8a3a" stroke={PI} strokeWidth={0.7} />
          </g>
        )
      })}
    </g>
  )
}
/** green peppers (item 1305): two, deep green */
function PimanArt({ c }: { c: Ctx }) {
  return peppers(c, [[40, 66, 1.12, -8, '#2f8a26', '#226e1c', '#4ea83c'], [84, 64, 1.18, 10, '#2f8a26', '#226e1c', '#4ea83c']])
}
/** bell peppers (item 1305): a yellow and a red */
function PaprikaArt({ c }: { c: Ctx }) {
  return peppers(c, [[40, 66, 1.26, -8, '#f2b414', '#d6920a', '#f8d156'], [86, 64, 1.3, 10, '#e03a24', '#b82a1a', '#ee6a50']])
}
/** sake (item 1305): an isshobin of green glass, its washi label with 酒 on it, its red cap; a hinoki masu cup beside it */
function SakeArt({ c }: { c: Ctx }) {
  const bottle = 'M42 33.6 H52 V43 C52 48 62 51 62 59.4 V85 C62 87.4 60.4 88.6 58 88.6 H36 C33.6 88.6 32 87.4 32 85 V59.4 C32 51 42 48 42 43 Z'
  const masu = 'M70 64 L100 64 L108 58 L78 58 Z', front = 'M70 64 H100 V86 H70 Z', side = 'M100 64 L108 58 V80 L100 86 Z'
  return (
    <g>
      <Rim ds={[bottle, masu, front, side]} />
      <PForm c={c} d={bottle} fill="#4c7a5a" on={<>
        <path d="M52 40 C52 48 62 51 62 59.4 V92 H50 V40 Z" fill="#3b6249" />
        {line('M37.6 58 V84', '#7aa686', 1.4)}
      </>} />
      <path d="M41 30.6 H53 L52.4 36.6 H41.6 Z" fill="#c8412c" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d="M35.4 61 H58.6 V80 H35.4 Z" fill={PAPER} stroke={PI} strokeWidth={0.8} />
      <text x="47" y="75.6" textAnchor="middle" fontSize="13" fontWeight="700" fill={PI} fontFamily="serif">酒</text>
      <path d="M53.4 63 h3 v4 h-3 Z" fill="#c8412c" />
      <path d={side} fill="#d9b77d" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d={front} fill="#ebd3a2" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d={masu} fill="#f2e0b8" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d="M73 63 L98.6 63 L104.6 58.6 L79 58.6 Z" fill="#eef3ee" stroke="#c9b88c" strokeWidth={0.5} />
      {line('M73 70 H97 M73 76 H97', '#d7ba82', 0.6)}
    </g>
  )
}
/** nori (item 1305): three sheets fanned, black-green, their fibres faint across them */
function NoriArt({ c }: { c: Ctx }) {
  const sheet = (x: number, y: number, rot: number) => {
    const r = (rot * Math.PI) / 180, p = [[0, 0], [62, 0], [62, 36], [0, 36]].map(([px, py]) => [x + px * Math.cos(r) - py * Math.sin(r), y + px * Math.sin(r) + py * Math.cos(r)])
    return `M${pp(p)} Z`
  }
  const ss: [number, number, number][] = [[14, 46, -8], [30, 47, -2], [46, 47.4, 5]]
  return (
    <g>
      <Rim ds={ss.map(([x, y, r]) => sheet(x, y, r))} />
      {ss.map(([x, y, r], k) => (
        <PForm key={k} c={c} d={sheet(x, y, r)} fill={k === 2 ? '#2a3a30' : '#22302a'} on={<>
          {Array.from({ length: 7 }, (_, i) => line(`M${x - 4} ${y + 4 + i * 5.4} l80 ${Math.tan((r * Math.PI) / 180) * 80}`, '#34463a', 0.6, i))}
          <Screen c={c} x={x - 8} y={y - 10} w={80} h={56} step={3.6} r={0.42} fill="#3f5446" />
        </>} />
      ))}
    </g>
  )
}
/** frying oil (item 1305): a bottle of golden oil, its red cap and its label with 油 on it; the steel pot the fryer's oil is kept in beside it */
function FryOilArt({ c }: { c: Ctx }) {
  const bottle = 'M38 37 H48 V43 C48 46 56 49 56 55 V85 C56 87.4 54.4 88.6 52 88.6 H34 C31.6 88.6 30 87.4 30 85 V55 C30 49 38 46 38 43 Z'
  const pot = 'M66 58 H104 V82 C104 85.6 101.6 87.6 98 87.6 H72 C68.4 87.6 66 85.6 66 82 Z', lid = 'M64 58 C64 53 74 50.4 85 50.4 C96 50.4 106 53 106 58 Z'
  return (
    <g>
      <Rim ds={[bottle, pot, lid]} />
      <PForm c={c} d={bottle} fill="#f0c050" on={<>
        <path d="M46 40 C48 46 56 49 56 55 V92 H46 Z" fill="#dca43a" />
        {line('M34.6 54 V84', '#f8dc8c', 1.4)}
      </>} />
      <path d="M37 32.4 H49 L48.4 38 H37.6 Z" fill="#c8412c" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      <path d="M31.6 60 H54.4 V77 H31.6 Z" fill={PAPER} stroke={PI} strokeWidth={0.8} />
      <text x="43" y="73.4" textAnchor="middle" fontSize="12" fontWeight="700" fill={PI} fontFamily="serif">油</text>
      <PForm c={c} d={pot} fill="#cfd2cd" on={<><path d="M92 56 H106 V90 H92 Z" fill="#b2b6b0" />{line('M70 64 V82', '#e6e8e4', 1.4)}</>} />
      <path d="M104 64 C110 64 112 68 112 72 C112 76 110 78 104 78" fill="none" stroke={PI} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M104 64 C110 64 112 68 112 72 C112 76 110 78 104 78" fill="none" stroke="#c0c4be" strokeWidth={1.2} strokeLinecap="round" />
      <PForm c={c} d={lid} fill="#dfe1dc" sw={FW} on={<path d="M92 48 H108 V60 H92 Z" fill="#c4c8c2" />} />
      <path d={ell(85, 49.6, 4, 1.8)} fill="#2e2a28" stroke={PI} strokeWidth={0.7} />
    </g>
  )
}
/** shiso leaves (item 1362, the tempura's 大葉): two broad leaves come to a point, their edges finely toothed, each with its paler midrib and
 * veins out from it, the one behind a deeper green */
function ShisoArt({ c }: { c: Ctx }) {
  // (a leaf from its stalk at (x, y) along `rot` (radians), `len` long and `wide` each side at its broadest, a third of the way along; its
  // edge toothed every other point from its base's round to near its tip; `at` a point on it, t along, s across (-1..1))
  const leaf = (x: number, y: number, rot: number, len: number, wide: number) => {
    const cs = Math.cos(rot), sn = Math.sin(rot), hw = (t: number) => wide * Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - 0.1 * t)
    const to = (u: number, v: number) => [x + u * cs - v * sn, y + u * sn + v * cs]
    const N = 22, side = (s: number) => Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N, tooth = i % 2 && t > 0.14 && t < 0.9 ? 1.5 : 0
      return to(t * len, s * (hw(t) + tooth))
    })
    return { d: `M${pp([...side(1), ...side(-1).reverse().slice(1)])} Z`, at: (t: number, s: number) => to(t * len, s * hw(t)) }
  }
  const vein = (l: ReturnType<typeof leaf>, t0: number, t1: number, s: number) => {
    const [ax, ay] = l.at(t0, 0), [bx, by] = l.at(t1, s * 0.62)
    return `M${ax.toFixed(2)} ${ay.toFixed(2)} L${bx.toFixed(2)} ${by.toFixed(2)}`
  }
  const back = leaf(14, 70, -0.3, 70, 16), front = leaf(30, 84, -0.1, 78, 18)
  const ls = [{ l: back, fill: '#3f8a35', shade: '#33722b', rib: '#79b660' }, { l: front, fill: '#4f9d3f', shade: '#3f8432', rib: '#96cc78' }]
  return (
    <g>
      <Rim ds={ls.map((x) => x.l.d)} />
      {ls.map(({ l, fill, shade, rib }, k) => {
        const [sx, sy] = l.at(0, 0), [tx, ty] = l.at(0.96, 0)
        return (
          <g key={k}>
            {line(`M${(sx - 7).toFixed(2)} ${(sy + 1.6).toFixed(2)} L${sx.toFixed(2)} ${sy.toFixed(2)}`, '#5e8f3a', 1.8)}
            <PForm c={c} d={l.d} fill={fill} on={<>
              <path d={`M${pp([l.at(0, 0), ...[0.2, 0.4, 0.6, 0.8, 1].map((t) => l.at(t, 0)), ...[1, 0.8, 0.6, 0.4, 0.2].map((t) => l.at(t, -1.2))])} Z`} fill={shade} opacity={0.55} />
              {line(`M${sx.toFixed(2)} ${sy.toFixed(2)} L${tx.toFixed(2)} ${ty.toFixed(2)}`, rib, 1)}
              {[0.18, 0.36, 0.54, 0.72].flatMap((t, i) => [-1, 1].map((s) => line(vein(l, t, t + 0.14, s), rib, 0.6, `${i}${s}`)))}
            </>} />
          </g>
        )
      })}
    </g>
  )
}
/** tempura flour (item 1362): its paper bag, its top folded over, its label with 粉 on it; a bowl of the batter mixed from it beside it, a pair
 * of cooking chopsticks laid across it */
function BatterArt({ c }: { c: Ctx }) {
  const bag = 'M30 42 H62 L64 85.4 C64 87.6 62.6 88.8 60.4 88.8 H31.6 C29.4 88.8 28 87.6 28 85.4 Z', fold = 'M30 42 L33.4 35 H58.6 L62 42 Z'
  const bowl = 'M70 66 H110 C110 79 101.2 87.6 90 87.6 C78.8 87.6 70 79 70 66 Z', top = ell(90, 66, 20, 5.2)
  return (
    <g>
      <Rim ds={[bag, fold, bowl, top]} />
      <PForm c={c} d={bag} fill="#e8d6aa" on={<><path d="M52 40 H66 V92 H52 Z" fill="#d7bf8c" />{line('M33.6 46 V84', '#f4e8ca', 1.3)}</>} />
      <path d={fold} fill="#dbc596" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
      {line('M36 38.6 H56', '#c4ab78', 0.7)}
      <path d="M33.4 53 H58.6 V76 H33.4 Z" fill={PAPER} stroke={PI} strokeWidth={0.8} />
      <text x="46" y="70" textAnchor="middle" fontSize="13" fontWeight="700" fill={PI} fontFamily="serif">粉</text>
      <path d="M33.4 53 H58.6 V56.4 H33.4 Z" fill="#c8412c" />
      <PForm c={c} d={bowl} fill="#cdd9e2" on={<><path d="M97 60 H112 V92 H97 Z" fill="#b2c3cf" />{line('M76 72 C78 80 83 84 88 85.4', '#e6eef3', 1.2)}</>} />
      <path d={top} fill="#f6edd4" stroke={PI} strokeWidth={FW} />
      <path d={ell(86, 65.4, 9, 2)} fill="#fbf6e6" />
      {line('M74 58.4 L108 70.6', PI, 2.6)}
      {line('M74 58.4 L108 70.6', '#b98a52', 1.4)}
      {line('M76.4 56.2 L110 67.2', PI, 2.6)}
      {line('M76.4 56.2 L110 67.2', '#b98a52', 1.4)}
    </g>
  )
}
/**
 * The kinki rockfish (item 2024): red all over, its head big and armed with little spines, its eye the biggest in the freezer, ringed gold; a long spiny
 * first dorsal, its web cut in between the spines, a black blotch at the end of it, and a small soft second; its pectoral a broad fan, its tail cut
 * nearly straight; a red back printed with a fine net over an orange line, a blushing belly strewn with dots; its fins orange-red striped
 */
function KinkiArt({ c }: { c: Ctx }) {
  const BACK = '#dd432b', NET = '#ee7358', BAND = '#f9a583', BELLY = '#fcdccb', DOTS = '#f1b39b', FIN = '#f0704f', RAY = '#b23822'
  const top = 'M10.6 65 C11.4 60.4 15.4 54.8 22.4 51 C29.4 47.8 40 46.8 50 47.8 C63 49.2 76 53 86.4 57.2 C90.2 58.8 93.8 60 96.8 60.6'
  const bottom = 'M96.8 67.4 C93.4 68 89.6 69.2 85.4 70.8 C75 74.6 62 78 50 78.6 C40 79 31 78.2 24.6 76 C17.6 73.6 12.8 70.4 10.6 67.4'
  const tail = 'M95 60.2 C99.6 58.6 105 55.8 112.4 52.8 C114.2 59.8 114.2 68.2 112.4 75.2 C105 72.2 99.6 69.4 95 67.8 Z'
  const dorsal1 = 'M31.4 49.4 L33.8 40.4 L36.4 43.4 L39 36.6 L41.8 40.4 L45 35.4 L47.6 39.6 L50.8 36 L53.2 40.6 L56.4 38.2 L58.6 42.8 L61.6 41.8 L63.4 46.4 L66 46.4 L67.2 52 Z'
  const dorsal2 = 'M68 52 C69.2 47.8 71 45 73.6 44.2 C77.4 46.4 81 50.4 83.8 56 Z'
  const anal = 'M62.4 76.8 L63.8 81.6 L66 80.4 C67.8 83 70 84.4 72.4 84.4 C75 81.4 77.2 78 78.8 73.4 Z'
  const pelvic = 'M35.6 78 C37.2 81.8 39.8 84.6 43.4 85.8 C42.8 83.2 42.6 80.8 43 78.4 Z'
  const pectoral = 'M35 65.6 C38.6 60.4 46 58.2 52.4 60.4 C54.2 64.6 53.4 70.4 49.8 74.2 C43.8 73.8 37.8 71 35 67.4 Z'
  const split = 'M8 65 C22 62.4 38 61.6 54 62.2 C70 62.8 86 63.6 99 64.2'
  const barb = (x: number, y: number, a: number, r = 2.1) => { const u = Math.cos(a), v = Math.sin(a)
    return `M${f2([x - v * 0.8, y + u * 0.8])} L${f2([x + u * r, y + v * r])} L${f2([x + v * 0.8, y - u * 0.8])} Z` }
  // (its thorns: a row over its eye, a row down the edge of its cheek, all pointing back)
  const barbs = [barb(26.8, 51.8, 0.05), barb(30.2, 53.4, 0.15), barb(33.4, 56, 0.25), barb(33.2, 62.4, 0.2), barb(32.8, 66.6, 0.4), barb(31, 70.6, 0.6)], blot = `${c.u}pq${c.n++}`
  return (
    <g>
      <Rim ds={[tail, dorsal1, dorsal2, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(96.4, 64, 118, 50, 118, 78, 9)} />
      <PFin c={c} d={dorsal1} fill={FIN} ray={RAY} rays={combRays([32.4, 50], [66.6, 52], [33.4, 38], [66.6, 45], 9)} sw={1} />
      {/* (the black blotch at the end of its spiny fin: what it's told by) */}
      <defs><clipPath id={blot}><path d={dorsal1} /></clipPath></defs>
      <path d="M53.4 44.6 C55.4 40.6 59.4 40.4 62.4 43 C64.2 44.8 64.2 48 62.8 50 C59.4 49.6 56.4 48.6 53.8 47.8 Z" fill="#2b2027" clipPath={`url(#${blot})`} />
      <path d={dorsal1} fill="none" stroke={PI} strokeWidth={1} strokeLinejoin="round" />
      <PFin c={c} d={dorsal2} fill={FIN} ray={RAY} rays={combRays([68.8, 52.8], [83, 55.6], [72, 42.4], [87, 54], 5)} sw={1} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([63, 76.6], [78.2, 73.8], [65.4, 86], [81, 76], 5)} sw={1} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([36.4, 78.4], [42.6, 78.8], [40.4, 87.4], [44.4, 87], 3)} sw={1} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(20, 66, 95, 79, 2.5, 19).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.42} fill={DOTS} />)}
        onBack={<path d={netLines(8, 44, 100, 66, 2.8, 1.5)} stroke={NET} strokeWidth={0.45} fill="none" />}
        over={<>
          <path d={split} transform="translate(0 1.4)" fill="none" stroke={BAND} strokeWidth={2.6} />
          {dotted('M40 55 C56 53.6 76 56.4 97 62', '#96281a', 0.8, 1.9)}
        </>} />
      {line('M35.6 50 C41.4 55.6 41.6 68.8 35.4 76', PI, FW, 'gill')}
      {line('M30.4 55 C33.4 59.6 33.4 66.8 30 71.8', '#a93521', 0.6, 'pre')}
      {barbs.map((d, i) => <path key={`b${i}`} d={d} fill="#fbe2d2" stroke={PI} strokeWidth={0.45} strokeLinejoin="round" />)}
      {line('M10.6 66.4 C14.8 68 19 68.8 22.8 68.4', PI, 1, 'mo')}
      <PEye x={23.6} y={58.8} r={5} ring="#f3cf6c" />
      <PFin c={c} d={pectoral} fill="#f58a69" ray={RAY} rays={fanRays(35.2, 66.6, 55, 59.6, 51, 76, 8)} sw={1} />
    </g>
  )
}
/**
 * The spiny lobster (item 2024): from over it, as it's laid out to be looked at, its head to the left: the carapace its own shield, thorny, the groove round
 * its neck, two horns over its stalked black eyes; its two great feelers, thick and jointed at their roots, swept back down both its sides past its tail; the
 * thin forked ones out before it; five legs a side, banded; six plates of a tail, each with a barb at its corners and a cream line across, and the fan spread
 * behind, dark edged orange. Wine red all over, as it's sold alive: it's the fire turns it scarlet
 */
function IseEbiArt({ c }: { c: Ctx }) {
  const SHELL = '#a93a2c', DARK = '#782420', LIT = '#c9583f', CREAM = '#f6dcae', LEG = '#cf6a48', EDGE = '#ef9a62', MID = 61
  // (each half's drawn once and mirrored over its middle line: `s` -1 the upper, 1 the lower)
  const SIDES = [-1, 1] as const, m = (p: number[][], s: number) => p.map(([x, y]) => [x, MID + s * y])
  const half = (ks: number[][], x0: number, x1: number, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, knots(ks, x)] })
  const CARA = half([[29.4, 4.6], [30.6, 7.4], [34, 9.4], [40, 11.4], [47, 12.6], [54, 12.6], [60, 11.6], [63.4, 10.6]], 29.4, 63.4, 20)
  const carapace = `M${pp(m(CARA, -1))} Q61 ${MID} ${f2([63.4, MID + 10.6])} L${pp(m([...CARA].reverse(), 1).slice(1))} Q27.4 ${MID} ${f2([29.4, MID - 4.6])} Z`
  // (the tail's plates, each lapped over the next one back; a barb at each corner)
  const JOIN = [62, 68.4, 74.8, 81, 86.8, 92.2, 98.4], WIDE = [10.6, 10.6, 10.2, 9.5, 8.7, 7.8, 6.6]
  const plates = JOIN.slice(0, -1).map((x, i) => {
    const x1 = JOIN[i + 1] + 1.4, w0 = WIDE[i], w1 = WIDE[i + 1], b = i < 5 ? 2.2 : 0.4
    return `M${f2([x, MID - w0])} L${f2([x1 - 2.2, MID - w1 - 0.8])} L${f2([x1 + 0.8, MID - w1 - b])} L${f2([x1, MID - w1 + 0.6])} Q${x1 + 1.8} ${MID} ${f2([x1, MID + w1 - 0.6])} L${f2([x1 + 0.8, MID + w1 + b])} L${f2([x1 - 2.2, MID + w1 + 0.8])} L${f2([x, MID + w0])} Z`
  })
  const FANS: [number, number, number][] = [[-0.86, 17.4, 4.6], [0.86, 17.4, 4.6], [-0.42, 20, 5.2], [0.42, 20, 5.2], [0, 19.6, 4.8]], root = [98, MID]
  const legs = SIDES.flatMap((s) => [[[37, 9.6], [32.6, 17], [26.4, 19.6]], [[42, 11.2], [39.6, 18.4], [33.8, 21.6]], [[47.6, 12], [47.8, 19], [43.8, 22.4]], [[53, 12], [56, 18.6], [57.6, 22.2]],
    [[58.2, 11.2], [63.4, 17.2], [69.4, 20.4]]].map((p) => m(p, s)))
  // (the great feelers: from their jointed roots forward and round, back along both sides, thick to a whip's end)
  const whip = (s: number) => {
    const mid = [[21.6, 13], [15.6, 16], [13.6, 20.2], [18, 24.2], [30, 26], [54, 26.6], [84, 25.8], [114, 22.4]]
    const w = [2, 1.9, 1.75, 1.6, 1.4, 1.1, 0.75, 0.25], out: number[][] = [], back: number[][] = []
    mid.forEach((p, i) => {
      const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1])
      const n = [-(b[1] - a[1]) / h, (b[0] - a[0]) / h]
      out.push([p[0] + n[0] * w[i], p[1] + n[1] * w[i]]); back.push([p[0] - n[0] * w[i], p[1] - n[1] * w[i]])
    })
    return `${through(m(out, s))} L${f2(m([back[7]], s)[0])} ${through(m([...back].reverse(), s)).replace(/^M\S+ \S+ /, '')} Z`
  }
  const base = (s: number) => [[[31.4, 8.6], [27, 8], [26, 13.2], [30.8, 13.4]], [[27.6, 8.4], [22.4, 9.2], [21.8, 14.2], [26.6, 14]], [[23.4, 9.6], [19, 11], [19.6, 15.6], [23, 14.6]]].map((q) => `M${pp(m(q, s))} Z`)
  const thin = SIDES.flatMap((s) => [m([[29, 2], [20, 3.4], [12, 7.4]], s), m([[29, 1.6], [19, 1.8], [9.4, 2.6]], s)]).map(through)
  const horns = SIDES.map((s) => `M${pp(m([[32.6, 2.4], [30, 1.8], [23.4, 3.6], [29.4, 5.6], [32.6, 5.8]], s))} Z`)
  const thorn = (x: number, y: number, r = 2.6) => `M${f2([x, y - 0.75])} L${f2([x - r, y])} L${f2([x, y + 0.75])} Z`
  const thorns = SIDES.flatMap((s) => m([[38.4, 7.4], [37.2, 3.2], [43, 4.6], [45.4, 9.4], [51.4, 3.6], [52.4, 7.6], [57.6, 5], [58, 9.4]], s)).map(([x, y]) => thorn(x, y))
  const all = [carapace, ...plates, ...SIDES.map(whip), ...SIDES.flatMap(base), ...horns, ...FANS.map(([a, l, w]) => blade(root, a, l, w))]
  const k = `${c.u}pi${c.n++}`
  return (
    <g>
      <g fill="none" stroke={PAPER} strokeLinecap="round" strokeLinejoin="round">
        {thin.map((d, i) => <path key={`t${i}`} d={d} strokeWidth={3} />)}
        {legs.map((p, i) => <path key={`l${i}`} d={`M${pp(p)}`} strokeWidth={5} />)}
      </g>
      <Rim ds={all} />
      {thin.map((d, i) => line(d, PI, 0.75, `f${i}`))}
      {legs.map((p, i) => (
        <g key={`g${i}`}>
          {line(`M${pp(p)}`, PI, 2.7)}
          {line(`M${pp(p)}`, LEG, 1.35)}
          {line(`M${pp([[p[0][0] * 0.45 + p[1][0] * 0.55, p[0][1] * 0.45 + p[1][1] * 0.55], [p[0][0] * 0.3 + p[1][0] * 0.7, p[0][1] * 0.3 + p[1][1] * 0.7]])}`, CREAM, 1.35)}
        </g>
      ))}
      {FANS.map(([a, l, w], i) => {
        const d = blade(root, a, l, w), f = `${c.u}pg${c.n++}`
        return (
          <g key={`n${i}`}>
            <defs><clipPath id={f}><path d={d} /></clipPath></defs>
            <g clipPath={`url(#${f})`}>
              <circle cx={root[0]} cy={root[1]} r={l + 2} fill={EDGE} />
              <circle cx={root[0]} cy={root[1]} r={l - 1.6} fill={DARK} />
              <circle cx={root[0]} cy={root[1]} r={l - 6} fill={SHELL} />
              {fanRays(root[0], root[1], root[0] + Math.cos(a - 0.3) * 30, root[1] + Math.sin(a - 0.3) * 30, root[0] + Math.cos(a + 0.3) * 30, root[1] + Math.sin(a + 0.3) * 30, 5).map(([x0, y0, x1, y1], j) =>
                <path key={j} d={`M${x0} ${y0} L${x1.toFixed(2)} ${y1.toFixed(2)}`} stroke="#d9764f" strokeWidth={RW} opacity={0.7} />)}
            </g>
            <path d={d} fill="none" stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
          </g>
        )
      })}
      {[...plates].reverse().map((d, r) => {
        const i = plates.length - 1 - r, x = JOIN[i + 1], w = WIDE[i + 1]
        return (
          <g key={`p${i}`}>
            <path d={d} fill={i % 2 ? SHELL : '#b34131'} stroke={PI} strokeWidth={FW} strokeLinejoin="round" />
            {line(`M${f2([x - 1.6, MID - w + 1.4])} Q${x + 0.2} ${MID} ${f2([x - 1.6, MID + w - 1.4])}`, CREAM, 0.9)}
            {SIDES.map((s) => <circle key={s} cx={x - 3.6} cy={MID + s * (w - 2.4)} r={0.7} fill={CREAM} />)}
          </g>
        )
      })}
      {SIDES.map((s) => <path key={`w${s}`} d={whip(s)} fill={LIT} stroke={PI} strokeWidth={0.85} strokeLinejoin="round" />)}
      {SIDES.map((s) => dotted(through(m([[18, 24.2], [30, 26], [54, 26.6], [84, 25.8]], s)), CREAM, 0.7, 3.4, `r${s}`))}
      {SIDES.flatMap((s) => base(s).map((d, i) => <path key={`j${s}${i}`} d={d} fill={i === 1 ? LIT : SHELL} stroke={PI} strokeWidth={0.9} strokeLinejoin="round" />))}
      <defs><clipPath id={k}><path d={carapace} /></clipPath></defs>
      <path d={carapace} fill={SHELL} />
      <g clipPath={`url(#${k})`}>
        <path d={`M28 ${MID - 3.4} C38 ${MID - 5.6} 52 ${MID - 5.8} 65 ${MID - 4.6} L65 ${MID + 4.6} C52 ${MID + 5.8} 38 ${MID + 5.6} 28 ${MID + 3.4} Z`} fill={LIT} />
        {line(`M43.6 ${MID - 13} C39.4 ${MID - 7} 40.8 ${MID - 3} 46.6 ${MID} C40.8 ${MID + 3} 39.4 ${MID + 7} 43.6 ${MID + 13}`, DARK, 1.3)}
        {line(`M61 ${MID - 12} Q58.8 ${MID} 61 ${MID + 12}`, CREAM, 0.9)}
      </g>
      {line(`M47.6 ${MID} H59`, DARK, 0.7)}
      {thorns.map((d, i) => <path key={`h${i}`} d={d} fill={CREAM} stroke={PI} strokeWidth={0.45} strokeLinejoin="round" />)}
      <path d={carapace} fill="none" stroke={PI} strokeWidth={OW} strokeLinejoin="round" />
      {SIDES.map((s) => <PEye key={`e${s}`} x={28.6} y={MID + s * 6.4} r={2.2} ring="#4a3a36" />)}
      {horns.map((d, i) => <path key={`o${i}`} d={d} fill={LIT} stroke={PI} strokeWidth={0.9} strokeLinejoin="round" />)}
    </g>
  )
}
/** (items 1284, 1286, 1290, 1305) every food, printed on its own */
const PRINTS: Record<string, (p: { c: Ctx }) => ReactNode> = {
  ExtraFish: AyuArt, Saury: SauryArt, Mackerel: MackerelArt, Aji: AjiArt, Iwashi: IwashiArt, Shishamo: ShishamoArt, Hokke: HokkeArt,
  Nodoguro: NodoguroArt, Salmon: SalmonArt, Buri: BuriArt, Gindara: GindaraArt, ShrimpSkewer: ShrimpArt, Squid: SquidArt, Scallop: ScallopArt,
  Fries: FriesArt, Tempura: TempuraArt, IseEbi: IseEbiArt, Kinki: KinkiArt,
  // (item 2024: made of what's in the freezer, so pictured as it)
  OdoriAyu: AyuArt, ToroIwashi: IwashiArt, EbiMaki: ShrimpArt,
  GrilledShiitake: ShiitakeArt, Sausage: SausageArt, Yakitori: NegimaArt, PorkBelly: PorkBellyArt, BloodCake: BloodCakeArt, Shishito: ShishitoArt,
  KingOyster: KingOysterArt, Asparagus: AsparagusArt, Okra: OkraArt, Negi: NegiArt, Carrot: CarrotArt, Daikon: DaikonArt, NetMochi: MochiArt,
  MisoSoup: MisoArt, Tamagoyaki: DashiArt, Omurice: ChickenRiceArt, HandRoll: HandRollArt, EggDropSoup: StockPotArt, Egg: EggArt,
  GrilledCorn: CornArt, RiceBag: RiceBagArt, Onigiri: OnigiriArt, Potato: PotatoArt, SweetPotato: SweetPotatoArt, Onion: OnionArt, Gobo: GoboArt,
  Tomato: TomatoArt, Cucumber: CucumberArt, Eggplant: EggplantArt, Piman: PimanArt, Paprika: PaprikaArt, Sake: SakeArt, Nori: NoriArt,
  FryOil: FryOilArt, Shiso: ShisoArt, Batter: BatterArt, Edamame: EdamameArt, Hiyayakko: HiyayakkoArt, Tsukemono: TsukemonoArt,
}
/** what each food looks like (null: not drawn) */
function draw(id: string, c: Ctx): ReactNode {
  const Print = PRINTS[id]
  return Print ? <Print c={c} /> : null
}
/** the foods there's a picture of */
export const CUTE_IDS = new Set(Object.keys(PRINTS))
/** (item 1286) the waters each fish is from, its card's band showing them (the owner's: 「背景不為白，可以給不同的背景樣式，為三種: 深海、淡水、
 * 養殖魚類」): the sea's fish the deep sea's (「深海魚」 as they're sold here; the nodoguro and the black cod from deep down indeed), the ayu a
 * river's, the salmon and the yellowtail farmed (most of both on the market are); since item 1290 the seafood too (the squid the sea's, the
 * shrimp and the scallops farmed, as most are) and the made things on a cutting board (the frozen fries, tempura's makings); since item
 * 1305 the rest, on where they grow: what grows above the ground in a field, the roots and tubers in the soil, the mushrooms on the forest
 * floor, the rice in a paddy, the nori on a farm's net (it's grown on nets in the sea), the meat, the made things and the bottles on the
 * board; drawn in src/styles/hud.css */
export const HABITAT: Record<string, 'deep' | 'fresh' | 'farmed' | 'board' | 'field' | 'soil' | 'forest' | 'paddy'> = { ExtraFish: 'fresh',
  Saury: 'deep', Mackerel: 'deep', Aji: 'deep', Iwashi: 'deep', Shishamo: 'deep', Hokke: 'deep', Nodoguro: 'deep', Gindara: 'deep',
  IseEbi: 'deep', Kinki: 'deep', OdoriAyu: 'fresh', ToroIwashi: 'deep', EbiMaki: 'farmed', Salmon: 'farmed', Buri: 'farmed', Squid: 'deep', ShrimpSkewer: 'farmed', Scallop: 'farmed', Fries: 'board', Tempura: 'board',
  Shishito: 'field', Asparagus: 'field', Okra: 'field', Negi: 'field', GrilledCorn: 'field', Tomato: 'field', Cucumber: 'field', Eggplant: 'field',
  Piman: 'field', Paprika: 'field', Carrot: 'soil', Daikon: 'soil', Potato: 'soil', SweetPotato: 'soil', Onion: 'soil', Gobo: 'soil',
  GrilledShiitake: 'forest', KingOyster: 'forest', RiceBag: 'paddy', Onigiri: 'paddy', Nori: 'farmed', Sausage: 'board', Yakitori: 'board',
  PorkBelly: 'board', BloodCake: 'board', NetMochi: 'board', MisoSoup: 'board', Tamagoyaki: 'board', Omurice: 'board', HandRoll: 'board',
  EggDropSoup: 'board', Egg: 'board', Sake: 'board', FryOil: 'board', Shiso: 'field', Batter: 'board', Edamame: 'field', Hiyayakko: 'board',
  Tsukemono: 'board' }
/** (items 1286, 1290, 1305) the foods printed (all of them now), and the view of them on a card's band (long and the band wide: each filling it) */
export const PRINTED = new Set(Object.keys(PRINTS))
export const PRINT_VIEW = '3 31 122 60'
/** a food's cute picture, on the 128 square (`u`: the ids of its gradients, unique to this picture) */
export function CuteFood({ id, u }: { id: string; u: string }) {
  return <g>{draw(id, { u, n: 0 })}</g>
}
