import { MOTIONS, MOTION_IDS, type Motion, type MotionFace, type MotionId, type Toward, type Vec3 } from '@/data/motions'
import { keep } from '@/game/system/hotKeep'

/**
 * (item 1529, the owner's 「給角色套動作如何？這樣就可以因應不同狀況去發揮了」) Playing data/motions' actions over what a customer's figure is
 * doing (scene/people/FolkFigure): each sampled at its share of its time, between its keys eased out of one and into the next (pose to pose);
 * shown in from what they're doing over its `in` and out to it again over its `out`; the body's and the head's added to theirs, each hand put
 * over theirs. One action to a hand (and to the body and head) at a time: one can't begin while an action of the same or a higher order has
 * what it needs, and takes it from a lower one, which goes out quickly (CUT_MS) as it comes in (item 1526's hands together for the food had
 * been pulled apart by the drink's place, 53 cm, with nothing over them). Asked of a customer by the shop as a thing happens (MOTION_ASKS),
 * begun by their figure as soon as what it's doing leaves it free to.
 */

/** a place, the figure's frame (a THREE.Vector3 is one) */
export type P = { x: number; y: number; z: number }
/** the actions as they're played: as they're made (data/motions), but for any changed in developer mode's motion editor (item 1828, setClip) */
export const CLIPS: Record<MotionId, Motion> = { ...MOTIONS }

/** a hand's part of the mix: what's laid over the hand's own place and turns, each as a share kept of its own (`keep`, 1: none) and the
 * actions' weighed in (`x`, `y`, `z`; `turn`, `roll`), lower orders first: lerping from theirs to one action's and on to the next's */
export type HandMix = { x: number; y: number; z: number; keep: number; turn: number; turnKeep: number; roll: number; rollKeep: number }
/** what the actions going lay over the figure this frame: the body's lean, turn and lift and the head's, added (weighed); each hand's; the
 * face (the highest order's, while it's mostly in) */
export type Mix = { lean: number; turn: number; rise: number; pitch: number; yaw: number; right: HandMix; left: HandMix; face: MotionFace | null }

const newHand = (): HandMix => ({ x: 0, y: 0, z: 0, keep: 1, turn: 0, turnKeep: 1, roll: 0, rollKeep: 1 })
export const newMix = (): Mix => ({ lean: 0, turn: 0, rise: 0, pitch: 0, yaw: 0, right: newHand(), left: newHand(), face: null })
const clearHand = (h: HandMix) => { h.x = h.y = h.z = h.turn = h.roll = 0; h.keep = h.turnKeep = h.rollKeep = 1 }
/** the mix emptied for a new frame */
export function clearMix(m: Mix): Mix {
  m.lean = m.turn = m.rise = m.pitch = m.yaw = 0
  clearHand(m.right)
  clearHand(m.left)
  m.face = null
  return m
}

const ease = (u: number) => u * u * (3 - 2 * u)

/** how much of an action shows at `k` (its time's share): in from what they're doing over its `in`, out to it again over its `out`, eased;
 * none before it or after */
export function weightAt(m: Motion, k: number): number {
  if (!(k > 0 && k < 1)) return 0
  return ease(Math.min(1, k / m.in, (1 - k) / m.out))
}

type Scalar = 'lean' | 'turn' | 'rise' | 'pitch' | 'yaw' | 'rightTurn' | 'leftTurn' | 'rightRoll' | 'leftRoll'

/** one of an action's leans or turns at `k`: between the keys either side that have it, eased out of the one and into the next (slow out,
 * slow in, as a pose to pose goes); before the first that has it and after the last, that one's; NaN if none has it */
export function sampleAt(m: Motion, ch: Scalar, k: number): number {
  const keys = m.keys
  let a = -1, b = -1
  for (let i = 0; i < keys.length; i++) {
    if (keys[i][ch] === undefined) continue
    if (keys[i].at <= k) a = i
    else { b = i; break }
  }
  if (a < 0 && b < 0) return NaN
  if (a < 0) return keys[b][ch]!
  if (b < 0) return keys[a][ch]!
  const va = keys[a][ch]!, vb = keys[b][ch]!
  return va + (vb - va) * ease((k - keys[a].at) / (keys[b].at - keys[a].at))
}

const placeInto = (v: Vec3 | Toward, to: Vec3 | null, toward: Vec3 | undefined, out: P) => {
  if ('to' in v) {
    const o = to ?? toward
    out.x = (o ? o[0] : 0) + v.to[0]; out.y = (o ? o[1] : 0) + v.to[1]; out.z = (o ? o[2] : 0) + v.to[2]
  } else { out.x = v[0]; out.y = v[1]; out.z = v[2] }
}
const A: P = { x: 0, y: 0, z: 0 }, B: P = { x: 0, y: 0, z: 0 }

