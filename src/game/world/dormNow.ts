// (item 1684) What the room upstairs, the shop floor and App share about how the staff get on with each other, as it stands: who's sat
// awake upstairs just now, the pairs' bonds and ties (game/staff/romance), and the little greetings between two of them at work.
import { keep } from '@/game/system/hotKeep'
import type { Ties } from '@/game/staff/romance'
import type { Three } from '@/game/staff/courtship'
import type { RestUp } from '@/game/staff/dormRest'

/** each of those living in who's sat awake on their cushion upstairs, since when (performance.now()); not there, not in it (the room
 * upstairs, shops/grill/rooms/DormRoom, keeps it every frame) */
export const DORM_SAT = keep(import.meta.hot, 'DORM_SAT', new Map<string, number>())
/** (item 2031) what's done each of them good up there (a mug of tea just made, a bath with something in it, a lie-down), till when: they rest the quicker for it (app/domains/shopSim's reckoning) */
export const REST_UP = keep(import.meta.hot, 'REST_UP', new Map<string, RestUp>())
/** the pairs' bonds and ties as App has them (app/domains/staff), for the shop floor's greetings */
export const TIES_NOW = keep(import.meta.hot, 'TIES_NOW', { ties: {} as Ties, pairs: {} as Record<string, number>, three: null as Three | null })
/** a greeting one of the staff is giving another (shops/grill/staff/CrewGreet sets it, StaffFigure moves them by it): from when
 * (performance.now()), a nod, a little wave as well; item 1701: `hand` busy, a hand lifted and no nod, `pat` a pat on the shoulder
 * of one at the world's (x, z) (a wave if they're over game/staff/greetMoves' PAT_FAR off); item 2023: `over`, to a customer: a server
 * hugging their empty tray has the wave's hand off it, the other keeping it to them */
export const CREW_NOD = keep(import.meta.hot, 'CREW_NOD', new Map<string, { at: number; wave: boolean; hand?: boolean; over?: boolean; pat?: { x: number; z: number } }>())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dormSat: DORM_SAT, __tiesNow: TIES_NOW, __crewNod: CREW_NOD })
