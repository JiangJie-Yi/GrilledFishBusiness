// (item 1995, the owner's 「然後老闆會現烤一隻給牠。(會真從冷凍庫拿) 需符合實際」) The owner to the freezer for the cat's fish: off from his fire across the kitchen, turned to the freezer, its lid up
// by its front edge in one hand, the other in under it and out with a fish, the lid let down, and home with the fish in his hand (GuestBar3D's errands walk him: his way, his figure; the take's
// beats and hands the second cook's own, game/kitchen/freezerTake and roasting/crew). What he does with it there: Roasting's runSelfGrill.
import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { FZ_TAKE, freezerGrabS, freezerGripUp, freezerHoldAt, freezerLeanAt, freezerLidAt, freezerLidHandAt, freezerReachAt, freezerTakeS } from '@/game/kitchen/freezerTake'
import { AT_THE_FREEZER } from '@/game/staff/shortArm'
import { FREEZER, FREEZER_HELD } from '@/shops/grill/decor/Decor'
import { BOSS_BED, CAT_FEED, CAT_MEAL } from '@/shops/grill/bar'
import { freezerGrip, freezerLid, freezerWay, storeSpot } from '@/shops/grill/roasting/crew'
import { turnSmooth } from '@/shops/grill/staff/commuteWalk'
import { FISH_K, FISH_URL, makeCatFish, setCatFish } from './catFish'
import { placeIn } from './catPlate'

/** (the world's) how much further off its front than the second cook he stands, his belly that much further out */
const STAND_BACK = 0.07
/** where he carries it: how far before him, up off his feet and out to that hand's side (the world's) */
const CARRY = { out: 0.4, up: 0.56, side: 0.17 }
/** a little slower at it than the second cook, a big man (of his own pace's second) */
const PACE = 0.85
type Take = { phase: 'go' | 'take' | 'back'; t: number; pos: THREE.Vector3; yaw: number; up?: boolean; right?: boolean; has?: boolean; face?: number }

const A = new THREE.Vector3(), LID_HAND = new THREE.Vector3(), REACH_HAND = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), F = new THREE.Vector3(), R = new THREE.Vector3()
let held: THREE.Group | null = null, fishScene: THREE.Object3D | null = null
/** the fish in his hand (put where it is each frame by fishHands), the shop's own model of it */
export function CatFishHand() {
  const { scene } = useGLTF(FISH_URL), fish = useMemo(() => makeCatFish(scene), [scene])
  useEffect(() => { fishScene = scene; held = fish; return () => { if (held === fish) held = null } }, [scene, fish])
  return fish ? <primitive object={fish} /> : null
}

/** where he stands to it, in `bar`'s frame, and the point he faces there; null with no freezer in the room */
export function freezerPlace(scene: THREE.Object3D, bar: THREE.Object3D, home: THREE.Vector3) {
  const fire = BOSS_BED.frame
  if (!fire || !freezerLid(scene)) return null
  fire.updateWorldMatrix(true, false); bar.updateWorldMatrix(true, false)
  const s = storeSpot('freezer', scene, fire, fire.worldToLocal(bar.localToWorld(A.copy(home))).clone())
  if (!s) return null
  const at = fire.localToWorld(s.spot.clone()), face = fire.localToWorld(s.face.clone())
  at.addScaledVector(F.copy(at).sub(face).setY(0).normalize(), STAND_BACK)
  return { spot: bar.worldToLocal(at).setY(0), face: bar.worldToLocal(face) }
}

/** the fish in his hand put where that palm is (his way he faces: across it, its head out to the side), or away */
function inHand(o: THREE.Object3D, palm: THREE.Vector3 | null) {
  if (held) held.visible = !!palm && !!held.parent
  if (!palm || !held?.parent) return
  o.getWorldDirection(F)
  placeIn(held, held.parent, A.copy(palm).setY(palm.y + 0.035), Q.setFromEuler(E.set(Math.PI / 2, Math.atan2(F.x, F.z), 0, 'YXZ')), FISH_K, FISH_K, FISH_K)
}

