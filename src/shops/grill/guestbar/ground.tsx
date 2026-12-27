/**
 * The ground round the shop (item 708, the owner's 「然後模型周圍我需要一點泥土地，門口多一些」; made again in items 725 and 726, the owner's
 * 「且泥土地有點大圈，然後樣子不是很好看」「我希望它豐富點」: it was one sheet of earth 1.5 out round the building and 3.0 before the door,
 * its edge a ragged ring of blurred blobs that looked like shadows on the ground). As round a real shop:
 *
 * - a bed of river gravel (玉砂利) before the door only (item 741, the owner's 「石子地就幫我做門前有就好，其它拿掉」: it ran GRAVEL_W 0.36 wide
 *   all round the building's foot as well), the steps' width and a little, out to the street (the stone steps standing in it), run on
 *   along the front to the building's corner (item 1011) and past the door's bamboo's pot at its other end (item 1548: the pot on it);
 * - a curb (縁石) of low granite stones along the bed's outer edge, each its own length, height and grey, their corners closed;
 * - stepping stones (飛び石) from the steps' foot out over the bed and the curb to the street;
 * - round the building, tamped earth from the stone plinth's foot (guestbar/floors' ShopBase, item 744) out, moss along the plinth and the
 *   curb, fallen leaves, a few weeds, faded out over EARTH_FADE;
 * - tufts of mondo grass (竜のひげ) along the plinth's foot and the curb, and at their corners.
 *
 * (item 1976, the owner's 「門前與門後的深度須拉高」: the ground's square runs on past that strip of earth before the shop and behind it, under the road
 * and the yard laid there: guestbar/paving.tsx)
 *
 * All of it in the room floor's frame (x = -lay, z = along), laid from the building's footprint (its rects: game/world/groundLayout's
 * groundPlan and curbStones, BDD ground). Four draws (the gravel, the stones, the tufts, the earth), none casting a shadow, all taking the
 * sun's (out of doors); made once, at load.
 */
import { EARTH_Y, GRAVEL_Y } from './fixedSizes'
import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { curbStones, earthSquare, frontBed, groundPlan, type PlinthPlan, type Rect, type Run } from '@/game/world/groundLayout'
import { DEEPER } from '@/game/world/yard'
import { groundWet, inWater, PUDDLE_POOLS, puddleLine, puddleWater, ringsFor, ringsStep, splashes, type PuddleWater } from '@/game/world/puddles'
import { signTexture } from '@/scene/props/signFont'
import { getClock } from '@/ui/kit/clockStore'
import { DOOR_OPEN, LANTERN_GLOW, RAIN_NOW } from './shopFront'
import { WIND_NOW } from './windNow'
import { DOOR_GAP } from './lanterns'
import { FLASH_NOW } from '@/scene/effects/lightning'
import { getLights } from '@/scene/render/lightsStore'
import { SHOWN_WALKERS } from '@/scene/people/staffWalkers'
import { puddleSplash } from '@/shops/grill/sounds/restroomSound'
import { GRANITE_TILE, graniteDetail } from './castleWall'
import { skyNow } from '@/shops/grill/dining/ambient'
import { GROUND_AREA } from './onGround'
import { earthDeep } from './earthDeep'
import { BIN_LIT } from './binLamp'
import { YARD_PLACE } from './yardPlace'

// (item 1524: the earth's and the gravel's levels are in fixedSizes, which imports nothing; handed on from here as they were)
export { EARTH_Y, GRAVEL_Y }
/** (item 834) how wet the ground out front is now (0 dry .. 1 soaked, game/world/puddles' groundWet, eased): the way in's stone steps and
 * the stone plinth darken with it as the earth and the gravel do (floors.tsx) */
export const GROUND_WET = { k: 0 }
/** the curb's top, 3.5 cm over the gravel; the stepping stones' top, 1.2 cm over it */
const CURB_TOP = GRAVEL_Y + 0.035, STEP_TOP = GRAVEL_Y + 0.012
/** the curb's width, its stones' length (each up to CURB_SPREAD of it longer or shorter), their joint */
const CURB_W = 0.05, CURB_LEN = 0.32, CURB_SPREAD = 0.18, CURB_JOINT = 0.004
/** the bed before the door: how far out from the front, how far past the doorway each side (the steps' width and a little (item 741): it
 * was 0.65, the facade's width) */
// (item 833, the owner's 「石階縮短三分之一」, a red box round the steps and two thirds of the bed out from them: 1.25 it was, from the
// building's front to the curb)
const APRON_OUT = 0.83, APRON_SIDE = 0.03
/**
 * (item 1049, the owner's 「泥土地這沒分佈均勻，然後有的地方柔，有的地方硬，很怪。」, red boxes round the thin strip past the bed's curb
 * along the front and round the earth's edge beside the door's bamboo, cut hard) the door's bamboo's pot, its box in the floor's frame:
 * across from the doorway's far side, out from the front. (Item 1548, the owner's 「這個碎石地延伸，旁邊周圍也得等距比較均勻，再調整一下。」,
 * a red frame round the bed from the dumpster to the bamboo: item 1074 had set the bamboo where the owner put it, before the building's
 * corner at the bed's end, and this stayed where it stood before (0.41 to 0.74 past the doorway, beside the building), the earth's far side
 * kept 20 cm past that, 56 past the pot itself; measured again, its box's foot as drawn, tests/e2e/_pot1548b.mjs (outside git): measure
 * it again if DOOR_BAMBOO_AT moves.) The bed runs on past it by POT_PAD, the pot on the gravel (as the dumpster at the bed's other end)
 */
const DOOR_POT = { x: [0.118, 0.365], z: [0.051, 0.299] }, POT_PAD = 0.06
/** the earth round the building, out from its plinth's face (item 752, the owner's 「泥土地往內縮，除了玄關」: 0.77 before, as far as the
 * gravel, the curb and the earth past them reached, items 725-726), a margin round its picture; the band past the bed's curb (the genkan's
 * front, kept as it was); its picture's pixels to a unit. Its edge square (item 765, the owner's 「泥土地必須要方的」: rounded, blurred and
 * ragged with blobs before), straight along each side and square at each corner; soft (item 779, the owner's 「泥土地要有點柔邊」: crisp
 * to a pixel, a darker tamped line round it, since item 765): faded out over EARTH_SOFT each side of its outline */
// (item 1083, the owner's 「我需要泥土地有點厚度」: its edge as solid as its side under it (EARTH_DEPTH), soft over a pixel or so, not faded
// out over 4.4 cm as item 779 had it)
const EARTH_REACH = 0.42, EARTH_BAND = 0.36, EARTH_FADE = 0.04, EARTH_PX = 96, EARTH_SOFT = 0.012
/** (item 828, the owner's 「然後到最外圍就稍微淡些」) its outermost band lighter: how wide, and how much paler at its very edge (item 1083: it
 * was fainter, half see-through at its edge; its side under it now, it's paler, as dry crumbled earth is) */
const EARTH_THIN = 0.13, EARTH_EDGE = 0.12
/** how far in the earth's picture is its own colour as painted: past its dust, its thin band and its fade */
const EARTH_PLAIN = Math.max(0.15, EARTH_THIN, EARTH_SOFT)
/** (item 1002, the owner's 「有角的地方都改成圓的」, red rings round two of its corners) the earth's corners rounded this far, and where its
 * shapes meet the corner between them as much (a smooth union of the two) */
const EARTH_ROUND = 0.4
/** how much ground one repeat of the gravel's picture covers */
const GRAVEL_TILE = 0.5
/** the stepping stones: their half sizes across and along the way out, the gaps between them */
const STEP_RX = 0.16, STEP_RZ = 0.12, STEP_PITCH = 0.29
/** (item 1192) the bed's reach and its curb's width, the earth's reach past it and round its corners, the last stepping stone's half sizes and
 * top: the street's lines for the cats that come by on it (guestbar/strayCat); (item 1281) the curb's top and how far past the doorway the
 * bed reaches (a cat crossing it to keep under the eave). (Item 1548: the bed's stretch and the earth's square are streetGround's, as the
 * ground lays them, not worked out again from these: the pot and the earth past it they had of their own went stale with it) */
export const STREET_PLAN = { apronOut: APRON_OUT, curbW: CURB_W, earthReach: EARTH_REACH, earthRound: EARTH_ROUND,
  step: { rx: STEP_RX, rz: STEP_RZ, top: STEP_TOP }, curbTop: CURB_TOP, apronSide: APRON_SIDE }
/**
 * (item 1548) the gravel bed before the shop and the earth's square round it all, in the floor's frame, from the building's footprint, its
 * plinth's reach, the doorway's x range and the front's z: the bed from the building's corner along the front past the doorway and on past
 * the door's bamboo's pot (game/world/groundLayout's frontBed); the earth EARTH_REACH past the curb or the plinth, whichever's outermost, on
 * every side (earthSquare). The ground's and the cats' street's (guestbar/floors), one way of working them out; and the pot's box.
 * (item 1976: `sq` still that square, the strip of earth the cats walk, the puddles and the tufts lie on; `all` the whole ground, as much
 * deeper before and behind as game/world/yard's DEEPER)
 */
export function streetGround(building: readonly Rect[], plinthOut: number, door: readonly [number, number], front: number) {
  const pot: Rect = [door[1] + DOOR_POT.x[0], front + DOOR_POT.z[0], door[1] + DOOR_POT.x[1], front + DOOR_POT.z[1]]
  const bed = frontBed(building, plinthOut, door, front, APRON_OUT, APRON_SIDE, [pot], POT_PAD)
  return { bed, pot, sq: earthSquare(building, plinthOut, bed, CURB_W, EARTH_REACH), all: earthSquare(building, plinthOut, bed, CURB_W, EARTH_REACH, DEEPER) }
}

/**
 * A puddle (item 752): one shape, a little uneven round its edge (16 points round, closed by a ladder of quads across it, rule 2: no fan),
 * laid at each place in one mesh; still water, dark and a little see-through, the sky's light in soft streaks across it, painted (item 772,
 * the Optimization window's count: shining, a standard material mirroring a sky of its own, they made three programs more, theirs and the
 * two three blurs that sky with; now the earth's own (toon, its picture, see-through), lighter by day and darker after dark). Its rain
 * rings as the drain's water (one program with the washstand's stream)
 */
const PUDDLES = 3
/**
 * (item 1341, the owner's 「下雨後應該會有水坑」, said again) the puddles where the rain stands and the owner looks, in the earth's frame:
 * `way` either side of the trodden way out past the last stepping stone (`dir` -1 toward the bed's far end, 1 toward the bamboo; `along`
 * how much further out that way), `curb` along the bed's curb (`along` 0 its far end .. 1 the way out), `side` along the room's open side
 * (`along` 0 its back .. 1 its front); `out` how far across the band before the door (0 the curb .. 1 the earth's edge); `r` across, `long`
 * how much longer along its `turn`
 */
type PuddleSpot = { at: 'way' | 'curb' | 'side'; dir: number; along: number; out: number; r: number; long: number; turn: number }
// (in the free view (1) the earth shows down the open side and before the door either side of the way out, the curb's run below the
// picture's foot and the plinth's foot round the rest behind the building: there the most of them, and as big as the band they lie in
// lets them be (they were 30 to 60 pixels across there, too small to see as water). Before the door against the curb's side of the band,
// where the water off the bed stands, the cats' line along the band's middle a step clear of them on its far side: they lay across it, in
// its middle, and a cat walked through them and sat in one)
const PUDDLE_SPOTS: PuddleSpot[] = [
  { at: 'way', dir: -1, along: 0, out: 0.32, r: 0.2, long: 1.8, turn: 0.1 },
  { at: 'way', dir: 1, along: 0, out: 0.33, r: 0.17, long: 1.7, turn: -0.2 },
  { at: 'way', dir: 1, along: 0.5, out: 0.35, r: 0.14, long: 1.5, turn: 0.35 },
  { at: 'curb', dir: 0, along: 0.62, out: 0.3, r: 0.16, long: 2.2, turn: 0.03 },
  { at: 'curb', dir: 0, along: 0.25, out: 0.3, r: 0.14, long: 1.8, turn: -0.12 },
  { at: 'side', dir: 0, along: 0.14, out: 0, r: 0.16, long: 1.3, turn: 0.08 },
  { at: 'side', dir: 0, along: 0.38, out: 0, r: 0.19, long: 1.45, turn: -0.04 },
  { at: 'side', dir: 0, along: 0.62, out: 0, r: 0.17, long: 1.35, turn: 0.06 },
  { at: 'side', dir: 0, along: 0.85, out: 0, r: 0.15, long: 1.25, turn: -0.1 },
]
/** (item 1341) how many of its size its picture's quarter spans (2.4 before: the water's rim cut by the shape's least reach; at least
 * 1.87, or its shape's most reach, 1.13, spills into the next quarter's water): its pools and their rim inside the shape's least reach
 * everywhere; how far its water and rim reach out of its size (its pools' most reach with the rim, 0.393 of a quarter, by PUDDLE_UV: past
 * that the shape's clear), and how far in from the earth's edge it keeps */
const PUDDLE_UV = 1.9, PUDDLE_OUT = 0.76, PUDDLE_MARGIN = 0.05
/** (item 1341) how far its soaked rim reaches out past its water, of its size; how far in from its box's corners its pools' water reaches
 * at most there (its pools are round) */
const PUDDLE_RIM = 0.1, PUDDLE_CORNER = 0.85
/** (item 1341: a cat walked through them, sat in one) where the puddles' water stands now (the floor's frame, as the cat's street has it:
 * game/world/puddles' PuddleWater; none while the ground's dry), laid again as they fill and dry; and the earth round them one can walk on (on
 * it, clear of the building's plinth, the gravel bed and its curb, the drain's basin and the bamboo's pot): for a cat to keep its paws dry
 * (game/world/catPuddles, guestbar/strayCat) */
