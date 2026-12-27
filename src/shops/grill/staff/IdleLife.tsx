/**
 * (items 1958, 1959, the owner's 「女店員在偷閒時，多半是划手機或用手機看短影音。」 and 「場內員工沒事做的時候，也會滑滑手機、閒聊或聊聊時事、看看電視、討論電視內容。」) The staff with nothing to do, at
 * something: game/staff/idleActs says which of it each turns to and when it's dropped; here it's played. Gone over every EVERY s of the game's, over those drawn in the room and free where they
 * stand (dozeNudge's DOZE_SEEN):
 * - their phone: an entry in CREW_PHONE, the figure plays it (scene/people/StaffFigure) and drops it itself the frame there's something to do; a word under their breath as it makes them laugh; now and
 *   then a call come in, a few words of it said low. The owner come by them: away with it, a start, a word;
 * - a few words between two near each other (data/idleTalk), each said once the one before it's out, turned to each other; of what's on, both up at the TV first. The other may be at their board or
 *   the till, and the one who began it may have to get on with something there: they talk as they work, their eyes on it. One of them off somewhere, the rest of it's left unsaid;
 * - the TV (staff/tvIdle's looks: those who've turned to it look, those at their phone or talking don't).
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
import { DOZE_SEEN, NUDGES, pressedOf, type Seen } from '@/game/staff/dozeNudge'
import { CALL_ODDS, CREW_PHONE, deal, dealFit, drops, IDLE_NOW, idleFor, idlePick, idleTopic, mayTalk, newPack, nextTalk, OWNER_BY, settles, TALK_BY, talkRank, type IdleAct, type Pack, type TalkMate } from '@/game/staff/idleActs'
import { tillCalls } from '@/game/staff/doze'
import { SMALL } from '@/game/staff/moodCues'
import { CREW_WOMEN, natureBy } from '@/game/staff/nature'
import { SCOLD_NOW } from '@/game/staff/scold'
import { keep } from '@/game/system/hotKeep'
import { TIES_NOW } from '@/game/world/dormNow'
import { CREW_LOAD, CREW_ROLES, DOOR_TV, moodFor, OWNER_AT, RUSH, SHOP, STAFF_GAZE, STAFF_IDLE, STAFF_TALK, type StaffGaze } from '@/game/world/shopState'
import { crewBreath, crewPace, crewWord, typedMs } from '@/game/world/speechPace'
import { newView, OUT_OF_SIGHT, STAFF_TV, TV_WATCH, tvView } from '@/game/world/tvWatch'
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
/** caught at it by the owner: no such word again within this long (ms); how likely one of theirs, one of his */
const CAUGHT_GAP = 40000, CAUGHT_ODDS = 0.65, HIS_ODDS = 0.4

