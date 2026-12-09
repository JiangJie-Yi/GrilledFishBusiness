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
import { COMPANION, SHOP, PREP_CREW, SPEAKERS } from '@/game/world/shopState'
import { BATH_BEAT, OWNER_BATH, afterBath, afterLength, bathBeat, bathDoor as doorBeat, bathOf, behindDoor, changePuff, inYukata, newBathNow, offBath,
  type AfterNow, type BathNow, type BathWay } from '@/game/staff/dormBath'
import { GAME_SPEED } from '@/scene/kit/speed'
import { Steam } from '@/scene/effects/Steam'
import { toDorm } from '@/scene/props/floors'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { setTip } from '@/scene/interact/hoverTip'
import { heard } from '@/scene/interact/sfx'
import { SIGN_FONT, signTexture } from '@/scene/props/signFont'
import { StaffFigure, YUKATA_URLS } from '@/scene/people/StaffFigure'
import { isFigureHit } from '@/scene/people/FigureHit'
import { getClock, minutesNow } from '@/ui/kit/clockStore'
import { BATH_NIGHT, BOSS_BATH, DORM_LIFE, GRILL_OFFSET, NIGHT_WITH, UP_WITH, nameOver } from '@/shops/grill/bar'
import { BossModel, setBossYukata } from '@/shops/grill/staff/Boss'
import { knockSound, plipSound, slideDoorSound, tvChannelSound, tvMurmur, tvSwitchSound, washSplash } from '@/shops/grill/sounds/restroomSound'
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
const BATH_TIP = (open: boolean) => (BATH_BUSY.who ? { title: '衛浴', hint: `使用中：${BATH_BUSY.who}在洗澡｜點一下敲敲門` }
  : { title: '衛浴', hint: `住在樓上的員工用的浴室與廁所｜${open ? '點一下關上拉門' : '點一下拉開拉門'}` })
/** (item 1244) who's in the bathroom just now, its door shut on them (none: ''): its door knocked on, not slid open */
const BATH_BUSY = { who: '' }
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
  // (item 1244: to the futons by the tatami's strip by the stair's well, off it short of the bin in the room's front corner and across to
  // the futons' feet: along to 1.1 and across there, they went through the bin (x 0.566 to 0.834, z 1.016 to 1.284), every night)
  if (bed) return [m.top, ...toFutons(m.top), ...(to.x < ONTO.x - 0.25 ? [new THREE.Vector3(to.x, m.top.y, FEET_Z)] : []), to]
  // (the cushion on the table's left from the front, the one behind it from behind, the one on its right from its right)
  if (to.x < m.table.x - 0.3) return [m.top, out, new THREE.Vector3(0.6, m.top.y, 0.72), new THREE.Vector3(to.x - 0.03, m.top.y, 0.72), to]
  if (to.z < m.table.z - 0.3) return [m.top, out, new THREE.Vector3(0.1, m.top.y, -0.72), to]
  return [m.top, out, new THREE.Vector3(0.6, m.top.y, to.z), to]
}
/** (item 1244) the way to the futons from the stair's head (or the bathroom's door): onto the tatami's strip between the cushions and the
 * stair's well (its middle, their hands 31 cm out either side), down it as far as short of the bin in the front corner (turning, their
 * hands come round 31 cm toward it), and across in front of the cushions onto the futons' feet, 34 cm clear of the bin's round side;
 * along the futons' feet (past where those lying in them have their feet) to the one they're going to. Its points on the floor */
const STRIP_X = 0.72, OFF_Z = 0.5, ONTO = { x: 0.2, z: 0.95 }, FEET_Z = 1.08
const toFutons = (top: THREE.Vector3) => [new THREE.Vector3(STRIP_X, top.y, top.z), new THREE.Vector3(STRIP_X, top.y, OFF_Z),
  new THREE.Vector3(ONTO.x, top.y, ONTO.z)]
/** (item 1244) a futon laid out, from its pillow's end mark (blender/dorm.py: the mark at Z0 + 0.8, on the mattress's top): its quilt from
 * Z0 + 0.98 to Z0 + 2.58 along, 1.04 across, its top FLOOR + 0.16, 9 cm over the mark's; the mattress under it from Z0 + 0.55 to Z0 + 2.55,
 * 1.0 across (its pillow's end out from under the quilt) */
const QUILT_ON = { from: 0.18, to: 1.78, half: 0.52, top: 0.09 }, MATTRESS_ON = { from: -0.25, to: 1.75, half: 0.5 }
/** how far into a futon laid at `b` (x, z) is, its quilt and its mattress (outside them: less than 0, by so much) */
const intoQuilt = (b: THREE.Vector3, x: number, z: number) => Math.min(QUILT_ON.half - Math.abs(x - b.x), z - (b.z + QUILT_ON.from), b.z + QUILT_ON.to - z)
const intoMattress = (b: THREE.Vector3, x: number, z: number) => Math.min(MATTRESS_ON.half - Math.abs(x - b.x), z - (b.z + MATTRESS_ON.from), b.z + MATTRESS_ON.to - z)
/** (item 1244) how far over the floor one's feet are at (x, z) as they walk: on the quilt of a futon laid out there (across the foot of
 * another's to theirs, and up their own to its pillow's end; the owner onto hers to lie down by her), its top (its mattress's at its
 * pillow's end, out from under the quilt), stepped up onto it at its edge: up as their middle comes from
 * 16 to 6 cm off it (their leading foot over it then: stepped up as their middle reached it, the foot went into its side 5 cm), and kept up
 * while their middle's within 6 cm of it (over the 10 cm between two laid side by side); else the floor. `beds` the futons' marks, `but`
 * one's own (not laid as they come to it) */
