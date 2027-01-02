// (item 1140: out of App.tsx) the views' tips and the dorm
import { useEffect, useCallback } from 'react'
import { VIEW_NOW } from '@/scene/kit/viewNow'
import type { TipId } from '@/game/play/dailyTip'
import { TIPS_KEY } from '@/app/keys'
import { getClock } from '@/ui/kit/clockStore'
import { bookAt } from '@/ui/kit/officeFocus'
import { FLY_S } from '@/app/camera'
import { type ViewId, VIEW_SPOTS } from '@/data/views'
import type { ViewCore } from '@/app/core/view'
import type { GuidePart } from './guide'

export function useNavigation(viewCore: ViewCore, guidePart: GuidePart) {
  const { goView, inMove, rising, setFloorGo, setOffice, setResetView, setShowRating, setView, view, viewNow } = viewCore
  const { setTipPut, setTipsSeen, tipsSeen } = guidePart
  viewNow.current = view
  // (item 748: the view kept for the scene too (scene/kit/viewNow): the owner walked by the keys through his own eyes)
  useEffect(() => { VIEW_NOW.id = view }, [view])
  // (a day's tip taken up (ui/DayTip, item 175): seen, put away for the day, and they're taken there: the view moved to it, or its panel opened)
  const tipGo = useCallback((t: TipId) => {
    const next = tipsSeen.includes(t) ? tipsSeen : [...tipsSeen, t]
    setTipsSeen(next)
    try { localStorage.setItem(TIPS_KEY, JSON.stringify(next)) } catch { /* (not kept) */ }
    setTipPut(getClock().day)
    if (t === 'grill' || t === 'altar' || t === 'window') goView(t)
    else if (t === 'rating') setShowRating(true)
    else if (t === 'recipe') setOffice('book')
    // (item 2024: at the second chef's, where 試做新菜 is the first thing to ask him)
    else if (t === 'dishes') { bookAt('chef'); setOffice('book') }
  }, [goView, tipsSeen, setTipsSeen, setTipPut, setShowRating, setOffice])
  // (the room upstairs in and drawn: the camera up to it behind the cover, the cover off once it's there)
  const onDormDrawn = useCallback(() => {
    if (viewNow.current === 'upstairs' || !rising.current) return
    setFloorGo({ dir: 'up', stage: 1 })
    inMove(120, () => { rising.current = false; setView('upstairs'); setResetView((n) => n + 1); setFloorGo({ dir: 'up', stage: 2 }) })
    inMove(120 + FLY_S * 1000 + 120, () => setFloorGo(null))
  }, [viewNow, rising, inMove, setFloorGo, setView, setResetView])
  // (a view asked for from the room itself: the stair up behind the staff door, the stair down upstairs (item 325))
  useEffect(() => {
    const ask = (e: Event) => {
      const id = (e as CustomEvent<ViewId | 'down'>).detail
      if (id !== 'down' && !VIEW_SPOTS.some((v) => v.id === id)) return
      goView(id)
    }
    window.addEventListener('jgs-view', ask)
    return () => window.removeEventListener('jgs-view', ask)
  }, [])
  return { onDormDrawn, tipGo }
}
export type NavigationPart = ReturnType<typeof useNavigation>
