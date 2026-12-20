// The little name tag that follows the pointer over anything in the room that can be used: what it is, and what pointing and clicking
// (or dragging) it does. Whoever's under the pointer sets it; HoverTip (ui) draws it.
import { useSyncExternalStore } from 'react'
import type * as THREE from 'three'
import { HOVER } from './hoverGlow'
import { cursorOf, lookOff, lookOn, type CursorSet } from './cursors'
import { keep } from '@/game/system/hotKeep'

/** `warn`: a no (no entry, can't be used): its hint in red; `who`: a person's name (dark glass, the name in the speakers' yellow) */
export type Tip = { title: string; hint: string; warn?: boolean; who?: boolean } | null
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const TIP_NOW = keep(import.meta.hot, 'tip', { tip: null as Tip, subs: new Set<() => void>() })
/**
 * What the tag is over, when it's known (the thing pointed at, the camera and the canvas, from the pointer's event): a small thing's tag
 * stands just over its top, not by the pointer, where among the drinks' bottles it lay over the next ones (the owner's); null, by the pointer
 */
export const TIP_AIM: { obj: THREE.Object3D | null; camera: THREE.Camera | null; canvas: HTMLElement | null } = { obj: null, camera: null, canvas: null }
/** note what the tag's for, from a pointer event over it */
export const aimTip = (e: { eventObject?: THREE.Object3D; camera?: THREE.Camera; nativeEvent?: Event }) => {
  TIP_AIM.obj = e.eventObject ?? null
  TIP_AIM.camera = e.camera ?? null
  TIP_AIM.canvas = (e.nativeEvent?.target as HTMLElement | null) ?? null
}
/** whether it's still in the scene (or another's root: a preview's): R3F calls no onPointerOut on what's taken out of it from under the pointer */
const inScene = (o: THREE.Object3D) => {
  let q = o
  while (q.parent) q = q.parent
  return (q as THREE.Scene).isScene === true
}
/**
 * (item 1763) on every move of the pointer (Roasting's, the canvas's own listener: before R3F's for the same move, on the canvas's parent):
 * a tag put up over something since taken out of the scene from under the pointer (a customer gone out of the door, a plate cleared away:
 * R3F calls it no onPointerOut) taken down, and the magnifier it put up with it. The tag had stayed in the air where they'd been, the
 * magnifier over everything after, till something else was pointed at
 */
export const tipSweep = () => {
  const o = TIP_AIM.obj
  if (!o || inScene(o)) return
  TIP_AIM.obj = null
  setTip(null)
  lookOff()
}
/** a word said on a press or a letting go (a no, what came of it): kept up for a while over the tags the pointer's over puts up again every
 * frame (item 642: the basin's own, refreshed each frame while the pointer's over the sink, went over "the basin's full" the frame it was
 * said, never to be read); the pointer leaving, or another word said, takes it down as ever */
let holdTill = 0
export const sayTip = (t: NonNullable<Tip>, ms = 2500) => {
  holdTill = 0
  setTip(t)
  holdTill = performance.now() + ms
}
export const setTip = (t: Tip) => {
  // (the owner carried (items 1103, 1104): nothing under the pointer named, its tag over him; only where he'd be put down (dropTip))
  if (HOVER.carry) return
  showTip(t)
}
/** (items 1103, 1104) the tag for where the one carried would be put down (a waiting bench, the till), or none: the only one put up while
 * they're carried (staff/Boss.tsx) */
export const dropTip = (t: Tip) => showTip(t)
const showTip = (t: Tip) => {
  if (t && holdTill && performance.now() < holdTill && !(t.title === TIP_NOW.tip?.title && t.hint === TIP_NOW.tip?.hint)) return
  if (!t) holdTill = 0
  if (t && HOVER.paused) t = null
  if (!t) TIP_AIM.obj = null
  if (t?.title === TIP_NOW.tip?.title && t?.hint === TIP_NOW.tip?.hint && t?.warn === TIP_NOW.tip?.warn && t?.who === TIP_NOW.tip?.who) return
  TIP_NOW.tip = t
  TIP_NOW.subs.forEach((f) => f())
}
export const useTip = () => useSyncExternalStore((f) => { TIP_NOW.subs.add(f); return () => { TIP_NOW.subs.delete(f) } }, () => TIP_NOW.tip)
/** the pointer a person under it put up over them (scene/FigureHit; item 643): what's behind them, and the kitchen's own pointer set on
 * every move (Roasting), leave it be while it's still that one (the owner's hand over him asleep was put back to the plain arrow 13 ms after
 * it was set, on the next move). By what it is, not a flag: let go of one carried off the pointer, it's put back plain and theirs again */
