// (item 1140: out of App.tsx) the cash and the stock as they change
import { useState, useRef, useEffect } from 'react'
import { SHOP_PURSE, PANTRY } from '@/shops/grill/bar'
import { budgetNow } from '@/shops/grill/stock/onOrder'
import { type Lot, lotsTotal, settleLots, ageLots } from '@/game/stock/lots'
import { isSupply } from '@/game/stock/supplies'
import { keepsDry } from '@/game/money/economy'
import { getClock } from '@/ui/kit/clockStore'
import { GAME_SPEED } from '@/scene/kit/speed'
import { AGE_PER_GAME_MIN, ageFresh, fresherBy } from '@/game/stock/freshness'
import { FREEZER_TEMP } from '@/shops/grill/decor/Decor'
import type { MoneyCore } from '@/app/core/money'
import type { KitchenCore } from '@/app/core/kitchen'

export function useStock(moneyCore: MoneyCore, kitchenCore: KitchenCore) {
  const { cash, savings, setLedger } = moneyCore
  const { fresh, lots, setLots, stock } = kitchenCore
  /** (a card paid at the till: the cash in hand's gone up by it, drawn again) */
  const [, setPaidTick] = useState(0)
  // (the room's own purchases (a case of drinks from the crates) paid from the same cash, into what's bought)
  const cashNow = useRef(cash)
  cashNow.current = cash
  useEffect(() => {
    SHOP_PURSE.cash = () => cashNow.current
    SHOP_PURSE.spend = (n: number) => setLedger((l) => ({ ...l, bought: l.bought + n }))
  }, [setLedger])
  // (item 1645: and what may be spent on stock, past nought on the suppliers' credit, as the savings change)
  useEffect(() => {
    SHOP_PURSE.budget = () => budgetNow(savings)
  }, [savings])
  const lotsNow = useRef(lots)
  lotsNow.current = lots
  // (dev: a food's lots looked at and set from the console, for checking what's spoiled: as many portions as its stock)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __lotsNow: () => lotsNow.current,
    __setLots: (id: string, l: Lot[]) => { lotsNow.current = { ...lotsNow.current, [id]: l }; setLots((all) => ({ ...all, [id]: l })) } })
  const stockWas = useRef(stock)
  useEffect(() => {
    stockWas.current = stock
    const fresher = PANTRY.fresher ?? {}
    PANTRY.fresher = {}
    // (the stock's count is the truth: more is a new lot, fewer came out of the stalest, and how fresh that was is what the dish is made of;
    // what isn't food doesn't go off: the seasonings, the charcoal)
    setLots((all) => {
      let next: Record<string, Lot[]> | null = null
      for (const k of Object.keys(stock)) {
        if (isSupply(k) || keepsDry(k) || lotsTotal(all[k]) === (stock[k] ?? 0)) continue
        const s = settleLots(all[k], stock[k] ?? 0, getClock().day, fresher[k] ? fresherBy(k, fresher[k]) : 100)
        if (s.used > 0) PANTRY.used[k] = s.fresh
        ;(next ??= { ...all })[k] = s.lots
      }
      return next ?? all
    })
  }, [stock, setLots])
  useEffect(() => {
    // (every few seconds: a game-minute is a second of play, sped up with the game)
    const t = window.setInterval(() => {
      const mins = 5 * GAME_SPEED.value
      // (the frozen at the freezer's own temperature, as its thermostat's set and as its lid's been left up: game/freshness frozenRate)
      setLots((all) => Object.fromEntries(Object.entries(all).map(([k, l]) => [k, ageLots(l, (v) => ageFresh(k, v, mins * AGE_PER_GAME_MIN, FREEZER_TEMP.now))])))
    }, 5000)
    return () => window.clearInterval(t)
  }, [setLots])
  PANTRY.fresh = fresh
  return { cashNow, lotsNow, setPaidTick }
}
export type StockPart = ReturnType<typeof useStock>
