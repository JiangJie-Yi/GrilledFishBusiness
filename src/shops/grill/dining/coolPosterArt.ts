import { brushText } from '@/scene/props/signFont'

/**
 * (item 1199, the owner's 「然後旁邊牆壁多一些清涼海報」; item 1217, the owner's 「這邊的清涼海報是指辣妹那種」) the pictures on the summer
 * posters on the stock room's back wall: three brewers' campaign posters, each a grown woman in a bikini with the drink, drawn as such
 * posters' girls are (a model's figure, seven and a half heads tall, her weight on one leg, a wink or a smile at you, her hair in the
 * wind), and the 氷 flag's 「かき氷はじめました」. Every brand made up (なぎさビール, かもめハイボール, 青空レモンサワー), no one real drawn.
 * Old paper over each: yellowed and faded a little, a crease, its corners taped. Painted on a canvas once (and again once the sign font is
 * in); kept apart from the posters' meshes (coolPosters) so a page can paint it on its own to look at.
 */
type Ctx = CanvasRenderingContext2D
/** the picture: four cells, two across, each a poster's paper (PW by PH) with a margin round it for its tape */
export const PW = 400, PH = 560, PM = 24, CW = PW + 2 * PM, CH = PH + 2 * PM
export const ATLAS_W = 2 * CW, ATLAS_H = 2 * CH
const INK = '#3a2216'

/** a closed path's fill and its ink line */
function fillInk(g: Ctx, fill: string | CanvasGradient, w = 3) {
  g.fillStyle = fill
  g.fill()
  g.lineWidth = w
  g.strokeStyle = INK
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.stroke()
}
/** vertical words, a character at a time down from (x, y) */
function vertical(g: Ctx, text: string, x: number, y: number, size: number, o: Parameters<typeof brushText>[5], step = 1.02) {
  ;[...text].forEach((ch, i) => brushText(g, ch, x, y + i * size * step, size, o))
}
/** plain small words (Latin, or a line under the brand) */
function plain(g: Ctx, text: string, x: number, y: number, size: number, fill: string, weight = 800, spacing = 2) {
  g.save()
  g.font = `${weight} ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;(g as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`
  g.fillStyle = fill
  g.fillText(text, x, y)
  g.restore()
}

// ---------------------------------------------------------------------------------------------------------------------------------
// The girls. Drawn in her own measure: one unit her head's height, (0, 0) the crown of her head, y down; her own left is the picture's
// right. Light from the upper left: each part's shade is a band along its right and lower edges (the part's own shape, filled again
// offset up and left in its lit colour, over its shade).

type P = [number, number]
/** a point of a smooth outline; a third value of 1 makes it a corner */
type SP = [number, number] | [number, number, number]
/** a smooth curve through the points (Catmull-Rom, as Béziers), closed unless said */
function curve(g: Ctx, pts: SP[], closed = true) {
  const n = pts.length
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))])
  g.moveTo(pts[0][0], pts[0][1])
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2)
    const a = p1[2] ? 0 : 1 / 6, b = p2[2] ? 0 : 1 / 6
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * a, p1[1] + (p2[1] - p0[1]) * a, p2[0] - (p3[0] - p1[0]) * b, p2[1] - (p3[1] - p1[1]) * b, p2[0], p2[1])
  }
  if (closed) g.closePath()
}
/** a limb's outline round its bone line ([x, y, its width there] at each point), its ends rounded */
function limbOutline(chain: [number, number, number][]): SP[] {
  const n = chain.length
  const dir = (i: number): P => {
    const a = chain[Math.max(0, i - 1)], b = chain[Math.min(n - 1, i + 1)]
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1
    return [dx / d, dy / d]
  }
  const L: SP[] = [], R: SP[] = []
  chain.forEach(([x, y, w], i) => {
    const [dx, dy] = dir(i)
    L.push([x - dy * w / 2, y + dx * w / 2])
    R.push([x + dy * w / 2, y - dx * w / 2])
  })
  const [ex, ey] = dir(n - 1), [sx, sy] = dir(0), e = chain[n - 1], s = chain[0]
  return [...L, [e[0] + ex * e[2] * 0.5, e[1] + ey * e[2] * 0.5], ...R.reverse(), [s[0] - sx * s[2] * 0.5, s[1] - sy * s[2] * 0.5]]
}
const mirror = (pts: SP[]): SP[] => pts.map((p) => (p.length > 2 ? [-p[0], p[1], p[2]!] : [-p[0], p[1]]))

/** an arm: where its elbow and wrist are (her measure), and what its hand does */
type Arm = {
  e: P
  w: P
  /** holding the drink (its fingers round it), on her hip, behind her head (out of sight), or open, down by her */
  hand: 'hold' | 'hip' | 'head' | 'open'
  /** (item 1253) a hand that holds or is on her hip: where its knuckles are (the middle of their row), which way its fingers go from there
   * (an angle, 0 the picture's right, y down) and how far they show; holding, its thumb over what it holds or out of sight behind it */
  k?: P
  fa?: number
  fl?: number
  thumb?: 'over' | 'behind'
}
export type Girl = {
  /** where her crown is on the poster, and her head's height there */
  x: number
  y: number
  H: number
  skin: string
  skinShade: string
  hair: string
  hairShade: string
  hairShine: string
  style: 'wavy' | 'pony' | 'straight'
  /** the wind in her hair: + toward the picture's right */
  wind: number
  suit: string
  suitShade: string
  /** the bikini's edging and strings */
  trim: string
  dots?: string
  stripes?: string
  lips: string
  /** her iris */
  iris: string
  face: 'wink' | 'smile' | 'grin'
  /** her hips' tilt (radians; + her left hip, the picture's right, up) */
  hips: number
  /** her head's tilt (radians, + toward the picture's right) */
  tilt: number
  /** the picture's left arm and right arm */
  l: Arm
  r: Arm
  /** hoops in her ears */
  hoops?: string
  /** sunglasses pushed up on her head */
  shades?: boolean
}
const LINE = '#4a2418'
/** (item 1229) her right leg hole's line, from her hip's side down round to between her legs (her body's own lower edge too: drawGirl) */
const LEG_HOLE: SP[] = [[-0.6, 3.72], [-0.36, 3.84], [-0.2, 3.95], [-0.1, 4.02]]

/**
 * One of the posters' girls (see Girl). `hold` draws the drink in her hand, its place from the given poster point (pixels: her knuckles'
 * where they are round it), after all of her but the hand round it.
 */
