import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { setEar } from '@/scene/interact/sfx'
import { Html } from '@/scene/interact/Html'
import * as THREE from 'three'
import { tl, type Lang } from '@/data/i18n'
import { Movable } from '@/shops/grill/editor/Movable'
import { ROOM_TURN } from '@/game/system/editGroups'
import { noteDrawn } from '@/scene/render/Later'
import { DORM_LAYER, FLOOR, lightsBoth } from '@/scene/props/floors'
import { VIEW_SPOTS, viewKey, viewName, type ViewId } from '@/data/views'
import { NO_POINTER, zr } from '@/scene/interact/htmlProps'
import { OVERVIEW_TARGET } from '@/app/camera'
import { CASTER_R, SUN_MAP, SUN_ROOM, WINDOW_SWINGS, setIndoorBox, setIndoorOccluder, setIndoorWindow, setIndoorWindowOpen, sunLeavesOutMesh } from '@/scene/render/indoorSun'
import { BLIND, ROUND_AIR } from '@/shops/grill/dining/roundWindow'
import { DOOR_OPEN, FACADE_DROP } from '@/shops/grill/guestbar/shopFront'
import { BACK_LEAF } from '@/shops/grill/guestbar/yardPlace'
import { OUT_NOW, asDrawn } from '@/scene/render/worldMerge'
import { DORM_AT } from '@/shops/grill/rooms/DormRoom'
import { GRILL_COUNTERS } from '@/shops/grill/bar'
import { VIEWCAM_TURN } from '@/app/camera'
import { hookRender } from '@/scene/kit/sceneHook'
import { lookAgain } from '@/scene/kit/lookAgain'

/** the shop's insides where the sun doesn't shine (item 721, scene/render/indoorSun), in the room floor's frame (bar units: x across the
 * room, + to the round window's wall; y up from the boards; z along it, + to the door), measured (tests/e2e/_indoor721.mjs): the room with
 * the toilets' strip behind it, between the plinth's faces round it (out of doors, the street's side seen from the street) and the walls
 * within them (the round window's at 1.65, the plinth's face 1 cm past it at 1.66), up past anything in it, to the facade's back; the
 * facade's own depth, under its eaves (the roof over it and the door's outer face out of doors); the stock room's deeper strip; each from
 * 30 cm under the boards (the ground round the building, at -0.46, out of doors) */
// (item 1649, the owner's 「怎上面有雙色?」 over the board behind the TV over the door: the facade's depth was measured (item 721) up to the
// walls' top, 2.3, 5 mm under the head beam (blender/facade.py's BEAM, from 2.305), all of the front over it out of doors; item 1096 let the
// front down (guestbar/shopFront's FACADE_DROP, 0.6) and this stayed, reaching on up into it: its inside face lit as indoors under 2.3 and
// as out of doors over it (the TV's top at the line; 44 against 25 of brightness at 06:36, tests/e2e/_wall1649.mjs), its street face the
// same across the band of lanterns. Let down with it: 5 mm under the beam again (the walls' tops, 1.725 now, run on up into the beam there);
// the front's inside face, all of it, FRONT_INSIDE's below)
const SHOP_INDOORS: { min: THREE.Vector3Tuple; max: THREE.Vector3Tuple }[] = [
  { min: [-4.465, -0.3, -5.435], max: [1.655, 9, 3.44] },
  { min: [-4.465, -0.3, 3.4], max: [1.655, 2.3 - FACADE_DROP, 3.62] },
  { min: [-4.465, -0.3, -5.675], max: [-1.84, 9, -5.4] },
  // (and the boards along the front past the facade's line, left of the genkan, to 4 mm short of their edge (item 758, the owner's 「注意陰影
  // 不切到室內」: the floor runs on 10 cm past the facade's box, its last strip out of doors, and the eave's shadow lay along it inside the
  // room by the till at any hour); low, so the base's face under that edge and the facade stay out of doors)
  { min: [-4.465, -0.1, 3.4], max: [0.4, 0.25, 3.712] },
  // (item 1338, the owner's 「店內光源不夠精準」: and the room's open side (the camera's, -x, its wall left off) over the boards: the chest
  // freezer and the sink's counter stand flush with the floor's edge there (the freezer's lid 1 cm past it, measured, tests/e2e/
  // _light1338x.mjs), their faces on that side out of doors, in the moon's full light with the room's lamps out; from 12 mm over the boards
  // (the floor's edge and the plinth under it, out of doors, as they were), 3.5 cm out past the floor's edge)
  { min: [-4.5, 0.012, -5.435], max: [-4.44, 2.3, 3.44] },
]
/** how far in (bar units) the sun's gone entirely: its edge eased over 4 mm (the wall within it 5 mm in, the plinth 5 mm out), no stair of
 * light and dark across what stands at the door's line */
const INDOOR_SOFT = 0.004
/**
 * (item 1649, the owner's 「怎上面有雙色?」) the front's inside face over the room's walls, as indoors as they are: in the way in's frame
 * (guestbar/entrance's look-door: x along the front, + toward the north wall; y up; z out to the street; blender/facade.py's measures, its
 * heights let down by FACADE_DROP), from the head beam's foot to the coping's top (the beam's underside and the coping's top on its sides,
 * out of doors, as the walls' tops are), from the front's one end to the other (END_X, its ends' faces on its sides; out past the round
 * window's wall's line, where the room's box stops: over the north wall the front's inside went on 23 cm lit as out of doors), from 2 cm in
 * front of the coping's inside face to 5 mm into the board (its inside face, and the frame's and the beam's, 1.5 cm proud of it, indoors,
 * the board between them and the street: its street face 1.5 cm past, the band's lanterns and the roof out of doors). For the light only
 * (indoorSun's `shadeOnly`): nothing in it casts, and the sun's map isn't drawn by it
 */
