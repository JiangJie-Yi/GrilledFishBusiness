// The shallow drawer under the bar's top at each place (item 1966, the owner's 「座位底下新增一個抽屜，供客人放置menu或是手機」), in the bar's own measure from the place's middle: along the bar (the
// customer's left +), up from its top, over it (to the kitchen +). Where it is, how far it's pulled out; and the way a thing goes into one: off the bar to the drawer's side of whoever's sat
// there, stood up before its edge, its far end down into the drawer first and in under the top as the near one's laid down behind the front (the other way about out of it): flat all the way,
// a menu had gone 14 cm into the belly of whoever's drawn to the counter. The one drawer for a menu, whoever has it out: laid on the paper (guestbar/barMenus), or in both hands as they pass
// the time with it (item 1961, scene/people/FolkFigure). Pure (BDD `seat-drawer`).

/** along the place (half way between its tissues' drawer and the next place's: their fronts all as far apart along the bar), its case's front edge, the top's underside; how far it's pulled
 * out, by a click with no one sat there and by whoever's sat there (as far as their belly lets it, them leant back off it by BACK: radians, about their seat); its felt's height under the top's
 * underside, its pull's */
export const TRAY = { x: -0.19, z: -0.296, y: -0.06, out: 0.2, sat: 0.14, floor: -0.0285, pull: [-0.02, -0.021] } as const, BACK = 0.2
/** the bar's front edge, over it from a place's middle; and how far back from that middle whoever's sat there is (the bar's SIT_BACK) */
export const EDGE = -0.341, SAT_BACK = 0.58
/** one of the shop's menus shut (blender/barmenu.py): across, head to foot, thick; as it lies its foot's to the reader, its spine on their right */
export const MENU_SIZE = { W: 0.148, D: 0.21, T: 0.006 } as const
/** where one lies in the drawer (across it, up off its felt, back from its front) */
export const MENU_SLOT = [0, 0.0006, 0.127] as const

/** the way in, at these shares of it: up over the bar at the drawer's side, stood before the edge, its far end down in the drawer, in under the top, laid down */
const KS = [0, 0.28, 0.46, 0.6, 0.79, 1] as const, TAN = new Float64Array(6)
/** a value going through `v` at KS, still at both ends, no stop between */
function through(v: readonly number[], k: number) {
  const n = KS.length
  TAN[0] = TAN[n - 1] = 0
  for (let i = 1; i < n - 1; i++) {
    const a = (v[i] - v[i - 1]) / (KS[i] - KS[i - 1]), b = (v[i + 1] - v[i]) / (KS[i + 1] - KS[i])
    // (no further than either side goes: it never overshoots, down through the drawer's floor)
    TAN[i] = a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  let i = 0
  while (i < n - 2 && k > KS[i + 1]) i++
  const h = KS[i + 1] - KS[i], t = Math.min(1, Math.max(0, (k - KS[i]) / h)), t2 = t * t, t3 = t2 * t
  return v[i] * (2 * t3 - 3 * t2 + 1) + TAN[i] * h * (t3 - 2 * t2 + t) + v[i + 1] * (3 * t2 - 2 * t3) + TAN[i + 1] * h * (t3 - t2)
}
/** (along; its far end's height and how far over the bar; how it's tipped) */
const A = [0, 0, 0, 0, 0, 0], U = [0, 0.055, 0.0105, -0.078, 0, 0], L = [0, -0.215, EDGE - 0.014, EDGE - 0.006, EDGE + 0.024, 0], T = [0, 0.6, 1.06, 1.2, 0.7, 0]
/** a thing's middle on its way (along, up, over), and how far it's tipped, its far end down (radians) */
export type OnWay = { along: number; up: number; over: number; tip: number }
/**
 * A thing `half` long either side of its middle, at `from` (its middle: along, up, over; tipped so far, its far end down) on its way to `to` in the drawer (across it, up off its felt, back
 * from its front), that pulled `pulled` out: `k` (0 .. 1) of the way, into `o`
 */
export function wayIn(half: number, to: readonly [number, number, number], from: readonly [number, number, number, number], pulled: number, k: number, o: OnWay): OnWay {
  const x = TRAY.x + to[0], fl = TRAY.y + TRAY.floor + to[1]
  A[0] = from[0]; A[1] = from[0] + (x - from[0]) * 0.75; A[2] = A[5] = x; A[3] = A[4] = x - 0.004
  U[0] = from[1] - half * Math.sin(from[3]); U[4] = Math.max(fl, TRAY.y - 0.0265); U[5] = fl
  L[0] = from[2] + half * Math.cos(from[3]); L[5] = TRAY.z - pulled + to[2] + half
  T[0] = from[3]
  o.tip = through(T, k)
  o.along = through(A, k); o.up = through(U, k) + half * Math.sin(o.tip); o.over = through(L, k) - half * Math.cos(o.tip)
  return o
}
