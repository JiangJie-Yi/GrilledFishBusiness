// (item 1140: out of App.tsx) the shop's day: the omiki, closing, leaving, the next workday, the staff's sayings
import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import { useClock, getClock, setClock } from '@/ui/kit/clockStore'
import { phoneClear } from '@/ui/kit/phoneStore'
import { ticketsClear } from '@/ui/kit/ticketStore'
import { isLate, hoursText } from '@/game/world/hours'
import { gameMinutes } from '@/app/timing'
import { nextStop } from '@/game/world/nextStop'
import { restPerHour, type Role } from '@/data/staff'
import { dayTurnSound } from '@/ui/kit/uiSound'
import { SHOP, STAFF_SAY, STAFF_TALK, PREP_CREW, ON_DUTY, OWNER_AT, RATING_FLOW, CROWD } from '@/game/world/shopState'
import { setLightSwitch } from '@/scene/render/lightsStore'
import { lanternsLit } from '@/game/world/roomLights'
import { NIGHT_WITH } from '@/shops/grill/bar'
import { LINES } from '@/data/lines'
import type { CrowdPart } from '@/data/guests'
import { SAVED } from '@/app/saved'
import { tl } from '@/data/i18n'
import { DISHES } from '@/data/menu'
import { commuteOf, lineOf, talkersOf, delayOf } from '@/game/staff/commute'
import { crewWord } from '@/game/world/speechPace'
import { HOUSE_STAFF, personName } from '@/data/people'
import { CANDIDATES } from '@/game/staff/hiring'
import { businessDay } from '@/game/world/weather'
import { nightAt } from '@/game/staff/rotaView'
import { rentDue } from '@/game/money/costs'
import { flowOf } from '@/game/guests/reputation'
import { goalStreak, goalBonus, dayGoal } from '@/game/money/dayGoal'
import { openDay } from '@/game/staff/shifts'
import { hhmm } from '@/game/world/clock'
import { linesFor, OPEN_DORM, OPEN_HOME, type Spoken } from '@/data/commuteLines'
import { heardBy, staffIn } from '@/game/staff/hearers'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { OFFERING_COST } from '@/app/dishes'
import { BLESS_MS, offering, POUR_S } from '@/game/play/omiki'
import type { DayLogPart } from './dayLog'
import type { ShopCore } from '@/app/core/shop'
import type { ChatCore } from '@/app/core/chat'
import type { KitchenCore } from '@/app/core/kitchen'
import type { MoneyCore } from '@/app/core/money'
import { money } from '@/data/currency'

