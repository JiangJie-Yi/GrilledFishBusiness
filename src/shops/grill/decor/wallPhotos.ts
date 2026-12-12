// The pictures hung on the shop's walls that are the shop's own (items 295, 296): its people as they are drawn (data/crewLook, the figures'
// and the office's pictures' own list), put into photographs; painted once into a canvas each, frame and mat and all, for a thin board to
// carry. Everyone and every name in them made up.
import { featuresOf, TENUGUI, variantOf, WEAR, type Wear } from '@/data/crewLook'
import type { Look, Role } from '@/data/staff'

/** someone not of the shop (a guest in the photographs): their own clothes over the figure's, and sunglasses */
type Dress = { coat: string; collar: string; neck: string; shades?: boolean }
type Who = { id: string; role: Role | 'owner'; look: Look; peace?: boolean; sign?: string; dress?: Dress
  /** (item 1207, the owner's 「這幅畫有點生硬」: a snapshot's own, not stood stiff in a row) leant over about the feet (radians); the face
   * (laughing, a wink, a grin with the eyes open); the arms (both up cheering, two peace signs by the face, hands on the hips); one arm
   * over the shoulder of the one beside (-1 the left, +1 the right); crouched in the front row; jumped up (how high, in heads) */
  tilt?: number; face?: 'laugh' | 'wink' | 'grin'; arms?: 'cheer' | 'peace2' | 'hips'; over?: -1 | 1; crouch?: boolean; lift?: number
  /** (item 1252) one hand raised in a toast (-1 the left, +1 the right), its fist at raisedFist's point for what it holds to be drawn in it */
  raise?: -1 | 1 }
const INK = '#2e2018'
type Ctx = CanvasRenderingContext2D
type Box = { x: number; y: number; w: number; h: number }

