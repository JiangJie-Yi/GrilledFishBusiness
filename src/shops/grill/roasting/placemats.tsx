import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { shopPicture } from '@/scene/render/flatGate'
import { signTexture } from '@/scene/props/signFont'
import { crumpleAt, GATHER, newCrumple } from '@/game/service/barWipe'
import { firstPrint, nextPrint, RIDGES } from '@/game/service/placemat'
import { PLACEMAT } from '@/game/stock/consumables'
import { GRILL_COUNTERS, nameOver, seatAlong, SHIKI, SHIKI_MID, SUPPLIES } from '@/shops/grill/bar'
import { BAR_TOP } from './barPlaces'

/**
 * The paper laid at each place (敷紙, item 310; item 1957, the owner's 「墊紙也是圖案可以再更豐富、生動…店員再鋪或收墊紙的時候，樣子可以再更流暢」): 0.57 along the counter by 0.34
 * across, from the plate's near side to 5 mm short of the step up to the lip (the chopsticks lie on the wood before it), half a millimetre over the top; its print the
 * right way up for the one sitting there (its top toward the cook). One sheet of a hundred and twenty triangles for every paper there is: down at a place, folded in a
 * server's hand, coming down onto the bar, crumpled up; how each lies is worked out where it's drawn, from what's told of it (`tellSheet`).
 */
export const SHIKI_W = 0.57, SHIKI_D = 0.34
export const SHIKI_Z = 0.063
/** (item 1420) how far along the counter a place's paper's middle is from the place's own (SHIKI_HOMES) */
export const SHIKI_ALONG = -0.0125
/** the ball one's crumpled up into: its radius (the bar's frame; at 0.042 it stood over the plates like a second dish) */
export const BALL_R = 0.034
/** how high its near edge is held as its far one comes down, and how far a quarter turned over lies over the one under it: the first fold's, the second's (over two layers) */
export const NEAR_UP = 0.075
const FOLD_1 = 0.0012, FOLD_2 = 0.0036
/** the sheet's squares: along the bar, across it (even both ways: folded along the lines between them) */
const NX = 10, NZ = 6

const hash = (a: number, b: number, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s) }
/** the sheet: where each corner of its squares lies on the bar, its picture there, where it is in the ball, and how it creases (`crease`: how far out from the sheet's middle, 0 .. 1; the
 * height of the fold that stands up there as it's gathered; of the ridge there while it's new) */
const SHEET = (() => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], ball: number[] = [], crease: number[] = [], idx: number[] = []
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const hx = (2 * i) / NX - 1, hz = (2 * j) / NZ - 1, out = Math.max(Math.abs(hx), Math.abs(hz)), edge = i === 0 || i === NX || j === 0 || j === NZ
    // (its edges lifting a hair, the two corners toward the customer curled a few millimetres: nothing stands on those)
    const corner = Math.max(0, Math.abs(hx) - 0.55) / 0.45 * (Math.max(0, -hz - 0.3) / 0.7), curl = 0.0052 * corner * corner + (edge && !corner ? 0.0008 * hash(i, j) : 0)
    pos.push((hx * SHIKI_W) / 2, curl, (hz * SHIKI_D) / 2)
    nor.push(0, 1, 0)
    uv.push(0.5 - hx / 2, 0.5 + hz / 2)
    // (gathered up about its middle, its edges in over the far side at all heights, none of its corners where a neat one's would be: its back mostly outside, the print showing
    // where it's turned over; the gather to one side and away, a ball from any way it's looked at and no dumpling)
    const turn = Math.atan2(hz, hx) + 0.75 * (hash(i, j, 2) - 0.5) * out, up = Math.PI * Math.min(0.97, 0.03 + (0.7 + 0.3 * hash(i, j, 9)) * out), r = (0.72 + 0.34 * hash(i, j, 7)) * ((i + j) % 2 ? 0.9 : 1.04) * BALL_R
    const x = Math.sin(up) * Math.cos(turn) * r, y = -Math.cos(up) * r, z = Math.sin(up) * Math.sin(turn) * r, ct = Math.cos(1.05), st = Math.sin(1.05)
    ball.push(x, 0.86 * BALL_R + 0.9 * (y * ct - z * st), y * st + z * ct)
    crease.push(out, ((i + j) % 2 ? 1 : -0.35) * (0.55 + 0.45 * hash(i, j, 3)), edge ? 0.25 * hash(i, j, 5) : hash(i, j, 11) * (i === NX / 2 || j === NZ / 2 ? 1 : 0.7))
  }
  const at = (i: number, j: number) => j * (NX + 1) + i
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1)
    // (each square cut the other way from the one beside it: creases that go every way, none of them all along the sheet)
    if ((i + j) % 2) idx.push(a, d, c, a, c, b); else idx.push(a, d, b, b, d, c)
  }
  return { pos, nor, uv, ball, crease, idx }
})()
const f3 = (a: number[], n = 3) => new THREE.Float32BufferAttribute(a, n)

