// The rain's things as drawn (item 623, part three; the owner's 「進來的客人會穿雨衣或帶雨傘」): an umbrella (its canopy and its rod), a
// raincoat folded up, the umbrella stand, from public/models/kasatate.glb (blender/kasatate.py), in the bar's units; their materials, one
// for each colour, made once for the page and warmed as it loads (nothing compiled while the shop's open); and the raincoats' pictures, for
// a customer's clothes while they wear one (painted to the clothes pictures' own layout: the front in the middle, the back at the edges, the
// collar at the top, the legs along the foot). game/rainGear says who has what and the beats of it; FolkFigure and GuestBar3D draw them.
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import type { MotionId } from '@/data/motions'
import { COAT_COLOURS, UMB_COLOURS, VINYL, type CoatPose, type HoodAt, type UmbPose } from '@/game/guests/rainGear'
import type { HoodFit } from '@/game/guests/hoodFit'
import type { EavePose } from './eavePose'
import { reflectStudio } from '@/scene/render/studio'

export const KASA_URL = import.meta.env.BASE_URL + 'models/kasatate.glb'
/** the canopy's tip from the grip, along the rod (blender/kasatate.py's ROD_TIP), and the ferrule's end past it: the umbrella's whole reach
 * from the grip to its point */
export const ROD_TIP = 0.43, TIP_END = 0.455
/** where an umbrella's point rests in the stand: the jar's floor over its foot (KASA_FLOOR), the jar's rim (its top) */
export const KASA_FLOOR = 0.03, STAND_TOP = 0.252
/** the canopy as made (open): its rim's radius and its drop below the tip; furled, its rim drawn in to FURL_R */
export const OPEN_R = 0.3213, OPEN_DROP = 0.1391, FURL_R = 0.02
const OPEN_ANGLE = Math.atan2(OPEN_R, OPEN_DROP)
const FURL_ANGLE = Math.asin((FURL_R / OPEN_R) * Math.sin(OPEN_ANGLE))
/** the canopy's scale about its tip, `open` 0 (furled) to 1 (open): its ribs swung out from the shaft, each keeping its length (across by
 * the sine of their angle to it, down by its cosine, against the open canopy's) */
/** (item 1686) blown inside out (game/guests/rainGear's bloom 1): its ribs swung right over from the shaft, up past level to INSIDE_OUT (its
 * cloth a cup open to the sky over the tip, as a turned umbrella's is); and its cloth's flap at the most (a share across and up) */
const INSIDE_OUT = (152 * Math.PI) / 180, FLAP_ACROSS = 0.07, FLAP_UP = 0.18
/** however far over, never quite flat (its scale up never 0: a mesh drawn flat has no way to face) */
const FLAT_LEAST = 0.04
export function canopyScale(open: number, out: THREE.Vector3, bloom = 0, flutter = 0, t = 0) {
  const o = Math.max(0, Math.min(1, open))
  // (item 1686: blown over as far as it's open: furled, its ribs drawn in whichever way they'd gone)
  const opened = OPEN_ANGLE + (INSIDE_OUT - OPEN_ANGLE) * bloom * o
  const a = FURL_ANGLE + (opened - FURL_ANGLE) * o
  const flapA = flutter > 0 ? 1 + FLAP_ACROSS * flutter * Math.sin(t * 21.3) : 1
  const flapU = flutter > 0 ? 1 + FLAP_UP * flutter * Math.sin(t * 16.7 + 1.1) : 1
  const across = (Math.sin(a) / Math.sin(OPEN_ANGLE)) * flapA
  let up = (Math.cos(a) / Math.cos(OPEN_ANGLE)) * flapU
  if (Math.abs(up) < FLAT_LEAST) up = up < 0 ? -FLAT_LEAST : FLAT_LEAST
  return out.set(across, up, across)
}

/** (item 1821) the umbrellas up this moment, for the rain before the shop to end on and run off their rims (guestbar/doorRain): where each one's
 * tip is, how far its rim's out and down from it, all the world's, told each frame it's drawn up (`at`, ms); how wet it is (doorRain's); by
 * what its canopy hangs from (`on`) */