/** a soft colour a little lighter (k > 0) or darker (k < 0) */
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`
}
/** a colour's channels each times its own factor: a part's side out of the light (cloth a little cooler there, skin a little warmer) */
const tint = (hex: string, kr: number, kg: number, kb: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number, k: number) => Math.max(0, Math.min(255, Math.round(v * k)))
  return `rgb(${ch(n >> 16, kr)},${ch((n >> 8) & 255, kg)},${ch(n & 255, kb)})`
}

// ---------------------------------------------------------------------------------------------------------------------------------
// (item 1252, the owner's 「這一區也好好優化一下，像剛剛倉庫那些海報品質都還算不錯。」, and item 1249's 「SVG品質要提升」: the pictures by the
// way in drawn as the stock room's posters are (dining/coolPosterArt): smooth outlines, an ink line round each part, each part lit from
// the upper left (its shade a band along its lower and right edges: the part filled in its shade, then again moved up and left in its lit
// colour), hair in locks with a shine across it, eyes with their lights in them, hands with fingers; and the photographs as prints are: a
// mitred frame, a bevelled mat, film's grain, its blacks lifted, a light leak, the corners darker)

/** a point of a smooth outline; a third value of 1 makes it a corner */
type SP = [number, number] | [number, number, number]
/** a smooth outline through the points (Catmull-Rom, as Béziers), closed unless said */
function spline(g: Ctx, pts: SP[], closed = true) {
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
function limbPath(chain: [number, number, number][]): SP[] {
  const n = chain.length
  const dir = (i: number): [number, number] => {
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
/** a part: filled in its shade, then lit where the light from the upper left falls (the part again, moved (ox, oy), over its shade); what's
 * on its cloth (`deco`, kept inside it); its ink line round it (`lw`; none if 0) */
function toon(g: Ctx, path: () => void, lit: string, dark: string, ox: number, oy: number, lw: number, deco?: () => void) {
  g.save()
  g.beginPath(); path(); g.clip()
  g.fillStyle = dark; g.fill()
  g.save(); g.translate(ox, oy); g.beginPath(); path(); g.fillStyle = lit; g.fill(); g.restore()
  deco?.()
  g.restore()
  if (lw > 0) { g.beginPath(); path(); g.lineWidth = lw; g.strokeStyle = INK; g.stroke() }
}

/** the head's outline, its radius a unit, (0, 0) its middle: fuller at the cheeks, the chin soft */
const HEAD: SP[] = [[-1, -0.08], [-0.96, 0.34], [-0.8, 0.68], [-0.44, 0.92], [0, 0.99], [0.44, 0.92], [0.8, 0.68], [0.96, 0.34], [1, -0.08], [0.9, -0.52],
  [0.6, -0.86], [0, -1], [-0.6, -0.86], [-0.9, -0.52]]
type Hairdo = 'short' | 'crop' | 'bob' | 'bun' | 'long'
/** the hair over the head (the head's measure): the crown and its fringe in locks, their tips corners, the notches between them round */
const HAIR_FRONT: Record<Hairdo, SP[]> = {
  short: [[-1.05, 0.14, 1], [-1.1, -0.32], [-0.91, -0.8], [-0.48, -1.09], [0.06, -1.16], [0.58, -1.07], [0.95, -0.77], [1.1, -0.3], [1.05, 0.14, 1],
    [0.9, -0.12], [0.76, -0.3, 1], [0.58, -0.5], [0.38, -0.3, 1], [0.19, -0.52], [-0.01, -0.3, 1], [-0.2, -0.52], [-0.4, -0.31, 1], [-0.58, -0.5],
    [-0.77, -0.3, 1], [-0.9, -0.12]],
  crop: [[-1.03, -0.02, 1], [-1.07, -0.4], [-0.88, -0.84], [-0.46, -1.08], [0.04, -1.13], [0.55, -1.05], [0.92, -0.8], [1.07, -0.4], [1.03, -0.02, 1],
    [0.9, -0.3], [0.7, -0.5, 1], [0.4, -0.6], [0.1, -0.52, 1], [-0.2, -0.62], [-0.5, -0.52, 1], [-0.76, -0.56], [-0.9, -0.3]],
  bob: [[-1.07, 0.62, 1], [-1.16, 0.1], [-1.12, -0.4], [-0.9, -0.84], [-0.46, -1.11], [0.06, -1.17], [0.58, -1.09], [0.96, -0.82], [1.14, -0.38], [1.16, 0.1],
    [1.07, 0.62, 1], [0.94, 0.48], [0.88, 0.08], [0.8, -0.28, 1], [0.6, -0.48], [0.4, -0.27, 1], [0.2, -0.5], [0, -0.28, 1], [-0.2, -0.5], [-0.4, -0.27, 1],
    [-0.6, -0.48], [-0.8, -0.28, 1], [-0.88, 0.08], [-0.94, 0.48]],
  bun: [[-1.03, 0.1, 1], [-1.1, -0.34], [-0.9, -0.82], [-0.46, -1.09], [0.06, -1.15], [0.58, -1.07], [0.95, -0.78], [1.1, -0.32], [1.03, 0.1, 1],
    [0.9, -0.16], [0.82, -0.36, 1], [0.6, -0.46], [0.3, -0.4], [0.02, -0.33, 1], [-0.14, -0.5], [-0.36, -0.34, 1], [-0.56, -0.52], [-0.78, -0.36, 1], [-0.9, -0.16]],
  long: [[-1.14, 1.02, 1], [-1.2, 0.3], [-1.14, -0.4], [-0.9, -0.86], [-0.46, -1.12], [0.06, -1.18], [0.58, -1.1], [0.97, -0.83], [1.15, -0.38], [1.2, 0.3],
    [1.14, 1.02, 1], [0.98, 0.84], [0.9, 0.3], [0.86, -0.04], [0.74, -0.32, 1], [0.54, -0.5], [0.34, -0.29, 1], [0.12, -0.5], [-0.08, -0.29, 1], [-0.3, -0.5],
    [-0.52, -0.3, 1], [-0.7, -0.48], [-0.84, -0.28, 1], [-0.9, 0.3], [-0.98, 0.84]],
}
/** the long hair's back, behind the head and down over the shoulders */
const HAIR_BACK: SP[] = [[-1.12, -0.3], [-1.26, 0.5], [-1.22, 1.3], [-1.04, 1.66, 1], [-0.5, 1.52], [0, 1.58], [0.5, 1.52], [1.04, 1.66, 1], [1.22, 1.3],
  [1.26, 0.5], [1.12, -0.3], [0.8, -0.96], [0, -1.16], [-0.8, -0.96]]
/** the cooks' tenugui cap, the floor's band round the brow (its knot's two ends off the side) */
const CAP: SP[] = [[-1.12, -0.16, 1], [-1.15, -0.52], [-0.97, -0.94], [-0.52, -1.22], [0.06, -1.28], [0.62, -1.2], [1, -0.92], [1.15, -0.52], [1.12, -0.16, 1],
  [0.72, -0.4], [0, -0.48], [-0.72, -0.4]]
const BAND: SP[] = [[-1.1, -0.48, 1], [-0.6, -0.7], [0, -0.78], [0.6, -0.7], [1.1, -0.48, 1], [1.08, -0.2, 1], [0.6, -0.43], [0, -0.51], [-0.6, -0.43], [-1.08, -0.2, 1]]

/**
 * One of the shop's people as its figures are (a big round head over a small body), standing, smiling for the camera: `x` the middle of
 * their feet, `foot` the ground's height, `s` the head's radius. What they wear their job's (WEAR), their skin, hair and glasses their own
 * (featuresOf); the owner in his kappōgi with its red line and his twisted hachimaki. A peace sign, or a sign held up, if they're given one.
 * Drawn in its own measure (the head's radius a unit, (0, 0) between its feet, y down), lit from the upper left (item 1252).
 */
export function drawFolk(g: Ctx, x: number, foot: number, s: number, w: Who) {
  const own = featuresOf(w.id, w.look)
  const owner = w.role === 'owner' && !w.dress
  const wear: Wear | null = w.dress ? { coat: w.dress.coat, collar: w.dress.collar, neck: w.dress.neck, head: 'band' } : owner ? null
    : WEAR[variantOf(w.role as Role, w.look.female)]
  const coat = wear ? wear.coat : '#f7f3ea'
  const coatD = tint(coat, 0.74, 0.74, 0.86)
  const kimono = !!(wear?.obi ?? wear?.kaku) && !w.dress
  const female = w.look.female
  const head = w.dress ? 'none' : owner ? 'hachimaki' : wear!.head
  const hairdo: Hairdo = head === 'bun' ? 'bun' : female ? (w.dress && (own.h >>> 9) % 2 ? 'long' : 'bob') : w.look.age === 'old' ? 'crop' : 'short'
  const skin = own.skin, skinD = tint(own.skin, 0.93, 0.79, 0.77)
  const hair = shade(own.hair, 0.12), hairD = tint(own.hair, 0.66, 0.64, 0.7), hairL = shade(own.hair, 0.5)
  // (the legs: the trousers' cloth; a guest's dark trousers, or her own legs under her skirt)
  const legs = w.dress ? (female ? own.skin : '#2c2c34') : wear ? wear.neck : '#2b2b30'
  const legsD = tint(legs, 0.72, 0.72, 0.82)
  const lw = Math.max(0.06, 0.8 / s), thin = lw * 0.6
  const bodyH = w.crouch ? 0.95 : 1.35
  const top = -(bodyH + 0.2), headY = top - 0.62
  const hemY = kimono && !w.crouch ? -0.14 : w.dress && female ? -0.34 : -0.42
  g.save()
  g.translate(x, foot); g.scale(s, s)
  g.lineJoin = 'round'; g.lineCap = 'round'
  // (its shadow at its feet, softer at its edge, smaller the higher it's jumped)
  const up = w.lift ?? 0
  {
    const k = 1 - Math.min(0.4, up / 4)
    g.save(); g.scale(1.02 * k, 0.2)
    const sg = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    sg.addColorStop(0, 'rgba(30,22,14,0.34)'); sg.addColorStop(0.7, 'rgba(30,22,14,0.2)'); sg.addColorStop(1, 'rgba(30,22,14,0)')
    g.fillStyle = sg; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill()
    g.restore()
  }
  if (up) g.translate(0, -up)
  if (w.tilt) g.rotate(w.tilt)
  // (long hair's back, behind the rest of it)
  if (hairdo === 'long') { g.save(); g.translate(0, headY); toon(g, () => spline(g, HAIR_BACK), hair, hairD, -0.1, -0.06, lw); g.restore() }
  // (its legs and feet: trousers and dark split-toed tabi; a kimono's white tabi on zōri under its hem; crouched, its knees up in front)
  const shoe = (fx: number, fy: number, d: number) => {
    if (kimono) {
      g.beginPath(); g.ellipse(fx, fy + 0.05, 0.2, 0.06, 0, 0, Math.PI * 2); g.fillStyle = '#d6c29a'; g.fill(); g.lineWidth = thin; g.strokeStyle = INK; g.stroke()
      toon(g, () => g.ellipse(fx, fy - 0.03, 0.16, 0.1, d * 0.1, 0, Math.PI * 2), '#f6f3ec', '#cfcbd6', -0.04, -0.03, thin)
      g.strokeStyle = '#b8323a'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(fx - 0.1, fy - 0.01); g.lineTo(fx, fy - 0.1); g.lineTo(fx + 0.1, fy - 0.01); g.stroke()
      return
    }
    const sc = w.dress ? '#1e1a18' : '#2a2a33'
    toon(g, () => g.ellipse(fx, fy, 0.23, 0.13, d * 0.12, 0, Math.PI * 2), shade(sc, 0.18), sc, -0.05, -0.04, lw)
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(fx - 0.07, fy - 0.05, 0.07, 0.025, d * 0.12, 0, Math.PI * 2); g.fill()
  }
  if (w.crouch) {
    for (const d of [-1, 1]) shoe(d * 0.55, -0.08, d)
    for (const d of [-1, 1]) {
      const kc = kimono ? coat : legs, kd = kimono ? coatD : legsD
      toon(g, () => g.ellipse(d * 0.33, -0.3, 0.34, 0.27, d * 0.3, 0, Math.PI * 2), kc, kd, -0.07, -0.05, lw, kimono ? () => flowers(-0.6, 0.6, -0.6, 0) : undefined)
    }
  } else if (!kimono) {
    for (const d of [-1, 1]) {
      const fx = d * (up ? 0.44 : 0.29)
      toon(g, () => spline(g, limbPath([[d * 0.25, hemY - 0.1, 0.34], [fx, -0.14, 0.27]])), legs, legsD, -0.06, -0.03, lw)
      shoe(fx + d * 0.02, -0.07, d)
    }
  } else for (const d of [-1, 1]) shoe(d * 0.19, -0.08, d)
  // (what's on its cloth: the samue's pale grid; the kimono's little sakura, five petals each)
  function flowers(x0: number, x1: number, y0: number, y1: number) {
    const fr = seeded(own.h % 9973 + 11)
    for (let k = 0; k < 14; k++) {
      const fx = x0 + fr() * (x1 - x0), fy = y0 + fr() * (y1 - y0), r = 0.045 + fr() * 0.02
      g.fillStyle = 'rgba(246,204,218,0.92)'
      for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2 + fr(); g.beginPath(); g.ellipse(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * 0.8, r * 0.55, a, 0, Math.PI * 2); g.fill() }
      g.fillStyle = '#d97a98'; g.beginPath(); g.arc(fx, fy, r * 0.35, 0, Math.PI * 2); g.fill()
    }
  }
  const grid = () => {
    g.strokeStyle = 'rgba(214,222,240,0.3)'; g.lineWidth = thin * 0.7
    for (let k = -9; k <= 9; k++) { g.beginPath(); g.moveTo(k * 0.2, top - 2); g.lineTo(k * 0.2, 0.4); g.stroke() }
    for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(-2, top + k * 0.2); g.lineTo(2, top + k * 0.2); g.stroke() }
  }
  // (item 1549: the manager's kimono, pale lines down it)
  const stripes = () => {
    g.strokeStyle = wear?.stripes ?? '#9e805c'; g.globalAlpha = 0.6; g.lineWidth = thin * 0.8
    for (let k = -9; k <= 9; k++) { g.beginPath(); g.moveTo(k * 0.16, top - 2); g.lineTo(k * 0.16, 0.4); g.stroke() }
    g.globalAlpha = 1
  }
  const cloth = wear?.grid ? grid : wear?.flowers ? () => flowers(-0.8, 0.8, top + 0.2, hemY) : wear?.stripes ? stripes : undefined
  // (its body: the coat (a kimono's down to its ankles, narrowing), lit on its left)
  const flare = kimono ? -0.08 : 0.04
  const body: SP[] = [[-0.27, top - 0.03], [-0.6, top + 0.1], [-0.7, top + 0.42], [-0.73 - flare, hemY - 0.02, 1], [0, hemY + 0.05], [0.73 + flare, hemY - 0.02, 1],
    [0.7, top + 0.42], [0.6, top + 0.1], [0.27, top - 0.03], [0, top + 0.04]]
  toon(g, () => spline(g, body), coat, coatD, -0.15, -0.07, lw, cloth)
  if (wear?.obi) {
    // (the obi round its waist, its cord (obijime) red along its middle, a soft band (obiage) along its top)
    const oy = top + bodyH * 0.44
    g.save(); g.beginPath(); spline(g, body); g.clip()
    toon(g, () => g.rect(-1, oy, 2, 0.3), wear.obi, tint(wear.obi, 0.78, 0.72, 0.66), -0.12, -0.02, 0)
    g.fillStyle = '#f0a8b8'; g.fillRect(-1, oy - 0.03, 2, 0.05)
    g.fillStyle = '#b8323a'; g.fillRect(-1, oy + 0.13, 2, 0.04)
    g.restore()
    g.strokeStyle = INK; g.lineWidth = thin
    g.beginPath(); g.moveTo(-0.72, oy); g.lineTo(0.72, oy); g.moveTo(-0.7, oy + 0.3); g.lineTo(0.7, oy + 0.3); g.stroke()
  } else if (wear?.kaku) {
    // (item 1549: the manager's narrow obi, plain, no cords on it)
    const oy = top + bodyH * 0.47
    g.save(); g.beginPath(); spline(g, body); g.clip()
    toon(g, () => g.rect(-1, oy, 2, 0.16), wear.kaku, tint(wear.kaku, 0.78, 0.72, 0.66), -0.12, -0.02, 0)
    g.restore()
    g.strokeStyle = INK; g.lineWidth = thin
    g.beginPath(); g.moveTo(-0.72, oy); g.lineTo(0.72, oy); g.moveTo(-0.71, oy + 0.16); g.lineTo(0.71, oy + 0.16); g.stroke()
  }
  // (its neck: a Japanese coat's collar, two bands crossed left over right, what's under them in the V; a guest's open jacket, a shirt and
  // tie, or a blouse and a ribbon. The owner's kappōgi: its red line down the band over)
  const band = (x0: number, y0: number, x1: number, y1: number, wd: number) => () => {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), nx = (-dy / d) * wd / 2, ny = (dx / d) * wd / 2
    g.moveTo(x0 + nx, y0 + ny); g.lineTo(x1 + nx, y1 + ny); g.lineTo(x1 - nx, y1 - ny); g.lineTo(x0 - nx, y0 - ny); g.closePath()
  }
  const neckIn = w.dress ? w.dress.collar : kimono ? (wear?.collar ?? '#f4efe2') : wear ? wear.neck : '#2b2b30'
  g.beginPath(); g.moveTo(-0.25, top - 0.03); g.lineTo(0.25, top - 0.03); g.lineTo(-0.03, top + 0.64); g.closePath(); g.fillStyle = neckIn; g.fill()
  if (w.dress) {
    if (female) {
      // (a blouse's round collar, a ribbon at her throat)
      for (const d of [-1, 1]) toon(g, () => g.ellipse(d * 0.14, top + 0.08, 0.16, 0.1, d * 0.5, 0, Math.PI * 2), w.dress!.collar, tint('#f4efe8', 0.86, 0.86, 0.92), -0.03, -0.03, thin)
      for (const d of [-1, 1]) toon(g, () => { g.moveTo(0, top + 0.16); g.lineTo(d * 0.2, top + 0.07); g.lineTo(d * 0.19, top + 0.27); g.closePath() }, w.dress!.neck, tint(w.dress!.neck, 0.75, 0.72, 0.8), -0.03, -0.02, thin)
      g.beginPath(); g.arc(0, top + 0.17, 0.045, 0, Math.PI * 2); g.fillStyle = w.dress.neck; g.fill(); g.lineWidth = thin; g.strokeStyle = INK; g.stroke()
    } else {
      // (the tie: its knot, its blade down to a point)
      toon(g, () => { g.moveTo(-0.05, top + 0.05); g.lineTo(0.05, top + 0.05); g.lineTo(0.035, top + 0.14); g.lineTo(-0.035, top + 0.14); g.closePath() }, w.dress.neck, tint(w.dress.neck, 0.7, 0.7, 0.76), -0.02, -0.02, thin)
      toon(g, () => { g.moveTo(-0.035, top + 0.14); g.lineTo(0.035, top + 0.14); g.lineTo(0.075, top + 0.5); g.lineTo(0, top + 0.6); g.lineTo(-0.065, top + 0.5); g.closePath() }, w.dress.neck, tint(w.dress.neck, 0.7, 0.7, 0.76), -0.04, -0.02, thin)
    }
    // (the jacket's lapels folded back each side of the V)
    for (const d of [-1, 1]) toon(g, () => { g.moveTo(d * 0.26, top - 0.04); g.lineTo(d * 0.04, top + 0.62); g.lineTo(d * 0.2, top + 0.36); g.lineTo(d * 0.36, top + 0.22); g.closePath() }, shade(coat, 0.1), coatD, -0.03 * d, -0.02, thin)
  } else {
    const col = wear ? wear.collar : '#d8cfbd'
    toon(g, band(-0.27, top - 0.04, 0.08, top + 0.62, 0.16), col, tint(col, 0.8, 0.8, 0.88), -0.03, -0.03, thin)
    toon(g, band(0.27, top - 0.04, -0.14, top + 0.74, 0.17), col, tint(col, 0.8, 0.8, 0.88), -0.03, -0.03, thin)
    if (owner) { g.strokeStyle = '#b8322a'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0.2, top + 0.0); g.lineTo(-0.19, top + 0.7); g.stroke() }
  }
  // (its arms, as its pose has them: each from its shoulder by its elbow to its wrist, its hand there: a fist, two fingers up, resting on
  // something, or gripping the sign's edge. Hands up by its face drawn over its head)
  type Hand = 'fist' | 'peace' | 'rest' | 'grip'
  type Arm = { d: number; e: [number, number]; w: [number, number]; h: [number, number]; hand: Hand; front?: boolean }
  const arms: Arm[] = []
  for (const d of [-1, 1]) {
    if (w.sign) arms.push({ d, e: [d * 0.86, top + 0.36], w: [d * 0.92, top + 0.5], h: [d * 0.93, top + 0.6], hand: 'grip' })
    else if (w.over === d) arms.push({ d, e: [d * 1.12, top - 0.02], w: [d * 1.6, top + 0.06], h: [d * 1.74, top + 0.15], hand: 'rest' })
    else if (w.arms === 'cheer') arms.push({ d, e: [d * 1.14, top - 0.1], w: [d * 1.3, headY - 0.42], h: [d * 1.32, headY - 0.6], hand: 'fist' })
    else if (w.arms === 'peace2') arms.push({ d, e: [d * 1.12, top + 0.46], w: [d * 1.16, top + 0.1], h: [d * 1.16, top - 0.04], hand: 'peace', front: true })
    else if (w.arms === 'hips') arms.push({ d, e: [d * 1.22, top + 0.5], w: [d * 0.74, top + 0.8], h: [d * 0.66, top + 0.86], hand: 'rest' })
    else if (w.raise === d) arms.push({ d, e: [d * 1.02, top + 0.32], w: [d * 1.1, top - 0.14], h: [d * RAISED[0], top + RAISED[1]], hand: 'fist', front: true })
    else if (w.peace && d === 1) arms.push({ d, e: [d * 1.04, top + 0.3], w: [d * 1.1, top - 0.12], h: [d * 1.12, top - 0.26], hand: 'peace', front: true })
    else if (w.crouch) arms.push({ d, e: [d * 0.8, top + 0.42], w: [d * 0.54, -0.5], h: [d * 0.47, -0.42], hand: 'rest' })
    else arms.push({ d, e: [d * 0.78, top + 0.55], w: [d * 0.8, top + 0.92], h: [d * 0.8, top + 1.02], hand: 'fist' })
  }
  for (const A of arms) {
    const sx = A.d * 0.56, sy = top + 0.2
    const raised = A.w[1] < A.e[1] - 0.1
    if (kimono && raised) {
      // (a kimono's sleeve fallen back off the raised forearm, hanging from the elbow)
      toon(g, () => spline(g, limbPath([[A.e[0], A.e[1], 0.2], [A.w[0], A.w[1], 0.17]])), skin, skinD, -0.05, -0.03, lw)
      toon(g, () => spline(g, [[sx - A.d * 0.12, sy - 0.12], [A.e[0] + A.d * 0.14, A.e[1] - 0.1], [A.e[0] + A.d * 0.16, A.e[1] + 0.36, 1], [A.e[0] - A.d * 0.2, A.e[1] + 0.3, 1], [sx - A.d * 0.18, sy + 0.24]]),
        coat, coatD, -0.06, -0.04, lw, cloth)
    } else {
      toon(g, () => spline(g, limbPath([[sx, sy, 0.38], [A.e[0], A.e[1], 0.34], [A.w[0], A.w[1], kimono ? 0.44 : 0.31]])), coat, coatD, -0.07, -0.05, lw, cloth)
    }
  }
  if (w.sign) {
    // (the sign: a board of pale wood held across in front, its grain, its words brushed on it)
    const bx = 1.36, by = top + 0.56, bh = 0.84
    g.fillStyle = 'rgba(40,24,10,0.22)'; g.beginPath(); g.roundRect(-bx + 0.06, by + 0.07, bx * 2, bh, 0.08); g.fill()
    toon(g, () => g.roundRect(-bx, by, bx * 2, bh, 0.08), '#ecdab0', '#cfb27e', -0.06, -0.06, lw, () => {
      g.strokeStyle = 'rgba(150,104,52,0.35)'; g.lineWidth = thin * 0.7
      for (let k = 0; k < 7; k++) { const yy = by + 0.08 + k * 0.11; g.beginPath(); g.moveTo(-bx, yy); g.bezierCurveTo(-0.4, yy - 0.03, 0.4, yy + 0.04, bx, yy - 0.01); g.stroke() }
    })
    g.save(); g.scale(1 / s, 1 / s)
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = `700 ${Math.round(bh * 0.52 * s)}px "LXGW WenKai TC", serif`
    g.fillText(w.sign, 0, (by + bh / 2 + 0.03) * s, (bx * 2 - 0.3) * s)
    g.restore()
  }
  const handAt = (A: Arm) => {
    g.save(); g.translate(A.h[0], A.h[1])
    const fl = lw * 0.85
    if (A.hand === 'peace') {
      // (two fingers up a little apart, the fist under them, its thumb folded over)
      for (const [a, len] of [[-0.2, 0.36], [0.16, 0.38]] as const) {
        g.save(); g.rotate(a * A.d)
        toon(g, () => spline(g, limbPath([[0, -0.02, 0.11], [0, -len, 0.1]])), skin, skinD, -0.025, -0.02, fl)
        g.restore()
      }
      toon(g, () => g.ellipse(0, 0.04, 0.15, 0.135, 0, 0, Math.PI * 2), skin, skinD, -0.04, -0.04, fl)
      g.beginPath(); g.moveTo(-0.11 * A.d, 0.02); g.quadraticCurveTo(0, 0.08, 0.1 * A.d, 0.03); g.lineWidth = thin * 0.8; g.strokeStyle = INK; g.stroke()
    } else if (A.hand === 'rest') {
      toon(g, () => g.ellipse(0, 0, 0.17, 0.12, 0, 0, Math.PI * 2), skin, skinD, -0.04, -0.03, fl)
      g.strokeStyle = skinD; g.lineWidth = thin * 0.8
      for (const k of [-0.06, 0.02, 0.1]) { g.beginPath(); g.moveTo(A.d * k, -0.02); g.lineTo(A.d * (k + 0.04), 0.1); g.stroke() }
    } else if (A.hand === 'grip') {
      // (over the sign's top edge, its fingers down its face)
      toon(g, () => g.ellipse(0, 0, 0.17, 0.13, 0, 0, Math.PI * 2), skin, skinD, -0.03, -0.04, fl)
      g.strokeStyle = skinD; g.lineWidth = thin * 0.8
      for (const k of [-0.06, 0.02, 0.09]) { g.beginPath(); g.moveTo(k * A.d, 0.0); g.lineTo(k * A.d, 0.11); g.stroke() }
    } else {
      // (a fist: round, its thumb along its side toward the body)
      toon(g, () => g.arc(0, 0, 0.145, 0, Math.PI * 2), skin, skinD, -0.04, -0.04, fl)
      toon(g, () => g.ellipse(-0.1 * A.d, -0.04, 0.06, 0.09, -0.4 * A.d, 0, Math.PI * 2), skin, skinD, -0.02, -0.02, thin * 0.9)
    }
    g.restore()
  }
  for (const A of arms) if (!A.front) handAt(A)
  // (its head: its ears; the face lit from the left, the fringe's shadow on the brow; eyes, brows, nose, cheeks, mouth; the hair over it
  // and what's on it; glasses)
  g.save(); g.translate(0, headY)
  for (const d of [-1, 1]) {
    toon(g, () => g.ellipse(d * 0.97, 0.12, 0.15, 0.21, d * 0.2, 0, Math.PI * 2), skin, skinD, -0.04, -0.03, lw)
    g.beginPath(); g.arc(d * 0.99, 0.13, 0.08, -Math.PI / 2, Math.PI / 2, d < 0); g.lineWidth = thin * 0.8; g.strokeStyle = skinD; g.stroke()
  }
  if (hairdo === 'bun') {
    // (the bun on top, behind the hair's front)
    toon(g, () => g.arc(0.04, -1.22, 0.4, 0, Math.PI * 2), hair, hairD, -0.08, -0.06, lw, () => {
      g.strokeStyle = hairD; g.lineWidth = thin * 0.8
      for (const a of [0.5, 1.4, 2.4]) { g.beginPath(); g.arc(0.04, -1.22, 0.26, a, a + 1.2); g.stroke() }
      g.strokeStyle = hairL; g.globalAlpha = 0.7; g.lineWidth = 0.07; g.beginPath(); g.arc(0.04, -1.22, 0.28, Math.PI * 1.1, Math.PI * 1.45); g.stroke(); g.globalAlpha = 1
    })
  }
  const front = HAIR_FRONT[hairdo]
  toon(g, () => spline(g, HEAD), skin, skinD, -0.1, -0.07, lw, () => {
    // (the fringe's shadow along the brow, the hair's sides' on the cheeks)
    g.save(); g.translate(0.03, 0.09); g.beginPath(); spline(g, front); g.fillStyle = tint(own.skin, 0.88, 0.72, 0.7); g.globalAlpha = 0.55; g.fill(); g.restore()
  })
  // (blush: soft, round, two little strokes across each)
  for (const d of [-1, 1]) {
    g.save(); g.translate(d * 0.6, 0.4); g.scale(1, 0.55)
    const bl = g.createRadialGradient(0, 0, 0, 0, 0, 0.24)
    bl.addColorStop(0, 'rgba(242,110,110,0.55)'); bl.addColorStop(1, 'rgba(242,110,110,0)')
    g.fillStyle = bl; g.beginPath(); g.arc(0, 0, 0.24, 0, Math.PI * 2); g.fill()
    g.restore()
    g.strokeStyle = 'rgba(214,84,84,0.55)'; g.lineWidth = thin * 0.7
    for (const k of [-0.07, 0.03]) { g.beginPath(); g.moveTo(d * 0.6 + k - 0.03, 0.43); g.lineTo(d * 0.6 + k + 0.03, 0.36); g.stroke() }
  }
  // (eyes: open (dark, tall, two lights in each, the lid's line heavy over them), shut smiling (a thick curve up), one of each in a wink)
  const browC = tint(own.hair, 0.8, 0.78, 0.82)
  for (const d of [-1, 1]) {
    const ex = d * 0.38, ey = 0.12
    const open = w.face === 'grin' || (w.face === 'wink' && d === 1)
    g.beginPath(); g.moveTo(ex - 0.13, -0.18 - (w.face === 'laugh' ? 0.05 : 0)); g.quadraticCurveTo(ex, -0.27 - (w.face === 'laugh' ? 0.05 : 0), ex + 0.14, -0.17)
    g.lineWidth = 0.05; g.strokeStyle = browC; g.stroke()
    if (open) {
      g.save(); g.beginPath(); g.ellipse(ex, ey, 0.13, 0.19, 0, 0, Math.PI * 2); g.clip()
      const ig = g.createLinearGradient(0, ey - 0.19, 0, ey + 0.19); ig.addColorStop(0, '#1e120c'); ig.addColorStop(0.55, '#3a2418'); ig.addColorStop(1, '#7a4c32')
      g.fillStyle = ig; g.fillRect(ex - 0.2, ey - 0.2, 0.4, 0.4)
      g.fillStyle = '#120a06'; g.beginPath(); g.ellipse(ex, ey + 0.02, 0.065, 0.1, 0, 0, Math.PI * 2); g.fill()
      g.restore()
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex - 0.045, ey - 0.07, 0.05, 0.06, -0.3, 0, Math.PI * 2); g.fill()
      g.globalAlpha = 0.85; g.beginPath(); g.arc(ex + 0.05, ey + 0.08, 0.025, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1
      g.beginPath(); g.moveTo(ex - 0.15, ey - 0.06); g.quadraticCurveTo(ex - 0.02, ey - 0.25, ex + 0.17, ey - 0.09); g.lineTo(ex + 0.2, ey - 0.05)
      g.lineWidth = 0.065; g.strokeStyle = '#1a0e08'; g.stroke()
    } else {
      const lift = w.face === 'laugh' ? 0.03 : 0
      g.beginPath(); g.moveTo(ex - 0.16, ey + 0.05 + lift); g.quadraticCurveTo(ex, ey - 0.16 + lift, ex + 0.16, ey + 0.05 + lift)
      g.lineWidth = 0.075; g.strokeStyle = '#1a0e08'; g.stroke()
    }
  }
  if (w.face === 'wink') {
    // (a little star off the shut eye)
    g.fillStyle = '#f6c640'; g.beginPath()
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, rr = k % 2 ? 0.035 : 0.11; g.lineTo(-0.7 + Math.cos(a) * rr, -0.06 + Math.sin(a) * rr) }
    g.closePath(); g.fill()
  }
  // (the nose, a touch of shade; the mouth open in a smile, wider laughing, its teeth in a grin; its tongue)
  g.beginPath(); g.moveTo(0.02, 0.27); g.quadraticCurveTo(0.06, 0.32, 0.02, 0.34); g.lineWidth = thin; g.strokeStyle = skinD; g.stroke()
  const mw = w.face === 'laugh' ? 0.25 : w.face === 'grin' ? 0.22 : 0.18, mt = w.face === 'laugh' ? 0.42 : 0.45, mb = w.face === 'laugh' ? 0.82 : 0.68
  const mouth = () => { g.moveTo(-mw, mt); g.quadraticCurveTo(0, mt + 0.05, mw, mt); g.bezierCurveTo(mw * 0.85, mb, -mw * 0.85, mb, -mw, mt); g.closePath() }
  g.save(); g.beginPath(); mouth(); g.fillStyle = '#7e2a22'; g.fill(); g.clip()
  g.fillStyle = '#e8737a'; g.beginPath(); g.ellipse(0, mb - 0.04, mw * 0.62, (mb - mt) * 0.34, 0, 0, Math.PI * 2); g.fill()
  if (w.face === 'grin') { g.fillStyle = '#ffffff'; g.fillRect(-mw, mt - 0.02, mw * 2, 0.09) }
  g.restore()
  g.beginPath(); mouth(); g.lineWidth = thin * 1.1; g.strokeStyle = INK; g.stroke()
  // (the hair: in its shade, lit up and left, a line along each lock to its tip, its shine a band across the crown)
  toon(g, () => spline(g, front), hair, hairD, -0.08, -0.07, lw, () => {
    g.strokeStyle = hairD; g.lineWidth = thin * 0.75
    for (const p of front) if (p[2] && p[1] < 0) { g.beginPath(); g.moveTo(p[0] * 0.3, -1.05); g.quadraticCurveTo(p[0] * 0.9, -0.75, p[0], p[1]); g.stroke() }
    g.strokeStyle = hairL; g.globalAlpha = 0.75; g.lineWidth = 0.09; g.setLineDash([0.32, 0.1])
    g.beginPath(); g.arc(0, 0.12, 0.94, Math.PI * 1.17, Math.PI * 1.8); g.stroke()
    g.setLineDash([]); g.globalAlpha = 1
  })
  if (hairdo === 'bun') {
    // (a hairpin (kanzashi) through the bun, a red bead off its end)
    g.strokeStyle = '#c99a3a'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.52, -1.0); g.lineTo(0.62, -1.42); g.stroke()
    g.fillStyle = '#c8323a'; g.beginPath(); g.arc(0.66, -1.3, 0.07, 0, Math.PI * 2); g.fill(); g.lineWidth = thin; g.strokeStyle = INK; g.stroke()
  }
  if (head === 'cap') {
    // (the tenugui cap over the crown, its folds)
    toon(g, () => spline(g, CAP), TENUGUI, tint(TENUGUI, 0.82, 0.82, 0.9), -0.1, -0.07, lw, () => {
      g.strokeStyle = 'rgba(150,140,160,0.45)'; g.lineWidth = thin * 0.8
      for (const [a, b, c] of [[-0.7, -0.62, -0.95], [0.1, -0.7, -1.12], [0.62, -0.62, -0.98]]) { g.beginPath(); g.moveTo(a - 0.18, b); g.quadraticCurveTo(a, c, a + 0.22, b - 0.02); g.stroke() }
    })
  } else if (head === 'band' || head === 'hachimaki') {
    // (a tenugui round the brow, its knot's two ends off to the side; the owner's twisted with red)
    for (const [a, l] of [[-0.55, 0.36], [0.35, 0.34]] as const) {
      g.save(); g.translate(1.02, -0.36); g.rotate(a)
      toon(g, () => spline(g, [[0, -0.07], [l * 0.6, -0.1], [l, 0, 1], [l * 0.6, 0.09], [0, 0.07]]), head === 'hachimaki' ? '#f2ede4' : TENUGUI, tint(TENUGUI, 0.82, 0.82, 0.9), -0.02, -0.03, lw)
      g.restore()
    }
    toon(g, () => spline(g, BAND), TENUGUI, tint(TENUGUI, 0.82, 0.82, 0.9), -0.08, -0.06, lw, head === 'hachimaki' ? () => {
      g.fillStyle = '#c0392b'
      for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(k * 0.2, -0.85); g.lineTo(k * 0.2 + 0.09, -0.85); g.lineTo(k * 0.2 + 0.19, -0.15); g.lineTo(k * 0.2 + 0.1, -0.15); g.closePath(); g.fill() }
      g.strokeStyle = 'rgba(80,20,20,0.35)'; g.lineWidth = thin * 0.7
      for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(k * 0.2 - 0.01, -0.85); g.lineTo(k * 0.2 + 0.09, -0.15); g.stroke() }
    } : undefined)
  }
  if (w.dress?.shades) {
    // (dark glasses, a light caught across them)
    for (const d of [-1, 1]) {
      g.beginPath(); g.ellipse(d * 0.38, 0.1, 0.28, 0.2, 0, 0, Math.PI * 2)
      const sg = g.createLinearGradient(0, -0.1, 0, 0.3); sg.addColorStop(0, '#2a3040'); sg.addColorStop(1, '#0c0c10')
      g.fillStyle = sg; g.fill(); g.lineWidth = thin; g.strokeStyle = '#000000'; g.stroke()
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(d * 0.38 - 0.14, 0.02); g.lineTo(d * 0.38 - 0.04, -0.06); g.stroke()
    }
    g.strokeStyle = '#0c0c10'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(-0.11, 0.06); g.quadraticCurveTo(0, 0.02, 0.11, 0.06); g.stroke()
  } else if (own.glasses) {
    g.strokeStyle = '#3a3438'; g.lineWidth = thin * 1.1
    for (const d of [-1, 1]) {
      g.beginPath(); g.arc(d * 0.38, 0.1, 0.25, 0, Math.PI * 2); g.stroke()
      g.save(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.04; g.beginPath(); g.arc(d * 0.38, 0.1, 0.19, Math.PI * 1.1, Math.PI * 1.45); g.stroke(); g.restore()
    }
    g.beginPath(); g.moveTo(-0.13, 0.08); g.quadraticCurveTo(0, 0.03, 0.13, 0.08); g.moveTo(-0.63, 0.06); g.lineTo(-0.95, 0.02); g.moveTo(0.63, 0.06); g.lineTo(0.95, 0.02); g.stroke()
  }
  g.restore()
  for (const A of arms) if (A.front) handAt(A)
  g.restore()
}
/** (item 1252) where a raised hand's fist is (raise): its x out from the middle of the feet and its height over them, both in heads */
const RAISED = [1.12, -0.3] as const
export const raisedFist = (x: number, foot: number, s: number, w: Who, d: -1 | 1) =>
  [x + d * RAISED[0] * s, foot - ((w.crouch ? 0.95 : 1.35) + 0.2 - RAISED[1]) * s] as const

/** a seeded run of numbers 0..1 */
const seeded = (seed: number) => { let r = seed; return () => ((r = (r * 16807) % 2147483647) / 2147483647) }

/** film's grain: one tile of noise about mid grey, made once */
let GRAIN: HTMLCanvasElement | null = null
const GRAIN_N = 128
/** a pinch of film's grain over a rect of the canvas, `k` how much (out of 255, in its middle tones): the tile laid over it with 'overlay', a
 * pixel of it to the canvas's pixel whatever the canvas's scale, moved by `seed` so no two prints are alike (item 1252: it read the canvas back
 * and wrote it again pixel by pixel; the readbacks were 578 ms of the wall's painting) */
function grain(g: Ctx, r: Box, seed: number, k: number) {
  if (!GRAIN) {
    const c = document.createElement('canvas'); c.width = c.height = GRAIN_N
    const t = c.getContext('2d')!, img = t.createImageData(GRAIN_N, GRAIN_N), d = img.data
    let s = 0x2545f491
    for (let i = 0; i < d.length; i += 4) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0
      d[i] = d[i + 1] = d[i + 2] = 128 + Math.round(((s >>> 8) / 16777216 - 0.5) * 120); d[i + 3] = 255
    }
    t.putImageData(img, 0, 0)
    GRAIN = c
  }
  const pat = g.createPattern(GRAIN, 'repeat')
  if (!pat) return
  const m = g.getTransform()
  pat.setTransform(new DOMMatrix([1 / m.a, 0, 0, 1 / m.d, ((seed * 37) % GRAIN_N) / m.a, ((seed * 61) % GRAIN_N) / m.d]))
  g.save()
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = Math.min(1, k / 32)
  g.fillStyle = pat; g.fillRect(r.x, r.y, r.w, r.h)
  g.restore()
}

/** a frame of wood round (x, y, w, h), `f` wide: its four rails mitred at the corners, their grain along them, lit from the upper left (its
 * top and left rails lighter, its foot and right darker), a lighter bead along its inside, a dark edge outside */
function woodFrame(g: Ctx, x: number, y: number, w: number, h: number, f: number, wood: string, seed: number) {
  const rnd = seeded(seed)
  const rails: [[number, number][], number, boolean][] = [
    [[[x, y], [x + w, y], [x + w - f, y + f], [x + f, y + f]], 0.2, true],
    [[[x, y], [x + f, y + f], [x + f, y + h - f], [x, y + h]], 0.1, false],
    [[[x + w, y], [x + w, y + h], [x + w - f, y + h - f], [x + w - f, y + f]], -0.2, false],
    [[[x, y + h], [x + f, y + h - f], [x + w - f, y + h - f], [x + w, y + h]], -0.3, true],
  ]
  for (const [q, k, across] of rails) {
    g.save()
    g.beginPath(); q.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath()
    g.fillStyle = shade(wood, k); g.fill(); g.clip()
    const n = Math.max(4, Math.round(f / 1.6))
    for (let i = 0; i < n; i++) {
      g.strokeStyle = rnd() < 0.6 ? `rgba(0,0,0,${0.12 + rnd() * 0.14})` : `rgba(255,226,190,${0.05 + rnd() * 0.07})`
      g.lineWidth = 0.4 + rnd() * 0.7
      const o = (i + rnd()) * (f / n)
      g.beginPath()
      if (across) {
        const yy = (q[0][1] === y ? y : y + h - f) + o
        g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy + (rnd() - 0.5) * 2, x + w * 0.7, yy + (rnd() - 0.5) * 2, x + w, yy + (rnd() - 0.5))
      } else {
        const xx = (q[0][0] === x ? x : x + w - f) + o
        g.moveTo(xx, y); g.bezierCurveTo(xx + (rnd() - 0.5) * 2, y + h * 0.3, xx + (rnd() - 0.5) * 2, y + h * 0.7, xx + (rnd() - 0.5), y + h)
      }
      g.stroke()
    }
    g.restore()
  }
  // (the mitres, the bead inside, the dark edge outside)
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 0.7
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + f, y + f); g.moveTo(x + w, y); g.lineTo(x + w - f, y + f); g.moveTo(x, y + h); g.lineTo(x + f, y + h - f)
  g.moveTo(x + w, y + h); g.lineTo(x + w - f, y + h - f); g.stroke()
  g.strokeStyle = shade(wood, 0.4); g.lineWidth = Math.max(0.8, f * 0.08); g.strokeRect(x + f - f * 0.1, y + f - f * 0.1, w - 2 * f + f * 0.2, h - 2 * f + f * 0.2)
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = Math.max(0.8, f * 0.08); g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
}
/** a mat inside a frame, (x, y, w, h) its outside, `m` wide: its paper, the frame's shadow along its top and left, the bevel cut round the
 * opening (lit along its foot and right, shaded along its top and left); returns the opening */
function bevelMat(g: Ctx, x: number, y: number, w: number, h: number, m: number): Box {
  g.fillStyle = '#f1ead9'; g.fillRect(x, y, w, h)
  const st = g.createLinearGradient(0, y, 0, y + m * 0.7); st.addColorStop(0, 'rgba(40,24,10,0.32)'); st.addColorStop(1, 'rgba(40,24,10,0)')
  g.fillStyle = st; g.fillRect(x, y, w, m * 0.7)
  const sl = g.createLinearGradient(x, 0, x + m * 0.6, 0); sl.addColorStop(0, 'rgba(40,24,10,0.22)'); sl.addColorStop(1, 'rgba(40,24,10,0)')
  g.fillStyle = sl; g.fillRect(x, y, m * 0.6, h)
  const o = { x: x + m, y: y + m, w: w - 2 * m, h: h - 2 * m }, b = Math.max(1, m * 0.16)
  const quad = (pts: number[], col: string) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = col; g.fill() }
  quad([o.x - b, o.y - b, o.x + o.w + b, o.y - b, o.x + o.w, o.y, o.x, o.y], '#ddd0b2')
  quad([o.x - b, o.y - b, o.x, o.y, o.x, o.y + o.h, o.x - b, o.y + o.h + b], '#e4d8bc')
  quad([o.x + o.w + b, o.y - b, o.x + o.w + b, o.y + o.h + b, o.x + o.w, o.y + o.h, o.x + o.w, o.y], '#fbf7ee')
  quad([o.x - b, o.y + o.h + b, o.x, o.y + o.h, o.x + o.w, o.y + o.h, o.x + o.w + b, o.y + o.h + b], '#fffcf4')
  return o
}

/** a photograph's frame and mat round it (its print's own look is filmLook's) */
export function frameAndMat(g: Ctx, W: number, H: number, frame: number, mat: number, wood = '#3a2416') {
  woodFrame(g, 0, 0, W, H, frame, wood, 19)
  return bevelMat(g, frame, frame, W - 2 * frame, H - 2 * frame, mat)
}
/** a print's own look: its blacks lifted and warmed, a light leak off its right edge, its corners darker, film's grain over all of it; the
 * camera's date in its corner, orange, glowing */
export function filmLook(g: Ctx, r: Box, date: string, seed = 7) {
  g.save()
  g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip()
  g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgb(16,11,6)'; g.fillRect(r.x, r.y, r.w, r.h)
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,196,130,0.22)'; g.fillRect(r.x, r.y, r.w, r.h)
  g.globalCompositeOperation = 'screen'
  const lk = g.createLinearGradient(r.x + r.w, 0, r.x + r.w * 0.8, 0)
  lk.addColorStop(0, 'rgba(255,112,40,0.3)'); lk.addColorStop(1, 'rgba(255,112,40,0)')
  g.fillStyle = lk; g.fillRect(r.x, r.y, r.w, r.h)
  g.globalCompositeOperation = 'source-over'
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2
  const v = g.createRadialGradient(cx, cy, r.h * 0.32, cx, cy, Math.hypot(r.w, r.h) * 0.56)
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,4,0.36)')
  g.fillStyle = v; g.fillRect(r.x, r.y, r.w, r.h)
  // (the date: glowing, then crisp over its glow)
  const px = g.getTransform().a
  g.font = `700 ${Math.round(r.h * 0.06 * 10) / 10}px "Courier New", monospace`
  g.textAlign = 'right'; g.textBaseline = 'alphabetic'
  g.shadowColor = 'rgba(255,120,30,0.9)'; g.shadowBlur = r.h * 0.025 * px
  g.fillStyle = 'rgba(255,150,60,0.95)'
  g.fillText(date, r.x + r.w - r.h * 0.04, r.y + r.h - r.h * 0.04)
  g.shadowBlur = 0; g.fillStyle = 'rgba(255,196,120,0.9)'
  g.fillText(date, r.x + r.w - r.h * 0.04, r.y + r.h - r.h * 0.04)
  g.restore()
  grain(g, r, seed, 5)
}

/** the outing photograph's canvas (its picture drawn in 640 by 500, as it was, at this size: 1.5 times) */
export const OUTING_PX: [number, number] = [960, 750]
/**
 * The owner and the staff out together (item 296, the owner's, 2026-11-17: 「員工專用與美人圖這邊加一張老闆與員工出遊的合照」): a snapshot by
 * a lake under the mountain, an autumn afternoon. Item 1207 (the owner's 「這幅畫有點生硬」: all seven stood in a row facing front, the same
 * smile on every face, arms at their sides): taken as friends take one, late in the afternoon: the light warm and low from the left, the sun's
 * flare in the corner, the mountain off to one side and the lake's swan boat out on it; the shop's people bunched up, not lined: the owner in
 * the middle laughing with the trip's sign, the two cooks behind, one's arm over the other's shoulder, the young server jumped up cheering, the
 * old stock keeper and the young waitress crouched in front (a peace sign), the cashier leant in with a wink, two peace signs; the camera's
 * date in the corner. `zh`: the sign in Chinese (員工旅遊), or Japanese (社員旅行). Item 1252: painted as the stock room's posters are: the
 * clouds in their light and shade, the mountain's slopes curving down to its foot, its snow in streaks down the gullies, the autumn woods
 * tree by tree, the mountain and the woods in the lake, the grass and the gravel; a print's film over it, in a mitred frame
 */
export function paintOuting(g: Ctx, W: number, H: number, zh: boolean) {
  g.save()
  g.setTransform(W / 640, 0, 0, H / 500, 0, 0)
  const r = frameAndMat(g, 640, 500, 26, 16)
  g.save()
  g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip()
  const rnd = seeded(2961)
  const X = (f: number) => r.x + r.w * f, Y = (f: number) => r.y + r.h * f
  // (the sky, warm toward the sun low on the left, its glow)
  const sky = g.createLinearGradient(r.x, r.y, X(1), Y(0.58))
  sky.addColorStop(0, '#e8e6d6'); sky.addColorStop(0.22, '#b8d2ec'); sky.addColorStop(1, '#6e9cd2')
  g.fillStyle = sky; g.fillRect(r.x, r.y, r.w, r.h * 0.62)
  const sun = g.createRadialGradient(X(0.05), Y(0.07), 0, X(0.05), Y(0.07), r.h * 0.4)
  sun.addColorStop(0, 'rgba(255,246,220,0.95)'); sun.addColorStop(0.3, 'rgba(255,228,176,0.42)'); sun.addColorStop(1, 'rgba(255,228,176,0)')
  g.fillStyle = sun; g.fillRect(r.x, r.y, r.w, r.h * 0.62)
  // (clouds: puffs in their shade, lit up and to the left over it, their feet flat; a few thin streaks high up)
  const cloud = (cx: number, cy: number, sc: number) => {
    const R = 12 * sc, puffs = [[-1.6, 0.25, 0.62], [-0.8, -0.1, 0.85], [0, -0.42, 1], [0.95, -0.2, 0.9], [1.8, 0.12, 0.7], [2.5, 0.3, 0.5]]
    g.save(); g.beginPath(); g.rect(cx - R * 3, cy - R * 3, R * 7, R * 3.55); g.clip()
    g.fillStyle = 'rgba(170,188,214,0.92)'
    for (const [px, py, pr] of puffs) { g.beginPath(); g.arc(cx + px * R, cy + py * R + R * 0.12, pr * R, 0, Math.PI * 2); g.fill() }
    g.fillStyle = 'rgba(255,251,244,0.96)'
    for (const [px, py, pr] of puffs) { g.beginPath(); g.arc(cx + px * R - R * 0.14, cy + py * R - R * 0.12, pr * R * 0.9, 0, Math.PI * 2); g.fill() }
    g.fillStyle = 'rgba(255,236,206,0.6)'
    for (const [px, py, pr] of puffs.slice(0, 3)) { g.beginPath(); g.arc(cx + px * R - R * 0.3, cy + py * R - R * 0.3, pr * R * 0.5, 0, Math.PI * 2); g.fill() }
    g.restore()
  }
  cloud(X(0.42), Y(0.13), 1.1); cloud(X(0.84), Y(0.08), 1.35); cloud(X(1.0), Y(0.25), 0.8); cloud(X(0.18), Y(0.3), 0.6)
  g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1.2
  for (const [a, b, l] of [[0.55, 0.04, 0.14], [0.62, 0.065, 0.1], [0.3, 0.05, 0.08]]) { g.beginPath(); g.moveTo(X(a), Y(b)); g.quadraticCurveTo(X(a + l / 2), Y(b) - 3, X(a + l), Y(b) + 1); g.stroke() }
  // (the mountain off to the right: its slopes curving down to its foot, lit warm on their left and blue in their shade, its notched top,
  // the snow in streaks down its gullies, a haze at its foot)
  const mx = X(0.64), base = Y(0.5), peak = Y(0.12), half = r.w * 0.06, left = X(0.16), right = X(1.12)
  const mountain = () => {
    g.beginPath(); g.moveTo(left, base)
    g.bezierCurveTo(left + (mx - half - left) * 0.55, base - (base - peak) * 0.22, mx - half - r.w * 0.05, peak + 8, mx - half, peak)
    g.lineTo(mx - half * 0.55, peak - 1.5); g.lineTo(mx - half * 0.25, peak + 1.8); g.lineTo(mx + half * 0.2, peak - 1.2); g.lineTo(mx + half * 0.6, peak + 1.2); g.lineTo(mx + half, peak)
    g.bezierCurveTo(mx + half + r.w * 0.05, peak + 8, right - (right - mx - half) * 0.55, base - (base - peak) * 0.22, right, base)
    g.closePath()
  }
  const mg = g.createLinearGradient(mx - r.w * 0.25, 0, mx + r.w * 0.22, 0)
  mg.addColorStop(0, '#8fa2c2'); mg.addColorStop(0.45, '#7189b2'); mg.addColorStop(0.55, '#55709a'); mg.addColorStop(1, '#4a6590')
  mountain(); g.fillStyle = mg; g.fill()
  g.save(); mountain(); g.clip()
  // (gullies down its slopes, darker on its shaded side)
  for (let k = 0; k < 11; k++) {
    const t = (k + 0.2 + rnd() * 0.6) / 11, sx = mx - half + t * half * 2, ex = left + (right - left) * (t * 1.1 - 0.05) + (rnd() - 0.5) * 30
    g.strokeStyle = t > 0.5 ? `rgba(40,58,92,${0.16 + rnd() * 0.12})` : `rgba(70,86,120,${0.1 + rnd() * 0.1})`; g.lineWidth = 0.6 + rnd() * 0.9
    g.beginPath(); g.moveTo(sx, peak + 4 + rnd() * 10); g.quadraticCurveTo(sx + (ex - sx) * (0.2 + rnd() * 0.2), peak + (base - peak) * 0.45, ex, base); g.stroke()
  }
  // (the snow: its foot ragged, long streaks down the gullies; white in the light, a pale blue in its shade)
  // (its foot ragged: shallower toward its sides, here and there a streak of it run down a gully)
  const snowLine: [number, number][] = []
  for (let k = 0, n = 44; k <= n; k++) {
    const t = k / n, sx = mx - r.w * 0.22 + t * r.w * 0.44, fall = Math.max(0.3, 1 - Math.abs(t - 0.5) * 1.25)
    let deep = (base - peak) * (0.2 + rnd() * 0.07) * fall
    if (rnd() < 0.3) deep += (base - peak) * (0.06 + rnd() * 0.16) * fall
    snowLine.push([sx, peak + deep])
  }
  g.beginPath(); g.moveTo(mx - r.w * 0.3, peak - 10); g.lineTo(mx + r.w * 0.3, peak - 10)
  for (let k = snowLine.length - 1; k >= 0; k--) g.lineTo(snowLine[k][0], snowLine[k][1])
  g.closePath()
  const sn = g.createLinearGradient(mx - half, 0, mx + r.w * 0.12, 0); sn.addColorStop(0, '#fffdf8'); sn.addColorStop(0.5, '#f2f0f0'); sn.addColorStop(1, '#c9d3e6')
  g.fillStyle = sn; g.fill()
  g.strokeStyle = 'rgba(150,166,200,0.5)'; g.lineWidth = 0.7
  for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9, sx = mx - half + t * half * 2; g.beginPath(); g.moveTo(sx, peak + 3); g.lineTo(sx + (t - 0.5) * r.w * 0.16, peak + (base - peak) * 0.3); g.stroke() }
  const hz = g.createLinearGradient(0, base, 0, peak + (base - peak) * 0.45); hz.addColorStop(0, 'rgba(214,226,238,0.75)'); hz.addColorStop(1, 'rgba(214,226,238,0)')
  g.fillStyle = hz; g.fillRect(r.x, peak, r.w, base - peak)
  g.restore()
  // (low hills in front of its foot, blue-green, lighter along their tops)
  g.fillStyle = '#5e7f86'
  g.beginPath(); g.moveTo(r.x, base + 2)
  for (let k = 0; k <= 12; k++) g.quadraticCurveTo(X((k - 0.5) / 12), base - 10 - (k % 3) * 4, X(k / 12), base - 4 + (k % 2) * 3)
  g.lineTo(X(1), base + 6); g.lineTo(r.x, base + 6); g.closePath(); g.fill()
  // (the far shore's woods in autumn, tree by tree: each crown in its shade, lit up and left; a few dark pines)
  const trees: [number, number, number, string][] = []
  for (let k = 0; k < 70; k++) trees.push([r.x - 6 + (k / 70) * (r.w + 12) + (rnd() - 0.5) * 6, base + 1 + rnd() * 4, 6 + rnd() * 6,
    ['#c8442c', '#de7a2c', '#e6b23c', '#b8582a', '#5c7a3a', '#d89a34'][Math.floor(rnd() * 6)]])
  trees.sort((a, b) => a[1] - b[1])
  for (const [tx, ty, tr, col] of trees) {
    if (col === '#5c7a3a' && rnd() < 0.5) {
      g.fillStyle = '#2f4a34'; g.beginPath(); g.moveTo(tx, ty - tr * 2.2); g.lineTo(tx + tr * 0.7, ty + 2); g.lineTo(tx - tr * 0.7, ty + 2); g.closePath(); g.fill()
      continue
    }
    g.fillStyle = tint(col, 0.7, 0.62, 0.66); g.beginPath(); g.arc(tx, ty, tr, Math.PI, 0); g.lineTo(tx + tr, ty + 3); g.lineTo(tx - tr, ty + 3); g.fill()
    g.fillStyle = col; g.beginPath(); g.arc(tx - tr * 0.22, ty - tr * 0.18, tr * 0.72, 0, Math.PI * 2); g.fill()
    g.fillStyle = shade(col, 0.3); g.beginPath(); g.arc(tx - tr * 0.38, ty - tr * 0.4, tr * 0.3, 0, Math.PI * 2); g.fill()
  }
  // (the lake: deeper blue toward its far shore; the mountain and the woods in it, broken by ripples; light on the water by the sun)
  const shore = base + 5, near = Y(0.71)
  const lake = g.createLinearGradient(0, shore, 0, near); lake.addColorStop(0, '#5a84b2'); lake.addColorStop(1, '#94b6d4')
  g.fillStyle = lake; g.fillRect(r.x, shore, r.w, near - shore)
  g.save(); g.beginPath(); g.rect(r.x, shore, r.w, near - shore); g.clip()
  g.globalAlpha = 0.4
  g.translate(0, shore * 2 - 4); g.scale(1, -1); mountain(); g.fillStyle = mg; g.fill()
  g.restore()
  g.save(); g.beginPath(); g.rect(r.x, shore, r.w, near - shore); g.clip()
  trees.forEach(([tx, , tr, col], k) => {
    if (k % 2) return
    const rg = g.createLinearGradient(0, shore, 0, shore + tr * 1.6); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)')
    g.globalAlpha = 0.22; g.fillStyle = rg; g.fillRect(tx - tr * 0.45, shore, tr * 0.9, tr * 1.6)
  })
  g.globalAlpha = 1
  for (let k = 0; k < 90; k++) {
    const ly = shore + 2 + Math.pow(rnd(), 1.4) * (near - shore - 2), lx = r.x + rnd() * r.w, ll = 6 + rnd() * 22
    g.strokeStyle = rnd() < 0.55 ? 'rgba(236,244,252,0.45)' : 'rgba(40,70,110,0.28)'; g.lineWidth = 0.8
    g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + ll, ly); g.stroke()
  }
  g.fillStyle = 'rgba(255,240,200,0.75)'
  for (let k = 0; k < 26; k++) { const lx = X(0.02 + rnd() * 0.3), ly = shore + 3 + rnd() * (near - shore - 6); g.fillRect(lx, ly, 3 + rnd() * 6, 0.9) }
  g.restore()
  {
    // (the swan boat: white, its wing folded, its neck up, a pink-orange beak, two in it under its canopy; its image under it)
    const bx = X(0.87), by = Y(0.605), bs = r.h * 0.03
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(bx, by + bs * 1.1, bs * 1.8, bs * 0.4, 0, 0, Math.PI * 2); g.fill()
    g.save(); g.lineJoin = 'round'
    g.fillStyle = '#2a2a3a'; for (const dx of [-0.25, 0.55]) { g.beginPath(); g.arc(bx + dx * bs, by - bs * 0.85, bs * 0.34, 0, Math.PI * 2); g.fill() }
    g.beginPath(); g.ellipse(bx + bs * 0.3, by - bs * 1.3, bs * 1.05, bs * 0.25, 0, Math.PI, 0); g.fillStyle = '#e86a7a'; g.fill()
    toon(g, () => g.ellipse(bx, by, bs * 1.7, bs * 0.75, 0, 0, Math.PI * 2), '#ffffff', '#c8d2de', -bs * 0.2, -bs * 0.15, 0.9)
    toon(g, () => spline(g, [[bx - bs * 0.6, by - bs * 0.3], [bx + bs * 0.4, by - bs * 0.55], [bx + bs * 1.2, by - bs * 0.2, 1], [bx + bs * 0.2, by + bs * 0.2]]), '#f4f6f8', '#c8d2de', -bs * 0.1, -bs * 0.1, 0.7)
    g.strokeStyle = '#ffffff'; g.lineWidth = bs * 0.42; g.lineCap = 'round'
    g.beginPath(); g.moveTo(bx - bs * 1.2, by - bs * 0.2); g.quadraticCurveTo(bx - bs * 1.95, by - bs * 1.4, bx - bs * 1.4, by - bs * 2.1); g.stroke()
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(bx - bs * 1.45, by - bs * 2.15, bs * 0.32, bs * 0.26, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#f08a5a'; g.beginPath(); g.moveTo(bx - bs * 1.65, by - bs * 2.22); g.lineTo(bx - bs * 2.1, by - bs * 2.02); g.lineTo(bx - bs * 1.62, by - bs * 1.98); g.closePath(); g.fill()
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(bx - bs * 1.5, by - bs * 2.2, bs * 0.06, 0, Math.PI * 2); g.fill()
    g.restore()
  }
  // (the near bank: grass, blade by blade along its top; the gravel path where they stand, its stones)
  const bank = Y(0.7)
  const gr = g.createLinearGradient(0, bank, 0, Y(0.84)); gr.addColorStop(0, '#a3b862'); gr.addColorStop(1, '#7e9a46')
  g.fillStyle = gr; g.fillRect(r.x, bank, r.w, r.h * 0.3)
  for (let k = 0; k < 260; k++) {
    const gx = r.x + rnd() * r.w, gy = bank + rnd() * r.h * 0.14, gl = 2 + rnd() * 4
    g.strokeStyle = rnd() < 0.5 ? 'rgba(60,84,30,0.55)' : 'rgba(210,226,140,0.5)'; g.lineWidth = 0.7
    g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + (rnd() - 0.5) * 2, gy - gl); g.stroke()
  }
  const path = Y(0.82)
  const pg = g.createLinearGradient(0, path, 0, r.y + r.h); pg.addColorStop(0, '#cfbe98'); pg.addColorStop(1, '#b8a47c')
  g.fillStyle = pg; g.beginPath(); g.moveTo(r.x, path + 4)
  for (let k = 0; k <= 16; k++) g.lineTo(X(k / 16), path + Math.sin(k * 1.9) * 2.5)
  g.lineTo(X(1), r.y + r.h); g.lineTo(r.x, r.y + r.h); g.closePath(); g.fill()
  for (let k = 0; k < 420; k++) {
    const sx = r.x + rnd() * r.w, sy = path + 3 + rnd() * (r.y + r.h - path)
    g.fillStyle = rnd() < 0.5 ? `rgba(110,92,64,${0.25 + rnd() * 0.3})` : `rgba(250,240,220,${0.3 + rnd() * 0.4})`
    g.beginPath(); g.ellipse(sx, sy, 0.8 + rnd() * 1.4, 0.6 + rnd() * 0.8, 0, 0, Math.PI * 2); g.fill()
  }
  // (fallen maple leaves on the path and the grass)
  for (let k = 0; k < 16; k++) {
    const lx = r.x + rnd() * r.w, ly = bank + r.h * (0.06 + rnd() * 0.22), ls = 2.2 + rnd() * 1.6
    g.save(); g.translate(lx, ly); g.rotate(rnd() * Math.PI * 2)
    g.fillStyle = ['#c8442c', '#e07a2a', '#d8a030'][k % 3]; g.beginPath()
    for (let p = 0; p < 10; p++) { const a = (p / 10) * Math.PI * 2, rr = p % 2 ? ls * 0.45 : ls; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) }
    g.closePath(); g.fill(); g.restore()
  }
  // (the people, bunched up: those behind first, then the front; the one with an arm over another's shoulder after that one)
  const foot = r.y + r.h * 0.965, s = r.h * 0.083
  const at = (fx: number) => r.x + r.w * fx
  const back: [number, number, Who][] = [
    [0.36, 0.98, { id: 'outing-chef', role: 'sous', look: { age: 'middle', female: false } as Look, face: 'grin', tilt: 0.06 }],
    [0.53, 1.0, { id: 'outing-chefF', role: 'chef', look: { age: 'young', female: true } as Look, face: 'laugh', tilt: -0.05, over: -1 }],
    [0.73, 0.95, { id: 'outing-server', role: 'server', look: { age: 'young', female: false } as Look, face: 'laugh', arms: 'cheer', lift: 0.9 }],
  ]
  for (const [fx, sc, w] of back) drawFolk(g, at(fx), foot - s * 1.05, s * sc, w)
  const front: [number, number, Who][] = [
    [0.15, 0.95, { id: 'outing-stock', role: 'stock', look: { age: 'old', female: false } as Look, crouch: true, peace: true, face: 'grin', tilt: 0.05 }],
    [0.45, 1.02, { id: 'outing-owner', role: 'owner', look: { age: 'middle', female: false } as Look, sign: zh ? '員工旅遊' : '社員旅行', face: 'laugh', tilt: -0.04 }],
    [0.63, 0.95, { id: 'outing-serverF', role: 'server', look: { age: 'young', female: true } as Look, crouch: true, arms: 'peace2', tilt: 0.08 }],
    [0.86, 0.98, { id: 'outing-cashier', role: 'cashier', look: { age: 'middle', female: true } as Look, face: 'wink', arms: 'hips', tilt: -0.13 }],
  ]
  for (const [fx, sc, w] of front) drawFolk(g, at(fx), foot, s * sc, w)
  // (the afternoon's light over all of it: warm from the left, the sun's flare in the corner, its ghosts across)
  const warm = g.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h)
  warm.addColorStop(0, 'rgba(255,196,120,0.16)'); warm.addColorStop(0.6, 'rgba(255,196,120,0)')
  g.fillStyle = warm; g.fillRect(r.x, r.y, r.w, r.h)
  g.globalCompositeOperation = 'screen'
  const fl = g.createRadialGradient(X(0.04), Y(0.06), 2, X(0.04), Y(0.06), r.h * 0.3)
  fl.addColorStop(0, 'rgba(255,248,224,0.95)'); fl.addColorStop(0.22, 'rgba(255,226,160,0.45)'); fl.addColorStop(1, 'rgba(255,226,160,0)')
  g.fillStyle = fl; g.fillRect(r.x, r.y, r.w, r.h)
  for (const [k, rr, a] of [[0.2, 0.05, 0.22], [0.31, 0.028, 0.3], [0.46, 0.07, 0.12]]) {
    const gx = X(0.04 + k), gy = Y(0.06 + k * 0.85)
    const gh = g.createRadialGradient(gx, gy, 0, gx, gy, r.h * rr); gh.addColorStop(0, `rgba(255,230,170,${a * 0.4})`); gh.addColorStop(0.8, `rgba(255,230,170,${a})`); gh.addColorStop(1, 'rgba(255,230,170,0)')
    g.fillStyle = gh; g.beginPath(); g.arc(gx, gy, r.h * rr, 0, Math.PI * 2); g.fill()
  }
  g.globalCompositeOperation = 'source-over'
  filmLook(g, r, "'26 10 12", 31)
  g.restore()
  g.restore()
}

/**
 * The corner by the way in where the shop's visitors have left their mark (item 295, the owner's, 2026-11-17: 「靠近玄關的門處牆壁會有些美食家
 * 的簽名及留言板+照片」), all made up. Every piece its own (item 402, the owner's 「物件要拆細、拆散 然後再group」). Laid out to a design (item 409,
 * the owner's 「玄關門口的塗鴉簽名牆太亂了，還是拿掉，至於簽名板可以留 但要用有設計感的方式編排」「簽名板太像了」, after item 406's collage:
 * everything taped up at its own slant, the plaster scribbled over all round it): a slim display ledge across the middle, the four Japanese
 * boards standing on it leaning back on the wall, tallest at the far end and stepping down toward the door; the two framed photographs
 * over it, each over the board under it, their tops and feet in line; the three Western ones (a black card, a polaroid, a wooden board) in a
 * column by the door on one line down, the board's top in line with the ledge's; the cork board with its notes under the shrine's shelf
 * (item 616; it was under the ledge, in its middle); nothing at a slant, the gaps alike. Seven boards no two alike (SIGN_PIECES). Every piece's picture on one canvas (WALL_SIGNS'
 * places on it), for the pieces that carry them
 * (DiningRoom's WallSigns, each piece movable on its own, all one group). Its millimetres a unit.
 */
type Rect = [number, number, number, number]
/** the wall signs' canvas over WALL_SIGNS.size (its pixels per place) */
export const SIGNS_PX = 2
export const WALL_SIGNS = {
  /** the cork board: its frame and its cork (its notes are pieces of their own); 60 by 33 (item 413, the owner's 「這有點看不懂，可以豐富一點」:
   * 42 by 30 held seven), in the canvas's free corner by the tanzaku */
  board: [64, 690, 600, 330] as Rect,
  photos: [[430, 0, 200, 150], [640, 0, 200, 150]] as Rect[],
  /** the notes on the cork board (CORK_NOTES' order), each its own picture, upright in its place (as cut: torn and curled edges see-through):
   * the yellow note and the pink one where they were, the rest where the board was */
  notes: [[0, 310, 100, 86], [105, 310, 90, 80], [276, 0, 96, 116], [0, 0, 132, 104], [140, 0, 128, 96], [0, 120, 128, 96], [136, 120, 112, 72],
    [252, 120, 92, 92], [346, 120, 72, 86], [0, 224, 100, 60], [108, 224, 230, 44],
    // (item 1206: five more, under the photographs: the cat on the doorstep, lost and found, the boss's motto, a fortune slip, wanted: a taster)
    [430, 160, 84, 100], [520, 160, 96, 70], [622, 160, 104, 64], [732, 160, 40, 110], [778, 160, 92, 72]] as Rect[],
  /** the seven signed pieces, SIGN_PIECES' order: the shikishi, the round one, the black card, the polaroid, the wooden board, the little
   * gold shikishi, the tanzaku */
  signs: [[0, 430, 220, 245], [225, 430, 180, 180], [410, 430, 170, 120], [585, 430, 92, 110], [682, 430, 190, 120], [877, 430, 136, 150],
    [0, 680, 56, 320]] as Rect[],
  /** swatches: the frames' and the ledge's dark wood, the cards' white edge, the shikishi's gold, the black card's edge, the wooden board's
   * hinoki; the pins' heads (red, blue, green, yellow), each with its shine; washi tapes (pink with dots, mint with stripes, yellow, blue
   * checks) */
  wood: [850, 0, 20, 20] as Rect, card: [875, 0, 20, 20] as Rect, gold: [900, 0, 20, 20] as Rect, black: [925, 0, 20, 20] as Rect,
  hinoki: [950, 0, 20, 20] as Rect,
  pins: [[850, 50, 36, 36], [890, 50, 36, 36], [930, 50, 36, 36], [970, 50, 36, 36]] as Rect[],
  tapes: [[850, 100, 60, 20], [915, 100, 60, 20], [850, 125, 60, 20], [915, 125, 60, 20]] as Rect[],
  size: [1024, 1024] as [number, number],
}
/** how a piece is held up: washi tape over its two top corners (`tape`), one strip over its top (`tape1`), or nothing seen (it hangs) */
export type Hold = 'tape' | 'tape1'
/** a piece on the wall: where its middle is (back from the wall's end at the door, up from the floor; metres), how thick, its slant (degrees,
 * + turning its top toward the door), how far over what's under it (layer: 3 mm each), its picture (its size: a millimetre a unit), its edges'
 * picture, how it's held and which tape; `lean`: it stands on the ledge (WALL_LEDGE) leaning back on the wall, its foot against the ledge's
 * lip (its `up` not its own then); `round`: a disc, its picture's square's circle */
// (`wall`, item 1112: its place along the wall is the wall's own, not drawn in toward the door with the rest (the cork board, under the
// shrine's shelf): dining/wallSigns' alongOf)
export type WallPiece = { id: string; label: string; back: number; up: number; t: number; tilt: number; layer: number
  rect: Rect; edge: Rect; hold?: Hold; tape?: number; lean?: boolean; round?: boolean; wall?: boolean
  /** (item 1206) its size on the wall (millimetres) where it's not its picture's: the picture drawn over it */
  size?: [number, number] }
/** the display ledge (item 409): a slim shelf of the frames' dark wood, `deep` out from the wall, `thick`, its lip along its front `lip`
 * thick and `lipUp` over its top; from `back0` to `back1` back, its top `up` */
// (item 792, the owner's 「薄一點」: its front 3 cm tall (the shelf 18 mm, the lip 12 mm over it) read as a heavy dark beam under the boards;
// the shelf 10 mm, the lip 7 mm thick and 8 mm over it: 1.8 cm)
export const WALL_LEDGE = { id: 'sign-ledge', label: '展示層架', back0: 0.52, back1: 1.24, up: 1.3, deep: 0.045, thick: 0.01, lip: 0.007, lipUp: 0.008 }
/** the design (item 409): on the ledge, 3.5 cm apart, the tanzaku (its top at 1.62), the shikishi (1.55), the round one (1.48) and the
 * little gold one (1.45); the photographs over the shikishi and the round one, centred on them, 1.585 to 1.735; the column by the door (its
 * middle 0.40 back) the black card (its foot on the photographs' line), the polaroid and the wooden board (its top on the ledge's line); the
 * cork board under the shrine's shelf, between its brackets, 1.035 to 1.365 (item 616). Clear of the light switches (back 1.20 to 1.41, up 1.05 to 1.19), the shrine's shelf
 * (back 1.27 on, up 1.46 on), the exit sign (back 0.42 to 0.82, up 1.8 on) and the doorway (0.26 back) */
export const WALL_PIECES: WallPiece[] = [
  // (item 616, the owner's 「留言板移駕到紅框區。」: under the shrine's shelf, its middle under the shrine's (back 1.98, its 1.48 to 2.49), its top
  // 10 cm under the shelf's foot (up 1.46): 0.30 clear of the light switches (1.41), well over the bench under it (0.38); it was under the
  // ledge, 0.88 back, 1.1 up)
  // (item 1206, the owner's 「留言板要大張一些，內容要豐富、趣味點」: 69 by 38, as big as it goes where he hung it (between the outing photo and the
  // signed board's ledge, over the light switches, under the exit sign: a couple of centimetres clear of each), its picture drawn over it)
  { id: 'sign-cork', label: '軟木留言板', back: 1.984, up: 1.2, t: 0.02, tilt: 0, layer: 0, rect: WALL_SIGNS.board, edge: WALL_SIGNS.wood, wall: true, size: [690, 380] },
  // (item 1314, the owner's 「這些都移動後，然後 Reset」 with his panel's numbers (object space: X along the wall, + toward the door; Y up):
  // the two photographs off the ledge to beyond its far end, one over the other (the opening's 1.9 cm under the celebrity's), the polaroid
  // beside them, the black card and the wooden board in the column by the door changed round (the board over, 2 cm between); they were the
  // photographs over the shikishi and the round one at 1.66, the column the black card 1.645, the polaroid 1.435, the board 1.24)
  { id: 'sign-photo0', label: '合照（名人來店）', back: 1.584, up: 1.233, t: 0.012, tilt: 0, layer: 0, rect: WALL_SIGNS.photos[0], edge: WALL_SIGNS.wood },
  { id: 'sign-photo1', label: '合照（開店紀念）', back: 1.584, up: 1.402, t: 0.012, tilt: 0, layer: 0, rect: WALL_SIGNS.photos[1], edge: WALL_SIGNS.wood },
  { id: 'sign-card1', label: '簽名色紙（黒川）', back: 1.027, up: 0, t: 0.004, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[0], edge: WALL_SIGNS.gold, lean: true },
  { id: 'sign-card2', label: '圓色紙（さくら）', back: 0.792, up: 0, t: 0.005, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[1], edge: WALL_SIGNS.gold, lean: true, round: true },
  { id: 'sign-card3', label: '黑卡金字（健與結衣）', back: 0.4, up: 1.37, t: 0.002, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[2], edge: WALL_SIGNS.black },
  { id: 'sign-card4', label: '拍立得（林小雨）', back: 1.412, up: 1.387, t: 0.002, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[3], edge: WALL_SIGNS.card },
  { id: 'sign-card5', label: '木牌（阿翔）', back: 0.393, up: 1.51, t: 0.008, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[4], edge: WALL_SIGNS.hinoki },
  { id: 'sign-card6', label: '金箔小色紙（美咲）', back: 0.599, up: 0, t: 0.003, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[5], edge: WALL_SIGNS.gold, lean: true },
  { id: 'sign-card7', label: '短冊（青嵐）', back: 1.2, up: 0, t: 0.002, tilt: 0, layer: 0, rect: WALL_SIGNS.signs[6], edge: WALL_SIGNS.gold, lean: true },
]
/**
 * (item 1112, the owner's 「玄關的簽名刊版調整一下」) How far along the wall from its end at the door the signed pieces reach, in their own
 * units (their ledge, the photographs, the boards and the column by the door; the cork board apart, under the shrine's shelf, whose stretch is
 * clear already): no picture's hung over that stretch (DiningRoom). Item 1096 drew the shrine's shelf ROOM_K the size and the stretch kept
 * clear round it narrower; a place by it came free, and the wave print hung over the photographs and the boards on the ledge
 */
/**
 * Item 1175 (the owner's 「留言版與簽名版，放大 1.15 然後 Reset」): the signed board (its ledge, the photographs, the cards: the editor's
 * grp-signboard) and the cork board with its notes (grp-corkboard) each drawn SIGNS_GROW times as big, every piece, gap, pin and tape with
 * them, as the editor's size on a group would (dining/wallSigns' WallSigns): the signed board about SIGNS_PIVOT, the middle of its height at
 * its end by the way in (its gap to the door's frame kept, it grows along the ledge away from the door: its top 20 cm under the frieze's
 * rail still, the exit sign's glow over its photographs' top edge a little more); the cork board about its own middle (under the shrine's
 * shelf, clear of the shelf's brackets either side, 17 cm under their feet)
 */
export const SIGNS_GROW = 1.15
const SIGNED = WALL_PIECES.filter((p) => !p.wall)
/** the point the signed board grows about: back from the wall's end as its nearest piece to the door (the wooden board's edge), up the
 * middle of its height (the board's foot to the photographs' tops) as the pieces stood for item 1175; item 1314 kept it there: worked out
 * from the pieces as the owner moved five of them by hand, it went with them (to 0.298 back, 1.389 up), and the whole board, grown about
 * it, stood 1 cm higher than he set it */
export const SIGNS_PIVOT = { back: 0.305, up: 1.4575 }
export const SIGNS_REACH = SIGNS_PIVOT.back + (Math.max(WALL_LEDGE.back1, ...SIGNED.map((p) => p.back + p.rect[2] / 2000)) - SIGNS_PIVOT.back) * SIGNS_GROW
/** the notes pinned on the cork board (item 402: each a piece of its own): about the board's middle (along it, + toward the door; up) (its
 * size its picture's place's, WALL_SIGNS.notes), its slant (radians, as the picture turns: + clockwise to the eye), its pins about its middle (along, up, which colour), the
 * yellow one's corner curling up off the board; `layer` how many papers' thickness over the cork (one lying a little over another).
 * Item 413 (the owner's 「這有點看不懂，可以豐富一點」, over the seven: a crude fish, a cake a box, a night photo a dark blur, the till slip cut
 * off at the frame, nothing saying what the board was): the board 60 by 33, its heading at the top (客人的話), eleven cards none over another's
 * words: three photographs plain to read (the grilled fish on its plate, a table of colleagues raising their beers, the shop at night, its
 * lantern lit), the guests' notes (thanks with the fish drawn properly, the boss is handsome, a birthday with its cake, a child's crayon
 * drawing of the boss with a fish, a note in English, the saba circled on a till slip) and a stamp card */
// (item 1206, the owner's 「內容要豐富、趣味點」: re-laid over the board grown to 69 by 38 (its cork ±0.321 by ±0.168 from its middle), five more
// among them: the stray cat sat on the doorstep (a regular, the guests say), lost and found, the boss's motto in the staff's hand, a guest's
// fortune slip (大吉) pinned up for luck, and a joke: wanted, a taster (cats only); a few lying a little over their neighbours, as on any
// board; the heading 留言板 now, the shop's notices on it too)
// (item 1215, the owner's 「不疊再一起」: laid again with none over another, each clear of its neighbours by half a centimetre or more and of
// the cork's edge, so the board's notes are each read whole)
export const CORK_NOTES = [
  { id: 'cork-thanks', label: '便利貼（黃）', dz: -0.132, dy: 0.068, rot: -0.05, pins: [[-0.039, 0.035, 0]], curl: true },
  { id: 'cork-boss', label: '便利貼（粉紅）', dz: -0.135, dy: -0.027, rot: 0.05, pins: [[0.035, 0.031, 1]] },
  { id: 'cork-fish', label: '烤魚的照片', dz: 0.027, dy: 0.048, rot: -0.035, pins: [[0, 0.05, 2]] },
  { id: 'cork-toast', label: '合照（乾杯）', dz: -0.258, dy: 0.116, rot: -0.04, pins: [[0, 0.044, 3]] },
  { id: 'cork-night', label: '店面夜景的照片', dz: 0.262, dy: 0.119, rot: 0.03, pins: [[-0.054, 0.04, 2], [0.054, 0.04, 0]] },
  { id: 'cork-crayon', label: '小朋友的畫', dz: -0.262, dy: -0.11, rot: 0.03, pins: [[-0.055, 0.04, 1], [0.055, 0.04, 3]] },
  { id: 'cork-english', label: '英文留言卡', dz: -0.02, dy: -0.06, rot: 0.03, pins: [[-0.047, 0.029, 1]], layer: 1 },
  { id: 'cork-bday', label: '牛皮紙卡片', dz: -0.13, dy: -0.125, rot: -0.04, pins: [[0.038, 0.04, 0]] },
  { id: 'cork-saba', label: '收銀小票', dz: 0.27, dy: -0.115, rot: 0.06, pins: [[-0.027, 0.036, 1]], layer: 1 },
  { id: 'cork-stamps', label: '集點卡', dz: -0.025, dy: -0.14, rot: -0.03, pins: [[-0.043, 0.023, 2]] },
  { id: 'cork-title', label: '留言板標題', dz: -0.04, dy: 0.143, rot: -0.015, pins: [] },
  { id: 'cork-cat', label: '門口野貓的照片', dz: 0.13, dy: 0.1, rot: 0.04, pins: [[0, 0.046, 3]] },
  { id: 'cork-lost', label: '失物招領', dz: 0.13, dy: 0.003, rot: -0.03, pins: [[-0.04, 0.03, 0], [0.04, 0.03, 2]] },
  { id: 'cork-motto', label: '老闆語錄', dz: -0.264, dy: 0.02, rot: 0.025, pins: [[0, 0.028, 1]] },
  { id: 'cork-omikuji', label: '大吉籤', dz: -0.053, dy: 0.04, rot: 0.07, pins: [[0, 0.048, 0]], layer: 1 },
  { id: 'cork-wanted', label: '徵人啟事（限貓）', dz: 0.255, dy: 0.015, rot: 0.035, pins: [[0.038, 0.03, 3]], layer: 2 },
] as { id: string; label: string; dz: number; dy: number; rot: number; pins: [number, number, number][]; curl?: boolean; layer?: number }[]
const BRUSH = '"LXGW WenKai TC", "Noto Serif TC", serif'
/** a little photograph's own frame and print, `draw` drawing what's in it into its print (item 1252: the frame's rails mitred and lit, the
 * mat's bevel) */
function snapshot(g: CanvasRenderingContext2D, [x, y, w, h]: number[], draw: (fr: { x: number; y: number; w: number; h: number }) => void) {
  g.save()
  g.translate(x, y)
  woodFrame(g, 0, 0, w, h, 6, '#2e1c10', x + y)
  const fr = bevelMat(g, 6, 6, w - 12, h - 12, 4)
  g.beginPath(); g.rect(fr.x, fr.y, fr.w, fr.h); g.clip()
  draw(fr)
  g.restore()
}
/** (item 1252) a shelf of bottles behind a counter, by night: sake's big bottles and shochu's, each its glass's colour, a label, a light down
 * its left; along (x0..x1) on the shelf at `y`, `h` the tallest */
function bottleShelf(g: Ctx, x0: number, x1: number, y: number, h: number, seed: number) {
  const rnd = seeded(seed)
  g.fillStyle = '#2a170c'; g.fillRect(x0, y, x1 - x0, h * 0.09)
  g.fillStyle = 'rgba(255,214,150,0.35)'; g.fillRect(x0, y, x1 - x0, h * 0.025)
  let bx = x0 + h * 0.18
  while (bx < x1 - h * 0.18) {
    const bh = h * (0.62 + rnd() * 0.38), bw = bh * (0.26 + rnd() * 0.08), col = ['#2f5a34', '#6a2a1e', '#d8c486', '#23324e', '#4a3420', '#e6e2d6'][Math.floor(rnd() * 6)]
    const neck = bw * 0.36
    const shape = () => {
      g.moveTo(bx - neck / 2, y - bh); g.lineTo(bx + neck / 2, y - bh); g.lineTo(bx + neck / 2, y - bh * 0.72)
      g.quadraticCurveTo(bx + bw / 2, y - bh * 0.66, bx + bw / 2, y - bh * 0.52); g.lineTo(bx + bw / 2, y); g.lineTo(bx - bw / 2, y); g.lineTo(bx - bw / 2, y - bh * 0.52)
      g.quadraticCurveTo(bx - bw / 2, y - bh * 0.66, bx - neck / 2, y - bh * 0.72); g.closePath()
    }
    toon(g, shape, col, tint(col, 0.55, 0.55, 0.6), -bw * 0.18, 0, 0)
    g.fillStyle = rnd() < 0.5 ? '#f2ead8' : '#e8d8b0'; g.fillRect(bx - bw * 0.36, y - bh * 0.42, bw * 0.72, bh * 0.24)
    g.fillStyle = 'rgba(30,20,12,0.7)'; g.fillRect(bx - bw * 0.06, y - bh * 0.4, bw * 0.12, bh * 0.2)
    g.fillStyle = 'rgba(255,240,214,0.55)'; g.fillRect(bx - bw * 0.36, y - bh * 0.5, bw * 0.1, bh * 0.48)
    bx += bw + h * (0.04 + rnd() * 0.05)
  }
}
/** (item 1252) a light's soft round blur in a photograph by night (out of focus behind the people) */
function bokeh(g: Ctx, x: number, y: number, r: number, col: string, a: number) {
  const b = g.createRadialGradient(x, y, 0, x, y, r)
  b.addColorStop(0, `rgba(${col},${a})`); b.addColorStop(0.7, `rgba(${col},${a * 0.8})`); b.addColorStop(1, `rgba(${col},0)`)
  g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
}
/** (item 1252) a red paper lantern (akachōchin) hung at (x, y), `r` its radius across: its ribs, its black caps, its glow, a word on it */
function redLantern(g: Ctx, x: number, y: number, r: number, word?: string) {
  const gl = g.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2); gl.addColorStop(0, 'rgba(255,130,70,0.55)'); gl.addColorStop(1, 'rgba(255,130,70,0)')
  g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 3.2, 0, Math.PI * 2); g.fill()
  const body = () => g.ellipse(x, y, r, r * 1.4, 0, 0, Math.PI * 2)
  g.save(); g.beginPath(); body(); g.clip()
  const lg = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r * 1.5); lg.addColorStop(0, '#ff9a64'); lg.addColorStop(0.6, '#e0382a'); lg.addColorStop(1, '#9a1c14')
  g.fillStyle = lg; g.fillRect(x - r, y - r * 1.4, r * 2, r * 2.8)
  g.strokeStyle = 'rgba(120,20,10,0.45)'; g.lineWidth = Math.max(0.4, r * 0.05)
  for (let k = -5; k <= 5; k++) { const yy = y + k * r * 0.25; const hw = r * Math.sqrt(Math.max(0, 1 - (k * 0.25 / 1.4) ** 2)); g.beginPath(); g.moveTo(x - hw, yy); g.quadraticCurveTo(x, yy + r * 0.08, x + hw, yy); g.stroke() }
  g.restore()
  g.fillStyle = '#16100c'; g.fillRect(x - r * 0.62, y - r * 1.5, r * 1.24, r * 0.26); g.fillRect(x - r * 0.62, y + r * 1.26, r * 1.24, r * 0.26)
  if (word) {
    g.fillStyle = '#1a100a'; g.font = `700 ${r * 1.1}px "LXGW WenKai TC", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(word, x, y + r * 0.05)
  }
}
export function paintWallSigns(g: CanvasRenderingContext2D, zh: boolean) {
  const [W, H] = WALL_SIGNS.size
  // (painted at twice its places' pixels (item 356: close to, it blurred): the canvas is WALL_SIGNS.size times SIGNS_PX)
  g.setTransform(SIGNS_PX, 0, 0, SIGNS_PX, 0, 0)
  g.clearRect(0, 0, W, H)
  g.fillStyle = '#3a2416'; g.fillRect(...WALL_SIGNS.wood)
  g.fillStyle = '#e4e2dc'; g.fillRect(...WALL_SIGNS.card)
  g.fillStyle = '#c9a24a'; g.fillRect(...WALL_SIGNS.gold)
  g.fillStyle = '#151518'; g.fillRect(...WALL_SIGNS.black)
  g.fillStyle = '#d9bf8f'; g.fillRect(...WALL_SIGNS.hinoki)
  // (a pushpin's head as the eye meets it: its colour, a shine up to the left, darker to its edge; laid over each pin's top)
  ;['#d23a2a', '#2a5ad2', '#2aa04a', '#e0a020'].forEach((col, k) => {
    const [x, y, w, h] = WALL_SIGNS.pins[k], cx = x + w / 2, cy = y + h / 2, r = w / 2
    const hg = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.06, cx, cy, r)
    hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.28, col); hg.addColorStop(1, shade(col, -0.45))
    g.fillStyle = hg; g.fillRect(x, y, w, h)
  })
  // (washi tape: the paper's colour and its pattern)
  const tape = ([x, y, w, h]: Rect, base: string, draw: (x: number, y: number, w: number, h: number) => void) => {
    g.fillStyle = base; g.fillRect(x, y, w, h)
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); draw(x, y, w, h); g.restore()
  }
  tape(WALL_SIGNS.tapes[0], '#f4bfcd', (x, y) => {
    g.fillStyle = '#fff2f6'
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + 3 + i * 7 + (j % 2) * 3.5, y + 4 + j * 6, 1.5, 0, Math.PI * 2); g.fill() }
  })
  tape(WALL_SIGNS.tapes[1], '#b8e2d0', (x, y, _w, h) => {
    g.fillStyle = '#e6f6ef'
    for (let i = -4; i < 14; i++) { g.beginPath(); g.moveTo(x + i * 6, y + h); g.lineTo(x + i * 6 + 3, y + h); g.lineTo(x + i * 6 + 3 + h, y); g.lineTo(x + i * 6 + h, y); g.fill() }
  })
  tape(WALL_SIGNS.tapes[2], '#f3dc84', (x, y, w, h) => { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y + h * 0.36, w, h * 0.28) })
  tape(WALL_SIGNS.tapes[3], '#b6cdee', (x, y, w, h) => {
    g.fillStyle = '#dce8f8'
    for (let i = 0; i < w; i += 5) for (let j = 0; j < h; j += 5) if ((i / 5 + j / 5) % 2 === 0) g.fillRect(x + i, y + j, 5, 5)
  })
  // (the cork board (item 356, the owner's 「不OK」 over it: flat coloured squares each with a line and a squiggle, dots for pins, a lighthouse
  // postcard that had nothing to do with the shop): its frame's wood eased at the edge, the cork's grains of every size and shade; what's
  // pinned on it is pieces of its own now (item 402), each casting its own shadow)
  {
    const [x, y, w, h] = WALL_SIGNS.board
    let r = 5
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647)
    // (the frame: dark wood, a lighter bevel inside, its grain)
    g.fillStyle = '#3e2615'; g.fillRect(x, y, w, h)
    g.strokeStyle = 'rgba(160,110,70,0.35)'; g.lineWidth = 1
    for (let k = 0; k < 24; k++) { const yy = y + 2 + k * 12.3; g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy - 2, x + w * 0.6, yy + 3, x + w, yy); g.stroke() }
    g.fillStyle = '#7a5232'; g.fillRect(x + 9, y + 9, w - 18, h - 18)
    g.fillStyle = '#2a180c'; g.fillRect(x + 11, y + 11, w - 22, h - 22)
    // (the cork: a warm ground, darker toward the frame, its grains, a few darker crumbs and pale chips; the holes of pins long gone)
    const cx0 = x + 12, cy0 = y + 12, cw = w - 24, ch = h - 24
    const cg = g.createRadialGradient(cx0 + cw / 2, cy0 + ch / 2, 20, cx0 + cw / 2, cy0 + ch / 2, cw * 0.7)
    cg.addColorStop(0, '#c99c66'); cg.addColorStop(1, '#a97c4a')
    g.fillStyle = cg; g.fillRect(cx0, cy0, cw, ch)
    const cols = ['138,90,48', '216,176,124', '168,116,66', '232,200,148', '110,70,38']
    for (let k = 0, n = Math.round((5200 * cw * ch) / (396 * 276)); k < n; k++) {
      const sz = rnd() < 0.82 ? 1 : rnd() < 0.8 ? 2 : 3
      g.fillStyle = `rgba(${cols[Math.floor(rnd() * cols.length)]},${0.35 + rnd() * 0.45})`
      g.fillRect(cx0 + rnd() * cw, cy0 + rnd() * ch, sz, sz * (0.7 + rnd() * 0.6))
    }
    g.fillStyle = 'rgba(60,36,16,0.55)'
    for (let k = 0; k < 22; k++) { g.beginPath(); g.arc(cx0 + 8 + rnd() * (cw - 16), cy0 + 8 + rnd() * (ch - 16), 0.9, 0, Math.PI * 2); g.fill() }
  }
  // (handwriting: a line of it, as big as fits, a touch uneven)
  const hand = (text: string, cx: number, cy: number, size: number, maxW: number, col = '#23284a') => {
    g.fillStyle = col
    g.font = `700 ${size}px ${BRUSH}`
    const fit = Math.min(1, maxW / Math.max(1, g.measureText(text).width))
    g.font = `700 ${Math.floor(size * fit)}px ${BRUSH}`
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText(text, cx, cy)
  }
  // (each note in the middle of its own place, upright: the piece carrying it is turned and pinned on the board in the room)
  const note = (k: number, draw: () => void) => {
    const [x, y, w, h] = WALL_SIGNS.notes[k]
    g.save(); g.translate(x + w / 2, y + h / 2); draw(); g.restore()
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'
  // (pen and crayon: a five-pointed star, a heart, a fish drawn in pen, a polaroid's white frame (its foot wider))
  const star = (cx: number, cy: number, r: number, col: string) => {
    g.fillStyle = col; g.beginPath()
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)) }
    g.closePath(); g.fill()
  }
  const heart = (cx: number, cy: number, r: number, col: string) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(cx, cy + r * 0.9)
    g.bezierCurveTo(cx - r * 1.6, cy - r * 0.2, cx - r * 0.7, cy - r * 1.4, cx, cy - r * 0.45)
    g.bezierCurveTo(cx + r * 0.7, cy - r * 1.4, cx + r * 1.6, cy - r * 0.2, cx, cy + r * 0.9)
    g.fill()
  }
  /** a fish in pen, its head to the left: `L` long; its body filled `fill`, grill marks on it if `grilled` */
  const penFish = (cx: number, cy: number, L: number, fill: string, grilled: boolean, ink = INK) => {
    const x0 = cx - L / 2, x1 = cx + L * 0.3, hh = L * 0.2
    g.lineWidth = Math.max(1.1, L * 0.045); g.lineJoin = 'round'; g.lineCap = 'round'
    g.beginPath(); g.moveTo(x0, cy)
    g.bezierCurveTo(x0 + L * 0.18, cy - hh * 1.25, x1 - L * 0.2, cy - hh * 1.1, x1, cy - hh * 0.25)
    g.lineTo(cx + L / 2, cy - hh * 0.95); g.lineTo(cx + L * 0.43, cy); g.lineTo(cx + L / 2, cy + hh * 0.95); g.lineTo(x1, cy + hh * 0.25)
    g.bezierCurveTo(x1 - L * 0.2, cy + hh * 1.1, x0 + L * 0.18, cy + hh * 1.2, x0, cy)
    g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.stroke()
    // (its dorsal fin, its gill, its eye)
    g.beginPath(); g.moveTo(cx - L * 0.08, cy - hh * 1.02); g.quadraticCurveTo(cx + L * 0.02, cy - hh * 1.6, cx + L * 0.14, cy - hh * 0.9); g.stroke()
    g.beginPath(); g.arc(x0 + L * 0.2, cy, hh * 0.75, -Math.PI * 0.4, Math.PI * 0.4); g.stroke()
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x0 + L * 0.1, cy - hh * 0.25, L * 0.05, 0, Math.PI * 2); g.fill(); g.stroke()
    g.fillStyle = ink; g.beginPath(); g.arc(x0 + L * 0.1, cy - hh * 0.25, L * 0.022, 0, Math.PI * 2); g.fill()
    if (grilled) {
      g.strokeStyle = 'rgba(70,30,10,0.75)'
      for (const k of [0, 1, 2]) { const x = cx - L * 0.05 + k * L * 0.12; g.beginPath(); g.moveTo(x - L * 0.04, cy - hh * 0.75); g.lineTo(x + L * 0.04, cy + hh * 0.75); g.stroke() }
    }
  }
  // (item 1252: paper as paper is: its colour lit a touch from the upper left and a touch darker toward its lower right, its fibres (fine
  // hairs of it, lighter and darker), its edge a little darker where it's been handled. `o.edge`: its outline when it isn't the rect (it's
  // cut out of its picture there); `o.under`: what's printed on it, the fibres over that too; `o.flecks`: a kraft paper's darker flecks)
  const paper = (x: number, y: number, w: number, h: number, base: string, seed: number, o: { edge?: () => void; under?: () => void; flecks?: number } = {}) => {
    const outline = () => { g.beginPath(); if (o.edge) o.edge(); else g.rect(x, y, w, h) }
    g.save()
    outline(); g.fillStyle = base; g.fill(); g.clip()
    o.under?.()
    const lg = g.createLinearGradient(x, y, x + w * 0.5, y + h)
    lg.addColorStop(0, 'rgba(255,255,255,0.3)'); lg.addColorStop(0.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(70,46,20,0.1)')
    g.fillStyle = lg; g.fillRect(x, y, w, h)
    const rnd = seeded(seed), n = Math.round((w * h) / 90)
    g.lineWidth = 0.3; g.lineCap = 'round'
    for (const col of ['rgba(255,255,255,0.45)', 'rgba(96,70,38,0.14)']) {
      g.strokeStyle = col; g.beginPath()
      for (let i = 0; i < n; i++) {
        const fx = x + rnd() * w, fy = y + rnd() * h, a = rnd() * Math.PI, l = 0.8 + rnd() * 2.6
        g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * l, fy + Math.sin(a) * l)
      }
      g.stroke()
    }
    if (o.flecks) {
      g.fillStyle = 'rgba(92,60,28,0.35)'
      for (let i = 0; i < o.flecks; i++) g.fillRect(x + rnd() * w, y + rnd() * h, 0.4 + rnd() * 0.8, 0.3 + rnd() * 0.5)
    }
    outline(); g.strokeStyle = 'rgba(96,64,30,0.18)'; g.lineWidth = 1.8; g.stroke()
    g.restore()
  }
  /** a polaroid's paper, its foot wider; returns its print's rect (its edge sunk a hair into the paper: a fine shade along its top and left) */
  const polaroid = (w: number, h: number, foot: number, seed = 5) => {
    paper(-w / 2, -h / 2, w, h, '#fbfaf6', seed)
    const f = { x: -w / 2 + 5, y: -h / 2 + 5, w: w - 10, h: h - 10 - foot }
    g.fillStyle = 'rgba(60,50,40,0.3)'; g.fillRect(f.x - 0.5, f.y - 0.5, f.w + 0.5, 0.5); g.fillRect(f.x - 0.5, f.y, 0.5, f.h)
    return f
  }
  // 1 (a yellow sticky note, its lower right corner curling up off the cork (the piece's corner itself turns up)): thanks, the fish drawn
  // properly in pen, five stars
  note(0, () => {
    // (item 1252: its paper, the glue's band along its top a touch deeper; the corner curled up: its back paler and duller, lit along the fold)
    paper(-48, -41, 96, 82, '#fbee94', 31, {
      edge: () => { g.moveTo(-48, -41); g.lineTo(48, -41); g.lineTo(48, 25); g.lineTo(32, 41); g.lineTo(-48, 41); g.closePath() },
      under: () => { g.fillStyle = 'rgba(214,180,40,0.12)'; g.fillRect(-48, -41, 96, 13) },
    })
    const cf = g.createLinearGradient(40, 33, 35, 28); cf.addColorStop(0, '#f6e9a0'); cf.addColorStop(1, '#d9c463')
    g.fillStyle = cf; g.beginPath(); g.moveTo(48, 25); g.lineTo(32, 41); g.lineTo(36, 27); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(120,96,20,0.35)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(48, 25); g.lineTo(36, 27); g.lineTo(32, 41); g.stroke()
    hand(zh ? '謝謝招待！' : 'ごちそうさま！', 0, -25, 19, 86)
    penFish(-4, 5, 46, '#f4b46c', true, '#23284a')
    for (let k = 0; k < 5; k++) star(-26 + k * 11, 29, 4.3, '#e0951a')
  })
  // 2 (a pink sticky note): the boss is handsome, from the next table, two hearts
  note(1, () => {
    paper(-43, -38, 86, 76, '#fcceda', 32, { under: () => { g.fillStyle = 'rgba(230,120,150,0.12)'; g.fillRect(-43, -38, 86, 12) } })
    hand(zh ? '老闆好帥！' : '大将かっこいい！', 0, -14, 20, 80)
    hand(zh ? '— 隔壁桌' : '— となりの席', 12, 12, 12, 58, '#7a3a50')
    heart(-26, 22, 6.5, '#e0506e'); heart(-14, 27, 4, '#ea7a92')
  })
  // 3 (a polaroid of the grilled fish: on a long plate on the dark wood, a lemon's wedge and grated daikon by it, steam over it. Item 1252:
  // the counter's boards in their grain, lit from the upper left; chopsticks on their rest; the plate glazed, a blue line round its rim, its
  // edge and its shadow on the wood; a leaf of haran under the fish; the fish (a mackerel grilled with salt) in its light and shade: its back
  // browned and darker, charred where the grill's bars were, its belly pale, the fat's shine along it, salt caked on its tail and fins, its eye
  // gone white; a pickled ginger shoot before its head, the daikon heaped with its drop of soy, a half slice of lemon; the steam soft)
  note(2, () => {
    const f = polaroid(96, 116, 22, 33)
    const px = g.getTransform().a
    g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip()
    const rnd = seeded(331)
    const tg = g.createLinearGradient(0, f.y, 0, f.y + f.h); tg.addColorStop(0, '#62402a'); tg.addColorStop(1, '#2c1a0e')
    g.fillStyle = tg; g.fillRect(f.x, f.y, f.w, f.h)
    for (let k = 0; k < 4; k++) {
      const y = f.y + 6 + k * 22
      g.fillStyle = 'rgba(12,6,2,0.55)'; g.fillRect(f.x, y, f.w, 0.8)
      g.fillStyle = 'rgba(255,214,170,0.1)'; g.fillRect(f.x, y + 0.8, f.w, 0.6)
    }
    g.lineWidth = 0.5
    for (let k = 0; k < 28; k++) {
      const y = f.y + rnd() * f.h
      g.strokeStyle = rnd() < 0.6 ? 'rgba(20,10,4,0.3)' : 'rgba(255,214,170,0.1)'
      g.beginPath(); g.moveTo(f.x, y); g.bezierCurveTo(f.x + f.w * 0.3, y + (rnd() - 0.5) * 3, f.x + f.w * 0.7, y + (rnd() - 0.5) * 3, f.x + f.w, y + (rnd() - 0.5) * 2); g.stroke()
    }
    const lt = g.createRadialGradient(f.x + f.w * 0.2, f.y + f.h * 0.1, 2, f.x + f.w * 0.2, f.y + f.h * 0.1, f.w)
    lt.addColorStop(0, 'rgba(255,200,130,0.3)'); lt.addColorStop(1, 'rgba(255,200,130,0)')
    g.fillStyle = lt; g.fillRect(f.x, f.y, f.w, f.h)
    // (the chopsticks on their rest, along the counter in front of the plate)
    g.save(); g.translate(0, 21); g.rotate(-0.05)
    toon(g, () => g.roundRect(-30, -3.2, 10, 3.6, 1.6), '#f4efe4', '#cfc6b4', -0.5, -0.6, 0.45)
    for (const dy of [-3.6, -1.6]) toon(g, () => { g.moveTo(-38, dy - 0.7); g.lineTo(38, dy - 0.35); g.lineTo(38, dy + 0.35); g.lineTo(-38, dy + 0.7); g.closePath() }, '#7a5236', '#4a2e1c', 0, -0.4, 0.35)
    g.restore()
    // (the long plate: its shadow on the wood, its edge, its glazed face, its well, a blue line round its rim, the glaze's shine)
    const P = { x: -37, y: -31, w: 74, h: 40 }
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 5 * px; g.shadowOffsetX = 1.5 * px; g.shadowOffsetY = 2.5 * px
    g.fillStyle = '#c9bfa9'; g.beginPath(); g.roundRect(P.x, P.y + 2.4, P.w, P.h, 6); g.fill(); g.restore()
    const pf = g.createLinearGradient(P.x, P.y, P.x + P.w * 0.4, P.y + P.h); pf.addColorStop(0, '#fdfaf3'); pf.addColorStop(1, '#e2d9c6')
    g.fillStyle = pf; g.beginPath(); g.roundRect(P.x, P.y, P.w, P.h, 6); g.fill()
    g.strokeStyle = 'rgba(110,94,70,0.28)'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(P.x + 4.5, P.y + 4.5, P.w - 9, P.h - 9, 4); g.stroke()
    g.strokeStyle = 'rgba(44,68,128,0.65)'; g.lineWidth = 0.7; g.beginPath(); g.roundRect(P.x + 1.8, P.y + 1.8, P.w - 3.6, P.h - 3.6, 4.8); g.stroke()
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 0.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(P.x + 7, P.y + 0.9); g.lineTo(P.x + P.w * 0.5, P.y + 0.9); g.stroke()
    // (the leaf under the fish, its tip out past the fish's back, its rib and veins)
    g.save(); g.translate(2, -14.5); g.rotate(-0.1)
    toon(g, () => spline(g, [[-33, 1.5, 1], [-18, -5.2], [4, -7.2], [24, -4.6], [33, -1.2, 1], [22, 2.8], [0, 5.2], [-20, 4.4]]), '#5e9e3e', '#2e6a26', -0.6, -1, 0.45, () => {
      g.strokeStyle = 'rgba(220,240,180,0.55)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-32, 1.2); g.quadraticCurveTo(0, -1.5, 32, -1.2); g.stroke()
      g.strokeStyle = 'rgba(20,60,20,0.3)'; g.lineWidth = 0.35; g.beginPath()
      for (let k = -4; k <= 4; k++) { const x = k * 6.5; g.moveTo(x, -0.8); g.lineTo(x + 4, -6); g.moveTo(x, -0.6); g.lineTo(x + 4, 4.6) }
      g.stroke()
    })
    g.restore()
    // (the fish, its head to the left: its dorsal fin and the finlets along its back behind it; its body in its light and shade)
    g.save(); g.translate(-2, -12)
    g.fillStyle = '#5a3a22'
    g.beginPath(); g.moveTo(-6, -7.9); g.lineTo(-3, -11); g.lineTo(2, -8); g.closePath(); g.fill()
    for (const x of [10, 13, 16, 19]) { const y = -6.6 + (x - 10) * 0.45; g.beginPath(); g.moveTo(x - 1, y); g.lineTo(x + 0.4, y - 1.8); g.lineTo(x + 1, y + 0.6); g.closePath(); g.fill() }
    const body = () => spline(g, [[-27, 0.5, 1], [-24.5, -3.8], [-19, -6.6], [-10, -8], [0, -7.8], [9, -6.4], [16, -4], [21.5, -2.2, 1], [28, -7.6, 1], [25.6, 0.2, 1],
      [28, 7.8, 1], [21.5, 2.4, 1], [16, 4.2], [8, 6.6], [-2, 7.6], [-12, 7.3], [-20, 5.2], [-25, 2.8]])
    toon(g, body, '#c99654', '#8a582a', -1.2, -1.6, 0.7, () => {
      // (its back darker, the mackerel's wavy bars faint under the browning; its belly pale)
      const bk = g.createLinearGradient(0, -8, 0, 0); bk.addColorStop(0, 'rgba(66,40,20,0.8)'); bk.addColorStop(1, 'rgba(66,40,20,0)')
      g.fillStyle = bk; g.fillRect(-28, -9, 58, 9)
      g.strokeStyle = 'rgba(36,22,10,0.45)'; g.lineWidth = 0.6; g.beginPath()
      for (let k = 0; k < 7; k++) { const x = -12 + k * 4.6; g.moveTo(x, -7.8); g.bezierCurveTo(x + 2, -6, x - 1.5, -4.5, x + 1, -2.8) }
      g.stroke()
      const bl = g.createLinearGradient(0, 1.5, 0, 7.6); bl.addColorStop(0, 'rgba(250,236,206,0)'); bl.addColorStop(1, 'rgba(250,236,206,0.9)')
      g.fillStyle = bl; g.fillRect(-28, 1.5, 50, 7)
      // (the grill's bars burnt across it, each with a lighter edge)
      for (const x of [-9, -1, 7, 14.5]) {
        g.strokeStyle = 'rgba(40,16,4,0.72)'; g.lineWidth = 2.1; g.beginPath(); g.moveTo(x - 2.6, -9); g.lineTo(x + 2.6, 9); g.stroke()
        g.strokeStyle = 'rgba(255,206,150,0.28)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x - 4, -9); g.lineTo(x + 1.2, 9); g.stroke()
      }
      // (blisters of the skin, crisp spots)
      for (let k = 0; k < 22; k++) {
        g.fillStyle = rnd() < 0.55 ? 'rgba(255,232,190,0.55)' : 'rgba(50,24,8,0.5)'
        g.beginPath(); g.arc(-18 + rnd() * 36, -6 + rnd() * 11, 0.3 + rnd() * 0.5, 0, Math.PI * 2); g.fill()
      }
      // (the fat's shine along its back)
      g.strokeStyle = 'rgba(255,246,222,0.6)'; g.lineWidth = 0.8; g.lineCap = 'round'
      g.beginPath(); g.moveTo(-17, -5.4); g.bezierCurveTo(-10, -6.8, -2, -6.9, 6, -5.6); g.stroke()
      // (salt caked on its tail)
      g.fillStyle = 'rgba(246,244,236,0.82)'; g.fillRect(22, -9, 8, 18)
      g.fillStyle = 'rgba(160,150,140,0.5)'; for (let k = 0; k < 14; k++) g.fillRect(22 + rnd() * 6, -7 + rnd() * 14, 0.5, 0.5)
      // (its head: the cheek a touch darker, the gill's edge)
      g.fillStyle = 'rgba(90,50,22,0.28)'; g.beginPath(); g.ellipse(-20.5, 1.5, 4.5, 3.5, 0, 0, Math.PI * 2); g.fill()
      g.strokeStyle = 'rgba(46,32,24,0.8)'; g.lineWidth = 0.55; g.beginPath(); g.moveTo(-16.6, -6.4); g.bezierCurveTo(-14.4, -2.6, -14.6, 2.8, -16.8, 6); g.stroke()
    })
    // (its pectoral fin, salted; its eye gone white, cooked; its mouth; salt scattered over it)
    toon(g, () => spline(g, [[-14.6, 1, 1], [-9.2, 3.2], [-7.6, 5.6, 1], [-11.2, 5.2], [-14.4, 3]]), '#e8c890', '#b88a50', -0.4, -0.5, 0.45, () => {
      g.strokeStyle = 'rgba(120,80,40,0.5)'; g.lineWidth = 0.3; g.beginPath()
      for (let k = 0; k < 4; k++) { g.moveTo(-14.2, 1.8 + k * 0.4); g.lineTo(-8.6 - k * 0.6, 3.6 + k * 0.6) }
      g.stroke()
      g.fillStyle = 'rgba(250,248,240,0.7)'; g.fillRect(-11, 3, 4, 3)
    })
    g.fillStyle = '#ece6da'; g.beginPath(); g.arc(-21.4, -1.6, 2.1, 0, Math.PI * 2); g.fill()
    g.strokeStyle = INK; g.lineWidth = 0.5; g.stroke()
    g.fillStyle = '#7a7068'; g.beginPath(); g.arc(-21.2, -1.4, 0.95, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-22, -2.3, 0.45, 0, Math.PI * 2); g.fill()
    g.strokeStyle = INK; g.lineWidth = 0.5; g.beginPath(); g.moveTo(-26.6, 1.2); g.quadraticCurveTo(-25, 1.9, -23.6, 1.6); g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.9)'
    for (let k = 0; k < 18; k++) { g.beginPath(); g.arc(-20 + rnd() * 44, -7 + rnd() * 12, 0.25 + rnd() * 0.3, 0, Math.PI * 2); g.fill() }
    g.restore()
    // (a pickled ginger shoot before its head: pale, pink at its foot)
    g.save(); g.translate(-25, 3.5); g.rotate(-0.28)
    toon(g, () => g.roundRect(-9, -0.8, 16, 1.6, 0.8), '#f4ead6', '#d8c8a8', 0, -0.4, 0.35)
    const gt = g.createLinearGradient(-9, 0, -3, 0); gt.addColorStop(0, '#e2587c'); gt.addColorStop(1, 'rgba(240,150,170,0)')
    g.fillStyle = gt; g.beginPath(); g.roundRect(-9, -0.8, 6, 1.6, 0.8); g.fill()
    g.restore()
    // (the grated daikon heaped, its drop of soy)
    toon(g, () => spline(g, [[8, 7], [7.6, 4], [10, 1.6], [13.6, 0.8], [17.2, 1.8], [19.4, 4.4], [19, 7], [13.5, 7.8]]), '#fbfaf3', '#d6d1c2', -0.6, -0.8, 0.45, () => {
      g.strokeStyle = 'rgba(150,150,140,0.45)'; g.lineWidth = 0.3; g.beginPath()
      for (let k = 0; k < 12; k++) { const x = 9 + rnd() * 9, y = 2 + rnd() * 5; g.moveTo(x, y); g.quadraticCurveTo(x + 0.6, y - 0.6, x + 1.2, y) }
      g.stroke()
    })
    g.fillStyle = '#5a2a0e'; g.beginPath(); g.ellipse(13.4, 2.6, 2.3, 1.1, -0.1, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,230,200,0.8)'; g.beginPath(); g.arc(12.7, 2.2, 0.4, 0, Math.PI * 2); g.fill()
    // (a half slice of lemon: its flesh in segments, its pith, its rind)
    const lx = 27, ly = 6
    const half = () => { g.beginPath(); g.ellipse(lx, ly, 6.6, 4.2, 0, Math.PI, Math.PI * 2); g.closePath() }
    half(); g.fillStyle = '#f7e27a'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#e8b818'; g.stroke()
    g.strokeStyle = 'rgba(255,252,236,0.9)'; g.lineWidth = 0.5; g.beginPath(); g.ellipse(lx, ly, 5.6, 3.4, 0, Math.PI, Math.PI * 2); g.stroke()
    g.strokeStyle = 'rgba(214,178,60,0.7)'; g.lineWidth = 0.35; g.beginPath()
    for (let k = 1; k < 6; k++) { const a = Math.PI + (k * Math.PI) / 6; g.moveTo(lx, ly); g.lineTo(lx + Math.cos(a) * 5.4, ly + Math.sin(a) * 3.3) }
    g.stroke()
    half(); g.strokeStyle = INK; g.lineWidth = 0.4; g.stroke()
    // (the steam: soft, in three wisps, fading as they rise)
    g.lineCap = 'round'
    for (const [x0, s] of [[-13, 1], [-1, -1], [11, 1]] as const) {
      const wisp = () => { g.beginPath(); g.moveTo(x0, -21); g.bezierCurveTo(x0 - 5 * s, -28, x0 + 5 * s, -34, x0 - s, -41); g.bezierCurveTo(x0 - 4 * s, -45, x0 + 2 * s, -48, x0, -52) }
      for (const [lw, a] of [[3.4, 0.07], [2, 0.12], [0.8, 0.22]] as const) { wisp(); g.lineWidth = lw; g.strokeStyle = `rgba(255,255,255,${a})`; g.stroke() }
    }
    g.restore()
    filmLook(g, f, '', 37)
    hand(zh ? '烤魚超讚！' : '焼き魚最高！', 0, 45, 15, 82)
  })
  // 4 (a polaroid of a table of colleagues, a warm night in the shop: three of them, two raising their beers, one making a peace sign. Item
  // 1252: the shop behind them out of focus (the red lantern lit, its glow, the bottles on their shelf, lights' blurs), the table's edge in
  // front of them, the mugs' glass catching the light)
  note(3, () => {
    const f = polaroid(132, 104, 22)
    g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip()
    const bg = g.createLinearGradient(0, f.y, 0, f.y + f.h); bg.addColorStop(0, '#7a4a2c'); bg.addColorStop(1, '#3a2214')
    g.fillStyle = bg; g.fillRect(f.x, f.y, f.w, f.h)
    bottleShelf(g, -18, f.x + f.w, f.y + 24, 20, 41)
    for (const [bx, by, br, a] of [[22, -40, 6, 0.35], [40, -30, 4, 0.3], [-2, -44, 5, 0.25], [52, -44, 7, 0.22]] as const) bokeh(g, bx, by, br, '255,214,150', a)
    redLantern(g, -44, -30, 6.5, zh ? '燒' : '焼')
    const who = [
      { x: -34, w: { id: 'cork-salaryman', role: 'server', look: { age: 'middle', female: false }, raise: -1, dress: { coat: '#2e3444', collar: '#f2f2f2', neck: '#b8323a' } } },
      { x: 0, w: { id: 'cork-ol', role: 'server', look: { age: 'young', female: true }, peace: true, dress: { coat: '#d89aa8', collar: '#f6f0f0', neck: '#b85a70' } } },
      { x: 34, w: { id: 'cork-junior', role: 'server', look: { age: 'middle', female: false }, raise: 1, dress: { coat: '#4a6a8a', collar: '#e8eef4', neck: '#2a3a5a' } } },
    ]
    const feet = f.y + f.h + 2
    for (const { x, w } of who) drawFolk(g, x, feet, 11.5, w as unknown as Who)
    // (the table's edge in front of them, its top lit)
    const tg = g.createLinearGradient(0, f.y + f.h - 8, 0, f.y + f.h); tg.addColorStop(0, '#9a6a40'); tg.addColorStop(0.2, '#6a4024'); tg.addColorStop(1, '#4a2a16')
    g.fillStyle = tg; g.fillRect(f.x, f.y + f.h - 8, f.w, 8)
    g.fillStyle = 'rgba(255,226,180,0.4)'; g.fillRect(f.x, f.y + f.h - 8, f.w, 1.2)
    // (their mugs of beer, raised: the glass, the beer gold in it, its head of foam over the rim, its handle, the light down its side)
    for (const { x, w } of who) {
      const W = w as unknown as Who
      if (!W.raise) continue
      const d = W.raise, [fx, fy] = raisedFist(x, feet, 11.5, W, d)
      const mx = fx + d * 5.5, my = fy - 3
      g.beginPath(); g.arc(mx - d * 5.5, my + 1, 3.2, d < 0 ? -1.3 : 1.85, d < 0 ? 1.3 : 4.45); g.lineWidth = 2.2; g.strokeStyle = '#e8e2d4'; g.stroke()
      toon(g, () => g.roundRect(mx - 5, my - 6, 10, 13, 1.2), '#f2b836', '#c8861c', -2, 0, 0.7)
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(mx - 3.8, my - 4.5, 1.4, 10)
      g.fillStyle = 'rgba(255,240,200,0.9)'; for (const [bx, by] of [[1, 2], [2.5, -1], [0, -3], [3, 4]]) { g.beginPath(); g.arc(mx + bx, my + by, 0.45, 0, Math.PI * 2); g.fill() }
      toon(g, () => { g.ellipse(mx, my - 6.5, 6, 2.8, 0, 0, Math.PI * 2); g.ellipse(mx - 2.5, my - 8, 2.6, 2, 0, 0, Math.PI * 2); g.ellipse(mx + 2.2, my - 8.3, 2.8, 2.2, 0, 0, Math.PI * 2) },
        '#fffaf0', '#e6dcc8', -0.8, -0.8, 0.6)
    }
    g.restore()
    filmLook(g, f, '', 43)
    hand(zh ? '同事聚餐 11/03' : '会社の飲み会 11/03', 0, 40, 13, 118)
  })
  // 5 (a print of the shop at night (item 413: it was a dark blur): the night sky and the moon, the front's dark wood under its eave, the
  // sliding door's two leaves lit warm from inside, the indigo noren over it, the red lantern by it lit, 燒 on it, its glow, the light
  // spilt on the street; written under it, the night it was taken. Item 1252: stars, the moon in its haze; the eave's tiles catching the
  // moon; the boards' grain; the lattice window lit low; a guest's shadow on the door's paper; the noren's three panels in their folds, the
  // shop's crest; the day's fish chalked on a stand-up board; the paving wet, the door's light and the lantern's long in it)
  note(4, () => {
    paper(-64, -48, 128, 96, '#fbfaf6', 34)
    const f = { x: -59, y: -43, w: 118, h: 70 }
    g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip()
    const rnd = seeded(441)
    // (the sky: deep blue, lighter down to the roofs; the stars; the moon in its haze, its seas)
    const sky = g.createLinearGradient(0, f.y, 0, -28); sky.addColorStop(0, '#070d24'); sky.addColorStop(1, '#2a3558')
    g.fillStyle = sky; g.fillRect(f.x, f.y, f.w, 16)
    for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(255,250,232,${0.3 + rnd() * 0.6})`; const s = rnd() < 0.85 ? 0.5 : 0.9; g.fillRect(f.x + rnd() * f.w, f.y + rnd() * 11, s, s) }
    const mh = g.createRadialGradient(44, -37, 2, 44, -37, 14); mh.addColorStop(0, 'rgba(255,244,210,0.55)'); mh.addColorStop(1, 'rgba(255,244,210,0)')
    g.fillStyle = mh; g.fillRect(f.x, f.y, f.w, 16)
    toon(g, () => g.arc(44, -37, 4, 0, Math.PI * 2), '#fbf3d8', '#d6caa6', -0.8, -0.8, 0)
    g.fillStyle = 'rgba(176,164,128,0.4)'
    for (const [mx, my, mr] of [[45.2, -38, 0.9], [42.8, -35.8, 0.65], [45, -35.4, 0.45]] as const) { g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill() }
    // (the roof's edge: its tiles in rows, their round ends along the eave catching the moon; dark under the eave)
    g.fillStyle = '#1c1e26'; g.beginPath(); g.moveTo(f.x, -24); g.lineTo(f.x, -31); g.lineTo(f.x + f.w, -32.5); g.lineTo(f.x + f.w, -24); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(150,160,190,0.25)'; g.lineWidth = 0.4; g.beginPath()
    for (let x = f.x + 2; x < f.x + f.w; x += 3.2) { g.moveTo(x, -31 - ((x - f.x) / f.w) * 1.5); g.lineTo(x, -26) }
    g.stroke()
    for (let x = f.x + 1.6; x < f.x + f.w; x += 3.2) {
      g.fillStyle = '#2a2d38'; g.beginPath(); g.arc(x, -25.6, 1.5, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(190,200,230,0.35)'; g.beginPath(); g.arc(x - 0.4, -26, 0.6, 0, Math.PI * 2); g.fill()
    }
    g.fillStyle = '#0a0806'; g.fillRect(f.x, -24.4, f.w, 2.4)
    // (the front: dark boards up and down, their grain)
    g.fillStyle = '#2c1c12'; g.fillRect(f.x, -22, f.w, 40)
    for (let x = f.x; x < f.x + f.w; x += 5) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,214,170,0.04)' : 'rgba(0,0,0,0.12)'; g.fillRect(x, -22, 5, 40)
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x, -22, 0.5, 40)
    }
    // (the lattice window along from the door, lit low)
    const wg = g.createLinearGradient(0, -12, 0, 6); wg.addColorStop(0, '#c88444'); wg.addColorStop(1, '#a8642c')
    g.fillStyle = wg; g.fillRect(-56, -12, 12, 18)
    g.fillStyle = '#1a0e08'; for (let x = -55.4; x < -44; x += 1.6) g.fillRect(x, -12, 0.6, 18)
    g.strokeStyle = '#120a06'; g.lineWidth = 1; g.strokeRect(-56, -12, 12, 18)
    // (the doorway: its frame, the two leaves lit from inside, a guest's shadow on their paper, the lattice, the wood along their foot)
    g.fillStyle = '#120a06'; g.fillRect(-17, -18, 40, 36)
    const dg = g.createLinearGradient(0, -16, 0, 10); dg.addColorStop(0, '#ffdc9c'); dg.addColorStop(1, '#ffb466')
    g.fillStyle = dg; g.fillRect(-15, -16, 36, 26)
    g.fillStyle = 'rgba(90,48,20,0.38)'
    g.beginPath(); g.arc(9, 1.6, 2.6, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(9, 8.6, 5.6, 4.4, 0, Math.PI, Math.PI * 2); g.fill()
    g.strokeStyle = '#3a2416'; g.lineWidth = 0.6; g.beginPath()
    for (let x = -12.5; x < 21; x += 2.6) { g.moveTo(x, -16); g.lineTo(x, 10) }
    g.stroke()
    g.lineWidth = 1; g.beginPath(); g.moveTo(-15, -4); g.lineTo(21, -4); g.stroke()
    g.fillStyle = '#4a2c1a'; g.fillRect(-15, 10, 36, 8)
    g.fillStyle = 'rgba(255,210,150,0.18)'; g.fillRect(-15, 10, 36, 0.7)
    g.fillStyle = '#1e120a'; g.fillRect(2.4, -16, 1.4, 34); g.fillRect(-15, -16, 1.2, 34); g.fillRect(19.8, -16, 1.2, 34)
    // (the noren: three panels of indigo hung from their pole, each in its folds, the shop's crest (火 in a ring) on the middle one)
    const nx = -16, nw = 38, pw = nw / 3
    for (let k = 0; k < 3; k++) {
      const x = nx + k * pw + (k ? 0.5 : 0), w = pw - (k < 2 ? 0.5 : 0) - (k ? 0.5 : 0), foot = -2 + (k === 1 ? 0.8 : 0)
      const fold = g.createLinearGradient(x, 0, x + w, 0)
      fold.addColorStop(0, '#34497c'); fold.addColorStop(0.3, '#2a3c68'); fold.addColorStop(0.5, '#1e2c52'); fold.addColorStop(0.72, '#2c3f6c'); fold.addColorStop(1, '#1c2a4c')
      g.fillStyle = fold; g.beginPath(); g.moveTo(x, -17); g.lineTo(x + w, -17); g.lineTo(x + w, foot); g.quadraticCurveTo(x + w / 2, foot + 1, x, foot - 0.3); g.closePath(); g.fill()
      g.strokeStyle = 'rgba(8,12,28,0.6)'; g.lineWidth = 0.4; g.stroke()
    }
    g.fillStyle = '#5a3a1e'; g.fillRect(nx - 3, -18.2, nw + 6, 1.6); g.fillStyle = 'rgba(255,220,170,0.35)'; g.fillRect(nx - 3, -18.2, nw + 6, 0.5)
    g.strokeStyle = '#f2ead8'; g.lineWidth = 0.8; g.beginPath(); g.arc(3, -9.5, 3.4, 0, Math.PI * 2); g.stroke()
    g.fillStyle = '#f2ead8'; g.font = `700 4.6px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('火', 3, -9.3)
    // (a stand-up board by the door, the day's fish chalked on it)
    g.fillStyle = '#5a3a22'; g.fillRect(33, 13, 1, 5); g.fillRect(40, 13, 1, 5)
    g.fillStyle = '#6a4428'; g.fillRect(31.5, -3, 11, 17)
    g.fillStyle = '#1e2a24'; g.fillRect(32.5, -2, 9, 15)
    g.fillStyle = 'rgba(240,238,226,0.9)'; g.font = `700 2.6px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('本日', 37, 0.4)
    g.font = `700 3.4px ${BRUSH}`
    ;[...'秋刀魚'].forEach((ch, i) => g.fillText(ch, 37, 4.4 + i * 3.6))
    // (the red lantern by the door, hung from the eave, lit)
    g.strokeStyle = '#0a0604'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-34, -22); g.lineTo(-34, -14); g.stroke()
    redLantern(g, -34, -5, 6.6, zh ? '燒' : '焼')
    // (the street: paving wet from the evening, the light spilt on it from the door, the door's leaves and the lantern long and soft in it)
    const st = g.createLinearGradient(0, 18, 0, f.y + f.h); st.addColorStop(0, '#2c2824'); st.addColorStop(1, '#151210')
    g.fillStyle = st; g.fillRect(f.x, 18, f.w, f.y + f.h - 18)
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.4; g.beginPath()
    for (const [y, o] of [[20.4, 0], [23.4, 4]] as const) { g.moveTo(f.x, y); g.lineTo(f.x + f.w, y); for (let x = f.x + o; x < f.x + f.w; x += 9) { g.moveTo(x, y); g.lineTo(x - 1, y + 3) } }
    g.stroke()
    const sp = g.createLinearGradient(0, 18, 0, f.y + f.h); sp.addColorStop(0, 'rgba(255,196,120,0.5)'); sp.addColorStop(1, 'rgba(255,196,120,0)')
    g.fillStyle = sp; g.beginPath(); g.moveTo(-15, 18); g.lineTo(21, 18); g.lineTo(30, f.y + f.h); g.lineTo(-24, f.y + f.h); g.closePath(); g.fill()
    for (const [x, w, col, a] of [[-6, 4, '255,214,150', 0.45], [12, 4, '255,214,150', 0.45], [-34, 3, '255,110,70', 0.3]] as const) {
      g.save(); g.translate(x, 18); g.scale(w, f.y + f.h - 18)
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1); rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(1, `rgba(${col},0)`)
      g.fillStyle = rg; g.fillRect(-1, 0, 2, 1)
      g.restore()
    }
    g.restore()
    filmLook(g, f, "'26 09 28", 45)
    hand(zh ? '秋夜' : '秋の夜', 0, 38, 13, 60)
  })
  // 6 (a child's crayon drawing: the sun, the boss in his headband holding up a big fish, the grass; written in crayon, wobbly)
  note(5, () => {
    paper(-64, -48, 128, 96, '#fffdf4', 35)
    let r = 23
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647)
    // (a crayon's stroke: the same line laid down three times a little apart, half there each time)
    const crayon = (col: string, w: number, path: () => void, fill = false) => {
      g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'
      for (let k = 0; k < 3; k++) {
        g.globalAlpha = fill ? 0.35 : 0.55
        g.translate((rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2)
        g.beginPath(); path(); if (fill) g.fill(); else g.stroke()
      }
      g.restore()
    }
    // (the sun and its rays)
    crayon('#f2b51a', 2.4, () => g.arc(-46, -30, 9, 0, Math.PI * 2), true)
    crayon('#f29a1a', 1.6, () => { for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; g.moveTo(-46 + 12 * Math.cos(a), -30 + 12 * Math.sin(a)); g.lineTo(-46 + 17 * Math.cos(a), -30 + 17 * Math.sin(a)) } })
    // (the grass)
    crayon('#4aa040', 2.4, () => { g.moveTo(-60, 40); for (let x = -60; x <= 60; x += 6) g.lineTo(x, 38 + (Math.round(x / 6) % 2 ? -3 : 1)) })
    // (the boss: his round face, his white headband, his white coat, his arms up holding the fish)
    crayon('#f1c79a', 1.5, () => g.arc(22, -10, 11, 0, Math.PI * 2), true)
    crayon('#3a2a20', 1.4, () => g.arc(22, -10, 11, 0, Math.PI * 2))
    crayon('#d83a2a', 2.6, () => { g.moveTo(11.5, -15); g.lineTo(32.5, -15) })
    crayon('#3a2a20', 1.5, () => { g.moveTo(18, -9); g.lineTo(18.5, -8); g.moveTo(26, -9); g.lineTo(26.5, -8); g.moveTo(18, -4); g.quadraticCurveTo(22, 0, 26, -4) })
    crayon('#9ab4d8', 1.5, () => { g.moveTo(12, 2); g.lineTo(32, 2); g.lineTo(36, 34); g.lineTo(8, 34); g.closePath() }, true)
    crayon('#3a2a20', 1.4, () => { g.moveTo(12, 2); g.lineTo(32, 2); g.lineTo(36, 34); g.lineTo(8, 34); g.closePath() })
    crayon('#3a2a20', 1.6, () => { g.moveTo(10, 8); g.lineTo(-4, -4); g.moveTo(34, 8); g.lineTo(44, -6) })
    // (the big fish he holds up, smiling)
    crayon('#f07a2a', 1.8, () => { g.ellipse(-16, -8, 15, 8, -0.15, 0, Math.PI * 2); g.moveTo(-30, -6); g.lineTo(-38, -13); g.lineTo(-38, 1); g.closePath() }, true)
    crayon('#b84a10', 1.4, () => { g.ellipse(-16, -8, 15, 8, -0.15, 0, Math.PI * 2) })
    crayon('#3a2a20', 1.6, () => { g.moveTo(-6, -11); g.lineTo(-5.5, -10.5); g.moveTo(-9, -5); g.quadraticCurveTo(-6, -2, -3, -5) })
    // (written in red crayon, wobbly; her name and age)
    g.save(); g.rotate(-0.06); hand(zh ? '老闆加油！' : 'たいしょう がんばって！', -12, 24, 15, 76, '#d23a2a'); g.restore()
    hand(zh ? '小晴 5歲' : 'はるな 5さい', 44, 42, 9, 34, '#3a5ac8')
  })
  // 7 (a pale blue card in English)
  note(6, () => {
    paper(-56, -36, 112, 72, '#dde9f6', 36)
    g.strokeStyle = '#8aa6cc'; g.lineWidth = 1; g.strokeRect(-52, -32, 104, 64)
    hand('Best grilled fish', 0, -15, 15, 98, '#1e3a6a')
    hand('in town!', 0, 3, 15, 98, '#1e3a6a')
    hand('— Tom, London', 16, 22, 10.5, 70, '#3a4a6a')
    // (a fish's bones drawn by it)
    g.strokeStyle = '#3a4a6a'; g.lineWidth = 1.1; g.lineCap = 'round'
    g.beginPath(); g.moveTo(-46, 22); g.lineTo(-24, 22); g.stroke()
    for (let k = 0; k < 4; k++) { const x = -42 + k * 5; g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 2, 22); g.lineTo(x, 26); g.stroke() }
    g.beginPath(); g.moveTo(-24, 22); g.lineTo(-19, 18); g.lineTo(-19, 26); g.closePath(); g.stroke()
    g.beginPath(); g.arc(-48, 22, 2.6, 0, Math.PI * 2); g.stroke()
  })
  // 8 (a kraft card for a birthday: the cake in two tiers, cream dripping, strawberries, three candles lit; who and when. Item 1252: the
  // kraft's flecks; the cake round, in its light and shade: each tier's top an ellipse, its side shaded round, its cream run down the side in
  // drips, a ribbon round the lower one tied in a bow, cream piped round its rim, the strawberries glossy with their seeds, the candles
  // striped, their flames lit and glowing; confetti either side)
  note(7, () => {
    paper(-46, -46, 92, 92, '#d6b88a', 37, { flecks: 170 })
    const rnd = seeded(771)
    const conf = ['#e0506e', '#f2b51a', '#4a9ad8', '#5ab06a', '#b070d0']
    for (let k = 0; k < 60; k++) {
      const a = rnd() * Math.PI * 2, d = 32 + rnd() * 10, x = Math.cos(a) * d * 1.08, y = Math.sin(a) * d * 0.62 - 2, turn = rnd() * Math.PI
      if (Math.abs(x) < 33 || Math.abs(x) > 43 || y < -25 || y > 26) continue
      g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = conf[k % conf.length]
      if (k % 3) g.fillRect(-1.4, -0.6, 2.8, 1.2); else { g.beginPath(); g.arc(0, 0, 0.9, 0, Math.PI * 2); g.fill() }
      g.restore()
    }
    hand(zh ? '生日快樂' : 'お誕生日おめでとう', 0, -33, 17, 84, '#5a2a18')
    // (a tier: its side from its top's ellipse (at cy, rx by ry) down h, shaded round; its cream over its top, run down the front in drips)
    const tier = (cy: number, rx: number, ry: number, h: number, drips: number) => {
      const side = () => { g.moveTo(-rx, cy); g.lineTo(-rx, cy + h); g.ellipse(0, cy + h, rx, ry, 0, Math.PI, 0, true); g.lineTo(rx, cy); g.ellipse(0, cy, rx, ry, 0, 0, Math.PI, false); g.closePath() }
      toon(g, side, '#fbf1e2', '#dcc8ac', -rx * 0.22, 0, 0.6, () => {
        const sh = g.createLinearGradient(-rx, 0, rx, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.22, 'rgba(255,255,255,0.55)'); sh.addColorStop(0.4, 'rgba(255,255,255,0)')
        g.fillStyle = sh; g.fillRect(-rx, cy, rx * 2, h + ry)
      })
      const pts: SP[] = []
      for (let i = 0; i <= drips * 2; i++) {
        const a = (i / (drips * 2)) * Math.PI
        pts.push([rx * 1.02 * Math.cos(a), cy + ry * 1.02 * Math.sin(a) + (i % 2 ? 1.6 + rnd() * h * 0.28 : 0.6)])
      }
      toon(g, () => { spline(g, pts, false); g.ellipse(0, cy, rx * 1.02, ry * 1.02, 0, Math.PI, Math.PI * 2, false); g.closePath() }, '#fffbf4', '#e8dcca', -0.8, -1, 0.55)
    }
    // (the plate under it, its gold line, its shadow on the card)
    g.fillStyle = 'rgba(80,46,18,0.3)'; g.beginPath(); g.ellipse(1.4, 21, 32, 4.2, 0, 0, Math.PI * 2); g.fill()
    toon(g, () => g.ellipse(0, 19.6, 32, 4.6, 0, 0, Math.PI * 2), '#fbf8f0', '#d4ccbc', -1.4, -1, 0.6)
    g.strokeStyle = 'rgba(200,170,90,0.8)'; g.lineWidth = 0.5; g.beginPath(); g.ellipse(0, 19.6, 29.5, 3.9, 0, 0, Math.PI * 2); g.stroke()
    // (the lower tier, its ribbon and bow; the upper tier; cream piped round the lower one's rim)
    tier(3.6, 24, 4.4, 15, 7)
    toon(g, () => { g.moveTo(-24, 13.6); g.ellipse(0, 13.6, 24, 4.4, 0, Math.PI, 0, true); g.lineTo(24, 16.6); g.ellipse(0, 16.6, 24, 4.4, 0, 0, Math.PI, false); g.closePath() },
      '#f08aa4', '#c05a74', -5, 0, 0.45)
    for (const s of [-1, 1]) toon(g, () => g.ellipse(s * 2.6, 19.4, 2.6, 1.6, s * 0.35, 0, Math.PI * 2), '#f08aa4', '#c05a74', -0.4, -0.5, 0.45)
    toon(g, () => g.ellipse(0, 19.7, 1.1, 1.3, 0, 0, Math.PI * 2), '#f6a0b8', '#c05a74', -0.3, -0.3, 0.45)
    tier(-9.4, 15, 2.8, 13, 5)
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + (0.84 * i) / 6), x = 24 * 0.9 * Math.cos(a), y = 3.6 + 4.4 * 0.9 * Math.sin(a) - 0.7
      toon(g, () => g.arc(x, y, 1.7, 0, Math.PI * 2), '#fffdf8', '#e6d8c4', -0.5, -0.6, 0.4)
      g.strokeStyle = 'rgba(190,170,140,0.7)'; g.lineWidth = 0.3; g.beginPath(); g.arc(x, y, 0.95, 0.4, 4.6); g.stroke()
    }
    // (three candles at the back of the top, striped, their wicks, their flames and their glow)
    const candles = [[-5.5, '#6a9ae0'], [0.5, '#e87a9a'], [6.5, '#e8b830']] as const, base = -10.8, top = base - 7.5
    for (const [x] of candles) {
      const gl = g.createRadialGradient(x, top - 3, 0.5, x, top - 3, 7); gl.addColorStop(0, 'rgba(255,214,120,0.6)'); gl.addColorStop(1, 'rgba(255,214,120,0)')
      g.fillStyle = gl; g.beginPath(); g.arc(x, top - 3, 7, 0, Math.PI * 2); g.fill()
    }
    for (const [x, col] of candles) {
      toon(g, () => g.rect(x - 0.9, top, 1.8, 7.5), '#f6f8fc', '#c8d0e0', -0.5, 0, 0.4, () => {
        g.strokeStyle = col; g.lineWidth = 0.7; g.beginPath()
        for (let k = -1; k < 5; k++) { g.moveTo(x - 1, top + k * 1.8); g.lineTo(x + 1, top + k * 1.8 - 1.2) }
        g.stroke()
      })
      g.strokeStyle = '#2a1a10'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(x, top); g.lineTo(x, top - 1); g.stroke()
      g.fillStyle = '#ffa828'; g.beginPath(); spline(g, [[x, top - 5.2], [x + 1.2, top - 2.2], [x, top - 0.6], [x - 1.2, top - 2.2]]); g.fill()
      g.fillStyle = '#fff4b0'; g.beginPath(); spline(g, [[x, top - 3.6], [x + 0.6, top - 1.8], [x, top - 1], [x - 0.6, top - 1.8]]); g.fill()
    }
    // (strawberries at the front of the top: glossy, their seeds)
    for (const [x, y] of [[-9, -8], [0.2, -7.4], [9.4, -8]] as const) {
      const p = () => spline(g, [[x, y - 5.1], [x + 2.3, y - 3.2], [x + 2.75, y - 0.95], [x + 1.9, y + 0.66], [x, y + 1.05], [x - 1.9, y + 0.66], [x - 2.75, y - 0.95], [x - 2.3, y - 3.2]])
      toon(g, p, '#e8343e', '#a01822', -0.7, -0.8, 0.5, () => {
        g.fillStyle = '#f8d860'
        for (const [dx, dy] of [[-1.1, -2.5], [0.6, -3.2], [1.3, -1.3], [-0.4, -0.8], [-1.7, -0.6], [0.4, 0.2], [1.5, 0.2], [-0.6, -1.9]] as const) { g.beginPath(); g.ellipse(x + dx, y + dy, 0.21, 0.3, 0, 0, Math.PI * 2); g.fill() }
        g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(x - 1, y - 2.7, 0.48, 0.95, -0.4, 0, Math.PI * 2); g.fill()
      })
    }
    hand(zh ? '小翔 6歲' : 'しょう 6さい', 0, 31, 11, 60, '#5a2a18')
    hand('2026.10', 0, 41, 8.5, 40, '#7a4a28')
  })
  // 9 (a till slip, its foot torn zigzag: the saba circled, a must)
  note(8, () => {
    paper(-34, -41, 68, 81, '#fbf9f2', 38, { edge: () => {
      g.moveTo(-34, -41); g.lineTo(34, -41); g.lineTo(34, 35)
      for (let i = 0; i <= 8; i++) g.lineTo(34 - i * 8.5, 35 + (i % 2 ? 5 : 0))
      g.closePath()
    } })
    hand(zh ? '收據' : 'レシート', 0, -32, 9, 40, '#555555')
    g.strokeStyle = 'rgba(60,60,60,0.35)'; g.setLineDash([3, 3]); g.lineWidth = 1
    g.beginPath(); g.moveTo(-28, -24); g.lineTo(28, -24); g.stroke(); g.setLineDash([])
    hand(zh ? '鹽烤鯖魚' : '鯖の塩焼き', 0, -10, 14, 58, '#2a2a2a')
    hand('NT$ 280', 0, 4, 10, 50, '#444444')
    g.strokeStyle = '#c0281c'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, -4, 31, 16, 0.04, 0, Math.PI * 2); g.stroke()
    hand(zh ? '必點！' : '必食！', 0, 24, 17, 56, '#c0281c')
  })
  // 10 (a stamp card: ten places, seven stamped with a red fish; ten get a grilled rice ball)
  note(9, () => {
    paper(-50, -30, 100, 60, '#fffaf0', 39)
    g.strokeStyle = '#c0382a'; g.lineWidth = 1.4; g.strokeRect(-47, -27, 94, 54)
    hand(zh ? '集點卡' : 'スタンプカード', 0, -19, 11, 70, '#c0382a')
    for (let k = 0; k < 10; k++) {
      const x = -32 + (k % 5) * 16, y = -4 + Math.floor(k / 5) * 14
      g.strokeStyle = 'rgba(192,56,42,0.55)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.stroke()
      if (k < 7) {
        g.fillStyle = 'rgba(200,40,30,0.85)'; g.beginPath(); g.arc(x, y, 5.2, 0, Math.PI * 2); g.fill()
        g.fillStyle = '#fff6ee'; g.beginPath(); g.ellipse(x - 0.8, y, 3, 1.6, 0, 0, Math.PI * 2); g.fill()
        g.beginPath(); g.moveTo(x + 1.8, y); g.lineTo(x + 3.6, y - 1.6); g.lineTo(x + 3.6, y + 1.6); g.closePath(); g.fill()
      }
    }
    hand(zh ? '集滿 10 點送烤飯糰' : '10個で焼きおにぎり', 0, 22, 8.5, 90, '#8a2a20')
  })
  // 11 (the board's heading: a strip of cream paper taped up across its top, written large; two hearts)
  note(10, () => {
    paper(-113, -20, 226, 40, '#fbf3df', 40)
    // (washi tape over its two ends)
    g.save(); g.translate(-104, -14); g.rotate(-0.5); g.fillStyle = 'rgba(244,191,205,0.92)'; g.fillRect(-12, -5, 24, 10)
    g.fillStyle = '#fff2f6'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-9 + i * 6, 0, 1.4, 0, Math.PI * 2); g.fill() }
    g.restore()
    g.save(); g.translate(104, -14); g.rotate(0.5); g.fillStyle = 'rgba(184,226,208,0.92)'; g.fillRect(-12, -5, 24, 10); g.restore()
    hand(zh ? '留言板' : '伝言板', 0, 1, 26, 150, '#5a2a18')
    heart(-88, 2, 7, '#e0506e'); heart(88, 2, 7, '#e0506e')
  })
  // 12 (item 1206: a polaroid of the stray cat sat on the doorstep by night, the noren's foot and the door's warm light behind it; a regular,
  // the guest who took it says. Item 1252: the cat drawn as the posters' people are, in its light and shade: a calico (white, its patches
  // orange and black), sat with its front legs straight and its tail round its feet, the door's light round its ears and back from behind,
  // its eyes shining back in the flash, its whiskers; the door's lattice, the noren's folds, the doorstep's stone; the little plate it was
  // fed on beside it, the fish's bones left on it)
  note(11, () => {
    const f = polaroid(84, 100, 20, 41)
    g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip()
    const rnd = seeded(1121)
    // (behind: the dark of the front; the door lit warm, its lattice and its rail; the noren's indigo foot over it, the crest's foot)
    g.fillStyle = '#1c1410'; g.fillRect(f.x, f.y, f.w, f.h)
    const sy = f.y + f.h * 0.66
    const dg = g.createLinearGradient(0, f.y, 0, sy); dg.addColorStop(0, '#ffd290'); dg.addColorStop(1, '#f0a258')
    g.fillStyle = dg; g.fillRect(f.x + 8, f.y, f.w - 16, sy - f.y)
    g.strokeStyle = '#3a2416'; g.lineWidth = 0.8; g.beginPath()
    for (let x = f.x + 11; x < f.x + f.w - 8; x += 3.4) { g.moveTo(x, f.y); g.lineTo(x, sy) }
    g.stroke()
    g.lineWidth = 1.2; g.beginPath(); g.moveTo(f.x + 8, f.y + f.h * 0.4); g.lineTo(f.x + f.w - 8, f.y + f.h * 0.4); g.stroke()
    g.fillStyle = '#1e120a'; g.fillRect(f.x + 6.5, f.y, 1.6, sy - f.y); g.fillRect(f.x + f.w - 8.1, f.y, 1.6, sy - f.y); g.fillRect(-0.7, f.y, 1.4, sy - f.y)
    const pw = (f.w - 8) / 3
    for (let k = 0; k < 3; k++) {
      const x = f.x + 4 + k * pw + (k ? 0.4 : 0), w = pw - 0.8, foot = f.y + 15 + (k === 1 ? 1 : 0)
      const fold = g.createLinearGradient(x, 0, x + w, 0)
      fold.addColorStop(0, '#34497c'); fold.addColorStop(0.35, '#26385f'); fold.addColorStop(0.55, '#1c2a4e'); fold.addColorStop(1, '#2c3f6c')
      g.fillStyle = fold; g.beginPath(); g.moveTo(x, f.y); g.lineTo(x + w, f.y); g.lineTo(x + w, foot); g.quadraticCurveTo(x + w / 2, foot + 1.2, x, foot - 0.4); g.closePath(); g.fill()
    }
    g.strokeStyle = '#f2ead8'; g.lineWidth = 0.8; g.beginPath(); g.arc(0, f.y + 8, 3.6, 0, Math.PI * 2); g.stroke()
    g.fillStyle = '#f2ead8'; g.font = `700 4.6px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('火', 0, f.y + 8.2)
    // (the doorstep: granite, its grains, the door's light along its top)
    const sg = g.createLinearGradient(0, sy, 0, f.y + f.h); sg.addColorStop(0, '#9a9084'); sg.addColorStop(1, '#5e564c')
    g.fillStyle = sg; g.fillRect(f.x, sy, f.w, f.y + f.h - sy)
    for (let k = 0; k < 90; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(30,26,22,0.35)' : 'rgba(240,236,226,0.35)'; g.fillRect(f.x + rnd() * f.w, sy + rnd() * (f.y + f.h - sy), 0.5, 0.5) }
    const spill = g.createLinearGradient(0, sy, 0, sy + 8); spill.addColorStop(0, 'rgba(255,200,130,0.5)'); spill.addColorStop(1, 'rgba(255,200,130,0)')
    g.fillStyle = spill; g.fillRect(f.x + 8, sy, f.w - 16, 8)
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(f.x, sy, f.w, 0.6)
    // (the little plate it was fed on, the fish's bones left on it)
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(-23.4, 20.4, 9, 2.8, 0, 0, Math.PI * 2); g.fill()
    toon(g, () => g.ellipse(-24, 19.4, 9, 2.8, 0, 0, Math.PI * 2), '#f6f2ea', '#cfc8ba', -0.5, -0.6, 0.45)
    g.strokeStyle = 'rgba(44,68,128,0.6)'; g.lineWidth = 0.4; g.beginPath(); g.ellipse(-24, 19.4, 7.6, 2.2, 0, 0, Math.PI * 2); g.stroke()
    g.strokeStyle = '#a8987e'; g.lineWidth = 0.55; g.beginPath(); g.moveTo(-29, 19.2); g.lineTo(-19.5, 19.2); g.stroke()
    g.lineWidth = 0.35; g.beginPath()
    for (let k = 0; k < 6; k++) { const x = -27.5 + k * 1.4; g.moveTo(x, 17.8); g.lineTo(x + 0.5, 19.2); g.lineTo(x, 20.6) }
    g.stroke()
    g.fillStyle = '#a8987e'; g.beginPath(); g.moveTo(-19.6, 19.2); g.lineTo(-18, 18); g.lineTo(-18, 20.4); g.closePath(); g.fill()
    g.beginPath(); g.ellipse(-29.8, 19.2, 1.4, 1.05, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#2a2420'; g.beginPath(); g.arc(-30.2, 18.9, 0.3, 0, Math.PI * 2); g.fill()
    // (the cat: a calico sat facing the lens; its shadow on the step)
    const cx = 4, by = 19, hx = 3.4, hy = -9.4
    const WHITE = '#f8f4ec', WHITE_D = '#cfc4b4', GINGER = '#e0954a', GINGER_D = '#a85e24', BLACK = '#2c2622', BLACK_D = '#141010'
    // (the door's light from behind round a part's top edge: its outline stroked warm inside it, fading down)
    const rim = (path: () => void, top: number, depth: number) => {
      const rg = g.createLinearGradient(0, top, 0, top + depth); rg.addColorStop(0, 'rgba(255,200,120,0.95)'); rg.addColorStop(1, 'rgba(255,200,120,0)')
      g.beginPath(); path(); g.lineWidth = 2.2; g.strokeStyle = rg; g.stroke()
    }
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(cx + 2, by + 1.2, 16, 2.8, 0, 0, Math.PI * 2); g.fill()
    // (its body: white, an orange patch over its left flank, a black one over its right shoulder and hip, a few strokes of its fur)
    const bodyP: SP[] = [[cx - 4.5, by - 24], [cx - 9.5, by - 18], [cx - 12.6, by - 9], [cx - 13, by - 3], [cx - 10, by + 0.6], [cx, by + 1.2], [cx + 10, by + 0.6],
      [cx + 13, by - 3], [cx + 12.6, by - 9], [cx + 9.5, by - 18], [cx + 4.5, by - 24]]
    const bodyPath = () => spline(g, bodyP)
    toon(g, bodyPath, WHITE, WHITE_D, -1.4, -1.2, 0.6, () => {
      toon(g, () => spline(g, [[cx - 14, by - 15], [cx - 7, by - 17], [cx - 5, by - 9], [cx - 9, by - 2], [cx - 14, by - 3]]), GINGER, GINGER_D, -1.2, -1, 0)
      toon(g, () => spline(g, [[cx + 6, by - 22], [cx + 14, by - 16], [cx + 14, by - 4], [cx + 8, by - 6], [cx + 7, by - 13]]), BLACK, BLACK_D, -1.2, -1, 0)
      g.strokeStyle = 'rgba(120,100,80,0.35)'; g.lineWidth = 0.35; g.beginPath()
      for (let k = 0; k < 10; k++) { const x = cx - 8 + rnd() * 16, y = by - 18 + rnd() * 14; g.moveTo(x, y); g.lineTo(x + (x - cx) * 0.08, y + 1.6) }
      g.stroke()
      rim(bodyPath, by - 24, 10)
    })
    // (its front legs straight down, white, its paws with their toes)
    for (const s of [-1, 1]) {
      toon(g, () => spline(g, [[cx + s * 2, by - 13], [cx + s * 6.4, by - 12], [cx + s * 6.6, by - 3], [cx + s * 6.8, by + 0.2], [cx + s * 4.2, by + 1], [cx + s * 1.6, by + 0.2], [cx + s * 1.4, by - 4]]),
        WHITE, WHITE_D, -0.9, -0.8, 0.55)
      g.strokeStyle = 'rgba(46,32,24,0.6)'; g.lineWidth = 0.35; g.beginPath()
      for (const t of [-0.8, 0.8]) { g.moveTo(cx + s * 4.2 + t, by + 0.9); g.lineTo(cx + s * 4.2 + t, by - 0.6) }
      g.stroke()
    }
    // (its ears, the left orange and the right black, pink inside, lit along their tops from behind)
    for (const s of [-1, 1]) {
      const ear = () => spline(g, [[hx + s * 7.8, hy - 4.6, 1], [hx + s * 8.6, hy - 12.8], [hx + s * 7.6, hy - 14.4], [hx + s * 6.4, hy - 13.2], [hx + s * 1.8, hy - 8.2, 1]])
      toon(g, ear, s < 0 ? GINGER : BLACK, s < 0 ? GINGER_D : BLACK_D, -0.8, -0.8, 0.55, () => {
        g.fillStyle = '#e89aa0'; g.beginPath(); spline(g, [[hx + s * 6.6, hy - 6, 1], [hx + s * 7.3, hy - 11.6], [hx + s * 3.6, hy - 8.4, 1]]); g.fill()
        rim(ear, hy - 14.4, 6)
      })
    }
    // (its head: wide at the cheeks, a tuft at each; white, orange over its left ear and eye, black over its right)
    const headP = ([[-9.8, 1.4], [-10.6, 3, 1], [-9.2, 4.4], [-8.4, 5.6, 1], [-7.4, 6], [-5, 7.4], [0, 8.2], [5, 7.4], [7.4, 6], [8.4, 5.6, 1], [9.2, 4.4], [10.6, 3, 1],
      [9.8, 1.4], [9.2, -2.8], [7, -6.4], [3.5, -7.8], [0, -8], [-3.5, -7.8], [-7, -6.4], [-9.2, -2.8]] as number[][]).map(([x, y, c]) => (c ? [hx + x, hy + y, c] : [hx + x, hy + y]) as SP)
    const headPath = () => spline(g, headP)
    toon(g, headPath, WHITE, WHITE_D, -1.2, -1.2, 0.6, () => {
      toon(g, () => spline(g, [[hx - 11, hy - 9], [hx - 1.5, hy - 9], [hx - 0.6, hy - 4.6], [hx - 2.6, hy - 1.2], [hx - 4.6, hy + 1.6], [hx - 11, hy + 1]]), GINGER, GINGER_D, -1, -1, 0)
      toon(g, () => spline(g, [[hx + 1.2, hy - 9], [hx + 11, hy - 9], [hx + 11, hy - 1.5], [hx + 6.6, hy - 2.6], [hx + 3.6, hy - 4.2], [hx + 1.6, hy - 5.6]]), BLACK, BLACK_D, -1, -1, 0)
      rim(headPath, hy - 8, 6)
    })
    // (its eyes: amber, their pupils wide in the dark and shining back green in the flash, the flash's glint)
    for (const s of [-1, 1]) {
      const ex = hx + s * 3.7, ey = hy - 0.4
      const eye = () => { g.beginPath(); g.ellipse(ex, ey, 2.3, 2.1, 0, 0, Math.PI * 2) }
      const ir = g.createRadialGradient(ex - 0.5, ey - 0.6, 0.2, ex, ey, 2.3); ir.addColorStop(0, '#f2dc6a'); ir.addColorStop(1, '#a8862a')
      eye(); g.fillStyle = ir; g.fill()
      const pg = g.createRadialGradient(ex, ey, 0, ex, ey, 1.55); pg.addColorStop(0, 'rgba(214,255,150,1)'); pg.addColorStop(0.55, 'rgba(110,200,90,0.95)'); pg.addColorStop(1, 'rgba(20,60,30,1)')
      g.fillStyle = pg; g.beginPath(); g.ellipse(ex, ey, 1.25, 1.55, 0, 0, Math.PI * 2); g.fill()
      eye(); g.strokeStyle = INK; g.lineWidth = 0.5; g.stroke()
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex - 0.8, ey - 0.8, 0.45, 0, Math.PI * 2); g.fill()
    }
    // (its nose, its mouth, its whiskers)
    g.fillStyle = '#e88a96'; g.beginPath(); g.moveTo(hx - 1.2, hy + 2.6); g.lineTo(hx + 1.2, hy + 2.6); g.lineTo(hx, hy + 3.8); g.closePath(); g.fill()
    g.strokeStyle = INK; g.lineWidth = 0.4; g.beginPath()
    g.moveTo(hx, hy + 3.8); g.lineTo(hx, hy + 4.6); g.moveTo(hx - 1.8, hy + 4.8); g.quadraticCurveTo(hx - 0.9, hy + 5.6, hx, hy + 4.6); g.quadraticCurveTo(hx + 0.9, hy + 5.6, hx + 1.8, hy + 4.8)
    g.stroke()
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 0.3; g.beginPath()
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.moveTo(hx + s * 2.6, hy + 3.8 + k * 0.6); g.quadraticCurveTo(hx + s * 8, hy + 3 + k * 1.2, hx + s * 13, hy + 3.4 + k * 2) }
    g.stroke()
    // (its tail from behind its right hip round the front of its feet, black, its tip orange, curled up)
    toon(g, () => spline(g, limbPath([[cx + 11, by - 4, 4.2], [cx + 13.5, by - 0.6, 4], [cx + 6, by + 1.4, 3.6], [cx - 6, by + 1.2, 3.2], [cx - 11.5, by - 1.4, 2.8], [cx - 12, by - 5, 2.4]])),
      BLACK, BLACK_D, -0.6, -0.8, 0.55, () => { g.fillStyle = GINGER; g.fillRect(cx - 15, by - 8, 6.4, 12) })
    g.restore()
    filmLook(g, f, '', 59)
    hand(zh ? '常客（貓）' : '常連さん（猫）', 0, 40, 13, 74)
  })
  // 13 (item 1206: lost and found: a white sheet, its heading in red, what's been left: a black folding umbrella (drawn), a left glove. Item
  // 1252: each thing drawn by its line, in its light and shade: the umbrella furled, its folds, its strap and snap, the ferrule, its hooked
  // handle of wood; the glove knitted red, its cuff ribbed cream; a dotted rule over the counter's note)
  note(12, () => {
    paper(-48, -35, 96, 70, '#fbfbf7', 42, { under: () => {
      const rb = g.createLinearGradient(0, -35, 0, -19); rb.addColorStop(0, '#d63c32'); rb.addColorStop(1, '#b42820')
      g.fillStyle = rb; g.fillRect(-48, -35, 96, 16)
      g.strokeStyle = 'rgba(150,140,130,0.45)'; g.lineWidth = 0.4; g.setLineDash([1.6, 1.4])
      g.beginPath(); g.moveTo(-44, 19.5); g.lineTo(44, 19.5); g.stroke(); g.setLineDash([])
    } })
    hand(zh ? '失物招領' : '落とし物', 0, -27, 12, 84, '#fff6ee')
    // (the umbrella, furled, lying across)
    g.save(); g.translate(-27, -7)
    g.lineCap = 'round'
    g.strokeStyle = '#6a4024'; g.lineWidth = 2.2
    g.beginPath(); g.moveTo(-11, 0); g.lineTo(-15.5, 0); g.arc(-15.5, 3, 3, -Math.PI / 2, Math.PI / 2, true); g.lineTo(-14, 6); g.stroke()
    g.strokeStyle = 'rgba(214,166,116,0.6)'; g.lineWidth = 0.6
    g.beginPath(); g.moveTo(-11, -0.6); g.lineTo(-15.5, -0.6); g.arc(-15.5, 3, 3.6, -Math.PI / 2, -Math.PI * 0.9, true); g.stroke()
    g.fillStyle = '#9aa0a8'; g.fillRect(-11.4, -1.3, 1.4, 2.6)
    toon(g, () => spline(g, [[-10, -1.6, 1], [-4, -3.4], [4, -3.6], [11, -2], [15, -0.4, 1], [11, 1.6], [4, 3], [-4, 3], [-10, 1.6, 1]]), '#40404a', '#1c1c22', -0.6, -0.8, 0.5, () => {
      g.lineWidth = 0.5
      g.strokeStyle = 'rgba(255,255,255,0.14)'; g.beginPath()
      for (const [y0, y1] of [[-2.4, -0.8], [-0.6, 0.2], [1.4, 0.8]] as const) { g.moveTo(-10, y0); g.quadraticCurveTo(2, y0 - 0.4, 14, y1) }
      g.stroke()
      g.strokeStyle = 'rgba(0,0,0,0.45)'; g.beginPath()
      for (const [y0, y1] of [[-1.4, -0.4], [0.6, 0.4]] as const) { g.moveTo(-10, y0); g.quadraticCurveTo(2, y0 + 0.3, 14, y1) }
      g.stroke()
    })
    toon(g, () => g.roundRect(-1.4, -4, 2.8, 8, 0.8), '#2a2a32', '#16161a', -0.4, 0, 0.4)
    g.fillStyle = '#c8ccd4'; g.beginPath(); g.arc(0, 0.4, 0.8, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#8a9098'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(15, -0.4); g.lineTo(18.5, -0.4); g.stroke()
    g.restore()
    // (its two lines alike in size: as big as the longer one fits)
    const items = zh ? ['黑色折疊傘', '左手手套一隻'] : ['黒い折りたたみ傘', '左手の手袋 片方']
    g.font = `700 10px ${BRUSH}`
    const itemSize = Math.min(10, (10 * 50) / Math.max(...items.map((t) => g.measureText(t).width)))
    hand(items[0], 22, -7, itemSize, 60, '#2a2a2a')
    // (the glove: a left one, knitted red, its thumb out to the right, its cuff ribbed cream)
    g.save(); g.translate(-27, 10.5); g.rotate(-0.12)
    toon(g, () => spline(g, [[-4.6, 4.2, 1], [-5, -1], [-4.8, -5.6], [-4, -6.8], [-3.1, -6], [-2.9, -2.6, 1], [-2.6, -7.8], [-1.7, -8.8], [-0.8, -7.9],
      [-0.6, -2.8, 1], [-0.2, -8.4], [0.8, -9.2], [1.7, -8.2], [1.6, -2.6, 1], [2.1, -7.2], [3, -7.8], [3.8, -6.8], [3.9, -1.8], [4.6, -0.8, 1],
      [6.8, -3.4], [8, -3.2], [7.6, -1.6], [5.4, 1.4], [4.6, 4.2, 1]]), '#d0343c', '#8c1c24', -0.6, -0.7, 0.5, () => {
      g.strokeStyle = 'rgba(80,10,16,0.35)'; g.lineWidth = 0.3; g.beginPath()
      for (let y = -8.4; y < 4; y += 1.2) for (let x = -4.6; x < 8; x += 1.2) { g.moveTo(x, y); g.lineTo(x + 0.4, y + 0.6); g.lineTo(x + 0.8, y) }
      g.stroke()
    })
    toon(g, () => g.roundRect(-5, 3.6, 10, 4, 0.6), '#f2ece0', '#cfc6b4', -0.4, -0.4, 0.5, () => {
      g.strokeStyle = 'rgba(150,130,110,0.6)'; g.lineWidth = 0.3; g.beginPath()
      for (let x = -4.2; x < 5; x += 1) { g.moveTo(x, 3.6); g.lineTo(x, 7.6) }
      g.stroke()
    })
    g.restore()
    hand(items[1], 22, 10, itemSize, 60, '#2a2a2a')
    hand(zh ? '請洽櫃檯' : 'レジまでどうぞ', 0, 27, 9, 80, '#8a2a20')
  })
  // 14 (item 1206: the boss's motto, written up by the staff on a lined memo, the shop's red seal under it)
  note(13, () => {
    paper(-52, -32, 104, 64, '#eef6e4', 43)
    g.strokeStyle = 'rgba(90,140,90,0.35)'; g.lineWidth = 0.8
    for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-50, -18 + k * 9); g.lineTo(50, -18 + k * 9); g.stroke() }
    hand(zh ? '老闆語錄' : '大将の名言', -10, -23, 10, 60, '#2a5a3a')
    hand(zh ? '「魚只翻一次！」' : '「魚は一度しか返すな！」', 0, -2, 13, 96, '#1e2a4a')
    hand(zh ? '— 員工一同' : '— スタッフ一同', 12, 18, 9, 56, '#3a4a6a')
    // (the shop's seal: 火 in a red square, pressed a little crooked)
    g.save(); g.translate(-38, 18); g.rotate(-0.12)
    g.strokeStyle = 'rgba(200,40,30,0.85)'; g.lineWidth = 1.4; g.strokeRect(-7, -7, 14, 14)
    hand('火', 0, 0.5, 11, 12, 'rgba(200,40,30,0.9)')
    g.restore()
  })
  // 15 (item 1206: a guest's fortune slip (御神籤), 大吉, pinned up for luck: long and thin, red-bordered, its folds still in it)
  note(14, () => {
    paper(-20, -55, 40, 110, '#fbf8f0', 44)
    g.strokeStyle = '#c8322a'; g.lineWidth = 1.2; g.strokeRect(-17, -52, 34, 104)
    g.strokeStyle = 'rgba(120,100,80,0.25)'; g.lineWidth = 1
    for (const y of [-22, 12, 34]) { g.beginPath(); g.moveTo(-20, y); g.lineTo(20, y); g.stroke() }
    hand(zh ? '御神籤' : 'おみくじ', 0, -43, 7.5, 30, '#c8322a')
    g.save(); g.font = `700 22px ${BRUSH}`; g.fillStyle = '#c8322a'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('大', 0, -24); g.fillText('吉', 0, -2); g.restore()
    g.fillStyle = '#3a3030'; g.font = `400 5.5px ${BRUSH}`
    const lines = zh ? ['願望 必成', '待人 會來', '商賣 大興'] : ['願望 叶う', '待人 来る', '商売 繁盛']
    lines.forEach((t, k) => g.fillText(t, 0, 18 + k * 9))
  })
  // 16 (item 1206: a joke the staff put up: wanted, a taster, cats only; a cat's face drawn by it, eyeing a fish)
  note(15, () => {
    paper(-46, -36, 92, 72, '#fbec92', 45, { under: () => { g.fillStyle = 'rgba(214,180,40,0.12)'; g.fillRect(-46, -36, 92, 12) } })
    hand(zh ? '誠徵 試吃員' : '試食係 募集中', 0, -24, 14, 84, '#7a2a18')
    hand(zh ? '※限貓' : '※ネコに限る', 18, -6, 11, 46, '#c8322a')
    // (a cat's face, round, looking at a fish)
    g.strokeStyle = '#3a2a20'; g.lineWidth = 1.3; g.lineCap = 'round'; g.lineJoin = 'round'
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-24, 12, 11, 0, Math.PI * 2); g.fill(); g.stroke()
    g.beginPath(); g.moveTo(-33, 6); g.lineTo(-31, -4); g.lineTo(-26, 2); g.moveTo(-15, 6); g.lineTo(-17, -4); g.lineTo(-22, 2); g.stroke()
    g.beginPath(); g.arc(-28, 11, 1.4, 0, Math.PI * 2); g.arc(-20, 11, 1.4, 0, Math.PI * 2); g.fillStyle = '#3a2a20'; g.fill()
    g.beginPath(); g.moveTo(-26, 16); g.quadraticCurveTo(-24, 18, -22, 16); g.stroke()
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-24 + s * 6, 15); g.lineTo(-24 + s * 15, 13); g.stroke() }
    penFish(14, 18, 30, '#9ac8e8', false, '#3a2a20')
    hand(zh ? '待遇：魚' : '報酬：魚', 16, 30, 8.5, 40, '#7a2a18')
  })
  // (the owner with a famous guest before the noren, signed across in silver pen. Item 1252: the shop's front of dark boards either side, the
  // noren's three panels hung from their pole, the cloth in folds, the crest (火 in a ring, item 1076) on the middle one, the warm light of
  // the shop through the gaps under it; the paving in front)
  snapshot(g, WALL_SIGNS.photos[0], (fr) => {
    const X = (f: number) => fr.x + fr.w * f, Y = (f: number) => fr.y + fr.h * f
    const rnd = seeded(83)
    g.fillStyle = '#3a2618'; g.fillRect(fr.x, fr.y, fr.w, fr.h)
    for (let bx = fr.x; bx < fr.x + fr.w; bx += 8) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,220,180,0.06)' : 'rgba(0,0,0,0.12)'; g.fillRect(bx, fr.y, 8, fr.h)
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(bx, fr.y, 0.7, fr.h)
    }
    const nx = X(0.08), nw = fr.w * 0.84, nh = fr.h * 0.6
    const lit = g.createLinearGradient(0, fr.y, 0, Y(0.84)); lit.addColorStop(0, '#f6cd86'); lit.addColorStop(1, '#d8893e')
    g.fillStyle = lit; g.fillRect(nx, fr.y, nw, fr.h * 0.84)
    // (the noren: three panels of indigo, one piece across their top, split below it; each in two folds of light and shade)
    const pw = nw / 3
    for (let k = 0; k < 3; k++) {
      const px = nx + k * pw + (k ? 0.8 : 0), w = pw - (k < 2 ? 0.8 : 0) - (k ? 0.8 : 0)
      const foot = fr.y + nh + (k === 1 ? 1.5 : 0)
      const fold = g.createLinearGradient(px, 0, px + w, 0)
      fold.addColorStop(0, '#34497c'); fold.addColorStop(0.3, '#2a3c68'); fold.addColorStop(0.5, '#1e2c52'); fold.addColorStop(0.72, '#2c3f6c'); fold.addColorStop(1, '#1c2a4c')
      g.fillStyle = fold; g.beginPath(); g.moveTo(px, fr.y); g.lineTo(px + w, fr.y); g.lineTo(px + w, foot); g.quadraticCurveTo(px + w / 2, foot + 2, px, foot - 0.5); g.closePath(); g.fill()
      g.strokeStyle = 'rgba(10,14,30,0.6)'; g.lineWidth = 0.7; g.stroke()
    }
    const top = g.createLinearGradient(0, fr.y, 0, Y(0.14)); top.addColorStop(0, '#2e4374'); top.addColorStop(1, '#24365e')
    g.fillStyle = top; g.fillRect(nx, fr.y, nw, fr.h * 0.13)
    g.fillStyle = '#5a3a1e'; g.fillRect(nx - 5, fr.y + 0.5, nw + 10, 3.4); g.fillStyle = 'rgba(255,220,170,0.4)'; g.fillRect(nx - 5, fr.y + 0.5, nw + 10, 0.9)
    const cx = X(0.5), cy = Y(0.3), cr = fr.h * 0.12
    g.strokeStyle = '#f2ead8'; g.lineWidth = 2.2
    g.beginPath(); g.arc(cx, cy, cr, 0, Math.PI * 2); g.stroke()
    g.fillStyle = '#f2ead8'; g.font = `700 ${Math.round(cr * 1.3)}px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('火', cx, cy + 1)
    // (the paving: stones laid in rows, lit by the doorway)
    const pv = g.createLinearGradient(0, Y(0.8), 0, fr.y + fr.h); pv.addColorStop(0, '#9a8a74'); pv.addColorStop(1, '#6a5c4c')
    g.fillStyle = pv; g.fillRect(fr.x, Y(0.8), fr.w, fr.h * 0.2)
    g.strokeStyle = 'rgba(40,30,20,0.45)'; g.lineWidth = 0.7
    for (const [yy, off] of [[0.86, 0], [0.93, 9]]) { g.beginPath(); g.moveTo(fr.x, Y(yy)); g.lineTo(fr.x + fr.w, Y(yy)); g.stroke(); for (let bx = fr.x + off; bx < fr.x + fr.w; bx += 18) { g.beginPath(); g.moveTo(bx, Y(yy)); g.lineTo(bx, Y(yy + 0.07)); g.stroke() } }
    const spill = g.createRadialGradient(X(0.5), Y(0.82), 2, X(0.5), Y(0.82), fr.w * 0.4); spill.addColorStop(0, 'rgba(255,200,120,0.35)'); spill.addColorStop(1, 'rgba(255,200,120,0)')
    g.fillStyle = spill; g.fillRect(fr.x, Y(0.78), fr.w, fr.h * 0.22)
    drawFolk(g, X(0.34), Y(0.97), fr.h * 0.16, { id: 'photo-owner', role: 'owner', look: { age: 'middle', female: false } as Look })
    drawFolk(g, X(0.66), Y(0.97), fr.h * 0.16, { id: 'photo-guest', role: 'server', look: { age: 'middle', female: false } as Look, peace: true,
      dress: { coat: '#2a2a30', collar: '#e8e8ec', neck: '#1c1c22', shades: true } })
    // (the guest's autograph in silver pen over the noren's left panel: a run of loops rising, a swash under it)
    g.strokeStyle = 'rgba(236,238,246,0.95)'; g.lineWidth = 1.6; g.lineCap = 'round'
    g.beginPath()
    const sx = X(0.1), sy = Y(0.46), L = fr.w * 0.26
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, a = t * Math.PI * 2 * 3.5
      const px = sx + L * t + 4.5 * Math.sin(a), py = sy - fr.h * 0.16 * t - 5.5 * (1 - Math.cos(a)) * (1 - t * 0.4)
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py)
    }
    g.stroke()
    g.beginPath(); g.moveTo(sx - 2, sy + 5); g.quadraticCurveTo(sx + L * 0.6, sy + 1, sx + L * 1.05, sy - fr.h * 0.12); g.stroke()
    filmLook(g, fr, "'25 12 03", 53)
  })
  // (the shop on its first day, in sepia: the eave's tiles over its front, the lattice of its windows, the noren and the lantern by the door,
  // a stand of congratulation flowers (花輪: a ring of paper blooms, its ribbons, on its legs), the owner before it; the print yellowed, a
  // scratch or two, dust. Item 1252: drawn out from the blocks of colour it was)
  snapshot(g, WALL_SIGNS.photos[1], (fr) => {
    const X = (f: number) => fr.x + fr.w * f, Y = (f: number) => fr.y + fr.h * f
    const rnd = seeded(97)
    g.fillStyle = '#e4dccb'; g.fillRect(fr.x, fr.y, fr.w, fr.h)
    // (the front's wall of boards, its eave over it, the tiles' round ends along its edge)
    g.fillStyle = '#7a6448'; g.fillRect(fr.x, Y(0.22), fr.w, fr.h * 0.66)
    for (let bx = fr.x; bx < fr.x + fr.w; bx += 7) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(bx, Y(0.22), 0.6, fr.h * 0.66) }
    g.fillStyle = '#3e3022'; g.beginPath(); g.moveTo(fr.x - 4, Y(0.24)); g.lineTo(fr.x + fr.w + 4, Y(0.24)); g.lineTo(fr.x + fr.w + 4, Y(0.13)); g.lineTo(fr.x - 4, Y(0.1)); g.closePath(); g.fill()
    g.fillStyle = '#5a4a38'; for (let tx = fr.x; tx < fr.x + fr.w + 6; tx += 6.5) { g.beginPath(); g.arc(tx, Y(0.245), 3, 0, Math.PI); g.fill() }
    g.fillStyle = '#2a2018'; g.fillRect(fr.x, Y(0.24), fr.w, 1.2)
    // (the windows' lattice, the doorway with its noren)
    for (const wx of [0.04, 0.68]) {
      g.fillStyle = '#d8c8a8'; g.fillRect(X(wx), Y(0.34), fr.w * 0.26, fr.h * 0.3)
      g.strokeStyle = '#3a2c1e'; g.lineWidth = 1
      for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(X(wx) + k * fr.w * 0.026, Y(0.34)); g.lineTo(X(wx) + k * fr.w * 0.026, Y(0.64)); g.stroke() }
      g.lineWidth = 1.6; g.strokeRect(X(wx), Y(0.34), fr.w * 0.26, fr.h * 0.3)
    }
    g.fillStyle = '#2a2018'; g.fillRect(X(0.36), Y(0.3), fr.w * 0.28, fr.h * 0.58)
    g.fillStyle = '#4a3c2c'
    for (let k = 0; k < 3; k++) g.fillRect(X(0.365) + k * fr.w * 0.093, Y(0.3), fr.w * 0.088, fr.h * 0.2)
    g.fillStyle = '#e8dcc4'; g.beginPath(); g.arc(X(0.5), Y(0.38), fr.h * 0.045, 0, Math.PI * 2); g.fill()
    redLantern(g, X(0.3), Y(0.42), fr.h * 0.065)
    // (the flowers' stand: its legs, its ring of paper blooms, a ribbon down its middle)
    const fx = X(0.84), fy = Y(0.42), fr2 = fr.h * 0.2
    g.strokeStyle = '#2a2018'; g.lineWidth = 1.2
    g.beginPath(); g.moveTo(fx - 9, Y(0.9)); g.lineTo(fx, fy); g.lineTo(fx + 9, Y(0.9)); g.moveTo(fx, fy); g.lineTo(fx, Y(0.92)); g.stroke()
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2, d = fr2 * (0.82 + (k % 2) * 0.16)
      const px = fx + Math.cos(a) * d, py = fy + Math.sin(a) * d
      const bc = ['#e8d2b4', '#c8a07a', '#a87e58'][k % 3]
      g.fillStyle = tint(bc, 0.78, 0.74, 0.7); g.beginPath(); g.arc(px, py, 3.5, 0, Math.PI * 2); g.fill()
      g.fillStyle = bc; g.beginPath(); g.arc(px - 0.5, py - 0.5, 2.8, 0, Math.PI * 2); g.fill()
      g.strokeStyle = 'rgba(90,64,40,0.45)'; g.lineWidth = 0.45; g.beginPath(); g.arc(px - 0.3, py - 0.3, 1.6, 0, Math.PI * 2); g.stroke()
    }
    g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(fx, fy, fr2 * 0.55, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#e8dcc0'; g.fillRect(fx - 3.5, fy - fr2 * 0.4, 7, fr2 * 1.5)
    g.fillStyle = '#3a2a1a'; g.font = `700 6px ${BRUSH}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    ;[...(zh ? '祝開店' : '祝開店')].forEach((ch, i) => g.fillText(ch, fx, fy - fr2 * 0.22 + i * 6.4))
    // (the street in front, a step)
    g.fillStyle = '#5a4a38'; g.fillRect(fr.x, Y(0.86), fr.w, fr.h * 0.14)
    g.fillStyle = 'rgba(255,240,210,0.25)'; g.fillRect(fr.x, Y(0.86), fr.w, 1)
    drawFolk(g, X(0.6), Y(0.97), fr.h * 0.13, { id: 'photo-owner', role: 'owner', look: { age: 'middle', female: false } as Look, arms: 'hips' })
    // (sepia: every colour turned to the print's brown; its whites yellowed; its corners darker; a scratch, dust)
    g.globalCompositeOperation = 'color'
    g.fillStyle = 'rgb(150,110,60)'; g.fillRect(fr.x, fr.y, fr.w, fr.h)
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = 'rgba(255,240,210,0.16)'; g.fillRect(fr.x, fr.y, fr.w, fr.h)
    const v = g.createRadialGradient(X(0.5), Y(0.5), fr.h * 0.3, X(0.5), Y(0.5), fr.w * 0.62); v.addColorStop(0, 'rgba(60,36,10,0)'); v.addColorStop(1, 'rgba(60,36,10,0.5)')
    g.fillStyle = v; g.fillRect(fr.x, fr.y, fr.w, fr.h)
    g.strokeStyle = 'rgba(250,240,220,0.5)'; g.lineWidth = 0.5
    g.beginPath(); g.moveTo(X(0.22), fr.y); g.quadraticCurveTo(X(0.26), Y(0.5), X(0.2), fr.y + fr.h); g.stroke()
    for (let k = 0; k < 30; k++) { g.fillStyle = rnd() < 0.6 ? 'rgba(40,24,10,0.45)' : 'rgba(255,248,230,0.6)'; g.fillRect(fr.x + rnd() * fr.w, fr.y + rnd() * fr.h, 0.6 + rnd(), 0.6 + rnd()) }
    grain(g, fr, 61, 7)
    g.fillStyle = '#f6ecd8'
    g.font = `700 13px ${BRUSH}`
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'
    g.fillText(zh ? '開店紀念 2024' : '開店記念 2024', fr.x + 6, fr.y + 16)
  })
  // (the signed pieces, each of its kind)
  SIGN_PIECES.forEach((c, k) => PAINT[c.kind](g, WALL_SIGNS.signs[k], c))
}

