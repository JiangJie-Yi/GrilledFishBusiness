/**
 * The kitchen's order printer and its rail (item 1539, the owner's 「接單的時候也得有鈴聲、互動」). An order taken was the kitchen's at once and
 * nothing was heard of it: the customer at the bar said it and was answered, the one at the till too, and the kitchen took it silently as they
 * came in at the door. Now every order sent to the kitchen prints a ticket on the printer at the second cook's board, its bell going as it
 * starts; one of the kitchen answers the call; the second cook tears it off and clips it on the rail before him, where it hangs, its dishes
 * crossed off as they go out, till the whole order's out (or its customer's gone), and it's taken down.
 *
 * When each is sent (Roasting, GuestBar3D): one sat at the bar as their order's said back to them (the call into the kitchen); a takeaway as
 * the one at the till answers them; one taken on the phone as it's taken. The kitchen had it from the moment it was ordered, as before: the
 * ticket's only what's seen and heard of it, and no one waits longer for their food for it.
 *
 * Pure: the tickets, what prints when (one at a time, each after the one before), whether its bell rings (one order, one bell; a busy
 * moment's orders, one after another on the printer, rung in by the first: never a peal of them), who answers (and not oftener than every
 * ANSWER_GAP_MS), which hang on the rail in which place.
 */

/** how the order came: sat at the bar, a takeaway asked for at the till, one rung in, a delivery app's; (item 2023) a dish on the house for one kept waiting, asked
 * for by the owner (guestbar/calmRun), beside what they ordered: a ticket of its own */
export type TicketKind = 'seat' | 'walk' | 'call' | 'app' | 'treat'
/** a dish's name in each of the page's languages */
export type TicketName = { zh: string; ja: string; en: string }
/** a line on a ticket: a dish (or a set) as it was ordered, and the foods it's made of (Roasting's ids: a set's two, a dish's one), each
 * crossed off as it's set before them */
export type TicketLine = TicketName & { ids: readonly string[] }

export type Ticket = {
  /** its own number (the order it was made in) */
  key: number
  /** whose order (the customer's id) */
  id: number
  kind: TicketKind
  /** the place's number on the bar (1..), 0 for a takeaway */
  seat: number
  /** what's on it, one line a dish, as they were ordered (the same twice, twice) */
  dishes: readonly TicketLine[]
  /** the shop's minute it was ordered */
  minute: number
  /** (ms, the page's clock) when its print begins, and how long it takes; Infinity not sent to the printer yet */
  printAt: number
  printMs: number
  /** whether its bell rang (the first of a busy moment's) */
  bell: boolean
  /** (ms) when it was torn off the printer and clipped on the rail */
  clipAt?: number
  /** which of its lines are out to them (crossed off), and how many */
  done: readonly boolean[]
  out: number
  /** (ms) when its last line was crossed off: taken down OUT_HOLD_MS after */
  outAt?: number
  /** who called it into the kitchen (a sat customer's said back to them by): not the one to answer it */
  caller?: string
  /** (ms) when it was taken down off the rail (its order out, or its customer gone) */
  downAt?: number
  /** (ms) not sent by then, it's sent all the same (a takeaway's customer held at the door: WALK_SEND_MS) */
  sendBy?: number
}

/** a ticket's print: its head (the place, the time), a line a dish, its foot; at a kitchen impact printer's pace, a few lines a second, as heard */
export const PRINT_MS = { head: 520, line: 150, most: 1500 }
export const printMsOf = (dishes: number) => Math.min(PRINT_MS.most, PRINT_MS.head + PRINT_MS.line * dishes)
/** no second bell within this of the last (ms): a busy moment's tickets print on after the first, rung in by its one bell */
export const BELL_GAP_MS = 2500
/** one of the kitchen answers a ticket's call no oftener than this (ms): a rush's orders, one answer for those that came together */
export const ANSWER_GAP_MS = 4000
/** how long a ticket taken down is still seen going (ms), lifted off the rail */
export const DOWN_MS = 450
/** how long a ticket hangs with every line of it crossed off before it's taken down (ms): its last line seen struck through */
export const OUT_HOLD_MS = 2600
/** (ms) from its order's being said back to them to its print: the bell just after the first words of it */
export const CALLED_IN_MS = 350
/** (ms) a takeaway asked for at the till prints as the one at the till answers them; its customer held at the door (staff going by, the
 * corner full and they waiting out in the street), it prints this long after it was asked for all the same, the kitchen at work on it */
