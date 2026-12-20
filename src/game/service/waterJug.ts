/**
 * (item 1777, the owner's 「…放入飲水機上面做結合，記得他有容升數，是會用完。」) The water dispenser's bottle: a 20 L one stood upside down on
 * its seat, feeding the dispenser's own tank under the taps (TANK_LITRES) as that's drawn down. A paper cup's a quarter of a litre (as the
 * water meter had it, item 1716), so a bottle's 80 cups. As a cup's drawn from the tank as much comes down into it from the bottle, air going
 * up into the bottle in its place: the glug, a bubble at a time. The bottle empty, the tank's still good for its last few cups; once they're
 * gone too the taps give nothing. The stock keeper changes an empty bottle for a full one from the spares in stock (game/stock/jugStock,
 * guestbar/stocker), before the tank's dry if he's free; with no spare there's none to put on, and the stock's to be ordered. How much is
 * in each is kept with the save (JUG_KEY): the bottled water isn't the mains', and isn't on the water meter.
 */

/** a bottle's litres, full */
export const JUG_LITRES = 20
/** what the dispenser's tank holds above its taps (litres): a full one's four cups, the last ones out once the bottle's empty */
export const TANK_LITRES = 1
/** a paper cup of water (litres) */
export const CUP_LITRES = 0.25
/** cups a bottle's good for */
export const JUG_CUPS = Math.round(JUG_LITRES / CUP_LITRES)
/** (localStorage) the bottle and the tank, as they're left */
export const JUG_KEY = 'jgs-water-jug-1'

/** what's in the bottle on the seat and in the tank under the taps (litres) */
export type Jug = { bottle: number; tank: number }
/** a new shop's: a full bottle on it, the tank full from the one before */
export const freshJug = (): Jug => ({ bottle: JUG_LITRES, tank: TANK_LITRES })

const EPS = 1e-6
/** the bottle's run dry (nothing more comes down from it) */
export const bottleEmpty = (j: Jug) => j.bottle < EPS
/** a cup can be drawn (the tank has a cup's worth above its taps) */
export const canPour = (j: Jug) => j.tank >= CUP_LITRES - EPS
/** cups left, the tank's and the bottle's */
export const cupsLeft = (j: Jug) => Math.floor((Math.max(0, j.bottle) + Math.max(0, j.tank)) / CUP_LITRES + EPS)

/**
 * A cup drawn at a tap: out of the tank, and as much down into the tank from the bottle as it has room for (`fed`, the litres that glug down;
 * none once the bottle's empty). With less than a cup in the tank nothing comes out (`poured` false) and nothing changes.
 */
export function drawCup(j: Jug): { jug: Jug; poured: boolean; fed: number } {
  if (!canPour(j)) return { jug: j, poured: false, fed: 0 }
  const tank = j.tank - CUP_LITRES
  const fed = Math.max(0, Math.min(j.bottle, TANK_LITRES - tank))
  return { jug: { bottle: j.bottle - fed, tank: tank + fed }, poured: true, fed }
}

/** a new bottle seated (`litres` in it, a full one's): the tank topped up from it straight away (`fed`, the litres that glug down) */
export function seatBottle(j: Jug, litres = JUG_LITRES): { jug: Jug; fed: number } {
  const fed = Math.max(0, Math.min(litres, TANK_LITRES - j.tank))
  return { jug: { bottle: litres - fed, tank: j.tank + fed }, fed }
}

/** what's to be done about the bottle: changed (it's empty and there's a spare in stock), the stock ordered (empty, none spare), or nothing */
export function jugWants(j: Jug, spares: number): 'swap' | 'restock' | null {
  if (!bottleEmpty(j)) return null
  return spares > 0 ? 'swap' : 'restock'
}

