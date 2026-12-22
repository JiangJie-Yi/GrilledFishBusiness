// A skewered piece's iron rod, kept in its food (item 1825, the owner's 「鐵籤和食材的模型很容易分離，開二倍速時更明顯」). The rod and the food are meshes
// of one node, so they go wherever it goes together; what can part them is what's done to one of the two alone: the rod made the shop's iron one
// as its piece is first found (fitRod), drawn in and out along itself (Roasting's frame, from its place in the food, rodHome), and turned
// with its piece on the fire (turnOnRod).
//
// They parted because a dish's further portions are copies Dish makes of the first one's node as it is at that moment, and the first's own rod
// was taken for the model's: a copy made while the first lay on its plate, its rod drawn out, had its own fitted where that had got to, a
// rod's length clear of its food, for as long as the page was open; made before the first had been skewered (its rod drawn at a thousandth),
// one as short as rods go, ending at its food's middle; and any other, one fitted along the iron's fish, a lobe of its tail taken for the
// bamboo's far end, 1.2 to 1.8 degrees askew and 1.5 to 2 cm off its food's middle. So a piece is first made as the model has it (asModel).
import * as THREE from 'three'
import { PUSH_S } from '@/game/kitchen/chefFlow'
import { shoved } from '@/game/staff/boardWork'
import type { Piece } from './piece'
import { PULL_MS, PULL_OUT, rodReach, ROD_LEN, standardStick } from './pieceLook'
import { STICK_FOOT_R, STICK_TOP_R, STICK_TOP_Y } from './tools'
import { unlayCopy } from './plateLay'
import { ONE, STICK_AXIS, STICK_TURN } from './tuning'

/**
 * A piece's meshes as the model has them, before anything's measured on it or made for it: its food off its plate (plateLay), its rod the
 * model's bamboo again, through its food and at its own size. For a further portion, a copy of the first as that was just then, and for one
 * found again after the 3D view's been made anew, left as it was
 */
export function asModel(node: THREE.Object3D) {
  unlayCopy(node)
  node.traverse((o) => {
    const m = o as THREE.Mesh
    const bamboo = m.isMesh ? (m.geometry?.userData.modelRod as THREE.BufferGeometry | undefined) : undefined
    if (!bamboo) return
    m.geometry = bamboo
    // (its ink line's hull, inside it, has no place of its own; a copy's rodHome is only its numbers, not a vector)
    const home = m.userData.rodHome as { x: number; y: number; z: number } | undefined
    if (!home) return
    m.position.set(home.x, home.y, home.z)
    m.scale.setScalar(1)
  })
}

/** what of a piece its rod's fitted by */
export type Rodded = Pick<Piece, 'key' | 'node' | 'homeP' | 'homeQ0' | 'sticks' | 'stickMid'>

/** (every rod the one iron skewer, whatever the model made it) the model's rod `m` of a piece made it: its shape, where it sits through the food
 * and the way it's drawn out kept with it */
export function fitRod(p: Rodded, m: THREE.Mesh) {
  // (the way out from the fire, in the rod's own frame: from its place's bearing round the hearth, brought back through the piece's turn and
  // size and the rod's own turn in it)
  const sc = (p.node.userData.home?.s as THREE.Vector3 | undefined) ?? ONE
  const phi = Math.atan2(p.homeP.z, p.homeP.x)
  const outward = new THREE.Vector3(Math.cos(phi), 0, Math.sin(phi)).applyQuaternion(p.homeQ0.clone().invert()).divide(sc)
    .applyQuaternion(m.quaternion.clone().invert()).normalize()
  // (and the way up, there: which of its ends is down in the hearth)
  const upIn = new THREE.Vector3(0, 1, 0).applyQuaternion(p.homeQ0.clone().invert()).divide(sc).applyQuaternion(m.quaternion.clone().invert()).normalize()
  const bamboo = m.geometry
  const rod = standardStick(bamboo, sc, m.quaternion, outward, upIn, ROD_LEN.get(p.key) ?? ROD_LEN.set(p.key, rodReach(m, p.node, upIn, sc)).get(p.key)!)
  // (item 1825: the model's own kept with it, for asModel)
  rod.geo.userData.modelRod = bamboo
  m.geometry = rod.geo
  for (const c of m.children) if (c instanceof THREE.Mesh && c.name.endsWith('_outline')) c.geometry = rod.geo
  p.stickMid = rod.mid.clone().applyQuaternion(m.quaternion).add(m.position)
  // (where it sits through the food, and the way out by its loop end: pulled, it slides out of the food that way (the owner's, 2026-11-12:
  // drawn out, not shrunk away))
  m.userData.rodHome = m.position.clone()
  m.userData.rodOut = rod.out.clone().applyQuaternion(m.quaternion)
  m.userData.rodTurn = m.quaternion.clone()
  p.sticks.push(m)
}

