import { Suspense, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PatternMat } from '@/scene/props/PatternMat'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Look, Role } from '@/data/staff'
import { commuteOf, unit } from '@/game/staff/commute'
import { CLIMB_S, SLEEP_TO, WAKE_SPREAD, WALK_MPS, dormDoing, stepped, upstairs, type SitsUp } from '@/game/staff/dormLife'
import { BACK, BELLY, homePose, newPose, type PoseIn } from '@/game/staff/dormPoses'
import { OWNER_AT_HOME, UP_S, callAway, canTalk, enterHome, leaveHome, onlyThose, wakeHome, wantsTv, wayOut, type HomePerson } from '@/game/staff/dormHome'
import { FACES, wallsAway } from '@/game/staff/dormView'
import { STAIR_TOP, footOver, lengthOfWay, stepAlong, wayBetween, type Pt } from '@/game/staff/dormPlaces'
import { UP_FUTONS } from '@/game/staff/bossBedUp'
import { ARM_IN, armIn, bedFit } from '@/game/staff/nightTogether'
import { TV_FREE, nextChannel, tvNow, tvSwitched, type DormDoing, type TvHold } from '@/game/staff/dormTv'
import { businessDay, rainAt, weatherOf } from '@/game/world/weather'
import { windowSlant } from '@/shops/grill/guestbar/windNow'
import { cloudNow, rainPane } from '@/scene/effects/rainGlsl'
import { skyUnder } from '@/game/world/rainLook'
import { COMPANION, LATE_IN, SHOP, PREP_CREW, SPEAKERS } from '@/game/world/shopState'
import { DORM_SAT } from '@/game/world/dormNow'
import { BATH_BEAT, OWNER_BATH, afterBath, bathBeat, bathDoor as doorBeat, bathOf, behindDoor, changePuff, inYukata, newBathNow, offBath,
  type AfterNow, type BathNow, type BathWay } from '@/game/staff/dormBath'
import { GAME_SPEED } from '@/scene/kit/speed'
import { Steam } from '@/scene/effects/Steam'
import { UP_LAMP, toDorm } from '@/scene/props/floors'
import { inkModel } from '@/scene/render/inkHull'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { setTip } from '@/scene/interact/hoverTip'
import { openSafe, safeHeld, safeNow, safeOpened, shutSafe } from '@/ui/kit/safeStore'
import { heard } from '@/scene/interact/sfx'
import { SIGN_FONT, signTexture } from '@/scene/props/signFont'
import { StaffFigure, YUKATA_URLS } from '@/scene/people/StaffFigure'
import { isFigureHit } from '@/scene/people/FigureHit'
import { TV_LIST } from '@/data/tvChannels'
import { showOn } from '@/game/world/doorTv'
import { getClock, minutesNow, useClock } from '@/ui/kit/clockStore'
import { dropInsAt } from '@/game/staff/dropIn'
import { BATH_NIGHT, BOSS_BATH, DORM_FUTONS, DORM_LIFE, GRILL_OFFSET, HOME_VISIT, NIGHT_WITH, SAFE_EYES, SAFE_TRIP, SHOP_PURSE, TILL_CASH, TOSS_DEV, UP_WITH, nameOver } from '@/shops/grill/bar'
import { LOOK_S, SAFE_DROP, crouchOf, dialOf, doorOf, leverOf, lookAt, reachOf, safeBeat, type SafeNow } from '@/game/staff/safeTrip'
import { safeHolds } from '@/game/money/safeBox'
import { AWAKE_BREATH, AWAKE_SAY, BankBag, BossModel, HAND_HANG_L, HAND_HANG_R, HAND_LIE, bossSpecs, counterRoll, drawnCentre, handsOut, holdW, inNightwear, langNow, lapOf, newTache, nodHead, palmOnQuilt, pressTache, setBossYukata } from '@/shops/grill/staff/Boss'
import { drawFuton, useKeptFuton, type FutonParts, type QuiltPrint } from '@/shops/grill/roasting/bossBed'
import { putSpecs, specsAway, specsState, stepSpecs, type Specs } from '@/shops/grill/staff/specsAside'
import { SPECS_S, type SpecsSay } from '@/game/staff/specsAside'
import { lieTiltOf } from '@/game/staff/layFromHead'
import { HANDS, LAP, OVER_STAFF, PASSES, coverSat, crestOf, edgeShort, newQuilt, quiltAs, type QuiltOver, type QuiltUnder } from '@/game/staff/sleepQuilt'
import { reachArm } from '@/scene/people/sleeves'
import { Html } from '@/scene/interact/Html'
import { NO_POINTER, zr } from '@/scene/interact/htmlProps'
import type { CrewFace } from '@/scene/people/faceSheet'
import { Typed } from '@/ui/kit/Typed'
import { WAKE_RUSH_S, WAKE_S, WAKE_SIT, WAKE_SPECS, gather as wakeGather, quiltBack, sitUp, stretchUp as wakeStretchUp, wakeBeat, wakeFace, wakeTotal } from '@/game/staff/bossWake'
import { SLEEP_TALK, TOSS, faceTurn, heaveAt, rollAt, talkOn, tossOn, tossStart, type TossNow } from '@/game/staff/sleepTurn'
import { BOSS_RESTLESS, RESTLESS_TOSS, SIGH, WORRY, elbowsPose, restlessFace, sighBreath } from '@/game/staff/bossWorry'
import { typeTimes } from '@/game/world/speechPace'
import { coolerDoorSound, knockSound, latchSound, plipSound, safeDialSound, slideDoorSound, tvChannelSound, tvMurmur, tvSwitchSound, washSplash } from '@/shops/grill/sounds/restroomSound'
import type { GameId } from '@/data/dormGames'
import { gameSound, heardNone, heardOf } from '@/shops/grill/sounds/gameSound'
import { consoleGo, consoleNext, consoleTip } from './dorm/gameConsole'
import { GAME_FPS, GAME_GLOWS, drawGame } from './dorm/gamePics'
import { TV_FPS, TV_GLOWS, TV_H, TV_PIX, TV_W, drawTv, tvBusy, type TvPicture } from './dormTvShows'
import { doorAlong } from '@/shops/grill/kitchen/ServeCounter'
import { getEdit } from '@/shops/grill/edit'
import { makeAlleyView, type AlleySky } from '@/scene/props/alleyView'
import { warmLater } from '@/scene/render/Prewarm'
import { FLASH_NOW } from '@/scene/effects/lightning'
import { money } from '@/data/currency'
import { askView } from './askView'
import { LIFE_URL, lifeOf, spareCushion, type Life } from './dorm/life'
import { makeHeld } from './dorm/held'
import { AT_HOME, HOME_CTX, stepAtHome, walkerAt, type HomeJob } from './dorm/homeNow'
import { Balcony } from './dorm/Balcony'
import { LooseThings } from './dorm/LooseThings'
import { OwnerVisit } from './dorm/OwnerVisit'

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
 * dusk's colour, dark by night; its emissive only (a uniform: no program made), set as the page's data-sky changes (item 1821: and as the cloud
 * does: a little duller under the rain's, a storm's) */
const WIN_GLOW: Record<string, string> = { dawn: '#9c8d90', day: '#b9c5c8', dusk: '#a3744e', night: '#121722' }
function windowTo(m: THREE.MeshToonMaterial | null, cloud: number) {
  if (!m) return
  const s = typeof document === 'undefined' ? 'day' : document.documentElement.dataset.sky ?? 'day'
  if (m.userData.sky === s && Math.abs(m.userData.cloud - cloud) < 0.02) return
  m.userData.sky = s
  m.userData.cloud = cloud
  m.emissive.set(WIN_GLOW[s] ?? WIN_GLOW.day).multiplyScalar(skyUnder(cloud))
}
// (not fetched with the page (item 457, the owner's 「loading 時1層1層」): only as the room's first gone up to, under the cover's bar)
const DORM_URL = import.meta.env.BASE_URL + 'models/dorm.glb'
// (the wastebasket by the stair (item 1163, the owner's 「追加了room_Trash_Can.glb，幫我放在2樓，然後重畫。」「一樣重畫候移除」): his model
// drawn again as our own (blender/roomTrashCan.py, a steel-mesh cone between two rolled rims), fetched with the room as the room is)
const BIN_URL = import.meta.env.BASE_URL + 'models/roomTrashCan.glb'
// (item 1639, the owner's 「下班後老闆會把錢都收走不會留...都會把錢拿到2樓保險箱儲(紅框位置)」: the safe in the corner between the chest of
// drawers and the window (blender/dormsafe.py, built in the room's own frame), fetched with the room)
const SAFE_URL = import.meta.env.BASE_URL + 'models/dormSafe.glb'
/** the safe's box in the room's frame (blender/dormsafe.py: x -1.18..-0.76, its front at z -0.95, 50 cm tall off the mats), a little round
 * it: pointed at, what's in it */
const SAFE_BOX = { at: [-0.97, 0.31, -1.13], size: [0.46, 0.54, 0.44] } as const
// (item 1639: what's in it (game/money/safeBox: what he's put in of the shop's cash, never more than that cash), and the money in his bag
// on its way up)
// (item 2013, the owner's 「保險箱要做的跟藏寶箱一樣」: and that a click opens it (ui/panels/SafeBox); when the money goes in is said in there)
const safeHas = () => safeHolds(TILL_CASH.box, SHOP_PURSE.cash())
const safeTip = () => {
  const l = typeof document === 'undefined' ? 'zh' : document.documentElement.lang
  const box = TILL_CASH.box, n = safeHas().toLocaleString(), bag = box.bag > 0 ? box.bag.toLocaleString() : ''
  return l.startsWith('ja') ? { title: '金庫', hint: bag ? `中に ${money(n)}・店主が ${money(bag)} を持って上がってくる` : `中に ${money(n)}・クリックで開ける` }
    : l.startsWith('en') ? { title: 'Safe', hint: bag ? `${money(n)} in it. The owner's bringing up ${money(bag)}` : `${money(n)} in it. Click to open` }
      : { title: '保險箱', hint: bag ? `裡面 ${money(n)}・老闆正拿著 ${money(bag)} 上樓` : `裡面 ${money(n)}・點一下打開` }
}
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
const BIN_TIP = nameOver('網狀垃圾桶', '房間的垃圾丟這裡；滿了拿下樓，倒進後院的子母垃圾桶')
/** where it stands in the world: off to the side of the shop, on its floor's level (the dining room's floor, the staff door's foot: bar.ts's
 * GRILL_OFFSET; -1.16 it was written, the floor's level till item 1085 brought the floors up 0.22 with the lowered bar) */
export const DORM_AT = new THREE.Vector3(60, GRILL_OFFSET.y, -1.69)
export const DORM_SCALE = 2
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
/** (item 1640) how far the pointer may go between pressed and let go for it to be a click (px): further, a drag that turned the view round,
 * begun and let go over the same thing (the closet, seen from behind the room, under a drag across), not a click on it */
const CLICK_PX = 6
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
    onClick: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (getEdit().on || behindSomeone(e) || e.delta > CLICK_PX) return; go() },
    // (a right click, where it does something else (the television's next channel, items 612, 613))
    ...(alt ? { onContextMenu: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); e.nativeEvent.preventDefault(); if (getEdit().on || behindSomeone(e) || e.delta > CLICK_PX) return; alt() } } : {}),
  }
}
/** a cook's figure here as big as in the shop (measured there: 1.646 of the world) */
const FIG_SCALE = 1.646 / DORM_SCALE
/** the pieces shown or put away by what's going on: the table and its tea, the table folded away, each futon laid */
const PIECES = /^Dorm(Table|TableAway|Bedding\d)$/
const CAM_IN = new THREE.Vector3(), AWAY = wallsAway(0, 0)
/** (item 1640) pointed at only while the back wall it's on is there (three's ray goes through what's hidden): behind the room, that wall
 * taken away, the stair and the room's things are pointed at through where the bathroom's door was */
function rayWithWall(this: THREE.Mesh, ray: THREE.Raycaster, hits: THREE.Intersection[]) {
  if (this.parent?.visible) THREE.Mesh.prototype.raycast.call(this, ray, hits)
}

type Living = { id: string; role: Role; look: Look }
/** the room's marks (blender/dorm.py's empties), in its own frame */
// (item 1960: the seats round the table are game/staff/dormPlaces' now)
type Marks = { beds: THREE.Vector3[]; top: THREE.Vector3; foot: THREE.Vector3
  /** the television's screen's middle (items 612, 613) */
  tv: THREE.Vector3 }

/** (item 1244) the way to the futons from the stair's head (or the bathroom's door): onto the tatami's strip between the cushions and the
 * stair's well (its middle, their hands 31 cm out either side), down it as far as short of the bin in the front corner (turning, their
 * hands come round 31 cm toward it), and across in front of the cushions onto the futons' feet, 34 cm clear of the bin's round side;
 * along the futons' feet (past where those lying in them have their feet) to the one they're going to. Its points on the floor */
const STRIP_X = 0.72, OFF_Z = 0.5, ONTO = { x: 0.2, z: 0.95 }
const toFutons = (top: THREE.Vector3) => [new THREE.Vector3(STRIP_X, top.y, top.z), new THREE.Vector3(STRIP_X, top.y, OFF_Z),
  new THREE.Vector3(ONTO.x, top.y, ONTO.z)]
/** (item 1244) a futon laid out, from its pillow's end mark (blender/dorm.py's DormBed, on the mattress's top): item 1674, the owner's set
 * (roasting/bossBed's, laid as UP_FUTON has it: its foot 1.057 along from the mark): its quilt folded at its foot (a third of its 0.74, 0.78
 * across, 12 cm over the mark as folded), its mattress from 0.193 back of the mark to its foot, 0.62 across. (The room's own were 1.0 by 2.0,
 * their quilt from 0.18 to 1.78 along) */
const QUILT_ON = { from: 0.81, to: 1.057, half: 0.39, top: 0.12 }, MATTRESS_ON = { from: -0.193, to: 1.057, half: 0.31 }
/** (item 1674) the quilt's width (its own units: blender/futon.py's FutonKake), to let it out over two */
const KAKE_W = 0.78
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
/** those in their turn this frame (those living in by their place, the owner last): read by the room's frame (its door, its tub's lid,
 * the steam, what's heard); who they are, for the door's tag */
type Bather = { on: boolean; b: BathNow; was: string; who: string; at: THREE.Vector3 }
const BATHERS: Bather[] = [0, 1, 2, 3].map(() => ({ on: false, b: newBathNow(), was: '', who: '', at: new THREE.Vector3() }))
/** (item 1960) as many live in as the lodging has room for (game/staff/lodging's DORM_CAP), the owner's place in BATHERS after theirs */
const LIVE_IN = 3, OWNER_K = LIVE_IN
const NOBODY: readonly Living[] = []
/** (item 1993) one of those hired who doesn't live in, and how fond of the owner */
type Other = Living & { bond: number }
const NO_OTHERS: readonly Other[] = []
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

/** (item 1373) the quilts over those asleep, the blue and the pink: each its print and its collar's white; item 1674: their print on the owner's set's quilt (FutonSet) */
const quiltsOf = (byName: (n: string) => THREE.Material | null) => ['DormFutonBlue', 'DormFutonPink'].map((n) => {
  const print = byName(n), white = byName('DormSheet')
  return print && white ? [print, white] : null
})
/** (item 1960) set off down to work, up here this much longer at the most (s): up off whatever they were at, across and down the stair */
const GONE_S = 12
/** whether one living in is up here now (game/dormLife's upstairs), and how long since they came up the stair (null: up since before, or not) */
function upNow(id: string, open: boolean, off = false) {
  const now = performance.now(), down = DORM_LIFE.downAt.get(id), up = DORM_LIFE.upAt.get(id)
  const downFor = down !== undefined && up === undefined && !off ? (now - down) / 1000 : null
  const upFor = up !== undefined ? (now - up) / 1000 : null
  // (off today: up here all day, resting, or asleep through its small hours; one just up the stair as the shift turned over to the next
  // day's still coming up it)
  // (item 696: his companion down with him by day (GuestBar3D's CompanionAtBar): not up here meanwhile)
  // (item 770: and one down at the bar for an hour with him after hours (CompanionAtBar))
  if ((COMPANION.down && COMPANION.id === id) || (UP_WITH.down && UP_WITH.id === id)) return { here: false, downFor, upFor }
  // (item 1117: come down before the shop opened, to its getting ready: as at work, up here only while still on the way down)
  return { here: off || upstairs(open || PREP_CREW.came.has(id), SHOP.walking.has(id), downFor, GONE_S, up !== undefined), downFor, upFor }
}
/** (each sleeper's futon down: laid as they come to it, the table folded away with it) */
const BEDS_LAID: boolean[] = [false, false, false]
/** (item 1960) who's lain down in theirs, the quilt over them */
const LAIN: boolean[] = [false, false, false]
/** (in development, what each of them is doing up here this frame, to look at from the console: __dormSeen) */
const DORM_SEEN: Record<number, unknown> = {}
/**
 * The television (items 612, 613, the owner's, 2026-11-24: 「二樓有人的時候可以開電視，或是人物在玩switch」「電視大台點，可以互動」): on or off,
 * its channel, when each last changed (performance's seconds), the player's switch that holds (game/dormTv). Kept as the room's gone down
 * from and up to again.
 */