/**
 * The visitors' signed pieces (item 400, the owner's, 2026-11-20: a photograph of a wall of them, 「先給你看一下，簽名的樣子」): each signed as
 * an autograph is, in one run of the pen (a big capital, the rest of the name run together fast into humps and loops, a flourish under it or
 * off its end, thinner where the pen ran fast). No two alike (item 409, the owner's 「簽名板太像了」: six white cards each with a black
 * autograph across its middle): each its own shape, stuff, hand and layout. A shikishi written down it in the brush as a shikishi is, its
 * red seal; a round shikishi with an ink painting on it (a grilled mackerel in washes of sumi); a black card in a gold paint marker; a
 * polaroid of the guest with the owner, signed across in silver; a hinoki board in a thick black marker, its line big across its top; a
 * little shikishi dusted with gold leaf, in a pink pen, round and quick; a tanzaku, its clouds indigo and purple, a haiku down it. The
 * autographs drawn stroke by stroke (no typeface); all made up; one only to the shop by its name (item 399).
 */
const HAND = '"LXGW WenKai TC", "Segoe Print", "Comic Sans MS", cursive'
const PENS = { black: '#1c1c22', blue: '#1f3c9e', red: '#c3282d', green: '#1d6a3c', purple: '#6a2c8c', orange: '#e0731f', pink: '#d6457a', brown: '#6b3e1e',
  sumi: '#141010' }
