// Living upstairs (item 361, the owner's, 2026-11-19: 「住宿需求有些員工會提(老闆可以決定要不要給他/她住)，或是老闆會指定(但員工不建得會接受)。
// 最多可住3人。」). Who lives in is each one's own matter now, not their job's (it was the cooks, all of them): some want to (their home far,
// saving, new to the city, no train home after closing), and in time ask; the owner says yes or no. Or he offers it, and they take it or
// not, as they want it and as fond of him as they are (one with family to look after, never). Three at most. Living in, those who wanted
// it are a little fonder each day; asked to move out when they wanted to stay, they're hurt; fallen out with him badly, they move out on
// their own. Pure rules; App keeps who's in on each hand's rota (`lives`) and the asking, the office has the buttons.
// (Item 1975, the owner's 「掌櫃的上班時間會比一般員工多4H，所以多半會要求主動住下來。」: a manager in for the twelve hours has no train home and no evening left: most of them want to, and
// say so once they've done a night or two of it.)
// (Item 2029, the owner's 「一般會希望能供住」 of the part-timers: eight in ten of them want to live in, and say so as they come for the job.)
import type { Role } from '@/data/staff'
import { unit } from './commute'

/** how many can live upstairs (the staff; the owner's own room aside) */
export const DORM_CAP = 3
/** how many of those hired want to live in; (item 1975) and of the managers; (item 2029) and of the part-timers */
export const LODGE_WANT = 0.35, MANAGER_WANT = 0.85, PART_WANT = 0.8
/** (item 1975) the nights a manager's done here before they ask; (item 2029) a part-timer's the same, taken on without it */
export const MANAGER_ASKS = 2
/** those who say so as they come for the job, on their card: so whoever takes them on knows (items 1975, 2029) */
export const SAYS_FIRST: ReadonlySet<Role> = new Set<Role>(['manager', 'part'])
/** how fond they must be before they'll ask */
export const ASK_FROM = 40
/** days before asking again after a no, or after turning an offer down */
export const ASK_AGAIN = 7
/** (item 1993) asked and not answered: asked again so many days on (said once in the log and gone from sight, a request was never made again: one had waited 38 days for its answer) */
export const ASK_REMIND = 3
/** a no to someone who asked: a little hurt */
export const NO_BOND = -4
/** asked to move out when they wanted to stay */
export const MOVE_OUT_BOND = -6
/** this unhappy, they move out by themselves */
export const LEAVES_UNDER = 20