const DORM_TV: TvPicture & { hold: TvHold; wish: boolean } = { on: false, ch: 0, onAt: -1e9, offAt: -1e9, chAt: -1e9, hold: TV_FREE, wish: false }
/** (item 1960) how long it's left on after the last of them to want it (s) */
const TV_LEFT_ON = 14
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
  // (item 1960: a game on it: the next of those)
  if (AT_HOME.match) { consoleNext(); return }
  DORM_TV.ch = nextChannel(DORM_TV.ch)
  DORM_TV.chAt = performance.now() / 1000
  tvChannelSound()
}
const TV_TIP = () => (DORM_TV.on && AT_HOME.match ? { title: '電視', hint: '打電動中｜左鍵關掉' } : DORM_TV.on ? { title: '電視', hint: `第 ${DORM_TV.ch + 1} 台：${TV_LIST[DORM_TV.ch].name.zh}｜左鍵關掉、右鍵換台` } : { title: '電視', hint: '關著｜左鍵打開、右鍵換台' })
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __dormTv: DORM_TV, __dormTvToggle: tvToggle, __dormTvNext: tvNext })
/** a box's UVs laid flat along its x and y (the screen's face: 0 to 1 across, 0 to 1 up) */
function planar(geo: THREE.BufferGeometry) {
  geo.computeBoundingBox()
  const b = geo.boundingBox!, p = geo.attributes.position, uv = new Float32Array(p.count * 2)
  const w = b.max.x - b.min.x || 1, h = b.max.y - b.min.y || 1
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / w; uv[i * 2 + 1] = (p.getY(i) - b.min.y) / h }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
}
/** (item 2015) the light lying across the balcony's glass door, added over what's seen through it (a halo's kind of material, its program): next to nothing all over, a broad streak and a thin one slanting down it */
function sheenTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = '#15191c'; g.fillRect(0, 0, 64, 64)
  g.translate(32, 32); g.rotate(0.62)
  for (const [x, w, a] of [[-11, 17, 0.75], [7, 5, 0.5]] as const) {
    const s = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
    s.addColorStop(0, 'rgba(226,238,244,0)'); s.addColorStop(0.35, `rgba(226,238,244,${a})`); s.addColorStop(0.75, `rgba(226,238,244,${a * 0.8})`); s.addColorStop(1, 'rgba(226,238,244,0)')
    g.fillStyle = s; g.fillRect(x - w / 2, -64, w, 128)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
/** its two leaves, each laid out for that by its z and its y */
function glassUv(geo: THREE.BufferGeometry) {
  geo.computeBoundingBox()
  const b = geo.boundingBox!, p = geo.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getZ(i) - b.min.z) / (b.max.z - b.min.z || 1); uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1) }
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
const TV_GLOW = new THREE.Color(), TV_WHITE = new THREE.Color('#ffffff'), LED_TINT = new THREE.Color()
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __dormSeen: DORM_SEEN })

/** a resident as their figure's drawn: walking, lying asleep, at their handheld game; and what they're doing, for the hint over them (item 1245). (item 1960: how they
 * hold themselves at each thing is game/staff/dormPoses', handed to it each frame) */
// (item 1244: in their yukata after their bath, till they're down the stair to work again; in the tub)
type Pose = { moving: boolean; asleep: boolean; playing: boolean; doing: DormDoing | null; yukata: boolean; soak: boolean }
const POSE_REST: Pose = { moving: false, asleep: false, playing: false, doing: null, yukata: false, soak: false }
/** the pose as it's to be, the one they're in if it's that (none made a frame) */
function poseOf(was: Pose, moving: boolean, asleep: boolean, playing: boolean, doing: DormDoing | null, yukata: boolean, soak: boolean): Pose {
  if (was.moving === moving && was.asleep === asleep && was.playing === playing && was.doing === doing && was.yukata === yukata && was.soak === soak) return was
  return { moving, asleep, playing, doing, yukata, soak }
}
/** (item 1960) those living in, at whatever they do with their time up here (rooms/dorm/homeNow, game/staff/dormHome): on by a frame before any of them's drawn. `offs`
 * a figure each, 1 those off today, 2 (item 1993) those only here for a few hours (no bath of theirs); `going`, those on their way out who live in no more */
const HomeDriver = memo(function HomeDriver({ living, open, offs, going }: { living: readonly Living[]; open: boolean; offs: string; going: readonly Living[] }) {
  const all = useMemo<SitsUp[]>(() => living.map(() => ({ here: false, bath: null })), [living]), off = useMemo(() => living.map(() => ({ from: 0, to: 0 })), [living])
  // (the room looked at anew: the table out till a futon's found laid)
  useLayoutEffect(() => { AT_HOME.table = !DORM_FUTONS.on; AT_HOME.asleep = false }, [])
  const ids = useMemo(() => new Set<string>([OWNER_AT_HOME, ...living.map((m) => m.id), ...going.map((m) => m.id)]), [living, going])
  useFrame((_, dt) => {
    const nowS = smoothMinutes(), ck = getClock(), now = performance.now(), V = HOME_VISIT
    // (how long the player's been looking in on them: the owner's up to them too, by and by (game/staff/ownerVisit))
    if (now - V.eyes > 1200) V.since = now
    V.eyes = now
    // (somebody who doesn't live in any more: whoever they were at something with left to something else, not waiting for them)
    for (const id of onlyThose(AT_HOME.h, ids)) DORM_SAT.delete(id)
    for (let k = 0; k < living.length; k++) {
      const id = living[k].id, isOff = offs[k] !== '0', a = all[k]
      a.here = upNow(id, open, isOff).here
      a.bath = offs[k] === '2' ? null : isOff ? offBath(ck.day, ck.minute, k, off[k]) : bathOf(BATH_NIGHT, id, nowS)
    }
    // (item 2015: anybody up here for the day, their washing out till the evening)
    AT_HOME.stays = offs.includes('1')
    AT_HOME.lodged = AT_HOME.stays || offs.includes('0')
    stepAtHome(dt, nowS, all, NIGHT_WITH.id ? 0 : undefined)
  })
  return null
})
/** (item 1960) which of it one living in is in up here: coming up the stair, about their time in the room (the director's), in their turn in the bath, off to their futon, asleep in
 * it, getting up out of it, off down the stair to work; or not up here */
type ResMode = 'gone' | 'climb' | 'home' | 'bath' | 'toBed' | 'bed' | 'rise' | 'down'
/** each beat of going to bed, from the futon's foot (s): it spread out before them, turned round, back onto it, the quilt drawn up; and of getting up: their eyes open, the quilt
 * pushed back, up off it, turned to it, it rolled up and put away */
const TO_BED = { lay: 1, turn: 0.55, lie: 1.15, cover: 0.9 }, RISE = { eyes: 1.1, quilt: 0.7, up: 1.15, turn: 0.5, roll: 1.1 }
/** told so long before (the clock's minutes) that they're wanted at work or it's their turn in the bath: what they have put away, up off the mat; and the longest anybody's waited for
 * once the light's to go out (s) */
const CALL_MIN = 13, PUT_BY_S = 11
/** when they're to be down at work (the clock's minutes from day 0; none known: never) */
const workAt = (id: string) => (PREP_CREW.came.has(id) ? Infinity : PREP_CREW.at.get(id) ?? LATE_IN.get(id) ?? Infinity)
const STEP_AT: Pt & { yaw: number } = { x: 0, z: 0, yaw: 0 }
/** what a pose of their own is asked for with, outside the director's (the futon laid and rolled up) */
const OWN_IN: PoseIn = { pose: 'lay', t: 0, s: 1, hold: null, seed: 0, r: 0, seat: 3, pt: -1, side: 0, says: false, hears: false, steer: 0, tense: 0, end: 0, ended: 0 }
/** stood, sat on a cushion or lying on the mat (`low` of the way down to it) at (x, z), turned `yaw`: their figure's own place (the room's frame) */
function placeAs(o: THREE.Object3D, x: number, z: number, yaw: number, stance: HomePerson['stance'], low: number, beds: readonly THREE.Vector3[], floor: number) {
  const k = low * low * (3 - 2 * low), lying = stance === 'belly' ? BELLY : stance === 'back' ? BACK : null
  o.position.set(x, floor + Math.max(AT_HOME.table ? footOver(x, z) : 0, overFutons(beds, floor, x, z)) - (stance === 'sit' ? 0.03 * k : 0) + (lying ? lying.lift * FIG_SCALE * k : 0), z)
  o.rotation.set(lying ? lying.tip * k : 0, yaw, 0, 'YXZ')
}
/**
 * One who lives in, up here as the clock and the shop have them (game/dormLife): coming up the stair; about their time in the room (item 1960: rooms/dorm/homeNow has what they're at,
 * where, how they hold themselves; drawn here with what's in their hands); their turn in the bath; to bed all at once as the light goes out, asleep in their futon
 * under a quilt drawn up to the shoulders, up again in the morning; off down the stair as they're wanted at work.
 */
