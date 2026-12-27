// (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」) What the owner does with his tongs at the skewers standing in his fire, between taking
// one on and another off. Each is turned over half way through (item 473): by his hand now (its rod spun round by itself, nothing near it, while he
// stood by flicking his tongs at the air every 2.86 s). And with nothing else to do, now and then, one of them turned a little and back to see how
// it's coming on. What his eyes are on meanwhile. When one's due and what becomes of it is the grill's (Roasting); the ways to it and home again,
// the carrying's (tongsCarry).
import * as THREE from 'three'
import { FLIP_S, flipAt, flipFree, liftAt, roundAt, TURN_FIRST, turnS, turnsItself, type FlipPhase } from '@/game/staff/fireActs'
import { OWNER_GRILL } from '@/shops/grill/bar'
import { CHEF_CARRY } from './crew'
import type { Piece } from './piece'
import { fireRush } from './rush'
import { acts, aimAt, alongOf, gripTo, holdOf, inTeeth, justOff, letGo, lineOf, lookAt, onIt, outTo, setOff, standTo, TEETH } from './tongsCarry'

const soft = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const UP = new THREE.Vector3(0, 1, 0), COALS = new THREE.Vector3(0, 0.2, 0)

/** how far round its rod his tongs go with it, either way of straight at it (radians: the rod rolls on in their teeth); and (s) waited for at the most */
const ROUND = 0.75, WAIT_S = 0.35
/** one looked at: turned so far and back (radians), how long about it (s), the tongs so far round it as they come; (s) between two of them, at the least
 * and the most; no sooner through its grilling than `from` */
const LOOK = { turn: 0.62, s: 1.25, off: 0.3, gap: [4.5, 9] as const, from: 0.12 }

/** which one he's at (null: none), `look` only to see how it's coming on; how far on, and how long the reach is; to his left or his right (±1) he turns
 * it; how far it's turned now by that look (radians, about its rod as roasting/rod's turnOnRod has it); (item 2025) how high out of the salt he has it
 * now (metres), and how long this one's turning takes him (s: fireActs' turnS). `due`, the one that's been waiting for it
 * the longest this frame, how far through it is (and was the frame before); how long till he looks at another, and the last he did */
export const CHEF_TURN = {
  key: null as string | null, look: false, phase: 'idle' as FlipPhase, t: 0, s: 0, side: 1, peek: 0, up: 0, long: FLIP_S.twist,
  due: null as Piece | null, most: 0, before: 0, wait: 4, last: null as string | null,
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __chefTurn: CHEF_TURN })

/** standing in the fire on its rod, to be turned about it */
const stands = (p: Piece) => p.homeFlight >= 1 && !p.collected && !p.staged && !p.carried && !p.eaten && p.trash < 0 && !p.loose && p.netSpot === null && !p.puffs.length && p.node.visible

/** before the pieces are gone through this frame: none asked to be turned yet */
export function noneDue() { CHEF_TURN.due = null; CHEF_TURN.before = CHEF_TURN.most; CHEF_TURN.most = 0 }
/** `p`, `r` of the way through its grilling (0..1), is to be turned over: asked of him (`byHand`, he's there with his tongs), or true: it's turned by
 * itself this frame */
export function turnDue(p: Piece, r: number, byHand: boolean) {
  const T = CHEF_TURN
  if (T.key === p.key && !T.look) return false
  if (turnsItself(r, byHand)) return true
  if (r > T.most) { T.due = p; T.most = r }
  return false
}
/** whether one's waited for him long enough to go before what else he's to begin (asked in the middle of a frame too, not all of them gone through yet) */
export const turnLate = () => Math.max(CHEF_TURN.most, CHEF_TURN.before) >= TURN_FIRST
/** ... or he's set about it: that's seen to before he takes the next up (his tongs in his hand for it; put by to fan or to season, they come back with the
 * next he's to carry) */
export const turnsFirst = () => TEETH.on && ((CHEF_TURN.key !== null && !CHEF_TURN.look) || turnLate())

const G = new THREE.Vector3(), L = new THREE.Vector3()
/** where they hold it as it stands (the fire's frame), into G; the way its rod goes, into L */
function holdNow(p: Piece) {
  const h = holdOf(p)
  gripTo(p, h, p.node.quaternion, G).add(p.node.position)
  lineOf(p, h, p.node.quaternion, UP, L)
  return h
}
/** 1 or -1: which way about its rod as it's turned (rod.ts) is round to his left as his tongs go */
function wayOf(p: Piece) {
  const u = holdOf(p).u, out = p.sticks[0]?.userData.rodOut as THREE.Vector3 | undefined
  return u && out && u.dot(out) < 0 ? -1 : 1
}

/** he sets about it: `p` turned over, or (`look`) only a little and back */
function begin(p: Piece, look: boolean, all: readonly Piece[], at: (key: string) => THREE.Vector3) {
  const T = CHEF_TURN, C = CHEF_CARRY
  T.key = p.key; T.look = look; T.phase = 'reach'; T.t = 0; T.peek = 0; T.up = 0
  T.side = Math.random() < 0.5 ? -1 : 1
  if (look) T.last = p.key
  const h = holdNow(p)
  standTo(G, C.stand); C.face.copy(G)
  T.s = setOff(p, h, p.node.position, p.node.quaternion, T.side, all, at('box'))
}
/** left off: something else for his hands, or it's gone from there */
export function leaveTurn() { const T = CHEF_TURN; T.key = null; T.phase = 'idle'; T.peek = 0; T.up = 0 }

