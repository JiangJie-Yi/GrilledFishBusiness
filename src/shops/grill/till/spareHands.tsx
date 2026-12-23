// (item 1503, Origin's own: the next step of item 1414) The cashier's trip to the spare money, seen (game/money/spareTrip has its beats): her
// hands, how far she's turned round in her chair to the walnut stand and leant to it, the note and what she brings back in her hand, the
// stand's drawer wanted open (till/standKey's wantDrawer; item 1639 keeps the coins' one unlocked through her shift, the key in its lock) and
// the register's drawer out for her (`SPARE.reg`, guestbar/register's own drawer). guestbar/register calls spareHands each frame after the
// counter's other hands (the payment's, the phone's): the till's hands are hers only while nothing else has them; a payment, a call or a bag
// cuts the trip short (her own top-up counted in if the coins are out of the stand already). Item 1639's trips, made in a payment (bar's
// payIn, TILL_CASH.trips), are made here too as she's free after; with nobody in the chair they're let go of (till/TillDesk).
import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { COINS_IN, COINS_OUT, startTrip, tripFree, tripFromQueue, tripK, tripLeft, tripPast, tripTick, tripWanted, type Trip } from '@/game/money/spareTrip'
import { spareStart, topUpFromSpare } from '@/game/money/spareCash'
import { KEY_STEP_S } from '@/game/money/spareDrawer'
import type { DrawerCash } from '@/game/money/till'
import { LAST_CALL, SHOP } from '@/game/world/shopState'
import { cashierIn, PAY_HANDS, TILL_CASH, TILL_COUNT, TILL_PREP, TILL_STATE } from '@/shops/grill/bar'
import { jingleSound } from '@/shops/grill/sounds/coinSound'
import { bagOf } from './bagOver'
import { CoinStack, NoteStack, type CoinKind } from './Cash'
import { COUNTER_WHO } from './paying'
import { onPhone } from './phoneState'
import { KEY_RUN, STAND, wantDrawer } from './standKey'

/** the trip as it goes, kept through a hot update: the trip itself (none: she's not on one), how long the till's been quiet (the shop's s),
 * the register's drawer wanted out for her (0 .. 1), whether her own top-up's in the books yet, the till as it was when last there was
 * nothing to top up from (not asked again till it changes), and how many trips she's made and had cut short (for the probes) */
export const SPARE = keep(import.meta.hot, 'SPARE_TRIP', { trip: null as Trip | null, quiet: 0, reg: 0, counted: false, none: null as DrawerCash | null,
  made: 0, cut: 0, jingled: '' })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __spare: SPARE, __payHands: PAY_HANDS })
/** whether whoever'd take a customer's money at `seat` is off at the spare money: those coming to pay wait in line till she's back, as for the
 * phone (GuestBar3D's tillBusy); and about how long till then (s, the shop's) */
export const spareFirst = (seat: 'chair' | 'stool') => seat === 'chair' && !!SPARE.trip
export const spareLeft = () => (SPARE.trip ? tripLeft(SPARE.trip) : 0)

/** the register's places she goes to, its drawer out as far as it is (the till's frame): over a note's compartment, and over its coin cups
 * from the 500s' end (u 0) to the 1s' (u 1) */
export type RegisterSpots = { note: (kind: 1000 | 5000 | 10000, out: THREE.Vector3) => THREE.Vector3; cups: (u: number, out: THREE.Vector3) => THREE.Vector3 }
type Seat = { readonly mark: string; readonly ready: readonly [number, number, number]; readonly other: readonly [number, number, number] }

/** how far over the money her hand's middle is as it lays the note down and takes the coins up (the staff's hand's half its height, as the
 * register's PREP_UNDER), and over the register's cups as she tips them in; her hand before her with what's in it, over the stand (of the way
 * from her resting hand to the drawer's middle) and up; how far up she lifts her hand before it goes down to the money */
const OVER_MONEY = 0.055, OVER_CUPS = 0.08, CARRY_K = 0.45, CARRY_UP = 0.1, OVER_LIFT = 0.07
/** her other hand at a drawer's lock, and at its front as she pulls it out and pushes it in: a hair before it (the stand's own +z, the way
 * its drawers come out), and how quickly that hand comes to where it's to be (1/s: it follows the key and the drawer, never snaps) */
