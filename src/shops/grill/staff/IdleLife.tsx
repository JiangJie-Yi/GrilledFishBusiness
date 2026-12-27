/**
 * (items 1958, 1959, the owner's 「女店員在偷閒時，多半是划手機或用手機看短影音。」 and 「場內員工沒事做的時候，也會滑滑手機、閒聊或聊聊時事、看看電視、討論電視內容。」) The staff with nothing to do, at
 * something: game/staff/idleActs says which of it each turns to and when it's dropped; here it's played. Gone over every EVERY s of the game's, over those drawn in the room and free where they
 * stand (dozeNudge's DOZE_SEEN):
 * - their phone: an entry in CREW_PHONE, the figure plays it (scene/people/StaffFigure) and drops it itself the frame there's something to do; a word under their breath as it makes them laugh; now and
 *   then a call come in, a few words of it said low. The owner come by them: away with it, a start, a word;
 * - a few words between two near each other (data/idleTalk), each said once the one before it's out, turned to each other; of what's on, begun by one who can see it, up at the TV first. Either may
 *   be at their board, their fire or the till, or going by, or have to get on with something: they talk as they work, up from it a moment as they speak. A customer come in is greeted in the middle
 *   of it, and it goes on; one of them called, or gone off to a customer, the rest of it's left unsaid;
 * - the TV (staff/tvIdle's looks: those who've turned to it look, those at their phone or talking don't); and from the board and the fire, their hands still at it, a glance up at it.
 * None of their work reads any of this, and nothing waits for it.
 */
import { memo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Role } from '@/data/staff'
import { BOSS_SEES, IDLE_TALK, PHONE_CAUGHT, PHONE_MUTTER, TALK_ENDS, type IdleTopic, type Say3 } from '@/data/idleTalk'
import { CALL_MORE, CALL_NODS, PHONE_CALLS, type CallScript } from '@/data/phoneCalls'
import { callFits, callLen } from '@/game/guests/guestCalls'
import { CALLED, callAt, newPhoneSpan, phoneAt, phoneHabit } from '@/game/people/phoneActs'
import { pairNow } from '@/game/staff/affinity'
import { DOZE_SEEN, NUDGES, PRESSED_MS, type Seen } from '@/game/staff/dozeNudge'
import { CALL_ODDS, CREW_PHONE, deal, dealFit, drops, HER_EASE, HER_PHONE, IDLE_NOW, idleFor, idlePick, idleTopic, kindOfTopic, mayTalk, newPack, nextTalk, OWNER_BY, settles, TALK_BY, TALK_LOAD, TALK_WAITS, talkRank, type IdleAct, type Pack, type TalkKind, type TalkMate } from '@/game/staff/idleActs'
import { tillCalls } from '@/game/staff/doze'
import { SMALL } from '@/game/staff/moodCues'
import { CREW_WOMEN, natureBy } from '@/game/staff/nature'
import { SCOLD_NOW } from '@/game/staff/scold'
import { keep } from '@/game/system/hotKeep'
import { TIES_NOW } from '@/game/world/dormNow'
import type { TvShow } from '@/game/world/doorTv'
import { CREW_LOAD, CREW_ROLES, DOOR_TV, moodFor, OWNER_AT, RUSH, SHOP, STAFF_GAZE, STAFF_IDLE, STAFF_TALK, type StaffGaze } from '@/game/world/shopState'
import { crewBreath, crewPace, crewWord, typedMs } from '@/game/world/speechPace'
import { newView, OUT_OF_SIGHT, staffTurn, TV_WATCH, tvView } from '@/game/world/tvWatch'
import { tick } from '@/scene/kit/speed'
import { pageLang } from '@/scene/people/phoneDraw'
import { tvOn } from '@/shops/grill/dining/doorTvSet'
import { QUIET_TILL } from '@/shops/grill/till/paying'
import { getClock } from '@/ui/kit/clockStore'
import { sayOver } from './crewTalk'

/** how often it's all gone over (s, the game's) */
const EVERY = 0.25
/** no two such talks in the room within this long of each other (ms) */
const TALK_GAP = 7000
/** how likely a word under their breath as it makes them laugh, and as they give something a heart or answer someone */
const MUTTERS = { laugh: 0.5, other: 0.1 } as const
/** up at the TV from something in hand, no further round than this from the way they face (radians: the waist's share and the head's, StaffFigure's, and their eyes') */
const GLANCE_ROUND = 1.15
/** caught at it by the owner: no such word again within this long (ms); how likely one of theirs, one of his */
const CAUGHT_GAP = 40000, CAUGHT_ODDS = 0.65, HIS_ODDS = 0.4