export function useShopDay(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, dayLogPart: DayLogPart) {
  const { chatId, chatPinned, lang, say, setChat, talk } = chatCore
  const { book, cash, dayStart, entryCountNow, ledgerNow, setDays } = moneyCore
  const { ai, lastOpenDay, newDay, setHired, shopRatingRef, staffOf, visitsNow } = shopCore
  const { active } = kitchenCore
  const { dayLogNow, setDaySum } = dayLogPart
  // the omiki (御神酒) offered at the shrine by the door: for a while more come in and they order more
  const [omikiAt, setOmikiAt] = useState<number | null>(null)
  const [blessed, setBlessed] = useState(false)
  /** (item 2020) the offering made last: when, and whether its light's been up */
  const pour = useRef({ at: -1, lit: false })
  // closing: shut by the owner, the last customers finishing; leaving: they've gone and the staff are walking out
  // (past midnight: the sign's 深夜 stamp (the owner's: only then, not all evening))
  const lateNow = useClock((c) => isLate(c.minute))
  const [closing, setClosing] = useState(false)
  /**
   * The day's sheet put away (收工, or its own countdown): only that, the clock going on (item 327, the owner's, 2026-11-18: 「然後我發現下班後
   * 就直接馬上轉到下一個上班日?」「下班後就直接馬上轉到下一個上班日(做個button)作為切換使用」: it went on to the next day's getting ready by
   * itself; the button under the clock does that now, toNextWorkday)
   */
  const dayDone = () => setDaySum(null)
  /**
   * On to the next business day's getting ready (game/world/nextStop: one in the afternoon, as the hearth's made ready, item 2025; from there on
   * to half an hour before opening), not the hours sat through (the owner's): the button
   * under the clock while the shop's shut (item 327); today's if it's still to come, else tomorrow's. The staff rested those hours as they
   * would have, no more than a run of days lets them (game/shifts' floor: the owner keeps that rule); past midnight, the new day's applicants
   */
  const toNextWorkday = () => {
    const c = getClock()
    const next = nextStop(c)
    if (!next) return
    const hours = ((next.day - c.day) * 1440 + next.minute - c.minute) / 60
    setClock(next)
    if (next.day !== c.day) newDay.current(next.day)
    setHired((h) => Object.fromEntries(Object.entries(h).map(([shop, ws]) => [shop, Object.fromEntries(Object.entries(ws).map(([id, st]) =>
      [id, { ...st, fatigue: Math.max(Math.min(st.fatigue, st.floor ?? 0), st.fatigue - restPerHour * hours) }]))])))
    dayTurnSound()
  }
  // (one function for the button through every redraw of the app: it doesn't redraw with it)
  const nextDayRef = useRef(toNextWorkday)
  nextDayRef.current = toNextWorkday
  const onNextDay = useCallback(() => nextDayRef.current(), [])
  /** when closing up began (the game's minutes from day 0: gameMinutes) */
  const closingAt = useRef(0)
  useEffect(() => { if (closing) closingAt.current = gameMinutes(); else { SHOP.hurry = false; SHOP.late = -1; SHOP.few = false } }, [closing])
  const [leaving, setLeaving] = useState(false)
  useEffect(() => { SHOP.closing = closing; SHOP.leaving = leaving; SHOP.open = ai }, [closing, leaving, ai])
  // (the door's lanterns lit as the shop opens and put out at its last order (the owner's: shut, or the room's lights off for the night,
  // they still shone on): their switch by the way in thrown by the shop itself; pressed by hand, it still puts them out or lights them between)
  useEffect(() => { setLightSwitch('door', lanternsLit(ai, closing)) }, [ai, closing])
  // (shut: the day's counted done, the next shift's on duty from now (game/shifts' dutyDay))
  useEffect(() => { if (!ai) SHOP.counted = false }, [ai])
  // (open again: the night upstairs over with (item 637); the owner, wanted, comes down for it if he's still up there)
  useEffect(() => { if (ai) NIGHT_WITH.id = null }, [ai])
  /** the last hour begun, no one more sat down (`take`, item 2008: the last half hour, nothing more taken to go either): said in the kitchen's log (the current language and shop: the clock's
   * timer is made once) */
  const lastCallSay = useRef((_take?: boolean) => {})
  // (into the day's log, where the shop's going on is told (talk): it went into the chat with the second cook (addTalk), unseen while the shop's
  // open, and the last half hour began without a word (the owner's item 39, a whole day's log: only the owner's closing words at 02:30))
  lastCallSay.current = (take = false) => talk('chef', take ? LINES[lang].lastTake : LINES[lang].lastCall)
  /** a new part of the night begun while the shop's open: who's coming in now, said in the day's log (item 377, data/guests' crowdPart) */
  const crowdSay = useRef((_p: CrowdPart) => {})
  crowdSay.current = (p) => talk('chef', LINES[lang].crowd[p])
  const crowdWas = useRef<CrowdPart | null>(null)
  /** the last of the game's days the rent's been paid for (0: none yet) */
  const rentPaid = useRef(SAVED?.rentPaid ?? 0)
  /** the hours over: shut up as by hand (the button's way: no auto-run reopening it till they come round again) */
  const hoursOver = useRef<() => void>(() => {})
  hoursOver.current = () => {
    if (closing || leaving) return
    say(tl(lang, `${hoursText().split('–')[1]} 打烊時間到了`, `${hoursText().split('–')[1]}、閉店の時間です`, `${hoursText().split('–')[1]}: closing time`))
    setClosing(true)
  }
  /** who goes home through the front door at the day's end and comes in by it in the morning (game/commute): the hired staff but the
   * cooks who live upstairs, and the shop's own server when none's hired */
  const commuters = () => {
    const d = DISHES[active].id
    const crew = staffOf(d).filter((w) => commuteOf(w.role, w.id) === 'home')
    return staffOf(d, 'server').length ? crew : [...crew, { id: 'house-server', zh: '', ja: '', role: 'server' as Role, ...HOUSE_STAFF.get('house-server') }]
  }
  /** (item 1983) whether the owner's down in the shop: up and about, or he was a moment ago (off up the stair, or to his futon) */
  const ownerIn = () => BOSS_BODY.bed === 'off' || performance.now() - OWNER_AT.hereAt < 8000
  /** a word from one of the staff (or the owner): over their head, and in the log with their name; (item 1983, the owner's 「她第一個到(員工)，卻說大家好。」) put as it is to
   * those there to hear it just then: the staff in and him, or for what he says to the customers, those in */
  const sayStaff = useRef<(id: string, pool: Spoken, day: number, k?: number) => void>(() => {})
  STAFF_SAY.say = (id, pool) => sayStaff.current(id, pool, SHOP.day)
  sayStaff.current = (id, pool, day, k = 0) => {
    // (item 1245: the shop's own second cook and server by their names too)
    // (item 1393: one off today, or let go, saying so as they leave, by their name still)
    const w = id === 'owner' ? null : staffOf(DISHES[active].id).find((x) => x.id === id) ?? HOUSE_STAFF.get(id) ?? (CANDIDATES[DISHES[active].id] ?? []).find((x) => x.id === id)
    const heard = pool.guests ? heardBy(false, SHOP.inRoom - SHOP.callers) : heardBy(id !== 'owner' && ownerIn(), staffIn(id))
    const text = lineOf(linesFor(pool, heard, w?.role)[lang], k, day)
    STAFF_TALK.push(crewWord(++chatId.current, id, text, 4800))
    const name = w ? personName(w, lang) : ''
    talk(id === 'owner' ? 'owner' : 'staff', name ? `${name}${lang === 'ja' ? '「' : lang === 'en' ? ': ' : '：'}${text}${lang === 'ja' ? '」' : ''}` : text)
  }
  // (opened: the staff walk in from now, each at their own moment (Roasting, GuestBar3D); the owner says good morning, then one or two of
  // those coming in at the door as they reach their places)
  useEffect(() => {
    if (!ai) return
    SHOP.openedAt = performance.now()
    // (nobody clocked in yet: each from when they're in at their place (game/shopState's ON_DUTY, item 336), their eight hours from then;
    // item 1117: begun as the day's getting ready began, if it did, those come in then on duty from when they came)
    const prepped = PREP_CREW.day === SHOP.day + 1
    if (!prepped) {
      ON_DUTY.in.clear()
      ON_DUTY.out.clear()
      ON_DUTY.coming.clear()
    }
    // (item 1393: the business day, not the calendar's: opened past midnight, that same evening had no getting ready, the staff not coming
    // in till the shop was open)
    lastOpenDay.current = businessDay(getClock().day, getClock().minute)
    // (item 1948: and the rota's night, the calendar's too; opened again the same evening, the same one)
    const night = SHOP.night = Math.max(SHOP.night, nightAt(getClock()))
    // (the rent, a day at a time, for every day since it was last paid, this one's too (game/costs, item 210): a day shut is paid for as well)
    {
      const due = rentDue(rentPaid.current, getClock().day)
      if (due.amount > 0) book('rent', due.amount)
      rentPaid.current = Math.max(rentPaid.current, getClock().day)
    }
    SHOP.day++
    // (item 1403: and the shop's phone's list of orders; item 1539: the kitchen's tickets, yesterday's left on its rail)
    phoneClear()
    ticketsClear()
    // (the day's log begun afresh (the owner's: a day's worth of it))
    setChat([])
    chatPinned.current = true
    // (the shop's name, as it stands this morning, bringing them in, or keeping them away (game/reputation's flowOf; the owner's))
    Object.assign(RATING_FLOW, flowOf(shopRatingRef.current.stars))
    // (and word of the days running its target's been met going round (game/dayGoal's goalBonus, item 650, the owner's 「達標會有甚麼好處」):
    // customers come in that much more often today)
    const streak = goalStreak(dayLogNow.current), bonus = goalBonus(streak)
    RATING_FLOW.more *= 1 + bonus
    // (and for the crowd's cap (game/guests/crowdCap, item 1084): the stars and the target's run of days as the day's business opens)
    CROWD.stars = shopRatingRef.current.stars
    CROWD.streak = streak
    SHOP.counted = true
    // (the day's shift on (game/shifts): each one's run of days counted, those off resting it all)
    {
      const today = SHOP.day
      setHired((h) => Object.fromEntries(Object.entries(h).map(([shop, ws]) => [shop, Object.fromEntries(Object.entries(ws).map(([id, r]) => [id, openDay(r, today, night)]))])))
    }
    // (the day's books as they stand at opening, for its closing sheet; one still up from the last day put away)
    // (and the day's target for its takings: the last day's a tenth more (game/dayGoal, item 175))
    dayStart.current = { ledger: { ...ledgerNow.current }, seen: new Set(visitsNow.current.map((v) => v.id)), sold: { ...entryCountNow.current }, day: getClock().day,
      from: hhmm(getClock().minute), goal: dayGoal(dayLogNow.current), streak, bonus }
    setDaySum(null)
    const day = SHOP.day
    const timers = [window.setTimeout(() => sayStaff.current('owner', OPEN_DORM, day), 1200)]
    // (their good mornings as they come in at the door: said as they came, the day's getting ready, if it began)
    if (!prepped) talkersOf(commuters().map((w) => w.id), day).forEach((id, k) => {
      timers.push(window.setTimeout(() => sayStaff.current(id, OPEN_HOME, day, k), (delayOf(id, day + 0.5) * 0.8 + 5.5 + k * 1.6) * 1000))
    })
    return () => { for (const t of timers) window.clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai, lastOpenDay, setChat, chatPinned, shopRatingRef, dayLogNow, setHired, dayStart, ledgerNow, visitsNow, entryCountNow, setDaySum])
  const offerOmiki = () => {
    // (offered already and its blessing on: said so, how long it has left (item 58: a click then did nothing at all, and read as the sake
    // gone from the shrine))
    const stands = offering(omikiAt === null ? null : performance.now() - omikiAt)
    // (item 2020: still being poured, its light not up yet: there's nothing to say, it's on its way)
    if (stands.on && !stands.lit) return
    if (stands.lit) {
      const s = Math.ceil(stands.left / 1000)
      say(tl(lang, `御神酒已經供上了：加持還有 ${s} 秒`, `お神酒はお供え済みです：ご加護はあと ${s} 秒`, `The sake's offered already: its blessing has ${s} s left`))
      return
    }
    if (cash < OFFERING_COST) {
      say(tl(lang, `現金不足：供清酒需要 ${money(1_000)}`, `お金が足りません：お神酒をお供えするには ${money(1_000)} かかります`, `Not enough cash: offering sake costs ${money(1_000)}`))
      return
    }
    book('offering', OFFERING_COST)
    const now = performance.now()
    pour.current = { at: now, lit: false }
    setOmikiAt(now)
    // (item 2020: the blessing itself as the golden light springs out of the shrine, told by it (onLight); with nothing of it drawn (the page behind another), a moment after it would have)
    window.setTimeout(() => lightRef.current(now), POUR_S * 1000 + 500)
    say(tl(lang, `供了一杯清酒（花費 ${money(1_000)}）`, `お神酒をお供えしました（${money(1_000)}）`, `Sake offered (${money(1_000)})`))
  }
  /** (item 2020, the owner's 「神龕的效果觸發，必須要特效金光跳出的瞬間。」) the golden light springs out of the shrine: Ebisu's blessing begins with it, that very moment (its card, its sounds, the
   * customers), for its three minutes; once for each offering (`at`, when it was made) */
  const light = (at: number) => {
    if (pour.current.at !== at || pour.current.lit) return
    pour.current.lit = true
    setBlessed(true)
    window.setTimeout(() => { if (pour.current.at === at) setBlessed(false) }, BLESS_MS)
    say(tl(lang, '惠比壽收下了御神酒：這三分鐘客人會變多，也點得比較多', '恵比寿様がお神酒を召し上がりました：三分間、お客さんが増えて、よく注文してくれます', 'Ebisu has taken the sake: for three minutes more customers come, and order more'))
  }
  // (the shrine's offering as the room is given it: the same object until it's offered again, its handler always the latest (it reads the
  // cash), so the wall it hangs on isn't drawn again with every redraw of the app)
  const offerRef = useRef(offerOmiki), lightRef = useRef(light)
  offerRef.current = offerOmiki; lightRef.current = light
  const omikiProp = useMemo(() => ({ pouredAt: omikiAt, onPour: () => offerRef.current(), onLight: () => { if (omikiAt !== null) lightRef.current(omikiAt) } }), [omikiAt])
  // (a new day on the clock (midnight) starts today's count of guests over)
  const clockDay = useClock((c) => c.day)
  useEffect(() => {
    setDays((d) => (d.today ? { ...d, today: 0 } : d))
  }, [clockDay, setDays])
  return { blessed, clockDay, closing, closingAt, commuters, crowdSay, crowdWas, dayDone, hoursOver, lastCallSay, lateNow, leaving, omikiProp, onNextDay, rentPaid, sayStaff, setClosing, setLeaving }
}
export type ShopDayPart = ReturnType<typeof useShopDay>
