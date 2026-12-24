import * as THREE from 'three'
import { GPU_SPELLS, PART, PARTS, SPELL_OF, addFrame, newRun, newTally, tally, zoneOf } from '@/game/system/frameCost'
import { isInk } from './inkHull'

/**
 * (item 1913) The times the FPS panel shows (scene/render/fpsPanel), taken as each frame goes by: what the page spends on each part of it, what's drawn in
 * each, and how long the graphics card takes over them. Only while it's shown (`WATCH.on`): else a look at one flag for each draw, and nothing kept.
 *
 * The page's time is taken only as what's drawn turns from one part to another, not draw by draw (`turn`): a thousand draws come in some tens of such spells.
 * The browser gives the time to a tenth of a millisecond, a little early or late by chance: over a second's frames it comes out right. The card's is asked of
 * it (EXT_disjoint_timer_query_webgl2, a question for each spell, answered some frames later), where the browser has that; it can be asked about one thing at
 * a time, so people and things are told apart in the page's time only.
 */
export const WATCH = {
  on: false,
  run: newRun(),
  /** what was spent since it was last read (`readWatch`): the page's time, the draws and the triangles by part, the card's by spell, and the frames it was over */
  ms: new Float64Array(PARTS.length), draws: new Float64Array(PARTS.length), tris: new Float64Array(PARTS.length), card: new Float64Array(GPU_SPELLS),
  frames: 0, cards: 0, span: 0, turns: 0, asked: 0,
  /** whether the browser tells the card's time */
  asks: false,
  /** near, middle and far, at rest and on the move (ZONES, two each) */
  zones: Array.from({ length: 6 }, newTally),
}

let renderer: THREE.WebGLRenderer | null = null
/** the part being timed (-1: none), since when, and what had been drawn by then */
let part = -1, since = 0, calls0 = 0, tris0 = 0
const ms = new Float64Array(PARTS.length), draws = new Float64Array(PARTS.length), tris = new Float64Array(PARTS.length)
/** on to another part: what's gone by put down to the one before. (what's drawn is counted afresh once the shadows are done: never less than nothing) */
let turns = 0
function turn(to: number) {
  const t = performance.now(), i = renderer!.info.render
  turns++
  if (part >= 0) {
    ms[part] += t - since
    if (i.calls > calls0) { draws[part] += i.calls - calls0; tris[part] += i.triangles - tris0 }
  }
  part = to; since = t; calls0 = i.calls; tris0 = i.triangles
  ask(to < 0 ? -1 : SPELL_OF[to])
}
/** (for what draws of its own accord in the middle of another's turn: drawTogether, behindRoom) the part it is from here on; the one it was, to be put back */
export function partIs(to: number): number { const was = part; if (WATCH.on && part >= 0 && to >= 0 && to !== part) turn(to); return was }

// ── the card's time ──
type Timer = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }
let gl: WebGL2RenderingContext | null = null, timer: Timer | null = null
/** the most questions a frame (what's drawn together goes from solid to outlines and back a few dozen times), past which only the see-through has one of its own;
 * and how many may wait for their answers. The asking takes the card's driver a little itself (a frame of 26 ms some 0.6 longer with every one of them asked about):
 * asked of two frames in five, never the same ones of anything that comes round every second or third (ASK_STEP) */
const ASK_MOST = 64, WAITING_MOST = 480, LAST_SPELL = SPELL_OF[PART.clear], ASK_SHARE = 0.4, ASK_STEP = 0.618034
let spell = -1, asked = 0, open = false, asking = 0, asks = false
const waiting: { q: WebGLQuery; spell: number; of: number }[] = [], spare: WebGLQuery[] = []
function ask(to: number) {
  if (!asks || timer === null || gl === null || to === spell) return
  const enough = asked >= ASK_MOST && to !== LAST_SPELL
  if (open && to >= 0 && enough) return
  if (open) { gl.endQuery(timer.TIME_ELAPSED_EXT); open = false }
  spell = to
  if (to < 0 || enough || waiting.length >= WAITING_MOST) return
  const q = spare.pop() ?? gl.createQuery()
  if (!q) return
  gl.beginQuery(timer.TIME_ELAPSED_EXT, q)
  waiting.push({ q, spell: to, of: asking }); open = true; asked++
}
/** the answers that have come, in the order they were asked; how many frames they're all in for */
function answers() {
  if (timer === null || gl === null || waiting.length === 0) return
  const lost = gl.getParameter(timer.GPU_DISJOINT_EXT) as boolean
  while (waiting.length > 0) {
    const a = waiting[0]
    if (open && waiting.length === 1) break
    if (!gl.getQueryParameter(a.q, gl.QUERY_RESULT_AVAILABLE)) break
    const ns = gl.getQueryParameter(a.q, gl.QUERY_RESULT) as number
    waiting.shift(); spare.push(a.q)
    // (the card did something else in between: its clock's no good for these)
    if (!lost) WATCH.card[a.spell] += ns / 1e6
    if (waiting.length === 0 || waiting[0].of !== a.of) { if (!lost) WATCH.cards++ }
  }
}

