// (item 1977) what's been ordered coming into the stock, and how fast each good goes, for the next order (shops/grill/stock/onOrder)
import { useEffect, useRef } from 'react'
import { money } from '@/data/currency'
import { deliverySays } from '@/data/deliveryText'
import { DISHES } from '@/data/menu'
import { asBought, needOf } from '@/game/money/economy'
import { SHOP } from '@/game/world/shopState'
import { dueSaid, goneBy, goodsSaid, lookOver, ON_ORDER } from '@/shops/grill/stock/onOrder'
import { paused } from '@/scene/kit/speed'
import { boxesSound } from '@/ui/kit/uiSound'
import { minutesNow } from '@/ui/kit/clockStore'
import type { ChatCore } from '@/app/core/chat'
import type { KitchenCore } from '@/app/core/kitchen'
import type { MoneyCore } from '@/app/core/money'

/** the pace looked at again every so many of the shop's open minutes */
const PACE_EVERY = 30

export function useSupply(chatCore: ChatCore, moneyCore: MoneyCore, kitchenCore: KitchenCore) {
  const { lang, talk } = chatCore
  const { book, menuBy } = moneyCore
  const { active, shiftStockRef, stockRef } = kitchenCore
  const now = useRef({ lang, talk, menu: menuBy[DISHES[active].id] ?? [] })
  now.current = { lang, talk, menu: menuBy[DISHES[active].id] ?? [] }
  useEffect(() => {
    ON_ORDER.stockIn = (goods) => { shiftStockRef.current(goods); boxesSound() }
    ON_ORDER.have = (id) => stockRef.current[id] ?? 0
    ON_ORDER.came = (van, goods) => { const { lang, talk } = now.current; talk('stock', deliverySays(lang).came(van, goodsSaid(goods, lang, 6))) }
    ON_ORDER.signed = (van, n, who) => { const { lang, talk } = now.current; talk('stock', deliverySays(lang).signed(van, n, who)) }
    return () => { ON_ORDER.stockIn = () => {}; ON_ORDER.have = () => Infinity; ON_ORDER.came = () => {}; ON_ORDER.signed = () => {} }
  }, [shiftStockRef, stockRef])
  // (and what's ordered paid for: as it's bought, or as whoever rang it in hangs up)
  const books = useRef(book)
  books.current = book
  useEffect(() => {
    ON_ORDER.pay = (cost, fuel) => { if (cost > fuel) books.current('bought', cost - fuel); if (fuel > 0) books.current('fuel', fuel) }
    ON_ORDER.rung = (by, goods, cost, due, rang) => { const { lang, talk } = now.current; talk('stock', deliverySays(lang)[rang ? 'rung' : 'sent'](by, goodsSaid(goods, lang, 3), money(cost), dueSaid(due, lang))) }
    return () => { ON_ORDER.pay = () => {}; ON_ORDER.rung = () => {} }
  }, [])
  // (what's gone since the last look, a second ago; those thrown out aren't used (chef's tossFood puts them down in `tossed`))
  const seen = useRef<Record<string, number> | null>(null), used = useRef<Record<string, number>>({}), from = useRef(minutesNow())
  useEffect(() => {
    const id = window.setInterval(() => {
      if (paused()) return
      lookOver()
      const stock = stockRef.current, last = seen.current
      seen.current = stock
      if (last && last !== stock) for (const k in last) {
        const d = last[k] - (stock[k] ?? 0) - (ON_ORDER.tossed[k] ?? 0)
        if (d > 0) used.current[k] = (used.current[k] ?? 0) + d
      }
      ON_ORDER.tossed = {}
      const at = minutesNow(), gone = at - from.current
      if (!SHOP.open || gone < 0 || gone > 3 * PACE_EVERY) { from.current = at; used.current = {}; return }
      if (gone < PACE_EVERY) return
      // (what's on the menu and was there to go, and didn't: nought. What was out isn't: nobody could have it)
      const went = { ...used.current }
      for (const e of now.current.menu) for (const k in asBought(needOf(e))) if (!(k in went) && (stock[k] ?? 0) > 0) went[k] = 0
      goneBy(went, gone / 60)
      from.current = at
      used.current = {}
    }, 1000)
    return () => window.clearInterval(id)
  }, [stockRef])
}
