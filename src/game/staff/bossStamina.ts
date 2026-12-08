// The owner's stamina (item 444, the owner's, 2026-11-21: 「老闆也有體力值，累了也會在一樓打地舖睡」): he tires as his staff do, at his fire
// through the shop's hours, and rests with it shut; and the nights he's worn out, he doesn't make it up the stair: he lays a futon down on
// the shop's floor at its foot, by the staff's door, and sleeps there till he's rested (or he's wanted: the shop opening, his fire), then
// folds it away. Pure: the 3D (Boss, the futon) and the page (App's ticking, the office's bar) take it from here.
import { IDLE_TIRE, LATE_TIRE, TIRED_AT, restPerHour, tirePerHour } from '@/data/staff'

/** his own stamina, on his staff's scale: a cook used to long nights (tirePerHour: 8.4 fatigue an hour at it) */
export const BOSS_STAMINA = 80
/** how tired he is (fatigue, 0..100) as the shop's shut, from which he lays his futon down on the shop's floor instead of going up */
export const FUTON_AT = 70
/** asleep on it, the fatigue he sheds an hour (the game's): more than resting awake (restPerHour, 12) */
export const FUTON_REST = 16
/** rested enough to get up off it of his own accord */
export const WAKE_AT = 20

/** his fatigue after `hours` (the game's) at his fire with the shop open: busy (something on the fire, someone waiting for it) at his full
 * rate, standing by at a fifth of it (as his staff do, data/staff's IDLE_TIRE), faster in the deep night (LATE_TIRE) */
export function bossTire(fatigue: number, hours: number, busy: boolean, late: boolean) {
  const rate = tirePerHour({ stamina: BOSS_STAMINA }) * (busy ? 1 : IDLE_TIRE) * (late ? LATE_TIRE : 1)
  return Math.min(100, fatigue + rate * hours)
}
/** his fatigue after `hours` with the shop shut: asleep on the futon (FUTON_REST), else resting as his staff do (restPerHour) */
export function bossRest(fatigue: number, hours: number, asleep: boolean) {
  return Math.max(0, fatigue - (asleep ? FUTON_REST : restPerHour) * hours)
}
/** worn out: as his staff are past TIRED_AT (shown by him, and on the office's bar) */
export const bossWorn = (fatigue: number) => fatigue >= TIRED_AT
/** as the shop's shut: lays his futon down here (too tired for the stair) */
export const sleepsDown = (fatigue: number) => fatigue >= FUTON_AT
/** asleep on it: gets up, rested enough, or wanted (the shop opening, or the player at his fire) */
export const wakesUp = (fatigue: number, wanted: boolean) => wanted || fatigue <= WAKE_AT

/** laying it down and getting in (s): the mattress unrolled from its fold, the pillow put at its head, lying down onto it, the quilt pulled
 * over; then asleep */
// (items 1110, 1111: lying down sat down first, then back; getting up the legs drawn in under him: each a breath longer, 1.0 and 0.7 they were)
export const LAY_S = { unroll: 1.4, pillow: 0.5, lie: 1.5, cover: 0.9 }
export type LayPhase = 'unroll' | 'pillow' | 'lie' | 'cover' | 'asleep'
/** where in laying it down he is, `t` seconds after he's reached its place: the phase, and how far through it (0..1) */
export function layBeat(t: number): { phase: LayPhase; k: number } {
  let left = t
  for (const phase of ['unroll', 'pillow', 'lie', 'cover'] as const) {
    if (left < LAY_S[phase]) return { phase, k: Math.max(0, left / LAY_S[phase]) }
    left -= LAY_S[phase]
  }
  return { phase: 'asleep', k: 1 }
}
/** getting up and putting it away (s): the quilt thrown back as he sits up, on his feet, the quilt and the mattress folded and the pillow on
 * them, carried off out of the way; then done */
export const RISE_S = { sit: 0.9, stand: 1.0, fold: 1.6 }
export type RisePhase = 'sit' | 'stand' | 'fold' | 'done'
export function riseBeat(t: number): { phase: RisePhase; k: number } {
  let left = t
  for (const phase of ['sit', 'stand', 'fold'] as const) {
    if (left < RISE_S[phase]) return { phase, k: Math.max(0, left / RISE_S[phase]) }
    left -= RISE_S[phase]
  }
  return { phase: 'done', k: 1 }
}
/**
 * (item 750, the owner's 「一直搖老闆，面部會掙扎，坐臥醒後3秒沒給它指令就會睡回去」) shaken awake with nothing to get up for: WAKE_SHAKES shakes,
 * each within SHAKE_GAP_MS of the last, sit him up (fewer, he screws his face up and sleeps on); sat up awake, he waits AWAKE_WAIT_MS for a
 * word (a click on him, or the shop wanting him) before he lies back down
 */
