/**
 * (item 1635, the owner's 「當負債變得嚴重的時候，老闆說話會開始變緊張，且睡覺容易失眠。」, a shot of the cash top right at NT$-27,922 in its
 * deep red) The owner deep in the red is a worried man. The red as the owner drew its lines (item 1363, game/money/debt): from NT$-10,000
 * down, the deep red, is where it's bad; how worried he is goes up from there to whole at NT$-50,000 (WORRY.full) and stays whole past it.
 * (And the old Origin window's item 1645, the owner's 「當營運資金已經見底了，員工都會瞎等? 老闆還是再說一樣的話。」, a shot at NT$-9,974, just
 * short of the deep red: he's worried as soon as he's in the red at all, hardly at first, more and more down to the deep red's line, where
 * he's as worried as he was at it before: no jump at the line.)
 * - What he says comes out nervous: now and then a stammer on its first word (這、這個…, そ、そうだな, Th-This…; a line starting on a
 *   kanji, え、えっと…… before it), now and then trailing off (。 or ！ at its end gone to ……), more of them the deeper he's in; and among
 *   his round's words, now and then a worry of the money (data/worryLines) in place of one. What he says to his customers (a welcome, his
 *   thanks: shops/grill/crewTalk's) is said as ever: he holds himself together in front of them.
 * - He lies awake: most nights that deep in it (sleeplessNight), down under the quilt alone he doesn't drop off. Eyes open, over onto his
 *   side and back far more often than asleep (RESTLESS_TOSS), a sigh or a word of it every so often, up on his elbows a while and back down;
 *   asleep at last after so long (awakeFor), longer the deeper he's in. Lying awake rests him as lying down does, not as sleep
 *   (game/staff/bossStamina's bossRest: his bed's 'laying' meanwhile, not 'asleep'). Wanted meanwhile (the shop, a call), up he gets.
 * Pure but for BOSS_RESTLESS, his lying awake as it is: staff/Boss works it out (downstairs on his futon, or up in the room upstairs alone),
 * rooms/DormRoom draws him so up there.
 */
import { keep } from '@/game/system/hotKeep'
import { DEEP_DEBT } from '@/game/money/debt'
import type { BossNow } from '@/data/bossLines'
import type { WorryNow } from '@/data/worryLines'
import { TOSS, type TossNow } from './sleepTurn'

export const WORRY = {
  /** how worried at the deep red's line (NT$-10,000; short of it, as much less as he owes less: item 1645), and the debt from which he's
   * wholly so */
  from: 0.3, full: 50_000,
  /** of his words, how many come out with a stammer: at the line, and wholly worried */
  stammer: [0.3, 0.6] as const,
  /** of those ending 。 or ！ (! or .), how many trail off …… (...) */
  trail: [0.2, 0.45] as const,
  /** of his round's words, how many are a worry of the money in their place */
  worry: [0.2, 0.45] as const,
  /** of his nights alone, how many he lies awake */
  sleepless: [0.45, 0.9] as const,
  /** how long he lies awake (s; the game's minutes, as its clock goes at 1×): at the line, and wholly worried; so much either way at random
   * (of it) */
  awake: [45, 110] as const, spread: 0.25,
  /** a sigh or a word as he lies awake, every so long (s); up on his elbows every so long (s), and for how long (s) */
  sigh: [10, 18] as const, sitEvery: [22, 38] as const, sitFor: [4, 6.5] as const,
  /** how long he takes coming up onto his elbows and going back down (s); how far up he comes (of sitting up) */
  sitMove: 0.9, elbows: 0.4,
  /** how long his eyes go wide as he comes up onto his elbows (s: a thought of the money's jolted him) */
  jolt: 1.3,
}

/** how worried he is at `cash` in hand as it's shown top right (whole dollars, as game/money/debt's): none out of the red, up from nothing
 * to WORRY.from at the deep red's line as he owes more, whole from WORRY.full down */
export function debtWorry(cash: number): number {
  const owed = -Math.round(cash)
  if (owed <= 0) return 0
  if (owed < DEEP_DEBT) return WORRY.from * owed / DEEP_DEBT
  return WORRY.from + (1 - WORRY.from) * Math.min(1, (owed - DEEP_DEBT) / (WORRY.full - DEEP_DEBT))
}

/** a share of `range` as worried as `w` (debtWorry): its first at the deep red's line, its second wholly worried; short of the line, less
 * of its first the less worried; none when he isn't */
export function byWorry(range: readonly [number, number], w: number) {
  if (w <= 0) return 0
  if (w < WORRY.from) return range[0] * (w / WORRY.from)
  const k = Math.min(1, (w - WORRY.from) / (1 - WORRY.from))
  return range[0] + (range[1] - range[0]) * k
}