function overFutons(beds: readonly THREE.Vector3[], floor: number, x: number, z: number, but = -1) {
  let up = 0
  for (let j = 0; j < beds.length; j++) {
    if (j === but || !BEDS_LAID[j]) continue
    const b = beds[j]
    up = Math.max(up, (b.y + QUILT_ON.top - floor) * THREE.MathUtils.smoothstep(intoQuilt(b, x, z), -0.16, -0.06),
      (b.y - floor) * THREE.MathUtils.smoothstep(intoMattress(b, x, z), -0.16, -0.06))
  }
  return up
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

// ---- (item 1244, the owner's 「老闆跟員工下班時候也會利用時間去洗澡」) the bath taken in turn after work (game/staff/dormBath's turns, bar's
// BATH_NIGHT and BOSS_BATH): up off one's cushion (or up the stair, the owner), across to the bathroom's door, slid open, in over its sill,
// slid shut; out of their clothes on the mat before the bath, a puff of its steam as they go in; up to the chin in the tub, its lid's boards
// stacked off it; out again in a puff onto the mat, into their yukata; out, the door slid shut behind them, its steam rolling out after them;
// across to their futon. Its door shut on them, a click on it knocks
/** the clock's minutes, smooth between its steps (it's moved on once a second, by the game's speed): the turns' beats are on them */
const SMOOTH = { at: -1, perf: 0 }
function smoothMinutes() {
  const m = minutesNow(), now = performance.now(), sp = GAME_SPEED.value
  if (m !== SMOOTH.at) { SMOOTH.at = m; SMOOTH.perf = now }
  return m + Math.min(sp, ((now - SMOOTH.perf) / 1000) * sp)
}
/** the water's top in the tub (blender/dorm.py's DormBathWater: its rim's top less 13 cm) and how far over it a bather's chin is */
const WATER_Y = 0.597, CHIN_OVER = 0.012
/** how far into the soak they're in the tub (its lid's off it first), and how far from its end they're out of it (before it's put back) */
const SOAK_IN = 0.03, SOAK_OUT = 0.02
/** where each of them has their chin, from their feet, in their own figure's measure (measured on the figures: a staff figure's, the owner's) */
const CREW_CHIN = 0.634, BOSS_CHIN = 0.637
/** the places of a turn (the room's frame, blender/dorm.py's bathroom): before its door on the landing (on its mat); just past the basin's
 * cabinet's front as they come in; just in on the changing room's boards, clear of the door's track; the mat before the bath's doorway;
 * and the tub's back part (its lid's back boards lifted onto its front one meanwhile), sat facing the room, their head 4 cm clear of its rim
 * behind and of the boards before them. In there side on (SIDE_ON): their hands 62 cm across at their sides, their fronts and backs 42 low
 * down, their heads 50 to 57 long at 60 cm up; the doorway's 72 (its left jamb at 1.0), the cabinet (19 deep, to 1.61) just in at its
 * right and the toilet's bowl 57 from it at its left: square on they'd be into one or the other, side on there are 1 to 5 cm either side */
const BATH_AT = { front: new THREE.Vector3(1.335, 0.055, -1.12), past: new THREE.Vector3(1.315, 0.175, -1.5), inside: new THREE.Vector3(1.315, 0.175, -1.78),
  mat: new THREE.Vector3(1.315, 0.187, -2.02), tub: new THREE.Vector3(0.78, 0, -2.87) }
/** the way sideways in through the doorway: from before it on the landing, past the cabinet's front, to just in */
const SIDLE = [BATH_AT.front, BATH_AT.past, BATH_AT.inside]
/** which way they face in the changing room, side on: the owner to the basin (+x), his face (27 cm out at 60 up) clear of the cabinet and
 * the knot of his cloth (30 behind) over the toilet's lid; those who live in to the toilet (-x), their faces (30 out) over its lid and the
 * backs of their heads (25) clear of the cabinet */
const SIDE_ON = Math.PI / 2
/** the way through the doorway (`k` 0..1): in, turned side on before it on the landing (turned there, their hands sweep the landing, not the
 * doorway's jambs), then short steps sideways over its sill and on in; out, the same way sideways back out onto the landing, turned there to
 * the door. Sideways, no walk: a shuffle, a little lift at each step */
function throughDoor(k: number, out: boolean, at: THREE.Vector3, dir: THREE.Vector3, side: number) {
  const s = out ? 1 - THREE.MathUtils.clamp(k / 0.85, 0, 1) : THREE.MathUtils.clamp((k - 0.15) / 0.85, 0, 1)
  along(SIDLE, s, at, dir)
  at.y = bathFloorY(at.z)
  BEAT.yaw = out ? turnFrom(side, Math.PI, (k - 0.85) / 0.15) : turnFrom(Math.PI, side, k / 0.15)
  BEAT.bob = (out ? k < 0.85 : k > 0.15) ? shuffle(s, 5) : 0
}
/** a shuffle's lift (the room's metres): `n` short steps over `s` 0..1 */
const shuffle = (s: number, n: number) => Math.abs(Math.sin(s * Math.PI * n)) * 0.012
/** the floor under one going in or out (the room's frame, by how far in they are): the landing, up over the sill to the changing room's
 * boards, onto the mat */
const bathFloorY = (z: number) => 0.055 + 0.12 * THREE.MathUtils.smoothstep(-z, 1.26, 1.38) + 0.012 * THREE.MathUtils.smoothstep(-z, 1.82, 1.88)
/** turned from one way to the other (eased, `k` 0..1, the shorter way round) */
const turnFrom = (a: number, b: number, k: number) => a + wrapPi(b - a) * THREE.MathUtils.smoothstep(k, 0, 1)
/** those in their turn this frame (the two living in by their place, the owner last): read by the room's frame (its door, its tub's lid,
 * the steam, what's heard); who they are, for the door's tag */
type Bather = { on: boolean; b: BathNow; was: string; who: string; at: THREE.Vector3 }
const BATHERS: Bather[] = [0, 1, 2].map(() => ({ on: false, b: newBathNow(), was: '', who: '', at: new THREE.Vector3() }))
/** where one is at a beat of their turn (the room's frame, `at`), which way they face, walking or not, drawn or not (gone into the steam
 * on the mat as they get into the tub, out of it as they come out), in the tub; `there` their way to the bathroom's door, `side` which way
 * they face side on in the changing room (SIDE_ON's either way), the stair's `foot` and `top` for the owner's climb (and his way `back`
 * from the door to it) */
const BEAT = { yaw: 0, moving: false, shown: true, soak: false, bob: 0 }
function bathPlace(b: BathNow, there: THREE.Vector3[], tubY: number, at: THREE.Vector3, dir: THREE.Vector3, side: number, stair?: { top: THREE.Vector3; foot: THREE.Vector3 }) {
  const k = b.k, A = BATH_AT
  BEAT.moving = false; BEAT.shown = true; BEAT.soak = false; BEAT.bob = 0
  switch (b.phase) {
    case 'rise': at.copy(there[0]); BEAT.yaw = NaN; break
    case 'climb': case 'down': {
      // (up the stair from its foot to its head a step at a time, or down it)
      const s = stair!, c = b.phase === 'climb' ? k : 1 - k
      at.copy(s.foot).lerp(s.top, c)
      at.y = s.foot.y + (s.top.y - s.foot.y) * stepped(c)
      dir.copy(s.top).sub(s.foot)
      if (b.phase === 'down') dir.negate()
      BEAT.yaw = Math.atan2(dir.x, dir.z); BEAT.moving = true
      break
    }
    case 'walk': along(there, k, at, dir); BEAT.yaw = Math.atan2(dir.x, dir.z); BEAT.moving = true; break
    case 'open': at.copy(A.front); BEAT.yaw = Math.PI; break
    case 'in': throughDoor(k, false, at, dir, side); break
    // (side on, sliding it shut beside them)
    case 'shut': at.copy(A.inside); BEAT.yaw = side; break
    case 'strip': {
      // (a shuffle along onto the mat, side on still; there into the steam)
      const s = THREE.MathUtils.smoothstep(k, 0.08, 0.3)
      at.copy(A.inside).lerp(A.mat, s); at.y = bathFloorY(at.z)
      BEAT.yaw = side; BEAT.bob = k > 0.08 && k < 0.3 ? shuffle(s, 2) : 0; BEAT.shown = k < 0.93
      break
    }
    // (in the tub once its lid's off it, out of it before it's put back: the while between in the steam on the mat)
    case 'soak': at.set(A.tub.x, tubY, A.tub.z); BEAT.yaw = 0; BEAT.soak = true; BEAT.shown = k >= SOAK_IN && k <= 1 - SOAK_OUT; break
    case 'dress': {
      // (out of the steam on the mat in their yukata; a shuffle back along to the door)
      const s = THREE.MathUtils.smoothstep(k, 0.6, 1)
      at.copy(A.mat).lerp(A.inside, s); at.y = bathFloorY(at.z)
      BEAT.yaw = side; BEAT.bob = k > 0.6 ? shuffle(s, 2) : 0; BEAT.shown = k > 0.05
      break
    }
    case 'reopen': at.copy(A.inside); BEAT.yaw = side; break
    case 'out': throughDoor(k, true, at, dir, side); break
    // (turned to it on the landing, sliding it shut; then round to go)
    case 'reshut': at.copy(A.front); BEAT.yaw = turnFrom(Math.PI, 0, (k - 0.6) / 0.4); break
    case 'back': {
      const s = stair!
      at.copy(A.front).lerp(s.top, k); dir.copy(s.top).sub(A.front); BEAT.yaw = Math.atan2(dir.x, dir.z); BEAT.moving = true
      break
    }
    default: at.copy(A.front); BEAT.yaw = 0; BEAT.shown = false
  }
}
/** (the owner's figure up here for his bath, walking: OwnerBeside leaves him to it till he's lain down by her (item 637)) */
const OWNER_UP = { walking: false }

/**
 * The quilt over one asleep (item 474, the owner's 「棉被被拉開的時候破圖了」: it was a rounded box with the futon's picture laid whole on each
 * of its faces, the white crosses drawn out into streaks down its sides and round its edges, popping in and out): a cover laid over the one
 * under it, high over the chest, a little lower over the legs, rising again over the feet, falling at its sides over the futon's edges and
 * tucked at the shoulders; the picture laid over it from above, as the cloth is, once across it, so nothing's drawn out. Its feet's end at
 * its origin, the rest toward -z (the shoulders), so it gathers toward the feet as it's pushed back (QUILT_L long, QUILT_W wide)
 */
const QUILT_W = 1.04, QUILT_L = 1.25
/**
 * (item 1373, after the owner's quilt, item 1357: 「棉被應該都是白邊，然後棉被是"魚"的花紋。」) its print the room's quilts' (blender/dorm.py's,
 * the picture repeating every QUILT_TILE: white kasuri marks on the blue, small flowers on the pink, item 1384's 「棉被花紋改回原本樣式」 (item
 * 1373 had them white fish, repeating every 0.48)): laid on by how far over its surface each point is, across from its middle and
 * along from its feet, the marks as big as on the quilt it lies over and not drawn out down its sides or its feet's end (laid on from above,
 * the print ran down its steep sides in streaks; laid along by its length, down its feet's end, three times as long). White (its second
 * group, the sheet's cloth, the room's DormSheet, as the quilt laid out under it is round its edges): its first row, at the shoulders, its
 * collar (8.9 cm, its end rising to them), and down each side a hem, from where that quilt's top meets it to its edge: under that one's top
 * all along, but where it showed past its rounded edge, the print down beside the mattress (the points on the line its edge was drawn on)
 */
const QUILT_TILE = 0.8
const QUILT_GEO = (() => {
  const NX = 12, NZ = 14, pos: number[] = [], uv: number[] = [], idx: number[] = [], white: number[] = []
  const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const height = (u: number, v: number) => {
    // (across: full over the middle, down over the sides; along: the chest, the legs a little lower, the feet; down at both ends)
    const across = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)), 0.5)
    const body = v < 0.5 ? 1 : v < 0.82 ? 0.9 + 0.02 * Math.sin(((v - 0.5) / 0.32) * Math.PI) : 0.95
    const ends = 0.35 + 0.65 * smooth(0, 0.08, v) * smooth(1, 0.94, v)
    // (as high over the chest as the one under it (their apron's front came through at 0.26 over the futon))
    return -0.06 + 0.4 * across * body * ends
  }
  // (each row's points across, and between its last two either side one where the line from the one to the other comes down to 5 mm over
  // the quilt laid out's top (QUILT_ON.top over the mark, this set 2 cm over it: quiltAt): the hem's edge, so where the two meet it's white
  // on white (the print met that one's top at a slant, its edge in teeth); where the row's lower than that all its last quad's the hem)
  const IN = 1 - 2 / NX, EDGE = QUILT_ON.top - 0.02 + 0.005, NC = NX + 3
  for (let j = 0; j <= NZ; j++) {
    const v = j / NZ, row: number[][] = [], hi = height(IN, v), lo = height(1, v)
    for (let i = 0; i <= NX; i++) { const u = (i / NX) * 2 - 1; row.push([u * (QUILT_W / 2), height(u, v)]) }
    const cut = THREE.MathUtils.clamp((hi - EDGE) / (hi - lo), 0.01, 0.99)
    const on = (a: number[], b: number[]) => [a[0] + (b[0] - a[0]) * cut, a[1] + (b[1] - a[1]) * cut]
    for (const [x, y] of [row[0], on(row[1], row[0]), ...row.slice(1, NX), on(row[NX - 1], row[NX]), row[NX]]) pos.push(x, y, -QUILT_L + v * QUILT_L)
  }
  // (how far over the surface each point is: along each row from its middle, either way; along each column from the feet (its last row))
  const gap = (a: number, b: number) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2])
  const up: number[] = [], MID = (NC - 1) / 2
  for (let i = 0; i < NC; i++) {
    up[NZ * NC + i] = 0
    for (let j = NZ - 1; j >= 0; j--) up[j * NC + i] = up[(j + 1) * NC + i] + gap((j + 1) * NC + i, j * NC + i)
  }
  for (let j = 0; j <= NZ; j++) {
    const row = j * NC, s: number[] = []
    s[MID] = 0
    for (let i = MID + 1; i < NC; i++) s[i] = s[i - 1] + gap(row + i - 1, row + i)
    for (let i = MID - 1; i >= 0; i--) s[i] = s[i + 1] - gap(row + i + 1, row + i)
    for (let i = 0; i < NC; i++) uv.push(0.5 + s[i] / QUILT_TILE, up[row + i] / QUILT_TILE)
  }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NC - 1; i++) {
    const a = j * NC + i, b = a + 1, c = a + NC, d = c + 1
    ;(j === 0 || i === 0 || i === NC - 2 ? white : idx).push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex([...idx, ...white])
  g.addGroup(0, idx.length, 0)
  g.addGroup(idx.length, white.length, 1)
  g.computeVertexNormals()
  return g
})()
/** (item 1373) the quilts over those asleep, the blue and the pink: each its print and its collar's white (QUILT_GEO's two groups) */
const quiltsOf = (byName: (n: string) => THREE.Material | null) => ['DormFutonBlue', 'DormFutonPink'].map((n) => {
  const print = byName(n), white = byName('DormSheet')
  return print && white ? [print, white] : null
})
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
// (item 1244: in their yukata after their bath, till they're down the stair to work again; in the tub)
type Pose = { moving: boolean; seated: boolean; asleep: boolean; playing: boolean; laugh: boolean; doing: DormDoing | null; yukata: boolean; soak: boolean }
const POSE_REST: Pose = { moving: false, seated: false, asleep: false, playing: false, laugh: false, doing: null, yukata: false, soak: false }
/** the pose as it's to be, the one they're in if it's that (none made a frame) */
function poseOf(was: Pose, moving: boolean, seated: boolean, asleep: boolean, playing: boolean, laugh: boolean, doing: DormDoing | null, yukata: boolean, soak: boolean): Pose {
  if (was.moving === moving && was.seated === seated && was.asleep === asleep && was.playing === playing && was.laugh === laugh && was.doing === doing
    && was.yukata === yukata && was.soak === soak) return was
  return { moving, seated, asleep, playing, laugh, doing, yukata, soak }
}
const Resident = memo(function Resident({ m, k, marks, open, quilt, off }: { m: Living; k: number; marks: Marks; open: boolean; quilt: THREE.Material[] | null; off: boolean }) {
  const g = useRef<THREE.Group>(null), cover = useRef<THREE.Group>(null)
  const [pose, setPose] = useState(POSE_REST)
  /** (from one place to the other as the time of day turns (to bed at four in the morning, up at eleven): up off it, across, down onto the
   * other; the place they're going from and when they set off) */
  const move = useRef<{ was: boolean; from: THREE.Vector3; at: number } | null>(null)
  const doingWas = useRef<boolean | null>(null)
  /** which way they're turned on their cushion (to the table, or round to the television while they watch it), eased round */
  const yaw = useRef<number | null>(null)
  /** (item 1244) their ways from their cushion to the bathroom's door, and from it back to their cushion or across to their futon (the same
   * corners as theirs up from the stair's head, from the door instead), and how they come to it (game/dormBath's BathWay) */
  const ways = useMemo(() => {
    const toSeat = [BATH_AT.front, ...wayTo(marks, marks.seats[k], false).slice(1)], toBed = [BATH_AT.front, ...wayTo(marks, marks.beds[k], true).slice(1)]
    const there = toSeat.slice().reverse()
    // (and up from the stair's head to each (made once: they were made every frame))
    const upSeat = wayTo(marks, marks.seats[k], false), upBed = wayTo(marks, marks.beds[k], true)
    return { there, toSeat, toBed, toSeatLen: lengthOf(toSeat), toBedLen: lengthOf(toBed), way: { from: 'seat', walk: lengthOf(there) } as BathWay,
      upSeat, upBed, upSeatLen: lengthOf(upSeat), upBedLen: lengthOf(upBed) }
  }, [marks, k])
  const after = useRef<AfterNow>({ phase: 'walk', k: 0 }), offTurn = useRef({ from: 0, to: 0 })
  useFrame((_, dt) => {
    const o = g.current
    if (!o) return
    // (item 1244: their turn in the bath tonight (those off today, theirs of an evening): waited for on their cushion, not in bed)
    const ck = getClock(), nowS = smoothMinutes()
    const turn = off ? offBath(ck.day, ck.minute, k, offTurn.current) : bathOf(BATH_NIGHT, m.id, nowS)
    const sleepTime = dormDoing(ck.minute) === 'sleep'
    const asleepNow = sleepTime && !(turn && nowS < turn.from)
    const spot = asleepNow ? marks.beds[k] : marks.seats[k]
    const way = asleepNow ? ways.upBed : ways.upSeat, walk = asleepNow ? ways.upBedLen : ways.upSeatLen
    const { here, downFor, upFor } = upNow(m.id, open, walk, off)
    o.visible = here
    if (cover.current) cover.current.visible = false
    BEDS_LAID[k] = false
    TV_WISH[k] = false
    const bt = BATHERS[k]
    if (!here) { doingWas.current = null; move.current = null; yaw.current = null; bt.on = false; return }
    // ---- (item 1244) in their turn: drawn through it, beat by beat (game/dormBath), nothing else of theirs
    bt.on = !!turn && nowS >= turn.from && nowS < turn.to && downFor === null
    if (bt.on && turn) {
      const b = bathBeat(nowS - turn.from, turn.to - turn.from, ways.way, bt.b)
      bt.who = SPEAKERS.get(m.id) ?? '員工'
      bathPlace(b, ways.there, WATER_Y + CHIN_OVER - CREW_CHIN * FIG_SCALE, AT, DIR, -SIDE_ON)
      const seat = marks.seats[k], rising = b.phase === 'rise'
      o.position.copy(AT)
      o.position.y += BEAT.bob
      // (up off their cushion first, still turned to the table)
      if (rising) o.position.y -= 0.03 * (1 - b.k)
      o.rotation.set(0, rising ? Math.atan2(marks.table.x - seat.x, marks.table.z - seat.z) : BEAT.yaw, 0)
      o.visible = BEAT.shown
      bt.at.copy(o.position)
      if (import.meta.env.DEV) DORM_SEEN[k] = { id: m.id, bath: b.phase, k: +b.k.toFixed(2), x: +o.position.x.toFixed(3), y: +o.position.y.toFixed(3), z: +o.position.z.toFixed(3), shown: BEAT.shown }
      // (the time of day turned meanwhile: once out, to where the time has them, not off from where they were)
      doingWas.current = sleepTime; move.current = null; yaw.current = null
      const want = poseOf(pose, BEAT.moving, rising && b.k < 0.5, false, false, false, BEAT.soak ? 'soak' : 'bath', inYukata(b), BEAT.soak)
      if (want !== pose) setPose(want)
      return
    }
    // (out of it, across to their futon (or back to their cushion, of an evening) from the bathroom's door)
    const backWalk = asleepNow ? ways.toBedLen : ways.toSeatLen
    const backT = turn && downFor === null && nowS >= turn.to ? nowS - turn.to : -1
    const walkingBack = backT >= 0 && backT < afterLength(backWalk)
    // (in their yukata from their bath till they're half way down the stair to work, out of sight down its well)
    let yukata = !!turn && nowS >= turn.to
    // (the time of day turned while they were settled: off from the one place to the other)
    if (doingWas.current !== null && doingWas.current !== asleepNow && (upFor === null || upFor > 30) && downFor === null)
      move.current = { was: doingWas.current, from: (doingWas.current ? marks.beds[k] : marks.seats[k]).clone(), at: performance.now() }
    doingWas.current = asleepNow
    // (item 1244: `toFuton`, on their way to their futon to lie down: up from the stair's head, or across from the bath)
    let moving = false, settled = 0, climb = -1, toFuton = false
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
        const woke = poseOf(pose, false, false, false, false, false, 'woke', yukata, false)
        if (woke !== pose) setPose(woke)
        return
      }
      if (mvFor < 0.5) {
        // (getting up off the cushion, still turned to the table)
        o.position.copy(mv.from)
        o.position.y -= 0.03 * settled
        o.rotation.set(0, Math.atan2(marks.table.x - mv.from.x, marks.table.z - mv.from.z), 0)
        const want = poseOf(pose, false, settled > 0.5, false, false, false, 'bed', yukata, false)
        if (want !== pose) setPose(want)
        return
      }
    } else if (walkingBack) {
      const a = afterBath(backT, backWalk, after.current)
      if (a.phase === 'walk') { along(asleepNow ? ways.toBed : ways.toSeat, a.k, AT, DIR); moving = true; toFuton = asleepNow }
      else settled = a.phase === 'settle' ? a.k : 1
    } else if (downFor !== null) {
      const b = downBeat(downFor, walk)
      if (b.phase === 'rise') settled = 1 - b.k
      else if (b.phase === 'walk') { along(way, 1 - b.k, AT, DIR); DIR.negate(); moving = true }
      else { climb = 1 - b.k; moving = true; if (climb < 0.55) yukata = false }
    } else {
      // (up since before (the page opened with the shop shut): there already)
      const b = upBeat(upFor ?? 1e9, walk)
      if (b.phase === 'climb') { climb = b.k; moving = true }
      else if (b.phase === 'walk') { along(way, b.k, AT, DIR); moving = true; toFuton = asleepNow }
      else settled = b.phase === 'settle' ? b.k : 1
    }
    // (their futon laid as they come to it to lie down, not as they come up the stair; item 1244: laid as they come within 30 cm of it, and
    // walked onto and up to its pillow's end (laid as they stopped there, they walked up the tatami where it was to be, through their
    // cushion under it, rising to its mattress's top as they came))
    const bed = marks.beds[k]
    BEDS_LAID[k] = asleepNow && (!moving || (toFuton && Math.max(intoQuilt(bed, AT.x, AT.z), intoMattress(bed, AT.x, AT.z)) > -0.3))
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
      // (item 1244: across the foot of another's futon laid out, on its quilt; to their own, on the floor, onto it and up it, its quilt's
      // top and its mattress's at its pillow's end)
      if (toFuton) o.position.y = marks.top.y + overFutons(marks.beds, marks.top.y, AT.x, AT.z)
      else if (climb < 0) o.position.y += overFutons(marks.beds, marks.top.y, AT.x, AT.z, k)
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
    // (item 1245) said by the hint over the shop's own second cook: across the room between the futon and the cushion, on the stair, settled
    // (item 1244: and back from the bath)
    const want = poseOf(pose, moving, sat, !moving && asleepNow && settled > 0.5, sat && doing === 'handheld', sat && doing === 'watch' && (performance.now() / 1000 + k * 3.7) % 9 < 1.3,
      (move.current ? (move.current.was ? 'woke' : 'bed') : walkingBack && moving ? (asleepNow ? 'bed' : 'up') : moving ? (downFor !== null ? 'down' : 'up') : sat ? doing : null) as DormDoing | null,
      yukata, false)
    if (want !== pose) setPose(want)
  })
  return (
    <>
      <group ref={g} visible={false}>
        <group scale={FIG_SCALE}>
          {/* (off duty up here: nothing of the shop's in their hands, item 797) */}
          {/* (item 1244: in the tub, eyes half shut, content) */}
          <StaffFigure id={m.id} role={m.role} look={m.look} moving={pose.moving} seated={pose.seated} face={pose.asleep ? 'blink' : pose.soak ? 'half' : pose.laugh ? 'happy' : undefined}
            playing={pose.playing} offDuty asleep={pose.asleep} upstairs={pose.doing} yukata={pose.yukata} />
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
    // (item 1244: from his bath, once he's across the room to her and she's lain down)
    const on = k >= 0 && dormDoing(getClock().minute) === 'sleep' && BEDS_LAID[k] && !OWNER_UP.walking
    const s = st.current
    s.k = Math.max(0, Math.min(1, s.k + (on ? 1 : -1) * dt / 0.9))
    TWO.k = THREE.MathUtils.smoothstep(s.k, 0, 1)
    const shown = (s.k > 0.02 || on) && k >= 0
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
    // (item 1244: come across the room from his bath (OwnerBath), stood at its foot turned from it: back he lies onto it, sliding up it
    // under the quilt as it's lifted over the two of them, his head to the pillow (no way round to its pillow's end: the chest and the
    // television's stand are 11 and 15 cm from it); the night he came straight up (item 637), there already)
    const lie = BOSS_BATH.up && BOSS_BATH.then === 'her' ? THREE.MathUtils.smoothstep(s.k, 0, 0.6) : 1
    // (stood on its quilt to begin with, as he came onto it: down onto the mattress under it as he lies back)
    o.position.set(spot.x + TWO.sd * TWO.side, spot.y + 0.04 - 0.04 * (1 - TWO.k) + QUILT_ON.top * (1 - lie), spot.z + len + (TWO_STAND - len) * (1 - lie))
    o.rotation.set(-Math.PI / 2 * lie, -TWO.sd * TWO_ROLL * lie, 0)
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

/** (item 1244) where he stands at her futon's foot come across from his bath, before he lies back onto it (from the pillow's end; past the
 * quilt over her, which ends at 1.5, on the flat quilt to its foot, which runs to 1.78): come to along the futons' feet (toFutons; along
 * the room's front past them at 1.29, as he was first, he went through the bin by the stair's well) */
const TWO_STAND = 1.6
/** his steps a second walking up here (the room's 0.8 m a second, some 28 cm a step) */
const STEPS_S = 0.8 / 0.28
/**
 * (item 1244, the owner's 「老闆跟員工下班時候也會利用時間去洗澡」) the owner's turn in the bath up here: Boss walked him through the staff's door
 * (BOSS_BATH.up, from `upMin`, the clock's minute he set foot on the stair): up it, across the landing to the bathroom's door, through his
 * turn as those living in go through theirs (the third of BATHERS); his turn over, down the stair again in his yukata (Boss has him from its
 * foot, to his futon), or, the night he's with her (item 637), across the room to her futon's foot on his side of it, turned round there,
 * for OwnerBeside to lay him down by her once she's lain down herself. Where he is is the clock's, so the room gone up to again has him where
 * he'd be. His waddle as he walks, as downstairs (up at each step, rocking, leaning in a little); in the tub, his eyes half shut
 */
const OwnerBath = memo(function OwnerBath({ living, marks, wallX }: { living: readonly Living[]; marks: Marks; wallX: number }) {
  const g = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null)
  const [soak, setSoak] = useState(false)
  const st = useRef({ ph: 0, key: '', way: [] as THREE.Vector3[], len: 0, endYaw: Math.PI })
  const after = useRef<AfterNow>({ phase: 'walk', k: 0 })
  // (his ways up here: from the stair's head to the bathroom's door (and back from it, to bed downstairs); up the stair and down it)
  const ways = useMemo(() => {
    const there = [marks.top, BATH_AT.front], len = lengthOf(there)
    return { there, stair: { top: marks.top, foot: marks.foot }, bed: { from: 'stair', walk: len, back: len } as BathWay, her: { from: 'stair', walk: len } as BathWay }
  }, [marks])
  useFrame((_, dt) => {
    const o = g.current, b = body.current, bt = BATHERS[2]
    bt.on = false
    OWNER_UP.walking = false
    if (!o || !b) return
    const nowS = smoothMinutes(), slot = BOSS_BATH.up ? bathOf(BATH_NIGHT, OWNER_BATH, nowS) : null
    let shown = false, moving = false, yaw = 0, soaking = false, bob = 0
    if (slot && nowS < slot.to) {
      // (his turn: from his foot on the stair to its end)
      const from = Math.min(BOSS_BATH.upMin, nowS)
      const beat = bathBeat(nowS - from, slot.to - from, BOSS_BATH.then === 'her' ? ways.her : ways.bed, bt.b)
      bathPlace(beat, ways.there, WATER_Y + CHIN_OVER - BOSS_CHIN * BOSS_FIG, AT, DIR, SIDE_ON, ways.stair)
      o.position.copy(AT)
      yaw = Number.isNaN(BEAT.yaw) ? 0 : BEAT.yaw
      shown = BEAT.shown; moving = BEAT.moving; soaking = BEAT.soak; bob = BEAT.bob
      bt.on = true; bt.who = SPEAKERS.get('owner') ?? '老闆'; bt.at.copy(AT)
      OWNER_UP.walking = true
      // (in his own yukata from out of the tub on: the room's figure of him and the shop's dressed as one)
      setBossYukata(inYukata(beat))
      if (import.meta.env.DEV) DORM_SEEN[2] = { id: 'owner', bath: beat.phase, k: +beat.k.toFixed(2), x: +AT.x.toFixed(3), y: +AT.y.toFixed(3), z: +AT.z.toFixed(3), shown }
    } else if (slot && BOSS_BATH.then === 'her' && NIGHT_WITH.up && NIGHT_WITH.id) {
      const k = living.findIndex((m) => m.id === NIGHT_WITH.id)
      if (k >= 0) {
        const s = st.current, key = `${NIGHT_WITH.day}:${k}`, spot = marks.beds[k]
        if (s.key !== key) {
          // (his side of her futon as OwnerBeside will have it, worked out once as he sets off: round past the stair's head, along past the
          // futons' feet, and up to its foot)
          const fit = bedFit(spot.x, QUILT_W / 2, wallX, STAIR.x - STAIR.w / 2, marks.beds.filter((_, j) => j !== k).map((bd, j) => ({ x: bd.x, laid: BEDS_LAID[j >= k ? j + 1 : j] })),
            { most: TWO_EXTRA, her: TWO_EXTRA_HER, side: TWO_SIDE })
          const x = spot.x + fit.sd * fit.side, y = marks.top.y
          s.way = [BATH_AT.front, ...toFutons(marks.top), new THREE.Vector3(x, y, spot.z + TWO_STAND)]
          s.len = lengthOf(s.way); s.key = key
          // (the way he faces as he comes to it, turned round from that)
          const n = s.way.length
          s.endYaw = Math.atan2(s.way[n - 1].x - s.way[n - 2].x, s.way[n - 1].z - s.way[n - 2].z)
        }
        const a = afterBath(nowS - slot.to, s.len, after.current)
        if (a.phase === 'walk') { along(s.way, a.k, AT, DIR); yaw = Math.atan2(DIR.x, DIR.z); moving = true }
        // (there, turned round from it, his back to its pillow)
        else { AT.copy(s.way[s.way.length - 1]); yaw = turnFrom(s.endYaw, 0, a.phase === 'settle' ? a.k : 1) }
        // (on the floor, and up onto a futon's quilt where he steps onto one laid out: across the foot of the other's, onto hers)
        AT.y = marks.top.y + overFutons(marks.beds, marks.top.y, AT.x, AT.z)
        o.position.copy(AT)
        setBossYukata(true)
        // (OwnerBeside's from there, once she's lain down)
        OWNER_UP.walking = a.phase !== 'there' || !BEDS_LAID[k]
        shown = OWNER_UP.walking
        if (import.meta.env.DEV) DORM_SEEN[2] = { id: 'owner', toHer: a.phase, k: +a.k.toFixed(2), x: +AT.x.toFixed(3), y: +AT.y.toFixed(3), z: +AT.z.toFixed(3), shown }
      }
    }
    if (o.visible !== shown) o.visible = shown
    o.rotation.set(0, yaw, 0)
    // (his waddle: up at each step, rocking, leaning in a little; sideways in the bathroom's doorway, a shuffle. The frame's step is the
    // scene's, at the game's speed already, as his way along is the clock's)
    if (moving) st.current.ph += dt * STEPS_S
    const ph = st.current.ph
    b.position.y = moving ? Math.abs(Math.sin(ph * Math.PI)) * 0.035 : bob
    b.rotation.set(moving ? 0.09 : 0, 0, moving ? Math.sin(ph * Math.PI) * 0.09 : 0)
    if (soaking !== soak) setSoak(soaking)
  })
  return (
    <group ref={g} name="owner-bath" visible={false}>
      <group scale={BOSS_FIG}>
        <group ref={body}><BossModel face={soak ? 'half' : 'idle'} /></group>
      </group>
    </group>
  )
})
/** (item 1244) where the bath is heard from: its door's middle and the tub's water, in the world (the room's frame's, each frame) */
const DOOR_W = new THREE.Vector3(), TUB_W = new THREE.Vector3()
/** the tub's lid's back board and the one laid on it (blender/dorm.py's DormTubLid), off the tub onto its front board while someone's in
 * it: lifted a little, forward a board's width (30 cm), set down on it (the back one's underside on the front one's top, 2.2 cm up), the
 * tub open but for its front; back again as they're out */
