// (item 1140: out of App.tsx) the owner, the office, the till and the outfit
import { OWNER_NAME } from '@/data/owner'
import { useState, useRef, useEffect, useCallback } from 'react'
import { SAVED, type Saved } from '@/app/saved'
import { DISHES } from '@/data/menu'
import { worthOf } from '@/data/cash'
import { drawerTotal, type DrawerCash, type Denom, takeOut, takeTakings, takeAll } from '@/game/money/till'
import { TILL_CASH, TILL_STATE, setDrinkPanel } from '@/shops/grill/bar'
import { REGISTER } from '@/shops/grill/till/cashRegister'
import { coinSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'
import { viewOfKey } from '@/data/views'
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
  const { mealDay, pairs, tripDay, ties, three } = staffPart
  // the owner's name ('' while they aren't asked it: they're 老闆); null until they've founded the business, while the
  // welcome is up and the sign is dark
  const [owner, setOwner] = useState<string | null>(() => SAVED?.owner ?? OWNER_NAME.zh)
  const [ignite, setIgnite] = useState(0)
  // which shops have been opened (each costs SHOP_COST to set up); an unopened shop is greyed out until its sign is
  // clicked and the opening paid for
  const [opened, setOpened] = useState<Record<string, boolean>>(() => SAVED?.opened ?? Object.fromEntries(DISHES.map((d) => [d.id, true])))
  const [asking, setAsking] = useState(false)
  // the 開業 button is hovered: a spotlight swings onto the shop
  const [spotOn, setSpotOn] = useState(false)
  // the business as it stands, for keeping (device's writer keeps it between visits with the rest, item 1480; startOver puts it back to a
  // new game's)
  const saveRef = useRef<Omit<Saved, 'v'>>({ ledger, stock, hired, notes, owner, opened, fresh, lots })
  saveRef.current = { ledger, stock, hired, notes, owner, opened, fresh, lots, rentPaid: rentPaid.current, pairs, mealDay, tripDay, ties, three }
  /** the ledger opened or shut from the cash (the same function every time: the cash chip's drawn again only as the cash changes) */
  // (the ledger and the till's panel (item 366) one at a time: the one opened puts the other away)
  const openLedger = useCallback(() => { setTillOpen(false); setOffice((o) => (o ? null : 'ledger')) }, [setTillOpen, setOffice])
  // (item 1978: not rounded to the books' NT$, so its chip says in yen or dollars what's really in there: ¥16,660, not ¥16,662)
  const tillSum = useCallback(() => worthOf(drawerTotal(TILL_CASH.drawer), TILL_CASH.drawer.cur), [])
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
  // (item 2031: a page of the office's asked for from the room upstairs: the ledger on his desk, the calendar on its wall)
  useEffect(() => {
    const on = (e: Event) => { setTillOpen(false); setOffice((e as CustomEvent<'ledger' | 'rota'>).detail) }
    window.addEventListener('jgs-office', on)
    return () => window.removeEventListener('jgs-office', on)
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
  // (Esc shuts whatever's open, the one on top first (ui/kit/useEsc): the office, the ledger, the boards, the tools, the pantry, the views. Not
  // in the editor, where Esc lets go of what's picked)
  useEsc(!!office && !editOn, () => setOffice(null))
  useEsc(toolsOpen && !editOn, () => setToolsOpen(false))
  useEsc(fridgeOpen && !editOn, () => setFridgeOpen(false))
  useEsc(viewMenu && !editOn, () => setViewMenu(false))
  useEsc(asking, () => setAsking(false))
  // (the panels docked at the right (the office, the pantry, the drinks' stock), and the shop's rating out at the left, fold away at a click
  // on the 3D view that lands on nothing that can be clicked (a wall, the floor): not at a drag that turns the view, nor at a click on
  // something that does something there (the grill's food and tools while cooking, the freezer, the speaker), which goes on as it did)
  useEffect(() => {
    if (!office && !fridgeOpen && !drinksOpen && !showRating) return
    const blank = () => { setOffice(null); setFridgeOpen(false); setDrinkPanel(false); setShowRating(false) }
    window.addEventListener('scene-blank-click', blank)
    return () => window.removeEventListener('scene-blank-click', blank)
  }, [office, fridgeOpen, drinksOpen, showRating, setOffice, setFridgeOpen, setShowRating])
  // (the number keys choose a view, as the eye's list numbers them: 1 the overview ... 9 the sink, 0 the stockroom (item 1714); not in edit mode,
  // which has keys of its own (4, 5), nor while something's being typed)
  useEffect(() => {
    if (editOn) return
    const key = (e: KeyboardEvent) => {
      // (and ` (the key left of 1, by its place on the keyboard: any layout, an IME on) the owner's eyes (item 1714: the top-down view's
      // key, item 181, now his; 0 the stockroom); - (right of 0) the back yard (item 1976): data/views' viewOfKey)
      const to = viewOfKey(e.key, e.code)
      if (!to || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const t = e.target
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable)) return
      e.preventDefault()
      goView(to)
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