/** let go of whatever he has in hand */
export function fishAway(o: THREE.Object3D | null) {
  if (held) held.visible = false
  if (o) { o.userData.holdR = o.userData.holdL = undefined; o.userData.armOut = false; o.userData.stoop = false; o.userData.reachRoom = undefined }
}

/** his hands, the lid and the fish this frame (`b.t` into where he is with it), `o` his figure; whether he's done there */
export function fishHands(b: Take, o: THREE.Object3D, scene: THREE.Object3D, step: number): boolean {
  const lid = freezerLid(scene), ud = o.userData
  ud.trayDown = true
  if (b.phase === 'take' && lid) {
    if (b.face !== undefined) b.yaw = turnSmooth(b.yaw, b.face, step)
    if (b.up === undefined) {
      b.up = FREEZER.open || lid.rotation.x < -0.05
      if (fishScene) setCatFish(fishScene, CAT_MEAL.id, 0)
    }
    const k = b.t * PACE, up = freezerLidAt(k, b.up)
    // (which of his hands is on the lid's side: his right is the way (-cos, sin) of his facing)
    if (b.right === undefined && b.t > 0.15) {
      o.getWorldDirection(F)
      R.set(-F.z, 0, F.x)
      b.right = freezerGrip(lid, 0, A).sub(freezerWay(lid, 2, false, REACH_HAND)).dot(R) > 0
    }
    if (up !== null && k >= FZ_TAKE.grip) { FREEZER_HELD.up = up; FREEZER_HELD.at = performance.now() }
    if (up !== null) freezerGrip(lid, freezerGripUp(up), LID_HAND); else freezerWay(lid, freezerReachAt(k, true), true, LID_HAND)
    freezerWay(lid, freezerReachAt(k, b.up), false, REACH_HAND)
    const right = b.right !== false, inn = freezerHoldAt(k, b.up), off = freezerLidHandAt(k, b.up)
    if (inn > 0) REACH_HAND.lerp(carryAt(o, right ? -1 : 1, A), inn)
    ud.armOut = true
    ud.reachRoom = AT_THE_FREEZER
    ud.stoop = { bend: freezerLeanAt(k, b.up) * 1.2, squat: 0, back: 0, nod: -0.1 }
    // (the lid's hand off it once it's down, back to his side as it hangs)
    const onLid = off < 0.05 ? LID_HAND : undefined
    ud.holdR = right ? onLid : REACH_HAND
    ud.holdL = right ? REACH_HAND : onLid
    b.has = k >= freezerGrabS(b.up)
    inHand(o, b.has ? REACH_HAND : null)
    return k >= freezerTakeS(b.up)
  }
  if (b.phase === 'back' && b.has) {
    const right = b.right !== false
    carryAt(o, right ? -1 : 1, REACH_HAND)
    ud.armOut = false; ud.stoop = false; ud.reachRoom = undefined
    ud.holdR = right ? undefined : REACH_HAND
    ud.holdL = right ? REACH_HAND : undefined
    inHand(o, REACH_HAND)
    return false
  }
  fishAway(o)
  return !lid
}
/** (the world) where his hand on `side` (1 his right) has it before him */
function carryAt(o: THREE.Object3D, side: number, out: THREE.Vector3) {
  o.updateWorldMatrix(true, false)
  o.getWorldDirection(F)
  return o.getWorldPosition(out).addScaledVector(F, CARRY.out).addScaledVector(R.set(-F.z, 0, F.x), side * CARRY.side).setY(out.y + CARRY.up)
}
/** whether he's to turn back with nothing (the cat gone, the shop opened, the doors about to be) */
export const fishOff = () => CAT_MEAL.step !== 'fetch' || !CAT_FEED.call
