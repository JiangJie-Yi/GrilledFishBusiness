// (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」) What the owner puts on a piece with his hand: he turns to it and has his hand out over it,
// his fingers, his brush or his spoon (Boss's dab, told by OWNER_GRILL), as soon as he's nothing else for his hands to do, and it lands as they do it
// (game/staff/dabs). It was all on at once, out of the middle of the food, his hand shaking over nothing half a turn off, or still at putting his fan away;
// and what goes on once it's off the fire, out of the air as he took it up. What goes on what and when, and how it shows, is Roasting's.
import * as THREE from 'three'
import type { Seasoning } from '@/data/menu'
import { gapDeg, RING_AZ } from '@/game/kitchen/fireSlots'
import { NEXT_TO } from '@/game/kitchen/handful'
import { askDab, dabS, legOf, mostFirst, newDabs, paceBy, roundOf, saltHolds, stepDabs, type Dab, type DabAt, type DabHow, type DabLot, type DabRound } from '@/game/staff/dabs'
import { ownRush } from './rush'
import { GAME_SPEED } from '@/scene/kit/speed'
import { DAB_AT } from '@/scene/people/crewMotionStore'
import { OWNER_GRILL } from '@/shops/grill/bar'
import { TOWER } from '@/shops/grill/kitchen/coalLayer'
import { HEARTH } from '@/shops/grill/kitchen/hearthStore'
import { CHEF_CARRY } from './crew'
import type { Piece } from './piece'
import { alongOf, HOME, lookAt, topOf } from './tongsCarry'

/** all that goes on food (water doesn't: that's for the fire) */
export type Spice = Exclude<Seasoning, 'water'>
/** what he's at, and what's still waiting for his hand */
export const DABBING = newDabs<Piece, Spice>()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dabbing: DABBING })

/** off what each goes on: salt rubbed off his fingers (a lemon's wedge squeezed in them), a glaze or a paste spread, a powder tapped off a spoon */
const HOW: Record<Spice, DabHow> = { salt: 'pinch', soy: 'brush', milk: 'brush', miso: 'brush', wasabi: 'brush', yuzu: 'brush', peanut: 'spoon', shichimi: 'spoon', lemon: 'pinch' }
/** (s) how long it can wait for him: over the fire; set down off it (its plate waits with it). (Item 1866: 5 over the fire, and what he'd no time for by then
 * went on by itself: now he's at each for as long as it takes, with a row of them waiting) */
const WAIT = { fire: 18, off: 4 }
/** (item 2025, the owner's 「灑鹽…感覺變得很優雅」, and item 2012's 「手臂短短的是本遊戲的風格取向」) a handful of salt's thrown from by him: his hand beside his face, as far as his
 * short arm has it there clear of his cheek (out before him, to his right, up over the table's top), and so far forward and up with each throw of it; over to the food it goes by itself (saltSnow).
 * It was sent over the fish with it, across the fire from him: a hand of nobody's in the flames; and up over his cap it was nobody's still */
const THROWN = { out: 0.38, side: 0.45, up: 0.72, cast: 0.06, lift: 0.07 } as const
/** (item 2024, off the owner's list of a robata's: salt flung on by the handful) what's salted for all to see: half as long again at it, and half as much
 * salt again (Roasting's lotOn). (All of it's thrown from up high now, item 2025) */
export const SHOWN: ReadonlySet<string> = new Set(['IseEbi', 'Kinki', 'OdoriAyu', 'ToroIwashi'])
const SHOWN_S = 1.5
/** set down off the fire no further from his place than this, his hand comes over it (the tray by the fire; not the plating place, two metres and more off) */
const NEAR = 1.7

/** `kind`'s to go on `p`, and does so much to its 美味 */
export const putOn = (p: Piece, kind: Spice, taste: number) => askDab(DABBING, p, kind, HOW[kind], taste, p.collected ? WAIT.off : WAIT.fire)

const V = new THREE.Vector3()
/** (item 2025, off the cook in the owner's video, who ends his making the hearth ready with it) what the last handful of salt goes over, no piece of food: the evening's fire itself, just caught
 * (kitchen/hearthStore's `last`, asked for by Roasting's lastHandful) */
