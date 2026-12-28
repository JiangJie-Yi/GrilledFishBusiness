// (item 1140: out of App.tsx) the save's shape and keys, and the game kept from a lost 3D view
import type { Rota } from '@/game/staff/shifts'
import type { Ties } from '@/game/staff/romance'
import type { Three } from '@/game/staff/courtship'
import type { Notes } from '@/game/types'
import type { Lot } from '@/game/stock/lots'
import { DISHES } from '@/data/menu'
import type { Entry } from '@/data/recipes'
import { mendSides } from '@/game/kitchen/menuEdit'
import { menuPrice } from '@/game/money/economy'
import type { Clock } from '@/game/world/clock'
import type { Lang } from '@/data/i18n'
import { CANDIDATES, wageMended, withRoles } from '@/game/staff/hiring'
import { savedFrom } from '@/game/system/resume'
import type { SaveWhy } from '@/game/system/savePoint'
import { SHOP } from '@/game/world/shopState'
import { setClock } from '@/ui/kit/clockStore'
import { RESUME_KEY, SAVE_OFF, TAB_RESUME } from '@/ui/kit/saveStore'
import { drawerFrom } from '@/game/money/till'
import { newSafeBox, safeFrom } from '@/game/money/safeBox'
import { TILL_CASH } from '@/shops/grill/bar'

export const SAVE_KEY = 'canteen-save'
/** the game as it was the moment its 3D view was lost, kept for the page brought back (this tab only, read once: ui/kit/saveStore) */
export { RESUME_KEY }
/** the game kept between visits (item 1480: a reload goes on from it; only the player's own start over clears it, orders' startOver); item
 * 1671: written at the save points only, a new game's start and each day's end (ui/kit/saveStore, with every other part of the progress) */
export const GAME_KEY = 'jgs-game-1'
/** (item 1480) set once the game's being started over: nothing more written over the fresh start (item 1671: the save point's own switch) */
export const SAVING = SAVE_OFF
/** where the game gone on with came from: the moment the 3D view was lost, the moment the dev server loaded the page again (item 1789:
 * app/domains/device's, `dev`), or kept between visits (none: a new game); `mended` (item 1975): kept before the eight-hour shifts, its wages gone over */
export const SAVED_FROM: { how: 'lost' | 'dev' | 'kept' | null; mended?: boolean } = { how: null }
export type Saved = { v: number; ledger: { revenue: number; food: number; fuel: number; wage: number; bought: number; setup?: number; offering?: number; till?: number; tillIn?: number; utility?: number; promo?: number
    overtime?: number; night?: number; rent?: number; platform?: number; cardFee?: number; tossed?: number; refunds?: number; gift?: number
    /** (item 1300) the drinks the shop's own had from the fridges, at what they cost (in `food` already); and of them, those since the last
     * day's sheet (game/money/daySummary: those had while the shop was shut go on the next day's) */
    selfUse?: number; selfNight?: number
    /** (item 1952) of what was thrown away, that since the last day's sheet (last night's rice, before the shop opened): on the next day's */
    tossedNight?: number
    /** (item 2025) the salt the hearth's bed was laid with, at what it cost; and of it, that since the last day's sheet: on the next day's */
    salt?: number; saltNight?: number
    /** (item 2032) of what's been bought, what the owner paid at the market himself (in `bought` already) */
    market?: number }
  /** the last of the game's days the rent's been paid for (game/costs' rentDue) */
  rentPaid?: number
  /** each pair of the staff's feeling for each other (game/affinity's pairKey); the business day the staff last had their meal (item 323) */
  pairs?: Record<string, number>; mealDay?: number
  /** (item 1679) the business day of the last staff trip (none: never) */
  tripDay?: number
  /** (item 1684) what's between each pair beyond their bond (game/staff/romance's Tie: days shared, going out, at odds); an older game's had
   * none, and goes on as it did */
  ties?: Ties
  /** (item 1960) three of them in it at once, how far it's come (game/staff/courtship); none, or a game from before it: nothing */
  three?: Three | null
  stock: Record<string, number>; hired: Record<string, Record<string, Rota>>; notes: Notes; owner: string | null; opened: Record<string, boolean>
  fresh?: Record<string, number>
  /** each food's lots, as bought (game/lots) */
  lots?: Record<string, Lot[]>
  /** (kept across a lost 3D view and between visits) the menus put out, the game's clock (the day and the time of day), the language, and the people who'd
   * applied for the jobs (made at random each visit: the staff taken on are some of them) */
  menuBy?: Record<string, Entry[]>
  /** (item 1917) kept since a price is confirmed: its small plates are at the prices they were put to (mendSides) */
  menuMended?: boolean
  /** (item 1975) kept since the wages were gone over and the shifts eight hours: its staff's and its applicants' pay is by the rule of now (hiring's wageMended) */
  payMended?: boolean
  clock?: Clock; lang?: Lang; candidates?: typeof CANDIDATES; rolls?: { day: number; left: number }
  /** (kept across a lost 3D view and between visits) the till's drawer, as it was (an older one's coin rolls let go: item 204, there are none
   * now); (item 1639) what's in the safe upstairs (game/money/safeBox: where the cash is, nothing booked by it; a game kept from before it
   * has none: empty) */
  till?: { drawer: unknown; rolls?: unknown; safe?: unknown }
  /** (item 1480) the auto-run on or not; the customers come in, today and all told; the shop open when it was kept */
  auto?: boolean; served?: { today: number; total: number }; open?: boolean
  /** (item 1480) the business day the day's tip was put off (guide's tipPut) */
  tipPut?: number | null
  /** (item 1978) the capital it was begun with or has been brought up to (game/money/economy's CAPITAL; none: from before it was raised) */
  capital?: number
  /** (item 1671) the save point it was written at: a new game's start or a day's end (none: an older version's, written as it went); and
   * the business days counted (game/world/shopState's SHOP.day: whose shift is on, each one's run of days) */
  why?: SaveWhy; shopDay?: number
  /** (item 1948) the last business night it opened for, the calendar's (SHOP.night): which of the rota's is the next; none in an older version's, told by the clock alone */
  shopNight?: number
  /** (item 1943) the fire, for a tab taken up again (a new day's is lit afresh): what's on the bed (0 .. 1) and how much of it's lit */
  fire?: { bed: number; share: number } }
