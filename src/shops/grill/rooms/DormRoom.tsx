import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PatternMat } from '@/scene/props/PatternMat'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Look, Role } from '@/data/staff'
import { commuteOf } from '@/game/staff/commute'
import { CLIMB_S, downBeat, downLength, dormDoing, upBeat, upstairs } from '@/game/staff/dormLife'
import { bedFit } from '@/game/staff/nightTogether'
import { TV_FREE, nextChannel, pastimeOf, tvNow, tvSwitched, upstairsDoing, type DormDoing, type TvHold } from '@/game/staff/dormTv'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { COMPANION, SHOP, PREP_CREW } from '@/game/world/shopState'
import { toDorm } from '@/scene/props/floors'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { setTip } from '@/scene/interact/hoverTip'
import { SIGN_FONT, signTexture } from '@/scene/props/signFont'
import { StaffFigure } from '@/scene/people/StaffFigure'
import { isFigureHit } from '@/scene/people/FigureHit'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { DORM_LIFE, GRILL_OFFSET, NIGHT_WITH, UP_WITH, nameOver } from '@/shops/grill/bar'
import { BossModel } from '@/shops/grill/staff/Boss'
import { slideDoorSound, tvChannelSound, tvMurmur, tvSwitchSound } from '@/shops/grill/sounds/restroomSound'
import { TV_H, TV_SHOWS, TV_W, drawTv, tvBusy, type TvPicture } from './dormTvShows'
import { doorAlong } from '@/shops/grill/kitchen/ServeCounter'
import { getEdit } from '@/shops/grill/edit'
import { makeAlleyView, type AlleySky } from '@/scene/props/alleyView'
import { warmLater } from '@/scene/render/Prewarm'

/**
 * The staff room upstairs (二樓員工休息室兼宿舍, blender/dorm.py; item 325, the owner's, 2026-11-18: 「然後捏個2F小房間，會切換場景，可以上樓
 * 去」; remade, and those living in it shown there, for item 339: 「2樓有點太隨便，員工上樓也得呈現」): four and a half mats over the shop and a
 * strip of board floor where the stair comes up from the staff door. A scene of its own, set well off from the shop (out of every view of it,
 * so it costs nothing while they're looked at), in the dining room's scale (its metres twice the world's units); the view 二樓 looks at it.
 *
 * Those who live in (the cooks: game/commute's 'dorm') are up here while the shop's shut: through the staff door at the day's end, up the
 * stair step by step, across to their place; asleep under their quilt from four in the morning till eleven (the table folded away, the
 * futons laid), else sat on their cushion at the table; as the shop opens, up off it, over to the stair and down it (game/dormLife).
 */
/** what's out of the window (item 452, the owner's 「2樓窗外景色?」: it was the shop's doorway's street, its upper half, a pale nothing by
 * day): the view from up here over the back of the town, in depth (scene/alleyView: the neighbour's roof and the wires across, the town's
 * roofs and a bathhouse's chimney, the sky), on a pane at the window's glass (blender/dorm.py's WX0..WX1, WY0..WY1, 8.7 cm into the wall);
 * by the part of the day, painted again as it turns */
const ALLEY = makeAlleyView()
// (its program made as the page loads, with the rest (fixed rule 7; item 589, the Tester window's): the room up here is put in only as the
// view goes up (App's setDorm), and the first time that was mid-business, the window's view, a hand-written shader nothing else uses, was
// compiled then, a program linked in business)
if (ALLEY) warmLater(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ALLEY.mat))
const ALLEY_AT ={ x: -0.575, y: 1.22, z: -1.4375, w: 1.15, h: 0.88 }
const ALLEY_CAM = new THREE.Vector3()
/** the window's view to the part of the day (the page's data-sky) */
function alleyTo() {
  const s = typeof document === 'undefined' ? 'day' : document.documentElement.dataset.sky ?? 'day'
  ALLEY?.paint((['dawn', 'day', 'dusk', 'night'].includes(s) ? s : 'day') as AlleySky)
}
/** the bath's frosted window lit by the part of the day (item 456, the owner's 「開個窗口」): the day's light through it, the dawn's and the
 * dusk's colour, dark by night; its emissive only (a uniform: no program made), set as the page's data-sky changes */
const WIN_GLOW: Record<string, string> = { dawn: '#9c8d90', day: '#b9c5c8', dusk: '#a3744e', night: '#121722' }
function windowTo(m: THREE.MeshToonMaterial | null) {
  if (!m) return
  const s = typeof document === 'undefined' ? 'day' : document.documentElement.dataset.sky ?? 'day'
  if (m.userData.sky === s) return
  m.userData.sky = s
  m.emissive.set(WIN_GLOW[s] ?? WIN_GLOW.day)
}
// (not fetched with the page (item 457, the owner's 「loading 時1層1層」): only as the room's first gone up to, under the cover's bar)
const DORM_URL = import.meta.env.BASE_URL + 'models/dorm.glb'
// (the wastebasket by the stair (item 1163, the owner's 「追加了room_Trash_Can.glb，幫我放在2樓，然後重畫。」「一樣重畫候移除」): his model
// drawn again as our own (blender/roomTrashCan.py, a steel-mesh cone between two rolled rims), fetched with the room as the room is)
const BIN_URL = import.meta.env.BASE_URL + 'models/roomTrashCan.glb'
/** where it stands if the room's model hasn't its mark (blender/dorm.py's DormBinSpot: on the mats, 20 cm in from their right and front) */
const BIN_SPOT = new THREE.Vector3(0.7, 0.055, 1.15)
/** its mesh's toon: drawn both sides (the far side's wires seen through the near side's) and blended, writing no depth; its program made
 * with the shop's as the page loads (none made going up the stair) */
const BIN_WIRE = { transparent: true, depthWrite: false, side: THREE.DoubleSide } as const
if (typeof document !== 'undefined') {
  const w = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshToonMaterial({ map: new THREE.Texture(), emissive: new THREE.Color('#2a1f14'), ...BIN_WIRE }))
  w.receiveShadow = true
  warmLater(w)
}
/** pointed at, named (nothing to do with it) */
const BIN_TIP = nameOver('網狀垃圾桶', '房間的垃圾丟這裡；滿了拿下樓，倒進門口的子母垃圾桶')
/** where it stands in the world: off to the side of the shop, on its floor's level (the dining room's floor, the staff door's foot: bar.ts's
 * GRILL_OFFSET; -1.16 it was written, the floor's level till item 1085 brought the floors up 0.22 with the lowered bar) */
export const DORM_AT = new THREE.Vector3(60, GRILL_OFFSET.y, -1.69)
const DORM_SCALE = 2
/** the stair's well in the room's frame (blender/dorm.py: the board strip's front, 0.84 by 1.45), to be clicked */
const STAIR = { x: 1.35, z: 0.625, w: 0.8, d: 1.4 }
/** the bathroom's door (item 427, blender/dorm.py's DormBathDoor): the doorway's middle and size (the room's metres), how far the door
 * slides left into the wall's pocket, and how long it takes */
const BATH = { x: 1.36, y: 1.01, z: -1.4, w: 0.72, h: 1.68, slide: 0.7, s: 0.5 }
// (its door said as a door (item 660: '點一下拉開' alone is a drawer's, and read as one in Japanese and English))
const BATH_TIP = (open: boolean) => ({ title: '衛浴', hint: `住在樓上的員工用的浴室與廁所｜${open ? '點一下關上拉門' : '點一下拉開拉門'}` })
/** the bath's half-noren over the way in from the room, as a house's changing room's is (item 447, the owner's 「衛浴設備是日式的哦！」;
 * blender/dorm.py's BD0, BD1, BDH): its rod's place (the room's metres: 4 cm before the wall, just under the doorway's head), its width (the
 * doorway's and its jambs') and its length (to over the work clothes' hooks on the door behind it) */