export const OVER_FIRE = {} as Piece
const along = (p: Piece, k: number, out: THREE.Vector3) => (p === OVER_FIRE ? out.set(0, TOWER.top, 0) : alongOf(p, k, out))
/** where what's put on it comes down (the fire's frame): the top of it stood in the fire, the middle of it lying down */
export function dabTop(p: Piece, out: THREE.Vector3) {
  if (p === OVER_FIRE) return along(p, 0, out)
  topOf(p, out); alongOf(p, 0, V)
  return out.y - V.y > out.distanceTo(V) * 0.5 ? out : alongOf(p, 0.45, out)
}

// ---- (item 1866, the owner's 「我沒看到老闆有刷醬或是調味動作」) the very things in the seasonings' row in his hand: he reaches for the pot, dips its brush, its
// spoon, his fingers in it, has it over the food and brushes, spreads, taps or squeezes it on, and puts it back. His hand is sent along that way (Boss), and
// what's in it is held by its handle's end, its head to where it's to be: so it's never out of his hand, however late the hand comes
/** one of the row's: the brush, spoon or wedge (its origin its head, or where the fingers go in), where it stands (`home`, the fire's frame) and how it's turned */
export type RowTool = { node: THREE.Object3D; kind: Seasoning; home: THREE.Vector3; homeQ: THREE.Quaternion; back: number }
type Held = {
  tool: RowTool | null
  /** from its head to where he holds it: which way as it stands in its pot, how far (0: held at its head, the wedge) */
  way: THREE.Vector3; long: number
  /** where its head's to be (the fire's frame), how far it's his (0 in its pot .. 1 in his hand), how far it's squeezed */
  head: THREE.Vector3; mine: number; squeeze: number
  /** the fire's frame, for the hand's place in it */
  frame: THREE.Object3D | null
}
const HELD: Held = { tool: null, way: new THREE.Vector3(0, 1, 0), long: 0, head: new THREE.Vector3(), mine: 0, squeeze: 0, frame: null }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dabTool: HELD })
export const inHisHand = (t: RowTool) => HELD.tool === t
/** how far along its handle he has it, how far over a pot's middle his fingers stop as they dip in (his mitten's half its own height), and over a wedge held */
const HOLD_AT = 0.8, FINGERS = 0.1
/** (item 2025) how far through his dip a brush is up out of it, and how far up: its head at the pot's mouth, drained there */
const DRAINS = 0.58, MOUTH = 0.075
const GRIPS = new WeakMap<THREE.Object3D, THREE.Vector3>()
/** from its head to its handle's end, as it stands in its pot */
function gripOf(t: RowTool) {
  let g = GRIPS.get(t.node)
  if (g) return g
  g = new THREE.Vector3()
  const p = new THREE.Vector3()
  t.node.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || m.name.endsWith('_outline')) return
    const at = m.geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i)
      for (let q: THREE.Object3D = m; q !== t.node; q = q.parent!) p.applyMatrix4(q.matrix)
      if (p.lengthSq() > g!.lengthSq()) g!.copy(p)
    }
  })
  g.multiply(t.node.scale).applyQuaternion(t.homeQ)
  GRIPS.set(t.node, g)
  return g
}
/** put back as it was: let go of, it's home by itself (Roasting's own way for one let go of) */
function letGoOf() {
  const t = HELD.tool
  if (t) { t.node.scale.setScalar(1); t.back = HELD.mine > 0.02 ? 0 : 1; if (t.back) { t.node.position.copy(t.home); t.node.quaternion.copy(t.homeQ) } }
  HELD.tool = null; HELD.mine = 0
}
const ROUND_NOW: DabRound = { reach: 0, dip: 0, over: 0, back: 0 }
const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const P = new THREE.Vector3(), Q = new THREE.Vector3(), W = new THREE.Vector3(), HAND = new THREE.Vector3(), HOME_HAND = new THREE.Vector3(), OUT = new THREE.Vector3()
const TURN = new THREE.Quaternion(), FREE = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1)
/** the cook's side of a piece: how far off its middle a brush goes on it; how high over it a pinch, a tapped spoon, a wedge is held; how near he can have his hand
 * to himself, flat, before he's to lean, and how far off that he leans the most (radians) */