/** a skewered piece lying flat on the board, told along its rod and up from the board (the world's lengths, in the piece's own turn): its rod's line and
 * the way to its loop end (`u`), the way up as it lies (`up`), a point on the rod (`mid`); from there, how far on the loop's end and the
 * point are, its food's two ends, and how high its food comes; all of the rod */
export type Span = { u: THREE.Vector3; up: THREE.Vector3; mid: THREE.Vector3; loop: number; tip: number; lo: number; hi: number; top: number; long: number }
const SPAN_V = new THREE.Vector3(), SPAN_M = new THREE.Matrix4()
/** ... measured off its shape, once for each */
export function spanOf(p: Pick<Piece, 'node' | 'homeP' | 'homeQ0' | 'sticks' | 'stickMid' | 'food' | 'loose'>): Span {
  const n = p.node
  if (n.userData.span) return n.userData.span as Span
  const sc = (n.userData.home?.s as THREE.Vector3 | undefined) ?? ONE, rod = p.sticks[0], out = rod?.userData.rodOut as THREE.Vector3 | undefined
  const s: Span = { u: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), mid: new THREE.Vector3(), loop: 0, tip: 0, lo: Infinity, hi: -Infinity, top: 0, long: 0 }
  if (out && p.stickMid) {
    s.u.copy(out).multiply(sc)
    s.long = s.u.length()
    s.u.normalize()
    s.mid.copy(p.stickMid).multiply(sc)
    // (which way of it is up as it lies: the way out from the fire as it stands there (Roasting's flatQ))
    const phi = Math.atan2(p.homeP.z, p.homeP.x), lean = STICK_FOOT_R - STICK_TOP_R
    const stick = new THREE.Vector3(-lean * Math.cos(phi), STICK_TOP_Y, -lean * Math.sin(phi)).normalize()
    s.up.set(Math.cos(phi), 0, Math.sin(phi))
    s.up.addScaledVector(stick, -s.up.dot(stick)).normalize().applyQuaternion(p.homeQ0.clone().invert())
  }
  const each = (m: THREE.Mesh, at: THREE.Vector3 | undefined, f: (along: number, high: number) => void) => {
    const pos = m.geometry.getAttribute('position')
    SPAN_M.compose(at ?? m.position, (m.userData.rodTurn as THREE.Quaternion | undefined) ?? m.quaternion, ONE)
    for (let i = 0; i < pos.count; i++) { SPAN_V.fromBufferAttribute(pos, i).applyMatrix4(SPAN_M).multiply(sc).sub(s.mid); f(SPAN_V.dot(s.u), SPAN_V.dot(s.up)) }
  }
  if (rod) each(rod, rod.userData.rodHome as THREE.Vector3 | undefined, (a) => { s.loop = Math.max(s.loop, a); s.tip = Math.max(s.tip, -a) })
  for (const m of p.food) each(m, undefined, (a, h) => { s.lo = Math.min(s.lo, a); s.hi = Math.max(s.hi, a); s.top = Math.max(s.top, h) })
  if (s.lo > s.hi) s.lo = s.hi = 0
  n.userData.span = s
  return s
}

/** a skewered piece's turn as it lies on the board (`q`, Roasting's flatQ), its rod brought level: each leans its own way over the fire, and laid flat as they
 * all stand there on the average it was up to 9 degrees off (a leek's loop 5.6 cm down in the board, where the second cook's hand is to push it: item 1829) */
export function levelled(p: Parameters<typeof spanOf>[0], q: THREE.Quaternion) {
  if (!p.sticks.length) return q
  SPAN_V.copy(spanOf(p).u).applyQuaternion(q)
  LEVEL.copy(SPAN_V).setY(0)
  return LEVEL.lengthSq() < 1e-6 ? q : q.premultiply(LEVEL_Q.setFromUnitVectors(SPAN_V, LEVEL.normalize()))
}
const LEVEL = new THREE.Vector3(), LEVEL_Q = new THREE.Quaternion()

