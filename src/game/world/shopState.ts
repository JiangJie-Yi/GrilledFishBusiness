import { paceBoost, paceOf, SLACK_AFTER, TIRED_AT, type Role, type SkillId } from '@/data/staff'
import type { ActMood } from '@/data/moodActs'
import { keep } from '@/game/system/hotKeep'
import { urgePace } from '@/game/staff/urge'
import { dozePace } from '@/game/staff/doze'
import { feltBy, natureBy } from '@/game/staff/nature'
import { nerveBy, strainPace } from '@/game/staff/nerve'
import { hastePace, rushPace } from '@/game/staff/rushPace'
import { nudgePace } from '@/game/staff/dozeNudge'
import { mealPace } from '@/game/staff/mealBeats'
import { SCOLD_NOW, stungPace } from '@/game/staff/scold'
import { musicBuffs } from '@/game/world/music'
import { blessBuffs, type BlessSpan } from '@/game/play/blessing'
import type { Paid } from '@/game/world/hours'

/**
 * Where the shop is in closing (App writes it, the scenes read it): `closing` once the owner has shut up for the day, so no
 * new customer comes in while those still here finish; `leaving` once the last has gone, the staff walking out (home by the front door,
 * or upstairs by the staff door: game/commute). `openedAt` when it last opened (performance.now()), the staff walking in for a while
 * after; `day` how many times it's opened (each one's moment to set off is their own each day); `walking` who's still on their way out
 * (the shop's shut once nobody is).
 */
/** `inRoom`: the customers still in the room (at their stools, paying, at the toilet, walking out: GuestBar3D counts them): the shop shuts
 * only once it's 0 (the owner's: they used to vanish all at once as it did, the ones paying and walking out with them) */
/** (`toFetch`, item 1403: the takeaways ordered whose customer or rider's still to come for them, GuestBar3D's count: the shop shuts only once they've been) */
/** `counted`: today's opening counted in `day` (between its opening and shutting): the shift on duty is `day`'s then, else the next one's
 * (dutyDay) */
/** (`hurry`: half an hour past closing time and customers still in (App's closing deadlines): those with nothing before them pay for what
 * they've had and go, those eating eat up quickly) */
/** (`late`, item 1837: how many of the game's minutes past closing it is (App's), -1 while it isn't closing; `owed`: how many takeaways are taken and not in
 * their customer's hands yet (Roasting's count); `callers`: how many of those in the room are here for one (GuestBar3D's count, out of `inRoom`); `few`: only
 * those left to see to, past closing: the few it takes kept on for them (game/guests/lastOrders), the rest off home, till the shop's shut) */
/** (`open`: the shop's open (App's `ai`), for what isn't told it otherwise: the sake stand's pouring (item 363)) */
/** (`sipAt`, item 1300: when one of the staff was last seen at a drink of their own before going home (performance.now(); GuestBar3D marks
 * it every frame they are): the night's shutting waits for them, its cut-offs counted from when they're done (App's autoPilot)) */
/** (`drawnAt`, item 1842: when the shop was last drawn, or run on put away (item 1872) (performance.now(), GuestBar3D's every frame): put away, nobody in it gets anywhere, and the night's shut by
 * the clock instead (game/service/closing's seenNow)) */
/** those of the staff living upstairs (game/lodging, item 361: each one's own matter, not their job's): App keeps it to the rotas' `lives` */
export const LODGERS = keep(import.meta.hot, 'LODGERS', new Set<string>())
/** (item 696, game/companion) the owner's companion, if he has one (App keeps it from the rotas): downstairs with him while the shop's shut by
 * day, up the stair with him at night */
export const COMPANION = keep(import.meta.hot, 'COMPANION', { id: null as string | null, down: false })
export const SHOP = keep(import.meta.hot, 'SHOP', { closing: false, leaving: false, openedAt: -1e9, day: 0, night: -1, walking: new Set<string>(), inRoom: 0, toFetch: 0, counted: false, hurry: false, open: false, sipAt: -1e9, drawnAt: -1e9, late: -1, owed: 0, callers: 0, few: false })
/** the business day by the count of those opened: the one open (once counted), or the one coming; the same number either side of the opening. (Item 1948: whose shift it is goes by the
 * calendar's, app/core/rotaDay: this count's behind it by every night gone by with the shop shut) */