const SKIN = 0.06, OVER = { pinch: 0.26, spoon: 0.15, lemon: 0.14 }, LEANS = { from: 1.25, by: 0.8, least: 0.12, most: 0.34 }
/** (item 2025) the brush's two strokes, when in what he does there each begins and ends (as `baste` has his shoulders go with them): from its head to its tail in one, slower
 * off and slower out, then off it in a little round back down to its head for the other, a hair to its other side. How far along it, how far off it (0..1), into BRUSH */
const STROKES = [0.12, 0.46, 0.55, 0.89] as const, LOW = 0.1, FAR = 0.92, OFF_IT = 0.1, SIDES = 0.035
const BRUSH = { k: 0, off: 0, side: 0 }
function strokeOf(u: number) {
  const [a, b, c, d] = STROKES
  if (u < b) { BRUSH.k = LOW + (FAR - LOW) * soft((u - a) / (b - a)); BRUSH.off = 1 - soft(u / a); BRUSH.side = 1 }
  else if (u < c) { const k = (u - b) / (c - b); BRUSH.k = FAR + (LOW - FAR) * soft(k); BRUSH.off = Math.sin(Math.PI * k); BRUSH.side = 1 - 2 * soft(k) }
  else { BRUSH.k = LOW + (FAR - LOW) * soft((u - c) / (d - c)); BRUSH.off = soft((u - d) / (1 - d)); BRUSH.side = -1 }
}
/** (item 1965) how far through its two strokes the brush is, `u` through what he does there: on each further on along a row, done with the one dip, only the second of them */
const strokeAt = (u: number) => (DABBING.now?.how === 'brush' && DABBING.row > 1 ? 0.5 + u / 2 : u)
/** (item 2025) those the one handful of salt goes over, as they stand round the fire from his left to his right: his hand goes along them */
const ROW_ON: Piece[] = []
const HIS = Math.atan2(HOME.z, HOME.x)
const roundTo = (p: Piece) => (Math.atan2(p.node.position.z, p.node.position.x) - HIS + 4 * Math.PI) % (2 * Math.PI)
const byRound = (a: Piece, b: Piece) => roundTo(a) - roundTo(b)
function rowOf(one: Dab<Piece, Spice>) {
  ROW_ON.length = 0
  ROW_ON.push(one.on)
  if (one.also) { for (const x of one.also) ROW_ON.push(x.on); ROW_ON.sort(byRound) }
}
/** the head's place over (or on) the food, `u` through what he does there, into P; where his hand's to be for it, into HAND */
function overFood(p: Piece, kind: Spice, how: DabHow, u: number, L: number) {
  // (along it: a brush its two strokes; a pinch and a spoon once along; a wedge over its middle)
  if (how === 'brush') strokeOf(strokeAt(u))
  along(p, how === 'brush' ? BRUSH.k : kind === 'lemon' ? 0.55 : 0.2 + 0.6 * soft(u), P)
  // (over a row of them, from the first to the last)
  if (ROW_ON.length > 1) {
    const x = soft((u - 0.12) / 0.76) * (ROW_ON.length - 1), i = Math.min(ROW_ON.length - 2, Math.floor(x))
    dabTop(ROW_ON[i], P).lerp(dabTop(ROW_ON[i + 1], Q), x - i)
  }
  OUT.copy(HOME).sub(P).setY(0)
  const far = OUT.length() || 1
  OUT.divideScalar(far)
  if (how === 'brush') { P.addScaledVector(OUT, SKIN + OFF_IT * BRUSH.off); P.x += OUT.z * SIDES * BRUSH.side; P.z -= OUT.x * SIDES * BRUSH.side }
  else P.y = Math.max(P.y, kind === 'lemon' ? P.y : dabTop(p, Q).y) + (kind === 'lemon' ? OVER.lemon : kind === 'salt' ? 0 : OVER[how])
  if (kind === 'salt') {
    // (his hand back before each throw of it, forward and up as it goes)
    let cast = 0, lift = 0
    for (const b of DAB_AT.pinch) { const x = (u - b) / 0.08; if (Math.abs(x) < 1) { cast = Math.sin(Math.PI * x); lift = 0.5 + 0.5 * Math.cos(Math.PI * x) } }
    const o = THROWN.out + THROWN.cast * cast
    HAND.set(HOME.x - OUT.x * o + OUT.z * THROWN.side, THROWN.up + THROWN.lift * lift, HOME.z - OUT.z * o - OUT.x * THROWN.side)
    return
  }
  // (the handle back toward him, the flatter the further off it is)
  const flat = L > 0 ? THREE.MathUtils.clamp((far - LEANS.from) / 1.1, 0.42, 0.93) : 0
  HAND.copy(P).addScaledVector(OUT, flat * L)
  HAND.y += L > 0 ? Math.sqrt(1 - flat * flat) * L : 0
}
/** a frame of the way: where his hand's to be, and what's in it */
function goRound(f: THREE.Object3D, tools: readonly RowTool[], held: RowTool | null) {
  const D = DABBING, G = OWNER_GRILL, one = D.now!, kind = one.kinds[0]
  const t = tools.find((x) => x.kind === kind) ?? null
  if (HELD.tool !== t) letGoOf()
  G.dabHigh = kind === 'salt'
  // (the player has it in hand: his own hand empty over it, as before)
  if (!t || held === t) { HELD.tool = null; G.dabHandOn = false; return }
  const L = legOf(D, ROUND_NOW), pinch = kind === 'salt', long = kind === 'salt' || kind === 'lemon' ? 0 : gripOf(t).length() * HOLD_AT
  HELD.tool = t; HELD.frame = f; HELD.long = long
  if (long) HELD.way.copy(gripOf(t)).normalize(); else HELD.way.set(0, 1, 0)
  HOME_HAND.copy(t.home).addScaledVector(HELD.way, long)
  if (!long) HOME_HAND.y += FINGERS
  overFood(one.on, kind, one.how, L.u, long)
  HELD.squeeze = 0
  if (L.leg === 'reach') { HAND.copy(HOME_HAND); HELD.head.copy(t.home); HELD.mine = 0 }
  else if (L.leg === 'dip') {
    // (up out of it a little and down again, round in it once: then it's his. Item 2025: a brush up to the pot's mouth and drawn across it, what's too much on it left there)
    const wet = one.how === 'brush' ? Math.min(1, L.k / DRAINS) : L.k, a = 2 * Math.PI * wet
    const up = pinch ? -0.05 * Math.sin(Math.PI * L.k) : 0.05 * Math.sin(2 * Math.PI * wet) + (one.how === 'brush' ? MOUTH * soft((L.k - DRAINS) / 0.16) : 0)
    W.set(Math.cos(a) - 1, 0, Math.sin(a)).multiplyScalar(pinch || !long ? 0 : 0.014)
    if (one.how === 'brush' && L.k > DRAINS) W.z += 0.04 * Math.sin((Math.PI * (L.k - DRAINS)) / (1 - DRAINS))
    HAND.copy(HOME_HAND).add(W); HAND.y += up
    HELD.head.copy(t.home).add(W); HELD.head.y += up
    HELD.mine = soft(L.k / 0.4)
  } else if (L.leg === 'over' || L.leg === 'back') {
    // (over the pots' rims and the skewers' tops between: up first, then across)
    const k = L.leg === 'over' ? soft(L.k) : 1 - soft(L.k), from = L.leg === 'over' && D.row > 1 ? null : t.home
    if (from) {
      const lift = 0.16 * Math.sin(Math.PI * k) + (one.how === 'brush' && L.leg === 'over' ? MOUTH * (1 - k) : 0)
      HELD.head.lerpVectors(from, P, k); HELD.head.y += lift
      HAND.lerpVectors(HOME_HAND, HAND, k); HAND.y += lift
    } else HELD.head.copy(P)
    HELD.mine = L.leg === 'back' ? soft(k / 0.25) : 1
  } else {
    HELD.head.copy(P); HELD.mine = 1
    if (kind === 'lemon') HELD.squeeze = Math.max(0, Math.sin(3 * Math.PI * L.u))
  }
  f.localToWorld(G.dabHand.copy(HAND))
  G.dabHandOn = true
  // (turned to the pot as he reaches for it, to the food from the way over on)
  const pot = L.leg === 'reach' || L.leg === 'dip'
  if (pot) { f.localToWorld(G.dabAt.copy(t.home)); lookAt(f, t.home) }
  else if (ROW_ON.length > 1) { lookAt(f, P); f.localToWorld(G.dabAt.copy(P)) }
  const far = Math.hypot(HAND.x - HOME.x, HAND.z - HOME.z)
  G.dabLean = LEANS.least + (LEANS.most - LEANS.least) * soft((far - LEANS.from) / LEANS.by)
}
/** (item 2012, the owner's 「手臂短短的是本遊戲的風格取向」) how much longer than it stands in its pot its handle's drawn out, held by its end, to what's past where his arm and his body get him: the fire's as
 * deep as he's tall (as his tongs: bossTongs' tongsTo) */
