// (item 2032, the owner's 「好天氣時，老闆會騎著機車外出採買生鮮食，有機會在市集採買到較划算or特殊的魚種，特殊魚貨可拿來料理自己吃(提升最大精神值)、烤給員工犒賞(提升親密值)、拿來當高級料理賣(當日限定)」) The rides to
// the market and the rare fish, as the app has them: off he goes of a fine afternoon (or as the player's skipped to the next opening: just riding home), what he's bought paid for and into
// the stock, and what's to be done with a rare fish done: put up as the day's special, or eaten, and what comes of its being eaten. (Its rules: game/stock/marketStalls, specialCatch,
// game/kitchen/daySpecial; live: shops/grill/stock/marketNow, specialNow.)
import { useEffect, useRef } from 'react'
import * as M from '@/data/marketText'
import type { Spoken } from '@/data/commuteLines'
import { DISHES } from '@/data/menu'
import { money } from '@/data/currency'
import { portionsOf, SPECIAL_FISH, SPECIAL_IDS, specialItem, unitOf, weightSaid, type SpecialId } from '@/data/specialFish'
import { putUp, takenDown } from '@/game/kitchen/daySpecial'
import { asBought, needOf } from '@/game/money/economy'
import { eatenSo, isFull, pagesOf, rubbed } from '@/game/play/fishRubbings'
import { bondLogged, bondOf, pairNow } from '@/game/staff/affinity'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { VIGOR_MOST, vigorAfter } from '@/game/staff/bossVigor'
import { mealBond, mealPairs, MEAL_BOND, type CrewMeal } from '@/game/staff/crewTreat'
import { CANDIDATES } from '@/game/staff/hiring'
import { natureOf } from '@/game/staff/nature'
import {
  ANSWER, CASH_LEAST, cheapDay, crateOf, freshWants, goesAt, hisPicks, HOME_BEFORE, LOW_KINDS, missesAfter, offerOf, OWN_LATEST, PETROL, picksCost, picksSave, rideable, spendMost, TRIP, wantsToGo,
  whyNoTrip,
  type Picks,
} from '@/game/stock/marketStalls'
import { MOST, STAY, type Crate } from '@/game/stock/marketTrip'
import { afterClosing, boxed, chosen, emptyBox, takenOut, unsaid, whenOf, type Use } from '@/game/stock/specialCatch'
import { dateAt, hhmm } from '@/game/world/clock'
import { inHours, OPEN_AT } from '@/game/world/hours'
import { SHOP } from '@/game/world/shopState'
import { businessDay, weatherOf } from '@/game/world/weather'
import { GAME_SPEED, paused } from '@/scene/kit/speed'
import { bossAway, CAT_FEED, HOME_VISIT, OWNER_OUT, ownerRound, PANTRY, SELF_GRILL } from '@/shops/grill/bar'
import { SCOOTER } from '@/shops/grill/guestbar/scooterNow'
import { atMarket, MARKET, sendOff, gone, stays } from '@/shops/grill/stock/marketNow'
import { goodsSaid, ON_ORDER, owed, withOrders } from '@/shops/grill/stock/onOrder'
import { answer, canUse, crewIn, fishName, keeps, leftNow, mealHurried, mealTick, openBoxCard, openScooterCard, scooterTip, shopThen, skyNow, SPECIAL, tellSpecial, tidy, today, type Meal } from '@/shops/grill/stock/specialNow'
import { getClock, minutesNow, onClock } from '@/ui/kit/clockStore'
import { boxesSound, joySound, tabSound } from '@/ui/kit/uiSound'
import { PREP_FROM } from '@/game/kitchen/hearthPrep'
import type { ChatCore } from '@/app/core/chat'
import type { KitchenCore } from '@/app/core/kitchen'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'
import type { ShopDayPart } from './shopDay'
import type { StaffPart } from './staff'
import type { StockPart } from './stock'

/** the picture comes so long after he's set off; and, the time skipped over to the next opening, he's still at the stalls this long as it lands (the longest, with the player choosing): his
 * ride in and the crate carried to its place take a good twenty more, all of it before the doors open */