type Pen = keyof typeof PENS
type Flourish = 'under' | 'rise' | 'loop'
type Doodle = 'fish' | 'smile' | 'heart' | 'star' | 'arrow' | 'flower' | 'cat' | 'note' | 'sun' | 'onigiri'
type SignKind = 'shikishi' | 'round' | 'black' | 'polaroid' | 'wood' | 'gold' | 'tanzaku'
/** one signed piece: its kind, who it's to, the name it's signed with (its letters shape the autograph), the name written by it, its lines,
 * the day, the pen, the autograph's seed, its capital (0: a loop on a tall stem, 1: a big oval, 2: a stroke up, a loop and a leg) and its
 * flourish, a little drawing by it, the characters of its red seal */
type SignPiece = { kind: SignKind; to: string; sign: string; name: string; lines: string[]; date: string; pen: Pen; seed: number
  cap: 0 | 1 | 2; end: Flourish; doodle?: Doodle; seal?: string }
export const SIGN_PIECES: SignPiece[] = [
  { kind: 'shikishi', to: '大将へ', sign: 'Kurokawa', name: '黒川', lines: ['魚が主役の店'], date: '令和七年 師走', pen: 'sumi', seed: 67, cap: 0, end: 'loop', seal: '黒川' },
  { kind: 'round', to: '', sign: 'Sakura', name: 'さくら', lines: ['炭火の香り'], date: '', pen: 'sumi', seed: 11, cap: 1, end: 'under', seal: '桜' },
  // (item 1137: the shop's a Japanese izakaya in Taiwan: its Taiwanese regulars' cards in their Chinese (林小雨, 阿翔), the Japanese visitors' in
  // Japanese (健 & 結衣's was in English, 美咲 signed in a pink Latin flourish))
  { kind: 'black', to: '大将へ', sign: 'Kenyui', name: '健 & 結衣', lines: ['一周年おめでとう！'], date: '2026.11.8', pen: 'black', seed: 37, cap: 2, end: 'loop', doodle: 'heart' },
  { kind: 'polaroid', to: 'To 火鉢', sign: 'Xiaoyu', name: '林小雨', lines: ['好吃到想哭！'], date: '2026.6.12', pen: 'blue', seed: 23, cap: 2, end: 'rise' },
  { kind: 'wood', to: '給老闆', sign: 'Ahsiang', name: '阿翔', lines: ['老闆加油！'], date: '2026.11.15', pen: 'black', seed: 41, cap: 0, end: 'under', doodle: 'fish' },
  // (her name written by hand in kana, not a Latin flourish: a sign in kana is drawn as handwriting (signGold))
  { kind: 'gold', to: '店長さんへ', sign: 'みさき', name: '大阪より 美咲', lines: ['また来ます！'], date: '2026.10.21', pen: 'pink', seed: 53, cap: 1, end: 'rise', doodle: 'heart' },
  { kind: 'tanzaku', to: '', sign: 'Seiran', name: '青嵐', lines: ['串焼きの煙', 'やさしき夜長かな'], date: '', pen: 'sumi', seed: 29, cap: 0, end: 'under', seal: '青' },
]
/** a point of an autograph in its own frame: x along it, y up it, its capital about a unit tall */
type P2 = [number, number]
/** a cubic's points on from the stroke's last one, n of them */
function curve(s: P2[], c1: P2, c2: P2, e: P2, n = 12) {
  const [ax, ay] = s[s.length - 1]
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t
    s.push([u * u * u * ax + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * e[0],
      u * u * u * ay + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * e[1]])
  }
}
/** the letters that rise in a loop, that drop in one, and the little round ones */
const ASC = 'bdfhklt', DESC = 'gjpqy', ROUND = 'aceos'
/** the autograph of `name`: its strokes, the run of the pen first, then what's put in after it (an i's dot, a t's bar) */
function autograph(name: string, seed: number, cap: 0 | 1 | 2, end: Flourish): P2[][] {
  let r = seed * 9301 + 49297
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647)
  const run: P2[] = [], marks: P2[][] = []
  const W = 0.4 + rnd() * 0.14
  if (cap === 0) {
    // (a loop at the head of a tall stem dropped through the line and curled back up: an L's, a J's)
    run.push([0.06, 0.55])
    curve(run, [0.0, 0.88], [0.16, 1.1], [0.3, 1.04])
    curve(run, [0.44, 0.98], [0.26, 0.22], [0.18, -0.24])
    curve(run, [0.1, -0.5], [W * 0.85, -0.18], [W, 0.3])
  } else if (cap === 1) {
    // (a big oval, round the other way and in at its top, its tail run on into the rest: an S's, an O's)
    run.push([W * 0.9, 0.82])
    curve(run, [W * 0.62, 1.16], [0.0, 1.02], [0.0, 0.5])
    curve(run, [0.0, -0.05], [W * 0.42, -0.14], [W * 0.72, 0.02])
    curve(run, [W * 1.06, 0.16], [W * 1.02, 0.42], [W * 0.92, 0.56])
    curve(run, [W * 0.84, 0.36], [W * 0.92, 0.04], [W * 1.12, 0.02])
  } else {
    // (a stroke straight up, back down it, out in a loop to a leg kicked off to the right: a K's, an R's)
    run.push([0.0, 0.02])
    curve(run, [0.02, 0.45], [0.06, 0.95], [0.16, 1.05])
    curve(run, [0.22, 0.92], [0.15, 0.3], [0.12, -0.04])
    curve(run, [0.1, 0.38], [W * 0.62, 0.98], [W * 0.82, 0.74])
    curve(run, [W * 0.55, 0.46], [W * 0.78, 0.1], [W * 1.05, 0.0])
  }
  // (the rest of the name run together, fast: each letter a hump, a loop up or down, or a little round one, smaller as it goes)
  const xh = 0.34 + rnd() * 0.08
  const rest = name.slice(1).toLowerCase().replace(/[^a-z]/g, '')
  rest.split('').forEach((ch, i) => {
    const [x0] = run[run.length - 1]
    const k = Math.max(0.62, 1 - i * 0.07), w = (0.15 + rnd() * 0.07) * (0.85 + k * 0.15), h = xh * k * (0.88 + rnd() * 0.24)
    if (ASC.includes(ch)) {
      const top = (0.72 + rnd() * 0.25) * (0.8 + k * 0.2)
      curve(run, [x0 + w * 0.45, 0.28], [x0 + w * 0.95, top], [x0 + w * 0.6, top])
      curve(run, [x0 + w * 0.25, top * 0.98], [x0 + w * 0.3, 0.15], [x0 + w * 0.5, 0.0])
      curve(run, [x0 + w * 0.65, -0.04], [x0 + w * 0.85, 0.0], [x0 + w, 0.04], 6)
      if (ch === 't') marks.push([[x0 + w * 0.1, top * 0.66], [x0 + w * 1.25, top * 0.74]])
    } else if (DESC.includes(ch)) {
      curve(run, [x0 + w * 0.2, h * 0.7], [x0 + w * 0.45, h], [x0 + w * 0.55, h * 0.9])
      curve(run, [x0 + w * 0.68, h * 0.3], [x0 + w * 0.6, -0.42], [x0 + w * 0.42, -0.5])
      curve(run, [x0 + w * 0.15, -0.52], [x0 + w * 0.5, -0.08], [x0 + w, 0.08])
    } else if (ROUND.includes(ch)) {
      curve(run, [x0 + w * 0.15, h * 0.55], [x0 + w * 0.45, h * 1.02], [x0 + w * 0.7, h * 0.95], 8)
      curve(run, [x0 + w * 0.42, h * 1.2], [x0 - w * 0.02, h * 0.8], [x0 + w * 0.12, h * 0.38], 8)
      curve(run, [x0 + w * 0.2, h * 0.02], [x0 + w * 0.62, h * 0.08], [x0 + w * 0.7, h * 0.7], 8)
      curve(run, [x0 + w * 0.72, h * 0.32], [x0 + w * 0.82, 0.02], [x0 + w, 0.02], 8)
    } else {
      curve(run, [x0 + w * 0.08, h * 0.62], [x0 + w * 0.2, h * 1.12], [x0 + w * 0.48, h], 8)
      curve(run, [x0 + w * 0.72, h * 0.92], [x0 + w * 0.82, h * 0.25], [x0 + w, 0.0], 8)
      if (ch === 'i' || ch === 'j') marks.push([[x0 + w * 0.42, h * 1.55], [x0 + w * 0.56, h * 1.62]])
    }
  })
  // (and its flourish)
  const [xe, ye] = run[run.length - 1]
  if (end === 'under') {
    // (down off its end and swept back under the whole of it, hooked up at its start)
    curve(run, [xe + 0.1, ye - 0.04], [xe + 0.2, -0.08], [xe + 0.16, -0.16], 8)
    curve(run, [xe * 0.75, -0.4], [xe * 0.25, -0.44], [-0.06, -0.3], 24)
    curve(run, [-0.14, -0.26], [-0.18, -0.18], [-0.14, -0.1], 6)
  } else if (end === 'rise') {
    // (on off its end and up, long, in one fast stroke)
    curve(run, [xe + 0.12, ye - 0.14], [xe + 0.34, 0.12], [xe + 0.58, 0.78], 18)
  } else {
    // (up off its end and back over it in a wide loop, down through it and out under)
    curve(run, [xe + 0.32, 0.5], [xe + 0.12, 1.22], [xe * 0.55, 1.16], 18)
    curve(run, [xe * 0.25, 1.1], [xe * 0.24, 0.3], [xe * 0.34, -0.3], 18)
    curve(run, [xe * 0.42, -0.62], [xe + 0.1, -0.34], [xe + 0.36, -0.1], 18)
  }
  return [run, ...marks]
}
/** the autograph's strokes laid into a box on the card (x, y, w, h), climbing at `rise` (rad), as big as they'll go; drawn in the pen's
 * line, thinner where it ran fast (its points further apart) and lifted off at its ends; a dot or a bar in one stroke */
