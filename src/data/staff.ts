// The jobs at each shop, and what the people hired for them are worth. (Who comes to be hired is made up afresh
// for each game: see game/hiring.ts.)
//
// Each shop is staffed the way such a place really is:
//   火鉢居酒屋 (a robata counter): the chef grills right in front of the customers and takes their orders himself, so
//     there's one chef (板前) and one or two at the counter (the till and its tablet), no floor staff
//
// Everyone has 手藝 (skill), 速度 (speed) and 體力 (stamina), from 1 to 100, and a wage by the hour. Better people
// cost more — mostly. Now and then someone is a bargain (good and cheap), and now and then someone is overpaid. While
// the shop is open they tire (faster with less stamina), and a tired worker works worse; with the shop closed they
// rest.

import { MIN_WAGE } from './osaka'
import { FATIGUE } from './fatigue'

export type Role = 'chef' | 'sous' | 'cashier' | 'server' | 'stock' | 'manager' | 'part'
/** how someone looks, for their picture: a woman or a man, young, middle-aged or older */
export type Look = { female: boolean; age: 'young' | 'middle' | 'old' }
export type Worker = {
  id: string
  look: Look
  zh: string
  ja: string
  role: Role
  skill: number
  speed: number
  stamina: number
  /** NT$ an hour */
  wage: number
  /** a line about them, for the hiring list */
  note: string
  /** their special skills (the owner's: given at random now and then, each of a quality, shown as an icon in its colour; SKILLS) */
  skills?: SkillId[]
  /** how old they are, and a few words of their own (why they want the job, what they like, when they can work) */
  years: number
  intro: string
}

// The owner is the head chef (大廚) of every shop, at the fire while it's open. Each can take on two more cooks — a second chef (二廚)
// fetching each order and skewering it at the board, and a third (三廚) plating, keeping the fire's charcoal and clearing — two people on the floor (外場), one at the till (收銀; item 1409, the owner's
// 「櫃台總共可以雇用兩位。」: up to two, the second the player's to take on), and a stock keeper (倉儲) who watches what's running low and orders it in
// before it runs out. (`max` the most on a shift; `want` how many the one-click hiring and the auto-run take on for one, where it's fewer; `hires` the
// most taken on in all, where it's fewer than a shift's worth for each of the two)
// (Item 1549, the owner's 「我看都有個"掌櫃"在處理進貨事宜，也算個職位是老闆的副手，上班時會在在收銀檯副位幫忙。」) And the manager (掌櫃, 番頭): the owner's
// deputy, one to a shop, at work on the counter's second place (the low stool by the tablet: the cards, the phone, the bags) beside the cashier, the
// purchasing his (the stock keeper still carries it in and shelves it). Named next to the owner. (Item 1666, the owner's 「自動模式下也得補掌櫃」: taken on
// by the one-click hiring and the auto-run too, one, with room for him on both shifts at the counter: game/staff/hiring's fillHires; the two places at
// the counter are his and the cashiers' together, game/staff/counterCrew)
// (Item 2029, the owner's 「增加兩個工讀生的位置，因為是工讀生多半是打雜(打掃、洗碗、搬貨)，較全能一些但能力值不會太高(魅力除外)，薪水條件也不會太高，一般會希望能供住。」)
// And the part-timers (工讀生, アルバイト): two at the most, both in on the one night; the odd jobs theirs (the places cleared, the washing up, the sweeping, the boxes
// carried in), and a hand wherever the floor's short of one. Never at the fire, the skewers, the seasoning or the till (game/staff/partTime)
const STAFFING = (chef: string, sous: string, chefJa: string, sousJa: string) => [
  { role: 'manager' as Role, max: 1, hires: 1, zh: '掌櫃（進貨・櫃台副位）', ja: '番頭' },
  { role: 'chef' as Role, max: 1, zh: chef, ja: chefJa },
  { role: 'sous' as Role, max: 1, zh: sous, ja: sousJa },
  { role: 'server' as Role, max: 2, zh: '外場', ja: 'ホール' },
  { role: 'cashier' as Role, max: 2, want: 1, zh: '收銀', ja: 'レジ' },
  { role: 'stock' as Role, max: 1, zh: '倉儲（叫貨・補貨）', ja: '仕入れ' },
  // (one of the two taken on by the one-click hiring and the auto-run: a second on the same night brought in no more, docs/DETAILS.md)
  { role: 'part' as Role, max: 2, want: 0.5, hires: 2, zh: '工讀生（收盤・洗碗・打掃）', ja: 'アルバイト' },
]
/** each job's name in English (the roster's, the cards') */
export const ROLE_EN: Record<Role, string> = { chef: 'Sous chef', sous: 'Prep cook', server: 'Floor', cashier: 'Cashier', stock: 'Stockroom', manager: 'Manager', part: 'Part-timer' }
export type Job = { role: Role; max: number; want?: number; hires?: number; zh: string; ja: string }
export const ROLES: Record<string, Job[]> = {
  grilledfish: STAFFING('二廚（取料・穿串）', '三廚（擺盤・顧火・收拾）', '二番手', '追い回し'),
}
/** (item 1549) how many of a job can be taken on in all: `hires`, else a shift's worth (`max`) for each of the two */
export const hireCap = (r: Pick<Job, 'max' | 'hires'>) => r.hires ?? r.max * 2
/** (item 1549) how many of a job the one-click hiring and the auto-run take on: `want` a shift (else `max`) for each of the two, no more than hireCap */
export const hireWant = (r: Pick<Job, 'max' | 'want' | 'hires'>) => Math.min(hireCap(r), (r.want ?? r.max) * 2)

