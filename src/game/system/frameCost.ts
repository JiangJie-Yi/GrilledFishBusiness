/**
 * (item 1913, the owner's 「看能不能量的越細越好。然後一次呈現在那個 FPS 的顯示工具上」) What a frame's time goes on, and what the frames of the last while say of
 * the machine: scene/render/frameWatch times them, scene/render/fpsPanel shows them (BDD frame-cost). Before, the line along the top gave the frame rate
 * and the draws, and that a frame was slow; not what of it was.
 *
 * A frame is the time from one's start to the next one's. What the page itself did in it is shared out among PARTS, the rest it stood waiting (`waitOf`):
 * for the screen, if it's quick enough, else for the browser to have sent the last one's draws on. The graphics card works alongside, on the frame before:
 * its time is told apart, not added.
 *
 * The game's own: every working of the shop for the frame (`run`), where everything is worked out (`place`), what the scene does before it's drawn (`hooks`), and
 * what's in view picked out and put in order (`pick`). Then what's drawn, by what it is. Then the page's: laid out and painted (`paint`), and what of it React
 * draws again (`redraw`)
 */
export const PARTS = ['run', 'place', 'hooks', 'pick', 'shadow', 'things', 'people', 'thingInk', 'peopleInk', 'clear', 'pictures', 'paint', 'redraw'] as const
export type PartName = (typeof PARTS)[number]
/** each one's place among them */
export const PART = Object.fromEntries(PARTS.map((k, i) => [k, i])) as Record<PartName, number>
/** the six they're shown as (a colour each), and which of the card's four spells (GPU_SPELLS) is theirs, if any */
export const FAMILIES = [
  { id: 'game', of: ['run', 'place', 'hooks', 'pick'], gpu: -1 },
  { id: 'shadow', of: ['shadow'], gpu: 0 },
  { id: 'solid', of: ['things', 'people'], gpu: 1 },
  { id: 'ink', of: ['thingInk', 'peopleInk'], gpu: 2 },
  { id: 'clear', of: ['clear', 'pictures'], gpu: 3 },
  { id: 'page', of: ['paint', 'redraw'], gpu: -1 },
] as const satisfies readonly { id: string; of: readonly PartName[]; gpu: number }[]
export type FamilyId = (typeof FAMILIES)[number]['id']
export const GPU_SPELLS = 4
/** which of the card's spells a part's drawn in (-1: nothing's drawn in it) */
export const SPELL_OF: readonly number[] = PARTS.map((p) => FAMILIES.find((f) => (f.of as readonly string[]).includes(p))!.gpu)

/** what a frame has at 60 a second (ms) */
export const FRAME_MS = 1000 / 60
/** how many frames are kept (ten seconds of them at 60 a second) */
export const KEEP = 600
/** what's come new in a frame, that it's slow for the first time: programs compiled, pictures and shapes sent to the card */
export const NEWS = ['programs', 'pictures', 'shapes'] as const

/** the last KEEP frames, round and round: how long each was (ms), when it ended (ms), what of it went on each part, what was new in it */
export type Run = { n: number; ms: Float32Array; at: Float64Array; parts: Float32Array; news: Uint16Array }
export const newRun = (): Run => ({ n: 0, ms: new Float32Array(KEEP), at: new Float64Array(KEEP), parts: new Float32Array(KEEP * PARTS.length), news: new Uint16Array(KEEP * NEWS.length) })
export function addFrame(r: Run, ms: number, at: number, parts: ArrayLike<number>, news: ArrayLike<number>) {
  const i = r.n++ % KEEP
  r.ms[i] = ms; r.at[i] = at
  for (let k = 0; k < PARTS.length; k++) r.parts[i * PARTS.length + k] = parts[k]
  for (let k = 0; k < NEWS.length; k++) r.news[i * NEWS.length + k] = Math.max(0, news[k])
}
/** what of a frame the page spent on a family; all it did in it; and what it stood waiting */
export function familyMs(parts: ArrayLike<number>, f: number, from = 0) {
  let sum = 0
  for (const p of FAMILIES[f].of) sum += parts[from + PART[p]]
  return sum
}
export function busyMs(parts: ArrayLike<number>, from = 0) {
  let sum = 0
  for (let k = 0; k < PARTS.length; k++) sum += parts[from + k]
  return sum
}
export const waitOf = (ms: number, parts: ArrayLike<number>, from = 0) => Math.max(0, ms - busyMs(parts, from))

