/**
 * The feelings acted out (item 1827, the owner's 「表情變化不太明顯，請做得活潑一點」): when one's begun, how long it's held, when it's let go, and
 * what the figure's doing at any moment of it (data/moodActs has the acts themselves and how big they are). Everyone's: the owner, the staff,
 * the customers. Pure numbers; the figures lay them over what they're doing (scene/people/moodPose), nobody's work waits for them.
 */
import { ACT_CHANNELS, actFelt, far, HEAD_BACK, HELD_FACE, MOOD_ACTS, tense, TO_SIGHT, WHOLE, type ActChannel, type ActFace, type ActMood, type ActPose, type Beat } from '@/data/moodActs'

/** one's acting, kept from frame to frame: what (none: nothing), since when (s), how long it's held (s), how big theirs is; what they feel as
 * last heard; when each was last acted out */
export type ActState = { mood: ActMood | null; at: number; hold: number; size: number; want: ActMood | null; last: Partial<Record<ActMood, number>>
  /** the pose cut into by another feeling, and since when: gone over from in CUT_S */
  from: ActPose; cutAt: number
  /** whether what they feel was a thing of its own as last heard (stepAct's `news`) */
  news: boolean
  /** let go of (endAct): not held on any longer, though they feel it still */
  left: boolean
  /** (item 1918: the character panel's) the glad face that's picked, where it's not the laugh the act comes to: made instead of it, its own tension on
   * the act */
  as?: 'happy' | 'proud' | null }
export const restPose = (): ActPose => Object.fromEntries(ACT_CHANNELS.map((c) => [c, 0])) as ActPose
export const newAct = (): ActState => ({ mood: null, at: 0, hold: 0, size: 1, want: null, last: {}, from: restPose(), cutAt: -1e9, news: false, left: false })
/** (item 1918) how strongly it's acted, as the expression it comes to is set (moodActs' TENSION): 1 as it is */
export const tenseOf = (s: ActState) => (s.mood ? tense(s.as ?? actFelt(s.mood, s.size)) : 1)

/** how long one act takes to go over into another that cuts in (s) */
export const CUT_S = 0.09
/** how long getting into it takes, and letting it go (s) */
export const inS = (m: ActMood) => MOOD_ACTS[m].in[MOOD_ACTS[m].in.length - 1].t
export const outS = (m: ActMood) => MOOD_ACTS[m].out[MOOD_ACTS[m].out.length - 1].t
/** how long it's held (s), at least and at most: a whole number of its rounds (a stamp, a sob isn't cut off half way) */
export function holdOf(m: ActMood): [number, number] {
  const a = MOOD_ACTS[m], k = far('hold'), r = (s: number) => Math.max(1, Math.round((s * k) / a.loop.s)) * a.loop.s
  return [r(a.hold[0]), r(a.hold[1])]
}
/** all of it, from the start to back at rest (s) */
export const actS = (s: ActState) => (s.mood ? inS(s.mood) + s.hold + outS(s.mood) : 0)

/**
 * A frame of it, `now` (s): `want` what they feel just now (null nothing to act out). One begins as it comes over them, never as it goes on
 * (they've had it out: their face has the rest of it), nor the same again within its `again`; it's held while it goes on, up to its most, and
 * a stronger one cuts in. `size` how big theirs is (each a little their own). `news`: a thing of its own, once, whatever they've been letting out up
 * to then (walking out over the wait, after grumbling at it: held back by the grumble's `again`, half of them walked out acting nothing; an expression
 * pressed in the character viewer, back and forth between two of them).
 */
export function stepAct(s: ActState, want: ActMood | null, now: number, size = 1, news = false) {
  if (s.mood && now - s.at >= actS(s)) s.mood = null
  // (item 1918: set to none of it: nothing to act out)
  if (want && tense(s.as ?? actFelt(want, size)) <= 0) want = null
  const was = s.want, fresh = !!want && news && (!s.news || want !== was)
  s.want = want
  // (heard only as it's come over them: `act` keeps it from them a moment)
  s.news = !!want && news
  if (want && (want !== was || fresh)) {
    if (!fresh && want === s.mood) return
    const last = s.last[want] ?? -1e9
    if (!fresh && now - last < MOOD_ACTS[want].again) return
    beginAct(s, want, now, size)
    return
  }
  // (still at it: held on, a round at a time; not once it's been let go of (endAct): given its next round the very next frame, it went on as before; nor
  // once they're coming back from it: heard again just then, they were back in the middle of it from one frame to the next)
  if (s.mood && want === s.mood && !s.left) {
    const [, most] = holdOf(s.mood), held = now - s.at - inS(s.mood)
    if (held > s.hold - 0.1 && held < s.hold + 0.05 && s.hold + 1e-6 < most) s.hold = Math.min(most, s.hold + MOOD_ACTS[s.mood].loop.s)
  }
}
/** begun at once, whatever they're at (and gone over into from what they were acting) */
export function beginAct(s: ActState, mood: ActMood, now: number, size = 1) {
  poseAt(s, now, s.from)
  s.cutAt = s.mood ? now : -1e9
  s.mood = mood
  s.at = now
  s.hold = holdOf(mood)[0]
  s.size = size
  s.left = false
  s.last[mood] = now
}
/** let go now, whatever's left of it (they've gone off to do something that wants all of them; another's matters more just now, moodStage) */
export function endAct(s: ActState, now: number) {
  if (!s.mood) return
  s.left = true
  const i = inS(s.mood)
  s.hold = Math.min(s.hold, Math.max(0, now - s.at - i))
}

