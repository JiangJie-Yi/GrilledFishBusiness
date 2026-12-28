// The people who come to be hired: made up at random for each new game from the names, backgrounds and traits in
// data/people.ts, so the hiring list is never the same twice. Older hands are more skilled and tire sooner; young
// ones are quicker and tireless but still learning. Most ask a fair wage; now and then one is a bargain, now and
// then one asks too much.
import { BACKGROUNDS, INTRO, JP_GIVEN, JP_SURNAMES, PART_ALL, PART_KINDS, PAY, TO_JA, TRAITS, TW_GIVEN, TW_SURNAMES } from '@/data/people'
import { DISHES } from '@/data/menu'
import { fair, hireWant, PART_MOST, SKILLS, TIER_ODDS, type Job, type Look, type Role, type SkillId, type Tier, type Worker } from '@/data/staff'
import { MIN_WAGE } from '@/data/osaka'
import { charmOf, charmPay, charmWorth } from './charm'
import { atCounter, counterFits, counterShift } from './counterCrew'
import type { Natured } from './nature'
import type { Shift } from './shifts'

export type Rand = () => number

/** how many come for each job at each shop: a good few to choose from for each place (the owner's: there were too few, four cooks for
 * the grill and three of the rest), the most for the grill (the cook in charge of it, the shop's own 師傅) and the floor (two places) */
// (item 1549: the manager, one to a shop, last: drawn after the rest, the others of a game made from the same numbers are as they were; item 2029: and the part-timers after him)
export const APPLICANTS: Record<Role, number> = { chef: 8, sous: 6, cashier: 8, server: 8, stock: 5, manager: 5, part: 8 }
/** how likely each job's applicants are women */
const WOMEN: Record<Role, number> = { chef: 0.3, sous: 0.4, cashier: 0.7, server: 0.55, stock: 0.35, manager: 0.4, part: 0.5 }
const AGES: Look['age'][] = ['young', 'middle', 'old']
/** a special skill now and then (data/staff's SKILLS, the owner's): its quality drawn by TIER_ODDS (most have none), then one of that quality (item 2029: `only`, whatever's drawn is
 * one of these: a part-timer's is never more than a special one) */
export function skillDraw(rand: Rand, only?: Tier): SkillId[] {
  let r = rand()
  for (const tier of ['legend', 'rare', 'elite', 'special'] as Tier[]) {
    if (r < TIER_ODDS[tier]) {
      const of = (Object.keys(SKILLS) as SkillId[]).filter((k) => SKILLS[k].tier === (only ?? tier))
      return [of[Math.floor(rand() * of.length) % of.length]]
    }
    r -= TIER_ODDS[tier]
  }
  return []
}
/** skill, speed and stamina ranges by age */
const STATS: Record<Look['age'], { skill: [number, number]; speed: [number, number]; stamina: [number, number] }> = {
  young: { skill: [45, 76], speed: [74, 96], stamina: [80, 96] },
  middle: { skill: [60, 88], speed: [62, 90], stamina: [64, 90] },
  old: { skill: [72, 96], speed: [52, 78], stamina: [48, 74] },
}

/** (item 2029, the owner's 「較全能一些但能力值不會太高」) and of those who come for the part-timer's job, all of them young: willing, no hand to speak of yet, and some way behind the young of the
 * other jobs at everything */
const PART_STATS: { skill: [number, number]; speed: [number, number]; stamina: [number, number] } = { skill: [32, 55], speed: [55, 78], stamina: [60, 84] }

/** how old someone of each age group is: 19-29, 30-49, 50-68 */
const YEARS: Record<Look['age'], [number, number]> = { young: [19, 29], middle: [30, 49], old: [50, 68] }

/** a repeatable random sequence (for tests) */
export const seeded = (seed: number): Rand => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const pick = <T>(rand: Rand, list: readonly T[]) => list[Math.floor(rand() * list.length)]
const between = (rand: Rand, [lo, hi]: [number, number]) => Math.round(lo + rand() * (hi - lo))

/** a name, Chinese and Japanese: at the grill (a Japanese robata) mostly Japanese, elsewhere Taiwanese */
function nameOf(rand: Rand, shop: string, female: boolean, age: Look['age']) {
  const sex = female ? 'female' : 'male'
  if (shop === 'grilledfish' && rand() < 0.7) {
    const n = `${pick(rand, JP_SURNAMES)} ${pick(rand, JP_GIVEN[sex][age])}`
    return { zh: n, ja: n }
  }
  const [first, second] = TW_GIVEN[sex][age]
  const sur = pick(rand, TW_SURNAMES)
  let given = pick(rand, first) + pick(rand, second)
  while (given[0] === given[1]) given = pick(rand, first) + pick(rand, second)
  const ja = (s: string) => [...s].map((c) => TO_JA[c] ?? c).join('')
  return { zh: sur + given, ja: `${ja(sur)} ${ja(given)}` }
}

