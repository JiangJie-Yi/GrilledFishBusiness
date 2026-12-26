import { RUSH, STAFF_TIRED, type StaffWord } from './shopState'
import { BOSS_BODY, bossWorn } from '@/game/staff/bossStamina'
import { keep } from '@/game/system/hotKeep'
import { kindOf, type GuestKind } from '@/data/guests'
import type { SkillId, Worker } from '@/data/staff'
import type { NatureId } from '@/data/natures'
import { saidAt, wideShare } from '@/game/staff/faceLife'
import { natureOf, type Natured } from '@/game/staff/nature'

/**
 * How fast a line's said (item 1088, the owner's 「這邊要有對話冒泡的感覺，然後是一個字一個字出來，取決於說話速度。」): the bubble over someone's
 * head fills a character at a time as they say it (ui/kit/Typed), their mouth moving only till it's out, and the line stays up till it's
 * said and there's been a moment to read it. A Chinese or Japanese character is about a syllable (CJK_PER_S a second); letters, spaces and
 * digits go quicker (LATIN_PER_S); a mark isn't said, only a breath after it (PAUSE: a comma short, a full stop longer, each … a beat),
 * with more to come. All of it at the speaker's pace: the owner a little slower than the crew, the worn out slower still, a rush
 * quicker; and (item 1099) each one in their own way of speaking, by their age and their temper (Voice, below)
 */

/** characters a second as they're said: a Chinese or Japanese one (about a syllable), and any other (a letter, a space, a digit) */
export const CJK_PER_S = 7
export const LATIN_PER_S = 16
const CJK = /[぀-ヿ㐀-䶿一-鿿豈-﫿ｦ-ﾟ]/
/** the breath after a mark, in ms at pace 1 (the mark itself not said; none after the last character) */
export const PAUSE: Readonly<Record<string, number>> = {
  '，': 170, '、': 150, ',': 140, '；': 200, ';': 180, '：': 160, ':': 150,
  '。': 320, '.': 220, '！': 300, '!': 240, '？': 300, '?': 240,
  '…': 170, '～': 110, '~': 110, '—': 120, '♪': 150,
}
/** the first character a moment after the bubble's popped up (its pop: the CSS's g3-say-in) */
export const START_MS = 140
/** a moment to read the whole line once it's out, before it goes */
export const READ_MS = 1400

/** when each character of `text` comes out (ms from the line's going up), and when it's all said, at `pace` (1: the usual; 0.8: slower),
 * each breath after a mark `breath` as long again as one of that pace takes (item 1099: an old one's stops long, a delinquent's hardly at all) */
export function typeTimes(text: string, pace = 1, breath = 1): { at: number[]; end: number } {
  const chars = Array.from(text), at: number[] = []
  let t = START_MS
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i], mark = PAUSE[c]
    at.push(Math.round(t))
    // (a mark isn't said: only a breath after it, with more to come; anything else a syllable's time, or a letter's)
    if (mark !== undefined) { if (i < chars.length - 1) t += mark * breath / pace }
    else t += 1000 / (CJK.test(c) ? CJK_PER_S : LATIN_PER_S) / pace
  }
  return { at, end: Math.round(t) }
}
/** how long `text` takes to say at `pace`, breathing `breath` (ms from its going up) */
export const typedMs = (text: string, pace = 1, breath = 1) => typeTimes(text, pace, breath).end
/** (item 1526, the owner's 「客人的互動要更真實一點」) how long after a customer's order goes up over them it's said back by the one taking it (ms):
 * once they've said it all, and a beat to have heard it. It was said back as it was placed, as they walked in from the door or the bench, seconds
 * before they sat and said it (tests/e2e/_guest1526.mjs: the owner's echo 4.3 s ahead of the customer's own order) */
export const ECHO_BEAT = 450
export const echoAfter = (text: string, pace = 1, breath = 1) => typedMs(text, pace, breath) + ECHO_BEAT
/** how long a line's up: `hold`, as it was asked for, or longer, till it's said and read */
export const holdFor = (text: string, hold: number, pace = 1, breath = 1) => Math.max(hold, typedMs(text, pace, breath) + READ_MS)