/** a head thrown back by `a` (radians), less and less of it the nearer it gets to as far as it goes: no gap over the collar */
const NEAR = 0.1
const thrown = (a: number) => (a < NEAR - HEAD_BACK ? -(HEAD_BACK - NEAR + NEAR * Math.tanh((-a - HEAD_BACK + NEAR) / NEAR)) : a)
const ease = (e: Beat['e'], k: number) => (e === 'snap' ? 1 - (1 - k) ** 3 : e === 'fall' ? k * k : k * k * (3 - 2 * k))
const REST: Beat = { t: 0 }
const HELD = restPose()
const of = (b: Partial<ActPose>, c: ActChannel) => b[c] ?? 0
/** between two moments of an act, `k` of the way */
function mix(a: Partial<ActPose>, b: Beat, k: number, out: ActPose) {
  const e = ease(b.e, k)
  for (const c of ACT_CHANNELS) out[c] = of(a, c) + (of(b, c) - of(a, c)) * e
}
/** the loop at `u` (0..1 round it) */
function loopAt(m: ActMood, u: number, out: ActPose) {
  const l = MOOD_ACTS[m].loop.beats, n = l.length
  let i = 0
  while (i + 1 < n && l[i + 1].t <= u) i++
  const a = l[i], b = l[(i + 1) % n], end = i + 1 < n ? b.t : 1 + l[0].t
  mix(a, b, Math.min(1, Math.max(0, (u - a.t) / Math.max(1e-6, end - a.t))), out)
}
/** what they're doing at `now` (s), written into `out`; false once it's over (all of it at rest) */
export function poseAt(s: ActState, now: number, out: ActPose): boolean {
  const m = s.mood, t = now - s.at
  if (!m || t >= actS(s)) { for (const c of ACT_CHANNELS) out[c] = 0; return false }
  const a = MOOD_ACTS[m], tin = inS(m)
  if (t < tin) {
    let i = 0
    while (a.in[i].t <= t) i++
    const p = i ? a.in[i - 1] : REST
    mix(p, a.in[i], (t - p.t) / Math.max(1e-6, a.in[i].t - p.t), out)
  } else if (t < tin + s.hold) loopAt(m, ((t - tin) / a.loop.s) % 1, out)
  else {
    // (from wherever its round was)
    loopAt(m, (s.hold / a.loop.s) % 1, HELD)
    const u = t - tin - s.hold
    let i = 0
    while (i < a.out.length - 1 && a.out[i].t <= u) i++
    const p = i ? a.out[i - 1] : null
    mix(p ?? HELD, a.out[i], Math.min(1, (u - (p?.t ?? 0)) / Math.max(1e-6, a.out[i].t - (p?.t ?? 0))), out)
  }
  // (as big as the shop's have it, and theirs; the wash and the rest its own, less of it held in (item 1901); as strongly as it's set (item 1918))
  const T = tenseOf(s), k = far('body') * s.size * T, w = far('tint') * (s.size < WHOLE ? s.size : 1) * T
  for (const c of ACT_CHANNELS) out[c] = c === 'tint' ? Math.min(1, out[c] * w) : out[c] * k
  out.nod = thrown(out.nod)
  // (cut into: over from what they were doing)
  const c = (now - s.cutAt) / CUT_S
  if (c < 1) { const e = c * c * (3 - 2 * c); for (const ch of ACT_CHANNELS) out[ch] = s.from[ch] + (out[ch] - s.from[ch]) * e }
  return true
}
/** how long they take to come round to whoever's watching, and to turn back (s) */
export const ROUND_IN = 0.24
export const ROUND_OUT = 0.36
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** how far into it they are at `now` (0..1): round by the pop, back where they were as it's let go; round already, cut into from another */
export function roundAt(s: ActState, now: number): number {
  if (!s.mood) return 0
  const t = now - s.at, left = actS(s) - t, w = MOOD_ACTS[s.mood].turns
  return t < 0 || left <= 0 ? 0 : (s.cutAt === s.at ? 1 : smooth((t - (w?.from ?? 0)) / (w?.in ?? ROUND_IN))) * smooth(left / (w?.out ?? ROUND_OUT))
}
/** (item 1854) how far the whole of them's come round by then, `round` their head: a little behind it, where the act has the body follow */
export const bodyRound = (round: number, m: ActMood) => (MOOD_ACTS[m].follows ? round * round : round)
/** how far round from where they face whoever's watching is, as they go about at their act: `to` as it comes out this frame, by the way round nearest
 * the last frame's (`was`), so one with their back square to it keeps to the one shoulder, and past their back too, till too much is missed of their face
 * by it (`missedBy`) */