export type KasaUp = { on: THREE.Object3D; x: number; y: number; z: number; r: number; drop: number; at: number; wet: number; look: number; fade: number }
export const KASAS_UP: KasaUp[] = []
/** one of them, by what its canopy hangs from (its tip, the canopy's own scale on it), as it was drawn the frame before; (item 1929) how much of it
 * shows as whoever's under it fades in or out at the street's end, and how wet its cloth looks (`look`, doorRain's) */
export function kasaUp(on: THREE.Object3D, fade = 1) {
  const e = on.matrixWorld.elements
  let k: KasaUp | undefined
  for (let i = 0; i < KASAS_UP.length && !k; i++) if (KASAS_UP[i].on === on) k = KASAS_UP[i]
  if (!k) KASAS_UP.push((k = { on, x: 0, y: 0, z: 0, r: 0, drop: 0, at: 0, wet: 0, look: 0, fade: 1 }))
  k.fade = fade
  k.x = e[12]; k.y = e[13]; k.z = e[14]
  k.r = OPEN_R * Math.hypot(e[0], e[1], e[2]); k.drop = OPEN_DROP * Math.hypot(e[4], e[5], e[6])
  k.at = performance.now()
}

/** (item 1931) one at a drinks fridge this frame, for their figure's hands: the leaf of its doors one has hold of (its pivot), where on it (the leaf's own frame), how
 * far out to it that hand is (`pull`, 0..1) and whether it's their left; the drink the other goes in to (the world's: that hand's middle, on it), how far out it is
 * (`take`), and whether it has it (`has`); one taken in the left, how far across to the right before them it's been passed (`pass`); `look`, their eyes on it */
export type FetchAt = { on: boolean; leaf: THREE.Object3D | null; grip: THREE.Vector3; pull: number; left: boolean; at: THREE.Vector3; take: number; has: boolean; pass: number; look: number
  /** (item 1991) jumping for it: how high off the floor (their own measure), and how tall they are by it (squashed before and after, drawn out on the way: 1, neither) */
  rise: number; tall: number }
export const newFetch = (): FetchAt => ({ on: false, leaf: null, grip: new THREE.Vector3(), pull: 0, left: true, at: new THREE.Vector3(), take: 0, has: false, pass: 0, look: 0, rise: 0, tall: 1 })
/** (item 1929) those out in it with a raincoat on (`vinyl`), or with nothing over them, for the rain to come down on as well: the top of their head or
 * its hood, a dome `r` out and `drop` down to their shoulders, all the world's, told each frame they're drawn (`at`, ms); how wet the coat is, to
 * drip (doorRain's); by their head's group (`on`). It fell through them */
export type HeadOut = { on: THREE.Object3D; x: number; y: number; z: number; r: number; drop: number; vinyl: boolean; at: number; wet: number }
export const HEADS_OUT: HeadOut[] = []
/** one of them: their head's middle and how big round it is, in their head's group's own units */
export function headOut(on: THREE.Object3D, mid: number, round: number, vinyl: boolean) {
  const e = on.matrixWorld.elements, size = Math.hypot(e[4], e[5], e[6])
  let h: HeadOut | undefined
  for (let i = 0; i < HEADS_OUT.length && !h; i++) if (HEADS_OUT[i].on === on) h = HEADS_OUT[i]
  if (!h) HEADS_OUT.push((h = { on, x: 0, y: 0, z: 0, r: 0, drop: 0, vinyl, at: 0, wet: 0 }))
  h.x = e[4] * mid + e[12]; h.y = e[5] * mid + e[13] + round * size; h.z = e[6] * mid + e[14]
  h.r = 1.08 * round * size; h.drop = 1.5 * round * size
  h.vinyl = vinyl
  h.at = performance.now()
  return h
}

/** a customer's rain things this frame, for their figure: the umbrella (its colour, -1 none in hand), its pose (game/rainGear), where its
 * grip goes in the stand (the world's) when it's being put in or taken out; the raincoat (its colour, -1 none), whether it's on, the hands
 * at it; the folded coat: 0 none, 1 between the hands, 2 in the left hand (by the stool while they sit) */