type Words = { zh: string; ja: string; en: string }
/** why they want to live in */
export const WANT_WHY: Words[] = [
  { zh: '家住得遠，單程要一個多小時', ja: '家が遠く、片道1時間以上', en: 'Lives far out, over an hour each way' },
  { zh: '想存錢，省下房租', ja: '家賃を浮かせて貯金したい', en: 'Saving up, would rather not pay rent' },
  { zh: '剛搬來這座城市，還沒找到房子', ja: 'この街に来たばかりで部屋が見つからない', en: 'New to the city, nowhere found yet' },
  { zh: '收店太晚，已經沒有電車了', ja: '閉店が遅くて終電がない', en: 'No train home after closing' },
]
/** (item 1975) and the manager's */
export const MANAGER_WHY: Words = { zh: '一晚做 12 小時，下班時沒有電車，回家也睡不了多久', ja: '一日 12 時間勤務で終電もなく、帰っても寝る時間がない', en: 'Twelve hours a night and no train after: hardly home before it’s time to come back' }
/** (item 2029) and the part-timers', students and those on a working holiday alike */
export const PART_WHY: Words[] = [
  { zh: '外面的房租太貴，想省下來', ja: '外の家賃は高いので、その分を貯めたい', en: 'Rent’s too dear, and they’d rather save it' },
  { zh: '住得遠，收店後沒有車可以回去', ja: '家が遠く、閉店後は帰る足がない', en: 'Lives far out, with no way home after closing' },
  { zh: '合租的房子到期了，還沒找到下一間', ja: 'ルームシェアの契約が切れて、次がまだ見つからない', en: 'The shared flat’s lease is up, and nothing new found yet' },
  { zh: '現在的房間很小，也沒有廚房', ja: '今の部屋は狭くて台所もない', en: 'Their room’s tiny, with no kitchen' },
]
/** why they'd rather not */
export const NOT_WHY: Words[] = [
  { zh: '家就在附近，走路就到', ja: '家がすぐ近く', en: 'Lives just round the corner' },
  { zh: '要照顧家人', ja: '家族の世話がある', en: 'Has family to look after' },
  { zh: '習慣跟家人住', ja: '家族と暮らすのに慣れている', en: 'Used to living with family' },
]
/** whether they want to live in (theirs from the first: the same every time) */
export const wantsLodging = (id: string, role?: Role) => unit(id, 'lodge') < (role === 'manager' ? MANAGER_WANT : role === 'part' ? PART_WANT : LODGE_WANT)
/** looking after family: they never take it */
const hasFamily = (id: string, role?: Role) => !wantsLodging(id, role) && Math.floor(unit(id, 'lodgewhy') * NOT_WHY.length) === 1
/** their reason, either way */
export const lodgeWhy = (id: string, role?: Role): Words => (!wantsLodging(id, role) ? NOT_WHY[Math.floor(unit(id, 'lodgewhy') * NOT_WHY.length)]
  : role === 'manager' ? MANAGER_WHY : role === 'part' ? PART_WHY[Math.floor(unit(id, 'lodgewhy') * PART_WHY.length)] : WANT_WHY[Math.floor(unit(id, 'lodgewhy') * WANT_WHY.length)])

/** what lodging keeps on a hand's rota: living in; the day they asked (and it's not been answered); the day they were last turned down or
 * turned an offer down */
export type Lodging = { lives?: boolean; lodgeAsk?: number; lodgeNo?: number; bond?: number }

/** whether they ask today: wanting it, not living in, not asked already, not turned down (or turning one down) within ASK_AGAIN days, fond
 * enough; (item 1975) a manager, (item 2029) or a part-timer, once they've been in MANAGER_ASKS nights (`nights`, how many they've worked) */
export function asksToday(id: string, r: Lodging, today: number, role?: Role, nights = Infinity) {
  if (!wantsLodging(id, role) || r.lives || (r.lodgeAsk !== undefined && today - r.lodgeAsk < ASK_REMIND) || (role && SAYS_FIRST.has(role) && nights < MANAGER_ASKS)) return false
  if (r.lodgeNo !== undefined && today - r.lodgeNo < ASK_AGAIN) return false
  return (r.bond ?? 50) >= ASK_FROM
}
/** room for one more: `living` how many live in now */
export const hasRoom = (living: number) => living < DORM_CAP
/** (item 2029) taking one on who says they'd like to live in: with a bed free, a place upstairs with the job there and then (`offer`); all of them taken, said so (`full`); not one of those
 * who say so, or they'd rather not: nothing of it */
export const lodgeAtHiring = (id: string, role: Role, living: number): 'offer' | 'full' | null =>
  !SAYS_FIRST.has(role) || !wantsLodging(id, role) ? null : hasRoom(living) ? 'offer' : 'full'
/** their answer to an offer, `roll` the dice (0..1): yes if they wanted it; one with family to look after, never; otherwise the fonder the
 * likelier, from none at 60 to a half at 100 */
export function takesOffer(id: string, bond: number, roll: number, role?: Role) {
  if (wantsLodging(id, role)) return true
  if (hasFamily(id, role)) return false
  return roll < Math.max(0, Math.min(0.5, ((bond - 60) / 40) * 0.5))
}
/** the day's end, living in: those who wanted it a point fonder */
export const lodgeDayBond = (id: string, lives: boolean | undefined, role?: Role) => (lives && wantsLodging(id, role) ? 1 : 0)
/** whether they move out by themselves: living in and this unhappy */
export const movesOut = (r: Lodging) => !!r.lives && (r.bond ?? 50) < LEAVES_UNDER