function signInto(g: CanvasRenderingContext2D, strokes: P2[][], [x, y, w, h]: number[], rise: number, width: number) {
  const c = Math.cos(rise), s = Math.sin(rise)
  const turned = strokes.map((st) => st.map(([u, v]) => [u * c - v * s, u * s + v * c] as P2))
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (const st of turned) for (const [u, v] of st) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v) }
  const k = Math.min(w / (x1 - x0), h / (y1 - y0))
  const ox = x + (w - (x1 - x0) * k) / 2 - x0 * k, oy = y + (h - (y1 - y0) * k) / 2 + y1 * k
  for (const st of turned) {
    const pts = st.map(([u, v]) => [ox + u * k, oy - v * k] as P2)
    if (pts.length === 2) {
      g.lineWidth = width * 0.85
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.stroke()
      continue
    }
    let mean = 0
    for (let i = 1; i < pts.length; i++) mean += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    mean /= pts.length - 1
    for (let i = 1; i < pts.length; i++) {
      const t = i / (pts.length - 1), seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
      const fast = Math.min(1.15, Math.max(0.62, 1.3 - 0.4 * (seg / (mean || 1))))
      const ends = Math.max(0, Math.min(1, t / 0.04, (1 - t) / 0.08))
      g.lineWidth = Math.max(0.5, width * fast * (0.35 + 0.65 * ends))
      g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke()
    }
  }
}
/** a little drawing in the pen's line, `s` across, centred on (x, y) */
function doodle(g: CanvasRenderingContext2D, kind: Doodle, x: number, y: number, s: number) {
  g.lineWidth = Math.max(0.7, s * 0.08)
  g.beginPath()
  if (kind === 'fish') {
    // (a fish grilled on its skewer: its body, tail, eye, the grill's two marks across it, the skewer out of its mouth)
    const r = s * 0.36
    g.ellipse(x - s * 0.05, y, r, r * 0.46, 0, 0, Math.PI * 2)
    g.moveTo(x + r * 0.9, y); g.lineTo(x + r * 1.45, y - r * 0.42); g.lineTo(x + r * 1.45, y + r * 0.42); g.closePath()
    g.moveTo(x - r * 0.25, y - r * 0.3); g.lineTo(x - r * 0.05, y + r * 0.3)
    g.moveTo(x + r * 0.1, y - r * 0.3); g.lineTo(x + r * 0.3, y + r * 0.3)
    g.moveTo(x - r * 1.5, y); g.lineTo(x - r * 1.05, y)
    g.stroke()
    g.beginPath(); g.arc(x - r * 0.62, y - r * 0.08, s * 0.035, 0, Math.PI * 2); g.fill()
  } else if (kind === 'smile') {
    const r = s * 0.42
    g.arc(x, y, r, 0, Math.PI * 2)
    // (its eyes shut with smiling, its mouth wide)
    g.moveTo(x - r * 0.55, y - r * 0.12); g.quadraticCurveTo(x - r * 0.35, y - r * 0.42, x - r * 0.15, y - r * 0.12)
    g.moveTo(x + r * 0.15, y - r * 0.12); g.quadraticCurveTo(x + r * 0.35, y - r * 0.42, x + r * 0.55, y - r * 0.12)
    g.moveTo(x - r * 0.5, y + r * 0.2); g.quadraticCurveTo(x, y + r * 0.75, x + r * 0.5, y + r * 0.2)
    g.stroke()
  } else if (kind === 'heart') {
    const r = s * 0.42
    g.moveTo(x, y + r * 0.95)
    g.bezierCurveTo(x - r * 1.35, y + r * 0.05, x - r * 0.75, y - r * 1.0, x, y - r * 0.38)
    g.bezierCurveTo(x + r * 0.75, y - r * 1.0, x + r * 1.35, y + r * 0.05, x, y + r * 0.95)
    g.stroke()
  } else if (kind === 'arrow') {
    // (a curving arrow, as one points at their own name)
    const r = s * 0.5
    g.moveTo(x - r, y + r * 0.3); g.quadraticCurveTo(x - r * 0.1, y - r * 0.6, x + r * 0.8, y - r * 0.1)
    g.moveTo(x + r * 0.8, y - r * 0.1); g.lineTo(x + r * 0.42, y - r * 0.36)
    g.moveTo(x + r * 0.8, y - r * 0.1); g.lineTo(x + r * 0.5, y + r * 0.18)
    g.stroke()
  } else if (kind === 'flower') {
    // (five petals round a middle)
    const r = s * 0.17
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2, px = x + Math.cos(a) * r * 1.9, py = y + Math.sin(a) * r * 1.9
      g.moveTo(px + r, py); g.arc(px, py, r, 0, Math.PI * 2)
    }
    g.moveTo(x + r * 0.7, y); g.arc(x, y, r * 0.7, 0, Math.PI * 2)
    g.stroke()
  } else if (kind === 'cat') {
    // (a cat's face: round, its ears up, its eyes, its whiskers)
    const r = s * 0.36
    g.moveTo(x - r * 0.95, y - r * 0.2); g.lineTo(x - r * 0.72, y - r * 1.15); g.lineTo(x - r * 0.25, y - r * 0.88)
    g.moveTo(x + r * 0.95, y - r * 0.2); g.lineTo(x + r * 0.72, y - r * 1.15); g.lineTo(x + r * 0.25, y - r * 0.88)
    g.moveTo(x + r, y); g.ellipse(x, y, r, r * 0.88, 0, 0, Math.PI * 2)
    for (const sd of [-1, 1]) {
      g.moveTo(x + sd * r * 0.45, y + r * 0.28); g.lineTo(x + sd * r * 1.4, y + r * 0.14)
      g.moveTo(x + sd * r * 0.45, y + r * 0.42); g.lineTo(x + sd * r * 1.4, y + r * 0.56)
    }
    g.stroke()
    g.beginPath(); g.arc(x - r * 0.35, y - r * 0.06, s * 0.035, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.arc(x + r * 0.35, y - r * 0.06, s * 0.035, 0, Math.PI * 2); g.fill()
  } else if (kind === 'note') {
    // (two notes on a beam)
    const r = s * 0.42
    g.moveTo(x - r * 0.5, y + r * 0.5); g.lineTo(x - r * 0.5, y - r * 0.6); g.lineTo(x + r * 0.6, y - r * 0.8); g.lineTo(x + r * 0.6, y + r * 0.3)
    g.stroke()
    g.beginPath(); g.ellipse(x - r * 0.72, y + r * 0.55, r * 0.26, r * 0.18, -0.4, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(x + r * 0.38, y + r * 0.35, r * 0.26, r * 0.18, -0.4, 0, Math.PI * 2); g.fill()
  } else if (kind === 'sun') {
    const r = s * 0.21
    g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.moveTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5); g.lineTo(x + Math.cos(a) * r * 2.2, y + Math.sin(a) * r * 2.2) }
    g.stroke()
  } else if (kind === 'onigiri') {
    // (a rice ball: its rounded triangle, its band of nori)
    const r = s * 0.45
    g.moveTo(x, y - r)
    g.quadraticCurveTo(x + r * 0.2, y - r * 1.02, x + r * 0.95, y + r * 0.55); g.quadraticCurveTo(x + r, y + r * 0.85, x, y + r * 0.85)
    g.quadraticCurveTo(x - r, y + r * 0.85, x - r * 0.95, y + r * 0.55); g.quadraticCurveTo(x - r * 0.2, y - r * 1.02, x, y - r)
    g.stroke()
    g.beginPath(); g.rect(x - r * 0.3, y + r * 0.2, r * 0.6, r * 0.65); g.fill()
  } else {
    const r = s * 0.46
    for (let i = 0; i <= 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 0.42 : 1
      if (i) g.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k)
      else g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
    }
    g.stroke()
  }
}
/** words written small in the pen (gone over once at their edge, a marker's stroke fuller than a pen's), or printed (`print`) */
function words(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, align: CanvasTextAlign, print = false) {
  g.font = `${print ? 400 : 700} ${size}px ${HAND}`
  g.textAlign = align; g.textBaseline = 'alphabetic'
  g.fillText(text, x, y)
  if (!print) { g.lineWidth = size * 0.04; g.strokeText(text, x, y) }
  return g.measureText(text).width
}
/** brushed characters down a column from (x, y) (the first one's middle), `size` an em, a space a gap */
function brushDown(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, col: string, gap = 1.04) {
  g.fillStyle = col
  g.font = `700 ${size}px ${BRUSH}`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  let k = 0
  for (const ch of text) { if (ch !== ' ') g.fillText(ch, x, y + k * size * gap); k++ }
}
/** a red seal (落款) `s` square at (x, y): its characters white out of it, down it, its edge a little worn */
function seal(g: CanvasRenderingContext2D, chars: string, x: number, y: number, s: number, seed: number) {
  const rnd = seeded(seed)
  g.fillStyle = '#b3261e'
  g.fillRect(x - s / 2, y - s / 2, s, s)
  g.fillStyle = '#f3e9d6'
  const n = [...chars].length
  g.font = `700 ${s * (n > 1 ? 0.42 : 0.72)}px ${BRUSH}`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  ;[...chars].forEach((ch, i) => g.fillText(ch, x, y + (i - (n - 1) / 2) * s * 0.44 + s * 0.02))
  for (let k = 0; k < 10; k++) g.fillRect(x - s / 2 + rnd() * s, y - s / 2 + (rnd() < 0.5 ? 0 : s - 1), 1.2, 1)
}
/** (item 1252) washi's own look over a rect: its tone a little uneven in soft clouds (it was rings of a darker cream, read as bubbles), its
 * fibres (fine hairs, lighter and darker), a few long ones of kozo curling through it */