export const WALK_SEND_MS = 8000
/** the places on the rail: as many as orders can be in at once (the bar's eight and two takeaways); more than that share its last */
export const RAIL_PLACES = 10

/** a new order's ticket, not sent to the printer yet (`key` its own number) */
export function drafted(list: readonly Ticket[], t: Pick<Ticket, 'id' | 'kind' | 'seat' | 'dishes' | 'minute' | 'sendBy'>, key: number): Ticket[] {
  return [...list, { ...t, key, printAt: Infinity, printMs: printMsOf(t.dishes.length), bell: false, done: t.dishes.map(() => false), out: 0 }]
}

/** till when the printer is busy: the end of the last print sent to it */
export const printerFree = (list: readonly Ticket[]) => list.reduce((m, t) => (Number.isFinite(t.printAt) ? Math.max(m, t.printAt + t.printMs) : m), -Infinity)
/** when its bell last rang */
const lastBell = (list: readonly Ticket[]) => list.reduce((m, t) => (t.bell && Number.isFinite(t.printAt) ? Math.max(m, t.printAt) : m), -Infinity)

/**
 * `id`'s ticket sent to the printer at `at` (ms): printed as soon as the printer's done with what's before it; its bell rung if the printer was
 * idle as it came and none rang within BELL_GAP_MS (else it prints on, unrung). Sent once: again, or with none drafted, nothing changes.
 * `caller`: who called it in (said it back to them), if anyone
 */
export function sent(list: readonly Ticket[], id: number, at: number, caller?: string): Ticket[] {
  const k = list.findIndex((t) => t.id === id && !Number.isFinite(t.printAt) && t.downAt === undefined)
  if (k < 0) return list as Ticket[]
  const free = printerFree(list), printAt = Math.max(at, free)
  const bell = printAt === at && at - lastBell(list) >= BELL_GAP_MS
  return list.map((t, i) => (i === k ? { ...t, printAt, bell, caller } : t))
}

/** whether it's to be sent now though nobody's sent it: not sent yet, its `sendBy` come */
export const dueSend = (t: Ticket, now: number) => !Number.isFinite(t.printAt) && t.downAt === undefined && t.sendBy !== undefined && now >= t.sendBy

/** printed out whole by `now`, hanging off the printer, not torn off yet */
export const hanging = (list: readonly Ticket[], now: number) => list.filter((t) => t.clipAt === undefined && t.downAt === undefined && t.printAt + t.printMs <= now)
/** the next to be torn off and clipped up: the first printed of those hanging (looked for every frame: nothing made) */
export function nextClip(list: readonly Ticket[], now: number): Ticket | undefined {
  let first: Ticket | undefined
  for (let i = 0; i < list.length; i++) {
    const t = list[i]
    if (t.clipAt === undefined && t.downAt === undefined && t.printAt + t.printMs <= now && (!first || t.printAt < first.printAt)) first = t
  }
  return first
}
/** `key`'s torn off and clipped on the rail at `at` */
export const clipped = (list: readonly Ticket[], key: number, at: number): Ticket[] => list.map((t) => (t.key === key && t.clipAt === undefined ? { ...t, clipAt: at } : t))
/** which of a ticket's lines are out, from the foods set before them so far (`ate`, Roasting's ids, in any order): a line once every food
 * of it is among them, each food counted for one line only (the same dish twice: crossed off once for one, twice for two) */
