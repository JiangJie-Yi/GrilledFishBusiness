// When in a motion a hand's at what it touches, or lets something fall (item 1829). The job has that at a time of its own (fireActs' carryAt and flipAt,
// DAB_BEATS, crewActs' TAKEN and SET, the fan's own stroke), and the shop's motions are made to it. One that's been changed in developer mode's motion
// editor has it where its own keys do: it's read from them, the motion laid on the job's time by it, and the salt falls as that hand flicks. Changed
// before the shop's own was timed over, it went on by the old one's time (his hand down with the skewer still up over the coals): laid on the new the same way
// where what's done in it is still the same; where it isn't, the shop's new one's played, and the changed one kept. Pure.
import { CHANNELS, readMotion, tidyTrack, type Channel, type Key, type Motion, type Track } from './acting'
import { SET, TAKEN } from './crewActs'
import { CREW_MOTIONS, type CrewMotionId } from './crewMotions'
import { carryAt, DAB_ACT, DAB_BEATS, flipAt } from './fireActs'
import { DOWN_AT, HELD_AT } from './floorActs'
import { SWAP_OVER } from './tongsBeat'

/** the moments of a motion, in order (0..1 of it) */
export type Moments = readonly number[]
/** what of a motion's keys tells them: the hand down at something (a height, or a rod's end, back at nothing); leant furthest back and furthest in, once each a round */
type By = 'down' | 'lean'
/** for each motion that has any: its joint that tells them and how (none: they're where the one it was changed from had them), when the job has them, and when the
 * shop's own did before they were timed over (one changed then was kept with no word of it); null, it was made over since and what's in it isn't what was */
const TOLD: Partial<Record<CrewMotionId, { c: Channel; by: By | null; job: Moments; was: Moments | null }>> = {
  // (the tongs on it, let go of)
  lay: { c: 'ry', by: 'down', job: [carryAt('carry', 0), carryAt('back', 0)], was: [0, 0.58] },
  lift: { c: 'ry', by: 'down', job: [carryAt('carry', 0), carryAt('back', 0)], was: [0.25, 1] },
  turn: { c: 'ry', by: 'down', job: [flipAt('twist', 0), flipAt('back', 0)], was: [0.2, 0.7] },
  take: { c: 'ry', by: 'down', job: [TAKEN], was: [0.5] },
  plate: { c: 'ry', by: 'down', job: [SET], was: [0.55] },
  // (lifted, swept down)
  fan: { c: 'nod', by: 'lean', job: [0, 0.35], was: [0.1, 0.55] },
  // (a rod pushed in: once, twice over since)
  skewer: { c: 'rx', by: 'down', job: [0.46, 0.94], was: [0.6] },
  // (a stick of charcoal taken and let go of: by the one motion before, from the last one let go of to this one since (coalAct))
  coal: { c: 'ry', by: null, job: [0, 0.455, 1], was: [0.2, 0.7] },
  // (about the floor: what they've brought down on the bar; a hold of the plates they clear)
  serve: { c: 'ry', by: 'down', job: [DOWN_AT], was: [0.55] },
  clear: { c: 'ry', by: 'down', job: [HELD_AT], was: [0.4] },
  // (a nod to one of their own: it was a bow from the waist and a hand waved, into whoever's beside them; the bill rung up sat at the till: stood, the whole of them over
  // by the feet; the tongs over into the other hand and back: with the hands a forearm apart)
  greet: { c: 'hn', by: null, job: [0.4], was: null },
  till: { c: 'ry', by: null, job: [0.22, 0.5, 0.79], was: null },
  swap: { c: 'ry', by: null, job: SWAP_OVER, was: null },
}

/** a hand no further than this off what it touches is at it */
const AT = 0.012
/** when its keys tell of it (not its ends: those it has only from the one it was changed from) */
function told(by: By, l: Track): number[] {
  if (by === 'down') return l.filter((k) => k.t > 0 && k.t < 1 && Math.abs(k.v) <= AT).map((k) => k.t)
  if (l.length < 2) return []
  let lo = l[0], hi = l[0]
  for (const k of l) { if (k.v < lo.v) lo = k; if (k.v > hi.v) hi = k }
  return lo.v < hi.v && lo.t < hi.t ? [lo.t, hi.t] : []
}
/** when `m` has them, `from` when the one it was changed from did: each at the nearest its keys tell of (one that's nearer another of them is that one's), or, that
 * key of it lifted or taken out, still where it was */
export function momentsOf(id: CrewMotionId, m: Motion, from: Moments): Moments {
  const T = TOLD[id], at = T?.by ? told(T.by, m.tracks[T.c] ?? []) : []
  return from.map((was, i) => {
    let best = was, gap = Infinity
    for (const t of at) {
      const d = Math.abs(t - was)
      if (d < gap && from.every((o, j) => j === i || Math.abs(t - o) > d)) { best = t; gap = d }
    }
    return best
  })
}
/** when the shop's own have them */
export const SHOP_AT: Partial<Record<CrewMotionId, Moments>> = Object.fromEntries((Object.keys(TOLD) as CrewMotionId[]).map((id) => [id, momentsOf(id, CREW_MOTIONS[id], TOLD[id]!.job)]))