const FRONT_INSIDE = { min: [-0.964, 2.305 - FACADE_DROP, 0.16] as THREE.Vector3Tuple, max: [0.73, 3.135 - FACADE_DROP, 0.22] as THREE.Vector3Tuple }
/** (its slot after the shop's boxes, the dorm's after it) */
const FRONT_BOX = SHOP_INDOORS.length, DORM_BOX = SHOP_INDOORS.length + 1
/** the dorm upstairs, a room off on its own (DormRoom's DORM_AT): all of it, nothing else out there */
const DORM_INDOORS = { min: [DORM_AT.x - 15, DORM_AT.y - 12, DORM_AT.z - 15] as THREE.Vector3Tuple, max: [DORM_AT.x + 15, DORM_AT.y + 12, DORM_AT.z + 15] as THREE.Vector3Tuple }
const WORLD_FRAME = new THREE.Matrix4()
/**
 * (item 1724, the owner's 「室內與室外的光源沒切好」, again 「這點還沒改」) The room floor's frame is its first counter's (guestbar/floors'
 * `room-floor`, at the counter's middle); item 1678 slid the counter with the kitchen KITCHEN_SLIDE along it, away from the till, the room
 * round it left where it was (roomEnd): the frame went with the counter, and everything here measured in it before then (the indoor boxes,
 * the windows, the till's default box) went 0.2 (0.4 in the scene) toward the back with it. Along the front the last 0.2 of the boards in
 * from the wall (the till's stools, the rice tub, the round table, the tatami's edge, the komo barrel) was out of doors in the sun's full
 * light, 60 against 104 of brightness by day across the line (tests/e2e/_sun1724.mjs), and as much of the yard past the back wall in. Set
 * from the frame as the room was measured in: slid back by the counter's slide. The bar's own body slid with it, measured in it as it is
 */
const ROOM_FRAME = new THREE.Matrix4(), ROOM_SLID = new THREE.Matrix4().makeTranslation(0, 0, GRILL_COUNTERS[0].slid ?? 0)
/**
 * (item 1223) the windows and the door the daylight comes into the shop by (scene/render/indoorSun's windows), in the room floor's frame as
 * the indoor boxes (measured, tests/e2e/_daylight1223.mjs): each one's middle, the way out of it, how far into the room its light goes and
 * how much it lets in. The round window, the room's biggest; the door, its lattice and the transom over it; the paper window by the till;
 * the stock room's window low on its back wall
 */
// (item 1250, 1255: the first two, the round window and the door, each with its spill (scene/render/indoorSun): its middle a little over
// the floor in front of it (the round window's over the sun's patch, measured, its middle at 0.99, 0, -1.07; the door's over the stones
// just in from its leaves), how big; how much each lets in and how strong its spill is set each frame by how open it is)
const SHOP_WINDOWS: { at: THREE.Vector3Tuple; out: THREE.Vector3Tuple; reach: number; gain: number; spill?: { at: THREE.Vector3Tuple; r: number } }[] = [
  { at: [1.62, 0.85, -1.07], out: [1, 0, 0], reach: 3.6, gain: 1, spill: { at: [1.05, 0.3, -1.07], r: 1.1 } },
  { at: [1.05, 0.95, 3.64], out: [0, 0, 1], reach: 3.2, gain: 1, spill: { at: [1.05, 0.25, 3.05], r: 0.8 } },
  { at: [-0.32, 0.35, 3.54], out: [0, 0, 1], reach: 1.3, gain: 0.5 },
  { at: [-2.24, 1.34, -5.6], out: [0, 0, -1], reach: 1.6, gain: 0.85 },
  // (item 1976: the stock room's back door out to the yard: its frosted panes let a little of the sky's light in, open all of it)
  { at: [-3.535, 0.75, -5.7], out: [0, 0, -1], reach: 1.5, gain: 0.3 },
]
/** (item 1976) the back door's place among them; how much it lets in shut and wide open */
const BACK_WINDOW = SHOP_WINDOWS.length - 1, BACK_SHUT = 0.3, BACK_OPENED = 0.9
/**
 * (item 1250, the owner's 「開窗的時候，這一圈應該會明顯亮一點，你可以參考一些漫反射AO原理」; item 1255, 「門打開時，應會有很明顯的光源近來」)
 * What keeps the round window's light and the door's off what's behind them (scene/render/indoorSun's occluders, in the room floor's frame
 * as the rest, measured): the bar's body (its guests' face at -0.02, the kitchen's at -0.28, up to its top's underside, all its length) from
 * the round window, the kitchen's floor behind it in its shade; the till's counter (its default place; as it stands, once it's found) from
 * the door. Each a hair inside what it stands for, the faces it's of lit as they were; through 0.12 of it the light's shut out wholly
 */
