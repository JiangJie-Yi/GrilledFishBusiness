// (item 2034, the owner's 「門口名人簽名是漸進式獲得，剛開業時是在門口拍張照」) How the wall by the way in fills: on a new shop's first day there's the one photograph,
// taken at its door, in the big frame; then the signed boards, the prints and the notes (data/wallFame) come one at a time, one a night at the most, about every
// other night to begin with and every two or three after, a note on the cork board on the nights between. Each is left by a customer who's eaten well and looks
// the part; one of the staff's or the owner's own, and what's sent in, come by themselves. Kept till they hang: after closing.
import type { GuestKind } from '@/data/guests'
import { FAME_BY, WALL_FAME, type Fame, type FameId } from '@/data/wallFame'

/** one of them: the day it came (the shop's own count; null, not known), who from, and whether it hangs yet (not till the shop's closed) */
export type Piece = { day: number | null; by?: GuestKind; up: boolean }
export type Wall = Partial<Record<FameId, Piece>>
/** tonight, as far as the wall goes: the day, the shop's stars (null: no reviews yet), a wet night or one without a crowd */
export type Night = { day: number; stars: number | null; quiet: boolean }

/** the first days' pace, and how long after the last one the next may come: two nights, then two or three by turns (`gapOf`); how many days one's waited for before
 * others than its own sort will do; how pleased (a visit's stars) one is who signs, who's asked when it's been long, who pins a note up */
export const PACE = { first: 10, gap: 2, late: 2, signs: 4, soon: 3.4, notes: 3.4 } as const

const got = (wall: Wall, on: Fame['on']) => WALL_FAME.filter((f) => f.on === on && !f.once && f.id in wall)
const gapOf = (last: number, n: number) => (last < PACE.first ? PACE.gap : PACE.gap + (n % 2))
/** how many days the next thing for the signed wall, or the cork board, has been waited for (less than 0: not yet; null: there's no more to come) */
export function waited(on: Fame['on'], wall: Wall, night: Night): number | null {
  const next = WALL_FAME.filter((f) => f.on === on && !f.once && !(f.id in wall) && starred(f, night)), had = got(wall, on)
  if (!next.length) return null
  const last = had.reduce((d, f) => Math.max(d, wall[f.id]!.day ?? 0), 0)
  return night.day - Math.max(Math.min(...next.map((f) => f.from)), had.length ? last + gapOf(last, had.length) : 0)
}
const starred = (f: Fame, night: Night) => f.stars === undefined || (night.stars !== null && night.stars >= f.stars)
/** whether something's come tonight already (an event's own apart: a full house is once, whatever else the night brought) */
export const cameTonight = (wall: Wall, day: number) => WALL_FAME.some((f) => !f.once && wall[f.id]?.day === day)
/** those that may come now, the longest looked for first */
const open = (on: Fame['on'], wall: Wall, night: Night, late: number) =>
  WALL_FAME.filter((f) => f.on === on && !f.once && !(f.id in wall) && f.from <= night.day && starred(f, night) && (!f.quiet || night.quiet || late >= PACE.late)).sort((a, b) => a.from - b.from)

/** what a customer of this sort may leave tonight, if they eat well (`pleasedBy`): none, most of them */
export function mayLeave(kind: GuestKind, wall: Wall, night: Night): FameId | null {
  if (cameTonight(wall, night.day)) return null
  for (const on of ['sign', 'cork'] as const) {
    const late = waited(on, wall, night)
    if (late === null || late < 0) continue
    const may = open(on, wall, night, late)
    // (the staff's own notice next: the board's left to it tonight)
    if (may[0]?.whose === 'crew') continue
    const f = may.find((x) => x.who?.includes(kind)) ?? (late >= PACE.late ? may.find((x) => x.wide?.includes(kind)) : undefined)
    if (f) return f.id
  }
  return null
}
/** whether they've eaten well enough to: `stars`, their visit's */
export function pleasedBy(id: FameId, stars: number, wall: Wall, night: Night): boolean {
  const f = FAME_BY[id]
  return stars >= (f.on === 'cork' ? PACE.notes : (waited('sign', wall, night) ?? 0) >= PACE.late ? PACE.soon : PACE.signs)
}
/** what a customer who's eaten, and rates it `stars`, leaves for the wall */
export function leftBy(v: { kind: GuestKind; stars: number }, wall: Wall, night: Night): FameId | null {
  const id = mayLeave(v.kind, wall, night)
  return id && pleasedBy(id, v.stars, wall, night) ? id : null
}
/** what comes with no customer: sent in, or the owner's own, as he opens; put up by the staff, as he closes */
export function comesItself(at: 'open' | 'close', wall: Wall, night: Night): FameId | null {
  const day = WALL_FAME.find((f) => f.once === 'day' && !(f.id in wall) && night.day >= f.from)
  if (at === 'open' && day) return day.id
  if (cameTonight(wall, night.day)) return null
  const on = at === 'open' ? 'sign' : 'cork', late = waited(on, wall, night)
  if (late === null || late < 0) return null
  return open(on, wall, night, late).find((f) => (at === 'open' ? f.whose === 'post' || f.whose === 'owner' : f.whose === 'crew'))?.id ?? null
}

