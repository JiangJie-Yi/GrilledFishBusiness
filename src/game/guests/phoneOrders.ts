// The shop's phone on the counter (item 1403, the owner's 「新增手機，用來接外送訂單+外帶」「收銀員還有任務就是接電話外帶及外送平台的訂單。」): the delivery
// apps' orders and the takeaways rung in come in on it; whoever's at the counter takes them, the kitchen starts on them there and then, and whoever's to
// fetch one comes about when it's ready, not before. Rules kept out of the 3D so they can be tested.
import { phoneDoes, roundAt, type PhoneBeat, type PhoneDoes, type PhoneSpan } from '@/game/people/phoneActs'
import { PACK_MIN, RIDER_SHARE, type OrderBy, type TakeoutOrder } from './takeout'

/** of those to take away, how many ring (through an app: takeout's RIDER_SHARE); the rest walk in */
export const CALL_SHARE = 0.25
export const orderBy = (r: number): OrderBy => (r < RIDER_SHARE ? 'app' : r < RIDER_SHARE + CALL_SHARE ? 'call' : 'walk')

/** how long it rings before whoever it is gives up, and how long before someone sat at the counter takes it (the shop's seconds): a ring or two */
export const RING_S = 30, ANSWER_S = 1.5
/**
 * (item 1965, the owner's 「把每位員工的效益最大化，盡可能不有閒置狀況」 (1902)) an app's order with nobody at the counter (`manned`: anyone there, busy or not): taken by itself once it's rung
 * SELF_S, as those apps can be set to; a call wants somebody's ear. One of the floor's two was walked round to the till, up onto its chair and back for the one touch on the glass, a
 * quarter of an hour of the game's each, five times a night, their plates stood waiting
 */
export const SELF_S = 4
export const takesItself = (by: 'call' | 'app', rung: number, manned: boolean) => by === 'app' && !manned && rung >= SELF_S
/** whether one at the counter goes to it now: it's rung long enough, and they're free */
export const answers = (rung: number, free: boolean) => free && rung >= ANSWER_S

/**
 * Whoever takes it, how it goes (the shop's seconds from as their hand sets out to it). An app's order: the button pressed as the phone lies there, the
 * order looked over, back. A call: the phone taken up to the ear, a word, what they'd like listened to, said back with the time it'll be ready, put down.
 * (Item 1954, the owner's 「增加接電話的動作，可以統一的就盡量統一，以利資源運用。」: the whole round of it, as anyone's at their own phone goes (game/people/phoneActs): taken up before them, who it is
 * looked at, the green button, up to the ear; and at its end down from it, the red button, and laid back. As long in all as it was)
 */
export const TAP = { out: 0.5, press: 0.16, look: 1.15, back: 0.5 } as const
export const CALL = { out: 0.4, grip: 0.12, raise: 0.42, who: 0.42, answer: 0.3, lift: 0.4, hello: 1.15, hear: 1.5, say: 1.95, lower: 0.38, hang: 0.38, lay: 0.4, let: 0.1, back: 0.26 } as const
const TAP_END = TAP.out + TAP.press + TAP.look + TAP.back
const UP_AT = CALL.out + CALL.grip, LIFT_AT = UP_AT + CALL.raise + CALL.who + CALL.answer, EAR = LIFT_AT + CALL.lift, EAR_END = EAR + CALL.hello + CALL.hear + CALL.say
const HUNG_AT = EAR_END + CALL.lower + CALL.hang, LAID_AT = HUNG_AT + CALL.lay, CALL_END = LAID_AT + CALL.let + CALL.back
/** a call: when the green button's pressed (it stops ringing), and when it's laid down again */
export const ANSWERED_AT = UP_AT + CALL.raise + CALL.who + 0.24, DOWN_AT = LAID_AT
export const phoneEnd = (by: 'call' | 'app') => (by === 'app' ? TAP_END : CALL_END)
/** when the order's down (the button pressed; what they'd like heard), the greeting said, and it's said back to them */
export const TAKEN_AT = { app: TAP.out + TAP.press * 0.5, call: EAR + CALL.hello } as const
export const HELLO_AT = EAR + 0.05, BACK_AT = EAR + CALL.hello + CALL.hear
const ease = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** when its ticket's sent in to the kitchen's printer, from the greeting said (s) */
export const SENT_S = CALL.hear + 0.8
/**
 * (item 1954) A call's order keyed in as it's heard, by the hand that isn't at the phone (at the tablet, or the register: whichever they're sat at): out over it as the caller
 * begins, a touch for each dish and one more that sends it in, the kitchen's printer going as that's pressed; back before them by the time it's rung off. `at` which touch it's at
 * (between two, on its way), `n` the one that sends it, `down` on it
 */