/** how full the bottle looks (0 empty .. 1 full) */
export const jugLevel = (j: Jug) => Math.max(0, Math.min(1, j.bottle / JUG_LITRES))
/** the litres in the bottle as the tip shows them: to a tenth, never more than a full one */
export const litresShown = (j: Jug) => (Math.round(Math.max(0, Math.min(JUG_LITRES, j.bottle)) * 10) / 10).toFixed(1)

/** the save's text for it */
export const jugText = (j: Jug) => JSON.stringify({ bottle: Math.round(j.bottle * 1000) / 1000, tank: Math.round(j.tank * 1000) / 1000 })
/** what was saved, read back: anything missing, broken or out of reason read as a new shop's (a full bottle, a full tank) */
export function readJug(text: string | null | undefined): Jug {
  if (!text) return freshJug()
  try {
    const v = JSON.parse(text) as { bottle?: unknown; tank?: unknown }
    const b = v?.bottle, t = v?.tank
    if (typeof b !== 'number' || typeof t !== 'number' || !Number.isFinite(b) || !Number.isFinite(t)) return freshJug()
    if (b < -EPS || b > JUG_LITRES + EPS || t < -EPS || t > TANK_LITRES + EPS) return freshJug()
    return { bottle: Math.max(0, Math.min(JUG_LITRES, b)), tank: Math.max(0, Math.min(TANK_LITRES, t)) }
  } catch {
    return freshJug()
  }
}

// ------------------------------------------------------------------------------------------------ the water's height in the bottle
/** a turned shape's profile: its rings' radii and heights (from its foot up), as the bottle's water was turned (blender/waterbottle.py) */
export type Rings = readonly (readonly [number, number])[]

/** the water's volume between two heights of the turned shape (its rings' frusta, cut to [lo, hi]; π r² for a round's area: the shape's
 * own polygon's area is that times a constant, the same for every ring, so its shares of the whole are the same) */
export function volumeBetween(rings: Rings, lo: number, hi: number): number {
  let v = 0
  for (let i = 0; i + 1 < rings.length; i++) {
    const [r0, h0] = rings[i], [r1, h1] = rings[i + 1]
    if (h1 <= h0) continue
    const a = Math.max(lo, h0), b = Math.min(hi, h1)
    if (b <= a) continue
    const ra = r0 + ((r1 - r0) * (a - h0)) / (h1 - h0), rb = r0 + ((r1 - r0) * (b - h0)) / (h1 - h0)
    v += (Math.PI * (b - a) * (ra * ra + ra * rb + rb * rb)) / 3
  }
  return v
}

/**
 * The height the water's surface is at with `share` of the shape full (0..1), true to the volume: from its top end (`fromTop`: the bottle
 * upside down on its seat, the water down in its neck and shoulder) or from its foot (stood up). Found by halving (it's asked as the water
 * goes down, not every frame).
 */
export function surfaceAt(rings: Rings, share: number, fromTop: boolean): number {
  const lo = rings[0][1], hi = rings[rings.length - 1][1]
  const k = Math.max(0, Math.min(1, share))
  if (k <= 0) return fromTop ? hi : lo
  if (k >= 1) return fromTop ? lo : hi
  const want = k * volumeBetween(rings, lo, hi)
  let a = lo, b = hi
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2
    const v = fromTop ? volumeBetween(rings, m, hi) : volumeBetween(rings, lo, m)
    // (from the top: the surface lower the more there is; from the foot, higher)
    if ((v > want) === fromTop) a = m
    else b = m
  }
  return (a + b) / 2
}

/** the turned shape's radius at a height (its rings' straight lines between them; past its ends, its end's) */
export function radiusAt(rings: Rings, h: number): number {
  if (h <= rings[0][1]) return rings[0][0]
  for (let i = 0; i + 1 < rings.length; i++) {
    const [r0, h0] = rings[i], [r1, h1] = rings[i + 1]
    if (h <= h1) return h1 > h0 ? r0 + ((r1 - r0) * (h - h0)) / (h1 - h0) : r1
  }
  return rings[rings.length - 1][0]
}
