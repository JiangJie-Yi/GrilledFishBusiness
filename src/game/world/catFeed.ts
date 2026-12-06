/**
 * (item 1204, the owner's 「然後新增觸發事件，會有貓咪在門口喵喵叫，老闆都會拿魚去餵食。」) One of the neighbourhood's cats (game/world/strayCats)
 * comes to the door now and then to be fed: it sits on the strip of earth beside the door's way, faces the shop and calls; the owner hears it,
 * takes a sardine from his table and goes out to it, crouches beside it, puts the fish down before it and strokes its head as it eats, and goes
 * back in; it eats, licks itself clean and goes on its way. Only while the shop's shut and he's up at his fire with nothing asked of him (at
 * his fire through business, he's the one turning what's on it; a cat that knows the shop comes when he's free): it calls a while and gives
 * up if he doesn't come. Pure: whether a visit is one (begs), where it sits, where he stands and where the fish goes (begSpot), how often it
 * calls (meowGap), his beats out there (feedBeat), how much of the fish is left as it eats (fishLeft).
 */

/** of the visits that come while he's free, how many come to be fed (the rest pass by as before: two or three a day while the shop's shut) */
export const BEG_SHARE = 0.5
/** whether a visit's one come to be fed: only while he could come out to it (`free`), and then half of them */
export const begs = (free: boolean, r: number) => free && r < BEG_SHARE

/** how long it calls at the door before it gives up and goes on (s, the game's pace) */
export const BEG_WAIT = 75
/** how long between its calls (s, at least and at most): a call every few seconds sat waiting; quicker once it sees him coming */
export const MEOW_GAP: [number, number] = [2.6, 4.8]
export const MEOW_GAP_SEEN: [number, number] = [1.2, 2.0]
export const meowGap = (seen: boolean, r: number) => {
  const [a, b] = seen ? MEOW_GAP_SEEN : MEOW_GAP
  return a + Math.min(1, Math.max(0, r)) * (b - a)
}

/**
 * Where it sits to call (the street's frame, game/world/strayCats' CatStreet: x along the front, z out to the street): on the strip's line
 * (`laneZ`), on the side of the door's way it came from, `off` past that side's edge; where he crouches to it, toward the door's way along
 * the strip (`stand`: he comes out of the door and along the strip to it, facing it); and where the fish goes down between them (`fish`, its
 * middle: lying along the strip, its head toward the cat, a step before it as it gets up to it)
 */
/** how far past the door's way's edge it sits (the street's units: the door's way 1.24 wide; at 0.38, where one sits to look in, he'd have
 * crouched in the door's way's middle) */
export const BEG_OFF: [number, number] = [0.66, 0.76]
/** how far from it he stands, and the fish's middle from it (the street's units: his round body 0.225 from his middle to his belly, the fish
 * 0.18 long; the fish's tail 0.07 before his belly, its head a cat's step before its nose as it sits, his hand from his crouch on its back
 * as it eats) */
export const STAND_OFF = 0.66, FISH_OFF = 0.32
/** where he crouches and where the fish goes, for one sat at `x` on the strip's line on its side of the door's way (0 the bins') */
export function besideCat(x: number, laneZ: number, side: 0 | 1) {
  const k = side === 0 ? 1 : -1
  return { stand: { x: x + k * STAND_OFF, z: laneZ }, fish: { x: x + k * FISH_OFF, z: laneZ } }
}
// (and never out past the straight of the front (`ends`: its corners rounded onto the side strips): on the door's far side the building's
// corner is 0.61 past the door's way's edge, the cat there short of its spot by as much, him nearer the door's way)
export function begSpot(door: [number, number], laneZ: number, side: 0 | 1, r: number, ends: [number, number] = [-Infinity, Infinity]) {
  const off = BEG_OFF[0] + Math.min(1, Math.max(0, r)) * (BEG_OFF[1] - BEG_OFF[0])
  const x = Math.min(ends[1], Math.max(ends[0], side === 0 ? door[0] - off : door[1] + off))
  return { cat: { x, z: laneZ }, ...besideCat(x, laneZ, side) }
}

/** his beats out there (s): crouched down beside it, turned to it; the fish put down before it (let go LET_GO into it); a moment's wait as
 * it gets up and steps to it; its head stroked as it eats (STROKES times); watching it eat, his hands on his knees; up again */
export const FEED_BEAT = { kneel: 0.6, put: 0.9, wait: 0.7, pet: 3.0, watch: 1.4, rise: 0.6 }
export type FeedBeat = keyof typeof FEED_BEAT
export const FEED_ORDER: readonly FeedBeat[] = ['kneel', 'put', 'wait', 'pet', 'watch', 'rise']
export const LET_GO = 0.6
export const STROKES = 3
/** the whole of his time out there (s) */
export const feedLen = () => FEED_ORDER.reduce((a, b) => a + FEED_BEAT[b], 0)
/** which beat he's at `t` into it, and how far through it (0..1); past the end, the last at its end */
export function feedBeat(t: number): { beat: FeedBeat; k: number } {
  let at = 0
  for (const b of FEED_ORDER) {
    if (t < at + FEED_BEAT[b]) return { beat: b, k: Math.max(0, (t - at) / FEED_BEAT[b]) }
    at += FEED_BEAT[b]
  }
  return { beat: 'rise', k: 1 }
}
/** when a beat begins (s) */
export const beatAt = (beat: FeedBeat) => {
  let at = 0
  for (const b of FEED_ORDER) { if (b === beat) return at; at += FEED_BEAT[b] }
  return at
}
/** how far down he's crouched (0 stood .. 1): down through the kneel, up through the rise */
export function crouchOf(t: number) {
  const { beat, k } = feedBeat(t)
  return beat === 'kneel' ? k : beat === 'rise' ? 1 - k : 1
}
/** whether the fish is out of his hand (put down) `t` into it */
export const fishDown = (t: number) => t >= beatAt('put') + LET_GO * FEED_BEAT.put

/** how long it takes over the fish (s), and licking itself clean after */
export const EAT_S = 9, LICK_S = 4
/** how much of the fish is left (1 whole .. 0 gone) as it's eaten (0 .. 1) */
export const fishLeft = (eaten: number) => Math.min(1, Math.max(0, 1 - eaten))

/** what the cat's at, called to be fed: calling (sat, facing the shop), up to meet him (he's out and near), stepping to the fish once it's down,
 * eating it, licking itself clean after; or given up (he never came) */
export type BegStage = 'call' | 'greet' | 'step' | 'eat' | 'lick' | 'done'
/** its next stage, by what's happened: `waited` s calling, `near` him out and near it, `down` the fish put down, `eaten` how much of it's
 * gone, `licked` s licking */
export function begNext(st: BegStage, w: { waited: number; near: boolean; coming: boolean; down: boolean; stepped: boolean; eaten: number; licked: number }): BegStage {
  if (st === 'call' || st === 'greet') {
    if (w.down) return 'step'
    if (w.near) return 'greet'
    if (!w.coming && w.waited >= BEG_WAIT) return 'done'
    return 'call'
  }
  if (st === 'step') return w.stepped ? 'eat' : 'step'
  if (st === 'eat') return w.eaten >= 1 ? 'lick' : 'eat'
  if (st === 'lick') return w.licked >= LICK_S ? 'done' : 'lick'
  return 'done'
}
