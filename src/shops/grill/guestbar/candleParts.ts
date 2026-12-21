// The stone lantern's candle (item 1365): what its lantern (stoneLantern.tsx) and the owner's round out to light it (lanternRound.tsx) share:
// where it stands lit or waiting, how far through his beats at it he is, its window in the world, and the flame both the candle and his
// match burn with; (item 1388) the candle as long as it's burnt, the player's own hand at it, the match his hand and the player's hold;
// (item 1652) his beats (a candle to change or not), the hand's lighting from the lantern's own matchbox;
// (item 1782) how his round out to it stands, for the lantern to know whose a click at it is, and his round let go of;
// (item 1811) the player's asking him for a new candle, which he fetches from the stock room (none kept in the lantern now)
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import {
  CANDLE_KEY, HAND_OPEN, LIGHT_BEATS, NEW_CANDLE, ROUND_QUIET, ROUND_REST_MS, readCandle, roundStuck, writeCandle, type Beats, type Candle,
  type RoundStage, type RoundWatch,
} from '@/game/world/stoneCandle'
import { keepsInSave } from '@/game/system/savePoint'
import { keptText } from '@/ui/kit/saveStore'
import { GATE_TURNS, gatesLeft } from '@/game/staff/gateTurn'
import { CAT_PET, OWNER_OUT, ownerAway } from '@/shops/grill/bar'

export const STONE_CANDLE = keep(import.meta.hot, 'STONE_CANDLE', {
  /** (item 1388) the candle in it: how much of a new one's left as it was lit (or now, out), when, and the night it was last seen to
   * (game/world/stoneCandle's Candle; item 1365 kept the night it was lit for), kept in the browser (CANDLE_KEY) */
  candle: { ...NEW_CANDLE } as Candle,
  /** whether it's been read from the browser (a hot update's handed-on state from before item 1388 has `read` and not this: read again) */
  candleRead: false,
  /** how far through his beats at it he is (game seconds, stoneCandle's lightBeat), -1 while he's not at it */
  beatT: -1,
  /** (item 1388) whether he's put a new one in on this round (what was left wouldn't burn till daybreak: stoneCandle's wantsNew; item
   * 1652: and there's a spare to put in: lightPlan) */
  fresh: false,
  /** (item 1652) his beats on this round: LIGHT_FRESH with a candle to change first, LIGHT_BEATS without */
  beats: LIGHT_BEATS as Beats,
  /** (item 1388) the player's own hand at it (a click at the lantern, stoneLantern.tsx): how far through its beats (real seconds; -1 not at
   * it), which (stoneCandle's HAND_OPEN, HAND_LIGHT, HAND_SNUFF), whether it's putting it out and how much of its flame there was to pinch
   * out, the sounds of its beats made (1 the door opened, 2 the match struck, 4 the door shut, 8 the flame pinched; item 1652: 16 the
   * drawer slid out, 32 pushed back in, 64 the box set down), whether it's lit or out yet */
  hand: { t: -1, beats: HAND_OPEN as Beats, snuff: false, flame: 1, heard: 0, done: false },
  /** (item 1652) the hand's lighting: what it's taken from stock yet (1 a match); how long its matchbox still shakes (one clicked, or an
   * empty one: seconds) */
  took: 0,
  rattle: 0,
  /** (item 1652) the night the owner last said there was nothing to light it with (once a night: lanternRound.tsx) */
  lackNight: -1,
  /** (item 1652) the spent match laid on its floor (tidied away once the door's shut) */
  spent: false,
  /** (item 1811) the player's asked him for a new candle (a click at the burnt-down one): he goes for one to the stock room and changes it
   * (lanternRound.tsx) */
  ask: false,
  /** (item 1811, the world's) where a candle's foot is as his hands hold it at the window: the old one's stub in his left, the new one in his
   * right (lanternRound.tsx, each frame of the swap); how high the stub is (the lantern's units); how big one of its units is (the lantern's, each frame) */
  palm: { stub: new THREE.Vector3(), spare: new THREE.Vector3(), stubH: 0, k: 1 },
  /** (in development) sent out now if he's free at all, whatever the moment's like (the time, his fire) */
  force: false,
  /** (item 1383) the kitchen puts nothing more on his fire (Roasting's runChef): kept waiting too long with the doors open, the fire let
   * clear for him to go, and while he's out at it (game/world/stoneCandle's holdsFire; lanternRound.tsx keeps it) */
  holdFire: false,
  /** its window, the world's, kept by the lantern each frame it's drawn (`ok` once it has been): its middle (on the paper), which way it looks
   * out (level) and along it toward the free edge of its little door (level), the door's free edge (its middle, as it swings), the wick */
  win: { ok: false, mid: new THREE.Vector3(), out: new THREE.Vector3(), side: new THREE.Vector3(), edge: new THREE.Vector3(), wick: new THREE.Vector3() },
  /** (item 1782) his round out to it as lanternRound.tsx last left it, each of its frames: its stage (game/world/stoneCandle's RoundStage),
   * how long it's been under way (game seconds); the lantern's frames counted (stoneLantern.tsx), and which of them his round's was last
   * heard of in (none for ROUND_QUIET of them: none's going) */
  round: 'none' as RoundStage,
  roundAge: 0,
  /** (item 1811) whether that round goes by the stock room for a new candle */
  roundFetch: false,
  frames: 0,
  roundFrame: 0,
  /** (item 1782) the player's click at it while he's on his way out to it (the hand's at it): he's to turn back (lanternRound.tsx) */
  recall: false,
  /** (item 1782) how many times his round's been let go of (letGoRound: a round still going, dropped as it sees this move on), and till when
   * he's not to set out to it again (performance.now()'s ms) */
  letGo: 0,
  restUntil: 0,
})
if (!STONE_CANDLE.candleRead && typeof localStorage !== 'undefined') {
  STONE_CANDLE.candleRead = true
  try { STONE_CANDLE.candle = readCandle(keptText(CANDLE_KEY)) } catch { /* (storage blocked: a new one, not lit) */ }
}
// (item 1671: kept at the save points with the rest of the game (game/system/savePoint), not as it's lit, put out or put in new)
keepsInSave(CANDLE_KEY, () => writeCandle(STONE_CANDLE.candle))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stoneCandle: STONE_CANDLE })

