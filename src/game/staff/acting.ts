// The acting laid over what a figure's doing (items 1828 and 1829, the owner's 「目前的動作太過拘束、死板」 and 「讓我可以自己編輯角色的動作」).
// What a job has a figure do (where they stand, where a hand has to be and when) stays the job's: this is only what goes over it, the body
// getting ready, giving way and coming back, the hands' path between one touch and the next. Each motion's a few tracks, a track a few
// keys (when in the motion, how much, how it's come to); the developer mode's editor changes the same keys (editor/MotionEditor), and the
// changes are kept in the browser and played in the shop. Pure numbers: scene/people puts them on the figures.
import { PLAIN, strengthOf } from '@/data/moodActs'

/**
 * What can be moved, in the figure's own frame (it stands about 0.97 tall, its front to +z):
 * `up` the body up (its height's share); `nod` it leant forward, `sway` to its right, `turn` round to its left (radians); `squash` pressed down
 * (0.1: a tenth shorter, and as much wider); `bend` and `twist` the same at the waist alone; `hn`, `ht` and `hs` the head by itself, on its
 * neck: nodded, turned and tipped, the ways `nod`, `turn` and `sway` go; a hand (`r` right, `l` left) out to its side, up and forward (`rx`,
 * `ry`, `rz`), and its wrist tipped up (`rw`, radians)
 */
export const CHANNELS = ['up', 'nod', 'sway', 'turn', 'squash', 'bend', 'twist', 'hn', 'ht', 'hs', 'rx', 'ry', 'rz', 'rw', 'lx', 'ly', 'lz', 'lw'] as const
export type Channel = (typeof CHANNELS)[number]
/** (item 2026) and in a motion at something that's opened or shut by it (a door, a lid): how far their hand's on it (`grip`: 1, holding it), and how much of its way it's drawn by then (`door`). Told
 * to whoever moves the thing (game/world/doorHands), not laid on the figure */
export const TOUCHES = ['grip', 'door'] as const
export type TrackId = Channel | (typeof TOUCHES)[number]
export const isTouch = (c: TrackId): c is (typeof TOUCHES)[number] => c === 'grip' || c === 'door'
/** how far each may go either way: past it a figure folds into itself, or its hand leaves its sleeve (a hand up as far as over the head: from the
 * hip, where it hangs, 0.75) */
export const REACH: Record<Channel, number> = { up: 0.12, nod: 0.6, sway: 0.4, turn: 0.9, squash: 0.25, bend: 0.6, twist: 0.7, hn: 0.5, ht: 0.8, hs: 0.4, rx: 0.3, ry: 0.75, rz: 0.3, rw: 1.4, lx: 0.3, ly: 0.75, lz: 0.3, lw: 1.4 }
/** the hands' channels: let go to nothing as a hand's at what it's touching (actAt's `free`) */
const HANDS: ReadonlySet<Channel> = new Set(['rx', 'ry', 'rz', 'rw', 'lx', 'ly', 'lz', 'lw'])
export const ofHand = (c: TrackId) => HANDS.has(c as Channel)
/** the ones to one side: the other way about when it's done to the other side (actAt's `side`) */
const SIDEWAYS: ReadonlySet<Channel> = new Set(['sway', 'turn', 'twist', 'ht', 'hs'])

/** how a key's come to from the one before: `soft` eased at both ends, `snap` quick off and settling, `hit` gathering speed and stopped dead (a rod
 * pushed in, a blade down on the board), `over` past it and back, `even` steady, `hold` the one before kept till this one's time */
export type Ease = 'soft' | 'snap' | 'hit' | 'over' | 'even' | 'hold'
export const EASES: readonly Ease[] = ['soft', 'snap', 'hit', 'over', 'even', 'hold']
/** a key: when (0 the motion's start .. 1 its end), how much, and how it's come to (`soft` if not said) */
export type Key = { t: number; v: number; e?: Ease }
export type Track = readonly Key[]
/** a motion: how long it's played over (s, by itself in the editor; a job plays it over its own time), whether it goes round, its tracks; and, one that's
 * been changed, when the one it was changed from had its hand at what it touches (`at`, moments.ts); how big it's made (`amp`, a percentage as the expressions'
 * strength is: PLAIN as its keys have it, item 2026) and how far off where the job has it their hand is on what it touches (`touch`: to its side, up and out, of a figure's own
 * measure) */
