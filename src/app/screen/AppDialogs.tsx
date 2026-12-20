// (item 1140: out of App.tsx) the welcome and the owner asked his name, the open shop's menu board, the character viewer, the editor's
// frame, the stock panel
import { Welcome } from '@/ui/screens/Welcome'
import { CAPITAL, SHOP_COST, costOf, stockBudget } from '@/game/money/economy'
import { tl, nameIn, UI } from '@/data/i18n'
import { Suspense } from 'react'
import { MenuM, CharacterViewer, EditorShell, StockPanel } from '@/app/lazyPanels'
import { TOOL_PAGE } from '@/scene/interact/toolPage'
import { researchDish, type StagePart } from '@/app/domains/stage'
import { ALL_ITEMS } from '@/app/dishes'
import { SEASON_GOODS } from '@/game/stock/supplies'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'
import type { KitchenCore } from '@/app/core/kitchen'
import type { PanelsPart } from '@/app/domains/panels'
import type { GuestsPart } from '@/app/domains/guests'
import type { OwnerTillPart } from '@/app/domains/ownerTill'
import type { ChefPart } from '@/app/domains/chef'
import type { DevicePart } from '@/app/domains/device'
import type { BoardPart } from '@/app/domains/board'
import { Glyph } from '@/ui/art/GameIcons'
import { dayPrice, marketDay } from '@/game/money/market'
import { useClock } from '@/ui/kit/clockStore'