export type GearAt = { umb: number; pose: UmbPose; standAt: THREE.Vector3 | null; coat: number; worn: boolean; coatPose: CoatPose | null; bundle: 0 | 1 | 2
  /** (item 1823) their raincoat's hood while it's on them: up over their head, or pushed back off it (game/guests/rainGear's hoodStep) */
  hood?: HoodAt
  /** (item 1764's reviews) a folding umbrella out of their bag, the time (s) on its beat (game/guests/rainGear's umbFoldBeat), less than 0 before
   * they look for it: a takeaway's bag handed over to their other hand first (game/guests/bagSwap) */
  swap?: number
  /** (item 1106) the shoe cupboard's door they've a hand on (its handle, the world's) and how far the hand's out to it (0..1) */
  // (item 1463: on the handle as the door stands, swung open or shut (shoeStands' shoeDoorHand); in their left hand as `door`'s is, `left`
  // false their right: the hand on the side the door swings to)
  // (item 1502: and while they're at the cupboard, over to their cubby and back (`on`), its doors' faces: a point on them and the way out of
  // them (the world's); their hands not on its door kept out in front of them)
  shoe?: { at: THREE.Vector3; k: number; left?: boolean; face?: { at: THREE.Vector3; out: THREE.Vector3; on: boolean; ends?: [THREE.Vector3, THREE.Vector3]; endsOn?: boolean } }
  /** (item 1146) the genkan door's pull in a hand (the world's: its face toward them), how far that hand's out to it (0..1), and whether it's
   * their left (coming in, the pull's on their left; going out, the right) */
  door?: { at: THREE.Vector3; k: number; left: boolean
    /** (item 2026) and what their body does with it (data/motions' slideOpen, slideShut: how far on, 0..1), mirrored for their left hand */
    act?: { id: 'slideOpen' | 'slideShut'; t: number } | null
    /** (and the way into its leaf from where they are: the world's, flat, length 1) */
    into?: THREE.Vector3 | null }
  /** (item 2026) what their body does at a moment of their visit (data/motions' shoes, sitDown, standUp, fridge, pay), how far on in it (0..1), told each frame by whoever moves them (`at`,
   * the page's clock: not heard of a while, let go of) */
  act?: { id: MotionId; t: number; at: number } | null
  /** (item 1931) at a drinks fridge (game/guests/fridgeHands), told by whoever stands them there */
  fetch?: FetchAt
  /** (item 1686) the way a typhoon's wind blows (the world's, level, unit), for an umbrella it's pulling at (UmbPose's pull) */
  wind?: THREE.Vector3 | null
  /** (item 1688) the hook on the rack by the door their raincoat goes on or comes off (the world's: its loop's place on it), while they're
   * at it (CoatPose's reach) */
  hookAt?: THREE.Vector3 | null
  /** (item 1688) the rack's turn in the world, for the coat in their hands to hang as the rack's do as it goes onto its hook */
  hookQ?: THREE.Quaternion | null
  /** (item 1929) out in the rain with nothing over them: how wet they are (0 dry .. 1 wet through, drying in the shop: game/guests/soak); a hand held over
   * their head as they run in (0..1); shaking it off at the door, how far they're turned to and fro (-1..1), and how far down their front their hands
   * are brushing it off (0..1; -1 not) */
  soak?: number; cover?: number; twist?: number; brush?: number
  /** (item 1974) up on the steps out of the rain, waiting their turn: what they're at there (scene/people/eavePose); none, not there */
  eave?: EavePose | null }

/** the shapes, shared (the model's own, never let go); their colours three plain floats a point, as the shop's other pieces have theirs (the
 * glTF's come as four shorts a point: the room's merging of like pieces (WorldBatch) failed on the jar's, again and again) */
