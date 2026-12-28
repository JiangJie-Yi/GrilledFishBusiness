// A hand held to where something of the shop's is, to the last bit (item 1832: on the irons as they go round with a stick of charcoal). Two frames have
// a hand in it: the figure's own (its body, its reach, the acting laid over both) and that of whoever moves the thing; and which of them comes
// first goes by who was hired, or came into the scene, when. Put there by one of them only, it was where the other left it whenever that came
// later: the third cook's hand was 24 cm off the irons through a whole round (48 at the most), measured in the shop (2026-12-22). So both do it.
import * as THREE from 'three'
import { reachArm } from './sleeves'

/** a figure's hand on something (its walker's userData.pins): the one at its +x (1) or its -x (-1); where that is now, in the world; how far it's
 * taken there of the way from where the figure has it (0..1); and, for a hand whose bone isn't in it (the owner's), its middle in its bone's frame;
 * `now` (item 2026): has `at` where it is for them as they're stood just then (walked on since: a hand held to where it had been was out behind them); `into`: the way into what it's on, if that's
 * something upright before them (a door's leaf; the world's, flat, length 1): their body goes along that for it, never into it (./bodyReach); `arm`: their arm's out to it too (a door's: their
 * sleeve by itself only swings half way up to a hand, and the mitten was on the pull with no arm to it) */
export type Pin = { side: 1 | -1; at: THREE.Vector3; k: number; palm: THREE.Vector3 | null; now?: () => void; into?: THREE.Vector3 | null; arm?: boolean }
const V = new THREE.Vector3(), PALM = new THREE.Vector3()

/** the hand put there: by the figure, last of all it does in its frame; by whoever moves the thing, as soon as it has */
export function pinHand(hand: THREE.Object3D | null | undefined, p: Pin) {
  const up = hand?.parent
  if (!hand || !up || p.k <= 0) return
  p.now?.()
  up.worldToLocal(V.copy(p.at))
  if (p.palm) V.sub(PALM.copy(p.palm).multiply(hand.scale).applyQuaternion(hand.quaternion))
  hand.position.lerp(V, p.k)
  // (whoever's figure it is has their arms back as they were first thing in each frame)
  if (p.arm) reachArm(hand, Math.max((hand.userData.armOut as number | undefined) ?? 0, p.k))
}
/** (item 2040) how far each hand's been brought back to its arm's length this frame, in its own parent's frame (./bodyReach). Kept here, not in its userData: a figure copied has that gone through
 * JSON, and a vector in it came out as plain numbers */
export const BROUGHT = new WeakMap<THREE.Object3D, THREE.Vector3>()
/** (item 2040, the owner's 「手臂還是會伸長」) and by whoever moves the thing, after the figure's had it no further off than its arm goes (./bodyReach): as far short of it as that had it. Put right on a
 * door's pull once more, as they went by it the mitten was up to 0.75 of them from the shoulder its sleeve ends short of */
export function pinAgain(hand: THREE.Object3D | null | undefined, p: Pin) {
  pinHand(hand, p)
  const by = hand ? BROUGHT.get(hand) : undefined
  if (hand?.parent && by && p.k > 0) hand.position.addScaledVector(by, Math.min(1, p.k))
}
