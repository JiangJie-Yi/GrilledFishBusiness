import { AWAY_PACE, awayGone } from '@/game/system/awayPace'

/**
 * (item 1872, the owner's 「切換視窗，在背景模式下遊戲也繼續運行。」) The page put away (another tab in front, another window over it, minimised) and the shop in it run on. The
 * browser draws nothing there and runs its timers late, so its customers, its kitchen and its fire stood still while its clock and its wages went on. A worker's
 * timer, which isn't held back, gives the word AWAY_PACE.EVERY_MS apart: the page's timers come due are run (scene/kit/awayTimers), then the shop's steps are taken
 * without a frame drawn (scene/render/FramePacer; app/renderer's render does nothing meanwhile but what isn't drawing). Back in front, the worker's stopped
 * and the frames are the browser's again; nothing's made up for. Not before the shop's all in (`awayReady`): loading, it waits as it did.
 *
 * All of it goes by the same word, so whatever does hold the page back (the machine asleep, the browser freezing it to save power) holds the clock, the wages
 * and the customers alike.
 */
type Told = { word?: (gone: number) => void; go?: () => void; back?: () => void }
type State = { on: boolean; ready: boolean; told: Set<Told>; worker: Worker | null; last: number; stats: { words: number; steps: number; ms: number; worst: number; gap: number } }
// (one the browser keeps, the same through a hot update of this file)
export const AWAY: State = ((globalThis as unknown as Record<symbol, State | undefined>)[Symbol.for('jgs-away')] ??=
  { on: false, ready: false, told: new Set(), worker: null, last: 0, stats: { words: 0, steps: 0, ms: 0, worst: 0, gap: 0 } })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __away: AWAY })

/** told as it's put away and as it's back, and at each word between (`gone`, real seconds since the last): in the order they asked */
export function whileAway(t: Told) {
  AWAY.told.add(t)
  return () => { AWAY.told.delete(t) }
}
const tell = (f: (t: Told) => void) => { for (const t of [...AWAY.told]) { try { f(t) } catch (e) { reportError(e) } } }
const word = () => {
  // (one still on its way as the page came back)
  if (!AWAY.on) return
  const now = performance.now(), gone = awayGone(now - AWAY.last), s = AWAY.stats
  s.words++
  s.gap = Math.max(s.gap, now - AWAY.last)
  AWAY.last = now
  tell((t) => t.word?.(gone))
  const ms = performance.now() - now
  s.ms += ms
  s.worst = Math.max(s.worst, ms)
}
/** (its few lines handed to it here, not a file of its own: one asked for after a new version's put up would be gone from the site) */
const TIMER = 'let t=0;onmessage=(e)=>{clearInterval(t);t=e.data?setInterval(()=>postMessage(0),e.data):0}'
function worker() {
  if (!AWAY.worker) {
    const url = URL.createObjectURL(new Blob([TIMER], { type: 'text/javascript' }))
    AWAY.worker = new Worker(url)
    AWAY.worker.onmessage = () => WORD.f()
  }
  return AWAY.worker
}
const turn = () => {
  const on = document.hidden && AWAY.ready
  if (on === AWAY.on) return
  if (on) {
    // (no worker to be had: the page waits put away, as it did)
    try { worker().postMessage(AWAY_PACE.EVERY_MS) } catch { return }
    AWAY.last = performance.now()
    AWAY.on = true
    tell((t) => t.go?.())
  } else {
    AWAY.on = false
    AWAY.worker?.postMessage(0)
    tell((t) => t.back?.())
  }
}
// (the word and the turn as this copy of the file has them: the worker and the page's listener outlive a hot update)
const WORD = ((globalThis as unknown as Record<symbol, { f: () => void; turn: () => void } | undefined>)[Symbol.for('jgs-away-word')] ??= { f: word, turn })
WORD.f = word
WORD.turn = turn
/** the shop's all in: from here on it runs put away too */
export function awayReady() {
  if (AWAY.ready) return
  AWAY.ready = true
  document.addEventListener('visibilitychange', () => WORD.turn())
  turn()
}
