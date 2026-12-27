/**
 * (item 1264, the owner's 「在沒營業的狀態下，我發現老闆與員工之間沒甚麼交流」: before it, of a getting ready the first two in said good evening
 * to the room and no one answered them; not a word between him and any of them after it, nor at the day's end but the one or two who said
 * goodbye and his one word to all) the owner and his staff with the shop's doors shut, over their heads (data/closedTalk's lines, by
 * game/staff/closedTalk's reckoning):
 * - each one come in for the day's getting ready says what they'll see to first (the first two their good evening to all, as before), and he
 *   answers them by name, as things are (the rain they came through, how they get on); two or more in together, one word to them all;
 * - half of them in, he asks something of one of each job in turn (the floor only while the bar's still to be got ready), and they answer;
 * - the bar wiped all along and every place laid, one of the floor tells him so, and he thanks them by name;
 * - while they wait (and on, the doors not opened at the time: then it's of opening), now and then a word between him and one of them near;
 * - at the day's end, those going home but the one or two who've said goodbye, and those going up the stair to their rooms, say so as they
 *   set off, and he answers each: by his word to all, by name, or two or more by name together.
 * One word at a time between them; he turns to whoever he's talking to when he's free to (his book, looking about: not at the fire, Boss's
 * ownerLook), they to him when they're stood free (StaffFigure's STAFF_GAZE); only with him in the shop and his own (OWNER_AT). No work
 * waits for any of it: words and a turn of the head only. (Item 1580, the owner's 「就是說的話得對上行動」: what he asks of the third cook,
 * plates out to the pass, they go and do (bar's PREP_JOB, GuestBar3D's plater walker), and report once they're back with it, not on a timer;
 * what the others are asked is the getting-ready work they're seen at where they stand)
 */
import * as THREE from 'three'
import { DONE_THANKS, IDLE_CHAT, IN_COOL, IN_GROUP, IN_REPLY, IN_SAY, OK_COOL, OUT_BOTH, OUT_COOL, OUT_REPLY, OUT_SAY, PREP_ASK, PREP_DONE, PREP_OK, READY_SAY, READY_THANKS,
  STOOLS_OK, STOOLS_SAY, UP_REPLY, UP_SAY } from '@/data/closedTalk'
import type { Lang } from '@/data/i18n'
import { HOUSE_STAFF, personName } from '@/data/people'
import type { Role } from '@/data/staff'
import { barReady } from '@/game/service/barPrep'
import { platesToBring } from '@/game/service/plates'
import { ASK_GAP, callName, cameTogether, CHAT_GAP, chatTopic, COOL_BOND, DONE_AFTER, gapMs, joinNames, LEAVE_MOST, leaveTimes, named, nextAsk, prepJobOf, replyKindIn,
  replyKindOut } from '@/game/staff/closedTalk'
import { delayOf } from '@/game/staff/commute'
import { coolWithOwner } from '@/game/staff/doorGreet'
import { SCOLD_NOW, stung } from '@/game/staff/scold'
import { CANDIDATES } from '@/game/staff/hiring'
import { OPEN_AT } from '@/game/world/hours'
import { CREW_BONDS, CREW_ROLES, DOOR_TV, ON_DUTY, OWNER_AT, OWNER_CHAT, SHOP, STAFF_GAZE, STAFF_IDLE, STAFF_TALK, STAFF_TIRED } from '@/game/world/shopState'
import { crewBreath, crewPace, typedMs } from '@/game/world/speechPace'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { replaces } from '@/scene/kit/hot'
import { getClock } from '@/ui/kit/clockStore'
import { GRILL_SEATS, OWNER_OUT, PLATE_RACK, PLATING, PREP_JOB, SHIKI } from '@/shops/grill/bar'
import { sayOver } from './crewTalk'
import { anyGone, figuresOf, shownOf } from './staffFigures'

/** what it's said in and of: the page's language, the shop (its staff's names) */
export type ClosedCtx = { lang: Lang; shop: string }
/** a word while they wait only with one of them as near him as this (the world's units: across the bar, not through to the store room) */
export const TALK_NEAR = 4.5

