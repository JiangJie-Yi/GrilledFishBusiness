// (item 2034, the owner's 「門口名人簽名是漸進式獲得，剛開業時是在門口拍張照」) The wall by the way in, told of the shop's days: what a customer who's eaten well leaves
// for it, what comes by post and the owner's own as he opens, the staff's notices as they close, the first full house, the first trip (game/play/wallFame's
// rules); each said in the log as it comes. A customer's is written and handed over at their own place (guestbar/signGift; a name's picked out as they sit down,
// whispered about, and asked by the owner for a board), and it's hung by the owner once the shop's shut (guestbar/wallRound), its card shown then (shops/grill/decor/WallCard)
import { useCallback, useEffect, useRef, useState } from 'react'
import { kindOf } from '@/data/guests'
import { tl } from '@/data/i18n'
import { CREW_THANKS, FAME_ASK, FAME_BY, FAME_THANKS, howOf, NOTE_SAYS, NOTE_THANKS, type FameId } from '@/data/wallFame'
import { thanksFrom } from '@/game/guests/parcel'
import { visitStars, type Visit } from '@/game/guests/reputation'
import { comesItself, leftBy, mayLeave, type Night } from '@/game/play/wallFame'
import { SHOP, STAFF_SAY } from '@/game/world/shopState'
import { echoAfter } from '@/game/world/speechPace'
import { businessDay, weatherOf } from '@/game/world/weather'
import { getClock } from '@/ui/kit/clockStore'
import { onStampUp } from '@/ui/kit/stampStore'
import { treasuresGot } from '@/ui/kit/treasureStore'
import { beginWall, gainPiece, hangPiece, wallNow, wentOnTrip } from '@/ui/kit/wallFameStore'
import { atHisFire } from '@/shops/grill/bar'
import { PARCEL } from '@/shops/grill/guestbar/parcelGift'
import { bringSigning, onSigning, SIGNING } from '@/shops/grill/guestbar/signGift'
import { SAVED } from '@/app/saved'
import type { ChatCore } from '@/app/core/chat'
import type { ShopCore } from '@/app/core/shop'
import type { DayLogPart } from './dayLog'
import type { ShopDayPart } from './shopDay'
import type { StaffPart } from './staff'
import type { TreasuresPart } from './treasures'

/** how long after opening the post's brought in (ms: the chest's a little before it); how few in the room make a quiet night of it */
const POST_MS = 14000, FEW = 4
/** how long after a name's sat down the staff say so among themselves (ms: they've been greeted, and seen to) */
const SPOT_MS = 5000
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
  /** a line of the log for one that's come */
  const tell = useCallback((id: FameId) => {
    const { what, whose, on, say } = FAME_BY[id], lang = langRef.current
    if (say && (whose === 'owner' || whose === 'post')) talk('owner', tl(lang, ...say))
    else if (on === 'cork') talk('staff', tl(lang, `${what[0]}，打烊後貼到留言板。`, `${what[1]}、閉店後に伝言板へ。`, `${what[2][0].toUpperCase()}${what[2].slice(1)}: on the board after closing.`))
    // (a customer's, him away from his fire: told by the staff)
    else talk(atHisFire() || whose === 'owner' || whose === 'post' ? 'owner' : 'staff', tl(lang, `${what[0]}，打烊後掛到門口的牆上。`, `${what[1]}、店を閉めたら入口の壁に掛けよう。`, `${what[2][0].toUpperCase()}${what[2].slice(1)}: up on the wall by the door after closing.`))
  }, [talk, langRef])
  /** one come: kept, and that said */
  const come = useCallback((id: FameId) => {
    // (the opening day's print is of the first day, whenever it moves there)
    gainPiece(id, FAME_BY[id].once === 'trip' ? 1 : today())
    tell(id)
  }, [tell])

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
  // (he puts them up himself, the shop shut: guestbar/wallRound. Not come to it by the time he opens again, they're up all the same)
  useEffect(() => { if (ai) hangPiece() }, [ai])

  // (one just sat down: a name, by the looks of them, is picked out to be asked for a board once they've eaten, and whispered about)
  const picked = useRef<number | null>(null)
  useEffect(() => {
    let later = 0
    SIGNING.known = (id, by) => {
      if (picked.current !== null && (picked.current === id || SIGNING.sat.has(picked.current))) return
      const piece = mayLeave(kindOf(id).kind, wallNow(), night()), f = piece && FAME_BY[piece]
      picked.current = f && f.whose === 'famous' ? id : null
      if (!f || f.whose !== 'famous' || !f.spot) return
      const [zh, ja, en] = f.spot
      window.clearTimeout(later)
      later = window.setTimeout(() => { if (picked.current === id && SIGNING.sat.has(id)) STAFF_SAY.say(by, { zh: [zh], ja: [ja], en: [en] }) }, SPOT_MS)
    }
    return () => { window.clearTimeout(later); SIGNING.known = null }
  }, [night])

  // (a customer's visit scored, as they wipe their mouth: the chest's present first, one who's brought that has their hands full)
  const { onVisit: given } = treasuresPart
  const onVisit = useCallback((v: Visit) => {
    given(v)
    // (one picked out who's still at their food: the night's left to them)
    const name = picked.current
    if (name === v.id) picked.current = null
    else if (name !== null && SIGNING.sat.has(name)) return
    if (PARCEL.now?.id === v.id) return
    const { kind } = kindOf(v.id), id = leftBy({ kind, stars: visitStars(v) }, wallNow(), night())
    if (!id) return
    // (it's the shop's from now, whatever becomes of it on its way: written at their place first, and handed over)
    gainPiece(id, today(), kind)
    if (!bringSigning(v.id, id, howOf(FAME_BY[id]))) tell(id)
  }, [given, night, tell])
  useEffect(() => {
    let thanks = 0
    const off = onSigning((what, s) => {
      const f = FAME_BY[s.piece], lang = langRef.current, { how, asked } = s.plan
      if (what === 'asks' && asked) STAFF_SAY.say('owner', FAME_ASK[how as keyof typeof FAME_ASK])
      if (what === 'gone' || what === 'lost') tell(s.piece)
      if (what !== 'says') return
      const said = f.say ? tl(lang, ...f.say) : NOTE_SAYS[lang][s.id % NOTE_SAYS[lang].length]
      talk('guest', said, s.id)
      window.clearTimeout(thanks)
      // (by him, there to have it held out to him; else by one of the floor's staff)
      thanks = window.setTimeout(() => { const who = thanksFrom(atHisFire(), SIGNING.by); if (who) STAFF_SAY.say(who, who !== 'owner' ? CREW_THANKS : f.on === 'cork' ? NOTE_THANKS : FAME_THANKS) }, echoAfter(said) + 500)
    })
    return () => { off(); window.clearTimeout(thanks) }
  }, [talk, langRef, tell])
  return { onVisit }
}
export type WallFamePart = ReturnType<typeof useWallFame>
