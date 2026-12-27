import * as THREE from 'three'
import { clearInk } from '@/scene/render/inkHull'
import type { DrinkId } from '@/shops/grill/bar'
import { DRINK_SCALE, KIND_OF, shapeOf, soju } from './drinkKinds'
import { BOTTLE_GEO, BOTTLE_SHAPE, LITE_FAR_PTS, LITE_GEO, LITE_PTS, PACK } from './bottleGeometry'

/**
 * (item 1830, the owner's 「飲料櫃裡的所有飲品都要加上黑線（描線），因為它們是可以互動的物件」) The shop's ink line round every drink: each
 * drink's own shut shape, drawn as scene/render/inkHull's clearInk draws a line round what's seen through (its own faces toward the eye first,
 * for their depth only, then its hull behind them): most of them are glass or clear plastic, and a plain hull would show dark all through them.
 * As wide on every one of them (`DRINK_LINE`, the shop's metres), whatever size each is drawn (DRINK_SCALE).
 *
 * The line's pushed out in the shape itself, not in the shader (its material's width is nought): a drink taken from the shelves is put away in
 * their batch by its points drawn in to one (StaticBatch's show()), and a line pushed out after that would be left there as a dark speck.
 * Its material's program is the water bottle's (item 1810), so there's none more to make.
 */
export const DRINK_LINE = 0.002
export const DRINK_INK = clearInk(0)
/** the order the lines are drawn in: after everything see-through that has none of its own (the drinks' glass, what's in them), so no glass is
 * cut by their depth; before the fridge's own door, whose glare lies over them as over the drinks (`DOOR_ORDER`); before steam and cold mist */
export const LINE_ORDER = 0.5, DOOR_ORDER = 0.75

/** a turned shape's rings, from its foot up: how far out, how high */
type Ring = readonly [number, number]
type Shape = { pos: number[]; nor: number[]; idx: number[] }
/** how a part's hull ends: its foot left on what it stands on (`stands`) or shut under it; an end `open` where another part goes over it */
type Ends = { stands?: boolean; openFoot?: boolean; openTop?: boolean }

/** which way a stretch between two rings faces: out and up */
const facing = (a: Ring, b: Ring): Ring => { const r = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(r, y) || 1; return [y / d, -r / d] }
/** rings pushed out by `w` square to the stretches either side of each (a shut end's own face one of them) */
function pushed(rings: readonly Ring[], w: number, { stands = false, openFoot = false, openTop = false }: Ends): Ring[] {
  return rings.map((p, i): Ring => {
    const under = i > 0 ? facing(rings[i - 1], p) : null, over = i < rings.length - 1 ? facing(p, rings[i + 1]) : null
    const a = under ?? (stands || openFoot ? over! : ([0, -1] as Ring)), b = over ?? (openTop ? under! : ([0, 1] as Ring))
    const k = w / Math.max(0.6, 1 + a[0] * b[0] + a[1] * b[1])
    // (nothing of it under what it stands on: its first ring's height is its foot's)
    const y = p[1] + (a[1] + b[1]) * k
    return [p[0] + (a[0] + b[0]) * k, stands ? (i ? Math.max(rings[0][1], y) : p[1]) : y]
  })
}
/** a ring's points, `sides` round as three's own turned shapes have them; `n`: 1 the hull's, 0 those drawn for their depth only (clearInk
 * tells them apart by their normals) */