/** how long a rod takes to be pushed through its food on the board (ms) */
const PUSH_MS = PUSH_S * 1000
/**
 * Whether a piece with no rod yet is to have one pushed through it now: near the end of its preparing on the board, or with none to come
 * (put straight on the fire). `byHand`: the shop shut, what's on the board is skewered by the player. Not while it's still to be fetched;
 * nor in the frame it's ordered, before that's said of it (`wasPresent`): item 1825, every first portion was skewered then, in the freezer,
 * and brought to the board with its rod through it
 */
export const toPierce = (p: Pick<Piece, 'skewerAt' | 'wasPresent' | 'fetching' | 'staged' | 'prepUntil' | 'pushMs'>, now: number, byHand: boolean) =>
  p.skewerAt === undefined && p.wasPresent && !p.fetching && !(byHand && p.staged)
  && (!p.staged || p.prepUntil === undefined || now >= p.prepUntil - (p.pushMs ?? PUSH_MS))
/** whether its rod's wholly in: only then is it taken up off the board. Item 1825: with nobody at the board to have done it, it was in the owner's
 * hands with the rod still on its way through it */
export const rodIn = (p: Pick<Piece, 'skewerAt' | 'pushMs'>, now: number) => p.skewerAt !== undefined && now - p.skewerAt >= (p.pushMs ?? PUSH_MS)
/** how far through its going in it is, `now` (0..1) */
export const pushAt = (p: Pick<Piece, 'skewerAt' | 'pushMs'>, now: number) => (p.skewerAt === undefined ? 0 : Math.min(1, Math.max(0, now - p.skewerAt) / (p.pushMs ?? PUSH_MS)))

/** how far out of its place its loop end is held as it's begun with (the world's lengths), at the most: no further than it was before it had one to
 * push it (Roasting says how far there's room) */
export const PUSH_OUT = 0.5
/** a rod going in, `k` (0..1) of the way: how far out of its place its loop end still is, and how much of itself it's drawn at. It's held by its loop
 * end and never leaves the hand that pushes it; its point starts at the near end of its food and is where it stays at the end. (Rods are as
 * long as he is tall to the shoulder, and there's half a metre of room between the board and the owner: of one that far out, what's not to
 * be seen yet is left out, shorter by as much and so thinner, whole again before its point comes out of the far end) */
export function pushed(s: Pick<Span, 'loop' | 'tip' | 'hi' | 'long'>, room: number, k: number, out: { off: number; size: number }) {
  const first = Math.min(1, Math.max(0.05, (s.loop + room - s.hi) / Math.max(0.01, s.long)))
  out.off = room * (1 - k)
  out.size = first + (1 - first) * Math.min(1, k / 0.75)
  return out
}
const NOW_IN = { off: 0, size: 1 }
/** how far a rod's drawn out of its food `ms` after it began to be, in its own lengths: quicker as it comes, its whole length and a little more */
export const drawnOut = (ms: number) => { const t = Math.min(1, Math.max(0, ms) / PULL_MS); return PULL_OUT * t * t }
/**
 * Whether it's clear of its food by then: only then does the food lie down off it on its plate (plateLay). Item 1825: it began to at six
 * tenths of the way, the rod four tenths of its length out and still through it all, and at double speed was laid out side by side before
 * the rod was gone, the two seen apart
 */
export const rodClear = (ms: number) => ms >= PULL_MS

/**
 * A piece's rod as it's drawn this frame, worked out afresh each time from where it sits in its food (rodHome), nothing added up: pushed in by its
 * loop (pushed, above; item 1829: it grew out of the middle of its food both ways, nobody's hand near), drawn out by it as it's pulled, then
 * gone to the bucket; none before or after. `larger`: how much larger than at home the piece is drawn in the world now; the rod taken back
 * by as much, every rod the one standard size
 */
