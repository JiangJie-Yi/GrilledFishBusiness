/**
 * What each of the staff turns to with nothing to do (item 1958, the owner's 「女店員在偷閒時，多半是划手機或用手機看短影音。」; item 1959, his 「場內員工沒事做的時候，也會滑滑手機、閒聊或聊聊
 * 時事、看看電視、討論電視內容。」): their phone, a few words with whoever's by them (of nothing much, of what's going round, of what's on the TV they can both see), a look up at the TV, or
 * just stood there a while. Stood by, they'd only ever looked round and swayed.
 *
 * Which, by who they are: a nature's own likings (data/natures), the women's their phone most of all; the likelier what there's just now (someone near and free, the TV on and in
 * sight), and seldom the same thing twice running. It's how they're drawn and no more: no work of theirs reads any of it, none of it is waited for. The moment there's something to do (or the
 * owner's by, or a customer wants them) it's over: `drops`, looked at every frame by whoever draws them (scene/people/StaffFigure), and their hands go to the work with the phone still on its way
 * to the pocket. Played by shops/grill/staff/IdleLife.
 *
 * A busy evening leaves the kitchen no more than a few seconds with their hands down, the floor and the till half a minute here and there: so it's between two jobs at their place too, their hands
 * where they are (a glance up at the TV, a word across the counter); a word to one going by; and what nobody's been at the longest comes round first (`due`, `idleTopic`).
 */
import { IDLE_TALK, type IdleTopic } from '@/data/idleTalk'
import type { NatureId } from '@/data/natures'
import type { PhoneBeat, PhoneHabit, PhoneStance } from '@/game/people/phoneActs'
import { keep } from '@/game/system/hotKeep'
import type { TvShow } from '@/game/world/doorTv'

export type IdleAct = 'stand' | 'phone' | 'talk' | 'tv'
/** how much each nature's for each (parts of one another) */
export const IDLE_LIKES: Readonly<Record<NatureId, Readonly<Record<IdleAct, number>>>> = {
  cool: { phone: 2, talk: 1, tv: 2, stand: 3 }, bold: { phone: 1.5, talk: 4, tv: 3, stand: 1 }, sunny: { phone: 3, talk: 5, tv: 2, stand: 1 }, gentle: { phone: 2, talk: 4, tv: 2, stand: 2 },
  shy: { phone: 6, talk: 1, tv: 2, stand: 1.5 }, hasty: { phone: 4, talk: 2, tv: 1, stand: 1.5 }, dreamy: { phone: 3, talk: 2, tv: 4, stand: 3 }, sharp: { phone: 4, talk: 2.5, tv: 2.5, stand: 2 },
}
const PLAIN: Readonly<Record<IdleAct, number>> = { phone: 3, talk: 3, tv: 2, stand: 2 }
/** the women's phone, over their nature's: more than half of what they turn to, and it's what they're longest at; a talk's no likelier than so many times over for the time since the last */
export const HERS = 18, HER_TALK = 1.3
/** what they've just been at, less of it straight again (a woman's phone but a little) */
const AGAIN = { phone: 0.45, talk: 0.3, tv: 0.35, stand: 0.15 } as const
export type IdleWho = { nature?: NatureId; female?: boolean }
/** what there is to turn to just now: someone near and free to talk to, the TV on and in sight, their phone (not with the owner close by) */
export type IdleCan = { talk: boolean; tv: boolean; phone: boolean }
/**
 * How much likelier a thing gets the longer nobody in the shop's been at it (`since`, the shop's s): up to so many times (`most`), all of that by `by`. Left to chance alone, a whole evening went
 * by with no two of them exchanging a word
 */
export const DUE = { talk: { by: 50, most: 5 }, tv: { by: 60, most: 3 } } as const
export const due = (what: keyof typeof DUE, since: number) => 1 + (DUE[what].most - 1) * Math.min(1, Math.max(0, since) / DUE[what].by)
export type IdleSince = { talk: number; tv: number }
const NO_WAIT: IdleSince = { talk: 0, tv: 0 }
/** what one turns to (`r` 0..1), what they were last at `last`; how long since anybody was at each (`since`) */
export function idlePick(who: IdleWho, can: IdleCan, last: IdleAct | null, r: number, since: IdleSince = NO_WAIT): IdleAct {
  const like = who.nature ? IDLE_LIKES[who.nature] : PLAIN
  const w = { phone: can.phone ? like.phone + (who.female ? HERS : 0) : 0, talk: can.talk ? like.talk * Math.min(who.female ? HER_TALK : Infinity, due('talk', since.talk)) : 0, tv: can.tv ? like.tv * due('tv', since.tv) : 0, stand: like.stand }
  if (last) w[last] *= last === 'phone' && who.female ? 0.8 : AGAIN[last]
  let p = r * (w.phone + w.talk + w.tv + w.stand)
  for (const k of ['phone', 'talk', 'tv', 'stand'] as const) if ((p -= w[k]) < 0) return k
  return 'stand'
}

