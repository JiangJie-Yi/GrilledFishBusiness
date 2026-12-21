import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { warmLater } from '@/scene/render/Prewarm'
import { BEAD_S, dripGap } from '@/game/world/roofRain'
import { RAIN_NOW, FACADE_DROP } from './shopFront'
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
/** (item 1611: as many to a square metre as the 320 were over the ground alone, now over the roof's tiles too: 7.0 m² → 7.85) */
const STREAKS = 360, DROPS = 40, SPLASHES = 32
/** (item 1686) a typhoon's rain: driven across by its wind, the streaks leant over as they fall (SLANT: how far across for a unit down in the
 * hardest gust, as much less as the wind is: between its gusts game/world/weather's WIND_BASE of it), half as many again as the hardest
 * rain's in a gust (GUST_MORE more of them, the pool made that much bigger: no draw more, the one instanced mesh's count), falling faster in
 * it (GUST_FALL more). Only what's over the strip before the shop is drawn (item 1159's red box): one blown in from past its end shows as it
 * comes over it */
const SLANT = 0.85, GUST_MORE = 0.5, GUST_FALL = 0.35
const STREAK_POOL = Math.ceil(STREAKS * (1 + GUST_MORE))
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
/** (the splashes added on: each one's colour its strength, black gone) */
const SPLASH_MAT = new THREE.MeshBasicMaterial({ color: '#ffffff', map: SPLASH_TEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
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

export const DoorRain = memo(function DoorRain() {
  const made = useMemo(() => {
    const streaks = new THREE.InstancedMesh(STREAK_GEO, STREAK_MAT, STREAK_POOL)
    // (the drops falling, and one gathering at each place)
    const drops = new THREE.InstancedMesh(DROP_GEO, STREAK_MAT, DROPS + COLS.length)
    const splashes = new THREE.InstancedMesh(SPLASH_GEO, SPLASH_MAT, SPLASHES)
    for (const m of [streaks, drops, splashes]) {
      m.frustumCulled = false
      m.visible = false
      m.raycast = () => {}
      m.renderOrder = 3
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    }
    const black = new THREE.Color(0, 0, 0)
    for (let i = 0; i < SPLASHES; i++) splashes.setColorAt(i, black)
    // (the streaks: each its place, where it ends and its own pace a little; the drips' places: when the next drop starts to gather, how far
    // it's gathered (-1 none); the drops falling: from which, their height and speed; the splashes: where, how high, how big, how far through)
    const st = Array.from({ length: STREAK_POOL }, () => { const s: Streak = { x: 0, y: 0, z: 0, v: rnd(0.85, 1.15), floor: GROUND_Y, land: 0 }; spot(s); s.y = rnd(s.floor, topAt(s.x)); return s })
    const cl = COLS.map(() => ({ next: rnd(0, 1.2), bead: -1, beadS: BEAD_S }))
    const dr = Array.from({ length: DROPS }, () => ({ col: -1, y: 0, v: 0 }))
    const sp = Array.from({ length: SPLASHES }, () => ({ x: 0, y: 0, z: 0, r: 1, t: 1 }))
    // (where the drops end: measured as a shower starts and again while it rains, a place a frame (`landing`: the next one, all done at
    // COLS.length), onto `targets`)
    return { streaks, drops, splashes, st, cl, dr, sp, m4: new THREE.Matrix4(), col: new THREE.Color(), sky: '', landing: COLS.length, landAgain: 0, targets: [] as THREE.Object3D[], shear: new THREE.Matrix4() }
  }, [])
  const group = useRef<THREE.Group>(null)
  useEffect(() => () => { for (const m of [made.streaks, made.drops, made.splashes]) m.dispose() }, [made])
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), k = RAIN_NOW.k
    const { streaks, drops, splashes, st, cl, dr, sp, m4, col } = made
    const on = k > 0.02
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
    for (let i = 0; i < SPLASHES; i++) if (sp[i].t < 1) { anySplash = true; break }
    for (let i = 0; i < DROPS; i++) if (dr[i].col >= 0) { anyDrop = true; break }
    streaks.visible = on
    drops.visible = on || anyDrop
    splashes.visible = on || anySplash
    if (!on && !anySplash && !anyDrop) return
    // (their colour as the sky is, set as it changes)
    const sky = typeof document === 'undefined' ? 'day' : document.documentElement.dataset.sky ?? 'day'
    if (sky !== made.sky) { made.sky = sky; STREAK_MAT.color.set(RAIN_TINT[sky] ?? RAIN_TINT.day) }
    STREAK_MAT.opacity = 0.42 + 0.33 * k
    // (the streaks: as many shown as it's raining hard; each falling, and from the top again, somewhere new, once it's reached the ground or
    // the roof's tiles)
    // (item 1686: in a typhoon's wind each leant over the way it's blowing, its foot where it lands and its top back up the wind, falling
    // along that line, more of them and faster in a gust; any other day straight down as ever)
    const gust = WIND_NOW.gust, slant = WIND_NOW.dir * SLANT * WIND_NOW.k
    const n = Math.round(STREAKS * Math.min(1, k * 1.1) * (1 + GUST_MORE * gust)), fall = FALL * (1 + GUST_FALL * gust)
    const sh = made.shear
    // (a streak's top leant back up the wind: its points carried across by `slant` a unit up)
    sh.set(1, -slant, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)
    for (let i = 0; i < n; i++) {
      const s = st[i]
      s.y -= fall * s.v * dt
      if (s.y < s.floor) { const over = s.floor - s.y; spot(s); s.y = topAt(s.x) - over }
      s.x = s.land - slant * (s.y - s.floor)
      if (s.x < AREA.x[0] || s.x > AREA.x[1]) m4.makeScale(0, 0, 0)
      else if (slant === 0) m4.makeTranslation(s.x, s.y, s.z)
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
        if (!on) continue
        q.next -= dt
        if (q.next > 0) continue
        const gap = dripGap(k, at.share, Math.random())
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
        for (let j = 0; j < SPLASHES; j++) if (sp[j].t >= 1) {
          // (on the gravel's stepping stones' tops, as before; on anything else just over it, and smaller)
          const s = sp[j], ground = at.ends === ON_GROUND
          s.x = at.x + rnd(-0.01, 0.01); s.z = at.z + rnd(-0.01, 0.01); s.y = ground ? GROUND_Y + 0.0155 : at.land + 0.006; s.r = ground ? 1 : 0.6; s.t = 0
          break
        }
        continue
      }
      // (falling: drawn out with its speed, a little narrower)
      const sy = Math.min(1.5, 0.42 + 0.09 * d.v)
      m4.makeScale(0.85, sy, 0.85).setPosition(at.x, d.y, at.z)
      drops.setMatrixAt(dn++, m4)
    }
    drops.count = dn
    drops.instanceMatrix.needsUpdate = true
    // (the splashes spreading out, fading)
    for (let i = 0; i < SPLASHES; i++) {
      const s = sp[i]
      if (s.t < 1) s.t = Math.min(1, s.t + dt / SPLASH_S)
      // (as the puddles' rings: spreading out to some 8 cm across, easing off, fading as they go; dimmer than the flat white was)
      const r = (0.01 + 0.075 * (1 - (1 - s.t) ** 2)) * s.r, a = s.t < 1 ? (1 - s.t) * (1 - s.t) * 0.42 : 0
      // (over the stepping stones' tops (1.2 cm over the gravel; item 1401: 4 mm over the ground, one on a stone's edge was cut off under it) and
      // the stone lantern's light on them (stoneLantern.tsx), drawn before the rain)
      m4.makeScale(r, 1, r).setPosition(s.x, s.y, s.z)
      splashes.setMatrixAt(i, m4)
      splashes.setColorAt(i, col.setScalar(a))
    }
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
