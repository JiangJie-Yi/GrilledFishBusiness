// (item 1503, Origin's own: the next step of item 1414) The cashier's trip to the spare money, seen (game/money/spareTrip has its beats): her
// hands, how far she's turned round in her chair to the walnut stand and leant to it, the note and the coins in her hand, the stand's key sent
// for (till/standKey's wantDrawer) and the register's drawer out for her (`SPARE.reg`, guestbar/register's own drawer). guestbar/register
// calls spareHands each frame after the counter's other hands (the payment's, the phone's): the till's hands are hers only while nothing
// else has them; a payment, a call or a bag cuts the trip short (the coins counted in if they're out of the stand already).
import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { COINS_IN, COINS_OUT, startTrip, tripK, tripLeft, tripPast, tripTick, tripWanted, type Trip } from '@/game/money/spareTrip'
import { topUp } from '@/game/money/till'
import { cashierIn, PAY_HANDS, TILL_CASH, TILL_COUNT, TILL_PREP, TILL_STATE } from '@/shops/grill/bar'
import { jingleSound } from '@/shops/grill/sounds/coinSound'
import { bagOf } from './bagOver'
import { CoinStack, NoteStack, type CoinKind } from './Cash'
import { COUNTER_WHO } from './paying'
import { onPhone } from './phoneState'
import { KEY_RUN, STAND, wantDrawer } from './standKey'
import { KEY_STEP_S } from '@/game/money/spareDrawer'

/** the trip as it goes, kept through a hot update: the trip itself (none: she's not on one), how long the till's been quiet (the shop's s),
 * the register's drawer wanted out for her (0 .. 1), whether the coins are in its books yet, and how many trips she's made (for the probes) */
export const SPARE = keep(import.meta.hot, 'SPARE_TRIP', { trip: null as Trip | null, quiet: 0, reg: 0, counted: false, made: 0, cut: 0, jingled: '' })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __spare: SPARE, __payHands: PAY_HANDS })
/** whether whoever'd take a customer's money at `seat` is off at the spare money: those coming to pay wait in line till she's back, as for the
 * phone (GuestBar3D's tillBusy); and about how long till then (s, the shop's) */
export const spareFirst = (seat: 'chair' | 'stool') => seat === 'chair' && !!SPARE.trip
export const spareLeft = () => (SPARE.trip ? tripLeft(SPARE.trip) : 0)

/** the register's places she goes to, its drawer out as far as it is (the till's frame): over its thousands' compartment, and over its coin cups
 * from the 500s' end (u 0) to the 1s' (u 1) */
export type RegisterSpots = { note: (out: THREE.Vector3) => THREE.Vector3; cups: (u: number, out: THREE.Vector3) => THREE.Vector3 }
type Seat = { readonly mark: string; readonly ready: readonly [number, number, number]; readonly other: readonly [number, number, number] }

/** how far over the money her hand's middle is as it lays the note down and takes the coins up (the staff's hand's half its height, as the
 * register's PREP_UNDER), and over the register's cups as she tips them in; her hand before her with what's in it, over the stand (of the way
 * from her resting hand to the drawers' front) and up */
const OVER_MONEY = 0.055, OVER_CUPS = 0.08, CARRY_K = 0.45, CARRY_UP = 0.1, OVER_LIFT = 0.07
/** her other hand at a drawer's lock: a hair before it, to her side (the stand's own +z, the way its drawers come out) */
const AT_LOCK = 0.035
/** how far she turns round to the stand (of the way from how she sits to it), and leans to it */
const TURN_TO = 0.8, LEAN = 0.16
/** the money in her hand, from her hand's middle: just under her palm (as the register's change in her palm, IN_PALM), its ends out past it */
const HELD_DOWN = 0.06
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b)
const V3 = THREE.Vector3
const W = { r: new V3(), l: new V3(), fromR: new V3(), fromL: new V3(), a: new V3(), b: new V3(), c: new V3(), seat: new V3(), face: new V3(), lockA: new V3(), lockB: new V3(),
  restR: new V3(), restL: new V3(), carry: new V3(), w: new V3(), q: new THREE.Quaternion() }
