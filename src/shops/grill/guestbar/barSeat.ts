// (item 2032) What the owner and the crew have in common at the bar over a rare fish (guestbar/ownerMeal, staff/crewGather): a stool pulled out, up onto it, slid in with it, and off it the same
// way back, as the customers and his companion do (staff/CompanionAtBar); a sleeve drawn out to a hand by how far off it is; the chopsticks between a hand and what's at their tips.
import * as THREE from 'three'
import { SEAT_PULL, SEATS_TAKEN, STOOL_REST, STOOL_TUCK, type Seat } from '@/shops/grill/bar'
import { backOf, SEAT_MARKS, STOOL_OUT, STOOL_STAND } from './seats'

/** how high they're sat (the bar's frame): their round bottoms let into its cushion, as the customers' */
export const SIT_Y = 0.235
/** where what's before one sat at it stands on the bar, on from their middle: the big platter (short of the customers' plates' line: with an arm as short as his (item 2012), he had to lie over the
 * bar for every bite off it out there), their own little dish (nearer than the chopsticks' rest); a little dish's flat middle over its foot (the bar's metres) */
export const PLATTER_ON = 0.5, DISH_ON = 0.345, DISH_FLOOR = 0.0085 * (0.145 / 0.26)
export type StoolStep = 'pull' | 'step' | 'slide' | 'slideOut' | 'stepDown' | 'push'
/** how long each takes (s) */
const LASTS: Readonly<Record<StoolStep, number>> = { pull: 0.3, step: 0.38, slide: 0.42, slideOut: 0.42, stepDown: 0.38, push: 0.3 }
export const eased = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
export const span = (t: number, a: number, b: number) => eased((t - a) / (b - a))

const SHIFT = new THREE.Vector3(), BACK = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3()
/** the n-th place's middle on the floor, so far back from the bar as its stool's drawn out by `k` (`bar`'s frame; where the stool's been moved to by hand) */
export function seatAt(seats: readonly Seat[], n: number, k: number, bar: THREE.Object3D, out: THREE.Vector3) {
  const mark = SEAT_MARKS.get(n)
  SHIFT.set(0, 0, 0)
  if (mark) bar.worldToLocal(mark.getWorldPosition(SHIFT)).sub(seats[n].stool).setY(0)
  return out.copy(seats[n].stool).add(SHIFT).addScaledVector(backOf(seats[n], BACK), k).setY(0)
}
export const standAt = (seats: readonly Seat[], n: number, bar: THREE.Object3D, out: THREE.Vector3) => seatAt(seats, n, STOOL_STAND, bar, out)
/** faced to the bar from it */
export const barYaw = (st: Seat) => { backOf(st, BACK); return Math.atan2(-BACK.x, -BACK.z) }
/** a place nobody has, and no stool of it drawn out */
export const freeSeat = (n: number) => !SEATS_TAKEN.has(n) && !SEAT_PULL.has(n)

/** `t` seconds into getting onto (or off) the n-th stool: where that has them (`at`), the stool with them; whether it's done */
export function onStool(seats: readonly Seat[], n: number, step: StoolStep, t: number, bar: THREE.Object3D, at: THREE.Vector3): boolean {
  const k = eased(t / LASTS[step]), done = t >= LASTS[step]
  switch (step) {
    case 'pull': {
      // (from where it was left, squared as it comes out)
      const was = STOOL_REST.get(n), from = was?.pull ?? -STOOL_TUCK
      SEAT_PULL.set(n, from + (STOOL_OUT - from) * k)
      if (was) { if (done) STOOL_REST.delete(n); else was.yaw *= 1 - k }
      standAt(seats, n, bar, at)
      break
    }
    case 'step': case 'stepDown': {
      const up = step === 'step' ? k : 1 - k
      at.lerpVectors(seatAt(seats, n, STOOL_STAND, bar, P), seatAt(seats, n, STOOL_OUT, bar, Q).setY(SIT_Y), up).y += Math.sin(Math.PI * k) * 0.06
      break
    }
    case 'slide': case 'slideOut': {
      const out = STOOL_OUT * (step === 'slide' ? 1 - k : k)
      SEAT_PULL.set(n, out)
      seatAt(seats, n, out, bar, at).setY(SIT_Y)
      break
    }
    case 'push':
      SEAT_PULL.set(n, STOOL_OUT - (STOOL_OUT + STOOL_TUCK) * k)
      if (done) SEAT_PULL.delete(n)
      standAt(seats, n, bar, at)
      break
  }
  return done
}
/** let go of a stool wherever it is (whoever had it gone): home under the bar */
export const stoolHome = (n: number) => { SEAT_PULL.delete(n) }

const V = new THREE.Vector3()
/** the owner's sleeves drawn out to his palms (`holdR`, `holdL`: the world's) by how far each is from its shoulder (game/staff/poseKit's armOut) */
export function sleevesTo(o: THREE.Object3D) {
  const ud = o.userData
  o.updateWorldMatrix(true, false)
  for (const sd of [1, -1] as const) {
    const p = (sd > 0 ? ud.holdR : ud.holdL) as THREE.Vector3 | undefined
    if (p) o.worldToLocal(V.copy(p))
    ud[sd > 0 ? 'armR' : 'armL'] = p ? span(Math.hypot(V.x - sd * 0.21, V.y - 0.475, V.z), 0.32, 0.46) : undefined
  }
}

/** how far from their tips a pair of chopsticks is held (the world's), and how long they are */
export const HELD_AT = 0.3, CHOPS_LONG = 0.44
/** a hand moved along to where it holds the sticks with their tips at `tip` */
export const handFor = (tip: THREE.Vector3, hand: THREE.Vector3) => hand.sub(tip).setLength(HELD_AT).add(tip)
/** the sticks' turn from their tips (their own +y up along them) to the hand */
export const sticksTo = (tip: THREE.Vector3, hand: THREE.Vector3, out: THREE.Quaternion) => out.setFromUnitVectors(UP, V.subVectors(hand, tip).normalize())
const UP = new THREE.Vector3(0, 1, 0)