const FLOATED = new WeakSet<THREE.BufferGeometry>()
function floatColours(g: THREE.BufferGeometry) {
  if (FLOATED.has(g)) return g
  FLOATED.add(g)
  const c = g.getAttribute('color') as THREE.BufferAttribute | undefined
  if (c && (!(c.array instanceof Float32Array) || c.itemSize !== 3)) {
    const out = new Float32Array(c.count * 3)
    for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = c.getComponent(i, k)
    g.setAttribute('color', new THREE.BufferAttribute(out, 3))
  }
  return g
}
/** (item 1138) the four shapes in one object, made once for the loaded file and kept: a new one each call (each time a figure was drawn) made
 * every customer's umbrella and folded coat (FolkFigure's `rain`, memo'd on it) afresh each time their figure was drawn again, three meshes
 * and two groups, the new ones hidden till its next frame: a folded raincoat by the stool blinked out as they got up or sat down, and stayed
 * out if the game was held still on that frame (tests/e2e/_umb1138b.mjs HOOK=1, _kasa1138.mjs); and the stand's two instanced meshes made
 * again and the old ones let go */
const KASA = new WeakMap<object, { stand: THREE.BufferGeometry; glaze: THREE.MeshStandardMaterial; canopy: THREE.BufferGeometry; rod: THREE.BufferGeometry; bundle: THREE.BufferGeometry }>()
export function useKasa() {
  const gltf = useGLTF(KASA_URL) as unknown as { nodes: Record<string, THREE.Mesh> }
  let k = KASA.get(gltf)
  if (!k) {
    const n = gltf.nodes
    // (item 1876: the stand's own glaze and clay, the studio's light in the glaze (its picture says how rough each part is))
    const g = n.KasaStand.material as THREE.MeshStandardMaterial
    const glaze = new THREE.MeshStandardMaterial({ name: g.name, map: g.map, normalMap: g.normalMap, roughnessMap: g.roughnessMap, roughness: 1, metalness: 0, envMapIntensity: 0.8 })
    reflectStudio(glaze)
    k = { stand: n.KasaStand.geometry, glaze, canopy: floatColours(n.KasaCanopy.geometry), rod: floatColours(n.KasaRod.geometry), bundle: floatColours(n.KasaBundle.geometry) }
    KASA.set(gltf, k)
  }
  return k
}
if (typeof window !== 'undefined') useGLTF.preload(KASA_URL)

/** (item 1688) the raincoats hung up by the door (blender/raincoat.py): one hung from its hood's loop, and the rack its hooks are on */
export const RAINCOAT_URL = import.meta.env.BASE_URL + 'models/raincoat.glb'
/** each hook's coat's loop on its peg, the rack's own frame (raincoat.py's HOOK lines: the middle peg longer, its coat a layer out) */
export const HOOK_AT: readonly (readonly [number, number, number])[] = [[-0.065, 0.0085, 0.039], [0, 0.0085, 0.104], [0.065, 0.0085, 0.039]]
/** how far under its loop a coat's shoulders are (where it's held up by them), and how long it is (raincoat.py's COAT_RINGS) */
export const COAT_SHOULDER = 0.088, COAT_LONG = 0.262
const COATS3D = new WeakMap<object, { hung: THREE.BufferGeometry; rack: THREE.BufferGeometry; hood: THREE.BufferGeometry | null }>()
export function useRaincoat() {
  const gltf = useGLTF(RAINCOAT_URL) as unknown as { nodes: Record<string, THREE.Mesh | undefined> }
  let k = COATS3D.get(gltf)
  if (!k) {
    const n = gltf.nodes
    // (item 1823: the hood, in the customers' own units; none in the file as it was before)
    k = { hung: floatColours(n.CoatHung!.geometry), rack: floatColours(n.CoatRack!.geometry), hood: n.CoatHood ? floatColours(n.CoatHood.geometry) : null }
    COATS3D.set(gltf, k)
  }
  return k
}
if (typeof window !== 'undefined') useGLTF.preload(RAINCOAT_URL)
/** (item 1823) the hood's shape for a customer's own material (FolkFigure's folkMaterial), one for each coat's colour: its points where their head is at
 * rest (`neck` up), all moved by that part of them (`head`, which of the figure's bones), the coat's colour in them, its ink line flat as the figures'
 * is. Drawn in the folded coat's plain material it was a dark blue lump by night over a pale grey coat: a figure's never lit under a third of its own
 * colour (rigidSkin's FIGURE_FLOOR), the shop's things are */
