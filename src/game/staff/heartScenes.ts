/**
 * (item 1960, the owner's 「一男一女在感情值到一定程度有可能會打情罵俏->曖昧->發展出戀情…若感情值發展到一定程度有機會在二樓看到在恩愛」, 「兩個女生跟老闆，就有可能會有三角關係」, 「也可能有處不來，爭執的問題」) What
 * those upstairs are seen at together by how it stands between them: each step of the road there (game/staff/courtship) with something of its own to see, those who don't get on
 * (game/staff/friction) at their words or not speaking, three of them in it at once. On the open mat to the room's front, in their everyday clothes. Pure numbers and rules: game/staff/dormHome has
 * them go to it, game/staff/heartPoses how they hold themselves.
 *
 * - teasing (the road's second step): `flirt`, a poke at a cheek, small fists back, a huff that's no huff
 * - something between them (the third): `near`, side by side, a glance caught, a hand crept across the mat till the fingers meet
 * - going out, or his companion: `sweet`, one of SWEETS: hand in hand, a head let lean, a sweet held out, a hair dryer, an arm round from behind, brow to brow. No further than that, ever
 * - sore with each other: `row`, words, by turns; `huff`, not speaking, backs half turned; made up: `amends`, a bow at the same moment, heads bumped
 * - two after one: `vie`, each with something held out to them; `showdown`, asked to their face; and the owner between two at odds: `mediate`
 */
import type { Pt } from './dormPlaces'

export type SceneAct = 'flirt' | 'near' | 'sweet' | 'row' | 'huff' | 'amends' | 'vie' | 'showdown' | 'mediate'
export const SCENE_ACTS: readonly SceneAct[] = ['flirt', 'near', 'sweet', 'row', 'huff', 'amends', 'vie', 'showdown', 'mediate']
/** the ones that are the road's (nobody under age is ever in one: game/staff/courtship's mayCourt) */
export const LOVE_SCENES: ReadonlySet<SceneAct> = new Set<SceneAct>(['flirt', 'near', 'sweet', 'vie', 'showdown'])
/** three of them in it: the two first, the one in the middle last */
export const THREE_SCENES: ReadonlySet<SceneAct> = new Set<SceneAct>(['vie', 'showdown', 'mediate'])
/** the ways two of them are sweet on each other */
export type SweetId = 'hands' | 'lean' | 'feed' | 'dryer' | 'hug' | 'brow'
export const SWEETS: readonly SweetId[] = ['hands', 'lean', 'feed', 'dryer', 'hug', 'brow']

/** where one of them is in it, and the way the whole of it's turned (`base`: 0, to the room's front) */
export type Place = Pt & { yaw: number; base?: number }
/** the middle of the open mat, where they're at it */
const C: Pt = { x: -0.07, z: 0.93 }
/** two either side of it, `d` apart, turned in to each other by `yaw` (a quarter turn: face to face; less, a little to the room's front, their faces seen) */
const pair = (d: number, yaw: number, z = C.z): readonly Place[] => [{ x: C.x - d / 2, z, yaw }, { x: C.x + d / 2, z, yaw: -yaw }]
const to = (a: Pt, b: Pt) => Math.atan2(b.x - a.x, b.z - a.z)
/** one behind the other, a little to a side */
const behind = (front: Pt, back: Pt): readonly Place[] => [{ ...front, yaw: 0 }, { ...back, yaw: to(back, front) }]
/** (item 2014, the owner's 「這邊不曉得為何會面著牆壁」) the whole of it turned `by` round and stood about `mid`, nothing between them changed: those side by side, one behind the other, or three of them,
 * all looking one way, looked straight at the room's front wall, 25 to 42 cm off; turned so, they look across the room to the stair's side with a metre and more before them, their faces three quarters
 * seen as the view comes in */
