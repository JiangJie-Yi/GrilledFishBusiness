// A rice ball in the third cook's hands (item 1829, the owner's 「優化現有的角色動作。目前的動作太過拘束、死板」): it hung in the air before him from the moment he came
// up to the counter, his hands at his sides yet, went round with him as he turned, then lay hid between his two mitts till it was gone and one stood on the tray. Now
// one wet hand and the rice between the two of them, pressed three times and rolled over a third of the way round after each, the nori clapped on, and set down on the
// tray in the very place its count then shows it. How long one takes him is the shop's (rice.ts's SHAPE_EACH), all of this in it. Pure numbers, nothing made a frame.
// In his own units and the frame he stands in square to the counter (prepWork's): +x his left, +z before him.
import { easeOf } from './acting'
import { BOARD_Y, PALM } from './prepWork'

const clamp01 = (k: number) => Math.min(1, Math.max(0, k))
const soft = (k: number) => { const x = clamp01(k); return x * x * (3 - 2 * x) }
type Place = { x: number; y: number; z: number }
const place = (): Place => ({ x: 0, y: 0, z: 0 })

/** the rice ball as the counter's model has it (Decor's PrepDone): half as wide, as high and as thick as it is */
export const RICE_BALL = { wide: 0.0322, high: 0.0301, thick: 0.0146 } as const
/** where it's shaped: its middle, over the board */
export const SHAPED: Readonly<Place> = { x: -0.004, y: BOARD_Y + 0.098, z: 0.44 }
/** the bowl of water by the board: its middle, its rim, how wide it is inside there, the water in it; how far down his hand goes to it */
export const WATER = { x: 0.2066, z: 0.4984, rim: 0.663, wide: 0.071, top: 0.6466, dip: 0.703 } as const

/** when each of it comes, of the time he has for one (0..1): his left hand in the water; the rice between his hands, and whole; the three presses; rolled over after each;
 * the nori clapped on; off with it to the tray; down on it, and his hand off */
export const BALL_AT = { wet: 0.09, rice: [0.21, 0.29], press: [0.33, 0.455, 0.58], roll: 0.09, nori: 0.735, off: 0.78, down: 0.935 } as const
/** how long a press lasts, going in and easing off */
const PRESS = { in: 0.05, out: 0.055 } as const

export type BallNow = {
  right: Place; left: Place
  /** its middle; how much of it there is (0..1); pressed (0..1); rolled over, facing him (radians: its left side up); with its nori on */
  ball: Place; k: number; press: number; roll: number; nori: boolean
}
export const newBall = (): BallNow => ({ right: place(), left: place(), ball: place(), k: 0, press: 0, roll: 0, nori: false })

/** a hand's way: from when on it's where, [when, x, y, z] from the rice ball's middle */
type Way = readonly (readonly [at: number, x: number, y: number, z: number])[]
const HOLD = RICE_BALL.wide + PALM - 0.006
/** his right one: by it, in to it, clapped on its near side with the nori, over the top of it with its foot free, off it once it's down */
const RIGHT: Way = [[0, -0.105, 0.004, -0.03], [0.14, -0.1, 0.004, -0.02], [0.215, -0.056, 0, -0.004], [0.3, -HOLD, 0, 0], [0.69, -HOLD, 0, 0], [0.725, -0.012, 0, -(RICE_BALL.thick + PALM - 0.01)], [0.75, -0.012, 0, -(RICE_BALL.thick + PALM - 0.01)],
  [0.785, 0, RICE_BALL.high + PALM - 0.012, -0.012], [BALL_AT.down + 0.005, 0, RICE_BALL.high + PALM - 0.012, -0.012], [1, 0.012, RICE_BALL.high + PALM + 0.035, -0.035]]
/** his left one, back from the water: to it with the other, clapped on its far side, away from it as that takes it off */
const LEFT: Way = [[0.215, 0.056, 0, 0.004], [0.3, HOLD, 0, 0], [0.69, HOLD, 0, 0], [0.725, 0.012, 0, RICE_BALL.thick + PALM - 0.01], [0.75, 0.012, 0, RICE_BALL.thick + PALM - 0.01], [0.8, 0.1, 0.01, 0.02], [0.9, 0.11, 0.02, -0.03], [1, 0.12, 0.03, -0.02]]
function along(w: Way, u: number, out: Place): Place {
  let i = 0
  while (i < w.length - 1 && u >= w[i + 1][0]) i++
  const a = w[i], b = w[Math.min(i + 1, w.length - 1)], k = b === a ? 0 : soft((u - a[0]) / (b[0] - a[0]))
  out.x = a[1] + (b[1] - a[1]) * k; out.y = a[2] + (b[2] - a[2]) * k; out.z = a[3] + (b[3] - a[3]) * k
  return out
}
const L = place()

/** how far through it `u` is (0..1), to go down with its middle at `to` (the tray's next place), into `o` */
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
  const go = soft((u - off) / (down - off))
  o.ball.x = SHAPED.x + (to.x - SHAPED.x) * go
  o.ball.y = SHAPED.y + (to.y - SHAPED.y) * go + 0.16 * go * (1 - go)
  o.ball.z = SHAPED.z + (to.z - SHAPED.z) * go
  // (the two of them on it: in and down with it as they press; then it's let hop up out of them as it goes over, one up and the other down, and caught again)
  along(RIGHT, u, o.right); along(LEFT, u, L)
  const on = u > rice[1] - 0.05 && u < 0.7 ? 1 : 0, hop = on * Math.sin(Math.PI * (turns - Math.floor(turns)))
  const inward = on * (0.019 * o.press - 0.006 * hop), sunk = on * 0.012 * o.press, over = 0.024 * hop
  o.right.x += inward; L.x -= inward
  o.right.y -= over + sunk; L.y += over - sunk
  o.right.x += o.ball.x; o.right.y += o.ball.y; o.right.z += o.ball.z
  o.ball.y += 0.036 * hop - sunk
  // (his left with the ball only till his right's off with it)
  o.left.x = SHAPED.x + L.x; o.left.y = SHAPED.y + L.y; o.left.z = SHAPED.z + L.z
  // (and in the water first: over its rim, in, up over it again and down to the rice)
  if (u < LEFT[0][0]) {
    const back = soft((u - wet - 0.03) / (LEFT[0][0] - wet - 0.03)), dip = soft(u / wet) * (1 - soft((u - wet) / 0.06)), over = 0.765
    o.left.x = WATER.x + (o.left.x - WATER.x) * back
    o.left.z = WATER.z + (o.left.z - WATER.z) * back
    o.left.y = over + (o.left.y - over) * soft((back - 0.5) / 0.5) + (WATER.dip - over) * dip
  }
  return o
}