/** `m` with its keys moved in time so that what's in it at `from` comes at `to`, what's between them evenly between */
export function laidOn(m: Motion, from: Moments, to: Moments): Motion {
  if (from.every((t, i) => Math.abs(t - to[i]) < 1e-6)) return m
  const n = from.length - 1
  const at = (t: number) => {
    // (between which two of them: before the first and after the last, its ends, or the round before's and the next's)
    let a = m.loop ? from[n] - 1 : 0, A = m.loop ? to[n] - 1 : 0, b = m.loop ? from[0] + 1 : 1, B = m.loop ? to[0] + 1 : 1
    for (let i = 0; i <= n; i++) if (from[i] <= t) { a = from[i]; A = to[i] } else { b = from[i]; B = to[i]; break }
    const u = b - a < 1e-6 ? A : A + ((B - A) * (t - a)) / (b - a)
    return m.loop ? u - Math.floor(u) : u
  }
  const tracks: Partial<Record<Channel, Key[]>> = {}
  for (const c of CHANNELS) { const l = m.tracks[c]; if (l?.length) tracks[c] = tidyTrack(c, l.map((k) => ({ ...k, t: at(k.t) }))) }
  return { ...m, tracks }
}
/** one that's been changed as the shop plays it, laid on the job's time; null, if what's done in it isn't what's done now (the rod pushed in once, not twice) */
export function playedAs(id: CrewMotionId, m: Motion): Motion | null {
  const own = SHOP_AT[id], from = m.at ?? own
  return !own || !from ? m : from.length === own.length ? laidOn(m, momentsOf(id, m, from), own) : null
}

/** none of it falls before his hand's out over the piece */
const HAND_OUT = 0.3
/** when each lot of a dab leaves his hand by the motion of it, however many there are: his wrist flicked down, or up along the piece with the brush (at the middle of the
 * stroke), his other hand tapping the spoon; the shop's own beats if there's nothing of the kind in it */
export function dabBeats(how: keyof typeof DAB_BEATS, m: Motion): Moments {
  const l = m.tracks[how === 'spoon' ? 'lx' : 'rw'] ?? [], out: number[] = []
  for (let i = 0; i < l.length; i++) {
    if (how !== 'brush') { if (i > 0 && i < l.length - 1 && l[i].v < l[i - 1].v && l[i].v < l[i + 1].v) out.push(l[i].t); continue }
    if (i > 0 && l[i].v >= l[i - 1].v) continue
    let top = i
    while (top < l.length - 1 && l[top + 1].v > l[top].v) top++
    if (top > i) out.push((l[i].t + l[top].t) / 2)
  }
  return out.length ? out.map((t) => Math.max(HAND_OUT, t)) : DAB_BEATS[how]
}
/** the dab each motion's of */
export const DAB_OF: Partial<Record<CrewMotionId, keyof typeof DAB_BEATS>> = Object.fromEntries((Object.keys(DAB_ACT) as (keyof typeof DAB_BEATS)[]).map((how) => [DAB_ACT[how], how]))

/** the motions that have been changed: those played in the shop's own's place; and those from before it was made over that can't be laid on its time, kept and not played */
export type Kept = { changed: Map<CrewMotionId, Motion>; old: Map<CrewMotionId, Motion> }
const isMoments = (x: unknown): x is number[] => Array.isArray(x) && x.length > 0 && x.every((t, i) => typeof t === 'number' && t >= 0 && t <= 1 && (!i || t > (x[i - 1] as number)))
/** read back from what the browser kept */
export function readKept(x: unknown): Kept {
  const k: Kept = { changed: new Map(), old: new Map() }
  if (!x || typeof x !== 'object') return k
  for (const id of Object.keys(CREW_MOTIONS) as CrewMotionId[]) {
    const o = (x as Record<string, { at?: unknown; old?: unknown } | undefined>)[id], m = readMotion(o)
    if (!m || !o) continue
    const before = readMotion(o.old)
    if (before) k.old.set(id, before)
    const at = isMoments(o.at) ? o.at : TOLD[id]?.was, one = at ? { ...m, at } : m
    if (at !== null && playedAs(id, one)) k.changed.set(id, one)
    else k.old.set(id, m)
  }
  return k
}
/** as it's kept: each with when the one it was changed from had its moments (for when that one's timed over); an old one by itself just as it was, or with the
 * one that's played now. Null, nothing to keep */
export function keptAs(k: Kept): Record<string, unknown> | null {
  const ids = new Set([...k.old.keys(), ...k.changed.keys()])
  if (!ids.size) return null
  return Object.fromEntries([...ids].map((id) => {
    const m = k.changed.get(id), old = k.old.get(id), at = m?.at ?? SHOP_AT[id]
    return [id, m ? { ...m, ...(at ? { at } : {}), ...(old ? { old } : {}) } : old]
  }))
}
