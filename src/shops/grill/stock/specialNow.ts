// (item 2032, the owner's 「有機會在市集採買到較划算or特殊的魚種，特殊魚貨可拿來料理自己吃(提升最大精神值)、烤給員工犒賞(提升親密值)、拿來當高級料理賣(當日限定)」) What comes of his rides to the market,
// live: the picture he's sent of the stalls and what's ticked on it, the rare fish in its box of ice and what's been said of it, the day's special up on the wall, the meal it's made into,
// his book of fish rubbings, how far his most spirit's come. (The ride itself is marketNow's.) The app does the money, the stock and the crew's bonds (app/domains/market, through `app`);
// the cards (MarketCard, IceBoxCard, FishRubbings) show it, and the 3D (guestbar/iceBox, specialStrip, ownerMeal) plays it. Kept with the game at its save points.
import { useSyncExternalStore } from 'react'
import type { Lang } from '@/data/i18n'
import { isSpecial, SPECIAL_FISH, SPECIAL_IDS, type SpecialId } from '@/data/specialFish'
import { counted, readSpecial, SPECIAL_KEY, specialEntry, type DaySpecial } from '@/game/kitchen/daySpecial'
import { readBook, type Eaten, type RubbingBook } from '@/game/play/fishRubbings'
import { readVigor } from '@/game/staff/bossVigor'
import { asKept, emptyBox, fishDay, fishMinute, putBack, readBox, whenOf, whyNot, type IceBox, type NoUse, type ShopThen, type Use } from '@/game/stock/specialCatch'
import type { NoTrip, Offer, Picks } from '@/game/stock/marketStalls'
import type { Catch } from '@/game/stock/marketTrip'
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { MOST } from '@/game/stock/marketTrip'
import { hhmm } from '@/game/world/clock'
import { marketCards } from '@/data/marketText'
import { OPEN_AT } from '@/game/world/hours'
import { ON_DUTY, SHOP } from '@/game/world/shopState'
import { GAME_SPEED } from '@/scene/kit/speed'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { keptText } from '@/ui/kit/saveStore'
import { hearthYet } from '@/shops/grill/kitchen/hearthStore'
import { callBack, MARKET } from './marketNow'

/** where it's kept (a key of its own; a game from before it: no fish, an empty book) */
export const SPECIAL_SAVE = 'jgs-special-1'
/** the picture he's sent: what's on the stalls, what's ticked (his own choice to begin with), the shop's cash as it came; when it comes (`at`), until when he waits for an answer, and the
 * longest he'd wait with somebody at it (the game's minutes); `ride` how long he's out of sight before he's at the stalls (0: there already, the time skipped over: these three are then as
 * they'll be; else they're counted from its coming); `shown` since when its card's been up (ms; 0 not yet), `shut` put away: he sees to it himself */
export type Ask = { offer: Offer; picks: Picks; his: Picks; cash: number; at: number; until: number; most: number; ride: number; shown: number; shut: boolean }
/** a meal of it: whose, of what, how many portions; `night` after closing; where it's got to and since when (the game's minutes); who's at it (the crew's); and whether its fish is
 * over the fire just now (Roasting has it) */
export type MealStep = 'fetch' | 'grill' | 'carry' | 'eat' | 'done'
export type Meal = { kind: 'self' | 'treat' | 'crew'; fish: Catch; n: number; night: boolean; step: MealStep; since: number; began: number; who: readonly string[] }
/** what the app does for it: set by app/domains/market, gone as the page goes */
export type AppSide = {
  /** whether he can go to the market now, and off he goes */
  why: () => NoTrip | null; send: () => void
  /** the rare fish: what's to be done with it (null: it's said) */
  use: (use: Use) => NoUse | null
  /** the night's last customer gone: whatever's to be eaten after closing begun */
  lastOut: () => void
  /** a meal of it done with: what comes of it */
  eaten: (m: Meal) => void
  /** its fish off the ice and home to the fire: one of them for the fire to have */
  cooks: (m: Meal) => void
}
type Kept = {
  box: IceBox; up: DaySpecial | null
  /** how far over the usual hundred his most spirit is, and the kinds he's sat down to himself */
  vigor: number; had: readonly SpecialId[]
  book: RubbingBook; misses: number; run: number
  /** the business day the crew were last treated; the market lady's flag hung up */
  fedOn: number; flag: boolean
}
const fresh = (): Kept => ({ box: emptyBox(), up: null, vigor: 0, had: [], book: {}, misses: 0, run: 0, fedOn: -1, flag: false })
export type Card = 'scooter' | 'box' | 'book'