const LID_ON = { z: 0.3, y: 0.022, lift: 0.04 }
/** how far off the tub its lid's boards are (0 on .. 1 off) at a beat: half off as they go into the steam on the mat (the last of their
 * stripping), the rest of the way in the first of the soak before they're in the tub; half back on in the last of it after they're out,
 * the rest in the first of their dressing, before they come out of the steam */
const lidOf = (b: BathNow) => b.phase === 'strip' ? 0.5 * THREE.MathUtils.smoothstep(b.k, 0.93, 1)
  : b.phase === 'soak' ? 0.5 + 0.5 * THREE.MathUtils.smoothstep(b.k, 0, SOAK_IN * 0.85) - 0.5 * THREE.MathUtils.smoothstep(b.k, 1 - SOAK_OUT * 0.85, 1)
  : b.phase === 'dress' ? 0.5 * (1 - THREE.MathUtils.smoothstep(b.k, 0, 0.05)) : 0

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
  // (item 1244: the yukatas they're in after their bath, loaded with the room (none fetched as the first of them comes out of the tub))
  useGLTF(YUKATA_URLS[0])
  useGLTF(YUKATA_URLS[1])
  const { root, look, marks, pieces, quilts, leftCut, leftX, bathDoor, bathX, bathCut, bathCutX, bathWin, mats, tv, binAt, lid: tubLid } = useMemo(() => {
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
    // (item 1244: and the tub's lid's two back boards, taken off it while someone's in it)
    const tubLid = r.getObjectByName('DormTubLid') ?? null
    mergeByMaterial(r, (o) => PIECES.test(o.name) || o === leftCut || o === bathDoor || o === bathCut || o === tubLid)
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
    return { root: r, look: lk ? lk.position.clone() : new THREE.Vector3(0.15, 0.6, 0.1), marks: mk, pieces: ps, quilts: quiltsOf(byName),
      leftCut, leftX, bathDoor, bathX: bathDoor?.position.x ?? 0, bathCut, bathCutX, bathWin: byName('DormBathWindow') as THREE.MeshToonMaterial | null,
      mats: [...made.values(), halo],
      tv: { g: tvCanvas.getContext('2d')!, tex: tvTex, box: tvBox, halo, last: -1, dark: false }, binAt,
      lid: tubLid ? { o: tubLid, at: tubLid.position.clone() } : null }
  }, [gltf, binGltf])
  // (what's on the television heard low across the room while it's on (items 612, 613), let go as the room's gone down from)
  const hum = useMemo(() => tvMurmur(), [])
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { __tvHum: { hum, tv } })
    return () => hum.stop()
  }, [hum, tv])
  const haloMesh = useRef<THREE.Mesh>(null)
  // (item 1244: the bath's steam, how much of each: off the tub's water, the puff on the mat, rolling out of its doorway)
  const steamTub = useRef(0), steamMat = useRef(0), steamOut = useRef(0), lidOff = useRef(0)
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
    // ---- (item 1244) the bath, worked by those in their turn (Resident, OwnerBath: their frames before this one): its door slid open and
    // shut by them (opened from wherever it was left), shut and not to be slid open on them while they're in; its lid's boards off the tub
    // while one's in it; its steam; what's heard of it, as near as the view is to it
    root.localToWorld(DOOR_W.set(BATH.x, BATH.y, BATH.z))
    root.localToWorld(TUB_W.set(BATH_AT.tub.x, WATER_Y, BATH_AT.tub.z))
    for (let k = living.length; k < 2; k++) BATHERS[k].on = false
    let door = -1, inside = '', lid = 0, puff = 0, billow = 0, held = false
    for (const bt of BATHERS) {
      if (!bt.on) { bt.was = ''; continue }
      const b = bt.b
      held = true
      if (behindDoor(b)) { door = Math.max(door, 0); inside = bt.who }
      else if (b.phase === 'open' || b.phase === 'reopen') door = Math.max(door, doorBeat(b), BATH_STATE.cur / BATH.slide)
      else if (b.phase === 'in' || b.phase === 'out' || b.phase === 'shut' || b.phase === 'reshut') door = Math.max(door, doorBeat(b))
      lid = Math.max(lid, lidOf(b))
      puff = Math.max(puff, changePuff(b))
      billow = Math.max(billow, b.phase === 'reopen' ? b.k : b.phase === 'out' ? 1 : b.phase === 'reshut' ? 1 - b.k : 0)
      if (bt.was !== b.phase) {
        // (as each beat begins: the door slid open, slid shut; the water as they get into the tub and out of it)
        const sp = Math.max(1, GAME_SPEED.value)
        if (b.phase === 'open' || b.phase === 'reopen') slideDoorSound(true, heard(DOOR_W).near * 0.7, Math.max(0.2, BATH_BEAT.open / sp))
        else if (b.phase === 'shut' || b.phase === 'reshut') slideDoorSound(false, heard(DOOR_W).near * 0.7, Math.max(0.2, BATH_BEAT.shut / sp))
        else if ((b.phase === 'soak' || b.phase === 'dress') && bt.was) washSplash(TUB_W)
        bt.was = b.phase
      }
      // (in the tub: a drip off the ceiling into it now and then)
      if (b.phase === 'soak' && Math.random() < dt / 4.5) plipSound(heard(TUB_W).near * 0.5, true)
    }
    BATH_BUSY.who = inside
    if (door >= 0 && bathDoor) {
      BATH_STATE.cur = door * BATH.slide
      BATH_STATE.open = door > 0.5
      BATH_STATE.t0 = -1
      bathDoor.position.x = bathX - BATH_STATE.cur
    }
    // (the lid's two back boards lifted forward onto its front one, and back: by the beat while one's in their turn (off before they're in the
    // tub, on again after they're out), eased back on once none is (the clock jumped past it); the tub's water steaming as it's uncovered)
    lidOff.current = held ? lid : lidOff.current + (lid - lidOff.current) * Math.min(1, dt * 2.5)
    if (tubLid) {
      const t = THREE.MathUtils.smoothstep(lidOff.current, 0.02, 0.98)
      tubLid.o.position.set(tubLid.at.x, tubLid.at.y + LID_ON.y * t + LID_ON.lift * Math.sin(Math.PI * t), tubLid.at.z + LID_ON.z * t)
    }
    steamTub.current = lidOff.current
    steamMat.current = puff
    steamOut.current += (billow * 0.8 - steamOut.current) * Math.min(1, dt * (billow * 0.8 > steamOut.current ? 4 : 0.7))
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
    bath: roomThing(() => BATH_TIP(BATH_STATE.open), () => {
      // (item 1244: someone in there, its door shut on them: knocked on, and an answer from inside)
      if (BATH_BUSY.who) { knockSound(heard(DOOR_W).near); setTip({ title: '衛浴', hint: `${BATH_BUSY.who}在裡面：「有人喔，馬上好。」` }); return }
      bathToggle(); setTip(BATH_TIP(BATH_STATE.open))
    }),
    // (the closet and the chest: the owner's clothes opened, never shut by a second click (item 556: App's jgs-outfit, 'open'))
    wardrobe: WARDROBE.map((w) => roomThing(() => wardrobeTip(w), () => { setTip(null); window.dispatchEvent(new CustomEvent('jgs-outfit', { detail: 'open' })) })),
  }), [])
  const tvMid = marks.tv, tvSize = useMemo(() => tv.box?.getSize(new THREE.Vector3()) ?? new THREE.Vector3(), [tv])
  return (
    <group ref={outer} position={DORM_AT} scale={DORM_SCALE}>
      <primitive object={root} />
      {living.map((m, k) => <Resident key={m.id} m={m} k={k} marks={marks} open={open} quilt={quilts[k % 2]} off={offToday(m.id)} />)}
      {/* (the owner's turn in the bath up here, and across to her after it (item 1244): before OwnerBeside, which takes him from there) */}
      <OwnerBath living={living} marks={marks} wallX={leftX} />
      {/* (the night the owner's up here with one of them (item 637)) */}
      <OwnerBeside living={living} marks={marks} mats={mats} wallX={leftX} />
      {/* (item 1244: the bath's steam: off the tub's water while its lid's off; a puff on the mat as one goes in and comes out; rolling out of
          its doorway after one coming out) */}
      <Steam position={[BATH_AT.tub.x, WATER_Y, -2.78]} width={0.6} height={0.9} layers={3} opacity={0.3} speed={0.05} level={steamTub} face />
      <Steam position={[BATH_AT.mat.x, BATH_AT.mat.y, BATH_AT.mat.z]} width={0.7} height={1.2} layers={3} opacity={0.6} level={steamMat} face />
      <Steam position={[BATH.x, 0.3, BATH.z + 0.14]} width={0.8} height={1.2} layers={3} opacity={0.4} speed={0.04} level={steamOut} face />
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
