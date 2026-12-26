// (item 1973, the owner's 「統一查看一下有哪些是耗材，但沒被編入列，像是噴燈瓦斯也算，然後再噴的時候也是會扣百分比。」) What's opened of the things the shop uses up (bar.ts's IN_USE: the gas left
// in the torch's can, the sponge at the sink, the roll in the kitchen's printer, the washing-up liquid's and the toilet cleaner's bottles), kept with the game at its save points; and the book of how much of everything went
// each night (game/stock/supplyTable's NightBook), told by the stock itself as it falls (app/core/kitchen's shiftStock, a dish's order), for the supplies' table to say how long there's
// enough for.
import { GAS_CAN, SPONGE_PLATES } from '@/game/stock/consumables'
import { CLEANER_SCRUBS, DISH_SOAP_SQUEEZES } from '@/game/stock/household'
import { printSlip, RECEIPT, ROLL_SLIPS } from '@/game/money/receipts'
import { inTable, newNights, noteUse, readNights, type NightBook } from '@/game/stock/supplyTable'
import { burnGas } from '@/game/kitchen/torchGas'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { businessDay } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { keptText } from '@/ui/kit/saveStore'
import { IN_USE, SUPPLIES } from '@/shops/grill/bar'

/** where it's kept (a key of its own: a game from before it starts with everything opened full) */
export const USE_KEY = 'jgs-consumables-1'
export const USED = keep(import.meta.hot, 'CONSUMABLES_USED', { nights: newNights() as NightBook, read: false })

/** what's kept of it (its text), and back again: a level that isn't a number in its range left full */
export const useText = () => JSON.stringify({ v: 1, can: +IN_USE.can.toFixed(4), sponge: IN_USE.sponge, tickets: IN_USE.tickets, soap: IN_USE.soap, plates: IN_USE.plates, cleaner: IN_USE.cleaner, nights: USED.nights })
export function readUse(text: string | null) {
  if (!text) return
  const d = JSON.parse(text) as Partial<Record<'can' | 'sponge' | 'tickets' | 'soap' | 'plates' | 'cleaner', number>> & { nights?: unknown }
  const at = (v: number | undefined, most: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(most, v)) : or)
  IN_USE.can = at(d.can, 1, 1)
  IN_USE.sponge = at(d.sponge, SPONGE_PLATES, SPONGE_PLATES)
  IN_USE.tickets = at(d.tickets, ROLL_SLIPS, ROLL_SLIPS)
  IN_USE.soap = at(d.soap, DISH_SOAP_SQUEEZES, DISH_SOAP_SQUEEZES)
  IN_USE.plates = at(d.plates, 1000, 0)
  IN_USE.cleaner = at(d.cleaner, CLEANER_SCRUBS, CLEANER_SCRUBS)
  USED.nights = readNights(d.nights)
}
if (!USED.read && typeof localStorage !== 'undefined') {
  USED.read = true
  try { readUse(keptText(USE_KEY)) } catch { /* (storage blocked, or a text that isn't one: everything opened full) */ }
}
keepsInSave(USE_KEY, useText)

const today = () => { const c = getClock(); return businessDay(c.day, Math.floor(c.minute)) }
/** the stock changed by `delta`: what went of it in tonight's book. (The torch's gas goes by the second it burns (burnCan), not as a can's opened) */
export function noteUses(delta: Readonly<Record<string, number>>) {
  let day = NaN
  for (const id in delta) if (delta[id] < 0 && id !== GAS_CAN && inTable(id)) noteUse(USED.nights, Number.isNaN(day) ? (day = today()) : day, id, -delta[id])
}
/** the torch's flame `f` (0 .. 1) burning for `dt` seconds of the shop's: what it takes of the can */
export function burnCan(f: number, dt: number) {
  const was = IN_USE.can
  IN_USE.can = burnGas(was, f, dt)
  if (IN_USE.can !== was) noteUse(USED.nights, today(), GAS_CAN, was - IN_USE.can)
}
/** a ticket printed for the kitchen (kitchen/orderRail): a slip off its printer's roll, the same paper as the till's receipts, a spare roll put in as it runs out; with none left the order's
 * written down by hand, so it's only said that the paper's gone */
export function ticketPaper() {
  const spares = SUPPLIES.has(RECEIPT), r = printSlip(IN_USE.tickets, spares < 0 ? Infinity : spares)
  if (r.changed) SUPPLIES.use(RECEIPT)
  if (!r.printed) SUPPLIES.lacks(RECEIPT)
  IN_USE.tickets = r.roll
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __inUse: IN_USE, __used: USED })
