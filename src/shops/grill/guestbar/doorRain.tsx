import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { warmLater } from '@/scene/render/Prewarm'
import { WET_STEP } from '@/scene/effects/DustPuffs'
import { BEAD_S, dripGap } from '@/game/world/roofRain'
import {
  CANOPY_DRY, CANOPY_WET, LAND_ODDS, STREAKS, canopyOver, landSize, raisesDust, rimDrips, stepDrops, stepHop, stepRing, streakLit, streakLong, streakPace, streakShare, streakWide,
  type Canopy,
} from '@/game/world/rainLook'
import { KASAS_UP } from '@/scene/people/rainGear3D'
import { inWater } from '@/game/world/puddles'
import { DOOR_ZONE } from '@/game/world/slideDoor'
import { SHELTER } from '@/game/staff/rainTrip'
import { RAIN_NOW, FACADE_DROP } from './shopFront'
import { GROUND_WET, STREET_PLAN, WATER_GROUND } from './ground'
import { BAMBOO_X, FLASHING_Z, frontDrips, roofTopAt } from './roofShape'
import { WIND_NOW } from './windNow'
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
const AREA = { x: [-5.6, 1.42] as const, z: [0.55, 1.74] as const, top: 3.3 - FACADE_DROP }
/** (item 1821) and the ground's corner beside the door's bamboo, rounded (item 1002's; ground.tsx's STREET_PLAN): its middle, and how far out
 * from that the rain comes down, as far in from the edge as the area is: past it a streak fell by the earth and its splash hung over nothing */
const CORNER = { x: 1.48 - STREET_PLAN.earthRound, z: 1.8 - STREET_PLAN.earthRound, r: STREET_PLAN.earthRound - 0.06 } as const
const inArea = (x: number, z: number) =>
  x > AREA.x[0] && x < AREA.x[1] && z < AREA.z[1] && (x < CORNER.x || z < CORNER.z || (x - CORNER.x) ** 2 + (z - CORNER.z) ** 2 < CORNER.r ** 2)
/** (the streaks: rainLook's STREAKS, item 1611: over the roof's tiles as over the ground, as many to a square metre) */
const DROPS = 40, SPLASHES = 48
/** (item 1821) the drops off the umbrellas' rims and off the walkers' heels, the most of them in the air at once (in the drips' mesh); how far out from
 * the door a rim's are let fall (nearer, it's the steps under them: no ring there); how long after an umbrella was last drawn up it's gone (ms) */
const RIM_DROPS = 64, RIM_Z = 0.95, KASA_GONE = 250
/** (item 1821) the streaks' own splashes besides the drips', the most of them at once (in the drips' mesh: no draw more), and how long one lasts
 * (s) and how far it spreads (the bar's units: some 7 cm across), quick and small beside a drip's */
const LANDS = 560, LAND_S = 0.3, LAND_SPREAD = 0.034
/** (item 1686) a typhoon's rain: driven across by its wind, the streaks leant over as they fall (SLANT: how far across for a unit down in the
 * hardest gust, as much less as the wind is: between its gusts game/world/weather's WIND_BASE of it), half as many again as the hardest
 * rain's in a gust (GUST_MORE more of them, the pool made that much bigger: no draw more, the one instanced mesh's count), falling faster in
 * it (GUST_FALL more). Only what's over the strip before the shop is drawn (item 1159's red box): one blown in from past its end shows as it
 * comes over it */
const SLANT = 0.85, GUST_MORE = 0.5, GUST_FALL = 0.35
const STREAK_POOL = Math.ceil(STREAKS * (1 + GUST_MORE))
/** (item 1821: up to a thousand and more copies on the move) the whole strip they fall over, this group's units, set as the streaks' and the
 * splashes' own bounds for the camera to cull them by: always the same strip. (Left never culled, their copies' sphere was worked out afresh
 * every frame as they moved: scene/render/materialNormalize's copiesSphere) */
const STRIP = new THREE.Sphere(new THREE.Vector3((AREA.x[0] + AREA.x[1]) / 2, (GROUND_Y + AREA.top) / 2, 1.1), Math.hypot((AREA.x[1] - AREA.x[0]) / 2, (AREA.top - GROUND_Y) / 2, 0.8) + 0.3)
/** the roof under the rain: from in front of the band's foot rail out to its edge's end tiles (in front of those, the eave's edge: no streak
 * ends there, as before) */
const ROOF_Z = [FLASHING_Z, 1.05] as const
/** how high a streak starts over a place along the front: over the way in, from over the eave as before; along the low front to its left
 * (the store's and the kitchen's, a stone base and no more: seen from over the street, a streak from 3 m up stood over the room inside and
 * out past the ground's end into nothing), from 1.2 m up; and from the gravel's left end in, not over the bare earth past it. (Item 1297:
 * the low front from the eave's end on, the front no longer over it there: it began 0.3 past the eave's end while the front ran on 0.58
 * past its post, over the low front) */
