// (item 2026, the owner's 「一些細節動作可以加入到編輯器內，不會只有表情也含動作，這樣方便後續動作製作與調整」) The motion editor's stage, for the motions whose hands the shop has on something: where they'd be in each
// (over the board, up at a shelf, out to the till's tray, a cup at their lips), and the broom, the mop and the tray they have in them. Only here, to see a motion by: in the shop their hands are
// on the very thing, wherever it stands (StaffFigure's and FolkFigure's), and nothing here goes with a change that's kept.
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import type { Motion as Clip, MotionId } from '@/data/motions'
import { MOP_STROKE, SWEEP_STROKE } from '@/game/service/floorCare'
import type { Acting, Touch } from '@/game/staff/acting'
import type { CrewMotionId } from '@/game/staff/crewMotions'
import { PLAY } from './motionPlayer'

/** a hand at a time (a share of the motion's): how far from where it hangs, out to its side, up and forward */
type At = readonly [t: number, out: number, up: number, on: number]
type Hands = { r?: readonly At[]; l?: readonly At[] }
/** both over a board before them, going a little (a round and a half of it, the two by turns) */
const over = (up: number, on: number, move: number): Hands => ({
  r: [[0, -0.12, up, on], [0.25, -0.12, up + move, on + move * 0.6], [0.5, -0.12, up, on], [0.75, -0.12, up + move, on + move * 0.6], [1, -0.12, up, on]],
  l: [[0, -0.12, up + move, on], [0.25, -0.12, up, on], [0.5, -0.12, up + move, on], [0.75, -0.12, up, on], [1, -0.12, up + move, on]] })