const PHOTO_AT = 8, LANDED = 3, LANDED_MOST = 10
/** out of sight down the road, he's at the stalls so long after; and the longest his way home takes as it's seen, in from the road to the crate put down (scooterRide, 21): he turns for home by
 * so much before he's to be back */
const RIDE_THERE = 4, RIDE_HOME = 22
/** its card's up this long at the least, by the wall's clock (ms: at x4 five of the game's minutes are gone in a second) */
const CARD_LEAST = 5000
/** the box's card comes up once he's tipped the crate out into the ice (ms, his own time) */
const TIPS_IN = 2000
/** the shop waits so long to open for the rare fish's card to be answered (s) */
const HELD_MOST = 30
const NOON = 12 * 60
/** the clock gone on by this much at once: the time skipped over */
const SKIP = 20
/** bought at the port that noon, not out of a van that came by the wholesaler's: a day fresher than what the vans bring */
const DAY_FRESHER = 1

export function useMarket(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, shopDayPart: ShopDayPart, staffPart: StaffPart, stockPart: StockPart) {
  const { lang, say, talk } = chatCore
  const { book, menuBy } = moneyCore
  const { ai, auto, setAi, setHired } = shopCore
  const { active, openFresh, sellable, shiftStockRef, stock, stockRef } = kitchenCore
  const { sayStaff } = shopDayPart
  const { hiredNow, pairsNow, setPairs } = staffPart
  const { cashNow } = stockPart
  const latest = { lang, say, talk, menu: menuBy[DISHES[active].id] ?? [], ai, auto, openFresh, setAi, dish: DISHES[active], sellable }
  const now = useRef(latest)
  now.current = latest

  useEffect(() => {
    // (said over his head, and in the log; `f` the fish it's about)
    const speak = (pool: Spoken, fish?: string, weight = '') => sayStaff.current('owner', fish && fish in SPECIAL_FISH ? M.saidOf(pool, SPECIAL_FISH[fish as SpecialId], weight) : pool, SHOP.day)
    const log = (text: string) => now.current.talk('stock', text)
    /** (item 1977) the cash he can count on: what's been handed over to be ordered and isn't rung in yet is left for that */
    const purse = () => cashNow.current - owed()
    const wants = () => freshWants(now.current.menu.flatMap((e) => Object.keys(asBought(needOf(e)))), withOrders(stockRef.current), ON_ORDER.pace)

    // ---- off to the market
    // (upstairs with those living in, or on his way there or down again; let down across the room, carried, walked by the keys: he can't set off from there. It was said he'd gone, and the time he
    // had at the market ran from then: down the stair at last, he rode out and straight home, with no picture sent)
    const busy = () => BOSS_BODY.bed !== 'off' || HOME_VISIT.on || bossAway() || SELF_GRILL.on || !!CAT_FEED.call || OWNER_OUT.on || SPECIAL.meal !== null
    /** the latest he turns for home that day */
    const homeBy = (day: number) => day * 1440 + OPEN_AT - HOME_BEFORE - RIDE_HOME
    const why = () => {
      const c = getClock(), past = c.minute + TRIP - NOON
      const no = whyNoTrip({ minute: c.minute, weather: skyNow(), open: SHOP.open, away: atMarket(), been: MARKET.trip.day >= c.day, fatigue: BOSS_BODY.fatigue, busy: busy() })
      // (home past noon, off before it: the afternoon's sky as well, the sky's day turning over then)
      return !no && c.minute < NOON && past > 0 && !rideable(weatherOf(c.day), NOON, past) ? 'rain' : no
    }
    /** `landed`: at the stalls already, as the time's been skipped over to the next opening */
    const goes = (landed = false) => {
      const c = getClock(), at = minutesNow(), last = MARKET.trip.day, kept = SPECIAL.kept
      if (!sendOff(landed ? LANDED_MOST : STAY)) return
      if (landed) gone()
      const offer = offerOf(c.day, dateAt(c).getMonth() + 1, kept.misses, Object.keys(kept.book)), { short, spare } = wants(), his = hisPicks(offer, purse(), short, spare)
      const from = landed ? at : at + PHOTO_AT
      SPECIAL.ask = { offer, picks: his, his, cash: purse(), at: from, until: from + (landed ? LANDED : ANSWER), most: from + (landed ? LANDED_MOST : ANSWER + 10), ride: landed ? 0 : RIDE_THERE, shown: 0, shut: now.current.auto }
      keeps({ run: last === c.day - 1 ? kept.run + 1 : 1 })
      if (landed) return
      log(M.marketSays(now.current.lang).off(hhmm((at + MOST.leaving + STAY + MOST.coming) % 1440)))
      speak(M.GOES_OFF)
    }
    const goesToday = (day: number) => {
      const { low } = wants()
      return purse() >= CASH_LEAST && wantsToGo({ day, last: MARKET.trip.day, short: low >= LOW_KINDS, cheap: cheapDay(day), run: SPECIAL.kept.run })
    }
    // (what he comes home with, asked as he turns for home: paid for there and then; the money gone on something else meanwhile, what he can still afford)
    MARKET.buy = (): Crate => {
      const c = getClock(), kept = SPECIAL.kept, { short, spare } = wants()
      const offer = SPECIAL.ask?.offer ?? offerOf(c.day, dateAt(c).getMonth() + 1, kept.misses, Object.keys(kept.book))
      let picks: Picks = SPECIAL.ask?.picks ?? hisPicks(offer, purse(), short, spare)
      if (picksCost(offer, picks) > spendMost(purse())) picks = hisPicks(offer, purse(), short, spare)
      const crate = crateOf(offer, picks), says = M.marketSays(now.current.lang), goods = Object.keys(crate.goods).length > 0
      const rare = crate.special ? offer.special! : null
      book('fuel', PETROL, 'market')
      if (crate.paid) { book('bought', crate.paid); book('market', crate.paid) }
      if (goods) log(says.bought(goodsSaid(crate.goods, now.current.lang, 4), money(crate.paid - (rare?.price ?? 0)), money(picksSave(offer, picks))))
      if (rare) log(says.rare(fishName(rare.id, now.current.lang), weightSaid(rare.kg), money(rare.price), unitOf(rare.id)))
      if (!goods && !rare) log(says.none)
      SPECIAL.ask = null
      keeps({ misses: missesAfter(kept.misses, offer) })
      return crate
    }
    // (the crate put down in the shop: the goods into the stock, the fish in its ice and a print of it in the book)
    MARKET.into = (crate) => {
      const says = M.marketSays(now.current.lang), goods = Object.keys(crate.goods)
      // (back with nothing: nothing to put down)
      if (!goods.length && !crate.special) return
      if (goods.length) {
        PANTRY.fresher = Object.fromEntries(goods.map((id) => [id, DAY_FRESHER]))
        shiftStockRef.current({ ...crate.goods })
      }
      // (home on another day than he'd gone, the time skipped over with him out there: a rare one is of the day it was bought, and he's had it himself by now (tidies). Put down as this day's,
      // the next trip's went in on top of it and it was gone)
      const went = MARKET.trip.day, day = went >= 0 && went < today() ? went : today(), late = day < today()
      if (!late) boxesSound()
      if (!crate.special) { if (!late) speak(M.HOME_PLAIN); return }
      const fish = crate.special, kept = SPECIAL.kept, { book: next, print } = rubbed(kept.book, fish, day), name = fishName(fish.id, now.current.lang)
      keeps({ box: boxed(fish, day), book: next })
      if (!late) { speak(M.HOME_RARE, fish.id, weightSaid(fish.kg)); log(says.boxed(name)) }
      if (print) log(print === 'new' ? says.print(name, pagesOf(next)) : says.bigger(name, weightSaid(fish.kg), unitOf(fish.id)))
      if (isFull(next) && !kept.flag) { keeps({ flag: true }); log(says.full); joySound() }
      SPECIAL.shows = now.current.auto || late ? 0 : performance.now() + TIPS_IN / Math.max(1, GAME_SPEED.value)
      tellSpecial()
    }

    // ---- the rare fish: what's to be done with it
    const down = () => {
      const up = SPECIAL.kept.up
      if (!up) return 0
      const { crew } = takenDown(up)
      if (up.left) shiftStockRef.current({ [up.id]: -up.left })
      keeps({ up: null })
      return crew
    }
    const use = (how: Use) => {
      const no = canUse(how), box = SPECIAL.kept.box, fish = box.fish
      if (no) return no === 'selling' ? 'open' : no
      if (!fish) return 'gone'
      // (the one that's said already, pressed again: taken back)
      if (box.use === how) {
        if (how === 'special') down()
        keeps({ box: unsaid(box) })
        return null
      }
      if (how === 'special') {
        const up = putUp(fish, today(), SHOP.open)
        if (!up) return 'open'
        keeps({ box: chosen(box, 'special', shopThen()), up })
        shiftStockRef.current({ [up.id]: up.n })
        const f = SPECIAL_FISH[up.id]
        log(M.marketSays(now.current.lang).up(f.dish[now.current.lang], up.n, money(up.price)))
        speak(M.PUTS_UP, up.id)
        return null
      }
      const when = whenOf(how, shopThen())
      keeps({ box: chosen(box, how, shopThen()) })
      speak(how === 'self' ? (when === 'now' ? M.SELF_NOW : M.SELF_LATER) : when === 'now' ? M.TREAT_NOW : M.TREAT_LATER, fish.id)
      if (when === 'now') begins(how, false)
      return null
    }
    // ---- a meal of it
    const begins = (kind: Meal['kind'], night: boolean, left?: { id: SpecialId; kg: number; n: number }) => {
      const fish = left ?? SPECIAL.kept.box.fish, at = minutesNow()
      if (!fish || SPECIAL.meal) return
      SPECIAL.meal = { kind, fish: { id: fish.id, kg: fish.kg }, n: left?.n ?? 0, night, step: 'fetch', since: at, began: at, who: kind === 'self' ? [] : crewIn() }
      // (it's that from now on, him on his way to its box still: his own supper said and not begun, the same fish could go up for sale as well)
      keeps({ box: takenOut(SPECIAL.kept.box, kind) })
      if (night && kind !== 'self') speak(kind === 'treat' ? M.CALLS_TREAT : M.CALLS_SUPPER, fish.id)
    }
    const lastOut = () => {
      if (SPECIAL.meal) return
      const up = SPECIAL.kept.up, crew = down()
      if (up) {
        // (what's left of it still on its ice: off it as he comes for it (specialNow's mealOn))
        if (crew > 0) { log(M.marketSays(now.current.lang).down(crew)); begins(crewIn().length ? 'crew' : 'self', true, { id: up.id, kg: up.kg, n: crew }) } else keeps({ box: emptyBox() })
        return
      }
      const kind = afterClosing(SPECIAL.kept.box)
      // (nobody in to share it: it's his own supper)
      if (kind && kind !== 'special') begins(kind === 'self' || crewIn().length ? kind : 'self', true)
    }
    // (one of them in the stock for the fire to have, the whole fish as it's grilled; not taken up by it (nobody there to see it done), out again)
    const cooks = (m: Meal) => shiftStockRef.current({ [m.fish.id]: 1 })
    /** (`seen` false: another day, nobody there to see it: `on` its own day then, the one its print's of) */
    const eaten = (m: Meal, seen = true, on = today()) => {
      const id = m.fish.id as SpecialId, f = SPECIAL_FISH[id], { lang } = now.current, says = M.marketSays(lang), kept = SPECIAL.kept, name = f.name[lang]
      SPECIAL.meal = null
      const still = SPECIAL.kept.up ? 0 : stockRef.current[id] ?? 0
      if (still > 0) shiftStockRef.current({ [id]: -still })
      // (what it was made of is the shop's own use, as its people's drinks are: paid for at the market already)
      const cost = (specialItem(id)?.cost ?? 0) * (m.n || portionsOf(id, m.fish.kg))
      book('food', cost, 'market')
      book('selfUse', cost)
      book('selfNight', cost)
      const bookNow = eatenSo(kept.book, id, on, m.kind)
      if (m.kind === 'self') {
        const first = !kept.had.includes(id), vigor = vigorAfter(kept.vigor, first)
        keeps({ vigor, had: first ? [...kept.had, id] : kept.had, book: bookNow })
        log(says.vigor(name, 100 + kept.vigor, 100 + vigor))
        if (seen && kept.vigor < VIGOR_MOST) joySound()
        if (seen && BOSS_BODY.bed === 'off') speak(M.ATE_SELF, id)
        return
      }
      // (everyone who had it with him, that bit fonder of him, and of each other)
      const meal: CrewMeal = m.kind === 'treat' ? 'feast' : 'supper', who = new Set(m.who), day = SHOP.day
      const kind = (x: string) => { const w = Object.values(CANDIDATES).flat().find((c) => c.id === x); return w && natureOf(w) }
      setHired((h) => Object.fromEntries(Object.entries(h).map(([shop, ws]) => [shop, Object.fromEntries(Object.entries(ws).map(([w, r]) => {
        if (!who.has(w)) return [w, r]
        const bond = mealBond(r.bond, meal, kind(w))
        return [w, { ...r, bond, bondLog: bondLogged(r.bondLog, { d: day, k: meal, v: bond - bondOf(r.bond) }) }]
      }))])))
      const hands = m.who.filter((w) => Object.values(hiredNow.current).some((ws) => ws[w])), pairs = mealPairs(pairsNow.current, hands, meal, (a, b) => pairNow(pairsNow.current, a, b, kind(a), kind(b)))
      pairsNow.current = pairs
      setPairs(pairs)
      keeps({ book: bookNow, ...(m.kind === 'treat' ? { fedOn: today() } : {}) })
      log(m.kind === 'treat' ? says.treat(name, hands.length, MEAL_BOND.feast) : says.supper(name, hands.length, MEAL_BOND.supper))
      joySound()
    }

    /** another day's put away: a special of it off the stock with it. One in its ice still, or up on the wall, the shop never opened that night: he's had it himself, not thrown out */
    const tidies = () => {
      const { box, up } = SPECIAL.kept, d = today(), left = up && up.day !== d ? down() : 0
      const fish = up ? (up.day < d && left ? { id: up.id, kg: up.kg } : null) : box.fish && box.day < d ? box.fish : null
      if (fish && !SPECIAL.meal) {
        const at = minutesNow()
        keeps({ box: emptyBox() })
        eaten({ kind: 'self', fish, n: left, night: true, step: 'done', since: at, began: at, who: [] }, false, up ? up.day : box.day)
      }
      tidy()
    }
    SPECIAL.app = { why, send: () => { if (!why()) goes() }, use, lastOut, eaten: (m) => eaten(m), cooks }
    // (the scooter before the shop, guestbar/scooter: a click on it, and what it says of itself)
    Object.assign(SCOOTER, { click: openScooterCard, tip: scooterTip })
    tidies()
    // (one was in the stock for the fire as the page went, him in the middle of it: it's back in its ice (specialNow's asKept), not a portion of anything)
    const strays = SPECIAL_IDS.filter((id) => id !== SPECIAL.kept.up?.id && (stockRef.current[id] ?? 0) > 0)
    if (strays.length && !SPECIAL.meal) shiftStockRef.current(Object.fromEntries(strays.map((id) => [id, -stockRef.current[id]])))

    // ---- every second: off he goes, the picture comes, he makes up his own mind, the shop opens with him in
    let held = 0
    const tick = window.setInterval(() => {
      if (paused()) return
      const c = getClock(), at = minutesNow(), trip = MARKET.trip, ask = SPECIAL.ask
      if (SHOP.open) mealHurried(); else if (!SPECIAL.meal) tidies()
      mealTick()
      const due = trip.phase === 'home' && c.minute >= goesAt(c.day) && c.minute <= OWN_LATEST && !SHOP.open && !SPECIAL.opens && MARKET.trip.day < c.day && goesToday(c.day), no = due ? why() : null
      MARKET.due = due && (!no || no === 'busy')
      if (due && !no) goes()
      // (kept from setting off, his hands full or the player at his fire: he still has his time out there)
      if (ask?.ride && trip.phase === 'leaving') stays(Math.min(at + ask.ride + 2, homeBy(c.day)))
      if (ask && trip.phase === 'away' && at >= Math.max(ask.at, trip.since + ask.ride)) {
        if (!ask.shown) {
          // (the time to answer it counts from its coming: from his setting off, most of it was gone by the time he was out of sight)
          const until = ask.ride ? Math.min(at + ANSWER, homeBy(c.day)) : ask.until, most = ask.ride ? Math.min(until + 10, homeBy(c.day)) : ask.most
          SPECIAL.ask = { ...ask, shown: performance.now(), until, most }
          if (ask.ride) stays(most)
          tellSpecial()
          log(M.marketSays(now.current.lang).photo)
          if (!ask.shut) tabSound()
          if (now.current.auto) answer('his')
        } else if (!ask.shut && at >= ask.until && (performance.now() - ask.shown > CARD_LEAST || at >= ask.most)) answer('these')
        else if (ask.shut && at >= ask.until) answer('these')
      }
      if (SPECIAL.shows && performance.now() >= SPECIAL.shows) { SPECIAL.shows = 0; if (SPECIAL.kept.box.fish && !SPECIAL.kept.box.use && !SHOP.open) openBoxCard() }
      // (left to run itself, the shop has it up as the day's special)
      if (now.current.auto && SPECIAL.kept.box.fish && !SPECIAL.kept.box.use && !SHOP.open && !SPECIAL.meal && !atMarket()) use('special')
      if (SPECIAL.opens && !atMarket() && inHours(c.minute)) {
        // (a rare fish home with him: the shop waits to hear what's to be done with it, or its card put away; the day's special can't go up once it's open. Not for ever)
        held = (SPECIAL.card === 'box' || SPECIAL.shows) && SPECIAL.kept.box.fish && !SPECIAL.kept.box.use ? held + 1 : 0
        if (held > 0 && held < HELD_MOST) return
        held = 0
        SPECIAL.opens = false
        tellSpecial()
        if (!now.current.ai && now.current.sellable(now.current.dish)) { now.current.openFresh(); now.current.setAi(true) }
      }
    }, 1000)
    // ---- the time skipped over to the next opening (「下一個上班日」): a day he'd have gone, he's just riding home as it lands
    let was = minutesNow()
    const off = onClock(() => {
      const at = minutesNow(), from = was
      was = at
      if (at - from <= SKIP) { if (at < from) tidies(); return }
      // (wanted open with him on the road: that day, not this one)
      if (SPECIAL.opens) { SPECIAL.opens = false; tellSpecial() }
      mealTick(true)
      tidies()
      const c = getClock(), left = Math.max(goesAt(c.day), c.minute - TRIP)
      if (SHOP.open || c.minute < PREP_FROM - 5 || c.minute > PREP_FROM + 5 || from >= c.day * 1440 + goesAt(c.day) || atMarket() || SPECIAL.meal || HOME_VISIT.on) return
      // (item 2025: off before noon and home after it, so the morning's sky and the afternoon's: the sky's day turns over then)
      if (!goesToday(c.day) || !rideable(weatherOf(businessDay(c.day, left)), left, NOON - left) || !rideable(weatherOf(businessDay(c.day, c.minute)), NOON, c.minute + LANDED_MOST + 20 - NOON)) return
      goes(true)
      // (item 2025: his from this moment, not from when his ride's first drawn: whichever job looked in between had him in the shop as well as on the road. Abed as it's skipped, he
      // gets up first, seen to)
      if (atMarket() && !bossAway()) ownerRound('market', true)
    })
    return () => { window.clearInterval(tick); off(); SPECIAL.app = null; Object.assign(SCOOTER, { click: null, tip: null }) }
  }, [book, cashNow, hiredNow, pairsNow, sayStaff, setHired, setPairs, shiftStockRef, stockRef])

  // the special's portions as the stock has them: the last of them ordered
  useEffect(() => {
    const up = SPECIAL.kept.up
    if (!up || !leftNow(stockRef.current[up.id] ?? 0)) return
    const { lang, talk } = now.current
    keeps({ box: emptyBox(), book: eatenSo(SPECIAL.kept.book, up.id, today(), 'special') })
    talk('stock', M.marketSays(lang).sold(SPECIAL_FISH[up.id].dish[lang]))
    sayStaff.current('owner', M.saidOf(M.GONE_FAST, SPECIAL_FISH[up.id]), SHOP.day)
    joySound()
  }, [stock, stockRef, sayStaff])
}