/** the four prints, two by two (scripts/placemat-art.mjs) */
const PRINT_TEX = (() => {
  if (typeof document === 'undefined') return null
  const t = shopPicture('placemats.webp')
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  t.userData.capScale = 2
  return t
})()
/** (item 1157) a paper eaten over: drops of soy about where the soy dish and the plate were, a grease spot the fish left, a few charred crumbs (painted once, clear but for them) */
function paintStains(g: CanvasRenderingContext2D) {
  const W = g.canvas.width, H = g.canvas.height
  let seed = 1157
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  g.clearRect(0, 0, W, H)
  // (a grease spot, soft edged, where the plate stood)
  const gx = W * 0.47, gy = H * 0.45
  const grad = g.createRadialGradient(gx, gy, 2, gx, gy, W * 0.09)
  grad.addColorStop(0, 'rgba(196, 150, 70, 0.32)')
  grad.addColorStop(0.7, 'rgba(196, 150, 70, 0.18)')
  grad.addColorStop(1, 'rgba(196, 150, 70, 0)')
  g.fillStyle = grad
  g.beginPath(); g.ellipse(gx, gy, W * 0.09, H * 0.12, 0.3, 0, Math.PI * 2); g.fill()
  // (drops of soy, each with a fainter ring and a speck or two beside it, either side of the plate)
  for (let k = 0; k < 9; k++) {
    const x = W * (0.18 + rnd() * 0.64), y = H * (0.25 + rnd() * 0.5), r = 2.5 + rnd() * 5
    g.fillStyle = `rgba(92, 44, 18, ${0.45 + rnd() * 0.25})`
    g.beginPath(); g.ellipse(x, y, r * (1 + rnd() * 0.5), r, rnd() * 3, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(92, 44, 18, 0.18)'
    g.beginPath(); g.ellipse(x, y, r * 1.9, r * 1.6, rnd() * 3, 0, Math.PI * 2); g.fill()
    for (let j = 0; j < 2; j++) {
      g.fillStyle = 'rgba(92, 44, 18, 0.5)'
      g.beginPath(); g.arc(x + (rnd() - 0.5) * r * 6, y + (rnd() - 0.5) * r * 6, 0.8 + rnd() * 1.6, 0, Math.PI * 2); g.fill()
    }
  }
  // (a few charred crumbs)
  for (let k = 0; k < 14; k++) {
    g.fillStyle = `rgba(40, 26, 18, ${0.5 + rnd() * 0.3})`
    g.beginPath(); g.arc(W * (0.25 + rnd() * 0.5), H * (0.3 + rnd() * 0.45), 0.8 + rnd() * 1.4, 0, Math.PI * 2); g.fill()
  }
}
const STAIN_TEX = signTexture(512, 306, paintStains)
/**
 * Every paper's (the ones at the places, those in the servers' hands, the stack of them, the crumpled balls): lit each facet flat, as a creased paper is; its back the washi
 * with the print showing through a little. How a copy lies is its `sheetA` (its print, and how far it's been eaten over as what's left of that number; how far it's
 * crumpled up; its two folds, + or - by the half that's turned over) and its `sheetB` (its near edge up; its ridges; how far out from its middle they're smoothed, toward -x, toward +x):
 * all noughts, a new one down flat. One program for all of them, made as the shop's drawn first
 */
export const SHIKI_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', map: PRINT_TEX, side: THREE.DoubleSide })
// (not among the toon's own settings, but the renderer has it for any lit material)
Object.assign(SHIKI_MAT, { flatShading: true })
SHIKI_MAT.onBeforeCompile = (sh) => {
  sh.uniforms.stains = { value: STAIN_TEX }
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>
attribute vec4 sheetA;
attribute vec4 sheetB;
attribute vec3 ballAt;
attribute vec3 crease;
varying vec3 vSheet;
varying vec3 vRake;`)
    .replace('#include <uv_vertex>', `#include <uv_vertex>
	float sheetPrint = floor( sheetA.x + 0.001 );
	vSheet = vec3( uv, clamp( ( sheetA.x - sheetPrint ) * 2.0, 0.0, 1.0 ) );
#ifdef USE_MAP
	vMapUv = vec2( vMapUv.x + mod( sheetPrint, 2.0 ), vMapUv.y + 1.0 - floor( sheetPrint * 0.5 + 0.001 ) ) * 0.5;
#endif`)
    .replace('#include <begin_vertex>', `vec3 transformed = position;
	{
		vec2 half_ = vec2( ${(SHIKI_W / 2).toFixed(4)}, ${(SHIKI_D / 2).toFixed(4)} );
		vec2 h = position.xz / half_;
		// (its ridges, gone behind the palms as they go out over it; a little swell pushed along before them)
		float gone = h.x > 0.0 ? sheetB.w : sheetB.z, ahead = abs( h.x ) - gone * 1.15;
		transformed.y += sheetB.y * crease.z * 0.015 * smoothstep( -0.04, 0.1, ahead );
		transformed.y += sheetB.y * 0.006 * exp( -pow( ( ahead - 0.1 ) / 0.11, 2.0 ) ) * step( 0.001, gone ) * ( 1.0 - gone );
		// (coming down: its far edge on the bar first, the near one still in the hands)
		float t = 0.5 - 0.5 * h.y, down = ( 1.0 - sheetB.x ) * 1.15 - 0.15;
		transformed.y += ${NEAR_UP.toFixed(4)} * sheetB.x * pow( max( 0.0, t - down ) / max( 0.001, 1.0 - down ), 1.6 );
		// (folded in half along the bar's way, then across it: the half that's turned over goes round on the line between them)
		if ( position.x * sheetA.z > 0.0 ) {
			float a = PI * sheetA.z;
			transformed.xy = vec2( transformed.x * cos( a ) - transformed.y * sin( a ), transformed.x * sin( a ) + transformed.y * cos( a ) + ${FOLD_1.toFixed(4)} * abs( sheetA.z ) );
		}
		if ( position.z * sheetA.w > 0.0 ) {
			float a = - PI * sheetA.w;
			transformed.yz = vec2( transformed.y * cos( a ) - transformed.z * sin( a ) + ${FOLD_2.toFixed(4)} * abs( sheetA.w ), transformed.y * sin( a ) + transformed.z * cos( a ) );
		}
		// (crumpled: drawn in from its sides, folds standing up all over it, then its edges up over its middle and it's a ball)
		if ( sheetA.y > 0.0 ) {
			float g = smoothstep( 0.0, ${GATHER.by.toFixed(3)}, sheetA.y ), b = clamp( ( sheetA.y - ${GATHER.from.toFixed(3)} ) / ${(0.96 - GATHER.from).toFixed(3)}, 0.0, 1.0 );
			vec3 in_ = vec3( transformed.x * mix( 1.0, ${GATHER.x.toFixed(3)}, g ), transformed.y + g * max( 0.0, crease.y ) * 0.042 * ( 1.0 - 0.4 * crease.x ), transformed.z * mix( 1.0, ${GATHER.z.toFixed(3)}, g ) );
			float e = smoothstep( 0.0, 1.0, clamp( b * 1.6 - ( 1.0 - crease.x ) * 0.6, 0.0, 1.0 ) );
			transformed = mix( in_, ballAt, e );
			transformed.y += 0.012 * sin( e * PI ) * crease.x;
		}
		vRake = normalMatrix * mat3( instanceMatrix ) * vec3( 0.62, 0.0, -0.78 );
		vRake /= max( 1e-6, length( vRake ) );
	}`)
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
uniform sampler2D stains;
varying vec3 vSheet;
varying vec3 vRake;`)
    .replace('#include <map_fragment>', `#include <map_fragment>
	{
		vec4 drop_ = texture2D( stains, vSheet.xy );
		diffuseColor.rgb = mix( diffuseColor.rgb, drop_.rgb, drop_.a * vSheet.z );
		if ( ! gl_FrontFacing ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.83, 0.74, 0.56 ), 0.8 );
	}`)
    // (a facet turned toward the light's side a little lighter, away from it darker: its creases and its curled corners seen, the shop's lamps being over it)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	diffuseColor.rgb *= clamp( 1.0 + 0.6 * dot( normal, normalize( vRake ) ), 0.72, 1.14 );`)
}
SHIKI_MAT.customProgramCacheKey = () => 'placemat-sheet'

