// (item 1946, the owner's 「增加模型組豐富度: 小學生(女)、神社巫女..還有其他職業，以及同職業卻有不同類型的服飾」) How the customers' newer things go on their
// figure (data/outfits says which go together, blender/folkwear.py makes them): which part of them each piece moves with, by the end of its name there;
// what's another's shape in other colours; what of them a hat hides, not drawn; what's carried and how it's put down.
import * as THREE from 'three'
import type { FolkSpec } from './FolkFigure'

/** another's shape, dyed: its materials' colours in place of that one's (blender/folk.py's names) */
export const DYED: Readonly<Record<string, readonly [of: string, dyes: Readonly<Record<string, string>>]>> = {
  scarfSky: ['scarfRed', { FolkRibRed: '#79b1d9' }],
  bowNavy: ['bowWine', { FolkRibWine: '#24386c' }],
  bowRed: ['bowWine', { FolkRibWine: '#c9322c' }],
  mufflerWine: ['muffler', { FolkWool: '#a83a34' }],
  postcapGreen: ['postcap', { FolkPostNavy: '#2f7a4c', FolkPostRed: '#2f7a4c' }],
  postbagGreen: ['postbag', { FolkGloveTan: '#2f7a4c', FolkPostRed: '#2f7a4c' }],
  cabinhatPlum: ['cabinhat', { FolkHatNavy: '#8a2f55', FolkFineGold: '#d5dbe2' }],
  neckscarfPlum: ['neckscarf', { FolkCoral: '#79b1d9' }],
  trolleyPlum: ['trolley', { FolkTrolleyNavy: '#8a3f63', FolkFineRed: '#79b1d9' }],
}
/** a thing's shape's name in the model, and a material's colour in it if it's dyed */
export const shapeOf = (a: string) => DYED[a]?.[0] ?? a
export const dyeOf = (a: string | undefined, material: string) => (a === undefined ? undefined : DYED[a]?.[1][material])

/** what a piece of the model is of (`of`, a thing's shape's name), and which part of them it goes with by the end of its name: a strap on them, what's
 * pinned or tied to their front (under a raincoat, not seen), a sleeve of its own over theirs, what's round a hand */
export type PieceEnd = 'Belts' | 'Pins' | 'ArmL' | 'ArmR' | 'HandR'
const PIECE = /^Folk_acc_(.+?)(Belts|Pins|ArmL|ArmR|HandR)?$/
export function pieceOf(node: string): { of: string; end?: PieceEnd } | null {
  const m = PIECE.exec(node)
  return m && { of: m[1], end: m[2] as PieceEnd | undefined }
}
export const END_PART = { Belts: 'belts', Pins: 'pins', ArmL: 'armL', ArmR: 'armR', HandR: 'handR' } as const

/** their short sleeves in a cloth of their own: a thing no one sees, among those that say what their figure's made of (STRIP_V, below) */
export const STRIP = 'strip'
/** where on the clothes' picture that cloth is, a strip the head hides (blender/folkwear.py's STRIP, up the picture), and where a plain sleeve's outside
 * takes its own from (blender/common.py's sleeve) */
const STRIP_V = [0.931, 0.953] as const, SLEEVE_V = [0.513, 0.889] as const
/** a plain sleeve's shape (not indexed, its v as three.js has it: from the top) put on that strip, its inside's band left as it is */
export function onStrip(geo: THREE.BufferGeometry) {
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const v = 1 - uv.getY(i)
    if (v < 0.93) uv.setY(i, 1 - (STRIP_V[0] + ((v - SLEEVE_V[0]) / (SLEEVE_V[1] - SLEEVE_V[0])) * (STRIP_V[1] - STRIP_V[0])))
  }
}

