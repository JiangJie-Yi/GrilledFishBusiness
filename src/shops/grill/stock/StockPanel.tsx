import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { deliverySays } from '@/data/deliveryText'
import { coming } from '@/game/stock/deliveries'
import { supplyRows } from '@/game/stock/supplyTable'
import { tablewareList, traysAt } from '@/game/service/tableware'
import { LOADS, USES, POWER_BASE, POWER_TIERS, WATER_TIERS, GAS_BASE, GAS_TIERS, BILL_DAYS, type Meter, type Use } from '@/game/money/utilities'
import { GAS_BURNERS, type GasId } from '@/game/kitchen/gas'
import { YEN } from '@/data/osaka'
import { createPortal } from 'react-dom'
import { nameIn, tl, type Lang } from '@/data/i18n'
import type { Dish } from '@/data/menu'
import { SeasoningArt } from '@/ui/art/SeasoningArt'
import { SEASONINGS, SEASON_COST, type Seasoning } from '@/data/recipes'
import { STORAGES, stockLabelOf, stockNameOf, storageName, storageOf, type Storage } from '@/data/storage'
import { CUTS, DEAR_PAR, PAR, STOCK_CAP, dearGood, inPacks, keepsDry, packOf, roomFor } from '@/game/money/economy'
import { goOf, RICE_KEPT } from '@/game/kitchen/riceBin'
import { riceInBin, sacksSewn } from '@/shops/grill/kitchen/riceStore'
import { freshGrade, keepsFor } from '@/game/stock/freshness'
import { lotGrades, type Lot } from '@/game/stock/lots'
import { BATTER, EGG, FRYOIL, GARNISH_GOODS, GARNISH_PAR, NORI, SEASON_PAR, SHISO, seasonId, supplyName } from '@/game/stock/supplies'
import { FitLine } from '@/ui/kit/FitLine'
import { Glyph } from '@/ui/art/GameIcons'
import { FoodArt } from '@/ui/art/FoodArt'
import { HABITAT } from '@/ui/art/CuteFood'
import type { Restock } from '@/ui/panels/Menu'
import { FREEZER_TEMP } from '@/shops/grill/decor/Decor'
import { GRILL_SEATS, KAKUBAT, PLATE_COUNT, SERVICE, WARE } from '@/shops/grill/bar'
import { WARE_ALL, type WareKind } from '@/game/service/ware'
import { DrinkStockBody } from './DrinkStockPanel'
import { OnOrderLine, OnTheWay } from './OnTheWay'
import { useOrders } from './onOrder'
import { SupplyTable } from './SupplyTable'
import { supplyNow, supplyState } from './supplyNow'
import { frostSound, usePanelSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'
import { MoneyCount } from '@/ui/kit/SpendFx'
import { spent } from '@/ui/kit/spend'
import { dayTrend } from '@/game/money/market'
import type { GlyphId } from '@/ui/art/glyphs'
import { money, moneyFine } from '@/data/currency'

/** the stock panel's tabs: the freezer, the fridge (the cupboards' under the cook table), the larder at room temperature, the drinks, and what
 * isn't food (the charcoal); each with its picture before its name (item 1610, the owner's 「Button 都要加入 icon」): a snowflake, the fridge's
 * two doors, a sack tied at its neck, a bottle, a bowl and its chopsticks, the supplies' box */
export type StockTab = Storage | 'drinks' | 'tableware' | 'supplies'
const TABS: { id: StockTab; zh: string; ja: string; en: string; icon: GlyphId }[] = [
  { id: 'frozen', zh: '冷凍櫃', ja: '冷凍庫', en: 'Freezer', icon: 'snow' },
  { id: 'chilled', zh: '冷藏櫃', ja: '冷蔵庫', en: 'Fridge', icon: 'fridge' },
  { id: 'ambient', zh: '常溫區', ja: '常温', en: 'Larder', icon: 'sack' },
  { id: 'drinks', zh: '飲料', ja: 'ドリンク', en: 'Drinks', icon: 'bottle' },
  { id: 'tableware', zh: '餐具', ja: '食器', en: 'Tableware', icon: 'bowl' },
  { id: 'supplies', zh: '耗材', ja: '消耗品', en: 'Supplies', icon: 'box' },
]

/** (item 1610) the three restocks' pictures: up to the average, five more of each, everything filled */
const RESTOCK_ICON: Record<Restock, GlyphId> = { avg: 'arrowU', each: 'plus', full: 'box' }

/** each seasoning's picture as the panel draws it: its own vessel (ui/SeasoningArt) */
function SeasonIcon({ k }: { k: Seasoning }) {
  return <SeasoningArt k={k} className="season-icon" />
}

type Props = {
  lang: Lang
  tab: StockTab
  onTab: (t: StockTab) => void
  /** one thing asked for from the room (the sake barrels: the sake), brought into view and lit a moment; `n` new each time it's asked */
  focus?: { id: string; n: number } | null
  /** the water and power so far this month (game/utilities), shown in the title bar */
  meter?: Meter
  /** the shop's foods (the researching board's: its bases and items) */
  dish: Dish
  stock: Record<string, number>
  fresh: Record<string, number>
  /** each food's lots, as bought (game/lots): the card shows how many portions are at each freshness */
  lots?: Record<string, Lot[]>
  cash: number
  /** (item 1645) what may be spent on stock, past nought on the suppliers' credit (game/money/economy's stockBudget): the tabs' buttons go
   * by it, the cash shown at the top as it is */
  budget?: number
  /** what one costs to buy in (a food's portion, a seasoning's dose): today's, at the day's market (item 1737, game/money/market) */
  unitCost: (id: string) => number
  /** (item 1737) what one usually costs (economy's costOf): today's said against it, 漲 or 跌 */
  usualCost?: (id: string) => number
  /** researching at the grill: a click on a food takes one out to try, a right-click puts one back */
  research: boolean
  quantities: Record<string, number>
  onAdd: (id: string) => void
  onRemove: (id: string) => void
  onClear: () => void
  /** (item 1737: each buy says what it paid, nought if nothing was bought: the button's float of the sum, or its shake) */
  onBuy: (id: string, n: number) => number | void
  /** a food's spoiled portions thrown out (item 203) */
  onToss?: (id: string) => void
  onRestock: (how: Restock) => number | void
  restockCost: Record<Restock, number>
  /** (item 1973) packs of any of the supplies bought (game/stock/supplyTable): eight of these there were, one a kind */
  onBuySupply: (id: string, packs: number) => number | void
  onClose: () => void
}

/**
 * The stock (庫存): everything the shop keeps, seen at any time from the little fridge top right (the owner's), in five: the freezer, the
 * fridge, the larder at room temperature (each with its food, and the fridge and the larder with the seasonings kept there: the sauces cold,
 * the dry ones not), the drinks (the fridges by the wall and the back stock behind them), the tableware, and the supplies (item 1973: all the shop
 * uses up, in one table: ./SupplyTable). Each thing's how many, how fresh, what it costs, and buttons to buy more; researching, a food's
 * clicked to take one out to try. Docked at the right as the other panels are.
 */
export function StockPanel(p: Props) {
  const { lang, tab, onTab, cash, onClose } = p
  // (item 1645: the tabs' buttons by what may be spent on stock, on credit past nought)
  const buyP = p.budget === undefined ? p : { ...p, cash: p.budget }
  // (the crate and the sack move while it's open: the fire, the chef)
  const [, tick] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 500)
    return () => window.clearInterval(t)
  }, [])
  // (item 1362: not what's made of the shop's own food (the fries, the tempura): no card of their own, what they're made of has)
  const foods = [...p.dish.bases.filter((b) => !b.includes), ...p.dish.items.filter((it) => !it.madeOf)]
  useEffect(() => {
    if (!p.focus) return
    const id = p.focus.id
    const t = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`.stock-panel [data-id="${id}"]`)
      if (!el) return
      el.scrollIntoView({ block: 'center', behavior: 'smooth' })
      el.classList.remove('is-focus')
      void el.offsetWidth
      el.classList.add('is-focus')
    }, 80)
    return () => window.clearTimeout(t)
  }, [p.focus, tab])
  /** how many in a tab are out (or spoiled): a red mark on the tab */
  const warn = (t: StockTab) => {
    if (t === 'supplies') return supplyRows().filter((r) => supplyState(r, supplyNow(r.id, p.stock, lang)) === 'out').length
    if (t === 'drinks' || t === 'tableware') return 0
    const zone = foods.filter((x) => storageOf(x.id) === t).filter((x) => (p.stock[x.id] ?? 0) <= 0 || freshGrade(p.fresh[x.id] ?? 100) === 'spoiled').length
    const seas = SEASONINGS.filter((k) => storageOf(seasonId(k)) === t && (p.stock[seasonId(k)] ?? 0) <= 0).length
    return zone + seas
  }
  // (slid off to the right by the handle on its left edge, all but the handle and its upright name, which bring it back (the owner's); opened
  // again, or sent to a tab or a thing by a click in the room, it's out)
  const [tucked, setTucked] = useState(false)
  // (out again as its tab or what's asked for changes: put right while it's being drawn, by what it was last drawn for, not by an effect
  // after it, which drew the panel once more each time)
  const [drawnFor, setDrawnFor] = useState<{ tab: StockTab; focus: Props['focus'] }>({ tab, focus: p.focus })
  if (drawnFor.tab !== tab || drawnFor.focus !== p.focus) {
    setDrawnFor({ tab, focus: p.focus })
    setTucked(false)
  }
  usePanelSound(!tucked)
  // (to the freezer's tab: the soft breath of its seal and a tick of ice)
  const tabWas = useRef(tab)
  useEffect(() => { if (tab === 'frozen' && tabWas.current !== 'frozen') frostSound(); tabWas.current = tab }, [tab])
  const panel = useRef<HTMLElement>(null)
  const handle = useRef<HTMLButtonElement>(null)
  // (the handle at the middle of the panel's height, however tall its tab makes it)
  useLayoutEffect(() => {
    const el = panel.current, h = handle.current
    if (el && h) h.style.top = `${el.offsetTop + el.offsetHeight / 2}px`
  })
  const tuckLabel = tucked ? tl(lang, '展開庫存', '在庫を開く', 'Show stock') : tl(lang, '收起庫存', '在庫をしまう', 'Hide stock')
  return createPortal(
    <>
      <h2 className={`dock-title${tucked ? ' is-tucked' : ''}`} aria-hidden="true" onClick={tucked ? () => setTucked(false) : undefined}>
        {tl(lang, '庫存', '在庫', 'Stock')}<small lang="en">STOCK</small>
      </h2>
      <button ref={handle} type="button" className={`dock-handle stock-handle${tab === 'supplies' ? ' is-wide' : ''}${tucked ? ' is-tucked' : ''}`} onClick={() => setTucked((v) => !v)}
        aria-expanded={!tucked} aria-label={tuckLabel} title={tuckLabel}>
        <svg viewBox="0 0 10 18" aria-hidden="true"><path d={tucked ? 'M7 3 L3 9 L7 15' : 'M3 3 L7 9 L3 15'} /></svg>
      </button>
      <section ref={panel} className={`drink-stock stock-panel${tab === 'supplies' ? ' is-wide' : ''}${tucked ? ' is-tucked' : ''}${tab === 'frozen' ? ' is-frozen' : tab === 'chilled' || tab === 'drinks' ? ' is-cool' : ''}`} role="dialog" aria-label={tl(lang, '庫存', '在庫', 'Stock')} inert={tucked}>
        <header className="drink-stock-head">
          <b>{tl(lang, '庫存', '在庫', 'Stock')}</b>
          {p.meter && <MeterChip lang={lang} meter={p.meter} />}
          {/* (item 1737: counting down to what's left as something's bought, a flash of red) */}
          <span className="drink-stock-cash">{tl(lang, '現金', '現金', 'Cash')} <MoneyCount className="money" value={cash} /></span>
          <button type="button" className="panel-x" onClick={onClose} aria-label={tl(lang, '關閉', '閉じる', 'Close')}>×</button>
        </header>
        <nav className="stock-tabs" role="tablist">
          {TABS.map((t) => {
            const n = warn(t.id)
            return (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`stock-tab is-${t.id}${tab === t.id ? ' is-on' : ''}`}
                onClick={() => onTab(t.id)}>
                <Glyph id={t.icon} size={14} />{tl(lang, t.zh, t.ja, t.en)}{n > 0 && <i aria-label={tl(lang, `${n} 樣缺貨`, `${n}品切れ`, `${n} out`)}>{n}</i>}
              </button>
            )
          })}
        </nav>
        {/* (item 1977: what's on its way; not on the tableware's, none of it bought here) */}
        {tab !== 'tableware' && <OnTheWay lang={lang} />}
        {tab === 'drinks' ? <DrinkStockBody lang={lang} /> : tab === 'supplies' ? <SupplyTable lang={lang} stock={p.stock} cash={buyP.cash} onBuySupply={p.onBuySupply} /> : tab === 'tableware' ? <Tableware lang={lang} /> : <Foods {...buyP} zone={tab} foods={foods} />}
      </section>
    </>,
    document.body,
  )
}

