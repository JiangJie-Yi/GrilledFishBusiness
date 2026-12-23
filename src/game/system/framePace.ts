/**
 * When the 3D view is drawn more lightly because the machine can't keep up, and when it's given back (scene/FramePacer acts on it; BDD
 * frame-pace).
 *
 * It judges by the typical frame (the median) of a few seconds at a time, so a hitch now and then (something loading, a shader compiled the
 * first time it's seen, a customer's figure built) doesn't count; not at all while the page has just opened, nor for a while after something
 * big (the shop opening or shutting, the speed changed, the developer mode on or off, a hot update): those are slow for a moment, and that's
 * no measure of the machine. It steps down only when two stretches in a row are slow: first to one canvas pixel per screen pixel, then
 * holding it to a steady 30 a second (an even 30 looks smoother than a stuttering 40). And it steps back up: drawn lightly, if it's been
 * fast a good while it goes back to the full resolution (a longer while each time it's gone back, so it doesn't see-saw); held to 30, it
 * tries going without now and then (if the try's still slow, it holds again and waits twice as long before the next).
 *
 * (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」) And one that can't hold even 30 (a laptop's built-in graphics, on a
 * screen drawn at one pixel for one already: there was nothing left to give it) draws the picture smaller than the screen, spread over it, a
 * step at a time (STEPS), so long as that makes it faster: if it doesn't, it isn't the drawing of the pixels that holds it up, and the
 * picture's put back as it was and left so. Every machine that holds 30 is drawn as it was before. Where it settled is where the next visit
 * starts (scene/render/FramePacer keeps it), not the best first and down again step by step through its first half minute.
 *
 * Before, it stepped down for good, once a stretch of two and a half seconds had been slow: the shop opening was enough (its figures built,
 * its shaders compiled), and the rest of the session was drawn coarse and held to 30, on a machine that runs it at 60.
 *
 * (item 1833, its second round) At rest the still room isn't drawn again (scene/render/keptRoom), so a frame's quicker than while the camera moves, and by a
 * good deal. How fast it goes at rest is no reason to draw it finer, then: it'd be too slow again as soon as it's dragged about, down and up again each time.
 * It goes up by how fast it'd be with all of it drawn, which it's told of each frame; down by how fast it is.
 *
 * The state is changed in place: it's run every frame.
 */

export const PACE = {
  /** below this many frames a second (the typical frame of a stretch) it's lagging */
  LAG_FPS: 40,
  /** at this many or more, drawn lightly, it's keeping up with room to spare */
  GOOD_FPS: 55,
  /** how long a stretch is that's judged (s) */
  WINDOW_S: 2.5,
  /** not judged at all for this long after the page opens (s): its models coming in, its shaders compiled the first time each is seen */
  WARMUP_S: 10,
  /** nor for this long after something big (s) */
  HOLD_S: 6,
  /** a frame this long (s) is a hitch, not the drawing being slow: the stretch starts over */
  HITCH_S: 0.25,
  /** stretches in a row that must be slow before it steps down */
  SLOW_WINDOWS: 2,
  /** stretches in a row that must be fast before it goes back to the full resolution (twice as many each time it's gone back before) */
  FAST_WINDOWS: 4,
  /** how long it's held to 30 before it first tries going without (s; twice as long after each try that's still slow) */
  TRY_S: 30,
  /** (item 1833) held to 30 and still below this: it can't hold it */
  HOLD_FPS: 27,
  /** a smaller picture's kept if it's made it this many times as fast */
  GAIN: 1.08,
  /** at the last step (or none that helps) and still below this, this many stretches in a row: too much for it as it is (`beaten`) */
  BEATEN_FPS: 20,
  BEATEN_WINDOWS: 8,
} as const

/** (item 1833) how the view's drawn at each level: canvas pixels for one of the screen's (null: as the page asks), and held to 30 a second */
export const STEPS = [
  { dpr: null, hold: false },
  { dpr: 1, hold: false },
  { dpr: 1, hold: true },
  { dpr: 0.8, hold: true },
  { dpr: 0.65, hold: true },
] as const
export type PaceLevel = 0 | 1 | 2 | 3 | 4
/** (item 1833) whether they're held to 30 just now (scene/render/FramePacer's to say): a frame then takes that long however quickly it's drawn */
export const HELD = { on: false }
/** who draws the view's frames: the browser's own loop; the pacer by hand, held to 30 or the game at another speed; or (item 1833) nobody, the
 * shop out of sight under a phone's card */
export const drawnBy = (held: boolean, speed: number, covered: boolean): 'loop' | 'hand' | 'none' => (covered ? 'none' : held || speed !== 1 ? 'hand' : 'loop')
const LAST = (STEPS.length - 1) as PaceLevel

export type Pace = {
  /** 0 as the page asks; 1 one canvas pixel per screen pixel; 2 that, and held to 30 a second; (item 1833) 3 and 4 that, and smaller (STEPS) */
  level: PaceLevel
  /** its own clock (s): the real time it's been running */
  clock: number
  /** not judged till then (its clock): the page just opened, or something big just happened */
  holdTill: number
  /** this stretch's frames (s), and as long as each would have been with all of it drawn, and how long it's been */
  frames: number[]
  evers: number[]
  span: number
  /** stretches in a row that were slow, and (drawn lightly) fast */
  slow: number
  fast: number
  /** times it has gone back to the full resolution, and tried going without the 30 and found it still slow */
  ups: number
  fails: number
  /** held to 30, when it next tries going without (its clock) */
  tryAt: number
  /** this stretch is such a try */
  trying: boolean
  /** the last stretch judged: its typical frames a second */
  fps: number
  /** (item 1833) just drawn smaller: how fast it was before (0: not just now) */
  before: number
  /** drawing it smaller made it no faster: not tried again */
  stuck: boolean
  /** stretches in a row at the end of its steps and still far too slow; and once there've been enough of them: too much for the machine */
  low: number
  beaten: boolean
}