/** (`hands`: at it from their place, something in hand still; `from`, since when they've had nothing to be called off it for, `t`'s) */
type One = { act: IdleAct; till: number; last: IdleAct | null; beat: number; call?: CallScript; line: number; gaze: StaffGaze; hands: boolean; from: number }
/** (`held`: since when it's waited for a customer to be greeted, 0: it isn't) */
type Talk = { a: string; b: string; topic: IdleTopic; lines: readonly Say3[]; i: number; next: number; warm: boolean; end: Say3 | null; held: number }
const S = keep(import.meta.hot, 'IDLE_LIFE_1959_2', { t: 0, next: 0, who: new Map<string, One>(), talk: null as Talk | null, talked: -1e9, caught: -1e9, packs: new Map<string, Pack>(),
  /** when each kind of talk, and a look up at the TV, was last had by any of them (`t`'s) */
  lately: { small: 0, affairs: 0, tv: 0, look: 0 },
  /** (the checks) each one's time at each, s; what was talked of; what cut each thing short; none of it at all (`off`); what it's told to be (`act`, `topic`, a `call`) for whoever's free */
  sum: {} as Record<string, Record<string, number>>, log: [] as { at: number; a: string; b?: string; what: string }[], cut: {} as Record<string, number>, off: false, force: null as { act?: IdleAct; topic?: IdleTopic; call?: boolean; id?: string } | null })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __idleLife: S })

const VIEW = newView(), SPAN = newPhoneSpan()
/** one of a list in turn, none again before the rest */
const packOf = (key: string) => { let p = S.packs.get(key); if (!p) S.packs.set(key, (p = newPack())); return p }
const dealt = <T,>(key: string, list: readonly T[]): T => list[deal(packOf(key), list.length, Math.random) % list.length]
const speaking = (id: string, ms: number) => { for (let i = 0; i < STAFF_TALK.length; i++) { const w = STAFF_TALK[i]; if (w.id === id && ms >= w.at && ms < w.out + 200) return true } return false }
const say3 = (l: Say3) => l[LANG]
let LANG = 0