/** a shape (not indexed) with only the triangles `keep` says to */
export function onlyFaces(geo: THREE.BufferGeometry, keep: (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => boolean): THREE.BufferGeometry {
  const pos = geo.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at: number[] = []
  for (let t = 0; t + 2 < pos.count; t += 3) {
    a.fromBufferAttribute(pos, t); b.fromBufferAttribute(pos, t + 1); c.fromBufferAttribute(pos, t + 2)
    if (keep(a, b, c)) at.push(t, t + 1, t + 2)
  }
  if (at.length === pos.count) return geo
  const out = new THREE.BufferGeometry()
  for (const [name, was] of Object.entries(geo.attributes) as [string, THREE.BufferAttribute][]) {
    const n = was.itemSize, arr = new (was.array.constructor as new (n: number) => THREE.TypedArray)(at.length * n)
    at.forEach((i, j) => { for (let k = 0; k < n; k++) arr[j * n + k] = was.array[i * n + k] })
    out.setAttribute(name, new THREE.BufferAttribute(arr, n, was.normalized))
  }
  geo.dispose()
  return out
}

/**
 * What a hat hides of the hair and the head under it, not drawn (nor inked): those of their faces over a plane through it, tipped back as the hat's worn
 * (degrees), HID_UP over the head's middle (a kerchief's front edge a little higher), and no further out than the hat goes (measured on
 * blender/folkwear.py's shapes). Those with a crown closed all round only
 */
const HAT_TIP: Readonly<Record<string, number>> = {
  brimhat: 11, policecap: 9, postcap: 9, teamcapT: 12, teamcapK: 12, rescuecap: 12, schoolhat: 0, hardhat: 0, drivercap: 0, cap: 0, kerchief: 0,
}
const HEAD_MID = new THREE.Vector3(0, 0.8, 0), HID_UP = 0.12, HID_UP_KERCHIEF = 0.15, HID_OUT = 0.32
/** whether a triangle of their head or hair is hid by one of the hats they've on; null: none they've on hides any */
export function hidByHat(acc: readonly string[]) {
  const hat = acc.map(shapeOf).find((a) => a in HAT_TIP)
  if (hat === undefined) return null
  const t = THREE.MathUtils.degToRad(HAT_TIP[hat]), from = hat === 'kerchief' ? HID_UP_KERCHIEF : HID_UP, up = new THREE.Vector3(0, Math.cos(t), -Math.sin(t)), v = new THREE.Vector3()
  const under = (p: THREE.Vector3) => v.copy(p).sub(HEAD_MID).dot(up) > from && v.length() < HID_OUT
  return (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => under(a) && under(b) && under(c)
}

/** and what of their body's hid under a skirt closed all round, from how high up them to how high: the rows of its faces wholly between (a hakama's, down to
 * the soles') */
const SKIRTS: Readonly<Record<string, readonly [from: number, to: number]>> = { pleats: [0.08, 0.3], pencil: [0.15, 0.3], hakama: [-0.1, 0.3] }
/** whether a triangle of their body is hid by the skirt they've on; null: none they've on hides any */
export function underSkirt(acc: readonly string[]) {
  const skirt = acc.find((a) => a in SKIRTS)
  if (skirt === undefined) return null
  const [from, to] = SKIRTS[skirt], hid = (p: THREE.Vector3) => p.y > from && p.y < to
  return (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => hid(a) && hid(b) && hid(c)
}

/** more with no ink round it: the face's picture (a sheet on the head, that has its own), small things flat on them, a cord too fine for a line, a shaved head's shade, a satchel's straps lying on them, a bag's
 * across them (each a strip with no underside: its ink was only ever a sliver along one edge) */
const PLAIN = /FolkFace|FolkFine|FolkScalp|FolkBagStrap$|FolkRibNavy|FolkWoolCream/, STRAPS = /^Folk_acc_(bagShirasagi|postbag|batcase)Belts$/
export const plainPiece = (node: string, material: string) =>
  PLAIN.test(material) || STRAPS.test(node) || node === 'Folk_acc_schoolthings' || (material === 'FolkPetalYellow' && node === 'Folk_acc_teamcapK')

/** what's in the hand, and how: hung from it, swinging as they walk (a bag's own way, not said here); held up `still` in it, `lean` to the bar's front when
 * it's put down (radians); `stow`ed in a sleeve as they sit, never put down; on its own `wheels`, on the floor whatever the hand does */
export const IN_THE_HAND: Readonly<Record<string, { still?: true; lean?: number; stow?: true; wheels?: true }>> = {
  bagMomiji: {}, bagTsukimi: {}, lantern: {}, pouch: { stow: true }, flowers: { still: true, lean: 0.3 }, trolley: { wheels: true, still: true },
}
/** what's slung across the back: how it's made leant on them, and where and how it's put down by the stool (scene/people/FolkFigure's PUT_DOWN); `near`: they're
 * made clear of a skirt's pleats, and hang this much nearer the back of who's in trousers (they were 4 to 5 cm off it, seen from the side) */
export const SLUNG: Readonly<Record<string, { rx: number; rz: number; x: number; z: number; lean: number; near: number }>> = {
  bagShirasagi: { rx: 0, rz: 0, x: -0.28, z: 0.1, lean: 0, near: 0.034 },
  postbag: { rx: 0, rz: 0, x: -0.29, z: 0.1, lean: 0, near: 0.044 },
  // (a bat in its case: stood on its end, as a guitar is)
  batcase: { rx: 0, rz: 0.527, x: -0.3, z: 0.045, lean: 0.06, near: 0.03 },
}
/** what's laid over the clothes on its own, not over a raincoat put on (scene/people/FolkFigure's `pins`) */
export const OVER_CLOTHES: ReadonlySet<string> = new Set(['hood', 'sailor', 'coatcollar', 'kesa', 'apronfront', 'muffler'])
/** what's worn on the head */
export const HATS = ['brimhat', 'policecap', 'postcap', 'ropeband', 'headtowel', 'kerchief', 'cabinhat', 'teamcapT', 'teamcapK', 'rescuecap', 'flowerpin'] as const
/** (item 2045) what sticks out before their face: a cap's peak, a hat's brim, a pompadour. At a sliding door they stop that much further off it (`PEAK`: their measure), and their head's further round to
 * the side it runs to, the tip of it along the leaf and not in it */
const PEAKED = new Set<string>(['sunhat', 'schoolhat', 'drivercap', 'cap', 'brimhat', 'policecap', 'postcap', 'teamcapT', 'teamcapK', 'rescuecap'])
export const peakedAs = (spec: { hair: string; acc: readonly string[] }) => spec.hair.startsWith('pomp') || spec.acc.some((a) => PEAKED.has(shapeOf(a)))
export const PEAK = 0.11
/** how much higher than their hair a hat stands, for the name over their head (as FolkFigure's HAIR_RISE) */
export const HAT_RISE: Readonly<Record<string, number>> = { policecap: 0.04, postcap: 0.015, cabinhat: 0.015 }

/** a wide sleeve's points past its top ring go with their cuff's part, whole, as an arm's drawn out (scene/people/sleeves' sleeveCuff has the plain ones');
 * and what of the plain sleeve is inside it, not drawn. `along`: how far down the arm a point is (sleeves' armOf) */
export const WIDE_CUFF = 0.06, IN_WIDE = 0.045
export const wideSleeved = (acc: readonly string[]) => acc.some((a) => a === 'miko' || a === 'robe' || a === 'yukata' || a === 'happi')

/** what's coloured for each customer over the shape they share: their skin, their hair, a school cap, a shaved head, a satchel (its piping, its straps, the
 * light on it) */
export type FolkTint = 'skin' | 'hair' | 'cap' | 'scalp' | 'bag' | 'bagTrim' | 'bagStrap' | 'bagGloss'
const TINT_OF: Readonly<Record<string, FolkTint>> = {
  FolkSkin: 'skin', FolkFace: 'skin', FolkHair: 'hair', FolkHairGloss: 'hair', FolkCurl: 'hair', FolkSchoolCap: 'cap', FolkBrimHat: 'cap', FolkScalp: 'scalp',
  FolkBag: 'bag', FolkBagTrim: 'bagTrim', FolkBagStrap: 'bagStrap', FolkGloss: 'bagGloss',
}
export const tintOf = (material: string): FolkTint | undefined => TINT_OF[material]
const STUBBLE = new THREE.Color('#5d6672'), WHITE = new THREE.Color('#ffffff')
/** those colours, this customer's */
export function tintsOf(s: Pick<FolkSpec, 'skin' | 'hairColor' | 'capColor' | 'bagColor'>): Record<FolkTint, THREE.Color> {
  const skin = new THREE.Color(s.skin), bag = new THREE.Color(s.bagColor)
  return { skin, hair: new THREE.Color(s.hairColor), cap: new THREE.Color(s.capColor), scalp: skin.clone().lerp(STUBBLE, 0.28), bag,
    bagTrim: bag.clone().multiplyScalar(0.42), bagStrap: bag.clone().multiplyScalar(0.82), bagGloss: bag.clone().lerp(WHITE, 0.72) }
}