/** where each hand was as the beat began (the till's frame), and that beat */
const FROM = { phase: '', r: new V3(), l: new V3(), turn: 0, seated: 0 }
/** the money's group in her hand, the note's and the coins' (SpareHeld's) */
const HELD = { note: null as THREE.Group | null, coins: null as THREE.Group | null }
/** each drawer's middle over its money (its own frame), found once */
const DRAWER_TOP: (THREE.Vector3 | null)[] = [null, null]
const MARKS = new Map<string, THREE.Object3D>()

/** a point over drawer k's money as the drawer is now (the till's frame) */
function overDrawer(root: THREE.Object3D, k: 0 | 1, up: number, out: THREE.Vector3) {
  const d = STAND.mat?.getObjectByName(`DeskMatDrawer${k}`)
  if (!d) return null
  if (!DRAWER_TOP[k]) {
    d.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(d.matrixWorld).invert(), b = new THREE.Box3(), one = new THREE.Box3(), rel = new THREE.Matrix4()
    d.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || !m.visible) return
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
      b.union(one.copy(m.geometry.boundingBox!).applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)))
    })
    if (b.isEmpty()) return null
    DRAWER_TOP[k] = new V3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2)
  }
  d.updateWorldMatrix(true, false)
  out.copy(DRAWER_TOP[k]!)
  out.y += up
  return root.worldToLocal(d.localToWorld(out))
}
/** a point a hair before drawer k's lock (the till's frame) */
function atLock(root: THREE.Object3D, k: 0 | 1, out: THREE.Vector3) {
  const lock = STAND.locks[k]
  if (!lock || !STAND.mat) return null
  lock.updateWorldMatrix(true, false)
  lock.getWorldPosition(out)
  STAND.mat.getWorldQuaternion(W.q)
  out.add(W.w.set(0, 0, AT_LOCK).applyQuaternion(W.q))
  return root.worldToLocal(out)
}
/** her other hand at the key: in drawer k's lock, or on its way across from one to the other */
function atKey(root: THREE.Object3D, k: 0 | 1, out: THREE.Vector3) {
  const s = KEY_RUN.step
  if (s?.do === 'carry' && atLock(root, s.drawer, W.lockA) && atLock(root, s.to, W.lockB)) {
    const u = smooth(0, 1, KEY_RUN.t / KEY_STEP_S.carry)
    out.lerpVectors(W.lockA, W.lockB, u)
    out.y += Math.sin(Math.PI * u) * 0.03
    return out
  }
  const at = KEY_RUN.now.key
  return atLock(root, typeof at === 'number' ? at : k, out)
}
/** an arc from `a` to `b` at u (0 .. 1), up by `lift` in the middle */
const arc = (out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, u: number, lift: number) => {
  const e = smooth(0, 1, u)
  out.lerpVectors(a, b, e)
  out.y += Math.sin(Math.PI * e) * lift
  return out
}