const LONGER = 2.8, OWN = new THREE.Vector3(), HANDLE = new THREE.Vector3(), AXES = ['x', 'y', 'z'] as const
/** (Boss, his hand where it's drawn this frame) what he's seasoning with put in it: held at its handle's end, its head on the way to where it's to be. As far as it goes and no
 * further: short of a piece out of his reach, it's pointed at it, and what's on it flies the rest */
function holdDabTool() {
  const t = HELD.tool, f = HELD.frame
  if (!t || !f || HELD.mine <= 0) return
  const n = t.node, hand = f.worldToLocal(W.copy(OWNER_GRILL.fingers))
  n.scale.copy(ONE)
  if (HELD.long) {
    Q.copy(HELD.head).sub(hand)
    if (Q.lengthSq() < 1e-6) Q.copy(HELD.way).negate()
    // (its handle, in its own axes: drawn out along the one it goes along)
    const far = Math.min(LONGER, Math.max(1, Q.length() / HELD.long))
    OWN.copy(gripOf(t)).applyQuaternion(FREE.copy(t.homeQ).invert())
    let ax: (typeof AXES)[number] = 'y'
    for (const x of AXES) if (Math.abs(OWN[x]) > Math.abs(OWN[ax]) + 1e-6) ax = x
    const along = OWN[ax] * OWN[ax], all = OWN.lengthSq(), k = Math.sqrt(Math.max(1, (far * far * all - all + along) / along))
    OWN[ax] *= k; n.scale[ax] = 1 + (k - 1) * HELD.mine
    HANDLE.copy(OWN).applyQuaternion(t.homeQ)
    Q.normalize()
    P.copy(hand).addScaledVector(Q, HANDLE.length() * HOLD_AT)
    TURN.setFromUnitVectors(HANDLE.normalize(), Q.negate())
    FREE.copy(TURN).multiply(t.homeQ)
  } else {
    // (the wedge in his fingers, under them; the pinch's mark kept in its pot)
    if (t.kind === 'salt') return
    P.copy(hand); P.y -= FINGERS * 0.75
    FREE.copy(t.homeQ)
  }
  n.position.lerpVectors(t.home, P, HELD.mine)
  n.quaternion.copy(t.homeQ).slerp(FREE, HELD.mine)
  if (HELD.squeeze) n.scale.set(1 - 0.22 * HELD.squeeze, 1 + 0.12 * HELD.squeeze, 1 - 0.22 * HELD.squeeze)
}
OWNER_GRILL.holdTool = holdDabTool
/** where what he's putting on comes from (the fire's frame): the head of what he has it on, or his fingers */
export function dabFrom(f: THREE.Object3D, out: THREE.Vector3) {
  if (HELD.tool && HELD.tool.kind !== 'salt' && HELD.mine > 0.5) return out.copy(HELD.tool.node.position)
  f.worldToLocal(out.copy(OWNER_GRILL.fingers)); out.y -= 0.06
  return out
}