const HOODS = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry[]>()
/** its ink as it comes out of their material: the figures' line's (rigidSkin's skinHull writes its colour as it is, not encoded for the screen) */
const HOOD_INK = new THREE.Color(0.0034, 0.0018, 0.0011)
/** (item 1929) the middle of the head inside the hood, up from the neck; and how much of the coat's picture a radian round it is */
const HEADS_OUT_MID = 0.24, HOOD_BEADS = 0.28
export function hoodShapes(hood: THREE.BufferGeometry, neck: THREE.Vector3, head: number): THREE.BufferGeometry[] {
  const had = HOODS.get(hood)
  if (had) return had
  const shade = hood.attributes.color, n = shade.count, bone = new Uint16Array(n * 4), weight = new Float32Array(n * 4), paint = new Float32Array(n * 3)
  // (the only points near black are its ink's and the inner edge of the funnel inside it; the rest of its inside is 0.14 to 0.22 of the coat's colour, its
  // outside 0.6 and up. Its inside is drawn in its own shade, unlit, as its ink is: lit, its edge turned from the eye took the people's pale rim light, a
  // light grey inside to a navy coat)
  const line = (i: number) => shade.getX(i) < 0.1, inside = (i: number) => shade.getX(i) < 0.3
  // (item 1929: its outside marked (-1) for the rain's beads on it, as on the coat (FolkFigure's folkMaterial), and laid flat for them: round the middle of the
  // head from the nape forward, as wide as the coat's picture lies on the coat)
  const uv = new Float32Array(n * 2), at = hood.attributes.position
  for (let i = 0; i < n; i++) {
    bone[i * 4] = head; weight[i * 4] = 1; paint[i * 3] = inside(i) ? 1 : 0
    if (inside(i)) continue
    paint[i * 3 + 2] = -1
    const x = at.getX(i), y = at.getY(i) - HEADS_OUT_MID, z = at.getZ(i), out = Math.hypot(x, y) || 1, far = (Math.atan2(out, -z) * HOOD_BEADS) / out
    uv[i * 2] = x * far; uv[i * 2 + 1] = y * far
  }
  const c = new THREE.Color(), s = new THREE.Color()
  const shapes = COAT_COLOURS.map((coat) => {
    const g = hood.clone().translate(neck.x, neck.y, neck.z), col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) (line(i) ? c.copy(HOOD_INK) : c.set(coat.hex).multiply(s.fromBufferAttribute(shade as THREE.BufferAttribute, i))).toArray(col, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uv.slice(), 2))
    g.setAttribute('skinIndex', new THREE.BufferAttribute(bone.slice(), 4))
    g.setAttribute('skinWeight', new THREE.BufferAttribute(weight.slice(), 4))
    g.setAttribute('paint', new THREE.BufferAttribute(paint.slice(), 3))
    return g
  })
  HOODS.set(hood, shapes)
  return shapes
}
/** (item 1823) where the hood turns as it's pushed back off the head (the nape, from the neck, the customers' units); how far over it's turned
 * by the time it lies on their back (radians), its size there (across, back, down: gathered into a shallow fold round the back of the neck)
 * and how far it's settled down onto their shoulders and in to them */
const HOOD_NAPE = new THREE.Vector3(0, 0.07, -0.16), HOOD_OVER = 1.75, HOOD_DOWN = [0.72, 0.5, 0.4] as const, HOOD_LIE = [-0.094, 0.037] as const
/** the hood on a customer's head (its frame the neck's), `up` over it (1) or pushed back onto their shoulders (0), made to go under it what
 * they've there (`fit`) */
export function poseHood(o: THREE.Object3D, up: number, fit: HoodFit) {
  const d = 1 - up, a = fit.back * up + HOOD_OVER * d
  const x = fit.k + (HOOD_DOWN[0] - fit.k) * d, y = fit.k + (HOOD_DOWN[1] - fit.k) * d, z = fit.k * fit.deep + (HOOD_DOWN[2] - fit.k * fit.deep) * d
  o.rotation.set(-a, 0, 0)
  o.scale.set(x, y, z)
  // (turned, and gathered, about the nape)
  const ny = HOOD_NAPE.y * y, nz = HOOD_NAPE.z * z, c = Math.cos(a), s = Math.sin(a)
  o.position.set(0, HOOD_NAPE.y - (ny * c + nz * s) + HOOD_LIE[0] * d * d, HOOD_NAPE.z - (nz * c - ny * s) + HOOD_LIE[1] * d * d)
}