/** a geometry drawn with it: its copies' `sheetA` and `sheetB`, `count` of them, all flat and new */
function withSheets(g: THREE.BufferGeometry, count: number) {
  const n = g.attributes.position.count
  if (!g.attributes.ballAt) g.setAttribute('ballAt', f3(Array<number>(n * 3).fill(0)))
  if (!g.attributes.crease) g.setAttribute('crease', f3(Array<number>(n * 3).fill(0)))
  g.setAttribute('sheetA', new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4))
  g.setAttribute('sheetB', new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4))
  return g
}
/** `count` copies' worth of the sheet, open (its shapes all told, its bounds a ball round it that holds them) */
export function sheetGeometry(count: number) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', f3(SHEET.pos)); g.setAttribute('normal', f3(SHEET.nor)); g.setAttribute('uv', f3(SHEET.uv, 2))
  g.setAttribute('ballAt', f3(SHEET.ball)); g.setAttribute('crease', f3(SHEET.crease))
  g.setIndex(SHEET.idx)
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.02, 0), 0.36)
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-0.32, -0.01, -0.2), new THREE.Vector3(0.32, 0.1, 0.2))
  return withSheets(g, count)
}
/** the ball it's crumpled up into, by itself: the same sheet with every corner of it where that has it (about the ball's own middle), `count` copies */
export function ballGeometry(count: number) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', f3(SHEET.ball.map((v, i) => (i % 3 === 1 ? v - BALL_R * 0.86 : v)))); g.setAttribute('normal', f3(SHEET.nor)); g.setAttribute('uv', f3(SHEET.uv, 2))
  g.setIndex(SHEET.idx)
  g.computeBoundingSphere()
  return withSheets(g, count)
}
/** a stack of them folded in four, in the hand: a box, its size given where it's drawn, plain washi all round (the prints' margin) */
export function stackGeometry(count: number) {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.012, 0.985)
  return withSheets(g, count)
}
/** how a sheet lies (SHIKI_MAT): what's left out, none of it */
export type SheetLies = { print?: number; used?: number; crumple?: number; fold?: number; sideX?: number; sideZ?: number; air?: number; ridges?: number; left?: number; right?: number }
/** copy `i` of `g` told how it lies; `fold`: 0 open, 0.5 in half (`sideX`'s half over the other), 1 in four (`sideZ`'s over too) */
export function tellSheet(g: THREE.BufferGeometry, i: number, s: SheetLies) {
  const A = g.attributes.sheetA as THREE.InstancedBufferAttribute, B = g.attributes.sheetB as THREE.InstancedBufferAttribute, f = s.fold ?? 0
  A.setXYZW(i, (s.print ?? 0) + 0.499 * Math.min(1, s.used ?? 0), s.crumple ?? 0, (s.sideX ?? 1) * Math.min(1, f * 2), (s.sideZ ?? 1) * Math.min(1, Math.max(0, f * 2 - 1)))
  B.setXYZW(i, s.air ?? 0, s.ridges ?? 0, s.left ?? 0, s.right ?? 0)
  A.needsUpdate = B.needsUpdate = true
}