/** where an action keys a hand at `k`, into `out`, as sampleAt goes (false: none of its keys has it); a key toward the place asked (`to`,
 * the figure's frame; none asked, the action's own `toward`) that far off it */
export function handAt(m: Motion, hand: 'right' | 'left', k: number, to: Vec3 | null, out: P): boolean {
  const keys = m.keys
  let a = -1, b = -1
  for (let i = 0; i < keys.length; i++) {
    if (keys[i][hand] === undefined) continue
    if (keys[i].at <= k) a = i
    else { b = i; break }
  }
  if (a < 0 && b < 0) return false
  if (a < 0 || b < 0) { placeInto(keys[a < 0 ? b : a][hand]!, to, m.toward, out); return true }
  placeInto(keys[a][hand]!, to, m.toward, A)
  placeInto(keys[b][hand]!, to, m.toward, B)
  const u = ease((k - keys[a].at) / (keys[b].at - keys[a].at))
  out.x = A.x + (B.x - A.x) * u; out.y = A.y + (B.y - A.y) * u; out.z = A.z + (B.z - A.z) * u
  return true
}

const H: P = { x: 0, y: 0, z: 0 }
const TO_M: [number, number, number] = [0, 0, 0]
const layHand = (m: Motion, key: 'right' | 'left', h: HandMix, k: number, w: number, flip: number, to: Vec3 | null) => {
  if (handAt(m, key, k, to, H)) {
    h.x = h.x * (1 - w) + flip * H.x * w; h.y = h.y * (1 - w) + H.y * w; h.z = h.z * (1 - w) + H.z * w
    h.keep *= 1 - w
  }
  const turn = sampleAt(m, key === 'right' ? 'rightTurn' : 'leftTurn', k)
  if (turn === turn) { h.turn = h.turn * (1 - w) + turn * w; h.turnKeep *= 1 - w }
  const roll = sampleAt(m, key === 'right' ? 'rightRoll' : 'leftRoll', k)
  if (roll === roll) { h.roll = h.roll * (1 - w) + flip * roll * w; h.rollKeep *= 1 - w }
}

/** an action at `k`, `w` of it, into the mix: the body's and the head's added; its hands laid over what's there (so put the lower orders in
 * first: a higher one's over them); mirrored, the other hand and the other way about; a hand toward `to` (the figure's frame) if it's keyed
 * so. Its face over the mix's while it's mostly in */
export const addClip = (mix: Mix, id: MotionId, k: number, w: number, mirror = false, to: Vec3 | null = null): Mix => addMotion(mix, CLIPS[id], k, w, mirror, to)
/** (item 2026: and one that's none of theirs: the editor's stage's) */
export function addMotion(mix: Mix, m: Motion, k: number, w: number, mirror = false, to: Vec3 | null = null): Mix {
  if (!(w > 0)) return mix
  const s = mirror ? -1 : 1
  let v = sampleAt(m, 'lean', k)
  if (v === v) mix.lean += v * w
  v = sampleAt(m, 'turn', k)
  if (v === v) mix.turn += s * v * w
  v = sampleAt(m, 'rise', k)
  if (v === v) mix.rise += v * w
  v = sampleAt(m, 'pitch', k)
  if (v === v) mix.pitch += v * w
  v = sampleAt(m, 'yaw', k)
  if (v === v) mix.yaw += s * v * w
  // (mirrored, toward a place that isn't: the place turned over with the rest, so turning it all back over leaves it where it is)
  const at = mirror && to ? ((TO_M[0] = -to[0]), (TO_M[1] = to[1]), (TO_M[2] = to[2]), TO_M) : to
  layHand(m, 'right', mirror ? mix.left : mix.right, k, w, s, at)
  layHand(m, 'left', mirror ? mix.right : mix.left, k, w, s, at)
  const faces = m.faces
  if (faces && w > 0.5) for (let i = 0; i < faces.length; i++) if (k >= faces[i][0] && k < faces[i][1]) mix.face = faces[i][2]
  return mix
}

/** a hand's place from the mix, into `out`, and how much of it to take over the hand's own (0: leave it) */
export function handOf(h: HandMix, out: P): number {
  const w = 1 - h.keep
  if (w < 1e-4) return 0
  out.x = h.x / w; out.y = h.y / w; out.z = h.z / w
  return w
}
/** a hand's turn over toward them, or about its front, from the mix: as handOf (`v` the turn's own, out) */
export const turnOf = (h: HandMix) => (h.turnKeep > 1 - 1e-4 ? 0 : h.turn / (1 - h.turnKeep))
export const rollOf = (h: HandMix) => (h.rollKeep > 1 - 1e-4 ? 0 : h.roll / (1 - h.rollKeep))

