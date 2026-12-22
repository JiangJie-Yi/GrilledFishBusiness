// (item 1828) The motion editor's half inside the character viewer's canvas: what's being played on its stage, and the points to take hold of the
// figure by. The timeline (MotionEditor) and these two share PLAY; the figure reads PLAY.acting as it's posed (BossModel's and StaffFigure's
// `acting`).
import { useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { MotionId } from '@/data/motions'
import { addClip, clearMix, CLIPS, weightAt, type Mix } from '@/game/guests/motion'
import { actAt, stillActing, tidyTrack, trackAt, type Channel, type Motion } from '@/game/staff/acting'
import { drawnCentre } from '@/shops/grill/staff/Boss'
import { CREW_RIG, type Hold, type Rig } from './motionRigs'

/** what's on the stage: whether the editor's open, whose motions, the motion, how far on (0..1; past 1 the rest before it's played again), going or stopped, how fast */
export const PLAY = { on: false, rig: CREW_RIG, id: CREW_RIG.first, t: 0, going: true, rate: 1, acting: stillActing(), head: null as HTMLElement | null }
/** (dev, for the checks: where on the page the points of hold are drawn) */
const HOLDS_AT: Record<string, [number, number]> = {}
if (import.meta.env.DEV) (globalThis as { __motion?: unknown }).__motion = { PLAY, HOLDS_AT }
/** a motion that isn't a round: how long it rests, of its own length, before it's played again */
const REST = 0.35
/** for one of the staff on the stage: the acting to lay over them, null with the editor shut (or on the customers') */
export const playedActing = () => (PLAY.on && PLAY.rig.key === 'crew' ? PLAY.acting : null)
/** for a customer on it: what they're doing taken over by the action in the editor, at the moment it's at */
export const playedMix = (mix: Mix) => {
  if (!PLAY.on || PLAY.rig.key !== 'guest') return
  const id = PLAY.id as MotionId, k = Math.min(PLAY.t, 1)
  addClip(clearMix(mix), id, k, weightAt(CLIPS[id], k))
}

/** (the changes made: each motion as it was and as it became, for undoing) */
type Step = { rig: Rig; id: string; was: Motion | null; now: Motion | null }
export const HISTORY = { done: [] as Step[], undone: [] as Step[] }
/** a change finished with (a key let go of, a figure's hand): kept, and put down to be undone */
export function keepChange(rig: Rig, id: string, was: Motion | null, now: Motion | null) {
  HISTORY.done.push({ rig, id, was, now })
  if (HISTORY.done.length > 100) HISTORY.done.shift()
  HISTORY.undone.length = 0
  rig.set(id, now)
}
export function stepBack(on: boolean) {
  const s = (on ? HISTORY.undone : HISTORY.done).pop()
  if (!s) return
  ;(on ? HISTORY.done : HISTORY.undone).push(s)
  if (s.rig === PLAY.rig) PLAY.id = s.id
  s.rig.set(s.id, on ? s.now : s.was)
}

/** keys this near each other in time are the one key */
export const NEAR = 0.02
/** the motion with `c` at `v` at `t`: the key there changed, or a new one put in */
export function withKey(m: Motion, c: Channel, t: number, v: number, reach: Record<Channel, number>): Motion {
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
  useFrame((_, dt) => {
    if (!PLAY.on) return
    const m = PLAY.rig.of(PLAY.id)
    if (PLAY.going) {
      PLAY.t += (Math.min(dt, 0.1) * PLAY.rate) / m.s
      if (m.loop) PLAY.t -= Math.floor(PLAY.t)
      else if (PLAY.t > 1 + REST) PLAY.t = 0
    }
    if (PLAY.rig.key === 'crew') actAt(m, Math.min(PLAY.t, m.loop ? PLAY.t : 1), PLAY.acting)
    if (PLAY.head) PLAY.head.style.left = `${Math.min(1, PLAY.t) * 100}%`
  })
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
        : h === 'body' ? (guest ? [['turn', at('turn') + d.x * 2.2], ['nod', at('nod') + d.z * 1.7], ['up', at('up') + d.y * 0.6]] : [['sway', at('sway') + d.x * 1.7], ['nod', at('nod') + d.z * 1.7], ['squash', at('squash') - d.y * 1.2]])
          : (([x, y, z]: readonly Channel[]) => [[x, at(x) + out * d.x], [y, at(y) + d.y], [z, at(z) + d.z]] as [Channel, number][])(rig.hands[h] === 'r' ? ['rx', 'ry', 'rz'] : ['lx', 'ly', 'lz'])
      now = was0
      for (const [c, v] of to) if (Math.abs(v - at(c)) > rig.reach[c] * 0.02) now = withKey(now, c, t, v, rig.reach)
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