const AT_LOCK = 0.035, AT_FRONT = 0.014, LEFT_RATE = 12
/** how far she turns round to the stand (of the way from how she sits to it), and leans to it */
const TURN_TO = 0.8, LEAN = 0.16
/** the money in her hand, from her hand's middle: just under her palm (as the register's change in her palm, IN_PALM), its ends out past it */
const HELD_DOWN = 0.06
/** when in the open beat her hand's at the drawer's front and pulls it (s) */
const PULL_AT = 0.3
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b)
const V3 = THREE.Vector3
const W = { r: new V3(), fromR: new V3(), a: new V3(), c: new V3(), seat: new V3(), face: new V3(), lockA: new V3(), lockB: new V3(), restR: new V3(),
  restL: new V3(), carry: new V3(), w: new V3(), q: new THREE.Quaternion() }
/** where her right hand was as the beat began (the till's frame), and that beat; her left hand as it goes (followed, LEFT_RATE) */
const FROM = { phase: '', r: new V3() }
const LEFT = { at: new V3(), set: false }
/** what's in her hand (SpareHeld's): the notes she takes (four thousands, a five thousand, a ten thousand), her handful of coins, and the
 * left drawer's smaller notes */
const HELD = { note: null as THREE.Group | null, coins: null as THREE.Group | null, small: null as THREE.Group | null }
/** each drawer's box (its own frame), found once */
const DRAWER_BOX: (THREE.Box3 | null)[] = [null, null]
const MARKS = new Map<string, THREE.Object3D>()

