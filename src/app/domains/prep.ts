// (item 1140: out of App.tsx) the day's prep, the stock's shift and the supplies
import { DISHES } from '@/data/menu'
import { useRef, useState, useEffect } from 'react'
import { SUPPLIES } from '@/shops/grill/bar'
import { CHARCOAL, crateRefill, dabFrom, supplyName, seasonId } from '@/game/stock/supplies'
import { tl } from '@/data/i18n'
import { stockBudget } from '@/game/money/economy'
import { dutyList, seatCrew, tempPay, type Placed } from '@/game/staff/handover'
import { BREAKS } from '@/game/staff/mealBreak'
import { dutyDay } from '@/game/world/shopState'
import { HOUSE_CHEF, HOUSE_SERVER, type CrewAt, type CrewMember } from '@/shops/grill/roasting/kitchen'
import type { Seasoning } from '@/data/recipes'
import type { ShopCore } from '@/app/core/shop'
import type { KitchenCore } from '@/app/core/kitchen'
import type { StaffPart } from './staff'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'

export function usePrep(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, staffPart: StaffPart) {
  const { lang, say } = chatCore
  const { menuBy, savings } = moneyCore
  const { ai, hired, staffOf } = shopCore
  const { active, shiftStock, shiftStockRef, stock, stockRef } = kitchenCore
  const { payOf } = staffPart
  // running costs: the chef's wages while the AI chef is working
  // (the day's shift, each one's hourly wage: paid as they're clocked in (item 336))
  // (item 1858: and those standing in where nobody's down for the job, a temp's from the fourth day (game/staff/handover's tempPay); paid as they're in, as the rest are)
  const shiftNow = [...staffOf(DISHES[active].id).map((w) => ({ id: w.id, wage: payOf(DISHES[active].id, w) })), ...[HOUSE_CHEF, HOUSE_SERVER].map((w) => ({ id: w.id, wage: tempPay(w.role, dutyDay(ai)) }))]
  const aiRef = useRef({ ai, crew: shiftNow, shop: DISHES[active].id })
  aiRef.current = { ai, crew: shiftNow, shop: DISHES[active].id }
  // (item 1117: who comes in before the shop opens: the shift coming (as it's shut), and the shop's own server and cook where none's hired of
  // them (HOUSE_SERVER, HOUSE_CHEF: handover's dutyList); item 1237: the floor's servers first of them (game/staff/commute's arrivalsOf), the
  // bar to wipe all along and its papers to lay before the doors open)
  const wanted: CrewMember[] = dutyList(staffOf(DISHES[active].id).map((w) => ({ id: w.id, role: w.role, look: w.look })), HOUSE_SERVER, HOUSE_CHEF)
  const wantedRef = useRef(wanted)
  wantedRef.current = wanted
  /** (item 1393, the owner's 「原本一樓的兩位員工會突然消失在從門口走進」) the day's crew as they're drawn, place by place (game/staff/handover):
   * stepped once a second (shopSim's clock) while anyone's in, whoever's off the list today walking out and whoever's new walking in; null with
   * nobody in, the list as it stands. Drawn as the list stood, those in were gone where they stood the moment it changed */
  const [crewDay, setCrewDay] = useState<Placed<CrewMember>[] | null>(null)
  const crewDayRef = useRef(crewDay)
  const crewNow: CrewAt[] = (crewDay ?? seatCrew(wanted)).map(({ m, ...p }) => ({ ...m, ...p }))
  /** (item 1117) the day's getting ready under way (its staff coming in, the shop not open yet); the calendar day the shop last opened on; who's
   * said good morning as they came in */
  const [prep, setPrep] = useState(false)
  const prepRef = useRef(false)
  const prepSaid = useRef(new Set<string>())
  /** (item 1843) those put on the day's list since the getting ready began, or with the shop open (hired, or the rota changed) */
  const prepJoined = useRef(new Set<string>())
  stockRef.current = stock
  shiftStockRef.current = shiftStock
  // (dev: the stock looked at and changed from the console, for checking what runs out; item 1975: the day's crew place by place, and who's out on their break)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __stockNow: () => stockRef.current, __shiftStock: (d: Record<string, number>) => shiftStockRef.current(d), __crewDay: crewDayRef, __breaks: BREAKS })
  const supplyLang = useRef(lang)
  supplyLang.current = lang
  // (the kitchen asks for its supplies here: the sack's charcoal, the crate filled from it, a seasoning's dab; a word, now and then, when one's out)
  const outSaid = useRef<Record<string, number>>({})
  useEffect(() => {
    const out = (id: string, text: string, every = 8000) => {
      const now = performance.now()
      if (now - (outSaid.current[id] ?? -1e9) < every) return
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
    // (item 1973: what's used up and only missed once it's gone (a sheet under the fries, a bin's bag): what there is of it taken, and said now and then that it's run out)
    SUPPLIES.lacks = (id: string) => {
      const name = supplyName(id, supplyLang.current) ?? id
      out(id, tl(supplyLang.current, `${name}用完了：到庫存的耗材訂`, `${name}が切れた。在庫の消耗品から注文を`, `Out of ${name.toLowerCase()}: order more under the stock’s supplies`), 180000)
    }
    SUPPLIES.use = (id: string, n = 1) => {
      const had = Math.min(n, Math.max(0, stockRef.current[id] ?? 0))
      if (had > 0) shiftStockRef.current({ [id]: -had })
      if (had < n) SUPPLIES.lacks(id)
      return had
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
    return () => { SUPPLIES.coal = () => Infinity; SUPPLIES.refillCrate = (cap: number) => cap; SUPPLIES.dab = () => true; SUPPLIES.has = () => -1; SUPPLIES.take = () => true; SUPPLIES.use = (_, n = 1) => n; SUPPLIES.lacks = () => {} }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stockRef, shiftStockRef])
  // the stock keeper (倉儲) at each shop goes round now and then and orders in whatever its menu is running low on:
  // a quicker one checks more often, a tired one less often, a skilled one gets a better price
  // (item 1645: what the stock keeper may spend, past nought on the suppliers' credit (game/money/economy's stockBudget))
  const budget = stockBudget(savings)
  const restockRef = useRef({ budget, menuBy, hired, active, lang })
  restockRef.current = { budget, menuBy, hired, active, lang }
  const lastRound = useRef<Record<string, number>>({})
  /** each shop's stock as the stock keeper left it at their last round (item 343): what's gone since is what's being used */
  const roundLeft = useRef<Record<string, Record<string, number>>>({})
  return { aiRef, crewDayRef, crewNow, lastRound, prep, prepJoined, prepRef, prepSaid, restockRef, roundLeft, setCrewDay, setPrep, wantedRef }
}
export type PrepPart = ReturnType<typeof usePrep>