// (item 1370, the owner's 「後面會標註是淡水、深海...」: what's from the water says which waters after its name, on the name's line: the three
// its card's band is drawn as (item 1286's 深海、淡水、養殖); a field's, the soil's, the board's, none)
// (in English short words: the longest names (Blackthroat Seaperch) still fit their line with it; Fresh would read as not frozen)
const WATERS = { deep: ['深海', '深海', 'Sea'], fresh: ['淡水', '淡水', 'River'], farmed: ['養殖', '養殖', 'Farmed'] } as const
function Waters({ id, lang }: { id: string; lang: Lang }) {
  const h = HABITAT[id]
  if (h !== 'deep' && h !== 'fresh' && h !== 'farmed') return null
  const [zh, ja, en] = WATERS[h]
  return <span className={`chiller-waters is-${h}`}>{tl(lang, zh, ja, en)}</span>
}

/** a food tab: the food kept there, and the seasonings kept there; its foot, what's out to try (researching) and the three ways to restock */
/**
 * (item 1695) A card's stock, read at a glance: the count big, what it means beside it (out, under the usual stock, enough, no more room), a bar
 * filled to the usual stock it's topped up to (full once there's that much, its colour the same meaning), and under it the cost and that usual
 * stock, so the bar says what it's against. One line each, never wrapped (FitLine where the words run long).
 */
type MeterState = 'out' | 'low' | 'ok' | 'full'
const METER_SAYS: Record<MeterState, [string, string, string]> = {
  out: ['缺貨', '品切れ', 'Out'], low: ['偏少', '少なめ', 'Low'], ok: ['夠用', '十分', 'OK'], full: ['滿載', '満杯', 'Full'],
}
function StockMeter({ lang, have, due = 0, par, state, unit, cost }: { lang: Lang; have: number; /** (item 1977) how many more are on their way */ due?: number; par: number; state: MeterState; unit: string; cost: ReactNode }) {
  const at = Math.min(100, (have / Math.max(1, par)) * 100)
  return (
    <span className={`chiller-stock is-${state}`} aria-hidden="true">
      <span className="chiller-stock-row">
        <span className="chiller-stock-label">{tl(lang, '庫存', '在庫', 'Stock')}</span>
        <b className="chiller-stock-num">{have}</b>
        {unit && <span className="chiller-stock-unit">{unit}</span>}
        <span className="chiller-stock-tag">{tl(lang, ...METER_SAYS[state])}</span>
      </span>
      {/* (item 1977: and in a paler stretch after it, what's ordered) */}
      <span className="chiller-stock-bar"><i style={{ width: `${at}%` }} />{due > 0 && <i className="is-due" style={{ width: `${Math.min(100 - at, (due / Math.max(1, par)) * 100)}%` }} />}</span>
      <span className="chiller-stock-foot">
        {cost}
        <small>{tl(lang, `平常備 ${par}`, `通常 ${par}`, `Usual ${par}`)}</small>
      </span>
    </span>
  )
}

