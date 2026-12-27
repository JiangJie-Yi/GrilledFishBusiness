/*
 * The market's rare fish (item 2032), printed as the rest of the foods are (CuteFood: the slate ink, a few flat colours, a rim of paper), each on its own, by hand. In the owner's
 * market card, on the ice box's, in the menu's first card, and rubbed in black in his book of fish rubbings.
 */
import type { ReactNode } from 'react'
import {
  acrossD, alongD, closed, combRays, dotted, fanRays, FW, line, longD, netLines, onA, OW, PAPER, PBody, PEye, PFin, PForm, PI, pp, Rim, strew, strewOn, underD, type Along, type Ctx,
} from './CuteFood'

/** a long form along a curve through `pts` (Catmull-Rom), `hw(t)` its half-width a way along it: CuteFood's `along`, for one that winds more than once */
function course(pts: number[][], hw: (t: number) => number, n = 44): Along {
  const p = (i: number) => (i < 0 ? [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]] : i >= pts.length
    ? [2 * pts[pts.length - 1][0] - pts[pts.length - 2][0], 2 * pts[pts.length - 1][1] - pts[pts.length - 2][1]] : pts[i])
  const at = (t: number) => {
    const u = Math.min(0.99999, Math.max(0, t)) * (pts.length - 1), i = Math.floor(u), f = u - i, a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2)
    return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f))
  }
  const nrm = (t: number) => {
    const [x0, y0] = at(t - 0.004), [x1, y1] = at(t + 0.004), m = Math.hypot(x1 - x0, y1 - y0) || 1
    return [-(y1 - y0) / m, (x1 - x0) / m]
  }
  const ts = Array.from({ length: n + 1 }, (_, i) => i / n)
  const side = (k: number) => ts.map((t) => { const [px, py] = at(t), [qx, qy] = nrm(t), w = hw(t) * k; return [px + qx * w, py + qy * w] })
  return { at, nrm, ts, side, hw }
}
/** a fin along one edge of it (`k` -1 its upper, 1 its lower) from t0 to t1, standing `h(t)` out of it; and its rays, leaning back */
function edging(a: Along, k: 1 | -1, t0: number, t1: number, h: (t: number) => number, n: number) {
  const ts = Array.from({ length: 25 }, (_, i) => t0 + ((t1 - t0) * i) / 24)
  const out = (t: number, e: number) => { const [x, y] = a.at(t), [qx, qy] = a.nrm(t), w = (a.hw(t) + e) * k; return [x + qx * w, y + qy * w] }
  const d = `M${pp(ts.map((t) => out(t, -0.8)))} L${pp(ts.map((t) => out(t, h(t))).reverse())} Z`
  const rays = Array.from({ length: n }, (_, i) => { const t = t0 + ((t1 - t0) * (i + 0.5)) / n; return [...out(t, -0.8), ...out(Math.min(1, t + 0.018), h(t) + 0.6)] })
  return { d, rays }
}

/**
 * The threadfin (午仔魚): long and flat-sided, its blunt clear snout out over a mouth set underneath, its eye far forward; two sharp dorsals well apart, the anal under the second, its
 * tail deeply forked; and under its pectoral the four long threads it feels its way along the bottom by. Pale grey-green over silver, a breath of gold along its flank
 */
