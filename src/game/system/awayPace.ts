/**
 * (item 1872, the owner's 「切換視窗，在背景模式下遊戲也繼續運行。」) The shop run on while its window's put away (another tab in front, another window over it, minimised):
 * the browser gives it no frames then, and its timers late (one a second; one a minute after five quiet minutes). A worker's timer says how the time goes
 * instead (scene/kit/away); here, how many of the game's steps that makes, and which of the page's timers have come due (BDD away).
 */
export const AWAY_PACE = {
  /** how often the worker says so (ms) */
  EVERY_MS: 50,
  /** one step of the game's time (s): the longest every part of the shop takes whole (the coals, the cloths and the lids hold a frame to 0.05) */
  STEP_S: 0.05,
  /** the most of the real time made up for at once (s): a worker held back to one word a second is made up for; the machine asleep or the page frozen, not */
  MOST_S: 1.5,
} as const

/** the real time gone by since the last word, as it's counted (s) */
export const awayGone = (ms: number) => Math.min(AWAY_PACE.MOST_S, Math.max(0, ms / 1000))
/** the steps to take for `gone` real seconds at the game's `speed`, with `owed` (s, of the game's) left over from the last: none while the game's paused */
export function awaySteps(owed: number, gone: number, speed: number): { n: number; owed: number } {
  if (speed <= 0) return { n: 0, owed: 0 }
  const all = owed + gone * speed, n = Math.floor(all / AWAY_PACE.STEP_S + 1e-6)
  return { n, owed: Math.max(0, all - n * AWAY_PACE.STEP_S) }
}

/** the browser's own timers, as the book below uses them (`self`: what a timer's function is called on, the window) */
export type NativeTimers = {
  setTimeout: (...a: any[]) => number
  setInterval: (...a: any[]) => number
  clear: (id: number | undefined) => void
  now: () => number
  /** a timer's function failing: said, the others still run (as the browser does) */
  report: (e: unknown) => void
  self: unknown
}
type Timer = { id: number; native: number; fn: (...a: unknown[]) => void; args: unknown[]; ms: number; every: boolean; due: number; made: number; byUs: boolean }

/**
 * The page's timers written down as they're set, so that with the page put away those due can be run on time (`run`, at each word of the worker's) and not when
 * the browser gets round to them. On the page they're the browser's own: set by it, run by it, its numbers given back, cleared by either of its two clears.
 * Each once and none missed across the turn either way: one run here is taken off the browser's list; one that repeats goes on, back on the page, from when it's
 * next due (set anew with the browser, under the number it's always had).
 */
export function timerBook(nat: NativeTimers) {
  const book = new Map<number, Timer>()
  let away = false, made = 0
  /** what the browser takes a wait to be: a whole number, nought for anything else */
  const waitOf = (ms: unknown) => { try { return Math.max(0, Number(ms) | 0) } catch { return 0 } }
  const call = (t: Timer) => { t.fn.apply(nat.self, t.args) }
  /** the browser's own turn at it */
  const fired = (t: Timer) => {
    if (book.get(t.id) !== t) return
    if (!t.every) { book.delete(t.id); call(t); return }
    const now = nat.now()
    // (put away, and already run here for this time round)
    if (away && now < t.due - 1) return
    t.due = away ? t.due + t.ms : now + t.ms
    call(t)
  }
  const set = (every: boolean) => function (fn?: unknown, ms?: unknown, ...args: unknown[]): number {
    const own = every ? nat.setInterval : nat.setTimeout
    // (not a function: the browser's to say what it makes of it)
    if (typeof fn !== 'function') return own(...[fn, ms, ...args].slice(0, Math.max(arguments.length, 0)))
    const t: Timer = { id: 0, native: 0, fn: fn as Timer['fn'], args, ms: every ? Math.max(4, waitOf(ms)) : waitOf(ms), every, due: 0, made: ++made, byUs: false }
    t.id = t.native = own(() => fired(t), ms)
    t.due = nat.now() + t.ms
    book.set(t.id, t)
    return t.id
  }
  const clear = (id?: unknown) => {
    const t = book.get(typeof id === 'number' ? id : Number(id))
    if (t) { book.delete(t.id); nat.clear(t.native) } else nat.clear(id as number | undefined)
  }
  return {
    setTimeout: set(false),
    setInterval: set(true),
    clearTimeout: clear,
    clearInterval: clear,
    /** put away, or back */
    away(on: boolean) {
      if (away === on) return
      away = on
      if (on) return
      const now = nat.now()
      for (const t of book.values()) {
        if (!t.byUs) continue
        t.byUs = false
        nat.clear(t.native)
        t.native = nat.setTimeout(() => {
          if (book.get(t.id) !== t) return
          t.native = nat.setInterval(() => fired(t), t.ms)
          fired(t)
        }, Math.max(0, t.due - now))
      }
    },
    /** put away: those that have come due, in their order; what they set meanwhile waits for the next word. One that repeats is run as many times as it's due,
     * but once only after a long stop (AWAY_PACE.MOST_S) */
    run() {
      if (!away) return 0
      const now = nat.now(), last = made
      let ran = 0
      for (;;) {
        let next: Timer | null = null
        for (const t of book.values()) if (t.made <= last && t.due <= now && (!next || t.due < next.due)) next = t
        if (!next) return ran
        if (next.every) {
          next.due = now - next.due > AWAY_PACE.MOST_S * 1000 ? now + next.ms : next.due + next.ms
          next.byUs = true
        } else {
          book.delete(next.id)
          nat.clear(next.native)
        }
        ran++
        try { call(next) } catch (e) { nat.report(e) }
      }
    },
    /** how many are waiting (for the checks) */
    size: () => book.size,
  }
}
