import * as THREE from 'three'
import { GRASP_K, LAY_K, type ChopHold } from '@/game/guests/chopHold'

/**
 * (item 1565, the owner's 「有時候會不曉得客人在幹嘛，像是在吸拇指，筷子也沒拿。」) What a customer's hands do with the things at their place,
 * worked out for FolkFigure: their chopsticks taken up off their rest and laid back on it (game/guests/chopHold's beats), and the tissue
 * from their drawer, wiped over the mouth and put down on the plate.
 *
 * The pair as the bar lays it: BarChopsticks' `chop-pair-<place>` piece, its middle on the bar's top, along its +x to the tips (which lie
 * up on the rest), its two sticks either side of it across its z. In the hand (FolkFigure's `chop` part) they run along +y from the grip,
 * across its x. A take: the right hand out from where it was, up over the bar's edge, over the pair and down onto it at its grip; closed
 * on it (GRASP_K: the bar's pair gone from the rest, the hand's where it lay), up with it, turned in the hand into the way it's eaten with
 * by the time it's over the food. A put: the same back.
 */

/** where the hand closes on the lying pair, in the piece's frame: a little behind its middle (FolkFigure's CHOP_GRIP of a stick from its
 * back end, as it's held to eat with), on the sticks' line as they rise toward the rest */
export const PAIR_GRIP = new THREE.Vector3(-0.015, 0.008, 0)
/** the bar's sticks' length in the piece's frame (barTableware's SETTING.chopL), and their slope up onto the rest (its chopTilt) */
export const PAIR_LEN = 0.22
const PAIR_TILT = Math.atan2(0.0075, 0.198)
/** the hand's middle this far over where it closes on them, in the body's frame (the mitten's foot on the sticks as it's turned
 * GRASP_TURN: its lowest corner 0.079 under its middle so), and that turn */
export const GRASP_OVER = 0.082
export const GRASP_TURN = -0.3
const ss = THREE.MathUtils.smoothstep

/** the hand's part of a take or a put: out to the pair (`reach`, 0..1 along it), or away from it (`lift`); none at rest or holding them */
export type ChopPart = { part: 'reach' | 'lift' | 'none'; e: number }
export function chopPart(h: ChopHold, out: ChopPart): ChopPart {
  const at = h.beat === 'take' ? GRASP_K : h.beat === 'put' ? LAY_K : -1
  if (at < 0) { out.part = 'none'; out.e = 0 }
  else if (h.k < at) { out.part = 'reach'; out.e = h.k / at }
  else { out.part = 'lift'; out.e = (h.k - at) / (1 - at) }
  return out
}
/** how far the pair in the hand has turned from lying as it lay on the rest (0) to held as it's eaten with (1); below 0, it isn't in the
 * hand. Taken up: turned in on the way up, done before the hand's over the food; laid down: turned out to lie as it will on the way there */
export function pairIn(h: ChopHold) {
  if (h.beat === 'hold') return 1
  if (h.beat === 'take') return h.k < GRASP_K ? -1 : ss((h.k - GRASP_K) / (1 - GRASP_K), 0.05, 0.85)
  if (h.beat === 'put') return h.k < LAY_K ? 1 - ss(h.k / LAY_K, 0.15, 0.95) : -1
  return -1
}
/** how far the pair in the hand has gone from its place in the hand to where it'll lie (0 to 1) as it's laid down: only as the hand comes down
 * over the rest with it (turned out to lie as it will on the way there, but carried in the hand till then). Laid ahead of the hand (as far as
 * it had turned), it slid out of the hand onto the rest with the hand still a hand's length off (item 1565's shots) */
export function pairLaid(h: ChopHold) {
  if (h.beat !== 'put') return 0
  return h.k < LAY_K ? ss(h.k / LAY_K, 0.72, 1) : 1
}
/** the hand's turn about its x through a take or a put: `from` setting out (or coming back to, as it lifts away), GRASP_TURN on the pair */
export function graspTurn(p: ChopPart, from: number, to: number) {
  if (p.part === 'reach') return from + (GRASP_TURN - from) * ss(p.e, 0.3, 1)
  if (p.part === 'lift') return GRASP_TURN + (to - GRASP_TURN) * ss(p.e, 0, 0.8)
  return to
}

const BASIS_X = new THREE.Vector3(0, 0, 1)
const BASIS_Y = new THREE.Vector3(Math.cos(PAIR_TILT), Math.sin(PAIR_TILT), 0)
const BASIS_Z = new THREE.Vector3(-Math.sin(PAIR_TILT), Math.cos(PAIR_TILT), 0)
/** the hand's pair turned and placed to lie as the bar's lies (in the piece's frame, made once): its grip on the piece's grip, along the
 * sticks to the tips, its two sticks across the piece's z; sized to them (`len`: the hand's pair's length in its own frame) */
const LIE = new THREE.Matrix4(), LIE_S = new THREE.Matrix4()
/** the world's matrix the hand's pair (`len` long in its own frame) would have, lying where the bar's pair lies (`pair`: the piece's world
 * matrix), into `out` */
export function lieMatrix(pair: THREE.Matrix4, len: number, out: THREE.Matrix4) {
  LIE.makeBasis(BASIS_X, BASIS_Y, BASIS_Z).setPosition(PAIR_GRIP)
  const s = PAIR_LEN / len
  LIE_S.makeScale(s, s, s)
  return out.multiplyMatrices(pair, LIE).multiply(LIE_S)
}
/** the grip on the lying pair in the world (`pair`: the piece's world matrix), into `out` */
export const gripOf = (pair: THREE.Matrix4, out: THREE.Vector3) => out.copy(PAIR_GRIP).applyMatrix4(pair)

/**
 * The tissue from the drawer (item 1565: the hands came up to the mouth with nothing in them, done eating, and stayed there while they
 * waited for the till: it read as sucking a thumb): a loose white wad of it in the right hand, crumpled (an icosahedron's 80 faces, each
 * corner pushed in or out a little by where it is, the same for a corner every face shares), a little flattened; at the hand's palm side
 * as it's turned to the mouth. In the hand's frame, its middle `at`.
 */
export const TISSUE_AT = new THREE.Vector3(0, 0.06, 0.035)
export const TISSUE_R = 0.05
export function tissueShape() {
  const g = new THREE.IcosahedronGeometry(TISSUE_R, 1)
  const p = g.attributes.position as THREE.BufferAttribute
  // (its corners, shared by the faces about them, pushed alike: found by where they are, rounded to a tenth of a millimetre)
  const push = new Map<string, number>()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`
    let k = push.get(key)
    if (k === undefined) { k = 0.78 + 0.4 * Math.abs((Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453) % 1); push.set(key, k) }
    p.setXYZ(i, x * k, y * k * 0.78, z * k)
  }
  g.deleteAttribute('uv')
  const merged = mergeCorners(g)
  merged.computeVertexNormals()
  merged.translate(TISSUE_AT.x, TISSUE_AT.y, TISSUE_AT.z)
  return merged
}
/** the icosahedron's faces' corners welded (three's polyhedra come unindexed): one corner one normal, so its ink line is unbroken */
function mergeCorners(g: THREE.BufferGeometry) {
  const p = g.attributes.position as THREE.BufferAttribute
  const at = new Map<string, number>(), pos: number[] = [], idx: number[] = []
  for (let i = 0; i < p.count; i++) {
    const key = `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`
    let n = at.get(key)
    if (n === undefined) { n = pos.length / 3; at.set(key, n); pos.push(p.getX(i), p.getY(i), p.getZ(i)) }
    idx.push(n)
  }
  g.dispose()
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  out.setIndex(idx)
  return out
}
