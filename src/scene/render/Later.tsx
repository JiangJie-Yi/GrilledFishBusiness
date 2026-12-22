import { Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

/**
 * Mounts its children a stage after the first picture: stage 1 a moment after it (the decor), 2 later (the fixtures with big
 * models: fridges, barrels, cats), 3 last (the customers, the heaviest of all). Each waits for the browser to be idle as well,
 * so building one never lands in the middle of a frame. The loading veil waits for them all (laterPending): what's on screen when it
 * lifts is the whole shop, nothing popping in after it (the stools, the fridges, the crates came in seconds after it had gone).
 * Item 800: a stage comes in once the stages before it are in and the browser is idle, after the least wait here; it was 0.6, 1.5 and 2.6 s
 * from when it was mounted whatever was left to do, waits the veil sat through with the main thread idle (in development the stages
 * mounted at 13.2 s and the last was in at 15.3 s).
 * Item 1833: that's for a stage mounted with the shop there to be seen. While it's first coming in, under the loading veil, a stage comes in the
 * frame after those before it are, with no wait at all: there's no idle moment to be had while the shop's pictures go up in every frame, and
 * nobody to see a frame held up. (Its least wait, the look every tenth of a second at whether it's its turn, the idle moment, a second and a half
 * on at the latest: each of the three went behind one of the loading's long frames, for each stage. Two seconds from the shop's first part to
 * its last, of which making them took a third of one.)
 */
const DELAY = [0, 100, 150, 200]
/** `f` in the browser's next idle moment, IDLE_MS on at the latest */
const IDLE_MS = 1500
function soon(f: () => void) {
  const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  if (idle) idle(f, { timeout: IDLE_MS })
  else f()
}
/** `f` after the scene's next frame (its loop's was asked for before this one is), or FRAME_MS on: a page in the background draws none */
const FRAME_MS = 100
function afterFrame(f: () => void) {
  const off = () => { cancelAnimationFrame(r); clearTimeout(t) }
  const go = () => { off(); f() }
  const r = requestAnimationFrame(go), t = setTimeout(go, FRAME_MS)
  return off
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
/** (item 1833) all of the shop to come, nothing of it left out so */
export const WHOLE_SHOP = !NO_SCENE && LAST_STAGE === 3
/** the stages mounted but not yet in (still waiting their turn, or their models still loading), and anything else the veil should wait
 * for (holdVeil: a piece not yet measured and shown) */
const pending = new Set<symbol>()
/** whether the scene's staged parts have begun at all (before they mount there's nothing pending, and that isn't "all in") */
let seen = false
/** the last stage in: the whole of the shop's tree with it (Later's children are mounted once those before them are); not any more as it goes (the 3D
 * view taken down, the window made as small as a phone's: put up again, its shop comes in as at first) */
let whole = false
/** the stages whose turn it isn't yet, told as one is in (or gone) */
const turn = new Set<() => void>()
const next = () => { for (const f of [...turn]) { turn.delete(f); f() } }
/** a stage's in: the one whose mark is `id`, the `stage`th (the last of them with every other in: `?stage=2` has two) */
export function stageIn(id: symbol, stage: number) {
  pending.delete(id)
  if (stage === LAST_STAGE && !earlierPending(LAST_STAGE + 1)) whole = true
  next()
}
/** a stage's gone, or put away by a Suspense above it */
function stageOut(id: symbol, stage: number) {
  pending.delete(id)
  if (stage === LAST_STAGE) whole = false
  next()
}
/** `on` once it's `stage`'s turn; what it gives back calls it off */
export function stageTurn(stage: number, on: () => void): () => void {
  let off = () => {}
  if (whole) {
    // (the shop's been in: gently, whoever's looking at it)
    let gone = false
    const go = () => {
      if (gone) return
      if (earlierPending(stage)) { off = afterFrame(go); return }
      soon(() => { if (!gone) on() })
    }
    const t = setTimeout(go, DELAY[stage])
    return () => { gone = true; clearTimeout(t); off() }
  }
  const go = () => {
    if (!earlierPending(stage)) { off = afterFrame(on); return }
    turn.add(go)
    off = () => { turn.delete(go) }
  }
  go()
  return () => off()
}
/** how many stages (and held things) are still to come in */
export const laterPending = () => pending.size
export const laterSeen = () => seen
/** (item 1833) whether the last of the stages is in, drawn yet or not */
export const lastStageIn = () => whole
/**
 * (item 1833) whether the whole of the shop is there to be got ready to be drawn (scene/render/Prewarm): the last of its stages in and its pieces
 * measured (one that isn't yet isn't shown, nor a lamp in it, and every program's made for so many lamps). Not waited for: the staff's figures
 * seen to, the metal's picture, which go on meanwhile
 */
export const shopIn = () => whole && ![...pending].some((s) => s.description?.startsWith('piece '))
/** whether the shop's been drawn, by how many draws a frame took (the scene's DrawnProbe tells it): a shop that's in takes hundreds; one that's
 * still suspended, a handful. The veil waits for the shop to be drawn as well as loaded (the owner saw it lift on an empty room). Once it has, it
 * has (item 1833: the room merged under the veil takes fewer, however few that gets to be) */
let drawn = false
export const noteDrawn = (calls: number) => { if (calls > 100) drawn = true }
export const sceneDrawn = () => NO_SCENE || drawn
/** the 3D view's gone, taken down with all that was in it (scene/render/Prewarm's told): the next has it all to do again */
export function shopGone() { whole = false; drawn = false }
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
  const mark = useRef<Mark>({ id: Symbol(`later-${stage}`), in: false })
  useLayoutEffect(() => {
    const me = mark.current
    seen = true
    // (put away by a Suspense above it and shown again: what's in it was never gone)
    if (me.in) stageIn(me.id, stage)
    else pending.add(me.id)
    return () => stageOut(me.id, stage)
  }, [stage])
  useEffect(() => stageTurn(stage, () => setOn(true)), [stage])
  // (its last child mounts only once everything before it in the same Suspense has: then the stage is in)
  return on ? <Suspense fallback={null}>{children}<StageIn mark={mark} stage={stage} /></Suspense> : null
}
type Mark = { id: symbol; in: boolean }
function StageIn({ mark, stage }: { mark: RefObject<Mark>; stage: number }) {
  useEffect(() => { mark.current.in = true; stageIn(mark.current.id, stage) }, [mark, stage])
  return null
}