const Resident = memo(function Resident({ m, k, marks, open, quilt, off, guest = false, life, lifeMat, out }: { m: Living; k: number; marks: Marks; open: boolean; quilt: THREE.Material[] | null; off: boolean
  /** (item 1993) here for a few hours, not living in: no turn in the bath */
  guest?: boolean
  life: Life; lifeMat: THREE.Material
  /** (item 1960) living in no more, on their way out: told as they're down the stair */
  out?: (id: string) => void }) {
  const g = useRef<THREE.Group>(null), inner = useRef<THREE.Group>(null), bedG = useRef<THREE.Group>(null)
  /** (item 1769, the owner's 「睡覺得ZZZ不建了」) where their Zz rise as they lie asleep, and whether they're up: as the owner's (OwnerAlone's),
  * the same three letters rising over their head on the pillow; none while they're up, walking, in the bath or not up here */
  const zzG = useRef<THREE.Group>(null), zzNow = useRef(false)
  const [zzUp, setZzUp] = useState(false)
  // (item 2030: of the same print as the room's own, the blue or the pink, put on the cloth of the owner's set by blender/futon.py)
  const print = quilt?.[0].name === 'DormFutonPink' ? 'Pink' : 'Blue'
  /** (item 2030) how she lies the night the owner's beside her (armIn) */
  const inBed = useMemo(() => newPose(), [])
  const [pose, setPose] = useState(POSE_REST)
  /** (item 1960) what their figure's told of how they hold themselves, and what's in their hands */
  const job = useMemo<HomeJob>(() => ({ home: null }), []), own = useMemo(() => newPose(), []), held = useMemo(() => makeHeld(life, lifeMat), [life, lifeMat])
  useLayoutEffect(() => {
    if (inner.current) inner.current.userData = job
    AT_HOME.jobs.set(m.id, job)
    return () => { if (AT_HOME.jobs.get(m.id) === job) AT_HOME.jobs.delete(m.id) }
  }, [job, m.id])
  /** (item 1960) which of it they're in, for how long (s); the way they're on, its length; as they were when they set off (down on a cushion or the mat, how far); which way they're turned;
   * and how long they've been waited for, the light to go out */
  const st = useRef({ mode: null as ResMode | null, t: 0, way: [] as Pt[], len: 0, path: [] as THREE.Vector3[], stance: 'stand' as HomePerson['stance'], low: 0, yaw: 0, wait: 0, laidAt: -1 })
  const bathWay = useRef<BathWay>({ from: 'seat', walk: 1 }), offTurn = useRef({ from: 0, to: 0 })
  useFrame((_, dt) => {
    // (item 1769: none unless this frame finds them lying asleep (below): not while they're in the bath, getting up, not up here)
    zzNow.current = false
    const o = g.current
    if (!o) return
    const s = st.current, A = AT_HOME, H = A.h, floor = marks.top.y, spot = marks.beds[k]
    // (item 1244: their turn in the bath tonight (those off today, theirs of an evening))
    const ck = getClock(), nowS = smoothMinutes()
    const turn = guest ? null : off ? offBath(ck.day, ck.minute, k, offTurn.current) : bathOf(BATH_NIGHT, m.id, nowS)
    const { here, downFor, upFor } = upNow(m.id, open, off)
    const leaving = !!out || !here || downFor !== null, bathing = !!turn && nowS >= turn.from && nowS < turn.to && !leaving
    // (item 1741: whether they could see the owner at the safe (staff/Boss asks rooms/safeWatch): up here and not lying asleep)
    const eye = SAFE_EYES.get(m.id) ?? SAFE_EYES.set(m.id, { sees: false, at: 0 }).get(m.id)!
    eye.at = performance.now(); eye.sees = here && s.mode !== 'bed'
    const go = (mode: ResMode) => { s.mode = mode; s.t = 0; s.wait = 0 }
    /** set off for somewhere from wherever they are, on foot from then on */
    const setOff = (to: Pt, mode: ResMode) => {
      const p = H.who.get(m.id), foot = { x: spot.x, z: spot.z + TWO_STAND }
      s.stance = p?.stance ?? 'stand'; s.low = p ? p.low : 0; s.yaw = p?.yaw ?? s.yaw
      const from = p ?? (s.mode === 'bed' || s.mode === 'toBed' || s.mode === 'rise' ? foot : s.mode === 'bath' ? { x: BATH_AT.front.x, z: BATH_AT.front.z } : STAIR_TOP)
      s.way = (p ? wayOut(H, m.id, to) : null) ?? wayBetween(from, to)
      s.len = lengthOfWay(s.way)
      if (p) leaveHome(H, m.id)
      go(mode)
    }
    // ---- which of it they're in now
    if (s.mode === null) {
      // (the room only now looked at: as they'd be by now, the one just setting foot on the stair on it)
      if (H.who.has(m.id) && (leaving || bathing || A.out)) leaveHome(H, m.id)
      if (leaving) go('gone')
      else if (upFor !== null && upFor < CLIMB_S) go('climb')
      else if (bathing) { s.way = wayBetween({ x: marks.top.x - 0.7, z: marks.top.z }, { x: BATH_AT.front.x, z: BATH_AT.front.z }); s.len = lengthOfWay(s.way); go('bath') }
      else if (A.out) { go('bed'); s.t = 99 }
      else { if (!H.who.has(m.id)) enterHome(H, m.id, k, null, HOME_CTX); go('home') }
    } else if (leaving) { if (s.mode !== 'gone' && s.mode !== 'down') setOff(STAIR_TOP, 'down') }
    else if (s.mode === 'gone' || (s.mode === 'down' && s.t < 0)) go('climb')
    else if (bathing) { if (s.mode !== 'bath') setOff({ x: BATH_AT.front.x, z: BATH_AT.front.z }, 'bath') }
    else if (s.mode === 'bath') {
      const front = { x: BATH_AT.front.x, z: BATH_AT.front.z }
      if (A.out) setOff({ x: spot.x, z: spot.z + TWO_STAND }, 'toBed')
      else { enterHome(H, m.id, k, front, HOME_CTX).yaw = 0; go('home') }
    }
    s.t += dt
    const bt = BATHERS[k]
    bt.on = s.mode === 'bath'
    // (in their yukata from their bath till they're half way down the stair to work, out of sight down its well)
    let yukata = !!turn && nowS >= turn.to
    // (item 1674, the owner's 「員工也是套用老闆的那套標準」: their futon the owner's set (its quilt their own print), spread out as they come to it
    // and its quilt drawn up over them to just under their nose (as far as `cv`; item 2030), let out over the two of them the night he's here and drawn up a little
    // less far (`two`); item 1960: spread out by them (`spread`), rolled up again in the morning (`fold`); item 2030: turned back over itself then (`turned`))
    const fb = bedG.current, fs = RES_BED[k].parts
    let laid = false
    const layAt = (cv: number, spread = 1, fold = 0, turned = 0, two = 0) => {
      if (!fb || !fs) return
      laid = true
      fb.position.set(spot.x, spot.y + UP_FUTON.y, spot.z + UP_FUTON.z)
      fb.rotation.set(0, Math.PI, 0)
      fb.scale.setScalar(UP_FUTON.scale)
      RES_UNDER.heave = TWO_HIGH * two; RES_UNDER.slip = TWO_SLIP * two; RES_UNDER.short = (TWO_SHORT[0] + TWO_SHORT[1] * TWO.armHer + TWO_SHORT[2] * TWO.armHis) * two
      drawFuton(fs, { fold, unroll: spread, cover: cv, turned, pillow: spread * (1 - fold), widen: 1 + (TWO.extra + TWO.extraHer) / (KAKE_W * UP_FUTON.scale) * two,
        shift: -TWO.sd * (TWO.extra - TWO.extraHer) / 2 * two / UP_FUTON.scale }, RES_UNDER)
    }
    /** lying back onto it from stood at its foot, their back to its pillow (`e` 0 stood .. 1 lying), as the owner does onto his (OwnerAlone); the night she's not alone (item 637), over on
     * her half of it, a little turned to him: OwnerBeside */
    const lieBack = (e: number) => {
      const len = 0.95 * FIG_SCALE / 0.823 - RES_ALONG, two = TWO.k * (NIGHT_WITH.id === m.id ? 1 : 0)
      o.position.set(spot.x - TWO.sd * (TWO.side - TWO.over) * two, spot.y + 0.04 + 0.04 * e + lieRise(e), spot.z + len + (TWO_STAND - len) * (1 - e))
      o.rotation.set(-Math.PI / 2 * e, TWO.sd * TWO_ROLL * two, 0, 'XYZ')
    }
    const ownPose = (which: 'lay' | 'roll', t: number, len: number) => { OWN_IN.pose = which; OWN_IN.t = t; OWN_IN.s = len; job.home = homePose(OWN_IN, own) }
    /** along the way they're on, `d` metres in; whether there's any left */
    const walkOn = (d: number) => {
      stepAlong(s.way, s.len, Math.min(d, s.len), STEP_AT)
      s.yaw += wrapPi(STEP_AT.yaw - s.yaw) * Math.min(1, dt * 9)
      placeAs(o, STEP_AT.x, STEP_AT.z, s.yaw, 'stand', 0, marks.beds, floor)
      return d < s.len
    }
    /** up off wherever they were first; how long that took of `t`, and whether they're still at it */
    const upFirst = () => { const len = s.stance === 'stand' ? 0 : UP_S[s.stance] * s.low; if (s.t < len) placeAs(o, s.way[0].x, s.way[0].z, s.yaw, s.stance, s.low * (1 - s.t / len), marks.beds, floor); return len }
    let moving = false, asleep = false, playing = false, soak = false, shown = true, doing: DormDoing | null = null, person: HomePerson | null = null
    if (s.mode !== 'home') { job.home = null; job.face = undefined }
    switch (s.mode) {
      case 'gone': shown = false; break
      case 'climb': case 'down': {
        // (on the stair: from its foot, out of sight down the well, up to its head, rising a step at a time; down it, across to its head first)
        let c = s.t / CLIMB_S
        if (s.mode === 'down') {
          const lead = upFirst(), walk = s.len / WALK_MPS
          if (s.t < lead) { doing = 'down'; break }
          if (s.t < lead + walk) { walkOn((s.t - lead) * WALK_MPS); moving = true; doing = 'down'; break }
          c = 1 - (s.t - lead - walk) / CLIMB_S
          if (c <= 0) { go('gone'); shown = false; out?.(m.id); break }
          if (c < 0.55) yukata = false
        } else if (c >= 1) {
          if (A.out) setOff({ x: spot.x, z: spot.z + TWO_STAND }, 'toBed')
          else { enterHome(H, m.id, k, STAIR_TOP, HOME_CTX).yaw = s.yaw; go('home') }
          c = 1
        }
        AT.copy(marks.foot).lerp(marks.top, c)
        o.position.set(AT.x, marks.foot.y + (marks.top.y - marks.foot.y) * stepped(c), AT.z)
        DIR.copy(marks.top).sub(marks.foot)
        if (leaving) DIR.negate()
        s.yaw = Math.atan2(DIR.x, DIR.z)
        o.rotation.set(0, s.yaw, 0, 'YXZ')
        moving = true; doing = leaving ? 'down' : 'up'
        break
      }
      case 'bath': {
        // ---- (item 1244) in their turn: drawn through it, beat by beat (game/dormBath), nothing else of theirs
        const w = bathWay.current
        w.walk = s.len
        const b = bathBeat(nowS - turn!.from, turn!.to - turn!.from, w, bt.b)
        bt.who = SPEAKERS.get(m.id) ?? '員工'
        if (s.path.length !== 1) s.path = [new THREE.Vector3()]
        s.path[0].set(s.way[0].x, floor, s.way[0].z)
        if (b.phase === 'rise') placeAs(o, s.way[0].x, s.way[0].z, s.yaw, s.stance, s.low * (1 - b.k), marks.beds, floor)
        else if (b.phase === 'walk') { walkOn(b.k * s.len); moving = true }
        else {
          bathPlace(b, s.path, WATER_Y + CHIN_OVER - CREW_CHIN * FIG_SCALE, AT, DIR, -SIDE_ON)
          o.position.copy(AT)
          o.position.y += BEAT.bob
          o.rotation.set(0, BEAT.yaw, 0, 'YXZ')
          s.yaw = BEAT.yaw
          shown = BEAT.shown; moving = BEAT.moving; soak = BEAT.soak
        }
        bt.at.copy(o.position)
        yukata = inYukata(b); doing = soak ? 'soak' : 'bath'
        break
      }
      case 'home': {
        const p = person = H.who.get(m.id) ?? enterHome(H, m.id, k, STAIR_TOP, HOME_CTX)
        // (wanted shortly: what they're at put by)
        const bathIn = turn ? turn.from - nowS : Infinity, workIn = off ? Infinity : workAt(m.id) - nowS
        callAway(H, m.id, A.out || (bathIn > 0 && bathIn < CALL_MIN) || (workIn > -3 && workIn < CALL_MIN))
        // (the light to go out: once they've put by what they had, one after the other)
        if (A.out) { s.wait += dt; if (s.wait > k * 0.9 && ((!p.act && !p.way && !p.hold) || s.wait > PUT_BY_S)) { setOff({ x: spot.x, z: spot.z + TWO_STAND }, 'toBed'); break } }
        placeAs(o, p.x, p.z, p.yaw, p.stance, p.low, marks.beds, floor)
        s.yaw = p.yaw
        moving = p.moving
        const at = !p.way && p.low >= 1 && !!p.beats[p.n]?.main
        playing = at && p.act === 'handheld'
        doing = !p.act ? 'idle' : p.act === 'tv' ? 'watch' : p.call ? 'call' : p.act
        zzNow.current = at && p.act === 'nap'
        break
      }
      case 'toBed': {
        const lead = upFirst(), walk = s.len / WALK_MPS
        let u = s.t - lead
        doing = 'bed'
        if (u < 0) break
        if (u < walk) { walkOn(u * WALK_MPS); moving = true; break }
        u -= walk
        const foot = s.way.at(-1)!
        if (u < TO_BED.lay) {
          // (turned to where it goes, spread out along it from its foot)
          s.yaw += wrapPi(Math.PI - s.yaw) * Math.min(1, dt * 10)
          placeAs(o, foot.x, foot.z, s.yaw, 'stand', 0, [], floor)
          ownPose('lay', u, TO_BED.lay)
          if (u > 0.2) layAt(0, THREE.MathUtils.smoothstep(u, 0.2 * TO_BED.lay, 0.8 * TO_BED.lay))
          break
        }
        u -= TO_BED.lay
        if (u < TO_BED.turn) { s.yaw = turnFrom(Math.PI, 0, u / TO_BED.turn); placeAs(o, foot.x, foot.z, s.yaw, 'stand', 0, [], floor); layAt(0); break }
        u -= TO_BED.turn
        s.yaw = 0
        lieBack(THREE.MathUtils.smoothstep(u, 0, TO_BED.lie))
        const cv = THREE.MathUtils.smoothstep(u, TO_BED.lie * 0.75, TO_BED.lie + TO_BED.cover)
        layAt(cv)
        if (u > TO_BED.lie) job.face = 'half'
        if (cv >= 1) go('bed')
        break
      }
      case 'bed': {
        lieBack(1)
        // (over the two of them it's let out wider (the owner's broad: at its own size his shoulder and arm came out at its side, as item 631's
        // did through his own), only toward his side, as far as there's room (the next futon, the wall, the stair's well), and drawn up a
        // little less far; item 1674: her futon the owner's set, turned about (its x the room's -x))
        const two = NIGHT_WITH.id === m.id && TWO.k > 0 ? TWO.k : 0
        layAt(1, 1, 0, 1, two)
        // (item 2030: lying still beside him, not rolling to and fro as they do alone (her cheek came out of it), and with no room to let it out on her side, that arm in along her)
        if (two > 0) job.home = armIn(inBed, TWO.sd > 0 ? -1 : 1, two * TWO.armHer)
        asleep = true
        zzNow.current = true
        // (up in the morning each in their own time)
        if (!A.out && (dormDoing(ck.minute) !== 'sleep' && (ck.minute >= SLEEP_TO + WAKE_SPREAD * unit(m.id, 'wake') || ck.minute < SLEEP_TO))) go('rise')
        break
      }
      case 'rise': {
        let u = s.t
        const foot = { x: spot.x, z: spot.z + TWO_STAND }
        doing = 'woke'
        job.face = u < 0.5 ? 'blink' : 'tired'
        if (u < RISE.eyes) { lieBack(1); layAt(1, 1, 0, 1); break }
        u -= RISE.eyes
        if (u < RISE.quilt) { lieBack(1); layAt(1 - THREE.MathUtils.smoothstep(u, 0, RISE.quilt), 1, 0, 1); break }
        u -= RISE.quilt
        if (u < RISE.up) { lieBack(1 - THREE.MathUtils.smoothstep(u, 0, RISE.up)); layAt(0); break }
        u -= RISE.up
        if (u < RISE.turn) { s.yaw = turnFrom(0, Math.PI, u / RISE.turn); placeAs(o, foot.x, foot.z, s.yaw, 'stand', 0, [], floor); layAt(0); break }
        u -= RISE.turn
        placeAs(o, foot.x, foot.z, Math.PI, 'stand', 0, [], floor)
        if (u < RISE.roll) { ownPose('roll', u, RISE.roll); layAt(0, 1, THREE.MathUtils.smoothstep(u, 0.15 * RISE.roll, 0.8 * RISE.roll)); break }
        wakeHome(H, m.id, k, { ...foot, yaw: Math.PI }, HOME_CTX)
        go('home')
        break
      }
    }
    if (fb && fb.visible !== laid) fb.visible = laid
    BEDS_LAID[k] = laid
    LAIN[k] = s.mode === 'bed'
    A.here[k] = shown
    if (o.visible !== shown) o.visible = shown
    if (shown && s.mode !== 'home' && o.position.z > -1.3) walkerAt(m.id, o.position.x, o.position.z)
    // (item 1684: awake and near enough for a word, since when (app/domains/dormTalk has two of them talk); item 1960: whatever they're at, but on their way or at the vacuum)
    if (person && canTalk(person)) { if (!DORM_SAT.has(m.id)) DORM_SAT.set(m.id, performance.now()) } else DORM_SAT.delete(m.id)
    held.draw(person, job.home, job.homeBody, k)
    // (item 1769: their Zz over their head, wherever it is: up off their figure's feet along it as it lies (OwnerAlone's for the owner,
    // his 0.8 of his figure's height; theirs 2 % shorter))
    if (zzG.current) {
      const hd = 0.8 * FIG_SCALE, down = hd * Math.sin(o.rotation.x), yaw = o.rotation.order === 'YXZ' ? o.rotation.y : 0
      zzG.current.position.set(o.position.x + down * Math.sin(yaw), o.position.y + hd * Math.cos(o.rotation.x) + 0.3, o.position.z + down * Math.cos(yaw))
    }
    if (import.meta.env.DEV) DORM_SEEN[k] = { id: m.id, mode: s.mode, t: +s.t.toFixed(2), act: person?.act ?? null, n: person?.n, low: person?.low, stance: person?.stance, hold: person?.hold ?? null, due: person?.due, x: +o.position.x.toFixed(3), y: +o.position.y.toFixed(3), z: +o.position.z.toFixed(3), yaw: +s.yaw.toFixed(2), upFor, downFor }
    const want = poseOf(pose, moving, asleep, playing, doing, yukata, soak)
    if (want !== pose) setPose(want)
  })
  // (item 1769: their Zz up or down as the frame above found them, after it: its every way out of the frame leaves them down)
  useFrame(() => { if (zzNow.current !== zzUp) setZzUp(zzNow.current) })
  return (
    <>
      <group ref={g} visible={false}>
        <group ref={inner} scale={FIG_SCALE}>
          {/* (off duty up here: nothing of the shop's in their hands, item 797) */}
          {/* (item 1244: in the tub, eyes half shut, content) */}
          <StaffFigure id={m.id} role={m.role} look={m.look} moving={pose.moving} face={pose.asleep ? 'blink' : pose.soak ? 'half' : undefined}
            playing={pose.playing} offDuty asleep={pose.asleep} upstairs={pose.doing} yukata={pose.yukata} />
          <primitive object={held.root} />
        </group>
      </group>
      <group ref={bedG} name={`resident-futon-${k}`} visible={false}><Suspense fallback={null}><FutonSet into={RES_BED[k]} id={`resident${k}`} print={print} over={OVER_STAFF} /></Suspense></group>
      {/* (item 1769: asleep, their Zz rising over their head as the owner's do) */}
      <group ref={zzG} name={`resident-zz-${k}`}>
        {zzUp && !getEdit().on && (
          <Html center zIndexRange={zr(20, 10)} style={NO_POINTER}>
            <span className="boss-zz" aria-hidden="true"><i>Z</i><i>z</i><i>z</i></span>
          </Html>
        )}
      </group>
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
 * it; at its own width his shoulder and arm came out at its side, as item 631's did through his own), drawn up to just under both their noses (item
 * 2030; it was to their chests); its hems hanging short of the mattress either side (of how high it is: TWO_SHORT), over two; the more so with no room to let it
 * out past her (three futons side by side: her arm came out through it), and more again with none past him; and it's that much higher over the two of them (TWO_HIGH: her cheek came out at its side) */
const TWO_EXTRA = 0.36, TWO_HIGH = 0.018, TWO_SLIP = 0.017, TWO_SHORT = [0.15, 0.2, 0.15] as const
/** (item 2030) how much further up beside her he lies than flat on his back from the same place as she does, for their noses to be side by side: the quilt's edge was over his */
const TWO_ALONG = 0.08
/** and on her side, as she's moved over toward its edge: as far again, if there's room (her hand came out at its edge; item 1674: the
 * owner's quilt up here is 13 cm narrower a side than the old one (0.78 to 1.04), and at 0.12 her hand came out again: 0.25 puts its
 * edge back where it was) */
const TWO_EXTRA_HER = 0.25
/** how far each is from the futon's middle: apart as the quilt's let out, closer where it can't be */
const TWO_SIDE = [0.14, 0.19] as const
/** how far over to her half she is (0..1, eased as he comes and goes); the side he's on (+1 her right, the room's +x), how far each lies
 * from the futon's middle, how much the quilt's let out his way, how far both are over his way for want of room on hers, how far in along them
 * their outer arms lie (bedFit): the residents read it */
const TWO = { k: 0, sd: 1, side: 0.19, extra: TWO_EXTRA, extraHer: TWO_EXTRA_HER, over: 0, lack: 0, armHer: 0, armHis: 0 }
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
/** (item 1960) three of them living in: their futons side by side, a hand's breadth apart, a little further out from the television's stand; hers the last, by the stair's
 * well, the night the owner's with her (as much room beside it as there is); two or fewer, where the room's marks have them */
const THREE_BEDS = { x: [-1.38, -0.575, 0.23], z: -0.5 }, TWO_BEDS = { x: [-1.12, 0.02, 0.23], z: -0.55 }
function layBeds(marks: Marks, living: readonly Living[]) {
  const by = living.length > 2 ? THREE_BEDS : TWO_BEDS, her = living.length > 2 ? living.findIndex((m) => m.id === NIGHT_WITH.id) : -1
  for (let k = 0; k < marks.beds.length; k++) {
    const at = her >= 0 ? (k === her ? 2 : k === 2 ? her : k) : k
    marks.beds[k].x = by.x[at]; marks.beds[k].z = by.z
  }
}
/** the room's own warmth (its toon materials' glow) and the lamp's shade, by day and on the night he's up here (item 637) */
const ROOM_GLOW = new THREE.Color('#2a1f14'), ROOM_GLOW_TWO = new THREE.Color('#42261f')
const SHADE = new THREE.Color('#ffe6b8'), SHADE_TWO = new THREE.Color('#ffc9a0')
/** (item 1960) the shade with no light in it, by the part of the day */
const SHADE_OFF: Record<string, THREE.Color> = { dawn: new THREE.Color('#a9998a'), day: new THREE.Color('#e9dcc0'), dusk: new THREE.Color('#9c8468'), night: new THREE.Color('#4b4238') }
const OwnerBeside = memo(function OwnerBeside({ living, marks, mats, wallX }: { living: readonly Living[]; marks: Marks; mats: THREE.Material[]; wallX: number }) {
  const g = useRef<THREE.Group>(null), hearts = useRef<THREE.Group>(null)
  // (item 2030: his moustache pressed down under the quilt, as in his own bed)
  const st = useRef({ k: 0, shown: false, warm: -1, tache: undefined as THREE.Object3D | undefined, tacheY: 0, tacheZ: 0, tacheAt: newTache(), hands: [] as (THREE.Object3D | undefined)[] })
  useFrame(({ camera }, dt) => {
    const o = g.current, hs = hearts.current
    if (!o || !hs) return
    const k = NIGHT_WITH.up && NIGHT_WITH.id ? living.findIndex((m) => m.id === NIGHT_WITH.id) : -1
    // (item 1244: from his bath, once he's across the room to her and she's lain down)
    const on = k >= 0 && dormDoing(getClock().minute) === 'sleep' && LAIN[k] && !OWNER_UP.walking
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
        if ((t as THREE.MeshToonMaterial).emissive) (t as THREE.MeshToonMaterial).emissive.copy(ROOM_GLOW).lerp(ROOM_GLOW_TWO, TWO.k)
      }
    }
    if (!shown || k < 0) return
    // (which side of her he's on, and how much the quilt can be let out that way: the room either side of her futon, short of the wall
    // (the closet's shell), the stair's well, and the next futon if it's laid)
    const spot = marks.beds[k]
    Object.assign(TWO, bedFit(spot.x, KAKE_W * UP_FUTON.scale / 2, wallX, STAIR.x - STAIR.w / 2, marks.beds.filter((_, j) => j !== k).map((b, j) => ({ x: b.x, laid: BEDS_LAID[j >= k ? j + 1 : j] })),
      { most: TWO_EXTRA, her: TWO_EXTRA_HER, side: TWO_SIDE }))
    // (on her futon's other half, lying as she does, turned a little to her; as he comes in under the quilt, a little low, rising to it)
    const len = 0.95 * BOSS_FIG / 0.823 - TWO_ALONG
    // (item 1244: come across the room from his bath (OwnerBath), stood at its foot turned from it: back he lies onto it, sliding up it
    // under the quilt as it's lifted over the two of them, his head to the pillow (no way round to its pillow's end: the chest and the
    // television's stand are 11 and 15 cm from it); the night he came straight up (item 637), there already)
    const lie = BOSS_BATH.up && BOSS_BATH.then === 'her' ? THREE.MathUtils.smoothstep(s.k, 0, 0.6) : 1
    // (stood on its quilt to begin with, as he came onto it: down onto the mattress under it as he lies back)
    // (item 2030: as high as she lies, his face as far out of it as hers: it was 4 cm lower, his nose under the quilt's edge)
    o.position.set(spot.x + TWO.sd * (TWO.side + TWO.over), spot.y + 0.04 + 0.04 * lie - 0.04 * (1 - TWO.k) + lieRise(lie), spot.z + len + (TWO_STAND - len) * (1 - lie))
    o.rotation.set(-Math.PI / 2 * lie, -TWO.sd * TWO_ROLL * lie, 0)
    if (!s.tache && (s.tache = o.getObjectByName('BossMoustache'))) { s.tacheY = s.tache.position.y; s.tacheZ = s.tache.position.z }
    if (s.tache) { s.tache.position.y = s.tacheY; s.tache.position.z = s.tacheZ; pressTache(s.tache, s.tacheAt, lie > 0.9 && TWO.k > 0.6 ? TWO_SLIP : Infinity, dt) }
    // (and his outer arm in along him, as hers is, with no room on his side either (his hands' parts rest at nothing, their shapes where they hang))
    if (!s.hands.length && s.tache) s.hands = [o.getObjectByName('BossHandL'), o.getObjectByName('BossHandR')]
    s.hands.forEach((h, i) => {
      const sd = i ? 1 : -1, k = sd === TWO.sd ? TWO.armHis * lie : 0
      h?.position.set(-sd * ARM_IN.x * k, 0, -ARM_IN.z * k); reachArm(h, k)
    })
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
// (item 1674: off the foot of the owner's set (at 1.057: UP_FUTON's z), 18 cm out on the floor, clear of its folded quilt (overFutons'
// step up onto it begins 16 cm out); 1.6 it was, on the room's quilt, which ran to 1.78)
const TWO_STAND = 1.24
/** (item 1674) how far over the mark he is as he lies back from standing off its foot (`lie` 0 stood on the floor .. 1 lying on it): from the
 * floor (UP_FUTON's y) up onto the mattress, and as soon as he's leant back over it, ARC_LIFT more on the way down (his back's arc swings
 * under where his feet were: lowered only as the floor's height, he went 17 cm into the mattress halfway down) */
const ARC_LIFT = 0.2
const lieRise = (lie: number) => (UP_FUTON.y - 0.04 + ARC_LIFT * THREE.MathUtils.smoothstep(lie, 0, 0.12)) * (1 - lie)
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
    const o = g.current, b = body.current, bt = BATHERS[OWNER_K]
    bt.on = false
    OWNER_UP.walking = false
    if (!o || !b) return
    const nowS = smoothMinutes(), slot = BOSS_BATH.up ? bathOf(BATH_NIGHT, OWNER_BATH, nowS) : null
    let shown = false, moving = false, yaw = 0, soaking = false, bob = 0
    if (slot && nowS < slot.to) {
      // (his turn: from his foot on the stair to its end)
      const from = Math.min(BOSS_BATH.upMin, nowS)
      // (item 1557: to a futon up here after it, hers or the free one (OwnerAlone's): out of its door as to hers, not back to the stair)
      const beat = bathBeat(nowS - from, slot.to - from, BOSS_BATH.then === 'bed' ? ways.bed : ways.her, bt.b)
      bathPlace(beat, ways.there, WATER_Y + CHIN_OVER - BOSS_CHIN * BOSS_FIG, AT, DIR, SIDE_ON, ways.stair)
      o.position.copy(AT)
      yaw = Number.isNaN(BEAT.yaw) ? 0 : BEAT.yaw
      shown = BEAT.shown; moving = BEAT.moving; soaking = BEAT.soak; bob = BEAT.bob
      bt.on = true; bt.who = SPEAKERS.get('owner') ?? '老闆'; bt.at.copy(AT)
      OWNER_UP.walking = true
      // (in his own yukata from out of the tub on: the room's figure of him and the shop's dressed as one)
      setBossYukata(inYukata(beat))
      if (import.meta.env.DEV) DORM_SEEN[OWNER_K] = { id: 'owner', bath: beat.phase, k: +beat.k.toFixed(2), x: +AT.x.toFixed(3), y: +AT.y.toFixed(3), z: +AT.z.toFixed(3), shown }
    } else if (slot && ((BOSS_BATH.then === 'her' && NIGHT_WITH.up && NIGHT_WITH.id) || (BOSS_BATH.then === 'up' && DORM_FUTONS.on && DORM_FUTONS.k >= 0))) {
      // (item 1557: or to the room's free futon, alone (OwnerAlone lays him down on it): to its foot's middle)
      const alone = BOSS_BATH.then === 'up'
      const k = alone ? DORM_FUTONS.k : living.findIndex((m) => m.id === NIGHT_WITH.id)
      if (k >= 0) {
        const s = st.current, key = alone ? `up:${DORM_FUTONS.at}:${k}` : `${NIGHT_WITH.day}:${k}`, spot = marks.beds[k]
        if (s.key !== key) {
          // (his side of her futon as OwnerBeside will have it, worked out once as he sets off: round past the stair's head, along past the
          // futons' feet, and up to its foot)
          const fit = alone ? null : bedFit(spot.x, KAKE_W * UP_FUTON.scale / 2, wallX, STAIR.x - STAIR.w / 2, marks.beds.filter((_, j) => j !== k).map((bd, j) => ({ x: bd.x, laid: BEDS_LAID[j >= k ? j + 1 : j] })),
            { most: TWO_EXTRA, her: TWO_EXTRA_HER, side: TWO_SIDE })
          const x = fit ? spot.x + fit.sd * (fit.side + fit.over) : spot.x, y = marks.top.y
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
        // (OwnerBeside's from there, once she's lain down; item 1557: OwnerAlone's, his own laid as he comes within 30 cm of it)
        if (alone) BEDS_LAID[k] = a.phase === 'there' || Math.max(intoQuilt(spot, AT.x, AT.z), intoMattress(spot, AT.x, AT.z)) > -0.3
        OWNER_UP.walking = a.phase !== 'there' || !(alone ? BEDS_LAID[k] : LAIN[k])
        shown = OWNER_UP.walking
        if (import.meta.env.DEV) DORM_SEEN[OWNER_K] = { id: 'owner', toHer: a.phase, k: +a.k.toFixed(2), x: +AT.x.toFixed(3), y: +AT.y.toFixed(3), z: +AT.z.toFixed(3), shown }
      }
    }
    if (o.visible !== shown) o.visible = shown
    // (item 1960: those about in the room go round him)
    if (shown && o.position.z > -1.3) walkerAt('owner-bath', o.position.x, o.position.z)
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
/**
 * (item 1639, the owner's 「下班後老闆會把錢都收走不會留，這邊要做改動，都會把錢拿到2樓保險箱」) the owner up here with the night's money: Boss
 * walked him home from the till and through the staff's door (bar's SAFE_TRIP, `t` from his foot on the stair): up it with his bank bag in
 * his right hand, along behind the futons' heads to the safe's front corner, turned to it; down on his haunches before it (bent at his waist,
 * his hips folded under him, as by the cat downstairs), the dial spun to its number and the door pulled open, the bag put in and let go
 * of inside, the door pushed to and the dial spun off; up, and back the way he came and down the stair (game/staff/safeTrip's beats). The
 * books' place for the money moves as he lets go of the bag (Boss's: TILL_CASH.box); nothing's booked by it.
 */
// (his way to it, measured (tests/e2e/_safe1639pose.mjs outside git): the television's stand x 0.12 to 0.82 out to z -0.95, the futons' (the
// owner's set) from z -0.743 (their pillows to -0.494), the cushion behind the table x -0.70 to -0.16, z -0.91 to -0.33, 7 cm high. With the
// right-hand futon put away, straight across the tatami from the stair's head clear of the stand and the table's cushions, to kneel on that
// cushion off the safe's front right corner, turned to its door; with it laid, round by the futons' feet as those living in go (toFutons)
// and up between the two)
const SAFE_AT = {
  /** where he kneels (the room's frame: on the cushion's middle left, his body clear of the left futon's mattress) and the safe's door's
   * middle he's turned to */
  stand: new THREE.Vector3(-0.5, 0.055, -0.7), face: new THREE.Vector3(-0.97, 0.055, -0.95),
  /** how far its door swings open (rad, about its hinge): out over the mats; or, the futon before it laid, short of its pillow (whose
   * corner the door's edge meets at 1.0) */
  open: 1.7, openLaid: 0.85,
  /** (item 2013) how far its lever's turned over as it's thrown (rad) */
  lever: 0.95,
  /** his lean at his waist and how much of his hips' height he gives up, down on his haunches (as by the cat: CAT_LEAN, CAT_SQUAT) */
  lean: 0.42, squat: 0.3,
  /** where his mittens go (the room's frame; their middles, off the steel by half a mitten): the dial, the handle (the door's own frame,
   * from its hinge: it moves with it), into the safe past its door's line with the bag (its dark), and the bag held before his belly */
  dial: new THREE.Vector3(-0.97, 0.45, -0.86), handle: new THREE.Vector3(0.275, -0.05, 0.075), into: new THREE.Vector3(-0.97, 0.3, -0.99),
}
/** the cushion he kneels on (blender/dorm.py's DormZabuton2), its top */
const SAFE_CUSHION = { x0: -0.7, x1: -0.16, z0: -0.91, z1: -0.33, top: 0.07 }
const onCushion = (x: number, z: number) => SAFE_CUSHION.top * THREE.MathUtils.smoothstep(Math.min(x - SAFE_CUSHION.x0, SAFE_CUSHION.x1 - x, z - SAFE_CUSHION.z0, SAFE_CUSHION.z1 - z), -0.16, -0.06)
const SAFE_NOW: SafeNow = { phase: 'climb', k: 0 }
/** the bag's middle from his mitten's (his figure's units): under it, a little out before it */
const SAFE_BAG = new THREE.Vector3(0, -0.07, 0.03)
const SAFE_W = new THREE.Vector3(), SAFE_T = new THREE.Vector3(), SAFE_U = new THREE.Vector3(), SAFE_V = new THREE.Vector3()
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __safeAt: SAFE_AT })
type SafeParts = { hr?: THREE.Object3D; hl?: THREE.Object3D; hips?: THREE.Object3D; hr0: THREE.Vector3; hl0: THREE.Vector3; hipJ: THREE.Vector3 }
/** the safe's own parts that move or come and go (blender/dormsafe.py's nodes) */
type SafeNodes = { door: THREE.Object3D | null; dial: THREE.Object3D | null; lever: THREE.Object3D | null; cash: THREE.Object3D | null }
/** (item 2013) opened by a click to look into: how long since (s), counted back as it's shut */
const SAFE_LOOK = { t: 0 }, SAFE_SHUT = lookAt(0)
const OwnerSafe = memo(function OwnerSafe({ marks, safe: { door, dial, lever, cash } }: { marks: Marks; safe: SafeNodes }) {
  const g = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), bag = useRef<THREE.Group>(null)
  const st = useRef({ ph: 0, parts: null as SafeParts | null, was: '' as string, latched: false, round: false })
  const ways = useMemo(() => {
    const top = marks.top, y = top.y, at = SAFE_AT.stand
    const mk = (pts: THREE.Vector3[]) => {
      const w = [top, ...pts, at], n = w.length
      return { w, back: w.slice().reverse(), len: lengthOf(w), walkYaw: Math.atan2(w[n - 1].x - w[n - 2].x, w[n - 1].z - w[n - 2].z) }
    }
    return {
      straight: mk([new THREE.Vector3(0.45, y, -0.55)]),
      round: mk([...toFutons(top), new THREE.Vector3(-0.55, y, ONTO.z), new THREE.Vector3(-0.55, y, -0.3)]),
      faceYaw: Math.atan2(SAFE_AT.face.x - at.x, SAFE_AT.face.z - at.z),
    }
  }, [marks])
  // (gone down from with it open: shut)
  useEffect(() => () => { shutSafe(); SAFE_LOOK.t = 0 }, [])
  useFrame((_, dt) => {
    const o = g.current, b = body.current, bg = bag.current, s = st.current, room = o?.parent
    if (!o || !b || !bg || !room) return
    const on = SAFE_TRIP.on && performance.now() - SAFE_TRIP.at < 2000
    // (his way chosen as he sets foot on the stair, by whether the right-hand futon's laid then; how far it is, for Boss's beats)
    if (on && !s.latched) { s.latched = true; s.round = BEDS_LAID[1] }
    if (!on) s.latched = false
    const way = s.round ? ways.round : ways.straight
    if (on) SAFE_TRIP.walk = way.len
    const bt = on ? safeBeat(SAFE_TRIP.t, way.len, SAFE_NOW) : null
    const shown = !!bt && bt.phase !== 'done'
    if (o.visible !== shown) o.visible = shown
    // (item 2013: opened by a click to look into: its dial, its lever, its door, then what's in it (ui/panels/SafeBox); that put away, back the way it came; heard
    // as each goes, unless the owner's at it himself)
    const lk = SAFE_LOOK, want = safeNow().step !== 'shut', from = lk.t, his = shown && reachOf(bt!) > 0
    if (want || lk.t > 0) {
      lk.t = Math.min(LOOK_S, Math.max(0, lk.t + Math.min(dt, 0.1) * (want ? 1 : -1.3)))
      if (!his && door) {
        const past = (k: number) => (from < k * LOOK_S) !== (lk.t < k * LOOK_S), at = door.getWorldPosition(SAFE_W)
        if (want && from === 0) safeDialSound(at)
        if (past(0.44)) latchSound(at)
        if (past(0.57)) coolerDoorSound(want, heard(at).near * (want ? 0.8 : 1), true)
      }
      if (want && lk.t > LOOK_S * 0.94) safeOpened()
    }
    const peek = lk.t > 0 ? lookAt(lk.t) : SAFE_SHUT
    // (the door and the dial as they are: shut, its number off, with nobody at it)
    const ajar = Math.max(peek.door, bt ? doorOf(bt) : 0), open = ajar * (BEDS_LAID[0] ? SAFE_AT.openLaid : SAFE_AT.open)
    if (door && door.rotation.y !== -open) { door.rotation.y = -open; door.updateWorldMatrix(false, true) }
    const turn = (his ? dialOf(bt!) : peek.dial) * Math.PI * 2
    if (dial && dial.rotation.z !== -turn) dial.rotation.z = -turn
    const thrown = Math.max(peek.lever, bt ? leverOf(bt) : 0) * SAFE_AT.lever
    if (lever && lever.rotation.z !== thrown) lever.rotation.z = thrown
    // (what's in it as it stands open: the notes on its shelf while there's any, the panel's figure)
    if (ajar > 0) {
      const has = safeHas()
      if (cash && cash.visible !== has > 0) cash.visible = has > 0
      if (want) safeHeld(has)
    }
    if (!bt || !shown) { s.was = ''; return }
    // (heard where it is: the door's seal let go and its knock home, the bolt thrown as it's locked)
    // (item 1741: going back over it, one come in on him: its door knocked home as it comes back shut (open played backward), none of the
    // opening's sound)
    if (bt.phase !== s.was) {
      const at = door ? door.getWorldPosition(SAFE_W) : o.getWorldPosition(SAFE_W), rw = SAFE_TRIP.back === 1
      if (bt.phase === 'open' && !rw) coolerDoorSound(true, heard(at).near * 0.8, true)
      else if (bt.phase === 'shut' || (rw && bt.phase === 'unlock' && s.was === 'open')) coolerDoorSound(false, heard(at).near, true)
      s.was = bt.phase
    }
    if (bt.phase === 'lock' && bt.k > 0.7 && s.ph >= 0) { latchSound(o.getWorldPosition(SAFE_W)); s.ph = -1 }
    if (bt.phase !== 'lock' && s.ph < 0) s.ph = 0
    const pr = s.parts ??= (() => {
      const hr = b.getObjectByName('BossHandR') ?? undefined, hl = b.getObjectByName('BossHandL') ?? undefined, hips = b.getObjectByName('BossHips') ?? undefined
      const hipJ = new THREE.Vector3()
      if (hips?.parent) { hips.parent.updateMatrix(); hipJ.copy(hips.position).applyMatrix4(hips.parent.matrix) }
      // (the bag in his right mitten, held by its end, hanging under it)
      if (hr) { hr.add(bg); bg.position.copy(HAND_HANG_R).add(SAFE_BAG) }
      return { hr, hl, hips, hipJ, hr0: hr ? hr.position.clone() : new THREE.Vector3(), hl0: hl ? hl.position.clone() : new THREE.Vector3() }
    })()
    let yaw = ways.faceYaw, moving = false
    const k = bt.k
    switch (bt.phase) {
      case 'climb': case 'down': {
        const c = bt.phase === 'climb' ? k : 1 - k
        AT.copy(marks.foot).lerp(marks.top, c)
        AT.y = marks.foot.y + (marks.top.y - marks.foot.y) * stepped(c)
        DIR.copy(marks.top).sub(marks.foot)
        if (bt.phase === 'down') DIR.negate()
        yaw = Math.atan2(DIR.x, DIR.z); moving = true
        break
      }
      case 'walk': along(way.w, k, AT, DIR); yaw = Math.atan2(DIR.x, DIR.z); moving = true; break
      // (turned round from the safe as he sets off back)
      case 'back': along(way.back, k, AT, DIR); yaw = turnFrom(ways.faceYaw + Math.PI, Math.atan2(DIR.x, DIR.z), Math.min(1, k * 6) * 0.999 + 0.001); moving = true; break
      case 'turn': AT.copy(SAFE_AT.stand); yaw = turnFrom(way.walkYaw, ways.faceYaw, k); break
      default: AT.copy(SAFE_AT.stand)
    }
    // (on the floor, up onto a futon's quilt where his way's over one laid out, and onto the cushion he kneels on)
    if (bt.phase !== 'climb' && bt.phase !== 'down') AT.y = marks.top.y + Math.max(overFutons(marks.beds, marks.top.y, AT.x, AT.z), onCushion(AT.x, AT.z))
    o.position.copy(AT)
    walkerAt('owner-safe', AT.x, AT.z)
    o.rotation.set(0, yaw, 0)
    if (moving) s.ph = Math.max(0, s.ph) + dt * STEPS_S
    const ph = Math.max(0, s.ph)
    b.position.set(0, moving ? Math.abs(Math.sin(ph * Math.PI)) * 0.035 : 0, 0)
    b.rotation.set(moving ? 0.09 : 0, 0, moving ? Math.sin(ph * Math.PI) * 0.09 : 0)
    // (down on his haunches: bent forward at his waist, his hips' part kept upright and folded down under him, the joint held where it comes
    // down to, his feet where they were)
    const c = crouchOf(bt), th = SAFE_AT.lean * c, sq = 1 - SAFE_AT.squat * c, cs = Math.cos(th), sn = Math.sin(th)
    if (c > 0) {
      b.rotation.x = th
      b.position.y += pr.hipJ.y * (1 - cs) + pr.hipJ.z * sn - pr.hipJ.y * (1 - sq)
      b.position.z = pr.hipJ.z * (1 - cs) - pr.hipJ.y * sn
    }
    if (pr.hips) { pr.hips.rotation.x = -th; pr.hips.scale.set(1 + SAFE_AT.squat * 0.5 * c, sq, 1 + SAFE_AT.squat * 0.5 * c) }
    // (his hands: where they hang, the bag in his right swinging a little with his step; his left to the dial (a little turn of the wrist
    // with it), to the handle and with it as the door swings; his right in with the bag and out; his left to the handle again and the dial)
    const sw = moving ? Math.sin(ph * Math.PI) * 0.03 : 0
    pr.hr?.position.copy(pr.hr0).add(SAFE_U.set(0, 0, sw))
    pr.hl?.position.copy(pr.hl0).add(SAFE_U.set(0, 0, -sw))
    o.updateMatrixWorld(true)
    const handle = (v: THREE.Vector3) => (door ? door.localToWorld(v.copy(SAFE_AT.handle)) : room.localToWorld(v.set(-0.86, 0.27, -0.84)))
    const dialW = (v: THREE.Vector3) => room.localToWorld(v.copy(SAFE_AT.dial).setX(SAFE_AT.dial.x + Math.sin(turn) * 0.012))
    // (a hand's node is at his middle, its mitten HAND_HANG out from it: the node put where the mitten's middle comes to the point)
    const toward = (h: THREE.Object3D | undefined, w: number, at: (v: THREE.Vector3) => THREE.Vector3) => {
      if (!h?.parent || w <= 0) return
      const hang = h === pr.hr ? HAND_HANG_R : HAND_HANG_L, h0 = h === pr.hr ? pr.hr0 : pr.hl0
      const t = h.parent.worldToLocal(at(SAFE_T)).sub(hang).add(h0)
      h.position.lerp(t, Math.min(1, w))
    }
    const e = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1)
    switch (bt.phase) {
      case 'crouch': break
      case 'unlock': toward(pr.hl, e(k / 0.2), dialW); break
      case 'open': {
        // (from the dial over to the handle, and with it as the door comes round)
        if (k < 0.2) { toward(pr.hl, 1, (v) => { const a = dialW(SAFE_V); return handle(v).lerp(a, 1 - e(k / 0.2)) }) }
        else toward(pr.hl, 1 - e((k - 0.85) / 0.15), handle)
        break
      }
      case 'put': toward(pr.hr, reachOf(bt) / 1.35, (v) => room.localToWorld(v.copy(SAFE_AT.into))); break
      case 'shut': toward(pr.hl, e(k / 0.25), handle); break
      case 'lock': toward(pr.hl, k < 0.25 ? 1 : 1 - e((k - 0.85) / 0.15), (v) => { const a = handle(SAFE_V); return dialW(v).lerp(a, 1 - e(k / 0.25)) }); break
    }
    // (the bag in his hand till it's let go inside)
    const has = !SAFE_TRIP.put && (bt.phase !== 'put' || k < SAFE_DROP)
    if (bg.visible !== has) bg.visible = has
  })
  return (
    <group ref={g} name="owner-safe" visible={false}>
      <group scale={BOSS_FIG}>
        <group ref={body}><BossModel face="idle" /></group>
      </group>
      {/* (his bank bag, as at the till (Boss's): put in his right hand once he's drawn, held upright by its end) */}
      <group ref={bag} name="owner-safe-bag" rotation={[0, 0, Math.PI / 2]} scale={0.7}>
        <BankBag />
      </group>
    </group>
  )
})
/**
 * (item 1557, the owner's, 2026-12-13: 「如果二樓有睡滿兩人，老闆才會下樓睡，不然老闆也會在樓上睡。」) the owner up here for the night alone, on
 * the room's free futon (bar's DORM_FUTONS: Boss sends him up the stair for it, game/staff/bossBedUp): from the stair's head (straight up, or
 * changed behind the staff's door) along by the futons' feet to its foot, the futon laid as he comes to it, turned round there (from his
 * bath, OwnerBath walks him there); back onto it, his head to its pillow, the quilt drawn up over him from his feet (the owner's 「棉被要蓋住
 * 嘴巴」: over his mouth, his nose and eyes out: ALONE_QUILT_UP); asleep, his breath under it, till Boss has him up and off down the stair.
 */
const ALONE = { turn: 0.5, lie: 1.1, cover: 0.9 }
/**
 * (item 1674, the owner's 「老闆的寢具是固定的，在二樓也得一樣」) his bed up here his own, as downstairs (roasting/bossBed's: blender/futon.py's
 * mattress, pillow and quilt, its quilt drawn up over him and down off him as downstairs, game/staff/sleepQuilt), laid in place of the room's
 * at the free futon's mark, its head the room's pillow's end: `scale` (the room's units a unit of it: he's as big against it as downstairs),
 * its foot `z` along from the mark and `y` under it (the floor), how long it takes to be spread out as he comes to it (`lay`, s). Before it he
 * lay on the room's (blender/dorm.py's DormBedding, a quilt of its own over him, the pink or the blue)
 */
// (measured lying on it, tests/e2e/_bed1674.mjs: his hips and his head as far up from its foot and over its floor as downstairs, to 0.3 cm
// of his height; at z 1.0 6.8 % of it nearer its foot; he's as big against it as downstairs, 1.687 to 1.694 the world's a unit of him)
const UP_FUTON = { scale: 1, y: -0.07, z: 1.057, lay: 0.5 }
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __upFuton?: typeof UP_FUTON }).__upFuton = UP_FUTON
/** (item 1674) its parts as drawn (UpFutonSet puts them here), and what's under its quilt (sleepQuilt's QUILT_UNDER, his; item 2030: how much higher his front comes by a
 * unit of his breath up here) */