export function drawGirl(g: Ctx, G: Girl, hold?: (x: number, y: number) => void) {
  const px = 1 / G.H
  // (her body bent at the waist: the hips tilted one way, the chest a little the other, round her waist's middle; her hips out over the
  // leg she stands on)
  const D = ([x, y, c]: SP | [number, number, number?]): SP => {
    const t = y < 2.3 ? -0.45 : y > 3.25 ? 1 : -0.45 + ((y - 2.3) / 0.95) * 1.45
    const a = G.hips * t
    const cx = 0, cy = 2.9
    const dx = x - cx, dy = y - cy
    const shift = y > 2.9 ? Math.min(1, (y - 2.9) / 0.7) * -G.hips * 0.9 : 0
    const out: SP = [cx + dx * Math.cos(a) - dy * Math.sin(a) + shift, cy + dx * Math.sin(a) + dy * Math.cos(a)]
    if (c) out.push(c)
    return out
  }
  const Dl = (pts: SP[]) => pts.map(D)
  g.save()
  g.translate(G.x, G.y)
  g.scale(G.H, G.H)
  g.lineJoin = 'round'
  g.lineCap = 'round'

  const ink = (w = 1.8, colour = LINE) => { g.lineWidth = w * px; g.strokeStyle = colour; g.stroke() }
  /** a part's fill with its shade along its lower right: the shape in shade, then again in light offset up and left, inside it */
  const shaded = (path: () => void, lit: string | CanvasGradient, shade: string, off: P = [-0.09, -0.05]) => {
    g.save()
    g.beginPath(); path(); g.clip()
    g.fillStyle = shade; g.fill()
    g.translate(off[0], off[1])
    g.beginPath(); path()
    g.fillStyle = lit; g.fill()
    g.restore()
  }

  // ---- where her head goes: its middle half a head over her chin, tilted on her neck
  const neck = D([0, 0.95])
  const headTo = () => { g.translate(neck[0], neck[1]); g.rotate(G.tilt); g.translate(0, -0.45) }

  // ---- her hair behind her
  g.save(); headTo(); hairBack(g, G, px); g.restore()

  // ---- her arms' bones (item 1253: one outline round the whole arm folded over itself where it bent, its line kinked across it): the upper
  // arm round at its shoulder, fuller at the biceps, slim to the elbow and its point a little past it; the forearm fuller under the elbow,
  // slim to the wrist; each its own shape, the forearm over the upper arm where they cross
  const shoulder = (s: number): P => { const [x, y] = D([s * 0.74, 1.6]); return [x, y] }
  const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const upperArm = (s: number, A: Arm): [number, number, number][] => {
    const S = shoulder(s), E = A.e, d = Math.hypot(E[0] - S[0], E[1] - S[1]) || 1
    const tip: P = [E[0] + ((E[0] - S[0]) / d) * 0.035, E[1] + ((E[1] - S[1]) / d) * 0.035]
    return [[...S, 0.3], [...lerp(S, E, 0.3), 0.262], [...lerp(S, E, 0.62), 0.222], [...lerp(S, E, 0.88), 0.178], [...tip, 0.13]]
  }
  const foreArm = (A: Arm): [number, number, number][] => {
    const E = A.e, W = A.w
    return [[...E, 0.168], [...lerp(E, W, 0.2), 0.192], [...lerp(E, W, 0.5), 0.162], [...lerp(E, W, 0.8), 0.128], [...W, 0.112]]
  }
  // ---- her legs
  const legs: [number, number, number][][] = [
    [[-0.41, 3.6, 0.86], [-0.39, 4.25, 0.76], [-0.34, 4.95, 0.6], [-0.28, 5.62, 0.38], [-0.28, 6.05, 0.42], [-0.25, 6.7, 0.26], [-0.22, 7.15, 0.17]],
    [[0.41, 3.6, 0.86], [0.36, 4.25, 0.76], [0.27, 4.95, 0.6], [0.15, 5.6, 0.38], [0.17, 6.05, 0.42], [0.2, 6.7, 0.26], [0.22, 7.15, 0.17]],
  ].map((c) => c.map(([x, y, w]) => { const [a, b] = D([x, y]); return [a, b, w] as [number, number, number] }))
  for (const c of legs) {
    const out = limbOutline(c)
    shaded(() => curve(g, out), G.skin, G.skinShade, [-0.1, 0])
    g.beginPath(); curve(g, out); ink()
  }

  // ---- her body, neck to thighs (its line stops where her legs go on, under her bikini); (item 1229) its lower edge where her bikini's
  // leg holes are, from her hips' sides down to between her legs, so all of it below her waist is under her bikini (its edge and its shade
  // along it, cut across her thighs, had shown as skin coloured corners at her hips either side of it)
  const SIDE: SP[] = [
    [-0.135, 0.8], [-0.15, 1.08], [-0.24, 1.24], [-0.52, 1.35], [-0.76, 1.46], [-0.85, 1.62], [-0.8, 1.8], [-0.7, 1.93, 1],
    [-0.72, 2.08], [-0.64, 2.38], [-0.47, 2.86], [-0.64, 3.25], [-0.86, 3.62, 1], ...LEG_HOLE,
  ]
  const torso = Dl([...SIDE, [0, 4.06], ...mirror(SIDE).reverse()])
  shaded(() => curve(g, torso), G.skin, G.skinShade, [-0.11, -0.02])
  g.save()
  // (shade: under her chin on her neck, under her breasts, round her navel)
  g.beginPath(); curve(g, torso); g.clip()
  g.fillStyle = G.skinShade
  g.beginPath(); curve(g, Dl([[-0.16, 0.86], [0, 1.02], [0.16, 0.86], [0.18, 0.7], [-0.18, 0.7]])); g.fill()
  g.globalAlpha = 0.55
  g.beginPath(); curve(g, Dl([[-0.66, 2.3], [-0.36, 2.48], [-0.05, 2.36], [0.05, 2.36], [0.36, 2.48], [0.66, 2.3], [0.6, 2.2], [-0.6, 2.2]])); g.fill()
  g.globalAlpha = 1
  g.restore()
  g.save()
  g.beginPath(); g.rect(-6, -2, 12, 5.82); g.clip()
  g.beginPath(); curve(g, torso); ink()
  g.restore()
  // (her collarbones, navel, the line down her middle)
  g.lineWidth = 1.1 * px; g.strokeStyle = G.skinShade
  for (const s of [-1, 1]) { g.beginPath(); curve(g, Dl([[s * 0.13, 1.33], [s * 0.32, 1.38], [s * 0.52, 1.37]]), false); g.stroke() }
  g.beginPath(); curve(g, Dl([[0, 2.5], [0.01, 2.75], [0, 2.95]]), false); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1
  g.lineWidth = 1.6 * px; g.strokeStyle = LINE
  g.beginPath(); curve(g, Dl([[0.005, 3.0], [-0.012, 3.06], [0.005, 3.11]]), false); g.stroke()

  // ---- her bikini: the bottom, then the top
  const pattern = (y0: number, y1: number) => {
    if (G.stripes) {
      g.fillStyle = G.stripes
      for (let y = y0; y < y1; y += 0.16) g.fillRect(-3, y, 6, 0.075)
    }
    if (G.dots) {
      g.fillStyle = G.dots
      for (let y = y0, k = 0; y < y1; y += 0.12, k++) for (let x = -3 + (k % 2) * 0.06; x < 3; x += 0.12) { g.beginPath(); g.arc(x, y, 0.028, 0, Math.PI * 2); g.fill() }
    }
  }
  const suitPart = (pts: SP[], y0: number, y1: number) => {
    const path = () => curve(g, pts)
    shaded(path, G.suit, G.suitShade, [-0.06, -0.06])
    g.save(); g.beginPath(); path(); g.clip(); pattern(y0, y1)
    // (a gloss along its upper left)
    g.fillStyle = 'rgba(255,255,255,0.18)'
    g.translate(-0.05, -0.05); g.beginPath(); path(); g.translate(0.1, 0.1); g.rect(-6, -2, 12, 12); g.fill('evenodd')
    g.restore()
    g.beginPath(); path(); ink(1.6)
  }
  // (item 1229: the bottom's cloth all the way round to her hips' sides, a band of it over each hip from her waist down to her leg holes,
  // as a bikini's is: no skin between it and her outline there)
  const bottom = Dl([[-0.74, 3.35, 1], [-0.36, 3.43], [0, 3.47], [0.36, 3.43], [0.74, 3.35, 1], [0.8, 3.47], [0.86, 3.62, 1], ...mirror(LEG_HOLE),
    [0, 4.06, 1], ...[...LEG_HOLE].reverse(), [-0.86, 3.62, 1], [-0.8, 3.47]])
  suitPart(bottom, 3.3, 4.1)
  // (a bow tied at her left hip, on its band)
  g.lineWidth = 2.6 * px; g.strokeStyle = G.trim
  {
    const [bx, by] = D([0.8, 3.44])
    g.fillStyle = G.trim
    for (const a of [-0.5, 0.6]) { g.save(); g.translate(bx, by); g.rotate(a); g.beginPath(); g.ellipse(0.06, 0, 0.065, 0.032, 0, 0, Math.PI * 2); g.fill(); g.restore() }
    g.lineWidth = 2.2 * px
    g.beginPath(); curve(g, [[bx, by], [bx + 0.02, by + 0.12], [bx - 0.01, by + 0.22]], false); g.stroke()
    g.beginPath(); curve(g, [[bx, by], [bx + 0.07, by + 0.1], [bx + 0.09, by + 0.19]], false); g.stroke()
  }
  for (const s of [-1, 1]) {
    // (each cup: from its string's knot at the top, out round her breast's side, under it, up her middle)
    const cup = Dl([[s * 0.3, 1.8, 1], [s * 0.6, 1.98], [s * 0.7, 2.27, 1], [s * 0.38, 2.4], [s * 0.05, 2.31, 1], [s * 0.12, 2.03]])
    // (the string up round her neck, and out round her back)
    g.lineWidth = 2.4 * px; g.strokeStyle = G.trim
    g.beginPath(); curve(g, Dl([[s * 0.3, 1.8], [s * 0.24, 1.5], [s * 0.18, 1.24]]), false); g.stroke()
    g.beginPath(); curve(g, Dl([[s * 0.68, 2.25], [s * 0.72, 2.24]]), false); g.stroke()
    suitPart(cup, 1.7, 2.5)
  }
  // (between them, a ring joining them; a little shade where they meet)
  {
    const [rx, ry] = D([0, 2.3])
    g.lineWidth = 1.2 * px; g.strokeStyle = G.skinShade
    g.beginPath(); curve(g, Dl([[0, 2.08], [0.01, 2.2], [0, 2.27]]), false); g.stroke()
    g.beginPath(); g.arc(rx, ry, 0.045, 0, Math.PI * 2); g.lineWidth = 2.4 * px; g.strokeStyle = G.trim; g.stroke()
  }

  // ---- her arms, over her body: the upper arm's line all round it but across its top, inside her body's outline near her shoulder (where
  // it comes out of her); the forearm over it, its line all round
  const arm = (s: number, A: Arm) => {
    const up = limbOutline(upperArm(s, A)), upPath = () => curve(g, up)
    shaded(upPath, G.skin, G.skinShade, [-0.06, -0.03])
    const S = shoulder(s)
    g.save(); g.beginPath(); g.rect(-6, -3, 12, 14); curve(g, torso); g.clip('evenodd'); g.beginPath(); upPath(); ink(); g.restore()
    g.save(); g.beginPath(); curve(g, torso); g.clip(); g.beginPath(); g.rect(-6, -3, 12, 14); g.arc(S[0], S[1], 0.42, 0, Math.PI * 2); g.clip('evenodd')
    g.beginPath(); upPath(); ink(); g.restore()
    const fo = limbOutline(foreArm(A)), foPath = () => curve(g, fo)
    shaded(foPath, G.skin, G.skinShade, [-0.05, -0.03])
    g.beginPath(); foPath(); ink()
  }
  arm(-1, G.l)
  arm(1, G.r)
  // ---- her hands: on her hip, or open
  for (const [s, A] of [[-1, G.l], [1, G.r]] as const) {
    if (A.hand === 'hip' || A.hand === 'open') hand(g, A, G, px, s)
  }

  // ---- her head
  g.save(); headTo(); head(g, G, px); g.restore()

  g.restore()
  // (the drink, in the poster's pixels, its place from her knuckles', then her hand over it in her own measure again)
  for (const [s, A] of [[-1, G.l], [1, G.r]] as const) {
    if (A.hand !== 'hold') continue
    const K = A.k ?? A.w
    hold?.(G.x + K[0] * G.H, G.y + K[1] * G.H)
    g.save()
    g.translate(G.x, G.y); g.scale(G.H, G.H); g.lineJoin = 'round'; g.lineCap = 'round'
    hand(g, A, G, px, s)
    g.restore()
  }
}