/**
 * What he's at with one that stands there, `dt` s on (`f` the fire's frame, `at` where a thing of the grill's is): true while he's at it, and `turned`
 * told of it the frame its turning over begins (Roasting turns it, in fireActs' FLIP_S.twist). What he's to carry waits for that; one he's only looking
 * at he leaves for it
 */
export function turning(f: THREE.Object3D, all: readonly Piece[], at: (key: string) => THREE.Vector3, dt: number, turned: (p: Piece) => void) {
  const T = CHEF_TURN, C = CHEF_CARRY
  if (!T.key) return false
  let p: Piece | undefined
  for (let i = 0; i < all.length && !p; i++) if (all[i].key === T.key) p = all[i]
  if (!p || !stands(p) || !TEETH.on || (T.look && C.key !== null && T.phase !== 'twist')) { leaveTurn(); return false }
  T.t += dt
  const h = holdNow(p)
  C.face.copy(G); C.hold = T.phase === 'twist'
  OWNER_GRILL.handY = NaN
  if (T.phase === 'reach') {
    const k = outTo(f, p, h, p.node.position, p.node.quaternion, T.t)
    lookAt(f, alongOf(p, 0.45, G))
    acts('turn', flipAt('reach', k * FLIP_S.reach), flipFree('reach', k), -T.side * (T.look ? LOOK.off : ROUND) * soft(k / 0.8))
    if (onIt(T.t - T.s, WAIT_S)) { T.phase = 'twist'; T.t = 0; T.long = turnS(fireRush()); if (!T.look) turned(p) }
    return true
  }
  // (their teeth stay on its rod where it stands, it turns between them; what's to be carried has him cut a look short: back from as far as it's come)
  const s = T.look ? LOOK.s : T.long
  if (T.look && C.key !== null) { const u = T.t / s; if (u < 0.35) T.t = (1 - u) * s; else if (u < 0.65) T.t = 0.65 * s }
  const k = Math.min(1, T.t / s)
  let round: number
  T.up = liftAt(k, T.look)
  if (T.look) {
    const a = LOOK.turn * soft(k / 0.35) * (1 - soft((k - 0.65) / 0.35))
    T.peek = a * T.side * wayOf(p)
    round = T.side * (a - LOOK.off)
  } else round = T.side * ROUND * (2 * roundAt(p.turnT) - 1)
  aimAt(f, G, L)
  inTeeth(p, h, false)
  acts('turn', flipAt('twist', k * FLIP_S.twist), 0, round)
  if (k >= 1) { letGo(p, h, p.node.quaternion, round, all, at('box'), true); C.hold = false; leaveTurn() }
  lookAt(f, alongOf(p, 0.45, G))
  return true
}
/** which way `p` is to be turned over about its rod (±1): the way his tongs go with it, when he's at it */
export const turnWay = (p: Piece) => (CHEF_TURN.key === p.key ? CHEF_TURN.side * wayOf(p) : 1)

/** with nothing in his hands nor for them to do, `dt` s on: what's due to be turned, or one looked at now and then (`calm`: nothing waiting for him;
 * `times`, how long each kind's grilled); true: he's set about it */
export function nextTurn(all: readonly Piece[], at: (key: string) => THREE.Vector3, dt: number, calm: boolean, times: Readonly<Record<string, number>>) {
  const T = CHEF_TURN
  if (!TEETH.on || justOff()) return false
  if (T.due) { begin(T.due, false, all, at); return true }
  if (!calm || (T.wait -= dt) > 0) return false
  T.wait = LOOK.gap[0] + (LOOK.gap[1] - LOOK.gap[0]) * Math.random()
  const p = oneOf(all, T.last, times)
  if (p) begin(p, true, all, at)
  return !!p
}
/** one of those standing there, any of them, `but` the last if there's another; none being turned; to be looked at (`times`), none just gone on */
function oneOf(all: readonly Piece[], but: string | null, times?: Readonly<Record<string, number>>) {
  let got: Piece | null = null, n = 0
  for (const p of all) {
    if (!stands(p) || (p.turnT > 0 && p.turnT < 1) || !p.wasPresent || (times && p.progress < (times[p.id] ?? 1) * LOOK.from)) continue
    if (p.key === but && got) continue
    if (got?.key === but) n = 0
    if (Math.random() * ++n < 1) got = p
  }
  return got
}

/** what his eyes are on, his hands with nothing to do: one that's on, the coals, nothing, each a second or two */
const EYES = { s: 0, on: null as Piece | null, coals: false }
export function glance(f: THREE.Object3D, all: readonly Piece[], dt: number) {
  if (!OWNER_GRILL.lit) { EYES.s = 0; return }
  EYES.s -= dt
  if (EYES.s <= 0 || (EYES.on && !stands(EYES.on))) {
    const r = Math.random()
    EYES.s = 1.4 + 1.4 * Math.random(); EYES.on = r < 0.6 ? oneOf(all, null) : null; EYES.coals = r >= 0.6 && r < 0.8
  }
  if (EYES.on) lookAt(f, alongOf(EYES.on, 0.45, G)); else if (EYES.coals) lookAt(f, COALS)
}
/** his eyes on the coals he's fanning */
export const lookIn = (f: THREE.Object3D) => lookAt(f, COALS)