/** their name without the surname: after the gap in a Japanese one, after the one character of a Taiwanese one */
export const givenOf = (zh: string) => zh.slice(zh.indexOf(' ') + 1 || 1)
/** somebody of that sex and age come to be hired, named as nobody of `taken` is, nor called as another of the lot (`given`, what they're called; item 2029: 渡辺 結衣 and 山田 結衣, one card
 * over the other) */
function newName(rand: Rand, shop: string, female: boolean, age: Look['age'], taken: Set<string>, given: Set<string>) {
  let name = nameOf(rand, shop, female, age)
  for (let tries = 0; tries < 60 && (taken.has(name.zh) || given.has(givenOf(name.zh))); tries++) name = nameOf(rand, shop, female, age)
  taken.add(name.zh)
  given.add(givenOf(name.zh))
  return name
}

/** a line about them: where they're from, what they're like, and (if it's out of the ordinary) their pay */
function noteOf(rand: Rand, shop: string, role: Role, age: Look['age'], w: { skill: number; speed: number; stamina: number }, adj: number) {
  const bg = [...(BACKGROUNDS[shop]?.[role]?.[age] ?? []), ...(BACKGROUNDS['*'][role]?.[age] ?? [])]
  const traits: string[] = []
  const add = (k: keyof typeof TRAITS) => {
    const list = TRAITS[k][role] ?? TRAITS[k]['*']
    if (list) traits.push(pick(rand, list))
  }
  if (w.skill >= 84) add('skillHigh')
  else if (w.skill < 58) add('skillLow')
  if (w.speed >= 86) add('speedHigh')
  else if (w.speed < 58) add('speedLow')
  if (w.stamina >= 88) add('staminaHigh')
  else if (w.stamina < 58) add('staminaLow')
  const parts = [pick(rand, bg), ...traits.slice(0, 2)]
  if (adj <= 0.82) parts.push(pick(rand, w.skill >= 70 ? PAY.bargainGood : PAY.bargain))
  else if (adj >= 1.25) parts.push(pick(rand, age === 'young' ? PAY.dearNew : PAY.dear))
  return parts.join('，')
}

/** everyone who comes to be hired at a shop */
/**
 * What someone asks an hour (the owner's: the better they are, the dearer): from their skill most, their speed and their stamina, each
 * job's going rate (data/staff's fair) for that, within a few per cent either way (`jitter`). Their special skills don't come into it: those
 * are luck. (item 1945: how winning they are does, for one the customers see (charm's charmPay), a tenth more at the most; only the three numbers given, no charm)
 */
export const statScore = (w: { skill: number; speed: number; stamina: number }) => 0.6 * w.skill + 0.2 * w.speed + 0.2 * w.stamina
type Stats = { skill: number; speed: number; stamina: number }
const isWho = (w: Stats | Natured): w is Natured => 'years' in w && 'zh' in w
export const wageOf = (role: Role, w: Stats | Natured, jitter = 1) =>
  Math.min(role === 'part' ? PART_MOST : Infinity, Math.max(MIN_WAGE, Math.round((fair(role, statScore(w)) * jitter * (isWho(w) ? charmPay(role, charmOf(w)) : 1)) / 5) * 5))
/** (item 1975) what one from a game kept before the wages were gone over is paid now: the going rate for them as it is (the manager's a full-timer's; what their charm asks, item 1945),
 * as much over it or under as theirs was drawn (makeCandidates' three per cent); a raise of theirs is their own, on top (the rota's) */
export const wageMended = (w: Worker) => {
  const was = Math.max(MIN_WAGE, Math.round((fair(w.role, statScore(w)) - (w.role === 'manager' ? MANAGER_WAS : 0)) / 5) * 5)
  return wageOf(w.role, w, Math.min(1.03, Math.max(0.97, w.wage / was)))
}
/** how much more a manager's paid than before it */
const MANAGER_WAS = 55
/**
 * (Item 2029) One of those who come for the part-timer's job: a student, a postgraduate or somebody on a working holiday (data/people's PART_KINDS), twenty to twenty-six. `said`: what the
 * others of the lot have said of themselves already, so no two of them say the same
 */
