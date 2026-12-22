import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Mounts its children a stage after the first picture: stage 1 a moment after it (the decor), 2 later (the fixtures with big
 * models: fridges, barrels, cats), 3 last (the customers, the heaviest of all). Each waits for the browser to be idle as well,
 * so building one never lands in the middle of a frame. The loading veil waits for them all (laterPending): what's on screen when it
 * lifts is the whole shop, nothing popping in after it (the stools, the fridges, the crates came in seconds after it had gone).
 * Item 800: a stage comes in once the stages before it are in and the browser is idle, after the least wait here; it was 0.6, 1.5 and 2.6 s
 * from when it was mounted whatever was left to do, waits the veil sat through with the main thread idle (in development the stages
 * mounted at 13.2 s and the last was in at 15.3 s).
 */
const DELAY = [0, 100, 150, 200]
/** the most a stage waits for an idle moment once it's its turn (item 1833: 1.5 s, and with the shop's pictures going up in every frame there
 * was none: three stages, a second and a half each, 4.5 s of the load the page had everything it needed to go on with) */
const IDLE_MS = 50
/** `f` in the browser's next idle moment, IDLE_MS on at the latest */
export function soon(f: () => void) {
  const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  if (idle) idle(f, { timeout: IDLE_MS })
  else f()
}
/** a stage before `stage` still to come in (its mark in pending, `later-k`) */
const earlierPending = (stage: number) => [...pending].some((s) => {
  const m = /^later-(\d)$/.exec(s.description ?? '')
  return !!m && Number(m[1]) < stage
})
/** for finding what brings a machine's GPU down (the owner's Mac): `?stage=N` mounts only the stages up to N (0: none of them), `?scene=0`
 * none of the shop at all; the loading veil doesn't wait for what's left out */
const ask = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
export const NO_SCENE = ask?.get('scene') === '0'
const LAST_STAGE = ask?.has('stage') ? Number(ask.get('stage')) : 3
/** the stages mounted but not yet in (still waiting their turn, or their models still loading), and anything else the veil should wait
 * for (holdVeil: a piece not yet measured and shown) */
const pending = new Set<symbol>()
/** whether the scene's staged parts have begun at all (before they mount there's nothing pending, and that isn't "all in") */
let seen = false
/** the last stage in: the whole of the shop's tree with it (Later's children are mounted once those before them are) */
let whole = false
/** how many stages (and held things) are still to come in */
export const laterPending = () => pending.size
export const laterSeen = () => seen
/** (item 1833) whether the last of the stages is in, drawn yet or not */
export const lastStageIn = () => whole
/** how many draws the last frame took (the scene's DrawnProbe tells it): a shop that's in takes hundreds; one that's still suspended, a
 * handful. The veil waits for the shop to be drawn as well as loaded (the owner saw it lift on an empty room) */
let lastDrawn = 0
export const noteDrawn = (calls: number) => { lastDrawn = calls }
export const sceneDrawn = () => NO_SCENE || lastDrawn > 100
// (in development, what the veil is waiting for: __veilWait())
if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __veilWait?: () => string[] }).__veilWait = () => [...pending].map((s) => s.description ?? '?')
/** something the loading veil should wait for, till the release it returns is called (or it goes) */
export function holdVeil(what = 'held') {
  const me = Symbol(what)
  pending.add(me)
  return () => { pending.delete(me) }
}

export function Later({ stage, children }: { stage: 1 | 2 | 3; children: ReactNode }) {
  return stage > LAST_STAGE ? null : <LaterStage stage={stage}>{children}</LaterStage>
}
function LaterStage({ stage, children }: { stage: 1 | 2 | 3; children: ReactNode }) {
  const [on, setOn] = useState(false)
  const id = useRef(Symbol(`later-${stage}`))
  useLayoutEffect(() => {
    const me = id.current
    seen = true
    pending.add(me)
    return () => { pending.delete(me) }
  }, [])
  useEffect(() => {
    let t = 0, gone = false
    const go = () => {
      if (gone) return
      // (the stages before it first: looked at again a frame on (a tenth of a second before item 1833, half of it on average for nothing))
      if (earlierPending(stage)) { t = window.setTimeout(go, 16); return }
      soon(() => { if (!gone) setOn(true) })
    }
    t = window.setTimeout(go, DELAY[stage])
    return () => { gone = true; window.clearTimeout(t) }
  }, [stage])
  // (its last child mounts only once everything before it in the same Suspense has: then the stage is in)
  return on ? <Suspense fallback={null}>{children}<StageIn id={id.current} stage={stage} /></Suspense> : null
}
function StageIn({ id, stage }: { id: symbol; stage: number }) {
  useEffect(() => { pending.delete(id); if (stage === LAST_STAGE) whole = true }, [id, stage])
  return null
}
