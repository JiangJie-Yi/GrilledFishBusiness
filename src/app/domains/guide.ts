// (item 1140: out of App.tsx) the first day's guide and the tips
import { useState, useCallback, useEffect } from 'react'
import { SAVED } from '@/app/saved'
import { GUIDE_KEY } from '@/game/play/firstDay'
import type { TipId } from '@/game/play/dailyTip'
import { TIPS_KEY } from '@/app/keys'
import { getClock, useClock } from '@/ui/kit/clockStore'
import { inHours } from '@/game/world/hours'
import { HOLD_POSE } from '@/app/camera'
import { setDrinkPanel } from '@/shops/grill/bar'
import type { PanelsPart } from './panels'
import type { ViewCore } from '@/app/core/view'

export function useGuide(viewCore: ViewCore, panelsPart: PanelsPart) {
  const { setOffice, setShowRating, setToolsOpen, setView, setViewMenu } = viewCore
  const { editOn, setFridgeOpen } = panelsPart
  // (the first day's guide (item 175): up for a new game, unless it's been finished or skipped before; ?guide=1 shows it whatever)
  const [guide, setGuide] = useState(() => {
    try {
      if (new URLSearchParams(location.search).get('guide') === '1') return true
      return !SAVED && localStorage.getItem(GUIDE_KEY) !== 'done'
    } catch { return !SAVED }
  })
  // (something to try, one a day from the second (ui/DayTip, game/dailyTip, item 175): those taken up, and the day it was put off)
  const [tipsSeen, setTipsSeen] = useState<TipId[]>(() => { try { return JSON.parse(localStorage.getItem(TIPS_KEY) ?? '[]') as TipId[] } catch { return [] } })
  // (item 1480: put off as it was, the game going on from the last visit: not asked again the same day for a reload)
  const [tipPut, setTipPut] = useState<number | null>(() => SAVED?.tipPut ?? null)
  const tipLater = useCallback(() => setTipPut(getClock().day), [])
  const guideDone = useCallback(() => {
    setGuide(false)
    try { localStorage.setItem(GUIDE_KEY, 'done') } catch { /* (not kept) */ }
  }, [])
  // (and up again from the game's guide (item 388): as for a new game, till it's finished or skipped once more)
  const replayGuide = useCallback(() => {
    try { localStorage.removeItem(GUIDE_KEY) } catch { /* (not kept) */ }
    setGuide(true)
  }, [])
  const guideHours = useClock((c) => inHours(c.minute))
  // edit mode is for the scene alone: no game action goes through (a click on the 3D view is swallowed before it reaches what's clicked; the menu and buttons are shut by CSS)
  useEffect(() => {
    if (!editOn) return
    const stop = (e: Event) => { e.stopPropagation() }
    const layer = document.querySelector('.canvas-layer')
    layer?.addEventListener('click', stop, true)
    layer?.addEventListener('dblclick', stop, true)
    layer?.addEventListener('contextmenu', stop, true)
    return () => {
      layer?.removeEventListener('click', stop, true)
      layer?.removeEventListener('dblclick', stop, true)
      layer?.removeEventListener('contextmenu', stop, true)
    }
  }, [editOn])
  // (entering the developer mode (G) the view goes over to the free one, to be turned about at will, but the camera stays where it is (the
  // owner's: it went back to the free view's first place, the whole shop, every time))
  useEffect(() => {
    if (!editOn) return
    setView((v) => { if (v !== 'free') HOLD_POSE.next = true; return 'free' })
    // (the game's panels shut as it's entered (the owner's: the stock, the office, the rating, the drinks, the boards and tools; it's for the
    // scene alone), not merely hidden to come back as it's left)
    setFridgeOpen(false); setOffice(null); setShowRating(false); setDrinkPanel(false); setToolsOpen(false); setViewMenu(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editOn, setView, setFridgeOpen, setOffice, setShowRating, setToolsOpen, setViewMenu])
  return { guide, guideDone, guideHours, replayGuide, setTipPut, setTipsSeen, tipLater, tipPut, tipsSeen }
}
export type GuidePart = ReturnType<typeof useGuide>