// (item 1821: `inv`, from the world to the floor's frame, for the rain's own splashes to keep out of their water: guestbar/doorRain)
export const WATER_GROUND: { water: readonly PuddleWater[]; walkable: ((x: number, z: number) => boolean) | null; inv: THREE.Matrix4 } = { water: [], walkable: null, inv: new THREE.Matrix4() }
const NO_WATER: readonly PuddleWater[] = []
/** round a box: its sides' middles and its corners */
const BOX_ROUND: readonly (readonly [number, number])[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
/** how far in from the earth's edge, and from the plinth, the bed's curb, the basin and the pot, a cat walks (its side, the street's units) */
const WALK_EDGE = 0.03
const PUDDLE_GEO = (() => {
  const N = 16, pts: [number, number][] = []
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, r = 1 + 0.1 * Math.sin(2 * a + 0.7) + 0.06 * Math.sin(3 * a + 2.1)
    pts.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  const pos: number[] = [], nor: number[] = [], uv: number[] = []
  // (its picture laid flat over it, PUDDLE_UV across: the picture's water and its rim inside the shape everywhere, faded out before its edge)
  const put = (...ix: number[]) => { for (const i of ix) { pos.push(pts[i][0], 0, pts[i][1]); nor.push(0, 1, 0); uv.push(pts[i][0] / PUDDLE_UV + 0.5, pts[i][1] / PUDDLE_UV + 0.5) } }
  // (rungs between k and N - k, wound to face up)
  put(0, N - 1, 1)
  for (let k = 1; k < N / 2 - 1; k++) { put(k, N - k, N - k - 1); put(k, N - k - 1, k + 1) }
  put(N / 2 - 1, N / 2 + 1, N / 2)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  return g
})()
/**
 * The puddle's picture: still water, the sky's light in it, a rim of soaked earth round it fading out, so it lies in the earth rather than
 * on it. Made by hand, each pixel its colour whether clear or not (a canvas's clear pixels are black, and its smaller copies ringed it dark)
 */
// (item 1341, the owner's 「下雨後應該會有水坑」, said again: its light water was the middle 40% of the shape across, the rest a rim of
// soaked earth darkening into the wet earth round it, and lit as the earth is (toon): small grey patches, read as stones. Water filling
// the shape to a line, lighter to its far side and darker in a band inside its line, read as a polished pebble: an oval, shaded round its
// line, is a dome; a light grey all over, against the warm earth, a stain. Now four shapes, one to a quarter of the picture (game/world/
// puddles' PUDDLE_POOLS: each puddle its own by its place in the row), each a few round pools run together, hollows between them where
// the earth bulges in, and in one a little pool of its own beside it; the water dark and flat, a little lighter toward its far side
// straight across, whatever its line; a thin light line round it where the sky's caught, broader on its far side; two short glints there;
// then the soaked earth's rim outside it. Unlit (PUDDLE_MAT): a puddle shows what it mirrors, however the light falls on the earth round it)
/**
 * (item 1709, the owner's 「水坑品質要再提升，會有光澤與波紋」: a flat dark grey patch, a pale ring round it, two short white strokes, read as
 * a grey sticker on the earth, not water) The puddle's picture now only says where its water is: red how far into the water a point is (0 at
 * its line .. 1 well in), green the soaked earth's rim outside it, blue lighter toward its far side, alpha how much of it's drawn. What's in
 * the water is worked out where it's drawn (PUDDLE_MAT's shader): the sky mirrored in it as the eye looks (its light the more toward the
 * horizon, as water's is: the bright band moving with the eye), the warm lights at the door in it (the fish lantern, the band's lanterns, the
 * way in's light) each a streak drawn out toward the eye, the moon's or the sun's glint; a wet shine round its line, the soaked earth's
 * sheen; and its surface: rain's rings spreading over it, crossing (the harder it rains the more), a stir in the wind, the rings of a foot
 * stepping in it, all bending what's mirrored. No reflection of the scene drawn, no light added (the fixed rules).
 */
const PUDDLE_TEX = (() => {
  const Q = 128, N = 2 * Q, data = new Uint8Array(N * N * 4)
  const ease = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }
  const D = new Float32Array(Q * Q)
  for (let k = 0; k < PUDDLE_POOLS.length; k++) {
    const ox = (k % 2) * Q, oy = Math.floor(k / 2) * Q
    for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) {
      const u = (x + 0.5) / Q - 0.5, v = (y + 0.5) / Q - 0.5
      D[y * Q + x] = u * u + v * v > 0.42 * 0.42 ? 1 : puddleLine(k, u, v)
    }
    for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) {
      const d = D[y * Q + x], i = ((oy + y) * N + ox + x) * 4
      if (d >= 0) {
        // (the soaked earth round it, fading out over a narrow rim)
        const r = Math.max(0, 1 - d / 0.045)
        data[i] = 0; data[i + 1] = Math.round(255 * r * r); data[i + 2] = 0; data[i + 3] = Math.round(204 * r * r)
        continue
      }
      const u = (x + 0.5) / Q - 0.5, v = (y + 0.5) / Q - 0.5
      data[i] = Math.round(255 * Math.min(1, -d / 0.06)); data[i + 1] = 0; data[i + 2] = Math.round(255 * ease(0.22, -0.3, v + 0.3 * u))
      data[i + 3] = Math.round(255 * Math.min(1, -d / 0.012 + 0.75))
    }
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat)
  t.magFilter = THREE.LinearFilter
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
})()
/** (item 1709) how many warm lights the puddles mirror (the fish lantern, the band's lanterns either side, the way in's light), and how many
 * footsteps' rings they show at once */
export const PUDDLE_LAMPS = 4, PUDDLE_STEPS = 4
const v3s = (n: number) => Array.from({ length: n }, () => new THREE.Vector4())
const PUDDLE_U = {
  uMap: { value: PUDDLE_TEX }, uEye: { value: new THREE.Vector3(0, 3, 3) }, uT: { value: 0 },
  uSkyTop: { value: new THREE.Color() }, uSkyLow: { value: new THREE.Color() }, uBody: { value: new THREE.Color() }, uRim: { value: new THREE.Color('#2a2018') },
  uSun: { value: new THREE.Vector3(-0.35, 0.75, 0.55).normalize() }, uSunCol: { value: new THREE.Color(0, 0, 0) },
  uLamp: { value: v3s(PUDDLE_LAMPS) }, uLampCol: { value: v3s(PUDDLE_LAMPS) }, uStep: { value: v3s(PUDDLE_STEPS) },
  uDrops: { value: 0 }, uStir: { value: 0 }, uFoam: { value: new THREE.Color('#dfe6ea') },
  // (item 1767) the shop's own warm light seen in the water wherever it lies, and the light the rings' crests catch
  uGlow: { value: new THREE.Color(0, 0, 0) }, uGlint: { value: new THREE.Color(0, 0, 0) },
  // (item 1976) the wet asphalt under those on the road, the wet concrete under those in the yard; the street lamp over them (as uLamp's), its light
  uRoad: { value: new THREE.Color() }, uSlab: { value: new THREE.Color() }, uStreet: { value: new THREE.Vector4() }, uStreetCol: { value: new THREE.Vector4() },
}
// (unlit, as before (item 1341): a puddle shows what it mirrors, however the light falls on the earth round it; one program, made at load
// with the rest (its mesh's in the scene from the start, hidden while the ground's dry: Prewarm compiles the hidden too))
const PUDDLE_MAT = new THREE.ShaderMaterial({
  uniforms: PUDDLE_U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  vertexShader: `attribute float lies;
varying vec2 vUv;
varying vec3 vP;
varying float vLies;
void main() { vUv = uv; vP = position; vLies = lies; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D uMap;
uniform vec3 uEye, uSun, uSunCol, uSkyTop, uSkyLow, uBody, uRim, uFoam, uGlow, uGlint, uRoad, uSlab;
uniform vec4 uLamp[${PUDDLE_LAMPS}], uLampCol[${PUDDLE_LAMPS}], uStep[${PUDDLE_STEPS}], uStreet, uStreetCol;
uniform float uT, uDrops, uStir;
varying vec2 vUv;
varying vec3 vP;
varying float vLies;
float pHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// (the clouds mirrored in it: soft lighter and darker patches across the sky, for the rings to bend: a flat sky shows nothing of them)
float pCloud(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(pHash(i), pHash(i + vec2(1.0, 0.0)), u.x), mix(pHash(i + vec2(0.0, 1.0)), pHash(i + vec2(1.0)), u.x), u.y);
  i = floor(p * 2.3 + 5.1); f = fract(p * 2.3 + 5.1); u = f * f * (3.0 - 2.0 * f);
  float b = mix(mix(pHash(i), pHash(i + vec2(1.0, 0.0)), u.x), mix(pHash(i + vec2(0.0, 1.0)), pHash(i + vec2(1.0)), u.x), u.y);
  return a * 0.65 + b * 0.35;
}
// (a ring's slope across it, x its distance from the crest in its widths: a crest and the trough after it)
float crest(float x) { return (2.4 * cos(2.4 * x) - x * sin(2.4 * x)) * exp(-0.5 * x * x); }
// (rain's rings on the water: a drop in each cell of a grid now and then (as many cells as uDrops has falling), each ring spreading from where
// it fell and fading, a new place each time round; the slope of the water they make at p)
vec2 drops(vec2 p, float cell, float seed, float rate) {
  vec2 g = vec2(0.0), id0 = floor(p / cell);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = id0 + vec2(float(i), float(j));
    float h = pHash(id + seed), life = uT * rate + h, n = floor(life), t = fract(life);
    if (pHash(id + seed + n * 1.37 + 7.3) > uDrops) continue;
    vec2 c = (id + 0.15 + 0.7 * vec2(pHash(id + n * 2.11 + seed + 3.1), pHash(id + n * 1.73 + seed + 5.7))) * cell;
    vec2 dv = p - c;
    float d = length(dv) + 1e-4, w = 0.0045 + 0.004 * t, x = (d - t * cell * 1.15) / w;
    if (abs(x) > 3.5) continue;
    g += dv / d * (0.0024 * (1.0 - t) * (1.0 - t) / w) * crest(x);
  }
  return g;
}
// (a lamp in the water: where its mirror image is met on the water's plane, from the eye; a streak about it drawn out toward the eye (the lower
// the eye, the longer), as wide as the lamp is seen; pw the point, bent by the rings)
vec3 lampIn(vec4 L, vec4 C, vec2 pw, float f) {
  vec3 m = vec3(L.x, 2.0 * vP.y - L.y, L.z), e2m = m - uEye;
  float tq = (uEye.y - vP.y) / max(uEye.y - m.y, 1e-3);
  vec3 q = uEye + e2m * tq;
  vec2 fw = q.xz - uEye.xz;
  float fl = length(fw);
  fw = fl > 1e-4 ? fw / fl : vec2(0.0, 1.0);
  vec2 dq = pw - q.xz;
  float across = dot(dq, vec2(-fw.y, fw.x)), along = dot(dq, fw);
  float dist = length(q - uEye), elev = max((uEye.y - vP.y) / max(dist, 1e-3), 0.12);
  float wa = C.w * tq * 0.55 + 0.003, wl = wa / elev * 2.2;
  float a2 = across * across, l2 = along * along;
  float k = exp(-a2 / (wa * wa) - l2 / (wl * wl)) * 0.55 + exp(-a2 / (0.12 * wa * wa) - l2 / (0.3 * wl * wl)) * 1.3;
  return C.rgb * L.w * k * (0.45 + 0.55 * f);
}
void main() {
  vec4 tx = texture2D(uMap, vUv);
  if (tx.a < 0.004) discard;
  vec2 p = vP.xz;
  // (item 1976: what it lies on: the earth, the road before the shop (hard) or the yard's concrete (hard and yard), away from the shop's lights and
  // under the street lamp)
  float hard = step(0.5, vLies), yard = step(1.5, vLies);
  // (the surface: rain's rings in two sizes, crossing; the wind's stir; the footsteps' rings, and their splash's crown)
  vec2 g = vec2(0.0);
  if (uDrops > 0.002) g += drops(p, 0.075, 1.7, 0.85) + drops(p + 0.031, 0.11, 9.2, 0.62) * 0.8;
  g += uStir * 0.05 * vec2(sin(p.x * 31.0 + uT * 1.7 + p.y * 13.0) + 0.5 * sin(p.y * 57.0 - uT * 2.9), cos(p.y * 27.0 - uT * 1.3 + p.x * 9.0) + 0.5 * cos(p.x * 49.0 + uT * 2.3));
  float foam = 0.0;
  for (int i = 0; i < ${PUDDLE_STEPS}; i++) {
    vec4 s = uStep[i];
    float age = uT - s.z;
    if (s.w <= 0.0 || age < 0.0 || age > 1.6) continue;
    vec2 dv = p - s.xy;
    // (a foot's rings spread a hand or two, not over the earth into the next puddle)
    float d = length(dv) + 1e-4, fade = (1.0 - age / 1.6) * smoothstep(0.16, 0.07, d);
    for (int k = 0; k < 3; k++) {
      float a = age - float(k) * 0.16;
      if (a < 0.0) continue;
      float w = 0.007 + 0.009 * a, x = (d - a * 0.11) / w;
      if (abs(x) < 3.5) {
        g += dv / d * (0.005 * s.w * fade * fade / w) * crest(x) * (1.0 - 0.25 * float(k));
        // (each ring's crest catching the light: a foot's rings show on a still sky too)
        foam += 0.7 * s.w * fade * fade * exp(-x * x) * (1.0 - 0.3 * float(k));
      }
    }
    float cr = (d - 0.015 - age * 0.1) / 0.016;
    foam += 1.6 * s.w * exp(-age * 3.0) * exp(-cr * cr);
  }
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 v = normalize(uEye - vP), r = reflect(-v, n);
  float facing = max(dot(n, v), 0.0), f = 0.16 + 0.84 * pow(1.0 - facing, 3.0);
  // (the sky in it: lighter toward its horizon; the sun's or the moon's glint, and the broad sheen round it)
  vec3 sky = mix(uSkyLow, uSkyTop, smoothstep(-0.05, 0.75, r.y)) * (0.72 + 0.56 * pCloud(r.xz / max(r.y, 0.2) * 1.3 + uT * 0.015));
  float sd = max(dot(r, uSun), 0.0);
  vec3 lit = sky * f + uSunCol * (pow(sd, 380.0) * 2.5 + pow(sd, 18.0) * 0.18);
  // (each warm light at the door, those on the earth and the road; the street lamp, those in the yard)
  vec2 pw = p + g * 0.18;
  if (yard > 0.5) { if (uStreet.w > 0.01) lit += lampIn(uStreet, uStreetCol, pw, f); }
  else for (int i = 0; i < ${PUDDLE_LAMPS}; i++) if (uLamp[i].w > 0.01) lit += lampIn(uLamp[i], uLampCol[i], pw, f);
  // (item 1767, the owner's 「水坑應有反光」: a puddle away from the door's lights (behind the shop, by the bins) was a black patch by night.
  // Every one shows now the shop's warm light, broad and soft as it's mirrored from its windows and eaves, more the lower it's seen; and
  // each ring's crest catches the light as it passes, a fine bright line on the dark water, as the puddles by the door's do)
  // (item 1976: less of it on the black road, where it read as mud; none in the yard, whose rings catch the street lamp's white)
  lit += uGlow * (1.0 - 0.6 * hard) * (1.0 - yard) * (0.35 + 0.65 * f) * (0.75 + 0.5 * pCloud(p * 3.1 + g * 0.6));
  float slope = length(g);
  lit += mix(uGlint, uStreetCol.rgb * uStreet.w * 0.3 + uSkyLow * 0.3, yard) * smoothstep(0.18, 0.75, slope);
  float deep = smoothstep(0.0, 0.05, tx.r);
  // (a film of water on asphalt or concrete: what shows through it is that, wet)
  vec3 under = mix(mix(uBody, uRoad, hard), uSlab, yard);
  vec3 water = under * (0.8 + 0.35 * tx.b) * (1.0 - f) + lit;
  // (a wet shine round its line, where the bank meets it)
  water += sky * (1.0 - smoothstep(0.0, 0.3, tx.r)) * deep * 0.12;
  water += uFoam * min(foam, 1.0) * 0.8;
  // (the soaked earth's rim outside it, or the wet asphalt's or concrete's: dark, a little of the sky's sheen on it)
  vec3 rim = mix(mix(uRim, uRoad, hard), uSlab * 1.2, yard) + sky * 0.1 * f * tx.g;
  gl_FragColor = vec4(mix(rim, water, deep), tx.a);
  #include <colorspace_fragment>
}`,
})
PUDDLE_MAT.name = 'ShopPuddle'
/** (item 1709) the sky in them by the time of day, overhead and at the horizon (the overcast day's light grey; the dawn's and the dusk's warm;
 * the night's deep blue), the water's own dark under it, and the sun's or the moon's glint; darker under the rain's cloud (PUDDLE_RAIN_DIM at
 * the hardest) and a thunderstorm's (its gloom), lit by its lightning (scene/effects/lightning's FLASH_NOW.sky) */
