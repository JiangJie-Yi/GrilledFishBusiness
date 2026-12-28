// (item 1140: out of App.tsx) running the shop on its own, and going bust
import { useState, useRef, useEffect } from 'react'
import { BANKRUPT_AT, warningsDue, bankrupt, restockOrder, autoOpeningOrder, fairPrice, hasFood } from '@/game/money/economy'
import { marketDay, pricesOn } from '@/game/money/market'
import { tl, UI, type Lang } from '@/data/i18n'
import { rotaDay } from '@/app/core/rotaDay'
import { dutyDay, SHOP, ON_DUTY, PAID, NIGHT_OFF, PREP_CREW, SENT_HOME, STOCK_TILL, workedToday } from '@/game/world/shopState'
import { usePanelSound } from '@/ui/kit/uiSound'
import { buyPlan } from '@/game/stock/usePace'
import { deliverySays } from '@/data/deliveryText'
import { askFor, budgetNow, dueSaid, foodComing, ON_ORDER, orderIn, riceBuy, withOrders } from '@/shops/grill/stock/onOrder'
import { riceNow } from '@/shops/grill/kitchen/riceStore'
import { atMarket, callBack } from '@/shops/grill/stock/marketNow'
import { atMeal, mealAfter } from '@/shops/grill/stock/specialNow'
import { LAST_ORDER, CLOSE_HOME, CLOSE_DORM, NIGHT_OFF_CALL } from '@/data/commuteLines'
import { gameMinutes, CLOSE_HURRY } from '@/app/timing'
import { staysOn } from '@/game/guests/lastOrders'
import { nightOver, seenNow } from '@/game/service/closing'
import { DISHES } from '@/data/menu'
import { talkersOf, delayOf, lineOf } from '@/game/staff/commute'
import { minutesNow, getClock } from '@/ui/kit/clockStore'
import { type Worker as Hand, ROLES } from '@/data/staff'
import { dayBond, payBond, WORN_AT, givesNotice, QUIT_AFTER, bondLogged, bondOf, dayPairs, LOW_BOND, owedDays, type Like } from '@/game/staff/affinity'
import { natureOf } from '@/game/staff/nature'
import { charmTonight } from '@/game/staff/charm'
import { nerveOf } from '@/game/staff/nerve'
import { callsNightOff, creditGone } from '@/game/staff/nightOff'
import { businessDay, weatherOf } from '@/game/world/weather'
import { CANDIDATES, wageOf, fillHires, handsOf } from '@/game/staff/hiring'
import { weekPlanned } from '@/game/staff/rotaPlan'
import { priceLevel, priceTurn, repriced } from '@/game/money/autoPrice'
import { EARLY_FEW, earlyOff } from '@/game/staff/earlyOff'
import { lodgeDayBond, movesOut, asksToday, hasRoom, lodgeWhy } from '@/game/staff/lodging'
import { companionDayBond, staysCompanion, type Mate, asksToStay } from '@/game/staff/companion'
import { partnerOf } from '@/game/staff/romance'
import { readyWith } from '@/game/staff/heartDay'
import { endHearts, heartsOn, sayHearts } from './hearts'
import { type Lodger, tonightWith, afterTogether, TOGETHER_BOND } from '@/game/staff/nightTogether'
import { BENCH, NIGHT_WITH, payIn, TILL_CASH } from '@/shops/grill/bar'
import { personName } from '@/data/people'
import { type AfterId, nightBond } from '@/game/staff/afterWork'
import { dutyOf, shutDay, signedFor, weekFrom } from '@/game/staff/shifts'
import { hoursOn } from '@/game/staff/rotaView'
import { AFTER_NIGHT } from '@/data/afterLines'
import { tabTotal, paysByCard, tenderOf, takeTakings, autoSweep } from '@/game/money/till'
import { unitsOf } from '@/data/cash'
import { daySummary, soldBetween, addDay } from '@/game/money/daySummary'
import { nightsIn, workDone } from '@/game/staff/attendance'
import { worksNow } from '@/app/core/worksNow'
import { hhmm } from '@/game/world/clock'
import { inHours, lateBy, CLOSE_AT, paidSheet } from '@/game/world/hours'
import { REGISTER } from '@/shops/grill/till/cashRegister'
import { buyerIn } from '@/game/stock/stocker'
import { menuMix, standardsDue } from '@/game/kitchen/menuMix'
import { MENU_MIN, MENU_MAX, MENU_MAKE } from '@/data/recipes'
import { CHEF_TALK } from '@/data/chefTalk'
import { closedLeave } from '@/shops/grill/staff/closedTalk'
import { gameWatch, paused } from '@/scene/kit/speed'
import type { MoneyCore } from '@/app/core/money'
import type { ChatCore } from '@/app/core/chat'
import type { ShopCore } from '@/app/core/shop'
import type { ShopDayPart } from './shopDay'
import type { GuestsPart } from './guests'
import type { KitchenCore } from '@/app/core/kitchen'
import type { StagePart } from './stage'
import type { StockPart } from './stock'
import type { StaffPart } from './staff'
import type { DayLogPart } from './dayLog'
import type { OwnerTillPart } from './ownerTill'
import type { ChefPart } from './chef'
import { money } from '@/data/currency'

/** (item 1645: out of the night's close, said too on a night the auto-run calls off) one giving notice */
const quitText = (w: Hand, lang: Lang) => tl(lang, `${personName(w, lang)}遞了辭呈：「老闆，我做到今天就好……」（好感度連續 ${QUIT_AFTER} 天低於 ${LOW_BOND}）`,
  `${personName(w, lang)}が辞表を出した：「店長、今日で辞めさせてください……」（好感度が${QUIT_AFTER}日続けて${LOW_BOND}未満）`,
  `${personName(w, lang)} handed in their notice: "Boss, today's my last day..." (their bond under ${LOW_BOND} ${QUIT_AFTER} days running)`)
/** one a day from giving notice; (item 1645, the owner's 「然後薪水發不出來員工還會來嗎?? 會不會影響好感度?」) the shop unable to pay its way
 * that day (`owed`), it's their pay they're unhappy about, and the books out of the red what helps most (a staff dinner's paid in cash) */