const YU = { x: 1.36, top: 1.872, z: -1.31, w: 0.8, l: 0.4 }
/** its cloth: persimmon-dyed (kakishibu), darker where it's sewn over the rod, a big white ゆ (the bath) across its two panels, a white line
 * along its hem, the weave; the slit between the panels let through (alpha-tested, not blended) */
const YU_TEX = signTexture(512, Math.round((512 * YU.l) / YU.w), (g, w, h) => {
  g.fillStyle = '#7a3420'; g.fillRect(0, 0, w, h)
  g.globalAlpha = 0.06
  g.fillStyle = '#ffffff'
  for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h)
  g.fillStyle = '#000000'
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1)
  g.globalAlpha = 1
  const band = Math.round(h * 0.07)
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, w, band)
  g.fillStyle = '#efe9dc'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `700 ${Math.round(h * 0.6)}px ${SIGN_FONT}`
  g.fillText('ゆ', w / 2, band + (h - band) * 0.47)
  g.fillRect(0, h - Math.round(h * 0.07), w, Math.max(2, Math.round(h * 0.012)))
  g.clearRect(Math.round(w / 2 - w * 0.008), band, Math.round(w * 0.016), h - band)
})
const YU_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: YU_TEX, side: THREE.DoubleSide, alphaTest: 0.5 })
const YU_ROD = new THREE.MeshToonMaterial({ color: '#d9b884' })
const YU_BRACKET = new THREE.MeshToonMaterial({ color: '#3a2416' })
/** (dev) the bathroom's door worked by hand */
const BATH_STATE = { open: false, t0: -1, from: 0, cur: 0 }
/** where the owner's clothes are kept, in the room's frame (blender/dorm.py): the closet's sliding doors (its front at the left wall,
 * x = -1.8, from z -0.6 to 1.2, 1.8 high) and the chest of drawers in the back left corner (x -1.78 to -1.22, z -1.33 to -0.91, 0.95
 * high), each a box a little round it; pointed at, named; clicked, his clothes to choose (item 376) */
const WARDROBE = [
  { at: [-1.8 + 0.03, 0.92, 0.3], size: [0.06, 1.7, 1.76], zh: '押入（壁櫥）', ja: '押入れ', en: 'Closet' },
  { at: [-1.5, 0.5, -1.11], size: [0.6, 0.94, 0.48], zh: '衣櫃', ja: '箪笥', en: 'Chest of drawers' },
] as const
const wardrobeTip = (w: (typeof WARDROBE)[number]) => {
  const l = typeof document === 'undefined' ? 'zh' : document.documentElement.lang
  return l.startsWith('ja') ? { title: w.ja, hint: 'クリック：店主の服を着替える' } : l.startsWith('en') ? { title: w.en, hint: "Click: change the owner's clothes" }
    : { title: w.zh, hint: '點一下：換老闆的衣服' }
}
/**
 * A thing of the room's the pointer can do something with (the stair down, the bath's door, the closet and the chest): pointed at, its tag
 * and the hand; clicked, `go`. Unless someone's in front of it (what the pointer meets first a person, scene/FigureHit): then it doesn't
 * answer at all, their own tag stays and a click on them isn't its (item 540, the owner's 「這BUG要記得修掉，它不是老闆」: pointed at the
 * cook sat before the chest, the tag said the chest's "click: change the owner's clothes", and a click on him opened them; a person's tag
 * lets what's behind them answer as well, and the chest's, set after, was the one shown)
 */
function roomThing(tip: () => Parameters<typeof setTip>[0], go: () => void, alt?: () => void) {
  let on = false
  const behindSomeone = (e: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>) => isFigureHit(e.intersections[0]?.object)
  const point = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    if (getEdit().on) return
    const mine = !behindSomeone(e)
    if (mine === on) return
    on = mine
    document.body.style.cursor = on ? 'pointer' : ''
    if (on) setTip(tip())
  }
  return {
    onPointerOver: point,
    onPointerMove: point,
    onPointerOut: () => { if (!on) return; on = false; document.body.style.cursor = ''; setTip(null) },
    onClick: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (getEdit().on || behindSomeone(e)) return; go() },
    // (a right click, where it does something else (the television's next channel, items 612, 613))
    ...(alt ? { onContextMenu: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); e.nativeEvent.preventDefault(); if (getEdit().on || behindSomeone(e)) return; alt() } } : {}),
  }
}
/** a cook's figure here as big as in the shop (measured there: 1.646 of the world) */
const FIG_SCALE = 1.646 / DORM_SCALE
/** the pieces shown or put away by what's going on: the table and its tea, the table folded away, each futon laid */
const PIECES = /^Dorm(Table|TableAway|Bedding\d)$/
const CAM_IN = new THREE.Vector3()

/** asks the app's views for one (the stair up behind the staff door, the stair down here) */
export const askView = (id: string) => window.dispatchEvent(new CustomEvent('jgs-view', { detail: id }))

type Living = { id: string; role: Role; look: Look }
/** the room's marks (blender/dorm.py's empties), in its own frame */
type Marks = { seats: THREE.Vector3[]; beds: THREE.Vector3[]; top: THREE.Vector3; foot: THREE.Vector3; table: THREE.Vector3
  /** the television's screen's middle (items 612, 613): what those watching it turn to */
  tv: THREE.Vector3 }

/** the way from the stair's head to a place (round the rail along the well, which only opens behind it; round the table): its corners */
function wayTo(m: Marks, to: THREE.Vector3, bed: boolean): THREE.Vector3[] {
  const out = new THREE.Vector3(0.6, m.top.y, m.top.z)
  if (bed) return [m.top, out, new THREE.Vector3(0.6, m.top.y, 1.1), new THREE.Vector3(to.x, m.top.y, 1.1), to]
  // (the cushion on the table's left from the front, the one behind it from behind, the one on its right from its right)
  if (to.x < m.table.x - 0.3) return [m.top, out, new THREE.Vector3(0.6, m.top.y, 0.72), new THREE.Vector3(to.x - 0.03, m.top.y, 0.72), to]
  if (to.z < m.table.z - 0.3) return [m.top, out, new THREE.Vector3(0.1, m.top.y, -0.72), to]
  return [m.top, out, new THREE.Vector3(0.6, m.top.y, to.z), to]
}
const lengthOf = (w: THREE.Vector3[]) => w.reduce((s, p, i) => (i ? s + p.distanceTo(w[i - 1]) : 0), 0)
/** a point `k` (0..1) of the way along a way, and the way it's going there */
function along(w: THREE.Vector3[], k: number, at: THREE.Vector3, dir: THREE.Vector3) {
  let left = Math.max(0, Math.min(1, k)) * lengthOf(w)
  for (let i = 1; i < w.length; i++) {
    const seg = w[i].distanceTo(w[i - 1])
    if (left <= seg || i === w.length - 1) {
      at.copy(w[i - 1]).lerp(w[i], seg > 1e-6 ? Math.min(1, left / seg) : 1)
      dir.copy(w[i]).sub(w[i - 1])
      return
    }
    left -= seg
  }
}
/** up (or down) the stair a step at a time: each step's lift quick, then a moment on it (k 0..1 over six steps) */
const stepped = (k: number) => { const s = Math.max(0, Math.min(1, k)) * 6, f = s - Math.floor(s); return (Math.floor(s) + THREE.MathUtils.smoothstep(f, 0, 0.55)) / 6 }

const AT = new THREE.Vector3(), DIR = new THREE.Vector3()