const oneOf = (id: string) => { let x = S.who.get(id); if (!x) S.who.set(id, (x = { act: 'stand', till: 0, last: null, beat: -9, line: 0, gaze: { x: 0, z: 0, from: 0, until: 0, y: 0 }, hands: false, from: S.t })); return x }
/** a look at something `y` up at (x, z), from now for `len` ms: not over one of theirs at a customer. Stood free, all the way round to it; something in hand (`works`), their head up from it */
function look(id: string, to: { x: number; z: number }, y: number, len: number, ms: number, works: boolean) {
  const x = oneOf(id), g = x.gaze
  if (others(x, id, ms)) return
  g.x = to.x; g.z = to.z; g.y = y; g.from = ms; g.until = ms + len; g.works = works
  g.turn = staffTurn(!!DOZE_SEEN.get(id)?.standing, !works)
  STAFF_GAZE.set(id, g)
}
const upAt = (id: string, len: number, ms: number, works: boolean) => look(id, DOOR_TV, DOOR_TV.y, len, ms, works)
const at = (id: string, who: Seen, len: number, ms: number, works: boolean) => look(id, who, who.y + who.tall * 0.8, len, ms, works)
/** whether someone else's got their eye (a customer come in, a colleague's word): not the till's own look about, nor one up at the TV; `only`: a customer's, not a colleague's nod in passing */
function others(x: One | undefined, id: string, ms: number, only = false) {
  const g = STAFF_GAZE.get(id)
  return !!g && g !== x?.gaze && ms < g.until && g.y === undefined && g !== QUIET_TILL.chair.gaze && g !== QUIET_TILL.stool.gaze && !(only && g.crew)
}
const CUT = (what: IdleAct, why: string) => { if (import.meta.env.DEV) { const k = `${what}: ${why}`; S.cut[k] = (S.cut[k] ?? 0) + 1 } }
/** what they're at let go of */
function over(id: string, x: One, gap = true) {
  if (x.act === 'phone') CREW_PHONE.delete(id)
  if (STAFF_GAZE.get(id) === x.gaze) STAFF_GAZE.delete(id)
  if (x.act !== 'stand') x.last = x.act
  x.act = 'stand'; x.hands = false; x.call = undefined; x.till = S.t + (gap ? idleFor('gap', natureBy(id), Math.random()) * (CREW_WOMEN.has(id) ? HER_EASE : 1) : 0)
  IDLE_NOW.delete(id)
}
function begin(id: string, x: One, act: IdleAct, ms: number, hands = false) {
  x.last = x.act === 'stand' ? x.last : x.act
  x.act = act; x.beat = -9; x.line = 0; x.hands = hands
  const n = natureBy(id)
  if (act === 'tv') { S.lately.look = S.t; if (import.meta.env.DEV) S.log.push({ at: ms, a: id, what: hands ? 'glance' : 'tv' }) }
  // (something in hand: a glance up at it, no more)
  if (hands) { x.till = S.t + idleFor(act === 'tv' ? 'glance' : 'stand', n, Math.random()); return }
  if (act === 'stand') { x.till = S.t + idleFor('stand', n, Math.random()); IDLE_NOW.set(id, 'stand'); return }
  IDLE_NOW.set(id, act)
  if (act === 'tv') x.till = S.t + idleFor('tv', n, Math.random())
  if (act !== 'phone') return
  const seed = Math.floor(Math.random() * 1e6), minute = getClock().minute
  // (now and then it's a call come in: a word or two, they're at work; nobody's mother up at three)
  const n0 = S.force?.call ?? Math.random() < CALL_ODDS ? dealFit(packOf('call'), PHONE_CALLS.duty.length, (i) => callFits(PHONE_CALLS.duty[i], minute), Math.random) : -1
  if (n0 >= 0) {
    x.call = PHONE_CALLS.duty[n0]
    CREW_PHONE.set(id, { seed, at: 0, habit: 'any', call: 'in', who: CALLED[x.call.who], len: callLen(x.call, 'in') })
  } else CREW_PHONE.set(id, { seed, at: 0, len: idleFor('phone', n, Math.random()), habit: phoneHabit(seed, { female: CREW_WOMEN.has(id), nature: n }) })
  if (import.meta.env.DEV) S.log.push({ at: ms, a: id, what: x.call ? 'call' : `phone:${CREW_PHONE.get(id)!.habit}` })
}
/** a word of their call, or to themselves, low */
const low = (id: string, text: string, ms: number) => { if (!speaking(id, ms)) STAFF_TALK.push({ ...crewWord(ms + Math.random(), id, text, 1700, ms), soft: true }) }

/** one at their phone: what they say at it, as its beats go by */
function atPhone(id: string, x: One, ms: number) {
  const e = CREW_PHONE.get(id)
  if (!e || e.at >= e.len) { over(id, x); return }
  const s = e.call ? callAt(e.seed, e.at, e.len, e.call, SPAN) : phoneAt(e.seed, e.at, e.len, e.habit, SPAN)
  if (s.n === x.beat) return
  x.beat = s.n
  const c = x.call
  if (c) {
    const l = s.beat === 'hello' ? c.hello : s.beat === 'bye' ? c.bye : s.beat === 'talk' ? c.says[x.line++] ?? dealt('more', CALL_MORE) : s.beat === 'nod' && Math.random() < 0.4 ? dealt('nods', CALL_NODS) : null
    if (l) low(id, say3(l), ms)
    return
  }
  const pool = s.app === 'short' || s.app === 'chat' || s.app === 'feed' || s.app === 'game' || s.app === 'news' ? PHONE_MUTTER[s.app] : null
  if (pool && (s.beat === 'laugh' ? Math.random() < MUTTERS.laugh : (s.beat === 'tap' || s.beat === 'type') && Math.random() < MUTTERS.other)) low(id, say3(dealt(`mutter-${s.app}`, pool)), ms)
}
/** the owner come by one at their phone: it's away already; a start, a word, one of his now and then */
function caught(id: string, ms: number) {
  look(id, OWNER_AT, OWNER_AT.y + 1.5, 2200, ms, false)
  moodFor(id, 'surprised', 1100, { size: SMALL })
  if (ms - S.caught < CAUGHT_GAP) return
  S.caught = ms
  if (import.meta.env.DEV) S.log.push({ at: ms, a: id, what: 'caught' })
  const his = Math.random() < HIS_ODDS && !speaking('owner', ms) ? sayOver('owner', say3(dealt('sees', BOSS_SEES)), 250, 1800) : null
  if (Math.random() < CAUGHT_ODDS) sayOver(id, say3(dealt('caught', PHONE_CAUGHT)), his ? his.after + his.hold * 0.7 : 300, 1900)
}