export const dutyDay = (open: boolean) => (open && SHOP.counted ? SHOP.day : SHOP.day + 1)
/** (item 1468, the owner's 「記得要當天上班才會支薪」) each one's pay on the business day `day` (SHOP.day's) so far, as App pays it (game/hours'
 * tallyPay): the closing sheet's who was in and for how long */
export const PAID = keep(import.meta.hot, 'PAID', { day: -1, each: new Map<string, Paid>() })
/** (item 1975) how many hours one of them's worked on the business day so far, as they're paid for them: the getting ready with it, their break and the night after they've gone home not */
export const workedToday = (id: string) => (PAID.day === SHOP.day ? (PAID.each.get(id)?.min ?? 0) / 60 : 0)
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __shop?: typeof SHOP }).__shop = SHOP
/**
 * Who of the staff is clocked in (item 336): each one from when they're in at their place as the shop opens (the game's minutes from day 0;
 * their walk in done, commuteWalk, or there at once when there's no walk: Roasting's crew, GuestBar3D's servers and stock keeper), till
 * they're out of the door or up the stair at its shutting (`out`). App pays each by it (game/hours' crewPay) and begins it afresh as the
 * shop opens
 */
export const ON_DUTY = keep(import.meta.hot, 'ON_DUTY', { in: new Map<string, number>(), out: new Set<string>(), coming: new Set<string>() })
/** (item 1999) till when the stock keeper's at it tonight (the night's minutes, on past 24:00; null: none's down for it): the evening's last van goes by it (game/stock/usePace), told by app/domains/shopSim */
export const STOCK_TILL = keep(import.meta.hot, 'STOCK_TILL', { at: null as number | null })
/** in at their place (the first time since the opening counts) */
export const clockIn = (id: string, at: number) => { if (!ON_DUTY.in.has(id)) ON_DUTY.in.set(id, at); ON_DUTY.coming.delete(id) }
/** gone home */
export const clockOut = (id: string) => { ON_DUTY.out.add(id); ON_DUTY.coming.delete(id) }
/** (item 1842) gone home for the night, and the shop not in its leaving any more: not drawn at their place. As the night's over SHOP.leaving's let go of at once, and the redraw
 * that takes the crew off comes a quarter of a second after: meanwhile every one of them was stood back at their work, the servers and the stock keeper out by the
 * door, and gone again as the day's sheet came up */
export const goneHome = (id: string) => !SHOP.leaving && ON_DUTY.out.has(id)
/** (item 1026, the Tester window's 878) on their way in to work (their walk in begun, commuteWalk's makeTrip): as good as on duty for what
 * the pointer says over them (StaffFigure's staffHint), not 「下班了」 for the moment between the door and their place */
export const comingIn = (id: string) => { if (!ON_DUTY.in.has(id)) ON_DUTY.coming.add(id) }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __onDuty: ON_DUTY })
/**
 * (item 1117, the owner's 「有一些Bug，再還未營業前員工就應該得陸續先進店裡來忙一些前置作業。」: they all walked in in the first seconds after the
 * shop opened, none before) the staff coming in before the shop opens: for which business day (dutyDay's), when each comes in (the game's
 * minutes from day 0, App from game/staff/commute's arrivalsOf), and who's come (their walk in begun, or there: not walked in again as it
 * opens). App sets it as the getting ready begins and keeps who's on duty from then (ON_DUTY begun afresh then, not again at the opening)
 */
export const PREP_CREW = keep(import.meta.hot, 'PREP_CREW', { day: -1, at: new Map<string, number>(), came: new Set<string>() })
/** (item 1393, the owner's 「原本一樓的兩位員工會突然消失在從門口走進」) those put on the day's list since its getting ready began, or with the
 * shop open (hired, or the rota changed), and when each comes in (the game's minutes from day 0; game/staff/handover's comingLater, App's):
 * with no time of their own they were unseen till the shop opened, and stood at their place at once if it was open */
