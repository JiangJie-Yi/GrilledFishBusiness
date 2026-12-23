import { timerBook } from '@/game/system/awayPace'
import { whileAway } from './away'

/**
 * (item 1872) The page's setTimeout and setInterval written down as they're set (game/system/awayPace's timerBook), so that put away they're run on time by the
 * worker's word (scene/kit/away): the clock, the wages, the fire's burning, the closing, what's said, over a hundred of them, and any put in later, without one of
 * them having to know. On the page they're the browser's own, to the number they give back. The first thing main.tsx has in: what's in after it takes these.
 */
const W = window as unknown as Record<symbol, true | undefined>, MARK = Symbol.for('jgs-away-timers')
if (!W[MARK]) {
  W[MARK] = true
  const { setTimeout: st, setInterval: si, clearInterval: ci } = window
  const book = timerBook({
    setTimeout: (...a) => st.apply(window, a as Parameters<typeof st>) as unknown as number,
    setInterval: (...a) => si.apply(window, a as Parameters<typeof si>) as unknown as number,
    clear: (id) => ci.call(window, id),
    now: () => performance.now(),
    report: (e) => reportError(e),
    self: window,
  })
  Object.assign(window, { setTimeout: book.setTimeout, setInterval: book.setInterval, clearTimeout: book.clearTimeout, clearInterval: book.clearInterval })
  whileAway({ go: () => book.away(true), word: () => { book.run() }, back: () => book.away(false) })
  if (import.meta.env.DEV) Object.assign(window, { __awayTimers: book })
}