/** `p` brought in along the line from `shoulder` to no further than `most` from it (an arm's reach), in place */
export function clampReach(p: P, shoulder: P, most: number): P {
  const dx = p.x - shoulder.x, dy = p.y - shoulder.y, dz = p.z - shoulder.z, d = Math.hypot(dx, dy, dz)
  if (d > most) { const s = most / d; p.x = shoulder.x + dx * s; p.y = shoulder.y + dy * s; p.z = shoulder.z + dz * s }
  return p
}

// ---- playing them

const RIGHT = 1, LEFT = 2, BODY = 4
const BODY_KEYS = ['lean', 'turn', 'rise', 'pitch', 'yaw'] as const
const maskFor = (m: Motion) => {
  let mask = 0
  for (const k of m.keys) {
    if (k.right !== undefined || k.rightTurn !== undefined || k.rightRoll !== undefined) mask |= RIGHT
    if (k.left !== undefined || k.leftTurn !== undefined || k.leftRoll !== undefined) mask |= LEFT
    if (BODY_KEYS.some((b) => k[b] !== undefined)) mask |= BODY
  }
  return mask
}
const MASKS = Object.fromEntries(MOTION_IDS.map((id) => [id, maskFor(CLIPS[id])])) as Record<MotionId, number>
/** (item 1828) an action played as `clip` from now on (null: as it's made), what it takes of them worked out again */
export function setClip(id: MotionId, clip: Motion | null): void {
  CLIPS[id] = clip ?? MOTIONS[id]
  MASKS[id] = maskFor(CLIPS[id])
}
const swap = (mask: number) => (mask & BODY) | (mask & RIGHT ? LEFT : 0) | (mask & LEFT ? RIGHT : 0)
/** what an action takes (its hands, the body and head), mirrored or not: RIGHT 1, LEFT 2, BODY 4 */
export const needsOf = (id: MotionId, mirror = false) => (mirror ? swap(MASKS[id]) : MASKS[id])
export const NEEDS = { RIGHT, LEFT, BODY } as const

/** one going: which, begun when (ms, performance.now()), mirrored, cut short when (another took what it had: -1 not), toward where; and
 * whether it took a hand from one going, so it comes in over CUT_MS at least (from that one's pose, not the hand's own: the hand went 9 cm a
 * frame between a yawn's and a raised hand's in at its own pace) */
export type Play = { id: MotionId; from: number; mirror: boolean; cut: number; to: Vec3 | null; took: boolean }
/** an action cut short goes out this quickly (ms), eased, as the one taking its hand comes in */
export const CUT_MS = 400

/** a play's share of its time at `now` */
export const playK = (p: Play, now: number) => (now - p.from) / CLIPS[p.id].ms
/** how much of a play shows at `now`: its own in and out; cut short, out over CUT_MS from then */
export function playWeight(p: Play, now: number): number {
  let w = weightAt(CLIPS[p.id], playK(p, now))
  if (p.took) w *= ease(Math.min(1, Math.max(0, (now - p.from) / CUT_MS)))
  return p.cut < 0 ? w : w * ease(Math.min(1, Math.max(0, 1 - (now - p.cut) / CUT_MS)))
}
const going = (p: Play, now: number) => playK(p, now) < 1 && (p.cut < 0 || now - p.cut < CUT_MS)

/** what the figure's own doing leaves it free for this frame (FolkFigure says): each hand, sat on a stool, eating */
export type Free = { right: boolean; left: boolean; sat: boolean; eating: boolean }

/** whether `id` can begin at `now`, and which way about (0 as keyed, 1 mirrored; null not now): where they are (one done sat, only sat),
 * not while they eat unless it may be, not again while it's going, its hands free of what they're doing and nothing it needs had by an
 * action of the same or a higher order; with the other hand if it may, the one it's keyed for busy */
export function startOf(id: MotionId, free: Free, plays: readonly Play[], now: number): 0 | 1 | null {
  const m: Motion = CLIPS[id]
  if (m.where === 'sat' && !free.sat) return null
  if (free.eating && !m.eating) return null
  for (let i = 0; i < plays.length; i++) if (plays[i].id === id && plays[i].cut < 0 && going(plays[i], now)) return null
  const freeMask = (free.right ? RIGHT : 0) | (free.left ? LEFT : 0) | BODY
  for (let side = 0; side < 2; side++) {
    if (side === 1 && !m.either) break
    const need = needsOf(id, side === 1)
    if (need & ~freeMask) continue
    let had = false
    for (let i = 0; i < plays.length; i++) {
      const p = plays[i]
      if (going(p, now) && p.cut < 0 && needsOf(p.id, p.mirror) & need && CLIPS[p.id].prio >= m.prio) had = true
    }
    if (!had) return side as 0 | 1
  }
  return null
}