export const LATE_IN = keep(import.meta.hot, 'LATE_IN', new Map<string, number>())
/** (item 1645, game/staff/nightOff) the business day the owner called off, the shop unable to open: those in for it sent home, none in again */
export const NIGHT_OFF = keep(import.meta.hot, 'NIGHT_OFF', { day: -1 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __prepCrew: PREP_CREW, __lateIn: LATE_IN })
/** (item 1117) how long past their time someone's taken to have come in while the time was skipped over (the next working day's button):
 * there at their place, not walking in all together from the door */
export const ARRIVE_LATE = 2
/** (item 1393) the same for one of LATE_IN: only as the time's skipped over, not for the minutes a second of the game sped up goes by */
export const LATE_SKIPPED = 30
/** (item 1393) the one way between the door and the staff's places (no room on it for two to pass: the gate by the till, the aisle past the cats'
 * stand), when (performance.now()) anyone of them last went a step along it coming in, and going out or ready to (commuteWalk's tripStep); and when
 * the last of LATE_IN set off in. Those going out go first, once those on it are in; those coming in wait outside till they're out */
export const ON_WAY = keep(import.meta.hot, 'ON_WAY', { in: -1e9, out: -1e9, late: -1e9, door: -1e9 })
/** whether one of them's at the front door just now (`door`, when one last was): coming in through it or a few steps in from it, or on their way out
 * up to it or through it. A customer not in sight yet isn't shown on the street till they're by: shown there, a few steps from it, they walked
 * into them in the doorway */
export const staffAtDoor = () => performance.now() - ON_WAY.door < 400
/** how long (ms) after the last one's out the next comes in; how long one on their way out counts with no frame drawn (a slow one); how far apart
 * two of LATE_IN come in at the least, however fast the clock goes */
const WAY_CLEAR_MS = 600, WAY_SLOW_MS = 4000, LATE_APART_MS = 1000
/** whether anyone's on their way out, or ready to go */
export const wayTaken = () => {
  const ago = performance.now() - ON_WAY.out
  return ago < WAY_CLEAR_MS || (SHOP.walking.size > 0 && ago < WAY_SLOW_MS)
}
/**
 * (item 1117) what one of the staff's walk in to work is to do now (`now`: the game's minutes from day 0), for whoever walks them (Roasting's
 * crew, GuestBar3D's servers and stock keeper): 'walk' in from the door (or down the stair) now; 'there' at their place at once; 'wait': not
 * yet, unseen. Open: as it opened (in the first seconds after, those not in yet walk in; later, there at once), and whoever came before it
 * is there; shut: each at their own time of the day's getting ready (PREP_CREW); put on the list since it began (LATE_IN), in from the door at
 * their own time whether it's open or not. Anyone whose time it is with someone on their way out waits for them, as one of LATE_IN
 */