export type Motion = { s: number; loop?: boolean; tracks: Partial<Record<TrackId, Track>>; at?: readonly number[]; amp?: number; touch?: Touch }
export type Touch = readonly [number, number, number]
/** the furthest a hand's put off where it's on something, any way */
export const TOUCH_MOST = 0.08
/** a motion as big as it's to be made: its keys so many times what they are (none past their joint's reach; a hand's on what it holds, and on a face, stay: `hands` false leaves both hands' keys as
 * they are). Itself, if that's as it's made */
export function sized(m: Motion, hands = true): Motion {
  const { amp, ...rest } = m
  if (amp === undefined || amp === PLAIN) return m
  const k = strengthOf(amp), tracks: Partial<Record<TrackId, Track>> = {}
  for (const c of Object.keys(m.tracks) as TrackId[]) {
    const l = m.tracks[c]
    if (l) tracks[c] = isTouch(c) || (!hands && ofHand(c)) ? l : l.map((x) => ({ ...x, v: x.v * k }))
  }
  return { ...rest, tracks }
}
/** what a motion comes to at a moment: every channel's amount */
export type Acting = Record<Channel, number>
export const stillActing = (): Acting => Object.fromEntries(CHANNELS.map((c) => [c, 0])) as Acting

/** `over`: how far past it goes, and when it's furthest */
const PAST = 0.13, PAST_AT = 0.62
/** how far on (0..1, `over` a little past) at `k` of the way between two keys: each sets off from standing, so none pops in its first frame (item 1829:
 * `snap` set off at three times its middling speed and `over` at five, half the way gone in a frame on a short one) */
export function easeOf(e: Ease, k: number): number {
  if (k <= 0) return 0
  if (k >= 1) return 1
  if (e === 'even') return k
  if (e === 'hold') return 0
  if (e === 'hit') return k * k
  if (e === 'over') return k < PAST_AT ? (1 + PAST) * easeOf('soft', k / PAST_AT) : 1 + PAST - PAST * easeOf('soft', (k - PAST_AT) / (1 - PAST_AT))
  if (e === 'snap') k = k * (2 - k)
  return k * k * (3 - 2 * k)
}

/** how far on between two keys by how brisk it is: `crisp` 1, most of the way there in the first half of it and held; 0, as the key has it; under 0,
 * put off and let go to late. So a busy one's quicker about it and stands still between, not only faster (item 1829) */
const brisk = (k: number, crisp: number) => (crisp ? k + crisp * k * (1 - k) : k)
/** a track's amount at `t` (0..1): before its first key and after its last, theirs; round from the last to the first in a motion that loops */
export function trackAt(track: Track, t: number, loop = false, crisp = 0) {
  const n = track.length
  if (!n) return 0
  const first = track[0], last = track[n - 1]
  if (n === 1) return first.v
  if (t < first.t || t >= last.t) {
    if (!loop) return t < first.t ? first.v : last.v
    const gap = 1 - last.t + first.t
    if (gap <= 1e-6) return first.v
    return last.v + (first.v - last.v) * easeOf(first.e ?? 'soft', brisk((t >= last.t ? t - last.t : t + 1 - last.t) / gap, crisp))
  }
  let i = 1
  while (track[i].t <= t) i++
  const a = track[i - 1], b = track[i]
  return a.v + (b.v - a.v) * easeOf(b.e ?? 'soft', b.t - a.t < 1e-6 ? 1 : brisk((t - a.t) / (b.t - a.t), crisp))
}