/** (item 1253, the owner's 「手這邊可以調一下」: they were a mitten flat on her bikini and a lump under the drink, a third of a real one's
 * size) a hand, as big as a real one (wrist to fingertips about two thirds of her head's height), in her measure, lit from the upper left.
 * Holding: the back of it from the wrist to its knuckles at the side of what it holds, its four fingers round the front of it (their backs
 * to you, each its own, a crease at its middle joint, the little finger shortest, a touch lower at their middle as a cylinder's front is
 * seen from a little above), the thumb over the top of it (a mug's handle) or out of sight behind it. On her hip: the wrist bent, the back
 * of it to you at her waist's side, its four fingers together down over her hip and curling in round it, their nails painted, the thumb
 * behind her. Open: down by her, its fingers together */
function hand(g: Ctx, A: Arm, G: Girl, px: number, s: number) {
  const W = A.w
  const add = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k]
  const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  /** a part of it: in shade, then lit a touch up and left, its ink line */
  const part = (pts: SP[], lw = 1.4) => {
    const path = () => curve(g, pts)
    g.save(); g.beginPath(); path(); g.clip()
    g.fillStyle = G.skinShade; g.fill()
    g.translate(-0.026, -0.018); g.beginPath(); path(); g.fillStyle = G.skin; g.fill()
    g.restore()
    g.beginPath(); path(); g.lineWidth = lw * px; g.strokeStyle = LINE; g.stroke()
  }
  /** a nail on a finger's tip: (x, y), along `d`, `t` the finger's width */
  const nail = (at: P, d: P, t: number) => {
    g.save(); g.translate(at[0], at[1]); g.rotate(Math.atan2(d[1], d[0]))
    g.beginPath(); g.ellipse(0, 0, t * 0.42, t * 0.3, 0, 0, Math.PI * 2)
    g.fillStyle = G.lips; g.fill(); g.lineWidth = 0.8 * px; g.strokeStyle = LINE; g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-t * 0.08, -t * 0.1, t * 0.16, t * 0.07, 0, 0, Math.PI * 2); g.fill()
    g.restore()
  }
  g.save()
  if (A.hand === 'hold' || A.hand === 'hip') {
    const K = A.k ?? W, fa = A.fa ?? 0, fl = A.fl ?? 0.28, hold = A.hand === 'hold'
    const fd: P = [Math.cos(fa), Math.sin(fa)]
    // (its knuckles' row, from the index to the little finger: holding, the index on top; on her hip, the index toward her middle)
    let r: P = [-fd[1], fd[0]]
    if (hold ? r[1] < 0 : Math.sign(r[0]) !== s) r = [-r[0], -r[1]]
    const dw = Math.hypot(K[0] - W[0], K[1] - W[1]) || 1, ha: P = [(K[0] - W[0]) / dw, (K[1] - W[1]) / dw]
    let n: P = [-ha[1], ha[0]]
    if (n[0] * r[0] + n[1] * r[1] < 0) n = [-n[0], -n[1]]
    const M = lerp(W, K, 0.55)
    const gap = hold ? 0.068 : 0.05, T = hold ? [0.07, 0.072, 0.068, 0.058] : [0.056, 0.058, 0.055, 0.048], L = [0.96, 1, 0.95, 0.8]
    const half = 1.5 * gap + 0.042, mw = hold ? 0.1 : 0.085
    // (the back of the hand: narrow at the wrist, as wide as the four knuckles at its end)
    part([add(W, n, -0.058), add(M, n, -mw), add(add(K, r, -half), fd, -0.025), add(K, fd, -0.04), add(add(K, r, half - 0.008), fd, -0.025), add(M, n, mw - 0.002), add(W, n, 0.06)])
    // (the four fingers, the little finger first, the index last over it)
    // (holding: their middle a touch lower; on her hip: curling in toward her middle as they go)
    const bow = hold ? 0.02 : -0.012
    for (let j = 3; j >= 0; j--) {
      const B = add(K, r, -1.5 * gap + j * gap), l = fl * L[j], t = T[j]
      const mid = add(add(B, fd, l * 0.5), r, bow), tip = add(add(B, fd, l), r, hold ? 0.004 : bow * 2.2)
      part(limbOutline([[...add(B, fd, -0.045), t], [...mid, t * 0.97], [...tip, t * 0.86]]), 1.3)
      // (the crease at its middle joint)
      const c = lerp(add(B, fd, -0.045), mid, 0.95)
      g.beginPath(); g.moveTo(...add(c, r, -t * 0.3)); g.quadraticCurveTo(...add(add(c, fd, 0.012), r, 0), ...add(c, r, t * 0.3))
      g.lineWidth = 0.9 * px; g.strokeStyle = G.skinShade; g.stroke()
      if (!hold) { const dl = Math.hypot(tip[0] - mid[0], tip[1] - mid[1]) || 1; nail(lerp(mid, tip, 0.8), [(tip[0] - mid[0]) / dl, (tip[1] - mid[1]) / dl], t) }
    }
    // (the knuckles: a light on each, on the back of the hand)
    g.fillStyle = 'rgba(255,255,255,0.28)'
    for (let j = 0; j < 4; j++) { const B = add(add(K, r, -1.5 * gap + j * gap), fd, -0.05); g.beginPath(); g.ellipse(B[0], B[1], 0.022, 0.014, Math.atan2(r[1], r[0]), 0, Math.PI * 2); g.fill() }
    // (the thumb over the top of what it holds, its nail)
    if (hold && A.thumb === 'over') {
      const b0 = add(lerp(W, K, 0.4), n, -0.06), b1 = add(add(K, r, -0.2), fd, 0.04), tip = add(add(K, r, -0.18), fd, 0.21)
      part(limbOutline([[...b0, 0.1], [...b1, 0.086], [...tip, 0.074]]), 1.3)
      const tl = Math.hypot(tip[0] - b1[0], tip[1] - b1[1]) || 1
      nail(lerp(b1, tip, 0.82), [(tip[0] - b1[0]) / tl, (tip[1] - b1[1]) / tl], 0.074)
    }
  } else if (A.hand === 'open') {
    const dx = A.w[0] - A.e[0], dy = A.w[1] - A.e[1]
    g.translate(W[0], W[1]); g.rotate(Math.atan2(dy, dx))
    part([[-0.02, -0.06], [0.2, -0.08], [0.5, -0.05], [0.56, 0.0], [0.5, 0.05], [0.2, 0.07], [-0.02, 0.06]])
    g.lineWidth = 0.9 * px; g.strokeStyle = G.skinShade
    for (const t of [-0.025, 0.0, 0.025]) { g.beginPath(); g.moveTo(0.3, t * s); g.lineTo(0.5, t * s * 0.8); g.stroke() }
  }
  g.restore()
}

