// (item 1961, the owner's 「目前這邊客人閒下來時，很多都在看書，這邊要均衡一下，多半會是在滑手機，大多是考生才會看書，但也不一定，然後有些會看menu，有的小學生還會帶功課來寫，會坐比較久一些。」)
// What each customer sat at the bar passes the time with (game/guests/pastime), as the shop has it: a spell at a time, their own kind's way, but never too many in a row at the same
// thing; books and word cards out more with the exams near; the menu out of the drawer at their place (item 1966's, their phone's too), one of the shop's twelve (item 1964) if there's one in
// it. And the primary pupils at their homework
// (game/guests/homework): stepped here, their questions asked (data/homeworkLines), what it looks like in scene/people/homeworkPose and guestbar/homework; they and who they came
// with stay on for it once they've eaten (`staysForHomework`). GuestBar3D calls it once a frame.
import * as THREE from 'three'
import { kindOf } from '@/data/guests'
import { HOMEWORK_ASKS, type HomeworkAsk } from '@/data/homeworkLines'
import type { Lang } from '@/data/i18n'
import { hash } from '@/scene/people/Person3D'
import { bringsHomework, newHomework, staysOn, stepHomework, writesHere, type Homework } from '@/game/guests/homework'
import { DRINK_DUE } from '@/game/guests/chopHold'
import { AT_IT, MENU_HANDS, examsNear, leavesMenu, readingOf, roundTheBar, varied, type Moment, type Pastime } from '@/game/guests/pastime'
import { PHONES_AWAY } from '@/game/guests/seatDrawer'
import { HANDS_DUE } from '@/game/guests/uncap'
import { roomBeside } from '@/game/service/placeSetting'
import { unit2 } from '@/game/staff/commute'
import type { GuestView } from '@/game/types'
import { keep } from '@/game/system/hotKeep'
import { dateOfDay } from '@/game/world/doorTv'
import { GUEST_SAYING, echoAfter, guestBreath, guestPace } from '@/game/world/speechPace'
import { WORKS } from '@/scene/people/homeworkPose'
import { BAR_GATES, GRILL_BAR_TOP, GRILL_COUNTERS, KITCHEN, RICE_SEATS, SOUP_SEATS, sauceSide, type Seat } from '@/shops/grill/bar'
import { menuToHand, menusInHand } from './barMenus'
import type { Shown } from './seats'
import { holdTray } from './seatTrays'

/** each pupil's homework this visit (kept through a hot update) */
const HOMEWORK = keep(import.meta.hot, 'HOMEWORK', new Map<number, Homework>())
/** since when each customer's been done eating (the bar's clock), of the pupils and those who came with them */
const DONE_AT = new Map<number, number>()
/** what a pupil's had set down beside their plate this visit (still there till they're gone) */
const HAD = new Map<number, { rice: boolean; dish: boolean; drink: boolean }>()
/** the pastimes looked over this often (s), and how long before a spell's end the next is made up (longer than anything takes to put away) */
const LOOK_EVERY = 0.4, AHEAD = 3
let look = 0
/** what each place along the bar's at just now (filled in afresh each look over them), and which that is of each seat (its number's not its turn: roundTheBar) */
const ROW: (Pastime | null)[] = [], TURN = { of: null as readonly Seat[] | null, at: [] as number[] }
const MOMENT: Moment = {}, TO_MATE = new THREE.Vector3()
/** (item 1966) not at their phone with that in the drawer at their place */
const NO_PHONE = (what: Pastime) => what === 'phone'
/** how far over the bar's top the book lies: on the paper laid at each place */
const ON_PAPER = 0.0025
/** what the day is, as far as it matters here: its weekday (0 a Sunday), exams near */
const TODAY = { day: -1, weekday: 5, exams: false }

