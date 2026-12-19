/**
 * (item 1687, after item 1493) Going by one stood aside for the owner by the bar's first gate (roasting/hearthGuard: those standing in his way step off
 * it). The figures are drawn big-headed (tests/e2e/_shape1493.mjs outside git, 12-19: every vertex of each as drawn, the world's metres): the
 * owner's head 0.50 to 0.55 either side of his middle and 1.15 to 1.2 front to back, his round belly with his hands hanging by it 0.65 to 0.68;
 * the floor's staff's heads 0.50 to 0.56 either side and 1.1 to 1.2 front to back, their bodies 0.48. Stepped aside 0.45 off his way, as
 * since item 659, the server waiting outside the first gate for him to come out had him go by 0.58 from them, his belly and hands 0.30 to 0.38
 * into them, their heads touching as they went in behind him (tests/e2e/_pass1493.mjs, 12-13). And there's nowhere by that gate for two side
 * by side as they are: inside, the doorway's 0.896 between the warmer and the till counter, the kitchen's dais' edge past the counter's end;
 * outside, the first counter's aisle a body wide between those sat at the bar and on the benches, the genkan the other way.
 *
 * As the owner has it, 「如果過窄人物就會縮腹彼此讓道」: the one stood in his way steps off it as far as there's floor for them, a body clear
 * of him (SQUEEZE.clear) if there's room for it (outside, his way turning into the genkan: 1.2), else as far off it as there is (his way
 * turning along the aisle: 0.785, by the stools' end), and both draw themselves in as he goes by (as he did through the gate till item 1678
 * widened it: SQUEEZE.wide, tall, deep), SQUEEZE.drawn's room enough. They step back once he's a body past where they stood. Inside, in the
 * doorway's width between the warmer and the kitchen's dais' edge, there's nowhere to step to: he waits a body behind one waiting their turn
 * at the gate before him there (waitBehind), not FIRST_GATE.hold short of its line whoever's there.
 *
 * Pure: whether a place is by the first gate (nearFirstGate), what a place to step aside to costs (nookCost) and the cheapest (nookFor), how
 * much one stood aside draws in (squeezeOf), their figure's scale drawn in so (squeezedScale), how far back he waits his turn (waitBehind).
 * The world's metres.
 */
import { FIRST_GATE } from './firstGate'

export const SQUEEZE = {
  /** between their middles for him to go by one stood aside, neither drawn in: his widest (his hands hanging by his belly, 0.68) and theirs
   * (their bodies 0.48; their heads 0.50 to 0.56 by his 0.55: 1.11), and a little spare */
  clear: 1.2,
  /** the same, both drawn in (SQUEEZE.wide narrower): their heads (his 0.37, theirs 0.38; his belly's 0.31, his hands in before him, and
   * their bodies' 0.33 less), and a little spare */
  drawn: 0.78,
  /** drawn in wholly: how much narrower across, how much taller, how much deeper front to back (as he was through the first gate till item 1678
   * widened it: game/staff/firstGate's FIRST_GATE.wide, tall, deep then; his head 0.37 either side, his belly 0.31) */
  wide: 0.32, tall: 0.07, deep: 0.05,
  /** drawn in from as near as this (between their middles), wholly from this: begun before he's a body clear of them, the spring easing him a
   * step behind; wholly before he'd touch them as he is */
  from: 2.0, wholly: 1.3,
  /** a place to step to: the nearest SQUEEZE.clear off his way, or as far off it as there's one, each metre short of that as dear as `short`
   * metres more to step; out to `reach` from where they stand; with `room` all round it on the shop's floor map (a round body that wide each
   * way, BOSS_BED.round: their body drawn in, 0.33 either side of their middle; what stands there up to his height, the kitchen's dais' edge
   * among it), and nothing like it between (a body turned sideways, AWAY_HALF's, each 10 cm of the way there): not over the dais' edge, nor
   * into a stool, as the nearest place a body turned sideways stood clear (0.14) had them before. Looked for in rings `ring` apart, sixteen
   * places each */
  short: 4, reach: 1.5, room: 0.35, ring: 0.05,
  /** between their middles, one behind the other (his head 0.58 to 0.64 front to back of his middle, theirs 0.6), and a little spare: how far
   * behind the nearest of those waiting their turn at the first gate ahead of him he waits his (12-13: FIRST_GATE.hold short of its line,
   * 0.19 behind the server waiting there before him, their heads 0.69 into each other; FIRST_GATE.hold 2.0 since item 1678, 0.5) */
  behind: 1.3,
  /** by the first gate (its line's frame: `s` across it, more than nothing the kitchen's side; `a` along it): from the far side of the aisle
   * out on the floor's side to where he waits his turn inside (a body behind one waiting at gateTurn's GATE_TURN.wait: 2.8), and as far either way
   * along it as he turns along the aisle by it; not as far in as the cooks at their tables */
  zone: { out: 3.2, in: 3.0, along: 2.6 },
} as const