const BAR_BODY = { min: [-0.3, -0.05, -2.41] as THREE.Vector3Tuple, max: [-0.02, 0.465, 1.98] as THREE.Vector3Tuple, soft: 0.12 }
const TILL_BODY = { min: [-0.725, -0.12, 2.365] as THREE.Vector3Tuple, max: [0.185, 0.685, 3.655] as THREE.Vector3Tuple, soft: 0.12 }
/**
 * (item 1250) how much the round window lets in as its shoji's slid open (ROUND_AIR, 0..1) and its blind let down (BLIND's cover, 0..1, half
 * as it hangs at the start): shut, its paper lets the sky's light through, a little less than open; its spill (the sun's patch on the floor
 * and the sky through the opening, lit round about) a glow off the paper shut, all of it open; the blind takes some of the light and most of
 * the spill (its slats in the sun's way)
 */
const ROUND_SHUT = 0.92, ROUND_OPENED = 1.25, ROUND_FILL = 2.2, ROUND_FILL_SHUT = 0.18, BLIND_HALF = 0.4375
/** (item 1255) the door's: shut, its frosted glass and lattice let some of the street's light in, and little spill; open, all of it */
const DOOR_SHUT = 0.7, DOOR_OPENED = 1.05, DOOR_FILL = 1.6, DOOR_FILL_SHUT = 0.1
WINDOW_SWINGS.set(1, { shut: [DOOR_SHUT, DOOR_FILL * DOOR_FILL_SHUT], open: [DOOR_OPENED, DOOR_FILL] })
const INV = new THREE.Matrix4(), TO_ROOM = new THREE.Matrix4(), TILL_BOX = new THREE.Box3(), PART_BOX = new THREE.Box3()
/** sets them, once the room's floor is there (its frame the shop's); taken away as it's gone */
// (item 1250, 1255: and each frame how open the round window and the door are, for how much of their light comes in)
export const IndoorSun = memo(function IndoorSun() {
  const scene = useThree((s) => s.scene)
  const done = useRef(false)
  const floor = useRef<THREE.Object3D | null>(null)
  const till = useRef<{ o: THREE.Object3D | null; next: number; tries: number }>({ o: null, next: 0, tries: 0 })
  /** (item 1649) the front's inside face's box: set once the way in's frame is there (looked for once a second, a while) */
  const front = useRef({ done: false, next: 0, tries: 0 })
  useFrame(({ clock }) => {
    if (!done.current) {
      const f = scene.getObjectByName('room-floor')
      if (!f) return
      f.updateWorldMatrix(true, false)
      ROOM_FRAME.copy(f.matrixWorld).multiply(ROOM_SLID)
      SHOP_INDOORS.forEach((b, i) => setIndoorBox(i, { frame: ROOM_FRAME, ...b, soft: INDOOR_SOFT }))
      setIndoorBox(DORM_BOX, { frame: WORLD_FRAME, ...DORM_INDOORS, soft: 0.1 })
      // (item 1223: and the windows the daylight comes in by, out into the world with it)
      const s = f.getWorldScale(new THREE.Vector3()).x
      SHOP_WINDOWS.forEach((w, i) => setIndoorWindow(i, { at: new THREE.Vector3(...w.at).applyMatrix4(ROOM_FRAME),
        out: new THREE.Vector3(...w.out).transformDirection(ROOM_FRAME), reach: w.reach * s, gain: w.gain,
        spill: w.spill && { at: new THREE.Vector3(...w.spill.at).applyMatrix4(ROOM_FRAME), r: w.spill.r * s } }))
      // (item 1250, 1255: and what keeps the light off what's behind it)
      setIndoorOccluder(0, { frame: f.matrixWorld, ...BAR_BODY })
      setIndoorOccluder(1, { frame: ROOM_FRAME, ...TILL_BODY })
      floor.current = f
      done.current = true
    }
    // (item 1649: the front's inside face, in the way in's frame)
    const fr = front.current
    if (!fr.done && clock.elapsedTime >= fr.next) {
      const d = scene.getObjectByName('look-door')
      if (d) {
        d.updateWorldMatrix(true, false)
        setIndoorBox(FRONT_BOX, { frame: d.matrixWorld, ...FRONT_INSIDE, soft: INDOOR_SOFT, shadeOnly: true })
        fr.done = true
      } else if (fr.tries++ > 120) fr.done = true
      else fr.next = clock.elapsedTime + 1
    }
    // (item 1250: the round window's light as open as it is, as much as the blind lets through; item 1255: the door's)
    const k = ROUND_AIR.k, blind = 1 - 0.3 * (BLIND.cover - BLIND_HALF)
    setIndoorWindowOpen(0, blind * (ROUND_SHUT + (ROUND_OPENED - ROUND_SHUT) * k),
      ROUND_FILL * (1 - 0.75 * BLIND.cover) * (ROUND_FILL_SHUT + (1 - ROUND_FILL_SHUT) * k))
    const d = DOOR_OPEN.k
    setIndoorWindowOpen(1, DOOR_SHUT + (DOOR_OPENED - DOOR_SHUT) * d, DOOR_FILL * (DOOR_FILL_SHUT + (1 - DOOR_FILL_SHUT) * d))
    setIndoorWindowOpen(BACK_WINDOW, BACK_SHUT + (BACK_OPENED - BACK_SHUT) * BACK_LEAF.k, 0)
    // (item 1255: the till's counter as it stands (it can be moved), its box in the room's frame: looked for once a second till it's found,
    // then measured again every few seconds; its default box till then)
    const t = till.current, now = clock.elapsedTime
    if (now < t.next || !floor.current) return
    if (!t.o) {
      if (t.tries++ > 120) { t.next = Infinity; return }
      scene.traverse((o) => { if (!t.o && o.userData.editId === 'till-counter') t.o = o })
      t.next = now + 1
      if (!t.o) return
    }
    t.next = now + 3
    if (!t.o.parent) { t.o = null; t.tries = 0; return }
    INV.copy(floor.current.matrixWorld).invert()
    TILL_BOX.makeEmpty()
    t.o.updateWorldMatrix(true, true)
    t.o.traverseVisible((o) => {
      const g = (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).geometry : null
      if (!g) return
      if (!g.boundingBox) g.computeBoundingBox()
      TILL_BOX.union(PART_BOX.copy(g.boundingBox!).applyMatrix4(TO_ROOM.multiplyMatrices(INV, o.matrixWorld)))
    })
    if (TILL_BOX.isEmpty()) return
    setIndoorOccluder(1, { frame: floor.current.matrixWorld, soft: TILL_BODY.soft, min: [TILL_BOX.min.x + 0.005, TILL_BOX.min.y - 0.12, TILL_BOX.min.z + 0.005],
      max: [TILL_BOX.max.x - 0.005, TILL_BOX.max.y - 0.005, TILL_BOX.max.z - 0.005] })
  })
  useEffect(() => () => {
    for (let i = 0; i <= DORM_BOX; i++) setIndoorBox(i, null)
    SHOP_WINDOWS.forEach((_, i) => setIndoorWindow(i, null))
    setIndoorOccluder(0, null)
    setIndoorOccluder(1, null)
  }, [])
  return null
})

