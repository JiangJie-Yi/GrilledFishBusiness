// (item 1555, the owner's 「在開發模式下會看的到地板格子，為方便人多時去計算，會有人多交疊的狀況，因地方狹窄彼此過去時會有擠壓身形讓彼此過的感覺。」)
// Everyone drawn (bar's FIGURES: the staff, the customers, those on the bench, the takeaways), once a frame in the bar's frame: counted on the floor's
// grid (game/guests/floorGrid: the cells one body wide, square to the first counter), and every two going by each other near enough found
// (game/guests/squeezePast: how near across, how much room there is there (the shop's, SQUEEZE_ROOM), how fast, how many more are about from the grid);
// each one's squeeze played out (squeezeStep) and put on whoever moves them (scene/people/passPose's PASS_POSES), for their figure to draw. A tray
// held up is the shop's to lift with it (GuestBar3D's servers: passUp). Nothing made each frame but for someone new.
// The developer mode's grid (editor/FloorGrid) reads the count (FLOOR_TALLY).

import { memo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FIGURES, type Counter } from '@/shops/grill/bar'
import { tick } from '@/scene/kit/speed'
import { GOING_S, WALK_MOST } from '@/game/guests/stepAside'
import { crowdNear, newTally, tallyAdd, tallyClear } from '@/game/guests/floorGrid'
import { angleTo, CLOSE, crowdHead, meetOf, newSqueezing, passOut, sackWaits, sideOf, sideOnTurn, squeezeStep, squeezeWant, SQUEEZE, type Squeezing } from '@/game/guests/squeezePast'
import { loaded, newPassPose, PASS_POSES, type PassPose } from '@/scene/people/passPose'
import { roomTo, type HeadRoom } from '@/game/staff/headOn'

/** the room there is about the shop, as the staff's passing each other has it (GuestBar3D's headRoom: the kitchen's free floor, the first counter's
 * aisle), told by the shop as it's drawn; none told, open floor everywhere */
export const SQUEEZE_ROOM: { head: HeadRoom | null } = { head: null }
/** how far either way across a way the room's looked for (the bar's units: more than this, it's wide) */
const NEED = 0.8
/** how much room there is across the way two go by each other where they meet (the bar's frame: at x, z, across nx, nz, a length of one), for their
 * middles, wall to wall: in the kitchen its free floor either way, in the first counter's aisle from its wall's pieces to its stools; else Infinity */
function widthAt(h: HeadRoom, x: number, z: number, nx: number, nz: number) {
  if (h.inKitchen(x, z)) return roomTo(h, x, z, nx, nz, NEED) + roomTo(h, x, z, -nx, -nz, NEED)
  return h.aisleRoom(x, z, nx, nz) + h.aisleRoom(x, z, -nx, -nz)
}
/** this frame's count on the floor's grid (the first counter's frame: its middle, along, lay), for the developer mode's grid; `frame` counts up as
 * it's counted again */
export const FLOOR_TALLY = { t: newTally(), frame: 0, ox: 0, oz: 0, ax: 1, az: 0, lx: 0, lz: 1 }
/** how far up a tray's held squeezing past (their own frame, at all of it): GuestBar3D's servers lift it so, their hands under it. Item 1691: up to
 * their shoulders (held at 0.4 in their frame, the shoulders 0.5 to 0.55), as a server carries one through a crowd; it was 0.08, a little */
export const TRAY_PASS_UP = 0.13
/** a server's (whoever moves them) tray up as they squeeze past, 0..1 */
export const passUp = (o: THREE.Object3D | null | undefined) => (o ? PASS_POSES.get(o)?.up ?? 0 : 0)
/** how far whoever moves them turns them as they squeeze past (radians, + to their left): only one with something held their figure doesn't turn
 * (a server's tray, what's on it laid by the shop), the tray and all */
export const passTurn = (o: THREE.Object3D | null | undefined) => { const p = o ? PASS_POSES.get(o) : undefined; return p?.held ? p.turn : 0 }
/** (item 1687) one asked to squeeze past someone not found here (roasting/hearthGuard: one of the staff stood aside for the owner by the bar's first
 * gate, he not among FIGURES): how much (0..1), where the other is and the way they're going by (the world's, a length of one), and when
 * (performance.now's ms). Kept by the asker, let go of as it's done; one older than ASK_FRESH not heeded */