function drawerBox(k: 0 | 1) {
  const d = STAND.mat?.getObjectByName(`DeskMatDrawer${k}`)
  if (!d) return null
  if (!DRAWER_BOX[k]) {
    d.updateWorldMatrix(true, true)
    const inv = new THREE.Matrix4().copy(d.matrixWorld).invert(), b = new THREE.Box3(), one = new THREE.Box3(), rel = new THREE.Matrix4()
    d.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || !m.visible) return
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
      b.union(one.copy(m.geometry.boundingBox!).applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)))
    })
    if (b.isEmpty()) return null
    DRAWER_BOX[k] = b
  }
  d.updateWorldMatrix(true, false)
  return d
}
/** a point over drawer k's money as the drawer is now (the till's frame) */
function overDrawer(root: THREE.Object3D, k: 0 | 1, up: number, out: THREE.Vector3) {
  const d = drawerBox(k), b = DRAWER_BOX[k]
  if (!d || !b) return null
  out.set((b.min.x + b.max.x) / 2, b.max.y + up, (b.min.z + b.max.z) / 2)
  return root.worldToLocal(d.localToWorld(out))
}
/** a point at drawer k's front, its top edge, as it is now: where her hand takes it to pull it out and push it in (the till's frame) */
function atFront(root: THREE.Object3D, k: 0 | 1, out: THREE.Vector3) {
  const d = drawerBox(k), b = DRAWER_BOX[k]
  if (!d || !b) return null
  out.set((b.min.x + b.max.x) / 2, b.max.y - AT_FRONT, b.max.z + AT_FRONT)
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
/** her other hand at the key while it's turned in a lock or taken across from one to the other; null with the key at rest */
function atKey(root: THREE.Object3D, out: THREE.Vector3) {
  const s = KEY_RUN.step
  if (!s || s.drawer === null) return null
  if (s.do === 'carry') {
    if (!atLock(root, s.drawer, W.lockA) || !atLock(root, s.to, W.lockB)) return null
    const u = smooth(0, 1, KEY_RUN.t / KEY_STEP_S.carry)
    out.lerpVectors(W.lockA, W.lockB, u)
    out.y += Math.sin(Math.PI * u) * 0.03
    return out
  }
  return s.do === 'lock' || s.do === 'unlock' ? atLock(root, s.drawer, out) : null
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
  // (a payment's trips let go of with nobody of hers in the chair: in the books already)
  if (!seated && TILL_CASH.trips?.length) TILL_CASH.trips.length = 0
  if (!tr) {
    const now = { drawer: TILL_CASH.drawer, seated, quiet: SPARE.quiet, keyBusy: KEY_RUN.hand || KEY_RUN.want !== null, counting,
      coming: (LAST_CALL.on || SHOP.closing) && TILL_STATE.queue > 0 }
    if (tripFree(now)) {
      // (a payment's own trips first (in the books already), then her own top-up, the till's cups low; not asked again of the same till
      // when there was nothing to top up from)
      tr = TILL_CASH.trips?.length ? tripFromQueue(TILL_CASH.trips) : null
      if (!tr && SPARE.none !== TILL_CASH.drawer && tripWanted(now)) {
        tr = startTrip(TILL_CASH.drawer, TILL_CASH.spare ?? spareStart())
        if (!tr) SPARE.none = TILL_CASH.drawer
      }
      if (tr) { SPARE.trip = tr; SPARE.counted = false; FROM.phase = ''; LEFT.set = false }
    }
  }
  if (!tr) { SPARE.reg = 0; showHeld(null); return false }

  // ---- the key and the drawers: the stand's drawer she wants open as she goes, and whether her wait's over
  const ph = tr.phase, k0 = tr.drawer
  wantDrawer((ph === 'open' && tr.t >= PULL_AT) || ph === 'note' || ph === 'scoop' ? k0 : null)
  const d = KEY_RUN.now.drawers, out = STAND.out
  // (shut: in; the left one locked again too, the key out of it and back in the right one's lock (unlocked again), item 1639's 「馬上鎖回去」)
  const ready = ph === 'open' ? d[k0].out && out[k0] > 0.85
    : ph === 'shut' ? !KEY_RUN.step && !d[k0].out && out[k0] < 0.05 && (k0 === 1 || (d[0].locked && KEY_RUN.now.key !== 0)) : true
  if (!tripTick(tr, dt, ready)) { endTrip(tr, false); return false }
  const k = tripK(tr)
  // (her own top-up into the books as it goes into the register)
  if (!tr.paid && !SPARE.counted && tripPast(tr, COINS_IN)) countIn()
  // (the register's drawer out to take the note from and to put what she's brought back into)
  SPARE.reg = tr.phase === 'take' ? (k < 0.72 ? 1 : 0) : tr.phase === 'back' ? (k > 0.35 ? 1 : 0) : tr.phase === 'pour' ? 1 : 0

  // ---- her hands (the till's frame): her right from where it was as the beat began; her left following where it's to be
  W.restR.set(seat.ready[0], top + seat.ready[1], seat.ready[2])
  W.restL.set(seat.other[0], top + seat.other[1], seat.other[2])
  if (FROM.phase !== tr.phase) {
    if (PAY_HANDS.on || FROM.phase) root.worldToLocal(FROM.r.copy(PAY_HANDS.right))
    else FROM.r.copy(W.restR)
    FROM.phase = tr.phase
  }
  if (!LEFT.set) { if (PAY_HANDS.on) root.worldToLocal(LEFT.at.copy(PAY_HANDS.left)); else LEFT.at.copy(W.restL); LEFT.set = true }
  // (before her over the stand with what's in her hand)
  const mid = overDrawer(root, k0, 0, W.c) ? W.c : W.restR
  W.carry.lerpVectors(W.restR, mid, CARRY_K)
  W.carry.y = Math.max(W.restR.y, mid.y) + CARRY_UP
  // (her left: on the key while it's turned or taken across; else on the drawer's front while it's out or going; else at rest)
  const atStand = ph === 'turn' || ph === 'open' || ph === 'note' || ph === 'scoop' || ph === 'shut'
  const lt = (atStand && atKey(root, W.a)) || (atStand && (ph !== 'shut' || out[k0] > 0.04 || d[k0].out) && atFront(root, k0, W.a)) || W.restL
  if (ph === 'turn') W.a.lerpVectors(W.restL, lt, smooth(0.2, 1, k))
  LEFT.at.lerp(ph === 'turn' ? W.a : lt, 1 - Math.exp(-LEFT_RATE * dt))
  let held: Held = null, lean = 0, turnK = 1
  const r = W.r, notes = k0 === 0 && tr.paid
  switch (tr.phase) {
    case 'take': {
      // (out to the note's compartment, down to it, up with one and back before her; the drawer pushed home by itself)
      const over = reg.note(tr.note as 1000 | 5000 | 10000, W.a)
      over.y += OVER_LIFT
      if (k < 0.4) arc(r, FROM.r, over, k / 0.4, 0.03)
      else if (k < 0.58) { r.copy(over); r.y -= (OVER_LIFT - 0.02) * Math.sin(Math.PI * (k - 0.4) / 0.18) }
      else arc(r, over, W.restR, (k - 0.58) / 0.42, 0.04)
      held = k >= 0.5 ? 'note' : null
      turnK = 0
      break
    }
    case 'turn':
      arc(r, FROM.r, W.carry, k, 0.02)
      held = 'note'
      turnK = smooth(0, 1, k)
      lean = LEAN * 0.5 * turnK
      break
    case 'open':
      // (her hand with the note held before her over the drawer; the other takes its front and pulls it out)
      r.copy(FROM.r).lerp(W.carry, smooth(0, 1, k))
      held = 'note'
      lean = LEAN * (0.5 + 0.25 * smooth(0, 1, out[k0]))
      break
    case 'note': {
      // (over the money in it, down, the note let go of there, and back up before her)
      if (!overDrawer(root, k0, OVER_MONEY + OVER_LIFT, W.a)) W.a.copy(W.carry)
      if (k < 0.42) arc(r, FROM.r, W.a, k / 0.42, 0.02)
      else if (k < 0.62) { r.copy(W.a); r.y -= OVER_LIFT * Math.sin(Math.PI * (k - 0.42) / 0.2) }
      else arc(r, W.a, W.carry, (k - 0.62) / 0.38, 0.02)
      held = k < 0.52 ? 'note' : null
      lean = LEAN * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, k / 0.8)))
      break
    }
    case 'scoop': {
      // (into the coins (or the smaller notes), down, a handful taken up (heard), up with it before her)
      if (!overDrawer(root, k0, OVER_MONEY + OVER_LIFT, W.a)) W.a.copy(W.carry)
      if (k < 0.35) arc(r, FROM.r, W.a, k / 0.35, 0.02)
      else if (k < 0.62) { r.copy(W.a); r.y -= OVER_LIFT * Math.sin(Math.PI * (k - 0.35) / 0.27) }
      else arc(r, W.a, W.carry, (k - 0.62) / 0.38, 0.03)
      held = tripPast(tr, COINS_OUT) ? (notes ? 'small' : 'coins') : null
      if (held === 'coins' && SPARE.jingled !== 'scoop') { SPARE.jingled = 'scoop'; jingleSound(root.localToWorld(W.w.copy(r)), 9, 0.4, 0.5, 3700) }
      lean = LEAN * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, k / 0.8)))
      break
    }
    case 'shut':
      // (what she's brought held before her; the other hand pushes the drawer in (and has the key locked and taken back across, the left one))
      r.copy(FROM.r).lerp(W.carry, smooth(0, 1, k))
      held = notes ? 'small' : 'coins'
      lean = LEAN * 0.5
      break
    case 'back':
      arc(r, FROM.r, W.restR, k, 0.03)
      r.y += CARRY_UP * 0.5 * smooth(0, 1, k)
      held = notes ? 'small' : 'coins'
      turnK = 1 - smooth(0, 1, k)
      lean = LEAN * 0.5 * turnK
      break
    case 'pour': {
      if (notes) {
        // (the smaller notes laid in their compartment: over it, down, let go of, back up)
        reg.note(1000, W.a).y += OVER_LIFT
        if (k < 0.35) arc(r, FROM.r, W.a, k / 0.35, 0.02)
        else if (k < 0.6) { r.copy(W.a); r.y -= (OVER_LIFT - 0.02) * Math.sin(Math.PI * (k - 0.35) / 0.25) }
        else r.copy(W.a)
        held = k < 0.48 ? 'small' : null
      } else {
        // (along the cups from the 500s to the 1s, a little over them, the coins let go into each as it goes; the handful smaller as it goes)
        const u = smooth(0.12, 0.88, k)
        reg.cups(u, W.a)
        W.a.y += OVER_CUPS
        r.lerpVectors(FROM.r, W.a, smooth(0, 0.18, k))
        held = k < 0.88 ? 'coins' : null
        if (HELD.coins) HELD.coins.scale.setScalar(Math.max(0.35, 1 - 0.65 * u))
        if (k > 0.15 && SPARE.jingled !== 'pour') { SPARE.jingled = 'pour'; jingleSound(root.localToWorld(W.w.copy(r)), 14, 0.9, 0.6, 3000) }
      }
      turnK = 0
      lean = LEAN * 0.4
      break
    }
    case 'close':
      r.lerpVectors(FROM.r, W.restR, smooth(0, 1, k))
      turnK = 0
      lean = LEAN * 0.4 * (1 - smooth(0, 1, k))
      break
  }
  if (tr.phase !== 'pour' && HELD.coins) HELD.coins.scale.setScalar(1)
  root.localToWorld(PAY_HANDS.right.copy(r))
  root.localToWorld(PAY_HANDS.left.copy(LEFT.at))
  PAY_HANDS.on = true
  // (turned round in her chair to the stand's drawer, as far as the beat has her; and leant to it)
  PAY_HANDS.turn = turnK > 0 ? turnTo(scene, root, seat.mark, mid) * turnK : 0
  PAY_HANDS.lean = lean
  // (what's in her hand)
  showHeld(held, tr)
  const g = held === 'note' ? HELD.note : held === 'coins' ? HELD.coins : held === 'small' ? HELD.small : null
  if (g) g.position.copy(r).setY(r.y - HELD_DOWN)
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
/** her own top-up counted into the register's drawer and out of the stand's: as the till is now (a payment may have changed it since she set
 * off) */