/** (item 1885, the owner's 「人物講話的時候嘴巴要動大些」) a syllable of a line as the mouth has it: from `a` to `b` (ms from the line's going up), a wide one */
export type Syllable = { a: number; b: number; wide: boolean }
/** the marks that raise or lower the voice up to them */
const RAISED: Readonly<Record<string, number>> = { '！': 0.3, '!': 0.3, '？': 0.1, '?': 0.1, '♪': 0.15, '…': -0.3, '～': 0.1, '~': 0.1 }
/** a letter or a digit run is said this many to the syllable */
const LETTERS = 3
/**
 * The mouth of `text` as it comes out a character at a time (typeTimes, the same `pace` and `breath`): a Chinese or Japanese character a syllable,
 * letters by threes and by the word; shut at every mark for as long as they stop there, and once it's all said. Oftener wide the louder they are
 * (`loud`, 0..1), and before a ！, less before a ……
 */
export function mouthOf(text: string, pace = 1, breath = 1, loud = 0.5): Syllable[] {
  const chars = Array.from(text), { at } = typeTimes(text, pace, breath), out: Syllable[] = []
  // (the voice of each stretch between two marks, by the mark it ends at)
  const voice: number[] = []
  for (let i = chars.length - 1, v = 0; i >= 0; i--) { if (PAUSE[chars[i]] !== undefined) v = RAISED[chars[i]] ?? 0; voice[i] = v }
  let run = 0
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    if (PAUSE[c] !== undefined || /\s/.test(c)) { run = 0; continue }
    const cjk = CJK.test(c), ms = 1000 / (cjk ? CJK_PER_S : LATIN_PER_S) / pace, last = out[out.length - 1]
    if (!cjk && run > 0 && run < LETTERS) { last.b = at[i] + ms; run++; continue }
    run = cjk ? 0 : 1
    out.push({ a: at[i], b: at[i] + ms, wide: unit((c.codePointAt(0) ?? 0) * 31 + i, 0x5f356495) < wideShare(loud + voice[i]) })
  }
  return out
}
/** how open that is at `ms` from the line's going up: 0 shut, 1 a little, 2 wide */
export function mouthAt(line: readonly Syllable[], ms: number): 0 | 1 | 2 {
  for (let i = 0; i < line.length; i++) {
    const s = line[i]
    if (ms < s.a) return 0
    if (ms < s.b) return saidAt((ms - s.a) / (s.b - s.a), s.wide)
  }
  return 0
}

/**
 * Each one's way of speaking (item 1099, the owner's 「這個 Speech Bubbles 的文字速度取決於每個人性格與年齡會不同，可能年輕人會很快，長輩會比較
 * 慢」): how quick their syllables come (`rate`, their pace) and how long they stop after a mark against one as quick (`breath`). Their age
 * sets the ground of it (AGE_RATE, AGE_BREATH: quickest in the late teens and the twenties, slower with each decade on, an old one's stops
 * the longer; a child quick but out of breath), their temper (TEMPERS) moves it from there, and each one's a little their own (by their
 * number, or their id: the same each time they speak). A customer's age and temper are their kind's (GUEST_VOICE: the delinquent quick and
 * clipped, the old gentleman slow with long stops, the tourist feeling for the words); one of the staff's their own years and what's known
 * of them (staffVoice)
 */
export type Voice = { rate: number; breath: number
  /** (item 1885) how loud they are (0 hardly opening their mouth .. 1 at the top of it), and (item 1855) how slow their blinks come (1 the usual) */
  loud: number; blink: number }
/** how quick one of these years speaks against the usual (1), and how long they stop after a mark against one as quick: the points
 * between which it runs (years, ×), held at either end */