/** the day's getting ready as it's gone so far: for which day; those come in his answer's owed; whom he's asked something of; when he may
 * next ask, next have a word; till when a word between them is under way; whether the bar was ready the last second; (dev, the checks:
 * `__closedTalk.off = true`, none of it said, as before item 1264) */
const S = { off: false, day: -1, pending: [] as { id: string; at: number }[], asked: new Set<string>(), askAt: 0, chatAt: 0, busyUntil: 0, ready: true,
  /** what he asked of each (its place in PREP_ASK's list) to be reported done, and when */
  done: new Map<string, { k: number; at: number }>(),
  /** the room (Boss's, as he's at a stop): where each of them is */
  scene: null as THREE.Object3D | null }
// (what's to be said later at the day's end, cleared with the module on a hot update)
const timers = new Set<number>()
replaces(import.meta.hot, () => { for (const t of timers) window.clearTimeout(t); timers.clear() })
const later = (ms: number, f: () => void) => { const t = window.setTimeout(() => { timers.delete(t); f() }, ms); timers.add(t) }
/** (item 1580) a job of theirs gone and done (PREP_JOB): reported a breath after they're back with it */
const JOB_REPORT_MS = 1200
/** (item 1580) the job asked of the third cook let go: the getting ready over or him gone (one under way is finished, not reported), or all
 * of it (`all`: a new day; reported) */
const dropJob = (all = false) => {
  if (all || !PREP_JOB.on) { PREP_JOB.id = null; PREP_JOB.want = null; PREP_JOB.on = false }
  PREP_JOB.doneAt = 0
}
/** (item 1580) the pass short of plates and some on the racks to bring it: the plates' job there to be done */
const platesCan = () => platesToBring(PLATING.stock + PLATING.coming, PLATE_RACK.n) > 0
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __closedTalk: S })