const PUDDLE_SKY: Record<string, { top: THREE.Color; low: THREE.Color; body: THREE.Color; sun: THREE.Color }> = {
  day: { top: new THREE.Color('#8994a0'), low: new THREE.Color('#e4eaef'), body: new THREE.Color('#2c3238'), sun: new THREE.Color('#fff4dc') },
  dawn: { top: new THREE.Color('#9aa4c4'), low: new THREE.Color('#f0cfc0'), body: new THREE.Color('#2a2a32'), sun: new THREE.Color('#ffc8a8') },
  dusk: { top: new THREE.Color('#8e88a8'), low: new THREE.Color('#f2b884'), body: new THREE.Color('#2a2628'), sun: new THREE.Color('#ffb070') },
  // (item 1767: a town's night, the low cloud lit from under by the street: lighter at the horizon, a little warm, not near black)
  night: { top: new THREE.Color('#1a2232'), low: new THREE.Color('#4a4a58'), body: new THREE.Color('#0d1016'), sun: new THREE.Color('#9fb8e8') },
}
const PUDDLE_RAIN_DIM = 0.3
/** the soaked earth's rim round them, by day, and how lit it is by the time of day */
const SOAK_RIM = new THREE.Color('#2a2018'), RIM_LIT: Record<string, number> = { day: 1, dawn: 0.6, dusk: 0.6, night: 0.28 }
/** (item 1976) the wet asphalt and the wet concrete under those on the road and in the yard, by day; the street lamp in the yard's: its white, how big its
 * globe's seen, how light the wet concrete is under it by night */
const WET_ROAD = new THREE.Color('#33353a'), WET_SLAB = new THREE.Color('#5d5c57'), STREET_WHITE = new THREE.Color('#e4f2ea'), STREET_SEEN = 0.06, STREET_LITS = 0.62
/** the warm lights the puddles mirror: their colour (red, green, blue) and how big each's seen (world units, its half width) */
const LAMP_LOOKS: readonly (readonly [string, number])[] = [['#ffc27a', 0.09], ['#ffb25e', 0.16], ['#ffb25e', 0.16], ['#ffd9a0', 0.14]]
/** (item 1767) the shop's light mirrored in the puddles by night, and the light on the rings' crests by day and by night */
const GLOW_WARM = new THREE.Color('#5a3c1c'), GLINT_DAY = new THREE.Color('#f4f7fa'), GLINT_NIGHT = new THREE.Color('#ffd7a0')
const FLASH_WHITE = new THREE.Color('#dfe8ff'), LAMP_TMP = new THREE.Color(), SPLASH_AT = new THREE.Vector3()
/** (item 1709) who may step in the puddles: the customers' figures (GuestBar3D's, by id), and others (a cat: strayCat); the staff's are
 * scene/people/staffWalkers' own. A splash where a foot comes down in the water, a stride apart (game/world/puddles' splashes) */
/** (dev, the probes: item 1709) the puddles held this full (0..1; below 0, as the weather has them) */
export const PUDDLE_HOLD = { fill: -1 }
export const PUDDLE_WADERS = { guests: null as ReadonlyMap<number, THREE.Object3D> | null, more: new Set<THREE.Object3D>() }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __puddleHold: PUDDLE_HOLD, __puddleWaders: PUDDLE_WADERS })
/** (`y`: what it lies on, the earth if not said: item 1976's on the road and the yard's concrete) */
type Puddle = { x: number; z: number; r: number; turn: number; long: number; y?: number }
/** (item 1976) what more there is on the ground out to its new edges: clumps of weeds (x, z, how many in it, how big) and puddles */
export interface GroundMore { tufts: [number, number, number, number][]; puddles: Puddle[] }
/** the puddles' mesh laid `s` as full as they get (1 full): each the shape stretched `long` along its turn and `r` across, flat on the earth */
function layPuddles(g: THREE.BufferGeometry, puddles: readonly Puddle[], s: number) {
  const base = PUDDLE_GEO.attributes.position.array as Float32Array, n = base.length / 3
  const pos = g.attributes.position as THREE.BufferAttribute, a = pos.array as Float32Array
  puddles.forEach((q, i) => {
    const c = Math.cos(q.turn), sn = Math.sin(q.turn), sx = q.r * q.long * s, sz = q.r * s
    for (let v = 0; v < n; v++) {
      const x = base[v * 3] * sx, z = base[v * 3 + 2] * sz, o = (i * n + v) * 3
      a[o] = q.x + x * c + z * sn
      a[o + 1] = (q.y ?? EARTH_Y) + 0.0022
      a[o + 2] = q.z - x * sn + z * c
    }
  })
  pos.needsUpdate = true
}

/** a small seeded random (the same ground each time it's made) */
function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * The gravel's picture, a repeat of GRAVEL_TILE: river pebbles a centimetre or two across packed close, each its own pale grey or warm
 * stone, the light on its upper left; the dark between them. Item 1279, the owner's 「注意一下，這邊也得是卡通材質」 over the gravel by the
 * bins: each pebble was lit soft (a gradient from its upper left), a soft shadow round it, as in a photograph; now painted as the shop's
 * cartoon pictures are (items 1249 and 1252's: the shape in its shade first, the same shape moved up and left a little over it in its own
 * tone, the shade left along its lower right edge, an ink line round it): each pebble flat in two tones, a small hard highlight on its upper
 * left, its ink the dark between them, a little heavier on its lower right. Seamless (each pebble drawn again across the edges it overlaps)
 */
const GRAVEL_TEX = signTexture(512, 512, (g) => {
  const N = 512
  g.fillStyle = '#4a443c'
  g.fillRect(0, 0, N, N)
  const rnd = seeded(725)
  const tones = ['#a39b8f', '#958d81', '#b0a89b', '#867e73', '#bcb4a6', '#8f877b', '#9e9588', '#7a7268', '#aa9f8e', '#b4aa98']
  const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); return `rgb(${Math.min(255, Math.round((n >> 16) * k))},${Math.min(255, Math.round(((n >> 8) & 255) * k))},${Math.min(255, Math.round((n & 255) * k))})` }
  const oval = (cx: number, cy: number, rx: number, ry: number, a: number) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, a, 0, Math.PI * 2) }
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * N, y = rnd() * N, r = 8 + rnd() * rnd() * 13, a = rnd() * Math.PI, e = 0.64 + rnd() * 0.3
    const tone = tones[Math.floor(rnd() * tones.length)]
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
      const cx = x + dx, cy = y + dy
      if (cx < -r * 2 || cx > N + r * 2 || cy < -r * 2 || cy > N + r * 2) continue
      // (its ink round it over what's under it, a little heavier down and right)
      g.fillStyle = '#39342e'
      oval(cx + r * 0.06, cy + r * 0.08, r + 1.6, r * e + 1.6, a); g.fill()
      // (its shade, then its own tone moved up and left over it, inside it; its highlight)
      g.fillStyle = shade(tone, 0.76)
      oval(cx, cy, r, r * e, a); g.fill()
      g.save()
      g.clip()
      g.fillStyle = tone
      oval(cx - r * 0.14, cy - r * 0.18, r, r * e, a); g.fill()
      g.fillStyle = shade(tone, 1.17)
      oval(cx - r * 0.42, cy - r * 0.4 * e, r * 0.3, r * 0.17, a); g.fill()
      g.restore()
    }
  }
}, true)
if (GRAVEL_TEX) GRAVEL_TEX.anisotropy = 4
const GRAVEL_MAT = new THREE.MeshToonMaterial({ map: GRAVEL_TEX })
GRAVEL_MAT.name = 'ShopGravel'
/**
 * the curb's and the stepping stones' granite: the way in's steps' own (item 1009, the owner's 「請用 backing map 來做」 over the steps and
 * these stones, and 「階梯的與地基的石階不太同…須同步一下」: a picture of flecks drawn here, a repeat 0.2 across, beside the steps' fine
 * granite baked in blender/stonesteps.py): their picture, as the plinth has it (castleWall's graniteDetail, a repeat GRANITE_TILE across);
 * each stone's tint in its points, as the steps' are; its faces flat
 */
const STONE_MAT = new THREE.MeshToonMaterial({ map: graniteDetail(), vertexColors: true })
STONE_MAT.name = 'ShopCurb'
/**
 * (item 1083, the owner's 「草可以細緻、自然、多元些」: one kind it was, mondo grass, its blades thick) the grass's kinds side by side, each a
 * quarter of the picture (TUFT_KINDS): 0 mondo grass (竜のひげ: narrow dark blades arching out, finer and more of them than before), 1 fine
 * wild grass (thin, paler, nearer upright, a few seed heads), 2 clover (シロツメクサ: round leaflets in threes on short stalks, a white
 * flower or two over them), 3 foxtail (エノコログサ: thin stems nodding under fuzzy seed heads, blades at their foot); clear between
 */
