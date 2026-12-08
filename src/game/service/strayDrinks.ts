import { roomFor, type Places } from '@/game/stock/drinkStock'

/**
 * (items 1299, 1303: the owner's 「若他發現地上有其他飲品他會放回去」「服務員看到也會把飲料放回去，並低咕唸」) A drink left lying on the
 * floor (taken out of its fridge by the player and dropped or thrown there, not broken) is taken up by the owner serving the floor or one of
 * the floor's servers, empty-handed, and put back in its fridge: nobody's bought it, so the shop's stock is as it was, the drink only back
 * where it's kept.
 */

/** what a drink that's out says of itself (bar.ts's FRIDGE_STOCK.out): set down on a table (`w`); still falling (`fy`), sliding (`vx`,
 * `vz`) or tumbling (`spin`); gone over and not lying still yet (`tipped`, no `lift` yet); someone's on it (`by`); the player has it (`drag`) */
export type StrayLike = { w?: unknown; fy?: number; vx?: number; vz?: number; spin?: number; tipped?: boolean; lift?: number; by?: number; drag?: boolean }

/** whether it's lying (or standing) still on the floor with nobody on it: free to be taken up. One on a table is left (the player may have
 * set it there for the boss, or a guest); one still on the move, or in the player's hand, waits till it's still */
export const strayReady = (o: StrayLike) => o.w === undefined && o.fy === undefined && o.vx === undefined && o.vz === undefined && o.spin === undefined
  && (!o.tipped || o.lift !== undefined) && o.by === undefined && !o.drag

/**
 * Where it goes back, in its fridge's places (`home`: the drink each is meant for): the place it was taken out of (`from`) while that's still
 * its kind's and has room for it; else a place of its own kind standing empty (none of it there for a customer to take: item 541's first
 * concern too); else in among the others of its kind with room, those on its own shelf first. Null: every place of its kind is full (the
 * stock keeper's filled them meanwhile): not put somewhere it isn't kept, a cola among the teas (a muddle the owner had straightened out
 * before: one kind to a shelf); the other fridge tried (strayHomeOf), and that full too, put away with the back stock in the stock room
 */
export function strayPlace<T extends string>(p: Places<T>, home: readonly (readonly (T | null)[])[], id: T, from?: readonly [number, number]): [number, number] | null {
  if (from) {
    const [r, k] = from, there = p.rows[r]?.[k]
    if (there !== undefined && (home[r]?.[k] === id || there === id) && roomFor(p, r, k, id) > 0) return [r, k]
  }
  let gap: [number, number] | null = null, own: [number, number] | null = null, any: [number, number] | null = null
  p.rows.forEach((row, r) => row.forEach((there, k) => {
    if (roomFor(p, r, k, id) <= 0) return
    if (there === null) { if (home[r]?.[k] === id) gap ??= [r, k] }
    else if (home[r]?.[k] === id) own ??= [r, k]
    else any ??= [r, k]
  }))
  return gap ?? own ?? any
}

/**
 * (item 1299) which fridge it goes back to, and where in it: its own (`own`, the one it was taken out of if that keeps its kind; `from`, the
 * place it came out of there) first, then any other that keeps its kind too (the two fridges share some kinds); null: no room for it in any
 * (put away in the stock room: in a real shop it isn't left lying on the floor, nor pushed in among another kind)
 */
export function strayHomeOf<T extends string>(fridges: readonly { p: Places<T>; home: readonly (readonly (T | null)[])[] }[], own: number, id: T,
  from?: readonly [number, number]): [number, number, number] | null {
  for (let i = 0; i < fridges.length; i++) {
    const n = i === 0 ? own : i <= own ? i - 1 : i, f = fridges[n]
    if (!f || (i > 0 && !f.home.some((row) => row.includes(id)))) continue
    const to = strayPlace(f.p, f.home, id, i === 0 ? from : undefined)
    if (to) return [n, to[0], to[1]]
  }
  return null
}

/** whether a picker says something over this one, the `nth` of their round (from 0): over the first, and every third after it. A mutter now
 * and then, to themselves, not at every bottle */
export const strayMutters = (nth: number) => nth % 3 === 0

/**
 * (item 1346, the owner's 「老闆跟員工都有一定的偵測範圍，根據這範圍來行事」: two bottles dropped side by side and he went to and from the
 * fridges twice for them) how far round the one they go to take up a picker sees the others lying (the bar's units, a metre or so each: both
 * fridges' fronts, 1.75 across, the aisle before them): one there is taken up on the same round in the other hand, not left for a second trip
 */
export const STRAY_REACH = 2

/**
 * (item 1346) of the others lying on the floor (`others`: where each lies; null one that isn't to be taken up now, someone's on it or it has
 * nowhere to go), the one taken up along with the first (`first`, where it lies) in the other hand: the nearest to it within `reach`. Two
 * hands, two bottles: any more wait for the next round. -1 none
 */
export function strayPair(first: { x: number; z: number }, others: readonly ({ x: number; z: number } | null)[], reach = STRAY_REACH): number {
  let best = -1, bd = reach
  others.forEach((o, i) => {
    if (!o) return
    const d = Math.hypot(o.x - first.x, o.z - first.z)
    if (d <= bd) { bd = d; best = i }
  })
  return best
}