function Foods(p: Props & { zone: Storage; foods: Dish['items'] }) {
  const { lang, zone, stock, cash, research } = p
  // (item 1977: what's on its way, each good's: what a card's own buttons order goes by it too)
  const orders = useOrders(), way = useMemo(() => coming(orders), [orders])
  const [nudge, setNudge] = useState<{ id: string; k: number } | null>(null)
  const st = STORAGES.find((s) => s.id === zone)!
  const goods = p.foods.filter((x) => storageOf(x.id) === zone)
  const seasonings = SEASONINGS.filter((k) => storageOf(seasonId(k)) === zone)
  const count = p.foods.reduce((n, x) => n + (p.quantities[x.id] ?? 0), 0)
  /** why its 補 does nothing: enough there, or (item 1977) what's wanting ordered already */
  const enough = (ordered: boolean) => (ordered ? deliverySays(lang).allComing : tl(lang, '已經夠了', '十分あります', 'Enough already'))
  const bin = (x: Dish['items'][number]) => {
    const n = p.quantities[x.id] ?? 0
    const name = stockNameOf(x.id, lang) ?? nameIn(lang, x)
    // (what's in it on a line of its own under its name (item 1309): in brackets after the name it was cut off, the name's line too narrow)
    const kept = stockLabelOf(x.id, lang)
    // (item 1362: what's been cut of it for a dish and not used yet (a sweet potato's slices for the tempura, four to one), said under its name)
    const cut = Object.entries(CUTS).find(([, c]) => c.from === x.id)
    const cutLeft = cut ? Math.floor(stock[cut[0]] ?? 0) : 0
    const cost = p.unitCost(x.id)
    const have = stock[x.id] ?? 0
    const out = have <= 0
    // (what's bought by the pack (the rice: a bag cooks a pot of ten portions) is ordered in whole bags, and doesn't go off)
    const pack = packOf(x.id)
    // (item 1952: the rice's own: two sacks' worth, the bin's with it)
    const rice = x.id === 'Onigiri'
    // (item 2024: a dear one (the lobster, the kinki): one's kept, bought one at a time, what it costs on the button itself)
    const dear = dearGood(x.id), days = dear ? Math.round((keepsFor(x.id) / 24) * 10) / 10 : 0
    const par = rice ? RICE_KEPT : dear ? DEAR_PAR : Math.max(PAR, pack)
    const due = way[x.id] ?? 0
    const need = inPacks(x.id, par - have - due)
    // (no buying past the room there is (STOCK_CAP): a button's off once it's full; what's asked for past it isn't bought)
    const room = roomFor(x.id, have + due)
    const full = room <= 0
    const can = (k: number) => k > 0 && room > 0 && cash >= cost * Math.min(k, room)
    // (item 1737: what it paid rising out of the button; one that can't buy shakes)
    const buy = (k: number) => (e: MouseEvent<HTMLElement>) => { e.stopPropagation(); e.preventDefault(); spent(e, can(k) && p.onBuy(x.id, k)) }
    // (item 1737: today's price, against the usual: 漲 or 跌 beside it past SAID_AT, the usual and how far off in its tip)
    const usual = p.usualCost?.(x.id) ?? cost
    const { trend, by } = dayTrend(cost, usual)
    const pct = Math.round(Math.abs(by) * 100)
    const priceTip = trend === 'same'
      ? tl(lang, `平常 ${money(usual * pack)}，今天跟平常差不多`, `通常 ${money(usual * pack)}、今日はいつも通り`, `Usually ${money(usual * pack)}; about the same today`)
      : trend === 'up'
        ? tl(lang, `平常 ${money(usual * pack)}，今天比平常貴 ${pct}%`, `通常 ${money(usual * pack)}、今日は ${pct}% 高い`, `Usually ${money(usual * pack)}; ${pct}% dearer today`)
        : tl(lang, `平常 ${money(usual * pack)}，今天比平常便宜 ${pct}%`, `通常 ${money(usual * pack)}、今日は ${pct}% 安い`, `Usually ${money(usual * pack)}; ${pct}% cheaper today`)
    const f = Math.round(p.fresh[x.id] ?? 100)
    const grade = freshGrade(f)
    return (
      <div key={x.id} role={research ? 'button' : undefined} tabIndex={research ? 0 : undefined} aria-pressed={research ? n > 0 : undefined} data-id={x.id}
        className={`chiller-bin${out ? ' is-out' : ''}${n > 0 ? ' is-taken' : ''}${nudge?.id === x.id ? ' is-nudged' : ''}${research ? '' : ' is-still'}`}
        aria-label={`${name}，${tl(lang, '庫存', '在庫', 'Stock')} ${have}${n ? `，${tl(lang, '試', '試', 'Try')}×${n}` : ''}`}
        onClick={() => { if (!research) return; if (out) setNudge({ id: x.id, k: Date.now() }); else p.onAdd(x.id) }}
        onAnimationEnd={(e) => { if (e.animationName === 'bin-nudge') setNudge(null) }}
        onContextMenu={(e) => { e.preventDefault(); if (research) p.onRemove(x.id) }}
        onKeyDown={(e) => { if (research && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.onAdd(x.id) } }}>
        <span className="chiller-bin-head">
          <FoodArt id={pack > 1 ? 'RiceBag' : x.id} store={storageOf(x.id)} band />
          <FitLine className="chiller-bin-name">{kept?.name ?? name}<Waters id={x.id} lang={lang} /></FitLine>
          {n > 0 && <span key={n} className="chiller-taken" aria-hidden="true">{tl(lang, '試', '試', 'Try')}×{n}</span>}
          {kept?.has && <FitLine className="chiller-bin-has" min={8}>{kept.has}</FitLine>}
          {rice && <FitLine className="chiller-bin-has" min={8}>{tl(lang, `桶裡 ${goOf(riceInBin())} 合・沒開的 ${sacksSewn()} 袋`, `米びつ ${goOf(riceInBin())}合・未開封 ${sacksSewn()}袋`, `${goOf(riceInBin())} cups in the bin · ${sacksSewn()} unopened`)}</FitLine>}
          {cutLeft > 0 && <FitLine className="chiller-bin-has" min={8}>{tl(lang, `已切 ${cutLeft} 片（天婦羅用）`, `切り置き ${cutLeft}枚（天ぷら用）`, `${cutLeft} sliced (for tempura)`)}</FitLine>}
        </span>
        {/* (its English under it, for the Chinese and Japanese: in English it'd only say the name again, so its line's left blank, the card
            as tall as the others) */}
        {x.en && <span className="chiller-bin-en" lang="en" aria-hidden={lang === 'en' || undefined}>{lang === 'en' ? ' ' : stockLabelOf(x.id, 'en')?.name ?? x.en}</span>}
        {/* (item 1695, the owner's 「庫存呈現不是很清楚」: the count said twice (庫存容量 3/100 over its bar, 庫存 3 under it), small, the bar
            against the room of 100 all but empty whatever's in: now one line, the count big with what it means beside it (out, low, enough,
            full), the bar against the usual stock (PAR) it's filled up to, and that usual stock said under it with the cost) */}
        <StockMeter lang={lang} have={have} due={due} par={par} state={out ? 'out' : roomFor(x.id, have) <= 0 ? 'full' : have < par ? 'low' : 'ok'}
          unit={pack > 1 ? tl(lang, '份', '人前', '') : tl(lang, '份', '個', '')}
          cost={<small className="chiller-day-price" title={pack > 1 ? `${tl(lang, `一袋 ${pack} 份`, `1袋 ${pack}人前`, `${pack} a bag`)}，${priceTip}` : priceTip}>
            <FitLine min={8}>{tl(lang, '今日', '本日', 'Today')} <em>{money(cost * pack)}</em>{trend !== 'same' && <i className={`chiller-trend is-${trend}`}>{trend === 'up' ? tl(lang, '漲', '高', 'up') : tl(lang, '跌', '安', 'down')}</i>}</FitLine>
          </small>} />
        <OnOrderLine lang={lang} orders={orders} id={x.id} n={due} />
        {!out && !keepsDry(x.id) && (
          <span className={`chiller-fresh is-${grade}`} aria-hidden="true" title={grade === 'spoiled'
            ? tl(lang, `鮮度 ${f}%：已經壞了，不可食用（做出來很難吃，客人吃了容易拉肚子）`, `鮮度 ${f}%：傷んでいて食べられない（まずく、客がお腹を壊しやすい）`, `Freshness ${f}%: spoiled, not fit to eat (it tastes bad, and may well upset a customer's stomach)`)
            : tl(lang, `鮮度 ${f}%：越不新鮮，做出來越不好吃`, `鮮度 ${f}%：鮮度が落ちると味も落ちる`, `Freshness ${f}%: the staler, the less tasty`)}>
            <svg viewBox="0 0 16 16"><path d="M13.5 2.5C7 2.5 3 5.5 3 10c0 1.3.4 2.4 1 3.2C5 9.5 7.5 7 11 5.5 8 7.5 6 10 5.2 13.6 6 14 7 14 8 14c4 0 5.5-4.5 5.5-11.5z" /></svg>
            <span className="chiller-fresh-bar"><i style={{ width: `${f}%` }} /></span>
            <em>{grade === 'spoiled' ? tl(lang, '不可食用', '食用不可', 'Spoiled') : `${f}%`}</em>
            {/* (the spoiled thrown out, at a click (item 203: they couldn't be got rid of), their cost a loss in the food line) */}
            {grade === 'spoiled' && p.onToss && (() => {
              const bad = lotGrades(p.lots?.[x.id]).spoiled
              return bad > 0 && (
                <span role="button" tabIndex={-1} className="chiller-toss"
                  title={tl(lang, `丟掉壞掉的 ${bad} 份（${money(cost * bad)} 記成食材損耗）`, `傷んだ ${bad} 個を処分（${money(cost * bad)} を食材の損失に）`, `Throw out the ${bad} spoiled (${money(cost * bad)}, a loss on food)`)}
                  onClick={(e) => { e.stopPropagation(); e.preventDefault(); p.onToss?.(x.id) }}>{tl(lang, '丟掉', '処分', 'Toss')}</span>
              )
            })()}
          </span>
        )}
        {!out && !keepsDry(x.id) && <LotStrip lang={lang} lots={p.lots?.[x.id]} />}
        <span className="chiller-buy">
          {pack > 1 ? <>
            <span role="button" tabIndex={-1} className={`chiller-btn${can(pack) ? '' : ' is-off'}`} title={tl(lang, `叫 1 袋（${pack} 份）`, `1袋仕入れる（${pack}人前）`, `Order a bag (${pack})`)} onClick={buy(pack)}>{tl(lang, '+1袋', '+1袋', '+1 bag')}</span>
            <span role="button" tabIndex={-1} className={`chiller-btn${can(2 * pack) ? '' : ' is-off'}`} title={tl(lang, `叫 2 袋（${2 * pack} 份）`, `2袋仕入れる`, `Order 2 bags`)} onClick={buy(2 * pack)}>{tl(lang, '+2袋', '+2袋', '+2')}</span>
          </> : dear ? (
            <span role="button" tabIndex={-1} className={`chiller-btn chiller-fill chiller-dear${can(1) ? '' : ' is-off'}`} onClick={buy(1)}
              title={tl(lang, `貴的食材一次叫一尾，不跟著一鍵補貨進來。放得住約 ${days} 天，壞了就整尾賠掉`, `高い食材は1尾ずつ。まとめ補充では入りません。日持ちは約${days}日、傷めば丸ごと損`, `Dear goods come one at a time, never with a restock. It keeps about ${days} days; spoiled, the whole of it is lost`)}>
              <FitLine min={8}>{tl(lang, `叫 1 尾 ${money(cost)}`, `1尾 ${money(cost)}`, `Order 1, ${money(cost)}`)}</FitLine></span>
          ) : <>
            <span role="button" tabIndex={-1} className={`chiller-btn${can(1) ? '' : ' is-off'}`}
              title={full ? tl(lang, `放滿了（最多 ${STOCK_CAP} 份）`, `満杯（最大 ${STOCK_CAP}）`, `Full (${STOCK_CAP} at most)`) : tl(lang, '叫 1 份', '1つ仕入れる', 'Order 1')} onClick={buy(1)}>+1</span>
            <span role="button" tabIndex={-1} className={`chiller-btn${can(10) ? '' : ' is-off'}`}
              title={full ? tl(lang, `放滿了（最多 ${STOCK_CAP} 份）`, `満杯（最大 ${STOCK_CAP}）`, `Full (${STOCK_CAP} at most)`)
                : room < 10 ? tl(lang, `只放得下 ${room} 份`, `あと ${room} しか入らない`, `Room for ${room} only`) : tl(lang, '叫 10 份', '10個仕入れる', 'Order 10')} onClick={buy(10)}>+10</span>
          </>}
          {!dear && <span role="button" tabIndex={-1} className={`chiller-btn chiller-fill${can(need) ? '' : ' is-off'}`}
            title={need ? tl(lang, `補到 ${par} 份（${need} 份，${money(cost * need)}）`, `${par}まで補充（${need}）`, `Fill up to ${par} (${need}, ${money(cost * need)})`) : enough(due > 0 && have < par)}
            onClick={buy(need)}>{tl(lang, '補', '補', '+')}</span>}
        </span>
      </div>
    )
  }
  /** a garnish kept to its usual stock (game/supplies GARNISH): the nori by the sheet, one round every onigiri; the eggs (item 461) and the
   * frying oil (item 469) as the kitchen's dishes use them; its picture, and what one of it is called (片, 顆, 份) */
  const GARNISH_LOOK: Record<string, { art: string; store: 'chilled' | 'ambient'; unit: [string, string, string]; each: [string, string, string] }> = {
    [NORI]: { art: 'Nori', store: 'ambient', unit: [' 片', '枚', ''], each: ['每片', '1枚', 'Each'] },
    [EGG]: { art: 'Egg', store: 'chilled', unit: [' 顆', '個', ''], each: ['每顆', '1個', 'Each'] },
    [FRYOIL]: { art: 'FryOil', store: 'ambient', unit: [' 份', '回分', ''], each: ['每份', '1回分', 'Each'] },
    // (item 1362: the tempura's shiso leaves and its batter's flour)
    [SHISO]: { art: 'Shiso', store: 'chilled', unit: [' 片', '枚', ''], each: ['每片', '1枚', 'Each'] },
    [BATTER]: { art: 'Batter', store: 'ambient', unit: [' 份', '回分', ''], each: ['每份', '1回分', 'Each'] },
  }
  const garnishBin = (id: string) => {
    const look = GARNISH_LOOK[id], par = GARNISH_PAR[id], unitCost = GARNISH_GOODS.find((g) => g.id === id)?.cost ?? 0
    const have = stock[id] ?? 0, due = way[id] ?? 0
    const out = have <= 0
    const need = Math.max(0, par - have - due)
    const can = (n: number) => n > 0 && cash >= unitCost * n
    const buy = (n: number) => (e: MouseEvent<HTMLElement>) => { e.stopPropagation(); spent(e, can(n) && p.onBuy(id, n)) }
    const unit = tl(lang, ...look.unit)
    return (
      <div key={id} className={`chiller-bin season-bin is-still${out ? ' is-out' : ''}`} aria-label={`${supplyName(id, lang)}，${tl(lang, '庫存', '在庫', 'Stock')} ${have}`}>
        <span className="chiller-bin-head"><FoodArt id={look.art} store={look.store} band /><FitLine className="chiller-bin-name">{supplyName(id, lang)}<Waters id={look.art} lang={lang} /></FitLine></span>
        <StockMeter lang={lang} have={have} due={due} par={par} state={out ? 'out' : have < par / 3 ? 'low' : 'ok'} unit={unit.trim()}
          cost={<small>{tl(lang, ...look.each)} <em>{unitCost}</em></small>} />
        <OnOrderLine lang={lang} orders={orders} id={id} n={due} />
        <span className="chiller-buy season-buy">
          <span role="button" tabIndex={-1} className={`chiller-btn${can(10) ? '' : ' is-off'}`} title={tl(lang, `叫 10${unit.trim()}`, `10${unit.trim()}仕入れる`, 'Order 10')} onClick={buy(10)}>+10</span>
          <span role="button" tabIndex={-1} className={`chiller-btn chiller-fill${can(need) ? '' : ' is-off'}`}
            title={need ? tl(lang, `補到 ${par}${unit}（${money(unitCost * need)}）`, `${par}${unit.trim()}まで補充`, `Fill up to ${par} (${money(unitCost * need)})`) : enough(due > 0 && have < par)}
            onClick={buy(need)}>{tl(lang, '補', '補', '+')}</span>
        </span>
      </div>
    )
  }
  const seasonBin = (k: Seasoning) => {
    const id = seasonId(k)
    const have = stock[id] ?? 0, due = way[id] ?? 0
    const out = have <= 0
    const need = Math.max(0, SEASON_PAR - have - due)
    const cost = SEASON_COST[k]
    const can = (n: number) => n > 0 && cash >= cost * n
    const buy = (n: number) => (e: MouseEvent<HTMLElement>) => { e.stopPropagation(); spent(e, can(n) && p.onBuy(id, n)) }
    return (
      <div key={id} className={`chiller-bin season-bin is-still${out ? ' is-out' : ''}`} aria-label={`${supplyName(id, lang)}，${tl(lang, '庫存', '在庫', 'Stock')} ${have}`}>
        <span className="chiller-bin-head"><SeasonIcon k={k} /><FitLine className="chiller-bin-name">{supplyName(id, lang)}</FitLine></span>
        <StockMeter lang={lang} have={have} due={due} par={SEASON_PAR} state={out ? 'out' : have < SEASON_PAR / 3 ? 'low' : 'ok'} unit={tl(lang, '份', '回', '')}
          cost={<small>{tl(lang, '每份', '1回', 'Each')} <em>{money(cost)}</em></small>} />
        <OnOrderLine lang={lang} orders={orders} id={id} n={due} />
        <span className="chiller-buy season-buy">
          <span role="button" tabIndex={-1} className={`chiller-btn${can(10) ? '' : ' is-off'}`} title={tl(lang, '叫 10 份', '10回分仕入れる', 'Order 10')} onClick={buy(10)}>+10</span>
          <span role="button" tabIndex={-1} className={`chiller-btn chiller-fill${can(need) ? '' : ' is-off'}`}
            title={need ? tl(lang, `補到 ${SEASON_PAR} 份（${money(cost * need)}）`, `${SEASON_PAR}まで補充`, `Fill up to ${SEASON_PAR} (${money(cost * need)})`) : enough(due > 0 && have < SEASON_PAR)}
            onClick={buy(need)}>{tl(lang, '補', '補', '+')}</span>
        </span>
      </div>
    )
  }
  return (
    <>
      <div className="chiller-scroll">
        <section className={`chiller-zone is-${zone}`}>
          {/* (the freezer's own temperature as it is now, its thermostat's and its lid's (it warms with the lid up); the fridges' as their
              displays have it) */}
          <h3 className="chiller-zone-head"><span>{storageName(st, lang)}</span><i aria-hidden="true">{zone === 'frozen' ? `${FREEZER_TEMP.now < 0 ? '−' : ''}${Math.abs(Math.round(FREEZER_TEMP.now))}℃` : zone === 'chilled' ? '3℃' : st.temp}</i></h3>
          {goods.length > 0 && <div className="chiller-bins">{goods.map(bin)}</div>}
        </section>
        {zone === 'ambient' && (
          <section className={`chiller-zone is-${zone} is-seasonings`}>
            <h3 className="chiller-zone-head"><span>{tl(lang, '配料', '付け合わせ', 'Garnish')}</span><i aria-hidden="true">{tl(lang, '海苔、炸油、天婦羅粉', '海苔・揚げ油・天ぷら粉', 'nori, oil, flour')}</i></h3>
            <div className="chiller-bins">{garnishBin(NORI)}{garnishBin(FRYOIL)}{garnishBin(BATTER)}</div>
          </section>
        )}
        {/* (the eggs (item 461), with the chilled food; item 1362: and the tempura's shiso leaves) */}
        {zone === 'chilled' && (
          <section className={`chiller-zone is-${zone} is-seasonings`}>
            <h3 className="chiller-zone-head"><span>{tl(lang, '蛋與紫蘇', '卵と大葉', 'Eggs, shiso')}</span><i aria-hidden="true">{tl(lang, '蛋料理、手卷、天婦羅', '卵料理・手巻き・天ぷら', 'egg dishes, rolls, tempura')}</i></h3>
            <div className="chiller-bins">{garnishBin(EGG)}{garnishBin(SHISO)}</div>
          </section>
        )}
        {seasonings.length > 0 && (
          <section className={`chiller-zone is-${zone} is-seasonings`}>
            <h3 className="chiller-zone-head"><span>{tl(lang, '調味料', '調味料', 'Seasonings')}</span><i aria-hidden="true">{tl(lang, '用一次少一份', '1回で1つ', 'one a dab')}</i></h3>
            <div className="chiller-bins">{seasonings.map(seasonBin)}</div>
          </section>
        )}
      </div>
      {/* (item 1737: the three restocks priced at the day's market; short of money one's still pressed, and shakes, as a card's buttons do,
          disabled only with nothing to buy) */}
      <footer className="tally tally-research stock-foot">
        {research && (
          <p className="tally-trying">
            {count > 0
              ? (lang === 'ja' ? <>試作中 <strong>{count}</strong> 品</> : lang === 'en' ? <>Trying <strong>{count}</strong></> : <>試做中 <strong>{count}</strong> 份</>)
              : tl(lang, '點食材拿一份到砧板試做（右鍵放回）', '食材をクリックで一つ取り出して試作（右クリックで戻す）', 'Click an ingredient to put one on the board to try (right-click to put back)')}
          </p>
        )}
        {research && count > 0 && <button type="button" className="clear" onClick={p.onClear}><Glyph id="undo" size={13} className="is-lead" />{tl(lang, '全部放回', '全部戻す', 'Put all back')}</button>}
        <span className="tally-buy">
          {([['avg', tl(lang, '補到平均', '平均まで補充', 'Up to average'), tl(lang, '低於平均的食材補到平均', '平均より少ないものを平均まで', 'Bring anything below average up to average')],
            ['each', tl(lang, '各補 5', '各 +5', '+5 each'), tl(lang, '每樣多 5 份', 'すべて5つずつ', '5 more of each')],
            ['full', tl(lang, '補滿', '満タン', 'Fill up'), tl(lang, `每樣補到 ${PAR} 份，調味料補到 ${SEASON_PAR} 份（貴的食材不算，要自己叫）`, `すべて${PAR}まで（調味料は${SEASON_PAR}、高い食材は別に注文）`, `Everything up to ${PAR}, the seasonings to ${SEASON_PAR} (the dear ones are ordered one at a time)`)]] as [Restock, string, string][]).map(([k, label, title]) => (
            <button key={k} type="button" className={`tally-restock is-${k}${cash < p.restockCost[k] ? ' is-off' : ''}`} disabled={!p.restockCost[k]} aria-disabled={cash < p.restockCost[k] || undefined}
              onClick={(e) => spent(e, cash >= p.restockCost[k] && p.onRestock(k))} title={title}>
              <Glyph id={RESTOCK_ICON[k]} size={13} />{label}{p.restockCost[k] > 0 && <small className="money">{money(p.restockCost[k])}</small>}
            </button>
          ))}
        </span>
      </footer>
    </>
  )
}

