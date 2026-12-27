// (item 2025, the owner's 「然後最重要的是前置作業」「感覺變得很優雅」) The owner at the hearth of an afternoon, getting it ready: his walking figure (./ownerWalker) stood, turned and bent as he is by now
// (game/staff/hearthRound, as far as kitchen/hearthStore has got with it), both his hands where that has them, and the tools in them in the very same frame (showHearth). GuestBar3D walks him
// there and home (its bossHearthTick).
import * as THREE from 'three'
import { hearthAt, newHearthNow, POUR, TIP, WORK } from '@/game/kitchen/hearthPrep'
import { PAIL } from '@/game/kitchen/hearthWork'
import { POLES, type PoleId, type ThingId } from '@/game/staff/hearthRound'
import type { V3 } from '@/game/staff/keyed'
import { pinHand, type Pin } from '@/scene/people/pinnedHand'
import { HEARTH, showHearth } from '@/shops/grill/kitchen/hearthStore'
import { hearthSound, type HearthSound } from '@/shops/grill/sounds/hearthSound'

const DIR = new THREE.Vector3(), INV = new THREE.Matrix4()
/** a place by the hearth (its frame: x along the table, z across it) and which way he's turned there, in `par`'s: into `at`, on its floor; the way he's turned, given back */
export function hearthPlace(par: THREE.Object3D, x: number, z: number, yaw: number, at: THREE.Vector3): number {
  const F = HEARTH.frame!
  F.updateWorldMatrix(true, false)
  par.updateWorldMatrix(true, false)
  par.worldToLocal(F.localToWorld(at.set(x, 0, z))).setY(0)
  DIR.set(Math.sin(yaw), 0, Math.cos(yaw)).transformDirection(F.matrixWorld).transformDirection(INV.copy(par.matrixWorld).invert())
  return Math.atan2(DIR.x, DIR.z)
}

/** how he's got down to it (./ownerWalker's StoopShape: his hips back over his heels as he bends) */
const BENT = { bend: 0, squat: 0, back: 0, nod: 0 }
/** his own right palm and his left, the world's; how long each has had hold (s) */
const RIGHT = new THREE.Vector3(), LEFT = new THREE.Vector3(), HAD = { right: 0, left: 0 }
/** as long as his figure takes to get a hand there (./ownerWalker's OWNER_HOLD_S, and a frame or two) */
const GRIPS_S = 0.36
type Bones = { right: THREE.Object3D | null; left: THREE.Object3D | null; of: THREE.Object3D | null }
const BONES: Bones = { right: null, left: null, of: null }
const pinOf = (side: 1 | -1, at: THREE.Vector3): Pin => ({ side, at, k: 1, palm: new THREE.Vector3() })
// (the figure's own -x hand is his right as he faces it: told as `holdL`)
const PIN_R = pinOf(-1, RIGHT), PIN_L = pinOf(1, LEFT)