const topAt = (x: number) => (x < EAVE.x[0] - 0.04 ? GROUND_Y + 1.2 : AREA.top)
type Streak = { x: number; y: number; z: number; v: number; floor: number; land: number }
/** a streak's place in the area (x, z) and where it ends (`floor`): the ground; over the eave its roof's tiles (item 1611: it was kept out of
 * the eave's whole column), not its edge; none in the door's bamboo (as far out as it reaches, 1.36: say 1.4). As many to a square metre
 * everywhere (picked from the roof's back to the area's front, those behind the area's front edge kept only over the roof) */
function spot(s: Streak) {
  for (let k = 0; k < 24; k++) {
    const x = rnd(AREA.x[0], AREA.x[1]), eave = x > EAVE.x[0] - 0.04 && x < EAVE.x[1] + 0.04
    const z = rnd(ROOF_Z[0], AREA.z[1])
    if (!eave && z < AREA.z[0]) continue
    if (x > BAMBOO_X[0] && x < BAMBOO_X[1] && z < 1.4) continue
    if (eave && z < EAVE.z + 0.06) {
      const top = z < ROOF_Z[1] ? roofTopAt(x, z) : null
      if (top === null) continue
      s.x = s.land = x; s.z = z; s.floor = top - FACADE_DROP
      return
    }
    if (!inArea(x, z)) continue
    s.x = s.land = x; s.z = z; s.floor = GROUND_Y
    return
  }
  s.x = s.land = AREA.x[0] + 0.3; s.z = AREA.z[1] - 0.1; s.floor = GROUND_Y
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
  // (a ring only where its middle lands on what's flat and faces up, not among the bamboo's leaves (cards cut out by their picture:
  // BarFurnish's toonOf; the other materials' alphaTest is materialNormalize's 0.002))
  const mat = (top.object as THREE.Mesh).material as THREE.Material
  const leaf = mat.alphaTest >= 0.1 || /Lea(f|ves)/.test(top.object.name) || /Cutout|Lea(f|ves)/.test(mat.name)
  const up = top.face ? LAND_UP.copy(top.face.normal).applyMatrix3(LAND_N.getNormalMatrix(top.object.matrixWorld)).normalize().y : 0
  c.ends = mid && !leaf && up > 0.85 ? ON_FLAT : QUIET
}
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
type Loose = { on: boolean; x: number; y: number; z: number; v: number; vx: number; vz: number; wide: number; ring: number }
function letGo(rim: Loose[], x: number, y: number, z: number, v: number, vx = 0, vz = 0, wide = 0.75, ring = 1.2) {
  for (let i = 0; i < RIM_DROPS; i++) if (!rim[i].on) {
    const d = rim[i]
    d.on = true; d.x = x; d.y = y; d.z = z; d.v = v; d.vx = vx; d.vz = vz; d.wide = wide; d.ring = ring
    return
  }
}
/** (item 1821) whether a foot there is down out before the shop: the earth, the gravel, the door's steps, from the door's own line out */
const outThere = (x: number, y: number, z: number) =>
  z > DOOR_ZONE.line && z < SHELTER.z && x > SHELTER.x[0] && x < SHELTER.x[1] && y > SHELTER.y[0] && y < SHELTER.y[1]
/** whether that place on the ground (the doorway's frame, `g`'s) is in a puddle's water: its own rings there; `at` to work in */
function inPuddle(g: THREE.Object3D, at: THREE.Vector3, pools: typeof WATER_GROUND.water, x: number, z: number) {
  const p = g.localToWorld(at.set(x, GROUND_Y, z)).applyMatrix4(WATER_GROUND.inv)
  return inWater(pools, p.x, p.z)
}