export function comeInNow(id: string, now: number): 'walk' | 'there' | 'wait' {
  const late = LATE_IN.get(id)
  if (late !== undefined && !PREP_CREW.came.has(id)) {
    if (now < late || SHOP.leaving || wayTaken()) return 'wait'
    const there = now - late > LATE_SKIPPED
    if (!there && performance.now() - ON_WAY.late < LATE_APART_MS) return 'wait'
    if (!there) ON_WAY.late = performance.now()
    PREP_CREW.came.add(id)
    return there ? 'there' : 'walk'
  }
  const held = () => { LATE_IN.set(id, now); return 'wait' as const }
  if (SHOP.open) return PREP_CREW.came.has(id) || performance.now() - SHOP.openedAt >= 4000 ? 'there' : !SHOP.leaving && wayTaken() ? held() : 'walk'
  const at = PREP_CREW.day === dutyDay(false) ? PREP_CREW.at.get(id) : undefined
  if (at === undefined || now < at) return 'wait'
  if (now - at <= ARRIVE_LATE && wayTaken()) return held()
  PREP_CREW.came.add(id)
  return now - at > ARRIVE_LATE ? 'there' : 'walk'
}
/** the staff worn out just now (data/staff's isTired, App keeps it): at half pace in the 3D, a badge beside them */
export const STAFF_TIRED = keep(import.meta.hot, 'STAFF_TIRED', new Set<string>())
/** each of the staff's special skills (data/staff's SKILLS), and whether it's the deep night (game/hours' isLate): App keeps both */
export const STAFF_SKILLS = keep(import.meta.hot, 'STAFF_SKILLS', new Map<string, SkillId[]>())
export const LATE = keep(import.meta.hot, 'LATE', { on: false })
/** the last hour before closing (game/hours' lastCall): no one more sat down, takeaways only; and the last half hour of it (`take`, item 2008), nothing more taken to go either (App keeps it) */
export const LAST_CALL = keep(import.meta.hot, 'LAST_CALL', { on: false, take: false })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffState: { STAFF_SKILLS, STAFF_TIRED, LATE } })
/** how fast this one of the staff gets about and gets things done: half, worn out, and as their skills make it now (data/staff's paceOf) */
/** each of the staff's pace for how they feel for the owner (game/affinity's bondPace), and the shop's atmosphere's on them all (moodPace):
 * App keeps both (item 323) */
export const STAFF_BOND = keep(import.meta.hot, 'STAFF_BOND', new Map<string, number>())
export const ATMOS = keep(import.meta.hot, 'ATMOS', { value: 50, pace: 1 })
/** (item 1058) whether the shop's music is playing (the speaker on the wall's, shops/grill/dining/speaker): game/world/music's buffs */
export const MUSIC = keep(import.meta.hot, 'MUSIC', { on: false })
/** (item 2027) Ebisu's blessing on the shop, its buffs game/play/blessing's: whether it stands (App's shopDay keeps it, from the golden light on) and since when (performance.now()); the
 * stretches of the shop's clock it's been on for, for what of the customers' waits isn't felt (shops/grill/roasting/blessRound keeps them, and whether it was `was` a round ago) */
export const BLESS = keep(import.meta.hot, 'BLESS', { on: false, at: -1e9, was: false, spans: [] as BlessSpan[] })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bless: BLESS })
/** when each of the staff was last urged on (performance.now(); game/urge, item 348): quicker a while after */
export const URGED = keep(import.meta.hot, 'URGED', new Map<string, number>())
/** (item 1858) how much is waiting on the staff just now (0..1, game/staff/rushPace's shopBusy, eased; GuestBar3D keeps it) */
export const SHOP_BUSY = keep(import.meta.hot, 'SHOP_BUSY', { value: 0 })
/** (item 1858) those the auto-run's sent home early tonight (game/staff/earlyOff), and which business day it was: off the list till the next */
export const SENT_HOME = keep(import.meta.hot, 'SENT_HOME', new Map<string, number>())
const ownPace = (id: string | null | undefined) =>
  !id ? 1 : paceOf(STAFF_TIRED.has(id) ? TIRED_AT : 0, paceBoost({ skills: STAFF_SKILLS.get(id) }, LATE.on)) * (STAFF_BOND.get(id) ?? 1) * ATMOS.pace
    * musicBuffs(MUSIC.on).pace
    // (item 2027: lighter on their feet with the blessing on the shop)
    * blessBuffs(BLESS.on).pace
    * urgePace(URGED.get(id), typeof performance === 'undefined' ? 0 : performance.now())
    // (item 1551: asleep at their post, their work waits; coming to, slow; caught at it, a little quick)
    * dozePace(id)
    // (item 1914: the pressure got to them, everything takes them longer)
    * strainPace(id)
    // (item 1858: brisker the more there's waiting on them)
    * rushPace(SHOP_BUSY.value)
    // (item 1613: over waking a colleague asleep at theirs, and on the way back, theirs waits too)
    * nudgePace(id)
    // (item 2032: at the bar over a rare fish of the owner's, theirs waits)
    * mealPace(id)
    // (item 1694: just told off by the owner, they mind their work a while)
    * (SCOLD_NOW.size ? stungPace(SCOLD_NOW.get(id)?.at, typeof performance === 'undefined' ? 0 : performance.now()) : 1)