export function AppDialogs({ chatCore, moneyCore, shopCore, kitchenCore, panelsPart, guestsPart, ownerTillPart, chefPart, devicePart, stagePart, boardPart }: { chatCore: ChatCore; moneyCore: MoneyCore; shopCore: ShopCore; kitchenCore: KitchenCore; panelsPart: PanelsPart; guestsPart: GuestsPart; ownerTillPart: OwnerTillPart; chefPart: ChefPart; devicePart: DevicePart; stagePart: StagePart; boardPart: BoardPart }) {
  const { lang, say } = chatCore
  const { book, cash, days, entryCount, savings } = moneyCore
  /** (item 1645) what may be spent on stock (game/money/economy's stockBudget): the buttons by it, past nought on credit; the cash shown as it is */
  const budget = stockBudget(savings)
  const { ai } = shopCore
  const { changeQty, dish, fresh, lots, orders, stock } = kitchenCore
  const { editOn, fridgeOpen, hand, setFridgeOpen, setStockTab, stockFocus, stockTab } = panelsPart
  const { feed, meterShown } = guestsPart
  const { asking, owner, saveRef, setAsking, setIgnite, setOpened, setOwner } = ownerTillPart
  const { buyCharcoal, buyHousehold, buyIn, buyLantern, buyReceipts, buyTissues, buyWashroom, putAllBack, restock, tossFood } = chefPart
  const { phone } = devicePart
  const { entryStockNow, restockCostNow } = stagePart
  const { menuBoard, menuCost, menuEv, menuLayout } = boardPart
  // (item 1737: the stock's cards priced at the day's market (game/money/market), against the usual (costOf); the page drawn again for it only as
  // the business day turns)
  const day = useClock(marketDay)
  const goodOf = (id: string) => ALL_ITEMS.get(id) ?? dish.bases.find((b) => b.id === id) ?? SEASON_GOODS.find((g) => g.id === id) ?? { price: 0 }
  return (
    <>
{owner === null && (
        <Welcome lang={lang} capital={CAPITAL} shopCost={SHOP_COST} onStart={(name) => {
          setOwner(name)
          saveRef.current = { ...saveRef.current, owner: name }
          try {
            void saveRef.current
          } catch {
            // storage blocked
          }
        }} />
      )}
      {asking && (
        <div className="welcome" role="dialog" aria-modal="true">
          <div className="welcome-card">
            <h2>{tl(lang, '要開業嗎？', '開業しますか？', 'Open the shop?')}</h2>
            <p>{tl(lang, `開一間「${nameIn(lang, dish)}」需要 NT$${SHOP_COST.toLocaleString()}`, `「${nameIn(lang, dish)}」の開業費は NT$${SHOP_COST.toLocaleString()}`, `Opening "${nameIn(lang, dish)}" costs NT$${SHOP_COST.toLocaleString()}`)}</p>
            <p className="welcome-sub">{tl(lang, `手上現金 NT$${Math.round(cash).toLocaleString()}`, `手持ち NT$${Math.round(cash).toLocaleString()}`, `Cash in hand NT$${Math.round(cash).toLocaleString()}`)}</p>
            {cash < SHOP_COST && <p className="welcome-warn">{tl(lang, '資金不足，還開不了', '資金が足りません', 'Not enough money to open yet')}</p>}
            <button type="button" className="welcome-go" disabled={cash < SHOP_COST} onClick={() => {
              book('setup', SHOP_COST)
              setOpened((o) => ({ ...o, [dish.id]: true }))
              setAsking(false)
              setIgnite((n) => n + 1)
              window.setTimeout(() => setIgnite(0), 3200)
              // first thing a new shop needs: stock, bought in right on the board
              window.setTimeout(() => say(UI[lang].buyOnBoard), 900)
            }}><Glyph id="lantern" size={22} className="is-lead" />{tl(lang, '開業', '開業', 'Open the shop')}</button>
            <button type="button" className="welcome-back" onClick={() => setAsking(false)}><Glyph id="close" size={12} className="is-lead" />{tl(lang, '先不要', 'やめる', 'Not now')}</button>
          </div>
        </div>
      )}
      {/* (the right-hand board only once the shop's open: its menu; the stock is the stock panel's, below) */}
      {ai && (<>
      <div className="menu-backing" aria-hidden="true" />
      {/* (the cash and the restocks' costs only for buying in, researching: the open board doesn't show them, nor drawn again as they change) */}
      <Suspense fallback={null}><MenuM key={dish.id + (hand ? '' : '-menu')} dish={menuBoard} research={hand} open={ai}
        layoutLike={menuLayout}
        cash={hand ? budget : undefined} unitCost={menuCost} days={days}
        onBuy={!hand ? undefined : menuEv.onBuy} onRestock={!hand ? undefined : menuEv.onRestock} onClose={hand ? menuEv.onClose : undefined}
        restockCost={hand ? restockCostNow : undefined}
         lang={lang} quantities={hand ? orders[dish.id] : entryCount}
        feed={feed} locked={!hand} stock={hand ? stock : entryStockNow} fresh={fresh}
        onAdd={menuEv.onAdd} onRemove={menuEv.onRemove}
        onClear={menuEv.onClear} /></Suspense>
      </>)}
      {/* (developer mode's character viewer, on the right: every figure on a turntable (the owner's: it comes with G)) */}
      {editOn && !phone && <Suspense fallback={null}><CharacterViewer lang={lang} /></Suspense>}
      {/* (the shop's editor (editor.html, item 178): its frame of menus, tools, docks and status line round the shop) */}
      {TOOL_PAGE && <Suspense fallback={null}><EditorShell lang={lang} /></Suspense>}
      {/* (the stock: everything kept, at any time, from the little fridge top right; researching, its foods are taken out to try from it) */}
      {fridgeOpen && !editOn && !!dish.roast && (<Suspense fallback={null}>
        <StockPanel lang={lang} tab={stockTab} onTab={setStockTab} dish={researchDish(dish)} stock={stock} fresh={fresh} lots={lots} cash={cash} budget={budget} focus={stockFocus} meter={meterShown}
          unitCost={(id) => dayPrice(goodOf(id), day)} usualCost={(id) => costOf(goodOf(id))}
          research={hand} quantities={orders[dish.id] ?? {}} onAdd={(id) => changeQty(id, 1)} onRemove={(id) => changeQty(id, -1)} onClear={putAllBack}
          onBuy={(id, n) => buyIn(dish, id, n)} onRestock={(how) => restock(dish, how)} onToss={(id) => { tossFood(id) }}
          restockCost={restockCostNow}
          onBuyCharcoal={buyCharcoal} onBuyTissues={buyTissues} onBuyReceipts={buyReceipts} onBuyHousehold={buyHousehold} onBuyLantern={buyLantern} onBuyWashroom={buyWashroom} onClose={() => setFridgeOpen(false)} />
      </Suspense>)}
    </>
  )
}
