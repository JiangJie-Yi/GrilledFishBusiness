// (item 2032, the owner's 「特殊魚貨可拿來料理自己吃(提升最大精神值)、烤給員工犒賞(提升親密值)」) A meal of a rare fish as it stands on the tables just now, between those who play it: his fire puts the
// fish on the platter on his table (Roasting's runSelfGrill), he carries it round to the bar and has his (guestbar/ownerMeal), the crew gather to theirs (staff/crewGather); drawn by
// guestbar/BarMeal, all of it, wherever it is. How far the meal's got: stock/specialNow.
import * as THREE from 'three'
import type { SpecialId } from '@/data/specialFish'
import { keep } from '@/game/system/hotKeep'
import type { Seat } from '@/shops/grill/bar'

/** one thing: there to be seen, where and which way (the world's), how big of its own size */
export type Thing = { on: boolean; at: THREE.Vector3; q: THREE.Quaternion; k: number }
export const thing = (): Thing => ({ on: false, at: new THREE.Vector3(), q: new THREE.Quaternion(), k: 1 })
/** what's before one of them: a little dish, their helping, what's at their chopsticks' tips; the owner's cup of sake */
export type Setting = { dish: Thing; food: Thing; bite: Thing; sticks: Thing; cup: Thing }
export const setting = (): Setting => ({ dish: thing(), food: thing(), bite: thing(), sticks: thing(), cup: thing() })

export const MEAL = keep(import.meta.hot, 'MEAL_NOW', {
  /** the bar as it's laid (BarMeal's): the frame it's all put in, its places */
  bar: null as { frame: THREE.Object3D; seats: readonly Seat[] } | null,
  /** the platter: the middle of its foot, its +z to whoever eats off it; and how the fish lies on it (its own middle, the way guestbar/rareFish has it) */
  plate: thing(), lie: thing(),
  /** which fish is on it, and how much of it's been had (0..1); none while it's still over the fire */
  fish: null as SpecialId | null, had: 0,
  /** how far done the fire has it; half as thick as it lies (the world's) */
  r: 0, half: 0,
  /** each one's place at the bar, by who (the owner 'owner'), and how long they've all been at it (s, the game's; -1 not begun) */
  sets: new Map<string, Setting>(), t: -1,
  /** the crew on their way to it or at it, how many of them are sat down */
  coming: 0, sat: 0,
  /** all of it had, the platter back on his table: gone from there once nobody's looking (BarMeal) */
  over: false,
  /** the platter in the tasting bowl's place by the fire (after closing the square tray's), where his tongs come to, that put by for it (roasting/serving); whether it may be, what's been
   * eaten out of it cleared (Roasting) */
  near: false, bowlBy: null as (() => boolean) | null,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __barMeal: MEAL })
/** (as many as are drawn (guestbar/BarMeal): those of people long gone from the shop let go of first) */
export const PLACES = 12
export function settingOf(who: string) {
  let s = MEAL.sets.get(who)
  if (s) return s
  if (MEAL.sets.size >= PLACES) for (const [k, x] of MEAL.sets) if (k !== 'owner' && !Object.values(x).some((t) => t.on)) MEAL.sets.delete(k)
  MEAL.sets.set(who, (s = setting()))
  return s
}
/** a place cleared */
export const cleared = (who: string) => { const s = MEAL.sets.get(who); if (s) for (const x of Object.values(s)) x.on = false }
