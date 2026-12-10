// (item 1401, the owner's 「應該要有光暈一閃一閃」 over the stone lantern, lit at night) How a candle's light comes through the paper round it: never
// still, never out, never a strobe (BDD candle-flick).

/**
 * A candle's light behind its paper at `t` (s), about 0.55..1.2 (a steady one's 1): it swells and sinks over a second or two, wavers, and now
 * and then (some seconds apart) a draught has it flutter, two or so dips a second while it blows
 */
export function candleFlick(t: number): number {
  const breath = 0.09 * Math.sin(t * 1.7 + 0.4) + 0.085 * Math.sin(t * 4.1 + 1.1 + Math.sin(t * 0.9))
  const waver = 0.05 * Math.sin(t * 9.7 + 2 * Math.sin(t * 1.3)) + 0.03 * Math.sin(t * 15.1 + 0.7)
  const gust = Math.max(0, Math.sin(t * 0.61) * Math.sin(t * 0.37 + 1.3) - 0.55) / 0.45
  return 0.93 + breath + waver - gust * 0.24 * (0.5 + 0.5 * Math.sin(t * 13 + 2 * Math.sin(t * 2.3)))
}
