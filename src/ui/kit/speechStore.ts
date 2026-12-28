import { useSyncExternalStore } from 'react'
import { guestDone, guestSays } from '@/game/world/speechPace'
import { keep } from '@/game/system/hotKeep'

/**
 * What each customer is saying just now, over their head (App's talk puts it here, GuestBar3D's label over each customer reads its own).
 * Kept outside App's state (item 24, the stutter at closing time): each line said, and again as it ended, redrew the whole page, near once a
 * second while the shop was busy, the page's slowest redraw; now only the one label that shows it is drawn again.
 */
export type Said = { key: number; text: string; ms: number; /** (item 1951) said low, into their phone: in the small bubble of a word under one's breath */ low?: boolean
  /** (item 2024) seldom said, and the moment's own (a lobster come to the one beside them): up before the rest, however many are talking (StaffWords' spreadBubbles) */ rare?: boolean }
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): a fresh copy's own, empty, left whoever
// was told by the copy before (the 3D room's or the page's) hearing nothing more)
const SAID = keep(import.meta.hot, 'said', { said: {} as Record<number, Said>, subs: new Set<() => void>() })
const emit = () => SAID.subs.forEach((f) => f())
const sub = (f: () => void) => { SAID.subs.add(f); return () => { SAID.subs.delete(f) } }
/** a customer's line put up over them (it replaces what they were saying); their mouth going till it's said (item 1099, guestSays) */
export function sayOver(id: number, s: Said) {
  SAID.said = { ...SAID.said, [id]: s }
  guestSays(id, s.key, s.text)
  emit()
}
/** that line taken down, if it's still the one up (a newer one stays) */
export function unsayOver(id: number, key: number) {
  guestDone(id, key)
  if (SAID.said[id]?.key !== key) return
  const next = { ...SAID.said }
  delete next[id]
  SAID.said = next
  emit()
}
/** (item 2024) what the customer `id` is saying just now, asked once (not drawn again by it: useSaid) */
export const sayingNow = (id: number): Said | undefined => SAID.said[id]
/** what the customer `id` is saying now, if anything: drawn again only when that changes */
export const useSaid = (id: number) => useSyncExternalStore(sub, () => SAID.said[id])
