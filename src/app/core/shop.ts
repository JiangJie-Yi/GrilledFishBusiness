// (item 1140: out of App.tsx) the shop running or not, the staff hired and the customers' reviews
import { useState, useRef, useMemo } from 'react'
import { type Rota, hiredAmong, onDutyAmong } from '@/game/staff/shifts'
import { SAVED } from '@/app/saved'
import type { Role } from '@/data/staff'
import { CANDIDATES } from '@/game/staff/hiring'
import { workedToday } from '@/game/world/shopState'
import { rotaDay } from './rotaDay'
import { useClock } from '@/ui/kit/clockStore'
import { type Visit, reviewsOf, rateShop } from '@/game/guests/reputation'
import { VISITS_KEY } from '@/app/keys'
import { keptText } from '@/ui/kit/saveStore'

export function useShopCore() {
  // AI simulation: a chef and customers, and what they've said lately
  // (the running costs are ticked in a second-by-second effect further down)
  const [ai, setAi] = useState(false)
  /** a new day by the game's clock: the applicants' new lot, the dice back */
  const newDay = useRef<(day: number) => void>(() => {})
  // the staff hired at each shop (by worker id) and how tired each is
  const [hired, setHired] = useState<Record<string, Record<string, Rota>>>(() => SAVED?.hired ?? {})
  // (only the shift on duty (game/shifts, the owner's): the business day open, or the one coming while it's shut; item 1948: the calendar's, drawn again as it turns with the shop shut)
  useClock(() => rotaDay(ai))
  const staffOf = (dishId: string, role?: Role) =>
    onDutyAmong(CANDIDATES[dishId] ?? [], hired[dishId], rotaDay(ai)).filter((w) => !role || w.role === role)
  /** (item 1164) every one of them hired, on today's shift or not: named over their heads, and the owner's after work's with them (one
   * living upstairs on their day off among them) */
  const hiredOf = (dishId: string) => hiredAmong(CANDIDATES[dishId] ?? [], hired[dishId])
  /** how many hours they've been on today (clocked in since the opening) */
  const hoursToday = (id: string) => (ai ? workedToday(id) : 0)
  // the customers' visits, scored as they went (game/reputation): the shop's rating, shown from its sign (the owner's); kept in the browser
  const [shopVisits, setShopVisits] = useState<Visit[]>(() => {
    // (item 1671: as kept at the last save point, with the rest of the game; this tab's from a lost 3D view first)
    try { const v = JSON.parse(keptText(VISITS_KEY) ?? 'null'); if (Array.isArray(v)) return v as Visit[] } catch { /* (none kept) */ }
    return []
  })
  // (the reviews: the visits written up; the rating's of them (item 210))
  const shopReviews = useMemo(() => reviewsOf(shopVisits), [shopVisits])
  const shopRating = useMemo(() => rateShop(shopReviews), [shopReviews])
  const shopRatingRef = useRef(shopRating)
  // (a gripe after the visit's been scored: no receipt as they paid, the printer out of paper and no spare roll (game/receipts); added to their
  // visit, or kept for it if it isn't scored yet)
  const visitsNow = useRef(shopVisits)
  const lastOpenDay = useRef(-1)
  // 自動營運: the whole shop runs itself — hiring whoever's missing, buying in, having the kitchen work out a menu,
  // opening, ordering more as it sells, and shutting for a rest when the staff are worn out — one step every few
  // seconds (each step acts on the state as it is then, so it does one thing at a time)
  // (item 1480: on as it was, the game going on from the last visit)
  const [auto, setAuto] = useState(() => SAVED?.auto === true)
  return { ai, auto, hired, hiredOf, hoursToday, lastOpenDay, newDay, setAi, setAuto, setHired, setShopVisits, shopRating, shopRatingRef, shopReviews, shopVisits, staffOf, visitsNow }
}
export type ShopCore = ReturnType<typeof useShopCore>
