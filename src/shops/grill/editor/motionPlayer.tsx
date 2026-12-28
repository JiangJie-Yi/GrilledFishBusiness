// (item 1828) The motion editor's half inside the character viewer's canvas: what's being played on its stage, and the points to take hold of the
// figure by. The timeline (MotionEditor) and these two share PLAY; the figure reads PLAY.acting as it's posed (BossModel's and StaffFigure's
// `acting`).
import { useMemo, useRef, useSyncExternalStore } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { MotionId } from '@/data/motions'
import { addClip, addMotion, clearMix, CLIPS, weightAt, type Mix } from '@/game/guests/motion'
import { PLAIN, strengthOf } from '@/data/moodActs'
import { actAt, isTouch, sized, stillActing, tidyTrack, trackAt, type Channel, type Motion, type TrackId } from '@/game/staff/acting'
import { TO_SELF } from '@/game/staff/player'
import type { CrewMotionId } from '@/game/staff/crewMotions'
import { drawnCentre } from '@/shops/grill/staff/Boss'
import { unbent } from '@/shops/grill/staff/doorRun'
import { CREW_RIG, type Hold, type Rig } from './motionRigs'
import { CLIP_HANDS, handsOnStage } from './motionStage'

/** what's on the stage: whether the editor's open, whose motions, the motion, how far on (0..1; past 1 the rest before it's played again), going or stopped, how fast; played round and round, or the
 * once (`again`) */
export const PLAY = { on: false, rig: CREW_RIG, id: CREW_RIG.first, t: 0, going: true, rate: 1, again: true, acting: stillActing(), head: null as HTMLElement | null }
/** the last of each's looked at: come back to, that's the one it's on */
const LAST: Record<Rig['key'], string | null> = { crew: null, guest: null }
const subs = new Set<() => void>()
const onPlay = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/** another's put on the stage, from its beginning */
export function playMotion(rig: Rig, id = LAST[rig.key] ?? rig.first) {
  PLAY.rig = rig; PLAY.id = LAST[rig.key] = id; PLAY.t = 0; PLAY.going = true
  subs.forEach((f) => f())
}
/** which of `rig`'s motions it's on */
export const usePlayed = (rig: Rig) => useSyncExternalStore(onPlay, () => (PLAY.rig === rig ? PLAY.id : LAST[rig.key] ?? rig.first))
/** and whether it's going */
export const useGoing = () => useSyncExternalStore(onPlay, () => PLAY.going)
/** (item 2026) a frame on, or back: stopped there (30 to a second) */
export function playFrame(d: 1 | -1) {
  const m = PLAY.rig.of(PLAY.id), n = Math.max(1, Math.round(m.s * 30)), i = Math.round(Math.min(PLAY.t, 1) * n) + d
  PLAY.going = false
  PLAY.t = m.loop ? ((i + n) % n) / n : Math.min(1, Math.max(0, i / n))
  subs.forEach((f) => f())
}
/** a motion as big as it's to be played, its keys where they are in the editor */
const SIZED = new WeakMap<Motion, Motion>()
const playedBig = (m: Motion, id: string) => { let s = SIZED.get(m); if (!s) SIZED.set(m, (s = sized(m, !TO_SELF.has(id)))); return s }
/** (dev, for the checks: where on the page the points of hold are drawn) */
const HOLDS_AT: Record<string, [number, number]> = {}
if (import.meta.env.DEV) (globalThis as { __motion?: unknown }).__motion = { PLAY, HOLDS_AT }
/** a motion that isn't a round: how long it rests, of its own length, before it's played again */
export const REST = 0.35
/** for one of the staff on the stage: the acting to lay over them, null with the editor shut (or on the customers') */
export const playedActing = () => (PLAY.on && PLAY.rig.key === 'crew' ? PLAY.acting : null)
/** (the owner's as he does it: not bent to a door) */
export const playedByHim = () => { const a = playedActing(); return a && unbent(PLAY.id as CrewMotionId, a) }
/** for a customer on it: what they're doing taken over by the action in the editor, at the moment it's at */
export const playedMix = (mix: Mix) => {
  if (!PLAY.on || PLAY.rig.key !== 'guest') return
  const id = PLAY.id as MotionId, k = Math.min(PLAY.t, 1)
  addClip(clearMix(mix), id, k, weightAt(CLIPS[id], k))
  const hands = CLIP_HANDS[id]
  if (hands) addMotion(mix, hands, k, 1)
}