export const SPECIAL = keep(import.meta.hot, 'SPECIAL', {
  read: false, subs: new Set<() => void>(), kept: fresh(),
  ask: null as Ask | null, card: null as Card | null, meal: null as Meal | null,
  /** wanted open with him still on the road: open as he's in */
  opens: false,
  /** a rare fish just put down: when its card's to open of itself, once (ms; 0, none to) */
  shows: 0,
  app: null as AppSide | null,
  /** the last frame its 3D was drawn (ms): the meal's moved on by what's seen to be done, not by the clock */
  seenAt: -Infinity,
  /** those who've been at one on their way back from the bar, till then (ms): told each frame by who walks them (guestbar/ownerMeal, staff/crewGather); `crewUp` some of the crew among them */
  upTill: 0, crewUp: 0,
})
const num = (n: unknown, or = 0) => (typeof n === 'number' && Number.isFinite(n) ? n : or)
if (!SPECIAL.read && typeof localStorage !== 'undefined') {
  SPECIAL.read = true
  try {
    const d = JSON.parse(keptText(SPECIAL_SAVE) ?? 'null') as Record<string, unknown> | null
    if (d && typeof d === 'object') {
      const box = d.box as Partial<IceBox> | undefined, up = d.up as Partial<DaySpecial> | undefined
      // (each by the day it says it's of: another day's put away once the clock's been set, tidy)
      SPECIAL.kept = { box: readBox(box, num(box?.day, -1)), up: readSpecial(up, num(up?.day, -1)), vigor: readVigor(d.vigor),
        had: Array.isArray(d.had) ? d.had.filter((x): x is SpecialId => typeof x === 'string' && isSpecial(x)) : [], book: readBook(d.book),
        misses: Math.max(0, num(d.misses)), run: Math.max(0, num(d.run)), fedOn: num(d.fedOn, -1), flag: d.flag === true }
    }
  } catch { /* (storage blocked, or a text that isn't one: nothing had yet) */ }
}
keepsInSave(SPECIAL_SAVE, () => JSON.stringify({ v: 1, ...SPECIAL.kept, box: asKept(SPECIAL.kept.box, going() ? SPECIAL.meal!.fish : null, today()) }))

export const tellSpecial = () => SPECIAL.subs.forEach((f) => f())
const subscribe = (f: () => void) => { SPECIAL.subs.add(f); return () => { SPECIAL.subs.delete(f) } }
/** some of it as it is, drawn again as that changes */
export const useSpecial = <T,>(pick: (s: typeof SPECIAL) => T): T => useSyncExternalStore(subscribe, () => pick(SPECIAL))
/** what's kept of it changed */
export function keeps(next: Partial<Kept>) {
  SPECIAL.kept = { ...SPECIAL.kept, ...next }
  tellSpecial()
}
export const today = () => { const c = getClock(); return fishDay(c.day, c.minute) }
/** the sky out there now (its day turns over at noon, a morning's the day's before: game/world/weather) */
export const skyNow = () => { const c = getClock(); return weatherOf(businessDay(c.day, c.minute)) }
/** anything left from another day put away (a game gone on with, the time skipped over) */
export function tidy() {
  const { box, up } = SPECIAL.kept, d = today()
  if ((box.fish && box.day !== d) || (up && up.day !== d)) keeps({ box: box.day === d ? box : emptyBox(), up: up?.day === d ? up : null })
}

// ---- its cards
export function openCard(card: Card | null) {
  if (SPECIAL.card === card) return
  SPECIAL.card = card
  tellSpecial()
}
/** the scooter clicked: he's asked to go, or it says why he can't (the scooter's own, guestbar/scooterNow) */
export const openScooterCard = () => openCard('scooter')
/** the ice box clicked */
export const openBoxCard = () => openCard(SPECIAL.kept.box.fish || SPECIAL.kept.up ? 'box' : 'book')