/** the places in the bar's order (each counter's in turn): where each one's paper lies (its counter's frame turned into the bar's), its
 * customer's side -z in the counter's frame (the chopsticks lie toward them, the plate beyond) */
const SHIKI_HOMES = (() => {
  const out: THREE.Matrix4[] = []
  for (const c of GRILL_COUNTERS) {
    const yaw = Math.atan2(-c.along.z, c.along.x)
    for (let n = 0; n < c.seats; n++) {
      out.push(new THREE.Matrix4().makeTranslation(c.at.x, c.at.y, c.at.z).multiply(new THREE.Matrix4().makeRotationY(yaw))
        .multiply(new THREE.Matrix4().makeTranslation(seatAlong(c, n) + SHIKI_ALONG, BAR_TOP + 0.0005, SHIKI_Z)))
    }
  }
  return out
})()
/** the places as they stand round the bar, from the first counter's gate to the side one's: its last to its first (at the corner), then the side one's last (there too) to its first */
const ROUND_BAR = (() => { let first = 0; return GRILL_COUNTERS.flatMap((c) => { const f = first; first += c.seats; return Array.from({ length: c.seats }, (_, n) => f + c.seats - 1 - n) }) })()
/** each place's two beside it (one at an end) */
const BESIDE = SHIKI_HOMES.map((_, i) => { const k = ROUND_BAR.indexOf(i); return [ROUND_BAR[k - 1], ROUND_BAR[k + 1]].filter((n) => n !== undefined) })
/** which print each place's paper has (to begin with: as they stand round the bar, each other than the one beside it) */
export const printOf = (place: number) => (SHIKI.print[place] ??= firstPrint(ROUND_BAR.indexOf(place)))
/** (item 1957) how many there are to lay: those taken up unused as the shop last shut, and the stock's (no shop counting them: as many as they like) */
export const matsLeft = () => { const n = SUPPLIES.has(PLACEMAT); return n < 0 ? Infinity : SHIKI.kept + n }
/** (item 1957) a new one taken for place `i`, and which print it is: one of those kept, or one off the stock's count. None left: false, the place goes without, and it's said that they've run out */
export function takeMat(i: number): boolean {
  if (SHIKI.kept > 0) SHIKI.kept--
  else if (SUPPLIES.use(PLACEMAT) <= 0) { SHIKI.none.add(i); return false }
  SHIKI.none.delete(i)
  for (let k = 0; k < SHIKI_HOMES.length; k++) printOf(k)
  SHIKI.print[i] = nextPrint(SHIKI.print, i, BESIDE[i] ?? [])
  return true
}

