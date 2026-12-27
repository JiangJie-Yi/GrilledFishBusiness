// (item 1947, the owner's 「明明是在喝飲品，但食物卻在減少; 被咬的感覺可以更真實、自然。」) A customer's chopsticks, and what's told across between their figure (FolkFigure: where
// the tips and the hand are) and whoever draws what they eat (roasting/morsel: what's in the tips, hung there, so that it goes with them to the very frame;
// guestbar/eating: their rice and their dishes): where the next mouthful's picked up, how wide it is between the tips, how far past them it's bitten at. What
// they picked up was a small eight-sided bead, the piece itself lying on its plate getting smaller.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'

/** a stick from its end to its tip, how far down it the hand has it (the figure's own measure), and the tips from the hand, along the pair (+y) */
export const CHOP_LEN = 0.3
export const CHOP_GRIP = 0.13
export const TIP_Y = CHOP_LEN - CHOP_GRIP
/** how far in from the tips' very ends what's picked up has its middle */
export const GRIP_Y = TIP_Y - 0.014

export type Tips = {
  /** the pair's part of their figure (none in hand: nought in size), and the hand's */
  chop: THREE.Object3D
  hand: THREE.Object3D
  /** where this mouthful's picked up from, in the world (`ok`: told) */
  food: THREE.Vector3
  ok: boolean
  /** how wide what's in the tips is, and how far past them their teeth meet on it (the figure's own measure) */
  wide: number
  past: number
  /** eaten out of the hand: where it's bitten, from the hand (the figure's own measure and way) */
  lip: THREE.Vector3
  /** their bowl of rice (SideBowls' key; '' none), where its foot stands on the bar and how it's turned there, and how high the rice stands in it (the world's) */
  bowl: string
  bowlAt: THREE.Vector3
  bowlQ: THREE.Quaternion
  riceUp: number
  /** that bowl up in their other hand: only then the tips go in it (guestbar/eating) */
  up: boolean
  /** a word of theirs up, or a cheer just begun: the next mouthful waits on it a moment (game/guests/meal's hushed) */
  talking: boolean
  /** at their food, the hand that eats free for it (their phone or their book put away) */
  eats: boolean
  /** which place they're at (guestbar/eating's to say; -1 not told yet) */
  seat: number
}
export const newTips = (chop: THREE.Object3D, hand: THREE.Object3D): Tips =>
  ({ chop, hand, food: new THREE.Vector3(), ok: false, wide: 0, past: 0, lip: new THREE.Vector3(), bowl: '', bowlAt: new THREE.Vector3(), bowlQ: new THREE.Quaternion(), riceUp: 0, up: false, talking: false, eats: false, seat: -1 })
/** each customer sat at the bar, by their id (their figure puts it there, and takes it away as it goes) */
export const TIPS = keep(import.meta.hot, 'TIPS', new Map<number, Tips>())
/** taken away: what was hung on them let go of first, before the figure's let go of (it's another's: roasting/morsel's) */
export function dropTips(id: number, t: Tips) {
  if (TIPS.get(id) === t) TIPS.delete(id)
  for (const on of [t.chop, t.hand]) for (let i = on.children.length - 1; i >= 0; i--) if (on.children[i].userData.morsel) on.children[i].removeFromParent()
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __tips: TIPS })
