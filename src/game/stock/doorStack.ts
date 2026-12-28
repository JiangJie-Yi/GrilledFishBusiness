// (item 1999, the owner's 「貨物運送改成送到門口即可，會由掌櫃簽收，如掌櫃不在由老闆，若老闆不在再由倉儲，然後最後是倉儲搬進儲藏室。」) What a van's brought, stood in stacks by the
// front door: the driver puts it down there and no further, has it signed for, and drives off; it's the shop's own to carry in from then on, a stack at a time, and stock only as
// it's put down in the stock room (deliveries' carryIn). Which places there are free, who signs, who carries and which stack next, and how long all of it takes.
//
// Three columns beside the way in, two armfuls high: an order's own on its own, never another firm's on top; the upper one off before the lower. Pure: the stacks are the orders' own
// boxes (Box.door, Order.signed), so they're kept, skipped over and counted with them. Where the places are is guestbar/doorBoxes'.
import { OPEN_AT } from '@/game/world/hours'
import { DOOR_COLUMNS as COLUMNS, DOOR_PLACES as PLACES, skippedTo, type Box, type Order, type Orders, type Signer, type Van } from './deliveries'
import { lotsOf, SETS_OFF } from './vanRun'

/** which column a place is in; how many armfuls up it is (0: on the ground) */
export const columnOf = (place: number) => place % COLUMNS
export const levelOf = (place: number) => Math.floor(place / COLUMNS)
const upon = (place: number) => place - COLUMNS

/** one of them stood there: whose order's, at which place, which of its boxes (the one at its foot first), signed for or not */
export type Stack = { key: string; id: number; van: Van; place: number; boxes: number[]; cold: boolean; signed: boolean }
export const stackKey = (id: number, place: number) => `${id}@${place}`
/** what's by the door just now: every box put down there and not carried in */
export function stacksOf(list: readonly Order[]): Stack[] {
  const out: Stack[] = []
  for (const o of list) o.boxes.forEach((b, k) => {
    if (b.in || b.door === undefined) return
    const s = out.find((x) => x.id === o.id && x.place === b.door)
    if (s) { s.boxes.push(k); s.cold ||= b.kind === 'foam' } else out.push({ key: stackKey(o.id, b.door), id: o.id, van: o.van, place: b.door, boxes: [k], cold: b.kind === 'foam', signed: !!o.signed })
  })
  return out
}
/** the places there for more of order `id`, the ones to fill first first: a column with nothing in it (the furthest from the way in first), its foot and then on that; or on one of its own */
export function freePlaces(list: readonly Order[], id?: number): number[] {
  const at = new Map(stacksOf(list).map((s) => [s.place, s.id])), out: number[] = []
  for (let c = 0; c < COLUMNS; c++) for (let p = c, ok = true; ok && p < PLACES; p += COLUMNS) {
    const whose = at.get(p)
    if (whose === undefined) out.push(p); else ok = whose === id
  }
  return out
}
/** where each armful of an order still on its van goes; null: not room for all of them, its van waits */
export function placesFor(list: readonly Order[], o: Order): number[] | null {
  const free = freePlaces(list, o.id), n = lotsOf(o.boxes).length
  return free.length < n ? null : free.slice(0, n)
}
/** the van to be at the shop just now: the first that's due with its load not signed for yet, one at a time, once there's room by the door for all it brings (null: none is) */
export const calledFor = (list: readonly Order[], now: number): Order | null => {
  const o = list.find((x) => !x.signed)
  return o && now >= o.due - SETS_OFF && placesFor(list, o) ? o : null
}
const withOrder = (orders: Orders, id: number, f: (o: Order) => Order): Orders => ({ ...orders, list: orders.list.map((o) => (o.id === id ? f(o) : o)) })
/** an armful of an order's put down by the door (the boxes `ks` of it, at `place`); as it was if there's no place for it there, or they're not on the van any more */
export function setDown(orders: Orders, id: number, ks: readonly number[], place: number): Orders {
  const o = orders.list.find((x) => x.id === id), under = upon(place)
  if (!o || !ks.length || ks.some((k) => !o.boxes[k] || o.boxes[k].in || o.boxes[k].door !== undefined) || !freePlaces(orders.list, id).includes(place)) return orders
  // (nothing put down on thin air)
  if (under >= 0 && !stacksOf(orders.list).some((s) => s.id === id && s.place === under)) return orders
  return withOrder(orders, id, (x) => ({ ...x, boxes: x.boxes.map((b, k): Box => (ks.includes(k) ? { ...b, door: place } : b)) }))
}
/** every box of it down by the door, or in: its van has nothing more of it */
export const allDown = (o: Order) => o.boxes.every((b) => b.in || b.door !== undefined)
/** signed for by `who`: only once all of it's there, and the once */
export function signFor(orders: Orders, id: number, who: Signer): Orders {
  const o = orders.list.find((x) => x.id === id)
  return !o || o.signed || !allDown(o) ? orders : withOrder(orders, id, (x) => ({ ...x, signed: who }))
}