function partTimer(rand: Rand, shop: string, taken: Set<string>, given: Set<string>, id: string, said: Set<string>): Worker {
  const own = (list: readonly string[]) => {
    const left = list.filter((x) => !said.has(x)), x = pick(rand, left.length ? left : list)
    said.add(x)
    return x
  }
  const female = rand() < WOMEN.part, name = newName(rand, shop, female, 'young', taken, given)
  const stats = { skill: between(rand, PART_STATS.skill), speed: between(rand, PART_STATS.speed), stamina: between(rand, PART_STATS.stamina) }
  const r = rand(), kind = r < PART_KINDS.student.odds ? PART_KINDS.student : r < PART_KINDS.student.odds + PART_KINDS.grad.odds ? PART_KINDS.grad : PART_KINDS.away
  const like = own([...PART_ALL.like, ...(stats.stamina >= 74 ? PART_ALL.strong : []), ...(stats.skill < 40 ? PART_ALL.green : [])])
  const w: Worker = { id, look: { female, age: 'young' }, ...name, role: 'part', ...stats, wage: 0, note: `${own(kind.from)}，${like}`, years: between(rand, kind.years),
    intro: `${own(kind.why)}，${own(PART_ALL.likes)}，${own(kind.when)}。`, skills: skillDraw(rand, 'special') }
  w.wage = wageOf('part', w, 0.97 + rand() * 0.06)
  return w
}
/** how many times a day the applicants can be drawn again by hand (the dice, the owner's), on top of the new lot each day brings */
export const ROLLS_PER_DAY = 2

export function makeCandidates(shop: string, rand: Rand = Math.random, taken = new Set<string>(), prefix = `${shop}-`, roles = Object.keys(APPLICANTS) as Role[], given = new Set<string>()): Worker[] {
  const out: Worker[] = []
  for (const role of roles) {
    const off = Math.floor(rand() * 3), said = new Set<string>()
    for (let k = 0; k < APPLICANTS[role]; k++) {
      if (role === 'part') { out.push(partTimer(rand, shop, taken, given, `${prefix}${out.length}`, said)); continue }
      // (a shop's applicants for a job cover the ages: one of each first, then any)
      const age = k < 3 ? AGES[(k + off) % 3] : pick(rand, AGES)
      const female = rand() < WOMEN[role], name = newName(rand, shop, female, age, taken, given)
      const s = STATS[age]
      const stats = { skill: between(rand, s.skill), speed: between(rand, s.speed), stamina: between(rand, s.stamina) }
      // (their pay by what they're worth, give or take three per cent: no more bargains and no more chancers (the owner's))
      const adj = 0.97 + rand() * 0.06
      const w: Worker = {
        id: `${prefix}${out.length}`, look: { female, age }, ...name, role, ...stats,
        wage: 0, note: noteOf(rand, shop, role, age, stats, adj),
        years: between(rand, YEARS[age]),
        intro: `${pick(rand, INTRO.why[age])}，${pick(rand, INTRO.likes)}，${pick(rand, INTRO.when)}。`,
        // (now and then a special skill (the owner's), of a quality: drawn last, after all else, so the rest of each is as it was)
        skills: skillDraw(rand),
      }
      // (item 1945: once all of them's known, how winning they are too)
      w.wage = wageOf(role, w, adj)
      out.push(w)
    }
  }
  return out
}

/**
 * A new lot of applicants at a shop (each day's, and the dice's): those taken on (`keep`) stay, everyone else goes and as many new come in,
 * named apart from those kept; `tag` marks the lot (their ids are its own, never one of before)
 */
export function refreshApplicants(shop: string, keep: (id: string) => boolean, tag: string, rand: Rand = Math.random) {
  const kept = (CANDIDATES[shop] ?? []).filter((w) => keep(w.id))
  const taken = new Set(kept.map((w) => w.zh))
  CANDIDATES[shop] = [...kept, ...makeCandidates(shop, rand, taken, `${shop}-${tag}-`, undefined, new Set(kept.map((w) => givenOf(w.zh))))]
}

/**
 * (item 1549) A game kept from before a job was made (the manager, 掌櫃): its applicants, as kept, with that job's come in too (none of them before; they'd
 * have come with the next day's lot): those kept all there, as they were and first (the staff taken on are some of them), the new ones named apart from
 * them, their ids their own (`tag`, and the job: item 2029, the part-timers came in with the ids a game that had the manager's let in by the same tag had given his already). The same
 * list back if every job has some
 */
