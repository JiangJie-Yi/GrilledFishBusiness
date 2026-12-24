// (item 1807, the owner's 「我要能夠互動觸發」) The cups the owner has filled at the water dispenser and given away, as they are just now: one let go
// of over somebody, or clicked to be drunk (item 1877: serveCup, decor/looseCups), is on its way (game/service/waterServe has its beats and its rules), decor/servedCups moves
// and draws them, a customer waiting on the bench (GuestBar3D's BenchSitter) takes one in hand and drinks it, their wait put off by it
// (Roasting's bench, `credit`). A module of its own that imports little: read by all of them as they load.
import { useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { SERVE_WHY, type SayLines } from '@/data/waterLines'
import { BENCH_DOZE } from '@/game/guests/benchDoze'
import { bestTap, eveningTemp, serveNo, serveTo, type ServeNo, type ServeTap } from '@/game/service/waterServe'
import { JUG } from '@/game/stock/jugStock'
import { keep } from '@/game/system/hotKeep'
import { forecastOf } from '@/game/world/doorTv'
import { businessDay } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { BENCH, SUPPLIES, WATER_DISP } from '@/shops/grill/bar'
import { LOOSE } from './looseCupState'
import { WATER_JUG } from './waterJugState'

export type Serve = {
  tap: ServeTap
  /** how long it's been on its way (s: the player's own time, not sped up with the game's; stood still with it) */
  t: number
  /** the one on the bench it's brought to, or null: the owner's own */
  who: number | null
  /** it's what goes down best tonight */
  best: boolean
  /** (item 1877) where it's brought from (its foot, the dispenser's place's frame), and how full it was */
  from: THREE.Vector3
  full: number
  /** where their hand takes it from the air and lets go of it (the cup's foot, the world) */
  hand: THREE.Vector3
}
/** the most on their way at once */
export const SERVES_MOST = 6

export const WATER_SERVE = keep(import.meta.hot, 'WATER_SERVE', {
  runs: Array.from({ length: SERVES_MOST }, () => null) as (Serve | null)[],
  /** those sat on the bench (not on their way to it or off it), their figures' groups: GuestBar3D's BenchSitter */
  sitters: new Map<number, THREE.Object3D>(),
  /** those on the bench who've had a cup (one each, till they're off it) */
  had: new Set<number>(),
  /** a cup drunk, to be told to the bench's wait (Roasting): whose, whether it was the night's best */
  credit: new Map<number, boolean>(),
  /** a tap pressed for nothing (no water left): its paddle in twice, clicking (which one, when: performance.now()) */
  dry: { tap: 'cold' as ServeTap, at: -1e9 },
  /** a customer's word over them (GuestBar3D's, in the page's language) */
  say: (() => {}) as (id: number, pool: SayLines) => void,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __serve: WATER_SERVE })

const subs = keep(import.meta.hot, 'waterServeSubs', new Set<() => void>())
/** a cup set going, filled, brought to someone, done with: told to those following (the bench's customers, the pointer's tag) */
export const tellServe = () => subs.forEach((f) => f())
export const onServe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/** the cup being brought to `id`, in their hand or just let go of; null, none */
export const useServed = (id: number) => useSyncExternalStore(onServe, () => WATER_SERVE.runs.find((r) => r?.who === id) ?? null)

/** how warm it is out there tonight (the TV's forecast), and the tap that goes down best for it */
export function tonight() {
  const c = getClock(), temp = eveningTemp(forecastOf(businessDay(c.day, c.minute)))
  return { temp, best: bestTap(temp) }
}
/** who on the bench has the next one: sat there, awake, not had one yet (null: nobody, it's the owner's own) */
export function nextUp(): number | null {
  for (const id of WATER_SERVE.had) if (!BENCH.ids.includes(id)) WATER_SERVE.had.delete(id)
  return serveTo(BENCH.ids, WATER_SERVE.had, (id) => WATER_SERVE.sitters.has(id) && !BENCH_DOZE.asleep.has(id))
}
/** why nothing would come of pressing this tap just now (null: it runs) */
export const tapNo = (tap: ServeTap): ServeNo | null =>
  serveNo({ theirs: performance.now() < WATER_DISP.pourUntil && WATER_DISP.tap === tap, swapping: WATER_JUG.off, jug: WATER_JUG.jug })
/** (in words: what to do about it, or that there's none to do it with) */
export const whyNo = (no: ServeNo) => (no === 'dry' ? (SUPPLIES.has(JUG) === 0 ? SERVE_WHY.dryNone : SERVE_WHY.dry) : SERVE_WHY[no])
/** (item 1877) a tap pressed: held in, running till it's let go of (decor/looseCups runs it), or why not (dry: the paddle clicks in for nothing) */
export function pressTap(tap: ServeTap): ServeNo | null {
  const no = tapNo(tap)
  if (no) {
    if (no === 'dry') WATER_SERVE.dry = { tap, at: performance.now() }
    return no
  }
  const h = LOOSE.taps[tap]
  h.held = true
  LOOSE.steady(true)
  const up = () => {
    window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('blur', up)
    h.held = false
    LOOSE.steady(false)
    tellServe()
  }
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); window.addEventListener('blur', up)
  tellServe()
  return null
}
/** (item 1877) a cup of water `full` from `tap` off to `who` on the bench (null: the owner drinks it), from where it is (its foot, the dispenser's
 * place's frame); false: too many on their way */
export function serveCup(tap: ServeTap, full: number, from: THREE.Vector3, who: number | null): boolean {
  const i = WATER_SERVE.runs.indexOf(null)
  if (i < 0) return false
  WATER_SERVE.runs[i] = { tap, t: 0, who, best: who !== null && tonight().best === tap, from: from.clone(), full: Math.min(1, full), hand: new THREE.Vector3() }
  if (who !== null) WATER_SERVE.had.add(who)
  tellServe()
  return true
}
/** (item 1877) whether one on the bench can be given a cup: sat there, awake, not had one yet */
export const mayHave = (id: number) => BENCH.ids.includes(id) && WATER_SERVE.sitters.has(id) && !WATER_SERVE.had.has(id) && !BENCH_DOZE.asleep.has(id)
/** how long a dry tap's paddle is in and how long between its two clicks (ms) */
export const DRY_IN = 150, DRY_EVERY = 270
/** the taps pushed in just now, by the player's press, a wet or a dry one (`now`: performance.now()) */
export function tapIn(tap: ServeTap, now: number): boolean {
  const d = now - WATER_SERVE.dry.at
  if (WATER_SERVE.dry.tap === tap && d >= 0 && d < DRY_EVERY * 2 && d % DRY_EVERY < DRY_IN) return true
  return LOOSE.taps[tap].held
}