/** called to something: someone at the till, a colleague come to wake them or pat them, the owner's word with them */
const called = (id: string, ms: number) => { const r = CREW_ROLES.get(id); return NUDGES.has(id) || SCOLD_NOW.has(id) || (!!r && tillCalls(r, ms)) }
/** at a job of their hands at their own place: the kitchen's at the board and the fire, the till's; those out on the floor stood at one are with a customer */
const POSTS: readonly Role[] = ['chef', 'sous', 'stock', 'cashier', 'manager']
const atPost = (id: string, o: Seen) => { const r = CREW_ROLES.get(id); return o.stays && !!r && POSTS.includes(r) }
/** one of the two: with nothing else to do; at something, or on their way to it, talking as they go; off (null): called, gone up to a customer, not in the room */
function talker(id: string, ms: number): 'free' | 'works' | null {
  const o = DOZE_SEEN.get(id)
  if (!o || ms - o.seen >= 500 || !o.awake || called(id, ms)) return null
  return S.who.get(id)?.act === 'talk' ? 'free' : atPost(id, o) || !o.stays ? 'works' : null
}
/** a customer to greet, or something else being said by them, just now */
const greeting = (id: string, ms: number) => others(S.who.get(id), id, ms, true) || speaking(id, ms)
/** whether the TV's to be seen from where they stand: turned round to it as far as they would, something in hand no further than their head and their waist go */
const seesTv = (id: string, o: Seen, works: boolean) => {
  const r = CREW_ROLES.get(id)
  return !(r && OUT_OF_SIGHT.has(r)) && tvView(o.x, o.y + o.tall * 0.8, o.z, o.facing, DOOR_TV, VIEW, works ? GLANCE_ROUND : staffTurn(o.standing, true)).can
}
function talkOver(ms: number) {
  const k = S.talk!
  for (const id of [k.a, k.b]) { const x = S.who.get(id); if (!x) continue; if (x.act === 'talk') over(id, x); else if (STAFF_GAZE.get(id) === x.gaze) STAFF_GAZE.delete(id) }
  S.talk = null; S.talked = ms
}
/** the talk between two of them: the next line of it once the last is out; done, or one of them off */
function goOn(ms: number) {
  const k = S.talk!, A = talker(k.a, ms), B = talker(k.b, ms), p0 = DOZE_SEEN.get(k.a), q0 = DOZE_SEEN.get(k.b)
  if (!A || !B || !p0 || !q0 || Math.hypot(p0.x - q0.x, p0.z - q0.z) > TALK_BY.far) { CUT('talk', `${!A ? 'the first' : !B ? 'the second' : 'both'} off after ${k.i}`); talkOver(ms); return }
  if (ms < k.next) return
  // (a customer come in, a word called to somebody: it waits for that, and goes on; whatever's left, if it's long)
  if (greeting(k.a, ms) || greeting(k.b, ms)) { k.held ||= ms; if (ms - k.held > TALK_WAITS) { CUT('talk', `a customer after ${k.i}`); talkOver(ms) } return }
  k.held = 0
  const l = k.lines[k.i] ?? (k.i === k.lines.length ? k.end : null), first = k.i % 2 === 0, by = first ? k.a : k.b, to = first ? k.b : k.a, p = first ? p0 : q0, q = first ? q0 : p0, mine = (first ? A : B) === 'works', theirs = (first ? B : A) === 'works'
  if (!l) { talkOver(ms); return }
  const text = say3(l), said = sayOver(by, text, 0, 1500), out = said.after + typedMs(text, crewPace(by), crewBreath(by))
  // (of what's on: up at it as it's said, whoever sees it from where they are; the other answers with their eyes still on it, looked at now; the end of it to each other. Something in hand: up from
  // it to the one they're talking to as they speak, a moment as they're spoken to)
  const on = kindOfTopic(k.topic) === 'tv' && DOOR_TV.on && k.i < 2
  if (on && seesTv(by, p, mine)) upAt(by, out + (k.i ? 300 : 700), ms, mine); else at(by, q, mine ? Math.min(1800, out + 200) : out + 1600, ms, mine)
  if (on && k.i === 0 && seesTv(to, q, theirs)) upAt(to, out * 0.8, ms, theirs); else at(to, p, theirs ? 900 : out + 1600, ms, theirs)
  // (the joke's at the end of it: they laugh at it, those who get on)
  if (k.i === k.lines.length - 1 && k.warm) { moodFor(to, 'happy', out + 1500, { size: SMALL }); moodFor(by, 'happy', out + 1200, { size: SMALL }) }
  k.i++
  k.next = ms + out + 420
}
const MATE: TalkMate = { d: 0, free: false, stays: false, atPost: false, passing: false, quiet: false }
/** the one of the others they'd have a few words with just now; '', nobody */
function mateFor(id: string, s: Seen, ms: number): string {
  if (S.talk || ms - S.talked <= TALK_GAP || speaking(id, ms)) return ''
  const rush = ms - RUSH.at, flatOut = CREW_LOAD.value >= TALK_LOAD || (rush >= 0 && rush < PRESSED_MS)
  let best = '', least = Infinity
  for (const [k, o] of DOZE_SEEN) {
    if (k === id || Math.abs(o.y - s.y) >= TALK_BY.level || ms - o.seen >= 500 || !o.awake) continue
    MATE.d = Math.hypot(o.x - s.x, o.z - s.z)
    MATE.free = o.free && STAFF_IDLE.has(k)
    MATE.stays = o.stays; MATE.atPost = atPost(k, o); MATE.passing = o.passing
    const e = CREW_PHONE.get(k)
    MATE.quiet = !e?.call && !(e && CREW_WOMEN.has(k) && e.at < HER_PHONE) && !called(k, ms) && !greeting(k, ms)
    if (mayTalk(MATE, flatOut) && talkRank(MATE) < least) { best = k; least = talkRank(MATE) }
  }
  return best
}
const AGO: Record<TalkKind, number> = { small: 0, affairs: 0, tv: 0 }, SINCE = { talk: 0, tv: 0 }
/** how long since each kind of talk was last had */
const ago = () => { for (const k of ['small', 'affairs', 'tv'] as const) AGO[k] = S.t - S.lately[k]; return AGO }
/** and since any at all, and since any of them looked up at the TV */
const since = () => { const a = ago(); SINCE.talk = Math.min(a.small, a.affairs, a.tv); SINCE.tv = S.t - S.lately.look; return SINCE }
/** a talk of `id`'s with `mate`; `show`, what's on (null: off), `mine`, whether `id` sees it */
function talkWith(id: string, mate: string, ms: number, show: TvShow | null, mine: boolean) {
  const free = (k: string) => !!DOZE_SEEN.get(k)?.free && STAFF_IDLE.has(k), o = DOZE_SEEN.get(mate)!, theirs = !!show && seesTv(mate, o, !free(mate))
  const topic = S.force?.topic ?? idleTopic(mine || theirs ? show : null, Math.random(), ago()), v = pairNow(TIES_NOW.pairs, id, mate, natureBy(id), natureBy(mate))
  // (of what's on: whoever sees it says it)
  const [a, b] = kindOfTopic(topic) === 'tv' && theirs && !mine ? [mate, id] : [id, mate]
  const lines = nextTalk(S.packs, topic, Math.random), ends = natureBy(lines.length % 2 ? b : a)
  for (const k of [id, mate]) if (free(k)) { const x = oneOf(k); if (x.act !== 'stand') over(k, x); begin(k, x, 'talk', ms) }
  S.lately[kindOfTopic(topic)] = S.t
  S.talk = { a, b, topic, lines, i: 0, next: ms + 250, warm: v > 35, end: ends && Math.random() < 0.45 ? dealt(`end-${ends}`, TALK_ENDS[ends]) : null, held: 0 }
  if (import.meta.env.DEV) S.log.push({ at: ms, a, b, what: `talk:${topic}:${IDLE_TALK[topic].indexOf(lines)}${free(id) && free(mate) ? '' : o.passing ? ':by' : ':works'}` })
}

