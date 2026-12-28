import { Suspense, memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { warmLater } from '@/scene/render/Prewarm'
import { WET_STEP } from '@/scene/effects/DustPuffs'
import { BEAD_S, dripGap } from '@/game/world/roofRain'
import {
  CANOPY_DRY, CANOPY_WET, LAND_ODDS, canopyOver, landSize, raisesDust, rimDrips, stepDrops, stepHop, stepRing, streakLit, streakLong, streakPace, streakShare, streakWide,
  type Canopy,
} from '@/game/world/rainLook'
import { HITS, RIBS, beadsOf, eavesOf, hopOf, layFace, liftOff, overThem, patterOf, rainMap, ribAngle, ringOf, runsOf, squareAt, type Eave, type Rained } from '@/game/world/rainHit'
import { FAR_SIDE, groundSizes, LAMP_RAIN, litByLamp, rainGround, rainedGround, streaksOver, type RainGround } from '@/game/world/rainGround'
import { PATTERED, rainPatter } from '@/shops/grill/sounds/rainPatter'
import { heard } from '@/scene/interact/sfx'
import { HEADS_OUT, KASAS_UP, OPEN_DROP, OPEN_R, useKasa } from '@/scene/people/rainGear3D'
import { inWater } from '@/game/world/puddles'
import { DOOR_ZONE } from '@/game/world/slideDoor'
import { SHELTER } from '@/game/staff/rainTrip'
import { DOOR_OPEN, RAIN_NOW, FACADE_DROP } from './shopFront'
import { GROUND_WET, STREET_PLAN, WATER_GROUND } from './ground'
import { FILM, ThingFilm, canopyFilm, filmOver, type FilmKind } from './rainFilm'
import { BAMBOO_X, FLASHING_Z, frontDrips, roofTopAt } from './roofShape'
import { WIND_NOW } from './windNow'
import { GROUND_AREA } from './onGround'
import { BIN_LIT } from './binLamp'
import { BACK_LEAF, YARD_PLACE } from './yardPlace'
import { EAVE_Z } from '@/game/guests/eaveRain'

/**
 * The rain at the way in (item 834, the owner's 「下雨時，門口會有表現，也會有陰影變化」), in the doorway's own frame (look-door: x along the
 * front, y up, z out to the street): out in front of the eave, streaks falling to the ground, as many of them shown as it's raining hard
 * (RAIN_NOW, eased); off the eave's front edge a drip here and there along it, now and then, falling as a drop does (slow off the edge,
 * then faster), and where each lands on the gravel a small ring of splash spreading and gone. None of it under the eave, none through the
 * door's bamboo. Three instanced meshes, their programs made with the scene as it loads (warmLater), hidden when it's dry. Lit by nothing
 * (rain's seen by the light behind it): their colour as the sky is, pale by day, dim at night.
 * (Item 1611, the owner's 「雨水落下時，屋頂也會有滑落感，它包含的是整個前段區」: the water down the roofs is roofRain.tsx's; here the rain
 * falls onto the front's roof as well, each streak ending on its tiles, and the drips let go where that water does: off the foot of the
 * bargeboard at each trough's end that reaches the edge (the shoulders' either side of the doorway, taking the swept-up middle's water,
 * the busiest; over the door's bamboo too, its drops ending in its leaves) and at the arch's two ends. Each gathers at the edge a moment,
 * swelling, then lets go, stretching as it falls, and ends on what's under it.)
 * (Item 1821, the owner's 「下雨細節得做到，可以用0-100%來量化。」: by how hard it rains (game/world/rainLook), not only how many streaks there are
 * but how long, thick and quick each is, a drizzle's fine and drifting down, a downpour's long and driving; some of those that come down on
 * open ground leave a small quick splash there, as many as there's rain (none in a puddle: its own water has their rings); and the drips off
 * the eave go on a while after it's stopped, less and less often (RAIN_NOW's left). The hardest has 900 streaks, not 360 (seen from the street a
 * downpour was a few dozen lines), still the one mesh. And an umbrella up out in it keeps it off whoever's under it: a streak ends on its cloth
 * (rainGear3D's KASAS_UP), and it runs off the rim in drops, the more the harder it rains, a few seconds on after they're in under the eave.
 * A runner's heels, the owner's puffs of dust (scene/effects/DustPuffs), raise none off the wet ground: a ring and a drop or a few instead)
 * (Item 1929, the owner's 「雨滴打在雨衣、傘或著人身上的時候都會有不同的感覺」, 「打在這些物件也會有不同變化」, his circles round the bins, the menu board and
 * the stone lantern: it fell through those to the gravel under them, and through whoever had no umbrella. Now a streak ends on what's under it there
 * (OVER: seen from above, measured off the pieces themselves as they stand), and what it does is by what that is (game/world/rainHit): it hops high off
 * a plastic lid, higher still off an iron one, crisply off an umbrella's taut cloth, low off a raincoat, breaks in a wide low crown on granite, and goes into someone with nothing
 * over them (game/guests/soak); and it runs off each at its edge, a lid's low side, the board's little eaves, an umbrella's rib tips. They're wet by
 * it, each in its own way, and dry off in a couple of minutes: a film over them (rainFilm))
 * (Item 1976, the owner's 「將垃圾桶往後院移動，所以門前與門後的深度須拉高」: it falls out to the deeper ground's edge before the shop, over the road, and on the yard
 * behind it, on the bins and the crates there, the low wall, the back door's sheet-iron canopy and its steps, as many streaks to a square of either as there
 * were (game/world/rainGround). The two are the one mesh still; of whichever's out of the camera's sight none is moved nor drawn, of the one across the
 * house from it half)
 * (The stones wet and darker, and the sun's shadows faint and soft under the cloud, are the ground's (ground.tsx's GROUND_WET, floors.tsx)
 * and the key light's (app/Scene, game/world/roomLights' shadowDepth))
 */
// (measured, tests/e2e/_eave834.mjs: the eave's front edge at z 1.06 to 1.11, its underside 2.37 there, along x -1.40 to 1.16; the
// gravel's top -0.453, the earth's -0.462; the door's bamboo x 0.42 to 0.97, out to z 1.36)
// (item 1096: the front let down, FACADE_DROP)
// (item 1297, the owner's 「這兩邊等比例縮減拿掉」: the front cut back 0.45 at each end, its eave now x -0.95 to 0.716)
// (item 1764: its front edge, past which one out before the shop is in the rain, the customers' line as well: game/guests/eaveRain's EAVE_Z)
const EAVE = { x: [-0.91, 0.676] as const, y: 2.35 - FACADE_DROP, z: EAVE_Z }
const GROUND_Y = -0.452
// (item 1159, the owner's 「雨下在紅框內，不超出」, his red box round the ground before the shop: it fell out to z 2.8 and x 2.5, a metre past
// the ground's edge into nothing, and not at all along the front past x -2.3 to the recycling bins. Measured, tests/e2e/_rain1159.mjs: the
// ground's top x -6.08 to 1.48, out to z 1.80; the gravel x -5.72 to 0.53, z 0.46 (the front's foot) to 1.29. So the whole strip before the
// shop, a few centimetres in from the ground's edges, from the front's foot out; none under the eave nor through the door's bamboo (spot))
// (item 1976: worked out from the ground as it's laid (layOut), as a shower starts; the plinth's foot along the front, and how high it's let fall from over
// the way in; till the ground's laid, the strip as it was)
const FRONT_FOOT = 0.55, TOP = 3.3 - FACADE_DROP
let GROUND: RainGround = rainGround([-6.19, 0, 1.4, 1.8], STREET_PLAN.earthRound, [0, 0], FRONT_FOOT, null)
/** (item 1976) anything further back than this is behind the house, in the yard */
const BEHIND = -5
const LAID = new THREE.Vector3()
/** (item 1976) the yard's street lamp's globe, once it's there */
let LAMP: THREE.Vector3 | null = null
function layOut(g: THREE.Object3D) {
  const { sq, round, frame } = GROUND_AREA
  if (!sq || !frame?.parent) return
  const o = g.worldToLocal(frame.localToWorld(LAID.set(0, 0, 0)))
  const { foot = null, lamp = null } = YARD_PLACE.plan ?? {}
  GROUND = rainGround(sq, round, [-o.x, -o.z], FRONT_FOOT - o.z, foot)
  LAMP = lamp && new THREE.Vector3(...lamp.head).add(o)
}
/** whether it comes down there at all, before the shop or in the yard */
const inArea = (x: number, z: number) => rainedGround(GROUND, x, z) > 0
/** (the streaks: rainLook's STREAKS, item 1611: over the roof's tiles as over the ground, as many to a square metre) */
const DROPS = 40, SPLASHES = 48
/** (item 1929) what's out there for it to come down on, by its name in the developer mode, and what it's of; on the map (OVER) each is its place here + 1.
 * (The cats' box is card: as wood, the bounce taken out of it) */
// (item 1976: and in the yard, where the bins are now; the back door's canopy and its steps are no pieces of the developer mode's, but the house's own: found by
// their group's own word (`userData.rained`); `above`: only what's of it over that height gets wet (the canopy, not the frame and the way in under it))
// (item 2011: the roof over the recycling and the back door's canopy first, laid before what's under them: nothing of that's wet, rings on or drips then)
const THINGS: readonly { id: string; on: FilmKind; round?: boolean; above?: number }[] = [
  { id: 'yardroof', on: 'plastic' }, { id: 'backdoor', on: 'metal', above: 1.44 },
  { id: 'dumpster', on: 'plastic' }, { id: 'recyclecart', on: 'plastic' }, { id: 'fooddrum', on: 'metal', round: true }, { id: 'menuboard', on: 'wood' },
  { id: 'stonelantern', on: 'stone' }, { id: 'catbox', on: 'wood' }, { id: 'yardcrates', on: 'plastic' }, { id: 'yardwall', on: 'stone' },
  { id: 'backsteps', on: 'stone' },
  // (item 2032: the owner's scooter, beside the menu board)
  { id: 'scooter', on: 'plastic' },
]
/** (item 1976) the back door's canopy, on the map; (item 2011) and the roof over the recycling */
const CANOPIES: readonly number[] = ['backdoor', 'yardroof'].map((id) => THINGS.findIndex((t) => t.id === id) + 1)
/** (item 1929) the strip seen from above, in 4 cm squares (item 1976: and on through the house to the back lane); and off each of them, where the water leaves
 * it, how much of it the rain's on, how wet it is */
const OVER = rainMap([-6.3, 1.5], [-10.9, 2.86], 0.04)
// (and how wet it looks (`look`), its film there or put away (`shown`), how long it's stood still (s))
const RUNS: { eaves: Eave[]; area: number; wet: number; look: number; shown: number; still: number }[] = THINGS.map(() => ({ eaves: [], area: 0, wet: 0, look: 0, shown: 0, still: 0 }))
// ---- (item 1929, 「雨滴打在雨衣、傘或著人身上的時候都會有不同的感覺」) and heard coming down on them, close by (sounds/rainPatter): each kind as loud as the nearest of it is
/** (s) how often that's looked at; what's left of it in the shop, the door shut and slid open */
const HEAR_S = 0.1, INDOORS = 0.12, BY_DOOR = 0.5
const EAR = new THREE.Vector3(), HEARD = new THREE.Vector3(), NEAREST = PATTERED.map((on) => ({ on, loud: 0, x: 0, y: 0, z: 0 }))
// (in the shop only what comes in by the door: the front's; item 1976: the back door's, of what's in the yard)
const nearer = (on: Rained, k: number, x: number, y: number, z: number) => {
  const n = NEAREST.find((n) => n.on === on)
  if (!n) return
  const through = EAR.z > DOOR_ZONE.line || EAR.z < GROUND.back ? 1 : INDOORS + (BY_DOOR - INDOORS) * (z < BEHIND ? BACK_LEAF.k : DOOR_OPEN.k)
  const loud = through * patterOf(on, k, Math.hypot(x - EAR.x, y - EAR.y, z - EAR.z))
  if (loud > n.loud) { n.loud = loud; n.x = x; n.y = y; n.z = z }
}
/** (s) how long it takes to be wet enough to run off them, and how long they go on dripping, less and less, once it's stopped */
const THING_WET = 2.5, THING_DRY = 30
/** (s) and how long till they look wet through in the hardest rain, and dry again after it */
const LOOK_WET = 9, LOOK_DRY = 110
/** (s) and an umbrella's cloth */
const CLOTH_WET = 2
/** how wet they get in the end, it raining `k` hard: a drizzle wets them through as well, given time */
const soakedBy = (k: number) => Math.min(1, 0.35 + 0.9 * k)
/** (s) how long a film takes to be put away as its lid comes up or it's moved, and to come back once it's stood still for so long */
const FILM_S = 0.25, FILM_STILL = 0.3
/** (item 1929) how many umbrellas' films there's room for: all there ever are out there at once, and some */
const FILM_KASAS = 14
/** the light on the water, by the part of the day (the page's data-sky) */
const GLINT: Record<string, string> = { day: '#c3d2e0', dawn: '#b3bfcc', dusk: '#a9b3c4', night: '#5a6a86' }
/** (item 1821) the drops off the umbrellas' rims and off the walkers' heels, the most of them in the air at once (in the drips' mesh); how far out from
 * the door a rim's are let fall (nearer, it's the steps under them: no ring there); how long after an umbrella was last drawn up it's gone (ms) */
// (item 1929: and the beads that hop off what it comes down on, and what runs off that: 64 before)
// (item 1976: and what's in the yard's: 260 before)
const RIM_DROPS = 420, RIM_Z = 0.95, KASA_GONE = 250
/** (item 1821) the streaks' own splashes besides the drips', the most of them at once (in the drips' mesh: no draw more), and how long one lasts
 * (s) and how far it spreads (the bar's units: some 7 cm across), quick and small beside a drip's (item 1976: over three times the ground: 560 before) */
const LANDS = 2000, LAND_S = 0.3, LAND_SPREAD = 0.034
/** (item 1686) a typhoon's rain: driven across by its wind, the streaks leant over as they fall (SLANT: how far across for a unit down in the
 * hardest gust, as much less as the wind is: between its gusts game/world/weather's WIND_BASE of it), half as many again as the hardest
 * rain's in a gust (GUST_MORE more of them, the pool made that much bigger: no draw more, the one instanced mesh's count), falling faster in
 * it (GUST_FALL more). Only what's over the strip before the shop is drawn (item 1159's red box): one blown in from past its end shows as it
 * comes over it */
const SLANT = 0.85, GUST_MORE = 0.5, GUST_FALL = 0.35
// (item 1976: room for all the ground there is, both sides of the house: some 3300 in the hardest rain with nothing blowing)
const STREAK_POOL = Math.ceil(streaksOver(31) * (1 + GUST_MORE))
/** (item 1976) the rain over one side of the house: its streaks, how many of them in the hardest rain (`many`), whether the camera sees any of the ground they
 * fall on (`seen`: none moved nor drawn while it doesn't) and how many of them for where it is (`near`, eased: rainGround's FAR_SIDE across the house) */
type Side = { yard: boolean; st: Streak[]; many: number; seen: boolean; near: number; bounds: THREE.Sphere }
/** (item 1821: up to a thousand and more copies on the move) the whole strip they fall over, this group's units, set as the streaks' and the
 * splashes' own bounds for the camera to cull them by: always the same strip (item 1976: that of whichever side's seen). (Left never culled, their copies'
 * sphere was worked out afresh every frame as they moved: scene/render/materialNormalize's copiesSphere) */
function boundsOf(b: readonly [number, number, number, number], top: number, out: THREE.Sphere) {
  out.center.set((b[0] + b[2]) / 2, (GROUND_Y + top) / 2, (b[1] + b[3]) / 2)
  out.radius = Math.hypot(b[2] - b[0], top - GROUND_Y, b[3] - b[1]) / 2 + 0.3
  return out
}
const VIEW = new THREE.Frustum(), VIEW_M = new THREE.Matrix4(), VIEW_S = new THREE.Sphere(), BOTH = new THREE.Sphere()
/** the roof under the rain: from in front of the band's foot rail out to its edge's end tiles (in front of those, the eave's edge: no streak
 * ends there, as before) */
const ROOF_Z = [FLASHING_Z, 1.05] as const
/** how high a streak starts over a place along the front: over the way in, from over the eave as before; along the low front to its left
 * (the store's and the kitchen's, a stone base and no more: seen from over the street, a streak from 3 m up stood over the room inside and
 * out past the ground's end into nothing), from 1.2 m up; and from the gravel's left end in, not over the bare earth past it. (Item 1297:
 * the low front from the eave's end on, the front no longer over it there: it began 0.3 past the eave's end while the front ran on 0.58
 * past its post, over the low front) */
// (item 1976: over the road past the strip there was, over people's heads and umbrellas; in the yard as along the low front, its rooms open at the back as well,
// but round the street lamp while it's lit: from over the lamp, down through its light)
const topAt = (x: number, z: number) => (z < BEHIND || x < EAVE.x[0] - 0.04 ? GROUND_Y + (underLamp(x, z) ? LAMP_RAIN.top : 1.2) : z > 1.8 ? GROUND_Y + 2 : TOP)
const underLamp = (x: number, z: number) => z < BEHIND && LAMP !== null && BIN_LIT.k > 0.3 && Math.hypot(x - LAMP.x, z - LAMP.z) < LAMP_RAIN.round
type Streak = { x: number; y: number; z: number; v: number; floor: number; land: number; on: number }
/** (item 1929) and over what's taller than that */
const fromAt = (s: Streak) => Math.max(topAt(s.x, s.z), s.floor + 0.35)
/** (item 1929) whether the rain gets there at all: not under the front's eave */
const rainedOn = (x: number, z: number) => z < BEHIND || !(x > EAVE.x[0] - 0.04 && x < EAVE.x[1] + 0.04 && z < EAVE.z + 0.06)
/** whether one there (their head, an umbrella's tip) is out in it: past the front's eave or either end of it; (item 1976) in the yard, out from under the back
 * door's canopy (item 2011: or the roof over the recycling) */
const outInIt = (x: number, y: number, z: number) => {
  if (z > BEHIND) return z > EAVE.z - 0.1 || x < EAVE.x[0] || x > EAVE.x[1]
  const q = squareAt(OVER, x, z)
  return z < GROUND.back + 0.05 && !(q >= 0 && CANOPIES.includes(OVER.on[q]) && OVER.top[q] > y)
}
/** a streak's place in the area (x, z) and where it ends (`floor`): the ground; over the eave its roof's tiles (item 1611: it was kept out of
 * the eave's whole column), not its edge; none in the door's bamboo (as far out as it reaches, 1.36: say 1.4). As many to a square metre
 * everywhere (picked from the roof's back to the area's front, those behind the area's front edge kept only over the roof) */
// (item 1976: `yard`: in the yard, onto its concrete and whatever stands on it)
function spot(s: Streak, yard: boolean) {
  s.on = 0
  const b = yard ? GROUND.yard : GROUND.front
  for (let k = 0; b && k < 24; k++) {
    const x = rnd(b[0], b[2]), eave = !yard && x > EAVE.x[0] - 0.04 && x < EAVE.x[1] + 0.04
    const z = rnd(yard ? b[1] : ROOF_Z[0], b[3])
    if (!yard) {
      if (!eave && z < b[1]) continue
      if (x > BAMBOO_X[0] && x < BAMBOO_X[1] && z < 1.4) continue
    }
    if (eave && z < EAVE.z + 0.06) {
      const top = z < ROOF_Z[1] ? roofTopAt(x, z) : null
      if (top === null) continue
      s.x = s.land = x; s.z = z; s.floor = top - FACADE_DROP
      return
    }
    if (rainedGround(GROUND, x, z) !== (yard ? 2 : 1)) continue
    s.x = s.land = x; s.z = z; s.floor = GROUND_Y
    // (item 1929: onto the bins, the menu board, the stone lantern, where they stand)
    const q = squareAt(OVER, x, z)
    if (q >= 0 && OVER.on[q]) { s.on = OVER.on[q]; s.floor = OVER.top[q] }
    return
  }
  const f = b ?? GROUND.front
  s.x = s.land = (f[0] + f[2]) / 2; s.z = yard ? f[1] + 0.2 : f[3] - 0.2; s.floor = GROUND_Y
}
/**
 * Where the drips let go (the doorway's frame), how much water comes to each (roofShape's share: 1 a plain trough's) and where its drops
 * end (`land`, how: `ends`): the front's troughs' ends and the arch's (the front's frame let down: FACADE_DROP). Each drop ends on what's
 * under it, as it is (landOf, again every LAND_AGAIN s while it rains: what's been moved in the editor, the bamboo's leaves as they sway):
 * the gravel and the stones before the step (a ring of splash, as before), anything else flat and solid (a smaller ring on it); the door's
 * bamboo's leaves, or anything not flat, quietly (into them, off it: no ring); nothing under it, the gravel
 */
type Col = { x: number; y: number; z: number; share: number; land: number; ends: number }
const ON_GROUND = 0, ON_FLAT = 1, QUIET = 2
const COLS: Col[] = frontDrips().map(({ at, share }) => ({ x: at[0], y: at[1] - FACADE_DROP, z: at[2], share, land: GROUND_Y, ends: ON_GROUND }))
const LAND_AGAIN = 8
/** a drop's reach either side of its line (the doorway's units): its half width, and the bamboo's leaves' tips as they sway (measured, item
 * 1611: one tip 1 cm off the north trough's line, at 1.53) */
const LAND_R = 0.03
const LAND_AROUND = [[0, 0], [LAND_R, 0], [-LAND_R, 0], [0, LAND_R], [0, -LAND_R]] as const
const LAND_RAY = new THREE.Raycaster(), LAND_HITS: THREE.Intersection[] = [], LAND_FROM = new THREE.Vector3(), LAND_DOWN = new THREE.Vector3(0, -1, 0)
const LAND_SPHERE = new THREE.Sphere(), LAND_N = new THREE.Matrix3(), LAND_UP = new THREE.Vector3()
/** the places in the world (for landTargets) */
const COLS_W = COLS.map(() => new THREE.Vector3())
/** what a drop can end on round the doorway (`root`, the doorway's group; `group` the drips' frame): the meshes seen there under one of the
 * places, not the people (no ray into a skinned one: they're dear), nothing see-through (the rain's own, the glows), no unseen box a pointer
 * finds (the bamboo's, the lanterns') */
function landTargets(root: THREE.Object3D, group: THREE.Object3D, out: THREE.Object3D[]) {
  out.length = 0
  for (let i = 0; i < COLS.length; i++) group.localToWorld(COLS_W[i].set(COLS[i].x, COLS[i].y, COLS[i].z))
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material)) return
    const mat = m.material as THREE.Material
    if (!mat || mat.transparent || !mat.visible || !mat.colorWrite) return
    for (let a: THREE.Object3D | null = m; a && a !== root; a = a.parent) if (!a.visible) return
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
    LAND_SPHERE.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld)
    const c = LAND_SPHERE.center, r = LAND_SPHERE.radius
    for (const w of COLS_W) if (c.y - r < w.y && (c.x - w.x) ** 2 + (c.z - w.z) ** 2 < r * r) { out.push(m); return }
  })
}
/** where the drops off `c` end: the highest of what's straight down from just under its edge, along its line and LAND_R either side of it,
 * onto `targets` (`group` the drips' frame) */