const UP_BED: { parts: FutonParts | null } = { parts: null }
const UP_UNDER: QuiltUnder = newQuilt(), ALONE_CHEST = 0.5
/** (item 1674) each living in's (Resident's), as the owner's; what's under its quilt (nothing that lifts it: they lie still) */
const RES_BED: { parts: FutonParts | null }[] = [{ parts: null }, { parts: null }, { parts: null }]
const RES_UNDER: QuiltUnder = newQuilt()
// (their head's centre so much nearer the pillow than it lay on the room's own (on the owner's set, his lies 0.144 from the mark, its pillow's edge at 0.056). Item 2030: the quilt laid
// over them by their own line (sleepQuilt's OVER_STAFF: slimmer than him), as far as just under their nose; it was his, shorter and its swell halved, to their chin)
const RES_ALONG = 0.06
/** one of the sets up here (kept by `id`, its quilt `print`ed as given), put where `into` has it for the frame loop to draw */
function FutonSet({ into, id, print, over }: { into: { parts: FutonParts | null }; id: string; print?: QuiltPrint; over?: QuiltOver }) {
  const parts = useKeptFuton(id, print, over)
  useLayoutEffect(() => { into.parts = parts; return () => { if (into.parts === parts) into.parts = null } }, [into, parts])
  return <primitive object={parts.r} />
}
/**
 * (item 1616, the owner's 「老闆的頭有點浮空」, in both his beds) where the owner lies on it: `along` it toward its head from where he did (the
 * room's units), `up` off its mattress (his root, his feet's end, over where it was) and `tilt` short of flat (rad, about his hips), his
 * back on the mattress and his head on the pillow; `back`, how deep his back is under his middle (his breath's swell kept off the
 * mattress). Laid flat as item 1557 had him, his back was 36.9 cm into its mattress and his head past its pillow's end, 53 cm into it;
 * now the hair at the back of his head 0.7 cm over the pillow, his body 0.8 over the mattress. `land`, how much higher he's held as he
 * comes down onto it (lie 0.55 to 0.93: the round of his back passing over its edge, 8.9 cm into it at lie 0.73 without; 0.2 cm over
 * it now at the least)
 */
