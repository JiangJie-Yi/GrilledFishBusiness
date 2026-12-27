// How many customers the shop takes in at once (item 1084, the owner's 「客人一多就會有很大延遲的情況，看能否提升難度，客人如要爆滿需要各種增益
// Buff條件達成才會有可能。」): a full house is something brought about, not every night's lot. With nothing going for it, the shop fills a
// little over half its seats; each thing in its favour brings more in, the player's own doing the most (word of the shop, a target met, the
// sake offered at the shrine, music on, every job filled, a full menu), the day's own luck less (the busy hours, no rain, a festival night):
// it takes about six of them to fill the bar, all of them for a queue on the bench. Only whether a new one comes in: those sat and those
// waiting already are never sent away, and takeaways are another matter (game/takeout). Nothing of it kept: it's all from what the shop
// knows as it stands (no save of its own). Pure rules, tested (tests/bdd/crowd-cap); Roasting asks it before each one comes in.
import type { FlowKind } from './flow'
import type { Role } from '@/data/staff'

export type CrowdBuff = 'stars' | 'streak' | 'blessed' | 'music' | 'crew' | 'menu' | 'peak' | 'dry' | 'busyDay'
/** each buff, in the order of its bit in a mask, how much of the seats it brings in (in hundredths) and whether it's the day's own (天時:
 * not the player's doing, so less) */
export const CROWD_BUFFS: readonly { id: CrowdBuff; pct: number; sky: boolean }[] = [
  { id: 'stars', pct: 10, sky: false },
  { id: 'streak', pct: 10, sky: false },
  // (item 2027, the owner's 「福度是微微的」: ten before; a little more of them, what they spend and how they like it here the more of it (game/play/blessing))
  { id: 'blessed', pct: 5, sky: false },
  { id: 'music', pct: 10, sky: false },
  { id: 'crew', pct: 10, sky: false },
  { id: 'menu', pct: 10, sky: false },
  { id: 'peak', pct: 5, sky: true },
  { id: 'dry', pct: 5, sky: true },
  { id: 'busyDay', pct: 5, sky: true },
]
/** the share of the seats (in hundredths) taken in with nothing going for the shop */
export const CROWD_BASE_PCT = 60
/** word of the shop: its stars at least this many; a full menu: at least this many dishes on it */
export const STARS_FOR = 4
export const MENU_FOR = 30
/** a full crew: someone on today in every one of the shop's jobs */
export const CREW_JOBS: readonly Role[] = ['chef', 'sous', 'cashier', 'server', 'stock']
/** (item 1549) whether those on today (`on`) are a full crew: the counter the manager's too, alone at it (he's not a job of its own to have: the
 * player's to take on) */
export const crewFull = (on: readonly { role: string }[]) => CREW_JOBS.every((r) => on.some((w) => w.role === r || (r === 'cashier' && w.role === 'manager')))
/** the days that bring more in by themselves (game/guests/flow's patterns) */
export const BUSY_DAYS: ReadonlySet<FlowKind> = new Set<FlowKind>(['festival', 'tourBus', 'eveningRush'])

/** the busiest hours of the night (game/guests/flow's HOUR_GAP): 19:00 to 21:00, and the second round about midnight, 23:30 to 00:30 */
export function peakAt(minute: number) {
  const m = ((Math.floor(minute) % 1440) + 1440) % 1440
  return (m >= 19 * 60 && m < 21 * 60) || m >= 23 * 60 + 30 || m < 30
}

/** what the shop knows as it stands, that the buffs are from */
export interface CrowdIn {
  /** the shop's stars as the day began (null: none yet) */
  stars: number | null
  /** the days running the day's target was met, before today */
  streak: number
  /** the sake offered at the shrine, its blessing on */
  blessed: boolean
  /** the speaker's music on */
  music: boolean
  /** every job in the shop filled */
  crewFull: boolean
  /** the dishes on the menu */
  menu: number
  /** the clock's minute of the day */
  minute: number
  /** raining just now */
  rain: boolean
  /** the day's pattern */
  flow: FlowKind
}

/** the buffs on, as bits in CROWD_BUFFS' order (a number: asked before every customer, nothing made for it) */
export function crowdMask(s: CrowdIn): number {
  let m = 0
  if (s.stars !== null && s.stars >= STARS_FOR) m |= 1 << 0
  if (s.streak >= 1) m |= 1 << 1
  if (s.blessed) m |= 1 << 2
  if (s.music) m |= 1 << 3
  if (s.crewFull) m |= 1 << 4
  if (s.menu >= MENU_FOR) m |= 1 << 5
  if (peakAt(s.minute)) m |= 1 << 6
  if (!s.rain) m |= 1 << 7
  if (BUSY_DAYS.has(s.flow)) m |= 1 << 8
  return m
}
/** every buff on */
export const CROWD_ALL = (1 << CROWD_BUFFS.length) - 1
/** whether a buff is on in a mask */
export const crowdHas = (mask: number, id: CrowdBuff) => {
  for (let i = 0; i < CROWD_BUFFS.length; i++) if (CROWD_BUFFS[i].id === id) return (mask & (1 << i)) !== 0
  return false
}
/** the share of the seats taken in (in hundredths) with these buffs on */
export function crowdPct(mask: number) {
  let p = CROWD_BASE_PCT
  for (let i = 0; i < CROWD_BUFFS.length; i++) if (mask & (1 << i)) p += CROWD_BUFFS[i].pct
  return p
}
/** how many customers may be in at once (sat, and waiting on the bench), as that share of the stools comes to, not rounded (6.4 for 80% of
 * eight: the Origin window's, each buff's tenth or twentieth worth something, none of them lost in the rounding); no more than the stools
 * and the bench hold, never less than one */
export function crowdCap(seats: number, bench: number, mask: number) {
  return Math.max(1, Math.min(seats + bench, (crowdPct(mask) * seats) / 100))
}
/** the whole places a cap comes to and the most it may reach (6.4: 6 and 7; a whole 6: 6 and 6) */
export const capRange = (cap: number): [number, number] => [Math.floor(cap), Math.ceil(cap)]
/**
 * whether one more comes in, with this many in already, as they come to the door (`roll`, 0 to 1, one for each that comes, given so it can
 * be tested): fewer in than the cap's whole places, in; as many, in if the roll's under what's past them (6.4: four in ten); more, not.
 * On average the shop holds what the cap comes to
 */
export function mayComeIn(inShop: number, cap: number, roll: number) {
  const whole = Math.floor(cap)
  if (inShop < whole) return true
  if (inShop > whole) return false
  return roll < cap - whole
}
