// (item 1140: out of App.tsx) the stage, its frame and the fire: charcoal, the scene's callbacks, the menu's dishes
import { useRef, useState, useEffect, useLayoutEffect, useMemo } from 'react'
import { usePacedDpr } from '@/scene/render/FramePacer'
import { useLowPower } from '@/scene/render/power'
import { type Frame, FIRE_CAPACITY, orderedBase, ITEM_IDS, servings } from '@/app/dishes'
import { setFireGauge } from '@/shops/grill/kitchen/FireControl'
import { FIRE_BURN_PER_TICK } from '@/app/timing'
import { GAME_SPEED } from '@/scene/kit/speed'
import { canAddCharcoal, STICKS_PER_PORTION, coalCharge, afterCharcoal, portionsLeft, averageOrder, eachOrder, topUpOrder } from '@/game/money/economy'
import { marketDay, pricesOn } from '@/game/money/market'
import { useClock } from '@/ui/kit/clockStore'
import { UI, tl, nameIn } from '@/data/i18n'
import { CHARCOAL } from '@/game/stock/supplies'
import { FIRE_FLARE } from '@/shops/grill/bar'
import { torchHeatStep } from '@/game/kitchen/torch'
import { TORCH } from '@/shops/grill/kitchen/torchJob'
import { dishOf, findItem, type Entry, partEn } from '@/data/recipes'
import { type Dish as DishInfo, DISHES } from '@/data/menu'
import { CAMERA_POSITION, CAMERA_FOV } from '@/app/camera'
import type { DevicePart } from './device'
import type { KitchenCore } from '@/app/core/kitchen'
import type { ShopCore } from '@/app/core/shop'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'
import type { GuestsPart } from './guests'

/** (shop closed) what can be tried out: the shop's own foods (at the grill not ready-made sets: sets are made up
 * from what's been worked out) */
export const researchDish = (d: DishInfo): DishInfo => (d.roast ? { ...d, bases: d.bases.filter((b) => !b.includes) } : d)