function landOf(c: Col, group: THREE.Object3D, targets: THREE.Object3D[]) {
  let top: THREE.Intersection | undefined, topY = -Infinity, mid = false
  for (let i = 0; i < LAND_AROUND.length; i++) {
    LAND_FROM.set(c.x + LAND_AROUND[i][0], c.y - 0.01, c.z + LAND_AROUND[i][1])
    group.localToWorld(LAND_FROM)
    LAND_RAY.set(LAND_FROM, LAND_DOWN)
    LAND_HITS.length = 0
    LAND_RAY.intersectObjects(targets, false, LAND_HITS)
    const h = LAND_HITS[0]
    if (!h) continue
    const y = group.worldToLocal(h.point).y
    if (y > topY) { topY = y; top = h; mid = i === 0 }
  }
  LAND_HITS.length = 0
  if (!top || topY <= GROUND_Y + 0.03) { c.land = GROUND_Y; c.ends = ON_GROUND; return }
  c.land = topY
  // (a ring only where its middle lands on what's flat and faces up, not among the bamboo's leaves (scene/props/foliage's one
  // material; a thing cut out by its picture, by its alphaTest: the other materials' is materialNormalize's 0.002))
  const mat = (top.object as THREE.Mesh).material as THREE.Material
  const leaf = mat.alphaTest >= 0.1 || /Lea(f|ves)/.test(top.object.name) || /Cutout|Lea(f|ves)|Foliage/.test(mat.name)
  const up = top.face ? LAND_UP.copy(top.face.normal).applyMatrix3(LAND_N.getNormalMatrix(top.object.matrixWorld)).normalize().y : 0
  c.ends = mid && !leaf && up > 0.85 ? ON_FLAT : QUIET
}
// ---- (item 1929) what's out there seen from above
const FOUND: (THREE.Object3D | null)[] = THINGS.map(() => null)
const THING_INV = new THREE.Matrix4(), THING_M = new THREE.Matrix4(), THING_V = new THREE.Vector3()
let CORNERS = new Float32Array(3 * 2048)
/** each of them as it stood when it was measured: a lid come up, the piece moved, its film's put away and it's measured afresh once it's still */
type Stood = { m: THREE.Mesh; at: THREE.Matrix4 }
const STOOD: Stood[][] = THINGS.map(() => [])
/** what's solid of a piece and shown: not its ink lines, nor a box a pointer finds, nor what's see-through (item 2011: but for the yard's roof's clear sheets,
 * `userData.rainOn`: the rain comes down on them; item 2032: and a moving model's own shape as it stands, never drawn itself, is: `userData.rainShape`) */
