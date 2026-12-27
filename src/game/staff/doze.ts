import { keep } from '@/game/system/hotKeep'

/**
 * (item 1551, the owner's 「增加狀態打瞌睡，不僅是客人，員工在很疲勞且沒人監督的狀況下也有可能會。」) A member of staff worn right out
 * (data/staff's TIRED_AT: the gloom over their head, crewMood's 'gloom') and left to themselves may nod off where they stand: their work stops
 * (`dozePace` 0 in game/world/shopState's paceOfStaff: the plate in their hand, the walk, the till's count all wait) till something wakes them.
 *
 * Left to themselves (`unwatched`): the boss not about (out, asleep, or further off than BOSS_SEES: he'd see), no colleague awake within
 * MATE_NEAR (they'd chat, or catch them), and the player not looking close at them (the camera further off than CAM_WATCH). And still a while
 * (STILL_S: waiting at their post, stood or sat (the cashier on the till's chair), not walking or carrying), on duty in the shop, and nothing
 * there that would wake them (a customer waiting on them at the till, a crash by them: no one drops off with one stood before them, to be
 * jolted awake the next moment). Then now and then (ROLL_S) a roll: they go, more
 * readily in the deep night (P_LATE); not again too soon after a nap (AGAIN_S, the longer if they were caught).
 *
 * Woken (`wakeOf`): the boss come near (BOSS_WAKES), the player clicking them (to praise or urge: they wake and the pop opens), a customer
 * wanting them (the till's queue for the cashier, a complaint for the floor), a crash near by (a plate dropped), or a colleague stopped by
 * them (MATE_WAKES, MATE_LINGER: a nudge; one going by doesn't see); or of themselves after a while (DOZE_S). Woken by any but themselves they start (STARTLE_S: the "!" over them, a
 * jolt), then look sheepish a moment (SHEEPISH_S: the blush) and get on, a little quicker for having been caught (SHEEPISH_PACE).
 */
export type DozePhase = 'awake' | 'doze' | 'startle' | 'sheepish'
export type DozeWake = 'boss' | 'click' | 'call' | 'noise' | 'mate' | 'self'
export type DozeState = {
  phase: DozePhase
  /** when this phase began (s, the scene's clock) */
  at: number
  /** how long they've been still and left to themselves (s) */
  still: number
  /** the next roll's time; when the nap ends of itself; not before this again (s) */
  roll: number; until: number; again: number
  /** what woke them last; how many naps they've had */
  by: DozeWake | null; n: number
  /** how long a colleague has stood by them as they nap (s) */
  mateFor: number
}
export const freshDoze = (): DozeState => ({ phase: 'awake', at: 0, still: 0, roll: 0, until: 0, again: 0, by: null, n: 0, mateFor: 0 })

/** how near (m) the boss sees them; a colleague awake keeps them company; the camera is looking at them */
export const BOSS_SEES = 2.6
export const MATE_NEAR = 1.5
export const CAM_WATCH = 2.4
/** how near (m) the boss wakes one asleep; a colleague stopped by them nudges them (MATE_LINGER, s, that near: one hurrying past, a plate
 * in hand, doesn't see them; _doze1551e: woken so by those going by within a second or two of nodding off, the stockroom's, the board's, the
 * nap gone before anyone could see it) */
export const BOSS_WAKES = 2.0
export const MATE_WAKES = 1.0
export const MATE_LINGER = 1.6
/** still and left to themselves this long (s) before the first roll; one every ROLL_S; this likely each (the deep night's P_LATE) */
export const STILL_S = 4
export const ROLL_S = 6
export const P_DOZE = 0.14
export const P_LATE = 0.24
/** a nap's length (s) if nothing wakes them; how long the start and the sheepish look last (s); none again for AGAIN_S (×CAUGHT_AGAIN if
 * the boss or the player caught them) */
export const DOZE_S = [18, 36] as const
export const STARTLE_S = 1.1
export const SHEEPISH_S = 2.6
export const AGAIN_S = 45
export const CAUGHT_AGAIN = 2
/** their work's pace (×) as they nod, as they come to, as they get on caught */
export const SHEEPISH_PACE = 1.12
export const STARTLE_PACE = 0.25

