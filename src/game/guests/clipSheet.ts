// (item 1828) A customer's action (data/motions: whole poses at moments of it) as the motion editor has a motion (game/staff/acting: each joint's own
// keys over its time), and back again. The same moves either way: both ease out of one key and into the next.
import type { Motion as Clip, MotionKey, Vec3 } from '@/data/motions'
import { REACH, tidyTrack, trackAt, type Channel, type Key, type Motion, type TrackId } from '@/game/staff/acting'

/** where a customer's hands are at rest (FolkFigure's REST): the editor's nothing */
const REST = { right: [-0.31, 0.26, 0.05], left: [0.31, 0.26, 0.05] } as const
/** how far a customer's joints go: their hands up over their heads and out before them, more than the staff's acting takes a hand from its work */
export const GUEST_REACH: Record<Channel, number> = { ...REACH, nod: 0.7, turn: 1.1, bend: 0.9, twist: 1, rx: 0.5, ry: 1, rz: 0.55, rw: 2.4, lx: 0.5, ly: 1, lz: 0.55, lw: 2.4 }
/** which of a clip's leans and turns each joint is (their head's under `bend` and `twist`: they've no waist, the staff no neck), and which way */
const LEANS: readonly [TrackId, 'lean' | 'turn' | 'rise' | 'pitch' | 'yaw' | 'rightTurn' | 'leftTurn' | 'grip' | 'door', 1 | -1][] = [
  ['nod', 'lean', 1], ['turn', 'turn', 1], ['up', 'rise', 1], ['bend', 'pitch', -1], ['twist', 'yaw', 1], ['rw', 'rightTurn', -1], ['lw', 'leftTurn', -1],
  // (item 2026: and a door's own beat, their hand on it and how far it's drawn)
  ['grip', 'grip', 1], ['door', 'door', 1]]
const HANDS = [['right', ['rx', 'ry', 'rz'], -1], ['left', ['lx', 'ly', 'lz'], 1]] as const
const isPlace = (v: MotionKey['right']): v is Vec3 => Array.isArray(v)
/** a clip's hand that goes to wherever it's asked (a toast: between the two of them) isn't the editor's to move */
export const handAsked = (c: Clip, hand: 'right' | 'left') => c.keys.some((k) => k[hand] !== undefined && !isPlace(k[hand]))

/** a clip as the editor has it */
export function sheetOf(c: Clip): Motion {
  const tracks: Partial<Record<TrackId, Key[]>> = {}
  for (const [ch, name, way] of LEANS) {
    const keys = c.keys.filter((k) => k[name] !== undefined).map((k) => ({ t: k.at, v: way * k[name]! || 0 }))
    if (keys.length) tracks[ch] = keys
  }
  for (const [hand, chs, out] of HANDS) {
    if (handAsked(c, hand)) continue
    const keys = c.keys.filter((k) => k[hand] !== undefined).map((k) => ({ t: k.at, p: k[hand] as Vec3 }))
    if (keys.length) chs.forEach((ch, a) => { tracks[ch] = keys.map(({ t, p }) => ({ t, v: (a === 0 ? out : 1) * (p[a] - REST[hand][a]) || 0 })) })
  }
  return { s: c.ms / 1000, tracks }
}

/** and back: a clip made of the sheet, all else about it (how it comes in and goes, its faces, its hands' roll, a hand that's asked) as `base`'s */
export function clipOf(m: Motion, base: Clip): Clip {
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-4
  const times: number[] = []
  const add = (t: number) => { if (!times.some((x) => same(x, t))) times.push(t) }
  for (const keys of Object.values(m.tracks)) for (const k of keys ?? []) add(k.t)
  const asked = HANDS.filter(([hand]) => handAsked(base, hand)).map(([hand]) => hand)
  const extra = base.keys.filter((k) => k.rightRoll !== undefined || k.leftRoll !== undefined || asked.some((h) => k[h] !== undefined))
  for (const k of extra) add(k.at)
  const keys = times.sort((a, b) => a - b).map((at) => {
    const out: { -readonly [K in keyof MotionKey]: MotionKey[K] } = { at }
    for (const [ch, name, way] of LEANS) { const k = m.tracks[ch]?.find((x) => same(x.t, at)); if (k) out[name] = way * k.v || 0 }
    for (const [hand, chs, way] of HANDS) {
      if (asked.includes(hand)) continue
      if (!chs.some((ch) => m.tracks[ch]?.some((x) => same(x.t, at)))) continue
      const [x, y, z] = chs.map((ch) => trackAt(m.tracks[ch] ?? [], at))
      out[hand] = [REST[hand][0] + way * x, REST[hand][1] + y, REST[hand][2] + z]
    }
    const b = extra.find((k) => same(k.at, at))
    if (b) { if (b.rightRoll !== undefined) out.rightRoll = b.rightRoll; if (b.leftRoll !== undefined) out.leftRoll = b.leftRoll; for (const h of asked) if (b[h] !== undefined) out[h] = b[h] }
    return out
  })
  return { ...base, ms: Math.round(m.s * 1000), keys }
}
/** a sheet kept in bounds, as the editor's changes are */
export const tidyGuest = (c: TrackId, keys: readonly Key[]) => tidyTrack(c, keys, GUEST_REACH)