/** the trip set off or cut short, and moved on: whether her hands are on it this frame (PAY_HANDS set if so) */
export function spareHands(scene: THREE.Object3D, root: THREE.Object3D, top: number, dt: number, seat: Seat, reg: RegisterSpots): boolean {
  const busy = PAY_HANDS.on || TILL_STATE.k >= 0 || onPhone('chair') || bagOf('chair')
  const seated = cashierIn() && !!COUNTER_WHO.chair && COUNTER_WHO.chair !== 'owner'
  const counting = TILL_COUNT.on || TILL_PREP.on
  SPARE.quiet = busy ? 0 : SPARE.quiet + dt
  let tr = SPARE.trip
  // (cut short: a payment, a call, a bag, the player's hand on the key ring, or she's gone from her chair)
  if (tr && (busy || !seated || counting || KEY_RUN.hand)) { endTrip(tr, true); tr = null }
  if (!tr && tripWanted({ drawer: TILL_CASH.drawer, seated, quiet: SPARE.quiet, keyBusy: KEY_RUN.hand || KEY_RUN.want !== null, counting })) {
    tr = SPARE.trip = startTrip(TILL_CASH.drawer)
    SPARE.counted = false
    FROM.phase = ''
  }
  if (!tr) { SPARE.reg = 0; showHeld(false, false); return false }

  // ---- the key and the drawers: which of the stand's drawers she wants open as she goes, and whether her wait's over
  const ph = tr.phase
  const want = ph === 'turn' || ph === 'open0' || ph === 'note' ? 0 : ph === 'open1' || ph === 'scoop' ? 1 : null
  wantDrawer(want)
  const d = KEY_RUN.now.drawers, out = STAND.out
  const ready = ph === 'open0' ? d[0].out && out[0] > 0.85 : ph === 'open1' ? d[1].out && out[1] > 0.85
    : ph === 'shut' ? !d[1].out && d[1].locked && out[1] < 0.05 : true
  if (!tripTick(tr, dt, ready)) { endTrip(tr, false); return false }
  const k = tripK(tr)
  // (the coins into the books as they go into the register's cups)
  if (!SPARE.counted && tripPast(tr, COINS_IN)) countIn()
  // (the register's drawer out to take the note from and to tip the coins into)
  SPARE.reg = tr.phase === 'take' ? (k < 0.72 ? 1 : 0) : tr.phase === 'back' ? (k > 0.35 ? 1 : 0) : tr.phase === 'pour' ? 1 : 0

  // ---- her hands (the till's frame): from where each was as the beat began
  W.restR.set(seat.ready[0], top + seat.ready[1], seat.ready[2])
  W.restL.set(seat.other[0], top + seat.other[1], seat.other[2])
  if (FROM.phase !== tr.phase) {
    if (PAY_HANDS.on || FROM.phase) { root.worldToLocal(FROM.r.copy(PAY_HANDS.right)); root.worldToLocal(FROM.l.copy(PAY_HANDS.left)) }
    else { FROM.r.copy(W.restR); FROM.l.copy(W.restL) }
    FROM.phase = tr.phase
  }
  // (before her over the stand with what's in her hand)
  const front = overDrawer(root, 0, 0, W.c) ? W.c : W.restR
  W.carry.lerpVectors(W.restR, front, CARRY_K)
  W.carry.y = Math.max(W.restR.y, front.y) + CARRY_UP
  let note = false, coins = false, lean = 0, turnK = 1
  const r = W.r, l = W.l
  switch (tr.phase) {
    case 'take': {
      // (out to the thousands, down to them, up with one and back before her; the drawer pushed home by itself)
      const over = reg.note(W.a)
      over.y += OVER_LIFT
      if (k < 0.4) arc(r, FROM.r, over, k / 0.4, 0.03)
      else if (k < 0.58) { r.copy(over); r.y -= (OVER_LIFT - 0.02) * Math.sin(Math.PI * (k - 0.4) / 0.18) }
      else arc(r, over, W.restR, (k - 0.58) / 0.42, 0.04)
      note = k >= 0.5
      l.lerpVectors(FROM.l, W.restL, smooth(0, 0.4, k))
      turnK = 0
      break
    }
    case 'turn':
      arc(r, FROM.r, W.carry, k, 0.02)
      if (!atKey(root, 0, W.a)) W.a.copy(W.restL)
      arc(l, FROM.l, W.a, smooth(0.15, 1, k), 0.05)
      note = true
      turnK = smooth(0, 1, k)
      lean = LEAN * 0.5 * turnK
      break
    case 'open0':
      r.copy(FROM.r).lerp(W.carry, smooth(0, 1, k))
      if (!atKey(root, 0, W.a)) W.a.copy(FROM.l)
      l.lerpVectors(FROM.l, W.a, smooth(0, 1, k))
      note = true
      lean = LEAN * 0.5
      break
    case 'note': {
      // (over the bundles, down, the note let go of there, and back up before her)
      if (!overDrawer(root, 0, OVER_MONEY + OVER_LIFT, W.a)) W.a.copy(W.carry)
      if (k < 0.42) arc(r, FROM.r, W.a, k / 0.42, 0.02)
      else if (k < 0.62) { r.copy(W.a); r.y -= OVER_LIFT * Math.sin(Math.PI * (k - 0.42) / 0.2) }
      else arc(r, W.a, W.carry, (k - 0.62) / 0.38, 0.02)
      note = k < 0.52
      if (!atKey(root, 0, l)) l.copy(FROM.l)
      lean = LEAN * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, k / 0.8)))
      break
    }
    case 'open1':
      r.copy(FROM.r).lerp(W.carry, smooth(0, 1, k))
      if (!atKey(root, 1, W.a)) W.a.copy(FROM.l)
      l.lerpVectors(FROM.l, W.a, smooth(0, 1, k))
      lean = LEAN * 0.5
      break
    case 'scoop': {
      // (into the coins, down, a handful taken up (heard), up with it before her)
      if (!overDrawer(root, 1, OVER_MONEY + OVER_LIFT, W.a)) W.a.copy(W.carry)
      if (k < 0.35) arc(r, FROM.r, W.a, k / 0.35, 0.02)
      else if (k < 0.62) { r.copy(W.a); r.y -= OVER_LIFT * Math.sin(Math.PI * (k - 0.35) / 0.27) }
      else arc(r, W.a, W.carry, (k - 0.62) / 0.38, 0.03)
      coins = tripPast(tr, COINS_OUT)
      if (coins && SPARE.jingled !== 'scoop') { SPARE.jingled = 'scoop'; jingleSound(root.localToWorld(W.w.copy(r)), 9, 0.4, 0.5, 3700) }
      if (!atKey(root, 1, l)) l.copy(FROM.l)
      lean = LEAN * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, k / 0.8)))
      break
    }
    case 'shut':
      // (her other hand on the drawer as it goes in and the key's turned, then back to her as the key goes to its hook)
      r.copy(W.carry)
      coins = true
      if (KEY_RUN.now.key === 'ring' || KEY_RUN.step?.do === 'hang') l.lerpVectors(FROM.l, W.restL, smooth(0, 1, KEY_RUN.step?.do === 'hang' ? KEY_RUN.t / KEY_STEP_S.hang : 1))
      else if (!atKey(root, 1, l)) l.copy(FROM.l)
      lean = LEAN * 0.5
      break
    case 'back':
      arc(r, FROM.r, W.restR, k, 0.03)
      r.y += CARRY_UP * 0.5 * smooth(0, 1, k)
      l.lerpVectors(FROM.l, W.restL, smooth(0, 1, k))
      coins = true
      turnK = 1 - smooth(0, 1, k)
      lean = LEAN * 0.5 * turnK
      break
    case 'pour': {
      // (along the cups from the 500s to the 1s, a little over them, the coins let go into each as it goes; the handful smaller as it goes)
      const u = smooth(0.12, 0.88, k)
      reg.cups(u, W.a)
      W.a.y += OVER_CUPS
      r.lerpVectors(FROM.r, W.a, smooth(0, 0.18, k))
      coins = k < 0.88
      if (HELD.coins) HELD.coins.scale.setScalar(Math.max(0.35, 1 - 0.65 * u))
      if (k > 0.15 && SPARE.jingled !== 'pour') { SPARE.jingled = 'pour'; jingleSound(root.localToWorld(W.w.copy(r)), 14, 0.9, 0.6, 3000) }
      l.copy(FROM.l).lerp(W.restL, smooth(0, 1, k))
      turnK = 0
      lean = LEAN * 0.4
      break
    }
    case 'close':
      r.lerpVectors(FROM.r, W.restR, smooth(0, 1, k))
      l.lerpVectors(FROM.l, W.restL, smooth(0, 1, k))
      turnK = 0
      lean = LEAN * 0.4 * (1 - smooth(0, 1, k))
      break
  }
  if (tr.phase !== 'pour' && HELD.coins) HELD.coins.scale.setScalar(1)
  root.localToWorld(PAY_HANDS.right.copy(r))
  root.localToWorld(PAY_HANDS.left.copy(l))
  PAY_HANDS.on = true
  // (turned round in her chair to the stand's drawers, as far as the beat has her; and leant to them)
  PAY_HANDS.turn = turnK > 0 ? turnTo(scene, root, seat.mark, front) * turnK : 0
  PAY_HANDS.lean = lean
  // (what's in her hand)
  showHeld(note, coins, tr.notes)
  if (HELD.note?.visible) HELD.note.position.copy(r).setY(r.y - HELD_DOWN)
  if (HELD.coins?.visible) HELD.coins.position.copy(r).setY(r.y - HELD_DOWN)
  return true
}