function washi(g: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const rnd = seeded(seed)
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip()
  for (let k = 0; k < 7; k++) {
    const cx = x + rnd() * w, cy = y + rnd() * h, r = (0.15 + rnd() * 0.25) * Math.max(w, h)
    const cl = g.createRadialGradient(cx, cy, 0, cx, cy, r); cl.addColorStop(0, `rgba(200,180,140,${0.05 + rnd() * 0.05})`); cl.addColorStop(1, 'rgba(200,180,140,0)')
    g.fillStyle = cl; g.fillRect(x, y, w, h)
  }
  const n = Math.round((w * h) / 70)
  g.lineWidth = 0.3; g.lineCap = 'round'
  for (const col of ['rgba(255,255,255,0.5)', 'rgba(120,96,60,0.12)']) {
    g.strokeStyle = col; g.beginPath()
    for (let i = 0; i < n; i++) { const fx = x + rnd() * w, fy = y + rnd() * h, a = rnd() * Math.PI, l = 0.8 + rnd() * 3; g.moveTo(fx, fy); g.lineTo(fx + Math.cos(a) * l, fy + Math.sin(a) * l) }
    g.stroke()
  }
  g.strokeStyle = 'rgba(206,186,148,0.5)'; g.lineWidth = 0.35; g.beginPath()
  for (let i = 0, m = Math.round((w * h) / 1200); i < m; i++) {
    let fx = x + rnd() * w, fy = y + rnd() * h, a = rnd() * Math.PI * 2
    g.moveTo(fx, fy)
    for (let j = 0; j < 4; j++) {
      a += (rnd() - 0.5) * 1.6
      const l = 2 + rnd() * 4, nx = fx + Math.cos(a) * l, ny = fy + Math.sin(a) * l
      g.quadraticCurveTo(fx + Math.cos(a + 0.6) * l * 0.6, fy + Math.sin(a + 0.6) * l * 0.6, nx, ny)
      fx = nx; fy = ny
    }
  }
  g.stroke()
  g.restore()
}
/** (item 1252) gold leaf over `shape` (its bounds x, y, w, h): its metal lit across in bands, the squares it was laid in (each a touch apart in
 * tone, their seams), flecks of its edges caught bright (it was one flat yellow, flecked) */
