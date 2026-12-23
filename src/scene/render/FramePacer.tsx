import { memo, useEffect, useRef, useSyncExternalStore } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { HELD, PACE, STEPS, drawnBy, holdPace, newPace, paceFrame, seesWhole, type PaceLevel } from '@/game/system/framePace'
import { AWAY_PACE, awaySteps } from '@/game/system/awayPace'
import { AWAY, awayReady, whileAway } from '@/scene/kit/away'
import { GAME_SPEED } from '@/scene/kit/speed'
import { KEPT } from './keptRoom'
import { whenWarm } from './Prewarm'
import { FIRST_PACE, QUALITY, stepDown } from './quality'

/** the frame rate it's held to once it's still lagging on a lighter canvas */
const CAP_FPS = 30
/** the longest step the game takes in one frame (s): a stall (a hidden tab, a hitch) isn't a leap forward */
const MAX_STEP = 0.1
/** ?pace=0: never steps down (for measuring how heavy a view is) */
const OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('pace') === '0'
/** (item 1833) where it settled the last time on this machine, kept KEEP_MS (`canteen-pace`): the next visit starts there, not the best first
 * and down again step by step through its first half minute, and tries for better after a while as ever. A first visit starts where its
 * graphics chip says (FIRST_PACE). `?pace=<1..4>` starts at that level */
const KEY = 'canteen-pace'
const KEEP_MS = 14 * 24 * 3600e3
/** it's run this long (s) before where it is counts as settled */
const SETTLED_S = 60
const START: PaceLevel = (() => {
  if (OFF || typeof location === 'undefined') return 0
  const asked = Number(new URLSearchParams(location.search).get('pace'))
  if (asked >= 1 && asked < STEPS.length) return Math.floor(asked) as PaceLevel
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { level?: number; tier?: string; at?: number } | null
    if (r && r.tier === QUALITY.tier && typeof r.level === 'number' && r.level >= 0 && r.level < STEPS.length && Date.now() - (r.at ?? 0) < KEEP_MS) return Math.floor(r.level) as PaceLevel
  } catch { /* (storage blocked, or not what was kept) */ }
  return FIRST_PACE
})()
/** the page told how it's drawn (`data-pace` on its root, none at the best): the fixed views' soft focus not blurred but only shaded round
 * its edges (styles/panels.css): a blur of the whole picture every frame, over it, the browser's own work on the same graphics */
const tell = (level: number) => { if (typeof document !== 'undefined') { if (level) document.documentElement.dataset.pace = `${level}`; else delete document.documentElement.dataset.pace } }

/** the resolution the pacer has stepped the 3D view down to (null: as the page asks for it), for the Canvas's own `dpr` to follow
 * (usePacedDpr). Given anything else, R3F set the canvas back to it each time the page redrew, several times a second while the shop's
 * open, and the pacer down again each frame after: the canvas flicking between the two resolutions, reallocated each time (the owner saw
 * the screen flickering, only with the shop open, on a machine slow enough for the pacer to have stepped in) */
let paced: number | null = STEPS[START].dpr
const pacedSubs = new Set<() => void>()
const setPaced = (dpr: number | null) => {
  if (paced === dpr) return
  paced = dpr
  pacedSubs.forEach((f) => f())
}

/** something big has just happened (the shop opening or shutting, the speed changed, the developer mode on or off, the view flown
 * elsewhere): a moment of slow frames, its figures built and shaders compiled, and no measure of the machine; the pacer doesn't judge for
 * a while (`s` seconds). (item 1833) Nor does the kept room, whether it's any quicker (keptRoom's `holdTill`), but for a view flown to (`flown`): it sees to
 * that by itself wherever the camera comes to rest */
let heldFor = 0
export function holdPacer(s: number = PACE.HOLD_S, flown = false) {
  heldFor = Math.max(heldFor, s)
  if (!flown) KEPT.holdTill = Math.max(KEPT.holdTill, performance.now() + 1000 * s)
}
// (and after a hot update while the game's being worked on: parts of the scene built again, shaders compiled again)
if (import.meta.hot) import.meta.hot.on('vite:afterUpdate', () => holdPacer(10))
/** (item 1833) the shop out of sight, a phone's card over it (the window made that small, game/device's shopView): stood still and not drawn;
 * seen again, it goes on from where it was, its first slow frames not counted */
