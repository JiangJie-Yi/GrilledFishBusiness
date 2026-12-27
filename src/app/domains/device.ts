// (item 1140: out of App.tsx) the device: a lost 3D view, reduced motion, the phone, the admin's snapshot, the language toggle
import { ownerName } from '@/data/owner'
import { useState, useEffect, useRef } from 'react'
import { usePrefersReducedMotion, useShopView } from '@/app/hooks'
import { fetchPanels } from '@/app/lazyPanels'
import { type AdminSnap, startAdminLink } from '@/ui/admin/link'
import { DISHES } from '@/data/menu'
import { getClock, setClock } from '@/ui/kit/clockStore'
import { CAPITAL, capitalAdded } from '@/game/money/economy'
import { money } from '@/data/currency'
import { nameIn, tl, type Lang } from '@/data/i18n'
import { CANDIDATES } from '@/game/staff/hiring'
import { HOUSE_STAFF, personName } from '@/data/people'
import { traysAt } from '@/game/service/tableware'
import { SERVICE, KAKUBAT, LATE_GRIPE, TILL_CASH } from '@/shops/grill/bar'
import { KINDLED } from '@/shops/grill/kitchen/kindled'
import type { Role } from '@/data/staff'
import { SPEAKERS, CREW_ROLES, SHOP } from '@/game/world/shopState'
import { PART_FOLK, partKind } from '@/game/staff/partWords'
import { setCharms } from '@/game/staff/charm'
import { setNatures } from '@/game/staff/nature'
import { setVoices } from '@/game/world/speechPace'
import { LINES } from '@/data/lines'
import { type Saved, SAVED, SAVED_FROM, GAME_KEY, RESUME_KEY } from '@/app/saved'
import { DAYS_KEY, VISITS_KEY, METER_KEY, BOSS_FATIGUE_KEY, LANG_KEY } from '@/app/keys'
import { keptForResume, keptForSave } from '@/game/system/resume'
import { keepsInSave, partsNow, savedAs } from '@/game/system/savePoint'
import { saveProgress } from '@/ui/kit/saveStore'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { hhmm } from '@/game/world/clock'
import { RELOAD } from '@/scene/kit/devReload'
import { businessDay, forceSky, forcedSky, weatherOf } from '@/game/world/weather'
import { setEditLang } from '@/shops/grill/edit'
import { noticeMs, type ChatCore } from '@/app/core/chat'
import type { KitchenCore } from '@/app/core/kitchen'
import type { ShopCore } from '@/app/core/shop'
import type { PanelsPart } from './panels'
import type { OwnerTillPart } from './ownerTill'
import type { MoneyCore } from '@/app/core/money'
import type { DayLogPart } from './dayLog'
import type { GuestsPart } from './guests'
import type { StaffPart } from './staff'
import type { GuidePart } from './guide'

