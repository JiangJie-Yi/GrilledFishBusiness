import { TENSION, type Felt } from '@/data/moodActs'
import { allTo, readTension, setTo } from '@/game/staff/tension'
import { replaces } from '@/scene/kit/hot'

/**
 * How strongly each expression's shown (item 1918, the owner's 「可以增加 0-100%的情緒張力表現，也就是每個情緒的細節調整」): kept in the browser, set in the character
 * panel, gone by by the whole shop, this page's at once and another tab's (the editor's beside the game) as it's kept. What's acted out reads it as it
 * goes (game/staff/moodAct); the faces are painted pictures, painted again as it's moved (`PAINTER`: scene/people/faceSheet).
 */
const KEY = 'jgs-tension-1'
const read = () => { try { return readTension(localStorage.getItem(KEY)) } catch { return {} } }
// (before the first face is painted: faceSheet has this module first)
allTo(read())

/** who paints the faces of the expressions moved again */
export const PAINTER: { again: ((felts: readonly Felt[]) => void) | null } = { again: null }
/** counted up as the slider's moved (the figure on the stand acts it out again), and as it's been let stand (the tiles' pictures taken again, all of it kept) */
export const MOVES = { now: 0, kept: 0 }
const subs = new Set<() => void>()
const tell = () => { for (const f of subs) f() }
export const onTension = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const movesNow = () => MOVES.now
export const movesKept = () => MOVES.kept

/** (ms) let stand this long, it's kept */
const STAND = 220
let due: ReturnType<typeof setTimeout> | undefined
function keep() {
  due = undefined
  MOVES.kept++
  try { if (Object.keys(TENSION).length) localStorage.setItem(KEY, JSON.stringify(TENSION)); else localStorage.removeItem(KEY) } catch { /* (not kept) */ }
  tell()
}
/** the expressions `felts` shown as strongly as `p` percent */
export function setTension(felts: readonly Felt[], p: number) {
  if (!setTo(felts, p)) return
  MOVES.now++
  PAINTER.again?.(felts)
  clearTimeout(due)
  due = setTimeout(keep, STAND)
  tell()
}
/** kept by another tab: the same here */
const heard = (e: StorageEvent) => {
  if (e.key !== KEY) return
  const moved = allTo(read())
  if (!moved.length) return
  MOVES.now++; MOVES.kept++
  PAINTER.again?.(moved)
  tell()
}
if (typeof window !== 'undefined') window.addEventListener('storage', heard)
replaces(import.meta.hot, () => { clearTimeout(due); window.removeEventListener('storage', heard) })