/** tells the loading veil how many draws each frame took (scene/Later's noteDrawn): it waits for the shop to be drawn, not only loaded */
// (item 374: drawn again only as its own props change: it does its work in its frames and effects, and was drawn again with every redraw
// of the page or the scene, about three times a second, for nothing)
export const DrawnProbe = memo(function DrawnProbe() {
  useFrame(({ gl }) => noteDrawn(gl.info.render.calls))
  return null
})
/** the camera the sound effects are heard from (scene/sfx: how near each is, and which side) */
// (item 374: drawn again only as its own props change: it does its work in its frames and effects, and was drawn again with every redraw
// of the page or the scene, about three times a second, for nothing)
export const SfxEar = memo(function SfxEar() {
  const camera = useThree((s) => s.camera)
  useEffect(() => { setEar(camera) }, [camera])
  return null
})

const SUN_AT = new THREE.Vector3()
/** (item 730) the view's frustum in a light's own frame, for a spot light that says where it can light (`userData.litBox`, a box in its own
 * frame: the stock room's bulb): its map left as it was while none of that's in the view, drawn again the frame some of it comes back into
 * it. The test made in the light's frame (the view's matrix times the light's world matrix), not on the box carried out to the world: the
 * room stands turned in the world, and the box turned out there and boxed again was half as wide again (module-level, nothing new a frame) */
const LIT_VIEW = new THREE.Frustum(), LIT_VP = new THREE.Matrix4(), LIT_M = new THREE.Matrix4()
/**
 * NO_MAP_YET (item 773, the owner's 「畫面全黑?」「壞了」: the whole shop black, hundreds of 「GL_INVALID_OPERATION: Mismatch between texture
 * format and sampler type (signed/unsigned/float/shadow)」 in the console, every load): a light that casts shadows is never left without its
 * map. With two spot lights casting (the lamp over the fire, the stock room's bulb, item 729) the shaders take their maps as an array, and
 * three (r186, WebGLUniforms' setValueT1Array) puts its empty depth picture in for a map not made yet without setting its comparison, as the
 * single one's way does: a shadow sampler given a plain depth picture, and every draw that takes shadows refused. The bulb pulled off and kept
 * so in the browser, its map was never drawn (put out, a light's map is left as it was), and the room came up black at every load. So a map
 * not made yet is drawn once, lit or not, in view or not; then as before.
 */
/** the casters left out of the sun's map this frame, back on */
function castersBack(o: THREE.Mesh[]) { for (let i = 0; i < o.length; i++) o[i].castShadow = true; o.length = 0 }