/**
 * The tableware the shop owns (game/tableware's list, item 83): what it is, how many, where it's kept; the plates told over live, where
 * they are just now (on the racks, in the sink, the washer and the basket, out at the seats). Nothing here's bought or used up: it's the
 * shop's own.
 */
function Tableware({ lang }: { lang: Lang }) {
  const [, tick] = useState(0)
  useEffect(() => { const t = window.setInterval(() => tick((n) => n + 1), 500); return () => window.clearInterval(t) }, [])
  const L = lang === 'ja' ? 1 : lang === 'en' ? 2 : 0
  const c = PLATE_COUNT
  const trays = traysAt(SERVICE.servers)
  const live: [string, number][] = [
    [tl(lang, '架上', '棚', 'Racks'), c.rack + c.low], [tl(lang, '水槽', 'シンク', 'Sink'), c.sink], [tl(lang, '烘碗機', '乾燥機', 'Washer'), c.washer],
    [tl(lang, '瀝水籃', '水切り', 'Basket'), c.basket], [tl(lang, '使用中', '使用中', 'Out'), c.out],
  ]
  return (
    <div className="chiller-scroll">
      <section className="chiller-zone is-supplies">
        <h3 className="chiller-zone-head"><span>{tl(lang, '餐具', '食器', 'Tableware')}</span><i aria-hidden="true">{tl(lang, '店裡的', '店の備品', 'the shop’s own')}</i></h3>
        <div className="chiller-bins">
          {tablewareList(GRILL_SEATS.length).map((w) => (
            <div key={w.id} className="chiller-bin season-bin supply-bin is-still">
              <span className="chiller-bin-head"><WareIcon id={w.id} /><FitLine className="chiller-bin-name">{[w.zh, w.ja, w.en][L]}</FitLine></span>
              <FitLine className="drink-bin-sub" min={9}>{w.where[L]}</FitLine>
              <span className="chiller-bin-info" aria-hidden="true">
                <b>{tl(lang, '共', '計', 'In all')} <em>{w.n}</em>{w.unit[L]}</b>
              </span>
              {/* (where the plates are now, in two short lines that each shrink to fit: never broken inside a line) */}
              {w.id === 'plates' && <>
                <FitLine className="drink-bin-sub" min={8}>{[live[0], live[4]].map(([k, n]) => `${k} ${n}`).join('・')}</FitLine>
                <FitLine className="drink-bin-sub" min={8}>{live.slice(1, 4).map(([k, n]) => `${k} ${n}`).join('・')}</FitLine>
              </>}
              {/* (the bowls, the renge and the chopsticks likewise (item 600): in the cabinets, out (at the places, on the trays, at the counter),
                  in the sink and in the washer) */}
              {w.id in WARE_OF && (() => {
                const k = WARE_OF[w.id], cab = WARE.cab[k], sink = WARE.sink[k], washer = WARE.washer[k], out = Math.max(0, WARE_ALL[k] - cab - sink - washer)
                return <>
                  <FitLine className="drink-bin-sub" min={8}>{`${tl(lang, '櫃裡', '棚', 'Cabinet')} ${cab}・${live[4][0]} ${out}`}</FitLine>
                  <FitLine className="drink-bin-sub" min={8}>{`${live[1][0]} ${sink}・${live[2][0]} ${washer}`}</FitLine>
                </>
              })()}
              {/* (the trays where they are now: in the servers' hands, the rest at the pass (item 311)) */}
              {w.id === 'trays' && <FitLine className="drink-bin-sub" min={8}>{tl(lang, `外場手上 ${trays.hands}・出餐口 ${trays.pass}`, `手元 ${trays.hands}・出し口 ${trays.pass}`, `In hand ${trays.hands} · at the pass ${trays.pass}`)}</FitLine>}
              {/* (the square tray: out by the owner while the shop's open, what's on it waiting for the servers' tongs (item 317)) */}
              {w.id === 'kakubat' && <FitLine className="drink-bin-sub" min={8}>{KAKUBAT.out ? tl(lang, `鐵盤上 ${KAKUBAT.n} 件`, `バットに ${KAKUBAT.n} 品`, `${KAKUBAT.n} on it`) : tl(lang, '閉店：收在櫃裡', '閉店中：棚の中', 'Shut: put away')}</FitLine>}
            </div>
          ))}
        </div>
        <p className="stock-note">{tl(lang, '餐具是店裡自己的，不會用完；盤子、碗、湯匙、筷子的數字是現在各在哪裡（用過的洗好才回到櫃裡）。', '食器は店の備品で、なくならない。皿・碗・れんげ・箸の数は今どこにあるか（使ったものは洗ってから棚に戻る）。', 'The tableware is the shop’s own and isn’t used up; the plates’, bowls’, renge’s and chopsticks’ numbers say where they are just now (used, they’re back in the cabinet once washed).')}</p>
      </section>
    </div>
  )
}
/** the tableware tab's rows told over live besides the plates (item 600), and what game/ware calls each */
const WARE_OF: Record<string, WareKind> = { riceBowls: 'rice', soupBowls: 'soup', spoons: 'renge', chopsticks: 'chops' }
/* (item 1305) the tableware's and the supplies' little pictures drawn as the drinks' are: each thing in its own colours, inked round in the
   drinks' warm ink, a gleam, its shadow under it */