function solidOf(root: THREE.Object3D, each: (m: THREE.Mesh, pos: THREE.BufferAttribute) => void) {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material)) return
    const mat = m.material as THREE.Material, pos = m.geometry?.attributes.position as THREE.BufferAttribute | undefined
    if (!pos || (!mat?.visible && !m.userData.rainShape) || (mat.transparent && !m.userData.rainOn) || !mat.colorWrite || mat.side === THREE.BackSide) return
    for (let a: THREE.Object3D | null = m; a && a !== root; a = a.parent) if (!a.visible) return
    each(m, pos)
  })
}
/** whether the `i`-th's as it was measured */
function stillThere(i: number) {
  const root = FOUND[i]
  if (!root?.parent) return false
  for (const s of STOOD[i]) {
    // (or some of it drawn by something else now: a piece's still copy, put away while its lid moves)
    for (let a: THREE.Object3D | null = s.m; a && a !== root; a = a.parent) if (!a.visible) return false
    const a = s.at.elements, b = s.m.matrixWorld.elements
    for (let k = 0; k < 16; k++) if (Math.abs(a[k] - b[k]) > 1e-5) return false
  }
  return true
}
/** the pieces themselves, looked for through the whole scene (`g` in it) as one's missing */
function findThings(g: THREE.Object3D) {
  let top = g
  while (top.parent) top = top.parent
  for (let i = 0; i < THINGS.length; i++) FOUND[i] = null
  top.traverse((o) => {
    const id = (o.userData.editId ?? o.userData.rained) as string | undefined, i = id ? THINGS.findIndex((t) => t.id === id) : -1
    if (i >= 0) FOUND[i] ??= o
  })
}
/** the `i`-th of them laid on the map as it stands now (moved in the editor, a lid up), in the drips' frame (`g`'s), and under the rain's film */
function measureThing(i: number, g: THREE.Object3D, film: ThingFilm) {
  liftOff(OVER, i + 1)
  const had = STOOD[i].length > 0, root = FOUND[i], run = RUNS[i], still = STOOD[i], at: number[] = [], ways: number[] = [], above = THINGS[i].above ?? -Infinity
  still.length = 0
  let top = GROUND_Y
  if (root?.parent) {
    THING_INV.copy(g.matrixWorld).invert()
    solidOf(root, (m, pos) => {
      still.push({ m, at: m.matrixWorld.clone() })
      if (CORNERS.length < pos.count * 3) CORNERS = new Float32Array(pos.count * 3)
      const c = CORNERS, index = m.geometry.index
      THING_M.multiplyMatrices(THING_INV, m.matrixWorld)
      for (let p = 0; p < pos.count; p++) THING_V.fromBufferAttribute(pos, p).applyMatrix4(THING_M).toArray(c, p * 3)
      const from = m.geometry.drawRange.start, to = Math.min(index ? index.count : pos.count, from + m.geometry.drawRange.count)
      for (let t = from; t + 2 < to; t += 3) {
        const a = 3 * (index ? index.getX(t) : t), b = 3 * (index ? index.getX(t + 1) : t + 1), d = 3 * (index ? index.getX(t + 2) : t + 2)
        layFace(OVER, i + 1, c[a], c[a + 1], c[a + 2], c[b], c[b + 1], c[b + 2], c[d], c[d + 1], c[d + 2])
        // (and under the film: what faces the sky or out)
        const ux = c[b] - c[a], uy = c[b + 1] - c[a + 1], uz = c[b + 2] - c[a + 2], vx = c[d] - c[a], vy = c[d + 1] - c[a + 1], vz = c[d + 2] - c[a + 2]
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, n = Math.hypot(nx, ny, nz)
        if (n < 1e-9 || ny < -0.35 * n || Math.min(c[a + 1], c[b + 1], c[d + 1]) < above) continue
        top = Math.max(top, c[a + 1], c[b + 1], c[d + 1])
        for (const q of [a, b, d]) { at.push(c[q], c[q + 1], c[q + 2]); ways.push(Math.round((127 * nx) / n), Math.round((127 * ny) / n), Math.round((127 * nz) / n)) }
      }
    })
  }
  const off = eavesOf(OVER, i + 1, GROUND_Y, rainedOn)
  run.eaves = off.eaves; run.area = off.area
  // (one all of it under the shop's eave, none)
  if (!off.area) at.length = ways.length = 0
  film.set(i, new Float32Array(at), new Int8Array(ways), top, THINGS[i].round)
  filmOver(OVER, [EAVE.x[0] - 0.04, EAVE.x[1] + 0.04, EAVE.z + 0.06, 0])
  // (item 2011: a roof come, moved or gone: what was under it, or is now, to be laid again after it)
  if ((had || still.length) && CANOPIES.includes(i + 1)) for (let j = 0; j < THINGS.length; j++) if (!CANOPIES.includes(j + 1)) STOOD[j].length = 0
}
/** (item 1929) how wet each of them looks this frame, it raining `k` hard on them (0: not): soaked in some seconds, dry again in a couple of minutes; its
 * film put away while its lid's up or it's being moved, and laid afresh where it's come to stand */
