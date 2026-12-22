// The acting laid over what a figure's doing (items 1828 and 1829, the owner's 「目前的動作太過拘束、死板」 and 「讓我可以自己編輯角色的動作」).
// What a job has a figure do (where they stand, where a hand has to be and when) stays the job's: this is only what goes over it, the body
// getting ready, giving way and coming back, the hands' path between one touch and the next. Each motion's a few tracks, a track a few
// keys (when in the motion, how much, how it's come to); the developer mode's editor changes the same keys (editor/MotionEditor), and the
// changes are kept in the browser and played in the shop. Pure numbers: scene/people puts them on the figures.

/**
 * What can be moved, in the figure's own frame (it stands about 0.97 tall, its front to +z):
 * `up` the body up (its height's share); `nod` it leant forward, `sway` to its right, `turn` round to its left (radians); `squash` pressed down
 * (0.1: a tenth shorter, and as much wider); `bend` and `twist` the same at the waist alone; a hand (`r` right, `l` left) out to its side,
 * up and forward (`rx`, `ry`, `rz`), and its wrist tipped up (`rw`, radians)
 */
export const CHANNELS = ['up', 'nod', 'sway', 'turn', 'squash', 'bend', 'twist', 'rx', 'ry', 'rz', 'rw', 'lx', 'ly', 'lz', 'lw'] as const
export type Channel = (typeof CHANNELS)[number]
/** how far each may go either way: past it a figure folds into itself, or its hand leaves its sleeve */
export const REACH: Record<Channel, number> = { up: 0.12, nod: 0.6, sway: 0.4, turn: 0.9, squash: 0.25, bend: 0.6, twist: 0.7, rx: 0.3, ry: 0.4, rz: 0.3, rw: 1.4, lx: 0.3, ly: 0.4, lz: 0.3, lw: 1.4 }
/** the hands' channels: let go to nothing as a hand's at what it's touching (actAt's `free`) */
const HANDS: ReadonlySet<Channel> = new Set(['rx', 'ry', 'rz', 'rw', 'lx', 'ly', 'lz', 'lw'])

/** how a key's come to from the one before: `soft` eased at both ends, `snap` quick off and settling, `over` past it and back, `even` steady,
 * `hold` the one before kept till this one's time */
export type Ease = 'soft' | 'snap' | 'over' | 'even' | 'hold'
export const EASES: readonly Ease[] = ['soft', 'snap', 'over', 'even', 'hold']
/** a key: when (0 the motion's start .. 1 its end), how much, and how it's come to (`soft` if not said) */
export type Key = { t: number; v: number; e?: Ease }
export type Track = readonly Key[]
/** a motion: how long it's played over (s, by itself in the editor; a job plays it over its own time), whether it goes round, its tracks */
export type Motion = { s: number; loop?: boolean; tracks: Partial<Record<Channel, Track>> }
/** what a motion comes to at a moment: every channel's amount */
export type Acting = Record<Channel, number>
export const stillActing = (): Acting => Object.fromEntries(CHANNELS.map((c) => [c, 0])) as Acting

/** how far on (0..1, `over` a little past) at `k` of the way between two keys */
export function easeOf(e: Ease, k: number) {
  if (k <= 0) return 0
  if (k >= 1) return 1
  if (e === 'even') return k
  if (e === 'hold') return 0
  if (e === 'snap') return 1 - (1 - k) ** 3
  if (e === 'over') { const c = 1.9, u = k - 1; return 1 + (c + 1) * u ** 3 + c * u ** 2 }
  return k * k * (3 - 2 * k)
}

/** a track's amount at `t` (0..1): before its first key and after its last, theirs; round from the last to the first in a motion that loops */
export function trackAt(track: Track, t: number, loop = false) {
  const n = track.length
  if (!n) return 0
  const first = track[0], last = track[n - 1]
  if (n === 1) return first.v
  if (t < first.t || t >= last.t) {
    if (!loop) return t < first.t ? first.v : last.v
    const gap = 1 - last.t + first.t
    if (gap <= 1e-6) return first.v
    return last.v + (first.v - last.v) * easeOf(first.e ?? 'soft', (t >= last.t ? t - last.t : t + 1 - last.t) / gap)
  }
  let i = 1
  while (track[i].t <= t) i++
  const a = track[i - 1], b = track[i]
  return a.v + (b.v - a.v) * easeOf(b.e ?? 'soft', b.t - a.t < 1e-6 ? 1 : (t - a.t) / (b.t - a.t))
}

/**
 * What the motion `m` comes to at `t` (0..1), written into `out` (nothing made: it's asked for every frame): `amp` how big this time (each time a
 * little different, sizeOf); `free`, how free the hands are (0 as they touch something: they're exactly where the job has them then)
 */
export function actAt(m: Motion, t: number, out: Acting, amp = 1, free = 1): Acting {
  const u = m.loop ? t - Math.floor(t) : Math.min(1, Math.max(0, t))
  for (const c of CHANNELS) {
    const tr = m.tracks[c]
    const v = tr && tr.length ? trackAt(tr, u, m.loop) * amp * (HANDS.has(c) ? free : 1) : 0
    out[c] = Math.max(-REACH[c], Math.min(REACH[c], v))
  }
  return out
}

/** how big and how quick the `n`th time someone (`who`, a number of theirs) does it is, against the usual: 0.85..1.2 as big, 0.92..1.1 as long.
 * The same time of it always the same (a frame's asked again) */
export function sizeOf(who: number, n: number) {
  const u = (k: number) => { const x = Math.sin(who * 127.1 + n * 311.7 + k * 74.7) * 43758.5453; return x - Math.floor(x) }
  return { amp: 0.85 + 0.35 * u(1), slow: 0.92 + 0.18 * u(2) }
}

/** a track put in order and kept in bounds: by time, no two keys at one moment, no amount past the channel's reach */
export function tidyTrack(c: Channel, keys: Track, reach: Record<Channel, number> = REACH): Key[] {
  const out: Key[] = []
  for (const k of [...keys].sort((a, b) => a.t - b.t)) {
    const t = Math.min(1, Math.max(0, k.t)), v = Math.min(reach[c], Math.max(-reach[c], k.v))
    if (!Number.isFinite(t) || !Number.isFinite(v)) continue
    const key: Key = k.e && k.e !== 'soft' ? { t, v, e: k.e } : { t, v }
    if (out.length && t - out[out.length - 1].t < 0.005) out[out.length - 1] = key
    else out.push(key)
  }
  return out
}

/** a motion read back from what the browser kept (or a pasted text): null if it isn't one; whatever in it makes no sense left out */
export function readMotion(x: unknown, reach: Record<Channel, number> = REACH): Motion | null {
  const o = x as { s?: unknown; loop?: unknown; tracks?: unknown } | null
  if (!o || typeof o !== 'object' || typeof o.s !== 'number' || !(o.s > 0) || !o.tracks || typeof o.tracks !== 'object') return null
  const tracks: Partial<Record<Channel, Key[]>> = {}
  for (const c of CHANNELS) {
    const l = (o.tracks as Record<string, unknown>)[c]
    if (!Array.isArray(l)) continue
    const keys = tidyTrack(c, l.filter((k): k is Key => !!k && typeof k.t === 'number' && typeof k.v === 'number').map((k) => ({ t: k.t, v: k.v, e: EASES.includes(k.e as Ease) ? k.e : undefined })), reach)
    if (keys.length) tracks[c] = keys
  }
  return { s: Math.min(20, Math.max(0.1, o.s)), ...(o.loop ? { loop: true } : {}), tracks }
}