// ---- what of it's heard
const NOW = newHearthNow(), HEARD = { of: null as object | null, i: -1, stroke: -1, hits: 0, drops: 0, snips: 0, fall: null as string | null, pipe: false, sack: false, poles: { shovel: false, block: false, rake: false, wiper: false } as Record<PoleId, boolean> }
const EAR = new THREE.Vector3(), IN_PAIL: V3 = [PAIL.x, 0.1, PAIL.z]
const rings = (at: Readonly<V3>, kind: HearthSound, s?: number) => hearthSound(EAR.set(at[0], at[1], at[2]).applyMatrix4(HEARTH.frame!.matrixWorld), kind, s)
/** which tool's stroke sounds how, and for how much of it */
const STROKES: Partial<Record<string, [ThingId, HearthSound, number]>> = { dig: ['shovel', 'spade', 1], press: ['block', 'block', 0.85], comb: ['rake', 'rake', 0.92], guard: ['wiper', 'wipe', 0.9] }
/** each thing of it as it comes: by what's changed since the last frame */
function hears() {
  const r = HEARTH.run, p = HEARTH.pose, h = HEARD
  if (!r) { h.of = null; return }
  hearthAt(r.plan, r.t, NOW)
  if (h.of !== r) { h.of = r; h.i = h.stroke = -1; h.hits = h.drops = h.snips = 0; h.fall = null; h.pipe = h.sack = false }
  const id = NOW.id, stroke = NOW.phase === 'work' ? NOW.stroke : -1, own = id ? STROKES[id] : undefined
  if (stroke >= 0 && (stroke !== h.stroke || NOW.i !== h.i)) {
    if (own && id) rings(p.things[own[0]].p, own[1], WORK[id as keyof typeof WORK].each * own[2])
    // (the pipe's knocked first, then rubbed: the strokes after his mallet's down)
    else if (id === 'tube' && p.things.cloth.out) rings(p.things.pipe.p, 'cloth')
  }
  if (p.drops > h.drops) rings(IN_PAIL, id === 'stubs' ? 'coal' : 'lump')
  if (p.hits > h.hits && id === 'tube') rings(p.things.pipe.p, 'knock')
  if (p.snips > h.snips) rings(p.sack.p, 'snip')
  if (p.fall.of && p.fall.of !== h.fall) rings(p.fall.at, p.fall.of === 'sack' ? 'pour' : 'sieve', p.fall.of === 'sack' ? (TIP[1] - TIP[0]) * POUR.each : 0.8)
  if (p.things.pipe.out !== h.pipe) rings(p.things.pipe.p, 'pipe')
  if (p.sack.out !== h.sack) rings(p.sack.p, 'sack')
  for (const k of Object.keys(POLES) as PoleId[]) { const out = p.things[k].out; if (out !== h.poles[k]) { h.poles[k] = out; rings(p.things[k].p, 'wood') } }
  h.i = NOW.i; h.stroke = stroke; h.hits = p.hits; h.drops = p.drops; h.snips = p.snips; h.fall = p.fall.of; h.pipe = p.things.pipe.out; h.sack = p.sack.out
}

/** his figure `o`, stood where he is by now: bent as he is, his hands on what he has, that put where they are; `middleOf`: where a hand's middle is in its own bone's frame (staff/Boss's drawnCentre) */
export function hearthActs(o: THREE.Object3D, dt: number, middleOf: (root: THREE.Object3D, bone: THREE.Object3D) => THREE.Vector3) {
  const F = HEARTH.frame, p = HEARTH.pose, ud = o.userData
  if (!F) return
  F.updateWorldMatrix(true, false)
  BENT.bend = p.bend; BENT.squat = p.squat; BENT.back = 0.16 * p.bend; BENT.nod = p.nod
  ud.stoop = BENT
  ud.look = p.look
  if (p.right) RIGHT.fromArray(p.right).applyMatrix4(F.matrixWorld)
  if (p.left) LEFT.fromArray(p.left).applyMatrix4(F.matrixWorld)
  ud.holdL = p.right ? RIGHT : undefined
  ud.holdR = p.left ? LEFT : undefined
  ud.armL = ud.armR = 1
  HAD.right = p.right ? HAD.right + dt : 0
  HAD.left = p.left ? HAD.left + dt : 0
  showHearth()
  hears()
  // (his figure's own frame may have come before this one: his hands where the tools are now, not where they were)
  if (BONES.of !== o || !BONES.right?.parent) {
    BONES.of = o; BONES.right = o.getObjectByName('BossHandL') ?? null; BONES.left = o.getObjectByName('BossHandR') ?? null
    if (BONES.right) PIN_R.palm!.copy(middleOf(o, BONES.right))
    if (BONES.left) PIN_L.palm!.copy(middleOf(o, BONES.left))
  }
  if (HAD.right > GRIPS_S && BONES.right?.parent) { BONES.right.parent.updateWorldMatrix(true, false); pinHand(BONES.right, PIN_R) }
  if (HAD.left > GRIPS_S && BONES.left?.parent) { BONES.left.parent.updateWorldMatrix(true, false); pinHand(BONES.left, PIN_L) }
}
/** done with it, or called away: his hands his own again, upright */
export function hearthLets(o: THREE.Object3D | null) {
  HAD.right = HAD.left = 0
  if (!o) return
  const ud = o.userData
  if (ud.stoop === BENT) ud.stoop = false
  ud.look = undefined
  if (ud.holdL === RIGHT) ud.holdL = undefined
  if (ud.holdR === LEFT) ud.holdR = undefined
  ud.armL = ud.armR = undefined
}
