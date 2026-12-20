/**
 * (item 1701) The two little greetings a colleague gives one coming in at the staff door or going home (the flow window's game/staff/doorGreet
 * sets them on CREW_NOD; scene/people/StaffFigure draws them): busy, a hand lifted a moment, no nod and no turn; and, between two who get on,
 * a pat on the shoulder as the other goes, a wave if they're too far off for it. The timing and the reach here, pure; the figure's frame is
 * theirs (y up, +z before them, their right hand at +x), its units the figure's own.
 */

/** how long the busy one's hand is up, seconds */
export const HAND_UP_S = 0.8
/** how long a pat on the shoulder takes, out, two pats, back, seconds */
export const PAT_S = 0.9
/** further off than this (metres, the world's, middle to middle) a pat's a wave */
export const PAT_FAR = 0.7
/** where the hand's lifted to, the figure's frame (x by the side it's on): up beside the head, clear of it (the head's round, 0.25 to 0.3 of
 * the figure from 0.65 up to 0.8; the hands a third bigger, about 0.08 round: at 0.23 it was in the head, unseen) */
export const HAND_UP = [0.4, 0.68, 0.08] as const
/** the hands' round, the figure's frame (as drawn, a third bigger), for keeping them clear of the head */
export const HAND_R = 0.08
/** the staff's head's round at a height, the figure's frame (measured off the figure's mesh: its widest at each 5 hundredths up) */
export const HEAD_ROUND = [[0.6, 0.19], [0.65, 0.25], [0.7, 0.25], [0.75, 0.3], [0.8, 0.3], [0.85, 0.3], [0.9, 0.27], [0.95, 0.22], [1, 0.21]] as const
/** how far round the head is at `y`, between the heights measured (0 below it, and above it) */
export function headAt(y: number) {
  const H = HEAD_ROUND
  if (y < H[0][0] || y > H[H.length - 1][0]) return 0
  for (let i = 1; i < H.length; i++) if (y <= H[i][0]) return H[i - 1][1] + ((y - H[i - 1][0]) / (H[i][0] - H[i - 1][0])) * (H[i][1] - H[i - 1][1])
  return 0
}
/** the hand's furthest out from its shoulder for a pat, the figure's frame, and the shoulder's height it's at */
export const PAT_REACH = 0.42
export const PAT_Y = 0.58
/** the shoulder a pat goes out from, the figure's frame (x by the side) */
export const PAT_FROM = [0.14, 0.58, 0] as const
/** not behind them, and not under their chin: a pat's hand kept this far before them at least (they turn to whoever it's for; the head's
 * front's 0.19 to 0.25 out over the shoulder's height, the hand 0.08 round) */
export const PAT_FRONT = 0.34
/** how far each pat dips the hand, the figure's frame */
export const PAT_DIP = 0.03

const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))

/**
 * The busy one's hand `t` seconds in: `up` how far it's up (0 down where it was, 1 at HAND_UP), quick up (a fifth of it) with a touch past
 * and back (the hand's own weight), held, then let down more slowly; `tilt` the palm turned out a little as it's up, and back as it goes down.
 */
export function handUpOf(t: number) {
  if (t <= 0 || t >= HAND_UP_S) return { up: 0, tilt: 0 }
  const k = t / HAND_UP_S
  let up: number
  if (k < 0.2) up = ease(k / 0.2) * 1.06
  else if (k < 0.3) up = 1.06 - 0.06 * ease((k - 0.2) / 0.1)
  else if (k < 0.6) up = 1
  else up = 1 - ease((k - 0.6) / 0.4)
  return { up, tilt: Math.sin(Math.min(1, k / 0.6) * Math.PI) * 0.35 }
}

/**
 * A pat on the shoulder `t` seconds in: `out` how far the hand's gone out to it (eased out over the first third, back over the last fifth),
 * `dip` how far down it is from the shoulder's top in a pat (two of them, between)
 */
export function patOf(t: number) {
  if (t <= 0 || t >= PAT_S) return { out: 0, dip: 0 }
  const k = t / PAT_S
  const out = k < 0.35 ? ease(k / 0.35) : k > 0.8 ? 1 - ease((k - 0.8) / 0.2) : 1
  const dip = k > 0.38 && k < 0.78 ? Math.sin(((k - 0.38) / 0.4) * Math.PI * 2) ** 2 * PAT_DIP : 0
  return { out, dip }
}

/** a pat for the one `dx`, `dz` (metres) from them, or a wave if they're too far off to reach */
export const patOrWave = (dx: number, dz: number): 'pat' | 'wave' => (Math.hypot(dx, dz) > PAT_FAR ? 'wave' : 'pat')

/** which hand's lifted: the right if it's free, else the left, or neither (both busy) */
export const handFor = (busyL: boolean, busyR: boolean): -1 | 1 | 0 => (!busyR ? 1 : !busyL ? -1 : 0)

/** the side a pat's hand is on for one at `lx` (their frame's x): the nearer, the right for one straight before them */
export const patSide = (lx: number): -1 | 1 => (lx < -0.02 ? -1 : 1)

/**
 * Where a pat's hand goes for one at (lx, lz) in their frame, from the shoulder on `side`: toward them at the shoulder's height, no further out
 * than PAT_REACH and not behind them; into `out`
 */
export function patTarget(lx: number, lz: number, side: -1 | 1, out: { x: number; y: number; z: number }) {
  const fx = side * PAT_FROM[0], fz = PAT_FROM[2]
  let dx = lx - fx, dz = Math.max(PAT_FRONT, lz) - fz
  const d = Math.hypot(dx, dz)
  if (d > PAT_REACH) { dx *= PAT_REACH / d; dz *= PAT_REACH / d }
  out.x = fx + dx
  out.y = PAT_Y
  out.z = Math.max(PAT_FRONT, fz + dz)
  return out
}