// ---- the picture from the market
/** something on it ticked, or not; or it's just being looked at (`p` the same): he waits a little longer for the answer */
export function heed(p?: Picks) {
  const a = SPECIAL.ask
  if (!a || a.shut || (p === undefined && a.until >= a.most) || p === a.picks) return
  SPECIAL.ask = { ...a, picks: p ?? a.picks, until: a.most }
  tellSpecial()
}
/** answered: he buys what's ticked (`his`: what he'd have himself) and turns for home; put away unanswered (`later`), he goes on looking round and sees to it himself */
export function answer(how: 'these' | 'his' | 'later' = 'these') {
  const a = SPECIAL.ask
  if (!a) return
  SPECIAL.ask = { ...a, picks: how === 'these' ? a.picks : a.his, shut: true }
  tellSpecial()
  if (how !== 'later') callBack()
}
/** what he's bringing home, or will by what's ticked: counted in with what's on order (stock/onOrder) */
export function bringing(): Readonly<Record<string, number>> | null {
  const t = MARKET.trip
  return t.phase === 'home' ? null : t.crate?.goods ?? SPECIAL.ask?.picks.goods ?? null
}

// ---- the rare fish
/** the crew in the shop just now */
export const crewIn = () => [...ON_DUTY.in.keys()].filter((id) => !ON_DUTY.out.has(id))
export function shopThen(): ShopThen {
  const c = getClock()
  // (past midnight, after closing: tonight's opening is hours off still, but not for eating it by)
  return { open: SHOP.open, minute: fishMinute(c.minute), opensAt: OPEN_AT, crew: crewIn().length, treated: SPECIAL.kept.fedOn === today(), hearthBy: hearthYet() }
}
/** (a meal of it on: it's that; up on the wall and the shop open: it's being sold) */
export const canUse = (use: Use): NoUse | 'selling' | null => (SPECIAL.meal ? 'gone' : SPECIAL.kept.up && SHOP.open && use !== 'special' ? 'selling' : whyNot(SPECIAL.kept.box, use, shopThen()))
export const usedWhen = (use: Use) => whenOf(use, shopThen())
/** the fish in the box, or up on the wall: which, and how much there is */
export const fishNow = (): { id: SpecialId; kg: number } | null => {
  const f = SPECIAL.kept.box.fish ?? (SPECIAL.kept.up ? { id: SPECIAL.kept.up.id, kg: SPECIAL.kept.up.kg } : null)
  return f && isSpecial(f.id) ? { id: f.id, kg: f.kg } : null
}
/** the day's special as the menu has it: the open shop's dishes with it before them, the same list while neither's changed */
type Entries = Parameters<typeof withSpecialOf>[0]
let mixed: { of: Entries; id: string; out: Entries } | null = null
const withSpecialOf = (menu: ReturnType<typeof specialEntry>[], up: DaySpecial | null, shop: string) => {
  if (!up?.left) return menu
  if (mixed?.of !== menu || mixed.id !== up.id) mixed = { of: menu, id: up.id, out: [specialEntry(up, shop), ...menu] }
  return mixed.out
}
export const withSpecial = (menu: Entries, shop: string): Entries => withSpecialOf(menu, SPECIAL.kept.up, shop)
/** what the signs of it say now (the wall's strip, the board at the door): which, and whether it's sold out; '' with none up. Always the same word for the same, to be asked every frame */
const SIGNS = Object.fromEntries(SPECIAL_IDS.map((id) => [id, `${id}!`])) as Record<SpecialId, string>
export const upSign = (): string => { const up = SPECIAL.kept.up; return !up ? '' : up.left > 0 ? up.id : SIGNS[up.id] }
/** the special's entry by its key (null: not up, or another's) */
export const specialByKey = (key: string, shop: string) => { const up = SPECIAL.kept.up; return up && key === SPECIAL_KEY + up.id ? specialEntry(up, shop) : null }
/** so many of it left (the stock's count of it): told as it changes; whether that was the last */
export function leftNow(n: number): boolean {
  const up = SPECIAL.kept.up, next = up && counted(up, n)
  if (!up || next === up) return false
  keeps({ up: next })
  return next!.left === 0
}
export const fishName = (id: string, lang: Lang) => (isSpecial(id) ? SPECIAL_FISH[id].name[lang] : id)

