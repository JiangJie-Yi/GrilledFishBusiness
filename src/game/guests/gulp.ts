// (item 1868, the owner's 「人物在喝飲料時的動作可以更細緻些，嘴巴應該要怎動、怎喝等等..(且會有咕嚕咕嚕聲)。」) how a drink's drunk, the same for
// everyone who drinks in the shop, the customers, the staff and the owner: its brim on the lips, pursed round it; then a mouthful at a time,
// the cheeks filling as the drink's tipped up a little further, gone as it's swallowed (a 咕嚕 each: heard then), the head going back with
// it; down again, a breath out. How far each vessel's tipped is its own (a tall bottle past level at the last, a bowl hardly), and how many
// mouthfuls, how big and how low they sound the drinker's (a child's two small ones, a grown man's four big ones).

/** what's drunk from: how it's held, tipped (SIP_TIP) and put to the mouth */
export type SipWay = 'bottle' | 'can' | 'cup' | 'sake' | 'bowl'
/** how far each is tipped toward the drinker as it comes to the lips, and at the last mouthful (radians from upright) */
export const SIP_TIP: Record<SipWay, readonly [number, number]> = { bottle: [1.15, 1.72], can: [0.9, 1.5], cup: [0.7, 1.3], sake: [0.6, 1.4], bowl: [0.22, 0.6] }
/** how far back the head goes with it (radians): as it comes to the lips, and at the last mouthful */
export const SIP_BACK: Record<SipWay, readonly [number, number]> = { bottle: [0.08, 0.34], can: [0.08, 0.32], cup: [0.05, 0.24], sake: [0.04, 0.4], bowl: [0, 0.16] }

/** who's drinking: how many mouthfuls of a sip, how big (their cheeks, the nod of a swallow, how loud), and how low it sounds (×; a child's high) */
export type Gulper = 'kid' | 'man' | 'woman' | 'old' | 'owner'
export const GULPER: Record<Gulper, { n: number; big: number; low: number }> = {
  kid: { n: 2, big: 0.55, low: 1.4 }, woman: { n: 3, big: 0.7, low: 1.18 }, old: { n: 2, big: 0.75, low: 0.95 }, man: { n: 4, big: 1, low: 1 }, owner: { n: 4, big: 1.1, low: 0.88 },
}
/** a little sake cup's gone in one or two; hot soup's drawn in off the rim (item 1933: heard, sounds/chewSound's slurpHeard) and down in one */
export const gulpsOf = (who: Gulper, way: SipWay) => (way === 'sake' ? 2 : way === 'bowl' ? 1 : GULPER[who].n)

const ss = (x: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
/** of the time it's at the lips: from when the mouthfuls begin (the lips pursed round it till then), and till when; and when in each it's swallowed */
export const GULP_FROM = 0.1, GULP_TO = 0.94, GULP_AT = 0.58
/** `tip` how far on from SIP_TIP's first to its last it is; `puff` the cheeks full (0..1); `down` the swallow going down, a quick nod of the head (0..1) */
export type Gulp = { tip: number; puff: number; down: number }
/** `u` (0..1) of the way through the time it's at the lips, `n` mouthfuls */
export function gulpAt(u: number, n: number, out: Gulp): Gulp {
  const x = Math.min(1, Math.max(0, (u - GULP_FROM) / (GULP_TO - GULP_FROM))) * n, i = Math.min(n - 1, Math.floor(x)), v = x - i
  out.tip = (i + ss(v, 0, 0.5)) / n
  out.puff = u <= GULP_FROM || u >= GULP_TO ? 0 : ss(v, 0.06, 0.4) * (1 - ss(v, GULP_AT, 0.8))
  out.down = u <= GULP_FROM || u >= GULP_TO ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, (v - GULP_AT + 0.08) / (1.02 - GULP_AT))))
  return out
}
/** how many are swallowed by then: one more, a 咕嚕 */
export const gulpsDown = (u: number, n: number) => {
  const x = ((u - GULP_FROM) / (GULP_TO - GULP_FROM)) * n
  return Math.min(n, Math.max(0, Math.floor(x + 1 - GULP_AT)))
}

/**
 * A customer's sip, beat by beat (the bar's seconds): the hand out to the drink, up to the mouth with it, at the lips, down again, the hand back. Told on
 * as the share of a sip the rest of the shop goes by (SIP_BEATS: the drink's off the bar from its first to its last), whatever each one's length; the
 * mouthfuls' time was a quarter of it all, half a second: gone before one was seen to drink
 */
export const SIP_PARTS = [0.55, 1, 1.75, 0.65, 0.45] as const
export const SIP_BEATS = [0.2, 0.42, 0.66, 0.86, 1] as const
export const SIP_S = SIP_PARTS.reduce((a, b) => a + b, 0)
/** a sip's share of its time (`x`, 0..1; -1: none), as the share the drink's way goes by */
export function sipShare(x: number): number {
  if (x < 0 || x >= 1) return x
  let t = x * SIP_S, from = 0
  for (let i = 0; i < SIP_PARTS.length; i++) {
    if (t < SIP_PARTS[i]) return from + (SIP_BEATS[i] - from) * (t / SIP_PARTS[i])
    t -= SIP_PARTS[i]; from = SIP_BEATS[i]
  }
  return 1
}
/** how far through its time at the lips it is, at that share (0..1; below 0 not there yet, past 1 off them) */
export const atLips = (k: number) => (k - SIP_BEATS[1]) / (SIP_BEATS[2] - SIP_BEATS[1])
/** their face through it: the lips pursed to meet it, round it, the cheeks full, and after it a breath out (a 「哈」), or, a woman's, the lips pressed */
export type SipFace = 'sip' | 'gulp' | 'ahh' | 'press'
export function sipFace(k: number, who: Gulper, g: Gulp): SipFace | null {
  const u = atLips(k)
  if (u < -0.45 || k > 0.93) return null
  return u <= 1 ? (g.puff > 0.45 ? 'gulp' : 'sip') : u < 1.12 ? 'sip' : who === 'woman' ? 'press' : 'ahh'
}