function ring(s: Shape, [r, y]: Ring, sides: number, n: 0 | 1) {
  const from = s.pos.length / 3
  for (let k = 0; k < sides; k++) {
    const a = (k / sides) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a)
    s.pos.push(r * x, y, r * z)
    s.nor.push(n * x, 0, n * z)
  }
  return from
}
/** the faces between two rings, facing out (or in: `inward`) */
function wall(s: Shape, lo: number, hi: number, sides: number, inward = false) {
  for (let k = 0; k < sides; k++) {
    const j = (k + 1) % sides, a = lo + k, b = lo + j, c = hi + j, d = hi + k
    if (inward) s.idx.push(a, c, b, a, d, c)
    else s.idx.push(a, b, c, a, c, d)
  }
}
/** a ring shut across, facing up or down: a ladder of faces from side to side, none turned round a point in its middle (the low-poly rule) */
function shut(s: Shape, from: number, sides: number, up: boolean) {
  let lo = 0, hi = sides - 1
  const face = (a: number, b: number, c: number) => (up ? s.idx.push(from + a, from + b, from + c) : s.idx.push(from + a, from + c, from + b))
  while (hi - lo > 1) {
    face(lo, lo + 1, hi)
    lo++
    if (hi - lo > 1) { face(lo, hi - 1, hi); hi-- }
  }
}
/** a turned part's hull */
function hull(s: Shape, rings: readonly Ring[], sides: number, w: number, ends: Ends = {}) {
  const at = pushed(rings, w, ends).map((r) => ring(s, r, sides, 1))
  if (!ends.openFoot) shut(s, at[0], sides, false)
  for (let i = 1; i < at.length; i++) wall(s, at[i - 1], at[i], sides)
  if (!ends.openTop) shut(s, at[at.length - 1], sides, true)
}
/** a see-through part's own faces, for their depth: what of the hull is behind them isn't drawn; `foot`: its foot too, for one that's tipped up (item 2027: poured at the shrine, the sake's
 * showed the line's inside through it, a black disc; a customer's, drunk from, the same) */
function solid(s: Shape, rings: readonly Ring[], sides: number, foot: boolean) {
  const at = rings.map((r) => ring(s, r, sides, 0))
  if (foot) shut(s, at[0], sides, true)
  for (let i = 1; i < at.length; i++) wall(s, at[i - 1], at[i], sides, true)
}
/** a brick's hull, `x` by `z` (half of each way) from `y0` up to `y1`, its upright edges cut by `c`; its foot shut or not */
function brick(s: Shape, x: number, z: number, y0: number, y1: number, c: number, foot: boolean) {
  const P = c > 0 ? [[x - c, z], [x, z - c], [x, c - z], [x - c, -z], [c - x, -z], [-x, c - z], [-x, z - c], [c - x, z]] : [[x, z], [x, -z], [-x, -z], [-x, z]]
  const from = [y0, y1].map((y) => {
    const f = s.pos.length / 3
    for (const [px, pz] of P) { const d = Math.hypot(px, pz); s.pos.push(px, y, pz); s.nor.push(px / d, 0, pz / d) }
    return f
  })
  wall(s, from[0], from[1], P.length)
  if (foot) shut(s, from[0], P.length, false)
  shut(s, from[1], P.length, true)
}

/** how far off the shelf (or the table) the line's foot lies, so the two aren't in one plane */
const FOOT = 0.0006
/** which of a drink's drawings the line's for: the shelf's front one, the plainer one behind it (both DrinkBottleLite's; those further back
 * are pictures, their lines drawn in them: bottles.tsx), and the full one out of the fridge (DrinkBottle); that one `open`, its cap off (item 1947), and its `cap` by itself */
export type LineOf = 'front' | 'back' | 'full' | 'open' | 'cap'
const LINES = new Map<string, THREE.BufferGeometry>()
/** the line round a drink, at the size and turned the way it stands in the shop (made once each) */
export function drinkLine(id: DrinkId, of: LineOf): THREE.BufferGeometry {
  const key = `${id}|${of}`
  let g = LINES.get(key)
  if (g) return g
  const s: Shape = { pos: [], nor: [], idx: [] }
  const k = DRINK_SCALE[id], w = DRINK_LINE / k, foot = FOOT / k
  const kind = KIND_OF[id], shaped = shapeOf(id)
  const lid = of === 'cap' ? lidOf(id) : null
  if (of === 'cap') { if (lid) hull(s, lid.map(([r, y], i): Ring => [r, i ? y : y + foot]), 12, w, { stands: true }) }
  else if (shaped) bottle(s, id, shaped, of, w, foot)
  else if (kind === 'can') can(s, of, w, foot)
  else if (kind === 'small') little(s, of, w, foot)
  else pack(s, of, w, foot)
  g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3))
  g.setIndex(s.idx)
  // (turned a quarter round, as the drink itself is: its label to the door)
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2).scale(new THREE.Vector3(k, k, k)))
  g.computeBoundingSphere()
  LINES.set(key, g)
  return g
}