/** her hair behind her head and down her back (her head's frame: (0, 0) its middle, chin at 0.5, crown at -0.5); the wind takes it
 * more the further down it hangs */
function hairBack(g: Ctx, G: Girl, px: number) {
  const w = G.wind
  const blow = (pts: SP[]): SP[] => pts.map((p) => {
    const k = Math.max(0, p[1] + 0.2)
    const q: SP = [p[0] + w * k * 0.55, p[1] - Math.abs(w) * k * 0.08]
    if (p[2]) q.push(p[2])
    return q
  })
  if (G.style === 'wavy') {
    hairMass(g, G, px, blow([
      [0, -0.62], [0.4, -0.52], [0.56, -0.22], [0.6, 0.12], [0.54, 0.42], [0.68, 0.72], [0.6, 1.02], [0.76, 1.32], [0.64, 1.58], [0.8, 1.86, 1],
      [0.56, 1.7], [0.5, 1.42], [0.36, 1.2], [0.26, 0.92],
      [-0.26, 0.92], [-0.36, 1.2], [-0.5, 1.42], [-0.56, 1.7], [-0.8, 1.86, 1], [-0.64, 1.58], [-0.76, 1.32], [-0.6, 1.02], [-0.68, 0.72],
      [-0.54, 0.42], [-0.6, 0.12], [-0.56, -0.22], [-0.4, -0.52],
    ]), [-0.07, -0.05])
  } else if (G.style === 'pony') {
    // (a tail tied high at the back of her head, out in the wind in long waves; the hair behind her head drawn back to it)
    hairMass(g, G, px, blow([
      [0.16, -0.6], [0.5, -0.58], [0.8, -0.4], [0.92, -0.06], [0.84, 0.3], [0.96, 0.62], [0.86, 0.96], [0.94, 1.26, 1],
      [0.74, 1.0], [0.72, 0.64], [0.6, 0.34], [0.62, 0.02], [0.5, -0.24], [0.34, -0.42],
    ]), [-0.06, -0.05])
    hairMass(g, G, px, [[-0.42, 0.06], [-0.44, -0.3], [-0.2, -0.6], [0.2, -0.62], [0.44, -0.36], [0.44, 0.1], [0, 0.28]], [-0.05, -0.05])
  } else {
    hairMass(g, G, px, blow([
      [0, -0.6], [0.4, -0.48], [0.5, -0.12], [0.5, 0.4], [0.54, 1.0], [0.58, 1.6], [0.62, 1.95, 1], [0.46, 1.9], [0.34, 1.9],
      [0.3, 1.3], [0.24, 0.92], [-0.24, 0.92], [-0.3, 1.3], [-0.34, 1.9], [-0.46, 1.9], [-0.62, 1.95, 1], [-0.58, 1.6], [-0.54, 1.0],
      [-0.5, 0.4], [-0.5, -0.12], [-0.4, -0.48],
    ]), [-0.07, -0.05])
  }
}
/** a mass of hair: in its shade, then lit offset up and left; layers of it (its own outline drawn again narrower, faintly); its line */
function hairMass(g: Ctx, G: Girl, px: number, pts: SP[], off: P) {
  const path = () => curve(g, pts)
  g.save()
  g.beginPath(); path(); g.clip()
  g.fillStyle = G.hairShade; g.fill()
  g.translate(off[0], off[1]); g.beginPath(); path(); g.fillStyle = G.hair; g.fill()
  g.restore()
  g.save(); g.beginPath(); path(); g.clip()
  g.strokeStyle = G.hairShade; g.lineWidth = 1.3 * px
  for (const k of [0.8, 0.6, 0.38]) { g.save(); g.scale(k, 1); g.beginPath(); path(); g.stroke(); g.restore() }
  g.restore()
  g.beginPath(); path(); g.lineWidth = 1.8 * px; g.strokeStyle = '#1c0f0a'; g.stroke()
}