export function useDevice(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, kitchenCore: KitchenCore, panelsPart: PanelsPart, dayLogPart: DayLogPart, staffPart: StaffPart, guestsPart: GuestsPart, ownerTillPart: OwnerTillPart, guidePart: GuidePart) {
  const { chat, lang, langRef, phoneRef, say, setLang, talk } = chatCore
  const { cash, days, ledger, menuBy } = moneyCore
  const { ai, auto, hired, hiredOf, shopRating, shopReviews, shopVisits, staffOf, visitsNow } = shopCore
  const { active, ordersBy } = kitchenCore
  const { editOn, setSpeed, speed } = panelsPart
  const { dayLog, dayLogNow, daySum } = dayLogPart
  const { rolls } = staffPart
  const { guestsRef, meterRef } = guestsPart
  const { owner, saveRef } = ownerTillPart
  const { tipPut } = guidePart
  // the browser dropped the WebGL context (a phone out of GPU memory)
  const [glLost, setGlLost] = useState(false)
  // (item 1845) the error the 3D view broke on, as its card has it (ui/screens/Crash): for the loading veil, which lies over the card
  const [glBroke, setGlBroke] = useState<Error | null>(null)
  const reducedMotion = usePrefersReducedMotion()
  const shown = useShopView(speed, editOn, !!daySum), phone = shown === 'card', covered = shown === 'covered'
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
      sky: { today: weatherOf(businessDay(c.day, c.minute)).sky, forced: forcedSky() },
    }
  }
  useEffect(() => startAdminLink(() => adminSnap.current(), (cmd) => {
    if (cmd.kind === 'speed') setSpeed(cmd.x > 1 ? 2 : 1)
    else if (cmd.kind === 'clock') setClock({ day: cmd.day, minute: Math.max(0, Math.min(1439, Math.round(cmd.minute))) })
    else if (cmd.kind === 'sky') forceSky(cmd.sky)
  }), [setSpeed])
  // (each speaker's tag over their bubbles: the role and the name, in the game's language; the till's whoever's at it, the owner if nobody.
  // Every one of the hired named, not only today's shift (item 1164: one living upstairs on their day off sat there as 外場 alone, no name),
  // with their job and their way of speaking; the till's from today's)
  {
    const crew = staffOf(DISHES[active].id), all = hiredOf(DISHES[active].id)
    const roleName: Record<Role, [string, string, string]> = { chef: ['二廚', '二番手', 'Second cook'], sous: ['三廚', '追い回し', 'Third cook'], server: ['外場', 'ホール', 'Server'],
      cashier: ['收銀', 'レジ', 'Cashier'], stock: ['倉儲', '仕入れ', 'Stock'], manager: ['掌櫃', '番頭', 'Manager'], part: ['工讀生', 'アルバイト', 'Part-timer'] }
    const tag = (r: Role, name: string) => `${roleName[r]?.[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0] ?? ''} ${name}`.trim()
    // (none taken off it: one let go says goodbye and walks out by their name still (item 1393))
    const bossRole = lang === 'ja' ? '店主' : lang === 'en' ? 'Owner' : '老闆'
    // (and their name after it, as the staff's: 老闆 聞野 (item 1919))
    const boss = `${bossRole} ${ownerName(owner, lang)}`
    SPEAKERS.set('owner', boss)
    for (const w of all) SPEAKERS.set(w.id, tag(w.role, personName(w, lang)))
    // (the shop's own second cook and server, there when none's hired of them, by their names as well (item 1245: the cook upstairs was 二廚
    // alone, his words over his head and in the log with no name))
    for (const [id, w] of HOUSE_STAFF) SPEAKERS.set(id, tag(w.role, personName(w, lang)))
    // (and each one's job, for who says what (crewTalk, item 372))
    CREW_ROLES.clear()
    for (const w of all) CREW_ROLES.set(w.id, w.role)
    // (item 2029: and of the part-timers, what each is the rest of the day, and whether they've a room upstairs)
    PART_FOLK.clear()
    for (const w of all) if (w.role === 'part') PART_FOLK.set(w.id, { kind: partKind(w.note), upstairs: !!hired[DISHES[active].id]?.[w.id]?.lives })
    for (const [id, w] of HOUSE_STAFF) CREW_ROLES.set(id, w.role)
    // (item 1549: the manager's, with no cashier on: he's in the chair then)
    const cashier = crew.find((w) => w.role === 'cashier') ?? crew.find((w) => w.role === 'manager')
    SPEAKERS.set('role:cashier', cashier ? tag(cashier.role, personName(cashier, lang)) : boss)
    // (and each one's way of speaking, by their years and what they're like (item 1099), the till's whoever's at it: today's shift first, so
    // the till's voice is today's cashier's, not the other shift's)
    setVoices([...crew, ...all.filter((w) => !crew.includes(w))])
    // (and what each is like, for their face, what they feel and what they say: item 1969)
    setNatures(all)
    setCharms(all)
  }
  // (what a customer says at the till with no receipt to be had)
  useEffect(() => {
    const add = LATE_GRIPE.add
    LATE_GRIPE.add = (id, g) => { add(id, g); if (g === 'receipt') talk('guest', LINES[lang].noReceipt(id), id) }
    return () => { LATE_GRIPE.add = add }
  }, [talk, lang])
  langRef.current = lang
  // (the game as it is now, kept between visits (item 1480; item 1671: at the save points) and the moment the 3D view is lost: ownerTill's (the
  // books, the stock, the staff and their feelings for each other, the rent paid) with the menus, the clock, the language, the applicants, the
  // till's drawer, the auto-run, the customers counted, the shop open or not, the day the day's tip was put off (not asked again that day for a
  // reload), and the business days counted (item 1671: whose shift is on))
  const resumeRef = useRef<() => Omit<Saved, 'v'>>(() => saveRef.current)
  resumeRef.current = () => ({ ...saveRef.current, menuBy, menuMended: true, payMended: true, clock: getClock(), lang, candidates: CANDIDATES, rolls, till: { drawer: TILL_CASH.drawer, safe: TILL_CASH.box.safe + TILL_CASH.box.bag },
    auto, served: days, open: ai, tipPut, shopDay: SHOP.day, shopNight: SHOP.night, capital: CAPITAL, fire: { bed: KINDLED.bed, share: KINDLED.share } })
  // (item 1671, the owner's 「遊戲進度的依照會一照前一天的結束來做存儲，也就是實際打烊盈餘結算後會做存儲」: the progress written at the save points
  // only (game/system/savePoint, ui/kit/saveStore): the game's own with the parts held here, the day sheets, the reviews, the meter, the
  // owner's tiredness (the drinks, the tissues, the sake tasted, the candle are their own modules'); all of them together, never as it goes
  // (item 1480 wrote the game every 4 s and as the page was hidden or left: a reload mid-day now goes back to the last day's end)
  useEffect(() => {
    const offs = [
      keepsInSave(GAME_KEY, (why) => keptForSave({ ...resumeRef.current(), why }, Date.now())),
      keepsInSave(DAYS_KEY, () => JSON.stringify(dayLogNow.current)),
      keepsInSave(VISITS_KEY, () => JSON.stringify(visitsNow.current)),
      keepsInSave(METER_KEY, () => JSON.stringify(meterRef.current)),
      keepsInSave(BOSS_FATIGUE_KEY, () => BOSS_BODY.fatigue.toFixed(2)),
    ]
    return () => { for (const off of offs) off() }
  }, [dayLogNow, visitsNow, meterRef])
  // (a new game: its start written once, so a reload before its first day's end is this same start (the same applicants, the same clock), not
  // another new game drawn at random)
  useEffect(() => {
    if (!SAVED) saveProgress('start')
  }, [])
  // (a day's end: its closing sheet just booked (autoPilot's, daySum set with the books, the staff's day, the day sheet in the same redraw),
  // the whole game written with it, the tag under the sign turning a moment)
  useEffect(() => {
    if (daySum) saveProgress('close')
  }, [daySum])
  // (item 1789: in development, the page loaded again by the dev server (a merge's burst of files, a hot update run on up through its importers,
  // a model changed under it, the server restarted) goes on from this moment, as a lost 3D view's does (AppCanvas), this tab's only and marked
  // as the code's (`dev`): what's kept is here, when is scene/kit/devReload's. It went back to the last day's end as the player's own reload
  // does (item 1671), and a merge while the game was open undid the night being played)
  useEffect(() => {
    if (!import.meta.hot) return
    const take = () => {
      const text = keptForResume({ ...resumeRef.current(), parts: partsNow('close', GAME_KEY), dev: true }, Date.now())
      return () => { try { sessionStorage.setItem(RESUME_KEY, text) } catch { /* (not kept) */ } }
    }
    RELOAD.take = take
    return () => { if (RELOAD.take === take) RELOAD.take = null }
  }, [])
  const lostTimer = useRef(0)
  // (brought back after it was lost, or a visit going on from the last (item 1480): said so, once; the last with the day and the time. Said
  // once the loading veil's gone, a moment on (said 1.5 s in, under the veil, it had gone again before it could be read), and the card at the
  // foot of the screen put away (the day's tip, the guide: drawn over the stage, the line was under it); not past two minutes)
  useEffect(() => {
    if (!SAVED) return
    // (the shop was open, and isn't now: the day's opening isn't done over by itself (its books for the closing sheet, the staff's day, the rent
    // are the opening's), so it's said how to open it again; the auto-run opens it itself; item 1671: only an older version's save, written as
    // it went, was ever kept with the shop open)
    const shut = (l: Lang) => (SAVED?.open && !SAVED?.auto ? tl(l, '。店先關著，按右上的燈籠鈕再開門', '。店は閉めてあります：右上の提灯ボタンで開店', '. The shop\'s shut for now: press the lantern button top right to open') : '')
    // (item 1975: a game from before the eight-hour shifts, run by hand: its rota still has them in all night. By itself, once the rest's been read)
    const eight = (l: Lang) => (SAVED_FROM.mended && !SAVED?.auto && Object.values(SAVED?.hired ?? {}).some((x) => Object.keys(x).length)
      ? tl(l, '店員改成一天 8 小時的班：班表頁按「照人潮排七天」就重新排好', '勤務は 1 日 8 時間の番になりました：シフト表の「客足で 7 日分組む」で組み直せます', 'The staff work eight-hour shifts now: “Plan the week” on the rota makes it out anew') : '')
    // (item 1978: a game begun on less than the capital is now: the difference put into it, said with the rest till it's next kept)
    const more = capitalAdded(SAVED.capital)
    const raised = (l: Lang) => (more ? tl(l, `。創業金提高到 ${money(CAPITAL)}，已補進 ${money(more)}`, `。創業資金が ${money(CAPITAL)} に増え、${money(more)} が入りました`, `. The starting capital is ${money(CAPITAL)} now: ${money(more)} has been put in`) : '')
    // (the day and the time as it's said, the clock's at the top right: the tip card may have been up a while; item 1671: a save point's, the
    // day and the time it was written at, and which: the last day's end, or the new game's start; in the language as it is now, a setting)
    const line = () => {
      const l = langRef.current, as = savedAs(SAVED)
      const c = as === 'close' || as === 'start' ? SAVED?.clock ?? getClock() : getClock(), day = String(c.day), time = hhmm(c.minute)
      return SAVED_FROM.how === 'dev'
        ? tl(l, '程式更新了，頁面重新載入，接著剛才的進度', 'プログラムが更新されたので読み込み直しました。続きからです', 'The game\'s code was updated and the page reloaded: carrying on where you were') + shut(l)
        : SAVED_FROM.how === 'lost'
        ? tl(l, '3D 畫面中斷後重新載入了，接著剛才的進度', '3D 画面が途切れたので読み込み直しました。続きからです', 'The 3D view was reloaded after it dropped out: carrying on where you were') + shut(l)
        : as === 'close' ? tl(l, `從上次打烊結算後的存檔接著玩：第 ${day} 天 ${time}`, `前回の閉店の締めのあとのセーブから：${day} 日目 ${time}`, `Carrying on from the save after the last closing: day ${day}, ${time}`)
        : as === 'start' ? tl(l, `從開張時的存檔接著玩：第 ${day} 天 ${time}`, `開業した時のセーブから：${day} 日目 ${time}`, `Carrying on from the save at the shop's opening: day ${day}, ${time}`)
        : tl(l, `接著上次的進度：第 ${day} 天 ${time}`, `前回の続きから：${day} 日目 ${time}`, `Carrying on from last time: day ${day}, ${time}`) + shut(l)
    }
    let t = 0
    const tell = () => {
      const l = langRef.current, first = line() + raised(l)
      say(first)
      if (eight(l)) t = window.setTimeout(() => say(eight(langRef.current)), noticeMs(first) + 500)
    }
    const until = performance.now() + 120_000
    const check = () => {
      if (performance.now() > until) return
      t = document.querySelector('.loading-screen, .guide-card') ? window.setTimeout(check, 300) : window.setTimeout(tell, 600)
    }
    t = window.setTimeout(check, 1500)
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
      // (item 1671: a setting, kept the moment it's changed: the game itself is kept at its save points only, and the language with it would go
      // back to the last day's end on a reload)
      try {
        localStorage.setItem(LANG_KEY, next)
      } catch {
        // not remembered; the switch still works for this visit
      }
      return next
    })
  return { covered, glBroke, glLost, lostTimer, phone, reducedMotion, resumeRef, setGlBroke, setGlLost, toggleLang }
}
export type DevicePart = ReturnType<typeof useDevice>