/** what each point of skill is worth over Osaka's minimum wage (NT$ an hour), by job, as Osaka's part-time going rates run (item 210): a
 * cook's skill dearest (the best second cook about ¥2,000 an hour), the junior cook's about ¥1,500 at best, the floor, the stock and the till
 * about ¥1,400 to ¥1,450; (item 1549) the manager (掌櫃) over the till's for the same hand (the owner's deputy: the money for the buying goes through him).
 * (item 1975, the owner's 「員工價格請參考日本厚生勞動省，掌櫃的上班時間會比一般員工多4H」: held up against the ministry's figures (data/osaka): one middling at a part-timer's job about
 * ¥1,340, a little over the trade's part-time average as Osaka's minimum is over the country's; the second cook about ¥1,640; the manager, twelve hours a night and the shop in his hands, no
 * part-timer: a full-timer's, about ¥1,665, ¥1,810 at best; he was at ¥1,400)
 * (item 2029: the part-timer's next to nothing over the minimum, whatever their hand: PART_MOST the most of them, under the least any other job's paid) */
const PER_SKILL: Record<Role, number> = { chef: 1.6, sous: 0.55, server: 0.45, stock: 0.45, cashier: 0.35, manager: 0.6, part: 0.1 }
/** over the minimum wage before their skill counts: the second cook in charge of the fire's board, and (item 1549) the manager's deputy's allowance */
const BASE_UP: Partial<Record<Role, number>> = { chef: 5, manager: 60 }
// a fair wage for someone this good at this job (NT$/h): from Osaka's minimum wage (data/osaka, the owner's, 2026-11-16: the shop's in Osaka)
// up, never under it
export const fair = (role: Role, skill: number) => Math.max(MIN_WAGE, Math.round((MIN_WAGE + (BASE_UP[role] ?? 0) + skill * PER_SKILL[role]) / 5) * 5)
/** (item 2029) the most a part-timer asks an hour, a raise of theirs on top */
export const PART_MOST = 265

/**
 * Special skills (the owner's): now and then an applicant has one, at random, of a quality: 特殊 green, 菁英 blue, 稀有 purple, 極品 a dark
 * gold. Each works on what the staff already have: how well they work (`skill`, all day, or only before midnight `early`, or only in the
 * deep night `late`), how fast they get about (`pace`, and `latePace` in the deep night), how fast they tire (`tire`), and whether the deep
 * night wears them faster (`lateTire` false: not).
 */
