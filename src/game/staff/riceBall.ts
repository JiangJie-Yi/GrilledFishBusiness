// A rice ball in the third cook's hands (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」): it hung in the air before him from the moment he came
// up to the counter, his hands at his sides yet, went round with him as he turned, then lay hid between his two mitts till it was gone and one stood on the tray. Now
// one wet hand and the rice between the two of them, pressed three times and rolled over a third of the way round after each, the nori clapped on, and set down in the
// case (a tray till item 1972) in the very place its count then shows it. How long one takes him is the shop's (rice.ts's SHAPE_EACH), all of this in it. Pure numbers, nothing made a frame.
// (Item 1831's are twice as big, as wide as his mitt: held stood up between the two, the hands round its corners from its sides to its faces.)
// (Item 1972, the owner's 「食材就這樣裸露」: they stand under glass now, in a case at his right open on its side to the board while its lid's over: in at that by his left hand, straight along under its
// roof, his right on the counter's edge out of its way; that one's the lid's: game/staff/counterRound's caseLid.)
// In his own units and the frame he stands in square to the counter (prepWork's): +x his left, +z before him.
import { easeOf } from './acting'
import { BOARD_Y, PALM } from './prepWork'

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
const soft = (k: number) => { const x = clamp01(k); return x * x * (3 - 2 * x) }
type Place = { x: number; y: number; z: number }
const place = (): Place => ({ x: 0, y: 0, z: 0 })

/** the rice ball, stood up (guestbar/heldRice's, the grill's own): from the middle it's rolled about to its point, down to its foot, half as wide and half as thick as it is */
export const RICE_BALL = { wide: 0.0701, high: 0.0755, foot: 0.0624, thick: 0.0411 } as const
/** where it's shaped: its middle, over the board's left, his right hand by it clear of those on the tray, his left over the bowl of water's rim, both of his face */
export const SHAPED: Readonly<Place> = { x: 0.068, y: BOARD_Y + 0.136, z: 0.48 }
/** (item 1972) before the case's open side, over against its place in there: brought there first, then straight in; the case's middle, away from him */
export const MOUTH = { x: -0.0972, y: 0.7047, mid: 0.4921 } as const
/** the bowl of water by the board: its middle, its rim, how wide it is inside there, the water in it; how far down his hand goes to it */
export const WATER = { x: 0.2066, z: 0.4984, rim: 0.663, wide: 0.071, top: 0.6466, dip: 0.703 } as const

/** when each of it comes, of the time he has for one (0..1): his left hand in the water; the rice between his hands, and whole; the three presses; rolled over after each;
 * the nori clapped on; off with it to the case; down in it, and his hand off */
export const BALL_AT = { wet: 0.09, rice: [0.2, 0.275], press: [0.31, 0.415, 0.52], roll: 0.08, nori: 0.687, off: 0.72, down: 0.885 } as const
/** how long a press lasts, going in and easing off */
const PRESS = { in: 0.05, out: 0.055 } as const

export type BallNow = {
  right: Place; left: Place
  /** its middle; how much of it there is (0..1); pressed (0..1); rolled over, facing him (radians: its left side up); with its nori on */
  ball: Place; k: number; press: number; roll: number; nori: boolean
}
export const newBall = (): BallNow => ({ right: place(), left: place(), ball: place(), k: 0, press: 0, roll: 0, nori: false })

/** a hand's way: from when on it's where, [when, x, y, z] from the rice ball's middle (his right's from where that's shaped); and how much further out from that than straight across it goes on its way there, half
 * way (round the ball's corner, not through it); or by way of where it bends to on its way there */
type Way = readonly (readonly [at: number, x: number, y: number, z: number, round?: number, by?: readonly [number, number, number]])[]
/** a hand on it: at its side by its lower corner, flat on a face of it; behind it, at the corner it's pushed in by, clear of the case's roof (and drawn so much to the case's middle, clear of its
 * ends) */
const SIDE = RICE_BALL.wide + PALM - 0.006, LOW = -0.013, FACE = RICE_BALL.thick + PALM - 0.01, PUSH = { x: 0.092, y: 0.036, in: 0.13 } as const
/** his right one: from the counter's front edge at his right in to it, clapped on its near side with the nori, and back on the edge, clear of the case and what's on its way into that (round the
 * case's near corner both ways) */
