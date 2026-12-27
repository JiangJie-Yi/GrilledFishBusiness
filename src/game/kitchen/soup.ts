// The kitchen's miso soup (the owner's, 2026-11-11: the soup and the rice empty when the day starts, the third cook makes them): the pot on the
// gas ring (item 1970: an electric plate let into the counter till then) starts the day empty; the third cook goes to it, puts in the water and the dashi and stirs the miso in (MAKE_S),
// and it heats up over the ring (HEAT_S); hot, it's kept so the rest of the day. Pure rules; GuestBar3D walks it, Decor draws it, kitchen/SoupBurner its fire.

/** how many bowls a pot gives (the owner's, 2026-11-11: the soup ordered, as it's on the menu); and how long after a customer's order
 * theirs is ladled out and set at their place (seconds of the shop's clock) */
export const SOUP_BOWLS = 12
export const SOUP_SERVE_S = 12
/** how many of those ordering add a bowl of it alongside (it's not on the menu board: the board's dishes are those worked out at the fire, and
 * the soup's not grilled) */
export const SOUP_SIDE = 0.35
/** a bowl ladled out of the pot: one fewer in it; the last of it, it's empty, to be made again */
export const takeBowl = (pot: SoupPot, left: number): { pot: SoupPot; left: number } =>
  pot.state !== 'hot' || left <= 0 ? { pot, left: Math.max(0, left) } : left - 1 > 0 ? { pot, left: left - 1 } : { pot: emptyPot(), left: 0 }
/** whether a bowl can be ladled now: hot, some left */
export const soupReady = (pot: SoupPot, left: number) => pot.state === 'hot' && left > 0

/** the soup's ring's heat (the owner's, 2026-11-11: it glowed red all the time; to be turned by hand): left to itself ('auto') it's on low
 * while there's soup in the pot and off while it's empty; turned by hand, off, low or high whatever's in it */
export type Heat = 'auto' | 0 | 1 | 2
export const HEATS: Heat[] = ['auto', 0, 1, 2]
/** the heat it's at: auto's, low with soup in the pot, off without */
export const heatNow = (h: Heat, pot: SoupPot) => (h === 'auto' ? (pot.state === 'empty' ? 0 : 1) : h)
/** how fast the pot heats up at that heat (1 low, faster high, not at all off) */
export const heatRate = (n: 0 | 1 | 2) => [0, 1, 1.6][n]
/** the next setting, a click on its knob turning it on round */
export const nextHeat = (h: Heat): Heat => HEATS[(HEATS.indexOf(h) + 1) % HEATS.length]

/** seconds: the third cook at the pot making it; the pot heating up over the ring after */
export const MAKE_S = 5
export const HEAT_S = 20

/** the pot: empty, heating up (seconds left), or hot and kept so */
export type SoupPot = { state: 'empty' | 'heating' | 'hot'; left: number }
export const emptyPot = (): SoupPot => ({ state: 'empty', left: 0 })

/** whether the soup's to be made: the pot empty */
export const soupGoes = (p: SoupPot) => p.state === 'empty'
/** a hot pot run down to this many bowls is topped up: the third cook makes the next pot's worth and adds it, the pot kept hot (item 207:
 * made only from empty, the soup was out the twenty-five minutes it took to make and heat again, and in a rush those who'd asked for it
 * went without) */
export const SOUP_LOW = 4
export const topUpGoes = (p: SoupPot, left: number) => p.state === 'hot' && left <= SOUP_LOW

/** made, over its ring: heating up */
export const setSoup = (): SoupPot => ({ state: 'heating', left: HEAT_S })

// ---- over a night (item 1989, the owner's 「而且都沒人在，食材就這樣裸露。」: ten bowls of it stood in the open pot till the next evening's opening). What's left as the kitchen's put away is
// poured out; a pot the owner puts on himself with the shop shut is for the evening to come, and stays
/** how many bowls are in the pot: hot, those left; heating up yet, all it's made with */
export const soupIn = (p: SoupPot, left: number, batch: number) => (p.state === 'hot' ? Math.max(0, left) : p.state === 'heating' ? batch : 0)
/** which day's evening a pot put on now is for: with the shop open, the one it's open for (`evening`: past midnight, still the day before's); shut, the next to come (`last`: the last it was open
 * for) */
export const soupDay = (s: { open: boolean; day: number; evening: number; last: number }) => (s.open ? s.evening : Math.max(s.day, s.last + 1))
/** whether the soup of `pot`'s evening is over with: that evening done, or gone by without the shop opening */
export const soupOver = (pot: number, s: { evening: number; last: number }) => pot <= s.last || pot < s.evening

/** the pot's inside (blender/misopot.py's, its own measure): its floor, its rim, how far the soup is to its sides from its middle */
const INSIDE = { floor: 0.012, rim: 0.4, r: 0.2885 } as const
/** the soup's face in it tipped over by `tips` (rad; it stood `h` high with the pot upright, `left` of it's in it yet): level still, up against the side it's tipped to and, little of it, off the
 * floor behind; no higher there than the rim, that's where it runs out. Into `out`: how far that way its middle is and how high, how long and how wide it is to its size upright (what the tipping
 * stretches it with) */
export function soupTipped(h: number, tips: number, out: { to: number; up: number; long: number; wide: number }, left = 1) {
  const { floor, rim, r } = INSIDE, T = Math.tan(tips), d = Math.max(0, h - floor) * left
  if (T < 1e-3 || d <= 0) { out.to = 0; out.up = floor + d; out.long = out.wide = 1; return out }
  let w = T * r <= d ? 2 * r : Math.min(2 * r, 2 * Math.sqrt((r * d) / T)), top = floor + (T * r <= d ? d + r * T : w * T)
  if (top > rim) { top = rim; w = Math.min(2 * r, (rim - floor) / T) }
  out.to = r - w / 2
  out.up = top - (w / 2) * T
  out.long = w / 2 / Math.cos(tips) / r
  out.wide = Math.sqrt(r * r - out.to * out.to) / r
  return out
}

/** time passing for the pot: heating up to hot (the moment it's hot, said) */
export function potTick(p: SoupPot, dt: number): { pot: SoupPot; hot: boolean } {
  if (p.state !== 'heating') return { pot: p, hot: false }
  const left = p.left - dt
  return left > 0 ? { pot: { state: 'heating', left }, hot: false } : { pot: { state: 'hot', left: 0 }, hot: true }
}