export function withRoles(shop: string, list: readonly Worker[], tag: string, rand: Rand = Math.random): Worker[] {
  const missing = (Object.keys(APPLICANTS) as Role[]).filter((r) => !list.some((w) => w.role === r))
  if (!missing.length) return list as Worker[]
  const taken = new Set(list.map((w) => w.zh)), given = new Set(list.map((w) => givenOf(w.zh)))
  return [...list, ...missing.flatMap((r) => makeCandidates(shop, rand, taken, `${shop}-${tag}-${r}-`, [r], given))]
}

/** this game's applicants at every shop (made once, when the page loads: a new game, a new lot; a new lot each day after, refreshApplicants) */
export const CANDIDATES: Record<string, Worker[]> = (() => {
  const taken = new Set<string>()
  return Object.fromEntries(DISHES.map((d) => d.id).map((shop) => [shop, makeCandidates(shop, Math.random, taken)]))
})()

/** how much someone is worth for what they cost: skill counts most, then speed, then stamina, per NT$ an hour (item 1945: and the customers their charm brings, a little more than
 * they ask for it: counted for what they cost alone, one with it was the last to be taken on) */
export const valueOf = (w: Worker) => ((w.skill * 0.5 + w.speed * 0.3 + w.stamina * 0.2) * charmWorth(w.role, charmOf(w))) / w.wage

/** 一鍵徵人: for every job still open, the applicant who's the best value */
export function pickHires(people: Worker[], roles: { role: Role; max: number }[], hired: Record<string, unknown>) {
  const out: Worker[] = []
  for (const r of roles) {
    const have = people.filter((w) => w.role === r.role && hired[w.id]).length
    const open = people.filter((w) => w.role === r.role && !hired[w.id]).sort((a, b) => valueOf(b) - valueOf(a))
    out.push(...open.slice(0, Math.max(0, r.max - have)))
  }
  return out
}

/**
 * (item 1666, the owner's 「自動模式下也得補掌櫃」) whom the one-click hiring and the auto-run take on, `hired` those taken on already (with their
 * shifts): each job's best value up to its share (data/staff's hireWant: the manager one), those at the counter only with room for them beside those
 * there (game/staff/counterCrew: two a shift, the cashiers' and the manager's together). The cashiers first, each on a shift as a new hand's is
 * given (the one of A, B short of their own job, else the other); the manager after them, with room on both (the auto-run's rota has him on both:
 * put on one alone with the other full, it filled that one past its two; first, beside a lone cashier on both, he left a second cashier no room
 * and that one in every day)
 */
export function fillHires(people: Worker[], roles: readonly Pick<Job, 'role' | 'max' | 'want' | 'hires'>[], hired: Readonly<Record<string, { shift?: Shift } | undefined>>) {
  const picks = pickHires(people, roles.map((r) => ({ role: r.role, max: hireWant(r) })), hired)
  const hands = people.filter((w) => atCounter(w.role) && hired[w.id]).map((w) => ({ role: w.role, shift: hired[w.id]?.shift }))
  const on = (role: Role, k: 'A' | 'B') => hands.filter((h) => h.role === role && ((h.shift ?? 'A') === k || h.shift === 'both')).length
  const fits = new Set<string>()
  for (const w of [...picks.filter((x) => x.role === 'cashier'), ...picks.filter((x) => atCounter(x.role) && x.role !== 'cashier')]) {
    const shift = w.role === 'manager' ? (counterFits(hands, 'both') ? 'both' : null) : counterShift(w.role, hands, on(w.role, 'B') < on(w.role, 'A') ? 'B' : 'A')
    if (!shift) continue
    hands.push({ role: w.role, shift })
    fits.add(w.id)
  }
  return picks.filter((w) => !atCounter(w.role) || fits.has(w.id))
}

/** (item 1858) those hired as the week's rota is made out for them (rotaPlan): each job's best value first, their hour's pay */
export const handsOf = (people: readonly Worker[], mine: Readonly<Record<string, { raise?: number }>>) =>
  people.filter((w) => mine[w.id]).sort((a, b) => valueOf(b) - valueOf(a)).map((w) => ({ id: w.id, role: w.role, wage: w.wage + (mine[w.id].raise ?? 0) }))

/** who's let go to take on someone new in a job that's full (the owner's: 雇用並替換): the weakest there by skill, speed and stamina */
export const replaceOf = <W extends { skill: number; speed: number; stamina: number }>(mine: W[]): W | null =>
  mine.reduce<W | null>((low, w) => (!low || statScore(w) < statScore(low) ? w : low), null)

/** whether someone can be let go now: not while the shop's open (there are customers in, and the hands can't just walk off mid-service) */
export const canDismiss = (shopOpen: boolean) => !shopOpen
/** whether someone can be taken on now: any time (a hand called in to help mid-service is fine) */
export const canHire = (_shopOpen: boolean) => true