/** (item 1388) the candle as it is now (lit, put out, a new one put in): kept (item 1671: at the next save point), a reload finds it so, as
 * short as it's burnt */
export function setCandle(c: Candle) {
  STONE_CANDLE.candle = c
}

/** (item 1782) his id among those walking, on his round out to it (lanternRound.tsx): the bar's gate's turns kept for him by it */
export const LANTERN_WALKER = 'owner-lantern'
/**
 * (item 1782) His round out to it let go of (game/world/stoneCandle's roundStuck: held up somewhere for good, or something of a round left
 * holding him out with none going): he's no longer out for it (his own figure back at his place, the kitchen no longer waiting on him), his
 * beats at it off, the bar's gate and a cat no longer kept for him (a customer's on their way to it: theirs still), not out to it again for
 * ROUND_REST_MS. A round still going drops at its next frame (lanternRound.tsx sees `letGo` move on)
 */
export function letGoRound(now: number) {
  ownerAway('lantern', false)
  STONE_CANDLE.beatT = -1
  STONE_CANDLE.fresh = false
  STONE_CANDLE.beats = LIGHT_BEATS
  STONE_CANDLE.holdFire = false
  STONE_CANDLE.recall = false
  STONE_CANDLE.ask = false
  STONE_CANDLE.round = 'none'
  STONE_CANDLE.letGo++
  STONE_CANDLE.restUntil = now + ROUND_REST_MS
  gatesLeft(GATE_TURNS, LANTERN_WALKER)
  if (CAT_PET.coming && CAT_PET.guest < 0) CAT_PET.coming = false
}
/** (item 1782) how his round out to it stands, as the lantern knows it: as lanternRound.tsx last left it while its frames are still heard of
 * (within ROUND_QUIET of the lantern's); none, else */