/** (item 2023) those with something on their hands that won't wait, how far into their haste each is (0..1, game/staff/rushPace's hasteOf; guestbar/calmRun's hastens) */
export const HASTE = keep(import.meta.hot, 'HASTE', new Map<string, number>())
export const paceOfStaff = (id: string | null | undefined) => (id && HASTE.has(id) ? hastePace(ownPace(id), HASTE.get(id)!) : ownPace(id))
/** a customer looking at something in the room a while (item 348: the shrine, the round window, the fridge, the lucky cat, as they say a word
 * of it): where (the world's x, z), till when (performance.now()); FolkFigure turns their head to it */
// (item 1133: `from` when it began and `nod`: a little nod of thanks half way through it (to a server setting their food down before them))
// (item 1781: `y`, how high it is (the world's): their head up or down to it as far as it is from their eyes, not a little up whatever it is
// (the menu board's page at the door, read); `walk`, looked at as they walk too (the board as they come in past it), not only stood or sat)
// (item 1800: `turn`, a long look (the TV over the way in), not begun before `from`, and only while their hands and mouth are at nothing else:
// how far their body goes round on the seat after it, past what the neck does)
export type Gaze = { x: number; z: number; until: number; from?: number; nod?: boolean; y?: number; walk?: boolean; turn?: number }
export const GAZE = keep(import.meta.hot, 'GAZE', new Map<number, Gaze>())
/** (item 1133, the owner's 「角色間行為避免僵硬」) where each of the staff (by id) looks round to (the world), from when till when
 * (performance.now()'s): those calling the welcome look round at the one come in at the door as they say it (GuestBar3D sets it, each
 * from their own moment; StaffFigure turns to it while they're free and stood). They called it to the wall, their eyes on nothing */
// (item 1800: `y` as a customer's (GAZE), them leant back a little at the waist to it; `turn`, how far round the whole of them may go to it,
// stood free: a look of nobody's but their own, so any other (a word with a colleague, a customer come in) is taken over it)
/** (item 1959) `crew`: at a colleague, a nod or a word in passing: one at their phone looks up over it and goes on, not put away as for a customer */
export type StaffGaze = { x: number; z: number; from: number; until: number; y?: number; turn?: number; crew?: boolean; works?: boolean }
export const STAFF_GAZE = keep(import.meta.hot, 'STAFF_GAZE', new Map<string, StaffGaze>())
/** (item 1118) where each of the staff is (the world's x, z) and whether they're sweating just now, kept as they're drawn (StaffFigure; the one of them shown: the plater's two figures, the
 * kitchen's and the floor's, one at a time; `seen` when, performance.now()'s, so one gone a moment counts for nothing): a customer's complaint heard by the nearest two of them (game/staff/crewMood's
 * heardAt), the shop's sweat over no more than two at once (BURST_CROWD); (item 1945) a customer looking round at the one they're saying it to */
export const CREW_SPOTS = keep(import.meta.hot, 'CREW_SPOTS', new Map<string, { x: number; z: number; sweat: boolean; seen: number }>())
/** (item 1800) the TV over the way in, as it hangs (shops/grill/dining/doorTv keeps it, each frame it's on): whether it's on, where its screen's
 * middle is and which way that faces (the world's) */
export const DOOR_TV = keep(import.meta.hot, 'DOOR_TV', { on: false, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 1 })
/** (item 1264, the owner's 「在沒營業的狀態下，我發現老闆與員工之間沒甚麼交流」) where the owner is (the world's x, z; Boss's, each frame), and
 * when he was last in the shop and his own (`hereAt`: about his place, awake, not carried off, not out on a job) and at a stop at nothing
 * that wants his eyes (`freeAt`: his order book, the board wiped, looking about) (performance.now()'s): shops/grill/staff/closedTalk has a
 * word with him then */
