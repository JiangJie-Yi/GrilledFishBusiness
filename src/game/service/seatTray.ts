// The shallow drawer under the bar's top at each place (item 1966, the owner's 「座位底下新增一個抽屜，供客人放置menu或是手機」), in the bar's own measure from the place's middle: along the bar (the
// customer's left +), up from its top, over it (to the kitchen +). Where it is, how far it's pulled out; and the way a thing goes into one: off the bar, back over its edge toward whoever's
// sat there, its far end in first under the top, the near one let down behind the front after (the other way about out of it). The one drawer for a menu, whoever has it out: laid on the
// paper (guestbar/barMenus), or in both hands as they pass the time with it (item 1961, scene/people/FolkFigure). Pure (BDD `seat-drawer`).

/** along the place (half way between its tissues' drawer and the next place's: their fronts all as far apart along the bar), its case's front edge, the top's underside; how far it's pulled
 * out, by a click with no one sat there and by whoever's sat there; its felt's height under the top's underside, its pull's */
export const TRAY = { x: -0.19, z: -0.296, y: -0.06, out: 0.2, sat: 0.16, floor: -0.0285, pull: [-0.02, -0.021] } as const
/** the bar's front edge, over it from a place's middle; and how far back from that middle whoever's sat there is (the bar's SIT_BACK) */
export const EDGE = -0.341, SAT_BACK = 0.58
/** one of the shop's menus shut (blender/barmenu.py): across, head to foot, thick; as it lies its foot's to the reader, its spine on their right */
export const MENU_SIZE = { W: 0.148, D: 0.21, T: 0.006 } as const
/** where one lies in the drawer (across it, up off its felt, back from its front) */
export const MENU_SLOT = [0, 0.0006, 0.127] as const

/** the way in, at these shares of it: over the edge, before the drawer, in over its front, down */
const KS = [0, 0.38, 0.6, 0.9, 1] as const, TAN = new Float64Array(5)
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
const A = [0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0], L = [0, 0, 0, 0, 0], T = [0, 0, 0, 0, 0]
/** a thing's middle on its way (along, up, over), and how far it's tipped, its far end down (radians) */
export type OnWay = { along: number; up: number; over: number; tip: number }
/**
 * A thing `half` long either side of its middle, at `from` (its middle: along, up, over; tipped so far, its far end down) on its way to `to` in the drawer (across it, up off its felt, back
 * from its front), that pulled `pulled` out: `k` (0 .. 1) of the way, into `o`
 */
export function wayIn(half: number, to: readonly [number, number, number], from: readonly [number, number, number, number], pulled: number, k: number, o: OnWay): OnWay {
  const x = TRAY.x + to[0], fl = TRAY.y + TRAY.floor + to[1], z = TRAY.z - pulled + to[2]
  A[0] = from[0]; A[1] = from[0] + (x - from[0]) * 0.72; A[2] = A[3] = A[4] = x
  U[0] = from[1]; U[1] = 0.1; U[2] = -0.068 + 0.3 * half; U[3] = Math.max(fl, -0.071); U[4] = fl
  L[0] = from[2]; L[1] = EDGE - half - 0.03; L[2] = EDGE - half + 0.004; L[3] = z - 0.012; L[4] = z
  T[0] = from[3]; T[1] = 0.42; T[2] = 0.3; T[3] = Math.min(0.2, 0.015 / half); T[4] = 0
  o.along = through(A, k); o.up = through(U, k); o.over = through(L, k); o.tip = through(T, k)
  return o
}
