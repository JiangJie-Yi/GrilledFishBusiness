// (item 1264, the owner's 「在沒營業的狀態下，我發現老闆與員工之間沒甚麼交流」) the reckoning behind a word between the owner and his staff with
// the shop shut (shops/grill/staff/closedTalk says them, from data/closedTalk's lines): the name he calls each by, which of his answers fits
// how things are, what a word while they wait is about, whom he asks what of before the doors open, and how often
import type { Lang } from '@/data/i18n'
import type { Role } from '@/data/staff'

/** fond of him (game/affinity's bond, 0..100; started at 50): he answers them warmly */
export const FOND_BOND = 70
/** cold with him: their words short, his a little careful */
export const COOL_BOND = 30
/** raining enough to speak of (game/world/weather's rainAt, 0..1) */
export const RAINY = 0.3
/** come in within this of the first of them (ms): answered together, one word to them all */
export const GROUP_MS = 4000
/** a word between him and one of them while they wait, every so many seconds (real), from the day's getting ready begun */
export const CHAT_GAP: readonly [number, number] = [22, 40]
/** what he asks of them before the doors open: no more than this many of them, each of a different job, so many seconds apart */
export const ASK_MOST = 3
export const ASK_GAP: readonly [number, number] = [6, 10]
/** what he asked of one of them reported done so many seconds (real) after (the floor's: their bar reported ready, as it is) */
export const DONE_AFTER: readonly [number, number] = [16, 26]
/** at the day's end, no more than this many of them (but those saying goodbye to all) saying so as they set off, each answered (the rest
 * go as the others do, his word to them all said) */
export const LEAVE_MOST = 4
/** their words at the day's end at least this far apart (ms), and from those saying goodbye to all: one after another, not all at once
 * (over different heads, read one by one; 1.3 s put the cooks', out by the back a moment after they set off, past their going) */
export const LEAVE_GAP = 700

/** the name he calls one of them by, from their whole name as the page shows it (data/people's personName): the given name, after the
 * space of a Japanese one; of a Taiwanese one of three characters or more its last two (two, all of it); in English the first word (the
 * given name first there). A given name of one character (高橋 亮) in Chinese as Taiwan calls one, 阿亮 (「亮辛苦了」 read as a slip); in
 * Japanese as it is (亮、来たか) */
export function callName(full: string, lang: Lang): string {
  const t = full.trim()
  if (!t) return ''
  if (lang === 'en') return t.split(/\s+/)[0]
  const sp = t.lastIndexOf(' ')
  const cs = [...t]
  const given = sp >= 0 ? t.slice(sp + 1) : cs.length >= 3 ? cs.slice(-2).join('') : t
  return lang === 'zh' && [...given].length === 1 ? `阿${given}` : given
}
/** a line with the one spoken to put in it ({n}) */
export const named = (line: string, n: string) => line.split('{n}').join(n)
/** two or more of them called at once: 阿健、春昌; in English Ken and Haruma, Ken, Yui and Haruma */
export function joinNames(names: readonly string[], lang: Lang): string {
  const ns = names.filter(Boolean)
  if (lang !== 'en') return ns.join('、')
  return ns.length <= 2 ? ns.join(' and ') : `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`
}
/** when each of those going home or up says so at the day's end (ms from the shop's shutting): as they set off (`at`, in the order they
 * do), put on till it's LEAVE_GAP from every word before it and from those said already (`taken`: the goodbyes to all) */
export function leaveTimes(at: readonly number[], taken: readonly number[], gap = LEAVE_GAP): number[] {
  const busy = [...taken]
  return at.map((t0) => {
    let t = t0
    while (busy.some((b) => Math.abs(b - t) < gap)) t += 100
    busy.push(t)
    return t
  })
}