// (item 374: drawn again only as its own props change: it does its work in its frames and effects, and was drawn again with every redraw
// of the page or the scene, about three times a second, for nothing)
export const ShadowPacer = memo(function ShadowPacer() {
  const gl = useThree((st) => st.gl)
  const scene = useThree((st) => st.scene)
  const n = useRef(0)
  const seen = useRef(-1)
  /** how many times the room's been looked over (every tenth time the whole of it, the rest what's shown) */
  const scans = useRef(0)
  // (the sun's map and the other lights' drawn on frames of their own: the sun's without what's indoors (its shadow's unseen in there since
  // item 721, scene/render/indoorSun), those casters' castShadow off for that one draw and back on after it; the spot's over the room with
  // them all, a frame later. Each list kept and filled again in place, no garbage)
  const sun = useRef<THREE.DirectionalLight | null>(null)
  const others = useRef<THREE.SpotLight[]>([])
  const casters = useRef<THREE.Mesh[]>([])
  const off = useRef<THREE.Mesh[]>([])
  /** the view's own camera (a mirror's is another) */
  const view = useRef<THREE.Camera | null>(null)
  useEffect(() => {
    gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true
    const back = () => castersBack(off.current)
    // (item 730) a light with a lit box, put out or its box out of this render's view: its map not drawn (asked for on its frame or not),
    // and marked stale; lit and its box in the view again, a stale map drawn in this very render, whatever frame of the three it is. Here,
    // not in the frame's callbacks: three has this frame's matrices by now (a callback after this one's may still move the camera), so a
    // box coming into the view has its map drawn the frame it's seen, not a frame late. Only for the view's own camera: in a mirror's draw (the
    // restrooms' round mirrors) the maps stay as they were, so a lit box seen only in a mirror keeps its last shadow (the stock keeper's
    // standing still there while he walks); upstairs the shop's maps aren't drawn at all (below)
    const litInView = (camera: THREE.Camera) => {
      if (FLOOR.up || camera !== view.current) return
      let ready = false, fresh = false
      for (const l of others.current) {
        const box = l.userData.litBox as THREE.Box3 | undefined
        if (!box || !l.castShadow) continue
        // (item 773) never without a map: one not made yet is drawn now, put out or out of view as it may be (see NO_MAP_YET)
        if (!l.shadow.map) { l.userData.mapStale = false; l.shadow.needsUpdate = true; fresh = true; continue }
        if (!ready) { LIT_VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); ready = true }
        if (!(l.intensity > 0) || !LIT_VIEW.setFromProjectionMatrix(LIT_M.multiplyMatrices(LIT_VP, l.matrixWorld)).intersectsBox(box)) {
          l.shadow.needsUpdate = false; l.userData.mapStale = true
          continue
        }
        if (l.userData.mapStale) { l.userData.mapStale = false; l.shadow.needsUpdate = true; fresh = true }
      }
      if (fresh) gl.shadowMap.needsUpdate = true
    }
    // (item 1768: hooked in beside the others, before them as before: taken off by a hot update, those hooked in after it are kept (the
    // genkan door's pass among them))
    const offAfter = hookRender(scene, 'onAfterRender', () => back(), true)
    const offBefore = hookRender(scene, 'onBeforeRender', (...a) => litInView(a[2]), true)
    return () => {
      back(); offAfter(); offBefore(); gl.shadowMap.autoUpdate = true
      for (const l of [sun.current, ...others.current]) if (l?.shadow) l.shadow.autoUpdate = true
    }
  }, [gl, scene])
  const onePass = (mat: THREE.Material | undefined) => { if (mat && mat.transparent && mat.side === THREE.DoubleSide && !mat.forceSinglePass) mat.forceSinglePass = true }
  useFrame(({ clock, camera }) => {
    view.current = camera
    // (left out last frame and not put back, the frame not drawn)
    if (off.current.length) castersBack(off.current)
    // (once a second and a half)
    // (item 804: what's shown, not the whole room: every object in it walked took 3.8 ms, a long frame each second and a half. What's under
    // something hidden casts no shadow, and holds no light (fixed rule 6: a light's never hidden); every tenth look the whole of it, so what's
    // hidden now has its small casters turned off and its see-through two-sided materials made one pass before it comes out, as before)
    if (clock.elapsedTime - seen.current > 1.5) {
      seen.current = clock.elapsedTime
      const v = new THREE.Vector3()
      sun.current = null; others.current.length = 0; casters.current.length = 0
      // (what the room's merge let out since is shown now, and found by this look: item 1626)
      OUT_NOW.length = 0
      const whole = scans.current++ % 10 === 0
      // (what's drawn by itself: the room's merged-away meshes as hidden as the renderer has them (worldMerge's asDrawn, item 804))
      asDrawn(() => scene[whole ? 'traverse' : 'traverseVisible']((o) => {
        // (every light lit on both floors' layers (item 457, scene/floors): the same lights seen up or down, no program made afresh)
        if ((o as THREE.Light).isLight) {
          if (!o.layers.isEnabled(DORM_LAYER)) o.layers.enable(DORM_LAYER)
          const l = o as THREE.DirectionalLight
          if (l.shadow) {
            l.shadow.autoUpdate = false
            // (its map's camera known to the room merge's drawing, which leaves its stretches out of the sun's map by the same rule, item 767)
            if (l.isDirectionalLight && l.castShadow && !sun.current) { sun.current = l; SUN_MAP.camera = l.shadow.camera }
            else others.current.push(l as unknown as THREE.SpotLight)
          }
          return
        }
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        // (and anything see-through and two-sided drawn in one pass: three otherwise draws it twice a frame, back faces then front, flagging
        // its material changed before each (its program's parameters worked out afresh twice a frame, for every banner, glow and glass);
        // they're all flat cloths, glows and panes here, which look the same either way)
        // (one material or a list, each as it is: a list made of every mesh's one, every second and a half, was 9 MB of garbage the half
        // minute (item 374))
        const mats = m.material
        if (Array.isArray(mats)) mats.forEach(onePass)
        else onePass(mats)
        if (m.userData.sunSeen !== m.geometry) {
          m.userData.sunSeen = m.geometry
          const g = m.geometry
          if (!g.boundingSphere) g.computeBoundingSphere()
          m.getWorldScale(v)
          const r = (g.boundingSphere?.radius ?? 0) * Math.max(v.x, v.y, v.z)
          if (r < CASTER_R) m.castShadow = false
        }
        // (the sun's map may leave it out while it's indoors: not an instanced or batched one, whose sphere isn't its geometry's)
        if (m.castShadow && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as unknown as THREE.BatchedMesh).isBatchedMesh && m.geometry.boundingSphere) casters.current.push(m)
      }))
    }
    // (upstairs the shop isn't drawn, nor its shadows (item 457): its maps kept as they were, drawn again once it's come back down to)
    const k = ++n.current % 3
    if (FLOOR.up || k === 2) return
    if (k === 0) {
      const s = sun.current
      if (!s) return
      s.shadow.needsUpdate = true
      // (what's in an indoor box, its sphere clear of the box's sides by SUN_IN_MARGIN, or a piece (under SUN_PIECE_R) whose middle's in one,
      // or (item 1581) a bigger one every point of which is in one (indoorSun's sunLeavesOutMesh: the bar's batches), left out of this draw
      // of the sun's map; and what casts for a lamp's sake only (`userData.sunless`: the stock room's unseen slabs that keep its bulb's light
      // in it, item 754))
      const list = casters.current, o = off.current
      // (item 1626, the owner's 「影子室內、室外要分開」: and what the room's merge has let out to be drawn by itself since the room was last looked
      // over (the gate's leaf swung, a piece lit by the pointer): judged from this draw on, not up to a second and a half later. Dev:
      // `__sunRoom.on = false` leaves them to that look, as before)
      if (OUT_NOW.length) {
        if (SUN_ROOM.on) for (let i = 0; i < OUT_NOW.length; i++) {
          const m = OUT_NOW[i], g = m.geometry
          if (!g.boundingSphere && (g.attributes.position as THREE.BufferAttribute | undefined)?.array) g.computeBoundingSphere()
          if (m.castShadow && g.boundingSphere) list.push(m)
        }
        OUT_NOW.length = 0
      }
      for (let i = 0; i < list.length; i++) {
        const m = list[i]
        if (!m.castShadow || !m.parent) continue
        const b = m.geometry.boundingSphere
        if (!b) continue
        SUN_AT.copy(b.center).applyMatrix4(m.matrixWorld)
        const r = b.radius * m.matrixWorld.getMaxScaleOnAxis()
        if (!m.userData.sunless && !sunLeavesOutMesh(m, SUN_AT.x, SUN_AT.y, SUN_AT.z, r)) continue
        m.castShadow = false
        o.push(m)
      }
    } else {
      // (a light put out (its strength 0: the stock room's bulb pulled off, item 729) its map left as it was: drawn again the first frame
      // after it's lit; one with a lit box, whose box is out of the view, left as it was too, item 730, scene.onBeforeRender above)
      // (but one with no map yet drawn once all the same: NO_MAP_YET)
      for (const l of others.current) if (l.intensity > 0 || !l.shadow.map) l.shadow.needsUpdate = true
    }
    gl.shadowMap.needsUpdate = true
  })
  return null
})
/** which floor's drawn (item 457, scene/floors): the camera and the pointer's ray on the room upstairs' layer while the view's up there, else
 * the shop's; the shop's labels and bubbles (drei's, beside the canvas) hidden meanwhile (`data-floor` on the page). (item 1950: by hand too,
 * in the very frame the owner's view goes up or down with him, its camera put there in the same one: app/bossView) */