// ---- the meal
/** the longest each part of it may take by the clock (minutes), seen to be done: past it, it's moved on all the same (nobody left waiting for a way that isn't there) */
export const MEAL_MOST: Readonly<Record<Exclude<MealStep, 'done'>, number>> = { fetch: 60, grill: 90, carry: 40, eat: 60 }
/** (and for his coals to catch, that many more of them for each time over the clock runs: they catch in the world's own time) */
const COALS_CATCH = 32
/** the night's last customer gone (autoPilot's closing): what's to be eaten after it begun; whether the crew stay for it, and till they're back from the bar */
export function mealAfter() {
  SPECIAL.app?.lastOut()
  const m = SPECIAL.meal
  return (!!m && m.kind !== 'self' && m.step !== 'done') || performance.now() < (SPECIAL.crewUp ?? 0)
}
/** one of these meals going on: the crew's off the clock at theirs, and the night isn't over while he's at his */
const going = () => { const m = SPECIAL.meal; return !!m && m.step !== 'done' }
/** ... or somebody's still on the way back from the bar */
export const atMeal = () => going() || performance.now() < (SPECIAL.upTill ?? 0)
export const crewAtMeal = () => going() && SPECIAL.meal!.kind !== 'self'
/** on to the next part of it (only from the one it's at) */
export function mealOn(from: MealStep, to: MealStep, now: number) {
  const m = SPECIAL.meal
  if (!m || m.step !== from) return false
  SPECIAL.meal = { ...m, step: to, since: now }
  // (out of its box as he's off to the fire with it)
  if (from === 'fetch') {
    if (SPECIAL.kept.box.fish) SPECIAL.kept = { ...SPECIAL.kept, box: emptyBox() }
    SPECIAL.app?.cooks(SPECIAL.meal)
  }
  tellSpecial()
  if (to === 'done') SPECIAL.app?.eaten(SPECIAL.meal)
  return true
}
/** the doors opened with his own meal still going on: not off the ice yet, it waits for after closing; off it, he's had it, quicker than he'd meant to */
export function mealHurried() {
  const m = SPECIAL.meal
  if (!m || m.night) return
  if (m.step === 'fetch') { SPECIAL.meal = null; keeps({ box: putBack(SPECIAL.kept.box) }) } else mealOn(m.step, 'done', minutesNow())
}
/** with nobody there to see it (the page behind another, the second floor on screen, the time skipped over): so long each part of it by the clock */
const BY_CLOCK: Readonly<Record<Exclude<MealStep, 'done'>, number>> = { fetch: 2, grill: 12, carry: 2, eat: 10 }
const NEXT: Readonly<Record<Exclude<MealStep, 'done'>, MealStep>> = { fetch: 'grill', grill: 'carry', carry: 'eat', eat: 'done' }
export function mealTick(skipped = false) {
  for (let i = 0; i < 4; i++) {
    const m = SPECIAL.meal, now = minutesNow()
    if (!m || m.step === 'done') return
    const seen = !skipped && performance.now() - SPECIAL.seenAt < 4000, most = seen ? MEAL_MOST[m.step] + (m.step === 'grill' ? COALS_CATCH * Math.max(1, GAME_SPEED.value) : 0) : BY_CLOCK[m.step]
    if (now < m.since + most) return
    mealOn(m.step, NEXT[m.step], skipped ? m.since + most : now)
  }
}
export type { Eaten }

/** what's said over the scooter as the pointer's on it (guestbar/scooterNow's): what a click does, or why there's no going */
export function scooterTip(lang: Lang) {
  const c = getClock(), t = MARKET.trip, why = t.phase !== 'home' ? 'away' : SPECIAL.app?.why() ?? null, says = marketCards(lang)
  return why ? says.no(why, rainAt(skyNow(), c.minute) > 0, hhmm((t.due + MOST.coming) % 1440)) : says.tip
}

if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __special: { SPECIAL, keeps, openCard, openScooterCard, openBoxCard, canUse, mealOn } })