type Mats = { canopy: THREE.MeshToonMaterial[]; vinylOpen: THREE.MeshToonMaterial; rod: THREE.MeshToonMaterial; stand: THREE.MeshToonMaterial
  standCanopy: THREE.MeshToonMaterial; bundle: THREE.MeshToonMaterial[] }
let MATS: Mats | null = null
/** the materials: a canopy's in each colour (both its faces: it's seen from under it), the clear one's see-through while it's open (no
 * transmission: a plain blend), the rod's and the jar's in their points' colours, the stand's canopies in each instance's colour, the folded
 * coat in each coat's colour; all made once */
export function rainMats(): Mats {
  if (MATS) return MATS
  const toon = (color: string, extra: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ color, vertexColors: true, ...extra })
  MATS = {
    canopy: UMB_COLOURS.map((c, i) => toon(i === VINYL ? '#d6e0e5' : c.hex, { side: THREE.DoubleSide })),
    vinylOpen: toon(UMB_COLOURS[VINYL].hex, { side: THREE.DoubleSide, transparent: true, opacity: 0.42, depthWrite: false }),
    rod: toon('#ffffff'),
    stand: toon('#ffffff'),
    standCanopy: toon('#ffffff', { side: THREE.DoubleSide }),
    bundle: COAT_COLOURS.map((c) => toon(c.hex)),
  }
  return MATS
}
/** an umbrella's canopy's colour standing furled in the stand (its instance's: the clear one's a pale grey, folded up) */
export const standCanopyColour = (i: number, out: THREE.Color) => out.set(i === VINYL ? '#d6e0e5' : UMB_COLOURS[Math.max(0, i)].hex)

let COATS: THREE.Texture[] | null = null
/** the raincoats' pictures, one for each colour, made once (none off the page) */
export function coatPictures(): THREE.Texture[] | null {
  if (COATS || typeof document === 'undefined') return COATS
  COATS = COAT_COLOURS.map((c) => paintCoat(c.hex))
  return COATS
}
/**
 * A raincoat over the clothes' picture's layout (512 x 256: the front's middle at the middle, the back at the two edges, the collar along
 * the top, the trousers' strip along the foot): the coat's colour, its wet sheen in soft streaks down it, the placket down the front with
 * its snaps, a stand-up collar, the hood bunched at the back of the neck, two flap pockets, the hem a little above the foot and dark
 * trousers under it, beads of rain on it here and there. Set as the clothes' pictures are (sRGB, flipY off, wrapped round).
 */
