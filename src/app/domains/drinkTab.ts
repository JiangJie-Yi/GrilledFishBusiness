// (items 1300, 1992) a drink out of the fridges for one of the shop's own (GuestBar3D's SELF_DRINK): the owner's, the shop's own use at what it cost; one of the staff's, on their
// own account and off the day's pay (game/staff/drinkTab), said as they take it and written in the log; or the owner's treat, of his own accord or as the player has him say it
// (their card, ui/panels/StaffPop): the shop's own use after all
import { useCallback, useEffect, useRef, type MutableRefObject } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { money } from '@/data/currency'
import { personName } from '@/data/people'
import { BOSS_TREAT, STAFF_TREATED, tabSays } from '@/data/drinkTabLines'
import { bondAfter, bondLogged, bondOf } from '@/game/staff/affinity'
import { offTab, onTab, tabPrice, treatsThem } from '@/game/staff/drinkTab'
import { CANDIDATES } from '@/game/staff/hiring'
import { natureBy } from '@/game/staff/nature'
import type { Rota } from '@/game/staff/shifts'
import { dutyDay, moodFor, OWNER_AT, PAID, SHOP, SPEAKERS, STAFF_TIRED } from '@/game/world/shopState'
import { unitCost } from '@/game/stock/drinkStock'
import { DRINKS, SELF_DRINK } from '@/shops/grill/bar'
import type { ChatCore } from '@/app/core/chat'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'

type Say = MutableRefObject<(id: string, pool: Record<Lang, readonly string[]>, day: number, k?: number) => void>
/** how long after they've said it's on their account he says it's on him, and after that they thank him (ms); how lately he's been seen in the shop to be there to say it */
const TREAT_MS = 2300, THANKS_MS = 1700, HERE_MS = 8000

export function useDrinkTab(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, sayStaff: Say) {
  const { langRef, say, talk } = chatCore
  const { book, dayStart, ledgerNow } = moneyCore
  const { ai, setHired } = shopCore
  const sayRef = useRef(say)
  sayRef.current = say
  const timers = useRef(new Set<number>())
  const later = useCallback((ms: number, f: () => void) => { const t = window.setTimeout(() => { timers.current.delete(t); f() }, ms); timers.current.add(t) }, [])
  useEffect(() => { const all = timers.current; return () => { all.forEach((t) => window.clearTimeout(t)); all.clear() } }, [])
  const nameOf = useCallback((id: string) => {
    const w = Object.values(CANDIDATES).flat().find((x) => x.id === id), lang = langRef.current
    return SPEAKERS.get(id) ?? (w ? personName(w, lang) : tl(lang, '外場', 'ホール係', 'The server'))
  }, [langRef])
  /** the owner's treat: today's on their account (all of it) the shop's own use instead, back on their pay; a little fonder of him for it, once a day */
  const treat = useCallback((id: string) => {
    const p = PAID.day === SHOP.day ? PAID.each.get(id) : undefined, sum = p ? offTab(p) : 0
    if (!sum) return
    book('wage', sum)
    book('selfUse', sum)
    book('selfNight', sum)
    const today = dutyDay(ai), k = Math.floor(Math.random() * BOSS_TREAT.zh.length), lang = langRef.current
    setHired((h) => {
      const shop = Object.keys(h).find((s) => h[s][id]), r: Rota | undefined = shop ? h[shop][id] : undefined
      if (!shop || !r || r.treated === today) return h
      const bond = bondAfter(r.bond, 'treat', natureBy(id))
      return { ...h, [shop]: { ...h[shop], [id]: { ...r, bond, treated: today, bondLog: bondLogged(r.bondLog, { d: today, k: 'treat', v: bond - bondOf(r.bond) }) } } }
    })
    sayStaff.current('owner', BOSS_TREAT, SHOP.day, k)
    talk('staff', tl(lang, `老闆請${nameOf(id)}喝飲料（${money(sum)}，改記為店內自用）`, `店主が${nameOf(id)}に飲み物をおごった（${money(sum)}、店の自家消費に）`, `The owner treated ${nameOf(id)} to a drink (${money(sum)}, now the shop's own use)`))
    later(THANKS_MS, () => { moodFor(id, 'happy', 3600, { act: 'joy', size: 0.7 }); sayStaff.current(id, STAFF_TREATED, SHOP.day, k) })
  }, [ai, book, langRef, later, nameOf, sayStaff, setHired, talk])
  useEffect(() => {
    SELF_DRINK.onTake = (id, who) => {
      const cost = unitCost(id), d = DRINKS.find((x) => x.id === id), lang = langRef.current
      const p = who && PAID.day === SHOP.day ? PAID.each.get(who) : undefined
      book('food', cost, 'selfDrink')
      if (p) { const price = tabPrice(cost); onTab(p, price); book('wage', -price, 'drinkTab') } else { book('selfUse', cost); book('selfNight', cost) }
      if (!d) return
      const name = who ? nameOf(who) : SPEAKERS.get('owner') ?? tl(lang, '老闆', '店主', 'The owner')
      const unit = d.shape === 'can' ? '罐' : d.shape === 'pack' ? '盒' : '瓶', jaUnit = d.shape === 'pack' ? 'パック' : '本'
      // (「一罐啤酒」, not 「一罐罐裝啤酒」)
      const zh = unit === '罐' ? d.zh.replace(/^罐裝/, '') : d.zh, en = d.en.toLowerCase()
      if (!who || !p) {
        sayRef.current(tl(lang, `${name}從冰箱拿了一${unit}${zh}來喝（成本 ${money(cost)}，記為店內自用）`, `${name}が冷蔵庫から${d.ja}を1${jaUnit}取って飲んだ（原価 ${money(cost)}、店の自家消費）`,
          `${name} took one ${en} from the fridge to drink (cost ${money(cost)}, the shop's own use)`))
        return
      }
      const price = money(tabPrice(cost))
      sayStaff.current(who, tabSays({ zh, unit, ja: d.ja, en }), SHOP.day, Math.floor(Math.random() * 3))
      sayRef.current(tl(lang, `${name}拿了一${unit}${zh}，記在自己帳上（${price}，從今天的薪水扣）`, `${name}が${d.ja}を1${jaUnit}、自分のツケで（${price}、今日の給料から）`, `${name} had one ${en} on their own tab (${price}, out of today's pay)`))
      const s = dayStart.current, took = s ? ledgerNow.current.revenue - s.ledger.revenue : 0
      if (performance.now() - OWNER_AT.hereAt < HERE_MS && treatsThem(Math.random(), { good: !!s && s.goal > 0 && took >= s.goal * 0.7, worn: STAFF_TIRED.has(who) })) later(TREAT_MS, () => treat(who))
    }
    return () => { SELF_DRINK.onTake = null }
  }, [book, dayStart, langRef, later, ledgerNow, nameOf, sayStaff, talk, treat])
  // (in development, `__treat(id)`: his treat, as the card's button has it)
  useEffect(() => { if (import.meta.env.DEV) Object.assign(window, { __treat: treat, __tabOf: (id: string) => PAID.each.get(id) }) }, [treat])
  return treat
}