const EDGE = [-0.27, -0.085, -0.216] as const, ROUND = [-0.09, 0, -0.26] as const
const RIGHT: Way = [[0, ...EDGE], [0.05, ...EDGE], [0.2, -0.058, 0, -0.004, 0, ROUND], [0.28, -SIDE, LOW, 0], [0.62, -SIDE, LOW, 0], [0.68, -0.012, 0, -FACE, 0.42], [0.695, -0.012, 0, -FACE], [0.82, ...EDGE, 0, ROUND], [1, ...EDGE]]
/** his left one, back from the water: to it with the other, clapped on its far side, round behind it, in with it and off it once it's down */
const LEFT: Way = [[0.2, 0.058, 0, 0.004], [0.28, SIDE, LOW, 0], [0.62, SIDE, LOW, 0], [0.68, 0.012, 0, FACE, 0.42], [0.7, 0.012, 0, FACE], [0.765, PUSH.x, PUSH.y, 0, 0.3], [BALL_AT.down + 0.004, PUSH.x, PUSH.y, 0], [0.94, 0.2, 0.09, 0]]
function along(w: Way, u: number, out: Place): Place {
  let i = 0
  while (i < w.length - 1 && u >= w[i + 1][0]) i++
  const a = w[i], b = w[Math.min(i + 1, w.length - 1)], k = b === a ? 0 : soft((u - a[0]) / (b[0] - a[0])), out1 = 1 + (b[4] ?? 0) * 4 * k * (1 - k)
  out.x = (a[1] + (b[1] - a[1]) * k) * out1; out.y = (a[2] + (b[2] - a[2]) * k) * out1; out.z = (a[3] + (b[3] - a[3]) * k) * out1
  const by = b[5], m = 2 * k * (1 - k)
  if (by && b !== a) { out.x += m * (by[0] - (a[1] + b[1]) / 2); out.y += m * (by[1] - (a[2] + b[2]) / 2); out.z += m * (by[2] - (a[3] + b[3]) / 2) }
  return out
}
const L = place()
/** his left over the bowl of water before it goes in, how high */
const OVER_RIM = 0.765

/** how far through it `u` is (0..1), to go down with its middle at `to` (the case's next place), into `o` */
export function ballAt(u: number, to: Readonly<Place>, o: BallNow): BallNow {
  const { rice, press, roll, off, down, wet } = BALL_AT
  o.k = soft((u - rice[0]) / (rice[1] - rice[0]))
  o.press = 0
  let turns = 0
  for (let i = 0; i < press.length; i++) {
    const k = u - press[i]
    o.press = Math.max(o.press, k <= 0 ? easeOf('hit', clamp01(1 + k / PRESS.in)) : 1 - soft(k / PRESS.out))
    turns += soft((k - 0.02) / roll)
  }
  // (three thirds of the way round: as it was, its foot down)
  o.roll = turns >= press.length ? 0 : (turns * 2 * Math.PI) / 3
  o.nori = u >= BALL_AT.nori
  // (to over against its own place first, then straight in to it: beside those stood in there already, not through them, under the roof and between the two ends)
  const w = (u - off) / (down - off), go = soft(w / 0.6), into = soft((w - 0.38) / 0.62)
  o.ball.x = SHAPED.x + (MOUTH.x - SHAPED.x) * go + (to.x - MOUTH.x) * into
  o.ball.y = SHAPED.y + (MOUTH.y - SHAPED.y) * go + (to.y - MOUTH.y) * into
  o.ball.z = SHAPED.z + (to.z - SHAPED.z) * soft(w / 0.45)
  // (the two of them on it: in and down with it as they press; then it's let hop up out of them as it goes over, one up and the other down, and caught again)
  along(RIGHT, u, o.right); along(LEFT, u, L)
  const on = u > rice[1] - 0.05 && u < 0.66 ? 1 : 0, hop = on * Math.sin(Math.PI * (turns - Math.floor(turns)))
  const inward = on * (0.019 * o.press - 0.018 * hop), sunk = on * 0.012 * o.press, over = 0.026 * hop
  o.right.x += inward; L.x -= inward
  o.right.y -= over + sunk; L.y += over - sunk
  o.right.x += SHAPED.x; o.right.y += SHAPED.y; o.right.z += SHAPED.z
  // (his left off with it; and once it's down, back over the water for the next)
  const back1 = soft((u - down - 0.03) / (1 - down - 0.03)), aside = PUSH.in * (MOUTH.mid - o.ball.z) * soft((u - 0.7) / 0.06)
  o.left.x = o.ball.x + L.x; o.left.y = o.ball.y + L.y; o.left.z = o.ball.z + L.z + aside
  o.left.x += (WATER.x - o.left.x) * back1; o.left.y += (OVER_RIM - o.left.y) * back1; o.left.z += (WATER.z - o.left.z) * back1
  o.ball.y += 0.04 * hop - sunk
  // (and in the water first: over its rim, in, up over it again and down to the rice)
  if (u < LEFT[0][0]) {
    const back = soft((u - wet - 0.03) / (LEFT[0][0] - wet - 0.03)), dip = soft(u / wet) * (1 - soft((u - wet) / 0.06)), over = OVER_RIM
    o.left.x = WATER.x + (o.left.x - WATER.x) * back
    o.left.z = WATER.z + (o.left.z - WATER.z) * back
    o.left.y = over + (o.left.y - over) * soft((back - 0.5) / 0.5) + (WATER.dip - over) * dip
  }
  return o
}