// ---- the clock set on past the afternoon
/** the button on to the next day has it 16:00 at once, every van been and gone by then: nobody who plays so ever saw one come (item 1999). So the clock set on to between these, the last
 * thing that came that afternoon is still to be seen to: `due`, how long after it its van turns in; `van`, `food`, as many armfuls of it at most: put down, signed for and in the stock room
 * by about 16:35, two off a van ten minutes later; two of the food left by the door by 16:20 */
export const SKIP_SEES = { from: OPEN_AT - 60, to: OPEN_AT - 20, due: 3, van: 1, food: 2 } as const
/**
 * The clock set on to `now` (deliveries' skippedTo): every van due by then has been, its boxes in; but of the last getting ready before the shop opens, one of them is still to be seen: the
 * supplies' van, or else the drinks', turns in only now; with nothing but food come, an armful or two of it is still stood by the door, signed for. All the food's in the stock whichever way
 * (the getting ready goes by it), and so is whatever else the shop couldn't open without (`needed`): only the box itself is carried in then (`had`). One with a van still to come before the
 * doors open has something to see as it is.
 */
export function skippedToDay(orders: Orders, now: number, needed: (id: string) => boolean = () => false): { orders: Orders; goods: Record<string, number>; vans: Van[] } {
  const minute = now % 1440, been = orders.list.filter((o) => o.due <= now)
  const o = been.filter((x) => x.van === 'goods').at(-1) ?? been.filter((x) => x.van === 'drinks').at(-1) ?? been.at(-1)
  if (!o || minute < SKIP_SEES.from || minute > SKIP_SEES.to || orders.list.some((x) => x.due > now && x.due < now - minute + OPEN_AT)) return skippedTo(orders, now)
  const r = skippedTo({ ...orders, list: orders.list.filter((x) => x !== o) }, now), goods = { ...r.goods }
  const counted = (b: Box) => { if (!b.in && !b.had) for (const [id, n] of Object.entries(b.goods)) goods[id] = (goods[id] ?? 0) + n }
  // (one begun on already, its van at the door or some of it down there: left as it is; else an armful of it, what the shop can do without before any other, or two of the food, what isn't kept
  // cold first)
  const food = o.van === 'food', begun = o.boxes.some((b) => b.in || b.door !== undefined), lots = lotsOf(o.boxes)
  const last = (ks: readonly number[]) => ks.some((k) => o.boxes[k].kind === 'foam' || (!food && Object.keys(o.boxes[k].goods).some(needed)))
  lots.sort((a, b) => Number(last(b)) - Number(last(a)) || a.length - b.length)
  const kept = new Map(lots.slice(food ? -SKIP_SEES.food : -SKIP_SEES.van).flatMap((ks, i) => ks.map((k) => [k, i] as const)))
  const boxes = o.boxes.map((b, k): Box => {
    if (b.in || (!begun && !kept.has(k))) { counted(b); return { kind: b.kind, goods: b.goods, in: true } }
    const had = food || b.had || Object.keys(b.goods).some(needed)
    if (had) counted(b)
    return { ...b, ...(had ? { had: true as const } : {}), ...(food && !begun ? { door: kept.get(k)! } : {}) }
  })
  const left: Order = { ...o, boxes, ...(begun || food ? {} : { due: now + SKIP_SEES.due }), ...(food && allDown({ ...o, boxes }) ? { signed: o.signed ?? 'owner' } : {}) }
  return { orders: { ...orders, list: [...r.orders.list, left].sort((a, b) => a.due - b.due || a.id - b.id) }, goods, vans: r.vans }
}