/** (`level`: where it settled the last time (item 1833); it tries for better after a while, as if it had come to it now) */
export const newPace = (level: PaceLevel = 0): Pace => ({ level, clock: 0, holdTill: PACE.WARMUP_S, frames: [], evers: [], span: 0, slow: 0, fast: 0, ups: 0, fails: 0, tryAt: level >= 2 ? PACE.WARMUP_S + PACE.TRY_S : Infinity, trying: false, fps: 0, before: 0, stuck: false, low: 0, beaten: false })

/** something big has just happened: not judged for a while (`s` seconds), and the stretch so far thrown away */
export function holdPace(p: Pace, s: number = PACE.HOLD_S) {
  p.holdTill = Math.max(p.holdTill, p.clock + s)
  p.frames.length = p.evers.length = 0
  p.span = 0
  p.slow = 0
  p.fast = 0
  p.low = 0
}

/** (item 1833) whether this stretch is to tell how fast it is with all of it drawn, nothing of the still room kept (scene/render/keptRoom): a try without the 30, or
 * a size up; and the first one drawn smaller, to see if that helps: what's kept would be kept anew at its new size just then */
export const seesWhole = (p: Pace) => p.trying || p.before > 0

/** the typical one of a stretch's frames, as frames a second */
const typical = (l: number[]) => 1 / l.sort((a, b) => a - b)[l.length >> 1]
/** a frame of `dt` real seconds (`ever`: as long as it would have been with all of it drawn): 'down' when it's just stepped down, 'up' when it's just stepped
 * up (`level` is where it is now) */
export function paceFrame(p: Pace, dt: number, ever = dt): 'down' | 'up' | null {
  p.clock += Math.min(dt, 0.5)
  if (p.clock < p.holdTill) return null
  if (dt > PACE.HITCH_S) { p.frames.length = p.evers.length = 0; p.span = 0; return null }
  p.frames.push(dt)
  p.evers.push(ever)
  p.span += dt
  if (p.span < PACE.WINDOW_S) return null
  const fps = typical(p.frames), all = typical(p.evers)
  p.fps = fps
  p.frames.length = p.evers.length = 0
  p.span = 0
  // (a try without the 30, or a size up: kept if it's keeping up, held again if not, and the next try twice as far off)
  if (p.trying) {
    p.trying = false
    if (all >= (STEPS[p.level].hold ? PACE.HOLD_FPS : PACE.LAG_FPS)) { if (STEPS[p.level].hold) p.tryAt = p.clock + PACE.TRY_S * 2 ** p.fails; return null }
    p.level = (p.level + 1) as PaceLevel
    p.fails++
    p.tryAt = p.clock + PACE.TRY_S * 2 ** p.fails
    return 'down'
  }
  if (p.level >= 2) {
    // (item 1833: just drawn smaller, and no faster for it: put back as it was, and left so)
    if (p.before > 0) {
      const helped = fps >= PACE.HOLD_FPS || all >= p.before * PACE.GAIN
      p.before = 0
      if (!helped) { p.level = (p.level - 1) as PaceLevel; p.stuck = true; return 'up' }
    }
    // (it can't hold 30: the picture smaller, while there's a smaller one that may help)
    if (fps < PACE.HOLD_FPS) {
      if (!p.stuck && p.level < LAST) {
        if (++p.slow < PACE.SLOW_WINDOWS) return null
        p.slow = 0
        p.before = all
        p.level = (p.level + 1) as PaceLevel
        p.tryAt = p.clock + PACE.TRY_S * 2 ** p.fails
        return 'down'
      }
      if (fps < PACE.BEATEN_FPS) { if (++p.low >= PACE.BEATEN_WINDOWS) p.beaten = true } else p.low = 0
      return null
    }
    // (it holds: every stretch is 30, nothing to judge but when to try going without, or a size up)
    p.slow = 0
    p.low = 0
    if (p.clock < p.tryAt) return null
    p.level = (p.level - 1) as PaceLevel
    p.trying = true
    p.fast = 0
    return 'up'
  }
  if (fps < PACE.LAG_FPS) {
    p.fast = 0
    if (++p.slow < PACE.SLOW_WINDOWS) return null
    p.slow = 0
    p.level = p.level === 0 ? 1 : 2
    if (p.level === 2) p.tryAt = p.clock + PACE.TRY_S * 2 ** p.fails
    return 'down'
  }
  p.slow = 0
  if (p.level === 1 && all >= PACE.GOOD_FPS) {
    if (++p.fast < PACE.FAST_WINDOWS * 2 ** p.ups) return null
    p.fast = 0
    p.ups++
    p.level = 0
    return 'up'
  }
  p.fast = 0
  return null
}

/** the most of the game's time one frame may move a figure or a timer on (s): a stall (a hidden tab come back, a hitch) isn't a leap */
export const MAX_FRAME_S = 0.1
/** a frame's step of the game's time, held to MAX_FRAME_S of real time: at x2 a frame carries twice the real time, so the hold is twice as
 * long (item 569: held to 0.1 whatever the speed, under 20 frames a second at x2 the customers, the staff and the cooking fell behind the
 * shop's clock, its timers going by the wall clock; a weak machine at x2 served fewer in an hour) */
export const frameStep = (dt: number, speed: number) => Math.min(dt, MAX_FRAME_S * Math.max(1, speed))