function wetLook(film: ThingFilm, k: number, dt: number, g: THREE.Object3D | null) {
  let any = false
  for (let i = 0; i < THINGS.length; i++) {
    const r = RUNS[i]
    r.look = k > 0 ? Math.max(r.look, Math.min(soakedBy(k), r.look + (dt * soakedBy(k)) / LOOK_WET)) : Math.max(0, r.look - dt / LOOK_DRY)
    if (r.look <= 0) { film.wet(i, 0); continue }
    const there = STOOD[i].length > 0 && stillThere(i)
    if (there) r.shown = Math.min(1, r.shown + dt / FILM_S)
    else {
      r.shown = Math.max(0, r.shown - dt / FILM_S)
      // (come to rest again: where it is now)
      if (g && FOUND[i]?.parent && STOOD[i].length) {
        r.still += dt
        if (r.still > FILM_STILL) { r.still = 0; measureThing(i, g, film) }
      }
    }
    film.wet(i, r.look * r.shown)
    any ||= r.look * r.shown > 0.004
  }
  film.mesh.visible = any
  FILM.uTime.value = (FILM.uTime.value + dt) % 3600
  FILM.uRain.value = k
}
/** how high what's under (x, z) is, down from `y` there: the ground, or a lower part of what's out there (the lantern's base under its roof) */
function under(x: number, y: number, z: number) {
  const q = squareAt(OVER, x, z)
  return q >= 0 && OVER.on[q] && OVER.top[q] < y - 0.05 ? OVER.top[q] : GROUND_Y
}
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __rainOver: { map: OVER, runs: RUNS, things: THINGS, found: FOUND } })

/** how fast the rain falls (the bar's units a second: twice the metres) and the drips' gravity; how long a splash lasts (s) */
const FALL = 11, GRAVITY = 19.6, SPLASH_S = 0.6

/** a streak: two thin cards crossed (seen from the street and from along the front alike), its foot at 0 */
function streakGeometry(w: number, h: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (const [ax, az] of [[1, 0], [0, 1]]) {
    const n = pos.length / 3
    pos.push(-ax * w / 2, 0, -az * w / 2, ax * w / 2, 0, az * w / 2, ax * w / 2, h, az * w / 2, -ax * w / 2, h, -az * w / 2)
    uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}
/** a streak's look: white, clear at its top (where it's come from) and fullest just above its foot */
const STREAK_TEX = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 4; c.height = 64
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 64)
  grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(0.7, 'rgba(255,255,255,0.75)'); grad.addColorStop(1, 'rgba(255,255,255,0.35)')
  g.fillStyle = grad; g.fillRect(0, 0, 4, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
})()
const DROP_H = 0.06
const STREAK_GEO = streakGeometry(0.006, 0.19), DROP_GEO = streakGeometry(0.009, DROP_H)
/** (item 1766, the owner's 「水波品質不一，請用最好的品質為主」: the drops' rings on the gravel were a thick twelve-sided band of flat white, two
 * landing together a white 8, beside the puddles' fine rings (ground.tsx's shader). Drawn now as the puddles' are: a thin crest feathered
 * both sides with a fainter one following inside it, on a flat card, spreading wider and slower and fading as they do */
