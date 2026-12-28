// (item 1140: out of App.tsx) the panels: research, the hand, the fridge and its stock tab, the speed and edit mode
import { canCookByHand, modeOf, showsFireGauge } from '@/game/kitchen/mode'
import { DISHES } from '@/data/menu'
import { useState, useRef, useEffect, useSyncExternalStore } from 'react'
import type { StockTab } from '@/shops/grill/stock/StockPanel'
import { onPantryAsk, onPantryShut, onDrinkPanel, DRINK_PANEL } from '@/shops/grill/bar'
import { getEdit, useEditSel, setCharHidden, toggleEdit } from '@/shops/grill/edit'
import { handsNow, onHands } from '@/shops/grill/kitchen/hearthHands'
import { hearthHis, onHearthHis } from '@/shops/grill/kitchen/hearthStore'
import { TOOL_PAGE } from '@/scene/interact/toolPage'
import type { ShopCore } from '@/app/core/shop'
import type { ViewCore } from '@/app/core/view'
import type { KitchenCore } from '@/app/core/kitchen'

export function usePanels(viewCore: ViewCore, shopCore: ShopCore, kitchenCore: KitchenCore) {
  const { view } = viewCore
  const { ai } = shopCore
  const { active } = kitchenCore
  // the shop's shut and the camera at the grill (火烤灶台): held at camera 1, focused on the fire (研製料理); any other view leaves it, and so does opening the shop.
  // (item 2000, the owner's 「原本是僅有"火烤造台"這個視角可以操作灶台，這個部份拿掉」) Cooked and seasoned by hand from there and from any other view the hearth's seen from
  // (`hand`), its fire shown at the top left from there too while they're at it (`hands`)
  const research = !ai && view === 'grill'
  const hand = canCookByHand(modeOf(ai, research), view, useSyncExternalStore(onHearthHis, hearthHis))
  const hands = useSyncExternalStore(onHands, handsNow)
  // (what's at the top left over the buttons: the grill's fire at its own view (item 1563: open too, only to be read: it was by hand only, from
  // e8e9e163), the owner's hunger on his; none of either, the buttons go up)
  const showFire = showsFireGauge(modeOf(ai, research), view === 'grill', hands) && DISHES[active].heat === 'fire'
  const showFull = view === 'boss'
  const hudRows = (showFire ? 1 : 0) + (showFull ? 1 : 0)
  // (the stock panel (庫存), opened and shut by the little fridge top right at any time, on one of its tabs)
  const [fridgeOpen, setFridgeOpen] = useState(false)
  const [stockTab, setStockTab] = useState<StockTab>('frozen')
  // (the freezer, or a fridge under the cook table, clicked open in the room: the panel opens on its tab, the camera staying where it is (the
  // owner's); the panel shut, what opened it shuts with it, and it shut, the panel shuts too)
  const opener = useRef<(() => void) | null>(null)
  // (and asked for one thing in particular (the sake barrels clicked: the sake), it's brought into view in the panel and lit a moment)
  const [stockFocus, setStockFocus] = useState<{ id: string; n: number } | null>(null)
  useEffect(() => onPantryAsk((tab, _from, close, focus) => {
    // (nothing of the game's opened from the room while in developer mode)
    if (getEdit().on) return
    opener.current = close ?? null
    setStockTab(tab as StockTab)
    setFridgeOpen(true)
    if (focus) setStockFocus({ id: focus, n: performance.now() })
  }), [])
  useEffect(() => {
    if (fridgeOpen || !opener.current) return
    const close = opener.current
    opener.current = null
    close()
  }, [fridgeOpen])
  useEffect(() => onPantryShut(() => { if (opener.current) { opener.current = null; setFridgeOpen(false) } }), [])
  // (the panels docked at the right, the pantry, the office and the drinks' stock, open one at a time: opening one shuts the others)
  const drinksOpen = useSyncExternalStore(onDrinkPanel, () => DRINK_PANEL.open)
  // the game's speed: ×1, or ×2 with the button top right (the 3D scene's clock and the shop's own timers)
  const [speed, setSpeed] = useState(1)
  const editOn = useEditSel((s) => s.on)
  // (the shop's editor (item 178): its page marked for its layout, and into the developer mode as soon as the shop's loaded, the character
  // viewer put by (its Window menu brings it out); it never leaves it)
  useEffect(() => {
    if (!TOOL_PAGE) return
    document.body.classList.add('be-tool')
    setCharHidden(true)
    const t = window.setInterval(() => {
      if (getEdit().on) { window.clearInterval(t); return }
      if (!document.querySelector('.loading-screen')) toggleEdit()
    }, 300)
    return () => { window.clearInterval(t); document.body.classList.remove('be-tool') }
  }, [])
  return { drinksOpen, editOn, fridgeOpen, hand, hudRows, research, setFridgeOpen, setSpeed, setStockTab, showFire, showFull, speed, stockFocus, stockTab }
}
export type PanelsPart = ReturnType<typeof usePanels>