const NONE = new THREE.Matrix4().makeScale(0, 0, 0)
/**
 * (item 1157, the owner's 「白色的紙客人走後就換一張新的」) the places' papers, one instanced draw (out of the tableware's one copy: each place's changed by itself), stained once its
 * plate's been eaten clean (bar's SHIKI.used). As the last of what was on a place is taken up its paper's crumpled up in the server's hands (SHIKI.swap's off; item 1186, the owner's
 * 「應該是有揉捏的感覺，把它捏成紙團」): this same sheet, till it's the ball, that GuestBar3D has from there on (guestbar/paperBall). A new one's in their hands till it's down and smoothed out
 * (GuestBar3D's, SHIKI.swap's bare: item 1216, it went down by itself), and its place's from then. A change not heard of for two seconds (a clearing broken off) is laid new at
 * once. Each place's paper's middle in the world kept (SHIKI_MID). Item 1210: taken up as the shop shuts, the bar bare overnight (SHIKI.away), laid new in the getting ready
 */
export function ShikiPapers() {
  const papers = useRef<THREE.InstancedMesh>(null)
  const n = SHIKI_HOMES.length
  const at = useMemo(() => ({ g: sheetGeometry(n), m: new THREE.Matrix4(), t: new THREE.Matrix4(), s: new THREE.Matrix4(), r: new THREE.Matrix4(), c: newCrumple(), key: '', mids: 0 }), [n])
  useFrame(() => {
    const P = papers.current
    if (!P) return
    // (item 1186: each paper's middle in the world, for where its ball's made; now and then, as it's only ever moved in edit mode)
    // (item 1216: and which way each lies (its own x along the bar, z across it) and how big it's drawn, for a server's hand to take it up by)
    if (at.mids++ % 30 === 0) {
      SHIKI_MID.s = P.matrixWorld.getMaxScaleOnAxis()
      for (let i = 0; i < n; i++) {
        at.m.multiplyMatrices(P.matrixWorld, SHIKI_HOMES[i])
        ;(SHIKI_MID.at[i] ??= new THREE.Vector3()).setFromMatrixPosition(at.m)
        ;(SHIKI_MID.ax[i] ??= new THREE.Vector3()).set(1, 0, 0).transformDirection(at.m)
        ;(SHIKI_MID.az[i] ??= new THREE.Vector3()).set(0, 0, 1).transformDirection(at.m)
      }
    }
    const now = performance.now()
    let key = ''
    for (let i = 0; i < n; i++) {
      const sw = SHIKI.swap.get(i)
      if (sw && now - sw.at > 2000) { SHIKI.swap.delete(i); SHIKI.used.delete(i); if (sw.off > 0 && !sw.taken) takeMat(i) }
      const w = SHIKI.swap.get(i)
      key += `${printOf(i)}${SHIKI.used.has(i) ? 'u' : ''}${SHIKI.away.has(i) ? 'a' : ''}${SHIKI.none.has(i) ? 'n' : ''}${w ? `${w.off.toFixed(3)}${w.bare ? 'b' : ''}` : ''};`
    }
    if (key === at.key) return
    at.key = key
    for (let i = 0; i < n; i++) {
      const w = SHIKI.swap.get(i), used = SHIKI.used.has(i), k = w?.off ?? 0
      // (in a server's hand (GuestBar3D draws it there: taken up, being laid), off its place (taken up for the night, or none left to lay), or a ball by now)
      const gone = !!w?.bare || SHIKI.away.has(i) || SHIKI.none.has(i) || k >= 1
      let to = gone ? NONE : SHIKI_HOMES[i]
      if (!gone && k > 0) {
        // (item 1186: crumpled up; item 1482: gathered in flat on the bar first, and only then lifted and turned in the hands (barWipe's crumpleAt), squeezed as it firms)
        const c = crumpleAt(k, at.c), q = pressOf(k)
        to = at.m.copy(SHIKI_HOMES[i]).multiply(at.t.makeTranslation(0, c.lift, 0)).multiply(at.r.makeRotationY(crumpleTurn(i, c.turn))).multiply(at.s.makeScale(1 + q, 1 - q, 1 + q * 0.6))
      }
      P.setMatrixAt(i, to)
      tellSheet(at.g, i, { print: printOf(i), used: used ? 1 : 0, crumple: k, ridges: used ? RIDGES.used : 0 })
    }
    P.instanceMatrix.needsUpdate = true
    // (bounds kept to all the places: none culled as one's lifted off)
    P.computeBoundingSphere()
  })
  return (
    <instancedMesh ref={papers} args={[at.g, SHIKI_MAT, n]} receiveShadow name="shiki-papers"
      {...nameOver('敷紙', '印著本店版畫的和紙餐墊，四款輪著換｜每位客人一張，走後換新的')} />
  )
}
/** which way round a place's paper's turned as it's crumpled in the hands: this way at one, that way at the next */
export const crumpleTurn = (place: number, turn: number) => (place % 2 ? 1 : -1) * turn
/** how it's squeezed as it's made a ball, `k` (0 .. 1) into it: squashed and drawn up by turns once it's gathered, three times, less each time as it firms */
export function pressOf(k: number) {
  const f = Math.min(1, Math.max(0, (k - 0.5) / 0.5))
  return f <= 0 ? 0 : Math.sin(f * Math.PI * 6) * 0.2 * (1 - 0.7 * f) * Math.min(1, f * 6)
}
