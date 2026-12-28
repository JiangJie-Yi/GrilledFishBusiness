// (item 2034, the owner's 「門口名人簽名是漸進式獲得，剛開業時是在門口拍張照」) The wall by the way in, told of the shop's days: what a customer who's eaten well leaves
// for it, what comes by post and the owner's own as he opens, the staff's notices as they close, the first full house, the first trip (game/play/wallFame's
// rules); each said in the log as it comes, hung after closing, its card shown then (shops/grill/decor/WallCard)
import { useCallback, useEffect, useRef, useState } from 'react'
import { kindOf, type GuestKind } from '@/data/guests'
import { tl } from '@/data/i18n'
import { FAME_BY, FAME_THANKS, type FameId } from '@/data/wallFame'
import { visitStars, type Visit } from '@/game/guests/reputation'
import { comesItself, leftBy, type Night } from '@/game/play/wallFame'
import { SHOP, STAFF_SAY } from '@/game/world/shopState'
import { echoAfter } from '@/game/world/speechPace'
import { businessDay, weatherOf } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { onStampUp } from '@/ui/kit/stampStore'
import { treasuresGot } from '@/ui/kit/treasureStore'
import { beginWall, gainPiece, hangPiece, wallNow, wentOnTrip } from '@/ui/kit/wallFameStore'
import { PARCEL } from '@/shops/grill/guestbar/parcelGift'
import { SAVED } from '@/app/saved'
import type { ChatCore } from '@/app/core/chat'
import type { ShopCore } from '@/app/core/shop'
import type { DayLogPart } from './dayLog'
import type { ShopDayPart } from './shopDay'
import type { StaffPart } from './staff'
import type { TreasuresPart } from './treasures'

/** how long after opening the post's brought in (ms: the chest's a little before it); how few in the room make a quiet night of it */
const POST_MS = 14000, FEW = 4
/** the business day it is: a night's small hours are its own still */
const today = () => { const { day, minute } = getClock(); return businessDay(day, minute) }

export function useWallFame(chatCore: ChatCore, shopCore: ShopCore, dayLogPart: DayLogPart, shopDayPart: ShopDayPart, staffPart: StaffPart, treasuresPart: TreasuresPart) {
  const { langRef, talk } = chatCore
  const { dayLog } = dayLogPart
  const { tripDay } = staffPart
  const { closing } = shopDayPart
  const { ai } = shopCore, { stars } = shopCore.shopRating
  // (before anything's drawn: the wall as it was kept, or a shop's from before it was counted, caught up with its days)
  useState(() => beginWall(SAVED && { day: dayLog.reduce((d, x) => Math.max(d, x.day), 0), stars, trip: tripDay >= 0, house: treasuresGot().ooiri?.day }))
  const starsNow = useRef(stars)
  starsNow.current = stars
  const night = useCallback((): Night => {
    const day = today(), { sky } = weatherOf(day)
    return { day, stars: starsNow.current, quiet: (sky !== 'clear' && sky !== 'cloudy') || SHOP.inRoom <= FEW }
  }, [])
  /** one come: kept, and a line of it in the log */
  const come = useCallback((id: FameId, by?: GuestKind) => {
    // (the opening day's print is of the first day, whenever it moves there)
    gainPiece(id, FAME_BY[id].once === 'trip' ? 1 : today(), by)
    const { what, whose, on, say } = FAME_BY[id], lang = langRef.current
    if (say && (whose === 'owner' || whose === 'post')) talk('owner', tl(lang, ...say))
    else if (on === 'cork') talk('staff', tl(lang, `${what[0]}，打烊後貼到留言板。`, `${what[1]}、閉店後に伝言板へ。`, `${what[2][0].toUpperCase()}${what[2].slice(1)}: on the board after closing.`))
    else talk('owner', tl(lang, `${what[0]}，打烊後掛到門口的牆上。`, `${what[1]}、店を閉めたら入口の壁に掛けよう。`, `${what[2][0].toUpperCase()}${what[2].slice(1)}: up on the wall by the door after closing.`))
  }, [talk, langRef])

  // (what's sent in and the owner's own as he opens; the staff's as they close)
  useEffect(() => {
    if (!ai) return
    const t = window.setTimeout(() => { const id = comesItself('open', wallNow(), night()); if (id) come(id) }, POST_MS)
    return () => window.clearTimeout(t)
  }, [ai, come, night])
  useEffect(() => { if (closing) { const id = comesItself('close', wallNow(), night()); if (id) come(id) } }, [closing, come, night])
  useEffect(() => onStampUp((s) => { if (s.kind === 'house' && !('sign-pouch' in wallNow())) come('sign-pouch') }), [come])
  // (back from the first trip, the shop shut: the big frame's its photograph, the opening day's little print on the signed wall at once)
  useEffect(() => {
    if (tripDay < 0 || 'sign-photo1' in wallNow()) return
    wentOnTrip()
    come('sign-photo1')
    hangPiece('sign-photo1')
  }, [tripDay, come])
  // (the day's sheet written: whatever's still in hand is up, before the day's saved)
  const days = useRef(dayLog.length)
  useEffect(() => {
    if (dayLog.length > days.current) hangPiece()
    days.current = dayLog.length
  }, [dayLog])

  // (a customer's visit scored, as they wipe their mouth: the chest's present first, one who's brought that has their hands full)
  const thanks = useRef(0)
  const { onVisit: given } = treasuresPart
  const onVisit = useCallback((v: Visit) => {
    given(v)
    if (PARCEL.now?.id === v.id) return
    const { kind } = kindOf(v.id), id = leftBy({ kind, stars: visitStars(v) }, wallNow(), night())
    if (!id) return
    come(id, kind)
    const { say } = FAME_BY[id]
    if (!say) return
    const line = tl(langRef.current, ...say)
    talk('guest', line, v.id)
    window.clearTimeout(thanks.current)
    thanks.current = window.setTimeout(() => STAFF_SAY.say('owner', FAME_THANKS), echoAfter(line) + 700)
  }, [given, night, come, talk, langRef])
  useEffect(() => () => window.clearTimeout(thanks.current), [])
  return { onVisit }
}
export type WallFamePart = ReturnType<typeof useWallFame>