const both = (keys: readonly At[]): Hands => ({ r: keys, l: keys })
/** out to a place before them by `from`, there till `to`, and back; the other at their side */
const outTo = (from: number, to: number, x: number, y: number, z: number): Hands => ({ r: [[0, 0, 0, 0], [from * 0.5, x * 0.5, y * 0.6 + 0.05, z * 0.5], [from, x, y, z], [to, x, y, z], [1, 0, 0, 0]] })
const HANDS: Partial<Record<CrewMotionId, Hands>> = {
  straighten: over(0.16, 0.26, 0.02), gather: { r: [[0, 0.04, 0.12, 0.26], [0.5, -0.16, 0.14, 0.28], [1, -0.1, 0.14, 0.24]], l: [[0, 0.04, 0.12, 0.26], [0.5, -0.16, 0.14, 0.28], [1, -0.1, 0.14, 0.24]] },
  press: both([[0, -0.14, 0.24, 0.24], [0.4, -0.16, 0.12, 0.3], [0.7, -0.16, 0.12, 0.3], [1, -0.14, 0.22, 0.24]]), stir: { r: [[0, -0.2, 0.2, 0.26], [0.25, -0.12, 0.2, 0.32], [0.5, -0.04, 0.2, 0.26], [0.75, -0.12, 0.2, 0.2], [1, -0.2, 0.2, 0.26]], l: [[0, -0.06, 0.12, 0.28], [1, -0.06, 0.12, 0.28]] },
  toss: both([[0, -0.1, 0.14, 0.26], [0.3, -0.1, 0.1, 0.24], [0.5, -0.1, 0.26, 0.3], [0.75, -0.1, 0.14, 0.26], [1, -0.1, 0.14, 0.26]]), grate: over(0.14, 0.24, 0.07), shape: over(0.24, 0.24, 0.03),
  scoop: { r: [[0, -0.12, 0.2, 0.24], [0.4, -0.14, 0.06, 0.32], [0.75, -0.1, 0.24, 0.26], [1, -0.12, 0.2, 0.24]], l: [[0, -0.1, 0.16, 0.26], [1, -0.1, 0.16, 0.26]] },
  pour: { r: [[0, -0.06, 0.16, 0.24], [0.4, -0.1, 0.32, 0.3], [0.7, -0.1, 0.32, 0.3], [1, -0.06, 0.16, 0.24]], l: [[0, -0.12, 0.12, 0.28], [1, -0.12, 0.12, 0.28]] }, splash: over(0.1, 0.3, 0.05),
  drain: both([[0, -0.08, 0.1, 0.3], [0.4, -0.08, 0.26, 0.28], [0.75, -0.08, 0.24, 0.3], [1, -0.08, 0.1, 0.28]]), heave: both([[0, -0.04, 0, 0.1], [0.43, -0.08, -0.12, 0.3], [0.8, -0.1, 0.16, 0.26], [1, -0.1, 0.16, 0.26]]),
  wipe: { r: [[0, 0.02, 0.1, 0.3], [0.5, -0.24, 0.1, 0.34], [1, 0.02, 0.1, 0.3]] }, wash: over(0.12, 0.28, 0.04),
  serve: outTo(0.5, 0.62, -0.16, 0.14, 0.4), clear: outTo(0.45, 0.56, -0.16, 0.12, 0.4), till: { r: [[0, -0.1, 0.16, 0.3], [0.2, -0.1, 0.12, 0.32], [0.3, -0.14, 0.17, 0.32], [0.5, -0.08, 0.12, 0.32], [0.8, -0.1, 0.16, 0.3], [1, 0, 0, 0]] },
  change: { r: [[0, -0.05, 0.05, 0.12], [0.22, -0.04, 0.02, 0.3], [0.42, -0.1, 0.2, 0.28], [0.68, -0.18, 0.2, 0.44], [0.78, -0.18, 0.2, 0.44], [1, -0.05, 0.05, 0.12]] },
  carry: both([[0, -0.1, 0.14, 0.27], [1, -0.1, 0.14, 0.27]]), sweep: over(0.14, 0.24, 0.02), mop: over(0.14, 0.24, 0.02),
  fromHigh: outTo(0.42, 0.55, -0.08, 0.6, 0.2), fromLow: both([[0, 0, 0, 0], [0.42, -0.1, -0.1, 0.32], [0.56, -0.1, -0.1, 0.32], [0.82, -0.1, 0.12, 0.26], [1, 0, 0, 0]]),
  setDown: both([[0, -0.1, 0.16, 0.26], [0.56, -0.08, -0.12, 0.32], [0.7, -0.06, -0.12, 0.32], [1, 0, 0, 0]]), shoveDoor: both([[0, -0.1, 0.16, 0.26], [1, -0.1, 0.16, 0.26]]), openLid: outTo(0.3, 0.68, -0.02, 0.24, 0.3),
  climb: { r: [[0, 0, 0, 0.05], [0.5, 0, 0.01, -0.05], [1, 0, 0, 0.05]], l: [[0, 0, 0.01, -0.05], [0.5, 0, 0, 0.05], [1, 0, 0.01, -0.05]] }, descend: { r: [[0, 0.02, 0.02, 0.04], [0.5, 0.02, 0.01, -0.04], [1, 0.02, 0.02, 0.04]], l: [[0, 0.02, 0.01, -0.04], [0.5, 0.02, 0.02, 0.04], [1, 0.02, 0.01, -0.04]] },
  call: { r: [[0, 0.02, 0.46, 0.08], [0.5, 0.02, 0.47, 0.08], [1, 0.02, 0.46, 0.08]] }, swipe: { r: [[0, -0.2, 0.2, 0.28], [0.3, -0.2, 0.23, 0.29], [0.36, -0.2, 0.19, 0.28], [0.7, -0.2, 0.23, 0.29], [0.76, -0.2, 0.19, 0.28], [1, -0.2, 0.2, 0.28]], l: [[0, -0.22, 0.17, 0.27], [1, -0.22, 0.17, 0.27]] },
  feed: { r: [[0, -0.14, -0.04, 0.3], [0.3, -0.18, -0.02, 0.32], [0.6, -0.1, -0.04, 0.3], [1, -0.14, -0.04, 0.3]], l: [[0, -0.04, 0.02, 0.16], [1, -0.04, 0.02, 0.16]] },
}
const add = (a: Acting, side: 'r' | 'l', keys: readonly At[] | undefined, t: number) => {
  if (!keys) return
  let i = 0
  while (i < keys.length - 1 && keys[i + 1][0] <= t) i++
  const from = keys[i], to = keys[Math.min(keys.length - 1, i + 1)], len = to[0] - from[0], u = len > 0 ? Math.min(1, Math.max(0, (t - from[0]) / len)) : 0, k = u * u * (3 - 2 * u)
  a[`${side}x`] += from[1] + (to[1] - from[1]) * k; a[`${side}y`] += from[2] + (to[2] - from[2]) * k; a[`${side}z`] += from[3] + (to[3] - from[3]) * k
}
/** their hands where the shop'd have them, `t` of the way through `id`, over the motion's own in `a`; and as far off what they're on as it's been set (`touch`), as they come out to it */
export function handsOnStage(id: string, t: number, a: Acting, touch?: Touch) {
  const h = HANDS[id as CrewMotionId]
  if (!h) return
  add(a, 'r', h.r, t); add(a, 'l', h.l, t)
  if (touch) { const k = Math.min(1, Math.max(0, a.rz) / 0.25); a.rx += touch[0] * k; a.ry += touch[1] * k; a.rz += touch[2] * k }
}

