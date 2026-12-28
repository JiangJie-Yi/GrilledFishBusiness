// (item 1140: out of App.tsx) over the page: the music, closed down, the day's summary, the hover tip, the guides, the register's manual,
// the staff's card, the till, the outfit, the loading veil
import { ownerName } from '@/data/owner'
import { Bgm } from '@/ui/hud/Bgm'
import { ClosedDown } from '@/ui/screens/ClosedDown'
import { CAPITAL } from '@/game/money/economy'
import { Suspense, memo } from 'react'
import { DaySummary } from '@/app/lazyPanels'
import { nameIn, tl } from '@/data/i18n'
import { HoverTip } from '@/ui/hud/HoverTip'
import { SpeakerPlayer } from '@/ui/hud/SpeakerPlayer'
import { tipFor, tipShown } from '@/game/play/dailyTip'
import { DayTip } from '@/ui/hud/DayTip'
import { PhoneOrders } from '@/ui/panels/PhoneOrders'
import { KitchenTickets } from '@/ui/panels/KitchenTickets'
import { RegisterManual } from '@/ui/panels/RegisterManual'
import { RedBook } from '@/ui/panels/RedBook'
import { SafeBox } from '@/ui/panels/SafeBox'
import { TreasureBox } from '@/ui/panels/TreasureBox'
import { TreasureFound } from '@/ui/hud/TreasureFound'
import { WallCard } from '@/shops/grill/decor/WallCard'
import { MeterPanel } from '@/shops/grill/decor/MeterPanel'
import { SackCard } from '@/shops/grill/stock/SackCard'
import { StartOver } from '@/ui/panels/StartOver'
import { dutyDay, ON_DUTY, SPEAKERS, URGED } from '@/game/world/shopState'
import { canPraise, bondOf, PRAISE_AFTER_H } from '@/game/staff/affinity'
import { getClock } from '@/ui/kit/clockStore'
import { businessDay } from '@/game/world/weather'
import { UP_WITH } from '@/shops/grill/bar'
import { afterActs } from '@/game/staff/afterWork'
import { backFromBreak, onBreak } from '@/game/staff/mealBreak'
import { CANDIDATES, wageOf } from '@/game/staff/hiring'
import { ROLES } from '@/data/staff'
import { worksNow } from '@/app/core/worksNow'
import { ownerCard, staffCard } from './staffCard'
import { specialNames } from '@/game/kitchen/daySpecial'
import { MarketCards } from '@/shops/grill/stock/MarketCards'
import { IceBoxCard } from '@/shops/grill/stock/IceBoxCard'
import { useSpecial } from '@/shops/grill/stock/specialNow'
import { StaffPop } from '@/ui/panels/StaffPop'
import { personName } from '@/data/people'
import { urgeWait } from '@/game/staff/urge'
import { TillPanel, type TillDay } from '@/ui/panels/TillPanel'
import { daySummary } from '@/game/money/daySummary'
import { OutfitPanel } from '@/ui/panels/OutfitPanel'
import { LoadingScreen } from '@/ui/screens/LoadingScreen'
import { NO_WEBGL } from '@/app/renderer'
import { FirstDayGuide } from '@/ui/screens/FirstDayGuide'
import type { ChatCore } from '@/app/core/chat'
import type { ViewCore } from '@/app/core/view'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'
import type { KitchenCore } from '@/app/core/kitchen'
import type { PanelsPart } from '@/app/domains/panels'
import type { GuidePart } from '@/app/domains/guide'
import type { DayLogPart } from '@/app/domains/dayLog'
import type { ShopDayPart } from '@/app/domains/shopDay'
import type { StaffPart } from '@/app/domains/staff'
import type { OwnerTillPart } from '@/app/domains/ownerTill'
import type { MenuPart } from '@/app/domains/menu'
import type { NavigationPart } from '@/app/domains/navigation'
import type { DevicePart } from '@/app/domains/device'
import type { StagePart } from '@/app/domains/stage'
import type { AutoPilotPart } from '@/app/domains/autoPilot'
import type { OrdersPart } from '@/app/domains/orders'
import type { BoardPart } from '@/app/domains/board'
import type { TastingPart } from '@/app/domains/tasting'
import { houseLeft } from '@/data/recipes'
import { money } from '@/data/currency'