// ---- who sees to it
/** one of the shop's as things stand: in for the day; off for a break; free to leave what they're at (the owner: nothing on his fire that needs him; the manager: nobody paying); `kept` there
 * for as long as the player likes (the owner: the doors shut, the player's hands at his hearth) */
export type Hand = { in: boolean; rest?: boolean; free: boolean; kept?: boolean }
export type Hands = { manager: Hand; owner: Hand; stock: Hand; part?: Hand }
export type Asked = 'manager' | 'owner' | 'stock'
/** ... and who carries: the manager doesn't (off her chair with somebody come to pay there'd be nobody at the till; the driver's own way in is there for it). (Item 2029, the owner's
 * 「工讀生多半是打雜(打掃、洗碗、搬貨)」) A part-timer does, and never signs */
export type Porter = 'owner' | 'stock' | 'part'
const about = (h: Hand) => h.in && !h.rest
/** how long the driver waits (s) for the manager with a customer to see to, and for anyone at all */
export const SIGN_WAIT = { manager: 9, all: 14 } as const
/** who signs, the driver having waited so long: the manager, sat at the till; else the owner, if he can leave his fire; else the stock keeper. 'wait': one of them will be free in a
 * moment; null: nobody, he sees to it himself */
export function whoSigns(h: Hands, waited = 0): Asked | 'wait' | null {
  if (about(h.manager) && h.manager.free) return 'manager'
  if (about(h.manager) && waited < SIGN_WAIT.manager) return 'wait'
  if (about(h.owner) && h.owner.free) return 'owner'
  if (about(h.stock) && h.stock.free) return 'stock'
  return waited < SIGN_WAIT.all && (about(h.manager) || about(h.owner) || about(h.stock)) ? 'wait' : null
}
/** with the doors not open yet and as many stacks as this left, the owner carries along with the stock keeper */
export const TOGETHER = 2
/** who carries them in just now (`left` stacks signed for and spoken for by nobody, `going` in somebody's arms or about to be), two of them at the most: the stock keeper, with a part-timer
 * whose hands are free, the doors open or not (item 2029); with none in, the part-timer; the owner while there's neither, or with the one there is before the doors open (the last one
 * too, that one in there with the one before it, or at something else of his: he doesn't walk in past it with his hands empty). None: they stay where they are till somebody can */
export function whoCarries(h: Hands, left: number, open: boolean, going = 0): Porter[] {
  if (left <= 0) return []
  const owner = about(h.owner) && h.owner.free, stock = about(h.stock), part = !!h.part && about(h.part), first: Porter | null = stock ? 'stock' : part ? 'part' : owner ? 'owner' : null
  if (!first) return []
  const second: Porter | null = stock && part && h.part!.free ? 'part' : first !== 'owner' && owner && !open ? 'owner' : null
  return second && (left + going >= TOGETHER || !h[first]!.free) ? [first, second] : [first]
}
/** a van come: whether it's put down by the door (there's someone in to carry it from there: before the doors open, the owner with something else in hand just now comes to it as he's done), or
 * its driver takes it all the way in himself as before (the manager to sign, or nobody; or the owner's kept at his hearth, what's in the player's hands or on the fire theirs to see to) */