function goldLeaf(g: Ctx, shape: () => void, x: number, y: number, w: number, h: number, seed: number) {
  const rnd = seeded(seed)
  g.save(); g.beginPath(); shape(); g.clip()
  const gl = g.createLinearGradient(x, y, x + w, y + h)
  gl.addColorStop(0, '#a87a2a'); gl.addColorStop(0.22, '#e9c873'); gl.addColorStop(0.4, '#c09440'); gl.addColorStop(0.62, '#f2d68a'); gl.addColorStop(0.8, '#b88a34'); gl.addColorStop(1, '#d8b460')
  g.fillStyle = gl; g.fillRect(x, y, w, h)
  const s = 14
  for (let i = 0; i * s < w; i++) for (let j = 0; j * s < h; j++) {
    g.fillStyle = rnd() < 0.5 ? `rgba(255,240,190,${rnd() * 0.14})` : `rgba(90,60,10,${rnd() * 0.14})`
    g.fillRect(x + i * s, y + j * s, s, s)
  }
  g.strokeStyle = 'rgba(110,76,20,0.13)'; g.lineWidth = 0.3; g.beginPath()
  for (let i = 1; i * s < w; i++) { g.moveTo(x + i * s, y); g.lineTo(x + i * s, y + h) }
  for (let j = 1; j * s < h; j++) { g.moveTo(x, y + j * s); g.lineTo(x + w, y + j * s) }
  g.stroke()
  for (let k = 0, n = (w * h) / 300; k < n; k++) { g.fillStyle = `rgba(255,246,200,${0.5 + rnd() * 0.4})`; g.fillRect(x + rnd() * w, y + rnd() * h, 0.6 + rnd(), 0.6 + rnd()) }
  g.restore()
}
/** gold leaf's edge round a shikishi; its face cream, washi's fibres in it (item 1252); returns the face's rect */
function shikishiGround(g: CanvasRenderingContext2D, [x, y, w, h]: number[], seed: number, rim: number) {
  goldLeaf(g, () => g.rect(x, y, w, h), x, y, w, h, seed)
  g.fillStyle = '#f6f0e0'; g.fillRect(x + rim, y + rim, w - 2 * rim, h - 2 * rim)
  washi(g, x + rim, y + rim, w - 2 * rim, h - 2 * rim, seed + 1)
  g.strokeStyle = 'rgba(120,90,40,0.35)'; g.lineWidth = 0.6; g.strokeRect(x + rim + 0.3, y + rim + 0.3, w - 2 * rim - 0.6, h - 2 * rim - 0.6)
  return [x + rim, y + rim, w - 2 * rim, h - 2 * rim]
}
/** a critic's shikishi, written as a shikishi is: down it from the right, who it's to small at its top right; the line big down its middle
 * in the brush; the day small down its left; the autograph in the brush at its foot's left, climbing, the red seal under it */