/** her head: face, features, the hair over it (her head's frame) */
function head(g: Ctx, G: Girl, px: number) {
  const FACE: SP[] = [[-0.355, -0.16], [-0.35, 0.08], [-0.3, 0.27], [-0.17, 0.43], [-0.05, 0.495], [0.05, 0.495], [0.17, 0.43], [0.3, 0.27], [0.35, 0.08], [0.355, -0.16], [0.28, -0.38], [0, -0.47], [-0.28, -0.38]]
  // (an ear each side, mostly under her hair)
  for (const s of [-1, 1]) {
    g.beginPath(); g.ellipse(s * 0.35, 0.06, 0.06, 0.1, s * 0.15, 0, Math.PI * 2)
    g.fillStyle = G.skin; g.fill(); g.lineWidth = 1.5 * px; g.strokeStyle = LINE; g.stroke()
  }
  const path = () => curve(g, FACE)
  g.save()
  g.beginPath(); path(); g.clip()
  g.fillStyle = G.skinShade; g.fill()
  g.translate(-0.05, -0.03); g.beginPath(); path(); g.fillStyle = G.skin; g.fill()
  g.restore()
  g.beginPath(); path(); g.lineWidth = 1.8 * px; g.strokeStyle = LINE; g.stroke()
  // (blush)
  g.fillStyle = 'rgba(240,110,110,0.28)'
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.21, 0.2, 0.085, 0.045, 0, 0, Math.PI * 2); g.fill() }
  // (eyes: the picture's left one shut in a wink, if she winks)
  for (const s of [-1, 1]) {
    const shut = G.face === 'wink' && s === -1
    const I: P = [s * 0.05, 0.075], O: P = [s * 0.275, 0.04]
    // (brow)
    g.beginPath(); curve(g, [[s * 0.07, -0.07], [s * 0.18, -0.115], [s * 0.29, -0.085]], false)
    g.lineWidth = 2.2 * px; g.strokeStyle = '#3a2016'; g.stroke()
    if (shut) {
      g.beginPath(); curve(g, [I, [s * 0.16, 0.035], O], false)
      g.lineWidth = 2.6 * px; g.strokeStyle = '#1e100a'; g.stroke()
      g.beginPath(); g.moveTo(O[0], O[1]); g.lineTo(O[0] + s * 0.05, O[1] + 0.015); g.stroke()
      continue
    }
    const almond = () => curve(g, [[...I, 1], [s * 0.15, -0.012], [...O, 1], [s * 0.17, 0.128]])
    g.beginPath(); almond(); g.fillStyle = '#fffaf4'; g.fill()
    g.save(); g.beginPath(); almond(); g.clip()
    const ix = s * 0.155, iy = 0.065
    const gr = g.createLinearGradient(0, iy - 0.06, 0, iy + 0.06)
    gr.addColorStop(0, '#1d0f09'); gr.addColorStop(1, G.iris)
    g.beginPath(); g.arc(ix, iy, 0.062, 0, Math.PI * 2); g.fillStyle = gr; g.fill()
    g.beginPath(); g.arc(ix, iy + 0.004, 0.025, 0, Math.PI * 2); g.fillStyle = '#120806'; g.fill()
    g.beginPath(); g.arc(ix + 0.02, iy - 0.022, 0.017, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill()
    g.beginPath(); g.arc(ix - 0.022, iy + 0.03, 0.008, 0, Math.PI * 2); g.fill()
    g.restore()
    // (the lid's line, heavy, out to a flick; lashes; the lower lid; the crease over it)
    g.beginPath(); curve(g, [I, [s * 0.15, -0.012], O, [s * 0.315, 0.008]], false)
    g.lineWidth = 3.2 * px; g.strokeStyle = '#1e100a'; g.stroke()
    g.lineWidth = 1.6 * px
    for (const [a, l] of [[0.28, 0.05], [0.24, 0.045]]) { g.beginPath(); g.moveTo(s * a, 0.02); g.lineTo(s * (a + 0.04), 0.02 - l); g.stroke() }
    g.beginPath(); curve(g, [[s * 0.1, 0.118], [s * 0.18, 0.128], [s * 0.265, 0.07]], false); g.lineWidth = 1.1 * px; g.strokeStyle = '#7a4a34'; g.stroke()
    g.beginPath(); curve(g, [[s * 0.08, 0.025], [s * 0.16, -0.03], [s * 0.26, -0.005]], false); g.lineWidth = 1 * px; g.strokeStyle = G.skinShade; g.stroke()
  }
  // (nose)
  g.beginPath(); g.moveTo(0.012, 0.19); g.quadraticCurveTo(0.035, 0.235, 0.012, 0.25); g.lineWidth = 1.3 * px; g.strokeStyle = G.skinShade; g.stroke()
  // (mouth)
  if (G.face === 'smile') {
    const upper = () => curve(g, [[-0.1, 0.33, 1], [-0.045, 0.305], [0, 0.315], [0.045, 0.305], [0.1, 0.33, 1], [0, 0.34]])
    const lower = () => curve(g, [[-0.1, 0.33, 1], [0, 0.34], [0.1, 0.33, 1], [0.055, 0.37], [0, 0.38], [-0.055, 0.37]])
    g.beginPath(); upper(); g.fillStyle = G.lips; g.fill()
    g.beginPath(); lower(); g.fill()
    g.beginPath(); curve(g, [[-0.11, 0.325], [0, 0.342], [0.11, 0.325]], false); g.lineWidth = 1.5 * px; g.strokeStyle = '#6a1a22'; g.stroke()
    g.beginPath(); g.ellipse(0.02, 0.36, 0.025, 0.008, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill()
  } else {
    // (open in a laugh: her top teeth, her tongue, red lips round it)
    const mouth = () => curve(g, [[-0.11, 0.315, 1], [-0.04, 0.31], [0, 0.318], [0.04, 0.31], [0.11, 0.315, 1], [0.06, 0.385], [0, 0.4], [-0.06, 0.385]])
    g.beginPath(); mouth(); g.fillStyle = '#7a1c24'; g.fill()
    g.save(); g.beginPath(); mouth(); g.clip()
    g.fillStyle = '#ffffff'; g.fillRect(-0.2, 0.29, 0.4, 0.05)
    g.beginPath(); g.ellipse(0, 0.405, 0.06, 0.03, 0, 0, Math.PI * 2); g.fillStyle = '#e06a74'; g.fill()
    g.restore()
    g.beginPath(); mouth(); g.lineWidth = 2.2 * px; g.strokeStyle = G.lips; g.stroke()
    g.beginPath(); g.ellipse(0.025, 0.408, 0.022, 0.007, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fill()
  }
  // (hoops)
  if (G.hoops) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.36, 0.2, 0.045, 0.06, 0, 0, Math.PI * 2); g.lineWidth = 2 * px; g.strokeStyle = G.hoops; g.stroke() }
  hairFront(g, G, px)
  if (G.shades) {
    // (sunglasses up on her head)
    g.save(); g.translate(0, -0.33); g.rotate(-0.04)
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.15, 0, 0.13, 0.075, s * 0.1, 0, Math.PI * 2); g.fillStyle = '#1c1c24'; g.fill(); g.lineWidth = 1.4 * px; g.strokeStyle = '#000000'; g.stroke() }
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(-0.18, -0.025, 0.05, 0.016, -0.2, 0, Math.PI * 2); g.fill()
    g.restore()
  }
}

