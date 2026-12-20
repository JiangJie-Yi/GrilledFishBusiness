// How far the page has been pulled down by a finger from the top half of the 3D view (0..1; let go at 1, it reloads): set by the touch
// gestures (App), drawn by ui/PullRefresh. Kept here and not in the page's state (the owner's rules for effects, CLAUDE.md: what changes
// many times a second isn't the page's state): it changes with every move of the finger, and each of those drew the whole page again.
import { useSyncExternalStore } from 'react'
import { keep } from '@/game/system/hotKeep'

// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const PULL = keep(import.meta.hot, 'pull', { pull: 0, subs: new Set<() => void>() })
export const pullNow = () => PULL.pull
export const setPull = (v: number) => {
  if (v === PULL.pull) return
  PULL.pull = v
  PULL.subs.forEach((f) => f())
}
export const usePull = () => useSyncExternalStore((f) => { PULL.subs.add(f); return () => { PULL.subs.delete(f) } }, pullNow)
