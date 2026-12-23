/**
 * (item 1529) When the customers do which of data/motions' actions (game/guests/motion plays them): as a thing happens to them, those of
 * them who would (each the same way every time, by their id: one who waves goodbye always does); now and then while they sit, none two at
 * once; and a toast with the one they came with as their drinks come, their first sip of them together.
 */

/** 0 to 1, the same for the same `id` and `salt` (murmur3's finaliser: neighbouring ids far apart) */
const share = (id: number, salt: number) => {
  let x = Math.imul(id ^ Math.imul(salt, 0x9e3779b9), 0x85ebca6b)
  x ^= x >>> 13
  x = Math.imul(x, 0xc2b2ae35)
  x ^= x >>> 16
  return (x >>> 0) / 4294967296
}

/** of the children and the grown-ups, how many: bow back to the welcome as they come in; wave goodbye to the staff's thanks; put a hand up
 * for the staff as they give their order; stretch, full, before they go */
export const CUE_SHARE = {
  bow: { kid: 0.2, grown: 0.55 },
  wave: { kid: 0.9, grown: 0.35 },
  raise: { kid: 0.6, grown: 0.75 },
  stretch: { kid: 0.5, grown: 0.35 },
} as const
const SALT = { bow: 11, wave: 13, raise: 17, stretch: 19 } as const
/** whether `id` (a child or not) does `cue` */
export const doesCue = (id: number, cue: keyof typeof CUE_SHARE, kid: boolean) => share(id, SALT[cue]) < CUE_SHARE[cue][kid ? 'kid' : 'grown']

/** their order said back by the staff, a nod to it (most of them): when, after it's begun (ms), its words out (game/world/speechPace) */
export const NOD_SHARE = 0.75
export const nodsToEcho = (id: number) => share(id, 23) < NOD_SHARE
/** the one they came with answering them: a laugh if it's a funny one (data/lines' pairTalk says who laughs), else now and then a nod
 * along (the `n`th of their exchanges) */
export const AGREE_SHARE = 0.45
export const nodsAlong = (id: number, n: number) => share(id * 31 + n, 29) < AGREE_SHARE

/** the shop's time (game seconds) the `id`th customer's idle action `salt` falls at in the window `t` is in: windows `every` long, each
 * once, at a share of the window by their id (the golden ratio's steps: neighbouring ids spread through it, not two together) and the
 * window's number (each window somewhere else), in its middle eight tenths (one window's and the next's at least two tenths apart) */
export function idleAt(id: number, salt: number, every: number, t: number): number {
  const n = Math.floor(t / every), u = id * 0.6180339887 + share(n, salt)
  return (n + 0.1 + 0.8 * (u - Math.floor(u))) * every
}
/** the deep night's yawns, sat with nothing to do and sleepy (FolkFigure's `sleepy`): about one every YAWN_EVERY game seconds each */
export const YAWN_EVERY = 70
/** sat waiting a while for their food and getting cross (FolkFigure's `fume` between CRANE_FUME, item 347's patience): up to look over
 * the bar for the kitchen about every CRANE_EVERY game seconds */
export const CRANE_EVERY = 28
export const CRANE_FUME = [0.3, 0.8] as const
export const YAWN_SALT = 31
export const CRANE_SALT = 37

// ---- the toast

/** (乾杯) the first sip of a pair's drinks together: the sip paused as the drink's up off the bar (TOAST_K of it) for TOAST_S of the shop's
 * seconds, the toast played through the pause (data/motions' cheers), then drunk */
// (item 1868: 0.26 of the sip's time as it was; the same moment of it in its longer one: game/guests/gulp's sipShare has it 0.26 of the way)
export const TOAST_K = 0.187
export const TOAST_S = 1.6
/** a sip's share `raw` seconds into it (`sipS` its own length), held at TOAST_K through a toast */
export function toastSipK(raw: number, sipS: number, toast: boolean): number {
  if (!toast) return raw / sipS
  const at = TOAST_K * sipS
  return raw < at ? raw / sipS : raw < at + TOAST_S ? TOAST_K : (raw - TOAST_S) / sipS
}
/** how far through the toast's pause `raw` seconds into the sip is (0 to 1; -1 not in it) */
export function toastK(raw: number, sipS: number): number {
  const at = TOAST_K * sipS
  return raw >= at && raw < at + TOAST_S ? (raw - at) / TOAST_S : -1
}
/** a toast let go of `raw` seconds into the sip (one of them called away): what to take off its time for the sip to go on from where it
 * stands, the pause so far (a sip let go of part way through, it jumped on by that much) */
export const toastLetGo = (raw: number, sipS: number) => Math.max(0, Math.min(TOAST_S, raw - TOAST_K * sipS))
/** a sip's length, a toast's pause and all */
export const sipLength = (sipS: number, toast: boolean) => sipS + (toast ? TOAST_S : 0)
/** the word said with it, a little into the pause (by the one who opens it; the other's a beat after) */
export const TOAST_SAY = 0.12
export const TOAST_ANSWER = 0.42

/** each of a pair as far as a toast goes: a drink at their place, toasted already this visit, a sip under way, their hands busy (their
 * phone or what they read, their hands together for their food, wiping their mouth to go) */
export type ToastSide = { drink: boolean; toasted: boolean; sipping: boolean; busy: boolean }
/** whether the two toast now: both with a drink, neither yet, neither in a sip, neither's hands busy */
export const toastsNow = (a: ToastSide, b: ToastSide) => a.drink && b.drink && !a.toasted && !b.toasted && !a.sipping && !b.sipping && !a.busy && !b.busy
type Pt = { x: number; y: number; z: number }
/** one of a pair as their drinks go out to meet: where theirs would go out to on its own, their right shoulder, how far that arm reaches (all
 * the world's) */
export type ToastReach = { at: Pt; sh: Pt; r: number }
const into = (p: Pt, o: ToastReach) => {
  const dx = p.x - o.sh.x, dy = p.y - o.sh.y, dz = p.z - o.sh.z, d = Math.hypot(dx, dy, dz)
  if (d > o.r) { const k = o.r / d; p.x = o.sh.x + dx * k; p.y = o.sh.y + dy * k; p.z = o.sh.z + dz * k }
}
/** where two drinks meet in a toast: half way between where each would go on its own, then into the reach of each by turns (`a` the lower id's,
 * so both work out the same place). Half way was out of one's reach on two stools side by side, their drinks 22 cm short of each other
 * (tests/e2e/_toast1529); out of reach of both whichever way, as near as the two come */
export function toastMeet<T extends Pt>(out: T, a: ToastReach, b: ToastReach): T {
  out.x = (a.at.x + b.at.x) / 2; out.y = (a.at.y + b.at.y) / 2; out.z = (a.at.z + b.at.z) / 2
  for (let i = 0; i < 8; i++) { into(out, a); into(out, b) }
  return out
}
