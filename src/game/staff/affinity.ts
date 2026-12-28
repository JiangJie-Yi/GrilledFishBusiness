/**
 * The staff's feeling for the owner and for each other (item 323, the owner's, 2026-11-18: 「新增與員工的好感度」「人事旁放一個關係圖，是老闆與
 * 員工，員工與員工之間，以及誰留宿」「關係之間會影響工作氣氛，這部份就讓你發揮」). Pure rules: App keeps the numbers (each hand's `bond` on their
 * rota, each pair's in the books), the office shows them.
 *
 * - **Their bond with the owner** (0..100, from 50): a word of praise (once a day), a staff meal (まかない, once a day, paid), rest earn it; a
 *   long day past ten hours, going home worn out, a day the shop couldn't pay its way, (item 1645) a night called off or never opened they
 *   came in for (a trip for nothing) cost it. As they feel, they work: at 0 a tenth slower
 *   and clumsier, at 100 a little quicker; past the bottom for three days running, they hand in their notice.
 * - **Each pair's** (0..100, from 50): a day worked side by side brings them closer, living upstairs together closer still; one carrying the
 *   other through a day (one worn out, the other not) wears it.
 * - **The shop's atmosphere** (工作氣氛, 0..100): what those on today feel for the owner and for each other, together. A warm shop works a
 *   little quicker and talks more; a cold one, slower and quiet.
 */
import type { NatureId } from '@/data/natures'
import { yen } from '@/data/osaka'
import { bondWith, firstMeet, pairLevel } from './nature'
export const BOND_START = 50
/** what each thing does to someone's bond with the owner */
// (item 1679: the dinner out, 6 (4 while it was the shop's own rice, soup and fish at the counter); the trip, 14)
// (item 1694, the owner's 「員工表現不好的時候，老闆會念他，而且這會影響老闆和員工之間的關係。」: told off by the owner (game/staff/scold),
// scold; a second time the same day, nag, harder to take; worn out and nodding off, only a word (chide); his word of thanks after a rush got
// through, cheer)
// (item 2032, the owner's 「烤給員工犒賞(提升親密值)」: a rare fish off the market grilled for them, feast; what was left of one, had after closing, supper: game/staff/crewTreat)
export const BOND_DELTA = { praise: 3, meal: 6, trip: 14, rested: 1, overwork: -2, worn: -3, unpaid: -8, wasted: -2, chide: -2, scold: -4, nag: -6, cheer: 2, treat: 1,
  feast: 4, supper: 1 } as const
export type BondEvent = keyof typeof BOND_DELTA
/** the most praise counts for, a day (a second word the same day is just words) */
export const PRAISE_PER_DAY = 1
/**
 * (item 1679, the owner's 「員工聚餐內容改一下，應該是外出吃，可以增加員工旅遊，有更好的的approve 效果。」) The staff taken out, the owner
 * paying. The dinner (員工聚餐): those on today, out after closing to a place nearby (a stir-fry house, a seafood place, a hotpot or a barbecue
 * place: ¥3,000 a head, as a meal out with beer is in Tenma; item 1738, it was NT$450, Taiwan's), not the shop's own rice, soup and fish at the counter any more; every
 * MEAL_EVERY days. The trip (員工旅遊): all of them, a day out on a day the shop's shut (a coach, the sights, a meal there: ¥12,000 a head, a Kansai day trip by coach; it was NT$3,200),
 * every TRIP_EVERY days; they come back rested (their tiredness gone) and closer to each other. Each pair of those who went closer by
 * OUTING_PAIR, as a day side by side does by 2.
 */
export const MEAL_COST = yen(3000)
export const TRIP_COST = yen(12000)
export const MEAL_EVERY = 3
export const TRIP_EVERY = 14
export const OUTING_PAIR = { meal: 3, trip: 6 } as const
/** how many days till another can be had (0: now), the last on `last` (-1 or none: never), `every` days apart */
export const outingWait = (last: number | undefined, today: number, every: number) =>
  last === undefined || last < 0 ? 0 : Math.max(0, last + every - today)
/** the pairs' bonds after an outing of `ids` together */
export function outingPairs(pairs: Record<string, number>, ids: readonly string[], kind: keyof typeof OUTING_PAIR) {
  const out = { ...pairs }
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const k = pairKey(ids[i], ids[j])
    out[k] = clamp((out[k] ?? BOND_START) + OUTING_PAIR[kind])
  }
  return out
}
/** under this, unhappy; this many days running and they give notice */
export const LOW_BOND = 15
export const QUIT_AFTER = 3
/** two hours past what they've signed on for (item 1975: game/staff/shifts' signedFor: eight, the manager's twelve), a long day; at or over this tiredness going home, worn out;
 * under this, rested */
export const LONG_DAY_OVER = 2, LONG_DAY_H = 8 + LONG_DAY_OVER
export const WORN_AT = 70
export const RESTED_UNDER = 30