const AGE_RATE: readonly (readonly [number, number])[] = [[8, 1.0], [16, 1.2], [25, 1.2], [35, 1.06], [50, 0.95], [60, 0.86], [70, 0.76], [80, 0.68]]
const AGE_BREATH: readonly (readonly [number, number])[] = [[8, 1.3], [16, 0.95], [25, 0.95], [35, 1], [50, 1.05], [65, 1.12], [80, 1.2]]
const along = (pts: readonly (readonly [number, number])[], x: number) => {
  if (!(x > pts[0][0])) return pts[0][1]
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i]
    if (x <= x1) { const [x0, y0] = pts[i - 1]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0) }
  }
  return pts[pts.length - 1][1]
}
export const ageRate = (years: number) => along(AGE_RATE, years)
export const ageBreath = (years: number) => along(AGE_BREATH, years)

/** a temper, and what it makes of the way one of their age speaks (rate ×, breath ×) */
export type Temper = 'chatty' | 'lively' | 'rough' | 'brisk' | 'easy' | 'steady' | 'gentle' | 'careful'
export const TEMPERS: Readonly<Record<Temper, Pick<Voice, 'rate' | 'breath'>>> = {
  // (話多: one word on the last one's heels)
  chatty: { rate: 1.15, breath: 0.75 },
  // (活潑)
  lively: { rate: 1.08, breath: 0.9 },
  // (衝: quick and clipped, hardly a stop)
  rough: { rate: 1.12, breath: 0.6 },
  // (俐落: to the point)
  brisk: { rate: 1.05, breath: 0.85 },
  // (隨和: in no hurry)
  easy: { rate: 0.94, breath: 1.1 },
  // (穩重: each word weighed)
  steady: { rate: 0.9, breath: 1.25 },
  // (溫婉: soft and unhurried)
  gentle: { rate: 0.88, breath: 1.3 },
  // (斟酌: feeling for the words, in a language not their own)
  careful: { rate: 0.85, breath: 1.55 },
}
/** (items 1885, 1855) and what it makes of their face: how loud they are, and how slow they blink (the cool ones slowest; all of them do) */
export const TEMPER_FACE: Readonly<Record<Temper, Pick<Voice, 'loud' | 'blink'>>> = {
  chatty: { loud: 0.85, blink: 0.92 },
  lively: { loud: 0.8, blink: 0.9 },
  rough: { loud: 1, blink: 1.2 },
  brisk: { loud: 0.6, blink: 1 },
  easy: { loud: 0.5, blink: 1.08 },
  steady: { loud: 0.28, blink: 1.3 },
  gentle: { loud: 0.1, blink: 1.1 },
  careful: { loud: 0.3, blink: 1 },
}
/** each kind of customer (data/guests' KINDS): about how old they are, and their temper */
export const GUEST_VOICE: Readonly<Record<GuestKind, { years: number; temper: Temper }>> = {
  kid: { years: 9, temper: 'lively' },
  schoolboy: { years: 16, temper: 'lively' },
  schoolgirl: { years: 16, temper: 'lively' },
  delinquent: { years: 18, temper: 'rough' },
  gyaru: { years: 19, temper: 'chatty' },
  collegeStudent: { years: 20, temper: 'easy' },
  bosozoku: { years: 20, temper: 'rough' },
  maidCoser: { years: 21, temper: 'lively' },
  yukataLady: { years: 25, temper: 'gentle' },
  bandman: { years: 27, temper: 'easy' },
  officeLady: { years: 28, temper: 'lively' },
  foreignTourist: { years: 30, temper: 'careful' },
  nurse: { years: 32, temper: 'brisk' },
  salaryman: { years: 35, temper: 'brisk' },
  housewife: { years: 38, temper: 'chatty' },
  offShiftChef: { years: 38, temper: 'easy' },
  constructionWorker: { years: 42, temper: 'easy' },
  civilServant: { years: 45, temper: 'steady' },
  marketWorker: { years: 48, temper: 'rough' },
  uncle: { years: 52, temper: 'easy' },
  taxiDriver: { years: 56, temper: 'chatty' },
  grandma: { years: 73, temper: 'easy' },
  // (item 1567: the Taiwanese grandmother: older, and she talks)
  ama: { years: 76, temper: 'chatty' },
  grandpa: { years: 77, temper: 'steady' },
  // (item 1946)
  kidGirl: { years: 8, temper: 'chatty' },
  shrineMaiden: { years: 21, temper: 'gentle' },
  wrestler: { years: 23, temper: 'easy' },
  ballPlayer: { years: 24, temper: 'lively' },
  cabinCrew: { years: 29, temper: 'brisk' },
  florist: { years: 33, temper: 'gentle' },
  policeOfficer: { years: 36, temper: 'brisk' },
  fireCorps: { years: 40, temper: 'lively' },
  postman: { years: 44, temper: 'brisk' },
  monk: { years: 58, temper: 'steady' },
}
/** a number's own fraction (0..1) for `salt`: the same each time */
const unit = (n: number, salt: number) => {
  let h = Math.imul((n | 0) ^ salt, 0x2c1b873b)
  h = Math.imul(h ^ (h >>> 15), 0x297a2d39)
  return (((h ^ (h >>> 16)) >>> 0) % 1000) / 1000
}
/** one of these years and this temper's way of speaking, a little their own by `seed` (their rate 0.94 to 1.06 of it, their breath 0.9 to 1.1) */
export function voiceOf(years: number, temper: Temper, seed: number): Voice {
  const t = TEMPERS[temper]
  return {
    rate: ageRate(years) * t.rate * (0.94 + 0.12 * unit(seed, 0x68e31da4)),
    breath: ageBreath(years) * t.breath * (0.9 + 0.2 * unit(seed, 0x1b56c4e9)),
    ...TEMPER_FACE[temper],
  }
}
/** customer number `id`'s way of speaking: their kind's, a little their own */
export const guestVoice = (id: number): Voice => {
  const v = GUEST_VOICE[kindOf(id).kind]
  return voiceOf(v.years, v.temper, id)
}
/** how quick customer number `id` speaks (their pace), and how long they stop after a mark (their breath) */
export const guestPace = (id: number) => guestVoice(id).rate
export const guestBreath = (id: number) => guestVoice(id).breath
/** each customer's line while it's being said: which (`key`), till when (performance.now()) and at their pace. Their mouth moves till then,
 * its syllables at that pace (scene/people/FolkFigure), as the staff's go with their words (StaffWord's `out`); it was only ever moving as
 * they chatted to the one they came with, still as their own order came out a character at a time (item 1099). ui/kit/speechStore keeps
 * it with the line (guestSays, guestDone) */
