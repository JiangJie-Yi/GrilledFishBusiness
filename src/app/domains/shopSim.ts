// (item 1140: out of App.tsx) the shop as it runs: its rounds, its timers, its costs
import { useEffect, useRef } from 'react'
import { paused, GAME_SPEED } from '@/scene/kit/speed'
import { DISHES } from '@/data/menu'
import { buyerIn, keeperIn } from '@/game/stock/stocker'
import { CANDIDATES } from '@/game/staff/hiring'
import { setCharmPull } from '@/game/staff/charm'
import { nerveOf, STRAIN } from '@/game/staff/nerve'
import { ON_DUTY, SHOP, LATE, dutyDay, idleTick, STAFF_IDLE, STAFF_SKILLS, STAFF_TIRED, PREP_CREW, LAST_CALL, LATE_IN, LATE_SKIPPED, wayTaken, PAID, STAFF_TALK, NIGHT_OFF, SENT_HOME, STOCK_TILL } from '@/game/world/shopState'
import { crewWord } from '@/game/world/speechPace'
import { LINES } from '@/data/lines'
import { BUYING } from '@/shops/grill/till/paying'
import { costOf, keeperEvery, keepsDry, restockOrder } from '@/game/money/economy'
import { money as sumSaid } from '@/data/currency'
import { marketDay, pricesOn } from '@/game/money/market'
import { isSupply, supplyName } from '@/game/stock/supplies'
import { UI } from '@/data/i18n'
import { ingredientName } from '@/data/storage'
import { personName } from '@/data/people'
import { ALL_ITEMS } from '@/app/dishes'
import { isLate, lastCall, takesAway, hoursEndBy, crewPay, tallyPay } from '@/game/world/hours'
import { getClock, advanceClock, minutesNow } from '@/ui/kit/clockStore'
import { effective, workFatigue, tireNow, activityOf, restPerHour, isTired } from '@/data/staff'
import { bossTire, BOSS_BODY, bossRest } from '@/game/staff/bossStamina'
import { restGain } from '@/game/staff/dormRest'
import { REST_UP } from '@/game/world/dormNow'
import { atItFor, dutyOf, wantsAt, worksOn } from '@/game/staff/shifts'
import { seatHours } from '@/game/staff/rotaPlan'
import { PART_ENDS } from '@/game/staff/partWords'
import { rotaDay } from '@/app/core/rotaDay'
import { BREAKS, backFromBreak, breakPlan, breaksNow, onBreak, paidAgain, resting, staysTill, type Seen } from '@/game/staff/mealBreak'
import { TILL_STATE, UTILITY, METER_LIVE, SINK, DRAIN_FLOW, TOILETS, CUBBY_OPEN, FETCHER, GRILL_SEATS, HELPER_OUT, PLATER_OUT, tissuesAt, setTissues } from '@/shops/grill/bar'
import { CHEF_TRIP } from '@/shops/grill/roasting/crew'
import { TORCH } from '@/shops/grill/kitchen/torchJob'
import { KINDLED } from '@/shops/grill/kitchen/kindled'
import { GAS, soupFlame, soupWants } from '@/shops/grill/kitchen/gasState'
import { FRYER, STOVE } from '@/shops/grill/kitchen/Stove'
import { CARE } from '@/shops/grill/kitchen/counterStore'
import { onTheRoad } from '@/shops/grill/stock/marketNow'
import { fryerOn, GAS_KW, gasOver, mainOpen, OIL_SET, oilStep } from '@/game/kitchen/gas'
import { crewChatTick } from '@/shops/grill/staff/crewTalk'
import { goingHome } from '@/shops/grill/staff/commuteWalk'
import { closedArrive, closedTick } from '@/shops/grill/staff/closedTalk'
import { arrivalsOf, talkersOf } from '@/game/staff/commute'
import { portersOf } from '@/game/staff/partTime'
import { readiesKitchen } from '@/game/kitchen/kitchenCrew'
import { atCounter, chairFirst, counterOrder } from '@/game/staff/counterCrew'
import { COUNTER_CREW, PAYING } from '@/shops/grill/till/paying'
import { comingAfter, comingLater, crewChange, dutyList, firstDay, gettingReady, seatCrew, type Where } from '@/game/staff/handover'
import { HOUSE_CHEF, HOUSE_SERVER } from '@/shops/grill/roasting/kitchen'
import { lastCrew } from '@/game/guests/lastOrders'
import { businessDay } from '@/game/world/weather'
import { buyPlan } from '@/game/stock/usePace'
import { deliverySays } from '@/data/deliveryText'
import { bagsSaid, dueSaid, foodComing, goodsName, ON_ORDER, orderIn, riceBuy, withOrders } from '@/shops/grill/stock/onOrder'
import { riceGoodIn } from '@/game/kitchen/riceKinds'
import { crewAtMeal, SPECIAL } from '@/shops/grill/stock/specialNow'
import { tiredBy } from '@/game/staff/bossVigor'
import { BREAK_BACK, BREAK_GO, FEW_OFF, FEW_TIDY, LET_GO, NEW_HERE, NOT_OPENED, OPEN_HOME, ROTA_OFF, SHIFT_DONE, SHIFT_IN, STAND_IN_OFF, TAKES_OVER, owedLines } from '@/data/commuteLines'
import { crowdPart } from '@/data/guests'
import { pour } from '@/game/world/drain'
import { meterAdd, energyOver, hourLog, nextDay, USES, type Use } from '@/game/money/utilities'
import { AIR } from '@/game/world/air'
import { FAN } from '@/game/world/wallFan'
import { BLESS } from '@/game/world/shopState'
import { blessBuffs } from '@/game/play/blessing'
import { getLights } from '@/scene/render/lightsStore'
import { getBgmOff } from '@/ui/kit/bgmStore'
import { FREEZER_TEMP, FREEZER } from '@/shops/grill/decor/Decor'
import { TISSUE, refillBoxes } from '@/game/stock/tissues'
import { TOWEL, SOAP, topUp, TOWEL_FULL, TOWEL_REFILL_AT, SOAP_FULL, SOAP_REFILL_AT } from '@/game/guests/washroom'
import { IS_TOUCH } from '@/app/renderer'
import { setPull, pullNow } from '@/ui/kit/pullStore'
import type { PrepPart } from './prep'
import type { KitchenCore } from '@/app/core/kitchen'
import type { ChefPart } from './chef'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'
import type { GuestsPart } from './guests'
import type { StaffPart } from './staff'
import type { ShopCore } from '@/app/core/shop'
import type { ShopDayPart } from './shopDay'
import type { StagePart } from './stage'
import type { OwnerTillPart } from './ownerTill'