function paintCoat(hex: string) {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = hex
  g.fillRect(0, 0, 512, 256)
  // (shaded a little toward the back (the edges) and the foot)
  const side = g.createLinearGradient(0, 0, 512, 0)
  side.addColorStop(0, 'rgba(0,0,0,0.18)'); side.addColorStop(0.3, 'rgba(0,0,0,0)'); side.addColorStop(0.7, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,0.18)')
  g.fillStyle = side
  g.fillRect(0, 0, 512, 232)
  // (the wet sheen: soft light streaks down it)
  for (const [u, w, a] of [[0.12, 12, 0.08], [0.31, 20, 0.16], [0.4, 9, 0.1], [0.6, 16, 0.14], [0.71, 9, 0.09], [0.88, 14, 0.08]]) {
    const x = u * 512, gr = g.createLinearGradient(x - w, 0, x + w, 0)
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr
    g.fillRect(x - w, 20, 2 * w, 205)
  }
  // (the collar, standing, round the front; the hood bunched at the back of the neck, with its drawstring)
  g.fillStyle = 'rgba(0,0,0,0.2)'
  g.fillRect(196, 0, 120, 15)
  g.fillRect(0, 0, 78, 24); g.fillRect(434, 0, 78, 24)
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2
  g.beginPath(); g.moveTo(8, 20); g.quadraticCurveTo(40, 27, 74, 20); g.moveTo(438, 20); g.quadraticCurveTo(472, 27, 504, 20); g.stroke()
  // (the placket down the front and its snaps)
  g.fillStyle = 'rgba(0,0,0,0.24)'
  g.fillRect(250, 14, 12, 212)
  for (let k = 0; k < 5; k++) {
    g.fillStyle = '#e4e2da'; g.beginPath(); g.arc(256, 38 + k * 42, 4.2, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.arc(256, 38 + k * 42, 1.6, 0, Math.PI * 2); g.fill()
  }
  // (two flap pockets)
  for (const x of [176, 296]) {
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, 142, 40, 5)
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.strokeRect(x + 1, 147, 38, 26)
  }
  // (the hem, and the trousers under it)
  g.fillStyle = 'rgba(0,0,0,0.38)'
  g.fillRect(0, 226, 512, 4)
  g.fillStyle = '#26262c'
  g.fillRect(0, 230, 512, 26)
  // (beads of rain on it: a light dot with a darker one under it)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let k = 0; k < 70; k++) {
    const x = rnd() * 512, y = 22 + rnd() * 200, r = 1.2 + rnd() * 1.8
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.ellipse(x, y + r * 0.6, r, r * 1.3, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(x - r * 0.25, y, r * 0.55, r * 0.75, 0, 0, Math.PI * 2); g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.flipY = false
  t.anisotropy = 4
  t.wrapS = THREE.RepeatWrapping
  return t
}

/** (item 1764's review) a rain thing's material (everyone's: rainMats) as one figure's own while it fades: dithered as the rest of them
 * is (alphaHash), the clear one (already see-through) by its own opacity. guestbar/seats' RainGearWarm draws one of each on its own shape
 * as the shop loads, so its program's made then and kept (that one's never let go), not as the first one fades out at the street's end */
export const gearFadeCopy = <M extends THREE.Material>(m: M): M => { const c = m.clone(); if (!m.transparent) c.alphaHash = true; return c }
/** (item 1764's review) how much of a figure must show for its rain things to be drawn: faded with it (gearFader), they go as its outline
 * does. They'd been put away from half faded: the fade at the street's end is in the rain, and one half there walked on in it with nothing
 * over them, the umbrella gone from over them (and on the way in it came all at once over one half there) */
export const GEAR_SHOWN = 0.04
/** (item 1764's review) one figure's own copies of the rain things' materials (gearFadeCopy) while it fades: each made as it's first asked
 * for and kept for that figure, its opacity the figure's; the shared one itself while it's all there. Let go (dispose) with the figure */
export function gearFader() {
  const copies = new Map<THREE.Material, THREE.Material>()
  return {
    mat<M extends THREE.Material>(m: M, fade: number): M {
      if (fade >= 1) return m
      let c = copies.get(m) as M | undefined
      if (!c) { c = gearFadeCopy(m); copies.set(m, c) }
      c.opacity = m.opacity * fade
      return c
    },
    dispose() { for (const c of copies.values()) c.dispose(); copies.clear() },
  }
}

/** everything of it drawn once, to be warmed as the page loads (scene/Prewarm's warmLater): a canopy in each material, the rod, the jar, the
 * folded coat in each colour, the stand's two sets of instances (canopies and rods, each instance coloured); none of it cast shadows */
export function rainWarmGroup(shapes: ReturnType<typeof useKasa>) {
  const m = rainMats(), g = new THREE.Group()
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => { const x = new THREE.Mesh(geo, mat); x.castShadow = false; g.add(x) }
  for (const c of m.canopy) add(shapes.canopy, c)
  add(shapes.canopy, m.vinylOpen)
  add(shapes.rod, m.rod)
  add(shapes.stand, m.stand)
  for (const b of m.bundle) add(shapes.bundle, b)
  for (const [geo, mat] of [[shapes.canopy, m.standCanopy], [shapes.rod, m.rod]] as const) {
    const im = new THREE.InstancedMesh(geo, mat, 1)
    im.setColorAt(0, new THREE.Color('#ffffff'))
    im.castShadow = false
    g.add(im)
  }
  return g
}