/** begin `id` at `now` (mirrored or not, toward `to`): any going that has a hand of it, or the body, cut short */
export function begin(plays: Play[], id: MotionId, now: number, mirror = false, to: Vec3 | null = null): Play {
  const need = needsOf(id, mirror)
  let took = false
  for (let i = 0; i < plays.length; i++) {
    const q = plays[i]
    if (q.cut < 0 && going(q, now) && needsOf(q.id, q.mirror) & need) { q.cut = now; took ||= (needsOf(q.id, q.mirror) & need & (RIGHT | LEFT)) !== 0 }
  }
  const p: Play = { id, from: now, mirror, cut: -1, to, took }
  plays.push(p)
  return p
}

/** those over let go of, in place */
export function prune(plays: Play[], now: number): void {
  for (let i = plays.length - 1; i >= 0; i--) if (!going(plays[i], now)) plays.splice(i, 1)
}

/** every play going into the mix at `now`, the lower orders first (a higher one's hands over theirs) */
export function mixPlays(plays: readonly Play[], now: number, mix: Mix): Mix {
  for (let prio = 0; prio <= 9; prio++) {
    for (let i = 0; i < plays.length; i++) {
      const p = plays[i]
      if (CLIPS[p.id].prio !== prio) continue
      const w = playWeight(p, now)
      if (w > 0) addClip(mix, p.id, playK(p, now), w, p.mirror, p.to)
    }
  }
  return mix
}

// ---- asked of them

/** one asked: which, from when (ms, performance.now()), let go if it can't be begun by when */
export type Ask = { id: MotionId; at: number; until: number }
/** (item 1529) the actions the shop's asked of each customer (by id), as things happen to them (their food come, the staff's thanks as they
 * go, the one they came with saying something funny): begun by their figure as soon as it's free for them (takeAsks) */
export const MOTION_ASKS = keep(import.meta.hot, 'MOTION_ASKS', new Map<number, Ask[]>())
/** ask `who` for `id` from `at` (ms, performance.now()), for up to `within` ms after */
export function askMotion(who: number, id: MotionId, at: number, within = 1500): void {
  let l = MOTION_ASKS.get(who)
  if (!l) MOTION_ASKS.set(who, (l = []))
  l.push({ id, at, until: at + within })
  // (those asked of customers gone, with no figure to take them: let go once they're all stale)
  if (MOTION_ASKS.size > 48) for (const [k, v] of MOTION_ASKS) if (v.every((x) => x.until < at)) MOTION_ASKS.delete(k)
}
/** `who`'s asks at `now` (FolkFigure, each frame): each due begun if it can be (startOf), let go if it can't by its time */
/** those going that can't any more, let go of (faded out over CUT_MS): one done sat when they're up off their stool (a stretch went on as they
 * walked to the toilet, tests/e2e/_motions1529), one not done eating when their food's come (a look over the bar for it, it before them) */
export function letGo(plays: Play[], free: Free, now: number): void {
  for (let i = 0; i < plays.length; i++) {
    const p = plays[i], m: Motion = CLIPS[p.id]
    if (p.cut < 0 && going(p, now) && ((m.where === 'sat' && !free.sat) || (free.eating && !m.eating))) p.cut = now
  }
}

/** how long before an action asked of their hands is due they put by what's in them (ms) */
export const HANDS_LEAD = 300
/** whether `who` has an action of the hands under way, or one asked of them that's due (from HANDS_LEAD before its time): their phone or what
 * they read put by for it meanwhile, as for a word with the one they came with (FolkFigure), then taken out again. At it, they never waved,
 * put a hand up for the staff or yawned behind their hand (tests/e2e/_motions1529: four of ten asked never began) */
export function handsWanted(who: number, plays: readonly Play[], now: number): boolean {
  for (let i = 0; i < plays.length; i++) {
    const p = plays[i]
    if (p.cut < 0 && going(p, now) && needsOf(p.id, p.mirror) & (RIGHT | LEFT)) return true
  }
  const l = MOTION_ASKS.get(who)
  if (l) for (let i = 0; i < l.length; i++) { const a = l[i]; if (now >= a.at - HANDS_LEAD && now <= a.until && needsOf(a.id) & (RIGHT | LEFT)) return true }
  return false
}

export function takeAsks(who: number, now: number, free: Free, plays: Play[]): void {
  const l = MOTION_ASKS.get(who)
  if (!l) return
  for (let i = 0; i < l.length; i++) {
    const a = l[i]
    if (now < a.at) continue
    const side = startOf(a.id, free, plays, now)
    if (side !== null) begin(plays, a.id, now, side === 1)
    if (side !== null || now > a.until) l.splice(i--, 1)
  }
  if (!l.length) MOTION_ASKS.delete(who)
}
