// (item 1140: out of App.tsx) which view the camera is on and the panels open, and going to a view
import { useState, useRef, useCallback } from 'react'
import type { ViewId } from '@/data/views'
import type { OfficeTab } from '@/ui/panels/Office'
import { hhmm } from '@/game/world/clock'
import { floorStep } from '@/game/world/floorMove'
import { MARKET } from '@/shops/grill/stock/marketNow'
import { FLY_S } from '@/app/camera'

/** (item 2032) the minutes the owner takes from turning for home till he's at the door */
const RIDE_HOME = 3

export function useViewCore() {
  // which view the camera's on (data/views): the grill's own, the whole shop, or a part of it
  // (the shop opens on the whole room's overview, 1 自由視角)
  const [view, setView] = useState<ViewId>('free')
  const [viewMenu, setViewMenu] = useState(false)
  // (phone) the round switches at the top right folded into one button
  const [toolsOpen, setToolsOpen] = useState(false)
  const [showRating, setShowRating] = useState(false)
  const [office, setOffice] = useState<null | OfficeTab>(null)
  // ---- the till's own panel (item 366, the owner's 「收銀櫃的錢要另外畫個介面，可以與總金額結合」): from its chip beside the cash, or the
  // register's drawer pulled out by hand in the room (GuestBar3D's jgs-till); shut, the drawer pushed home if it was out by hand
  const [tillOpen, setTillOpen] = useState(false)
  // bumped to send the camera back to its home view
  const [resetView, setResetView] = useState(0)
  // (the room upstairs (item 350): in the scene only while going up, there, and coming down; the view before it was gone up to, to come back
  // down to (item 362, the owner's 「下樓回到這?」: down the stair went to the sink's view, every time); the cover over the move and how far it's
  // got (0: started, 1: the room in and drawn, 2: the camera on its way))
  const [dorm, setDorm] = useState(false)
  const [floorGo, setFloorGo] = useState<{ dir: 'up' | 'down'; stage: number } | null>(null)
  const beforeUp = useRef<ViewId>('free')
  // (item 2045: on the way up, not there yet; and the move between the floors under way: what's still to come of one called off, or begun again, isn't heard)
  const rising = useRef(false), move = useRef(0)
  const inMove = useCallback((ms: number, then: () => void) => { const mine = move.current; window.setTimeout(() => { if (move.current === mine) then() }, ms) }, [])
  const viewNow = useRef(view)
  // (item 2032: his own view asked for with him out at the market: how often so far, and about when he's back)
  const [ownerOut, setOwnerOut] = useState({ k: 0, back: '' })
  const goView = useCallback((id: ViewId | 'down') => {
    setViewMenu(false)
    // (nobody there to go with: the whole shop instead, and where he is said at the foot of the screen)
    if (id === 'boss' && MARKET.trip.phase === 'away') { setOwnerOut((o) => ({ k: o.k + 1, back: hhmm(MARKET.trip.due + RIDE_HOME) })); id = 'free' }
    const cur = viewNow.current, step = floorStep(cur, id, rising.current)
    if (step === 'wait') return
    if (step === 'up') {
      beforeUp.current = cur; rising.current = true; move.current++
      setFloorGo({ dir: 'up', stage: 0 })
      // (the cover up first, the room put in under it a frame or two after: its making a moment's stall, not to be seen at the view left)
      inMove(70, () => setDorm(true))
      return
    }
    if (step === 'down') {
      const to = id === 'down' ? beforeUp.current : id as ViewId
      move.current++
      setFloorGo({ dir: 'down', stage: 1 })
      // (the camera sent back behind the cover; the room let go once it's there)
      inMove(260, () => { setView(to); setResetView((n) => n + 1); setFloorGo({ dir: 'down', stage: 2 }) })
      inMove(260 + FLY_S * 1000 + 120, () => { setDorm(false); setFloorGo(null) })
      return
    }
    // (item 2045: another asked for before they're up: the cover was waiting for a room let go of here, over everything for good)
    if (step === 'off') { rising.current = false; move.current++; setFloorGo(null); setDorm(false) }
    if (id === 'down') return
    // (the room upstairs let go if it was still in from the developer's mode, the view not up there)
    if (id !== 'upstairs') setDorm(false)
    setView(id); setResetView((n) => n + 1)
  }, [inMove])
  return { dorm, floorGo, goView, inMove, office, ownerOut, resetView, rising, setFloorGo, setOffice, setResetView, setShowRating, setTillOpen, setToolsOpen, setView, setViewMenu, showRating, tillOpen, toolsOpen, view, viewMenu, viewNow }
}
export type ViewCore = ReturnType<typeof useViewCore>