/**
 * The quilt over one asleep (item 474, the owner's 「棉被被拉開的時候破圖了」: it was a rounded box with the futon's picture laid whole on each
 * of its faces, the white crosses drawn out into streaks down its sides and round its edges, popping in and out): a cover laid over the one
 * under it, high over the chest, a little lower over the legs, rising again over the feet, falling at its sides over the futon's edges and
 * tucked at the shoulders; the picture laid over it from above, as the cloth is, once across it, so nothing's drawn out. Its feet's end at
 * its origin, the rest toward -z (the shoulders), so it gathers toward the feet as it's pushed back (QUILT_L long, QUILT_W wide)
 */
const QUILT_W = 1.04, QUILT_L = 1.25
const QUILT_GEO = (() => {
  const NX = 12, NZ = 14, pos: number[] = [], uv: number[] = [], idx: number[] = []
  const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const u = (i / NX) * 2 - 1, v = j / NZ
    // (across: full over the middle, down over the sides; along: the chest, the legs a little lower, the feet; down at both ends)
    const across = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)), 0.5)
    const body = v < 0.5 ? 1 : v < 0.82 ? 0.9 + 0.02 * Math.sin(((v - 0.5) / 0.32) * Math.PI) : 0.95
    const ends = 0.35 + 0.65 * smooth(0, 0.08, v) * smooth(1, 0.94, v)
    // (as high over the chest as the one under it (their apron's front came through at 0.26 over the futon))
    pos.push(u * (QUILT_W / 2), -0.06 + 0.4 * across * body * ends, -QUILT_L + v * QUILT_L)
    uv.push((u + 1) / 2, 1 - v)
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1
    idx.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
})()
/** the quilt where one lies at `spot`, as far drawn up over them as `f` (0 gathered at the feet .. 1 up to the shoulders) */
function quiltAt(q: THREE.Object3D, spot: THREE.Vector3, f: number) {
  q.position.set(spot.x, spot.y + 0.02, spot.z + 0.25 + QUILT_L)
  // (pushed back, folded over on itself at the feet: shorter, a little higher; not a sheet stood on end)
  q.scale.set(1, 1 + 0.25 * (1 - f), 0.4 + 0.6 * f)
}

/**
 * One who lives in, up here as the clock and the shop have them (game/dormLife): coming up the stair and across to their place, sat at the
 * table or asleep in their futon under a quilt drawn up to the shoulders, or up and off down the stair as the shop opens.
 */
/** whether one living in is up here now (game/dormLife's upstairs), and how long since they came up the stair (null: up since before, or not) */
function upNow(id: string, open: boolean, walk: number, off = false) {
  const now = performance.now(), down = DORM_LIFE.downAt.get(id), up = DORM_LIFE.upAt.get(id)
  const downFor = down !== undefined && up === undefined && !off ? (now - down) / 1000 : null
  const upFor = up !== undefined ? (now - up) / 1000 : null
  // (off today: up here all day, resting, or asleep through its small hours; one just up the stair as the shift turned over to the next
  // day's still coming up it)
  // (item 696: his companion down with him by day (GuestBar3D's CompanionAtBar): not up here meanwhile)
  // (item 770: and one down at the bar for an hour with him after hours (CompanionAtBar))
  if ((COMPANION.down && COMPANION.id === id) || (UP_WITH.down && UP_WITH.id === id)) return { here: false, downFor, upFor }
  // (item 1117: come down before the shop opened, to its getting ready: as at work, up here only while still on the way down)
  return { here: off || upstairs(open || PREP_CREW.came.has(id), SHOP.walking.has(id), downFor, downLength(walk), up !== undefined), downFor, upFor }
}
/** (each sleeper's futon down: laid as they come to it, the table folded away with it) */
const BEDS_LAID: boolean[] = [false, false]
/** (in development, what each of them is doing up here this frame, to look at from the console: __dormSeen) */
const DORM_SEEN: Record<number, unknown> = {}
/**
 * The television (items 612, 613, the owner's, 2026-11-24: 「二樓有人的時候可以開電視，或是人物在玩switch」「電視大台點，可以互動」): on or off,
 * its channel, when each last changed (performance's seconds), the player's switch that holds (game/dormTv); TV_WISH what each of those
 * living in wants of it just now (settled on their cushion, awake, their spell the television's). Kept as the room's gone down from and up to
 * again.
 */
const DORM_TV: TvPicture & { hold: TvHold; wish: boolean } = { on: false, ch: 0, onAt: -1e9, offAt: -1e9, chAt: -1e9, hold: TV_FREE, wish: false }
const TV_WISH: boolean[] = [false, false]
/** the set switched on or off (the player's click, or one of them up here picking up the remote), heard */
function tvSet(on: boolean) {
  if (on === DORM_TV.on) return
  const now = performance.now() / 1000
  DORM_TV.on = on
  if (on) DORM_TV.onAt = now
  else DORM_TV.offAt = now
  tvSwitchSound(on)
}
/** the player's left click on it: on or off, and held so against the room's wish till that turns */
function tvToggle() {
  DORM_TV.hold = tvSwitched(DORM_TV.on, DORM_TV.wish)
  tvSet(!DORM_TV.on)
}
/** the right click: the next channel (an off set's switched on, at the channel it was on) */
function tvNext() {
  if (!DORM_TV.on) { tvToggle(); return }
  DORM_TV.ch = nextChannel(DORM_TV.ch)
  DORM_TV.chAt = performance.now() / 1000
  tvChannelSound()
}
const TV_TIP = () => (DORM_TV.on ? { title: '電視', hint: `第 ${DORM_TV.ch + 1} 台：${TV_SHOWS[DORM_TV.ch].zh}｜左鍵關掉、右鍵換台` } : { title: '電視', hint: '關著｜左鍵打開、右鍵換台' })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dormTv: DORM_TV, __dormTvToggle: tvToggle, __dormTvNext: tvNext })
/** a box's UVs laid flat along its x and y (the screen's face: 0 to 1 across, 0 to 1 up) */
function planar(geo: THREE.BufferGeometry) {
  geo.computeBoundingBox()
  const b = geo.boundingBox!, p = geo.attributes.position, uv = new Float32Array(p.count * 2)
  const w = b.max.x - b.min.x || 1, h = b.max.y - b.min.y || 1
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / w; uv[i * 2 + 1] = (p.getY(i) - b.min.y) / h }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
}
/** the glow round the set as its picture's lit (its plane this much the screen's width and height) */
const HALO_W = 1.7, HALO_H = 1.9
/** that glow's picture: a soft rim out from the screen's edge, clear over the screen itself (the picture not washed over), white (its
 * material's colour the picture's) */
function haloTexture() {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 80
  const g = c.getContext('2d')!
  const w = c.width / HALO_W, h = c.height / HALO_H, x = (c.width - w) / 2, y = (c.height - h) / 2
  // (laid three times over: the rim's light strongest at the frame, gone a hand's breadth out)
  g.shadowColor = '#ffffff'; g.shadowBlur = 13
  g.fillStyle = '#ffffff'
  for (let i = 0; i < 3; i++) g.fillRect(x, y, w, h)
  g.globalCompositeOperation = 'destination-out'
  g.shadowBlur = 0
  g.fillRect(x, y, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** the glow's strength by the part of the day (the page's data-sky): faint against the day's light in the room, strongest by night */
const SKY_GLOW: Record<string, number> = { dawn: 1, day: 0.6, dusk: 1, night: 1.35 }
const TV_GLOW = new THREE.Color(), TV_WHITE = new THREE.Color('#ffffff')
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __dormSeen: DORM_SEEN })

/** a resident's pose as drawn: walking, sat, lying asleep, at their handheld game, laughing at the television; and what they're doing, for
 * the hint over them (item 1245) */
