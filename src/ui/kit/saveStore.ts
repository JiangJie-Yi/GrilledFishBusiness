// (item 1671) The save point at work (game/system/savePoint): every part of the game's progress (the game's own, the drinks', the day sheets',
// the reviews', the meter's, the tissues', the sake tasted, the owner's tiredness, the candle) written into the browser together, at a new
// game's start and at each day's end, and read back through keptText: this tab's going-on after its 3D view was lost first (each part as it was
// that moment, kept with the game's), else what's kept between visits. And the tag under the shop's sign while a day's end is saved
// (ui/hud/AutoSaveTag).
import { useSyncExternalStore } from 'react'
import { keep } from '@/game/system/hotKeep'
import { resumeFrom } from '@/game/system/resume'
import { commitSave, partOf, partsNow, SAVE_TAG_FADE_MS, SAVE_TAG_MS, type SaveWhy, type Shelf } from '@/game/system/savePoint'
import { replaces } from '@/scene/kit/hot'
import { savedElsewhere, saveWritten } from '@/ui/kit/tabStore'

/** the game as it was the moment its 3D view was lost, kept for the page brought back (this tab only, read once) */
export const RESUME_KEY = 'jgs-resume-1'

/** the page's own storage (null where there's none, or it's blocked) */
const shelf = (name: 'localStorage' | 'sessionStorage'): Shelf | null => {
  try { return (globalThis as unknown as Record<string, Shelf | undefined>)[name] ?? null } catch { return null }
}

/** this tab's going-on after its 3D view was lost (AppCanvas keeps it: game/resume's keptForResume): the game's own (app/saved reads it) and
 * each other part's text that moment (`parts`); read once, as the page loads, and let go of, so a reload after it goes on from the last save
 * point; the parts let go of too once a save point's written over them */
export const TAB_RESUME: { game: Record<string, unknown> | null; parts: Record<string, unknown> | null } = keep(import.meta.hot, 'TAB_RESUME', (() => {
  const tab = shelf('sessionStorage')
  let back: (Record<string, unknown> & { v: number; at: number }) | null = null
  try {
    back = resumeFrom<Record<string, unknown>>(tab?.getItem(RESUME_KEY) ?? null, Date.now())
    tab?.removeItem(RESUME_KEY)
  } catch {
    // (storage blocked)
  }
  if (!back) return { game: null, parts: null }
  const { parts, ...game } = back
  return { game, parts: parts && typeof parts === 'object' ? (parts as Record<string, unknown>) : null }
})())

/** a part of the progress as the game goes on with it (read as the page loads): this tab's from its lost 3D view, else as kept (the last
 * save point's; an older version's, written as it went, the first visit after this one) */
export function keptText(key: string): string | null {
  let kept: string | null = null
  try { kept = shelf('localStorage')?.getItem(key) ?? null } catch { /* (storage blocked) */ }
  return partOf(key, TAB_RESUME.parts, kept)
}

/** set as the game's being started over (app/saved's SAVING, orders' startOver): nothing more written over the fresh start */
export const SAVE_OFF = keep(import.meta.hot, 'SAVE_OFF', { off: false })

/** the save point: every part's text now, written together into the browser (all or none: game/system/savePoint's commitSave); a day's end's
 * shows its tag under the sign. Whether it was kept */
export function saveProgress(why: SaveWhy): boolean {
  // (item 2045: nor while the same shop's open in another tab, whose save it is)
  if (SAVE_OFF.off || savedElsewhere()) return false
  const kept = shelf('localStorage')
  if (!kept) return false
  let ok = false
  try { ok = commitSave(kept, partsNow(why)) } catch { ok = false }
  if (!ok) {
    console.warn('[save] not kept:', why)
    return false
  }
  // (kept now: newer than what this tab brought back from a lost 3D view, read by whatever's loaded later)
  TAB_RESUME.parts = null
  saveWritten()
  if (why === 'close') showTag()
  return true
}

// ---- the tag under the sign: a new one for each save (`n`: drawn afresh), up while `on`
let tag = { n: 0, on: false }
const subs = new Set<() => void>()
const tell = () => subs.forEach((f) => f())
const tagTimer = { id: 0 }
function showTag() {
  tag = { n: tag.n + 1, on: true }
  tell()
  if (typeof window === 'undefined') return
  window.clearTimeout(tagTimer.id)
  tagTimer.id = window.setTimeout(() => { tag = { ...tag, on: false }; tell() }, SAVE_TAG_MS + SAVE_TAG_FADE_MS)
}
replaces(import.meta.hot, () => { if (typeof window !== 'undefined') window.clearTimeout(tagTimer.id) })
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => { subs.delete(f) }
}
const snapshot = () => tag
/** the save point's tag: which save (`n`) and whether it's up, drawn again as it changes */
export const useSaveTag = () => useSyncExternalStore(subscribe, snapshot)

// (dev: a save point by hand, the parts as they'd be written, the tag shown: __save.now('close'))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __save: { now: saveProgress, parts: (why: SaveWhy = 'close') => partsNow(why), tag: showTag } })
