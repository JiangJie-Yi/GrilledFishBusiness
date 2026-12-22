// (item 1407, the owner's 「這裡放掛勾，掛幾條抹布，都從這拿，有需要洗滌再從流理台洗完再拿回來晾乾」) The shop's cloths as the floor's staff have them, by
// game/service/barCloth's rules: whose each is; the row of hooks on the stock room's far end wall (dining/clothHooks draws it) and where each is in
// the world; the cloths on their hooks, all one draw; and what each of the staff has at their waist or in hand, for their figure to draw
// (StaffFigure). GuestBar3D moves them all.
import * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { CLOTH_PEGS, clothWet, newCloths, type ClothKind } from '@/game/service/barCloth'
import { makeRack, newHeld, setPeg, type HeldCloth, type Peg } from '@/scene/props/clothShapes'
import { STAFF_SCALE } from './fixedSizes'

/** every cloth, its place in the list its hook: the one record of where each is (on its hook, or someone's) */
export const CLOTHS = keep(import.meta.hot, 'CLOTHS', { list: newCloths() })

/**
 * The hooks, laid out in the stock room's frame (x in from the shop wall's face, up from the floor, out from the end wall's face): a cedar board high
 * on the wall's dark panelling, over the sweeping things and clear of the cartons stood beside them, six iron hooks along it: four for the bar's
 * cloths, on the side of the hand that takes them (it went across their face to them), a wider gap, two for the floor's. `y`, `out`: where a cloth's loop
 * lies on its hook, how far out from the board's face (far enough for a hand round it to be clear of the board). `spot`: where to stand to them, as for
 * the sweeping things under them (bar's KIT; item 1820: on the lane's middle as there, clear of the cartons beside it: it was 0.52 in). `turn`: how far
 * round to the fridges' side they've turned as the cloth goes in at their waist (item 1820: the hand goes out round their side to it, stood as they were
 * 9 cm into the cartons, half way round 7); `bow`: and how far they sway forward from their feet for it (rad), as one does with
 * a hand behind them (their back to the cartons by then, the ends of a headband's knot were 4 cm in them, an obi's knot 3)
 */
export const HOOKS = {
  board: { x0: 0.245, x1: 0.795, y0: 0.672, y1: 0.764, thick: 0.016 },
  x: [0.76, 0.67, 0.58, 0.49, 0.38, 0.29],
  y: 0.69, out: 0.046,
  spot: { x: 0.48, back: 0.46 },
  turn: 1.35, bow: 0.11,
}
/** how each hangs, no two alike: turned a little on its hook, a hair bigger or smaller, some the other way round */
const HANGS: [turn: number, size: number, flip: boolean][] = [[0.1, 1, false], [-0.07, 0.96, true], [0.04, 1.03, false], [-0.12, 0.98, true], [0.09, 1.02, true], [-0.06, 0.97, false]]
/** the hooks in their own frame: turned to face out from the wall, its +x the stock room's -x */
export const PEGS: Peg[] = CLOTH_PEGS.map((kind, k) => ({ at: new THREE.Vector3(-HOOKS.x[k], HOOKS.y, HOOKS.board.thick + HOOKS.out), turn: HANGS[k][0], size: HANGS[k][1], flip: HANGS[k][2], kind }))
/** the cloths on their hooks, as big as the staff's are in hand */
export const CLOTH_RACK = makeRack(PEGS, STAFF_SCALE)

/** where they are in the world, kept by the hooks' piece as it's moved: each hook's cloth's middle where it's held, where to stand to them, a point on
 * the wall straight before that; `ready` while the piece is there */
export const CLOTH_HOOKS = keep(import.meta.hot, 'CLOTH_HOOKS', { ready: false, at: CLOTH_PEGS.map(() => new THREE.Vector3()), stand: new THREE.Vector3(), ahead: new THREE.Vector3() })

/** the cloths on their hooks drawn as they are at the game's minute `now`: gone while someone has them, as used and as wet as they are */
export function drawRack(now: number) {
  const l = CLOTHS.list
  for (let k = 0; k < l.length; k++) setPeg(CLOTH_RACK, k, l[k].by < 0, l[k].used, clothWet(l[k], now))
}

const HELD: Record<ClothKind, HeldCloth[]> = { table: [], floor: [] }
/** one of the staff's cloth of a kind as their figure's to draw it (made once each) */
export const heldOf = (kind: ClothKind, who: number) => (HELD[kind][who] ??= newHeld())

if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __cloths: CLOTHS, __clothHooks: CLOTH_HOOKS, __clothHeld: HELD })