type Pose = { moving: boolean; seated: boolean; asleep: boolean; playing: boolean; laugh: boolean; doing: DormDoing | null }
const POSE_REST: Pose = { moving: false, seated: false, asleep: false, playing: false, laugh: false, doing: null }
const samePose = (a: Pose, b: Pose) => a.moving === b.moving && a.seated === b.seated && a.asleep === b.asleep && a.playing === b.playing && a.laugh === b.laugh
  && a.doing === b.doing
/** getting up out of bed, the time of day turned while they were asleep (off the cushion to go to bed: 'bed') */
const WOKE: Pose = { ...POSE_REST, doing: 'woke' }
const Resident = memo(function Resident({ m, k, marks, open, quilt, off }: { m: Living; k: number; marks: Marks; open: boolean; quilt: THREE.Material | null; off: boolean }) {
  const g = useRef<THREE.Group>(null), cover = useRef<THREE.Group>(null)
  const [pose, setPose] = useState(POSE_REST)
  /** (from one place to the other as the time of day turns (to bed at four in the morning, up at eleven): up off it, across, down onto the
   * other; the place they're going from and when they set off) */
  const move = useRef<{ was: boolean; from: THREE.Vector3; at: number } | null>(null)
  const doingWas = useRef<boolean | null>(null)
  /** which way they're turned on their cushion (to the table, or round to the television while they watch it), eased round */
  const yaw = useRef<number | null>(null)
  useFrame((_, dt) => {
    const o = g.current
    if (!o) return
    const asleepNow = dormDoing(getClock().minute) === 'sleep'
    const spot = asleepNow ? marks.beds[k] : marks.seats[k]
    const way = wayTo(marks, spot, asleepNow), walk = lengthOf(way)
    const { here, downFor, upFor } = upNow(m.id, open, walk, off)
    o.visible = here
    if (cover.current) cover.current.visible = false
    BEDS_LAID[k] = false
    TV_WISH[k] = false
    if (!here) { doingWas.current = null; move.current = null; yaw.current = null; return }
    // (the time of day turned while they were settled: off from the one place to the other)
    if (doingWas.current !== null && doingWas.current !== asleepNow && (upFor === null || upFor > 30) && downFor === null)
      move.current = { was: doingWas.current, from: (doingWas.current ? marks.beds[k] : marks.seats[k]).clone(), at: performance.now() }
    doingWas.current = asleepNow
    let moving = false, settled = 0, climb = -1
    const mv = move.current
    const mvFor = mv ? (performance.now() - mv.at) / 1000 : 0, mvLen = mv ? mv.from.distanceTo(spot) / 0.8 : 0
    if (mv && mvFor > 0.5 + mvLen + 0.5) move.current = null
    if (mv && move.current) {
      // (up off where they were (out from under the quilt, or up off the cushion), across to the other place, and down onto it)
      if (mvFor < 0.5) { settled = 1 - mvFor / 0.5; AT.copy(mv.from) }
      else if (mvFor < 0.5 + mvLen) { AT.copy(mv.from).lerp(spot, (mvFor - 0.5) / mvLen); DIR.copy(spot).sub(mv.from); moving = true }
      else settled = (mvFor - 0.5 - mvLen) / 0.5
      if (mvFor < 0.5 && mv.was) {
        // (getting up out of bed: the quilt pushed back to the feet first, the lying pose unwound where they lay)
        const e = THREE.MathUtils.smoothstep(settled, 0, 1), len = 0.95 * FIG_SCALE / 0.823
        o.position.set(mv.from.x, mv.from.y + 0.08 * e, mv.from.z + len * e)
        o.rotation.set(-Math.PI / 2 * e, e > 0.5 ? 0 : Math.PI, 0)
        if (cover.current) { cover.current.visible = true; quiltAt(cover.current, mv.from, THREE.MathUtils.smoothstep(settled, 0.45, 1)) }
        BEDS_LAID[k] = true
        if (!samePose(WOKE, pose)) setPose(WOKE)
        return
      }
      if (mvFor < 0.5) {
        // (getting up off the cushion, still turned to the table)
        o.position.copy(mv.from)
        o.position.y -= 0.03 * settled
        o.rotation.set(0, Math.atan2(marks.table.x - mv.from.x, marks.table.z - mv.from.z), 0)
        const want: Pose = { ...POSE_REST, seated: settled > 0.5, doing: 'bed' }
        if (!samePose(want, pose)) setPose(want)
        return
      }
    } else if (downFor !== null) {
      const b = downBeat(downFor, walk)
      if (b.phase === 'rise') settled = 1 - b.k
      else if (b.phase === 'walk') { along(way, 1 - b.k, AT, DIR); DIR.negate(); moving = true }
      else { climb = 1 - b.k; moving = true }
    } else {
      // (up since before (the page opened with the shop shut): there already)
      const b = upBeat(upFor ?? 1e9, walk)
      if (b.phase === 'climb') { climb = b.k; moving = true }
      else if (b.phase === 'walk') { along(way, b.k, AT, DIR); moving = true }
      else settled = b.phase === 'settle' ? b.k : 1
    }
    // (their futon laid as they come to it to lie down, not as they come up the stair)
    BEDS_LAID[k] = asleepNow && !moving
    // (what they're doing with their time up here, awake and settled on their cushion (items 612, 613): watching the television, at their
    // handheld game, or at the table with their tea; and whether they'd have the set on)
    const pastime = pastimeOf(m.id, minutesNow())
    const sat = !moving && !asleepNow && settled > 0.5
    const doing = upstairsDoing(pastime, DORM_TV.on)
    TV_WISH[k] = sat && pastime === 'tv'
    if (import.meta.env.DEV) DORM_SEEN[k] = { id: m.id, upFor, downFor, climb, moving, settled, y: +o.position.y.toFixed(3), z: +o.position.z.toFixed(3), pastime, doing: sat ? doing : null, yaw: +o.rotation.y.toFixed(2) }
    if (climb >= 0) {
      // (on the stair: from its foot, out of sight down the well, up to its head, rising a step at a time)
      AT.copy(marks.foot).lerp(marks.top, Math.max(0, Math.min(1, climb)))
      AT.y = marks.foot.y + (marks.top.y - marks.foot.y) * stepped(climb)
      DIR.copy(marks.top).sub(marks.foot)
      if (downFor !== null) DIR.negate()
    }
    if (moving) {
      o.position.copy(AT)
      o.rotation.set(0, Math.atan2(DIR.x, DIR.z), 0)
      yaw.current = null
    } else if (asleepNow) {
      yaw.current = null
      // (lying down: from standing by the futon's foot onto their back, the head on the pillow, the quilt over them up to the shoulders)
      // (the night she's not alone (item 637): over on her half of it, a little turned to him: OwnerBeside)
      const e = THREE.MathUtils.smoothstep(settled, 0, 1), len = 0.95 * FIG_SCALE / 0.823
      const two = TWO.k * (NIGHT_WITH.id === m.id ? 1 : 0)
      o.position.set(spot.x - TWO.sd * TWO.side * two, spot.y + 0.08 * e, spot.z + len * e)
      o.rotation.set(-Math.PI / 2 * e, e > 0.5 ? TWO.sd * TWO_ROLL * two : Math.PI, 0)
      // (the quilt, gathered at their feet, drawn up over them as they settle; lifted a moment and settling again over the two of them as
      // the owner comes in under it, the night he's here (item 637))
      if (cover.current) {
        cover.current.visible = e > 0.55
        quiltAt(cover.current, spot, THREE.MathUtils.smoothstep(e, 0.55, 1))
        // (over the two of them it's let out wider and fuller (the owner's broad: at its own size his shoulder and arm came out at its side,
        // as item 631's did through his own), lifted a moment as he comes in under it)
        if (NIGHT_WITH.id === m.id && TWO.k > 0) {
          // (let out only toward his side, as far as there's room (the next futon, the wall, the stair's well): its other edge where it was)
          cover.current.position.x += TWO.sd * (TWO.extra - TWO.extraHer) / 2 * TWO.k
          cover.current.scale.x *= 1 + (TWO.extra + TWO.extraHer) / QUILT_W * TWO.k
          cover.current.scale.y *= 1 + 0.35 * Math.sin(Math.PI * TWO.k)
          cover.current.scale.z *= 1 + (TWO_QUILT_UP - 1) * TWO.k
        }
      }
    } else {
      // (sat on their cushion, turned to the table; settling onto it a moment) (items 612, 613: round to the television while they watch it,
      // easing round as they turn to it and back)
      o.position.copy(spot)
      o.position.y -= 0.03 * settled
      const toTable = Math.atan2(marks.table.x - spot.x, marks.table.z - spot.z)
      const aim = doing === 'watch' ? Math.atan2(marks.tv.x - spot.x, marks.tv.z - spot.z) : toTable
      yaw.current = yaw.current === null ? toTable : yaw.current + wrapPi(aim - yaw.current) * Math.min(1, dt * 3)
      o.rotation.set(0, yaw.current, 0)
    }
    // (watching, a laugh at what's on now and then (each at their own moments); at their game, its handheld out)
    const want = { moving, seated: sat, asleep: !moving && asleepNow && settled > 0.5, playing: sat && doing === 'handheld',
      laugh: sat && doing === 'watch' && (performance.now() / 1000 + k * 3.7) % 9 < 1.3,
      // (item 1245) said by the hint over the shop's own second cook: across the room between the futon and the cushion, on the stair, settled
      doing: (move.current ? (move.current.was ? 'woke' : 'bed') : moving ? (downFor !== null ? 'down' : 'up') : sat ? doing : null) as DormDoing | null }
    if (!samePose(want, pose)) setPose(want)
  })
  return (
    <>
      <group ref={g} visible={false}>
        <group scale={FIG_SCALE}>
          {/* (off duty up here: nothing of the shop's in their hands, item 797) */}
          <StaffFigure id={m.id} role={m.role} look={m.look} moving={pose.moving} seated={pose.seated} face={pose.asleep ? 'blink' : pose.laugh ? 'happy' : undefined}
            playing={pose.playing} offDuty asleep={pose.asleep} upstairs={pose.doing} />
        </group>
      </group>
      {quilt && <group ref={cover} visible={false}><mesh geometry={QUILT_GEO} material={quilt} raycast={() => {}} /></group>}
    </>
  )
})