export type KeyedNow = { reach: number; at: number; down: number; n: number }
export const newKeyedNow = (): KeyedNow => ({ reach: 0, at: 0, down: 0, n: 1 })
const KEYED = { from: EAR + CALL.hello + 0.45, sent: EAR + CALL.hello + SENT_S, out: 0.42, stay: 0.14, back: 0.45, most: 4 } as const
export function keyedAt(t: number, dishes: number, now: KeyedNow): KeyedNow {
  const n = (now.n = Math.min(KEYED.most, Math.max(1, dishes))), step = (KEYED.sent - KEYED.from) / n
  const x = Math.min(n, Math.max(0, (t - KEYED.from) / step)), i = Math.min(n - 1, Math.floor(x))
  now.at = i + ease(0.15, 0.85, x - i)
  const by = Math.abs(t - KEYED.from - Math.min(n, Math.max(0, Math.round((t - KEYED.from) / step))) * step)
  now.down = 1 - ease(0.02, 0.1, by)
  now.reach = ease(KEYED.from - KEYED.out, KEYED.from - 0.05, t) * (1 - ease(KEYED.sent + KEYED.stay, KEYED.sent + KEYED.stay + KEYED.back, t))
  return now
}
/** where their hand is: how far out to the phone as it lies (`reach`), down on its glass (`press`) and drawn back off it as they read it (`clear`), the phone in it
 * (`held`) and how far up to the ear (`up`) */
export type PhoneNow = { reach: number; press: number; clear: number; held: boolean; up: number; done: boolean }
export const newPhoneNow = (): PhoneNow => ({ reach: 0, press: 0, clear: 0, held: false, up: 0, done: false })
export function phoneAt(by: 'call' | 'app', t: number, now: PhoneNow): PhoneNow {
  const end = phoneEnd(by)
  now.done = t >= end
  now.reach = ease(0, by === 'app' ? TAP.out : CALL.out, t) * (1 - ease(end - (by === 'app' ? TAP.back : CALL.back), end, t))
  now.press = by === 'app' ? ease(TAP.out - 0.08, TAP.out + TAP.press * 0.5, t) * (1 - ease(TAP.out + TAP.press * 0.5, TAP.out + TAP.press + 0.06, t)) : 0
  now.clear = by === 'app' ? ease(TAP.out + TAP.press, TAP.out + TAP.press + 0.28, t) : 0
  now.held = by === 'call' && t >= CALL.out + CALL.grip * 0.5 && t < end - CALL.back - CALL.let * 0.5
  now.up = by === 'call' ? ease(LIFT_AT, EAR, t) * (1 - ease(EAR_END, EAR_END + CALL.lower, t)) : 0
  return now
}
/** the call's beats, everybody's */
const ROUND: readonly (readonly [PhoneBeat, number])[] = [['out', UP_AT + CALL.raise], ['who', CALL.who], ['answer', CALL.answer], ['lift', CALL.lift], ['hello', CALL.hello], ['listen', CALL.hear], ['talk', CALL.say],
  ['lower', CALL.lower], ['hang', CALL.hang], ['away', CALL.lay + CALL.let + CALL.back]]
/** all that's seen of whoever's at the counter taking a call, `t` s from as their hand sets out to it (into `s`, `o`): off the counter and back on it, not out of a pocket; a bow to it as
 * they've said it back */
export function tillCall(t: number, s: PhoneSpan, o: PhoneDoes): PhoneDoes {
  roundAt(ROUND, t, s)
  phoneDoes(s, 1954, o)
  if (s.beat === 'out') {
    o.hand = ease(0, CALL.out, t); o.up = ease(UP_AT, UP_AT + CALL.raise, t); o.at = 0.75 * ease(UP_AT + CALL.raise * 0.3, UP_AT + CALL.raise, t); o.bow = 0.6 * o.hand + 0.4 * o.up; o.lean = 0.6 * o.up; o.lit = 1
  } else if (s.beat === 'away') {
    o.up = 1 - ease(HUNG_AT, LAID_AT, t); o.hand = 1 - ease(LAID_AT + CALL.let, CALL_END, t); o.at = 0.75 * (1 - ease(HUNG_AT, CALL_END - 0.05, t)); o.bow = 0.6 * o.hand; o.lean = 0.6 * o.up; o.lit = 1
  } else if (s.beat === 'talk') o.nod = Math.max(o.nod, 1.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, (s.k - 0.66) / 0.34))))
  return o
}

/** how long one's got ready for the fire (out of the fridge, skewered and seasoned at the board), each more of it longer, and each skewer already waiting its turn
 * before it (the game's minutes, as the kitchen's own evenings went; item 1837: that last at the least, a busy evening's longer: lastOrders' eachMin) */
