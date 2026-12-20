import { useSyncExternalStore } from 'react'
import { LIGHTS_DEFAULT, lightOn, readLights, switchLights, writeLights, type Circuit, type RoomLights } from '@/game/world/roomLights'
import { keep } from '@/game/system/hotKeep'

/** the shop's lights (its wall switches: the room's and the door lanterns' by the way in, each toilet's by its door), kept in the browser:
 * whoever draws a lamp or the room's light follows them */
const KEY = 'jgs-lights-1'
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const LIGHTS_NOW = keep(import.meta.hot, 'lights', {
  state: (() => { try { return readLights(localStorage.getItem(KEY)) } catch { return { ...LIGHTS_DEFAULT, wc: { ...LIGHTS_DEFAULT.wc } } } })() as RoomLights,
  subs: new Set<() => void>(),
})
export const getLights = () => LIGHTS_NOW.state
export function pressLightSwitch(c: Circuit = 'room') {
  LIGHTS_NOW.state = switchLights(LIGHTS_NOW.state, c)
  try { localStorage.setItem(KEY, writeLights(LIGHTS_NOW.state)) } catch { /* (not kept) */ }
  LIGHTS_NOW.subs.forEach((f) => f())
}
/** a switch set on or off by the shop itself (the door's lanterns lit at opening, put out at its last order): as pressed, if it isn't already */
export function setLightSwitch(c: Circuit, on: boolean) {
  if (lightOn(LIGHTS_NOW.state, c) !== on) pressLightSwitch(c)
}
export const onLights = (f: () => void) => { LIGHTS_NOW.subs.add(f); return () => { LIGHTS_NOW.subs.delete(f) } }
export const useLights = () => useSyncExternalStore(onLights, getLights)
// (in development, to be pressed from the console or a test: the app's own copy of the switch)
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __lights?: unknown }).__lights = { get: getLights, press: pressLightSwitch }