// (each one's picture is ui/GameIcons' SkillIcon: drawn, not a character)
export type Tier = 'special' | 'elite' | 'rare' | 'legend'
export type SkillId = 'quick' | 'earlyBird' | 'sturdy' | 'nightOwl' | 'craftsman' | 'ironMan' | 'whirlwind' | 'prodigy'
export type Skill = {
  tier: Tier; zh: string; ja: string; en: string; zhSays: string; jaSays: string; enSays: string
  skill?: number; early?: number; late?: number; pace?: number; latePace?: number; tire?: number; lateTire?: boolean
}
export const TIERS: Record<Tier, { zh: string; ja: string; en: string }> = {
  special: { zh: '特殊', ja: '特殊', en: 'Special' }, elite: { zh: '菁英', ja: '精鋭', en: 'Elite' },
  rare: { zh: '稀有', ja: 'レア', en: 'Rare' }, legend: { zh: '極品', ja: '極上', en: 'Legendary' },
}
export const SKILLS: Record<SkillId, Skill> = {
  quick: { tier: 'special', zh: '手腳俐落', ja: '手際よし', en: 'Nimble', pace: 1.1,
    zhSays: '動作速度 ×1.1', jaSays: '動きの速さ ×1.1', enSays: 'Moves ×1.1 as fast' },
  earlyBird: { tier: 'special', zh: '早鳥', ja: '朝型', en: 'Early bird', early: 1.1,
    zhSays: '午夜前工作效率 ×1.1', jaSays: '深夜前は効率 ×1.1', enSays: 'Before midnight: works ×1.1' },
  sturdy: { tier: 'special', zh: '好體力', ja: 'タフ', en: 'Sturdy', tire: 0.85,
    zhSays: '疲勞累積 ×0.85', jaSays: '疲れのたまり方 ×0.85', enSays: 'Tires ×0.85 as fast' },
  nightOwl: { tier: 'elite', zh: '夜貓子', ja: '夜型', en: 'Night owl', late: 1.25, latePace: 1.25, lateTire: false,
    zhSays: '深夜工作效率與速度 ×1.25，疲勞不受深夜加劇', jaSays: '深夜は効率・速さ ×1.25、深夜の疲れが増えない', enSays: 'Deep night: works and moves ×1.25, not tired faster by it' },
  craftsman: { tier: 'elite', zh: '職人魂', ja: '職人気質', en: 'Craftsman', skill: 1.15,
    zhSays: '工作能力 ×1.15', jaSays: '腕前 ×1.15', enSays: 'Works ×1.15 as well' },
  ironMan: { tier: 'rare', zh: '鐵人', ja: '鉄人', en: 'Iron man', tire: 0.6,
    zhSays: '疲勞累積 ×0.6', jaSays: '疲れのたまり方 ×0.6', enSays: 'Tires ×0.6 as fast' },
  whirlwind: { tier: 'rare', zh: '疾風', ja: '疾風', en: 'Whirlwind', pace: 1.25,
    zhSays: '動作速度 ×1.25', jaSays: '動きの速さ ×1.25', enSays: 'Moves ×1.25 as fast' },
  prodigy: { tier: 'legend', zh: '天才', ja: '天才', en: 'Prodigy', skill: 1.3, pace: 1.15, tire: 0.8,
    zhSays: '工作能力 ×1.3、動作速度 ×1.15、疲勞累積 ×0.8', jaSays: '腕前 ×1.3・速さ ×1.15・疲れ ×0.8', enSays: 'Works ×1.3, moves ×1.15, tires ×0.8' },
}
/** how likely an applicant has a skill of each quality (the rest, about seven in ten, none) */
export const TIER_ODDS: Record<Tier, number> = { special: 0.15, elite: 0.09, rare: 0.045, legend: 0.015 }
export const hasSkill = (w: Pick<Worker, 'skills'>, k: SkillId) => !!w.skills?.includes(k)
const skillsOf = (w: Pick<Worker, 'skills'>) => (w.skills ?? []).map((k) => SKILLS[k])
const product = (xs: (number | undefined)[]) => xs.reduce<number>((a, x) => a * (x ?? 1), 1)
/** fatigue (0..100) from which they're worn out (the owner's: then they work at half, and it shows beside them; raised a little, 80 → 85)
 * (item 1624: fatigue's numbers are all in data/fatigue now, each under its old name here) */