/**
 * (item 637, the owner's 「只要住宿是女生，好感度達到一定程度，在睡覺時間上樓有機率會恩愛」) the owner up here for the night with her (bar's
 * NIGHT_WITH, as App settled it as the shop shut; Boss walked him out by the staff's door and up): lying on the other half of her futon, both
 * a little turned to each other, under the one quilt; as he comes in under it, it lifts and settles over the two of them; a small heart
 * rising over them now and then; the room's light a shade warmer, lower. Nothing more is shown. Gone again as he goes down (she wakes at
 * eleven, or he's wanted downstairs).
 */
const TWO_ROLL = 0.12
/** the quilt over the two of them: let out toward his side by as much as there's room for (at most TWO_EXTRA: his broad shoulders under
 * it; at its own width his shoulder and arm came out at its side, as item 631's did through his own), drawn up a little less far (to their
 * chests: their heads and shoulders on the pillows, seen from the room's front over its top edge) */
const TWO_EXTRA = 0.36, TWO_QUILT_UP = 0.93
/** and on her side, as she's moved over toward its edge: as far again, if there's room (her hand came out at its edge) */
const TWO_EXTRA_HER = 0.12
/** how far each is from the futon's middle: apart as the quilt's let out, closer where it can't be */
const TWO_SIDE = [0.14, 0.19] as const
/** how far over to her half she is (0..1, eased as he comes and goes); the side he's on (+1 her right, the room's +x), how far each lies
 * from the futon's middle, how much the quilt's let out his way: the residents read it */
const TWO = { k: 0, sd: 1, side: 0.19, extra: TWO_EXTRA, extraHer: TWO_EXTRA_HER }
const HEART_GEO = (() => {
  // (a heart's outline, two lobes and a point, a few steps a curve: flat, its triangles by earcut, not fanned from its middle)
  const s = new THREE.Shape()
  s.moveTo(0, -0.05)
  s.bezierCurveTo(-0.012, -0.034, -0.05, -0.01, -0.05, 0.014)
  s.bezierCurveTo(-0.05, 0.04, -0.022, 0.052, 0, 0.03)
  s.bezierCurveTo(0.022, 0.052, 0.05, 0.04, 0.05, 0.014)
  s.bezierCurveTo(0.05, -0.01, 0.012, -0.034, 0, -0.05)
  return new THREE.ShapeGeometry(s, 4)
})()
const HEART_MATS = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: '#ff7a96', transparent: true, opacity: 0, depthWrite: false }))
const HEART_EVERY = 2.6, HEART_RISE = 1.9
/** the room's own warmth (its toon materials' glow) and the lamp's shade, by day and on the night he's up here (item 637) */
const ROOM_GLOW = new THREE.Color('#2a1f14'), ROOM_GLOW_TWO = new THREE.Color('#42261f')
const SHADE = new THREE.Color('#ffe6b8'), SHADE_TWO = new THREE.Color('#ffc9a0')
const OwnerBeside = memo(function OwnerBeside({ living, marks, mats, wallX }: { living: readonly Living[]; marks: Marks; mats: THREE.Material[]; wallX: number }) {
  const g = useRef<THREE.Group>(null), hearts = useRef<THREE.Group>(null)
  const st = useRef({ k: 0, shown: false, warm: -1 })
  useFrame(({ camera }, dt) => {
    const o = g.current, hs = hearts.current
    if (!o || !hs) return
    const k = NIGHT_WITH.up && NIGHT_WITH.id ? living.findIndex((m) => m.id === NIGHT_WITH.id) : -1
    const on = k >= 0 && dormDoing(getClock().minute) === 'sleep' && BEDS_LAID[k]
    const s = st.current
    s.k = Math.max(0, Math.min(1, s.k + (on ? 1 : -1) * dt / 0.9))
    TWO.k = THREE.MathUtils.smoothstep(s.k, 0, 1)
    const shown = s.k > 0.02 && k >= 0
    if (o.visible !== shown) o.visible = shown
    if (hs.visible !== (shown && s.k > 0.98)) hs.visible = shown && s.k > 0.98
    // (the room a shade warmer while he's here: its materials' glow and the lamp's shade (colours only: no light comes or goes))
    if (Math.abs(TWO.k - s.warm) > 0.01) {
      s.warm = TWO.k
      for (const mt of mats) {
        const t = mt as THREE.MeshToonMaterial & THREE.MeshBasicMaterial
        if (mt.name === 'DormLampShade') t.color.copy(SHADE).lerp(SHADE_TWO, TWO.k)
        else if ((t as THREE.MeshToonMaterial).emissive) (t as THREE.MeshToonMaterial).emissive.copy(ROOM_GLOW).lerp(ROOM_GLOW_TWO, TWO.k)
      }
    }
    if (!shown || k < 0) return
    // (which side of her he's on, and how much the quilt can be let out that way: the room either side of her futon, short of the wall
    // (the closet's shell), the stair's well, and the next futon if it's laid)
    const spot = marks.beds[k]
    Object.assign(TWO, bedFit(spot.x, QUILT_W / 2, wallX, STAIR.x - STAIR.w / 2, marks.beds.filter((_, j) => j !== k).map((b, j) => ({ x: b.x, laid: BEDS_LAID[j >= k ? j + 1 : j] })),
      { most: TWO_EXTRA, her: TWO_EXTRA_HER, side: TWO_SIDE }))
    // (on her futon's other half, lying as she does, turned a little to her; as he comes in under the quilt, a little low, rising to it)
    const len = 0.95 * BOSS_FIG / 0.823
    o.position.set(spot.x + TWO.sd * TWO.side, spot.y + 0.04 - 0.04 * (1 - TWO.k), spot.z + len)
    o.rotation.set(-Math.PI / 2, -TWO.sd * TWO_ROLL, 0)
    // (a small heart now and then, rising from between them, swelling a little, fading as it goes; turned to the eye)
    const t = performance.now() / 1000
    hs.children.forEach((h, i) => {
      const u = ((t + i * (HEART_EVERY / 3)) % HEART_EVERY) / HEART_RISE
      const m = HEART_MATS[i]
      if (u > 1) { m.opacity = 0; return }
      h.position.set(spot.x + TWO.sd * (TWO.extra - TWO.extraHer) / 4 + Math.sin(t * 1.3 + i * 2.1) * 0.05, spot.y + 0.32 + u * 0.42, spot.z + len * 0.55)
      h.quaternion.copy(camera.quaternion)
      h.scale.setScalar(0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.6)))
      m.opacity = 0.85 * Math.sin(Math.PI * u)
    })
  })
  return (
    <>
      <group ref={g} name="owner-upstairs" visible={false}>
        <group scale={BOSS_FIG}><BossModel face="blink" /></group>
      </group>
      <group ref={hearts} visible={false}>
        {HEART_MATS.map((m, i) => <mesh key={i} geometry={HEART_GEO} material={m} raycast={() => {}} renderOrder={4} />)}
      </group>
    </>
  )
})
/** the owner's figure up here: the residents' (FIG_SCALE), as much again as he's drawn beside a server (GuestBar3D's OWNER_IN_STAFF) */
const BOSS_FIG = FIG_SCALE * 1.021