export function drawRod(p: Pick<Piece, 'sticks' | 'skewerAt' | 'pushMs' | 'pushRoom' | 'pushNth' | 'pushOf' | 'pullAt' | 'stickOnly' | 'stickMid'> & Parameters<typeof spanOf>[0], now: number, larger: number) {
  const keep = larger > 1 ? 1 / larger : 1
  const grow = p.skewerAt === undefined ? 0 : p.pullAt !== undefined ? 1 - Math.min(1, (now - p.pullAt) / PULL_MS) : pushAt(p, now)
  for (const m of p.sticks) {
    const home = m.userData.rodHome as THREE.Vector3 | undefined
    if (m.userData.rodHeld) { m.userData.rodHeld = false; m.quaternion.copy(m.userData.rodTurn as THREE.Quaternion) }
    if (p.pullAt !== undefined && !p.stickOnly && home) {
      // (pulled: drawn out along itself by its loop, then gone to the bucket)
      m.visible = now - p.pullAt < PULL_MS
      m.scale.setScalar(keep)
      m.position.copy(home).addScaledVector(m.userData.rodOut as THREE.Vector3, keep * drawnOut(now - p.pullAt))
      continue
    }
    if (home) m.position.copy(home)
    m.visible = p.skewerAt !== undefined && p.pullAt === undefined && !p.stickOnly ? true : p.stickOnly && p.pullAt === undefined
    m.scale.setScalar((p.stickOnly ? 1 : m.visible ? 1 : 0.001) * keep)
    if (!home || !p.stickMid || !m.visible || p.stickOnly || grow >= 1) continue
    const s = spanOf(p), out = m.userData.rodOut as THREE.Vector3
    pushed(s, p.pushRoom ?? PUSH_OUT, shoved(grow, p.pushNth ?? 0, p.pushOf ?? 1), NOW_IN)
    // (its loop's end that far out along itself, the rest of it that size from there)
    LOOP.copy(p.stickMid).sub(home).addScaledVector(out, s.loop / s.long)
    m.scale.setScalar(NOW_IN.size * keep)
    m.position.addScaledVector(out, NOW_IN.off / s.long).addScaledVector(LOOP, 1 - NOW_IN.size)
  }
}
const LOOP = new THREE.Vector3(), HELD_V = new THREE.Vector3(), HELD_Q = new THREE.Quaternion(), HELD_NQ = new THREE.Quaternion()
/**
 * A rod in the hand that's to push it through its piece, not in it yet (the second cook's, out of the holder: boardHands): its loop's end at `end`
 * (the world), lying the way `way` from its point to its loop, `size` of itself
 */
export function holdRod(p: Pick<Piece, 'sticks' | 'stickMid'> & Parameters<typeof spanOf>[0], end: THREE.Vector3, way: THREE.Vector3, size: number) {
  const s = spanOf(p), n = p.node
  n.updateWorldMatrix(true, false)
  n.getWorldQuaternion(HELD_NQ)
  // (from the way it lies in its food to the way it's held, in the piece's own frame)
  HELD_Q.setFromUnitVectors(s.u, HELD_V.copy(way).applyQuaternion(HELD_NQ.invert()).normalize())
  n.worldToLocal(HELD_V.copy(end))
  for (const m of p.sticks) {
    const home = m.userData.rodHome as THREE.Vector3 | undefined
    if (!home || !p.stickMid) continue
    m.visible = true
    m.userData.rodHeld = true
    m.scale.setScalar(size)
    m.quaternion.copy(m.userData.rodTurn as THREE.Quaternion).premultiply(HELD_Q)
    LOOP.copy(p.stickMid).sub(home).addScaledVector(m.userData.rodOut as THREE.Vector3, s.loop / s.long).multiplyScalar(size).applyQuaternion(HELD_Q)
    m.position.copy(HELD_V).sub(LOOP)
  }
}

const AXIS = new THREE.Vector3(), MID = new THREE.Vector3(), AT = new THREE.Vector3()
/**
 * A piece standing at the fire turned `a` (radians) on its own rod, the rod staying where it is: its point in its hole in the salt. Item 1825:
 * it was turned about its frame's X, which is the rod's line in twenty of the thirty-two kinds: a corn cob's and a sausage's run across it,
 * and half way through its grilling the whole skewer went over, its point up in the air and its food down in the coals; a pepper's
 * swung a metre, a chicken's twenty centimetres
 */
export function turnOnRod(p: Pick<Piece, 'node' | 'sticks' | 'stickMid'>, a: number) {
  const n = p.node, along = p.sticks[0]?.userData.rodOut as THREE.Vector3 | undefined
  if (!along || !p.stickMid) { n.quaternion.multiply(STICK_TURN.setFromAxisAngle(STICK_AXIS, a)); return }
  // (its line in the piece's frame at the piece's size: the way it's drawn out, and a point on it)
  AXIS.copy(along).multiply(n.scale).normalize()
  MID.copy(p.stickMid).multiply(n.scale)
  AT.copy(MID).applyQuaternion(n.quaternion)
  n.quaternion.multiply(STICK_TURN.setFromAxisAngle(AXIS, a))
  n.position.add(AT).sub(MID.applyQuaternion(n.quaternion))
}
