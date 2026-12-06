// (item 1140: out of App.tsx) the day's prep, the stock's shift and the supplies
import { DISHES } from '@/data/menu'
import { useRef, useState, useEffect } from 'react'
import { SUPPLIES } from '@/shops/grill/bar'
import { CHARCOAL, crateRefill, dabFrom, supplyName, seasonId } from '@/game/stock/supplies'
import { tl } from '@/data/i18n'
import type { Seasoning } from '@/data/recipes'
import type { ShopCore } from '@/app/core/shop'
import type { KitchenCore } from '@/app/core/kitchen'
import type { StaffPart } from './staff'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'

export function usePrep(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, staffPart: StaffPart) {
  const { lang, say } = chatCore
  const { cash, menuBy } = moneyCore
  const { ai, hired, staffOf } = shopCore
  const { active, shiftStock, shiftStockRef, stock, stockRef } = kitchenCore
  const { payOf } = staffPart
  // running costs: the chef's wages while the AI chef is working
  // (the day's shift, each one's hourly wage: paid as they're clocked in (item 336))
  const shiftNow = staffOf(DISHES[active].id).map((w) => ({ id: w.id, wage: payOf(DISHES[active].id, w) }))
  const aiRef = useRef({ ai, crew: shiftNow, shop: DISHES[active].id })
  aiRef.current = { ai, crew: shiftNow, shop: DISHES[active].id }
  // (item 1117: who comes in before the shop opens: the shift coming (as it's shut), and the shop's own server and cook where none's hired of
  // them (Scene's HOUSE_SERVER, Roasting's HOUSE_CHEF); item 1237: the floor's servers first of them (game/staff/commute's arrivalsOf), the
  // bar to wipe all along and its papers to lay before the doors open)
  const [prepIds, prepFirst] = (() => {
    const ws = staffOf(DISHES[active].id), ids = ws.map((w) => w.id), first = new Set(ws.filter((w) => w.role === 'server').map((w) => w.id))
    if (!first.size) { ids.push('house-server'); first.add('house-server') }
    if (!ws.some((w) => w.role === 'chef')) ids.push('house-chef')
    return [ids, first] as const
  })()
  const prepIdsRef = useRef(prepIds)
  prepIdsRef.current = prepIds
  const prepFirstRef = useRef(prepFirst)
  prepFirstRef.current = prepFirst
  /** (item 1117) the day's getting ready under way (its staff coming in, the shop not open yet); the calendar day the shop last opened on; who's
   * said good morning as they came in */
  const [prep, setPrep] = useState(false)
  const prepRef = useRef(false)
  const prepSaid = useRef(new Set<string>())
  stockRef.current = stock
  shiftStockRef.current = shiftStock
  // (dev: the stock looked at and changed from the console, for checking what runs out)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __stockNow: () => stockRef.current, __shiftStock: (d: Record<string, number>) => shiftStockRef.current(d) })
  const supplyLang = useRef(lang)
  supplyLang.current = lang
  // (the kitchen asks for its supplies here: the sack's charcoal, the crate filled from it, a seasoning's dab; a word, now and then, when one's out)
  const outSaid = useRef<Record<string, number>>({})
  useEffect(() => {
    const out = (id: string, text: string) => {
      const now = performance.now()
      if (now - (outSaid.current[id] ?? -1e9) < 8000) return
      outSaid.current[id] = now
      say(text)
    }
    SUPPLIES.coal = () => stockRef.current[CHARCOAL] ?? 0
    SUPPLIES.has = (id: string) => stockRef.current[id] ?? 0
    SUPPLIES.take = (id: string, n: number) => {
      if ((stockRef.current[id] ?? 0) < n) return false
      shiftStockRef.current({ [id]: -n })
      return true
    }
    SUPPLIES.refillCrate = (cap: number) => {
      const r = crateRefill(stockRef.current[CHARCOAL] ?? 0, cap)
      if (r.crate) shiftStockRef.current({ [CHARCOAL]: -r.crate })
      else out(CHARCOAL, tl(supplyLang.current, '炭箱空了，麻袋裡也沒有木炭：到庫存的耗材訂木炭', '炭箱が空、袋にも炭がない。在庫の消耗品から注文を', 'The crate’s empty and so is the sack: order charcoal from the stock’s supplies'))
      return r.crate
    }
    SUPPLIES.dab = (k: string) => {
      if (!dabFrom(stockRef.current, k as Seasoning)) {
        const name = supplyName(seasonId(k as Seasoning), supplyLang.current) ?? k
        out(k, tl(supplyLang.current, `${name}用完了：到庫存補貨`, `${name}が切れた。在庫から補充を`, `Out of ${name}: restock it from the stock`))
        return false
      }
      shiftStockRef.current({ [seasonId(k as Seasoning)]: -1 })
      return true
    }
    return () => { SUPPLIES.coal = () => Infinity; SUPPLIES.refillCrate = (cap: number) => cap; SUPPLIES.dab = () => true; SUPPLIES.has = () => -1; SUPPLIES.take = () => true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stockRef, shiftStockRef])
  // the stock keeper (倉儲) at each shop goes round now and then and orders in whatever its menu is running low on:
  // a quicker one checks more often, a tired one less often, a skilled one gets a better price
  const restockRef = useRef({ cash, menuBy, hired, active, lang })
  restockRef.current = { cash, menuBy, hired, active, lang }
  const lastRound = useRef<Record<string, number>>({})
  /** each shop's stock as the stock keeper left it at their last round (item 343): what's gone since is what's being used */
  const roundLeft = useRef<Record<string, Record<string, number>>>({})
  return { aiRef, lastRound, prep, prepIdsRef, prepFirstRef, prepRef, prepSaid, restockRef, roundLeft, setPrep }
}
export type PrepPart = ReturnType<typeof usePrep>