export const roundNow = (): RoundStage => (STONE_CANDLE.frames - STONE_CANDLE.roundFrame <= ROUND_QUIET ? STONE_CANDLE.round : 'none')
/** (item 1782) what's known of his round just now, as the lantern knows it (one, filled anew each time: nothing made a frame) */
const WATCH: RoundWatch = { stage: 'none', age: 0, quiet: 0, out: false, beats: false, fetch: false }
export function roundWatch(): RoundWatch {
  WATCH.stage = STONE_CANDLE.round
  WATCH.age = STONE_CANDLE.roundAge
  WATCH.quiet = STONE_CANDLE.frames - STONE_CANDLE.roundFrame
  WATCH.out = OWNER_OUT.by === 'lantern'
  WATCH.beats = STONE_CANDLE.beatT >= 0
  WATCH.fetch = STONE_CANDLE.roundFetch
  return WATCH
}
/** (item 1782) something of his round left holding him out, or his beats on, with none going (stoneCandle's roundStuck 'gone'): let go of,
 * as the lantern finds it so (each of its frames, and as it's clicked); whether it was */
export function letGoIfGone(now: number) {
  if (roundStuck(roundWatch()) !== 'gone') return false
  letGoRound(now)
  return true
}

/** (the world's, item 1365) the match, a long one (an altar's), its stick pale and its head dark, shared: his (lanternRound.tsx) and, item
 * 1388, the player's hand's (stoneLantern.tsx) */
export const MATCH_LEN = 0.28
export const STICK_GEO = new THREE.BoxGeometry(0.007, 0.007, MATCH_LEN).translate(0, 0, MATCH_LEN / 2)
export const STICK_MAT = new THREE.MeshToonMaterial({ color: '#e4c896' })
export const HEAD_GEO = new THREE.BoxGeometry(0.012, 0.012, 0.016).translate(0, 0, MATCH_LEN)
export const HEAD_MAT = new THREE.MeshToonMaterial({ color: '#5e1d16' })
/** (item 1388) the thread of smoke off a wick blown out, and off a match shaken out: a grey, see-through, fading as it goes up */
export const WISP_MAT = new THREE.MeshBasicMaterial({ color: '#b9b2a8', transparent: true, opacity: 0, depthWrite: false })

/** a small flame, 1 high and about 0.42 across at its widest (its own frame, its foot at 0): a teardrop turned about its height, 8 round,
 * its top drawn to a point; lit by nothing (MeshBasic), so no shading to spot. Shared, never let go */
export const FLAME_GEO = (() => {
  const g = new THREE.LatheGeometry([0, 0.12, 0.3, 0.5, 0.72, 1].map((y, i) => new THREE.Vector2([0.001, 0.17, 0.21, 0.18, 0.1, 0.001][i], y)), 8)
  g.computeBoundingSphere()
  return g
})()
/** its colour: a warm yellow, not toned down (it's the brightest thing about it) */
export const FLAME_MAT = new THREE.MeshBasicMaterial({ color: '#ffcf6b', toneMapped: false })
/** its core: paler, a little smaller inside it */
export const FLAME_CORE_MAT = new THREE.MeshBasicMaterial({ color: '#fff4cf', toneMapped: false })

/** how a small flame's drawn just now: its height and width shares (about 1), and its lean (radians), on its own beat (`seed`) */
export function flicker(t: number, seed: number, out: { h: number; w: number; lean: number }) {
  out.h = 1 + 0.08 * Math.sin(t * 9.1 + seed) + 0.05 * Math.sin(t * 23.7 + seed * 2.3)
  out.w = 1 - 0.05 * Math.sin(t * 9.1 + seed) + 0.03 * Math.sin(t * 17.3 + seed)
  out.lean = 0.06 * Math.sin(t * 3.3 + seed * 1.7) + 0.03 * Math.sin(t * 11.9 + seed)
  return out
}
