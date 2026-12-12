// The kitchen's tickets (item 1539, the owner's 「接單的時候也得有鈴聲、互動」): each order sent to the kitchen's printer, printed, hung on the
// rail, its dishes crossed off as they go out, taken down. The shop puts them on and marks them (Roasting, GuestBar3D: game/kitchen/
// orderTickets' steps); the printer and its rail draw them, ring and print them in (shops/grill/kitchen/orderRail); the list shows them
// (ui/panels/KitchenTickets), opened by a click on the printer or a ticket. Kept here and not in the page's state, as the phone's are
// (phoneStore): the shop changes it as it goes, and only those draw it.
import { useSyncExternalStore } from 'react'
import { keep } from '@/game/system/hotKeep'
import { clipped, crossed, DOWN_MS, drafted, dueDown, dueSend, pruned, sent, takenDown, type Ticket, type TicketKind, type TicketLine } from '@/game/kitchen/orderTickets'

const S = keep(import.meta.hot, 'TICKET_STORE', { list: [] as readonly Ticket[], seq: 0, ver: 0, open: false, focus: -1, subs: new Set<() => void>() })
const changed = () => { S.ver++; S.subs.forEach((f) => f()) }
const sub = (f: () => void) => { S.subs.add(f); return () => { S.subs.delete(f) } }
const set = (next: readonly Ticket[]) => { if (next !== S.list) { S.list = next; changed() } }
export const ticketList = () => S.list
/** a number that changes whenever the list does (the rail redraws its tickets' pictures on it) */
export const ticketVer = () => S.ver
export const ticketsOpen = () => S.open
/** the ticket the list was opened at (its key), or -1 */
export const ticketFocus = () => S.focus
export const useTickets = () => useSyncExternalStore(sub, ticketList)
export const useTicketsOpen = () => useSyncExternalStore(sub, ticketsOpen)
export const useTicketFocus = () => useSyncExternalStore(sub, ticketFocus)
/** the list opened (at one of them) or shut */
export function openTickets(on: boolean, focus = -1) { if (S.open !== on || (on && S.focus !== focus)) { S.open = on; S.focus = on ? focus : -1; changed() } }
/** a customer's order, its ticket made ready to go to the printer (not printed yet: ticketSend; `sendBy` (ms, the page's clock), sent then
 * all the same if it hasn't been) */
export function ticketDraft(id: number, kind: TicketKind, seat: number, dishes: readonly TicketLine[], minute: number, sendBy?: number) {
  if (!dishes.length) return
  set(drafted(S.list, { id, kind, seat, dishes, minute, sendBy }, ++S.seq))
}
/** `id`'s ticket sent to the printer (ms from now: `after`), called in by `caller` if anyone; the printer rings and prints it in its turn */
export function ticketSend(id: number, after = 0, caller?: string) { set(sent(S.list, id, performance.now() + Math.max(0, after), caller)) }
/** made and sent at once (a takeaway asked for at the till, one rung in) */
export function ticketIn(id: number, kind: TicketKind, seat: number, dishes: readonly TicketLine[], minute: number, after = 0) {
  ticketDraft(id, kind, seat, dishes, minute)
  ticketSend(id, after)
}
/** torn off the printer and clipped on the rail */
export function ticketClipped(key: number) { set(clipped(S.list, key, performance.now())) }
/** what's been set before `id` so far: their lines crossed off */
export function ticketCross(id: number, ate: readonly string[]) { set(crossed(S.list, id, ate, performance.now())) }
/** `id`'s taken down (all out, or they're gone) */
export function ticketDown(id: number) { set(takenDown(S.list, id, performance.now())) }
/** those of `kinds` whose customer's no longer among `ids` (gone from the shop, or done with) taken down */
export function ticketKeep(kinds: readonly TicketKind[], ids: ReadonlySet<number>) {
  const now = performance.now()
  let next = S.list
  for (const t of S.list) if (t.downAt === undefined && kinds.includes(t.kind) && !ids.has(t.id)) next = takenDown(next, t.id, now)
  set(next)
}
/** those overdue sent, those all out long enough taken down, and those taken down a while ago let go of (looked at every frame: nothing
 * changed, nothing made) */
export function ticketTick(now: number) {
  let due = false, late = false, gone = false
  for (let i = 0; i < S.list.length; i++) {
    const t = S.list[i]
    if (dueDown(t, now)) due = true
    else if (dueSend(t, now)) late = true
    else if (t.downAt !== undefined && now - t.downAt > DOWN_MS) gone = true
  }
  if (!due && !late && !gone) return
  let next = S.list
  for (const t of S.list) {
    if (dueDown(t, now)) next = takenDown(next, t.id, now)
    else if (dueSend(t, now)) next = sent(next, t.id, now)
  }
  set(pruned(next, now))
}

/** a new day's business (or the shop shut): none */
export function ticketsClear() { if (S.list.length) { S.list = []; changed() } }