/** (the changes made: each motion as it was and as it became, for undoing; `lot`: with others, all of one go) */
type Step = { rig: Rig; id: string; was: Motion | null; now: Motion | null; lot?: number }
export const HISTORY = { done: [] as Step[], undone: [] as Step[] }
/** a change finished with (a key let go of, a figure's hand): kept, and put down to be undone */
export function keepChange(rig: Rig, id: string, was: Motion | null, now: Motion | null, lot?: number) {
  HISTORY.done.push({ rig, id, was, now, lot })
  if (HISTORY.done.length > 200) HISTORY.done.shift()
  HISTORY.undone.length = 0
  rig.set(id, now)
}
export function stepBack(on: boolean) {
  const from = on ? HISTORY.undone : HISTORY.done
  let s = from.pop()
  while (s) {
    ;(on ? HISTORY.done : HISTORY.undone).push(s)
    if (s.rig === PLAY.rig && s.lot === undefined && PLAY.id !== s.id) playMotion(s.rig, s.id)
    s.rig.set(s.id, on ? s.now : s.was)
    s = s.lot !== undefined && from[from.length - 1]?.lot === s.lot ? from.pop() : undefined
  }
}
let LOT = 0
/** (item 2026) everything of theirs that's been changed put back to the shop's own, in one go (and undone in one) */
export function resetAll(rigs: readonly Rig[]) {
  const lot = ++LOT
  for (const rig of rigs) for (const g of rig.groups) for (const { id } of g.motions) if (rig.changed(id)) keepChange(rig, id, rig.of(id), null, lot)
}
export const anyChanged = (rigs: readonly Rig[]) => rigs.some((rig) => rig.groups.some((g) => g.motions.some((m) => rig.changed(m.id))))

/** keys this near each other in time are the one key */
export const NEAR = 0.02
/** how far a track goes: a joint's reach; how far a hand's on something, how far that's drawn: none of it to all of it */
export const reachOf = (reach: Record<Channel, number>, c: TrackId) => (isTouch(c) ? 1 : reach[c])
/** the motion with `c` at `v` at `t`: the key there changed, or a new one put in */
export function withKey(m: Motion, c: TrackId, t: number, v: number, reach: Record<Channel, number>): Motion {
  const keys = [...(m.tracks[c] ?? [])], i = keys.findIndex((k) => Math.abs(k.t - t) < NEAR)
  if (i >= 0) keys[i] = { ...keys[i], v }
  else {
    // (a channel's first key away from the ends: nothing at the ends, so it comes and goes)
    if (!keys.length && !m.loop) { if (t > NEAR) keys.push({ t: 0, v: 0 }); if (t < 1 - NEAR) keys.push({ t: 1, v: 0 }) }
    keys.push({ t, v })
  }
  return { ...m, tracks: { ...m.tracks, [c]: tidyTrack(c, keys, reach) } }
}

/** the motion's clock, run as the stage is drawn, before the figure's posed; the timeline's playhead moved with it */
export function MotionClock() {
  // (first of all in a frame: a door on the stage, then the figure at it, go by it (./doorOnStand))
  useFrame((_, dt) => {
    if (!PLAY.on) return
    const m = PLAY.rig.of(PLAY.id)
    if (PLAY.going) {
      PLAY.t += (Math.min(dt, 0.1) * PLAY.rate) / m.s
      if (PLAY.t >= 1 && !PLAY.again) { PLAY.t = m.loop ? 0 : 1; PLAY.going = false; subs.forEach((f) => f()) }
      else if (m.loop) PLAY.t -= Math.floor(PLAY.t)
      else if (PLAY.t > 1 + REST) PLAY.t = 0
    }
    if (PLAY.rig.key === 'crew') { const t = Math.min(PLAY.t, m.loop ? PLAY.t : 1); handsOnStage(PLAY.id, t, actAt(playedBig(m, PLAY.id), t, PLAY.acting), m.touch) }
    if (PLAY.head) PLAY.head.style.left = `${Math.min(1, PLAY.t) * 100}%`
  }, -2)
  return null
}

