// (Item 1553) The lid of the food waste drum before the shop (guestbar/foodDrum) let go: its weight turning it, onto its stop just past
// upright or down onto the drum's rim, a little bounce off either. Its turn `a` is in radians up from shut, the other way about its hinge
// (0 shut, -stop resting open), `v` how fast it's turning (the same way); the hand's moves that lift it and push it are the drum's own.

/** where it rests open (on its stop just past upright: the building's plinth and wall behind the drum clear of its far edge), where the
 * hand lets it go as it lifts it (on over by itself), where it lets it go as it pushes it shut (back over upright: it falls), the pull of
 * its weight; a light plastic lid */
export const DRUM_LID = { stop: 1.62, lifted: 1.2, pushed: 1.38, fall: 16 }
/** the hand's moves: how long it takes to lift the lid from shut to where it lets it go, and how fast it's turning then; the same for
 * pushing it from open to where it falls */
export const DRUM_LIFT = { t: 0.4, v: 2.4 }, DRUM_PUSH = { t: 0.3, v: 0.9 }

/** (item 1631) the wheelie bins' lids at the shop's door (guestbar/recycleCart), the same way: where one rests open (on its stop, a little
 * past upright, leaning back toward the handle), where the hand lets it go as it lifts it and as it pushes it shut, the pull of its weight;
 * and the hand's moves. Their own step had the drum's first bounce on the rim: at slow frames (0.05 s) a lid pushed shut knocked on it 188
 * times in 10 seconds and never lay still */
export const CART_LID = { stop: 1.75, lifted: 1.25, pushed: 1.42, fall: 18 }
export const CART_LIFT = { t: 0.42, v: 2.6 }, CART_PUSH = { t: 0.3, v: 0.9 }

export type LidSpec = { stop: number; fall: number }
export type LidSwing = { a: number; v: number; hit: boolean }
/** what it knocked on in a step, how fast it was turning as it did, and whether it's the first knock since it was let go (its sound) */
export type LidKnock = { on: 'stop' | 'shut'; v: number; first: boolean }

/** the fastest it comes back off its stop: half of what would carry it back over upright, past which its weight has it fall shut. The
 * drum's stop is only 3 degrees past upright: lifted by the stock keeper, the lid hit it at 1.7 to 1.8 rad/s and came back off it at 0.26
 * to 0.28 (its bounce, 0.15 of it), over upright, and fell shut on its own a second and a half later, onto the bag he was pouring out
 * (tests/e2e/_foodlid1553.mjs) */
export const reboundOf = (L: LidSpec) => 0.5 * Math.sqrt(2 * L.fall * (1 - Math.sin(L.stop)))

/** one step (`dt` seconds) of the lid let go, `s` moved on: what it knocked on, if it did */
export function lidLetGo(s: LidSwing, dt: number, L: LidSpec): LidKnock | null {
  s.v += L.fall * Math.cos(s.a) * dt
  s.a += s.v * dt
  if (s.a <= -L.stop) {
    s.a = -L.stop
    if (s.v >= 0) return null
    // (onto its stop: a knock, and a little way back off it, never so far it goes back over upright)
    const v = -s.v, first = !s.hit
    s.hit = true
    s.v = v > 0.35 ? Math.min(v * 0.15, reboundOf(L)) : 0
    return { on: 'stop', v, first }
  }
  if (s.a >= 0) {
    s.a = 0
    if (s.v <= 0) return null
    // (down on the rim: a hollow plastic knock, a little bounce up off it, and down again. Lying on it, it takes a step's pull of its
    // weight each step and knocks again: under twice that it's lying there, not bounced (at slow frames, 0.05 s, it went on bouncing a
    // hair's height for good)
    const v = s.v, first = !s.hit
    s.hit = true
    s.v = v > Math.max(0.6, 2 * L.fall * dt) ? -v * 0.22 : 0
    return { on: 'shut', v, first }
  }
  return null
}
