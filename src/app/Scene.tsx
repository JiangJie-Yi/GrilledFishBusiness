import { pieceOf, solidHit } from '@/scene/interact/pickable'
import { wheelIntent } from '@/game/system/navInput'
import { Suspense, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { IndoorHDRI } from '@/scene/render/IndoorHDRI'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { nameIn, type Lang } from '@/data/i18n'
import { Dish } from '@/scene/props/Dish'
import { Fire } from '@/shops/grill/kitchen/Fire'
import { bestOf } from '@/ui/panels/Notebook'
import { type Entry } from '@/data/recipes'
import { OpeningSpot } from '@/scene/props/OpeningSpot'
import { OccluderFade } from '@/scene/render/OccluderFade'
import { FilesIn } from '@/scene/render/FilesIn'
import { BlobShadows } from '@/scene/effects/BlobShadow'
import { LampFlares } from '@/shops/grill/decor/lampFlares'
import { RenderPrefsApply } from '@/shops/grill/editor/renderPrefs'
import { SceneTally } from '@/shops/grill/editor/SceneTally'
import { useLights } from '@/scene/render/lightsStore'
import { indoorShare, keyLightFrom, keyUnderRain, lampGlow, roomDim, shadowDepth, shadowSoft, studioLight, yardLight } from '@/game/world/roomLights'
import { RAIN_NOW } from '@/shops/grill/guestbar/shopFront'
import { sunGreyed } from '@/game/world/rainLook'
import { cloudNow } from '@/scene/effects/rainGlsl'
import { WIND_NOW } from '@/shops/grill/guestbar/windNow'
import { setStudioLight } from '@/scene/render/studio'
import { setIndoorDaylight, setIndoorFlash, setIndoorTone } from '@/scene/render/indoorSun'
import { KEPT } from '@/scene/render/keptRoom'
import { useAtRest } from '@/scene/interact/atRest'
import { CamFlight, STEP_MAX } from '@/scene/interact/camFlight'
import { fitAll, leanOf } from '@/scene/interact/frameFit'
import { standAt, standing, yawOf, type Framed } from '@/scene/interact/shopFrame'
import { endGlide, GLIDE, haltGlide, newGlide, pushGlide, stepGlide, stopGlide, wheelPx } from '@/scene/interact/zoomGlide'
import { indoorTone } from '@/game/world/indoorTone'
import { FIRE_SHIFT, KITCHEN_SLID, GRILL_COUNTERS, GRILL_OFFSET, GRILL_SCALE, type DrinkId } from '@/shops/grill/bar'
import { HEARTH_HOOD, HEARTH_LAMP, HEARTH_LAMP_CONE, HEARTH_LAMP_K, HEARTH_LAMP_REACH, HEARTH_LAMP_SOFT } from '@/shops/grill/decor/hearthLamp'
import { deselectAll, offsetOf, rotationOf, setViewCams, useEditSel } from '@/shops/grill/edit'
import { EditBlock, GroupGizmo, SelectionDim, ShadeView, WireView } from '@/shops/grill/editor/Movable'
import { showsFlat } from '@/game/system/device'
import { type ViewCam } from '@/game/system/editGroups'
import { cameraOneOf } from '@/scene/interact/camera1'
import { holdsCameraOne, modeOf } from '@/game/kitchen/mode'
import { Roasting } from '@/shops/grill/Roasting'
import { BAR_AT, BAR_TOP } from '@/shops/grill/roasting/barPlaces'
import { HOUSE_CHEF, type CrewAt, type CrewMember } from '@/shops/grill/roasting/kitchen'
import { floorPlaces, kitchenNow, partPlaces } from '@/game/staff/handover'
import { PIT_LIFT } from '@/shops/grill/roasting/hearth'
import type { GuestView, Notes, Step } from '@/game/types'
import { GuestBar3D } from '@/shops/grill/GuestBar3D'
import { type Visit } from '@/game/guests/reputation'
import { ContactShades } from '@/shops/grill/decor/ContactShades'
import { type Chef } from '@/data/chefs'
import { QUALITY } from '@/scene/render/quality'
import { helperOf, platerOf } from '@/game/kitchen/kitchenCrew'
import { Steam } from '@/scene/effects/Steam'
import { DISHES, type Dish as DishInfo } from '@/data/menu'
import { FREE_ROOM, SHOP_FLOOR_Y, SHOP_MIDDLE, SHOP_OUTLINE, VIEW_SPOTS, type ViewId } from '@/data/views'
import { DORM_AT, DORM_SCALE, DormRoom } from '@/shops/grill/rooms/DormRoom'
import { UP_LINE, UP_MIDDLE, UP_PAN } from '@/game/staff/dormView'
import { CrewGreet } from '@/shops/grill/staff/CrewGreet'
import { DoorGreet } from '@/shops/grill/staff/DoorGreet'
import { IdleLife } from '@/shops/grill/staff/IdleLife'
import { GuestCalls } from '@/shops/grill/guestbar/GuestCalls'
import { BossScold } from '@/shops/grill/staff/BossScold'
import { type Sky } from '@/game/world/clock'
import { ALL_ITEMS, RARE_FISH, SPACING, TABLE_IDS, slot, servings, onTable, orderedBase, type Frame } from '@/app/dishes'
import { useSpecial, withSpecial } from '@/shops/grill/stock/specialNow'
import { IS_TOUCH } from '@/app/renderer'
import { CAMERA_POSITION, OVERVIEW_TARGET, TOP_AT, TOP_UP, TOP_OPEN, OVERVIEW_POSITION, CAMERA_FOV, WIDE_FOV, OWNER_FACING, cameraDistanceScale, LOOK_FAR, FAR_SPARE } from '@/app/camera'
import { type Theme, LIGHTING, SPOT_POSITION, SPOT_SOFTNESS } from '@/app/lighting'
import { ShadowPacer, FloorLayers, AxisWidget, ViewMarkers, FocusTracker, ViewCams, Drawn, IndoorSun } from '@/app/sceneParts'
import { HOLD_POSE, viewCamPlaced } from '@/app/camera'
import { FOLLOW_STAND_IN } from '@/scene/kit/viewNow'
import { BossView } from '@/app/bossView'
import { bringUnder, pivotShift, pointUnder, seenMiddle } from '@/scene/interact/screenPivot'
import { PAN_BOX, keepPivot, lensRatio, letsGo, nearOver, underShop } from '@/scene/interact/orbitGuard'
import { FLASH_NOW } from '@/scene/effects/lightning'
/** (item 1634) how long after the page's first look the free view's framing still follows the stage settling (the shop kept open coming back
 * on, its board out a moment after the look), the camera untouched: the look the page opens on is camera 1's */
const OPENING_MS = 30000

type SceneProps = {
  /** the room upstairs in the scene (item 350, the owner's 「2F 可以跑進度條讀取，你這樣的方法不好」: it stood in the scene all the time, off in
   * the sky beside the shop, seen from the overview): only while going up, there, and coming down; and its word once it's in and drawn */
  dorm?: boolean
  onDormDrawn?: () => void
  /** a customer took a drink from the grill's fridge */
  onDrink?: (guest: number, drink: DrinkId) => void
  /** the omiki (御神酒) at the shrine by the door: when it was offered (performance.now), and offering it again */
  omiki: { pouredAt: number | null; onPour: () => void; onLight?: () => void }
  /** the omiki's been offered: customers order more */
  blessed?: boolean
  active: number
  orders: Record<string, Record<string, number>>
  theme: Theme
  /** the part of the day (the room's light: its key light, its sky's colours) */
  sky: Sky
  reducedMotion: boolean
  /** 0..1 the charcoal on the grill's bed (what's put on, burning down) */
  fire: RefObject<number>
  /** 0..1 the fire's heat, rising to the bed as fresh charcoal catches: what the food's cooked by */
  heat: RefObject<number>
  /** the stage's box inside the full-window canvas: the dish is framed in it */
  frame: Frame
  /** (item 1515) the open shop's menu folded away by its tab (with `ai`: whether the board's out at the right) */
  menuFolded?: boolean
  onOffFire: (count: number, loose: number) => void
  /** a piece of food has been eaten (for the fullness meter) */
  onEat: (id: string, taste: number, how?: { doneness?: number; dabs?: Record<string, number>; steps?: Step[]; dip?: string[] }) => void
  notes: Notes
  /** AI simulation on, and what it does through the app */
  ai: boolean
  /** (item 1117) the day's getting ready under way: the staff coming in one after another before the shop opens (App's PREP_CREW) */
  prep?: boolean
  /** the shop's shut and the camera at the hearth (研製料理) */
  research: boolean
  /** (item 2000) the hearth worked by hand: the shop shut, from any view it's seen from */
  hand: boolean
  onOrder: (id: string, guest?: number, reuse?: boolean) => boolean
  onAddCharcoal: (sticks?: number, byHand?: boolean, fromCrate?: boolean) => boolean
  onSay: (who: 'chef' | 'guest', text: string, guest?: number) => void
  /** bumped by the 視角 button: glide back to the home view */
  resetView: number
  /** the view menu's open: its numbered spots shown in the room */
  pins?: boolean
  /** which view the eye button's menu has chosen: the grill's own, the whole shop from above, or one of the shop's parts (data/views) */
  view: ViewId
  /** a view chosen from its numbered marker in edit mode */
  onView: (v: ViewId) => void
  onNotice: (what: 'notCooked' | 'burnt' | 'waste' | 'fireFull' | 'offTable' | 'heapFull' | 'needSkewer' | 'binBurnt' | 'coldCoal' | 'hearthHis') => void
  lang: Lang
  chefOf: (dishId: string) => Chef
  crowdOf: (dishId: string) => number
  crewOf: (dishId: string) => CrewAt[]
  /** everyone hired who lives upstairs, on today's shift or not (item 339: the room upstairs drew today's crew, and as the shop shut and the
   * shift turned over to tomorrow's the one who'd just come up the stair was swapped for another, there in bed already) */
  livingOf?: (dishId: string) => CrewMember[]
  /** (item 1993) the rest of those hired, who don't live in, and how fond they are of the owner: some of them are up there too, of a day (game/staff/dropIn) */
  othersOf?: (dishId: string) => (CrewMember & { bond: number })[]
  onWalkOut: (ids: string[], dish: DishInfo, guest?: number, why?: string) => void
  /** a customer's visit scored as they go (game/reputation): for the shop's rating */
  onVisit: (v: Visit) => void
  /** (shop open) what's on each shop's menu, and a customer ordering one of them */
  entriesOf: (dishId: string) => Entry[]
  onOrderEntry: (key: string, guest: number, reuse?: Record<string, number>, atTill?: boolean, warm?: Record<string, number>) => boolean
  onGuests: (dishId: string, g: GuestView[]) => void
  spotOn: boolean
  guestsBy: Record<string, GuestView[]>
  /** shops with food out on either table (tasting or open): they stay loaded, so nothing on them is lost */
  inUse: string[]
  /** on a phone the customers are drawn in 2D on the guest board, not at the bar in 3D */
  phone: boolean
}

/** the owner's eyes in his first-person view (item 771; item 1950: his view pushed all the way in by the wheel, app/bossView): how high (his frame's units) and how far in front of his middle (at his eyes, inside
 * his head: it's folded away for this view's own draw, staff/Boss), and how far down it looks over 1.6 on (0.55 was 19 degrees; 0.8, 27) */
/** (item 1707) a thunderstorm on the key light (out of doors only, item 721): this much less of it at the storm's darkest, this much more of
 * it at a lightning strike's height (whatever the hour: the night's is 0.9), its colour then; and a near one's flash in the room, its fill so
 * much brighter again (scene/render/indoorSun's setIndoorFlash) */
const STORM_DARK = 0.35, KEY_FLASH = 3.2, KEY_FLASH_TINT = new THREE.Color('#dfe8ff'), ROOM_FLASH = 0.7, WINDOW_FLASH = 1.5
/** (item 1821) the key light's colour with a cloud over the sun or the moon: as bright as its own, in the cloud's cool grey */
const cloudLight = (c: THREE.Color) => { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; return new THREE.Color().setRGB(l * 0.88, l * 0.96, l * 1.2) }
const BOSS_EYE = { up: 0.84, out: 0.28, down: 0.8,
  /** (item 1386) through a figure of him out on the floor's jobs: as far on from its middle as puts its eyes as far on from its head as his
   * own are from his at the fire, where he stands bent over it (his head 0.107 m on from his middle; the floor's figure stands upright, its
   * head over its middle): by `out`, 0.5 m on from its head, its eyes were in the fridge as it took a drink out (shots/1386) */
  standInOut: 0.2,
  /** (item 1386) and while it stands still at a job (the fridge, the sink, the bins, a lantern): at its face, 0.15 m on from its middle (by
   * standInOut its eyes were 18 cm from the fridge's glass as it took a drink out, the door it had opened swung past them) */
  standInStill: 0.09 }
/** (item 1386) how slow a figure of him on the floor goes to count as standing still (m/s), for how long before its eyes are drawn in (s), and
 * how fast they're drawn in or out (per s); scratch for it */
const STAND_STILL = { speed: 0.05, after: 0.3, rate: 3 }, STAND_AT = new THREE.Vector3()
/** (item 1641) scratch for keeping the orbit's pivot over the shop as it's slid by hand */
const PIVOT_TO = new THREE.Vector3(), PIVOT_BY = new THREE.Vector3()
/** (item 1386) a following view handed from one figure of him to another (his own, one out on the floor's jobs): how long it's eased onto
 * the new one's eyes (s); and scratch for it */
const HANDOVER_S = 0.35, HAND_AIM = new THREE.Vector3()
/** (item 1681) scratch for turning the view round the seen middle (scene/interact/screenPivot): the point there, the camera's offset before,
 * after, the shift; and held at camera 1, its unturned place */
const PIV_P = new THREE.Vector3(), PIV_FROM = new THREE.Vector3(), PIV_TO = new THREE.Vector3(), PIV_D = new THREE.Vector3(), PIV_AT = new THREE.Vector3()
/** (item 1681) how long after a turn's let go its easing to a stop is still carried round the seen middle (ms): the damping's 0.25 a frame is
 * done well inside it; past it, whatever else moves the view (a view chosen, the following view) is left alone */
const PIV_TAIL = 700
/** (item 1492) the shop's outline as points, for the free view to have all of it in (data/views' SHOP_OUTLINE) */
const OUTLINE = SHOP_OUTLINE.map(([x, y, z]) => new THREE.Vector3(x, y, z))
/** (item 1758) the whole shop's middle (data/views' SHOP_MIDDLE), which the free view's framed about; and scratch: the wheel's point */
const MIDDLE = new THREE.Vector3(...SHOP_MIDDLE), ZOOM_P = new THREE.Vector3()
/** (item 2016, the owner's 「然後2樓視角要跟一樓一樣可以360度轉。」) the same for the room upstairs (game/staff/dormView, in its own metres): its outline, its middle, which it's turned and zoomed round as
 * the shop is round its own, and where the view may be slid to by hand up there */
const upAt = ([x, y, z]: readonly [number, number, number]) => new THREE.Vector3(x, y, z).multiplyScalar(DORM_SCALE).add(DORM_AT)
const UP_OUTLINE = UP_LINE.map(upAt), UP_MID = upAt(UP_MIDDLE), UP_BOX = new THREE.Box3(upAt(UP_PAN[0]), upAt(UP_PAN[1]))
/** (item 1758) the most of the camera's own time one frame moves it on (s): as the frame pacer's own steps (scene/render/FramePacer) */
const CAM_STEP_MAX = 0.1
/** (item 1809) a pinch on a trackpad (developer mode) moves it this much more than the wheel for each px of it */
const PINCH = 8.7
/** how near the grill's held view (camera 1) is let be drawn in by the wheel (of how far off it stands) */
const LOCK_NEAR = 0.75
/** (item 1678) where the grill's kitchen (its model, Roasting, the fire and its smoke) stands: FIRE_SHIFT, slid with the counters away from the
 * till (KITCHEN_SLID); the bar's group under it set back by as much, so the room it draws stays where it was */
const KITCHEN_AT = FIRE_SHIFT.clone().add(KITCHEN_SLID)
export function Scene({ omiki, active, orders, theme, sky, reducedMotion, fire, heat, frame, menuFolded = false, onOffFire, onEat, onNotice, resetView, pins = false, view, onView, ai, prep = false, research, hand, lang, spotOn, chefOf, crowdOf, crewOf, livingOf, othersOf, guestsBy, onWalkOut, onVisit, onGuests, notes, inUse, phone, entriesOf, onOrderEntry,
  onOrder, onAddCharcoal, onSay, blessed = false, onDrink, dorm = false, onDormDrawn }: SceneProps) {
  // (item 2032: drawn again as the day's special goes up, comes down, or its last portion's gone)
  useSpecial((s) => (s.kept.up?.left ? s.kept.up.id : null))
  const groups = useRef<(THREE.Group | null)[]>([])
  const controls = useRef<OrbitControlsImpl>(null)
  /** (item 1492) how far the orbit controls and the wheel let the camera stand off what it looks at: a little past where the free view
   * stands to have the whole shop in, as the stage's shape has it; LOOK_FAR at the least */
  const farLook = useRef(LOOK_FAR)
  /** (item 2016) and off the room upstairs, looking at it */
  const farUp = useRef(LOOK_FAR)
  // (what the walls fade for: the view's target, asked each time; the same function from one redraw to the next (item 374))
  const occluderTarget = useCallback(() => controls.current?.target, [])
  // (in development, the view can be set from the console: __ctl.target, __cam.position)
  useEffect(() => { if (import.meta.env.DEV) Object.assign(window, { __ctl: controls.current }) })
  const camera = useThree((s) => s.camera)
  // while the kitchen's being tried out (the shop's closed) the view is held at camera 1; edit mode, and the shop being open, leave it free
  const editing = useEditSel((s) => s.on)
  // (item 1833: while things are dragged about and dressed otherwise, all of the room drawn every frame, as ever: scene/render/keptRoom)
  useEffect(() => { KEPT.off = editing; return () => { KEPT.off = false } }, [editing])
  const lockView = holdsCameraOne(modeOf(ai, research), editing) && !!DISHES[active].roast && !(import.meta.env.DEV && (window as unknown as { __freeCam?: boolean }).__freeCam)
  const lockRef = useRef(lockView)
  lockRef.current = lockView
  // (every view but the free one is fixed where it's set: no turning, sliding or zooming it; the developer mode leaves them all free; a drag
  // or the wheel on one lets it go into the free view where the camera is (item 1641, below))
  // (but upstairs (items 426, 1640, 2016, the owner's 「2樓視角要跟一樓一樣可以360度轉」): turned, slid and zoomed just as the free view is, about that room)
  const spotLock = !editing && !lockView && view !== 'free' && view !== 'upstairs' && !(import.meta.env.DEV && (window as unknown as { __freeCam?: boolean }).__freeCam)
  const spotRef = useRef(spotLock)
  spotRef.current = spotLock
  const editRef = useRef(editing)
  editRef.current = editing
  const getThree = useThree((s) => s.get)
  const wasLocked = useRef(false)
  // (each view its own lens (the owner's: a cinematographer's choice for each, VIEW_SPOTS' fov), eased to as the camera flies there; through
  // the owner's eyes a wide one, from behind him one of its own (app/bossView); edit mode the usual)
  const spotNow = VIEW_SPOTS.find((v) => v.id === view)
  const fovGoal = useRef(CAMERA_FOV)
  fovGoal.current = editing ? CAMERA_FOV : spotNow?.follow ? WIDE_FOV : spotNow?.fov ?? CAMERA_FOV
  // (item 1641) the owner's view goes with him: nothing there to let go of (item 1950: a drag turns it round him); and a fixed view let go into the free one (by a
  // drag or the wheel, below): from then turned, slid and zoomed as the free view is, its lens eased to the free view's with the camera backed
  // off or brought in along its line to keep the picture, till the lens is there (false: not let go)
  const followView = !!spotNow?.follow
  const followRef = useRef(followView)
  followRef.current = followView
  const letGo = useRef(false)
  const onViewRef = useRef(onView)
  onViewRef.current = onView
  const scene = useThree((s) => s.scene)
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const raycaster = useThree((s) => s.raycaster)
  /** (item 1950, the owner's 「老闆的鏡頭改成第三人稱，上到二樓也得有視野。」) the owner's view from behind him (app/bossView), and the room upstairs in the
   * scene for it while he's up there (put in as he takes the stair, let go of once he's down) */
  const [bossDorm, setBossDorm] = useState(false)
  const [bossView] = useState(() => new BossView((on) => startTransition(() => setBossDorm(on))))
  const onBossDorm = useCallback(() => bossView.dormDrawn(), [bossView])
  /** where the camera's own offset has the stage's middle (px), for every view but the owner's (its middle is him) */
  const stageOff = useRef<[number, number] | null>(null)
  /** (item 1681) where the stage's right edge is in the canvas (px): the seen middle's while the menu stands beside it */
  const stageRight = useRef(0)
  stageRight.current = frame.cx + frame.w / 2
  /** (item 1758) the middle of what's seen, across (−1..1, the projection's), as the menu now stands: the window's with it folded away (no shop
   * open, or folded, as developer mode does), the stage's with it beside; what the shop's middle is kept under while the view's about it */
  const seenX = useRef(0)
  const seenXNow = (!ai || menuFolded) || frame.w <= 0 || size.width <= 0 ? 0 : Math.min(size.width, frame.cx + frame.w / 2) / size.width - 1
  useLayoutEffect(() => { seenX.current = seenXNow })
  // frame the dish on the stage rather than the whole canvas: shift the projection so the stage's centre is
  // the view's centre, and size the shot to the stage's shape
  const aspect = frame.w > 0 && frame.h > 0 ? frame.w / frame.h : size.width / size.height
  // (entering developer mode folds the menu away, which widens the stage: the framing is held as it was then, so the view doesn't slide; a
  // change of the window's own size still reframes it)
  // (and leaving it, the menu unfolding again doesn't jolt it back either: the framing held from going in stays, until the window's own size
  // changes)
  const framedFor = useRef({ w: 0, h: 0, held: false })
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || frame.w <= 0) return
    const same = framedFor.current.w === size.width && framedFor.current.h === size.height
    if (editing) framedFor.current.held = true
    if (same && framedFor.current.held) return
    framedFor.current = { w: size.width, h: size.height, held: false }
    const offX = size.width / 2 - frame.cx
    const offY = size.height / 2 - frame.cy
    stageOff.current = [offX, offY]
    if (bossView.on) return
    camera.setViewOffset(size.width, size.height, offX, offY, size.width, size.height)
    camera.updateProjectionMatrix()
  }, [camera, size, frame, editing, bossView])
  const look = LIGHTING[sky]
  // (the wall switch by the door: with the lights out, the warm lamp over the fire is out and the room's own light falls to the daylight by day,
  // to little by night (the moon's soft fill indoors with it: the fire then carries the room); the day's sun is as it was. Item 1338, the
  // owner's 「店內光源不夠精準」: indoors only (game/world/roomLights' indoorShare, scene/render/indoorSun's shares): out of doors the moon, the
  // sky and their shadows are as they are whatever the shop's switch is; they all fell with it, the street and the dorm put out with the lamps)
  const lights = useLights()
  const share = indoorShare(lights.on, theme === 'dark')
  /** (the room's environment, what the glossy things reflect: the lit room (IndoorHDRI's own picture), as bright as its lamps are) */
  const dim = roomDim(lights.on, theme === 'dark')
  // (the polished metal's reflections as bright as the room: no gold or brass shining in the dark; item 1944: what's out of doors as the sky is)
  useEffect(() => setStudioLight(studioLight(lights.on, theme === 'dark'), yardLight(theme === 'dark')), [lights.on, theme])
  // (item 1223: the daylight indoors as the time of day is: away from the windows little of it by day; item 1338: and the room's switch's
  // share of it, indoors only; the environment's soft light indoors the sky's share without it, its own strength going with the lamps)
  // (item 1473: and the colour of the light about the room, as the hour and the switch have it (game/world/indoorTone): warm off the wood with
  // the lamps lit by night, the moon's blue with them out, the daylight's own by day, the evening's cool shade at dusk; at dusk the low sun
  // straight in at the windows, its gold kept by them; by night with the lamps out the moon's light more by a window than away from it)
  const tone = indoorTone(sky, lights.on)
  const winShare = Math.max(share.win, tone.window)
  useLayoutEffect(() => setIndoorDaylight(look.indoorSun * share.sun, look.indoorSky * share.sky, look.indoorSky, winShare), [look, share.sun, share.sky, winShare])
  useLayoutEffect(() => setIndoorTone(tone.colour, tone.amount, tone.gain, tone.keep), [tone])
  // (the key light: by day the sun high out past the round window, its shadows thrown a little across the floor (item 378); by night the moon,
  // in through the round window, its shadows falling away from it: game/roomLights' keyLightFrom)
  const keyLight = useRef<THREE.DirectionalLight>(null)
  const scene3 = useThree((s) => s.scene)
  const glKey = useThree((s) => s.gl)
  const moonAt = useRef(0)
  const keyNow = useRef({ night: theme === 'dark', sky })
  keyNow.current = { night: theme === 'dark', sky }
  /** the key light set as the lights and the time of day are now: its shadows' depth and softness, where it shines from */
  const placeKey = () => {
    const k = keyLight.current
    if (!k) return
    // (how dark its shadows fall and how soft: light and soft by day, faint by night; out of doors only, the shop's switch not in it, item 1338)
    const { night, sky: now } = keyNow.current
    // (item 834: under rain fainter and softer, as an overcast day's; RAIN_NOW eased as the rain comes and goes)
    k.shadow.intensity = shadowDepth(night, RAIN_NOW.k)
    k.shadow.radius = shadowSoft(night, RAIN_NOW.k)
    // (by day the sun high out past the round window (item 378); by night the moon, high out past it too (the window's room is toward its
    // -x); at dusk the evening sun low in through it, at dawn the early sun from the room's other side)
    const w = scene3.getObjectByName('RoundWindow')
    let out: [number, number] | null = null
    if (w) {
      w.updateWorldMatrix(true, false)
      const o = new THREE.Vector3(1, 0, 0).transformDirection(w.matrixWorld)
      out = [o.x, o.z]
    }
    const [x, y, z] = keyLightFrom(now, out)
    k.position.set(x * 19, y * 19, z * 19)
  }
  // (the lights switched, or day turned to night: the shadows changed with the room's light on the very next frame, the shadow map drawn
  // again for it (it's otherwise drawn every third frame: ShadowPacer); they waited for the half-second look before, and lagged behind the
  // light (the owner saw it))
  useLayoutEffect(() => {
    placeKey()
    if (keyLight.current) keyLight.current.shadow.needsUpdate = true
    glKey.shadowMap.needsUpdate = true
  }, [lights.on, theme, sky, glKey])
  // (and every half second, the round window's moon following the window, should it be moved; and its shadows as the rain is)
  // (item 834: its own light thinned under rain every frame, from what it's set to as the lights and the time of day are (keyBase))
  const keyBase = useRef(0)
  keyBase.current = look.sunIntensity
  // (item 1707: its colour as the part of the day has it, for a lightning strike's flash to go white-blue from and back to)
  // (item 1821: and under the rain's cloud, a storm's, greyed: sunGreyed)
  const keyColour = useMemo(() => new THREE.Color(look.sun), [look.sun])
  const keyCloud = useMemo(() => cloudLight(keyColour), [keyColour])
  const tinted = useRef(false)
  useFrame((st) => {
    const k = keyLight.current
    // (item 1686: darker still under a typhoon's clouds, the more as it gusts)
    // (item 1707: and under a thunderstorm's, darkening ahead of its rain (stormAt's gloom), lit by its lightning a moment)
    const f = FLASH_NOW.k
    let gain = 1
    if (k) {
      const base = keyBase.current * keyUnderRain(RAIN_NOW.k, WIND_NOW.k) * (1 - STORM_DARK * FLASH_NOW.gloom)
      k.intensity = base + KEY_FLASH * f
      gain = f > 0 && base > 1e-3 ? k.intensity / base : 1
      const grey = sunGreyed(cloudNow(RAIN_NOW.k)), tint = f > 0 || grey > 0.002
      if (tint || tinted.current) { k.color.copy(keyColour).lerp(keyCloud, tint ? grey : 0).lerp(KEY_FLASH_TINT, Math.min(1, f * 1.4)); tinted.current = tint }
    }
    // (not in the room as on the street: there only by the windows, and a near one's all over it)
    setIndoorFlash(ROOM_FLASH * FLASH_NOW.near, gain, WINDOW_FLASH * f)
    if (st.clock.elapsedTime - moonAt.current < 0.5) return
    moonAt.current = st.clock.elapsedTime
    placeKey()
  })

  // smoke off the grill: only once food on it is cooking through (Roasting sets it)
  const grillSmoke = useRef(0)
  const grillBlackSmoke = useRef(0)
  if (import.meta.env.DEV) Object.assign(window, { __smoke: grillSmoke })
  const dishLight = DISHES[active].light ?? {}


  // warm spot: per-dish position, strength and shadow softness, eased so switching dishes doesn't pop
  const spot = useRef<THREE.SpotLight>(null)
  const floor = useRef<THREE.ShadowMaterial>(null)
  useEffect(() => {
    const light = spot.current
    if (!light) return
    scene.add(light.target)
    return () => {
      scene.remove(light.target)
    }
  }, [scene])
  const spotGoal = useRef(new THREE.Vector3())

  // on every dish change (and when the viewport reshapes), glide the camera back to the home pose
  // so framing never drifts
  const homing = useRef(true)
  /** whether the flight to a view is under way (item 1473: scene/interact/camFlight, made once; and the speed the camera was last going in
   * one, and when: a view chosen in the middle of a flight carries on from it) */
  const fly = useRef(false)
  /** whether the flight into camera 1 (the research hold at the grill) is under way: the same flight, see the hold below */
  const lockFly = useRef(false)
  const flight = useMemo(() => new CamFlight(), [])
  const flyVel = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), was: new THREE.Vector3(), wasLook: new THREE.Vector3(), at: -1 }), [])
  const home = useRef(new THREE.Vector3())
  const homeTarget = useMemo(() => new THREE.Vector3(), [])
  // (what the camera was last homed for: a change in the canvas's own shape alone (the menu folding or opening, edit mode folding it) isn't a reason to
  // glide it back: it stays as it is, and only a new dish, the reset button, the overview or a resized window homes it)
  const homedFor = useRef<{ active: number; resetView: number; view: ViewId; w: number; h: number; camTry: number; fw: number; fh: number; fx: number; across: boolean } | null>(null)
  /** (item 1758) whether the view's turned, zoomed and its lens changed round the shop's own middle (item 1809: as scene/interact/shopFrame's rule
   * has it, `framed`): from the free view's framing (the game's or developer mode's) till the view's slid by hand, another view's chosen or
   * a fixed one's let go into the free one; otherwise round the point under the seen middle (item 1681). Going into developer mode (the menu
   * folded away, the framing held) it stays: the shop goes on turning round its middle */
  const centred = useRef(false)
  /** (item 1809) the free view as it was last framed: what the rule goes by */
  const framed = useRef<Framed>({ off: LOOK_FAR, yaw: 0, lean: 0 })
  /** (item 1758) the middle of what's seen the shop's stood about now, slid over to a new one (the menu folded away or brought back); that
   * middle and the lens's own offset as they were last frame, and whether the camera was being homed then */
  const seenNow = useRef(0)
  const seenWas = useRef<number | null>(null)
  const lensWas = useRef(0)
  const homingWas = useRef(false)
  /** (item 1634, the owner's 「啟示畫面位置應該就是camera 的1位置」) the camera not yet moved by the player since the page opened (not dragged, not
   * wheeled, no other view chosen): till then the free view's framing follows the stage as it settles (the board coming out as a kept game's
   * shop opens by itself once loaded, the stage narrowed to its 60%), so the look the page opens on is always camera 1's, the same as pressing
   * 1; after, the board coming or going slides nothing (item 1515) */
  const untouched = useRef(true)
  /** when the free view was first homed (ms): the opening look's settling lasts OPENING_MS from then, no longer (item 1515: the board coming
   * or going later slides nothing) */
  const firstHomed = useRef(-1)
  /** a view's placed camera not yet laid out when it was wanted (just loaded: turned about a middle not yet measured): looked for again */
  const [camTry, setCamTry] = useState(0)
  const atRest = useAtRest(`${size.width} ${size.height}`, `${frame.w} ${frame.h} ${frame.cx}`)
  // (where the camera glides to and looks at: the grill's home view, the whole shop, or a part of it; `home` itself stays the grill's, camera 1's base)
  const aimPos = useRef(new THREE.Vector3())
  const aimTarget = useMemo(() => new THREE.Vector3(), [])
  /** where a view looks from and at, as worked out (before any hand placing): the grill's own home, the whole shop, or a part of it seen from
   * the room's middle side, a little above, at about table height */
  const poseOf = (id: ViewId): { pos: THREE.Vector3; target: THREE.Vector3 } | null => {
    if (id === 'grill') return { pos: home.current.clone(), target: homeTarget.clone() }
    // (straight down from right above the shop's middle (item 181): a hair off toward the room's open side, so the bar's length lies across
    // the screen and the street side is at its foot, as in the overview)
    if (id === 'top') return { pos: TOP_AT.clone().add(new THREE.Vector3(0, TOP_UP, 0)).addScaledVector(TOP_OPEN, 0.01), target: TOP_AT.clone() }
    if (id === 'free') return DISHES[active].roast ? { pos: OVERVIEW_POSITION.clone(), target: OVERVIEW_TARGET.clone() } : null
    const spot = VIEW_SPOTS.find((v) => v.id === id)
    // (item 1386: a view that follows him, while a figure of him out on the floor's jobs stands in for his own: through that one's eyes)
    const anchor = spot?.follow && FOLLOW_STAND_IN.obj?.parent ? FOLLOW_STAND_IN.obj : spot?.anchor ? scene.getObjectByName(spot.anchor) : null
    if (!spot || !anchor) return null
    const at = anchor.getWorldPosition(new THREE.Vector3())
    const floor = OVERVIEW_TARGET.y - 1.5
    if (at.y < floor + 0.3) at.y += 0.9
    if (spot.shift) at.add(new THREE.Vector3(spot.shift[0], 0, spot.shift[1]))
    if (spot.aimUp) at.y += spot.aimUp
    // (one that follows: through his eyes (the owner's, 2026-11-10: first person; it was a portrait of him), carried along wherever he goes and
    // turning as he turns: from just in front of his face (so none of him's in the way), at his eyes' height, looking the way he faces and a
    // little down, at what's before him)
    // (just in front of his face now, at his nose's tip, and looking a little further down (item 771, the owner's 「第一人稱看的到手」): 0.42
    // out in front of him, his hands at the fire were behind the camera, never seen; from here what his hands do before him is in the
    // view's lower part, as one's own are)
    if (spot.follow) {
      // (item 1386: through a figure of him standing in for his own, his eyes as far up and out as on his own: by his own frame's units, not
      // the bar's the floor's figures of him are in (by those, the view was 27 cm over his eyes))
      const own = anchor === FOLLOW_STAND_IN.obj && spot.anchor ? scene.getObjectByName(spot.anchor) ?? anchor : anchor
      const frame = own.parent ?? own
      frame.updateWorldMatrix(true, false)
      anchor.updateWorldMatrix(true, false)
      const p = anchor.position
      const fwd = new THREE.Vector3(0, 0, OWNER_FACING).transformDirection(anchor.matrixWorld).setY(0).normalize()
      const unit = frame.getWorldScale(new THREE.Vector3()).x
      const eye = own === anchor
        ? anchor.getWorldPosition(new THREE.Vector3()).setY(frame.localToWorld(new THREE.Vector3(p.x, p.y + BOSS_EYE.up, p.z)).y)
        : anchor.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, BOSS_EYE.up * unit, 0))
      eye.addScaledVector(fwd, (own === anchor ? BOSS_EYE.out : THREE.MathUtils.lerp(BOSS_EYE.standInOut, BOSS_EYE.standInStill, standStill.current.k)) * unit)
      return { pos: eye, target: eye.clone().addScaledVector(fwd, 1.6 * unit).add(new THREE.Vector3(0, -BOSS_EYE.down * unit, 0)) }
    }
    // (seen from the way the whole shop's overview looks in: from the open side of the room, so the walls are always behind what's seen,
    // never the empty outside; from the room's middle a part by the open side looked out into nothing)
    const fromOpen = spot.from ? new THREE.Vector3(spot.from[0], 0, spot.from[1]).normalize() : spot.faceOn
      ? new THREE.Vector3(0, 0, 1).transformDirection(anchor.matrixWorld).setY(0).normalize()
      : OVERVIEW_POSITION.clone().sub(OVERVIEW_TARGET).setY(0).normalize()
    return { pos: at.clone().addScaledVector(fromOpen, spot.back ?? 2).add(new THREE.Vector3(0, spot.up ?? 1.4, 0)), target: at }
  }
  // (where each view's camera stands and what it looks at, for edit mode to make what it has in sight its area: from the camera placed by hand,
  // if it has been, as the view itself goes; none while any view's part of the room is still loading)
  const poseNow = useRef(poseOf)
  poseNow.current = poseOf
  useEffect(() => {
    setViewCams(() => {
      const cams: ViewCam[] = []
      for (const v of VIEW_SPOTS) {
        if (v.id === 'free' || v.id === 'top' || v.follow || v.aside) continue
        const def = poseNow.current(v.id)
        // (item 1923: the room upstairs, there only once it's been gone up to, holds up nothing: with it in the way no piece put in the shop or moved since had
        // gone into its area in anyone's browser that opened the editor from downstairs)
        if (!def && v.lazy) continue
        if (!def) return null
        const eye = def.pos.clone(), target = def.target.clone()
        const cam = scene.getObjectByName(`viewcam-${v.id}`)
        // (what it's a view of: the part of the room it's named for (its frame may be moved off it, into the room); a camera placed by hand,
        // what it now looks at)
        const anchor = v.anchor ? scene.getObjectByName(v.anchor) : null
        let subject = anchor ? anchor.getWorldPosition(new THREE.Vector3()) : target.clone()
        if (cam && viewCamPlaced(v.id)) {
          cam.updateWorldMatrix(true, false)
          cam.getWorldPosition(eye)
          target.copy(eye).addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())), def.pos.distanceTo(def.target))
          subject = target.clone()
        }
        // (a 16:9 frame, whatever the window's shape: the areas are the shop's, not the window's)
        cams.push({ id: v.id, eye: eye.toArray(), target: target.toArray(), subject: subject.toArray(), fov: (camera as THREE.PerspectiveCamera).fov ?? 40, aspect: 16 / 9, sight: v.sight })
      }
      return cams
    })
    return () => setViewCams(null)
  }, [scene, camera])
  useEffect(() => {
    // (item 1833: once the window's come to rest, the stage in it; one as small as a phone's not framed for, the shop out of sight under its card
    // (game/system/device): framed again as it's seen again)
    if (!atRest) return
    if (showsFlat({ width: window.innerWidth, height: window.innerHeight, mobile: false })) { homedFor.current = null; return }
    const was = homedFor.current
    // (item 1515: with no board out, the free view fitted to the whole window; with it out, to the stage beside it)
    const acrossNow = (!ai || menuFolded) && frame.w > 0 && frame.h > 0 && frame.w < size.width - 1
    homedFor.current = { active, resetView, view, w: size.width, h: size.height, camTry, fw: frame.w, fh: frame.h, fx: frame.cx, across: acrossNow }
    if (view !== 'free') untouched.current = false
    // (item 1634: the stage settled differently while the opening look's untouched: framed again for it)
    const opening = firstHomed.current < 0 || performance.now() - firstHomed.current < OPENING_MS
    const restaged = untouched.current && opening && view === 'free' && !editing && !!was && (was.fw !== frame.w || was.fh !== frame.h || was.fx !== frame.cx || was.across !== acrossNow)
    if (was && was.active === active && was.resetView === resetView && was.view === view && was.w === size.width && was.h === size.height && was.camTry === camTry
      && frame.w > 0 && frame.h > 0 && !restaged
      // (item 1976: a view with nothing past it (the yard's): over to the middle of what's seen now, the board come out or gone)
      && !(was.across !== acrossNow && !editing && spotNow?.alone)) return
    // (gone over to the free view where the camera stands (entering edit mode): not homed)
    if (HOLD_POSE.next && view === 'free') { HOLD_POSE.next = false; return }
    /** (item 1758) framed about the shop's middle */
    let centre = false
    const focus = new THREE.Vector3(0, DISHES[active].focusY, 0)
    // (a phone's stage sits above the menu inside a full-height canvas: what fits it is the stage's width against
    // the canvas height, and it mustn't back off just because the menu was folded away)
    const phoneStage = frame.h > 0 && frame.h < size.height * 0.95 || (frame.w < 700 && size.height > size.width)
    const scale = phoneStage ? Math.min(3.4, (1.3 / (frame.w / size.height)) * 0.92) : cameraDistanceScale(aspect)
    home.current.set(...CAMERA_POSITION).sub(focus).multiplyScalar(scale).add(focus)
    homeTarget.copy(focus)
    // (item 1678: looking at the cook table where it stands, slid with the kitchen)
    if (DISHES[active].roast) { home.current.add(KITCHEN_SLID); homeTarget.add(KITCHEN_SLID) }
    aimPos.current.copy(home.current)
    aimTarget.copy(homeTarget)
    const def = view === 'free' && phoneStage ? null : poseOf(view)
    if (def) { aimPos.current.copy(def.pos); aimTarget.copy(def.target) }
    // (a view whose camera was placed by hand in edit mode (its camera marker moved or turned): from there, looking the way it points)
    const cam = scene.getObjectByName(`viewcam-${view}`)
    // (its marker still being laid out, as when the shop's just loaded (the free view first of all): the view waits for it, so the first
    // look is the same as choosing the view again)
    const laidOut = (o: THREE.Object3D | null | undefined) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return !!o }
    if (def && viewCamPlaced(view) && !laidOut(cam) && camTry < 60) {
      const t = window.setTimeout(() => setCamTry((n) => n + 1), 100)
      return () => window.clearTimeout(t)
    }
    if (def && cam && viewCamPlaced(view)) {
      cam.updateWorldMatrix(true, false)
      cam.getWorldPosition(aimPos.current)
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()))
      aimTarget.copy(aimPos.current).addScaledVector(dir, def.pos.distanceTo(def.target))
    }
    // (a longer or shorter lens than the usual, the camera dollied back or in to keep the same framing, as a cameraman would: a narrower lens
    // from where the wider one stood cropped the overview's walls)
    const lens = VIEW_SPOTS.find((v) => v.id === view)?.fov
    // (item 1492, the owner's 「自由視角的攝影機在往後移一些」「要看到全部」: the free view looks the way its camera's turned (edit mode) and
    // stands where the whole shop is in the stage with room round it, in its middle, whatever the window's shape (scene/interact/frameFit,
    // data/views' SHOP_OUTLINE and FREE_ROOM): it stood 23.1 off what it looked at, on the line through its camera's place (held there by
    // the cap below), and at 1920x911 the plot's front, the entrance's eaves and the back wall's top were out of the frame; now 35.3. The
    // orbit controls and the wheel let it stand that far off and a little further)
    // (item 2016: and the room upstairs, about its own middle, by the same rule: it had been looked at as a fixed view is, on the stage's line (30% across the window with no board out), and turned round
    // whatever lay under the middle of the window, metres to its right: a drag swung it off the page)
    const about = view === 'free' ? { line: OUTLINE, mid: MIDDLE, far: farLook } : view === 'upstairs' ? { line: UP_OUTLINE, mid: UP_MID, far: farUp } : null
    if (def && lens && !editing && about) {
      const fwd = aimTarget.clone().sub(aimPos.current).normalize()
      // (item 1515, the owner's 「1515鏡頭應該是這樣」, their picture at 05:00, shut: the shop in the middle of the whole window with room above
      // and below, set so by hand; the view had put it in the stage's 60% at the left and the rest of the window stood empty: the board at the
      // right is out only while the shop's open (app/screen/AppDialogs), and folded away by its tab the stage keeps its 60% (so nothing slides
      // as it goes). With no board out (shut, or its menu folded), fitted to the whole window: the camera still looks through the stage's
      // middle, the shop set off to the window's. The board out, to the stage beside it, as before. As the view's chosen (1, its menu, coming
      // back to it), not as the board comes or goes)
      const across = acrossNow
      const wide = across ? size.width / frame.h : aspect, shift = across ? (size.width / 2 - frame.cx) / (frame.h / 2) : 0
      // (item 1758, the owner's 「整個模型的 Center Pointer 應為正中間」「這樣模型在轉才不會有偏差」「pointer center 要在正中心」: about the
      // shop's own middle (MIDDLE), its target as deep; turned, zoomed and its lens changed round it (`centred`, below). It had been fitted by its
      // outline's edges, its target on the stage's line 2.8 m under the ground: at 1600x900 the shop's middle was slid 145 px as the view was
      // turned and 201 px more as the wheel brought it in. Item 1809, the owner's 「按數字鍵1的時候，模型可以置中些」: the shop's outline as far
      // from the one side as from the other (its middle itself dead in the middle, the shop stood 79 px right of it at 1920x911))
      const share = frame.h > 0 ? frame.h / size.height : 1
      const off = fitAll(about.line, fwd, lens, wide, FREE_ROOM, share, aimPos.current, aimTarget, shift, about.mid)
      about.far.current = Math.max(LOOK_FAR, off * FAR_SPARE)
      framed.current = { off, yaw: yawOf(aimPos.current, aimTarget), lean: leanOf(about.line, about.mid, fwd, off, Math.tan(THREE.MathUtils.degToRad(lens) / 2) * share * shift),
        ...(view === 'upstairs' ? { at: UP_MID } : {}) }
      centre = true
    } else if (def && view === 'free' && editing && camera instanceof THREE.PerspectiveCamera) {
      // (item 1758: the developer mode's overview (not fitted: as it's framed there, its camera as placed) slid across so the shop's middle is
      // under the seen middle, its target as deep, through the lens it'll be seen through there)
      const pc = new THREE.PerspectiveCamera().copy(camera, false)
      pc.fov = fovGoal.current
      pc.updateProjectionMatrix()
      bringUnder(MIDDLE, aimPos.current, aimTarget, pc.projectionMatrixInverse, seenX.current, 0)
      const off = aimPos.current.distanceTo(aimTarget), m = pc.projectionMatrix.elements
      framed.current = { off, yaw: yawOf(aimPos.current, aimTarget),
        lean: leanOf(OUTLINE, MIDDLE, aimTarget.clone().sub(aimPos.current).normalize(), off, (seenX.current + m[8]) / m[0]) }
      standAt(framed.current, aimPos.current, aimTarget, off, pc.projectionMatrix, pc.projectionMatrixInverse, seenX.current)
      centre = true
    } else if (def && lens && !editing) {
      // (from as far as it was ever seen from: the overview's stood further than the controls let it, and was held at their limit, 20)
      const arm = aimPos.current.clone().sub(aimTarget)
      arm.setLength(Math.min(arm.length(), 20) * Math.tan((CAMERA_FOV * Math.PI) / 360) / Math.tan((lens * Math.PI) / 360))
      aimPos.current.copy(aimTarget).add(arm)
      // (item 1976: the yard behind the shop, nothing past it but the dark: slid across to the middle of what's seen, as the whole shop is; at the stage's it stood off
      // to the left with no board out, two fifths of the window empty beside it)
      if (spotNow?.alone && camera instanceof THREE.PerspectiveCamera) {
        const pc = new THREE.PerspectiveCamera().copy(camera, false)
        pc.fov = lens
        pc.updateProjectionMatrix()
        bringUnder(aimTarget.clone(), aimPos.current, aimTarget, pc.projectionMatrixInverse, seenX.current, -pc.projectionMatrix.elements[9])
      }
    }
    if (view === 'free' && firstHomed.current < 0) firstHomed.current = performance.now()
    centred.current = centre
    seenNow.current = seenX.current
    homing.current = true
    fly.current = false
    stopGlide(glide.current)
    letGo.current = false
  }, [active, aspect, resetView, view, frame.w, frame.h, frame.cx, size.width, size.height, atRest, camTry, ai, menuFolded, camera])

  /** (item 1809, the owner's 「縮放帶點物理，像是mac滑鼠滾軸那樣的感覺」) the wheel's zoom, going on by itself (scene/interact/zoomGlide); and how
   * near and how far it's let go just now (the controls' own bounds a hair wider while it's going, for the give at its ends) */
  const glide = useRef(newGlide())
  const reach = useRef({ near: 1.8, far: LOOK_FAR })
  /** (item 1758) the seen middle (−1..1) the wheel zooms into (the view not about the shop's middle), read as a zoom begins */
  const zoomSeen = useRef<[number, number]>([0, 0])
  /** (item 1758) when the last frame was, by the page's own clock (ms; 0 before the first): the camera's moves go by it, not the game's */
  const camWas = useRef(0)
  /** (item 1641) where the orbit's pivot was the frame before: a pivot slid by hand off the shop is kept from going further off than that */
  const pivotWas = useMemo(() => new THREE.Vector3(), [])
  /** how near the grill's held view is drawn (1: camera 1 as it is; LOCK_NEAR, the nearest), by the wheel */
  const lockGlide = useRef(newGlide())
  const lockZoomNow = useRef(1)
  /** and how far it's turned round its target there (yaw, pitch in radians), by a right-button drag: only a little either way */
  const lockTurn = useRef({ yaw: 0, pitch: 0 })
  const lockTurnNow = useRef({ yaw: 0, pitch: 0 })
  /** (item 1681) the seen middle (−1..1, the projection's) camera 1 is turned round, read as the right button goes down: null, round its target */
  const lockSeen = useRef<[number, number] | null>(null)
  /** (item 1641) a fixed view let go into the free one where the camera is (HOLD_POSE: not flown to the free view's own place), a flight it
   * was in stopped there, the controls' turning, sliding and zooming on at once: what a drag or the wheel on it does */
  const letGoNow = useCallback(() => {
    if (letGo.current) return
    letGo.current = true
    centred.current = false
    homing.current = false
    fly.current = false
    const c = controls.current
    if (c) { c.rotateSpeed = 1; c.panSpeed = 1; c.zoomSpeed = 1 }
    HOLD_POSE.next = true
    onViewRef.current('free')
  }, [])
  useEffect(() => {
    const el = gl.domElement
    const onWheel = (e: WheelEvent) => {
      const c = controls.current
      if (!c) return
      e.preventDefault()
      // (held at the grill: the wheel only brings the camera a little nearer, along its line, never further out than camera 1)
      if (lockRef.current) { pushGlide(lockGlide.current, wheelPx(e as WheelEvent & { wheelDeltaY?: number })); return }
      // (a fixed view: let go into the free one where it is, and zoomed as that one is (item 1641); the owner's, nearer him or further, and in at
      // its nearest his own eyes (item 1950))
      if (spotRef.current) {
        if (followRef.current) { bossView.wheel(wheelPx(e as WheelEvent & { wheelDeltaY?: number })); return }
        letGoNow()
      }
      homing.current = false
      untouched.current = false
      // (developer mode: two fingers on a trackpad slide the view across, a pinch zooms; a mouse's wheel zooms as ever)
      const how = editRef.current ? wheelIntent(e as WheelEvent & { wheelDeltaY?: number }) : 'zoom'
      if (how === 'pan') {
        const d = camera.position.distanceTo(c.target) * 0.0012
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
        const upward = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
        const move = right.multiplyScalar(e.deltaX * d).add(upward.multiplyScalar(-e.deltaY * d))
        camera.position.add(move)
        c.target.add(move)
        stopGlide(glide.current)
        centred.current = false
        c.update()
        return
      }
      // (item 1758: at a zoom's start, whether it's into the shop's middle (the view as framed about it) or the point under the seen middle)
      if (!glide.current.on) {
        if (centred.current && !standing(framed.current, camera.position, c.target, camera.projectionMatrix, seenNow.current)) centred.current = false
        zoomSeen.current = seenMiddle(el, stageRight.current)
      }
      // (item 1809: each notch a push, the frame below carries it on, within the controls' own bounds)
      if (how === 'pinch') pushGlide(glide.current, e.deltaY, PINCH)
      else pushGlide(glide.current, wheelPx(e as WheelEvent & { wheelDeltaY?: number }))
    }
    // (held at the grill: a right-button drag turns the view a little round what it looks at; the left button stays for the food)
    let drag: { x: number; y: number } | null = null
    const onDown = (e: PointerEvent) => {
      if (!lockRef.current || e.button !== 2) return
      drag = { x: e.clientX, y: e.clientY }
      lockSeen.current = seenMiddle(el, stageRight.current)
    }
    const onMove = (e: PointerEvent) => {
      if (!drag || !lockRef.current) return
      const t = lockTurn.current
      t.yaw = THREE.MathUtils.clamp(t.yaw - (e.clientX - drag.x) * 0.0025, -0.2, 0.2)
      t.pitch = THREE.MathUtils.clamp(t.pitch + (e.clientY - drag.y) * 0.0025, -0.1, 0.1)
      drag = { x: e.clientX, y: e.clientY }
    }
    const onUp = () => { drag = null }
    const onMenu = (e: MouseEvent) => { if (lockRef.current) e.preventDefault() }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    el.addEventListener('contextmenu', onMenu)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      el.removeEventListener('contextmenu', onMenu)
    }
  }, [gl, camera, letGoNow, bossView])
  // (item 1641, the owner's 「再轉的時候，有時候3D鏡頭會卡卡，會需要 Reset」: a drag on a fixed view did nothing, its controls off, and only the
  // eye button's menu brought the turning back.) The controls are on in a fixed view too, turning, sliding and zooming nothing (their speeds
  // 0, the frame below) till a press they took has moved LET_GO_PX (a carry that took the press turned them off first: the owner, the cat, a
  // drink, a plate): then the view's let go into the free one where the camera is, and the rest of the drag turns or slides it from where
  // the pointer is then (no jump); under that it's a click, and the view's as it was. And a press whose letting go the page never heard (the
  // button let go of outside the window, the window left in the middle of a drag): ended at the next move over the page with no button held,
  // the controls' and any carry's, where the view went on turning with every move after it, the button up, till the next click
  useEffect(() => {
    const c = controls.current
    if (!c) return
    let at: { x: number; y: number } | null = null
    let press: { x: number; y: number } | null = null
    let held = false
    const down = (e: PointerEvent) => { at = { x: e.clientX, y: e.clientY }; if (e.pointerType === 'mouse') held = true }
    const up = () => { held = false }
    const start = () => { press = spotRef.current && !letGo.current ? at : null }
    const end = () => { press = null }
    const move = (e: PointerEvent) => {
      if (held && e.pointerType === 'mouse' && e.buttons === 0) {
        held = false
        press = null
        document.dispatchEvent(new PointerEvent('pointerup', { pointerId: e.pointerId, pointerType: 'mouse', isPrimary: true, clientX: e.clientX, clientY: e.clientY,
          screenX: e.screenX, screenY: e.screenY, bubbles: true }))
        return
      }
      if (press && letsGo({ fixed: spotRef.current, follow: followRef.current, taken: true, moved: Math.hypot(e.clientX - press.x, e.clientY - press.y) })) {
        press = null
        letGoNow()
      }
    }
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('pointercancel', up, true)
    window.addEventListener('pointermove', move, true)
    c.addEventListener('start', start)
    c.addEventListener('end', end)
    return () => {
      window.removeEventListener('pointerdown', down, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('pointercancel', up, true)
      window.removeEventListener('pointermove', move, true)
      c.removeEventListener('start', start)
      c.removeEventListener('end', end)
    }
  }, [letGoNow])
  /** (item 1386) which figure of him a following view is on (null: his own), whether it was on one last frame, and from the last hand-over:
   * how long ago, where the view was and which way it looked */
  const handover = useRef({ by: null as THREE.Object3D | null, on: false, t: HANDOVER_S, pos: new THREE.Vector3(), aim: new THREE.Vector3() })
  /** (item 1386) the figure of him out on the floor a following view's through: where it was last frame, how long it's stood still, and how
   * far its eyes are drawn in to its face (0 to 1) */
  const standStill = useRef({ obj: null as THREE.Object3D | null, at: new THREE.Vector3(), still: 0, k: 0 })
  // (developer mode navigates without a middle button or Alt, for a Mac's trackpad and two-button mouse (the owner's): the left button on
  // empty space turns the view (on a piece or a handle it's theirs: what's under the pointer is r3f's hovered), Shift with it or the right
  // button pans, the wheel or a pinch dollies, two fingers on a trackpad pan (onWheel); Maya's Alt ways as before. A frames the whole shop)
  useEffect(() => {
    const c = controls.current
    if (!c) return
    if (!editing) { c.enableRotate = true; c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN }; return }
    c.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.DOLLY }
    const alt = (e: KeyboardEvent | PointerEvent) => { c.enabled = e.altKey }
    // (a press with the left button on no piece and no handle (the empty space round the room, or a wall, the floor, the bar: the room itself),
    // where and when; let go again without having moved, a click: nothing chosen any more (item 213, the owner's 「當我點選空白處時，要取消選取」;
    // r3f's own click and missed click never come in edit mode: the 3D view's clicks are swallowed, below))
    let blank: { x: number; y: number } | null = null
    const down = (e: PointerEvent) => {
      c.mouseButtons.RIGHT = e.altKey ? THREE.MOUSE.DOLLY : THREE.MOUSE.PAN
      // (only something solid, or a handle: a lamp's glow over the wall isn't something)
      const hits = [...getThree().internal.hovered.values()].filter((h) => h.object.userData.gizmo || solidHit(h.object))
      const onSomething = hits.length > 0
      c.enabled = e.altKey || e.button === 1 || e.button === 2 || (e.button === 0 && !onSomething)
      // (what's nearest under the pointer, solid: a piece or a handle, or the room)
      const first = hits.sort((a, b) => a.distance - b.distance)[0]
      const onPiece = !!first && (first.object.userData.gizmo || first.object.userData.editHandle || pieceOf(first.object) !== null)
      blank = e.button === 0 && !e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && !onPiece ? { x: e.clientX, y: e.clientY } : null
    }
    const up = (e: PointerEvent) => {
      c.enabled = false
      if (blank && Math.hypot(e.clientX - blank.x, e.clientY - blank.y) < 4) deselectAll()
      blank = null
    }
    const keyUp = (e: KeyboardEvent) => { if (e.key === 'Alt') c.enabled = false }
    c.enabled = false
    window.addEventListener('keydown', alt)
    window.addEventListener('keyup', keyUp)
    gl.domElement.addEventListener('pointerdown', down, true)
    window.addEventListener('pointerup', up)
    const all = () => { onView('free') }
    window.addEventListener('edit-frame-all', all)
    return () => {
      window.removeEventListener('keydown', alt)
      window.removeEventListener('keyup', keyUp)
      gl.domElement.removeEventListener('pointerdown', down, true)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('edit-frame-all', all)
      c.enabled = true
    }
  }, [editing, gl])
  // (item 1681, the owner's 「轉模型的時候記得要在畫面正中間的中心點，這樣轉才順。」: the controls turn round their target, which is at the
  // stage's middle; with the menu folded away (a shop not open yet, developer mode) that's well left of the middle of what's seen. As a turn
  // begins, the point under the seen middle (as deep as the target) is taken, and each turn of the controls (and its easing to a stop) carries
  // the camera and its target round that point as well (scene/interact/screenPivot): it stays where it is on the screen and the room goes round
  // it. A slide doesn't turn them, so isn't carried; the picture's framing is as it was. Item 1758: in the free view as it's framed (`centred`)
  // it's the shop's own middle that's gone round (item 1809: the camera put where scene/interact/shopFrame's rule has it for the way it looks and
  // how far off it is now); and the controls' own pinch (a touch screen's two fingers) is carried as well, brought in round the point
  // (pivotShift's k). A press stops the wheel's glide where it is)
  useEffect(() => {
    const c = controls.current
    if (!c) return
    const piv = { on: false, until: Infinity }
    // (item 1758: the last press's button and keys, taken before the controls have it: whether the drag it starts slides the view, as
    // three-stdlib's OrbitControls takes them (its own state isn't to be read): its button's action PAN, or ROTATE with Ctrl, Cmd or Shift;
    // a touch never slides here (one finger's the dishes', two turn and pinch))
    const press = { button: -1, keys: false }
    const pressed = (e: PointerEvent) => { press.button = e.pointerType === 'touch' ? -1 : e.button; press.keys = e.ctrlKey || e.metaKey || e.shiftKey }
    const slides = () => {
      const b = press.button, mb = c.mouseButtons
      const act = b === 0 ? mb.LEFT : b === 1 ? mb.MIDDLE : b === 2 ? mb.RIGHT : undefined
      return (act === THREE.MOUSE.PAN && !press.keys) || (act === THREE.MOUSE.ROTATE && press.keys)
    }
    const begin = () => {
      // (item 1950: the owner's view turned round him)
      if (bossView.on) { piv.on = false; return }
      piv.on = true
      piv.until = Infinity
      if (glide.current.on) haltGlide(glide.current, camera.position.distanceTo(c.target), reach.current.near, reach.current.far)
      // (item 1758: slid by hand, the shop's middle's no longer what's turned round: the point under the seen middle is)
      if (slides() || (centred.current && !standing(framed.current, camera.position, c.target, camera.projectionMatrix, seenNow.current))) centred.current = false
      const [nx, ny] = seenMiddle(gl.domElement, stageRight.current)
      pointUnder(camera.position, c.target, camera.projectionMatrixInverse, nx, ny, PIV_P)
      PIV_FROM.subVectors(camera.position, c.target)
    }
    const end = () => { piv.until = performance.now() + PIV_TAIL }
    const moved = () => {
      if (!piv.on) return
      if (performance.now() > piv.until || homing.current || lockRef.current || bossView.on) { piv.on = false; return }
      if (centred.current) {
        standAt(framed.current, camera.position, c.target, camera.position.distanceTo(c.target), camera.projectionMatrix, camera.projectionMatrixInverse, seenNow.current)
        PIV_FROM.subVectors(camera.position, c.target)
        return
      }
      PIV_TO.subVectors(camera.position, c.target)
      pivotShift(c.target, PIV_P, PIV_FROM, PIV_TO, PIV_D)
      PIV_FROM.copy(PIV_TO)
      if (PIV_D.lengthSq() < 1e-12) return
      camera.position.add(PIV_D)
      c.target.add(PIV_D)
    }
    window.addEventListener('pointerdown', pressed, true)
    c.addEventListener('start', begin)
    c.addEventListener('end', end)
    c.addEventListener('change', moved)
    return () => {
      window.removeEventListener('pointerdown', pressed, true)
      c.removeEventListener('start', begin)
      c.removeEventListener('end', end)
      c.removeEventListener('change', moved)
    }
  }, [camera, gl, bossView])
  useFrame((rs, delta) => {
    const k = reducedMotion ? 1 : Math.min(1, delta * 6)
    // (item 1758: the camera's own moves (the lens eased, the slide onto the shop's middle, a flight to a view, the wheel's glide) in the real
    // time since the last frame, not the game's: developer mode stands the game still (game/world/pause, GAME_SPEED 0, item 1547), every
    // frame's delta 0, and they stood still with it: there the wheel zoomed nothing, A and the views' keys flew nowhere, the lens stayed)
    const nowMs = performance.now()
    const camDt = camWas.current > 0 ? Math.min(CAM_STEP_MAX, Math.max(0, (nowMs - camWas.current) / 1000)) : 0
    camWas.current = nowMs
    // (the lens eased to the view's own; item 1473: flying to a view, changed with the flight instead, there when the camera is)
    const pc = camera as THREE.PerspectiveCamera
    // (item 1758: the middle of what's seen moved (the menu folded away or brought back: developer mode folds it, the board comes out as the shop
    // opens), 320 px at 1600x900, or the lens's own offset did, or the camera's just been homed (either may have moved while it flew), with the
    // view about the shop's middle: slid over with it, eased, so the shop stays in the middle of what's seen and is turned round there; moved
    // some other way, it's no longer about it)
    const cc = controls.current
    const settled = homingWas.current && !homing.current
    homingWas.current = homing.current
    const offset = pc.projectionMatrix.elements[8]
    const lensMoved = offset !== lensWas.current
    if (cc && centred.current && !homing.current && !letGo.current) {
      if ((seenWas.current !== seenX.current || lensMoved || settled) && !standing(framed.current, camera.position, cc.target, pc.projectionMatrix, seenNow.current, true)) centred.current = false
      const dx = seenX.current - seenNow.current
      if (centred.current && (dx !== 0 || lensMoved)) {
        seenNow.current += Math.abs(dx) < 1e-3 || reducedMotion ? dx : dx * Math.min(1, camDt * 6)
        standAt(framed.current, camera.position, cc.target, camera.position.distanceTo(cc.target), pc.projectionMatrix, pc.projectionMatrixInverse, seenNow.current)
      }
    }
    seenWas.current = seenX.current
    lensWas.current = offset
    if (!((homing.current && fly.current) || lockFly.current || bossView.on) && Math.abs(pc.fov - fovGoal.current) > 0.01) {
      const was = pc.fov
      const c = controls.current
      // (item 1758: the free view's lens changed going into developer mode and out (35 to 40 and back) about the projection's centre, the stage's:
      // the shop's middle slid 43 px off the middle of what's seen at 1600x900 and the view then turned round another point. The camera's slid
      // across as the lens changes instead, to where shopFrame's rule has it)
      const hold = !!c && centred.current && !letGo.current && !homing.current
        && standing(framed.current, camera.position, c.target, pc.projectionMatrix, seenNow.current)
      if (c && centred.current && !hold && !letGo.current && !homing.current) centred.current = false
      pc.fov += (fovGoal.current - pc.fov) * (reducedMotion ? 1 : Math.min(1, camDt * 4)); pc.updateProjectionMatrix()
      if (hold) standAt(framed.current, camera.position, c.target, camera.position.distanceTo(c.target), pc.projectionMatrix, pc.projectionMatrixInverse, seenNow.current)
      lensWas.current = pc.projectionMatrix.elements[8]
      // (item 1641: a fixed view let go into the free one, its lens eased to the free view's: the camera backed off or brought in along its line
      // with it (orbitGuard's lensRatio), what it looks at kept as big as it was: nothing zooms in or out as the drag begins)
      if (letGo.current && !spotLock && c) {
        const kd = lensRatio(was, pc.fov)
        camera.position.sub(c.target).multiplyScalar(kd).add(c.target)
      }
    } else if (letGo.current && !spotLock) letGo.current = false
    // slide dishes along X; a dish that wraps from one side to the other jumps instead of crossing the stage
    groups.current.forEach((g, i) => {
      if (!g) return
      const target = slot(i, active, DISHES.length) * SPACING
      if (Math.abs(target - g.position.x) > SPACING * 1.5) g.position.x = target
      else g.position.x += (target - g.position.x) * k
      g.visible = Math.abs(g.position.x) < SPACING * 0.98
    })

    const focusY = DISHES[active].focusY
    const s = spot.current
    if (s) {
      // (item 1338, the owner's 「店內光源不夠精準」: in the lamp over the hearth, straight down from its bulb, once it's hung (shops/grill/decor/
      // hearthLamp: it shone from 2 m over the room's top with nothing there); till then, where the dish's light was)
      const lamp = HEARTH_LAMP.set ? HEARTH_LAMP.at : null
      if (lamp) { s.position.copy(lamp); s.target.position.set(lamp.x, lamp.y - 1, lamp.z) }
      else { s.target.position.set(0, focusY, 0).add(KITCHEN_SLID); s.position.lerp(spotGoal.current.set(...(dishLight.spotPosition ?? SPOT_POSITION)).add(KITCHEN_SLID), k) }
      // (item 1127, the owner's 「燈都關了，這邊不該亮」「除非有炭火」: the room's lamps' light, out with them (lampGlow, as it's first given;
      // eased straight back up to its full strength here every frame, the cook table lit with the lamps out); a fire lights it with its own)
      s.intensity += (look.spot * (lamp ? HEARTH_LAMP_K : dishLight.spotIntensity ?? 1) * lampGlow(lights.on) - s.intensity) * k
      HEARTH_LAMP.k = lamp ? s.intensity / (LIGHTING.night.spot * HEARTH_LAMP_K) : 0
      HEARTH_LAMP.fire = look.fire * heat.current / LIGHTING.night.fire
      s.shadow.radius = dishLight.shadowSoftness ?? SPOT_SOFTNESS
    }
    if (floor.current) {
      const goal = dishLight.shadowOpacity ?? look.shadowOpacity
      floor.current.opacity += (goal - floor.current.opacity) * k
    }

    const c = controls.current
    // (item 2016, the owner's 「然後2樓視角要跟一樓一樣可以360度轉。」: upstairs within just the bounds the shop has (the controls' own, below), only as far off as that room's framing is. Items 426 and 1640
    // had let it go all the way round, but no lower than 18 degrees nor steeper than 73, no nearer than 5 nor further than 19, and never slid)
    if (c) {
      // (item 1492: as far off as the free view stands to have the whole shop in, and a little further)
      c.maxDistance = view === 'upstairs' ? farUp.current : farLook.current
      // (item 1758: the free view's target as deep as the shop's middle, 3.36 under the shop's floor (data/views' SHOP_FLOOR_Y): brought in by
      // the wheel or the controls, or turned low, the camera's kept over the floor as it was with the middle on it, 1.8 past where its line to
      // the target comes up through the floor (orbitGuard's nearOver; the target slid out over the street or the yard, where there's no floor
      // over it, as near as ever: underShop); not while it flies to a view, and other views as ever)
      c.minDistance = view === 'free' && !homing.current
        ? nearOver(1.8, camera.position.distanceTo(c.target), camera.position.y - c.target.y, (SHOP_FLOOR_Y - c.target.y) * underShop(c.target.x, c.target.z)) : 1.8
      // (item 1809: how near and how far the wheel's glide goes: these; the controls, which hold the camera to them each frame, a hair wider while
      // it's going, for the give at its ends)
      const r = reach.current
      r.near = Math.max(1.8, c.minDistance)
      r.far = Math.max(r.near, c.maxDistance)
      const give = glide.current.on ? Math.exp(GLIDE.give + 0.01) : 1
      c.minDistance /= give
      c.maxDistance = r.far * give
    }
    // (item 1641: a fixed view's controls on, turning, sliding and zooming nothing till a drag on it lets it go into the free view (above);
    // off only at the grill's hold below; item 1950: in the owner's view they turn it round him, app/bossView, as near him as it comes)
    if (c) { const s = spotLock && !followView && !letGo.current ? 0 : 1; c.rotateSpeed = s; c.panSpeed = s; c.zoomSpeed = s }
    if (c && bossView.on) bossView.bounds(c)
    // (item 1386: a figure of him out on the floor standing still at a job: its eyes drawn in to its face (BOSS_EYE.standInStill), out again as
    // it sets off)
    const si = FOLLOW_STAND_IN.obj, st = standStill.current
    if (si) {
      si.getWorldPosition(STAND_AT)
      const moved = st.obj === si ? STAND_AT.distanceTo(st.at) : Infinity
      if (st.obj !== si) { st.obj = si; st.still = 0; st.k = 0 }
      st.at.copy(STAND_AT)
      st.still = moved <= STAND_STILL.speed * delta ? st.still + delta : 0
      st.k += ((st.still > STAND_STILL.after ? 1 : 0) - st.k) * (reducedMotion ? 1 : Math.min(1, delta * STAND_STILL.rate))
    } else if (st.obj) { st.obj = null; st.still = 0; st.k = 0 }
    // (a view that follows what it looks at (the owner, about his grill): its aim moved on with him every frame, the camera gliding after)
    const follow = VIEW_SPOTS.find((v) => v.id === view)?.follow && spotLock ? poseOf(view) : null
    // (first person: held to his eyes at once)
    if (c && follow) {
      // (item 1386: handed from his own figure to one out on the floor's jobs, or back: from where the view was, eased onto the new one's
      // eyes over HANDOVER_S, its facing turned the short way round (the two not stood quite as one, through his eyes it swung there at once);
      // coming into the view, held to them at once)
      const h = handover.current, by = FOLLOW_STAND_IN.obj
      if (h.by !== by) {
        h.by = by
        if (h.on) { h.t = 0; h.pos.copy(camera.position); h.aim.copy(c.target).sub(camera.position) }
      }
      h.on = true
      if (h.t < HANDOVER_S && !reducedMotion) {
        h.t += delta
        const s = Math.min(1, h.t / HANDOVER_S), e = s * s * (3 - 2 * s)
        const aim = HAND_AIM.copy(follow.target).sub(follow.pos), len = aim.length()
        const yaw0 = Math.atan2(h.aim.x, h.aim.z), yaw1 = Math.atan2(aim.x, aim.z)
        const yaw = yaw0 + Math.atan2(Math.sin(yaw1 - yaw0), Math.cos(yaw1 - yaw0)) * e
        const pitch = THREE.MathUtils.lerp(Math.atan2(h.aim.y, Math.hypot(h.aim.x, h.aim.z)), Math.atan2(aim.y, Math.hypot(aim.x, aim.z)), e)
        follow.pos.lerpVectors(h.pos, follow.pos, e)
        follow.target.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(len).add(follow.pos)
      } else h.t = HANDOVER_S
      // (item 1950: behind him, or, pushed in all the way, held to his eyes every frame, no gliding after)
      bossView.step({ dt: camDt, camera: pc, controls: c, gl, scene, raycaster, still: reducedMotion }, follow)
      homing.current = false
    } else handover.current.on = false
    // (item 1950: the owner's view left: from the room upstairs straight to where the next one stands, its picture going into it)
    const held = !!c && !follow && bossView.leave({ dt: camDt, camera: pc, controls: c, gl, scene, raycaster, still: reducedMotion }, view === 'upstairs', () => {
      const to = homing.current ? null : poseOf('free')
      camera.position.copy(to ? to.pos : aimPos.current)
      c.target.copy(to ? to.target : aimTarget)
      pc.fov = fovGoal.current
      pc.updateProjectionMatrix()
      c.update()
      homing.current = fly.current = false
    })
    if (camera instanceof THREE.PerspectiveCamera) bossView.middle(camera, size.width, size.height, stageOff.current, seenX.current, camDt, reducedMotion)
    if (held) return
    if (c && lockView) {
      // (held at camera 1: it glides there, and the controls are off so nothing drags it away)
      const pose = cameraOneOf(home.current, homeTarget, offsetOf('camera1'), rotationOf('camera1'))
      c.enabled = false
      homing.current = false
      stopGlide(glide.current)
      // (nearer or further along its line, by the wheel, as the free view's (item 1809))
      if (lockGlide.current.on) lockZoomNow.current = (reducedMotion ? endGlide : stepGlide)(lockGlide.current, lockZoomNow.current, LOCK_NEAR, 1, camDt)
      // (and turned a little round its target, eased: yaw round the up axis, pitch over it)
      const tn = lockTurnNow.current, tg = lockTurn.current, e = Math.min(1, k * 1.5)
      tn.yaw += (tg.yaw - tn.yaw) * e
      tn.pitch += (tg.pitch - tn.pitch) * e
      const arm = pose.position.sub(pose.target).multiplyScalar(lockZoomNow.current)
      PIV_FROM.copy(arm)
      const sph = new THREE.Spherical().setFromVector3(arm)
      sph.theta += tn.yaw
      sph.phi = THREE.MathUtils.clamp(sph.phi + tn.pitch, 0.05, Math.PI / 2 - 0.02)
      pose.position.setFromSpherical(sph).add(pose.target)
      // (item 1681: turned round the point in the middle of what's seen, not round its target off at the stage's middle)
      const seen = lockSeen.current
      if (seen && (tn.yaw !== 0 || tn.pitch !== 0)) {
        pointUnder(PIV_AT.copy(pose.target).add(PIV_FROM), pose.target, pc.projectionMatrixInverse, seen[0], seen[1], PIV_P)
        pivotShift(pose.target, PIV_P, PIV_FROM, PIV_TO.subVectors(pose.position, pose.target), PIV_D)
        pose.position.add(PIV_D)
        pose.target.add(PIV_D)
      }
      // (item 1473: coming into it, flown there as any other view is (scene/interact/camFlight: a crane's move, its lens with it, carrying on
      // from a flight it cut into), where it was eased a share of the way each frame, off fast and slower and slower on (the owner's
      // 「越近越慢」, over a second and a half); held there after, eased, for the player's nearer and further and turning it round)
      if (!wasLocked.current) {
        const going = rs.clock.elapsedTime - flyVel.at < 0.1
        flight.start(camera.position, c.target, pc.fov, pose.position, pose.target, fovGoal.current, going ? flyVel.pos : null, going ? flyVel.look : null)
        lockFly.current = !flight.still && !reducedMotion
      }
      if (lockFly.current) {
        flyVel.was.copy(camera.position)
        flyVel.wasLook.copy(c.target)
        const fov = flight.step(delta, camera.position, c.target)
        if (Math.abs(pc.fov - fov) > 1e-4) { pc.fov = fov; pc.updateProjectionMatrix() }
        const dt = Math.min(delta, STEP_MAX)
        if (dt > 0) {
          flyVel.pos.subVectors(camera.position, flyVel.was).divideScalar(dt)
          flyVel.look.subVectors(c.target, flyVel.wasLook).divideScalar(dt)
          flyVel.at = rs.clock.elapsedTime
        }
        if (flight.done) { lockFly.current = false; flyVel.at = -1 }
      } else {
        camera.position.lerp(pose.position, k)
        c.target.lerp(pose.target, k)
      }
      c.update()
      wasLocked.current = true
    } else if (c && wasLocked.current) {
      // (let go: the view is where it was, free to be turned and moved again)
      c.enabled = true
      wasLocked.current = false
      lockFly.current = false
    } else if (c && homing.current) {
      c.enabled = true
      // (flown there (the owner's: 0.8 to 1 s, smooth; any panning undone too). Item 1473, the owner's 「運鏡」: as a crane is moved
      // (scene/interact/camFlight): its time by how far it goes, lifted a little in the middle, off gently and set down long, the look a little
      // ahead and a hair past before it settles, the lens changed with it; a view chosen in the middle of a flight carries on from the way it
      // was going (its speed in the frame before, if it was flying then), not stopped dead and started again. Done when its time's up: the
      // controls' limits (distance, how low it looks) can keep it off the aim, and it's let go there)
      const now = rs.clock.elapsedTime
      if (!fly.current) {
        const going = now - flyVel.at < 0.1
        flight.start(camera.position, c.target, pc.fov, aimPos.current, aimTarget, fovGoal.current, going ? flyVel.pos : null, going ? flyVel.look : null)
        fly.current = true
        // (already there: nothing to fly)
        if (flight.still) { homing.current = false; fly.current = false }
      }
      if (fly.current) {
        flyVel.was.copy(camera.position)
        flyVel.wasLook.copy(c.target)
        const fov = reducedMotion ? flight.finish(camera.position, c.target) : flight.step(camDt, camera.position, c.target)
        if (Math.abs(pc.fov - fov) > 1e-4) { pc.fov = fov; pc.updateProjectionMatrix() }
        c.update()
        // (its speed in the flight's own time: a long frame moved it on no more than STEP_MAX)
        const dt = Math.min(camDt, STEP_MAX)
        if (dt > 0) {
          flyVel.pos.subVectors(camera.position, flyVel.was).divideScalar(dt)
          flyVel.look.subVectors(c.target, flyVel.wasLook).divideScalar(dt)
          flyVel.at = now
        }
        if (flight.done) { homing.current = false; fly.current = false; flyVel.at = -1 }
      }
    } else if (c && !c.enabled) {
      // (the controls on, a carry having turned them off for its press. Item 1641: a fixed view's were off too, and a drag there did nothing;
      // item 1950: and the owner's, through his eyes)
      c.enabled = true
    } else if (c && glide.current.on) {
      const dist = camera.position.distanceTo(c.target)
      // (item 1758: the camera and its target brought in or out together about the point under the seen middle as deep as the target, not along
      // the camera's own line: with the menu folded away the seen middle's off that line, and what was there slid off it as the camera came
      // in. The menu beside the stage, the point's the target itself. Item 1809: the free view about the shop's middle, as shopFrame's rule has it)
      if (dist > 1e-6) {
        const next = (reducedMotion ? endGlide : stepGlide)(glide.current, dist, reach.current.near, reach.current.far, camDt)
        if (centred.current) standAt(framed.current, camera.position, c.target, next, pc.projectionMatrix, pc.projectionMatrixInverse, seenNow.current)
        else {
          pointUnder(camera.position, c.target, camera.projectionMatrixInverse, zoomSeen.current[0], zoomSeen.current[1], ZOOM_P)
          const k = next / dist
          camera.position.sub(ZOOM_P).multiplyScalar(k).add(ZOOM_P)
          c.target.sub(ZOOM_P).multiplyScalar(k).add(ZOOM_P)
        }
      } else stopGlide(glide.current)
    }
    // (item 1641: the orbit's pivot, slid by hand (the right button), kept over the shop's plot, ground to roofs (orbitGuard's keepPivot): slid
    // under the floor or off over the street (the window's probe: y -2.23, 19.6 off), a turn swung the shop out of the picture round a point in
    // the ground and only the reset brought it back. Not while a view's flown to (its own aim may be off the plot: from there it's only kept
    // from going further off), nor in the developer mode)
    if (c) {
      if (!editing && !lockView && !homing.current && !centred.current && c.enabled && c.enablePan) {
        keepPivot(pivotWas, c.target, view === 'upstairs' ? UP_BOX : PAN_BOX, PIVOT_TO)
        if (PIVOT_TO.distanceToSquared(c.target) > 0) {
          PIVOT_BY.subVectors(PIVOT_TO, c.target)
          c.target.add(PIVOT_BY)
          camera.position.add(PIVOT_BY)
        }
      }
      pivotWas.copy(c.target)
    }
  })

  return (
    <>
      {/* (the sun casts the room's shadows, the figures' and the furniture's on the floor: from high over the open side, its shadow camera
          spanning the whole shop; redrawn every third frame (ShadowPacer), the shadows moving a little behind what casts them) */}
      <directionalLight ref={keyLight} position={[9, 16, 7]} intensity={look.sunIntensity} color={look.sun} castShadow={QUALITY.shadows}
        shadow-mapSize={[QUALITY.shadowSize, QUALITY.shadowSize]} shadow-bias={-0.0008} shadow-normalBias={0.04} shadow-radius={shadowSoft(theme === 'dark')}
        shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={48} />
      <ShadowPacer />
      {/* (the sun only out of doors (item 721): where the shop's insides are) */}
      <IndoorSun />
      <FloorLayers up={view === 'upstairs'} />
      {/* (the staff room upstairs, a scene of its own off to the side (item 325)); those living in it up there while the shop's shut (item 339) */}
      {(dorm || bossDorm) && (
        <Suspense fallback={null}>
          <DormRoom crew={(livingOf ?? crewOf)(DISHES[active]?.id ?? DISHES[0].id)} others={othersOf?.(DISHES[active]?.id ?? DISHES[0].id)} open={ai} fallback={HOUSE_CHEF}
            working={crewOf(DISHES[active]?.id ?? DISHES[0].id).map((m) => m.id)} />
          {dorm && <Drawn onDrawn={onDormDrawn} />}
          {/* (item 1950: and for the owner's view, gone up there with him) */}
          {bossDorm && <Drawn onDrawn={onBossDorm} />}
        </Suspense>
      )}
      {/* (where things meet what they stand on, darker: their contact shades, one mesh (item 306)) */}
      <ContactShades />
      {/* (item 1684: two of the staff who get on (or don't) greeting each other as they come near at work) */}
      <CrewGreet />
      <DoorGreet />
      <IdleLife /><GuestCalls />
      <BossScold />
      {/* (the sky's fill: indoors as much as the room's switch leaves (item 1338, indoorShare), out of doors whatever it is. Item 1792: its
          colours set on it, not given to make it with (`args`): each part of the day made a new light, on the shop's layer only until it was next
          put on the washroom mirrors' and the room upstairs', and what they show was drawn with a light fewer: every program made again) */}
      <hemisphereLight color={look.sky} groundColor={look.ground} intensity={look.hemi} />
      <IndoorHDRI night={theme === 'dark'} intensity={(theme === 'dark' ? 0.3 + look.hemi * 0.4 : 0.5 + look.hemi * 0.5) * look.env * dim} />
      <spotLight
        ref={spot}
        position={SPOT_POSITION}
        color="#ffbf7a"
        intensity={look.spot * HEARTH_LAMP_K * lampGlow(lights.on)}
        // (item 1338: the lamp over the hearth's: its cone the shade's mouth, falling off as a lamp's a metre over the fire does)
        angle={HEARTH_LAMP_CONE}
        penumbra={HEARTH_LAMP_SOFT}
        distance={HEARTH_LAMP_REACH}
        decay={2}
        castShadow
        shadow-mapSize={[QUALITY.shadowSize, QUALITY.shadowSize]}
        // (biased enough that a surface doesn't shadow itself in stripes (acne) across the bar and the floor, the shadow camera's range held
        // to the room so its depth is spent where it's needed)
        shadow-bias={-0.0015}
        shadow-normalBias={0.05}
        shadow-camera-near={0.05}
        shadow-camera-far={HEARTH_LAMP_REACH}
      />

      <OpeningSpot on={spotOn} focusY={DISHES[active].focusY} at={DISHES[active].roast ? KITCHEN_SLID : undefined} />

      {/* invisible floor that only shows the spot's shadow, so there's still no background (not for a shop with its own room: it stood at
          the cook's table's height across the whole scene, and the night's light from the window threw the room's shadow onto it, out past
          the shop in mid-air) */}
      {!DISHES[active].roast && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.001} receiveShadow>
          <planeGeometry args={[30, 30]} />
          <shadowMaterial ref={floor} color={look.shadow} transparent opacity={look.shadowOpacity} />
        </mesh>
      )}

      {DISHES.map((dish, i) => {
        const base = orderedBase(dish, orders[dish.id])
        // (a set can leave some of the model's things out)
        const hidden = base?.hide
        // everything drawn from the dish's model (the full one, or its light version)
        const models = (url: string) => (
          <group position={dish.roast ? KITCHEN_AT : undefined}>
              {/* (looked at by edit mode's pointer: the hearth's frame and stones in it stand in its way (item 162), nothing else of it) */}
              <EditBlock whole={false}>
              <Dish url={url} itemIds={TABLE_IDS[dish.id]} also={dish.roast ? RARE_FISH : undefined} quantities={onTable(dish, orders[dish.id], ai)}
                hidden={hidden} layout={dish.layout}
                instant={reducedMotion} />
              </EditBlock>
              {/* after <Dish>, so its transforms win over the pop-in each frame */}
              {dish.roast && (
                <Roasting url={url} roast={dish.roast} itemIds={TABLE_IDS[dish.id]} quantities={servings(dish, orders[dish.id])}
                  active={i === active} instant={reducedMotion} fire={fire} heat={heat} onOffFire={onOffFire} onEat={onEat}
                  onNotice={onNotice} smoke={grillSmoke} blackSmoke={grillBlackSmoke}
                  ai={ai} research={research} byHand={hand} onOrder={onOrder} onAddCharcoal={onAddCharcoal} onSay={onSay} chef={chefOf(dish.id)} onGuests={(g) => onGuests(dish.id, g)} crowd={crowdOf(dish.id)} blessed={blessed} onDrink={onDrink}
                  crew={crewOf(dish.id)} bar={!phone}
                  onWalkOut={(ids, g, why) => onWalkOut(ids, dish, g, why)} onVisit={onVisit} lang={lang}
                  // (item 2032: and the day's special before them, off the wall)
                  entries={ai ? withSpecial(entriesOf(dish.id), dish.id) : undefined} onOrderEntry={onOrderEntry}
                  names={Object.fromEntries([...ALL_ITEMS.values()].map((x) => [x.id, nameIn(lang, x)]))}
                  space={ai ? 'open' : 'closed'} crewIn={prep} locked={editing}
                  notes={Object.fromEntries(Object.entries(notes).map(([k, n]) => [k, bestOf(n)]))} />
              )}
              {(ai || !!dish.roast) && i === active && !phone && (
                // the customers, in 3D (a phone has them in 2D on the guest board, and no 3D bar at all), at the bar behind (the grill's bar is drawn by Roasting, which serves onto it);
                // the grill's room is there before it opens too, empty
                <group position={dish.roast ? KITCHEN_AT.clone().negate() : undefined}><GuestBar3D open={ai} guests={ai ? guestsBy[dish.id] ?? [] : []} lang={lang} drawCounter={!dish.roast}
                  // (item 2029: the part-timers on the floor's list after its two servers)
                  servers={dish.roast && (ai || prep) ? [...floorPlaces(crewOf(dish.id)), ...partPlaces(crewOf(dish.id))] : []}
                  plater={dish.roast && (ai || prep) ? (() => {
                    // (who plates at the pass, fetching its plates from the racks, and keeps the fire: the third cook; with none, the second (hired,
                    // or the shop's own), between his rounds of the orders: the owner's at the fire, taking things on and off it)
                    // (item 1393: those of them in (handover's kitchenNow); one off today till they set off, taking nothing more on)
                    // (item 1975: nor one about to change over to the kitchen's other job)
                    const m: CrewMember & { off?: boolean; turns?: boolean } = platerOf<CrewMember & { off?: boolean; turns?: boolean }>(kitchenNow(crewOf(dish.id)), HOUSE_CHEF)
                    return { id: m.id, role: m.role as 'chef' | 'sous', look: m.look, off: !!m.off || !!m.turns }
                  })() : null}
                  stocker={dish.roast && (ai || prep) ? crewOf(dish.id).find((w) => w.role === 'stock') ?? null : null}
                  helper={dish.roast && (ai || prep) ? (() => {
                    // (item 845: with a third cook at the plating, the second (hired, or the shop's own) lent the floor a hand between his rounds;
                    // item 1525: the third cook; item 1902: the second again, clearing the places too)
                    const m = helperOf<CrewMember & { off?: boolean; turns?: boolean }>(kitchenNow(crewOf(dish.id)))
                    return m && !m.off && !m.turns ? { id: m.id, role: m.role as 'chef' | 'sous', look: m.look } : null
                  })() : null}
                  mark={dish.roast ? '火鉢' : '食堂'}
                  top={dish.roast ? BAR_TOP : 0.465} counters={dish.roast ? GRILL_COUNTERS : undefined} scale={dish.roast ? GRILL_SCALE : 1} offset={dish.roast ? GRILL_OFFSET : undefined}
                  at={dish.roast ? BAR_AT : new THREE.Vector3(-0.59, 0, -0.81).multiplyScalar(1.95)}
                  omiki={dish.roast ? omiki : undefined} onDrink={onDrink} onSay={onSay} /></group>
              )}
          </group>
        )
        return (
          <group key={dish.id} ref={(g) => { groups.current[i] = g }}
            position-x={slot(i, active, DISHES.length) * SPACING}>
            {/* (only the dish on screen is loaded, unless the device can hold all three; a shop with food out stays
                loaded though, or switching away and back would throw away everything on it and start it over) */}
            {/* (item 1833: and made once its files are all in, not again and again as each comes: scene/render/FilesIn) */}
            {(QUALITY.allDishes || i === active || inUse.includes(dish.id)) && <Suspense fallback={null}><FilesIn>
              {/* (its full model, on every device that draws in 3D (the owner's: there's no light one now)) */}
              {models(dish.model)}
              {/* toon ramps blow out easily, so the firelight stays modest */}
              {/* (the flames from the salt bed's surface up through the charcoal stood round them, licking out over its top) */}
              {dish.heat === 'fire' && <group position={dish.roast ? [KITCHEN_AT.x, PIT_LIFT + 0.19, KITCHEN_AT.z] : undefined}><Fire width={0.5} height={0.75} baseIntensity={look.fire} level={heat} /></group>}
              <group position={dish.roast ? [KITCHEN_AT.x, PIT_LIFT, KITCHEN_AT.z] : undefined}>
              {dish.smoke && (
                // same white puffs as the soup steam, just taller and slower
                // (more, fainter sheets crossed at more angles, so from above it's a soft haze and not a few bright blades)
                // (item 1564: drawn up into the exhaust duct's hood over the fire, narrowing into its mouth and gone inside it)
                <Steam position={[0, dish.smoke.y, 0]} width={dish.smoke.width} height={dish.smoke.height} layers={7}
                  opacity={theme === 'dark' ? 0.3 : 0.4} speed={0.05}
                  level={dish.heat === 'fire' ? grillSmoke : undefined} face hood={dish.roast ? HEARTH_HOOD : undefined} />
              )}
              {dish.smoke && dish.heat === 'fire' && (
                // burning food: thick dark smoke that boils up faster and rolls about more than the pale smoke
                <Steam position={[0, dish.smoke.y, 0]} width={dish.smoke.width * 1.25} height={dish.smoke.height * 1.2}
                  layers={5} opacity={0.75} speed={0.11} color="#3a3430" shade="#1c1916" level={grillBlackSmoke} face
                  hood={dish.roast ? HEARTH_HOOD : undefined} />
              )}
              </group>
            </FilesIn></Suspense>}
          </group>
        )
      })}

      {/* (the hangings that come between the camera and what it's looking at fade out of the way) */}
      <OccluderFade target={occluderTarget} />
      {/* (every round shadow under someone, drawn at once (item 804)) */}
      <BlobShadows />
      {/* (every lit lamp's glow and star to the eye, drawn at once (item 1712)) */}
      <LampFlares />
      {/* (how each piece is drawn, as set piece by piece in developer mode's Render section) */}
      <RenderPrefsApply />
      <SceneTally />
      {/* (edit mode: the views marked where they look, numbered, as Sketchfab's annotations; camera 1 itself isn't placed by hand any more) */}
      {/* (the views: their numbered spots in the room while the view menu's open; in edit mode each view's camera, to be placed by hand) */}
      {pins && !editing && <ViewMarkers lang={lang} onPick={onView} />}
      <ViewCams editing={editing} lang={lang} pose={poseOf} />
      {/* (a group picked in developer mode: its own handles, to move, turn and size it as one) */}
      <GroupGizmo />
      {/* (developer mode's wireframe, 4 / 5) */}
      <WireView />
      <ShadeView />
      <FocusTracker />
      {editing && <AxisWidget />}
      {/* (what's chosen in developer mode the only thing at full light, the rest darkened (item 213)) */}
      {editing && <SelectionDim />}
      <OrbitControls
        ref={controls}
        // shared as the scene's controls so dragging a seasoning onto food can hold the camera still
        makeDefault
        target={[0, DISHES[0].focusY, 0]}
        // the middle button (or the right) drags the view sideways; the left one turns it
        enablePan
        screenSpacePanning
        mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN }}
        // on a touch screen one finger swipes between dishes (App), so turning the view takes two fingers,
        // which also pinch to zoom
        touches={IS_TOUCH ? { ONE: -1 as unknown as THREE.TOUCH, TWO: THREE.TOUCH.DOLLY_ROTATE } : undefined}
        minDistance={1.8}
        maxDistance={LOOK_FAR}
        maxPolarAngle={Math.PI * 0.45}
        // the wheel is handled below for a smooth glide; rotation eases to a stop, quickly (the owner's: at 0.08 the view went on drifting
        // a good while after it was let go, and seemed to move by itself); never turning on its own
        enableZoom={IS_TOUCH}
        enableDamping
        dampingFactor={0.25}
        autoRotate={false}
        // (a press on a fixed view stops nothing: a click there's a click; a drag lets it go, its flight with it (item 1641))
        // (item 1634: and the opening look's been touched)
        onStart={() => { if (!spotRef.current || letGo.current) homing.current = false; untouched.current = false }}
      />
    </>
  )
}