export function drawFloor(up: boolean, camera: THREE.Camera, raycaster: THREE.Raycaster, scene: THREE.Scene) {
  lightsBoth(scene)
  FLOOR.up = up
  camera.layers.set(up ? DORM_LAYER : 0)
  raycaster.layers.set(up ? DORM_LAYER : 0)
  document.documentElement.dataset.floor = up ? 'up' : 'down'
}
export const FloorLayers = memo(function FloorLayers({ up }: { up: boolean }) {
  const camera = useThree((st) => st.camera)
  const raycaster = useThree((st) => st.raycaster)
  const scene = useThree((st) => st.scene)
  useLayoutEffect(() => drawFloor(up, camera, raycaster, scene), [up, camera, raycaster, scene])
  return null
})
/**
 * The world axes in a corner of the screen while editing, as a modelling program has them: the room's own X (along the bar, red), Y (up, green) and
 * Z (across it, blue), turned with the camera, so a piece's X, Y, Z fields can be read against the view. It writes into the SVG that App draws.
 */
export function AxisWidget() {
  const { camera } = useThree()
  useFrame(() => {
    const root = document.getElementById('axis-widget')
    if (!root) return
    const inv = camera.matrixWorldInverse
    // (the room's axes, as the developer panel's world space goes by (editGroups' ROOM_TURN): X along the bar; the world's own stood 36°
    // across every wall)
    const ra = (ROOM_TURN * Math.PI) / 180
    const axes = [[Math.cos(ra), 0, -Math.sin(ra)], [0, 1, 0], [Math.sin(ra), 0, Math.cos(ra)]]
    axes.forEach((v, i) => {
      const d = new THREE.Vector3(...v).transformDirection(inv)
      const line = root.querySelector<SVGLineElement>(`.aw-line-${i}`), dot = root.querySelector<SVGGElement>(`.aw-dot-${i}`), neg = root.querySelector<SVGCircleElement>(`.aw-neg-${i}`)
      if (!line || !dot || !neg) return
      const x = 36 + d.x * 24, y = 36 - d.y * 24
      line.setAttribute('x2', String(x)); line.setAttribute('y2', String(y))
      dot.setAttribute('transform', `translate(${x} ${y})`)
      neg.setAttribute('cx', String(72 - x)); neg.setAttribute('cy', String(72 - y))
      // (the end pointing away from the viewer is drawn behind: fainter)
      dot.setAttribute('opacity', d.z > 0.2 ? '0.55' : '1')
      line.setAttribute('opacity', d.z > 0.2 ? '0.5' : '1')
    })
  })
  return null
}