const clamp = (v: number) => Math.max(0, Math.min(100, v))
export const bondOf = (b: number | undefined) => (b === undefined || !Number.isFinite(b) ? BOND_START : clamp(b))
/** someone's bond after one thing (`nature`: as much as one like them makes of it) */
export const bondAfter = (b: number | undefined, e: BondEvent, nature?: NatureId) => clamp(bondOf(b) + bondWith(nature, e, BOND_DELTA[e]))

/**
 * Someone's bond with the owner at the day's end: `hours` they worked, `fatigue` going home (0..100), whether the shop paid its way
 * (`unpaid`: its cash under nothing at the day's end), (item 1645) whether they came in for a night that was called off or never opened
 * (`wasted`); and how many days running it's been under LOW_BOND (`low`); (item 1969) `nature`: each takes some of it more to heart than
 * another does (game/staff/nature's bondWith); (item 1975) `signed`: the hours a day they've signed on for, eight if it's not said
 */
export function dayBond(b: number | undefined, day: { hours: number; fatigue: number; unpaid?: boolean; wasted?: boolean; signed?: number }, low = 0, nature?: NatureId) {
  let v = bondOf(b)
  const by = (e: BondEvent) => bondWith(nature, e, BOND_DELTA[e])
  if (day.hours > (day.signed ?? 8) + LONG_DAY_OVER) v += by('overwork')
  if (day.fatigue >= WORN_AT) v += by('worn')
  else if (day.fatigue < RESTED_UNDER) v += by('rested')
  if (day.unpaid) v += by('unpaid')
  if (day.wasted) v += by('wasted')
  v = clamp(v)
  return { bond: v, low: v < LOW_BOND ? low + 1 : 0 }
}
/** (item 1645, the owner's 「然後薪水發不出來員工還會來嗎?? 會不會影響好感度?」) how many days running someone's day has ended with the shop
 * unable to pay its way (`unpaid`, as dayBond's): they still come in, and say so as they do (data/commuteLines' owedLines); 0 once it can */
export const owedDays = (prev: number | undefined, unpaid: boolean) => (unpaid ? (prev ?? 0) + 1 : 0)
/** whether they've had enough: under LOW_BOND QUIT_AFTER days running */
export const givesNotice = (low: number | undefined) => (low ?? 0) >= QUIT_AFTER

/** how they work for how they feel: their pace and care, 0.9 at 0, 1 at 50, 1.08 at 100 */
export const bondPace = (b: number | undefined) => {
  const v = bondOf(b)
  return v < 50 ? 0.9 + (0.1 * v) / 50 : 1 + (0.08 * (v - 50)) / 50
}

/** a pair's key, the same either way round */
export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)
/** how many of the things that moved someone's bond are kept to show (item 696: the relations card's 「最近」) */
export const BOND_LOG_MAX = 6
/** a thing that moved their bond put first in their log (none that moved it by nothing), the oldest let go past BOND_LOG_MAX */
export function bondLogged<T extends { v: number }>(log: readonly T[] | undefined, note: T): T[] {
  if (!Math.round(note.v)) return [...(log ?? [])]
  return [note, ...(log ?? [])].slice(0, BOND_LOG_MAX)
}
/** what a day together does to a pair: worked it side by side +2, both living upstairs +1 more; one worn out and the other not −2; (item 1969) past where two like
 * them settle (game/staff/nature's pairLevel), back down toward it: two who clash as quick as others warm to each other, the rest a point a day */
export const PAIR_DELTA = { together: 2, dorm: 1, carried: -2, clash: -2, over: -1 } as const
/** what they're like, for what's between them (none known: as any two always were, a little closer every day they share) */
export type Like = { nature?: NatureId; nerve?: number }
/** where what's between two of them settles (none known: no end to it) */
export const levelOf = (a: Like, b: Like) => (a.nature && b.nature ? pairLevel(a.nature, b.nature, a.nerve, b.nerve) : Infinity)
/** what's between two of them now, by `pairs`: with no day shared yet, what they made of each other as they met */
export const pairNow = (pairs: Readonly<Record<string, number>> | undefined, a: string, b: string, na?: NatureId, nb?: NatureId) =>
  pairs?.[pairKey(a, b)] ?? BOND_START + (na && nb ? firstMeet(na, nb) : 0)
/** `v` a day on: up by `up` toward `level` and no further for that; over it, back down to it */
export const toward = (v: number, up: number, level: number) =>
  v < level ? Math.min(v + up, Math.max(v, level)) : Math.max(level, v + (level < BOND_START - 2 ? PAIR_DELTA.clash : PAIR_DELTA.over))