/** the bathroom's door slid the other way from wherever it is along its track (item 427), heard as it goes */
function bathToggle() {
  // (from where it is along its track now, if it was still sliding)
  BATH_STATE.from = BATH_STATE.cur
  BATH_STATE.open = !BATH_STATE.open
  BATH_STATE.t0 = performance.now() / 1000
  slideDoorSound(BATH_STATE.open, 0.6, BATH.s)
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __bathDoor: bathToggle })
export function DormRoom({ crew = [], open = false, fallback, working }: { crew?: readonly Living[]; open?: boolean; fallback?: Living
  /** the ids of those on today's shift (the rest of those living in are off: up here all day); none given, all of them are */
  working?: readonly string[] }) {
  const gltf = useGLTF(DORM_URL) as unknown as { scene: THREE.Group }
  const binGltf = useGLTF(BIN_URL) as unknown as { scene: THREE.Group }
  const { root, look, marks, pieces, quilts, leftCut, leftX, bathDoor, bathX, bathCut, bathCutX, bathWin, mats, tv, binAt } = useMemo(() => {
    const r = (gltf.scene.getObjectByName('DormRoot') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    // (the wastebasket (item 1163): its own model stood on the room's mark, one of the room's things from here on: its toon with the room's
    // glow, its line, merged with the rest)
    const binAt = r.getObjectByName('DormBinSpot')?.position.clone() ?? BIN_SPOT.clone()
    const bin = binGltf.scene.clone(true)
    bin.position.copy(binAt)
    r.add(bin)
    const made = new Map<THREE.Material, THREE.Material>()
    // (the television's screen (items 612, 613): its own small canvas, what's on drawn into it (dormTvShows); unlit, as the drink fridges'
    // thermostats' displays are (the one shader for both, made with theirs as the shop loads: none made going up the stair))
    const tvCanvas = document.createElement('canvas')
    tvCanvas.width = TV_W; tvCanvas.height = TV_H
    const tvTex = new THREE.CanvasTexture(tvCanvas)
    tvTex.colorSpace = THREE.SRGBColorSpace
    let screen: THREE.Mesh | null = null
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) {
        // (the lamp's shade a warm glow of its own (unlit); the model's painted night in the window not drawn (the view's its own pane now,
        // item 452); the rest the room's toon, a little of the lamp's warmth on it (it's off the shop's lamps and its shadows: by night it
        // went near black))
        t = src.name === 'DormLampShade' ? new THREE.MeshBasicMaterial({ color: '#ffe6b8' })
          : src.name === 'DormNightView' ? new THREE.MeshBasicMaterial({ visible: false })
            : src.name === 'DormScreen' ? new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })
              : src.name === 'TrashCanMesh' ? new THREE.MeshToonMaterial({ map: src.map ?? null, emissive: new THREE.Color('#2a1f14'), emissiveIntensity: 1, ...BIN_WIRE })
                : new THREE.MeshToonMaterial({ color: src.color.clone(), map: src.map ?? null, emissive: new THREE.Color('#2a1f14'), emissiveIntensity: 1 })
        t.name = src.name
        made.set(src, t)
      }
      m.material = t
      if (src.name === 'DormScreen') {
        // (the picture across the screen's face: its own copy of the box (the loader's kept as it came), laid out by its x and y)
        m.geometry = m.geometry.clone()
        planar(m.geometry)
        screen = m
      }
      m.castShadow = src.name !== 'DormLampShade' && src.name !== 'DormNightView' && src.name !== 'TrashCanMesh'
      m.receiveShadow = src.name !== 'DormScreen'
    })
    // (the room's line, in its own metres: the dining room's 0.0016 a metre; none round the glow, the night, the screen)
    // (nor round the bathroom's water, its mirror, its frosted panes (items 427, 456), nor the wastebasket's mesh (item 1163: its rims are))
    inkModel(r, (m) => /DormLampShade|DormNightView|DormScreen|DormBathWater|DormMirror|DormFrosted|DormBathWindow|TrashCanMesh/.test((m.material as THREE.Material).name), { width: 0.0016, weld: true })
    // (the left wall, its trims and the closet's shell, a piece of their own (blender/dorm.py's DormLeftCut), not merged: the view turned round
    // to that side (item 426), they're taken away as a doll's house's near wall is, the closet's floor, shelf and what's in it left; the
    // wall's inner face's x (the piece's furthest in less its trims' 2.2 cm))
    const leftCut = r.getObjectByName('DormLeftCut') ?? new THREE.Group()
    const leftX = new THREE.Box3().setFromObject(leftCut).max.x - 0.022
    // (and the bathroom's door, which slides (item 427); and the bathroom's right wall, its cap and what hangs on it, and the wall between
    // its toilet and its bath with all on that (its DormBathCut, item 447), taken away as the left wall is while the view's turned round
    // past it: the bathroom looked into from that side as one, not a blank wall as tall as the room; the right wall's inner face's x (the
    // piece's furthest out less the wall's 10 cm and its cap's 4 mm over))
    const bathDoor = r.getObjectByName('DormBathDoor') ?? null
    const bathCut = r.getObjectByName('DormBathCut') ?? new THREE.Group()
    const bathCutX = new THREE.Box3().setFromObject(bathCut).max.x - 0.104
    mergeByMaterial(r, (o) => PIECES.test(o.name) || o === leftCut || o === bathDoor || o === bathCut)
    // (the screen, alone in its material, left as it was by the merge: where it is, how big)
    const tvBox = screen ? new THREE.Box3().setFromObject(screen) : null
    const at = (n: string, d: THREE.Vector3) => r.getObjectByName(n)?.position.clone() ?? d
    const mk: Marks = {
      seats: [0, 1, 2].map((k) => at(`DormSeat${k}`, new THREE.Vector3(-0.9 + k * 0.6, 0.125, 0))),
      beds: [0, 1].map((k) => at(`DormBed${k}`, new THREE.Vector3(-1.1 + k * 1.1, 0.125, -0.55))),
      top: at('DormStairTop', new THREE.Vector3(1.35, 0.055, -0.35)),
      foot: at('DormStairFoot', new THREE.Vector3(1.35, -1.145, 1.22)),
      table: new THREE.Vector3(-0.45, 0.055, 0),
      tv: tvBox ? tvBox.getCenter(new THREE.Vector3()) : new THREE.Vector3(0.47, 0.7, -1.13),
    }
    const ps: Record<string, THREE.Object3D | undefined> = {}
    for (const n of ['DormTable', 'DormTableAway', 'DormBedding0', 'DormBedding1']) ps[n] = r.getObjectByName(n)
    const byName = (n: string) => [...made.values()].find((x) => x.name === n) ?? null
    const lk = r.getObjectByName('DormLook')
    // (the glow round the set (its colour and how strong set each frame), let go with the room's own materials)
    const halo = new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false })
    return { root: r, look: lk ? lk.position.clone() : new THREE.Vector3(0.15, 0.6, 0.1), marks: mk, pieces: ps, quilts: [byName('DormFutonBlue'), byName('DormFutonPink')],
      leftCut, leftX, bathDoor, bathX: bathDoor?.position.x ?? 0, bathCut, bathCutX, bathWin: byName('DormBathWindow') as THREE.MeshToonMaterial | null,
      mats: [...made.values(), halo],
      tv: { g: tvCanvas.getContext('2d')!, tex: tvTex, box: tvBox, halo, last: -1, dark: false }, binAt }
  }, [gltf, binGltf])
  // (what's on the television heard low across the room while it's on (items 612, 613), let go as the room's gone down from)
  const hum = useMemo(() => tvMurmur(), [])
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { __tvHum: { hum, tv } })
    return () => hum.stop()
  }, [hum, tv])
  const haloMesh = useRef<THREE.Mesh>(null)
  // (those living in: the cooks hired (the shop's own second cook when none is), two at most, the futons' and the cushions' number)
  // (the same list while it's the same people: a new array each time the scene's drawn)
  const key = crew.map((m) => `${m.id}:${m.role}`).join(',')
  const living = useMemo(() => {
    const r = crew.filter((m) => commuteOf(m.role, m.id) === 'dorm')
    return (r.length ? r : fallback ? [fallback] : []).slice(0, 2)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fallback])
  // (off today: not on today's shift; the shop's own second cook, when none's hired, works every day it's open)
  const offToday = (id: string) => !!working && !working.includes(id) && id !== fallback?.id
  // (the shop shut with one of them still not up the stair (cut short on their way out, or the shop shut by hand): up it now, from its foot)
  const wasOpen = useRef(open)
  const alley = useRef<THREE.Mesh>(null)
  // (item 457: the room on a layer of its own, and only that (scene/floors): drawn, cast into shadows and pointed at only while the camera's up
  // here; what comes into it later (its residents' figures) put there too, a few times a second)
  const outer = useRef<THREE.Group>(null)
  const layered = useRef(0)
  useLayoutEffect(() => { if (outer.current) toDorm(outer.current) })
  // (gone down from, the room let go of the GPU (item 457: the shop alone loaded downstairs): every geometry in it (the model's, kept by the
  // loader, sent up again as it's next gone up to; its ink lines' and its merges', made again) and its own materials and their pictures; not
  // the ink's one material, nor anything the shop shares)
  useEffect(() => () => {
    root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry?.dispose() })
    for (const mat of mats) {
      for (const v of Object.values(mat)) if ((v as THREE.Texture | null)?.isTexture) (v as THREE.Texture).dispose()
      mat.dispose()
    }
  }, [root, mats])
  useEffect(() => {
    if (wasOpen.current && !open) for (const m of living) if (DORM_LIFE.downAt.has(m.id) && !DORM_LIFE.upAt.has(m.id)) { DORM_LIFE.upAt.set(m.id, performance.now()); DORM_LIFE.downAt.delete(m.id) }
    wasOpen.current = open
  }, [open, living])
  // (asleep: the table folded away, each sleeper's futon laid; else the table out, the futons in the closet)
  useFrame(({ camera }, dt) => {
    if (++layered.current % 20 === 0 && outer.current) toDorm(outer.current)
    // (the left wall and the closet's shell away while the camera's out past it (item 426), back as it comes round)
    CAM_IN.copy(camera.position)
    root.worldToLocal(CAM_IN)
    const out = CAM_IN.x < leftX - 0.05
    if (leftCut.visible === out) leftCut.visible = !out
    // (and the bathroom's right wall while it's out past that (item 427))
    const outR = CAM_IN.x > bathCutX + 0.05
    if (bathCut.visible === outR) bathCut.visible = !outR
    // (the bathroom's door sliding (item 427): a little pull the other way first, along into the wall's pocket, a few millimetres past and
    // back as it stops)
    if (bathDoor && BATH_STATE.t0 >= 0) {
      const p = Math.min(1, (performance.now() / 1000 - BATH_STATE.t0) / BATH.s)
      BATH_STATE.cur = doorAlong(p, BATH_STATE.from, BATH_STATE.open ? BATH.slide : 0)
      bathDoor.position.x = bathX - BATH_STATE.cur
      if (p >= 1) BATH_STATE.t0 = -1
    }
    // (the window's view: the camera in its pane's frame, for the depth through it; its picture to the part of the day)
    if (alley.current && ALLEY) {
      alley.current.worldToLocal(ALLEY_CAM.copy(camera.position))
      ALLEY.mat.uniforms.uCam.value.copy(ALLEY_CAM)
      // (item 623: the rain out there by the day's weather, eased on and off; its streaks on their own time)
      const c = getClock(), u = ALLEY.mat.uniforms
      u.uRain.value += (rainAt(weatherOf(businessDay(c.day, c.minute)), c.minute) - u.uRain.value) * Math.min(1, dt * 1.5)
      u.uRainT.value += Math.min(dt, 0.1)
    }
    alleyTo()
    windowTo(bathWin)
    let anyone = false
    living.forEach((m, k) => {
      // (laid while they lie in it, and while they're getting up out of it (item 474): the futon's put away, and the table brought out, once
      // they're up, not the moment the clock turns with them still under the quilt)
      const laid = BEDS_LAID[k] && upNow(m.id, open, CLIMB_S + 12, offToday(m.id)).here
      const bed = pieces[`DormBedding${k}`]
      if (bed) bed.visible = laid
      anyone ||= laid
    })
    for (const k of [living.length, 2]) { const bed = pieces[`DormBedding${k}`]; if (bed && k >= living.length) bed.visible = false }
    if (pieces.DormTable) pieces.DormTable.visible = !anyone
    if (pieces.DormTableAway) pieces.DormTableAway.visible = anyone
    // (the television (items 612, 613): on while one of them wants to watch it, unless the player's switch holds; what's on drawn a dozen
    // times a second (every frame as it comes on, goes off, or is static; off, once), its glow about it, what's on heard low)
    const wish = TV_WISH.some((w, k) => w && k < living.length)
    const set = tvNow(DORM_TV.hold, wish)
    DORM_TV.hold = set.hold
    DORM_TV.wish = wish
    tvSet(set.on)
    const t = performance.now() / 1000, busy = tvBusy(DORM_TV, t)
    if (DORM_TV.on ? busy || t - tv.last >= 1 / 12 : busy || !tv.dark) {
      drawTv(tv.g, DORM_TV, t)
      tv.tex.needsUpdate = true
      tv.last = t
      tv.dark = !DORM_TV.on && !busy
    }
    // (what it's sounding checked against what it should every frame, not remembered as asked once: a context not running yet, or the sound
    // let go by a remount's cleanup (React's second mount in development), made good the next frame)
    const want = DORM_TV.on ? DORM_TV.ch : null
    if (want !== hum.channel) hum.tune(want)
    // (the glow: the picture's colour (white a moment in the static), wavering a little as what's on does; eased up and away)
    const lit = DORM_TV.on && t - DORM_TV.onAt > 0.1
    const sky = SKY_GLOW[document.documentElement.dataset.sky ?? 'day'] ?? 1
    const aim = lit ? (t - DORM_TV.chAt < 0.32 ? 0.5 : 0.34 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 3.1)) * sky : 0
    tv.halo.opacity += (aim - tv.halo.opacity) * Math.min(1, dt * 8)
    TV_GLOW.set(TV_SHOWS[DORM_TV.ch].glow)
    if (t - DORM_TV.chAt < 0.32) TV_GLOW.lerp(TV_WHITE, 0.7)
    tv.halo.color.lerp(TV_GLOW, Math.min(1, dt * 6))
    if (haloMesh.current) haloMesh.current.visible = tv.halo.opacity > 0.004
  })
  // (the room's things the pointer can do something with, made once: each keeps whether it's showing its tag just now (item 540))
  const things = useMemo(() => ({
    stair: roomThing(() => ({ title: '樓梯', hint: '點一下下樓，回到店裡' }), () => { setTip(null); askView('down') }),
    // (the television (items 612, 613): a left click on or off, a right click the next channel; its tag what's on)
    tv: roomThing(TV_TIP, () => { tvToggle(); setTip(TV_TIP()) }, () => { tvNext(); setTip(TV_TIP()) }),
    bath: roomThing(() => BATH_TIP(BATH_STATE.open), () => { bathToggle(); setTip(BATH_TIP(BATH_STATE.open)) }),
    // (the closet and the chest: the owner's clothes opened, never shut by a second click (item 556: App's jgs-outfit, 'open'))
    wardrobe: WARDROBE.map((w) => roomThing(() => wardrobeTip(w), () => { setTip(null); window.dispatchEvent(new CustomEvent('jgs-outfit', { detail: 'open' })) })),
  }), [])
  const tvMid = marks.tv, tvSize = useMemo(() => tv.box?.getSize(new THREE.Vector3()) ?? new THREE.Vector3(), [tv])
  return (
    <group ref={outer} position={DORM_AT} scale={DORM_SCALE}>
      <primitive object={root} />
      {living.map((m, k) => <Resident key={m.id} m={m} k={k} marks={marks} open={open} quilt={quilts[k % 2]} off={offToday(m.id)} />)}
      {/* (the night the owner's up here with one of them (item 637)) */}
      <OwnerBeside living={living} marks={marks} mats={mats} wallX={leftX} />
      {/* (what the view 二樓 looks at: over the table; its +z the room's open front, which the view faces) */}
      <group name="look-dorm" position={look} />
      {/* (item 763, the owner's four 和風 pictures: a rug on the tatami before the television, cream with blossoms and flowing water, clear of
          the cushions and the table and 10 cm short of the set's stand (a futon laid at night lies over a part of it); and a bath mat before
          the bathroom's door on the landing, 青海波 in turquoise with sprays of blossom, 2 cm off the door; each half a millimetre over the floor
          (0.055), thin as they are, walked over) */}
      <group position={[0.55, 0.0555, -0.65]}><PatternMat art="sakuraStream" w={0.6} d={0.4} t={0.004} edge={0.022} rim="#b9a37f" stitch="rgba(255,248,232,0.8)" /></group>
      <group position={[1.36, 0.0555, -1.19]}><PatternMat art="tealWaves" w={0.52} d={0.34} t={0.006} edge={0.02} rim="#2f7f84" stitch="rgba(240,250,250,0.85)" /></group>
      {/* (the window's view, in depth (item 452)) */}
      {ALLEY && <mesh ref={alley} position={[ALLEY_AT.x, ALLEY_AT.y, ALLEY_AT.z]} material={ALLEY.mat} raycast={() => {}}>
        <planeGeometry args={[ALLEY_AT.w, ALLEY_AT.h]} />
      </mesh>}
      {/* (the stair's well: pointed at, it says where it goes; clicked, down to the shop) */}
      <mesh position={[STAIR.x, 0.08, STAIR.z]} visible={false} {...things.stair}>
        <boxGeometry args={[STAIR.w, 0.16, STAIR.d]} />
      </mesh>
      {/* (the television (items 612, 613): pointed at, what's on; a left click on or off, a right click the next channel; the glow round it
          while it's on, added over its frame and the wall about it) */}
      {tv.box && (
        <>
          <mesh position={[tvMid.x, tvMid.y, tv.box.max.z - 0.025]} visible={false} {...things.tv}>
            <boxGeometry args={[tvSize.x + 0.06, tvSize.y + 0.06, 0.07]} />
          </mesh>
          <mesh ref={haloMesh} position={[tvMid.x, tvMid.y, tv.box.max.z + 0.006]} material={tv.halo} visible={false} raycast={() => {}} renderOrder={3}>
            <planeGeometry args={[tvSize.x * HALO_W, tvSize.y * HALO_H]} />
          </mesh>
        </>
      )}
      {/* (the wastebasket (item 1163): pointed at, named; its shape for the pointer, a little over the model's 26.8 cm) */}
      <mesh position={[binAt.x, binAt.y + 0.134, binAt.z]} visible={false} {...BIN_TIP}>
        <cylinderGeometry args={[0.136, 0.096, 0.27, 12]} />
      </mesh>
      {/* (the bathroom's door (item 427): pointed at, what's behind it; clicked, slid open or shut) */}
      <mesh position={[BATH.x, BATH.y, BATH.z + 0.06]} visible={false} {...things.bath}>
        <boxGeometry args={[BATH.w, BATH.h, 0.04]} />
      </mesh>
      {/* (the bath's half-noren of ゆ over the way in (item 447): its rod on two brackets off the wall, the cloth from it; a click goes
          through it to the door behind) */}
      <mesh position={[YU.x, YU.top, YU.z]} rotation-z={Math.PI / 2} material={YU_ROD} raycast={() => {}}>
        <cylinderGeometry args={[0.008, 0.008, YU.w + 0.06, 10]} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[YU.x + k * (YU.w / 2 + 0.02), YU.top, YU.z - 0.014]} material={YU_BRACKET} raycast={() => {}}>
          <boxGeometry args={[0.012, 0.012, 0.03]} />
        </mesh>
      ))}
      <mesh position={[YU.x, YU.top - 0.008 - YU.l / 2, YU.z]} material={YU_MAT} raycast={() => {}}>
        <planeGeometry args={[YU.w, YU.l]} />
      </mesh>
      {/* (the closet's doors and the chest: pointed at, named; clicked, the owner's clothes to choose (App's panel, as a click on him opens)) */}
      {WARDROBE.map((w, i) => (
        <mesh key={w.en} position={w.at as unknown as THREE.Vector3Tuple} visible={false} {...things.wardrobe[i]}>
          <boxGeometry args={w.size as unknown as THREE.Vector3Tuple} />
        </mesh>
      ))}
    </group>
  )
}
