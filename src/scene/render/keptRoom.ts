import * as THREE from 'three'
import { HELD } from '@/game/system/framePace'
import { keep } from '@/game/system/hotKeep'
import { hookRender } from '@/scene/kit/sceneHook'
import { BEHIND } from './behindRoom'
import { CELLS, CELL_ONLY } from './cellRuns'
import { TOGETHER } from './drawTogether'
import { MERGE_DRAWN } from './hiddenMatrices'
import { BLOCK, CASTS, DIM, STEPS, askPrograms, spotsBy, type Program, type Programs } from './keptSheet'
import { WINDOW_SWINGS } from './indoorSun'
import { WHITE_MAP } from './materialNormalize'
import { asGood, paintingOf, poolPictures, poolTurned, wroteOn } from './picturePool'
import { QUALITY } from './quality'
import { MERGE_TURNS, WAIT_MAX, mergeState, takeOut } from './worldMerge'

/**
 * (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」) The still room drawn once while the camera stands still. Most of what a
 * frame draws is the same as in the frame before: open with a crowd, some 300 of the overview's 700 draws are of what stands still and solid,
 * each some 22 µs of the page's time and 18 of the browser's GPU process, and every dot of it lit afresh by the graphics card, which is what a
 * laptop's built-in one has least of.
 *
 * Once the camera's been still a moment, what stands still is drawn by itself once, and what the canvas then holds is remembered: the colour and the
 * depth of every dot, of each of the places in it the canvas looks at (its samples: some of them in front of an edge, some behind it). Each frame from
 * then on begins with that put back in a sheet or two, and three draws only the rest, what moves and what's see-through, in among it as ever. What
 * isn't the same from frame to frame on what stands still is put back with it:
 *   - the fire's flicker: its share of the picture is kept apart, and as much of it added or taken off as it's stronger or weaker now than then
 *     (at the hearth it's seen on six dots of ten);
 *   - the daylight the door lets in, more or less of it as it's slid open and shut, and the light of a lamp that's turned up and down now and again, the
 *     freezer's as its lid's opened (their shares kept apart the same way);
 *   - the shadows of what moves, falling on it: what the casting lamps give each dot is kept apart, the sun's or the moon's by itself, and how much of
 *     it gets there is asked of their maps each frame, three's own way.
 * What's kept is looked at every frame: anything of it moved, hidden, painted or lit otherwise opens a hole in the kept picture, just its place on
 * the screen: all in it's drawn as ever, and it's kept anew, there and then if there isn't much in it, else a little at a time; if it's something
 * that may go on for a while (a lamp coming on, a door swinging), once it's done. To keep a place anew is some hundreds of draws, as many as a thing
 * takes to be drawn for some seconds: so what's come or has changed is drawn as ever till it's stood still for longer than that. The light of day itself
 * changing, or the camera moved: everything's drawn as ever. Where it's all been more than it spares, a slow machine with a full shop: left alone for a
 * while, its memory (some 82 bytes a dot) given back. `?kept=0`: off, to set the two side by side
 *
 * What comes and goes all evening is small, a cup, a plate, what's on the grill (forty of them a second come to rest in the overview, nine in ten less
 * than a hundredth of the picture): once one's moved, it's kept by itself from then on, in pages of such ones (Small), by a few draws of its own and none
 * of what's round about, and all of those are laid over the room in one sheet, each sample where it's in front. As it goes again there's nothing to be
 * done: the room under it is as it was
 *
 * Whether it's any quicker is told by the frames themselves (`time`): no graphics card's asked what it is, and one may lay a sheet over all the picture no
 * faster than it draws the room. Nor is it used again in a tab whose 3D view was once lost (`LOST`)
 */
const ASKED_OFF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('kept') === '0'
/** the browser took the graphics card's memory back in this tab, and the page came back for it (app/screen/AppCanvas): some 170 MB of it and more are this
 * one's own, so a machine short of it isn't asked for them again, to come to it over and over */
const LOST = 'canteen-kept-lost'
const notHere = () => { if (ASKED_OFF) return true; try { return sessionStorage.getItem(LOST) !== null } catch { return false } }

/** how long the camera's been still before what's drawn is noted, and how long a thing must keep still from then to be kept (ms) */
const REST_MS = 300, STILL_MS = 400
/** how many draws a frame may be given to keep what's open anew (a longer one more: LONG_MS); how often what isn't kept yet is gone over, and how long what's come since, or has
 * changed, must have kept still, to be kept in the room, whatever's near it drawn anew with it (`look`, `wait`), or by itself, being small (`glance`,
 * `soon`; ms); how much of the picture a small thing is at the most, and how high the pages of such ones are, of the picture's height; how many draws all
 * this may have cost over what it's spared, before it's left alone for a while (`owed`; of a shop with more in it, what it is to keep it all AT_FIRST times over).
 * (The tests' to change: a machine that can hardly draw any more, a shop where all goes faster, a picture of so few dots that nothing in it is small) */
export const PACE = { atOnce: 100, look: 3000, wait: 5000, glance: 700, soon: 600, small: 0.012, pages: 0.3, owed: 40000, weigh: 2000, watch: 10000, warm: 10000 }
/** a frame that takes longer than this (ms) is given that much more to keep things anew by, up to so many times as much: what comes and goes in the shop goes
 * by the clock, and a slow machine that can't keep up with it has nothing of what it's kept */
const LONG_MS = 40, MORE = 2
/** whether it's worth it here, by how long frames take (ms): each time the camera's come to rest, what's kept, for so long (PACE.weigh), beside the last there
 * were as ever. Not counted: the first few after a turn from the one to the other (the graphics card is some behind the page), one held up by something else;
 * nor any for so long after the page has come up (PACE.warm), or something big has happened (KEPT.holdTill: the shop opening or shutting). As ever no slower
 * than so much, it keeps up with the screen (or, held to 30, with that): as good then, if it's no slower; else it's to be quicker by so much. Not so, it stands
 * aside for so long and is set beside that afresh. So many times running (one more for each time it was quicker before, up to as many again: a moment's bad luck
 * isn't it), and slower than ever by more than so little (NO_WORSE), it's given up: tried again only where a frame as ever takes no more than so much of what it
 * took there (QUIETER), the shop shut again. Just no quicker, it's left alone for a while (as below): where the page is what's slow, the shop full, it's of no
 * use, and of the most once that's shut.
 * And from then on all the while the camera rests, by so long at a time (PACE.watch): just kept, all of it's as it was; what comes and goes in the shop, some of
 * it kept anew over and over, tells only in the long run, and the shop fills. Slower than ever, it stands aside, and that same while is set beside as ever as it
 * is now: slower than that too, so many times running, and it's given up as well */
const BEHIND_BY = 3, HITCH_MS = 250, SCREENS_MS = 1000 / 55, HELD_MS = 1000 / 28, AS_GOOD = 1.1, NO_WORSE = 1.03, QUICKER = 0.97, TIMES = 3, ASIDE_MS = 1000, QUIETER = 2 / 3
/** how long it's left alone then (ms): a machine with its hands full, slower than what goes on in the shop, or a sky that's never the same, so that what's
 * kept has to be kept anew before it's been of any use. Each time twice as long, up to so much, till it's gone well for as long as that; tried at once from
 * where else the camera comes to rest. How many draws it is to keep a thing anew, and to look one over that's kept, every frame; and how many times over
 * a full shop on a slow machine may have all kept anew till it begins to pay */
const ALONE_MS = 30000, ALONE_MOST = 240000, DRAWS = 9, LOOKED = 0.15, AT_FIRST = 6
/** a piece of the room's merge whose picture or colour has changed so many times within so long (the till's card, once a second) is drawn by itself for a
 * while (ms) */
const FLIPS = 3, FLIPS_MS = 30000
/** how long a part opened for what may go on changing (a lamp, a window; anything that was opened just there so lately) has been left alone before
 * it's kept anew; all of it, the light of day being otherwise (ms) */
const QUIET_MS = 120, LATELY_MS = 400, SETTLE_MS = 300
/** how long a frame where the merged pieces are may be worked out for (ms) */
const FIND_MS = 2
/** copies of one shape, no more than so many: each looked at by itself for where it is */
const EACH = 400, PARTS = 24
/** the holes together bigger than so much of the picture: all of it drawn as ever till it's kept anew; how much of it what's come since may open
 * at a time (a good deal of the picture's waiting to be kept, the page just come up: all of it at once, but not again so soon, nor for a lamp, ms); two
 * holes made one if that's no bigger than so many times the two */
const TOO_BIG = 0.65, AT_A_TIME = 0.25, A_LOT = 0.75, A_LOT_MS = 15000, AS_ONE = 1.25
/** small things kept as one, no more than so many, having come to rest within so long of each other (ms) */
const AS_A_SET = 16, SET_MS = 300
/** so many draws at a time for the depths; a part of the picture with more in it than so many is taken in shares, no more than so many */
const FEW = 20, CROWD = 90, SHARES = 16
/** so much of what's kept in the holes, and it's as good to draw it all as ever; a canvas smaller than this each way (its dots) isn't worth it, and one
 * with more dots than so many would take too much of the graphics card's memory (some 70 bytes a dot) */
const MOSTLY = 0.8, LEAST = 32, MOST = QUALITY.tier === 'high' ? 6.2e6 : 4.2e6
/** a pool of pictures shown otherwise in so many frames running (each within so long of the last, ms): it runs on, and isn't kept */
const RUNS_ON = 4, RUNS_MS = 500
/** how much a lamp may differ from what it was, of its strength, for it to be the same to the eye; how weak it's as good as out; how far it may
 * be from where it was (three works it out from the camera's place); how much light more or less is none to the eye, whatever it falls on */
const SAME = 0.004, OUT = 1e-4, NEAR = 1e-3, UNSEEN = 1e-3
/** the light of day (what's lit all over): how much it may change for what's kept to be as good (a step of one in 255 at the brightest) */
const DAY = 0.008
/** how near what a shader of its own's told must be to what it was; and where a thing is (world units) */
const A_HAIR = 5e-4, UNMOVED = 1e-6
/** the lamp that flickers: how many frames running it's changed for it to be known for it; so many, all of the room's kept anew with it as one; how many
 * its strength of late is the mean of */
const FLICKERS = 3, FLICKERS_NOW = 60, LATELY = 60
const STANDS = 0, OTHERWISE = 1, OTHERS = 2

type Args = Parameters<THREE.WebGLRenderer['renderBufferDirect']>
type Geometry = Args[2]
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = THREE.Material & Record<string, any>
type Attribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute
/** a part of the picture, in its dots: from, and up to */
export type Rect = { x0: number; y0: number; x1: number; y1: number }
export const touching = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1
const holds = (a: Rect, b: Rect) => a.x0 <= b.x0 && a.y0 <= b.y0 && a.x1 >= b.x1 && a.y1 >= b.y1
const empty = (a: Rect) => a.x1 <= a.x0 || a.y1 <= a.y0
const NOWHERE: Rect = { x0: 0, y0: 0, x1: 0, y1: 0 }
const both = (a: Rect, b: Rect): Rect => ({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) })
const areaOf = (a: Rect) => (empty(a) ? 0 : (a.x1 - a.x0) * (a.y1 - a.y0))
export const around = (a: Rect, b: Rect): Rect => (empty(a) ? b : empty(b) ? a : { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })

/** nearer the camera than this nothing's drawn (three's own nearest is no nearer) */
const NEAREST = 0.05
const CORNER = new Float64Array(24)
/** a box's place on the picture, in its dots, a little to spare; of one that's partly behind the camera, that of what's before it (`vp` the camera's
 * two matrices multiplied, `world` where the box's frame is: null, it's the world's) */
export function dotsOf(b: ArrayLike<number>, at: number, world: THREE.Matrix4 | null, vp: ArrayLike<number>, w: number, h: number, pad = 2): Rect {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = false
  const m = world?.elements, c = CORNER
  /** a place as the camera has it, sideways, up and how far off */
  const spot = (a: number, d: number, q: number) => {
    const u = (a / q + 1) * 0.5 * w, v = (d / q + 1) * 0.5 * h
    if (u < x0) x0 = u
    if (u > x1) x1 = u
    if (v < y0) y0 = v
    if (v > y1) y1 = v
  }
  for (let i = 0; i < 8; i++) {
    let x = b[at + (i & 1 ? 3 : 0)], y = b[at + (i & 2 ? 4 : 1)], z = b[at + (i & 4 ? 5 : 2)]
    if (m) { const a = x, c = y, d = z; x = m[0] * a + m[4] * c + m[8] * d + m[12]; y = m[1] * a + m[5] * c + m[9] * d + m[13]; z = m[2] * a + m[6] * c + m[10] * d + m[14] }
    const q = (c[3 * i + 2] = vp[3] * x + vp[7] * y + vp[11] * z + vp[15])
    c[3 * i] = vp[0] * x + vp[4] * y + vp[8] * z + vp[12]; c[3 * i + 1] = vp[1] * x + vp[5] * y + vp[9] * z + vp[13]
    if (q > NEAREST) spot(c[3 * i], c[3 * i + 1], q); else behind = true
  }
  // (cut off where nothing's drawn any more: where each of its edges goes through there)
  if (behind) for (let i = 0; i < 8; i++) for (const k of [1, 2, 4]) {
    if (i & k) continue
    const j = i | k, a = c[3 * i + 2], d = c[3 * j + 2]
    if ((a > NEAREST) === (d > NEAREST)) continue
    const t = (NEAREST - a) / (d - a)
    spot(c[3 * i] + (c[3 * j] - c[3 * i]) * t, c[3 * i + 1] + (c[3 * j + 1] - c[3 * i + 1]) * t, NEAREST)
  }
  if (x0 > x1) return NOWHERE
  return { x0: Math.max(0, Math.floor(x0) - pad), y0: Math.max(0, Math.floor(y0) - pad), x1: Math.min(w, Math.ceil(x1) + pad), y1: Math.min(h, Math.ceil(y1) + pad) }
}

/** a material as it was as something in it was kept: its numbers, the first `exact` of them the same or it's another, those up to `own` (what its own
 * shader's told) but for a hair, the rest to the eye; `off` the first of them that's otherwise now (-1: none) */
type Look = { m: Any; pool: boolean; nums: Float64Array; n: number; exact: number; own: number; turn: number; off: number }
/** what a thing's under, looked at once a frame for all that's under it */
type Above = { o: THREE.Object3D; up: Above | null; turn: number; shown: boolean }
/** a thing kept, and all it was as it was */
type Kept = {
  o: THREE.Mesh; g: Geometry; m: Any; receive: boolean; layers: number; above: Above
  at: Float64Array; names: string[]; attrs: Attribute[]; version: number; index: THREE.BufferAttribute | null; from: number; many: number
  copies: number; places: Attribute | null; tints: Attribute | null
  look: Look
  /** when three draws it, of two in the very same place the later one shows: its program's number (sorted by first, then by its material's), and its turn as
   * it was last drawn */
  prog: number; order: number
  /** since when it's been as it is; when what isn't kept was last gone over with it there */
  since: number; met: number
  /** cut out by its picture: how it's drawn for its depth (cutKind) */
  cut: string | null
  /** a pool of pictures: how many frames running it's been shown otherwise, and when it last was */
  pool: boolean; turns: number; turned: number
  /** its place on the picture; and that of each stretch of the room it's in (the room's merge's), or of each of its copies */
  rect: Rect; cells: Rect[] | null
  /** kept by itself, not in the room's own picture: with which others */
  small: Small | null
}
/** small things kept by themselves, one over another on the picture and at rest since the same moment (a fish, its skin, its ink line): where they are on
 * it, and in the pages of such ones (null: not on the picture) */
type Small = { things: Kept[]; rect: Rect; at: number; slot: Slot | null }
/** a part of the picture that's no longer as it's kept: what of the kept is in it; when it was last changed, and how long from then it's to be left
 * alone before it's kept anew (0: at once); the keeping of it anew, as far as that's got (null: not begun) */
type Hole = { rect: Rect; near: Kept[] | null; at: number; wait: number; work: Generator<number, void, void> | null }