let covered = false
export function coverShop(on: boolean) {
  if (covered && !on) holdPacer(3)
  covered = on
}
export const usePacedDpr = () => useSyncExternalStore((f) => { pacedSubs.add(f); return () => { pacedSubs.delete(f) } }, () => paced, () => null)
tell(START)

/**
 * Drives the 3D view's clock, and keeps it smooth on a machine that can't keep up.
 *
 * - Lagging: when the frame rate stays low it first draws the canvas at one pixel per screen pixel, and if that isn't
 *   enough holds it to a steady 30 frames a second (an even 30 looks smoother than a stuttering 40); fast again a good while, it
 *   goes back (game/framePace: when, and why not sooner). (item 1833) One that can't hold 30 either draws it smaller, if that helps.
 * - Game speed (GAME_SPEED, the ×2 button): the loop is run by hand, the game's clock moving on at that many times
 *   the real one, so everything in the scene (cooking, customers, servers) goes that much faster together.
 * - Put away (item 1872: another tab in front, another window over it): run by hand too, by scene/kit/away's word, in steps of the game's
 *   time and nothing drawn; back in front, on from there.
 *
 * Either way, once the loop's ours each frame's real time is measured in seconds and clamped, so the clock never
 * jumps.
 */
// (item 374: drawn again only as its own props change: it does its work in its frames and effects, and was drawn again with every redraw
// of the page or the scene, about three times a second, for nothing)
export const FramePacer = memo(function FramePacer() {
  const { setDpr, setFrameloop, advance, clock, gl, get } = useThree()
  const pace = useRef(newPace(START))
  const capped = useRef<boolean>(STEPS[START].hold)
  const beaten = useRef(false)
  useEffect(() => { HELD.on = capped.current; return () => { HELD.on = KEPT.aside = false } }, [])
  // (the tab coming back: its first frames come slow)
  useEffect(() => {
    const back = () => { if (!document.hidden) holdPacer(3) }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [])
  // (item 1833: where it settled kept for the next visit, as the page's left)
  useEffect(() => {
    if (OFF) return
    const keep = () => {
      const p = pace.current
      if (p.clock < PACE.WARMUP_S + SETTLED_S) return
      try {
        // (at its best: nothing kept, unless its first visit would start lower)
        if (p.level || FIRST_PACE) localStorage.setItem(KEY, JSON.stringify({ level: p.level, tier: QUALITY.tier, at: Date.now() }))
        else localStorage.removeItem(KEY)
      } catch { /* (storage blocked) */ }
    }
    window.addEventListener('pagehide', keep)
    return () => window.removeEventListener('pagehide', keep)
  }, [])

  useFrame((_, dt) => {
    const p = pace.current
    // (drawn lightly, it stays at one pixel per screen pixel (or smaller, STEPS): the Canvas's dpr follows it, usePacedDpr)
    const at = STEPS[p.level].dpr
    if (at !== null && gl.getPixelRatio() !== at) { setPaced(at); setDpr(at) }
    if (heldFor) { holdPace(p, heldFor); heldFor = 0 }
    if (OFF || document.hidden || GAME_SPEED.value === 0) return
    // (at ×2 the clock runs faster than the frames come: it's real frames per real second that are counted)
    // (item 1833: and as long as the last one would have been with the still room drawn as well, which it isn't at rest)
    const act = paceFrame(p, dt / GAME_SPEED.value, dt / GAME_SPEED.value + KEPT.saves / 1000)
    // (all of it drawn while it tries going without the 30, or a size up, or sees whether a size down helps: as it will be as soon as the camera moves)
    KEPT.aside = seesWhole(p)
    // (item 1833: at the last of its steps and still far too slow: the next visit a level lower, as after a lost view (quality's stepDown))
    if (p.beaten && !beaten.current) { beaten.current = true; if (QUALITY.tier !== 'low') stepDown() }
    if (!act) return
    const { dpr, hold } = STEPS[p.level]
    capped.current = HELD.on = hold
    tell(p.level)
    // (the resolution set only when it changes: a needless setDpr asks R3F for a frame of its own, see below)
    setPaced(dpr)
    if (dpr !== null && gl.getPixelRatio() !== dpr) setDpr(dpr)
    if (import.meta.env.DEV) console.info(`[pacer] ${p.fps.toFixed(0)} fps: ${act === 'down' ? 'down' : 'back up'} to ${dpr === null ? 'the full resolution' : `${dpr} canvas pixels per screen pixel`}${hold ? ', held to 30 a second' : ''}`)
  })

  // the loop run by hand (held to 30, or the game sped up): a frame drawn only once a frame's time has gone by, the
  // game's clock (in seconds) moved on by that much, times the game's speed
  useEffect(() => {
    let raf = 0
    let last = 0
    let game = 0
    let manual = false
    // (the game's time last handed to the scene, run by hand: what its clock should read)
    let shown = 0
    // (item 1872: of the game's time put away, what's not come to a step yet)
    let owed = 0
    // (handed back to R3F's own loop: its clock starts at nought again as it does (setFrameloop), its last tick now, and is put on from where
    // it was: what looks at the hour of it once in a while (the moon, the small things' shadows, the till's own shade) waited till it had caught up)
    const giveBack = () => { setFrameloop('always'); clock.elapsedTime = shown }
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick)
      const by = drawnBy(capped.current, GAME_SPEED.value, covered), want = by !== 'loop'
      if (want !== manual) {
        manual = want
        last = t
        // (carrying on from the scene's own clock; and handing it back from where it's been brought to (giveBack))
        if (want) game = shown = clock.elapsedTime
        // (going over to the loop run by hand: any frame R3F has still been asked for (a setDpr, a change to its store) is dropped. Left, R3F's
        // own loop drew it at its next tick with its own timestamp, in milliseconds, taken for the game's clock in seconds: every frame
        // callback was handed some fifty thousand seconds, then as many back, and every timer in the shop stood still for hours (the
        // e2e's customers never came, under software GL, where the pacer steps down))
        if (want) get().internal.frames = 0
        if (want) setFrameloop('never')
        else giveBack()
      }
      if (!manual) return
      if (by === 'none') { last = t; return }
      if (capped.current && t - last < 1000 / CAP_FPS - 2) return
      const step = Math.min(MAX_STEP, Math.max(0, (t - last) / 1000))
      last = t
      game += step * GAME_SPEED.value
      // (and the clock as this left it, should anything else have moved it meanwhile: the scene's step is only ever this one)
      if (clock.elapsedTime !== shown) clock.elapsedTime = shown
      advance(game)
      shown = game
    }
    raf = requestAnimationFrame(tick)
    // (item 1872: put away, the loop taken as above, and its steps by the word; once back, the next frame hands it on (tick), its first step
    // counted from now)
    const off = whileAway({
      go: () => { owed = 0 },
      word: (gone) => {
        const go = awaySteps(owed, gone, covered ? 0 : GAME_SPEED.value)
        owed = go.owed
        if (!go.n) return
        if (!manual) {
          manual = true
          game = shown = clock.elapsedTime
          get().internal.frames = 0
          setFrameloop('never')
        }
        for (let i = 0; i < go.n; i++) {
          game += AWAY_PACE.STEP_S
          if (clock.elapsedTime !== shown) clock.elapsedTime = shown
          advance(game)
          shown = game
        }
        AWAY.stats.steps += go.n
      },
      back: () => { last = performance.now() },
    })
    const ready = whenWarm(() => awayReady())
    return () => {
      off()
      ready()
      cancelAnimationFrame(raf)
      if (manual) giveBack()
    }
  }, [setFrameloop, advance, clock, get])
  return null
})
