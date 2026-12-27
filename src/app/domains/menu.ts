// (item 1140: out of App.tsx) the menu's entries and the day's bills
import { useEffect, useRef } from 'react'
import { DISHES } from '@/data/menu'
import { entryEn } from '@/data/recipes'
import { CROWD } from '@/game/world/shopState'
import { rotaDay } from '@/app/core/rotaDay'
import { CANDIDATES } from '@/game/staff/hiring'
import { worksOn } from '@/game/staff/shifts'
import { crewFull } from '@/game/guests/crowdCap'
import { SHOP_MENU, GUEST_BILLS } from '@/shops/grill/bar'
import type { ShopCore } from '@/app/core/shop'
import type { MoneyCore } from '@/app/core/money'
import type { StockPart } from './stock'
import type { KitchenCore } from '@/app/core/kitchen'

export function useMenuEntries(moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, stockPart: StockPart) {
  const { bills, entryCount, entryCountNow, ledger, ledgerNow, menuBy } = moneyCore
  const { ai, hired } = shopCore
  const { active } = kitchenCore
  const { cashNow } = stockPart
  // (item 1084) what the crowd's cap is worked out from, kept in step (game/world/shopState's CROWD): someone on today in every job, the dishes
  // on the menu
  useEffect(() => {
    const id = DISHES[0]?.id
    if (!id) return
    const day = rotaDay(ai), on = (CANDIDATES[id] ?? []).filter((w) => hired[id]?.[w.id] && worksOn(hired[id][w.id], day))
    CROWD.crewFull = crewFull(on)
    CROWD.menu = menuBy[id]?.length ?? 0
  }, [hired, ai, menuBy])
  const menuByRef = useRef(menuBy)
  menuByRef.current = menuBy
  // (the boards over the way in say what's on the menu as it stands (item 300))
  useEffect(() => {
    SHOP_MENU.dishes = (menuBy.grilledfish ?? []).map((e) => ({ name: e.name, ja: e.ja, price: e.price, id: e.parts[0]?.id, ...entryEn(DISHES[0], e) }))
    SHOP_MENU.v++
  }, [menuBy])
  // (dev: the menus put out, for checking what's ordered off them)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __menuBy: () => menuByRef.current })
  entryCountNow.current = entryCount
  ledgerNow.current = ledger
  // (dev: the books and the cash in hand, for tests/e2e: the takings go up as customers order, the cash only as they pay at the till)
  useEffect(() => { if (import.meta.env.DEV) Object.assign(window, { __books: () => ({ ...ledgerNow.current, cash: cashNow.current }) }) }, [ledgerNow, cashNow])
  // (and told to the till, which rings it up as it is (item 182))
  GUEST_BILLS.of = (guest) => bills.current[DISHES[active].id]?.[guest] ?? null
  return { menuByRef }
}
export type MenuPart = ReturnType<typeof useMenuEntries>
