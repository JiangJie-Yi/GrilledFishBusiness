// What the owner acts out over his work at the fire (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」): which of the staff's motions
// (game/staff/crewMotions) goes over what he's doing, how big and how brisk by how much is on, the small things he does between one job and the next,
// how open his tongs are and what he looks at. Where he stands, what his hands touch and when stays Boss's and the grill's (Roasting). One of these
// for him, its numbers changed in place.
import * as THREE from 'three'
import type { Acting } from '@/game/staff/acting'
import { newRest, restStep, type BreakId, type Rest } from '@/game/staff/breaks'
import { BOUT, busyOf, DAB_ACT, paced, strokeSize } from '@/game/staff/fireActs'
import { newGo, newPlayer, play, type Go, type Player } from '@/game/staff/player'
import { tongsClack, tongsOpen, tongsOver, tongsTurning } from '@/game/staff/tongsBeat'
import type { Said } from '@/game/staff/crewActs'
import type { CrewMotionId } from '@/game/staff/crewMotions'
import { GAME_SPEED } from '@/scene/kit/speed'
import { motionOf } from '@/scene/people/crewMotionStore'
import { FAN_HZ } from '@/scene/people/uchiwa'
import { KITCHEN_FOLK, OWNER_GRILL } from '@/shops/grill/bar'

/** both his hands out before him, as he stands at his fire */
const BOTH_UP: readonly [boolean, boolean] = [true, true]
export type BossActing = {
  player: Player
  go: Go
  rest: Rest
  /** the small things he can do where he is, and which side of him the one under way's done to */
  can: readonly BreakId[]
  side: number
  /** how busy his fire is (0..1, eased), and whether he's taken to be: in it at more than a half, out of it at less than two fifths */
  busy: number
  rushed: boolean
  /** how long he's been fanning (s), and how big his strokes are just now */
  fan: number
  stroke: number
  /** how open his tongs are (0..1); in his other hand for a moment */
  open: number
  over: boolean
  /** his hands out before him, his right with the tongs and his left, or down at his sides (what he does with them's laid over that) */
  out: readonly [right: boolean, left: boolean]
  /** his head round and down to what he looks at (radians) */
  yaw: number
  dip: number
}
export const newBossActing = (): BossActing => ({
  player: newPlayer(4.2), go: newGo(), rest: newRest(4), can: [], side: 1, busy: 0, rushed: false, fan: 0, stroke: 0, open: 0.3, over: false, out: BOTH_UP, yaw: 0, dip: 0,
})

/** what each of the small things has his hands start from: his right out before him with the tongs or down at his side, his left the same */
const BREAK_HANDS: Record<BreakId, readonly [right: boolean, left: boolean]> = {
  sweat: [true, false], neck: [false, false], clack: [true, false], swap: [false, false], peer: BOTH_UP, nodTo: [false, false], reachUp: [false, false],
}
/** a change of hands: from the one of these on (0..1 of it) the motion has them up before him from his sides, till the other: with the tongs there the whole
 * way, not dipped to his side with them and up again */
const SWAP_HAS = [0.04, 0.88] as const
/** the ones he can do: with someone beside him or not, with the coals lit or not, with his tongs in his hand or not */
const CAN = [false, true].map((near) => [false, true].map((lit) => [false, true].map((tongs) =>
  (['sweat', 'neck', 'clack', 'swap', 'peer', 'nodTo', 'reachUp'] as BreakId[]).filter((b) => (near || b !== 'nodTo') && (lit || (b !== 'peer' && b !== 'sweat')) && (tongs || (b !== 'clack' && b !== 'swap'))))))
/** the ones done to either side of him (the others by the hand that does them) */
const EITHER: ReadonlySet<BreakId> = new Set(['neck', 'peer', 'reachUp'])
/** how near someone's to be for a nod to them (the world's units), and how far round from where he faces, at the least and the most (radians) */
const NOD_NEAR = 3.4, NOD_ROUND = [0.35, 2.1] as const
/** (s) his fan held still between two bouts of a long fanning */
const FAN_STILL = 0.7
const longOf = (id: BreakId) => motionOf(id).s
const V = new THREE.Vector3(), W = new THREE.Vector3()

/** whoever's nearest beside him, near enough for a nod: 1 to his left (his own +x), -1 to his right, 0 for no one */
function beside(m: THREE.Object3D): number {
  let near = NOD_NEAR, side = 0
  W.setFromMatrixPosition(m.matrixWorld)
  for (const o of KITCHEN_FOLK) {
    if (o === m || !o.visible) continue
    const d = V.setFromMatrixPosition(o.matrixWorld).distanceTo(W)
    if (d >= near || d < 0.3) continue
    m.worldToLocal(V)
    const round = Math.abs(Math.atan2(V.x, V.z))
    if (round < NOD_ROUND[0] || round > NOD_ROUND[1]) continue
    near = d; side = V.x > 0 ? 1 : -1
  }
  return side
}