type Lang = 'zh' | 'ja' | 'en'
const KANA = /[ぁ-ゖァ-ヺ]/
const LETTER = /\p{L}/u
/** what a line may start with before its first word: an ellipsis, a bracket */
const LEAD = /^(?:……|…|\.\.\.|「|『|（|\()*/

/**
 * One of his lines as he'd say it `w` worried (debtWorry): `r1` (0..1) whether it comes out with a stammer on its first word, `r2` whether it
 * trails off at its end. Not worried, as it is. His worries of the money (data/worryLines) are written as he says them: not through this
 */
export function nervousLine(text: string, lang: Lang, w: number, r1: number, r2: number): string {
  if (w <= 0 || !text) return text
  let out = text
  if (r1 < byWorry(WORRY.stammer, w)) {
    const lead = LEAD.exec(out)?.[0] ?? '', rest = out.slice(lead.length), c = rest[0]
    if (c && LETTER.test(c)) {
      if (lang === 'en') out = `${lead}${c}-${rest}`
      else if (lang === 'ja') out = KANA.test(c) ? `${lead}${c}、${rest}` : `${lead}え、えっと……${rest}`
      else out = `${lead}${c}、${rest}`
    }
  }
  if (r2 < byWorry(WORRY.trail, w)) {
    if (lang === 'en') out = out.replace(/[.!](?=["'”’)]*$)/, '...')
    else out = out.replace(/[。！](?=[」』）)]*$)/, '……')
  }
  return out
}

/** whether one of his round's words is a worry of the money in its place, `w` worried (`r` 0..1) */
export const worryDue = (w: number, r: number) => r < byWorry(WORRY.worry, w)

/**
 * What's so for his worries of the money (data/worryLines' cues): `cash` as it's shown top right; `hands` his staff on the books (their pay
 * owed with it in the red, item 1645); `open` the shop open, `idle` shut in its hours (the rent owed all the same); `bn` what's so as he
 * mutters (data/bossLines' BossNow: customers in or none, the last day's closing sheet)
 */
export function worryNow(cash: number, hands: number, open: boolean, idle: boolean, bn: BossNow): WorryNow {
  const owed = -Math.round(cash)
  return { crew: hands > 0 && owed > 0, open, guests: !!bn.guests, empty: open && !!bn.empty, idle: !open && idle, lostLast: !!bn.lostLast,
    lostRun: !!bn.lostRun, deep: owed >= DEEP_DEBT, sunk: owed >= WORRY.full }
}

/** whether tonight's a night he lies awake, `w` worried as he lies down alone (`r` 0..1) */
export const sleeplessNight = (w: number, r: number) => w > 0 && r < byWorry(WORRY.sleepless, w)

/** how long he lies awake (s), `w` worried (`r` 0..1: so much either way of it) */
export function awakeFor(w: number, r: number) {
  return byWorry(WORRY.awake, Math.max(w, WORRY.from)) * (1 + WORRY.spread * (2 * Math.min(1, Math.max(0, r)) - 1))
}

/** his turning over as he lies awake: far more often than asleep, and not as long on his side; a little quicker over, heaving more */
export const RESTLESS_TOSS = { ...TOSS, every: [3.5, 8] as const, hold: [3, 7] as const, move: 1.1, heave: 0.02 }

const between = (r: readonly [number, number], k: number) => r[0] + (r[1] - r[0]) * Math.min(1, Math.max(0, k))

/** lying awake as it stands: how long more till he's asleep (s), till his next sigh (s), till he's next up on his elbows (s), how long
 * he's been up on them this time (s, -1 lying) and how long he stays up this time (s) */
export type Restless = { left: number; sigh: number; sit: number; up: number; upFor: number }

/** a night lying awake begun, `w` worried; `r1` how long, `r2` his first sigh, `r3` the first time up on his elbows (0..1) */
export const restlessStart = (w: number, r1: number, r2: number, r3: number): Restless =>
  ({ left: awakeFor(w, r1), sigh: between(WORRY.sigh, r2) * 0.5, sit: between(WORRY.sitEvery, r3), up: -1, upFor: 0 })

/** what happens as he lies awake this frame: a sigh or a word, up onto his elbows, back down, asleep at last; or nothing */
export type RestlessBeat = 'sigh' | 'sit' | 'lie' | 'asleep' | null

/**
 * On `dt` seconds lying awake (`r` 0..1 for how long the next of what's just happened takes). Up on his elbows only on his back and settled
 * (`onBack`: not on his side, nor turning), else a moment later; up on them he stays up `upFor` and comes down before anything else; asleep
 * only lying down
 */
export function restlessOn(s: Restless, dt: number, r: number, onBack: boolean): RestlessBeat {
  s.left -= dt
  if (s.up >= 0) {
    s.up += dt
    if (s.up < s.upFor) return null
    s.up = -1
    s.sit = between(WORRY.sitEvery, r)
    return 'lie'
  }
  if (s.left <= 0) return 'asleep'
  s.sit -= dt
  if (s.sit <= 0) {
    if (!onBack) { s.sit = 0.5; return null }
    s.up = 0; s.upFor = between(WORRY.sitFor, r)
    s.sigh = Math.max(s.sigh, WORRY.sitMove + 1)
    return 'sit'
  }
  s.sigh -= dt
  if (s.sigh <= 0) { s.sigh = between(WORRY.sigh, r); return 'sigh' }
  return null
}

/** how far up on his elbows he is (0 lying .. 1 up as far as he comes), eased up over `sitMove` and back down over the last of it */
export function elbowsUp(s: Restless | null) {
  if (!s || s.up < 0) return 0
  const m = WORRY.sitMove, k = s.up < m ? s.up / m : s.up > s.upFor - m ? (s.upFor - s.up) / m : 1
  const t = Math.min(1, Math.max(0, k))
  return t * t * (3 - 2 * t)
}

/** his face lying awake: eyes wide a moment as he comes up onto his elbows (jolted by a thought of the money), else open and worn
 * ('tired': its lids heavy, the bags under them) */
export const restlessFace = (s: Restless | null): 'panic' | 'tired' => (s && s.up >= 0 && s.up < WORRY.jolt ? 'panic' : 'tired')

/**
 * Up on his elbows as it's drawn (the animator's beats over elbowsUp's plain ease): of coming up (sitMove), the first `gather` a breath
 * caught and his chin tucked, nothing up yet (the anticipation: his eyes gone wide first, restlessFace), then up quick and a touch past
 * (`over` of it) and back onto it; going down, all of it down by `land` before the end, his round body settling into the mattress in what's
 * left (the follow-through). `up` how far up (0 lying .. 1 up as far as he comes, past 1 a moment), `gather` and `land` 0..1. Into `out`
 */
export const ELBOWS = { gather: 0.2, over: 0.12, land: 0.25 }
export type ElbowsPose = { up: number; gather: number; land: number }
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t) }
/** eased up past 1 by `give` at three fifths of the way and back onto 1 (0 at 0, 1 at 1, no jump at either end) */
function overshoot(u: number, give: number) {
  const p = 0.6
  if (u <= 0) return 0
  if (u >= 1) return 1
  if (u < p) return (1 + give) * smooth(u / p)
  return 1 + give * (1 - smooth((u - p) / (1 - p)))
}
export function elbowsPose(s: Restless | null, out: ElbowsPose = { up: 0, gather: 0, land: 0 }): ElbowsPose {
  out.up = 0; out.gather = 0; out.land = 0
  if (!s || s.up < 0) return out
  const m = WORRY.sitMove
  if (s.up < m) {
    const k = s.up / m, g = ELBOWS.gather
    out.gather = k < g ? smooth(k / g) : 1 - smooth((k - g) / (1 - g) / 0.35)
    out.up = overshoot((k - g) / (1 - g), ELBOWS.over)
  } else if (s.up > s.upFor - m) {
    const j = clamp01((s.upFor - s.up) / m), l = ELBOWS.land
    out.up = smooth((j - l) / (1 - l))
    out.land = j < l ? Math.sin(Math.PI * (1 - j / l)) : 0
  } else out.up = 1
  return out
}

/** a sigh as he lies awake: a breath drawn in over `in` (s), let out slow over `out` (s); `depth` how much it swells him (of Boss's breath,
 * which is 0.02 asleep) */
export const SIGH = { in: 0.7, out: 1.9, depth: 0.03 }
/** how far into a sigh's breath he is (0..1 of SIGH.depth), `t` s after it began; none before it or after */
export function sighBreath(t: number) {
  if (!(t >= 0) || t > SIGH.in + SIGH.out) return 0
  return t < SIGH.in ? smooth(t / SIGH.in) : 1 - smooth((t - SIGH.in) / SIGH.out)
}

/** (item 1635) his lying awake as it is (null asleep, or not abed): staff/Boss works it out, rooms/DormRoom draws him so up there; his turning
 * over meanwhile (RESTLESS_TOSS's: Boss's, downstairs and up there alike); and the last thing he sighed (its key new each time, when he did:
 * its breath, sighBreath), for the room upstairs to put up over him */
export const BOSS_RESTLESS = keep(import.meta.hot, 'BOSS_RESTLESS', {
  now: null as Restless | null,
  toss: null as TossNow | null,
  said: { text: '', key: 0, until: 0, at: -1e9 },
})