const R0 = [-0.31, 0.26, 0.05] as const, L0 = [0.31, 0.26, 0.05] as const
const clip = (keys: Clip['keys']): Clip => ({ ms: 1000, prio: 2, in: 0.04, out: 0.04, where: 'any', keys })
/** and a customer's, in theirs */
export const CLIP_HANDS: Partial<Record<MotionId, Clip>> = {
  shoes: clip([{ at: 0, right: R0 }, { at: 0.42, right: [-0.2, 0.14, 0.3] }, { at: 0.64, right: [-0.14, 0.16, 0.3] }, { at: 1, right: R0 }]),
  sitDown: clip([{ at: 0, right: R0, left: L0 }, { at: 0.12, right: [-0.18, 0.2, 0.28], left: [0.18, 0.2, 0.28] }, { at: 0.26, right: [-0.24, 0.2, 0.16], left: [0.24, 0.2, 0.16] }, { at: 0.5, right: R0, left: L0 }, { at: 1, right: R0, left: L0 }]),
  standUp: clip([{ at: 0, right: R0, left: L0 }, { at: 0.13, right: [-0.2, 0.32, 0.28], left: [0.2, 0.32, 0.28] }, { at: 0.32, right: R0, left: L0 }, { at: 0.48, right: R0, left: [0.34, 0.24, -0.06] }, { at: 0.72, right: R0, left: [0.3, 0.26, 0.1] }, { at: 1, right: R0, left: L0 }]),
  fridge: clip([{ at: 0, right: R0, left: L0 }, { at: 0.19, right: [-0.24, 0.52, 0.36], left: L0 }, { at: 0.47, right: [-0.42, 0.5, 0.2], left: L0 }, { at: 0.67, right: [-0.42, 0.5, 0.2], left: [0.06, 0.58, 0.44] }, { at: 0.8, right: [-0.36, 0.42, 0.16], left: [0.12, 0.5, 0.3] }, { at: 1, right: R0, left: [0.2, 0.42, 0.24] }]),
  pay: clip([{ at: 0, right: R0, left: L0 }, { at: 0.18, right: [-0.12, 0.42, 0.26], left: [0.08, 0.38, 0.26] }, { at: 0.46, right: [-0.12, 0.46, 0.46], left: [0.16, 0.34, 0.22] }, { at: 0.6, right: [-0.12, 0.46, 0.46], left: L0 }, { at: 1, right: R0, left: L0 }]),
  bite: clip([{ at: 0, right: [-0.14, 0.34, 0.36] }, { at: 0.26, right: [-0.12, 0.3, 0.42] }, { at: 0.5, right: [-0.06, 0.62, 0.36] }, { at: 0.56, right: [-0.06, 0.62, 0.36] }, { at: 0.82, right: [-0.14, 0.34, 0.36] }, { at: 1, right: [-0.14, 0.34, 0.36] }]),
  sip: clip([{ at: 0, right: [-0.14, 0.32, 0.34] }, { at: 0.2, right: [-0.05, 0.6, 0.36] }, { at: 0.72, right: [-0.05, 0.62, 0.35] }, { at: 0.9, right: [-0.14, 0.32, 0.34] }, { at: 1, right: [-0.14, 0.32, 0.34] }]),
}

/** the broom, the mop or the tray in the figure's hands as it sweeps, mops or walks with it (StaffFigure's jobs, told as the shop tells them), while that motion's the one that's on */
export function StageTools({ figure }: { figure: RefObject<THREE.Object3D | null> }) {
  useFrame(() => {
    const u = figure.current?.userData
    if (!u) return
    const id = PLAY.on && PLAY.rig.key === 'crew' ? PLAY.id : ''
    if (id === 'sweep' || u.broom) { u.broom = id === 'sweep' || undefined; u.sweep = u.broom ? PLAY.t * SWEEP_STROKE.period : undefined }
    if (id === 'mop' || u.mop) { u.mop = id === 'mop' || undefined; u.mopping = u.mop ? PLAY.t * MOP_STROKE.period : undefined }
    if (id === 'carry' || u.stageTray) { u.stageTray = id === 'carry' || undefined; u.carry = u.stageTray }
  })
  return null
}