const TUFT_KINDS = 4
const TUFT_TEX = signTexture(512, 128, (g) => {
  g.clearRect(0, 0, 512, 128)
  const rnd = seeded(726)
  const blade = (x0: number, base: number, lean: number, h: number, w0: number, c0: string, c1: string, c2: string) => {
    const tipX = base + lean * h * 0.62, tipY = 128 - h, cx = base + lean * h * 0.2, cy = 128 - h * 0.72
    const grad = g.createLinearGradient(0, 128, 0, tipY)
    grad.addColorStop(0, c0); grad.addColorStop(0.55, c1); grad.addColorStop(1, c2)
    g.fillStyle = grad
    g.beginPath()
    g.moveTo(x0 + base - w0 / 2, 128)
    g.quadraticCurveTo(x0 + cx - w0 * 0.45, cy, x0 + tipX, tipY)
    g.quadraticCurveTo(x0 + cx + w0 * 0.45, cy, x0 + base + w0 / 2, 128)
    g.closePath(); g.fill()
    return [x0 + tipX, tipY] as const
  }
  // (0: mondo grass)
  for (let i = 0; i < 26; i++) blade(0, 64 + (rnd() - 0.5) * 22, (rnd() - 0.5) * 1.8, 58 + rnd() * 62, 2.2 + rnd() * 1.2, '#1b3317', '#2d5427', i % 3 ? '#4b7a3c' : '#6a9552')
  // (1: fine wild grass, a seed head up the tip of every sixth blade)
  for (let i = 0; i < 34; i++) {
    const lean = (rnd() - 0.5) * 1.1
    const [tx, ty] = blade(128, 64 + (rnd() - 0.5) * 30, lean, 40 + rnd() * 80, 1.3 + rnd() * 0.9, '#2f4a1f', '#5a7f35', i % 2 ? '#93ad5a' : '#7fa04a')
    if (i % 6 === 0) {
      g.fillStyle = '#b9b27a'
      for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(tx - lean * k * 2.2, ty + k * 3, 1.3, 2, lean * 0.5, 0, Math.PI * 2); g.fill() }
    }
  }
  // (2: clover: a few blades of grass behind, the leaflets on their stalks low, two flowers on taller ones)
  for (let i = 0; i < 6; i++) blade(256, 64 + (rnd() - 0.5) * 40, (rnd() - 0.5) * 1.4, 26 + rnd() * 26, 1.6, '#2f4a1f', '#4f7432', '#6f9446')
  const stalk = (x: number, top: number, bend: number) => {
    g.strokeStyle = '#4c7a3a'; g.lineWidth = 1.4
    g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + bend, (128 + top) / 2, x + bend * 1.6, top); g.stroke()
    return x + bend * 1.6
  }
  for (let i = 0; i < 9; i++) {
    const x = 256 + 64 + (rnd() - 0.5) * 56, top = 128 - (22 + rnd() * 26), tx = stalk(x, top, (rnd() - 0.5) * 10)
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + (k - 1) * 2.1 + (rnd() - 0.5) * 0.3, r = 5.6 + rnd() * 1.4
      const lx = tx + Math.cos(a) * r * 0.9, ly = top + Math.sin(a) * r * 0.55
      g.fillStyle = i % 3 ? '#3f7a34' : '#4c8a3e'
      g.beginPath(); g.ellipse(lx, ly, r, r * 0.62, a, 0, Math.PI * 2); g.fill()
      g.strokeStyle = 'rgba(190,220,170,0.55)'; g.lineWidth = 1
      g.beginPath(); g.arc(lx, ly, r * 0.45, a + 2.2, a + 4.1); g.stroke()
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = 256 + 50 + i * 30 + (rnd() - 0.5) * 8, top = 128 - (58 + rnd() * 16), tx = stalk(x, top, (rnd() - 0.5) * 8)
    g.fillStyle = '#e8dccb'; g.beginPath(); g.arc(tx, top + 2, 7.5, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#f7f5ee'; g.beginPath(); g.arc(tx, top, 6.6, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(200,190,170,0.8)'
    for (let k = 0; k < 9; k++) { const a = rnd() * Math.PI * 2, r = rnd() * 5; g.fillRect(tx + Math.cos(a) * r, top + Math.sin(a) * r, 1, 1) }
  }
  // (3: foxtail: blades at its foot, then the stems, each nodding under its head)
  for (let i = 0; i < 9; i++) blade(384, 64 + (rnd() - 0.5) * 30, (rnd() - 0.5) * 1.5, 30 + rnd() * 34, 2, '#2c4a1e', '#55793a', '#7d9c4c')
  for (let i = 0; i < 5; i++) {
    const x = 384 + 64 + (rnd() - 0.5) * 26, h = 82 + rnd() * 36, lean = (rnd() - 0.5) * 34
    const tx = x + lean, ty = 128 - h
    g.strokeStyle = '#5f8a3c'; g.lineWidth = 1.3
    g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + lean * 0.2, 128 - h * 0.7, tx, ty); g.stroke()
    const nod = Math.sign(lean || 1) * (0.35 + rnd() * 0.35)
    g.save(); g.translate(tx, ty); g.rotate(nod)
    g.fillStyle = '#b8bf73'; g.beginPath(); g.ellipse(0, 9, 3.6, 10, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(214,214,150,0.9)'; g.lineWidth = 0.8
    for (let k = 0; k < 14; k++) { const y = 1 + k * 1.3, sd = k % 2 ? 1 : -1; g.beginPath(); g.moveTo(sd * 2.6, y); g.lineTo(sd * 5.4, y - 2.2); g.stroke() }
    g.restore()
  }
})
const TUFT_MAT = new THREE.MeshToonMaterial({ map: TUFT_TEX, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true })
TUFT_MAT.name = 'ShopTuft'
/** each kind's shape: three cards crossed, so wide across and so high (each its quarter of the picture), their foot at 0 (their normals up:
 * lit as the ground round them is): mondo grass as it was; the fine grass a little taller, the clover low, the foxtail tallest */
const TUFT_SIZE: readonly [number, number][] = [[0.15, 0.12], [0.15, 0.14], [0.13, 0.075], [0.15, 0.2]]
/** (item 1292, the owner's 「花草穿過盤子?」: the plate put down for the cat stood in a tuft, its blades up through the plate) where the tufts
 * stand (the floor's frame, as the cat's street has it): each its root and how far round it its blades come up out of the ground (their feet
 * within the middle third of its cards: TUFT_FOOT of a card's width either way), for what's put down out there to keep clear of them
 * (guestbar/strayCat's plate); laid out again with the ground */
export const TUFT_ROOTS: { x: number; z: number; r: number }[] = []
const TUFT_FOOT = 0.17
const TUFT_GEOS = TUFT_SIZE.map(([w, h], kind) => {
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = []
  const u0 = kind / TUFT_KINDS + 0.002, u1 = (kind + 1) / TUFT_KINDS - 0.002
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3, c = Math.cos(a) * w / 2, sn = Math.sin(a) * w / 2, n = pos.length / 3
    pos.push(-c, 0, -sn, c, 0, sn, c, h, sn, -c, h, -sn)
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1)
    for (let q = 0; q < 4; q++) nor.push(0, 1, 0)
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
})
/** (item 1083) the kinds' shares (mondo grass, fine grass, clover, foxtail): along the plinth's foot and the curb, at the corners, out over
 * the earth; a clump mostly the one kind */
const EDGE_MIX = [0.5, 0.3, 0.15, 0.05], CORNER_MIX = [0.35, 0.25, 0.15, 0.25], OPEN_MIX = [0.15, 0.4, 0.3, 0.15]
/** each kind's tints, one to a tuft in turn */
const TUFT_TINTS = [['#ffffff', '#e4eed6', '#d4e4c4', '#f2f6e6'], ['#ffffff', '#f2f0d8', '#e8efd0', '#fffbe6'], ['#ffffff', '#eef4e8', '#f6f6f0'],
  ['#ffffff', '#f4ecd2', '#ece6c8']]
/**
 * (item 1083, the owner's 「我需要泥土地有點厚度」: its edge was a sheet's, thin as paper over the dark past it) the earth's side, down from its
 * edge all round: how deep, how far its foot's drawn in under it (cut soil, a little crumbled), how much of it one repeat of its picture
 * covers; the picture: a crumb of its tan top, then darker soil in uneven bands, small stones in it, a few roots down from the top, its foot
 * darkest (v: 1 its top, 0 its foot)
 */