export const offFrom = (to: number, was: number): number => was + Math.atan2(Math.sin(to - was), Math.cos(to - was))
/** how far their head and the whole of them turn (radians, round to their left +) for one watching from `off` round from where they face: no further
 * than it takes to see their face; the head first, the rest of the way the whole of them, up to `spin`, and what's left of it over their shoulder.
 * Written into `out` */
export function toSight(off: number, spin: number, m: ActMood, out: { head: number; body: number }) {
  const all = Math.max(0, Math.abs(off) - TO_SIGHT.open), side = Math.sign(off)
  // (cross with someone, the whole of them stays more toward who it's at, their head alone turned the rest: with less of the way round for both the
  // owner telling one of them off from his fire was a red cheek and an ear)
  const a = MOOD_ACTS[m], body = a.follows ? Math.min(all * 0.25, a.follows) : Math.min(all - Math.min(all, TO_SIGHT.head), spin) * a.round
  out.head = side * Math.min(all - body, spin > 0 && !a.follows ? TO_SIGHT.back : a.back ?? TO_SIGHT.back)
  out.body = side * body
  return out
}
const LOOK = { head: 0, body: 0 }
/** how much of the way round to being seen their face is short of, turned as far as they go (radians) */
const shortOf = (off: number, spin: number, m: ActMood) => {
  toSight(off, spin, m, LOOK)
  // (item 1854: which shoulder and when is judged as if the neck went all the way, one that stops short (MoodAct's `back`) too: else it was from the one to
  // the other as soon as they'd their back to whoever's watching)
  const all = Math.max(0, Math.abs(off) - TO_SIGHT.open), body = Math.abs(LOOK.body)
  return all - Math.min(all - body, TO_SIGHT.back) - body
}
/** how much more of their face would be seen over the other shoulder, whoever's watching gone past their back (radians, 0 none: one stood free, the whole
 * of them following, has it seen by the same one till they're 70 degrees past; one walking, their head alone turned, misses the more of it the further) */
export function betterBy(off: number, spin: number, m: ActMood): number {
  const by = Math.abs(off)
  return by > Math.PI ? Math.max(0, shortOf(by, spin, m) - shortOf(2 * Math.PI - by, spin, m)) : 0
}
/** what's been missed of it by now (radians x seconds), `s` more gone by: none as soon as the one they look over is as good again */
export function missedBy(missed: number, off: number, spin: number, m: ActMood, s: number): number {
  const by = betterBy(off, spin, m)
  return by ? missed + by * s : 0
}
/** whether that's enough for them to look round by the other one (by the front, they get to it), `left` of it to go (s): their face the better seen facing
 * front already, a frame or two of it (`AT_ONCE`: not as a step of theirs puts them round and back); the front away from whoever's watching, not till
 * they've had only their profile for near enough a second (`IN_TIME`: on the way back to their place and turned to it, they've mostly got there by then,
 * room for the whole of them to follow), nor for a glimpse of it as it's all but over (`LEAST`) */
const AT_ONCE = 0.1, IN_TIME = 0.9, LEAST = 1.2
export function goesOver(missed: number, off: number, spin: number, m: ActMood, left: number): boolean {
  return 2 * Math.PI - Math.abs(off) < TO_SIGHT.open + shortOf(off, spin, m) ? missed > AT_ONCE : missed > IN_TIME && left > LEAST
}
/** the face at `now` (s): the last one said by then; null when nothing's acted out, or as it's all but over (their own again). Held in (item 1901), the one short
 * of the shouting, the wailing */
export function faceAt(s: ActState, now: number): ActFace | 'proud' | null {
  const f = wholeFaceAt(s, now)
  if (f === 'laugh' && s.as) return s.as
  return f && s.size < WHOLE ? HELD_FACE[f] ?? f : f
}
function wholeFaceAt(s: ActState, now: number): ActFace | null {
  const m = s.mood, t = now - s.at
  if (!m || t >= actS(s)) return null
  const a = MOOD_ACTS[m], tin = inS(m)
  if (t < tin) {
    // (each one's from as it sets off for that moment)
    let f: ActFace | null = null
    for (let i = 0; i < a.in.length; i++) { if (i && a.in[i - 1].t > t) break; f = a.in[i].face ?? f }
    return f
  }
  const round = (u: number) => {
    let f: ActFace | null = null
    for (let i = a.loop.beats.length - 1; i >= 0 && !f; i--) if (a.loop.beats[i].t <= u + 1e-6) f = a.loop.beats[i].face ?? null
    if (!f) for (let i = a.loop.beats.length - 1; i >= 0 && !f; i--) f = a.loop.beats[i].face ?? null
    return f ?? a.in.reduce<ActFace | null>((x, b) => b.face ?? x, null)
  }
  if (t < tin + s.hold) return round(((t - tin) / a.loop.s) % 1)
  const u = t - tin - s.hold
  let f = round((s.hold / a.loop.s) % 1)
  for (let i = 0; i < a.out.length; i++) { if (i && a.out[i - 1].t > u) break; f = a.out[i].face ?? f }
  // (the last of it, their own face again)
  return u > outS(m) - 0.2 ? null : f
}