/**
 * The views, marked in the room while editing, numbered as in the eye button's menu: a round tag where each looks (on its named group), its
 * name and what's there when pointed at; clicked, the camera goes there (drawn over the canvas, as Sketchfab's annotations are).
 */
export function ViewMarkers({ lang, onPick }: { lang: Lang; onPick: (v: ViewId) => void }) {
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const [, tick] = useState(0)
  // (the grill's spot off to the right of the fire as it's seen, over the stones, not on the fire itself)
  const grillAt = new THREE.Vector3(0, 0.75, 0).add(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize().multiplyScalar(0.62))
  // (the named groups are looked for again a moment after editing starts: the room's pieces may still be loading)
  useEffect(() => { const t = window.setTimeout(() => tick((n) => n + 1), 500); return () => window.clearTimeout(t) }, [])
  return (
    <>
      {VIEW_SPOTS.map((v, i) => {
        const at = v.id === 'grill' ? grillAt : v.id === 'free' || v.aside ? null
          : (() => { const o = v.anchor ? scene.getObjectByName(v.anchor) : null; if (!o) return null; const p = o.getWorldPosition(new THREE.Vector3()); if (p.y < OVERVIEW_TARGET.y - 1.2) p.y += 0.9; return p })()
        if (!at) return null
        return (
          <Html key={v.id} position={at} center zIndexRange={zr(40, 0)}>
            <button type="button" className="view-pin" onClick={(e) => { e.stopPropagation(); onPick(v.id) }}>
              <i>{viewKey(i)}</i>
              <span><b>{viewName(v, lang)}</b>{v.about[lang]}</span>
            </button>
          </Html>
        )
      })}
    </>
  )
}

/** the shallow focus that follows the fire, if it's up (.grill-focus while researching at the grill by hand; the other fixed views' is centred on
 * the middle of the picture): beside the canvas, in its layer */
function fireFocus(canvas: HTMLElement) {
  const layer = canvas.closest('.canvas-layer')
  for (let c = layer?.firstElementChild ?? null; c; c = c.nextElementSibling) if (c.classList.contains('grill-focus')) return c.classList.contains('is-centered') ? null : c as HTMLElement
  return null
}
/** where the fire is on the screen (as parts of the window), for the grill's shallow focus (.grill-focus) to centre on, every few frames. (Item
 * 1833: worked out only while that focus is up, and told to it, the only thing that reads it. Told to the page's root, as it was, every
 * element of the page (some eleven thousand with the shop open) had its style worked out again each time the camera moved, ten times a
 * second; and measuring the canvas for it had the page laid out there and then, whatever the view) */
// (item 374: drawn again only as its own props change: it does its work in its frames and effects, and was drawn again with every redraw
// of the page or the scene, about three times a second, for nothing)
export const FocusTracker = memo(function FocusTracker() {
  const n = useRef(0)
  const v = useMemo(() => new THREE.Vector3(), [])
  const last = useRef<HTMLElement | null>(null)
  useFrame(({ camera, gl }) => {
    const focus = fireFocus(gl.domElement), was = last.current
    last.current = focus
    if (!focus || (++n.current % 6 && focus === was)) return
    const r = gl.domElement.getBoundingClientRect()
    v.set(0, 0.25, 0).project(camera)
    const x = (r.left + ((v.x + 1) / 2) * r.width) / window.innerWidth, y = (r.top + ((1 - v.y) / 2) * r.height) / window.innerHeight
    focus.style.setProperty('--focus-x', `${(x * 100).toFixed(1)}%`)
    focus.style.setProperty('--focus-y', `${(y * 100).toFixed(1)}%`)
  })
  return null
})

/** a film camera's shape, pointing down its -z: the body, the lens, two reels on top */
function CamIcon({ editing, n, name }: { editing: boolean; n: number | string; name: string }) {
  const g = useRef<THREE.Group>(null)
  // (only seen, and only to be pointed at, in edit mode: otherwise on a layer the camera doesn't draw and the pointer doesn't reach)
  useEffect(() => { g.current?.traverse((o) => o.layers.set(editing ? 0 : 5)) }, [editing])
  return (
    <group ref={g}>
      <mesh><boxGeometry args={[0.12, 0.14, 0.2]} /><meshBasicMaterial color="#2b2d33" /></mesh>
      <mesh position-z={-0.13} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.045, 0.035, 0.07, 16]} /><meshBasicMaterial color="#f2a33a" /></mesh>
      {[-0.05, 0.06].map((z) => (
        <mesh key={z} position={[0, 0.12, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.055, 0.055, 0.03, 18]} /><meshBasicMaterial color="#4a4d55" /></mesh>
      ))}
      {editing && (
        <Html position={[0, 0.24, 0]} center zIndexRange={zr(40, 0)} style={NO_POINTER}>
          <span className="view-cam-tag"><i>{n}</i>{name}</span>
        </Html>
      )}
    </group>
  )
}

