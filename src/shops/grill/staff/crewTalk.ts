/**
 * Who of the crew says what, and when (item 324, the owner's, 2026-11-18: 「老闆與員工說的話還是很不自然，然後員工多半沉默?」): over their
 * heads (StaffWords, from game/shopState's STAFF_TALK), from the lines in data/crewLines. A customer in: the owner calls the welcome and two
 * or three more of those in pass it on, one after another; out of the door: thanks from one or two; an order taken: said back; busy: a
 * call; quiet, now and then two of them have a word, warm or curt as they get on (game/affinity's pairs), oftener as the air's warmer. Only
 * those in the shop just now speak (clocked in and not gone home: ON_DUTY); never the same line twice running.
 *
 * (item 372, the owner's, 2026-11-19: 「員工都沒說話很怪」: measured, 90 s of a busy evening at x2, the owner 61 lines, one every 1.5 s, and
 * each of the staff 2 to 16, all of them the welcome and thanks passed on; not a word between them, busy. Now the welcome's called first by
 * the floor, who see the door, the owner joining it now and then; an order's said back by the second cook as often as the owner; busy, two
 * of them call to each other at their work (CREW_BUSY) every 8 to 14 s; and each of those in has a word to themselves now and then, of
 * their own job or the part of the night it is (CREW_SELF, CREW_SELF_TIME).)
 */
import { CREW_ANSWER, CREW_BEHIND, CREW_BEHIND_OK, CREW_BUSY, CREW_CHAT, CREW_CHAT_MOMENT, CREW_COAL, CREW_ECHO, CREW_HANDOFF, CREW_LENT, CREW_PAYGO, CREW_PLATES, CREW_PRAISED, CREW_SELF, CREW_SELF_TIME, CREW_SOAKED, CREW_SORRY, CREW_TAKE, CREW_THANKS, CREW_TOTILL, CREW_WELCOME, OWNER_LIFT, SOAKED_SAY, CHAT_NEEDS, SELF_NEEDS, SELF_TIME_NEEDS, type MomentChat } from '@/data/crewLines'
import { CHARM_THANKS } from '@/data/charmLines'
import { riceAnswer, type RiceId } from '@/data/rice'
import type { Lang } from '@/data/i18n'
import type { Said } from '@/data/talkLines'
import { fits, freshIndex, sayFresh, talkCtx } from '@/game/guests/talkPick'
import { getClock } from '@/ui/kit/clockStore'
import { echoOf, TICKET_HEARD } from '@/data/lines'
import type { Role } from '@/data/staff'
import { answerDue, answerer, type TicketKind } from '@/game/kitchen/orderTickets'
import { NATURE_SELF } from '@/data/natureLines'
import { pairNow } from '@/game/staff/affinity'
import { natureBy, PRAISED, suited } from '@/game/staff/nature'
import { ATMOS, CREW_ROLES, HEARING, moodFor, ON_DUTY, SHOP, SPEAKERS, STAFF_GAZE, STAFF_TALK, TILL_TALK } from '@/game/world/shopState'
import { DOZE_SEEN } from '@/game/staff/dozeNudge'
import { IDLE_NOW } from '@/game/staff/idleActs'
import { SMALL } from '@/game/staff/moodCues'
import { fitting, type TalkNow } from '@/game/staff/quietTalk'
import { QUIET_TILL } from '@/shops/grill/till/paying'
import { TAKEOUT } from '@/shops/grill/bar'
import { busyUntil, WORD_LATE } from '@/game/money/payTalk'
import { crewBreath, crewPace, crewWord, echoAfter, holdFor } from '@/game/world/speechPace'
import { talkPart } from '@/game/staff/talkTime'
import { replaces } from '@/scene/kit/hot'
import { EAVE_SAY } from '@/data/eaveLines'
import { PART_WORK } from '@/data/partLines'
import type { PartJob } from '@/game/staff/partTime'
import { partLifeOf, partOwn } from '@/game/staff/partWords'