export type PassAsk = { k: number; x: number; z: number; ux: number; uz: number; at: number }
export const PASS_ASKS = new Map<THREE.Object3D, PassAsk>()
const ASK_FRESH = 150

/** going slower than this (a second) they're stood; further apart than this, two aren't looked at; more of a step up or down between them, not
 * on the same floor; the floor's height here (from the street's earth to the kitchen's dais, and a stool's step) */
const STOOD = 0.12, FAR = 2.2, LEVEL = 0.6, FLOOR_LO = -1, FLOOR_HI = 1
/** the most about at once (more aren't looked at) */
const MOST = 96

type Mover = { o: THREE.Object3D; pose: PassPose; sq: Squeezing; x: number; y: number; z: number; vx: number; vz: number; fx: number; fz: number
  /** the frame they were last seen in; stood; the most any pair wants of them this frame, its turn and side, and who with (for the probes) */
  f: number; stood: boolean; want: number; turn: number; side: number; with: Mover | null }
const MOVERS = new Map<THREE.Object3D, Mover>()
const LIST: Mover[] = []
let n = 0, frameNo = 0, step = 0
let root: THREE.Object3D | null = null
const INV = new THREE.Matrix4(), V = new THREE.Vector3(), D = new THREE.Vector3()
const MEET = { along: 0, across: 0, rel: 0 }

/** whether it's drawn: it and all that hold it shown, up to the scene */
function shown(o: THREE.Object3D) {
  let q: THREE.Object3D | null = o
  for (; q; q = q.parent) { if (!q.visible) return false; if (!q.parent) return q === root }
  return false
}
/** one of everyone drawn, this frame: where they are in the bar's frame, how they're going, which way they face */
function collect(_role: unknown, o: THREE.Object3D) {
  if (n >= MOST || !shown(o)) return
  o.getWorldPosition(V).applyMatrix4(INV)
  let m = MOVERS.get(o)
  if (!m) {
    const pose = newPassPose()
    PASS_POSES.set(o, pose)
    MOVERS.set(o, (m = { o, pose, sq: newSqueezing(), x: V.x, y: V.y, z: V.z, vx: 0, vz: 0, fx: 0, fz: 1, f: frameNo, stood: true, want: 0, turn: 0, side: 1, with: null }))
  }
  if (step > 0) {
    if (m.f === frameNo - 1) {
      const vx = (V.x - m.x) / step, vz = (V.z - m.z) / step
      if (vx * vx + vz * vz > WALK_MOST * WALK_MOST) m.vx = m.vz = 0
      else { const k = Math.min(1, step / GOING_S); m.vx += (vx - m.vx) * k; m.vz += (vz - m.vz) * k }
    } else {
      // (seen again after a while unseen (a figure hidden and shown again: the owner out serving, a helper): from nothing, not from where its
      // squeeze was left as it went)
      m.vx = m.vz = 0
      unsqueeze(m)
    }
    m.f = frameNo
  }
  m.x = V.x; m.y = V.y; m.z = V.z
  // (the way they face: their group's own, not as they're turned squeezing past (their figure's frame, below it))
  const e = o.matrixWorld.elements
  D.set(e[8], e[9], e[10]).transformDirection(INV)
  const fl = Math.hypot(D.x, D.z)
  if (fl > 1e-6) { m.fx = D.x / fl; m.fz = D.z / fl }
  m.stood = m.vx * m.vx + m.vz * m.vz < STOOD * STOOD
  m.want = 0
  m.with = null
  LIST[n++] = m
}
/** a squeeze let go of at once (nothing of it on their figure) */
function unsqueeze(m: Mover) {
  const s = m.sq, p = m.pose
  s.phase = 0; s.t = 0; s.k = 0; s.from = 0; s.amt = 0
  s.lk = 0; s.nodAt = -1
  p.k = p.turn = p.lean = p.hold = p.breath = p.tuck = p.up = p.look = p.nod = 0
}

