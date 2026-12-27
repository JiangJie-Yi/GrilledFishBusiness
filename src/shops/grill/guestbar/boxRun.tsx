// (item 2032, the owner's 「特殊魚貨可拿來料理自己吃…、烤給員工犒賞…」) The owner to the box of ice for the rare fish a meal's to be made of: off from his fire to it, bent over it with both hands under
// the fish, lifted off the ice and home with it across his hands before him (GuestBar3D's errands walk him, as to the freezer for the cat's: guestbar/fishRun). What he does with it at his fire:
// Roasting's runSelfGrill; off the fire: guestbar/ownerMeal.
import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { SpecialId } from '@/data/specialFish'

import { beforeBox, ICE_BOX, onIce } from '@/shops/grill/kitchen/iceBoxNow'
import { turnSmooth } from '@/shops/grill/staff/commuteWalk'
import { mealOn, SPECIAL } from '@/shops/grill/stock/specialNow'
import { minutesNow } from '@/ui/kit/clockStore'
import { sleevesTo } from './barSeat'
import { FISH_URL } from './catFish'
import { placeIn } from './catPlate'
import { LAID, makeRareFish, ON_ICE, rareK, type RareFish } from './rareFish'

/** where he carries it: how far before him, up off his feet (the world's), clear of his belly, and his palms either side of its middle under it */
const CARRY = { out: 0.59, up: 0.72, side: 0.17 }
/** the take's beats (s): his hands down to it, under it a moment, up with it; how far he bends to it (radians) */
const DOWN = [0.12, 0.72] as const, GRASP = 0.86, UP = [0.92, 1.5] as const, BEND = 0.4
type Take = { phase: 'go' | 'take' | 'back'; t: number; yaw: number; has?: boolean; face?: number }

const ON = new THREE.Vector3(), MID = new THREE.Vector3(), AT = new THREE.Vector3(), F = new THREE.Vector3(), S = new THREE.Vector3(), PALM_R = new THREE.Vector3(), PALM_L = new THREE.Vector3()
const Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0)
const seg = (t: number, [a, b]: readonly [number, number]) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) }
let held: RareFish | null = null, dish: THREE.Object3D | null = null
/** the fish across his hands (put where they have it each frame by boxHands), as it lay on the ice */
export function BoxFishHand() {
  const { scene } = useGLTF(FISH_URL), fish = useMemo(() => makeRareFish('raw', 'rare-fish-held'), [])
  useEffect(() => { dish = scene; held = fish; return () => { if (held === fish) held = null } }, [scene, fish])
  return <primitive object={fish.g} />
}

/** whether he's to go for one now; and to turn back with nothing (moved on without him) */
export const rareDue = () => SPECIAL.meal?.step === 'fetch' && !!SPECIAL.kept.box.fish
/** where he stands to it, in `bar`'s frame, and what he faces there; null with no box in the room */
export function boxPlace(bar: THREE.Object3D) {
  if (!beforeBox(AT) || !onIce(ON)) return null
  bar.updateWorldMatrix(true, false)
  return { spot: bar.worldToLocal(AT.clone()).setY(0), face: bar.worldToLocal(ON.clone()) }
}
/** home with it: the fire's now */
export const boxHome = () => { mealOn('fetch', 'grill', minutesNow()) }
/** let go of it all */
export function boxAway(o: THREE.Object3D | null) {
  if (held) held.g.visible = false
  ICE_BOX.taken = false
  if (o) { o.userData.holdR = o.userData.holdL = o.userData.armR = o.userData.armL = undefined; o.userData.stoop = false }
}

/** his hands and the fish this frame (`b.t` into where he is with it), `o` his figure; whether he's done there */
export function boxHands(b: Take, o: THREE.Object3D, step: number): boolean {
  const ud = o.userData, f = held, id = SPECIAL.meal?.fish.id as SpecialId | undefined
  ud.trayDown = true
  if (b.phase === 'go' || (b.phase === 'back' && !b.has) || !id) { boxAway(o); return b.phase === 'take' }
  if (b.phase === 'take' && b.face !== undefined) b.yaw = turnSmooth(b.yaw, b.face, step)
  const there = b.phase === 'take' ? onIce(ON) : null
  if (b.phase === 'take' && !there && !b.has) return true
  // (his way he faces, and his left hand's way (the figure's own +x))
  o.updateWorldMatrix(true, false)
  o.getWorldDirection(F).setY(0).normalize()
  S.set(F.z, 0, -F.x)
  const k = rareK(id), size = ON_ICE, body = f?.g.children[0] as THREE.Mesh | undefined, half = (body?.geometry.boundingBox?.max.z ?? 0.05) * k * size
  o.getWorldPosition(MID).addScaledVector(F, CARRY.out)
  MID.y += CARRY.up
  const down = there ? seg(b.t, DOWN) : 1, up = there ? seg(b.t, UP) : 1
  if (there && b.t >= GRASP && !b.has) { b.has = true; ICE_BOX.taken = true }
  // (the fish's middle: on the ice till his hands are under it, then up to before him, over the box's rim first)
  if (there) AT.lerpVectors(ON, MID, up).y += 0.07 * Math.sin(Math.PI * up); else AT.copy(MID)
  const spread = CARRY.side
  PALM_R.copy(AT).addScaledVector(S, spread).y -= half * 0.7
  PALM_L.copy(AT).addScaledVector(S, -spread).y -= half * 0.7
  // (their way down to it: in from either side of the box, over its rim)
  if (there && down < 1) for (const [p, way] of [[PALM_R, 1], [PALM_L, -1]] as const) { p.addScaledVector(S, way * 0.12 * (1 - down)); p.addScaledVector(F, -0.16 * (1 - down)); p.y += 0.24 * (1 - down) + 0.1 * Math.sin(Math.PI * down) }
  const bend = there ? BEND * (down - up) : 0
  ud.stoop = bend > 0.02 ? { bend, squat: 0, back: 0, nod: -0.12 } : false
  ud.holdR = !there || b.t > DOWN[0] ? PALM_R : undefined
  ud.holdL = !there || b.t > DOWN[0] ? PALM_L : undefined
  sleevesTo(o)
  if (f) {
    const seen = !!b.has && !!dish && f.dress(dish, id) && !!f.g.parent
    f.g.visible = seen
    if (seen) placeIn(f.g, f.g.parent!, AT, Q.setFromAxisAngle(Y, Math.atan2(F.x, F.z) + Math.PI).multiply(LAID), k * size, k * size, k * size)
  }
  return there !== null && b.t >= UP[1]
}