/** her hair over her head: the top, her fringe; a lock down over her shoulder in front, or wisps at her temples */
function hairFront(g: Ctx, G: Girl, px: number) {
  const w = G.wind
  let pts: SP[]
  if (G.style === 'pony') {
    // (pulled back smooth from a parting on her right, a long lock of fringe swept across her brow to her left temple)
    pts = [[-0.38, 0.02], [-0.44, -0.28], [-0.28, -0.55], [0.04, -0.63], [0.34, -0.55], [0.47, -0.28], [0.41, 0.08, 1], [0.33, -0.05], [0.2, -0.16],
      [0.04, -0.24], [-0.1, -0.3], [-0.2, -0.34, 1], [-0.3, -0.22], [-0.36, -0.06]]
  } else if (G.style === 'straight') {
    // (parted in the middle, straight down both sides of her face)
    pts = [[-0.37, 0.6], [-0.42, 0.0], [-0.41, -0.32], [-0.24, -0.56], [0, -0.61], [0.24, -0.56], [0.41, -0.32], [0.42, 0.0], [0.37, 0.6, 1], [0.32, 0.2],
      [0.3, -0.12], [0.18, -0.34], [0.02, -0.42, 1], [-0.18, -0.34], [-0.3, -0.12], [-0.32, 0.2]]
  } else {
    // (full and high, its fringe swept across from a side parting, waves at her temples)
    pts = [[-0.43, 0.36], [-0.49, -0.08], [-0.43, -0.46], [-0.14, -0.67], [0.22, -0.65], [0.47, -0.45], [0.51, -0.06], [0.45, 0.32, 1], [0.37, 0.05],
      [0.32, -0.16], [0.18, -0.24], [0.02, -0.21], [-0.12, -0.14], [-0.22, -0.04, 1], [-0.25, -0.18], [-0.34, -0.03]]
  }
  hairMass(g, G, px, pts, [-0.04, -0.05])
  // (its shine: a band round the crown)
  g.save(); g.beginPath(); curve(g, pts); g.clip()
  g.strokeStyle = G.hairShine; g.lineWidth = 0.032
  g.beginPath(); g.arc(0.02, 0.1, 0.53, Math.PI * 1.2, Math.PI * 1.36); g.stroke()
  g.beginPath(); g.arc(0.02, 0.1, 0.53, Math.PI * 1.6, Math.PI * 1.74); g.stroke()
  g.restore()
  if (G.style === 'pony') {
    // (a wisp loose at each temple, down past her cheek; the tie round her tail)
    for (const s of [-1, 1]) hairMass(g, G, px, [[s * 0.33, -0.12], [s * 0.42, 0.12], [s * 0.4, 0.38], [s * 0.44, 0.52, 1], [s * 0.36, 0.34], [s * 0.35, 0.1]], [0, 0])
    g.beginPath(); g.ellipse(0.4 + w * 0.05, -0.52, 0.07, 0.1, 0.6, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 1.5 * px; g.strokeStyle = LINE; g.stroke()
    return
  }
  // (a lock down over her shoulder, in front, on the side away from the wind)
  const s = w >= 0 ? -1 : 1
  hairMass(g, G, px, [[s * 0.33, 0.0], [s * 0.44, 0.35], [s * 0.38, 0.75], [s * 0.52, 1.12], [s * 0.4, 1.4], [s * 0.46, 1.62, 1], [s * 0.3, 1.32], [s * 0.3, 1.0],
    [s * 0.24, 0.62], [s * 0.28, 0.3]], [-0.04 * s, -0.04])
}

// ---------------------------------------------------------------------------------------------------------------------------------
/** the drink held up: its middle at (x, y), u its scale (pixels) */
function drinkAt(g: Ctx, x: number, y: number, u: number, kind: 'mug' | 'highball' | 'can') {
  g.save()
  if (kind === 'mug') {
    const w = 0.62 * u, h = 0.8 * u
    // (the handle, then the glass, the beer in it, its foam over the rim)
    g.beginPath(); g.arc(x + w / 2, y + 0.05 * u, 0.22 * u, -Math.PI / 2, Math.PI / 2); g.lineWidth = 0.09 * u + 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.09 * u; g.strokeStyle = '#e8f2f4'; g.stroke()
    g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 0.08 * u)
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
    gr.addColorStop(0, '#f2a11c'); gr.addColorStop(0.45, '#ffc94a'); gr.addColorStop(1, '#e88a10')
    fillInk(g, gr, 2.5)
    g.fillStyle = 'rgba(255,255,255,0.75)'
    for (const [bx, by, br] of [[-0.12, 0.2, 0.035], [0.08, 0.05, 0.03], [-0.02, -0.1, 0.025], [0.14, 0.25, 0.03]]) { g.beginPath(); g.arc(x + bx * u, y + by * u, br * u, 0, Math.PI * 2); g.fill() }
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - w / 2 + 0.07 * u, y - h / 2 + 0.12 * u, 0.06 * u, h - 0.2 * u)
    g.beginPath()
    g.moveTo(x - w / 2 - 0.04 * u, y - h / 2 + 0.08 * u)
    for (let k = 0; k <= 4; k++) g.arc(x - w / 2 + (k / 4) * w, y - h / 2 - 0.02 * u, 0.13 * u, Math.PI, 0)
    g.lineTo(x + w / 2 + 0.04 * u, y - h / 2 + 0.08 * u)
    g.closePath()
    fillInk(g, '#fffdf5', 2.2)
  } else if (kind === 'highball') {
    const w = 0.46 * u, h = 1.0 * u
    g.beginPath(); g.moveTo(x - w / 2, y - h / 2); g.lineTo(x - w / 2 + 0.03 * u, y + h / 2); g.lineTo(x + w / 2 - 0.03 * u, y + h / 2); g.lineTo(x + w / 2, y - h / 2); g.closePath()
    const gr = g.createLinearGradient(0, y - h / 2, 0, y + h / 2)
    gr.addColorStop(0, '#fff6cf'); gr.addColorStop(1, '#f3cf6a')
    fillInk(g, gr, 2.5)
    // (ice, and the bubbles)
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.strokeStyle = 'rgba(120,150,170,0.7)'; g.lineWidth = 1.5
    for (const [ix, iy, a] of [[-0.07, -0.22, 0.2], [0.09, -0.05, -0.3], [-0.06, 0.13, 0.5]]) {
      g.save(); g.translate(x + ix * u, y + iy * u); g.rotate(a); g.beginPath(); g.roundRect(-0.1 * u, -0.1 * u, 0.2 * u, 0.2 * u, 0.04 * u); g.fill(); g.stroke(); g.restore()
    }
    g.fillStyle = 'rgba(255,255,255,0.9)'
    for (const [bx, by] of [[0.12, 0.3], [-0.12, 0.38], [0.02, 0.25]]) { g.beginPath(); g.arc(x + bx * u, y + by * u, 0.025 * u, 0, Math.PI * 2); g.fill() }
    // (a slice of lemon on its rim)
    g.beginPath(); g.arc(x + w / 2 - 0.05 * u, y - h / 2 + 0.02 * u, 0.2 * u, 0, Math.PI * 2); fillInk(g, '#ffe14d', 2.2)
    g.strokeStyle = '#f7f2c0'; g.lineWidth = 2
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.beginPath(); g.moveTo(x + w / 2 - 0.05 * u, y - h / 2 + 0.02 * u); g.lineTo(x + w / 2 - 0.05 * u + Math.cos(a) * 0.16 * u, y - h / 2 + 0.02 * u + Math.sin(a) * 0.16 * u); g.stroke() }
  } else {
    const w = 0.5 * u, h = 0.86 * u
    g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 0.06 * u)
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
    gr.addColorStop(0, '#2f7fd0'); gr.addColorStop(0.5, '#6fb8f2'); gr.addColorStop(1, '#2a6fba')
    fillInk(g, gr, 2.5)
    g.fillStyle = '#ffffff'; g.fillRect(x - w / 2 + 2, y - 0.08 * u, w - 4, 0.3 * u)
    g.beginPath(); g.arc(x, y + 0.07 * u, 0.12 * u, 0, Math.PI * 2); fillInk(g, '#ffe14d', 2)
    g.fillStyle = '#c8d2da'; g.fillRect(x - w / 2 + 2, y - h / 2 + 2, w - 4, 0.08 * u)
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x - w / 2 + 0.06 * u, y - h / 2 + 0.12 * u, 0.05 * u, h - 0.25 * u)
    // (cold: drops on it)
    g.fillStyle = 'rgba(255,255,255,0.8)'
    for (const [dx, dy] of [[-0.12, -0.2], [0.1, 0.3], [-0.05, 0.36], [0.14, -0.3]]) { g.beginPath(); g.ellipse(x + dx * u, y + dy * u, 0.018 * u, 0.028 * u, 0, 0, Math.PI * 2); g.fill() }
  }
  g.restore()
}
/** old paper over the whole poster: yellowed, a little faded, darker toward its edges, a fold across it and a few specks */
function aged(g: Ctx, seed: number) {
  let s = seed
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  g.save()
  g.fillStyle = 'rgba(238,214,158,0.2)'; g.fillRect(0, 0, PW, PH)
  g.fillStyle = 'rgba(255,252,240,0.1)'; g.fillRect(0, 0, PW, PH)
  const v = g.createRadialGradient(PW / 2, PH / 2, PH * 0.3, PW / 2, PH / 2, PH * 0.75)
  v.addColorStop(0, 'rgba(120,90,40,0)'); v.addColorStop(1, 'rgba(120,90,40,0.22)')
  g.fillStyle = v; g.fillRect(0, 0, PW, PH)
  // (folded once across, as it came: a pale line and its shadow)
  const fy = PH * (0.48 + rnd() * 0.06)
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, fy, PW, 2)
  g.fillStyle = 'rgba(90,70,40,0.12)'; g.fillRect(0, fy + 2, PW, 2)
  g.fillStyle = 'rgba(90,70,40,0.18)'
  for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(rnd() * PW, rnd() * PH, 0.6 + rnd() * 1.2, 0, Math.PI * 2); g.fill() }
  g.restore()
}
/** masking tape over each corner, out onto the wall past the paper's edge */
function taped(g: Ctx, seed: number) {
  let s = seed
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  for (const [cx, cy, a] of [[0, 0, -0.75], [PW, 0, 0.75], [0, PH, 0.75], [PW, PH, -0.75]]) {
    g.save()
    g.translate(cx + (cx ? -6 : 6), cy + (cy ? -6 : 6))
    g.rotate(a + (rnd() - 0.5) * 0.3)
    g.fillStyle = 'rgba(236,226,196,0.92)'
    g.fillRect(-34, -10, 68, 20)
    g.fillStyle = 'rgba(160,140,100,0.25)'
    g.fillRect(-34, -10, 68, 2); g.fillRect(-34, 8, 68, 2)
    // (its torn ends)
    g.fillStyle = 'rgba(236,226,196,0.92)'
    for (let k = -10; k < 10; k += 4) { g.fillRect(-36, k, 2, 2); g.fillRect(34, k + 2, 2, 2) }
    g.restore()
  }
}