function signShikishi(g: CanvasRenderingContext2D, r: number[], c: SignPiece) {
  g.save()
  const [x, y, w, h] = shikishiGround(g, r, c.seed, 7)
  const ink = PENS[c.pen]
  brushDown(g, c.to, x + w * 0.86, y + h * 0.1, h * 0.062, ink)
  brushDown(g, c.lines[0], x + w * 0.56, y + h * 0.12, h * 0.112, ink, 1.02)
  brushDown(g, c.date, x + w * 0.12, y + h * 0.1, h * 0.04, '#3a322c')
  g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round'
  signInto(g, autograph(c.sign, c.seed, c.cap, c.end), [x + w * 0.2, y + h * 0.6, w * 0.32, h * 0.2], 0.4, h * 0.02)
  seal(g, c.seal ?? c.name, x + w * 0.36, y + h * 0.89, h * 0.08, c.seed)
  g.restore()
}
/** a round shikishi (丸色紙): its rim gold, its face cream; an ink painting on it, a mackerel off the grill along a line rising to the right
 * (its back dark in the wash, paling to its belly, its stripes, the grill's marks, one dry stroke round it), a slice of sudachi under its head
 * in a green wash; the painter's line down its right, the autograph small at its foot, the seal. Item 1252: painted as ink is (it was hard
 * edged, a drawing coloured in): the wash bled soft at its edge, the back in a dry brush's broken hairs, the bars quick strokes fat where the
 * brush came down, the line round it broken where the brush lifted, the tail and fins flicked; the sudachi's green bled too, its segments */
function signRound(g: CanvasRenderingContext2D, [x, y, w, h]: number[], c: SignPiece) {
  const rnd = seeded(c.seed)
  const cx = x + w / 2, cy = y + h / 2, R = Math.min(w, h) / 2, px = g.getTransform().a
  g.save()
  goldLeaf(g, () => g.arc(cx, cy, R, 0, Math.PI * 2), cx - R, cy - R, 2 * R, 2 * R, c.seed)
  g.beginPath(); g.arc(cx, cy, R - 6, 0, Math.PI * 2); g.fillStyle = '#f4eedc'; g.fill()
  g.clip()
  washi(g, cx - R, cy - R, 2 * R, 2 * R, c.seed + 1)
  g.strokeStyle = 'rgba(120,90,40,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.arc(cx, cy, R - 6.3, 0, Math.PI * 2); g.stroke()
  g.save()
  g.translate(cx - R * 0.06, cy - R * 0.02); g.rotate(-0.3)
  const L = R * 1.18, T = R * 0.2
  const body = () => {
    g.beginPath(); g.moveTo(-L / 2, 0)
    g.bezierCurveTo(-L * 0.36, -T * 1.25, L * 0.2, -T * 1.1, L * 0.38, -T * 0.25); g.lineTo(L * 0.38, T * 0.25)
    g.bezierCurveTo(L * 0.2, T * 1.0, -L * 0.36, T * 1.1, -L / 2, 0); g.closePath()
  }
  // (the wash, bled soft at its edge: dark along the back, paling to the belly)
  const wash = g.createLinearGradient(0, -T, 0, T)
  wash.addColorStop(0, 'rgba(28,30,36,0.88)'); wash.addColorStop(0.45, 'rgba(48,52,60,0.5)'); wash.addColorStop(1, 'rgba(80,84,92,0.08)')
  g.save(); g.shadowColor = 'rgba(44,48,56,0.5)'; g.shadowBlur = 3.5 * px; body(); g.fillStyle = wash; g.fill(); g.restore()
  g.save(); body(); g.clip()
  // (the dry brush along its back: hairs of ink, broken where the brush ran dry)
  for (let k = 0; k < 28; k++) {
    const yy = -T * (1.1 - rnd() * 0.8), x0 = -L * (0.4 - rnd() * 0.12), x1 = L * (0.28 + rnd() * 0.12)
    g.strokeStyle = `rgba(12,12,16,${0.2 + rnd() * 0.35})`; g.lineWidth = 0.3 + rnd() * 0.6
    g.setLineDash([3 + rnd() * 10, 0.8 + rnd() * 2.4])
    g.beginPath(); g.moveTo(x0, yy); g.quadraticCurveTo(0, yy - T * 0.15, x1, yy + T * 0.35); g.stroke()
  }
  g.setLineDash([])
  // (the mackerel's bars: quick strokes, fat where the brush came down, thin where it left)
  for (let k = 0; k < 9; k++) {
    const sx = -L * 0.3 + k * L * 0.075, end = -T * (0.12 + rnd() * 0.1)
    for (const [lw, a, dx] of [[2, 0.45, 0], [0.8, 0.8, 0.5]] as const) {
      g.strokeStyle = `rgba(10,10,14,${a})`; g.lineWidth = lw
      g.beginPath(); g.moveTo(sx + dx, -T * 1.2); g.bezierCurveTo(sx + 4 + dx, -T * 0.8, sx - 4, -T * 0.5, sx + 2, end); g.stroke()
    }
  }
  // (the grill's marks: a brown wash laid across, soft)
  g.shadowColor = 'rgba(90,50,20,0.5)'; g.shadowBlur = 1.5 * px
  g.strokeStyle = 'rgba(86,46,18,0.45)'; g.lineWidth = 2.6
  for (const k of [-0.12, 0.03, 0.18]) { g.beginPath(); g.moveTo(L * k - 5, -T * 1.1); g.lineTo(L * k + 5, T * 1.1); g.stroke() }
  g.shadowBlur = 0
  g.restore()
  // (one dry stroke round it, broken where the brush lifted)
  g.setLineDash([L * 0.34, 1.4, L * 0.22, 0.9, L * 0.5, 2]); body(); g.strokeStyle = 'rgba(20,20,24,0.85)'; g.lineWidth = 1.2; g.stroke(); g.setLineDash([])
  // (its tail and fins: flicks of the brush, tapered)
  g.fillStyle = 'rgba(24,26,30,0.85)'
  g.beginPath(); g.moveTo(L * 0.36, -T * 0.1); g.quadraticCurveTo(L * 0.46, -T * 0.5, L * 0.56, -T * 1.0); g.quadraticCurveTo(L * 0.5, -T * 0.2, L * 0.44, T * 0.05); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(L * 0.36, T * 0.1); g.quadraticCurveTo(L * 0.46, T * 0.5, L * 0.56, T * 1.0); g.quadraticCurveTo(L * 0.5, T * 0.2, L * 0.44, -T * 0.05); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(-L * 0.05, -T * 0.95); g.quadraticCurveTo(L * 0.02, -T * 1.25, L * 0.07, -T * 1.4); g.quadraticCurveTo(L * 0.08, -T * 1.1, L * 0.11, -T * 0.88); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(L * 0.12, T * 0.75); g.quadraticCurveTo(L * 0.17, T * 1.0, L * 0.21, T * 1.2); g.quadraticCurveTo(L * 0.21, T * 0.9, L * 0.25, T * 0.6); g.closePath(); g.fill()
  // (the gill's curve; the eye, a dot of ink with the paper left in it)
  g.strokeStyle = 'rgba(20,20,24,0.8)'; g.lineWidth = 1.1
  g.beginPath(); g.arc(-L * 0.36, -T * 0.05, T * 0.55, -1.1, 1.1); g.stroke()
  g.fillStyle = '#16181c'; g.beginPath(); g.arc(-L * 0.42, -T * 0.2, T * 0.17, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#f4eedc'; g.beginPath(); g.arc(-L * 0.425, -T * 0.25, T * 0.06, 0, Math.PI * 2); g.fill()
  g.restore()
  // (the sudachi: a green wash bled at its edge, its flesh paler in its segments, its pith)
  const sx = cx - R * 0.4, sy = cy + R * 0.42, sr = R * 0.15
  g.save(); g.shadowColor = 'rgba(96,150,60,0.55)'; g.shadowBlur = 2.5 * px
  g.fillStyle = 'rgba(96,150,60,0.6)'; g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill(); g.restore()
  g.fillStyle = 'rgba(226,236,160,0.9)'; g.beginPath(); g.arc(sx, sy, sr * 0.8, 0, Math.PI * 2); g.fill()
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * Math.PI * 2 + 0.06, a1 = ((k + 1) / 8) * Math.PI * 2 - 0.06, am = (a0 + a1) / 2
    g.fillStyle = k % 2 ? 'rgba(190,214,110,0.75)' : 'rgba(176,204,96,0.75)'
    g.beginPath(); g.moveTo(sx + Math.cos(am) * sr * 0.12, sy + Math.sin(am) * sr * 0.12); g.arc(sx, sy, sr * 0.72, a0, a1); g.closePath(); g.fill()
  }
  g.fillStyle = 'rgba(246,248,220,0.9)'; g.beginPath(); g.arc(sx, sy, sr * 0.1, 0, Math.PI * 2); g.fill()
  // (a few spatters of ink flicked off the brush)
  g.fillStyle = 'rgba(20,20,24,0.55)'
  for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + R * (0.1 + rnd() * 0.4), cy - R * (0.35 + rnd() * 0.2), 0.8 + rnd() * 1.4, 0, Math.PI * 2); g.fill() }
  const ink = PENS[c.pen]
  brushDown(g, c.lines[0], cx + R * 0.66, cy - R * 0.5, R * 0.12, ink)
  g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round'
  signInto(g, autograph(c.sign, c.seed, c.cap, c.end), [cx + R * 0.02, cy + R * 0.5, R * 0.42, R * 0.18], 0.12, R * 0.02)
  seal(g, c.seal ?? c.name, cx + R * 0.56, cy + R * 0.6, R * 0.13, c.seed)
  g.restore()
}
/** a black card, glossy, a fine gold rule inset round it; written in a gold paint marker (its ink lighter along its top): who it's to small
 * at its top left, the autograph across it, the line under it and a heart, the names and the day small along its foot. Item 1252: glossy as
 * lacquer is (it was black with one faint band across): the room's light soft and wide over its top left, a streak of it across, its edges
 * bevelled (lit along its top and left, dark along its foot and right); its rule gold leaf's metal, a fine one inside it; the gold paint
 * metal lit across and standing up off the black (its shadow on the black to its lower right, its edge to the upper left lit) */
function signBlack(g: CanvasRenderingContext2D, [x, y, w, h]: number[], c: SignPiece) {
  const px = g.getTransform().a
  g.save()
  g.beginPath(); g.rect(x, y, w, h); g.clip()
  const bg = g.createLinearGradient(x, y, x + w, y + h)
  bg.addColorStop(0, '#26262c'); bg.addColorStop(0.45, '#111115'); bg.addColorStop(1, '#1a1a1f')
  g.fillStyle = bg; g.fillRect(x, y, w, h)
  // (the room's light in its lacquer: soft and wide from its top left, and a streak across it, a fainter one beside)
  const soft = g.createRadialGradient(x + w * 0.15, y + h * 0.05, 0, x + w * 0.15, y + h * 0.05, w * 0.75)
  soft.addColorStop(0, 'rgba(255,248,236,0.16)'); soft.addColorStop(0.5, 'rgba(255,248,236,0.05)'); soft.addColorStop(1, 'rgba(255,248,236,0)')
  g.fillStyle = soft; g.fillRect(x, y, w, h)
  const st = g.createLinearGradient(x, y, x + w, y + h)
  st.addColorStop(0.36, 'rgba(255,255,255,0)'); st.addColorStop(0.41, 'rgba(255,255,255,0.1)'); st.addColorStop(0.43, 'rgba(255,255,255,0.03)')
  st.addColorStop(0.47, 'rgba(255,255,255,0.07)'); st.addColorStop(0.55, 'rgba(255,255,255,0)')
  g.fillStyle = st; g.fillRect(x, y, w, h)
  // (its edges bevelled)
  g.lineWidth = 1.2
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(x + 0.6, y + h); g.lineTo(x + 0.6, y + 0.6); g.lineTo(x + w, y + 0.6); g.stroke()
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.moveTo(x + w - 0.6, y); g.lineTo(x + w - 0.6, y + h - 0.6); g.lineTo(x, y + h - 0.6); g.stroke()
  // (its rule: gold leaf's metal, lit across in bands; a fine one inside it)
  const metal = (x0: number, y0: number, x1: number, y1: number) => {
    const m = g.createLinearGradient(x0, y0, x1, y1)
    m.addColorStop(0, '#a37a2a'); m.addColorStop(0.2, '#f2d68a'); m.addColorStop(0.4, '#b98d3c'); m.addColorStop(0.6, '#f7e3a4'); m.addColorStop(0.8, '#a67c2e'); m.addColorStop(1, '#dcbc68')
    return m
  }
  g.strokeStyle = metal(x, y, x + w, y + h); g.lineWidth = 1.1; g.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11)
  g.lineWidth = 0.4; g.strokeRect(x + 8, y + 8, w - 16, h - 16)
  // (the gold paint: its body in the metal's shade, its shadow on the black to its lower right; then lit, the same a touch up and left)
  g.lineCap = 'round'; g.lineJoin = 'round'
  const write = () => {
    words(g, c.to, x + w * 0.09, y + h * 0.2, h * 0.085, 'left')
    signInto(g, autograph(c.sign, c.seed, c.cap, c.end), [x + w * 0.12, y + h * 0.24, w * 0.76, h * 0.42], 0.06, h * 0.024)
    const lw = words(g, c.lines[0], x + w / 2, y + h * 0.8, h * 0.072, 'center')
    if (c.doodle) doodle(g, c.doodle, x + w / 2 + lw / 2 + h * 0.07, y + h * 0.775, h * 0.08)
    words(g, `${c.name}  ${c.date}`, x + w / 2, y + h * 0.91, h * 0.05, 'center', true)
  }
  g.save()
  g.fillStyle = '#7c5a1e'; g.strokeStyle = '#7c5a1e'
  g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowOffsetX = 0.5 * px; g.shadowOffsetY = 0.7 * px; g.shadowBlur = 0.6 * px
  write()
  g.restore()
  const lit = metal(x + w * 0.1, y, x + w * 0.9, y + h)
  g.save(); g.translate(-0.35, -0.35); g.fillStyle = lit; g.strokeStyle = lit; write(); g.restore()
  g.restore()
}
/** a board of hinoki, its grain along it and a knot, its ends darker where it's handled; in a thick black marker: who it's to small at its
 * top left, the line big across its top, the autograph under it, a fish drawn in its corner, the name and the day along its foot. Item 1252:
 * a board that reads as wood (it was cream ruled with even lines, read as lined paper): lit from its top left and shaded to its lower right,
 * its edges planed round (lit along its top and left, dark along its foot and right); its grain flat-sawn, arches nested along its middle
 * and their arms out to its edges at uneven spacing and weight, each a dark ring with the pale wood of its year beside it, bending round the
 * knot (its rings round its dark heart); its pores; the marker's ink a touch soaked into it */
function signWood(g: CanvasRenderingContext2D, [x, y, w, h]: number[], c: SignPiece) {
  const rnd = seeded(c.seed), px = g.getTransform().a
  g.save()
  g.beginPath(); g.rect(x, y, w, h); g.clip()
  // (hinoki's pale gold, lit from its top left)
  const face = g.createLinearGradient(x, y, x + w * 0.7, y + h * 1.3)
  face.addColorStop(0, '#f1dcae'); face.addColorStop(0.5, '#e4c792'); face.addColorStop(1, '#cfaa72')
  g.fillStyle = face; g.fillRect(x, y, w, h)
  // (the knot, and the grain bending round it: pushed away from its heart, most a little off it)
  const kx = x + w * 0.88, ky = y + h * 0.19, kr = h * 0.05
  const bend = (bx: number, by: number) => {
    const dx = (bx - kx) / (kr * 4), dy = (by - ky) / (kr * 2.6)
    return Math.exp(-(dx * dx + dy * dy)) * Math.tanh((by - ky) / (kr * 0.8)) * kr * 1.5
  }
  // (one ring: the pale wood of its year beside it, then its dark line)
  const ring = (pts: SP[], wd: number, a: number) => {
    g.beginPath(); spline(g, pts.map(([u, v]) => [u, v + wd * 1.4] as SP), false)
    g.strokeStyle = `rgba(255,242,208,${a * 0.55})`; g.lineWidth = wd * 2.6; g.stroke()
    g.beginPath(); spline(g, pts, false)
    g.strokeStyle = `rgba(146,96,46,${a})`; g.lineWidth = wd; g.stroke()
  }
  // (flat-sawn: arches nested along its middle, opening to its right end; the outer ones' tips off its left end, their arms its long lines)
  const cy = y + h * 0.58, right = x + w + 6
  let d = h * 0.035
  for (let i = 0; i < 26 && d < h; i++) {
    const ax = x + w * (0.56 - i * 0.1) + (rnd() - 0.5) * 6
    const wd = 0.35 + rnd() * 0.65, a = 0.2 + rnd() * 0.22, ph = rnd() * 6
    const runs: SP[][] = []
    let run: SP[] = []
    for (let s = -1; s <= 1.0001; s += 0.01) {
      const X = ax + (right - ax) * s * s
      let Y = cy + d * s + Math.sin(X * 0.04 + ph) * 0.5
      Y += bend(X, Y)
      if (X < x - 4 || Y < y - 4 || Y > y + h + 4) { if (run.length > 1) runs.push(run); run = []; continue }
      run.push([X, Y])
    }
    if (run.length > 1) runs.push(run)
    for (const r of runs) ring(r, wd, a)
    d += h * (0.03 + rnd() * 0.025)
  }
  // (its pores, along the grain)
  g.strokeStyle = 'rgba(120,78,36,0.13)'; g.lineWidth = 0.3; g.beginPath()
  for (let k = 0, n = Math.round((w * h) / 28); k < n; k++) { const X = x + rnd() * w, Y = y + rnd() * h, l = 0.8 + rnd() * 2.4; g.moveTo(X, Y); g.lineTo(X + l, Y + (rnd() - 0.5) * 0.3) }
  g.stroke()
  // (the knot: its dark heart, its rings round it)
  g.save(); g.translate(kx, ky); g.scale(1.6, 1)
  const kn = g.createRadialGradient(0, 0, 0, 0, 0, kr)
  kn.addColorStop(0, '#5a3416'); kn.addColorStop(0.5, '#8a5a2c'); kn.addColorStop(1, 'rgba(160,110,60,0)')
  g.fillStyle = kn; g.beginPath(); g.arc(0, 0, kr, 0, Math.PI * 2); g.fill()
  g.lineWidth = 0.3
  for (const k of [0.5, 0.78, 1.05]) { g.strokeStyle = `rgba(110,66,30,${0.6 - k * 0.32})`; g.beginPath(); g.arc(0, 0, kr * k * 1.2, 0, Math.PI * 2); g.stroke() }
  g.restore()
  // (its ends darker where it's handled)
  const vg = g.createLinearGradient(x, 0, x + w, 0)
  vg.addColorStop(0, 'rgba(110,70,32,0.28)'); vg.addColorStop(0.07, 'rgba(110,70,32,0)'); vg.addColorStop(0.93, 'rgba(110,70,32,0)'); vg.addColorStop(1, 'rgba(110,70,32,0.3)')
  g.fillStyle = vg; g.fillRect(x, y, w, h)
  // (its edges planed round: lit along its top and left, dark along its foot and right, its arris a fine dark line)
  g.lineWidth = 1.4
  g.strokeStyle = 'rgba(255,246,222,0.75)'; g.beginPath(); g.moveTo(x + 0.7, y + h); g.lineTo(x + 0.7, y + 0.7); g.lineTo(x + w, y + 0.7); g.stroke()
  g.strokeStyle = 'rgba(112,70,30,0.55)'; g.beginPath(); g.moveTo(x + w - 0.7, y); g.lineTo(x + w - 0.7, y + h - 0.7); g.lineTo(x, y + h - 0.7); g.stroke()
  g.strokeStyle = 'rgba(70,44,20,0.6)'; g.lineWidth = 0.5; g.strokeRect(x + 0.25, y + 0.25, w - 0.5, h - 0.5)
  // (the marker: its ink a touch soaked into the wood at its edges)
  const ink = PENS[c.pen]
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round'
  g.globalAlpha = 0.94; g.shadowColor = 'rgba(28,24,20,0.55)'; g.shadowBlur = 0.7 * px
  words(g, c.to, x + w * 0.06, y + h * 0.17, h * 0.085, 'left')
  words(g, c.lines[0], x + w * 0.5, y + h * 0.38, h * 0.17, 'center')
  signInto(g, autograph(c.sign, c.seed, c.cap, c.end), [x + w * 0.14, y + h * 0.43, w * 0.58, h * 0.36], 0.12, h * 0.028)
  if (c.doodle) doodle(g, c.doodle, x + w * 0.85, y + h * 0.64, h * 0.17)
  words(g, c.name, x + w * 0.06, y + h * 0.92, h * 0.07, 'left', true)
  words(g, c.date, x + w * 0.94, y + h * 0.92, h * 0.06, 'right')
  g.restore()
}
/** a little shikishi dusted with gold (金砂子): thick in its top right corner and across its foot's left, thinning toward its middle, a few
 * squares of cut leaf; in a pink pen, round and quick: who it's to, the autograph big and climbing, hearts and a star, the line, the name and
 * the day */
function signGold(g: CanvasRenderingContext2D, [x0, y0, w0, h0]: number[], c: SignPiece) {
  const rnd = seeded(c.seed)
  g.save()
  goldLeaf(g, () => g.rect(x0, y0, w0, h0), x0, y0, w0, h0, c.seed)
  const x = x0 + 5, y = y0 + 5, w = w0 - 10, h = h0 - 10
  g.fillStyle = '#f8f1de'; g.fillRect(x, y, w, h)
  washi(g, x, y, w, h, c.seed + 1)
  for (let k = 0; k < 1100; k++) {
    const top = rnd() < 0.5
    const u = top ? 1 - Math.pow(rnd(), 2.2) * 0.8 : Math.pow(rnd(), 2.2) * 0.8
    const v = top ? Math.pow(rnd(), 2.2) * 0.55 : 1 - Math.pow(rnd(), 2.2) * 0.55
    g.fillStyle = `rgba(${200 + Math.floor(rnd() * 40)},${158 + Math.floor(rnd() * 40)},${64 + Math.floor(rnd() * 40)},${0.5 + rnd() * 0.5})`
    g.fillRect(x + u * w, y + v * h, 0.8 + rnd() * 1.2, 0.8 + rnd() * 1.2)
  }
  for (let k = 0; k < 8; k++) {
    const s = 3 + rnd() * 4
    g.save(); g.translate(x + (0.62 + rnd() * 0.34) * w, y + rnd() * 0.28 * h); g.rotate(rnd()); g.fillStyle = 'rgba(216,178,82,0.9)'; g.fillRect(-s / 2, -s / 2, s, s); g.restore()
  }
  const ink = PENS[c.pen]
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round'
  words(g, c.to, x + w * 0.08, y + h * 0.14, h * 0.072, 'left')
  // (a name in kana written large by hand, a little aslant, where a Latin one is a flourish (item 1137))
  if (/[^\x00-\x7f]/.test(c.sign)) { g.save(); g.translate(x + w * 0.46, y + h * 0.44); g.rotate(-0.1); words(g, c.sign, 0, 0, h * 0.17, 'center'); g.restore() }
  else signInto(g, autograph(c.sign, c.seed, c.cap, c.end), [x + w * 0.1, y + h * 0.2, w * 0.78, h * 0.44], 0.22, h * 0.03)
  if (c.doodle) { doodle(g, c.doodle, x + w * 0.86, y + h * 0.22, h * 0.1); doodle(g, c.doodle, x + w * 0.76, y + h * 0.13, h * 0.06) }
  doodle(g, 'star', x + w * 0.14, y + h * 0.66, h * 0.07)
  words(g, c.lines[0], x + w / 2, y + h * 0.79, h * 0.088, 'center')
  words(g, `${c.name}  ${c.date}`, x + w / 2, y + h * 0.93, h * 0.05, 'center', true)
  g.restore()
}
/** a tanzaku: its paper pale, its clouds (打曇り) drifting indigo down from its head and purple up from its foot, gold dust over it; a haiku
 * down it in the brush, in two columns, the second begun lower (散らし書き); the poet's name under it, a small seal */
function signTanzaku(g: CanvasRenderingContext2D, [x0, y0, w0, h0]: number[], c: SignPiece) {
  const rnd = seeded(c.seed)
  g.save()
  goldLeaf(g, () => g.rect(x0, y0, w0, h0), x0, y0, w0, h0, c.seed)
  const x = x0 + 2, y = y0 + 2, w = w0 - 4, h = h0 - 4
  g.fillStyle = '#f4efe3'; g.fillRect(x, y, w, h)
  washi(g, x, y, w, h, c.seed + 1)
  const tg = g.createLinearGradient(0, y, 0, y + h * 0.2); tg.addColorStop(0, 'rgba(40,62,130,0.9)'); tg.addColorStop(1, 'rgba(40,62,130,0)')
  g.fillStyle = tg; g.fillRect(x, y, w, h * 0.2)
  for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(40,62,130,0.12)'; g.beginPath(); g.ellipse(x + rnd() * w, y + h * (0.06 + rnd() * 0.13), w * (0.2 + rnd() * 0.3), h * 0.012, 0, 0, Math.PI * 2); g.fill() }
  const bg = g.createLinearGradient(0, y + h, 0, y + h * 0.86); bg.addColorStop(0, 'rgba(112,58,120,0.8)'); bg.addColorStop(1, 'rgba(112,58,120,0)')
  g.fillStyle = bg; g.fillRect(x, y + h * 0.86, w, h * 0.14)
  for (let k = 0; k < 10; k++) { g.fillStyle = 'rgba(112,58,120,0.1)'; g.beginPath(); g.ellipse(x + rnd() * w, y + h * (0.88 + rnd() * 0.08), w * (0.2 + rnd() * 0.3), h * 0.01, 0, 0, Math.PI * 2); g.fill() }
  for (let k = 0; k < 170; k++) { g.fillStyle = `rgba(212,172,80,${0.4 + rnd() * 0.5})`; g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd(), 1 + rnd()) }
  const ink = PENS[c.pen], s = w * 0.3
  brushDown(g, c.lines[0], x + w * 0.69, y + h * 0.23, s, ink)
  brushDown(g, c.lines[1] ?? '', x + w * 0.31, y + h * 0.31, s, ink)
  brushDown(g, c.name, x + w * 0.31, y + h * 0.75, s * 0.78, ink)
  seal(g, c.seal ?? c.name, x + w * 0.69, y + h * 0.8, s * 0.95, c.seed)
  g.restore()
}
/** a polaroid: its white frame, wider at its foot; a square print of the guest and the owner at the counter by night (item 1252: the bottles
 * on their shelf behind, a lantern's glow, lights' blurs, the counter's edge); signed across the print in silver, who it's to and the day in
 * the margin in the pen */
function signPolaroid(g: CanvasRenderingContext2D, [x, y, w, h]: number[], c: SignPiece) {
  g.save()
  const pp = g.createLinearGradient(x, y, x + w, y + h); pp.addColorStop(0, '#fbfaf6'); pp.addColorStop(1, '#ebe8e0')
  g.fillStyle = pp; g.fillRect(x, y, w, h)
  g.strokeStyle = 'rgba(120,118,110,0.3)'; g.lineWidth = 0.8; g.strokeRect(x + 0.4, y + 0.4, w - 0.8, h - 0.8)
  const fr = { x: x + 6, y: y + 6, w: w - 12, h: w - 12 }
  g.save(); g.beginPath(); g.rect(fr.x, fr.y, fr.w, fr.h); g.clip()
  const bg = g.createLinearGradient(0, fr.y, 0, fr.y + fr.h); bg.addColorStop(0, '#6a4428'); bg.addColorStop(1, '#2a1a10')
  g.fillStyle = bg; g.fillRect(fr.x, fr.y, fr.w, fr.h)
  bottleShelf(g, fr.x, fr.x + fr.w, fr.y + fr.h * 0.3, fr.h * 0.24, 7)
  const lg = g.createRadialGradient(fr.x + fr.w * 0.82, fr.y + fr.h * 0.16, 1, fr.x + fr.w * 0.82, fr.y + fr.h * 0.16, fr.w * 0.5)
  lg.addColorStop(0, 'rgba(255,200,120,0.85)'); lg.addColorStop(1, 'rgba(255,200,120,0)')
  g.fillStyle = lg; g.fillRect(fr.x, fr.y, fr.w, fr.h)
  for (const [bx, by, br] of [[0.12, 0.12, 0.07], [0.5, 0.08, 0.05], [0.66, 0.2, 0.06]] as const) bokeh(g, fr.x + fr.w * bx, fr.y + fr.h * by, fr.w * br, '255,220,160', 0.3)
  drawFolk(g, fr.x + fr.w * 0.32, fr.y + fr.h * 1.02, fr.h * 0.3, { id: 'photo-writer', role: 'server', look: { age: 'young', female: true }, peace: true,
    dress: { coat: '#c86a7a', collar: '#f4e8e0', neck: '#e8b0b8' } })
  drawFolk(g, fr.x + fr.w * 0.7, fr.y + fr.h * 1.02, fr.h * 0.3, { id: 'photo-owner', role: 'owner', look: { age: 'middle', female: false } })
  const cg = g.createLinearGradient(0, fr.y + fr.h * 0.88, 0, fr.y + fr.h); cg.addColorStop(0, '#a07048'); cg.addColorStop(0.25, '#7a5232'); cg.addColorStop(1, '#5a3a22')
  g.fillStyle = cg; g.fillRect(fr.x, fr.y + fr.h * 0.88, fr.w, fr.h * 0.12)
  g.restore()
  filmLook(g, fr, '', c.seed)
  g.strokeStyle = '#eef0f6'; g.fillStyle = '#eef0f6'; g.lineCap = 'round'; g.lineJoin = 'round'
  signInto(g, autograph(c.sign, c.seed, c.cap, c.end), [fr.x + fr.w * 0.08, fr.y + fr.h * 0.1, fr.w * 0.84, fr.h * 0.42], 0.18, fr.h * 0.03)
  const col = PENS[c.pen]
  g.fillStyle = col; g.strokeStyle = col
  words(g, `${c.to}　${c.lines[0] ?? ''}`, x + w / 2, y + h - 11, 6.8, 'center')
  words(g, `${c.name}　${c.date}`, x + w / 2, y + h - 3.2, 5, 'center', true)
  g.restore()
}

/** every character the pieces are written in, for the hand's letters to be asked for */
export const CARD_CHARS = [...new Set([...SIGN_PIECES.flatMap((c) => [c.to, c.name, ...c.lines, c.date, c.seal ?? '']), '0123456789.'].join(''))].join('')
/** each kind's painter */
const PAINT: Record<SignKind, (g: CanvasRenderingContext2D, r: number[], c: SignPiece) => void> = {
  shikishi: signShikishi, round: signRound, black: signBlack, polaroid: signPolaroid, wood: signWood, gold: signGold, tanzaku: signTanzaku,
}
