// (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」, looked for in play: nobody ever saw any) The washing out on the balcony's pole as it stands, the room upstairs looked at or not, and what of it's the
// owner's to go up the stair for (game/staff/dormWash): staff/Boss asks a few times a second, and sends him; the room (rooms/dorm/homeNow) begins from this as it's looked at, and tells it back while it is.
import { offBath } from '@/game/staff/dormBath'
import { WET, newWash, ownersWash, washDay, washGoes, washedBy, type WashPlan } from '@/game/staff/dormWash'
import { upstairs } from '@/game/staff/dormLife'
import { keep } from '@/game/system/hotKeep'
import { CREW_BONDS, COMPANION, LATE_IN, LODGERS, PREP_CREW, SHOP, dutyDay } from '@/game/world/shopState'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { BATH_NIGHT, DORM_LIFE, UP_WITH } from '@/shops/grill/bar'
import { HOUSE_CHEF } from '@/shops/grill/roasting/kitchen'
import { getClock, minutesNow } from '@/ui/kit/clockStore'

/** the washing as it stands; its hours for the day (`of`: which day's); when the room last told how it is (performance.now()), what's the owner's to do (`wet`: it's raining on it) and when that was last looked into; whether he's free to go up for it just now (`free`: staff/Boss) */
export const WASH = keep(import.meta.hot, 'WASH_2015', { now: newWash(), plan: null as WashPlan | null, of: -1, told: -1e9, his: null as 'air' | 'bringIn' | null, wet: false, free: false, at: -1e9 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dormWash: WASH })

/** whether anybody lives up there: those hired who live in, or the shop's own second cook, nobody being hired at all (rooms/DormRoom's `living`) */
export const livedIn = () => LODGERS.size > 0 || CREW_BONDS.size === 0
/** the washing's hours on the day `day` up there (from ten to ten): by its weather, theirs or the owner's own */
export function washHours(day: number): WashPlan | null {
  // (somebody moved in, or the last of them out, with none of it out there yet: whose it is gone by that)
  if (WASH.of !== day || (WASH.plan && !WASH.now.out && !WASH.now.done && !!WASH.plan.own === livedIn())) { WASH.of = day; WASH.plan = washDay(day, undefined, livedIn()) }
  return WASH.plan
}
/** wanted at work within this long (minutes): not begun on */
const SOON = 25
const HANDS = { up: false, stays: false }, OFF = { from: 0, to: 0 }
/** whether any of those living in is up there to see to it just now, and whether one of them's off for the day */
function handsUp(open: boolean, now: number, minute: number, day: number) {
  HANDS.up = HANDS.stays = false
  let k = 0
  const one = (id: string) => {
    const known = PREP_CREW.day === dutyDay(false) || open, came = known && PREP_CREW.came.has(id), at = known ? PREP_CREW.at.get(id) ?? LATE_IN.get(id) : undefined
    // (off today: nowhere in today's list, once it's made up at noon)
    const off = known && !came && at === undefined && minute >= 12 * 60, bath = off ? offBath(day, minute, k, OFF) : BATH_NIGHT.slots.get(id)
    k++
    if (off) HANDS.stays = true
    if ((COMPANION.down && COMPANION.id === id) || (UP_WITH.down && UP_WITH.id === id) || (bath && now >= bath.from && now < bath.to)) return
    if ((off || upstairs(open || came, SHOP.walking.has(id), null, 0, DORM_LIFE.upAt.has(id))) && (off || at === undefined || came || at - now > SOON)) HANDS.up = true
  }
  if (LODGERS.size) for (const id of LODGERS) one(id)
  else if (livedIn()) one(HOUSE_CHEF.id)
  return HANDS
}
/** what of the washing's for the owner to see to just now, up the stair for it (null: nothing): looked into a few times a second, the washing gone on with meanwhile while nobody's looking at the room */
export function washForHim(open: boolean): 'air' | 'bringIn' | null {
  const t = performance.now()
  if (t - WASH.at < 400) return WASH.his
  WASH.at = t
  const ck = getClock(), now = minutesNow(), day = Math.floor((now - 600) / 1440), plan = washHours(day), w = WASH.now, { up, stays } = handsUp(open, now, ck.minute, ck.day)
  if (t - WASH.told > 1000) washGoes(w, day, ck.minute, plan, up, stays)
  if (!plan || w.done || w.day !== day) return (WASH.his = null)
  const rain = rainAt(weatherOf(businessDay(ck.day, ck.minute)), ck.minute)
  WASH.wet = rain >= WET
  return (WASH.his = ownersWash(w, plan, rain, up))
}
/** he's off down again, `t` seconds after he went up for it: with nobody looking, as far as he'd have got with it by then (looked at, the room's said) */
export function washTrip(what: 'air' | 'bringIn', t: number) { if (performance.now() - WASH.told > 1000) washedBy(WASH.now, what, t); WASH.at = -1e9; WASH.his = null }