export type PassingNow = {
  /** nothing before customer `id` on the bar at place `seat`, nor in a server's hands on its way there */
  clear: (id: number, seat: number) => boolean
  /** whether something of theirs is on its way to place `seat` in somebody's hands */
  coming: (seat: number) => boolean
  /** a word of a customer's */
  say: (id: number, text: string) => void
  /** seats to spare, nobody waiting for one, not near closing */
  room: boolean
  day: number
  lang: Lang
}

/** a spell's length (FolkFigure's) */
const spellS = (id: number) => 12 + 18 * hash(id, 7)
const find = (l: readonly GuestView[], id: number) => { for (const g of l) if (g.id === id) return g; return undefined }
const findShown = (l: readonly Shown[], id: number) => { for (const s of l) if (s.id === id) return s; return undefined }
/** which side of the plate customer `id`'s eaten off at place `seat` there's room for a book folded over */
function beside(id: number, g: GuestView | undefined, st: Seat | undefined): 1 | -1 | 0 {
  if (!g || !st) return 0
  const c = GRILL_COUNTERS[st.counter], had = HAD.get(id), x = TO_MATE.copy(st.mid).sub(c.at).dot(c.along)
  return roomBeside(g.plate ?? 'round', sauceSide(c, BAR_GATES[st.counter], x), !!had?.rice, !!had?.dish, !!had?.drink)
}
const saying = (id: number, nowMs: number) => (GUEST_SAYING.get(id)?.until ?? 0) > nowMs

