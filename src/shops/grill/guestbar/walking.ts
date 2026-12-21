import * as THREE from 'three'

/** where a sound's heard from, worked out in place */
export const SOUND_AT = new THREE.Vector3()

/*
 * The customers, in 3D, at the bar behind the cooking (only while the shop is open). A long counter of pale hinoki
 * on a dark panelled front, stools along the far side; a customer walks in from the end of the bar, sits on a free
 * stool facing the cook, waits ("…"), eats (leaning in, chopsticks going), and when they're done gets up and walks
 * off — their face says how it was. They're dressed as what they are (guests.ts).
 *
 * The plates are handled for real: a stack of clean ones at the left end of the bar; as a customer sits down one is
 * lifted off the top and set in front of them; when they get up it's cleared onto the dirty stack at the right
 * end, which, once it's grown, is taken back to be washed and comes back to the clean stack plate by plate.
 */

export const LAY = new THREE.Vector3(0.59, 0, 0.81)       // toward the camera (the cook's side)
export const ALONG = new THREE.Vector3(0.81, 0, -0.59)    // along the first counter
export const SPEED = 1.32                                  // how fast they walk in and out (per second: unhurried, the owner's)
/** (item 1393) the way one's walking, how far along it they are (`back`: from its end to its start) and when: for those going by them to see
 * them on along it, round its corners (staff/goBy) */
// (item 1462: and how far along it they'll stop next, of the places they stop at on it: those stepping aside for them see where they'll stand, game/guests/stepAside)
export type OnWay = { path: THREE.Vector3[]; d: number; back: boolean; at: number; stop: number | undefined }
export function onWay(o: THREE.Object3D | null | undefined, path: THREE.Vector3[], d: number, back = false, s0?: number, s1?: number, s2?: number) {
  if (!o) return
  const w = (o.userData.onWay ??= { path, d, back, at: 0, stop: undefined }) as OnWay
  w.path = path; w.d = d; w.back = back; w.at = performance.now()
  w.stop = sooner(d, back, sooner(d, back, sooner(d, back, undefined, s0), s1), s2)
}
/** whichever of two places along a way one `d` along it comes to first; not one they've gone past */
const sooner = (d: number, back: boolean, a: number | undefined, b: number | undefined) =>
  (b === undefined || (back ? b > d + 1e-6 : b < d - 1e-6) ? a : a === undefined || (back ? b > a : b < a) ? b : a)
/** the way one's on, this frame's or the last's; none if they're on none */
export function wayOf(o: THREE.Object3D) {
  const w = o.userData.onWay as OnWay | undefined
  return w && performance.now() - w.at < 250 ? w : null
}
/** how long the third cook rakes the fire over with the irons (item 108) */
export const RAKE_S = 1.6
export const SERVER_SPEED = 2.1                            // and the servers, carrying (brisk)
/** how far along a server's way they've got `t` seconds in (item 183): up to their pace over the first fifth of a second (a start from a
 * standstill), then at it; never past its end `len` */
const SERVER_RAMP = 0.2
export const rampedAlong = (t: number, len: number) => Math.min(len, t < SERVER_RAMP ? (SERVER_SPEED * t * t) / (2 * SERVER_RAMP) : SERVER_SPEED * (t - SERVER_RAMP / 2))
export const STOCKER_KEY = -99
/** (item 1407) one of the floor's staff in the stock room's lane, or at its doorway (GuestBar3D's, each frame): the stock keeper waits for them on his way back
 * into it (game/staff/storeLane) */
export const LANE_TAKEN = { on: false,
  /** (item 1811) one of the floor's staff in it, or at its doorway; the owner in its doorway or just inside it, for a new candle for the stone lantern
   * (lanternRound.tsx, performance.now() each frame he's there: let go of by itself) */
  staff: false, ownerAt: -1e9 }
export const ownerInLane = () => performance.now() - LANE_TAKEN.ownerAt < 300
/** (item 659) the owner among those stepping aside for each other (he keeps to his way), and his place this frame, the bar's frame */
export const BOSS_KEY = -98
export const BOSS_AT = new THREE.Vector3()
/** (item 1393) the kitchen's and the till's people among them, on their way in or out with the shop open (changing over): a key each, from -200 down */
const CREW_KEYS = new Map<string, number>()
export const crewKey = (id: string) => {
  let k = CREW_KEYS.get(id)
  if (k === undefined) CREW_KEYS.set(id, (k = -200 - CREW_KEYS.size))
  return k
}
/** those waiting on the genkan's bench, among those stepping aside for each other: keyed apart from the customers (SITTER_KEY less their id) */
export const SITTER_KEY = -1000
/** (item 1134) the takeaways and riders in the genkan among them: keyed apart from everyone else's (half way between whole numbers) */
export const visitorKey = (id: number) => -id - 0.5