/** whether he's at his fire (this frame), and in his place at it (come home to it for the last handful); how hard pressed he is, and how long he's at one by that */
let there = false, placed = false, pressed = 0, pace = 0
const shown = (one: Dab<Piece, Spice>) => one.kinds[0] === 'salt' && (SHOWN.has(one.on.id) || !!one.also?.some((x) => SHOWN.has(x.on.id)))
const longFor = (how: DabHow, one: Dab<Piece, Spice>) => dabS(pace, how) * (shown(one) ? SHOWN_S : 1)
const ROW = {
  /** (item 2025) whether a pinch waits a little for others to go with it: raw ones ready to go up, and a place for them */
  holds: (one: Dab<Piece, Spice>) => {
    let here = 0
    for (const x of DABBING.line) if (x.how === 'pinch' && whereIs(x.on) === 'here') here++
    return saltHolds({ pressed, here, coming: OWNER_GRILL.raw > 0 && OWNER_GRILL.over < 8, waited: WAIT.fire - one.wait })
  },
  /** (item 1965) one beside another: round the fire no further on than NEXT_TO (game/kitchen/handful), both on the net, or both on the tray by it */
  near: (a: Piece, b: Piece) => a.collected === b.collected && (a.collected || (a.netSpot !== null && b.netSpot !== null) ||
    (a.ringSlot !== undefined && b.ringSlot !== undefined && gapDeg(RING_AZ[a.ringSlot], RING_AZ[b.ringSlot]) <= NEXT_TO)),
}
function whereIs(p: Piece): DabAt {
  if (p === OVER_FIRE) return !HEARTH.last ? 'gone' : there && placed ? 'here' : 'coming'
  if (p.eaten || p.trash >= 0 || !p.wasPresent || p.stickOnly) return 'gone'
  if (!there) return 'itself'
  if (!p.collected) return p.staged || p.homeFlight < 1 ? 'coming' : 'here'
  if (p.flight < 1 || CHEF_CARRY.key === p.key) return 'coming'
  return Math.hypot(p.node.position.x - HOME.x, p.node.position.z - HOME.z) < NEAR ? 'here' : 'itself'
}

