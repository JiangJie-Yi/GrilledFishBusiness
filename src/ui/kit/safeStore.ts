// (item 2013) The safe upstairs opened to look into: a click on it (shops/grill/rooms/DormRoom) has its door opened, and, the door open, its panel shown
// (ui/panels/SafeBox); the panel put away, the door's shut again. What's in it is told by the room as it changes; how it's been laid out lasts till the
// page is closed, nothing of it kept in the save.
import { useSyncExternalStore } from 'react'
import type { Spot } from '@/game/play/stash'
import { keep } from '@/game/system/hotKeep'

type Safe = { step: 'shut' | 'opening' | 'open'; held: number; lies: Readonly<Record<string, { at?: Spot }>> }
const STORE = keep(import.meta.hot, 'safe-2013', { now: { step: 'shut', held: 0, lies: {} } as Safe, subs: new Set<() => void>() })
const set = (b: Partial<Safe>) => { STORE.now = { ...STORE.now, ...b }; STORE.subs.forEach((f) => f()) }

/** its door set opening, `held` (NT$) in it */
export const openSafe = (held: number) => { if (STORE.now.step === 'shut') set({ step: 'opening', held }) }
/** the door open: the panel shown */
export const safeOpened = () => { if (STORE.now.step === 'opening') set({ step: 'open' }) }
export const shutSafe = () => { if (STORE.now.step !== 'shut') set({ step: 'shut' }) }
/** what's in it now */
export const safeHeld = (held: number) => { if (STORE.now.held !== held) set({ held }) }
/** laid out so by hand; none, laid out tidily again */
export const laySafe = (lies: Safe['lies']) => set({ lies })
export const safeNow = () => STORE.now
const subscribe = (f: () => void) => { STORE.subs.add(f); return () => { STORE.subs.delete(f) } }
export const useSafe = () => useSyncExternalStore(subscribe, safeNow)
export const useSafeOpen = () => useSyncExternalStore(subscribe, () => STORE.now.step === 'open')
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __safeLook: { get: safeNow, open: openSafe, shut: shutSafe } })