function countIn() {
  SPARE.counted = true
  const up = topUpFromSpare(TILL_CASH.drawer, TILL_CASH.spare ?? spareStart())
  if (up) { TILL_CASH.drawer = up.drawer; TILL_CASH.spare = up.spare }
}
/** the trip over: done, or cut short (`cut`): her own top-up counted in if the coins are out of the stand already, the stand's drawer shut
 * again (unless the player has the key), the register's drawer let go, her hands the till's again */
function endTrip(tr: Trip, cut: boolean) {
  if (!tr.paid && !SPARE.counted && tripPast(tr, COINS_OUT)) countIn()
  if (!KEY_RUN.hand) wantDrawer(null)
  SPARE.trip = null
  SPARE.reg = 0
  SPARE.jingled = ''
  FROM.phase = ''
  LEFT.set = false
  if (cut) SPARE.cut++; else SPARE.made++
  showHeld(null)
}
type Held = 'note' | 'coins' | 'small' | null
const NOTE_KINDS = [1000, 1000, 1000, 1000, 5000, 10000] as const
function showHeld(held: Held, tr?: Trip) {
  if (HELD.note && HELD.note.visible !== (held === 'note')) HELD.note.visible = held === 'note'
  if (HELD.coins && HELD.coins.visible !== (held === 'coins')) HELD.coins.visible = held === 'coins'
  if (HELD.small && HELD.small.visible !== (held === 'small')) HELD.small.visible = held === 'small'
  // (the notes she takes: as many thousands as she's changing, or the one big note)
  if (held === 'note' && HELD.note && tr) for (let i = 0; i < HELD.note.children.length; i++) {
    const c = HELD.note.children[i], v = tr.note === 1000 ? NOTE_KINDS[i] === 1000 && i < tr.notes : NOTE_KINDS[i] === tr.note && (i === 4 || i === 5)
    if (c.visible !== v) c.visible = v
  }
}