const INK = '#3b2a20'
const SHADOW = <ellipse cx="16" cy="29.2" rx="10" ry="1.5" fill="#1d2a36" opacity="0.2" />
const PORCELAIN = '#fbf8f0', WELL = '#ece5d6', BLUE = '#2f5a9a'

/** each piece of the tableware's little picture: the plates and bowls white porcelain with their blue, the soup bowls black lacquer red
 * inside, the chopsticks red lacquer, the rests celadon, the iron things steel; inked as the drinks are */
function WareIcon({ id }: { id: string }) {
  const o = { stroke: INK, strokeWidth: 1, strokeLinejoin: 'round' as const }
  return (
    <svg className="season-icon" viewBox="0 0 32 32" aria-hidden="true">
      {SHADOW}
      {id === 'plates' && <>
        <ellipse cx="16" cy="20.6" rx="13.4" ry="6.2" fill={PORCELAIN} {...o} />
        <ellipse cx="16" cy="20.2" rx="10.6" ry="4.5" fill="none" stroke={BLUE} strokeWidth="1.3" strokeDasharray="2.2 1.2" />
        <ellipse cx="16" cy="20.6" rx="7.4" ry="2.9" fill={WELL} />
        <path d="M6.6 18.4 Q9 16.4 13 15.8" fill="none" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
      </>}
      {id === 'riceBowls' && <>
        <path d="M4.6 13.4 H27.4 Q26.8 25 16 25.4 Q5.2 25 4.6 13.4 Z" fill={PORCELAIN} {...o} />
        <path d="M12.4 25.2 L12.8 27.4 H19.2 L19.6 25.2" fill={WELL} {...o} />
        <ellipse cx="16" cy="13.4" rx="11.4" ry="2.8" fill={WELL} {...o} />
        <path d="M5.4 16.6 Q16 19.6 26.6 16.6" fill="none" stroke={BLUE} strokeWidth="1.4" />
        {[9.6, 14, 18.4, 22.6].map((x) => <circle key={x} cx={x} cy={21.4 - Math.abs(x - 16) * 0.12} r="0.9" fill={BLUE} />)}
        <path d="M7.6 18.8 Q8.6 21.6 10.6 23" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
      </>}
      {id === 'soupBowls' && <>
        <path d="M5 12.4 H27 Q26.6 25.4 16 25.6 Q5.4 25.4 5 12.4 Z" fill="#2a1a16" {...o} />
        <path d="M12 25.4 L12.4 27.6 H19.6 L20 25.4" fill="#2a1a16" {...o} />
        <ellipse cx="16" cy="12.4" rx="11" ry="2.8" fill="#b5372a" {...o} />
        <path d="M8 16 Q8.8 20.6 11.4 23" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.45" />
      </>}
      {id === 'spoons' && <>
        <path d="M4.4 21.4 Q4.6 16.4 11 16 Q16.4 15.8 17.8 18.6 L26.4 9.6 Q28 8.4 28.6 10 L21.4 20.4 Q19.6 24.4 12.4 24.6 Q5 24.6 4.4 21.4 Z" fill={PORCELAIN} {...o} />
        <path d="M6.6 21 Q7.4 18.4 11.4 18.2 Q15.4 18.2 16.4 20.4 Q15 22.6 11.4 22.6 Q7.6 22.6 6.6 21 Z" fill={WELL} />
        <path d="M20 19 L27.4 10" fill="none" stroke={BLUE} strokeWidth="1" strokeLinecap="round" />
      </>}
      {id === 'chopsticks' && <>
        <path d="M20.6 3.4 L23 4.6 L8.6 27.8 L7.6 27.4 Z" fill="#8a2c1e" {...o} strokeWidth="0.9" />
        <path d="M24.4 4.4 L26.6 5.8 L12.4 28.2 L11.4 27.8 Z" fill="#8a2c1e" {...o} strokeWidth="0.9" />
        <path d="M20.6 3.4 L23 4.6 L21.4 7.2 L19 6 Z M24.4 4.4 L26.6 5.8 L25 8.4 L22.8 7 Z" fill="#e0b04a" {...o} strokeWidth="0.6" />
      </>}
      {id === 'rests' && <>
        <path d="M5 22.6 Q4.6 16.4 9.4 16.6 Q12.4 16.8 13.2 19.4 Q16 20.4 18.8 19.4 Q19.6 16.8 22.6 16.6 Q27.4 16.4 27 22.6 Q26.6 25.6 22.4 25.4 Q19.4 25.2 18.6 23.6 Q16 23 13.4 23.6 Q12.6 25.2 9.6 25.4 Q5.4 25.6 5 22.6 Z" fill="#a9cbb7" {...o} />
        <path d="M7 19.8 Q8 18.2 10 18.4 M21.6 18.4 Q23.6 18.2 24.8 19.6" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
        <path d="M6 23.4 Q9 25.2 12.6 23.6 M19.4 23.6 Q23 25.2 26 23.4" fill="none" stroke="#7fa893" strokeWidth="1" strokeLinecap="round" />
      </>}
      {id === 'soyDishes' && <>
        <ellipse cx="16" cy="20.6" rx="11.4" ry="5.6" fill={PORCELAIN} {...o} />
        <ellipse cx="16" cy="20.4" rx="9.2" ry="4.2" fill="none" stroke={BLUE} strokeWidth="1.1" />
        <ellipse cx="16" cy="20.6" rx="6.6" ry="2.8" fill="#4a2410" />
        <ellipse cx="13.8" cy="19.8" rx="2" ry="0.7" fill="#ffffff" opacity="0.55" />
      </>}
      {id === 'skewers' && [7, 12, 17, 22].map((x) => <g key={x}>
        <path d={`M${x} 28 L${x + 2.4} 8.4`} stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d={`M${x} 28 L${x + 2.4} 8.4`} stroke="#b9c0c7" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx={x + 2.7} cy="6" r="2" fill="none" stroke={INK} strokeWidth="2.2" />
        <circle cx={x + 2.7} cy="6" r="2" fill="none" stroke="#b9c0c7" strokeWidth="0.9" />
      </g>)}
      {id === 'teacups' && <>
        <path d="M8.4 8.6 H23.6 L22.2 25.2 Q22 27.4 19.6 27.4 H12.4 Q10 27.4 9.8 25.2 Z" fill="#8fa96a" {...o} />
        <path d="M8.6 10.6 Q10 13.6 11.4 11 Q13 14.8 14.6 11.4 Q16.4 14.4 18 11.2 Q19.6 14.6 21.2 11 Q22.4 13.4 23.4 10.6 L23.6 8.6 H8.4 Z" fill="#5f7c45" />
        <ellipse cx="16" cy="8.6" rx="7.6" ry="1.8" fill="#d9cfb2" {...o} />
        <path d="M11.6 15 Q11.8 20 12.6 24" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.6" />
      </>}
      {id === 'sakeCups' && <>
        <path d="M8.8 14.4 H23.2 L21.4 24.4 Q21 26.2 19 26.2 H13 Q11 26.2 10.6 24.4 Z" fill={PORCELAIN} {...o} />
        <path d="M13 26.2 L13.4 27.8 H18.6 L19 26.2" fill={WELL} {...o} />
        <ellipse cx="16" cy="14.4" rx="7.2" ry="1.8" fill={WELL} {...o} />
        <path d="M9.4 17.6 Q16 19.4 22.6 17.6" fill="none" stroke={BLUE} strokeWidth="1.3" />
        <path d="M11.4 19.6 Q11.8 22.4 12.8 24.4" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
      </>}
      {id === 'tokkuri' && <>
        <path d="M13 3.6 H19 V6.6 Q18.4 8.4 19.6 10.4 Q24.6 15.8 23.4 22.6 Q22.4 27.6 16 27.6 Q9.6 27.6 8.6 22.6 Q7.4 15.8 12.4 10.4 Q13.6 8.4 13 6.6 Z" fill={PORCELAIN} {...o} />
        <path d="M10.6 16 Q16 18.2 21.4 16 M9.2 22.4 Q16 24.6 22.8 22.4" fill="none" stroke={BLUE} strokeWidth="1.3" />
        <path d="M12.6 4.6 H19.4" stroke={BLUE} strokeWidth="1.6" />
        <path d="M11.6 14.4 Q10.6 18.4 11.4 21.6" fill="none" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
      </>}
      {id === 'trays' && <>
        <path d="M3.4 17 L7.4 13 H24.6 L28.6 17 V22.4 Q28.6 23.6 27.4 23.6 H4.6 Q3.4 23.6 3.4 22.4 Z" fill="#5a2a1a" {...o} />
        <path d="M6.4 16.8 L8.8 14.6 H23.2 L25.6 16.8 Z" fill="#7a3a24" />
        <path d="M3.4 17 H28.6" fill="none" stroke={INK} strokeWidth="0.8" />
        <path d="M6 20 H14" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" opacity="0.35" />
      </>}
      {id === 'kakubat' && <>
        <rect x="3" y="10" width="26" height="15" rx="2.6" fill="#a7afb6" {...o} />
        <rect x="5.4" y="12.2" width="21.2" height="10.6" rx="1.4" fill="#8a9198" />
        <path d="M6 14.6 H26 M6 17.6 H26 M6 20.6 H26 M10.4 12.6 V22.6 M16 12.6 V22.6 M21.6 12.6 V22.6" stroke="#eef1f4" strokeWidth="0.9" />
      </>}
      {id === 'tongs' && <>
        <path d="M5.4 23 Q14 17 27 12.6 M5.4 23 Q14 21.4 27 19.4" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M5.4 23 Q14 17 27 12.6 M5.4 23 Q14 21.4 27 19.4" fill="none" stroke="#b9c0c7" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="5.4" cy="23" r="2.6" fill="#8a9198" {...o} />
      </>}
    </svg>
  )
}

