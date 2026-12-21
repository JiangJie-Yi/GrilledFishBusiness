// (item 1807, the owner's 「我要能夠互動觸發」) The cups the owner has filled at the water dispenser, as they are just now: a tap pressed
// (pressTap: decor/waterDispenser's taps) sets one on its way (game/service/waterServe has its beats and its rules), decor/servedCups moves
// and draws them, a customer waiting on the bench (GuestBar3D's BenchSitter) takes one in hand and drinks it, their wait put off by it
// (Roasting's bench, `credit`). A module of its own that imports little: read by all of them as they load.
import { useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { SERVE_WHY, type SayLines } from '@/data/waterLines'
import { BENCH_DOZE } from '@/game/guests/benchDoze'
import { pullCup } from '@/game/service/paperCups'
import { bestTap, eveningTemp, serveBeat, serveNo, serveTo, type ServeNo, type ServeTap } from '@/game/service/waterServe'
import { CUPS } from '@/game/stock/cupStock'
import { JUG } from '@/game/stock/jugStock'
import { keep } from '@/game/system/hotKeep'
import { forecastOf } from '@/game/world/doorTv'
import { businessDay } from '@/game/world/weather'
import { cupPullSound } from '@/shops/grill/sounds/paperCupSound'
import { getClock } from '@/ui/kit/clockStore'
import { BENCH, SUPPLIES, WATER_DISP } from '@/shops/grill/bar'
import { PAPER_CUPS, setPaperCups } from './paperCupState'
import { WATER_JUG } from './waterJugState'

export type Serve = {
  tap: ServeTap
  /** how long it's been on its way (s: the player's own time, not sped up with the game's; stood still with it) */
  t: number
  /** the one on the bench it's brought to (told as it's full), or null: the owner's own */
  who: number | null
  /** it's what goes down best tonight */
  best: boolean
  /** nothing came of the tap after all (a customer had the last of it): to the bin, empty */
  dry: boolean
  /** where their hand takes it from the air and lets go of it (the cup's foot, the world) */
  hand: THREE.Vector3
}
/** the most on their way at once: a tap's free again as its cup's off to someone, the next one pressed while that's drunk */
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
const early = (r: Serve | null) => { const b = r && !r.dry ? serveBeat(r.t).beat : null; return b === 'pull' || b === 'pour' }
/** why this tap can't be pressed just now (null: it can) */
export function tapNo(tap: ServeTap): ServeNo | null {
  const runs = WATER_SERVE.runs
  return serveNo({
    under: runs.every((r) => r) || runs.some((r) => r?.tap === tap && early(r)) || (performance.now() < WATER_DISP.pourUntil && WATER_DISP.tap === tap),
    swapping: WATER_JUG.off, cups: PAPER_CUPS.cups, jug: WATER_JUG.jug,
    owed: runs.reduce((n, r) => n + (r && serveBeat(r.t).beat === 'pull' ? 1 : 0), 0),
  })
}
/** (in words: what to do about it, or that there's none to do it with) */
export const whyNo = (no: ServeNo) => no === 'cups' ? (SUPPLIES.has(CUPS) === 0 ? SERVE_WHY.cupsNone : SERVE_WHY.cups)
  : no === 'dry' ? (SUPPLIES.has(JUG) === 0 ? SERVE_WHY.dryNone : SERVE_WHY.dry) : SERVE_WHY[no]
const LIP = new THREE.Vector3()
/** a tap pressed: a cup pulled out of the tube and set going, or why not (dry: the paddle clicks in for nothing) */
export function pressTap(tap: ServeTap): ServeNo | null {
  const no = tapNo(tap)
  if (no) {
    if (no === 'dry') WATER_SERVE.dry = { tap, at: performance.now() }
    return no
  }
  const pulled = pullCup(PAPER_CUPS.cups), i = WATER_SERVE.runs.indexOf(null)
  if (!pulled || i < 0) return 'busy'
  setPaperCups(pulled)
  PAPER_CUPS.drops++
  if (PAPER_CUPS.tube) cupPullSound(PAPER_CUPS.tube.getWorldPosition(LIP))
  WATER_SERVE.runs[i] = { tap, t: 0, who: null, best: false, dry: false, hand: new THREE.Vector3() }
  tellServe()
  return null
}
/** how long a dry tap's paddle is in and how long between its two clicks (ms) */
export const DRY_IN = 150, DRY_EVERY = 270
/** the taps pushed in just now, by the owner's cups or a dry press (`now`: performance.now()) */
export function tapIn(tap: ServeTap, now: number): boolean {
  const d = now - WATER_SERVE.dry.at
  if (WATER_SERVE.dry.tap === tap && d >= 0 && d < DRY_EVERY * 2 && d % DRY_EVERY < DRY_IN) return true
  return WATER_SERVE.runs.some((r) => !!r && r.tap === tap && !r.dry && serveBeat(r.t).beat === 'pour')
}