/** a frame on (`dt`, the shop's seconds; `clock`, its clock), in the bar's `frame` */
export function passingFrame(shown: readonly Shown[], guests: readonly GuestView[], seats: readonly Seat[], dt: number, clock: number, frame: THREE.Object3D | null, now: PassingNow) {
  if (TODAY.day !== now.day) { const d = dateOfDay(now.day); TODAY.day = now.day; TODAY.weekday = d.weekday; TODAY.exams = examsNear(d.month + 1, d.date) }
  look += dt
  if (look >= LOOK_EVERY) {
    look = 0
    if (TURN.of !== seats) { TURN.of = seats; TURN.at = roundTheBar(seats) }
    pastimes(shown, clock)
  }
  // (the menu taken out of the drawer at their place, or put back; shut and put back sooner with what they've ordered on its way to them, or as they'd be up off their stool)
  for (const id of MENU_HANDS.keys()) if (findShown(shown, id)?.phase !== 'sit') MENU_HANDS.delete(id)
  for (const s of shown) {
    const h = MENU_HANDS.get(s.id)
    if (!h) continue
    if (h.out > 0) holdTray(s.seat, h.out)
    if (h.has && (now.coming(s.seat) || DRINK_DUE.has(s.id))) HANDS_DUE.add(s.id)
  }
  menusInHand((seat) => { for (const s of shown) if (s.seat === seat && s.phase === 'sit') return !!MENU_HANDS.get(s.id)?.has; return false })
  // ---- the homework
  const nowMs = performance.now()
  for (const s of shown) {
    let h = HOMEWORK.get(s.id)
    if (!h) {
      if (s.phase !== 'sit' || !bringsHomework(kindOf(s.id).kind, s.id, TODAY.weekday)) continue
      HOMEWORK.set(s.id, (h = newHomework(s.id)))
    }
    if (s.phase === 'leave' || s.phase === 'enter') { h.at = 'in'; WORKS.delete(s.id); continue }
    const g = find(guests, s.id), done = g?.state === 'done', clear = done || now.clear(s.id, s.seat)
    // (off at the toilet or the fridge: left open where it is, but for what's set down there meanwhile)
    const out = WORKS.get(s.id)
    if (out) out.off = !writesHere(h, s.phase === 'sit')
    if (s.phase !== 'sit') { if (!clear && h.at !== 'in') { h.at = 'in'; WORKS.delete(s.id) } continue }
    if (s.sipAt !== undefined || s.soupSipAt !== undefined) continue
    if (g?.state === 'eating') {
      let had = HAD.get(s.id)
      if (!had) HAD.set(s.id, (had = { rice: false, dish: false, drink: false }))
      had.rice ||= RICE_SEATS.has(s.seat)
      had.drink ||= !!s.drink
      // (item 2012: their soup, by the plate's near corner now, in the book's way as a dish is)
      had.dish ||= (KITCHEN.seats.get(s.seat)?.length ?? 0) > 0 || SOUP_SEATS.has(s.seat)
    }
    // (once they've eaten, their plate still there: folded over beside it)
    if (h.at === 'in') h.side = done ? beside(s.id, g, seats[s.seat]) : 0
    const free = !s.wipeAt && s.upFor !== 'leave' && (done ? h.side !== 0 && staysOn(h, clock - doneSince(s.id, g.partner, clock), now.room) : clear && g?.state === 'waiting')
    const was = h.beat, mate = g?.partner === undefined ? undefined : findShown(shown, g.partner), there = mate?.phase === 'sit'
    stepHomework(h, s.id, dt, free, saying(s.id, nowMs) || ASKED.has(s.id), !there)
    if (h.at === 'on' && h.beat === 'ask' && was !== 'ask' && there && !saying(s.id, nowMs) && !saying(mate!.id, nowMs)) {
      const list = HOMEWORK_ASKS[now.lang], line = list[Math.floor(unit2(s.id * 13 + h.n, 1965) * list.length) % list.length]
      now.say(s.id, line.a)
      ASKED.set(s.id, { line, step: 0, at: nowMs + echoAfter(line.a, guestPace(s.id), guestBreath(s.id)) + 200, by: mate!.id })
    }
    if (h.at === 'in') { WORKS.delete(s.id); continue }
    const seat = seats[s.seat], w = WORKS.get(s.id) ?? { h, mid: new THREE.Vector3(), along: new THREE.Vector3(), lay: new THREE.Vector3(), s: 1, mate: 0, held: false }
    if (!frame || !seat) continue
    WORKS.set(s.id, w)
    w.h = h
    w.s = frame.matrixWorld.elements[5]
    frame.localToWorld(w.mid.copy(seat.mid).setY(GRILL_BAR_TOP + ON_PAPER))
    w.along.copy(seat.along).transformDirection(frame.matrixWorld).multiplyScalar(w.s)
    w.lay.copy(seat.lay).transformDirection(frame.matrixWorld).multiplyScalar(w.s)
    w.mate = mate && seats[mate.seat] ? Math.sign(TO_MATE.copy(seats[mate.seat].mid).sub(seat.mid).dot(seat.along)) : 0
  }
  answers(shown, nowMs, now)
  for (const id of HOMEWORK.keys()) if (!findShown(shown, id)) { HOMEWORK.delete(id); WORKS.delete(id); ASKED.delete(id); HAD.delete(id) }
  for (const id of DONE_AT.keys()) if (!findShown(shown, id)) DONE_AT.delete(id)
  for (const id of MATES.keys()) if (!findShown(shown, id)) MATES.delete(id)
}

/** a question of a pupil's (by their id) being answered: what's said next (0 the answer, 1 what the child says to it), when, who by */
const ASKED = new Map<number, { line: HomeworkAsk; step: 0 | 1; at: number; by: number }>()
function answers(shown: readonly Shown[], nowMs: number, now: PassingNow) {
  for (const [id, q] of ASKED) {
    if (nowMs < q.at) continue
    const text = q.step === 0 ? q.line.b : q.line.c, who = q.step === 0 ? q.by : id, s = findShown(shown, who)
    // (gone off their stool, or saying something else meanwhile: left at that)
    if (!text || s?.phase !== 'sit' || saying(who, nowMs)) { ASKED.delete(id); continue }
    now.say(who, text)
    if (q.step === 1 || !q.line.c) { ASKED.delete(id); continue }
    q.step = 1
    q.at = nowMs + echoAfter(text, guestPace(who), guestBreath(who)) + 200
  }
}

