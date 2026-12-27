/**
 * (item 1993, the owner's 「員工在2樓，沒事的時候也會做做其它事…若有兩個人時會聊聊天，有時會跟老闆或是其他員工一起打遊戲…整體很生活化」) The room upstairs is the staff's own, whether they live there or
 * not: on a day off, or early for tonight's shift, some of those who don't live in come up for a few hours, to read, to play, for the company. (Item 1960 had only those living in up there: in a
 * shop where nobody did, or one alone, there was no talk and no game to see.) Pure rules: who of them, and their hours.
 */
import { unit } from './commute'

/** how many are up there of a day, those living in counted: two if there are that many who'd come, some days three (the room takes no more) */
export const ROOM_FEW = 2, ROOM_MOST = 3
/** no fonder of the owner than this, they keep their own time to themselves */
export const DROP_BOND = 25
/** one with the day off: up there from between these (the clock's minutes), for so long, gone for the last train */
const OFF_FROM = [11 * 60 + 20, 13 * 60 + 20] as const, OFF_FOR = [6 * 60, 11 * 60] as const
export const DROP_LAST = 23 * 60 + 20
/** one on tonight: a while before their shift; out again for a bite well before the first of them's due in (15:40) */
const ON_FROM = [11 * 60 + 40, 13 * 60] as const
export const DROP_ON_TO = 15 * 60 + 10
/** one of those hired who doesn't live in: how fond of the owner, whether they're on tonight */
export type Dropper = { id: string; bond: number; on: boolean }

const between = ([a, b]: readonly [number, number], u: number) => Math.round(a + (b - a) * u)
/** their hours up there on `day` (the clock's minutes of it) */
export function dropHours(id: string, day: number, on: boolean): { from: number; to: number } {
  const from = between(on ? ON_FROM : OFF_FROM, unit(id, `drop${day}`))
  return { from, to: on ? DROP_ON_TO : Math.min(DROP_LAST, from + between(OFF_FOR, unit(id, `stay${day}`))) }
}
/** who drops in on `day`, with `living` of them living in: those off first, then those on tonight, by the day's dice */
export function dropInsOf(day: number, others: readonly Dropper[], living: number): Dropper[] {
  const room = (unit('room', `${day}`) < 0.5 ? ROOM_MOST : ROOM_FEW) - living
  if (room <= 0) return []
  return others.filter((o) => o.bond > DROP_BOND).map((o) => ({ o, k: (o.on ? 1 : 0) + unit(o.id, `who${day}`) })).sort((a, b) => a.k - b.k).slice(0, room).map((x) => x.o)
}
/** and which of them are up there at `minute` of it */
export const dropInsAt = (day: number, minute: number, others: readonly Dropper[], living: number) =>
  dropInsOf(day, others, living).filter((o) => { const h = dropHours(o.id, day, o.on); return minute >= h.from && minute < h.to }).map((o) => o.id)
