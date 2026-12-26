// A cook off to the rice-ball counter from their own place (item 1972): putting it away with the night's orders done (the third cook's, the second's with no third in), setting it out before
// the doors open (the second's). Over to it round what's on the kitchen's floor as the second cook goes for an order, there the work of kitchen/counterWork, back to their place, or, with the
// shop being left, straight off home from there. Called by roasting/crewWalk with them stood at their place, nothing else in hand.
import * as THREE from 'three'
import { CHEF_PACE } from '@/game/kitchen/chefFlow'
import { paceOfStaff } from '@/game/world/shopState'
import { alongPath, pathLength } from '@/shops/grill/bar'
import { careBegins, careFor, cookIn, leavesCounter, takesCounter } from '@/shops/grill/kitchen/counterStore'
import { careLets, careStart, careStood, careWorks, newCareHands } from '@/shops/grill/kitchen/counterWork'
import { turnToward } from '@/shops/grill/staff/commuteWalk'
import { ARRIVE_TURN, chefWay } from './crew'

type Leg = { way: THREE.Vector3[]; len: number; gone: number; yaw: number }
export type CareTrip = { leg: Leg | null; phase: '' | 'go' | 'at' | 'back'; hands: ReturnType<typeof newCareHands> }
export const newCareTrip = (): CareTrip => ({ leg: null, phase: '', hands: newCareHands() })
const TO = new THREE.Vector3()

/** a frame of it (`o` their figure, `home` and `yaw` their place, `free` whether they've nothing else to do, `dt` s of the game): whether they're away at it */
export function careTrip(T: CareTrip, o: THREE.Object3D, id: string, third: boolean, home: THREE.Vector3, yaw: number, free: boolean, dt: number): boolean {
  cookIn(id, third, free || T.phase !== '')
  const par = o.parent, ud = o.userData, step = dt * paceOfStaff(id)
  if (!T.phase) {
    if (!free || !par || !careFor(id)) return false
    const face = careStart(par, TO)
    if (face === null || !takesCounter(id)) return false
    const way = chefWay(home, TO)
    way[0] = o.position.clone()
    T.phase = 'go'
    T.leg = { way, len: pathLength(way), gone: 0, yaw: face }
  }
  if (!par || !takesCounter(id)) { dropCare(T, o, id); return false }
  ud.carry = ud.prep = ud.readying = ud.fanNow = false
  ud.act = ud.look = ud.turnTo = undefined
  if (T.phase === 'at') {
    if (careWorks(id, o, par, T.hands, step)) return true
    careLets(o, T.hands)
    const way = chefWay(home, o.position).reverse()
    way[0] = o.position.clone()
    T.phase = 'back'
    T.leg = { way, len: pathLength(way), gone: 0, yaw }
  }
  const w = T.leg!
  w.gone = Math.min(w.len, w.gone + step * CHEF_PACE)
  const { p, dir } = alongPath(w.way, w.gone)
  o.position.copy(p)
  // (the last of the way turned already to what's next, as on his other rounds)
  o.rotation.y = turnToward(o.rotation.y, w.len - w.gone < ARRIVE_TURN ? w.yaw : dir.x || dir.z ? Math.atan2(dir.x, dir.z) : o.rotation.y, dt)
  if (w.gone < w.len) return true
  if (T.phase === 'go' && careBegins(id)) { T.phase = 'at'; T.leg = null; careStood(o, par, T.hands); careWorks(id, o, par, T.hands, 0); return true }
  if (T.phase === 'go') {
    // (seen to by somebody else meanwhile, or not wanted any more: home again)
    T.phase = 'back'
    T.leg = { way: w.way.slice().reverse(), len: w.len, gone: 0, yaw }
    return true
  }
  dropCare(T, o, id)
  o.position.copy(home)
  return false
}
/** off it (home again, or gone from the kitchen): the counter anybody's */
export function dropCare(T: CareTrip, o: THREE.Object3D, id: string) {
  if (!T.phase) return
  careLets(o, T.hands)
  T.phase = ''
  T.leg = null
  leavesCounter(id)
}