/** ① なぎさビール: on the beach under the sun, a tanned girl in a red bikini with her sunglasses up, winking, her mug held up to you; her
 * other hand on her hip; 「夏だ！生だ！」 */
function paintNagisa(g: Ctx) {
  const sky = g.createLinearGradient(0, 0, 0, 380)
  sky.addColorStop(0, '#2c96dc'); sky.addColorStop(1, '#c6ecf8')
  g.fillStyle = sky; g.fillRect(0, 0, PW, 380)
  // (the sun and its rays, a cloud)
  g.save(); g.translate(330, 70)
  g.fillStyle = 'rgba(255,236,140,0.55)'
  for (let k = 0; k < 12; k++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(150, -16); g.lineTo(150, 16); g.closePath(); g.fill() }
  g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.fillStyle = '#ffd23a'; g.fill()
  g.restore()
  g.fillStyle = '#ffffff'
  for (const [cx, cy, r] of [[70, 300, 26], [104, 292, 34], [140, 302, 24], [48, 310, 16]]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill() }
  g.fillRect(48, 300, 116, 26)
  // (the sea, its white wave edges; the sand)
  const sea = g.createLinearGradient(0, 380, 0, 450)
  sea.addColorStop(0, '#1d63ad'); sea.addColorStop(1, '#3b9bd8')
  g.fillStyle = sea; g.fillRect(0, 380, PW, 70)
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3
  for (const yy of [400, 426]) { g.beginPath(); for (let xx = 0; xx <= PW; xx += 20) g.arc(xx + 10, yy, 10, Math.PI, 0); g.stroke() }
  g.fillStyle = '#f4dfa6'; g.fillRect(0, 450, PW, PH - 450)
  drawGirl(g, {
    x: 232, y: 66, H: 84,
    skin: '#f0bd94', skinShade: '#d6956c', hair: '#2a1812', hairShade: '#140a07', hairShine: 'rgba(170,120,100,0.4)', style: 'wavy', wind: -0.35,
    suit: '#e0262f', suitShade: '#a8141e', trim: '#fff6ea', lips: '#d8303c', iris: '#6a3a22', face: 'wink',
    hips: 0.07, tilt: 0.1, shades: true,
    l: { e: [-1.32, 2.44], w: [-0.62, 2.88], hand: 'hip', k: [-0.56, 3.14], fa: 1.38, fl: 0.24 },
    r: { e: [1.42, 2.25], w: [1.35, 1.43], hand: 'hold', k: [1.227, 1.153], fa: Math.PI, fl: 0.28, thumb: 'over' },
  }, (x, y) => drinkAt(g, x - 43, y - 4, 74, 'mug'))
  // (the words: down the left in red, edged white, read from the right column as Japanese is: 夏だ！ then 生だ！ under and left of it)
  vertical(g, '夏だ！', 100, 56, 50, { fill: '#d8262f', edge: '#ffffff', shadow: 'rgba(0,0,0,0.25)' })
  vertical(g, '生だ！', 44, 106, 50, { fill: '#d8262f', edge: '#ffffff', shadow: 'rgba(0,0,0,0.25)' })
  // (the brand: a red disc, its name in white; under it its name in Latin; down the right, its promise)
  g.beginPath(); g.arc(70, 470, 54, 0, Math.PI * 2); g.fillStyle = '#d8262f'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff6dc'; g.stroke()
  brushText(g, 'なぎさ', 70, 451, 26, { fill: '#fff6dc' })
  brushText(g, 'ビール', 70, 485, 28, { fill: '#fff6dc' })
  plain(g, 'NAGISA BEER', 70, 540, 15, '#1d4f8c')
  vertical(g, 'キンキンに冷えてます', 372, 292, 24, { fill: '#1d4f8c', edge: '#ffffff' }, 1.04)
}
/** ② かもめハイボール: at sunset, gulls over the sea, a gal with a ponytail in a yellow polka-dot bikini, one hand behind her head, her
 * highball held out; 「爽快！」 */
