// (item 1973) How it stands just now with each of the supplies: what's left of the one in use (the gas in the torch's can, the roll in the printer, the jug on the dispenser ...) beside the
// spares in stock, and whether that's enough. The supplies' table draws it (./SupplyTable), the panel's tab counts what's out (./StockPanel).
import { tl, type Lang } from '@/data/i18n'
import type { Stock } from '@/game/money/economy'
import { ROLL, SOAP, SOAP_FULL, TOWEL, TOWEL_FULL } from '@/game/guests/washroom'
import { gasSaid } from '@/game/kitchen/torchGas'
import { RECEIPT, ROLL_SLIPS } from '@/game/money/receipts'
import { TUBE_MOST } from '@/game/service/paperCups'
import { JUG_LITRES, jugLevel, litresShown } from '@/game/service/waterJug'
import { boxesLeft, inBox, MATCH } from '@/game/stock/candleStock'
import { GAS_CAN, SPONGE, SPONGE_PLATES } from '@/game/stock/consumables'
import { CUPS } from '@/game/stock/cupStock'
import { CLEANER_SCRUBS, DISH_SOAP, DISH_SOAP_SQUEEZES, TOILET_CLEANER } from '@/game/stock/household'
import { JUG } from '@/game/stock/jugStock'
import { CHARCOAL } from '@/game/stock/supplies'
import type { SupplyRow } from '@/game/stock/supplyTable'
import { BOX_SHEETS, TISSUE } from '@/game/stock/tissues'
import { GRILL_SEATS, IN_USE, PRINTER, tissuesAt, TOILETS } from '@/shops/grill/bar'
import { CRATE } from '@/shops/grill/decor/Decor'
import { PAPER_CUPS } from '@/shops/grill/decor/paperCupState'
import { WATER_JUG } from '@/shops/grill/decor/waterJugState'

/** `have`: how many there are (the charcoal's with the crate's); `open`: how much is left of the one in use (0 .. 1; null: none's ever opened, each used whole); `says`: that one, in a few words */
export type SupplyNow = { have: number; open: number | null; says: string | null }
const pct = (k: number) => Math.round(Math.max(0, Math.min(1, k)) * 100)
export function supplyNow(id: string, stock: Readonly<Stock>, lang: Lang): SupplyNow {
  const have = Math.max(0, stock[id] ?? 0)
  const open = (k: number, zh: string, ja: string, en: string): SupplyNow => ({ have, open: Math.max(0, Math.min(1, k)), says: tl(lang, zh, ja, en) })
  /** the two washrooms': the emptier of the two, and both said */
  const rooms = (m: number, f: number) => open(Math.min(m, f), `男廁 ${pct(m)}%・女廁 ${pct(f)}%`, `男 ${pct(m)}%・女 ${pct(f)}%`, `Men’s ${pct(m)}%, women’s ${pct(f)}%`)
  switch (id) {
    case CHARCOAL: return { have: have + CRATE.left, open: null, says: tl(lang, `炭箱 ${CRATE.left}・麻袋 ${have}`, `炭箱 ${CRATE.left}・袋 ${have}`, `Crate ${CRATE.left}, sack ${have}`) }
    case GAS_CAN: { const n = gasSaid(IN_USE.can); return open(IN_USE.can, `噴燈裡剩 ${n}%`, `トーチの残り ${n}%`, `${n}% in the torch`) }
    case MATCH: return { have, open: null, says: tl(lang, `這盒 ${inBox(have)}・沒開的 ${boxesLeft(have)} 盒`, `この箱 ${inBox(have)}・未開封 ${boxesLeft(have)}箱`, `${inBox(have)} in the box, ${boxesLeft(have)} unopened`) }
    case TISSUE: {
      let sum = 0
      for (let i = 0; i < GRILL_SEATS.length; i++) sum += tissuesAt(i) / BOX_SHEETS
      const k = sum / Math.max(1, GRILL_SEATS.length)
      return open(k, `座位上平均剩 ${pct(k)}%`, `席の平均残り ${pct(k)}%`, `${pct(k)}% left at the seats`)
    }
    // (the till's roll and the kitchen's: the emptier of the two, and both said)
    case RECEIPT: return open(Math.min(PRINTER.slips, IN_USE.tickets) / ROLL_SLIPS, `收銀 ${PRINTER.slips}・廚房 ${IN_USE.tickets} 張`, `レジ ${PRINTER.slips}・厨房 ${IN_USE.tickets}枚`, `Till ${PRINTER.slips}, kitchen ${IN_USE.tickets}`)
    case DISH_SOAP: { const k = IN_USE.soap / DISH_SOAP_SQUEEZES; return open(k, `水槽邊這瓶剩 ${pct(k)}%`, `シンク脇の残り ${pct(k)}%`, `${pct(k)}% in the one at the sink`) }
    case SPONGE: { const k = IN_USE.sponge / SPONGE_PLATES; return open(k, `水槽這塊剩 ${pct(k)}%`, `シンクの1つ 残り ${pct(k)}%`, `${pct(k)}% left in the one at the sink`) }
    case TOILET_CLEANER: { const k = IN_USE.cleaner / CLEANER_SCRUBS; return open(k, `開的這瓶剩 ${pct(k)}%`, `開けた1本 残り ${pct(k)}%`, `${pct(k)}% in the open one`) }
    case ROLL: return rooms(TOILETS.m.room.paper, TOILETS.f.room.paper)
    case TOWEL: return rooms(TOILETS.m.towels / TOWEL_FULL, TOILETS.f.towels / TOWEL_FULL)
    case SOAP: return rooms(TOILETS.m.soap / SOAP_FULL, TOILETS.f.soap / SOAP_FULL)
    case JUG: { const k = jugLevel(WATER_JUG.jug), l = litresShown(WATER_JUG.jug); return open(k, `機上剩 ${l} / ${JUG_LITRES} 公升`, `本体の残り ${l} / ${JUG_LITRES}L`, `${l} of ${JUG_LITRES} L on it`) }
    case CUPS: { const n = PAPER_CUPS.cups.tube; return open(n / TUBE_MOST, `杯架剩 ${n} 個`, `ホルダーに ${n}個`, `${n} in the holder`) }
    default: return { have, open: null, says: null }
  }
}
/** how it stands: none left at all; run low (under what it's ordered in at, or the one in use the last of them); enough */
export type SupplyState = 'out' | 'low' | 'ok'
export const supplyState = (row: SupplyRow, now: SupplyNow): SupplyState => (now.have <= 0 ? ((now.open ?? 0) > 0 ? 'low' : 'out') : now.have < row.low ? 'low' : 'ok')