/** the pairs' bonds after a day: `crew` those who worked it, whether each lives upstairs and went home worn out, and what they're like */
export function dayPairs(pairs: Record<string, number>, crew: readonly ({ id: string; dorm: boolean; worn: boolean } & Like)[]) {
  const out = { ...pairs }
  for (let i = 0; i < crew.length; i++) for (let j = i + 1; j < crew.length; j++) {
    const a = crew[i], b = crew[j], k = pairKey(a.id, b.id)
    let v = toward(pairNow(out, a.id, b.id, a.nature, b.nature), PAIR_DELTA.together + (a.dorm && b.dorm ? PAIR_DELTA.dorm : 0), levelOf(a, b))
    if (a.worn !== b.worn) v += PAIR_DELTA.carried
    out[k] = clamp(v)
  }
  return out
}

/** the shop's atmosphere (0..100): the owner's bonds with those on, and theirs with each other, together; nobody on, as it stands (50) */
export function atmosphere(ownerBonds: readonly number[], pairBonds: readonly number[]) {
  const all = [...ownerBonds, ...pairBonds]
  return all.length ? all.reduce((s, v) => s + bondOf(v), 0) / all.length : BOND_START
}
/** what the atmosphere does to the crew's pace: 0.95 cold, 1 as it stands, 1.05 warm */
export const moodPace = (a: number) => 0.95 + 0.1 * (clamp(a) / 100)
/** how it's put in words (the office's meter): cold, stiff, as usual, good, warm */
export const moodWord = (a: number) => (a < 25 ? 0 : a < 42 ? 1 : a < 58 ? 2 : a < 75 ? 3 : 4)

/**
 * What the bond means, in four bands (item 359, the owner's, 2026-11-19: 「關係系統有點看不懂」): each band's name and what it does, from the
 * bottom; where someone is, and how far to the next band.
 */
export const BOND_STAGES = [
  { at: 0, zh: '冷淡', ja: '冷えきり', en: 'Cold',
    does: { zh: '做事慢一成；連續 3 天在這裡就會辭職', ja: '作業が1割遅い。3日続くと辞める', en: 'A tenth slower; three days here and they quit' } },
  { at: LOW_BOND, zh: '普通', ja: 'ふつう', en: 'So-so',
    does: { zh: '做事稍慢，氣氛平平', ja: '少し遅い。空気はふつう', en: 'A little slow; the mood so-so' } },
  { at: 50, zh: '友好', ja: '良好', en: 'Friendly',
    // (item 696: a woman of age at 75 and over asks if she may stay (game/companion))
    does: { zh: '做事快一點，店裡氣氛變好；75 以上的成年女員工會問能不能住下來', ja: '少し速い。店の空気が良くなる。75以上の成人の女性スタッフは住みたいと言い出す',
      en: 'A little quicker; the shop warmer; at 75 and over a woman of age may ask to stay' } },
  { at: 80, zh: '親密', ja: '親密', en: 'Close',
    // (item 637: no dating any more; a woman of age living upstairs, this close, may spend a night with him (game/nightTogether))
    does: { zh: '做事最快；住在二樓的成年女員工，夜裡有時會跟老闆共度', ja: '一番速い。二階に住む成人の女性スタッフと夜を過ごすことも', en: 'Quickest; a woman of age living upstairs may spend a night with you' } },
] as const
/** the band someone's in, the next one up, and how far to it */
export function stageOf(b: number | undefined) {
  const v = bondOf(b)
  let k = 0
  for (let i = 0; i < BOND_STAGES.length; i++) if (v >= BOND_STAGES[i].at) k = i
  const next = BOND_STAGES[k + 1] ?? null
  return { k, stage: BOND_STAGES[k], next, toNext: next ? Math.ceil(next.at - v) : 0 }
}

/**
 * Their pay (item 370, the owner's, 2026-11-19: 「人物關係系統要精緻，比方說幫他加薪水 關係會變好。 稱讚也得要有滿足一定條件。」): a raise
 * brings them closer, most the first time (5, then 4, 3, 2, and 1 after); a cut's a blow; and every day what they're paid against the going
 * rate for their job and how good they are (game/hiring's wageOf): a tenth and more over it, a point closer; a tenth and more under it, a
 * point cooler (a bargain hire is a bargain that wears thin).
 */
export const RAISE_STEP = 10
/** the most a raise can add to what they were hired at (NT$ an hour), and the most a cut can take */
export const RAISE_MAX = 60
export const CUT_MAX = 30
export const raiseBond = (raisedSoFar: number) => Math.max(1, 5 - Math.round(Math.max(0, raisedSoFar) / RAISE_STEP))
export const CUT_BOND = -8
export const PAY_FAIR = 0.1
export const payBond = (pay: number, market: number) => (pay >= market * (1 + PAY_FAIR) ? 1 : pay < market * (1 - PAY_FAIR) ? -1 : 0)
/** praise (item 370): only once they've put in PRAISE_AFTER_H hours on today, and once a day */
export const PRAISE_AFTER_H = 4
export const canPraise = (hoursToday: number, praisedToday: boolean) => !praisedToday && hoursToday >= PRAISE_AFTER_H