/**
 * The month's water and power in the stock's title bar (the owner's: what keeping the shop going costs, laid out; item 1970: and its gas): its day of the month,
 * the kWh, the 度 of water and of gas so far and what they've cost; clicked, what drew the power, used the water and burnt the gas, and the tariffs.
 */
function MeterChip({ lang, meter: m }: { lang: Lang; meter: Meter }) {
  const [open, setOpen] = useState(false)
  usePanelSound(open)
  useEsc(open, () => setOpen(false))
  const name = (id: string) => {
    if (id.startsWith('heat:')) { const u = USES[id.slice(5) as Use]; return tl(lang, `${u.zh}・加熱`, `${u.ja}・加熱`, `${u.en}, heating`) }
    const l = LOADS.find((x) => x.id === id)
    return l ? tl(lang, l.zh, l.ja, l.en) : id
  }
  const power = Object.entries(m.power).sort((a, b) => b[1] - a[1])
  const water = Object.entries(m.water).sort((a, b) => b[1] - a[1]) as [Use, number][]
  const gas = Object.entries(m.gas ?? {}).sort((a, b) => b[1] - a[1]) as [GasId, number][], gasM3 = m.gasM3 ?? 0
  // (item 1738: the rates in the currency shown, to its small sums' places)
  const tiers = (t: { upTo: number; rate: number }[], unit: string) => t.map((x, i) => `${i ? t[i - 1].upTo + 1 : 1}${x.upTo === Infinity ? '+' : `–${x.upTo}`} ${unit} ${moneyFine(x.rate)}`).join('・')
  // (the gas's steps touch, the last of them past what a shop this size ever burns)
  const gasSteps = (unit: string) => GAS_TIERS.slice(0, 3).map((x, i) => `${i ? GAS_TIERS[i - 1].upTo : 0}–${x.upTo} ${unit} ${moneyFine(x.rate)}`).join('・')
  return (
    <span className="stock-meter-wrap">
      <button type="button" className={`stock-meter${open ? ' is-open' : ''}`} onClick={() => setOpen((v) => !v)} aria-expanded={open}
        title={tl(lang, '水電瓦斯（這個月）', '水道光熱費（今月）', 'Water, power and gas (this month)')}>
        {/* (one line, set smaller where its slot in the title bar is short (item 961)) */}
        <FitLine className="stock-meter-line" min={9}>
          <i>{tl(lang, `第 ${Math.max(1, m.day)} 營業日`, `${Math.max(1, m.day)} 営業日目`, `Opening day ${Math.max(1, m.day)}`)}</i>
          <span><Glyph id="bolt" size="1em" className="meter-bolt" />{m.kwh.toFixed(1)}</span>
          <span><Glyph id="drop" size="1em" className="meter-drop" />{(m.m3 * 1000).toFixed(0)}L</span>
          <span><Glyph id="flame" size="1em" className="meter-flame" />{gasM3.toFixed(1)}</span>
          <b>{money(m.cost)}</b>
        </FitLine>
      </button>
      {open && (
        <div className="stock-meter-detail" role="dialog">
          <h4>{tl(lang, `這個月的水電瓦斯（${BILL_DAYS} 個營業日一期，第 ${Math.max(1, m.day)} 個營業日）`, `今月の水道光熱費（${BILL_DAYS} 営業日で一期、${Math.max(1, m.day)} 営業日目）`, `This month's water, power and gas (${BILL_DAYS} opening days a bill; opening day ${Math.max(1, m.day)})`)}</h4>
          <p className="stock-meter-sum">{tl(lang, `用電 ${m.kwh.toFixed(2)} 度・用水 ${m.m3.toFixed(3)} 度・瓦斯 ${gasM3.toFixed(2)} 度・共 ${moneyFine(m.cost)}`,
            `電気 ${m.kwh.toFixed(2)} kWh・水 ${m.m3.toFixed(3)} m³・ガス ${gasM3.toFixed(2)} m³・計 ${moneyFine(m.cost)}`,
            `${m.kwh.toFixed(2)} kWh・water ${m.m3.toFixed(3)} m³・gas ${gasM3.toFixed(2)} m³・${moneyFine(m.cost)} in all`)}</p>
          <h5>{tl(lang, '用電（度）', '電気（kWh）', 'Power (kWh)')}</h5>
          <ul>{power.length ? power.map(([id, k]) => <li key={id}><span>{name(id)}</span><b>{k.toFixed(3)}</b></li>) : <li><span>—</span></li>}</ul>
          <h5>{tl(lang, '用水（公升）', '水（L）', 'Water (litres)')}</h5>
          <ul>{water.length ? water.map(([u, l]) => <li key={u}><span>{tl(lang, USES[u].zh, USES[u].ja, USES[u].en)}</span><b>{l.toFixed(1)}</b></li>) : <li><span>—</span></li>}</ul>
          <h5>{tl(lang, '瓦斯（度）', 'ガス（m³）', 'Gas (m³)')}</h5>
          <ul>{gas.length ? gas.map(([id, v]) => { const n = GAS_BURNERS.find((b) => b.id === id); return <li key={id}><span>{n ? tl(lang, n.zh, n.ja, n.en) : id}</span><b>{v.toFixed(3)}</b></li> }) : <li><span>—</span></li>}</ul>
          <p className="stock-meter-note">{tl(lang,
            `電費：關西電力（從量電燈 A），每月最低電費 ${money(POWER_BASE)}，每度另照累進 ${tiers(POWER_TIERS, '度')}（含再生能源附加費）。水費：大阪市上下水道每度 ${moneyFine(WATER_TIERS[0].rate)}。瓦斯費：大阪瓦斯一般料金，基本費每月 ${money(GAS_BASE)}，${gasSteps('度')}。日圓以 1 圓 NT$${YEN} 換算。`,
            `電気：関西電力（従量電灯A）、最低料金 ${money(POWER_BASE)}／月、従量 ${tiers(POWER_TIERS, 'kWh')}（再エネ賦課金込み）。上下水道：大阪市 ${moneyFine(WATER_TIERS[0].rate)}／m³。ガス：大阪ガス一般料金、基本 ${money(GAS_BASE)}／月、${gasSteps('m³')}。1 円 = NT$${YEN} で換算。`,
            `Power: Kansai Electric (Juryo Dento A), a ${money(POWER_BASE)} minimum a month, then tiered ${tiers(POWER_TIERS, 'kWh')}, the renewables surcharge in. Water and sewerage: Osaka City, ${moneyFine(WATER_TIERS[0].rate)} a m³. Gas: Osaka Gas's general rate, ${money(GAS_BASE)} a month and ${gasSteps('m³')}. Yen at NT$${YEN}.`)}</p>
        </div>
      )}
    </span>
  )
}

