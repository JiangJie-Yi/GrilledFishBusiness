import { frameStep } from '@/game/system/framePace'

/**
 * How fast the game runs (1, or 2 with the ×2 button; 0 while it's paused: developer mode during business, the owner's): the 3D scene's
 * clock (FramePacer) and the shop's own timers all go this many times faster, or stand still.
 */
export const GAME_SPEED = { value: 1 }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __gameSpeed: GAME_SPEED })
/** whether the game's standing still just now */
export const paused = () => GAME_SPEED.value === 0
/** a frame's step of the game's time as figures and timers take it (game/framePace frameStep, at the game's speed) */
export const tick = (dt: number) => frameStep(dt, GAME_SPEED.value)
/** (item 1833) a watch on the wall's clock that stops while the game stands still (its editor open, the day's sheet up, a phone's card over the shop): `gone`
 * how long (ms) since it was started, or `again`; asked every so often, the time since the last asking counted by how the game is now */
export function gameWatch() {
  let gone = 0, last = performance.now()
  return {
    gone: () => { const now = performance.now(); if (!paused()) gone += now - last; last = now; return gone },
    again: () => { gone = 0; last = performance.now() },
  }
}
const FACES = gameWatch()
/** (item 1855) the faces' own clock (s): the wall's, still while the game stands still. By the shop's clock a blink at x2 was over in a twelfth of a
 * second, its eyes shut for two frames: hardly anyone was ever seen to blink */
export const faceTime = () => FACES.gone() / 1000