export const OWNER_AT = keep(import.meta.hot, 'OWNER_AT', { x: 0, y: 0, z: 0, hereAt: -1e9, freeAt: -1e9,
  /** what he's at this frame (Boss's act: 'book', 'wipe', 'tongs'…), for the checks */
  act: '' as string,
  /** (item 2002) which way he faces (the world's) */
  yaw: 0 })
/** (item 2002) somebody come by him while he's at something (the supplier's driver): his head round to them (the world's x, z) from when till when (performance.now()), a nod with it; `k` how
 * far round it's come (staff/CourierGreet sets it, Boss turns it) */
export const OWNER_HEED = keep(import.meta.hot, 'OWNER_HEED', { x: 0, z: 0, at: -1e9, until: -1e9, nod: false, k: 0 })
/** (item 1264) the one of his staff the owner's having a word with (their id), from when till when (performance.now()'s): he turns to them
 * as he's free to (Boss), his own mutterings (his phone, his book) not begun over it; `selfAt`, when he last said one of those (a word with
 * them not begun over it either). (item 1857: `who` 'tv', the TV over the way in, watched by himself: staff/tvIdle) */
export const OWNER_CHAT = keep(import.meta.hot, 'OWNER_CHAT', { who: '', from: 0, until: 0, selfAt: -1e9 })

/** a word said by one of the staff (or the owner, 'owner'), shown over their head till `until` (performance.now()); said a character at a
 * time (item 1088, game/world/speechPace's crewWord): from `at`, at `pace`, each stop after a mark `breath` as long (item 1099: their own
 * way of speaking), all out at `out` (their mouth moving till then) */
/** (items 1299, 1303: `soft` said to themselves, low (a mutter): its bubble quieter, StaffWords' is-mutter) */
export type StaffWord = { key: number; id: string; text: string; until: number; at: number; pace: number; breath: number; out: number; mouth: { a: number; b: number; wide: boolean }[]; soft?: boolean }
export const STAFF_TALK: StaffWord[] = keep(import.meta.hot, 'STAFF_TALK', [])
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffTalk: STAFF_TALK })
/** a word from one of the staff or the owner from inside the scene, over their head and in the day's log (App sets it to its own sayStaff) */
export const STAFF_SAY: { say: (id: string, pool: { zh: readonly string[]; ja: readonly string[]; en: readonly string[] }) => void } = { say: () => {} }
/** the room's light switch by the way in (DiningRoom's, the world's: where it is and the way its face looks out into the room), and who's
 * gone to switch the lights on (one coming in at the opening, the room dark: commuteWalk), since when */
export const SWITCH_SPOT = keep(import.meta.hot, 'SWITCH_SPOT', { at: null as { x: number; y: number; z: number } | null, front: { x: 0, y: 0, z: 1 }, by: '', since: 0 })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __switchSpot: SWITCH_SPOT })
/** each speaker's tag over their words (the owner's: every bubble says who): a staff member's id, 'owner', 'role:cashier' (whoever's at the
 * till) to their role and name (老闆 江老闆, 外場 小美…); App keeps it up to date with who's hired and the owner's name */
export const SPEAKERS = keep(import.meta.hot, 'SPEAKERS', new Map<string, string>())
/** (item 1526) who's at the till taking a payment (GuestBar3D's payWords, every frame of it: `until` a moment on): a customer up from their
 * seat calling for the bill is answered by someone else */
export const TILL_TALK = keep(import.meta.hot, 'TILL_TALK', { by: '', until: 0 })
/** (item 1526) a customer saying something to one of the staff (the one paying, to the cashier; one come for their takeaway, to whoever has
 * it): till when, by who they're saying it to (SPEAKERS' name, or their id); that one says nothing of their own meanwhile (game/money/payTalk's
 * busyUntil) */
export const HEARING = keep(import.meta.hot, 'HEARING', new Map<string, number>())
/** each of the staff's job, by id (the shop's own server 'house-server' a server): who calls the welcome, who answers an order, who asks the
 * kitchen (shops/grill/crewTalk, item 372). App keeps it with SPEAKERS */