const ALONE_LIE = { along: -0.2, up: 0.1784, back: 0.22, land: 0.035 }
const ALONE_AT = new THREE.Vector3(), ALONE_DIR = new THREE.Vector3()
/** (item 2030) his quilt up here as it lies over him this frame, for his hands on it and his moustache under it */
const UP_QUILT = newQuilt()
/**
 * (item 1568, the owner's 「起床瞬間要有合適的動畫」) the owner getting up off it as he wakes up here (Boss's DORM_FUTONS.wake): his eyes
 * opening, the quilt turned back to his lap as he sits up (game/staff/sleepQuilt's coverSat), a stretch (game/staff/bossWake); from sitting up stood
 * off its foot (`stand` s, a little hop up off it: `hop`, his legs under him again), the quilt left folded at its foot, turned and
 * back the way he came to the stair. Sat up as he sits up downstairs (Boss's, items 1110, 1111, the owner's 「起來的樣子也很像不倒翁」: not
 * turned up whole like a daruma): his body turned up about his waist (its bone BossHips), his hips' part turned forward again by as much, lying
 * along it where it lay, his legs out under the quilt. His hands up over his head as he stretches (Boss's STRETCH's, sat straight up)
 */
const ALONE_UP = { stand: 0.8, hop: 0.05, stretch: { inX: 0.03, upY: 0.86, back: -0.05 } }
/** (item 1568) a hand's offset from where it hangs, this frame's (the owner upstairs's) */
const ALONE_HR = new THREE.Vector3(), ALONE_HL = new THREE.Vector3()
/** (item 1569) his face's turn on its pillow on his back up here (straight up); his breath's rise up here, of Boss's (0.012 of 0.02) */
const ALONE_FACE = 0, ALONE_BREATH = 0.6
/** (item 1635) lying awake up here (game/staff/bossWorry's BOSS_RESTLESS, Boss works it out): its turning over eased in over `in` (s) once
 * he's settled under the quilt (worked out from about when he would be: from where it's got to by then); up on his elbows, the quilt down
 * to `lap` of drawn up over him (his chest out of it, turned back at his belly: between sat up, sleepQuilt's LAP, and drawn up) */
const ALONE_AWAKE = { in: 0.5, lap: 0.6 }
/** (item 1635) scratch: up on his elbows as he's drawn this frame (the owner upstairs's) */
const ALONE_EL = { up: 0, gather: 0, land: 0 }
/** (item 1773) the room upstairs not drawing him (looked away from, him gone from its futon, at its stair down, on his way from its bath): his glasses on his head
 * again at once (left by the pillow, they came from there the next time he was drawn), and nothing said of them (staff/Boss's bossSpecs:
 * said off as it let him go, his face stayed bare, and he came down to the shop a 3 each with them on) */
function specsLetGo(sg: THREE.Object3D | undefined, so: Specs) {
  if (sg && (so.off || so.from || specsAway(sg, so))) {
    const now = performance.now()
    so.off = false
    putSpecs(sg, false, null, so, now - SPECS_S * 1000)
    stepSpecs(sg, so, now)
  }
  bossSpecs('up', null)
}

