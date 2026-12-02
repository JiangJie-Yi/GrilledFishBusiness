// (item 1140: out of App.tsx) the customers: who is in, the feed, the visits, the reviews and the rating
import { useState, useRef, useCallback, useEffect } from 'react'
import type { GuestView } from '@/game/types'
import { type Meter, freshMeter } from '@/game/money/utilities'
import { METER_KEY, VISITS_KEY } from '@/app/keys'
import { type Visit, keepVisits, writesReview, visitStars, REVIEW_PACKS, boughtVisits } from '@/game/guests/reputation'
import { getClock } from '@/ui/kit/clockStore'
import { LATE_GRIPE, gripe } from '@/shops/grill/bar'
import { tl } from '@/data/i18n'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'
import type { ViewCore } from '@/app/core/view'
import type { ChatCore } from '@/app/core/chat'

export function useGuests(chatCore: ChatCore, viewCore: ViewCore, moneyCore: MoneyCore, shopCore: ShopCore) {
  const { lang, say } = chatCore
  const { setShowRating } = viewCore
  const { book, cash, seen, setDays } = moneyCore
  const { setShopVisits, shopRating, shopRatingRef, shopReviews, shopVisits, visitsNow } = shopCore
  const [guestsBy, setGuestsBy] = useState<Record<string, GuestView[]>>({})
  const guestsRef = useRef(guestsBy)
  guestsRef.current = guestsBy
  const setShopGuests = useCallback((dishId: string, g: GuestView[]) => {
    setGuestsBy((b) => ({ ...b, [dishId]: g }))
    let fresh = 0
    for (const x of g) {
      const k = `${dishId}-${x.id}`
      if (seen.current.has(k)) continue
      seen.current.add(k)
      fresh++
    }
    if (fresh) setDays((d) => ({ ...d, today: d.today + fresh, total: d.total + fresh }))
  }, [seen, setDays])
  // revenue mode: what's been sold, and what it cost to make (ingredients, fuel, the chef's wages)
  // customers' orders as they come in, for the menu to write them down
  const [feed, setFeed] = useState<{ key: number; id: string; guest: number }[]>([])
  const feedSeq = useRef(0)
  // the water and power: the month so far on the meter (game/utilities), kept in the browser; shown in the stock panel every few seconds
  const meterRef = useRef<Meter>((() => {
    try { const v = JSON.parse(localStorage.getItem(METER_KEY) ?? 'null'); if (v && typeof v.kwh === 'number' && typeof v.day === 'number') return v as Meter } catch { /* (none kept) */ }
    return freshMeter()
  })())
  const [meterShown, setMeterShown] = useState<Meter>(meterRef.current)
  const addVisit = useCallback((v: Visit) => setShopVisits((vs) => {
    // (dated by the game's day, for the review's "so long ago"; and written up or not (game/reputation's writesReview, item 210))
    const next = keepVisits([...vs, { ...v, day: v.day ?? getClock().day, wrote: v.wrote ?? writesReview(v, Math.random()) }])
    try { localStorage.setItem(VISITS_KEY, JSON.stringify(next)) } catch { /* (not kept) */ }
    return next
  }), [setShopVisits])
  // (a review just written: shown dropping in under the sign, its stars and a sound by how it went, for three seconds (item 320); none for
  // those there when the game's opened, nor bought ones)
  const [reviewPop, setReviewPop] = useState<{ key: number; stars: number } | null>(null)
  const reviewsSeen = useRef(shopReviews.length)
  useEffect(() => {
    const was = reviewsSeen.current
    reviewsSeen.current = shopReviews.length
    if (shopReviews.length <= was) return
    const v = shopReviews[shopReviews.length - 1]
    if (v.bought) return
    setReviewPop({ key: performance.now(), stars: visitStars(v) })
  }, [shopReviews])
  useEffect(() => {
    if (!reviewPop) return
    const t = window.setTimeout(() => setReviewPop(null), 3300)
    return () => window.clearTimeout(t)
  }, [reviewPop])
  shopRatingRef.current = shopRating
  visitsNow.current = shopVisits
  useEffect(() => {
    LATE_GRIPE.add = (id, g) => {
      if (!visitsNow.current.some((v) => v.id === id)) { gripe(id, g); return }
      setShopVisits((vs) => {
        const k = vs.map((v) => v.id).lastIndexOf(id)
        if (k < 0 || vs[k].gripes.includes(g)) return vs
        const next = vs.map((v, i) => (i === k ? { ...v, gripes: [...v.gripes, g] } : v))
        try { localStorage.setItem(VISITS_KEY, JSON.stringify(next)) } catch { /* (not kept) */ }
        return next
      })
    }
    return () => { LATE_GRIPE.add = gripe }
  }, [visitsNow, setShopVisits])
  // (the sign's click, the same from one redraw to the next (item 374: the sign was drawn again with every redraw of the page))
  const toggleRating = useCallback(() => setShowRating((v) => !v), [setShowRating])
  const closeRating = useCallback(() => setShowRating(false), [setShowRating])
  const openRating = useCallback(() => setShowRating(true), [setShowRating])
  // (reviews bought (the owner's, 2026-11-10): a pack's worth of four and five stars, numbered below every real customer's, dated today, paid
  // as promotion; the drawer's handler the same every render (its memo), calling the latest)
  const buyReviews = (pack: number) => {
    const pk = REVIEW_PACKS[pack]
    if (!pk) return
    if (cash < pk.cost) {
      say(tl(lang, `現金不足：買 ${pk.n} 則評價需要 NT$${pk.cost.toLocaleString('en-US')}`, `お金が足りません：クチコミ ${pk.n} 件は NT$${pk.cost.toLocaleString('en-US')}`, `Not enough cash: ${pk.n} reviews cost NT$${pk.cost.toLocaleString('en-US')}`))
      return
    }
    book('promo', pk.cost)
    setShopVisits((vs) => {
      const next = keepVisits([...vs, ...boughtVisits(pk.n, Math.min(0, ...vs.map((v) => v.id)) - 1, getClock().day)])
      try { localStorage.setItem(VISITS_KEY, JSON.stringify(next)) } catch { /* (not kept) */ }
      return next
    })
    say(tl(lang, `買了 ${pk.n} 則好評（NT$${pk.cost.toLocaleString('en-US')}）`, `高評価を ${pk.n} 件買った（NT$${pk.cost.toLocaleString('en-US')}）`, `Bought ${pk.n} good reviews (NT$${pk.cost.toLocaleString('en-US')})`))
  }
  const buyRef = useRef(buyReviews)
  buyRef.current = buyReviews
  const onBuyReviews = useCallback((pack: number) => buyRef.current(pack), [])
  const meterTick = useRef(0)
  return { addVisit, closeRating, feed, feedSeq, guestsBy, guestsRef, meterRef, meterShown, meterTick, onBuyReviews, openRating, reviewPop, setFeed, setMeterShown, setShopGuests, toggleRating }
}
export type GuestsPart = ReturnType<typeof useGuests>
