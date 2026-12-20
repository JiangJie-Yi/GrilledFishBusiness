// (item 1732, the owner's 「老闆要給一個燒烤夾做使用，高級的那種」) How open the boss's tongs are, 0 shut (tips together) .. 1 wide, by what
// he's doing at his fire. Turning what's on it (his 'tongs' beat, a turn every 2.86 s: game time × 2.2 round a circle, the turn at its
// top, where Boss's flip of his wrist peaks): the tongs a little open in his hand, opened wide just before (the reach, the wind-up), snapped
// shut as the turn starts and held shut through it, let go after it with a little spring past half-open, settling; putting on or taking off
// (his 'hold'): shut on what he's carrying, open reaching for it; standing by at his fire, a little open.

/** as they rest in his hand between turns */
export const TONGS_REST = 0.35
/** how wide before the grab */
export const TONGS_WIDE = 1
/** the beats of a turn, as shares of the circle (0..1, its top, the turn, at 0.25): open from, wide by, shut by, let go from, settled by */
export const TONGS_BEATS = { reach: 0.03, wide: 0.15, shut: 0.19, letGo: 0.38, settled: 0.6 }

const ease = (k: number) => k * k * (3 - 2 * k)
const clamp01 = (k: number) => Math.min(1, Math.max(0, k))

/** how open while turning things, at the 'tongs' beat's clock `t` (Boss's s.t) */
export function tongsTurning(t: number): number {
  const u = ((((t * 2.2) / (Math.PI * 2)) % 1) + 1) % 1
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

/** how open they are in his hand: turning (`t`, the beat's clock), putting on or taking off (`carrying`: something in them), or standing by */
export function tongsOpen(act: 'tongs' | 'hold' | 'idle', t: number, carrying: boolean): number {
  if (act === 'tongs') return tongsTurning(t)
  if (act === 'hold') return carrying ? 0 : 0.85
  return TONGS_REST * 0.85
}