export const PREP_MIN = 8, MORE_MIN = 5, AHEAD_MIN = 3
/** in how many minutes it's ready, as they're told: the longest of its dishes on the fire as it burns now, got ready for it and packed after, what's waiting for the
 * fire before it (`ahead`, skewers, `each` minutes a skewer) seen to first; to the next five, as one says it */
export function readyIn(cookMin: readonly number[], ahead: number, each = AHEAD_MIN) {
  const grilled = cookMin.filter((m) => m > 0).length
  const m = Math.max(0, ...cookMin) + PACK_MIN + (grilled ? PREP_MIN + (grilled - 1) * Math.max(MORE_MIN, each) : 0) + Math.max(0, ahead) * each
  return Math.max(10, Math.ceil(m / 5) * 5)
}
/**
 * The game's minute whoever's to fetch it comes: one who rang, about when they were told (`told`: a few minutes either way, `r` 0 to 1); a rider sent by the app
 * once the shop's packed it (`ready`), a few minutes' ride off, and by the time told whether it has or not (they wait for it then)
 */
export const CALL_ABOUT = [-2, 4] as const, RIDE = [2, 4] as const
export function fetchedAt(by: 'call' | 'app', told: number, ready: number | undefined, r: number) {
  if (by === 'call') return told + CALL_ABOUT[0] + r * (CALL_ABOUT[1] - CALL_ABOUT[0])
  return Math.min(told, ready ?? told) + RIDE[0] + r * RIDE[1]
}
/** whether whoever an order's for is there by now: one who walked in for it, at once */
export const hasCome = (o: Pick<TakeoutOrder, 'by' | 'told' | 'readyMin' | 'r' | 'came'>, now: number) =>
  !!o.came || !o.by || o.by === 'walk' || o.told === undefined || now >= fetchedAt(o.by, o.told, o.readyMin, o.r ?? 0.5)
/** the latest it's fetched after the time they're told */
export const FETCH_MIN = Math.max(CALL_ABOUT[1], RIDE[0] + RIDE[1])

/** how an order on the phone stands: rung and not taken, being cooked, packed, fetched; let go unanswered, nothing left of what they'd like, or never fetched;
 * (item 1837) turned down or given up as it couldn't be made in time, near closing */
export type PhoneState = 'ringing' | 'cooking' | 'ready' | 'fetched' | 'missed' | 'soldOut' | 'left' | 'late'
/** what's on an order by its name in each language (`side`: a soup with it, not counted among its dishes) */
export type Names = { zh: string; ja: string; en: string; side?: boolean }
export const dishCount = (d: readonly Names[]) => d.reduce((n, x) => (x.side ? n : n + 1), 0)
/** one on the phone's list: whose, how it came, the game's minute it rang (days on), what it's for and comes to, and the minute it was told for */
export type PhoneOrder = { id: number; by: 'call' | 'app'; at: number; state: PhoneState; dishes: readonly Names[]; total: number; told?: number }
/** how many the list keeps */
export const PHONE_KEEPS = 40
/** one more on it, the latest first */
export const rungIn = (list: readonly PhoneOrder[], id: number, by: 'call' | 'app', at: number): PhoneOrder[] =>
  [{ id, by, at, state: 'ringing' as const, dishes: [], total: 0 }, ...list].slice(0, PHONE_KEEPS)
/** one on it changed (the same list if it's as it was) */
export function marked(list: readonly PhoneOrder[], id: number, what: Partial<Omit<PhoneOrder, 'id' | 'by' | 'at'>>): readonly PhoneOrder[] {
  const i = list.findIndex((o) => o.id === id)
  if (i < 0 || (Object.keys(what) as (keyof typeof what)[]).every((k) => list[i][k] === what[k])) return list
  return list.map((o, k) => (k === i ? { ...o, ...what } : o))
}
/** how one stands as its order goes on in the kitchen (`o`: none, it's gone) */
export const stateAs = (was: PhoneState, o: { ready: boolean; handed: boolean; gone: boolean } | undefined): PhoneState =>
  was !== 'cooking' && was !== 'ready' ? was : o?.handed ? 'fetched' : !o || o.gone ? 'left' : o.ready ? 'ready' : 'cooking'
/** the day's: how many of each kind were taken and what they came to, and how many were missed */
export function phoneTally(list: readonly PhoneOrder[]) {
  const n = { app: 0, appTotal: 0, call: 0, callTotal: 0, missed: 0 }
  for (const o of list) {
    if (o.state === 'missed') n.missed++
    if (o.state !== 'cooking' && o.state !== 'ready' && o.state !== 'fetched') continue
    if (o.by === 'app') { n.app++; n.appTotal += o.total } else { n.call++; n.callTotal += o.total }
  }
  return n
}