export const toTheDoor = (h: Hands, open: boolean) => about(h.stock) || (!!h.part && about(h.part)) || (about(h.owner) && (h.owner.free || (!open && !h.owner.kept)))

/** (the shop's minutes) how long they've stood there with nobody in to carry them but the owner before what's waiting for him waits for the one stack; and how long he's at it again between that
 * one and the next */
export const LEFT_LONG = 45, BETWEEN = 15
/** the owner's hearth just now: what's on the fire, what's on his board to go on it next (the doors open), the player's hands at it (the doors shut); how long the stacks have been left out there,
 * and since he last carried one in */
export type AtHearth = { open: boolean; onFire: number; onBoard: number; hands: boolean; left: number; since: number }
/** something's waiting for him there: with one stack in, he's back to it before the next */
export const hearthWaits = (h: AtHearth) => h.onFire > 0 || (h.open ? h.onBoard > 0 : h.hands)
/** left out there too long: the next one's to be carried in whatever's on his board */
export const leftLong = (h: AtHearth) => h.left >= LEFT_LONG && h.since >= BETWEEN
/** whether he can leave it to carry one in: nothing on the fire, and nothing waiting to go on it, or they've been left too long */
export const mayCarry = (h: AtHearth) => h.onFire === 0 && (!hearthWaits(h) || leftLong(h))
/** ... and, that long left with the doors open, nothing more's put on his fire till it's bare and he's been (as for the stone lantern: an open evening's never bare else) */
export const clearsFire = (h: AtHearth) => h.open && leftLong(h)

const FIRST: Readonly<Record<Van, number>> = { food: 0, drinks: 1, goods: 2 }
/** the next to be carried in: signed for, nothing on top of it, nobody at that column just now; what's kept cold first, the food before the rest, those there longest. `held`: those somebody's
 * on their way to, or has (their keys); `up`: of those, the ones off the pile already, in their arms */
export function nextStack(list: readonly Order[], held: ReadonlySet<string>, up: ReadonlySet<string> = held): Stack | null {
  const there = stacksOf(list).filter((s) => !up.has(s.key))
  return there.filter((s) => s.signed && !held.has(s.key) && !there.some((x) => x !== s && columnOf(x.place) === columnOf(s.place) && (x.place > s.place || held.has(x.key))))
    .sort((a, b) => Number(b.cold) - Number(a.cold) || FIRST[a.van] - FIRST[b.van] || a.id - b.id || a.place - b.place)[0] ?? null
}

// ---- how long it takes (seconds at the ordinary speed: the shop's minutes)
/** a van stood to its doors open; an armful put down by the door and back for the next; signed for; shut up and away; an armful from the door into the stock room, and back for the next;
 * between one's put down in there and the next's, two of them at it (the aisle to it holds one at a time) (as they were, measured in the browser) */
export const TAKES_S = { stop: 4, down: 7, sign: 5, away: 9, in: 9, back: 6, apart: 11 } as const
/** when the last of it's in the stock room: the vans as they're due (one at a time at the shop), so many armfuls each; those who carry, from when on */
export function allInBy(vans: readonly { due: number; lots: number }[], from: readonly number[]): number {
  const hands = [...from], ready: number[] = []
  let clear = -Infinity
  for (const v of [...vans].sort((a, b) => a.due - b.due)) {
    const at = Math.max(v.due, clear) + TAKES_S.stop + v.lots * TAKES_S.down + TAKES_S.sign
    for (let i = 0; i < v.lots; i++) ready.push(at)
    clear = at + TAKES_S.away
  }
  let last = -Infinity
  for (const at of ready) {
    const k = hands.reduce((b, t, i) => (Math.max(t, at) < Math.max(hands[b], at) ? i : b), 0)
    last = Math.max(Math.max(hands[k], at) + TAKES_S.in, last + TAKES_S.apart)
    hands[k] = last + TAKES_S.back
  }
  return last
}