/** a frame of it, `dt` s of the game's on (`f` the fire's frame): `free`, his hands have nothing else to do; `here`, he's at his fire; `lot`, what lands
 * of it; `tools`, the seasonings' row's (`held`, the one the player has); `far`, how far on each piece is. True while he's at one */
export function handDabs(f: THREE.Object3D, dt: number, free: boolean, here: boolean, lot: DabLot<Piece, Spice>, tools: readonly RowTool[], held: RowTool | null,
  far: (p: Piece) => number) {
  const D = DABBING, G = OWNER_GRILL, was = D.now !== null, busy = ownRush()
  there = here; pressed = busy
  // (once he's begun it, his hand's away at the pot, or up over the fire)
  if (HEARTH.last && D.now?.on !== OVER_FIRE) { f.worldToLocal(Q.copy(G.fingers)); placed = Math.hypot(Q.x - HOME.x, Q.z - HOME.z) < 1 }
  if (!D.now || D.t === 0) roundOf(pace = paceBy(busy, D.line.length - 1), ROUND_NOW)
  mostFirst(D, far)
  const begun = stepDabs(D, dt, free, longFor, whereIs, lot, DAB_AT, ROUND_NOW, ROW)
  if (!D.now) { if (was) { G.dabUntil = 0; G.dabHandOn = false; letGoOf() } return false }
  if (begun) { G.dab = D.now.how; rowOf(D.now) }
  f.localToWorld(dabTop(D.now.on, G.dabAt))
  lookAt(f, along(D.now.on, 0.5, V))
  goRound(f, tools, held)
  G.dabU = strokeAt(legOf(D, ROUND_NOW).u)
  // (the motion of it on the game's time, as what lands is: his hands' clock is the wall's)
  const ms = 1000 / Math.max(1, GAME_SPEED.value)
  G.dabUntil = performance.now() + (D.pre + D.s + D.post - D.t) * ms
  return true
}