/** a place in the pages of the small ones */
export type Slot = { x: number; y: number; w: number }
type Row = { y: number; h: number; used: Slot[] }
/** the rows there may be in them, by how high */
const HIGH = [8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512]
/** places given out in pages so big: in rows, each for what's about as high as it is, the first gap that's wide enough */
export function placesIn(wide: number, high: number) {
  const rows: Row[] = []
  /** where in a row there's a gap so wide (-1: nowhere) */
  const gap = (r: Row, w: number) => { let x = 0; for (const s of r.used) { if (s.x - x >= w) return x; x = s.x + s.w } return wide - x >= w ? x : -1 }
  const top = () => { const r = rows[rows.length - 1]; return r ? r.y + r.h : 0 }
  return {
    /** null: no room for it just now */
    take(w: number, h: number): Slot | null {
      const c = HIGH.find((x) => x >= h)
      if (c === undefined || w > wide) return null
      let row = rows.find((r) => r.h === c && gap(r, w) >= 0)
      if (!row && top() + c <= high) rows.push((row = { y: top(), h: c, used: [] }))
      row ??= rows.find((r) => r.h > c && r.used.length === 0) ?? rows.find((r) => r.h > c && r.h <= 2 * c && gap(r, w) >= 0)
      if (!row) return null
      const s = { x: gap(row, w), y: row.y, w }, i = row.used.findIndex((q) => q.x > s.x)
      row.used.splice(i < 0 ? row.used.length : i, 0, s)
      return s
    },
    give(s: Slot) {
      const r = rows.find((q) => q.y === s.y)!
      r.used.splice(r.used.indexOf(s), 1)
      while (rows.length && !rows[rows.length - 1].used.length) rows.pop()
    },
    clear() { rows.length = 0 },
  }
}

// ── a material's numbers ──
const NUMS = 1024
const read = new Float64Array(NUMS)
/** how many of those just read must be the very same, and up to where they're its own shader's; whether there was one that can't be told of */
let exact = 0, ownTo = 0, unknown = false
const PICTURES = ['map', 'emissiveMap', 'normalMap', 'alphaMap', 'aoMap', 'lightMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'gradientMap', 'envMap', 'specularMap'] as const
/** which picture and which painting of it, and how it's laid */
function pictureOf(t: THREE.Texture | null | undefined, into: Float64Array, n: number): number {
  if (!t) { into[n] = -1; return n + 1 }
  into[n] = t.id; into[n + 1] = paintingOf(t)
  if (!t.matrixAutoUpdate) return n + 2
  const a = t.offset, b = t.repeat
  into[n + 2] = a.x; into[n + 3] = a.y; into[n + 4] = b.x; into[n + 5] = b.y; into[n + 6] = t.rotation
  return n + 7
}
/** what three itself gives every shader of its own kinds; and what's looked after by itself (the lamps; the daylight, scene/render/indoorSun) */
const THREES = new Set(Object.values(THREE.ShaderLib).flatMap((l) => Object.keys(l.uniforms)))
const LAMPS = new Set(Object.keys(THREE.UniformsLib.lights)), DAYLIT = /^jgs(Indoor|Win|Occ)/
/** the names of what a material's own shader is told, as it was last made up (`of`) */
const OWN = new WeakMap<THREE.Material, { of: object; names: string[] }>()
function ownNames(m: Any, u: Record<string, THREE.IUniform>): string[] {
  let o = OWN.get(m)
  if (o?.of !== u) OWN.set(m, (o = { of: u, names: Object.keys(u).filter((k) => !DAYLIT.test(k) && !(m.isShaderMaterial === true ? LAMPS : THREES).has(k)) }))
  return o!.names
}
/** whatever a shader may be told, as numbers */
function valueOf(v: unknown, into: Float64Array, n: number): number {
  if (n + 24 > NUMS) { unknown = true; return n }
  if (v === null || v === undefined) { into[n] = -1; return n + 1 }
  if (typeof v === 'number' || typeof v === 'boolean') { into[n] = Number(v); return n + 1 }
  const x = v as Any
  if (x.isTexture === true) { if (runs(x as unknown as THREE.Texture)) unknown = true; return pictureOf(x as unknown as THREE.Texture, into, n) }
  if (x.isColor === true) { into[n] = x.r; into[n + 1] = x.g; into[n + 2] = x.b; return n + 3 }
  if (x.isVector2 === true || x.isVector3 === true || x.isVector4 === true || x.isQuaternion === true) { into[n++] = x.x; into[n++] = x.y; if (x.isVector2 !== true) into[n++] = x.z; if (x.isVector4 === true || x.isQuaternion === true) into[n++] = x.w; return n }
  const l = (x.elements ?? v) as ArrayLike<unknown>
  if (Array.isArray(l) || ArrayBuffer.isView(l)) { for (let i = 0; i < l.length; i++) n = valueOf(l[i], into, n); return n }
  unknown = true
  return n
}
/** all a material's drawn by, read into `into`; how many (`exact`, `ownTo`: which of them are to be how near). `own`: what its shader was made up with */
function numbersOf(m: Any, into: Float64Array, own: Record<string, THREE.IUniform> | undefined): number {
  let n = 0
  unknown = false
  into[n++] = m.version; into[n++] = m.side; into[n++] = m.alphaTest; into[n++] = m.opacity; into[n++] = m.polygonOffsetFactor; into[n++] = m.polygonOffsetUnits
  into[n++] = (m.transparent ? 1 : 0) | (m.depthWrite ? 2 : 0) | (m.depthTest ? 4 : 0) | (m.colorWrite ? 8 : 0) | (m.stencilWrite ? 16 : 0) | (m.polygonOffset ? 32 : 0)
    | (m.vertexColors ? 64 : 0) | (m.flatShading ? 128 : 0) | (m.toneMapped ? 256 : 0) | (m.fog ? 512 : 0) | (m.wireframe ? 1024 : 0) | (m.visible ? 2048 : 0)
  const shader = m.isShaderMaterial === true
  if (!shader) {
    n = pictureOf(m.map, into, n); n = pictureOf(m.emissiveMap, into, n); n = pictureOf(m.normalMap, into, n); n = pictureOf(m.alphaMap, into, n)
    n = pictureOf(m.aoMap, into, n); n = pictureOf(m.lightMap, into, n); n = pictureOf(m.bumpMap, into, n); n = pictureOf(m.roughnessMap, into, n)
    n = pictureOf(m.metalnessMap, into, n); n = pictureOf(m.gradientMap, into, n); n = pictureOf(m.envMap, into, n); n = pictureOf(m.specularMap, into, n)
  }
  exact = n
  if (own) for (const k of ownNames(m, own)) n = valueOf(own[k]?.value, into, n)
  ownTo = n
  if (shader) return n
  const c = m.color, e = m.emissive
  if (c) { into[n++] = c.r; into[n++] = c.g; into[n++] = c.b }
  if (e) { const k = m.emissiveIntensity; into[n++] = e.r * k; into[n++] = e.g * k; into[n++] = e.b * k }
  into[n++] = m.roughness ?? -1; into[n++] = m.metalness ?? -1; into[n++] = m.envMapIntensity ?? -1; into[n++] = m.aoMapIntensity ?? -1; into[n++] = m.lightMapIntensity ?? -1; into[n++] = m.bumpScale ?? -1
  return n
}

// ── what can be kept ──
const NO_DRAW = THREE.Object3D.prototype.onBeforeRender, NO_AFTER = THREE.Object3D.prototype.onAfterRender, NO_MAT = THREE.Material.prototype.onBeforeRender
/** a picture that's painted again without a word of it: a mirror's, a film's */
const runs = (t: THREE.Texture | null | undefined) => !!t && (t.isRenderTargetTexture === true || (t as THREE.VideoTexture).isVideoTexture === true)
/** the draw order three gives what's under a group: the nearest one's above it */
const orderAbove = (o: THREE.Object3D) => { let q = o.parent; while (q !== null && (q as THREE.Group).isGroup !== true) q = q.parent; return q === null ? 0 : q.renderOrder }
/** an ink line, the back of a shape drawn a little bigger: what its own callback does, if it has one, is its width told, by how big the shape is drawn
 * (scene/props/Dish, roasting/pieceLook) */
const isInk = (m: Any) => m.isShaderMaterial === true && m.side === THREE.BackSide && m.uniforms?.uWidth !== undefined
/** a solid thing in one material, whichever its shader, nothing of its own done as it's drawn (but an ink line's width), in no order of its own */
export function keepable(o: THREE.Object3D, g: Geometry, m: Any): boolean {
  const s = o as THREE.SkinnedMesh
  if (s.isMesh !== true || s.isSkinnedMesh === true || (o as THREE.BatchedMesh).isBatchedMesh === true || s.material !== m || o.renderOrder !== 0) return false
  if (m.transparent || !m.depthTest || !m.depthWrite || m.depthFunc !== THREE.LessEqualDepth || !m.colorWrite || m.stencilWrite || m.blending !== THREE.NormalBlending || m.wireframe || m.alphaHash || m.alphaToCoverage) return false
  // (its share of a lamp's light is told by the page's tone curve: one lit, but drawn without it, isn't)
  if (m.toneMapped === false && m.isMeshBasicMaterial !== true && !(m.isShaderMaterial === true && !m.lights)) return false
  // (where it is on the picture is told by its points as its shape has them)
  if (m.displacementMap || g.morphAttributes.position || (g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry) return false
  const pool = poolPictures(o)
  if ((o.onBeforeRender !== NO_DRAW && pool === null && !isInk(m)) || o.onAfterRender !== NO_AFTER || m.onBeforeRender !== NO_MAT) return false
  // (but the one of the room round about, for what shines: drawn once as the page loads)
  if (pool !== null) { for (const t of pool) if (runs(t)) return false } else for (const k of PICTURES) if (k !== 'envMap' && runs(m[k])) return false
  if (isCut(m) && cutKind(o, g, m) === null) return false
  return orderAbove(o) === 0
}
/** how far from a lamp its light, `much` of it, falls to `least` (three's getDistanceAttenuation: `reach` where it ends, 0 nowhere) */
export function farOf(much: number, least: number, reach: number, decay: number): number {
  const at = (d: number) => { const e = reach > 0 ? Math.max(0, 1 - (d / reach) ** 4) : 1; return much * e * e / Math.max(d ** decay, 0.01) }
  return farthest(at, least, reach > 0 ? reach : 1000)
}
/** how far out something that falls away with the distance is still `least`, `most` at the farthest (0: nowhere) */
function farthest(at: (d: number) => number, least: number, most: number): number {
  if (at(0) <= least) return 0
  let lo = 0, hi = most
  for (let i = 0; i < 16; i++) { const d = (lo + hi) / 2; if (at(d) > least) lo = d; else hi = d }
  return hi
}
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const versionOf = (a: Attribute | null | undefined) => (a ? ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data.version : (a as THREE.BufferAttribute).version) : 0)
const readable = (a: Attribute | null | undefined) => !!a && !!((a as THREE.InterleavedBufferAttribute).data?.array ?? (a as THREE.BufferAttribute).array)?.length
const isMerged = (o: THREE.Object3D) => o.userData.worldBatch === true
const BOUNDS = new WeakMap<Attribute, { version: number; box: THREE.Box3 }>()
/** a shape's bounds, as its points are now: three works them out once, and for a shape whose points are written over after that (the menu's tags, let down
 * from their rail) they'd be those of what it was; such a one's gone through again */
function boundsOf(g: Geometry): THREE.Box3 {
  const p = g.attributes.position as Attribute, version = versionOf(p)
  if (version === 0 || !readable(p)) { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox! }
  let b = BOUNDS.get(p)
  if (b?.version !== version) BOUNDS.set(p, (b = { version, box: new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute) }))
  return b!.box
}
/** how far a thing's drawn past its shape: an ink line by its width; what has a shader of its own, whatever that does with its points, a little */
const PLAIN = THREE.Material.prototype.onBeforeCompile, OWN_WAY = 0.03
const pastOf = (m: Any) => { const w = m.isShaderMaterial === true ? m.uniforms.uWidth?.value : undefined; return typeof w === 'number' ? w : m.isShaderMaterial === true || (m.onBeforeCompile !== PLAIN && m.userData.fixedPoints !== true) ? OWN_WAY : 0 }
/** cut out by its picture (more than by materialNormalize's tiny bit that's all but nowhere) */
const isCut = (m: Any) => m.alphaTest > 0.01
/**
 * A dot of the canvas is worked out once, at its middle, for all the samples of it that a shape covers: they're all in a hole of its picture, or none
 * is. As the depths of one of them are drawn with the camera a hair aside (aside), the dot's middle is where that sample is, and its picture would be
 * looked at there: along the rim of every hole a dot would be there by its colour and not by its depth, or the other way round, and what's drawn
 * after would go through a fence it's behind. So what's cut out is drawn by itself then, in a plain material that looks at its picture where the dot's
 * middle was. Two of each kind by turns: three sends a material's picture only as it goes over from another material
 */
const ASIDE = { value: new THREE.Vector2() }
const cutOut = (side: THREE.Side, i: number) => {
  const m = new THREE.MeshBasicMaterial({ name: `KeptRoomCut${i}`, colorWrite: false, map: WHITE_MAP, alphaTest: 0.5, side })
  m.onBeforeCompile = (s) => {
    s.uniforms.jgsAside = ASIDE
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 jgsAside;')
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D( map, vMapUv + dFdx( vMapUv ) * jgsAside.x + dFdy( vMapUv ) * jgsAside.y );')
  }
  m.customProgramCacheKey = () => 'jgs-kept-cut'
  return m
}
type CutKind = { two: THREE.MeshBasicMaterial[]; turn: number }
const CUTS = keep(import.meta.hot, 'CUTS', new Map<string, CutKind>())
/** which of those it's to be drawn in: by its sides, and whether it's many copies (with a colour each or not): a program each; null: it's cut out by more
 * than its picture, or its points aren't where its shape has them */
function cutKind(o: THREE.Object3D, g: Geometry, m: Any): string | null {
  if (m.isShaderMaterial || (m.onBeforeCompile !== PLAIN && m.userData.fixedPoints !== true) || !m.map || m.map.channel !== 0 || m.alphaMap || m.side === THREE.BackSide || m.map.isVideoTexture) return null
  if (m.vertexColors && (g.attributes.color as THREE.BufferAttribute | undefined)?.itemSize === 4) return null
  const i = o as THREE.InstancedMesh, k = `${m.side}|${i.isInstancedMesh === true ? (i.instanceColor ? 'coloured' : 'copies') : ''}`
  return CUTS.has(k) ? k : null
}
/** a mesh in each of those there are in the scene, for their programs to be made with the rest as the page loads (scene/render/Prewarm); one that wasn't
 * is never made later, the shop open: what'd want it isn't kept */
export function keptRoomTemplates(scene: THREE.Object3D): THREE.Mesh[] {
  const made: THREE.Mesh[] = []
  if (notHere()) return made
  scene.traverse((o) => {
    const q = o as THREE.InstancedMesh, m = q.material as unknown as Any
    if (q.isMesh !== true || Array.isArray(m) || !m || !isCut(m) || (m.side !== THREE.FrontSide && m.side !== THREE.DoubleSide)) return
    const copies = q.isInstancedMesh === true, coloured = copies && !!q.instanceColor, k = `${m.side}|${copies ? (coloured ? 'coloured' : 'copies') : ''}`
    if (CUTS.has(k)) return
    const two = [cutOut(m.side, 0), cutOut(m.side, 1)], g = new THREE.PlaneGeometry(1, 1)
    CUTS.set(k, { two, turn: 0 })
    for (const x of two) { const t = copies ? new THREE.InstancedMesh(g, x, 1) : new THREE.Mesh(g, x); if (coloured) (t as THREE.InstancedMesh).setColorAt(0, new THREE.Color(1, 1, 1)); made.push(t) }
  })
  return made
}
/** none of them made any more: the 3D view's gone, and its programs with it */
export const forgetKept = () => CUTS.clear()
const instances = (o: THREE.Object3D) => ((o as THREE.InstancedMesh).isInstancedMesh === true ? (o as THREE.InstancedMesh).count : 1)