export function useShopSim(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, shopDayPart: ShopDayPart, staffPart: StaffPart, guestsPart: GuestsPart, ownerTillPart: OwnerTillPart, chefPart: ChefPart, stagePart: StagePart, prepPart: PrepPart) {
  const { lang, langRef, say, talk } = chatCore
  const { book } = moneyCore
  const { ai, lastOpenDay, newDay, setAi, setAuto, setHired } = shopCore
  // (the auto-run's on: the last call's its own, below)
  const autoOn = useRef(shopCore.auto)
  autoOn.current = shopCore.auto
  /** (item 1970) whether the gas has been looked at yet since the page was opened */
  const gasSeen = useRef(false)
  const { active, sellable, setActive, shiftStockRef, stock, stockRef } = kitchenCore
  const { closing, crowdSay, crowdWas, hoursOver, lastCallSay, sayStaff, setClosing } = shopDayPart
  const { pairsNow, setBossFatigue } = staffPart
  const { guestsBy, guestsRef, meterRef, meterTick, setMeterShown } = guestsPart
  const { opened } = ownerTillPart
  const { tossRef } = chefPart
  const { fire } = stagePart
  const { aiRef, crewDayRef, lastRound, prepJoined, prepRef, prepSaid, restockRef, setCrewDay, setPrep, wantedRef } = prepPart
  /** (item 1393) what those off today have still to say as they go, one a second, not all at once; and the clock a second ago (the game's minutes
   * from day 0), to tell the time skipped over from its going by */
  const offWords = useRef<{ id: string; pool: typeof OPEN_HOME }[]>([])
  /** (item 1977) the business day tomorrow's order was last put through on */
  const closingOrder = useRef(-1)
  const clockWas = useRef(Infinity)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (paused()) return
      const { budget, menuBy, hired, active, lang } = restockRef.current
      // (item 1645: past nought, on the suppliers' credit down to the line where it closes (game/money/economy's stockBudget))
      let money = budget
      for (const d of DISHES) {
        // (item 1100: the keeper in the shop just now, the shop open and they clocked in and not gone home (game/stock/stocker's keeperIn),
        // not just one hired: after the night's shut their rounds went on all night in their name. With none in, nothing's thrown out or
        // ordered in a keeper's name: what goes off waits for them at the next opening (or the owner's own 丟掉 in the stock), and their use
        // is counted afresh from then)
        // (item 1549, the owner's 「我看都有個"掌櫃"在處理進貨事宜」: the buying the manager's while he's in (stocker's buyerIn), the rounds at his pace and
        // what's bought as he'd judge it, said in his name over his head at the counter; what's gone off thrown out by the stock keeper if he's in, else by
        // him. Neither in, as before)
        const keeper = keeperIn(CANDIDATES[d.id] ?? [], hired[d.id], ON_DUTY, SHOP.open), buyer = buyerIn(CANDIDATES[d.id] ?? [], hired[d.id], ON_DUTY, SHOP.open)
        if (!buyer) continue
        const fatigue = hired[d.id][buyer.id].fatigue
        const now = Date.now()
        // (item 1977: at the last call, or as the shop shuts up early, tomorrow's put through, once a night whenever their last round was: the vans bring it before the next
        // opening; the rest of the night only what won't last till one could come (game/stock/usePace's buyPlan))
        const clock = getClock(), plan = buyPlan(clock.minute, SHOP.closing, STOCK_TILL.at), tonight = businessDay(clock.day, clock.minute)
        const tomorrows = plan?.phase === 'close' && closingOrder.current !== tonight
        // (their pace in the shop's own time (item 630: by the clock on the wall, at x2 one round in an hour and a half of the shop's))
        if (!tomorrows && now - (lastRound.current[d.id] ?? 0) < keeperEvery(buyer.speed, fatigue, GAME_SPEED.value) * 1000) continue
        if (tomorrows) closingOrder.current = tonight
        lastRound.current[d.id] = now
        // (what's gone off past eating thrown out first (item 203): counted as stock, it was never reordered, and went on the fire)
        const tossed = Object.keys(stockRef.current).filter((k) => !isSupply(k) && !keepsDry(k)).map((k) => [k, tossRef.current(k)] as const).filter(([, n]) => n > 0)
        if (tossed.length && DISHES[active].id === d.id) talk('stock', UI[lang].tossed(personName(keeper ?? buyer, lang), tossed.map(([k, n]) => {
          const it = ALL_ITEMS.get(k) ?? d.bases.find((b) => b.id === k)
          return `${(it ? ingredientName(it, lang) : null) ?? k} ${n}`
          // (item 2024: and what they'd cost: a kinki gone off unsold is as much as a night's wages)
        }).join('、'), sumSaid(tossed.reduce((n, [k, q]) => n + costOf(ALL_ITEMS.get(k) ?? { price: 0 }) * q, 0))))
        // (item 787: nothing bought from six in the morning on, half gone by the opening and out the morning after; item 1977: what's ordered comes in a van: by how
        // fast each good goes, with what's on its way counted in)
        const { buy, cost, fuel } = plan
          ? restockOrder(d, menuBy[d.id] ?? [], withOrders(stockRef.current), money, effective(buyer, fatigue, LATE.on) * 100, undefined, pricesOn(marketDay(clock)), { ...plan, pace: ON_ORDER.pace }, riceBuy())
          : { buy: {} as Record<string, number>, cost: 0, fuel: 0 }
        if (!cost && !fuel) continue
        money -= cost + fuel
        book('bought', cost)
        // (the charcoal's sacks are fuel)
        if (fuel) book('fuel', fuel)
        const vans = orderIn(buy, cost + fuel, SHOP.closing)
        if (DISHES[active].id === d.id) {
          // (item 1665: what's ordered in, as the stock's cards name it: the ingredient, 鮮蝦 not 蝦串)
          const names = Object.entries(buy).map(([k, n]) => {
            // (item 2021: the rice by the bag, which one it is)
            if (riceGoodIn(k)) return `${goodsName(k, lang)} ${bagsSaid(n, lang)}`
            const it = ALL_ITEMS.get(k) ?? d.bases.find((b) => b.id === k)
            return `${(it ? ingredientName(it, lang) : null) ?? supplyName(k, lang) ?? k} ${n}`
          })
          talk('stock', UI[lang].restocked(personName(buyer, lang), names.join('、')) + (vans.length ? deliverySays(lang).due(dueSaid(vans[0].due, lang)) : ''))
          // (the manager's put through from the counter: said over his head, the stool's tablet to it at once (guestbar/register))
          if (buyer.role === 'manager') {
            STAFF_TALK.push(crewWord(performance.now() + 0.7, buyer.id, LINES[lang].orderedIn(names.slice(0, 3).join('、'), names.length > 3), 3600))
            BUYING.who = buyer.id
            BUYING.at = performance.now()
          }
        }
      }
    }, 1000)
    return () => window.clearInterval(id)
    // (everything it reads is in restockRef; book and talk only set state)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restockRef, lastRound, stockRef, tossRef])
  // tiredness: the open shop's staff tire as they work (the less stamina, the faster), everyone else rests; and wages
  // (the clock, the meter and what's counted by the second still tick every second; the staff's tiredness and the wage and the water and
  // power booked to the ledger every fifth, as five seconds' worth: each of those is a redraw of the whole page, and at one a second, with the
  // payments and the talk, the page was drawn three times a second, each one 30-50 ms in the dev build: the stutter at closing time, item 24)
  const slowTick = useRef({ n: 0, wage: 0, utility: 0, overtime: 0, night: 0 })
  /** (item 1791) the clock's minute as the last tick left it (game/world/hours' hoursEndBy): set on past 02:30 between two ticks, the shop shuts */
  const clockSeen = useRef<number | null>(null)
  useEffect(() => {
    const id = window.setInterval(() => {
      const st5 = slowTick.current
      st5.n++
      const fifth = st5.n % 5 === 0
      // (the owner too (item 444): at his fire with the shop open, tiring, busy while someone's waiting for their food; with it shut, resting,
      // faster asleep on his futon down here (game/bossStamina))
      if (fifth) {
        // (item 2027: with Ebisu's blessing on the shop, less of the same hours is felt)
        const hours = GAME_SPEED.value * 5 / 60 * (aiRef.current.ai ? blessBuffs(BLESS.on).tire : 1)
        const busy = (guestsRef.current[aiRef.current.shop] ?? []).some((g) => g.state === 'waiting')
        // (item 2032: having eaten well, there's more of him to tire: the same work takes less out of him)
        const was = BOSS_BODY.fatigue
        const f = aiRef.current.ai ? was + tiredBy(bossTire(was, hours, busy, LATE.on) - was, SPECIAL.kept.vigor) : bossRest(was, hours, BOSS_BODY.bed === 'asleep')
        // (item 1671: kept at the save points with the rest of the game (device's), not as it changes)
        if (Math.abs(f - BOSS_BODY.fatigue) > 1e-6) {
          BOSS_BODY.fatigue = f
          setBossFatigue(Math.round(f * 10) / 10)
        }
      }
      if (fifth) setHired((h) => {
        // (nothing changes for someone fully rested and resting: then nothing re-renders)
        let changed = false
        const next: typeof h = {}
        for (const [shop, ws] of Object.entries(h)) {
          next[shop] = {}
          for (const [wid, st] of Object.entries(ws)) {
            const w = CANDIDATES[shop].find((x) => x.id === wid)!
            // (at work: the shop open and their shift on (game/shifts); item 1858: and in, not on their way or gone home: one down for the late part tired from the
            // opening on, one for the early part till the shutting)
            const working = aiRef.current.ai && aiRef.current.shop === shop && worksOn(st, rotaDay(true)) && ON_DUTY.in.has(wid) && !ON_DUTY.out.has(wid)
            // (by the game's clock: a minute of it a second, sped up with the game)
            // (faster in the deep night, and as their special skills make it (the owner's); resting, not below what a run of days leaves; item 2031: quicker a while after a mug of tea, a bath with
            // salts in it or a lie-down upstairs)
            // (at work, as they're about (the owner's): busy, tiring; standing by, hardly; slacking, getting a little back (data/staff's
            // workFatigue); the cashier idle while no one's paying)
            // (item 1409: with two there, while it isn't theirs)
            if (working && atCounter(w.role)) idleTick(wid, TILL_STATE.k < 0 || PAYING.seat !== (COUNTER_CREW.get(wid) ?? 'chair'), GAME_SPEED.value * 5)
            const fatigue = working ? workFatigue(st.fatigue, tireNow(w, LATE.on) * blessBuffs(BLESS.on).tire, activityOf(STAFF_IDLE.get(wid)), GAME_SPEED.value * 5 / 60)
              : Math.max(Math.min(st.fatigue, st.floor ?? 0), st.fatigue - restPerHour / 60 * GAME_SPEED.value * 5 * restGain(REST_UP.get(wid), minutesNow()))
            if (w.skills?.length) STAFF_SKILLS.set(wid, w.skills)
            else STAFF_SKILLS.delete(wid)
            STRAIN.nerve.set(wid, nerveOf(w))
            if (fatigue !== st.fatigue) changed = true
            next[shop][wid] = fatigue === st.fatigue ? st : { ...st, fatigue }
            // (worn out: at half, and it shows beside them (StaffWords' TiredBadges, the 3D's own paces))
            if (isTired(fatigue)) STAFF_TIRED.add(wid)
            else STAFF_TIRED.delete(wid)
          }
        }
        return changed ? next : h
      })
      // (open and not busy (few waiting for their food): now and then two of the crew have a word, as they get on (crewTalk, item 324));
      // item 1264: not once they're off home (SHOP.leaving): 「三號的魚快好了。」「收到，我去端。」 came after their goodbyes, the shop shut
      // behind the last guest (their words then are their goodbyes, staff/closedTalk's closedLeave)
      if (aiRef.current.ai && !SHOP.leaving) crewChatTick(langRef.current, 1, (guestsRef.current[aiRef.current.shop] ?? []).filter((g) => g.state === 'waiting').length > 5, pairsNow.current,
        getClock().minute)
      // (the game's clock: a minute of the game's for each second (the owner's), sped up with the game; only its face redraws, and the page
      // at dusk, at dawn and at midnight)
      const was = getClock().minute
      const dayWas = getClock().day
      advanceClock(GAME_SPEED.value)
      const seen = clockSeen.current
      clockSeen.current = getClock().minute
      // (a new day: a new lot of applicants, and the dice back to two (the owner's))
      if (getClock().day !== dayWas) newDay.current(getClock().day)
      // (item 1117: the day's getting ready: from ARRIVE_FROM on a day the shop's not opened on yet, the shift coming in one after another,
      // each at their own time (PREP_CREW; who's on duty begun afresh as it begins); the first two to come say good morning as they come.
      // The day's times known from noon (his companion down at the bar goes up in time for hers, CompanionAtBar), worked out again as it
      // begins (anyone hired meanwhile))
      {
        const c = getClock(), nowM = c.day * 1440 + c.minute
        const opened = aiRef.current.ai
        // (item 1837: past closing with only takeaways left to hand over, no more than the few it takes (game/guests/lastOrders' lastCrew, of those still in):
        // the rest off home the same way)
        const few = opened && SHOP.few ? lastCrew((crewDayRef.current ?? []).filter((p) => !p.off).map((p) => ({ id: p.m.id, role: p.m.role, place: p.place }))) : null
        // (item 1858: each by what they're down for on the rota, the shop run by hand or by itself; item 1975: their shift's eight hours, there being a place for them (game/staff/rotaPlan's
        // seatHours: the early shift's off home at 00:30, the middle one's in from 17:30, the late one's from 18:30 (item 2008)), the auto-run's own hours for each job gone)
        const rota = restockRef.current.hired[aiRef.current.shop] ?? {}, night = rotaDay(opened), tonight = businessDay(c.day, c.minute)
        const down = wantedRef.current.filter((w) => rota[w.id]).map((w) => ({ id: w.id, role: w.role, duty: dutyOf(rota[w.id], night) })), hours = seatHours(down)
        for (const h of down) if (h.role === 'part' && hours.has(h.id)) PART_ENDS.set(h.id, hours.get(h.id)![1])
        // (those sent home early on a quiet night, off for the rest of it; and out on their break, one after another once the busiest's over, someone in to stand in for them
        // (game/staff/mealBreak): off the list for as long as it is, so they walk out and in again as anyone does whose hours begin or end in the night)
        const on = down.filter((h) => hours.has(h.id) && SENT_HOME.get(h.id) !== tonight)
        // (item 1999: till when the stock keeper's at it: the evening's last van to have come by then (game/stock/usePace's buyPhase))
        STOCK_TILL.at = on.reduce<number | null>((till, h) => (h.role === 'stock' ? Math.max(till ?? 0, atItFor(h.role, hours.get(h.id))![1]) : till), null)
        const whereNow = (id: string): Seen => (ON_DUTY.out.has(id) ? 'out' : !ON_DUTY.in.has(id) ? PREP_CREW.came.has(id) ? 'coming' : 'else' : SHOP.walking.has(id) ? 'going' : 'in')
        if (opened && !SHOP.closing && !SHOP.leaving) breaksNow(BREAKS, on, hours, breakPlan(on, hours), nowM, tonight, whereNow)
        else if (BREAKS.out.size || BREAKS.ends?.size) { BREAKS.out.clear(); BREAKS.ends?.clear() }
        // (and one whose hours are up stays till the other of the kitchen's, or of the floor's, is in from theirs; the shop shutting in his last hour, the stock keeper's for that)
        const inNow = new Set(on.filter((h) => !onBreak(h.id) && (wantsAt(SHOP.closing ? hours.get(h.id) : atItFor(h.role, hours.get(h.id)), c.minute, ON_DUTY.in.has(h.id)) || (opened && staysTill(h, on, hours, nowM - tonight * 1440, whereNow)))).map((h) => h.id))
        // (a part of it with nobody down for the floor or the kitchen: the shop's own standing in for that long, dutyList)
        const wanted = few ? (crewDayRef.current ?? []).map((p) => p.m).filter((w) => few.includes(w.id)) : dutyList(wantedRef.current.filter((w) => inNow.has(w.id)), HOUSE_SERVER, HOUSE_CHEF)
        const shiftDone = (id: string) => ON_DUTY.in.has(id) && wantedRef.current.some((w) => w.id === id) && !wanted.some((w) => w.id === id)
        const coming = !opened && businessDay(c.day, c.minute) > lastOpenDay.current
        // (item 1999: the stock keeper before everyone, what the vans have brought that afternoon stood by the front door)
        // (item 1409: the counter's two, the one in the chair first; item 1549: its cashiers and the manager, as their places are given them; item 1977: with the manager on, between the kitchen's cook and the stock keeper, time to order in before the doors open)
        const times = () => chairFirst(new Map([...arrivalsOf(wanted.map((w) => w.id), dutyDay(false), new Set(wanted.filter((w) => w.role === 'server' || w.role === 'part').map((w) => w.id)), readiesKitchen(wanted), new Set(portersOf(wanted)), wanted.some((w) => w.role === 'manager') ? counterOrder(wanted) : [])].map(([id, m]) => [id, c.day * 1440 + m])),
          counterOrder(wanted))
        if (coming && c.minute >= 12 * 60 && PREP_CREW.day !== dutyDay(false)) {
          PREP_CREW.day = dutyDay(false)
          PREP_CREW.at = times()
          PREP_CREW.came.clear()
        }
        // (item 1393: on past midnight if it's still not opened, till closing time (handover's gettingReady): it ended at midnight, everyone
        // in gone at once)
        // (item 1645: not on a night the auto-run's called off (app/domains/autoPilot): those in for it off home, as at closing time)
        const readying = !opened && NIGHT_OFF.day !== businessDay(c.day, c.minute) && gettingReady(c.day, c.minute, lastOpenDay.current, prepRef.current)
          && PREP_CREW.day === dutyDay(false)
        const begins = readying && !prepRef.current
        if (begins) {
          PREP_CREW.at = times()
          PREP_CREW.came.clear()
          LATE_IN.clear()
          ON_DUTY.in.clear()
          ON_DUTY.out.clear()
          ON_DUTY.coming.clear()
          prepSaid.current.clear()
          prepJoined.current.clear()
        }
        // (item 1393, the owner's 「我發現到了開店時間沒開店，我再突然開店，原本一樓的兩位員工會突然消失在從門口走進。」: the day's crew as they're
        // drawn, place by place (game/staff/handover): nobody in, the list as it stands; anyone in and the list changed (someone hired where the
        // shop's own was standing in, let go, the rota changed), those off it finish up and walk out, those new to it walk in one after another
        // as there's a place for them. `over`: closing time come, the shop never opened: all of them off home, the getting ready on till
        // they're out of the door; the hours skipped over instead (the next working day's button, the sky's), they went home meanwhile)
        const over = !opened && prepRef.current && !readying && Math.abs(nowM - clockWas.current) < LATE_SKIPPED
        clockWas.current = nowM
        const was = crewDayRef.current
        let crew = was
        if (!(opened || readying || over)) { crew = null; offWords.current = [] }
        else if (begins || !was) crew = seatCrew(wanted)
        else if (!SHOP.leaving) {
          const where = (id: string): Where => (ON_DUTY.out.has(id) ? 'gone' : SHOP.walking.has(id) ? 'going' : ON_DUTY.in.has(id) ? 'in'
            : PREP_CREW.came.has(id) || ON_DUTY.coming.has(id) ? 'coming' : 'home')
          // (item 1975: one of the kitchen's to take the other's place over: once he's in from what he's out at, his round of the orders or the torch's)
          // (the second in at the board, what she has on it's his to go on with)
          const next = crewChange(was, over ? [] : wanted, where, (id, relieved) => PLATER_OUT.id !== id && HELPER_OUT.id !== id
            && (FETCHER.id !== id || ((CHEF_TRIP.phase === 'idle' || (relieved && CHEF_TRIP.phase === 'prepping')) && TORCH.who !== 'second')))
          crew = next.crew
          // (item 1975: the third cook left with the kitchen as the second goes home (not for the while of his break): says so)
          for (const p of crew) if (p.m.role === 'chef' && !BREAKS.out.size && was.some((q) => q.m.id === p.m.id && q.m.role === 'sous')) sayStaff.current(p.m.id, TAKES_OVER, PREP_CREW.day)
          let after = -Infinity
          for (const [id, at] of LATE_IN) if (!PREP_CREW.came.has(id)) after = Math.max(after, at)
          for (const [id, at] of comingLater(next.added, nowM, after)) {
            LATE_IN.set(id, at)
            PREP_CREW.at.set(id, at)
            PREP_CREW.came.delete(id)
            ON_DUTY.in.delete(id)
            ON_DUTY.out.delete(id)
            ON_DUTY.coming.delete(id)
            prepSaid.current.delete(id)
            // (item 1975: in again from their break, no first day of theirs)
            if (!backFromBreak(id, tonight)) prepJoined.current.add(id)
          }
          // (those still to come wait outside for those going out, in again one after another once they're gone)
          if (wayTaken()) for (const [id, at] of comingAfter(crew.filter((p) => LATE_IN.has(p.m.id) && !PREP_CREW.came.has(p.m.id)).map((p) => p.m), nowM)) { LATE_IN.set(id, at); PREP_CREW.at.set(id, at) }
          // (item 1409: taken on for the counter while the one in its chair is still to come: after them)
          if (next.added.some((m) => atCounter(m.role))) {
            const till = crew.filter((p) => atCounter(p.m.role) && !p.off && !PREP_CREW.came.has(p.m.id)).sort((a, b) => a.place - b.place).map((p) => p.m.id)
            chairFirst(PREP_CREW.at, till)
            for (const id of till) if (LATE_IN.has(id)) LATE_IN.set(id, PREP_CREW.at.get(id)!)
          }
          const hired = restockRef.current.hired[aiRef.current.shop] ?? {}, say = over || few ? talkersOf(next.off.map((m) => m.id), PREP_CREW.day) : null
          // (item 1975: one off for their break says so as they set off, what they were at done)
          for (const m of next.off) if (!onBreak(m.id) && (!say || say.includes(m.id))) offWords.current.push({ id: m.id, pool: over ? NOT_OPENED : few ? (m.role === 'server' || m.role === 'part' ? FEW_TIDY : FEW_OFF) : m.id.startsWith('house-') ? STAND_IN_OFF : shiftDone(m.id) ? SHIFT_DONE : hired[m.id] ? ROTA_OFF : LET_GO })
          for (const [id, b] of BREAKS.out) if (b.left !== undefined && !b.said) { b.said = true; offWords.current.push({ id, pool: BREAK_GO }) }
        }
        if (crew !== was) { crewDayRef.current = crew; setCrewDay(crew) }
        const bye = offWords.current.shift()
        if (bye && !ON_DUTY.out.has(bye.id)) sayStaff.current(bye.id, bye.pool, PREP_CREW.day, offWords.current.length)
        const prepNow = readying || (over && !!crew?.length)
        // (the getting ready over, the shop not opened: nobody on duty or come in any more (those living upstairs weren't up there the whole of
        // the next day, come in to work for all anyone knew))
        if (prepRef.current && !prepNow && !opened) {
          PREP_CREW.came.clear()
          LATE_IN.clear()
          ON_DUTY.in.clear()
          ON_DUTY.out.clear()
          ON_DUTY.coming.clear()
        }
        // (item 1264, the owner's 「在沒營業的狀態下，我發現老闆與員工之間沒甚麼交流」: and each one come in says what they'll see to first, if
        // they've not said good evening to all, the owner answering them by name; and, a second of the getting ready at a time, what he asks
        // of them, the bar reported ready, a word while they wait (shops/grill/staff/closedTalk))
        const talkIn = { lang: langRef.current, shop: aiRef.current.shop }
        // (item 1393: one hired since it began says it's their first day, the shop open by then or not; two of them at most)
        if (readying || opened) for (const id of PREP_CREW.came) {
          if (prepSaid.current.has(id)) continue
          if (backFromBreak(id, tonight)) { prepSaid.current.add(id); sayStaff.current(id, BREAK_BACK, PREP_CREW.day); continue }
          // (item 1843: told by their being put on the list since, not by how they come in (LATE_IN): kept outside a moment, those going out by the same way
          // or the owner on his way home from the floor, one who'd started the day before said it was their first)
          const joined = prepJoined.current.has(id), rota = restockRef.current.hired[aiRef.current.shop]?.[id]
          const first = firstDay(joined, rota, SHOP.day, opened)
          let before = 0
          for (const x of prepSaid.current) if (prepJoined.current.has(x) === joined) before++
          prepSaid.current.add(id)
          // (item 1975: the shifts come in hours apart, each one of them says so as they do; of those in for the getting ready, one after another, the first two)
          const said = (opened || before < 2) && !id.startsWith('house-')
          // (item 1645, the owner's 「然後薪水發不出來員工還會來嗎?? 會不會影響好感度?」: they still come in, their pay owed or not, and say so)
          // (item 2032: to him; him at the market, not to an empty shop)
          const owed = onTheRoad() ? null : owedLines(restockRef.current.hired[aiRef.current.shop]?.[id]?.unpaid)
          if (said) sayStaff.current(id, first ? NEW_HERE : owed ?? (opened ? SHIFT_IN : OPEN_HOME), PREP_CREW.day, before)
          if (readying) closedArrive(id, said, talkIn)
        }
        let came = 0
        for (const w of wanted) if (PREP_CREW.came.has(w.id)) came++
        if (!aiRef.current.ai && !paused()) closedTick(talkIn, readying, PREP_CREW.day, wanted.length, came)
        if (prepNow !== prepRef.current) { prepRef.current = prepNow; setPrep(prepNow) }
      }
      // (the deep night, past midnight till the sky lightens (game/hours): the staff tire faster, a different crowd comes in, the night
      // owls at their best)
      LATE.on = isLate(getClock().minute)
      // (the last hour: takeaways only (game/hours' lastCall); said once as it starts; item 2008: and once more as the last half hour does, nothing more taken to go either)
      const lastNow = lastCall(getClock().minute), noneNow = lastNow && !takesAway(getClock().minute)
      if (lastNow && !LAST_CALL.on && aiRef.current.ai) lastCallSay.current()
      if (noneNow && !LAST_CALL.take && LAST_CALL.on && aiRef.current.ai) lastCallSay.current(true)
      LAST_CALL.on = lastNow
      LAST_CALL.take = noneNow
      // (a new part of the night, and so another crowd (item 377): said as it begins, while the shop's open (not at its opening: its first
      // part's said then too, once))
      const partNow = crowdPart(getClock().minute)
      if (!aiRef.current.ai) crowdWas.current = null
      else if (partNow !== crowdWas.current) { crowdWas.current = partNow; if (!lastNow) crowdSay.current(partNow) }
      // (the hours over (02:30, the owner's): shut up as by hand, last orders and all)
      if (aiRef.current.ai && hoursEndBy(seen, was, getClock().minute)) hoursOver.current()
      // (and the staff's wages while the shop's open, by the game's clock: each tick is GAME_SPEED of its minutes, and an hour of it is an
      // hour's pay (item 210: a minute was paid as a second, a sixtieth of the wage); in the same tick, so the two are one redraw of the page)
      // (as Japan's labour law has it (game/hours' payFor, the owner's, 2026-11-16: the shop's in Osaka): the hours past eight and the night's
      // (22:00 to 05:00) a quarter more each, the two extras kept apart too, as the books' notes of them)
      // (each of them from when they're in at their place till they set off home (game/hours' crewPay, item 336, the owner's: 「沒來上班也
      // 扣?」): not the whole shift from the moment the shop opened, those still on their way in as well; their eight hours their own, by the minutes they've been paid for today
      // (item 1975): their break's none of them, from setting off on it till it's over or they're back at their place (paidAgain), nor the walk out at the end (goingHome), and the getting
      // ready's paid with the first)
      if (aiRef.current.ai) {
        const now = getClock(), sofar = PAID.day === SHOP.day ? PAID.each : null, m = now.day * 1440 + now.minute
        const p = crewPay(aiRef.current.crew.map((w) => {
          const owed = paidAgain(w.id, m)
          // (item 2032: nor their supper round the owner's fish after closing)
          return { wage: w.wage, since: owed ?? ON_DUTY.in.get(w.id), gone: owed === undefined && (ON_DUTY.out.has(w.id) || resting(w.id) || goingHome(w.id) || crewAtMeal()), paid: sofar?.get(w.id)?.min }
        }), GAME_SPEED.value, m)
        st5.wage += p.pay
        st5.overtime += p.over
        st5.night += p.night
        // (item 1468: and each one's, kept for the day's sheet: who was in and for how long)
        tallyPay(PAID, SHOP.day, aiRef.current.crew.map((w) => w.id), p.each)
      }
      // (item 1945: how strongly those in on the floor and at the till draw the customers just now (game/staff/charm); shut, not at all)
      setCharmPull(aiRef.current.ai ? (crewDayRef.current ?? []).filter((p) => !p.off && ON_DUTY.in.has(p.m.id) && !ON_DUTY.out.has(p.m.id)).map((p) => p.m) : [])
      // (and the water and power (the owner's: what keeping it going costs), metered by the second against the month)
      const k = GAME_SPEED.value
      const uses = UTILITY.uses
      UTILITY.uses = {}
      // (the sink's tap left running: a minute's worth a minute of the game's clock, k of them a tick (item 210: it was counted as a second's))
      // (and down the drain at the back as it runs (item 764): a second's worth of its minute a tick, the drain's clock being the pictures')
      if (SINK.tap) { uses.tap = (uses.tap ?? 0) + k; pour(DRAIN_FLOW, 'tap', k / 60) }
      // (and the toilets' washstand taps, turned on by hand and left running)
      for (const w of [TOILETS.m, TOILETS.f]) if (w.tap) { uses.wcTap = (uses.wcTap ?? 0) + k; pour(DRAIN_FLOW, 'wcTap', k / 60) }
      // (and the power drawn over the tick's k minutes of the game's clock (item 210: drawn over k seconds, a sixtieth of it))
      const on = { open: aiRef.current.ai, lights: getLights().on, door: getLights().door, wcM: getLights().wc.m, wcF: getLights().wc.f, fire: KINDLED.bed * KINDLED.share > 0.02, music: !getBgmOff(), hood: AIR.hood, fan: FAN.speed,
        freezerSet: FREEZER_TEMP.set, freezerOpen: FREEZER.open, fridgeOpen: CUBBY_OPEN.left || CUBBY_OPEN.right }
      const drawn = energyOver(k * 60, on)
      // (item 1970: the gas: the main cock open or shut, the fryer's oil kept hot by its thermostat, and what the soup's burner, the fryer's and the pan stove have burnt over the tick)
      const early = prepRef.current && PREP_CREW.came.size > 0
      GAS.main = mainOpen({ open: aiRef.current.ai, leaving: SHOP.leaving, crew: early, used: (GAS.tap && soupWants()) || STOVE.on })
      GAS.fryer = GAS.main && (fryerOn({ open: aiRef.current.ai, closing: SHOP.closing, minute: getClock().minute, crew: early, covered: CARE.covered }) || FRYER.down > 0.05)
      // (come back to a game with the shop open already: the oil hot, as it would be)
      if (!gasSeen.current) { gasSeen.current = true; if (aiRef.current.ai && !SHOP.closing) GAS.oil = { at: OIL_SET, lit: false } }
      const fried = oilStep(GAS.oil, k, GAS.fryer, FRYER.down > 0.5)
      GAS.oil = fried.oil
      const burnt = gasOver(k, { soup: soupFlame(), fryer: fried.lit, pan: STOVE.on ? k : 0 })
      if (k > 0) { let m3 = 0; for (const v of Object.values(burnt)) m3 += v; GAS.flow = (m3 * 60) / k }
      GAS.kw = { soup: GAS_KW.soup[soupFlame()], fryer: GAS.oil.lit ? GAS_KW.fryer : 0, pan: STOVE.on ? GAS_KW.pan : 0 }
      const m = meterAdd(meterRef.current, drawn, uses, burnt)
      meterRef.current = m.meter
      // (items 1715, 1716: for the meters on the wall and in the yard: the month's meter, the power drawn just now, the water run this tick a
      // minute of the game's clock)
      if (k > 0) {
        let kwh = 0, litres = 0
        for (const v of Object.values(drawn)) kwh += v
        for (const u in uses) litres += (uses[u as Use] ?? 0) * USES[u as Use].litres
        METER_LIVE.watts = (kwh * 3600 * 1000) / (k * 60)
        METER_LIVE.lpm = litres / k
        METER_LIVE.hour = hourLog(METER_LIVE.hour, k, litres)
      }
      // (item 1874: what's on, for the meters' panels: who's drawing how much, what's running for nothing)
      METER_LIVE.on = on
      METER_LIVE.taps = { sink: !!SINK.tap, m: !!TOILETS.m.tap, f: !!TOILETS.f.tap }
      METER_LIVE.meter = m.meter
      if (m.cost > 0) st5.utility += m.cost
      // (booked every fifth second, together: one redraw; item 1860: and every second as the staff go home, so the last ones' last few are on the
      // day's sheet with the rest: the shop shuts within a third of a second of the last of them gone, and what wasn't booked by then was on none)
      if (fifth || SHOP.leaving) {
        if (st5.wage > 0) book('wage', st5.wage)
        if (st5.overtime > 0) book('overtime', st5.overtime)
        if (st5.night > 0) book('night', st5.night)
        if (st5.utility > 0) book('utility', st5.utility)
        st5.wage = 0; st5.utility = 0; st5.overtime = 0; st5.night = 0
      }
      meterTick.current++
      // (item 1671: the meter kept at the save points with the rest of the game (device's), not every 15 s)
      if (meterTick.current % 5 === 0) setMeterShown(m.meter)
    }, 1000)
    return () => window.clearInterval(id)
  }, [guestsRef, aiRef, setBossFatigue, setHired, langRef, pairsNow, newDay, lastOpenDay, crewDayRef, prepJoined, prepRef, prepSaid, restockRef, sayStaff, setCrewDay, setPrep, wantedRef, lastCallSay, crowdWas, crowdSay, hoursOver, meterRef, fire, meterTick, setMeterShown, book])
  // (a new opening day each time the shop opens: the month's next day (the water meter's basic charge on its first), the floors mopped)
  useEffect(() => {
    if (!ai) return
    const d = nextDay(meterRef.current)
    meterRef.current = d.meter
    METER_LIVE.meter = d.meter
    if (d.charge) book('utility', d.charge)
    UTILITY.uses.mop = (UTILITY.uses.mop ?? 0) + 1
    // (the mop's bucket emptied down the drain at the back (item 764))
    pour(DRAIN_FLOW, 'mop')
    setMeterShown(d.meter)
    const boxes = Array.from({ length: GRILL_SEATS.length }, (_, i) => tissuesAt(i))
    const spares = stockRef.current[TISSUE] ?? 0
    const t = refillBoxes(boxes, spares)
    t.boxes.forEach((n, i) => { if (n !== boxes[i]) setTissues(i, n) })
    if (t.spares !== spares) shiftStockRef.current({ [TISSUE]: t.spares - spares })
    // (and each washroom's paper towels and hand soap topped up from the spares, as the rooms are cleaned before opening (game/washroom))
    const had = { towel: stockRef.current[TOWEL] ?? 0, soap: stockRef.current[SOAP] ?? 0 }
    let towels = had.towel, soaps = had.soap
    for (const w of [TOILETS.m, TOILETS.f]) {
      const tw = topUp(w.towels, TOWEL_FULL, TOWEL_REFILL_AT, towels); w.towels = tw.level; towels = tw.spares
      const sp = topUp(w.soap, SOAP_FULL, SOAP_REFILL_AT, soaps); w.soap = sp.level; soaps = sp.spares
    }
    if (towels !== had.towel || soaps !== had.soap) shiftStockRef.current({ [TOWEL]: towels - had.towel, [SOAP]: soaps - had.soap })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai, meterRef, setMeterShown, stockRef, shiftStockRef])
  // touch gestures over the 3D view (not on the menu or a button):
  //  - one finger flicked left or right switches dishes
  //  - pulled down from the top half of the screen and let go, reloads the page, like other sites
  // A drag that picked up food or a tool (the page gets is-carrying) is neither.
  // (how far it's pulled is ui/pullStore's, drawn by ui/PullRefresh alone: in this page's state, every move of the finger drew the page again)
  useEffect(() => {
    if (!IS_TOUCH) return
    let s: { x: number; y: number; t: number; carrying: boolean } | null = null
    const skip = (t: EventTarget | null) => t instanceof Element && !!t.closest('.menu, button, input, .side-boards, .menu-fold')
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1 || skip(e.target)) {
        s = null
        return
      }
      const p = e.touches[0]
      s = { x: p.clientX, y: p.clientY, t: performance.now(), carrying: false }
    }
    const move = (e: TouchEvent) => {
      if (!s) return
      if (e.touches.length !== 1) {
        s = null
        setPull(0)
        return
      }
      if (document.body.classList.contains('is-carrying')) s.carrying = true
      const p = e.touches[0]
      const dx = p.clientX - s.x
      const dy = p.clientY - s.y
      const pulling = !s.carrying && s.y < window.innerHeight * 0.5 && dy > 0 && dy > Math.abs(dx) * 1.6
      setPull(pulling ? Math.min(1, dy / 140) : 0)
    }
    const end = (e: TouchEvent) => {
      const g = s
      s = null
      const v = pullNow()
      if (v >= 1 && g && !g.carrying) window.setTimeout(() => window.location.reload(), 120)
      setPull(v >= 1 ? 1 : 0)
      if (!g || g.carrying || e.changedTouches.length !== 1 || document.body.classList.contains('is-carrying')) return
      const p = e.changedTouches[0]
      const dx = p.clientX - g.x
      const dy = p.clientY - g.y
      if (performance.now() - g.t > 1200 || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return
      const n = DISHES.length
      setActive((i) => (dx < 0 ? (i + 1) % n : (i - 1 + n) % n))
    }
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    window.addEventListener('touchend', end)
    // (named, to be taken off with the rest: unnamed, it was left on the window)
    const cancel = () => { s = null; setPull(0) }
    window.addEventListener('touchcancel', cancel)
    return () => {
      window.removeEventListener('touchstart', start)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', end)
      window.removeEventListener('touchcancel', cancel)
    }
  }, [setActive])
  // sold out: once there's nothing left to sell, no new customers can order; when the last one has finished, the
  // shop closes by itself
  useEffect(() => {
    if (!ai) return
    const d = DISHES[active]
    if (!opened[d.id]) {
      // (switched over to a shop that hasn't opened yet: business stops)
      setAi(false)
      return
    }
    // (item 1977: nor with food on its way: they wait for it)
    if (sellable(d) || closing || foodComing()) return
    // (sold out: shut up as by hand, those here finishing and walking out first)
    setAuto(false)
    setClosing(true)
    say(UI[lang].soldOut)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai, stock, guestsBy, active, opened, closing, setAi, setAuto, setClosing])
  return {}
}
export type ShopSimPart = ReturnType<typeof useShopSim>
