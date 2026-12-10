// (item 1140: out of App.tsx) the device: a lost 3D view, reduced motion, the phone, the admin's snapshot, the language toggle
import { useState, useEffect, useRef } from 'react'
import { usePrefersReducedMotion, usePhone } from '@/app/hooks'
import { fetchPanels } from '@/app/lazyPanels'
import { type AdminSnap, startAdminLink } from '@/ui/admin/link'
import { DISHES } from '@/data/menu'
import { getClock, setClock } from '@/ui/kit/clockStore'
import { CAPITAL } from '@/game/money/economy'
import { nameIn, tl, type Lang } from '@/data/i18n'
import { CANDIDATES } from '@/game/staff/hiring'
import { HOUSE_STAFF, personName } from '@/data/people'
import { traysAt } from '@/game/service/tableware'
import { SERVICE, KAKUBAT, LATE_GRIPE, TILL_CASH } from '@/shops/grill/bar'
import type { Role } from '@/data/staff'
import { SPEAKERS, CREW_ROLES } from '@/game/world/shopState'
import { setVoices } from '@/game/world/speechPace'
import { LINES } from '@/data/lines'
import { type Saved, SAVED } from '@/app/saved'
import { setEditLang } from '@/shops/grill/edit'
import type { ChatCore } from '@/app/core/chat'
import type { KitchenCore } from '@/app/core/kitchen'
import type { ShopCore } from '@/app/core/shop'
import type { PanelsPart } from './panels'
import type { OwnerTillPart } from './ownerTill'
import type { MoneyCore } from '@/app/core/money'
import type { DayLogPart } from './dayLog'
import type { GuestsPart } from './guests'
import type { TastingPart } from './tasting'
import type { StaffPart } from './staff'