/** how many are kept just now, how many draws were left out of the last frame, how many of the kept drawn all the same for being in a hole; the
 * holes, and how much of the picture they take; how many times all of it was let go of, and what for; how many steps were drawn to keep it, and the
 * draws of them; how many sets of small things are kept by themselves, how many times one has been, and the draws of that; what a frame's looking after
 * it takes, and the longest of them (ms). How long a frame took as ever and from what's kept, as last set beside each other, and how much longer the last frame
 * would have taken as ever (`saves`; ms). `off`: all drawn as ever, what's kept left as it is; `aside`: the same, asked for by the frame pacer
 * (scene/render/FramePacer) while it tries how fast it goes; `holdTill`: how long frames take till then (performance.now()) says nothing of the machine, by its word too;
 * `tell` (dev): told of each hole as it's opened, what for, where and by what */
export const KEPT = { kept: 0, left: 0, live: 0, holes: 0, open: 0, stops: 0, why: '', passes: 0, draws: 0, small: 0, sets: 0, setDraws: 0, ms: 0, most: 0, ever: 0, quick: 0, saves: 0,
  whys: {} as Record<string, number>, off: false, aside: false, holdTill: 0,
  tell: null as ((why: string, where: Rect | null, by: unknown) => void) | null }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __kept: KEPT })
const told = (why: string, where: Rect | null = null, by: unknown = null) => { KEPT.whys[why] = (KEPT.whys[why] ?? 0) + 1; KEPT.tell?.(why, where, by) }

type PointState = { position: THREE.Vector3; color: THREE.Color; distance: number; decay: number }
type SpotState = PointState & { direction: THREE.Vector3; coneCos: number; penumbraCos: number }
type SunState = { direction: THREE.Vector3; color: THREE.Color }
type SkyState = { direction: THREE.Vector3; skyColor: THREE.Color; groundColor: THREE.Color }
type ShadowState = { shadowIntensity: number }
/** the lamps as three has them for the picture: its own lists, the same ones as long as the scene's drawn */
type Lists = { point: PointState[]; spot: SpotState[]; sun: SunState[]; sky: SkyState[]; ambient: number[]; spotShadow: ShadowState[]; sunShadow: ShadowState[] }
/** a lamp as it was as the room was kept: its colour (times its strength); where it is, how far it gets (0: all over), how it falls away and which
 * way it looks; its colour as a hole was last opened for it (`seen`: `was` still holds round about the hole till it's closed, or a lamp fading by
 * hairs would leave a ring there, each hair of it none to the eye). Its colour in the last frame, when that last changed and how many frames running; at
 * its strongest; the one that flickers: how strong it's been of late, of what it `was`, the mean `of` so many frames (what's kept is kept by that: at an
 * edge, a dot of light and dark at once, the more it's off that the less near the picture's reckoned) */
type Lamp = { was: number[]; seen: number[]; place: Float64Array; last: number[]; turned: number; turns: number; most: number[]; mean: number; of: number }
const lampIn = (l: Lists, i: number): PointState | SpotState | SunState => (i < l.point.length ? l.point[i] : (i -= l.point.length) < l.spot.length ? l.spot[i] : l.sun[i - l.spot.length])
const lampsOf = (l: Lists) => l.point.length + l.spot.length + l.sun.length

