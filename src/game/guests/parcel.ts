/**
 * (item 1979, the owner's 「有客人、好友贈與的一些小道具物件會放入」) A customer's present for the owner, done up in a cloth (風呂敷): their meal over and their mouth
 * wiped, they take it up off their lap in both hands, hold it out with a bow and a word, set it up on the rail along his side of the bar, and only then get up to go.
 * It stays there till it's opened: at a click, or by itself after a while. How far along each of it is, at each moment; what's drawn: guestbar/parcelGift (the hands),
 * guestbar/parcelHeld (the parcel).
 */
const ease = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** how long the giving takes (s, the bar's clock) */
export const GIVE_S = 3.4
/** when in it (0 .. 1): both hands on it; held out, their word said; set down on the bar; the hands off it */
export const GIVE = { takes: 0.13, says: 0.36, laid: 0.76, lets: 0.8 } as const
/** how far the hands are out to it (0 at rest); whether it's in them; how far it's up off their lap to before their chest, over the bar to where it goes, and
 * down onto it; how far they're bowed over it; how far their eyes are up off it at the owner */
export type GiveBeat = { hand: number; held: boolean; up: number; over: number; down: number; bow: number; face: number }
export const newGive = (): GiveBeat => ({ hand: 0, held: false, up: 0, over: 0, down: 0, bow: 0, face: 0 })
export function giveBeat(k: number, o: GiveBeat): GiveBeat {
  o.hand = ease(k, 0, GIVE.takes) * (1 - ease(k, GIVE.lets + 0.02, 0.98))
  o.held = k >= GIVE.takes && k < GIVE.lets
  o.up = ease(k, GIVE.takes + 0.02, 0.34)
  o.over = ease(k, 0.5, 0.71)
  o.down = ease(k, 0.66, GIVE.laid)
  o.face = ease(k, 0.24, 0.34) * (1 - ease(k, 0.56, 0.66))
  // (a word to his face, then the bow, and over with it as they come up)
  o.bow = Math.sin(Math.PI * ease(k, 0.4, 0.6))
  return o
}
/** where it goes, from the middle of the bar's top (m: toward the owner, up): off their lap, held out over the bar to him, and how far over its place it comes before
 * it's let down on it */
const LAP = [-0.36, -0.05] as const, OUT = [-0.15, 0.27] as const, OVER = 0.065
/** its place at a beat (its foot's middle): up past the bar's edge and out, a little down with their bow, and over onto `to`: up over the rail's edge first, or, where
 * there's no rail, out over what's before them and only then down */
export function parcelWay(b: GiveBeat, to: readonly [number, number], out: [number, number]) {
  const z = LAP[0] + (OUT[0] - LAP[0]) * b.up ** 3, y = LAP[1] + (OUT[1] - LAP[1]) * b.up - 0.03 * b.bow, top = to[1] + OVER
  const high = y + (top - y) * (top > y ? 1 - (1 - b.over) ** 3 : b.over ** 3)
  out[0] = z + (to[0] - z) * b.over
  out[1] = high + (to[1] - high) * b.down
  return out
}
/** who thanks them for what they've held out: him, there to take it; else one of the floor's staff (`by`; 'owner', there's nobody else in to: nobody) */
export const thanksFrom = (here: boolean, by: string): string | null => (here ? 'owner' : by !== 'owner' ? by : null)
/** how long it's left on the bar for the player to open (s) before it opens by itself; the shop running itself, he opens it soon */
export const PATIENCE = { player: 25, auto: 4 } as const

// ---- opened
/** how long it takes (s): it stirs, its cloth falls open, what's in it comes up, is looked at, and goes off to the chest, the cloth after it */
export const OPEN = { stir: 0.32, fall: 0.5, rise: 0.4, look: 2.0, off: 2.45, end: 2.7 } as const
/** its cloth's corners, over at the knot, fall open first, its sides after them: how far down (0 done up .. 1 flat on the bar) a point `r` of the way out along
 * the cloth (0 under the box .. 1 its corner) is at `t` */
export const fallen = (t: number, r: number) => ease(t, OPEN.stir + 0.16 * (1 - r), OPEN.stir + 0.16 * (1 - r) + OPEN.fall)
/** the cloth lying open over the rail (`half` as deep as it is, its edges' `round`: m): a point of it `s` across from the rail's middle and `off` its face, how far out it
 * is and how far up: flat on its top, over its edge, and hung down its side from there, falling a little away from it. (Lying on the bar: no `half`, flat all over) */
export function draped(s: number, off: number, half: number, round: number, out: [number, number]) {
  const flat = half - round, a = Math.abs(s) - flat, r = round + CLOTH_OFF, turn = (r * Math.PI) / 2, side = Math.sign(s)
  if (!half || a <= 0) { out[0] = s; out[1] = off; return out }
  const t = Math.min(a, turn) / r, hung = Math.max(0, a - turn)
  out[0] = side * (flat + (round + off) * Math.sin(t) + 0.12 * hung)
  out[1] = (round + off) * Math.cos(t) - round - hung
  return out
}
/** how far off what it lies on the cloth is at the least (its model's m): it's straight between its few points, what's under it round */
export const CLOTH_OFF = 0.0035
/** a point of the cloth `k` of the way open (`a` up in the knot, `b` lying open): out over the edge first, then down, its corners swung up on their way */
export function falling(k: number, r: number, a: ArrayLike<number>, b: ArrayLike<number>, i: number, out: [number, number, number]) {
  const o = 1 - (1 - k) ** 2, d = k * k, n = i * 3
  out[0] = a[n] + (b[n] - a[n]) * o
  out[1] = a[n + 1] + (b[n + 1] - a[n + 1]) * d + 0.03 * r * Math.sin(Math.PI * k)
  out[2] = a[n + 2] + (b[n + 2] - a[n + 2]) * o
  return out
}
export type OpenBeat = { stir: number; thing: number; up: number; cloth: number }
export const newOpen = (): OpenBeat => ({ stir: 0, thing: 0, up: 0, cloth: 1 })
/** it stirring (a shake from side to side, -1 .. 1); how big what's in it's drawn, how far up it's come; how big the cloth is still */
export function openBeat(t: number, o: OpenBeat): OpenBeat {
  o.stir = t < OPEN.stir ? Math.sin((t / OPEN.stir) * Math.PI * 4) * Math.sin((t / OPEN.stir) * Math.PI) : 0
  const x = Math.min(1, Math.max(0, (t - OPEN.stir - 0.14) / OPEN.rise)), back = 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2
  o.thing = back * (1 - ease(t, OPEN.look, OPEN.off))
  o.up = ease(t, OPEN.stir + 0.1, OPEN.stir + 0.1 + OPEN.rise) + 0.6 * ease(t, OPEN.look, OPEN.off)
  o.cloth = 1 - ease(t, OPEN.off - 0.2, OPEN.end)
  return o
}