export const TIRED_AT = FATIGUE.tiredAt
export const isTired = (fatigue: number) => fatigue >= TIRED_AT
/** how much faster the deep night (game/hours' isLate) wears them (but those whose skill says not: the night owl) */
export const LATE_TIRE = FATIGUE.lateTimes
/** what their skills make of how well they work just now (×; 1 with none) */
export const skillBoost = (w: Pick<Worker, 'skills'>, late: boolean) => product(skillsOf(w).flatMap((k) => [k.skill, late ? k.late : k.early]))
/** what their skills make of how fast they get about just now (×; 1 with none) */
export const paceBoost = (w: Pick<Worker, 'skills'>, late: boolean) => product(skillsOf(w).flatMap((k) => [k.pace, late ? k.latePace : undefined]))
/** how well they work right now: at their skill, halved once they're worn out, and as their skills make it */
export const effective = (w: Pick<Worker, 'skill' | 'skills'>, fatigue: number, late = false) =>
  (w.skill / 100) * (isTired(fatigue) ? 0.5 : 1) * skillBoost(w, late)
/** how fast they get about and get things done, against fresh: half, worn out, and as their skills make it (`boost`, paceBoost) */
export const paceOf = (fatigue: number, boost = 1) => (isTired(fatigue) ? 0.5 : 1) * boost

/** fatigue gained per hour at work, of the game's clock (from opening till they've gone home: the shop's hours (game/hours) are twelve of
 * them, and the closing up after; the owner's: as in the real world, all the time they're on the clock): the lower the stamina, the faster.
 * (item 1624) Busy all night, the hands of middling stamina and up see it out, the weakest worn out in its last two hours (data/fatigue) */
export const tirePerHour = (w: Pick<Worker, 'stamina'>) => FATIGUE.busyBase + (100 - w.stamina) * FATIGUE.perStaminaShort
/** fatigue gained per hour at work just now: faster in the deep night (LATE_TIRE, but not for those whose skill says not), and as their
 * skills make it */
export const tireNow = (w: Pick<Worker, 'stamina' | 'skills'>, late: boolean) =>
  tirePerHour(w) * (late && skillsOf(w).every((k) => k.lateTire !== false) ? LATE_TIRE : 1) * product(skillsOf(w).map((k) => k.tire))
/** fatigue shed per hour with the shop shut: the twelve hours between closing and opening rest anyone fully */
export const restPerHour = FATIGUE.restPerHour

/**
 * What they're about just now, at work (the owner's, 2026-11-09): busy at something; standing by with nothing to do (待命), tiring very
 * slowly; or, nothing to do a good while, slacking (偷閒: their handheld game out), resting a little. `idle`: how long (the game's seconds)
 * they've had nothing to do, none if they're at something.
 */
export type Activity = 'busy' | 'idle' | 'slack'
/** how long (the game's seconds) with nothing to do before standing by turns to slacking */
export const SLACK_AFTER = 20
/** standing by: this much of their tiring; slacking: this much of a rest's shedding */
export const IDLE_TIRE = FATIGUE.idleShare
export const SLACK_REST = FATIGUE.slackRestShare
export const activityOf = (idle: number | undefined): Activity => (idle === undefined ? 'busy' : idle >= SLACK_AFTER ? 'slack' : 'idle')
/** their fatigue after `hours` (the game's) at work, tiring at `perHour` (tireNow) busy, as they're about */
export function workFatigue(fatigue: number, perHour: number, act: Activity, hours: number) {
  if (act === 'slack') return Math.max(0, fatigue - restPerHour * SLACK_REST * hours)
  return Math.min(100, fatigue + perHour * (act === 'idle' ? IDLE_TIRE : 1) * hours)
}