/** each customer's pastime, their spell come round to the next or not */
function pastimes(shown: readonly Shown[], clock: number) {
  const row = ROW, turn = TURN.at
  while (row.length < turn.length) row.push(null)
  row.fill(null)
  for (const s of shown) if (s.phase === 'sit' && s.seat >= 0) row[turn[s.seat]] = WORKS.has(s.id) ? 'homework' : (AT_IT.get(s.id)?.what ?? null)
  for (const s of shown) {
    // (item 1966: sat on the toilet, one who'd had the shop's menu before took it out again, of a drawer that wasn't there)
    if (s.phase !== 'sit') { const away = AT_IT.get(s.id); if (away) leavesMenu(away); continue }
    const mineAt = turn[s.seat] ?? 0, kind = kindOf(s.id).kind, long = spellS(s.id), at = (clock + s.id * 9) / long, spell = Math.floor(at)
    let a = AT_IT.get(s.id)
    if (!a) AT_IT.set(s.id, (a = { first: spell, spell: spell - 1, what: 'look', was: null, next: null, reading: readingOf(kind, s.id, TODAY.exams) }))
    MOMENT.exams = TODAY.exams
    MOMENT.bar = !s.menu && menuToHand(s.seat)
    MOMENT.not = PHONES_AWAY.has(s.id) ? NO_PHONE : undefined
    if (a.spell !== spell) {
      MOMENT.fresh = spell === a.first
      a.was = a.spell === spell - 1 && spell !== a.first ? a.what : null
      a.what = a.next !== null && a.spell === spell - 1 ? a.next : varied(kind, s.id, spell, a.reading, row, mineAt, MOMENT)
      a.next = null
      a.spell = spell
      row[mineAt] = WORKS.has(s.id) ? 'homework' : a.what
    } else if (a.next === null && (spell + 1 - at) * long < AHEAD) {
      MOMENT.fresh = false
      const mine = row[mineAt]
      row[mineAt] = null
      a.next = varied(kind, s.id, spell + 1, a.reading, row, mineAt, MOMENT)
      row[mineAt] = mine
    }
  }
  for (const id of AT_IT.keys()) if (!findShown(shown, id)) AT_IT.delete(id)
}

/** (item 2037) who each of them came with, kept once the kitchen's let them off its list (that told who): waiting on a grandchild still, they'd nobody any more */
const MATES = new Map<number, number>()
const mateOf = (id: number, g: GuestView | undefined) => {
  if (g?.partner !== undefined) MATES.set(id, g.partner)
  return g ? g.partner : MATES.get(id)
}
/** since when the later of customer `id` and who they came with has been done eating (`clock`: not yet) */
function doneSince(id: number, partner: number | undefined, clock: number) {
  const mine = DONE_AT.get(id) ?? clock
  return partner !== undefined && AT_IT.has(partner) ? Math.max(mine, DONE_AT.get(partner) ?? clock) : mine
}
/** whether customer `id`, done eating, stays on a while yet (`clock`): a pupil with homework left to do, or whoever they came with; not up and off with the book still on the bar */
export function staysForHomework(id: number, clock: number, guests: readonly GuestView[], seats: readonly Seat[], room: boolean): boolean {
  if (!HOMEWORK.size) return false
  const me = find(guests, id), mate = mateOf(id, me), kid = HOMEWORK.has(id) ? id : mate !== undefined && HOMEWORK.has(mate) ? mate : undefined
  if (kid === undefined) return false
  if (!DONE_AT.has(id)) DONE_AT.set(id, clock)
  const h = HOMEWORK.get(kid)!, child = kid === id ? me : find(guests, kid)
  // (the child not done yet: waited for; no room for it beside their plate: not worth staying for)
  return h.at !== 'in' || ((!DONE_AT.has(kid) || (child?.seat !== undefined && beside(kid, child, seats[child.seat]) !== 0)) && staysOn(h, clock - doneSince(id, mate, clock), room))
}
/** whether customer `id`'s homework is on the bar before them: put away before they're up and off */
export const atHomework = (id: number) => WORKS.has(id)
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __homework: HOMEWORK, __works: WORKS, __atIt: AT_IT })