/** a handful of coins, a few of each kind heaped (the till's frame, about the hand's middle) */
const HANDFUL: readonly (readonly [CoinKind, number, number, number])[] = [[500, 2, 0, 0], [100, 3, 0.016, 0.01], [100, 2, -0.014, 0.012], [50, 2, 0.006, -0.016],
  [10, 3, -0.018, -0.008], [5, 1, 0.02, -0.012], [1, 2, -0.004, 0.02]]
/** the notes in her hand (up to four thousands, or a five or ten thousand), her handful of coins, and the left drawer's smaller notes (five
 * thousands and a five thousand): drawn with the register's own money (its materials: no programs of their own), in the till's frame, where
 * spareHands puts them; hidden off a trip */
export function SpareHeld() {
  const note = useRef<THREE.Group>(null), coins = useRef<THREE.Group>(null), small = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    HELD.note = note.current; HELD.coins = coins.current; HELD.small = small.current
    return () => { HELD.note = HELD.coins = HELD.small = null }
  }, [])
  return (
    <>
      <group ref={note} visible={false}>
        {NOTE_KINDS.map((kind, i) => <NoteStack key={i} kind={kind} n={1} position={[(i % 4) * 0.004, (i % 4) * 0.0013, (i % 4) * 0.003]} rotation-y={0.5 + 0.06 * (i % 4)} />)}
      </group>
      <group ref={coins} visible={false}>
        {HANDFUL.map(([kind, n, x, z], i) => <CoinStack key={i} kind={kind} n={n} position={[x, 0.001 * (i % 3), z]} rotation-z={(i % 2 ? 1 : -1) * 0.15} />)}
      </group>
      <group ref={small} visible={false}>
        <NoteStack kind={1000} n={5} rotation-y={0.45} />
        <NoteStack kind={5000} n={1} position={[0.003, 0.0075, 0.002]} rotation-y={0.52} />
      </group>
    </>
  )
}
