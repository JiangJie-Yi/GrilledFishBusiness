// (item 1140: out of App.tsx) the round buttons and what is under them: the menu's fold, the tools, opening and shutting, the language, the
// floor cover, the clock, the day's goal, the crowd, the way down, the next day, the fridge, the axes, the speed
import { useCallback } from 'react'
import { UI, tl } from '@/data/i18n'
import { Glyph } from '@/ui/art/GameIcons'
import { FridgeIcon } from '@/ui/art/FridgeIcon'
import { menuMix, menuKindName } from '@/game/kitchen/menuMix'
import { MENU_MIN } from '@/data/recipes'
import { inHours, hoursText } from '@/game/world/hours'
import { getClock } from '@/ui/kit/clockStore'
import { useSafeOpen } from '@/ui/kit/safeStore'
import { FloorCover } from '@/app/sceneParts'
import { GameClock, NextDayButton } from '@/ui/hud/GameClock'
import { DayGoal } from '@/ui/hud/DayGoal'
import { CrowdChip } from '@/ui/hud/CrowdChip'
import { HearthNow } from './HearthNow'
import { AutoSaveTag } from '@/ui/hud/AutoSaveTag'
import { TabNotice } from '@/ui/hud/TabNotice'
import { foodWait } from '@/shops/grill/stock/onOrder'
import { marketSays } from '@/data/marketText'
import { atMarket, callBack } from '@/shops/grill/stock/marketNow'
import { SPECIAL } from '@/shops/grill/stock/specialNow'
import { NextVan } from '@/shops/grill/stock/OnTheWay'
import { pauseTagShown } from '@/game/world/pause'
import { TOOL_PAGE } from '@/scene/interact/toolPage'
import type { ChatCore } from '@/app/core/chat'
import type { ViewCore } from '@/app/core/view'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'
import type { KitchenCore } from '@/app/core/kitchen'
import type { PanelsPart } from '@/app/domains/panels'
import type { GuidePart } from '@/app/domains/guide'
import type { DayLogPart } from '@/app/domains/dayLog'
import type { ShopDayPart } from '@/app/domains/shopDay'
import type { OwnerTillPart } from '@/app/domains/ownerTill'
import type { ChatLogPart } from '@/app/domains/chatLog'
import type { SkyPart } from '@/app/domains/sky'
import type { DevicePart } from '@/app/domains/device'
import type { AutoPilotPart } from '@/app/domains/autoPilot'