/**
 * Each view's camera, standing where the view looks from and pointing the way it looks: always there (it's what a view placed by hand is read
 * from), seen only in edit mode, where it's a piece like any other (位置・旋轉 in the panel, or dragged): the view then looks from it.
 */
// (drawn again only when edit mode or the language changes, or by its own ticks while the views' targets are still loading: the poses are
// read through a ref to the latest, so the app's many redraws a second (a new function each) don't redraw its ten pieces)
export const ViewCams = memo(ViewCamsImpl, (a, b) => a.editing === b.editing && a.lang === b.lang)
function ViewCamsImpl({ editing, lang, pose }: { editing: boolean; lang: Lang; pose: (id: ViewId) => { pos: THREE.Vector3; target: THREE.Vector3 } | null }) {
  const [, tick] = useState(0)
  const poseNow = useRef(pose)
  poseNow.current = pose
  // (the parts of the room they look at may still be loading (the drinks' fridges come late): looked for again until every one is found;
  // not the one whose room's put in only once it's visited (upstairs, `lazy`): waited for, the views were drawn again and the scene looked
  // through by name nine times over every 0.8 s for the first 48 s of every load (item 767), a frame's spike each time. Edit mode draws them
  // again as it opens, the room upstairs found then if it's been visited)
  useEffect(() => lookAgain(() => VIEW_SPOTS.filter((v) => !v.lazy && !v.aside && !poseNow.current(v.id)).length, () => tick((k) => k + 1), 800, 60), [])
  return (
    <>
      {VIEW_SPOTS.map((v, i) => {
        const p = v.aside ? null : poseNow.current(v.id)
        if (!p) return null
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(p.pos, p.target, new THREE.Vector3(0, 1, 0)))
        return (
          <Movable key={v.id} id={`viewcam-${v.id}`} label={`視角 ${viewKey(i)}・${v.zh}`} baseTurn={VIEWCAM_TURN[v.id]}>
            <group name={`viewcam-${v.id}`} position={p.pos} quaternion={q}><CamIcon editing={editing} n={viewKey(i)} name={viewName(v, lang)} /></group>
          </Movable>
        )
      })}
    </>
  )
}
/** says so once what's beside it in its Suspense is in and has been drawn twice (its pictures up, its programs made): the room upstairs
 * (item 350) */
export function Drawn({ onDrawn }: { onDrawn?: () => void }) {
  const said = useRef(false)
  const frames = useRef(0)
  const gl = useThree((st) => st.gl)
  const scene = useThree((st) => st.scene)
  const camera = useThree((st) => st.camera)
  useFrame(() => {
    if (said.current) return
    // (item 457: the room's on a layer of its own, not drawn till the camera's up there: its programs made and its pictures sent up now,
    // behind the cover, with the lights both floors share, so its first frame up there makes nothing)
    if (++frames.current === 1) {
      const room = scene.getObjectByName('look-dorm')?.parent
      if (room) {
        lightsBoth(scene)
        gl.compile(room, camera, scene)
        const sent = new Set<THREE.Texture>()
        room.traverse((o) => {
          for (const mat of ([] as THREE.Material[]).concat((o as THREE.Mesh).material ?? [])) {
            for (const v of Object.values(mat)) if ((v as THREE.Texture | null)?.isTexture && !sent.has(v as THREE.Texture)) { sent.add(v as THREE.Texture); gl.initTexture(v as THREE.Texture) }
          }
        })
      }
    }
    if (frames.current < 3) return
    said.current = true
    onDrawn?.()
  })
  return null
}
/** the cover over the move between the shop and the room upstairs (item 350): a dark veil, where they're going, a bar filling (to half as
 * the room's made, to the end as the camera gets there), gone once it's done */
// (item 374: drawn again only as its own props change; it was with every redraw of the page, 3.3 a second)
export const FloorCover = memo(function FloorCover({ go, lang }: { go: { dir: 'up' | 'down'; stage: number } | null; lang: Lang }) {
  const [shown, setShown] = useState(go)
  useEffect(() => {
    if (go) { setShown(go); return }
    const t = window.setTimeout(() => setShown(null), 380)
    return () => window.clearTimeout(t)
  }, [go])
  // (shown from the first render it's asked for: the effect's copy only keeps it a moment as it fades)
  const on = go ?? shown
  if (!on) return null
  const up = on.dir === 'up'
  return (
    <div className={`floor-cover${go ? '' : ' is-done'}`} role="status" aria-live="polite">
      <div className="floor-cover-card">
        <span className="floor-cover-word">{up ? tl(lang, '上二樓', '二階へ', 'Going upstairs') : tl(lang, '下樓回店裡', '店に下りる', 'Back down to the shop')}</span>
        <span className="floor-cover-bar"><i style={{ width: `${go ? [12, 55, 100][go.stage] : 100}%` }} /></span>
      </div>
    </div>
  )
})
