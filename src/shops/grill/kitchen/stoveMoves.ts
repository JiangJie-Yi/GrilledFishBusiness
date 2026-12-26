// Where the stove's pans and the fryer's basket are as the third cook holds them by their handles, and where on them his hand is (item 1829, the owner's 「目前的動作太過
// 拘束、死板，尤其是正在燒烤的時候」): one working out for what draws them (Stove.tsx) and for his hands (guestbar/platerActing), so that the two are never apart. When
// they're moved is game/staff/platerActs'. In the stove's own frame and the fryer's (their models' metres: +x to his right, +z toward him, 0 the counter's top).
import * as THREE from 'three'
import { KITCHEN_DISHES, type Cookware } from '@/data/kitchenDishes'
import { basketAt, fryPanOn, newBasket, newPan, panAside, panAt, type BasketAt, type PanAt } from '@/game/staff/platerActs'

export type Pan = 'fry' | 'square' | 'pot'
const WARES = new Map<string, Cookware>(KITCHEN_DISHES.map((d) => [d.id, d.ware]))
/** what a dish is made in */
export const wareOf = (id: string): Cookware | null => WARES.get(id) ?? null
/** a dish on at the stove or the fryer (bar.ts's cookingAt): which, how far along (s) of its whole time there */
export type Cooking = { id: string; t: number; of: number }

/** the frying pan's handle turned out toward the cook's left front (out to the left it lay over the rice cooker) */
export const PAN_TURN = 1.31
/** where each is with nobody at it, as Stove.tsx has them in the scene: on the burner; the little pot's place beside it; the square pan's on its hook (its turn, and how
 * much larger it's drawn there than on the burner); the fryer's two baskets hung on their bar, the left one and the right (item 1971: one for chips, one for what's in batter) */
export const PLACES = {
  burner: new THREE.Vector3(-0.05, 0.048, -0.006), pot: new THREE.Vector3(-0.223, 0, -0.237), baskets: [new THREE.Vector3(-0.0517, -0.005, -0.0155), new THREE.Vector3(0.0803, -0.005, -0.0155)],
  hook: new THREE.Vector3(0.155, 0.141, -0.295), hung: new THREE.Quaternion(), hungSize: 1,
}
/** the frying pan stood out of the way of another, on the counter between the stove and him, its handle toward him */
const ASIDE = new THREE.Vector3(0.02, 0.003, 0.36), ASIDE_TURN = 0.8
/** his hand on each one's handle, from its middle, in its own frame: over the wood, not down in the counter with it */
const GRIP: Record<Pan, THREE.Vector3> = { fry: new THREE.Vector3(-0.245, 0.07, 0), square: new THREE.Vector3(0, 0.066, 0.24), pot: new THREE.Vector3(-0.2, 0.072, 0) }
/** (item 1970) how far out its bottom's edge is from its middle: what rests on the gas ring's claws as it's tipped */
const FOOT: Record<Pan, number> = { fry: 0.1, square: 0.09, pot: 0.072 }
const BASKET_GRIP = new THREE.Vector3(0, 0.15, 0.285)
/** the draining rack's middle (blender/fryer.py: RX, RACK_Y) */
export const RACK_AT = new THREE.Vector3(0.3023, 0.052, 0)
/** how far a basket's let down into the oil, and drawn forward off its hooks; carried out over the rack, where its handle is across it there, how far up, and how far it's tipped (radians) */
const BASKET_DROP = 0.078, OFF_HOOKS = 0.014, OVER_RACK = { x: RACK_AT.x - 0.06, y: 0.07, tip: 1.9 }

const UP = new THREE.Vector3(0, 1, 0), OUT = new THREE.Vector3(0, 0, 1)
const G = new THREE.Vector3(), D = new THREE.Vector3(), AXIS = new THREE.Vector3(), R = new THREE.Quaternion(), T = new THREE.Quaternion()
const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }

/** how much larger a pan's drawn than on the burner (the square one's so on its hook) */
export const panSize = (ware: Pan, p: PanAt) => (ware === 'square' ? 1 + (PLACES.hungSize - 1) * (1 - p.on) : 1)
/** a pan held so (`p`): its middle `pos` and its turn `q` in the stove's frame, and where his hand is on its handle */
export function panPlace(ware: Pan, p: PanAt, pos: THREE.Vector3, q: THREE.Quaternion, hand: THREE.Vector3) {
  // (set down where it's cooked in, or on its way there from where it waits)
  if (ware === 'square') { q.copy(PLACES.hung).slerp(T.identity(), p.on); pos.lerpVectors(PLACES.hook, PLACES.burner, p.on) }
  else if (ware === 'pot') { q.setFromAxisAngle(UP, PAN_TURN * p.on); pos.lerpVectors(PLACES.pot, PLACES.burner, p.on) }
  else { q.setFromAxisAngle(UP, ASIDE_TURN + (PAN_TURN - ASIDE_TURN) * p.on); pos.lerpVectors(ASIDE, PLACES.burner, p.on) }
  // (moved by its handle, tipped about it)
  G.copy(GRIP[ware]).multiplyScalar(panSize(ware, p)).applyQuaternion(q)
  D.copy(G).setY(0)
  if (D.lengthSq() < 1e-4) D.copy(OUT); else D.normalize()
  hand.copy(pos).add(G).addScaledVector(D, p.slide)
  hand.y += p.up
  if (p.tip || p.roll) {
    R.setFromAxisAngle(AXIS.set(D.z, 0, -D.x), p.tip).multiply(T.setFromAxisAngle(D, -p.roll))
    q.premultiply(R)
    G.applyQuaternion(R)
  }
  pos.copy(hand).sub(G)
  // (item 1970: over the burner it's never down among the claws it stands on: pulled back to be tossed, its far side tipped down, it's that edge of its bottom that rests on
  // them, and his hand's up with it)
  if (p.on > 0.999) {
    const level = 1 - 2 * (q.x * q.x + q.z * q.z), sunk = PLACES.burner.y + FOOT[ware] * Math.sqrt(Math.max(0, 1 - level * level)) - pos.y
    if (sunk > 0) { pos.y += sunk; hand.y += sunk }
  }
}
/** what's in a pan, `lift` off its floor (and so far along it, `along`): thrown up and turned over away from him and back with the toss */
export function foodIn(p: PanAt, lift: number, panPos: THREE.Vector3, panQ: THREE.Quaternion, pos: THREE.Vector3, q: THREE.Quaternion, along = 0) {
  pos.set(0, lift, along).applyQuaternion(panQ).add(panPos)
  pos.y += p.fly
  q.copy(panQ)
  if (p.over) q.multiply(T.setFromAxisAngle(OUT, p.over))
}