export function useStage(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, guestsPart: GuestsPart, devicePart: DevicePart) {
  const { lang, say } = chatCore
  const { bills, entriesOf, menuBy, owing } = moneyCore
  const { ai } = shopCore
  const { changeQty, dish, loose, offFire, orders, sayOrder, setActive, shiftStock, space, stock, stockRef } = kitchenCore
  const { feedSeq, setFeed } = guestsPart
  const { phone } = devicePart
  // where the stage sits inside the full-window canvas
  const appRef = useRef<HTMLDivElement>(null)
  // (the 3D view's resolution once the frame pacer has stepped it down: the Canvas is given it, or it'd set its own back at every redraw)
  const pacedDpr = usePacedDpr()
  // (on a laptop's battery (or ?power=low): no more than a pixel per screen pixel (the owner's: unplugged, it froze at 2073x1354))
  const onBattery = useLowPower()
  const stageRef = useRef<HTMLDivElement>(null)
  const [frame, setFrame] = useState<Frame>({ cx: 0, cy: 0, w: 0, h: 0 })
  useEffect(() => {
    const app = appRef.current
    const stage = stageRef.current
    if (!app || !stage) return
    const measure = () => {
      const a = app.getBoundingClientRect()
      const s = stage.getBoundingClientRect()
      setFrame({ cx: s.left - a.left + s.width / 2, cy: s.top - a.top + s.height / 2, w: s.width, h: s.height })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(app)
    ro.observe(stage)
    return () => ro.disconnect()
    // (again as a phone's window grows to a computer's: on a phone there's no stage, only its card)
  }, [phone])
  // charcoal grill: burns down by itself at about the pace of real binchotan on a grill (a full bed lasts about an
  // hour and a half; a handful of fresh charcoal, 添炭, about a quarter of an hour more)
  // the charcoal isn't lit to begin with: add charcoal to start the fire
  // (`fire`: what's on the bed, 0..1 (fanned, up to 1.2): charcoal put on goes straight on it, it burns down, it's doused; `heat`: the fire's
  // heat, rising toward it as fresh charcoal catches (game/economy's heatStep), what the food's cooked by, the gauge shows, the coals glow by)
  const fire = useRef(0)
  const heat = useRef(0)
  // each table has its own fire: the player's test fire and the shop's
  const fireBy = useRef<Record<string, number>>({})
  const heatBy = useRef<Record<string, number>>({})
  const lastSpace = useRef(space)
  useLayoutEffect(() => {
    if (lastSpace.current === space) return
    fireBy.current[lastSpace.current] = fire.current
    heatBy.current[lastSpace.current] = heat.current
    fire.current = fireBy.current[space] ?? 0
    heat.current = heatBy.current[space] ?? 0
    setFireGauge(heat.current, fire.current)
    lastSpace.current = space
  }, [space])
  /** the fire put out once the shop's shut up for the night (item 270, the owner's: 「這有點誇張都關店了」: it burned on, red, all night): down to
   * nothing in about 40 s, the sticks left to go to ash; charcoal put on again (to cook something to try out) or the shop opened, and not */
  const dousing = useRef(false)
  useEffect(() => {
    const id = window.setInterval(() => {
      fire.current = Math.max(0, fire.current - FIRE_BURN_PER_TICK * GAME_SPEED.value - (dousing.current ? 0.005 : 0))
      // (item 1562: under the kitchen's cassette torch's flame, what's on the bed catches faster: game/kitchen/torch's torchHeatStep)
      heat.current = torchHeatStep(heat.current, fire.current, 0.2 * GAME_SPEED.value, TORCH.heating)
      setFireGauge(heat.current, fire.current)
    }, 200)
    return () => window.clearInterval(id)
  }, [])
  /** puts charcoal on (and pays for it), unless the fire is already at 100%: then nothing is added; returns whether it went on */
  /** a load of charcoal on the fire (the button, the chef), or `one` stick dragged on by hand */
  // (`sticks`: how many went on the bed (the 3D grill places them first; none when it's full, and then nothing is paid); left out (the 2D
  // grill, which has no bed), a portion)
  const addCharcoal = (sticks?: number, byHand = false, fromCrate = false) => {
    // (the bed full: told to the player putting it on by hand; the kitchen's own handful, with the shop open, just doesn't go on)
    if (!canAddCharcoal(fire.current) || sticks === 0) { if (!ai) say(UI[lang].charcoalFull); return false }
    // (a stick by hand comes out of the crate on the table, already taken from the sack when the crate was filled; a handful comes out of the
    // sack: none left there, none goes on. It was paid for as fuel when it was bought. The third cook's handful's out of the crate too)
    if (!byHand && !fromCrate) {
      const n = Math.ceil(sticks ?? STICKS_PER_PORTION)
      if ((stockRef.current[CHARCOAL] ?? 0) < n) { say(tl(lang, '木炭用完了，到庫存的耗材訂木炭', '炭が切れた。在庫の消耗品から注文を', 'Out of charcoal: order some from the stock’s supplies')); return false }
      shiftStock({ [CHARCOAL]: -n })
    }
    const { boost } = coalCharge(sticks ?? STICKS_PER_PORTION, byHand)
    dousing.current = false
    // (the flames up for a few seconds as it catches: tall lighting a cold bed, less over one already burning (item 276))
    FIRE_FLARE.catch = Math.max(FIRE_FLARE.catch, fire.current < 0.1 ? 1 : 0.5)
    fire.current = afterCharcoal(fire.current, boost)
    setFireGauge(heat.current, fire.current)
    return true
  }
  // a phone has no 3D view: a card says the game isn't open on phones yet (PhoneClosed)
  // (by the screen's size: a tablet, touch screen or not, keeps the 3D grill)
  const flatGrill = phone && !!dish.roast
  const sceneOffFire = (n: number, now: number) => { offFire.current = n; loose.current = now }
  const sceneNotice = (what: 'notCooked' | 'burnt' | 'waste' | 'fireFull' | 'offTable' | 'heapFull' | 'needSkewer' | 'binBurnt') => say(what === 'fireFull' ? UI[lang].fireFull(FIRE_CAPACITY) : UI[lang][what])
  const sceneOrder = (id: string, guest?: number, reuse = false) => {
    const ok = changeQty(id, 1, reuse)
    // (a customer's side (the miso soup or the sake with their dishes) on their bill, at its price, as their dishes are: paid at the till as
    // they go, given back if it never came (item 203: booked into the takings, never on the bill))
    if (ok && guest && ai) {
      const price = (dish.bases.find((b) => b.id === id) ?? dish.items.find((i) => i.id === id))?.price ?? 0
      const tabs = (bills.current[dish.id] ??= {})
      let t = tabs[guest]
      if (!t) { t = tabs[guest] = { paid: 0, parts: 0, atTill: true }; owing.current.add(t) }
      if (price) (t.side ??= []).push({ id, price })
    }
    // a customer's order is written onto the menu below, so you see it come in
    if (ok && guest) {
      const key = ++feedSeq.current
      setFeed((f) => [...f.slice(-2), { key, id, guest }])
      const it = findItem(dish, id)
      sayOrder(guest, id, it ? nameIn(lang, it) : id)
      window.setTimeout(() => setFeed((f) => f.filter((x) => x.key !== key)), 3200)
    }
    return ok
  }
  const base = orderedBase(dish, orders[dish.id])
  /** the menu board while open: the dishes on the menu (soups and bowls among the dark tags), at their prices */
  const menuDish = (d: DishInfo): DishInfo => {
    const asItem = (e: Entry) => ({ ...(findItem(d, e.parts[0].id) as object), id: e.key, name: e.name, ja: e.ja,
      en: e.parts.length === 1 ? partEn(findItem(d, e.parts[0].id)?.en, e.parts[0].dabs, d.roast ? 'grill' : 'plain', e.parts[0].id) : undefined,
      price: e.price, icon: e.parts[0].id, pic: dishOf(e), includes: undefined, max: undefined })
    const isBase = (e: Entry) => d.bases.some((b) => b.id === e.parts[0].id)
    return { ...d, bases: entriesOf(d.id).filter(isBase).map(asItem) as DishInfo['bases'],
      items: entriesOf(d.id).filter((e) => !isBase(e)).map(asItem) as DishInfo['items'] }
  }
  /** how many of each dish on the menu could be made from what's in stock */
  // (this and the three restocks' sums below kept from one drawing of the page to the next while the menu and the stock they're worked out
  // from are the same: with the shop open the page is drawn again two or three times a second (the ledger, the talk, the customers), and
  // working these out anew each time was most of what the page's own drawing took, built: 1.8 of 2.75 ms a second. Both are game/economy's,
  // worked out from what they're given and nothing else)
  const entryStockNow = useMemo(() => Object.fromEntries((menuBy[dish.id] ?? []).map((e) =>
    [e.key, portionsLeft(e, stock)])), [dish, menuBy, stock])
  /** what each of the three ways to restock all at once would cost now (the menu board's and the stock's buttons) */
  // (item 1737: at the day's market prices (game/money/market), as chef's restock pays them; the day read off the clock, drawn again only as it turns)
  const day = useClock(marketDay)
  const restockCostNow = useMemo(() => {
    const price = pricesOn(day)
    return { avg: averageOrder(dish, stock, price).cost, each: eachOrder(dish, 5, stock, price).cost, full: topUpOrder(dish, stock, undefined, price).cost }
  }, [dish, stock, day])
  // dev only: mirror what's on screen into the open Blender (vite.config.ts -> blender/open_live.py)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const state = {
      dish: dish.id,
      blend: `${dish.id}.blend`,
      items: ITEM_IDS[dish.id],
      selected: Object.entries(servings(dish, orders[dish.id])).filter(([, n]) => n > 0).map(([id]) => id),
      hide: base?.hide ?? [],
      focusY: dish.focusY,
      camera: { position: CAMERA_POSITION, fov: CAMERA_FOV },
    }
    fetch('/__canteen/state', { method: 'POST', body: JSON.stringify(state) }).catch(() => {
      // Blender sync is a convenience; the page works without it
    })
  }, [dish, base, orders])
  // ← / → switch dishes, like the carousel arrows (but leave the 火候 slider its own arrow keys)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.target instanceof HTMLInputElement) return
      if (document.querySelector('.welcome')) return
      const n = DISHES.length
      if (e.key === 'ArrowLeft') setActive((i) => (i - 1 + n) % n)
      if (e.key === 'ArrowRight') setActive((i) => (i + 1) % n)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setActive])
  return { addCharcoal, appRef, dousing, entryStockNow, fire, flatGrill, frame, heat, menuDish, onBattery, pacedDpr, restockCostNow, sceneNotice, sceneOffFire, sceneOrder, stageRef }
}
export type StagePart = ReturnType<typeof useStage>
