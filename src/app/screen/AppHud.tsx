// (item 1140: out of App.tsx) the round buttons and what is under them: the menu's fold, the tools, opening and shutting, the language, the
// floor cover, the clock, the day's goal, the crowd, the way down, the next day, the fridge, the axes, the speed
import { UI, tl } from '@/data/i18n'
import { Glyph } from '@/ui/art/GameIcons'
import { menuMix, menuKindName } from '@/game/kitchen/menuMix'
import { MENU_MIN } from '@/data/recipes'
import { inHours, hoursText, OPEN_AT } from '@/game/world/hours'
import { getClock } from '@/ui/kit/clockStore'
import { FloorCover } from '@/app/sceneParts'
import { GameClock, NextDayButton } from '@/ui/hud/GameClock'
import { DayGoal } from '@/ui/hud/DayGoal'
import { CrowdChip } from '@/ui/hud/CrowdChip'
import { PREP_AT } from '@/app/timing'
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
          say(UI[lang].cantOpen)
          return
        }
        // (at the grill the owner is the head chef: with no cooks hired, it's all theirs to do)
        if (!ai && dish.roast && !staffOf(dish.id, 'chef').length && !staffOf(dish.id, 'sous').length) say(UI[lang].ownerCooks)
        if (leaving) return
        // (only in the shop's hours, 16:30 to 04:30 (the owner's))
        if (!ai && !inHours(getClock().minute)) { say(tl(lang, `營業時間 ${hoursText()}，還沒到開店的時候`, `営業時間は ${hoursText()}、まだ開けられません`, `Open ${hoursText()}: not yet`)); return }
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
        {ai ? (closing ? (tl(lang, '準備閉店', '閉店準備中', 'Closing up')) : UI[lang].shopOpen) : UI[lang].shopClosed}
      </button>
      {/* (each round button says what it does as the pointer rests on it (item 273): these three only told a screen reader) */}
      <button type="button" className="lang-toggle" onClick={toggleLang} aria-label={UI[lang].langLabel} title={UI[lang].langLabel}>
        {UI[lang].lang}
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
      {/* (upstairs: the way down to the shop (item 325)) */}
      {view === 'upstairs' && !editOn && (
        <button type="button" className="dorm-down" onClick={() => goView('down')}>
          <Glyph id="arrowU" size="14px" className="dorm-down-arrow" />{tl(lang, '下樓回店裡', '店に下りる', 'Back down to the shop')}
        </button>
      )}
      {/* (the shop shut and its day done: on to the next business day, under the clock (item 327)) */}
      <NextDayButton lang={lang} shown={!ai && !closing && !leaving && !daySum && !editOn && !guide && !bust} prepAt={PREP_AT} openAt={OPEN_AT}
        onGo={onNextDay} />
      {/* (a little fridge, top right, always there: opens and shuts the stock panel (the owner's)) */}
      {!!dish.roast && !editOn && (
        <button type="button" className={`fridge-toggle${fridgeOpen ? ' is-on' : ''}`} onClick={() => setFridgeOpen((v) => !v)} aria-pressed={fridgeOpen}
          title={tl(lang, '打開／關上庫存', '在庫を開く／閉じる', 'Open / close the stock')}>
          {/* (a little two-door fridge: enamel white going cool blue down it, chrome handles, a snowflake on the freezer, a fish on the chiller,
              a gleam down its side and its shadow under it) */}
          <svg className="fridge-icon" viewBox="6 1 36 46" aria-hidden="true">
            <defs>
              <linearGradient id="fr-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.55" stopColor="#e3f0f8" /><stop offset="1" stopColor="#b9d3e6" /></linearGradient>
              <linearGradient id="fr-chrome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8796a6" /><stop offset="0.45" stopColor="#f4f8fb" /><stop offset="1" stopColor="#7a8a9a" /></linearGradient>
              <radialGradient id="fr-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#bfe8ff" stopOpacity="0.9" /><stop offset="1" stopColor="#bfe8ff" stopOpacity="0" /></radialGradient>
            </defs>
            <ellipse cx="24" cy="44.5" rx="13" ry="2.2" fill="#1d2a36" opacity="0.25" stroke="none" />
            <rect className="fr-cold" x="6" y="2" width="36" height="42" rx="10" fill="url(#fr-glow)" stroke="none" />
            <rect x="13" y="42" width="3" height="2.2" rx="0.8" fill="#3a4858" stroke="none" /><rect x="32" y="42" width="3" height="2.2" rx="0.8" fill="#3a4858" stroke="none" />
            <rect x="11" y="4" width="26" height="38.5" rx="5" fill="url(#fr-body)" stroke="#2f4a62" strokeWidth="1.6" />
            <path d="M11 17.5h26" stroke="#2f4a62" strokeWidth="1.4" fill="none" />
            <path d="M14 7.5v31" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" fill="none" />
            <rect x="31.2" y="8" width="2.8" height="6.5" rx="1.4" fill="url(#fr-chrome)" stroke="#4a5a6a" strokeWidth="0.7" />
            <rect x="31.2" y="21" width="2.8" height="11" rx="1.4" fill="url(#fr-chrome)" stroke="#4a5a6a" strokeWidth="0.7" />
            <g stroke="#3d8fd0" strokeWidth="1.3" strokeLinecap="round" fill="none">
              <path d="M22 7.2v6.6M19.1 8.9l5.8 3.2M19.1 12.1l5.8-3.2" /><path d="M21 7.9l1 1 1-1M21 13.1l1-1 1 1" strokeWidth="0.9" />
            </g>
            <g transform="translate(21.5 29.5)">
              <path d="M-6 0 C-3.5 -3.6 2.6 -3.6 4.8 0 C2.6 3.6 -3.5 3.6 -6 0 Z" fill="#f08a5a" stroke="#7a3a1e" strokeWidth="0.9" />
              <path d="M4.4 0 L7.6 -2.6 L7 0 L7.6 2.6 Z" fill="#f08a5a" stroke="#7a3a1e" strokeWidth="0.9" strokeLinejoin="round" />
              <circle cx="-3.6" cy="-0.6" r="0.75" fill="#2a1a12" stroke="none" />
              <path d="M-4 1.6 C-1 2.6 2 2.4 3.6 0.8" stroke="#ffd2b8" strokeWidth="0.8" fill="none" strokeLinecap="round" />
            </g>
          </svg>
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
      <button type="button" className={`speed-toggle${speed > 1 ? ' is-on' : ''}`} onClick={() => setSpeed((v) => (v > 1 ? 1 : 2))}
        aria-pressed={speed > 1} title={tl(lang, '快速 ×2', '早送り ×2', 'Fast ×2')}>
        {speed > 1 ? '×2' : <Glyph id="fast" size="1.15em" />}
      </button>
    </>
  )
}
