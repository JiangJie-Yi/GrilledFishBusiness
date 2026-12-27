import { useState, type ReactNode } from 'react'
import { useStore, type RenderCallback } from '@react-three/fiber'

/**
 * (item 1990) One thing going wrong in a frame, and the rest of the shop going on. Every working of the shop's is a frame callback (R3F's useFrame), run one after another, the picture drawn
 * last: one that threw took all those after it with it, and the picture too, every frame from then on (item 1947: a skewer lying in two chunks but marked as five, and at the first bite of it
 * nobody in the shop moved again till the page was loaded anew). Each has its own turn now, whatever the one before it did; what it threw is told as any error is, and, going on, not every frame.
 */
type Fn = RenderCallback
type Ref = { current: Fn; /** its component's own */ raw?: Ref }
type Subscribe = ((ref: Ref, priority: number, store: never) => () => void) & { steady?: boolean }

/** how long till one that goes on failing is told of again (ms) */
export const TOLD_EVERY = 10_000
const OWN = new WeakMap<object, Ref>()
/** the ref a frame callback's run by, `ref` its component's own (render/loopTimes tells whose it is by that one) */
export const steadyRef = (ref: unknown): Ref | undefined => (typeof ref === 'object' && ref !== null ? OWN.get(ref) : undefined)

/** told as any error that nothing caught: the console, and whoever listens for them on the window */
export const tellLater = (e: unknown) => { setTimeout(() => { throw e }) }
/** a teller that's quiet for a while after each */
export function nowAndThen(tell: (e: unknown) => void = tellLater, now: () => number = () => performance.now()) {
  let last = -Infinity
  return (e: unknown) => { const t = now(); if (t - last >= TOLD_EVERY) { last = t; tell(e) } }
}

/** `ref`'s callback (the latest: it's given a new one each time its component's drawn), run so that nothing it throws gets out */
export function steadied(ref: Ref, tell = nowAndThen()): Ref {
  const own: Ref = { raw: ref, current: (state, dt, frame) => { try { ref.current(state, dt, frame) } catch (e) { tell(e) } } }
  OWN.set(ref, own)
  return own
}
/** the canvas's way of taking a frame callback on, each of them steadied */
export function steadySubscribe(subscribe: Subscribe, tell?: () => (e: unknown) => void): Subscribe {
  if (subscribe.steady) return subscribe
  return Object.assign(((ref, priority, store) => subscribe(steadied(ref, tell?.()), priority, store)) as Subscribe, { steady: true })
}

/** round everything in the canvas, before any of it is drawn: what's in it takes its frame callbacks on by the canvas's way as it is then */
export function SteadyLoop({ children }: { children: ReactNode }) {
  const store = useStore()
  useState(() => { const own = store.getState().internal as unknown as { subscribe: Subscribe }; own.subscribe = steadySubscribe(own.subscribe) })
  return children
}
