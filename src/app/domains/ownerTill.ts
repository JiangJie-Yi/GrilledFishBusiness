// (item 1140: out of App.tsx) the owner, the office, the till and the outfit
import { useState, useRef, useEffect, useCallback } from 'react'
import { SAVED, type Saved } from '@/app/saved'
import { DISHES } from '@/data/menu'
import { drawerTotal, type DrawerCash, type Denom, takeOut, takeTakings, takeAll } from '@/game/money/till'
import { TILL_CASH, TILL_STATE, setDrinkPanel } from '@/shops/grill/bar'
import { REGISTER } from '@/shops/grill/till/cashRegister'
import { coinSound } from '@/ui/kit/uiSound'
import { VIEW_SPOTS } from '@/data/views'
import type { MoneyCore } from '@/app/core/money'
import type { KitchenCore } from '@/app/core/kitchen'
import type { ShopCore } from '@/app/core/shop'
import type { TastingPart } from './tasting'
import type { ShopDayPart } from './shopDay'
import type { StaffPart } from './staff'
import type { ViewCore } from '@/app/core/view'
import type { PanelsPart } from './panels'

export function useOwnerTill(viewCore: ViewCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, tastingPart: TastingPart, panelsPart: PanelsPart, shopDayPart: ShopDayPart, staffPart: StaffPart) {
  const { goView, office, setOffice, setShowRating, setTillOpen, setToolsOpen, setViewMenu, showRating, toolsOpen, viewMenu } = viewCore
  const { ledger } = moneyCore
  const { hired } = shopCore
  const { fresh, lots, stock } = kitchenCore
  const { notes } = tastingPart
  const { drinksOpen, editOn, fridgeOpen, setFridgeOpen, setStockTab } = panelsPart
  const { rentPaid } = shopDayPart
  const { mealDay, pairs } = staffPart
  // the owner's name ('' while they aren't asked it: they're 老闆); null until they've founded the business, while the
  // welcome is up and the sign is dark
  const [owner, setOwner] = useState<string | null>(() => SAVED?.owner ?? '老闆')
  const [ignite, setIgnite] = useState(0)
  // which shops have been opened (each costs SHOP_COST to set up); an unopened shop is greyed out until its sign is
  // clicked and the opening paid for
  const [opened, setOpened] = useState<Record<string, boolean>>(() => SAVED?.opened ?? Object.fromEntries(DISHES.map((d) => [d.id, true])))
  const [asking, setAsking] = useState(false)
  // the 開業 button is hovered: a spotlight swings onto the shop
  const [spotOn, setSpotOn] = useState(false)
  // the business is saved as it goes (every few seconds and when the page is left), and picked up next time
  const saveRef = useRef<Omit<Saved, 'v'>>({ ledger, stock, hired, notes, owner, opened, fresh, lots })
  saveRef.current = { ledger, stock, hired, notes, owner, opened, fresh, lots, rentPaid: rentPaid.current, pairs, mealDay }
  useEffect(() => {
    const write = () => {
      try {
        void saveRef.current      // (nothing is saved: a reload starts over)
      } catch {
        // nothing
      }
    }
    const id = window.setInterval(write, 4000)
    window.addEventListener('pagehide', write)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('pagehide', write)
    }
  }, [])
  /** the ledger opened or shut from the cash (the same function every time: the cash chip's drawn again only as the cash changes) */
  // (the ledger and the till's panel (item 366) one at a time: the one opened puts the other away)
  const openLedger = useCallback(() => { setTillOpen(false); setOffice((o) => (o ? null : 'ledger')) }, [setTillOpen, setOffice])
  const tillSum = useCallback(() => drawerTotal(TILL_CASH.drawer), [])
  const tillDrawer = useCallback(() => TILL_CASH.drawer, [])
  const tillLocked = useCallback(() => REGISTER.state.drawerLocked, [])
  const toggleTill = useCallback(() => setTillOpen((o) => { if (!o) setOffice(null); else if (TILL_STATE.manual) TILL_STATE.manual = false; return !o }), [setTillOpen, setOffice])
  const closeTill = useCallback(() => { setTillOpen(false); if (TILL_STATE.manual) TILL_STATE.manual = false }, [setTillOpen])
  /** money out of the drawer into the cash in hand, as a click on it in the room does (App's onTake: booked, the boss pleased, said) */
  const fromTill = useCallback((r: { drawer: DrawerCash; amount: number }) => {
    if (!r.amount || REGISTER.state.drawerLocked) return
    TILL_CASH.drawer = r.drawer
    TILL_CASH.onTake?.(r.amount)
    coinSound()
  }, [])
  const tillTake = useCallback((k: Denom) => fromTill(takeOut(TILL_CASH.drawer, k)), [fromTill])
  const tillTakings = useCallback(() => fromTill(takeTakings(TILL_CASH.drawer)), [fromTill])
  const tillAll = useCallback(() => fromTill(takeAll(TILL_CASH.drawer)), [fromTill])
  const tillLedger = useCallback(() => { setTillOpen(false); setOffice('ledger') }, [setTillOpen, setOffice])
  useEffect(() => {
    const on = (e: Event) => { const out = !!(e as CustomEvent<boolean>).detail; setTillOpen(out); if (out) setOffice(null) }
    window.addEventListener('jgs-till', on)
    return () => window.removeEventListener('jgs-till', on)
  }, [setTillOpen, setOffice])
  // ---- the owner's clothes (item 376, the owner's 「老闆可客製化服裝」): their panel opened by a click on him in the room (Boss's jgs-outfit,
  // a second click shuts it); what's chosen is the panel's and his own (game/bossOutfit's store), nothing here drawn again for it. Upstairs
  // the closet and the chest of drawers open it and only open it (`detail` 'open', item 556, the owner's 「壁櫥沒有老闆的衣服選項可以點」: it
  // came up at the top left, far from the closet he was looking at, and a second click on the closet shut it again)
  const [outfitOpen, setOutfitOpen] = useState(false)
  const closeOutfit = useCallback(() => setOutfitOpen(false), [])
  useEffect(() => {
    const on = (e: Event) => setOutfitOpen((o) => ((e as CustomEvent<string | undefined>).detail === 'open' ? true : !o))
    window.addEventListener('jgs-outfit', on)
    return () => window.removeEventListener('jgs-outfit', on)
  }, [])
  useEffect(() => { if (office) { setFridgeOpen(false); setDrinkPanel(false) } }, [office, setFridgeOpen])
  useEffect(() => { if (fridgeOpen) { setOffice(null); setDrinkPanel(false) } }, [fridgeOpen, setOffice])
  useEffect(() => {
    if (!drinksOpen) return
    setDrinkPanel(false)
    setStockTab('drinks')
    setFridgeOpen(true)
  }, [drinksOpen, setStockTab, setFridgeOpen])
  // (Esc shuts whatever's open, the one on top first: the office, the ledger, the boards, the tools, the pantry, the views. Not in the
  // editor, where Esc lets go of what's picked; nor when something of its own has taken it (the register's manual))
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || editOn) return
      // (looked at once every other listener has had it, so one that's taken it (the manual shutting) is left alone)
      window.setTimeout(() => {
        if (e.defaultPrevented) return
        if (office) setOffice(null)
        else if (toolsOpen) setToolsOpen(false)
        else if (fridgeOpen) setFridgeOpen(false)
        else if (viewMenu) setViewMenu(false)
      }, 0)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [office, toolsOpen, fridgeOpen, viewMenu, editOn, setOffice, setToolsOpen, setFridgeOpen, setViewMenu])
  // (the panels docked at the right (the office, the pantry, the drinks' stock), and the shop's rating out at the left, fold away at a click
  // on the 3D view that lands on nothing that can be clicked (a wall, the floor): not at a drag that turns the view, nor at a click on
  // something that does something there (the grill's food and tools while cooking, the freezer, the speaker), which goes on as it did)
  useEffect(() => {
    if (!office && !fridgeOpen && !drinksOpen && !showRating) return
    const blank = () => { setOffice(null); setFridgeOpen(false); setDrinkPanel(false); setShowRating(false) }
    window.addEventListener('scene-blank-click', blank)
    return () => window.removeEventListener('scene-blank-click', blank)
  }, [office, fridgeOpen, drinksOpen, showRating, setOffice, setFridgeOpen, setShowRating])
  // (the number keys choose a view, as the eye's list numbers them: 1 the overview ... 9 the window, 0 the owner's own eyes; not in edit mode,
  // which has keys of its own (4, 5), nor while something's being typed)
  useEffect(() => {
    if (editOn) return
    const key = (e: KeyboardEvent) => {
      // (and ` (the key left of 1, by its place on the keyboard: any layout, an IME on) the top-down view, item 181)
      const top = e.code === 'Backquote'
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (!top && !/^[0-9]$/.test(e.key))) return
      const t = e.target
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable)) return
      const v = top ? VIEW_SPOTS.find((x) => x.id === 'top') : VIEW_SPOTS[e.key === '0' ? 9 : +e.key - 1]
      if (!v) return
      e.preventDefault()
      goView(v.id)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [editOn])
  // (the views' menu folds away at a click anywhere else: not at its own button, its list or the numbered pins it puts in the scene,
  // nor at the end of a drag that turned the view)
  useEffect(() => {
    if (!viewMenu) return
    const ours = (t: EventTarget | null) => t instanceof Element && !!t.closest('.view-menu, .view-reset, .view-pin')
    let down: { x: number; y: number } | null = null
    const onDown = (e: PointerEvent) => { down = ours(e.target) ? null : { x: e.clientX, y: e.clientY } }
    const onUp = (e: PointerEvent) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && !ours(e.target)) setViewMenu(false)
      down = null
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('pointerup', onUp, true)
    return () => { window.removeEventListener('pointerdown', onDown, true); window.removeEventListener('pointerup', onUp, true) }
  }, [viewMenu, setViewMenu])
  return { asking, closeOutfit, closeTill, fromTill, ignite, openLedger, opened, outfitOpen, owner, saveRef, setAsking, setIgnite, setOpened, setOwner, setSpotOn, spotOn, tillAll, tillDrawer, tillLedger, tillLocked, tillSum, tillTake, tillTakings, toggleTill }
}
export type OwnerTillPart = ReturnType<typeof useOwnerTill>