type One = { act: IdleAct; till: number; last: IdleAct | null; beat: number; call?: CallScript; line: number; gaze: StaffGaze }
type Talk = { a: string; b: string; topic: IdleTopic; lines: readonly Say3[]; i: number; next: number; warm: boolean; end: Say3 | null }
const S = keep(import.meta.hot, 'IDLE_LIFE_1959', { t: 0, next: 0, who: new Map<string, One>(), talk: null as Talk | null, talked: -1e9, caught: -1e9, packs: new Map<string, Pack>(),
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

/** a look at (x, z), or up at the TV, from now for `len` ms: not over one of theirs at a customer */
function look(x: One, id: string, to: { x: number; z: number; y?: number }, len: number, ms: number) {
  if (others(x, id, ms)) return
  const g = x.gaze
  g.x = to.x; g.z = to.z; g.from = ms; g.until = ms + len
  if (to.y !== undefined) { g.y = to.y; g.turn = STAFF_TV.turn } else { delete g.y; delete g.turn }
  STAFF_GAZE.set(id, g)
}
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
  x.act = 'stand'; x.call = undefined; x.till = S.t + (gap ? idleFor('gap', natureBy(id), Math.random()) : 0)
  IDLE_NOW.delete(id)
}
function begin(id: string, x: One, act: IdleAct, ms: number) {
  x.last = x.act === 'stand' ? x.last : x.act
  x.act = act; x.beat = -9; x.line = 0
  const n = natureBy(id)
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
function caught(id: string, x: One, ms: number) {
  look(x, id, OWNER_AT, 2200, ms)
  moodFor(id, 'surprised', 1100, { size: SMALL })
  if (ms - S.caught < CAUGHT_GAP) return
  S.caught = ms
  if (import.meta.env.DEV) S.log.push({ at: ms, a: id, what: 'caught' })
  const his = Math.random() < HIS_ODDS && !speaking('owner', ms) ? sayOver('owner', say3(dealt('sees', BOSS_SEES)), 250, 1800) : null
  if (Math.random() < CAUGHT_ODDS) sayOver(id, say3(dealt('caught', PHONE_CAUGHT)), his ? his.after + his.hold * 0.7 : 300, 1900)
}

/** one of the two: with nothing else to do (theirs); at a job of their hands where they are, talking as they work (null); off somewhere (undefined) */
function talker(id: string, ms: number): One | null | undefined {
  const x = S.who.get(id), o = DOZE_SEEN.get(id)
  return x?.act === 'talk' ? x : o && answers(id, o, ms) ? null : undefined
}
function talkOver(ms: number) {
  const k = S.talk!
  for (const id of [k.a, k.b]) { const x = S.who.get(id); if (x?.act === 'talk') over(id, x) }
  S.talk = null; S.talked = ms
}
/** the talk between two of them: the next line of it once the last is out; done, or one of them off */
function goOn(ms: number) {
  const k = S.talk!, A = talker(k.a, ms), B = talker(k.b, ms), p0 = DOZE_SEEN.get(k.a), q0 = DOZE_SEEN.get(k.b)
  const here = !!p0 && !!q0 && Math.hypot(p0.x - q0.x, p0.z - q0.z) < TALK_BY.far
  if (A === undefined || B === undefined || !here) { CUT('talk', `${A === undefined ? 'the first' : B === undefined ? 'the second' : 'both'} off after ${k.i}`); talkOver(ms); return }
  if (ms < k.next) return
  // (one at their work: their eyes are on it, nothing of theirs turned)
  const l = k.lines[k.i] ?? (k.i === k.lines.length ? k.end : null), first = k.i % 2 === 0, by = first ? k.a : k.b, to = first ? k.b : k.a, me = first ? A : B, them = first ? B : A
  if (!l) { talkOver(ms); return }
  const text = say3(l), said = sayOver(by, text, 0, 1500), out = said.after + typedMs(text, crewPace(by), crewBreath(by))
  // (of what's on: both up at it as it's said; the other answers with their eyes still on it, looked at now; the end of it to each other)
  const p = DOZE_SEEN.get(by), q = DOZE_SEEN.get(to), tv = k.topic !== 'small' && k.topic !== 'affairs' && k.i === 0 && DOOR_TV.on, still = k.topic !== 'small' && k.topic !== 'affairs' && k.i === 1 && DOOR_TV.on
  if (tv) { if (me) look(me, by, DOOR_TV, out + 700, ms); if (them) look(them, to, DOOR_TV, out * 0.8, ms) } else {
    if (me && still) look(me, by, DOOR_TV, out + 300, ms); else if (me && q) look(me, by, q, out + 1600, ms)
    if (them && p) look(them, to, p, out + 1600, ms)
  }
  // (the joke's at the end of it: they laugh at it, those who get on)
  if (k.i === k.lines.length - 1 && k.warm) { moodFor(to, 'happy', out + 1500, { size: SMALL }); moodFor(by, 'happy', out + 1200, { size: SMALL }) }
  k.i++
  k.next = ms + out + 420
}
/** whether one at a job of their hands where they stand can answer (game/staff/idleActs' mayTalk): the kitchen's at the board, the till's with nobody at it; not out on the floor */
const POSTS: readonly Role[] = ['chef', 'sous', 'stock', 'cashier', 'manager']
const answers = (id: string, o: Seen, ms: number) => { const r = CREW_ROLES.get(id); return ms - o.seen < 500 && o.awake && o.stays && !!r && POSTS.includes(r) && !tillCalls(r, ms) && !NUDGES.has(id) && !SCOLD_NOW.has(id) }
const MATE: TalkMate = { d: 0, free: false, stays: false, atPost: false, quiet: false }
/** the one of the others they'd have a few words with just now; '', nobody */
function mateFor(id: string, s: Seen, ms: number): string {
  if (S.talk || ms - S.talked <= TALK_GAP || speaking(id, ms)) return ''
  const pressed = pressedOf(CREW_LOAD.value, ms - RUSH.at)
  let best = '', least = Infinity
  for (const [k, o] of DOZE_SEEN) {
    if (k === id || Math.abs(o.y - s.y) >= TALK_BY.level) continue
    const y = S.who.get(k)
    MATE.d = Math.hypot(o.x - s.x, o.z - s.z)
    MATE.free = !!y && ms - o.seen < 500 && o.free && o.awake && STAFF_IDLE.has(k)
    MATE.stays = o.stays; MATE.atPost = answers(k, o, ms)
    MATE.quiet = y?.act !== 'talk' && !CREW_PHONE.get(k)?.call && !others(y, k, ms) && !speaking(k, ms)
    if (mayTalk(MATE, pressed) && talkRank(MATE) < least) { best = k; least = talkRank(MATE) }
  }
  return best
}
function talkWith(id: string, x: One, mate: string, ms: number, tv: boolean) {
  const y = S.who.get(mate), works = !(y && DOZE_SEEN.get(mate)?.free && STAFF_IDLE.has(mate))
  const c = getClock(), show = tv ? tvOn(c.minute) : null, topic = S.force?.topic ?? idleTopic(show, Math.random()), v = pairNow(TIES_NOW.pairs, id, mate, natureBy(id), natureBy(mate))
  const lines = nextTalk(S.packs, topic, Math.random), ends = natureBy(lines.length % 2 ? mate : id)
  begin(id, x, 'talk', ms)
  if (!works) { if (y!.act !== 'stand') over(mate, y!); begin(mate, y!, 'talk', ms) }
  S.talk = { a: id, b: mate, topic, lines, i: 0, next: ms + 250, warm: v > 35, end: ends && Math.random() < 0.45 ? dealt(`end-${ends}`, TALK_ENDS[ends]) : null }
  if (import.meta.env.DEV) S.log.push({ at: ms, a: id, b: mate, what: `talk:${topic}:${IDLE_TALK[topic].indexOf(lines)}${works ? ':works' : ''}` })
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
    let x = S.who.get(id)
    const idle = STAFF_IDLE.get(id), free = ms - s.seen < 500 && s.free && s.awake
    if (!x) {
      if (!free || idle === undefined) continue
      S.who.set(id, (x = { act: 'stand', till: 0, last: null, beat: -9, line: 0, gaze: { x: 0, z: 0, from: 0, until: 0 } }))
    }
    // (those at the till called to it: someone to pay, its phone, a takeaway's customer)
    const role = CREW_ROLES.get(id), him = owner ? Math.hypot(s.x - OWNER_AT.x, s.z - OWNER_AT.z) : 99, till = !!role && tillCalls(role, ms)
    const called = NUDGES.has(id) || SCOLD_NOW.has(id) || till, wanted = called || others(x, id, ms, true)
    if (import.meta.env.DEV) { const q = (S.sum[id] ??= {}), k = idle === undefined || !free ? 'work' : x.act === 'phone' ? (x.call ? 'call' : `phone-${CREW_PHONE.get(id)?.habit ?? ''}`) : x.act === 'talk' ? `talk-${S.talk?.topic ?? ''}` : x.act; q[k] = (q[k] ?? 0) + step }
    if (drops(x.act, { idle: idle !== undefined, free, owner: him, wanted })) {
      const by = x.act === 'phone' && him < OWNER_BY.away && free
      CUT(x.act, by ? 'the owner by' : idle === undefined ? 'work' : !free ? 'their hands' : till ? 'the till' : called ? 'called' : 'a customer')
      over(id, x)
      if (by) caught(id, x, ms)
      continue
    }
    // (the figure put it away itself: something came up)
    if (x.act === 'phone') { if (!CREW_PHONE.has(id)) { CUT('phone', 'themselves'); over(id, x) } else atPhone(id, x, ms); continue }
    if (x.act === 'talk') continue
    // (in the middle of a talk as they worked, that done: to it again)
    if (S.talk && (S.talk.a === id || S.talk.b === id)) { if (idle !== undefined && free && !wanted) begin(id, x, 'talk', ms); continue }
    if (S.t < x.till || idle === undefined || !free || wanted || others(x, id, ms)) { if (idle === undefined || !free) IDLE_NOW.delete(id); continue }
    const n = natureBy(id)
    if (idle < settles(n) && !S.force) continue
    const sees = !!show && !(role && OUT_OF_SIGHT.has(role)) && tvView(s.x, s.y + s.tall * 0.8, s.z, s.facing, DOOR_TV, VIEW, STAFF_TV.turn).can
    const mate = mateFor(id, s, ms)
    const f = S.force && (!S.force.id || S.force.id === id) ? S.force : null
    const act = f?.act === 'talk' && !mate ? 'stand' : f?.act ?? idlePick({ nature: n, female: CREW_WOMEN.has(id) }, { talk: !!mate, tv: sees, phone: him > OWNER_BY.out }, x.last, Math.random())
    if (act === 'talk') talkWith(id, x, mate, ms, sees)
    else begin(id, x, act, ms)
  }
  for (const [id, x] of S.who) if (!DOZE_SEEN.has(id)) { over(id, x); S.who.delete(id) }
  if (S.talk) goOn(ms)
}
export const IdleLife = memo(function IdleLife() {
  useFrame((_, delta) => idleLife(tick(delta)))
  return null
})