/** how far (radians, her +y) she's to turn round in her chair to face `at` (the till's frame), of the way TURN_TO */
function turnTo(scene: THREE.Object3D, root: THREE.Object3D, mark: string, at: THREE.Vector3) {
  let m = MARKS.get(mark)
  if (!m?.parent) { m = scene.getObjectByName(mark); if (m) MARKS.set(mark, m) }
  if (!m) return 0
  root.getWorldQuaternion(W.q).invert()
  root.worldToLocal(m.getWorldPosition(W.seat))
  W.face.set(0, 0, -1).transformDirection(m.matrixWorld).applyQuaternion(W.q)
  const x = at.x - W.seat.x, z = at.z - W.seat.z
  return Math.atan2(W.face.z * x - W.face.x * z, W.face.x * x + W.face.z * z) * TURN_TO
}
/** the coins counted into the register's drawer: the top-up as the drawer is now (a payment may have changed it since she set off) */
function countIn() {
  SPARE.counted = true
  const up = topUp(TILL_CASH.drawer)
  if (up) TILL_CASH.drawer = up.drawer
}
/** the trip over: done, or cut short (`cut`): the coins counted in if they're out of the stand already, the stand's drawers shut and locked
 * again (unless the player has the key), the register's drawer let go, her hands the till's again */