// (item 1672: the kind of pointer (scene/interact/cursors), not its CSS: an image-set may come back from the style spelt otherwise)
export const FIGURE_CURSOR: { cursor: CursorSet } = { cursor: '' }
/** whether the canvas's pointer is still the one a person put up over them */
export const figureCursorOn = (el: HTMLElement | null) => !!el?.style && !!FIGURE_CURSOR.cursor && cursorOf(el) === FIGURE_CURSOR.cursor
/**
 * A person under the pointer (scene/FigureHit): their name tag; the pointer left the plain arrow (the owner's, 2026-11-12: whatever can only
 * be pointed at, not done anything with, keeps the default cursor: the staff and the customers can't be clicked (a customer was dragged to
 * another stool till item 1350); the owner, when he can be taken up (item 635), gets the open hand from FigureHit). The event's let
 * through: what's behind them (the food on the fire behind the owner) still answers, and its own tag, set after, wins; leaving, it takes
 * down only a person's tag.
 */
export const whoOver = (title: () => string, hint: () => string = () => '') => ({
  onPointerOver: (e: { eventObject?: THREE.Object3D; camera?: THREE.Camera; nativeEvent?: Event }) => {
    if (HOVER.paused) return
    aimTip(e)
    setTip({ title: title(), hint: hint(), who: true })
    // (item 1672: only named, the magnifier; one who can be clicked or taken up has their own over it (scene/people/FigureHit))
    lookOn()
  },
  onPointerOut: (_e?: { nativeEvent?: Event }) => {
    if (HOVER.paused) return
    if (TIP_NOW.tip?.who) setTip(null)
    // (item 1763: no more the pointing hand taken down here: it was a person's own once (item 643's 'pointer' over them), and since they've had
    // the magnifier it took down the hand of whatever stood behind them still under the pointer, a fridge's door, the hood, a switch: the arrow)
    lookOff()
  },
})
/** whether it and everything it hangs from is shown (R3F points at hidden meshes too) */
const shown = (o: THREE.Object3D | null | undefined) => { for (let q = o ?? null; q; q = q.parent) if (!q.visible) return false; return true }
/**
 * A thing only named when pointed at, as bar's nameOver, that may be hidden (item 279: the plates, in stacks drawn only while there are
 * any, hidden otherwise and still taking the pointer): its tag only over what's shown, over a hidden one the pointer goes on to what's
 * behind; leaving, it takes down only its own tag. `hint` may be asked as the pointer comes onto it (a plate's state as it is then), and
 * `title` too (item 1669: a plate with food on it named by its dishes, its own name once they're eaten).
 */
export const shownOver = (title: string | (() => string), hint: string | (() => string)) => {
  let said = typeof title === 'function' ? '' : title
  return {
    onPointerOver: (e: { stopPropagation: () => void; object?: THREE.Object3D; eventObject?: THREE.Object3D; camera?: THREE.Camera; nativeEvent?: Event }) => {
      if (HOVER.paused || !shown(e.object)) return
      e.stopPropagation()
      aimTip(e)
      said = typeof title === 'function' ? title() : title
      setTip({ title: said, hint: typeof hint === 'function' ? hint() : hint })
      // (item 1672: only named, the magnifier)
      lookOn()
    },
    onPointerOut: () => { if (!HOVER.paused && TIP_NOW.tip?.title === said) { setTip(null); lookOff() } },
  }
}
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __tip?: typeof setTip }).__tip = setTip