/** distances (m) to the boss (Infinity: not in the shop, or asleep), to the nearest colleague awake, to the camera */
export type Watch = { boss: number; mate: number; cam: number }
/** whether no one's watching them: the boss, a colleague, or the player close */
export const unwatched = (w: Watch) => w.boss > BOSS_SEES && w.mate > MATE_NEAR && w.cam > CAM_WATCH

/** what wakes one asleep now, if anything: the player's click first, then the boss near, a customer wanting them, a crash, a colleague close */
export function wakeOf(w: Watch, click: boolean, call: boolean, noise: boolean): DozeWake | null {
  if (click) return 'click'
  if (w.boss <= BOSS_WAKES) return 'boss'
  if (call) return 'call'
  if (noise) return 'noise'
  if (w.mate <= MATE_WAKES) return 'mate'
  return null
}

/** the roll for their `n`th nap at roll `k` (0..1), their `seed` their own */
export function dozeRoll(seed: number, n: number, k: number): number {
  let h = Math.imul(seed ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(n + 0x632be5ab, 0x85ebca6b) ^ Math.imul(k + 0x1b873593, 0xc2b2ae35)
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  h ^= h >>> 12
  return (h >>> 0) / 4294967296
}

export type DozeIn = {
  /** the scene's clock (s) and the frame's step */
  now: number; dt: number
  /** worn out (STAFF_TIRED: the gloom) */
  tired: boolean
  /** on duty in the shop (not off, upstairs or asleep in bed) */
  can: boolean
  /** standing still at their post: not walking, carrying, or working a job with their hands (once asleep, a job given them waits: they
   * don't hear it) */
  still: boolean
  late: boolean
  watch: Watch
  /** what would wake them this frame (wakeOf), if anything, asleep or not: asleep, it wakes them; awake, it keeps them from nodding off */
  wake: DozeWake | null
  /** (item 1613) a colleague's hand on their shoulder has just shaken them, or their call or the owner's reached them (game/staff/dozeNudge):
   * woken by it at once ('mate', or 'boss' the owner's: none of MATE_LINGER, the walk over was the stop), if nothing before it woke them */
  nudged?: 'mate' | 'boss' | null
}
/** one frame of `s` (changed in place, and returned) */
export function dozeStep(s: DozeState, i: DozeIn, seed: number): DozeState {
  const { now } = i
  switch (s.phase) {
    case 'awake': {
      s.still = i.can && i.still && i.tired && !i.wake && unwatched(i.watch) ? s.still + i.dt : 0
      if (s.still < STILL_S || now < s.again) break
      if (now < s.roll) break
      s.roll = now + ROLL_S
      if (dozeRoll(seed, s.n, Math.floor(now / ROLL_S)) >= (i.late ? P_LATE : P_DOZE)) break
      s.phase = 'doze'
      s.at = now
      s.until = now + DOZE_S[0] + (DOZE_S[1] - DOZE_S[0]) * dozeRoll(seed, s.n, 7919)
      s.by = null
      s.n++
      s.mateFor = 0
      break
    }
    case 'doze': {
      // (a colleague stopped beside them a moment, not one going by)
      s.mateFor = i.wake === 'mate' ? s.mateFor + i.dt : 0
      const near = i.wake === 'mate' && s.mateFor < MATE_LINGER ? null : i.wake
      // (item 1613: shaken by a colleague come over, or called to: theirs, unless something louder woke them first)
      const wake = i.nudged && (!near || near === 'mate') ? i.nudged : near
      // (off duty, or no longer worn out: they come to of themselves)
      const by = wake ?? (now >= s.until || !i.can || !i.tired ? 'self' : null)
      if (!by) break
      s.by = by
      s.phase = by === 'self' ? 'sheepish' : 'startle'
      s.at = now
      break
    }
    case 'startle':
      if (now - s.at >= STARTLE_S) { s.phase = 'sheepish'; s.at = now }
      break
    case 'sheepish':
      if (now - s.at >= SHEEPISH_S) {
        s.phase = 'awake'
        s.at = now
        s.still = 0
        s.again = now + AGAIN_S * (s.by === 'boss' || s.by === 'click' ? CAUGHT_AGAIN : 1)
      }
      break
  }
  return s
}

/** their work's pace (×) in `phase`: stopped asleep, slow coming to, a little quick having been caught (not woken of themselves) */
export const dozePaceOf = (phase: DozePhase | undefined, by: DozeWake | null = null) =>
  phase === 'doze' ? 0 : phase === 'startle' ? STARTLE_PACE : phase === 'sheepish' && by && by !== 'self' ? SHEEPISH_PACE : 1

/**
 * How far their head has dropped (0 up .. 1 right down on their chest) `t` s into a nap (`seed` their own): they nod off (舟を漕ぐ) two or three
 * times, the head sinking slowly and jerking up again, then sleep deeper, breathing
 */
export function nodDroop(t: number, seed: number): number {
  const r1 = frac(seed * 0.6180339887), r2 = frac(seed * 0.4142135623 + 0.37)
  const cyc = 3.0 + 1.0 * r1
  const nods = 2 + (r2 < 0.5 ? 0 : 1)
  if (t < cyc * nods) {
    const k = Math.floor(t / cyc), u = (t - k * cyc) / cyc
    const from = k === 0 ? 0 : 0.2
    if (u < 0.84) {
      const v = u / 0.84
      return from + (0.9 - from) * v * v * (3 - 2 * v)
    }
    // (the jerk up: quick, easing out at the top)
    const v = (u - 0.84) / 0.16
    return 0.9 - (0.9 - 0.2) * (1 - (1 - v) * (1 - v))
  }
  const d = t - cyc * nods
  // (sinking the last time, then down and breathing)
  const sink = Math.min(1, d / 2.4)
  return 0.2 + (0.95 - 0.2) * sink * sink * (3 - 2 * sink) + 0.035 * Math.sin(d * 1.7) * sink
}
const frac = (x: number) => x - Math.floor(x)

/** (item 1551) each member of staff's nap now (id → phase, what woke them), for the pace of their work (shopState's paceOfStaff) and the
 * shop's books (a nap's a rest: app/domains/shopSim) */
export const STAFF_DOZE = keep(import.meta.hot, 'STAFF_DOZE', new Map<string, { phase: DozePhase; by: DozeWake | null }>())
export const dozePace = (id: string) => {
  const d = STAFF_DOZE.get(id)
  return d ? dozePaceOf(d.phase, d.by) : 1
}
export const dozing = (id: string) => STAFF_DOZE.get(id)?.phase === 'doze'

/** (item 1551) what wakes staff that the shop knows of and the figures don't (written by shops/grill/staff/dozeWake): when the till last had
 * someone at it to pay (ms, performance.now()), and the last glass broken on the floor (ms, where in the world). A customer's complaint of
 * the wait the figures hear themselves (crewMood's heardAt) */
export const DOZE_SIGNALS = keep(import.meta.hot, 'DOZE_SIGNALS', { till: 0, crash: { at: 0, x: 0, z: 0 } })
/** a call is fresh this long (ms); a crash wakes those within CRASH_NEAR (the world's units) for CRASH_MS */
export const CALL_MS = 1500
export const CRASH_MS = 900
export const CRASH_NEAR = 4.5
/** whether someone's at the till to pay or waiting to now (`nowMs`, performance.now()): it wakes the cashier (`role`), (item 1549) and the manager beside her. (item 1959: or its phone's ringing, or a
 * takeaway's customer's come up for their bag (quietTill's tillWants); and their own phones are put away for it) */
export const tillCalls = (role: string, nowMs: number) => (role === 'cashier' || role === 'manager') && nowMs - DOZE_SIGNALS.till < CALL_MS
/** whether a glass broke on the floor near (x, z) just now: it wakes anyone */
export function crashNear(x: number, z: number, nowMs: number) {
  const c = DOZE_SIGNALS.crash
  return nowMs - c.at < CRASH_MS && Math.hypot(x - c.x, z - c.z) < CRASH_NEAR
}
