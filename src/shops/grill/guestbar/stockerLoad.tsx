// The drinks in the stock keeper's arms as he restocks a fridge (item 1218, the owner's 「應該是要拿對應的飲品」: at the fridge his hands held a
// brown box): the very bottles, cans and packs of the trip (game/drinkStock's restockRun, its `puts`), as they stand on the shelves
// (DrinkBottleLite), bundled before him on his hands where the case was; at the fridge's open back put in one at a time, the bundle nudged
// to the opening and the one at its front gone in, in at the back of its place and down the shelf to where it stands, the place holding it
// only then (its count and the back's, one by one, a clink).
// (not each reached in with a hand to its place: he stands 0.86 behind the shelves' backs, the top two shelves are over his reach (the top
// one 2.38 off the floor, his hand 1.81 at most) and half the places are behind the back's door that stays shut)
import { memo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { askedHomeOf, askedLeft, DRINK_ASK, DRINK_BACK, FRIDGE_AT, FRIDGE_STOCK, FRIDGE_UNITS, placesOf, type DrinkId } from '@/shops/grill/bar'
import { TAKEN, type Said } from '@/game/staff/crewActs'
import { handPace } from '@/game/stock/drinkAsk'
import { depthOf, putInPlace, restockRun, roomFor } from '@/game/stock/drinkStock'
import { StaticBatch, type BatchParts } from '@/scene/render/StaticBatch'
import { CARRY_FRONT, TRAY_AT } from '@/scene/people/StaffFigure'
import { DrinkBottleLite } from '@/shops/grill/dining/bottles'
import { rankStep, shelfLayout, shelfSize } from '@/shops/grill/dining/shelves'
import { KIND_OF, riseAt, SHELF_TILT } from '@/shops/grill/dining/drinkKinds'
import { bottleClink } from '@/shops/grill/sounds/restroomSound'

/** the most across a row of the bundle: a trip's eight two rows of four, as drinks are bundled */
const ROW_MOST = 4
/** what's in his arms reaches no further from him than the case did (his own frame: its front 0.48 out, its front corners 0.11 either side
 * of that): he turns round with it in the lane behind the fridges, 0.74 of the fridge's units from its back's door to the cartons, as he
 * slides the door with his back (item 1147, made for the case), and what's before him sweeps round toward either. Rows past that are left
 * for the next trip: the big oolong four to a trip, a row (two rows of them went 1.3 cm further out than the case and their corners 3 cm,
 * into the shut door as he turned and into the cartons as he came round) */
const CASE_FRONT = 0.48, CASE_REACH = Math.hypot(0.48, 0.11)
/** between two of them (the fridge's units) */
const GAP = 0.004
/** the bundle's foot (his own frame): on his hands as they're held out, where the case's was (StaffFigure's TRAY_AT, the hands 0.04 under it) */
const FOOT_Y = TRAY_AT[1] - 0.005
/** its back, a centimetre and a bit off his front */
const BACK_Z = CARRY_FRONT + 0.012
/** his hands under it (his own frame): their middles this far in from its two ends, at the height they're held out at */
const HAND_IN = 0.028, HAND_Y = TRAY_AT[1] - 0.04
/** the bundle nudged to the opening as each goes in (the fridge's units), there and back in PUSH_S (his own seconds); the one at its front
 * gone in at the nudge's height */
const PUSH = 0.022, PUSH_S = 0.34
/** how fast it goes down the shelf from its place's back (the fridge's units a second, a second): the shelf slopes to the front */
const SLIDE_A = 12
/** the beat after one's in before the next is nudged in */
const NEXT_S = 0.1
/** the parts of the bundle, one a drink (StaticBatch's batchPart) */
const PART = Array.from({ length: 32 }, (_, i) => `b${i}`)

type Put = { r: number; k: number; id: DrinkId }
/**
 * What's in his arms and what he's putting in, kept by the stock keeper (guestbar/stocker) and drawn by StockerLoad in his figure's group.
 */
export const STOCKER_LOAD = {
  /** the fridge this trip's for, and its frame in the scene (the group its shelves stand in) */
  unit: -1, frame: null as THREE.Object3D | null,
  /** the drinks he took, in the order they go in, and where each stands in the bundle (the fridge's units, turned as he is) */
  ids: [] as DrinkId[], at: [] as [number, number, number][],
  /** where each was to go when he took them (the trip's own places, restockRun's), the order they go in */
  plan: [] as Put[],
  /** each: in his arms (0), gone from them (1: on its way down its shelf, or in), or kept (2: no room for it after all; back with him) */
  state: [] as number[],
  /** whoever moves him says when they're in his arms: taken from the stock, till he's home */
  held: false,
  /** the bundle's half width and depth (the fridge's units), and the fridge's units in his own frame (the bundle's scale) */
  half: 0, depth: 0, scale: 1,
  /** how many have gone in */
  put: 0,
  /** the one going in: which (-1: none), still at the bundle's front (stage 0) or down its shelf (1), how far down (0..1); the beat before
   * the next */
  going: -1, stage: 0, k: 0, wait: 0,
  /** the bundle's nudge to the opening: how long into it (his seconds, -1: still), and how far it is out (the fridge's units) */
  pushT: -1, push: 0,
  /** where it goes (its place), and its way down the shelf from the back of its place to where it stands (the fridge's z, the shelf's height
   * and the place's x); its turn there in the bundle's frame (set by StockerLoad as it shows) */
  to: { r: 0, k: 0, id: 'cola' as DrinkId } as Put, x: 0, y: 0, zFrom: 0, zTo: 0, slideT: 0, slideS: 0,
  turn: new THREE.Quaternion(), turned: -1,
  /** both his hands under the bundle (the world's: StaffFigure's handsAt) */
  hands: { left: new THREE.Vector3(), right: new THREE.Vector3() },
  /** what the bundle's made of (a new one drawn when it changes) */
  sig: '',
}
const L = STOCKER_LOAD
const V = new THREE.Vector3(), V2 = new THREE.Vector3()

const homeOf = (unit: number) => FRIDGE_UNITS[unit].shelves.map((sh) => sh.ids)
/** the group a fridge's shelves stand in: under its piece (the editor's drinkfridge<n>), looked for once a trip */
function frameOf(scene: THREE.Object3D, unit: number) {
  const want = `drinkfridge${unit}`, stack: THREE.Object3D[] = [scene]
  while (stack.length) {
    const o = stack.pop()!
    if (o.userData?.editId === want) return o.getObjectByName(unit ? 'look-fridge-b' : 'look-fridge') ?? null
    for (const c of o.children) stack.push(c)
  }
  return null
}

/** nothing in his arms (a new trip, or he's done), his hands his own again */
export function unload(fig: THREE.Object3D | null) {
  L.unit = -1; L.frame = null; L.ids = []; L.at = []; L.plan = []; L.state = []; L.held = false
  L.put = 0; L.going = -1; L.stage = 0; L.k = 0; L.wait = 0; L.pushT = -1; L.push = 0; L.turned = -1; L.sig = ''
  if (fig) fig.userData.handsAt = undefined
}

/** a row of the bundle: how deep (its deepest) and how wide (side by side, GAP between), the fridge's units */
const deepOf = (ids: DrinkId[], row: number[]) => Math.max(...row.map((i) => shelfSize(ids[i])[1]))
const wideOf = (ids: DrinkId[], row: number[]) => row.reduce((a, i) => a + shelfSize(ids[i])[0], 0) + GAP * (row.length - 1)
/** whether rows of the bundle (the first at the front) reach no further from him than the case did (his own frame: the fridge's units are
 * `scale` of it) */
function withinCase(ids: DrinkId[], rows: number[][], scale: number) {
  const front = BACK_Z + (rows.reduce((a, row) => a + deepOf(ids, row), 0) + GAP * (rows.length - 1)) * scale
  const side = (Math.max(...rows.map((row) => wideOf(ids, row))) / 2) * scale
  return front <= CASE_FRONT && Math.hypot(front, side) <= CASE_REACH
}

/** the trip's drinks taken from the stock: of those that'll go in (restockRun's, as the shelves stand now), as many as he carries (`carry`)
 * and as reach no further from him than the case did (CASE_FRONT, CASE_REACH; the rest for the next trip), bundled in his arms: two rows
 * across of up to ROW_MOST (or, two too deep, one of ROW_MOST), the first at the front on his right (the first to go in) */
export function loadUp(unit: number, scene: THREE.Object3D, fig: THREE.Object3D, carry: number) {
  // (item 1814: of what's been asked for at the drinks' panel, if anything is)
  const run = restockRun(placesOf(unit), askedHomeOf(unit), DRINK_BACK.back, carry)
  L.unit = unit
  L.frame = frameOf(scene, unit)
  fig.updateWorldMatrix(true, false)
  L.scale = L.frame ? L.frame.getWorldScale(V).x / fig.getWorldScale(V2).x : 1
  const ids = run.puts.map((p) => p.id)
  /** in rows `across`, as many rows as are within the case's reach (the first at least) */
  const layOut = (across: number) => {
    const all: number[][] = []
    ids.forEach((_, i) => { if (i % across === 0) all.push([]); all[all.length - 1].push(i) })
    let keep = 1
    while (keep < all.length && withinCase(ids, all.slice(0, keep + 1), L.scale)) keep++
    return all.slice(0, keep)
  }
  const size = (rows: number[][]) => rows.reduce((a, row) => a + row.length, 0)
  const two = layOut(Math.min(ROW_MOST, Math.max(1, Math.ceil(ids.length / 2)))), one = layOut(Math.min(ROW_MOST, Math.max(1, ids.length)))
  const rows = size(one) > size(two) ? one : two
  // (the rows are the trip's first so many, in order: those are what he takes)
  L.ids = ids.slice(0, size(rows))
  L.plan = run.puts.slice(0, L.ids.length)
  L.state = L.ids.map(() => 0)
  L.put = 0; L.going = -1; L.wait = 0; L.pushT = -1; L.push = 0; L.turned = -1
  L.depth = rows.reduce((a, row) => a + deepOf(L.ids, row), 0) + GAP * Math.max(0, rows.length - 1)
  L.half = 0
  L.at = L.ids.map(() => [0, 0, 0])
  // (the front row first, from his right across to his left; each row behind the one before, the last against him)
  let z = L.depth
  for (const row of rows) {
    const d = deepOf(L.ids, row), wide = wideOf(L.ids, row)
    L.half = Math.max(L.half, wide / 2)
    let x = wide / 2
    for (const i of row) {
      const w = shelfSize(L.ids[i])[0]
      L.at[i] = [x - w / 2, 0, z - d / 2]
      x -= w + GAP
    }
    z -= d + GAP
  }
  L.sig = L.ids.join(',')
}

/** how far he steps in toward the fridge's open back from where he waits, that `room` from its back's face (the fridge's units): as far as
 * leaves the bundle's front, nudged, STOP short of the face (it's as wide as the open half, whose edge is the inner door's, 2 cm past the
 * middle in the back's thickness: nudged into the opening, it went into that door's edge); nothing in his arms, none */
const STOP = 0.003
export const stepIn = (room: number) => (L.ids.length ? Math.max(0, room - STOP - PUSH - (BACK_Z / L.scale + L.depth)) : 0)

/** whether any are in his arms just now (to be seen there, his hands out for them) */
export function inArms() {
  if (!L.held) return false
  for (let i = 0; i < L.state.length; i++) if (L.state[i] !== 1) return true
  return false
}
/** how far through putting them in (0..1), for what's said over his head */
export const loadDone = () => (L.ids.length ? Math.min(1, (L.put + (L.going >= 0 ? 0.5 : 0)) / L.ids.length) : 0)

/** his hands under the bundle's two ends while it's in his arms (`on`; StaffFigure's handsAt, the world's), out with it as it's nudged */
export function holdHands(fig: THREE.Object3D, on: boolean) {
  if (!on) { if (fig.userData.handsAt) fig.userData.handsAt = undefined; return }
  const x = Math.max(0.012, L.half * L.scale - HAND_IN), z = BACK_Z + (L.depth / 2 + L.push) * L.scale
  fig.updateWorldMatrix(true, false)
  fig.localToWorld(L.hands.left.set(-x, HAND_Y, z))
  fig.localToWorld(L.hands.right.set(x, HAND_Y, z))
  fig.userData.handsAt = L.hands
}

/** one put in: into its place if there's room (the shelf's count up and the back's down, a clink), or into another of its kind's places
 * that has room; whether it went in */
const commit = (p: Put) => commitAt(L.unit, p)
function commitAt(u: number, p: Put, quiet = false) {
  if ((DRINK_BACK.back[p.id] ?? 0) <= 0) return false
  const places = { rows: FRIDGE_STOCK.units[u].map((r) => [...r]), counts: FRIDGE_STOCK.counts[u].map((r) => [...r]) }
  let at: Put | undefined = p
  if (!putInPlace(places, p.r, p.k, p.id)) {
    at = restockRun(placesOf(u), homeOf(u), { [p.id]: 1 }, 1).puts[0]
    if (!at || !putInPlace(places, at.r, at.k, at.id)) return false
  }
  FRIDGE_STOCK.units[u][at.r] = places.rows[at.r]
  FRIDGE_STOCK.counts[u][at.r] = places.counts[at.r]
  DRINK_BACK.back = { ...DRINK_BACK.back, [p.id]: DRINK_BACK.back[p.id] - 1 }
  DRINK_BACK.ver++
  FRIDGE_STOCK.ver++
  const kind = KIND_OF[p.id]
  if (!quiet && kind !== 'pack' && FRIDGE_AT[u]) bottleClink(kind === 'can', FRIDGE_AT[u])
  return true
}

/**
 * (item 1814) What's asked for at the drinks' panel with no stock keeper in the shop to bring it (shut, or none hired): put in from the back
 * one at a time (handPace), the shelves filling, a clink for each, never all at once.
 */
export function DrinkAskHand() {
  const t = useRef(0), clink = useRef(0)
  useFrame((_, dt) => {
    if (DRINK_ASK.keeper || !DRINK_ASK.units.some(Boolean)) { t.current = 0; return }
    const left = DRINK_ASK.units.map((_, u) => askedLeft(u)), pace = handPace(left.reduce((a, n) => a + n, 0))
    t.current += Math.min(dt, 0.1)
    clink.current += dt
    if (t.current < pace.every) return
    t.current = 0
    const u = left.findIndex((n) => n > 0)
    for (let i = 0; u >= 0 && i < pace.at; i++) {
      const p = restockRun(placesOf(u), askedHomeOf(u), DRINK_BACK.back, 1).puts[0]
      if (!p || !commitAt(u, p, clink.current < 0.16)) break
      if (clink.current >= 0.16) clink.current = 0
    }
  })
  return null
}

/**
 * One frame of putting them in, at the fridge with its back open (`dt` the game's seconds at his own pace, `figDt` his figure's, which the
 * nudge goes by): the bundle nudged to the opening, the one at its front gone in at the nudge's height, in at the back of its place and down
 * the shelf to where it stands, and in; then, a beat, the next. Whether they're all in (or kept, no room left for them) and the bundle's back.
 */
export function putStep(dt: number, figDt: number) {
  // (the nudge, out and back, whatever's going)
  if (L.pushT >= 0) { L.pushT += figDt; if (L.pushT >= PUSH_S) L.pushT = -1 }
  L.push = L.pushT >= 0 ? PUSH * Math.sin((Math.PI * L.pushT) / PUSH_S) : 0
  if (L.going < 0) {
    if (L.wait > 0) { L.wait -= figDt; return false }
    const i = L.state.indexOf(0)
    if (i < 0) return L.pushT < 0
    const id = L.ids[i], plan = L.plan[i], places = placesOf(L.unit)
    // (where it goes: where the trip had it while there's room there, so the shelves end as a trip leaves them; or, taken up since (another
    // put there by hand), the first place that takes it, in a trip's order, as the shelves stand now)
    const p = (DRINK_BACK.back[id] ?? 0) <= 0 ? undefined
      : plan && plan.id === id && roomFor(places, plan.r, plan.k, id) > 0 ? plan
      : restockRun(places, homeOf(L.unit), { [id]: 1 }, 1).puts[0]
    if (!p) { L.state[i] = 2; return false }
    // (no fridge's frame found to go into: in at once)
    if (!L.frame) { L.state[i] = 1; if (commit(p)) L.put++; else L.state[i] = 2; return false }
    L.going = i; L.stage = 0; L.k = 0; L.to = p; L.pushT = 0
    // (in behind those standing in its place now: at its back first, where the last of them stands when it's full)
    const there = FRIDGE_STOCK.units[L.unit][p.r][p.k] === id ? FRIDGE_STOCK.counts[L.unit][p.r][p.k] : 0, step = rankStep(id)
    L.x = shelfLayout(L.unit, p.r).xs[p.k]; L.y = FRIDGE_UNITS[L.unit].shelves[p.r].y
    L.zFrom = 0.16 - step * (depthOf(id) - 1); L.zTo = 0.16 - step * Math.min(there, depthOf(id) - 1)
    return false
  }
  if (L.stage === 0) {
    // (gone in at the nudge's height: out of the bundle, at the back of its place, down the shelf, faster as it goes, as far as it goes)
    if (L.pushT < 0 || L.pushT >= PUSH_S / 2) {
      L.state[L.going] = 1
      L.stage = 1; L.k = 0; L.slideT = 0
      L.slideS = Math.sqrt((2 * Math.abs(L.zTo - L.zFrom)) / SLIDE_A)
    }
    return false
  }
  L.slideT += dt
  L.k = L.slideS > 0 ? Math.min(1, (L.slideT / L.slideS) ** 2) : 1
  if (L.k >= 1) {
    if (commit(L.to)) L.put++
    else L.state[L.going] = 2
    L.wait = NEXT_S
    L.going = -1
  }
  return false
}

/** (item 2026) his body in it: the top shelf's put onto up on his toes, the bottom one's with his knees bent (crewMotions' fromHigh, fromLow): down or up to it, held there while there's more
 * to go on that shelf, and straight again; at the two between he stands as he is. How high in the fridge each begins */
export const PUTS: Said = { id: 'fromHigh', t: 0, amp: 0.7, free: 0 }
const HIGH_FROM = 1.05, LOW_TO = 0.5, PUTS_S = 1.1
export function putActs(dt: number): Said | null {
  const on = L.held && (L.going >= 0 || L.wait > 0), to = !on ? null : L.y > HIGH_FROM ? 'fromHigh' : L.y < LOW_TO ? 'fromLow' : null
  if (PUTS.t <= 0 && !to) return null
  if (PUTS.t <= 0 && to) PUTS.id = to
  if (to === PUTS.id) PUTS.t = PUTS.t < TAKEN ? Math.min(TAKEN, PUTS.t + dt / PUTS_S) : Math.max(TAKEN, PUTS.t - dt / PUTS_S)
  else { PUTS.t += dt / PUTS_S; if (PUTS.t >= 1) PUTS.t = 0 }
  return PUTS
}

const TILT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), SHELF_TILT)
const QA = new THREE.Quaternion(), QB = new THREE.Quaternion()
/** marks the group as what's in his arms (for probes looking at what he holds) */
const LOAD_TAG = { load: true }