/** the frames a second that the slowest of these come to (one in a hundred of them, one at the least): what's felt as a stutter, which the average hides */
export function lowFps(ms: ArrayLike<number>, share = 0.01) {
  if (!ms.length) return 0
  const s = Float32Array.from(ms).sort(), n = Math.max(1, Math.round(s.length * share))
  let sum = 0
  for (let i = s.length - n; i < s.length; i++) sum += s[i]
  return (1000 * n) / sum
}

/** the slowest frame of the last `within` ms: how long, how long ago, the families that took the most of it (ms; none that took under a tenth of it), and what
 * came new in it. Waiting is one of them ('wait'): the card or the browser held it up, not the page */
export type Worst = { ms: number; ago: number; by: { id: FamilyId | 'wait'; ms: number }[]; news: number[] }
export function worstOf(r: Run, now: number, within = 10000): Worst | null {
  let w = -1
  for (let i = 0; i < Math.min(r.n, KEEP); i++) if (now - r.at[i] <= within && (w < 0 || r.ms[i] > r.ms[w])) w = i
  if (w < 0) return null
  const from = w * PARTS.length, ms = r.ms[w]
  const by: Worst['by'] = FAMILIES.map((f, k) => ({ id: f.id, ms: familyMs(r.parts, k, from) }))
  by.push({ id: 'wait', ms: waitOf(ms, r.parts, from) })
  return { ms, ago: now - r.at[w], by: by.filter((b) => b.ms >= ms / 10).sort((a, b) => b.ms - a.ms).slice(0, 3), news: NEWS.map((_, k) => r.news[w * NEWS.length + k]) }
}

/**
 * What holds it up, by the average frame: nothing (`fine`); it's been too slow and is held to 30 a second (`held`, game/system/framePace); the page's own work
 * (`cpu`) or the card's (`gpu`), whichever is the longer once one of them won't go in a frame; or neither (`sending`): both have time to spare and it's still
 * slow, so it's the browser between them, passing each draw on to the card (its own process, out of the page's sight: the fewer the draws, the less of it)
 */
export type HeldUp = 'fine' | 'held' | 'cpu' | 'gpu' | 'sending'
export const FINE_FPS = 57
/** this much of a frame's time taken: as good as all of it (the rest of the browser's to be had out of it too) */
const FULL = 0.9
export function heldUpBy(s: { fps: number; cpu: number; gpu: number | null; held: boolean }): HeldUp {
  if (s.held) return 'held'
  if (s.fps >= FINE_FPS) return 'fine'
  const g = s.gpu ?? 0
  if (Math.max(s.cpu, g) >= FULL * FRAME_MS) return s.cpu >= g ? 'cpu' : 'gpu'
  return 'sending'
}

/**
 * How it goes from near by, from a little way off and from afar, each with the camera at rest and on the move apart (the owner's 「遠的時候比較順、近的時候有點
 * 卡」: the average alone looked much the same). At rest the still room isn't drawn again (scene/render/keptRoom), so the two are nothing alike
 */
export const NEAR_M = 5, FAR_M = 12
export const ZONES = ['near', 'middle', 'far'] as const
export type Zone = (typeof ZONES)[number]
export const zoneOf = (metres: number): number => (metres < NEAR_M ? 0 : metres <= FAR_M ? 1 : 2)
/** how long the frames have been, a count for each half a millisecond: an evening of them in no more room than a second's */
export type Tally = { n: number; sum: number; bins: Uint32Array }
const BIN_MS = 0.5, BINS = 500
export const newTally = (): Tally => ({ n: 0, sum: 0, bins: new Uint32Array(BINS) })
export function tally(t: Tally, ms: number) { t.n++; t.sum += ms; t.bins[Math.min(BINS - 1, Math.floor(ms / BIN_MS))]++ }
/** a tally's average, and its slowest one in a hundred's (frames a second); null till there's a second's worth of them */
export function tallied(t: Tally): { fps: number; low: number } | null {
  if (t.n < 60) return null
  let left = Math.max(1, Math.round(t.n * 0.01)), sum = 0
  const n = left
  for (let b = BINS - 1; b >= 0 && left > 0; b--) { const k = Math.min(left, t.bins[b]); sum += k * (b + 0.5) * BIN_MS; left -= k }
  return { fps: (1000 * t.n) / t.sum, low: (1000 * n) / sum }
}