export function doneOf(dishes: readonly TicketLine[], ate: readonly string[]): boolean[] {
  const left = new Map<string, number>()
  for (const id of ate) left.set(id, (left.get(id) ?? 0) + 1)
  return dishes.map((d) => {
    const need = new Map<string, number>()
    for (const id of d.ids) need.set(id, (need.get(id) ?? 0) + 1)
    if (![...need].every(([id, n]) => (left.get(id) ?? 0) >= n)) return false
    for (const [id, n] of need) left.set(id, left.get(id)! - n)
    return true
  })
}
/** `id`'s lines crossed off as what's been set before them says (`ate`), at `at` (ms: its last one's, kept); nothing new, the same list */
export function crossed(list: readonly Ticket[], id: number, ate: readonly string[], at: number): Ticket[] {
  const k = list.findIndex((t) => t.id === id && t.downAt === undefined)
  if (k < 0) return list as Ticket[]
  const done = doneOf(list[k].dishes, ate)
  if (done.every((d, i) => d === list[k].done[i])) return list as Ticket[]
  const out = done.filter(Boolean).length
  return list.map((t, i) => (i === k ? { ...t, done, out, outAt: out >= t.dishes.length ? at : undefined } : t))
}
/** every line of it out */
export const allOut = (t: Ticket) => t.out >= t.dishes.length
/** whether it's to be taken down at `now`: every line of it out OUT_HOLD_MS ago, still up */
export const dueDown = (t: Ticket, now: number) => t.outAt !== undefined && t.downAt === undefined && now - t.outAt >= OUT_HOLD_MS
/** `id`'s taken down at `at`: its order out, or its customer gone (one never sent, let go of at once) */
export function takenDown(list: readonly Ticket[], id: number, at: number): Ticket[] {
  if (!list.some((t) => t.id === id && t.downAt === undefined)) return list as Ticket[]
  return list.flatMap((t) => (t.id !== id || t.downAt !== undefined ? [t] : Number.isFinite(t.printAt) ? [{ ...t, downAt: at }] : []))
}
/** those taken down long enough ago to be gone from sight, let go of */
export function pruned(list: readonly Ticket[], now: number): Ticket[] {
  return list.some((t) => t.downAt !== undefined && now - t.downAt > DOWN_MS) ? list.filter((t) => t.downAt === undefined || now - t.downAt <= DOWN_MS) : list as Ticket[]
}

/** those on the rail, each with its place (0 at the end by the printer): in the order they were clipped up, the ones taken down closed up after */
export function onRail(list: readonly Ticket[]): { t: Ticket; place: number }[] {
  return list.filter((t) => t.clipAt !== undefined && t.downAt === undefined).sort((a, b) => a.clipAt! - b.clipAt!)
    .map((t, i) => ({ t, place: Math.min(i, RAIL_PLACES - 1) }))
}

/** who's in the kitchen just now, to answer a call: the owner, the second cook (`chef`), the third (`sous`); whether they're saying something */
export type Hand = { id: string; role: 'owner' | 'chef' | 'sous'; talking: boolean }
/**
 * Who answers a ticket's call: one of the cooks, not the one who called it (`caller`: who said a sat customer's order back to them) and not
 * one saying something else just now; the owner only with no cook to; `r` (0..1) picks among them. Nobody free, nobody
 */
export function answerer(kitchen: readonly Hand[], caller: string | undefined, r: number): string | undefined {
  const free = kitchen.filter((h) => h.id !== caller && !h.talking)
  const cooks = free.filter((h) => h.role !== 'owner'), pool = cooks.length ? cooks : free
  return pool.length ? pool[Math.min(pool.length - 1, Math.floor(r * pool.length))].id : undefined
}
/** whether a call's answered at `now` (the last answered at `last`): not within ANSWER_GAP_MS of it */
export const answerDue = (last: number, now: number) => now - last >= ANSWER_GAP_MS
