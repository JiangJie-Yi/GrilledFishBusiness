/**
 * (item 1973, the owner's 「像是噴燈瓦斯也算，然後再噴的時候也是會扣百分比」) The torch's gas: a can of butane clipped into it, emptied by the second it burns (whoever has it, the
 * player, the owner or the second cook), its flame smaller as the last of it goes; empty, a new one's put in from the spares (game/stock/consumables' GAS_CAN), the old one
 * drawn out and dropped in the tins'. With none left the charcoal's lit the old way, a match to a twist of newspaper pushed in among it: slow, but the shop's never left with a
 * cold hearth. Pure: kitchen/torch draws it, shops/grill/stock/inUse keeps what's in the can with the save.
 */
import { easeInOut } from './torch'

/** a full can: so many seconds (the shop's) of full flame, four per cent a second. (The owner's one lighting before the doors open takes some three of them, the fire then keeping itself all
 * night: a can lasts him about eight nights, so its change is seen. A real one's hour and a half of flame, a hundred of these, would have been a month of nights) */
export const CAN_S = 25
/** under this much of it the flame's smaller (the can's cold, its pressure going), down to this at the very last */
export const CAN_WEAK = 0.25, CAN_FAINT = 0.42
/** how big a flame there's the gas for (0 none, 1 a full one) */
export const flameBy = (can: number) => (can <= 0 ? 0 : can >= CAN_WEAK ? 1 : CAN_FAINT + (1 - CAN_FAINT) * (can / CAN_WEAK))
/** the can after `dt` seconds of a flame `f` (0..1) */
export const burnGas = (can: number, f: number, dt: number) => (f <= 0 || dt <= 0 ? can : Math.max(0, can - (Math.min(1, f) * dt) / CAN_S))
/** what's left of it as it's said: whole per cents, never nought with any in it */
export const gasSaid = (can: number) => (can <= 0 ? 0 : Math.max(1, Math.round(can * 100)))

/**
 * Changing the can, in beats (seconds): `take` it reached for where it lies (CAN_REACH_S) and taken up before the chest; `turn` the old can turned a sixth round till its catch lets go; `pull` drawn back out
 * of the head, a hiss of what's left; `down` it down and away under the table's edge, to the tins'; `up` a new one up from there; `push` into the head, `lock` turned back
 * till it clicks; `put` the torch laid back in its place.
 */
export type CanPhase = 'take' | 'turn' | 'pull' | 'down' | 'up' | 'push' | 'lock' | 'put'
export const CAN_BEATS: readonly { phase: CanPhase; s: number }[] = [
  { phase: 'take', s: 0.95 }, { phase: 'turn', s: 0.55 }, { phase: 'pull', s: 0.5 }, { phase: 'down', s: 0.6 },
  { phase: 'up', s: 0.75 }, { phase: 'push', s: 0.45 }, { phase: 'lock', s: 0.5 }, { phase: 'put', s: 0.8 },
]
export const CAN_SWAP_S = CAN_BEATS.reduce((a, b) => a + b.s, 0)
const FROM = {} as Record<CanPhase, number>
{ let t = 0; for (const b of CAN_BEATS) { FROM[b.phase] = t; t += b.s } }
/** how long it's reached for first: on the table till his hands are at it (kitchen/torch waits there for them) */
export const CAN_REACH_S = 0.25
/** when (seconds in) a beat of it begins */
export const canBeatAt = (p: CanPhase) => FROM[p]
/** how far the can's turned to come free (radians), how far back it's drawn to be clear of the head (metres, its own size), how far down it goes out of sight */
export const CAN_TURN = 1.05, CAN_OUT = 0.13, CAN_DOWN = 0.5