/**
 * The bundle of drinks in his arms and the one going down its shelf, in the stock keeper's figure's group (his own frame), drawn as the
 * shelves' own (DrinkBottleLite): the bundle one batch (StaticBatch, a few draws), each drink a part of it, hidden as it goes in; the one
 * going down its shelf drawn on its own, till the shelf's own stands there.
 */
export const StockerLoad = memo(function StockerLoad() {
  const [sig, setSig] = useState(L.sig)
  const frame = useRef<THREE.Group>(null)
  const block = useRef<THREE.Group>(null)
  const parts = useRef<BatchParts | null>(null)
  const goers = useRef(new Map<string, THREE.Group>())
  const shownId = useRef<string | null>(null)
  useFrame(() => {
    if (L.sig !== sig) setSig(L.sig)
    const f = frame.current, b = block.current
    if (!f || !b) return
    if (f.scale.x !== L.scale) f.scale.setScalar(L.scale)
    b.visible = inArms() && L.sig === sig
    b.position.z = L.push
    const api = parts.current
    if (api && b.visible) for (let i = 0; i < L.state.length && i < PART.length; i++) api.show(PART[i], L.state[i] !== 1)
    // (the one going down its shelf: from the back of its place to where it stands, tipped back as the shelf is)
    const id = L.going >= 0 && L.stage === 1 ? L.ids[L.going] : null
    const o = id ? goers.current.get(id) : undefined
    if (shownId.current !== id) {
      if (shownId.current) { const was = goers.current.get(shownId.current); if (was) was.visible = false }
      // (not drawn yet (a new trip's drinks a frame from being made): tried again next frame)
      shownId.current = id && !o ? null : id
    }
    if (!o || !L.frame) return
    o.visible = true
    f.updateWorldMatrix(true, false)
    if (L.turned !== L.going) {
      // (its turn on the shelf, in the bundle's frame: the fridge's own, tipped back with the shelf)
      L.turned = L.going
      L.frame.getWorldQuaternion(QA)
      f.getWorldQuaternion(QB)
      L.turn.copy(QB.invert().multiply(QA).multiply(TILT))
    }
    const z = L.zFrom + (L.zTo - L.zFrom) * L.k
    L.frame.localToWorld(V.set(L.x, L.y + riseAt(z), z))
    f.worldToLocal(V)
    o.position.copy(V)
    o.quaternion.copy(L.turn)
  })
  const kinds = [...new Set(sig ? (sig.split(',') as DrinkId[]) : [])]
  const ids = sig ? (sig.split(',') as DrinkId[]) : []
  return (
    <group ref={frame} position={[0, FOOT_Y, BACK_Z]} scale={L.scale} userData={LOAD_TAG}>
      <group ref={block} visible={false}>
        {ids.length > 0 && L.at.length === ids.length && (
          <StaticBatch key={sig} parts={parts}>
            {ids.map((id, i) => (
              <group key={i} position={L.at[i]} userData={{ batchPart: PART[i] }}><DrinkBottleLite id={id} /></group>
            ))}
          </StaticBatch>
        )}
      </group>
      {kinds.map((id) => (
        <group key={id} visible={false} ref={(o) => { if (o) goers.current.set(id, o); else goers.current.delete(id) }}>
          <DrinkBottleLite id={id} />
        </group>
      ))}
    </group>
  )
})
