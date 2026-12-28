// (items 1879, 1979) the treasure chest under the beckoning cats: told of the shop's books as they change; what a customer gives, what turns up as he sweeps and what
// friends send put in it as the days go (game/play/treasures' rules); each said once in the log, its card shown (ui/hud/TreasureFound)
import { useCallback, useEffect, useRef } from 'react'
import { kindOf } from '@/data/guests'
import { tl } from '@/data/i18n'
import { GIFT_THANKS, GIFT_THANKS_CREW, TREASURE_BY, type TreasureId } from '@/data/treasures'
import { PATIENCE, thanksFrom } from '@/game/guests/parcel'
import { visitStars, type Visit } from '@/game/guests/reputation'
import { lookInCat } from '@/game/play/catLock'
import { giftOf, turnsUp } from '@/game/play/treasures'
import { STAFF_SAY } from '@/game/world/shopState'
import { echoAfter } from '@/game/world/speechPace'
import { businessDay } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { onStampUp } from '@/ui/kit/stampStore'
import { fullHouseTreasure, gainTreasure, showTreasure, tellTreasures, touristDay, touristIn, treasuresGot, useTreasureOpen } from '@/ui/kit/treasureStore'
import { atHisFire, SAKE_TASTED } from '@/shops/grill/bar'
import { CAT_KEY } from '@/shops/grill/guestbar/catKeyRun'
import { bringParcel, onParcel, PARCEL } from '@/shops/grill/guestbar/parcelGift'
import { SIGNING } from '@/shops/grill/guestbar/signGift'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'
import type { DayLogPart } from './dayLog'
import type { GuestsPart } from './guests'
import type { StaffPart } from './staff'

/** how long after opening the post's come (ms), the shop's lights and signs done with */
const POST_MS = 8000
/** the business day it is: a night's small hours are its own still */
const today = () => { const { day, minute } = getClock(); return businessDay(day, minute) }

export function useTreasures(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, dayLogPart: DayLogPart, staffPart: StaffPart, guestsPart: GuestsPart) {
  const { langRef, talk } = chatCore
  const { dayLog } = dayLogPart
  const { tripDay } = staffPart
  const { addVisit } = guestsPart
  const { ai, auto } = shopCore
  const guests = moneyCore.days.total, { stars, n: reviews } = shopCore.shopRating
  // (opened, told again: the sakes tasted aren't the page's own state)
  const open = useTreasureOpen()
  const served = useRef(guests)
  served.current = guests
  // (the shop running itself: a present opened soon, and he has a look in at the chest once it's in there)
  const byItself = useRef(auto)
  byItself.current = auto
  /** its card, and a line in the log */
  const tell = useCallback((id: TreasureId) => {
    showTreasure(id)
    if (byItself.current) lookInCat(CAT_KEY.run)
    const { name, from } = TREASURE_BY[id], by = kindOf(PARCEL.now?.id ?? -1), gift = from === 'gift' && PARCEL.now?.thing === id
    talk('owner', tl(langRef.current,
      gift ? `${by.zh}送的「${name[0]}」，收進藏寶箱了。` : from === 'post' ? `寄來的「${name[0]}」，收進藏寶箱了。` : `把「${name[0]}」收進藏寶箱了。`,
      gift ? `${by.ja}からもらった「${name[1]}」、宝箱にしまっておこう。` : from === 'post' ? `届いた「${name[1]}」を宝箱にしまっておこう。` : `「${name[1]}」を宝箱にしまっておこう。`,
      gift ? `${name[2]}, from the ${by.en.toLowerCase()}: into the treasure chest it goes.` : from === 'post' ? `${name[2]}, by post: into the treasure chest it goes.` : `${name[2]}: into the treasure chest it goes.`))
  }, [talk, langRef])
  useEffect(() => {
    for (const id of tellTreasures({ days: dayLog, guests, stars, reviews, tasted: SAKE_TASTED.list.length, trip: tripDay >= 0 }, today())) tell(id)
  }, [dayLog, guests, stars, reviews, tripDay, open, tell])
  useEffect(() => onStampUp((s) => { if (s.kind === 'house' && fullHouseTreasure(today())) tell('ooiri') }), [tell])
  // (the owner's 「老闆可能會隨機獲得」: something found as he sweeps up, a day's sheet just written; and the post, as he opens)
  const come = useCallback((from: 'found' | 'post') => {
    const day = today(), id = turnsUp(from, day, treasuresGot(), served.current, touristDay())
    if (id) { gainTreasure(id, day); tell(id) }
  }, [tell])
  const days = useRef(dayLog.length)
  useEffect(() => {
    if (dayLog.length > days.current) come('found')
    days.current = dayLog.length
  }, [dayLog, come])
  useEffect(() => {
    if (!ai) return
    const t = window.setTimeout(() => come('post'), POST_MS)
    return () => window.clearTimeout(t)
  }, [ai, come])
  // (his 「有客人、好友贈與的」: what a customer's brought him, settled as their visit's scored (they're wiping their mouth) and in the chest from then, whatever becomes
  // of it on its way: over the bar done up in a cloth (guestbar/parcelGift), its card as that's opened)
  const onVisit = useCallback((v: Visit) => {
    addVisit(v)
    const day = today(), { kind } = kindOf(v.id)
    if (kind === 'foreignTourist' && !v.walkedOut) touristIn(day)
    const id = giftOf({ id: v.id, stars: visitStars(v), served: served.current }, day, treasuresGot())
    if (!id) return
    gainTreasure(id, day, kind)
    if (!bringParcel(v.id, id, (v.id % 4) as 0 | 1 | 2 | 3)) tell(id)
  }, [tell, addVisit])
  useEffect(() => { PARCEL.patience = auto ? PATIENCE.auto : PATIENCE.player }, [auto])
  useEffect(() => {
    let thanks = 0
    const off = onParcel((what, p) => {
      if (what === 'opened' || what === 'lost') tell(p.thing)
      if (what !== 'says') return
      const line = tl(langRef.current, ...TREASURE_BY[p.thing].say!)
      talk('guest', line, p.id)
      window.clearTimeout(thanks)
      thanks = window.setTimeout(() => { const who = thanksFrom(atHisFire(), SIGNING.by); if (who) STAFF_SAY.say(who, who === 'owner' ? GIFT_THANKS : GIFT_THANKS_CREW) }, echoAfter(line) + 700)
    })
    return () => { off(); window.clearTimeout(thanks) }
  }, [talk, langRef, tell])
  return { onVisit }
}
export type TreasuresPart = ReturnType<typeof useTreasures>
