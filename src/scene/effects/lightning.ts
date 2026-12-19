// (Item 1707, the owner's 「增添氣候，偶爾會有雷雨天」) The thunderstorm's lightning as the shop sees it, once a frame (shops/grill/guestbar
// /shopFront's doorLight calls lightningNow): a strike when the day's storm has one (game/world/weather's boltAt, from the clock), played out in
// the page's own seconds (flashAt: a flash, a dark beat, a second one, dying away). No light's added for it and none switched (the fixed rules):
// what it lights is what's there, made brighter a moment: the key light out of doors (app/Scene), the street and the sky in the windows' views
// (scene/effects/rainGlsl's uFlash), the door's spill on the stones, the round window's glows and its paper; and, for a near one, the room's
// fill all over (scene/render/indoorSun's setIndoorFlash). Its thunder after it, later the further it is (thunderOf); a near one's crack makes
// everyone in the shop jump (THUNDER_JOLT: the customers' figures, the staff's, and the cat).

import { boltAt, businessDay, flashAt, NEAR_FAR, sessionMinute, stormAt, thunderOf, weatherOf } from '@/game/world/weather'
import { keep } from '@/game/system/hotKeep'

/** this frame's: the flash's light out of doors (`k`, 0..1: a far one's dimmer), the sky's in the windows' views (`sky`: lit by every one,
 * the cloud over it), a near one's in the room (`near`), and how far on the storm is (`gloom`: the sky darkening and the day's light less) */
export const FLASH_NOW = keep(import.meta.hot, 'FLASH_NOW', { k: 0, sky: 0, near: 0, gloom: 0 })
/**
 * (item 1707) when the crack of the last near strike is heard (ms, performance.now(); `n` counts them): those in the shop jump at it, each a
 * moment after (their own reaction). For the shop's cat (catpet-1680) as for the people: start at `at`, once for each new `n`.
 */
export const THUNDER_JOLT = keep(import.meta.hot, 'THUNDER_JOLT', { at: -1e9, n: 0 })
/** how bright the furthest strike is against an overhead one, out of doors */
export const FAR_SEEN = 0.45
/** how long after its time on the clock (game minutes) a strike's still new enough to be seen: one skipped past (the clock jumped) isn't */
const FRESH = 1.5
export type Strike = { far: number; delay: number; loud: number; crack: number; seed: number }
const S = keep(import.meta.hot, 'LIGHTNING_S', { id: -1, day: -1, at: -1e9, seed: 0, far: 1 })
const HIT: Strike = { far: 1, delay: 0, loud: 0, crack: 0, seed: 0 }
/** (dev, the probes: a flash held where it is, `k` of its height, a strike `far` off, to see it still; off, as the strikes have it) */
export const FLASH_HOLD = { on: false, k: 0, far: 0.5 }

/** this frame's lightning (`nowMs` performance.now(); `c` the game's clock now): FLASH_NOW set; the strike that's just struck (for its
 * thunder), or null */
export function lightningNow(nowMs: number, c: { day: number; minute: number }): Strike | null {
  const day = businessDay(c.day, c.minute), w = weatherOf(day)
  FLASH_NOW.gloom = stormAt(w, c.minute)
  let hit: Strike | null = null
  if (w.sky === 'thunder') {
    const b = boltAt(w, c.minute)
    if (b && (b.id !== S.id || day !== S.day)) {
      S.id = b.id; S.day = day
      if (sessionMinute(c.minute) - b.at < FRESH) {
        const th = thunderOf(b.far)
        S.at = nowMs; S.far = b.far; S.seed = day * 131 + b.id
        HIT.far = b.far; HIT.delay = th.delay; HIT.loud = th.loud; HIT.crack = th.crack; HIT.seed = S.seed
        hit = HIT
        if (b.far < NEAR_FAR) { THUNDER_JOLT.at = nowMs + th.delay * 1000; THUNDER_JOLT.n++ }
      }
    }
  }
  const t = (nowMs - S.at) / 1000, f = FLASH_HOLD.on ? FLASH_HOLD.k : t < 2 ? flashAt(t, S.seed) : 0
  if (FLASH_HOLD.on) S.far = FLASH_HOLD.far
  FLASH_NOW.sky = f
  FLASH_NOW.k = f * (FAR_SEEN + (1 - FAR_SEEN) * (1 - S.far))
  FLASH_NOW.near = S.far < NEAR_FAR ? f : 0
  return hit
}

/** (dev, the probes) a strike now, `far` off (0 overhead .. 1 the horizon), whatever the weather: its flash, its thunder, a near one's jolt */
export function strikeNow(nowMs: number, far: number): Strike {
  const th = thunderOf(far)
  S.at = nowMs; S.far = far; S.seed = Math.floor(nowMs) % 997
  HIT.far = far; HIT.delay = th.delay; HIT.loud = th.loud; HIT.crack = th.crack; HIT.seed = S.seed
  if (far < NEAR_FAR) { THUNDER_JOLT.at = nowMs + th.delay * 1000; THUNDER_JOLT.n++ }
  return HIT
}