function Threadfin({ c }: { c: Ctx }) {
  const BACK = '#7f97a1', NET = '#97adb5', BAND = '#e2d6a4', BELLY = '#f5f4ec', DOTS = '#cbd3d3', FIN = '#d6c78f', RAY = '#8d7f4c'
  const top = 'M9.4 60.2 C11.2 57 16 54.2 24 52.4 C32 50.8 41 50 50 50.4 C64 51.2 78 54.8 89 59 C93 60.4 96 61.4 98.6 61.8'
  const bottom = 'M98.6 67 C95.6 67.6 92 68.8 88 70.6 C77 75.2 63 78 50 77.8 C40 77.6 31.4 75.8 25 72.4 C21.4 70.6 17.8 68.8 14.8 67.2 C10.8 65.8 8 63.2 9.4 60.2'
  const tail = 'M97 61.6 C102.4 58.4 109 52.6 118 44.4 C116.6 52 112.8 59 108.6 64.4 C112.8 69.8 116.6 76.8 118 84.4 C109 76.2 102.4 70.4 97 67.2 Z'
  const dorsal1 = 'M37.6 52 C38.8 46.6 41 41.8 44 38.4 C46.6 42.6 50.4 47.2 55.6 51.6 Z'
  const dorsal2 = 'M65 53 C66 47.4 68 43.8 70.8 41 C72.8 46.6 76.4 52 82.4 57.2 Z'
  const anal = 'M64.4 76.2 C65.4 80.8 67.4 83.8 70.2 86 C72.2 81 75.6 76.8 81 72.8 Z'
  const pelvic = 'M43 77 C44.4 79.4 46.4 81 49 81.6 C48.6 80 48.6 78.4 49 77 Z'
  const pectoral = 'M31.6 68.6 C36 66.4 42 66.6 46.8 69 C42 71.2 36 72 31.8 71.2 Z'
  const split = 'M8 62.6 C22 60.6 38 60 54 60.8 C70 61.6 86 63 101 64.2'
  const threads = ['M30.4 72 C38 75.4 47 79 57.6 80.4', 'M30 72.6 C36.6 77 44.6 81.6 54.6 84', 'M29.4 73 C34.6 78.2 41 83.6 49.8 86.6', 'M28.6 73.2 C32 78.6 37 84 43.6 87.8']
  return (
    <g>
      <Rim ds={[tail, dorsal1, dorsal2, anal, pelvic, closed(top, bottom)]} />
      {threads.map((d, i) => line(d, PAPER, 2.8, `tp${i}`))}
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(98.6, 64.4, 124, 42, 124, 87, 10)} />
      <PFin c={c} d={dorsal1} fill={FIN} ray={RAY} rays={combRays([38.4, 52.4], [55, 52], [42.6, 36.6], [58.6, 49.4], 6)} />
      <PFin c={c} d={dorsal2} fill={FIN} ray={RAY} rays={combRays([65.8, 53.6], [81.6, 57.6], [69.4, 39.2], [85, 54.6], 7)} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([65.2, 75.8], [80.4, 72.8], [68.8, 88], [84, 75], 6)} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([43.6, 77.2], [48.6, 77.2], [46.6, 82.6], [50.2, 82.4], 2)} sw={0.9} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(18, 64, 96, 78, 2.6, 13).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.42} fill={DOTS} />)}
        onBack={<path d={netLines(8, 46, 102, 66, 2.8, 1.5)} stroke={NET} strokeWidth={0.45} fill="none" />}
        over={<>
          <path d={split} transform="translate(0 1.4)" fill="none" stroke={BAND} strokeWidth={2.6} />
          {dotted('M30 57 C50 55 74 57.6 99 62.4', '#5f7883', 0.7, 1.9)}
          <path d="M6 58 L15.6 55.6 C13.8 60 14 64 16 68 L6 68 Z" fill="#e9e6d4" opacity={0.75} />
        </>} />
      {line('M30.4 52.6 C35 57.4 35 67.6 29.6 73.4', PI, FW, 'gill')}
      {line('M14.8 67.2 C18.4 68.4 22.4 68.6 26 67.4', PI, 1, 'mo')}
      <PEye x={19.4} y={60.6} r={3.1} ring="#efe9cf" />
      {threads.map((d, i) => line(d, PI, 0.95, `ti${i}`))}
      <PFin c={c} d={pectoral} fill="#e1d49e" ray={RAY} rays={fanRays(31.8, 70, 47, 68.6, 44.6, 71, 4)} />
    </g>
  )
}

/**
 * The beltfish (白帶魚): a ribbon of polished silver, waving; its long jaw pointed, the lower one out past the upper, its teeth bare; its eye big; one fin the whole length of its back;
 * no tail but a thread
 */