/** how much further short of the first gate's line than FIRST_GATE.hold he waits his turn at it: SQUEEZE.behind behind the nearest of those
 * waiting for it ahead of him on his side, `ahead` short of its line (none: less than nothing). His own way's `to` less this, for the turn
 * (game/staff/gateTurn's gateGo) and his pace to it (firstGate's turnPace): stood still there as he'd be FIRST_GATE.hold short */
export const waitBehind = (ahead: number) => (ahead > 0 ? Math.max(0, ahead + SQUEEZE.behind - FIRST_GATE.hold) : 0)

/** whether a place (`s` across the first gate's line, the kitchen's side more than nothing; `a` along it) is by that gate */
export const nearFirstGate = (s: number, a: number) => s > -SQUEEZE.zone.out && s < SQUEEZE.zone.in && Math.abs(a) < SQUEEZE.zone.along

/** what a place to step aside to costs: `r` from where they stand, `off` his way (from just behind him on), `back` toward him from where
 * they stand (as hearthGuard had it, only if nearer by a hand) */
export const nookCost = (r: number, off: number, back: boolean) => r + SQUEEZE.short * Math.max(0, SQUEEZE.clear - off) + (back ? 0.1 : 0)

/** the place to step aside to from (`x`, `z`), `at` along his way (into `out`; false: none): rings SQUEEZE.ring apart out to SQUEEZE.reach,
 * sixteen places each, the cheapest (nookCost) at least `least` off his way (`offOf`: how far along it and how far off it a place is) that
 * `fits` (room there for them, the way there open) */
export function nookFor(x: number, z: number, at: number, least: number, offOf: (x: number, z: number) => readonly [number, number],
  fits: (x: number, z: number) => boolean, out: { x: number; z: number }) {
  let best = Infinity
  for (let r = SQUEEZE.ring; r <= SQUEEZE.reach + 1e-6; r += SQUEEZE.ring) for (let k = 0; k < 16; k++) {
    const ang = (k / 16) * Math.PI * 2, tx = x + Math.cos(ang) * r, tz = z + Math.sin(ang) * r
    const [tAt, tOff] = offOf(tx, tz)
    if (tOff < least) continue
    const cost = nookCost(r, tOff, tAt < at)
    if (cost >= best || !fits(tx, tz)) continue
    best = cost; out.x = tx; out.z = tz
  }
  return best < Infinity
}

const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }

/** how much (0 to 1) one stood `off` his way (their middle from it) is drawn in, he `d` from them (between their middles): none a body clear
 * of it (SQUEEZE.clear); from SQUEEZE.from, wholly from SQUEEZE.wholly. As much his as theirs */
export function squeezeOf(off: number, d: number) {
  if (!(off < SQUEEZE.clear)) return 0
  return smooth((SQUEEZE.from - d) / (SQUEEZE.from - SQUEEZE.wholly))
}

/** one drawn in `k` (0 to 1), `c2` how square to him they face (the cosine squared of the angle between their facing and the way from them
 * to him: 1 facing him or away from him, 0 side on): their scale's shares (into `out`) along their own x (across them), y (up) and z (front
 * to back), narrower toward him, a little deeper the other way and taller; his own (`c2` 0: his across): his belly and head narrower */
export function squeezedScale(k: number, c2: number, out: { x: number; y: number; z: number }) {
  const n = 1 - SQUEEZE.wide * k, w = 1 + SQUEEZE.deep * k
  out.x = (1 - c2) * n + c2 * w
  out.z = c2 * n + (1 - c2) * w
  out.y = 1 + SQUEEZE.tall * k
  return out
}