/** those in the shop and at work just now, the owner first */
export const inShop = () => ['owner', ...[...ON_DUTY.in.keys()].filter((id) => !ON_DUTY.out.has(id))]
/** each one's job (App's CREW_ROLES), the owner his own */
const roleOf = (id: string): Role | 'owner' | undefined => (id === 'owner' ? 'owner' : CREW_ROLES.get(id))
/** who's out on the floor and sees the door (item 1549: the manager at the counter too; item 2029: and the part-timers), who's in the kitchen */
const onFloor = (id: string) => { const r = roleOf(id); return r === 'server' || r === 'part' || r === 'cashier' || r === 'manager' }
/** the person an id speaks as (the till's words go by its role, or the owner's with no cashier: StaffWords' `who`) */
const speaker = (id: string) => SPEAKERS.get(id) ?? id
const aCook = (id: string) => { const r = roleOf(id); return r === 'chef' || r === 'sous' }

const lastPick = new Map<string, number>()
/** (item 1723) one of a pool of lines, by the moment and not one said lately (game/guests/talkPick); (item 1969) of those `who`'s nature would say */
const line = (pool: readonly Said[], who?: string) => { const c = getClock(); return sayFresh(suited(pool, who ? natureBy(who) : undefined), c.day, c.minute) }
/** (item 1969) how often a word to themselves is one only somebody like them would say (data/natureLines) */
const OWN_WAY = 0.35
/** one of a list of a said and its answer, not one said lately */
function pickTwo(list: readonly (readonly [string, string])[]): readonly [string, string] {
  const c = getClock(), i = freshIndex(list.length, (j) => list[j][0], () => undefined, c.day, c.minute)
  return list[Math.max(0, i)]
}
/** how often a quiet word between two is about the moment, when one fits */
const MOMENT_CHANCE = 0.45
/** one of CREW_CHAT_MOMENT that fits just now (null: none), not said lately */
function pickMoment(list: readonly MomentChat[]): readonly [string, string] | null {
  const c = getClock(), ctx = talkCtx(c.day, c.minute)
  if (!list.some((m) => fits(m.when, ctx))) return null
  const i = freshIndex(list.length, (j) => list[j].a, (j) => list[j].when, c.day, c.minute)
  return i >= 0 && fits(list[i].when, ctx) ? [list[i].a, list[i].b] : null
}
/** one of a list, not the one picked last time from it */
function pick<T>(key: string, list: readonly T[]): T {
  let k = Math.floor(Math.random() * list.length)
  if (list.length > 1 && k === lastPick.get(key)) k = (k + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length
  lastPick.set(key, k)
  return list[k]
}
const shuffled = <T,>(a: readonly T[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1])
// (the timers of what's to be said, cleared with the module on a hot update)
const timers = new Set<number>()
replaces(import.meta.hot, () => { for (const t of timers) window.clearTimeout(t); timers.clear() })
/** till when each one's word is showing (a second one from them waits for it: the owner's welcome came over his echo of an order a tenth
 * of a second after it) */
const speaking = new Map<string, number>()
/** when each one last began a word (performance.now()) */
const spoke = new Map<string, number>()
/** said over `id`'s head `after` ms on (or once their word before is done), for `hold` ms; (item 1264) when it goes up and for how long, as
 * it turned out (ms from now) */
export function sayOver(id: string, text: string, after = 0, hold = 2400): { after: number; hold: number } {
  const now0 = performance.now()
  // (up till it's said, a character at a time at their pace and breath (items 1088, 1099), and read: a word of theirs after it waits that long)
  hold = holdFor(text, hold, crewPace(id), crewBreath(id))
  after = Math.max(after, (speaking.get(id) ?? 0) - 500 - now0)
  speaking.set(id, now0 + after + hold)
  spoke.set(id, now0 + after)
  // (item 1526: when its time comes, they're still saying something said some other way (the till's lines), or a customer's saying
  // something to them: it waits for that and a beat, not said over it or cutting it off; let go if that's more than WORD_LATE past its time)
  const dueAt = now0 + after
  const push = () => {
    const now = performance.now(), busy = busyUntil(STAFF_TALK, id, speaker, now, HEARING)
    if (busy > now) {
      if (busy - dueAt > WORD_LATE) return
      const t = window.setTimeout(() => { timers.delete(t); push() }, busy - now)
      timers.add(t)
      return
    }
    STAFF_TALK.push(crewWord(now + Math.random(), id, text, hold, now))
  }
  if (after <= 0) { push(); return { after: 0, hold } }
  const t = window.setTimeout(() => { timers.delete(t); push() }, after)
  timers.add(t)
  return { after, hold }
}
const lastAt = new Map<string, number>()
/** not more often than every `ms` for this kind */
const due = (kind: string, ms: number) => { const now = performance.now(); if (now - (lastAt.get(kind) ?? -1e9) < ms) return false; lastAt.set(kind, now); return true }

/** (ms, item 1929) one come in wet through answered this long after they've begun to say so */
const SOAKED_AFTER = 1100
/** a customer in: the welcome, called first by one on the floor (who see the door; the owner only with nobody else in), passed on by one
 * or two more, the owner among them a third of the time, each their own way of calling it */
// (item 1133: those who call it given back, each with how long after the first they start, for them to look round at whoever's come in)
export function crewWelcome(lang: Lang): { id: string; after: number }[] {
  if (!due('welcome', 2500)) return []
  const all = inShop()
  const floor = shuffled(all.filter(onFloor))
  const first = floor[0] ?? shuffled(all.filter((id) => id !== 'owner'))[0] ?? 'owner'
  const more = shuffled(all.filter((id) => id !== first && id !== 'owner')).slice(0, Math.random() < 0.5 ? 1 : 2)
  if (first !== 'owner' && Math.random() < 0.35) more.splice(Math.floor(Math.random() * (more.length + 1)), 0, 'owner')
  sayOver(first, line(CREW_WELCOME[lang], first), 0, 2600)
  const callers = [{ id: first, after: 0 }]
  more.forEach((id, k) => { const after = 280 + k * (260 + Math.random() * 260); callers.push({ id, after }); sayOver(id, line(CREW_WELCOME[lang], id), after, 2400) })
  return callers
}
/** (item 1929) what one run in out of the rain with nothing over them says at the door (`in`), lent the shop's umbrella as they go (`lent`), or, that one
 * out already, off home at a run (`run`) */
export const soakedWord = (lang: Lang, what: keyof typeof SOAKED_SAY) => line(SOAKED_SAY[what][lang])
/** (item 1974) and what one come in under the eave out of it to wait their turn says to themselves, and once it's over */
export const eaveWord = (lang: Lang, what: keyof typeof EAVE_SAY) => line(EAVE_SAY[what][lang])
/** (item 1929) and one of the floor calling them in out of it, once they've said so, in place of the welcome: who, and how long after (as crewWelcome) */
export function crewSoaked(lang: Lang): { id: string; after: number }[] {
  if (!due('welcome', 2500)) return []
  const all = inShop(), first = shuffled(all.filter(onFloor))[0] ?? shuffled(all)[0]
  if (!first) return []
  sayOver(first, line(CREW_SOAKED[lang]), SOAKED_AFTER, 2600)
  return [{ id: first, after: SOAKED_AFTER }]
}
/** (item 1929) and it raining still as they go, the shop's umbrella offered them */
export function crewLent(lang: Lang) {
  if (!due('lent', 4000)) return
  const all = inShop(), first = shuffled(all.filter(onFloor))[0] ?? shuffled(all)[0]
  if (first) sayOver(first, line(CREW_LENT[lang]), 0, 2400)
}
/** a customer out of the door: thanks from one or two (not `except`, who's said theirs) */
// (item 1133: those who say it given back, each with how long after the cashier's thanks they start, for them to look round at whoever's
// going, as at the welcome)
export function crewThanks(lang: Lang, except?: string): { id: string; after: number }[] {
  if (!due('thanks', 2000)) return []
  const who = shuffled(inShop().filter((id) => id !== except)).slice(0, 1 + (Math.random() < 0.5 ? 1 : 0))
  return who.map((id, k) => {
    const after = 500 + k * 380
    sayOver(id, line(CREW_THANKS[lang], id), after, 2400)
    return { id, after }
  })
}
/** an order taken, said back by the kitchen: the second cook, who takes its makings out, six times in ten when there's one in; else the
 * owner at the grill (or `by`); not oftener than every 2.5 s (two orders a second apart, both said back, was the owner never quiet) */
export function crewEcho(lang: Lang, said: readonly string[], by?: string, after = 350): { out: number; by: string } | undefined {
  if (!said.length || !due('echo', 2500)) return
  const cook = shuffled(inShop().filter((id) => roleOf(id) === 'chef'))[0], { dish, one } = echoOf(lang, said)
  const who = by ?? (cook && Math.random() < 0.6 ? cook : 'owner'), text = pick('echo', CREW_ECHO[lang])(dish, one)
  // (item 1529: and when it's been said and heard (ms from now): the customer nods to it; item 1539: and who said it, not to answer its ticket)
  return { out: sayOver(who, text, after, 2400).after + echoAfter(text, crewPace(who), crewBreath(who)), by: who }
}
/** (item 1526, the owner's 「客人的互動要更真實一點」) a customer's verdict on their dish (`stars`), answered once it's been said and heard
 * (`after`, ms): thanks for 4 stars or more, sorry for 2 or less, nothing between; by the owner, or a cook now and then; not oftener than
 * every 4 s */
export function crewPraised(lang: Lang, stars: number, after: number) {
  if (stars === 3 || !due('praised', 4000)) return
  const cook = shuffled(inShop().filter((id) => roleOf(id) === 'chef'))[0]
  sayOver(cook && Math.random() < 0.4 ? cook : 'owner', line(stars > 3 ? CREW_PRAISED[lang] : CREW_SORRY[lang]), after, 2000)
}
/** (item 2021) a customer asking which rice they've just had, heard `after` ms on: whoever's on the floor tells them, by its name and where it's grown; the owner with nobody out there */
export function crewRice(lang: Lang, rice: RiceId, after: number) {
  sayOver(shuffled(inShop().filter(onFloor))[0] ?? 'owner', riceAnswer(rice, lang), after, 2600)
}
/** (item 1945, the owner's 「增加店員的特殊屬性"魅力"…願意點更多餐」) a customer having a dish more for the sake of `by`, telling them so (heard `after` ms on): they turn to them (`at`, the
 * world's), pleased of it their own way, and thank them; at work still, so nothing big (item 1827) */
export function crewCharmed(lang: Lang, by: string, after: number, at?: { x: number; z: number }) {
  if (!inShop().includes(by)) return
  const now = performance.now(), n = natureBy(by), said = sayOver(by, line(CHARM_THANKS[lang], by), after, 2200)
  if (at) STAFF_GAZE.set(by, { x: at.x, z: at.z, from: now + after * 0.4, until: now + said.after + said.hold })
  moodFor(by, n ? PRAISED[n].face : 'happy', said.after + said.hold, { size: SMALL })
}
/** (item 1526) a customer up to pay, saying so: answered once it's been said and heard (`after`, ms), by the cashier, or one on the floor, the
 * owner with nobody else in */
export function crewPayGo(lang: Lang, after: number) {
  if (!due('paygo', 2500)) return
  // (not the one at the till in the middle of someone else's payment: they'd have answered over it)
  const busy = TILL_TALK.until > performance.now() ? speaker(TILL_TALK.by) : null, free = (id: string) => speaker(id) !== busy
  const all = inShop(), by = all.find((id) => roleOf(id) === 'cashier' && free(id)) ?? all.find((id) => roleOf(id) === 'manager' && free(id)) ?? shuffled(all.filter((id) => onFloor(id) && free(id)))[0] ?? 'owner'
  sayOver(by, line(CREW_PAYGO[lang], by), after, 2200)
}
/** (item 1936) `id` setting off to the till, someone stood at it a while with nobody there: a word to them */
export function crewToTill(lang: Lang, id: string) {
  if (due('totill', 2500)) sayOver(id, line(CREW_TOTILL[lang], id), 0, 2000)
}
/** a dish called ready at the grill (the owner's call: Roasting): one on the floor answers it, half the time, not oftener than every 3 s */
export function crewAnswer(lang: Lang) {
  if (Math.random() < 0.5) return
  const id = shuffled(inShop().filter(onFloor))[0]
  if (!id || !due('answer', 3000)) return
  sayOver(id, line(CREW_ANSWER[lang], id), 700, 1800)
}
/** (item 1133) a plate taken up off the plating place by `id` (a server): the owner at the fire hands it over with a word and they answer
 * it, now and then (a third of the time, not oftener than every 9 s: every plate of a rush, the owner was never quiet) */
export function crewHandOff(lang: Lang, id: string) {
  if (!id || Math.random() > 0.35 || !due('handoff', 9000)) return
  sayOver('owner', line(CREW_HANDOFF[lang]), 0, 1800)
  sayOver(id, line(CREW_TAKE[lang], id), 650, 1500)
}
/** (item 1133) squeezing past behind one of the cooks at their work (`cook`, theirs if known), no room to go round: `id` (a server) says so,
 * the cook now and then answers; not oftener than every 4 s in the shop, nor from the same one within 10 s */
export function crewBehind(lang: Lang, id: string, cook?: string) {
  const now = performance.now()
  if (!id || now - (lastAt.get('behind') ?? -1e9) < 4000 || now - (lastAt.get(`behind-${id}`) ?? -1e9) < 10000) return
  lastAt.set('behind', now)
  lastAt.set(`behind-${id}`, now)
  sayOver(id, line(CREW_BEHIND[lang], id), 0, 1400)
  if (cook && cook !== id && Math.random() < 0.4) sayOver(cook, line(CREW_BEHIND_OK[lang], cook), 550, 1200)
}
/** (item 2029) what a part-timer says setting about a job, by the job; how often they do, and the least between two of theirs (ms) */
const PART_SAYS: Partial<Record<PartJob | 'lift', keyof typeof PART_WORK>> = { clear: 'clear', sink: 'sink', sweep: 'sweep', food: 'food', bowls: 'food', boxes: 'boxes', lift: 'lift', stock: 'stock' }, PART_OFTEN = 0.45, PART_REST = 24000
export function crewPartGoes(lang: Lang, id: string, job: PartJob | 'lift') {
  const pool = PART_SAYS[job]
  if (!pool || Math.random() > PART_OFTEN || performance.now() - (spoke.get(id) ?? -1e9) < 6000 || !due(`part-${id}`, PART_REST)) return
  sayOver(id, line(PART_WORK[pool][lang], id), 0, 2200)
}
/** busy: a call from `id` (the plates short, the fire wanting coal), not oftener than every half a minute each */
export function crewCall(lang: Lang, kind: 'plates' | 'coal', id: string) {
  if (!id || !due(kind, 30000)) return
  sayOver(id, line((kind === 'plates' ? CREW_PLATES : CREW_COAL)[lang], id), 0, 2400)
}

const chat = { wait: 12, self: 6 }
/** (item 1959) at their phone, or at a talk of their own with someone (staff/IdleLife): no other word from them meanwhile */
const taken = (id: string) => { const a = IDLE_NOW.get(id); return a === 'phone' || a === 'talk' }
/** (item 1654) how near two of the staff are for a word between them when it's quiet (the world's m, as their figures were last drawn: game/staff/
 * dozeNudge's DOZE_SEEN) */
const CHAT_NEAR = 3
/** (item 1654) two of `ids` near each other, each awake and at their post (not at a job of their hands, not walking to one): the first such two
 * in the order they're in (shuffled: not the same two each time, the till's two sat side by side always the nearest); none, null */
function nearPair(ids: readonly string[]): [string, string] | null {
  const now = performance.now()
  for (let i = 0; i < ids.length; i++) {
    const p = DOZE_SEEN.get(ids[i])
    if (!p || now - p.seen > 500 || !p.awake || p.busy) continue
    for (let j = i + 1; j < ids.length; j++) {
      const q = DOZE_SEEN.get(ids[j])
      if (q && now - q.seen <= 500 && q.awake && !q.busy && Math.hypot(p.x - q.x, p.z - q.z) < CHAT_NEAR) return [ids[i], ids[j]]
    }
  }
  return null
}
/** (item 1654) `id` turned to `to` from `from` ms on for `len` (StaffFigure's STAFF_GAZE: stood free, or sat at the till with nothing to do), not over a
 * look of theirs at someone just now (the welcome to a customer come in); over a look about at the till, yes (QUIET_TILL's), and over one up at the
 * TV (item 1800, `y`: staff/tvIdle's) */
function lookTo(id: string, to: string, from: number, len: number) {
  const p = DOZE_SEEN.get(to), g = STAFF_GAZE.get(id), now = performance.now()
  if (!p || (g && now < g.until && g.y === undefined && g !== QUIET_TILL.chair.gaze && g !== QUIET_TILL.stool.gaze)) return
  STAFF_GAZE.set(id, { x: p.x, z: p.z, from: now + from, until: now + from + len, crew: true })
}
/** (item 1654) what's going on for the crew's words (game/staff/quietTalk's TalkNow): the customers in the room, the takeaways and deliveries in hand */
const TALK_NOW: TalkNow = { guests: 0, orders: 0 }
const talkNow = () => { TALK_NOW.guests = SHOP.inRoom; TALK_NOW.orders = TAKEOUT.orders.length; return TALK_NOW }
/** how long since one last had a word (ms): none of the staff says a thing to themselves within this of their last */
const SELF_GAP = 14000
/**
 * A second of the shop's (App's tick), at the game's `minute`: one of those in has a word to themselves every 5 to 10 s (none within
 * SELF_GAP of their last word), of their own job six times in ten, else of the part of the night it is. Busy, two of them call to each
 * other at their work every 8 to 14 s (the floor asking the kitchen, the kitchen calling the floor, the cooks to each other); quiet (`busy`
 * false), now and then two of those in have a word, the second answering, as warm or curt as they get on (`pairs`); oftener as the air's
 * warmer (every 12 to 26 s, a cold shop's half as often); the air gone cold, now and then the owner says a word to lift it
 */
export function crewChatTick(lang: Lang, dt: number, busy: boolean, pairs: Record<string, number>, minute: number) {
  chat.wait -= dt
  chat.self -= dt
  if (chat.self <= 0) {
    chat.self = 5 + Math.random() * 5
    const now = performance.now()
    const id = shuffled(inShop().filter((x) => x !== 'owner' && now - (spoke.get(x) ?? -1e9) > SELF_GAP && !taken(x)))[0]
    const role = id ? roleOf(id) : undefined
    if (id) {
      const part = talkPart(minute)
      // (item 1654: only what fits what's going on: nothing of customers with nobody in, nor of work in hand with none (data/crewLines' *_NEEDS);
      // their own job's word or the night's, whichever has one, else nothing)
      const now = talkNow(), all = role && role !== 'owner' ? CREW_SELF[role][lang] : null, times = CREW_SELF_TIME[part][lang]
      const mine = all && role !== 'owner' && role ? fitting(all, SELF_NEEDS[role], now) : null, time = fitting(times, SELF_TIME_NEEDS[part], now)
      const own = !!mine?.length && (Math.random() < 0.6 || !time.length)
      // (item 1969: now and then one of their own, as only somebody like them would say it)
      const nature = natureBy(id)
      // (item 2029: a part-timer's, half the time, of what they are the rest of the day: class, a thesis, the next place to see; their exams, their room up the stair, their shift nearly done)
      const life = role === 'part' && Math.random() < 0.5 ? partLifeOf(id, getClock().day, minute) : null
      if (life) sayOver(id, line(partOwn(life, lang), id), 0, 2600)
      else if (nature && Math.random() < OWN_WAY) sayOver(id, line(NATURE_SELF[nature][lang]), 0, 2600)
      else if (own && mine) sayOver(id, line(mine, id), 0, 2600)
      else if (time.length) sayOver(id, line(time, id), 0, 2600)
    }
  }
  if (chat.wait > 0) return
  const warm = ATMOS.value
  if (busy) {
    chat.wait = 8 + Math.random() * 6
    const all = inShop()
    const floor = shuffled(all.filter(onFloor))
    const cooks = shuffled(all.filter(aCook))
    const kinds: ('ask' | 'call' | 'kitchen')[] = floor.length ? ['ask', 'call', ...(cooks.length ? ['kitchen' as const] : [])] : cooks.length ? ['kitchen'] : []
    if (!kinds.length) return
    const kind = kinds[Math.floor(Math.random() * kinds.length)]
    const kitchen = cooks[0] ?? 'owner'
    const [a, b] = kind === 'ask' ? [floor[0], kitchen] : kind === 'call' ? [kitchen, floor[0]] : [cooks[0], cooks[1] ?? 'owner']
    const [said, answer] = pickTwo(CREW_BUSY[kind][lang])
    sayOver(a, said, 0, 2400)
    sayOver(b, answer, 1300, 2200)
    return
  }
  chat.wait = (12 + Math.random() * 14) * (warm < 35 ? 2 : warm > 65 ? 0.75 : 1)
  if (warm < 35 && Math.random() < 0.35) { sayOver('owner', line(OWNER_LIFT[lang]), 0, 3200); return }
  // (item 1959: two of them at a talk of their own already: not a second over it)
  for (const a of IDLE_NOW.values()) if (a === 'talk') { chat.wait = 6; return }
  const staff = shuffled(inShop().filter((id) => id !== 'owner' && !taken(id)))
  if (staff.length < 2) return
  // (item 1654: two near each other at their posts if there are (the two at the till, a cook and the one at the board by him), turned to each other
  // as they have their word; else any two, as it was)
  const near = nearPair(staff), [a, b] = near ?? staff
  const v = pairNow(pairs, a, b, natureBy(a), natureBy(b))
  const tone = v >= 65 ? 'warm' : v <= 35 ? 'cold' : 'usual'
  // (item 1723: about the moment (the rain, a storm, the deep night, the rush) now and then, if one fits, between two not at odds;
  // else (item 1654) a word that fits what's going on: not table three's fish with nobody in (data/crewLines' CHAT_NEEDS), not one said lately)
  const moment = tone !== 'cold' && Math.random() < MOMENT_CHANCE ? pickMoment(CREW_CHAT_MOMENT[lang]) : null
  const lines = moment ? null : fitting(CREW_CHAT[tone][lang], CHAT_NEEDS[tone], talkNow())
  if (!moment && !lines?.length) return
  if (near) { lookTo(a, b, 0, 4300); lookTo(b, a, 500, 3900) }
  const [said, answer] = moment ?? pickTwo(lines!)
  sayOver(a, said, 0, 2800)
  sayOver(b, answer, 1700, 2800)
  // (and their faces as they say it (item 368): glad between two who get on, cross between two who don't)
  if (tone !== 'usual') { moodFor(a, tone === 'warm' ? 'happy' : 'mad', 4600, { size: SMALL }); moodFor(b, tone === 'warm' ? 'happy' : 'mad', 4600, { size: SMALL }) }
}
/** (item 1539) when the kitchen last answered a ticket's call */
let heardAt = -1e9
/** (in development, `__ticketHeard`: the kitchen's last answers to the printer, who, what and when (performance.now()'s), for the checks) */
const TICKET_HEARD_LOG: { who: string; text: string; at: number }[] = []
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __ticketHeard: TICKET_HEARD_LOG })
/**
 * (item 1539, the owner's 「接單的時候也得有鈴聲、互動」) an order's ticket printing, its call answered by one of the kitchen: a cook not
 * `caller` (who said it back to the customer) and not saying something just now, the owner with no cook free (game/kitchen/orderTickets'
 * answerer); only those in the kitchen to hear it (`here`: not on their way down from the dorm, the owner at his fire); in the words for
 * how it came (`kind`), `after` ms on; not oftener than ANSWER_GAP_MS (a rush's tickets one answer). Who answered, and what they said
 */
export function crewTicket(lang: Lang, kind: TicketKind, caller: string | undefined, after = 0, here: (id: string) => boolean = () => true): { who: string; text: string } | undefined {
  const now = performance.now()
  if (!answerDue(heardAt, now)) return
  const hands = inShop().flatMap((id) => {
    const r = roleOf(id)
    return (r === 'owner' || r === 'chef' || r === 'sous') && here(id) ? [{ id, role: r, talking: (speaking.get(id) ?? 0) > now + after }] : []
  })
  const who = answerer(hands, caller, Math.random())
  if (!who) return
  heardAt = now
  const text = pick(`ticket-${kind}`, TICKET_HEARD[lang][kind])
  sayOver(who, text, after, 1800)
  if (import.meta.env?.DEV) { TICKET_HEARD_LOG.push({ who, text, at: now }); if (TICKET_HEARD_LOG.length > 60) TICKET_HEARD_LOG.splice(0, 20) }
  return { who, text }
}