const turned = (ps: readonly Place[], by: number, mid: Pt): readonly Place[] => {
  const x = ps.reduce((a, p) => a + p.x, 0) / ps.length, z = ps.reduce((a, p) => a + p.z, 0) / ps.length, c = Math.cos(by), s = Math.sin(by)
  return ps.map((p) => ({ x: mid.x + (p.x - x) * c + (p.z - z) * s, z: mid.z - (p.x - x) * s + (p.z - z) * c, yaw: p.yaw + by, base: by }))
}
const SIDE = 1.12, THREE = 0.6
/** where each of them stands in it: the left one, the right one, the one in the middle */
const AT: Readonly<Record<Exclude<SceneAct, 'sweet'>, readonly Place[]>> = {
  flirt: pair(0.64, 1.07), near: turned(pair(0.58, 0.12), SIDE, { x: 0.27, z: 0.77 }), row: pair(0.74, 1.12), huff: pair(0.68, -1.2), amends: pair(0.68, 1.27),
  vie: turned([{ x: -0.56, z: 0.86, yaw: 1.12 }, { x: 0.44, z: 0.86, yaw: -1.12 }, { x: -0.06, z: 1.02, yaw: 0 }], THREE, { x: 0.27, z: 0.46 }),
  showdown: turned([{ x: -0.55, z: 0.82, yaw: 1.12 }, { x: 0.45, z: 0.82, yaw: -1.12 }, { x: -0.05, z: 1.06, yaw: 0 }], THREE, { x: 0.29, z: 0.43 }),
  // (the owner between the two of them, a little behind; each turned well off to their own side: they'd both looked at the front wall, 40 cm off)
  mediate: [{ x: -0.53, z: 0.84, yaw: -0.92 }, { x: 0.41, z: 0.84, yaw: 0.92 }, { x: -0.06, z: 0.56, yaw: 0 }],
}
const SWEET_AT: Readonly<Record<SweetId, readonly Place[]>> = {
  hands: turned(pair(0.56, 0.1), SIDE, { x: 0.27, z: 0.77 }), lean: turned(pair(0.6, 0), SIDE, { x: 0.36, z: 0.72 }), feed: pair(0.63, 1.1), brow: pair(0.5, Math.PI / 2),
  dryer: turned(behind({ x: -0.04, z: 1.1 }, { x: 0.18, z: 0.68 }), SIDE, { x: 0.12, z: 0.76 }), hug: turned(behind({ x: -0.12, z: 1.08 }, { x: 0.02, z: 0.67 }), SIDE, { x: 0.02, z: 0.78 }),
}
export const placesOf = (act: SceneAct, way?: string | null): readonly Place[] => (act === 'sweet' ? SWEET_AT[(way as SweetId) ?? 'hands'] : AT[act])

/** how long they're at it (s) */
const LONG: Readonly<Record<Exclude<SceneAct, 'sweet'>, number>> = { flirt: 27, near: 23, row: 25, huff: 15, amends: 12, vie: 21, showdown: 23, mediate: 24 }
const SWEET_LONG: Readonly<Record<SweetId, number>> = { hands: 20, lean: 25, feed: 23, dryer: 26, hug: 17, brow: 15 }
export const sceneLong = (act: SceneAct, way?: string | null) => (act === 'sweet' ? SWEET_LONG[(way as SweetId) ?? 'hands'] : LONG[act])
/** sat down for it on the mat */
export const satFor = (act: SceneAct, way: string | null | undefined, side: number) => act === 'near' || (act === 'sweet' && (way === 'lean' || (way === 'dryer' && side === 0)))
/** what each has in their hands for it, fetched off the shelf first */
export const heldFor = (act: SceneAct, way: string | null | undefined, side: number): 'dango' | 'dryer' | 'towel' | null =>
  act === 'vie' ? (side === 0 ? 'dango' : side === 1 ? 'towel' : null) : act !== 'sweet' ? null : way === 'feed' ? 'dango' : way === 'dryer' && side === 1 ? 'dryer' : null
/** which of the ways it is this once (`r` 0..1): a dryer only late, after somebody's bath */
export function wayOf(act: SceneAct, r: number, late: boolean): SweetId | null {
  if (act !== 'sweet') return null
  if (late && r < 0.3) return 'dryer'
  const l = SWEETS.filter((s) => s !== 'dryer')
  return l[Math.min(l.length - 1, Math.floor((late ? (r - 0.3) / 0.7 : r) * l.length))]
}

/** how it stands between two of them, as the room's told of it (shops/grill/rooms/dorm/homeNow, out of the books) */
export type StandsNow = {
  /** how far along the road they are (0..3), and whether they're going out (or she's his companion); at odds over it (a spat) */
  step: number; going: boolean; spat: boolean
  /** how sore they are with each other, and whether they had words today or yesterday; the owner's sat them down and it went well, or they've made it up, today */
  sore: number; rowed: boolean; amended: boolean
  /** both of age, a man and a woman (game/staff/courtship's mayCourt): asked again here, whatever the books say */
  may: boolean
  /** two after the same one, not speaking */
  rivals: boolean
}
/** what the two of them would be seen at just now, if anything; `apart`: they'd not sit down together to anything else */
export function sceneFor(s: StandsNow, shows: number): { act: SceneAct | null; apart: boolean } {
  if (s.sore >= shows) return { act: s.rowed ? 'row' : 'huff', apart: true }
  if (s.rivals || s.spat) return { act: 'huff', apart: true }
  if (s.amended) return { act: 'amends', apart: false }
  if (!s.may) return { act: null, apart: false }
  return { act: s.going ? 'sweet' : s.step === 3 ? 'near' : s.step === 2 ? 'flirt' : null, apart: false }
}
/** and three of them, by how far it's come (game/staff/courtship's Three: cross about it, vying, not speaking, had out) */
export const threeScene = (k: number): 'vie' | 'showdown' | null => (k === 1 ? 'vie' : k === 3 ? 'showdown' : null)
/** how much each is worth among all they might do; and not seen yet today, that much the likelier */
export const SCENE_WEIGHT: Readonly<Record<SceneAct, number>> = { flirt: 2.6, near: 2.4, sweet: 3, row: 2.4, huff: 1.4, amends: 3, vie: 3, showdown: 3.4, mediate: 0 }
export const UNSEEN = 4