export function useDevice(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, tastingPart: TastingPart, panelsPart: PanelsPart, dayLogPart: DayLogPart, staffPart: StaffPart, guestsPart: GuestsPart, ownerTillPart: OwnerTillPart) {
  const { chat, lang, langRef, phoneRef, say, setLang, talk } = chatCore
  const { cash, ledger, menuBy } = moneyCore
  const { ai, hired, hiredOf, shopRating, shopReviews, shopVisits, staffOf } = shopCore
  const { active, fresh, lots, ordersBy, stock } = kitchenCore
  const { notes } = tastingPart
  const { setSpeed, speed } = panelsPart
  const { dayLog } = dayLogPart
  const { rolls } = staffPart
  const { guestsRef } = guestsPart
  const { opened, owner } = ownerTillPart
  // the browser dropped the WebGL context (a phone out of GPU memory)
  const [glLost, setGlLost] = useState(false)
  const reducedMotion = usePrefersReducedMotion()
  const phone = usePhone()
  phoneRef.current = phone
  // (the panels left out of the page's first chunk fetched now, long before they're opened: not on a phone, which shows none (item 800))
  useEffect(() => { if (!phone) fetchPanels() }, [phone])
  // (the back office (item 184, admin.html, ui/admin/link): what's going on in this game, told once a second while one's open in another tab of
  // this browser, nothing when there's none; the few things it asks (the game's speed, its clock) done)
  const adminSnap = useRef<() => AdminSnap>(() => { throw new Error('not yet') })
  adminSnap.current = () => {
    const dish = DISHES[active], c = getClock(), working = new Set(staffOf(dish.id).map((w) => w.id))
    return {
      at: Date.now(), lang, clock: { day: c.day, minute: c.minute }, speed, open: ai, owner: owner ?? '', cash, capital: CAPITAL,
      names: Object.fromEntries(dish.items.map((x) => [x.id, nameIn(lang, x)])), ledger: { ...ledger }, rating: shopRating, visits: shopVisits.length,
      reviews: shopReviews.slice(-40).reverse(), days: dayLog.slice(-30),
      guests: (guestsRef.current[dish.id] ?? []).map((g) => ({ id: g.id, state: g.state, seat: g.seat, items: g.items, rating: g.rating })),
      orders: Object.entries(ordersBy.open[dish.id] ?? {}).filter(([, n]) => n > 0).map(([id, n]) => {
        const item = dish.items.find((x) => x.id === id)
        return { id, name: item ? nameIn(lang, item) : id, n }
      }),
      staff: (CANDIDATES[dish.id] ?? []).filter((w) => hired[dish.id]?.[w.id]).map((w) => ({ id: w.id, role: w.role, name: personName(w, lang), on: working.has(w.id) })),
      log: chat.slice(-80),
      ware: { ...traysAt(SERVICE.servers), kakubat: KAKUBAT.out ? KAKUBAT.n : null },
    }
  }
  useEffect(() => startAdminLink(() => adminSnap.current(), (cmd) => {
    if (cmd.kind === 'speed') setSpeed(cmd.x > 1 ? 2 : 1)
    else if (cmd.kind === 'clock') setClock({ day: cmd.day, minute: Math.max(0, Math.min(1439, Math.round(cmd.minute))) })
  }), [setSpeed])
  // (each speaker's tag over their bubbles: the role and the name, in the game's language; the till's whoever's at it, the owner if nobody.
  // Every one of the hired named, not only today's shift (item 1164: one living upstairs on their day off sat there as 外場 alone, no name),
  // with their job and their way of speaking; the till's from today's)
  {
    const crew = staffOf(DISHES[active].id), all = hiredOf(DISHES[active].id)
    const roleName: Record<Role, [string, string, string]> = { chef: ['二廚', '二番手', 'Second cook'], sous: ['三廚', '追い回し', 'Third cook'], server: ['外場', 'ホール', 'Server'],
      cashier: ['收銀', 'レジ', 'Cashier'], stock: ['倉儲', '仕入れ', 'Stock'] }
    const tag = (r: Role, name: string) => `${roleName[r]?.[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0] ?? ''} ${name}`.trim()
    // (none taken off it: one let go says goodbye and walks out by their name still (item 1393))
    const bossRole = lang === 'ja' ? '店主' : lang === 'en' ? 'Owner' : '老闆'
    // (the owner's own name after it, unless they've kept the default (老闆 老闆))
    const boss = owner && owner !== '老闆' ? `${bossRole} ${owner}` : bossRole
    SPEAKERS.set('owner', boss)
    for (const w of all) SPEAKERS.set(w.id, tag(w.role, personName(w, lang)))
    // (the shop's own second cook and server, there when none's hired of them, by their names as well (item 1245: the cook upstairs was 二廚
    // alone, his words over his head and in the log with no name))
    for (const [id, w] of HOUSE_STAFF) SPEAKERS.set(id, tag(w.role, personName(w, lang)))
    // (and each one's job, for who says what (crewTalk, item 372))
    CREW_ROLES.clear()
    for (const w of all) CREW_ROLES.set(w.id, w.role)
    for (const [id, w] of HOUSE_STAFF) CREW_ROLES.set(id, w.role)
    const cashier = crew.find((w) => w.role === 'cashier')
    SPEAKERS.set('role:cashier', cashier ? tag('cashier', personName(cashier, lang)) : boss)
    // (and each one's way of speaking, by their years and what they're like (item 1099), the till's whoever's at it: today's shift first, so
    // the till's voice is today's cashier's, not the other shift's)
    setVoices([...crew, ...all.filter((w) => !crew.includes(w))])
  }
  // (what a customer says at the till with no receipt to be had)
  useEffect(() => {
    const add = LATE_GRIPE.add
    LATE_GRIPE.add = (id, g) => { add(id, g); if (g === 'receipt') talk('guest', LINES[lang].noReceipt(id), id) }
    return () => { LATE_GRIPE.add = add }
  }, [talk, lang])
  langRef.current = lang
  // (what's kept if the 3D view is lost: read from here the moment it happens)
  const resumeRef = useRef<() => Omit<Saved, 'v'>>(() => ({ ledger, stock, hired, notes, owner, opened, fresh, lots }))
  resumeRef.current = () => ({ ledger, stock, hired, notes, owner, opened, fresh, lots, menuBy, clock: getClock(), lang, candidates: CANDIDATES, rolls,
    till: { drawer: TILL_CASH.drawer } })
  const lostTimer = useRef(0)
  // (brought back after it was lost: said so, once)
  useEffect(() => {
    if (!SAVED) return
    const t = window.setTimeout(() => say(tl(SAVED?.lang ?? 'zh', '3D 畫面中斷後重新載入了，接著剛才的進度', '3D 画面が途切れたので読み込み直しました。続きからです',
      'The 3D view was reloaded after it dropped out: carrying on where you were')), 1500)
    // (its timer let go with the page: left running, it spoke twice where the effect's run twice (development))
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // (the edit mode's panel speaks the game's language)
  useEffect(() => setEditLang(lang), [lang])
  // (the page's language, for the styles that set English across where Chinese and Japanese stand upright)
  useEffect(() => { document.documentElement.lang = lang === 'ja' ? 'ja' : lang === 'en' ? 'en' : 'zh-Hant' }, [lang])
  const toggleLang = () =>
    setLang((l) => {
      const next: Lang = l === 'zh' ? 'ja' : l === 'ja' ? 'en' : 'zh'
      try {
        void next
      } catch {
        // not remembered; the switch still works for this visit
      }
      return next
    })
  return { glLost, lostTimer, phone, reducedMotion, resumeRef, setGlLost, toggleLang }
}
export type DevicePart = ReturnType<typeof useDevice>
