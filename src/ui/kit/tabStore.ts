// (item 2045) Which tab the game's save is (game/system/oneTab), said between the tabs of this browser over a BroadcastChannel: saveStore writes nothing while it's another's.
import { useSyncExternalStore } from 'react'
import { keep } from '@/game/system/hotKeep'
import { hearsTab, newTab, takesSave, wroteSave, type TabState, type TabWord } from '@/game/system/oneTab'

const TAB: { s: TabState } = keep(import.meta.hot, 'TAB', { s: newTab(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`) })
const subs = new Set<() => void>()
const set = (s: TabState) => { if (s !== TAB.s) { TAB.s = s; subs.forEach((f) => f()) } }
let line: BroadcastChannel | null = null
const say = (t: TabWord['t']) => { try { line?.postMessage({ t, id: TAB.s.id, saved: TAB.s.saved } satisfies TabWord) } catch { /* (shut meanwhile) */ } }

/** whether the save's another tab's now */
export const savedElsewhere = () => TAB.s.elsewhere !== null
/** a save point written here (said again: two that both took it for theirs, one of them gives way) */
export function saveWritten() { TAB.s = wroteSave(TAB.s); say('mine') }
/** the save taken back to this tab */
export function takeSaveBack() { set(takesSave(TAB.s)); say('mine') }
/** the game's page among the tabs, the save its own as it comes up; till what it gives back is called */
export function joinTabs() {
  if (typeof BroadcastChannel === 'undefined') return () => {}
  const ch = new BroadcastChannel('jgs-tabs-1')
  line = ch
  ch.onmessage = (e) => set(hearsTab(TAB.s, e.data))
  const gone = () => { if (!savedElsewhere()) say('gone') }, back = (e: PageTransitionEvent) => { if (e.persisted) takeSaveBack() }
  window.addEventListener('pagehide', gone)
  window.addEventListener('pageshow', back)
  takeSaveBack()
  return () => {
    window.removeEventListener('pagehide', gone)
    window.removeEventListener('pageshow', back)
    ch.close()
    if (line === ch) line = null
  }
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const useSavedElsewhere = () => useSyncExternalStore(subscribe, savedElsewhere, () => false)