/** a frame of the shop's, `dt` s of the game's */
function idleLife(dt: number) {
  S.t += dt
  if (S.t < S.next && S.next - S.t <= EVERY) return
  const step = Math.min(1, S.t - S.next + EVERY)
  S.next = S.t + EVERY
  const ms = performance.now()
  LANG = { zh: 0, ja: 1, en: 2 }[pageLang()]
  if (!SHOP.open || S.off) {
    if (S.who.size) { for (const [id, x] of S.who) over(id, x); S.who.clear(); S.talk = null }
    return
  }
  const c = getClock(), show = DOOR_TV.on && TV_WATCH.on ? tvOn(c.minute) : null, owner = ms - OWNER_AT.hereAt < 1500
  for (const [id, s] of DOZE_SEEN) {
    // (`works`: nothing to do but what they've in hand at their own place: a glance up at the TV, a word)
    const idle = STAFF_IDLE.get(id), here = ms - s.seen < 500 && s.awake, free = here && s.free, works = here && !free && atPost(id, s)
    if (!S.who.has(id) && !((free || works) && idle !== undefined)) continue
    // (those at the till called to it: someone to pay, its phone, a takeaway's customer)
    const x = oneOf(id), him = owner ? Math.hypot(s.x - OWNER_AT.x, s.z - OWNER_AT.z) : 99, wanted = called(id, ms), greets = others(x, id, ms, true), talks = !!S.talk && (S.talk.a === id || S.talk.b === id)
    if (import.meta.env.DEV) { const q = (S.sum[id] ??= {}), k = idle === undefined && !talks ? 'work' : x.act === 'phone' ? (x.call ? 'call' : `phone-${CREW_PHONE.get(id)?.habit ?? ''}`) : talks ? `talk-${S.talk!.topic}` : x.act === 'tv' ? 'tv' : free ? 'stand' : 'hands'; q[k] = (q[k] ?? 0) + step }
    if (drops(x.act, { idle: idle !== undefined, free: free || (x.hands && works), owner: him, wanted, greets })) {
      const by = x.act === 'phone' && him < OWNER_BY.away && free
      CUT(x.act, by ? 'the owner by' : idle === undefined ? 'work' : wanted ? 'called' : greets ? 'a customer' : 'their hands')
      over(id, x)
      if (by) caught(id, ms)
      continue
    }
    // (the figure put it away itself: something came up)
    if (x.act === 'phone') { if (!CREW_PHONE.has(id)) { CUT('phone', 'themselves'); over(id, x) } else atPhone(id, x, ms); continue }
    if (x.act === 'talk') continue
    // (in the middle of a talk as they worked, that done: to it again)
    if (talks) { if (idle !== undefined && free && !wanted) begin(id, x, 'talk', ms); continue }
    // (up at the TV from what they've in hand, for as long as it lasts)
    if (x.act === 'tv' && x.hands && S.t < x.till) { if (STAFF_GAZE.get(id) !== x.gaze) upAt(id, 600, ms, true); else x.gaze.until = ms + 600; continue }
    if (idle === undefined || !(free || works) || wanted) x.from = S.t
    if (S.t < x.till || idle === undefined || !(free || works) || wanted || others(x, id, ms)) { if (idle === undefined || !free) IDLE_NOW.delete(id); continue }
    const n = natureBy(id)
    // (a cook's count is begun again every frame (Roasting has them at something, and not, in the one frame): our own, too)
    if (Math.max(idle, S.t - x.from) < settles(n, CREW_WOMEN.has(id)) && !S.force) continue
    const sees = !!show && seesTv(id, s, works), mate = mateFor(id, s, ms)
    const f = S.force && (!S.force.id || S.force.id === id) ? S.force : null
    const act = f?.act === 'talk' && !mate ? 'stand' : f?.act ?? idlePick({ nature: n, female: CREW_WOMEN.has(id) }, { talk: !!mate, tv: sees, phone: free && him > OWNER_BY.out }, x.last, Math.random(), since())
    if (act === 'talk') talkWith(id, mate, ms, show, sees)
    else begin(id, x, act, ms, works)
  }
  for (const [id, x] of S.who) if (!DOZE_SEEN.has(id)) { over(id, x); S.who.delete(id) }
  if (S.talk) goOn(ms)
}
export const IdleLife = memo(function IdleLife() {
  useFrame((_, delta) => idleLife(tick(delta)))
  return null
})