export function AppHud({ chatCore, viewCore, moneyCore, shopCore, kitchenCore, panelsPart, guidePart, dayLogPart, shopDayPart, ownerTillPart, chatLogPart, skyPart, devicePart, autoPilotPart }: { chatCore: ChatCore; viewCore: ViewCore; moneyCore: MoneyCore; shopCore: ShopCore; kitchenCore: KitchenCore; panelsPart: PanelsPart; guidePart: GuidePart; dayLogPart: DayLogPart; shopDayPart: ShopDayPart; ownerTillPart: OwnerTillPart; chatLogPart: ChatLogPart; skyPart: SkyPart; devicePart: DevicePart; autoPilotPart: AutoPilotPart }) {
  const safeOpen = useSafeOpen()
  const { lang, say } = chatCore
  const { floorGo, goView, setOffice, setToolsOpen, toolsOpen, view } = viewCore
  const { dayStart, entriesOf, ledger } = moneyCore
  const { ai, setAi, setAuto, staffOf } = shopCore
  const { dish, openFresh, sellable } = kitchenCore
  const { editOn, fridgeOpen, setFridgeOpen, setSpeed, speed } = panelsPart
  const { guide } = guidePart
  const { daySum } = dayLogPart
  const { closing, leaving, onNextDay, setClosing } = shopDayPart
  const { opened, owner } = ownerTillPart
  const { onGoal } = chatLogPart
  const { menuFolded, setMenuFolded } = skyPart
  const { toggleLang } = devicePart
  const { bust } = autoPilotPart
  const toHearth = useCallback(() => goView('grill'), [goView])
  return (
    <>
{/* (the fold tab only for the open shop's menu: researching, the fridge button opens and shuts the panel) */}
      {ai && (
        <button type="button" className="menu-fold" onClick={() => setMenuFolded((f) => !f)} disabled={!!(owner !== null && !opened[dish.id])}
          aria-expanded={!menuFolded} aria-label={menuFolded ? UI[lang].showMenu : UI[lang].hideMenu} title={menuFolded ? UI[lang].showMenu : UI[lang].hideMenu}>
          <span aria-hidden="true" />
        </button>
      )}
      <button type="button" className="tools-toggle" onClick={() => setToolsOpen((o) => !o)} aria-expanded={toolsOpen}
        aria-label={UI[lang].tools} title={UI[lang].tools}><Glyph id={toolsOpen ? 'close' : 'menu'} size="1.1em" /></button>
      <button type="button" className={`ai-toggle${ai ? ' is-on' : ''}`} onClick={() => {
        // (opening with nothing a customer could order would only shut again at once: say what's missing instead)
        // (item 617: twenty, white rice and miso soup not counted, each of the four kinds its share: said what's short, kind by kind)
        const mix = menuMix(entriesOf(dish.id), MENU_MIN[dish.id] ?? 1)
        if (!ai && !mix.ok) {
          say(UI[lang].menuShort(mix.n, mix.min, mix.short.map((s) => `${menuKindName(s.kind, lang)} ${s.need - s.have}`).join(lang === 'en' ? ', ' : '、')))
          setOffice('book')
          return
        }
        if (!ai && !sellable(dish)) {
          // (item 1977: the food ordered and still on its way, or (item 1999) by the front door: where it is, and that it's to be moved in)
          say(foodWait(lang) ?? UI[lang].cantOpen)
          return
        }
        // (at the grill the owner is the head chef: with no cooks hired, it's all theirs to do)
        if (!ai && dish.roast && !staffOf(dish.id, 'chef').length && !staffOf(dish.id, 'sous').length) say(UI[lang].ownerCooks)
        if (leaving) return
        // (only in the shop's hours, 16:30 to 02:30 (the owner's))
        if (!ai && !inHours(getClock().minute)) { say(tl(lang, `營業時間 ${hoursText()}，還沒到開店的時候`, `営業時間は ${hoursText()}、まだ開けられません`, `Open ${hoursText()}: not yet`)); return }
        // (item 2032: the owner still on the road from the market: he's called back, and it's opened as he's in)
        if (!ai && atMarket()) { callBack(); SPECIAL.opens = true; say(marketSays(lang).opens); return }
        // (item 1187: opened with the customers' order table empty, the last day's counts not made again on the grill)
        if (!ai) { openFresh(); setAi(true) }
        else if (closing) setClosing(false)
        else {
          // (shutting up: no more customers come in, those here finish, and then the staff go out the back)
          setAuto(false)
          setClosing(true)
        }
      }}
        aria-pressed={ai} title={UI[lang].aiLabel}>
        {/* (item 1610, the owner's 「Button 都要加入 icon」: the shop's lantern, lit while it's open (orders.css); the word that was under it
            (營／閉, On／Off) taken off in item 1644 (the owner's 「紅框內的字或圖拿掉」). Closing up, its four characters two over two under a
            smaller lantern, as a sign's stacked words (in Japanese 閉店準備, in English Closing: the round sign's room): kept, as the x2 is, for
            it says the click took, the shop shutting once those in have gone) */}
        {ai && closing
          ? <><Glyph id="lantern" size={12} /><span className="ai-long">{tl(lang, '準備', '閉店', 'Closing')}{lang !== 'en' && <><br />{tl(lang, '閉店', '準備', '')}</>}</span></>
          : <Glyph id="lantern" size={22} />}
      </button>
      {/* (each round button says what it does as the pointer rests on it (item 273): these three only told a screen reader) */}
      <button type="button" className="lang-toggle" onClick={toggleLang} aria-label={UI[lang].langLabel} title={UI[lang].langLabel}>
        {/* (item 1610: the globe; the language it goes to, that was under it, taken off in item 1644: the pointer's tip says it. Item 1660,
            the owner's 「icon都太小了，且語系要用文字」: the language it's in now, in a word, not the globe) */}
        <span className="lang-word" aria-hidden="true">{tl(lang, '中', '日', 'EN')}</span>
      </button>
      {/* (the cover over the move up to the room upstairs and back down (item 350)) */}
      <FloorCover go={floorGo} lang={lang} />
      {/* (the game's day and time, under the round buttons (the owner's): day and night come round with it) */}
      <GameClock lang={lang} />
      {/* (today's target for the takings while the shop's open, left of the clock (ui/DayGoal, item 175)) */}
      {ai && !editOn && dayStart.current && !daySum && (
        <DayGoal lang={lang} goal={dayStart.current.goal} takings={Math.max(0, ledger.revenue - dayStart.current.ledger.revenue)} day={dayStart.current.day}
          streak={dayStart.current.streak} bonus={dayStart.current.bonus} onReached={onGoal} />
      )}
      {/* (how many customers the shop takes in at once and what brings more, under the day's target (ui/hud/CrowdChip, item 1084)) */}
      {ai && !editOn && dayStart.current && !daySum && <CrowdChip lang={lang} />}
      {/* (item 2025: the shop shut, the owner at the hearth, getting it ready: which step of it he's at; clicked, over there to see) */}
      {!ai && !editOn && !guide && !daySum && <HearthNow lang={lang} onLook={toHearth} />}
      {/* (upstairs: the way down to the shop (item 325); put away while the safe's looked into, its panel's tags hang there (item 2013)) */}
      {view === 'upstairs' && !editOn && !safeOpen && (
        <button type="button" className="dorm-down" onClick={() => goView('down')}>
          <Glyph id="arrowU" size="14px" className="dorm-down-arrow" />{tl(lang, '下樓回店裡', '店に下りる', 'Back down to the shop')}
        </button>
      )}
      {/* (the shop shut and its day done: on to the next business day, under the clock (item 327)) */}
      <NextDayButton lang={lang} shown={!ai && !closing && !leaving && !daySum && !editOn && !guide && !bust} onGo={onNextDay} />
      {/* (a little fridge, top right, always there: opens and shuts the stock panel (the owner's); its picture on the button's own pixels,
          item 1586) */}
      {!!dish.roast && !editOn && (
        <button type="button" className={`fridge-toggle${fridgeOpen ? ' is-on' : ''}`} onClick={() => setFridgeOpen((v) => !v)} aria-pressed={fridgeOpen}
          title={tl(lang, '打開／關上庫存', '在庫を開く／閉じる', 'Open / close the stock')}>
          <FridgeIcon />
          {/* (item 1977: and what's on its way there) */}
          <NextVan lang={lang} />
        </button>
      )}
      {editOn && (
        <svg id="axis-widget" className="axis-widget" viewBox="0 0 72 72" aria-label={tl(lang, '世界座標 X Y Z', 'ワールド座標 X Y Z', 'World X Y Z')}>
          {[['#ff3b30', 'X'], ['#34c759', 'Y'], ['#0a84ff', 'Z']].map(([c, n], i) => (
            <g key={n}>
              <circle className={`aw-neg-${i}`} r="4" fill="none" stroke={c} strokeWidth="1.5" opacity="0.5" />
              <line className={`aw-line-${i}`} x1="36" y1="36" x2="36" y2="36" stroke={c} strokeWidth="3" strokeLinecap="round" />
              <g className={`aw-dot-${i}`}><circle r="8" fill={c} /><text y="3.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{n}</text></g>
            </g>
          ))}
        </svg>
      )}
      {/* (item 1552, the owner's 「按下G會跑出"遊戲暫停"字樣。」: the editor stands the game still (app/domains/dayLog), and says so at the top) */}
      {pauseTagShown(editOn, TOOL_PAGE) && (
        <div className="pause-tag" role="status"><Glyph id="pause" size="1.05em" /><span>{tl(lang, '遊戲暫停', 'ゲーム一時停止', 'Game paused')}</span></div>
      )}
      {/* (item 1671, the owner's 「左上角LOGO下方會轉圈提示，icon+自動存儲中..」: the save point's tag under the sign as a day's end is saved,
          up a moment (ui/kit/saveStore shows it; it reads its own store, nothing here drawn again for it)) */}
      <AutoSaveTag lang={lang} />
      {/* (item 2045: open in two tabs, one of them has the save; the editor's own page isn't one of them) */}
      {!TOOL_PAGE && <TabNotice lang={lang} />}
      <button type="button" className={`speed-toggle${speed > 1 ? ' is-on' : ''}`} onClick={() => setSpeed((v) => (v > 1 ? 1 : 2))}
        aria-pressed={speed > 1} title={tl(lang, '快速 ×2', '早送り ×2', 'Fast ×2')}>
        {/* (item 1610: its ▶▶ there on too, over the ×2, as the shop's lantern over its word) */}
        <Glyph id="fast" size={speed > 1 ? 17 : 22} />{speed > 1 && <span>×2</span>}
      </button>
    </>
  )
}