/** the basket held so (`b`), in the fryer's frame, as a pan is */
export function basketPlace(b: BasketAt, pos: THREE.Vector3, q: THREE.Quaternion, hand: THREE.Vector3) {
  const home = PLACES.baskets[b.side > 0 ? 1 : 0]
  q.setFromAxisAngle(OUT, -OVER_RACK.tip * soft((b.over - 0.45) / 0.55))
  hand.copy(home).add(BASKET_GRIP)
  hand.x += (OVER_RACK.x - home.x) * b.over + b.jog
  hand.y += b.up + OVER_RACK.y * b.over - BASKET_DROP * b.down
  hand.z += OFF_HOOKS * b.off
  pos.copy(hand).sub(G.copy(BASKET_GRIP).applyQuaternion(q))
}
/** (item 1971) how much smaller what's fried lies in a basket than spread out on the rack; how far over the basket's floor */
const HEAPED = new THREE.Vector3(0.66, 0.74, 1), SPREAD_OUT = new THREE.Vector3(1, 1, 1), FLOOR_UP = 0.004, LEVEL = new THREE.Quaternion()
/** what's in it: in the oil with it, up with it, and tipped out of it onto the rack, where it lies till it's plated (`at`, `turn`: the basket's, basketPlace's) */
export function friedAt(b: BasketAt, at: THREE.Vector3, turn: THREE.Quaternion, food: THREE.Object3D) {
  const k = soft(b.out)
  food.position.set(0, FLOOR_UP, 0).applyQuaternion(turn).add(at).lerp(RACK_AT, k)
  food.position.y += 0.04 * Math.sin(Math.PI * k)
  food.quaternion.copy(turn).slerp(LEVEL, k)
  food.scale.lerpVectors(HEAPED, SPREAD_OUT, k)
}

/** the pans now: which he has over the burner (null: none's in use), how it's held, and the frying pan stood by for another, or back on the burner */
export const PANS = { ware: null as Pan | null, held: newPan(), by: newPan(), /** whether the frying pan stood by already as what's on was begun */ wasBy: false }
PANS.held.full = false
let since = Infinity
/** ... by what's on the stove now (`ck`), the same however often it's asked in a frame */
export function pansNow(ck: Cooking | null): typeof PANS {
  const w = ck ? wareOf(ck.id) : null
  if (!ck || !w || w === 'basket' || w === 'board') { since = Infinity; PANS.held.full = false; return PANS }
  // (another dish begun)
  if (ck.t < since) PANS.wasBy = PANS.by.on < 0.5
  since = ck.t
  PANS.ware = w
  panAt(w, ck.t, ck.of, PANS.held, PANS.wasBy)
  panAside(w === 'fry' ? PANS.held.on : fryPanOn(w, ck.t, PANS.wasBy), PANS.by)
  return PANS
}
/** what's in use put back where it belongs with nobody at it (he was called off with it in his hand; at a dish's end it's there already): a frame of it (once a frame,
 * by what draws them) */
export function pansLeft() {
  const w = PANS.ware, p = PANS.held
  if (!w) return
  const rest = w === 'fry' ? 1 : 0
  p.slide *= 0.8; p.up *= 0.8; p.tip *= 0.8; p.roll *= 0.8; p.fly *= 0.8; p.over = 0
  p.on += (rest - p.on) * 0.2
  if (w !== 'fry') panAside(PANS.by.on + ((PANS.by.on < 0.5 ? 0 : 1) - PANS.by.on) * 0.2, PANS.by)
  if (Math.abs(p.on - rest) > 0.004 || Math.abs(p.slide) + p.up + Math.abs(p.tip) + Math.abs(p.roll) > 0.004) return
  if (w === 'fry') panAside(1, PANS.by); else panAside(PANS.by.on < 0.5 ? 0 : 1, PANS.by)
  PANS.ware = null
}

/** the fryer's basket in use now, by what's on in it (`ck`): the chips' the left one, what's in batter the right one's (item 1971) */
export const BASKET = newBasket()
export function basketNow(ck: Cooking | null): BasketAt {
  if (!ck) return BASKET
  BASKET.side = ck.id === 'Fries' ? -1 : 1
  return basketAt(ck.t, ck.of, BASKET)
}
/** ... and hung back with nobody at it, a frame of it (off its hooks till it's up to them) */
export function basketLeft() {
  BASKET.out = BASKET.jog = 0
  BASKET.down = back(BASKET.down); BASKET.up = back(BASKET.up); BASKET.over = back(BASKET.over)
  if (BASKET.down < 0.02) BASKET.off = back(BASKET.off)
}
/** whether it's hung up, nothing going on with it */
export const basketHung = (b: BasketAt) => !(b.down || b.up || b.over || b.off || b.jog)
const back = (k: number) => (Math.abs(k) < 0.004 ? 0 : k * 0.86)