type State = THREE.WebGLRenderer['state'] & {
  bindFramebuffer(target: number, f: WebGLFramebuffer | null): boolean; bindTexture(type: number, t: WebGLTexture | null, slot?: number): void; useProgram(p: WebGLProgram | null): boolean
  setFlipSided(on: boolean): void; setPolygonOffset(on: boolean, factor?: number, units?: number): void; setScissorTest(on: boolean): void; scissor(v: THREE.Vector4): void
}
type MapsRender = { render: (lights: THREE.Light[], scene: THREE.Object3D, camera: THREE.Camera) => void }
const KEY = Symbol.for('jgs-kept-room')
const NO_TURN = new THREE.Matrix4()
/** installed once, as the renderer's made */
export function keepRoom(r: THREE.WebGLRenderer) {
  const own = r as unknown as Record<symbol, boolean>
  if (own[KEY] || notHere()) return
  own[KEY] = true
  const gl = r.getContext() as WebGL2RenderingContext, st = r.state as State
  const draw = r.renderBufferDirect.bind(r), render = r.render.bind(r), drawArrays = gl.drawArrays.bind(gl), drawParts = gl.drawArraysInstanced.bind(gl)
  const programs = askPrograms(gl)
  /** how many places in a dot the canvas looks at, and how wide it must be for it to be found out where they are (findSpots) */
  const SAMPLES = (gl.getParameter(gl.SAMPLES) as number) || 1, wideEnough = BLOCK * SAMPLES
  /** not to be had on this machine (a program that won't link, the canvas not to be copied from, a dot's samples not to be got at one by one; the graphics
   * card's memory taken back): all drawn as ever from then on. Whether the canvas has been copied from yet, and found to have gone well */
  let bad = false, tried = 0
  /** where in a dot the canvas looks, each of its samples (null: not found out yet); the same as the programs are told it */
  let spots: [number, number][] | null = null
  const SPOTS = new Float32Array(2 * SAMPLES)

  /** the camera the picture's being drawn with (null: not in it), its first draw still to come, whether its still things are laid, whether what's
   * drawn is being noted */
  let eye: THREE.Camera | null = null, fresh = false, laid = false, noting = false
  /** whether three has all of it in its lists as it's noted, in the order it's drawn in: of two in the very same place the later one shows */
  let ordering = false
  /** whether what's to be kept has been gone over for this picture, and may be laid in it; those of the kept that three wasn't to draw in it, and whether
   * they're out of its sight just now */
  let looked = false, ready = false, unseen = false
  const away: Kept[] = []
  let main: THREE.Object3D | null = null, unhook = () => {}
  let turn = 0, now = 0, restAt = 0, notedAt = -Infinity, orderedAt = -Infinity, order = 0
  const view = new Float64Array(37), VP = new THREE.Matrix4(), PORT = new THREE.Vector4()
  /** how many dots the canvas is; and how many three has its pictures be: one more, now and then, where the window's size by the screen's scale isn't a whole
   * number (the canvas cut to the one below, its viewport to the nearest) */
  let w = 0, h = 0, wide = 0, high = 0
  /** the page's tone curve, as the sheets are told of it: how much light's let in to it; 0, none; -1, one they don't know */
  const curve = () => (r.outputColorSpace !== THREE.SRGBColorSpace ? -1 : r.toneMapping === THREE.ACESFilmicToneMapping ? r.toneMappingExposure : r.toneMapping === THREE.NoToneMapping ? 0 : -1)
  const whole = (): Rect => ({ x0: 0, y0: 0, x1: w, y1: h })
  const isWhole = (q: Rect) => q.x0 === 0 && q.y0 === 0 && q.x1 === w && q.y1 === h
  /** what's kept; what's drawn as ever and could be, as it was as it was first seen so */
  const list: Kept[] = [], of = new Map<THREE.Object3D, Kept>(), noted = new Map<THREE.Object3D, Kept>(), holes: Hole[] = []
  /** the small ones by themselves, how many things that is, and those about to be; the places in their pages, and whether any's come or gone since they
   * were last laid */
  const sets: Small[] = [], coming: Small[] = []
  let few = 0, places: ReturnType<typeof placesIn> | null = null, resettled = false
  /** those of them that the room's merge draws again since (a stool pushed home, scene/render/WorldBatch): as good as they're kept, though it has them now;
   * and whether they're in the room's picture too, that having been kept anew just there */
  const home = new Map<THREE.Object3D, { k: Kept; twice: boolean }>()
  /** let go of with the picture begun, three's lists being without them: to be drawn by hand (null: it hasn't) */
  let dropped: Kept[] | null = null
  /** when what has changed since it was first seen last did: known wherever the camera goes */
  let restless = new WeakMap<THREE.Object3D, number>()
  const disturbed = (o: THREE.Object3D) => { restless.set(o, now) }
  /** when it's stood still long enough to be kept (`first`: the first of all to be, the camera just come to rest; `wait`: how long that is, otherwise) */
  const dueAt = (k: Kept, first: boolean, wait = PACE.wait) => Math.max(k.since + (first ? STILL_MS : wait), (restless.get(k.o) ?? -Infinity) + wait)
  const looks = new WeakMap<THREE.Material, Look>()

  /** where it was opened not long ago, and when */
  const lately: { rect: Rect; at: number }[] = []
  /** the picture opened there: from this frame on it's not as it was kept (`why`, and by what, for the dev). `wait` how long it's to be left alone
   * before it's kept anew: 0, there and then, unless it was opened just there not long ago */
  function open(q: Rect, why: string, wait = 0, by: unknown = null) {
    if (empty(q)) return
    if (why) told(why, q, by)
    ungathered = true
    for (let i = lately.length - 1; i >= 0; i--) { const l = lately[i]; if (now - l.at > LATELY_MS) lately.splice(i, 1); else if (l.at < now && touching(l.rect, q)) wait = Math.max(wait, QUIET_MS) }
    lately.push({ rect: q, at: now })
    let all = q
    for (let i = 0; i < holes.length; i++) {
      const o = holes[i]
      // (one being kept anew is left to be, unless this one has all of it: this one's kept anew after it. Begun again for each little change in it, one
      // with a crowd in it was never done)
      if (o.work !== null && !holds(all, o.rect)) continue
      if (holds(o.rect, all)) { o.at = now; o.wait = Math.max(o.wait, wait); o.work = null; return }
      const one = around(o.rect, all)
      if (!holds(all, o.rect) && !(touching(o.rect, all) && areaOf(one) < AS_ONE * (areaOf(o.rect) + areaOf(all)))) continue
      all = one; wait = Math.max(wait, o.wait)
      holes.splice(i, 1); i = -1
    }
    holes.push({ rect: all, near: null, at: now, wait, work: null })
    let sum = 0
    for (const o of holes) { if (isWhole(o.rect)) return; sum += areaOf(o.rect) }
    if (sum <= TOO_BIG * w * h) return
    for (const o of holes) wait = Math.max(wait, o.wait)
    openAll(wait)
  }
  /** all of it to be kept anew, once it's been left alone so long; then the small ones, each by itself again */
  function openAll(wait: number) {
    allAt = now; holes.length = 0; holes.push({ rect: whole(), near: null, at: now, wait, work: null })
    for (const s of [...sets]) letSetGo(s, null, true)
  }
  let allAt = -Infinity
  /** how many draws all this has cost lately over what it's spared; till when it's left alone for that, and how long the next time (ms) */
  let owed = 0, until = -Infinity, alone = ALONE_MS
  const leaveAlone = () => { owed = 0; until = now + alone; alone = Math.min(ALONE_MOST, 2 * alone) }
  /** how long a frame takes just now, about (ms); when the last one was */
  let long = 16, lastAt = 0
  /** all of it let go of: everything drawn as ever */
  function stop(why: string) {
    if (list.length) { KEPT.stops++; KEPT.why = why; told('all: ' + why) }
    list.length = 0; of.clear(); noted.clear(); watching = null; holes.length = drawn.length = 0; lately.length = 0; notedAt = orderedAt = -Infinity; stands = new WeakMap(); standing = null; bySlot = null; burning = -1
    sets.length = coming.length = 0; home.clear(); places?.clear(); few = 0; resettled = true; stood = false
  }

  // ── whether it's any quicker here ──
  /** how long frames have taken (ms all told, and how many) with the camera at rest: as ever, the latest of them; and from what's kept, all that's kept anew
   * meanwhile with it */
  const asEver = { ms: 0, n: 0 }, asKept = { ms: 0, n: 0 }, forget = () => { asEver.ms = asEver.n = asKept.ms = asKept.n = 0 }
  /** how the last frame was drawn (0 as ever; 1, all of it being kept the first time; 2, since), and how many running before it; whether what's kept has been laid */
  let way = 0, ways = 0, stood = false, held = HELD.on
  /** how much quicker a frame is for it, as last told (ms); how many times running it's been none, how many times it has; how much longer it stands aside, by how
   * long the frames drawn as ever meanwhile take (ms). Since the camera came to rest: whether it's stood aside, whether it's known to be worth it; how long a frame
   * took over the last long while, if that's to be set beside as ever as it is now (0: it isn't). And how many such whiles running have been slower */
  let saves = 0, poor = 0, fine = 0, asideFor = 0, asked = false, known = false, doubt = 0, slower = 0
  /** how long a frame took as ever where it was last given up for being slower (ms; 0: it hasn't been); whether it may be used where the camera is now */
  let slowAt = 0, mayBe = true
  const again = () => { forget(); asked = false; doubt = asideFor = 0 }
  const afresh = () => { again(); known = false; mayBe = slowAt === 0 }
  const giveUp = () => { afresh(); slowAt = KEPT.ever; mayBe = false; poor = fine = slower = 0; stop('no quicker'); free() }
  /** whether it's worth it, a frame taking so long as ever and so long from what's kept (ms): no more than so much of that */
  const worth = (ever: number, kept: number, most: number) => { KEPT.ever = ever; KEPT.quick = kept; saves = Math.max(0, ever - kept); return kept <= ever * most }
  /** a frame's begun, so long after the last: whose time that was, and what's to be made of it */
  function time(ms: number) {
    if (held !== HELD.on) { held = HELD.on; ways = 0; afresh() }
    if (now < KEPT.holdTill) { again(); return }
    if (ways++ < BEHIND_BY || (way === 1 && !known)) return
    // (one held up by something else, the page out of sight for a while, isn't all it stands aside for: there are others to go by as that's over)
    if (way === 0) asideFor -= Math.min(ms, HITCH_MS)
    if (ms > HITCH_MS) return
    const q = way ? asKept : asEver
    if (way === 0 && q.ms > ASIDE_MS) { q.ms /= 2; q.n /= 2 }
    q.ms += ms; q.n++
    // (given up once: here too, unless it's so much quieter here, or by now)
    if (way === 0) { if (!mayBe && q.ms > ASIDE_MS) { mayBe = q.ms < q.n * slowAt * QUIETER; if (!mayBe && big !== null) free() } return }
    if (known) { watchOver(); return }
    if (q.ms < PACE.weigh) return
    // (as ever, too few of them to go by, a slow machine or one just held to 30: it stands aside for some. None even then, they were all longer than are counted)
    const few = asEver.n < BEHIND_BY && !asked, ever = asEver.n ? asEver.ms / asEver.n : HITCH_MS, kept = q.ms / q.n
    forget()
    if (!few) {
      known = worth(ever, kept, ever < (HELD.on ? HELD_MS : SCREENS_MS) ? AS_GOOD : QUICKER)
      if (known) { poor = 0; fine++; return }
      if (++poor >= TIMES + Math.min(TIMES, fine)) { if (kept > ever * NO_WORSE) giveUp(); else { leaveAlone(); stop('no quicker') } return }
    }
    asked = true; asideFor = ASIDE_MS
  }
  /** known to be worth it as it was first kept: whether it still is, one long while after another (all of it kept over again in one, with it) */
  function watchOver() {
    if (doubt === 0 && asKept.ms < PACE.watch) return
    const was = doubt, kept = doubt || asKept.ms / asKept.n, ever = asEver.ms >= ASIDE_MS / 2 ? asEver.ms / asEver.n : doubt ? HITCH_MS : KEPT.ever
    forget(); doubt = 0
    if (worth(ever, kept, NO_WORSE)) slower = 0
    else if (was === 0) { doubt = kept; asideFor = 2 * ASIDE_MS } else if (++slower >= TIMES) giveUp()
  }

  // ── the lamps ──
  let lists: Lists | null = null
  const lamps: Lamp[] = []
  /** the one of them that flickers (-1: none), and how much stronger it is now than as the room was kept, of its strength then */
  let burning = -1, flame = 0
  /** those that cast, as three hands them to its maps; and as they were as the room was kept */
  const casting: THREE.Light[] = []
  let casts: THREE.Light[] = []
  let shadowed = false
  /** the light all over: as it was as the room was kept; now */
  const sky = new Float64Array(768), SKY = new Float64Array(768)
  let skyN = 0
  /** the picture the soft light from all round is from, as the room was kept */
  let air: THREE.Texture | null = null
  /** the numbers every lit material shares: the daylight indoors, the windows (each where it is and how far it gets), the boxes */
  const lib = THREE.ShaderLib.standard.uniforms as Record<string, THREE.IUniform>
  const shared = Object.keys(lib).filter((k) => /^jgs(Indoor|Win|Occ)/.test(k)).map((k) => ({ name: k, window: /^jgsWin/.test(k), v: lib[k].value as Float32Array, was: new Float32Array(16), seen: new Float32Array(16) }))
  const daylight = shared.find((x) => x.name === 'jgsIndoorDay')?.v ?? null
  /** the window whose light is kept apart (the door, slid open and shut all evening): how far open it was as the room was kept (0 shut, 1 wide open), and
   * how far the picture with more or less of its light has it (the end further off); where that light is. And how much further open it is now, of the way
   * between those two */
  let swing: { x: (typeof shared)[number]; ends: { shut: [number, number]; open: [number, number] }; from: number; to: number; at: Rect } | null = null, ajar = 0
  /** how far open it is by what it lets in; null: not on the way from shut to open */
  const openBy = (v: Float32Array, { shut: [a, b], open: [c, d] }: { shut: [number, number]; open: [number, number] }): number | null => { const t = (v[7] - a) / (c - a); return t > -0.01 && t < 1.01 && Math.abs(v[12] - b - (d - b) * t) < 0.01 * Math.abs(d - b) ? t : null }
  const setOpen = (v: Float32Array, { shut: [a, b], open: [c, d] }: { shut: [number, number]; open: [number, number] }, t: number) => { v[7] = a + (c - a) * t; v[12] = b + (d - b) * t }

  /** the lamp, besides the one that flickers, whose light is kept apart too: which; how far up it was as the room was kept (0 out, 1 the strongest it's been
   * seen, `most`), and how far the picture with more or less of its light has it (the end further off); where that light is. And how much further up it is
   * now, of the way between those two */
  let fading: { i: number; most: number[]; from: number; to: number; at: Rect } | null = null, dimmed = 0
  /** how far up it is; null: another colour than it was at its strongest, or stronger yet */
  const upBy = (c: { r: number; g: number; b: number }, most: number[]): number | null => {
    const top = Math.max(...most), t = Math.max(c.r, c.g, c.b) / top
    return t <= 1 + SAME && Math.max(Math.abs(c.r - most[0] * t), Math.abs(c.g - most[1] * t), Math.abs(c.b - most[2] * t)) <= SAME * top ? t : null
  }
  /** the one it's to be: the last to have changed of those that cast nothing (-1: none has) */
  const fader = (l: Lists): number => {
    let best = -1
    for (let i = 0; i < l.point.length + l.spot.length; i++) {
      const k = lamps[i], j = i - l.point.length
      if (i !== burning && !(j >= 0 && j < l.spotShadow.length) && k.turned > (best < 0 ? -Infinity : lamps[best].turned) && Math.max(...k.most) > 10 * OUT && upBy(lampIn(l, i).color, k.most) !== null) best = i
    }
    return best
  }

  const shadows = r.shadowMap as unknown as MapsRender, maps = shadows.render
  shadows.render = function (this: unknown, lights, scene, camera) {
    if (eye !== null && camera === eye) { casting.length = 0; for (const l of lights) casting.push(l); backInSight() }
    return maps.call(this, lights, scene, camera)
  }

  const P = new THREE.Vector3()
  /** the lamps alight in the scene, as the lists are looked for */
  let bulbs: THREE.Light[] = []
  /** the lists got at by a lit material just drawn; not those of a picture within the picture (a mirror's), whose lamps are elsewhere to its camera:
   * every lamp in the scene is to be found in them where it is */
  function listsBy(m: THREE.Material, camera: THREE.Camera): Lists | null {
    const u = (r.properties.get(m) as { uniforms?: Record<string, THREE.IUniform> }).uniforms
    if (!u?.pointLights || !u.hemisphereLights) return null
    const l: Lists = { point: u.pointLights.value, spot: u.spotLights.value, sun: u.directionalLights.value, sky: u.hemisphereLights.value, ambient: u.ambientLightColor.value, spotShadow: u.spotLightShadows.value, sunShadow: u.directionalLightShadows.value }
    for (const c of bulbs) {
      const e = c.matrixWorld.elements, among: PointState[] = (c as THREE.SpotLight).isSpotLight === true ? l.spot : l.point
      if (!among.some((s) => { P.copy(s.position).applyMatrix4(camera.matrixWorld); return Math.abs(P.x - e[12]) + Math.abs(P.y - e[13]) + Math.abs(P.z - e[14]) < 0.01 })) return null
    }
    return l
  }
  const placeIn = (s: PointState | SpotState | SunState, into: Float64Array) => {
    const p = s as SpotState
    into.fill(0)
    if (p.position) { into[0] = p.position.x; into[1] = p.position.y; into[2] = p.position.z; into[3] = p.distance; into[4] = p.decay }
    if (p.direction) { into[5] = p.direction.x; into[6] = p.direction.y; into[7] = p.direction.z }
    if (p.coneCos !== undefined) { into[8] = p.coneCos; into[9] = p.penumbraCos }
  }
  /** all that's lit all over, and how deep the shadows are */
  const skyNow = (l: Lists, into: Float64Array) => {
    let n = 0
    for (let i = 0; i < 3; i++) into[n++] = l.ambient[i]
    for (const s of l.sun) { into[n++] = s.color.r; into[n++] = s.color.g; into[n++] = s.color.b; into[n++] = s.direction.x; into[n++] = s.direction.y; into[n++] = s.direction.z }
    for (const x of shared) if (!x.window) for (let i = 0; i < 16; i++) into[n++] = x.v[i]
    for (const s of l.sky) { into[n++] = s.skyColor.r; into[n++] = s.skyColor.g; into[n++] = s.skyColor.b; into[n++] = s.groundColor.r; into[n++] = s.groundColor.g; into[n++] = s.groundColor.b }
    for (const s of l.spotShadow) into[n++] = s.shadowIntensity
    for (const s of l.sunShadow) into[n++] = s.shadowIntensity
    const sc = main as THREE.Scene, b = sc.background as THREE.Color | null
    into[n++] = sc.environmentIntensity ?? 1; into[n++] = curve()
    if (b?.isColor) { into[n++] = b.r; into[n++] = b.g; into[n++] = b.b }
    return n
  }
  const skyOff = () => { for (let i = 0; i < skyN; i++) { const a = SKY[i], b = sky[i]; if (Math.abs(a - b) > DAY * Math.max(Math.abs(a), Math.abs(b), 0.25)) return true } return false }
  /** the lamps as they are now taken for how they were */
  function noteLight() {
    const l = lists!
    flame = 0
    for (let i = 0, n = (lamps.length = lampsOf(l)); i < n; i++) {
      const s = lampIn(l, i), c = s.color, k = lamps[i], place = new Float64Array(10), was = i === burning ? k.was.map((x) => x * k.mean) : [c.r, c.g, c.b]
      placeIn(s, place)
      // (the one that flickers by how strong it's been of late, whichever it's at just now)
      if (i === burning) flame = Math.max(c.r, c.g, c.b) / Math.max(...was) - 1
      lamps[i] = { was, seen: [...was], place, last: k?.last ?? [c.r, c.g, c.b], turned: k?.turned ?? -Infinity, turns: k?.turns ?? 0, most: k?.most ?? [c.r, c.g, c.b], mean: 1, of: 0 }
    }
    const f = fader(l)
    fading = null; dimmed = 0
    if (f >= 0) { const { most, place } = lamps[f], up = upBy(lampIn(l, f).color, most)!; fading = { i: f, most: [...most], from: up, to: up > 0.5 ? 0 : 1, at: litBy(place, Math.max(...most)) } }
    casts = [...casting]
    skyN = skyNow(l, sky); air = (main as THREE.Scene).environment
    for (const x of shared) { x.was.set(x.v); x.seen.set(x.v) }
    swayed = false
    swing = null; ajar = 0
    for (const [i, ends] of WINDOW_SWINGS) {
      const x = shared.find((q) => q.name === `jgsWin${i}`), from = x ? openBy(x.v, ends) : null
      if (!x || from === null || !(x.v[3] > 0)) continue
      const to = from > 0.5 ? 0 : 1, a = Float32Array.from(x.v), b = Float32Array.from(x.v)
      setOpen(a, ends, 0); setOpen(b, ends, 1)
      swing = { x, ends, from, to, at: dayBy(a, b, l) }
      break
    }
    fireAt = burning < 0 ? NOWHERE : litBy(lamps[burning].place, Math.max(...lamps[burning].was))
  }
  /** where the light of the one that flickers is on the picture, as the room was kept */
  let fireAt = NOWHERE
  /** whether a hole's been opened for a lamp or a window since they were last all as they're kept */
  let swayed = false
  const PL = new Float64Array(10), box6 = new Float64Array(6)
  /** the part of the picture a ball in the world is in: between the lines of sight that just touch it */
  function ball(x: number, y: number, z: number, rad: number): Rect {
    const v = eye!.matrixWorldInverse.elements, q = eye!.projectionMatrix.elements
    if (q[11] !== -1) { box6[0] = x - rad; box6[1] = y - rad; box6[2] = z - rad; box6[3] = x + rad; box6[4] = y + rad; box6[5] = z + rad; return dotsOf(box6, 0, null, VP.elements, w, h) }
    const X = v[0] * x + v[4] * y + v[8] * z + v[12], Y = v[1] * x + v[5] * y + v[9] * z + v[13], D = -(v[2] * x + v[6] * y + v[10] * z + v[14])
    if (D <= -rad) return { x0: 0, y0: 0, x1: 0, y1: 0 }
    if (D <= rad + 0.05) return whole()
    const s = Math.sqrt(X * X + D * D - rad * rad), t = Math.sqrt(Y * Y + D * D - rad * rad)
    const on = (slope: number, by: number, off: number, size: number) => (slope * by - off + 1) * 0.5 * size
    return {
      x0: Math.max(0, Math.floor(on((X * s - D * rad) / (D * s + X * rad), q[0], q[8], wide)) - 2), x1: Math.min(w, Math.ceil(on((X * s + D * rad) / (D * s - X * rad), q[0], q[8], wide)) + 2),
      y0: Math.max(0, Math.floor(on((Y * t - D * rad) / (D * t + Y * rad), q[5], q[9], high)) - 2), y1: Math.min(h, Math.ceil(on((Y * t + D * rad) / (D * t - Y * rad), q[5], q[9], high)) + 2),
    }
  }
  /** the part of it a lamp's light is in, `much` more or less of it than was: as far as that's to be seen */
  const litBy = (place: Float64Array, much: number) => { P.set(place[0], place[1], place[2]).applyMatrix4(eye!.matrixWorld); return ball(P.x, P.y, P.z, farOf(much, UNSEEN, place[3], place[4])) }
  /** and a window's or the door's daylight, from itself and from the patch it throws on the floor, it being otherwise than it was (scene/render/
   * indoorSun: how much it lets in, how strong the patch is; anything else of it, as far as it ever gets) */
  function dayBy(was: Float32Array, is: Float32Array, l: Lists): Rect {
    let moved = 0
    for (let i = 0; i < 16; i++) if (i !== 7 && i !== 12) moved = Math.max(moved, Math.abs(was[i] - is[i]))
    const reach = is[3], big = is[11], D = daylight
    if (moved > NEAR || !D) return around(around(ball(is[0], is[1], is[2], reach), ball(is[8], is[9], is[10], reach)), around(ball(was[0], was[1], was[2], was[3]), ball(was[8], was[9], was[10], was[3])))
    let sun = 0, air = Math.max(l.ambient[0], l.ambient[1], l.ambient[2])
    for (const s of l.sun) sun = Math.max(sun, s.color.r, s.color.g, s.color.b)
    for (const s of l.sky) air += Math.max(s.skyColor.r, s.skyColor.g, s.skyColor.b, s.groundColor.r, s.groundColor.g, s.groundColor.b)
    const round = (main as THREE.Scene).environment ? (main as THREE.Scene).environmentIntensity ?? 1 : 0, room = sun * D[0] + air * D[1] + round * D[2]
    // (what more or less of it does by the window: the sun's, the sky's and the room's own share there other than away from it, and their colour)
    const lit = Math.abs(is[7] - was[7]) * (sun * Math.abs(D[0] - D[3]) + air * Math.abs(D[1] - D[3]) + round * Math.abs(D[2] - 1) + room * Math.abs(D[9]) * (Math.abs(D[7]) + Math.abs(D[8] - 1)))
    const patch = Math.abs(is[12] - was[12]) * sun, least = Math.max(UNSEEN, DAY * 0.5 * room)
    const a = farthest((d) => lit * (1 - step(0, reach, d)), least, reach), b = farthest((d) => patch * big * big / (big * big + d * d) * (1 - step(0.5 * reach, reach, d)), least, reach)
    return around(a > 0 ? ball(is[0], is[1], is[2], a) : NOWHERE, b > 0 ? ball(is[8], is[9], is[10], b) : NOWHERE)
  }
  /** a part of the picture that's lit otherwise: the small ones in it drawn as ever, till they're next gone over */
  function litOtherwise(q: Rect, why: string, by: unknown) {
    for (const s of [...sets]) if (touching(s.rect, q)) letSetGo(s)
    open(q, why, QUIET_MS, by)
  }
  /** how the room's lit against how it was as it was kept: STANDS, the same but for the fire's flicker and what a hole's opened for; OTHERWISE all
   * over; OTHERS, the lamps aren't the same ones. `learning`: not kept yet, which lamp flickers being found out */
  function lightNow(learning: boolean): number {
    const l = lists!, n = lampsOf(l), suns = l.point.length + l.spot.length
    if (lamps.length !== n || casts.length !== casting.length) return OTHERS
    for (let i = 0; i < casts.length; i++) if (casts[i] !== casting[i]) return OTHERS
    flame = dimmed = 0
    for (let i = 0; i < n; i++) {
      const k = lamps[i], s = lampIn(l, i), c = s.color, q = k.last, a = k.seen, w = k.was
      if (c.r !== q[0] || c.g !== q[1] || c.b !== q[2]) { q[0] = c.r; q[1] = c.g; q[2] = c.b; k.turns = now - k.turned > 250 ? 1 : k.turns + 1; k.turned = now; if (Math.max(c.r, c.g, c.b) > Math.max(...k.most)) k.most = [...q] }
      if (learning ? i < l.point.length : i === burning) k.mean += (Math.max(c.r, c.g, c.b) / (Math.max(w[0], w[1], w[2]) || 1) - k.mean) / Math.min(++k.of, LATELY)
      const most = Math.max(a[0], a[1], a[2], c.r, c.g, c.b)
      if (learning || i >= suns || most <= OUT) continue
      placeIn(s, PL)
      let moved = 0
      for (let j = 0; j < 10; j++) moved = Math.max(moved, Math.abs(PL[j] - k.place[j]))
      if (moved <= NEAR) {
        if (i === burning) {
          // (so much stronger than it was, its colour the same)
          const f = Math.max(c.r, c.g, c.b) / Math.max(a[0], a[1], a[2])
          if (!(f > 0.3 && f < 2) || Math.max(Math.abs(c.r - a[0] * f), Math.abs(c.g - a[1] * f), Math.abs(c.b - a[2] * f)) > SAME * most) return OTHERS
          flame = f - 1
          continue
        }
        if (i === fading?.i) {
          // (so much further up or down)
          const t = upBy(c, fading.most)
          if (t !== null) { dimmed = (t - fading.from) / Math.abs(fading.to - fading.from); continue }
        }
        if (Math.max(Math.abs(c.r - a[0]), Math.abs(c.g - a[1]), Math.abs(c.b - a[2])) <= SAME * most) continue
      }
      if (i === fading?.i) { fading = null; dimmed = 0 }
      if (i === burning || (burning < 0 && i < l.point.length && k.turns > FLICKERS_NOW)) return OTHERS
      const far = (x: number[]) => Math.max(Math.abs(c.r - x[0]), Math.abs(c.g - x[1]), Math.abs(c.b - x[2]))
      litOtherwise(moved > NEAR ? around(litBy(k.place, Math.max(...a, ...w)), litBy(PL, Math.max(c.r, c.g, c.b))) : litBy(PL, Math.max(far(a), far(w))), 'lamp', KEPT.tell && { lamp: i, was: [...a], is: [c.r, c.g, c.b], place: [...PL] })
      a[0] = c.r; a[1] = c.g; a[2] = c.b; swayed = true
      if (moved > NEAR) { w[0] = c.r; w[1] = c.g; w[2] = c.b; k.place.set(PL) }
    }
    if (learning) return STANDS
    for (const x of shared) {
      if (!x.window) continue
      const a = x.seen, b = x.v
      let off = 0
      for (let i = 0; i < 16; i++) off = Math.max(off, Math.abs(a[i] - b[i]))
      if (off === 0) { if (x === swing?.x) ajar = 0; continue }
      if (x === swing?.x) {
        // (the door on its way from shut to open, all else of it as it was: that much more or less of its share)
        const t = openBy(b, swing.ends)
        let rest = 0
        for (let i = 0; i < 16; i++) if (i !== 7 && i !== 12) rest = Math.max(rest, Math.abs(a[i] - b[i]))
        if (t !== null && rest <= NEAR) { ajar = (t - swing.from) / Math.abs(swing.to - swing.from); continue }
        ajar = 0
      }
      const q = dayBy(a, b, l)
      if (empty(q)) continue
      litOtherwise(around(q, dayBy(x.was, b, l)), 'window', KEPT.tell && { window: x.name, was: [a[7], a[12]], is: [b[7], b[12]] })
      a.set(b); swayed = true
    }
    // (all of those holes closed again: everything's kept by the lamps as they are)
    if (swayed && !holes.some((q) => q.wait > 0)) {
      swayed = false
      for (const k of lamps) for (let i = 0; i < 3; i++) k.was[i] = k.seen[i]
      for (const x of shared) if (x.window) x.was.set(x.seen)
      // (a lamp that's turned up and down now and again: all kept anew once, its light apart from then on)
      if (fading === null && now - allAt > A_LOT_MS && fader(l) >= 0) { told('a lamp'); openAll(0) }
    }
    return skyNow(l, SKY) !== skyN ? OTHERS : skyOff() || (main as THREE.Scene).environment !== air ? OTHERWISE : STANDS
  }

  const IM = new THREE.Matrix4(), M = new THREE.Matrix4()
  const placedApart = (k: Kept) => isMerged(k.o) && !k.o.matrixWorld.equals(NO_TURN)

  // ── the pictures kept ──
  /** a picture kept: its texture, in one layer or more; what each of them's drawn to by */
  type Page = { t: WebGLTexture; f: WebGLFramebuffer[] }
  /** as it was shown; the colour and the depth of each of its dots' samples, a layer each (`ones` null: the canvas looks at a dot only once); the
   * flickering lamp's share of it, the door's daylight's, and that of the lamp that's turned up and down; what shadows may take of it: the light of the
   * casting lamps with an end to them, and that of the sun or the moon (how much of it got there as it was drawn in the fourth of each); as it is now */
  type Pages = { kept: Page; ones: Page | null; deeps: Page; share: Page; swung: Page; faded: Page; shade: Page; sunny: Page; now: Page }
  /** the room's, as big as the picture; the small ones', as wide; two to work with (the room's as it is now, before that's wanted: `b`) */
  let big: Pages | null = null, little: Pages | null = null, a: Page | null = null, b: Page | null = null
  let dark: WebGLTexture | null = null, bare: WebGLVertexArrayObject | null = null
  let madeW = 0, madeH = 0
  const cloth = (type: number, format: number, across: number, tall: number, layers = 0) => {
    const t = gl.createTexture()!
    st.bindTexture(type, t)
    if (layers) gl.texStorage3D(type, 1, format, across, tall, layers); else gl.texStorage2D(type, 1, format, across, tall)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(type, k, v)
    return t
  }
  /** as wide as the canvas: a picture, or so many layers of its colours or its depths */
  const page = (tall = h, layers = 0, depths = false): Page => {
    const t = cloth(layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, depths ? gl.DEPTH24_STENCIL8 : gl.RGBA8, w, tall, layers), at = depths ? gl.DEPTH_STENCIL_ATTACHMENT : gl.COLOR_ATTACHMENT0
    const f = Array.from({ length: layers || 1 }, (_, i) => {
      const b = gl.createFramebuffer()!
      st.bindFramebuffer(gl.FRAMEBUFFER, b)
      if (layers) gl.framebufferTextureLayer(gl.FRAMEBUFFER, at, t, 0, i); else gl.framebufferTexture2D(gl.FRAMEBUFFER, at, gl.TEXTURE_2D, t, 0)
      if (depths) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE) }
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) bad = true
      return b
    })
    return { t, f }
  }
  /** all of them given back to the graphics card */
  function free() {
    for (const x of [a, ...Object.values(big ?? {}), ...Object.values(little ?? {})]) if (x) { gl.deleteTexture(x.t); for (const f of x.f) gl.deleteFramebuffer(f) }
    big = little = a = b = laying = null; madeW = madeH = 0
  }
  function make() {
    if (big && madeW === w && madeH === h) return
    free()
    const parts = spots!.length, set = (tall: number): Pages => ({ kept: page(tall), share: page(tall), swung: page(tall), faded: page(tall), shade: page(tall), sunny: page(tall), now: page(tall), ones: parts > 1 ? page(tall, parts) : null, deeps: page(tall, parts, true) })
    const tall = Math.ceil(h * PACE.pages)
    big = set(h); little = set(tall); a = page(); b = big.now
    places = placesIn(w, tall)
    madeW = w; madeH = h
    if (!dark) {
      // (a map in which nothing's lit: every place in it behind something)
      dark = cloth(gl.TEXTURE_2D, gl.DEPTH_COMPONENT24, 1, 1)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL)
      const f = gl.createFramebuffer()
      st.bindFramebuffer(gl.FRAMEBUFFER, f)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dark, 0)
      st.buffers.depth.setMask(true); st.setScissorTest(false)
      gl.clearBufferfv(gl.DEPTH, 0, [0])
      st.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.deleteFramebuffer(f)
    }
    st.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // ── sheets over the picture ──
  /** which parts of the picture a sheet's over: where each is on it and in the pages, six numbers a part; all of it, to begin with */
  type Parts = { v: WebGLVertexArrayObject; b: WebGLBuffer; n: number }
  type Part = { rect: Rect; x: number; y: number }
  const partsOf = (l: Part[]): Parts => {
    const v = gl.createVertexArray()!, b = gl.createBuffer()!, was = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null, p = { v, b, n: 0 }
    gl.bindVertexArray(v); tellParts(p, l)
    for (const [i, n, from] of [[0, 4, 0], [1, 2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 24, from); gl.vertexAttribDivisor(i, 1) }
    gl.bindVertexArray(was)
    return p
  }
  const tellParts = (p: Parts, l: Part[]) => {
    const to = new Float32Array(6 * l.length)
    l.forEach(({ rect: q, x, y }, i) => to.set([q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0, x, y], 6 * i))
    gl.bindBuffer(gl.ARRAY_BUFFER, p.b); gl.bufferData(gl.ARRAY_BUFFER, to, gl.DYNAMIC_DRAW)
    p.n = l.length
  }
  let allOver: Parts | null = null, theirs: Parts | null = null, some: Parts | null = null, overW = 0, overH = 0
  /** all of the picture */
  const over = (): Parts => {
    if (allOver === null) allOver = partsOf([{ rect: whole(), x: 0, y: 0 }]); else if (overW !== w || overH !== h) tellParts(allOver, [{ rect: whole(), x: 0, y: 0 }])
    overW = w; overH = h
    return allOver
  }
  const BOX = new THREE.Vector4(), NOTHING = [0, 0, 0, 0]
  const within = (q: Rect | null) => { if (q === null) st.setScissorTest(false); else { st.setScissorTest(true); st.scissor(BOX.set(q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0)) } }
  const clear = () => { st.buffers.color.setMask(true); st.buffers.depth.setMask(true); st.buffers.stencil.setMask(0xff); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT) }
  /** the canvas copied to one of the pictures (its dots' samples made one, as the browser does to show it) */
  const copy = (q: Rect, into: Page) => {
    // (three keeps no word of what's bound to be read from as it binds one to be drawn to, which binds both)
    st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, into.f[0])
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    gl.blitFramebuffer(q.x0, q.y0, q.x1, q.y1, q.x0, q.y0, q.x1, q.y1, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
  }
  let unit = 0
  const give = (p: Program, name: string, t: WebGLTexture | null | undefined, type: number = gl.TEXTURE_2D) => { const u = p.at[name]; if (!u) return; st.bindTexture(type, t ?? null, gl.TEXTURE0 + unit); gl.uniform1i(u, unit++) }
  const BACK = new THREE.Matrix4(), M4 = new Float32Array(16)
  const matrix = (u: WebGLUniformLocation | null | undefined, m: THREE.Matrix4) => { if (!u) return; M4.set(m.elements); gl.uniformMatrix4fv(u, false, M4) }
  const mapOf = (l: THREE.Light) => { const t = (l as THREE.SpotLight).shadow?.map?.depthTexture; return t ? (r.properties.get(t) as { __webglTexture?: WebGLTexture }) : null }
  const SUN = CASTS - 1, TO = new Float32Array(16 * CASTS), HOW = new Float32Array(4 * CASTS), FROM = new Float32Array(4 * SUN)
  const CAST = Array.from({ length: CASTS }, (_, i) => `cast${i}`), MAPS: (WebGLTexture | null)[] = CAST.map(() => null)
  /** where the dots are and the casting lamps' maps told a program: the lamps with an end to them, then the sun, those that are alight (what's out has no
   * light to be kept from anywhere: the lamp over the bins, by day) */
  function tellShadows(p: Program, camera: THREE.Camera, of: Pages) {
    give(p, 'deeps', of.deeps.t, gl.TEXTURE_2D_ARRAY)
    matrix(p.at.toWorld, BACK.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse))
    if (p.at.spots) gl.uniform2fv(p.at.spots, SPOTS)
    HOW.fill(0); MAPS.fill(dark)
    for (let k = 0, next = 0; shadowed && k < casting.length; k++) {
      const s = casting[k] as THREE.SpotLight, x = mapOf(s), sh = s.shadow, cone = s.isSpotLight === true, i = cone ? next : SUN, j = 4 * i
      if (!x?.__webglTexture || !(s.intensity > 0) || (cone && next === SUN)) continue
      MAPS[i] = x.__webglTexture
      TO.set(sh.matrix.elements, 16 * i)
      HOW[j] = sh.bias; HOW[j + 1] = sh.normalBias; HOW[j + 2] = sh.radius / sh.mapSize.x; HOW[j + 3] = 1
      if (cone) { const e = s.matrixWorld.elements; FROM[j] = e[12]; FROM[j + 1] = e[13]; FROM[j + 2] = e[14]; FROM[j + 3] = s.distance; next++ }
    }
    for (let j = 0; j < CASTS; j++) give(p, CAST[j], MAPS[j])
    if (p.at.toMap) gl.uniformMatrix4fv(p.at.toMap, false, TO)
    if (p.at.how) gl.uniform4fv(p.at.how, HOW)
    if (p.at.from) gl.uniform4fv(p.at.from, FROM)
  }
  /** how a sheet's drawn: its colours, `red` to `blue`, or its fourth, `alpha`, alone (a mask three doesn't know of, put back); its depths too (`deep`: 1,
   * whatever's there, 2, where it's nearer; 3, only where it's the very same, none put there); on the picture itself, not a page (`onto`); by so many
   * corners of its own (`corners`: not over parts) */
  type How = { rgb?: boolean; alpha?: boolean; deep?: 0 | 1 | 2 | 3; onto?: boolean; corners?: number }
  const PLAINLY: How = {}, UNDER_ALL: How = { deep: 1, onto: true }, IN_FRONT: How = { deep: 2, onto: true }, JUST_THERE: How = { rgb: false, deep: 3, onto: true }
  const DEEP = [THREE.AlwaysDepth, THREE.AlwaysDepth, THREE.LessEqualDepth, THREE.EqualDepth] as const
  /** one of the programs over parts of the picture */
  function sheet(p: Program, at: Parts | null, tell: () => void, { rgb = true, alpha = true, deep = 0, onto = false, corners = 0 }: How = PLAINLY) {
    const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null
    st.setBlending(THREE.NoBlending); st.buffers.depth.setTest(deep > 0); if (deep) st.buffers.depth.setFunc(DEEP[deep]); st.buffers.depth.setMask(deep === 1 || deep === 2); st.buffers.stencil.setTest(false); st.buffers.color.setMask(true)
    st.setCullFace(THREE.CullFaceNone); st.setPolygonOffset(false)
    if (!rgb || !alpha) gl.colorMask(rgb, rgb, rgb, alpha)
    st.useProgram(p.p)
    unit = 0
    if (p.at.size) gl.uniform2f(p.at.size, wide, high)
    if (p.at.onto) gl.uniform1i(p.at.onto, onto ? 1 : 0)
    if (p.at.alone) gl.uniform1i(p.at.alone, at !== null && at !== allOver ? 1 : 0)
    tell()
    gl.bindVertexArray(at ? at.v : (bare ??= gl.createVertexArray()))
    if (at) drawParts(gl.TRIANGLE_STRIP, 0, 4, at.n); else drawArrays(gl.TRIANGLES, 0, corners)
    gl.bindVertexArray(was)
    st.useProgram(null)
    if (!rgb || !alpha) gl.colorMask(true, true, true, true)
  }
  const onto = (x: Page, f: () => void, layer = 0) => { st.bindFramebuffer(gl.FRAMEBUFFER, x.f[layer]); f(); st.bindFramebuffer(gl.FRAMEBUFFER, null) }

  /** where in a dot the canvas looks found out: a few small squares drawn on it and looked at, once (the graphics card waited for, as the room's first
   * kept) */
  function findSpots(p: Programs) {
    const parts = SAMPLES
    if (parts === 1) { spots = [[0.5, 0.5]]; SPOTS.fill(0.5); return }
    const c = gl.getParameter(gl.COLOR_CLEAR_VALUE) as Float32Array, q = p.dots!, all = BLOCK * parts
    within(null)
    gl.clearColor(0, 0, 0, 0); clear(); gl.clearColor(c[0], c[1], c[2], c[3])
    sheet(q, null, () => {}, { corners: 6 * BLOCK * all })
    const px = new Uint8Array(4 * all * BLOCK)
    gl.readPixels(0, 0, all, BLOCK, gl.RGBA, gl.UNSIGNED_BYTE, px)
    clear()
    spots = spotsBy((x, y) => px[4 * (y * all + x)], parts)
    if (spots === null) { bad = true; console.warn("[keptRoom] a dot's samples can't be told apart here") } else SPOTS.set(spots.flat())
  }
  /** how far a lamp or the door is from as it was, less than can be seen: not at all */
  const seenBy = (x: number) => (Math.abs(x) < 0.001 ? 0 : x)
  /** what's being laid, and by what: the two sheets of it told by the same two functions every frame, nothing new made for it */
  let laying: { camera: THREE.Camera; p: Programs; of: Pages; as: Page } | null = null
  const tellNow = () => {
    const { camera, p: { now: p }, of } = laying!
    give(p, 'kept', of.kept.t); give(p, 'share', of.share.t); give(p, 'swing', of.swung.t); give(p, 'fade', of.faded.t); give(p, 'shade', of.shade.t); give(p, 'sunny', of.sunny.t)
    gl.uniform1f(p.at.flame, seenBy(flame)); gl.uniform1f(p.at.ajar, seenBy(ajar)); gl.uniform1f(p.at.dimmed, seenBy(dimmed)); gl.uniform1i(p.at.shadowed, shadowed ? 1 : 0); gl.uniform1f(p.at.curve, curve())
    tellShadows(p, camera, of)
  }
  const tellPut = () => { const { p: { put: p }, of, as } = laying!; give(p, 'now', as.t); give(p, 'kept', of.kept.t); give(p, 'ones', of.ones?.t, gl.TEXTURE_2D_ARRAY); give(p, 'deeps', of.deeps.t, gl.TEXTURE_2D_ARRAY) }
  /** what's kept over the canvas as it is now, each sample's colour and depth: the room, whatever's there; or the small ones, where they're in front */
  function lay(camera: THREE.Camera, p: Programs, of: Pages, at: Parts) {
    const as = seenBy(flame) !== 0 || seenBy(ajar) !== 0 || seenBy(dimmed) !== 0 || shadowed ? of.now : of.kept
    if (laying) { laying.camera = camera; laying.p = p; laying.of = of; laying.as = as } else laying = { camera, p, of, as }
    within(null)
    if (as === of.now) { st.bindFramebuffer(gl.FRAMEBUFFER, as.f[0]); sheet(p.now, at, tellNow); st.bindFramebuffer(gl.FRAMEBUFFER, null) }
    sheet(p.put, at, tellPut, of === big ? UNDER_ALL : IN_FRONT)
    r.info.render.calls += as === of.now ? 2 : 1
  }

  // ── the kept things drawn themselves: into a hole, or to be kept ──
  /** one drawn as three would (its renderObject); `depths`: only for its depth, the camera aside */
  function show(k: Kept, camera: THREE.Camera, depths: boolean) {
    const o = k.o, s = main as THREE.Scene, cut = depths && k.cut !== null ? CUTS.get(k.cut) : undefined
    if (o.onBeforeRender !== NO_DRAW) o.onBeforeRender(r, s, camera, k.g, k.m, null as never)
    o.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, o.matrixWorld)
    o.normalMatrix.getNormalMatrix(o.modelViewMatrix)
    if (cut === undefined) { draw(camera, s, k.g, k.m, o, null as never); return }
    const m = cut.two[cut.turn++ & 1]
    m.map = k.m.map; m.alphaTest = k.m.alphaTest; m.opacity = k.m.opacity
    m.polygonOffset = k.m.polygonOffset; m.polygonOffsetFactor = k.m.polygonOffsetFactor; m.polygonOffsetUnits = k.m.polygonOffsetUnits
    draw(camera, s, k.g, m, o, null as never)
  }
  /** those of the kept in a part of the picture, there only */
  function showIn(q: Rect, near: Kept[], camera: THREE.Camera, depths = false) {
    CELL_ONLY.test = (mesh, i) => { const c = of.get(mesh)?.cells; return !c || touching(c[i], q) }
    try { for (const k of near) show(k, camera, depths); TOGETHER.flush?.(camera, main as THREE.Scene) } finally { CELL_ONLY.test = null }
  }
  const nearIn = (q: Rect, among = list) => among.filter((k) => k.small === null && touching(k.rect, q) && (!k.cells || k.cells.some((c) => touching(c, q))))
  const nearOf = (q: Hole) => (q.near ??= nearIn(q.rect))

  /** the lamps put in three's own lists as a pass wants them (`stage`: pass's); given back, what puts them as they are */
  function lampsFor(stage: number): () => void {
    const l = lists!, dim = stage === 0 ? 1 : DIM, back: (() => void)[] = []
    if (swing) { const { x: { v }, ends, from, to } = swing, i = v[7], j = v[12]; back.push(() => { v[7] = i; v[12] = j }); if (openBy(v, ends) !== null) setOpen(v, ends, stage === 4 ? to : from) }
    const put = (c: THREE.Color, x: number, y: number, z: number) => { const { r: i, g: j, b: k } = c; back.push(() => { c.r = i; c.g = j; c.b = k }); c.r = x; c.g = y; c.b = z }
    for (let i = 0, n = lampsOf(l); i < n; i++) {
      const c = lampIn(l, i).color, up = i === fading?.i ? (stage === 5 ? fading.to : fading.from) : 1, a = i === burning ? lamps[i].was : i === fading?.i ? fading.most : [c.r, c.g, c.b], d = i === burning && stage === 2 ? 0 : dim * up
      put(c, a[0] * d, a[1] * d, a[2] * d)
    }
    if (dim !== 1) {
      for (const s of l.sky) for (const c of [s.skyColor, s.groundColor]) put(c, c.r * dim, c.g * dim, c.b * dim)
      const was = [l.ambient[0], l.ambient[1], l.ambient[2]]
      back.push(() => { for (let i = 0; i < 3; i++) l.ambient[i] = was[i] })
      for (let i = 0; i < 3; i++) l.ambient[i] *= dim
    }
    // (nothing shaded; in shadow everywhere: the lamps with an end to them, 6, the sun or the moon too, 3)
    if (stage !== 0 && stage !== 3) for (const s of stage === 6 ? l.sunShadow : [...l.spotShadow, ...l.sunShadow]) { const i = s.shadowIntensity; s.shadowIntensity = 0; back.push(() => { s.shadowIntensity = i }) }
    if (stage === 3 || stage === 6) for (const c of casting) {
      const x = mapOf(c)
      if (!x?.__webglTexture || (stage === 6 && (c as THREE.SpotLight).isSpotLight !== true)) continue
      const t = x.__webglTexture; x.__webglTexture = dark!; back.push(() => { x.__webglTexture = t })
    }
    st.useProgram(null)
    return () => { for (const f of back) f(); st.useProgram(null) }
  }
  /** the camera a hair aside, so that a dot's middle is where one of its samples is; given back, what puts it as it was */
  function aside(camera: THREE.Camera, [x, y]: [number, number]): () => void {
    const e = camera.projectionMatrix.elements, i = e[11] === -1 ? 8 : 12, a = e[i], b = e[i + 1], way = i === 8 ? -2 : 2
    e[i] = a + way * (0.5 - x) / wide; e[i + 1] = b + way * (0.5 - y) / high
    ASIDE.value.set(0.5 - x, 0.5 - y)
    st.useProgram(null)
    return () => { e[i] = a; e[i + 1] = b; st.useProgram(null) }
  }
  /** a part of the picture in shares, none of them with more in it than a frame's to be given at a time */
  function sharesOf(q: Rect, near: Kept[], most = SHARES): { rect: Rect; near: Kept[] }[] {
    const across = q.x1 - q.x0, tall = q.y1 - q.y0
    if (near.length <= CROWD || most < 2 || Math.max(across, tall) < 32) return [{ rect: q, near }]
    const m = across > tall ? (q.x0 + q.x1) >> 1 : (q.y0 + q.y1) >> 1, two = across > tall ? [{ ...q, x1: m }, { ...q, x0: m }] : [{ ...q, y1: m }, { ...q, y0: m }]
    return two.flatMap((t) => sharesOf(t, nearIn(t, near), most / 2))
  }
  /** a part of the picture kept anew, a few draws at a time, how many given back each time: its depths, those of each of a dot's samples by itself; then,
   * a share of it after another, 0 as it is, the fire as it was as the room was kept (its picture, each sample's colour, how much of the casting lamps'
   * light gets to it); 1 every lamp, nothing shaded; 2 the same without the one that flickers, only as far as its light gets: the two apart, its
   * share; 4 the same with the door wide open or shut, whichever it's further from, as far as its daylight gets: its share; 5 so with the lamp that's
   * turned up and down; 6 the casting lamps with an end to them in shadow everywhere: apart from 1, what their shadows may take; 3 the sun or the moon as
   * well: apart from 6, what its shadows may. It's all drawn on the canvas, which is wiped after: before the frame's own picture is, that is */
  function* keepAnew(q: Hole, camera: THREE.Camera, p: Programs): Generator<number, void, void> {
    if (isWhole(q.rect)) {
      // (by the light as it is now; none of the fire's light anywhere, but as far as it's found to get)
      noteLight()
      within(null)
      for (const x of [big!.share, big!.swung, big!.faded]) onto(x, () => { st.buffers.color.setMask(true); gl.clearBufferfv(gl.COLOR, 0, NOTHING) })
    }
    const near = nearIn(q.rect), parts = spots!.length, there = (l: Kept[]) => l.filter((k) => of.get(k.o) === k)
    for (let i = 0; i < parts; i++) for (let j = 0; j === 0 || j < near.length; j += FEW) {
      const l = there(near.slice(j, j + FEW)), back = aside(camera, spots![i])
      st.bindFramebuffer(gl.FRAMEBUFFER, big!.deeps.f[i])
      within(q.rect)
      if (j === 0) { st.buffers.depth.setMask(true); gl.clear(gl.DEPTH_BUFFER_BIT) }
      try { showIn(q.rect, l, camera, true) } finally { back(); st.bindFramebuffer(gl.FRAMEBUFFER, null); within(null) }
      yield l.length
    }
    /** drawn by the lamps as a step wants them, only there, and what's then to be done with it */
    const drawn = (rect: Rect, l: Kept[], stage: number, then: () => void) => {
      const back = lampsFor(stage)
      within(rect); clear()
      try { showIn(rect, l, camera) } finally { back() }
      then()
      within(rect); clear(); within(null)
      return l.length
    }
    for (const { rect, near: all } of sharesOf(q.rect, near)) {
      yield drawn(rect, there(all), 0, () => {
        copy(rect, big!.kept)
        if (parts > 1) split(p, over(), big!, (into) => copy(rect, into))
        if (shadowed) reached(p, over(), big!, camera)
      })
      const lamp = burning >= 0 ? both(rect, fireAt) : NOWHERE, door = swing ? both(rect, swing.at) : NOWHERE, up = fading ? both(rect, fading.at) : NOWHERE, bright = shadowed ? rect : [lamp, door, up].filter((q) => !empty(q)).reduce(around, NOWHERE)
      if (!empty(bright)) yield drawn(bright, there(nearIn(bright, all)), 1, () => copy(bright, a!))
      if (!empty(lamp)) yield drawn(lamp, there(nearIn(lamp, all)), 2, () => { copy(lamp, b!); apart(p, over(), big!, 'share') })
      if (!empty(door)) yield drawn(door, there(nearIn(door, all)), 4, () => { copy(door, b!); apart(p, over(), big!, 'swung') })
      if (!empty(up) && fading) yield drawn(up, there(nearIn(up, all)), 5, () => { copy(up, b!); apart(p, over(), big!, 'faded') })
      // (the first of the two kept for the second, which may be some frames on: in `a`, as every frame's own picture is drawn to `b`)
      if (shadowed) yield drawn(rect, there(all), 6, () => { copy(rect, b!); apart(p, over(), big!, 'shade'); copy(rect, a!) })
      if (shadowed) yield drawn(rect, there(all), 3, () => { copy(rect, b!); apart(p, over(), big!, 'sunny') })
    }
  }
  /** how much of the casting lamps' light gets to each dot as it's drawn: those with an end to them, the sun or the moon */
  function reached({ reached: p }: Programs, at: Parts, into: Pages, camera: THREE.Camera) {
    for (const x of [into.shade, into.sunny]) onto(x, () => sheet(p, at, () => { tellShadows(p, camera, into); gl.uniform1i(p.at.sun, x === into.sunny ? 1 : 0) }, { rgb: false }))
  }
  /** each sample's colour, of what's just been drawn: what's gone from the picture as it's wiped; in its fourth, how far its own depth is from the one
   * that's kept (keptSheet's STEPS) */
  function split(p: Programs, at: Parts, into: Pages, copied: (into: Page) => void) {
    const parts = spots!.length, one = p.split, gone = p.wipe!, off = p.step!
    for (let by = -STEPS; by <= STEPS; by++) sheet(off, at, () => { give(off, 'deeps', into.deeps.t, gl.TEXTURE_2D_ARRAY); gl.uniform1i(off.at.by, by) }, JUST_THERE)
    copied(a!)
    for (let i = 0, more = a!; i < parts; i++) {
      const last = i === parts - 1, less = i % 2 ? a! : b!
      if (!last) { sheet(gone, at, () => gl.uniform1i(gone.at.which, i), { onto: true }); copied(less) }
      onto(into.ones!, () => sheet(one, at, () => { give(one, 'more', more.t); give(one, 'less', less.t); give(one, 'deeps', into.deeps.t, gl.TEXTURE_2D_ARRAY); gl.uniform1i(one.at.last, last ? 1 : 0); gl.uniform1i(one.at.alone, 0) }), i)
      more = less
    }
  }
  type Share = 'share' | 'swung' | 'faded' | 'shade' | 'sunny'
  /** a share of the light: how much more of it there is in `a` than in `b`, one drawn with it and one without */
  function apart(p: Programs, at: Parts, into: Pages, which: Share) {
    const end = which === 'swung' ? swing! : which === 'faded' ? fading! : null, [x, y] = end !== null && end.to > end.from ? [b!, a!] : [a!, b!]
    onto(into[which], () => sheet(p.apart, at, () => { give(p.apart, 'a', x.t); give(p.apart, 'b', y.t); give(p.apart, 'kept', into.kept.t); gl.uniform1f(p.apart.at.curve, curve()) }, { alpha: which !== 'shade' && which !== 'sunny' }))
  }

  // ── the small ones, each set by itself ──
  const FAR = [1]
  const partOf = (s: Small): Part => ({ rect: s.rect, x: s.slot!.x, y: s.slot!.y })
  /** those put in the turn three draws them in (scene/render/programSort: by their programs, then their materials, then as they were last drawn: near to
   * far): one that has come since the others may well be drawn before them */
  const byTurn = (l: Kept[]) => {
    for (const k of l) k.prog = (r.properties.get(k.m) as { currentProgram?: { id: number } }).currentProgram?.id ?? 0
    return l.sort((x, y) => x.prog - y.prog || x.m.id - y.m.id || x.order - y.order)
  }
  const slotOf = ({ rect: q, slot: s }: Small): Rect => ({ x0: s!.x, y0: s!.y, x1: s!.x + q.x1 - q.x0, y1: s!.y + q.y1 - q.y0 })
  const isSmall = (q: Rect) => areaOf(q) <= PACE.small * w * h
  /** those due put together: one over another on the picture and at rest since the same moment, as one; each a place in the pages. Given back, those
   * there's no room for */
  function together(due: Kept[]): Kept[] {
    const all: Small[] = [], none: Kept[] = []
    for (const k of due) {
      const at = Math.max(k.since, restless.get(k.o) ?? -Infinity), s = all.find((q) => q.things.length < AS_A_SET && Math.abs(q.at - at) < SET_MS && touching(q.rect, k.rect) && isSmall(around(q.rect, k.rect)))
      if (s) { s.things.push(k); s.rect = around(s.rect, k.rect) } else all.push({ things: [k], rect: k.rect, at, slot: null })
    }
    for (const s of all) if (empty(s.rect) || (s.slot = places!.take(s.rect.x1 - s.rect.x0, s.rect.y1 - s.rect.y0))) coming.push(s); else none.push(...s.things)
    return none
  }
  /** as many of them kept as a frame may be given draws for, none over another on the picture at once; how many draws it took */
  function keepSets(room: number, camera: THREE.Camera, p: Programs): number {
    // (nor over a part of the room that's being kept anew, till it's done: what its next steps are to go by lies there, in the page they'd be worked with in)
    const these: Small[] = [], busy = holes.find((q) => q.work !== null)
    let n = 0
    for (let i = 0; i < coming.length && n < room; i++) {
      const s = coming[i]
      if (these.some((q) => touching(q.rect, s.rect)) || (busy && touching(busy.rect, s.rect))) continue
      coming.splice(i--, 1)
      // (one of them changed since: the rest are put together again next time)
      if (!s.things.every((k) => noted.get(k.o) === k && asNoted(k))) { if (s.slot) places!.give(s.slot); continue }
      for (const k of s.things) { noted.delete(k.o); k.small = s; list.push(k); of.set(k.o, k); few++ }
      sets.push(s)
      if (s.slot) { these.push(s); n += s.things.length * (spots!.length + 6) }
    }
    if (!these.length) return 0
    resettled = true
    n = keepThem(these, camera, p)
    KEPT.sets += these.length; KEPT.setDraws += n; owed += n
    return n
  }
  /** each drawn by itself, nothing about it, on the canvas; and that kept in its place in the pages, as the room is (keepAnew): its depths, itself as it is,
   * each sample's colour, how much of its lamp's light gets there; then the shares of the light */
  function keepThem(these: Small[], camera: THREE.Camera, p: Programs): number {
    const parts = spots!.length, into = little!
    let n = 0
    const shown = (q: Small, depths = false) => { for (const k of q.things) show(k, camera, depths); TOGETHER.flush?.(camera, main as THREE.Scene); n += q.things.length }
    r.getCurrentViewport(PORT)
    for (let i = 0; i < parts; i++) {
      const back = aside(camera, spots![i])
      st.bindFramebuffer(gl.FRAMEBUFFER, into.deeps.f[i])
      try {
        for (const q of these) {
          within(slotOf(q)); st.buffers.depth.setMask(true); gl.clearBufferfv(gl.DEPTH, 0, FAR)
          gl.viewport(PORT.x + q.slot!.x - q.rect.x0, PORT.y + q.slot!.y - q.rect.y0, PORT.z, PORT.w)
          shown(q, true)
        }
      } finally { back(); gl.viewport(PORT.x, PORT.y, PORT.z, PORT.w); st.bindFramebuffer(gl.FRAMEBUFFER, null) }
    }
    const at = (some ??= partsOf([]))
    const copied = (l: Small[], to: Page) => { for (const q of l) copy(q.rect, to) }
    /** those drawn as a step wants them, and copied to be worked with */
    const step = (l: Small[], stage: number, to: Page) => {
      st.buffers.color.setMask(true); st.buffers.depth.setMask(true); st.buffers.stencil.setMask(0xff)
      for (const q of l) { within(q.rect); gl.clearBufferfv(gl.COLOR, 0, NOTHING); gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT) }
      const back = lampsFor(stage)
      try { for (const q of l) { within(q.rect); shown(q) } } finally { back() }
      within(null)
      copied(l, to)
    }
    step(these, 0, a!)
    tellParts(at, these.map(partOf))
    onto(into.kept, () => sheet(p.split, at, () => { give(p.split, 'more', a!.t); give(p.split, 'less', a!.t); give(p.split, 'deeps', into.deeps.t, gl.TEXTURE_2D_ARRAY); gl.uniform1i(p.split.at.last, 0) }))
    if (parts > 1) split(p, at, into, (to) => copied(these, to))
    if (shadowed) reached(p, at, into, camera)
    /** a share of the light, of those it's to be had in; the rest have none */
    const share = (which: Share, stage: number, l: Small[]) => {
      const none = these.filter((q) => !l.includes(q))
      if (none.length) onto(into[which], () => { st.buffers.color.setMask(true); for (const q of none) { within(slotOf(q)); gl.clearBufferfv(gl.COLOR, 0, NOTHING) } within(null) })
      if (!l.length) return
      step(l, stage, b!)
      tellParts(at, l.map(partOf))
      apart(p, at, into, which)
    }
    const lit = (at: Rect | undefined) => (at ? these.filter((q) => touching(q.rect, at)) : []), lamp = lit(fireAt), door = lit(swing?.at), up = lit(fading?.at)
    if (shadowed || lamp.length || door.length || up.length) step(these, 1, a!)
    share('share', 2, lamp); share('swung', 4, door); share('faded', 5, up)
    if (shadowed) { share('shade', 6, these); copied(these, a!); share('sunny', 3, these) }
    for (const q of these) { within(q.rect); clear() }
    within(null)
    return n
  }
  /** one of them let go of, or lit otherwise: its place given back, nothing to be done to the room under it; those of it that are as they were (all but
   * `changed`) kept again as they're next gone over. One the room's merge has again by now: the room's picture opened for it, which hasn't got it, unless
   * `all` of that's to be kept anew */
  function letSetGo(s: Small, changed: Kept | null = null, all = false) {
    const i = sets.indexOf(s)
    if (i < 0) return
    sets.splice(i, 1)
    if (s.slot) { places!.give(s.slot); resettled = true }
    for (const k of s.things) {
      k.small = null
      if (home.delete(k.o)) { if (k !== changed && !all) open(k.rect, 'piece', 0, k.o); continue }
      list.splice(list.indexOf(k), 1); of.delete(k.o); few--
      dropped?.push(k)
      if (k !== changed) { k.met = notedAt; noted.set(k.o, k) }
    }
  }
  /** one the room's merge draws again: it's in the picture as it was, whichever it's kept in */
  function comeHome(k: Kept) {
    list.splice(list.indexOf(k), 1); of.delete(k.o)
    if (k.small) { few--; home.set(k.o, { k, twice: false }) } else nearAgain()
  }
  const inMerge = (o: THREE.Object3D) => { const s = mergeState(o); return s !== undefined && s.hidden && !s.lifted }
  /** those looked at: one that's out of the merge again (a stool pulled out), or looks otherwise by now */
  function lookHome() {
    for (const { k, twice } of home.values()) {
      if (k.small === null || (inMerge(k.o) && k.o.parent !== null && lookStands(k.look))) continue
      letSetGo(k.small, k)
      if (twice || holes.some((q) => q.work !== null && touching(q.rect, k.rect))) open(k.rect, 'piece', 0, k.o)
    }
  }

  /** whether any's been opened since they were last gone over so */
  let ungathered = false
  /** those not begun put together where that's no more to draw than each by itself: most of what's near one is near the next, the floor, the wall, the
   * counter */
  function gather() {
    ungathered = false
    for (let i = 0; i < holes.length; i++) for (let j = i + 1; j < holes.length; j++) {
      const a = holes[i], b = holes[j]
      if (a.work !== null || b.work !== null || a.wait !== b.wait) continue
      const rect = around(a.rect, b.rect)
      if (areaOf(rect) > AT_A_TIME * w * h) continue
      const near = nearIn(rect)
      if (near.length > nearOf(a).length + nearOf(b).length) continue
      holes.splice(j, 1)
      holes[i] = { rect, near, at: Math.max(a.at, b.at), wait: a.wait, work: null }
      j = i
    }
  }
  /** what's open kept anew, as many draws of it as a frame may be given: the one begun first, then whichever has been left alone long enough */
  /** how many draws a frame may be given to it, as long as they take just now */
  const given = () => PACE.atOnce * Math.min(MORE, Math.max(1, long / LONG_MS))
  function mend(camera: THREE.Camera, p: Programs) {
    if (ungathered && holes.length > 1) gather()
    // (the small ones first: a few draws each, once the room's there to be laid over)
    let room = given()
    if (coming.length && !holes.some((q) => isWhole(q.rect))) room -= keepSets(room, camera, p)
    while (room > 0 && !bad) {
      const q = holes.find((x) => x.work !== null) ?? holes.find((x) => now - x.at >= x.wait)
      if (!q) return
      // (asked once whether this machine lets the canvas be copied from: the first time only, it waits for the graphics card)
      if (tried === 0) { tried = 1; for (let i = 0; i < 8 && gl.getError() !== gl.NO_ERROR; i++) { /* (someone else's) */ } }
      const s = (q.work ??= keepAnew(q, camera, p)).next()
      if (!s.done) { KEPT.passes++; KEPT.draws += s.value; owed += s.value; room -= Math.max(1, s.value); continue }
      holes.splice(holes.indexOf(q), 1)
      for (const x of home.values()) if (touching(x.k.rect, q.rect)) x.twice = true
      if (tried === 1) { tried = 2; const e = gl.getError(); if (e !== gl.NO_ERROR) { bad = true; console.error("[keptRoom] the picture can't be kept here:", e) } }
    }
  }

  // ── what's kept, noted and looked after ──
  const sum = (as: Attribute[], idx: THREE.BufferAttribute | null) => { let v = versionOf(idx); for (let i = 0; i < as.length; i++) v += versionOf(as[i]); return v }
  const numbers = (m: Any, pool: boolean) => numbersOf(m, read, pool ? undefined : (r.properties.get(m) as { uniforms?: Record<string, THREE.IUniform> }).uniforms)
  /** whether a material's as it was then: looked at once a frame for all that's in it */
  const lookStands = (l: Look): boolean => {
    if (l.turn === turn) return l.off < 0
    l.turn = turn
    const n = numbers(l.m, l.pool)
    l.off = n === l.n && exact === l.exact && ownTo === l.own ? -1 : 0
    for (let i = 0; l.off < 0 && i < n; i++) if (i < exact ? read[i] !== l.nums[i] : i < ownTo ? Math.abs(read[i] - l.nums[i]) > A_HAIR : !asGood(read[i], l.nums[i])) l.off = i
    return l.off < 0
  }
  /** a material as it is now, or as it was, if that's as good (what's kept of it already is as it was then: never a little further from it); null: its
   * own shader's told what can't be looked at */
  function lookOf(m: Any, pool: boolean): Look | null {
    let l = looks.get(m)
    if (l !== undefined && lookStands(l)) return l
    const n = numbers(m, pool)
    if (unknown) return null
    looks.set(m, (l = { m, pool, nums: read.slice(0, n), n, exact, own: ownTo, turn, off: -1 }))
    return l
  }
  const aboves = new WeakMap<THREE.Object3D, Above>()
  const aboveOf = (o: THREE.Object3D): Above => { let q = aboves.get(o); if (q === undefined) aboves.set(o, (q = { o, up: o.parent && o !== main ? aboveOf(o.parent) : null, turn: -1, shown: false })); return q }
  /** whether what's under it is shown, by all that it's under in its turn */
  function shownBy(q: Above): boolean {
    if (q.turn === turn) return q.shown
    q.turn = turn
    if (q.o === main) return (q.shown = true)
    const up = q.o.parent
    if (up === null || !q.o.visible) return (q.shown = false)
    if (q.up === null || q.up.o !== up) q.up = aboveOf(up)
    return (q.shown = shownBy(q.up))
  }
  function note(o: THREE.Mesh, g: Geometry, m: Any): Kept | null {
    const pool = poolPictures(o) !== null, look = lookOf(m, pool)
    if (look === null) return null
    const names = Object.keys(g.attributes), attrs = names.map((k) => g.attributes[k] as Attribute), { instanceMatrix: places = null, instanceColor: tints = null } = o as Partial<THREE.InstancedMesh>
    if (places) attrs.push(places)
    if (tints) attrs.push(tints)
    if (pool) poolTurned(o)
    return { o, g, m, receive: o.receiveShadow, layers: o.layers.mask, above: aboveOf(o.parent!), at: Float64Array.from(o.matrixWorld.elements), names, attrs, version: sum(attrs, g.index), index: g.index, from: g.drawRange.start, many: g.drawRange.count, copies: instances(o), places, tints,
      look, prog: 0, order: order++, since: now, met: notedAt, cut: isCut(m) ? cutKind(o, g, m) : null, pool, turns: 0, turned: -Infinity, rect: { x0: 0, y0: 0, x1: 0, y1: 0 }, cells: null, small: null }
  }
  /** whether its shape's made of the same lists of numbers, none of them put in another's place */
  const sameParts = ({ o, g: { attributes: at }, names, attrs, places, tints }: Kept) => {
    for (let i = 0; i < names.length; i++) if (at[names[i]] !== attrs[i]) return false
    const c = o as Partial<THREE.InstancedMesh>
    return (c.instanceMatrix ?? null) === places && (c.instanceColor ?? null) === tints
  }
  /** what of a thing is no longer as it was ('' nothing) */
  function changed(k: Kept): string {
    const o = k.o, g = k.g
    if (!o.visible || o.parent === null || o.layers.mask !== k.layers) return 'gone'
    if (k.above.o !== o.parent) k.above = aboveOf(o.parent)
    if (!shownBy(k.above)) return 'gone'
    if (o.geometry !== g || g.index !== k.index || g.drawRange.start !== k.from || g.drawRange.count !== k.many || instances(o) !== k.copies || !sameParts(k) || sum(k.attrs, k.index) !== k.version) return 'shape'
    if (!stillThere(k)) return 'moved'
    return o.material !== k.m || o.receiveShadow !== k.receive || !lookStands(k.look) ? 'look' : ''
  }
  /** (put back where it was to the last of the sums' own rounding: not moved) */
  function stillThere(k: Kept) { const e = k.o.matrixWorld.elements, was = k.at; for (let i = 0; i < 16; i++) if (Math.abs(e[i] - was[i]) > UNMOVED) return false; return true }
  const ABOX = new THREE.Box3(), ONE = new THREE.Box3()
  /** a thing's place on the picture, and its stretches' */
  function find(k: Kept) {
    const o = k.o, g = k.g, c = CELLS.get(o)
    if (c) { k.cells = Array.from(c.first, (_, i) => cellAt(k, i)); k.rect = k.cells.reduce(around, NOWHERE); return }
    const inst = o as unknown as THREE.InstancedMesh, each = inst.isInstancedMesh === true && k.copies <= EACH
    // (the room's merge keeps its own as its pieces come and go, scene/render/worldMerge)
    if (isMerged(o) && g.boundingBox) ABOX.copy(g.boundingBox)
    else if (inst.isInstancedMesh === true && !each) { const b = boundsOf(g); ABOX.makeEmpty(); for (let i = 0; i < k.copies; i++) { inst.getMatrixAt(i, IM); ABOX.union(ONE.copy(b).applyMatrix4(IM)) } } else ABOX.copy(boundsOf(g))
    ABOX.expandByScalar(pastOf(k.m))
    ABOX.min.toArray(box6, 0); ABOX.max.toArray(box6, 3)
    if (!each) { k.rect = dotsOf(box6, 0, o.matrixWorld, VP.elements, w, h); return }
    // (each of its copies where it is: a shelf of bottles isn't all the wall behind them)
    k.cells = Array.from({ length: k.copies }, (_, i) => { inst.getMatrixAt(i, IM); return dotsOf(box6, 0, M.multiplyMatrices(o.matrixWorld, IM), VP.elements, w, h) })
    k.rect = k.cells.reduce(around, NOWHERE)
  }
  const cellAt = (k: Kept, i: number) => { const c = CELLS.get(k.o)!; return dotsOf(c.box, 6 * i, placedApart(k) ? k.o.matrixWorld : null, VP.elements, w, h) }
  const nearAgain = () => { for (const q of holes) q.near = null }
  /** the picture opened where a thing is: each of its parts by itself, if there aren't many */
  function openAt(k: Kept, why: string) {
    if (k.cells === null || k.cells.length > PARTS) { open(k.rect, why, 0, k); return }
    told(why, k.rect, k)
    for (const c of k.cells) open(c, '')
  }
  function letGo(k: Kept, why: string) {
    disturbed(k.o)
    if (k.small) { told('small: ' + why); letSetGo(k.small, k); return }
    list.splice(list.indexOf(k), 1)
    of.delete(k.o)
    nearAgain()
    openAt(k, why)
    // (the merge itself: those of its pieces kept by themselves with it)
    if (isMerged(k.o)) for (const x of [...home.values()]) if (x.k.small && mergeState(x.k.o)?.span.mesh === k.o) letSetGo(x.k.small)
  }
  const sameView = (camera: THREE.Camera) => {
    const p = camera.projectionMatrix.elements, v = camera.matrixWorldInverse.elements, c = r.domElement
    r.getCurrentViewport(PORT)
    let same = view[32] === camera.layers.mask && view[33] === c.width && view[34] === c.height && view[35] === PORT.z && view[36] === PORT.w
    for (let i = 0; same && i < 16; i++) if (Math.abs(view[i] - p[i]) > 1e-7 || Math.abs(view[16 + i] - v[i]) > 1e-6) same = false
    if (same) return true
    for (let i = 0; i < 16; i++) { view[i] = p[i]; view[16 + i] = v[i] }
    view[32] = camera.layers.mask; view[33] = c.width; view[34] = c.height; view[35] = wide = PORT.z; view[36] = high = PORT.w
    w = gl.drawingBufferWidth; h = gl.drawingBufferHeight
    // (from there to the canvas's own dots)
    const x = wide / w, y = high / h
    VP.set(x, 0, 0, x - 1, 0, y, 0, y - 1, 0, 0, 1, 0, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
    return false
  }

  /** where each of the room's merged pieces is on the picture, as the merge draws it (one not drawn by it just now: none); those still to be found */
  let stands = new WeakMap<THREE.Object3D, Rect>(), standing: Iterator<THREE.Object3D> | null = null
  /** the pieces in each place of the pools, as they were last gone through (null: not since one was taken out or put back) */
  let bySlot: Map<object, THREE.Object3D[]> | null = null
  function standOf(o: THREE.Mesh): Rect {
    const g = o.geometry
    if (!g.boundingBox && !readable(g.attributes.position)) return whole()
    ABOX.copy(boundsOf(g)).expandByScalar(mergeState(o)?.span.push ?? 0)
    ABOX.min.toArray(box6, 0); ABOX.max.toArray(box6, 3)
    return dotsOf(box6, 0, o.matrixWorld, VP.elements, w, h)
  }
  /** the pieces taken out of the room's merge since, or put back: a hole where they were and where they are, unless they're kept by themselves */
  function takeTurns() {
    const t = MERGE_TURNS
    if (!t.spans.length && !t.many) return
    bySlot = null
    if (t.many) stop('many turns')
    for (const { src: o, mesh, cell } of t.spans) {
      const was = stands.get(o), is = inMerge(o) ? standOf(o) : null
      if (is) stands.set(o, is); else stands.delete(o)
      const k = of.get(mesh)
      if (!k) continue
      if (k.cells && cell !== undefined && cell >= 0) k.rect = around(k.rect, (k.cells[cell] = cellAt(k, cell)))
      else find(k)
      if (home.has(o)) continue
      const by = of.get(o)
      // (in the picture already as it is, the room's or one of its own: nothing to be done, unless that's being kept anew just now)
      if (is && by && stillThere(by) && o.material === by.m && lookStands(by.look)) { comeHome(by); if (!holes.some((q) => q.work !== null && touching(q.rect, is))) continue }
      // (not known where it was: somewhere in its stretch of the merge)
      if (was) open(was, 'piece', 0, o); else if (!is) open(k.cells && cell !== undefined && cell >= 0 ? k.cells[cell] : k.rect, 'piece', 0, o)
      if (is) open(is, 'piece', 0, o)
    }
    t.spans.length = 0; t.many = false
  }
  /** a pool's places shown otherwise than they were: a hole where each one's pieces are; one whose pictures run on isn't kept */
  function lookOver(k: Kept) {
    const t = poolTurned(k.o)
    if (!t.length) return
    k.turns = now - k.turned < RUNS_MS ? k.turns + 1 : 1
    k.turned = now
    if (k.turns >= RUNS_ON) { letGo(k, 'runs on'); return }
    if (bySlot === null) {
      bySlot = new Map()
      for (const o of MERGE_DRAWN) { const s = mergeState(o)?.span.slot; if (s === undefined) continue; const l = bySlot.get(s); if (l) l.push(o); else bySlot.set(s, [o]) }
    }
    for (const s of t) {
      const l = bySlot.get(s) ?? []
      for (const o of l) {
        open(stands.get(o) ?? standOf(o as THREE.Mesh), 'picture', 0, KEPT.tell && { o, slot: s, pool: k.o })
        const q = flips.get(o)
        if (q === undefined || now - q.at > FLIPS_MS) flips.set(o, { n: 1, at: now })
        else if (++q.n >= FLIPS && l.length <= FLIPS) { flips.delete(o); leaving.push(o as THREE.Mesh) }
      }
    }
  }
  /** how often each of the merge's pieces has been shown otherwise lately; those to be taken out of it for that, once the picture's drawn */
  const flips = new WeakMap<THREE.Object3D, { n: number; at: number }>(), leaving: THREE.Mesh[] = []
  function letOut() {
    for (const o of leaving) { takeOut(o, 'its picture runs on'); const s = mergeState(o); if (s) s.wait = WAIT_MAX }
    leaving.length = 0
  }

  /** whether one noted is still as it was */
  const asNoted = (k: Kept) => changed(k) === '' && !(k.pool && poolTurned(k.o).length > 0)
  /** those noted looked at in turn, each a few times a second: one that's moved since hasn't been still, though it be back as they're next gone over */
  let watching: Iterator<Kept> | null = null
  function watch() {
    for (let n = Math.ceil(noted.size / 8); n > 0; n--) {
      const q = (watching ??= noted.values()).next()
      if (q.done) { watching = null; return }
      if (!asNoted(q.value)) { noted.delete(q.value.o); disturbed(q.value.o) }
    }
  }
  /** those of them that have kept still long enough taken in: small ones by themselves; the others in the room, if they're in the `room`'s turn (`first`: all in
   * it). false: not all found yet where the merge's pieces are, for a hole just there as one's taken out */
  function takeIn(first: boolean, room = first): boolean {
    if (first) {
      const t0 = performance.now()
      standing ??= MERGE_DRAWN.values()
      for (let q = standing.next(); !q.done; q = standing.next()) { stands.set(q.value, standOf(q.value as THREE.Mesh)); if (performance.now() - t0 > FIND_MS) return false }
      standing = null
    }
    const due: Kept[] = [], more: Kept[] = [], soon: Kept[] = []
    for (const k of noted.values()) {
      if (now < dueAt(k, first, PACE.soon)) continue
      if (!asNoted(k)) { noted.delete(k.o); disturbed(k.o); continue }
      // (one with no dot on the picture just now kept as well: left out of it all the same)
      find(k)
      if (!first && !k.pool && !isMerged(k.o) && isSmall(k.rect)) soon.push(k); else if (room && now >= dueAt(k, first)) due.push(k)
    }
    // (small ones there's no room for among their own kind: in the room, once they've kept still for as long as that takes)
    if (soon.length && !coming.length) for (const k of together(soon)) if (room && now >= dueAt(k, false)) due.push(k)
    // (what's come since: not more of the picture opened for it at a time than so much)
    const size = (k: Kept) => (k.cells ? k.cells.reduce((n, c) => n + areaOf(c), 0) : areaOf(k.rect)), much = due.reduce((n, k) => n + size(k), 0) / (w * h)
    const all = first || (much > A_LOT && now - allAt > A_LOT_MS)
    let sum = 0
    for (const k of due) {
      if (!all) { sum += size(k); if (more.length && sum > AT_A_TIME * w * h) continue }
      noted.delete(k.o)
      list.push(k); of.set(k.o, k); more.push(k)
    }
    if (!more.length) return true
    // (merged since the room was first kept: what's been put down with the shop open and left there, a batch of its own (WorldBatch's adds). Where each of
    // its pieces is, too, and in which place of its pool: carried off again, or painted over, its place was left as it was)
    if (!first && more.some((k) => isMerged(k.o))) {
      bySlot = null
      for (const o of MERGE_DRAWN) { const s = mergeState(o); if (s && of.has(s.span.mesh) && !stands.has(o)) stands.set(o, standOf(o as THREE.Mesh)) }
    }
    byTurn(list)
    nearAgain()
    if (!first) { if (all) { told('a lot'); openAll(0) } else for (const k of more) openAt(k, 'new'); return true }
    openAll(0)
    // (the lamp that flickers: the strongest of the round ones that has changed frame after frame meanwhile)
    burning = -1
    for (let i = 0, best = OUT * 10; i < lists!.point.length; i++) { const k = lamps[i], s = Math.max(...k.last); if (k.turns >= FLICKERS && now - k.turned < 250 && s > best) { best = s; burning = i } }
    shadowed = r.shadowMap.enabled && casting.some((l) => !!mapOf(l)?.__webglTexture)
    return true
  }

  const off: [Kept, string][] = [], drawn: Hole[] = []
  /** three's about to make its lists of what to draw, all of it where this picture has it: what's kept gone over; and, if it stands, out of three's sight
   * while it does (in none of the camera's layers): some hundreds of things it needn't work out the place of, sort, and set up to draw */
  function look(camera: THREE.Camera) {
    looked = true
    turn++
    KEPT.kept = KEPT.left = KEPT.live = KEPT.holes = KEPT.open = 0
    BEHIND.short = false
    const since = now - lastAt
    long += (Math.min(4 * LONG_MS, since) - long) * 0.1; lastAt = now
    const same = sameView(camera)
    if (!same) { stop('view'); restAt = now; owed = 0; until = -Infinity; afresh() } else time(since)
    takeTurns()
    const many = list.length
    if (owed > Math.max(PACE.owed, AT_FIRST * DRAWS * many * (1 + LOOKED * many / PACE.atOnce))) leaveAlone()
    // (not to be had here, or not for a while: the graphics card's memory given back)
    const fit = !bad && now >= until && curve() >= 0 && Math.min(w, h) >= LEAST && w >= wideEnough && w * h <= MOST
    if (!fit && big !== null) { stop(now < until ? 'owed' : 'not here'); free() }
    ready = fit && mayBe && same && !KEPT.off && !KEPT.aside && asideFor <= 0 && now - restAt >= REST_MS
    if (!ready || !list.length) return
    owed += LOOKED * many
    if (home.size) lookHome()
    let gone = 0
    off.length = 0
    for (const k of list) { const why = changed(k); if (why) off.push([k, why]) }
    // (one that's been let go of with another, being kept as one with it: known to have changed too)
    for (const [k, why] of off) { if (!k.small) gone++; if (of.get(k.o) === k) letGo(k, why); else { noted.delete(k.o); disturbed(k.o) } }
    // (item 2045: one looked over may let others go with it, or all of them: what's next by its place is past the end of the list then, and the frame threw)
    for (let i = list.length - 1; i >= 0; i--) { const k = list[i]; if (k?.pool) lookOver(k) }
    if (gone > 80 || list.length <= few) { stop('many'); return }
    // (what's come or changed since: gone over now and then; those that have been still for long enough taken in together, once what's open is closed)
    watch()
    const room = now - orderedAt > PACE.look && (!holes.length || now - orderedAt > 2 * PACE.look)
    if (room || now - notedAt > PACE.glance) {
      for (const k of noted.values()) if (k.met !== notedAt) noted.delete(k.o)
      takeIn(false, room)
      noting = true; notedAt = now
      if (room) { ordering = true; orderedAt = now; order = 0 }
    }
    // (as the order they're drawn in is noted; or as behindRoom looks what's in the room; or as it's all to be drawn: all in its lists)
    if (ordering || BEHIND.wants || holes.some((q) => isWhole(q.rect))) return
    for (const k of list) { k.o.layers.mask = 0; away.push(k) }
    unseen = BEHIND.short = true
  }
  function backInSight() {
    if (!unseen) return
    unseen = false
    for (const k of away) k.o.layers.mask = k.layers
  }
  /** a picture's first draw: what's kept laid under it, if it stands; if it isn't after all (the lamps, known only now, are others), and three's lists are
   * without it, it's drawn here */
  function begin(camera: THREE.Camera) {
    fresh = false
    backInSight()
    if (ready) { dropped = away.length ? [] : null; under(camera) }
    const is = !ready || !list.length ? 0 : (stood ||= laid) ? 2 : 1
    if (is !== way) { way = is; ways = 0 }
    KEPT.saves = is === 2 ? saves : 0
    const l = laid ? dropped : away
    if (l?.length) { within(null); showIn(whole(), l, camera) }
    away.length = 0; dropped = null
  }
  /** what's kept laid; else what's to be done for it to be */
  function under(camera: THREE.Camera) {
    const p = programs()
    if (p === null) { bad = true; return }
    if (spots === null) { findSpots(p); if (bad) return }
    // (three's own lists of the lamps got at first, by the first lit thing drawn)
    if (lists === null) {
      bulbs = []
      main!.traverseVisible((o) => { if (((o as THREE.PointLight).isPointLight === true || (o as THREE.SpotLight).isSpotLight === true) && o.layers.test(camera.layers)) bulbs.push(o as THREE.Light) })
      noting = true; notedAt = -Infinity
      return
    }
    if (!list.length) {
      // (nothing kept yet: what's drawn noted, the lamps watched, till it's all been still for a while)
      if (notedAt === -Infinity) { noteLight(); noting = ordering = true; notedAt = orderedAt = now; noted.clear(); order = 0; return }
      if (lightNow(true) !== STANDS) { stop('light'); return }
      if (now - notedAt < STILL_MS || !takeIn(true)) return
      if (!list.length) { notedAt = -Infinity; restAt = now + PACE.look; return }
      make()
    } else {
      const light = lightNow(false)
      if (light === OTHERS) { stop('light'); return }
      // (the light all over is otherwise: all as ever till it's done, and kept anew by it)
      if (light === OTHERWISE) { told('light'); openAll(SETTLE_MS); noteLight() }
    }
    if (bad) { stop('not here'); return }
    mend(camera, p)
    if (bad) { stop('not here'); return }
    KEPT.kept = list.length; KEPT.holes = holes.length; KEPT.small = sets.length
    // (one within another that's being kept anew: drawn with it)
    drawn.length = 0
    for (let i = 0; i < holes.length; i++) {
      const q = holes[i]
      let inside = false
      for (let j = 0; j < holes.length && !inside; j++) inside = j !== i && holds(holes[j].rect, q.rect) && (j < i || !holds(q.rect, holes[j].rect))
      if (!inside) drawn.push(q)
    }
    for (const q of drawn) { KEPT.open += areaOf(q.rect) / (w * h); KEPT.live += nearOf(q).length }
    // (so much in the holes that it's as good to draw it all)
    if (holes.some((q) => isWhole(q.rect)) || KEPT.live > MOSTLY * (list.length - few)) return
    lay(camera, p, big!, over())
    laid = true
    KEPT.left = away.length
    owed = Math.max(0, owed - Math.max(0, KEPT.left - KEPT.live))
    if (owed === 0 && now > until + alone) alone = ALONE_MS
    for (const q of drawn) { within(q.rect); clear(); showIn(q.rect, nearOf(q), camera) }
    within(null)
    if (resettled) { resettled = false; const l = byTurn(sets.flatMap((s) => (s.slot ? [s.things[0]] : []))).map((k) => partOf(k.small!)); if (theirs) tellParts(theirs, l); else theirs = partsOf(l) }
    if (theirs?.n) lay(camera, p, little!, theirs)
  }

  r.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    if (camera !== eye || scene === null) return draw(camera, scene, geometry, material, object, group)
    if (fresh) first(camera)
    const k = of.get(object)
    if (ordering && k !== undefined) k.order = order++
    if (laid && group === null && k !== undefined && k.m === material) { KEPT.left++; return }
    draw(camera, scene, geometry, material, object, group)
    if (!noting) return
    if (lists === null) { lists = listsBy(material, camera); return }
    // (drawn first: what its own shader's told is known by then)
    if (group !== null || k !== undefined || !keepable(object, geometry, material as Any)) return
    const had = noted.get(object)
    if (had !== undefined) { if (had.m === material && asNoted(had)) { had.met = notedAt; if (ordering) had.order = order++; return } disturbed(object) }
    const n = note(object as THREE.Mesh, geometry, material as Any)
    if (n !== null) noted.set(object, n); else noted.delete(object)
  }
  /** (what looking after it takes: before the lists, and at the first draw) */
  let took = 0
  function first(camera: THREE.Camera) {
    const t = performance.now()
    begin(camera)
    took += performance.now() - t
    KEPT.ms += (took - KEPT.ms) * 0.05
    if (took > KEPT.most) KEPT.most = took
  }
  r.render = (scene, camera) => {
    if (eye !== null || r.getRenderTarget() !== null || !(scene as THREE.Scene).isScene) return render(scene, camera)
    // (the picture's done before behindRoom asks what's behind the room, drawing it over again: all of it drawn then. Nothing else drawn in it: laid now)
    if (scene !== main) { unhook(); main = scene; stop('scene'); KEPT.holdTill = Math.max(KEPT.holdTill, performance.now() + PACE.warm); lists = null; restless = new WeakMap(); unhook = hookRender(scene, 'onAfterRender', (_, __, c) => { if (c !== eye) return; if (fresh) first(c); laid = noting = ordering = false; if (leaving.length) letOut() }, true) }
    eye = camera; fresh = true; looked = ready = laid = noting = ordering = false; away.length = 0; dropped = null
    // (after all that the scene's own callbacks do, whoever's put in one since: a door's leaves set where a hand has them)
    const was = scene.onBeforeRender, last: typeof was = function (this: THREE.Object3D, ...a) {
      was.apply(this, a)
      if (a[2] === eye && !looked) { now = performance.now(); look(camera); took = performance.now() - now }
    }
    scene.onBeforeRender = last
    try { render(scene, camera) } finally { backInSight(); if (scene.onBeforeRender === last) scene.onBeforeRender = was; eye = null; laid = noting = ordering = false; away.length = 0 }
  }
  // (a picture written onto on the card itself, not sent whole: nothing on the picture says it's other than it was)
  const write = r.copyTextureToTexture
  r.copyTextureToTexture = function (this: THREE.WebGLRenderer, ...a) { write.apply(this, a); wroteOn(a[1]) }
  // (the browser took the graphics card's memory away: not used again in this tab, the page come back or not. One no longer in the page was let go of on
  // purpose: AppCanvas)
  const canvas = r.domElement as HTMLCanvasElement
  canvas.addEventListener?.('webglcontextlost', () => {
    if (canvas.isConnected === false) return
    try { sessionStorage.setItem(LOST, '1') } catch { /* (storage blocked) */ }
    bad = true; stop('lost')
    big = little = a = b = laying = null; madeW = madeH = 0
  })
}