/** under a card's freshness (the stalest lot's: used first), how its portions stand when they're of more than one grade: a strip in the
 * grades' colours, as wide as their share, and how many of each (the owner's: 20 at their best, 10 to use up soon) */
function LotStrip({ lang, lots }: { lang: Lang; lots?: Lot[] }) {
  const g = lotGrades(lots)
  const all = g.fresh + g.good + g.tired + g.spoiled
  if (!all || [g.fresh, g.good, g.tired, g.spoiled].filter((n) => n > 0).length < 2) return null
  const word = { fresh: tl(lang, '極鮮', '極鮮', 'Prime'), good: tl(lang, '良好', '良好', 'Good'), tired: tl(lang, '即期', '要消費', 'Use soon'), spoiled: tl(lang, '壞了', '傷み', 'Spoiled') }
  const parts = (['fresh', 'good', 'tired', 'spoiled'] as const).filter((k) => g[k] > 0)
  return (
    <span className="chiller-lots" title={parts.map((k) => `${word[k]} ${g[k]}`).join('・')}>
      <span className="chiller-lots-bar">{parts.map((k) => <i key={k} className={`is-${k}`} style={{ width: `${(g[k] / all) * 100}%` }} />)}</span>
      <small>{parts.map((k) => <b key={k} className={`is-${k}`}>{g[k]}</b>)}</small>
    </span>
  )
}
