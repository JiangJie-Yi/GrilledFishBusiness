// The customers' actions in play (item 1828): each as data/motions has it, or as it's been changed in developer mode's motion editor, kept in the
// browser (as the staff's are, crewMotionStore).
import { MOTIONS, MOTION_IDS, type MotionId } from '@/data/motions'
import { clipOf, GUEST_REACH, sheetOf } from '@/game/guests/clipSheet'
import { setClip } from '@/game/guests/motion'
import { readMotion, sized, type Motion } from '@/game/staff/acting'

const KEY = 'jgs-guest-motions-1'
const changed = new Map<MotionId, Motion>()
const SHEETS = new Map<MotionId, Motion>()
try {
  const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Record<string, unknown> | null
  if (kept) for (const id of MOTION_IDS) { const m = readMotion(kept[id], GUEST_REACH); if (m) { changed.set(id, m); setClip(id, clipOf(sized(m), MOTIONS[id])) } }
} catch { /* (none kept, or nothing to be read of it: as they're made) */ }
const subs = new Set<() => void>()
export const onGuestMotions = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

/** an action as the editor has it, as it's played now */
export const guestSheet = (id: MotionId): Motion => changed.get(id) ?? shopSheet(id)
/** as it's made */
export function shopSheet(id: MotionId): Motion {
  const m = SHEETS.get(id)
  if (m) return m
  const s = sheetOf(MOTIONS[id])
  SHEETS.set(id, s)
  return s
}
export const guestChanged = (id: MotionId) => changed.has(id)
/** the actions that have been changed, as data/motions would have them */
export const changedClips = () => Object.fromEntries([...changed].map(([id, m]) => [id, clipOf(sized(m), MOTIONS[id])]))
/** an action changed (null: as it's made), played from the next frame; kept in the browser, or (`keep` false: still being dragged) not yet */
export function setGuestSheet(id: MotionId, m: Motion | null, keep = true) {
  if (m) changed.set(id, m)
  else changed.delete(id)
  setClip(id, m ? clipOf(sized(m), MOTIONS[id]) : null)
  if (keep) try {
    if (changed.size) localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(changed)))
    else localStorage.removeItem(KEY)
  } catch { /* (not kept past this page) */ }
  subs.forEach((f) => f())
}