const turnedOf = (g: THREE.BufferGeometry) => (g as THREE.LatheGeometry).parameters.points.map((p): Ring => [p.x, p.y])
const bandOf = (g: THREE.BufferGeometry, y: number) => { const p = (g as THREE.CylinderGeometry).parameters; return { rt: p.radiusTop, rb: p.radiusBottom, lo: y - p.height / 2, hi: y + p.height / 2 } }
/** (item 1947) a bottle's cap by itself, where it is on it, as rings up its side (the drink's own size): a screw cap out to its ribs, the milk's paper cap and its skirt, a foil lid,
 * the ramune's plug; none, a can or a pack */
function lidOf(id: DrinkId): Ring[] | null {
  const shaped = shapeOf(id)
  if (KIND_OF[id] === 'small') return [[0.0155, 0.072], [0.0155, 0.076]]
  if (!shaped) return null
  if (shaped === 'ramune') { const b = bandOf(BOTTLE_GEO.ramuneCap, 0.182); return [[b.rb, b.lo], [b.rt, b.hi]] }
  const of = BOTTLE_SHAPE[shaped], b = bandOf(of.cap, of.capY), r = b.rb * (of.cap.parameters.radialSegments === 16 ? 1.04 : 1)
  const skirt = shaped === 'milk' && of.foil ? bandOf(of.foil, of.foilY) : null
  return skirt ? [[skirt.rb, skirt.lo], [r, b.lo], [r, b.hi]] : [[r, b.lo], [r, b.hi]]
}
const SIZES = new Map<string, { r: number; lo: number; hi: number }>()
/** (item 1947) how far out a drink is at its widest, and from where up to where its cap is, as it stands in the shop (m) */
export function bottleSize(id: DrinkId) {
  let s = SIZES.get(id)
  if (!s) {
    const k = DRINK_SCALE[id], lid = lidOf(id), g = drinkLine(id, 'open')
    g.computeBoundingBox()
    SIZES.set(id, s = { r: g.boundingBox!.max.x - DRINK_LINE, lo: (lid ? lid[0][1] : 0) * k, hi: (lid ? lid[lid.length - 1][1] : 0) * k })
  }
  return s
}
/** a bottle: its glass from its foot up to its cap, out as far as its label and the foil or the paper round its neck; its cap over that (`open`: up to its mouth, no cap) */
function bottle(s: Shape, id: DrinkId, shaped: keyof typeof LITE_PTS, of: LineOf, w: number, foot: number) {
  const lite = LITE_GEO[shaped], open = of === 'open', full = open || of === 'full', whole = full && shaped !== 'ramune' ? BOTTLE_SHAPE[shaped] : null
  const sides = full ? 8 : of === 'back' ? 6 : 7
  const pts: readonly Ring[] = full ? turnedOf(whole ? whole.body : BOTTLE_GEO.ramune) : of === 'back' ? LITE_FAR_PTS[shaped] : LITE_PTS[shaped]
  const label = (whole ? whole.label : lite.label).parameters.radiusTop
  // (its cap: how wide, from where up to where, how many round)
  const lid = whole ? bandOf(whole.cap, whole.capY) : full ? bandOf(BOTTLE_GEO.ramuneCap, 0.182) : { rb: 0.013 * lite.capR, lo: lite.capY - 0.005 * lite.capR, hi: lite.capY + 0.005 * lite.capR }
  // (a screw cap's ribs stand out a twenty-fifth of it: bottleGeometry's ribbedCap)
  const capR = whole && whole.cap.parameters.radialSegments === 16 ? lid.rb * 1.04 : lid.rb
  const neck = whole ? whole.foil && !(open && shaped === 'milk') && bandOf(whole.foil, whole.foilY) : !full && of === 'front' && !soju(id) && lite.collar ? bandOf(lite.collar.geo, lite.collar.y) : null
  // (its glass's rings from its foot up to where it goes in under its cap; not the ribs between its widest ones)
  const wide = Math.max(...pts.map(([r]) => r)), first = pts.findIndex(([r]) => r === wide), last = pts.findLastIndex(([r]) => r === wide)
  const glass: Ring[] = []
  for (const [i, [r, y]] of pts.entries()) {
    if (r === 0 || (i > first && i < last)) continue
    if (!open && y >= lid.lo - 1e-6) { const [r0, y0] = glass[glass.length - 1]; glass.push([r0 + ((lid.lo - y0) / Math.max(1e-6, y - y0)) * (r - r0), lid.lo]); break }
    glass.push([r, glass.length ? y : foot])
  }
  solid(s, glass, sides, full)
  hull(s, glass.map(([r, y]): Ring => {
    if (r === wide) return [Math.max(r, label), y]
    // (at the band round its neck, or a hair off either end of it: as far out as the band there)
    if (!neck || y < neck.lo - 0.003 || y > neck.hi + 0.003) return [r, y]
    return [Math.max(r, neck.rb + (neck.rt - neck.rb) * THREE.MathUtils.clamp((y - neck.lo) / (neck.hi - neck.lo), 0, 1)), y]
  }), sides, w, { stands: true, openTop: !open })
  if (!open) hull(s, [[capR, lid.lo], [capR, lid.hi]], full ? 12 : of === 'back' ? 6 : 8, w)
}
/** a can: its print, and its lid's shoulder drawn in to its rim */
function can(s: Shape, of: LineOf, w: number, foot: number) {
  if (of === 'full' || of === 'open') { hull(s, [[0.0168, foot], [0.0198, 0.004], [0.0215, 0.011], [0.0215, 0.081], [0.0187, 0.0928], [0.0181, 0.0935]], 8, w, { stands: true }); return }
  const r = LITE_GEO.canLabel.parameters.radiusTop
  if (of === 'back') { hull(s, [[r, foot], [0.0214, 0.0884], [0.0181, 0.0935]], 6, w, { stands: true }); return }
  // (its print seven round, its lid eight: a hull each, the lid's down over the print's top)
  hull(s, [[r, foot], [r, 0.0884]], 7, w, { stands: true, openTop: true })
  hull(s, [[0.0214, 0.086], [0.0214, 0.0884], [0.0181, 0.0935]], 8, w, { openFoot: true })
}
/** the little cultured milk bottle: its waist, its foil lid */
function little(s: Shape, of: LineOf, w: number, foot: number) {
  const back = of === 'back'
  hull(s, back ? [[0.016, foot], [0.017, 0.02], [0.013, 0.036], [0.0155, 0.076]] : [[0.016, foot], [0.017, 0.02], [0.013, 0.036], [0.016, 0.056], of === 'open' ? [0.015, 0.072] : [0.0155, 0.076]],
    back ? 6 : 8, w, { stands: true })
}
/** a paper pack: its brick, the fin sealed along its top */
function pack(s: Shape, of: LineOf, w: number, foot: number) {
  brick(s, PACK.d / 2 + w, PACK.w / 2 + w, foot, PACK.h + w, of === 'back' ? 0 : 0.0022, true)
  brick(s, 0.0013 / 2 + w, (PACK.w - 0.002) / 2 + w, PACK.h, PACK.h + 0.0034 + w, 0, false)
}