/** how long with nothing to do before they turn to anything (the shop's s: a minute of its clock), by their nature: an impatient one straight away, a steady one in their own time. (A busy
 * evening's idle moments are a few seconds long: at twice this, the whole of most of them went by just stood there) */
const SETTLES: Partial<Record<NatureId, number>> = { hasty: 1.4, sunny: 1.8, bold: 2.2, shy: 3, cool: 4 }
export const settles = (n?: NatureId, female = false) => (SETTLES[n as NatureId] ?? 2.6) * (female ? HER_EASE : 1)
/** (the women's phone is out the sooner, and out again the sooner once what it was put away for is over; not begun on with a word for so long after (s)) */
export const HER_EASE = 0.5, HER_PHONE = 30
/** stopped where they are for this long first (s): the half a second the stocker stands at a shelf between one leg of it and the next is no time to reach for a phone, and put it back */
export const STOPPED = 0.9
/** whether they've been at nothing long enough to turn to something: `idle` since their last job, on their way back from it too; `stopped`, since they came to a stand with nothing to do (s) */
export const settled = (idle: number, stopped: number, n?: NatureId, female = false) => stopped >= STOPPED && Math.max(idle, stopped) >= settles(n, female)
/** how long they're at each (s): the phone, the TV, stood; between one thing and the next, a moment of nothing. A talk's as long as what's said. `glance`: up at the TV with their hands still at
 * what they have at their place, no longer than a cook takes their eyes off it */
export const IDLE_S: Readonly<Record<'phone' | 'tv' | 'stand' | 'gap' | 'glance', readonly [number, number]>> = { phone: [16, 44], tv: [9, 20], stand: [4, 8], gap: [1.5, 4], glance: [2.6, 5] }
/** an impatient one's soon done with it */
export const idleFor = (what: keyof typeof IDLE_S, n: NatureId | undefined, r: number) => (IDLE_S[what][0] + (IDLE_S[what][1] - IDLE_S[what][0]) * r) * (n === 'hasty' ? 0.6 : 1)

/** the owner this near (the world's m), the phone's put away; not taken out with him this near */
export const OWNER_BY = { away: 1.6, out: 2.5 } as const
/** whether what they're at is dropped this instant: something to do, not at ease where they stand, someone wanting them (`wanted`: the till, a colleague, the owner's word), the owner by them (their
 * phone); a customer to greet (`greets`), but for a talk: that waits while they do, and goes on */
export const drops = (what: IdleAct, now: { idle: boolean; free: boolean; owner: number; wanted: boolean; greets?: boolean }) =>
  what !== 'stand' && (!now.idle || !now.free || now.wanted || (!!now.greets && what !== 'talk') || (what === 'phone' && now.owner < OWNER_BY.away))

// ---------------------------------------------------------------------------------------------------- who two of them are
/**
 * Who one with nothing to do has a few words with: across the counter or the board, the till and the kitchen's near end, as they do in a small shop (`near`, the world's m; the nearest first). One as
 * free as they are; or, the shop not flat out, one stood at a job of their hands in the kitchen or at the till with nobody at it (they answer as they work), or one going by with nothing in their
 * hands (`pass`: over their shoulder as they go). Those stood at a customer's are with the customer. Broken off with either gone further off than `far`: it carries from the till to the pass (9.9 m),
 * a cook gone over there to plate up in the middle of it calls back over their shoulder (at 8, more than half of the talks ended on the first line, nobody answering). `level`: on the same floor, the
 * till's high chair a good 0.8 up from it (at 0.6, whoever sat there had nobody to talk to all night)
 */
export const TALK_BY = { near: 5.4, pass: 3.4, far: 11, level: 1.6 } as const
/** the shop flat out from this load on (dozeNudge's CREW_LOAD: 0.55 is pressed): nobody with something in hand is talked to */
export const TALK_LOAD = 0.85
export type TalkMate = { d: number; free: boolean; stays: boolean; atPost: boolean; passing: boolean; quiet: boolean }
export const mayTalk = (m: TalkMate, flatOut: boolean) =>
  m.quiet && (m.free ? m.d < TALK_BY.near : !flatOut && ((m.stays && m.atPost && m.d < TALK_BY.near) || (m.passing && m.d < TALK_BY.pass)))
/** one as free as they are before one at their work, one at their work before one going by; else the nearest */
export const talkRank = (m: TalkMate) => m.d + (m.free ? 0 : m.passing ? 2 * TALK_BY.near : TALK_BY.near)
/** a talk with a customer to greet in the middle of it: it waits this long for them (ms), and goes on; longer, it's left at that */
export const TALK_WAITS = 7000