const OwnerAlone = memo(function OwnerAlone({ living, marks }: { living: readonly Living[]; marks: Marks }) {
  const g = useRef<THREE.Group>(null), bed = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), over = useRef<THREE.Group>(null)
  const st = useRef({ key: '', way: [] as THREE.Vector3[], back: [] as THREE.Vector3[], len: 0, endYaw: 0, t: 0, ph: 0, bath: false, first: false,
    toss: null as TossNow | null, wakeRoll: 0, face: 'idle' as CrewFace, sayUntil: 0, breathK: 0, inBed: false, laidAt: -1, specs: specsState(),
    // (item 1773: what's said of his glasses each frame he's drawn (bossSpecs))
    bare: { off: false, coming: false } as SpecsSay,
    // (item 1635: lying awake: how far its turning over's eased in, the last of it drawn (for as he wakes), his sigh last put up)
    awakeK: 0, awakeRoll: 0, saidKey: 0,
    // (item 2030: how far his hands are to his quilt; his moustache, pressed down under it, sprung)
    hold: 0, tacheAt: newTache(),
    parts: null as { head?: THREE.Object3D; tache?: THREE.Object3D; tache0: THREE.Vector3; glasses?: THREE.Object3D; hr?: THREE.Object3D; hl?: THREE.Object3D; hips?: THREE.Object3D; hipJ: THREE.Vector3; hr0: THREE.Vector3; hl0: THREE.Vector3; palmR?: THREE.Vector3; palmL?: THREE.Vector3 } | null })
  const [k, setK] = useState(-1)
  const [asleep, setAsleep] = useState(false)
  // (item 1635: lying awake, no Zz over him: his sighs where they'd rise)
  const [lyingAwake, setLyingAwake] = useState(false)
  // (item 1569: his words asleep, where his Zz rise (none meanwhile))
  const [say, setSay] = useState<{ text: string; key: number } | null>(null)
  const faceOf = useMemo(() => () => st.current.face, [])
  // (item 1616: none of his face's squash and stretch in his futon (BossModel's bedOf))
  const bedOf = useMemo(() => () => st.current.inBed, [])
  // (item 1773: the room let go of (looked away from): nothing said of his glasses from here)
  useEffect(() => () => bossSpecs('up', null), [])
  useFrame((_, dt) => {
    const o = g.current, b = body.current, q = bed.current
    if (!o || !b) return
    const on = DORM_FUTONS.on && DORM_FUTONS.k >= living.length && DORM_FUTONS.k < UP_FUTONS ? DORM_FUTONS.k : -1
    // (the free futons up here: none of them laid but the one he's on or coming onto)
    for (let j = living.length; j < UP_FUTONS; j++) if (j !== on) BEDS_LAID[j] = false
    if (on !== k) setK(on)
    const s = st.current
    if (s.sayUntil && performance.now() > s.sayUntil) { s.sayUntil = 0; setSay(null) }
    if (on < 0) {
      if (o.visible) o.visible = false
      if (q?.visible) q.visible = false
      s.key = ''
      specsLetGo(s.parts?.glasses, s.specs)
      if (asleep) setAsleep(false)
      if (lyingAwake) setLyingAwake(false)
      return
    }
    // (item 1568: drawn (Boss's: as long as it is, he's had up and to the stair by the room; unseen, by the clock))
    DORM_FUTONS.seen = performance.now()
    const spot = marks.beds[on], key = `${DORM_FUTONS.at}:${on}`
    if (s.key !== key) {
      // (the room's in the scene only while it's looked at (item 350): looked at with him up here a while already, as far along as he is by
      // now, not up the stair again)
      s.key = key; s.t = (performance.now() - DORM_FUTONS.at) / 1000; s.first = true
      s.bath = BOSS_BATH.up && BOSS_BATH.then === 'up'
      s.way = [marks.top.clone(), ...toFutons(marks.top), new THREE.Vector3(spot.x, marks.top.y, spot.z + TWO_STAND)]
      s.len = lengthOf(s.way)
      s.back = [...s.way].reverse()
      const n = s.way.length
      s.endYaw = Math.atan2(s.way[n - 1].x - s.way[n - 2].x, s.way[n - 1].z - s.way[n - 2].z)
      s.toss = null; s.wakeRoll = 0; s.awakeK = 0; s.awakeRoll = 0; s.hold = 0
    }
    // (from his bath, OwnerBath has him till he's at its foot, turned round, the futon laid; from there on, lying down onto it (or lain down
    // already, the room looked at once he was))
    if (s.bath && OWNER_UP.walking) {
      if (o.visible) o.visible = false
      if (q?.visible) q.visible = false
      specsLetGo(s.parts?.glasses, s.specs)
      s.t = 0; s.first = false
      return
    }
    if (s.first && s.bath) s.t = s.t > 5 ? 99 : 0
    s.first = false
    s.t += dt
    const walkT = s.bath ? 0 : s.len / WALK_MPS
    // (item 2030: the quilt drawn out of its fold over him as he settles; turned back over itself from then on)
    let lie = 0, f = 0, turned = 0, moving = false, yaw = 0
    if (s.t < walkT) {
      along(s.way, s.t / walkT, ALONE_AT, ALONE_DIR)
      ALONE_AT.y = marks.top.y + overFutons(marks.beds, marks.top.y, ALONE_AT.x, ALONE_AT.z)
      yaw = Math.atan2(ALONE_DIR.x, ALONE_DIR.z); moving = true
    } else {
      // (there: turned round, his back to its pillow; back onto it; the quilt drawn up over him as he settles)
      const u = s.t - walkT
      ALONE_AT.copy(s.way[s.way.length - 1])
      yaw = s.bath ? 0 : turnFrom(s.endYaw, 0, u / ALONE.turn)
      lie = THREE.MathUtils.smoothstep(u, s.bath ? 0 : ALONE.turn, (s.bath ? 0 : ALONE.turn) + ALONE.lie)
      f = THREE.MathUtils.smoothstep(u, (s.bath ? 0 : ALONE.turn) + ALONE.lie * 0.7, (s.bath ? 0 : ALONE.turn) + ALONE.lie + ALONE.cover)
    }
    // (item 1568, the owner's 「起床瞬間要有合適的動畫」: woken (Boss's), as far along getting up as he is by now: his eyes, sat up, a stretch;
    // stood off its foot, turned and back across to the stair; there, Boss has him down it)
    const woke = DORM_FUTONS.wake > DORM_FUTONS.at ? (performance.now() - DORM_FUTONS.wake) / 1000 : -1
    let sat = -1, standK = -1, squash = 0, reach = 0, push = 0, face: CrewFace = 'idle', specsOn = true
    if (woke >= 0) {
      // (on his side as he woke: eased back onto his back as his eyes open)
      if (s.toss) { s.wakeRoll = rollAt(s.toss.from, s.toss.to, s.toss.t); s.toss = null }
      // (item 1635: lying awake, from as far over as he was drawn last)
      else if (s.awakeRoll) s.wakeRoll = s.awakeRoll
      s.awakeK = 0; s.awakeRoll = 0
      const rush = DORM_FUTONS.rush, W = wakeTotal(rush)
      if (woke < W) {
        const wb = wakeBeat(woke, rush)
        lie = 1; turned = 1; face = wb.phase === 'done' ? 'tired' : wakeFace(wb.phase, wb.k)
        // (item 1675 up here too: his glasses on again as he's done stretching, as downstairs)
        specsOn = wb.phase === 'done' || (wb.phase === 'stretch' && wb.k > WAKE_SPECS)
        if (wb.phase === 'open') { sat = 0; f = 1 }
        else if (wb.phase === 'sit') {
          sat = sitUp(wb.k); f = coverSat(quiltBack(wb.k), sat); squash = wakeGather(wb.k)
          push = Math.sin(Math.PI * THREE.MathUtils.clamp((wb.k - WAKE_SIT.quilt) / (1 - WAKE_SIT.quilt), 0, 1))
        }
        else { sat = 1; f = LAP.up; reach = wb.phase === 'stretch' ? wakeStretchUp(wb.k) : 0 }
      } else {
        const u = woke - W, backT = s.len / WALK_MPS
        face = 'tired'; turned = 1; f = 0
        if (u < ALONE_UP.stand) { standK = u / ALONE_UP.stand; f = LAP.up * (1 - THREE.MathUtils.smoothstep(standK, 0, 0.6)) }
        else if (u < ALONE_UP.stand + ALONE.turn + backT) {
          const v = u - ALONE_UP.stand
          lie = 0; face = 'idle'
          if (v < ALONE.turn) {
            ALONE_AT.copy(s.back[0]); ALONE_AT.y = marks.top.y + overFutons(marks.beds, marks.top.y, ALONE_AT.x, ALONE_AT.z)
            yaw = turnFrom(0, Math.atan2(s.back[1].x - s.back[0].x, s.back[1].z - s.back[0].z), v / ALONE.turn)
          }
          else {
            along(s.back, (v - ALONE.turn) / backT, ALONE_AT, ALONE_DIR)
            ALONE_AT.y = marks.top.y + overFutons(marks.beds, marks.top.y, ALONE_AT.x, ALONE_AT.z)
            yaw = Math.atan2(ALONE_DIR.x, ALONE_DIR.z); moving = true
          }
        } else {
          // (at the stair: Boss's from here, down it)
          DORM_FUTONS.left = DORM_FUTONS.wake
          if (o.visible) o.visible = false
          specsLetGo(s.parts?.glasses, s.specs)
          if (asleep) setAsleep(false)
          if (lyingAwake) setLyingAwake(false)
          return
        }
      }
    }
    // (the futon laid as he comes within 30 cm of it, and as long as he's up here after he's off it)
    BEDS_LAID[on] = woke >= 0 || !moving || Math.max(intoQuilt(spot, ALONE_AT.x, ALONE_AT.z), intoMattress(spot, ALONE_AT.x, ALONE_AT.z)) > -0.3
    // (item 1569, the owner's 「然後老闆睡眠時，會翻身說夢話。」: asleep under it, now and then over onto his side and back (his round body
    // rolled about its length, his face round on its pillow), heaved up a little as he goes over, the quilt with him; a few words in his
    // sleep where his Zz rise (game/staff/sleepTurn))
    let roll = 0, heave = 0, heaveBy = TOSS.heave, land = 0
    // (item 1635, the owner's 「當負債變得嚴重的時候，……且睡覺容易失眠。」: lying awake under it (Boss works it out: game/staff/bossWorry's
    // BOSS_RESTLESS): over onto his side and back far more often (RESTLESS_TOSS), eased in as he's settled; up on his elbows a while, the
    // quilt slipped down to his belly with him (a breath caught first, his chin tucked; his round body settling into the mattress as he's
    // back down); his eyes open (no Zz), a sigh or a word of it where his Zz would rise, and the sigh's breath drawn in and let out slow)
    const rs = woke < 0 && lie >= 1 && f > 0.99 ? BOSS_RESTLESS.now : null
    if (rs) {
      s.awakeK = Math.min(1, s.awakeK + dt / ALONE_AWAKE.in)
      const rt = BOSS_RESTLESS.toss, el = elbowsPose(rs, ALONE_EL)
      if (rt) { roll = rollAt(rt.from, rt.to, rt.t, RESTLESS_TOSS) * s.awakeK; heave = heaveAt(rt.t, RESTLESS_TOSS) * s.awakeK; heaveBy = RESTLESS_TOSS.heave }
      s.awakeRoll = roll
      if (el.up > 0 || el.gather > 0 || el.land > 0) {
        sat = WORRY.elbows * el.up; f = 1 - (1 - ALONE_AWAKE.lap) * Math.min(1, el.up); turned = 1
        squash = el.gather; land = el.land; push = Math.min(1, el.up)
      }
      const sd = BOSS_RESTLESS.said
      if (sd.key !== s.saidKey) { s.saidKey = sd.key; if (performance.now() < sd.until) { setSay({ text: sd.text, key: sd.key }); s.sayUntil = sd.until } }
    } else if (woke < 0 && lie >= 1 && f > 0.99) {
      s.awakeK = 0; s.awakeRoll = 0
      const ts = s.toss ??= tossStart(Math.random(), Math.random(), Math.random())
      if (TOSS_DEV.talk) { TOSS_DEV.talk = 0; ts.talk = 0; ts.t = Math.max(ts.t, TOSS.move) }
      tossOn(ts, dt, !TOSS_DEV.off, Math.random())
      const words = talkOn(ts, dt, !TOSS_DEV.off && ts.t >= TOSS.move, Math.random(), Math.random(), langNow())
      if (words) { setSay({ text: words, key: Date.now() }); s.sayUntil = performance.now() + typeTimes(words, 0.6, 1.6).end + SLEEP_TALK.up * 1000 }
      roll = TOSS_DEV.force ?? rollAt(ts.from, ts.to, ts.t); heave = heaveAt(ts.t)
    } else if (woke >= 0 && s.wakeRoll) roll = s.wakeRoll * (1 - THREE.MathUtils.smoothstep(woke, 0, 0.6))
    // (item 1616: his back on its mattress and his head on its pillow: ALONE_LIE)
    const len = 0.95 * BOSS_FIG / 0.823 + ALONE_LIE.along, yL = spot.y + 0.04 + ALONE_LIE.up, zL = spot.z + len
    // (item 1674: as short of flat as downstairs (layFromHead's), on the same futon)
    const tilt = lieTiltOf(inNightwear())
    // (his parts: his head (round on its pillow as he's turned over, his chin tucked as he gathers himself to sit up), his hands, his hips and
    // where they bend (his figure's frame, as his figure's put in this group: BOSS_FIG of it)
    const pr = s.parts ??= (() => {
      const hr = b.getObjectByName('BossHandR'), hl = b.getObjectByName('BossHandL'), hips = b.getObjectByName('BossHips')
      const hipJ = new THREE.Vector3()
      if (hips?.parent) { hips.parent.updateMatrix(); hipJ.copy(hips.position).applyMatrix4(hips.parent.matrix).multiplyScalar(BOSS_FIG) }
      const tache = b.getObjectByName('BossMoustache')
      return { head: b.getObjectByName('BossHeadBone'), tache, tache0: tache ? tache.position.clone() : new THREE.Vector3(), glasses: b.getObjectByName('BossGlasses'), hr, hl, hips, hipJ,
        hr0: hr ? hr.position.clone() : new THREE.Vector3(), hl0: hl ? hl.position.clone() : new THREE.Vector3(),
        palmR: hr && drawnCentre(b, hr), palmL: hl && drawnCentre(b, hl) }
    })()
    // (sat up about his waist, his hips where they lay (from lying, `sat` 0, to sat up, 1, a touch past it and back as he comes up): his
    // body turned back `th` from upright and his hips forward by what's left of a right angle, along the futon)
    const hy = pr.hipJ.y, hz = pr.hipJ.z
    let hipBend = 0
    if (sat >= 0) {
      const th = (Math.PI / 2 - tilt) * (1 - sat), c = Math.cos(th), sn = Math.sin(th)
      o.position.set(spot.x, yL + hz - (hy * c + hz * sn), zL - hy - (-hy * sn + hz * c))
      o.rotation.set(-th, roll * TOSS.roll, 0)
      hipBend = -(Math.PI / 2 - th)
    } else if (standK >= 0) {
      // (from sat up on it to stood off its foot where he lay down from, a little hop up off it, his legs swung under him as he goes)
      const e = THREE.MathUtils.smoothstep(standK, 0, 1), to = s.back[0], ty = marks.top.y + overFutons(marks.beds, marks.top.y, to.x, to.z)
      const sy = yL + hz - hy, sz = zL - hy - hz
      o.position.set(spot.x + (to.x - spot.x) * e, sy + (ty - sy) * e + ALONE_UP.hop * Math.sin(Math.PI * standK), sz + (to.z - sz) * e)
      o.rotation.set(0, 0, 0)
      hipBend = -(Math.PI / 2) * (1 - THREE.MathUtils.smoothstep(standK, 0, 0.6))
    } else if (lie > 0) {
      // (item 1616: lain back about his feet from standing at its foot; over the last of it about his hips instead, as he sits up from it
      // (sat 0 is where this ends), up onto its mattress, short of flat by ALONE_LIE's tilt, his legs along it. Laid flat about his feet
      // all the way, he was 36 cm into the mattress and his head past its pillow's end)
      const th = (Math.PI / 2 - tilt) * lie, c = Math.cos(th), sn = Math.sin(th), k = THREE.MathUtils.smoothstep(lie, 0.6, 1)
      // (and as his back comes down onto its mattress, kept on it (ALONE_LIE's land): lain back about his feet he went 4 to 6 cm into it
      // from lie 0.6 to 0.9)
      const land = ALONE_LIE.land * (THREE.MathUtils.smoothstep(lie, 0.55, 0.72) - THREE.MathUtils.smoothstep(lie, 0.8, 0.93))
      o.position.set(spot.x, spot.y + 0.04 + lieRise(lie) + k * (ALONE_LIE.up + hz - (hy * c + hz * sn)) + land,
        spot.z + len + (TWO_STAND - len) * (1 - lie) + k * (-hy - (-hy * sn + hz * c)))
      o.rotation.set(-th, roll * TOSS.roll, 0)
      hipBend = -(Math.PI / 2 - th) * k
    } else {
      o.position.copy(ALONE_AT)
      o.rotation.set(0, yaw, 0)
    }
    if (!o.visible) o.visible = true
    // (his waddle as he walks, as OwnerBath's; asleep, his breath)
    if (moving) s.ph += dt * STEPS_S
    const t = performance.now() / 1000
    b.position.y = moving ? Math.abs(Math.sin(s.ph * Math.PI)) * 0.035 : 0
    b.rotation.set(moving ? 0.09 : 0, 0, moving ? Math.sin(s.ph * Math.PI) * 0.09 : 0)
    // (his breath eased in as he's under it asleep and out as he wakes, as downstairs (item 1475): put straight in and out it popped)
    // (item 1635: lying awake, a waking man's lighter breath, and his sighs' (Boss's AWAKE_BREATH, SIGH, up here ALONE_BREATH of it))
    s.breathK += ((rs ? AWAKE_BREATH : woke < 0 && f > 0.99 ? 1 : 0) - s.breathK) * Math.min(1, dt * 3)
    const br = Math.sin(t * 1.4) * 0.012 * s.breathK + heaveBy * ALONE_BREATH * heave
      + (rs ? SIGH.depth * ALONE_BREATH * sighBreath((performance.now() - BOSS_RESTLESS.said.at) / 1000) : 0)
    // (item 1568: a breath drawn in before he sits up, squashed a little; stretched up as he stretches)
    // (item 1635: and settling into the mattress as he's back down off his elbows: `land`, squashed as much, his chin not tucked for it)
    const sq = squash + land
    b.scale.set((1 + br * 0.5) * (1 + WAKE_SIT.squash * 0.5 * sq), 1 - WAKE_SIT.squash * sq + 0.03 * reach, (1 + br) * (1 + WAKE_SIT.squash * 0.5 * sq))
    // (item 1616: in his futon, his breath and his gathering himself to sit up swell him front to back about his middle (b's scale): his
    // back and his head down into the mattress and the pillow with it, but up by as much (ALONE_LIE.back, his back's depth), his front up
    // by twice it)
    s.inBed = standK < 0 && (sat >= 0 || lie > 0)
    if (s.inBed) o.position.y += ALONE_LIE.back * (b.scale.z - 1)
    if (pr.hips) pr.hips.rotation.x = hipBend
    // (item 1674: his moustache from where it rests each frame, as Boss's: nodHead turns it about his neck from where it is, and up here it
    // was turned again each frame his face was turned to the room, round under his head (9 cm into his pillow, hidden as he lay down))
    if (pr.tache) pr.tache.position.copy(pr.tache0)
    // (item 2030: what's under his quilt, as downstairs (Boss's): how far up he's sat, his breath, which way his face is; his moustache pressed down under it)
    UP_UNDER.sit = standK >= 0 ? LAP.sat : Math.max(0, Math.min(LAP.sat, Math.PI / 2 - lieTiltOf(true) + o.rotation.x))
    UP_UNDER.heave = woke < 0 ? ALONE_CHEST * br : 0; UP_UNDER.face = -faceTurn(roll, ALONE_FACE); UP_UNDER.roll = -roll * TOSS.roll
    quiltAs(UP_QUILT, f, turned, 0, UP_UNDER)
    pressTache(pr.tache, s.tacheAt, lie > 0.5 || sat >= 0 ? edgeShort(UP_QUILT) : Infinity, dt)
    nodHead(pr.head, pr.tache, WAKE_SIT.tuck * squash, faceTurn(roll, ALONE_FACE) - roll * TOSS.roll)
    // (his hands as they are downstairs (Boss's): lying, out a little and back under the quilt (HAND_LIE: as they hang, its slope over them,
    // they came up through it); pressed down by his hips as he comes up; up over his head as he stretches, swayed at the top; kept where they
    // lay as he turns over)
    const R = ALONE_HR.set(0, 0, 0), L = ALONE_HL.set(0, 0, 0)
    const flatK = sat >= 0 ? 1 - sat : standK >= 0 || lie <= 0 ? 0 : lie
    const out = handsOut(flatK), back = HAND_LIE.back * flatK
    R.x += out; L.x -= out; R.z -= back; L.z -= back
    if (push > 0) { R.x += 0.03 * push; L.x -= 0.03 * push; R.y -= 0.05 * push; L.y -= 0.05 * push }
    const sway = Math.sin(t * 2.4) * 0.03 * reach, S = ALONE_UP.stretch
    R.x += -S.inX * reach + sway; R.y += S.upY * reach; R.z += S.back * reach
    L.x += S.inX * reach + sway; L.y += S.upY * reach; L.z += S.back * reach
    if (roll) { counterRoll(R, HAND_HANG_R, roll * TOSS.roll); counterRoll(L, HAND_HANG_L, roll * TOSS.roll) }
    // (item 2030: his hands on the quilt as downstairs (Boss's holdsQuilt): drawing it up over himself once its edge is past them, putting it back as he sits up, resting on it at
    // his lap; up off it as he stretches)
    const wq = woke >= 0 && woke < wakeTotal(DORM_FUTONS.rush) ? wakeBeat(woke, DORM_FUTONS.rush) : null
    const holds = wq ? wq.phase !== 'open' || (1 - wq.k) * (DORM_FUTONS.rush ? WAKE_RUSH_S : WAKE_S).open < HANDS.reach : woke < 0 && !turned && f > PASSES && f < 1
    s.hold = THREE.MathUtils.clamp(s.hold + (holds ? dt / HANDS.reach : -dt / HANDS.let), 0, 1)
    if (s.hold > 0 && pr.hr && pr.hl && q) {
      const k = s.hold * s.hold * (3 - 2 * s.hold), w = holdW(k, turned ? lapOf(f) : 0) * (1 - reach), arm = k * crestOf(f, turned ? 1 : 0) * (1 - reach)
      R.add(pr.hr0); L.add(pr.hl0)
      palmOnQuilt(q, UP_QUILT, pr.hr, pr.palmR!, -1, k, w, R); palmOnQuilt(q, UP_QUILT, pr.hl, pr.palmL!, 1, k, w, L)
      R.sub(pr.hr0); L.sub(pr.hl0)
      reachArm(pr.hr, arm); reachArm(pr.hl, arm)
    } else { reachArm(pr.hr, 0); reachArm(pr.hl, 0) }
    pr.hr?.position.copy(pr.hr0).add(R)
    pr.hl?.position.copy(pr.hl0).add(L)
    // (item 1674: his own futon, laid at its mark as the room's was: spread out from its head as he comes to it, its pillow put down, its quilt
    // drawn up over him and turned back off him (f, turned), its middle up and down with his breath, as downstairs (bossBed's drawFuton))
    const fp = UP_BED.parts
    if (q) {
      q.visible = !!fp && BEDS_LAID[on]
      if (q.visible && fp) {
        if (s.laidAt < 0) s.laidAt = t
        const spread = THREE.MathUtils.smoothstep(t - s.laidAt, 0, UP_FUTON.lay)
        q.position.set(spot.x, spot.y + UP_FUTON.y, spot.z + UP_FUTON.z)
        q.rotation.set(0, Math.PI, 0)
        q.scale.setScalar(UP_FUTON.scale)
        drawFuton(fp, { fold: 0, unroll: spread, cover: f, turned, pillow: spread }, UP_UNDER)
      } else s.laidAt = -1
    }
    // (item 1675 up here (item 1674): his glasses off as he lies back, put down by his pillow on his own futon, his eyes a 3 each while they're
    // off and he's awake; on again as he's done stretching (Boss's, staff/specsAside))
    const sg = s.parts?.glasses
    if (sg) {
      const off = !!q?.visible && (woke >= 0 ? !specsOn && standK < 0 : lie > 0.6), so = s.specs, now = performance.now()
      if (off !== so.off) {
        so.off = off
        putSpecs(sg, off, off ? q : null, so, now)
      } else if (!off && specsAway(sg, so)) putSpecs(sg, false, null, so, now)
      stepSpecs(sg, so, now)
      // (item 1773: what it has of them said each frame it draws him (staff/Boss's bossSpecs), nothing once it doesn't (specsLetGo))
      s.bare.off = so.off; s.bare.coming = !so.off && !!so.from
      bossSpecs('up', s.bare)
    } else bossSpecs('up', null)
    // (his Zz and his words asleep over his head, wherever it is: up off his figure's feet along it as it lies)
    const hd = 0.8 * BOSS_FIG
    over.current?.position.set(o.position.x, o.position.y + hd * Math.cos(o.rotation.x) + 0.3, o.position.z + hd * Math.sin(o.rotation.x))
    // (item 1635: lying awake, from as he lies down (Boss has him so from as he comes up the stair): his eyes open, worn, wide a moment as he
    // comes up on his elbows; no Zz)
    const awakeUp = lie > 0.6 && woke < 0 && !!BOSS_RESTLESS.now
    s.face = awakeUp ? restlessFace(BOSS_RESTLESS.now) : lie > 0.6 && woke < 0 ? 'blink' : face
    const zz = lie > 0.6 && woke < 0 && !awakeUp
    if (zz !== asleep) setAsleep(zz)
    if (awakeUp !== lyingAwake) setLyingAwake(awakeUp)
    if (import.meta.env.DEV) DORM_SEEN[OWNER_K + 1] = { id: 'owner-alone', k: on, t: +s.t.toFixed(2), lie: +lie.toFixed(2), f: +f.toFixed(2), bath: s.bath, x: +o.position.x.toFixed(3), z: +o.position.z.toFixed(3), woke: +woke.toFixed(2), sat: +sat.toFixed(2), roll: +roll.toFixed(2) }
  })
  return (
    <>
      <group ref={g} name="owner-alone-upstairs" visible={false}>
        <group scale={BOSS_FIG}><group ref={body}><BossModel faceOf={faceOf} bedOf={bedOf} /></group></group>
      </group>
      <group ref={bed} name="owner-up-futon" visible={false}><Suspense fallback={null}><FutonSet into={UP_BED} id="owner" /></Suspense></group>
      <group ref={over} name="owner-alone-over">
        {/* (item 1635: lying awake, no Zz: his sighs where they'd rise, as he says them awake) */}
        {(asleep || (lyingAwake && say)) && !getEdit().on && (
          <Html center zIndexRange={zr(20, 10)} style={NO_POINTER}>
            {say
              ? <div className="g3-label"><span key={say.key} className="g3-bubble g3-say boss-say"><b className="say-who">{SPEAKERS.get('owner') ?? '老闆'}</b><Typed text={say.text} pace={asleep ? 0.6 : AWAKE_SAY.pace} breath={asleep ? 1.6 : AWAKE_SAY.breath} /></span></div>
              : <span className="boss-zz" aria-hidden="true"><i>Z</i><i>z</i><i>z</i></span>}
          </Html>
        )}
      </group>
    </>
  )
})
/** (item 1244) where the bath is heard from: its door's middle and the tub's water, in the world (the room's frame's, each frame) */
const DOOR_W = new THREE.Vector3(), TUB_W = new THREE.Vector3(), LAMP_W = new THREE.Vector3()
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
export function DormRoom({ crew = [], others = NO_OTHERS, open = false, fallback, working }: { crew?: readonly Living[]; open?: boolean; fallback?: Living
  /** (item 1993) the rest of those hired: some of them up here for a few hours of a day (game/staff/dropIn) */
  others?: readonly Other[]
  /** the ids of those on today's shift (the rest of those living in are off: up here all day); none given, all of them are */
  working?: readonly string[] }) {
  const gltf = useGLTF(DORM_URL) as unknown as { scene: THREE.Group }
  const binGltf = useGLTF(BIN_URL) as unknown as { scene: THREE.Group }
  const safeGltf = useGLTF(SAFE_URL) as unknown as { scene: THREE.Group }
  const lifeGltf = useGLTF(LIFE_URL) as unknown as { scene: THREE.Group }
  // (item 1244: the yukatas they're in after their bath, loaded with the room (none fetched as the first of them comes out of the tub))
  useGLTF(YUKATA_URLS[0])
  useGLTF(YUKATA_URLS[1])
  const { root, look, marks, pieces, quilts, cuts, leftX, balconyDoor, glass, bathDoor, bathX, faces, bathWin, mats, tv, led, binAt, lid: tubLid, safe, life, lifeMat, shade, lampAt } = useMemo(() => {
    const r = (gltf.scene.getObjectByName('DormRoot') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    // (the wastebasket (item 1163): its own model stood on the room's mark, one of the room's things from here on: its toon with the room's
    // glow, its line, merged with the rest)
    const binAt = r.getObjectByName('DormBinSpot')?.position.clone() ?? BIN_SPOT.clone()
    const bin = binGltf.scene.clone(true)
    bin.position.copy(binAt)
    r.add(bin)
    // (item 1639: the safe, built where it stands in the room's frame; the room's toon, its line, merged with the rest but its door, the dial and
    // the lever on it, which the owner opens and turns (OwnerSafe), and the money on its shelf (item 2013), there while it's any)
    r.add(safeGltf.scene.clone(true))
    const safeDoor = r.getObjectByName('DormSafeDoor') ?? null, safeDial = r.getObjectByName('DormSafeDial') ?? null
    const safeLever = r.getObjectByName('DormSafeHandle') ?? null, safeCash = r.getObjectByName('DormSafeCash') ?? null
    // (item 1960: what those living up here have about them (blender/dormlife.py, built in the room's own frame): what stands there one of the room's things, merged with
    // them; the rest taken up and put back (rooms/dorm). The cushions with the table, put away with it as the futons are laid, and a fourth, the spare one)
    const life = lifeOf(lifeGltf.scene)
    for (const p of life.stands) r.add(p)
    const table = r.getObjectByName('DormTable')
    if (table) {
      const spare = spareCushion(r), theirs: THREE.Object3D[] = []
      r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && /^DormZabuton/.test((m.material as THREE.Material).name)) theirs.push(m) })
      for (const c of theirs) table.attach(c)
      if (spare) table.add(spare)
    }
    const made = new Map<THREE.Material, THREE.Material>()
    // (the television's screen (items 612, 613): its own small canvas, what's on drawn into it (dormTvShows); unlit, as the drink fridges'
    // thermostats' displays are (the one shader for both, made with theirs as the shop loads: none made going up the stair))
    const tvCanvas = document.createElement('canvas')
    tvCanvas.width = TV_W * TV_PIX; tvCanvas.height = TV_H * TV_PIX
    tvCanvas.getContext('2d')!.scale(TV_PIX, TV_PIX)
    const tvTex = new THREE.CanvasTexture(tvCanvas)
    tvTex.colorSpace = THREE.SRGBColorSpace
    let screen: THREE.Mesh | null = null
    // (item 1960: where the lamp's light comes from: the foot of its shade)
    const lampAt = new THREE.Vector3(-0.45, 1.5, 0), led = new THREE.MeshBasicMaterial({ color: '#3a4048' })
    led.name = 'LifeLed'
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      if (src.name === 'DormLampShade') { const b = new THREE.Box3().setFromObject(m); b.getCenter(lampAt); lampAt.y = b.min.y }
      let t = made.get(src)
      if (!t) {
        // (the lamp's shade a warm glow of its own (unlit); the model's painted night in the window not drawn (the view's its own pane now,
        // item 452); the rest the room's toon, a little of the lamp's warmth on it (it's off the shop's lamps and its shadows: by night it
        // went near black))
        // (item 1960: the game console's lamp, lit while it's on: a material of its own, the sheet's picture)
      if (/ConsoleLight/.test(m.name)) { led.map = src.map ?? null; m.material = led; m.castShadow = false; return }
      // (item 1736: the set's and the tuner box's power lights lit as the shade is)
        t = src.name === 'DormLampShade' ? new THREE.MeshBasicMaterial({ color: '#ffe6b8' })
          : src.name === 'DormLed' ? new THREE.MeshBasicMaterial({ color: '#8affb4' })
          : src.name === 'DormNightView' ? new THREE.MeshBasicMaterial({ visible: false })
            : src.name === 'DormScreen' ? new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false })
              // (item 2015: the balcony's glass door: only the light on it, over what's out there)
              : src.name === 'DormGlass' ? new THREE.MeshBasicMaterial({ map: sheenTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.36, toneMapped: false })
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
      if (src.name === 'DormGlass') { m.geometry = m.geometry.clone(); glassUv(m.geometry) }
      m.castShadow = src.name !== 'DormLampShade' && src.name !== 'DormNightView' && src.name !== 'TrashCanMesh' && src.name !== 'DormLed' && src.name !== 'DormGlass'
      m.receiveShadow = src.name !== 'DormScreen' && src.name !== 'DormGlass'
    })
    // (the room's line, in its own metres: the dining room's 0.0016 a metre; none round the glow, the night, the screen)
    // (nor round the bathroom's water, its mirror, its frosted panes (items 427, 456), nor the wastebasket's mesh (item 1163: its rims are))
    inkModel(r, (m) => /DormLampShade|DormNightView|DormScreen|DormLed|DormStbFace|DormTvMark|DormBathWater|DormMirror|DormFrosted|DormBathWindow|DormGlass|TrashCanMesh|LifeLed/.test((m.material as THREE.Material).name), { width: 0.0016, weld: true })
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
    // (item 1640, the owner's 「2樓也能全視角轉」: and the back wall with all on it, and the bathroom's back and left walls with all on theirs
    // (its DormBackCut), taken away while the view's turned round behind the room, the room looked into from there as from its open front;
    // the back wall's inner face's z (the model's DormBackFace))
    const backCut = r.getObjectByName('DormBackCut') ?? new THREE.Group()
    const backZ = r.getObjectByName('DormBackFace')?.position.z ?? -1.35
    // (item 1244: and the tub's lid's two back boards, taken off it while someone's in it)
    const tubLid = r.getObjectByName('DormTubLid') ?? null
    // (item 2016, the owner's 「然後2樓視角要跟一樓一樣可以360度轉。」: and the low right wall, and the front one, there with the view on any other side of the room: blender/dorm.py's DormRightCut and
    // DormFrontCut)
    const rightCut = r.getObjectByName('DormRightCut') ?? new THREE.Group(), frontCut = r.getObjectByName('DormFrontCut') ?? new THREE.Group()
    const cuts = { left: leftCut, right: rightCut, back: backCut, front: frontCut, bath: bathCut }, walls = Object.values(cuts)
    // (item 2015, the owner's 「且要曬衣服，二樓得有個陽台吧!」: and the leaf of the balcony's glass door in it, which slides (dorm/Balcony))
    const balconyDoor = r.getObjectByName('DormBalconyDoor') ?? null
    mergeByMaterial(r, (o) => PIECES.test(o.name) || walls.includes(o) || o === balconyDoor || o === bathDoor || o === tubLid || o === safeDoor || o === safeCash)
    // (item 1640: each cut piece's ink lines one draw, not one for each of its materials (its meshes by material are one each already))
    // (item 1960: and the table's, with the cushions)
    for (const cut of [...walls, ...(balconyDoor ? [balconyDoor] : []), ...(table ? [table] : []), ...(safeCash ? [safeCash] : [])]) mergeByMaterial(cut)
    // (the screen, alone in its material, left as it was by the merge: where it is, how big)
    const tvBox = screen ? new THREE.Box3().setFromObject(screen) : null
    const at = (n: string, d: THREE.Vector3) => r.getObjectByName(n)?.position.clone() ?? d
    const mk: Marks = {
      // (item 1960: a third, for when three live in: layBeds has them side by side then)
      beds: [0, 1, 2].map((k) => at(`DormBed${k}`, new THREE.Vector3(-1.12 + k * 1.14, 0.125, -0.55))),
      top: at('DormStairTop', new THREE.Vector3(1.35, 0.055, -0.35)),
      foot: at('DormStairFoot', new THREE.Vector3(1.35, -1.145, 1.22)),
      tv: tvBox ? tvBox.getCenter(new THREE.Vector3()) : new THREE.Vector3(0.47, 0.7, -1.13),
    }
    const ps: Record<string, THREE.Object3D | undefined> = {}
    for (const n of ['DormTable', 'DormTableAway', 'DormBedding0', 'DormBedding1']) ps[n] = r.getObjectByName(n)
    const byName = (n: string) => [...made.values()].find((x) => x.name === n) ?? null
    const lk = r.getObjectByName('DormLook')
    // (the glow round the set (its colour and how strong set each frame), let go with the room's own materials)
    const halo = new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false })
    return { root: r, look: lk ? lk.position.clone() : new THREE.Vector3(0.15, 0.6, 0.1), marks: mk, pieces: ps, quilts: quiltsOf(byName),
      cuts, leftX, balconyDoor, glass: byName('DormGlass'), bathDoor, bathX: bathDoor?.position.x ?? 0, faces: { ...FACES, left: leftX, back: backZ, bath: bathCutX }, bathWin: byName('DormBathWindow') as THREE.MeshToonMaterial | null,
      mats: [...made.values(), halo, led],
      tv: { g: tvCanvas.getContext('2d')!, tex: tvTex, box: tvBox, halo, last: -1, dark: false, left: 0, game: null as GameId | null, heard: heardNone() }, led, binAt,
      lid: tubLid ? { o: tubLid, at: tubLid.position.clone() } : null, safe: { door: safeDoor, dial: safeDial, lever: safeLever, cash: safeCash } satisfies SafeNodes,
      life, lifeMat: byName('LifeSheet') ?? new THREE.MeshToonMaterial(), shade: byName('DormLampShade') as THREE.MeshBasicMaterial | null, lampAt }
  }, [gltf, binGltf, safeGltf, lifeGltf])
  // (what's on the television heard low across the room while it's on (items 612, 613), let go as the room's gone down from)
  const hum = useMemo(() => tvMurmur(), []), gameHum = useMemo(() => gameSound(), [])
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { __tvHum: { hum, tv, gameHum } })
    return () => { hum.stop(); gameHum.stop() }
  }, [hum, gameHum, tv])
  const haloMesh = useRef<THREE.Mesh>(null)
  // (item 1244: the bath's steam, how much of each: off the tub's water, the puff on the mat, rolling out of its doorway)
  const steamTub = useRef(0), steamMat = useRef(0), steamOut = useRef(0), lidOff = useRef(0)
  // (those living in: the cooks hired (the shop's own second cook when none is); item 1960: three at most, as many as the lodging takes)
  // (the same list while it's the same people: a new array each time the scene's drawn)
  const key = crew.map((m) => `${m.id}:${m.role}`).join(',')
  // (item 1993: and those dropped in for a few hours, on their day off or early for tonight's shift: who they are looked up every five of the clock's minutes; the shop's own second cook only
  // where nobody's hired at all (he was up here alone, one of nobody's staff, in a shop of thirteen none of whom lived in))
  const residents = useMemo(() => crew.filter((m) => commuteOf(m.role, m.id) === 'dorm').slice(0, LIVE_IN),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key])
  const otherKey = others.map((m) => `${m.id}:${m.role}:${Math.round(m.bond)}:${working?.includes(m.id) ? 1 : 0}`).join(','), nobody = !crew.length && !others.length
  const pickDrops = useMemo(() => {
    const all = others.map((m) => ({ id: m.id, bond: m.bond, on: !!working?.includes(m.id) }))
    let at = -1, was = ''
    return (c: { day: number; minute: number }) => {
      const five = c.day * 288 + Math.floor(c.minute / 5)
      if (five !== at) { at = five; was = dropInsAt(c.day, c.minute, all, residents.length).join(',') }
      return was
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherKey, residents])
  const dropped = useClock(pickDrops)
  const living = useMemo(() => {
    const ins = dropped ? dropped.split(',').map((id) => others.find((o) => o.id === id)).filter((o): o is Other => !!o) : []
    const r = [...residents, ...ins]
    return (r.length ? r : fallback && nobody ? [fallback] : []).slice(0, LIVE_IN)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [residents, dropped, nobody, fallback])
  const isGuest = (id: string) => !residents.some((m) => m.id === id) && id !== fallback?.id
  // (one dropping in while the room's looked at comes up the stair; there from before, found at something)
  const wasIn = useRef<ReadonlySet<string> | null>(null)
  useLayoutEffect(() => {
    const was = wasIn.current
    wasIn.current = new Set(living.map((m) => m.id))
    if (was) for (const m of living) if (!was.has(m.id) && !residents.includes(m)) { DORM_LIFE.upAt.set(m.id, performance.now()); DORM_LIFE.downAt.delete(m.id) }
  }, [living, residents])
  // (item 2030: their futons set out as the room's first looked at too, whoever's asleep in it by then; after that only with none of them laid (layBeds, in the frame below). Looked at first
  // with three asleep, the third's was over the stair's well, and the quilt over the two of them had no room beside it: her hand came out at its side)
  useLayoutEffect(() => { layBeds(marks, living) }, [marks]) // eslint-disable-line react-hooks/exhaustive-deps
  // (item 1960: one who lives in no more while the room's looked at isn't gone from it on the spot: drawn on, across and down the stair)
  const [were, setWere] = useState(living), [going, setGoing] = useState<readonly Living[]>(NOBODY)
  if (were !== living) {
    const still = (m: Living) => !living.some((q) => q.id === m.id)
    setWere(living)
    setGoing([...were.filter((m) => still(m) && AT_HOME.h.who.has(m.id)), ...going.filter(still)])
  }
  const goneDown = useCallback((id: string) => { DORM_LIFE.upAt.delete(id); setGoing((l) => l.filter((m) => m.id !== id)) }, [])
  // (off today: not on today's shift; the shop's own second cook, when none's hired, works every day it's open)
  const offToday = (id: string) => !!working && !working.includes(id) && id !== fallback?.id
  // (the shop shut with one of them still not up the stair (cut short on their way out, or the shop shut by hand): up it now, from its foot)
  const wasOpen = useRef(open)
  const alley = useRef<THREE.Mesh>(null)
  /** (item 1640) what the game hangs on the back wall: the bathroom's noren and its door's pointer box, away with the wall */
  const backHung = useRef<THREE.Group>(null)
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
    life.dispose()
  }, [root, mats, life])
  useEffect(() => {
    if (wasOpen.current && !open) for (const m of living) if (DORM_LIFE.downAt.has(m.id) && !DORM_LIFE.upAt.has(m.id)) { DORM_LIFE.upAt.set(m.id, performance.now()); DORM_LIFE.downAt.delete(m.id) }
    wasOpen.current = open
  }, [open, living])
  // (asleep: the table folded away, each sleeper's futon laid; else the table out, the futons in the closet)
  useFrame(({ camera }, dt) => {
    if (++layered.current % 20 === 0 && outer.current) toDorm(outer.current)
    // (each of its walls away while the camera's out past it, back as it comes round (game/staff/dormView's wallsAway): the left one and the closet's shell (item 426), the back one and the bathroom's
    // behind it, with the bathroom's door and what hangs over its way in (its noren, its pointer box) and the window's view (item 1640), the bathroom's right one and the one across it (item 427); item
    // 2016: the low right one, and the front one, there only with the view on some other side)
    CAM_IN.copy(camera.position)
    root.worldToLocal(CAM_IN)
    const away = wallsAway(CAM_IN.x, CAM_IN.z, faces, AWAY)
    const stand = (o: THREE.Object3D | null, on: boolean) => { if (o && o.visible !== on) o.visible = on }
    stand(cuts.left, !away.left); stand(cuts.right, !away.right); stand(cuts.back, !away.back); stand(cuts.front, !away.front); stand(cuts.bath, !away.bath)
    stand(bathDoor, !away.back); stand(backHung.current, !away.back); stand(alley.current, !away.back); stand(balconyDoor, !away.right)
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
    for (let k = living.length; k < LIVE_IN; k++) { BATHERS[k].on = false; LAIN[k] = false; if (k >= UP_FUTONS) BEDS_LAID[k] = false }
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
      rainPane(u, rainAt(weatherOf(businessDay(c.day, c.minute)), c.minute), windowSlant(), dt)
      // (item 1707: a lightning strike's flash on its sky)
      u.uFlash.value = FLASH_NOW.sky
    }
    alleyTo()
    windowTo(bathWin, cloudNow(ALLEY ? ALLEY.mat.uniforms.uRain.value : 0))
    let anyone = false
    living.forEach((_, k) => {
      // (laid while they lie in it, and while they're getting up out of it (item 474): the futon's put away, and the table brought out, once
      // they're up, not the moment the clock turns with them still under the quilt)
      const laid = BEDS_LAID[k]
      // (item 1674: their own set laid by Resident, the owner's standard, not the room's)
      const bed = pieces[`DormBedding${k}`]
      if (bed) bed.visible = false
      anyone ||= laid
    })
    // (item 1557: the free ones put away, but the owner's while he's up here on it (OwnerAlone lays it))
    for (let k = living.length; k <= UP_FUTONS; k++) {
      const bed = pieces[`DormBedding${k}`], his = DORM_FUTONS.on && DORM_FUTONS.k === k && BEDS_LAID[k]
      // (item 1674: his own futon laid there by OwnerAlone, not the room's)
      if (bed) bed.visible = false
      anyone ||= his
    }
    if (pieces.DormTable) pieces.DormTable.visible = !anyone
    if (pieces.DormTableAway) pieces.DormTableAway.visible = anyone
    // (item 1960: what those up here ask of the room: the table out, somebody asleep, the television held off; three living in, their futons side by side, set out as none's
    // laid; the lamp lit while anybody's up and it's dark out, eased up and down)
    AT_HOME.table = !anyone
    AT_HOME.asleep = LAIN.some((l, k) => l && k < living.length) || DORM_FUTONS.on
    for (let k = 0; k < living.length; k++) AT_HOME.abed[k] = !!LAIN[k]
    AT_HOME.tvOff = DORM_TV.hold.manual === false
    if (!anyone) layBeds(marks, living)
    const up = AT_HOME.h.who.size > 0 || living.some((m, k) => !LAIN[k] && AT_HOME.walkers.has(m.id)) || (OWNER_UP.walking || SAFE_TRIP.on)
    const dark = document.documentElement.dataset.sky !== 'day'
    AT_HOME.lamp += ((up && dark ? 1 : 0) - AT_HOME.lamp) * Math.min(1, dt * 5)
    if (shade) shade.color.copy(SHADE_OFF[document.documentElement.dataset.sky ?? 'day'] ?? SHADE_OFF.day).lerp(TV_GLOW.copy(SHADE).lerp(SHADE_TWO, TWO.k), AT_HOME.lamp)
    // (and the light it gives, one of the shop's lent to it (scene/props/floors' UP_LAMP): out from the foot of its shade)
    root.localToWorld(LAMP_W.copy(lampAt))
    UP_LAMP.x = LAMP_W.x; UP_LAMP.y = LAMP_W.y; UP_LAMP.z = LAMP_W.z; UP_LAMP.k = AT_HOME.lamp
    // (the television (items 612, 613): on while one of them wants to watch it, unless the player's switch holds; what's on drawn eight
    // times a second (every frame as it comes on, goes off, or is static; off, once), its glow about it, what's on heard low)
    // (item 1960: and left on a while as they turn from one thing to the next, with anybody still about)
    let watched = false
    for (const p of AT_HOME.h.who.values()) if (wantsTv(p)) { watched = true; break }
    const match = AT_HOME.match
    if (watched || match) tv.left = TV_LEFT_ON
    else tv.left = AT_HOME.h.who.size ? tv.left - dt : 0
    const wish = tv.left > 0
    const set = tvNow(DORM_TV.hold, wish)
    DORM_TV.hold = set.hold
    DORM_TV.wish = wish
    tvSet(set.on)
    const t = performance.now() / 1000
    // (item 1960: the console's picture in place of the channel's while there's a match on it, a moment's static between them)
    if ((match?.game ?? null) !== tv.game) { tv.game = match?.game ?? null; if (DORM_TV.on && t - DORM_TV.onAt > 0.5) DORM_TV.chAt = t }
    const busy = tvBusy(DORM_TV, t)
    if (DORM_TV.on ? busy || t - tv.last >= 1 / (match ? GAME_FPS : TV_FPS) : busy || !tv.dark) {
      const ck = getClock(), lang = langNow(), [a, b] = AT_HOME.players, of = (id: string | null, cpu: string) => (id ? AT_HOME.nameOf?.(id) ?? id : cpu)
      drawTv(tv.g, DORM_TV, t, { day: ck.day, minute: ck.minute, lang }, match ? (g) => drawGame(g, match, [of(a, b ? 'CPU' : 'CPU 1'), of(b, a ? 'CPU' : 'CPU 2')], lang) : undefined)
      tv.tex.needsUpdate = true
      tv.last = t
      tv.dark = !DORM_TV.on && !busy
    }
    // (what it's sounding checked against what it should every frame, not remembered as asked once: a context not running yet, or the sound
    // let go by a remount's cleanup (React's second mount in development), made good the next frame)
    const show = showOn(DORM_TV.ch, getClock().minute), want = DORM_TV.on && !match ? show : null
    if (want !== hum.show) hum.tune(want)
    // (item 1960: the game's tune till it's settled, and what happens in it)
    const tune = DORM_TV.on && match && match.phase !== 'result' ? match.game : null
    if (tune !== gameHum.game) gameHum.play(tune)
    if (DORM_TV.on && match) heardOf(match, tv.heard, gameHum.blip)
    led.color.lerp(LED_TINT.set(match ? '#ffffff' : AT_HOME.h.who.size ? '#59616b' : '#3a4048'), Math.min(1, dt * 6))
    // (the glow: the picture's colour (white a moment in the static), wavering a little as what's on does; eased up and away)
    const lit = DORM_TV.on && t - DORM_TV.onAt > 0.1
    const sky = SKY_GLOW[document.documentElement.dataset.sky ?? 'day'] ?? 1
    const aim = lit ? (t - DORM_TV.chAt < 0.32 ? 0.5 : 0.34 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 3.1)) * sky : 0
    tv.halo.opacity += (aim - tv.halo.opacity) * Math.min(1, dt * 8)
    TV_GLOW.set(match ? GAME_GLOWS[match.game] : TV_GLOWS[show])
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
    // (item 1960: the game console on the shelf: a left click has two of them playing, or has them leave off; a right click the next of its games)
    console: roomThing(consoleTip, () => { consoleGo(() => { DORM_TV.hold = TV_FREE }); setTip(consoleTip()) }, () => { consoleNext(); setTip(consoleTip()) }),
    // (the closet and the chest: the owner's clothes opened, never shut by a second click (item 556: App's jgs-outfit, 'open'))
    wardrobe: WARDROBE.map((w) => roomThing(() => wardrobeTip(w), () => { setTip(null); window.dispatchEvent(new CustomEvent('jgs-outfit', { detail: 'open' })) })),
    // (item 1639: the safe, named with what's in it; item 2013: a click opens it, its door first)
    safe: roomThing(safeTip, () => { setTip(null); openSafe(safeHas()) }),
  }), [])
  const tvMid = marks.tv, tvSize = useMemo(() => tv.box?.getSize(new THREE.Vector3()) ?? new THREE.Vector3(), [tv])
  return (
    <group ref={outer} position={DORM_AT} scale={DORM_SCALE}>
      <primitive object={root} />
      {/* (item 1960: what each of those living in is at, worked out before any of them's drawn) */}
      <HomeDriver living={living} open={open} offs={living.map((m) => (isGuest(m.id) ? 2 : offToday(m.id) ? 1 : 0)).join('')} going={going} />
      {/* (and the owner, up to see them: his frame after the director's, before what lies about the room is drawn as it is now) */}
      <OwnerVisit top={marks.top} foot={marks.foot} living={living.length} fig={BOSS_FIG} life={life} lifeMat={lifeMat} />
      {[...living, ...going].slice(0, LIVE_IN).map((m, k) => <Resident key={m.id} m={m} k={k} marks={marks} open={open} quilt={quilts[k % 2]} off={offToday(m.id) || isGuest(m.id)} guest={isGuest(m.id)} life={life} lifeMat={lifeMat} out={k >= living.length ? goneDown : undefined} />)}
      <LooseThings life={life} mat={lifeMat} living={living} />
      {/* (item 2015: the balcony off the landing, its door, the washing out on it) */}
      <Balcony life={life} mat={lifeMat} door={balconyDoor} glass={glass} view={ALLEY?.mat ?? null} thing={roomThing} />
      {/* (the owner's turn in the bath up here, and across to her after it (item 1244): before OwnerBeside, which takes him from there) */}
      <OwnerBath living={living} marks={marks} wallX={leftX} />
      {/* (the night the owner's up here with one of them (item 637)) */}
      <OwnerBeside living={living} marks={marks} mats={mats} wallX={leftX} />
      {/* (item 1557: the owner up here alone, on the free futon) */}
      <OwnerAlone living={living} marks={marks} />
      {/* (item 1639: the owner up here with the night's money, putting it in the safe) */}
      <OwnerSafe marks={marks} safe={safe} />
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
      {/* (item 1960: the game console on the shelf by the set, with its pads: pointed at, what's on it; clicked, whoever's up here has a game) */}
      <mesh position={[-0.165, 0.6, -1.215]} visible={false} {...things.console}>
        <boxGeometry args={[0.41, 0.3, 0.25]} />
      </mesh>
      {/* (the wastebasket (item 1163): pointed at, named; its shape for the pointer, a little over the model's 26.8 cm) */}
      <mesh position={[binAt.x, binAt.y + 0.134, binAt.z]} visible={false} {...BIN_TIP}>
        <cylinderGeometry args={[0.136, 0.096, 0.27, 12]} />
      </mesh>
      {/* (item 1640: on the back wall, away with it while the view's behind the room) */}
      <group ref={backHung}>
        {/* (the bathroom's door (item 427): pointed at, what's behind it; clicked, slid open or shut) */}
        <mesh position={[BATH.x, BATH.y, BATH.z + 0.06]} visible={false} raycast={rayWithWall} {...things.bath}>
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
      </group>
      {/* (the closet's doors and the chest: pointed at, named; clicked, the owner's clothes to choose (App's panel, as a click on him opens)) */}
      {WARDROBE.map((w, i) => (
        <mesh key={w.en} position={w.at as unknown as THREE.Vector3Tuple} visible={false} {...things.wardrobe[i]}>
          <boxGeometry args={w.size as unknown as THREE.Vector3Tuple} />
        </mesh>
      ))}
      <mesh position={SAFE_BOX.at as unknown as THREE.Vector3Tuple} visible={false} {...things.safe}>
        <boxGeometry args={SAFE_BOX.size as unknown as THREE.Vector3Tuple} />
      </mesh>
    </group>
  )
}
