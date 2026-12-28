// (item 1140: out of App.tsx) the day's summary and its log
import { useState, useRef, useEffect } from 'react'
import type { DaySummary as DaySum, DayRecord } from '@/game/money/daySummary'
import { DAYS_KEY } from '@/app/keys'
import { keptText } from '@/ui/kit/saveStore'
import { holdPacer } from '@/scene/render/FramePacer'
import { setTip } from '@/scene/interact/hoverTip'
import { BOOK_DAYS } from '@/game/money/moneyWord'
import { bagsWanted, lastNight } from '@/game/stock/bedSalt'
import { HEARTH } from '@/shops/grill/kitchen/hearthStore'
import type { PanelsPart } from './panels'
import type { ShopCore } from '@/app/core/shop'
import type { ViewCore } from '@/app/core/view'

export function useDayLog(viewCore: ViewCore, shopCore: ShopCore, panelsPart: PanelsPart) {
  const { view } = viewCore
  const { ai } = shopCore
  const { editOn, speed } = panelsPart
  // (the game stands still while developer mode's on during business (the owner's): the customers, the clock, the wages, the fire, the
  // cooks; on again, at its speed, as the mode ends)
  // the day's closing sheet (ui/DaySummary), up once the shop's shut: the game stands still while it's up (the owner's), going on as it goes
  // (and the hours it was open: when it opened and when it closed, by the game's clock (the owner's: the sheet says when the day ended))
  const [daySum, setDaySum] = useState<{ s: DaySum; day: number; from: string; to: string; goal?: number; made?: boolean
    /** (item 650) the days running it's met now, counting this one (0: missed), and whether a run was broken by missing it */
    streak?: number; broke?: boolean } | null>(null)
  // (and each day's sheet kept in the books (the owner's), shown under the ledger: kept in the browser, cleared with a fresh start; item 1671:
  // written at the save points with the rest of the game, device's)
  const [dayLog, setDayLog] = useState<DayRecord[]>(() => { try { return JSON.parse(keptText(DAYS_KEY) ?? '[]') as DayRecord[] } catch { return [] } })
  // (for the day's target, set as it opens (game/dayGoal, item 175))
  const dayLogNow = useRef(dayLog)
  dayLogNow.current = dayLog
  // (item 1614: and for the owner going over them in his book in the room (staff/Boss): what he says of the night before's takings by
  // what its sheet came to)
  useEffect(() => { BOOK_DAYS.days = dayLog }, [dayLog])
  // (item 2025: and for how much salt he lays the hearth's bed with, by how many came the night before)
  useEffect(() => {
    HEARTH.bagsOn = (day) => bagsWanted(lastNight(dayLog, day))
    return () => { HEARTH.bagsOn = null }
  }, [dayLog])
  // (dev: the books' days, to look at and to set (item 650's check: days running met, before the shop opens))
  useEffect(() => { if (import.meta.env.DEV) Object.assign(window, { __dayLog: { get: () => dayLogNow.current, set: (d: DayRecord[]) => setDayLog(d) } }) }, [])
  // (and the frame pacer doesn't judge for a while after any of these, or the view flown elsewhere: a moment of slow frames, figures built
  // and shaders compiled, no measure of the machine; it took the shop opening for a slow machine and drew the rest of the session coarse)
  useEffect(() => { holdPacer() }, [speed, editOn, ai])
  useEffect(() => { holdPacer(undefined, true) }, [view])
  // (a view changed by a key with the pointer resting on something: its name tag let go, or it stayed over the new view till the pointer moved)
  useEffect(() => { setTip(null) }, [view])
  return { dayLog, dayLogNow, daySum, setDayLog, setDaySum }
}
export type DayLogPart = ReturnType<typeof useDayLog>
