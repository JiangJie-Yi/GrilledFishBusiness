// (item 1140: out of App.tsx) the ledger, the cash in hand and the day by its takings
import { useCallback, useState, useRef, type SetStateAction } from 'react'
import { SAVED } from '@/app/saved'
import { SHOP_COST, cashInHand, savingsOf, retire } from '@/game/money/economy'
import { type Tab, owedAtTill } from '@/game/money/till'
import { type Entry, oneOfEach } from '@/data/recipes'
import { entriesBySection } from '@/data/kitchenDishes'
import { capSides } from '@/game/kitchen/sideDish'

export function useMoneyCore() {
  // how many customers came in, today (since midnight on the game's clock) and all told (the day itself is the clock's, shown under the round
  // buttons)
  const [days, setDays] = useState(() => SAVED?.served ?? { today: 0, total: 0 })
  const seen = useRef(new Set<string>())
  // (a new game starts with the grill already set up: its opening cost is already paid)
  const [ledger, setLedger] = useState(() => {
    const l = { revenue: 0, food: 0, fuel: 0, wage: 0, bought: 0, offering: 0, promo: 0, till: 0, tillIn: 0, utility: 0, overtime: 0,
      night: 0, rent: 0, platform: 0, cardFee: 0, tossed: 0, refunds: 0, gift: 0, selfUse: 0, selfNight: 0, tossedNight: 0, salt: 0, saltNight: 0, market: 0, setup: SAVED ? 0 : SHOP_COST, ...SAVED?.ledger }
    // (item 1362: an older game's frozen fries and pack of tempura's makings sent back to the supplier as it's loaded (app/core/kitchen), what
    // they cost returned)
    return { ...l, bought: l.bought - retire(SAVED?.stock ?? {}).back }
  })
  // the money in hand: the opening capital, plus what's been taken, less what's been spent (stock, fuel, wages); not what those sat in still
  // owe till they pay, nor what's in the till's drawer till it's taken out (game/economy's cashInHand; item 195: a cash customer's bill was
  // counted as they ordered, and again as it was taken out of the drawer)
  /** the bills not yet paid at the till (the same objects as in `bills` below) */
  const owing = useRef(new Set<Tab>())
  const cash = cashInHand(ledger, owedAtTill(owing.current))
  // 研發菜單: what's on each shop's menu (nothing to begin with: it's worked out with the shop closed)
  // (each shop's menu kept in its sections' order (item 470), a saved one put in it as it's loaded)
  // (and one of each dish: a menu saved with the same dish twice, its seasonings in another order (miso and soy, soy and miso), keeps the first)
  // (item 1673, the owner's 「標價要注意不要有小菜價格大於主菜」: every change to a menu, whoever makes it (a dish put up or taken off, a price
  // changed, the cooks' menu), with its small plates kept at or under its cheapest main (game/kitchen/sideDish's capSides); a saved one too)
  const [menuBy, setMenuRaw] = useState<Record<string, Entry[]>>(() => Object.fromEntries(Object.entries(SAVED?.menuBy ?? {}).map(([k, v]) => [k, capSides(entriesBySection(oneOfEach(v)))])))
  const setMenuBy = useCallback((next: SetStateAction<Record<string, Entry[]>>) => setMenuRaw((m) => {
    const n = typeof next === 'function' ? next(m) : next
    let changed = false
    const out: Record<string, Entry[]> = {}
    for (const [k, v] of Object.entries(n)) { const c = capSides(v); out[k] = c; if (c !== v) changed = true }
    return changed ? out : n
  }), [])
  const entriesOf = (id: string) => menuBy[id] ?? []
  // how many of each dish on the menu have been ordered (for the menu board while open)
  const [entryCount, setEntryCount] = useState<Record<string, number>>({})
  const entryCountNow = useRef(entryCount)
  // the day's closing sheet (ui/DaySummary): the books, the customers seen and the orders as they stood at opening; the sheet once shut
  const dayStart = useRef<{ ledger: typeof ledger; seen: Set<number>; sold: Record<string, number>; day: number; from: string; goal: number; made?: boolean
    /** (item 650) the days running its target was met before today, and the word of it today: customers that much more often */
    streak: number; bonus: number } | null>(null)
  const ledgerNow = useRef(ledger)
  // what each customer has had, for how many things, and their drink (a walk-out is refunded for what they didn't get); paid at the till as
  // they leave, or as they fetch it to take away (item 1403); a delivery's as it's ordered (game/till's Tab)
  const bills = useRef<Record<string, Record<number, Tab>>>({})
  // (in development, what each booking was for, tallied by kind and what (`__bookWhy`): where a day's food cost comes from (item 329))
  // (item 1140: one function for good, as it calls only the stable setLedger (`ledger` is its type): the effects in other hooks list it)
  const book = useCallback((k: keyof typeof ledger, amount: number, why?: string) => {
    if (import.meta.env.DEV && why) { const w = window as unknown as { __bookWhy?: Record<string, number> }; const t = (w.__bookWhy ??= {}); t[`${k}:${why}`] = (t[`${k}:${why}`] ?? 0) + amount }
    setLedger((l) => ({ ...l, [k]: l[k] + amount }))
  }, [])
  const savings = savingsOf(cash, ledger)
  return { bills, book, cash, dayStart, days, entriesOf, entryCount, entryCountNow, ledger, ledgerNow, menuBy, owing, savings, seen, setDays, setEntryCount, setLedger, setMenuBy }
}
export type MoneyCore = ReturnType<typeof useMoneyCore>
