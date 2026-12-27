// (item 1140: out of App.tsx) the menu board, the guide and the pop-ups as the page hands them on
import { useSteady, useAlike } from '@/scene/kit/steadyProps'
import type { Restock } from '@/ui/panels/Menu'
import { useMemo, useCallback } from 'react'
import { costOf, hasFood } from '@/game/money/economy'
import { withComing } from '@/game/stock/deliveries'
import { useOrders } from '@/shops/grill/stock/onOrder'
import { ALL_ITEMS } from '@/app/dishes'
import { menuMix } from '@/game/kitchen/menuMix'
import { MENU_MIN } from '@/data/recipes'
import { setClock, getClock } from '@/ui/kit/clockStore'
import { OPEN_AT } from '@/game/world/hours'
import type { AfterId } from '@/game/staff/afterWork'
import type { ChefPart } from './chef'
import type { KitchenCore } from '@/app/core/kitchen'
import type { PanelsPart } from './panels'
import { type StagePart, researchDish } from './stage'
import type { MoneyCore } from '@/app/core/money'
import type { GuidePart } from './guide'
import type { ShopCore } from '@/app/core/shop'
import type { StaffPart } from './staff'

export function useBoard(moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, panelsPart: PanelsPart, guidePart: GuidePart, staffPart: StaffPart, chefPart: ChefPart, stagePart: StagePart) {
  const { entriesOf, ledger, menuBy } = moneyCore
  const { ai, hiredOf } = shopCore
  const { changeQty, dish, stock } = kitchenCore
  const { hand, setFridgeOpen } = panelsPart
  const { guide, guideHours } = guidePart
  const { afterWith, praise, setStaffPop, staffPop, treat, urge } = staffPart
  const { buyIn, cooksNow, putAllBack, restock } = chefPart
  const { menuDish } = stagePart
  // (item 804: what the menu board, the first day's guide and the staff's pop-up are handed, held steady from one drawing of the page to the
  // next: the callbacks (called on events) each one function calling the latest one (useSteady); what's made afresh each time kept while it's
  // alike)
  const menuEv = useSteady({ onBuy: (id: string, n: number) => buyIn(dish, id, n), onRestock: (how: Restock) => restock(dish, how), onClose: () => setFridgeOpen(false),
    onAdd: (id: string) => changeQty(id, 1), onRemove: (id: string) => changeQty(id, -1), onClear: putAllBack })
  // (the board's foods: worked out from the shop and its menu (entriesOf), nothing else)
  const menuBoard = useMemo(() => (hand ? researchDish(dish) : menuDish(dish)), [hand, dish, menuBy])
  const menuLayout = useMemo(() => (hand ? undefined : { tags: researchDish(dish).bases.length + researchDish(dish).items.length, bases: researchDish(dish).bases.length }),
    [hand, dish])
  const menuCost = useCallback((id: string) => costOf(ALL_ITEMS.get(id) ?? dish.bases.find((b) => b.id === id) ?? { price: 0 }), [dish])
  // (the guide's count of the steps done: worked out only while it's up)
  // (item 1977: what's ordered is ordered: on to the next step while its van comes)
  const onOrder = useOrders()
  const guideShop = useAlike(guide ? { kinds: dish.items.filter((it) => hasFood(dish, withComing(stock, onOrder), it.id)).length, cooks: cooksNow(dish).length,
    // (the menu's step done when the menu can open (item 617): twenty counted and each kind its share)
    menu: ((m) => (m.ok ? m.min : Math.min(m.n, m.min - 1)))(menuMix(entriesOf(dish.id), MENU_MIN[dish.id] ?? 1)),
    menuMin: MENU_MIN[dish.id] ?? 1, open: ai, inHours: guideHours, sold: ledger.revenue > 0 } : null)
  const guideEv = useSteady({ onSkipTime: () => setClock({ ...getClock(), minute: OPEN_AT }) })
  // (the one clicked in the room (staffPop), as the pop-up's buttons are pressed: any of the hired, on today's shift or not (item 1164))
  const popWho = () => (staffPop ? hiredOf(dish.id).find((x) => x.id === staffPop.id) : undefined)
  const popEv = useSteady({
    onPraise: () => { const w = popWho(); if (w) praise(dish.id, w); setStaffPop(null) },
    onUrge: () => { const w = popWho(); if (w) urge(dish.id, w); setStaffPop(null) },
    onTreat: () => { const w = popWho(); if (w) treat(w.id); setStaffPop(null) },
    onAfter: (id: string) => { const w = popWho(); if (w) afterWith(dish.id, w, id as AfterId); setStaffPop(null) },
  })
  return { guideEv, guideShop, menuBoard, menuCost, menuEv, menuLayout, popEv }
}
export type BoardPart = ReturnType<typeof useBoard>