// (item 804: with the shop open the page is drawn again two or three times a second (the ledger, the talk, the customers), and the menu board
// and the first day's guide were drawn again with it, handed their callbacks made afresh though nothing they show had changed: these drawn again
// only when what they're handed has (the page's props for them held steady, below). Not the 3D scene: held back from the page's drawing, its
// models' Suspense boundaries, while the shop loads, were only ever tried again on their own, each try cut short by the page's next drawing and
// begun again from nothing, its models built anew each time (in development 1.6 million geometries made by the time the veil lifted, against
// 0.14 million, and the heap held at 1.3 GB))
// (the menu board's memo is with its chunk, in app/lazyPanels: item 800)
const FirstDayGuideM = memo(FirstDayGuide)

export function AppOverlays({ chatCore, viewCore, moneyCore, shopCore, kitchenCore, panelsPart, guidePart, dayLogPart, shopDayPart, staffPart, ownerTillPart, menuPart, navigationPart, devicePart, stagePart, autoPilotPart, ordersPart, boardPart, tastingPart }: { chatCore: ChatCore; viewCore: ViewCore; moneyCore: MoneyCore; shopCore: ShopCore; kitchenCore: KitchenCore; panelsPart: PanelsPart; guidePart: GuidePart; dayLogPart: DayLogPart; shopDayPart: ShopDayPart; staffPart: StaffPart; ownerTillPart: OwnerTillPart; menuPart: MenuPart; navigationPart: NavigationPart; devicePart: DevicePart; stagePart: StagePart; autoPilotPart: AutoPilotPart; ordersPart: OrdersPart; boardPart: BoardPart; tastingPart: TastingPart }) {
  const { lang } = chatCore
  const { tillOpen } = viewCore
  const { cash, dayStart, ledger } = moneyCore
  const { ai, hired, hiredOf, hoursToday } = shopCore
  const { dish, stock } = kitchenCore
  const { editOn } = panelsPart
  const { guide, guideDone, tipLater, tipPut, tipsSeen } = guidePart
  const { dayLog, daySum } = dayLogPart
  const { clockDay, closing, dayDone, leaving } = shopDayPart
  const { bossFatigue, closeStaffPop, payOf, staffPop } = staffPart
  const vigor = useSpecial((s) => s.kept.vigor)
  const { closeOutfit, closeTill, outfitOpen, owner, tillAll, tillDrawer, tillLedger, tillLocked, tillTake, tillTakings } = ownerTillPart
  const { menuByRef } = menuPart
  const { tipGo } = navigationPart
  const { glBroke, glLost } = devicePart
  const { flatGrill } = stagePart
  const { bust } = autoPilotPart
  const { startOver } = ordersPart
  const { guideEv, guideShop, popEv } = boardPart
  return (
    <>
<Bgm />
      {bust && <ClosedDown lang={lang} day={bust.day} savings={bust.savings} why={bust.why} takings={ledger.revenue} spent={CAPITAL + ledger.revenue - bust.savings} onRestart={startOver} />}
      {daySum && <Suspense fallback={null}><DaySummary s={daySum.s} day={daySum.day} hours={[daySum.from, daySum.to]} goal={daySum.goal} goalMade={daySum.made} streak={daySum.streak} broke={daySum.broke} lang={lang} onClose={dayDone}
        nameOf={(key) => { const e = Object.values(menuByRef.current).flat().find((x) => x.key === key); return e ? nameIn(lang, e) : specialNames(key)?.[lang] ?? key }}
        whoOf={(id) => { const w = Object.values(CANDIDATES).flat().find((x) => x.id === id); return w ? personName(w, lang) : id }} /></Suspense>}
      <HoverTip hidden={editOn} />
      {/* (the speaker's own card: the music's switch, the songs, how loud (item 1682)) */}
      <SpeakerPlayer lang={lang} hidden={editOn} />
      {guide && guideShop && !editOn && !flatGrill && (
        <FirstDayGuideM lang={lang} takings={ledger.revenue} shop={guideShop} onSkipTime={guideEv.onSkipTime} onDone={guideDone} />
      )}
      {/* (something to try today, from the second day, while the shop's shut (ui/DayTip, item 175)) */}
      {(() => {
        const tip = tipFor(clockDay, tipsSeen, !houseLeft(tastingPart.notes).length)
        return tip && tipShown({ tip, open: ai || closing || leaving, dismissedDay: tipPut, day: clockDay, busy: guide || !!daySum || editOn || !!bust })
          ? <DayTip lang={lang} tip={tip} onGo={tipGo} onLater={tipLater} /> : null
      })()}
      <RegisterManual lang={lang} />
      <RedBook lang={lang} />
      {/* (item 1874: the electricity and the water meters', by a click on either; item 1879: the chest's under the beckoning cats) */}
      <MeterPanel lang={lang} />
      {/* (item 2021: an opened sack of rice's, by a click on it) */}
      <SackCard lang={lang} />
      <TreasureBox lang={lang} />
      <SafeBox lang={lang} />
      {/* (item 2032: the scooter's card and the picture from the market; the ice box's, and the book of fish rubbings) */}
      <MarketCards lang={lang} stock={stock} />
      <IceBoxCard lang={lang} />
      <TreasureFound lang={lang} />
      {/* (item 2034: something new hung by the way in) */}
      <WallCard lang={lang} />
      {/* (另起爐灶's card (item 1588), asked from the rating drawer's own tab for it (item 1610) and the office's foot) */}
      <StartOver lang={lang} onConfirm={startOver} />
      <PhoneOrders lang={lang} />
      {/* (the kitchen's tickets, opened by a click on its order printer or a ticket on the rail (item 1539)) */}
      <KitchenTickets lang={lang} />
      {(() => {
        // (any of the hired, on today's shift or not: one living upstairs on their day off clicked is after work's too (item 1164))
        const w = staffPop ? hiredOf(dish.id).find((x) => x.id === staffPop.id) : undefined
        // (item 1860: the owner's own card, from his face on the office's roster)
        const boss = staffPop?.id === 'owner'
        const r = w ? hired[dish.id]?.[w.id] : undefined
        const h = w ? hoursToday(w.id) : 0, done = r?.praised === dutyDay(ai), ok = !!w && !!r && canPraise(h, done)
        // (off duty (out of the door, up the stair, or not on today): after work's things instead (items 770, 796))
        const ck = getClock(), aday = businessDay(ck.day, Math.floor(ck.minute)), li = lang === 'ja' ? 1 : lang === 'en' ? 2 : 0
        // (item 1975: out on their break, till they're back at their place, neither: there's nobody to thank or hurry, and their night's not done)
        const resting = !!w && (onBreak(w.id) || (ai && backFromBreak(w.id, aday) && !ON_DUTY.in.has(w.id))), off = !!w && !resting && (!ON_DUTY.in.has(w.id) || ON_DUTY.out.has(w.id))
        // (item 770: the owner's one evening: an hour together already set tonight with another, none with this one)
        const busy = UP_WITH.id !== null && UP_WITH.day === aday && !UP_WITH.done && UP_WITH.id !== w?.id
        const after = off && w && r ? afterActs({ female: w.look.female, lives: !!r.lives, bond: bondOf(r.bond) }, r, aday, busy).map(({ act, why }) => ({
          id: act.id, label: act.label[li],
          hint: tl(lang, `${act.hint[0]}（好感 +${act.bond}${act.cost ? `，${money(act.cost)}` : ''}）`, `${act.hint[1]}（好感度 +${act.bond}${act.cost ? `、${money(act.cost)}` : ''}）`,
            `${act.hint[2]} (bond +${act.bond}${act.cost ? `, ${money(act.cost)}` : ''})`),
          why: why === 'done' ? (act.dorm ? tl(lang, '今晚已經一起度過了', '今夜はもう一緒に過ごした', 'Already spent the evening together') : tl(lang, '今天已經說過了', '今日はもう声をかけた', 'Already thanked today'))
            : why === 'busy' ? tl(lang, '老闆今晚已經跟別人約好了', '今夜はもう先約がある', 'The owner’s evening is already spoken for')
            : why === 'bond' ? tl(lang, `再熟一點才行（好感 ${act.minBond} 以上）`, `もう少し打ち解けてから（好感度 ${act.minBond} 以上）`, `Once closer (bond ${act.minBond} or more)`) : null })) : null
        const bossName = ownerName(owner, lang)
        const who = boss ? ownerCard(lang, bossName, bossFatigue, vigor, dayLog, ai ? dayStart.current : null)
          : w && r ? staffCard(lang, w, r, ROLES[dish.id]?.find((x) => x.role === w.role), { hour: payOf(dish.id, w), market: wageOf(w.role, w) },
            ai ? worksNow({ [w.id]: r }, dayStart.current).get(w.id) ?? null : null, ON_DUTY.out.has(w.id) && !resting, resting) : null
        return (
          <StaffPop lang={lang} at={w || boss ? staffPop : null} name={w ? (SPEAKERS.get(w.id) ?? personName(w, lang)) : boss ? bossName : ''} who={who} praiseOk={ok}
            praiseWhy={done ? tl(lang, '今天已經稱讚過了', '今日はもう褒めた', 'Already praised today')
              : ok ? tl(lang, `上了 ${h.toFixed(1)} 小時的班：稱讚（好感 +3）`, `${h.toFixed(1)} 時間勤務：褒める（好感度 +3）`, `On ${h.toFixed(1)} h: praise (bond +3)`)
                : tl(lang, `上班滿 ${PRAISE_AFTER_H} 小時後才能稱讚`, `${PRAISE_AFTER_H} 時間働いてから褒められる`, `Praise after ${PRAISE_AFTER_H} hours on`)}
            urgeWait={w ? urgeWait(URGED.get(w.id), performance.now()) : 0}
            // (from the office, one not at work isn't there to be thanked or asked down)
            after={boss || resting || (off && staffPop?.sheet) ? 'away' : after}
            onPraise={popEv.onPraise} onUrge={popEv.onUrge} onTreat={popEv.onTreat} onAfter={popEv.onAfter} onClose={closeStaffPop} />
        )
      })()}
      <TillPanel lang={lang} open={tillOpen} cash={cash} read={tillDrawer} locked={tillLocked} onTake={tillTake} onTakings={tillTakings} onAll={tillAll}
        onLedger={tillLedger} onClose={closeTill}
        today={((): TillDay => {
          // (the day so far, as the closing sheet will reckon it (game/daySummary), from the books at the opening; none before it's opened)
          const s = dayStart.current
          if (!tillOpen || !s) return null
          const sum = daySummary(s.ledger, ledger, [], {})
          const d = (k: keyof typeof ledger) => Math.max(0, ((ledger[k] as number | undefined) ?? 0) - ((s.ledger[k] as number | undefined) ?? 0))
          return { from: s.from, revenue: sum.revenue, cashIn: d('tillIn'), taken: d('till'), spent: sum.revenue - sum.profit, profit: sum.profit }
        })()} />
      <OutfitPanel lang={lang} open={outfitOpen} onClose={closeOutfit} />
      {/* (item 1845: none where the browser gives no 3D view at all: no shop's coming, and it lay over the card that says so (AppCanvas) till every
          one of the shop's files had been fetched for nothing) */}
      {!NO_WEBGL && <LoadingScreen scene={!flatGrill} broke={glBroke} lost={glLost} />}
    </>
  )
}