export const DoorRain = memo(function DoorRain() {
  const made = useMemo(() => {
    const ALL = SPLASHES + LANDS
    const streaks = new THREE.InstancedMesh(STREAK_GEO, STREAK_MAT, STREAK_POOL)
    // (the drops falling, and one gathering at each place)
    const drops = new THREE.InstancedMesh(DROP_GEO, STREAK_MAT, DROPS + RIM_DROPS + COLS.length)
    const splashes = new THREE.InstancedMesh(SPLASH_GEO, SPLASH_MAT, ALL)
    for (const m of [streaks, drops, splashes]) {
      if (m === drops) m.frustumCulled = false; else m.boundingSphere = STRIP
      m.visible = false
      m.raycast = () => {}
      m.renderOrder = 3
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    }
    const black = new THREE.Color(0, 0, 0)
    for (let i = 0; i < ALL; i++) splashes.setColorAt(i, black)
    // (the streaks: each its place, where it ends and its own pace a little; the drips' places: when the next drop starts to gather, how far
    // it's gathered (-1 none); the drops falling: from which, their height and speed; the splashes: where, how high, how big, how far through)
    const st = Array.from({ length: STREAK_POOL }, () => { const s: Streak = { x: 0, y: 0, z: 0, v: rnd(0.85, 1.15), floor: GROUND_Y, land: 0 }; spot(s); s.y = rnd(s.floor, topAt(s.x)); return s })
    const cl = COLS.map(() => ({ next: rnd(0, 1.2), bead: -1, beadS: BEAD_S }))
    const dr = Array.from({ length: DROPS }, () => ({ col: -1, y: 0, v: 0 }))
    // (item 1821: those off the umbrellas' rims; the umbrellas up, in this frame: `caps`, as many of them as `up`)
    const rim: Loose[] = Array.from({ length: RIM_DROPS }, () => ({ on: false, x: 0, y: 0, z: 0, v: 0, vx: 0, vz: 0, wide: 0.75, ring: 1.2 }))
    const caps: Canopy[] = []
    // (the drips' first, then the streaks' own; `next`: the next of those to use)
    const sp = Array.from({ length: ALL }, () => ({ x: 0, y: 0, z: 0, r: 1, t: 1 }))
    // (where the drops end: measured as a shower starts and again while it rains, a place a frame (`landing`: the next one, all done at
    // COLS.length), onto `targets`)
    return { streaks, drops, splashes, st, cl, dr, sp, rim, caps, inv: new THREE.Matrix4(), m4: new THREE.Matrix4(), col: new THREE.Color(), sky: '', landing: COLS.length, landAgain: 0, targets: [] as THREE.Object3D[], shear: new THREE.Matrix4(), next: 0, at: new THREE.Vector3(), heel: new THREE.Vector3(), back: new THREE.Vector3() }
  }, [])
  const group = useRef<THREE.Group>(null)
  useEffect(() => () => { for (const m of [made.streaks, made.drops, made.splashes]) m.dispose() }, [made])
  // (item 1821: a foot down out there on wet ground: no dust off it; while it rains on it (not under the eave), a ring where it came down (a
  // puddle's water has its own: ground.tsx's) and a drop or a few hopping up behind it, fanned out; less at a walk than at a run)
  useEffect(() => {
    WET_STEP.at = (heel, backX, backZ, run) => {
      const g = group.current, k = RAIN_NOW.k
      if (!g || raisesDust(k, GROUND_WET.k)) return false
      const p = made.heel.copy(heel).applyMatrix4(made.inv.copy(g.matrixWorld).invert())
      if (!outThere(p.x, p.y, p.z)) return false
      if (!WET_STEP.falls || !inArea(p.x, p.z) || p.z < AREA.z[0] || (p.z < EAVE.z && p.x > EAVE.x[0] && p.x < EAVE.x[1])) return true
      const n = stepDrops(k, run), b = made.back.set(backX, 0, backZ).transformDirection(made.inv)
      if (!inPuddle(g, made.at, WATER_GROUND.water, p.x, p.z)) ringAt(made.sp, p.x, GROUND_Y + 0.0155, p.z, stepRing(k, run))
      for (let i = 0; i < n; i++) {
        const out = rnd(0.4, 0.8), side = (n > 1 ? (2 * i) / (n - 1) - 1 : rnd(-0.5, 0.5)) * rnd(0.4, 0.7)
        letGo(made.rim, p.x, p.y, p.z, -stepHop(k, run) * rnd(0.75, 1.1), b.x * out - b.z * side, b.z * out + b.x * side, 1.3, 0.6)
      }
      return true
    }
    return () => { WET_STEP.at = null; WET_STEP.falls = false }
  }, [made])
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), k = RAIN_NOW.k
    const { streaks, drops, splashes, st, cl, dr, sp, rim, caps, m4, col } = made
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
    let anySplash = false, anyDrop = false
    for (let i = 0; i < sp.length; i++) if (sp[i].t < 1) { anySplash = true; break }
    for (let i = 0; i < DROPS; i++) if (dr[i].col >= 0) { anyDrop = true; break }
    for (let i = 0; i < RIM_DROPS && !anyDrop; i++) if (rim[i].on) anyDrop = true
    streaks.visible = on
    drops.visible = on || runs || anyDrop
    splashes.visible = on || anySplash
    if (!on && !runs && !anySplash && !anyDrop) return
    // (their colour as the sky is, set as it changes)
    const sky = typeof document === 'undefined' ? 'day' : document.documentElement.dataset.sky ?? 'day'
    if (sky !== made.sky) { made.sky = sky; STREAK_MAT.color.set(RAIN_TINT[sky] ?? RAIN_TINT.day) }
    STREAK_MAT.opacity = streakLit(k)
    // (the streaks: as many shown as it's raining hard; each falling, and from the top again, somewhere new, once it's reached the ground or
    // the roof's tiles)
    // (item 1686: in a typhoon's wind each leant over the way it's blowing, its foot where it lands and its top back up the wind, falling
    // along that line, more of them and faster in a gust; any other day straight down as ever)
    const gust = WIND_NOW.gust, slant = WIND_NOW.dir * SLANT * WIND_NOW.k
    // (item 1821: each as long, as thick and as quick as the rain is hard)
    const n = Math.min(STREAK_POOL, Math.round(STREAKS * streakShare(k) * (1 + GUST_MORE * gust))), fall = FALL * streakPace(k) * (1 + GUST_FALL * gust)
    const sh = made.shear, long = streakLong(k), wide = streakWide(k), land = landSize(k), pools = WATER_GROUND.water
    // (a streak's top leant back up the wind: its points carried across by `slant` a unit up)
    sh.set(wide, -slant * long, 0, 0, 0, long, 0, 0, 0, 0, wide, 0, 0, 0, 0, 1)
    // (item 1821: the umbrellas up out there, in this frame; each as wet as the rain it's in, dripping off its rim the more of it there is, and
    // a few seconds on once it's in under the eave)
    let up = 0
    if (g && KASAS_UP.length) {
      const now = performance.now(), inv = made.inv.copy(g.matrixWorld).invert(), e = inv.elements, unit = Math.hypot(e[0], e[1], e[2])
      for (let q = KASAS_UP.length - 1; q >= 0; q--) {
        const u = KASAS_UP[q]
        if (now - u.at > KASA_GONE) { KASAS_UP.splice(q, 1); continue }
        const c = (caps[up] ??= { x: 0, y: 0, z: 0, r: 0, drop: 0 }), p = made.at.set(u.x, u.y, u.z).applyMatrix4(inv)
        c.x = p.x; c.y = p.y; c.z = p.z; c.r = u.r * unit; c.drop = u.drop * unit
        up++
        const out = c.z > EAVE.z - 0.1 || c.x < EAVE.x[0] || c.x > EAVE.x[1]
        u.wet = out && k > u.wet ? Math.min(k, u.wet + dt / CANOPY_WET) : Math.max(out ? k : 0, u.wet - dt / CANOPY_DRY)
        if (Math.random() >= rimDrips(u.wet) * dt) continue
        const a = Math.random() * Math.PI * 2, x = c.x + Math.cos(a) * c.r, z = c.z + Math.sin(a) * c.r
        if (z < RIM_Z) continue
        letGo(rim, x, c.y - c.drop - DROP_H * 0.42, z, 0.3)
      }
    }
    for (let i = 0; i < n; i++) {
      const s = st[i]
      s.y -= fall * s.v * dt
      // (item 1821: onto an umbrella: none of it past its cloth, a small splash on it now and then)
      for (let j = 0; j < up; j++) {
        const h = canopyOver(caps[j], s.x, s.z)
        if (h === null || s.y >= h) continue
        if (s.y > h - 0.4 && Math.random() < LAND_ODDS) plop(made, s.x, h + 0.013, s.z, 0.5 * land)
        const over = Math.min(0.3, h - s.y)
        spot(s); s.y = topAt(s.x) - over
        break
      }
      if (s.y < s.floor) {
        // (item 1821: down on open ground, some leave a splash; none in a puddle's water (the floor's frame), its own rings there)
        if (g && s.floor === GROUND_Y && Math.random() < LAND_ODDS && !inPuddle(g, made.at, pools, s.land, s.z))
          plop(made, s.land, GROUND_Y + 0.0155, s.z, land * rnd(0.7, 1.3))
        const over = s.floor - s.y
        spot(s); s.y = topAt(s.x) - over
      }
      s.x = s.land - slant * (s.y - s.floor)
      if (s.x < AREA.x[0] || s.x > AREA.x[1]) m4.makeScale(0, 0, 0)
      else { m4.copy(sh); m4.elements[12] = s.x; m4.elements[13] = s.y; m4.elements[14] = s.z }
      streaks.setMatrixAt(i, m4)
    }
    streaks.count = n
    streaks.instanceMatrix.needsUpdate = true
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
      if (d.y <= GROUND_Y) {
        d.on = false
        if (g && inArea(d.x, d.z) && !inPuddle(g, made.at, pools, d.x, d.z)) plop(made, d.x, GROUND_Y + 0.0155, d.z, d.ring)
        continue
      }
      const sy = Math.min(1.2, 0.36 + 0.09 * Math.abs(d.v))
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
    splashes.instanceMatrix.needsUpdate = true
    if (splashes.instanceColor) splashes.instanceColor.needsUpdate = true
  })
  return (
    <group name="door-rain" ref={group}>
      <primitive object={made.streaks} />
      <primitive object={made.drops} />
      <primitive object={made.splashes} />
    </group>
  )
})