// The game goes on between visits (item 1480, the owner's 「重新整理記錄就不Reset了」; till then a reload started everything over): what's
// kept (GAME_KEY; item 1671: at the last save point, a new game's start or a day's end) is read back. A page brought back because its 3D
// view was lost reads what was kept the moment it went first (game/resume, read by ui/kit/saveStore as the page loads), fresher. Nothing
// kept: a new game. (Any save left by an older version is cleared.)
export const SAVED: Saved | null = (() => {
  let back: Saved | null = (TAB_RESUME.game as Saved | null) ?? null
  if (back) SAVED_FROM.how = (back as { dev?: unknown }).dev ? 'dev' : 'lost'
  else try {
    back = savedFrom<Saved>(localStorage.getItem(GAME_KEY))
    if (back) SAVED_FROM.how = 'kept'
  } catch {
    // storage blocked
  }
  try {
    for (const k of [SAVE_KEY, 'canteen-theme', 'canteen-lang', 'canteen-pos-guests', 'canteen-pos-ledger', 'canteen-pos-chat',
      'canteen-pos-office', 'canteen-pos-notebook']) localStorage.removeItem(k)
  } catch {
    // storage blocked
  }
  // (a new game (nothing kept, nothing brought back): the last game's days gone from the books)
  // (and its reviews: a new shop starts with none, nought stars (the owner's, 2026-11-10: the last game's were still there))
  if (!back) try { localStorage.removeItem('jgs-days-1'); localStorage.removeItem('jgs-reputation-1') } catch { /* (storage blocked) */ }
  // (the same applicants as before, so the staff taken on are still among them; item 1549: a game kept from before the manager's job was made, his
  // applicants come in with them, the rest as they were)
  if (back?.candidates) for (const [shop, ws] of Object.entries(back.candidates)) CANDIDATES[shop] = withRoles(shop, ws, 'm1549')
  // (item 1975: and what each of them's paid an hour by the rule of now, once: a raise of theirs stays on top, and nobody's under the going rate for it and unhappy. The nights they're down for stay
  // as they are: the auto-run makes the week out in eight hour shifts by itself, by hand it's a click on the rota's page, said as the game goes on (device's line))
  if (back?.candidates && !back.payMended) {
    for (const ws of Object.values(CANDIDATES)) for (const w of ws) w.wage = wageMended(w)
    SAVED_FROM.mended = true
  }
  // (item 1917: small plates taken down to next to nothing as a main's price was typed, back to their usual one)
  if (back?.menuBy && !back.menuMended) for (const d of DISHES) if (back.menuBy[d.id]) back.menuBy[d.id] = mendSides(back.menuBy[d.id], (e) => menuPrice(d, e.parts[0]))
  // (and the clock as it was: the same day, the same time of day)
  if (back?.clock && typeof back.clock.day === 'number' && typeof back.clock.minute === 'number') setClock(back.clock)
  // (item 1671: and the business days counted, so the same shift comes in and each one's run of days goes on; an older save has none: from
  // nought, as before)
  if (typeof back?.shopDay === 'number' && Number.isFinite(back.shopDay) && back.shopDay >= 0) SHOP.day = Math.floor(back.shopDay)
  if (typeof back?.shopNight === 'number' && Number.isFinite(back.shopNight)) SHOP.night = Math.floor(back.shopNight)
  // (and the till's drawer and coin rolls as they were (item 195): they were back to the day's float, the money in them not taken out yet
  // lost, and the float and the rolls there to be taken again)
  const drawer = drawerFrom(back?.till?.drawer)
  if (drawer) TILL_CASH.drawer = drawer
  // (item 1639: and what's in the safe upstairs, his bag empty)
  const safe = safeFrom(back?.till?.safe)
  if (safe !== null) TILL_CASH.box = newSafeBox(safe)
  return back
})()