export const GUEST_SAYING = keep(import.meta.hot, 'GUEST_SAYING', new Map<number, { key: number; at: number; until: number; pace: number; mouth: Syllable[] }>())
export function guestSays(id: number, key: number, text: string, now = performance.now()) {
  const v = guestVoice(id)
  GUEST_SAYING.set(id, { key, at: now, until: now + typedMs(text, v.rate, v.breath), pace: v.rate, mouth: mouthOf(text, v.rate, v.breath, v.loud) })
}
/** that line taken down (a newer one of theirs stays) */
export function guestDone(id: number, key: number) {
  if (GUEST_SAYING.get(id)?.key === key) GUEST_SAYING.delete(id)
}

/** (item 1969) one of the staff's temper is their nature's (game/staff/nature): what they're like is one thing, on their face and in how they talk */
export const NATURE_TEMPER: Readonly<Record<NatureId, Temper>> = { cool: 'steady', bold: 'rough', sunny: 'lively', gentle: 'gentle', shy: 'careful', hasty: 'brisk', dreamy: 'easy', sharp: 'chatty' }
/** one not known by name (the shop's own hands, there with nobody taken on for the job): from what is: their special skill first (quick hands, quick
 * words: 手腳俐落, 疾風, 天才 brisk; 職人魂, a craftsman's few words, steady; the early bird lively, the night owl easy), else how quick they are
 * about their work (their speed: 86 and over brisk, under 60 easy, as their hiring note says it), else their own (by their id) */