const EARTH_DEPTH = 0.085, SIDE_IN = 0.012, SIDE_TILE = 0.7
const SIDE_TEX = signTexture(256, 64, (g) => {
  const rnd = seeded(1083)
  const grad = g.createLinearGradient(0, 0, 0, 64)
  grad.addColorStop(0, 'rgb(132,104,76)'); grad.addColorStop(0.14, 'rgb(112,86,62)'); grad.addColorStop(0.2, 'rgb(98,74,54)')
  grad.addColorStop(0.75, 'rgb(80,60,44)'); grad.addColorStop(1, 'rgb(58,43,32)')
  g.fillStyle = grad
  g.fillRect(0, 0, 256, 64)
  // (bands, wavering across: a paler one, a darker one; tiling across the picture's width)
  for (const [y0, rgb, a] of [[22, '128,100,72', 0.35], [36, '70,52,38', 0.4], [48, '118,92,66', 0.25]] as const) {
    g.fillStyle = `rgba(${rgb},${a})`
    g.beginPath(); g.moveTo(0, y0)
    for (let x = 0; x <= 256; x += 8) g.lineTo(x, y0 + Math.sin((x / 256) * Math.PI * 2 * 3 + y0) * 2.2 + Math.sin((x / 256) * Math.PI * 2 * 7) * 1.1)
    for (let x = 256; x >= 0; x -= 8) g.lineTo(x, y0 + 5 + Math.sin((x / 256) * Math.PI * 2 * 2 + y0) * 1.8)
    g.closePath(); g.fill()
  }
  // (grit)
  for (let i = 0; i < 1400; i++) { g.fillStyle = i % 3 ? 'rgba(50,38,28,0.35)' : 'rgba(170,146,116,0.3)'; g.fillRect(rnd() * 256, 10 + rnd() * 54, 1, 1) }
  // (small stones: lit from above, a shadow under)
  // (muted, set in the soil's own tones: bright, they read as snow on it)
  for (let i = 0; i < 18; i++) {
    const x = rnd() * 256, y = 14 + rnd() * 44, rx = 1.2 + rnd() * 1.8, ry = rx * (0.55 + rnd() * 0.3)
    g.fillStyle = 'rgba(30,22,16,0.45)'; g.beginPath(); g.ellipse(x + 0.5, y + 0.9, rx, ry, 0, 0, Math.PI * 2); g.fill()
    const t = 92 + rnd() * 34
    g.fillStyle = `rgb(${t},${t - 8},${t - 18})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(196,184,160,0.28)'; g.beginPath(); g.ellipse(x - rx * 0.25, y - ry * 0.4, rx * 0.45, ry * 0.3, 0, 0, Math.PI * 2); g.fill()
  }
  // (roots: thin, dark, down from the top crumb, wandering)
  g.strokeStyle = 'rgba(48,34,24,0.7)'; g.lineWidth = 0.9
  for (let i = 0; i < 9; i++) {
    let x = rnd() * 256, y = 6 + rnd() * 4
    g.beginPath(); g.moveTo(x, y)
    for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 7; y += 2 + rnd() * 4; g.lineTo(x, y) }
    g.stroke()
  }
  // (the top's crumb: a ragged lighter lip)
  g.fillStyle = 'rgba(150,120,88,0.9)'
  for (let x = 0; x < 256; x += 2) g.fillRect(x, 0, 2, 3 + Math.round(rnd() * 3))
}, true)
const SIDE_MAT = new THREE.MeshToonMaterial({ map: SIDE_TEX })
SIDE_MAT.name = 'ShopEarthSide'
/** the earth's side round its outline (`sq`'s box, its corners rounded `rr`): straight runs cut every ~0.2, each corner in ten steps; its top
 * at the earth's level, its foot EARTH_DEPTH down (a little more or less along it) and SIDE_IN under; each quad facing out */
function earthSide(sq: Rect, rr: number, rnd: () => number) {
  const [x0, z0, x1, z1] = sq
  const pts: [number, number, number, number][] = []
  const run = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 0.2))
    for (let i = 0; i < n; i++) pts.push([ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, nx, nz])
  }
  const arc = (cx: number, cz: number, from: number) => {
    for (let i = 0; i < 10; i++) {
      const a = from + (i / 10) * (Math.PI / 2)
      pts.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr, Math.cos(a), Math.sin(a)])
    }
  }
  run(x0 + rr, z0, x1 - rr, z0, 0, -1); arc(x1 - rr, z0 + rr, -Math.PI / 2)
  run(x1, z0 + rr, x1, z1 - rr, 1, 0); arc(x1 - rr, z1 - rr, 0)
  run(x1 - rr, z1, x0 + rr, z1, 0, 1); arc(x0 + rr, z1 - rr, Math.PI / 2)
  run(x0, z1 - rr, x0, z0 + rr, -1, 0); arc(x0 + rr, z0 + rr, Math.PI)
  const n = pts.length, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
  let along = 0
  const ph = [rnd() * 6.3, rnd() * 6.3]
  for (let i = 0; i <= n; i++) {
    const [x, z, nx, nz] = pts[i % n]
    if (i > 0) along += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1])
    const foot = EARTH_Y - EARTH_DEPTH * (1 + 0.12 * Math.sin(along * 7.1 + ph[0]) + 0.07 * Math.sin(along * 17.3 + ph[1]))
    // (its normal tipped a little up, as the cut face leans back toward its foot)
    const k = 1 / Math.hypot(1, SIDE_IN / EARTH_DEPTH)
    pos.push(x, EARTH_Y, z, x - nx * SIDE_IN, foot, z - nz * SIDE_IN)
    for (let q = 0; q < 2; q++) nor.push(nx * k, (SIDE_IN / EARTH_DEPTH) * k, nz * k)
    uv.push(along / SIDE_TILE, 0.99, along / SIDE_TILE, 0.01)
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  // (facing out: turned round if its first quad came out facing in)
  const p0 = new THREE.Vector3(pos[0], pos[1], pos[2]), p1 = new THREE.Vector3(pos[3], pos[4], pos[5]), p3 = new THREE.Vector3(pos[9], pos[10], pos[11])
  const face = new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3().subVectors(p3, p0))
  if (face.x * pts[0][2] + face.z * pts[0][3] < 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t }
    g.setIndex(idx)
  }
  return g
}

/** flat faces, each its own colour at each point: the stones' one mesh */
class Faces {
  pos: number[] = []
  nor: number[] = []
  col: number[] = []
  uv: number[] = []
  private n = new THREE.Vector3()
  private u = new THREE.Vector3()
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ca: THREE.Color, cb: THREE.Color, cc: THREE.Color) {
    this.n.subVectors(b, a).cross(this.u.subVectors(c, a)).normalize()
    const n = this.n, up = Math.abs(n.y) > 0.7, xs = Math.abs(n.x) > Math.abs(n.z)
    for (const [p, q] of [[a, ca], [b, cb], [c, cc]] as const) {
      this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.col.push(q.r, q.g, q.b)
      this.uv.push((up ? p.x : xs ? p.z : p.x) / GRANITE_TILE, (up ? p.z : p.y) / GRANITE_TILE)
    }
  }
  /** a quad a b c d (counter-clockwise seen from its front), its two top points' colour and its two bottom ones' */
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, ca: THREE.Color, cb: THREE.Color, cc: THREE.Color, cd: THREE.Color) {
    this.tri(a, b, c, ca, cb, cc); this.tri(a, c, d, ca, cc, cd)
  }
  /**
   * A stone: its outline (counter-clockwise from above, in x, z), its top at `top`, chamfered `ch` in round its edge and down `ch`, its
   * sides down to `foot`; its top's colour, its sides' at the shoulder and at the foot
   */
  stone(outline: [number, number][], top: number, foot: number, ch: number, cTop: THREE.Color, cSide: THREE.Color, cFoot: THREE.Color) {
    const n = outline.length
    const cx = outline.reduce((p, q) => p + q[0], 0) / n, cz = outline.reduce((p, q) => p + q[1], 0) / n
    const inner = outline.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz) || 1; return [x - (x - cx) / d * ch, z - (z - cz) / d * ch] as [number, number] })
    const V = (p: [number, number], y: number) => new THREE.Vector3(p[0], y, p[1])
    const lit = cTop.clone().multiplyScalar(1.07)
    // (its top: the inner outline, in triangles that don't all meet at one point; each turned to face up, whichever way it came)
    // (item 1009, the owner's wireframe of the stepping stones: ear-clipped (earcut), a nine-sided top came out in slivers fanned from one
    // corner; laid in a ladder across it instead, from its two ends in turn toward its middle (blender/common.py's ladder_fill), as many)
    const tris: [number, number, number][] = []
    for (let lo = 0, hi = n - 1, side = 0; hi - lo > 1; side ^= 1) {
      if (side === 0) { tris.push([lo, lo + 1, hi]); lo++ } else { tris.push([lo, hi - 1, hi]); hi-- }
    }
    for (const [i, j, k] of tris) {
      const A = inner[i], B = inner[j], C = inner[k]
      const up = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) < 0
      this.tri(V(A, top), V(up ? B : C, top), V(up ? C : B, top), cTop, cTop, cTop)
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      // (the chamfer round it, catching the light; then its side down to its foot, darker toward it)
      this.quad(V(outline[i], top - ch), V(outline[j], top - ch), V(inner[j], top), V(inner[i], top), lit, lit, lit, lit)
      this.quad(V(outline[i], foot), V(outline[j], foot), V(outline[j], top - ch), V(outline[i], top - ch), cFoot, cFoot, cSide, cSide)
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    return g
  }
}

export const ShopGround = memo(function ShopGround({ building, plinth, plinthOut, door, front, stepsFoot, keep, bare, more }: {
  /** the building's footprint on the ground: its rects, [x0, z0, x1, z1] in the floor's frame */
  building: Rect[]
  /** its stone plinth (item 744, ShopBase's): the ring it stands proud of the footprint, and its face's runs; how far proud */
  plinth: PlinthPlan; plinthOut: number
  /** the doorway across x at the front; the front's z; where the stone steps out from it end */
  door: [number, number]; front: number; stepsFoot: number
  /** places on the earth no tuft, moss or leaf is put in (what stands there: the toilets' drain's basin and its damp, item 755) */
  keep?: Rect[]
  /** (item 1816) where the cats' cardboard box stands, and just before it; (item 1976) the yard's concrete: the tufts there taken away (after
   * all's laid: the rest stay put) */
  bare?: Rect[]
  more?: GroundMore
}) {
  const key = JSON.stringify([building, plinth, plinthOut, door, front, stepsFoot, keep, bare, more])
  const made = useMemo(() => {
    if (typeof document === 'undefined') return null
    const rnd = seeded(726)
    // (item 1011, the owner's 「門口碎石地板往橫的延伸，泥土地內縮」, a red frame along the front from the door's bed to the building's corner:
    // the bed run on along the front, as deep, to the corner on the door's far side from the bamboo's planter, its end flush with the plinth
    // round the corner; the band of earth before the door, with its last stepping stone, as it was)
    // (item 1548, the owner's 「這個碎石地延伸，旁邊周圍也得等距比較均勻」: and on past the door's bamboo's pot at its other end, round the
    // building's corner there, the pot on the gravel; the earth's square (sq, worked out here for the tufts out over it as well) EARTH_REACH
    // past the curb or the plinth, whichever's outermost, on every side: item 1049 had it that far past the building's footprint at the sides
    // and back (under the plinth: 32 past it to see), 27 past the curb at the bed's end by the dumpster, 42 before the bed (the last stepping
    // stone, 28 cm past the curb, within its full colour), and 56 past the pot at the other end (20 past where it had stood before item 1074))
    const { bed: apron, pot, sq, all } = streetGround(building, plinthOut, door, front)
    // (the bed before the door only (item 741): none round the building; its edge round the plinth (its ledge), its curb's end against the
    // plinth's side where it's laid on past the building's corner (item 1548))
    const plan = groundPlan([...building, ...plinth.ledge], 0, apron)
    const bx = building.flatMap((r) => [r[0], r[2]]), bz = building.flatMap((r) => [r[1], r[3]])
    // ---- the gravel: its cells, the picture laid on by where they are (one repeat a GRAVEL_TILE)
    const gp: number[] = [], gu: number[] = [], gn: number[] = []
    for (const [x0, z0, x1, z1] of plan.gravel) {
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) {
        gp.push(x, GRAVEL_Y, z); gn.push(0, 1, 0); gu.push(x / GRAVEL_TILE, -z / GRAVEL_TILE)
      }
    }
    const gravel = new THREE.BufferGeometry()
    gravel.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3))
    gravel.setAttribute('normal', new THREE.Float32BufferAttribute(gn, 3))
    gravel.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2))
    // ---- the stepping stones: from the steps' foot out to the street, the doorway's middle, each a little off the line and turned
    const mid = (door[0] + door[1]) / 2, apronEnd = front + APRON_OUT
    // (as many as the bed has room for between the steps' foot and its curb (three it had, item 833 shortened it), spread evenly; and one
    // over the curb on the earth)
    const stepAt: [number, number, number][] = []
    const bedLen = apronEnd - stepsFoot, nStep = Math.max(1, Math.floor((bedLen - 0.12) / STEP_PITCH))
    for (let k = 0; k < nStep; k++) stepAt.push([mid + [0, 0.06, -0.05][k % 3], stepsFoot + ((k + 0.5) * bedLen) / nStep, [0.12, -0.18, 0.08][k % 3]])
    stepAt.push([mid + 0.04, apronEnd + CURB_W + 0.03 + STEP_RZ, -0.1])
    // ---- the curb: its stones along the bed's outer edge
    const curb = curbStones(plan.runs, CURB_W, CURB_LEN, CURB_SPREAD, CURB_JOINT, [], 725)
    const f = new Faces()
    // (item 1009: each stone's tint over the steps' granite, as the steps' wall's stones are (blender/stonesteps.py's WALL_TINTS, as seen);
    // greys over a near-white picture of flecks they were)
    const greys = [[1.0, 1.0, 1.0], [0.99, 0.975, 0.95], [0.94, 0.955, 0.98], [0.9, 0.895, 0.89], [0.96, 0.96, 0.955]]
      .map(([r, g, b]) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace))
    for (const s of curb) {
      const c = greys[Math.floor(rnd() * greys.length)].clone().multiplyScalar(0.94 + rnd() * 0.1)
      const top = CURB_TOP + (rnd() - 0.5) * 0.006, turn = (rnd() - 0.5) * 0.02
      const hl = s.len / 2, hw = CURB_W / 2
      const local: [number, number][] = s.along === 'x' ? [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]] : [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]
      const co = Math.cos(turn), si = Math.sin(turn)
      const outline = local.map(([x, z]) => [s.x + x * co - z * si, s.z + x * si + z * co] as [number, number])
      // (counter-clockwise from above, as the stone's faces are made: x then z the other way round)
      f.stone(outline.reverse(), top, EARTH_Y, 0.006, c, c.clone().multiplyScalar(0.8), c.clone().multiplyScalar(0.52))
    }
    // (item 1009: the steps' own tints over their granite (stonesteps.py's STEP_TINTS, as seen))
    const stoneTones = [[1.0, 1.0, 1.0], [1.0, 0.97, 0.92], [0.93, 0.95, 0.98], [0.96, 0.95, 0.94]]
      .map(([r, g, b]) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace))
    for (const [sx, sz, turn] of stepAt) {
      const n = 9, outline: [number, number][] = []
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.25, r = 1 + (rnd() - 0.5) * 0.12
        const x = Math.cos(a) * STEP_RX * r, z = Math.sin(a) * STEP_RZ * r
        outline.push([sx + x * Math.cos(turn) - z * Math.sin(turn), sz + x * Math.sin(turn) + z * Math.cos(turn)])
      }
      const c = stoneTones[Math.floor(rnd() * stoneTones.length)]
      f.stone(outline.reverse(), STEP_TOP, EARTH_Y, 0.012, c, c.clone().multiplyScalar(0.74), c.clone().multiplyScalar(0.5))
    }
    const stones = f.geometry()
    // ---- the edges the earth's moss, leaves and tufts keep to: the plinth's foot (its face) and the bed's curb's outer side; none in the
    // bed, on its curb or on the way out
    const edges: { r: Run; off: number }[] = [...plinth.runs.map((r) => ({ r, off: 0.004 })), ...plan.runs.map((r) => ({ r, off: CURB_W }))]
    // (item 1548: its back's curb too, where it's laid on past the building's corner, its back to the earth along the building's side)
    const clearOfWay = (x: number, z: number) => !(z > front && Math.abs(x - mid) < STEP_RX + 0.2) &&
      !(x > apron[0] - CURB_W - 0.04 && x < apron[2] + CURB_W + 0.04 && z > apron[1] - CURB_W - 0.04 && z < apron[3] + CURB_W + 0.04) &&
      !(keep ?? []).some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1) &&
      // (nor under the bamboo's pot, or against its sides: a tuft in its wall (item 1049))
      !(x > pot[0] - 0.06 && x < pot[2] + 0.06 && z > pot[1] - 0.06 && z < pot[3] + 0.06)
    // ---- the tufts (item 833, the owner's 「泥土地上的草可以多種一點、自然些」: they were clumps of one to three, 0.7 to 1.6 apart, only along
    // the edges, a row of them): along the plinth's foot and the curb in clumps closer together and fuller (two to five, the middle one the
    // biggest, the rest smaller round it), a cluster at each outer corner; and out over the earth, a clump here and there, thicker close in
    // under the building (damp, nobody walks there) and thinning out toward the earth's edge; none on the way in
    // (item 1083: each tuft its kind (TUFT_KINDS), a clump mostly the one kind, by the place's shares (EDGE_MIX, CORNER_MIX, OPEN_MIX);
    // drawn from a draw of their own, so every tuft, and all after them, stands where it did)
    const tufts: [number, number, number, number, number][] = []
    const kindRnd = seeded(10830)
    const pickKind = (mix: readonly number[]) => {
      let r = kindRnd() * mix.reduce((t, w) => t + w, 0)
      for (let k = 0; k < mix.length; k++) { r -= mix[k]; if (r < 0) return k }
      return 0
    }
    const clump = (cx: number, cz: number, n: number, spread: number, big: number, mix: readonly number[]) => {
      const first = pickKind(mix)
      for (let k = 0; k < n; k++) {
        const a = rnd() * Math.PI * 2, d = k === 0 ? 0 : spread * (0.45 + rnd() * 0.55)
        const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d
        const kind = k === 0 || kindRnd() < 0.75 ? first : pickKind(mix)
        if (clearOfWay(x, z)) tufts.push([x, z, rnd() * Math.PI * 2, big * (k === 0 ? 1 : 0.55 + rnd() * 0.35), kind])
      }
    }
    for (const { r, off } of edges) {
      const alongX = r.out[0] === 0, s0 = alongX ? r.a[0] : r.a[1], s1 = alongX ? r.b[0] : r.b[1]
      const edge = alongX ? r.a[1] : r.a[0], ox = r.out[0], oz = r.out[1]
      for (let s = s0 + 0.15 + rnd() * 0.3; s < s1 - 0.15; s += 0.32 + rnd() * 0.6) {
        const out = off + 0.07 + rnd() * 0.12
        clump(alongX ? s : edge + ox * out, alongX ? edge + oz * out : s, 2 + Math.floor(rnd() * 4), 0.075, 0.85 + rnd() * 0.5, EDGE_MIX)
      }
      for (const [conv, p, dir] of [[r.convexA, r.a, -1], [r.convexB, r.b, 1]] as const) {
        if (!conv) continue
        const along = (alongX ? p[0] : p[1]) + dir * (0.08 + rnd() * 0.08), out = off + 0.1 + rnd() * 0.06
        clump(alongX ? along : edge + ox * out, alongX ? edge + oz * out : along, 4 + Math.floor(rnd() * 3), 0.09, 1.05 + rnd() * 0.3, CORNER_MIX)
      }
    }
    // (out over the earth: tried at random over its square, taken the more often the nearer the building's plinth (clear of it by a hand))
    {
      // (item 1002: out before the front as far as the earth goes; item 1049: over its square, its front and its far side as they are now)
      const [ex0, ez0, ex1, ez1] = sq
      const awayOf = (x: number, z: number) => Math.min(...building.map(([a0, b0, a1, b1]) => Math.max(a0 - x, x - a1, b0 - z, z - b1, -1e9)))
      const tries = Math.round((ex1 - ex0) * (ez1 - ez0) * 6)
      for (let i = 0; i < tries; i++) {
        const x = ex0 + 0.06 + rnd() * (ex1 - ex0 - 0.12), z = ez0 + 0.06 + rnd() * (ez1 - ez0 - 0.12)
        const away = awayOf(x, z)
        if (away < plinthOut + 0.08) continue
        if (rnd() > 0.1 + 0.55 * (1 - THREE.MathUtils.smoothstep(away, plinthOut + 0.1, EARTH_REACH))) continue
        clump(x, z, 1 + Math.floor(rnd() * 3), 0.06, 0.6 + rnd() * 0.55, OPEN_MIX)
      }
    }
    // ---- the earth round the building and past the curb: its picture, faded out at its edge. (item 828, the owner's 「泥土地要正方形」, red
    // rings round three jogs in its edge, as item 765's 「泥土地必須要方的」: it was each of the building's rects EARTH_REACH out, put
    // together, so wherever the building stepped in or out (the toilets' block, the stock room, the wing, the genkan's corner) its edge
    // stepped with it, notched and jogged) one square: the building's whole extent EARTH_REACH out all round, its corners square; and the
    // band before the door out past the bed's curb as before (item 752: 「除了玄關」; item 1049: the whole front as far out, no band of its own)
    // (item 1002, the owner's 「前面泥土地需多出這一區塊」: the strip before the building's whole front framed; item 1011, the owner's
    // 「泥土地內縮」: the gravel along the front, the earth's front drawn in to 14 cm past its curb, a band before the door alone out 48 cm
    // past it for its last stepping stone. Item 1049 (the owner's 「沒分佈均勻」): one square (sq), as far past the curb along the whole
    // front. The square and that band put together smoothly bulged out past both where they shared a side (the far one: eased 5 cm out), past
    // the picture's edge there, cut hard (the 「有的地方硬」 beside the bamboo: its fade 3 cm wide there, 10 everywhere else))
    // (item 1976: out to the whole ground's own edge now; its picture as far as the road before the shop, which lies over the rest)
    const shapes: Rect[] = [all]
    const X0 = Math.min(...shapes.map((r) => r[0])) - EARTH_FADE, X1 = Math.max(...shapes.map((r) => r[2])) + EARTH_FADE
    const Z0 = Math.min(...shapes.map((r) => r[1])) - EARTH_FADE, Z1 = sq[3] + 2 * EARTH_FADE
    const W = X1 - X0, H = Z1 - Z0
    // (item 1976: as fine as its 1024 across let it be: 83 to a unit)
    const fine = Math.min(EARTH_PX, 1024 / Math.max(W, H))
    const cw = Math.round(W * fine), ch = Math.round(H * fine)
    const sx = cw / W, sz = ch / H
    const px = (v: number) => (v - X0) * sx, pz = (v: number) => (v - Z0) * sz
    const c = document.createElement('canvas')
    c.width = cw; c.height = ch
    const g = c.getContext('2d')!
    // (tamped earth dried pale in the sun, a warm tan: a dark brown read as a shadow round the shop as it faded out)
    g.fillStyle = 'rgb(140,112,82)'
    g.fillRect(0, 0, cw, ch)
    const blob = (x: number, y: number, r: number, rgb: string, a: number) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`)
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2)
    }
    // (drier and damper patches, broad and soft; mottling; grit)
    const patch: [string, number][] = [['168,140,106', 0.16], ['106,82,60', 0.14], ['94,74,54', 0.1], ['156,128,94', 0.14]]
    for (let i = 0; i < 140; i++) blob(rnd() * cw, rnd() * ch, (0.15 + rnd() * 0.4) * sx, ...patch[i % 4])
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = i % 2 ? 'rgba(168,140,106,0.13)' : 'rgba(92,72,52,0.13)'
      g.beginPath(); g.arc(rnd() * cw, rnd() * ch, (0.012 + rnd() * 0.03) * sx, 0, Math.PI * 2); g.fill()
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = i % 3 ? 'rgba(82,64,46,0.4)' : 'rgba(208,190,162,0.4)'; g.fillRect(rnd() * cw, rnd() * ch, 1, 1) }
    // (the way out from the last stepping stone to the street, trodden paler (item 1002: a little, as the rest's one colour))
    g.save()
    g.filter = `blur(${Math.round(0.08 * sx)}px)`
    g.fillStyle = 'rgba(186,162,128,0.18)'
    g.beginPath(); g.ellipse(px(mid + 0.02), pz(apronEnd + 0.55), 0.3 * sx, 0.55 * sz, 0, 0, Math.PI * 2); g.fill()
    g.restore()
    // (small stones, each with its shadow)
    const pebble = ['rgb(150,142,128)', 'rgb(126,118,106)', 'rgb(168,160,146)', 'rgb(108,100,90)']
    for (let i = 0; i < 420; i++) {
      const x = rnd() * cw, y = rnd() * ch, r = (0.006 + rnd() * rnd() * 0.016) * sx, a = rnd() * Math.PI
      g.fillStyle = 'rgba(38,28,20,0.35)'; g.beginPath(); g.ellipse(x + r * 0.3, y + r * 0.4, r, r * 0.7, a, 0, Math.PI * 2); g.fill()
      g.fillStyle = pebble[i % 4]; g.beginPath(); g.ellipse(x, y, r, r * 0.7, a, 0, Math.PI * 2); g.fill()
    }
    // (moss along the plinth's foot and the curb, thicker toward their corners, in the damp they keep; and in patches here and there)
    const moss = ['74,100,50', '92,122,60', '62,86,42', '104,130,66']
    for (const { r, off } of edges) {
      const alongX = r.out[0] === 0, s0 = alongX ? r.a[0] : r.a[1], s1 = alongX ? r.b[0] : r.b[1]
      const edge = alongX ? r.a[1] : r.a[0], ox = r.out[0], oz = r.out[1]
      for (let s = s0; s < s1; s += 0.025) {
        const nearEnd = Math.min(s - s0, s1 - s), thick = nearEnd < 0.5 ? 0.85 : 0.35
        if (rnd() > thick) continue
        const out = off + 0.004 + rnd() * rnd() * 0.09
        const x = alongX ? s : edge + ox * out, z = alongX ? edge + oz * out : s
        if (clearOfWay(x, z)) blob(px(x), pz(z), (0.012 + rnd() * 0.03) * sx, moss[Math.floor(rnd() * 4)], 0.55 + rnd() * 0.3)
      }
    }
    // (an edge at random, a long one more often than a short: and a spot along it)
    const lens = edges.map(({ r }) => Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1])), total = lens.reduce((p, q) => p + q, 0)
    const pick = () => { let t = rnd() * total, i = 0; while (i < lens.length - 1 && t > lens[i]) t -= lens[i++]; return edges[i] }
    for (let i = 0; i < (total > 0 ? 26 : 0); i++) {
      const { r, off } = pick(), alongX = r.out[0] === 0
      const s = (alongX ? r.a[0] : r.a[1]) + rnd() * ((alongX ? r.b[0] - r.a[0] : r.b[1] - r.a[1]))
      const out = off + 0.05 + rnd() * (EARTH_BAND - 0.05), edge = alongX ? r.a[1] : r.a[0]
      const x = alongX ? s : edge + r.out[0] * out, z = alongX ? edge + r.out[1] * out : s
      if (!clearOfWay(x, z)) continue
      for (let k = 0; k < 7; k++) blob(px(x + (rnd() - 0.5) * 0.12), pz(z + (rnd() - 0.5) * 0.12), (0.02 + rnd() * 0.04) * sx, moss[k % 4], 0.5)
    }
    // (fallen leaves, dry and curled: a few blown up against the plinth and the curb, the rest about the earth)
    const leaf = ['150,88,40', '178,120,48', '118,70,36', '190,148,70', '140,60,34']
    for (let i = 0; i < (total > 0 ? 38 : 0); i++) {
      const { r, off } = pick(), alongX = r.out[0] === 0
      const s = (alongX ? r.a[0] : r.a[1]) + rnd() * ((alongX ? r.b[0] - r.a[0] : r.b[1] - r.a[1]))
      const out = off + (i % 3 ? 0.01 + rnd() * 0.05 : 0.05 + rnd() * (EARTH_BAND - 0.02)), edge = alongX ? r.a[1] : r.a[0]
      const ex = alongX ? s : edge + r.out[0] * out, ez = alongX ? edge + r.out[1] * out : s
      if (!clearOfWay(ex, ez)) continue
      const x = px(ex), y = pz(ez)
      const L = (0.022 + rnd() * 0.02) * sx, a = rnd() * Math.PI * 2, col = leaf[Math.floor(rnd() * leaf.length)]
      g.save(); g.translate(x, y); g.rotate(a)
      g.fillStyle = 'rgba(30,20,12,0.3)'; g.beginPath(); g.ellipse(L * 0.12, L * 0.16, L, L * 0.42, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = `rgb(${col})`; g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -L * 0.62, L, 0); g.quadraticCurveTo(0, L * 0.62, -L, 0); g.fill()
      g.strokeStyle = 'rgba(70,40,20,0.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-L * 1.25, 0); g.lineTo(L * 0.9, 0); g.stroke()
      g.restore()
    }
    // (a few weeds where it thins out)
    for (const r of [sq]) {
      const per = 2 * ((r[2] - r[0]) + (r[3] - r[1]))
      for (let i = 0; i < per * 2.2; i++) {
        const t = rnd() * per, w = r[2] - r[0], h = r[3] - r[1], o = 0.02 + rnd() * 0.12
        const [ex, ez] = t < w ? [r[0] + t, r[1] - o] : t < w + h ? [r[2] + o, r[1] + t - w] : t < 2 * w + h ? [r[2] - (t - w - h), r[3] + o] : [r[0] - o, r[3] - (t - 2 * w - h)]
        const x = px(ex), y = pz(ez)
        g.strokeStyle = rnd() < 0.5 ? 'rgba(74,96,48,0.7)' : 'rgba(96,114,58,0.65)'
        g.lineWidth = 1.2
        for (let j = 0; j < 4; j++) {
          const a = -Math.PI / 2 + (rnd() - 0.5) * 1.6, l = (0.018 + rnd() * 0.026) * sx
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
        }
      }
    }
    // (and damper, darker, close in under the building: in the shade of its eaves the earth keeps the wet longest; fading out from the
    // plinth's foot over a few hand's breadths (item 752's 「泥土地要有漸層」). Its rectangles filled as one, then blurred and laid over at half
    // (item 780: each drawn blurred at half on its own, it was darker where two met))
    const damp = document.createElement('canvas')
    damp.width = cw; damp.height = ch
    const kg = damp.getContext('2d')!
    kg.fillStyle = 'rgb(58,40,24)'
    for (const [a0, b0, a1, b1] of building) kg.fillRect(px(a0 - 0.05), pz(b0 - 0.05), (a1 - a0 + 0.1) * sx, (b1 - b0 + 0.1) * sz)
    g.save()
    g.filter = `blur(${Math.round(0.14 * sx)}px)`
    // (item 1002, the owner's 「泥土地顏色應該一致」: a hint of it, not a darker band of its own round the building (it was at half))
    g.globalAlpha = 0.18
    g.drawImage(damp, 0, 0)
    g.restore()
    // (how far in from its whole outline each pixel is, in units, outside less than 0: the most, over its shapes, of a shape's least way to
    // its sides (measured as a square is, so its corners stay square). Its rim's dust and its fade from it, not from each shape on its own
    // (item 780, the owner's 「而且不要有這種接口」: each shape's outline was stroked darker, and where one ran on inside another, the bed's
    // band's side across the narrow band before the shop's front, it was a dark seam out from the shop's corner))
    // (item 1002: each shape a box with its corners rounded EARTH_ROUND (a rounded box's distance), the two put together smoothly, so the
    // corner where the band before the door meets the square rounds too; inside, how far in, as before)
    const deep = earthDeep(shapes, X0, Z0, sx, sz, cw, ch, EARTH_ROUND)
    // (its colour and its fade put together by hand, not cut out on the canvas: a canvas keeps nothing of a colour where it's wholly clear
    // (black there), and the picture's smaller copies averaged that black into its edge, a dark ring round it as it faded. Each pixel the
    // earth's own colour, clear or not; drier and paler toward its edge, as earth nobody waters is (it fades out to dust, not to a dark
    // smudge): a pale coat within 0.05 of its outline, gone 0.15 in; its edge faded out over EARTH_SOFT each side of the outline (item 779).
    // Rows turned over as the plane lays them (the canvas's top at Z0))
    const col = g.getImageData(0, 0, cw, ch).data
    const data = new Uint8Array(cw * ch * 4)
    const ease = THREE.MathUtils.smoothstep
    for (let y = 0; y < ch; y++) {
      const from = y * cw * 4, to = (ch - 1 - y) * cw * 4
      for (let x = 0; x < cw; x++) {
        // (item 1002: the dust toward its edge a touch, not a pale rim of its own (it was 0.62))
        // (item 1083: its outermost band paler still, where it was fainter (item 828): its edge solid now, its side under it)
        const i = x * 4, d = deep[y * cw + x]
        // (item 1833: past where any of it reaches, all but its rim: the earth's own colour as it is)
        if (d >= EARTH_PLAIN) {
          data[to + i] = col[from + i]; data[to + i + 1] = col[from + i + 1]; data[to + i + 2] = col[from + i + 2]; data[to + i + 3] = 255
          continue
        }
        const du = 0.15 * (1 - ease(d, 0.05, 0.15)) + EARTH_EDGE * (1 - ease(d, 0, EARTH_THIN))
        data[to + i] = col[from + i] + (200 - col[from + i]) * du
        data[to + i + 1] = col[from + i + 1] + (182 - col[from + i + 1]) * du
        data[to + i + 2] = col[from + i + 2] + (152 - col[from + i + 2]) * du
        data[to + i + 3] = 255 * ease(d, -EARTH_SOFT, EARTH_SOFT)
      }
    }
    const tex = new THREE.DataTexture(data, cw, ch, THREE.RGBAFormat)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.magFilter = THREE.LinearFilter
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.generateMipmaps = true
    tex.anisotropy = 4
    tex.needsUpdate = true
    const earthMat = new THREE.MeshToonMaterial({ map: tex, transparent: true, depthWrite: false })
    earthMat.name = 'ShopGround'
    const earth = new THREE.PlaneGeometry(W, H)
    // ---- where the puddles stand after rain (item 752): in the earth along the plinth's foot, a hand to a forearm out from it, clear of the
    // way out, the bed and what's kept clear; and one by the drain's basin, where its run-off gathers
    // (item 1341, the owner's 「下雨後應該會有水坑」, said again: they all stood along the plinth's foot round the building's sides and back,
    // out of the owner's view (in the free view one of them, 330 pixels of it; in the others none), and the rain falls before the door,
    // where there were none. Now first where the rain stands on a real shop's ground and the owner looks (PUDDLE_SPOTS): in the earth before
    // the door, either side of the trodden way out past the last stepping stone and along the bed's curb, where the water off the bed runs
    // to; and along the room's open side; then the plinth's foot round the rest (PUDDLES of them) and the drain's, as before. Each one's
    // outline as full as it gets on the earth (its square, its rounded corners), clear of the way, the bed, the pot and the others)
    const puddles: Puddle[] = []
    const rr = Math.min(EARTH_ROUND, (sq[2] - sq[0]) / 2, (sq[3] - sq[1]) / 2)
    const onEarth = (x: number, z: number) => {
      if (x < sq[0] + PUDDLE_MARGIN || x > sq[2] - PUDDLE_MARGIN || z < sq[1] + PUDDLE_MARGIN || z > sq[3] - PUDDLE_MARGIN) return false
      const cx = Math.min(Math.max(x, sq[0] + rr), sq[2] - rr), cz = Math.min(Math.max(z, sq[1] + rr), sq[3] - rr)
      return Math.hypot(x - cx, z - cz) <= rr - PUDDLE_MARGIN
    }
    const offBuilding = (x: number, z: number) => building.every(([a0, b0, a1, b1]) => x < a0 - plinthOut - 0.03 || x > a1 + plinthOut + 0.03 || z < b0 - plinthOut - 0.03 || z > b1 + plinthOut + 0.03)
    // (item 1341) the gravel bed and its curb, the drain's basin and the bamboo's pot, as clearOfWay has them, within `pad` of them; the way out
    const onStuff = (x: number, z: number, pad: number) =>
      (x > apron[0] - CURB_W - pad && x < apron[2] + CURB_W + pad && z > apron[1] - CURB_W - pad && z < apron[3] + CURB_W + pad) ||
      (keep ?? []).some(([x0, z0, x1, z1]) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad) ||
      (x > pot[0] - pad && x < pot[2] + pad && z > pot[1] - pad && z < pot[3] + pad)
    const onWay = (x: number, z: number) => z > front && Math.abs(x - mid) < STEP_RX + 0.2
    // (item 1341: its water's box as its shape has it (game/world/puddles' PUDDLE_BOX, its corners in to where its round pools reach) on the
    // earth, clear of the building, the way and what stands on the earth, right up against the bed's curb (where the water off the bed stands);
    // its soaked rim round it on the earth too, clear of the building and the way (under the curb's stones it's hidden). It was its shapes'
    // most reach all round, rim and all, kept as far off the curb as the tufts are: none fitted before the door nearer the curb than the
    // middle of the earth there, where the cats walk)
    const fits = (q: Puddle) => {
      const w = puddleWater(puddles.length % PUDDLE_POOLS.length, PUDDLE_UV, q, 1), c = Math.cos(w.turn), sn = Math.sin(w.turn), rim = PUDDLE_RIM * q.r
      for (const [ux, uz] of BOX_ROUND) {
        const k = ux && uz ? PUDDLE_CORNER : 1
        for (let edge = 0; edge < 2; edge++) {
          const lx = ux * (w.hx * k + edge * rim), lz = uz * (w.hz * k + edge * rim), x = w.x + lx * c + lz * sn, z = w.z - lx * sn + lz * c
          if (!onEarth(x, z) || !offBuilding(x, z) || onWay(x, z) || (edge === 0 && onStuff(x, z, 0.006))) return false
        }
      }
      return !puddles.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < (o.r * o.long + q.r * q.long) * PUDDLE_OUT + 0.06)
    }
    // (item 1341) the earth a cat walks on round them (WATER_GROUND): on it, clear of the building's plinth, the bed and its curb, the basin
    // and the pot, by WALK_EDGE
    const walkable = (x: number, z: number) => {
      if (x < sq[0] + WALK_EDGE || x > sq[2] - WALK_EDGE || z < sq[1] + WALK_EDGE || z > sq[3] - WALK_EDGE) return false
      const cx = Math.min(Math.max(x, sq[0] + rr), sq[2] - rr), cz = Math.min(Math.max(z, sq[1] + rr), sq[3] - rr)
      return Math.hypot(x - cx, z - cz) <= rr - WALK_EDGE && !onStuff(x, z, WALK_EDGE) &&
        building.every(([a0, b0, a1, b1]) => x < a0 - plinthOut - WALK_EDGE || x > a1 + plinthOut + WALK_EDGE || z < b0 - plinthOut - WALK_EDGE || z > b1 + plinthOut + WALK_EDGE)
    }
    // (each spot tried as drawn, then a little smaller, a few times, before it's left out)
    const put = (q: Puddle) => {
      for (let k = 0; k < 4; k++, q = { ...q, r: q.r * 0.85 }) if (fits(q)) { puddles.push(q); return }
    }
    {
      const bandIn = apron[3] + CURB_W, band = sq[3] - bandIn, way = STEP_RX + 0.2
      const bx0 = Math.min(...bx), bz0 = Math.min(...bz), bz1 = Math.max(...bz), side = (sq[0] + bx0 - plinthOut) / 2
      for (const s of PUDDLE_SPOTS) {
        if (s.at === 'way') {
          const half = s.r * s.long * PUDDLE_OUT
          put({ x: mid + s.dir * (way + half + 0.05 + s.along), z: bandIn + band * s.out, r: s.r, turn: s.turn, long: s.long })
        } else if (s.at === 'curb') {
          put({ x: apron[0] + (mid - way - apron[0]) * s.along, z: bandIn + band * s.out, r: s.r, turn: s.turn, long: s.long })
        } else put({ x: side, z: bz0 + (bz1 - bz0) * s.along, r: s.r, turn: Math.PI / 2 + s.turn, long: s.long })
      }
    }
    for (let tries = 0, n = 0; n < PUDDLES && tries < 200; tries++) {
      const { r, off } = pick()
      if (off !== 0.004) continue
      const alongX = r.out[0] === 0, s0 = alongX ? r.a[0] : r.a[1], s1 = alongX ? r.b[0] : r.b[1]
      if (s1 - s0 < 0.6) continue
      const s = s0 + 0.25 + rnd() * (s1 - s0 - 0.5), size = 0.07 + rnd() * 0.08, out = off + size + 0.05 + rnd() * (EARTH_REACH - 2 * size - 0.12)
      const edge = alongX ? r.a[1] : r.a[0], x = alongX ? s : edge + r.out[0] * out, z = alongX ? edge + r.out[1] * out : s
      if (!clearOfWay(x, z) || puddles.some((q) => Math.hypot(q.x - x, q.z - z) < q.r * q.long + size + 0.25)) continue
      if (bare?.some((b) => x > b[0] - size && x < b[2] + size && z > b[1] - size && z < b[3] + size)) continue
      puddles.push({ x, z, r: size, turn: rnd() * Math.PI, long: 1.2 + rnd() * 0.5 })
      n++
    }
    for (const [x0, , x1, z1] of (keep ?? []).slice(0, 1)) puddles.push({ x: (x0 + x1) / 2, z: z1 + 0.11, r: 0.095, turn: 0.3, long: 1.5 })
    // (item 1976: weeds and puddles out to the new edges, of a draw of their own: all the others stay as they were)
    if (more) {
      const r2 = seeded(19760)
      for (const [cx, cz, n, big] of more.tufts) for (let k = 0; k < n; k++) {
        const a = r2() * Math.PI * 2, d = k ? 0.035 + r2() * 0.045 : 0
        tufts.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d, r2() * Math.PI * 2, big * (k ? 0.55 + r2() * 0.35 : 1), Math.floor(r2() * TUFT_KINDS)])
      }
      puddles.push(...more.puddles)
    }
    // (no tuft stands in one: where the water stands the earth's bare, trodden and washed)
    for (let i = tufts.length - 1; i >= 0; i--) {
      const [x, z] = tufts[i]
      if (bare?.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3])) { tufts.splice(i, 1); continue }
      if (puddles.some((q) => {
        const c = Math.cos(q.turn), sn = Math.sin(q.turn), dx = x - q.x, dz = z - q.z
        const lx = (dx * c - dz * sn) / (q.r * q.long * PUDDLE_OUT + 0.04), lz = (dx * sn + dz * c) / (q.r * PUDDLE_OUT + 0.04)
        return lx * lx + lz * lz < 1
      })) tufts.splice(i, 1)
    }
    // (item 1083) its side down from its outline, all round
    const side = earthSide(all, Math.min(EARTH_ROUND, (all[2] - all[0]) / 2, (all[3] - all[1]) / 2), seeded(1083))
    const area = puddles.reduce((t, q) => t + q.r * q.r * q.long, 0)
    // (item 1341: each one's water where it stands as full as it's laid (WATER_GROUND), one kept for each)
    const water: PuddleWater[] = puddles.map(() => ({ x: 0, z: 0, hx: 0, hz: 0, turn: 0 }))
    return { gravel, stones, tufts, tex, earthMat, earth, side, ex: (X0 + X1) / 2, ez: (Z0 + Z1) / 2, puddles, area, water, walkable, sq: all }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  useEffect(() => () => { if (!made) return; made.gravel.dispose(); made.stones.dispose(); made.tex.dispose(); made.earthMat.dispose(); made.earth.dispose(); made.side.dispose() }, [made])
  // (item 1585) the earth's square as it's laid and the group it's laid in, for those walking on it to be kept to it (guestbar/onGround:
  // nobody drawn off it)
  const laid = useRef<THREE.Group>(null)
  useEffect(() => {
    const frame = laid.current
    GROUND_AREA.sq = made?.sq ?? null; GROUND_AREA.round = EARTH_ROUND; GROUND_AREA.frame = frame
    return () => { if (GROUND_AREA.frame === frame) { GROUND_AREA.sq = null; GROUND_AREA.frame = null } }
  }, [made])
  // (item 1292) where its tufts stand, for the plate put down out there to keep clear of them
  useEffect(() => {
    TUFT_ROOTS.length = 0
    for (const [x, z, , k, kind] of made?.tufts ?? []) TUFT_ROOTS.push({ x, z, r: TUFT_FOOT * TUFT_SIZE[kind][0] * k })
  }, [made])
  // (the tufts: every kind's in one mesh (one picture, one material), each tuft its place, turn, size and a little of its own green in its
  // points' colour; nothing of them moves. Item 1083 had a mesh of copies for each kind, four draws: one now, each tuft as it was (its
  // place, its height's share and its tint by its turn among its kind's))
  const tuftMesh = useMemo(() => {
    if (!made || !made.tufts.length) return null
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), v = new THREE.Vector3()
    const pos: number[] = [], uv: number[] = [], nor: number[] = [], rgb: number[] = [], idx: number[] = []
    const turnOf = new Array(TUFT_KINDS).fill(0)
    for (const [x, z, turn, k, kind] of made.tufts) {
      const i = turnOf[kind]++, geo = TUFT_GEOS[kind], tints = TUFT_TINTS[kind]
      m.compose(v.set(x, EARTH_Y, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(k, k * (0.85 + ((i * 37) % 10) / 30), k))
      col.set(tints[i % tints.length])
      const p = geo.attributes.position, u = geo.attributes.uv, base = pos.length / 3
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j).applyMatrix4(m)
        pos.push(v.x, v.y, v.z); uv.push(u.getX(j), u.getY(j)); nor.push(0, 1, 0); rgb.push(col.r, col.g, col.b)
      }
      for (const j of geo.index!.array) idx.push(base + j)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3))
    g.setIndex(idx)
    const mesh = new THREE.Mesh(g, TUFT_MAT)
    mesh.name = 'shop-tufts'
    mesh.receiveShadow = true
    mesh.raycast = () => null
    return mesh
  }, [made])
  useEffect(() => () => { tuftMesh?.geometry.dispose() }, [tuftMesh])
  // (the puddles: one mesh of copies of one shape, each its place, turn and size; drawn as full as the ground's wet (game/puddles), shrinking
  // from their edges as they dry; rain's rings on them while it rains)
  const puddleMesh = useMemo(() => {
    if (!made || !made.puddles.length) return null
    const n = PUDDLE_GEO.attributes.position.count, k = made.puddles.length
    const g = new THREE.BufferGeometry()
    const nor = new Float32Array(k * n * 3), uv = new Float32Array(k * n * 2)
    for (let i = 0; i < k * n; i++) nor[i * 3 + 1] = 1
    // (item 1341: each its shape, by its place in the row: its quarter of the picture)
    const base = PUDDLE_GEO.attributes.uv.array as Float32Array
    for (let i = 0; i < k; i++) {
      const q = i % PUDDLE_POOLS.length, qu = q % 2, qv = Math.floor(q / 2)
      for (let j = 0; j < n; j++) { uv[(i * n + j) * 2] = (base[j * 2] + qu) / 2; uv[(i * n + j) * 2 + 1] = (base[j * 2 + 1] + qv) / 2 }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(k * n * 3), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    // (item 1976: what each lies on: 0 the earth, 1 the road before the shop, 2 the yard's concrete)
    const lies = new Float32Array(k * n)
    made.puddles.forEach((q, i) => { if (q.y !== undefined) lies.fill(q.z < 0 ? 2 : 1, i * n, (i + 1) * n) })
    g.setAttribute('lies', new THREE.BufferAttribute(lies, 1))
    // (its bounds as full as they get, so it's culled right however full; then laid dry, as nothing, till the clock says)
    layPuddles(g, made.puddles, 1)
    g.computeBoundingSphere()
    layPuddles(g, made.puddles, 0)
    const me = new THREE.Mesh(g, PUDDLE_MAT)
    me.name = 'shop-puddles'
    me.raycast = () => null
    me.renderOrder = 1
    me.receiveShadow = true
    me.visible = false
    return me
  }, [made])
  useEffect(() => () => puddleMesh?.geometry.dispose(), [puddleMesh])
  const wet = useRef({ key: '', fill: -1, damp: -1, shown: -1, want: { puddles: 0, damp: 0 }, sky: '', rain: -1 })
  // (item 1341) the earth round the puddles a cat walks on; their water laid again with them next frame (made again, they're new)
  useEffect(() => {
    WATER_GROUND.walkable = made?.walkable ?? null
    wet.current.shown = -1
    return () => { WATER_GROUND.walkable = null; WATER_GROUND.water = NO_WATER }
  }, [made])
  // (item 1709) the warm lights the puddles mirror (the world's), found in the scene now and then (the editor may move them); the puddles'
  // frame inverted, the eye and the lights in it; each one walking (customers, staff, a cat) and where they were, for their steps in the water
  const lamps = useRef({ found: -1e9, fish: null as THREE.Object3D | null, band: null as THREE.Mesh | null, door: null as THREE.Object3D | null,
    at: Array.from({ length: PUDDLE_LAMPS }, () => new THREE.Vector3()), on: [false, false, false, false], placed: -1e9, lit: -1 })
  const frame = useMemo(() => ({ inv: new THREE.Matrix4(), v: new THREE.Vector3(), box: new THREE.Box3(), m: new THREE.Matrix4(), steps: 0,
    calm: 0, stir: 0, water: NO_WATER as readonly PuddleWater[], t: 0, dt: 0 }), [])
  /** (made once: not a new function each frame) one walking: their step in the water, if it's in it */
  const wade = useMemo(() => {
    const seen = new WeakMap<THREE.Object3D, { x: number; z: number; went: number; wet: boolean }>()
    return (o: THREE.Object3D) => {
      const e = o.matrixWorld.elements, U = PUDDLE_U
      frame.v.set(e[12], e[13], e[14]).applyMatrix4(frame.inv)
      const x = frame.v.x, z = frame.v.z
      let st = seen.get(o)
      if (!st) { seen.set(o, (st = { x, z, went: 0, wet: false })); return }
      const moved = Math.hypot(x - st.x, z - st.z)
      st.x = x; st.z = z
      if (moved > 0.3 || Math.abs(frame.v.y - EARTH_Y) > 0.25) { st.wet = false; return }
      const inside = inWater(frame.water, x, z)
      if (inside) st.went += moved
      if (splashes(inside, st.wet, st.went) && moved > 0.0005) {
        st.went = 0
        const sv = U.uStep.value[frame.steps++ % PUDDLE_STEPS]
        sv.set(x, z, frame.t, Math.min(1, 0.45 + moved / Math.max(frame.dt, 1e-3) / 1.2))
        puddleSplash(o.getWorldPosition(SPLASH_AT))
      }
      st.wet = inside
    }
  }, [frame])
  useFrame((state, dt) => {
    if (!made) return
    const w = wet.current, c = getClock()
    // (the ground's wet worked out once a minute of the clock; eased toward it)
    const key = `${c.day}:${Math.floor(c.minute)}`
    if (key !== w.key) { w.key = key; w.want = groundWet(c.day, Math.floor(c.minute)) }
    // (dev, the probes: the puddles held as full as asked, whatever the weather before)
    if (PUDDLE_HOLD.fill >= 0) { w.want.puddles = PUDDLE_HOLD.fill; w.want.damp = Math.max(w.want.damp, 0.6 * PUDDLE_HOLD.fill) }
    const k = Math.min(1, dt * 2.5)
    const fill = w.fill < 0 ? w.want.puddles : w.fill + (w.want.puddles - w.fill) * k
    const damp = w.damp < 0 ? w.want.damp : w.damp + (w.want.damp - w.damp) * k
    GROUND_WET.k = damp
    if (Math.abs(damp - w.damp) > 1e-3) {
      // (wet earth darker, the gravel and the curb a little darker with it)
      made.earthMat.color.setRGB(1 - 0.4 * damp, 1 - 0.42 * damp, 1 - 0.44 * damp)
      SIDE_MAT.color.setRGB(1 - 0.3 * damp, 1 - 0.32 * damp, 1 - 0.34 * damp)
      GRAVEL_MAT.color.setScalar(1 - 0.22 * damp)
      STONE_MAT.color.setScalar(1 - 0.18 * damp)
    }
    w.damp = damp
    const pm = puddleMesh
    // (their size as drawn: laid again only as it changes by a little, and gone below a trace)
    const s = fill > 0.02 ? 0.3 + 0.7 * Math.sqrt(fill) : 0
    if (pm && (Math.abs(s - w.shown) > 0.002 || (s === 0) !== (w.shown === 0))) {
      w.shown = s
      layPuddles(pm.geometry, made.puddles, s)
      pm.visible = s > 0
      // (item 1341: where their water stands now, for the cats to keep out of)
      if (s > 0) for (let i = 0; i < made.puddles.length; i++) puddleWater(i % PUDDLE_POOLS.length, PUDDLE_UV, made.puddles[i], s, made.water[i])
      WATER_GROUND.water = s > 0 ? made.water : NO_WATER
    }
    w.fill = fill
    if (!pm || s === 0) return
    // ---- (item 1709) the water's look this frame
    const U = PUDDLE_U, t = state.clock.elapsedTime
    U.uT.value = t
    frame.inv.copy(pm.matrixWorld).invert()
    WATER_GROUND.inv.copy(frame.inv)
    U.uEye.value.copy(state.camera.position).applyMatrix4(frame.inv)
    // (the sky in it, as the hour and the rain and a storm have it; a lightning strike's flash)
    // (by night the rain's cloud is lit from under by the town: it doesn't darken the water as a day's does)
    const sk = skyNow(), look = PUDDLE_SKY[sk] ?? PUDDLE_SKY.day, dim = (1 - PUDDLE_RAIN_DIM * RAIN_NOW.k * (sk === 'night' ? 0.3 : 1)) * (1 - 0.35 * FLASH_NOW.gloom), fl = FLASH_NOW.sky
    U.uSkyTop.value.copy(look.top).multiplyScalar(dim).lerp(FLASH_WHITE, fl * 0.85)
    U.uSkyLow.value.copy(look.low).multiplyScalar(dim).lerp(FLASH_WHITE, fl)
    U.uBody.value.copy(look.body).multiplyScalar(dim)
    // (the soaked earth round it as dark as the earth's lit: an unlit colour a halo lighter than the earth by night)
    const rimLit = RIM_LIT[sk] ?? 1, street = BIN_LIT.k
    U.uRim.value.copy(SOAK_RIM).multiplyScalar(dim * rimLit)
    U.uRoad.value.copy(WET_ROAD).multiplyScalar(dim * rimLit)
    // (item 1976: the yard's under the street lamp, its light on the wet concrete and its globe in the water)
    U.uSlab.value.copy(WET_SLAB).multiplyScalar(Math.max(dim * rimLit, STREET_LITS * street))
    const head = YARD_PLACE.plan?.lamp.head
    if (head) U.uStreet.value.set(head[0], head[1], head[2], street * (sk === 'night' ? 1.4 : 0.8))
    U.uStreetCol.value.set(STREET_WHITE.r, STREET_WHITE.g, STREET_WHITE.b, STREET_SEEN)
    U.uSunCol.value.copy(look.sun).multiplyScalar(Math.max(0, 1 - 1.6 * RAIN_NOW.k) * (sk === 'night' ? 0.55 : 0.8))
    // (item 1767: the shop's warm light in every puddle, the more the darker it is out and with its lights on; the crests' glint, the sky's
    // own light by day, the lamps' warm by night)
    {
      const dark = sk === 'night' ? 1 : sk === 'day' ? 0 : 0.55, on = getLights().on ? 1 : 0.35
      U.uGlow.value.copy(GLOW_WARM).multiplyScalar(dark * on * dim)
      U.uGlint.value.copy(sk === 'night' ? GLINT_NIGHT : GLINT_DAY).multiplyScalar((sk === 'night' ? 0.55 : 0.35) * (0.4 + 0.6 * Math.min(1, frame.calm * 4)))
    }
    // (rain's rings as thick as it falls, a thunderstorm's thickest (its rain's the hardest); after it's stopped, the water settling slowly to a
    // still glass, a drop now and then from the eave and the leaves)
    frame.calm = ringsStep(frame.calm, ringsFor(RAIN_NOW.k), dt)
    U.uDrops.value = frame.calm
    const stirWant = 0.35 * RAIN_NOW.k + 1.4 * WIND_NOW.k
    frame.stir += (stirWant - frame.stir) * Math.min(1, dt * (stirWant > frame.stir ? 1.2 : 0.06))
    U.uStir.value = frame.stir
    // (the lights at the door: found now and then; where they are worked out each second (they're moved in the editor); how lit, each frame)
    const L = lamps.current
    if (t - L.found > 6 && (!L.fish || !L.band || !L.door)) {
      L.found = t
      state.scene.traverse((o) => {
        if (o.userData?.editId === 'fishlantern') L.fish = o
        else if (o.name === 'look-door') L.door = o
        else if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material === LANTERN_GLOW) L.band = o as THREE.Mesh
      })
      L.placed = -1e9
    }
    if (t - L.placed > 1) {
      L.placed = t
      if (L.fish) { frame.box.setFromObject(L.fish); frame.box.getCenter(L.at[0]); L.at[0].y -= 0.05 }
      L.on[0] = !!L.fish
      if (L.band && L.door) {
        // (the band's two rows of lanterns, either side of the door: its glows' extent in the doorway's frame, a light at each row's middle)
        const g = L.band.geometry
        if (!g.boundingBox) g.computeBoundingBox()
        L.door.updateWorldMatrix(true, false)
        frame.m.copy(L.door.matrixWorld).invert().multiply(L.band.matrixWorld)
        frame.box.copy(g.boundingBox!).applyMatrix4(frame.m)
        const span = frame.box.max.x - frame.box.min.x, y = (frame.box.min.y + frame.box.max.y) / 2, z = (frame.box.min.z + frame.box.max.z) / 2
        L.at[1].set(frame.box.min.x + 0.2 * span, y, z).applyMatrix4(L.door.matrixWorld)
        L.at[2].set(frame.box.max.x - 0.2 * span, y, z).applyMatrix4(L.door.matrixWorld)
      }
      L.on[1] = L.on[2] = !!(L.band && L.door)
      if (L.door) L.at[3].set((DOOR_GAP.x[0] + DOOR_GAP.x[1]) / 2, 0.75, DOOR_GAP.leaves + 0.02).applyMatrix4(L.door.matrixWorld)
      L.on[3] = !!L.door
    }
    const lights = getLights()
    L.lit = L.lit < 0 ? (lights.door ? 1 : 0) : L.lit + ((lights.door ? 1 : 0) - L.lit) * Math.min(1, dt * 7)
    const night = sk === 'night' ? 1 : sk === 'day' ? 0.25 : 0.6
    for (let i = 0; i < PUDDLE_LAMPS; i++) {
      const lv = U.uLamp.value[i], lc = U.uLampCol.value[i], [col, size] = LAMP_LOOKS[i]
      if (!L.on[i]) { lv.w = 0; continue }
      frame.v.copy(L.at[i]).applyMatrix4(frame.inv)
      // (the door's light the room's, the more with the door open; the lanterns the door's switch's)
      const on = i === 3 ? (lights.on ? 1 : 0) * (0.35 + 0.65 * DOOR_OPEN.k) * 0.7 : L.lit
      lv.set(frame.v.x, frame.v.y, frame.v.z, on * (0.4 + 0.6 * night) * 1.6)
      LAMP_TMP.set(col)
      lc.set(LAMP_TMP.r, LAMP_TMP.g, LAMP_TMP.b, size)
    }
    // (steps in the water: each one walking out front, a splash and its rings where a foot comes down in it, a stride apart)
    frame.water = made.water; frame.t = t; frame.dt = dt
    PUDDLE_WADERS.guests?.forEach(wade)
    SHOWN_WALKERS.forEach(wade)
    PUDDLE_WADERS.more.forEach(wade)
  })
  if (!made) return null
  return (
    <group name="shop-ground-all" ref={laid}>
      <mesh name="shop-ground" geometry={made.earth} material={made.earthMat} position={[made.ex, EARTH_Y, made.ez]} rotation-x={-Math.PI / 2}
        renderOrder={-2} receiveShadow raycast={() => null} />
      <mesh name="shop-gravel" geometry={made.gravel} material={GRAVEL_MAT} receiveShadow raycast={() => null} />
      <mesh name="shop-curb" geometry={made.stones} material={STONE_MAT} receiveShadow raycast={() => null} />
      {/* (item 1083) the earth's side under its edge */}
      <mesh name="shop-ground-side" geometry={made.side} material={SIDE_MAT} receiveShadow raycast={() => null} />
      {tuftMesh && <primitive object={tuftMesh} />}
      {puddleMesh && <primitive object={puddleMesh} />}
    </group>
  )
})