// ── whose each draw is ──
const PEOPLE = new WeakMap<THREE.Object3D, boolean>()
/** one of a person's (the cat's too): their skin, or what hangs on their bones or is in their hands */
function ofPerson(o: THREE.Object3D) {
  let v = PEOPLE.get(o)
  if (v === undefined) {
    v = false
    for (let a: THREE.Object3D | null = o; a !== null && !v; a = a.parent) v = (a as THREE.SkinnedMesh).isSkinnedMesh === true || (a as THREE.Bone).isBone === true || a.userData.person === true || a.userData.staffId !== undefined || a.userData.guest !== undefined
    PEOPLE.set(o, v)
  }
  return v
}
const partOf = (m: THREE.Material, o: THREE.Object3D) => (m.transparent ? PART.clear : isInk(m) ? (ofPerson(o) ? PART.peopleInk : PART.thingInk) : ofPerson(o) ? PART.people : PART.things)

const KEY = Symbol.for('jgs-frame-watch')
/** installed once, as the renderer's made: the outermost, so that what the others leave out is told as it is, not at all */
export function watchFrames(r: THREE.WebGLRenderer) {
  const own = r as unknown as Record<symbol, boolean>
  if (own[KEY]) return
  own[KEY] = true
  renderer = r
  const draw = r.renderBufferDirect.bind(r), render = r.render.bind(r), maps = r.shadowMap as unknown as { render: (...a: unknown[]) => void }, cast = maps.render.bind(maps)
  /** in the shop's own picture; in another's (the street on the door's screen, a mirror's), drawn before it or in the midst of it */
  let inside = false, other = false
  r.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    if (inside && !other && scene !== null) { const p = partOf(material as THREE.Material, object); if (p !== part) turn(p) }
    draw(camera, scene, geometry, material, object, group)
  }
  maps.render = (...a) => {
    if (!inside || other) return cast(...a)
    turn(PART.shadow)
    try { cast(...a) } finally { turn(PART.pick) }
  }
  r.render = (scene, camera) => {
    if (!WATCH.on || other || part < 0) return render(scene, camera)
    if (inside || r.getRenderTarget() !== null || !(scene as THREE.Scene).isScene) {
      const was = part
      other = true; turn(PART.pictures)
      // (its draws counted from nothing: three starts the count over for each picture)
      try { render(scene, camera) } finally { other = false; calls0 = tris0 = 0; turn(was) }
      return
    }
    // (what the scene does as it's about to be drawn, between where everything's worked out and what's in view picked)
    const was = scene.onBeforeRender, mine: typeof was = function (this: THREE.Object3D, ...a) { const on = inside && !other && part >= 0; if (on) turn(PART.hooks); try { was.apply(this, a) } finally { if (on) turn(PART.pick) } }
    scene.onBeforeRender = mine
    inside = true; turn(PART.place)
    try { render(scene, camera) } finally { inside = false; if (scene.onBeforeRender === mine) scene.onBeforeRender = was; turn(PART.run) }
  }
}

// ── a frame, from its start to the next one's ──
let startAt = -1, doneAt = -1, paintMs = -1, redrawMs = -1, drawnAt = 0, stillAt = 0
const news = [0, 0, 0], had = [0, 0, 0], look = new Float64Array(16)
/**
 * Two words left with the browser as a frame's drawn: one to come back as soon as it can be (the page laid out and painted: `paint`), the other once there's
 * nothing else to do (what React had to draw again done, and any timer's own: `redraw`). Neither back by the next frame: the page was at it all the while.
 * (Not messages to itself, React's own way: a busy page has them wait till it's gone over everything else, and all of that was put down to the paint)
 */
type Later = { postTask?: (f: () => void, o: { priority: 'user-blocking' | 'background' }) => Promise<unknown> }
const later = typeof window === 'undefined' ? undefined : (window as unknown as { scheduler?: Later }).scheduler
const back = (of: number, last: boolean) => {
  if (of !== asking || doneAt < 0) return
  const t = performance.now() - doneAt
  if (last) redrawMs = Math.max(0, t - Math.max(0, paintMs)); else paintMs = t
}
function leaveWord(of: number) {
  if (later?.postTask) { later.postTask(() => back(of, false), { priority: 'user-blocking' }).catch(() => {}); later.postTask(() => back(of, true), { priority: 'background' }).catch(() => {}) }
  else setTimeout(() => { back(of, false); back(of, true) }, 0)
}
/** how long after the camera last moved it counts as at rest (ms): the still room's kept from about then (scene/render/keptRoom) */
const REST_MS = 400
/** a frame longer than this isn't one: the page was put away, or stopped in the debugger */
const GAP_MS = 1500