// (item 374: drawn again only as its own props change)
export const PassSqueeze = memo(function PassSqueeze({ counters }: { counters: Counter[] }) {
  const g = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    const frame = g.current?.parent, c0 = counters[0]
    if (!frame || !c0) return
    step = tick(delta)
    if (step > 0) frameNo++
    root = frame
    while (root.parent) root = root.parent
    frame.updateWorldMatrix(true, false)
    INV.copy(frame.matrixWorld).invert()
    n = 0
    FIGURES.forEach(collect)
    // (the count on the floor's grid: everyone on the shop's floor, sat or stood)
    const T = FLOOR_TALLY, t = T.t
    T.ox = c0.at.x; T.oz = c0.at.z; T.ax = c0.along.x; T.az = c0.along.z; T.lx = c0.lay.x; T.lz = c0.lay.z
    tallyClear(t)
    for (let i = 0; i < n; i++) {
      const m = LIST[i]
      if (m.y < FLOOR_LO || m.y > FLOOR_HI) continue
      const dx = m.x - T.ox, dz = m.z - T.oz
      tallyAdd(t, dx * T.ax + dz * T.az, dx * T.lx + dz * T.lz)
    }
    T.frame++
    // (item 1827: how close anyone else is to each one, on their way by behind the stools, setting a dish down, stood side by side, and which way from
    // their head: what they act out keeps off them (scene/people/moodPose's act); the game stood still too,
    // their feelings go on)
    for (let i = 0; i < n; i++) {
      const a = LIST[i], p = a.pose
      p.behind = p.beside = p.before = 0
      for (let j = 0; j < n; j++) {
        const b = LIST[j], dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz
        if (j !== i && q < CLOSE.from * CLOSE.from && Math.abs(b.y - a.y) <= LEVEL) crowdHead(p, Math.sqrt(q), angleTo(a.fx, a.fz, dx, dz) - p.yaw)
      }
    }
    if (!(step > 0)) return
    const now = performance.now()
    // (every two near enough, going by each other: how much each of them squeezes, and for the one wanting it most, which way and how far each turns)
    const head = SQUEEZE_ROOM.head
    for (let i = 0; i < n; i++) {
      const a = LIST[i]
      if (a.pose.sat) continue
      for (let j = i + 1; j < n; j++) {
        const b = LIST[j]
        if (b.pose.sat || Math.abs(a.y - b.y) > LEVEL) continue
        const px = b.x - a.x, pz = b.z - a.z
        if (px * px + pz * pz > FAR * FAR) continue
        if (loaded(a.pose, now)) inWay(a, b, px, pz, now)
        if (loaded(b.pose, now)) inWay(b, a, -px, -pz, now)
        // (both stood: no one going by anyone; one with a sack still waits for who's stood before them: forgotten as they stopped, they went on at them, and stopped, and went on)
        if (a.stood && b.stood) continue
        const vx = b.vx - a.vx, vz = b.vz - a.vz
        meetOf(px, pz, vx, vz, MEET)
        if (MEET.rel <= SQUEEZE.slow || MEET.along > MEET.rel * (SQUEEZE.lead + SQUEEZE.early) || MEET.along < -SQUEEZE.after) continue
        const ux = vx / MEET.rel, uz = vz / MEET.rel, tm = Math.max(0, MEET.along / MEET.rel)
        // (where they'll meet, and how much room there's across their way there; how many more are about it)
        const mx = (a.x + b.x) / 2 + (a.vx + b.vx) / 2 * tm, mz = (a.z + b.z) / 2 + (a.vz + b.vz) / 2 * tm
        const room = head ? widthAt(head, mx, mz, -uz, ux) : Infinity
        const dx = mx - T.ox, dz = mz - T.oz
        const others = Math.max(0, crowdNear(t, dx * T.ax + dz * T.az, dx * T.lx + dz * T.lz) - 2)
        // (each one's own: one not squeezing yet doesn't begin as the other's all but by them, or by already)
        const aOn = a.sq.phase > 0, bOn = b.sq.phase > 0
        const wa = squeezeWant(MEET.along, MEET.across, MEET.rel, room, others, a.stood || b.stood, aOn)
        const wb = aOn === bOn ? wa : squeezeWant(MEET.along, MEET.across, MEET.rel, room, others, a.stood || b.stood, bOn)
        if (wa <= 0 && wb <= 0) continue
        // (the side each will pass the other on: where the other's going to be from them as they're abreast, as they're going now)
        const sx = px + vx * tm, sz = pz + vz * tm
        if (wa > a.want) { a.want = wa; a.with = b; a.turn = sideOnTurn(a.fx, a.fz, ux, uz, px, pz, a.stood, loaded(a.pose, now)); a.side = sideOf(a.fx, a.fz, sx, sz) }
        if (wb > b.want) { b.want = wb; b.with = a; b.turn = sideOnTurn(b.fx, b.fz, -ux, -uz, -px, -pz, b.stood, loaded(b.pose, now)); b.side = sideOf(b.fx, b.fz, -sx, -sz) }
      }
    }
    for (let i = 0; i < n; i++) {
      const m = LIST[i]
      // (item 1691: where the one they're going by is from the way they face, for the head to follow them; once they're by, where they were last)
      const w = m.with
      if (w) m.sq.look = angleTo(m.fx, m.fz, w.x - m.x, w.z - m.z)
      // (item 1687: one asked to by whoever stood them aside, as much as they're asked if that's more: side on to the way the other's going by)
      const ask = PASS_ASKS.size ? PASS_ASKS.get(m.o) : undefined
      if (ask && ask.k > m.want && now - ask.at < ASK_FRESH) asked(m, ask)
      squeezeStep(m.sq, m.pose.sat ? 0 : m.want, m.turn, m.side, step, loaded(m.pose, now))
      passOut(m.sq, m.pose)
    }
    // (those gone from the scene let go of, now and then)
    if (frameNo % 120 === 0) { MOVERS.forEach(forget); PASS_ASKS.forEach(forgetAsk) }
  })
  return <group ref={g} name="pass-squeeze" />
})
/** (item 2021) one with a sack in their arms, and whoever's (px, pz) from them: in the way of it or not */
function inWay(m: Mover, o: Mover, px: number, pz: number, now: number) {
  const d = Math.hypot(px, pz)
  if (!(d > 1e-6) || !sackWaits(px * m.fx + pz * m.fz, Math.abs(px * m.fz - pz * m.fx), -(o.vx * px + o.vz * pz) / d)) return
  m.pose.blocked = now
  // (stood for them with it round on the far side already, however slowly they come: the owner by the till went through it as it was held out at him)
  if (m.want >= 1) return
  m.want = 1; m.with = o
  // (away from the side of their own way the other's on: of the line between the two, which side was the last digit's, and half the time it swung round into them)
  m.turn = sideOnTurn(m.fx, m.fz, -m.fx, -m.fz, px, pz, m.stood, true); m.side = sideOf(m.fx, m.fz, px, pz)
}
/** (item 1687) one squeezing past someone as they're asked to (PASS_ASKS): where the other is from them and the way they go by, in the bar's frame */
function asked(m: Mover, ask: PassAsk) {
  V.set(ask.x, 0, ask.z).applyMatrix4(INV)
  D.set(ask.ux, 0, ask.uz).transformDirection(INV)
  const ul = Math.hypot(D.x, D.z)
  if (!(ul > 1e-6)) return
  const ux = D.x / ul, uz = D.z / ul, px = V.x - m.x, pz = V.z - m.z, along = px * ux + pz * uz
  m.want = ask.k
  m.turn = sideOnTurn(m.fx, m.fz, ux, uz, px, pz, m.stood, loaded(m.pose, performance.now()))
  // (the side they'll pass on: where the other is from them as they're abreast)
  m.side = sideOf(m.fx, m.fz, px - ux * along, pz - uz * along)
  m.sq.look = angleTo(m.fx, m.fz, px, pz)
}
function forget(m: Mover, o: THREE.Object3D) {
  if (m.f < frameNo - 60 && !FIGURES.has(o)) { MOVERS.delete(o); PASS_POSES.delete(o) }
}
function forgetAsk(a: PassAsk, o: THREE.Object3D) { if (performance.now() - a.at > 1000) PASS_ASKS.delete(o) }

if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __pass: { MOVERS, FLOOR_TALLY, SQUEEZE_ROOM } })