export type FireNow = {
  /** him as he's drawn (Boss's mover); stood at his fire with nothing else he's at, his tongs in his hand or on their rest; his fan in his hand; the scene's clock (s) */
  him: THREE.Object3D
  duty: boolean
  tongs: boolean
  /** a feeling of his being acted out just now (item 1827): no small things meanwhile */
  feels: boolean
  fanning: boolean
  clock: number
  /** (item 2026) at a door, on the stair, over the cat's bowl, at the hood's cord, his phone: what he does there (by its own time: `t` NaN) */
  said?: Said | null
}
/** a frame of it: what to lay over him just now, at `act` (Boss's), `dt` s of the game's on from the last */
export function bossActs(k: BossActing, act: string, now: FireNow, dt: number): Acting {
  const go = k.go, G = OWNER_GRILL, ms = performance.now()
  k.busy += (busyOf(G.over + G.onBoard) - k.busy) * Math.min(1, dt * 0.7)
  k.rushed = k.busy > (k.rushed ? 0.4 : 0.55)
  go.id = null; go.t = NaN; go.side = 1; go.free = go.freeL = 1
  paced(go, k.busy, GAME_SPEED.value)
  const standing = now.duty && (act === 'tongs' || act === 'idle')
  let side = 0
  if (standing && !k.rest.id && k.rest.wait <= dt) { side = beside(now.him); k.can = CAN[side ? 1 : 0][G.lit ? 1 : 0][now.tongs ? 1 : 0] }
  const was = k.rest.id, rest = restStep(k.rest, dt, standing && !now.feels, k.busy, k.can, longOf)
  if (rest && !was) k.side = rest === 'nodTo' ? side : EITHER.has(rest) && Math.random() < 0.5 ? -1 : 1
  const u = rest ? k.rest.t / longOf(rest) : 0
  k.over = rest === 'swap' && tongsOver(u)
  k.out = !rest || (rest === 'swap' && (u < SWAP_HAS[0] || u >= SWAP_HAS[1])) ? BOTH_UP : BREAK_HANDS[rest]
  k.stroke = 0
  if (act !== 'fan' || !now.fanning) k.fan = 0
  if (rest) {
    // (what he does with a moment to himself is no quicker nor bigger for the fire's being busy)
    go.id = rest; go.t = u; go.side = k.side; go.amp = 1; go.crisp = 0
  } else if (now.said) {
    const s = now.said
    go.id = s.id; go.t = s.t; go.side = s.side ?? 1; go.amp = s.amp ?? 1; go.crisp = 0; go.free = s.free ?? 1; go.freeL = s.freeL ?? go.free
  } else if (act === 'hold') {
    if (G.beat.id) { go.id = G.beat.id; go.t = G.beat.t; go.free = G.beat.free; go.side = G.beat.side }
  } else if (act === 'dab') {
    // (item 1866: a brush on the food is held to it, its strokes the hand's own way)
    go.id = DAB_ACT[G.dab]; go.t = G.dabU
    if (G.dab === 'brush') go.free = 0.15
    else if (G.dabU <= 0 || G.dabU >= 1) go.free = 0
  } else if (act === 'pierce') {
    go.id = 'skewer'; go.t = 1 - Math.min(1, Math.max(0, (G.pierceUntil - ms) / 900))
  } else if (act === 'fan' && now.fanning) {
    k.fan += dt
    k.stroke = strokeSize(k.fan % (BOUT.s + FAN_STILL))
    go.id = 'fan'; go.t = now.clock * FAN_HZ; go.amp *= k.stroke; go.crisp = 0
  } else if (standing) go.id = k.rushed ? 'rush' : act === 'idle' ? 'stand' : 'watch'
  // (his tongs, opened and shut as he does it, never in one frame but for the teeth closing on what they take)
  const turning = act === 'hold' && G.beat.id === 'turn'
  const open = turning ? tongsTurning(G.beat.t) : rest === 'clack' ? tongsClack(go.t) : tongsOpen(act === 'hold', G.hold)
  k.open += (open - k.open) * Math.min(1, dt * (rest === 'clack' ? 90 : 26))
  return play(k.player, go, go.id ? motionOf(go.id as CrewMotionId) : null, dt)
}

/** how far round and down his head goes to look at something, at the most (radians); how far up him his eyes are (his own frame) */
const LOOK = { yaw: 0.85, up: 0.3, down: 0.38, eyes: 0.82 }
/** his head eased round to what he looks at (OWNER_GRILL.look), from where his body (`b`, as it's posed this frame) has it; `on` while he's at his fire */
export function bossLooks(k: BossActing, b: THREE.Object3D, on: boolean, dt: number) {
  let yaw = 0, dip = 0
  if (on && OWNER_GRILL.looking) {
    b.updateWorldMatrix(true, false)
    b.worldToLocal(V.copy(OWNER_GRILL.look))
    const round = Math.atan2(V.x, V.z)
    // (let go of as it's gone round behind him)
    const seen = 1 - THREE.MathUtils.smoothstep(Math.abs(round), 1.7, 2.5)
    yaw = THREE.MathUtils.clamp(round, -LOOK.yaw, LOOK.yaw) * seen
    dip = THREE.MathUtils.clamp(Math.atan2(LOOK.eyes - V.y, Math.hypot(V.x, V.z)), -LOOK.up, LOOK.down) * seen
  }
  const e = Math.min(1, dt * 9)
  k.yaw += (yaw - k.yaw) * e
  k.dip += (dip - k.dip) * e
}