function paintKamome(g: Ctx) {
  const sky = g.createLinearGradient(0, 0, 0, 400)
  sky.addColorStop(0, '#f2793a'); sky.addColorStop(0.55, '#ffbd5c'); sky.addColorStop(1, '#ffe2a2')
  g.fillStyle = sky; g.fillRect(0, 0, PW, 400)
  g.beginPath(); g.arc(120, 400, 80, Math.PI, 0); g.fillStyle = '#ff9a3a'; g.fill()
  const sea = g.createLinearGradient(0, 400, 0, PH)
  sea.addColorStop(0, '#2f6fb3'); sea.addColorStop(1, '#1b4a86')
  g.fillStyle = sea; g.fillRect(0, 400, PW, PH - 400)
  g.fillStyle = 'rgba(255,214,140,0.55)'
  for (let k = 0; k < 7; k++) g.fillRect(70 + (k % 2) * 14, 412 + k * 14, 100 - k * 10, 4)
  // (gulls)
  g.strokeStyle = '#3a2a3a'; g.lineWidth = 4; g.lineCap = 'round'
  for (const [gx, gy, s] of [[60, 170, 1], [104, 128, 0.7], [150, 236, 0.8]]) {
    g.beginPath(); g.moveTo(gx - 22 * s, gy); g.quadraticCurveTo(gx - 10 * s, gy - 14 * s, gx, gy); g.quadraticCurveTo(gx + 10 * s, gy - 14 * s, gx + 22 * s, gy); g.stroke()
  }
  drawGirl(g, {
    x: 250, y: 112, H: 78,
    skin: '#d8955e', skinShade: '#b47040', hair: '#c98a4a', hairShade: '#8a5428', hairShine: 'rgba(255,228,170,0.6)', style: 'pony', wind: 0.4,
    suit: '#ffd23a', suitShade: '#d9a514', trim: '#ffffff', dots: '#ffffff', lips: '#e0505c', iris: '#7a4a22', face: 'smile',
    hips: -0.08, tilt: -0.12, hoops: '#f2c84a',
    l: { e: [-0.94, 0.24], w: [-0.12, 0.08], hand: 'head' },
    r: { e: [1.3, 2.52], w: [1.06, 2.02], hand: 'hold', k: [0.85, 1.8], fa: Math.PI, fl: 0.3, thumb: 'behind' },
  }, (x, y) => drinkAt(g, x - 14, y - 15, 64, 'highball'))
  brushText(g, '爽快！', 200, 58, 70, { fill: '#ffffff', edge: '#1d4f8c', shadow: 'rgba(0,0,0,0.3)' })
  vertical(g, 'ハイボール', 36, 248, 36, { fill: '#1d4f8c', edge: '#fff6dc' })
  // (the brand on a navy label)
  g.fillStyle = '#1b3f73'
  g.beginPath(); g.roundRect(22, 458, 150, 88, 10); g.fill()
  g.lineWidth = 3; g.strokeStyle = '#fff2c8'; g.stroke()
  brushText(g, 'かもめ', 97, 480, 26, { fill: '#fff6dc' })
  brushText(g, 'ハイボール', 97, 511, 24, { fill: '#fff6dc' })
  plain(g, 'KAMOME HIGHBALL', 97, 534, 11, '#fff2c8', 800, 1)
}
/** ③ 青空レモンサワー: lemons all round, a girl with long straight hair in a blue-and-white striped bikini, her cold can up to her cheek,
 * laughing */
function paintAozora(g: Ctx) {
  g.fillStyle = '#cdf1ee'; g.fillRect(0, 0, PW, PH)
  g.fillStyle = 'rgba(255,255,255,0.6)'
  for (let k = -PH; k < PW; k += 46) { g.beginPath(); g.moveTo(k, PH); g.lineTo(k + PH, 0); g.lineTo(k + PH + 20, 0); g.lineTo(k + 20, PH); g.closePath(); g.fill() }
  // (lemon slices round her)
  for (const [lx, ly, r] of [[40, 250, 30], [360, 470, 34], [44, 470, 24], [350, 90, 22], [70, 120, 18]]) {
    g.beginPath(); g.arc(lx, ly, r, 0, Math.PI * 2); fillInk(g, '#ffe14d', 2.5)
    g.beginPath(); g.arc(lx, ly, r * 0.82, 0, Math.PI * 2); g.fillStyle = '#fff6b8'; g.fill()
    g.strokeStyle = '#ffe14d'; g.lineWidth = 3
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(a) * r * 0.82, ly + Math.sin(a) * r * 0.82); g.stroke() }
  }
  drawGirl(g, {
    x: 186, y: 70, H: 82,
    skin: '#fbd6bc', skinShade: '#eaa98a', hair: '#2a1a12', hairShade: '#120a06', hairShine: 'rgba(150,120,110,0.32)', style: 'straight', wind: 0.15,
    suit: '#ffffff', suitShade: '#c9d6e8', trim: '#2f6fc8', stripes: '#2f6fc8', lips: '#e2485a', iris: '#4a2a1a', face: 'grin',
    hips: 0.06, tilt: 0.12,
    l: { e: [-1.3, 2.5], w: [-0.62, 2.9], hand: 'hip', k: [-0.56, 3.16], fa: 1.38, fl: 0.24 },
    r: { e: [1.2, 2.1], w: [0.92, 1.1], hand: 'hold', k: [0.735, 0.88], fa: Math.PI, fl: 0.3, thumb: 'behind' },
  }, (x, y) => drinkAt(g, x - 16, y - 19, 62, 'can'))
  brushText(g, '夏は', 336, 150, 42, { fill: '#2f6fc8', edge: '#ffffff' })
  vertical(g, 'レモンサワー', 344, 196, 36, { fill: '#f0b400', edge: '#2f6fc8', shadow: 'rgba(0,0,0,0.2)' })
  // (the brand: a cloud of blue, 青空 in white)
  g.fillStyle = '#2f6fc8'
  for (const [cx, cy, r] of [[300, 520, 26], [330, 512, 32], [362, 522, 24], [276, 528, 18]]) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill() }
  g.fillRect(276, 520, 104, 28)
  brushText(g, '青空', 330, 522, 34, { fill: '#ffffff' })
  plain(g, 'AOZORA LEMON SOUR', 200, 30, 18, '#2f6fc8')
}
/** ④ the 氷 flag's notice: 氷 in red on white, waves in blue under it with a plover over them, 「かき氷はじめました」 down its side, a bowl of
 * strawberry shaved ice */
function paintKakigori(g: Ctx) {
  g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, PW, PH)
  // (the waves: blue scallops across its foot)
  g.fillStyle = '#2a64b4'; g.fillRect(0, 430, PW, PH - 430)
  g.strokeStyle = '#ffffff'; g.lineWidth = 4
  for (let row = 0; row < 4; row++) for (let xx = (row % 2) * 25; xx < PW + 50; xx += 50) { g.beginPath(); g.arc(xx, 440 + row * 34, 22, Math.PI, 0); g.stroke() }
  // (the plover over them, in red)
  g.fillStyle = '#d8262f'
  g.beginPath(); g.ellipse(310, 398, 22, 14, -0.2, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.moveTo(300, 392); g.quadraticCurveTo(322, 360, 340, 380); g.quadraticCurveTo(326, 386, 312, 400); g.fill()
  g.beginPath(); g.moveTo(290, 398); g.lineTo(276, 394); g.lineTo(290, 404); g.fill()
  // (氷, big, red)
  brushText(g, '氷', 170, 190, 210, { fill: '#d8262f', shadow: 'rgba(0,0,0,0.12)' })
  vertical(g, 'かき氷はじめました', 352, 56, 34, { fill: '#2a2018' }, 1.06)
  // (a bowl of strawberry shaved ice)
  g.beginPath(); g.moveTo(70, 360); g.quadraticCurveTo(128, 286, 186, 360); g.closePath(); fillInk(g, '#f05a78', 2.5)
  g.beginPath(); g.moveTo(80, 346); g.quadraticCurveTo(128, 300, 176, 346); g.closePath(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fill()
  g.beginPath(); g.moveTo(62, 360); g.lineTo(194, 360); g.lineTo(170, 402); g.lineTo(86, 402); g.closePath(); fillInk(g, '#dfeef6', 2.5)
  g.beginPath(); g.rect(110, 402, 36, 10); fillInk(g, '#dfeef6', 2.5)
}

/** each poster's picture and its cell in the canvas */
export const POSTER_ART = {
  nagisa: { cell: [0, 0], paint: paintNagisa },
  kamome: { cell: [1, 0], paint: paintKamome },
  aozora: { cell: [0, 1], paint: paintAozora },
  kakigori: { cell: [1, 1], paint: paintKakigori },
} as const
export type PosterArt = keyof typeof POSTER_ART
/** all four posters, each in its cell: its paper (clipped to it), aged, its corners taped */
export function paintPosterAtlas(g: Ctx) {
  g.clearRect(0, 0, ATLAS_W, ATLAS_H)
  Object.values(POSTER_ART).forEach((p, k) => {
    g.save()
    g.translate(p.cell[0] * CW + PM, p.cell[1] * CH + PM)
    g.save()
    g.beginPath(); g.rect(0, 0, PW, PH); g.clip()
    p.paint(g)
    aged(g, 97 + k * 31)
    g.restore()
    taped(g, 11 + k * 7)
    g.restore()
  })
}
