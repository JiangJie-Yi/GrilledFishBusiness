// (item 1516, the owner's 「老闆說的話要能對的上」) what the owner says over his order book, the shop shut: what's in stock as it is
import { BOOK_LINES, bossLineFits, charcoalLine, fishCountLine, riceLine, type BossNow } from '@/data/bossLines'
import { DISHES } from '@/data/menu'
import { PORTIONS_KG, RICE_STOCK } from '@/game/kitchen/riceKinds'
import { CHARCOAL, SACK_STICKS } from '@/game/stock/supplies'

/** the fish he counts by the tail, whole, one a portion (not the salmon, yellowtail or black cod, cut into pieces) */
export const COUNTED_FISH: readonly string[] = ['Aji', 'Iwashi', 'Shishamo', 'Saury', 'Mackerel', 'ExtraFish', 'Nodoguro']
const FISH = DISHES.flatMap((d) => d.items).filter((i) => COUNTED_FISH.includes(i.id))

/** what he says over his order book, `r` in 0..1: one of his book's lines that fits things as they are (`now`), or a count of what's in
 * stock (`stock`, by the portion, the charcoal by the stick): the charcoal, the rice (item 1656), and a fish, one on tonight's menu (`onMenu`, its foods' ids) or,
 * none there, one he has any of; no fish counted with none on the menu and none in; not what he said last (`not`, its Chinese) if there's
 * another to say */
export function bookSay(r: number, now: BossNow, stock: Readonly<Record<string, number>>, onMenu: readonly (string | undefined)[], not?: string) {
  const said = BOOK_LINES.filter((l) => bossLineFits(l, now)) as ReturnType<typeof charcoalLine>[]
  said.push(charcoalLine(stock[CHARCOAL] ?? 0, SACK_STICKS))
  // (item 1656: the rice by the kilo, as the bin has it)
  said.push(riceLine((stock[RICE_STOCK] ?? 0) / PORTIONS_KG))
  const menuFish = FISH.filter((f) => onMenu.includes(f.id))
  const pool = menuFish.length ? menuFish : FISH.filter((f) => (stock[f.id] ?? 0) > 0)
  if (pool.length) {
    const f = pool[Math.floor(((r * 7919) % 1) * pool.length) % pool.length]
    said.push(fishCountLine({ zh: f.name, ja: f.ja ?? f.name, en: f.en ?? f.name }, stock[f.id] ?? 0))
  }
  const from = not && said.length > 1 ? said.filter((l) => l.zh !== not) : said
  return from[Math.floor(r * from.length) % from.length]
}