function endTrip(tr: Trip, cut: boolean) {
  if (!SPARE.counted && tripPast(tr, COINS_OUT)) countIn()
  if (!KEY_RUN.hand) wantDrawer(null)
  SPARE.trip = null
  SPARE.reg = 0
  SPARE.jingled = ''
  FROM.phase = ''
  if (cut) SPARE.cut++; else SPARE.made++
  showHeld(false, false)
}
function showHeld(note: boolean, coins: boolean, notes = 1) {
  if (HELD.note && HELD.note.visible !== note) HELD.note.visible = note
  if (HELD.coins && HELD.coins.visible !== coins) HELD.coins.visible = coins
  if (HELD.note) for (let i = 0; i < HELD.note.children.length; i++) HELD.note.children[i].visible = i < notes
}

/** a handful of coins, a few of each kind heaped (the till's frame, about the hand's middle) */
const HANDFUL: readonly (readonly [CoinKind, number, number, number])[] = [[500, 2, 0, 0], [100, 3, 0.016, 0.01], [100, 2, -0.014, 0.012], [50, 2, 0.006, -0.016],
  [10, 3, -0.018, -0.008], [5, 1, 0.02, -0.012], [1, 2, -0.004, 0.02]]
/** the note or notes in her hand (up to four), and her handful of coins: drawn with the register's own money (its materials: no programs of their
 * own), in the till's frame, where spareHands puts them; hidden off a trip */
export function SpareHeld() {
  const note = useRef<THREE.Group>(null), coins = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    HELD.note = note.current; HELD.coins = coins.current
    return () => { HELD.note = HELD.coins = null }
  }, [])
  return (
    <>
      <group ref={note} visible={false}>
        {[0, 1, 2, 3].map((i) => <NoteStack key={i} kind={1000} n={1} position={[i * 0.004, i * 0.0013, i * 0.003]} rotation-y={0.5 + 0.06 * i} />)}
      </group>
      <group ref={coins} visible={false}>
        {HANDFUL.map(([kind, n, x, z], i) => <CoinStack key={i} kind={kind} n={n} position={[x, 0.001 * (i % 3), z]} rotation-z={(i % 2 ? 1 : -1) * 0.15} />)}
      </group>
    </>
  )
}
