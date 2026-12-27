/**
 * How a lamp looks through the lens from where it's seen (item 1998, the owner's 「光暈目前是十字，這部份改掉有點陽春老套 ; 有點高級感的光源，像3A大作一樣，
 * 某些角度時而會有橫線光束，時而會有紅霞光」): from most sides only its glow; from some a long thin streak of light lies across it, as a film camera's lens
 * draws one; from others a warm red haze stands round it, as film has round a bright light. Which, and how much, is worked out from the angle alone: going
 * round a lamp they come and go by turns, never both at once; stood still nothing changes.
 */
/** how many times each comes in once round a lamp (from the one's brightest to the other's is half of a turn of these) */
export const LENS_TURNS = 5
const ease = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k) }
/** `round`: which side of the lamp it's seen from (radians round it); `over`: how far from above (radians: 0 level with it); `across`: how far to the side of
 * the view's middle it stands (radians); `own`: the lamp's own share of a turn (0..1), so those side by side don't all do the same. `out` is written to */
export function lensLook(round: number, over: number, across: number, own: number, out = { streak: 0, rosy: 0 }) {
  const c = Math.cos(LENS_TURNS * round + 1.5 * over + 1.2 * across + own * Math.PI * 2)
  // (from right over it there's no telling which side it's seen from: neither)
  const level = 1 - ease(1.1, 1.4, Math.abs(over))
  out.streak = ease(0.45, 0.97, c) * level
  out.rosy = ease(0.35, 0.95, -c) * level
  return out
}