const SPLASH_TEX = (() => {
  if (typeof document === 'undefined') return null
  const N = 128, c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d')!, img = g.createImageData(N, N)
  const crest = (d: number, at: number, w: number) => Math.exp(-(((d - at) / w) ** 2))
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2)
    // (the crest, a lighter shoulder just outside it as the puddles' trough shows, and a second ring following inside at half)
    const v = d > 1 ? 0 : Math.min(1, crest(d, 0.86, 0.045) + 0.18 * crest(d, 0.95, 0.03) + 0.45 * crest(d, 0.6, 0.04))
    const k = (y * N + x) * 4
    img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(255 * v); img.data[k + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.anisotropy = 4
  return t
})()
const SPLASH_GEO = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)
const STREAK_MAT = new THREE.MeshBasicMaterial({ color: '#d3dbe3', map: STREAK_TEX, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
STREAK_MAT.name = 'DoorRain'
/** (item 1976) those falling through the street lamp's light by night, brighter as it's lit; how many at once (some 150 in the hardest rain) */
const LAMP_MAT = STREAK_MAT.clone(), LAMP_WHITE = new THREE.Color('#f1fbf5'), LAMP_STREAKS = 400
LAMP_MAT.name = 'LampRain'
/** (the splashes added on: each one's colour its strength, black gone. (Item 1821) As THREE.AdditiveBlending has it but for the picture's own
 * alpha, left as it is: that adds the whole card's to it, so over the earth's edge, which fades out to the page behind, each was a black square) */
const SPLASH_MAT = new THREE.MeshBasicMaterial({
  color: '#ffffff', map: SPLASH_TEX, transparent: true, depthWrite: false, blending: THREE.CustomBlending,
  blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
})
SPLASH_MAT.name = 'DoorRainSplash'
/** the rain's colour by the part of the day (the page's data-sky) */
export const RAIN_TINT: Record<string, string> = { day: '#d3dbe3', dawn: '#b9c2cb', dusk: '#b4bcc6', night: '#7d8896' }
// (their programs made with the scene as it loads (rule 7: nothing compiled in the hours): a copy of each, never shown)
{
  const t = new THREE.Group()
  for (const [g, m] of [[STREAK_GEO, STREAK_MAT], [SPLASH_GEO, SPLASH_MAT]] as const) {
    const im = new THREE.InstancedMesh(g, m, 1)
    if (m === SPLASH_MAT) im.setColorAt(0, new THREE.Color(0, 0, 0))
    t.add(im)
  }
  warmLater(t)
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
/** one of the small splashes (LANDS, the next in turn) there, `big` of the most */
type Splash = { x: number; y: number; z: number; r: number; t: number }
function plop(m: { sp: Splash[]; next: number }, x: number, y: number, z: number, big: number) {
  const q = m.sp[SPLASHES + m.next]
  m.next = (m.next + 1) % LANDS
  q.x = x; q.y = y; q.z = z; q.r = big; q.t = 0
}
/** a drip's ring there (the first SPLASHES of them: a downpour's drips have some 30 of them at once, the rest the walkers' steps'), `big` of one off the
 * eave onto the gravel; none if they're all in use */
function ringAt(sp: Splash[], x: number, y: number, z: number, big: number) {
  for (let j = 0; j < SPLASHES; j++) if (sp[j].t >= 1) {
    const s = sp[j]
    s.x = x; s.y = y; s.z = z; s.r = big; s.t = 0
    return
  }
}
/** (item 1821) one of the loose drops (RIM_DROPS) let go there, going `v` down (up, below 0) and (vx, vz) along, drawn `wide` of a drip's, its ring
 * where it lands `ring` of a streak's; none if they're all in the air */
type Loose = { on: boolean; x: number; y: number; z: number; v: number; vx: number; vz: number; wide: number; ring: number; floor: number }
/** (item 1929: `floor` how high what it ends on is: the ground, or what it hopped off) */
function letGo(rim: Loose[], x: number, y: number, z: number, v: number, vx = 0, vz = 0, wide = 0.75, ring = 1.2, floor = GROUND_Y) {
  for (let i = 0; i < RIM_DROPS; i++) if (!rim[i].on) {
    const d = rim[i]
    d.on = true; d.x = x; d.y = y; d.z = z; d.v = v; d.vx = vx; d.vz = vz; d.wide = wide; d.ring = ring; d.floor = floor
    return
  }
}
/** (item 1929) one come down on something there, it raining `k` hard: what it does by what that is (game/world/rainHit): its ring, and the beads it
 * breaks into hopping up off it and out, down on it again and gone */
function hits(m: { sp: Splash[]; next: number; rim: Loose[] }, on: Rained, x: number, y: number, z: number, k: number) {
  const h = HITS[on]
  if (Math.random() >= h.odds) return
  if (h.ring) plop(m, x, y + 0.012, z, ringOf(on, k) * rnd(0.75, 1.2))
  for (let n = beadsOf(on, k, Math.random()); n > 0; n--) {
    const a = Math.random() * Math.PI * 2, out = h.out * rnd(0.5, 1)
    letGo(m.rim, x, y + 0.014, z, -hopOf(on, k, Math.random()), Math.cos(a) * out, Math.sin(a) * out, h.bead, 0, y)
  }
}
/** (item 1929) how many of something that comes `rate` a second come in this frame */
const come = (rate: number, dt: number) => { const n = rate * dt, w = Math.floor(n); return w + (Math.random() < n - w ? 1 : 0) }
/** (item 1929) the `i`-th of an umbrella's ribs' tips (its canopy's group, `on`), in the drips' frame (`inv`) */
const ribTip = (on: THREE.Object3D, i: number, inv: THREE.Matrix4, out: THREE.Vector3) => {
  const a = ribAngle(i, 0)
  return out.set(Math.sin(a) * OPEN_R, -OPEN_DROP, Math.cos(a) * OPEN_R).applyMatrix4(on.matrixWorld).applyMatrix4(inv)
}
/** (item 1929) shaken off someone come in out of it with nothing over them (GuestBar3D's, their head's middle in the world): `n` drops flung out from
 * round it, `hard` how hard (0..1); set while the rain's drawn */
export const FLUNG: { at: ((p: THREE.Vector3, n: number, hard: number) => void) | null } = { at: null }
/** (item 1821) whether a foot there is down out before the shop: the earth, the gravel, the door's steps, from the door's own line out */
// (item 1976: or out of the back door: its landing, its steps, the yard)
const outThere = (x: number, y: number, z: number) =>
  ((z > DOOR_ZONE.line && z < SHELTER.z) || (z < GROUND.back + 0.1 && z > GROUND.ground[1])) && x > SHELTER.x[0] && x < SHELTER.x[1] && y > SHELTER.y[0] && y < SHELTER.y[1]
/** whether that place on the ground (the doorway's frame, `g`'s) is in a puddle's water: its own rings there; `at` to work in */
function inPuddle(g: THREE.Object3D, at: THREE.Vector3, pools: typeof WATER_GROUND.water, x: number, z: number) {
  const p = g.localToWorld(at.set(x, GROUND_Y, z)).applyMatrix4(WATER_GROUND.inv)
  return inWater(pools, p.x, p.z)
}

/** (item 1929) the wet over the umbrellas up out there, one draw for them all: a copy of a canopy's own cloth over each (`film.kasas`, set each frame by
 * the rain); its shape's in their model */
type KasaWet = { kasas: THREE.InstancedMesh | null }
const KasaFilm = memo(function KasaFilm({ film }: { film: KasaWet }) {
  const { canopy } = useKasa()
  const mesh = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.index = canopy.index
    for (const k of ['position', 'color']) g.setAttribute(k, canopy.getAttribute(k))
    g.setAttribute('wet', new THREE.InstancedBufferAttribute(new Float32Array(3 * FILM_KASAS), 3).setUsage(THREE.DynamicDrawUsage))
    const m = new THREE.InstancedMesh(g, canopyFilm(OPEN_R), FILM_KASAS)
    m.name = 'rain-film-canopies'
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    m.frustumCulled = false
    m.raycast = () => {}
    m.renderOrder = 2
    m.count = 0
    m.visible = false
    m.userData.noWorld = true
    return m
  }, [canopy])
  useEffect(() => {
    const warm = new THREE.InstancedMesh(mesh.geometry, mesh.material, 1)
    warmLater(warm)
    film.kasas = mesh
    return () => { film.kasas = null; mesh.dispose(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose() }
  }, [mesh, film])
  return <primitive object={mesh} />
})

export const DoorRain = memo(function DoorRain() {
  const made = useMemo(() => {
    const ALL = SPLASHES + LANDS
    const streaks = new THREE.InstancedMesh(STREAK_GEO, STREAK_MAT, STREAK_POOL)
    const lamplit = new THREE.InstancedMesh(STREAK_GEO, LAMP_MAT, LAMP_STREAKS)
    // (the drops falling, and one gathering at each place)
    const drops = new THREE.InstancedMesh(DROP_GEO, STREAK_MAT, DROPS + RIM_DROPS + COLS.length)
    const splashes = new THREE.InstancedMesh(SPLASH_GEO, SPLASH_MAT, ALL)
    for (const m of [streaks, lamplit, drops, splashes]) {
      if (m === drops) m.frustumCulled = false; else m.boundingSphere = m === lamplit ? new THREE.Sphere() : BOTH
      m.visible = false
      m.raycast = () => {}
      m.renderOrder = 3
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    }
    const black = new THREE.Color(0, 0, 0)
    for (let i = 0; i < ALL; i++) splashes.setColorAt(i, black)
    // (the streaks: each its place, where it ends and its own pace a little; the drips' places: when the next drop starts to gather, how far
    // it's gathered (-1 none); the drops falling: from which, their height and speed; the splashes: where, how high, how big, how far through)
    // (item 1976: each side of the house its own, as many as its ground's big, made as the first shower starts: raise)
    const sides: Side[] = [false, true].map((yard) => ({ yard, st: [], many: 0, seen: true, near: 1, bounds: new THREE.Sphere() }))
    const cl = COLS.map(() => ({ next: rnd(0, 1.2), bead: -1, beadS: BEAD_S }))
    const dr = Array.from({ length: DROPS }, () => ({ col: -1, y: 0, v: 0 }))
    // (item 1821: those off the umbrellas' rims; the umbrellas up, in this frame: `caps`, as many of them as `up`)
    const rim: Loose[] = Array.from({ length: RIM_DROPS }, () => ({ on: false, x: 0, y: 0, z: 0, v: 0, vx: 0, vz: 0, wide: 0.75, ring: 1.2, floor: GROUND_Y }))
    const caps: Canopy[] = []
    // (item 1929: and those out there in a raincoat, or in nothing)
    const heads: (Canopy & { on: Rained })[] = []
    // (the drips' first, then the streaks' own; `next`: the next of those to use)
    const sp = Array.from({ length: ALL }, () => ({ x: 0, y: 0, z: 0, r: 1, t: 1 }))
    // (where the drops end: measured as a shower starts and again while it rains, a place a frame (`landing`: the next one, all done at
    // COLS.length), onto `targets`)
    // (item 1929: the wet over what stands there, and over the umbrellas (KasaFilm); the rain heard on them, and how long till it's listened to again)
    const film = new ThingFilm(THINGS.map((t) => t.on)), wet: KasaWet = { kasas: null }
    return { streaks, lamplit, drops, splashes, sides, cl, dr, sp, rim, caps, heads, film, wet, hear: 0, overAgain: 0, looked: false, tries: 0, laying: THINGS.length, inv: new THREE.Matrix4(), m4: new THREE.Matrix4(), col: new THREE.Color(), sky: '', landing: COLS.length, landAgain: 0, targets: [] as THREE.Object3D[], shear: new THREE.Matrix4(), next: 0, at: new THREE.Vector3(), heel: new THREE.Vector3(), back: new THREE.Vector3() }
  }, [])
  /** (item 1976) the ground as it is now, and each side's streaks as many as that takes */
  const raise = (g: THREE.Object3D) => {
    layOut(g)
    const size = groundSizes(GROUND)
    for (const q of made.sides) {
      const b = q.yard ? GROUND.yard : GROUND.front
      q.many = b ? streaksOver(q.yard ? size.yard : size.front) : 0
      if (b) boundsOf(b, q.yard ? GROUND_Y + LAMP_RAIN.top : TOP, q.bounds)
      for (const n = Math.ceil(q.many * (1 + GUST_MORE)); q.st.length < n;) {
        const s: Streak = { x: 0, y: 0, z: 0, v: rnd(0.85, 1.15), floor: GROUND_Y, land: 0, on: 0 }
        spot(s, q.yard); s.y = rnd(s.floor, topAt(s.x, s.z)); q.st.push(s)
      }
    }
    BOTH.copy(made.sides[0].bounds)
    if (made.sides[1].many) BOTH.union(made.sides[1].bounds)
    if (LAMP) made.lamplit.boundingSphere!.set(LAMP, LAMP_RAIN.far + 0.4)
  }
  const group = useRef<THREE.Group>(null)
  useEffect(() => {
    warmLater(new THREE.Mesh(made.film.geometry, made.film.mesh.material))
    return () => { rainPatter.stop(); for (const m of [made.streaks, made.lamplit, made.drops, made.splashes, made.film]) m.dispose() }
  }, [made])
  // (item 1821: a foot down out there on wet ground: no dust off it; while it rains on it (not under the eave), a ring where it came down (a
  // puddle's water has its own: ground.tsx's) and a drop or a few hopping up behind it, fanned out; less at a walk than at a run)
  useEffect(() => {
    WET_STEP.at = (heel, backX, backZ, run) => {
      const g = group.current, k = RAIN_NOW.k
      if (!g || raisesDust(k, GROUND_WET.k)) return false
      const p = made.heel.copy(heel).applyMatrix4(made.inv.copy(g.matrixWorld).invert())
      if (!outThere(p.x, p.y, p.z)) return false
      if (!WET_STEP.falls || !inArea(p.x, p.z) || !(p.z > BEHIND ? rainedOn(p.x, p.z) : outInIt(p.x, p.y, p.z))) return true
      const n = stepDrops(k, run), b = made.back.set(backX, 0, backZ).transformDirection(made.inv)
      // (item 1976: on the back door's steps, on the tread)
      const tread = p.y > GROUND_Y + 0.06
      if (tread || !inPuddle(g, made.at, WATER_GROUND.water, p.x, p.z)) ringAt(made.sp, p.x, tread ? p.y : GROUND_Y + 0.0155, p.z, stepRing(k, run))
      for (let i = 0; i < n; i++) {
        const out = rnd(0.4, 0.8), side = (n > 1 ? (2 * i) / (n - 1) - 1 : rnd(-0.5, 0.5)) * rnd(0.4, 0.7)
        letGo(made.rim, p.x, p.y, p.z, -stepHop(k, run) * rnd(0.75, 1.1), b.x * out - b.z * side, b.z * out + b.x * side, 1.3, 0.6)
      }
      return true
    }
    return () => { WET_STEP.at = null; WET_STEP.falls = false }
  }, [made])
  // (item 1929: the drops flung off someone shaking it off under the eave, out from round their head, up a little and down on the step)
  useEffect(() => {
    FLUNG.at = (p, n, hard) => {
      const g = group.current
      if (!g) return
      const c = made.heel.copy(p).applyMatrix4(made.inv.copy(g.matrixWorld).invert())
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, out = (0.7 + 0.9 * Math.random()) * (0.5 + 0.5 * hard)
        letGo(made.rim, c.x + 0.2 * Math.cos(a), c.y + rnd(-0.16, 0.12), c.z + 0.2 * Math.sin(a), -rnd(0.2, 1.3) * hard, Math.cos(a) * out, Math.sin(a) * out, rnd(0.9, 1.4), 0, c.y - 0.75)
      }
    }
    return () => { FLUNG.at = null }
  }, [made])
  useFrame(({ camera }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), k = RAIN_NOW.k
    const { streaks, lamplit, drops, splashes, sides, cl, dr, sp, rim, caps, heads, m4, col } = made
    // (the streaks while it rains; the drips while there's water to come off the roof, a while after it's stopped as well)
    const on = k > 0.02, runs = RAIN_NOW.left > 0.02
    WET_STEP.falls = on
    // (what's under each place: looked for as a shower starts and every LAND_AGAIN s while it rains, one place a frame)
    const g = group.current
    if (on && g?.parent) {
      made.landAgain -= dt
      if (made.landAgain <= 0 && made.landing >= COLS.length) { made.landAgain = LAND_AGAIN; landTargets(g.parent, g, made.targets); made.landing = 0 }
      if (made.landing < COLS.length) {
        landOf(COLS[made.landing++], g, made.targets)
        if (made.landing >= COLS.length) made.targets.length = 0
      }
    } else if (made.landAgain !== 0 || made.landing < COLS.length) { made.landAgain = 0; made.landing = COLS.length; made.targets.length = 0 }
    // (item 1929: the same for what's out there seen from above, a piece a frame: as a shower starts, and every LAND_AGAIN s while it rains)
    if (on && g) {
      made.overAgain -= dt
      if (made.overAgain <= 0 && made.laying >= THINGS.length) {
        // (item 1976: and once the yard's laid, raining as the page loads; what isn't there yet looked for a few times more)
        const first = !made.looked || (!GROUND.yard && !!YARD_PLACE.plan)
        if (first) { raise(g); made.tries = 0 }
        if (first || FOUND.some((o) => (o ? !o.parent : made.tries < 4))) { made.looked = true; made.tries++; findThings(g) }
        made.overAgain = LAND_AGAIN; made.laying = 0
      }
      // (only what's not as it was)
      if (made.laying < THINGS.length) { const i = made.laying++; if (!STOOD[i].length || !stillThere(i)) measureThing(i, g, made.film) }
    } else { made.overAgain = 0; made.looked = false }
    wetLook(made.film, on ? k : 0, dt, g)
    const sky = typeof document === 'undefined' ? 'day' : document.documentElement.dataset.sky ?? 'day'
    if (sky !== made.sky) { made.sky = sky; STREAK_MAT.color.set(RAIN_TINT[sky] ?? RAIN_TINT.day); FILM.uGlint.value.set(GLINT[sky] ?? GLINT.day) }
    if (made.wet.kasas && !KASAS_UP.length) made.wet.kasas.visible = false
    let anySplash = false, anyDrop = false
    for (let i = 0; i < sp.length; i++) if (sp[i].t < 1) { anySplash = true; break }
    for (let i = 0; i < DROPS; i++) if (dr[i].col >= 0) { anyDrop = true; break }
    for (let i = 0; i < RIM_DROPS && !anyDrop; i++) if (rim[i].on) anyDrop = true
    streaks.visible = on
    if (!on) lamplit.visible = false
    drops.visible = on || runs || anyDrop
    splashes.visible = on || anySplash
    if (!on) rainPatter.stop()
    if (!on && !runs && !anySplash && !anyDrop) return
    STREAK_MAT.opacity = streakLit(k)
    // (the streaks: as many shown as it's raining hard; each falling, and from the top again, somewhere new, once it's reached the ground or
    // the roof's tiles)
    // (item 1686: in a typhoon's wind each leant over the way it's blowing, its foot where it lands and its top back up the wind, falling
    // along that line, more of them and faster in a gust; any other day straight down as ever)
    const gust = WIND_NOW.gust, slant = WIND_NOW.dir * SLANT * WIND_NOW.k
    // (item 1821: each as long, as thick and as quick as the rain is hard)
    const share = streakShare(k) * (1 + GUST_MORE * gust), fall = FALL * streakPace(k) * (1 + GUST_FALL * gust)
    const sh = made.shear, long = streakLong(k), wide = streakWide(k), land = landSize(k), pools = WATER_GROUND.water
    // (a streak's top leant back up the wind: its points carried across by `slant` a unit up)
    sh.set(wide, -slant * long, 0, 0, 0, long, 0, 0, 0, 0, wide, 0, 0, 0, 0, 1)
    // (item 1976: which side of the house's ground the camera sees, and which it's on)
    if (g) {
      VIEW.setFromProjectionMatrix(VIEW_M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      const at = made.at.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(made.inv.copy(g.matrixWorld).invert())
      for (const q of sides) {
        q.seen = q.many > 0 && VIEW.intersectsSphere(VIEW_S.copy(q.bounds).applyMatrix4(g.matrixWorld))
        const to = at.z < BEHIND === q.yard ? 1 : FAR_SIDE
        q.near = q.near < to ? Math.min(to, q.near + dt) : Math.max(to, q.near - dt)
      }
      streaks.boundingSphere = splashes.boundingSphere = sides[0].seen === sides[1].seen ? BOTH : sides[sides[0].seen ? 0 : 1].bounds
    }
    // (item 1929: what's out there: as wet as it's raining, dripping off its low edges the more of it the rain's on, a while on after it's stopped)
    for (let i = 0; i < THINGS.length; i++) {
      const run = RUNS[i]
      run.wet = on && k > run.wet ? Math.min(k, run.wet + dt / THING_WET) : Math.max(on ? k : 0, run.wet - dt / THING_DRY)
      if (run.wet <= 0.02 || !run.eaves.length) continue
      for (let c = come(runsOf(THINGS[i].on, run.area, run.wet), dt); c > 0; c--) {
        const e = run.eaves[Math.floor(Math.random() * run.eaves.length)]
        letGo(rim, e.x + rnd(-0.015, 0.015), e.y - DROP_H * 0.42, e.z + rnd(-0.015, 0.015), 0.3, 0, 0, 0.8, 1, under(e.x, e.y, e.z))
      }
    }
    // (item 1821: the umbrellas up out there, in this frame; each as wet as the rain it's in, dripping off its rim the more of it there is, and
    // a few seconds on once it's in under the eave)
    let up = 0, out = 0, wn = 0
    const wets = made.wet.kasas
    if (g && KASAS_UP.length) {
      const now = performance.now(), inv = made.inv.copy(g.matrixWorld).invert(), e = inv.elements, unit = Math.hypot(e[0], e[1], e[2])
      for (let q = KASAS_UP.length - 1; q >= 0; q--) {
        const u = KASAS_UP[q]
        if (now - u.at > KASA_GONE) { KASAS_UP.splice(q, 1); continue }
        const c = (caps[up] ??= { x: 0, y: 0, z: 0, r: 0, drop: 0 }), p = made.at.set(u.x, u.y, u.z).applyMatrix4(inv)
        c.x = p.x; c.y = p.y; c.z = p.z; c.r = u.r * unit; c.drop = u.drop * unit
        // (item 1929: leant over as it's held: which way its shaft goes up)
        const w = u.on.matrixWorld.elements, lean = made.back.set(w[4], w[5], w[6]).transformDirection(inv)
        c.ax = lean.x; c.az = lean.z
        up++
        const away = outInIt(c.x, c.y, c.z)
        u.wet = away && k > u.wet ? Math.min(k, u.wet + dt / CANOPY_WET) : Math.max(away ? k : 0, u.wet - dt / CANOPY_DRY)
        // (item 1929: its cloth wet through in a few steps out in it, and wet till it's put up)
        if (away && on) u.look = Math.max(u.look, Math.min(soakedBy(k), u.look + (dt * soakedBy(k)) / CLOTH_WET))
        if (wets && wn < FILM_KASAS && u.look > 0.01) {
          wets.setMatrixAt(wn, m4.multiplyMatrices(inv, u.on.matrixWorld))
          ;(wets.geometry.attributes.wet as THREE.InstancedBufferAttribute).setXYZ(wn++, u.look, (u.on.id % 97) * 1.37, u.fade)
        }
        if (Math.random() >= rimDrips(u.wet) * dt) continue
        // (item 1929: down its ribs and off their tips, a string of drops at each: of two of them the lower, so leant over it's off its low side)
        const a = ribTip(u.on, Math.floor(Math.random() * RIBS), inv, made.at), b = ribTip(u.on, Math.floor(Math.random() * RIBS), inv, made.heel), low = a.y <= b.y ? a : b
        if (low.z < RIM_Z && low.z > BEHIND) continue
        letGo(rim, low.x, low.y - DROP_H * 0.42, low.z, 0.3)
      }
    }
    if (wets) {
      wets.visible = wn > 0; wets.count = wn
      if (wn) { wets.instanceMatrix.needsUpdate = true; wets.geometry.attributes.wet.needsUpdate = true }
    }
    // (item 1929: and whoever's out in it with a raincoat on, or nothing: their heads and shoulders, for it to come down on; off the coat, and out of the
    // hair of one with nothing, it drips as well)
    if (g && HEADS_OUT.length) {
      const now = performance.now(), inv = made.inv.copy(g.matrixWorld).invert(), e = inv.elements, unit = Math.hypot(e[0], e[1], e[2])
      for (let q = HEADS_OUT.length - 1; q >= 0; q--) {
        const u = HEADS_OUT[q]
        if (now - u.at > KASA_GONE) { HEADS_OUT.splice(q, 1); continue }
        const p = made.at.set(u.x, u.y, u.z).applyMatrix4(inv), r = u.r * unit
        const away = p.z < SHELTER.z && (p.z > EAVE.z - 0.1 || (p.z < BEHIND && outInIt(p.x, p.y, p.z))) && p.y > SHELTER.y[0] && p.y < SHELTER.y[1] + 1.6
        u.wet = away && k > u.wet ? Math.min(k, u.wet + dt / CANOPY_WET) : Math.max(away ? k : 0, u.wet - dt / CANOPY_DRY)
        if (!away) continue
        const c = (heads[out] ??= { x: 0, y: 0, z: 0, r: 0, drop: 0, on: 'bare' })
        c.x = p.x; c.y = p.y; c.z = p.z; c.r = r; c.drop = u.drop * unit; c.on = u.vinyl ? 'vinyl' : 'bare'
        out++
        for (let n = come(runsOf(c.on, Math.PI * r * r, u.wet), dt); n > 0; n--) {
          const a = Math.random() * Math.PI * 2, d = r * (u.vinyl ? 1.02 : 0.9)
          letGo(rim, c.x + Math.sin(a) * d, c.y - c.drop * rnd(0.55, 1), c.z + Math.cos(a) * d, 0.2, 0, 0, 0.7, 0.8)
        }
      }
    }
    // (item 1929: heard on them, close by: the nearest of each kind out in it; in the shop only what comes in by the door)
    made.hear -= dt
    if (on && g && made.hear <= 0) {
      made.hear = HEAR_S
      camera.getWorldPosition(EAR).applyMatrix4(made.inv.copy(g.matrixWorld).invert())
      for (const q of NEAREST) q.loud = 0
      for (let i = 0; i < THINGS.length; i++) { const e = RUNS[i].eaves; if (e.length) { const q = e[e.length >> 1]; nearer(THINGS[i].on, k, q.x, q.y, q.z) } }
      for (let j = 0; j < up; j++) { const c = caps[j]; if (outInIt(c.x, c.y, c.z)) nearer('cloth', k, c.x, c.y, c.z) }
      for (let j = 0; j < out; j++) if (heads[j].on === 'vinyl') nearer('vinyl', k, heads[j].x, heads[j].y, heads[j].z)
      for (const q of NEAREST) rainPatter.set(q.on, q.loud, q.loud > 0 ? heard(HEARD.set(q.x, q.y, q.z).applyMatrix4(g.matrixWorld)).pan : 0)
    }
    // (item 1976: those in the street lamp's light drawn brighter, as it is)
    const lamp = sides[1].seen && BIN_LIT.k > 0.02 ? LAMP : null
    if (lamp) { LAMP_MAT.color.copy(STREAK_MAT.color).lerp(LAMP_WHITE, BIN_LIT.k); LAMP_MAT.opacity = Math.min(1, STREAK_MAT.opacity * (1 + 0.9 * BIN_LIT.k)) }
    let w = 0, lw = 0
    for (const q of sides) {
      if (!q.seen) continue
      const n = Math.min(q.st.length, STREAK_POOL - w, Math.round(q.many * share * q.near))
      for (let i = 0; i < n; i++) {
        const s = q.st[i]
        s.y -= fall * s.v * dt
        // (item 1821: onto an umbrella: none of it past its cloth, a small splash on it now and then)
        for (let j = 0; j < up; j++) {
          const h = canopyOver(caps[j], s.x, s.z)
          if (h === null || s.y >= h) continue
          // (item 1929: hopping crisply off its taut cloth)
          if (s.y > h - 0.4) hits(made, 'cloth', s.x, h, s.z, k)
          const over = Math.min(0.3, h - s.y)
          spot(s, q.yard); s.y = fromAt(s) - over
          break
        }
        // (item 1929: onto someone with no umbrella: low off their raincoat, into them if they've nothing)
        for (let j = 0; j < out; j++) {
          const h = overThem(heads[j], s.x, s.z)
          if (h === null || s.y >= h) continue
          if (s.y > h - 0.4) hits(made, heads[j].on, s.x, h, s.z, k)
          const over = Math.min(0.3, h - s.y)
          spot(s, q.yard); s.y = fromAt(s) - over
          break
        }
        if (s.y < s.floor) {
          // (item 1929: onto a bin's lid, the menu board, the stone lantern)
          if (s.on) hits(made, THINGS[s.on - 1].on, s.land, s.floor, s.z, k)
          // (item 1821: down on open ground, some leave a splash; none in a puddle's water (the floor's frame), its own rings there)
          else if (g && s.floor === GROUND_Y && Math.random() < LAND_ODDS && !inPuddle(g, made.at, pools, s.land, s.z))
            plop(made, s.land, GROUND_Y + 0.0155, s.z, land * rnd(0.7, 1.3))
          const over = s.floor - s.y
          spot(s, q.yard); s.y = fromAt(s) - over
        }
        s.x = s.land - slant * (s.y - s.floor)
        if (s.x < GROUND.ground[0] || s.x > GROUND.ground[2]) continue
        m4.copy(sh); m4.elements[12] = s.x; m4.elements[13] = s.y; m4.elements[14] = s.z
        if (lamp && q.yard && lw < LAMP_STREAKS && litByLamp(s.x - lamp.x, s.y - lamp.y, s.z - lamp.z, (s.v - 0.85) / 0.3)) lamplit.setMatrixAt(lw++, m4)
        else streaks.setMatrixAt(w++, m4)
      }
    }
    lamplit.visible = lw > 0
    lamplit.count = lw
    lamplit.instanceMatrix.clearUpdateRanges()
    if (lw) { lamplit.instanceMatrix.addUpdateRange(0, lw * 16); lamplit.instanceMatrix.needsUpdate = true }
    streaks.count = w
    // (only what's drawn of them sent)
    streaks.instanceMatrix.clearUpdateRanges()
    if (w) { streaks.instanceMatrix.addUpdateRange(0, w * 16); streaks.instanceMatrix.needsUpdate = true }
    // (the drips: at each place a drop gathers after a while (the more water comes there and the harder the rain, the sooner), swelling on
    // the edge, short and round; then lets go and falls, drawn out the faster it goes, and splashes where it lands)
    let dn = 0
    for (let c = 0; c < COLS.length; c++) {
      const q = cl[c], at = COLS[c]
      if (q.bead < 0) {
        if (!runs) continue
        q.next -= dt
        if (q.next > 0) continue
        const gap = dripGap(RAIN_NOW.left, at.share, Math.random())
        q.beadS = Math.min(BEAD_S, 0.7 * gap); q.next = gap - q.beadS; q.bead = 0
      }
      q.bead += dt / q.beadS
      if (q.bead >= 1) {
        q.bead = -1
        for (let i = 0; i < DROPS; i++) if (dr[i].col < 0) { const d = dr[i]; d.col = c; d.y = at.y - DROP_H * 0.42; d.v = 0.4; break }
        continue
      }
      // (gathering: hung from the edge, filling out, a little quiver as it's about to go)
      const g = q.bead * q.bead, sx = 0.75 + 0.55 * g + 0.06 * Math.sin(q.bead * 40) * g, sy = 0.14 + 0.28 * g
      m4.makeScale(sx, sy, sx).setPosition(at.x, at.y - DROP_H * sy, at.z)
      drops.setMatrixAt(dn++, m4)
    }
    for (let i = 0; i < DROPS; i++) {
      const d = dr[i]
      if (d.col < 0) continue
      const at = COLS[d.col]
      d.v += GRAVITY * dt
      d.y -= d.v * dt
      if (d.y <= at.land) {
        d.col = -1
        // (into the bamboo's leaves, off what's not flat: gone)
        if (at.ends === QUIET) continue
        // (on the gravel's stepping stones' tops, as before; on anything else just over it, and smaller)
        const ground = at.ends === ON_GROUND
        ringAt(sp, at.x + rnd(-0.01, 0.01), ground ? GROUND_Y + 0.0155 : at.land + 0.006, at.z + rnd(-0.01, 0.01), ground ? 1 : 0.6)
        continue
      }
      // (falling: drawn out with its speed, a little narrower)
      const sy = Math.min(1.5, 0.42 + 0.09 * d.v)
      m4.makeScale(0.85, sy, 0.85).setPosition(at.x, d.y, at.z)
      drops.setMatrixAt(dn++, m4)
    }
    for (let i = 0; i < RIM_DROPS; i++) {
      const d = rim[i]
      if (!d.on) continue
      d.v += GRAVITY * dt
      d.x += d.vx * dt; d.y -= d.v * dt; d.z += d.vz * dt
      // (item 1929: or down on what it hopped off, or on a lower part of what it ran off)
      if (d.v > 0 && d.y <= d.floor) {
        d.on = false
        if (d.floor > GROUND_Y) { if (d.ring > 0) plop(made, d.x, d.floor + 0.012, d.z, 0.6 * d.ring) }
        else if (d.ring > 0 && g && inArea(d.x, d.z) && !inPuddle(g, made.at, pools, d.x, d.z)) plop(made, d.x, GROUND_Y + 0.0155, d.z, d.ring)
        continue
      }
      // (item 1929: a bead hopping up off something, rounder)
      const sy = d.ring > 0 ? Math.min(1.2, 0.36 + 0.09 * Math.abs(d.v)) : 0.2 + 0.05 * Math.abs(d.v)
      m4.makeScale(d.wide, sy, d.wide).setPosition(d.x, d.y, d.z)
      drops.setMatrixAt(dn++, m4)
    }
    drops.count = dn
    drops.instanceMatrix.needsUpdate = true
    // (the splashes spreading out, fading: only those there are drawn (item 1821))
    let sn = 0
    for (let i = 0; i < sp.length; i++) {
      const s = sp[i], drip = i < SPLASHES
      if (s.t >= 1) continue
      s.t = Math.min(1, s.t + dt / (drip ? SPLASH_S : LAND_S))
      // (as the puddles' rings: spreading out to some 8 cm across, easing off, fading as they go; dimmer than the flat white was; a streak's
      // smaller and quicker)
      const r = (drip ? 0.01 + 0.075 * (1 - (1 - s.t) ** 2) : 0.006 + LAND_SPREAD * (1 - (1 - s.t) ** 2)) * s.r, a = (1 - s.t) * (1 - s.t) * (drip ? 0.42 : 0.5)
      // (over the stepping stones' tops (1.2 cm over the gravel; item 1401: 4 mm over the ground, one on a stone's edge was cut off under it) and
      // the stone lantern's light on them (stoneLantern.tsx), drawn before the rain)
      m4.makeScale(r, 1, r).setPosition(s.x, s.y, s.z)
      splashes.setMatrixAt(sn, m4)
      splashes.setColorAt(sn++, col.setScalar(a))
    }
    splashes.count = sn
    const lit = splashes.instanceColor
    splashes.instanceMatrix.clearUpdateRanges(); lit?.clearUpdateRanges()
    if (sn) {
      splashes.instanceMatrix.addUpdateRange(0, sn * 16); splashes.instanceMatrix.needsUpdate = true
      if (lit) { lit.addUpdateRange(0, sn * 3); lit.needsUpdate = true }
    }
  })
  return (
    <group name="door-rain" ref={group}>
      <primitive object={made.streaks} />
      <primitive object={made.lamplit} />
      <primitive object={made.drops} />
      <primitive object={made.splashes} />
      <primitive object={made.film.mesh} />
      <Suspense fallback={null}><KasaFilm film={made.wet} /></Suspense>
    </group>
  )
})
