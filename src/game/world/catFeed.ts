/**
 * (item 1204, the owner's 「然後新增觸發事件，會有貓咪在門口喵喵叫，老闆都會拿魚去餵食。」) One of the neighbourhood's cats (game/world/strayCats)
 * comes to the door now and then to be fed: it sits on the strip of earth beside the door's way, faces the shop and calls; the owner hears it,
 * takes a sardine from his table and goes out to it, crouches beside it, puts the fish down before it and strokes its head as it eats, and goes
 * back in; it eats, licks itself clean and goes on its way. Only while the shop's shut and he's up at his fire with nothing asked of him (at
 * his fire through business, he's the one turning what's on it; a cat that knows the shop comes when he's free): it calls a while and gives
 * up if he doesn't come. Pure: whether a visit is one (begs), where it sits, where he stands and where the fish goes (begSpot), how often it
 * calls (meowGap), his beats out there (feedBeat), how much of the fish is left as it eats (fishLeft).
 * (Item 1225, the owner's 「超怪，盤子都沒有」: the fish on the bare earth) The fish goes out on a plate (guestbar/catPlate): carried out in
 * both his hands, put down before it, the fish lying on it; he waits by it till it's eaten it all, takes the plate up and carries it back in
 * (feedOn, the take). Called in before he's taken it up, it's left there, and he goes out for it once he's free again (FETCH_ORDER).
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
 * as it eats); (item 1225) the fish on its plate, the plate's middle 0.02 further from him than the fish's was (0.32): his palms on its near
 * rim crouched to it, putting it down and taking it up, the backs of his mittens were 2.4 cm into his belly */
export const STAND_OFF = 0.66, FISH_OFF = 0.3
/** where he crouches and where the fish goes, for one sat at `x` on the strip's line on its side of the door's way (0 the bins'); (item
 * 1225) the plate's middle where the fish's is, the fish lying along it */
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

/** his beats out there (s): crouched down beside it, turned to it; the plate with the fish on it put down before it (let go LET_GO into
 * it); a moment's wait as it gets up and steps to it; its head stroked as it eats (STROKES times); watching it eat, his hands on his knees
 * (item 1225: held till it's eaten it all, feedOn); the plate taken up off the street (in his hands TAKE_AT into it); up again with it */
export const FEED_BEAT = { kneel: 0.6, put: 0.9, wait: 0.7, pet: 3.0, watch: 1.4, take: 0.9, rise: 0.6 }
export type FeedBeat = keyof typeof FEED_BEAT
export const FEED_ORDER: readonly FeedBeat[] = ['kneel', 'put', 'wait', 'pet', 'watch', 'take', 'rise']
/** (item 1225) out only for the plate, left there as he was called in before he'd taken it up: down by it, taken up, up again */
export const FETCH_ORDER: readonly FeedBeat[] = ['kneel', 'take', 'rise']
export const LET_GO = 0.6, TAKE_AT = 0.45
export const STROKES = 3
/** (item 1225) the longest he waits by it past his watch's own (s): it eats it in EAT_S; never this long, but for one that never does */
export const WATCH_MOST = 14
/** the whole of his time out there (s), held for none of it */
export const feedLen = (order = FEED_ORDER) => order.reduce((a, b) => a + FEED_BEAT[b], 0)
/** which beat he's at `t` into it, and how far through it (0..1); past the end, the last at its end */
export function feedBeat(t: number, order = FEED_ORDER): { beat: FeedBeat; k: number } {
  let at = 0
  for (const b of order) {
    if (t < at + FEED_BEAT[b]) return { beat: b, k: Math.max(0, (t - at) / FEED_BEAT[b]) }
    at += FEED_BEAT[b]
  }
  return { beat: order[order.length - 1], k: 1 }
}
/** when a beat begins (s) */
export const beatAt = (beat: FeedBeat, order = FEED_ORDER) => {
  let at = 0
  for (const b of order) { if (b === beat) return at; at += FEED_BEAT[b] }
  return at
}
/** how far down he's crouched (0 stood .. 1): down through the kneel, up through the rise */
export function crouchOf(t: number, order = FEED_ORDER) {
  const { beat, k } = feedBeat(t, order)
  return beat === 'kneel' ? k : beat === 'rise' ? 1 - k : 1
}
/** whether the plate (the fish on it) is out of his hands (put down) `t` into it */
export const fishDown = (t: number) => t >= beatAt('put') + LET_GO * FEED_BEAT.put
/** (item 1225) whether the plate's back in his hands (taken up off the street) `t` into his beats */
export const plateUp = (t: number, order = FEED_ORDER) => t >= beatAt('take', order) + TAKE_AT * FEED_BEAT.take
/** (item 1225) his beats on `dt` from `t`: held at his watch's end till it's eaten it all (`done`: or it's gone, or he's waited WATCH_MOST) */
export function feedOn(t: number, dt: number, done: boolean, order = FEED_ORDER) {
  const end = beatAt('take', order)
  if (done || t > end || !order.includes('watch')) return t + dt
  return Math.min(end, t + dt)
}

/**
 * (items 1226, 1306, the owner's 「老闆也沒講甚麼話，不夠生動」「老闆會說貓咪好可愛之類的話，然後冒愛心」) what he says to it, in turn: as he
 * puts the plate down (let go of it); as he strokes it, a fond word (his hearts up; its head pushed up into his hand, its hearts up); as he
 * watches it eat (half the fish gone, or a while into his watch); as he gets up to go. Only out to feed it (not out for the plate alone);
 * one at a time, each once: jumped on past one (the cat gone, he's called), only the latest of those due is said
 */
export type FeedTalk = 'put' | 'pet' | 'watch' | 'bye'
export const FEED_TALK: readonly FeedTalk[] = ['put', 'pet', 'watch', 'bye']
/** (items 1226, 1306) how far into his first stroke he says his fond word (s), and into his watch at the latest his next (s) */
export const PET_SAY = 0.3, WATCH_SAY = 1.5
const talkDue = (k: FeedTalk, t: number, eaten: number) =>
  k === 'put' ? t >= beatAt('put') + LET_GO * FEED_BEAT.put
    : k === 'pet' ? t >= beatAt('pet') + PET_SAY
      : k === 'watch' ? t >= beatAt('watch') && (eaten >= 0.5 || t >= beatAt('watch') + WATCH_SAY)
        : t >= beatAt('rise')
/** (items 1226, 1306) his next word to it `t` into his beats, `said` of FEED_TALK said so far, `eaten` of the fish gone: which, and how
 * many are said with it; none due, null */
export function feedTalkDue(t: number, said: number, eaten: number, order = FEED_ORDER): { kind: FeedTalk; said: number } | null {
  if (order !== FEED_ORDER) return null
  let due = -1
  for (let i = said; i < FEED_TALK.length; i++) if (talkDue(FEED_TALK[i], t, eaten)) due = i
  return due < 0 ? null : { kind: FEED_TALK[due], said: due + 1 }
}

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