const lastPick = new Map<string, number>()
/** one of a list, not the one picked last time from it */
function pick<T>(key: string, list: readonly T[]): T {
  let k = Math.floor(Math.random() * list.length)
  if (list.length > 1 && k === lastPick.get(key)) k = (k + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length
  lastPick.set(key, k)
  return list[k]
}
const ownerHere = (now: number) => now - OWNER_AT.hereAt < 600
const ownerFree = (now: number) => now - OWNER_AT.freeAt < 600
const bondOf = (id: string) => CREW_BONDS.get(id) ?? 50
/** in the shop and at their place (come in and not gone home) */
const inNow = (id: string) => ON_DUTY.in.has(id) && !ON_DUTY.out.has(id)
/** the bar wiped all along and every place's paper laid (game/service/barPrep's) */
const barLaid = () => barReady({ seats: GRILL_SEATS.length, away: SHIKI.away, wiped: SHIKI.wiped })
/** (item 2029) the aisle swept all along, behind every place */
const aisleSwept = () => SHIKI.swept.size >= GRILL_SEATS.length
/** the name he calls one of them by */
function callOf(id: string, ctx: ClosedCtx) {
  const w = (CANDIDATES[ctx.shop] ?? []).find((x) => x.id === id) ?? HOUSE_STAFF.get(id)
  return w ? callName(personName(w, ctx.lang), ctx.lang) : ''
}
/** the rain just now (0..1) */
function rainNow() {
  const c = getClock()
  return rainAt(weatherOf(businessDay(c.day, c.minute)), c.minute)
}
/** what one of them said last still coming out (a character at a time: StaffWords) */
const speaking = (id: string, now: number) => STAFF_TALK.some((w) => w.id === id && w.out + 250 > now)

/** (they to him) turned to where he is, from `from` till `until` (ms from now), as they're stood free */
function lookAtHim(id: string, from: number, until: number) {
  const now = performance.now()
  STAFF_GAZE.set(id, { x: OWNER_AT.x, z: OWNER_AT.z, from: now + from, until: now + until })
}
/** (he to them) */
function heLooks(id: string, from: number, until: number) {
  const now = performance.now()
  OWNER_CHAT.who = id
  OWNER_CHAT.from = now + from
  OWNER_CHAT.until = now + until
}
/** a word from `a` and `b`'s answer to it once it's out, each turned to the other the while; how long till it's done (ms from now) */
function exchange(a: string, first: string, b: string, answer: string, after = 0) {
  const x = sayOver(a, first, after, 2600)
  const y = sayOver(b, answer, x.after + typedMs(first, crewPace(a), crewBreath(a)) + 450, 2400)
  const end = y.after + y.hold
  const them = a === 'owner' ? b : a
  lookAtHim(them, x.after, end)
  heLooks(them, x.after, end)
  return end
}

// (where each of them is: their figures in the room found once (a walk through it all), looked for again only when one's gone from it)
// (not found, looked for no oftener than once a second: the owner turned to one not in the room yet walked through it every frame)
const FIGS = new Map<string, { list: THREE.Object3D[]; at: number }>()
const AT_V = new THREE.Vector3()
function whereIs(id: string): THREE.Vector3 | null {
  // (item 1857: the TV over the way in, looked at by himself: staff/tvIdle)
  if (id === 'tv') return DOOR_TV.on ? AT_V.set(DOOR_TV.x, DOOR_TV.y, DOOR_TV.z) : null
  const scene = S.scene
  if (!scene) return null
  let f = FIGS.get(id)
  if (!f) { f = { list: [], at: -1e9 }; FIGS.set(id, f) }
  const now = performance.now()
  if ((!f.list.length || anyGone(f.list)) && now - f.at > 1000) { f.at = now; figuresOf(scene, id, f.list) }
  const q = shownOf(f.list)
  return q ? q.getWorldPosition(AT_V) : null
}
/** how far one of them is from him (the floor's), unknown: Infinity */
function fromHim(id: string) {
  const p = whereIs(id)
  return p ? Math.hypot(p.x - OWNER_AT.x, p.z - OWNER_AT.z) : Infinity
}

/**
 * The way he turns (his parent's yaw, from where he stands, `sx`, `sz` in it) to the one he's having a word with just now, or null: Boss's,
 * at a stop at his book or looking about (the room's `scene` kept, to find them in)
 */
const LOOK_V = new THREE.Vector3()
export function ownerLook(scene: THREE.Object3D, m: THREE.Object3D, sx: number, sz: number): number | null {
  S.scene = scene
  const now = performance.now()
  if (!OWNER_CHAT.who || now < OWNER_CHAT.from || now > OWNER_CHAT.until || !m.parent) return null
  const p = whereIs(OWNER_CHAT.who)
  if (!p) return null
  m.parent.worldToLocal(LOOK_V.copy(p))
  const dx = LOOK_V.x - sx, dz = LOOK_V.z - sz
  return dx * dx + dz * dz < 1e-4 ? null : Math.atan2(dx, dz)
}

/** one of them come in for the day's getting ready (shopSim's, as their walk in from the door begins; `said`: their good evening to all said,
 * data/commuteLines' OPEN_HOME, as the first two say): what they'll see to first, and his answer owed them */
export function closedArrive(id: string, said: boolean, ctx: ClosedCtx) {
  const now = performance.now()
  if (S.off || !ownerHere(now)) return
  const role = CREW_ROLES.get(id)
  if (!said && role) sayOver(id, pick(`in-${role}`, (coolWithOwner(bondOf(id), COOL_BOND, stung(SCOLD_NOW.get(id)?.at, now)) ? IN_COOL : IN_SAY[role])[ctx.lang]), 300, 2400)
  S.pending.push({ id, at: now })
  // (he looks round at them as they come in at the door)
  heLooks(id, 200, 3600)
}

/**
 * A second of the shop's with its doors shut (shopSim's): in the day's getting ready (`prep`, for `day`, `crew` of them coming, `came` in
 * or on their way in), his answers to those come in, the bar reported ready, what he asks of them, a word while they wait
 */
export function closedTick(ctx: ClosedCtx, prep: boolean, day: number, crew: number, came: number) {
  const now = performance.now()
  if (!prep || S.off) { S.day = -1; S.pending.length = 0; S.done.clear(); dropJob(); return }
  if (S.day !== day) {
    S.day = day; S.pending.length = 0; S.asked.clear(); S.done.clear(); S.ready = barLaid(); S.busyUntil = 0
    dropJob(true)
    S.askAt = now + gapMs(ASK_GAP, Math.random()); S.chatAt = now + gapMs(CHAT_GAP, Math.random())
  }
  const here = ownerHere(now)
  // (item 1580: out a minute on one of the plater's jobs (his rice of an afternoon, GuestBar3D's walker drawn as him), all of it kept till
  // he's back: the plates he'd asked the third cook for, answered 「好」, were let go as he went out to the rice sack, and never fetched)
  if (!here && OWNER_OUT.on) return
  if (!here) { S.pending.length = 0; S.done.clear(); S.ready = barLaid(); dropJob(); return }
  // (his answer to those come in, once what they said as they came in is out, a breath after it; those in together all at once)
  // (nothing else begun while it's owed: he asked one of them something, and had a word with another, as one come in was still saying
  // what they'd see to first, and answered them after)
  if (S.pending.length) {
    // (his eyes kept on them till he answers: nothing of his own muttered in between)
    if (now - S.pending[0].at <= 1200 || speaking(S.pending[0].id, now)) { OWNER_CHAT.until = Math.max(OWNER_CHAT.until, now + 1500); return }
    const group = cameTogether(S.pending)
    S.pending.splice(0, group.length)
    const last = group[group.length - 1].id
    const kind = replyKindIn({ rain: rainNow(), bond: bondOf(last) })
    const line = group.length > 1 ? pick('in-group', IN_GROUP[ctx.lang]) : named(pick(`in-${kind}`, IN_REPLY[kind][ctx.lang]), callOf(last, ctx))
    const x = sayOver('owner', line, 0, 2600)
    heLooks(last, x.after, x.after + x.hold)
    lookAtHim(last, x.after, x.after + x.hold)
    S.busyUntil = Math.max(S.busyUntil, now + x.after + x.hold + 600)
    return
  }
  // (the bar wiped all along and every place laid: one of the floor tells him so)
  const ready = barLaid()
  if (ready && !S.ready) {
    S.ready = true
    const floor = [...ON_DUTY.in.keys()].filter((id) => inNow(id) && CREW_ROLES.get(id) === 'server')
    const who = floor[Math.floor(Math.random() * floor.length)]
    if (who) {
      const end = exchange(who, pick('ready', READY_SAY[ctx.lang]), 'owner', named(pick('ready-thanks', READY_THANKS[ctx.lang]), callOf(who, ctx)),
        Math.max(0, S.busyUntil - now))
      S.busyUntil = now + end + 600
      return
    }
  }
  S.ready = ready
  if (now < S.busyUntil) return
  // (what he asked of one of them, done: back to him with it, he thanks them)
  for (const [id, d] of S.done) {
    // (item 1580: a job they've gone and done (PREP_JOB): reported once they're back with it, a breath after)
    if (d.at === Infinity) {
      if (PREP_JOB.id === id && PREP_JOB.doneAt > 0) { d.at = PREP_JOB.doneAt + JOB_REPORT_MS; dropJob(true) }
      continue
    }
    if (now < d.at) continue
    // (item 2029: the sweeping he asked of a part-timer: told him once it's really done)
    if (CREW_ROLES.get(id) === 'part' && !aisleSwept()) continue
    S.done.delete(id)
    const role = CREW_ROLES.get(id)
    if (!role || role === 'server' || !inNow(id)) continue
    const lines = PREP_DONE[role][ctx.lang]
    const end = exchange(id, lines[d.k % lines.length], 'owner', named(pick('done', DONE_THANKS[ctx.lang]), callOf(id, ctx)))
    S.busyUntil = now + end + 600
    return
  }
  const near = [...ON_DUTY.in.keys()].filter((id) => inNow(id) && fromHim(id) < TALK_NEAR)
  // (half of them in, what he asks of them, one of each job in turn)
  if (now >= S.askAt && came * 2 >= crew) {
    const present: { id: string; role: Role }[] = []
    for (const id of near) {
      const role = CREW_ROLES.get(id)
      // (item 1580: one whose asks are a job to go and do (the third cook's plates), asked only with it there to be done and no job of
      // theirs still to come)
      if (role && (!prepJobOf(role, 0) || (PREP_JOB.want === null && platesCan()))) present.push({ id, role })
    }
    const id = nextAsk(present, S.asked, ready, aisleSwept())
    const role = id ? CREW_ROLES.get(id) : undefined
    if (id && role) {
      S.asked.add(id)
      const asks = PREP_ASK[role][ctx.lang], k = Math.floor(Math.random() * asks.length)
      const end = exchange('owner', named(asks[k], callOf(id, ctx)), id, pick('ok', (bondOf(id) <= COOL_BOND ? OK_COOL : PREP_OK)[ctx.lang]))
      // (item 1580: a job to go and do, off once they've answered him; reported once they're back with it)
      const job = prepJobOf(role, k)
      if (job) { PREP_JOB.id = id; PREP_JOB.want = job; PREP_JOB.from = now + end; PREP_JOB.on = false; PREP_JOB.doneAt = 0; S.done.set(id, { k, at: Infinity }) }
      else if (role !== 'server') S.done.set(id, { k, at: now + end + gapMs(DONE_AFTER, Math.random()) })
      S.busyUntil = now + end + 600
      S.askAt = S.busyUntil + gapMs(ASK_GAP, Math.random())
      S.chatAt = Math.max(S.chatAt, S.busyUntil + 4000)
      return
    }
  }
  // (a word between him and one of them near while they wait: he at his book (not at the fire), one stood free rather than one at their work
  // if there is one, not over something of his own he's just said)
  if (now < S.chatAt || !ownerFree(now) || now - OWNER_CHAT.selfAt < 4000 || !near.length) return
  S.chatAt = now + gapMs(CHAT_GAP, Math.random())
  const idle = near.filter((id) => STAFF_IDLE.has(id))
  const pool = idle.length ? idle : near
  const id = pool[Math.floor(Math.random() * pool.length)]
  const c = getClock()
  const topic = chatTopic({ late: c.minute >= OPEN_AT || c.minute < 12 * 60, rain: rainNow(), tired: STAFF_TIRED.has(id), bond: bondOf(id), roll: Math.random() })
  const [by, first, answer] = pick(`chat-${topic}`, IDLE_CHAT[topic][ctx.lang])
  const n = callOf(id, ctx)
  const end = by === 'o' ? exchange('owner', named(first, n), id, answer) : exchange(id, first, 'owner', named(answer, n))
  S.busyUntil = now + end + 600
}

/**
 * The day's end (autoPilot's, as they're off: ms from then): those going home but `talkers` (their goodbye to all said at `talkAt`,
 * data/commuteLines' CLOSE_HOME), and those of them in going up the stair to their rooms, each say so as they set off (game/staff/commute's
 * delayOf; LEAVE_GAP apart, from the talkers' too: no more than LEAVE_MOST of them), and he answers each as he can: those said before his
 * word to all (`dormAt`, CLOSE_DORM) by it, those after by name, two or more said at once by name together, his word before it read first.
 * (Seen off one after another from after his word to all, a goodbye and his answer each, the first off (the cooks by the back, one going
 * up the stair) were out of the door or up it before their turn came: three of six said nothing)
 */
export function closedLeave(ctx: ClosedCtx, goers: readonly string[], talkers: readonly string[], talkAt: readonly number[], dormAt: number) {
  if (S.off) return
  const day = SHOP.day
  // (item 1837: nor one on their way out already, not needed for the last takeaways)
  const ups = [...ON_DUTY.in.keys()].filter((id) => inNow(id) && !goers.includes(id) && !SHOP.walking.has(id))
  const list = [...goers.filter((id) => !talkers.includes(id)).map((id) => ({ id, up: false })), ...ups.map((id) => ({ id, up: true }))]
    .sort((a, b) => delayOf(a.id, day) - delayOf(b.id, day)).slice(0, LEAVE_MOST)
  if (!list.length) return
  const t0 = performance.now()
  const when = leaveTimes(list.map((g) => (delayOf(g.id, day) + 0.6) * 1000), talkAt)
  /** said theirs after his word to all: his answer owed, from when theirs is out */
  const owed: { id: string; up: boolean; out: number }[] = []
  let left = list.length
  list.forEach((g, k) => later(when[k], () => {
    left--
    const now = performance.now()
    if (!ownerHere(now) || !inNow(g.id)) return
    const said = pick(g.up ? 'up' : 'out', (g.up ? UP_SAY : coolWithOwner(bondOf(g.id), COOL_BOND, stung(SCOLD_NOW.get(g.id)?.at, now)) ? OUT_COOL : OUT_SAY)[ctx.lang])
    const x = sayOver(g.id, said, 0, 2600)
    const out = now + x.after + typedMs(said, crewPace(g.id), crewBreath(g.id))
    lookAtHim(g.id, x.after, out - now + 2400)
    // (said before his word to all, or as it goes up: that's his answer to it)
    if (now + x.after < t0 + dormAt + 300) return
    owed.push({ id: g.id, up: g.up, out })
  }))
  // (given up a while after the last of them was to say theirs: him away all the while, nothing owed is answered)
  const endAt = t0 + Math.max(dormAt, ...when) + 15000
  const answer = () => {
    const now = performance.now()
    // (a word of theirs unanswered this long after it's out (he was talking, or away): too late to call after them)
    for (let i = owed.length - 1; i >= 0; i--) if (now - owed[i].out > 6000) owed.splice(i, 1)
    // (his word before still coming out or just out (his to all, or to the one before): read first)
    const talking = STAFF_TALK.some((w) => w.id === 'owner' && w.out + 700 > now)
    const ready = owed.filter((o) => o.out + 450 <= now)
    if (ready.length && !talking && ownerHere(now)) {
      for (const o of ready) owed.splice(owed.indexOf(o), 1)
      let line: string
      if (ready.length > 1) line = named(pick('out-both', OUT_BOTH[ctx.lang]), joinNames(ready.map((o) => callOf(o.id, ctx)), ctx.lang))
      else {
        const o = ready[0]
        const kind = replyKindOut({ rain: rainNow(), bond: bondOf(o.id), tired: STAFF_TIRED.has(o.id) })
        line = named(o.up ? pick('up-reply', UP_REPLY[ctx.lang]) : pick(`out-${kind}`, OUT_REPLY[kind][ctx.lang]), callOf(o.id, ctx))
      }
      const y = sayOver('owner', line, 0, 2400)
      heLooks(ready[0].id, y.after, y.after + y.hold)
    }
    if ((left > 0 || owed.length) && now < endAt) later(300, answer)
  }
  later(dormAt + 300, answer)
}

/** (item 1693, the owner's 「下班後，記得員工要收好椅子」) one of the floor done putting the bar's stools away as the shop's left: they tell him so,
 * and he looks their way (heLooks) and answers by name. Only with him in the shop and nothing else being said between them; the stools are
 * put away either way, and they go home after it */
export function tidiedUp(ctx: ClosedCtx, id: string) {
  if (S.off || !id) return
  const now = performance.now()
  if (!ownerHere(now) || now < S.busyUntil || speaking(id, now) || speaking('owner', now)) return
  const end = exchange(id, pick('stools', STOOLS_SAY[ctx.lang]), 'owner', named(pick('stools-ok', STOOLS_OK[ctx.lang]), callOf(id, ctx)))
  S.busyUntil = now + end + 600
}