/** a frame starting: the one before it done with, and put down. `skip`: nothing's drawn just now (the page put away) */
export function frameStarts(skip = false) {
  const t = performance.now()
  if (startAt >= 0 && doneAt >= 0) {
    const whole = t - startAt
    if (whole < GAP_MS) {
      // (no word back yet: the page's been at it all the while)
      ms[PART.paint] = paintMs >= 0 ? paintMs : t - doneAt
      ms[PART.redraw] = paintMs < 0 ? 0 : redrawMs >= 0 ? redrawMs : t - doneAt - paintMs
      addFrame(WATCH.run, whole, t, ms, news)
      for (let i = 0; i < PARTS.length; i++) { WATCH.ms[i] += ms[i]; WATCH.draws[i] += draws[i]; WATCH.tris[i] += tris[i] }
      WATCH.frames++; WATCH.span += whole
      tally(WATCH.zones[2 * zone + (t - stillAt > REST_MS ? 0 : 1)], whole)
    }
  }
  ms.fill(0); draws.fill(0); tris.fill(0)
  WATCH.turns += turns; WATCH.asked += asked; turns = 0
  paintMs = redrawMs = doneAt = -1; asked = 0; asking++
  answers()
  if (skip || renderer === null) { startAt = -1; part = -1; return }
  startAt = drawnAt = t
  part = -1; spell = -1; asks = (asking * ASK_STEP) % 1 < ASK_SHARE
  turn(PART.run)
}
let zone = 0
/** its picture drawn: what's left of it is the page's and the browser's. `away`: how far the camera is off what it looks at (metres) */
export function frameDrawn(camera: THREE.Camera, away: number) {
  if (startAt < 0) return
  turn(-1)
  const i = renderer!.info, now = [i.programs?.length ?? 0, i.memory.textures, i.memory.geometries]
  for (let k = 0; k < 3; k++) { news[k] = Math.max(0, now[k] - had[k]); had[k] = now[k] }
  const e = camera.matrixWorld.elements
  for (let k = 0; k < 16; k++) if (Math.abs(look[k] - e[k]) > 1e-5) { look[k] = e[k]; stillAt = drawnAt }
  zone = zoneOf(away)
  doneAt = performance.now()
  leaveWord(asking)
}
/** (as it's shown: from nothing) */
export function startWatch() {
  if (!renderer || WATCH.on) return
  gl = renderer.getContext() as WebGL2RenderingContext
  timer ??= gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null
  WATCH.asks = timer !== null
  WATCH.run = newRun(); WATCH.zones = Array.from({ length: 6 }, newTally)
  clear()
  const i = renderer.info
  had[0] = i.programs?.length ?? 0; had[1] = i.memory.textures; had[2] = i.memory.geometries
  startAt = doneAt = -1; part = -1
  WATCH.on = true
}
export function stopWatch() {
  if (!WATCH.on) return
  if (part >= 0) turn(-1)
  WATCH.on = false; startAt = -1
}
const clear = () => { WATCH.ms.fill(0); WATCH.draws.fill(0); WATCH.tris.fill(0); WATCH.card.fill(0); WATCH.frames = WATCH.cards = WATCH.span = WATCH.turns = WATCH.asked = 0 }

/** what the frames since it was last read came to, a frame of them on average; `fine`: how many of the canvas's dots there are to one of the screen's */
export type Seen = { fps: number; frameMs: number; ms: number[]; draws: number[]; tris: number[]; card: number[] | null; busy: number; cardMs: number | null; fine: number; turns: number; asked: number }
export function readWatch(): Seen | null {
  const n = WATCH.frames
  if (n === 0) return null
  const each = (a: Float64Array) => Array.from(a, (x) => x / n), spent = each(WATCH.ms)
  const card = WATCH.cards > 0 ? Array.from(WATCH.card, (x) => x / WATCH.cards) : null
  const seen: Seen = { fps: (1000 * n) / WATCH.span, frameMs: WATCH.span / n, ms: spent, draws: each(WATCH.draws), tris: each(WATCH.tris), card, busy: spent.reduce((a, b) => a + b, 0), cardMs: card === null ? null : card.reduce((a, b) => a + b, 0),
    fine: renderer!.getPixelRatio() / (window.devicePixelRatio || 1), turns: WATCH.turns / n, asked: WATCH.asked / n }
  clear()
  if (import.meta.env.DEV) Object.assign(window, { __frames: { last: seen, run: WATCH.run, zones: WATCH.zones } })
  return seen
}