/**
 * What the motion `m` comes to at `t` (0..1), written into `out` (nothing made: it's asked for every frame): `amp` how big this time (each time a
 * little different, sizeOf); `free`, how free the hands are (0 as they touch something: they're exactly where the job has them then); `crisp`,
 * how brisk (0 as it's made, up to 1; under 0 easier); `side` -1 for one done to the other side
 */
export function actAt(m: Motion, t: number, out: Acting, amp = 1, free = 1, crisp = 0, side = 1): Acting {
  const u = m.loop ? t - Math.floor(t) : Math.min(1, Math.max(0, t))
  for (const c of CHANNELS) {
    const tr = m.tracks[c]
    const v = tr && tr.length ? trackAt(tr, u, m.loop, crisp) * amp * (HANDS.has(c) ? free : SIDEWAYS.has(c) ? side : 1) : 0
    out[c] = Math.max(-REACH[c], Math.min(REACH[c], v))
  }
  return out
}

/** how big and how quick the `n`th time someone (`who`, a number of theirs) does it is, against the usual: 0.85..1.2 as big, 0.92..1.1 as long; and
 * which way they lean and tip their head at it (-1..1: player.ts). The same time of it always the same (a frame's asked again) */
export function sizeOf(who: number, n: number) {
  const u = (k: number) => { const x = Math.sin(who * 127.1 + n * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x) }
  return { amp: 0.85 + 0.35 * u(1), slow: 0.92 + 0.18 * u(2), lean: 2 * u(3) - 1, tip: 2 * u(4) - 1 }
}

/** a track put in order and kept in bounds: by time, no two keys at one moment, no amount past the channel's reach */
export function tidyTrack(c: TrackId, keys: Track, reach: Record<Channel, number> = REACH): Key[] {
  const out: Key[] = [], hi = isTouch(c) ? 1 : reach[c], lo = isTouch(c) ? 0 : -hi
  for (const k of [...keys].sort((a, b) => a.t - b.t)) {
    const t = Math.min(1, Math.max(0, k.t)), v = Math.min(hi, Math.max(lo, k.v))
    if (!Number.isFinite(t) || !Number.isFinite(v)) continue
    const key: Key = k.e && k.e !== 'soft' ? { t, v, e: k.e } : { t, v }
    if (out.length && t - out[out.length - 1].t < 0.005) out[out.length - 1] = key
    else out.push(key)
  }
  return out
}

/** a motion read back from what the browser kept (or a pasted text): null if it isn't one; whatever in it makes no sense left out */
export function readMotion(x: unknown, reach: Record<Channel, number> = REACH): Motion | null {
  const o = x as { s?: unknown; loop?: unknown; tracks?: unknown; amp?: unknown; touch?: unknown } | null
  if (!o || typeof o !== 'object' || typeof o.s !== 'number' || !(o.s > 0) || !o.tracks || typeof o.tracks !== 'object') return null
  const tracks: Partial<Record<TrackId, Key[]>> = {}
  for (const c of [...CHANNELS, ...TOUCHES]) {
    const l = (o.tracks as Record<string, unknown>)[c]
    if (!Array.isArray(l)) continue
    const keys = tidyTrack(c, l.filter((k): k is Key => !!k && typeof k.t === 'number' && typeof k.v === 'number').map((k) => ({ t: k.t, v: k.v, e: EASES.includes(k.e as Ease) ? k.e : undefined })), reach)
    if (keys.length) tracks[c] = keys
  }
  const amp = typeof o.amp === 'number' && o.amp >= 0 && o.amp <= 100 && o.amp !== PLAIN ? { amp: o.amp } : {}
  const off = Array.isArray(o.touch) && o.touch.length === 3 && o.touch.every((v) => Number.isFinite(v)) ? (o.touch as number[]).map((v) => Math.min(TOUCH_MOST, Math.max(-TOUCH_MOST, v))) : null
  return { s: Math.min(20, Math.max(0.1, o.s)), ...(o.loop ? { loop: true } : {}), tracks, ...amp, ...(off?.some((v) => v) ? { touch: off as unknown as Touch } : {}) }
}
