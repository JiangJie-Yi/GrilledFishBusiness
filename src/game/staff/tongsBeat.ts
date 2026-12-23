// (item 1732, the owner's 「老闆要給一個燒烤夾做使用，高級的那種」) How open the boss's tongs are, 0 shut (tips together) .. 1 wide, by what
// he's doing at his fire. Turning a skewer over (item 1829: one that's standing there, by fireActs' flipAt; it was a turn in the air, on nothing,
// every 2.86 s): the tongs a little open in his hand, opened wide on the way out to it (the wind-up), snapped shut on it as the turn starts and
// held shut through it, let go after it with a little spring past half-open, settling; putting on or taking off: shut on what he's carrying, open
// reaching for it; standing by at his fire, a little open; clacked now and then with nothing to do (crewMotions' `clack`).

/** as they rest in his hand between turns */
export const TONGS_REST = 0.35
/** how wide before the grab */
export const TONGS_WIDE = 1
/** the beats of a turn, as shares of it (0..1, fireActs' flipAt: on it at 0.296, turned by 0.759): open from, wide by, shut by, let go from, settled by */
export const TONGS_BEATS = { reach: 0.03, wide: 0.22, shut: 0.29, letGo: 0.759, settled: 1 }

const ease = (k: number) => k * k * (3 - 2 * k)
const clamp01 = (k: number) => Math.min(1, Math.max(0, k))

/** how open while turning one over, `u` of the way through it */
export function tongsTurning(u: number): number {
  const B = TONGS_BEATS
  if (u < B.reach) return TONGS_REST
  // (the wind-up: open wide, slowing into it)
  if (u < B.wide) return TONGS_REST + (TONGS_WIDE - TONGS_REST) * ease((u - B.reach) / (B.wide - B.reach))
  // (the grab: snapped shut, fast)
  if (u < B.shut) return TONGS_WIDE * (1 - clamp01((u - B.wide) / (B.shut - B.wide)) ** 0.5)
  // (held shut through the turn)
  if (u < B.letGo) return 0
  // (let go: springing open past where they rest, then back to it)
  if (u < B.settled) {
    const k = (u - B.letGo) / (B.settled - B.letGo)
    return TONGS_REST * ease(clamp01(k * 1.6)) + Math.sin(Math.PI * clamp01(k * 1.6 - 0.35)) * 0.12 * (1 - k)
  }
  return TONGS_REST
}

/** when in the `clack` motion they're brought together (its keys are timed to them), how long before it they start to shut, and after it till
 * they've sprung open again */
export const CLACKS: readonly number[] = [0.3, 0.42, 0.6]
const CLACK_IN = 0.045, CLACK_OUT = 0.06
/** how open, `u` of the way through clacking them: opened up as they're brought up, together at each clack */
export function tongsClack(u: number): number {
  const up = ease(clamp01(u / 0.2)) * (1 - ease(clamp01((u - 0.72) / 0.28)))
  let k = TONGS_REST + 0.3 * up
  for (const at of CLACKS) k *= u <= at ? 1 - clamp01((u - at + CLACK_IN) / CLACK_IN) ** 2 : clamp01((u - at) / CLACK_OUT)
  return k
}

/** when in the `swap` motion they go over into his other hand, and when back into his right: his hands together before him by then and for as long as it
 * takes (its keys are timed to them) */
export const SWAP_OVER: readonly [over: number, back: number] = [0.174, 0.767]
export const tongsOver = (u: number) => u >= SWAP_OVER[0] && u < SWAP_OVER[1]

/** how open they are in his hand: putting on or taking off (`carrying`: something in them), or standing by */
export const tongsOpen = (holding: boolean, carrying: boolean): number => (holding ? (carrying ? 0 : 0.85) : TONGS_REST * 0.85)