export type InKind = 'plain' | 'rain' | 'fond' | 'cool'
/** his answer to one come in: the rain first (they've come through it), then how they get on */
export const replyKindIn = (o: { rain: number; bond: number }): InKind =>
  o.rain >= RAINY ? 'rain' : o.bond >= FOND_BOND ? 'fond' : o.bond <= COOL_BOND ? 'cool' : 'plain'
export type OutKind = InKind | 'tired'
/** his word seeing one off: the rain they're going out into, them worn out, then how they get on */
export const replyKindOut = (o: { rain: number; bond: number; tired: boolean }): OutKind =>
  o.rain >= RAINY ? 'rain' : o.tired ? 'tired' : o.bond >= FOND_BOND ? 'fond' : o.bond <= COOL_BOND ? 'cool' : 'plain'

export type ChatTopic = 'open' | 'rain' | 'tired' | 'fond' | 'cool' | 'plain'
/** what a word with one of them while they wait is about: the time to open come and gone (half the time: not every word of it), them
 * worn out, the rain (mostly), else how they get on; `roll` 0..1 */
export function chatTopic(o: { late: boolean; rain: number; tired: boolean; bond: number; roll: number }): ChatTopic {
  if (o.late && o.roll < 0.5) return 'open'
  if (o.tired) return 'tired'
  if (o.rain >= RAINY && o.roll < 0.75) return 'rain'
  return o.bond >= FOND_BOND ? 'fond' : o.bond <= COOL_BOND ? 'cool' : 'plain'
}

/** the order he asks of them in: the floor while the bar's to be got ready, (item 2029) a part-timer while the aisle's to be swept, the cooks, the store, the till, (item 1549) his manager */
const ASK_ORDER: readonly Role[] = ['server', 'part', 'chef', 'sous', 'stock', 'cashier', 'manager']
/**
 * Whom he asks something of next before the doors open, of those in at their places (`present`): one of each job, none asked already
 * this getting ready (`asked`, by id), the floor only while the bar's still to be wiped and laid (`barReady` false), (item 2029) a
 * part-timer only while the aisle's still to be swept (`swept` false), no more than ASK_MOST in all; none, null
 */
export function nextAsk(present: readonly { id: string; role: Role }[], asked: ReadonlySet<string>, barReady: boolean, swept = false): string | null {
  if (asked.size >= ASK_MOST) return null
  const roles = new Set<Role>()
  for (const p of present) if (asked.has(p.id)) roles.add(p.role)
  for (const role of ASK_ORDER) {
    if (roles.has(role) || (role === 'server' && barReady) || (role === 'part' && swept)) continue
    const p = present.find((x) => x.role === role && !asked.has(x.id))
    if (p) return p.id
  }
  return null
}
/** those come in near enough together to be answered at once: the first of them and all within GROUP_MS of them (in the order they came) */
export function cameTogether<T extends { at: number }>(pending: readonly T[]): T[] {
  if (!pending.length) return []
  const first = pending[0].at
  return pending.filter((p) => p.at - first <= GROUP_MS)
}
/** a time `range` seconds on (as ms), `roll` 0..1 along it */
export const gapMs = (range: readonly [number, number], roll: number) => (range[0] + (range[1] - range[0]) * roll) * 1000

/**
 * (item 1580, the owner's 「就是說的話得對上行動」) the asks before the doors open that have them go and do a job, by the ask's place in
 * data/closedTalk's PREP_ASK list: the third cook's, plates out to the pass off the racks (GuestBar3D's plater walker, the run they make for
 * it with the shop open), reported done once they're back with it (PREP_DONE's, not on a timer). The rest are their getting-ready work where
 * they stand (item 1117: the board, the till, the stock counted, the floor's wiping and laying), done as asked: none
 */
export type PrepJob = 'plates'
export const PREP_JOBS: Partial<Record<Role, readonly PrepJob[]>> = { sous: ['plates', 'plates'] }
export const prepJobOf = (role: Role, k: number): PrepJob | null => PREP_JOBS[role]?.[k] ?? null