const SKILL_TEMPER: Partial<Record<SkillId, Temper>> = { quick: 'brisk', whirlwind: 'brisk', prodigy: 'brisk', craftsman: 'steady', earlyBird: 'lively', nightOwl: 'easy' }
const OWN_TEMPERS: readonly Temper[] = ['lively', 'brisk', 'easy', 'steady', 'chatty', 'gentle']
const idSeed = (id: string) => { let h = 0x811c9dc5; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193); return h | 0 }
export type Speaker = Pick<Worker, 'id' | 'speed'> & Partial<Pick<Worker, 'years' | 'look' | 'skills' | 'role' | 'zh' | 'skill' | 'stamina' | 'note' | 'intro'>>
export function staffTemper(w: Speaker): Temper {
  if (w.zh && w.look && w.years !== undefined && w.skill !== undefined && w.stamina !== undefined) return NATURE_TEMPER[natureOf(w as Natured)]
  for (const k of w.skills ?? []) { const t = SKILL_TEMPER[k]; if (t) return t }
  if (w.speed >= 86) return 'brisk'
  if (w.speed < 60) return 'easy'
  return OWN_TEMPERS[Math.floor(unit(idSeed(w.id), 0x3c6ef372) * OWN_TEMPERS.length)]
}
/** (a save from before their years were kept: their look's age group's middle) */
const LOOK_YEARS = { young: 24, middle: 40, old: 59 } as const
/** one of the staff's way of speaking: their own years and temper, a little their own */
export const staffVoice = (w: Speaker): Voice =>
  voiceOf(Number.isFinite(w.years) ? (w.years as number) : LOOK_YEARS[w.look?.age ?? 'middle'], staffTemper(w), idSeed(w.id))

/** the owner's pace: a little slower than the crew, his own easy way */
export const OWNER_PACE = 0.85
/** and how loud he is (item 1885): heard over his fire and the whole room */
export const OWNER_LOUD = 0.8
/** worn out, against their own pace; in a rush (a customer complaining of the wait: RUSH, these 2.5 s) */
export const WORN_PACE = 0.75
export const RUSH_PACE = 1.2
/** each of the staff's way of speaking, by id, and the till's ('role:cashier': whoever's at it, the owner if nobody): App keeps it with
 * SPEAKERS, by setVoices */
export const VOICES = keep(import.meta.hot, 'VOICES', new Map<string, Voice>())
export function setVoices(crew: readonly Speaker[]) {
  VOICES.clear()
  for (const w of crew) VOICES.set(w.id, staffVoice(w))
  const cashier = crew.find((w) => w.role === 'cashier') ?? crew.find((w) => w.role === 'manager')
  VOICES.set('role:cashier', cashier ? staffVoice(cashier) : { rate: OWNER_PACE, breath: 1, loud: OWNER_LOUD, blink: 1 })
}
/** how fast one of the crew (or the owner, 'owner') says things just now: their own way (VOICES), worn out or in a rush */
export function crewPace(id: string, now = performance.now()): number {
  const worn = id === 'owner' ? bossWorn(BOSS_BODY.fatigue) : STAFF_TIRED.has(id)
  return (id === 'owner' ? OWNER_PACE : VOICES.get(id)?.rate ?? 1) * (worn ? WORN_PACE : 1) * (now - RUSH.at < 2500 ? RUSH_PACE : 1)
}
/** how long one of the crew stops after a mark, against one as quick (the owner as anyone) */
export const crewBreath = (id: string) => (id === 'owner' ? 1 : VOICES.get(id)?.breath ?? 1)

/** (item 1885) how loud one of the crew (or the owner) is just now: their own way; worn out, hardly heard */
export function crewLoud(id: string): number {
  const own = id === 'owner' ? OWNER_LOUD : VOICES.get(id)?.loud ?? 0.5
  return (id === 'owner' ? bossWorn(BOSS_BODY.fatigue) : STAFF_TIRED.has(id)) ? own * 0.5 : own
}
/** a word of the crew's (or the owner's) to put up over their head (STAFF_TALK's entry): said from `now` at their pace and breath, all out
 * at `out`, up for `hold` ms or till it's said and read */
export function crewWord(key: number, id: string, text: string, hold: number, now = performance.now()): StaffWord {
  const pace = crewPace(id, now), breath = crewBreath(id), out = now + typedMs(text, pace, breath)
  return { key, id, text, at: now, pace, breath, out, mouth: mouthOf(text, pace, breath, crewLoud(id)), until: Math.max(now + hold, out + READ_MS) }
}