export const WAKE_SHAKES = 3
export const SHAKE_GAP_MS = 1600
export const AWAKE_WAIT_MS = 3000
/** the shakes' count with one more at `now`: on from the last if it came within SHAKE_GAP_MS of it, else this one the first */
export const shaken = (n: number, lastAt: number, now: number) => (now - lastAt <= SHAKE_GAP_MS ? n + 1 : 1)
/** shaken enough to sit up */
export const shakenAwake = (n: number) => n >= WAKE_SHAKES
/** sat up awake since `awakeAt`: lies back down, nothing asked of him for AWAKE_WAIT_MS */
export const sleepsAgain = (awakeAt: number, now: number, asked: boolean) => !asked && now - awakeAt >= AWAKE_WAIT_MS
/** lying back down from sitting up (s): down onto his back, the quilt pulled up over him; then asleep */
export const RELIE_S = { lie: 0.9, cover: 0.7 }
export type ReliePhase = 'lie' | 'cover' | 'asleep'
export function relieBeat(t: number): { phase: ReliePhase; k: number } {
  let left = t
  for (const phase of ['lie', 'cover'] as const) {
    if (left < RELIE_S[phase]) return { phase, k: Math.max(0, left / RELIE_S[phase]) }
    left -= RELIE_S[phase]
  }
  return { phase: 'asleep', k: 1 }
}
/** how long laying it down takes, all told, and getting up */
export const LAY_TOTAL = LAY_S.unroll + LAY_S.pillow + LAY_S.lie + LAY_S.cover
export const RISE_TOTAL = RISE_S.sit + RISE_S.stand + RISE_S.fold

/**
 * (item 1343, the owner's 「起床衣服都沒換直接變工作服?」) his morning off his futon, in the nightwear he went to bed in after his bath
 * (game/staff/dormBath): sat up, on his feet and folding it in it still; then to the staff's door ('toDoor') and through it to the stair's
 * foot behind it, out of sight, where he changes ('change'); out again in his day's clothes ('out'), the knot of his tenugui pulled tight
 * behind his head before the room ('tie'); then on (the shrine of a morning, or his fire). In his clothes already (no bath that night), he
 * goes straight on from the fold, as before
 */
export type MorningBeat = 'sit' | 'stand' | 'fold' | 'toDoor' | 'change' | 'out' | 'tie'
/** whether he's in his nightwear at a beat of his morning (`nightwear`: he went to bed in it): till he's behind the staff's door */
export const nightwearAt = (beat: MorningBeat, nightwear: boolean) => nightwear && (beat === 'sit' || beat === 'stand' || beat === 'fold' || beat === 'toDoor')
/** how long he's behind the door changing, and tying his tenugui out before it (s); wanted (the shop opening, the player at his fire), each
 * quicker, nothing left out */
export const DRESS_S = { change: 4.5, tie: 1.7 }, DRESS_RUSH_S = { change: 2, tie: 0.9 }
export const changeS = (rush: boolean) => (rush ? DRESS_RUSH_S : DRESS_S).change
export const tieS = (rush: boolean) => (rush ? DRESS_RUSH_S : DRESS_S).tie
/** the tie's beats, of the whole of it: his hands up his head's sides and round to its knot behind ('up'); the knot pulled tight twice, the
 * hands drawn apart and in again ('tug'); down his front smoothing his apron ('smooth'); back to his sides ('down') */
export const TIE_BEATS = { up: 0.3, tug: 0.36, smooth: 0.2, down: 0.14 }
export type TiePhase = keyof typeof TIE_BEATS
/** where in the tie he is, `k` through it (0..1): the beat, how far through that (0..1), and how far apart his hands are drawn at the knot
 * (0 together on it .. 1 drawn out: twice in the tug, a quick pull and back) */
export function tieBeat(k: number): { phase: TiePhase; u: number; apart: number } {
  if (k >= 1) return { phase: 'down', u: 1, apart: 0 }
  let left = Math.max(0, k)
  for (const phase of ['up', 'tug', 'smooth'] as const) {
    if (left < TIE_BEATS[phase]) {
      const u = left / TIE_BEATS[phase]
      return { phase, u, apart: phase === 'tug' ? Math.sin(u * 2 * Math.PI) ** 2 : 0 }
    }
    left -= TIE_BEATS[phase]
  }
  return { phase: 'down', u: Math.min(1, left / TIE_BEATS.down), apart: 0 }
}

/** the owner's body, shared by the page and the 3D: his fatigue (App ticks it), and where he is with his futon (Boss: 'off' up and about,
 * 'going' to its place, 'laying' it down and getting in, 'asleep', 'rising' and putting it away), since when (performance.now), and how far
 * through the walk there he is (0..1) */
export const BOSS_BODY = { fatigue: 0, bed: 'off' as 'off' | 'going' | 'laying' | 'asleep' | 'rising', since: 0 }
export { TIRED_AT }
