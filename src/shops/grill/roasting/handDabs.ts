// (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」) What the owner puts on a piece with his hand: he turns to it and has his hand out over it,
// his fingers, his brush or his spoon (Boss's dab, told by OWNER_GRILL), as soon as he's nothing else for his hands to do, and it lands as they do it
// (game/staff/dabs). It was all on at once, out of the middle of the food, his hand shaking over nothing half a turn off, or still at putting his fan away;
// and what goes on once it's off the fire, out of the air as he took it up. What goes on what and when, and how it shows, is Roasting's.
import * as THREE from 'three'
import type { Seasoning } from '@/data/menu'
import { askDab, dabS, newDabs, stepDabs, type DabAt, type DabHow, type DabLot } from '@/game/staff/dabs'
import { busyOf } from '@/game/staff/fireActs'
import { GAME_SPEED } from '@/scene/kit/speed'
import { DAB_AT } from '@/scene/people/crewMotionStore'
import { OWNER_GRILL } from '@/shops/grill/bar'
import { CHEF_CARRY } from './crew'
import type { Piece } from './piece'
import { alongOf, HOME, lookAt, topOf } from './tongsCarry'

/** all that goes on food (water doesn't: that's for the fire) */
export type Spice = Exclude<Seasoning, 'water'>
/** what he's at, and what's still waiting for his hand */
export const DABBING = newDabs<Piece, Spice>()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dabbing: DABBING })

/** off what each goes on: salt rubbed off his fingers, a glaze brushed, a powder or a paste off a spoon */
const HOW: Record<Spice, DabHow> = { salt: 'pinch', soy: 'brush', milk: 'brush', miso: 'brush', peanut: 'spoon', wasabi: 'spoon', shichimi: 'spoon', yuzu: 'spoon', lemon: 'spoon' }
/** (s) how long it can wait for him: over the fire; set down off it (its plate waits with it) */
const WAIT = { fire: 5, off: 1.2 }
/** set down off the fire no further from his place than this, his hand comes over it (the tray by the fire; not the plating place, two metres and more off) */
const NEAR = 1.7

/** `kind`'s to go on `p`, and does so much to its 美味 */
export const putOn = (p: Piece, kind: Spice, taste: number) => askDab(DABBING, p, kind, HOW[kind], taste, p.collected ? WAIT.off : WAIT.fire)

const V = new THREE.Vector3()
/** where what's put on it comes down (the fire's frame): the top of it stood in the fire, the middle of it lying down */
export function dabTop(p: Piece, out: THREE.Vector3) {
  topOf(p, out); alongOf(p, 0, V)
  return out.y - V.y > out.distanceTo(V) * 0.5 ? out : alongOf(p, 0.45, out)
}

/** whether he's at his fire (this frame) */
let there = false
function whereIs(p: Piece): DabAt {
  if (p.eaten || p.trash >= 0 || !p.wasPresent || p.stickOnly) return 'gone'
  if (!there) return 'itself'
  if (!p.collected) return p.staged || p.homeFlight < 1 ? 'coming' : 'here'
  if (p.flight < 1 || CHEF_CARRY.key === p.key) return 'coming'
  return Math.hypot(p.node.position.x - HOME.x, p.node.position.z - HOME.z) < NEAR ? 'here' : 'itself'
}

/** a frame of it, `dt` s of the game's on (`f` the fire's frame): `free`, his hands have nothing else to do; `here`, he's at his fire; `lot`, what lands
 * of it. True while he's at one */
export function handDabs(f: THREE.Object3D, dt: number, free: boolean, here: boolean, lot: DabLot<Piece, Spice>) {
  const D = DABBING, G = OWNER_GRILL, was = D.now !== null
  there = here
  const begun = stepDabs(D, dt, free, dabS(busyOf(G.over + G.onBoard)), whereIs, lot, DAB_AT)
  if (!D.now) { if (was) G.dabUntil = 0; return false }
  if (begun) { G.dab = D.now.how; f.localToWorld(dabTop(D.now.on, G.dabAt)) }
  // (the motion of it on the game's time, as what lands is: his hands' clock is the wall's)
  const ms = 1000 / Math.max(1, GAME_SPEED.value)
  G.dabFor = D.s * ms
  G.dabUntil = performance.now() + (D.s - D.t) * ms
  lookAt(f, alongOf(D.now.on, 0.5, V))
  return true
}
