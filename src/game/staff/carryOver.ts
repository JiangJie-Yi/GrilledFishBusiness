// (item 1843) One of the shop's people drawn by several figures, one of them shown at a time: the owner by his own at his fire, the floor's (at the sink,
// the charcoal, out to the stone lantern), the one that serves and the one that goes for plates; a cook by the one at his place, the one that goes for
// plates and the one that lends the floor a hand. Each holds itself as its own job has it and knows nothing of the others, so in the frame one took
// over from another they were cut from one pose to the next, feet and turn as they should be: the owner off to the sink, his head 29 cm over from where
// it had been (74 at the most), his hands up to 182 (265 changes of figure measured, 2026-12-23, tests/e2e/_swap1843.mjs outside git). So as they
// change they're drawn just as they were drawn last, and come from there to how the new one has them over the next moments. How long that takes, and
// how much of where they stand and how they're turned is kept back for it. Pure: scene/people/figureCarry does it to the figures as they're drawn.

/** how a pose is carried over: `least` and `most` how long it takes (s, the game's); `body`, `hand` (m/s, the world's) and `turn` (rad/s) how fast at the
 * most their head and feet, their hands and they themselves round go over what's between the two; `walk` (m/s, the world's) and `spin` (rad/s) how fast
 * anyone walks and turns in the shop (guestbar/walking's SERVER_SPEED, staff/commuteWalk's TURN_RATE: tests/bdd/carry-over holds them together); further
 * apart than `far` (m) it's no change of figure but somewhere else altogether (the day begun again, they're moved in the editor): put there, as they are */
export const CARRY = { least: 0.3, most: 0.7, body: 1.6, hand: 4, turn: 4, walk: 4.2, spin: 6, far: 1.2 }
/** how fast the curve goes at its middle, against the same way gone evenly */
const PEAK = 1.875

/** how much is left of what was between the two, `u` (0..1) of the way through: all of it at first, none at the end, setting off and stopping gently */
export function carryLeft(u: number) {
  const x = Math.min(1, Math.max(0, u))
  return 1 - x * x * x * (x * (x * 6 - 15) + 10)
}

/** how long it takes (s): the further, the longer, between the least and the most: `body` how far their head or their feet are to go, `hand` the further
 * of their hands (m, in their own frame), `turn` how far round (rad) */
export function carryTime(body: number, hand: number, turn: number) {
  return Math.min(CARRY.most, Math.max(CARRY.least, PEAK * Math.max(body / CARRY.body, hand / CARRY.hand, Math.abs(turn) / CARRY.turn)))
}

/** what's kept back of how far apart the two are (`apart`, either way), `own` of it what they'd have gone themselves that frame: they go on walking and
 * turning as they change, and only what's over that is eased */
export const keptBack = (apart: number, own: number) => Math.sign(apart) * Math.max(0, Math.abs(apart) - own)