function Tachiuo({ c }: { c: Ctx }) {
  const a = course([[9, 60.4], [22, 56.4], [38, 60.6], [54, 69.6], [70, 70.6], [85, 60.6], [98, 55.6], [110, 61.4], [118.4, 73]],
    (t) => (t < 0.1 ? 1 + 6.2 * Math.sin((t / 0.1) * Math.PI * 0.5) : 0.35 + 6.85 * Math.pow(Math.max(0, 1 - (t - 0.1) / 0.9), 0.72)))
  const body = longD(a), fin = edging(a, -1, 0.13, 0.9, (t) => 4.2 * Math.sin(Math.min(1, (t - 0.12) / 0.1) * Math.PI * 0.5) * (1 - 0.55 * t) * Math.min(1, (0.9 - t) / 0.16), 46)
  return (
    <g>
      <Rim ds={[body, fin.d]} />
      <PFin c={c} d={fin.d} fill="#cfd9e2" ray="#7d90a3" rays={fin.rays} />
      <PForm c={c} d={body} fill="#eef2f5" on={<>
        <path d={`M${pp(a.side(-1))} L${pp(a.side(-0.3).reverse())} Z`} fill="#a9bccd" />
        <path d={underD(a, 0.62)} fill="#cfdae4" />
        {line(alongD(a, -0.16, 0.15, 0.97), '#ffffff', 1.5, 'lit')}
        {dotted(alongD(a, 0.34, 0.14, 0.93), '#8fa3b5', 0.8, 1.9)}
        {Array.from({ length: 26 }, (_, i) => line(acrossD(a, 0.16 + i * 0.028, -0.98, -0.42), '#8ea5b9', 0.5, `n${i}`))}
      </>} />
      {/* its jaws: the lower the longer, the teeth between them */}
      <path d="M8.6 62.6 L6.6 60.4 L19.8 59.4 L20 61.4 Z" fill="#dfe6ec" stroke={PI} strokeWidth={0.9} strokeLinejoin="round" />
      {[9.6, 12, 14.4].map((x, i) => <path key={i} d={`M${x} ${60.3 - i * 0.12} l0.8 2.1 l0.8 -2.2 Z`} fill="#ffffff" stroke={PI} strokeWidth={0.4} />)}
      {line(`M${onA(a, 0.142, -0.7).map((v) => v.toFixed(1)).join(' ')} Q${onA(a, 0.185, 0).map((v) => v.toFixed(1)).join(' ')} ${onA(a, 0.142, 0.72).map((v) => v.toFixed(1)).join(' ')}`, PI, FW, 'gill')}
      <PEye x={18.4} y={56.4} r={2.9} ring="#f4e7a8" />
      <path d="M27.6 60.6 C30.6 58.8 34.2 59.4 36.4 62.6 C33 63.6 29.8 63.4 27.4 62.6 Z" fill="#cfd9e2" stroke={PI} strokeWidth={0.9} strokeLinejoin="round" />
    </g>
  )
}

