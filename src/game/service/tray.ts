// The square iron tray (角バット) by the owner at the fire (item 317, the owner's, 2026-11-18: 「開店的時候老闆的碗會收起來換成方形鐵盤，用來
// 放剛烤好的料理用的，就是會從那個方形鐵把鐵籤給收回來，然後料理部份再由服務員用夾子(會放在旁邊)夾到碗內給客人」). With the shop open the
// tasting bowl's put away and the tray set out in its place: what the owner takes off the fire is laid on it and its skewer drawn out there
// (into the used skewers' tray, to be washed); the floor's server, come for a customer's plate, lifts their food off it onto the plate with
// the tongs lying beside it, a piece at a time, and only then takes the plate up. Cooked for nobody (its customer gone), a piece is kept
// warm on it for the next who orders one. Shut, the tray's put away and the bowl's back.

/** what stands by the fire for what comes off it: the tasting bowl with the shop shut, the tray with it open */
export type BesideFire = 'bowl' | 'tray'
export const besideFire = (open: boolean): BesideFire => (open ? 'tray' : 'bowl')

/** how many pieces lie on the tray side by side at the most (one row, as many as the bowl holds; never one on another) */
export const TRAY_PLACES = 4
/** (item 1831) how wide its rack is, and the tasting bowl inside, for the row on it; and the air left between two lying side by side (the
 * fire's metres) */
export const TRAY_WIDE = 1.0, BOWL_WIDE = 0.74, ROW_AIR = 0.012

/** (item 2024) the tasting bowl's inside, out from its middle (of its radius) to its rim: how high its face is there over its foot (shops/grill/roasting/serving's TasteBowl is turned from it) */
export const BOWL_IN: readonly (readonly [number, number])[] = [[0, 0.024], [0.4, 0.024], [0.66, 0.05], [0.9, 0.11], [0.98, 0.158]]
/** how high over the bowl's foot a thing's origin is for it to lie in it, or across its rim, none of it through its side: its every point (`pts`: along the bowl, up, across it, about its origin; `n` of them), its
 * origin `along` and `across` from the bowl's middle */
export function bowlRest(pts: ArrayLike<number>, n: number, along: number, across: number, radius: number): number {
  let up = 0
  for (let i = 0; i < n * 3; i += 3) {
    const r = Math.hypot(pts[i] + along, pts[i + 2] + across) / radius, k = BOWL_IN.findIndex(([out]) => r <= out)
    // (over its rim, as wide as it's thick; past it, the table)
    const face = k === 0 ? BOWL_IN[0][1] : k > 0 ? BOWL_IN[k - 1][1] + ((BOWL_IN[k][1] - BOWL_IN[k - 1][1]) * (r - BOWL_IN[k - 1][0])) / (BOWL_IN[k][0] - BOWL_IN[k - 1][0]) : r < 1.03 ? BOWL_IN[BOWL_IN.length - 1][1] : 0
    up = Math.max(up, face - pts[i + 1])
  }
  return up
}

/** (item 1831) what lies in a row: how far its middle is across it from the row's, and how wide it is */
export type InRow = { x: number; w: number }

/**
 * (Item 1831: the food is up to 33 cm across now, a yakitori 15; they lay 19 cm apart whatever they were, a fish on the next one's side) Where
 * the next one, `w` wide, goes in a row `wide` across with `there` lying in it: the first gap it fits in, against what's beside it; with room
 * for it in all but in no one gap, what's there is moved along to close up (`there`: where each is to be), it at the end; null, no room
 */
export function rowPlace(there: readonly InRow[], w: number, wide: number): { x: number; there: number[] } | null {
  const start = -wide / 2, stay = there.map((o) => o.x)
  if (!there.length) return { x: start + Math.min(w, wide) / 2, there: stay }
  if (there.reduce((s, o) => s + o.w + ROW_AIR, w) > wide + 1e-6) return null
  const order = there.map((_, i) => i).sort((a, b) => there[a].x - there[b].x)
  let at = start
  for (const i of order) {
    const { x, w: o } = there[i]
    if (x - o / 2 - at >= w + ROW_AIR - 1e-6) return { x: at + w / 2, there: stay }
    at = Math.max(at, x + o / 2 + ROW_AIR)
  }
  if (start + wide - at >= w - 1e-6) return { x: at + w / 2, there: stay }
  at = start
  for (const i of order) { stay[i] = at + there[i].w / 2; at += there[i].w + ROW_AIR }
  return { x: at + w / 2, there: stay }
}

/**
 * Where a piece just done goes on the tray (or in the tasting bowl: `wide`), `w` wide, with `there` on it: rowPlace's, no more than
 * TRAY_PLACES of them. No room, the oldest of what's kept warm (`warm`: which of `there`, the oldest first) are eaten by the staff to make
 * some for a customer's (`eat`), no more of them than need be; and with none of those left, null: it waits by the fire till there's room
 */
export function trayPlace(there: readonly InRow[], w: number, warm: readonly number[] = [], wide = TRAY_WIDE): { x: number; there: number[]; eat: number[] } | null {
  for (let e = 0; e <= warm.length; e++) {
    const eat = warm.slice(0, e), left = there.map((_, i) => i).filter((i) => !eat.includes(i))
    const r = left.length < TRAY_PLACES ? rowPlace(left.map((i) => there[i]), w, wide) : null
    if (r) return { x: r.x, there: there.map((o, i) => (left.includes(i) ? r.there[left.indexOf(i)] : o.x)), eat }
  }
  return null
}

/** the tongs: how long the server takes to lift a piece off the tray onto the plate (s), and to take them up first (quick, as a server
 * does it: at 0.55 a piece the floor's servers stood at the plating place long enough that the plates left at the seats waited a quarter
 * longer to be cleared, tests/e2e/flowhealth.mjs) */
export const TONG_S = 0.45
export const TONG_TAKE_S = 0.25
/** when each of a plate's `n` pieces leaves the tray, in seconds from the server's being there: the tongs taken up, then one after another */
export const tongTimes = (n: number) => Array.from({ length: n }, (_, k) => TONG_TAKE_S + k * TONG_S)

/** whether the server can take the plate up: nothing of its food left on the tray, nothing in the air on its way to it */
export const plateGoes = (onTray: number, flying: number) => onTray === 0 && flying === 0