const warnText = (w: Hand, lang: Lang, owed: boolean) => (owed
  ? tl(lang, `${personName(w, lang)}看起來很不開心：薪水一直沒發，再這樣下去可能會辭職（帳上轉正最要緊；稱讚、讓人休息也會好一點）`,
    `${personName(w, lang)}はかなり不満そうだ：給料が出ていない。このままだと辞めるかも（まず黒字に戻すこと。褒める、休ませるのも効く）`,
    `${personName(w, lang)} looks very unhappy: their pay hasn't come through, and they may quit (the books out of the red matters most; praise or rest would help too)`)
  : tl(lang, `${personName(w, lang)}看起來很不開心，再這樣下去可能會辭職（稱讚、員工聚餐、員工旅遊、讓人休息會好一點）`,
    `${personName(w, lang)}はかなり不満そうだ。このままだと辞めるかも（褒める、食事会、社員旅行、休ませる）`,
    `${personName(w, lang)} looks very unhappy and may quit (praise, a staff dinner or trip, or rest would help)`))

export function useAutoPilot(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, dayLogPart: DayLogPart, shopDayPart: ShopDayPart, staffPart: StaffPart, guestsPart: GuestsPart, stockPart: StockPart, ownerTillPart: OwnerTillPart, chefPart: ChefPart, stagePart: StagePart) {
  const { lang, say, talk } = chatCore
  const { bills, book, cash, dayStart, entriesOf, entryCountNow, ledgerNow, owing, savings, setMenuBy } = moneyCore
  const { ai, auto, hired, lastOpenDay, setAi, setAuto, setHired, staffOf, visitsNow } = shopCore
  const { active, openFresh, sellable, stock } = kitchenCore
  const { dayLogNow, setDayLog, setDaySum } = dayLogPart
  const { closing, closingAt, commuters, leaving, sayStaff, setClosing, setLeaving } = shopDayPart
  const { hire, hiredNow, pairsNow, setPairs, setThree, setTies, threeNow, tiesNow } = staffPart
  const { guestsRef } = guestsPart
  const { cashNow } = stockPart
  const { fromTill } = ownerTillPart
  const { addTalk, cooksNow, makeMenu } = chefPart
  const { dousing } = stagePart
  // (the shop's savings watched (item 239, the owner's, 2026-11-17: 「存款-10w就直接收店」): said once each on the way down, under nought and
  // under -50,000; at -100,000 the business stopped at once (those in the room gone with it, as stopping it by hand does), the closing-down
  // sheet over everything, and only starting over goes on)
  // (item 1645: and with the suppliers' credit run out (game/money/economy's stockBudget), the auto-run unable to open (game/staff/
  // nightOff's creditGone): no next night would be different; the sheet says why (ui/screens/ClosedDown))
  const [bust, setBust] = useState<{ day: number; savings: number; why?: 'credit' } | null>(null)
  const warnedAt = useRef<number[]>([])
  /** the business stopped at once, the closing-down sheet over everything */
  const goBust = (why?: 'credit') => {
    setBust({ day: Math.max(1, SHOP.day), savings, why })
    setAuto(false)
    setClosing(false)
    setLeaving(false)
    setAi(false)
    SHOP.walking.clear()
    SHOP.hurry = false
  }
  useEffect(() => {
    if (bust) return
    for (const w of warningsDue(savings, warnedAt.current)) {
      warnedAt.current = [...warnedAt.current, w]
      // (item 1645: from under nought what's bought in for the shop goes on credit, down to the line; item 1738: the lines said in the
      // currency shown, the thresholds the books' own NT$)
      say(w === 0
        ? tl(lang, `存款見底了：之後進貨先賒帳，跌到 ${money(BANKRUPT_AT)} 就得收店`, `貯金が底をつきました：仕入れはツケにします。${money(BANKRUPT_AT)} で閉店です`,
          `Savings gone: stock is bought on credit from now on; at ${money(BANKRUPT_AT)} the shop closes for good`)
        : tl(lang, `存款跌破 ${money(w)}：再少 ${money(w - BANKRUPT_AT)} 就得收店`, `貯金が ${money(w)} を割りました：あと ${money(w - BANKRUPT_AT)} で閉店です`, `Savings under ${money(w)}: ${money(w - BANKRUPT_AT)} more and the shop closes`))
    }
    if (!bankrupt(savings)) return
    goBust()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savings, bust, setAuto, setClosing, setLeaving, setAi])
  usePanelSound(!!bust)
  // (shut up for the day: the owner calls last orders; nobody more comes in (Roasting), those here eat, pay and walk out of the door)
  useEffect(() => {
    if (!closing || !ai) return
    sayStaff.current('owner', LAST_ORDER, SHOP.day)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing, sayStaff])
  // (the last customer out of the door (not just done eating: those paying, at the toilet, walking out are still in the room, and stopping
  // the business took them all away at once): the staff walk out, and then the shop is shut)
  useEffect(() => {
    if (!closing || leaving) return
    if (!ai) {
      setClosing(false)
      return
    }
    // (by the game's clock, not the wall's: at ×2 a wait of seconds was twice the hours, and one customer left waiting or eating for ever
    // kept the shop open till morning (the owner saw the day's sheet at 08:08): half an hour past closing time those left are hurried out
    // (SHOP.hurry: Roasting), an hour past it the shop's shut whoever's still in (CLOSE_HARD))
    const wait = window.setInterval(() => {
      const late = gameMinutes() - closingAt.current
      SHOP.hurry = late >= CLOSE_HURRY
      SHOP.late = late
      // (item 838, the Tester window's: at CLOSE_HARD the staff went home with the last still in the till's queue, the cashier with them, a
      // server called round to ring each up, the shop shut 54 minutes past its time. Those still eating or waiting are seen out at
      // CLOSE_HARD as before; those already up and paying, walking out, are waited for a while more (CLOSE_LAST), the cashier stays: staysOn's)
      const eating = (guestsRef.current[DISHES[active].id] ?? []).some((g) => g.state === 'waiting' || g.state === 'eating')
      // (item 1403: nor with a takeaway rung in or ordered through an app still to be fetched)
      // (item 1837: nor on a takeaway taken and not in its customer's hands yet: made and handed over first, or, out of time, sorry said and its money
      // given back (Roasting). Only those left, the few it takes stay for them (game/guests/lastOrders' staysOn, lastCrew), the rest done for the night
      // and off home (shopSim), the shop shut once the last's been handed over and is out of the door)
      // (item 1842: with the shop on the screen, nobody off home till the last of them's out of the door, however late; those hours for a window that's put away)
      const seen = seenNow(performance.now(), SHOP.drawnAt)
      const stay = staysOn({ eating, diners: SHOP.inRoom - SHOP.callers, callers: SHOP.callers, toGo: SHOP.owed + SHOP.toFetch, late, seen })
      if (stay === 'few') SHOP.few = true
      if (stay !== 'none') return
      // (item 2032: the last of them gone, a rare fish kept for after closing's grilled now; the crew wait for theirs)
      if (mealAfter()) return
      window.clearInterval(wait)
      setLeaving(true)
    }, 300)
    return () => window.clearInterval(wait)
  }, [closing, leaving, ai, active, setClosing, closingAt, guestsRef, setLeaving])
  useEffect(() => {
    if (!leaving) return
    // (one or two of those going home say goodbye on their way to the door, the owner answering (game/commute))
    // (item 1837: not one gone already, or on their way out: their shift done, or not needed for the last takeaways)
    const day = SHOP.day, goers = commuters().filter((w) => !ON_DUTY.out.has(w.id) && !SHOP.walking.has(w.id))
    let first = Infinity
    const timers: number[] = []
    const talkers = talkersOf(goers.map((w) => w.id), day), talkAt: number[] = []
    talkers.forEach((id, k) => {
      const at = (delayOf(id, day) + 0.6 + k * 1.8) * 1000
      first = Math.min(first, at)
      talkAt.push(at)
      timers.push(window.setTimeout(() => sayStaff.current(id, CLOSE_HOME, day, k), at))
    })
    const dormAt = (Number.isFinite(first) ? first : 600) + 1800
    timers.push(window.setTimeout(() => sayStaff.current('owner', CLOSE_DORM, day), dormAt))
    // (item 1264, the owner's 「在沒營業的狀態下，我發現老闆與員工之間沒甚麼交流」: and the rest of them, those going home and those going up the
    // stair to their rooms, each saying so as they set off, the owner answering each (shops/grill/staff/closedTalk))
    closedLeave({ lang, shop: DISHES[active].id }, goers.map((w) => w.id), talkers, talkAt, dormAt)
    // (shut once everyone's out of the door or up the stair (each walks off at their own moment: game/commute), at the latest after 40 s)
    // (item 1833: the game standing still meanwhile, they aren't walking: not counted (the window made as small as a phone's for that long as they went, the
    // shop shut with them gone mid-walk))
    // (item 1842: with the shop on the screen, once the last of them's out of sight, and any customer still in: `bare`, how long nobody has been; the latest
    // below only for a window that's put away, from when it was (game/service/closing's nightOver). By the clock alone the day's sheet came up over one of the
    // floor still sweeping every night, and on a busy one at x3 over three customers in the till's line)
    const bare = gameWatch(), away = gameWatch()
    let setOff = gameMinutes(), awayFrom = setOff, bareFrom = setOff
    const poll = window.setInterval(() => {
      const nowM = gameMinutes(), seen = seenNow(performance.now(), SHOP.drawnAt)
      // (item 2032: the owner at a rare fish of his own: the night's not over till he's had it)
      if (atMeal()) { bare.again(); away.again(); setOff = awayFrom = bareFrom = nowM; return }
      if (SHOP.walking.size > 0 || (seen && SHOP.inRoom > 0)) { bare.again(); bareFrom = nowM }
      // (item 1300: one of them at a drink of their own before they go (GuestBar3D's sipStart, half a minute and more): the cut-offs below
      // counted from when they're done, the walk home after it not cut short (they vanished on the way, the shop shut behind them))
      const busy = performance.now() - (SHOP.sipAt ?? -1e9) < 1000
      if (busy || SHOP.inRoom > 0) setOff = nowM
      if (busy) bareFrom = nowM
      if (busy || seen) { away.again(); awayFrom = nowM }
      // (the latest by the wall's clock, 40 s from when they set off, or 45 of the game's minutes after it (item 339: it was the hour
      // customers are seen out at, so when the last were seen out at it the shop shut a moment later, whoever was still on their way out:
      // those going up the stair gone mid-walk, never reaching it). Item 838: from when they set off, not from that hour: those still
      // paying are waited for now (CLOSE_LAST), so they can set off 20 minutes after it, and tired (walking at half) they took 22 of the
      // 25 left, the shop shutting at 05:40 against a cut-off of 05:45)
      if (nightOver({ bare: bare.gone(), bareMin: nowM - bareFrom, seen, since: nowM - setOff, away: away.gone(), awayMin: nowM - awayFrom, late: nowM - closingAt.current })) {
        window.clearInterval(poll)
        // (item 1842: with the shop on the screen there's never anyone left by then: who, if there is)
        if (import.meta.env.DEV && seen && (SHOP.walking.size > 0 || SHOP.inRoom > 0)) console.warn(`[closing] shut with ${SHOP.inRoom} customers in, and of the staff: ${[...SHOP.walking].join(', ') || 'none'}`)
        // (item 1040, the Tester window's 895: not leaving from this moment for those who walk them out (GuestBar3D's servers), not from the
        // effect's after the redraw: in the frame or two between, a server just done and idle was sent out again and put back among those
        // walking, the trip dropped as it went false and never taken off: the next night's close waited its 40 s or 45 minutes for him)
        SHOP.leaving = false
        SHOP.walking.clear()
        SHOP.hurry = false
        setAi(false)
        setClosing(false)
        setLeaving(false)
        // (the night's done: the fire put out (item 270))
        dousing.current = true
        // (the night's rest won't take all of a run of days' tiredness away (game/shifts)); and the day's feelings (game/affinity, item 323):
        // each who worked it by their hours, how worn they went home, whether the shop paid its way; the pairs by who worked it together;
        // one unhappy too long gives notice (a day before, they look it)
        {
          const day = SHOP.day, unpaid = cashNow.current < 0
          // (item 1645: and how many days running each one's day's ended unpaid: said as they come in (data/commuteLines' owedLines))
          const res = new Map<string, { bond: number; low: number; unpaid: number }>()
          const crew: ({ id: string; dorm: boolean; worn: boolean } & Like)[] = []
          const quits: { shop: string; w: Hand }[] = [], warns: Hand[] = []
          for (const [shop, ws] of Object.entries(hiredNow.current)) for (const [id, r] of Object.entries(ws)) {
            if (r.last !== day) continue
            const w = CANDIDATES[shop]?.find((x) => x.id === id)
            // (item 1969: as one like them takes the day; and what they and the rest are like, for what a day together makes of them)
            // (item 1975: the hours they've worked: one on the early shift, home since 00:30, had the hours till the shutting counted to them, a long day every night)
            const out = { ...dayBond(r.bond, { hours: workedToday(id), signed: signedFor(w?.role), fatigue: r.fatigue, unpaid }, r.low, w && natureOf(w)), unpaid: owedDays(r.unpaid, unpaid) }
            if (!w) { res.set(id, out); continue }
            // (paid against the going rate, and living in as they wanted (items 370, 361))
            // (and his companion's day with him, item 696)
            out.bond = Math.max(0, Math.min(100, out.bond + payBond(w.wage + (r.raise ?? 0), wageOf(w.role, w)) + lodgeDayBond(id, r.lives, w.role)
              + companionDayBond({ id, female: w.look.female, years: w.years, bond: out.bond, lives: r.lives, companion: r.companion })))
            res.set(id, out)
            crew.push({ id, dorm: !!r.lives, worn: r.fatigue >= WORN_AT, nature: natureOf(w), nerve: nerveOf(w) })
            if (givesNotice(out.low)) quits.push({ shop, w })
            else if (out.low === QUIT_AFTER - 1) warns.push(w)
          }
          // (a night together upstairs (game/nightTogether, item 637): of those living in and staying on, a woman of age fond enough, the
          // fondest, if the night's dice say so; the owner goes up the stair to her instead of to his futon (Boss), the room upstairs shows
          // the two of them (DormRoom); her feeling up a little for it)
          const lodgers: Lodger[] = []
          for (const [shop, ws] of Object.entries(hiredNow.current)) for (const [id, r] of Object.entries(ws)) {
            const w = CANDIDATES[shop]?.find((x) => x.id === id)
            // (item 1684: nor one going out with one of the others)
            if (!w || quits.some((q) => q.w.id === id) || partnerOf(id, tiesNow.current)) continue
            lodgers.push({ id, female: w.look.female, years: w.years, lives: !!r.lives, bond: res.get(id)?.bond ?? r.bond ?? 0 })
          }
          // (item 696: his companion, staying on and still that, goes up with him every night, not by chance)
          let mine: string | null = null
          for (const [shop, ws] of Object.entries(hiredNow.current)) for (const [id, r] of Object.entries(ws)) {
            const w = CANDIDATES[shop]?.find((x) => x.id === id)
            if (mine || !w || quits.some((q) => q.w.id === id)) continue
            if (staysCompanion({ id, female: w.look.female, years: w.years, bond: res.get(id)?.bond ?? r.bond ?? 0, lives: r.lives, companion: r.companion })) mine = id
          }
          const her = tonightWith(lodgers, day, undefined, mine)
          NIGHT_WITH.id = her; NIGHT_WITH.day = day; NIGHT_WITH.up = false
          if (her) {
            const w = Object.values(CANDIDATES).flat().find((x) => x.id === her)
            if (w && her === mine) window.setTimeout(() => talk('owner', tl(lang, `收拾好店面，${personName(w, lang)}在樓梯口等著。兩人關了燈，一起上了二樓。`,
              `店を片付けると、${personName(w, lang)}が階段の下で待っていた。二人で灯りを消し、一緒に二階へ上がった。`,
              `The shop put to bed, ${personName(w, lang)} is waiting at the foot of the stair. The lights out, the two of them go up together.`)), 0)
            else if (w) window.setTimeout(() => talk('owner', tl(lang, `收拾好店面，老闆沒有鋪自己的地鋪，悄悄上了二樓。${personName(w, lang)}還沒睡。`,
              `片付けを終えた店主は、自分の布団は敷かずに、そっと二階へ上がった。${personName(w, lang)}はまだ起きている。`,
              `The shop put to bed, the boss doesn't lay out his own futon tonight; he slips upstairs. ${personName(w, lang)} is still awake.`)), 0)
          }
          // (item 1860: each one's attendance and pay for the day, as it was paid (game/staff/attendance), for their card in the office)
          const works = worksNow(Object.assign({}, ...Object.values(hiredNow.current)), dayStart.current)
          // (item 1684: and what living under one roof does between them (game/staff/romance): those upstairs closer for the night, a man and
          // a woman more so; some start going out, have a spat, make up, break up. Item 1960: and the road there a step at a time, three of them in it at once, two who don't get on
          // having words, and one of them moving out over it (game/staff/heartDay); each said in the log)
          const hearts = endHearts({ day, hired: hiredNow.current, pairs: dayPairs(pairsNow.current, crew), ties: tiesNow.current, three: threeNow.current, bond: (id) => res.get(id)?.bond,
            leaving: new Set(quits.map((q) => q.w.id)), night: her })
          pairsNow.current = hearts.pairs
          tiesNow.current = hearts.ties
          threeNow.current = hearts.three
          setPairs(hearts.pairs)
          setTies(hearts.ties)
          setThree(hearts.three)
          // (and living upstairs (game/lodging, item 361): one who wants to and is fond enough asks; one fallen out with him moves out)
          const asks: Hand[] = [], leaves: Hand[] = [], stays: Hand[] = [], ends: Hand[] = [], nights: { w: Hand; id: AfterId }[] = []
          setHired((h) => {
            // (item 696: one asking to stay at a time; none while he has a companion)
            let taken = Object.values(h).some((ws) => Object.values(ws).some((r) => r.companion || (r.compAsk ?? -1) >= 0))
            return Object.fromEntries(Object.entries(h).map(([shop, ws]) => [shop, Object.fromEntries(Object.entries(ws)
            .filter(([id]) => !quits.some((q) => q.shop === shop && q.w.id === id) && !(hearts.goes?.quits && hearts.goes.id === id))
            .map(([id, r]) => {
              let next = { ...shutDay(r, day), ...(res.get(id) ?? {}) }
              // (item 1860: and their day's attendance and pay, for their card)
              const done = works.get(id)
              if (done) next = workDone(next, done)
              // (each one's day, its ups and downs together, in their log (item 696); and the night together's own)
              next = { ...next, bondLog: bondLogged(next.bondLog, { d: day, k: 'day', v: bondOf(next.bond) - bondOf(r.bond) }) }
              if (id === her) next = { ...next, bond: afterTogether(next.bond ?? 0), bondLog: bondLogged(next.bondLog, { d: day, k: 'night', v: TOGETHER_BOND }) }
              // (item 1960: what's gone on between them, and the owner's part in it, on theirs; out of the room upstairs over a quarrel, they won't ask to be back in it for a while)
              next = heartsOn(next, id, hearts, day)
              const w = CANDIDATES[shop]?.find((x) => x.id === id)
              // (items 770: one living upstairs, not hers tonight, comes to him of their own accord some nights (game/afterWork's nightBond))
              const nb = w && id !== her && next.lives ? nightBond({ id, female: w.look.female, lives: true, bond: bondOf(next.bond) }, day, next) : null
              if (w && nb) {
                next = { ...next, afterDay: day, bond: Math.min(100, bondOf(next.bond) + nb.bond), bondLog: bondLogged(next.bondLog, { d: day, k: nb.act.id, v: nb.bond }) }
                if (!nights.some((q) => q.w === w)) nights.push({ w, id: nb.act.id })
              }
              if (w && movesOut(next)) { next = { ...next, lives: false }; if (!leaves.includes(w)) leaves.push(w) }
              else if (w && asksToday(id, next, day + 1, w.role, nightsIn(next))) { next = { ...next, lodgeAsk: day + 1 }; if (!asks.includes(w)) asks.push(w) }
              // (item 696: his companion fallen out of fondness, or moved out, his companion no longer; one this fond asks to stay)
              const mate: Mate | null = w ? { id, female: w.look.female, years: w.years, bond: bondOf(next.bond), lives: next.lives, companion: next.companion, compAsk: next.compAsk, compNo: next.compNo } : null
              if (w && mate && next.companion && !staysCompanion(mate)) { next = { ...next, companion: false }; if (!ends.includes(w)) ends.push(w) }
              // (item 1960: and it's come all the way to it between them)
              else if (w && mate && !partnerOf(id, hearts.ties) && readyWith(hearts.ties, id) && asksToStay(mate, day + 1, taken, hasRoom(Object.values(ws).filter((x) => x.lives).length))) {
                next = { ...next, compAsk: day + 1 }
                taken = true
                if (!stays.includes(w)) stays.push(w)
              }
              return [id, next]
            }))]))
          })
          window.setTimeout(() => {
            for (const w of asks) {
              const why = lodgeWhy(w.id, w.role)[lang === 'ja' ? 'ja' : lang === 'en' ? 'en' : 'zh']
              // (item 1224: with a button to their card in the office)
              talk('staff', tl(lang, `${personName(w, lang)}：「老闆，我可以住二樓嗎？${why}……」（到辦公室的員工卡片准或不准）`,
                `${personName(w, lang)}「店長、二階に住ませてもらえませんか？${why}……」（事務所のスタッフカードで決める）`,
                `${personName(w, lang)}: "Boss, could I live upstairs? ${why}..." (Yes or no on their card in the office)`), undefined, undefined, { staff: w.id, ask: 'lodge' })
            }
            for (const w of stays) talk('staff', tl(lang, `${personName(w, lang)}紅著臉，小聲地說：「老闆……我可以住下來嗎？想離你近一點。」（到辦公室的「關係」回答）`,
              `${personName(w, lang)}が顔を赤らめて小声で言った。「店長……ここに住んでもいいですか？もっと近くにいたいんです。」（事務所の「関係」で答える）`,
              `${personName(w, lang)}, blushing, says quietly: "Boss... could I stay here? I'd like to be closer to you." (Answer in the office's Relations)`), undefined, undefined, { staff: w.id, ask: 'stay' })
            for (const w of ends) talk('staff', tl(lang, `${personName(w, lang)}：「我們……還是當同事就好。」（好感降了，不再陪伴老闆）`,
              `${personName(w, lang)}「私たち……やっぱり同僚のままでいましょう。」（好感度が下がり、付き添いをやめた）`,
              `${personName(w, lang)}: "Maybe we should... just be colleagues." (Her bond fell; she no longer keeps you company)`))
            for (const w of leaves) talk('staff', tl(lang, `${personName(w, lang)}搬出了二樓：「我還是自己住好了。」`, `${personName(w, lang)}が二階を出た。「やっぱり自分で部屋を借ります。」`,
              `${personName(w, lang)} moved out from upstairs: "I'd rather find my own place."`))
            // (items 770: the nights one of them came to him of their own accord)
            for (const { w, id } of nights) {
              const pool = AFTER_NIGHT[id]
              if (pool) talk('staff', `${lineOf(pool[lang], 0, day).replaceAll('{n}', personName(w, lang))}${tl(lang, '（好感上升）', '（好感度アップ）', ' (fonder)')}`)
            }
          }, 0)
          sayHearts(hearts.news, lang, talk)
          for (const { w } of quits) talk('staff', quitText(w, lang))
          for (const w of warns) talk('staff', warnText(w, lang, unpaid), undefined, undefined, { staff: w.id, ask: 'mood' })
        }
        // (a bill still not paid with the last customer gone (their figure gone some way without getting to the till): paid on their way out
        // as anyone's is (item 210: counted as paid, its money in hand with no card's fee and never in the drawer), a card's or cash into the
        // drawer, then nothing owed)
        for (const tabs of Object.values(bills.current)) for (const [g, t] of Object.entries(tabs)) {
          if (!owing.current.has(t)) continue
          const id = Number(g), due = tabTotal(t)
          if (due > 0) payIn(id, due, paysByCard(id), tenderOf(unitsOf(due), id))
        }
        for (const t of owing.current) t.settled = true
        owing.current.clear()
        // (the day's closing sheet: the books since opening, the customers who came, what sold)
        const st = dayStart.current
        if (st) {
          dayStart.current = null
          // (item 1468: and who the wages were for, of everyone taken on: those in today and their hours, those who weren't paid nothing)
          const crew = paidSheet(PAID.day === SHOP.day ? PAID.each : new Map(), Object.values(hiredNow.current).flatMap((ws) => Object.keys(ws)))
          const sum = daySummary(st.ledger, ledgerNow.current, visitsNow.current.filter((v) => !st.seen.has(v.id)), soldBetween(st.sold, entryCountNow.current), crew, charmTonight(SHOP.day))
          // (item 1300: the drinks the shop's own had, counted afresh from this sheet: those had while it's shut go on the next day's)
          if (ledgerNow.current.selfNight) book('selfNight', -ledgerNow.current.selfNight)
          if (ledgerNow.current.tossedNight) book('tossedNight', -ledgerNow.current.tossedNight)
          if (ledgerNow.current.saltNight) book('saltNight', -ledgerNow.current.saltNight)
          const made = !!st.made || sum.revenue >= st.goal
          setDaySum({ s: sum, day: st.day, from: st.from, to: hhmm(getClock().minute), goal: st.goal, made, streak: made ? st.streak + 1 : 0, broke: !made && st.streak > 0 })
          // (item 1671: kept, with the whole of the game, by the save point this sheet brings on (device's, as daySum's set in this same redraw))
          setDayLog((log) => {
            // (with its hours: opened, shut, and how far past the hours' end (the owner's, 2026-11-15: "the hours must be kept too"))
            const shut = getClock().minute
            return addDay(log, st.day, sum, { open: st.from, close: hhmm(shut), late: Math.max(0, inHours(shut) ? 0 : lateBy(CLOSE_AT, shut)) }, { goal: st.goal, made })
          })
        }
      }
    }, 300)
    return () => { window.clearInterval(poll); for (const t of timers) window.clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving, sayStaff, setAi, setClosing, setLeaving, dousing, cashNow, hiredNow, setHired, setPairs, pairsNow, tiesNow, setTies, bills, owing, dayStart, ledgerNow, visitsNow, entryCountNow, setDaySum, setDayLog])
  const autoStep = useRef<() => void>(() => {})
  /** which of its ways the manager says the next thing (item 268: never the same line twice running), and when it last said it bought in
   * while open (once a minute at most: it tops up every few seconds) */
  const autoSaid = useRef({ k: 0, bought: 0 })
  /** (item 1858) which day, people and cells of the player's the week's been made out for */
  const rotaMade = useRef('')
  /** (item 1858) since when it's been quiet tonight (the clock's minutes from its first day; null: it isn't) */
  const quietFrom = useRef<number | null>(null)
  /** (item 1858) the day the prices were last looked at */
  const pricedOn = useRef(-1)
  const autoK = () => (autoSaid.current.k += 1 + Math.floor(Math.random() * 2))
  /** (item 1645) how many of its steps running have found no way to open, in the hours of business day `day` */
  const offTries = useRef({ day: -1, n: 0 })
  /**
   * (item 1645) the night called off, business day `bd` (game/world/shopState's NIGHT_OFF): the owner says so, those come in for it are
   * sent home (app/domains/shopSim) with their day's feelings as at a close (game/staff/affinity's dayBond: their hours in, how worn,
   * whether the shop's paying its way, and the trip for nothing), one unhappy too long giving notice
   */
  const callOff = (bd: number) => {
    NIGHT_OFF.day = bd
    const day = PREP_CREW.day, nowM = minutesNow(), unpaid = cashNow.current < 0
    sayStaff.current('owner', NIGHT_OFF_CALL, day)
    const res = new Map<string, { bond: number; low: number; unpaid: number }>()
    const quits: { shop: string; w: Hand }[] = [], warns: Hand[] = []
    for (const [shop, ws] of Object.entries(hiredNow.current)) for (const [id, r] of Object.entries(ws)) {
      if (!PREP_CREW.came.has(id)) continue
      const since = ON_DUTY.in.get(id)
      const w = CANDIDATES[shop]?.find((x) => x.id === id)
      const out = { ...dayBond(r.bond, { hours: since === undefined ? 0 : Math.max(0, nowM - since) / 60, fatigue: r.fatigue, unpaid, wasted: true }, r.low, w && natureOf(w)),
        unpaid: owedDays(r.unpaid, unpaid) }
      res.set(id, out)
      if (!w) continue
      if (givesNotice(out.low)) quits.push({ shop, w })
      else if (out.low === QUIT_AFTER - 1) warns.push(w)
    }
    if (!res.size) return
    setHired((h) => Object.fromEntries(Object.entries(h).map(([shop, ws]) => [shop, Object.fromEntries(Object.entries(ws)
      .filter(([id]) => !quits.some((q) => q.shop === shop && q.w.id === id))
      .map(([id, r]) => {
        const o = res.get(id)
        return [id, o ? { ...r, ...o, bondLog: bondLogged(r.bondLog, { d: day, k: 'off', v: bondOf(o.bond) - bondOf(r.bond) }) } : r]
      }))])))
    for (const { w } of quits) talk('staff', quitText(w, lang))
    for (const w of warns) talk('staff', warnText(w, lang, unpaid), undefined, undefined, { staff: w.id, ask: 'mood' })
  }
  autoStep.current = () => {
    // (shut for the day by hand: it stays shut)
    if (closing || leaving) return
    const d = DISHES[active]
    const T = UI[lang]
    const mine = hired[d.id] ?? {}
    // (item 1549: what it says, said by the manager by name, one taken on and on today's shift: the shop's run by him then; else the auto-run's own voice)
    const mgr = staffOf(d.id, 'manager')[0], who = mgr ? personName(mgr, lang) : undefined
    // (item 822: the takings in the register's drawer into the cash in hand, the float left for change (game/money/till's autoSweep): while
    // it's open once the cash runs short; not while the cashier has the drawer. Left there, on its seventh day the auto-run had no cash to buy
    // in with, sold out and stopped, NT$68,000 in the drawer. Item 1213: no longer after the night's close: the owner takes it up himself
    // then, at the till (staff/Boss.tsx), swept first it was gone before he got there)
    if (!REGISTER.state.drawerLocked) {
      const r = takeTakings(TILL_CASH.drawer)
      if (autoSweep(ai, cash, r.amount)) { fromTill(r); return }
    }
    if (ai) {
      // (item 1858, the owner's 「精打細算一些」: hardly anyone to see to for a good while, one of the crew off home early (game/staff/earlyOff), paid for the hours they've worked)
      const c = getClock(), nowM = c.day * 1440 + c.minute
      if (!SHOP.counted || SHOP.inRoom + BENCH.ids.length > EARLY_FEW) quietFrom.current = null
      else quietFrom.current ??= nowM
      const crewOf = handsOf(CANDIDATES[d.id] ?? [], mine), till = quietFrom.current === null ? null : hoursOn(crewOf, mine, rotaDay(true))
      const goes = !till || quietFrom.current === null ? null : earlyOff({ minute: c.minute, quiet: nowM - quietFrom.current,
        crew: crewOf.filter((w) => ON_DUTY.in.has(w.id) && !ON_DUTY.out.has(w.id) && !SHOP.walking.has(w.id)).map((w) => ({ id: w.id, role: w.role, to: till.get(w.id)?.[1] })) })
      if (goes) {
        quietFrom.current = nowM
        SENT_HOME.set(goes, businessDay(c.day, c.minute))
        const w = (CANDIDATES[d.id] ?? []).find((x) => x.id === goes)
        if (w) say(T.autoEarly(personName(w, lang), autoK(), who))
      }
      // no stock keeper in the shop (one hired but not in yet, or on the other shift: item 1100's keeperIn), (item 1549) nor the manager (the buying
      // his while he's in: stocker's buyerIn): order in what the menu's running low on, as one would
      const buyer = buyerIn(CANDIDATES[d.id] ?? [], mine, ON_DUTY, ai)
      if (!buyer) {
        // (item 1645: past nought, on the suppliers' credit down to the line where it closes)
        // (item 1977: put down with the suppliers, by how fast each good goes: only what won't last till a van could come, or at the last call tomorrow's)
        const plan = buyPlan(c.minute, false, STOCK_TILL.at)
        const { buy, cost, fuel } = plan ? restockOrder(d, entriesOf(d.id), withOrders(stock), budgetNow(savings), 60, undefined, pricesOn(marketDay(c)), { ...plan, pace: ON_ORDER.pace }, riceBuy())
          : { buy: {} as Record<string, number>, cost: 0, fuel: 0 }
        if (cost || fuel) {
          book('bought', cost)
          if (fuel) book('fuel', fuel)
          const vans = orderIn(buy, cost + fuel)
          if (auto && cost + fuel >= 300 && performance.now() - autoSaid.current.bought > 60000) {
            autoSaid.current.bought = performance.now()
            say(T.autoRestock(cost + fuel, autoK(), who) + (vans.length ? deliverySays(lang).due(dueSaid(vans[0].due, lang)) : ''))
          }
        }
      }
      return
    }
    // (two shifts' worth taken on (the owner's: two lots, turn about); item 1409: one a shift at the counter, a second the player's to take on;
    // item 1666, the owner's 「自動模式下也得補掌櫃」: and the manager, with room for him on both shifts at the counter (game/staff/hiring's fillHires))
    const hires = fillHires(CANDIDATES[d.id] ?? [], ROLES[d.id] ?? [], mine)
    if (hires.length) {
      hire(d.id, hires)
      say(T.autoHired(hires.length, autoK(), who))
      return
    }
    // (and the rota made out by itself. Item 1393: not with
    // the day's crew in: a moment after the hiring, some of those just in at the door were off again and others on in their place; each new one
    // is on the shift that's short already (staff's shiftFor), and it's made out once the day's over)
    if (!ON_DUTY.coming.size && ![...ON_DUTY.in.keys()].some((id) => !ON_DUTY.out.has(id))) {
      // (item 1858, the owner's 「精打細算一些」: by how many customers each of the next seven nights is likely to bring (game/staff/rotaPlan), as the rota's page has it, the
      // cells the player's put down there by hand left as they are; before it, everyone in on their shift's days, whatever the night)
      // (once a day for the same people and the same cells of the player's: a place nobody's left for would have it made out over and over, nothing else ever come to)
      const from = rotaDay(false), of = handsOf(CANDIDATES[d.id] ?? [], mine), key = [from, ...of.map((w) => w.id + (mine[w.id].own ?? []).map(Number).join(''))].join()
      const plan = rotaMade.current === key ? null : weekPlanned(mine, of, dayLogNow.current, from, (day) => weatherOf(day).sky, { hold: true })
      rotaMade.current = key
      if (plan && of.some((w) => !mine[w.id].week || weekFrom(mine[w.id], from).some((x, s) => x !== plan[w.id].week?.[s]))) {
        setHired((h) => ({ ...h, [d.id]: Object.fromEntries(Object.entries(h[d.id] ?? {}).map(([id, r]) => [id, plan[id]?.week ? { ...r, week: plan[id].week } : r])) }))
        say(T.autoRota(autoK(), who))
        return
      }
    }
    // (item 1858, the owner's 「必要時調整價格」: once a day with the shop shut, by how the last nights went (game/money/autoPrice); the player's own prices left as they are)
    const today = dutyDay(false)
    if (pricedOn.current !== today) {
      pricedOn.current = today
      const menu = entriesOf(d.id), { at, day } = priceLevel(menu), turn = day === today ? null : priceTurn(dayLogNow.current, at)
      if (turn?.why && !SHOP.open) {
        // (item 2021: with the rice that's in the pot)
        const rice = riceNow(), next = repriced(menu, (e) => fairPrice(e, rice), turn.to, today)
        if (next.moved) {
          setMenuBy((m) => ({ ...m, [d.id]: next.menu }))
          say(T.autoPriced(turn.why, Math.round((turn.to - 1) * 100), next.kept, who))
          return
        }
      }
    }
    // (item 1645) the night called off: nothing more bought or made for it, nor opened
    const clk = getClock(), bd = businessDay(clk.day, clk.minute)
    if (NIGHT_OFF.day === bd) return
    // (item 630: what the menu uses, what goes off soon kept lean (economy's autoOpeningOrder: item 343's rule), not every good the shop
    // sells topped up to ten, on the menu or not: most of the chilled and the ambient went off before they were used)
    // (item 617: twenty to open, white rice and miso soup not counted, each kind its share: as many made as it's short of)
    const mix = menuMix(entriesOf(d.id), MENU_MIN[d.id] ?? 1)
    // (no menu yet: a lean few of each good, for the cooks to make one from)
    // (item 787: bought only from an hour and a half before the hours (game/hours' buyingNow): after a night's close it bought at once, ten
    // hours early, and what goes off was half gone by the opening)
    // (item 1645: past nought, on the suppliers' credit down to the line where it closes (economy's stockBudget))
    // (item 1977: put down with the suppliers from after lunch, what's wanting for the night (most of it ordered as it closed, last night), in at three; with what's on
    // its way counted, so nothing's ordered twice while it waits)
    const budget = budgetNow(savings), plan = buyPlan(clk.minute), due = withOrders(stock)
    const order = plan ? autoOpeningOrder(d, entriesOf(d.id), due, budget, mix.ok, pricesOn(marketDay(clk)), { ...plan, phase: 'day', pace: ON_ORDER.pace }, riceBuy())
      : { buy: {} as Record<string, number>, cost: 0, fuel: 0 }
    if (order.cost + order.fuel > 0) {
      // (its second stage: handed over to the manager with him in, to look over and ring in, or rung in by the owner)
      const cost = order.cost + order.fuel, vans = askFor(order.buy, cost, order.fuel), by = ON_ORDER.orders.asked?.by
      say(vans === 'asked' ? T.autoHanded(by ?? 'owner', cost, who)
        : T.autoRestock(cost, autoK(), who) + (vans.length ? deliverySays(lang).due(dueSaid(vans[0].due, lang)) : ''))
      return
    }
    // (item 1645, the owner's 「這邊有bug，事件就是當營運資金已經見底了，員工都會瞎等? 老闆還是再說一樣的話。這邊要怎安排?」: they came in
    // and waited the night through, night after night) found unable to open in the hours, step after step: the night called off, those
    // come in for it sent home (game/staff/nightOff); and with the suppliers' credit run out, what it needs to open more than they'll let
    // it have, it closes for good (no next night would be different)
    const ready = mix.ok && sellable(d)
    // (item 1977: nor while the food's on its way)
    if (ready || foodComing() || !inHours(clk.minute) || offTries.current.day !== bd) offTries.current = { day: bd, n: 0 }
    else offTries.current.n++
    if (callsNightOff({ minute: clk.minute, ready, tries: offTries.current.n })) {
      if (creditGone(autoOpeningOrder(d, entriesOf(d.id), stock, Infinity, mix.ok, pricesOn(marketDay(clk))).cost, budget)) { goBust('credit'); return }
      // (only a night it hasn't opened on: opened tonight already and shut since (sold out), those who worked it went home at its close,
      // none kept waiting; it goes on trying to open again, as before)
      if (lastOpenDay.current < bd) { callOff(bd); return }
    }
    if (!mix.ok && cooksNow(d).length) {
      // (item 1673, the owner's 「菜單自動生成從原本的20改成一次就生成40樣」: the whole menu at once (MENU_MAKE), not only the 20 it needs to open)
      const { up, who } = makeMenu(d, Math.max(MENU_MAKE - entriesOf(d.id).length, mix.short.reduce((s, x) => s + x.need - x.have, 0), 1))
      if (up.length) addTalk(d.id, 'chef', CHEF_TALK[lang].menuMade(up.map((m) => m.name), who))
      return
    }
    // (item 1594, the owner's 「我發現都沒人點烤地瓜跟馬鈴薯?」: a menu made without them was kept so for good) the standards it hasn't a dish of
    // (game/kitchen/menuMix's standardsDue) put up by the cooks before opening, those there's the food for, while the menu has room
    const wanting = mix.ok ? standardsDue(entriesOf(d.id)).filter((id) => hasFood(d, due, id)).slice(0, Math.max(0, MENU_MAX - entriesOf(d.id).length)) : []
    if (wanting.length && cooksNow(d).length) {
      const { up, who } = makeMenu(d, wanting.length)
      if (up.length) {
        addTalk(d.id, 'chef', CHEF_TALK[lang].menuMade(up.map((m) => m.name), who))
        return
      }
    }
    // (opened only in the shop's hours (16:30 to 02:30, the owner's): ready before, it waits for them)
    if (mix.ok && sellable(d) && inHours(getClock().minute)) {
      // (item 2032: the owner on his way home from the market: once he's in)
      if (atMarket()) { callBack(); return }
      // (item 1187: with the customers' order table empty, as by hand)
      openFresh()
      setAi(true)
      say(T.autoOpen(autoK(), who))
      // (item 1469: and the night's shifts, how many on each: the second server not here yet isn't someone not come in; item 1975: the eight hour ones on the rota, whoever's job)
      const tonight = rotaDay(true), n = { early: 0, mid: 0, late: 0, all: 0 }
      for (const w of staffOf(d.id)) { const duty = dutyOf(mine[w.id], tonight); if (duty !== 'off') n[duty]++ }
      if (n.early + n.mid + n.late) say(T.autoShifts(n, who))
    }
  }
  useEffect(() => {
    if (!auto) return
    autoStep.current()
    const id = window.setInterval(() => { if (!paused()) autoStep.current() }, 2500)
    return () => window.clearInterval(id)
  }, [auto])
  return { bust }
}
export type AutoPilotPart = ReturnType<typeof useAutoPilot>