/** the salted mullet roe (烏魚子): the pair of lobes pressed and dried to amber, tied at their root with a bit of straw, fine veins through them; three slices cut off the end of one */
function Karasumi({ c }: { c: Ctx }) {
  const AMBER = '#e58b22', LIT = '#f7b84e', DEEP = '#b95f16', VEIN = '#c8701a'
  const lobe = (pts: number[][], w: number) => course(pts, (t) => w * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.82))), 0.44))
  const a = lobe([[17, 58], [40, 51.6], [66, 48], [98, 47]], 9.4), b = lobe([[17, 62], [38, 66], [60, 68.6], [79, 68.4]], 9.8)
  const on = (l: Along) => <>
    <path d={underD(l, 0.42)} fill={DEEP} opacity={0.55} />
    {line(alongD(l, -0.42, 0.1, 0.9), LIT, 3.4, 'lit')}
    {line(alongD(l, 0.02, 0.05, 0.9), VEIN, 0.9, 'v0')}
    {[0.2, 0.34, 0.48, 0.62, 0.76].map((t, i) => line(`M${onA(l, t, 0.02).map((v) => v.toFixed(1)).join(' ')} L${onA(l, t + 0.09, i % 2 ? -0.62 : 0.66).map((v) => v.toFixed(1)).join(' ')}`, VEIN, 0.7, `v${i + 1}`))}
    {strewOn(l, 4.6, 23).map(([x, y], i) => <circle key={`d${i}`} cx={x} cy={y} r={0.46} fill="#ffd98c" opacity={0.7} />)}
  </>
  const slices = [[90.5, 69, -14], [99, 71, -10], [107.6, 73, -6]] as const
  return (
    <g>
      <Rim ds={[longD(a), longD(b), ...slices.map(([x, y]) => `M${x - 5} ${y} a5 9.6 0 1 0 10 0 a5 9.6 0 1 0 -10 0 Z`)]} />
      <PForm c={c} d={longD(a)} fill={AMBER} on={on(a)} />
      <PForm c={c} d={longD(b)} fill={AMBER} on={on(b)} />
      {/* its root, and the straw round it */}
      <path d="M8.4 58 C11.6 55.4 17 54.6 21.4 56.4 C23 59 22.8 62 21 64.2 C16.6 65.8 11.4 65 8.2 62.6 C9.8 61.2 9.8 59.4 8.4 58 Z" fill="#ecd6a8" stroke={PI} strokeWidth={1.1} strokeLinejoin="round" />
      {line('M17.6 54.6 C16.4 58 16.4 62 17.8 65.8', '#f7ecca', 3, 'st')}{line('M16.2 54.8 C15 58.2 15 62 16.4 65.6 M19.2 54.6 C18 58 18 62 19.4 65.8', PI, 0.7, 'sti')}
      {line('M17.4 65.6 C15.6 69 13 71.4 10.2 72.4 M18.4 65.8 C18.8 69.4 18 72.4 16 75', PI, 0.9, 'tail')}
      {slices.map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x} ${y})`}>
          <ellipse cx={x} cy={y} rx={5} ry={9.6} fill={LIT} stroke={PI} strokeWidth={OW} />
          <ellipse cx={x + 0.5} cy={y} rx={3.3} ry={7.4} fill="#f39d2e" />
          {line(`M${x + 0.6} ${y - 5.6} V${y + 5.4}`, '#ffd98c', 0.9)}
        </g>
      ))}
    </g>
  )
}

/**
 * The sea bream in cherry blossom time (櫻鯛): deep and round-backed, its brow steep, its mouth small; one long dorsal, its spines stepping up and down again; a long pectoral, its tail forked
 * and edged dark. Rose over pale pink, and the blue spots like stars along its back
 */
function Sakuradai({ c }: { c: Ctx }) {
  const BACK = '#e2636c', NET = '#ee8e92', BAND = '#f8c2ba', BELLY = '#fdece5', DOTS = '#f3c6bd', FIN = '#ef9490', RAY = '#b8464f'
  const top = 'M9.6 67 C11 61.2 15.4 54.4 23.4 48.8 C31 43.8 42 41.6 53 42.6 C66 44 78 50 87 56.4 C91 58.8 94 60 97 60.6'
  const bottom = 'M97 67.8 C94 68.4 90.6 70 87 72 C77 77.6 64 81.6 51 81.4 C39.6 81.2 29.6 78.4 22.4 74.6 C16.8 71.8 11 70.2 9.6 67'
  const tail = 'M95.4 60.2 C101 57.4 108.6 50.6 117.4 44 C116 51.4 112.4 58.4 108.8 64.2 C112.4 70 116 77 117.4 84.4 C108.6 77.8 101 71 95.4 68.2 Z'
  const dorsal = 'M30.4 47 C31 42.6 32.6 39.6 35 37.8 L36.6 40.4 L39.6 35.8 L41.6 39 L45 34.6 L47 38 L50.6 34.2 L52.6 37.8 L56.2 34.8 L58 38.6 L61.6 36.4 L63.2 40.6 L66.6 39.2 L68 43 C74 43.4 80 47.4 84 53.4 L82.6 56 Z'
  const anal = 'M63.6 79.8 C65 83.2 67.4 85 70.4 85.2 C74.6 83 78.8 79.4 82.6 74.4 Z'
  const pelvic = 'M36 79.8 C37.8 83.8 40.8 86.6 44.8 87.6 C44.2 85 44.2 82.6 44.8 80.4 Z'
  const pectoral = 'M34 65 C40.6 62.2 49.8 62.8 58.4 67.4 C49.8 69 40.6 69.4 34.2 68.2 Z'
  const split = 'M8 66.4 C20 62.8 36 60.8 54 61.6 C72 62.4 86 63.6 100 64.4'
  return (
    <g>
      <Rim ds={[tail, dorsal, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(97, 64.2, 123, 42, 123, 86, 10)} />
      {line('M117.4 44 C116 51.4 112.4 58.4 108.8 64.2 C112.4 70 116 77 117.4 84.4', '#7c2c38', 1.9, 'edge')}
      <PFin c={c} d={dorsal} fill={FIN} ray={RAY} rays={combRays([31.2, 48], [82, 56], [35.6, 34], [88, 50], 15)} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([64.4, 79.8], [82, 74.6], [68, 87], [86, 77], 6)} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([36.8, 80], [44.4, 80.4], [41, 88.6], [46.4, 88.2], 3)} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(16, 66, 95, 81, 2.6, 19).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.44} fill={DOTS} />)}
        onBack={<path d={netLines(6, 40, 100, 66, 3, 1.4)} stroke={NET} strokeWidth={0.45} fill="none" />}
        over={<>
          <path d={split} transform="translate(0 1.6)" fill="none" stroke={BAND} strokeWidth={3} />
          {strew(37, 47.6, 92, 66, 5.4, 41).map(([x, y], i) => <circle key={`b${i}`} cx={x} cy={y} r={0.95} fill="#3f9fd0" />)}
        </>} />
      {line('M35 47.4 C41 53.4 41.2 68.6 34.4 77', PI, FW, 'gill')}
      {line('M29.4 53.4 C33 58.4 33.2 67 29.8 73', '#b9404b', 0.65, 'pre')}
      {line('M9.8 67.4 C13 68.8 16.6 69.2 19.8 68.4', PI, 1, 'mo')}
      {line('M20.4 54.6 C22.6 53 25.6 53 27.8 54.4', '#3f9fd0', 1.3, 'brow')}
      <PEye x={24.4} y={59.2} r={3.5} ring="#f7e2b4" />
      <PFin c={c} d={pectoral} fill="#f6ada4" ray={RAY} rays={fanRays(34.4, 66.8, 58.6, 65.8, 55, 68.8, 5)} />
    </g>
  )
}

/**
 * The tilefish (馬頭魚・甘鯛): its forehead straight up from its mouth, like a horse's, the eye high on it with a white wedge behind; long and even after that, one low dorsal nearly all its
 * back, the anal as long under it; its tail streaked yellow. Coral over cream, its scales standing (they're what's crisped)
 */
function Amadai({ c }: { c: Ctx }) {
  const BACK = '#df7b6b', NET = '#f3aa94', BAND = '#f8d39c', BELLY = '#fcf0e6', DOTS = '#f0cab8', FIN = '#f3b893', RAY = '#c0634e'
  const top = 'M11.4 70 C10.4 64.6 11.8 57.4 16.8 53 C21 49.6 28 48.6 36 48.8 C52 49.4 72 53.4 88 58.4 C92 59.6 95 60.4 97.6 60.8'
  const bottom = 'M97.6 67.2 C94.6 67.6 91.4 68.4 88 69.6 C72 74.6 52 77.8 36 77.8 C26 77.6 19 76.6 15 74.4 C12.6 73 11.8 71.6 11.4 70'
  const tail = 'M96 60.4 C101.4 57.6 108.6 53.2 116.8 50.4 C115.2 55 116 60 113.4 64 C116 68 115.2 73 116.8 77.6 C108.6 74.8 101.4 70.4 96 67.6 Z'
  const dorsal = 'M32.6 50.2 C33.4 45.8 35.8 42.6 39.2 41 C54 40.6 71 44.6 87 52.4 L85 58.4 Z'
  const anal = 'M51.6 76.6 C53.4 80.6 56.6 82.8 60.4 83.4 C69.2 81.8 78 78 85 71.6 L84.6 70 Z'
  const pelvic = 'M27 77 C28.8 80.8 31.4 83 34.8 83.8 C34.4 81.6 34.4 79.4 34.8 77.4 Z'
  const pectoral = 'M31 65 C36.4 62 43.6 62.4 50 66 C43.6 68.2 36.4 68.8 31.2 67.8 Z'
  const split = 'M8 67 C20 63.8 36 62.2 54 62.6 C72 63 86 63.8 100 64.2'
  return (
    <g>
      <Rim ds={[tail, dorsal, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(97.4, 64, 121, 46, 121, 82, 9)} />
      {[['M100 62 C105 60 110 57.4 114.6 54.8'], ['M100 63.6 C105 62.8 109.6 61.6 114 60'], ['M100 65 C105 66 109.6 67 114 68.4'], ['M100 66.6 C105 68.8 110 71.2 114.6 73.6']].map(([d], i) => line(d, '#f2c02e', 1.5, `y${i}`))}
      <PFin c={c} d={dorsal} fill={FIN} ray={RAY} rays={combRays([33.4, 51], [85.4, 58], [38, 38.6], [91, 50], 17)} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([52.4, 76.4], [84.6, 71], [57, 85.6], [89.4, 73], 11)} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([27.8, 77.2], [34.4, 77.4], [31.4, 85], [36, 84.6], 3)} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(16, 65, 96, 77.6, 2.6, 27).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.44} fill={DOTS} />)}
        onBack={strew(33, 49, 99, 66, 3.2, 5).map(([x, y], i) => <path key={`k${i}`} d={`M${(x - 1.3).toFixed(1)} ${(y - 1).toFixed(1)} q2.4 1 0 2.2`} fill="none" stroke={NET} strokeWidth={0.75} strokeLinecap="round" />)}
        over={<>
          <path d={split} transform="translate(0 1.6)" fill="none" stroke={BAND} strokeWidth={2.8} />
          {dotted('M33 56.6 C52 55.4 76 57.8 98 62', '#a94b3c', 0.75, 1.9)}
        </>} />
      <path d="M22.6 60.8 L29.8 64.6 L21.4 66.6 Z" fill="#fffdf6" stroke={PI} strokeWidth={0.6} strokeLinejoin="round" />
      {line('M31 50 C36 55.6 36.2 69.4 30.4 76.4', PI, FW, 'gill')}
      {line('M11.6 70.6 C14.6 71.6 18 71.6 21 70.4', PI, 1.1, 'mo')}
      <PEye x={20.6} y={57.4} r={3.7} ring="#f8e7ba" />
      <PFin c={c} d={pectoral} fill="#f9cdae" ray={RAY} rays={fanRays(31.4, 66.6, 50.2, 64.8, 47, 68, 5)} />
    </g>
  )
}

/** the bluefin's collar (黑鮪魚下巴): the thick crescent behind its gill, the dark skin round its outside, silver under it, the red flesh marbled white; its long fin still on it */
function TunaKama({ c }: { c: Ctx }) {
  const SKIN = '#39485a', FLESH = '#cb3f49', FAT = '#f4bdb1', FIN = '#46586b', RAY = '#7e92a6'
  const outer = 'M31 87 C17 81.6 9.6 70.4 11.4 58 C13.4 45 26 35.4 42.6 34.8 C57 34.6 69.6 39.8 77.6 48.6'
  const all = `${outer} C78.2 54 76 58.4 71 60.2 C62.4 56.2 53.6 56.4 48.4 61 C43.6 65.6 43.8 73.6 48.6 81 C45.4 86.6 38 89 31 87 Z`
  const fin = 'M66 43.4 C82 43 100 51.4 117.6 71.4 C102 65.4 85 62.6 67.6 60 C71.4 55 71 48.4 66 43.4 Z'
  return (
    <g>
      <Rim ds={[all, fin]} />
      <PFin c={c} d={fin} fill={FIN} ray={RAY} rays={fanRays(58, 50, 120, 60, 112, 78, 11)} sw={OW} />
      <PForm c={c} d={all} fill={FLESH} on={<>
        {/* the skin round its outside, the silver under it, the fat next to that */}
        <path d={outer} fill="none" stroke={FAT} strokeWidth={17} />
        <path d={outer} fill="none" stroke="#aab8c4" strokeWidth={11.4} />
        <path d={outer} fill="none" stroke={SKIN} strokeWidth={7.4} />
        {/* its marbling, following the bend */}
        {['M34 82 C25 76 21.6 67 23.8 58.6 C26.4 49.6 36 44.6 48 45.2 C56 45.6 63.6 48.4 69.4 52.6', 'M39.4 83.6 C31 76.6 28 67.4 30.6 59.8 C33.6 52.6 41.8 49 51.4 49.8 C58 50.4 63.6 52.4 68 55.4',
          'M44 82.2 C36.6 75 34.6 67 37.4 60.8 C40.6 54.8 48 52.6 55.4 53.8 C59.6 54.6 63 55.6 66.4 57.2'].map((d, i) => line(d, FAT, i === 1 ? 1.7 : 1.2, `m${i}`))}
        {['M27 70 L32.6 66.4', 'M28.6 60 L35 58.8', 'M35 50.4 L39.6 55', 'M47 46.6 L48.4 52.6', 'M58.6 48.6 L57 54', 'M33 77 L38.4 72.4'].map((d, i) => line(d, FAT, 0.9, `x${i}`))}
      </>} />
      <path d="M31 87 C38 89 45.4 86.6 48.6 81 C46.4 77.6 45 74.2 44.6 71 C39 73.6 33 79 31 87 Z" fill="#e2626a" stroke={PI} strokeWidth={0.9} strokeLinejoin="round" />
      {line('M35.4 85 C37.4 80.4 40.8 77 44.8 75.4 M40 85.4 C41.6 82 43.6 79.8 46.4 78.2', FAT, 1, 'cut')}
      {line('M17.4 66 C16 56 24 45 38 41.6', '#6f8398', 1.1, 'sheen')}
    </g>
  )
}

/** the wild eel (天然鰻): long and round, winding; its fin low along its back, round its tail's point and up under it; a small round pectoral, a small eye, a wide mouth. Olive black over gold */
function Unagi({ c }: { c: Ctx }) {
  const BACK = '#4d5a40', BELLY = '#f3df9f', FIN = '#66734f', RAY = '#3f4a33'
  const a = course([[9.4, 58.6], [24, 51.6], [40, 52.4], [54, 63.4], [68, 75.4], [85, 74.2], [99, 61.4], [116, 49]],
    (t) => (t < 0.09 ? 2.4 + 5 * Math.sin((t / 0.09) * Math.PI * 0.5) : t < 0.55 ? 7.4 : 7.4 * Math.pow(Math.max(0, 1 - (t - 0.55) / 0.45), 0.62) + 0.5))
  // (both down to nothing at its tail's point, where they meet)
  const end = (t: number) => Math.sqrt(Math.max(0, Math.min(1, (0.995 - t) / 0.16)))
  const body = longD(a), up = edging(a, -1, 0.34, 0.995, (t) => 3.4 * Math.sin(Math.min(1, (t - 0.33) / 0.12) * Math.PI * 0.5) * end(t), 26)
  const under = edging(a, 1, 0.46, 0.995, (t) => 3.2 * Math.sin(Math.min(1, (t - 0.45) / 0.12) * Math.PI * 0.5) * end(t), 20)
  return (
    <g>
      <Rim ds={[body, up.d, under.d]} />
      <PFin c={c} d={up.d} fill={FIN} ray={RAY} rays={up.rays} />
      <PFin c={c} d={under.d} fill="#a59a62" ray="#7b7145" rays={under.rays} />
      <PForm c={c} d={body} fill={BACK} on={<>
        <path d={underD(a, 0.3)} fill={BELLY} />
        {line(alongD(a, 0.3, 0.02, 0.98), '#a99a55', 1.6, 'part')}
        {line(alongD(a, -0.5, 0.08, 0.86), '#7d8c68', 1.7, 'lit')}
        {dotted(alongD(a, -0.06, 0.14, 0.95), '#2c3525', 0.8, 2)}
      </>} />
      {line(`M${onA(a, 0.012, 0.35).map((v) => v.toFixed(1)).join(' ')} L${onA(a, 0.085, 0.42).map((v) => v.toFixed(1)).join(' ')}`, PI, 1, 'mo')}
      <PEye x={onA(a, 0.05, -0.36)[0]} y={onA(a, 0.05, -0.36)[1]} r={1.8} ring="#e9d58c" />
      {line(`M${onA(a, 0.155, 0.3).map((v) => v.toFixed(1)).join(' ')} L${onA(a, 0.16, 0.86).map((v) => v.toFixed(1)).join(' ')}`, PI, FW, 'gill')}
      <PFin c={c} d="M28.6 53.6 C32 51 36 51.6 38.4 54.6 C36.4 58.4 32.4 59.6 28.8 57.6 Z" fill={FIN} ray={RAY} rays={fanRays(28.6, 55.6, 40, 50.6, 37, 60, 5)} />
    </g>
  )
}

/**
 * The longtooth grouper (九繪): heavy, its head a third of it, its big jaw out past the upper one; the dorsal's spines low and its soft end round, its tail a round fan, its pectoral another;
 * brown, seven dark bands leaning across it, through the eye too
 */
function Kue({ c }: { c: Ctx }) {
  const BACK = '#a98458', NET = '#bd9a6c', BELLY = '#e6d2ac', DOTS = '#cdb283', BAR = '#5d4229', FIN = '#8d6a45', RAY = '#54391f'
  const top = 'M9.6 62.8 C12 57.8 18 52.4 26 48.6 C34 45.2 44 44 54 45 C67 46.4 79 51.6 89 57.2 C92.4 58.8 95 59.6 97.4 60'
  const bottom = 'M97.4 69 C94.6 69.8 91.4 71.4 88 73.4 C77 79 64 82.4 51 82.2 C39 81.8 28 78.8 20.4 74.8 C14 71.8 8.2 70 7.4 66.8 C7.2 65 8.4 63.8 9.6 62.8'
  const tail = 'M95.4 59.6 C102 55.8 108.6 53.8 113.8 55 C118 60 118 69.4 114 74.4 C108.8 75.6 102 73.2 95.4 69.4 Z'
  const dorsal = 'M32.6 47.6 C33 43.4 34.6 40.4 37 38.8 L39.4 41 L42.4 37.4 L45 40.2 L48.2 36.8 L50.8 39.8 L54.2 37 L56.8 40.4 L60 38.4 L62.4 42 C68.6 38.4 76.6 40.6 81.4 46.8 C83.6 49.8 84.4 53 83.8 56 Z'
  const anal = 'M62.6 80.2 C64 84.8 67.4 87.4 72 87.2 C77.2 86 80.8 81.4 81.8 75.6 Z'
  const pelvic = 'M35.6 80.4 C37.6 84.6 40.8 87 45 87.6 C44.4 85.2 44.4 83 45 81.2 Z'
  const pectoral = 'M35.6 64.8 C41.6 60.4 49.6 61 54 65.4 C52 71.4 43.6 74 36 71.4 Z'
  const split = 'M6 66.8 C20 67.6 36 69 54 69.4 C72 69.4 86 67.4 100 65.6'
  const bars = [[36, 5], [47, 5.4], [58, 5.4], [69, 5], [79.6, 4.4], [89, 3.8]].map(([x, w]) => `M${x + 7} 40 L${x + 7 + w} 40 L${x - 6 + w} 86 L${x - 6} 86 Z`)
  return (
    <g>
      <Rim ds={[tail, dorsal, anal, pelvic, closed(top, bottom)]} />
      <PFin c={c} d={tail} fill={FIN} ray={RAY} rays={fanRays(94, 64.5, 122, 46, 122, 83, 11)} />
      <PFin c={c} d={dorsal} fill={FIN} ray={RAY} rays={combRays([33.4, 48.6], [83.4, 56.6], [37.6, 35.4], [89.4, 47], 15)} />
      <PFin c={c} d={anal} fill={FIN} ray={RAY} rays={combRays([63.4, 80.2], [81.2, 75.8], [66.6, 89.4], [87, 80], 7)} />
      <PFin c={c} d={pelvic} fill={FIN} ray={RAY} rays={combRays([36.4, 80.6], [44.6, 81.2], [41, 89], [46.6, 88.6], 3)} />
      <PBody c={c} top={top} bottom={bottom} split={split} back={BACK} belly={BELLY}
        onBelly={strew(14, 68, 95, 82, 2.8, 31).map(([x, y], i) => <circle key={`s${i}`} cx={x} cy={y} r={0.5} fill={DOTS} />)}
        onBack={<path d={netLines(6, 42, 100, 72, 3, 1.4)} stroke={NET} strokeWidth={0.45} fill="none" />}
        over={<>
          {bars.map((d, i) => <path key={`b${i}`} d={d} fill={BAR} opacity={0.82} />)}
          <path d="M26 46 L31.4 45.4 C26 54 22 62 14.4 70.4 L10.8 68.6 C17.6 61 21.6 54 26 46 Z" fill={BAR} opacity={0.82} />
        </>} />
      {line('M36.6 46.6 C44 54 44 70.4 36 79.4', PI, FW + 0.2, 'gill')}
      {line('M7.8 66 C13.6 68.6 20.6 69.4 27 68', PI, 1.7, 'mo')}

      <PEye x={24.2} y={57} r={3.4} ring="#efc766" />
      <PFin c={c} d={pectoral} fill="#a47e52" ray={RAY} rays={fanRays(35, 68, 56, 60, 48, 76, 8)} />
    </g>
  )
}

/** one of them by its id (null: another food) */
export function RareFishArt({ id, c }: { id: string; c: Ctx }): ReactNode {
  switch (id) {
    case 'Threadfin': return <Threadfin c={c} />
    case 'Tachiuo': return <Tachiuo c={c} />
    case 'Karasumi': return <Karasumi c={c} />
    case 'Sakuradai': return <Sakuradai c={c} />
    case 'Amadai': return <Amadai c={c} />
    case 'TunaKama': return <TunaKama c={c} />
    case 'Unagi': return <Unagi c={c} />
    case 'Kue': return <Kue c={c} />
    default: return null
  }
}