/** the change `t` seconds in: `held` the torch from its place to the hands (0..1); the can `turn`ed (0 locked .. 1 free), `out` (0 home .. 1 clear of the head), `down`
 * (0 beside the head .. 1 under the table's edge); `fresh` the new one; `hand` a hand on it (0..1: off the torch and onto it, and back); `lean` how far his body's over it (radians: looking down at
 * what his hands are at, into it as he turns and pushes, rocked back as the can lets go) */
export type CanPose = { phase: CanPhase; held: number; turn: number; out: number; down: number; fresh: boolean; hand: number; lean: number }
/** ... bent that far over it as he's at it, and so much more reaching down for the new one */
const AT_IT = 0.05, DOWN_TO_IT = 0.06
const ease = (k: number) => easeInOut(k < 0 ? 0 : k > 1 ? 1 : k)
export function canPose(t: number, out: CanPose = { phase: 'take', held: 0, turn: 0, out: 0, down: 0, fresh: false, hand: 0, lean: 0 }): CanPose {
  let phase: CanPhase = 'put', k = 1
  for (const b of CAN_BEATS) if (t < FROM[b.phase] + b.s) { phase = b.phase; k = Math.max(0, (t - FROM[b.phase]) / b.s); break }
  out.phase = phase
  out.held = 1; out.turn = 0; out.out = 0; out.down = 0; out.hand = 1; out.fresh = t >= FROM.up; out.lean = AT_IT
  const swell = Math.sin(Math.PI * k)
  switch (phase) {
    case 'take': { const up = (t - CAN_REACH_S) / (CAN_BEATS[0].s - CAN_REACH_S); out.held = ease(up / 0.75); out.hand = ease((up - 0.6) / 0.4); out.lean = AT_IT * ease(k); break }
    // (a pull the wrong way first, then round: the catch is stiff)
    case 'turn': out.turn = k < 0.25 ? -0.12 * Math.sin((Math.PI * k) / 0.25) : ease((k - 0.25) / 0.75); out.lean += 0.03 * swell; break
    // (it gives with a jerk, then slides)
    case 'pull': out.turn = 1; out.out = 1 - (1 - k) ** 3; out.lean -= 0.09 * Math.sin(Math.PI * Math.sqrt(k)); break
    case 'down': out.turn = 1; out.out = 1; out.down = k * k; out.lean += DOWN_TO_IT * ease(k); break
    case 'up': out.turn = 1; out.out = 1; out.down = (1 - k) ** 2; out.lean += DOWN_TO_IT * (1 - ease(k)); break
    case 'push': out.turn = 1; out.out = 1 - ease(k); out.lean += 0.05 * swell; break
    // (round, a hair past, and back as it clicks)
    case 'lock': out.turn = 1 - Math.min(1, ease(k / 0.7) * 1.06) + (k > 0.7 ? 0.06 * ease((k - 0.7) / 0.3) : 0); break
    case 'put': out.held = 1 - ease((k - 0.25) / 0.6); out.hand = 1 - ease(k / 0.3); out.lean = AT_IT * (1 - ease(k)); break
  }
  return out
}

/** no gas and no spare: a twist of newspaper lit with a match and pushed in at a stick's foot; how long it burns there (s), and how hot it is to it against the torch's flame (1):
 * the first stick's red in some twenty seconds, where the torch has it in one or two */
export const WICK_S = 34, WICK_HEAT = 0.05
/** how big its flame is `t` seconds after it's put there (0 .. 1): caught in a second or two, dying over the last six */
export const wickFlame = (t: number) => (t < 0 || t >= WICK_S ? 0 : Math.min(1, 0.45 + 0.55 * (t / 1.6)) * Math.min(1, (WICK_S - t) / 6))
/** how long after one's burnt out another's put in, the charcoal still cold */
export const WICK_AGAIN_S = 4
/** what's done of an empty can: a new one put in with one in stock; else, with charcoal lying there and none of it red, a lit twist of paper; else nothing */
export const withoutGas = (spares: number, cold: boolean): 'can' | 'wick' | null => (spares > 0 ? 'can' : cold ? 'wick' : null)