export const CREW_ROLES = keep(import.meta.hot, 'CREW_ROLES', new Map<string, Role>())
/** a face one of the staff makes for a while (item 368): shy at a word of praise, glad of a raise or the staff meal, cross at a cut or a
 * curt word with a colleague (App, crewTalk set it; StaffFigure shows it over what their work says, till `until`, performance.now()) */
export const CREW_MOOD = keep(import.meta.hot, 'CREW_MOOD', new Map<string, { face: 'shy' | 'happy' | 'mad' | 'proud' | 'surprised'; until: number; act?: ActMood | null; size?: number }>())
/** (item 1827: acted out too, game/staff/moodCues: as the face goes, or as `as` says: another feeling than the face's (praised, shy of face, they jump
 * for joy; a cut, sore of face, they're in tears), or smaller, `size` 0 their face alone) */
/** (item 1969: how long it stays on them, and how much of a sore one they keep down, by what they're like and their EQ: game/staff/nature's feltBy) */
export const moodFor = (id: string, face: 'shy' | 'happy' | 'mad' | 'proud' | 'surprised', ms = 3000, as?: { act?: ActMood | null; size?: number }) => {
  const f = feltBy(natureBy(id), nerveBy(id), { ...as, face, ms })
  CREW_MOOD.set(id, { face: f.face, until: performance.now() + f.ms, ...('act' in f ? { act: f.act } : {}), ...(f.size !== undefined ? { size: f.size } : {}) })
}
/** when a customer last complained of the wait (performance.now(), shops/grill/bar's gripe): the owner and the staff look alarmed a moment
 * (the owner's: Overcooked's panic as the orders pile up); and where (the world's x, z: their seat; NaN not known): only those near it hear
 * it (item 1118, game/staff/crewMood's heardAt) */
export const RUSH = keep(import.meta.hot, 'RUSH', { at: -1e9, x: NaN, z: NaN })
/** how hard pressed the shop is just now (0..1, game/crewMood's loadOf: the customers waiting for their food and how near the end of their
 * patience; Roasting keeps it with FUMING): the staff sweat and hurry as it's up (item 381) */
export const CREW_LOAD = keep(import.meta.hot, 'CREW_LOAD', { value: 0 })
/** each of the staff's bond with the owner (0..100, game/affinity's bondOf; App keeps it with STAFF_BOND): getting on well they hum now and
 * then, cold they sigh (item 381) */
export const CREW_BONDS = keep(import.meta.hot, 'CREW_BONDS', new Map<string, number>())
/** what the shop's name brings in today (game/reputation's flowOf, taken as the day's business opens: App): how many more customers come
 * (the gap between them divided by it), how patient they are */
export const RATING_FLOW = keep(import.meta.hot, 'RATING_FLOW', { more: 1, patience: 1 })
/** (item 1084) what the crowd's cap (game/guests/crowdCap) is worked out from that the shop as a whole knows, kept in step by App: the shop's
 * stars and the days running its target was met, as the day's business opened; every job with someone on today; the dishes on the menu */
export const CROWD = keep(import.meta.hot, 'CROWD', { stars: null as number | null, streak: 0, crewFull: false, menu: 0,
  /** (the checks' busy evening, tests/e2e/shop.mjs's rush: every buff on, the shop full as before the cap) */
  all: false })
/** how long (the game's seconds) each of the staff has had nothing to do just now (none: at something), kept by whoever draws them at work
 * (GuestBar3D's servers, stock keeper and plater; Roasting's second cook; App's cashier): App tires them by it (data/staff's activityOf) */
export const STAFF_IDLE = keep(import.meta.hot, 'STAFF_IDLE', new Map<string, number>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __staffIdle: STAFF_IDLE })
// (only the stock keeper slacks, his game out (the owner's, 2026-11-10): the rest, with nothing to do, only ever stand by, their idle time
// held short of SLACK_AFTER)
export const idleTick = (id: string | undefined, idle: boolean, dt: number, slacks = false) => {
  if (!id) return
  if (idle) STAFF_IDLE.set(id, Math.min(slacks ? Infinity : SLACK_AFTER - 1, (STAFF_IDLE.get(id) ?? 0) + dt))
  else STAFF_IDLE.delete(id)
}