/** the points' colours: his body's, his right hand's, his left's (the timeline's groups the same) */
export const HOLD_C: Record<Hold, string> = { body: '#e8e2d8', head: '#a6d86a', right: '#f2a83e', left: '#54d3e2' }
const HOLDS: readonly Hold[] = ['body', 'right', 'left', 'head']
const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), RIGHT = new THREE.Vector3(), UP = new THREE.Vector3(), OUT = new THREE.Vector3()

/**
 * The points on the figure to take hold of it by, seen through it: a hand moved about, the body leant (sideways, forward) or pressed down and
 * drawn up (a customer's turned and lifted), the head nodded and turned. Moved, the motion's stopped where it is, and what's moved gets a key there.
 */
export function PoseHolds({ root }: { root: React.RefObject<THREE.Object3D | null> }) {
  const dots = useRef<(THREE.Mesh | null)[]>([])
  const parts = useRef<{ of: THREE.Object3D; right: THREE.Object3D; left: THREE.Object3D; head: THREE.Object3D | undefined; cr: THREE.Vector3; cl: THREE.Vector3; ch: THREE.Vector3 } | null>(null)
  const { camera, size, gl } = useThree()
  const controls = useThree((t) => t.controls) as unknown as { enabled: boolean } | null
  const mats = useMemo(() => HOLDS.map((h) => new THREE.MeshBasicMaterial({ color: HOLD_C[h], transparent: true, opacity: 0.85, depthTest: false, toneMapped: false })), [])
  const held = useRef(false)
  const partsOf = (g: THREE.Object3D) => {
    if (parts.current?.of === g.children[0]) return parts.current
    // (their own right hand's the one to their -x, whichever the figure's made calling it: motionRigs' Hold)
    const right = g.getObjectByName('handL') ?? g.getObjectByName('BossHandL'), left = g.getObjectByName('handR') ?? g.getObjectByName('BossHandR')
    if (!right || !left) return null
    const head = g.getObjectByName('head') ?? g.getObjectByName('BossHeadBone')
    return (parts.current = { of: g.children[0], right, left, head, cr: drawnCentre(g, right), cl: drawnCentre(g, left), ch: head ? drawnCentre(g, head) : new THREE.Vector3() })
  }
  useFrame(() => {
    const g = root.current, p = g && PLAY.on ? partsOf(g) : null
    dots.current.forEach((d, i) => {
      if (!d) return
      const h = HOLDS[i], o = h === 'head' ? p?.head : h === 'right' ? p?.right : h === 'left' ? p?.left : g
      d.visible = !!p && !!o && !PLAY.rig.fixed(PLAY.id, h)
      if (!p || !g || !o) return
      if (h === 'body') g.localToWorld(d.position.set(0, 0, 0)).setY(PLAY.rig.key === 'guest' ? 0.62 : 1.02)
      else o.localToWorld(d.position.copy(h === 'right' ? p.cr : h === 'left' ? p.cl : p.ch))
      if (import.meta.env.DEV) {
        const r = gl.domElement.getBoundingClientRect()
        P1.copy(d.position).project(camera)
        HOLDS_AT[h] = [r.left + ((P1.x + 1) / 2) * r.width, r.top + ((1 - P1.y) / 2) * r.height]
      }
    })
  }, 0)
  const take = (h: Hold) => (e: ThreeEvent<PointerEvent>) => {
    const g = root.current, p = g && partsOf(g)
    if (!p || !g) return
    e.stopPropagation()
    const x0 = e.nativeEvent.clientX, y0 = e.nativeEvent.clientY, { rig, id } = PLAY, was0 = rig.of(id), kept = rig.changed(id) ? was0 : null, guest = rig.key === 'guest'
    if (PLAY.t > 1) PLAY.t = 1
    PLAY.going = false
    held.current = true
    if (controls) controls.enabled = false
    const t = PLAY.t, at = (c: Channel) => trackAt(was0.tracks[c] ?? [], t, was0.loop)
    // (item 2026: made smaller or bigger than its keys, they're changed by as much more or less: what's taken hold of stays under the pointer)
    const big = Math.max(0.25, strengthOf(was0.amp ?? PLAIN))
    const hand = h === 'right' ? p.right : p.left, frame = h === 'right' || h === 'left' ? hand.parent! : g
    // (out to their side: the staff's right hand's on their +x, a customer's on their -x)
    const out = Math.sign(hand.position.x) || 1
    const from = dots.current[HOLDS.indexOf(h)]!.position.clone()
    const cam = camera as THREE.PerspectiveCamera
    const perPx = (2 * from.distanceTo(cam.position) * Math.tan((cam.fov * Math.PI) / 360)) / size.height
    cam.matrixWorld.extractBasis(RIGHT, UP, OUT)
    const right = RIGHT.clone(), up = UP.clone()
    let now = was0
    const move = (m: PointerEvent) => {
      // (how far it's been moved, across the view, in the figure's own frame)
      P1.copy(from).addScaledVector(right, (m.clientX - x0) * perPx).addScaledVector(up, -(m.clientY - y0) * perPx)
      frame.updateWorldMatrix(true, false)
      const d = frame.worldToLocal(P1).sub(frame.worldToLocal(P0.copy(from)))
      const to: [Channel, number][] = h === 'head' ? (guest ? [['twist', at('twist') + d.x * 2.4], ['bend', at('bend') - d.y * 2.4]] : [['ht', at('ht') + d.x * 2.4], ['hn', at('hn') - d.y * 2.4]])
        : h === 'body' ? (guest ? [['turn', at('turn') + d.x * 2.2], ['nod', at('nod') + d.z * 1.7], ['up', at('up') + d.y * 0.6]] : !rig.shows(id, 'nod') ? [['twist', at('twist') + d.x * 2.2], ['bend', at('bend') + d.z * 1.7 - d.y * 0.8]] : [['sway', at('sway') + d.x * 1.7], ['nod', at('nod') + d.z * 1.7], ['squash', at('squash') - d.y * 1.2]])
          : (([x, y, z]: readonly Channel[]) => [[x, at(x) + out * d.x], [y, at(y) + d.y], [z, at(z) + d.z]] as [Channel, number][])(rig.hands[h] === 'r' ? ['rx', 'ry', 'rz'] : ['lx', 'ly', 'lz'])
      now = was0
      for (const [c, v] of to) if (Math.abs(v - at(c)) > rig.reach[c] * 0.02) now = withKey(now, c, t, at(c) + (v - at(c)) / big, rig.reach)
      rig.set(id, now, false)
    }
    const drop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', drop)
      held.current = false
      gl.domElement.style.cursor = ''
      if (controls) controls.enabled = true
      if (now !== was0) keepChange(rig, id, kept, now)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', drop)
  }
  return (
    <>
      {HOLDS.map((h, i) => (
        <mesh key={h} ref={(m) => { dots.current[i] = m }} material={mats[i]} renderOrder={50} visible={false} onPointerDown={take(h)}
          onPointerOver={(e) => { e.stopPropagation(); e.object.scale.setScalar(1.35); gl.domElement.style.cursor = 'move' }}
          onPointerOut={(e) => { e.object.scale.setScalar(1); if (!held.current) gl.domElement.style.cursor = '' }}>
          <sphereGeometry args={[0.055, 14, 10]} />
        </mesh>
      ))}
    </>
  )
}