/** one come: kept to be hung once the shop's closed */
export const gained = (wall: Wall, id: FameId, day: number | null, by?: GuestKind): Wall => (id in wall ? wall : { ...wall, [id]: { day, ...(by && { by }), up: false } })
/** those still to be hung */
export const inHand = (wall: Wall): FameId[] => WALL_FAME.filter((f) => wall[f.id]?.up === false).map((f) => f.id)
/** one hung (or, none said, all that are left) */
export function hung(wall: Wall, id?: FameId): Wall {
  const all = id ? inHand(wall).filter((x) => x === id) : inHand(wall)
  return all.length ? { ...wall, ...Object.fromEntries(all.map((x) => [x, { ...wall[x]!, up: true }])) } : wall
}
/** whether a piece of the wall's to be seen: the boards themselves always */
export const isUp = (wall: Wall, id: string) => !(id in FAME_BY) || !!wall[id as FameId]?.up

/** what an old shop's books tell of it: the last day it was open, its stars, whether it's been on a trip, and the day of its first full house (undefined: none
 * yet; null: not known when) */
export type WallBooks = { day: number; stars: number | null; trip: boolean; house?: number | null }
/** the wall of a shop that was open before any of this was counted: all that would have come by now, each on the day it might have. Whoever signs or writes at the shop has been, whatever its
 * stars are now: their boards have hung there for weeks, and none's taken down for a poor week's reviews; only what's sent in (a magazine's page, a show's sticker) wants its stars */
export function caughtUp(b: WallBooks): Wall {
  const wall: Wall = {}
  if (b.day < 1) return wall
  const night: Night = { day: b.day, stars: b.stars, quiet: true }
  for (const f of WALL_FAME) {
    if (f.once === 'house') { if (b.house !== undefined) wall[f.id] = { day: b.house, up: true } } else if (f.once === 'trip') { if (b.trip) wall[f.id] = { day: 1, up: true } } else if (f.from <= b.day && (f.whose !== 'post' || starred(f, night))) wall[f.id] = { day: f.from, up: true }
  }
  return wall
}

// ---------------------------------------------------------------- as it's kept
/** (what's come and isn't up yet reads as hung: he put it up after closing, seen or not) */
export const wallText = (wall: Wall) => JSON.stringify(Object.fromEntries(WALL_FAME.filter((f) => f.id in wall).map((f) => { const { day, by } = wall[f.id]!; return [f.id, { day, ...(by && { by }) }] })))
/** the wall as it was kept; null: never kept, or not to be read (worked out from the books again: `caughtUp`) */
export function readWall(raw: string | null): Wall | null {
  try {
    const v = JSON.parse(raw ?? 'null') as Record<string, { day?: unknown; by?: unknown } | null> | null
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null
    return Object.fromEntries(WALL_FAME.filter((f) => v[f.id] && typeof v[f.id] === 'object').map((f) => {
      const { day, by } = v[f.id]!
      return [f.id, { day: Number.isFinite(day) ? (day as number) : null, ...(typeof by === 'string' && { by: by as GuestKind }), up: true }]
    })) as Wall
  } catch {
    return null
  }
}
