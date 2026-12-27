/** (item 1960) What's said of how it goes between them: the day's log's line for each turn of it (game/staff/heartDay's news), and how two of them (or three) stand, by name and in one line, for the
 * relations chart. Pure; the words are data/heartNews's (and data/dormTalk's TIE_NEWS, item 1684's). */
import { TIE_NEWS } from '@/data/dormTalk'
import { HEART_NEWS, HEART_OWNER, ROW_NAMES, ROW_NEWS, STAND_SAYS, STATE_NAMES, STEP_NAMES, WHY_SAYS, type Said } from '@/data/heartNews'
import type { Lang } from '@/data/i18n'
import { OWNER, mutual, whyOf, type Heart, type Step, type Three, type Why } from './courtship'
import { SHOWS_AT } from './friction'
import type { HeartNews } from './heartDay'
import { CLOSE_AT, EX_WAIT, SNUB_UNDER, type Tie } from './romance'

const fill = (s: Said, lang: Lang, by: Record<string, string>) => {
  const t = s[lang].replace(/\{(\w+)\}/g, (whole, k: string) => by[k] ?? whole)
  // (the owner's 'the boss' at the start of a sentence)
  return lang === 'en' ? t.replace(/(^|[.!?] )the boss/g, '$1The boss') : t
}
/** their names as the lines have them (the owner's his own) */
export const namesFor = (name: (id: string) => string, lang: Lang) => (id: string) => (id === OWNER ? HEART_OWNER[lang] : name(id))
/** why, in words: `c` the more winning of the two, `by` who feels it, `other` who doesn't */
const whyIn = (why: Why, lang: Lang, by: Record<string, string>) => fill(WHY_SAYS[why], lang, by)

/** the log's line; `charm`: how winning someone is */
export function newsSays(n: HeartNews, lang: Lang, nameOf: (id: string) => string, charm: (id: string) => number): string {
  const name = namesFor(nameOf, lang), at: Record<string, string> = { a: name(n.a), b: name(n.b) }
  switch (n.k) {
    case 'date': case 'spat': case 'makeup': case 'break': return fill(TIE_NEWS[n.k], lang, { ...at, v: String(Math.round(n.bond)) })
    case 'tease': case 'spark': case 'cooled': {
      const other = n.by === n.a ? n.b : n.a
      Object.assign(at, { by: name(n.by), other: name(other), c: name(charm(n.a) >= charm(n.b) ? n.a : n.b) })
      at.why = whyIn(n.why, lang, at)
      return fill(n.k === 'tease' && n.why === 'alone' ? HEART_NEWS.teaseAlone : HEART_NEWS[n.k], lang, at)
    }
    case 'vying': case 'coldwar': return fill(STAND_SAYS[n.k], lang, { ...at, x: name(n.x) })
    case 'jealous': case 'showdown': case 'chosen': case 'neither': case 'bowed': return fill(HEART_NEWS[n.k], lang, { ...at, x: name(n.x) })
    case 'row': { const l = ROW_NEWS[n.over]; return fill(l[0], lang, at) }
    case 'moves': return fill(n.quits ? HEART_NEWS.quits : HEART_NEWS.moves, lang, at)
    default: return fill(HEART_NEWS[n.k], lang, { ...at, over: ROW_NAMES[n.over][lang], by: n.by ? name(n.by) : '' })
  }
}
/** the owner's word with two of them, gone well or not */
export const talkedSays = (a: string, b: string, over: Tie['over'], well: boolean, lang: Lang, name: (id: string) => string) =>
  fill(well ? HEART_NEWS.talkedWell : HEART_NEWS.talkedPoor, lang, { a: name(a), b: name(b), over: ROW_NAMES[over ?? 'dishes'][lang] })

/** how two of them stand, the most telling thing of it first (the chart's colour and name for their line) */
export type Stand = 'three' | 'omen' | 'row' | 'spat' | 'companion' | 'dating' | 'spark' | 'tease' | 'warm' | 'ex' | 'good' | 'cold' | 'same'
export type Between = { stand: Stand; step: Step | 4; name: Said; says: string }
/** `t` their tie, `v` their bond, `three` the three it's between just now, `day` the business day; `companion`: one of them's his */
export function standOf(a: Heart, b: Heart, i: { t?: Tie; v: number; three?: Three | null; day: number; companion?: boolean; lang: Lang; name: (id: string) => string }): Between {
  const { t, v, three, day, lang } = i, name = namesFor(i.name, lang), at: Record<string, string> = { a: name(a.id), b: name(b.id) }
  const step: Step | 4 = t?.s || i.companion ? 4 : t?.r ?? 0
  // (in the three of them: the two after the same one, and each of theirs)
  if (three && [three.x, three.a, three.b].filter((id) => id === a.id || id === b.id).length === 2) {
    return { stand: 'three', step, name: STATE_NAMES.three, says: fill(STAND_SAYS[(['jealous', 'vying', 'coldwar', 'showdown'] as const)[three.k]], lang, { x: name(three.x), a: name(three.a), b: name(three.b) }) }
  }
  if (t?.omen !== undefined) return { stand: 'omen', step, name: STATE_NAMES.omen, says: fill(STAND_SAYS.omen, lang, at) }
  if ((t?.q ?? 0) >= SHOWS_AT) return { stand: 'row', step, name: STATE_NAMES.row, says: fill(STAND_SAYS.row, lang, { ...at, over: ROW_NAMES[t!.over ?? 'dishes'][lang] }) }
  if (t?.s === 'spat') return { stand: 'spat', step, name: STATE_NAMES.spat, says: fill(STAND_SAYS.spat, lang, at) }
  if (i.companion) return { stand: 'companion', step, name: STEP_NAMES[4], says: fill(STAND_SAYS.companion, lang, { a: name(a.id === OWNER ? b.id : a.id) }) }
  if (t?.s) return { stand: 'dating', step, name: STEP_NAMES[4], says: fill(STAND_SAYS.dating, lang, { ...at, n: String(Math.max(1, day - (t.at ?? day) + 1)) }) }
  if (step) {
    const why = whyOf(a, b, v, t), by = t!.by ?? a.id, other = by === a.id ? b.id : a.id
    Object.assign(at, { by: name(by), other: name(other), c: name(a.charm >= b.charm ? a.id : b.id) })
    at.why = whyIn(why, lang, at)
    const alone = step >= 2 && !mutual(a, b, v, t)
    return { stand: step === 3 ? 'spark' : step === 2 ? 'tease' : 'warm', step, name: STEP_NAMES[step], says: fill(alone ? STAND_SAYS.alone : STAND_SAYS[step as 1 | 2 | 3], lang, at) }
  }
  if (t?.ex !== undefined && day - t.ex < EX_WAIT) return { stand: 'ex', step, name: STATE_NAMES.ex, says: fill(STAND_SAYS.ex, lang, at) }
  const k = v >= CLOSE_AT ? 'good' : v < SNUB_UNDER ? 'cold' : 'same'
  return { stand: k, step, name: k === 'same' ? STEP_NAMES[0] : STATE_NAMES[k], says: fill(STAND_SAYS[k], lang, at) }
}
