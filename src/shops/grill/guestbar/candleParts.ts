// The stone lantern's candle (item 1365): what its lantern (stoneLantern.tsx) and the owner's round out to light it (lanternRound.tsx) share:
// where it stands lit or waiting, how far through his beats at it he is, its window in the world, and the flame both the candle and his
// match burn with
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { CANDLE_KEY, readLitFor } from '@/game/world/stoneCandle'

export const STONE_CANDLE = keep(import.meta.hot, 'STONE_CANDLE', {
  /** the night it was last lit for (game/world/stoneCandle's nightOf; null: not since it was put in), kept in the browser (CANDLE_KEY) */
  litFor: null as number | null,
  read: false,
  /** how far through his beats at it he is (game seconds, stoneCandle's lightBeat), -1 while he's not at it */
  beatT: -1,
  /** (in development) sent out now if he's free at all, whatever the moment's like (the time, his fire) */
  force: false,
  /** (item 1383) the kitchen puts nothing more on his fire (Roasting's runChef): kept waiting too long with the doors open, the fire let
   * clear for him to go, and while he's out at it (game/world/stoneCandle's holdsFire; lanternRound.tsx keeps it) */
  holdFire: false,
  /** its window, the world's, kept by the lantern each frame it's drawn (`ok` once it has been): its middle (on the paper), which way it looks
   * out (level) and along it toward the free edge of its little door (level), the door's free edge (its middle, as it swings), the wick */
  win: { ok: false, mid: new THREE.Vector3(), out: new THREE.Vector3(), side: new THREE.Vector3(), edge: new THREE.Vector3(), wick: new THREE.Vector3() },
})
if (!STONE_CANDLE.read && typeof localStorage !== 'undefined') {
  STONE_CANDLE.read = true
  try { STONE_CANDLE.litFor = readLitFor(localStorage.getItem(CANDLE_KEY)) } catch { /* (storage blocked: not lit) */ }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __stoneCandle: STONE_CANDLE })

/** lit for the night `night`: kept, a reload finds it burning */
export function candleLit(night: number) {
  STONE_CANDLE.litFor = night
  try { localStorage.setItem(CANDLE_KEY, String(night)) } catch { /* (storage blocked) */ }
}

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