// ---------------------------------------------------------------------------------------------------- what two talk of
/** which of the talk's topics goes with what's on the TV (none: a coded channel) */
export const TOPIC_ON: Readonly<Record<TvShow, IdleTopic | null>> = { baseball: 'ball', sports: 'ball', pregame: 'ball', weather: 'weather', news: 'news', cooking: 'cooking', ocean: 'ocean', coded: null }
/** the three kinds of it: nothing in particular, what's going round, what's on */
export type TalkKind = 'small' | 'affairs' | 'tv'
export const kindOfTopic = (t: IdleTopic): TalkKind => (t === 'small' || t === 'affairs' ? t : 'tv')
const NO_AGO: Readonly<Record<TalkKind, number>> = { small: 0, affairs: 0, tv: 0 }
/** what two of them talk of (`r` 0..1): whichever of the three's been left the longest, more often than not (`since`, the shop's s; `on`, what's on where one of the two sees it: with something to
 * say of it) */
export function idleTopic(on: TvShow | null, r: number, since: Readonly<Record<TalkKind, number>> = NO_AGO): IdleTopic {
  const tv = on ? TOPIC_ON[on] : null, w = (k: TalkKind) => (k === 'tv' && !tv ? 0 : (20 + Math.min(300, Math.max(0, since[k]))) ** 3)
  let p = r * (w('tv') + w('affairs') + w('small'))
  if ((p -= w('tv')) < 0) return tv!
  return p < w('affairs') ? 'affairs' : 'small'
}
/** a pack dealt out a card at a time, each once before any comes round again (and never the same one twice as it's shuffled) */
export type Pack = { left: number[]; last: number }
export const newPack = (): Pack => ({ left: [], last: -1 })
export function deal(p: Pack, n: number, r: () => number): number {
  if (!p.left.length) {
    p.left = Array.from({ length: n }, (_, i) => i)
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p.left[i], p.left[j]] = [p.left[j], p.left[i]] }
    if (n > 1 && p.left[p.left.length - 1] === p.last) p.left.unshift(p.left.pop()!)
  }
  return (p.last = p.left.pop()!)
}
/** the next that `fits`, those that don't left in the pack for when they do; -1, none of them does */
export function dealFit(p: Pack, n: number, fits: (i: number) => boolean, r: () => number): number {
  const take = () => { for (let i = p.left.length - 1; i >= 0; i--) if (fits(p.left[i])) return (p.last = p.left.splice(i, 1)[0]); return -1 }
  const got = take()
  if (got >= 0) return got
  // (all of those that do dealt: another pack of them, over those still left; the last one dealt not first again)
  const more = Array.from({ length: n }, (_, i) => i).filter((i) => !p.left.includes(i))
  for (let i = more.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [more[i], more[j]] = [more[j], more[i]] }
  const again = more.indexOf(p.last)
  if (again > 0) more.unshift(...more.splice(again, 1))
  p.left.push(...more)
  return take()
}
/** the next talk of a topic, by the packs it keeps */
export const nextTalk = (packs: Map<string, Pack>, topic: IdleTopic, r: () => number) => {
  let p = packs.get(topic)
  if (!p) packs.set(topic, (p = newPack()))
  return IDLE_TALK[topic][deal(p, IDLE_TALK[topic].length, r)]
}

// ---------------------------------------------------------------------------------------------------- who's at their phone
/**
 * One at their phone, while there's an entry of theirs: whoever has them at it (staff/IdleLife in the shop, the room upstairs) puts it in, StaffFigure draws it and keeps `at`, how far into it
 * they are (s); taken out, the phone goes back in the pocket at once, whatever their hands go on to.
 */
export type CrewPhone = {
  /** the spell's own (phoneActs' phoneAt), how long (s), what they're mostly at on it */
  seed: number; len: number; habit: PhoneHabit; at: number
  /** a call instead (phoneActs' callAt): rung, or ringing them; who's on the line (CALLED) */
  call?: 'in' | 'out'; who?: number
  /** how they are at it, if not as they stand or sit (laid down upstairs: 'lie') */
  stance?: PhoneStance
  /** sat at a table: how high a hand's middle has to be out over its top (their body's frame) */
  over?: number
  /** off the shop's floor: at it whatever the shop has for them (upstairs; the owner's, his own figure's to say) */
  own?: boolean
  /** a page of his own first, read something out of (the owner's: phoneActs' ownAt) */
  reads?: boolean
  /** (item 1977) a call by its own beats, not one made up to its length (phoneActs' roundAt): the suppliers rung (game/stock/stockTake's orderCall) */
  round?: readonly (readonly [PhoneBeat, number])[]
}
export const CREW_PHONE = keep(import.meta.hot, 'CREW_PHONE_1951', new Map<string, CrewPhone>())
/** what each of them's at with nothing to do, just now (none: at their work, or only just stood by): the TV's looks go by it, and the checks */
export const IDLE_NOW = keep(import.meta.hot, 'IDLE_NOW_1959', new Map<string, IdleAct>())
/** one in how many of their spells at the phone's a call come in, for a word or two */
export const CALL_ODDS = 0.12
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __crewPhone: CREW_PHONE, __idleNow: IDLE_NOW })
